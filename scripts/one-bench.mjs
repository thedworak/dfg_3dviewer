#!/usr/bin/env node
// What The One (.one4d) gains, measured: the same model delivered four
// ways, opened in the built viewer (Chromium, Playwright) over throttled
// networks - see docs/one-format-benchmarks.md.
//
//   glb        the model alone (no preview: ?preview=0)
//   glb+prev   the model and <name>.preview.glb next to it: what the
//              viewer does today (HEAD probe, preview, then full)
//   zip        the model in a deflated .zip (downloaded whole, unpacked)
//   one4d      a .one4d with the preview and the model as two levels,
//              read with Range requests, parts stored - and deflated
//   one4d-stream   the deflated .one4d read by one request, in order
//              (?oneRead=stream)
//   one4d-tiny, one4d-tiny-stream   with --tiny <glb>: the same with a
//              much lighter level before the preview
//
// For each: requests, bytes received, the time until something is shown
// (viewer.modelLoaded) and until the full model is (fullModelLoaded),
// from the first request for the model (the viewer's own start-up, the
// same for all, is left out).
// Plus what the files themselves offer (count, overhead, integrity).
//
//   pnpm run build:test        # once: the viewer this measures
//   node scripts/one-bench.mjs [--dist dist/test] [--runs 3]
//     [--model viewer/examples/pagoda/Pagoda-progressive.glb]
//     [--profiles fast,10m,4g,3g,slow3g] [--scenarios glb,one4d-deflate] [--json out.json]
//     [--tiny model.tiny.glb] [--refine model.one4d] [--until shown]
//     [--shell out/model.shell.gltf --inside out/model.inside.gltf [--shell-lighter out/model.shell.t512.gltf]]
//   --shell-lighter (one-shell.mjs --texture-level): one4d-shell-tex, levels
//   [tiny, the outside with small textures, the outside] sharing one .bin,
//   the inside later - no preview or compressed model in between.
//   --shell/--inside (scripts/one-shell.mjs): one4d-shell, the
//   one4d-tiny-stream file (or one4d-stream without --tiny) with its
//   finest level only the outside, the inside a part loaded later; "inside
//   after" is when that part is in.
//   --refine model.one4d (scripts/one-refine.mjs): one4d-refine and
//   one4d-refine-stream, a coarse level and a refinement that adds only
//   what the full model has more - not the model again.
//   --until shown: each run ends once the model is shown (the full model's
//   time is not measured): for big models on slow networks.

import { spawn } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { createRequire } from "node:module";
import { zipSync } from "fflate";
import { deflateRawSync } from "node:zlib";
import { bufferSource, gltfDependencies, openOneContainer, writeOneContainer } from "../viewer/one/one-container.js";
import { dirname as dirOf, relative } from "node:path";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const args = Object.fromEntries(process.argv.slice(2).reduce((pairs, arg, i, all) => {
  if (arg.startsWith("--")) pairs.push([arg.slice(2), all[i + 1]]);
  return pairs;
}, []));
const DIST = resolve(args.dist || "dist/test");
const RUNS = Number(args.runs || 3);
const MODEL = resolve(args.model || "viewer/examples/pagoda/Pagoda-progressive.glb");
const PREVIEW = MODEL.replace(/\.glb$/i, ".preview.glb");
// --full <glb>: a bigger file of the same model (an uncompressed original):
// the plain GLB (and the ZIP) is then that file, and the .one4d has three
// levels - the preview, the model, the full file - so its finest level is
// the very file the GLB delivery sends.
const FULL = args.full ? resolve(args.full) : null;
// --tiny <glb>: a level lighter than the preview (scripts/one-coarse.mjs),
// first in the .one4d of the one4d-tiny scenarios.
const TINY = args.tiny ? resolve(args.tiny) : null;
const LEVELS = FULL ? 3 : 2;
const SHELL = args.shell ? resolve(args.shell) : null;
const INSIDE = args.inside ? resolve(args.inside) : null;
const SHELL_LIGHTER = args["shell-lighter"] ? resolve(args["shell-lighter"]) : null;
const REFINE = args.refine ? resolve(args.refine) : null;
// A .gltf and the files it names, as container paths under mesh/.
function gltfWithFiles(file) {
  const folder = dirOf(file);
  const out = {};
  const bytes = new Uint8Array(readFileSync(file));
  const path = `mesh/${relative(folder, file)}`;
  out[path] = bytes;
  for (const dependency of gltfDependencies(path, bytes)) {
    out[dependency] = new Uint8Array(readFileSync(join(folder, dependency.slice("mesh/".length))));
  }
  return { path, files: out };
}
const PORT = Number(args.port || 4199);
const PROFILES = {
  fast: { label: "fast (50 Mb/s, 20 ms)", latency: 20, mbps: 50 },
  "10m": { label: "10 Mb/s, 40 ms", latency: 40, mbps: 10 },
  "4g": { label: "4G (9 Mb/s, 85 ms)", latency: 85, mbps: 9 },
  "3g": { label: "3G (1.6 Mb/s, 300 ms)", latency: 300, mbps: 1.6 },
  slow3g: { label: "Slow 3G (0.4 Mb/s, 400 ms)", latency: 400, mbps: 0.4 },
};
const profiles = String(args.profiles || "fast,4g,3g").split(",").filter((name) => PROFILES[name]);
const browserPath = existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined;

if (!existsSync(join(DIST, "index.html"))) {
  console.error(`${DIST}/index.html missing: build the viewer first (pnpm run build:test)`);
  process.exit(2);
}
// A build from before .one4d (the one in the repository) never loads the
// model: the runs would wait out their timeout without a word.
if (!existsSync(join(DIST, "assets")) || !readdirSync(join(DIST, "assets")).some((file) => /^one-viewer-.*\.js$/.test(file))) {
  console.error(`${DIST} is a build without .one4d support: build the viewer first (pnpm run build:test)`);
  process.exit(2);
}
if (!existsSync(PREVIEW)) {
  console.error(`${PREVIEW} missing: the model needs its .preview.glb`);
  process.exit(2);
}

// The four deliveries, under <dist>/examples/one-bench/.
const BENCH_DIR = join(DIST, "examples", "one-bench");
const name = basename(MODEL, ".glb");
async function prepare() {
  rmSync(BENCH_DIR, { recursive: true, force: true });
  mkdirSync(join(BENCH_DIR, "plain"), { recursive: true });
  mkdirSync(join(BENCH_DIR, "progressive"), { recursive: true });
  const model = new Uint8Array(readFileSync(MODEL));
  const full = FULL ? new Uint8Array(readFileSync(FULL)) : model;
  const preview = new Uint8Array(readFileSync(PREVIEW));
  copyFileSync(FULL || MODEL, join(BENCH_DIR, "plain", `${name}.glb`));
  copyFileSync(MODEL, join(BENCH_DIR, "progressive", `${name}.glb`));
  copyFileSync(PREVIEW, join(BENCH_DIR, "progressive", `${name}.preview.glb`));
  writeFileSync(join(BENCH_DIR, `${name}.zip`), zipSync({ [`${name}.glb`]: [full, { level: 6 }] }));
  const oneManifest = {
    format: "one",
    version: "0.1",
    title: name,
    parts: [{
      id: "model",
      kind: "mesh",
      role: "primary",
      lods: [`mesh/${name}.preview.glb`, `mesh/${name}.glb`, ...(FULL ? [`mesh/${name}.full.glb`] : [])],
    }],
  };
  const parts = { [`mesh/${name}.preview.glb`]: preview, [`mesh/${name}.glb`]: model, ...(FULL ? { [`mesh/${name}.full.glb`]: full } : {}) };
  const { bytes } = await writeOneContainer(oneManifest, parts);
  writeFileSync(join(BENCH_DIR, `${name}.one4d`), bytes);
  const { bytes: deflated } = await writeOneContainer(oneManifest, parts, { deflate: (data) => new Uint8Array(deflateRawSync(data, { level: 9 })) });
  writeFileSync(join(BENCH_DIR, `${name}-deflated.one4d`), deflated);
  if (TINY) {
    const tinyManifest = { ...oneManifest, parts: [{ ...oneManifest.parts[0], lods: [`mesh/${name}.tiny.glb`, ...oneManifest.parts[0].lods] }] };
    const { bytes: tiny } = await writeOneContainer(tinyManifest, { [`mesh/${name}.tiny.glb`]: new Uint8Array(readFileSync(TINY)), ...parts }, { deflate: (data) => new Uint8Array(deflateRawSync(data, { level: 9 })) });
    writeFileSync(join(BENCH_DIR, `${name}-tiny.one4d`), tiny);
  }
  if (SHELL && INSIDE) {
    const shell = gltfWithFiles(SHELL);
    const inside = gltfWithFiles(INSIDE);
    const finest = FULL ? `mesh/${name}.full.glb` : `mesh/${name}.glb`;
    const lods = [...(TINY ? [`mesh/${name}.tiny.glb`] : []), ...oneManifest.parts[0].lods.filter((path) => path !== finest), shell.path];
    const shellManifest = {
      ...oneManifest,
      parts: [
        { ...oneManifest.parts[0], lods },
        { id: "inside", kind: "mesh", load: "later", lods: [inside.path] },
      ],
    };
    const shellParts = { ...parts, ...(TINY ? { [`mesh/${name}.tiny.glb`]: new Uint8Array(readFileSync(TINY)) } : {}), ...shell.files, ...inside.files };
    delete shellParts[finest];
    const { bytes: shelled } = await writeOneContainer(shellManifest, shellParts, { deflate: (data) => new Uint8Array(deflateRawSync(data, { level: 9 })) });
    writeFileSync(join(BENCH_DIR, `${name}-shell.one4d`), shelled);
    if (SHELL_LIGHTER) {
      const lighter = gltfWithFiles(SHELL_LIGHTER);
      const texManifest = {
        ...shellManifest,
        parts: [
          { ...shellManifest.parts[0], lods: [...(TINY ? [`mesh/${name}.tiny.glb`] : []), lighter.path, shell.path] },
          shellManifest.parts[1],
        ],
      };
      const texParts = { ...(TINY ? { [`mesh/${name}.tiny.glb`]: new Uint8Array(readFileSync(TINY)) } : {}), ...lighter.files, ...shell.files, ...inside.files };
      const { bytes: textured } = await writeOneContainer(texManifest, texParts, { deflate: (data) => new Uint8Array(deflateRawSync(data, { level: 9 })) });
      writeFileSync(join(BENCH_DIR, `${name}-shell-tex.one4d`), textured);
    }
  }
  if (REFINE) copyFileSync(REFINE, join(BENCH_DIR, `${name}-refine.one4d`));
  return { full, preview, one: bytes, oneDeflated: deflated, zip: readFileSync(join(BENCH_DIR, `${name}.zip`)) };
}

const ALL_SCENARIOS = [
  { id: "glb", label: "GLB", model: `/examples/one-bench/plain/${name}.glb`, query: "&preview=0" },
  { id: "glb+prev", label: "GLB + preview.glb", model: `/examples/one-bench/progressive/${name}.glb`, query: "&preview=1" },
  { id: "zip", label: "ZIP (deflated)", model: `/examples/one-bench/${name}.zip`, query: "" },
  { id: "one4d", label: `.one4d, ${LEVELS} LoD, stored`, model: `/examples/one-bench/${name}.one4d`, query: "&oneRead=ranges" },
  { id: "one4d-deflate", label: `.one4d, ${LEVELS} LoD, deflated`, model: `/examples/one-bench/${name}-deflated.one4d`, query: "&oneRead=ranges" },
  { id: "one4d-stream", label: `.one4d, ${LEVELS} LoD, deflated, one stream`, model: `/examples/one-bench/${name}-deflated.one4d`, query: "&oneRead=stream" },
  ...(TINY ? [
    { id: "one4d-tiny", label: `.one4d, ${LEVELS + 1} LoD (lighter level 0), deflated`, model: `/examples/one-bench/${name}-tiny.one4d`, query: "&oneRead=ranges" },
    { id: "one4d-tiny-stream", label: `.one4d, ${LEVELS + 1} LoD (lighter level 0), one stream`, model: `/examples/one-bench/${name}-tiny.one4d`, query: "&oneRead=stream" },
  ] : []),
  ...(REFINE ? [
    { id: "one4d-refine", label: ".one4d, a coarse level and its refinement, deflated", model: `/examples/one-bench/${name}-refine.one4d`, query: "&oneRead=ranges" },
    { id: "one4d-refine-stream", label: ".one4d, a coarse level and its refinement, one stream", model: `/examples/one-bench/${name}-refine.one4d`, query: "&oneRead=stream" },
  ] : []),
  ...(SHELL && INSIDE ? [
    { id: "one4d-shell", label: `.one4d, ${LEVELS + (TINY ? 1 : 0)} LoD, the finest only the outside, the inside later, one stream`, model: `/examples/one-bench/${name}-shell.one4d`, query: "&oneRead=stream", inside: true },
  ] : []),
  ...(SHELL && INSIDE && SHELL_LIGHTER ? [
    { id: "one4d-shell-tex", label: `.one4d, ${TINY ? 3 : 2} LoD: ${TINY ? "light level, " : ""}the outside with small textures, then its sharp textures; the inside later`, model: `/examples/one-bench/${name}-shell-tex.one4d`, query: "&oneRead=stream", inside: true },
  ] : []),
];
// --scenarios glb,one4d-deflate: only these (all by default).
const SCENARIOS = args.scenarios
  ? ALL_SCENARIOS.filter((scenario) => String(args.scenarios).split(",").includes(scenario.id))
  : ALL_SCENARIOS;

async function measure(browser, scenario, profile) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: profile.latency,
    downloadThroughput: (profile.mbps * 1e6) / 8,
    uploadThroughput: (profile.mbps * 1e6) / 8,
  });
  // Bytes per request: the body received so far, then the final count
  // (headers included) once it has finished.
  const received = new Map();
  let requests = 0;
  let firstRequestAt = null;
  const bytesNow = () => [...received.values()].reduce((sum, value) => sum + value, 0);
  cdp.on("Network.requestWillBeSent", ({ requestId, request }) => {
    if (request.url.includes("/examples/one-bench/")) {
      received.set(requestId, 0);
      requests += 1;
      firstRequestAt ??= Date.now();
    }
  });
  cdp.on("Network.dataReceived", ({ requestId, dataLength }) => {
    if (received.has(requestId)) received.set(requestId, received.get(requestId) + dataLength);
  });
  cdp.on("Network.loadingFinished", ({ requestId, encodedDataLength }) => {
    if (received.has(requestId)) received.set(requestId, encodedDataLength);
  });
  await page.addInitScript(() => { window.__E2E__ = true; });
  const timeout = 3_600_000;
  // The viewer's own scripts load throttled too: only "commit" is waited for.
  await page.goto(`http://127.0.0.1:${PORT}/?e2eModel=${encodeURIComponent(scenario.model)}&ui=classic${scenario.query}`, { waitUntil: "commit", timeout });
  await page.waitForFunction(() => window.viewer?.modelLoaded === true, null, { timeout, polling: 50 });
  const first = { ms: Date.now() - firstRequestAt, bytes: bytesNow(), requests };
  if (args.until === "shown") {
    await context.close();
    return { first, full: { ms: NaN, bytes: NaN, requests, level: null }, errors: [] };
  }
  await page.waitForFunction(() => window.viewer?.fullModelLoaded === true, null, { timeout, polling: 50 });
  const full = { ms: Date.now() - firstRequestAt, bytes: bytesNow(), requests };
  if (scenario.inside) {
    await page.waitForFunction(() => window.viewer?.oneDeferredLoaded === true, null, { timeout, polling: 50 });
    full.insideMs = Date.now() - firstRequestAt;
    full.insideBytes = bytesNow();
  }
  full.level = await page.evaluate(() => {
    let level = null;
    window.viewer?.scene?.traverse((object) => { if (object.userData?.onePart) level = object.userData.onePart.level; });
    return level;
  });
  const errors = await page.evaluate(() => window.viewer?.errors || []);
  await context.close();
  return { first, full, errors };
}

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};
const mb = (value) => (Number.isFinite(value) ? `${(value / 1024 / 1024).toFixed(2)} MB` : "–");
const sec = (value) => (Number.isFinite(value) ? `${(value / 1000).toFixed(1)} s` : "–");

// What the files offer, whatever the network.
async function fileFacts(data) {
  const one = await openOneContainer(bufferSource(data.one));
  // One byte of the model changed: the .one4d says which file is damaged.
  const damaged = new Uint8Array(data.one);
  const { offset } = await one.locate(`mesh/${name}.glb`);
  damaged[offset + 1000] ^= 0xff;
  const damagedOne = await openOneContainer(bufferSource(damaged));
  return {
    sizes: {
      glb: data.full.byteLength,
      "glb+prev": data.full.byteLength + data.preview.byteLength,
      zip: data.zip.byteLength,
      one4d: data.one.byteLength,
      "one4d-deflate": data.oneDeflated.byteLength,
    },
    overheadBytes: data.one.byteLength - data.full.byteLength - data.preview.byteLength,
    damageDetected: (await damagedOne.verify(`mesh/${name}.glb`)) === false,
    intactVerified: (await one.verify(`mesh/${name}.glb`)) === true,
  };
}

async function main() {
  const data = await prepare();
  const facts = await fileFacts(data);
  const server = spawn(process.execPath, ["scripts/serve-dist.js"], {
    env: { ...process.env, HOST: "127.0.0.1", PORT: String(PORT), DIST_DIR: DIST },
    stdio: "ignore",
  });
  await new Promise((done) => setTimeout(done, 800));
  const browser = await chromium.launch({
    executablePath: browserPath,
    args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"],
  });
  const results = {};
  // Progress on stderr, a line per run: "[7/45] 4G · .one4d, ... · run 1/3:
  // shown 1.8 s, full 29.2 s" (the tables come on stdout at the end).
  const total = profiles.length * SCENARIOS.length * RUNS;
  let done = 0;
  const started = Date.now();
  try {
    for (const profileId of profiles) {
      const profile = PROFILES[profileId];
      results[profileId] = {};
      for (const scenario of SCENARIOS) {
        const runs = [];
        for (let run = 0; run < RUNS; run += 1) {
          const result = await measure(browser, scenario, profile);
          runs.push(result);
          done += 1;
          const inside = result.full.insideMs != null ? `, inside ${sec(result.full.insideMs)}` : "";
          const elapsed = Math.round((Date.now() - started) / 60000);
          process.stderr.write(`[${done}/${total}] ${profile.label} · ${scenario.label} · run ${run + 1}/${RUNS}: shown ${sec(result.first.ms)}, full ${sec(result.full.ms)}${inside} (${elapsed} min so far)\n`);
        }
        results[profileId][scenario.id] = {
          firstMs: median(runs.map((r) => r.first.ms)),
          fullMs: median(runs.map((r) => r.full.ms)),
          firstBytes: median(runs.map((r) => r.first.bytes)),
          fullBytes: median(runs.map((r) => r.full.bytes)),
          requests: median(runs.map((r) => r.full.requests)),
          insideMs: runs[0].full.insideMs != null ? median(runs.map((r) => r.full.insideMs)) : null,
          insideBytes: runs[0].full.insideBytes != null ? median(runs.map((r) => r.full.insideBytes)) : null,
          level: runs.map((r) => r.full.level).find((level) => level != null) ?? null,
          errors: runs.flatMap((r) => r.errors),
        };
      }
    }
  } finally {
    await browser.close();
    server.kill();
    rmSync(BENCH_DIR, { recursive: true, force: true });
  }

  const lines = [];
  lines.push(FULL
    ? `GLB: ${basename(FULL)} (${mb(data.full.byteLength)}); .one4d: ${basename(PREVIEW)}, ${basename(MODEL)} and ${basename(FULL)} as three levels; median of ${RUNS} run(s); times from the first request for the model.`
    : `Model: ${basename(MODEL)} (${mb(data.full.byteLength)}), preview ${mb(data.preview.byteLength)}; median of ${RUNS} run(s); times from the first request for the model.`, "");
  for (const profileId of profiles) {
    lines.push(`### ${PROFILES[profileId].label}`, "");
    lines.push("| Delivery | Requests | Shown after | Bytes until shown | Full model after | Bytes in all |");
    lines.push("|---|---:|---:|---:|---:|---:|");
    for (const scenario of SCENARIOS) {
      const r = results[profileId][scenario.id];
      lines.push(`| ${scenario.label}${r.level != null ? ` (level ${r.level} at the end)` : ""} | ${r.requests} | ${sec(r.firstMs)} | ${mb(r.firstBytes)} | ${sec(r.fullMs)} | ${mb(r.fullBytes)} |${r.insideMs != null ? ` inside after ${sec(r.insideMs)}, ${mb(r.insideBytes)} in all |` : ""}${r.errors.length ? ` errors: ${r.errors.join("; ")}` : ""}`);
    }
    lines.push("");
  }
  lines.push("### The files", "");
  lines.push("| Delivery | Files | Size | Range reads | Checksums |");
  lines.push("|---|---:|---:|---|---|");
  lines.push(`| GLB | 1 | ${mb(facts.sizes.glb)} | whole file | none |`);
  lines.push(`| GLB + preview.glb | 2 | ${mb(facts.sizes["glb+prev"])} | whole files | none |`);
  lines.push(`| ZIP (deflated) | 1 | ${mb(facts.sizes.zip)} | no (deflated: whole) | CRC-32 |`);
  lines.push(`| .one4d, stored | 1 | ${mb(facts.sizes.one4d)} | yes, per part | CRC-32 + SHA-256 per file |`);
  lines.push(`| .one4d, deflated | 1 | ${mb(facts.sizes["one4d-deflate"])} | yes, per part | CRC-32 + SHA-256 per file |`);
  lines.push("", `.one4d overhead over its parts: ${facts.overheadBytes} bytes. One damaged byte detected by verify: ${facts.damageDetected ? "yes" : "NO"} (intact file verified: ${facts.intactVerified ? "yes" : "NO"}).`);
  const report = lines.join("\n");
  console.log(report);
  if (args.json) writeFileSync(args.json, JSON.stringify({ model: basename(MODEL), runs: RUNS, profiles: profiles.map((id) => PROFILES[id]), results, facts }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
