#!/usr/bin/env python3
"""The sample of a volume larger than the viewer's overview: a synthetic
micro-CT of a drill core, converted as the worker converts an upload
(worker/volumes.py, worker/ome_zarr.py) - the 8-bit overview (.dfgvol) and
the full-resolution OME-Zarr pyramid the viewer reads detail from.

  python3 scripts/build-volume-zarr-sample.py [out_dir]

Writes into viewer/examples/volumes/ (or out_dir):
  volume/drill-core.dfgvol
  volume/drill-core/core.u8.gz              the overview, 256 × 256 × 256
  volume/drill-core/core.ome.zarr/          1024 × 1024 × 256, 5 levels

The core (z up) is a cylinder of layered stone with pores (air), dense
grains, a hairline crack and a scale cut into its side every 16 voxels -
detail that the overview, a quarter as fine across, blurs: the grooves,
the crack and the smallest pores only read in the pyramid's full
resolution. Voxel 10 µm (10.24 × 10.24 × 2.56 mm).
"""

import math
import shutil
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "worker"))

import volumes  # noqa: E402

NX = NY = 1024
NZ = 256
# The overview's longest axis: a quarter of the core across, so that the
# detail is plainly finer (the worker's default is 512).
OVERVIEW = 256
VOXEL_UM = 10.0
RADIUS = 0.45 * NX
SEED = 7


def features(rng):
    """Spheres: (z, y, x, radius, value) - pores (0) and dense grains."""
    spheres = []
    for count, (r_lo, r_hi), value in ((1600, (2, 7), 0), (400, (2, 5), 235)):
        for _ in range(count):
            radius = rng.uniform(r_lo, r_hi)
            # Inside the core, away from its side.
            angle = rng.uniform(0, 2 * math.pi)
            distance = math.sqrt(rng.uniform(0, 1)) * (RADIUS - radius - 6)
            spheres.append((
                rng.uniform(radius, NZ - radius),
                NY / 2 + distance * math.sin(angle),
                NX / 2 + distance * math.cos(angle),
                radius,
                value,
            ))
    return spheres


class Core:
    """The core as a (z, y, x) uint8 array-like, made a slab at a time."""

    def __init__(self):
        self.shape = (NZ, NY, NX)
        self.dtype = np.dtype(np.uint8)
        yy, xx = np.mgrid[0:NY, 0:NX].astype(np.float32)
        dy, dx = yy - NY / 2 + 0.5, xx - NX / 2 + 0.5
        self.r = np.sqrt(dx * dx + dy * dy)
        self.angle = np.arctan2(dy, dx)
        # Layer boundaries undulate across the core.
        self.wave = 6.0 * np.sin(xx / 97.0) + 4.0 * np.cos(yy / 61.0)
        self.inside = self.r <= RADIUS
        # The scale: grooves on the side, over a sixth of the way round.
        self.side = (self.r > RADIUS - 3) & (self.angle > 0.2) & (self.angle < 1.25)
        # A hairline crack: a slightly bent plane through the core.
        self.crack = np.abs(0.31 * (xx - NX / 2) + 0.12 * (yy - NY / 2) + 0.0004 * (xx - NX / 2) ** 2)
        self.spheres = features(np.random.default_rng(SEED))

    def __getitem__(self, key):
        if not isinstance(key, slice):
            key = slice(key, key + 1)
        start, stop, _ = key.indices(NZ)
        out = np.zeros((max(0, stop - start), NY, NX), dtype=np.uint8)
        for i, z in enumerate(range(start, stop)):
            depth = z + self.wave
            band = np.floor(depth / 48.0).astype(np.int32)
            plane = np.where(band % 3 == 0, 120, np.where(band % 3 == 1, 150, 170)).astype(np.uint8)
            crack = (self.crack - (z - NZ / 2) * 2.1) ** 2 < 0.6
            plane[crack & (self.r < RADIUS * 0.8)] = 20
            if z % 16 in (0, 1):
                plane[self.side] = 0
            plane[~self.inside] = 0
            out[i] = plane
        for cz, cy, cx, radius, value in self.spheres:
            z0, z1 = max(start, int(cz - radius)), min(stop, int(cz + radius) + 1)
            if z0 >= z1:
                continue
            y0, y1 = max(0, int(cy - radius)), min(NY, int(cy + radius) + 1)
            x0, x1 = max(0, int(cx - radius)), min(NX, int(cx + radius) + 1)
            zz, yy, xx = np.ogrid[z0:z1, y0:y1, x0:x1]
            ball = (zz - cz) ** 2 + (yy - cy) ** 2 + (xx - cx) ** 2 <= radius * radius
            block = out[z0 - start:z1 - start, y0:y1, x0:x1]
            block[ball] = value
        return out


def main():
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "viewer" / "examples" / "volumes"
    manifest = out / "volume" / "drill-core.dfgvol"
    if manifest.with_suffix("").exists():
        shutil.rmtree(manifest.with_suffix(""))
    manifest.parent.mkdir(parents=True, exist_ok=True)
    writer = volumes.ManifestWriter(out / "drill-core.ome.tif", manifest, max_size=OVERVIEW, log_prefix="[sample]")
    writer.add(
        "Core", "/", [Core()],
        [{"name": "X-ray density", "color": "#ffffff", "bits": 8}],
        [VOXEL_UM, VOXEL_UM, VOXEL_UM], unit="µm",
        acquisition={"note": "synthetic micro-CT (scripts/build-volume-zarr-sample.py)"},
    )
    result = writer.finish()
    size = sum(p.stat().st_size for p in manifest.with_suffix("").rglob("*") if p.is_file())
    print(manifest, result["series"][0]["dims"], result["series"][0]["multiscale"], f"{size / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
