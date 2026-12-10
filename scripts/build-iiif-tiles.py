#!/usr/bin/env python3
"""A static IIIF Image API 3 service (level 0) for a large image: info.json
and the tiles and whole-image sizes it lists, as files any web server serves
(the viewer's deep zoom, viewer/image2d.js and viewer/IIIF/image-service.js).

    <out>/info.json
    <out>/<x>,<y>,<w>,<h>/<tw>,<th>/0/default.jpg   the tiles, every level
    <out>/full/<w>,<h>/0/default.jpg                the sizes listed

The id in info.json is "." unless --id gives the service's address: the
viewer reads a relative id against info.json's own URL, so the folder can be
served from anywhere. (Other viewers want the full address: --id.)

Without --source it makes the example: a survey map, 4096 x 3072, whose
labels and hatching are only legible zoomed in
(viewer/examples/images/iiif/survey-map). Deterministic. Needs numpy and
Pillow.

Usage:
  python3 scripts/build-iiif-tiles.py
  python3 scripts/build-iiif-tiles.py --source big.tif --out site/iiif/big \\
      --id https://example.org/iiif/big
"""

import argparse
import json
import math
import shutil
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_OUT = ROOT / "viewer" / "examples" / "images" / "iiif" / "survey-map"
TILE = 512
QUALITY = 78


def noise(rng, width, height, octaves=5):
    total = np.zeros((height, width))
    amplitude, weight = 1.0, 0.0
    for octave in range(octaves):
        cells = 4 * 2 ** octave
        grid = rng.random((cells + 1, int(cells * width / height) + 2))
        layer = np.array(Image.fromarray((grid * 255).astype(np.uint8)).resize((width, height), Image.BICUBIC)) / 255.0
        total += layer * amplitude
        weight += amplitude
        amplitude *= 0.5
    return total / weight


def font(size, bold=False):
    name = "DejaVuSerif-Bold.ttf" if bold else "DejaVuSerif.ttf"
    for folder in ("/usr/share/fonts/truetype/dejavu", "/usr/share/fonts/TTF"):
        path = Path(folder) / name
        if path.exists():
            return ImageFont.truetype(str(path), size)
    return ImageFont.load_default(size)


def survey_map(width=4096, height=3072):
    """A made-up estate survey: paper, a river, fields with their numbers,
    hatched woods, a grid with its coordinates and a title cartouche. The
    field numbers and the grid's figures are small: seen whole, the map is
    lines; zoomed in, they read."""
    rng = np.random.default_rng(1832)
    paper = noise(rng, width // 4, height // 4)
    paper = np.array(Image.fromarray((paper * 255).astype(np.uint8)).resize((width, height), Image.BICUBIC)) / 255.0
    rgb = np.stack([0.9 + 0.05 * paper, 0.85 + 0.05 * paper, 0.72 + 0.05 * paper], axis=-1)
    image = Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8))
    draw = ImageDraw.Draw(image)
    ink = (70, 52, 38)

    # The river: a meander across, two banks.
    xs = np.linspace(-50, width + 50, 400)
    centre = height * 0.55 + 260 * np.sin(xs / 610) + 90 * np.sin(xs / 173)
    for offset in (-34, 34):
        draw.line(list(zip(xs, centre + offset)), fill=(60, 80, 110), width=5)
    for k in range(0, len(xs) - 1, 3):
        draw.line([(xs[k], centre[k] - 18), (xs[k] + 40, centre[k] - 18)], fill=(120, 140, 160), width=2)

    # Fields: a jittered grid of plots, each with its number.
    small = font(15)
    number = 1
    for row in range(14):
        for column in range(18):
            x0 = 120 + column * 215 + int(rng.integers(-12, 12))
            y0 = 140 + row * 200 + int(rng.integers(-12, 12))
            if abs((y0 + 100) - (height * 0.55 + 260 * math.sin((x0 + 100) / 610))) < 150:
                continue
            box = [x0, y0, x0 + 200, y0 + 185]
            draw.rectangle(box, outline=ink, width=2)
            if rng.random() < 0.18:
                # Woods: fine hatching.
                for t in range(0, 385, 9):
                    draw.line([(x0 + max(0, t - 185), y0 + min(t, 185)), (x0 + min(t, 200), y0 + max(0, t - 200))],
                              fill=(90, 110, 70), width=1)
            draw.text((x0 + 70, y0 + 80), f"{number}", fill=ink, font=small)
            draw.text((x0 + 52, y0 + 100), f"{int(rng.integers(1, 30))} a. {int(rng.integers(0, 4))} r.", fill=ink, font=font(11))
            number += 1

    # The grid and its figures along the edges.
    tiny = font(12)
    for x in range(0, width, 256):
        draw.line([(x, 0), (x, height)], fill=(150, 120, 100), width=1)
        draw.text((x + 4, 6), f"{x // 256:02d}", fill=ink, font=tiny)
    for y in range(0, height, 256):
        draw.line([(0, y), (width, y)], fill=(150, 120, 100), width=1)
        draw.text((6, y + 4), f"{chr(65 + y // 256)}", fill=ink, font=tiny)

    # The cartouche.
    draw.rectangle([width - 980, height - 330, width - 120, height - 110], fill=(236, 226, 196), outline=ink, width=4)
    draw.text((width - 940, height - 300), "Survey of the Estate", fill=ink, font=font(64, bold=True))
    draw.text((width - 940, height - 210), "made in the year 1832 - an example, invented for the viewer", fill=ink, font=font(24))
    draw.text((width - 940, height - 170), "Scale of chains: 0  2  4  6  8  10", fill=ink, font=font(20))

    return image.filter(ImageFilter.GaussianBlur(0.4))


def write_service(image, out, service_id="."):
    image = image.convert("RGB")
    width, height = image.size
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)
    # Scale factors down to one tile holding the whole image.
    scales = [1]
    while math.ceil(width / scales[-1]) > TILE or math.ceil(height / scales[-1]) > TILE:
        scales.append(scales[-1] * 2)
    files = 0
    for scale in scales:
        level = image.resize((math.ceil(width / scale), math.ceil(height / scale)), Image.LANCZOS) if scale > 1 else image
        span = TILE * scale
        for y in range(0, height, span):
            for x in range(0, width, span):
                w = min(span, width - x)
                h = min(span, height - y)
                tw, th = math.ceil(w / scale), math.ceil(h / scale)
                crop = level.crop((x // scale, y // scale, x // scale + tw, y // scale + th))
                region = "full" if (w, h) == (width, height) else f"{x},{y},{w},{h}"
                target = out / region / f"{tw},{th}" / "0" / "default.jpg"
                target.parent.mkdir(parents=True, exist_ok=True)
                crop.save(target, quality=QUALITY, optimize=True, progressive=True)
                files += 1
    # The whole image at the sizes of the levels (a static set holds only
    # those: a viewer asks for one of them for the overview).
    sizes = []
    for scale in reversed(scales):
        w, h = math.ceil(width / scale), math.ceil(height / scale)
        sizes.append({"width": w, "height": h})
        target = out / "full" / f"{w},{h}" / "0" / "default.jpg"
        if not target.exists() and scale > 1 and max(w, h) <= 2048:
            target.parent.mkdir(parents=True, exist_ok=True)
            image.resize((w, h), Image.LANCZOS).save(target, quality=QUALITY, optimize=True, progressive=True)
            files += 1
    sizes = [size for size in sizes if (out / "full" / f"{size['width']},{size['height']}" / "0" / "default.jpg").exists()]
    info = {
        "@context": "http://iiif.io/api/image/3/context.json",
        "id": service_id,
        "type": "ImageService3",
        "protocol": "http://iiif.io/api/image",
        "profile": "level0",
        "width": width,
        "height": height,
        "sizes": sizes,
        "tiles": [{"width": TILE, "height": TILE, "scaleFactors": scales}],
    }
    (out / "info.json").write_text(json.dumps(info, indent=2) + "\n")
    total = sum(path.stat().st_size for path in out.rglob("*") if path.is_file())
    print(f"{out}: {width} x {height}, levels {scales}, {files} images, {total / 1e6:.1f} MB")


def main():
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("--source", type=Path, help="the image (default: the example survey map)")
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT)
    parser.add_argument("--id", default=".", help="the service's address in info.json (default: '.', relative)")
    args = parser.parse_args()
    Image.MAX_IMAGE_PIXELS = None
    image = Image.open(args.source) if args.source else survey_map()
    write_service(image, args.out, args.id)


if __name__ == "__main__":
    main()
