// The viewer's console output: short, labelled lines with levels, quiet by
// default on deployed builds.
//
//   import { createLogger } from "./log.js";
//   const log = createLogger("loaders");
//   log.debug("resolved asset path", path);   // only with ?debug
//   log.info("Loading model", name);
//   log.warn("MTL load failed", error);
//
// Level, first match wins:
//   ?log=debug|info|warn|error|silent   (URL; ?debug is ?log=debug)
//   localStorage["viewer.log"]          (same values, survives reloads)
//   debug on dev builds, info otherwise
//
// The methods are console's own, bound with the label: DevTools links each
// line to the line that logged it, not to this file. Bound when read, so a
// console wrapped later (ui/event-log-store.js) still sees warnings and
// errors. Those two carry a plain "[scope]" prefix, no CSS: the browser
// styles them already, and the event log keeps the text.
//
// Lines from code built on three's TSL (node materials, the WebGPU render
// pipeline) carry a TSL badge: createLogger(scope, { tsl: true }), or, once
// per feature as it is first built, `log.tsl(feature, detail)()` - a
// function the caller calls, so DevTools links the line to the module that
// built the feature (a call inside this file would link to here).

const LEVELS = { debug: 10, info: 20, warn: 30, error: 40, silent: 100 };
const BUILD = (typeof __BUILD__ !== "undefined") ? __BUILD__ : "";

const BADGE = "border-radius:3px;padding:1px 5px;font-weight:600;color:#fff";
const MUTED = "color:#888;font-weight:400";
const TSL_BADGE = `${BADGE};background:#7c3aed`;
// One colour per scope, picked from its name: the same scope keeps its colour.
const PALETTE = ["#2563eb", "#0d9488", "#b45309", "#be185d", "#4d7c0f", "#0369a1", "#9333ea", "#c2410c", "#475569"];

const noop = () => {};

function readLevel() {
  try {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.has("debug") && params.get("debug") !== "0" ? "debug" : params.get("log");
    const fromStorage = window.localStorage?.getItem("viewer.log");
    const value = [fromUrl, fromStorage].map((entry) => String(entry || "").trim().toLowerCase()).find((entry) => entry in LEVELS);
    if (value) return value;
  } catch {
    // No window, or storage refused: the build's default.
  }
  return BUILD === "dev" ? "debug" : "info";
}

let threshold = LEVELS[readLevel()];

export function setLogLevel(level) {
  if (level in LEVELS) threshold = LEVELS[level];
}

export function logLevel() {
  return Object.keys(LEVELS).find((name) => LEVELS[name] === threshold) || "info";
}

function enabled(level) {
  return LEVELS[level] >= threshold;
}

function scopeColor(scope) {
  let hash = 0;
  for (const char of scope) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return PALETTE[hash % PALETTE.length];
}

// The label's format string and styles, for console's first arguments.
function styledPrefix(scope, tsl) {
  const parts = [`%c${scope}`];
  const styles = [`${BADGE};background:${scopeColor(scope)}`];
  if (tsl) {
    parts.push("%cTSL");
    styles.push(`${TSL_BADGE};margin-left:3px`);
  }
  parts.push("%c");
  styles.push("");
  return [parts.join(""), ...styles];
}

// TSL features in use, in the order they were first built.
const tslFeatures = new Map();

export function createLogger(scope, { tsl = false } = {}) {
  const styled = styledPrefix(scope, tsl);
  const tslStyled = styledPrefix(scope, true);
  const plain = `[${scope}${tsl ? " · TSL" : ""}]`;
  const seen = new Set();
  const logger = {
    get debug() {
      return enabled("debug") ? console.debug.bind(console, ...styled) : noop;
    },
    get info() {
      return enabled("info") ? console.info.bind(console, ...styled) : noop;
    },
    get warn() {
      return enabled("warn") ? console.warn.bind(console, plain) : noop;
    },
    get error() {
      return enabled("error") ? console.error.bind(console, plain) : noop;
    },
    // The same message once per page (`key`), for code that runs again and again.
    once(key, level = "debug") {
      if (seen.has(key)) return noop;
      seen.add(key);
      return logger[level];
    },
    // Marks, once per page, a part of the viewer built with TSL (a node
    // material, the render pipeline): `feature` names it, `detail` says
    // what it does. Returns console.info bound with the line, to call:
    //   log.tsl("Weather rain", "node material")();
    tsl(feature, detail = "") {
      if (tslFeatures.has(feature)) return noop;
      tslFeatures.set(feature, detail);
      return enabled("info") ? console.info.bind(console, ...tslStyled, detail ? `${feature} — ${detail}` : feature) : noop;
    },
    // A collapsed group of label/value rows, for details nobody needs at a glance.
    details(title, rows, level = "debug") {
      if (!enabled(level)) return;
      const entries = Object.entries(rows).filter(([, value]) => value !== undefined && value !== null && value !== "");
      if (!entries.length) return;
      console.groupCollapsed(`${styled[0]} ${title}`, ...styled.slice(1));
      entries.forEach(([label, value]) => {
        if (value && typeof value === "object") console.log(`%c${label}:`, MUTED, value);
        else console.log(`%c${label}:%c ${value}`, MUTED, "");
      });
      console.groupEnd();
    },
  };
  return logger;
}

export function tslFeaturesInUse() {
  return [...tslFeatures].map(([feature, detail]) => ({ feature, detail }));
}

// The start-up line: name, edition and version, then the details collapsed.
export function printBanner({ name, edition, version, details = {} }) {
  if (!enabled("info")) return;
  const tail = [edition, version].filter(Boolean).join(" · ");
  console.info(
    `%c${name}%c ${tail}%c  ${logLevel() === "debug" ? "" : "(?debug for details)"}`,
    `${BADGE};background:#111827;font-size:12px;padding:2px 8px`,
    "font-weight:600",
    MUTED
  );
  createLogger("viewer").details("Start-up", details, "debug");
}
