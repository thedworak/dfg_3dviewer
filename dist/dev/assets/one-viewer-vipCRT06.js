import { a as core, N as openOneContainer, Q as bufferSource, h as partLods, R as toastHelper, S as variantParts, T as urlSource, U as ONE_PART_KINDS, V as primaryPart, X as loadIfcProperties, Y as timelineForViewer, Z as variantsForViewer, _ as manifestScenes, $ as scenePlacements, a0 as setCore, a1 as readSceneContent, a2 as applyCamera, G as getViewerSideStack, a3 as gltfDependencies, a4 as blobSource } from './main-CmwZEazX.js';
import { t } from './feature-icons-7SqMV4aZ.js';
import { verifyManifestSignature, checkSignedFile } from './one-signature-BNGbgA6B.js';
import { aM as Group, a1 as Matrix4, V as Vector3, du as Box3, G as Sphere, a9 as BufferAttribute, gc as THREE } from './three-DFOZOE3B.js';

// The One (.one4d): which level of detail a part needs, from its size on
// screen (docs/one-format.md, "Levels of detail"). Plain arithmetic, no
// three.js: the viewer (one-viewer.js createOneLod) passes its camera and
// the part's bounding sphere; the tests call it directly.

// A level's need, when its part's size on screen is known:
// - a level with `geometricError` (in the file's units, as in 3D Tiles) is
//   good enough while that error, projected, stays under MAX_SCREEN_ERROR
//   pixels: the coarsest such level is taken;
// - a level with `screenSize` (a share of the view's height) is used once
//   the part's bounding sphere covers that much of the view;
// - without either, the levels share the range DEFAULT_SIZES: with two,
//   the finer one from 30% of the view's height (a model framed in the
//   view covers 80-90% of it; zoomed out as far as the viewer goes, 20%).
const MAX_SCREEN_ERROR = 4;
const DEFAULT_SIZES = [0.3, 0.8];
// Coarser again only below this share of the threshold: no flicker at
// the edge.
const HYSTERESIS = 0.7;

function defaultScreenSize(level, count) {
  if (level === 0) return 0;
  if (count === 2) return DEFAULT_SIZES[0];
  const t = (level - 1) / Math.max(1, count - 2);
  return DEFAULT_SIZES[0] * (DEFAULT_SIZES[1] / DEFAULT_SIZES[0]) ** t;
}

// How big `sphere` (world space) is on screen: its diameter as a share of
// the view's height, and the pixels per world unit at its centre.
function screenMeasure(camera, sphere, viewHeight) {
  if (camera.isOrthographicCamera) {
    const span = (camera.top - camera.bottom) / camera.zoom;
    return { share: (2 * sphere.radius) / span, pixelsPerUnit: viewHeight / span };
  }
  const { position: p } = camera;
  const { center: c } = sphere;
  const centreDistance = Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z);
  const distance = Math.max(centreDistance - sphere.radius, sphere.radius * 0.05, 1e-6);
  const span = 2 * distance * Math.tan((camera.fov * Math.PI) / 360);
  return { share: (2 * sphere.radius) / span, pixelsPerUnit: viewHeight / span };
}

// The level a part needs, from the one it shows now (for the hysteresis).
function chooseLevel(lods, measure, current = 0, worldScale = 1) {
  const count = lods.length;
  if (count < 2) return 0;
  const errors = lods.every((lod) => Number.isFinite(lod.geometricError));
  if (errors) {
    // Coarsest level whose projected error is small enough; leaving a finer
    // level only when the coarser one's error is well under the limit.
    for (let level = 0; level < count; level += 1) {
      const pixels = lods[level].geometricError * worldScale * measure.pixelsPerUnit;
      const limit = level < current ? MAX_SCREEN_ERROR * HYSTERESIS : MAX_SCREEN_ERROR;
      if (pixels <= limit) return level;
    }
    return count - 1;
  }
  let chosen = 0;
  for (let level = 1; level < count; level += 1) {
    const size = Number.isFinite(lods[level].screenSize) ? lods[level].screenSize : defaultScreenSize(level, count);
    const needed = level <= current ? size * HYSTERESIS : size;
    if (measure.share >= needed) chosen = level;
  }
  return chosen;
}

// The One (.one4d): what the viewer does with the file, live - a thin bar
// at the top of the viewer while a .one4d loads (off with ?oneLog=0):
//
// - the race, in one line: the .one4d (measured: the moment the model is
//   usable) against the same content as ordinary files (a GLB of each
//   part's finest level, the scan, the scene's files), estimated from this
//   connection's speed as the browser's Resource Timing measured it on the
//   .one4d's own requests;
// - the log, folded under the bar (a tap opens it): every read (range or
//   whole file), each level built, the scene applied, the background
//   prefetch, the camera's level decisions.
//
// The bar takes no more room than a toolbar row, under the viewer's logo,
// so it does not cover the model; it can be closed.
//
// one-viewer.js and loaders.js report to it (log.event / log.read /
// log.shown / log.levelsDone); it renders itself into core.container.


const STYLE_ID = "one-log-style";
const STYLE = `
.one-bar { position: absolute; z-index: 30; transition: top 0.2s ease; top: 96px; left: 50%; transform: translateX(-50%); width: min(500px, calc(100% - 132px)); color: var(--viewer-text, #e6ecf4); font: 12px/1.3 var(--viewer-font, system-ui, sans-serif); }
.one-bar-row { display: flex; align-items: center; gap: 8px; height: 32px; padding: 0 6px 0 8px; border-radius: 999px; background: color-mix(in srgb, var(--viewer-panel-bg, #111a27) 88%, transparent); border: 1px solid var(--viewer-panel-border, #223047); box-shadow: 0 6px 18px rgb(0 0 0 / 0.25); backdrop-filter: blur(6px); }
.one-bar-row img { height: 20px; width: auto; flex: none; }
.one-bar-lane { display: grid; grid-template-rows: auto 3px; gap: 2px; flex: 1; min-width: 0; }
.one-bar-lane span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-variant-numeric: tabular-nums; }
.one-bar-lane span b { font-weight: 600; }
.one-bar-lane i { display: block; height: 3px; border-radius: 999px; background: rgb(128 140 160 / 0.25); overflow: hidden; }
.one-bar-lane i::after { content: ""; display: block; height: 100%; width: var(--share, 0%); background: #7db6de; border-radius: inherit; transition: width 0.25s linear; }
.one-bar-lane[data-state="usable"] i::after { background: #2e9d6a; }
.one-bar-lane[data-lane="files"] i::after { background: #93a0b4; }
.one-bar-won { flex: none; color: #f5a524; font-weight: 600; white-space: nowrap; }
.one-bar-row button { flex: none; display: grid; place-items: center; width: 26px; height: 26px; border: 0; border-radius: 999px; background: none; color: inherit; cursor: pointer; opacity: 0.8; font-size: 14px; }
.one-bar-row button:hover { opacity: 1; background: rgb(255 255 255 / 0.08); }
.one-bar-row button[aria-expanded="true"] svg { transform: rotate(180deg); }
.one-bar-row button svg { width: 14px; height: 14px; }
.one-bar-log { display: none; margin-top: 6px; max-height: min(40vh, 320px); overflow: auto; padding: 6px 10px; list-style: none; border-radius: 10px; background: color-mix(in srgb, var(--viewer-panel-bg, #111a27) 94%, transparent); border: 1px solid var(--viewer-panel-border, #223047); font: 11px/1.4 var(--viewer-font-mono, ui-monospace, Menlo, monospace); }
.one-bar.is-open .one-bar-log { display: block; }
.one-bar-log li { display: grid; grid-template-columns: 40px 1fr; gap: 6px; padding: 1px 0; }
.one-bar-log time { color: var(--viewer-text-muted, #93a0b4); text-align: right; }
.one-bar-log li[data-kind="read"] span { color: #9fc7e6; }
.one-bar-log li[data-kind="level"] span { color: #8fd3b2; }
.one-bar-log li[data-kind="mark"] span { color: #f5a524; font-weight: 600; }
.one-bar-log li[data-kind="camera"] span { color: #d6b6f5; }
/* The note above the lines spans the whole width (not the time column). */
.one-bar-log li.one-bar-note { display: block; }
.one-bar-note { color: var(--viewer-text-muted, #93a0b4); padding: 4px 0 6px; border-bottom: 1px solid var(--viewer-panel-border, #223047); margin-bottom: 4px; font-family: var(--viewer-font, system-ui, sans-serif); }
/* A phone: the two lanes as text only, the bar under the viewer's own top
   buttons, the log a little lower. */
@media (max-width: 600px) {
  .one-bar { top: 58px; width: calc(100% - 24px); }
  .one-bar-row { height: 30px; gap: 6px; }
  .one-bar-lane { grid-template-rows: auto; }
  .one-bar-lane i { display: none; }
  .one-bar-lane[data-lane="files"] { display: none; }
}
`;

const kb = (bytes) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(2)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);
const secs = (ms) => `${(ms / 1000).toFixed(1)} s`;
const CHEVRON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';

function oneLogEnabled() {
  const value = new URLSearchParams(window.location.search).get("oneLog");
  return value !== "0" && value !== "false";
}

// A log for one opening of a .one4d. `name`: the file's name; `url`: its
// address (for Resource Timing), null for a file from the device.
function createOneLog(name, url = null) {
  const start = performance.now();
  const reads = [];
  let el = null;
  let list = null;
  let timer = 0;
  let closed = false;
  let noticeWatch = null;
  // coarseBytes / fineBytes: what the .one4d reads before the model is
  // usable (one.json and the first levels) and after (the finer levels).
  // meshBytes: of filesBytes, the GLBs a browser parses before showing them;
  // parse: the largest level parsed so far ({ bytes, ms }), the rate the
  // ordinary files' parsing is estimated at.
  const race = { filesBytes: 0, meshBytes: 0, parse: null, coarseBytes: 0, fineBytes: 0, shownAt: null, shownBytes: 0, levelsAt: null, oneBytes: 0 };
  const lines = [];

  const now = () => performance.now() - start;

  function ensureElement() {
    if (el || closed || !oneLogEnabled() || !core.container) return el;
    if (!document.getElementById(STYLE_ID)) {
      const style = document.createElement("style");
      style.id = STYLE_ID;
      style.textContent = STYLE;
      document.head.appendChild(style);
    }
    el = document.createElement("section");
    el.className = "one-bar";
    el.setAttribute("aria-label", t("oneLog.title", "The One - live log"));
    const logLabel = t("oneLog.showLog", "What happens in the background");
    el.innerHTML = `
      <div class="one-bar-row">
        <img src="${new URL("examples/one/the-one-mark.png", window.location.href).href}" alt="The One">
        <div class="one-bar-lane" data-lane="one"><span><b>.one4d</b> <em data-out="one">…</em></span><i></i></div>
        <div class="one-bar-lane" data-lane="files"><span>${t("oneLog.files", "GLB etc.")} <em data-out="files">…</em></span><i></i></div>
        <span class="one-bar-won" data-out="won"></span>
        <button type="button" data-action="log" aria-expanded="false" title="${logLabel}" aria-label="${logLabel}">${CHEVRON}</button>
        <button type="button" data-action="close" title="${t("oneLog.close", "Close")}" aria-label="${t("oneLog.close", "Close")}">×</button>
      </div>
      <ol class="one-bar-log" aria-live="polite"><li class="one-bar-note" data-out="note">${t("oneLog.noteMeasuring", "The ordinary files' time is estimated from this connection's speed, measured on the .one4d's own reads.")}</li></ol>`;
    el.querySelector('[data-action="close"]').addEventListener("click", () => {
      closed = true;
      dispose();
    });
    const toggle = el.querySelector('[data-action="log"]');
    toggle.addEventListener("click", () => {
      const open = el.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(open));
      if (open) list.scrollTop = list.scrollHeight;
    });
    el.querySelector(".one-bar-row img").addEventListener("error", (event) => event.target.remove(), { once: true });
    list = el.querySelector(".one-bar-log");
    core.container.appendChild(el);
    // The viewer's notices ("Model loaded", hints) show at the top on a
    // phone: while one is there the bar steps under it.
    const notices = document.getElementById("viewerNoticeContainer");
    if (notices) {
      const place = () => {
        if (!el) return;
        el.style.top = "";
        const host = core.container.getBoundingClientRect();
        const bar = el.getBoundingClientRect();
        // The notices shown (each placed on its own: the container may have
        // no height) that cover the bar.
        const bottom = [...notices.querySelectorAll(".viewer-notice")]
          .filter((notice) => notice.classList.contains("is-visible") || getComputedStyle(notice).opacity !== "0")
          .map((notice) => notice.getBoundingClientRect())
          .filter((box) => box.height > 0 && box.top < bar.bottom && box.bottom > bar.top)
          .reduce((max, box) => Math.max(max, box.bottom), 0);
        if (bottom) el.style.top = `${Math.round(bottom - host.top + 6)}px`;
      };
      noticeWatch = new MutationObserver(place);
      noticeWatch.observe(notices, { childList: true, subtree: true, attributes: true });
      place();
    }
    lines.forEach(render);
    timer = setInterval(updateRace, 250);
    return el;
  }

  function render(line) {
    if (!list) return;
    const item = document.createElement("li");
    item.dataset.kind = line.kind;
    item.innerHTML = `<time>+${(line.at / 1000).toFixed(1)}</time><span></span>`;
    item.querySelector("span").textContent = line.text;
    list.appendChild(item);
    if (el?.classList.contains("is-open")) list.scrollTop = list.scrollHeight;
  }

  // `consoleText`: the line for the console, in English whatever the
  // viewer's language (the bar shows `text`, translated).
  function event(text, kind = "info", consoleText = text) {
    const line = { at: now(), text, kind };
    lines.push(line);
    console.info(`[one] +${(line.at / 1000).toFixed(1)} s ${consoleText}`);
    // A bar made now draws every line so far, this one included.
    if (el) render(line);
    else ensureElement();
  }

  // A translated line (i18n key), in English in the console: its fallback.
  function say(key, vars, fallback, kind) {
    event(t(key, vars, fallback), kind, fallback.replace(/\{(\w+)\}/g, (match, name) => String(vars[name] ?? match)));
  }

  // Bytes per millisecond while requests were under way (their union): from
  // the browser's Resource Timing - network times only, not the moments the
  // page was busy parsing a model - else from the reads as this log saw them.
  // The reads this log heard of come first: a stream stopped on purpose
  // (after level 0) reads in Resource Timing as a few bytes over a long
  // time. The first read carries the round trip; without it, the rest
  // measure the line itself.
  function speed() {
    if (reads.length) return Math.max(unionSpeed(reads), reads.length > 1 ? unionSpeed(reads.slice(1)) : 0);
    const timed = url && performance.getEntriesByName
      ? performance.getEntriesByName(url).filter((entry) => entry.responseEnd > 0 && (entry.encodedBodySize || entry.transferSize))
      : [];
    return timed.length ? unionSpeed(timed.map((entry) => ({
      start: entry.requestStart || entry.startTime,
      end: entry.responseEnd,
      bytes: entry.encodedBodySize || entry.transferSize,
    }))) : 0;
  }

  function unionSpeed(items) {
    if (!items.length) return 0;
    const spans = items.map((r) => [r.start, r.end]).sort((a, b) => a[0] - b[0]);
    let busy = 0;
    let [from, to] = spans[0];
    for (const [a, b] of spans.slice(1)) {
      if (a > to) {
        busy += to - from;
        [from, to] = [a, b];
      } else to = Math.max(to, b);
    }
    busy += to - from;
    const bytes = items.reduce((sum, r) => sum + r.bytes, 0);
    return busy > 0 ? bytes / busy : 0;
  }

  function updateRace() {
    if (!el) return;
    const at = now();
    const bps = speed();
    const one = el.querySelector('[data-lane="one"]');
    const files = el.querySelector('[data-lane="files"]');
    // Half the line to "usable" (the first levels' bytes), the other half
    // the finer levels' bytes.
    const oneShare = race.levelsAt != null ? 1
      : race.shownAt != null ? 0.5 + 0.5 * Math.min(1, (race.oneBytes - race.shownBytes) / Math.max(1, race.fineBytes))
      : 0.5 * Math.min(1, race.oneBytes / Math.max(1, race.coarseBytes));
    one.style.setProperty("--share", `${Math.round(oneShare * 100)}%`);
    one.dataset.state = race.shownAt != null ? "usable" : "loading";
    one.querySelector("em").textContent = race.shownAt != null
      ? t("oneLog.usableAt", { time: secs(race.shownAt) }, "usable {time}")
      : t("oneLog.loading", { bytes: kb(race.oneBytes) }, "{bytes}…");
    // The ordinary files: their bytes at the measured speed, then their GLBs
    // parsed at the rate measured on this file's own levels (a GLB is not
    // usable the moment it has arrived either).
    // Only a level of a size like theirs says how fast they parse: a light
    // level (Meshopt, small WebP) parses at another rate per byte.
    const parseMs = race.parse && race.parse.bytes >= race.meshBytes * 0.25
      ? race.meshBytes * (race.parse.ms / Math.max(1, race.parse.bytes)) : 0;
    const filesNeeded = bps > 0 && race.filesBytes > 0 ? race.filesBytes / bps + parseMs : null;
    const won = el.querySelector('[data-out="won"]');
    if (filesNeeded == null) {
      files.querySelector("em").textContent = "…";
    } else {
      const share = Math.min(1, at / filesNeeded);
      files.style.setProperty("--share", `${Math.round(share * 100)}%`);
      files.dataset.state = share >= 1 ? "usable" : "loading";
      files.querySelector("em").textContent = `≈ ${secs(filesNeeded)}`;
      files.title = parseMs > 0
        ? t("oneLog.filesSplit", { download: secs(filesNeeded - parseMs), parse: secs(parseMs) }, "{download} to download + {parse} to parse")
        : t("oneLog.filesDownload", "Download only: the parsing is measured once a level of their size is in");
      const speedText = `${((bps * 8000) / 1e6).toFixed(1)} Mb/s`;
      const note = el.querySelector('[data-out="note"]');
      if (race.shownAt != null) {
        // The gain as a share of the wait: "−58%" says more than "−3.5 s".
        const gain = filesNeeded - race.shownAt;
        const percent = Math.round((gain / filesNeeded) * 100);
        const less = t("oneLog.lessWaiting", { percent }, "{percent}% less waiting");
        const sooner = t("oneLog.won", { time: secs(gain) }, "{time} sooner in your hands");
        won.textContent = percent >= 5 ? `−${percent}%` : "";
        won.title = percent >= 5 ? `${less} (${sooner})` : "";
        note.textContent = percent >= 5
          ? `${less}: ${sooner} · ${t("oneLog.noteEstimate", { speed: speedText }, "the ordinary files estimated at the speed measured here, {speed}")}`
          : t("oneLog.noteFast", { speed: speedText }, "At {speed} the whole files would come as fast; the .one4d gains on slower connections.");
      }
    }
    if (race.levelsAt != null && filesNeeded != null && at > Math.max(filesNeeded, race.levelsAt) + 1000) {
      clearInterval(timer);
      timer = 0;
    }
  }

  function dispose() {
    clearInterval(timer);
    noticeWatch?.disconnect();
    noticeWatch = null;
    el?.remove();
    el = null;
    list = null;
  }

  return {
    name,
    event,
    visible: () => Boolean(el),
    // A read of the file: offset, length, start and end (performance.now()).
    // `stream`: the bytes up to offset + length of the one request reading
    // the file in order (urlSource with stream).
    read({ offset, length, started, ended, whole = false, stream = false }) {
      reads.push({ start: started - start, end: ended - start, bytes: length });
      race.oneBytes += length;
      if (whole) say("oneLog.readWhole", { bytes: kb(length) }, "Whole file read: {bytes} (the server does not answer Range requests)", "read");
      else if (stream) say("oneLog.readStream", { to: offset + length - 1, bytes: kb(length), time: secs(ended - started) }, "Stream to byte {to}: {bytes} more in {time}", "read");
      else say("oneLog.readRange", { from: offset, to: offset + length - 1, bytes: kb(length), time: secs(ended - started) }, "Range {from}-{to}: {bytes} in {time}", "read");
    },
    // What the same content would be as ordinary files (bytes).
    // `meshBytes`: of those, the GLBs parsed before the model is shown.
    setFilesBytes(bytes, meshBytes = 0) {
      race.filesBytes = bytes;
      race.meshBytes = meshBytes;
    },
    // A mesh level parsed: its bytes and the milliseconds from bytes to
    // object. The largest one sets the rate.
    parsed(bytes, ms) {
      if (!(bytes > 0 && ms > 0)) return;
      if (!race.parse || bytes >= race.parse.bytes) race.parse = { bytes, ms };
      say("oneLog.parsed", { bytes: kb(bytes), time: secs(ms) }, "Parsed {bytes} into the scene in {time}", "level");
    },
    setOneBytes(coarse, fine) {
      race.coarseBytes = coarse;
      race.fineBytes = fine;
    },
    // The line's speed as measured so far, bytes per millisecond (0: none).
    speed,
    shown() {
      race.shownAt = now();
      race.shownBytes = race.oneBytes;
      say("oneLog.shown", { time: secs(race.shownAt) }, "The model is on screen and usable after {time}", "mark");
    },
    levelsDone() {
      if (race.levelsAt != null) return;
      race.levelsAt = now();
      say("oneLog.levelsDone", { time: secs(race.levelsAt) }, "Every part at the level the view calls for after {time}", "mark");
    },
    dispose,
  };
}

// The One (.one4d): levels that refine the level before instead of
// replacing it (docs/one-format.md, "Levels that refine"). A coarse level
// is a GLB whose every mesh keeps a prefix of the full mesh's vertices
// (meshoptimizer's simplifier keeps the vertices it uses); a refinement
// (`.oneref`) brings only the vertices that follow and the finer
// triangles, Meshopt-coded, and the full-size textures - not the whole
// model again. scripts/one-refine.mjs writes them.
//
// A .oneref:
//   "ONER" | version (u32 = 1) | JSON length (u32) | JSON, padded to 4 | binary
// JSON:
//   { primitives: [{ id, start, count,
//       attributes: { POSITION: { offset, length, type, itemSize, normalized, encoding, stride? } ... },
//       indices: { offset, length, count, size, encoding } }],
//     images: [{ id, offset, length, mimeType }] }
// `id`: the primitive's (or the image's) `extras.oneRefine` in the coarse
// GLB (three.js puts it in geometry.userData / texture.userData). `start`:
// the vertices the level before has; `count`: those after this one.
// Offsets are into the binary part; encoding "meshopt" (vertex or index
// codec) or "raw" (a vertex size Meshopt cannot take). `stride`: the bytes
// of a vertex as Meshopt coded it, when more than the attribute's own (a
// quantized one, 3 or 6 bytes, padded to a multiple of 4 - version 2).
// The types are those of the level before (quantized, KHR_mesh_quantization,
// or floats): the vertices are appended to its own.
//
// Plain JavaScript: writeRefinement runs in Node (the tool), applyRefinement
// in the viewer (three.js objects, without importing three).

const REFINE_MAGIC = "ONER";
const READ_VERSIONS$1 = [1, 2];
const REFINE_EXTENSION = "oneref";

// glTF attribute names and three.js's.
const THREE_ATTRIBUTE = {
  POSITION: "position",
  NORMAL: "normal",
  TANGENT: "tangent",
  TEXCOORD_0: "uv",
  TEXCOORD_1: "uv1",
  TEXCOORD_2: "uv2",
  TEXCOORD_3: "uv3",
  COLOR_0: "color",
  JOINTS_0: "skinIndex",
  WEIGHTS_0: "skinWeight",
};

const ARRAY_TYPES = {
  Float32: Float32Array,
  Uint32: Uint32Array,
  Int32: Int32Array,
  Uint16: Uint16Array,
  Int16: Int16Array,
  Uint8: Uint8Array,
  Int8: Int8Array,
};

const isRefinementPath = (path) => new RegExp(`\\.${REFINE_EXTENSION}$`, "i").test(String(path || ""));

const bytesOf$1 = (array) => new Uint8Array(array.buffer, array.byteOffset, array.byteLength);

// { json, binary } of a .oneref's bytes; throws on another file.
function readRefinement(bytes) {
  const data = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (data.byteLength < 12 || new TextDecoder().decode(data.subarray(0, 4)) !== REFINE_MAGIC) {
    throw new Error("not a .oneref refinement");
  }
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const version = view.getUint32(4, true);
  if (!READ_VERSIONS$1.includes(version)) throw new Error(`.oneref version ${version} is not read by this viewer`);
  const jsonLength = view.getUint32(8, true);
  const json = JSON.parse(new TextDecoder().decode(data.subarray(12, 12 + jsonLength)));
  return { json, binary: data.subarray(12 + jsonLength) };
}

// The typed array of an attribute's new vertices (or of the indices).
function decodeVertices(entry, binary, count, decoder) {
  const Type = ARRAY_TYPES[entry.type];
  if (!Type) throw new Error(`.oneref: attribute type ${entry.type}`);
  const source = binary.subarray(entry.offset, entry.offset + entry.length);
  const out = new Type(count * entry.itemSize);
  const target = bytesOf$1(out);
  const vertexSize = Type.BYTES_PER_ELEMENT * entry.itemSize;
  if (entry.encoding === "meshopt" && entry.stride > vertexSize) {
    const padded = new Uint8Array(count * entry.stride);
    decoder.decodeVertexBuffer(padded, count, entry.stride, source);
    for (let i = 0; i < count; i += 1) target.set(padded.subarray(i * entry.stride, i * entry.stride + vertexSize), i * vertexSize);
  } else if (entry.encoding === "meshopt") decoder.decodeVertexBuffer(target, count, vertexSize, source);
  else target.set(source.subarray(0, target.byteLength));
  return out;
}

function decodeIndices(entry, binary, decoder) {
  const source = binary.subarray(entry.offset, entry.offset + entry.length);
  const out = entry.size === 4 ? new Uint32Array(entry.count) : new Uint16Array(entry.count);
  if (entry.encoding === "meshopt") decoder.decodeIndexBuffer(bytesOf$1(out), entry.count, entry.size, source);
  else bytesOf$1(out).set(source.subarray(0, out.byteLength));
  return out;
}

// Refines `object` (a three.js scene of the level before, loaded from its
// GLB and not shared with anything else) in place with a .oneref's bytes.
// `three`: { BufferAttribute }; `decoder`: three's MeshoptDecoder (ready);
// `ktx2Loader`: the viewer's KTX2Loader, for KTX2 images.
// Returns { primitives, images, skipped } - how many were refined, and the
// primitives that did not match (their level stays as it was).
async function applyRefinement(object, bytes, { three, decoder, ktx2Loader = null }) {
  const { json, binary } = readRefinement(bytes);
  const geometries = new Map();
  object.traverse((child) => {
    const id = child.geometry?.userData?.oneRefine;
    if (Number.isInteger(id)) {
      if (!geometries.has(id)) geometries.set(id, new Set());
      geometries.get(id).add(child.geometry);
    }
  });

  let refined = 0;
  let skipped = 0;
  for (const primitive of json.primitives || []) {
    const targets = geometries.get(primitive.id);
    if (!targets) {
      skipped += 1;
      continue;
    }
    const added = primitive.count - primitive.start;
    const vertices = {};
    for (const [name, entry] of Object.entries(primitive.attributes)) {
      vertices[name] = decodeVertices(entry, binary, added, decoder);
    }
    const indices = decodeIndices(primitive.indices, binary, decoder);
    for (const geometry of targets) {
      // Every attribute of the geometry must come, and the level before
      // must have exactly the vertices this one starts from.
      const names = Object.keys(geometry.attributes);
      const byThree = Object.fromEntries(Object.keys(primitive.attributes).map((name) => [THREE_ATTRIBUTE[name] || name, name]));
      const matches = names.every((name) => byThree[name] && geometry.attributes[name].count === primitive.start)
        && !Object.keys(geometry.morphAttributes || {}).length;
      if (!matches) {
        skipped += 1;
        continue;
      }
      for (const name of names) {
        const old = geometry.attributes[name];
        const entry = primitive.attributes[byThree[name]];
        const Type = ARRAY_TYPES[entry.type];
        const array = new Type(primitive.count * old.itemSize);
        // The level before: the same type (quantized alike, or floats),
        // else converted value by value. A quantized GLB's attribute is
        // often interleaved (a 6-byte vertex in 8): its stored values,
        // not normalized ones.
        if (old.isInterleavedBufferAttribute) {
          const { array: stored, stride } = old.data;
          for (let i = 0; i < primitive.start; i += 1) {
            for (let k = 0; k < old.itemSize; k += 1) array[i * old.itemSize + k] = stored[i * stride + old.offset + k];
          }
        } else array.set(old.array.subarray(0, primitive.start * old.itemSize));
        array.set(vertices[byThree[name]], primitive.start * old.itemSize);
        geometry.setAttribute(name, new three.BufferAttribute(array, old.itemSize, old.normalized));
      }
      geometry.setIndex(new three.BufferAttribute(indices, 1));
      geometry.setDrawRange(0, Infinity);
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();
      refined += 1;
    }
  }

  const images = await applyImages(object, (json.images || []).map((entry) => ({
    id: entry.id,
    mimeType: entry.mimeType,
    data: binary.subarray(entry.offset, entry.offset + entry.length),
  })), { ktx2Loader });
  return { primitives: refined, images, skipped };
}

// The textures of `object`'s materials by their image's extras.oneRefine:
// id -> [{ material, key, texture }].
function texturesById(object) {
  const found = new Map();
  object.traverse((child) => {
    const materials = Array.isArray(child.material) ? child.material : child.material ? [child.material] : [];
    materials.forEach((material) => Object.entries(material).forEach(([key, texture]) => {
      const id = texture?.isTexture ? texture.userData?.oneRefine : undefined;
      if (!Number.isInteger(id)) return;
      if (!found.has(id)) found.set(id, []);
      found.get(id).push({ material, key, texture });
    }));
  });
  return found;
}

// What a texture keeps when its image is swapped for a KTX2 one (a new
// CompressedTexture): how the material samples it.
const SAMPLING = ["wrapS", "wrapT", "magFilter", "anisotropy", "colorSpace", "flipY", "channel", "offset", "repeat", "rotation", "center", "matrixAutoUpdate", "matrix", "name", "userData"];

function ktx2Texture(ktx2Loader, data) {
  // The loader's worker takes the buffer: a copy of its own.
  const buffer = data.slice().buffer;
  return new Promise((resolve, reject) => ktx2Loader.parse(buffer, resolve, reject));
}

// Full-size images in place of the small ones of `object` (one .oneref's
// or one .onemesh's `images`: [{ id, mimeType, data }]). PNG, JPEG, WebP:
// the texture's image replaced; KTX2 (with `ktx2Loader`, the viewer's
// KTX2Loader): a new compressed texture in the materials. Returns how many
// images were applied.
async function applyImages(object, images, { ktx2Loader = null } = {}) {
  if (!images.length) return 0;
  const textures = texturesById(object);
  let applied = 0;
  await Promise.all(images.map(async (entry) => {
    const targets = textures.get(entry.id);
    if (!targets) return;
    if (entry.mimeType === "image/ktx2") {
      if (!ktx2Loader) return;
      const loaded = await ktx2Texture(ktx2Loader, entry.data);
      const replaced = new Map();
      targets.forEach(({ material, key, texture }) => {
        if (!replaced.has(texture)) {
          const next = replaced.size ? loaded.clone() : loaded;
          SAMPLING.forEach((name) => {
            const value = texture[name];
            if (value?.isVector2 || value?.isMatrix3) next[name].copy(value);
            else if (name === "userData") next.userData = { ...value };
            else next[name] = value;
          });
          // Its mip levels are in the file (the glTF loader's mipmap filter
          // asked for them): keep the KTX2's own minification filter.
          next.needsUpdate = true;
          replaced.set(texture, next);
        }
        material[key] = replaced.get(texture);
        material.needsUpdate = true;
      });
      replaced.forEach((_, texture) => texture.dispose());
    } else {
      if (typeof createImageBitmap !== "function") return;
      // As three's glTF loader reads images (ImageBitmapLoader): no flip,
      // no premultiplied alpha.
      const bitmap = await createImageBitmap(new Blob([entry.data], { type: entry.mimeType }), { premultiplyAlpha: "none" });
      new Set(targets.map(({ texture }) => texture)).forEach((texture) => {
        texture.image = bitmap;
        texture.needsUpdate = true;
      });
    }
    applied += 1;
  }));
  return applied;
}

// The One (.one4d): a mesh as a hierarchy of clusters (meshlets), read by
// the camera - detail where it looks, coarse elsewhere (docs/one-format.md,
// "Meshlets"). Plain JavaScript: the writer (scripts/one-refine.mjs
// --clusters) and the viewer (one-cluster-stream.js) share it.
//
// How the hierarchy is made (the writer): each mesh is cut into clusters of
// up to 128 triangles; neighbouring clusters are grouped by eight, each
// group simplified to half its triangles with its border locked, and the
// result cut into clusters again - the group's outputs, one level up - and
// so on until a few clusters cover the mesh. A group's `error` (how far its
// outputs are from the surface, in the mesh's units, never less than its
// inputs') and `sphere` (holding its inputs' spheres) grow upward.
//
// What is drawn: a group is refined (its outputs replaced by its inputs)
// when its error, seen from the camera at its sphere, is more than a few
// pixels - and every group its outputs go into is refined too. A cluster
// is drawn when the group it goes into is refined (or it goes into none)
// and the group it came out of is not (or it came out of none). The locked
// borders make any such cut crack-free.
//
// A .onemesh:
//   "ONEM" | version (u32 = 2; 1 is read too) | JSON length (u32) |
//   JSON, padded to 4 | groups (Float32 x 5: error, centre x y z, radius) |
//   clusters (Uint32 x 9: primitive, producer + 1, consumer + 1, vertices,
//     triangles, offset, length, vertex bytes, index bytes) | cluster data
// JSON: { primitives: [{ id, stride, attributes: [{ name, itemSize,
//   encoding, bytes, min, step }], faces: { count, bucket, table } }],
//   groupCount, clusterCount, maxVertices, dataOffset,
//   images: [{ id, offset, length, mimeType }] }
// A cluster's data: its vertices, `stride` bytes each, every attribute
// one after the other as its encoding says (below), Meshopt's vertex
// codec; then its triangles, Uint16 indices into those vertices, Meshopt's
// index codec; a first-level cluster (made by no group) then the faces of
// the full mesh its triangles are (Uint32, Meshopt's index sequence codec)
// - what an annotation names. Offsets from dataOffset. Clusters are in the
// file by the group they go into, coarsest first: the inputs of a group
// are one range.
//
// The faces of the full mesh, back to their clusters (a primitive's
// `faces`): at `table`, Uint32 offsets of its buckets (count / bucket + 1
// of them); a bucket of `bucket` faces is a Uint32 count, a Uint32 length
// in bytes and that many Uint32s, Meshopt's index sequence codec: runs of faces in one cluster,
// [length, cluster + 1] after [length, cluster + 1] (0: in no cluster; the
// codec takes values below 2^30 only). A face's cluster costs two small
// reads.
//
// The encodings (quantized: the same value always the same bytes, so a
// vertex two clusters share stays where it was - no cracks):
//   range       unsigned integers of `bytes` bytes, value = min[k] +
//               q * step[k] (positions: one grid, the same for every
//               triangle list; texture coordinates: their own range)
//   octahedral  a unit vector as two signed `bytes`-byte integers on the
//               octahedron (and the sign of a tangent's w as a third)
//   unorm       unsigned normalized integers of `bytes` bytes (colours)
//   float       Float32 as it is
// Version 1: every attribute float, interleaved, no stride or encoding; 8
// fields a cluster (no index bytes), no faces.

const CLUSTERS_MAGIC = "ONEM";
const READ_VERSIONS = [1, 2];
const CLUSTERS_EXTENSION = "onemesh";
const GROUP_FIELDS = 5;
const CLUSTER_FIELDS = 9;
const NO_FACE = 0xffffffff;

const isClustersPath = (path) => new RegExp(`\\.${CLUSTERS_EXTENSION}$`, "i").test(String(path || ""));

const pad4 = (n) => (n + 3) & -4;
const bytesOf = (array) => new Uint8Array(array.buffer, array.byteOffset, array.byteLength);

// How many integers of an attribute are stored per vertex.
const storedComponents = (attribute) => (attribute.encoding === "octahedral" ? (attribute.itemSize === 4 ? 3 : 2) : attribute.itemSize);

// The bytes one vertex takes with these attributes, padded to 4 (Meshopt's
// vertex codec wants that).
function vertexStride(attributes) {
  return pad4(attributes.reduce((sum, attribute) => sum + storedComponents(attribute) * (attribute.encoding && attribute.encoding !== "float" ? attribute.bytes : 4), 0));
}

const UNSIGNED = { 1: "Uint8", 2: "Uint16", 4: "Uint32" };
const SIGNED = { 1: "Int8", 2: "Int16" };

function fromOctahedron(u, v, out, at) {
  let z = 1 - Math.abs(u) - Math.abs(v);
  let x = u;
  let y = v;
  if (z < 0) {
    x = (1 - Math.abs(v)) * (u >= 0 ? 1 : -1);
    y = (1 - Math.abs(u)) * (v >= 0 ? 1 : -1);
  }
  const length = Math.hypot(x, y, z) || 1;
  out[at] = x / length;
  out[at + 1] = y / length;
  out[at + 2] = z / length;
}

// packVertices' bytes back to floats, the attributes interleaved.
function unpackVertices(attributes, bytes, count) {
  const floats = attributes.reduce((sum, attribute) => sum + attribute.itemSize, 0);
  const stride = vertexStride(attributes);
  const out = new Float32Array(count * floats);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (let v = 0; v < count; v += 1) {
    let at = v * stride;
    let to = v * floats;
    for (const attribute of attributes) {
      const { itemSize, encoding, bytes: size } = attribute;
      if (encoding === "range") {
        const get = `get${UNSIGNED[size]}`;
        for (let k = 0; k < itemSize; k += 1) {
          out[to + k] = attribute.min[k] + view[get](at, true) * attribute.step[k];
          at += size;
        }
      } else if (encoding === "octahedral") {
        const get = `get${SIGNED[size]}`;
        const top = 2 ** (8 * size - 1) - 1;
        fromOctahedron(Math.max(-1, view[get](at, true) / top), Math.max(-1, view[get](at + size, true) / top), out, to);
        at += 2 * size;
        if (itemSize === 4) {
          out[to + 3] = view[get](at, true) < 0 ? -1 : 1;
          at += size;
        }
      } else if (encoding === "unorm") {
        const get = `get${UNSIGNED[size]}`;
        const top = 2 ** (8 * size) - 1;
        for (let k = 0; k < itemSize; k += 1) {
          out[to + k] = view[get](at, true) / top;
          at += size;
        }
      } else {
        for (let k = 0; k < itemSize; k += 1) {
          out[to + k] = view.getFloat32(at, true);
          at += 4;
        }
      }
      to += itemSize;
    }
  }
  return out;
}

// The JSON's length and the version, from the first 12 bytes; throws on
// another file or a version this code does not read.
function clustersPrefix(bytes) {
  if (bytes.byteLength < 12 || new TextDecoder().decode(bytes.subarray(0, 4)) !== CLUSTERS_MAGIC) throw new Error("not a .onemesh cluster mesh");
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const version = view.getUint32(4, true);
  if (!READ_VERSIONS.includes(version)) throw new Error(`.onemesh version ${version} is not read by this viewer`);
  return { jsonLength: view.getUint32(8, true), version };
}

// The header (JSON and tables) from the file's first bytes - all of it up
// to json.dataOffset; readHeader(read) reads what it needs.
function parseClustersHeader(bytes) {
  const { jsonLength, version } = clustersPrefix(bytes);
  const json = JSON.parse(new TextDecoder().decode(bytes.subarray(12, 12 + jsonLength)));
  // Version 1: floats, interleaved.
  if (version === 1) {
    json.primitives = json.primitives.map((primitive) => {
      const attributes = primitive.attributes.map((attribute) => ({ ...attribute, encoding: "float", bytes: 4 }));
      return { ...primitive, attributes, stride: vertexStride(attributes) };
    });
  }
  const start = 12 + jsonLength;
  const groupBytes = json.groupCount * GROUP_FIELDS * 4;
  const copy = (from, count, Type) => new Type(bytes.slice(from, from + count * Type.BYTES_PER_ELEMENT).buffer);
  const fields = version === 1 ? 8 : CLUSTER_FIELDS;
  let clusters = copy(start + groupBytes, json.clusterCount * fields, Uint32Array);
  // Version 1: the index bytes, all that follows the vertices.
  if (version === 1) {
    const wide = new Uint32Array(json.clusterCount * CLUSTER_FIELDS);
    for (let c = 0; c < json.clusterCount; c += 1) {
      wide.set(clusters.subarray(c * 8, c * 8 + 8), c * CLUSTER_FIELDS);
      wide[c * CLUSTER_FIELDS + 8] = clusters[c * 8 + 6] - clusters[c * 8 + 7];
    }
    clusters = wide;
  }
  return {
    json,
    version,
    groups: copy(start, json.groupCount * GROUP_FIELDS, Float32Array),
    clusters,
  };
}

// read(offset, length) -> Promise<Uint8Array>: the header in one or two reads.
async function readClustersHeader(read, guess = 65536) {
  const first = await read(0, guess);
  const { jsonLength } = clustersPrefix(first);
  const json = JSON.parse(new TextDecoder().decode(first.subarray(12, 12 + jsonLength)));
  const bytes = first.byteLength >= json.dataOffset ? first : await read(0, json.dataOffset);
  return parseClustersHeader(bytes);
}

// One cluster's vertices (Float32Array, interleaved: `stride` floats each),
// triangles (Uint16Array) and, for a first-level one, the faces of the full
// mesh they are (Uint32Array, else null) from its bytes. decoder: three's
// MeshoptDecoder (ready).
function decodeCluster(header, index, data, decoder) {
  const row = index * CLUSTER_FIELDS;
  const t = header.clusters;
  const primitive = header.json.primitives[t[row]];
  const stride = primitive.attributes.reduce((sum, attribute) => sum + attribute.itemSize, 0);
  const vertexCount = t[row + 3];
  const indexCount = t[row + 4] * 3;
  const vertexBytes = t[row + 7];
  const packed = new Uint8Array(vertexCount * primitive.stride);
  decoder.decodeVertexBuffer(packed, vertexCount, primitive.stride, data.subarray(0, vertexBytes));
  const vertices = unpackVertices(primitive.attributes, packed, vertexCount);
  const indexBytes = t[row + 8];
  const indices = new Uint16Array(indexCount);
  decoder.decodeIndexBuffer(bytesOf(indices), indexCount, 2, data.subarray(vertexBytes, vertexBytes + indexBytes));
  let faces = null;
  if (data.byteLength > vertexBytes + indexBytes) {
    faces = new Uint32Array(indexCount / 3);
    decoder.decodeIndexSequence(bytesOf(faces), faces.length, 4, data.subarray(vertexBytes + indexBytes));
  }
  return { vertices, indices, stride, faces };
}

// The structure the cut is chosen from: each group's inputs and outputs,
// the groups its outputs go into, and the clusters going into none.
function clusterGraph(header) {
  const { groupCount, clusterCount } = header.json;
  const t = header.clusters;
  const inputs = Array.from({ length: groupCount }, () => []);
  const outputs = Array.from({ length: groupCount }, () => []);
  const roots = [];
  const primitiveOf = new Int32Array(groupCount).fill(-1);
  for (let c = 0; c < clusterCount; c += 1) {
    const producer = t[c * CLUSTER_FIELDS + 1] - 1;
    const consumer = t[c * CLUSTER_FIELDS + 2] - 1;
    if (producer >= 0) outputs[producer].push(c);
    if (consumer >= 0) {
      inputs[consumer].push(c);
      primitiveOf[consumer] = t[c * CLUSTER_FIELDS];
    } else roots.push(c);
  }
  // The groups a group's outputs go into (refined first).
  const parents = outputs.map((list) => [...new Set(list.map((c) => t[c * CLUSTER_FIELDS + 2] - 1).filter((g) => g >= 0))]);
  // The groups whose outputs are all roots, or go into groups: from the
  // top - a group becomes a candidate once all its parents are refined.
  const tops = [];
  parents.forEach((list, g) => { if (!list.length) tops.push(g); });
  return { inputs, outputs, parents, roots, tops, primitiveOf };
}

// The cut for every view of the mesh (each instance of a triangle list:
// views: [{ primitive, projected(g) }], projected giving the group's error
// in pixels as the camera sees it there, 0 out of view): the groups to
// refine, the most visible first, while their error is above `threshold`
// pixels, all their inputs are `loaded(c)`, and the triangles drawn stay
// within `budget` in all. Returns { views: [{ refined (Uint8Array per
// group), drawn (cluster indices), triangles }], triangles, missing }:
// `missing`, the groups wanted whose inputs are not loaded, most needed
// first (each once).
function chooseCut(header, graph, { views, threshold, loaded, budget = Infinity }) {
  const t = header.clusters;
  const groupCount = header.json.groupCount;
  const trianglesOf = (list) => list.reduce((sum, c) => sum + t[c * CLUSTER_FIELDS + 4], 0);
  const state = views.map((view) => {
    const pending = new Int32Array(groupCount);
    graph.parents.forEach((list, g) => { pending[g] = list.length; });
    const roots = graph.roots.filter((c) => t[c * CLUSTER_FIELDS] === view.primitive);
    return { view, refined: new Uint8Array(groupCount), pending, roots, triangles: trianglesOf(roots) };
  });
  let total = state.reduce((sum, entry) => sum + entry.triangles, 0);
  const missing = [];
  const missingSeen = new Set();
  // A max-heap of [projected error, view, group].
  const heap = [];
  const push = (entry) => {
    heap.push(entry);
    let i = heap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p][0] >= heap[i][0]) break;
      [heap[p], heap[i]] = [heap[i], heap[p]];
      i = p;
    }
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < heap.length && heap[l][0] > heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] > heap[m][0]) m = r;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i], heap[m]];
        i = m;
      }
    }
    return top;
  };
  state.forEach((entry, v) => {
    for (const g of graph.tops) if (graph.primitiveOf[g] === entry.view.primitive) push([entry.view.projected(g), v, g]);
  });
  while (heap.length) {
    const [value, v, g] = pop();
    if (!(value > threshold)) break;
    const entry = state[v];
    if (!graph.inputs[g].every(loaded)) {
      if (!missingSeen.has(g)) {
        missingSeen.add(g);
        missing.push(g);
      }
      continue;
    }
    const added = trianglesOf(graph.inputs[g]) - trianglesOf(graph.outputs[g]);
    if (total + added > budget) continue;
    entry.refined[g] = 1;
    entry.triangles += added;
    total += added;
    // Groups whose outputs all now go into refined groups: candidates.
    for (const c of graph.inputs[g]) {
      const producer = t[c * CLUSTER_FIELDS + 1] - 1;
      if (producer < 0) continue;
      entry.pending[producer] -= 1;
      if (entry.pending[producer] === 0) push([entry.view.projected(producer), v, producer]);
    }
  }
  return {
    views: state.map((entry) => {
      const drawn = [];
      const consider = (c) => {
        const producer = t[c * CLUSTER_FIELDS + 1] - 1;
        if (producer < 0 || !entry.refined[producer]) drawn.push(c);
      };
      entry.roots.forEach(consider);
      for (let g = 0; g < groupCount; g += 1) if (entry.refined[g]) graph.inputs[g].forEach(consider);
      return { refined: entry.refined, drawn, triangles: entry.triangles };
    }),
    triangles: total,
    missing,
  };
}

// Which clusters hold faces of the full mesh: read(offset, length) ->
// Promise<Uint8Array> over the .onemesh, decoder: MeshoptDecoder. Returns
// lookup(primitive, faces) -> Promise<Map(face -> cluster)> (faces without
// a cluster left out); its tables and buckets read once each.
function faceLookup(header, read, decoder) {
  const { dataOffset } = header.json;
  const tables = new Map();
  const buckets = new Map();
  const tableOf = (p) => {
    if (!tables.has(p)) {
      const { count, bucket, table } = header.json.primitives[p].faces;
      const entries = Math.ceil(count / bucket) + 1;
      tables.set(p, read(dataOffset + table, entries * 4).then((bytes) => new Uint32Array(bytes.slice(0, entries * 4).buffer)));
    }
    return tables.get(p);
  };
  const bucketOf = (p, b) => {
    const key = `${p}:${b}`;
    if (!buckets.has(key)) {
      buckets.set(key, tableOf(p).then(async (offsets) => {
        const bytes = await read(dataOffset + offsets[b], offsets[b + 1] - offsets[b]);
        const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
        const count = view.getUint32(0, true);
        const runs = new Uint32Array(count);
        decoder.decodeIndexSequence(bytesOf(runs), count, 4, bytes.subarray(8, 8 + view.getUint32(4, true)));
        const { bucket, count: faces } = header.json.primitives[p].faces;
        const clusters = new Uint32Array(Math.min(bucket, faces - b * bucket));
        let at = 0;
        for (let i = 0; i < runs.length; i += 2) {
          clusters.fill((runs[i + 1] - 1) >>> 0, at, at + runs[i]); // 0 -> NO_FACE
          at += runs[i];
        }
        return clusters;
      }));
    }
    return buckets.get(key);
  };
  return async (primitive, faces) => {
    const result = new Map();
    const info = header.json.primitives[primitive]?.faces;
    if (!info) return result;
    await Promise.all(faces.map(async (face) => {
      if (!Number.isInteger(face) || face < 0 || face >= info.count) return;
      const clusters = await bucketOf(primitive, Math.floor(face / info.bucket));
      const cluster = clusters[face % info.bucket];
      if (cluster !== NO_FACE) result.set(face, cluster);
    }));
    return result;
  };
}

// A file inside a .one4d as an address a library can fetch by range
// (docs/one-format.md, "Paged splats"): Spark pages a .rad itself, with
// fetch() and Range headers, from a URL. rangeUrl() gives such a URL for
// any reader - a stored file of the container, read from the container's
// own URL by range, or from a file of the device - and answers the fetches
// to it here, never on the network: 206 with the bytes asked for, 200 with
// the whole file without a Range header.
//
// Plain JavaScript (browser and Node 18+: fetch, Headers, Response).

const PREFIX = "/__one4d-range__/";
const handlers = new Map();
let originalFetch = null;
let counter = 0;

function base() {
  const origin = globalThis.location?.origin;
  return origin && origin !== "null" ? origin : "http://localhost";
}

function urlOf(input) {
  if (typeof input === "string") return input;
  if (input instanceof URL) return input.href;
  return input?.url || "";
}

// "bytes=a-b", "bytes=a-", "bytes=-n" -> [start, end] (end inclusive), or
// null when it cannot be served from `size` bytes.
function parseRange(header, size) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(String(header || "").trim());
  if (!match || (match[1] === "" && match[2] === "")) return null;
  let start;
  let end;
  if (match[1] === "") {
    const suffix = Number(match[2]);
    if (!(suffix > 0)) return null;
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = Number(match[1]);
    end = match[2] === "" ? size - 1 : Math.min(Number(match[2]), size - 1);
  }
  return start < size && start <= end ? [start, end] : null;
}

async function answer(handler, input, init) {
  const headers = new Headers(init?.headers ?? (typeof input === "object" && input?.headers ? input.headers : undefined));
  const { read, size, type } = handler;
  const common = { "Accept-Ranges": "bytes", "Content-Type": type };
  const asked = headers.get("Range");
  if (!asked) {
    const bytes = await read(0, size);
    return new Response(bytes.slice(), { status: 200, headers: { ...common, "Content-Length": String(bytes.byteLength) } });
  }
  const range = parseRange(asked, size);
  if (!range) return new Response(null, { status: 416, headers: { ...common, "Content-Range": `bytes */${size}` } });
  const [start, end] = range;
  const bytes = await read(start, end - start + 1);
  return new Response(bytes.slice(), {
    status: 206,
    headers: { ...common, "Content-Length": String(bytes.byteLength), "Content-Range": `bytes ${start}-${start + bytes.byteLength - 1}/${size}` },
  });
}

function install() {
  if (originalFetch) return;
  originalFetch = globalThis.fetch;
  globalThis.fetch = function oneRangeFetch(input, init) {
    const url = urlOf(input);
    if (url.includes(PREFIX)) {
      const handler = handlers.get(url.split("#")[0]);
      if (handler) return answer(handler, input, init);
    }
    return originalFetch.call(this ?? globalThis, input, init);
  };
}

// The last ranges read, kept a little: a reader asks for the same bytes
// twice in a row (Spark's header after the viewer's probe; the root chunk
// decoded for the bounds, then by Spark).
const RECENT = 4;
const RECENT_BYTES = 32 * 1024 * 1024;

function remembering(read) {
  const recent = new Map();
  return (start, length) => {
    const key = `${start}+${length}`;
    if (recent.has(key)) {
      const kept = recent.get(key);
      recent.delete(key);
      recent.set(key, kept);
      return kept;
    }
    const bytes = read(start, length);
    if (length <= RECENT_BYTES) {
      recent.set(key, bytes);
      bytes.catch(() => recent.delete(key));
      while (recent.size > RECENT) recent.delete(recent.keys().next().value);
    }
    return bytes;
  };
}

// { url, release() } for `size` bytes read by read(offset, length) ->
// Promise<Uint8Array>. `name`: the file's name at the end of the URL (a
// library may tell the format by it).
function rangeUrl(read, size, { name = "file", type = "application/octet-stream" } = {}) {
  install();
  counter += 1;
  const url = new URL(`${PREFIX}${Date.now().toString(36)}-${counter}/${encodeURIComponent(name)}`, base()).href;
  handlers.set(url, { read: remembering(read), size, type });
  return { url, release: () => handlers.delete(url) };
}

// A file of a container (openOneContainer) as such a URL, or null when it
// is not stored (deflated: no range of it is a range of the archive).
async function containerRangeUrl(one, path) {
  const where = await one.locate(path);
  if (!where?.stored) return null;
  return rangeUrl((start, length) => one.readRange(path, start, length), where.length, { name: path.split("/").pop() });
}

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
function oneReadMode() {
  const asked = new URLSearchParams(window.location.search).get("oneRead");
  return asked === "ranges" || asked === "stream" ? asked : ONE_READ_DEFAULT;
}
const ONE_READ_DEFAULT = "stream";

async function openOneForViewer(modelPath, file = null) {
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
function hidePoster() {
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
const hasStoredParts = async (one, paths) => {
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
function shownParts(manifest) {
  const parts = (manifest.parts || []).filter((part) => ONE_PART_KINDS.includes(part.kind)
    && ["mesh", "points", "splats", "tiles"].includes(part.kind) && part.hidden !== true);
  // The primary part first, if it is one of them.
  const primary = parts.includes(primaryPart(manifest)) ? primaryPart(manifest) : parts[0];
  return [primary, ...parts.filter((part) => part !== primary)].filter(Boolean);
}

// Parts the viewer opens with its own reader of that kind of file.
const ONE_MEDIA_KINDS = ["volume", "image", "audio"];

// A file with no 3D part shown, whose primary part is a volume, a 2D image
// or a sound: { kind, parts } opened like that file on its own (volume.js,
// image2d.js, audio.js), read from the container. Images: every image part
// shown, the primary first, as a set. null for any other file.
function mediaPartsOf(manifest) {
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
async function containerFile(one, path) {
  const type = one.manifest.files?.[path]?.mediaType || "";
  return new File([await readCached(one, path)], path, type ? { type } : {});
}

// A volume's other files, as Files: those in the folder of its path, for
// the formats that need them (a header's data file, the rest of a DICOM
// series, the other slices of a stack).
async function containerSiblings(one, path) {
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
const isDeferred = (part) => part?.load === "later";
const isCopcPath = (path) => /\.copc\.laz$/i.test(String(path || ""));
const isPagedSplatPath = (path) => /\.rad$/i.test(String(path || ""));

// A file whose one shown part is a tileset (`kind: "tiles"`, a 3D Tiles
// tileset.json) or a Potree 2 point cloud (`kind: "points"`, its
// metadata.json): shown by the viewer's streaming renderer (tiles.js),
// reading only the tiles the camera needs from the container. null for any
// other file.
function tiledPartOf(manifest) {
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
function containerTilesUrl(one, path) {
  one.tilesPrefix ??= `${window.location.origin}/__one4d/${Math.random().toString(36).slice(2)}/`;
  return one.tilesPrefix + path.split("/").map(encodeURIComponent).join("/");
}

// A 3d-tiles-renderer plugin: requests under the container's prefix read
// from it - a whole file (tileset.json, a tile, metadata.json), or the
// byte range a Potree reader asks of octree.bin and hierarchy.bin (from
// the archive itself when the file is stored: one Range request).
function containerTilesPlugin(one) {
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

const needsWebGL = (manifest) => shownParts(manifest).some((part) => part.kind !== "mesh");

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
      import('./meshopt_decoder.module-ddw5RWcg.js'),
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
      const { attachClusterStream } = await import('./one-cluster-stream-BIBD9-Ll.js');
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
    const empty = new Group();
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
    object.userData.oneBounds = new Box3(new Vector3(...bounds.min), new Vector3(...bounds.max));
  }
  // The part's place in the file's space (4x4, column-major as in glTF).
  if (Array.isArray(part.transform) && part.transform.length === 16) {
    const placed = new Group();
    new Matrix4().fromArray(part.transform).decompose(placed.position, placed.quaternion, placed.scale);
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
  const root = new Group();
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
function createOneLod(one, loaders, { sectioned = () => false, requested = () => null } = {}) {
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
        const box = new Box3().setFromObject(object);
        boxOf.set(part.id, box);
        sphereOf.set(part.id, box.getBoundingSphere(new Sphere()));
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
      const worldScale = current.object.getWorldScale(new Vector3()).x;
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
async function applyOneScene(one, Viewer, { over = null } = {}) {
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
async function oneAsObject(bytes, loadGlb) {
  const other = await openOneContainer(bufferSource(bytes));
  const parts = shownParts(other.manifest).filter((part) => part.kind === "mesh");
  if (!parts.length) throw new Error("the .one4d has no mesh part");
  const group = new Group();
  group.name = other.manifest.title || "one";
  let glb = null;
  for (const part of parts) {
    const level = [...partLods(part)].reverse().find((lod) => /\.glb$/i.test(lod.path));
    if (!level) throw new Error(`part ${part.id}: no GLB level`);
    const data = await other.readFile(level.path);
    let object = await loadGlb(data);
    if (Array.isArray(part.transform) && part.transform.length === 16) {
      const placed = new Group();
      new Matrix4().fromArray(part.transform).decompose(placed.position, placed.quaternion, placed.scale);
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
  const { readDeformation, deformationTargets, applyDeformationAt } = await import('./one-deformation-HuVa6Mwn.js');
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
  const floatAttribute = (count) => new BufferAttribute(new Float32Array(count * 3), 3);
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
async function embedContainerUrls(value, one, scenePath = null, skip = null) {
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

var oneViewer = /*#__PURE__*/Object.freeze({
  __proto__: null,
  ONE_MEDIA_KINDS: ONE_MEDIA_KINDS,
  applyOneScene: applyOneScene,
  containerFile: containerFile,
  containerSiblings: containerSiblings,
  containerTilesPlugin: containerTilesPlugin,
  containerTilesUrl: containerTilesUrl,
  createOneLod: createOneLod,
  embedContainerUrls: embedContainerUrls,
  hasStoredParts: hasStoredParts,
  hidePoster: hidePoster,
  isDeferred: isDeferred,
  mediaPartsOf: mediaPartsOf,
  needsWebGL: needsWebGL,
  oneAsObject: oneAsObject,
  oneReadMode: oneReadMode,
  openOneForViewer: openOneForViewer,
  shownParts: shownParts,
  tiledPartOf: tiledPartOf
});

export { CLUSTER_FIELDS as C, GROUP_FIELDS as G, NO_FACE as N, THREE_ATTRIBUTE as T, applyImages as a, chooseCut as b, clusterGraph as c, decodeCluster as d, faceLookup as f, oneViewer as o, readClustersHeader as r };
//# sourceMappingURL=one-viewer-GaCbXpcQ.js.map
