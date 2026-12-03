#!/usr/bin/env node
// A big model cut into 3D Tiles (1.1, GLB tiles), as a folder and as one
// .one4d (docs/one-format.md, "Tiles and Potree clouds"): the viewer reads
// only the tiles the camera needs, at the detail it needs.
//
//   node scripts/one-tile.mjs model.glb -o model.one4d [--dir tiles/]
//     [--triangles 40000]  a tile's triangles, at most (about)
//     [--texture 1024]     a tile's texture, px per material, at most
//                          (the leaves keep the model's own resolution)
//     [--quality 82]       its WebP quality
//     [--gltfpack /path/to/gltfpack]  KTX2 textures (BasisU) and gltfpack's
//                          packing: a fraction of the graphics memory, so
//                          more tiles fit, for a longer run; a gltfpack with
//                          texture compression, as in meshoptimizer's
//                          releases (or GLTFPACK_BIN)
//
// The triangles are split in space, the longest side first, four ways a
// level, until a tile holds `--triangles`. The leaves are the model's own
// triangles; every tile above holds the same place simplified (meshoptimizer)
// to as many, so each level shows about four times the detail of the one
// above. Cut edges are kept as they are, so neighbours of different levels
// meet. Each tile carries its own piece of the textures: the islands its
// triangles use, packed into an atlas, smaller on the levels above. Textures
// that repeat (an island over more than its texture) or are moved
// (KHR_texture_transform) are taken whole, by every tile that uses them: a model mostly of those (a
// building drawn by hand) fills the viewer's memory with copies, which the
// tool warns of - scripts/one-shell.mjs and levels suit it better. Scans
// and photogrammetry, each place with its own piece of the atlas, are what
// this is for.
//
// Not for animated, skinned or instanced models. The textures must be ones
// sharp reads (PNG, JPEG, WebP), so start from the original of a model with
// KTX2. Big models: node --max-old-space-size=16000 scripts/one-tile.mjs ...

import { execFile } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { availableParallelism, tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { promisify } from "node:util";
import { deflateRawSync } from "node:zlib";
import { Document, Logger, NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTTextureWebP } from "@gltf-transform/extensions";
import { copyToDocument, dequantize, meshopt, prune, weld } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";
import { writeOneContainer } from "../viewer/one/one-container.js";

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : fallback;
};
const input = args.find((arg, index) => !arg.startsWith("-") && !args[index - 1]?.startsWith("-"));
const output = option("-o", null);
const folder = option("--dir", null);
if (!input || (!output && !folder)) {
  console.error("usage: node scripts/one-tile.mjs model.glb -o model.one4d [--dir tiles/] [--triangles 40000] [--texture 1024] [--quality 82]");
  process.exit(2);
}
const number = (name, fallback, min) => {
  const value = Number(option(name, fallback));
  if (!(value >= min)) {
    console.error(`${name} must be a number from ${min}`);
    process.exit(2);
  }
  return Math.floor(value);
};
const TRIANGLES = number("--triangles", 40000, 100);
const TEXTURE = number("--texture", 1024, 64);
const QUALITY = Math.min(100, number("--quality", 82, 1));
const GLTFPACK = option("--gltfpack", process.env.GLTFPACK_BIN || "");
// Pixels round a texture island, against its neighbours' colour.
const PAD = 2;
// An island may be this many textures wide (a little over one: its edge
// sticks out); more is a texture that repeats.
const MAX_ISLAND = 1.1;
// The leaves' atlases: their textures are not made smaller up to this size.
const LEAF_TEXTURE = Math.max(TEXTURE, 8192);
// ... and a whole texture above them not smaller than this, however coarse
// the mesh: the first tile is the first picture on a slow line.
const LEAST_TEXTURE = 512;
// A viewer refines by one number, the error in pixels (here 6 allowed). A
// texel weighs three times its size, so a tile gives way to a sharper one
// once its texels are about 2 px.
const TEXEL_WEIGHT = 3;
const MESH_WEIGHT = 1;

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  "meshopt.decoder": MeshoptDecoder,
  "meshopt.encoder": MeshoptEncoder,
});
// The library's notes on every tile (unused accessors, UV it leaves as they
// are) say nothing here: its errors only.
const quiet = new Logger(Logger.Verbosity.ERROR);
io.setLogger(quiet);
const started = Date.now();
const seconds = () => `${((Date.now() - started) / 1000).toFixed(0)} s`;
const mb = (bytes) => `${(bytes / 1024 / 1024).toFixed(2)} MB`;

// ---------------------------------------------------------------------------
// The model as one list of triangles in its own space

const source = await io.read(input);
source.setLogger(quiet);
const root = source.getRoot();
if (root.listAnimations().length || root.listSkins().length) throw new Error("an animated or skinned model cannot be tiled");
if (root.listNodes().some((node) => node.getExtension("EXT_mesh_gpu_instancing"))) throw new Error("an instanced model cannot be tiled");
await source.transform(dequantize(), weld());

const scene = root.getDefaultScene() || root.listScenes()[0];
const pieces = [];
let skipped = 0;
scene.traverse((node) => {
  node.getMesh()?.listPrimitives().forEach((prim) => {
    if (prim.getMode() !== 4 || !prim.getAttribute("POSITION")) skipped += 1;
    else pieces.push({ prim, matrix: node.getWorldMatrix() });
  });
});
if (skipped) console.warn(`warning: ${skipped} primitive(s) that are not triangles left out`);
if (!pieces.length) throw new Error("no triangles");

const materials = [null];
const vertexCount = pieces.reduce((sum, { prim }) => sum + prim.getAttribute("POSITION").getCount(), 0);
const triangleCount = pieces.reduce((sum, { prim }) => sum + Math.floor((prim.getIndices()?.getCount() ?? prim.getAttribute("POSITION").getCount()) / 3), 0);
const has = (semantic) => pieces.some(({ prim }) => prim.getAttribute(semantic));
// Coordinates from the model's middle: a georeferenced one keeps its detail.
const bounds = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
const place = (m, v) => [
  m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12],
  m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13],
  m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14],
];
const position = new Float32Array(vertexCount * 3);
const normal = has("NORMAL") ? new Float32Array(vertexCount * 3) : null;
const uv = has("TEXCOORD_0") ? new Float32Array(vertexCount * 2) : null;
const color = has("COLOR_0") ? new Float32Array(vertexCount * 4).fill(1) : null;
const materialOf = new Uint16Array(vertexCount);
const hasNormal = new Uint8Array(vertexCount);
const index = new Uint32Array(triangleCount * 3);

for (const { prim, matrix } of pieces) {
  const element = [0, 0, 0];
  const accessor = prim.getAttribute("POSITION");
  for (let i = 0; i < accessor.getCount(); i += 1) {
    const p = place(matrix, accessor.getElement(i, element));
    for (let a = 0; a < 3; a += 1) {
      bounds.min[a] = Math.min(bounds.min[a], p[a]);
      bounds.max[a] = Math.max(bounds.max[a], p[a]);
    }
  }
}
const middle = bounds.min.map((low, a) => (low + bounds.max[a]) / 2);
{
  let base = 0;
  let at = 0;
  for (const { prim, matrix: m } of pieces) {
    const material = prim.getMaterial();
    let id = materials.indexOf(material);
    if (id < 0) id = materials.push(material) - 1;
    const positions = prim.getAttribute("POSITION");
    const normals = prim.getAttribute("NORMAL");
    const uvs = prim.getAttribute("TEXCOORD_0");
    const colors = prim.getAttribute("COLOR_0");
    // Normals by the cofactors (the inverse transpose, up to a length).
    const cofactor = [
      m[5] * m[10] - m[6] * m[9], m[6] * m[8] - m[4] * m[10], m[4] * m[9] - m[5] * m[8],
      m[2] * m[9] - m[1] * m[10], m[0] * m[10] - m[2] * m[8], m[1] * m[8] - m[0] * m[9],
      m[1] * m[6] - m[2] * m[5], m[2] * m[4] - m[0] * m[6], m[0] * m[5] - m[1] * m[4],
    ];
    const mirrored = m[0] * cofactor[0] + m[1] * cofactor[1] + m[2] * cofactor[2] < 0;
    const element = [0, 0, 0, 0];
    for (let i = 0; i < positions.getCount(); i += 1) {
      const p = place(m, positions.getElement(i, element));
      for (let a = 0; a < 3; a += 1) position[(base + i) * 3 + a] = p[a] - middle[a];
      if (normals) {
        const n = normals.getElement(i, element);
        const out = [0, 1, 2].map((a) => (mirrored ? -1 : 1) * (cofactor[a] * n[0] + cofactor[3 + a] * n[1] + cofactor[6 + a] * n[2]));
        const length = Math.hypot(...out) || 1;
        for (let a = 0; a < 3; a += 1) normal[(base + i) * 3 + a] = out[a] / length;
        hasNormal[base + i] = 1;
      }
      if (uvs) uv.set(uvs.getElement(i, element).slice(0, 2), (base + i) * 2);
      if (colors) {
        const c = colors.getElement(i, element);
        color.set([c[0], c[1], c[2], colors.getElementSize() === 4 ? c[3] : 1], (base + i) * 4);
      }
      materialOf[base + i] = id;
    }
    const indices = prim.getIndices()?.getArray();
    const count = Math.floor((indices ? indices.length : positions.getCount()) / 3);
    for (let t = 0; t < count; t += 1) {
      const corner = (k) => base + (indices ? indices[t * 3 + k] : t * 3 + k);
      index[at] = corner(0);
      index[at + 1] = corner(mirrored ? 2 : 1);
      index[at + 2] = corner(mirrored ? 1 : 2);
      at += 3;
    }
    base += positions.getCount();
  }
}
console.log(`${basename(input)}: ${triangleCount} triangles, ${materials.length - 1} material(s), read in ${seconds()}`);

// ---------------------------------------------------------------------------
// The tree: triangles by their middles, split four ways a level

const middles = new Float32Array(triangleCount * 3);
for (let t = 0; t < triangleCount; t += 1) {
  for (let a = 0; a < 3; a += 1) {
    middles[t * 3 + a] = (position[index[t * 3] * 3 + a] + position[index[t * 3 + 1] * 3 + a] + position[index[t * 3 + 2] * 3 + a]) / 3;
  }
}
const order = Uint32Array.from({ length: triangleCount }, (_, i) => i);

// [start, end) of `order` sorted along its longest side: the halves' border.
function halve(start, end) {
  const low = [Infinity, Infinity, Infinity];
  const high = [-Infinity, -Infinity, -Infinity];
  for (let i = start; i < end; i += 1) {
    for (let a = 0; a < 3; a += 1) {
      const value = middles[order[i] * 3 + a];
      low[a] = Math.min(low[a], value);
      high[a] = Math.max(high[a], value);
    }
  }
  const sides = high.map((value, a) => value - low[a]);
  const axis = sides.indexOf(Math.max(...sides));
  order.subarray(start, end).sort((a, b) => middles[a * 3 + axis] - middles[b * 3 + axis] || a - b);
  return (start + end) >> 1;
}
function grow(start, end, depth) {
  const node = { start, end, depth, children: [] };
  if (end - start > TRIANGLES) {
    const half = halve(start, end);
    for (const [from, to] of [[start, half], [half, end]]) {
      if (to - from > TRIANGLES) {
        const quarter = halve(from, to);
        node.children.push(grow(from, quarter, depth + 1), grow(quarter, to, depth + 1));
      } else node.children.push(grow(from, to, depth + 1));
    }
  }
  return node;
}
const tree = grow(0, triangleCount, 0);
const countTiles = (node) => 1 + node.children.reduce((sum, child) => sum + countTiles(child), 0);
const tileCount = countTiles(tree);
const levelCount = (node) => 1 + Math.max(0, ...node.children.map(levelCount));
console.log(`${tileCount} tile(s) on ${levelCount(tree)} level(s)`);

// ---------------------------------------------------------------------------
// A tile's triangles: the model's own, or the same place simplified

const remap = new Int32Array(vertexCount).fill(-1);

// The triangles of a node with a vertex list of their own.
function gather(node) {
  const vertices = [];
  const local = new Uint32Array((node.end - node.start) * 3);
  let at = 0;
  for (let i = node.start; i < node.end; i += 1) {
    for (let k = 0; k < 3; k += 1) {
      const v = index[order[i] * 3 + k];
      if (remap[v] < 0) remap[v] = vertices.push(v) - 1;
      local[at] = remap[v];
      at += 1;
    }
  }
  vertices.forEach((v) => { remap[v] = -1; });
  return { vertices: Uint32Array.from(vertices), indices: local };
}

function simplify({ vertices, indices }) {
  const target = TRIANGLES * 3;
  if (indices.length <= target) return { indices, error: 0 };
  const points = new Float32Array(vertices.length * 3);
  vertices.forEach((v, i) => points.set(position.subarray(v * 3, v * 3 + 3), i * 3));
  const scale = MeshoptSimplifier.getScale(points, 3);
  // Cut edges kept; when that keeps too much (a thin slice, many open
  // edges), they may go too.
  let best = null;
  for (const flags of [["LockBorder"], ["Prune"]]) {
    const [result, error] = MeshoptSimplifier.simplify(indices, points, 3, target, 1, flags);
    if (result.length && (!best || result.length < best.indices.length)) best = { indices: result, error: error * scale };
    if (best && best.indices.length <= target * 1.25) return best;
  }
  // Too many texture islands: each material on its own (its vertices only),
  // across the islands' edges; at the last, without the topology.
  const from = best ? best.indices : indices;
  const groups = new Map();
  for (let i = 0; i < from.length; i += 3) {
    const id = materialOf[vertices[from[i]]];
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id).push(from[i], from[i + 1], from[i + 2]);
  }
  const kept = [];
  let error = best?.error || 0;
  for (const list of groups.values()) {
    const part = Uint32Array.from(list);
    const want = Math.max(3, Math.floor((target * part.length) / from.length / 3) * 3);
    let [result, off] = MeshoptSimplifier.simplify(part, points, 3, want, 1, ["Permissive", "Prune"]);
    off *= scale;
    if (result.length > want * 1.5 || !result.length) {
      // No further off than the tile above would be: a twentieth of it.
      const [loose, looseOff] = MeshoptSimplifier.simplifySloppy(part, points, 3, null, want, 0.05);
      if (loose.length && (loose.length < result.length || !result.length)) [result, off] = [loose, looseOff * scale];
    }
    // A material whose triangles would all go keeps them.
    for (const v of result.length ? result : part) kept.push(v);
    if (result.length) error = Math.max(error, off);
  }
  return { indices: Uint32Array.from(kept), error, sloppy: true };
}

// ---------------------------------------------------------------------------
// Textures

const slots = [
  ["BaseColor", "srgb"], ["Emissive", "srgb"], ["Normal", "linear"], ["Occlusion", "linear"], ["MetallicRoughness", "linear"],
];
const slotTextures = new Map(materials.map((material) => [material, slots
  .map(([slot]) => ({ slot, texture: material?.[`get${slot}Texture`](), info: material?.[`get${slot}TextureInfo`]() }))
  .filter(({ texture }) => texture?.getImage())]));
const slotsOf = (material) => slotTextures.get(material);

// The islands of a material's textures may be moved: one size and one way
// to go on past the edge (not mirrored), the first UV set, no texture
// transform, and no texture of an extension.
const REPEAT = 10497;
const CLAMP = 33071;
const movable = materials.map((material) => {
  const used = slotsOf(material);
  if (!used.length) return false;
  const size = used[0].texture.getSize();
  const textures = new Set(used.map(({ texture }) => texture));
  const extensionTexture = material.listExtensions().some((extension) => extension.listParents && root.listTextures()
    .some((texture) => !textures.has(texture) && texture.listParents().includes(extension)));
  return Boolean(size) && !extensionTexture && used.every(({ texture, info }) => info.getTexCoord() === 0
    && !info.getExtension("KHR_texture_transform")
    && [info.getWrapS(), info.getWrapT()].every((wrap) => wrap === REPEAT || wrap === CLAMP)
    && info.getWrapS() === used[0].info.getWrapS() && info.getWrapT() === used[0].info.getWrapT()
    && texture.getSize()?.[0] === size[0] && texture.getSize()?.[1] === size[1]);
});

// The materials without those textures from here on: copied into every tile,
// where a texture of the tile's own takes their place.
slotTextures.forEach((list, material) => list.forEach(({ slot }) => material[`set${slot}Texture`](null)));

// A texture's pixels (RGBA) at 1 / 2^level, the last used kept.
const pixelCache = new Map();
let cachedBytes = 0;
const CACHE_LIMIT = 3 * 1024 ** 3;
async function pixels(texture, level) {
  const id = `${root.listTextures().indexOf(texture)}/${level}`;
  let hit = pixelCache.get(id);
  if (!hit) {
    const [w, h] = texture.getSize();
    const width = Math.max(1, Math.round(w / 2 ** level));
    const height = Math.max(1, Math.round(h / 2 ** level));
    const data = await sharp(texture.getImage(), { limitInputPixels: false }).ensureAlpha().resize(width, height, { fit: "fill" }).raw().toBuffer();
    hit = { data, width, height };
    cachedBytes += data.byteLength;
  } else pixelCache.delete(id);
  pixelCache.set(id, hit);
  for (const [key, entry] of pixelCache) {
    if (cachedBytes <= CACHE_LIMIT || key === id) break;
    pixelCache.delete(key);
    cachedBytes -= entry.data.byteLength;
  }
  return hit;
}
// WebP; for gltfpack to compress again, nothing lost before.
const encode = (image, slot) => (GLTFPACK
  ? image.png({ compressionLevel: 1 }).toBuffer()
  : image.webp({ quality: slot === "Normal" ? Math.max(QUALITY, 90) : QUALITY }).toBuffer());
const IMAGE_TYPE = GLTFPACK ? "image/png" : "image/webp";
// The compressed formats are made of blocks of 4 x 4.
const blocks = (value) => Math.max(4, Math.round(value / 4) * 4);

// Islands: triangles joined by a vertex, each one's rectangle in UV - moved
// by whole textures so that it starts in 0-1 (many tools write it elsewhere)
// - it may stick out of the texture, whose other side it then shows. null
// when one is bigger than the texture: it repeats.
function islands(vertices, indices) {
  const parent = new Int32Array(vertices.length).fill(-1);
  const find = (v) => {
    let r = v;
    while (parent[r] >= 0) r = parent[r];
    for (let at = v; parent[at] >= 0;) {
      const next = parent[at];
      parent[at] = r;
      at = next;
    }
    return r;
  };
  for (let i = 0; i < indices.length; i += 3) {
    for (const k of [1, 2]) {
      const a = find(indices[i]);
      const b = find(indices[i + k]);
      if (a !== b) parent[a] = b;
    }
  }
  const rects = new Map();
  const seen = new Set(indices);
  for (const v of seen) {
    const u0 = uv[vertices[v] * 2];
    const v0 = uv[vertices[v] * 2 + 1];
    if (!Number.isFinite(u0) || !Number.isFinite(v0)) return null;
    const id = find(v);
    const rect = rects.get(id);
    if (!rect) rects.set(id, { id, minU: u0, minV: v0, maxU: u0, maxV: v0 });
    else {
      rect.minU = Math.min(rect.minU, u0);
      rect.minV = Math.min(rect.minV, v0);
      rect.maxU = Math.max(rect.maxU, u0);
      rect.maxV = Math.max(rect.maxV, v0);
    }
  }
  for (const rect of rects.values()) {
    if (rect.maxU - rect.minU > MAX_ISLAND || rect.maxV - rect.minV > MAX_ISLAND) return null;
    rect.shiftU = Math.floor(rect.minU + 1e-4);
    rect.shiftV = Math.floor(rect.minV + 1e-4);
    rect.minU -= rect.shiftU;
    rect.maxU -= rect.shiftU;
    rect.minV -= rect.shiftV;
    rect.maxV -= rect.shiftV;
  }
  return { rects: [...rects.values()], find, seen };
}

// The rectangles on shelves, in the smallest square-ish atlas; null when
// it would be over `limit`.
function pack(rects, width, height, limit) {
  const boxes = rects.map((rect) => {
    const x = Math.floor(rect.minU * width) - PAD;
    const y = Math.floor(rect.minV * height) - PAD;
    return { rect, x, y, w: Math.ceil(rect.maxU * width) + PAD - x, h: Math.ceil(rect.maxV * height) + PAD - y };
  });
  boxes.sort((a, b) => b.h - a.h || b.w - a.w);
  const area = boxes.reduce((sum, box) => sum + box.w * box.h, 0);
  const widest = Math.max(...boxes.map((box) => box.w));
  if (area > limit * limit || widest > limit) return null;
  let best = null;
  for (let wide = Math.max(widest, Math.ceil(Math.sqrt(area) * 0.8)); ; wide = Math.min(limit, Math.ceil(wide * 1.06))) {
    const layout = shelves(boxes, (wide + 3) & ~3, limit);
    if (layout && (!best || layout.width * layout.height < best.width * best.height)) best = layout;
    if (wide >= limit || (best && wide > Math.sqrt(area) * 1.6)) break;
  }
  if (!best) return null;
  best.places.forEach(([x, y], i) => Object.assign(boxes[i], { toX: x, toY: y }));
  return { boxes, width: best.width, height: best.height };
}

// The boxes, tallest first, each on the first shelf with room for it.
function shelves(boxes, width, limit) {
  const rows = [];
  const places = [];
  let height = 0;
  for (const box of boxes) {
    let row = rows.find((item) => item.x + box.w <= width);
    if (!row) {
      row = { x: 0, y: height };
      rows.push(row);
      height += box.h;
      if (height > limit) return null;
    }
    places.push([row.x, row.y]);
    row.x += box.w;
    // A row with no room left is not looked at again.
    if (width - row.x < 2 * PAD + 1) rows.splice(rows.indexOf(row), 1);
  }
  return { places, width, height: Math.max(4, (height + 3) & ~3) };
}

// A box of a texture into an atlas; past its edges, its other side or its
// edge again, as its sampler has it.
function blit(from, box, atlas, atlasWidth, info) {
  const at = (value, size, wrap) => (wrap === CLAMP ? Math.min(size - 1, Math.max(0, value)) : ((value % size) + size) % size);
  const inside = box.x >= 0 && box.x + box.w <= from.width;
  for (let row = 0; row < box.h; row += 1) {
    const y = at(box.y + row, from.height, info.getWrapT());
    const to = ((box.toY + row) * atlasWidth + box.toX) * 4;
    if (inside) {
      const start = (y * from.width + box.x) * 4;
      from.data.copy(atlas, to, start, start + box.w * 4);
    } else {
      for (let column = 0; column < box.w; column += 1) {
        atlas.writeUInt32LE(from.data.readUInt32LE((y * from.width + at(box.x + column, from.width, info.getWrapS())) * 4), to + column * 4);
      }
    }
  }
}

// One material's textures for a tile: { images: slot -> WebP, uv (per local
// vertex, or null: as they are), shrink: how many times smaller }, `shrink`
// times at least (a power of two).
async function tileTextures(id, vertices, indices, limit, shrink) {
  const used = slotsOf(materials[id]);
  if (!used.length) return { images: new Map(), uv: null, shrink: 1 };
  const [fullWidth, fullHeight] = used[0].texture.getSize() || [TEXTURE, TEXTURE];
  const chart = movable[id] && uv ? islands(vertices, indices) : null;
  if (chart) {
    for (let level = Math.log2(shrink); level < 14; level += 1) {
      const width = Math.max(1, Math.round(fullWidth / 2 ** level));
      const height = Math.max(1, Math.round(fullHeight / 2 ** level));
      const layout = pack(chart.rects, width, height, limit);
      if (!layout) continue;
      // No smaller than the whole texture would be: taken whole.
      if (layout.width * layout.height >= width * height && Math.max(width, height) <= limit) break;
      const images = new Map();
      for (const { slot, texture } of used) {
        const from = await pixels(texture, level);
        const atlas = Buffer.alloc(layout.width * layout.height * 4);
        for (const box of layout.boxes) {
          blit(from, box, atlas, layout.width, used[0].info);
        }
        images.set(slot, await encode(sharp(atlas, { raw: { width: layout.width, height: layout.height, channels: 4 } }), slot));
      }
      const boxOf = new Map(layout.boxes.map((box) => [box.rect.id, box]));
      const moved = new Float32Array(vertices.length * 2);
      for (const v of chart.seen) {
        const box = boxOf.get(chart.find(v));
        moved[v * 2] = ((uv[vertices[v] * 2] - box.rect.shiftU) * width - box.x + box.toX) / layout.width;
        moved[v * 2 + 1] = ((uv[vertices[v] * 2 + 1] - box.rect.shiftV) * height - box.y + box.toY) / layout.height;
      }
      return { images, uv: moved, shrink: 2 ** level };
    }
  }
  if (!chart) wholeTextures += 1;
  const images = new Map();
  const side = Math.max(4, Math.min(limit, Math.ceil(Math.max(fullWidth, fullHeight) / shrink)));
  for (const { slot, texture } of used) {
    const [width, height] = texture.getSize() || [side, side];
    const scale = Math.min(1, side / Math.max(width, height));
    images.set(slot, await encode(sharp(texture.getImage(), { limitInputPixels: false }).resize(blocks(width * scale), blocks(height * scale), { fit: "fill" }), slot));
  }
  return { images, uv: null, shrink: Math.max(1, Math.max(fullWidth, fullHeight) / side) };
}

// How big a texel of a material's full texture is in the model's space.
function texelSize(id, vertices, indices) {
  const size = slotsOf(materials[id])[0]?.texture.getSize();
  if (!uv || !size) return 0;
  let area = 0;
  let uvArea = 0;
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => vertices[indices[i + k]]);
    const e = [0, 1, 2].map((k) => position[b * 3 + k] - position[a * 3 + k]);
    const f = [0, 1, 2].map((k) => position[c * 3 + k] - position[a * 3 + k]);
    area += Math.hypot(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]) / 2;
    uvArea += Math.abs((uv[b * 2] - uv[a * 2]) * (uv[c * 2 + 1] - uv[a * 2 + 1]) - (uv[c * 2] - uv[a * 2]) * (uv[b * 2 + 1] - uv[a * 2 + 1])) / 2;
  }
  return uvArea > 0 ? Math.sqrt(area / (uvArea * size[0] * size[1])) : 0;
}

// ---------------------------------------------------------------------------
// A tile: its GLB, its box, its error

const files = {};
let sloppyTiles = 0;
// How many times a tile took a material's textures whole, as they repeat.
let wholeTextures = 0;
// The leaves' pixels, against the model's own: how often they are copied.
let leafPixels = 0;
const perLevel = [];
let built = 0;
let progressAt = 0;

// A line rewritten in a terminal; in a log, one at most every 10 s.
function progress(node, triangles, bytes) {
  built += 1;
  const line = `[${built}/${tileCount}] level ${node.depth}: ${triangles} triangles, ${mb(bytes)}, ${seconds()}${wholeTextures ? `, textures taken whole: ${wholeTextures}` : ""}`;
  if (process.stderr.isTTY) process.stderr.write(`\r${line}\x1b[K${built === tileCount ? "\n" : ""}`);
  else if (built === tileCount || Date.now() - progressAt >= 10_000) {
    progressAt = Date.now();
    process.stderr.write(`${line}\n`);
  }
}

// gltfpack on a tile, several at once: queue() waits for a free place only,
// drain() for all of them.
const WORKERS = Math.max(1, Math.floor(availableParallelism() / 2));
const work = GLTFPACK ? mkdtempSync(join(tmpdir(), "one-tile-")) : null;
if (work) process.on("exit", () => rmSync(work, { recursive: true, force: true }));
const running = new Set();
let failed = null;
async function queue(job) {
  while (running.size >= WORKERS) await Promise.race(running);
  if (failed) throw failed;
  const promise = job().catch((error) => { failed ??= error; }).finally(() => running.delete(promise));
  running.add(promise);
}
async function drain() {
  await Promise.all(running);
  if (failed) throw failed;
}
async function packTile(bytes, uri) {
  const name = uri.replace(/\W/g, "-");
  const from = join(work, `${name}.in.glb`);
  const to = join(work, `${name}.glb`);
  writeFileSync(from, bytes);
  try {
    // UV at 16 bits: 12 (its default) are a whole pixel of a 4096 px atlas.
    await promisify(execFile)(GLTFPACK, ["-i", from, "-o", to, "-cc", "-km", "-vp", "16", "-vt", "16", "-tc", "-tu", "normal", "-tj", "2"]);
    return new Uint8Array(readFileSync(to));
  } catch (error) {
    throw new Error(`gltfpack on tile ${uri}: ${`${error.stdout || ""}${error.stderr || ""}`.trim() || error.message}`);
  } finally {
    rmSync(from, { force: true });
    rmSync(to, { force: true });
  }
}

async function buildTile(node) {
  const own = gather(node);
  const result = node.children.length ? simplify(own) : { indices: own.indices, error: 0 };
  if (result.sloppy) sloppyTiles += 1;
  const document = new Document().setLogger(quiet);
  const buffer = document.createBuffer();
  const mesh = document.createMesh();
  document.createScene().addChild(document.createNode().setMesh(mesh));
  let error = result.error * MESH_WEIGHT;

  const byMaterial = new Map();
  for (let i = 0; i < result.indices.length; i += 3) {
    const id = materialOf[own.vertices[result.indices[i]]];
    if (!byMaterial.has(id)) byMaterial.set(id, []);
    byMaterial.get(id).push(result.indices[i], result.indices[i + 1], result.indices[i + 2]);
  }
  for (const [id, list] of byMaterial) {
    // No sharper than the mesh is: the textures of a tile that gives way to
    // a better one before its texels show.
    const texel = texelSize(id, own.vertices, list);
    const largest = Math.max(1, ...(slotsOf(materials[id])[0]?.texture.getSize() || []));
    const shrink = node.children.length && texel > 0 ? 2 ** Math.max(0, Math.min(Math.floor(Math.log2(largest / LEAST_TEXTURE)), Math.floor(Math.log2((result.error * MESH_WEIGHT) / (texel * TEXEL_WEIGHT))))) : 1;
    const textures = await tileTextures(id, own.vertices, list, node.children.length ? TEXTURE : LEAF_TEXTURE, shrink);
    if (!node.children.length) {
      for (const image of textures.images.values()) {
        const { width, height } = await sharp(image).metadata();
        leafPixels += width * height;
      }
    }
    if (textures.shrink > 1) error = Math.max(error, texel * textures.shrink * TEXEL_WEIGHT);
    const used = [...new Set(list)];
    const to = new Map(used.map((v, i) => [v, i]));
    const attribute = (size, from) => {
      const out = new Float32Array(used.length * size);
      used.forEach((v, i) => {
        for (let k = 0; k < size; k += 1) out[i * size + k] = from(v, k);
      });
      return document.createAccessor().setType(["", "SCALAR", "VEC2", "VEC3", "VEC4"][size]).setArray(out).setBuffer(buffer);
    };
    const prim = document.createPrimitive()
      .setIndices(document.createAccessor().setType("SCALAR").setArray(Uint32Array.from(list, (v) => to.get(v))).setBuffer(buffer))
      .setAttribute("POSITION", attribute(3, (v, k) => position[own.vertices[v] * 3 + k]));
    if (normal && used.every((v) => hasNormal[own.vertices[v]])) prim.setAttribute("NORMAL", attribute(3, (v, k) => normal[own.vertices[v] * 3 + k]));
    if (uv) prim.setAttribute("TEXCOORD_0", attribute(2, (v, k) => (textures.uv ? textures.uv[v * 2 + k] : uv[own.vertices[v] * 2 + k])));
    if (color) prim.setAttribute("COLOR_0", attribute(4, (v, k) => color[own.vertices[v] * 4 + k]));
    if (materials[id]) {
      const material = copyToDocument(document, source, [materials[id]]).get(materials[id]);
      for (const [slot, image] of textures.images) {
        material[`set${slot}Texture`](document.createTexture(`${materials[id].getName() || id}-${slot}`).setImage(new Uint8Array(image)).setMimeType(IMAGE_TYPE));
        if (textures.uv) material[`get${slot}TextureInfo`]().setWrapS(CLAMP).setWrapT(CLAMP);
      }
      prim.setMaterial(material);
    }
    mesh.addPrimitive(prim);
  }
  if (!GLTFPACK) document.createExtension(EXTTextureWebP).setRequired(true);
  await document.transform(prune({ keepSolidTextures: true }), ...(GLTFPACK ? [] : [meshopt({ encoder: MeshoptEncoder, level: "medium", quantizePosition: 16, quantizationVolume: "scene" })]));
  const plain = await io.writeBinary(document);

  // The box of every triangle under it, not only those it draws.
  const low = [Infinity, Infinity, Infinity];
  const high = [-Infinity, -Infinity, -Infinity];
  for (const v of own.vertices) {
    for (let a = 0; a < 3; a += 1) {
      low[a] = Math.min(low[a], position[v * 3 + a]);
      high[a] = Math.max(high[a], position[v * 3 + a]);
    }
  }
  const level = (perLevel[node.depth] ??= { tiles: 0, triangles: 0, bytes: 0 });
  const uri = `${node.depth}/${String(level.tiles).padStart(5, "0")}.glb`;
  files[uri] = null;
  level.tiles += 1;
  level.triangles += result.indices.length / 3;
  const finish = (bytes) => {
    files[uri] = bytes;
    level.bytes += bytes.byteLength;
    progress(node, result.indices.length / 3, bytes.byteLength);
  };
  if (GLTFPACK) await queue(async () => finish(await packTile(plain, uri)));
  else finish(plain);

  const children = [];
  for (const child of node.children) children.push(await buildTile(child));
  // Never finer than what it is replaced by.
  error = Math.max(error, ...children.map((child) => child.geometricError * 1.01));
  // glTF is Y-up, 3D Tiles Z-up: (x, y, z) is at (x, -z, y).
  const at = low.map((value, a) => (value + high[a]) / 2);
  const half = low.map((value, a) => Math.max((high[a] - value) / 2, 1e-6));
  return {
    boundingVolume: { box: [at[0], -at[2], at[1], half[0], 0, 0, 0, half[2], 0, 0, 0, half[1]] },
    geometricError: node.children.length ? error : 0,
    refine: "REPLACE",
    content: { uri },
    ...(children.length ? { children } : {}),
  };
}

const rootTile = await buildTile(tree);
await drain();
const diagonal = Math.hypot(...bounds.max.map((value, a) => value - bounds.min[a]));
const tileset = {
  asset: { version: "1.1", generator: "one-tile.mjs" },
  geometricError: Math.max(rootTile.geometricError * 2, diagonal / 50),
  root: { ...rootTile, transform: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, middle[0], -middle[2], middle[1], 1] },
};
files["tileset.json"] = new TextEncoder().encode(JSON.stringify(tileset));

if (folder) {
  for (const [name, data] of Object.entries(files)) {
    const path = join(resolve(folder), name);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, data);
  }
}
if (output) {
  const title = basename(input).replace(/\.gl(b|tf)$/i, "");
  const inside = Object.fromEntries(Object.entries(files).map(([name, data]) => [`tiles/${name}`, data]));
  const { bytes } = await writeOneContainer({
    format: "one",
    version: "0.1",
    generator: "one-tile.mjs",
    created: new Date().toISOString(),
    title,
    units: "m",
    upAxis: "Y",
    parts: [{ id: "model", kind: "tiles", role: "primary", path: "tiles/tileset.json" }],
  }, inside, { deflate: (data) => new Uint8Array(deflateRawSync(data, { level: 9 })) });
  mkdirSync(dirname(resolve(output)), { recursive: true });
  writeFileSync(output, bytes);
  console.log(`${output}: ${mb(bytes.byteLength)}`);
}
perLevel.forEach(({ tiles, triangles, bytes }, level) => console.log(`  level ${level}: ${tiles} tile(s), ${triangles} triangles, ${mb(bytes)}`));
if (sloppyTiles) console.log(`  ${sloppyTiles} tile(s) simplified without the topology (too many texture islands)`);
const modelPixels = [...new Set([...slotTextures.values()].flat().map(({ texture }) => texture))]
  .reduce((sum, texture) => sum + (texture.getSize() || [0, 0]).reduce((a, b) => a * b), 0);
if (modelPixels) console.log(`  the leaves' textures: ${(leafPixels / modelPixels).toFixed(2)} times the model's pixels`);
if (wholeTextures && leafPixels > modelPixels * 2) {
  console.warn(`warning: the leaves hold the model's textures ${(leafPixels / modelPixels).toFixed(1)} times over (textures that repeat cannot be cut): the viewer may run out of memory for the finest tiles. Larger tiles (--triangles) copy them less; scripts/one-shell.mjs may suit this model better.`);
}
console.log(`done in ${seconds()}`);
