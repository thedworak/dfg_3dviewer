#!/usr/bin/env node
// A model split in two for a .one4d (docs/one-format.md): its outside - the
// triangles seen from outside the model - and its inside, loaded later
// (`load: "later"`). A triangle is outside when a ray from it (from its
// centre or three points nearer its corners, on both sides) leaves the
// model's box without hitting anything; textures only inside triangles use
// go with the inside.
//
//   node scripts/one-shell.mjs model.glb [--out dir] [--rays 32]
//     [--gltfpack /path/to/gltfpack] [--gltfpack-flags "-cc -kn -km -ke -vpf -vtf"]
//     [--texture-level 512] [--ring 1]
//
// --texture-level N: the outside also as <name>.shell.t<N>.gltf - the same
// geometry (the same .bin: read once for both) with its textures at N px
// (PNG, JPEG and WebP ones; KTX2 ones stay as they are): a level before
// the outside in full detail, which then adds only its sharp textures.
//     writes <dir>/<name>.shell.gltf and <dir>/<name>.inside.gltf, each
//     with its .bin, and their textures in <dir>/textures/, named by their
//     content: a texture both halves use is one file (pack the folder
//     with one-pack.mjs; the viewer reads a .gltf's files from the
//     container).
//
// Glass counts as a wall: what is seen through windows is inside. A mesh
// used by several nodes is outside where any of its copies is.

import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { meshopt, prune } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const index = args.indexOf(`--${name}`);
  return index >= 0 ? args[index + 1] : fallback;
};
const input = args.find((arg, index) => !arg.startsWith("--") && !args[index - 1]?.startsWith("--"));
if (!input) {
  console.error("usage: node scripts/one-shell.mjs model.glb [--out dir] [--rays 32]");
  process.exit(2);
}
const RAYS = Number(option("rays", 32));
const outDir = option("out", dirname(input));
// --gltfpack: each half packed by a native gltfpack (meshoptimizer) instead
// of glTF-Transform's Meshopt - tighter, as the model's own conversion
// (worker/optimize.py) packs. Its textures go back to the shared folder,
// named by their content. Add -tc to the flags for KTX2 textures.
const GLTFPACK = option("gltfpack", process.env.GLTFPACK_BIN || "");
const TEXTURE_LEVEL = Number(option("texture-level", 0));
// The flags the worker's conversion uses (worker/optimize.py).
const GLTFPACK_FLAGS = option("gltfpack-flags", "-cc -kn -km -ke -vpf -vtf").split(/\s+/).filter(Boolean);
const name = basename(input).replace(/\.gl(b|tf)$/i, "");

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  "meshopt.decoder": MeshoptDecoder,
  "meshopt.encoder": MeshoptEncoder,
});

// --- 4x4 matrices (column-major, as glTF) and vectors ----------------------
const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const multiply = (a, b) => {
  const r = new Array(16);
  for (let c = 0; c < 4; c += 1) for (let row = 0; row < 4; row += 1) {
    let v = 0;
    for (let k = 0; k < 4; k += 1) v += a[k * 4 + row] * b[c * 4 + k];
    r[c * 4 + row] = v;
  }
  return r;
};
const transform = (m, v) => [
  m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12],
  m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13],
  m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14],
];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// --- The triangles in the model's space, and which primitive each is of ---
const started = Date.now();
const document = await io.read(input);
const root = document.getRoot();
const primitives = root.listMeshes().flatMap((mesh) => mesh.listPrimitives());
const primIndex = new Map(primitives.map((prim, index) => [prim, index]));
const coords = [];
const owner = []; // [primitive index, triangle index in it]
const scene = root.getDefaultScene() || root.listScenes()[0];
const walk = (node, parent) => {
  const matrix = multiply(parent, node.getMatrix());
  for (const prim of node.getMesh()?.listPrimitives() || []) {
    if (prim.getMode() !== 4) continue;
    const position = prim.getAttribute("POSITION");
    const indices = prim.getIndices();
    const count = indices ? indices.getCount() : position.getCount();
    const v = [0, 0, 0];
    for (let i = 0; i < count; i += 1) {
      position.getElement(indices ? indices.getScalar(i) : i, v);
      coords.push(...transform(matrix, v));
      if (i % 3 === 2) owner.push([primIndex.get(prim), (i - 2) / 3]);
    }
  }
  node.listChildren().forEach((child) => walk(child, matrix));
};
scene.listChildren().forEach((node) => walk(node, identity()));
const P = Float64Array.from(coords);
const T = owner.length;

// --- A bounding volume hierarchy, split at the median ------------------------
const ids = Int32Array.from({ length: T }, (_, i) => i);
const centre = new Float64Array(T * 3);
const low = new Float64Array(T * 3);
const high = new Float64Array(T * 3);
for (let t = 0; t < T; t += 1) for (let a = 0; a < 3; a += 1) {
  const x = [P[t * 9 + a], P[t * 9 + 3 + a], P[t * 9 + 6 + a]];
  low[t * 3 + a] = Math.min(...x);
  high[t * 3 + a] = Math.max(...x);
  centre[t * 3 + a] = (x[0] + x[1] + x[2]) / 3;
}
function build(start, end) {
  const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (let i = start; i < end; i += 1) {
    const t = ids[i];
    for (let a = 0; a < 3; a += 1) {
      box[a] = Math.min(box[a], low[t * 3 + a]);
      box[3 + a] = Math.max(box[3 + a], high[t * 3 + a]);
    }
  }
  const node = { box, start, end, left: null, right: null };
  if (end - start > 4) {
    const axis = [0, 1, 2].sort((x, y) => (box[3 + y] - box[y]) - (box[3 + x] - box[x]))[0];
    ids.set(Array.from(ids.subarray(start, end)).sort((x, y) => centre[x * 3 + axis] - centre[y * 3 + axis]), start);
    const middle = (start + end) >> 1;
    node.left = build(start, middle);
    node.right = build(middle, end);
  }
  return node;
}
const bvh = build(0, T);
const hitsBox = (box, origin, inverse) => {
  let near = 0;
  let far = Infinity;
  for (let a = 0; a < 3; a += 1) {
    let t0 = (box[a] - origin[a]) * inverse[a];
    let t1 = (box[3 + a] - origin[a]) * inverse[a];
    if (t0 > t1) [t0, t1] = [t1, t0];
    near = Math.max(near, t0);
    far = Math.min(far, t1);
    if (near > far) return false;
  }
  return true;
};
// Möller-Trumbore.
const hitsTriangle = (t, origin, direction) => {
  const i = t * 9;
  const e1 = [P[i + 3] - P[i], P[i + 4] - P[i + 1], P[i + 5] - P[i + 2]];
  const e2 = [P[i + 6] - P[i], P[i + 7] - P[i + 1], P[i + 8] - P[i + 2]];
  const p = cross(direction, e2);
  const det = dot(e1, p);
  if (Math.abs(det) < 1e-12) return false;
  const inverse = 1 / det;
  const s = [origin[0] - P[i], origin[1] - P[i + 1], origin[2] - P[i + 2]];
  const u = dot(s, p) * inverse;
  if (u < 0 || u > 1) return false;
  const q = cross(s, e1);
  const v = dot(direction, q) * inverse;
  if (v < 0 || u + v > 1) return false;
  return dot(e2, q) * inverse > 1e-6;
};
const blocked = (origin, direction, self) => {
  const inverse = direction.map((d) => 1 / d);
  const stack = [bvh];
  while (stack.length) {
    const node = stack.pop();
    if (!hitsBox(node.box, origin, inverse)) continue;
    if (node.left) {
      stack.push(node.left, node.right);
      continue;
    }
    for (let i = node.start; i < node.end; i += 1) if (ids[i] !== self && hitsTriangle(ids[i], origin, direction)) return true;
  }
  return false;
};

// Directions spread over the sphere (a fixed seed: the same split each run).
let seed = 7;
const random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const directions = Array.from({ length: RAYS }, () => {
  const z = 2 * random() - 1;
  const angle = 2 * Math.PI * random();
  const r = Math.sqrt(1 - z * z);
  return [r * Math.cos(angle), r * Math.sin(angle), z];
});
const SAMPLES = [[1 / 3, 1 / 3], [0.6, 0.2], [0.2, 0.6], [0.2, 0.2]];
// A big triangle (a floor, a plinth) may be seen only at one end: more
// points on it, one per 0.05% of the model's size squared, up to 64.
const span = [0, 1, 2].map((a) => bvh.box[3 + a] - bvh.box[a]);
const unitArea = Math.max(1e-12, dot(span, span) * 0.0005);
const samplesOf = (t) => {
  const i = t * 9;
  const e1 = [P[i + 3] - P[i], P[i + 4] - P[i + 1], P[i + 5] - P[i + 2]];
  const e2 = [P[i + 6] - P[i], P[i + 7] - P[i + 1], P[i + 8] - P[i + 2]];
  const c = cross(e1, e2);
  const area = Math.sqrt(dot(c, c)) / 2;
  const extra = Math.min(60, Math.floor(area / unitArea));
  const points = [...SAMPLES];
  for (let k = 0; k < extra; k += 1) {
    let a = random();
    let b = random();
    if (a + b > 1) [a, b] = [1 - a, 1 - b];
    points.push([a, b]);
  }
  return points;
};
// Per primitive: which of its triangles are outside (in any copy).
const outside = primitives.map((prim) => new Uint8Array(Math.ceil((prim.getIndices()?.getCount() ?? prim.getAttribute("POSITION")?.getCount() ?? 0) / 3)));
let outsideCount = 0;
const seen = new Uint8Array(T);
for (let t = 0; t < T; t += 1) {
  const i = t * 9;
  let free = false;
  for (const [a, b] of samplesOf(t)) {
    const origin = [0, 1, 2].map((k) => P[i + k] * (1 - a - b) + P[i + 3 + k] * a + P[i + 6 + k] * b);
    if (directions.some((direction) => !blocked(origin, direction, t))) {
      free = true;
      break;
    }
  }
  if (free) seen[t] = 1;
}
// One ring more: a triangle sharing a corner with one seen from outside
// (the place, not the vertex index) is tested again, with four times the
// rays and more points on it - small faces under eaves and in joints,
// which the first test missed but a camera at a grazing angle sees, would
// otherwise show as holes until the inside comes; an inner wall that only
// touches an outer one stays inside. --ring 0 turns it off.
const denser = Array.from({ length: RAYS * 4 }, () => {
  const z = 2 * random() - 1;
  const angle = 2 * Math.PI * random();
  const r = Math.sqrt(1 - z * z);
  return [r * Math.cos(angle), r * Math.sin(angle), z];
});
const seenAgain = (t) => {
  const i = t * 9;
  const points = [...samplesOf(t), ...Array.from({ length: 12 }, () => {
    let a = random();
    let b = random();
    if (a + b > 1) [a, b] = [1 - a, 1 - b];
    return [a, b];
  })];
  return points.some(([a, b]) => {
    const origin = [0, 1, 2].map((k) => P[i + k] * (1 - a - b) + P[i + 3 + k] * a + P[i + 6 + k] * b);
    return denser.some((direction) => !blocked(origin, direction, t));
  });
};
const RING = Number(option("ring", 1));
const keyOf = (t, k) => {
  const i = t * 9 + k * 3;
  const q = Math.max(1e-9, Math.hypot(...span) * 1e-6);
  return `${Math.round(P[i] / q)},${Math.round(P[i + 1] / q)},${Math.round(P[i + 2] / q)}`;
};
for (let pass = 0; pass < RING; pass += 1) {
  const corners = new Set();
  for (let t = 0; t < T; t += 1) if (seen[t]) for (let k = 0; k < 3; k += 1) corners.add(keyOf(t, k));
  const grown = [];
  for (let t = 0; t < T; t += 1) {
    if (!seen[t] && [0, 1, 2].some((k) => corners.has(keyOf(t, k))) && seenAgain(t)) grown.push(t);
  }
  grown.forEach((t) => { seen[t] = 1; });
}
for (let t = 0; t < T; t += 1) {
  if (!seen[t]) continue;
  const [prim, triangle] = owner[t];
  if (!outside[prim][triangle]) outsideCount += 1;
  outside[prim][triangle] = 1;
}

// --- Two copies: one keeps the outside triangles, one the inside ones -------
async function write(keepOutside, file) {
  const copy = await io.read(input);
  const copies = copy.getRoot().listMeshes().flatMap((mesh) => mesh.listPrimitives());
  // Each primitive's kept triangles; then, per set of attributes (several
  // primitives may share one), only the vertices still used.
  const keptOf = new Map();
  copies.forEach((prim, index) => {
    if (prim.getMode() !== 4) {
      if (!keepOutside) prim.dispose();
      return;
    }
    const flags = outside[index];
    const indices = prim.getIndices();
    const array = indices ? indices.getArray() : null;
    const kept = [];
    for (let t = 0; t < flags.length; t += 1) {
      if (Boolean(flags[t]) === keepOutside) {
        for (let k = 0; k < 3; k += 1) kept.push(array ? array[t * 3 + k] : t * 3 + k);
      }
    }
    if (!kept.length) prim.dispose();
    else keptOf.set(prim, kept);
  });
  const groups = new Map();
  for (const prim of keptOf.keys()) {
    const key = prim.getAttribute("POSITION");
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(prim);
  }
  for (const [position, group] of groups) {
    const count = position.getCount();
    const remap = new Int32Array(count).fill(-1);
    let used = 0;
    group.forEach((prim) => keptOf.get(prim).forEach((vertex) => {
      if (remap[vertex] < 0) remap[vertex] = used++;
    }));
    const IndexArray = used > 65535 ? Uint32Array : Uint16Array;
    // The group's attributes, each copied once with the vertices used.
    const copied = new Map();
    const trimmed = (accessor) => {
      if (used === count) return accessor;
      if (!copied.has(accessor)) {
        const size = accessor.getElementSize();
        const source = accessor.getArray();
        const out = new source.constructor(used * size);
        for (let v = 0; v < count; v += 1) {
          if (remap[v] >= 0) for (let k = 0; k < size; k += 1) out[remap[v] * size + k] = source[v * size + k];
        }
        copied.set(accessor, copy.createAccessor().setType(accessor.getType()).setArray(out).setNormalized(accessor.getNormalized()).setBuffer(accessor.getBuffer()));
      }
      return copied.get(accessor);
    };
    group.forEach((prim) => {
      for (const semantic of prim.listSemantics()) prim.setAttribute(semantic, trimmed(prim.getAttribute(semantic)));
      for (const target of prim.listTargets()) {
        for (const semantic of target.listSemantics()) target.setAttribute(semantic, trimmed(target.getAttribute(semantic)));
      }
      const indices = IndexArray.from(keptOf.get(prim), (vertex) => remap[vertex]);
      prim.setIndices(copy.createAccessor().setType("SCALAR").setArray(indices).setBuffer(position.getBuffer()));
    });
  }
  // Meshes left without primitives, then everything unused (textures only
  // the other half uses).
  copy.getRoot().listMeshes().filter((mesh) => !mesh.listPrimitives().length).forEach((mesh) => mesh.dispose());
  await copy.transform(prune());
  // A Meshopt model is read back as floats: quantized and ordered again,
  // as its own conversion did, or each half would weigh nearly the whole.
  // One grid for the whole scene, finer than the default: meshes quantized
  // each on its own would open seams where they meet.
  const meshopted = copy.getRoot().listExtensionsUsed().some((extension) => extension.extensionName === "EXT_meshopt_compression");
  if (GLTFPACK) {
    // Written plain: gltfpack quantizes and compresses it itself.
    copy.getRoot().listExtensionsUsed()
      .filter((extension) => ["EXT_meshopt_compression", "KHR_mesh_quantization"].includes(extension.extensionName))
      .forEach((extension) => extension.dispose());
  } else if (meshopted) {
    await copy.transform(meshopt({ encoder: MeshoptEncoder, level: "high", quantizationVolume: "scene", quantizePosition: 16 }));
  }
  // The textures as files of their own, named by their content: a texture
  // both halves use is one file, read once.
  const textures = [];
  for (const texture of copy.getRoot().listTextures()) {
    const image = texture.getImage();
    if (!image) continue;
    const ext = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/ktx2": "ktx2", "image/avif": "avif" }[texture.getMimeType()] || "bin";
    const uri = `textures/${createHash("sha256").update(image).digest("hex").slice(0, 16)}.${ext}`;
    texture.setURI(uri);
    textures.push({ uri, bytes: image.byteLength });
  }
  const buffers = copy.getRoot().listBuffers();
  buffers.forEach((buffer, index) => buffer.setURI(`${basename(file, ".gltf")}${buffers.length > 1 ? `-${index}` : ""}.bin`));
  if (GLTFPACK) return packWithGltfpack(copy, file);
  await io.write(file, copy);
  const own = [file, ...buffers.map((buffer) => join(dirname(file), buffer.getURI()))].reduce((sum, path) => sum + statSync(path).size, 0);
  return { own, textures };
}

// The half written plain to a folder of its own, packed there by gltfpack,
// then put back next to the other half: its buffer as <half>.bin, its
// images (in files or in the buffer) as textures/<content hash>.<ext>.
async function packWithGltfpack(copy, file) {
  const work = mkdtempSync(join(outDir, ".gltfpack-"));
  try {
    const raw = join(work, "raw.gltf");
    const packed = join(work, "packed.gltf");
    await io.write(raw, copy);
    const command = [GLTFPACK, "-i", raw, "-o", packed, ...GLTFPACK_FLAGS];
    try {
      execFileSync(command[0], command.slice(1), { stdio: ["ignore", "pipe", "pipe"], encoding: "utf8" });
    } catch (error) {
      // gltfpack's own words, and what usually causes them.
      const said = `${error.stdout || ""}${error.stderr || ""}`.trim() || error.message;
      const hints = [];
      if (GLTFPACK_FLAGS.includes("-tc") || GLTFPACK_FLAGS.includes("-tw")) {
        hints.push("-tc/-tw need a gltfpack built with texture compression (BasisU): the release binaries from github.com/zeux/meshoptimizer/releases are; a distribution's package often is not. Without them: --gltfpack-flags \"-cc -kn -km -ke\".");
      }
      if (GLTFPACK_FLAGS.some((flag) => ["-vpf", "-vtf"].includes(flag))) {
        hints.push("an older gltfpack may not know -vpf/-vtf (gltfpack -h lists the flags it knows): leave them out of --gltfpack-flags.");
      }
      throw new Error(`gltfpack failed (exit ${error.status ?? "?"}): ${command.join(" ")}\n${said}${hints.length ? `\n\nHint:\n- ${hints.join("\n- ")}` : ""}`);
    }
    const json = JSON.parse(readFileSync(packed, "utf8"));
    const half = basename(file, ".gltf");
    const binaries = (json.buffers || []).map((buffer) => (buffer.uri && !buffer.uri.startsWith("data:") ? readFileSync(join(work, decodeURIComponent(buffer.uri))) : null));
    const textures = [];
    mkdirSync(join(outDir, "textures"), { recursive: true });
    for (const image of json.images || []) {
      let bytes = null;
      if (image.uri && !image.uri.startsWith("data:")) bytes = readFileSync(join(work, decodeURIComponent(image.uri)));
      else if (Number.isInteger(image.bufferView)) {
        // Taken out of the buffer: the image becomes a file (its bytes stay
        // in the .bin, unreferenced - a few KB at most, gltfpack writes
        // .gltf images as files).
        const view = json.bufferViews[image.bufferView];
        bytes = binaries[view.buffer].subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
        delete image.bufferView;
      }
      if (!bytes) continue;
      const ext = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/ktx2": "ktx2", "image/avif": "avif" }[image.mimeType]
        || (image.uri ? image.uri.split(".").pop().toLowerCase() : "bin");
      const uri = `textures/${createHash("sha256").update(bytes).digest("hex").slice(0, 16)}.${ext}`;
      writeFileSync(join(outDir, uri), bytes);
      image.uri = uri;
      textures.push({ uri, bytes: bytes.byteLength });
    }
    let own = 0;
    (json.buffers || []).forEach((buffer, index) => {
      if (!binaries[index]) return;
      buffer.uri = `${half}${json.buffers.length > 1 ? `-${index}` : ""}.bin`;
      writeFileSync(join(outDir, buffer.uri), binaries[index]);
      own += binaries[index].byteLength;
    });
    const text = JSON.stringify(json);
    writeFileSync(file, text);
    return { own: own + text.length, textures };
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}
mkdirSync(outDir, { recursive: true });
const shellFile = join(outDir, `${name}.shell.gltf`);
const insideFile = join(outDir, `${name}.inside.gltf`);
const mb = (bytes) => `${(bytes / 1024 / 1024).toFixed(2)} MB`;
const shell = await write(true, shellFile);
const inside = await write(false, insideFile);
let lighter = null;
if (TEXTURE_LEVEL > 0) lighter = await textureLevel(shellFile, TEXTURE_LEVEL);
const shellUris = new Set(shell.textures.map((texture) => texture.uri));
const sum = (list) => list.reduce((total, texture) => total + texture.bytes, 0);
const unique = outside.reduce((total, flags) => total + flags.length, 0);
const shellBytes = shell.own + sum(shell.textures);
const insideBytes = inside.own + sum(inside.textures.filter((texture) => !shellUris.has(texture.uri)));
console.log(`${name}: ${unique} triangles, ${(100 * outsideCount / Math.max(1, unique)).toFixed(1)}% seen from outside (${RAYS} rays), in ${((Date.now() - started) / 1000).toFixed(0)} s`);
console.log(`  outside: ${shellFile} with its textures, ${mb(shellBytes)}`);
console.log(`  inside: ${insideFile}, ${mb(insideBytes)} more (the textures the outside has already are not read again); the model was ${mb(statSync(input).size)}`);
if (lighter) console.log(`  outside with ${TEXTURE_LEVEL} px textures: ${lighter.file}, ${mb(lighter.bytes)} (the same .bin as the outside: ${mb(lighter.bin)} of it is read once for both)`);

// The same .gltf with its images at `size` px: a new JSON naming the same
// buffers, and smaller copies of the textures (named by their content).
async function textureLevel(file, size) {
  const json = JSON.parse(readFileSync(file, "utf8"));
  const sharp = (await import("sharp")).default;
  let bytes = 0;
  for (const image of json.images || []) {
    const ext = String(image.uri || "").split(".").pop().toLowerCase();
    if (!image.uri || !["png", "jpg", "jpeg", "webp"].includes(ext)) {
      if (image.uri) bytes += statSync(join(dirname(file), image.uri)).size;
      continue;
    }
    let pipeline = sharp(readFileSync(join(dirname(file), image.uri))).resize(size, size, { fit: "inside", withoutEnlargement: true });
    pipeline = ext === "png" ? pipeline.png({ compressionLevel: 9 }) : ext === "webp" ? pipeline.webp({ quality: 75 }) : pipeline.jpeg({ quality: 80 });
    const small = await pipeline.toBuffer();
    const uri = `textures/${createHash("sha256").update(small).digest("hex").slice(0, 16)}.${ext}`;
    writeFileSync(join(dirname(file), uri), small);
    image.uri = uri;
    bytes += small.byteLength;
  }
  const bin = (json.buffers || []).reduce((sum, buffer) => sum + (buffer.uri ? statSync(join(dirname(file), buffer.uri)).size : 0), 0);
  const out = file.replace(/\.gltf$/, `.t${size}.gltf`);
  const text = JSON.stringify(json);
  writeFileSync(out, text);
  return { file: out, bytes: bytes + bin + text.length, bin };
}
