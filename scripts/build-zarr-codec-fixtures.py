#!/usr/bin/env python3
"""Chunks compressed as numcodecs compresses them, for the test of the
viewer's own decoders (viewer/zarr-codecs.js): Blosc with each of its
codecs and shuffles, Zstandard and LZ4 on their own.

  pip install numcodecs numpy
  python3 scripts/build-zarr-codec-fixtures.py

Writes tests/fixtures/zarr-codecs/:
  u2.raw, f4.raw        the values (13 × 17 × 19, little-endian): an odd
                        size, so that Blosc's last block is short
  u2-<codec>-<shuffle>.blosc   blosclz, lz4, lz4hc, zlib, zstd × noshuffle,
                        shuffle, bitshuffle; blocks of 4096 bytes
  f4-<codec>-bitshuffle.blosc
  u2.zstd, u2.lz4       numcodecs' Zstd and LZ4
  cases.json            [file, raw file, codec id]
"""

import json
from pathlib import Path

import numpy as np
from numcodecs import LZ4, Blosc, Zstd

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "tests" / "fixtures" / "zarr-codecs"
SHUFFLES = {"noshuffle": Blosc.NOSHUFFLE, "shuffle": Blosc.SHUFFLE, "bitshuffle": Blosc.BITSHUFFLE}
CODECS = ["blosclz", "lz4", "lz4hc", "zlib", "zstd"]


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    rng = np.random.default_rng(5)
    shape = (13, 17, 19)
    ramp = np.indices(shape).sum(0)
    values = {
        "u2": (ramp * 40 + rng.normal(0, 30, shape) + 1000).astype("<u2"),
        "f4": (ramp * 0.5 + rng.normal(0, 0.3, shape)).astype("<f4"),
    }
    cases = []
    for name, array in values.items():
        (OUT / f"{name}.raw").write_bytes(array.tobytes())
        shuffles = SHUFFLES if name == "u2" else {"bitshuffle": Blosc.BITSHUFFLE}
        for codec in CODECS:
            for label, shuffle in shuffles.items():
                file = f"{name}-{codec}-{label}.blosc"
                (OUT / file).write_bytes(Blosc(cname=codec, clevel=5, shuffle=shuffle, blocksize=4096).encode(array))
                cases.append([file, f"{name}.raw", "blosc"])
    (OUT / "u2.zstd").write_bytes(Zstd(level=3).encode(values["u2"]))
    (OUT / "u2.lz4").write_bytes(LZ4().encode(values["u2"]))
    cases += [["u2.zstd", "u2.raw", "zstd"], ["u2.lz4", "u2.raw", "lz4"]]
    (OUT / "cases.json").write_text(json.dumps(cases, indent=1) + "\n")
    print(f"{len(cases)} cases in {OUT}")


if __name__ == "__main__":
    main()
