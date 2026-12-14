// Decoders of Zarr chunks that browsers have no stream for: Blosc (its
// blosclz, LZ4, zlib and Zstandard codecs, with byte or bit shuffle),
// Zstandard on its own (fzstd) and LZ4. zlib and gzip go through the
// browser's DecompressionStream (inflate).
//
// Blosc: the format of c-blosc 1.x as numcodecs and zarr-python write it
// (version 2 frames, a 16-byte header): flags bit 0 byte shuffle, bit 1
// stored as is, bit 2 bit shuffle, bit 4 blocks not split; the codec in bits
// 5-7 (0 blosclz, 1 LZ4/LZ4HC, 3 zlib, 4 Zstandard; 2, Snappy, is refused).

import { decompress as zstdDecompress } from "fzstd";

export async function inflate(bytes, format) {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream(format));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

export function zstd(bytes) {
  return zstdDecompress(bytes);
}

// One LZ4 block (no frame) into out from at, size bytes of it at most;
// the bytes written.
export function lz4Block(input, out, at = 0, size = out.length - at) {
  let ip = 0;
  let op = at;
  const end = at + size;
  while (ip < input.length) {
    const token = input[ip++];
    let literals = token >> 4;
    if (literals === 15) {
      let more;
      do {
        more = input[ip++];
        literals += more;
      } while (more === 255);
    }
    out.set(input.subarray(ip, ip + literals), op);
    ip += literals;
    op += literals;
    if (ip >= input.length || op >= end) break;
    const offset = input[ip] | (input[ip + 1] << 8);
    ip += 2;
    let length = token & 15;
    if (length === 15) {
      let more;
      do {
        more = input[ip++];
        length += more;
      } while (more === 255);
    }
    length += 4;
    let from = op - offset;
    if (offset === 0 || from < at) throw new Error("LZ4: corrupt block");
    for (let i = 0; i < length; i += 1) out[op++] = out[from++];
  }
  return op - at;
}

// One blosclz stream (FastLZ level 2) into out from at.
function blosclz(input, out, at, size) {
  const MAX_DISTANCE = 8191;
  let ip = 0;
  let op = at;
  const end = at + size;
  let ctrl = input[ip++] & 31;
  for (;;) {
    if (ctrl >= 32) {
      let length = (ctrl >> 5) - 1;
      let offset = (ctrl & 31) << 8;
      let code;
      if (length === 6) {
        do {
          code = input[ip++];
          length += code;
        } while (code === 255);
      }
      code = input[ip++];
      let from = op - offset - code - 1;
      if (code === 255 && offset === 31 << 8) {
        offset = (input[ip] << 8) + input[ip + 1];
        ip += 2;
        from = op - offset - MAX_DISTANCE - 1;
      }
      if (from < at) throw new Error("Blosc: corrupt blosclz stream");
      length += 3;
      for (let i = 0; i < length; i += 1) out[op++] = out[from++];
    } else {
      const count = ctrl + 1;
      out.set(input.subarray(ip, ip + count), op);
      ip += count;
      op += count;
    }
    if (ip >= input.length || op >= end) break;
    ctrl = input[ip++];
  }
  return op - at;
}

const BLOSC_CODECS = ["blosclz", "lz4", "snappy", "zlib", "zstd"];

function unshuffle(source, out, at, size, typesize) {
  const count = Math.floor(size / typesize);
  for (let j = 0; j < typesize; j += 1) {
    const row = j * count;
    for (let i = 0; i < count; i += 1) out[at + i * typesize + j] = source[row + i];
  }
  const rest = size - count * typesize;
  if (rest) out.set(source.subarray(count * typesize, size), at + count * typesize);
}

// Bitshuffle's inverse: bit k of byte j of element i stored at bit
// ((j * 8 + k) * n + i) of the block (n elements). Blosc 1 frames shuffle
// only blocks of a multiple of 8 elements; others are stored as they are.
function bitunshuffle(source, out, at, size, typesize) {
  const n = Math.floor(size / typesize);
  if (n % 8) {
    out.set(source.subarray(0, size), at);
    return;
  }
  out.fill(0, at, at + n * typesize);
  const rowBytes = n / 8;
  for (let j = 0; j < typesize; j += 1) {
    for (let k = 0; k < 8; k += 1) {
      const row = (j * 8 + k) * rowBytes;
      const bit = 1 << k;
      for (let b = 0; b < rowBytes; b += 1) {
        const byte = source[row + b];
        if (!byte) continue;
        for (let m = 0; m < 8; m += 1) {
          if (byte & (1 << m)) out[at + (b * 8 + m) * typesize + j] |= bit;
        }
      }
    }
  }
  const done = n * typesize;
  if (size > done) out.set(source.subarray(done, size), at + done);
}

// A Blosc frame's bytes, decompressed.
export async function blosc(frame) {
  const view = new DataView(frame.buffer, frame.byteOffset, frame.byteLength);
  const version = frame[0];
  if (version > 2) throw new Error(`Blosc: format version ${version} (Blosc 2 frames) is not read`);
  const flags = frame[2];
  const typesize = frame[3] || 1;
  const nbytes = view.getUint32(4, true);
  const blocksize = view.getUint32(8, true);
  const cbytes = view.getUint32(12, true);
  if (cbytes > frame.length) throw new Error("Blosc: frame shorter than its header says");
  const out = new Uint8Array(nbytes);
  if (flags & 0x02) {
    out.set(frame.subarray(16, 16 + nbytes));
    return out;
  }
  if (!nbytes) return out;
  const codec = BLOSC_CODECS[flags >> 5] || `codec ${flags >> 5}`;
  if (!["blosclz", "lz4", "zlib", "zstd"].includes(codec)) throw new Error(`Blosc: chunks compressed with ${codec} cannot be read in the browser`);
  const byteShuffle = (flags & 0x01) && typesize > 1;
  const bitShuffle = (flags & 0x04) !== 0;
  const dontSplit = (flags & 0x10) !== 0;
  const blocks = Math.ceil(nbytes / blocksize);
  const scratch = new Uint8Array(blocksize);
  for (let block = 0; block < blocks; block += 1) {
    const start = view.getInt32(16 + block * 4, true);
    const leftover = block === blocks - 1 && nbytes % blocksize !== 0;
    const size = leftover ? nbytes % blocksize : blocksize;
    const at = block * blocksize;
    const shuffled = byteShuffle || (bitShuffle && size >= typesize);
    const target = shuffled ? scratch : out;
    const base = shuffled ? 0 : at;
    const splits = !dontSplit && typesize <= 16 && size / typesize >= 128 && !leftover ? typesize : 1;
    const part = size / splits;
    let ip = start;
    for (let split = 0; split < splits; split += 1) {
      const length = view.getInt32(ip, true);
      ip += 4;
      const stream = frame.subarray(ip, ip + length);
      ip += length;
      const where = base + split * part;
      if (length === part) {
        target.set(stream, where);
        continue;
      }
      let written;
      if (codec === "blosclz") written = blosclz(stream, target, where, part);
      else if (codec === "lz4") written = lz4Block(stream, target, where, part);
      else {
        const bytes = codec === "zstd" ? zstd(stream) : await inflate(stream, "deflate");
        target.set(bytes.subarray(0, part), where);
        written = bytes.length;
      }
      if (written !== part) throw new Error(`Blosc: a ${codec} stream gave ${written} bytes, not ${part}`);
    }
    if (bitShuffle && size >= typesize) bitunshuffle(scratch, out, at, size, typesize);
    else if (byteShuffle) unshuffle(scratch, out, at, size, typesize);
  }
  return out;
}

// A Zarr 2 compressor ({ id, ... }) or a Zarr 3 bytes-to-bytes codec
// ({ name, configuration }) as a function of the chunk's bytes; null when
// it changes nothing it can be asked to.
export function chunkDecoder(codec) {
  if (!codec) return null;
  const id = String(codec.id || codec.name || "").toLowerCase();
  if (id === "zlib") return (bytes) => inflate(bytes, "deflate");
  if (id === "gzip") return (bytes) => inflate(bytes, "gzip");
  if (id === "zstd") return (bytes) => zstd(bytes);
  if (id === "blosc") return (bytes) => blosc(bytes);
  if (id === "lz4") {
    // numcodecs' LZ4: the size (uint32, little-endian), then the block.
    return (bytes) => {
      const size = new DataView(bytes.buffer, bytes.byteOffset, 4).getUint32(0, true);
      const out = new Uint8Array(size);
      lz4Block(bytes.subarray(4), out);
      return out;
    };
  }
  if (id === "crc32c") return (bytes) => bytes.subarray(0, bytes.length - 4);
  throw new Error(`OME-Zarr: chunks compressed with ${id} cannot be read in the browser (zlib, gzip, Zstandard, Blosc or LZ4)`);
}
