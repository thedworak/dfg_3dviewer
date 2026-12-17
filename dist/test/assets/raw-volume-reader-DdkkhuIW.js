import { r as runVolumeWorker, C as ChannelAccumulator } from './volume-voxels-CI6ldnye.js';
import { n as niftiAxes, o as obliqueRotation } from './volume-orientation-CVMapLCE.js';

// NRRD, NIfTI, MetaImage and MRC volumes read in the browser, without the
// worker - the same files and rules as worker/raw_volume.py (see there):
// .nrrd, .nhdr (+ its data file), .nii, .nii.gz, .hdr (+ its .img: NIfTI
// or Analyze 7.5), .mha, .mhd (+ its data file), .mrc, .rec, .ccp4 (electron microscopy: cryo-EM maps, tomograms),
// and the industrial CT headers of a raw .vol: Volume Graphics .vgi
// (VGStudio) and Nikon .xtekct (CT Pro). A detached data file is taken from the same archive (a .zip dropped from the
// disk) or, for a URL, from next to it.
//
// The header is read first (main thread, a few kB). The voxels are then
// read once, front to back, as a stream - from the File, or one HTTP request
// - decompressed on the way (gzip, zlib) and averaged down plane by plane
// in a Web Worker (raw-volume-worker.js); nothing but the result is kept.
// 8/16-bit integers are mapped as they are; other types, and data with a
// NIfTI scaling, between their minimum and maximum, found by reading the
// data once more before. bzip2 and ASCII NRRD, and MRC maps stored in
// another axis order than x, y, z, are left to the worker.

const MAX_SIZE = 512;
const HEAD_BYTES = 65536;

const TYPES = {
  u1: [Uint8Array, 1], i1: [Int8Array, 1], u2: [Uint16Array, 2], i2: [Int16Array, 2],
  u4: [Uint32Array, 4], i4: [Int32Array, 4], f4: [Float32Array, 4], f8: [Float64Array, 8],
  u8: [BigUint64Array, 8], i8: [BigInt64Array, 8],
  // Half floats (MRC mode 12), widened in decodeValues().
  f2: [Uint16Array, 2],
};
const NRRD_TYPES = {
  uchar: "u1", "unsigned char": "u1", uint8: "u1", uint8_t: "u1",
  "signed char": "i1", int8: "i1", int8_t: "i1",
  short: "i2", "short int": "i2", "signed short": "i2", "signed short int": "i2", int16: "i2", int16_t: "i2",
  ushort: "u2", "unsigned short": "u2", "unsigned short int": "u2", uint16: "u2", uint16_t: "u2",
  int: "i4", "signed int": "i4", int32: "i4", int32_t: "i4",
  uint: "u4", "unsigned int": "u4", uint32: "u4", uint32_t: "u4",
  longlong: "i8", "long long": "i8", int64: "i8", int64_t: "i8",
  ulonglong: "u8", "unsigned long long": "u8", uint64: "u8", uint64_t: "u8",
  float: "f4", double: "f8",
};
const NIFTI_TYPES = { 2: "u1", 4: "i2", 8: "i4", 16: "f4", 64: "f8", 256: "i1", 512: "u2", 768: "u4", 1024: "i8", 1280: "u8" };
const NIFTI_UNITS = { 1: 1e6, 2: 1e3, 3: 1 };
// Analyze 7.5's vox_units, as NIfTI's codes; none given: millimetres (SPM).
const ANALYZE_UNITS = { m: 1, mm: 2, um: 3, "µm": 3, micron: 3 };
const MET_TYPES = {
  MET_UCHAR: "u1", MET_CHAR: "i1", MET_USHORT: "u2", MET_SHORT: "i2", MET_UINT: "u4", MET_INT: "i4",
  MET_ULONG: "u4", MET_LONG: "i4", MET_ULONG_LONG: "u8", MET_LONG_LONG: "i8", MET_FLOAT: "f4", MET_DOUBLE: "f8",
};
// MRC modes; 0 is signed or not by the header (describeMrc()).
const MRC_MODES = { 1: "i2", 2: "f4", 6: "u2", 12: "f2" };
const MRC_HEADER = 1024;
const IMOD_STAMP = 1146047817;
const NRRD_NON_SPATIAL = new Set(["vector", "covariant-vector", "normal", "list", "point", "rgb-color", "hsv-color",
  "xyz-color", "rgba-color", "complex", "2-vector", "3-color", "3-vector", "4-color", "4-vector"]);
const UNIT_TO_MICRONS = { m: 1e6, cm: 1e4, mm: 1e3, um: 1, "µm": 1, micron: 1, microns: 1, nm: 1e-3 };
const PALETTE = ["#00ff00", "#ff00ff", "#00ffff", "#ffff00", "#ff0000", "#0000ff"];

const MRC_FORMATS = new Set(["mrc", "rec", "ccp4"]);
// The value type of a .vol whose header does not say it (Nikon): by the
// bytes per voxel.
const TYPE_BY_BYTES = { 1: "u1", 2: "u2", 4: "f4" };
const volumeFormat = (name) => (/\.nii\.gz$/i.test(name) ? "nii" : name.split(".").pop().toLowerCase());
const stemOf = (name) => name.split("/").pop().replace(/\.nii\.gz$/i, "").replace(/\.[^.]+$/, "");
const micronsPer = (unit) => (unit ? UNIT_TO_MICRONS[String(unit).trim().toLowerCase().replace("μ", "µ")] ?? null : null);

// Bytes.

// A stream of the bytes of source ({ file } or { url }) from `offset` on,
// decompressed when `encoding` is gzip or zlib.
async function openStream(source, offset, encoding) {
  let stream;
  if (source.file) {
    stream = source.file.slice(offset).stream();
  } else {
    const response = await fetch(source.url, offset ? { headers: { Range: `bytes=${offset}-` } } : {});
    if (!response.ok) throw new Error(`${source.url}: HTTP ${response.status}`);
    stream = response.body;
    // Sent whole: the bytes before offset are skipped below.
    if (offset && response.status !== 206) {
      const reader = new ByteReader(stream);
      await reader.skip(offset);
      stream = reader.remaining();
    }
  }
  if (encoding === "gzip" || encoding === "gz") return stream.pipeThrough(new DecompressionStream("gzip"));
  if (encoding === "zlib") return stream.pipeThrough(new DecompressionStream("deflate"));
  if (encoding && encoding !== "raw") throw new Error(`${encoding} data is read by the server's conversion only`);
  return stream;
}

// Exact reads and skips over a ReadableStream.
class ByteReader {
  constructor(stream) {
    this.reader = stream.getReader();
    this.chunk = new Uint8Array(0);
    this.at = 0;
  }

  async fill() {
    if (this.at < this.chunk.length) return true;
    const { done, value } = await this.reader.read();
    if (done) return false;
    this.chunk = value;
    this.at = 0;
    return true;
  }

  async skip(count) {
    while (count > 0) {
      if (!(await this.fill())) throw new Error("The data ends early");
      const step = Math.min(count, this.chunk.length - this.at);
      this.at += step;
      count -= step;
    }
  }

  async read(count) {
    const out = new Uint8Array(count);
    let filled = 0;
    while (filled < count) {
      if (!(await this.fill())) throw new Error("The data ends early");
      const step = Math.min(count - filled, this.chunk.length - this.at);
      out.set(this.chunk.subarray(this.at, this.at + step), filled);
      this.at += step;
      filled += step;
    }
    return out;
  }

  remaining() {
    const reader = this;
    return new ReadableStream({
      async pull(controller) {
        if (!(await reader.fill())) {
          controller.close();
          return;
        }
        controller.enqueue(reader.chunk.subarray(reader.at));
        reader.at = reader.chunk.length;
      },
      cancel: () => reader.reader.cancel(),
    });
  }

  cancel() {
    this.reader.cancel().catch(() => {});
  }
}

async function readHead(source, count = HEAD_BYTES, encoding = null) {
  const reader = new ByteReader(await openStream(source, 0, encoding));
  const out = [];
  let total = 0;
  while (total < count && (await reader.fill())) {
    const part = reader.chunk.subarray(reader.at, reader.at + count - total);
    out.push(part);
    total += part.length;
    reader.at += part.length;
  }
  reader.cancel();
  const bytes = new Uint8Array(total);
  out.reduce((at, part) => (bytes.set(part, at), at + part.length), 0);
  return bytes;
}

// The plane's values as a typed array (big-endian data swapped).
function decodeValues(bytes, type, littleEndian) {
  const [Type, size] = TYPES[type];
  const copy = bytes.slice();
  if (!littleEndian && size > 1) {
    for (let i = 0; i < copy.length; i += size) copy.subarray(i, i + size).reverse();
  }
  const values = new Type(copy.buffer);
  if (type === "f2") return Float32Array.from(values, halfToFloat);
  return Type === BigInt64Array || Type === BigUint64Array ? Float64Array.from(values, Number) : values;
}

function halfToFloat(bits) {
  const exponent = (bits >> 10) & 31;
  const fraction = bits & 1023;
  const sign = bits & 32768 ? -1 : 1;
  if (exponent === 0) return sign * 2 ** -14 * (fraction / 1024);
  if (exponent === 31) return fraction ? NaN : sign * Infinity;
  return sign * 2 ** (exponent - 15) * (1 + fraction / 1024);
}

// Headers.

function nrrdHeader(bytes) {
  const text = new TextDecoder("latin1").decode(bytes);
  if (!text.startsWith("NRRD000")) throw new Error("Not a NRRD file");
  const end = text.search(/\r?\n\r?\n/);
  if (end < 0) throw new Error("The NRRD header is longer than expected");
  const fields = {};
  text.slice(0, end).split(/\r?\n/).slice(1).forEach((line) => {
    if (line.startsWith("#")) return;
    const match = /^([^:]+):=?\s?(.*)$/.exec(line);
    if (match) fields[match[1].trim().toLowerCase()] = match[2].trim();
  });
  return { fields, headerEnd: end + text.slice(end).match(/^\r?\n\r?\n/)[0].length };
}

function describeNrrd(bytes, name) {
  const { fields, headerEnd } = nrrdHeader(bytes);
  let sizes = (fields.sizes || "").split(/\s+/).filter(Boolean).map(Number);
  const type = NRRD_TYPES[(fields.type || "").toLowerCase()];
  if (!sizes.length || !type) throw new Error(`Unsupported NRRD type ${fields.type}`);
  let kinds = fields.kinds ? fields.kinds.toLowerCase().split(/\s+/) : sizes.map(() => "domain");
  let channels = 1;
  if (NRRD_NON_SPATIAL.has(kinds[0])) {
    channels = sizes[0];
    sizes = sizes.slice(1);
    kinds = kinds.slice(1);
  }
  if (sizes.length < 3 || sizes[2] < 2) throw new Error("A single plane, not a stack");
  const directions = (fields["space directions"] || "").match(/\([^)]*\)|none/g) || [];
  const vectors = directions.filter((part) => part !== "none").map((part) => part.slice(1, -1).split(",").map(Number));
  let size = vectors.length >= 3 ? vectors.slice(0, 3).map((v) => Math.hypot(...v)) : null;
  if (!size && fields.spacings) {
    const spacings = fields.spacings.split(/\s+/).map(Number).slice(-sizes.length).slice(0, 3);
    if (spacings.length === 3) size = spacings.map((s) => (Number.isFinite(s) ? Math.abs(s) : 1));
  }
  const units = fields["space units"] ? (fields["space units"].match(/"([^"]*)"/g) || []).map((u) => u.slice(1, -1)) : [];
  const scale = units.length ? micronsPer(units[0]) : ("space" in fields || "space dimension" in fields ? 1e3 : null);
  const encoding = (fields.encoding || "raw").toLowerCase();
  const dataFile = fields["data file"] || fields.datafile;
  if (dataFile && (/^LIST/.test(dataFile) || dataFile.includes("%"))) throw new Error("NRRD data split over several files is not supported");
  const skip = Number(fields["byte skip"] || 0);
  if (skip === -1) throw new Error("NRRD byte skip -1 is read by the server's conversion only");
  return {
    name,
    shape: [sizes[2], sizes[1], sizes[0]],
    channels,
    type,
    littleEndian: (fields.endian || "little") === "little" || type.endsWith("1"),
    interleaved: true,
    channelStride: 0,
    voxel: size && scale ? size.map((s) => s * scale) : size || [1, 1, 1],
    unit: size && scale ? "µm" : "px",
    frames: sizes.slice(3).reduce((a, b) => a * b, 1),
    axes: vectors.length >= 3 ? vectors.slice(0, 3) : null,
    data: dataFile ? { file: dataFile.split(/\s+/)[0], offset: 0 } : { offset: headerEnd },
    encoding,
    skip,
  };
}

// A NIfTI header (.nii, .nii.gz) or the header of a pair (.hdr: NIfTI-1 or
// -2 "ni1"/"ni2", or Analyze 7.5 with no magic), its voxels in the .img
// beside it (or .img.gz).
function describeNifti(bytes, name, gzipped, pair = false) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let little = true;
  let size = view.getInt32(0, true);
  if (size !== 348 && size !== 540) {
    little = false;
    size = view.getInt32(0, false);
  }
  const ascii = (from, to) => String.fromCharCode(...bytes.subarray(from, to));
  let dims;
  let datatype;
  let pixdim;
  let offset;
  let slope;
  let intercept;
  let units;
  let analyze = false;
  let orientation = null;
  if (size === 348) {
    const magic = ascii(344, 347);
    if (pair ? magic !== "ni1" && magic !== "n+1" : magic !== "n+1") {
      // Analyze 7.5: no magic (zeros), its own way of naming the units.
      if (!pair || bytes[344] !== 0) throw new Error(pair ? "Not a NIfTI or Analyze header" : "A NIfTI header and image pair: open the .hdr with its .img");
      analyze = true;
    }
    dims = Array.from({ length: 8 }, (_v, i) => view.getInt16(40 + i * 2, little));
    datatype = view.getInt16(70, little);
    pixdim = Array.from({ length: 8 }, (_v, i) => view.getFloat32(76 + i * 4, little));
    offset = Math.round(view.getFloat32(108, little));
    slope = view.getFloat32(112, little);
    intercept = view.getFloat32(116, little);
    if (!analyze) {
      const floats = (at, count) => Array.from({ length: count }, (_v, i) => view.getFloat32(at + i * 4, little));
      orientation = {
        qformCode: view.getInt16(252, little), sformCode: view.getInt16(254, little), quatern: floats(256, 3), qfac: pixdim[0],
        srow: [floats(280, 3), floats(296, 3), floats(312, 3)],
      };
    }
    units = analyze ? ANALYZE_UNITS[ascii(56, 60).replace(/\0.*$/s, "").trim().toLowerCase()] ?? 2 : bytes[123] & 7;
  } else if (size === 540) {
    if (ascii(4, 7) !== (pair ? "ni2" : "n+2") && ascii(4, 7) !== "n+2") throw new Error(pair ? "Not a NIfTI header" : "A NIfTI header and image pair: open the .hdr with its .img");
    datatype = view.getInt16(12, little);
    dims = Array.from({ length: 8 }, (_v, i) => Number(view.getBigInt64(16 + i * 8, little)));
    pixdim = Array.from({ length: 8 }, (_v, i) => view.getFloat64(104 + i * 8, little));
    offset = Number(view.getBigInt64(168, little));
    slope = view.getFloat64(176, little);
    intercept = view.getFloat64(184, little);
    units = view.getInt32(500, little) & 7;
    const doubles = (at, count) => Array.from({ length: count }, (_v, i) => view.getFloat64(at + i * 8, little));
    orientation = {
      qformCode: view.getInt32(344, little), sformCode: view.getInt32(348, little), quatern: doubles(352, 3), qfac: pixdim[0],
      srow: [doubles(400, 3), doubles(432, 3), doubles(464, 3)],
    };
  } else {
    throw new Error("Not a NIfTI file");
  }
  const type = NIFTI_TYPES[datatype];
  if (!type) throw new Error(`Unsupported NIfTI data type ${datatype}`);
  const [nx, ny, nz, nt, nc] = [1, 2, 3, 4, 5].map((i) => Math.max(1, i <= dims[0] ? dims[i] : 1));
  if (nz < 2) throw new Error("A single plane, not a stack");
  const voxel = pixdim.slice(1, 4).map((p) => Math.abs(p) || 1);
  const scale = NIFTI_UNITS[units];
  const item = TYPES[type][1];
  return {
    name,
    shape: [nz, ny, nx],
    channels: nc,
    type,
    littleEndian: little,
    // Channels (dim 5) come after all time points.
    interleaved: nc === 1,
    channelStride: nx * ny * nz * nt * item,
    voxel: scale ? voxel.map((v) => v * scale) : voxel,
    unit: scale ? "µm" : "px",
    frames: nt,
    axes: orientation ? niftiAxes(orientation) : null,
    // A pair's voxels: the .img (or .img.gz) of the same name, from its
    // vox_offset (0 as a rule).
    data: pair
      ? { offset: Math.max(0, offset), file: `${name}.img`, alternatives: [`${name}.img.gz`, `${name}.IMG`], probe: true }
      : { offset: gzipped ? 0 : offset },
    encoding: gzipped ? "gzip" : "raw",
    skip: gzipped ? offset : 0,
    slope: Number.isFinite(slope) && slope !== 0 ? slope : 1,
    intercept: Number.isFinite(intercept) ? intercept : 0,
  };
}

function metaImageAxes(text) {
  const values = (text || "").split(/\s+/).filter(Boolean).map(Number);
  return values.length >= 9 && values.every(Number.isFinite) ? [values.slice(0, 3), values.slice(3, 6), values.slice(6, 9)] : null;
}

function describeMetaImage(bytes, name) {
  const text = new TextDecoder("latin1").decode(bytes);
  const fields = {};
  let headerEnd = 0;
  for (const match of text.matchAll(/([^\r\n]*)(\r?\n|$)/g)) {
    const line = match[1].trim();
    headerEnd = match.index + match[0].length;
    if (!line) {
      if (!match[0]) break;
      continue;
    }
    const at = line.indexOf("=");
    if (at < 0) throw new Error("Not a MetaImage file");
    const key = line.slice(0, at).trim().toLowerCase();
    fields[key] = line.slice(at + 1).trim();
    if (key === "elementdatafile") break;
  }
  if (!fields.elementdatafile || !fields.dimsize) throw new Error("Not a MetaImage file");
  const sizes = fields.dimsize.split(/\s+/).map(Number);
  const type = MET_TYPES[(fields.elementtype || "").toUpperCase()];
  if (!type) throw new Error(`Unsupported MetaImage element type ${fields.elementtype}`);
  if (sizes.length < 3 || sizes[2] < 2) throw new Error("A single plane, not a stack");
  const msb = (fields.binarydatabyteordermsb || fields.byteordermsb || "False").toLowerCase() === "true";
  const dataFile = fields.elementdatafile;
  if (dataFile.toUpperCase() === "LIST" || dataFile.includes("%")) throw new Error("MetaImage data split over several files is not supported");
  const headerSize = Number(fields.headersize || 0);
  if (headerSize === -1) throw new Error("MetaImage HeaderSize -1 is read by the server's conversion only");
  const local = dataFile.toUpperCase() === "LOCAL";
  const size = (fields.elementspacing || fields.elementsize || "1 1 1").split(/\s+/).slice(0, 3).map(Number);
  return {
    name,
    shape: [sizes[2], sizes[1], sizes[0]],
    channels: Number(fields.elementnumberofchannels || 1),
    type,
    littleEndian: !msb,
    interleaved: true,
    channelStride: 0,
    // ITK's convention: millimetres.
    voxel: size.map((s) => s * 1e3),
    unit: "µm",
    frames: sizes.slice(3).reduce((a, b) => a * b, 1),
    // TransformMatrix (or Rotation, Orientation): the axes' directions, one
    // after another.
    axes: metaImageAxes(fields.transformmatrix || fields.rotation || fields.orientation),
    data: local ? { offset: headerEnd + headerSize } : { file: dataFile, offset: headerSize },
    encoding: (fields.compresseddata || "False").toLowerCase() === "true" ? "zlib" : "raw",
    skip: 0,
  };
}

// MRC2014 (and the older MRC / CCP4 maps): a 1024-byte header, an
// extended header of NSYMBT bytes, then the voxels, x fastest. Sizes in
// ångströms: CELLA over MX, MY, MZ.
function describeMrc(bytes, name) {
  if (bytes.length < MRC_HEADER) throw new Error("Not an MRC file");
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const sane = (little) => {
    const dims = [0, 4, 8].map((at) => view.getInt32(at, little));
    const mode = view.getInt32(12, little);
    return dims.every((n) => n > 0 && n < 1 << 20) && (mode === 0 || mode in MRC_MODES);
  };
  // The machine stamp (0x44 little, 0x11 big endian); old files have none.
  let little = bytes[212] !== 0x11;
  if (!sane(little)) little = !little;
  if (!sane(little)) {
    const mode = view.getInt32(12, true);
    throw new Error(mode === 101 || mode === 3 || mode === 4 ? `Unsupported MRC mode ${mode}` : "Not an MRC file");
  }
  const int = (at) => view.getInt32(at, little);
  const [nx, ny, nz] = [int(0), int(4), int(8)];
  const mode = int(12);
  if (nz < 2) throw new Error("A single plane, not a stack");
  const axes = [int(64), int(68), int(72)];
  if (axes.some(Boolean) && axes.join() !== "1,2,3") throw new Error(`MRC axis order ${axes.join(" ")} is read by the server's conversion only`);
  // Mode 0: signed bytes by MRC2014; IMOD says so in its flags, and its
  // older files (and other old writers) mean unsigned.
  let type = MRC_MODES[mode];
  if (mode === 0) {
    const signed = int(152) === IMOD_STAMP ? (int(156) & 1) === 1 : int(108) >= 20140;
    type = signed ? "i1" : "u1";
  }
  const sampling = [int(28), int(32), int(36)];
  const cell = [40, 44, 48].map((at) => view.getFloat32(at, little));
  const size = cell.map((length, i) => (length > 0 && sampling[i] > 0 ? length / sampling[i] : 0));
  const known = size.every((s) => s > 0 && Number.isFinite(s));
  return {
    name,
    shape: [nz, ny, nx],
    channels: 1,
    type,
    littleEndian: little,
    interleaved: true,
    channelStride: 0,
    // Ångströms: 1e-4 µm.
    voxel: known ? size.map((s) => s * 1e-4) : [1, 1, 1],
    unit: known ? "µm" : "px",
    frames: 1,
    data: { offset: MRC_HEADER + Math.max(0, int(92)) },
    encoding: "raw",
    skip: 0,
  };
}

// INI-like headers: "{block}", "[section]", "key = value" -> the fields of
// each section (lower-case keys), the first of a name winning.
function iniSections(bytes) {
  const sections = {};
  let current = null;
  new TextDecoder("latin1").decode(bytes).split(/\r?\n/).forEach((raw) => {
    const line = raw.trim();
    const section = /^\[([^\]]+)\]$/.exec(line);
    if (section) {
      const key = section[1].trim().toLowerCase();
      current = sections[key] ? null : (sections[key] = {});
      return;
    }
    if (line.startsWith("{")) {
      current = null;
      return;
    }
    const at = line.indexOf("=");
    if (current && at > 0) current[line.slice(0, at).trim().toLowerCase()] = line.slice(at + 1).trim();
  });
  return sections;
}

const numbers = (text) => String(text || "").trim().split(/[\s,]+/).filter(Boolean).map(Number);
const baseName = (path) => String(path || "").split(/[\\/]/).pop();

// Volume Graphics (VGStudio MAX) .vgi: sizes and value type in [file1] /
// [representation], the voxel size in [geometry] (resolution, unit), the
// voxels in the raw file [file1] names (a .vol next to it).
function describeVgi(bytes, name) {
  const sections = iniSections(bytes);
  const file = sections.file1 || {};
  const representation = sections.representation || {};
  const geometry = sections.geometry || {};
  const sizes = numbers(file.size || representation.size);
  if (sizes.length < 3) throw new Error("Not a Volume Graphics .vgi file");
  if (sizes[2] < 2) throw new Error("A single plane, not a stack");
  const format = (file.fileformat || "raw").toLowerCase();
  if (format !== "raw") throw new Error(`Unsupported .vgi file format ${file.fileformat}`);
  const kind = (file.datatype || representation.datatype || "").toLowerCase();
  const bits = Number(file.bitsperelement || representation.bitsperelement) || 0;
  const prefix = kind.startsWith("float") ? "f" : kind.startsWith("signed") ? "i" : kind.startsWith("unsigned") ? "u" : null;
  const type = prefix && TYPES[`${prefix}${bits / 8}`] ? `${prefix}${bits / 8}` : null;
  const resolution = numbers(geometry.resolution);
  const scale = micronsPer(geometry.unit || "mm");
  const known = resolution.length >= 3 && resolution.every((r) => r > 0) && scale;
  return {
    name,
    shape: [sizes[2], sizes[1], sizes[0]],
    channels: 1,
    type,
    littleEndian: !/^big/i.test(file.endian || file.endianness || file.byteorder || "little"),
    interleaved: true,
    channelStride: 0,
    voxel: known ? resolution.slice(0, 3).map((r) => r * scale) : [1, 1, 1],
    unit: known ? "µm" : "px",
    frames: 1,
    data: { file: baseName(file.name) || `${name}.vol`, offset: Number(file.skipheader) || 0 },
    encoding: "raw",
    skip: 0,
  };
}

// Nikon CT Pro .xtekct: [XTekCT] VoxelsX/Y/Z and VoxelSizeX/Y/Z (mm); the
// voxels in <Name>.vol next to it - 32-bit float, or 16/8-bit integers,
// told by the file's size.
function describeXtekct(bytes, name) {
  const fields = iniSections(bytes).xtekct;
  const sizes = ["voxelsx", "voxelsy", "voxelsz"].map((key) => Number(fields?.[key]));
  if (!fields || !sizes.every((n) => n > 0)) throw new Error("Not a Nikon .xtekct file");
  if (sizes[2] < 2) throw new Error("A single plane, not a stack");
  const size = ["voxelsizex", "voxelsizey", "voxelsizez"].map((key) => Number(fields[key]));
  const known = size.every((s) => s > 0);
  const own = fields.name ? `${baseName(fields.name)}.vol` : null;
  return {
    name,
    shape: [sizes[2], sizes[1], sizes[0]],
    channels: 1,
    type: null,
    littleEndian: true,
    interleaved: true,
    channelStride: 0,
    voxel: known ? size.map((s) => s * 1e3) : [1, 1, 1],
    unit: known ? "µm" : "px",
    frames: 1,
    data: { file: own || `${name}.vol`, alternatives: own && own !== `${name}.vol` ? [`${name}.vol`] : [], offset: 0 },
    encoding: "raw",
    skip: 0,
  };
}

// Bytes in source ({ file } or { url }), or null (a URL that is not there).
async function sourceSize(source) {
  if (source.file) return source.file.size;
  const head = await fetch(source.url, { method: "HEAD" }).catch(() => null);
  if (head?.ok && Number(head.headers.get("Content-Length")) > 0) return Number(head.headers.get("Content-Length"));
  if (head && (head.status === 404 || head.status === 410)) return null;
  const response = await fetch(source.url, { headers: { Range: "bytes=0-0" } });
  if (!response.ok) return null;
  response.body?.cancel();
  return Number(/\/(\d+)$/.exec(response.headers.get("Content-Range") || "")?.[1]) || null;
}

function manifestFor(volume, fileName) {
  const [nz, ny, nx] = volume.shape;
  const factors = volume.shape.map((n) => Math.max(1, Math.ceil(n / MAX_SIZE)));
  const colors = volume.channels === 1 ? ["#ffffff"] : Array.from({ length: volume.channels }, (_v, i) => PALETTE[i % PALETTE.length]);
  const bits = TYPES[volume.type][1] * 8;
  const orientation = obliqueRotation(volume.axes);
  return {
    format: "dfg-volume",
    version: 1,
    source: fileName,
    skipped: [],
    series: [{
      id: volume.name.replace(/[^A-Za-z0-9]+/g, "-").toLowerCase() || "volume",
      name: volume.name,
      path: fileName,
      dims: volume.shape.map((n, i) => Math.ceil(n / factors[i])).reverse(),
      sourceDims: [nx, ny, nz],
      voxelSize: volume.voxel.map((v, i) => Number((v * factors[2 - i]).toPrecision(6))),
      unit: volume.unit,
      frames: volume.frames,
      ...(orientation ? { orientation } : {}),
      channels: colors.map((color, c) => ({ name: volume.channels === 1 ? volume.name : `Channel ${c + 1}`, color, bits })),
      acquisition: {},
      layout: { ...volume, factors },
    }],
  };
}

// The manifest of the volume in source ({ file } or { url }); the data file
// of a detached header from `siblings` (Files of the same archive) or next
// to the URL. Returns { manifest, dataSource }.
async function describeRawVolume(source, fileName, siblings = null) {
  const format = volumeFormat(fileName);
  const name = stemOf(fileName);
  let volume;
  if (MRC_FORMATS.has(format)) {
    volume = describeMrc(await readHead(source, MRC_HEADER), name);
  } else if (format === "vgi") {
    volume = describeVgi(await readHead(source), name);
  } else if (format === "xtekct") {
    volume = describeXtekct(await readHead(source), name);
  } else if (format === "hdr") {
    volume = describeNifti(await readHead(source, 540), name, false, true);
  } else if (format === "nii") {
    const gzipped = /\.gz$/i.test(fileName);
    volume = describeNifti(await readHead(source, 540, gzipped ? "gzip" : null), name, gzipped);
  } else {
    const head = await readHead(source);
    volume = format === "nrrd" || format === "nhdr" ? describeNrrd(head, name) : describeMetaImage(head, name);
  }
  let dataSource = source;
  let dataSize = null;
  if (volume.data.file) {
    const candidates = [volume.data.file, ...(volume.data.alternatives || [])];
    if (source.file) {
      const folder = fileName.replace(/[^/]*$/, "");
      const file = candidates
        .map((wanted) => siblings?.find((f) => f.name === folder + wanted)
          || siblings?.find((f) => f.name.split("/").pop().toLowerCase() === wanted.toLowerCase()))
        .find(Boolean);
      if (!file) throw new Error(`${fileName.split("/").pop()} keeps its voxels in ${volume.data.file}: open a .zip with both files`);
      dataSource = { file };
    } else if (candidates.length === 1 || (volume.type && !volume.data.probe)) {
      dataSource = { url: new URL(volume.data.file, source.url).href };
    } else {
      // The first data file that is there.
      for (const wanted of candidates) {
        const candidate = { url: new URL(wanted, source.url).href };
        dataSize = await sourceSize(candidate);
        if (dataSize) {
          dataSource = candidate;
          break;
        }
      }
      if (!dataSize) throw new Error(`${fileName.split("/").pop()} keeps its voxels in ${volume.data.file}, which is not next to it`);
    }
  }
  // A data file found gzipped (a pair's .img.gz): read through gzip.
  const dataName = dataSource.file?.name || dataSource.url || "";
  if (volume.data.file && /\.gz$/i.test(dataName) && volume.encoding === "raw") {
    volume.encoding = "gzip";
    volume.skip = volume.data.offset;
    volume.data.offset = 0;
  }
  if (!volume.type) {
    // The bytes per voxel tell the type.
    const voxels = volume.shape.reduce((a, b) => a * b, 1);
    const size = dataSize ?? (await sourceSize(dataSource));
    volume.type = TYPE_BY_BYTES[size ? (size - volume.data.offset) / voxels : 0];
    if (!volume.type) throw new Error(`${fileName.split("/").pop()}: the data file's size does not fit ${volume.shape.slice().reverse().join(" × ")} voxels`);
  }
  return { manifest: manifestFor(volume, fileName), dataSource };
}

// Reading the voxels (Web Worker or main thread).

// The planes of the first time point, in the order they are stored:
// [{ position (in the decompressed data), z, channel or -1 for all }].
function planeOrder(layout) {
  const [nz, ny, nx] = layout.shape;
  const item = TYPES[layout.type][1];
  const planeBytes = ny * nx * item * (layout.interleaved ? layout.channels : 1);
  const planes = [];
  const channels = layout.interleaved ? [-1] : Array.from({ length: layout.channels }, (_v, c) => c);
  channels.forEach((channel) => {
    for (let z = 0; z < nz; z += 1) {
      planes.push({ position: layout.skip + Math.max(0, channel) * layout.channelStride + z * planeBytes, z, channel });
    }
  });
  return { planes: planes.sort((a, b) => a.position - b.position), planeBytes };
}

// Calls visit(values, z, channel) for every plane, front to back.
async function eachPlane(source, layout, visit, onPlane) {
  const { planes, planeBytes } = planeOrder(layout);
  const reader = new ByteReader(await openStream(source, layout.data.offset, layout.encoding));
  let at = 0;
  try {
    for (const plane of planes) {
      await reader.skip(plane.position - at);
      const values = decodeValues(await reader.read(planeBytes), layout.type, layout.littleEndian);
      at = plane.position + planeBytes;
      visit(values, plane.z, plane.channel);
      onPlane?.();
    }
  } finally {
    reader.cancel();
  }
}

// The voxels of the volume (channel by channel, x fastest), with each
// channel's value range (in the file's units, NIfTI scaling applied) and
// Otsu threshold.
async function readRawVolume(source, layout, { onProgress } = {}) {
  const [nz, ny, nx] = layout.shape;
  const voxels = layout.shape.reduce((n, size, i) => n * Math.ceil(size / layout.factors[i]), 1);
  const slope = layout.slope ?? 1;
  const intercept = layout.intercept ?? 0;
  const scaled = slope !== 1 || intercept !== 0;
  const passes = !scaled && ["u1", "i1", "u2", "i2"].includes(layout.type) ? 1 : 2;
  const total = nz * (layout.interleaved ? 1 : layout.channels) * passes;
  let done = 0;
  const progress = () => onProgress?.({ loaded: (done += 1), total });
  const channels = Array.from({ length: layout.channels }, (_v, c) => c);
  const plane = ny * nx;

  // Each channel's mapping: 8/16-bit integers as they are, the rest between
  // the extremes of its (scaled) values, found by a first pass.
  let mappings;
  if (passes === 1) {
    const shift = { u1: 0, i1: 128, u2: 0, i2: 32768 }[layout.type];
    const levels = layout.type.endsWith("1") ? 256 : 65536;
    mappings = channels.map(() => ({ levels, toLevel: (v) => v + shift, toValue: (l) => l - shift }));
  } else {
    const min = channels.map(() => Infinity);
    const max = channels.map(() => -Infinity);
    await eachPlane(source, layout, (values, _z, only) => {
      (only < 0 ? channels : [only]).forEach((c) => {
        const step = only < 0 ? layout.channels : 1;
        for (let i = only < 0 ? c : 0, n = 0; n < plane; n += 1, i += step) {
          const v = values[i] * slope + intercept;
          if (v < min[c]) min[c] = v;
          if (v > max[c]) max[c] = v;
        }
      });
    }, progress);
    mappings = channels.map((c) => {
      const low = Number.isFinite(min[c]) ? min[c] : 0;
      const high = max[c] > low ? max[c] : low + 1;
      const toLevels = 65535 / (high - low);
      return {
        levels: 65536,
        toLevel: (v) => {
          const level = (v * slope + intercept - low) * toLevels;
          return level >= 0 ? Math.min(65535, level) : 0;
        },
        toValue: (l) => Math.round((low + l / toLevels) * 1000) / 1000,
      };
    });
  }

  const accumulators = mappings.map((mapping) => new ChannelAccumulator(layout.shape, layout.factors, mapping));
  await eachPlane(source, layout, (values, z, only) => {
    if (only >= 0) accumulators[only].add(z, values);
    else channels.forEach((c) => accumulators[c].add(z, values, c, layout.channels));
  }, progress);

  const bytes = new Uint8Array(voxels * layout.channels);
  const results = accumulators.map((accumulator, c) => {
    const { low, high, threshold } = accumulator.finish(bytes.subarray(c * voxels, (c + 1) * voxels));
    return { range: [mappings[c].toValue(low), mappings[c].toValue(high)], threshold };
  });
  return { bytes, channels: results };
}

// A NRRD / NIfTI / MetaImage / MRC / VGI / XTEKCT file from a File ({ file }) or a URL ({ url }),
// with the other files of its archive: its manifest, and loadSeries(0).
async function openRawVolume(source, fileName, siblings = null) {
  const { manifest, dataSource } = await describeRawVolume(source, fileName, siblings);
  return {
    manifest,
    async loadSeries(index, { onProgress } = {}) {
      const stack = manifest.series[index];
      const result = await runVolumeWorker(
        () => new Worker(new URL(new URL('raw-volume-worker-BX_Rj-JB.js', import.meta.url).href), { type: "module" }),
        { source: dataSource, layout: stack.layout },
        () => readRawVolume(dataSource, stack.layout, { onProgress }),
        onProgress,
      );
      result.channels.forEach((channel, c) => Object.assign(stack.channels[c], channel));
      return result.bytes;
    },
  };
}

export { MAX_SIZE, MRC_FORMATS, describeRawVolume, openRawVolume, readRawVolume, volumeFormat };
//# sourceMappingURL=raw-volume-reader-DDq8ckmS.js.map
