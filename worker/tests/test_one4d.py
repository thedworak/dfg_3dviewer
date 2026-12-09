"""Tests of uploaded .one4d containers (worker/one4d.py and the pipeline's
.one4d branch in server.py):

  python3 -m unittest discover -s worker/tests
"""

import hashlib
import io
import json
import os
import shutil
import struct
import sys
import tempfile
import unittest
import zipfile
import zlib
from pathlib import Path

WORKER_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(WORKER_DIR))
os.environ.setdefault("WORKER_JOBS_DIR", tempfile.mkdtemp(prefix="one4d-test-jobs-"))

import one4d  # noqa: E402
import server  # noqa: E402

EXAMPLE = WORKER_DIR.parent / "viewer" / "examples" / "pagoda" / "Pagoda_4D.one4d"
GLB = b"glTF" + b"\0" * 60


try:
    from PIL import Image
except ImportError:  # the worker's image has it (Dockerfile.base); the CI may not
    Image = None


def png_bytes(width=8, height=4, rgb=(200, 30, 30)):
    """A small RGB PNG, written without Pillow."""
    def chunk(kind, data):
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))
    rows = b"".join(b"\0" + bytes(rgb) * width for _ in range(height))
    return (b"\x89PNG\r\n\x1a\n"
            + chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(rows))
            + chunk(b"IEND", b""))


def manifest_for(files: dict, **fields) -> dict:
    manifest = {
        "format": "one",
        "version": "0.1",
        "title": "Box",
        "parts": [{"id": "box", "kind": "mesh", "role": "primary", "path": "mesh/box.glb"}],
        "files": {
            name: {"size": len(data), "sha256": hashlib.sha256(data).hexdigest()}
            for name, data in files.items()
        },
    }
    manifest.update(fields)
    return manifest


def write_container(path: Path, files: dict, manifest: dict = None, first: str = "one.json") -> Path:
    manifest = manifest if manifest is not None else manifest_for(files)
    entries = {"one.json": json.dumps(manifest).encode(), **files}
    order = [first] + [name for name in entries if name != first]
    with zipfile.ZipFile(path, "w") as archive:
        for name in order:
            archive.writestr(name, entries[name])
    return path


class CheckTest(unittest.TestCase):
    def setUp(self):
        self.dir = Path(tempfile.mkdtemp(prefix="one4d-test-"))
        self.addCleanup(shutil.rmtree, self.dir, True)

    def test_valid_container(self):
        files = {"mesh/box.glb": GLB}
        summary = one4d.check(write_container(self.dir / "box.one4d", files))
        self.assertEqual(summary["title"], "Box")
        self.assertEqual(summary["parts"], [{"id": "box", "kind": "mesh"}])
        self.assertEqual(summary["checked"], 1)

    def test_not_a_zip(self):
        path = self.dir / "box.one4d"
        path.write_bytes(b"not a zip at all")
        with self.assertRaisesRegex(one4d.OneError, "not a ZIP"):
            one4d.check(path)

    def test_manifest_must_come_first(self):
        path = write_container(self.dir / "box.one4d", {"mesh/box.glb": GLB}, first="mesh/box.glb")
        with self.assertRaisesRegex(one4d.OneError, "first entry"):
            one4d.check(path)

    def test_damaged_file(self):
        files = {"mesh/box.glb": GLB}
        manifest = manifest_for(files)
        path = write_container(self.dir / "box.one4d", {"mesh/box.glb": GLB[:-1] + b"x"}, manifest)
        with self.assertRaisesRegex(one4d.OneError, "damaged"):
            one4d.check(path)

    def test_missing_part(self):
        manifest = manifest_for({})
        path = write_container(self.dir / "box.one4d", {}, manifest)
        with self.assertRaisesRegex(one4d.OneError, "mesh/box.glb is not in the container"):
            one4d.check(path)

    def test_newer_major_version(self):
        files = {"mesh/box.glb": GLB}
        path = write_container(self.dir / "box.one4d", files, manifest_for(files, version="1.0"))
        with self.assertRaisesRegex(one4d.OneError, "newer"):
            one4d.check(path)

    def test_newer_minor_version_is_read(self):
        files = {"mesh/box.glb": GLB}
        path = write_container(self.dir / "box.one4d", files, manifest_for(files, version="0.9"))
        self.assertEqual(one4d.check(path)["version"], "0.9")

    def test_unsafe_name(self):
        files = {"mesh/box.glb": GLB, "../evil.txt": b"x"}
        path = write_container(self.dir / "box.one4d", files)
        with self.assertRaisesRegex(one4d.OneError, "unsafe name"):
            one4d.check(path)

    def test_no_known_part_kind(self):
        files = {"mesh/box.glb": GLB}
        manifest = manifest_for(files, parts=[{"id": "box", "kind": "hologram", "path": "mesh/box.glb"}])
        with self.assertRaisesRegex(one4d.OneError, "no part of a kind"):
            one4d.check(write_container(self.dir / "box.one4d", files, manifest))

    def test_refinement_names_a_level_before(self):
        files = {"mesh/box.glb": GLB, "mesh/box.r1.oneref": b"ONER" + b"\0" * 60}
        good = manifest_for(files, parts=[{"id": "box", "kind": "mesh", "lods": ["mesh/box.glb", {"path": "mesh/box.r1.oneref", "refines": 0}]}])
        one4d.check(write_container(self.dir / "good.one4d", files, good))
        for lods in (["mesh/box.glb", "mesh/box.r1.oneref"], ["mesh/box.glb", {"path": "mesh/box.r1.oneref", "refines": 1}]):
            bad = manifest_for(files, parts=[{"id": "box", "kind": "mesh", "lods": lods}])
            with self.assertRaises(one4d.OneError):
                one4d.check(write_container(self.dir / "bad.one4d", files, bad))

    @unittest.skipUnless(Image is not None, "Pillow not installed")
    def test_preview_becomes_png(self):
        files = {"mesh/box.glb": GLB, "meta/preview.png": png_bytes()}
        path = write_container(self.dir / "box.one4d", files, manifest_for(files, preview="meta/preview.png"))
        target = one4d.write_preview(path, self.dir / "views" / "box_side45.png")
        self.assertTrue(target.is_file())
        self.assertTrue(target.read_bytes().startswith(b"\x89PNG"))

    @unittest.skipUnless(Image is not None, "Pillow not installed")
    def test_views_become_pngs(self):
        files = {"mesh/box.glb": GLB, "meta/views/side0.png": png_bytes(), "meta/views/top.png": png_bytes(rgb=(0, 0, 200))}
        views = {"side0": "meta/views/side0.png", "top": "./meta/views/top.png", "bottom": "meta/views/top.png"}
        path = write_container(self.dir / "box.one4d", files, manifest_for(files, views=views))
        summary = one4d.check(path)
        # A view this server does not know is skipped.
        self.assertEqual(summary["views"], {"side0": "meta/views/side0.png", "top": "meta/views/top.png"})
        written = one4d.write_views(path, self.dir / "views", "box")
        self.assertEqual(sorted(written), ["side0", "top"])
        self.assertTrue((self.dir / "views" / "box_top.png").read_bytes().startswith(b"\x89PNG"))

    def test_view_not_in_container(self):
        files = {"mesh/box.glb": GLB}
        path = write_container(self.dir / "box.one4d", files, manifest_for(files, views={"side0": "meta/views/side0.png"}))
        with self.assertRaisesRegex(one4d.OneError, "views.side0"):
            one4d.check(path)

    def test_variants_name_parts(self):
        files = {"mesh/box.glb": GLB}
        good = manifest_for(files, variants={"items": [{"id": "a", "parts": ["box"]}, {"id": "b"}]})
        self.assertEqual(one4d.check(write_container(self.dir / "a.one4d", files, good))["parts"][0]["id"], "box")
        bad = manifest_for(files, variants={"items": [{"id": "a", "parts": ["roof"]}, {"id": "a"}]})
        with self.assertRaisesRegex(one4d.OneError, 'names part "roof".*used twice'):
            one4d.check(write_container(self.dir / "b.one4d", files, bad))

    def test_zip64_version_0_2(self):
        # ZIP64 records (as a container over 4 GB has them) and version 0.2.
        files = {"mesh/box.glb": GLB}
        path = self.dir / "big.one4d"
        with zipfile.ZipFile(path, "w") as archive:
            archive.writestr("one.json", json.dumps(manifest_for(files, version="0.2")))
            with archive.open("mesh/box.glb", "w", force_zip64=True) as entry:
                entry.write(GLB)
        self.assertEqual(one4d.check(path)["version"], "0.2")
        newer = write_container(self.dir / "newer.one4d", files, manifest_for(files, version="1.0"))
        with self.assertRaisesRegex(one4d.OneError, "newer than this server reads"):
            one4d.check(newer)

    def test_variants_in_groups(self):
        files = {"mesh/box.glb": GLB}
        good = manifest_for(files, variants={
            "active": ["a", "c"],
            "groups": [{"id": "roof", "label": "Roof"}],
            "items": [{"id": "a", "group": "roof", "parts": ["box"]}, {"id": "b", "group": "roof"}, {"id": "c", "group": "tower"}],
        })
        one4d.check(write_container(self.dir / "a.one4d", files, good))
        bad = manifest_for(files, variants={"groups": {"id": "roof"}, "items": [{"id": "a", "group": ""}, {"id": "b"}]})
        with self.assertRaisesRegex(one4d.OneError, r"group must be a group's id.*groups must be an array"):
            one4d.check(write_container(self.dir / "b.one4d", files, bad))

    def test_no_preview(self):
        path = write_container(self.dir / "box.one4d", {"mesh/box.glb": GLB})
        self.assertIsNone(one4d.write_preview(path, self.dir / "x.png"))

    def test_model_metadata_from(self):
        fields = one4d.model_metadata_from({
            "title": "Pagoda", "units": "parsec",
            "metadata": {"creator": "X", "rights": "All rights reserved, X", "type": "temple", "description": {"en": ["Hi"]}},
        })
        self.assertEqual(fields, {"name": "Pagoda", "author": "X", "description": "Hi", "copyright": "All rights reserved, X"})
        self.assertEqual(one4d.license_from_rights("http://creativecommons.org/publicdomain/zero/1.0/deed.pl"), "CC0-1.0")

    @unittest.skipUnless(EXAMPLE.is_file(), "the example .one4d is not in this checkout")
    def test_example(self):
        summary = one4d.check(EXAMPLE)
        self.assertGreater(summary["checked"], 0)
        self.assertEqual(summary["preview"], "meta/preview.png")


class PipelineTest(unittest.TestCase):
    def run_job(self, files: dict, manifest: dict = None):
        job_id = server.new_job("test")
        input_dir = server.JOBS_DIR / job_id / "input"
        input_dir.mkdir(parents=True)
        self.addCleanup(shutil.rmtree, server.JOBS_DIR / job_id, True)
        path = write_container(input_dir / "box.one4d", files, manifest)
        server.run_pipeline(job_id, path, "one4d")
        return job_id, server.get_job(job_id)

    def test_ready_with_thumbnail(self):
        files = {"mesh/box.glb": GLB, "meta/preview.png": png_bytes()}
        job_id, job = self.run_job(files, manifest_for(files, preview="meta/preview.png"))
        self.assertEqual(job["status"], "ready", job.get("message"))
        self.assertEqual(job["model_url"], f"/files/{job_id}/box.one4d")
        # The thumbnail is best effort: none without Pillow.
        images = 1 if Image is not None else 0
        self.assertEqual(len(job["image_urls"]), images)
        if images:
            self.assertIn("/views/box_side45.png", job["image_urls"][0])
        # After a restart the job is found again from its files.
        scanned = server.scan_job(job_id, server.JOBS_DIR / job_id)
        self.assertEqual(scanned["modelUrl"], f"/files/{job_id}/box.one4d")
        self.assertEqual(len(scanned["imageUrls"]), images)

    @unittest.skipUnless(Image is not None, "Pillow not installed")
    def test_views_with_the_preview_first(self):
        files = {"mesh/box.glb": GLB, "meta/preview.png": png_bytes()}
        views = {}
        for view in one4d.VIEWS:
            files[f"meta/views/{view}.png"] = png_bytes(rgb=(10, 10, 10))
            views[view] = f"meta/views/{view}.png"
        job_id, job = self.run_job(files, manifest_for(files, preview="meta/preview.png", views=views))
        self.assertEqual(job["status"], "ready", job.get("message"))
        names = [url.split("/views/")[1].split("?")[0] for url in job["image_urls"]]
        self.assertEqual(names, ["box_side45.png"] + [f"box_{view}.png" for view in one4d.VIEWS if view != "side45"])
        # side45 is the preview (the author's picture), not the container's side45 view.
        side45 = next((server.JOBS_DIR / job_id).rglob("views/box_side45.png"))
        with Image.open(side45) as image:
            self.assertEqual(image.convert("RGB").getpixel((0, 0)), (200, 30, 30))

    def test_metadata_from_manifest(self):
        files = {"mesh/box.glb": GLB}
        manifest = manifest_for(files, units="cm", metadata={
            "creator": [{"name": "A"}, "B"], "rights": "https://creativecommons.org/licenses/by/4.0/",
            "date": "1890", "type": "building",
        })
        job_id, job = self.run_job(files, manifest)
        self.assertEqual(job["status"], "ready", job.get("message"))
        stored = server.model_metadata.read(server.JOBS_DIR / job_id)
        self.assertEqual(stored["name"], "Box")
        self.assertEqual(stored["author"], "A, B")
        self.assertEqual(stored["license"], "CC-BY-4.0")
        self.assertEqual(stored["type"], "building")
        self.assertEqual(stored["unit"], "cm")

    def test_stored_metadata_is_kept(self):
        files = {"mesh/box.glb": GLB}
        job_id = server.new_job("test")
        job_dir = server.JOBS_DIR / job_id
        (job_dir / "input").mkdir(parents=True)
        self.addCleanup(shutil.rmtree, job_dir, True)
        server.model_metadata.write(job_dir, server.model_metadata.validate({"name": "From the form", "type": "site"}))
        path = write_container(job_dir / "input" / "box.one4d", files)
        server.run_pipeline(job_id, path, "one4d")
        self.assertEqual(server.model_metadata.read(job_dir)["name"], "From the form")

    def test_inside_a_zip(self):
        """A .one4d packed in a .zip, beside the GLB it was made from: the
        .one4d is the model, checked, its metadata taken; after a restart
        too."""
        files = {"mesh/box.glb": GLB}
        job_id = server.new_job("test")
        job_dir = server.JOBS_DIR / job_id
        (job_dir / "input").mkdir(parents=True)
        self.addCleanup(shutil.rmtree, job_dir, True)
        one = write_container(job_dir / "box.one4d", files, manifest_for(files, title="Packed box"))
        upload = job_dir / "input" / "box.zip"
        with zipfile.ZipFile(upload, "w", zipfile.ZIP_DEFLATED) as archive:
            archive.writestr("box/aaa.glb", GLB)
            # What macOS adds when it zips: not the model.
            archive.writestr("__MACOSX/box/._model.one4d", b"\0\5\26\7")
            archive.write(one, "box/model.one4d")
        one.unlink()
        server.run_pipeline(job_id, upload, "zip")
        job = server.get_job(job_id)
        self.assertEqual(job["status"], "ready", job.get("message"))
        self.assertEqual(job["model_url"], f"/files/{job_id}/extracted/box/model.one4d")
        self.assertEqual(server.model_metadata.read(job_dir)["name"], "Packed box")
        scanned = server.scan_job(job_id, job_dir)
        self.assertEqual(scanned["modelUrl"], f"/files/{job_id}/extracted/box/model.one4d")

    def test_converted_models_levels_are_not_the_upload(self):
        """A converted model's <name>.levels.one4d (one4d_build.py) leaves the
        GLB the model after a restart."""
        job_id = server.new_job("test")
        job_root = server.JOBS_DIR / job_id / "input"
        (job_root / "gltf").mkdir(parents=True)
        self.addCleanup(shutil.rmtree, server.JOBS_DIR / job_id, True)
        (job_root / "box.obj").write_bytes(b"v 0 0 0\n")
        (job_root / "gltf" / "box.glb").write_bytes(GLB)
        (job_root / "gltf" / "box.levels.one4d").write_bytes(b"PK")
        self.assertEqual(server.scan_job(job_id, server.JOBS_DIR / job_id)["modelUrl"], f"/files/{job_id}/gltf/box.glb")

    def test_damaged_upload_fails(self):
        files = {"mesh/box.glb": GLB}
        job_id, job = self.run_job({"mesh/box.glb": b"glTF broken"}, manifest_for(files))
        self.assertEqual(job["status"], "failed")
        self.assertIn("Not a valid .one4d file", job["message"])
        self.assertIsNotNone(server.read_failure(job_id))


if __name__ == "__main__":
    unittest.main()
