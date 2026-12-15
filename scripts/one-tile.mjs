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
//     [--uastc]            with --gltfpack: every texture UASTC, not only
//                          normal maps - about twice the size, but no
//                          colour lost: ETC1S (gltfpack's default) shifts
//                          dark colours of a photo towards purple (in
//                          shadow, 2 to 4 levels of 255 on a fifth of the
//                          pixels, whatever its quality)
//     [--etc1s-correct]    with --gltfpack, the other way: ETC1S, each
//                          colour texture encoded twice - the colour the
//                          first encoding adds on average at each
//                          brightness (read back) is taken off the image
//                          before the second, at ETC1S's size; textures
//                          take twice as long
//
// The triangles are split in space, the longest side first, four ways a
// level, until a tile holds `--triangles`. The leaves are the model's own
// triangles; every tile above holds the same place simplified (meshoptimizer)
// to as many, so each level shows about four times the detail of the one
// above. Cut edges are kept as they are, so neighbours of different levels
// meet. Each tile carries its own piece of the textures: the islands its
// triangles use, packed into an atlas, smaller on the levels above. Textures
// that repeat (an island over more than its texture) or are moved
// (KHR_texture_transform) are taken whole: written once a size beside the
// tiles (textures/), an outside image of every tile that uses it, which the
// viewer draws from one texture (viewer/tiles-outside-files.js) - WebP, or
// with --gltfpack KTX2 (gltfpack on the texture alone; the tiles packed
// without it, keeping their materials' extras and texture coordinates,
// and it linked in after). A model mostly of such textures (a building
// drawn by hand) still has its tiles' own atlases small:
// scripts/one-shell.mjs and levels suit it better. Scans and
// photogrammetry, each place with its own piece of the atlas, are what
// this is for.
//
// A model's instances (EXT_mesh_gpu_instancing) become triangles of their
// own; a skinned or animated one is cut as it stands at rest (its nodes'
// own pose, the skin's joints there), its animations left out. KTX2
// textures (KHR_texture_basisu) are decoded first (three.js' BasisU
// transcoder), so cutting them costs a generation of their quality: the
// original, when there is one, is better. Big models:
// node --max-old-space-size=16000 scripts/one-tile.mjs ...

import { execFile } from "node:child_process";
import { ktx2Pixels } from "./lib/ktx2-pixels.mjs";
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
// Flags that take no value.
const FLAGS = new Set(["--uastc", "--etc1s-correct"]);
const input = args.find((arg, index) => !arg.startsWith("-") && !(args[index - 1]?.startsWith("-") && !FLAGS.has(args[index - 1])));
const output = option("-o", null);
const folder = option("--dir", null);
if (!input || (!output && !folder)) {
  console.error("usage: node scripts/one-tile.mjs model.glb -o model.one4d [--dir tiles/] [--triangles 40000] [--texture 1024] [--quality 82] [--gltfpack path [--uastc | --etc1s-correct]]");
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
const UASTC = args.includes("--uastc");
if (UASTC && !GLTFPACK) console.warn("warning: --uastc is for KTX2 textures (--gltfpack): left out");
const CORRECT = args.includes("--etc1s-correct") && Boolean(GLTFPACK) && !UASTC;
if (args.includes("--etc1s-correct") && !CORRECT) console.warn("warning: --etc1s-correct is for ETC1S textures (--gltfpack, without --uastc): left out");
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
// KTX2 textures as PNG: sharp reads no KTX2. three.js' BasisU transcoder
// (ETC1S and UASTC), RGBA at full size, the colour values as they are.

async function decodeKTX2(document) {
  const textures = document.getRoot().listTextures().filter((texture) => texture.getMimeType() === "image/ktx2");
  if (!textures.length) return;
  for (const texture of textures) {
    const { data, width, height } = await ktx2Pixels(texture.getImage(), texture.getName());
    const png = await sharp(Buffer.from(data.buffer, data.byteOffset, data.byteLength), { raw: { width, height, channels: 4 } }).png({ compressionLevel: 1 }).toBuffer();
    texture.setImage(new Uint8Array(png)).setMimeType("image/png");
  }
  document.getRoot().listExtensionsUsed().find((extension) => extension.extensionName === "KHR_texture_basisu")?.dispose();
  console.log(`${textures.length} KTX2 texture(s) decoded`);
}

// ---------------------------------------------------------------------------
// The model as one list of triangles in its own space

const source = await io.read(input);
source.setLogger(quiet);
const root = source.getRoot();
if (root.listAnimations().length) console.warn(`warning: ${root.listAnimations().length} animation(s) left out: the model is cut as it stands at rest`);
if (root.listMeshes().some((mesh) => mesh.listPrimitives().some((prim) => prim.listTargets().length))) console.warn("warning: morph targets left out: their base shape is cut");
await decodeKTX2(source);
await source.transform(dequantize(), weld());

// 4 x 4 matrices, column by column (glTF's order).
function multiply(a, b) {
  const out = new Array(16);
  for (let column = 0; column < 4; column += 1) {
    for (let row = 0; row < 4; row += 1) {
      out[column * 4 + row] = a[row] * b[column * 4] + a[4 + row] * b[column * 4 + 1] + a[8 + row] * b[column * 4 + 2] + a[12 + row] * b[column * 4 + 3];
    }
  }
  return out;
}
function compose([x, y, z, w], [sx, sy, sz], [tx, ty, tz]) {
  return [
    (1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
    2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
    2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0,
    tx, ty, tz, 1,
  ];
}

const scene = root.getDefaultScene() || root.listScenes()[0];
const pieces = [];
let skipped = 0;
let instances = 0;
let skinned = 0;
scene.traverse((node) => {
  const mesh = node.getMesh();
  if (!mesh) return;
  const world = node.getWorldMatrix();
  // An instanced node: its mesh once for every instance, each placed by
  // its own translation, rotation and scale under the node.
  const instancing = node.getExtension("EXT_mesh_gpu_instancing");
  let matrices = [world];
  if (instancing) {
    const [t, r, sc] = ["TRANSLATION", "ROTATION", "SCALE"].map((name) => instancing.getAttribute(name));
    const count = (t || r || sc)?.getCount() || 0;
    matrices = Array.from({ length: count }, (_, i) => multiply(world, compose(
      r ? r.getElement(i, [0, 0, 0, 0]) : [0, 0, 0, 1],
      sc ? sc.getElement(i, [0, 0, 0]) : [1, 1, 1],
      t ? t.getElement(i, [0, 0, 0]) : [0, 0, 0],
    )));
    instances += count;
  }
  // A skinned node: every joint as it stands, its inverse bind matrix
  // first (the node's own matrix counts for nothing, as glTF has it).
  const skin = node.getSkin();
  let joints = null;
  if (skin) {
    const inverse = skin.getInverseBindMatrices();
    joints = skin.listJoints().map((joint, j) => multiply(joint.getWorldMatrix(), inverse ? inverse.getElement(j, new Array(16)) : compose([0, 0, 0, 1], [1, 1, 1], [0, 0, 0])));
    skinned += 1;
  }
  mesh.listPrimitives().forEach((prim) => {
    if (prim.getMode() !== 4 || !prim.getAttribute("POSITION")) skipped += 1;
    else if (joints && prim.getAttribute("JOINTS_0") && prim.getAttribute("WEIGHTS_0")) pieces.push({ prim, matrix: world, joints });
    else matrices.forEach((matrix) => pieces.push({ prim, matrix }));
  });
});
if (skipped) console.warn(`warning: ${skipped} primitive(s) that are not triangles left out`);
if (instances) console.log(`${instances} instance(s) made triangles of their own`);
if (skinned) console.log(`${skinned} skinned mesh(es) cut as they stand at rest`);
if (!pieces.length) throw new Error("no triangles");

// A vertex's matrix: the piece's, or for a skinned one its joints' weighed.
function vertexMatrix(piece, i) {
  if (!piece.joints) return piece.matrix;
  const sets = [0, 1, 2, 3].map((k) => [piece.prim.getAttribute(`JOINTS_${k}`), piece.prim.getAttribute(`WEIGHTS_${k}`)]).filter(([j, w]) => j && w);
  const out = new Array(16).fill(0);
  let total = 0;
  for (const [jointsOf, weightsOf] of sets) {
    const joint = jointsOf.getElement(i, [0, 0, 0, 0]);
    const weight = weightsOf.getElement(i, [0, 0, 0, 0]);
    for (let k = 0; k < 4; k += 1) {
      const matrix = piece.joints[joint[k]];
      if (!weight[k] || !matrix) continue;
      total += weight[k];
      for (let e = 0; e < 16; e += 1) out[e] += weight[k] * matrix[e];
    }
  }
  if (!(total > 0)) return piece.matrix;
  return out.map((value) => value / total);
}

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

for (const piece of pieces) {
  const element = [0, 0, 0];
  const accessor = piece.prim.getAttribute("POSITION");
  for (let i = 0; i < accessor.getCount(); i += 1) {
    const p = place(vertexMatrix(piece, i), accessor.getElement(i, element));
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
  for (const piece of pieces) {
    const { prim, matrix: m } = piece;
    const material = prim.getMaterial();
    let id = materials.indexOf(material);
    if (id < 0) id = materials.push(material) - 1;
    const positions = prim.getAttribute("POSITION");
    const normals = prim.getAttribute("NORMAL");
    const uvs = prim.getAttribute("TEXCOORD_0");
    const colors = prim.getAttribute("COLOR_0");
    // Normals by the cofactors (the inverse transpose, up to a length).
    const cofactorOf = (n) => [
      n[5] * n[10] - n[6] * n[9], n[6] * n[8] - n[4] * n[10], n[4] * n[9] - n[5] * n[8],
      n[2] * n[9] - n[1] * n[10], n[0] * n[10] - n[2] * n[8], n[1] * n[8] - n[0] * n[9],
      n[1] * n[6] - n[2] * n[5], n[2] * n[4] - n[0] * n[6], n[0] * n[5] - n[1] * n[4],
    ];
    let cofactor = cofactorOf(m);
    // A skinned mesh is not mirrored by its joints (they turn and move).
    const mirrored = !piece.joints && m[0] * cofactor[0] + m[1] * cofactor[1] + m[2] * cofactor[2] < 0;
    const element = [0, 0, 0, 0];
    for (let i = 0; i < positions.getCount(); i += 1) {
      const vm = vertexMatrix(piece, i);
      if (piece.joints) cofactor = cofactorOf(vm);
      const p = place(vm, positions.getElement(i, element));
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
// WebP; for gltfpack to compress again, nothing lost before (PNG; its
// ETC1S error taken off first with --etc1s-correct).
const encode = async (image, slot) => {
  if (!GLTFPACK) return image.webp({ quality: slot === "Normal" ? Math.max(QUALITY, 90) : QUALITY }).toBuffer();
  const png = await image.png({ compressionLevel: 1 }).toBuffer();
  // Only colours: the other maps hold data, which a shift would change.
  return CORRECT && (slot === "BaseColor" || slot === "Emissive") ? corrected(png, slot) : png;
};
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
    const size = [blocks(width * scale), blocks(height * scale)];
    // One file beside the tiles, which every tile names: WebP, or KTX2.
    images.set(slot, { uri: await sharedImage(texture, slot, size) });
  }
  return { images, uv: null, shrink: Math.max(1, Math.max(fullWidth, fullHeight) / side) };
}

const resized = (texture, [width, height]) => sharp(texture.getImage(), { limitInputPixels: false }).resize(width, height, { fit: "fill" });

// A texture taken whole, at one size: written once (textures/, beside the
// levels' folders), its path the same for every tile that uses it.
const sharedImages = new Map();
let sharedPixels = 0;
function sharedImage(texture, slot, size) {
  const key = `${root.listTextures().indexOf(texture)}/${slot}/${size.join("x")}`;
  if (!sharedImages.has(key)) {
    const uri = `textures/${String(sharedImages.size).padStart(4, "0")}.${GLTFPACK ? "ktx2" : "webp"}`;
    const bytes = encode(resized(texture, size), slot);
    sharedImages.set(key, (GLTFPACK ? bytes.then((png) => packImage(png, slot, uri)) : bytes).then((bytes) => {
      files[uri] = new Uint8Array(bytes);
      sharedPixels += size[0] * size[1];
      return uri;
    }));
  }
  return sharedImages.get(key);
}

// A tile's GLB with its shared textures as outside images: a stand-in
// image of one pixel (named "shared:<path>") written in, its place in the
// JSON given the path from the tile's folder ("../textures/...").
const STAND_IN = new Uint8Array(await sharp({ create: { width: 1, height: 1, channels: 4, background: { r: 128, g: 128, b: 128, alpha: 1 } } }).png().toBuffer());
const glbJson = (glb) => {
  const length = new DataView(glb.buffer, glb.byteOffset, glb.byteLength).getUint32(12, true);
  return JSON.parse(new TextDecoder().decode(glb.subarray(20, 20 + length)));
};

// A GLB with another JSON chunk, its binary chunk as it was.
function withJson(glb, json) {
  const jsonLength = new DataView(glb.buffer, glb.byteOffset, glb.byteLength).getUint32(12, true);
  let text = new TextEncoder().encode(JSON.stringify(json));
  const padded = new Uint8Array((text.length + 3) & ~3).fill(0x20);
  padded.set(text);
  text = padded;
  const rest = glb.subarray(20 + jsonLength);
  const out = new Uint8Array(20 + text.length + rest.length);
  const header = new DataView(out.buffer);
  out.set(glb.subarray(0, 12));
  header.setUint32(8, out.length, true);
  header.setUint32(12, text.length, true);
  header.setUint32(16, 0x4e4f534a, true);
  out.set(text, 20);
  out.set(rest, 20 + text.length);
  return out;
}

// The first image of a GLB, its bytes (in the binary chunk).
function firstImage(glb) {
  const json = glbJson(glb);
  const jsonLength = new DataView(glb.buffer, glb.byteOffset, glb.byteLength).getUint32(12, true);
  const bin = glb.subarray(20 + jsonLength + 8);
  const image = json.images?.[0];
  const view = json.bufferViews?.[image?.bufferView];
  if (!view || (view.buffer || 0) !== 0) throw new Error("gltfpack wrote no image in its binary chunk");
  return bin.slice(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
}

// gltfpack on an image alone (a triangle that shows it, in the slot it is
// for: normal maps are UASTC), its KTX2.
async function packImage(png, slot, name) {
  const document = new Document().setLogger(quiet);
  const buffer = document.createBuffer();
  const accessor = (type, array) => document.createAccessor().setType(type).setArray(array).setBuffer(buffer);
  const material = document.createMaterial("image");
  material[`set${slot}Texture`](document.createTexture("image").setImage(new Uint8Array(png)).setMimeType("image/png"));
  const prim = document.createPrimitive()
    .setAttribute("POSITION", accessor("VEC3", new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0])))
    .setAttribute("NORMAL", accessor("VEC3", new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1])))
    .setAttribute("TEXCOORD_0", accessor("VEC2", new Float32Array([0, 0, 1, 0, 0, 1])))
    .setMaterial(material);
  document.createScene().addChild(document.createNode().setMesh(document.createMesh().addPrimitive(prim)));
  const out = await gltfpack(await io.writeBinary(document), `image-${name}`, ["-tc", ...(UASTC || slot === "Normal" ? ["-tu"] : [])]);
  return firstImage(out);
}

// --etc1s-correct: the image less the colour ETC1S adds on average at its
// brightness (encoded once and read back): the mean error of each channel
// in 16 bands of luma, a band with too few pixels taken as none, at most
// 24 levels, between the bands' middles interpolated. Only that steady
// shift (dark colours towards purple): the error of each pixel is block
// noise, which taken off whole the second encoding does not cancel but
// doubles (on Pagoda, the PSNR 3 dB lower).
const CORRECT_BANDS = 16;
const CORRECT_MIN_PIXELS = 256;
async function corrected(png, slot) {
  const ktx2 = await packImage(png, slot, `correct-${correctedCount++}`);
  const decoded = await ktx2Pixels(ktx2, "correction");
  const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  if (decoded.width !== info.width || decoded.height !== info.height) return png;
  const luma = (i) => 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
  const sums = new Float64Array(CORRECT_BANDS * 3);
  const counts = new Float64Array(CORRECT_BANDS);
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0) continue;
    const band = Math.min(CORRECT_BANDS - 1, Math.floor((luma(i) * CORRECT_BANDS) / 256));
    counts[band] += 1;
    for (let c = 0; c < 3; c += 1) sums[band * 3 + c] += data[i + c] - decoded.data[i + c];
  }
  const bias = new Float64Array(CORRECT_BANDS * 3);
  for (let band = 0; band < CORRECT_BANDS; band += 1) {
    if (counts[band] < CORRECT_MIN_PIXELS) continue;
    for (let c = 0; c < 3; c += 1) bias[band * 3 + c] = Math.max(-24, Math.min(24, sums[band * 3 + c] / counts[band]));
  }
  if (bias.every((value) => Math.abs(value) < 0.5)) return png;
  const out = Buffer.from(data);
  for (let i = 0; i < out.length; i += 4) {
    const at = Math.max(0, Math.min(CORRECT_BANDS - 1, (luma(i) * CORRECT_BANDS) / 256 - 0.5));
    const low = Math.floor(at);
    const high = Math.min(CORRECT_BANDS - 1, low + 1);
    const t = at - low;
    for (let c = 0; c < 3; c += 1) {
      const shift = bias[low * 3 + c] * (1 - t) + bias[high * 3 + c] * t;
      out[i + c] = Math.max(0, Math.min(255, Math.round(data[i + c] + shift)));
    }
  }
  return sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } }).png({ compressionLevel: 1 }).toBuffer();
}
let correctedCount = 0;

// A tile packed by gltfpack: its shared textures (taken out before, kept
// in its materials' extras, `oneShared`) linked in as outside KTX2 images.
const SLOT_PATHS = {
  BaseColor: ["pbrMetallicRoughness", "baseColorTexture"],
  MetallicRoughness: ["pbrMetallicRoughness", "metallicRoughnessTexture"],
  Normal: [null, "normalTexture"],
  Occlusion: [null, "occlusionTexture"],
  Emissive: [null, "emissiveTexture"],
};
function linkSharedKtx2(glb) {
  const json = glbJson(glb);
  let changed = false;
  for (const material of json.materials || []) {
    const shared = material.extras?.oneShared;
    if (!shared) continue;
    for (const [slot, link] of Object.entries(shared)) {
      json.images ??= [];
      json.textures ??= [];
      json.samplers ??= [];
      const image = json.images.push({ uri: `../${link.uri}`, mimeType: "image/ktx2", name: basename(link.uri) }) - 1;
      const sampler = json.samplers.push({ wrapS: link.wrapS, wrapT: link.wrapT }) - 1;
      const texture = json.textures.push({ sampler, extensions: { KHR_texture_basisu: { source: image } } }) - 1;
      const info = { index: texture, ...(link.texCoord ? { texCoord: link.texCoord } : {}), ...(link.extra || {}) };
      if (link.transform) {
        info.extensions = { KHR_texture_transform: link.transform };
        json.extensionsUsed = [...new Set([...(json.extensionsUsed || []), "KHR_texture_transform"])];
      }
      const [parent, key] = SLOT_PATHS[slot];
      if (parent) (material[parent] ??= {})[key] = info;
      else material[key] = info;
    }
    delete material.extras.oneShared;
    if (!Object.keys(material.extras).length) delete material.extras;
    changed = true;
  }
  if (!changed) return glb;
  json.extensionsUsed = [...new Set([...(json.extensionsUsed || []), "KHR_texture_basisu"])];
  json.extensionsRequired = [...new Set([...(json.extensionsRequired || []), "KHR_texture_basisu"])];
  return withJson(glb, json);
}

function linkSharedImages(glb) {
  const json = glbJson(glb);
  let changed = false;
  for (const image of json.images || []) {
    if (!image.name?.startsWith("shared:")) continue;
    image.uri = `../${image.name.slice("shared:".length)}`;
    image.name = basename(image.uri);
    delete image.bufferView;
    delete image.mimeType;
    changed = true;
  }
  if (!changed) return glb;
  return withJson(glb, json);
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
async function gltfpack(bytes, uri, flags) {
  const name = uri.replace(/\W/g, "-");
  const from = join(work, `${name}.in.glb`);
  const to = join(work, `${name}.glb`);
  writeFileSync(from, bytes);
  try {
    await promisify(execFile)(GLTFPACK, ["-i", from, "-o", to, ...flags]);
    return new Uint8Array(readFileSync(to));
  } catch (error) {
    throw new Error(`gltfpack on ${uri}: ${`${error.stdout || ""}${error.stderr || ""}`.trim() || error.message}`);
  } finally {
    rmSync(from, { force: true });
    rmSync(to, { force: true });
  }
}
// A tile: UV at 16 bits (12, its default, are a whole pixel of a 4096 px
// atlas). One with shared textures (taken out, `shared`): its extras and
// its texture coordinates kept, as floats - no texture of its own to
// carry their dequantization.
async function packTile(bytes, uri, shared) {
  const flags = ["-cc", "-km", "-vp", "16", ...(shared ? ["-ke", "-kv", "-vtf"] : ["-vt", "16"]), "-tc", ...(UASTC ? ["-tu"] : ["-tu", "normal"]), "-tj", "2"];
  const packed = await gltfpack(bytes, `tile ${uri}`, flags);
  return shared ? linkSharedKtx2(packed) : packed;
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

  let sharedInTile = false;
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
        if (image.uri) continue;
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
        // gltfpack: a shared texture is not in the tile it packs, but in
        // its material's extras (linkSharedKtx2).
        if (image.uri && GLTFPACK) {
          const { info } = slotsOf(materials[id]).find((entry) => entry.slot === slot);
          const transform = info.getExtension("KHR_texture_transform");
          const extras = material.getExtras() || {};
          extras.oneShared = {
            ...extras.oneShared,
            [slot]: {
              uri: image.uri,
              wrapS: info.getWrapS(),
              wrapT: info.getWrapT(),
              texCoord: info.getTexCoord(),
              ...(slot === "Normal" ? { extra: { scale: materials[id].getNormalScale() } } : {}),
              ...(slot === "Occlusion" ? { extra: { strength: materials[id].getOcclusionStrength() } } : {}),
              ...(transform ? { transform: { offset: transform.getOffset(), scale: transform.getScale(), rotation: transform.getRotation() } } : {}),
            },
          };
          material.setExtras(extras);
          material[`set${slot}Texture`](null);
          sharedInTile = true;
          continue;
        }
        material[`set${slot}Texture`](image.uri
          ? document.createTexture(`shared:${image.uri}`).setImage(STAND_IN).setMimeType("image/png")
          : document.createTexture(`${materials[id].getName() || id}-${slot}`).setImage(new Uint8Array(image)).setMimeType(IMAGE_TYPE));
        if (textures.uv) material[`get${slot}TextureInfo`]().setWrapS(CLAMP).setWrapT(CLAMP);
      }
      prim.setMaterial(material);
    }
    mesh.addPrimitive(prim);
  }
  if (!GLTFPACK) document.createExtension(EXTTextureWebP).setRequired(true);
  await document.transform(prune({ keepSolidTextures: true }), ...(GLTFPACK ? [] : [meshopt({ encoder: MeshoptEncoder, level: "medium", quantizePosition: 16, quantizationVolume: "scene" })]));
  const plain = linkSharedImages(await io.writeBinary(document));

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
  if (GLTFPACK) await queue(async () => finish(await packTile(plain, uri, sharedInTile)));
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
if (sharedImages.size) console.log(`  textures taken whole, once each beside the tiles: ${sharedImages.size} file(s), ${(sharedPixels / 1e6).toFixed(1)} Mpx`);
if (wholeTextures && leafPixels > modelPixels * 2) {
  console.warn(`warning: the leaves hold the model's textures ${(leafPixels / modelPixels).toFixed(1)} times over: the viewer may run out of memory for the finest tiles. Larger tiles (--triangles) copy them less; scripts/one-shell.mjs may suit this model better.`);
}
console.log(`done in ${seconds()}`);
