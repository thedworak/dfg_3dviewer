#!/usr/bin/env node
// Checks that a server (and whatever is in front of it: nginx, Cloudflare)
// gives a .one4d the way the viewer reads it (docs/one-format.md,
// "Served by range"): byte ranges answered as asked, not compressed on the
// way, across nginx's 1 MB cache slices (docker/nginx.conf) too, and the
// parts read by range the same bytes one.json's checksums give.
//
//   node scripts/one-check-url.mjs https://example.org/files/<job>/model.one4d
//       [--header "Cookie: ..."] [--parts 3] [--max-bytes 8000000]
//
// --parts: how many of the files the viewer reads by range (.onemesh, COPC,
// octree.bin, .rad) are checked against their SHA-256, and as many of the others
// (default 3 each); a file larger than --max-bytes only by a range at its
// start and end. Exit status 1 when something is wrong; warnings (a cache
// that missed twice, no ETag) do not fail it.

import { createHash } from "node:crypto";
import { isOneContainer, openOneContainer, urlSource } from "../viewer/one/one-container.js";

const args = process.argv.slice(2);
const headers = {};
let url = null;
let partCount = 3;
let maxBytes = 8_000_000;
for (let i = 0; i < args.length; i += 1) {
  const arg = args[i];
  if (arg === "--header") {
    const [name, ...value] = String(args[(i += 1)] || "").split(":");
    headers[name.trim()] = value.join(":").trim();
  } else if (arg === "--parts") partCount = Number(args[(i += 1)]);
  else if (arg === "--max-bytes") maxBytes = Number(args[(i += 1)]);
  else if (!arg.startsWith("-")) url = arg;
  else {
    console.error(`unknown option ${arg}`);
    process.exit(2);
  }
}
if (!url) {
  console.error("usage: node scripts/one-check-url.mjs <url of a .one4d> [--header \"Name: value\"] [--parts 3] [--max-bytes 8000000]");
  process.exit(2);
}

const problems = [];
const warnings = [];
const ok = (message) => console.log(`  ok    ${message}`);
const fail = (message) => {
  problems.push(message);
  console.log(`  FAIL  ${message}`);
};
const warn = (message) => {
  warnings.push(message);
  console.log(`  warn  ${message}`);
};

const SLICE = 1024 * 1024;
let requests = 0;
const get = async (range, extra = {}) => {
  requests += 1;
  const response = await fetch(url, { headers: { ...headers, ...(range ? { Range: range } : {}), ...extra } });
  const body = new Uint8Array(await response.arrayBuffer());
  return { response, body, header: (name) => response.headers.get(name) };
};
// Which cache answered: Cloudflare's and nginx's (docker/nginx.conf).
const caches = (result) => ["cf-cache-status", "x-cache-status"].map((name) => (result.header(name) ? `${name} ${result.header(name)}` : "")).filter(Boolean).join(", ") || "no cache header";

console.log(url);

// 1. The first bytes, as the viewer asks for them first.
const first = await get("bytes=0-65535");
const contentRange = first.header("content-range") || "";
const size = Number(contentRange.split("/").pop());
if (first.response.status === 200) {
  fail(`a range was answered with 200, not 206: the whole file each time (${first.body.byteLength} bytes)`);
} else if (first.response.status !== 206) {
  fail(`HTTP ${first.response.status}`);
} else ok(`206 for bytes=0-65535 (${caches(first)})`);
if (!/^bytes 0-\d+\/\d+$/.test(contentRange) || !Number.isFinite(size)) fail(`Content-Range "${contentRange}" gives no size`);
else ok(`Content-Range ${contentRange}`);
if (first.header("content-encoding")) {
  fail(`Content-Encoding ${first.header("content-encoding")} on a range: offsets would not be the file's (turn compression off for .one4d)`);
}
if (first.response.status === 206 && first.body.byteLength !== Math.min(65536, size)) fail(`asked for 65536 bytes, got ${first.body.byteLength}`);
if (!isOneContainer(first.body)) fail("the file does not start like a .one4d (one.json first)");
else ok(`starts like a .one4d; ${first.header("content-type") || "no Content-Type"}`);
// Accept-Ranges belongs to the whole file's answer (a 206 from Cloudflare
// has none): asked of a HEAD when the range did not carry it.
let acceptRanges = first.header("accept-ranges");
if (!acceptRanges) {
  requests += 1;
  const head = await fetch(url, { method: "HEAD", headers });
  acceptRanges = head.headers.get("accept-ranges");
}
if (acceptRanges !== "bytes") warn(`Accept-Ranges: ${acceptRanges || "none"}`);
if (!first.header("etag") && !first.header("last-modified")) warn("no ETag or Last-Modified: caches cannot revalidate");
console.log(`        size ${size} bytes, Cache-Control: ${first.header("cache-control") || "none"}`);
if (problems.length) {
  console.log(`\n${problems.length} problem(s): stopped before the rest.`);
  process.exit(1);
}

// 2. Asked again: from a cache now (a warning only - caches warm slowly).
// REVALIDATED: from Cloudflare's cache once the server said it had not
// changed (Cache-Control: no-cache, as for the viewer's examples).
const again = await get("bytes=0-65535");
if (!Buffer.from(again.body).equals(Buffer.from(first.body))) fail("the same range asked twice gave other bytes");
else if (/HIT/i.test(caches(again))) ok(`asked again: ${caches(again)}`);
else if (/REVALIDATED/i.test(caches(again))) ok(`asked again: ${caches(again)}, from the cache once the server said it had not changed`);
else warn(`asked again, not from a cache: ${caches(again)}`);

// 3. Ranges across nginx's 1 MB slices, at the end, past the end.
if (size > 2 * SLICE + 4096) {
  const across = await get(`bytes=${SLICE - 1000}-${SLICE + 999}`);
  const wider = await get(`bytes=${SLICE - 2048}-${SLICE + 2047}`);
  const same = across.response.status === 206 && wider.response.status === 206
    && Buffer.from(across.body).equals(Buffer.from(wider.body.subarray(1048, 1048 + 2000)));
  if (same) ok(`a range across the first 1 MB boundary: the same bytes as a wider one (${caches(across)})`);
  else fail(`a range across the 1 MB boundary: ${across.response.status}, ${across.body.byteLength} bytes, not those of a wider range`);
  // Up to four slices, each wholly in the file.
  const slices = Array.from({ length: Math.min(4, Math.floor((size - 4113) / SLICE) + 1) }, (_, k) => k);
  const many = await Promise.all(slices.map((k) => get(`bytes=${k * SLICE + 17}-${k * SLICE + 17 + 4095}`)));
  if (many.every((result) => result.response.status === 206 && result.body.byteLength === 4096)) ok(`${slices.length} ranges at once in ${slices.length} slices`);
  else fail(`${slices.length} ranges at once: ${many.map((result) => `${result.response.status}/${result.body.byteLength}`).join(", ")}`);
}
const tail = await get("bytes=-1024");
if (tail.response.status === 206 && tail.body.byteLength === Math.min(1024, size) && (tail.header("content-range") || "").startsWith(`bytes ${size - Math.min(1024, size)}-`)) {
  ok("the last 1024 bytes (bytes=-1024, where the ZIP's directory is)");
} else fail(`bytes=-1024: ${tail.response.status}, ${tail.body.byteLength} bytes, ${tail.header("content-range")}`);
const beyond = await get(`bytes=${size + 10}-${size + 20}`);
if (beyond.response.status === 416) ok("a range past the end: 416");
else warn(`a range past the end: ${beyond.response.status}, not 416`);

// 4. The container as the viewer opens it, its files checked.
let opened = 0;
const source = await urlSource(url, { headers, onRead: () => { opened += 1; } });
if (!source.rangeRequests) fail("the viewer's reader fell back to reading the whole file");
const one = await openOneContainer(source, { directory: "read" });
one.problems.forEach((problem) => (problem.level === "error" ? fail : warn)(`one.json: ${problem.message}`));
ok(`opened: ${one.manifest.parts.length} part(s), ${one.entries.size} file(s), "${one.manifest.title || "untitled"}"`);
const byRange = /((^|\/)(octree|hierarchy)\.bin|\.copc\.laz|\.onemesh|\.rad)$/i;
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const entries = [...one.entries.values()].filter((entry) => entry.name !== "one.json");
const chosen = [
  ...entries.filter((entry) => byRange.test(entry.name)).slice(0, partCount),
  ...entries.filter((entry) => !byRange.test(entry.name)).slice(0, partCount),
];
for (const entry of chosen) {
  const expected = one.manifest.files?.[entry.name]?.sha256;
  if (byRange.test(entry.name) && entry.method !== 0) fail(`${entry.name}: deflated, so it cannot be read by range`);
  if (entry.size <= maxBytes || !expected) {
    const bytes = await one.readFile(entry.name);
    if (!expected) warn(`${entry.name}: no SHA-256 in one.json (${bytes.byteLength} bytes read)`);
    else if (sha256(bytes) === expected) ok(`${entry.name}: ${bytes.byteLength} bytes, SHA-256 as one.json says`);
    else fail(`${entry.name}: SHA-256 is not what one.json says`);
  } else if (entry.method === 0) {
    // Too big to read whole: its start and end by range, against one read.
    const length = 65536;
    const [start, end, both] = await Promise.all([
      one.readRange(entry.name, 0, length),
      one.readRange(entry.name, entry.size - length, length),
      one.readRange(entry.name, entry.size - length - 1000, length + 1000),
    ]);
    const same = start.byteLength === length && Buffer.from(end).equals(Buffer.from(both.subarray(1000)));
    if (same) ok(`${entry.name}: ${entry.size} bytes, read by range at its start and end`);
    else fail(`${entry.name}: ranges at its end do not agree`);
  } else warn(`${entry.name}: ${entry.size} bytes, deflated, not read (over --max-bytes)`);
}

console.log(`\n${requests + opened} requests; ${problems.length} problem(s), ${warnings.length} warning(s).`);
process.exit(problems.length ? 1 : 0);
