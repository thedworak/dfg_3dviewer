import './main-ezAzXAhn.js';
import { a1 as Matrix4, V as Vector3, dW as Data3DTexture, aw as RedFormat, aP as UnsignedByteType, j as LinearFilter, al as ClampToEdgeWrapping } from './three-DFOZOE3B.js';
import './feature-icons-BeHEt9Gy.js';
import './model-extension-DiDzwKTl.js';
import './intro-scene-pjir86Ue.js';
import './room-acoustics-Bwk-VQOn.js';
import './_commonjsHelpers-1n8l_yFW.js';
import './slice-stack-HPsHxT3J.js';
import './image-slices-reader-DOIF19sD.js';
import './volume-voxels-CI6ldnye.js';

// OME-Zarr volumes: a pyramid of a large stack, of which only the part in
// view is read, at the detail the zoom needs (volume.js draws it).
//
// Two ways in:
//   - the worker's conversion (worker/ome_zarr.py): the .dfgvol's overview,
//     at most 512 voxels along an axis, is drawn first, and a stack it
//     reduced names its full-resolution pyramid ("multiscale");
//   - an OME-Zarr opened by its address (…/scan.ome.zarr, or its .zattrs):
//     openOmeZarr() reads its metadata and its coarsest level small enough
//     to draw whole, and serves it as volume.js' readers do.
//
// The format read: OME-NGFF 0.4 and earlier - Zarr version 2, a group with
// "multiscales" (axes t, c, z, y, x, those present; a scale per level) and,
// when there, "omero" (channel names, colours, windows). Chunks raw, zlib or
// gzip ("deflate" / "gzip" streams of the browser); uint8, uint16, int8,
// int16, uint32, int32, float32 and float64, either byte order. Other
// compressors (Blosc, Zstandard) and Zarr 3 are refused with a message.
//
// Detail (VolumeDetail): a moment after the camera or a section plane last
// moved, rays across the screen are cast through the box, cut by the
// section planes and kept near the point the view turns around (as deep as
// the view is wide there); the box around their stretches inside the volume
// is the part in view. The finest level whose voxels of that part fit
// DETAIL_MAX_AXIS along each axis and DETAIL_BUDGET in all is read, chunk by
// chunk (DETAIL_REQUESTS at a time, the last chunks kept in a cache), into a
// second texture per channel that the ray marcher samples inside that box.
// None while the overview is as fine. Values that are not 8-bit are mapped
// with each channel's window: the file's own ("omero"), else the 0.1 and
// 99.95 percentiles of the level drawn whole.


// Largest base (the level drawn whole), as the worker's overview.
const BASE_MAX_AXIS = 512;
const DETAIL_MAX_AXIS = 448;
// Voxels of the detail, all channels.
const DETAIL_BUDGET = 72 * 1024 * 1024;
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
function zarrRoot(url) {
  const clean = String(url).split(/[?#]/)[0];
  const root = clean.replace(/\/\.(zattrs|zgroup|zarray)$/i, "").replace(/\/+$/, "");
  return `${root}/`;
}

// Readers of addresses not on a server (an OME-Zarr in a .one4d): by
// their prefix, each answering a fetch with a Response (or null: fetched).
const fetchers = new Map();
function setZarrFetch(prefix, fetcher) {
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

async function inflate(bytes, format) {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream(format));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

const TYPED = {
  u1: Uint8Array, i1: Int8Array, u2: Uint16Array, i2: Int16Array, u4: Uint32Array, i4: Int32Array, f4: Float32Array, f8: Float64Array,
};

// "<u2" -> { Array: Uint16Array, size: 2, little: true }.
function dtypeOf(dtype) {
  const match = /^([<>|])([uif])(\d)$/.exec(String(dtype));
  const Array = match && TYPED[`${match[2]}${match[3]}`];
  if (!Array) throw new Error(`OME-Zarr: data type ${dtype} is not supported`);
  return { Array, size: Number(match[3]), little: match[1] !== ">", key: `${match[2]}${match[3]}` };
}

function decoderOf(compressor) {
  if (!compressor) return null;
  if (compressor.id === "zlib") return "deflate";
  if (compressor.id === "gzip") return "gzip";
  throw new Error(`OME-Zarr: chunks compressed with ${compressor.id} cannot be read in the browser (zlib, gzip or none)`);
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

// One level of the pyramid (an array of the group).
class ZarrLevel {
  constructor(source, index, path, meta, scale) {
    if (meta.zarr_format !== 2) throw new Error("OME-Zarr: only Zarr version 2 is read");
    if (meta.order && meta.order !== "C") throw new Error("OME-Zarr: only C-ordered chunks are read");
    if (meta.filters?.length) throw new Error("OME-Zarr: chunk filters are not supported");
    this.source = source;
    this.index = index;
    this.url = joinUrl(source.root, path);
    this.shape = meta.shape;
    this.chunks = meta.chunks;
    this.type = dtypeOf(meta.dtype);
    this.decoder = decoderOf(meta.compressor);
    this.separator = meta.dimension_separator || ".";
    this.fill = Number(meta.fill_value) || 0;
    const { axes } = source;
    // x, y, z extent in voxels and the size of one, in µm (or voxels).
    this.dims = [axes.x, axes.y, axes.z].map((axis) => (axis >= 0 ? this.shape[axis] : 1));
    this.chunkDims = [axes.x, axes.y, axes.z].map((axis) => (axis >= 0 ? this.chunks[axis] : 1));
    this.voxelSize = [axes.x, axes.y, axes.z].map((axis) => (axis >= 0 ? scale[axis] * source.unitScale[axis] : 1));
  }

  chunkUrl(channel, [cx, cy, cz]) {
    const { axes } = this.source;
    const index = this.shape.map(() => 0);
    if (axes.c >= 0) index[axes.c] = Math.floor(channel / this.chunks[axes.c]);
    if (axes.x >= 0) index[axes.x] = cx;
    if (axes.y >= 0) index[axes.y] = cy;
    if (axes.z >= 0) index[axes.z] = cz;
    return `${this.url}${index.join(this.separator)}`;
  }

  // The chunk's values of one channel as a (z, y, x) block of chunkDims,
  // x fastest; null where the chunk is missing (all fill_value).
  async chunk(channel, coords, signal) {
    const url = this.chunkUrl(channel, coords);
    const cached = this.source.cache.get(url);
    if (cached !== undefined) return cached;
    const response = await zarrFetch(url, { signal });
    let values = null;
    if (response.ok) {
      let bytes = new Uint8Array(await response.arrayBuffer());
      if (this.decoder) bytes = await inflate(bytes, this.decoder);
      values = valuesOf(bytes, this.type);
      const { axes } = this.source;
      // A chunk spanning several channels: the channel's part.
      if (axes.c >= 0 && this.chunks[axes.c] > 1) {
        const per = values.length / this.chunks[axes.c];
        const at = (channel % this.chunks[axes.c]) * per;
        values = values.subarray(at, at + per);
      }
    } else if (response.status !== 404) {
      throw new Error(`OME-Zarr chunk ${url}: HTTP ${response.status}`);
    }
    this.source.cache.set(url, values, values?.byteLength || 64);
    return values;
  }

  // The 8-bit voxels of channel between voxel from (inclusive) and to
  // (exclusive), [x, y, z], into target (x fastest), mapped by toByte.
  async readRegion(channel, from, to, target, toByte, { signal, onChunk } = {}) {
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
        copy(coords, await this.chunk(channel, coords, signal));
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

  set(key, value, bytes) {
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
class OmeZarrSource {
  // Copied into userData and written out with it: the address alone.
  toJSON() {
    return { root: this.root, levels: this.levels?.length ?? 0 };
  }

  static async open(url) {
    const root = zarrRoot(url);
    const attrs = await fetchJson(`${root}.zattrs`, "OME-Zarr .zattrs").catch(async (error) => {
      // Zarr 3 keeps its attributes in zarr.json.
      const v3 = await zarrFetch(`${root}zarr.json`).catch(() => null);
      if (v3?.ok) throw new Error("OME-Zarr: Zarr version 3 (OME-NGFF 0.5) is not read yet - only version 2 (NGFF 0.4)");
      throw error;
    });
    const multiscale = attrs.multiscales?.[0];
    if (!multiscale?.datasets?.length) throw new Error("OME-Zarr: no \"multiscales\" in .zattrs - not an image");
    const source = new OmeZarrSource(root, attrs, multiscale);
    const metas = await Promise.all(multiscale.datasets.map((dataset) => fetchJson(joinUrl(root, `${dataset.path}/.zarray`), `OME-Zarr level ${dataset.path}`)));
    source.levels = multiscale.datasets.map((dataset, index) => (
      new ZarrLevel(source, index, `${dataset.path}/`, metas[index], source.scaleOf(dataset, metas[index].shape.length))
    ));
    // Finest first (NGFF lists them so; sorted in case a file does not).
    source.levels.sort((a, b) => a.voxelSize[0] - b.voxelSize[0]);
    source.channelCount = source.axes.c >= 0 ? source.levels[0].shape[source.axes.c] : 1;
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

  // The level drawn whole: the finest with no axis over BASE_MAX_AXIS.
  baseLevel() {
    return this.levels.find((level) => Math.max(...level.dims) <= BASE_MAX_AXIS) || this.levels[this.levels.length - 1];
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
async function openOmeZarr(url, fileName = "image.ome.zarr") {
  const source = await OmeZarrSource.open(url);
  const base = source.baseLevel();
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
    async loadSeries(_index, { onProgress } = {}) {
      const [nx, ny, nz] = base.dims;
      const voxels = nx * ny * nz;
      const out = new Uint8Array(voxels * channels.length);
      let done = 0;
      const total = channels.length * Math.ceil(nx / base.chunkDims[0]) * Math.ceil(ny / base.chunkDims[1]) * Math.ceil(nz / base.chunkDims[2]);
      for (let c = 0; c < channels.length; c += 1) {
        const window = omero[c]?.window;
        const ownRange = base.type.key === "u1" && own[c]?.range;
        let toByte;
        if (base.type.key === "u1" && (ownRange || !window || (window.start <= 0 && window.end >= 255))) {
          toByte = identity;
        } else if (window && Number(window.end) > Number(window.start)) {
          toByte = byteMapper(Number(window.start), Number(window.end));
        } else {
          // Raw values first, then their percentiles.
          const raw = new Float32Array(voxels);
          await base.readRegion(c, [0, 0, 0], base.dims, raw, identity, { onChunk: () => onProgress?.({ loaded: ++done, total: total * 2 }) });
          const [low, high] = percentiles(raw);
          toByte = byteMapper(low, high);
          channels[c].range = [low, high];
        }
        mappers[c] = toByte;
        const target = out.subarray(c * voxels, (c + 1) * voxels);
        await base.readRegion(c, [0, 0, 0], base.dims, target, toByte, { onChunk: () => onProgress?.({ loaded: ++done, total }) });
        channels[c].threshold = Number(own[c]?.threshold) || otsu(target);
      }
      return out;
    },
  };
  return reader;
}

const ndc = new Vector3();
const nearPoint = new Vector3();
const farPoint = new Vector3();
const inverse = new Matrix4();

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
// y, z): { min, max } or null when none of it is. focus: the point the view
// turns around (the orbit target, world); each ray is kept within a depth
// window around it as deep as the view is wide there - a ray crosses the
// whole box, and what lies far behind the focus stays the overview's.
function visibleRegion(mesh, camera, planes = [], focus = null) {
  inverse.copy(mesh.matrixWorld).invert();
  const min = new Vector3(Infinity, Infinity, Infinity);
  const max = new Vector3(-Infinity, -Infinity, -Infinity);
  const direction = new Vector3();
  const point = new Vector3();
  const worldNear = new Vector3();
  const worldFar = new Vector3();
  const forward = camera.getWorldDirection(new Vector3());
  const eye = camera.getWorldPosition(new Vector3());
  let window = null;
  if (focus) {
    // The view's width and height at the focus's depth.
    const z = focus.clone().project(camera).z;
    const left = new Vector3(-1, 0, z).unproject(camera);
    const right = new Vector3(1, 0, z).unproject(camera);
    const bottom = new Vector3(0, -1, z).unproject(camera);
    const top = new Vector3(0, 1, z).unproject(camera);
    const half = Math.max(left.distanceTo(right), bottom.distanceTo(top)) / 2;
    const depth = focus.clone().sub(eye).dot(forward);
    window = [depth - half, depth + half];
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
  const half = new Vector3(0.5, 0.5, 0.5);
  return {
    min: min.add(half).clampScalar(0, 1),
    max: max.add(half).clampScalar(0, 1),
  };
}

// The level and voxels to read for a region of the box (texture
// coordinates): the finest level holding all of it within the limits, else
// the middle of it at the coarsest level finer than the base; null when the
// base is as fine. extent: the box's size
// in µm (or voxels), [x, y, z]; baseVoxel: the base's voxel size.
function chooseDetail(levels, region, extent, baseVoxel, channels) {
  const center = [0, 1, 2].map((i) => (region.min[["x", "y", "z"][i]] + region.max[["x", "y", "z"][i]]) / 2);
  // The voxels of the region at a level, whole chunks; cropped around its
  // centre to the limits.
  const regionAt = (level, crop, unlimited = false) => {
    const from = [];
    const to = [];
    const perAxis = Math.min(DETAIL_MAX_AXIS, Math.floor(Math.cbrt(DETAIL_BUDGET / channels)));
    for (let i = 0; i < 3; i += 1) {
      const axis = ["x", "y", "z"][i];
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
  const finer = levels.filter((level) => (
    [0, 1, 2].every((i) => level.voxelSize[i] <= baseVoxel[i] * 1.01)
    && [0, 1, 2].some((i) => level.voxelSize[i] <= baseVoxel[i] * FINER)
  ));
  for (const level of finer) {
    const whole = regionAt(level, false);
    if (whole) return whole;
  }
  // None holds the whole part in view: its middle, at the coarsest of them,
  // when that is at least half of it along each axis (a far view keeps the
  // overview rather than a sharp patch in its middle).
  if (!finer.length) return null;
  const coarsest = finer[finer.length - 1];
  const middle = regionAt(coarsest, true);
  const all = regionAt(coarsest, false, true);
  return middle && [0, 1, 2].every((i) => middle.size[i] * 2 >= all.size[i]) ? middle : null;
}

function detailTexture(data, [x, y, z]) {
  const texture = new Data3DTexture(data, x, y, z);
  texture.format = RedFormat;
  texture.type = UnsignedByteType;
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.wrapS = texture.wrapT = texture.wrapR = ClampToEdgeWrapping;
  texture.unpackAlignment = 1;
  texture.needsUpdate = true;
  return texture;
}

// The detail of one volume mesh: follows the camera and the section planes,
// reads the part in view and hands its textures to the material.
class VolumeDetail {
  // mappers: each channel's map to bytes (identity for the worker's own).
  constructor(mesh, source, { extent, baseVoxel, channels, mappers = [], isMainCamera = () => true, focus = null, onChange = null }) {
    Object.assign(this, { mesh, source, extent, baseVoxel, channels, mappers, isMainCamera, focus, onChange });
    this.state = { levels: source.levels.length, level: null, region: null, dims: null, chunks: 0, loading: false, failed: null, updates: 0 };
    this.lastView = "";
    this.timer = null;
    this.abort = null;
    this.textures = [];
  }

  // From the mesh's onBeforeRender.
  onRender(camera) {
    if (!this.isMainCamera(camera)) return;
    const uniforms = this.mesh.material.uniforms;
    const clip = uniforms.uClip.value.slice(0, uniforms.uClipCount.value).map((plane) => plane.toArray().map((v) => v.toFixed(4)).join(","));
    const focus = this.focus?.();
    const view = `${focus ? focus.toArray().map((v) => v.toFixed(4)).join(",") : ""}|${camera.matrixWorld.elements.map((v) => v.toFixed(4)).join(",")}|${camera.projectionMatrix.elements.map((v) => v.toFixed(4)).join(",")}|${clip.join(";")}|${this.mesh.matrixWorld.elements.join(",")}`;
    if (view === this.lastView) return;
    this.lastView = view;
    this.camera = camera;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.update(), SETTLE_MS);
  }

  async update() {
    const uniforms = this.mesh.material.uniforms;
    const planes = uniforms.uClip.value.slice(0, uniforms.uClipCount.value);
    const region = this.camera ? visibleRegion(this.mesh, this.camera, planes, this.focus?.() || null) : null;
    const choice = region && chooseDetail(this.source.levels, region, this.extent, this.baseVoxel, this.channels);
    const current = this.current;
    if (!choice) {
      this.abort?.abort();
      this.show(null);
      return;
    }
    // Already read: the same level holding the region.
    if (current && current.level === choice.level && [0, 1, 2].every((i) => current.from[i] <= choice.from[i] && current.to[i] >= choice.to[i])) return;
    if (this.pending && this.pending.level === choice.level && [0, 1, 2].every((i) => this.pending.from[i] === choice.from[i] && this.pending.to[i] === choice.to[i])) return;
    this.abort?.abort();
    const abort = new AbortController();
    this.abort = abort;
    this.pending = choice;
    this.state.loading = true;
    this.onChange?.(this.state);
    const [sx, sy, sz] = choice.size;
    try {
      let chunks = 0;
      const data = [];
      for (let c = 0; c < this.channels; c += 1) {
        const target = new Uint8Array(sx * sy * sz);
        chunks += await choice.level.readRegion(c, choice.from, choice.to, target, this.mappers[c] || identity, { signal: abort.signal });
        data.push(target);
      }
      if (abort.signal.aborted) return;
      this.state.chunks = chunks;
      this.show(choice, data);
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

  // Hands the detail to the material (none: choice null).
  show(choice, data) {
    const uniforms = this.mesh.material.uniforms;
    this.textures.forEach((texture) => texture.dispose());
    this.textures = [];
    this.current = choice;
    if (!choice) {
      uniforms.uHasDetail.value = 0;
      Object.assign(this.state, { level: null, region: null, dims: null });
      this.onChange?.(this.state);
      return;
    }
    this.textures = data.map((bytes) => detailTexture(bytes, choice.size));
    this.textures.forEach((texture, c) => {
      uniforms[`uDetail${c}`].value = texture;
    });
    const { level, from, to } = choice;
    const min = [0, 1, 2].map((i) => (from[i] * level.voxelSize[i]) / this.extent[i]);
    const max = [0, 1, 2].map((i) => (to[i] * level.voxelSize[i]) / this.extent[i]);
    uniforms.uDetailMin.value.fromArray(min);
    uniforms.uDetailMax.value.fromArray(max);
    uniforms.uDetailDims.value.fromArray(choice.size);
    uniforms.uHasDetail.value = 1;
    this.state.updates += 1;
    Object.assign(this.state, {
      level: level.index,
      region: { min, max },
      dims: choice.size,
      voxelSize: level.voxelSize,
      failed: null,
    });
    this.onChange?.(this.state);
  }

  dispose() {
    clearTimeout(this.timer);
    this.abort?.abort();
    this.textures.forEach((texture) => texture.dispose());
    this.textures = [];
  }
}

export { BASE_MAX_AXIS, OmeZarrSource, VolumeDetail, chooseDetail, openOmeZarr, setZarrFetch, visibleRegion, zarrRoot };
//# sourceMappingURL=volume-zarr-b3OKfmjk.js.map
