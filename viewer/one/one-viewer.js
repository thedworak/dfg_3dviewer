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
  gltfDependencies,
  openOneContainer,
  partLods,
  primaryPart,
  timelineForViewer,
  urlSource,
  ONE_PART_KINDS,
} from "./one-container.js";
import { chooseLevel, screenMeasure } from "./one-lod.js";
import { createOneLog } from "./one-log.js";

const sizeText = (bytes) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(2)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

// Object URLs of the files of the container shown (parts read by URL,
// files its scene manifest names), released with the next container.
let containerUrls = [];

function releaseContainerUrls() {
  containerUrls.forEach((url) => URL.revokeObjectURL(url));
  containerUrls = [];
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
  // Streamed: as far as the coarsest level of every part shown (and what
  // lies before it: the preview, the scene), then the stream waits for
  // the finer levels to be asked for.
  if (source.want) {
    const ends = shownParts(one.manifest).filter((part) => !isDeferred(part)).map((part) => {
      const info = one.manifest.files?.[partLods(part)[0].path];
      return info ? info.offset + (info.length ?? info.size) : Infinity;
    });
    source.want(Math.max(0, ...ends));
  }
  one.log = log;
  describeContainer(one, source);
  return one;
}

// What the file holds, and what the same would be as ordinary files: each
// part's finest level, the scene and its files - not the coarser levels or
// the preview, which only the .one4d has.
function describeContainer(one, source) {
  const { manifest, log } = one;
  const files = manifest.files || {};
  const parts = shownParts(manifest);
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
  log.setFilesBytes(ordinary);
  const stored = (path) => files[path]?.length ?? files[path]?.size ?? 0;
  const first = parts.filter((part) => !isDeferred(part));
  log.setOneBytes(
    first.reduce((sum, part) => sum + stored(partLods(part)[0].path), 0),
    parts.reduce((sum, part) => sum + partLods(part).slice(isDeferred(part) ? 0 : 1).reduce((n, lod) => n + stored(lod.path), 0), 0),
  );
  log.event(`As ordinary files (each part's full file and the scene's files): ${sizeText(ordinary)} to download before the model can be used`);
}

// A level's bytes are kept once read (up to BYTE_CACHE_LIMIT for the
// container): going back to a level read before reads nothing again. A
// read under way is shared too: a level asked for while its prefetch is
// still downloading waits for that download instead of starting another.
const BYTE_CACHE_LIMIT = 512 * 1024 * 1024;
function readCached(one, path) {
  one.byteCache ??= new Map();
  if (!one.byteCache.has(path)) {
    const pending = one.readFile(path).then((data) => {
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
  return gltfDependencies(path, await readCached(one, path)).filter((file) => one.has(file));
}
// A level's bytes, with those of the files its .gltf names: read together
// (what a prefetch reads too).
async function readLevel(one, path) {
  const [data] = await Promise.all([readCached(one, path), levelFiles(one, path).then((files) => Promise.all(files.map((file) => readCached(one, file))))]);
  return data;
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
  const primary = primaryPart(manifest);
  const parts = (manifest.parts || []).filter((part) => ONE_PART_KINDS.includes(part.kind)
    && ["mesh", "points", "splats"].includes(part.kind) && part.hidden !== true);
  return [primary, ...parts.filter((part) => part !== primary)].filter(Boolean);
}

// A part loaded later (`load: "later"`, e.g. a building's inside): not
// shown at first; read once the other parts have the levels the view calls
// for, or at once when the camera goes inside them.
export const isDeferred = (part) => part?.load === "later";

export const needsWebGL = (manifest) => shownParts(manifest).some((part) => part.kind !== "mesh");

const extensionOf = (path) => String(path).split(".").pop().toLowerCase();

// The object of one level of a part. `loaders`: the viewer's loaders
// ({ gltf(url), las(url, options), splats(buffer, options) }).
async function buildLevel(one, part, level, loaders) {
  if (level < 0) {
    // Not loaded yet (a part loaded later): an empty place for it.
    const empty = new THREE.Group();
    empty.name = `one-${part.id}`;
    empty.userData.onePart = { id: part.id, kind: part.kind, level: -1, path: null };
    return empty;
  }
  const lod = partLods(part)[level];
  const data = part.kind === "mesh" ? await readLevel(one, lod.path) : await readCached(one, lod.path);
  const ext = extensionOf(lod.path);
  let size = data.byteLength;
  const name = `one-${part.id}`;
  let object;
  if (part.kind === "mesh") {
    if (!["glb", "gltf"].includes(ext)) throw new Error(`${lod.path}: a mesh part is glTF (.glb, .gltf) in this version`);
    const level = await levelUrl(one, lod.path, data);
    const { url } = level;
    size = level.size;
    try {
      object = await loaders.gltf(url);
    } finally {
      URL.revokeObjectURL(url);
    }
  } else if (part.kind === "points") {
    if (!["las", "laz"].includes(ext)) throw new Error(`${lod.path}: a point cloud part is LAS/LAZ (COPC) in this version`);
    // The worker reads the cloud by URL; the URL lives as long as the page
    // (it streams in batches after this returns).
    const url = await containerUrl(one, lod.path);
    ({ object } = await loaders.las(url, { name: part.label || part.id, compressed: ext === "laz" }));
    // The loader centres a scan on itself; in a .one4d the parts share the
    // file's coordinates, so the cloud goes back to where it was measured
    // (its centre, Z-up in the file, turned Y-up as the points are).
    const cloud = object.children.find((child) => child.userData?.pointCloud);
    const centre = cloud?.userData.pointCloud.originOffset;
    if (Array.isArray(centre) && centre.length === 3) cloud.position.set(centre[0], centre[2], -centre[1]);
  } else if (part.kind === "splats") {
    // `lighting`: the splats' lighting volume (worker/splat_volume.py).
    const volumeUrl = part.lighting && one.has(part.lighting) ? await containerUrl(one, part.lighting) : null;
    object = await loaders.splats(data.slice().buffer, { fileName: lod.path, name: part.label || part.id, volumeUrl });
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
// `loaders` as for buildLevel.
export function createOneLod(one, loaders) {
  const parts = shownParts(one.manifest);
  if (!parts.length) throw new Error("The .one4d file has no part this viewer shows (mesh, points, splats)");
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
    refinable: parts.some((part) => partLods(part).length > 1 || isDeferred(part)),
    // The levels shown first: level 0, nothing yet of a part loaded later.
    firstLevels: () => parts.map((part) => (isDeferred(part) ? -1 : 0)),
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
    // The bytes of the next finer level of every part, fetched now in the
    // background (readCached): the download overlaps the camera's intro
    // flight, and the level is ready once the camera calls for it.
    // `only`: these parts (the primary one at once, the rest once the
    // scene - its timeline - says which are shown); parts hidden now are
    // left until they show.
    prefetchNext({ only = null } = {}) {
      return Promise.all(parts.map((part) => {
        if (only && !only.includes(part.id)) return null;
        if (!isShown(shown.get(part.id)?.object)) return null;
        const lods = partLods(part);
        const next = (shown.get(part.id)?.level ?? 0) + 1;
        if (next >= lods.length || one.byteCache?.has(lods[next].path)) return null;
        const info = one.manifest.files?.[lods[next].path];
        one.log?.event(`${part.id}: level ${next} prefetching in the background (${sizeText(info?.length ?? info?.size ?? 0)})`);
        return (part.kind === "mesh" ? readLevel(one, lods[next].path) : readCached(one, lods[next].path)).catch(() => null);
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
        if (settled || inside) {
          waiting.filter((part) => !released.has(part.id)).forEach((part) => {
            released.add(part.id);
            one.log?.event(`${part.id}: loading now (${inside ? "the camera is inside" : "the rest is in"})`);
          });
        }
        parts.forEach((part, index) => {
          if (released.has(part.id) && levels[index] < 0) levels[index] = 0;
        });
      }
      return levels;
    },
    // The level one part's size on screen calls for.
    wantedOf(part, camera, viewHeight) {
      const lods = partLods(part);
      const current = shown.get(part.id);
      if (current && !isShown(current.object)) return current.level;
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
export async function applyOneScene(one, Viewer) {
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
      if (Viewer.import3IFManifest?.(scene, { quiet: true })) return;
      console.warn(`[one] ${manifest.scene}: not imported (invalid or newer AIM3D manifest)`);
    } catch (error) {
      console.warn(`[one] ${manifest.scene}: ${error.message}`);
    }
  }
  if (manifest.certainty) Viewer.setCertaintyScale?.(manifest.certainty);
  const timeline = timelineForViewer(manifest);
  if (timeline) Viewer.apply3IFManifestTimeline?.(timeline);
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
