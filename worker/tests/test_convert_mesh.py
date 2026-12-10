"""Tests of scripts/convert_mesh.py's SketchUp path: OpenSKP reads
worker/samples/house.skp (a small house and two instanced posts, made with
OpenSKP's writer) and the GLB comes out in metres. Skipped without openskp:

  python3 -m unittest discover -s worker/tests
"""

import importlib.util
import json
import struct
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
SAMPLE = ROOT / "worker" / "samples" / "house.skp"

spec = importlib.util.spec_from_file_location("convert_mesh", ROOT / "scripts" / "convert_mesh.py")
convert_mesh = importlib.util.module_from_spec(spec)
spec.loader.exec_module(convert_mesh)


def glb_json(data: bytes) -> dict:
    length = struct.unpack_from("<I", data, 12)[0]
    return json.loads(data[20:20 + length])


def minimal_glb(gltf: dict, binary: bytes = b"") -> bytes:
    text = json.dumps(gltf).encode()
    text += b" " * (-len(text) % 4)
    chunks = struct.pack("<I4s", len(text), b"JSON") + text
    if binary:
        binary += b"\0" * (-len(binary) % 4)
        chunks += struct.pack("<I4s", len(binary), b"BIN\0") + binary
    return struct.pack("<4sII", b"glTF", 2, 12 + len(chunks)) + chunks


class ScaleGlbTest(unittest.TestCase):
    def test_wraps_scene_roots_and_keeps_binary(self):
        data = minimal_glb({"asset": {"version": "2.0"}, "scene": 0, "scenes": [{"nodes": [0, 1]}],
                            "nodes": [{"mesh": 0}, {"mesh": 0}], "meshes": [{"primitives": []}]}, b"\1\2\3\4")
        out = convert_mesh.scale_glb(data, 0.001, "root")
        gltf = glb_json(out)
        self.assertEqual(gltf["scenes"][0]["nodes"], [2])
        self.assertEqual(gltf["nodes"][2], {"name": "root", "scale": [0.001] * 3, "children": [0, 1]})
        self.assertEqual(struct.unpack_from("<I", out, 8)[0], len(out))
        self.assertTrue(out.endswith(b"BIN\0\1\2\3\4"))

    def test_no_meshes_is_empty(self):
        data = minimal_glb({"asset": {"version": "2.0"}, "scenes": [{"nodes": []}]})
        self.assertEqual(convert_mesh.scale_glb(data, 0.001, "root"), b"")


@unittest.skipUnless(importlib.util.find_spec("openskp"), "openskp not installed")
class SkpTest(unittest.TestCase):
    def test_sample_house_in_metres(self):
        import trimesh  # noqa: PLC0415 - comes with openskp

        data = convert_mesh.convert_skp(SAMPLE)
        scene = trimesh.load(trimesh.util.wrap_as_stream(data), file_type="glb", force="scene")
        size = scene.bounds[1] - scene.bounds[0]
        # 110 x 70 x 80 inches (walls, roof ridge, posts) = 2.79 x 1.78 x 2.03 m
        self.assertAlmostEqual(max(size), 2.794 + 0.254, places=2)
        self.assertLess(max(size), 10)
        names = {m.get("name") for m in glb_json(data).get("materials", [])}
        self.assertTrue({"Wall", "Roof"} <= names)
        # The post component, placed twice, is stored once.
        self.assertLess(len(scene.geometry), len(scene.graph.nodes_geometry))


if __name__ == "__main__":
    sys.exit(unittest.main())
