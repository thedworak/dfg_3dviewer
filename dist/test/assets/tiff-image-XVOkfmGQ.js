import { o as openTiffSource, G as GeoTIFFImage, d as describeTiff } from './tiff-reader-nzMQTGY5.js';
import { B as BASE_SIZE } from './main-Fu0t-WeL.js';
import './_node-resolve_empty-BPaRBzhC.js';
import './volume-voxels-CI6ldnye.js';
import './slice-stack-HPsHxT3J.js';
import './three-DFOZOE3B.js';
import './feature-icons-CoGosgEy.js';
import './model-extension-CzToYsyW.js';
import './intro-scene-pjir86Ue.js';
import './room-acoustics-Bwk-VQOn.js';
import './_commonjsHelpers-1n8l_yFW.js';
import './image-slices-reader-DOIF19sD.js';

// A TIFF shown as a 2D image (image2d.js), not as a volume: a single page,
// or a pyramid (a large image with its reduced copies: the pages after the
// first, or SubIFDs as in OME-TIFF and other slide scanners' files).
//
// tiffImageInfo() returns an image service of the same shape as an IIIF one
// (IIIF/image-service.js normalizeImageInfo: width, height, tiles, sizes),
// with two readers instead of URLs:
//   readWhole(limit)       the whole image at most `limit` pixels across
//   readTile(tile, signal) a tile of tilesOver(): its region at its size
// Both read from the level nearest above the size needed: from the File, or
// by HTTP range requests, only the TIFF's tiles or strips under the region.
//
// Pixels: 8-bit images as they are (geotiff.js readRGB: RGB, grey,
// palette, YCbCr, CMYK, CIELab); 16-bit, 32-bit and float ones mapped to 8
// bits between the extremes of the whole image read first (the 0.05 % at
// either end left out), the same for every tile.

const TILE = 512;
const PHOTOMETRIC_WHITE_IS_ZERO = 0;
const PHOTOMETRIC_RGB = 2;
const FORMAT_FLOAT = 3;
const REDUCED = 1;
const COMPRESSIONS = {
  1: "uncompressed", 5: "LZW", 6: "JPEG", 7: "JPEG", 8: "Deflate", 32946: "Deflate", 32773: "PackBits",
  34887: "LERC", 50000: "Zstandard", 50001: "WebP", 33003: "JPEG 2000", 33005: "JPEG 2000", 34712: "JPEG 2000",
};

const rational = (value) => {
  if (Array.isArray(value) || ArrayBuffer.isView(value)) return value[1] ? value[0] / value[1] : 0;
  return Number(value) || 0;
};

// The levels of a pyramid, finest first: SubIFDs of the first page, else
// the pages after it, each smaller than the one before.
async function pyramidLevels(tiff, first) {
  const levels = [first];
  const directory = first.fileDirectory;
  if (directory.hasTag("SubIFDs")) {
    const offsets = Array.from(await directory.loadValue("SubIFDs") || []);
    for (const offset of offsets) {
      try {
        const ifd = await tiff.parser.parseFileDirectoryAt(Number(offset));
        const image = new GeoTIFFImage(ifd, tiff.littleEndian, tiff.cache, tiff.source);
        if (image.getWidth() < levels.at(-1).getWidth()) levels.push(image);
      } catch {
        break;
      }
    }
    if (levels.length > 1) return levels;
  }
  for (let index = 1; index < 32; index += 1) {
    let image;
    try {
      image = await tiff.getImage(index);
    } catch {
      break;
    }
    const reduced = (Number(image.fileDirectory.getValue("NewSubfileType")) || 0) & REDUCED;
    if (image.getWidth() >= levels.at(-1).getWidth() && !reduced) break;
    if (image.getWidth() < levels.at(-1).getWidth() && image.getSamplesPerPixel() === first.getSamplesPerPixel()) levels.push(image);
  }
  return levels;
}

// A volume rather than an image: OME-TIFF and ImageJ stacks with several
// planes, slices one file each, a multi-page TIFF of pages of one size.
async function isStack(source, fileName, siblings) {
  try {
    await describeTiff(source, fileName, siblings);
    return true;
  } catch (error) {
    if (/No image stack/.test(error?.message || "")) return false;
    throw error;
  }
}

// The TIFF in source ({ file } or { url }) as an image service, or null
// when it is a stack of planes (a volume).
// With `image`, always an image (a TIFF among the photos of a set).
async function tiffImageInfo(source, fileName, siblings = null, { image = false } = {}) {
  const tiff = await openTiffSource(source);
  const first = await tiff.getImage(0);
  const description = String((await first.fileDirectory.loadValue("ImageDescription")) || "");
  const levels = await pyramidLevels(tiff, first);
  const describedStack = description.includes("<OME") || description.startsWith("ImageJ=");
  if (!image && (describedStack || levels.length < 2) && await isStack(source, fileName, siblings)) return null;
  return createTiffService(tiff, levels, fileName);
}

async function createTiffService(tiff, levels, fileName) {
  const first = levels[0];
  const width = first.getWidth();
  const height = first.getHeight();
  const directory = first.fileDirectory;
  const bits = first.getBitsPerSample(0);
  const sampleFormat = first.getSampleFormat(0);
  const photometric = Number(directory.getValue("PhotometricInterpretation"));
  const samples = first.getSamplesPerPixel();
  const eightBit = bits === 8 && sampleFormat !== FORMAT_FLOAT && sampleFormat !== 2;
  // Channels mapped from wide values: RGB, else the first one as grey.
  const channels = photometric === PHOTOMETRIC_RGB && samples >= 3 ? [0, 1, 2] : [0];
  let range = null;
  const factors = levels.map((level) => width / level.getWidth());

  // The coarsest level at least as fine as `scale` (image pixels per pixel).
  const levelFor = (scale) => {
    let chosen = 0;
    factors.forEach((factor, index) => {
      if (factor <= scale * 1.001) chosen = index;
    });
    return chosen;
  };

  async function readRegion({ x, y, w, h }, outWidth, outHeight, signal) {
    const index = levelFor(w / outWidth);
    const level = levels[index];
    const factor = factors[index];
    const lw = level.getWidth();
    const lh = level.getHeight();
    const window = [
      Math.max(0, Math.floor(x / factor)),
      Math.max(0, Math.floor(y / factor)),
      Math.min(lw, Math.max(1, Math.ceil((x + w) / factor))),
      Math.min(lh, Math.max(1, Math.ceil((y + h) / factor))),
    ];
    if (window[2] <= window[0]) window[2] = Math.min(lw, window[0] + 1);
    if (window[3] <= window[1]) window[3] = Math.min(lh, window[1] + 1);
    const exact = window[2] - window[0] === outWidth && window[3] - window[1] === outHeight;
    const size = exact ? {} : { width: outWidth, height: outHeight, resampleMethod: "bilinear" };
    const count = outWidth * outHeight;
    const rgba = new Uint8ClampedArray(count * 4);
    if (eightBit) {
      const rgb = await level.readRGB({ window, interleave: true, signal, ...size });
      const step = rgb.length / count;
      for (let i = 0, j = 0; i < count; i += 1, j += step) {
        rgba[i * 4] = rgb[j];
        rgba[i * 4 + 1] = rgb[j + (step > 1 ? 1 : 0)];
        rgba[i * 4 + 2] = rgb[j + (step > 2 ? 2 : 0)];
        rgba[i * 4 + 3] = 255;
      }
      return rgba;
    }
    const values = await level.readRasters({ window, samples: channels, interleave: true, signal, ...size });
    if (!range) range = valueRange(values);
    const { low, high } = range;
    const scale = 255 / (high - low || 1);
    const invert = photometric === PHOTOMETRIC_WHITE_IS_ZERO;
    const step = channels.length;
    for (let i = 0; i < count; i += 1) {
      for (let c = 0; c < 3; c += 1) {
        const v = values[i * step + (step > 1 ? c : 0)];
        let level8 = Number.isNaN(v) ? 0 : (v - low) * scale;
        if (invert) level8 = 255 - level8;
        rgba[i * 4 + c] = level8;
      }
      rgba[i * 4 + 3] = 255;
    }
    return rgba;
  }

  async function toBitmap(rgba, w, h) {
    return createImageBitmap(new ImageData(rgba, w, h), { premultiplyAlpha: "none", colorSpaceConversion: "none" });
  }

  // Power-of-two levels down to a tile holding the whole image.
  const scaleFactors = [1];
  while (Math.max(width, height) / scaleFactors.at(-1) > TILE) scaleFactors.push(scaleFactors.at(-1) * 2);

  const xRes = rational(await directory.loadValue("XResolution"));
  const unit = Number(await directory.loadValue("ResolutionUnit")) || 2;
  const dpi = xRes > 0 && unit !== 1 ? (unit === 3 ? xRes * 2.54 : xRes) : null;
  const compression = COMPRESSIONS[Number(directory.getValue("Compression")) || 1] || `compression ${directory.getValue("Compression")}`;
  const kind = sampleFormat === FORMAT_FLOAT ? `${bits}-bit float` : `${bits}-bit`;

  return {
    id: `tiff:${fileName}`,
    version: 3,
    level: 2,
    width,
    height,
    // Tiles beyond the whole image shown first (BASE_SIZE across).
    tiles: Math.max(width, height) > BASE_SIZE ? [{ width: TILE, height: TILE, scaleFactors }] : [],
    sizes: [],
    pyramid: levels.length,
    metadata: {
      format: `TIFF (${[kind, compression, levels.length > 1 ? `${levels.length} levels` : ""].filter(Boolean).join(", ")})`,
      ...(dpi && Math.round(dpi) !== 72 ? { dpi: Math.round(dpi * 100) / 100 } : {}),
      tags: {},
    },
    // The whole image at most `limit` pixels across.
    async readWhole(limit) {
      const factor = Math.min(1, limit / Math.max(width, height));
      const w = Math.max(1, Math.round(width * factor));
      const h = Math.max(1, Math.round(height * factor));
      return toBitmap(await readRegion({ x: 0, y: 0, w: width, h: height }, w, h), w, h);
    },
    async readTile(tile, signal) {
      return toBitmap(await readRegion(tile, tile.width, tile.height, signal), tile.width, tile.height);
    },
  };
}

// The extremes of wide values (interleaved), the 0.05 % at either end left
// out: from a histogram of 4096 bins between the true extremes.
function valueRange(values) {
  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i < values.length; i += 1) {
    const v = values[i];
    if (v < min) min = v;
    if (v > max) max = v;
  }
  if (!(max > min)) return { low: Number.isFinite(min) ? min : 0, high: Number.isFinite(min) ? min + 1 : 1 };
  const bins = new Uint32Array(4096);
  const scale = 4095 / (max - min);
  let counted = 0;
  for (let i = 0; i < values.length; i += 1) {
    const v = values[i];
    if (Number.isNaN(v)) continue;
    bins[Math.round((v - min) * scale)] += 1;
    counted += 1;
  }
  const cut = counted * 0.0005;
  let low = 0;
  for (let sum = 0; low < 4095 && sum + bins[low] <= cut; low += 1) sum += bins[low];
  let high = 4095;
  for (let sum = 0; high > low && sum + bins[high] <= cut; high -= 1) sum += bins[high];
  return { low: min + low / scale, high: min + Math.max(high, low + 1) / scale };
}

export { tiffImageInfo };
//# sourceMappingURL=tiff-image-Co5Gl1gN.js.map
