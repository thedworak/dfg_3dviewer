// Compressed DICOM pixel data read in the browser (dicom-reader.js): the
// frames of encapsulated pixel data, and their decoders - RLE Lossless,
// JPEG Lossless (processes 14 and 14 SV1, jpeg-lossless-decoder-js) and
// JPEG baseline 8-bit (the browser's own JPEG decoder). Each gives a frame's
// pixels as their raw bytes, little-endian, as an uncompressed slice would
// hold them. JPEG 2000, JPEG-LS, 12-bit JPEG and deflated data sets are
// left to the worker's conversion.

export const RLE_LOSSLESS = "1.2.840.10008.1.2.5";
export const JPEG_BASELINE = "1.2.840.10008.1.2.4.50";
export const JPEG_LOSSLESS = "1.2.840.10008.1.2.4.57";
export const JPEG_LOSSLESS_SV1 = "1.2.840.10008.1.2.4.70";
export const BROWSER_SYNTAXES = new Set([RLE_LOSSLESS, JPEG_BASELINE, JPEG_LOSSLESS, JPEG_LOSSLESS_SV1]);

// The frames of encapsulated pixel data starting at `offset` in `bytes`
// (the value of Pixel Data: items, always little-endian): the Basic Offset
// Table, then the fragments. frames: how many the file says it holds.
export function encapsulatedFrames(bytes, offset, frames = 1) {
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
export function decodeRle(bytes, rows, columns, bitsAllocated) {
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
  losslessModule ||= import("jpeg-lossless-decoder-js");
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
export async function decodeFrame(syntax, bytes, { rows, columns, bits }) {
  if (syntax === RLE_LOSSLESS) return decodeRle(bytes, rows, columns, bits);
  if (syntax === JPEG_LOSSLESS || syntax === JPEG_LOSSLESS_SV1) return decodeJpegLossless(bytes, bits);
  if (syntax === JPEG_BASELINE) {
    if (bits !== 8) throw new Error("A JPEG baseline image of more than 8 bits");
    return decodeJpegBaseline(bytes, rows, columns);
  }
  throw new Error(`Transfer syntax ${syntax} is read by the server's conversion only`);
}
