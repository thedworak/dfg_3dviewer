"""Tests of worker/ai.py and its endpoints, with a stand-in for the Claude
API (no key, no network):

  python3 -m unittest discover -s worker/tests
"""

import json
import os
import sys
import tempfile
import threading
import time
import unittest
import urllib.error
import urllib.request
from pathlib import Path
from types import SimpleNamespace

WORKER_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(WORKER_DIR))
JOBS = tempfile.mkdtemp(prefix="ai-test-jobs-")
os.environ["WORKER_JOBS_DIR"] = JOBS
os.environ["WORKER_AI_ENABLED"] = "true"
# The endpoint tests call without an account; access levels are tested below.
os.environ["WORKER_AI_ACCESS"] = "all"

import ai  # noqa: E402

try:
    import anthropic  # noqa: F401
    HAVE_SDK = True
except ImportError:
    HAVE_SDK = False


class FakeStream:
    def __init__(self, message):
        self.message = message

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False

    def get_final_message(self):
        return self.message


class FakeMessages:
    def __init__(self, answers):
        self.answers = list(answers)
        self.calls = []
        self.streamed = []

    def stream(self, **params):
        self.streamed.append(params)
        return FakeStream(self.create(**params))

    def create(self, **params):
        self.calls.append(params)
        answer = self.answers.pop(0)
        if isinstance(answer, SimpleNamespace):
            return answer
        return SimpleNamespace(
            stop_reason="end_turn",
            content=[SimpleNamespace(type="thinking", thinking=""), SimpleNamespace(type="text", text=json.dumps(answer))],
        )


def fake_client(*answers):
    messages = FakeMessages(answers)
    client = SimpleNamespace(beta=SimpleNamespace(messages=messages))
    client.with_options = lambda **options: client
    return client, messages


IFC_SUMMARY = {
    "classes": {"IfcWall": 12, "IfcWindow": 8},
    "storeys": ["Level 1", "Level 2"],
    "psets": {"Pset_WallCommon": {"LoadBearing": {"type": "boolean", "samples": [True, False]}}},
}

IFC_ANSWER = {
    "understood": True,
    "interpretation": "Load-bearing walls on Level 2",
    "match": "all",
    "conditions": [
        {"field": "type", "pset": None, "property": None, "op": "eq", "value": "IfcWall"},
        {"field": "property", "pset": "Pset_WallCommon", "property": "LoadBearing", "op": "true", "value": None},
        {"field": "storey", "pset": None, "property": None, "op": "eq", "value": "Level 2"},
    ],
    "aggregate": {"kind": "count", "pset": None, "property": None, "unit": None},
    "action": "highlight",
    "note": None,
}


@unittest.skipUnless(HAVE_SDK, "anthropic package not installed")
class AskTests(unittest.TestCase):
    def setUp(self):
        ai.CACHE.items.clear()
        os.environ.pop("WORKER_AI_FEATURES", None)
        os.environ.pop("WORKER_AI_FALLBACKS", None)

    def test_request_shape(self):
        client, messages = fake_client(IFC_ANSWER)
        ai.set_client(client)
        answer = ai.ifc_query("load-bearing walls on level 2", IFC_SUMMARY, "pl")
        self.assertEqual(answer["conditions"][1]["property"], "LoadBearing")
        self.assertEqual(answer["model"], ai.DEFAULT_MODEL)
        params = messages.calls[0]
        self.assertEqual(params["model"], ai.DEFAULT_MODEL)
        self.assertEqual(params["output_config"]["format"]["type"], "json_schema")
        self.assertEqual(params["output_config"]["effort"], "medium")
        self.assertEqual(params["fallbacks"], "default")
        self.assertIn(ai.FALLBACK_BETA, params["betas"])
        self.assertIn("Polish", params["system"])
        self.assertNotIn("thinking", params)

    def test_selection_context(self):
        client, messages = fake_client(IFC_ANSWER)
        ai.set_client(client)
        selection = {
            "guid": "2O2Fr$t4X7Zf8NOew3FLOH", "type": "IfcWall", "name": "Basic Wall 200",
            "storey": "Level 2", "geometry": [1, 2, 3],
            "psets": {"Pset_WallCommon": {"LoadBearing": True, "nested": {"x": 1}}, "bad": "x"},
        }
        ai.ifc_query("walls like this", IFC_SUMMARY, "en", selection)
        prompt = messages.calls[0]["messages"][0]["content"]
        self.assertIn('Selected element (JSON):', prompt)
        self.assertIn('"storey":"Level 2"', prompt)
        self.assertIn('"Pset_WallCommon":{"LoadBearing":true}', prompt)
        self.assertNotIn("geometry", prompt)
        self.assertNotIn("nested", prompt)
        self.assertIsNone(ai._ifc_selection("IfcWall"))
        self.assertIsNone(ai._ifc_selection({"name": "x" * (ai.MAX_SELECTION_CHARS + 1)}))
        big = {"type": "IfcWall", "psets": {f"P{i}": {"v": "y" * 500} for i in range(20)}}
        self.assertLessEqual(len(ai._compact(ai._ifc_selection(big))), ai.MAX_SELECTION_CHARS)

    def test_cached_answer(self):
        client, messages = fake_client(IFC_ANSWER)
        ai.set_client(client)
        ai.ifc_query("walls", IFC_SUMMARY)
        ai.ifc_query("walls", IFC_SUMMARY)
        self.assertEqual(len(messages.calls), 1)

    def test_refusal_and_truncation(self):
        client, _ = fake_client(
            SimpleNamespace(stop_reason="refusal", content=[]),
            SimpleNamespace(stop_reason="max_tokens", content=[SimpleNamespace(type="text", text="{")]),
        )
        ai.set_client(client)
        with self.assertRaises(ai.AIError) as refused:
            ai.ifc_query("a", IFC_SUMMARY)
        self.assertEqual(refused.exception.code, "ai_refusal")
        with self.assertRaises(ai.AIError) as cut:
            ai.ifc_query("b", IFC_SUMMARY)
        self.assertEqual(cut.exception.code, "ai_truncated")

    def test_timeout(self):
        request = SimpleNamespace(method="POST", url="https://api.anthropic.com")

        def slow(**_):
            raise anthropic.APITimeoutError(request)

        ai.set_client(SimpleNamespace(beta=SimpleNamespace(messages=SimpleNamespace(create=slow))))
        with self.assertRaises(ai.AIError) as late:
            ai.ifc_query("doors", IFC_SUMMARY)
        self.assertEqual(late.exception.code, "ai_timeout")
        self.assertEqual(late.exception.status, 503)

    def test_setup_problems_are_only_unavailable(self):
        request = SimpleNamespace(method="POST", url="https://api.anthropic.com")

        def down(**_):
            raise anthropic.APIConnectionError(message="Connection error.", request=request)

        ai.set_client(SimpleNamespace(beta=SimpleNamespace(messages=SimpleNamespace(create=down))))
        with self.assertRaises(ai.AIError) as off:
            ai.ifc_query("doors", IFC_SUMMARY)
        self.assertEqual(off.exception.code, "ai_unreachable")
        self.assertEqual(off.exception.message, ai.UNAVAILABLE)

    def test_input_checks(self):
        ai.set_client(fake_client()[0])
        with self.assertRaises(ai.AIError):
            ai.ifc_query("", IFC_SUMMARY)
        with self.assertRaises(ai.AIError):
            ai.ifc_query("x" * (ai.MAX_QUESTION_CHARS + 1), IFC_SUMMARY)
        with self.assertRaises(ai.AIError):
            ai.ifc_query("walls", {"nothing": 1})
        with self.assertRaises(ai.AIError):
            ai.describe_variants({"variants": [{"id": "a"}]})

    def test_feature_switch(self):
        os.environ["WORKER_AI_FEATURES"] = "validation"
        ai.set_client(fake_client()[0])
        with self.assertRaises(ai.AIError) as off:
            ai.ifc_query("walls", IFC_SUMMARY)
        self.assertEqual(off.exception.code, "ai_feature_disabled")

    def test_validation_digest_caps_pointers(self):
        report = {
            "status": "warning",
            "validator": {"issues": [{"code": "X", "level": "warning", "count": 900, "pointers": [str(i) for i in range(50)]}]},
            "bounds": {"size": [12000, 8000, 30000]},
        }
        client, messages = fake_client({"headline": "h", "summary": "s", "findings": []})
        ai.set_client(client)
        ai.explain_validation(report, "de")
        prompt = messages.calls[0]["messages"][0]["content"]
        digest = json.loads(prompt.split("\n", 1)[1])
        self.assertEqual(len(digest["issues"][0]["pointers"]), 3)
        self.assertEqual(messages.calls[0]["output_config"]["effort"], "low")
        self.assertIn("German", messages.calls[0]["system"])


class AccessTests(unittest.TestCase):
    def tearDown(self):
        os.environ["WORKER_AI_ACCESS"] = "all"

    def test_default_is_business_and_up(self):
        os.environ.pop("WORKER_AI_ACCESS", None)
        self.assertEqual(ai.access_level(), "business")
        free = {"username": "f", "role": "user", "plan": None}
        self.assertFalse(ai.allowed(free, False))
        self.assertFalse(ai.allowed(None, False))
        # The app's Business subscriber has no account.
        self.assertTrue(ai.allowed(None, True))

    # Switched on needs the SDK (ai.enabled()), as the classes above.
    @unittest.skipUnless(HAVE_SDK, "anthropic package not installed")
    def test_config_when_restricted(self):
        os.environ.pop("WORKER_AI_ACCESS", None)
        config = ai.config(None, False)
        self.assertFalse(config["enabled"])
        self.assertTrue(config["restricted"])
        # The tools the app shows locked.
        self.assertEqual(config["features"], list(ai.FEATURES))

    def test_enterprise_counts_as_business(self):
        from limits import is_business_account
        from auth import APP_TIERS, PLAN_RANK
        self.assertIn("enterprise", APP_TIERS)
        self.assertGreater(PLAN_RANK["enterprise"], PLAN_RANK["business"])
        self.assertTrue(is_business_account({"plan": {"tier": "enterprise"}}))
        self.assertTrue(is_business_account({"plan": {"tier": "business"}}))
        self.assertFalse(is_business_account({"plan": {"tier": "pro"}}))

    def test_levels(self):
        user = {"username": "u", "role": "user"}
        admin = {"username": "a", "role": "admin"}
        os.environ["WORKER_AI_ACCESS"] = "all"
        self.assertTrue(ai.allowed(None, False))
        os.environ["WORKER_AI_ACCESS"] = "users"
        self.assertFalse(ai.allowed(None, False))
        self.assertTrue(ai.allowed(user, False))
        os.environ["WORKER_AI_ACCESS"] = "business"
        self.assertFalse(ai.allowed(user, False))
        self.assertTrue(ai.allowed(user, True))
        self.assertTrue(ai.allowed(admin, False))
        os.environ["WORKER_AI_ACCESS"] = "admin"
        self.assertFalse(ai.allowed(user, True))

    def test_api_key_cleaned(self):
        saved = os.environ.get("ANTHROPIC_API_KEY")
        try:
            os.environ["ANTHROPIC_API_KEY"] = ' "sk-ant-api03-a_b-C" \r'
            self.assertEqual(ai.api_key(), "sk-ant-api03-a_b-C")
            os.environ["ANTHROPIC_API_KEY"] = ""
            self.assertIsNone(ai.api_key())
        finally:
            if saved is None:
                os.environ.pop("ANTHROPIC_API_KEY", None)
            else:
                os.environ["ANTHROPIC_API_KEY"] = saved

    def test_rate_limit(self):
        os.environ["WORKER_AI_REQUESTS_PER_HOUR"] = "2"
        try:
            limiter = ai.RateLimiter()
            limiter.check("k", now=1000)
            limiter.check("k", now=1001)
            with self.assertRaises(ai.AIError) as limited:
                limiter.check("k", now=1002)
            self.assertEqual(limited.exception.status, 429)
            limiter.check("k", now=1000 + ai.HOUR + 1)
        finally:
            os.environ.pop("WORKER_AI_REQUESTS_PER_HOUR")


@unittest.skipUnless(HAVE_SDK, "anthropic package not installed")
class EndpointTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        import server
        from http.server import ThreadingHTTPServer

        cls.server_module = server
        cls.httpd = ThreadingHTTPServer(("127.0.0.1", 0), server.Handler)
        cls.base = f"http://127.0.0.1:{cls.httpd.server_address[1]}"
        threading.Thread(target=cls.httpd.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.httpd.shutdown()

    def setUp(self):
        ai.CACHE.items.clear()

    def request(self, path, body=None):
        data = json.dumps(body).encode() if body is not None else None
        req = urllib.request.Request(self.base + path, data=data, headers={"Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(req) as response:
                return response.status, json.loads(response.read())
        except urllib.error.HTTPError as error:
            return error.code, json.loads(error.read())

    def test_config(self):
        status, body = self.request("/api/ai/config")
        self.assertEqual(status, 200)
        self.assertTrue(body["enabled"])
        self.assertEqual(body["features"], list(ai.FEATURES))

    def test_validation_endpoint(self):
        job = "a" * 32
        (Path(JOBS) / job).mkdir(exist_ok=True)
        (Path(JOBS) / job / self.server_module.validate.REPORT_NAME).write_text(json.dumps({"status": "ok"}))
        client, _ = fake_client({"headline": "Ready", "summary": "Fine.", "findings": []})
        ai.set_client(client)
        status, body = self.request(f"/api/ai/validation/{job}", {"lang": "en"})
        self.assertEqual(status, 200)
        self.assertEqual(body["headline"], "Ready")
        status, body = self.request(f"/api/ai/validation/{'b' * 32}", {})
        self.assertEqual(status, 404)
        self.assertEqual(body["code"], "no_report")

    def test_ifc_endpoint(self):
        client, _ = fake_client(IFC_ANSWER)
        ai.set_client(client)
        status, body = self.request("/api/ai/ifc-query", {"question": "walls", "schema": IFC_SUMMARY})
        self.assertEqual(status, 200)
        self.assertEqual(body["action"], "highlight")
        status, body = self.request("/api/ai/ifc-query", {"question": "", "schema": IFC_SUMMARY})
        self.assertEqual(status, 400)

    def test_old_map_endpoint(self):
        client, _ = fake_client(OLD_MAP_ANSWER)
        ai.set_client(client)
        payload = {"image": "aGVsbG8=", "mediaType": "image/jpeg", "width": 200, "height": 120}
        status, body = self.request("/api/ai/old-map", payload)
        self.assertEqual(status, 202)
        for _ in range(100):
            status, job = self.request(f"/api/ai/old-map/{body['id']}")
            if job["state"] != "running":
                break
            time.sleep(0.02)
        self.assertEqual((status, job["state"]), (200, "done"))
        self.assertEqual(job["answer"]["water"][0]["kind"], "river")
        status, _ = self.request("/api/ai/old-map", {**payload, "width": 9999})
        self.assertEqual(status, 400)
        status, _ = self.request(f"/api/ai/old-map/{'0' * 32}")
        self.assertEqual(status, 404)

    def test_unexpected_error_answers_json(self):
        broken = SimpleNamespace(beta=SimpleNamespace(messages=SimpleNamespace(create=lambda **_: 1 / 0)))
        ai.set_client(broken)
        status, body = self.request("/api/ai/ifc-query", {"question": "doors", "schema": IFC_SUMMARY})
        self.assertEqual(status, 500)
        self.assertEqual(body["code"], "ai_internal")

    def test_disabled(self):
        os.environ["WORKER_AI_ENABLED"] = "false"
        try:
            status, body = self.request("/api/ai/config")
            self.assertFalse(body["enabled"])
            status, body = self.request("/api/ai/variants", {"variants": []})
            self.assertEqual(status, 404)
        finally:
            os.environ["WORKER_AI_ENABLED"] = "true"


if __name__ == "__main__":
    unittest.main()


OLD_MAP_ANSWER = {
    "readable": True,
    "notes": "A cadastral plan.",
    "roads": [{"points": [{"x": 10, "y": 50}, {"x": 190, "y": 52}], "width_px": 6}],
    "buildings": [
        {"points": [{"x": 20, "y": 20}, {"x": 40, "y": 20}, {"x": 40, "y": 35}, {"x": 20, "y": 35}], "kind": "house"},
        # Outside the picture: dropped.
        {"points": [{"x": 900, "y": 20}, {"x": 940, "y": 20}, {"x": 940, "y": 35}], "kind": "house"},
    ],
    "fields": [],
    "water": [{"kind": "river", "points": [{"x": 0, "y": 90}, {"x": 200, "y": 95}], "width_px": 12}],
    "walls": [],
}


@unittest.skipUnless(HAVE_SDK, "anthropic package not installed")
class OldMapTests(unittest.TestCase):
    def setUp(self):
        ai.CACHE.items.clear()
        os.environ.pop("WORKER_AI_FEATURES", None)

    def payload(self, **extra):
        return {"image": "aGVsbG8=", "mediaType": "image/jpeg", "width": 200, "height": 120, "metresPerPixel": 2.5, "year": 1820, **extra}

    def test_request_shape_and_cleaning(self):
        client, messages = fake_client(OLD_MAP_ANSWER)
        ai.set_client(client)
        answer = ai.read_old_map(self.payload(), "pl")
        params = messages.streamed[0]
        content = params["messages"][0]["content"]
        self.assertEqual(content[0]["type"], "image")
        self.assertEqual(content[0]["source"], {"type": "base64", "media_type": "image/jpeg", "data": "aGVsbG8="})
        self.assertEqual(content[1]["type"], "text")
        self.assertIn("200 x 120", params["system"])
        self.assertIn("2.5 metres", params["system"])
        self.assertIn("1820", params["system"])
        self.assertIn("Polish", params["system"])
        self.assertEqual(params["output_config"]["format"]["type"], "json_schema")
        self.assertEqual(len(answer["buildings"]), 1)
        self.assertEqual(answer["model"], ai.DEFAULT_MODEL)

    def test_input_checks(self):
        with self.assertRaises(ai.AIError):
            ai.read_old_map(self.payload(width=5000))
        with self.assertRaises(ai.AIError):
            ai.read_old_map(self.payload(mediaType="image/gif"))
        with self.assertRaises(ai.AIError):
            ai.start_old_map(self.payload(image=""))

    def test_background_job(self):
        client, _ = fake_client(OLD_MAP_ANSWER)
        ai.set_client(client)
        started = ai.start_old_map(self.payload())
        self.assertEqual(started["state"], "running")
        for _ in range(100):
            job = ai.old_map_job(started["id"])
            if job["state"] != "running":
                break
            time.sleep(0.02)
        self.assertEqual(job["state"], "done")
        self.assertEqual(len(job["answer"]["roads"]), 1)
        with self.assertRaises(ai.AIError):
            ai.old_map_job("0" * 32)
