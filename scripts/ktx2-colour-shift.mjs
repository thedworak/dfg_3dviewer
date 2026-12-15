#!/usr/bin/env node
// How far the KTX2 textures of .one4d files drift in colour from the same
// textures in a reference .one4d: what --etc1s-correct is meant to cut
// (ETC1S turns dark, shadowed places purple).
//
//   node scripts/ktx2-colour-shift.mjs a.one4d [b.one4d ...] reference.one4d
//
// The last file is the reference (e.g. one-tile --uastc). Compared are the
// files of the same name (tiles/textures/NNNN.ktx2: one-tile numbers them the
// same way from the same model). For each file and in all:
//   dark ΔR ΔG ΔB  the mean shift of each channel where the reference is dark
//                  (luma under 64 of 255), in levels of 255
//   purple         in those dark places: (ΔR + ΔB) / 2 - ΔG, above 0 when
//                  red and blue rise against green
//   error, PSNR    the mean absolute error and the PSNR over all pixels
import { closeSync, fstatSync, openSync, readSync } from "node:fs";
import { basename } from "node:path";
import { inflateRawSync } from "node:zlib";
import { openOneContainer } from "../viewer/one/one-container.js";
import { ktx2Pixels } from "./lib/ktx2-pixels.mjs";

const DARK = 64;
const paths = process.argv.slice(2);
if (paths.length < 2) {
  console.error("usage: node scripts/ktx2-colour-shift.mjs a.one4d [b.one4d ...] reference.one4d");
  process.exit(1);
}

async function open(path) {
  const fd = openSync(path, "r");
  const size = fstatSync(fd).size;
  const source = {
    name: basename(path),
    size,
    async read(offset, length) {
      const out = new Uint8Array(Math.max(0, Math.min(length, size - offset)));
      for (let at = 0; at < out.byteLength;) {
        const read = readSync(fd, out, at, Math.min(out.byteLength - at, 1 << 30), offset + at);
        if (!read) break;
        at += read;
      }
      return out;
    },
  };
  const one = await openOneContainer(source, { inflate: (data) => new Uint8Array(inflateRawSync(data)), directory: "read" });
  one.close = () => closeSync(fd);
  return one;
}

function ktx2Names(one) {
  return [...one.entries.keys()].filter((name) => /\.ktx2$/i.test(name)).sort();
}

// The sums one image adds to a comparison.
function compare(image, reference) {
  const sums = { pixels: 0, dark: 0, dR: 0, dG: 0, dB: 0, abs: 0, squared: 0 };
  const { data } = image;
  const ref = reference.data;
  for (let i = 0; i < ref.length; i += 4) {
    if (ref[i + 3] === 0) continue;
    const dR = data[i] - ref[i];
    const dG = data[i + 1] - ref[i + 1];
    const dB = data[i + 2] - ref[i + 2];
    sums.pixels++;
    sums.abs += (Math.abs(dR) + Math.abs(dG) + Math.abs(dB)) / 3;
    sums.squared += (dR * dR + dG * dG + dB * dB) / 3;
    if (0.2126 * ref[i] + 0.7152 * ref[i + 1] + 0.0722 * ref[i + 2] < DARK) {
      sums.dark++;
      sums.dR += dR;
      sums.dG += dG;
      sums.dB += dB;
    }
  }
  return sums;
}

function add(total, sums) {
  for (const key of Object.keys(sums)) total[key] = (total[key] || 0) + sums[key];
}

function row(label, sums) {
  const signed = (value) => (value >= 0 ? "+" : "") + value.toFixed(2);
  const dark = sums.dark || 1;
  const [dR, dG, dB] = [sums.dR / dark, sums.dG / dark, sums.dB / dark];
  const mse = sums.squared / (sums.pixels || 1);
  const psnr = mse ? 10 * Math.log10((255 * 255) / mse) : Infinity;
  const darkShare = sums.pixels ? (100 * sums.dark) / sums.pixels : 0;
  return [
    label.padEnd(18),
    `${darkShare.toFixed(0)}%`.padStart(5),
    signed(dR).padStart(7), signed(dG).padStart(7), signed(dB).padStart(7),
    signed((dR + dB) / 2 - dG).padStart(8),
    (sums.abs / (sums.pixels || 1)).toFixed(2).padStart(7),
    (Number.isFinite(psnr) ? psnr.toFixed(1) : "same").padStart(6),
  ].join(" ");
}

const ones = await Promise.all(paths.map(open));
const reference = ones.at(-1);
const names = ktx2Names(reference);
if (!names.length) {
  console.error(`${paths.at(-1)}: no KTX2 files`);
  process.exit(1);
}
const header = `${"".padEnd(18)} ${"dark".padStart(5)} ${"dark ΔR".padStart(7)} ${"ΔG".padStart(7)} ${"ΔB".padStart(7)} ${"purple".padStart(8)} ${"error".padStart(7)} ${"PSNR".padStart(6)}`;

const totals = ones.slice(0, -1).map(() => ({}));
const lines = ones.slice(0, -1).map(() => []);
for (const name of names) {
  const refImage = await ktx2Pixels(await reference.readFile(name), name);
  for (const [index, one] of ones.slice(0, -1).entries()) {
    if (!one.has(name)) {
      lines[index].push(`${basename(name).padEnd(18)} not in ${paths[index]}`);
      continue;
    }
    const image = await ktx2Pixels(await one.readFile(name), name);
    if (image.width !== refImage.width || image.height !== refImage.height) {
      lines[index].push(`${basename(name).padEnd(18)} ${image.width}×${image.height}, the reference ${refImage.width}×${refImage.height}: not compared`);
      continue;
    }
    const sums = compare(image, refImage);
    add(totals[index], sums);
    lines[index].push(row(basename(name), sums));
  }
}

console.log(`reference: ${paths.at(-1)}, ${names.length} KTX2 file(s); levels of 255, dark: luma under ${DARK}\n`);
for (const [index, path] of paths.slice(0, -1).entries()) {
  console.log(path);
  console.log(header);
  lines[index].forEach((line) => console.log(line));
  console.log(row("all", totals[index]));
  console.log("");
}
if (paths.length > 2) {
  console.log("in all:");
  console.log(header);
  paths.slice(0, -1).forEach((path, index) => console.log(row(basename(path), totals[index])));
}
ones.forEach((one) => one.close());
