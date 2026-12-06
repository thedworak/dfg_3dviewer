// The One (.one4d): a mesh as a hierarchy of clusters (meshlets), read by
// the camera - detail where it looks, coarse elsewhere (docs/one-format.md,
// "Meshlets"). Plain JavaScript: the writer (scripts/one-refine.mjs
// --clusters) and the viewer (one-cluster-stream.js) share it.
//
// How the hierarchy is made (the writer): each mesh is cut into clusters of
// up to 128 triangles; neighbouring clusters are grouped by eight, each
// group simplified to half its triangles with its border locked, and the
// result cut into clusters again - the group's outputs, one level up - and
// so on until a few clusters cover the mesh. A group's `error` (how far its
// outputs are from the surface, in the mesh's units, never less than its
// inputs') and `sphere` (holding its inputs' spheres) grow upward.
//
// What is drawn: a group is refined (its outputs replaced by its inputs)
// when its error, seen from the camera at its sphere, is more than a few
// pixels - and every group its outputs go into is refined too. A cluster
// is drawn when the group it goes into is refined (or it goes into none)
// and the group it came out of is not (or it came out of none). The locked
// borders make any such cut crack-free.
//
// A .onemesh:
//   "ONEM" | version (u32 = 2; 1 is read too) | JSON length (u32) |
//   JSON, padded to 4 | groups (Float32 x 5: error, centre x y z, radius) |
//   clusters (Uint32 x 9: primitive, producer + 1, consumer + 1, vertices,
//     triangles, offset, length, vertex bytes, index bytes) | cluster data
// JSON: { primitives: [{ id, stride, attributes: [{ name, itemSize,
//   encoding, bytes, min, step }], faces: { count, bucket, table } }],
//   groupCount, clusterCount, maxVertices, dataOffset,
//   images: [{ id, offset, length, mimeType }] }
// A cluster's data: its vertices, `stride` bytes each, every attribute
// one after the other as its encoding says (below), Meshopt's vertex
// codec; then its triangles, Uint16 indices into those vertices, Meshopt's
// index codec; a first-level cluster (made by no group) then the faces of
// the full mesh its triangles are (Uint32, Meshopt's index sequence codec)
// - what an annotation names. Offsets from dataOffset. Clusters are in the
// file by the group they go into, coarsest first: the inputs of a group
// are one range.
//
// The faces of the full mesh, back to their clusters (a primitive's
// `faces`): at `table`, Uint32 offsets of its buckets (count / bucket + 1
// of them); a bucket of `bucket` faces is a Uint32 count, a Uint32 length
// in bytes and that many Uint32s, Meshopt's index sequence codec: runs of faces in one cluster,
// [length, cluster + 1] after [length, cluster + 1] (0: in no cluster; the
// codec takes values below 2^30 only). A face's cluster costs two small
// reads.
//
// The encodings (quantized: the same value always the same bytes, so a
// vertex two clusters share stays where it was - no cracks):
//   range       unsigned integers of `bytes` bytes, value = min[k] +
//               q * step[k] (positions: one grid, the same for every
//               triangle list; texture coordinates: their own range)
//   octahedral  a unit vector as two signed `bytes`-byte integers on the
//               octahedron (and the sign of a tangent's w as a third)
//   unorm       unsigned normalized integers of `bytes` bytes (colours)
//   float       Float32 as it is
// Version 1: every attribute float, interleaved, no stride or encoding; 8
// fields a cluster (no index bytes), no faces.

export const CLUSTERS_MAGIC = "ONEM";
export const CLUSTERS_VERSION = 2;
const READ_VERSIONS = [1, 2];
export const CLUSTERS_EXTENSION = "onemesh";
export const GROUP_FIELDS = 5;
export const CLUSTER_FIELDS = 9;
export const FACE_BUCKET = 1024;
export const NO_FACE = 0xffffffff;

export const isClustersPath = (path) => new RegExp(`\\.${CLUSTERS_EXTENSION}$`, "i").test(String(path || ""));

const pad4 = (n) => (n + 3) & ~3;
const bytesOf = (array) => new Uint8Array(array.buffer, array.byteOffset, array.byteLength);

// How many integers of an attribute are stored per vertex.
const storedComponents = (attribute) => (attribute.encoding === "octahedral" ? (attribute.itemSize === 4 ? 3 : 2) : attribute.itemSize);

// The bytes one vertex takes with these attributes, padded to 4 (Meshopt's
// vertex codec wants that).
export function vertexStride(attributes) {
  return pad4(attributes.reduce((sum, attribute) => sum + storedComponents(attribute) * (attribute.encoding && attribute.encoding !== "float" ? attribute.bytes : 4), 0));
}

const UNSIGNED = { 1: "Uint8", 2: "Uint16", 4: "Uint32" };
const SIGNED = { 1: "Int8", 2: "Int16" };

// A unit vector's octahedral coordinates, each in -1..1.
function toOctahedron(x, y, z) {
  const sum = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1;
  let u = x / sum;
  let v = y / sum;
  if (z < 0) {
    const pu = u;
    u = (1 - Math.abs(v)) * (pu >= 0 ? 1 : -1);
    v = (1 - Math.abs(pu)) * (v >= 0 ? 1 : -1);
  }
  return [u, v];
}

function fromOctahedron(u, v, out, at) {
  let z = 1 - Math.abs(u) - Math.abs(v);
  let x = u;
  let y = v;
  if (z < 0) {
    x = (1 - Math.abs(v)) * (u >= 0 ? 1 : -1);
    y = (1 - Math.abs(u)) * (v >= 0 ? 1 : -1);
  }
  const length = Math.hypot(x, y, z) || 1;
  out[at] = x / length;
  out[at + 1] = y / length;
  out[at + 2] = z / length;
}

// Vertices (Float32Array, `attributes` interleaved) as the bytes the
// attributes' encodings give, `vertexStride(attributes)` each.
export function packVertices(attributes, vertices, count) {
  const floats = attributes.reduce((sum, attribute) => sum + attribute.itemSize, 0);
  const stride = vertexStride(attributes);
  const out = new Uint8Array(count * stride);
  const view = new DataView(out.buffer);
  for (let v = 0; v < count; v += 1) {
    let at = v * stride;
    let from = v * floats;
    for (const attribute of attributes) {
      const { itemSize, encoding, bytes } = attribute;
      if (encoding === "range") {
        const set = `set${UNSIGNED[bytes]}`;
        const top = 2 ** (8 * bytes) - 1;
        for (let k = 0; k < itemSize; k += 1) {
          const q = Math.round((vertices[from + k] - attribute.min[k]) / attribute.step[k]);
          view[set](at, Math.min(top, Math.max(0, q)), true);
          at += bytes;
        }
      } else if (encoding === "octahedral") {
        const set = `set${SIGNED[bytes]}`;
        const top = 2 ** (8 * bytes - 1) - 1;
        const [u, w] = toOctahedron(vertices[from], vertices[from + 1], vertices[from + 2]);
        view[set](at, Math.round(u * top), true);
        view[set](at + bytes, Math.round(w * top), true);
        at += 2 * bytes;
        if (itemSize === 4) {
          view[set](at, vertices[from + 3] < 0 ? -top : top, true);
          at += bytes;
        }
      } else if (encoding === "unorm") {
        const set = `set${UNSIGNED[bytes]}`;
        const top = 2 ** (8 * bytes) - 1;
        for (let k = 0; k < itemSize; k += 1) {
          view[set](at, Math.round(Math.min(1, Math.max(0, vertices[from + k])) * top), true);
          at += bytes;
        }
      } else {
        for (let k = 0; k < itemSize; k += 1) {
          view.setFloat32(at, vertices[from + k], true);
          at += 4;
        }
      }
      from += itemSize;
    }
  }
  return out;
}

// packVertices' bytes back to floats, the attributes interleaved.
export function unpackVertices(attributes, bytes, count) {
  const floats = attributes.reduce((sum, attribute) => sum + attribute.itemSize, 0);
  const stride = vertexStride(attributes);
  const out = new Float32Array(count * floats);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (let v = 0; v < count; v += 1) {
    let at = v * stride;
    let to = v * floats;
    for (const attribute of attributes) {
      const { itemSize, encoding, bytes: size } = attribute;
      if (encoding === "range") {
        const get = `get${UNSIGNED[size]}`;
        for (let k = 0; k < itemSize; k += 1) {
          out[to + k] = attribute.min[k] + view[get](at, true) * attribute.step[k];
          at += size;
        }
      } else if (encoding === "octahedral") {
        const get = `get${SIGNED[size]}`;
        const top = 2 ** (8 * size - 1) - 1;
        fromOctahedron(Math.max(-1, view[get](at, true) / top), Math.max(-1, view[get](at + size, true) / top), out, to);
        at += 2 * size;
        if (itemSize === 4) {
          out[to + 3] = view[get](at, true) < 0 ? -1 : 1;
          at += size;
        }
      } else if (encoding === "unorm") {
        const get = `get${UNSIGNED[size]}`;
        const top = 2 ** (8 * size) - 1;
        for (let k = 0; k < itemSize; k += 1) {
          out[to + k] = view[get](at, true) / top;
          at += size;
        }
      } else {
        for (let k = 0; k < itemSize; k += 1) {
          out[to + k] = view.getFloat32(at, true);
          at += 4;
        }
      }
      to += itemSize;
    }
  }
  return out;
}

// The bytes of a .onemesh. primitives: [{ id, attributes: [{ name,
// itemSize }] }]; groups: [{ error, sphere: [x, y, z, r] }]; clusters (in
// file order): [{ primitive, producer, consumer (group indices or -1),
// vertices: Float32Array (interleaved), vertexCount, indices: Uint16Array,
// faces: Uint32Array (a first-level cluster's, optional) }]; a primitive's
// `faceMap`: for each face of the full mesh the cluster (index in file
// order) holding it, NO_FACE for none - optional;
// images: [{ id, data, mimeType }]. encoder: MeshoptEncoder (ready). An
// attribute without `encoding` is written as floats.
export function writeClusters({ primitives, groups, clusters, images = [], maxVertices }, encoder) {
  const groupTable = new Float32Array(groups.length * GROUP_FIELDS);
  groups.forEach((group, index) => groupTable.set([group.error, ...group.sphere], index * GROUP_FIELDS));
  const clusterTable = new Uint32Array(clusters.length * CLUSTER_FIELDS);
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
    return offset;
  };
  const faceMaps = primitives.map((primitive) => primitive.faceMap || null);
  primitives = primitives.map(({ faceMap, ...primitive }) => {
    const attributes = primitive.attributes.map((attribute) => (attribute.encoding && attribute.encoding !== "float" ? attribute : { ...attribute, encoding: "float", bytes: 4 }));
    return { ...primitive, attributes, stride: vertexStride(attributes) };
  });
  clusters.forEach((cluster, index) => {
    const { attributes, stride } = primitives[cluster.primitive];
    const packed = packVertices(attributes, cluster.vertices, cluster.vertexCount);
    const vertexData = encoder.encodeVertexBufferLevel(packed, cluster.vertexCount, stride, 3, 1);
    const indexData = encoder.encodeIndexBuffer(bytesOf(cluster.indices), cluster.indices.length, 2);
    const faceData = cluster.faces ? encoder.encodeIndexSequence(bytesOf(cluster.faces), cluster.faces.length, 4) : new Uint8Array(0);
    const data = new Uint8Array(vertexData.byteLength + indexData.byteLength + faceData.byteLength);
    data.set(vertexData, 0);
    data.set(indexData, vertexData.byteLength);
    data.set(faceData, vertexData.byteLength + indexData.byteLength);
    const offset = add(data);
    clusterTable.set([
      cluster.primitive, cluster.producer + 1, cluster.consumer + 1, cluster.vertexCount,
      cluster.indices.length / 3, offset, data.byteLength, vertexData.byteLength, indexData.byteLength,
    ], index * CLUSTER_FIELDS);
  });
  // The faces back to their clusters, by buckets.
  faceMaps.forEach((map, p) => {
    if (!map) return;
    const offsets = new Uint32Array(Math.ceil(map.length / FACE_BUCKET) + 1);
    const buckets = [];
    for (let b = 0; b * FACE_BUCKET < map.length; b += 1) {
      const runs = [];
      const end = Math.min(map.length, (b + 1) * FACE_BUCKET);
      for (let f = b * FACE_BUCKET; f < end;) {
        let length = 1;
        while (f + length < end && map[f + length] === map[f]) length += 1;
        runs.push(length, (map[f] + 1) >>> 0); // NO_FACE -> 0
        f += length;
      }
      const sequence = Uint32Array.from(runs);
      const encoded = encoder.encodeIndexSequence(bytesOf(sequence), sequence.length, 4);
      const bucket = new Uint8Array(8 + encoded.byteLength);
      new DataView(bucket.buffer).setUint32(0, sequence.length, true);
      new DataView(bucket.buffer).setUint32(4, encoded.byteLength, true);
      bucket.set(encoded, 8);
      buckets.push(bucket);
    }
    buckets.forEach((bucket, b) => { offsets[b] = add(bucket); });
    offsets[buckets.length] = length;
    primitives[p].faces = { count: map.length, bucket: FACE_BUCKET, table: add(bytesOf(offsets)) };
  });
  const imageEntries = images.map((image) => ({ id: image.id, offset: add(image.data), length: image.data.byteLength, mimeType: image.mimeType }));

  const json = { primitives, groupCount: groups.length, clusterCount: clusters.length, maxVertices, dataOffset: 0, images: imageEntries };
  // The JSON names where the data starts, which depends on its own length.
  let text;
  for (let pass = 0; pass < 3; pass += 1) {
    text = new TextEncoder().encode(JSON.stringify(json));
    const dataOffset = 12 + pad4(text.byteLength) + groupTable.byteLength + clusterTable.byteLength;
    if (dataOffset === json.dataOffset) break;
    json.dataOffset = dataOffset;
  }
  text = new TextEncoder().encode(JSON.stringify(json));
  const jsonLength = pad4(text.byteLength);
  if (12 + jsonLength + groupTable.byteLength + clusterTable.byteLength !== json.dataOffset) throw new Error("onemesh: the header did not settle");
  const out = new Uint8Array(json.dataOffset + length);
  const view = new DataView(out.buffer);
  out.set(new TextEncoder().encode(CLUSTERS_MAGIC), 0);
  view.setUint32(4, CLUSTERS_VERSION, true);
  view.setUint32(8, jsonLength, true);
  out.set(text, 12);
  out.fill(0x20, 12 + text.byteLength, 12 + jsonLength);
  out.set(bytesOf(groupTable), 12 + jsonLength);
  out.set(bytesOf(clusterTable), 12 + jsonLength + groupTable.byteLength);
  let offset = json.dataOffset;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

// The JSON's length and the version, from the first 12 bytes; throws on
// another file or a version this code does not read.
export function clustersPrefix(bytes) {
  if (bytes.byteLength < 12 || new TextDecoder().decode(bytes.subarray(0, 4)) !== CLUSTERS_MAGIC) throw new Error("not a .onemesh cluster mesh");
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const version = view.getUint32(4, true);
  if (!READ_VERSIONS.includes(version)) throw new Error(`.onemesh version ${version} is not read by this viewer`);
  return { jsonLength: view.getUint32(8, true), version };
}

// The header (JSON and tables) from the file's first bytes - all of it up
// to json.dataOffset; readHeader(read) reads what it needs.
export function parseClustersHeader(bytes) {
  const { jsonLength, version } = clustersPrefix(bytes);
  const json = JSON.parse(new TextDecoder().decode(bytes.subarray(12, 12 + jsonLength)));
  // Version 1: floats, interleaved.
  if (version === 1) {
    json.primitives = json.primitives.map((primitive) => {
      const attributes = primitive.attributes.map((attribute) => ({ ...attribute, encoding: "float", bytes: 4 }));
      return { ...primitive, attributes, stride: vertexStride(attributes) };
    });
  }
  const start = 12 + jsonLength;
  const groupBytes = json.groupCount * GROUP_FIELDS * 4;
  const copy = (from, count, Type) => new Type(bytes.slice(from, from + count * Type.BYTES_PER_ELEMENT).buffer);
  const fields = version === 1 ? 8 : CLUSTER_FIELDS;
  let clusters = copy(start + groupBytes, json.clusterCount * fields, Uint32Array);
  // Version 1: the index bytes, all that follows the vertices.
  if (version === 1) {
    const wide = new Uint32Array(json.clusterCount * CLUSTER_FIELDS);
    for (let c = 0; c < json.clusterCount; c += 1) {
      wide.set(clusters.subarray(c * 8, c * 8 + 8), c * CLUSTER_FIELDS);
      wide[c * CLUSTER_FIELDS + 8] = clusters[c * 8 + 6] - clusters[c * 8 + 7];
    }
    clusters = wide;
  }
  return {
    json,
    version,
    groups: copy(start, json.groupCount * GROUP_FIELDS, Float32Array),
    clusters,
  };
}

// read(offset, length) -> Promise<Uint8Array>: the header in one or two reads.
export async function readClustersHeader(read, guess = 65536) {
  const first = await read(0, guess);
  const { jsonLength } = clustersPrefix(first);
  const json = JSON.parse(new TextDecoder().decode(first.subarray(12, 12 + jsonLength)));
  const bytes = first.byteLength >= json.dataOffset ? first : await read(0, json.dataOffset);
  return parseClustersHeader(bytes);
}

// One cluster's vertices (Float32Array, interleaved: `stride` floats each),
// triangles (Uint16Array) and, for a first-level one, the faces of the full
// mesh they are (Uint32Array, else null) from its bytes. decoder: three's
// MeshoptDecoder (ready).
export function decodeCluster(header, index, data, decoder) {
  const row = index * CLUSTER_FIELDS;
  const t = header.clusters;
  const primitive = header.json.primitives[t[row]];
  const stride = primitive.attributes.reduce((sum, attribute) => sum + attribute.itemSize, 0);
  const vertexCount = t[row + 3];
  const indexCount = t[row + 4] * 3;
  const vertexBytes = t[row + 7];
  const packed = new Uint8Array(vertexCount * primitive.stride);
  decoder.decodeVertexBuffer(packed, vertexCount, primitive.stride, data.subarray(0, vertexBytes));
  const vertices = unpackVertices(primitive.attributes, packed, vertexCount);
  const indexBytes = t[row + 8];
  const indices = new Uint16Array(indexCount);
  decoder.decodeIndexBuffer(bytesOf(indices), indexCount, 2, data.subarray(vertexBytes, vertexBytes + indexBytes));
  let faces = null;
  if (data.byteLength > vertexBytes + indexBytes) {
    faces = new Uint32Array(indexCount / 3);
    decoder.decodeIndexSequence(bytesOf(faces), faces.length, 4, data.subarray(vertexBytes + indexBytes));
  }
  return { vertices, indices, stride, faces };
}

// The structure the cut is chosen from: each group's inputs and outputs,
// the groups its outputs go into, and the clusters going into none.
export function clusterGraph(header) {
  const { groupCount, clusterCount } = header.json;
  const t = header.clusters;
  const inputs = Array.from({ length: groupCount }, () => []);
  const outputs = Array.from({ length: groupCount }, () => []);
  const roots = [];
  const primitiveOf = new Int32Array(groupCount).fill(-1);
  for (let c = 0; c < clusterCount; c += 1) {
    const producer = t[c * CLUSTER_FIELDS + 1] - 1;
    const consumer = t[c * CLUSTER_FIELDS + 2] - 1;
    if (producer >= 0) outputs[producer].push(c);
    if (consumer >= 0) {
      inputs[consumer].push(c);
      primitiveOf[consumer] = t[c * CLUSTER_FIELDS];
    } else roots.push(c);
  }
  // The groups a group's outputs go into (refined first).
  const parents = outputs.map((list) => [...new Set(list.map((c) => t[c * CLUSTER_FIELDS + 2] - 1).filter((g) => g >= 0))]);
  // The groups whose outputs are all roots, or go into groups: from the
  // top - a group becomes a candidate once all its parents are refined.
  const tops = [];
  parents.forEach((list, g) => { if (!list.length) tops.push(g); });
  return { inputs, outputs, parents, roots, tops, primitiveOf };
}

// The cut for every view of the mesh (each instance of a triangle list:
// views: [{ primitive, projected(g) }], projected giving the group's error
// in pixels as the camera sees it there, 0 out of view): the groups to
// refine, the most visible first, while their error is above `threshold`
// pixels, all their inputs are `loaded(c)`, and the triangles drawn stay
// within `budget` in all. Returns { views: [{ refined (Uint8Array per
// group), drawn (cluster indices), triangles }], triangles, missing }:
// `missing`, the groups wanted whose inputs are not loaded, most needed
// first (each once).
export function chooseCut(header, graph, { views, threshold, loaded, budget = Infinity }) {
  const t = header.clusters;
  const groupCount = header.json.groupCount;
  const trianglesOf = (list) => list.reduce((sum, c) => sum + t[c * CLUSTER_FIELDS + 4], 0);
  const state = views.map((view) => {
    const pending = new Int32Array(groupCount);
    graph.parents.forEach((list, g) => { pending[g] = list.length; });
    const roots = graph.roots.filter((c) => t[c * CLUSTER_FIELDS] === view.primitive);
    return { view, refined: new Uint8Array(groupCount), pending, roots, triangles: trianglesOf(roots) };
  });
  let total = state.reduce((sum, entry) => sum + entry.triangles, 0);
  const missing = [];
  const missingSeen = new Set();
  // A max-heap of [projected error, view, group].
  const heap = [];
  const push = (entry) => {
    heap.push(entry);
    let i = heap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p][0] >= heap[i][0]) break;
      [heap[p], heap[i]] = [heap[i], heap[p]];
      i = p;
    }
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < heap.length && heap[l][0] > heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] > heap[m][0]) m = r;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i], heap[m]];
        i = m;
      }
    }
    return top;
  };
  state.forEach((entry, v) => {
    for (const g of graph.tops) if (graph.primitiveOf[g] === entry.view.primitive) push([entry.view.projected(g), v, g]);
  });
  while (heap.length) {
    const [value, v, g] = pop();
    if (!(value > threshold)) break;
    const entry = state[v];
    if (!graph.inputs[g].every(loaded)) {
      if (!missingSeen.has(g)) {
        missingSeen.add(g);
        missing.push(g);
      }
      continue;
    }
    const added = trianglesOf(graph.inputs[g]) - trianglesOf(graph.outputs[g]);
    if (total + added > budget) continue;
    entry.refined[g] = 1;
    entry.triangles += added;
    total += added;
    // Groups whose outputs all now go into refined groups: candidates.
    for (const c of graph.inputs[g]) {
      const producer = t[c * CLUSTER_FIELDS + 1] - 1;
      if (producer < 0) continue;
      entry.pending[producer] -= 1;
      if (entry.pending[producer] === 0) push([entry.view.projected(producer), v, producer]);
    }
  }
  return {
    views: state.map((entry) => {
      const drawn = [];
      const consider = (c) => {
        const producer = t[c * CLUSTER_FIELDS + 1] - 1;
        if (producer < 0 || !entry.refined[producer]) drawn.push(c);
      };
      entry.roots.forEach(consider);
      for (let g = 0; g < groupCount; g += 1) if (entry.refined[g]) graph.inputs[g].forEach(consider);
      return { refined: entry.refined, drawn, triangles: entry.triangles };
    }),
    triangles: total,
    missing,
  };
}

// Which clusters hold faces of the full mesh: read(offset, length) ->
// Promise<Uint8Array> over the .onemesh, decoder: MeshoptDecoder. Returns
// lookup(primitive, faces) -> Promise<Map(face -> cluster)> (faces without
// a cluster left out); its tables and buckets read once each.
export function faceLookup(header, read, decoder) {
  const { dataOffset } = header.json;
  const tables = new Map();
  const buckets = new Map();
  const tableOf = (p) => {
    if (!tables.has(p)) {
      const { count, bucket, table } = header.json.primitives[p].faces;
      const entries = Math.ceil(count / bucket) + 1;
      tables.set(p, read(dataOffset + table, entries * 4).then((bytes) => new Uint32Array(bytes.slice(0, entries * 4).buffer)));
    }
    return tables.get(p);
  };
  const bucketOf = (p, b) => {
    const key = `${p}:${b}`;
    if (!buckets.has(key)) {
      buckets.set(key, tableOf(p).then(async (offsets) => {
        const bytes = await read(dataOffset + offsets[b], offsets[b + 1] - offsets[b]);
        const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
        const count = view.getUint32(0, true);
        const runs = new Uint32Array(count);
        decoder.decodeIndexSequence(bytesOf(runs), count, 4, bytes.subarray(8, 8 + view.getUint32(4, true)));
        const { bucket, count: faces } = header.json.primitives[p].faces;
        const clusters = new Uint32Array(Math.min(bucket, faces - b * bucket));
        let at = 0;
        for (let i = 0; i < runs.length; i += 2) {
          clusters.fill((runs[i + 1] - 1) >>> 0, at, at + runs[i]); // 0 -> NO_FACE
          at += runs[i];
        }
        return clusters;
      }));
    }
    return buckets.get(key);
  };
  return async (primitive, faces) => {
    const result = new Map();
    const info = header.json.primitives[primitive]?.faces;
    if (!info) return result;
    await Promise.all(faces.map(async (face) => {
      if (!Number.isInteger(face) || face < 0 || face >= info.count) return;
      const clusters = await bucketOf(primitive, Math.floor(face / info.bucket));
      const cluster = clusters[face % info.bucket];
      if (cluster !== NO_FACE) result.set(face, cluster);
    }));
    return result;
  };
}
