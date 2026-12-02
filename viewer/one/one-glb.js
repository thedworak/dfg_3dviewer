// A GLB that names files beside it (images, buffers by `uri`) made whole:
// in a .one4d it is opened from memory, where those names lead nowhere. No
// three.js and no DOM here (the tests run it in Node).
//
//   embedGlbFiles(bytes, load) -> { bytes, embedded, missing }
//     load(uri) -> Promise<Uint8Array>; a file it cannot give is reported in
//     `missing` and left as `link(uri)` makes it (the full address), else
//     as it was. A GLB that names none comes back as it is.

const GLB_MAGIC = 0x46546c67;
const CHUNK_JSON = 0x4e4f534a;
const CHUNK_BIN = 0x004e4942;
const MIME = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", ktx2: "image/ktx2", avif: "image/avif" };

const padded = (length) => (length + 3) & ~3;
const isExternal = (uri) => Boolean(uri) && !/^data:/i.test(uri);

function dataUri(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `data:application/octet-stream;base64,${btoa(binary)}`;
}

function readGlb(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.byteLength < 20 || view.getUint32(0, true) !== GLB_MAGIC || view.getUint32(4, true) !== 2) return null;
  let json = null;
  let bin = null;
  const others = [];
  for (let at = 12; at + 8 <= bytes.byteLength;) {
    const length = view.getUint32(at, true);
    const type = view.getUint32(at + 4, true);
    const data = bytes.subarray(at + 8, at + 8 + length);
    if (type === CHUNK_JSON && !json) json = JSON.parse(new TextDecoder().decode(data));
    else if (type === CHUNK_BIN && !bin) bin = data;
    else others.push({ type, data });
    at += 8 + length;
  }
  return json ? { json, bin, others } : null;
}

function writeGlb({ json, bin, others }) {
  const text = new TextEncoder().encode(JSON.stringify(json));
  const chunks = [{ type: CHUNK_JSON, data: text, fill: 0x20 }, ...(bin ? [{ type: CHUNK_BIN, data: bin, fill: 0 }] : []), ...others.map((chunk) => ({ ...chunk, fill: 0 }))];
  const total = 12 + chunks.reduce((sum, { data }) => sum + 8 + padded(data.byteLength), 0);
  const out = new Uint8Array(total);
  const view = new DataView(out.buffer);
  view.setUint32(0, GLB_MAGIC, true);
  view.setUint32(4, 2, true);
  view.setUint32(8, total, true);
  let at = 12;
  for (const { type, data, fill } of chunks) {
    const length = padded(data.byteLength);
    view.setUint32(at, length, true);
    view.setUint32(at + 4, type, true);
    out.fill(fill, at + 8, at + 8 + length);
    out.set(data, at + 8);
    at += 8 + length;
  }
  return out;
}

// The files a GLB names beside it; none for anything else.
export function glbExternalFiles(bytes) {
  const glb = readGlb(bytes);
  return glb ? [...new Set([...(glb.json.images || []), ...(glb.json.buffers || [])].map((item) => item.uri).filter(isExternal))] : [];
}

export async function embedGlbFiles(bytes, load, { link = (uri) => uri } = {}) {
  const glb = readGlb(bytes);
  const items = glb ? [...(glb.json.images || []), ...(glb.json.buffers || [])].filter((item) => isExternal(item.uri)) : [];
  if (!items.length) return { bytes, embedded: [], missing: [] };
  const { json } = glb;
  const embedded = [];
  const missing = [];
  // Images go to the GLB's own buffer (the first, without a uri), each
  // once; a GLB without one, and outside buffers, take them as data: URIs.
  const own = glb.bin && json.buffers?.[0] && !json.buffers[0].uri ? json.buffers[0] : null;
  const added = [];
  let end = own ? padded(own.byteLength) : 0;
  const views = new Map();
  for (const item of items) {
    const { uri } = item;
    const isImage = json.images?.includes(item);
    let data = null;
    if (!views.has(uri)) {
      try {
        data = await load(uri);
      } catch (error) {
        missing.push({ uri, reason: error.message });
        item.uri = link(uri);
        continue;
      }
      embedded.push(uri);
    }
    if (isImage && own) {
      if (!views.has(uri)) {
        (json.bufferViews ??= []).push({ buffer: 0, byteOffset: end, byteLength: data.byteLength });
        views.set(uri, json.bufferViews.length - 1);
        added.push({ at: end, data });
        end += padded(data.byteLength);
      }
      item.bufferView = views.get(uri);
      item.mimeType ??= MIME[uri.split(/[?#]/)[0].split(".").pop().toLowerCase()];
      delete item.uri;
    } else {
      const mime = isImage ? item.mimeType || MIME[uri.split(/[?#]/)[0].split(".").pop().toLowerCase()] : null;
      item.uri = mime ? dataUri(data).replace("application/octet-stream", mime) : dataUri(data);
    }
  }
  if (added.length) {
    const bin = new Uint8Array(end);
    bin.set(glb.bin.subarray(0, own.byteLength));
    added.forEach(({ at, data }) => bin.set(data, at));
    own.byteLength = end;
    glb.bin = bin;
  }
  return { bytes: writeGlb(glb), embedded, missing };
}
