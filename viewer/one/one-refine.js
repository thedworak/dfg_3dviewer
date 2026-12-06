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

export const REFINE_MAGIC = "ONER";
export const REFINE_VERSION = 2;
const READ_VERSIONS = [1, 2];
export const REFINE_EXTENSION = "oneref";

// glTF attribute names and three.js's.
export const THREE_ATTRIBUTE = {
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

export function arrayTypeName(array) {
  return Object.keys(ARRAY_TYPES).find((name) => array instanceof ARRAY_TYPES[name]) || null;
}

export const isRefinementPath = (path) => new RegExp(`\\.${REFINE_EXTENSION}$`, "i").test(String(path || ""));

const bytesOf = (array) => new Uint8Array(array.buffer, array.byteOffset, array.byteLength);
const pad4 = (n) => (n + 3) & ~3;

// The bytes of a .oneref. primitives: [{ id, start, count, attributes:
// { name: typed array of the new vertices (count - start of them) },
// itemSizes: { name: n }, normalized: { name: bool }, indices: typed array
// (Uint16Array or Uint32Array) of the level's triangles }]; images: [{ id,
// data: Uint8Array, mimeType }]. encoder: meshoptimizer's MeshoptEncoder
// (ready), or null to store everything raw.
export function writeRefinement({ primitives = [], images = [] }, encoder = null) {
  const chunks = [];
  let length = 0;
  const add = (data) => {
    const offset = length;
    chunks.push(data);
    length += data.byteLength;
    const padding = pad4(length) - length;
    if (padding) {
      chunks.push(new Uint8Array(padding));
      length += padding;
    }
    return { offset, length: data.byteLength };
  };
  const json = { primitives: [], images: [] };
  for (const primitive of primitives) {
    const added = primitive.count - primitive.start;
    const attributes = {};
    for (const [name, array] of Object.entries(primitive.attributes)) {
      const itemSize = primitive.itemSizes[name];
      const vertexSize = (array.BYTES_PER_ELEMENT || 1) * itemSize;
      // Meshopt's vertex codec takes a multiple of 4 bytes: a quantized
      // vertex (3, 6 bytes) padded.
      const stride = pad4(vertexSize);
      const meshopt = encoder && added > 0 && stride <= 256;
      let source = bytesOf(array);
      if (meshopt && stride !== vertexSize) {
        const padded = new Uint8Array(added * stride);
        for (let i = 0; i < added; i += 1) padded.set(source.subarray(i * vertexSize, (i + 1) * vertexSize), i * stride);
        source = padded;
      }
      const data = meshopt ? encoder.encodeVertexBuffer(source, added, stride) : source;
      attributes[name] = {
        ...add(data),
        type: arrayTypeName(array),
        itemSize,
        normalized: Boolean(primitive.normalized?.[name]),
        encoding: meshopt ? "meshopt" : "raw",
        ...(meshopt && stride !== vertexSize ? { stride } : {}),
      };
    }
    const indices = primitive.indices;
    const size = indices.BYTES_PER_ELEMENT;
    const meshoptIndices = encoder && indices.length > 0 && indices.length % 3 === 0;
    const indexData = meshoptIndices ? encoder.encodeIndexBuffer(bytesOf(indices), indices.length, size) : bytesOf(indices);
    json.primitives.push({
      id: primitive.id,
      start: primitive.start,
      count: primitive.count,
      attributes,
      indices: { ...add(indexData), count: indices.length, size, encoding: meshoptIndices ? "meshopt" : "raw" },
    });
  }
  for (const image of images) {
    json.images.push({ id: image.id, ...add(image.data), mimeType: image.mimeType });
  }
  const text = new TextEncoder().encode(JSON.stringify(json));
  const jsonLength = pad4(text.byteLength);
  const out = new Uint8Array(12 + jsonLength + length);
  const view = new DataView(out.buffer);
  out.set(new TextEncoder().encode(REFINE_MAGIC), 0);
  view.setUint32(4, REFINE_VERSION, true);
  view.setUint32(8, jsonLength, true);
  out.set(text, 12);
  out.fill(0x20, 12 + text.byteLength, 12 + jsonLength);
  let offset = 12 + jsonLength;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

// { json, binary } of a .oneref's bytes; throws on another file.
export function readRefinement(bytes) {
  const data = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (data.byteLength < 12 || new TextDecoder().decode(data.subarray(0, 4)) !== REFINE_MAGIC) {
    throw new Error("not a .oneref refinement");
  }
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const version = view.getUint32(4, true);
  if (!READ_VERSIONS.includes(version)) throw new Error(`.oneref version ${version} is not read by this viewer`);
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
  const target = bytesOf(out);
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
  if (entry.encoding === "meshopt") decoder.decodeIndexBuffer(bytesOf(out), entry.count, entry.size, source);
  else bytesOf(out).set(source.subarray(0, out.byteLength));
  return out;
}

// Refines `object` (a three.js scene of the level before, loaded from its
// GLB and not shared with anything else) in place with a .oneref's bytes.
// `three`: { BufferAttribute }; `decoder`: three's MeshoptDecoder (ready);
// `ktx2Loader`: the viewer's KTX2Loader, for KTX2 images.
// Returns { primitives, images, skipped } - how many were refined, and the
// primitives that did not match (their level stays as it was).
export async function applyRefinement(object, bytes, { three, decoder, ktx2Loader = null }) {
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
export async function applyImages(object, images, { ktx2Loader = null } = {}) {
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
