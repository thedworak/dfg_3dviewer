"""Tests of worker/ome_zarr.py: the full-resolution OME-Zarr pyramid that
volumes.ManifestWriter writes next to the overview of a large stack.

  python3 -m unittest discover -s worker/tests
"""

import json
import math
import sys
import tempfile
import unittest
import zlib
from pathlib import Path

WORKER_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(WORKER_DIR))

try:
    import numpy as np
except ImportError:  # the worker's image has it (Dockerfile.base)
    np = None

if np is not None:
    import ome_zarr
    import volumes


def read_level(root: Path, level: int):
    """A level of the pyramid as a (c, z, y, x) uint8 array, from its chunks."""
    meta = json.loads((root / str(level) / ".zarray").read_text())
    channels, nz, ny, nx = meta["shape"]
    _, cz, cy, cx = meta["chunks"]
    out = np.zeros((channels, nz, ny, nx), dtype=np.uint8)
    for c in range(channels):
        for z in range(math.ceil(nz / cz)):
            for y in range(math.ceil(ny / cy)):
                for x in range(math.ceil(nx / cx)):
                    raw = zlib.decompress((root / str(level) / str(c) / str(z) / str(y) / str(x)).read_bytes())
                    block = np.frombuffer(raw, dtype=np.uint8).reshape(cz, cy, cx)
                    part = out[c, z * cz:(z + 1) * cz, y * cy:(y + 1) * cy, x * cx:(x + 1) * cx]
                    part[...] = block[:part.shape[0], :part.shape[1], :part.shape[2]]
    return out


@unittest.skipIf(np is None, "numpy is not installed")
class PyramidTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.dir = Path(self.tmp.name)

    def tearDown(self):
        self.tmp.cleanup()

    def convert(self, views, channels, max_size=64, voxel=(0.5, 0.5, 2.0)):
        manifest = self.dir / "volume" / "scan.dfgvol"
        manifest.parent.mkdir(parents=True)
        writer = volumes.ManifestWriter(self.dir / "scan.tif", manifest, max_size=max_size)
        writer.add("Scan", "/", views, channels, list(voxel), unit="µm")
        return manifest, writer.finish()

    def test_a_reduced_stack_gets_every_voxel_in_level_0_and_halved_levels(self):
        rng = np.random.default_rng(3)
        nz, ny, nx = 150, 90, 70
        values = rng.integers(0, 4000, size=(nz, ny, nx)).astype(np.uint16)
        manifest, result = self.convert([values], [{"name": "CT", "color": "#ffffff", "bits": 16}])
        series = result["series"][0]
        # The overview is reduced, the pyramid is not.
        self.assertLessEqual(max(series["dims"]), 64)
        multiscale = series["multiscale"]
        self.assertEqual(multiscale["dims"], [nx, ny, nz])
        self.assertEqual(multiscale["chunk"], 64)
        root = manifest.parent / multiscale["path"]
        self.assertTrue(root.is_dir())

        low, high = series["channels"][0]["range"]
        level0 = read_level(root, 0)
        self.assertEqual(level0.shape, (1, nz, ny, nx))
        np.testing.assert_array_equal(level0[0], volumes.map_to_uint8(values, low, high))

        # Each level: the 2×2×2 means of the one above, down to one chunk.
        self.assertEqual(multiscale["levels"], ome_zarr.level_count((nz, ny, nx)))
        above = level0[0]
        for level in range(1, multiscale["levels"]):
            data = read_level(root, level)[0]
            expected_shape = tuple(math.ceil(n / 2) for n in above.shape)
            self.assertEqual(data.shape, expected_shape)
            if above.shape[0] % 2:
                above = np.concatenate([above, above[-1:]])
            np.testing.assert_array_equal(data, ome_zarr.halve(above))
            above = data
        self.assertLessEqual(max(above.shape), 64)

        attrs = json.loads((root / ".zattrs").read_text())
        multiscales = attrs["multiscales"][0]
        self.assertEqual(multiscales["version"], "0.4")
        self.assertEqual([axis["name"] for axis in multiscales["axes"]], ["c", "z", "y", "x"])
        self.assertEqual(multiscales["axes"][1]["unit"], "micrometer")
        scales = [d["coordinateTransformations"][0]["scale"] for d in multiscales["datasets"]]
        self.assertEqual(scales[0], [1.0, 2.0, 0.5, 0.5])
        self.assertEqual(scales[1], [1.0, 4.0, 1.0, 1.0])
        self.assertEqual(attrs["explora4d"]["channels"][0]["range"], [low, high])
        self.assertEqual(attrs["omero"]["channels"][0]["color"], "FFFFFF")
        self.assertEqual(json.loads((root / ".zgroup").read_text()), {"zarr_format": 2})
        self.assertFalse(any(p.name.endswith(".tmp") for p in root.parent.iterdir()))

    def test_channels_are_kept_apart(self):
        nz, ny, nx = 80, 20, 20
        first = np.zeros((nz, ny, nx), dtype=np.uint8)
        first[:, :10] = 200
        second = np.full((nz, ny, nx), 50, dtype=np.uint8)
        second[40:] = 250
        manifest, result = self.convert(
            [first, second],
            [{"name": "A", "color": "#00ff00", "bits": 8}, {"name": "B", "color": "#ff00ff", "bits": 8}],
        )
        series = result["series"][0]
        root = manifest.parent / series["multiscale"]["path"]
        level0 = read_level(root, 0)
        for c, values in enumerate((first, second)):
            low, high = series["channels"][c]["range"]
            np.testing.assert_array_equal(level0[c], volumes.map_to_uint8(values, low, high))
        attrs = json.loads((root / ".zattrs").read_text())
        self.assertEqual([c["label"] for c in attrs["omero"]["channels"]], ["A", "B"])

    def test_a_stack_the_overview_keeps_whole_has_no_pyramid(self):
        values = np.arange(20 * 30 * 40, dtype=np.uint16).reshape(20, 30, 40)
        _, result = self.convert([values], [{"name": "CT", "color": "#ffffff", "bits": 16}], max_size=64)
        self.assertNotIn("multiscale", result["series"][0])

    def test_switched_off(self):
        values = np.zeros((100, 10, 10), dtype=np.uint8)
        enabled = ome_zarr.ENABLED
        ome_zarr.ENABLED = False
        try:
            _, result = self.convert([values], [{"name": "CT", "color": "#ffffff", "bits": 8}])
        finally:
            ome_zarr.ENABLED = enabled
        self.assertNotIn("multiscale", result["series"][0])


if __name__ == "__main__":
    unittest.main()
