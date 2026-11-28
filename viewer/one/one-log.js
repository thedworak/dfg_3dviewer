// The One (.one4d): what the viewer does with the file, live - a small
// window over the viewer while a .one4d loads (off with ?oneLog=0):
//
// - a race: the .one4d (measured: its reads, the moment the model is usable,
//   the moment every part has the level the view calls for) against the
//   same content as ordinary files (a GLB of each part's finest level, the
//   scan, the scene's files), estimated from this connection's speed as
//   measured on the .one4d's own reads;
// - a log: every read (range or whole file), each level built, the scene
//   applied, the background prefetch, the camera's level decisions.
//
// one-viewer.js and loaders.js report to it (log.event / log.read /
// log.mark); it renders itself into core.container.

import { core } from "../core.js";
import { t } from "../i18n-utils.js";

const STYLE_ID = "one-log-style";
const STYLE = `
.one-log { position: absolute; left: 12px; top: 64px; z-index: 30; width: min(360px, calc(100% - 24px)); max-height: min(60%, 520px); display: flex; flex-direction: column; background: color-mix(in srgb, var(--viewer-panel-bg, #111a27) 94%, transparent); color: var(--viewer-text, #e6ecf4); border: 1px solid var(--viewer-panel-border, #223047); border-radius: 10px; box-shadow: 0 10px 30px rgb(0 0 0 / 0.35); font: 12px/1.4 var(--viewer-font-mono, ui-monospace, Menlo, monospace); backdrop-filter: blur(6px); }
.one-log header { display: flex; align-items: center; gap: 8px; padding: 8px 10px; border-bottom: 1px solid var(--viewer-panel-border, #223047); font: 600 12.5px/1.2 var(--viewer-font, system-ui, sans-serif); }
.one-log header img { height: 18px; width: auto; }
.one-log header span { flex: 1; }
.one-log header button { background: none; border: 0; color: inherit; cursor: pointer; font-size: 15px; line-height: 1; padding: 2px 4px; opacity: 0.75; }
.one-log header button:hover { opacity: 1; }
.one-log.is-min .one-log-body { display: none; }
.one-log-body { display: flex; flex-direction: column; min-height: 0; }
.one-log-race { display: grid; gap: 7px; padding: 9px 10px; border-bottom: 1px solid var(--viewer-panel-border, #223047); }
.one-log-lane { display: grid; grid-template-columns: 74px 1fr auto; align-items: center; gap: 8px; }
.one-log-lane b { font-weight: 600; }
.one-log-bar { position: relative; height: 7px; border-radius: 999px; background: rgb(128 140 160 / 0.22); overflow: hidden; }
.one-log-bar i { position: absolute; inset: 0 auto 0 0; width: 0; border-radius: 999px; background: #7db6de; transition: width 0.25s linear; }
.one-log-lane[data-state="usable"] .one-log-bar i { background: #2e9d6a; }
.one-log-lane[data-lane="files"] .one-log-bar i { background: repeating-linear-gradient(135deg, #93a0b4 0 4px, #6f7d93 4px 8px); }
.one-log-lane[data-lane="files"][data-state="usable"] .one-log-bar i { background: #93a0b4; }
.one-log-lane em { font-style: normal; color: var(--viewer-text-muted, #93a0b4); white-space: nowrap; }
.one-log-note { color: var(--viewer-text-muted, #93a0b4); font-size: 11px; }
.one-log-won { color: #f5a524; font-weight: 600; }
.one-log ol { margin: 0; padding: 6px 10px 8px; list-style: none; overflow: auto; min-height: 60px; }
.one-log li { display: grid; grid-template-columns: 46px 1fr; gap: 6px; padding: 1px 0; }
.one-log li time { color: var(--viewer-text-muted, #93a0b4); text-align: right; }
.one-log li[data-kind="read"] span { color: #9fc7e6; }
.one-log li[data-kind="level"] span { color: #8fd3b2; }
.one-log li[data-kind="mark"] span { color: #f5a524; font-weight: 600; }
.one-log li[data-kind="camera"] span { color: #d6b6f5; }
`;

const kb = (bytes) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(2)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);
const secs = (ms) => `${(ms / 1000).toFixed(1)} s`;

export function oneLogEnabled() {
  const value = new URLSearchParams(window.location.search).get("oneLog");
  return value !== "0" && value !== "false";
}

// A log for one opening of a .one4d. `name`: the file's name.
export function createOneLog(name, url = null) {
  const start = performance.now();
  const reads = [];
  let el = null;
  let list = null;
  let timer = 0;
  // The comparison: bytes the ordinary files would be, the .one4d's marks.
  // coarseBytes / fineBytes: what the .one4d reads before the model is
  // usable (one.json and the first levels) and after (the finer levels).
  const race = { filesBytes: 0, coarseBytes: 0, fineBytes: 0, shownAt: null, shownBytes: 0, levelsAt: null, oneBytes: 0 };
  const lines = [];

  const now = () => performance.now() - start;

  function ensureElement() {
    if (el || !oneLogEnabled() || !core.container) return el;
    if (!document.getElementById(STYLE_ID)) {
      const style = document.createElement("style");
      style.id = STYLE_ID;
      style.textContent = STYLE;
      document.head.appendChild(style);
    }
    el = document.createElement("section");
    el.className = "one-log";
    el.setAttribute("aria-label", t("oneLog.title", "The One - live log"));
    el.innerHTML = `
      <header>
        <img src="${new URL("examples/one/the-one-mark.png", window.location.href).href}" alt="">
        <span>${t("oneLog.title", "The One - live log")}</span>
        <button type="button" data-action="min" title="${t("oneLog.minimize", "Fold")}" aria-label="${t("oneLog.minimize", "Fold")}">–</button>
        <button type="button" data-action="close" title="${t("oneLog.close", "Close")}" aria-label="${t("oneLog.close", "Close")}">×</button>
      </header>
      <div class="one-log-body">
        <div class="one-log-race">
          <div class="one-log-lane" data-lane="one"><b>.one4d</b><span class="one-log-bar"><i></i></span><em data-out="one">…</em></div>
          <div class="one-log-lane" data-lane="files"><b>${t("oneLog.files", "GLB etc.")}</b><span class="one-log-bar"><i></i></span><em data-out="files">…</em></div>
          <div class="one-log-note" data-out="note">${t("oneLog.noteMeasuring", "The ordinary files' time is estimated from this connection's speed, measured on the .one4d's own reads.")}</div>
        </div>
        <ol aria-live="polite"></ol>
      </div>`;
    el.querySelector('[data-action="close"]').addEventListener("click", () => dispose());
    el.querySelector('[data-action="min"]').addEventListener("click", () => el.classList.toggle("is-min"));
    // The image goes if the logo is missing.
    el.querySelector("header img").addEventListener("error", (event) => event.target.remove(), { once: true });
    list = el.querySelector("ol");
    core.container.appendChild(el);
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
    list.scrollTop = list.scrollHeight;
  }

  function event(text, kind = "info") {
    const line = { at: now(), text, kind };
    lines.push(line);
    console.info(`[one] +${(line.at / 1000).toFixed(1)} s ${text}`);
    // A window made now draws every line so far, this one included.
    if (el) render(line);
    else ensureElement();
  }

  // Bytes per millisecond while requests were under way (their union): from
  // the browser's Resource Timing - network times only, not the moments the
  // page was busy parsing a model - else from the reads as this log saw them.
  function speed() {
    const timed = url && performance.getEntriesByName
      ? performance.getEntriesByName(url).filter((entry) => entry.responseEnd > 0 && (entry.encodedBodySize || entry.transferSize))
      : [];
    if (timed.length) {
      return unionSpeed(timed.map((entry) => ({
        start: entry.requestStart || entry.startTime,
        end: entry.responseEnd,
        bytes: entry.encodedBodySize || entry.transferSize,
      })));
    }
    return unionSpeed(reads);
  }

  function unionSpeed(list) {
    if (!list.length) return 0;
    const spans = list.map((r) => [r.start, r.end]).sort((a, b) => a[0] - b[0]);
    let busy = 0;
    let [from, to] = spans[0];
    for (const [a, b] of spans.slice(1)) {
      if (a > to) {
        busy += to - from;
        [from, to] = [a, b];
      } else to = Math.max(to, b);
    }
    busy += to - from;
    const bytes = list.reduce((sum, r) => sum + r.bytes, 0);
    return busy > 0 ? bytes / busy : 0;
  }

  function updateRace() {
    if (!el) return;
    const at = now();
    const bps = speed();
    const one = el.querySelector('[data-lane="one"]');
    const files = el.querySelector('[data-lane="files"]');
    // .one4d: up to "usable" the bar is the first levels' share, then fills
    // to the end as the finer levels come.
    // Half the bar to "usable" (the first levels' bytes), the other half
    // the finer levels' bytes.
    const oneShare = race.levelsAt != null ? 1
      : race.shownAt != null ? 0.5 + 0.5 * Math.min(1, (race.oneBytes - race.shownBytes) / Math.max(1, race.fineBytes))
      : 0.5 * Math.min(1, race.oneBytes / Math.max(1, race.coarseBytes));
    one.querySelector("i").style.width = `${Math.round(oneShare * 100)}%`;
    one.dataset.state = race.shownAt != null ? "usable" : "loading";
    one.querySelector("em").textContent = race.shownAt != null
      ? t("oneLog.usableAt", { time: secs(race.shownAt) }, "usable {time}")
      : t("oneLog.loading", { bytes: kb(race.oneBytes) }, "{bytes}…");
    // The ordinary files: their bytes at the measured speed.
    const filesNeeded = bps > 0 && race.filesBytes > 0 ? race.filesBytes / bps : null;
    if (filesNeeded == null) {
      files.querySelector("em").textContent = "…";
    } else {
      const share = Math.min(1, at / filesNeeded);
      files.querySelector("i").style.width = `${Math.round(share * 100)}%`;
      files.dataset.state = share >= 1 ? "usable" : "loading";
      files.querySelector("em").textContent = share >= 1
        ? t("oneLog.usableAt", { time: secs(filesNeeded) }, "usable {time}")
        : t("oneLog.estimate", { time: secs(filesNeeded), bytes: kb(race.filesBytes) }, "≈ {time} for {bytes}");
      const note = el.querySelector('[data-out="note"]');
      if (race.shownAt != null) {
        const won = filesNeeded - race.shownAt;
        note.innerHTML = won > 0
          ? `<span class="one-log-won">${t("oneLog.won", { time: secs(won) }, "{time} sooner in your hands")}</span> · ${t("oneLog.noteEstimate", { speed: `${((bps * 8000) / 1e6).toFixed(1)} Mb/s` }, "the ordinary files estimated at the speed measured here, {speed}")}`
          : t("oneLog.noteFast", { speed: `${((bps * 8000) / 1e6).toFixed(1)} Mb/s` }, "At {speed} the whole files would come as fast; the .one4d gains on slower connections.");
      }
    }
    if (race.levelsAt != null && filesNeeded != null && at > Math.max(filesNeeded, race.levelsAt) + 1000) {
      clearInterval(timer);
      timer = 0;
    }
  }

  function dispose() {
    clearInterval(timer);
    el?.remove();
    el = null;
    list = null;
  }

  return {
    name,
    event,
    // A read of the file: offset, length, start and end (performance.now()).
    read({ offset, length, started, ended, whole = false }) {
      reads.push({ start: started - start, end: ended - start, bytes: length });
      race.oneBytes += length;
      const what = whole
        ? t("oneLog.readWhole", { bytes: kb(length) }, "Whole file read: {bytes} (the server does not answer Range requests)")
        : t("oneLog.readRange", { from: offset, to: offset + length - 1, bytes: kb(length), time: secs(ended - started) }, "Range {from}-{to}: {bytes} in {time}");
      event(what, "read");
    },
    // What the same content would be as ordinary files (bytes).
    setFilesBytes(bytes) {
      race.filesBytes = bytes;
    },
    setOneBytes(coarse, fine) {
      race.coarseBytes = coarse;
      race.fineBytes = fine;
    },
    shown() {
      race.shownAt = now();
      race.shownBytes = race.oneBytes;
      event(t("oneLog.shown", { time: secs(race.shownAt) }, "The model is on screen and usable after {time}"), "mark");
    },
    levelsDone() {
      if (race.levelsAt != null) return;
      race.levelsAt = now();
      event(t("oneLog.levelsDone", { time: secs(race.levelsAt) }, "Every part at the level the view calls for after {time}"), "mark");
    },
    dispose,
  };
}
