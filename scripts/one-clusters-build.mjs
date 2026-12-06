// The cluster hierarchy of one triangle list, for a .onemesh
// (viewer/one/one-clusters.js, docs/one-format.md "Meshlets"):
// clusters of up to MAX_TRIANGLES triangles, grouped with their neighbours,
// each group simplified to half with its border locked and cut into
// clusters again, up to a few clusters. Used by scripts/one-refine.mjs
// --clusters. meshoptimizer's clusterizer and simplifier, ready.

export const MAX_VERTICES = 128;
export const MAX_TRIANGLES = 128;
const GROUP_SIZE = 8;
// A group that simplifies to more than this share of its triangles is
// left for the next round (its neighbours differ there).
const STALLED = 0.85;
const MAX_ROUNDS = 40;

function sphereOf(indices, positions) {
  let min = [Infinity, Infinity, Infinity];
  let max = [-Infinity, -Infinity, -Infinity];
  for (const v of indices) {
    for (let k = 0; k < 3; k += 1) {
      const value = positions[v * 3 + k];
      if (value < min[k]) min[k] = value;
      if (value > max[k]) max[k] = value;
    }
  }
  const centre = [0, 1, 2].map((k) => (min[k] + max[k]) / 2);
  let radius = 0;
  for (const v of indices) {
    radius = Math.max(radius, Math.hypot(positions[v * 3] - centre[0], positions[v * 3 + 1] - centre[1], positions[v * 3 + 2] - centre[2]));
  }
  return [...centre, radius];
}

// A sphere holding all of `spheres` ([x, y, z, r] each).
function mergeSpheres(spheres) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const s of spheres) {
    for (let k = 0; k < 3; k += 1) {
      min[k] = Math.min(min[k], s[k] - s[3]);
      max[k] = Math.max(max[k], s[k] + s[3]);
    }
  }
  const centre = [0, 1, 2].map((k) => (min[k] + max[k]) / 2);
  let radius = 0;
  for (const s of spheres) radius = Math.max(radius, Math.hypot(s[0] - centre[0], s[1] - centre[1], s[2] - centre[2]) + s[3]);
  return [...centre, radius];
}

// Morton code of a point in a box: clusters seeded in space order.
function morton(p, min, size) {
  let code = 0;
  const q = [0, 1, 2].map((k) => Math.min(1023, Math.max(0, Math.floor(((p[k] - min[k]) / (size[k] || 1)) * 1024))));
  for (let bit = 9; bit >= 0; bit -= 1) {
    for (let k = 0; k < 3; k += 1) code = code * 2 + ((q[k] >> bit) & 1);
  }
  return code;
}

// A triangle's key, whatever vertex it starts from (its winding kept).
const triangleKey = (a, b, c) => (a <= b && a <= c ? `${a},${b},${c}` : b <= c ? `${b},${c},${a}` : `${c},${a},${b}`);

// { clusters: [{ indices (global vertex ids), producer, consumer, faces }],
//   groups: [{ error, sphere, inputs, outputs }] } of one triangle list.
// positions: Float32Array (x y z per vertex); indices: Uint32Array. A
// first-level cluster's `faces`: for each of its triangles, the triangle's
// index in `indices` (the face an annotation names), FACE_NONE if lost.
export const FACE_NONE = 0xffffffff;
export function buildClusterHierarchy(positions, indices, { MeshoptClusterizer, MeshoptSimplifier }) {
  const clusters = [];
  const groups = [];
  const remap = MeshoptSimplifier.generatePositionRemap(positions, 3);
  // The sloppy simplifier's error is relative to the mesh's size.
  const meshScale = MeshoptSimplifier.getScale(positions, 3);
  // The triangles of the full mesh by their vertices (the same triangle
  // twice: both, in order).
  const facesByKey = new Map();
  for (let t = 0; t < indices.length / 3; t += 1) {
    const key = triangleKey(indices[t * 3], indices[t * 3 + 1], indices[t * 3 + 2]);
    const list = facesByKey.get(key);
    if (list) list.push(t);
    else facesByKey.set(key, [t]);
  }
  const facesOf = (global) => {
    const faces = new Uint32Array(global.length / 3);
    for (let t = 0; t < faces.length; t += 1) {
      const list = facesByKey.get(triangleKey(global[t * 3], global[t * 3 + 1], global[t * 3 + 2]));
      faces[t] = list?.length ? list.shift() : FACE_NONE;
    }
    return faces;
  };

  const split = (list, producer) => {
    const buffers = MeshoptClusterizer.buildMeshlets(list, positions, 3, MAX_VERTICES, MAX_TRIANGLES, 0);
    const ids = [];
    for (let m = 0; m < buffers.meshletCount; m += 1) {
      const meshlet = MeshoptClusterizer.extractMeshlet(buffers, m);
      const global = new Uint32Array(meshlet.triangles.length);
      for (let i = 0; i < global.length; i += 1) global[i] = meshlet.vertices[meshlet.triangles[i]];
      if (!global.length) continue;
      ids.push(clusters.push({
        indices: global, producer, consumer: -1, sphere: sphereOf(global, positions),
        ...(producer < 0 ? { faces: facesOf(global) } : {}),
      }) - 1);
    }
    return ids;
  };
  // A cluster's sphere for its group: the sphere of the group it came out
  // of, else its own - so a group's sphere holds those below it.
  const boundOf = (c) => (clusters[c].producer >= 0 ? groups[clusters[c].producer].sphere : clusters[c].sphere);
  const errorOf = (c) => (clusters[c].producer >= 0 ? groups[clusters[c].producer].error : 0);

  // Neighbouring clusters (sharing a vertex position), by up to GROUP_SIZE.
  const partition = (ids) => {
    const byVertex = new Map();
    ids.forEach((c) => {
      for (const v of new Set(Array.from(clusters[c].indices, (index) => remap[index]))) {
        if (!byVertex.has(v)) byVertex.set(v, []);
        byVertex.get(v).push(c);
      }
    });
    const neighbours = new Map(ids.map((c) => [c, new Map()]));
    for (const list of byVertex.values()) {
      if (list.length < 2) continue;
      for (const a of list) for (const b of list) if (a !== b) neighbours.get(a).set(b, (neighbours.get(a).get(b) || 0) + 1);
    }
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    ids.forEach((c) => clusters[c].sphere.slice(0, 3).forEach((value, k) => { min[k] = Math.min(min[k], value); max[k] = Math.max(max[k], value); }));
    const size = [0, 1, 2].map((k) => max[k] - min[k]);
    const order = [...ids].sort((a, b) => morton(clusters[a].sphere, min, size) - morton(clusters[b].sphere, min, size));
    const assigned = new Set();
    const parts = [];
    for (const seed of order) {
      if (assigned.has(seed)) continue;
      const part = [seed];
      assigned.add(seed);
      const score = new Map();
      const absorb = (c) => neighbours.get(c).forEach((shared, n) => { if (!assigned.has(n)) score.set(n, (score.get(n) || 0) + shared); });
      absorb(seed);
      while (part.length < GROUP_SIZE && score.size) {
        let best = -1;
        let bestScore = -1;
        score.forEach((value, n) => { if (value > bestScore) { best = n; bestScore = value; } });
        score.delete(best);
        part.push(best);
        assigned.add(best);
        absorb(best);
      }
      parts.push(part);
    }
    return parts;
  };

  let current = split(indices, -1);
  // Down to one cluster of at most a few dozen triangles.
  const done = () => current.length === 1 && clusters[current[0]].indices.length <= 3 * 32;
  let whole = false;
  for (let round = 0; round < MAX_ROUNDS && !done(); round += 1) {
    const next = [];
    let progress = false;
    // After a round without progress: all that is left, as one group.
    const parts = whole ? [current] : partition(current);
    for (const part of parts) {
      if (part.length < 2 && current.length > 1) {
        next.push(...part);
        continue;
      }
      let count = 0;
      part.forEach((c) => { count += clusters[c].indices.length; });
      const merged = new Uint32Array(count);
      let at = 0;
      part.forEach((c) => { merged.set(clusters[c].indices, at); at += clusters[c].indices.length; });
      const target = Math.max(3, Math.floor(merged.length / 6) * 3);
      let [simplified, error] = MeshoptSimplifier.simplify(merged, positions, 3, target, 3.4e38, ["LockBorder", "Sparse", "ErrorAbsolute", "Permissive"]);
      // The whole of what is left of the mesh, and its border holds it
      // (thin open parts, planks, roof tiles): the border may move too, and
      // parts merge (meshoptimizer's sloppy simplifier, which ignores the
      // topology - a roof of tiles stays a roof, not tiles left out). Its
      // error counts the move, so a gap at the border stays under the
      // pixels the cut allows.
      if ((!simplified.length || simplified.length > merged.length * STALLED) && part.length === current.length) {
        const [sloppy, relative] = MeshoptSimplifier.simplifySloppy(merged, positions, 3, null, target, 3.4e38);
        simplified = sloppy;
        error = relative * meshScale;
      }
      if (!simplified.length || simplified.length > merged.length * STALLED) {
        next.push(...part);
        continue;
      }
      const g = groups.length;
      groups.push({
        error: Math.max(error, ...part.map(errorOf)),
        sphere: mergeSpheres(part.map(boundOf)),
        inputs: part,
        outputs: [],
      });
      part.forEach((c) => { clusters[c].consumer = g; });
      groups[g].outputs = split(simplified, g);
      next.push(...groups[g].outputs);
      progress = true;
    }
    current = next;
    if (!progress) {
      if (whole || current.length < 2) break;
      whole = true;
    } else whole = false;
  }
  return { clusters, groups };
}

// The triangles drawn when every group with an error above `error` is
// refined (a cut the same everywhere: the coarse level's).
export function cutAt({ clusters, groups }, error) {
  return clusters.filter((cluster) => (cluster.consumer < 0 || groups[cluster.consumer].error > error)
    && (cluster.producer < 0 || groups[cluster.producer].error <= error));
}

// How each triangle list's vertex attributes are written in the .onemesh
// (viewer/one/one-clusters.js, "encodings"). parts: [{ attributes: [{ name,
// itemSize, data (Float32Array) }], indices }]. Positions: one grid for
// the whole model (a vertex where two triangle lists meet stays shared),
// `positionBits` over its largest side (default 16) - finer when the
// edges are so short that a step would be more than 1/64 of a typical one;
// normals and tangents: octahedral, `normalBits` 8 (1 byte) or 16;
// texture coordinates: their own range, a step of at most 1/65535 of the
// texture; colours: 8 bits when they are 8-bit values, else 16; anything
// else floats. Returns { attributes: [[...] per part], step }.
export function clusterEncodings(parts, { positionBits, normalBits = 8 } = {}) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  const positionsOf = (part) => part.attributes.find((attribute) => attribute.name === "POSITION").data;
  for (const part of parts) {
    const positions = positionsOf(part);
    for (let i = 0; i < positions.length; i += 3) {
      for (let k = 0; k < 3; k += 1) {
        if (positions[i + k] < min[k]) min[k] = positions[i + k];
        if (positions[i + k] > max[k]) max[k] = positions[i + k];
      }
    }
  }
  const extent = Math.max(0, ...[0, 1, 2].map((k) => max[k] - min[k])) || 1;
  let step;
  if (Number(positionBits) > 0) step = extent / (2 ** Math.min(32, Number(positionBits)) - 1);
  else {
    // A typical edge: the median of the first edges of up to 65536 triangles.
    const edges = [];
    for (const part of parts) {
      const positions = positionsOf(part);
      const every = Math.max(1, Math.floor(parts.reduce((sum, p) => sum + p.indices.length / 3, 0) / 65536));
      for (let t = 0; t < part.indices.length; t += 3 * every) {
        const a = part.indices[t] * 3;
        const b = part.indices[t + 1] * 3;
        const length = Math.hypot(positions[a] - positions[b], positions[a + 1] - positions[b + 1], positions[a + 2] - positions[b + 2]);
        if (length > 0) edges.push(length);
      }
    }
    edges.sort((a, b) => a - b);
    const typical = edges.length ? edges[edges.length >> 1] : extent;
    step = Math.min(extent / 65535, typical / 64);
  }
  // At most 32 bits a coordinate.
  step = Math.max(step, extent / (2 ** 32 - 1));
  const positionBytes = extent / step <= 65535 ? 2 : 4;
  const encodingOf = (attribute) => {
    const { name, itemSize, data } = attribute;
    if (name === "POSITION") return { name, itemSize, encoding: "range", bytes: positionBytes, min: [...min], step: [step, step, step] };
    if ((name === "NORMAL" && itemSize === 3) || (name === "TANGENT" && itemSize === 4)) {
      return { name, itemSize, encoding: "octahedral", bytes: normalBits > 8 ? 2 : 1 };
    }
    if (/^TEXCOORD_\d+$/.test(name)) {
      const low = new Array(itemSize).fill(Infinity);
      const high = new Array(itemSize).fill(-Infinity);
      for (let i = 0; i < data.length; i += itemSize) {
        for (let k = 0; k < itemSize; k += 1) {
          low[k] = Math.min(low[k], data[i + k]);
          high[k] = Math.max(high[k], data[i + k]);
        }
      }
      const ranges = low.map((value, k) => (Number.isFinite(value) ? high[k] - value : 0));
      const steps = ranges.map((range) => (range > 0 ? Math.min(range, 1) / 65535 : 1));
      const wide = ranges.some((range, k) => range / steps[k] > 65535);
      return { name, itemSize, encoding: "range", bytes: wide ? 4 : 2, min: low.map((value) => (Number.isFinite(value) ? value : 0)), step: steps };
    }
    if (/^COLOR_\d+$/.test(name)) {
      const eightBit = data.every((value) => Math.abs(value * 255 - Math.round(value * 255)) < 1e-3);
      return { name, itemSize, encoding: "unorm", bytes: eightBit ? 1 : 2 };
    }
    return { name, itemSize, encoding: "float", bytes: 4 };
  };
  return { attributes: parts.map((part) => part.attributes.map(encodingOf)), step };
}
