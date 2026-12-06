#!/usr/bin/env node
// Levels of detail that refine one another, for a .one4d
// (docs/one-format.md, "Levels that refine"): a coarse GLB, then for each
// finer level only the vertices it adds and its triangles (.oneref,
// viewer/one/one-refine.js), the last one with the full-size textures.
// The full model is never written again whole: the viewer reads the
// coarse level, shows it, and grows it.
//
//   node scripts/one-refine.mjs model.glb -o model.one4d [--levels 0.02,0.2] \
//       [--error 0.02] [--texture 256] [--sloppy] [--title "..."] [--store]
//   node scripts/one-refine.mjs model.glb --out folder/
//       one.json and the levels in a folder, for one-pack.mjs pack folder/
//   node scripts/one-refine.mjs model.glb --clusters -o model.one4d
//       Meshlets: the finer level a cluster hierarchy (.onemesh,
//       viewer/one/one-clusters.js) the viewer reads by the camera, region
//       by region - not the whole model at once. The coarse level is a cut
//       of the hierarchy with the --levels share of the triangles.
//   node scripts/one-refine.mjs model.glb --clusters-above 1000000 -o model.one4d
//       Meshlets for a model of at least that many triangles, else levels
//       that refine (the upload worker's choice, worker/one4d_build.py).
//   --position-bits 16, --normal-bits 8: the meshlets' vertices quantized
//       (positions on one grid over the model's largest side, by default
//       16 bits or finer for very short edges; octahedral normals).
//   --float: the coarse level's (and the refinements') vertices as floats,
//       not quantized (KHR_mesh_quantization, below).
//
// --levels: the share of the triangles of each level before the full
// model, coarsest first (default 0.05: two levels). --error: the most the
// simplifier may move the surface, as a share of the model's size (default
// 0.02); it may collapse across texture seams (meshoptimizer's
// "Permissive"), else a textured model stops far above the share.
// --texture: the textures of the levels before the last, in px (WebP).
// --sloppy: meshoptimizer's sloppy simplifier (scans, photogrammetry).
// Textures: PNG, JPEG, WebP made small as WebP; KTX2 keeps its own
// smaller mip levels in the coarse level (no encoder needed).
//
// Each level's geometricError (in the model's units) goes into one.json:
// the viewer takes the coarsest level whose error stays under 4 px.

import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTMeshoptCompression, KHRMeshQuantization } from "@gltf-transform/extensions";
import { dequantize, getBounds, prune, textureCompress, weld } from "@gltf-transform/functions";
import { MeshoptClusterizer, MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import { FACE_NONE, MAX_VERTICES, buildClusterHierarchy, clusterEncodings, cutAt } from "./one-clusters-build.mjs";
import sharp from "sharp";
import { mkdirSync, writeFileSync } from "node:fs";
import { read as readKtx2, write as writeKtx2 } from "three/examples/jsm/libs/ktx-parse.module.js";
import { basename, dirname, join, resolve } from "node:path";
import { deflateRawSync } from "node:zlib";
import { ONE_FORMAT, ONE_VERSION, writeOneContainer } from "../viewer/one/one-container.js";
import { REFINE_EXTENSION, writeRefinement } from "../viewer/one/one-refine.js";
import { CLUSTERS_EXTENSION, writeClusters } from "../viewer/one/one-clusters.js";

function usage(message) {
  if (message) console.error(`one-refine: ${message}\n`);
  console.error("usage: node scripts/one-refine.mjs model.glb (-o model.one4d | --out folder/) [--levels 0.05] [--error 0.01] [--texture 256] [--sloppy] [--title ...] [--store]");
  process.exit(message ? 2 : 0);
}

const args = process.argv.slice(2);
const flags = new Set(["--sloppy", "--store", "--clusters", "--float"]);
const options = { _: [] };
for (let i = 0; i < args.length; i += 1) {
  const arg = args[i];
  if (flags.has(arg)) options[arg.slice(2)] = true;
  else if (arg.startsWith("-")) {
    if (args[i + 1] === undefined) usage(`${arg} needs a value`);
    options[{ "-o": "output" }[arg] || arg.replace(/^-+/, "")] = args[(i += 1)];
  } else options._.push(arg);
}
const [input] = options._;
if (!input || (!options.output && !options.out)) usage(input ? "give -o file.one4d or --out folder/" : "no model given");
let ratios = String(options.levels ?? "0.05").split(",").map(Number);
if (!ratios.length || ratios.some((ratio) => !(ratio > 0 && ratio < 1)) || ratios.some((ratio, index) => index && ratio <= ratios[index - 1])) {
  usage("--levels: shares between 0 and 1, growing (e.g. 0.02,0.2)");
}
const maxError = Number(options.error ?? 0.02);
const textureSize = Number(options.texture ?? 256);
let levelCount = ratios.length + 1;
const COARSE_TRIANGLES = 50_000;

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready, MeshoptClusterizer.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  "meshopt.decoder": MeshoptDecoder,
  "meshopt.encoder": MeshoptEncoder,
});
const started = Date.now();
const document = await io.read(input);
// Plain float vertices (the viewer appends to what it decoded), shared
// vertices merged (the simplifier needs them), no unused data.
await document.transform(dequantize(), weld(), prune());
const root = document.getRoot();
for (const name of ["EXT_meshopt_compression", "KHR_draco_mesh_compression", "KHR_mesh_quantization"]) {
  root.listExtensionsUsed().find((extension) => extension.extensionName === name)?.dispose();
}
// The full model's bounds (its scene's space): the coarse level is
// smaller, and the viewer places the model by these (one.json, `bounds`).
const sceneOfModel = root.getDefaultScene() || root.listScenes()[0];
const fullBounds = sceneOfModel ? getBounds(sceneOfModel) : null;
const round = (value) => Number(value.toPrecision(7));
const bounds = fullBounds && fullBounds.min.every(Number.isFinite) && fullBounds.max.every(Number.isFinite)
  ? { min: fullBounds.min.map(round), max: fullBounds.max.map(round) }
  : null;
// --clusters-above: meshlets only for a model that large.
if (options["clusters-above"] !== undefined && !options.clusters) {
  const limit = Number(options["clusters-above"]);
  if (!(limit >= 0)) usage("--clusters-above needs a number of triangles");
  let count = 0;
  for (const mesh of root.listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      if (prim.getMode() !== 4) continue;
      count += (prim.getIndices()?.getCount() ?? prim.getAttribute("POSITION")?.getCount() ?? 0) / 3;
    }
  }
  options.clusters = count >= limit;
  console.log(`${Math.round(count)} triangles: ${options.clusters ? "meshlets" : "levels that refine"}`);
}
if (options.clusters) {
  ratios = ratios.slice(0, 1);
  levelCount = 2;
}

// The largest scale a mesh is drawn at (its nodes' world matrices): its
// simplification error in the file's units.
function meshScale(mesh) {
  let scale = 0;
  for (const node of root.listNodes()) {
    if (node.getMesh() !== mesh) continue;
    const m = node.getWorldMatrix();
    scale = Math.max(scale, Math.hypot(m[0], m[1], m[2]), Math.hypot(m[4], m[5], m[6]), Math.hypot(m[8], m[9], m[10]));
  }
  return scale || 1;
}

// Every triangle list: its levels' indices (coarsest first, each made from
// the next finer, so a coarser level uses a subset of its vertices), the
// vertices put in the order the levels first use them.
const levelErrors = new Array(levelCount).fill(0);
const refinements = Array.from({ length: levelCount - 1 }, () => ({ primitives: [], images: [] }));
let primitiveId = 0;
const triangles = new Array(levelCount).fill(0);
for (const mesh of options.clusters ? [] : root.listMeshes()) {
  const scale = meshScale(mesh);
  for (const prim of mesh.listPrimitives()) {
    const position = prim.getAttribute("POSITION");
    const indices = prim.getIndices();
    // Only triangle lists without morph targets; others stay whole in the
    // coarsest level.
    if (!position || !indices || prim.getMode() !== 4 || prim.listTargets().length) continue;
    const vertexCount = position.getCount();
    const positions = new Float32Array(vertexCount * 3);
    const element = [0, 0, 0];
    for (let i = 0; i < vertexCount; i += 1) positions.set(position.getElement(i, element), i * 3);
    const full = Uint32Array.from(indices.getArray());
    const levels = new Array(levelCount);
    levels[levelCount - 1] = full;
    const modelScale = MeshoptSimplifier.getScale(positions, 3) * scale;
    for (let level = levelCount - 2; level >= 0; level -= 1) {
      const finer = levels[level + 1];
      const target = Math.max(3, Math.floor((full.length * ratios[level]) / 3) * 3);
      const [result, error] = options.sloppy
        ? MeshoptSimplifier.simplifySloppy(finer, positions, 3, null, target, maxError)
        : MeshoptSimplifier.simplify(finer, positions, 3, target, maxError, ["Permissive"]);
      levels[level] = result.length >= 3 ? result : finer;
      levelErrors[level] = Math.max(levelErrors[level], error * modelScale);
    }
    // New order: the coarsest level's vertices first, then each level's new ones.
    const remap = new Int32Array(vertexCount).fill(-1);
    const order = [];
    const counts = levels.map((list) => {
      for (const index of list) {
        if (remap[index] < 0) {
          remap[index] = order.length;
          order.push(index);
        }
      }
      return order.length;
    });
    levels.forEach((list, level) => (triangles[level] += list.length / 3));
    const id = primitiveId++;
    const indexArray = (list, count) => {
      const out = count > 65535 ? new Uint32Array(list.length) : new Uint16Array(list.length);
      for (let i = 0; i < list.length; i += 1) out[i] = remap[list[i]];
      return out;
    };
    const attributes = {};
    for (const semantic of prim.listSemantics()) {
      const accessor = prim.getAttribute(semantic);
      const source = accessor.getArray();
      const itemSize = accessor.getElementSize();
      const sorted = new source.constructor(order.length * itemSize);
      order.forEach((from, to) => sorted.set(source.subarray(from * itemSize, (from + 1) * itemSize), to * itemSize));
      attributes[semantic] = { sorted, itemSize, normalized: accessor.getNormalized() };
      // The coarsest level's vertices: a new accessor (others may share the old one).
      prim.setAttribute(semantic, document.createAccessor().setType(accessor.getType()).setArray(sorted.slice(0, counts[0] * itemSize))
        .setNormalized(accessor.getNormalized()).setBuffer(accessor.getBuffer()));
    }
    prim.setIndices(document.createAccessor().setType("SCALAR").setArray(indexArray(levels[0], counts[0])).setBuffer(indices.getBuffer()));
    prim.setExtras({ ...prim.getExtras(), oneRefine: id });
    for (let level = 1; level < levelCount; level += 1) {
      const start = counts[level - 1];
      const count = counts[level];
      refinements[level - 1].primitives.push({
        id,
        start,
        count,
        attributes: Object.fromEntries(Object.entries(attributes).map(([name, { sorted, itemSize }]) => [name, sorted.slice(start * itemSize, count * itemSize)])),
        itemSizes: Object.fromEntries(Object.entries(attributes).map(([name, { itemSize }]) => [name, itemSize])),
        normalized: Object.fromEntries(Object.entries(attributes).map(([name, { normalized }]) => [name, normalized])),
        indices: indexArray(levels[level], count),
      });
    }
  }
}
// --clusters: every triangle list (without skin or morph targets) as a
// cluster hierarchy; the coarse level the cut, the same error everywhere,
// with ratios[0] of the triangles.
const clusterParts = [];
if (options.clusters) {
  for (const mesh of root.listMeshes()) {
    const scale = meshScale(mesh);
    for (const prim of mesh.listPrimitives()) {
      const position = prim.getAttribute("POSITION");
      const indices = prim.getIndices();
      const semantics = prim.listSemantics();
      if (!position || !indices || prim.getMode() !== 4 || prim.listTargets().length || semantics.some((name) => /^(JOINTS|WEIGHTS)_/.test(name))) continue;
      const count = position.getCount();
      const attributes = semantics.map((name) => {
        const accessor = prim.getAttribute(name);
        const itemSize = accessor.getElementSize();
        const data = new Float32Array(count * itemSize);
        const element = new Array(itemSize).fill(0);
        for (let i = 0; i < count; i += 1) data.set(accessor.getElement(i, element), i * itemSize);
        return { name, itemSize, data, type: accessor.getType() };
      });
      const positions = attributes.find((attribute) => attribute.name === "POSITION").data;
      const hierarchy = buildClusterHierarchy(positions, Uint32Array.from(indices.getArray()), { MeshoptClusterizer, MeshoptSimplifier });
      clusterParts.push({ id: clusterParts.length, prim, attributes, hierarchy, scale, buffer: indices.getBuffer(), indices: indices.getArray() });
    }
  }
  const trianglesOf = (list) => list.reduce((sum, cluster) => sum + cluster.indices.length / 3, 0);
  const full = clusterParts.reduce((sum, part) => sum + trianglesOf(part.hierarchy.clusters.filter((cluster) => cluster.producer < 0)), 0);
  const cutTriangles = (error) => clusterParts.reduce((sum, part) => sum + trianglesOf(cutAt(part.hierarchy, error / part.scale)), 0);
  // Without --levels: 5% of the triangles, at most COARSE_TRIANGLES - the
  // coarse level is read whole before anything shows.
  if (options.levels === undefined) ratios[0] = Math.min(ratios[0], COARSE_TRIANGLES / Math.max(1, full));
  let low = 0;
  let high = Math.max(1e-9, ...clusterParts.flatMap((part) => part.hierarchy.groups.map((group) => group.error * part.scale)));
  for (let i = 0; i < 50; i += 1) {
    const middle = (low + high) / 2;
    if (cutTriangles(middle) > full * ratios[0]) low = middle;
    else high = middle;
  }
  levelErrors[0] = high;
  triangles[0] = cutTriangles(high);
  triangles[1] = full;
  // The coarse level's triangle lists: the cut's clusters, their vertices.
  for (const part of clusterParts) {
    const cut = cutAt(part.hierarchy, high / part.scale);
    const remap = new Map();
    const list = [];
    for (const cluster of cut) for (const v of cluster.indices) {
      if (!remap.has(v)) remap.set(v, remap.size);
      list.push(remap.get(v));
    }
    const order = [...remap.keys()];
    for (const attribute of part.attributes) {
      const data = new Float32Array(order.length * attribute.itemSize);
      order.forEach((from, to) => data.set(attribute.data.subarray(from * attribute.itemSize, (from + 1) * attribute.itemSize), to * attribute.itemSize));
      part.prim.setAttribute(attribute.name, document.createAccessor().setType(attribute.type).setArray(data).setBuffer(part.buffer));
    }
    part.prim.setIndices(document.createAccessor().setType("SCALAR").setArray(order.length > 65535 ? Uint32Array.from(list) : Uint16Array.from(list)).setBuffer(part.buffer));
    part.prim.setExtras({ ...part.prim.getExtras(), oneRefine: part.id });
  }
}
// The vertices quantized (KHR_mesh_quantization), the coarse level's and
// the refinements' that append to them alike - so a mesh's grid is that of
// its full vertices, not of the coarse level's. Positions: 16-bit on one
// grid a mesh (1/65535 of its largest side), placed by its nodes (their
// scale and translation take the grid's; their children's get the
// inverse, so nothing else moves). Normals and tangents 8-bit, texture
// coordinates 16-bit when within 0..1; colours and the rest as they are.
// A mesh with morph targets, a skin, a camera on its node or an animated
// node stays as it is; so do the positions of meshlets (the .onemesh
// streams its own, in the mesh's space).
let quantized = 0;
if (!options.float) {
  const refined = new Map();
  refinements.forEach((refinement) => refinement.primitives.forEach((entry) => {
    if (!refined.has(entry.id)) refined.set(entry.id, []);
    refined.get(entry.id).push(entry);
  }));
  const animated = new Set(root.listAnimations().flatMap((animation) => animation.listChannels().map((channel) => channel.getTargetNode())));
  const isFloat = (array) => array instanceof Float32Array;
  // Every array a primitive's attribute has: the coarse level's, then the refinements'.
  const arraysOf = (prim, semantic) => [
    prim.getAttribute(semantic)?.getArray(),
    ...(refined.get(prim.getExtras()?.oneRefine) || []).map((entry) => entry.attributes[semantic]),
  ].filter(Boolean);
  const setArrays = (prim, semantic, convert, normalized) => {
    const accessor = prim.getAttribute(semantic);
    accessor.setArray(convert(accessor.getArray())).setNormalized(normalized);
    for (const entry of refined.get(prim.getExtras()?.oneRefine) || []) {
      if (!entry.attributes[semantic]) continue;
      entry.attributes[semantic] = convert(entry.attributes[semantic]);
      entry.normalized[semantic] = normalized;
    }
  };
  const unit = (Type, max) => (array) => Type.from(array, (value) => Math.max(-max, Math.min(max, Math.round(value * max))));
  for (const mesh of root.listMeshes()) {
    const prims = mesh.listPrimitives();
    const nodes = root.listNodes().filter((node) => node.getMesh() === mesh);
    if (prims.some((prim) => prim.listTargets().length || prim.listSemantics().some((name) => /^(JOINTS|WEIGHTS)_/.test(name)))) continue;
    if (nodes.some((node) => node.getSkin() || node.getCamera() || animated.has(node) || node.listChildren().some((child) => animated.has(child)))) continue;
    let done = false;
    for (const prim of prims) {
      for (const semantic of prim.listSemantics()) {
        const arrays = arraysOf(prim, semantic);
        if (!arrays.every(isFloat)) continue;
        if (semantic === "NORMAL" || semantic === "TANGENT") {
          setArrays(prim, semantic, unit(Int8Array, 127), true);
          done = true;
        } else if (/^TEXCOORD_\d+$/.test(semantic) && arrays.every((array) => array.every((value) => value >= 0 && value <= 1))) {
          setArrays(prim, semantic, unit(Uint16Array, 65535), true);
          done = true;
        }
      }
    }
    // Positions: one grid for the mesh, not for meshlets (streamed in the
    // mesh's own space) and not without a node to place it.
    const positions = prims.flatMap((prim) => arraysOf(prim, "POSITION"));
    if (!options.clusters && nodes.length && positions.length && positions.every(isFloat)) {
      const min = [Infinity, Infinity, Infinity];
      const max = [-Infinity, -Infinity, -Infinity];
      for (const array of positions) {
        for (let i = 0; i < array.length; i += 3) {
          for (let k = 0; k < 3; k += 1) {
            if (array[i + k] < min[k]) min[k] = array[i + k];
            if (array[i + k] > max[k]) max[k] = array[i + k];
          }
        }
      }
      const side = Math.max(max[0] - min[0], max[1] - min[1], max[2] - min[2]);
      if (Number.isFinite(side)) {
        const step = side > 0 ? side / 65535 : 1;
        const grid = (array) => Uint16Array.from(array, (value, i) => Math.max(0, Math.min(65535, Math.round((value - min[i % 3]) / step))));
        for (const prim of prims) if (prim.getAttribute("POSITION")) setArrays(prim, "POSITION", grid, false);
        // node * translate(min) * scale(step): rotation kept, the scale and
        // the translation taking the grid's; children the inverse.
        for (const node of nodes) {
          const [t, r, sc] = [node.getTranslation(), node.getRotation(), node.getScale()];
          const local = rotate(r, [sc[0] * min[0], sc[1] * min[1], sc[2] * min[2]]);
          node.setTranslation([t[0] + local[0], t[1] + local[1], t[2] + local[2]]);
          node.setScale([sc[0] * step, sc[1] * step, sc[2] * step]);
          for (const child of node.listChildren()) {
            const ct = child.getTranslation();
            const cs = child.getScale();
            child.setTranslation([(ct[0] - min[0]) / step, (ct[1] - min[1]) / step, (ct[2] - min[2]) / step]);
            child.setScale([cs[0] / step, cs[1] / step, cs[2] / step]);
          }
        }
        done = true;
      }
    }
    if (done) quantized += 1;
  }
  if (quantized) document.createExtension(KHRMeshQuantization).setRequired(true);
}

// A vector turned by a unit quaternion [x, y, z, w].
function rotate([x, y, z, w], [vx, vy, vz]) {
  const tx = 2 * (y * vz - z * vy);
  const ty = 2 * (z * vx - x * vz);
  const tz = 2 * (x * vy - y * vx);
  return [vx + w * tx + (y * tz - z * ty), vy + w * ty + (z * tx - x * tz), vz + w * tz + (x * ty - y * tx)];
}

await document.transform(prune());

// The textures: small in the coarse GLB, full size in the last refinement
// - those bigger than the small ones. PNG, JPEG, WebP: made small as WebP;
// KTX2: its own smaller mip levels kept (trimKtx2), nothing encoded again.
const originals = root.listTextures().map((texture, id) => {
  texture.setExtras({ ...texture.getExtras(), oneRefine: id });
  return { texture, id, image: texture.getImage(), mimeType: texture.getMimeType() };
});
for (const { texture, id, image, mimeType } of originals) {
  if (!image || mimeType !== "image/ktx2") continue;
  const small = trimKtx2(image, textureSize);
  if (!small) {
    console.warn(`  texture ${id} (KTX2 without mip levels): kept full size in the coarse level`);
    continue;
  }
  texture.setImage(small);
  refinements[levelCount - 2].images.push({ id, data: new Uint8Array(image), mimeType });
}
await document.transform(textureCompress({ encoder: sharp, targetFormat: "webp", resize: [textureSize, textureSize], quality: 75, formats: /^image\/(png|jpeg|webp)$/ }));
for (const { texture, id, image, mimeType } of originals) {
  if (!image || mimeType === "image/ktx2") continue;
  if (!/^image\/(png|jpeg|webp)$/.test(mimeType)) {
    console.warn(`  texture ${id} (${mimeType}): kept full size in the coarse level`);
    continue;
  }
  if (texture.getImage() === image) continue;
  const [before, after] = await Promise.all([sharp(image).metadata(), sharp(texture.getImage()).metadata()]);
  if (before.width * before.height <= after.width * after.height) continue;
  refinements[levelCount - 2].images.push({ id, data: new Uint8Array(image), mimeType });
}

// A KTX2 image with only its mip levels of at most `size` px (the levels,
// and BasisLZ's image descriptors, from the first that small on): the
// same encoding, a fraction of the bytes. null when it has no such level.
function trimKtx2(bytes, size) {
  const container = readKtx2(bytes);
  const largest = Math.max(container.pixelWidth, container.pixelHeight);
  let skip = 0;
  while ((largest >> skip) > size) skip += 1;
  if (skip === 0) return null;
  if (skip >= container.levels.length) return null;
  const images = Math.max(1, container.layerCount) * container.faceCount * Math.max(1, container.pixelDepth);
  container.levels = container.levels.slice(skip);
  container.levelCount = container.levels.length;
  container.pixelWidth = Math.max(1, container.pixelWidth >> skip);
  container.pixelHeight = Math.max(1, container.pixelHeight >> skip);
  if (container.pixelDepth) container.pixelDepth = Math.max(1, container.pixelDepth >> skip);
  if (container.globalData?.imageDescs) container.globalData.imageDescs = container.globalData.imageDescs.slice(skip * images);
  return writeKtx2(container);
}

// The .onemesh of the cluster hierarchies: the groups of every triangle
// list in one table, coarsest first; the clusters going into none first,
// then each group's inputs together - one range per group.
function clusterFile(parts, images) {
  // The vertices quantized (--position-bits, --normal-bits); a group's
  // sphere a step larger, to hold the vertices where they land.
  const encodings = clusterEncodings(parts, { positionBits: options["position-bits"], normalBits: Number(options["normal-bits"] ?? 8) });
  // Coarsest level first (the depth of a group: how many groups lie below
  // it), and within a level in space order - groups wanted together are
  // near each other in the file, read in one range.
  const depths = new Map();
  const depthOf = (part, g) => {
    const key = `${part.id}:${g}`;
    if (!depths.has(key)) {
      const below = part.hierarchy.groups[g].inputs.map((c) => part.hierarchy.clusters[c].producer).filter((h) => h >= 0);
      depths.set(key, below.length ? 1 + Math.max(...below.map((h) => depthOf(part, h))) : 0);
    }
    return depths.get(key);
  };
  const entries = parts.flatMap((part) => part.hierarchy.groups.map((group, index) => ({ part, index, depth: depthOf(part, index), centre: group.sphere })));
  const min = [0, 1, 2].map((k) => Math.min(...entries.map((entry) => entry.centre[k])));
  const max = [0, 1, 2].map((k) => Math.max(...entries.map((entry) => entry.centre[k])));
  const morton = (p) => {
    let code = 0;
    const q = [0, 1, 2].map((k) => Math.min(1023, Math.max(0, Math.floor(((p[k] - min[k]) / ((max[k] - min[k]) || 1)) * 1024))));
    for (let bit = 9; bit >= 0; bit -= 1) for (let k = 0; k < 3; k += 1) code = code * 2 + ((q[k] >> bit) & 1);
    return code;
  };
  entries.forEach((entry) => { entry.code = morton(entry.centre); });
  const groupOrder = entries.sort((a, b) => b.depth - a.depth || a.code - b.code);
  const groupIndex = new Map(groupOrder.map((entry, index) => [`${entry.part.id}:${entry.index}`, index]));
  const globalGroup = (part, g) => (g < 0 ? -1 : groupIndex.get(`${part.id}:${g}`));
  const clusterEntry = (part, cluster) => {
    const stride = part.attributes.reduce((sum, attribute) => sum + attribute.itemSize, 0);
    const local = new Map();
    const indices = new Uint16Array(cluster.indices.length);
    cluster.indices.forEach((v, i) => {
      if (!local.has(v)) local.set(v, local.size);
      indices[i] = local.get(v);
    });
    const vertices = new Float32Array(local.size * stride);
    let at = 0;
    for (const v of local.keys()) {
      for (const attribute of part.attributes) {
        vertices.set(attribute.data.subarray(v * attribute.itemSize, (v + 1) * attribute.itemSize), at);
        at += attribute.itemSize;
      }
    }
    return {
      primitive: part.id,
      producer: globalGroup(part, cluster.producer),
      consumer: globalGroup(part, cluster.consumer),
      vertices,
      vertexCount: local.size,
      indices,
      ...(cluster.faces ? { faces: cluster.faces } : {}),
    };
  };
  const clusters = [];
  for (const part of parts) part.hierarchy.clusters.forEach((cluster) => { if (cluster.consumer < 0) clusters.push(clusterEntry(part, cluster)); });
  for (const { part, index } of groupOrder) {
    part.hierarchy.groups[index].inputs.forEach((c) => clusters.push(clusterEntry(part, part.hierarchy.clusters[c])));
  }
  // Each face of the full mesh: the first-level cluster holding it (what
  // annotations on the GLB's faces are found by).
  const faceMaps = parts.map((part) => new Uint32Array(part.indices.length / 3).fill(FACE_NONE));
  clusters.forEach((cluster, index) => {
    if (!cluster.faces) return;
    const map = faceMaps[cluster.primitive];
    for (const face of cluster.faces) if (face !== FACE_NONE) map[face] = index;
  });
  return writeClusters({
    primitives: parts.map((part, index) => ({ id: part.id, attributes: encodings.attributes[index], faceMap: faceMaps[index] })),
    groups: groupOrder.map(({ part, index }) => {
      const { error, sphere } = part.hierarchy.groups[index];
      return { error, sphere: [...sphere.slice(0, 3), sphere[3] + encodings.step] };
    }),
    clusters,
    images,
    maxVertices: MAX_VERTICES,
  }, MeshoptEncoder);
}

const stem = basename(input).replace(/\.(glb|gltf)$/i, "");
// The coarse level Meshopt-coded (its vertices quantized above, or floats
// with --float); the container deflates the rest.
document.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
const files = {};
files[`mesh/${stem}.coarse.glb`] = new Uint8Array(await io.writeBinary(document));
if (options.clusters) files[`mesh/${stem}.${CLUSTERS_EXTENSION}`] = clusterFile(clusterParts, refinements[0].images);
else {
  refinements.forEach((refinement, index) => {
    files[`mesh/${stem}.r${index + 1}.${REFINE_EXTENSION}`] = writeRefinement(refinement, MeshoptEncoder);
  });
}
const paths = Object.keys(files);
const lods = paths.map((path, level) => ({
  path,
  ...(level ? { refines: level - 1 } : {}),
  geometricError: Number(levelErrors[level].toPrecision(4)),
}));
const manifest = {
  format: ONE_FORMAT,
  version: ONE_VERSION,
  generator: "one-refine.mjs",
  created: new Date().toISOString(),
  ...(options.title ? { title: options.title } : {}),
  units: options.units || "m",
  upAxis: "Y",
  parts: [{ id: "model", kind: "mesh", role: "primary", ...(bounds ? { bounds } : {}), lods }],
};

const mb = (bytes) => `${(bytes / 1024 / 1024).toFixed(2)} MB`;
paths.forEach((path, level) => {
  if (level === 0 && quantized) console.log(`  quantized: ${quantized} mesh(es) (positions 16-bit, normals 8-bit)`);
  console.log(`  level ${level}: ${path} ${mb(files[path].byteLength)}, ${triangles[level]} triangles, error ${lods[level].geometricError}`);
});
if (options.out) {
  const folder = resolve(options.out);
  for (const [path, data] of Object.entries(files)) {
    mkdirSync(dirname(join(folder, path)), { recursive: true });
    writeFileSync(join(folder, path), data);
  }
  writeFileSync(join(folder, "one.json"), `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`${folder}: one.json and ${paths.length} levels`);
}
if (options.output) {
  const deflate = options.store ? null : (data) => new Uint8Array(deflateRawSync(data, { level: 9 }));
  const { bytes, problems } = await writeOneContainer(manifest, files, { deflate });
  problems.forEach((problem) => console.warn(`${problem.level}: ${problem.message}`));
  mkdirSync(dirname(resolve(options.output)), { recursive: true });
  writeFileSync(options.output, bytes);
  console.log(`${options.output}: ${mb(bytes.byteLength)}`);
}
console.log(`in ${((Date.now() - started) / 1000).toFixed(1)} s`);
