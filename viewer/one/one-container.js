// The One (.one4d): one file for a model with its levels of detail, point
// clouds, splats, textures, timeline (4D), Level of Certainty and metadata.
// Draft format, version 0.1 - see docs/one-format.md.
//
// The container is a ZIP archive anyone can open, written so a viewer can
// read it part by part (HTTP Range requests) instead of whole:
// - the first entry is the manifest `one.json`, so the first bytes of the
//   file (PK\3\4 then "one.json" at byte 30) tell what it is;
// - entries are stored (method 0), not deflated, and their data starts on
//   a 64-byte boundary (padding in the local header's extra field, ID
//   0x4F4E), so a part can be handed to a decoder or the GPU as it lies;
// - the parts follow in the order they are needed: the preview, then the
//   levels of detail from the coarsest to the finest, the rest after.
//
// This module has no dependencies and runs in the browser and in Node
// (scripts/one-pack.mjs): reading from an ArrayBuffer, a Blob/File or a
// URL, writing to a Uint8Array.

export const ONE_FORMAT = "one";
export const ONE_VERSION = "0.1";
// The version a ZIP64 container (over 4 GB) is written as, and the newest
// this reader reads.
export const ZIP64_VERSION = "0.2";
export const ONE_READ_VERSION = "0.2";
export const ONE_MANIFEST = "one.json";
export const ONE_EXTENSIONS = ["one4d", "one"];
export const ONE_MEDIA_TYPE = "model/vnd.one4d+zip";
export const ONE_ALIGNMENT = 64;
// The views a container may carry (`views`: view -> image), named as the
// server's renders (scripts/render.py): around the up axis from the model's
// front, and from above. VIEWS in worker/one4d.py.
export const ONE_VIEWS = ["side0", "side45", "side90", "side135", "side180", "side225", "side270", "side315", "top"];
// Extra field ID of the alignment padding ("NO" little-endian: 0x4F4E).
const PADDING_EXTRA_ID = 0x4f4e;
// The part kinds this version defines; others are kept and skipped.
// tiles: a 3D Tiles tileset (its tileset.json, its tiles beside it).
export const ONE_PART_KINDS = ["mesh", "points", "splats", "tiles", "volume", "image", "audio", "data"];

const LOCAL_HEADER = 0x04034b50;
const CENTRAL_HEADER = 0x02014b50;
const END_OF_CENTRAL = 0x06054b50;
// ZIP64 (format 0.2, files over 4 GB): the end record and its locator, the
// extra field with the sizes and offsets that do not fit in 32 bits.
const ZIP64_END = 0x06064b50;
const ZIP64_LOCATOR = 0x07064b50;
const ZIP64_EXTRA_ID = 0x0001;
const ZIP64_END_SIZE = 56;
const ZIP64_LOCATOR_SIZE = 20;
const MAX32 = 0xffffffff;
const MAX16 = 0xffff;
const LOCAL_HEADER_SIZE = 30;
const CENTRAL_HEADER_SIZE = 46;
const END_SIZE = 22;
// The end record and a comment of at most 64 KiB.
const TAIL_SEARCH = END_SIZE + 0xffff;
// Read at once from the start of the file: the manifest is usually inside.
const HEAD_READ = 64 * 1024;

// Raw DEFLATE with the platform's own streams (browsers, Node 18+): the
// default when the caller passes no inflate/deflate function.
async function throughStream(bytes, Stream) {
  const stream = new Blob([bytes]).stream().pipeThrough(new Stream("deflate-raw"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
export const platformInflate = typeof DecompressionStream === "function"
  ? (bytes) => throughStream(bytes, DecompressionStream)
  : null;
export const platformDeflate = typeof CompressionStream === "function"
  ? (bytes) => throughStream(bytes, CompressionStream)
  : null;

const utf8 = new TextEncoder();
const utf8Decoder = new TextDecoder();

// ---------------------------------------------------------------------------
// Sources: { size, read(offset, length) -> Promise<Uint8Array>, name }

export function bufferSource(buffer, name = "") {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  return {
    name,
    size: bytes.byteLength,
    async read(offset, length) {
      return bytes.subarray(offset, offset + length);
    },
  };
}

export function blobSource(blob, name = blob?.name || "") {
  return {
    name,
    blob,
    size: blob.size,
    async read(offset, length) {
      return new Uint8Array(await blob.slice(offset, offset + length).arrayBuffer());
    },
  };
}

// A file on a server, read with Range requests. A server that answers a
// Range request with the whole file (200) is read whole, once.
// `onRead({ offset, length, started, ended, whole, stream })`, when given,
// hears of every request (performance.now() times): what a log shows.
// `stream: true`: the file read by one request instead (streamSource),
// when the server gives its length; Range requests otherwise.
const clock = () => (globalThis.performance ? performance.now() : Date.now());

export async function urlSource(url, { fetchImpl = globalThis.fetch, headers = {}, onRead = null, stream = false, streamAhead } = {}) {
  if (stream) {
    const streamed = await streamSource(url, { fetchImpl, headers, onRead, ahead: streamAhead });
    if (streamed) return streamed;
  }
  let whole = null;
  const fetchWhole = async () => {
    if (!whole) {
      const started = clock();
      const response = await fetchImpl(url, { headers });
      if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
      whole = new Uint8Array(await response.arrayBuffer());
      onRead?.({ offset: 0, length: whole.byteLength, started, ended: clock(), whole: true });
    }
    return whole;
  };

  // The size and whether ranges work: the first bytes, asked as a range.
  const firstStarted = clock();
  const first = await fetchImpl(url, { headers: { ...headers, Range: `bytes=0-${HEAD_READ - 1}` } });
  if (!first.ok) throw new Error(`${url}: HTTP ${first.status}`);
  let size;
  let head = null;
  if (first.status === 206) {
    const range = first.headers.get("content-range") || "";
    size = Number(range.split("/").pop());
    head = new Uint8Array(await first.arrayBuffer());
    onRead?.({ offset: 0, length: head.byteLength, started: firstStarted, ended: clock() });
    if (!Number.isFinite(size)) {
      whole = null;
      size = (await fetchWhole()).byteLength;
      head = null;
    }
  } else {
    whole = new Uint8Array(await first.arrayBuffer());
    size = whole.byteLength;
    onRead?.({ offset: 0, length: size, started: firstStarted, ended: clock(), whole: true });
  }

  return {
    name: String(url).split(/[?#]/)[0].split("/").pop(),
    url,
    size,
    rangeRequests: !whole,
    close() {},
    async read(offset, length) {
      if (whole) return whole.subarray(offset, offset + length);
      if (head && offset + length <= head.byteLength) return head.subarray(offset, offset + length);
      const started = clock();
      const response = await fetchImpl(url, {
        headers: { ...headers, Range: `bytes=${offset}-${offset + length - 1}` },
      });
      if (response.status === 206) {
        const bytes = new Uint8Array(await response.arrayBuffer());
        onRead?.({ offset, length: bytes.byteLength, started, ended: clock() });
        return bytes;
      }
      if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
      whole = new Uint8Array(await response.arrayBuffer());
      onRead?.({ offset: 0, length: whole.byteLength, started, ended: clock(), whole: true });
      return whole.subarray(offset, offset + length);
    },
  };
}

// A file on a server read as a stream, in order, as its bytes come: the
// parts lie in the order they are needed (containerOrder), so one.json and
// the coarsest level come in one request, with no round trip between
// them. `want(end)` tells how far it should go (the end of the coarsest
// levels, once one.json is read): there it stops - the finer levels do not
// take the line from what the page still needs to show the model - and
// the next read goes on from where it stopped (Range "bytes=<n>-"), the
// stream stopping again once no read waits; a read further on, past bytes
// nobody asked for, is a range of its own. Without want(), the stream
// runs to the end of the file.
// A read further on than `ahead` bytes past the stream (a part wanted out
// of order) is a Range request of its own. A server that does not take
// Range requests sends the file whole, in one stream. null when the
// stream cannot stand for the file (no length, or encoded on the way).
// `close()` stops the download (another model opened).
export async function streamSource(url, {
  fetchImpl = globalThis.fetch, headers = {}, onRead = null, ahead = 8 * 1024 * 1024,
} = {}) {
  let controller = null;
  const request = (from) => {
    controller = typeof AbortController === "function" ? new AbortController() : null;
    return fetchImpl(url, { headers: { ...headers, Range: `bytes=${from}-` }, ...(controller ? { signal: controller.signal } : {}) });
  };
  let started = clock();
  const first = await request(0);
  if (!first.ok) throw new Error(`${url}: HTTP ${first.status}`);
  const ranges = first.status === 206;
  const size = ranges
    ? Number((first.headers.get("content-range") || "").split("/").pop())
    : Number(first.headers.get("content-length"));
  const encoding = (first.headers.get("content-encoding") || "identity").toLowerCase();
  if (!first.body?.getReader || !(size > 0) || encoding !== "identity") {
    controller?.abort();
    return null;
  }
  const bytes = new Uint8Array(size);
  let received = 0;
  let failure = null;
  let closed = false;
  // The stream running now (its number: a stopped one's late bytes are
  // dropped), and the reads waiting for it: { end, resolve, reject }.
  let streaming = 0;
  let generation = 0;
  let waiting = [];
  // How far the stream goes when no read waits (want()).
  let limit = Infinity;
  let scattered = false;
  // The log hears of the stream as reads are served: the bytes since the
  // last report, and the time they took.
  let reported = 0;
  let reportedAt = started;
  const report = () => {
    if (received <= reported) return;
    const now = clock();
    onRead?.({ offset: reported, length: received - reported, started: reportedAt, ended: now, stream: true });
    reported = received;
    reportedAt = now;
  };
  const stop = () => {
    if (!streaming) return;
    report();
    streaming = 0;
    controller?.abort();
  };
  const settle = (error = null) => {
    const ready = waiting.filter((read) => error || read.end <= received);
    if (ready.length) {
      report();
      waiting = waiting.filter((read) => !ready.includes(read));
      ready.forEach((read) => (read.end <= received ? read.resolve() : read.reject(error)));
    }
    // Nothing more asked, as far as it was wanted: the stream stops.
    if (!waiting.length && streaming > 0 && ranges && received >= limit) stop();
  };
  async function pump(response) {
    generation += 1;
    const own = generation;
    streaming = own;
    const reader = response.body.getReader();
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (streaming !== own) break;
        if (done) break;
        if (received + value.byteLength > size) throw new Error(`${url}: more bytes than its length`);
        bytes.set(value, received);
        received += value.byteLength;
        settle();
      }
      if (streaming === own) {
        streaming = 0;
        if (received < size) throw new Error(`${url}: the stream ended at byte ${received} of ${size}`);
        report();
      }
    } catch (error) {
      if (streaming !== own && streaming !== 0) return;
      if (streaming === own) streaming = 0;
      // Stopped on purpose: the reads go on from here. Else a failure,
      // final without Range requests.
      if (closed || error?.name !== "AbortError") {
        if (!ranges) failure = error;
        settle(error);
      }
    }
  }
  pump(first);

  async function rangeRead(offset, length) {
    const begun = clock();
    const answer = await fetchImpl(url, { headers: { ...headers, Range: `bytes=${offset}-${offset + length - 1}` } });
    if (answer.status !== 206) throw new Error(`${url}: HTTP ${answer.status} to a Range request`);
    const part = new Uint8Array(await answer.arrayBuffer());
    onRead?.({ offset, length: part.byteLength, started: begun, ended: clock() });
    return part;
  }

  // The stream again, from where it stopped.
  async function resume() {
    streaming = -1;
    reportedAt = clock();
    const from = received;
    try {
      const response = await request(from);
      if (response.status !== 206 || !response.body?.getReader || closed) {
        controller?.abort();
        throw new Error(`${url}: HTTP ${response.status} to a Range request`);
      }
      pump(response);
    } catch (error) {
      streaming = 0;
      settle(error);
    }
  }

  return {
    name: String(url).split(/[?#]/)[0].split("/").pop(),
    url,
    size,
    rangeRequests: ranges,
    streamed: true,
    // The stream goes to byte `end`, then stops until a read asks more.
    want(end) {
      limit = end;
      settle();
    },
    close() {
      closed = true;
      failure ??= new Error(`${url}: closed`);
      stop();
      settle(failure);
    },
    // From here on the reads are scattered (tiles): each a range of its own,
    // the bytes between them not read.
    scatter() {
      if (!ranges) return;
      scattered = true;
      if (!waiting.length) stop();
    },
    async read(offset, length) {
      const end = offset + length;
      if (end <= received) return bytes.subarray(offset, end);
      if (closed) throw failure;
      if (scattered) return rangeRead(offset, length);
      // Further on than the stream: a range of its own (when the stream
      // stopped, a new request either way: the bytes between are not read).
      if (ranges && (offset > received + ahead || (!streaming && offset > received))) return rangeRead(offset, length);
      if (failure) throw failure;
      const arrived = new Promise((resolve, reject) => waiting.push({ end, resolve, reject }));
      if (!streaming) resume();
      try {
        await arrived;
      } catch (error) {
        if (ranges && !closed) return rangeRead(offset, length);
        throw error;
      }
      return bytes.subarray(offset, end);
    },
  };
}

// ---------------------------------------------------------------------------
// Reading

const view = (bytes) => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

// The later of two "major.minor" versions.
function newerVersion(a, b) {
  const parse = (text) => String(text || "0.0").split(".").map(Number);
  const [x, y] = [parse(a), parse(b)];
  return x[0] > y[0] || (x[0] === y[0] && x[1] >= y[1]) ? String(a) : String(b);
}

// True for bytes that start like a .one4d file (a ZIP whose first entry is
// one.json). 38 bytes are enough.
export function isOneContainer(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (b.byteLength < LOCAL_HEADER_SIZE + ONE_MANIFEST.length) return false;
  const v = view(b);
  if (v.getUint32(0, true) !== LOCAL_HEADER) return false;
  const nameLength = v.getUint16(26, true);
  if (nameLength !== ONE_MANIFEST.length) return false;
  return utf8Decoder.decode(b.subarray(LOCAL_HEADER_SIZE, LOCAL_HEADER_SIZE + nameLength)) === ONE_MANIFEST;
}

// The 64-bit values of a ZIP64 extra field (id 0x0001) among an entry's
// extra fields, or null.
function zip64Extra(extra) {
  const v = view(extra);
  for (let p = 0; p + 4 <= extra.byteLength;) {
    const id = v.getUint16(p, true);
    const length = v.getUint16(p + 2, true);
    if (id === ZIP64_EXTRA_ID) {
      const values = [];
      for (let q = p + 4; q + 8 <= Math.min(p + 4 + length, extra.byteLength); q += 8) values.push(Number(v.getBigUint64(q, true)));
      return values;
    }
    p += 4 + length;
  }
  return null;
}

async function readCentralDirectory(source) {
  const tailLength = Math.min(source.size, TAIL_SEARCH);
  const tail = await source.read(source.size - tailLength, tailLength);
  const v = view(tail);
  let end = -1;
  for (let i = tail.byteLength - END_SIZE; i >= 0; i -= 1) {
    if (v.getUint32(i, true) === END_OF_CENTRAL) {
      end = i;
      break;
    }
  }
  if (end < 0) throw new Error("Not a ZIP archive (no end of central directory)");
  let count = v.getUint16(end + 10, true);
  let cdSize = v.getUint32(end + 12, true);
  let cdOffset = v.getUint32(end + 16, true);
  const tailStart = source.size - tailLength;
  // ZIP64: the real values in the ZIP64 end record, which the locator just
  // before the end record points to.
  if (count === MAX16 || cdSize === MAX32 || cdOffset === MAX32) {
    const at = end - ZIP64_LOCATOR_SIZE;
    if (at < 0 || v.getUint32(at, true) !== ZIP64_LOCATOR) throw new Error("Damaged ZIP64 archive (no ZIP64 end locator)");
    const recordOffset = Number(v.getBigUint64(at + 8, true));
    const record = recordOffset >= tailStart
      ? tail.subarray(recordOffset - tailStart, recordOffset - tailStart + ZIP64_END_SIZE)
      : await source.read(recordOffset, ZIP64_END_SIZE);
    const rv = view(record);
    if (record.byteLength < ZIP64_END_SIZE || rv.getUint32(0, true) !== ZIP64_END) throw new Error("Damaged ZIP64 end record");
    count = Number(rv.getBigUint64(32, true));
    cdSize = Number(rv.getBigUint64(40, true));
    cdOffset = Number(rv.getBigUint64(48, true));
  }
  const cd = cdOffset >= tailStart
    ? tail.subarray(cdOffset - tailStart, cdOffset - tailStart + cdSize)
    : await source.read(cdOffset, cdSize);
  const cv = view(cd);
  const entries = new Map();
  let p = 0;
  for (let i = 0; i < count; i += 1) {
    if (cv.getUint32(p, true) !== CENTRAL_HEADER) throw new Error("Damaged ZIP central directory");
    const method = cv.getUint16(p + 10, true);
    const crc32 = cv.getUint32(p + 16, true);
    let compressedSize = cv.getUint32(p + 20, true);
    let size = cv.getUint32(p + 24, true);
    const nameLength = cv.getUint16(p + 28, true);
    const extraLength = cv.getUint16(p + 30, true);
    const commentLength = cv.getUint16(p + 32, true);
    let headerOffset = cv.getUint32(p + 42, true);
    const name = utf8Decoder.decode(cd.subarray(p + CENTRAL_HEADER_SIZE, p + CENTRAL_HEADER_SIZE + nameLength));
    // ZIP64: the fields set to 0xFFFFFFFF follow in its extra field, in
    // this order.
    if (size === MAX32 || compressedSize === MAX32 || headerOffset === MAX32) {
      const wide = zip64Extra(cd.subarray(p + CENTRAL_HEADER_SIZE + nameLength, p + CENTRAL_HEADER_SIZE + nameLength + extraLength));
      if (!wide) throw new Error(`Damaged ZIP64 entry ${name}`);
      let k = 0;
      if (size === MAX32) size = wide[k++];
      if (compressedSize === MAX32) compressedSize = wide[k++];
      if (headerOffset === MAX32) headerOffset = wide[k++];
      if ([size, compressedSize, headerOffset].some((value) => value === undefined)) throw new Error(`Damaged ZIP64 entry ${name}`);
    }
    if (!name.endsWith("/")) {
      entries.set(name, { name, method, crc32, compressedSize, size, headerOffset, nameLength, extraLength, dataOffset: null });
    }
    p += CENTRAL_HEADER_SIZE + nameLength + extraLength + commentLength;
  }
  return entries;
}

// A .one4d packed in an ordinary .zip (an upload, a download): its name and
// a source to open it with (openOneContainer), else null. A stored entry
// is read in place by range; a deflated one is inflated from its start, as
// far as is read - one.json comes first, so the manifest costs a few KB of
// it, not the whole file. Files an archiver adds (__MACOSX/, "._name") are
// passed over.
export async function findOneInZip(source) {
  const entries = await readCentralDirectory(source);
  const entry = [...entries.values()]
    .filter((item) => ONE_EXTENSIONS.includes(item.name.split(".").pop().toLowerCase()) && !/(^|\/)(__MACOSX\/|\.)/.test(item.name))
    .sort((a, b) => a.name.split("/").length - b.name.split("/").length || a.name.localeCompare(b.name))[0];
  if (!entry || (entry.method !== 0 && entry.method !== 8)) return null;
  const header = view(await source.read(entry.headerOffset, LOCAL_HEADER_SIZE));
  if (header.getUint32(0, true) !== LOCAL_HEADER) throw new Error(`Damaged ZIP entry ${entry.name}`);
  const start = entry.headerOffset + LOCAL_HEADER_SIZE + header.getUint16(26, true) + header.getUint16(28, true);
  const name = entry.name.split("/").pop();
  if (entry.method === 0) {
    return {
      name,
      path: entry.name,
      source: { name, size: entry.size, read: (offset, length) => source.read(start + offset, Math.max(0, Math.min(length, entry.size - offset))) },
    };
  }
  if (typeof DecompressionStream !== "function") return null;
  // Inflated as far as asked, kept: a reader asks for the start again.
  const compressed = source.blob
    ? source.blob.slice(start, start + entry.compressedSize).stream()
    : new Blob([await source.read(start, entry.compressedSize)]).stream();
  const reader = compressed.pipeThrough(new DecompressionStream("deflate-raw")).getReader();
  let inflated = new Uint8Array(0);
  let done = false;
  const read = async (offset, length) => {
    const end = Math.min(entry.size, offset + length);
    const chunks = [inflated];
    let have = inflated.byteLength;
    while (have < end && !done) {
      const next = await reader.read();
      if (next.done) done = true;
      else {
        chunks.push(next.value);
        have += next.value.byteLength;
      }
    }
    if (chunks.length > 1) {
      inflated = new Uint8Array(have);
      let at = 0;
      for (const chunk of chunks) {
        inflated.set(chunk, at);
        at += chunk.byteLength;
      }
    }
    return inflated.slice(offset, end);
  };
  return { name, path: entry.name, source: { name, size: entry.size, read } };
}

function normalizePath(path) {
  return String(path || "").replace(/\\/g, "/").replace(/^\.?\/+/, "");
}

// Slack read past a local header's name when its extra field length is
// not known yet: covers this format's alignment padding (at most 67 bytes).
const LOCAL_EXTRA_GUESS = 128;

// The entries as one.json gives them (files[path].offset/.length, written
// by writeOneContainer): no need to read the central directory at the end
// of the file. null when a file lacks its offset (another ZIP writer).
function entriesFromManifest(manifest, manifestEntry) {
  const files = manifest?.files;
  if (!files || typeof files !== "object") return null;
  const entries = new Map([[ONE_MANIFEST, manifestEntry]]);
  for (const [name, info] of Object.entries(files)) {
    if (!Number.isInteger(info?.offset) || !Number.isInteger(info?.size)) return null;
    const method = info.compression === "deflate" ? 8 : 0;
    const compressedSize = Number.isInteger(info.length) ? info.length : info.size;
    entries.set(name, { name, method, crc32: null, compressedSize, size: info.size, dataOffset: info.offset });
  }
  return entries;
}

// Opens a container. `inflate(bytes) -> Uint8Array | Promise` reads
// deflated entries (by default the platform's DecompressionStream).
// `directory`: "auto" reads the files' places from one.json when it has
// them (one read before the first part: what a viewer wants), else from
// the central directory; "read" always reads the central directory too
// (and checks one.json against it: what a checking tool wants).
export async function openOneContainer(source, { inflate = platformInflate, directory = "auto" } = {}) {
  // The first read: the local header of one.json and, usually, all of it.
  const head = await source.read(0, Math.min(source.size, HEAD_READ));
  if (!isOneContainer(head)) {
    throw new Error("Not a .one4d file: its first entry is not one.json");
  }
  const hv = view(head);
  const manifestEntry = {
    name: ONE_MANIFEST,
    method: hv.getUint16(8, true),
    crc32: hv.getUint32(14, true),
    compressedSize: hv.getUint32(18, true),
    size: hv.getUint32(22, true),
    headerOffset: 0,
    dataOffset: LOCAL_HEADER_SIZE + hv.getUint16(26, true) + hv.getUint16(28, true),
  };
  // Sizes after the data (flag bit 3): only the central directory knows them.
  const sizesKnown = (hv.getUint16(6, true) & 0x08) === 0;

  let entries = null;
  const decode = async (entry, data) => {
    if (entry.method === 0) return data;
    if (entry.method === 8 && inflate) return inflate(data);
    throw new Error(`${entry.name}: compression method ${entry.method} is not supported`);
  };

  async function readEntry(entry) {
    if (entry.dataOffset == null) {
      // Header and data in one read: the extra field length from the
      // central directory is usually the local one too.
      const guess = LOCAL_HEADER_SIZE + entry.nameLength + Math.max(entry.extraLength || 0, LOCAL_EXTRA_GUESS);
      const chunk = await source.read(entry.headerOffset, Math.min(guess + entry.compressedSize, source.size - entry.headerOffset));
      const v = view(chunk);
      if (v.getUint32(0, true) !== LOCAL_HEADER) throw new Error(`Damaged ZIP entry ${entry.name}`);
      const start = LOCAL_HEADER_SIZE + v.getUint16(26, true) + v.getUint16(28, true);
      entry.dataOffset = entry.headerOffset + start;
      if (start + entry.compressedSize <= chunk.byteLength) return decode(entry, chunk.subarray(start, start + entry.compressedSize));
    }
    return decode(entry, await source.read(entry.dataOffset, entry.compressedSize));
  }

  async function ensureDataOffset(entry) {
    if (entry.dataOffset == null) {
      const header = view(await source.read(entry.headerOffset, LOCAL_HEADER_SIZE));
      if (header.getUint32(0, true) !== LOCAL_HEADER) throw new Error(`Damaged ZIP entry ${entry.name}`);
      entry.dataOffset = entry.headerOffset + LOCAL_HEADER_SIZE + header.getUint16(26, true) + header.getUint16(28, true);
    }
    return entry.dataOffset;
  }

  async function readFile(path) {
    const entry = entries.get(normalizePath(path));
    if (!entry) throw new Error(`${path}: not in the container`);
    return readEntry(entry);
  }

  let manifestBytes;
  if (sizesKnown) {
    const end = manifestEntry.dataOffset + manifestEntry.compressedSize;
    manifestBytes = await decode(manifestEntry, end <= head.byteLength
      ? head.subarray(manifestEntry.dataOffset, end)
      : await source.read(manifestEntry.dataOffset, manifestEntry.compressedSize));
  } else {
    entries = await readCentralDirectory(source);
    manifestBytes = await readFile(ONE_MANIFEST);
  }
  const manifest = JSON.parse(utf8Decoder.decode(manifestBytes));

  const problems = [];
  if (!entries) {
    entries = directory === "auto" ? entriesFromManifest(manifest, manifestEntry) : null;
    if (!entries) {
      entries = await readCentralDirectory(source);
      // one.json's places checked against the central directory.
      for (const [name, info] of Object.entries(manifest.files || {})) {
        const entry = entries.get(name);
        if (!entry || !Number.isInteger(info?.offset)) continue;
        await ensureDataOffset(entry);
        if (entry.dataOffset !== info.offset || entry.compressedSize !== (info.length ?? info.size)) {
          problems.push({ level: "error", message: `files["${name}"]: offset/length in one.json do not match the archive` });
        }
      }
    }
  }
  problems.push(...validateOneManifest(manifest, entries));
  if (problems.some((problem) => problem.level === "error")) {
    throw new Error(`Invalid one.json:\n${problems.map((problem) => `- ${problem.message}`).join("\n")}`);
  }

  return {
    source,
    manifest,
    entries,
    problems,
    has: (path) => entries.has(normalizePath(path)),
    readFile,
    // `length` bytes of a file from `start`: straight from the archive
    // when the file is stored (a Range request reads only those), else from
    // the whole file. What a 3D Tiles or Potree reader asks of its octree.
    async readRange(path, start, length) {
      const entry = entries.get(normalizePath(path));
      if (!entry) throw new Error(`${path}: not in the container`);
      const end = Math.min(start + length, entry.size);
      if (entry.method === 0) {
        await ensureDataOffset(entry);
        return source.read(entry.dataOffset + start, Math.max(0, end - start));
      }
      return (await readEntry(entry)).subarray(start, end);
    },
    async readText(path) {
      return utf8Decoder.decode(await readFile(path));
    },
    async readJSON(path) {
      return JSON.parse(utf8Decoder.decode(await readFile(path)));
    },
    // Where a part lies in the file: what a Range request or a worker
    // reading the file itself needs.
    async locate(path) {
      const entry = entries.get(normalizePath(path));
      if (!entry) return null;
      return { offset: await ensureDataOffset(entry), length: entry.compressedSize, stored: entry.method === 0 };
    },
    // Checks the SHA-256 the manifest gives a file (files[path].sha256).
    async verify(path) {
      const expected = manifest.files?.[normalizePath(path)]?.sha256;
      if (!expected) return null;
      return (await sha256Hex(await readFile(path))) === expected;
    },
  };
}

// ---------------------------------------------------------------------------
// The manifest

// Problems with a manifest: [{ level: "error" | "warning", message }].
// `entries`, when given, are the container's files (a Map or a Set of
// names), checked against what the manifest refers to.
export function validateOneManifest(manifest, entries = null) {
  const problems = [];
  const error = (message) => problems.push({ level: "error", message });
  const warning = (message) => problems.push({ level: "warning", message });
  const exists = (path) => !entries || entries.has(normalizePath(path));

  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) {
    error("one.json is not a JSON object");
    return problems;
  }
  if (manifest.format !== ONE_FORMAT) error(`format must be "${ONE_FORMAT}"`);
  const [major, minor] = String(manifest.version || "").split(".").map(Number);
  const [ownMajor, ownMinor] = ONE_READ_VERSION.split(".").map(Number);
  if (!Number.isInteger(major)) error("version is missing (\"major.minor\")");
  else if (major > ownMajor) error(`version ${manifest.version} is newer than this reader (${ONE_READ_VERSION})`);
  else if (major === ownMajor && minor > ownMinor) warning(`version ${manifest.version} is newer than this reader (${ONE_READ_VERSION}); unknown fields are skipped`);

  if (manifest.preview != null && !exists(manifest.preview)) error(`preview ${manifest.preview} is not in the container`);
  if (manifest.scene != null && !exists(manifest.scene)) error(`scene ${manifest.scene} is not in the container`);
  if (manifest.views != null) {
    if (typeof manifest.views !== "object" || Array.isArray(manifest.views)) error("views must be an object (view: path)");
    else {
      Object.entries(manifest.views).forEach(([view, path]) => {
        if (typeof path !== "string" || !exists(path)) error(`views.${view}: ${path} is not in the container`);
        else if (!ONE_VIEWS.includes(view)) warning(`views.${view}: not a view this reader knows (${ONE_VIEWS.join(", ")}); skipped`);
      });
    }
  }

  const parts = manifest.parts;
  if (!Array.isArray(parts) || !parts.length) {
    error("parts must list at least one part");
    return problems;
  }
  const ids = new Set();
  parts.forEach((part, index) => {
    const label = part?.id ? `part "${part.id}"` : `parts[${index}]`;
    if (!part || typeof part !== "object") {
      error(`${label} is not an object`);
      return;
    }
    if (!part.id) error(`${label} has no id`);
    else if (ids.has(part.id)) error(`${label}: the id is used twice`);
    ids.add(part.id);
    if (!ONE_PART_KINDS.includes(part.kind)) warning(`${label}: kind "${part.kind}" is unknown, the part is skipped`);
    const lods = partLods(part);
    if (!lods.length) error(`${label} has neither path nor lods`);
    if (part.certaintyMask != null && (typeof part.certaintyMask !== "string" || !exists(part.certaintyMask))) error(`${label}: certaintyMask ${part.certaintyMask} is not in the container`);
    if (part.deformation != null) {
      const deformation = part.deformation;
      const triple = (value) => Array.isArray(value) && value.length === 3 && value.every(Number.isFinite);
      if (typeof deformation !== "object" || typeof deformation.path !== "string" || !exists(deformation.path)) error(`${label}: deformation.path ${deformation?.path} is not in the container`);
      else if (!Array.isArray(deformation.years) || !deformation.years.length || !deformation.years.every(Number.isFinite)
        || deformation.years.some((year, i) => i && year <= deformation.years[i - 1])) error(`${label}: deformation.years must be increasing numbers`);
      else if (!Number.isInteger(deformation.vertices) || deformation.vertices < 1) error(`${label}: deformation.vertices must be a positive whole number`);
      else if (!triple(deformation.min) || !triple(deformation.max)) error(`${label}: deformation.min and max must be [x, y, z]`);
    }
    lods.forEach((lod, index) => {
      if (!lod.path) error(`${label}: a level of detail has no path`);
      else if (!exists(lod.path)) error(`${label}: ${lod.path} is not in the container`);
      // A level that refines another (a .oneref) names a level before it.
      if (lod.refines !== undefined && !(Number.isInteger(lod.refines) && lod.refines >= 0 && lod.refines < index)) {
        error(`${label}: level ${index} refines ${JSON.stringify(lod.refines)}, not a level before it`);
      } else if (lod.refines === undefined && /\.oneref$/i.test(lod.path || "")) {
        error(`${label}: ${lod.path} is a refinement but names no level it refines (refines)`);
      }
    });
  });
  const timeline = manifest.timeline;
  if (timeline?.stages && Array.isArray(timeline.stages)) {
    timeline.stages.forEach((stage, index) => {
      toList(stage.parts).forEach((id) => {
        if (!ids.has(id)) error(`timeline.stages[${index}] names part "${id}", which is not in parts`);
      });
    });
  }
  const variants = manifest.variants;
  if (variants != null) {
    const items = variants && typeof variants === "object" && Array.isArray(variants.items) ? variants.items : null;
    if (!items) error("variants must be an object with items");
    else {
      if (items.length < 2) warning("variants: fewer than two items, none is offered");
      const variantIds = new Set();
      items.forEach((item, index) => {
        const id = item?.id;
        if (typeof id !== "string" || !id) error(`variants.items[${index}] has no id`);
        else if (variantIds.has(id)) error(`variants.items[${index}]: the id "${id}" is used twice`);
        variantIds.add(id);
        toList(item?.parts).forEach((partId) => {
          if (!ids.has(partId)) error(`variants.items[${index}] names part "${partId}", which is not in parts`);
        });
        if (item?.group != null && (typeof item.group !== "string" || !item.group)) error(`variants.items[${index}].group must be a group's id`);
      });
      if (variants.groups != null && !Array.isArray(variants.groups)) error("variants.groups must be an array");
      // An id, or one per group.
      toList(variants.active).forEach((id) => {
        if (!variantIds.has(id)) warning(`variants.active "${id}" is not one of the items; the first is shown`);
      });
    }
  }
  return problems;
}

const toList = (value) => (value == null ? [] : Array.isArray(value) ? value : [value]);

// The levels of detail of a part, coarsest first: `lods`, or one level of
// its `path`.
export function partLods(part) {
  if (Array.isArray(part?.lods) && part.lods.length) {
    return part.lods.map((lod) => (typeof lod === "string" ? { path: lod } : lod));
  }
  return part?.path ? [{ path: part.path }] : [];
}

// The part shown when nothing chooses another: role "primary", else the
// first part of a known kind.
export function primaryPart(manifest) {
  const known = (manifest.parts || []).filter((part) => ONE_PART_KINDS.includes(part.kind));
  return known.find((part) => part.role === "primary") || known[0] || null;
}

// The AIM3DViewer.timeline for the parts' timeline: stages naming parts
// get those parts' glTF node names (the root node of each part's model is
// named one-<part id>, see the viewer's .one4d loader).
export function timelineForViewer(manifest) {
  let timeline = manifest?.timeline;
  // No timeline, parts whose shape changes over time (`deformation`): a
  // stage at each of their years, the parts in every one.
  if (!timeline || typeof timeline !== "object") {
    const deformed = (manifest?.parts || []).filter((part) => Array.isArray(part?.deformation?.years) && part.deformation.years.length > 1 && part.hidden !== true);
    if (!deformed.length) return null;
    const years = [...new Set(deformed.flatMap((part) => part.deformation.years))].sort((a, b) => a - b);
    timeline = { stages: years.map((year) => ({ year, parts: deformed.map((part) => part.id) })) };
  }
  const stages = toList(timeline.stages).map((stage) => {
    const { parts, ...rest } = stage;
    const nodes = [...toList(rest.nodes), ...toList(parts).map((id) => `one-${id}`)];
    return nodes.length ? { ...rest, nodes } : rest;
  });
  return { ...timeline, ...(stages.length ? { stages } : {}) };
}

// The container's reconstruction variants (`variants`) as the viewer's
// (AIM3DViewer.variants, editor/compare.js): an item's `parts` become the
// node names of those parts (one-<id>), as in a timeline stage.
export function variantsForViewer(manifest) {
  const variants = manifest?.variants;
  if (!variants || typeof variants !== "object" || !Array.isArray(variants.items)) return null;
  const items = variants.items.filter((item) => item && typeof item === "object").map((item) => {
    const { parts, ...rest } = item;
    const nodes = [...toList(rest.nodes), ...toList(parts).map((id) => `one-${id}`)];
    return nodes.length ? { ...rest, nodes } : rest;
  });
  return { ...variants, items };
}

// The parts of the variants (`variants.items[].parts`): read only once their
// variant is shown (or compared). The first shown: those of `active` (an
// id, or one per group), else of each group's first item.
export function variantParts(manifest) {
  const items = Array.isArray(manifest?.variants?.items) ? manifest.variants.items.filter((item) => item && typeof item === "object") : [];
  const all = new Set(items.flatMap((item) => toList(item.parts)));
  // One shown in each group (`group`; none: a group of its own).
  const wanted = toList(manifest?.variants?.active);
  const first = new Set();
  const groups = [...new Set(items.map((item) => item.group ?? ""))];
  groups.forEach((group) => {
    const inGroup = items.filter((item) => (item.group ?? "") === group);
    const active = inGroup.find((item) => wanted.includes(item.id)) || inGroup[0];
    toList(active?.parts).forEach((part) => first.add(part));
  });
  return { all, first };
}

// ---------------------------------------------------------------------------
// Writing

let crcTable = null;
export function crc32(bytes) {
  if (!crcTable) {
    crcTable = new Uint32Array(256);
    for (let n = 0; n < 256; n += 1) {
      let c = n;
      for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      crcTable[n] = c >>> 0;
    }
  }
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) crc = crcTable[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

// Web Crypto hashes less than 2 GB at once: a larger file (in Node, a
// part of a ZIP64 container) is hashed piece by piece by node:crypto.
const SUBTLE_DIGEST_MAX = 1024 * 1024 * 1024;

export async function sha256Hex(bytes) {
  const nodeCrypto = bytes.byteLength > SUBTLE_DIGEST_MAX ? globalThis.process?.getBuiltinModule?.("node:crypto") : null;
  if (nodeCrypto) {
    const hash = nodeCrypto.createHash("sha256");
    for (let at = 0; at < bytes.byteLength; at += SUBTLE_DIGEST_MAX) hash.update(bytes.subarray(at, at + SUBTLE_DIGEST_MAX));
    return hash.digest("hex");
  }
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function dosDateTime(date) {
  const year = Math.max(1980, date.getUTCFullYear());
  return {
    time: (date.getUTCHours() << 11) | (date.getUTCMinutes() << 5) | Math.floor(date.getUTCSeconds() / 2),
    date: ((year - 1980) << 9) | ((date.getUTCMonth() + 1) << 5) | date.getUTCDate(),
  };
}

// The order parts are written in: manifest, preview, scene, then each
// part's levels coarsest first (primary part first), the parts loaded
// later after them, then everything else.
// `filesOf(path)`: the files a level needs with it (the buffers and
// textures of a .gltf), written right after it.
export function containerOrder(manifest, paths, filesOf = () => []) {
  const order = [];
  const add = (path) => {
    const clean = normalizePath(path);
    if (clean && paths.includes(clean) && !order.includes(clean)) {
      order.push(clean);
      filesOf(clean).forEach(add);
    }
  };
  add(manifest.preview);
  add(manifest.scene);
  const primary = primaryPart(manifest);
  const parts = [primary, ...(manifest.parts || []).filter((part) => part !== primary)].filter(Boolean);
  // Every part's coarsest level before any finer one: something of each
  // part can be shown early. Parts loaded later (`load: "later"`, a
  // building's inside) after all the others' levels.
  const layer = (group) => {
    const levels = group.map(partLods);
    const depth = Math.max(0, ...levels.map((lods) => lods.length));
    for (let level = 0; level < depth; level += 1) levels.forEach((lods) => lods[level] && add(lods[level].path));
  };
  layer(parts.filter((part) => part.load !== "later"));
  layer(parts.filter((part) => part.load === "later"));
  [...paths].sort().forEach(add);
  return order;
}

// Formats compressed already: not tried. Others (a GLB without Meshopt or
// Draco, JSON, LAS...) are deflated when it pays (DEFLATE_GAIN).
const COMPRESSED = /\.(laz|spz|sog|rad|png|jpe?g|webp|avif|gif|mp3|ogg|oga|opus|m4a|aac|weba|flac|zip|gz|br|zst)$/i;
// Read by range, a node at a time (Potree 2's octree and hierarchy, COPC,
// meshlets, a paged .rad of splats): kept stored, so a range of the file
// is a range of the archive.
const READ_BY_RANGE = /((^|\/)(octree|hierarchy)\.bin|\.copc\.laz|\.onemesh|\.rad)$/i;
// Deflated only when it saves at least this share.
const DEFLATE_GAIN = 0.1;

// A local header's ZIP64 extra field: the sizes, when one does not fit in
// 32 bits (header 4 + two 8-byte sizes).
const ZIP64_LOCAL_EXTRA = 20;
const needsLocalZip64 = (size, compressedSize) => size >= MAX32 || compressedSize >= MAX32;

function layoutOffsets(names, lengths, manifestLength, sizes = lengths) {
  // Where each entry's data starts, one.json first (see the loop below).
  const offsets = [];
  let offset = 0;
  names.forEach((name, index) => {
    const nameLength = utf8.encode(name).length;
    const wide = index > 0 && needsLocalZip64(sizes[index], lengths[index]) ? ZIP64_LOCAL_EXTRA : 0;
    const base = offset + LOCAL_HEADER_SIZE + nameLength + wide + 4;
    const pad = (ONE_ALIGNMENT - (base % ONE_ALIGNMENT)) % ONE_ALIGNMENT;
    const dataOffset = base + pad;
    offsets.push(dataOffset);
    offset = dataOffset + (index === 0 ? manifestLength : lengths[index]);
  });
  return offsets;
}

// Writes a container. `files`: { path: Uint8Array }, everything but
// one.json; `manifest`: one.json without `files`, which is filled in here:
// each file's size, SHA-256, media type, and where its data lies (offset,
// length, compression), so a reader needs no other read than one.json's to
// reach any part. `deflate(bytes) -> Uint8Array | Promise` (raw DEFLATE:
// platformDeflate, Node's zlib.deflateRawSync), when given, compresses the
// files whose format is not compressed already, when that saves at least
// 10%. Returns { bytes, manifest, problems }.
//
// Over 4 GB, or with 65535 files or more, the archive is ZIP64 and one.json
// says version 0.2 (`zip64: true` asks for it whatever the size: a test).
// A reader that finds its files by one.json's offsets reads it all the
// same; one that reads the central directory needs ZIP64.
export async function writeOneContainer(manifest, files, options = {}) {
  const { chunks, size, manifest: written, problems, zip64 } = await writeOneContainerChunks(manifest, files, options);
  const bytes = new Uint8Array(size);
  let at = 0;
  chunks.forEach((chunk) => {
    bytes.set(chunk, at);
    at += chunk.byteLength;
  });
  return { bytes, manifest: written, problems, zip64 };
}

// The same, as the pieces of the file in order ({ chunks, size, manifest,
// problems, zip64 }): what a writer of a file over what one buffer holds
// streams to disk (scripts/one-pack.mjs).
// `sign`: { privateKey (an EC P-256 JWK), signer, date } signs the
// manifest (one-signature.js); a signature the manifest came with is
// dropped - it would no longer hold for what is written.
export async function writeOneContainerChunks(manifest, files, { date = new Date(), mediaTypes = {}, deflate = null, zip64: forceZip64 = false, sign = null } = {}) {
  const { signature: _oldSignature, ...unsigned } = manifest || {};
  manifest = unsigned;
  const paths = Object.keys(files).map(normalizePath);
  const byPath = Object.fromEntries(Object.entries(files).map(([path, data]) => [normalizePath(path), data]));
  const order = containerOrder(manifest, paths, (path) => gltfDependencies(path, byPath[path]));
  const fileInfo = {};
  const stored = {};
  for (const path of order) {
    const data = byPath[path];
    let body = data;
    if (deflate && !COMPRESSED.test(path) && !READ_BY_RANGE.test(path) && data.byteLength > 256) {
      const packed = await deflate(data);
      if (packed.byteLength <= data.byteLength * (1 - DEFLATE_GAIN)) body = packed;
    }
    stored[path] = body;
    const mediaType = mediaTypes[path] || guessMediaType(path);
    fileInfo[path] = {
      size: data.byteLength,
      sha256: await sha256Hex(data),
      ...(mediaType ? { mediaType } : {}),
      offset: 0,
      ...(body !== data ? { length: body.byteLength, compression: "deflate" } : {}),
    };
  }
  // A .gltf level's bytes with the files it names (`bytes`): what a reader
  // weighs a level by before it has read the level's JSON.
  const storedBytes = (path) => fileInfo[path]?.length ?? fileInfo[path]?.size ?? 0;
  const parts = (manifest.parts || []).map((part) => {
    if (!partLods(part).some((lod) => /\.gltf$/i.test(lod.path || ""))) return part;
    const lods = partLods(part).map((lod) => {
      if (!/\.gltf$/i.test(lod.path || "")) return lod;
      const clean = normalizePath(lod.path);
      const files = [clean, ...gltfDependencies(clean, byPath[clean])];
      return { ...lod, bytes: [...new Set(files)].reduce((sum, path) => sum + storedBytes(path), 0) };
    });
    const { path, ...rest } = part;
    return { ...rest, lods };
  });
  // ZIP64 when the file would pass 4 GB (headers counted at their largest)
  // or hold 65535 entries or more.
  const entryCount = order.length + 1;
  const estimate = [ONE_MANIFEST, ...order].reduce((sum, path) => sum + LOCAL_HEADER_SIZE + ZIP64_LOCAL_EXTRA + 4 + ONE_ALIGNMENT
    + CENTRAL_HEADER_SIZE + 28 + 2 * utf8.encode(path).length + (stored[path]?.byteLength || 0), 1024 * 1024);
  const zip64 = Boolean(forceZip64) || entryCount >= MAX16 || estimate >= MAX32;
  const finalManifest = {
    ...manifest,
    ...(zip64 ? { version: newerVersion(manifest.version, ZIP64_VERSION) } : {}),
    ...(manifest.parts ? { parts } : {}),
    files: fileInfo,
  };
  const problems = validateOneManifest(finalManifest, new Set(paths));
  const errors = problems.filter((problem) => problem.level === "error");
  if (errors.length) throw new Error(`Invalid manifest:\n${errors.map((problem) => `- ${problem.message}`).join("\n")}`);
  // Before the layout: the signature does not cover where files lie.
  if (sign) {
    const { signManifest } = await import("./one-signature.js");
    finalManifest.signature = await signManifest(finalManifest, sign.privateKey, { signer: sign.signer, date: sign.date || date });
  }

  // The offsets are in one.json, whose length moves them: laid out again
  // until one.json keeps its length (padded with spaces if it got shorter).
  const names = [ONE_MANIFEST, ...order];
  const lengths = [0, ...order.map((path) => stored[path].byteLength)];
  const sizes = [0, ...order.map((path) => byPath[path].byteLength)];
  let manifestBytes = null;
  let length = 0;
  for (let pass = 0; pass < 16; pass += 1) {
    const offsets = layoutOffsets(names, lengths, length, sizes);
    order.forEach((path, index) => {
      fileInfo[path].offset = offsets[index + 1];
    });
    manifestBytes = utf8.encode(JSON.stringify(finalManifest, null, 2));
    if (manifestBytes.byteLength === length) break;
    if (manifestBytes.byteLength < length) {
      const padded = new Uint8Array(length).fill(0x20);
      padded.set(manifestBytes);
      manifestBytes = padded;
      break;
    }
    length = manifestBytes.byteLength;
  }

  const entries = [
    [ONE_MANIFEST, manifestBytes, manifestBytes],
    ...order.map((path) => [path, byPath[path], stored[path]]),
  ];
  const { time, date: dosDate } = dosDateTime(date);
  const needed = zip64 ? 45 : 20;
  const chunks = [];
  const central = [];
  let offset = 0;
  const u64 = (target, at, value) => view(target).setBigUint64(at, BigInt(value), true);
  for (const [name, data, body] of entries) {
    const nameBytes = utf8.encode(name);
    const crc = crc32(data);
    const method = body === data ? 0 : 8;
    // A size over 32 bits: in the local header's ZIP64 extra field.
    const wide = name !== ONE_MANIFEST && needsLocalZip64(data.byteLength, body.byteLength);
    const zipExtra = new Uint8Array(wide ? ZIP64_LOCAL_EXTRA : 0);
    if (wide) {
      view(zipExtra).setUint16(0, ZIP64_EXTRA_ID, true);
      view(zipExtra).setUint16(2, 16, true);
      u64(zipExtra, 4, data.byteLength);
      u64(zipExtra, 12, body.byteLength);
    }
    // Padding so the data starts on ONE_ALIGNMENT (an extra field of at
    // least its 4-byte header).
    const base = offset + LOCAL_HEADER_SIZE + nameBytes.length + zipExtra.length + 4;
    const pad = (ONE_ALIGNMENT - (base % ONE_ALIGNMENT)) % ONE_ALIGNMENT;
    const extra = new Uint8Array(zipExtra.length + 4 + pad);
    extra.set(zipExtra);
    view(extra).setUint16(zipExtra.length, PADDING_EXTRA_ID, true);
    view(extra).setUint16(zipExtra.length + 2, pad, true);
    const header = new Uint8Array(LOCAL_HEADER_SIZE);
    const h = view(header);
    h.setUint32(0, LOCAL_HEADER, true);
    h.setUint16(4, wide ? 45 : 20, true); // version needed
    h.setUint16(6, 0x0800, true); // UTF-8 names
    h.setUint16(8, method, true);
    h.setUint16(10, time, true);
    h.setUint16(12, dosDate, true);
    h.setUint32(14, crc, true);
    h.setUint32(18, wide ? MAX32 : body.byteLength, true);
    h.setUint32(22, wide ? MAX32 : data.byteLength, true);
    h.setUint16(26, nameBytes.length, true);
    h.setUint16(28, extra.length, true);
    chunks.push(header, nameBytes, extra, body);
    central.push({ nameBytes, crc, method, compressedSize: body.byteLength, size: data.byteLength, offset });
    if (name !== ONE_MANIFEST && fileInfo[name].offset !== base + pad) throw new Error(`Layout error at ${name}`);
    offset += header.length + nameBytes.length + extra.length + body.byteLength;
    if (!zip64 && offset > MAX32) throw new Error("Layout error: over 4 GB without ZIP64");
  }
  const cdOffset = offset;
  for (const entry of central) {
    // ZIP64: the sizes and the offset in the extra field, the fields 0xFFFFFFFF.
    const values = zip64 ? [entry.size, entry.compressedSize, entry.offset] : [];
    const extra = new Uint8Array(values.length ? 4 + 8 * values.length : 0);
    if (values.length) {
      view(extra).setUint16(0, ZIP64_EXTRA_ID, true);
      view(extra).setUint16(2, 8 * values.length, true);
      values.forEach((value, index) => u64(extra, 4 + 8 * index, value));
    }
    const record = new Uint8Array(CENTRAL_HEADER_SIZE);
    const r = view(record);
    r.setUint32(0, CENTRAL_HEADER, true);
    r.setUint16(4, needed, true); // made by
    r.setUint16(6, needed, true); // needed
    r.setUint16(8, 0x0800, true);
    r.setUint16(10, entry.method, true);
    r.setUint16(12, time, true);
    r.setUint16(14, dosDate, true);
    r.setUint32(16, entry.crc, true);
    r.setUint32(20, zip64 ? MAX32 : entry.compressedSize, true);
    r.setUint32(24, zip64 ? MAX32 : entry.size, true);
    r.setUint16(28, entry.nameBytes.length, true);
    r.setUint16(30, extra.length, true);
    r.setUint32(42, zip64 ? MAX32 : entry.offset, true);
    chunks.push(record, entry.nameBytes, extra);
    offset += record.length + entry.nameBytes.length + extra.length;
  }
  const cdSize = offset - cdOffset;
  if (zip64) {
    const record = new Uint8Array(ZIP64_END_SIZE);
    const r = view(record);
    r.setUint32(0, ZIP64_END, true);
    u64(record, 4, ZIP64_END_SIZE - 12); // the size of the rest of the record
    r.setUint16(12, 45, true); // made by
    r.setUint16(14, 45, true); // needed
    u64(record, 24, central.length); // entries on this disk
    u64(record, 32, central.length);
    u64(record, 40, cdSize);
    u64(record, 48, cdOffset);
    const locator = new Uint8Array(ZIP64_LOCATOR_SIZE);
    view(locator).setUint32(0, ZIP64_LOCATOR, true);
    u64(locator, 8, offset);
    view(locator).setUint32(16, 1, true); // disks
    chunks.push(record, locator);
    offset += ZIP64_END_SIZE + ZIP64_LOCATOR_SIZE;
  }
  const end = new Uint8Array(END_SIZE);
  const e = view(end);
  e.setUint32(0, END_OF_CENTRAL, true);
  e.setUint16(8, zip64 ? MAX16 : central.length, true);
  e.setUint16(10, zip64 ? MAX16 : central.length, true);
  e.setUint32(12, zip64 ? MAX32 : cdSize, true);
  e.setUint32(16, zip64 ? MAX32 : cdOffset, true);
  chunks.push(end);
  offset += END_SIZE;
  return { chunks, size: offset, manifest: finalManifest, problems, zip64 };
}

// The files a .gltf names (buffers, images), as container paths.
export function gltfDependencies(path, bytes) {
  if (!/\.gltf$/i.test(path) || !bytes) return [];
  let json;
  try {
    json = JSON.parse(utf8Decoder.decode(bytes));
  } catch {
    return [];
  }
  const base = path.includes("/") ? path.slice(0, path.lastIndexOf("/") + 1) : "";
  return [...(json.buffers || []), ...(json.images || [])]
    .map((item) => item.uri)
    .filter((uri) => uri && !/^(data|blob|https?):/i.test(uri))
    .map((uri) => {
      const out = [];
      (base + decodeURIComponent(uri)).split("/").forEach((part) => {
        if (part === "..") out.pop();
        else if (part && part !== ".") out.push(part);
      });
      return out.join("/");
    });
}

const MEDIA_TYPES = {
  glb: "model/gltf-binary",
  bin: "application/octet-stream",
  oneref: "application/octet-stream",
  onemesh: "application/octet-stream",
  gltf: "model/gltf+json",
  las: "application/vnd.las",
  laz: "application/vnd.laszip",
  spz: "application/octet-stream",
  ply: "application/octet-stream",
  ktx2: "image/ktx2",
  png: "image/png",
  gif: "image/gif",
  tif: "image/tiff",
  tiff: "image/tiff",
  nrrd: "application/octet-stream",
  nii: "application/octet-stream",
  dcm: "application/dicom",
  zattrs: "application/json",
  zgroup: "application/json",
  zarray: "application/json",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  avif: "image/avif",
  json: "application/json",
  jsonld: "application/ld+json",
  wav: "audio/wav",
  mp3: "audio/mpeg",
  ogg: "audio/ogg",
  flac: "audio/flac",
  opus: "audio/ogg",
  m4a: "audio/mp4",
  aac: "audio/aac",
  txt: "text/plain",
  md: "text/markdown",
};

export function guessMediaType(path) {
  return MEDIA_TYPES[String(path).split(".").pop().toLowerCase()] || null;
}
