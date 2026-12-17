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

import { core } from "../core.js";
import { t } from "../i18n-utils.js";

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

export function oneLogEnabled() {
  const value = new URLSearchParams(window.location.search).get("oneLog");
  return value !== "0" && value !== "false";
}

// A log for one opening of a .one4d. `name`: the file's name; `url`: its
// address (for Resource Timing), null for a file from the device.
export function createOneLog(name, url = null) {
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
