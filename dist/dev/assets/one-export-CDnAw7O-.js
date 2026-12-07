import { q as partLods, w as writeOneContainer, a as core, t as oneMetadataFromModel, u as ifcPropertiesUrlForModel, v as captureViewPng, O as ONE_VERSION, x as ONE_FORMAT, y as platformDeflate, z as ONE_MANIFEST, B as isSplatPly } from './main-CxPDj9z9.js';
import { m as modelBasename } from './model-extension-BDXGpmfH.js';
import './three-DFOZOE3B.js';
import './feature-icons-B0ikdUk4.js';
import './intro-scene-pjir86Ue.js';
import './room-acoustics-Bwk-VQOn.js';
import './_commonjsHelpers-1n8l_yFW.js';
import './slice-stack-HPsHxT3J.js';
import './image-slices-reader-DOIF19sD.js';
import './volume-voxels-CI6ldnye.js';

// A GLB that names files beside it (images, buffers by `uri`) made whole:
// in a .one4d it is opened from memory, where those names lead nowhere. No
// three.js and no DOM here (the tests run it in Node).
//
//   embedGlbFiles(bytes, load) -> { bytes, embedded, missing }
//     load(uri) -> Promise<Uint8Array>; a file it cannot give is reported in
//     `missing` and left as `link(uri)` makes it (the full address), else
//     as it was. A GLB that names none comes back as it is.

const GLB_MAGIC = 0x46546c67;
const CHUNK_JSON = 0x4e4f534a;
const CHUNK_BIN = 0x004e4942;
const MIME = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", ktx2: "image/ktx2", avif: "image/avif" };

const padded = (length) => (length + 3) & -4;
const isExternal = (uri) => Boolean(uri) && !/^data:/i.test(uri);

function dataUri(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `data:application/octet-stream;base64,${btoa(binary)}`;
}

function readGlb(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.byteLength < 20 || view.getUint32(0, true) !== GLB_MAGIC || view.getUint32(4, true) !== 2) return null;
  let json = null;
  let bin = null;
  const others = [];
  for (let at = 12; at + 8 <= bytes.byteLength;) {
    const length = view.getUint32(at, true);
    const type = view.getUint32(at + 4, true);
    const data = bytes.subarray(at + 8, at + 8 + length);
    if (type === CHUNK_JSON && !json) json = JSON.parse(new TextDecoder().decode(data));
    else if (type === CHUNK_BIN && !bin) bin = data;
    else others.push({ type, data });
    at += 8 + length;
  }
  return json ? { json, bin, others } : null;
}

function writeGlb({ json, bin, others }) {
  const text = new TextEncoder().encode(JSON.stringify(json));
  const chunks = [{ type: CHUNK_JSON, data: text, fill: 0x20 }, ...(bin ? [{ type: CHUNK_BIN, data: bin, fill: 0 }] : []), ...others.map((chunk) => ({ ...chunk, fill: 0 }))];
  const total = 12 + chunks.reduce((sum, { data }) => sum + 8 + padded(data.byteLength), 0);
  const out = new Uint8Array(total);
  const view = new DataView(out.buffer);
  view.setUint32(0, GLB_MAGIC, true);
  view.setUint32(4, 2, true);
  view.setUint32(8, total, true);
  let at = 12;
  for (const { type, data, fill } of chunks) {
    const length = padded(data.byteLength);
    view.setUint32(at, length, true);
    view.setUint32(at + 4, type, true);
    out.fill(fill, at + 8, at + 8 + length);
    out.set(data, at + 8);
    at += 8 + length;
  }
  return out;
}

async function embedGlbFiles(bytes, load, { link = (uri) => uri } = {}) {
  const glb = readGlb(bytes);
  const items = glb ? [...(glb.json.images || []), ...(glb.json.buffers || [])].filter((item) => isExternal(item.uri)) : [];
  if (!items.length) return { bytes, embedded: [], missing: [] };
  const { json } = glb;
  const embedded = [];
  const missing = [];
  // Images go to the GLB's own buffer (the first, without a uri), each
  // once; a GLB without one, and outside buffers, take them as data: URIs.
  const own = glb.bin && json.buffers?.[0] && !json.buffers[0].uri ? json.buffers[0] : null;
  const added = [];
  let end = own ? padded(own.byteLength) : 0;
  const views = new Map();
  for (const item of items) {
    const { uri } = item;
    const isImage = json.images?.includes(item);
    let data = null;
    if (!views.has(uri)) {
      try {
        data = await load(uri);
      } catch (error) {
        missing.push({ uri, reason: error.message });
        item.uri = link(uri);
        continue;
      }
      embedded.push(uri);
    }
    if (isImage && own) {
      if (!views.has(uri)) {
        (json.bufferViews ??= []).push({ buffer: 0, byteOffset: end, byteLength: data.byteLength });
        views.set(uri, json.bufferViews.length - 1);
        added.push({ at: end, data });
        end += padded(data.byteLength);
      }
      item.bufferView = views.get(uri);
      item.mimeType ??= MIME[uri.split(/[?#]/)[0].split(".").pop().toLowerCase()];
      delete item.uri;
    } else {
      const mime = isImage ? item.mimeType || MIME[uri.split(/[?#]/)[0].split(".").pop().toLowerCase()] : null;
      item.uri = mime ? dataUri(data).replace("application/octet-stream", mime) : dataUri(data);
    }
  }
  if (added.length) {
    const bin = new Uint8Array(end);
    bin.set(glb.bin.subarray(0, own.byteLength));
    added.forEach(({ at, data }) => bin.set(data, at));
    own.byteLength = end;
    glb.bin = bin;
  }
  return { bytes: writeGlb(glb), embedded, missing };
}

// A light first level of a GLB, made in the browser for "Save as .one4d"
// (one-export.js): what scripts/one-coarse.mjs makes on a server, so that a
// .one4d saved from the viewer shows its model after a few MB, not after
// the whole file (the finest level then streams in behind it).
//
// - every triangle list simplified (meshoptimizer) towards a budget of
//   triangles for the whole model; a scan or photogrammetry, whose texture
//   atlas cuts the surface into islands the ordinary simplifier keeps, falls
//   back to the sloppy simplifier;
// - the textures scaled down (TEXTURE_SIZE) and written as WebP (JPEG/PNG
//   where the browser cannot write WebP);
// - unused data pruned, shared data kept shared, then Meshopt compression.
//
// Loaded on first use: gltf-transform and meshoptimizer are a chunk of
// their own.

// Below this a GLB is light already: no second level.
const COARSE_MIN_BYTES = 8 * 1024 * 1024;
// The coarse level's budget for the whole model, and the share of the
// original it never goes over.
const TARGET_TRIANGLES = 250_000;
const MAX_RATIO = 0.25;
const SIMPLIFY_ERROR = 0.01;
const TEXTURE_SIZE = 1024;
// The coarse level is kept only when it is at most this share of the full one.
const MAX_SHARE = 0.5;

async function encodeImage(bytes, mimeType) {
  const bitmap = await createImageBitmap(new Blob([bytes], { type: mimeType }));
  const scale = Math.min(1, TEXTURE_SIZE / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = typeof OffscreenCanvas === "function" ? new OffscreenCanvas(width, height) : Object.assign(document.createElement("canvas"), { width, height });
  const context = canvas.getContext("2d");
  context.imageSmoothingQuality = "high";
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close?.();
  const toBlob = (type, quality) => (canvas.convertToBlob
    ? canvas.convertToBlob({ type, quality })
    : new Promise((resolve) => canvas.toBlob(resolve, type, quality)));
  let blob = await toBlob("image/webp", 0.8);
  // No WebP writer (Safari): the source's own kind.
  if (blob?.type !== "image/webp") blob = await toBlob(mimeType === "image/jpeg" ? "image/jpeg" : "image/png", 0.85);
  if (!blob) throw new Error("the browser could not write the texture");
  return { data: new Uint8Array(await blob.arrayBuffer()), mimeType: blob.type };
}

// GLB bytes -> { bytes, triangles: [before, after] }, or null when a light
// level would not be lighter (a small or already light model). Throws on a
// GLB it cannot read (Draco, which needs its decoder, for one).
async function buildCoarseGlb(glb, { onProgress = () => {} } = {}) {
  const [{ WebIO }, { ALL_EXTENSIONS, EXTTextureWebP }, { compactPrimitive, dedup, meshopt, prune }, { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier }] = await Promise.all([
    import('./dist-CaUaM_wp.js'),
    import('./index-B6QkShLn.js').then(function (n) { return n.l; }),
    import('./dist-D2xUskSJ.js'),
    import('./meshoptimizer-OvkT3Nz3.js'),
  ]);
  await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
  const io = new WebIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
    "meshopt.decoder": MeshoptDecoder,
    "meshopt.encoder": MeshoptEncoder,
  });
  onProgress("read");
  const document = await io.readBinary(glb);
  const root = document.getRoot();

  // Triangle lists, the same primitive once (an instanced mesh shares it).
  const prims = [...new Set(root.listMeshes().flatMap((mesh) => mesh.listPrimitives()))]
    .filter((prim) => prim.getMode() === 4 && prim.getAttribute("POSITION"));
  const triangleCount = (prim) => (prim.getIndices()?.getCount() ?? prim.getAttribute("POSITION").getCount()) / 3;
  const before = prims.reduce((sum, prim) => sum + triangleCount(prim), 0);
  const ratio = Math.min(MAX_RATIO, TARGET_TRIANGLES / Math.max(1, before));

  onProgress("simplify");
  for (const prim of prims) {
    const position = prim.getAttribute("POSITION");
    const count = position.getCount();
    const positions = new Float32Array(count * 3);
    const element = [0, 0, 0];
    for (let i = 0; i < count; i += 1) positions.set(position.getElement(i, element), i * 3);
    let indices = prim.getIndices();
    const source = indices ? Uint32Array.from(indices.getArray()) : Uint32Array.from({ length: count }, (_, i) => i);
    const target = Math.max(3, Math.floor((source.length * ratio) / 3) * 3);
    if (target >= source.length) continue;
    let [result] = MeshoptSimplifier.simplify(source, positions, 3, target, SIMPLIFY_ERROR);
    // Stopped far above the target at the atlas' seams: the sloppy one.
    if (result.length > target * 2) [result] = MeshoptSimplifier.simplifySloppy(source, positions, 3, null, target, SIMPLIFY_ERROR);
    if (!result.length) continue;
    const array = count > 65535 ? new Uint32Array(result) : new Uint16Array(result);
    if (!indices) {
      indices = document.createAccessor().setType("SCALAR").setBuffer(position.getBuffer());
      prim.setIndices(indices);
    }
    indices.setArray(array);
    compactPrimitive(prim);
  }
  const after = prims.reduce((sum, prim) => sum + triangleCount(prim), 0);

  onProgress("textures");
  let webp = false;
  for (const texture of root.listTextures()) {
    const mimeType = texture.getMimeType();
    // KTX2 and others the browser cannot draw: as they are.
    if (!["image/png", "image/jpeg", "image/webp"].includes(mimeType)) continue;
    try {
      const { data, mimeType: written } = await encodeImage(texture.getImage(), mimeType);
      if (data.byteLength >= texture.getImage().byteLength && written === mimeType) continue;
      texture.setImage(data).setMimeType(written);
      if (texture.getURI()) texture.setURI(texture.getURI().replace(/\.\w+$/, `.${written.split("/")[1]}`));
      webp ||= written === "image/webp";
    } catch (_error) {
      // Kept at full size.
    }
  }
  if (webp) document.createExtension(EXTTextureWebP).setRequired(true);

  onProgress("compress");
  await document.transform(dedup(), prune(), meshopt({ encoder: MeshoptEncoder, level: "medium" }));
  const bytes = await io.writeBinary(document);
  if (bytes.byteLength > glb.byteLength * MAX_SHARE) return null;
  return { bytes, triangles: [before, after] };
}

var oneCoarse = /*#__PURE__*/Object.freeze({
  __proto__: null,
  COARSE_MIN_BYTES: COARSE_MIN_BYTES,
  buildCoarseGlb: buildCoarseGlb
});

// "Save as .one4d": the model shown, with everything the viewer knows about
// it, in one The One container (docs/one-format.md):
// - the model file as it was opened (a GLB, with its lighter
//   <name>.preview.glb as a coarser level when the server has one, the
//   textures and buffers they name beside them put inside; a point
//   cloud or splats as they are; other formats as the GLB three.js exports
//   from the scene) - or, for a .one4d, its parts as they are;
// - the scene as an AIM3D manifest (Viewer.build3IFManifest: annotations,
//   cameras, lights, looks, timeline, certainty...), meta/scene.json;
// - the files that manifest links to (sounds, photos, data tables, maps,
//   thumbnails, the environment map, shared metadata), fetched and put
//   under res/, the links rewritten to them; what cannot be fetched stays
//   a link and is reported;
// - a building's properties (<name>_ifc.json) and a picture of the view;
// - a repository model's metadata (name, author, licence... of the form,
//   ui/model-metadata.js) as the manifest's title and metadata
//   (one-model-metadata.js), over what an opened .one4d carried;
// - a light first level (one-coarse.js) for a mesh part that has only its
//   full GLB, unless the caller says not to (`coarse: false`): the saved
//   file then shows its model after a few MB, the rest streams in behind.
//
// Two steps, so that a form can ask between them (main.js
// uploadOneContainer): prepareOneExport gathers the files, finishOneExport
// adds the light levels and writes the container.


const SCENE_PATH = "meta/scene.json";
const PREVIEW_PATH = "meta/preview.webp";
// Keys whose value is a file the scene uses (AIM3DViewer schema), and file
// extensions that make any other string value one.
const RESOURCE_KEYS = new Set(["src", "layoutUrl", "waterUrl", "environmentMap", "metadataUrl", "thumbnail", "audio", "image"]);
const RESOURCE_EXTENSIONS = /\.(mp3|wav|wave|bwf|ogg|oga|opus|flac|m4a|aac|weba|png|jpe?g|webp|avif|gif|csv|tsv|geojson|json|jsonld|hdr|exr|ktx2|vtt|srt)(?=$|[?#])/i;
// Never fetched: IIIF identifiers, contexts, map tile templates.
const SKIPPED_KEYS = new Set(["id", "@id", "@context", "type", "format", "rights", "mainUrl", "mailUrl", "exportViewerUrl"]);
const MAX_RESOURCE_BYTES = 512 * 1024 * 1024;

const SPLAT_EXTENSIONS = ["spz", "splat", "ksplat", "sog", "rad"];
const POINT_EXTENSIONS = ["las", "laz"];
const MESH_EXPORTED = ["gltf", "obj", "fbx", "dae", "stl", "ply", "3ds", "usd", "usda", "usdc", "usdz", "3mf", "amf", "wrl", "kmz", "vox", "lwo", "ifc", "xyz", "pcd"];

const safeName = (name) => String(name || "file").split(/[?#]/)[0].split("/").pop().replace(/[^A-Za-z0-9._-]+/g, "_") || "file";

async function fetchBytes(url) {
  const response = await fetch(url, { credentials: "same-origin" });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const type = response.headers.get("content-type") || "";
  // Single-page hosts answer missing files with index.html.
  if (type.includes("text/html")) throw new Error("not found (an HTML page came back)");
  return new Uint8Array(await response.arrayBuffer());
}

function shownRoot() {
  const slots = Array.isArray(core.mainObject) ? core.mainObject : [core.mainObject];
  for (const slot of slots) {
    const root = Array.isArray(slot) ? slot.find((item) => item?.isObject3D) : slot;
    if (root?.isObject3D) return root;
  }
  return null;
}

async function exportSceneAsGlb(root) {
  const { GLTFExporter } = await import('./GLTFExporter-CMnztCGt.js');
  const result = await new GLTFExporter().parseAsync(root, { binary: true, onlyVisible: false });
  return new Uint8Array(result);
}

// The address the model shown was loaded from (loaders.js loadModel), not
// fileObject.originalPath: that one is set once, for the page's first
// model, and stays after another example or a repository model is opened.
function shownModelUrl() {
  const { fileObject } = core;
  if (!fileObject.filename) return fileObject.originalPath || null;
  // A GLB, or an archive's conversion beside it, by its basename.
  const path = String(fileObject.extension).toLowerCase() === "glb"
    ? fileObject.path + fileObject.basename + "." + fileObject.extension
    : fileObject.path + fileObject.filename;
  return path || fileObject.originalPath || null;
}

// The model's own files: { parts, files, sourceUrl }.
async function modelParts(problems) {
  const { fileObject } = core;
  const ext = String(fileObject.extension || "").toLowerCase();
  const base = safeName(fileObject.basename || "model");
  const isLocal = String(fileObject.filename || "").startsWith("blob:");
  const sourceUrl = isLocal ? null : new URL(shownModelUrl(), window.location.href).href;
  const original = async () => {
    const file = core.localFiles?.get(fileObject.filename);
    if (file) return new Uint8Array(await file.arrayBuffer());
    return fetchBytes(sourceUrl);
  };

  // A .one4d: its parts and files as they are, its scene written anew.
  if (["one4d", "one"].includes(ext) && core.oneContainer) {
    const one = core.oneContainer;
    const files = {};
    for (const name of one.entries.keys()) {
      if (name === ONE_MANIFEST || name === one.manifest.scene || name === one.manifest.preview) continue;
      files[name] = await one.readFile(name);
    }
    const { parts, timeline, certainty, metadata, units, upAxis, title } = one.manifest;
    return { parts, files, sourceUrl, carried: { timeline, certainty, metadata, units, upAxis, title } };
  }

  if (ext === "glb") {
    // Files the GLB names beside it go inside: opened from the container it
    // has nothing beside it. One that cannot be had stays a link, reported.
    const linked = [];
    const whole = async (bytes, url) => {
      const absolute = (uri) => (url ? new URL(uri, url).href : uri);
      const result = await embedGlbFiles(bytes, async (uri) => {
        if (!url && !/^https?:/i.test(uri)) throw new Error("not among the files opened");
        return fetchBytes(absolute(uri));
      }, { link: absolute });
      result.missing.forEach(({ uri, reason }) => {
        linked.push({ url: absolute(uri), reason });
        problems.push(`${uri}: not put into the model (${reason})`);
      });
      return result.bytes;
    };
    const full = await whole(await original(), sourceUrl);
    const lods = [];
    const files = {};
    if (sourceUrl) {
      const previewUrl = sourceUrl.replace(/\.glb(?=$|[?#])/i, ".preview.glb");
      try {
        files[`mesh/${base}.preview.glb`] = await whole(await fetchBytes(previewUrl), previewUrl);
        lods.push({ path: `mesh/${base}.preview.glb` });
      } catch (_error) {
        // No lighter level on the server: one level.
      }
    }
    files[`mesh/${base}.glb`] = full;
    lods.push({ path: `mesh/${base}.glb` });
    return { parts: [{ id: "model", kind: "mesh", role: "primary", lods }], files, sourceUrl, linked };
  }
  if (POINT_EXTENSIONS.includes(ext)) {
    const path = `points/${base}.${ext}`;
    return { parts: [{ id: "model", kind: "points", role: "primary", path }], files: { [path]: await original() }, sourceUrl };
  }
  if (SPLAT_EXTENSIONS.includes(ext) || (ext === "ply" && isSplatPly((await original()).buffer))) {
    const path = `splats/${base}.${ext}`;
    const files = { [path]: await original() };
    const part = { id: "model", kind: "splats", role: "primary", path };
    if (sourceUrl) {
      try {
        files[`splats/${base}.${ext}.light`] = await fetchBytes(`${sourceUrl}.light`);
        part.lighting = `splats/${base}.${ext}.light`;
      } catch (_error) {
        // No lighting volume.
      }
    }
    return { parts: [part], files, sourceUrl };
  }
  if (MESH_EXPORTED.includes(ext)) {
    const root = shownRoot();
    if (!root) throw new OneExportUnsupported(ext);
    problems.push(`${ext.toUpperCase()} saved as the GLB of the scene shown (three.js GLTFExporter), not as the original file`);
    const path = `mesh/${base}.glb`;
    return { parts: [{ id: "model", kind: "mesh", role: "primary", path }], files: { [path]: await exportSceneAsGlb(root) }, sourceUrl };
  }
  throw new OneExportUnsupported(ext);
}

class OneExportUnsupported extends Error {
  constructor(ext) {
    super(`A .${ext} model cannot be saved as .one4d yet`);
    this.extension = ext;
  }
}

// Every string of the scene that names a file it uses: [{ holder, key, url }].
// The viewer's own settings (AIM3DViewer.viewer: credits' logos, links,
// the metadata service) belong to the deployment, not to the model: only
// its environment map is taken.
function findResources(value, found = [], holder = null, key = null, path = "") {
  if (typeof value === "string") {
    if (!holder || SKIPPED_KEYS.has(key) || value.startsWith("data:") || /\{[xyzs]\}/.test(value)) return found;
    if (path.startsWith(".AIM3DViewer.viewer.") && key !== "environmentMap") return found;
    if (RESOURCE_KEYS.has(key) || RESOURCE_EXTENSIONS.test(value)) found.push({ holder, key, url: value });
    return found;
  }
  if (Array.isArray(value)) value.forEach((item, index) => findResources(item, found, value, index, `${path}[${index}]`));
  else if (value && typeof value === "object") Object.entries(value).forEach(([name, item]) => findResources(item, found, value, name, `${path}.${name}`));
  return found;
}

// Replaces the model's URL (and the ids built on it) with its path in the
// container, so the scene does not point at a blob: URL or the server.
function retarget(value, from, to) {
  if (!from) return value;
  const text = JSON.stringify(value);
  return JSON.parse(text.split(JSON.stringify(from).slice(1, -1)).join(to));
}

// The view, at most PREVIEW_WIDTH wide, as WebP (PNG where the browser
// cannot write WebP).
const PREVIEW_WIDTH = 1024;
async function previewImage(png) {
  const bitmap = await createImageBitmap(png);
  const scale = Math.min(1, PREVIEW_WIDTH / bitmap.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", 0.85));
  return new Uint8Array(await (blob?.type === "image/webp" ? blob : png).arrayBuffer());
}

// The stored metadata of the repository model shown, or null (a local
// file, an example, a backend without metadata).
async function repositoryMetadata(Viewer) {
  const jobId = Viewer.currentRepositoryJobId?.();
  if (!jobId || !Viewer.fetchModelMetadata) return null;
  try {
    return (await Viewer.fetchModelMetadata(jobId))?.metadata || null;
  } catch (_error) {
    return null;
  }
}

async function prepareOneExport(Viewer) {
  const problems = [];
  const { parts, files, sourceUrl, carried = {}, linked: linkedByModel = [] } = await modelParts(problems);
  const repository = oneMetadataFromModel(await repositoryMetadata(Viewer));

  // The scene as the viewer would export it now.
  let scene = Viewer.build3IFManifest?.();
  if (!scene) throw new Error("The scene could not be exported as a manifest");
  const primary = parts.find((part) => part.role === "primary") || parts[0];
  const finest = partLods(primary).at(-1).path;
  scene = retarget(scene, core.fileObject.originalPath, `./${finest}`);
  if (sourceUrl && sourceUrl !== core.fileObject.originalPath) scene = retarget(scene, sourceUrl, `./${finest}`);

  // The files the scene links to, into res/.
  const embedded = [];
  const linked = [...linkedByModel];
  const byUrl = new Map();
  let total = Object.values(files).reduce((sum, data) => sum + data.byteLength, 0);
  for (const resource of findResources(scene)) {
    const { holder, key, url } = resource;
    if (url.startsWith("./") && files[url.slice(2)]) continue;
    let absolute;
    try {
      absolute = new URL(url, window.location.href).href;
    } catch (_error) {
      continue;
    }
    if (!/^(https?:|blob:)/.test(absolute)) continue;
    if (!byUrl.has(absolute)) {
      try {
        const data = await fetchBytes(absolute);
        if (total + data.byteLength > MAX_RESOURCE_BYTES) throw new Error("over the size limit");
        total += data.byteLength;
        let path = `res/${safeName(url)}`;
        for (let n = 2; files[path]; n += 1) path = `res/${n}-${safeName(url)}`;
        files[path] = data;
        byUrl.set(absolute, `./${path}`);
        embedded.push({ url, path });
      } catch (error) {
        byUrl.set(absolute, null);
        linked.push({ url, reason: error.message });
        problems.push(`${url}: kept as a link (${error.message})`);
      }
    }
    if (byUrl.get(absolute)) holder[key] = byUrl.get(absolute);
  }
  files[SCENE_PATH] = new TextEncoder().encode(JSON.stringify(scene, null, 2));

  // A building's properties, for the BIM tools.
  const ifcUrl = sourceUrl ? ifcPropertiesUrlForModel(sourceUrl) : null;
  if (ifcUrl && !primary.properties) {
    try {
      const path = `meta/${safeName(core.fileObject.basename)}_ifc.json`;
      files[path] = await fetchBytes(ifcUrl);
      primary.properties = path;
    } catch (_error) {
      // Not a converted IFC model.
    }
  }

  let preview = null;
  try {
    files[PREVIEW_PATH] = await previewImage(await captureViewPng(Viewer));
    preview = PREVIEW_PATH;
  } catch (error) {
    problems.push(`no preview image (${error.message})`);
  }

  const label = scene.label && typeof scene.label === "object" ? Object.values(scene.label)[0]?.[0] : null;
  const manifest = {
    format: ONE_FORMAT,
    version: ONE_VERSION,
    generator: "ExPlora4D viewer",
    created: new Date().toISOString(),
    title: repository.title || carried.title || label || core.fileObject.basename || "Model",
    units: repository.units || carried.units || "m",
    upAxis: carried.upAxis || "Y",
    ...(preview ? { preview } : {}),
    scene: SCENE_PATH,
    parts,
    ...(carried.timeline ? { timeline: carried.timeline } : {}),
    ...(carried.certainty ? { certainty: carried.certainty } : {}),
    metadata: {
      ...(carried.metadata || {}),
      ...(scene.rights ? { rights: scene.rights } : {}),
      ...repository.metadata,
      provenance: [
        ...(carried.metadata?.provenance || []),
        {
          activity: "export",
          software: "ExPlora4D viewer",
          date: new Date().toISOString(),
          ...(sourceUrl ? { source: sourceUrl } : {}),
        },
      ],
    },
  };
  return { manifest, files, embedded, linked, problems };
}

// The mesh parts a light first level can be made for: one level, a GLB
// heavier than COARSE_MIN_BYTES.
function coarseCandidates({ manifest, files }) {
  return manifest.parts.filter((part) => {
    if (part.kind !== "mesh") return false;
    const lods = partLods(part);
    return lods.length === 1 && /\.glb$/i.test(lods[0].path || "") && files[lods[0].path]?.byteLength >= COARSE_MIN_BYTES;
  });
}

// `coarse`: add the light first levels. `onProgress(step)`: "coarse" while
// they are made, "write" while the container is written.
async function finishOneExport(prepared, { coarse = true, onProgress = () => {} } = {}) {
  const { manifest, files, embedded, linked, problems } = prepared;
  if (coarse) {
    const candidates = coarseCandidates(prepared);
    if (candidates.length) {
      onProgress("coarse");
      const { buildCoarseGlb } = await Promise.resolve().then(function () { return oneCoarse; });
      for (const part of candidates) {
        const fine = partLods(part)[0].path;
        try {
          const result = await buildCoarseGlb(files[fine]);
          if (!result) continue;
          const path = fine.replace(/\.glb$/i, ".coarse.glb");
          files[path] = result.bytes;
          // A new part object: an opened .one4d's own manifest stays as it is.
          const { path: _path, lods: _lods, ...rest } = part;
          manifest.parts = manifest.parts.map((item) => (item === part ? { ...rest, lods: [{ path }, { path: fine }] } : item));
        } catch (error) {
          problems.push(`${part.id}: no light first level (${error.message})`);
        }
      }
    }
  }
  onProgress("write");
  const { bytes, manifest: written } = await writeOneContainer(manifest, files, { deflate: platformDeflate });
  return { bytes, manifest: written, embedded, linked, problems };
}

async function buildOneExport(Viewer, options = {}) {
  return finishOneExport(await prepareOneExport(Viewer), options);
}

function download(bytes, fileName) {
  const url = URL.createObjectURL(new Blob([bytes], { type: "application/octet-stream" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function oneExportFileName() {
  return `${safeName(modelBasename(core.fileObject.basename || "model"))}.one4d`;
}

async function exportOneContainer(Viewer, { save = true, coarse = true, onProgress } = {}) {
  const result = await buildOneExport(Viewer, { coarse, onProgress });
  const fileName = oneExportFileName();
  if (save) download(result.bytes, fileName);
  result.problems.forEach((problem) => console.warn(`[one export] ${problem}`));
  return { ...result, fileName };
}

export { OneExportUnsupported, buildOneExport, coarseCandidates, exportOneContainer, finishOneExport, oneExportFileName, prepareOneExport };
//# sourceMappingURL=one-export-BZkcvTDs.js.map
