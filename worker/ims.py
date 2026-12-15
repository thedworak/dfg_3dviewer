"""Imaris .ims image stacks -> volumes the viewer renders (viewer/volume.js).

An .ims (Imaris 5.5 and later, Bitplane / Oxford Instruments) is an HDF5
file:

    DataSet/ResolutionLevel <r>/TimePoint <t>/Channel <c>/Data   (z, y, x)
    DataSetInfo/Image      X, Y, Z (sizes), ExtMin0..2, ExtMax0..2, Unit
    DataSetInfo/Channel <c> Name, Color ("r g b", 0 to 1)

with the attributes written as arrays of one-character strings. The Data
arrays are padded to their chunks: only the image's own size is read.

Each file becomes one volume of 8-bit voxels (output and manifest:
volumes.py), read from resolution level 0 (the full one) - the voxel size
from the extents over the sizes, the channels' names and colours from
DataSetInfo; of a time series only the first time point is drawn
(`frames` says how many there are).

Also usable on its own: python3 ims.py sample.ims [out_dir]
"""

from pathlib import Path

import numpy as np

from volumes import MAX_SIZE, ManifestWriter, VolumeError, default_colors, microns_per_unit, run_cli

FORMATS = {"ims"}


class ImsError(VolumeError):
    """Nothing in the .ims can be shown as a volume."""


def _h5py():
    try:
        import h5py  # noqa: PLC0415 - optional: only for .ims files
    except ImportError as exc:  # pragma: no cover - the worker image has it
        raise ImsError("Reading .ims needs h5py (pip install h5py)") from exc
    return h5py


def text(value):
    """An Imaris attribute (an array of one-character strings, bytes or a
    string) as a string."""
    if value is None:
        return ""
    if isinstance(value, bytes):
        return value.decode("latin-1")
    if isinstance(value, np.ndarray):
        if value.dtype.kind == "S":
            return b"".join(value.ravel().tolist()).decode("latin-1")
        if value.dtype.kind == "U":
            return "".join(value.ravel().tolist())
        return " ".join(str(v) for v in value.ravel().tolist())
    return str(value)


def number(value, fallback=None):
    try:
        return float(text(value).strip())
    except ValueError:
        return fallback


def _colour(value, fallback):
    parts = text(value).split()
    try:
        r, g, b = (min(1.0, max(0.0, float(p))) for p in parts[:3])
    except ValueError:
        return fallback
    if len(parts) < 3 or (r, g, b) == (0.0, 0.0, 0.0):
        return fallback
    return "#{:02x}{:02x}{:02x}".format(*(round(v * 255) for v in (r, g, b)))


class ImsChannelView:
    """A (z, y, x) view of one channel's Data, its padding cut off, read
    when sliced."""

    def __init__(self, data, shape):
        self.data, self.shape = data, shape

    def __getitem__(self, key):
        nz, ny, nx = self.shape
        start, stop, step = key.indices(nz)
        return np.asarray(self.data[start:stop:step, :ny, :nx], dtype=np.float32)


def convert(source: Path, manifest: Path, max_size: int = MAX_SIZE, log_prefix: str = "") -> dict:
    """Writes the manifest and the volume of `source`. Raises ImsError when
    it cannot be shown."""
    h5py = _h5py()
    writer = ManifestWriter(source, manifest, max_size, log_prefix, label="IMS")
    try:
        file = h5py.File(source, "r")
    except OSError as exc:
        raise ImsError(f"{source.name} is not an Imaris file: {exc}") from exc
    with file:
        level = file.get("DataSet/ResolutionLevel 0")
        if level is None:
            raise ImsError(f"{source.name} is not an Imaris file (no DataSet/ResolutionLevel 0)")
        times = sorted((name for name in level if name.startswith("TimePoint ")), key=lambda n: int(n.split()[-1]))
        if not times:
            raise ImsError(f"{source.name}: no time point")
        first = level[times[0]]
        channel_names = sorted((name for name in first if name.startswith("Channel ")), key=lambda n: int(n.split()[-1]))
        info = file.get("DataSetInfo/Image")
        attrs = info.attrs if info is not None else {}
        data = [first[name]["Data"] for name in channel_names if "Data" in first[name]]
        if not data:
            raise ImsError(f"{source.name}: no image data")
        # The image's own size: DataSetInfo/Image, else the channel's, else the array's.
        stored = data[0].shape
        own = first[channel_names[0]].attrs
        size = [int(number(attrs.get(axis), 0) or number(own.get(f"ImageSize{axis}"), 0) or stored[2 - i])
                for i, axis in enumerate("XYZ")]
        nx, ny, nz = (min(s, stored[2 - i]) for i, s in enumerate(size))
        if nz < 2:
            raise ImsError(f"{source.name}: a single plane, not a stack")
        extent = [(number(attrs.get(f"ExtMin{i}"), 0.0), number(attrs.get(f"ExtMax{i}"), None)) for i in range(3)]
        scale = microns_per_unit(text(attrs.get("Unit")) or "um")
        if all(high is not None and high > low for low, high in extent):
            voxel = [(high - low) / n for (low, high), n in zip(extent, (nx, ny, nz))]
            voxel, unit = ([v * scale for v in voxel], "µm") if scale else (voxel, "px")
        else:
            voxel, unit = [1.0, 1.0, 1.0], "px"
        colours = default_colors(len(data))
        channels = []
        for c, name in enumerate(channel_names[:len(data)]):
            described = file.get(f"DataSetInfo/{name}")
            described = described.attrs if described is not None else {}
            channels.append({
                "name": text(described.get("Name")).strip() or name,
                "color": _colour(described.get("Color"), colours[c]),
                "bits": data[c].dtype.itemsize * 8,
            })
        acquisition = {}
        microscope = file.get("DataSetInfo/Imaris")
        if microscope is not None and text(microscope.attrs.get("Version")):
            acquisition["software"] = f"Imaris {text(microscope.attrs.get('Version')).strip()}"
        name = text(attrs.get("Name")).strip() or source.stem
        writer.add(
            name, source.name, [ImsChannelView(d, (nz, ny, nx)) for d in data], channels, voxel, unit=unit,
            frames=len(times), acquisition=acquisition,
        )
        try:
            return writer.finish()
        except VolumeError as exc:
            raise ImsError(str(exc)) from exc


if __name__ == "__main__":
    run_cli(convert, "Usage: python3 ims.py sample.ims [out_dir]")
