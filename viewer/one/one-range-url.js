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
export function parseRange(header, size) {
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
export function rangeUrl(read, size, { name = "file", type = "application/octet-stream" } = {}) {
  install();
  counter += 1;
  const url = new URL(`${PREFIX}${Date.now().toString(36)}-${counter}/${encodeURIComponent(name)}`, base()).href;
  handlers.set(url, { read: remembering(read), size, type });
  return { url, release: () => handlers.delete(url) };
}

// A file of a container (openOneContainer) as such a URL, or null when it
// is not stored (deflated: no range of it is a range of the archive).
export async function containerRangeUrl(one, path) {
  const where = await one.locate(path);
  if (!where?.stored) return null;
  return rangeUrl((start, length) => one.readRange(path, start, length), where.length, { name: path.split("/").pop() });
}
