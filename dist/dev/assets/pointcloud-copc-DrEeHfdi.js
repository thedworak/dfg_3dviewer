// COPC (Cloud-Optimized Point Cloud, copc.io): a LAZ 1.4 file whose points
// are kept in an octree, one LAZ chunk per node, with the octree's index
// (the hierarchy) inside the file. Only the nodes needed are read, each by
// a byte range: the coarsest first, then finer ones, down to a point
// budget - a cloud of a billion points shows its outline after a few
// requests. No three.js and no DOM here: this runs in the point cloud
// worker (pointcloud-las-worker.js) and in Node (the tests).
//
//   readCopc(read, { maxPoints, createLazPerf, onNodes })
//     read(offset, length) -> Promise<Uint8Array>: bytes of the file
//     createLazPerf(): laz-perf's module (its ChunkDecoder: laz-perf 0.0.6+)
//     yields { header, info, nodes, points } level by level, points being
//     { x, y, z, intensity, classification, r, g, b } arrays (doubles for xyz)
//
//   openCopc(read) -> { header, info, nodes }: the header and the whole
//     hierarchy (every node with points: key, offset, byteSize, pointCount),
//     its pages read a level of pages at a time - what the streamed cloud
//     (pointcloud-copc-stream.js) chooses nodes from by the camera;
//   decodeCopcNode(lazPerf, header, chunk, pointCount): one node's points.

const LAS_HEADER_14 = 375;
const VLR_HEADER = 54;
const COPC_INFO = 160;
const ENTRY = 32;

// The COPC info VLR right after the LAS 1.4 header (the spec puts it first).
function readCopcInfo(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.byteLength < LAS_HEADER_14 + VLR_HEADER + COPC_INFO) return null;
  const user = String.fromCharCode(...bytes.subarray(LAS_HEADER_14 + 2, LAS_HEADER_14 + 6));
  const record = view.getUint16(LAS_HEADER_14 + 18, true);
  if (user !== "copc" || record !== 1) return null;
  const at = LAS_HEADER_14 + VLR_HEADER;
  const f64 = (offset) => view.getFloat64(at + offset, true);
  return {
    center: [f64(0), f64(8), f64(16)],
    halfsize: f64(24),
    spacing: f64(32),
    rootHierarchyOffset: Number(view.getBigUint64(at + 40, true)),
    rootHierarchySize: Number(view.getBigUint64(at + 48, true)),
  };
}

// A hierarchy page: entries of 32 bytes - key (depth, x, y, z), offset,
// byte size, point count (-1: the offset is a child page; 0: no points).
function readHierarchyPage(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const entries = [];
  for (let at = 0; at + ENTRY <= bytes.byteLength; at += ENTRY) {
    entries.push({
      key: [view.getInt32(at, true), view.getInt32(at + 4, true), view.getInt32(at + 8, true), view.getInt32(at + 12, true)],
      offset: Number(view.getBigUint64(at + 16, true)),
      byteSize: view.getInt32(at + 24, true),
      pointCount: view.getInt32(at + 28, true),
    });
  }
  return entries;
}

// The LAS header fields COPC needs (LAS 1.4).
function readHeader(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (String.fromCharCode(...bytes.subarray(0, 4)) !== "LASF") throw new Error("Not a LAS/LAZ file (missing LASF signature)");
  const f64 = (offset) => view.getFloat64(offset, true);
  const min = [f64(187), f64(203), f64(219)];
  const max = [f64(179), f64(195), f64(211)];
  return {
    version: `${view.getUint8(24)}.${view.getUint8(25)}`,
    pointFormat: view.getUint8(104) & 0x3f,
    recordLength: view.getUint16(105, true),
    pointCount: Number(view.getBigUint64(247, true)) || view.getUint32(107, true),
    scale: [f64(131), f64(139), f64(147)],
    offset: [f64(155), f64(163), f64(171)],
    bounds: { min, max },
  };
}

// Byte offset of red/green/blue inside a record, per point format (6-10).
const COLOR_OFFSET = { 7: 30, 8: 30, 10: 30 };

// Reads the nodes, coarsest first, level by level, until `maxPoints`: the
// last level taken may be taken in part (its nodes in file order). Yields
// one result per level, so the caller can show it before the next.
async function* readCopc(read, { maxPoints = 3_000_000, createLazPerf, onRead = null } = {}) {
  const head = await read(0, LAS_HEADER_14 + VLR_HEADER + COPC_INFO);
  const header = readHeader(head);
  const info = readCopcInfo(head);
  if (!info) throw new Error("Not a COPC file (no COPC info VLR first)");
  if (![6, 7, 8].includes(header.pointFormat)) throw new Error(`COPC point format ${header.pointFormat} is not supported`);
  onRead?.({ what: "header", bytes: head.byteLength });

  // The hierarchy, its pages read as the levels need them.
  const nodes = new Map(); // "d-x-y-z" -> entry with points
  const pages = []; // pointers to pages not read yet
  const readPage = async (offset, size) => {
    const bytes = await read(offset, size);
    onRead?.({ what: "hierarchy", bytes: size });
    for (const entry of readHierarchyPage(bytes)) {
      if (entry.pointCount === -1) pages.push(entry);
      else if (entry.pointCount > 0) nodes.set(entry.key.join("-"), entry);
    }
  };
  await readPage(info.rootHierarchyOffset, info.rootHierarchySize);

  const lazPerf = await createLazPerf();
  let taken = 0;
  for (let depth = 0; taken < maxPoints; depth += 1) {
    // Every page that can hold nodes of this depth.
    while (pages.some((page) => page.key[0] <= depth)) {
      const due = pages.filter((page) => page.key[0] <= depth);
      for (const page of due) pages.splice(pages.indexOf(page), 1);
      await Promise.all(due.map((page) => readPage(page.offset, page.byteSize)));
    }
    const all = [...nodes.values()].filter((entry) => entry.key[0] === depth);
    if (!all.length) break;
    const { kept: level, partial } = selectLevel(all, taken, maxPoints);
    if (!level.length) break;
    const count = level.reduce((sum, entry) => sum + entry.pointCount, 0);
    const points = {
      x: new Float64Array(count), y: new Float64Array(count), z: new Float64Array(count),
      intensity: new Uint16Array(count), classification: new Uint8Array(count),
      rgb: header.pointFormat in COLOR_OFFSET ? new Uint16Array(count * 3) : null,
    };
    let at = 0;
    const chunks = await Promise.all(level.map((entry) => read(entry.offset, entry.byteSize)));
    onRead?.({ what: "points", bytes: chunks.reduce((sum, chunk) => sum + chunk.byteLength, 0), depth, nodes: level.length });
    level.forEach((entry, index) => {
      const node = decodeCopcNode(lazPerf, header, chunks[index], entry.pointCount);
      points.x.set(node.x, at);
      points.y.set(node.y, at);
      points.z.set(node.z, at);
      points.intensity.set(node.intensity, at);
      points.classification.set(node.classification, at);
      if (points.rgb) points.rgb.set(node.rgb, at * 3);
      at += entry.pointCount;
    });
    taken += count;
    yield { header, info, depth, nodes: level.length, points, count };
    if (partial) break;
  }
}

// One node's points, decoded from its LAZ chunk: { x, y, z (doubles, file
// coordinates), intensity, classification, rgb (16-bit, or null) }.
function decodeCopcNode(lazPerf, header, chunk, pointCount) {
  const { scale, offset, recordLength, pointFormat } = header;
  const colorOffset = COLOR_OFFSET[pointFormat] ?? -1;
  const points = {
    x: new Float64Array(pointCount), y: new Float64Array(pointCount), z: new Float64Array(pointCount),
    intensity: new Uint16Array(pointCount), classification: new Uint8Array(pointCount),
    rgb: colorOffset >= 0 ? new Uint16Array(pointCount * 3) : null,
  };
  const decoder = new lazPerf.ChunkDecoder();
  const chunkPtr = lazPerf._malloc(chunk.byteLength);
  const pointPtr = lazPerf._malloc(recordLength);
  try {
    lazPerf.HEAPU8.set(chunk, chunkPtr);
    decoder.open(pointFormat, recordLength, chunkPtr);
    for (let i = 0; i < pointCount; i += 1) {
      decoder.getPoint(pointPtr);
      // The heap may have grown (a new buffer): a view per point.
      const view = new DataView(lazPerf.HEAPU8.buffer, pointPtr, recordLength);
      points.x[i] = view.getInt32(0, true) * scale[0] + offset[0];
      points.y[i] = view.getInt32(4, true) * scale[1] + offset[1];
      points.z[i] = view.getInt32(8, true) * scale[2] + offset[2];
      points.intensity[i] = view.getUint16(12, true);
      points.classification[i] = view.getUint8(16);
      if (points.rgb) {
        points.rgb[i * 3] = view.getUint16(colorOffset, true);
        points.rgb[i * 3 + 1] = view.getUint16(colorOffset + 2, true);
        points.rgb[i * 3 + 2] = view.getUint16(colorOffset + 4, true);
      }
    }
  } finally {
    lazPerf._free(chunkPtr);
    lazPerf._free(pointPtr);
    decoder.delete();
  }
  return points;
}

// The header and the whole hierarchy: every node (empty ones too), as
// { key: [depth, x, y, z], offset, byteSize, pointCount }. Child pages are
// read together, a level of pages at a time.
async function openCopc(read) {
  const head = await read(0, LAS_HEADER_14 + VLR_HEADER + COPC_INFO);
  const header = readHeader(head);
  const info = readCopcInfo(head);
  if (!info) throw new Error("Not a COPC file (no COPC info VLR first)");
  if (![6, 7, 8].includes(header.pointFormat)) throw new Error(`COPC point format ${header.pointFormat} is not supported`);
  const nodes = [];
  let pages = [{ offset: info.rootHierarchyOffset, byteSize: info.rootHierarchySize }];
  while (pages.length) {
    const found = await Promise.all(pages.map((page) => read(page.offset, page.byteSize)));
    pages = [];
    found.forEach((bytes) => {
      for (const entry of readHierarchyPage(bytes)) {
        if (entry.pointCount === -1) pages.push(entry);
        // Empty nodes too: their children hang from them.
        else if (entry.pointCount >= 0) nodes.push(entry);
      }
    });
  }
  return { header, info, nodes };
}

// The nodes of one level taken, in file order, with `taken` points so far
// and `maxPoints` in all: the whole level, or as many nodes as fit (at
// least one when nothing is taken yet). partial: the level was cut.
function selectLevel(all, taken, maxPoints) {
  const level = [...all].sort((a, b) => a.offset - b.offset);
  const kept = [];
  let sum = taken;
  for (const entry of level) {
    if (sum + entry.pointCount > maxPoints && sum > 0) return { kept, partial: true };
    kept.push(entry);
    sum += entry.pointCount;
  }
  return { kept, partial: false };
}

// How many points the levels down to `maxPoints` hold, without reading a
// point: what a batcher sizes its buffers by. Reads the hierarchy only.
async function copcBudget(read, maxPoints) {
  const head = await read(0, LAS_HEADER_14 + VLR_HEADER + COPC_INFO);
  const header = readHeader(head);
  const info = readCopcInfo(head);
  if (!info) throw new Error("Not a COPC file (no COPC info VLR first)");
  const counts = [];
  const pages = [{ offset: info.rootHierarchyOffset, byteSize: info.rootHierarchySize }];
  while (pages.length) {
    const page = pages.shift();
    for (const entry of readHierarchyPage(await read(page.offset, page.byteSize))) {
      if (entry.pointCount === -1) pages.push(entry);
      else if (entry.pointCount > 0) counts.push(entry);
    }
  }
  let taken = 0;
  let bytes = 0;
  for (let depth = 0; taken < maxPoints; depth += 1) {
    const all = counts.filter((entry) => entry.key[0] === depth);
    if (!all.length) break;
    const { kept, partial } = selectLevel(all, taken, maxPoints);
    taken += kept.reduce((sum, entry) => sum + entry.pointCount, 0);
    bytes += kept.reduce((sum, entry) => sum + entry.byteSize, 0);
    if (partial || !kept.length) break;
  }
  return { header, info, points: taken, bytes };
}

// A reader of a COPC file's bytes: a URL read by Range requests (a server
// that answers with the whole file is read once), or a Blob/File sliced.
// `offset`: where the file starts in it (a part of a .one4d). Small reads
// asked twice (the hierarchy) are served from memory.
function copcReader({ url = null, blob = null, offset = 0, fetchImpl = globalThis.fetch } = {}) {
  let whole = null;
  const small = new Map();
  let loaded = 0;
  const read = async (start, length) => {
    const key = `${start}+${length}`;
    if (small.has(key)) return small.get(key);
    let bytes;
    if (whole) bytes = whole.subarray(start, start + length);
    else if (blob) bytes = new Uint8Array(await blob.slice(offset + start, offset + start + length).arrayBuffer());
    else {
      const response = await fetchImpl(url, { headers: { Range: `bytes=${offset + start}-${offset + start + length - 1}` } });
      if (response.status === 206) bytes = new Uint8Array(await response.arrayBuffer());
      else if (response.ok) {
        whole = new Uint8Array(await response.arrayBuffer()).subarray(offset);
        loaded += whole.byteLength;
        bytes = whole.subarray(start, start + length);
      } else throw new Error(`HTTP ${response.status} while reading the point cloud`);
      if (response.status === 206) loaded += bytes.byteLength;
    }
    if (blob) loaded += bytes.byteLength;
    if (length <= 1024 * 1024) small.set(key, bytes);
    return bytes;
  };
  read.loaded = () => loaded;
  return read;
}

export { copcBudget, copcReader, decodeCopcNode, openCopc, readCopc, readCopcInfo, readHierarchyPage };
//# sourceMappingURL=pointcloud-copc-BNrWDYs3.js.map
