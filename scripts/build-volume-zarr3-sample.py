#!/usr/bin/env python3
"""The sample of an OME-Zarr in Zarr version 3 (OME-NGFF 0.5): a synthetic
time series of a dividing cell, written with zarr-python as microscopes'
converters write them - sharded, 16-bit, Blosc and Zstandard.

  pip install "zarr>=3" numcodecs numpy
  python3 scripts/build-volume-zarr3-sample.py [out_dir]

Writes into viewer/examples/volumes/ (or out_dir):
  dividing-cell.ome.zarr/
    zarr.json        the group: attributes.ome (version 0.5, multiscales
                     with axes t, c, z, y, x in µm and seconds, omero
                     channels with their colours and windows)
    0/zarr.json, 0/c/<t>/<c>/0/0/0    level 0, 10 × 2 × 24 × 80 × 80: a
                     shard per time point and channel (its index at the
                     end, crc32c), chunks of 12 × 40 × 40 inside it,
                     Blosc (Zstandard, byte shuffle)
    1/...            level 1, half across: a shard of Zstandard chunks

Channel 1 (green): the nucleus, round, then long, then two; channel 2
(magenta): the cell's membrane, pinched in the middle as it divides.
Voxel 0.5 × 0.5 × 1 µm, a time point every 5 minutes.
"""

import sys
from pathlib import Path

import numpy as np
import zarr
from zarr.codecs import BloscCodec, ZstdCodec

ROOT = Path(__file__).resolve().parent.parent
NT, NC, NZ, NY, NX = 10, 2, 24, 80, 80
VOXEL = (1.0, 0.5, 0.5)
SEED = 3


def blob(z, y, x, center, radius):
    d = ((z - center[0]) / radius[0]) ** 2 + ((y - center[1]) / radius[1]) ** 2 + ((x - center[2]) / radius[2]) ** 2
    return np.exp(-d * 2.5)


def frame(t, rng):
    z, y, x = np.mgrid[0:NZ, 0:NY, 0:NX].astype(np.float32)
    phase = t / (NT - 1)
    # The two halves move apart along x.
    apart = 30.0 * max(0.0, phase - 0.15) / 0.85
    middle = (NZ / 2, NY / 2, NX / 2)
    if phase < 0.3:
        nucleus = blob(z, y, x, middle, (5, 9 + 7 * phase, 9 + 12 * phase))
    else:
        nucleus = sum(blob(z, y, x, (middle[0], middle[1], middle[2] + s * (apart / 2 + 4)), (5, 8, 8)) for s in (-1, 1))
    # The membrane: a shell round both halves, pinched between them.
    shell = np.zeros_like(z)
    for s in (-1, 1):
        cz, cy, cx = middle[0], middle[1], middle[2] + s * apart / 2
        r = np.sqrt(((z - cz) / 0.55) ** 2 + (y - cy) ** 2 + (x - cx) ** 2)
        shell = np.maximum(shell, np.exp(-((r - 15) / 1.8) ** 2))
    noise = rng.normal(0, 1, size=z.shape).astype(np.float32)
    green = 300 + 3200 * nucleus + 2 * noise
    magenta = 200 + 2400 * shell + 2 * noise
    return np.clip(np.stack([green, magenta]), 0, 65535).astype(np.uint16)


def main():
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "viewer" / "examples" / "volumes"
    target = out / "dividing-cell.ome.zarr"
    rng = np.random.default_rng(SEED)
    data = np.stack([frame(t, rng) for t in range(NT)])
    # Level 1: 2 × 2 means across (z kept).
    half = data.reshape(NT, NC, NZ, NY // 2, 2, NX // 2, 2).mean(axis=(4, 6)).astype(np.uint16)

    group = zarr.open_group(str(target), mode="w", zarr_format=3)
    group.create_array(
        "0", shape=data.shape, dtype="uint16", chunks=(1, 1, 12, 40, 40), shards=(1, 1, NZ, NY, NX),
        compressors=BloscCodec(cname="zstd", clevel=5, shuffle="shuffle"), fill_value=0,
        dimension_names=["t", "c", "z", "y", "x"],
    )[...] = data
    group.create_array(
        "1", shape=half.shape, dtype="uint16", chunks=(1, 1, 12, 40, 40), shards=(1, 1, NZ, NY // 2, NX // 2),
        compressors=ZstdCodec(level=5), fill_value=0, dimension_names=["t", "c", "z", "y", "x"],
    )[...] = half

    def window(channel):
        values = data[:, channel]
        return {"start": float(np.percentile(values, 0.1)), "end": float(np.percentile(values, 99.95)), "min": 0, "max": 65535}

    group.attrs["ome"] = {
        "version": "0.5",
        "multiscales": [{
            "name": "Dividing cell",
            "axes": [
                {"name": "t", "type": "time", "unit": "second"},
                {"name": "c", "type": "channel"},
                {"name": "z", "type": "space", "unit": "micrometer"},
                {"name": "y", "type": "space", "unit": "micrometer"},
                {"name": "x", "type": "space", "unit": "micrometer"},
            ],
            "datasets": [
                {"path": "0", "coordinateTransformations": [{"type": "scale", "scale": [300.0, 1.0, VOXEL[0], VOXEL[1], VOXEL[2]]}]},
                {"path": "1", "coordinateTransformations": [{"type": "scale", "scale": [300.0, 1.0, VOXEL[0], VOXEL[1] * 2, VOXEL[2] * 2]}]},
            ],
        }],
        "omero": {
            "name": "Dividing cell",
            "channels": [
                {"label": "Nucleus", "color": "00FF00", "active": True, "window": window(0)},
                {"label": "Membrane", "color": "FF00FF", "active": True, "window": window(1)},
            ],
        },
    }
    size = sum(f.stat().st_size for f in target.rglob("*") if f.is_file())
    print(f"{target}: {size / 1e6:.2f} MB")


if __name__ == "__main__":
    main()
