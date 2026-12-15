"""Zeiss CZI (czi.py, through pylibCZIrw) and Imaris IMS (ims.py, HDF5)
stacks: written here by the same libraries, read back as volumes."""

import gzip
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

try:
    import numpy as np
except ImportError:  # pragma: no cover
    np = None
try:
    from pylibCZIrw import czi as pyczi
except ImportError:  # pragma: no cover
    pyczi = None
try:
    import h5py
except ImportError:  # pragma: no cover
    h5py = None

if np is not None:
    import volumes


def cells(nz=6, ny=30, nx=40, seed=1):
    """Two channels (z, y, x): a bright ball, and a shell round it."""
    rng = np.random.default_rng(seed)
    z, y, x = np.mgrid[0:nz, 0:ny, 0:nx]
    r = np.sqrt(((x - nx / 2) / 1.0) ** 2 + ((y - ny / 2) / 1.0) ** 2 + ((z - nz / 2) * 4.0) ** 2)
    ball = np.where(r < 9, 3000, 200) + rng.integers(0, 50, r.shape)
    shell = np.where((r > 10) & (r < 14), 2000, 100) + rng.integers(0, 50, r.shape)
    return ball.astype(np.uint16), shell.astype(np.uint16)


class Base(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.dir = Path(self.tmp.name)

    def tearDown(self):
        self.tmp.cleanup()

    def convert(self, module, source):
        manifest = volumes.manifest_path_for(source)
        manifest.parent.mkdir(parents=True, exist_ok=True)
        result = module.convert(source, manifest)
        series = result["series"][0]
        nx, ny, nz = series["dims"]
        with gzip.open(manifest.parent / series["data"], "rb") as file:
            voxels = np.frombuffer(file.read(), dtype=np.uint8).reshape(len(series["channels"]), nz, ny, nx)
        return result, series, voxels

    def assert_same(self, voxels, values):
        self.assertGreater(np.corrcoef(voxels.ravel().astype(float), values.ravel().astype(float))[0, 1], 0.99)


@unittest.skipIf(np is None or pyczi is None, "numpy or pylibCZIrw not installed")
class CziTest(Base):
    def test_stack_two_channels_two_time_points(self):
        import czi  # noqa: PLC0415

        ball, shell = cells()
        source = self.dir / "cells.czi"
        with pyczi.create_czi(str(source), exist_ok=True) as writer:
            for t in range(2):
                for c, values in enumerate((ball, shell)):
                    for z in range(values.shape[0]):
                        writer.write(values[z] + t, plane={"C": c, "Z": z, "T": t})
            writer.write_metadata("Cells", channel_names={0: "DAPI", 1: "Membrane"}, scale_x=0.2e-6, scale_y=0.2e-6, scale_z=0.8e-6)
        self.assertIn("czi", czi.FORMATS)
        result, series, voxels = self.convert(czi, source)
        self.assertEqual(series["dims"], [40, 30, 6])
        self.assertEqual(series["voxelSize"], [0.2, 0.2, 0.8])
        self.assertEqual(series["unit"], "µm")
        self.assertEqual(series["frames"], 2)
        self.assertEqual([c["name"] for c in series["channels"]], ["DAPI", "Membrane"])
        self.assertEqual([c["bits"] for c in series["channels"]], [16, 16])
        self.assert_same(voxels[0], ball)
        self.assert_same(voxels[1], shell)

    def test_single_plane_and_not_a_czi(self):
        import czi  # noqa: PLC0415

        source = self.dir / "flat.czi"
        with pyczi.create_czi(str(source), exist_ok=True) as writer:
            writer.write(np.zeros((20, 20), np.uint8), plane={"C": 0, "Z": 0, "T": 0})
        with self.assertRaises(czi.CziError):
            self.convert(czi, source)
        broken = self.dir / "broken.czi"
        broken.write_bytes(b"not a czi" * 10)
        with self.assertRaises(czi.CziError):
            self.convert(czi, broken)


def chars(value):
    """An attribute as Imaris writes it: an array of one-character strings."""
    return np.array(list(str(value)), dtype="S1")


@unittest.skipIf(np is None or h5py is None, "numpy or h5py not installed")
class ImsTest(Base):
    def write_ims(self, path, channels, times=2, extent=(8.0, 6.0, 4.8), unit="um"):
        nz, ny, nx = channels[0].shape
        with h5py.File(path, "w") as file:
            info = file.create_group("DataSetInfo/Image")
            for key, value in {"X": nx, "Y": ny, "Z": nz, "Unit": unit, "Name": "Cells",
                               "ExtMin0": 0, "ExtMin1": 0, "ExtMin2": 0,
                               "ExtMax0": extent[0], "ExtMax1": extent[1], "ExtMax2": extent[2]}.items():
                info.attrs[key] = chars(value)
            for c, (name, colour) in enumerate([("DAPI", "0 0 1"), ("Membrane", "1 0.5 0")][:len(channels)]):
                group = file.create_group(f"DataSetInfo/Channel {c}")
                group.attrs["Name"] = chars(name)
                group.attrs["Color"] = chars(colour)
            file.create_group("DataSetInfo/Imaris").attrs["Version"] = chars("9.0")
            for t in range(times):
                for c, values in enumerate(channels):
                    group = file.create_group(f"DataSet/ResolutionLevel 0/TimePoint {t}/Channel {c}")
                    # Padded to whole chunks, as Imaris stores it.
                    padded = np.zeros((8, 32, 48), dtype=values.dtype)
                    padded[:nz, :ny, :nx] = values + t
                    group.create_dataset("Data", data=padded, chunks=(8, 32, 48))
                    for axis, n in zip("XYZ", (nx, ny, nz)):
                        group.attrs[f"ImageSize{axis}"] = chars(n)
                # A coarser level, as Imaris adds: not read.
                file.create_dataset(f"DataSet/ResolutionLevel 1/TimePoint {t}/Channel 0/Data", data=np.zeros((4, 16, 24), np.uint16))

    def test_stack_padding_cut_off(self):
        import ims  # noqa: PLC0415

        ball, shell = cells()
        source = self.dir / "cells.ims"
        self.write_ims(source, [ball, shell])
        self.assertIn("ims", ims.FORMATS)
        result, series, voxels = self.convert(ims, source)
        self.assertEqual(series["name"], "Cells")
        self.assertEqual(series["dims"], [40, 30, 6])
        self.assertEqual(series["voxelSize"], [0.2, 0.2, 0.8])
        self.assertEqual(series["unit"], "µm")
        self.assertEqual(series["frames"], 2)
        self.assertEqual([(c["name"], c["color"]) for c in series["channels"]], [("DAPI", "#0000ff"), ("Membrane", "#ff8000")])
        self.assertEqual(series["acquisition"], {"software": "Imaris 9.0"})
        self.assert_same(voxels[0], ball)
        self.assert_same(voxels[1], shell)

    def test_not_an_ims(self):
        import ims  # noqa: PLC0415

        source = self.dir / "other.ims"
        with h5py.File(source, "w") as file:
            file.create_dataset("something", data=np.zeros(3))
        with self.assertRaises(ims.ImsError):
            self.convert(ims, source)
        broken = self.dir / "broken.ims"
        broken.write_bytes(b"no hdf5 here")
        with self.assertRaises(ims.ImsError):
            self.convert(ims, broken)


if __name__ == "__main__":
    unittest.main()
