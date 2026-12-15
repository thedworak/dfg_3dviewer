// The One (.one4d) in the viewer: the container opened (from a File, or by
// URL with Range requests), its parts built into three.js objects and its
// timeline, Level of Certainty scale and scene manifest handed to the
// viewer's own tools. Loaded with the first .one4d (loaders.js).
//
// Shown: one object per part, named "one-<part id>" (the names the
// container's timeline stages refer to, one-container.js
// timelineForViewer), under one root - or the part's object itself when
// the container has one part. Each part is shown at its coarsest level of
// detail first; then every part gets the level its size on screen calls
// for (createOneLod), and again whenever the camera moves enough to change
// it: nearer, finer; further, coarser.

import THREE from "../init.js";
import { loadIfcProperties } from "../ifc-properties.js";
import {
  blobSource,
  bufferSource,
  gltfDependencies,
  openOneContainer,
  partLods,
  primaryPart,
  timelineForViewer,
  urlSource,
  variantParts,
  variantsForViewer,
  ONE_PART_KINDS,
} from "./one-container.js";
import { chooseLevel, screenMeasure } from "./one-lod.js";
import { createOneLog } from "./one-log.js";
import { applyRefinement, isRefinementPath } from "./one-refine.js";
import { isClustersPath } from "./one-clusters.js";
import { containerRangeUrl } from "./one-range-url.js";
import { checkSignedFile, verifyManifestSignature } from "./one-signature.js";
import { core, setCore } from "../core.js";
import { t } from "../i18n-utils.js";
import { getViewerSideStack } from "../ui/side-stack.js";
import { applyCamera, manifestScenes, readSceneContent, scenePlacements } from "../IIIF/presentation4.js";
import { toastHelper } from "../viewer-utils.js";

const sizeText = (bytes) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(2)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

// Object URLs of the files of the container shown (parts read by URL,
// files its scene manifest names), released with the next container.
let containerUrls = [];
// And the range URLs of paged .rad files (one-range-url.js): their release().
let rangeReleases = [];

function releaseContainerUrls() {
  containerUrls.forEach((url) => URL.revokeObjectURL(url));
  containerUrls = [];
  rangeReleases.forEach((release) => release());
  rangeReleases = [];
}

async function containerUrl(one, path, type = "", { quiet = false } = {}) {
  one.objectUrls ??= new Map();
  if (!one.objectUrls.has(path)) {
    // The same bytes as a level of a part read before (readCached): a scan
    // handed to its worker by URL is not downloaded twice.
    const data = await readCached(one, path);
    if (one.objectUrls.has(path)) return one.objectUrls.get(path);
    if (!quiet) one.log?.event(`${path}: ${sizeText(data.byteLength)} from the container`);
    const url = URL.createObjectURL(new Blob([data], { type: type || one.manifest.files?.[path]?.mediaType || "" }));
    one.objectUrls.set(path, url);
    containerUrls.push(url);
  }
  return one.objectUrls.get(path);
}

let currentLog = null;
let currentSource = null;

// How a .one4d on a server is read: "stream" (one request for one.json
// and the coarsest level, going on as levels are asked for: the default,
// a round trip sooner) or "ranges" (a Range request per part);
// ?oneRead= in the page's address picks one.
export function oneReadMode() {
  const asked = new URLSearchParams(window.location.search).get("oneRead");
  return asked === "ranges" || asked === "stream" ? asked : ONE_READ_DEFAULT;
}
const ONE_READ_DEFAULT = "stream";

export async function openOneForViewer(modelPath, file = null) {
  loadStoredIndex();
  releaseContainerUrls();
  currentLog?.dispose();
  // The last file's download, if it still runs, stops.
  currentSource?.close?.();
  currentSource = null;
  const name = file?.name || String(modelPath).split(/[?#]/)[0].split("/").pop();
  const absolute = file ? null : new URL(modelPath, window.location.href).href;
  const log = createOneLog(name, absolute);
  currentLog = log;
  log.event(file ? `Opening ${name} from this device` : `Opening ${name}`);
  let source;
  if (file) {
    source = blobSource(file);
    const read = source.read.bind(source);
    source.read = async (offset, length) => {
      const started = performance.now();
      const bytes = await read(offset, length);
      log.read({ offset, length: bytes.byteLength, started, ended: performance.now() });
      return bytes;
    };
  } else {
    source = await urlSource(absolute, { onRead: (info) => log.read(info), stream: oneReadMode() === "stream" });
  }
  currentSource = source;
  const one = await openOneContainer(source);
  showPoster(one);
  // Streamed: as far as the coarsest level of every part shown (and what
  // lies before it: the preview, the scene), then the stream waits for
  // the finer levels to be asked for.
  if (source.want) {
    // A COPC part is read node by node by its worker, a paged .rad chunk by
    // chunk by Spark: not in the stream.
    const first = shownParts(one.manifest).filter((part) => !isDeferred(part)).map((part) => partLods(part)[0].path).filter((path) => !isCopcPath(path) && !isPagedSplatPath(path));
    const ends = first.map((path) => {
      const info = one.manifest.files?.[path];
      return info ? info.offset + (info.length ?? info.size) : Infinity;
    });
    source.want(Math.max(0, ...ends));
    // Read before (the browser's store has them): the stream stops now.
    hasStoredParts(one, first).then((stored) => {
      if (stored) source.want(0);
    });
  }
  one.log = log;
  // What a model it names (`compare.model`) is relative to.
  one.url = absolute;
  describeContainer(one, source);
  one.signature = checkSignature(one);
  return one;
}

// A signed container (one-signature.js): the signature checked at once
// (one.json alone), then every file the viewer reads against its signed
// hash; a file changed after signing turns the state to "changed".
// viewer.one.trustedKeys ({ keyId: name }) names the keys the deployment
// knows the holders of. Viewer.getOneSignature() gives the state.
const shortKey = (id) => (id ? `${id.slice(0, 8)}…` : "");
async function checkSignature(one) {
  const result = await verifyManifestSignature(one.manifest, { trustedKeys: core.CONFIG?.viewer?.one?.trustedKeys || {} });
  one.signatureState = { ...result, changed: [] };
  const by = result.signer?.name || "";
  if (result.status === "valid") {
    one.log?.event(`Signed${by ? ` by ${by}` : ""} (key ${result.keyId}${result.trusted ? `, known: ${result.trusted === true ? "trusted" : result.trusted}` : ", not a key this viewer knows"}), ${result.signed}: one.json as signed; each file checked as it is read`);
    toastHelper(result.trusted ? "oneSignedTrusted" : "oneSigned", "success", {
      key: "one-signature", duration: 6000, signer: by || shortKey(result.keyId), key8: shortKey(result.keyId),
      known: result.trusted === true ? by : result.trusted || "",
    });
  } else if (result.status === "invalid" || result.status === "unsupported") {
    one.log?.event(`Signature ${result.status}: ${result.message || ""}`);
    toastHelper(result.status === "invalid" ? "oneSignatureInvalid" : "oneSignatureUnsupported", "warning", { key: "one-signature", duration: 10000, signer: by || shortKey(result.keyId) });
  }
  return one.signatureState;
}

function checkReadFile(one, path, data) {
  if (!one.manifest.signature || one.signatureState?.status !== "valid") return;
  // After the part is in use: hashing takes no time from it.
  setTimeout(async () => {
    const ok = await checkSignedFile(one.manifest, path, data).catch(() => null);
    if (ok !== false || one.signatureState.changed.includes(path)) return;
    one.signatureState.changed.push(path);
    one.signatureState.status = "changed";
    one.log?.event(`${path}: not as signed (its SHA-256 differs)`);
    toastHelper("oneSignatureChanged", "warning", { key: "one-signature", replace: true, duration: 10000, path });
  }, 0);
}

// The file's preview picture (`preview`, the first part in the file) over
// the canvas while its coarsest level comes: on a slow line, something to
// look at seconds sooner. Gone once the model is shown (hidePoster).
let currentPoster = null;
function showPoster(one) {
  hidePoster();
  const path = one.manifest.preview;
  if (!path || !one.has(path) || !/^image\//.test(one.manifest.files?.[path]?.mediaType || "image/")) return;
  const canvas = document.getElementById("MainCanvas");
  const host = canvas?.parentElement;
  if (!host) return;
  const img = document.createElement("img");
  img.className = "one-poster";
  img.alt = "";
  img.setAttribute("aria-hidden", "true");
  Object.assign(img.style, {
    position: "absolute", inset: "0", width: "100%", height: "100%", objectFit: "contain",
    pointerEvents: "none", opacity: "0", transition: "opacity 0.3s ease", filter: "saturate(0.6) blur(1px)", zIndex: "1",
  });
  currentPoster = img;
  readCached(one, path).then((data) => {
    if (currentPoster !== img) return;
    img.src = URL.createObjectURL(new Blob([data], { type: one.manifest.files?.[path]?.mediaType || "image/png" }));
    img.onload = () => {
      URL.revokeObjectURL(img.src);
      if (currentPoster === img) img.style.opacity = "0.85";
    };
    if (getComputedStyle(host).position === "static") host.style.position = "relative";
    host.appendChild(img);
    one.log?.event(`${path}: the preview picture, until the model is shown`);
  }).catch(() => {});
}
export function hidePoster() {
  const img = currentPoster;
  currentPoster = null;
  if (!img) return;
  img.style.opacity = "0";
  setTimeout(() => img.remove(), 350);
}

// What the file holds, and what the same would be as ordinary files: each
// part's finest level, the scene and its files - not the coarser levels or
// the preview, which only the .one4d has.
function describeContainer(one, source) {
  const { manifest, log } = one;
  const files = manifest.files || {};
  const parts = shownParts(manifest).length ? shownParts(manifest) : (mediaPartsOf(manifest)?.parts || []);
  log.event(`one.json: ${parts.length} part(s), ${Object.keys(files).length} files, ${sizeText(source.size)} in all${source.streamed ? "; read as one stream, the coarsest level first" : source.rangeRequests === false ? "" : "; every part's place known: read by range"}`);
  parts.forEach((part) => {
    const lods = partLods(part);
    const sizes = lods.map((lod) => sizeText(files[lod.path]?.length ?? files[lod.path]?.size ?? 0));
    log.event(`  ${part.id} (${part.kind})${lods.length > 1 ? `: ${lods.length} levels, ${sizes.join(" / ")}` : `: ${sizes[0]}`}`);
  });
  const coarser = new Set(parts.flatMap((part) => partLods(part).slice(0, -1).map((lod) => lod.path)));
  const ordinary = Object.entries(files)
    .filter(([path]) => !coarser.has(path) && path !== manifest.preview)
    .reduce((sum, [, info]) => sum + (info.size || 0), 0);
  // The finest mesh levels: a GLB the browser parses before it is shown,
  // whatever file it comes in (one-log.js adds that time to the estimate).
  const meshes = parts.filter((part) => part.kind === "mesh")
    .reduce((sum, part) => sum + (files[partLods(part).at(-1).path]?.size || 0), 0);
  log.setFilesBytes(ordinary, meshes);
  const stored = (path) => files[path]?.length ?? files[path]?.size ?? 0;
  const first = parts.filter((part) => !isDeferred(part));
  log.setOneBytes(
    first.reduce((sum, part) => sum + stored(partLods(part)[0].path), 0),
    parts.reduce((sum, part) => sum + partLods(part).slice(isDeferred(part) ? 0 : 1).reduce((n, lod) => n + stored(lod.path), 0), 0),
  );
  log.event(`As ordinary files (each part's full file and the scene's files): ${sizeText(ordinary)} to download before the model can be used`);
}

// Parts kept in the browser's Cache Storage by their SHA-256 (one.json's
// files[path].sha256): a file opened again, or another file with the same
// part (a texture two files share), reads it from there, not the network.
// Stored only when the bytes match their hash; parts over PART_STORE_LIMIT
// are left out. ?oneCache=0 turns it off.
const PART_STORE = "one4d-parts-v1";
const PART_STORE_LIMIT = 256 * 1024 * 1024;
const partStoreOn = () => typeof caches !== "undefined" && window.isSecureContext !== false
  && new URLSearchParams(window.location.search).get("oneCache") !== "0";
const partKey = (sha) => new URL(`/__one4d/part/${sha}`, window.location.origin).href;
// The hashes in the store, listed once per file opened (storedIndex), so
// a read checks a Set - waiting for the store on every read, while the page
// is busy showing the model, cost over a second before the next level's
// request went out.
let storedIndex = null;
function loadStoredIndex() {
  if (!partStoreOn()) return Promise.resolve(new Set());
  storedIndex = caches.open(PART_STORE)
    .then((cache) => cache.keys())
    .then((requests) => new Set(requests.map((request) => request.url.split("/").pop())))
    .catch(() => new Set());
  return storedIndex;
}
async function cachedPart(sha, { index = true } = {}) {
  if (!sha || !partStoreOn()) return null;
  if (index) {
    // Not listed yet, or not there: read from the file at once.
    const listed = storedIndex && await Promise.race([storedIndex, Promise.resolve(null)]);
    if (!listed || !listed.has(sha)) return null;
  }
  try {
    const hit = await (await caches.open(PART_STORE)).match(partKey(sha));
    return hit ? new Uint8Array(await hit.arrayBuffer()) : null;
  } catch {
    return null;
  }
}
function storePart(sha, data) {
  if (!sha || !partStoreOn() || data.byteLength > PART_STORE_LIMIT) return;
  // After the part is in use: hashing and storing take no time from it.
  setTimeout(async () => {
    try {
      const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", data));
      const hex = [...digest].map((b) => b.toString(16).padStart(2, "0")).join("");
      if (hex !== sha) return;
      await (await caches.open(PART_STORE)).put(partKey(sha), new Response(data.slice(), { headers: { "Content-Type": "application/octet-stream" } }));
    } catch {
      // A full or unavailable store: the part is simply read again next time.
    }
  }, 0);
}
export const hasStoredParts = async (one, paths) => {
  const listed = await (storedIndex || loadStoredIndex());
  return paths.every((path) => listed.has(one.manifest.files?.[path]?.sha256));
};

// A level's bytes are kept once read (up to BYTE_CACHE_LIMIT for the
// container): going back to a level read before reads nothing again. A
// read under way is shared too: a level asked for while its prefetch is
// still downloading waits for that download instead of starting another.
const BYTE_CACHE_LIMIT = 512 * 1024 * 1024;
function readCached(one, path) {
  one.byteCache ??= new Map();
  if (!one.byteCache.has(path)) {
    const sha = one.manifest.files?.[path]?.sha256;
    const pending = cachedPart(sha).then((hit) => {
      if (hit) {
        one.log?.event(`${path}: ${sizeText(hit.byteLength)} from this browser's store (read before)`);
        return hit;
      }
      return one.readFile(path).then((data) => {
        storePart(sha, data);
        return data;
      });
    }).then((data) => {
      checkReadFile(one, path, data);
      (one.bytesReady ??= new Set()).add(path);
      one.cachedBytes = (one.cachedBytes || 0) + data.byteLength;
      if (one.cachedBytes > BYTE_CACHE_LIMIT) {
        one.byteCache.delete(path);
        one.cachedBytes -= data.byteLength;
      }
      return data;
    });
    one.byteCache.set(path, pending);
    pending.catch(() => one.byteCache.delete(path));
  }
  return one.byteCache.get(path);
}

// The files a level's .gltf names (its buffers and images: "textures/…"
// next to it in the container), as container paths; none for a .glb.
async function levelFiles(one, path) {
  if (extensionOf(path) !== "gltf") return [];
  const files = gltfDependencies(path, await readCached(one, path)).filter((file) => one.has(file));
  (one.levelFilesOf ??= new Map()).set(path, files);
  return files;
}
// A level's bytes, with those of the files its .gltf names: read together
// (what a prefetch reads too).
async function readLevel(one, path) {
  const [data] = await Promise.all([readCached(one, path), levelFiles(one, path).then((files) => Promise.all(files.map((file) => readCached(one, file))))]);
  return data;
}
// A mesh level's bytes, with those of the level it refines (and so on).
// A cluster mesh is read by its stream, by the camera: only what it refines.
function readMeshLevel(one, lods, level) {
  const lod = lods[level];
  const base = Number.isInteger(lod.refines) && lod.refines >= 0 && lod.refines < level ? readMeshLevel(one, lods, lod.refines) : null;
  if (isClustersPath(lod.path)) return Promise.resolve(base);
  return Promise.all([readLevel(one, lod.path), base]).then(([data]) => data);
}
// A URL the glTF loader opens: the .glb's bytes, or the .gltf with every
// file it names turned into the URL of that file from the container (a
// texture two levels or two parts share is read once).
async function levelUrl(one, path, data) {
  if (extensionOf(path) !== "gltf") return { url: URL.createObjectURL(new Blob([data], { type: "model/gltf-binary" })), size: data.byteLength };
  const json = JSON.parse(new TextDecoder().decode(data));
  let size = data.byteLength;
  for (const item of [...(json.buffers || []), ...(json.images || [])]) {
    if (!item.uri || /^(data|blob|https?):/i.test(item.uri)) continue;
    const [file] = gltfDependencies(path, new TextEncoder().encode(JSON.stringify({ buffers: [{ uri: item.uri }] })));
    if (!one.has(file)) continue;
    size += one.manifest.files?.[file]?.size || 0;
    item.uri = await containerUrl(one, file, "", { quiet: true });
  }
  return { url: URL.createObjectURL(new Blob([JSON.stringify(json)], { type: "model/gltf+json" })), size };
}

// The parts drawn by this version (others are kept in the file, skipped).
export function shownParts(manifest) {
  const parts = (manifest.parts || []).filter((part) => ONE_PART_KINDS.includes(part.kind)
    && ["mesh", "points", "splats", "tiles"].includes(part.kind) && part.hidden !== true);
  // The primary part first, if it is one of them.
  const primary = parts.includes(primaryPart(manifest)) ? primaryPart(manifest) : parts[0];
  return [primary, ...parts.filter((part) => part !== primary)].filter(Boolean);
}

// Parts the viewer opens with its own reader of that kind of file.
export const ONE_MEDIA_KINDS = ["volume", "image", "audio"];

// A file with no 3D part shown, whose primary part is a volume, a 2D image
// or a sound: { kind, parts } opened like that file on its own (volume.js,
// image2d.js, audio.js), read from the container. Images: every image part
// shown, the primary first, as a set. null for any other file.
export function mediaPartsOf(manifest) {
  if (shownParts(manifest).length) return null;
  const shown = (manifest.parts || []).filter((part) => ONE_MEDIA_KINDS.includes(part.kind) && part.hidden !== true && partLods(part).length);
  const primary = shown.find((part) => part.role === "primary") || shown[0];
  if (!primary) return null;
  const parts = primary.kind === "image"
    ? [primary, ...shown.filter((part) => part.kind === "image" && part !== primary)]
    : [primary];
  return { kind: primary.kind, parts };
}

// A file of the container as a File named by its path (readers find a
// header's data file or a series' other slices by that name).
export async function containerFile(one, path) {
  const type = one.manifest.files?.[path]?.mediaType || "";
  return new File([await readCached(one, path)], path, type ? { type } : {});
}

// A volume's other files, as Files: those in the folder of its path, for
// the formats that need them (a header's data file, the rest of a DICOM
// series, the other slices of a stack).
export async function containerSiblings(one, path) {
  if (!/\.(mhd|nhdr|hdr|dcm|dicom|tiff?|png|jpe?g|bmp)$/i.test(path)) return null;
  const folder = path.includes("/") ? path.slice(0, path.lastIndexOf("/") + 1) : "";
  const names = Object.keys(one.manifest.files || {})
    .filter((name) => name.startsWith(folder) && !name.slice(folder.length).includes("/"));
  return Promise.all(names.map((name) => containerFile(one, name)));
}

// stepToward: a finer level that comes within this many seconds is gone to
// directly; else an intermediate level, if one comes within this share of
// the finer one's time.
// (The speed is measured on the first reads, small ones: on a fast line
// it comes out low, hence a generous limit.)
const DIRECT_SECONDS = 15;
const INTERMEDIATE_SHARE = 0.25;
// ... and only if it costs at most this share of the finer level's bytes:
// the wait for the finer level grows by that much at most (measured: a
// 6.4 MB intermediate before a 38.7 MB level made the latter 7 s later on
// 4G).
const INTERMEDIATE_BYTES = 0.1;

// A level's bytes still to read (as stored: deflated or not). A .gltf's
// files: those not read yet, once its JSON is in; before, the level's
// `bytes` in one.json (the writer counts them). A level that refines
// another: its own bytes and those of the level it grows that are not in.
function levelBytes(one, lods, level) {
  const lod = lods[level];
  const stored = (file) => one.manifest.files?.[file]?.length ?? one.manifest.files?.[file]?.size ?? 0;
  const path = lod.path;
  if (Number.isInteger(lod.refines) && lod.refines >= 0 && lod.refines < level) {
    // A cluster mesh: its first clusters, a few per cent of it.
    const own = isClustersPath(path) ? Math.min(stored(path), 256 * 1024) : stored(path);
    return (one.bytesReady?.has(path) ? 0 : own) + levelBytes(one, lods, lod.refines);
  }
  if (extensionOf(path) !== "gltf") return one.bytesReady?.has(path) ? 0 : stored(path);
  const files = one.levelFilesOf?.get(path);
  if (!files) return Number.isFinite(lod.bytes) ? lod.bytes : stored(path);
  return [path, ...files].reduce((sum, file) => sum + (one.bytesReady?.has(file) ? 0 : stored(file)), 0);
}

// A part loaded later (`load: "later"`, e.g. a building's inside): not
// shown at first; read once the other parts have the levels the view calls
// for, or at once when the camera goes inside them.
export const isDeferred = (part) => part?.load === "later";
const isCopcPath = (path) => /\.copc\.laz$/i.test(String(path || ""));
const isPagedSplatPath = (path) => /\.rad$/i.test(String(path || ""));

// A file whose one shown part is a tileset (`kind: "tiles"`, a 3D Tiles
// tileset.json) or a Potree 2 point cloud (`kind: "points"`, its
// metadata.json): shown by the viewer's streaming renderer (tiles.js),
// reading only the tiles the camera needs from the container. null for any
// other file.
export function tiledPartOf(manifest) {
  const parts = shownParts(manifest).filter((part) => !isDeferred(part));
  if (parts.length !== 1) return null;
  const [part] = parts;
  const path = partLods(part).at(-1)?.path || "";
  if (part.kind === "tiles" && /\.json$/i.test(path)) return { part, path, format: "3dtiles" };
  if (part.kind === "points" && /(^|\/)metadata\.json$/i.test(path)) return { part, path, format: "potree" };
  return null;
}

// The URL a tileset in a container is opened at, under the page's own
// origin (relative URLs in it resolve as on a server); the plugin below
// answers every request under it from the container.
export function containerTilesUrl(one, path) {
  one.tilesPrefix ??= `${window.location.origin}/__one4d/${Math.random().toString(36).slice(2)}/`;
  return one.tilesPrefix + path.split("/").map(encodeURIComponent).join("/");
}

// A 3d-tiles-renderer plugin: requests under the container's prefix read
// from it - a whole file (tileset.json, a tile, metadata.json), or the
// byte range a Potree reader asks of octree.bin and hierarchy.bin (from
// the archive itself when the file is stored: one Range request).
export function containerTilesPlugin(one) {
  one.source.scatter?.();
  return {
    name: "ONE4D_CONTAINER",
    fetchData(url, options = {}) {
      const prefix = one.tilesPrefix;
      if (!prefix || !String(url).startsWith(prefix)) return null;
      const path = String(url).slice(prefix.length).split(/[?#]/)[0].split("/").map(decodeURIComponent).join("/");
      return (async () => {
        if (!one.has(path)) return new Response(null, { status: 404 });
        const headers = options.headers instanceof Headers ? Object.fromEntries(options.headers) : (options.headers || {});
        const range = /bytes=(\d+)-(\d*)/.exec(headers.Range || headers.range || "");
        if (range) {
          const size = one.manifest.files?.[path]?.size ?? 0;
          const start = Number(range[1]);
          const end = range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
          const bytes = await one.readRange(path, start, end - start + 1);
          return new Response(bytes, { status: 206, headers: { "Content-Range": `bytes ${start}-${start + bytes.byteLength - 1}/${size}` } });
        }
        return new Response(await readCached(one, path), { status: 200, headers: { "Content-Type": one.manifest.files?.[path]?.mediaType || "application/octet-stream" } });
      })();
    },
  };
}

export const needsWebGL = (manifest) => shownParts(manifest).some((part) => part.kind !== "mesh");

const extensionOf = (path) => String(path).split(".").pop().toLowerCase();

// A mesh level's object: a glTF read from the container, or - a level that
// refines another (`refines`, a .oneref: one-refine.js) - that level's
// object built afresh (from its bytes read before) and grown in place.
async function buildMeshLevel(one, part, level, loaders) {
  const lods = partLods(part);
  const lod = lods[level];
  if (Number.isInteger(lod.refines)) {
    if (!(lod.refines >= 0 && lod.refines < level)) throw new Error(`${lod.path}: refines level ${lod.refines}, not one before it`);
    const [base, data, { MeshoptDecoder }] = await Promise.all([
      buildMeshLevel(one, part, lod.refines, loaders),
      isClustersPath(lod.path) ? null : readCached(one, lod.path),
      import("three/examples/jsm/libs/meshopt_decoder.module.js"),
    ]);
    await MeshoptDecoder.ready;
    const ktx2Loader = await loaders.ktx2?.().catch(() => null);
    if (isClustersPath(lod.path)) {
      // Meshlets: read by the camera, cluster by cluster, by range when the
      // file is stored in the container (one-cluster-stream.js).
      const where = await one.locate(lod.path);
      // Read as one stream so far: from here on each read a range of its
      // own, not the stream going on through clusters nobody looks at.
      if (where?.stored) one.source?.scatter?.();
      const read = where?.stored
        ? (offset, length) => one.readRange(lod.path, offset, length)
        : async (offset, length) => (await readCached(one, lod.path)).subarray(offset, offset + length);
      const { attachClusterStream } = await import("./one-cluster-stream.js");
      const { header } = await attachClusterStream(base.object, {
        read,
        three: THREE,
        decoder: MeshoptDecoder,
        ktx2Loader,
        log: (text) => one.log?.event(`${part.id}: ${text}`),
        ...(loaders.meshletOptions?.() || {}),
      });
      one.log?.event(`${part.id}: level ${level} streams level ${lod.refines}'s meshes by the camera (${header.json.clusterCount} clusters${where?.stored ? ", read by range" : ""})`);
      return { object: base.object, size: base.size };
    }
    const result = await applyRefinement(base.object, data, { three: THREE, decoder: MeshoptDecoder, ktx2Loader });
    one.log?.event(`${part.id}: level ${level} refines level ${lod.refines} (${result.primitives} meshes grown, ${result.images} textures full size${result.skipped ? `, ${result.skipped} left as they were` : ""})`);
    return { object: base.object, size: base.size + data.byteLength };
  }
  if (isRefinementPath(lod.path)) throw new Error(`${lod.path}: a refinement names the level it refines (refines)`);
  const ext = extensionOf(lod.path);
  if (!["glb", "gltf"].includes(ext)) throw new Error(`${lod.path}: a mesh part is glTF (.glb, .gltf) in this version`);
  const data = await readLevel(one, lod.path);
  const { url, size } = await levelUrl(one, lod.path, data);
  try {
    // Timed from the bytes in hand to the object: what an ordinary GLB of
    // the same size would take too, after its download.
    const started = performance.now();
    const object = await loaders.gltf(url);
    one.log?.parsed?.(size, performance.now() - started);
    return { object, size };
  } finally {
    URL.revokeObjectURL(url);
  }
}

// A paged .rad of splats (stored in the container): Spark reads its header
// and then its chunks by range, the coarse ones first and finer ones where
// the camera looks - from the container itself (one-range-url.js), never
// the whole file. null when it cannot be paged (deflated, no paged loader,
// or Spark would not page it): read whole then.
async function pagedSplatLevel(one, part, lod, loaders) {
  if (!loaders.pagedSplats || extensionOf(lod.path) !== "rad") return null;
  const paged = await containerRangeUrl(one, lod.path);
  if (!paged) return null;
  const volumeUrl = part.lighting && one.has(part.lighting) ? await containerUrl(one, part.lighting) : null;
  const object = await loaders.pagedSplats(paged.url, { fileName: lod.path, name: part.label || part.id, volumeUrl });
  if (!object) {
    paged.release();
    return null;
  }
  object.userData.oneRangeUrl = paged.url;
  rangeReleases.push(paged.release);
  one.log?.event(`${part.id}: a paged .rad, its chunks read by range from the file (${sizeText((await one.locate(lod.path)).length)} in all)`);
  return object;
}

// The object of one level of a part. `loaders`: the viewer's loaders
// ({ gltf(url), las(url, options), splats(buffer, options),
// pagedSplats(url, options), ktx2(): the shared KTX2Loader }).
async function buildLevel(one, part, level, loaders) {
  if (level < 0) {
    // Not loaded yet (a part loaded later): an empty place for it.
    const empty = new THREE.Group();
    empty.name = `one-${part.id}`;
    empty.userData.onePart = { id: part.id, kind: part.kind, level: -1, path: null };
    return empty;
  }
  const lod = partLods(part)[level];
  const pagedSplats = part.kind === "splats" ? await pagedSplatLevel(one, part, lod, loaders) : null;
  // A COPC point cloud is read node by node by its worker, a paged .rad
  // chunk by chunk by Spark: not here.
  const data = part.kind === "mesh" || pagedSplats ? null
    : part.kind === "points" && /\.copc\.laz$/i.test(lod.path) ? new Uint8Array(0)
      : await readCached(one, lod.path);
  const ext = extensionOf(lod.path);
  let size = data?.byteLength ?? 0;
  const name = `one-${part.id}`;
  let object;
  if (part.kind === "mesh") {
    ({ object, size } = await buildMeshLevel(one, part, level, loaders));
  } else if (part.kind === "points") {
    if (!["las", "laz"].includes(ext)) throw new Error(`${lod.path}: a point cloud part is LAS/LAZ (COPC) in this version`);
    const where = /\.copc\.laz$/i.test(lod.path) ? await one.locate(lod.path) : null;
    if (where?.stored && (one.source.url || one.source.blob)) {
      // COPC, stored: the worker reads its nodes from the container itself,
      // by range (or slices the file), the coarsest first - never the
      // whole part.
      one.log?.event(`${part.id}: COPC, its octree read node by node from the file (${sizeText(where.length)} in all)`);
      ({ object } = await loaders.las(one.source.url || "copc.laz", {
        name: part.label || part.id,
        compressed: true,
        copc: one.source.url ? { offset: where.offset } : { blob: one.source.blob, offset: where.offset },
      }));
    } else {
      // The worker reads the cloud by URL; the URL lives as long as the
      // page (it streams in batches after this returns).
      const url = await containerUrl(one, lod.path);
      ({ object } = await loaders.las(url, { name: part.label || part.id, compressed: ext === "laz", ...(where ? { copc: { offset: 0 } } : {}) }));
    }
    // The loader centres a scan on itself; in a .one4d the parts share the
    // file's coordinates, so the cloud goes back to where it was measured
    // (its centre, Z-up in the file, turned Y-up as the points are).
    const cloud = object.children.find((child) => child.userData?.pointCloud);
    const centre = cloud?.userData.pointCloud.originOffset;
    if (Array.isArray(centre) && centre.length === 3) cloud.position.set(centre[0], centre[2], -centre[1]);
  } else if (pagedSplats) {
    object = pagedSplats;
  } else if (part.kind === "splats") {
    // `lighting`: the splats' lighting volume (worker/splat_volume.py).
    const volumeUrl = part.lighting && one.has(part.lighting) ? await containerUrl(one, part.lighting) : null;
    object = await loaders.splats(data.slice().buffer, { fileName: lod.path, name: part.label || part.id, volumeUrl });
  }
  // The part's whole extent (its finest level, in its own space): a
  // coarse level is smaller, and the model is placed by this (placeOnGrid).
  const bounds = part.bounds;
  if (Array.isArray(bounds?.min) && Array.isArray(bounds?.max) && [...bounds.min, ...bounds.max].length === 6
    && [...bounds.min, ...bounds.max].every(Number.isFinite)) {
    object.userData.oneBounds = new THREE.Box3(new THREE.Vector3(...bounds.min), new THREE.Vector3(...bounds.max));
  }
  // The part's place in the file's space (4x4, column-major as in glTF).
  if (Array.isArray(part.transform) && part.transform.length === 16) {
    const placed = new THREE.Group();
    new THREE.Matrix4().fromArray(part.transform).decompose(placed.position, placed.quaternion, placed.scale);
    placed.add(object);
    placed.animations = object.animations || [];
    object = placed;
  }
  object.name = name;
  object.userData.onePart = { id: part.id, kind: part.kind, level, path: lod.path };
  one.log?.event(`${part.id}: level ${level} built (${lod.path}, ${sizeText(size)})`, "level");
  if (part.certainty != null) object.userData.certainty = part.certainty;
  if (part.metadata) object.userData.oneMetadata = part.metadata;
  return object;
}

function assemble(objects, manifest) {
  if (objects.length === 1) return objects[0];
  const root = new THREE.Group();
  root.name = manifest.title || "one";
  objects.forEach((object) => root.add(object));
  root.animations = objects.flatMap((object) => object.animations || []);
  return root;
}

// ---------------------------------------------------------------------------
// Levels of detail chosen by the camera

// Whether anything of `object` is drawn (the timeline hides stages and
// parts by their visibility).
function isShown(object) {
  if (!object) return true;
  for (let node = object; node; node = node.parent) if (!node.visible) return false;
  let drawn = false;
  object.traverseVisible((child) => {
    if (child.isMesh || child.isPoints) drawn = true;
  });
  return drawn;
}

// The parts and the levels they show, and roots built for other levels.
// `loaders` as for buildLevel. `sectioned()`: whether a section cuts the
// model now (the inside shows: parts loaded later come in at once).
export function createOneLod(one, loaders, { sectioned = () => false, requested = () => null } = {}) {
  const parts = shownParts(one.manifest);
  if (!parts.length) throw new Error("The .one4d file has no part this viewer shows (mesh, points, splats)");
  // The parts of the variants not shown first (`variants`): read once the
  // viewer shows or compares their variant - `requested()`, the node names
  // (one-<id>) it asks for.
  const variants = variantParts(one.manifest);
  const onDemand = (part) => variants.all.has(part.id) && !variants.first.has(part.id);
  const asked = new Set();
  const notYet = (part) => isDeferred(part) || onDemand(part);
  // part id -> { level, object } of the root shown.
  const shown = new Map();
  const sphereOf = new Map();
  const boxOf = new Map();
  // Parts loaded later, once released (see wanted()).
  const released = new Set();

  function assembleRoot(objects) {
    return assemble(objects, one.manifest);
  }

  return {
    parts,
    refinable: parts.some((part) => partLods(part).length > 1 || notYet(part)),
    // The levels shown first: level 0, nothing yet of a part loaded later
    // or of a variant not shown.
    firstLevels: () => parts.map((part) => (notYet(part) ? -1 : 0)),
    // A variant's part the viewer shows or compares now, not read yet.
    onDemandWaiting() {
      const waiting = parts.filter((part) => onDemand(part) && (shown.get(part.id)?.level ?? -1) < 0);
      if (!waiting.length) return false;
      const wantedNodes = requested();
      return waiting.some((part) => asked.has(part.id) || wantedNodes?.has(`one-${part.id}`));
    },
    // Whether every part loaded later is in (or there is none).
    deferredDone: () => parts.every((part) => !isDeferred(part) || (shown.get(part.id)?.level ?? -1) >= 0),
    levels: () => parts.map((part) => shown.get(part.id)?.level ?? 0),
    differs(levels) {
      return parts.some((part, index) => (shown.get(part.id)?.level ?? -1) !== levels[index]);
    },
    // A root with each part at `levels`: a part already at its level is
    // moved over, not built again (it leaves the old root).
    async rootFor(levels) {
      const objects = await Promise.all(parts.map((part, index) => {
        const current = shown.get(part.id);
        return current && current.level === levels[index] && parts.length > 1
          ? current.object
          : buildLevel(one, part, levels[index], loaders);
      }));
      return assembleRoot(objects);
    },
    // After `root` went on screen.
    commit(root) {
      parts.forEach((part) => {
        const object = parts.length === 1 ? root : root.getObjectByName(`one-${part.id}`);
        if (!object) return;
        shown.set(part.id, { level: object.userData.onePart?.level ?? 0, object });
        const box = new THREE.Box3().setFromObject(object);
        boxOf.set(part.id, box);
        sphereOf.set(part.id, box.getBoundingSphere(new THREE.Sphere()));
      });
    },
    // The level to build now on the way to `wanted`: a finer level whose
    // bytes would come soon (under DIRECT_SECONDS at `speed`, bytes per
    // millisecond) is gone to at once; a slower one goes through the finest
    // intermediate level that comes in under INTERMEDIATE_SHARE of its
    // time - something better soon, without downloading every level.
    stepToward(wanted, speed) {
      return parts.map((part, index) => {
        const current = shown.get(part.id)?.level ?? 0;
        const target = wanted[index];
        if (target <= current + 1 || !(speed > 0)) return target;
        const lods = partLods(part);
        const bytes = (level) => levelBytes(one, lods, level);
        const seconds = (level) => bytes(level) / speed / 1000;
        const finest = seconds(target);
        if (finest <= DIRECT_SECONDS) return target;
        for (let level = target - 1; level > current; level -= 1) {
          if (seconds(level) <= finest * INTERMEDIATE_SHARE && bytes(level) <= bytes(target) * INTERMEDIATE_BYTES) return level;
        }
        return target;
      });
    },
    // The bytes of the level each part goes to next, fetched now in the
    // background (readCached): the download overlaps the camera's intro
    // flight, and the level is ready once the camera calls for it. With a
    // camera, the level the view calls for (stepToward); without, the next
    // finer one. `only`: these parts (the primary one at once, the rest
    // once the scene - its timeline - says which are shown); parts hidden
    // now are left until they show.
    // Every part's bytes at `levels` (readLevel): what a prefetch reads.
    readLevels(levels) {
      return Promise.all(parts.map((part, index) => {
        const level = levels[index];
        if (!(level >= 0)) return null;
        const path = partLods(part)[level]?.path;
        if (!path) return null;
        if (isCopcPath(path)) return null;
        return (part.kind === "mesh" ? readMeshLevel(one, partLods(part), level) : readCached(one, path)).catch(() => null);
      }));
    },
    // On the way to `wanted` through `target`: the wanted levels' bytes
    // start as soon as the target's are in - the line never waits for a
    // level to be built.
    chainReads(target, wanted) {
      if (!this.differs(wanted) || target.every((level, index) => level === wanted[index])) return;
      this.readLevels(target).then(() => this.readLevels(wanted));
    },
    prefetchNext({ only = null, camera = null, viewHeight = 0, speed = 0 } = {}) {
      const wantedNow = camera ? this.wanted(camera, viewHeight) : null;
      const targets = wantedNow ? this.stepToward(wantedNow, speed) : null;
      if (targets) {
        const limited = (levels) => levels.map((level, index) => (!only || only.includes(parts[index].id) ? level : -1));
        this.chainReads(limited(targets), limited(wantedNow));
        const way = `Way to the levels the view calls for: ${parts.map((part, index) => (targets[index] !== wantedNow[index] ? `${part.id} ${targets[index]} then ${wantedNow[index]}` : `${part.id} ${wantedNow[index]} directly`)).join(", ")}${speed > 0 ? ` (line ≈ ${((speed * 8000) / 1e6).toFixed(1)} Mb/s)` : ""}`;
        if (way !== one.lastWay) one.log?.event(way);
        one.lastWay = way;
      }
      return Promise.all(parts.map((part, index) => {
        if (only && !only.includes(part.id)) return null;
        if (!isShown(shown.get(part.id)?.object)) return null;
        const lods = partLods(part);
        const current = shown.get(part.id)?.level ?? 0;
        const next = targets && targets[index] > current ? targets[index] : current + 1;
        if (next >= lods.length || one.byteCache?.has(lods[next].path)) return null;
        const info = one.manifest.files?.[lods[next].path];
        one.log?.event(`${part.id}: level ${next} prefetching in the background (${sizeText(info?.length ?? info?.size ?? 0)})`);
        if (isCopcPath(lods[next].path)) return null;
        return (part.kind === "mesh" ? readMeshLevel(one, lods, next) : readCached(one, lods[next].path)).catch(() => null);
      }));
    },
    // Why each part wants its level now: for the log.
    explain(camera, viewHeight, levels) {
      return parts.map((part, index) => {
        const sphere = sphereOf.get(part.id);
        if (levels[index] < 0) return `${part.id}: loaded later`;
        if ((shown.get(part.id)?.level ?? -1) < 0) return `${part.id} → level ${levels[index]} (loaded now)`;
        if (!sphere) return `${part.id} → ${levels[index]}`;
        const measure = screenMeasure(camera, sphere, viewHeight);
        const path = partLods(part)[levels[index]].path;
        const where = one.bytesReady?.has(path) ? " (in memory)" : one.byteCache?.has(path) ? " (downloading)" : "";
        return isShown(shown.get(part.id)?.object)
          ? `${part.id} ${Math.round(measure.share * 100)}% of the view → level ${levels[index]}${where}`
          : `${part.id} hidden → stays at level ${levels[index]}`;
      }).join("; ");
    },
    // Which parts are shown now (the timeline hides some): part of the
    // view the levels follow.
    visibleKey() {
      return parts.map((part) => (isShown(shown.get(part.id)?.object) ? 1 : 0)).join("");
    },
    // The levels the camera calls for now. A part the timeline hides keeps
    // its level until it shows. A part loaded later stays out until the
    // other parts have the levels the view calls for, or the camera is
    // inside them; then it comes in at the level the view calls for.
    wanted(camera, viewHeight) {
      const levels = parts.map((part) => (isDeferred(part) && (shown.get(part.id)?.level ?? -1) < 0 ? -1 : this.wantedOf(part, camera, viewHeight)));
      const waiting = parts.filter((part, index) => levels[index] < 0 && isDeferred(part));
      if (waiting.length) {
        const settled = parts.every((part, index) => isDeferred(part) || levels[index] === (shown.get(part.id)?.level ?? -1));
        const inside = parts.some((part) => !isDeferred(part) && boxOf.get(part.id)?.containsPoint(camera.position));
        const cut = !inside && sectioned();
        if (settled || inside || cut) {
          waiting.filter((part) => !released.has(part.id)).forEach((part) => {
            released.add(part.id);
            one.log?.event(`${part.id}: loading now (${inside ? "the camera is inside" : cut ? "a section shows the inside" : "the rest is in"})`);
          });
        }
        parts.forEach((part, index) => {
          if (released.has(part.id) && levels[index] < 0) levels[index] = 0;
        });
      }
      const wantedNodes = parts.some(onDemand) ? requested() : null;
      parts.forEach((part, index) => {
        if (!onDemand(part) || levels[index] >= 0) return;
        if (!asked.has(part.id) && wantedNodes?.has(`one-${part.id}`)) {
          asked.add(part.id);
          one.log?.event(`${part.id}: loading now (its variant is shown)`);
        }
        if (asked.has(part.id)) levels[index] = 0;
      });
      return levels;
    },
    // Parts loaded later the view calls for now (wanted() releases them):
    // their bytes fetched right away, built at the next step.
    watchDeferred(camera, viewHeight) {
      const before = released.size;
      const levels = this.wanted(camera, viewHeight);
      if (released.size > before) this.readLevels(levels.map((level, index) => (released.has(parts[index].id) ? level : -1)));
    },
    // The level one part's size on screen calls for.
    wantedOf(part, camera, viewHeight) {
      const lods = partLods(part);
      const current = shown.get(part.id);
      if (current && !isShown(current.object)) return current.level;
      // A cluster mesh chooses its detail by the camera itself, near or
      // far: gone to once the coarse level is shown, and kept.
      if (current && isClustersPath(lods[lods.length - 1]?.path)) return lods.length - 1;
      const sphere = sphereOf.get(part.id);
      if (!current || !sphere || sphere.isEmpty() || !Number.isFinite(sphere.radius)) return current?.level ?? 0;
      const worldScale = current.object.getWorldScale(new THREE.Vector3()).x;
      return chooseLevel(lods, screenMeasure(camera, sphere, viewHeight), current.level, Math.abs(worldScale) || 1);
    },
  };
}

// The container's scene manifest (an AIM3D manifest: annotations, camera,
// looks...), else its own timeline and certainty scale, applied over the
// model now shown.
// `over`: the AIM3DViewer block of the manifest that opened the file. Its
// own variants (and comparison) win over the container's: a manifest made
// to compare the file's parts in its own way.
export async function applyOneScene(one, Viewer, { over = null } = {}) {
  await applyOneSceneItself(one, Viewer);
  if (over?.variants) Viewer.apply3IFManifestVariants?.(over.variants, over.compare ?? null);
  // Not awaited: the shapes over time move in once read.
  startOneDeformations(one, Viewer).catch((error) => console.warn(`[one] deformation: ${error.message}`));
  // A manifest over the file with variants of its own: those, not the comparison.
  if (one.manifest.compare?.model && !over?.variants) {
    await compareWithModel(one, Viewer).catch((error) => {
      console.warn(`[one] compare.model ${one.manifest.compare.model}: ${error.message}`);
      toastHelper("variantAddError", "error", { reason: error.message });
    });
  }
}

// ---------------------------------------------------------------------------
// Several scenes

// The Scenes of the scene manifest, when it has several: a picker in the
// viewer's side stack; each Scene shows the parts it paints (the parts no
// Scene paints are always shown) and its own annotations.
function setupOneScenes(one, sceneJson, Viewer) {
  document.getElementById("viewerOneScenes")?.remove();
  Viewer.oneScenes = null;
  const listed = manifestScenes(sceneJson);
  if (listed.length < 2) return;
  const byPath = new Map();
  (one.manifest.parts || []).forEach((part) => partLods(part).forEach((lod) => byPath.set(lod.path, part.id)));
  const partOf = (url) => byPath.get(String(url || "").split(/[?#]/)[0].replace(/^\.\//, "")) ?? null;
  const scenes = listed.map((scene) => ({
    ...scene,
    parts: [...new Set(scenePlacements(sceneJson, scene.index).models.map((model) => partOf(model.url)).filter(Boolean))],
  }));
  const painted = new Set(scenes.flatMap((scene) => scene.parts));
  const state = { one, sceneJson, scenes, painted, active: core.activeScene, ui: null };
  Viewer.oneScenes = state;
  one.log?.event(`Scenes: ${scenes.map((scene) => `${scene.label || scene.index + 1}${scene.parts.length ? ` (${scene.parts.join(", ")})` : ""}`).join("; ")}`);

  // After a level of detail replaced the parts' objects too.
  Viewer.applyOneSceneVisibility = () => {
    if (Viewer.oneScenes !== state || core.oneContainer !== one) return;
    const shown = scenes.find((scene) => scene.index === state.active);
    if (!shown?.parts.length) return;
    painted.forEach((id) => {
      core.scene?.traverse((child) => {
        if (child.userData?.onePart?.id === id) child.visible = shown.parts.includes(id);
      });
    });
  };
  Viewer.getOneScenes = () => (Viewer.oneScenes === state ? scenes.map(({ index, id, label, parts }) => ({ index, id, label, parts })) : []);
  Viewer.getActiveOneScene = () => (Viewer.oneScenes === state ? state.active : null);
  Viewer.showOneScene = (which, { camera = true } = {}) => {
    if (Viewer.oneScenes !== state) return false;
    const scene = scenes.find((item) => item.index === Number(which) || (item.id && item.id === which));
    if (!scene) return false;
    const changed = scene.index !== state.active;
    state.active = scene.index;
    Viewer.activeScene = scene.index;
    setCore("activeScene", scene.index);
    Viewer.applyOneSceneVisibility();
    // Its annotations (import3IFManifest reads those of core.activeScene).
    Viewer.import3IFManifest?.(sceneJson, { only: new Set(["annotations"]), quiet: true });
    // The Scene's own camera (a PerspectiveCamera it paints), when another
    // Scene is picked.
    if (camera && changed) {
      const view = readSceneContent(sceneJson, scene.index).defaultCamera;
      if (view) applyCamera(view, Viewer);
    }
    state.ui?.buttons.forEach(({ scene: item, button }) => {
      const active = item.index === scene.index;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-checked", String(active));
    });
    window.Viewer?.syncCanvasRender?.();
    return true;
  };

  if (!core.container) return;
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  };
  const panel = el("section", "viewer-scenes");
  panel.id = "viewerOneScenes";
  panel.setAttribute("role", "group");
  const header = el("div", "viewer-variants_header");
  const title = el("span", "viewer-variants_title", t("manifesto.scenes", "Scenes"));
  const collapse = el("button", "viewer-variants_collapse", "–");
  collapse.type = "button";
  collapse.setAttribute("aria-label", t("manifesto.hideScenes", "Hide scenes"));
  header.append(title, collapse);
  const body = el("div", "viewer-variants_body");
  const list = el("div", "viewer-variants_list");
  list.setAttribute("role", "radiogroup");
  list.setAttribute("aria-label", t("manifesto.scenes", "Scenes"));
  const buttons = scenes.map((scene) => {
    const button = el("button", "viewer-variants_item");
    button.type = "button";
    button.setAttribute("role", "radio");
    button.dataset.scene = String(scene.index);
    button.append(el("span", "viewer-variants_name", scene.label || t("manifesto.sceneNumber", { number: scene.index + 1 }, "Scene {number}")));
    button.addEventListener("click", () => Viewer.showOneScene(scene.index));
    list.append(button);
    return { scene, button };
  });
  body.append(list);
  panel.append(header, body);
  ["pointerdown", "pointerup", "wheel", "keydown"].forEach((type) => panel.addEventListener(type, (event) => event.stopPropagation()));
  collapse.addEventListener("click", () => {
    panel.classList.toggle("is-collapsed");
    collapse.textContent = panel.classList.contains("is-collapsed") ? "+" : "–";
  });
  getViewerSideStack()?.append(panel);
  state.ui = { panel, buttons };
  Viewer.showOneScene(state.active);
}

// ---------------------------------------------------------------------------
// A comparison with another model

// `compare.model`: another .one4d (or a GLB) - a file of this container,
// or an address relative to it - opened as a variant beside this file's
// own parts and compared with them (editor/compare.js): the two whole
// models, side by side or split by a divider.
async function compareWithModel(one, Viewer) {
  const { compare, title } = one.manifest;
  const ref = String(compare.model);
  // Once per file. A manifest over it applies the scene again, and its
  // import has put the variants away: the model read then comes back.
  if (one.comparedWith) {
    const { id, variants, mode, left } = one.comparedWith;
    if (!id || core.oneContainer !== one) return;
    if (!Viewer.variantsState?.items?.some((item) => item.id === id)) Viewer.apply3IFManifestVariants?.(variants, null);
    if (!Viewer.isComparing?.()) Viewer.openCompare?.({ mode, left, right: id });
    return;
  }
  one.comparedWith = { ref };
  let bytes;
  if (one.has(ref)) bytes = await readCached(one, ref);
  else {
    const url = new URL(ref, one.url || window.location.href).href;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    bytes = new Uint8Array(await response.arrayBuffer());
  }
  if (core.oneContainer !== one || !Viewer.addVariant) return;
  const own = shownParts(one.manifest).map((part) => `one-${part.id}`);
  // With variants already: the other model is one more, compared with the
  // one shown.
  const shown = Viewer.hasVariants?.() ? Viewer.getActiveVariant?.()?.id : null;
  const id = await Viewer.addVariant({
    data: bytes,
    fileName: ref.split(/[?#]/)[0].split("/").pop(),
    label: compare.label || "",
    replaces: own,
    originalLabel: compare.originalLabel || title || "",
    quiet: true,
  });
  one.log?.event(`Compared with ${ref} (variant ${id})`);
  const mode = compare.mode === "swipe" ? "swipe" : "split";
  one.comparedWith = { ref, id, variants: Viewer.getVariantsForExport?.(), mode, left: shown || "original" };
  Viewer.openCompare?.({ mode, left: shown || "original", right: id });
}

// Another .one4d as one object: its mesh parts at their finest GLB level,
// each in its place. `glb`: those bytes when it is one part placed as it
// is (kept as the variant's file by Save as .one4d), else null.
export async function oneAsObject(bytes, loadGlb) {
  const other = await openOneContainer(bufferSource(bytes));
  const parts = shownParts(other.manifest).filter((part) => part.kind === "mesh");
  if (!parts.length) throw new Error("the .one4d has no mesh part");
  const group = new THREE.Group();
  group.name = other.manifest.title || "one";
  let glb = null;
  for (const part of parts) {
    const level = [...partLods(part)].reverse().find((lod) => /\.glb$/i.test(lod.path));
    if (!level) throw new Error(`part ${part.id}: no GLB level`);
    const data = await other.readFile(level.path);
    let object = await loadGlb(data);
    if (Array.isArray(part.transform) && part.transform.length === 16) {
      const placed = new THREE.Group();
      new THREE.Matrix4().fromArray(part.transform).decompose(placed.position, placed.quaternion, placed.scale);
      placed.add(object);
      object = placed;
    }
    object.name = `${part.id}`;
    group.add(object);
    if (parts.length === 1 && !part.transform) glb = data;
  }
  return { object: group, glb, title: other.manifest.title || null };
}

// The mesh parts' shapes over time (`deformation`, one-deformation.js):
// read, then their vertices follow the timeline's year (the timeline calls
// Viewer.applyOneDeformation every frame). A level whose vertices are not
// the deformation's (a coarser one) keeps its shape.
async function startOneDeformations(one, Viewer) {
  const parts = shownParts(one.manifest).filter((part) => part.kind === "mesh" && part.deformation?.path && one.has(part.deformation.path));
  // Once per file (a manifest over it applies the scene again).
  if (!parts.length || one.deformationsStarted) return;
  one.deformationsStarted = true;
  const { readDeformation, deformationTargets, applyDeformationAt } = await import("./one-deformation.js");
  const entries = [];
  for (const part of parts) {
    try {
      const deformation = readDeformation(part.deformation, await readCached(one, part.deformation.path));
      entries.push({ part, deformation, object: null, targets: null, year: null });
      one.log?.event(`${part.deformation.path}: ${part.id}'s shape in ${deformation.years.length} years (${deformation.years.join(", ")}), ${deformation.vertices} vertices`);
    } catch (error) {
      console.warn(`[one] ${part.deformation.path}: ${error.message}`);
    }
  }
  if (!entries.length || core.oneContainer !== one) return;
  const floatAttribute = (count) => new THREE.BufferAttribute(new Float32Array(count * 3), 3);
  const objectOf = (id) => {
    let found = null;
    core.scene?.traverse((child) => {
      if (!found && child.userData?.onePart?.id === id && child.userData.onePart.level >= 0) found = child;
    });
    return found;
  };
  one.deformations = entries;
  Viewer.applyOneDeformation = (year = Viewer.getTimelineYear?.()) => {
    if (core.oneContainer !== one) return;
    entries.forEach((entry) => {
      const at = Number.isFinite(year) ? year : entry.deformation.years.at(-1);
      // The same object (still in the scene) at the same year: nothing to do.
      if (entry.object?.parent && entry.year === at) return;
      if (!entry.object?.parent) {
        entry.object = objectOf(entry.part.id);
        entry.targets = entry.object ? deformationTargets(entry.object, entry.deformation.vertices) : null;
      }
      entry.year = at;
      if (entry.targets) applyDeformationAt(entry.deformation, entry.targets, at, floatAttribute);
    });
  };
  Viewer.applyOneDeformation();
}

async function applyOneSceneItself(one, Viewer) {
  const { manifest } = one;
  // A building's properties (`properties`: the <name>_ifc.json the
  // conversion writes, ifc-properties.js), for the primary part.
  const withProperties = shownParts(manifest).find((part) => part.properties && one.has(part.properties));
  if (withProperties) loadIfcProperties(await containerUrl(one, withProperties.properties, "application/json"));
  if (manifest.scene) {
    try {
      const scene = await embedContainerUrls(await one.readJSON(manifest.scene), one, manifest.scene);
      const aim = scene.AIM3DViewer || {};
      const annotations = (scene.items || []).flatMap((item) => (item.annotations || []).flatMap((page) => page.items || [])).length;
      one.log?.event(`Scene ${manifest.scene}: ${[
        annotations && `${annotations} annotations`,
        aim.timeline?.stages?.length && `timeline ${aim.timeline.stages.length} stages`,
        aim.certainty && "certainty scale",
        aim.sounds?.sources?.length && `${aim.sounds.sources.length} sound(s)`,
        aim.data && "data table",
        aim.measurements?.length && `${aim.measurements.length} measurements`,
        aim.location && "place and sun",
      ].filter(Boolean).join(", ")}`);
      if (Viewer.import3IFManifest?.(scene, { quiet: true })) {
        // The container's own variants, unless the scene gives some.
        if (!scene.AIM3DViewer?.variants) applyOneVariants(manifest, Viewer);
        // one.json's timeline and certainty scale, unless the scene gives its own.
        if (!scene.AIM3DViewer?.certainty && manifest.certainty) Viewer.setCertaintyScale?.(manifest.certainty);
        const timeline = scene.AIM3DViewer?.timeline ? null : timelineForViewer(manifest);
        if (timeline) Viewer.apply3IFManifestTimeline?.(timeline);
        setupOneScenes(one, scene, Viewer);
        return;
      }
      console.warn(`[one] ${manifest.scene}: not imported (invalid or newer AIM3D manifest)`);
    } catch (error) {
      console.warn(`[one] ${manifest.scene}: ${error.message}`);
    }
  }
  if (manifest.certainty) Viewer.setCertaintyScale?.(manifest.certainty);
  const timeline = timelineForViewer(manifest);
  if (timeline) Viewer.apply3IFManifestTimeline?.(timeline);
  applyOneVariants(manifest, Viewer);
}

// `variants` (and `compare`) of one.json as the viewer's variants panel and
// comparison (editor/compare.js).
function applyOneVariants(manifest, Viewer) {
  const variants = variantsForViewer(manifest);
  if (variants) Viewer.apply3IFManifestVariants?.(variants, manifest.compare ?? null);
}

// The scene manifest with every string naming a file of the container
// ("res/bell.mp3", "./res/bell.mp3") turned into that file's object URL:
// sounds, photos, data tables, maps, thumbnails, the environment map...
// are read from the container like from a server.
// The parts' own files (their levels) are left as they are: the scene names
// them only as IIIF identifiers, and reading them here would download a
// model nobody asked for yet.
export async function embedContainerUrls(value, one, scenePath = null, skip = null) {
  skip ??= new Set(shownParts(one.manifest).flatMap((part) => partLods(part).map((lod) => lod.path)));
  if (typeof value === "string") {
    const path = value.replace(/^\.\//, "");
    if (path && path !== scenePath && path !== "one.json" && !skip.has(path) && one.has(path)) return containerUrl(one, path);
    return value;
  }
  if (Array.isArray(value)) return Promise.all(value.map((item) => embedContainerUrls(item, one, scenePath, skip)));
  if (value && typeof value === "object") {
    const entries = await Promise.all(Object.entries(value).map(async ([key, item]) => [key, await embedContainerUrls(item, one, scenePath, skip)]));
    return Object.fromEntries(entries);
  }
  return value;
}
