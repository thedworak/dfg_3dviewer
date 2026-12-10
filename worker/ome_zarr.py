"""The full-resolution copy of a large volume: an OME-Zarr pyramid next to
the viewer's 8-bit overview (volumes.py), from which the viewer reads the
part in view at the detail the zoom needs (viewer/volume-zarr.js).

The overview stays at most WORKER_VOLUME_MAX_SIZE voxels along each axis
(512): a micro-CT of 2000³ voxels loses three quarters of its detail there.
A stack with an axis longer than that is also written here, in OME-NGFF 0.4
(Zarr version 2):

  volume/<name>/<series>.ome.zarr/
    .zgroup, .zattrs          the group; "multiscales" (axes c, z, y, x, a
                              scale per level in the stack's unit), "omero"
                              (channel names, colours, windows) and
                              "explora4d" (each channel's value range and
                              threshold, as in the .dfgvol)
    0/.zarray, 0/<c>/<z>/<y>/<x>   level 0: every voxel of the source
    1/..., 2/...              each level half the previous along each axis
                              (2×2×2 block means), down to one chunk

Voxels are uint8, mapped with the overview's range for each channel - the
viewer shows the detail with the same windows. Chunks are 64³ voxels of one
channel, zlib-compressed ("zlib", which browsers decode as "deflate"); every
chunk is written, empty ones too, so a missing chunk is an error rather than
a server's answer for a file it does not have.

Written in one pass over the source, a slab of 64 planes at a time: each
level keeps the planes it has not written yet, at most a chunk deep.

Configuration (environment):
  WORKER_VOLUME_ZARR            "0" writes no pyramid (default "1")
  WORKER_VOLUME_ZARR_MAX_SIZE   longest axis of level 0 (default 8192);
                                longer stacks are reduced by an integer
                                factor first, as the overview is
"""

import json
import math
import os
import shutil
import zlib
from pathlib import Path

import numpy as np

ENABLED = os.environ.get("WORKER_VOLUME_ZARR", "1") not in ("0", "false", "no", "")
MAX_SIZE = int(os.environ.get("WORKER_VOLUME_ZARR_MAX_SIZE", "8192"))
CHUNK = 64
COMPRESSION_LEVEL = 6
SUFFIX = ".ome.zarr"
# NGFF unit names of the units the converters give.
NGFF_UNITS = {"µm": "micrometer", "um": "micrometer", "mm": "millimeter", "nm": "nanometer", "cm": "centimeter", "m": "meter"}


def wanted(shape_zyx, overview_size) -> bool:
    """A pyramid is worth writing when the overview lost detail."""
    return ENABLED and max(shape_zyx) > overview_size


def level_count(shape_zyx) -> int:
    """Levels down to one chunk along the longest axis."""
    longest = max(shape_zyx)
    return max(1, math.ceil(math.log2(max(1, longest) / CHUNK)) + 1)


def halve(planes):
    """2×2×2 block means of (z, y, x) uint8 planes - z even, y and x padded
    at their edge - as uint8."""
    nz, ny, nx = planes.shape
    if ny % 2 or nx % 2:
        planes = np.pad(planes, ((0, 0), (0, ny % 2), (0, nx % 2)), mode="edge")
    values = planes.astype(np.uint16)
    summed = values[0::2] + values[1::2]
    summed = summed[:, 0::2] + summed[:, 1::2]
    summed = summed[:, :, 0::2] + summed[:, :, 1::2]
    return ((summed + 4) // 8).astype(np.uint8)


class _Level:
    """One level's planes not written yet, and where its next chunk row goes."""

    def __init__(self, root: Path, index: int, shape_zyx, channels: int):
        self.root = root / str(index)
        self.index = index
        self.shape = shape_zyx
        self.channels = channels
        self.pending = [None] * channels
        self.next_row = 0
        self.root.mkdir(parents=True, exist_ok=True)
        (self.root / ".zarray").write_text(json.dumps({
            "zarr_format": 2,
            "shape": [channels, *shape_zyx],
            "chunks": [1, CHUNK, CHUNK, CHUNK],
            "dtype": "|u1",
            "compressor": {"id": "zlib", "level": COMPRESSION_LEVEL},
            "fill_value": 0,
            "order": "C",
            "filters": None,
            "dimension_separator": "/",
        }, indent=1))

    def add(self, channel: int, planes):
        held = self.pending[channel]
        self.pending[channel] = planes if held is None else np.concatenate([held, planes])

    def write_ready(self, final=False):
        """Writes the chunk rows that are complete (all of them at the end)."""
        nz, ny, nx = self.shape
        while True:
            depth = min(CHUNK, nz - self.next_row * CHUNK)
            if depth <= 0:
                return
            held = [p.shape[0] if p is not None else 0 for p in self.pending]
            if min(held) < depth and not (final and min(held) > 0):
                return
            for channel in range(self.channels):
                slab, self.pending[channel] = self.pending[channel][:depth], self.pending[channel][depth:]
                self._write_row(channel, self.next_row, slab)
            self.next_row += 1

    def _write_row(self, channel, row, slab):
        nz, ny, nx = self.shape
        depth = slab.shape[0]
        for cy in range(math.ceil(ny / CHUNK)):
            for cx in range(math.ceil(nx / CHUNK)):
                block = np.zeros((CHUNK, CHUNK, CHUNK), dtype=np.uint8)
                part = slab[:, cy * CHUNK:(cy + 1) * CHUNK, cx * CHUNK:(cx + 1) * CHUNK]
                block[:depth, :part.shape[1], :part.shape[2]] = part
                target = self.root / str(channel) / str(row) / str(cy) / str(cx)
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(zlib.compress(block.tobytes(), COMPRESSION_LEVEL))


def _shapes(shape_zyx, levels):
    shapes = [tuple(shape_zyx)]
    for _ in range(1, levels):
        shapes.append(tuple(max(1, math.ceil(n / 2)) for n in shapes[-1]))
    return shapes


def write_pyramid(target: Path, name: str, views, channels, voxel_size, unit, reduce_zyx, to_uint8):
    """Writes the pyramid of one stack to target (<series>.ome.zarr).

    views - a (z, y, x) array-like per channel, of the source; reduce_zyx -
    the integer factors that bring it under MAX_SIZE (volumes.reduction);
    to_uint8(channel, values) maps a slab of float values to uint8 with the
    channel's range; voxel_size - [x, y, z] of the source voxels in unit.
    Returns the pyramid's description for the .dfgvol: its path's name, the
    dims of level 0 and the number of levels."""
    from volumes import downsample  # the overview's block means

    if target.exists():
        shutil.rmtree(target)
    partial = target.with_name(target.name + ".tmp")
    if partial.exists():
        shutil.rmtree(partial)
    partial.mkdir(parents=True)

    fz, fy, fx = reduce_zyx
    nz, ny, nx = views[0].shape
    shape0 = (math.ceil(nz / fz), math.ceil(ny / fy), math.ceil(nx / fx))
    levels = level_count(shape0)
    shapes = _shapes(shape0, levels)
    pyramid = [_Level(partial, k, shape, len(views)) for k, shape in enumerate(shapes)]

    # Down the pyramid: a level passes on its planes in pairs.
    carry = [[None] * len(views) for _ in range(levels)]

    def feed(level, channel, planes):
        pyramid[level].add(channel, planes)
        if level + 1 >= levels:
            return
        held = planes if carry[level][channel] is None else np.concatenate([carry[level][channel], planes])
        even = held.shape[0] - held.shape[0] % 2
        carry[level][channel] = held[even:] if even < held.shape[0] else None
        if even:
            feed(level + 1, channel, halve(held[:even]))

    source_planes = CHUNK * fz
    for start in range(0, nz, source_planes):
        for channel, view in enumerate(views):
            sub = view[start:start + source_planes]
            values = downsample(sub, reduce_zyx) if reduce_zyx != (1, 1, 1) else np.asarray(sub, dtype=np.float32)
            feed(0, channel, to_uint8(channel, values))
        for level in pyramid:
            level.write_ready()
    # The odd last plane of each level, halved with itself.
    for level in range(levels - 1):
        for channel in range(len(views)):
            if carry[level][channel] is not None:
                last = carry[level][channel]
                feed(level + 1, channel, halve(np.concatenate([last, last])))
                carry[level][channel] = None
    for level in pyramid:
        level.write_ready(final=True)

    sx, sy, sz = (v * f for v, f in zip(voxel_size, (fx, fy, fz)))
    space_unit = NGFF_UNITS.get(str(unit))
    axes = [{"name": "c", "type": "channel"}] + [
        {"name": axis, "type": "space", **({"unit": space_unit} if space_unit else {})} for axis in ("z", "y", "x")
    ]
    datasets = [
        {"path": str(k), "coordinateTransformations": [{"type": "scale", "scale": [1.0] + [float(f"{s * 2 ** k:.6g}") for s in (sz, sy, sx)]}]}
        for k in range(levels)
    ]
    (partial / ".zgroup").write_text(json.dumps({"zarr_format": 2}))
    (partial / ".zattrs").write_text(json.dumps({
        "multiscales": [{"version": "0.4", "name": name, "axes": axes, "datasets": datasets, "type": "mean"}],
        "omero": {
            "name": name,
            "channels": [
                {
                    "label": channel.get("name", f"Channel {i + 1}"),
                    "color": str(channel.get("color", "#ffffff")).lstrip("#").upper(),
                    "active": True,
                    "window": {"min": 0, "max": 255, "start": 0, "end": 255},
                }
                for i, channel in enumerate(channels)
            ],
            "rdefs": {"model": "color"},
        },
        "explora4d": {
            "channels": [{"range": channel.get("range"), "threshold": channel.get("threshold")} for channel in channels],
            "unit": unit,
        },
    }, ensure_ascii=False, indent=1))
    partial.replace(target)
    return {"path": target.name, "dims": [shape0[2], shape0[1], shape0[0]], "levels": levels, "chunk": CHUNK}
