#!/usr/bin/env python3
"""TIFFs shown as 2D images (viewer/tiff-image.js), in viewer/examples/images:

    survey-map.tif   the survey map of the IIIF example (build-iiif-tiles.py),
                     4096 x 3072, as a pyramidal TIFF: tiles of 256, JPEG,
                     the reduced copies (2048, 1024, 512 across) as the pages
                     after the first, as GDAL, libvips and slide scanners
                     write them. The viewer reads only the tiles it shows,
                     by HTTP range requests.
    scan-16bit.tif   a 16-bit grey scan of one page (1024 x 768, Deflate,
                     600 dpi) whose values use a narrow part of the range:
                     mapped to 8 bits between its own extremes.

With --subifds the reduced copies of survey-map.tif are SubIFDs of the first
page instead (OME-TIFF's way), to a file named survey-map-subifds.tif.

Deterministic. Needs numpy, Pillow, tifffile and imagecodecs (JPEG).

Usage: python3 scripts/build-tiff-samples.py [--subifds]
"""

import argparse
import importlib.util
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "viewer" / "examples" / "images"


def survey_map():
    spec = importlib.util.spec_from_file_location("iiif_tiles", ROOT / "scripts" / "build-iiif-tiles.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module.survey_map().convert("RGB")


def write_pyramid(path, image, subifds=False):
    import tifffile

    levels = [np.asarray(image)]
    while levels[-1].shape[1] > 512:
        smaller = Image.fromarray(levels[-1]).reduce(2)
        levels.append(np.asarray(smaller))
    options = dict(tile=(256, 256), compression="jpeg", compressionargs={"level": 80}, photometric="rgb")
    with tifffile.TiffWriter(path) as tif:
        if subifds:
            tif.write(levels[0], subifds=len(levels) - 1, **options)
            for level in levels[1:]:
                tif.write(level, subfiletype=1, **options)
        else:
            tif.write(levels[0], **options)
            for level in levels[1:]:
                tif.write(level, subfiletype=1, **options)


def write_scan(path):
    import tifffile

    rng = np.random.default_rng(16)
    height, width = 768, 1024
    y, x = np.mgrid[0:height, 0:width]
    page = 0.55 + 0.1 * np.sin(x / 90) * np.cos(y / 70) + np.round(rng.normal(0, 0.01, (height, width)), 2)
    # Lines of "writing": darker bands of strokes.
    for row in range(90, height - 60, 52):
        strokes = (np.sin(x[row:row + 18] / 3.1) > 0.4) & (rng.random((18, width)) > 0.35)
        strokes[:, :70] = False
        strokes[:, width - 70:] = False
        page[row:row + 18][strokes] -= 0.3
    values = np.clip(12000 + page * 9000, 0, 65535).astype(np.uint16)
    tifffile.imwrite(path, values, compression="zlib", predictor=True, photometric="minisblack",
                     resolution=(600, 600), resolutionunit="INCH")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--subifds", action="store_true")
    args = parser.parse_args()
    image = survey_map()
    if args.subifds:
        write_pyramid(OUT / "survey-map-subifds.tif", image, subifds=True)
        return
    write_pyramid(OUT / "survey-map.tif", image)
    write_scan(OUT / "scan-16bit.tif")


if __name__ == "__main__":
    main()
