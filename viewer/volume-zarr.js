// OME-Zarr volumes: a pyramid of a large stack, of which only the part in
// view is read, at the detail the zoom needs (volume.js draws it).
//
// Two ways in:
//   - the worker's conversion (worker/ome_zarr.py): the .dfgvol's overview,
//     at most 512 voxels along an axis, is drawn first, and a stack it
//     reduced names its full-resolution pyramid ("multiscale");
//   - an OME-Zarr opened by its address (…/scan.ome.zarr, its .zattrs or
//     its zarr.json): openOmeZarr() reads its metadata and its coarsest
//     level small enough to draw whole (viewer.volume.baseMaxAxis), and
//     serves it as volume.js' readers do.
//
// The format read: OME-NGFF 0.4 and earlier (Zarr version 2: .zattrs,
// .zarray) and 0.5 (Zarr version 3: zarr.json, the attributes under "ome";
// chunk keys "c/…" or as Zarr 2's; the "bytes" codec's byte order; arrays
// in shards, "sharding_indexed": a shard's index read by a range from its
// end (or start), then each chunk by its range). A group with
// "multiscales" (axes t, c, z, y, x, those present; a scale per level) and,
// when there, "omero" (channel names, colours, windows). Chunks raw, zlib
// or gzip (the browser's streams), Blosc, Zstandard or LZ4
// (zarr-codecs.js); uint8, uint16, int8, int16, uint32, int32, float32 and
// float64, either byte order. A time series (t) is shown a time point at a
// time (loadSeries' frame), each mapped to bytes as the first read.
//
// Detail (VolumeDetail): a moment after the camera or a section plane last
// moved, rays across the screen are cast through the box, cut by the
// section planes and kept near the point the view turns around (as deep as
// the view is wide there); the box around their stretches inside the volume
// is the part in view. Its bricks (chooseBricks): the finest level whose
// voxels of that part fit DETAIL_MAX_AXIS along each axis and DETAIL_BUDGET
// in all, then each finer level round the point looked at - up to three,
// none finer than a screen pixel there - read chunk by chunk
// (DETAIL_REQUESTS at a time, the last chunks kept in a cache), each into
// one texture of its channels that the ray marcher samples inside its box,
// the finest brick holding a point first. None while the overview is as
// fine. Values that are not 8-bit are mapped with each channel's window:
// the file's own ("omero"), else the 0.1 and 99.95 percentiles of the level
// drawn whole.

import THREE from "./init.js";
import { chunkDecoder } from "./zarr-codecs.js";

// Largest base (the level drawn whole), as the worker's overview.
export const BASE_MAX_AXIS = 512;
const DETAIL_MAX_AXIS = 448;
// Voxels of a brick of the detail, all channels (up to three bricks).
const DETAIL_BUDGET = 32 * 1024 * 1024;
const DETAIL_REQUESTS = 8;
const CACHE_BYTES = 256 * 1024 * 1024;
// Quiet time after the last move before the detail is chosen again.
const SETTLE_MS = 250;
// Rays per side of the screen for the part in view.
const RAY_GRID = 11;
// A level is detail when its voxels are at most this part of the base's
// along an axis (and no larger along the others).
const FINER = 0.75;

const UNIT_MICRONS = { micrometer: 1, micron: 1, "µm": 1, um: 1, nanometer: 1e-3, nm: 1e-3, millimeter: 1e3, mm: 1e3, centimeter: 1e4, cm: 1e4, meter: 1e6, m: 1e6 };

function joinUrl(base, path) {
  return new URL(path, base.endsWith("/") ? base : `${base}/`).href;
}

// The group's address, ending in "/", from the address given: the group
// itself or its .zattrs / .zgroup.
export function zarrRoot(url) {
  const clean = String(url).split(/[?#]/)[0];
  const root = clean.replace(/\/(\.zattrs|\.zgroup|\.zarray|zarr\.json)$/i, "").replace(/\/+$/, "");
  return `${root}/`;
}

// Readers of addresses not on a server (an OME-Zarr in a .one4d): by
// their prefix, each answering a fetch with a Response (or null: fetched).
const fetchers = new Map();
export function setZarrFetch(prefix, fetcher) {
  if (fetcher) fetchers.set(prefix, fetcher);
  else fetchers.delete(prefix);
}
function zarrFetch(url, init) {
  for (const [prefix, fetcher] of fetchers) {
    if (String(url).startsWith(prefix)) {
      const answer = fetcher(String(url), init || {});
      if (answer) return answer;
    }
  }
  return fetch(url, init);
}

async function fetchJson(url, what) {
  const response = await zarrFetch(url);
  if (!response.ok) throw new Error(`${what}: HTTP ${response.status}`);
  return response.json();
}

const TYPED = {
  u1: Uint8Array, i1: Int8Array, u2: Uint16Array, i2: Int16Array, u4: Uint32Array, i4: Int32Array, f4: Float32Array, f8: Float64Array,
};
const V3_TYPES = { bool: "u1", uint8: "u1", int8: "i1", uint16: "u2", int16: "i2", uint32: "u4", int32: "i4", float32: "f4", float64: "f8" };

// "<u2" (Zarr 2) or "uint16" with its endianness (Zarr 3) ->
// { Array: Uint16Array, size: 2, little: true }.
function dtypeOf(dtype, little = true) {
  const v3 = V3_TYPES[String(dtype)];
  const match = v3 ? [null, little ? "<" : ">", v3[0], v3[1]] : /^([<>|])([uif])(\d)$/.exec(String(dtype));
  const Array = match && TYPED[`${match[2]}${match[3]}`];
  if (!Array) throw new Error(`OME-Zarr: data type ${dtype} is not supported`);
  return { Array, size: Number(match[3]), little: match[1] !== ">", key: `${match[2]}${match[3]}` };
}

// Values of a chunk's bytes, in the machine's order.
function valuesOf(bytes, type) {
  if (type.size === 1) return new type.Array(bytes.buffer, bytes.byteOffset, bytes.length);
  const littleMachine = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;
  const copy = bytes.slice();
  if (type.little !== littleMachine) {
    for (let at = 0; at < copy.length; at += type.size) copy.subarray(at, at + type.size).reverse();
  }
  return new type.Array(copy.buffer, 0, copy.length / type.size);
}

const isIdentity = (order) => !Array.isArray(order) || order.every((axis, i) => Number(axis) === i);

// A Zarr 3 codec chain: { little, decoders (bytes to bytes, in the order
// they are undone), shard (sharding_indexed: its own chain) }.
function v3Chain(codecs, rank) {
  const chain = { little: true, decoders: [], shard: null };
  const after = [];
  for (const codec of codecs || []) {
    const name = codec.name;
    const config = codec.configuration || {};
    if (name === "transpose") {
      if (!isIdentity(config.order)) throw new Error("OME-Zarr: transposed chunks are not read");
    } else if (name === "bytes") {
      chain.little = config.endian !== "big";
    } else if (name === "sharding_indexed") {
      const inner = v3Chain(config.codecs, rank);
      if (inner.shard) throw new Error("OME-Zarr: shards within shards are not read");
      const index = config.index_codecs || [];
      chain.little = inner.little;
      chain.shard = {
        chunks: config.chunk_shape,
        decoders: inner.decoders,
        atStart: config.index_location === "start",
        checksum: index.some((item) => item.name === "crc32c") ? 4 : 0,
      };
      if (index.some((item) => !["bytes", "crc32c"].includes(item.name))) throw new Error("OME-Zarr: a compressed shard index is not read");
    } else {
      after.push(chunkDecoder(codec));
    }
  }
  chain.decoders = after.reverse();
  if (chain.shard && rank !== chain.shard.chunks?.length) throw new Error("OME-Zarr: a shard's chunks do not match the array");
  return chain;
}

// A range of a file: [start, start + length), or the last length bytes
// when start is null. A server (or a container) that sends the whole file
// is answered from it, kept in the cache.
async function fetchRange(source, url, start, length, signal) {
  const whole = source.cache.get(`${url}#whole`);
  const cut = (bytes) => (start === null ? bytes.subarray(Math.max(0, bytes.length - length)) : bytes.subarray(start, start + length));
  if (whole !== undefined) return whole && cut(whole);
  const range = start === null ? `bytes=-${length}` : `bytes=${start}-${start + length - 1}`;
  const response = await zarrFetch(url, { signal, headers: { Range: range } });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`OME-Zarr shard ${url}: HTTP ${response.status}`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (response.status === 206) return bytes;
  source.cache.set(`${url}#whole`, bytes, bytes.byteLength);
  return cut(bytes);
}

// One level of the pyramid (an array of the group), Zarr 2 or 3.
class ZarrLevel {
  constructor(source, index, path, meta, scale) {
    this.source = source;
    this.index = index;
    this.url = joinUrl(source.root, path);
    this.shape = meta.shape;
    if (meta.zarr_format === 3) {
      if (meta.chunk_grid?.name && meta.chunk_grid.name !== "regular") throw new Error(`OME-Zarr: chunk grid ${meta.chunk_grid.name} is not read`);
      const chain = v3Chain(meta.codecs, this.shape.length);
      this.type = dtypeOf(meta.data_type, chain.little);
      this.storedChunks = meta.chunk_grid.configuration.chunk_shape;
      this.shard = chain.shard;
      this.chunks = chain.shard ? chain.shard.chunks : this.storedChunks;
      this.decoders = chain.shard ? chain.shard.decoders : chain.decoders;
      const encoding = meta.chunk_key_encoding || { name: "default" };
      const separator = encoding.configuration?.separator || (encoding.name === "v2" ? "." : "/");
      this.keyOf = encoding.name === "v2"
        ? (index) => index.join(separator)
        : (index) => ["c", ...index].join(separator);
      this.fill = Number(meta.fill_value) || 0;
    } else if (meta.zarr_format === 2) {
      if (meta.order && meta.order !== "C") throw new Error("OME-Zarr: only C-ordered chunks are read");
      if (meta.filters?.length) throw new Error("OME-Zarr: chunk filters are not supported");
      this.type = dtypeOf(meta.dtype);
      this.chunks = meta.chunks;
      this.storedChunks = meta.chunks;
      this.shard = null;
      this.decoders = meta.compressor ? [chunkDecoder(meta.compressor)] : [];
      const separator = meta.dimension_separator || ".";
      this.keyOf = (index) => index.join(separator);
      this.fill = Number(meta.fill_value) || 0;
    } else {
      throw new Error(`OME-Zarr: Zarr version ${meta.zarr_format} is not read`);
    }
    const { axes } = source;
    // x, y, z extent in voxels and the size of one, in µm (or voxels).
    this.dims = [axes.x, axes.y, axes.z].map((axis) => (axis >= 0 ? this.shape[axis] : 1));
    this.chunkDims = [axes.x, axes.y, axes.z].map((axis) => (axis >= 0 ? this.chunks[axis] : 1));
    this.voxelSize = [axes.x, axes.y, axes.z].map((axis) => (axis >= 0 ? scale[axis] * source.unitScale[axis] : 1));
  }

  // The chunk's index along each axis of the array (read chunks: inner
  // chunks in a sharded array).
  chunkIndex(channel, frame, [cx, cy, cz]) {
    const { axes } = this.source;
    const index = this.shape.map(() => 0);
    if (axes.t >= 0) index[axes.t] = Math.floor(frame / this.chunks[axes.t]);
    if (axes.c >= 0) index[axes.c] = Math.floor(channel / this.chunks[axes.c]);
    if (axes.x >= 0) index[axes.x] = cx;
    if (axes.y >= 0) index[axes.y] = cy;
    if (axes.z >= 0) index[axes.z] = cz;
    return index;
  }

  chunkUrl(channel, coords, frame = 0) {
    return `${this.url}${this.keyOf(this.chunkIndex(channel, frame, coords))}`;
  }

  // A shard's index: (offset, length) of each of its chunks, C order.
  shardIndex(url, signal) {
    const key = `${url}#index`;
    const cached = this.source.cache.get(key);
    if (cached !== undefined) return cached;
    const count = this.storedChunks.reduce((product, size, axis) => product * Math.ceil(size / this.chunks[axis]), 1);
    const length = count * 16 + this.shard.checksum;
    const promise = fetchRange(this.source, url, this.shard.atStart ? 0 : null, length, signal).then((bytes) => {
      if (!bytes) return null;
      if (bytes.length < length) throw new Error(`OME-Zarr shard ${url}: its index is cut short`);
      const view = new DataView(bytes.buffer, bytes.byteOffset, count * 16);
      const entries = new Float64Array(count * 2);
      for (let i = 0; i < count * 2; i += 1) {
        const value = view.getBigUint64(i * 8, true);
        entries[i] = value === 0xffffffffffffffffn ? -1 : Number(value);
      }
      return entries;
    });
    this.source.cache.set(key, promise, count * 16);
    promise.catch(() => this.source.cache.delete(key));
    return promise;
  }

  // The stored bytes of the chunk at index (decoded), or null (missing).
  async chunkBytes(index, signal) {
    if (!this.shard) {
      const url = `${this.url}${this.keyOf(index)}`;
      const response = await zarrFetch(url, { signal });
      if (response.status === 404) return null;
      if (!response.ok) throw new Error(`OME-Zarr chunk ${url}: HTTP ${response.status}`);
      return new Uint8Array(await response.arrayBuffer());
    }
    const shardAt = index.map((i, axis) => Math.floor((i * this.chunks[axis]) / this.storedChunks[axis]));
    const url = `${this.url}${this.keyOf(shardAt)}`;
    const entries = await this.shardIndex(url, signal);
    if (!entries) return null;
    let inner = 0;
    index.forEach((i, axis) => {
      const per = Math.ceil(this.storedChunks[axis] / this.chunks[axis]);
      inner = inner * per + (i - shardAt[axis] * per);
    });
    const offset = entries[inner * 2];
    const length = entries[inner * 2 + 1];
    if (offset < 0) return null;
    return fetchRange(this.source, url, offset, length, signal);
  }

  // The chunk's values of one channel as a (z, y, x) block of chunkDims,
  // x fastest; null where the chunk is missing (all fill_value).
  async chunk(channel, coords, signal, frame = 0) {
    const index = this.chunkIndex(channel, frame, coords);
    const key = `${this.url}${this.keyOf(index)}${this.shard ? "#chunk" : ""}`;
    const cacheKey = `${key}|${channel}|${frame}`;
    const cached = this.source.cache.get(cacheKey);
    if (cached !== undefined) return cached;
    let bytes = await this.chunkBytes(index, signal);
    let values = null;
    if (bytes) {
      for (const decode of this.decoders) bytes = await decode(bytes);
      values = valuesOf(bytes, this.type);
      // A chunk spanning several time points or channels (axes before z,
      // y and x): the part of this one.
      const { axes } = this.source;
      const per = this.chunkDims[0] * this.chunkDims[1] * this.chunkDims[2];
      const ct = axes.t >= 0 ? this.chunks[axes.t] : 1;
      const cc = axes.c >= 0 ? this.chunks[axes.c] : 1;
      if (ct > 1 || cc > 1) {
        const at = ((frame % ct) * cc + (channel % cc)) * per;
        values = values.subarray(at, at + per);
      }
    }
    this.source.cache.set(cacheKey, values, values?.byteLength || 64);
    return values;
  }

  // The 8-bit voxels of channel between voxel from (inclusive) and to
  // (exclusive), [x, y, z], into target (x fastest), mapped by toByte.
  async readRegion(channel, from, to, target, toByte, { signal, onChunk, frame = 0 } = {}) {
    const size = [0, 1, 2].map((i) => to[i] - from[i]);
    const first = [0, 1, 2].map((i) => Math.floor(from[i] / this.chunkDims[i]));
    const last = [0, 1, 2].map((i) => Math.floor((to[i] - 1) / this.chunkDims[i]));
    const jobs = [];
    for (let cz = first[2]; cz <= last[2]; cz += 1) {
      for (let cy = first[1]; cy <= last[1]; cy += 1) {
        for (let cx = first[0]; cx <= last[0]; cx += 1) jobs.push([cx, cy, cz]);
      }
    }
    const [wx, wy] = this.chunkDims;
    const fillByte = toByte(this.fill);
    const copy = (coords, values) => {
      const origin = [0, 1, 2].map((i) => coords[i] * this.chunkDims[i]);
      const lo = [0, 1, 2].map((i) => Math.max(from[i], origin[i]));
      const hi = [0, 1, 2].map((i) => Math.min(to[i], origin[i] + this.chunkDims[i]));
      for (let z = lo[2]; z < hi[2]; z += 1) {
        for (let y = lo[1]; y < hi[1]; y += 1) {
          let out = ((z - from[2]) * size[1] + (y - from[1])) * size[0] + (lo[0] - from[0]);
          if (!values) {
            target.fill(fillByte, out, out + hi[0] - lo[0]);
            continue;
          }
          let at = ((z - origin[2]) * wy + (y - origin[1])) * wx + (lo[0] - origin[0]);
          for (let x = lo[0]; x < hi[0]; x += 1) target[out++] = toByte(values[at++]);
        }
      }
    };
    let next = 0;
    const worker = async () => {
      while (next < jobs.length) {
        const coords = jobs[next++];
        if (signal?.aborted) return;
        copy(coords, await this.chunk(channel, coords, signal, frame));
        onChunk?.();
      }
    };
    await Promise.all(Array.from({ length: DETAIL_REQUESTS }, worker));
    if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
    return jobs.length;
  }
}

// Last-used chunks up to a number of bytes.
class ChunkCache {
  constructor(limit) {
    this.limit = limit;
    this.bytes = 0;
    this.entries = new Map();
  }

  get(key) {
    if (!this.entries.has(key)) return undefined;
    const entry = this.entries.get(key);
    this.entries.delete(key);
    this.entries.set(key, entry);
    return entry.value;
  }

  delete(key) {
    const entry = this.entries.get(key);
    if (!entry) return;
    this.entries.delete(key);
    this.bytes -= entry.bytes;
  }

  set(key, value, bytes) {
    this.delete(key);
    this.entries.set(key, { value, bytes });
    this.bytes += bytes;
    for (const [oldKey, entry] of this.entries) {
      if (this.bytes <= this.limit) break;
      this.entries.delete(oldKey);
      this.bytes -= entry.bytes;
    }
  }
}

// An OME-Zarr group: its levels, finest first, and its channels.
export class OmeZarrSource {
  // Copied into userData and written out with it: the address alone.
  toJSON() {
    return { root: this.root, levels: this.levels?.length ?? 0 };
  }

  static async open(url) {
    const root = zarrRoot(url);
    // Zarr 2 (NGFF 0.4 and earlier): .zattrs, each level's .zarray; Zarr 3
    // (NGFF 0.5): zarr.json, the attributes under "ome".
    let version = 2;
    const attrs = await fetchJson(`${root}.zattrs`, "OME-Zarr .zattrs").catch(async (error) => {
      const group = await fetchJson(`${root}zarr.json`, "OME-Zarr zarr.json").catch(() => null);
      if (!group) throw error;
      if (group.zarr_format !== 3) throw new Error(`OME-Zarr: Zarr version ${group.zarr_format} is not read`);
      if (group.node_type === "array") throw new Error("OME-Zarr: an array, not an image group - open the group above it");
      version = 3;
      const own = group.attributes || {};
      return { ...own, ...(own.ome || {}) };
    });
    const multiscale = attrs.multiscales?.[0];
    if (!multiscale?.datasets?.length) throw new Error("OME-Zarr: no \"multiscales\" in its attributes - not an image");
    const source = new OmeZarrSource(root, attrs, multiscale);
    source.version = version;
    const metaFile = version === 3 ? "zarr.json" : ".zarray";
    const metas = await Promise.all(multiscale.datasets.map((dataset) => fetchJson(joinUrl(root, `${dataset.path}/${metaFile}`), `OME-Zarr level ${dataset.path}`)));
    source.levels = multiscale.datasets.map((dataset, index) => (
      new ZarrLevel(source, index, `${dataset.path}/`, metas[index], source.scaleOf(dataset, metas[index].shape.length))
    ));
    // Finest first (NGFF lists them so; sorted in case a file does not).
    source.levels.sort((a, b) => a.voxelSize[0] - b.voxelSize[0]);
    source.channelCount = source.axes.c >= 0 ? source.levels[0].shape[source.axes.c] : 1;
    source.frames = source.axes.t >= 0 ? source.levels[0].shape[source.axes.t] : 1;
    return source;
  }

  constructor(root, attrs, multiscale) {
    this.root = root;
    this.attrs = attrs;
    this.multiscale = multiscale;
    this.cache = new ChunkCache(CACHE_BYTES);
    // NGFF 0.1-0.3 have no axes: t, c, z, y, x.
    const axes = (multiscale.axes || ["t", "c", "z", "y", "x"]).map((axis) => (typeof axis === "string" ? { name: axis } : axis));
    const find = (name) => axes.findIndex((axis) => axis.name?.toLowerCase() === name);
    this.axes = { t: find("t"), c: find("c"), z: find("z"), y: find("y"), x: find("x") };
    if (this.axes.x < 0 || this.axes.y < 0) throw new Error("OME-Zarr: no x and y axes");
    this.unitScale = axes.map((axis) => UNIT_MICRONS[String(axis.unit || "").toLowerCase()] ?? null);
    // µm when every spatial axis has a known unit, else voxels.
    const spatial = [this.axes.x, this.axes.y, this.axes.z].filter((axis) => axis >= 0);
    this.unit = spatial.every((axis) => this.unitScale[axis]) ? "µm" : "px";
    if (this.unit === "px") this.unitScale = axes.map(() => 1);
  }

  scaleOf(dataset, rank) {
    let scale = new Array(rank).fill(1);
    const transforms = [...(this.multiscale.coordinateTransformations || []), ...(dataset.coordinateTransformations || [])];
    for (const transform of transforms) {
      if (transform.type === "scale" && Array.isArray(transform.scale)) scale = scale.map((value, i) => value * (Number(transform.scale[i]) || 1));
    }
    return scale;
  }

  // The level drawn whole: the finest with no axis over most voxels
  // (BASE_MAX_AXIS unless given).
  baseLevel(most = BASE_MAX_AXIS) {
    const limit = Number.isFinite(most) && most >= 16 ? most : BASE_MAX_AXIS;
    return this.levels.find((level) => Math.max(...level.dims) <= limit) || this.levels[this.levels.length - 1];
  }
}

// The 0.1 and 99.95 percentiles of values.
function percentiles(values) {
  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i < values.length; i += 1) {
    const value = values[i];
    if (Number.isFinite(value)) {
      if (value < min) min = value;
      if (value > max) max = value;
    }
  }
  if (!(max > min)) return [Number.isFinite(min) ? min : 0, Number.isFinite(min) ? min + 1 : 1];
  const bins = new Float64Array(4096);
  const scale = (bins.length - 1) / (max - min);
  let count = 0;
  for (let i = 0; i < values.length; i += 1) {
    const value = values[i];
    if (Number.isFinite(value)) {
      bins[Math.round((value - min) * scale)] += 1;
      count += 1;
    }
  }
  const at = (fraction) => {
    const target = fraction * (count - 1);
    let seen = 0;
    for (let i = 0; i < bins.length; i += 1) {
      seen += bins[i];
      if (seen > target) return min + i / scale;
    }
    return max;
  };
  const low = at(0.001);
  const high = at(0.9995);
  return [low, high > low ? high : low + 1];
}

function otsu(bytes) {
  const histogram = new Float64Array(256);
  for (let i = 0; i < bytes.length; i += 1) histogram[bytes[i]] += 1;
  let total = 0;
  let sum = 0;
  for (let i = 0; i < 256; i += 1) {
    total += histogram[i];
    sum += i * histogram[i];
  }
  let weight = 0;
  let mean = 0;
  let best = 0;
  let threshold = 0;
  for (let i = 0; i < 256; i += 1) {
    weight += histogram[i];
    mean += i * histogram[i];
    const foreground = total - weight;
    if (!weight || !foreground) continue;
    const between = (sum * weight - mean * total) ** 2 / (weight * foreground);
    if (between > best) {
      best = between;
      threshold = i;
    }
  }
  return Math.round((threshold / 255) * 10000) / 10000;
}

const byteMapper = (low, high) => {
  const scale = 255 / (high - low);
  return (value) => {
    const v = (value - low) * scale;
    return v > 0 ? (v < 255 ? Math.round(v) : 255) : 0;
  };
};
const identity = (value) => value;

// An OME-Zarr opened by its address, as volume.js' readers: a manifest of
// one stack (the base level drawn whole), loadSeries() its voxels; the
// stack's "multiscale" is the group itself, for the detail.
export async function openOmeZarr(url, fileName = "image.ome.zarr", { baseMaxAxis } = {}) {
  const source = await OmeZarrSource.open(url);
  const base = source.baseLevel(baseMaxAxis);
  const omero = source.attrs.omero?.channels || [];
  const own = source.attrs.explora4d?.channels || [];
  const palette = ["#00ff00", "#ff00ff", "#00ffff", "#ffff00", "#ff0000", "#0000ff"];
  const channels = Array.from({ length: Math.min(source.channelCount, 4) }, (_unused, c) => {
    const color = omero[c]?.color ? `#${String(omero[c].color).replace(/^#/, "").padStart(6, "0").slice(-6).toLowerCase()}` : null;
    return {
      name: omero[c]?.label || `Channel ${c + 1}`,
      color: color || (source.channelCount === 1 ? "#ffffff" : palette[c % palette.length]),
      bits: base.type.size * 8,
    };
  });
  const manifest = {
    format: "dfg-volume",
    version: 1,
    source: fileName,
    series: [{
      id: "ome-zarr",
      name: source.multiscale.name || source.attrs.omero?.name || fileName,
      path: "/",
      dims: base.dims,
      sourceDims: source.levels[0].dims,
      voxelSize: base.voxelSize,
      unit: source.unit,
      frames: source.axes.t >= 0 ? source.levels[0].shape[source.axes.t] : 1,
      channels,
      multiscale: { source, levels: source.levels.length, dims: source.levels[0].dims },
    }],
    skipped: [],
  };
  // Each channel's map to bytes: its window in the file, else (not 8-bit)
  // its percentiles in the base.
  const mappers = [];
  const reader = {
    manifest,
    source,
    mappers,
    // The time points (frames) of the stack, the first shown at first.
    frames: source.frames,
    frame: 0,
    async loadSeries(_index, { onProgress, frame = 0 } = {}) {
      const [nx, ny, nz] = base.dims;
      const voxels = nx * ny * nz;
      const out = new Uint8Array(voxels * channels.length);
      let done = 0;
      const total = channels.length * Math.ceil(nx / base.chunkDims[0]) * Math.ceil(ny / base.chunkDims[1]) * Math.ceil(nz / base.chunkDims[2]);
      for (let c = 0; c < channels.length; c += 1) {
        const window = omero[c]?.window;
        const ownRange = base.type.key === "u1" && own[c]?.range;
        // The map of the first time point read serves the others: a time
        // series keeps one scale.
        let toByte = mappers[c];
        if (toByte) {
          // Kept.
        } else if (base.type.key === "u1" && (ownRange || !window || (window.start <= 0 && window.end >= 255))) {
          toByte = identity;
        } else if (window && Number(window.end) > Number(window.start)) {
          toByte = byteMapper(Number(window.start), Number(window.end));
        } else {
          // Raw values first, then their percentiles.
          const raw = new Float32Array(voxels);
          await base.readRegion(c, [0, 0, 0], base.dims, raw, identity, { frame, onChunk: () => onProgress?.({ loaded: ++done, total: total * 2 }) });
          const [low, high] = percentiles(raw);
          toByte = byteMapper(low, high);
          channels[c].range = [low, high];
        }
        mappers[c] = toByte;
        const target = out.subarray(c * voxels, (c + 1) * voxels);
        await base.readRegion(c, [0, 0, 0], base.dims, target, toByte, { frame, onChunk: () => onProgress?.({ loaded: ++done, total }) });
        if (channels[c].threshold === undefined) channels[c].threshold = Number(own[c]?.threshold) || otsu(target);
      }
      reader.frame = frame;
      return out;
    },
  };
  return reader;
}

const ndc = new THREE.Vector3();
const nearPoint = new THREE.Vector3();
const farPoint = new THREE.Vector3();
const inverse = new THREE.Matrix4();

// The stretch [t0, t1] of the segment origin + t * direction (t in 0..1)
// inside the box [-0.5, 0.5]³ and on the kept side of the planes, or null.
function segmentInBox(origin, direction, planes) {
  let t0 = 0;
  let t1 = 1;
  for (const axis of ["x", "y", "z"]) {
    const o = origin[axis];
    const d = direction[axis];
    if (Math.abs(d) < 1e-12) {
      if (o < -0.5 || o > 0.5) return null;
      continue;
    }
    let a = (-0.5 - o) / d;
    let b = (0.5 - o) / d;
    if (a > b) [a, b] = [b, a];
    t0 = Math.max(t0, a);
    t1 = Math.min(t1, b);
  }
  for (const plane of planes) {
    const start = plane.x * origin.x + plane.y * origin.y + plane.z * origin.z + plane.w;
    const rate = plane.x * direction.x + plane.y * direction.y + plane.z * direction.z;
    if (Math.abs(rate) < 1e-12) {
      if (start < 0) return null;
    } else if (rate > 0) {
      t0 = Math.max(t0, -start / rate);
    } else {
      t1 = Math.min(t1, -start / rate);
    }
  }
  return t0 < t1 ? [t0, t1] : null;
}

// The part of the box in view, in its texture coordinates (0..1 along x,
// y, z): { min, max, focus, pixel } or null when none of it is. focus: the
// point the view turns around (the orbit target, world); each ray is kept
// within a depth window around it as deep as the view is wide there - a ray
// crosses the whole box, and what lies far behind the focus stays the
// overview's. With it, the result's focus is that point (texture
// coordinates) and pixel the size of a screen pixel there along each axis
// of the box (pixels: the screen's height in pixels).
export function visibleRegion(mesh, camera, planes = [], focus = null, pixels = 0) {
  inverse.copy(mesh.matrixWorld).invert();
  const min = new THREE.Vector3(Infinity, Infinity, Infinity);
  const max = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
  const direction = new THREE.Vector3();
  const point = new THREE.Vector3();
  const worldNear = new THREE.Vector3();
  const worldFar = new THREE.Vector3();
  const forward = camera.getWorldDirection(new THREE.Vector3());
  const eye = camera.getWorldPosition(new THREE.Vector3());
  let window = null;
  let focusAt = null;
  let pixel = null;
  if (focus) {
    // The view's width and height at the focus's depth.
    const z = focus.clone().project(camera).z;
    const left = new THREE.Vector3(-1, 0, z).unproject(camera);
    const right = new THREE.Vector3(1, 0, z).unproject(camera);
    const bottom = new THREE.Vector3(0, -1, z).unproject(camera);
    const top = new THREE.Vector3(0, 1, z).unproject(camera);
    const half = Math.max(left.distanceTo(right), bottom.distanceTo(top)) / 2;
    const depth = focus.clone().sub(eye).dot(forward);
    window = [depth - half, depth + half];
    focusAt = focus.clone().applyMatrix4(inverse).addScalar(0.5);
    if (pixels > 0) {
      const world = bottom.distanceTo(top) / pixels;
      const scale = new THREE.Vector3().setFromMatrixScale(mesh.matrixWorld);
      pixel = [world / scale.x, world / scale.y, world / scale.z];
    }
  }
  let any = false;
  for (let i = 0; i < RAY_GRID; i += 1) {
    for (let j = 0; j < RAY_GRID; j += 1) {
      const u = (i / (RAY_GRID - 1)) * 2 - 1;
      const v = (j / (RAY_GRID - 1)) * 2 - 1;
      worldNear.copy(ndc.set(u, v, -1)).unproject(camera);
      worldFar.copy(ndc.set(u, v, 1)).unproject(camera);
      nearPoint.copy(worldNear).applyMatrix4(inverse);
      farPoint.copy(worldFar).applyMatrix4(inverse);
      direction.subVectors(farPoint, nearPoint);
      const hit = segmentInBox(nearPoint, direction, planes);
      if (!hit) continue;
      if (window) {
        // Depth along the view is linear in t.
        const d0 = worldNear.clone().sub(eye).dot(forward);
        const d1 = worldFar.clone().sub(eye).dot(forward);
        if (Math.abs(d1 - d0) > 1e-9) {
          let a = (window[0] - d0) / (d1 - d0);
          let b = (window[1] - d0) / (d1 - d0);
          if (a > b) [a, b] = [b, a];
          hit[0] = Math.max(hit[0], a);
          hit[1] = Math.min(hit[1], b);
          if (hit[0] >= hit[1]) continue;
        }
      }
      any = true;
      for (const t of hit) {
        point.copy(direction).multiplyScalar(t).add(nearPoint);
        min.min(point);
        max.max(point);
      }
    }
  }
  if (!any) return null;
  const half = new THREE.Vector3(0.5, 0.5, 0.5);
  return {
    min: min.add(half).clampScalar(0, 1),
    max: max.add(half).clampScalar(0, 1),
    focus: focusAt,
    pixel,
  };
}

// The bricks to read for a region of the box (texture coordinates), finest
// first; none when the base is as fine. A level that holds the whole region
// within the limits makes one brick; past it, each finer level adds a brick
// of the middle of the region (round the focus, when inside it) - half as
// wide as the one before at twice the detail, so what is near the point
// looked at is sharp and what is around it less so. No level finer than a
// screen pixel there (region.pixel) is read, and none at all when the base's
// voxels are nearly as small. extent: the box's size in µm (or voxels), [x, y, z];
// baseVoxel: the base's voxel size; bricks: how many at most.
export function chooseBricks(levels, region, extent, baseVoxel, channels, bricks = 1) {
  const axes = ["x", "y", "z"];
  const inside = region.focus && axes.every((axis) => region.focus[axis] >= region.min[axis] && region.focus[axis] <= region.max[axis]);
  const center = axes.map((axis) => (inside ? region.focus[axis] : (region.min[axis] + region.max[axis]) / 2));
  const pixel = region.pixel && [0, 1, 2].map((i) => region.pixel[i] * extent[i]);
  const perAxis = Math.min(DETAIL_MAX_AXIS, Math.floor(Math.cbrt(DETAIL_BUDGET / channels)));
  // The voxels of the region at a level, whole chunks; cropped around the
  // centre to the limits.
  const regionAt = (level, crop, unlimited = false) => {
    const from = [];
    const to = [];
    for (let i = 0; i < 3; i += 1) {
      const axis = axes[i];
      const voxels = level.dims[i];
      const chunk = level.chunkDims[i];
      let lo = Math.floor((region.min[axis] * extent[i]) / level.voxelSize[i]);
      let hi = Math.ceil((region.max[axis] * extent[i]) / level.voxelSize[i]);
      if (crop) {
        const most = Math.max(chunk, Math.floor(perAxis / chunk) * chunk) - chunk;
        const middle = (center[i] * extent[i]) / level.voxelSize[i];
        if (hi - lo > most) {
          lo = Math.round(middle - most / 2);
          hi = lo + most;
        }
      }
      from.push(Math.max(0, Math.min(voxels - 1, Math.floor(lo / chunk) * chunk)));
      to.push(Math.max(from[i] + 1, Math.min(voxels, Math.ceil(hi / chunk) * chunk)));
    }
    const size = [0, 1, 2].map((i) => to[i] - from[i]);
    const fits = size.every((n) => n <= DETAIL_MAX_AXIS) && size[0] * size[1] * size[2] * channels <= DETAIL_BUDGET;
    return fits || unlimited ? { level, from, to, size } : null;
  };
  // Levels finer than the base: no coarser along any axis (a pyramid halves
  // z too, where the base may have kept it whole), finer along one.
  const coarsestVoxel = (voxel) => Math.max(...voxel);
  // The base as good as the screen there (its voxels at most half again a
  // pixel): nothing read.
  if (pixel && coarsestVoxel(baseVoxel) <= 1.5 * Math.min(...pixel)) return [];
  let finer = levels.filter((level) => (
    [0, 1, 2].every((i) => level.voxelSize[i] <= baseVoxel[i] * 1.01)
    && [0, 1, 2].some((i) => level.voxelSize[i] <= baseVoxel[i] * FINER)
  ));
  // As fine as a pixel at the focus, no finer: the coarsest level whose
  // voxels are no larger (the finest, when none is).
  if (pixel) {
    const enough = finer.findLastIndex((level) => coarsestVoxel(level.voxelSize) <= Math.min(...pixel));
    if (enough > 0) finer = finer.slice(enough);
  }
  let chosen = [];
  for (let k = finer.length - 1; k >= 0; k -= 1) {
    const whole = regionAt(finer[k], false);
    if (whole) {
      chosen = [whole];
      continue;
    }
    const middle = regionAt(finer[k], true);
    if (!chosen.length && !region.pixel) {
      // Without a pixel's size, a far view keeps the overview rather than a
      // sharp patch in its middle: a patch is at least half of the region.
      const all = regionAt(finer[k], false, true);
      if (![0, 1, 2].every((i) => middle.size[i] * 2 >= all.size[i])) continue;
    }
    chosen.push(middle);
    if (chosen.length === bricks) break;
  }
  return chosen.reverse();
}

// One texture of a brick's channels: r, g, b, a.
function brickTexture(data, [x, y, z]) {
  const count = data.length;
  const width = count === 1 ? 1 : count === 2 ? 2 : 4;
  let bytes = data[0];
  if (count > 1) {
    const voxels = x * y * z;
    bytes = new Uint8Array(voxels * width);
    for (let c = 0; c < count; c += 1) {
      const channel = data[c];
      for (let i = 0; i < voxels; i += 1) bytes[i * width + c] = channel[i];
    }
  }
  const texture = new THREE.Data3DTexture(bytes, x, y, z);
  texture.format = width === 1 ? THREE.RedFormat : width === 2 ? THREE.RGFormat : THREE.RGBAFormat;
  texture.type = THREE.UnsignedByteType;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.wrapS = texture.wrapT = texture.wrapR = THREE.ClampToEdgeWrapping;
  texture.unpackAlignment = 1;
  texture.needsUpdate = true;
  return texture;
}

const holds = (outer, inner) => outer.level === inner.level && [0, 1, 2].every((i) => outer.from[i] <= inner.from[i] && outer.to[i] >= inner.to[i]);
const same = (a, b) => a.level === b.level && [0, 1, 2].every((i) => a.from[i] === b.from[i] && a.to[i] === b.to[i]);

// The detail of one volume mesh: follows the camera and the section planes,
// reads the part in view and hands its bricks to the material.
export class VolumeDetail {
  // mappers: each channel's map to bytes (identity for the worker's own);
  // bricks: how many the material takes; frame: the time point shown.
  constructor(mesh, source, { extent, baseVoxel, channels, mappers = [], bricks = 1, frame = 0, isMainCamera = () => true, focus = null, onChange = null }) {
    Object.assign(this, { mesh, source, extent, baseVoxel, channels, mappers, bricks, frame, isMainCamera, focus, onChange });
    this.state = { levels: source.levels.length, level: null, region: null, dims: null, chunks: 0, loading: false, failed: null, updates: 0, bricks: [] };
    this.lastView = "";
    this.timer = null;
    this.abort = null;
    // Shown: { level, from, to, size, texture, chunks, frame }, finest first.
    this.current = [];
    this.pending = null;
  }

  // From the mesh's onBeforeRender.
  onRender(camera, renderer) {
    if (!this.isMainCamera(camera)) return;
    const uniforms = this.mesh.material.uniforms;
    const clip = uniforms.uClip.value.slice(0, uniforms.uClipCount.value).map((plane) => plane.toArray().map((v) => v.toFixed(4)).join(","));
    const focus = this.focus?.();
    this.pixels = renderer?.domElement?.height || 0;
    const view = `${focus ? focus.toArray().map((v) => v.toFixed(4)).join(",") : ""}|${camera.matrixWorld.elements.map((v) => v.toFixed(4)).join(",")}|${camera.projectionMatrix.elements.map((v) => v.toFixed(4)).join(",")}|${clip.join(";")}|${this.mesh.matrixWorld.elements.join(",")}|${this.pixels}`;
    if (view === this.lastView) return;
    this.lastView = view;
    this.camera = camera;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.update(), SETTLE_MS);
  }

  // Another time point: the bricks in view read again for it.
  setFrame(frame) {
    if (frame === this.frame) return;
    this.frame = frame;
    this.update();
  }

  async update() {
    const uniforms = this.mesh.material.uniforms;
    const planes = uniforms.uClip.value.slice(0, uniforms.uClipCount.value);
    const region = this.camera ? visibleRegion(this.mesh, this.camera, planes, this.focus?.() || null, this.pixels) : null;
    const choice = region ? chooseBricks(this.source.levels, region, this.extent, this.baseVoxel, this.channels, this.bricks) : [];
    const frame = this.frame;
    if (!choice.length) {
      this.abort?.abort();
      this.show([]);
      return;
    }
    const shown = this.current.filter((brick) => brick.frame === frame);
    // Already read: each brick held by one shown, of the same level.
    if (shown.length === this.current.length && choice.every((wanted) => shown.some((brick) => holds(brick, wanted)))) return;
    if (this.pending && this.pending.frame === frame && this.pending.choice.length === choice.length && choice.every((wanted, i) => same(this.pending.choice[i], wanted))) return;
    this.abort?.abort();
    const abort = new AbortController();
    this.abort = abort;
    this.pending = { choice, frame };
    this.state.loading = true;
    this.onChange?.(this.state);
    try {
      // Coarsest first, each shown when read (with those of the last view
      // still held: right where they are), the part in view sharpening from
      // around its edges to its middle.
      const ready = choice.map((wanted) => shown.find((brick) => holds(brick, wanted)) || null);
      for (let b = choice.length - 1; b >= 0; b -= 1) {
        if (ready[b]) continue;
        const wanted = choice[b];
        const [sx, sy, sz] = wanted.size;
        let chunks = 0;
        const data = [];
        for (let c = 0; c < this.channels; c += 1) {
          const target = new Uint8Array(sx * sy * sz);
          chunks += await wanted.level.readRegion(c, wanted.from, wanted.to, target, this.mappers[c] || identity, { signal: abort.signal, frame });
          data.push(target);
        }
        if (abort.signal.aborted) return;
        ready[b] = { ...wanted, texture: brickTexture(data, wanted.size), chunks, frame };
        if (b > 0) {
          const now = ready.filter(Boolean);
          const old = shown.filter((brick) => !now.includes(brick));
          this.show([...now, ...old].slice(0, this.bricks).sort((x, y) => x.level.index - y.level.index));
        }
      }
      this.show(ready);
    } catch (error) {
      if (error?.name === "AbortError") return;
      this.state.failed = error.message || String(error);
      console.warn("Volume detail:", error);
    } finally {
      if (this.abort === abort) {
        this.abort = null;
        this.pending = null;
        this.state.loading = false;
        this.onChange?.(this.state);
      }
    }
  }

  // Hands the bricks (finest first; none: []) to the material.
  show(bricks) {
    const uniforms = this.mesh.material.uniforms;
    for (const brick of this.current) {
      if (!bricks.includes(brick)) brick.texture.dispose();
    }
    this.current = bricks;
    uniforms.uHasDetail.value = bricks.length;
    if (!bricks.length) {
      Object.assign(this.state, { level: null, region: null, dims: null, bricks: [] });
      this.onChange?.(this.state);
      return;
    }
    const boxes = bricks.map((brick, b) => {
      const { level, from, to } = brick;
      const min = [0, 1, 2].map((i) => (from[i] * level.voxelSize[i]) / this.extent[i]);
      const max = [0, 1, 2].map((i) => (to[i] * level.voxelSize[i]) / this.extent[i]);
      uniforms[`uDetail${b}`].value = brick.texture;
      uniforms.uDetailMin.value[b].fromArray(min);
      uniforms.uDetailMax.value[b].fromArray(max);
      uniforms.uDetailDims.value[b].fromArray(brick.size);
      return { level: level.index, region: { min, max }, dims: brick.size, voxelSize: level.voxelSize, chunks: brick.chunks };
    });
    this.state.updates += 1;
    const [finest] = boxes;
    Object.assign(this.state, {
      level: finest.level,
      region: finest.region,
      dims: finest.dims,
      voxelSize: finest.voxelSize,
      chunks: finest.chunks,
      bricks: boxes,
      frame: this.frame,
      failed: null,
    });
    this.onChange?.(this.state);
  }

  dispose() {
    clearTimeout(this.timer);
    this.abort?.abort();
    this.current.forEach((brick) => brick.texture.dispose());
    this.current = [];
  }
}
