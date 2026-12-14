#!/usr/bin/env python3
"""Relightable images (viewer/rti-relight.js), in viewer/examples/images:

    seal.ptm   a worn bronze seal with raised letters, as a PTM
               (PTM_FORMAT_LRGB, 384 x 288): 6 luminance coefficients a
               pixel, then its colour
    seal.rti   the same seal as an RTI of hemispherical harmonics (HSH, 9
               terms, 256 x 192)

Synthesised here: a height field (letters, a rim, wear), its normals, a
Lambertian surface photographed under 64 lights over the hemisphere, and
the coefficients fitted to those photographs by least squares - what
RTIBuilder and PTMfitter do with real photographs. Rows from the bottom up,
as the formats keep them. Deterministic. Needs numpy and Pillow.

Usage: python3 scripts/build-rti-samples.py
"""

import struct
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

OUT = Path(__file__).resolve().parent.parent / "viewer" / "examples" / "images"


def font(size):
    for name in ("DejaVuSerif-Bold.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            continue
    return ImageFont.load_default()


def surface(width, height):
    """Height (0..1), albedo (RGB 0..1) and normals of the seal."""
    scale = 4
    big = Image.new("L", (width * scale, height * scale), 0)
    draw = ImageDraw.Draw(big)
    w, h = big.size
    draw.ellipse((w * 0.08, h * 0.06, w * 0.92, h * 0.94), outline=255, width=int(w * 0.03))
    text = font(int(h * 0.2))
    for line, y in (("SIGILLVM", 0.3), ("MCDXII", 0.58)):
        box = draw.textbbox((0, 0), line, font=text)
        draw.text(((w - (box[2] - box[0])) / 2, h * y - (box[3] - box[1]) / 2), line, fill=255, font=text)
    relief = big.filter(ImageFilter.GaussianBlur(scale * 1.6)).resize((width, height), Image.LANCZOS)
    rng = np.random.default_rng(7)
    height_map = np.asarray(relief, dtype=np.float64) / 255
    # Wear: the raised parts flattened in places, pitting everywhere.
    wear = np.asarray(Image.fromarray((rng.random((height // 8, width // 8)) * 255).astype(np.uint8)).resize((width, height), Image.BICUBIC)) / 255
    height_map = height_map * (0.75 + 0.25 * wear) + rng.normal(0, 0.004, (height, width))
    gy, gx = np.gradient(height_map * 6.0)
    normals = np.dstack([-gx, gy, np.ones_like(gx)])
    normals /= np.linalg.norm(normals, axis=2, keepdims=True)
    tone = 0.75 + 0.25 * wear[..., None]
    albedo = np.array([0.62, 0.45, 0.25]) * tone
    albedo[..., 1] += 0.12 * (1 - wear)  # patina
    return np.clip(albedo, 0, 1), normals


def lights(count=64):
    """Directions over the hemisphere (a spiral), elevation 10..85 degrees."""
    i = np.arange(count)
    elevation = np.radians(10 + 75 * (i / (count - 1)))
    azimuth = i * np.pi * (3 - np.sqrt(5))
    return np.stack([np.cos(elevation) * np.cos(azimuth), np.cos(elevation) * np.sin(azimuth), np.sin(elevation)], 1)


def photographs(normals, directions):
    """Lambertian shading under each light: (lights, pixels)."""
    flat = normals.reshape(-1, 3)
    return np.clip(directions @ flat.T, 0, None)


def quantize(coefficients):
    """Per coefficient: bytes, scale and bias so that c ~ (byte - bias) * scale."""
    low = coefficients.min(axis=0)
    high = coefficients.max(axis=0)
    scale = np.maximum(high - low, 1e-6) / 255
    bias = np.round(-low / scale)
    values = np.clip(np.round(coefficients / scale + bias), 0, 255).astype(np.uint8)
    return values, scale, bias.astype(int)


def bottom_up(array, width, height, per_pixel):
    return array.reshape(height, width, per_pixel)[::-1].reshape(-1)


def write_ptm(path, width, height):
    albedo, normals = surface(width, height)
    directions = lights()
    luminance = photographs(normals, directions) * 255
    lu, lv = directions[:, 0], directions[:, 1]
    basis = np.stack([lu * lu, lv * lv, lu * lv, lu, lv, np.ones_like(lu)], 1)
    coefficients = np.linalg.lstsq(basis, luminance, rcond=None)[0].T  # pixels x 6
    values, scale, bias = quantize(coefficients)
    rgb = np.clip(np.round(albedo.reshape(-1, 3) * 255), 0, 255).astype(np.uint8)
    header = "PTM_1.2\nPTM_FORMAT_LRGB\n{}\n{}\n{}\n{}\n".format(
        width, height, " ".join(f"{s:.6f}" for s in scale), " ".join(str(b) for b in bias))
    with open(path, "wb") as out:
        out.write(header.encode("ascii"))
        out.write(bottom_up(values, width, height, 6).tobytes())
        out.write(bottom_up(rgb, width, height, 3).tobytes())


def hsh_basis(directions):
    lx, ly, lz = directions.T
    phi = np.arctan2(ly, lx)
    phi = np.where(phi < 0, phi + 2 * np.pi, phi)
    theta = np.minimum(np.arccos(np.clip(lz, -1, 1)), np.pi / 2 - 0.04)
    ct = np.cos(theta)
    ct2 = ct * ct
    root = np.sqrt(np.maximum(0, ct - ct2))
    return np.stack([
        np.full_like(ct, 1 / np.sqrt(2 * np.pi)),
        np.sqrt(6 / np.pi) * np.cos(phi) * root,
        np.sqrt(3 / (2 * np.pi)) * (-1 + 2 * ct),
        np.sqrt(6 / np.pi) * root * np.sin(phi),
        np.sqrt(30 / np.pi) * np.cos(2 * phi) * (-ct + ct2),
        np.sqrt(30 / np.pi) * np.cos(phi) * (-1 + 2 * ct) * root,
        np.sqrt(5 / (2 * np.pi)) * (1 - 6 * ct + 6 * ct2),
        np.sqrt(30 / np.pi) * (-1 + 2 * ct) * root * np.sin(phi),
        np.sqrt(30 / np.pi) * (-ct + ct2) * np.sin(2 * phi),
    ], 1)


def write_rti(path, width, height):
    albedo, normals = surface(width, height)
    directions = lights()
    shading = photographs(normals, directions)  # lights x pixels
    basis = hsh_basis(directions)
    flat_albedo = albedo.reshape(-1, 3)
    # pixels x bands x terms
    coefficients = np.stack([
        np.linalg.lstsq(basis, shading * flat_albedo[:, band], rcond=None)[0].T for band in range(3)
    ], 1)
    terms = basis.shape[1]
    per_term = coefficients.transpose(2, 0, 1).reshape(terms, -1)
    low = per_term.min(axis=1)
    high = per_term.max(axis=1)
    scale = np.maximum(high - low, 1e-6)
    values = np.clip(np.round((coefficients - low) / scale * 255), 0, 255).astype(np.uint8)
    header = f"#HSH1.2\n#Hemispherical Harmonics (synthetic seal, ExPlora4D)\n3\n{width} {height} 3\n{terms} 2 1\n"
    with open(path, "wb") as out:
        out.write(header.encode("ascii"))
        out.write(struct.pack(f"<{terms}f", *scale))
        out.write(struct.pack(f"<{terms}f", *low))
        out.write(bottom_up(values.reshape(-1), width, height, 3 * terms).tobytes())


def main():
    write_ptm(OUT / "seal.ptm", 384, 288)
    write_rti(OUT / "seal.rti", 256, 192)


if __name__ == "__main__":
    main()
