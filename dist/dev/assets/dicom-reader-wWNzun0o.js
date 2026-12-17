import { i as isDicomFile } from './model-extension-CzToYsyW.js';
import { C as ChannelAccumulator, r as runVolumeWorker } from './volume-voxels-CI6ldnye.js';
import { o as obliqueRotation } from './volume-orientation-CVMapLCE.js';

// Compressed DICOM pixel data read in the browser (dicom-reader.js): the
// frames of encapsulated pixel data, and their decoders - RLE Lossless,
// JPEG Lossless (processes 14 and 14 SV1, jpeg-lossless-decoder-js) and
// JPEG baseline 8-bit (the browser's own JPEG decoder). Each gives a frame's
// pixels as their raw bytes, little-endian, as an uncompressed slice would
// hold them. JPEG 2000, JPEG-LS, 12-bit JPEG and deflated data sets are
// left to the worker's conversion.

const RLE_LOSSLESS = "1.2.840.10008.1.2.5";
const JPEG_BASELINE = "1.2.840.10008.1.2.4.50";
const JPEG_LOSSLESS = "1.2.840.10008.1.2.4.57";
const JPEG_LOSSLESS_SV1 = "1.2.840.10008.1.2.4.70";
const BROWSER_SYNTAXES = new Set([RLE_LOSSLESS, JPEG_BASELINE, JPEG_LOSSLESS, JPEG_LOSSLESS_SV1]);

// The frames of encapsulated pixel data starting at `offset` in `bytes`
// (the value of Pixel Data: items, always little-endian): the Basic Offset
// Table, then the fragments. frames: how many the file says it holds.
function encapsulatedFrames(bytes, offset, frames = 1) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const items = [];
  let at = offset;
  while (at + 8 <= view.byteLength) {
    const group = view.getUint16(at, true);
    const element = view.getUint16(at + 2, true);
    const length = view.getUint32(at + 4, true);
    if (group !== 0xfffe || element === 0xe0dd) break;
    if (element !== 0xe000 || length === 0xffffffff) throw new Error("Damaged encapsulated pixel data");
    items.push({ at, start: at + 8, length });
    at += 8 + length;
  }
  if (!items.length) throw new Error("No pixel data");
  const [table, ...fragments] = items;
  if (!fragments.length) throw new Error("No pixel data");
  const join = (parts) => {
    if (parts.length === 1) return bytes.subarray(parts[0].start, parts[0].start + parts[0].length);
    const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
    let to = 0;
    parts.forEach((part) => {
      out.set(bytes.subarray(part.start, part.start + part.length), to);
      to += part.length;
    });
    return out;
  };
  // The Basic Offset Table: where each frame's first fragment starts,
  // counted from the first fragment's item.
  if (table.length >= 4 * frames && frames > 1) {
    const starts = Array.from({ length: frames }, (_v, i) => fragments[0].at + view.getUint32(table.start + i * 4, true));
    return starts.map((start, i) => join(fragments.filter((part) => part.at >= start && (i + 1 === frames || part.at < starts[i + 1]))));
  }
  if (frames === 1) return [join(fragments)];
  if (fragments.length === frames) return fragments.map((part) => join([part]));
  throw new Error(`${fragments.length} fragments for ${frames} frames, without an offset table`);
}

// RLE Lossless: a 64-byte header (the number of segments, their offsets),
// a segment per byte of a sample, most significant first, each PackBits.
function decodeRle(bytes, rows, columns, bitsAllocated) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const count = view.getUint32(0, true);
  const size = bitsAllocated / 8;
  if (count !== size) throw new Error(`RLE: ${count} segments for ${bitsAllocated}-bit pixels`);
  const pixels = rows * columns;
  const out = new Uint8Array(pixels * size);
  for (let s = 0; s < count; s += 1) {
    const start = view.getUint32(4 + s * 4, true);
    const end = s + 1 < count ? view.getUint32(8 + s * 4, true) : bytes.length;
    // Segment s is byte (size - 1 - s) of each little-endian sample.
    const lane = size - 1 - s;
    let at = start;
    let pixel = 0;
    while (at < end && pixel < pixels) {
      const n = (bytes[at] << 24) >> 24;
      at += 1;
      if (n >= 0) {
        for (let i = 0; i <= n && pixel < pixels; i += 1) out[(pixel++) * size + lane] = bytes[at + i];
        at += n + 1;
      } else if (n !== -128) {
        const value = bytes[at];
        at += 1;
        for (let i = 0; i < 1 - n && pixel < pixels; i += 1) out[(pixel++) * size + lane] = value;
      }
    }
    if (pixel < pixels) throw new Error("RLE: a segment ends early");
  }
  return out;
}

let losslessModule = null;
async function decodeJpegLossless(bytes, bitsAllocated) {
  losslessModule ||= import('./lossless-Dd5nI1Qw.js');
  const { Decoder } = await losslessModule;
  const copy = bytes.slice();
  // A typed array of the samples, in this machine's byte order (little).
  const decoded = new Decoder().decode(copy.buffer, 0, copy.byteLength, bitsAllocated / 8);
  return new Uint8Array(decoded.buffer, decoded.byteOffset, decoded.byteLength);
}

// JPEG baseline: the browser's decoder (createImageBitmap, in a worker
// too), its red channel the grey value.
async function decodeJpegBaseline(bytes, rows, columns) {
  const bitmap = await createImageBitmap(new Blob([bytes], { type: "image/jpeg" }));
  if (bitmap.width !== columns || bitmap.height !== rows) throw new Error("JPEG: not the size the header says");
  const canvas = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(columns, rows) : Object.assign(document.createElement("canvas"), { width: columns, height: rows });
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(bitmap, 0, 0);
  bitmap.close?.();
  const rgba = context.getImageData(0, 0, columns, rows).data;
  const out = new Uint8Array(rows * columns);
  for (let i = 0; i < out.length; i += 1) out[i] = rgba[i * 4];
  return out;
}

// One frame's raw bytes (little-endian samples).
async function decodeFrame(syntax, bytes, { rows, columns, bits }) {
  if (syntax === RLE_LOSSLESS) return decodeRle(bytes, rows, columns, bits);
  if (syntax === JPEG_LOSSLESS || syntax === JPEG_LOSSLESS_SV1) return decodeJpegLossless(bytes, bits);
  if (syntax === JPEG_BASELINE) {
    if (bits !== 8) throw new Error("A JPEG baseline image of more than 8 bits");
    return decodeJpegBaseline(bytes, rows, columns);
  }
  throw new Error(`Transfer syntax ${syntax} is read by the server's conversion only`);
}

// DICOM series read in the browser, without the worker - the rules of
// worker/dicom_series.py (see there): the files of a dropped .zip (or one
// file) told apart by their "DICM" marker, grouped by series, slices sorted
// along the slice normal, values rescaled (CT in Hounsfield units, with the
// windows the files suggest).
//
// Read here: uncompressed transfer syntaxes - implicit and explicit VR,
// little and big endian - and RLE Lossless, JPEG Lossless and 8-bit JPEG
// baseline (dicom-codecs.js); one file per slice, or one multi-frame file
// (Enhanced CT / MR...: each frame's position, and the orientation, pixel
// spacing and rescale, from the functional groups). JPEG 2000, JPEG-LS,
// 12-bit JPEG, deflated data sets and series of several multi-frame files
// are listed as skipped: the worker's conversion reads them. Only what
// describes the image goes into the manifest, never who the patient is.
//
// The headers are read on the main thread (the first 64 kB of each file,
// more when the pixel data starts later); the slices are read, rescaled and
// averaged down in a Web Worker (dicom-volume-worker.js).

const MAX_SIZE = 512;
const HEAD_BYTES = 65536;
const IMPLICIT_LE = "1.2.840.10008.1.2";
const EXPLICIT_LE = "1.2.840.10008.1.2.1";
const EXPLICIT_BE = "1.2.840.10008.1.2.2";
const DICOMDIR = "1.2.840.10008.1.3.10";
const LONG_VRS = new Set(["OB", "OD", "OF", "OL", "OV", "OW", "SQ", "SV", "UC", "UN", "UR", "UT", "UV"]);
const SHORT_TAGS = new Set(["00280002", "00280010", "00280011", "00280100", "00280103"]);
// The tags read (group + element, hex).
const TAGS = {
  "00020002": "MediaStorageSOPClassUID", "00020010": "TransferSyntaxUID",
  "00080060": "Modality", "00080070": "Manufacturer", "00081090": "ManufacturerModelName", "0008103E": "SeriesDescription",
  "00180015": "BodyPartExamined", "00180050": "SliceThickness", "00180060": "KVP", "00180088": "SpacingBetweenSlices",
  "0020000E": "SeriesInstanceUID", "00200011": "SeriesNumber", "00200013": "InstanceNumber",
  "00200032": "ImagePositionPatient", "00200037": "ImageOrientationPatient",
  "00280002": "SamplesPerPixel", "00280008": "NumberOfFrames", "00280010": "Rows", "00280011": "Columns",
  "00280030": "PixelSpacing", "00280100": "BitsAllocated", "00280103": "PixelRepresentation",
  "00281050": "WindowCenter", "00281051": "WindowWidth", "00281052": "RescaleIntercept", "00281053": "RescaleSlope",
  "00281054": "RescaleType", "00281055": "WindowCenterWidthExplanation",
};
const PIXEL_DATA = "7FE00010";
// Multi-frame files: the functional groups shared by all frames and those
// of each frame (lists of items, each with the wanted values of its
// sequences - plane position and orientation, pixel measures, rescale).
const GROUPS = { "52009229": "shared", "52009230": "perFrame" };
// Sequences known by tag (in implicit VR, a sequence has no VR to tell it).
const SEQUENCE_TAGS = new Set(["52009229", "52009230", "00209113", "00209116", "00289110", "00289145", "00209111", "00209071", "00189117", "00289132"]);

// The items of a sequence from `start` (`length` bytes, or to its
// delimiter): one object of the wanted values each, those of the
// sequences in it taken in too. Returns { items, next }.
function readItems(view, start, length, little, explicit) {
  const end = length === 0xffffffff ? view.byteLength : Math.min(view.byteLength, start + length);
  const items = [];
  let at = start;
  while (at + 8 <= end) {
    const group = view.getUint16(at, little);
    const element = view.getUint16(at + 2, little);
    const itemLength = view.getUint32(at + 4, little);
    at += 8;
    if (group === 0xfffe && element === 0xe0dd) break;
    if (group !== 0xfffe || element !== 0xe000) break;
    const item = {};
    const itemEnd = itemLength === 0xffffffff ? end : at + itemLength;
    while (at + 8 <= itemEnd) {
      if (view.getUint16(at, little) === 0xfffe && view.getUint16(at + 2, little) === 0xe00d) {
        at += 8;
        break;
      }
      at = readElement(view, at, little, explicit, item, true).next;
    }
    if (itemLength !== 0xffffffff) at = itemEnd;
    items.push(item);
  }
  return { items, next: length === 0xffffffff ? at : start + length };
}

const hex = (group, element) => (group.toString(16).padStart(4, "0") + element.toString(16).padStart(4, "0")).toUpperCase();
const numbers = (text) => (text ? String(text).split("\\").map(Number).filter(Number.isFinite) : []);

// Skips an element of undefined length (a sequence, or encapsulated pixel
// data): items until the sequence delimiter. Returns the position after it.
function skipUndefined(view, at, little, explicit) {
  while (at + 8 <= view.byteLength) {
    const group = view.getUint16(at, little);
    const element = view.getUint16(at + 2, little);
    const length = view.getUint32(at + 4, little);
    at += 8;
    if (group === 0xfffe && element === 0xe0dd) return at;
    if (group === 0xfffe && element === 0xe000) {
      if (length === 0xffffffff) {
        // An item of undefined length: its elements until the item delimiter.
        for (;;) {
          if (at + 8 > view.byteLength) return view.byteLength;
          if (view.getUint16(at, little) === 0xfffe && view.getUint16(at + 2, little) === 0xe00d) {
            at += 8;
            break;
          }
          at = readElement(view, at, little, explicit, null).next;
        }
      } else {
        at += length;
      }
    } else {
      return at;
    }
  }
  return view.byteLength;
}

// One element at `at`: { tag, vr, value position, length, next }; values of
// the wanted tags go into `out`.
function readElement(view, at, little, explicit, out, nested = false) {
  const group = view.getUint16(at, little);
  const element = view.getUint16(at + 2, little);
  const tag = hex(group, element);
  let vr = null;
  let length;
  let start;
  // Item and delimiter tags have no VR, even in explicit syntaxes.
  if (explicit && group !== 0xfffe) {
    vr = String.fromCharCode(view.getUint8(at + 4), view.getUint8(at + 5));
    if (LONG_VRS.has(vr)) {
      length = view.getUint32(at + 8, little);
      start = at + 12;
    } else {
      length = view.getUint16(at + 6, little);
      start = at + 8;
    }
  } else {
    length = view.getUint32(at + 4, little);
    start = at + 8;
  }
  // The functional groups, and the sequences inside them: their values
  // read (a sequence's items' values into the item they are in).
  if (out && (vr === "SQ" || (!vr && SEQUENCE_TAGS.has(tag))) && (GROUPS[tag] || nested)) {
    const { items, next } = readItems(view, start, length, little, explicit);
    if (GROUPS[tag]) {
      out[GROUPS[tag]] = items;
    } else {
      items.forEach((item) => Object.keys(item).forEach((key) => {
        if (!(key in out)) out[key] = item[key];
      }));
    }
    return { tag, vr, start, length, next, undefinedLength: length === 0xffffffff };
  }
  if (length === 0xffffffff) {
    return { tag, vr, start, length, next: skipUndefined(view, start, little, explicit), undefinedLength: true };
  }
  const next = start + length;
  if (out && TAGS[tag] && next <= view.byteLength) {
    if (vr === "US" || (!vr && SHORT_TAGS.has(tag))) {
      out[TAGS[tag]] = view.getUint16(start, little);
    } else {
      const bytes = new Uint8Array(view.buffer, view.byteOffset + start, length);
      out[TAGS[tag]] = new TextDecoder("latin1").decode(bytes).replace(/[\0 ]+$/, "").trim();
    }
  }
  return { tag, vr, start, length, next };
}

// The header of a DICOM file: wanted values, the transfer syntax and where
// the pixel data is ({ offset, length }, or null beyond `bytes`).
function parseDicomHeader(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const out = {};
  let at = 132;
  // File meta: explicit VR little endian, group 0002.
  while (at + 8 <= view.byteLength && view.getUint16(at, true) === 0x0002) {
    at = readElement(view, at, true, true, out).next;
  }
  const syntax = out.TransferSyntaxUID || IMPLICIT_LE;
  const little = syntax !== EXPLICIT_BE;
  const explicit = syntax !== IMPLICIT_LE;
  let pixels = null;
  while (at + 8 <= view.byteLength) {
    const item = readElement(view, at, little, explicit, out);
    if (item.tag === PIXEL_DATA) {
      pixels = item.undefinedLength ? { offset: item.start, encapsulated: true } : { offset: item.start, length: item.length };
      break;
    }
    if (item.next > view.byteLength) break;
    at = item.next;
  }
  return { values: out, syntax, little, explicit, pixels };
}

async function readHeader(file) {
  let size = Math.min(file.size, HEAD_BYTES);
  for (;;) {
    const header = parseDicomHeader(new Uint8Array(await file.slice(0, size).arrayBuffer()));
    if (header.pixels || size >= file.size) return header;
    size = Math.min(file.size, size * 8);
  }
}

function windowsOf(values) {
  const centers = numbers(values.WindowCenter);
  const widths = numbers(values.WindowWidth);
  const names = values.WindowCenterWidthExplanation ? values.WindowCenterWidthExplanation.split("\\") : [];
  return centers.map((center, i) => ({ name: names[i] || `Window ${i + 1}`, center, width: widths[i] }))
    .filter((window) => window.width > 0);
}

function seriesName(values, index) {
  const name = [values.SeriesNumber, values.SeriesDescription].filter(Boolean).join(" ");
  return name || `${values.Modality || "Series"} ${index + 1}`;
}

// The manifest of the DICOM series among `files` (Files), and their slices.
async function describeDicom(files, fileName) {
  const headers = [];
  for (const file of files) {
    if (!(await isDicomFile(file))) continue;
    const header = await readHeader(file);
    if (header.values.MediaStorageSOPClassUID === DICOMDIR || !header.values.Rows) continue;
    headers.push({ file, ...header });
  }
  const groups = new Map();
  headers.forEach((header) => {
    const uid = header.values.SeriesInstanceUID || "";
    if (!groups.has(uid)) groups.set(uid, []);
    groups.get(uid).push(header);
  });
  const manifest = { format: "dfg-volume", version: 1, source: fileName, series: [], skipped: [] };
  [...groups.values()].forEach((group, index) => {
    let slices = group;
    let first = slices[0].values;
    const name = seriesName(first, index);
    const skip = (reason) => manifest.skipped.push({ name, path: name, reason });
    if (Number(first.SamplesPerPixel || 1) !== 1) return skip("colour images, not a scan");
    if (slices.some((s) => s.syntax !== IMPLICIT_LE && s.syntax !== EXPLICIT_LE && s.syntax !== EXPLICIT_BE && !BROWSER_SYNTAXES.has(s.syntax))) {
      return skip("compressed DICOM (JPEG 2000, JPEG-LS, 12-bit JPEG, deflate...): upload it for the server's conversion");
    }
    if (slices.some((s) => !s.pixels || Boolean(s.pixels.encapsulated) !== BROWSER_SYNTAXES.has(s.syntax))) return skip("no pixel data");
    // A multi-frame file: each frame a slice, its values those of the file,
    // the shared functional groups and its own.
    const frames = Number(first.NumberOfFrames || 1);
    if (slices.some((s) => Number(s.values.NumberOfFrames || 1) > 1)) {
      if (slices.length > 1) return skip("several multi-frame files in one series: upload them for the server's conversion");
      const [file] = slices;
      const shared = file.values.shared?.[0] || {};
      slices = Array.from({ length: frames }, (_v, frame) => ({
        ...file,
        frame,
        values: { ...file.values, ...shared, ...(file.values.perFrame?.[frame] || {}) },
      }));
      first = slices[0].values;
    }
    if (slices.length < 2) return skip("a single image, not a series");
    if (new Set(slices.map((s) => `${s.values.Rows}x${s.values.Columns}`)).size > 1) return skip("slices of different sizes");
    // Along the slice normal, else by instance number.
    const orientation = numbers(first.ImageOrientationPatient);
    let spacing = null;
    if (orientation.length >= 6 && slices.every((s) => numbers(s.values.ImagePositionPatient).length >= 3)) {
      const [a, b, c, d, e, f] = orientation;
      const normal = [b * f - c * e, c * d - a * f, a * e - b * d];
      slices.forEach((s) => {
        const p = numbers(s.values.ImagePositionPatient);
        s.depth = normal[0] * p[0] + normal[1] * p[1] + normal[2] * p[2];
      });
      slices.sort((x, y) => x.depth - y.depth);
      const steps = slices.slice(1).map((s, i) => Math.abs(s.depth - slices[i].depth)).filter((step) => step > 1e-4).sort((x, y) => x - y);
      if (steps.length) spacing = steps[Math.floor(steps.length / 2)];
    } else {
      slices.sort((x, y) => Number(x.values.InstanceNumber || 0) - Number(y.values.InstanceNumber || 0));
    }
    spacing ||= Number(first.SpacingBetweenSlices || first.SliceThickness) || null;
    const rows = Number(first.Rows);
    const columns = Number(first.Columns);
    const pixel = numbers(first.PixelSpacing);
    const known = pixel.length >= 2;
    const voxel = known ? [pixel[1] * 1e3, pixel[0] * 1e3, (spacing || pixel[0]) * 1e3] : [1, 1, spacing || 1];
    const shape = [slices.length, rows, columns];
    const factors = shape.map((n) => Math.max(1, Math.ceil(n / MAX_SIZE)));
    const ct = first.Modality === "CT" && ["HU", "US", ""].includes(String(first.RescaleType || "").toUpperCase());
    const channel = { name, color: "#ffffff", bits: Number(first.BitsAllocated || 16) };
    if (ct) channel.unit = "HU";
    const windows = windowsOf(first);
    if (windows.length) channel.windows = windows;
    // x along a row, y down a column, z the slice normal (the slices in
    // order along it).
    const oblique = orientation.length >= 6
      ? obliqueRotation([orientation.slice(0, 3), orientation.slice(3, 6), [
        orientation[1] * orientation[5] - orientation[2] * orientation[4],
        orientation[2] * orientation[3] - orientation[0] * orientation[5],
        orientation[0] * orientation[4] - orientation[1] * orientation[3],
      ]])
      : null;
    const acquisition = {};
    if (first.Modality) acquisition.modality = first.Modality;
    const system = [first.Manufacturer, first.ManufacturerModelName].filter(Boolean).join(" ");
    if (system) acquisition.system = system;
    if (first.BodyPartExamined) acquisition.bodyPart = first.BodyPartExamined;
    if (Number(first.SliceThickness)) acquisition.sliceThicknessMm = Number(first.SliceThickness);
    manifest.series.push({
      id: name.replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "").toLowerCase() || `series-${index + 1}`,
      name,
      path: `${slices.length} slices`,
      dims: shape.map((n, i) => Math.ceil(n / factors[i])).reverse(),
      sourceDims: [columns, rows, slices.length],
      voxelSize: voxel.map((v, i) => Number((v * factors[2 - i]).toPrecision(6))),
      unit: known ? "µm" : "px",
      frames: 1,
      ...(oblique ? { orientation: oblique } : {}),
      channels: [channel],
      acquisition,
      layout: {
        shape,
        factors,
        bits: Number(first.BitsAllocated || 16),
        hounsfield: ct,
        signed: Number(first.PixelRepresentation || 0) === 1,
        slices: slices.map((s) => ({
          file: files.indexOf(s.file),
          offset: s.pixels.offset,
          // Of a multi-frame file: which frame, of how many.
          frame: s.frame || 0,
          frames: Number(s.values.NumberOfFrames || 1),
          // Compressed: its transfer syntax (dicom-codecs.js).
          ...(s.pixels.encapsulated ? { syntax: s.syntax } : {}),
          little: s.little,
          slope: Number(s.values.RescaleSlope) || 1,
          intercept: Number(s.values.RescaleIntercept) || 0,
        })),
      },
    });
  });
  if (!manifest.series.length) {
    const reasons = manifest.skipped.slice(0, 5).map((s) => `${s.name}: ${s.reason}`).join("; ");
    throw new Error(`No DICOM series in ${fileName} to show in 3D${reasons ? ` (${reasons})` : ""}`);
  }
  manifest.series.sort((a, b) => b.sourceDims[2] - a.sourceDims[2]);
  return manifest;
}

// Reading the slices (Web Worker or main thread).

// The frames of a file's encapsulated pixel data, read once per volume.
async function fileFrames(files, slice, cache) {
  const key = `${slice.file}:${slice.offset}`;
  if (!cache.has(key)) {
    cache.set(key, files[slice.file].slice(slice.offset).arrayBuffer()
      .then((buffer) => encapsulatedFrames(new Uint8Array(buffer), 0, slice.frames)));
  }
  return cache.get(key);
}

// One slice's rescaled values (Float32Array): from its file's pixels,
// decoded when compressed. cache: the frames of files read before.
async function sliceValues(files, layout, slice, cache = new Map()) {
  const [, rows, columns] = layout.shape;
  const size = layout.bits / 8;
  let bytes;
  if (slice.syntax) {
    const frame = (await fileFrames(files, slice, cache))[slice.frame];
    bytes = await decodeFrame(slice.syntax, frame, { rows, columns, bits: layout.bits });
    if (bytes.byteOffset % size) bytes = bytes.slice();
  } else {
    const start = slice.offset + (slice.frame || 0) * rows * columns * size;
    bytes = new Uint8Array(await files[slice.file].slice(start, start + rows * columns * size).arrayBuffer());
  }
  if (!slice.syntax && !slice.little && size > 1) {
    for (let i = 0; i < bytes.length; i += size) bytes.subarray(i, i + size).reverse();
  }
  const Type = { 8: layout.signed ? Int8Array : Uint8Array, 16: layout.signed ? Int16Array : Uint16Array, 32: layout.signed ? Int32Array : Uint32Array }[layout.bits];
  if (!Type) throw new Error(`${layout.bits}-bit DICOM pixels are not supported`);
  const raw = new Type(bytes.buffer, bytes.byteOffset, rows * columns);
  const values = new Float32Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) values[i] = raw[i] * slice.slope + slice.intercept;
  return values;
}

// The 8-bit voxels of a series, with its value range (rescaled: HU for CT)
// and Otsu threshold. Integer rescaled values (CT) go in one pass; others
// after a first pass for their extremes.
async function readDicomVolume(source, layout, { onProgress } = {}) {
  const files = source.files;
  const cache = new Map();
  const integers = layout.slices.every((s) => s.slope === 1 && Number.isInteger(s.intercept)) && layout.bits <= 16;
  const total = layout.slices.length * (integers ? 1 : 2);
  let done = 0;
  let mapping;
  if (integers) {
    mapping = {
      levels: 65536,
      toLevel: (v) => Math.min(65535, Math.max(0, v + 32768)),
      toValue: (l) => l - 32768,
    };
  } else {
    let min = Infinity;
    let max = -Infinity;
    for (const slice of layout.slices) {
      const values = await sliceValues(files, layout, slice, cache);
      for (let i = 0; i < values.length; i += 1) {
        if (values[i] < min) min = values[i];
        if (values[i] > max) max = values[i];
      }
      onProgress?.({ loaded: (done += 1), total });
    }
    if (!(max > min)) max = min + 1;
    const scale = 65535 / (max - min);
    mapping = {
      levels: 65536,
      toLevel: (v) => Math.min(65535, Math.max(0, (v - min) * scale)),
      toValue: (l) => Math.round((min + l / scale) * 1000) / 1000,
    };
  }
  const accumulator = new ChannelAccumulator(layout.shape, layout.factors, mapping);
  for (let z = 0; z < layout.slices.length; z += 1) {
    accumulator.add(z, await sliceValues(files, layout, layout.slices[z], cache));
    onProgress?.({ loaded: (done += 1), total });
  }
  const voxels = layout.shape.reduce((n, size, i) => n * Math.ceil(size / layout.factors[i]), 1);
  const bytes = new Uint8Array(voxels);
  // CT: up to the maximum, like worker/volumes.py, for the HU windows.
  const { low, high, threshold } = accumulator.finish(bytes, layout.hounsfield ? 100 : undefined);
  return { bytes, channels: [{ range: [mapping.toValue(low), mapping.toValue(high)], threshold }] };
}

// DICOM from a dropped file ({ file }, with the other files of its archive)
// or a URL ({ url }, one file): its manifest, and loadSeries(index).
async function openDicom(source, fileName, siblings = null) {
  let files = siblings?.length ? siblings : null;
  if (!files) {
    const file = source.file || new File([await (await fetch(source.url)).blob()], fileName);
    files = [file];
  }
  const manifest = await describeDicom(files, fileName);
  return {
    manifest,
    async loadSeries(index, { onProgress } = {}) {
      const stack = manifest.series[index];
      const result = await runVolumeWorker(
        () => new Worker(new URL(new URL('dicom-volume-worker-cae-MvAM.js', import.meta.url).href), { type: "module" }),
        { source: { files }, layout: stack.layout },
        () => readDicomVolume({ files }, stack.layout, { onProgress }),
        onProgress,
      );
      result.channels.forEach((channel, c) => Object.assign(stack.channels[c], channel));
      return result.bytes;
    },
  };
}

export { MAX_SIZE, describeDicom, openDicom, parseDicomHeader, readDicomVolume, sliceValues };
//# sourceMappingURL=dicom-reader-CPHrSqrJ.js.map
