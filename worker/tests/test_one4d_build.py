"""Tests of the .one4d written next to every converted model
(worker/one4d_build.py and its step in server.py):

  python3 -m unittest discover -s worker/tests
"""

import os
import shutil
import stat
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path
from unittest import mock

WORKER_DIR = Path(__file__).resolve().parent.parent
REPO_DIR = WORKER_DIR.parent
sys.path.insert(0, str(WORKER_DIR))
os.environ.setdefault("WORKER_JOBS_DIR", tempfile.mkdtemp(prefix="one4d-build-test-jobs-"))

import one4d  # noqa: E402
import one4d_build  # noqa: E402
import server  # noqa: E402

# Stands in for node: writes its arguments to the -o file (and fails when
# the model is called broken.glb).
FAKE_NODE = """#!/bin/sh
case "$*" in *broken.glb*) echo "no meshes" >&2; exit 3 ;; esac
while [ $# -gt 0 ]; do
  case "$1" in -o) output="$2"; shift ;; esac
  shift
done
printf 'one4d' > "$output"
"""


class BuildOne4dTest(unittest.TestCase):
    def setUp(self):
        self.dir = Path(tempfile.mkdtemp(prefix="one4d-build-test-"))
        self.addCleanup(shutil.rmtree, self.dir, ignore_errors=True)
        fake = self.dir / "node"
        fake.write_text(FAKE_NODE)
        fake.chmod(fake.stat().st_mode | stat.S_IEXEC)
        script = self.dir / "one-refine.mjs"
        script.write_text("")
        for patch in (
            mock.patch.object(one4d_build, "NODE_BIN", str(fake)),
            mock.patch.object(one4d_build, "REFINE_SCRIPT", script),
            mock.patch.object(one4d_build, "MIN_BYTES", 100),
        ):
            patch.start()
            self.addCleanup(patch.stop)

    def model(self, name="model.glb", size=1000):
        path = self.dir / "gltf" / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(b"glTF" + bytes(size))
        return path

    def test_written_next_to_the_model(self):
        glb = self.model()
        with mock.patch("subprocess.run", wraps=one4d_build.subprocess.run) as run:
            result = one4d_build.build_one4d(glb)
        self.assertEqual(result, one4d_build.one4d_path_for(glb))
        self.assertEqual(result.read_bytes(), b"one4d")
        command = run.call_args.args[0]
        self.assertIn("--clusters-above", command)
        self.assertEqual(command[command.index("--clusters-above") + 1], str(one4d_build.CLUSTERS_ABOVE))
        # No temporary file left.
        self.assertEqual(sorted(p.name for p in glb.parent.iterdir()), ["model.glb", "model.levels.one4d"])

    def test_a_small_model_gets_none_and_loses_an_old_one(self):
        glb = self.model(size=10)
        one4d_build.one4d_path_for(glb).write_bytes(b"old")
        self.assertIsNone(one4d_build.build_one4d(glb))
        self.assertFalse(one4d_build.one4d_path_for(glb).exists())

    def test_a_failure_leaves_no_one4d(self):
        glb = self.model("broken.glb")
        with self.assertRaisesRegex(RuntimeError, "no meshes"):
            one4d_build.build_one4d(glb)
        self.assertEqual([p.name for p in glb.parent.iterdir()], ["broken.glb"])

    def test_the_pipeline_goes_on_after_a_failure(self):
        glb = self.model("broken.glb")
        with mock.patch.object(one4d_build, "enabled", return_value=True), mock.patch.object(server, "set_job"):
            server.build_converted_one4d("job", glb)
        self.assertFalse(one4d_build.one4d_path_for(glb).exists())

    def test_off_without_node(self):
        with mock.patch.object(one4d_build, "NODE_BIN", str(self.dir / "missing")), mock.patch.dict(os.environ, {"WORKER_ONE4D": "auto"}):
            self.assertFalse(one4d_build.enabled())
        with mock.patch.dict(os.environ, {"WORKER_ONE4D": "false"}):
            self.assertFalse(one4d_build.enabled())
        with mock.patch.dict(os.environ, {"WORKER_ONE4D": "auto"}):
            self.assertTrue(one4d_build.enabled())

    def test_every_job_served_model_once(self):
        jobs = self.dir / "jobs"
        converted = jobs / "a" / "input"
        (converted / "gltf").mkdir(parents=True)
        (converted / "model.glb").write_bytes(b"glTF")
        (converted / "gltf" / "model.glb").write_bytes(b"glTF")
        (converted / "gltf" / "model.preview.glb").write_bytes(b"glTF")
        uploaded = jobs / "b" / "input"
        uploaded.mkdir(parents=True)
        (uploaded / "scan.glb").write_bytes(b"glTF")
        (jobs / "c" / "input").mkdir(parents=True)
        self.assertEqual(
            list(one4d_build.job_models(jobs)),
            [converted / "gltf" / "model.glb", uploaded / "scan.glb"],
        )


TOOLS = REPO_DIR / "node_modules" / "@gltf-transform" / "core"
EXAMPLE = REPO_DIR / "viewer" / "examples" / "pagoda" / "Pagoda-progressive.glb"


@unittest.skipUnless(shutil.which("node") and TOOLS.is_dir() and EXAMPLE.is_file(), "needs Node.js and the repository's node_modules")
class RealBuildTest(unittest.TestCase):
    """The real script on gltfpack's output (as the worker serves it): a
    .one4d the worker's own check takes."""

    def test_pagoda(self):
        directory = Path(tempfile.mkdtemp(prefix="one4d-build-real-"))
        self.addCleanup(shutil.rmtree, directory, ignore_errors=True)
        glb = directory / "Pagoda.glb"
        shutil.copy(EXAMPLE, glb)
        # Levels that refine: smaller than the GLB (it is not in the file
        # twice). Meshlets: larger (border vertices repeated, the levels
        # above; about 1.6 times) - read by the camera, never whole.
        for limit, last, most in ((1_000_000, ".oneref", 1.0), (0, ".onemesh", 2.0)):
            with self.subTest(clusters_above=limit), mock.patch.object(one4d_build, "CLUSTERS_ABOVE", limit):
                result = one4d_build.build_one4d(glb)
                summary = one4d.check(result)
                self.assertTrue(summary, summary)
                self.assertLess(result.stat().st_size, glb.stat().st_size * most)
                with zipfile.ZipFile(result) as archive:
                    self.assertTrue(any(name.endswith(last) for name in archive.namelist()), archive.namelist())


if __name__ == "__main__":
    unittest.main()
