import { r as readClustersHeader, c as clusterGraph, a as applyImages, T as THREE_ATTRIBUTE, C as CLUSTER_FIELDS, b as chooseCut, d as decodeCluster, G as GROUP_FIELDS, N as NO_FACE, f as faceLookup } from './one-viewer-Dz4OrgTk.js';
import './main-Fu0t-WeL.js';
import './three-DFOZOE3B.js';
import './feature-icons-CoGosgEy.js';
import './model-extension-CzToYsyW.js';
import './intro-scene-pjir86Ue.js';
import './room-acoustics-Bwk-VQOn.js';
import './_commonjsHelpers-1n8l_yFW.js';
import './slice-stack-HPsHxT3J.js';
import './image-slices-reader-DOIF19sD.js';
import './volume-voxels-CI6ldnye.js';
import './one-signature-BNGbgA6B.js';

// The One (.one4d): a cluster mesh (.onemesh, one-clusters.js) streamed by
// the camera into the meshes of its coarse level (docs/one-format.md,
// "Meshlets"). Every mesh of the coarse GLB whose triangle list has
// clusters (geometry.userData.oneRefine) gets a geometry of its own over
// one vertex pool per triangle list: the pool holds the clusters read so
// far, a slot of maxVertices vertices each; the mesh's index draws the
// cut chosen for it (chooseCut) - each instance of a triangle list its
// own cut, one budget of triangles for all.
//
// Read by range: the clusters no group refines first (one read), then a
// group's inputs (one range each), the most visible first, four reads at a
// time. Clusters not drawn are released, the longest unused first, above
// twice the budget. The full-size textures come after the first clusters.
// Detaching the object stops it.


const DEFAULT_SCREEN_ERROR = 1;
const DEFAULT_MAX_TRIANGLES = 3_000_000;
const CONCURRENT_READS = 4;
// A read takes a whole group's inputs; ranges of neighbouring groups that
// are wanted together merge up to this size.
const MERGE_BYTES = 256 * 1024;
// ... and with gaps of at most this many bytes between them (read too).
const GAP_BYTES = 16 * 1024;
const TICK_MS = 60;

// options: { read(offset, length) -> Promise<Uint8Array> (the .onemesh's
// bytes), three, decoder (MeshoptDecoder, ready), ktx2Loader, log(text),
// screenError, maxTriangles }. Resolves once the first clusters are drawn
// with { header, stats }.

// The GPU array of a .onemesh attribute (its `encoding`, version 2):
// { Type, normalized, scale } - scale: what a decoded float is multiplied
// by (and rounded) to be stored; none for floats. Version 1: floats.
function gpuType({ name, encoding, bytes, min, step, itemSize }) {
  if (encoding === "octahedral") return { Type: Int8Array, normalized: true, scale: 127 };
  if (encoding === "unorm") return bytes === 1 ? { Type: Uint8Array, normalized: true, scale: 255 } : { Type: Uint16Array, normalized: true, scale: 65535 };
  if (encoding === "range" && /^TEXCOORD_/.test(name) && Array.isArray(min) && Array.isArray(step)) {
    const within = min.every((low, k) => low >= 0 && low + step[k] * ((2 ** (8 * bytes)) - 1) <= 1 + 1e-6);
    if (within && itemSize === min.length) return { Type: Uint16Array, normalized: true, scale: 65535 };
  }
  return { Type: Float32Array, normalized: false, scale: 0 };
}

async function attachClusterStream(object, options) {
  const { read, three, decoder, ktx2Loader = null, log = () => {} } = options;
  const screenError = Number(options.screenError) > 0 ? Number(options.screenError) : DEFAULT_SCREEN_ERROR;
  const maxTriangles = Number(options.maxTriangles) > 0 ? Number(options.maxTriangles) : DEFAULT_MAX_TRIANGLES;
  const header = await readClustersHeader(read);
  const graph = clusterGraph(header);
  const t = header.clusters;
  const G = header.groups;
  const { maxVertices, dataOffset, primitives } = header.json;
  const field = (c, k) => t[c * CLUSTER_FIELDS + k];

  // The meshes to stream into.
  const instances = [];
  object.traverse((child) => {
    const id = child.isMesh ? child.geometry?.userData?.oneRefine : undefined;
    if (Number.isInteger(id) && primitives[id]) instances.push({ mesh: child, primitive: id, drawn: [], key: "" });
  });
  if (!instances.length) throw new Error(".onemesh: no mesh of the level before has clusters");

  // The pools: per triangle list, arrays of capacity slots - integers on
  // the GPU where the file's encoding allows without a transform of the
  // mesh (normals and tangents 8-bit, colours as stored, texture
  // coordinates within 0..1 16-bit), floats otherwise. Positions stay
  // floats: integers would need the grid's scale and offset in the mesh's
  // matrix, which picking, annotations and the transform tools read.
  const pools = new Map();
  const poolOf = (primitive) => {
    if (!pools.has(primitive)) {
      const layout = [];
      let offset = 0;
      for (const attribute of primitives[primitive].attributes) {
        layout.push({ name: THREE_ATTRIBUTE[attribute.name] || attribute.name, itemSize: attribute.itemSize, offset, ...gpuType(attribute) });
        offset += attribute.itemSize;
      }
      pools.set(primitive, { layout, stride: offset, capacity: 0, free: [], attributes: null, sphere: null });
    }
    return pools.get(primitive);
  };
  // The sphere holding all of a triangle list: those of its groups, and of
  // the clusters no group made (read later).
  primitives.forEach((_, primitive) => {
    const pool = poolOf(primitive);
    const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (let g = 0; g < header.json.groupCount; g += 1) {
      if (graph.primitiveOf[g] !== primitive) continue;
      const o = g * GROUP_FIELDS;
      for (let k = 0; k < 3; k += 1) {
        box[k] = Math.min(box[k], G[o + 1 + k] - G[o + 4]);
        box[k + 3] = Math.max(box[k + 3], G[o + 1 + k] + G[o + 4]);
      }
    }
    pool.box = box;
  });

  const loaded = new Map(); // cluster -> { slot, indices, primitive, used }
  const isLoaded = (c) => loaded.has(c);
  let loadedTriangles = 0;
  let version = 0;
  let stopped = false;

  // A pool bigger by half again: new arrays, and new geometries for its
  // meshes (the old ones disposed: their GPU buffers go with them).
  const grow = (pool, primitive, needed) => {
    const capacity = Math.max(64, Math.ceil(Math.max(needed, pool.capacity * 1.5)));
    const attributes = pool.layout.map(({ name, itemSize, Type, normalized }, index) => {
      const array = new Type(capacity * maxVertices * itemSize);
      if (pool.attributes) array.set(pool.attributes[index].array);
      const attribute = new three.BufferAttribute(array, itemSize, normalized);
      attribute.setUsage(three.DynamicDrawUsage);
      return { name, attribute };
    });
    for (let slot = capacity - 1; slot >= pool.capacity; slot -= 1) pool.free.push(slot);
    pool.capacity = capacity;
    pool.attributes = attributes.map(({ attribute }) => attribute);
    instances.filter((instance) => instance.primitive === primitive && instance.geometry).forEach((instance) => {
      const previous = instance.geometry;
      instance.geometry = makeGeometry(pool, primitive, previous.index);
      if (instance.mesh.geometry === previous) instance.mesh.geometry = instance.geometry;
      previous.dispose();
    });
  };
  const makeGeometry = (pool, primitive, index = null) => {
    const geometry = new three.BufferGeometry();
    // What the viewer and the tests know it by.
    geometry.userData = { oneRefine: primitive, oneClusters: true };
    pool.layout.forEach(({ name }, i) => geometry.setAttribute(name, pool.attributes[i]));
    if (index) geometry.setIndex(index);
    const [x0, y0, z0, x1, y1, z1] = pool.box;
    if (Number.isFinite(x0)) {
      geometry.boundingBox = new three.Box3(new three.Vector3(x0, y0, z0), new three.Vector3(x1, y1, z1));
      geometry.boundingSphere = geometry.boundingBox.getBoundingSphere(new three.Sphere());
    }
    return geometry;
  };

  const store = (c, data) => {
    if (loaded.has(c)) return;
    const primitive = field(c, 0);
    const pool = poolOf(primitive);
    const { vertices, indices, stride, faces } = decodeCluster(header, c, data, decoder);
    if (!pool.free.length) grow(pool, primitive, pool.capacity + 1);
    const slot = pool.free.pop();
    const count = vertices.length / stride;
    pool.layout.forEach(({ itemSize, offset, scale }, a) => {
      const attribute = pool.attributes[a];
      const base = slot * maxVertices * itemSize;
      const array = attribute.array;
      for (let v = 0; v < count; v += 1) {
        for (let k = 0; k < itemSize; k += 1) {
          const value = vertices[v * stride + offset + k];
          array[base + v * itemSize + k] = scale ? Math.round(value * scale) : value;
        }
      }
      attribute.addUpdateRange(base, count * itemSize);
      attribute.needsUpdate = true;
    });
    loaded.set(c, { slot, indices, primitive, faces, used: 0 });
    loadedTriangles += indices.length / 3;
    version += 1;
  };

  // Reads: [first cluster, last cluster] ranges (contiguous in the file).
  let reading = 0;
  const inFlight = new Set();
  const stats = { requests: 0, bytes: 0, drawnTriangles: 0, loadedClusters: 0, released: 0 };
  const readClusters = async (list, from = Infinity, to = 0) => {
    if (!list.length) return;
    const first = Math.min(from, ...list.map((c) => field(c, 5)));
    const end = Math.max(to, ...list.map((c) => field(c, 5) + field(c, 6)));
    stats.requests += 1;
    stats.bytes += end - first;
    const bytes = await read(dataOffset + first, end - first);
    if (stopped) return;
    for (const c of list) store(c, bytes.subarray(field(c, 5) - first, field(c, 5) - first + field(c, 6)));
  };

  // Clusters drawn by no instance, released the longest unused first.
  const release = (drawnNow) => {
    if (loadedTriangles <= maxTriangles * 2) return;
    const candidates = [...loaded.entries()].filter(([c]) => !drawnNow.has(c) && field(c, 2) !== 0).sort((a, b) => a[1].used - b[1].used);
    for (const [c, entry] of candidates) {
      if (loadedTriangles <= maxTriangles * 1.5) break;
      poolOf(entry.primitive).free.push(entry.slot);
      loaded.delete(c);
      loadedTriangles -= entry.indices.length / 3;
      stats.released += 1;
    }
    version += 1;
  };

  // The index of one instance: its drawn clusters' triangles, in its pool.
  const writeIndex = (instance) => {
    const count = instance.drawn.reduce((sum, c) => sum + loaded.get(c).indices.length, 0);
    let index = instance.geometry.index;
    if (!index || index.array.length < count) {
      const previous = instance.geometry;
      index = new three.BufferAttribute(new Uint32Array(Math.ceil(count * 1.25) + 3), 1);
      index.setUsage(three.DynamicDrawUsage);
      instance.geometry = makeGeometry(poolOf(instance.primitive), instance.primitive, index);
      instance.mesh.geometry = instance.geometry;
      previous.dispose();
    }
    const array = index.array;
    let at = 0;
    // Where each drawn cluster's triangles start: a picked triangle's cluster.
    instance.starts = new Uint32Array(instance.drawn.length);
    instance.drawn.forEach((c, k) => {
      instance.starts[k] = k ? instance.starts[k - 1] + loaded.get(instance.drawn[k - 1]).indices.length / 3 : 0;
    });
    for (const c of instance.drawn) {
      const { slot, indices } = loaded.get(c);
      const base = slot * maxVertices;
      for (let i = 0; i < indices.length; i += 1) array[at + i] = base + indices[i];
      at += indices.length;
    }
    index.clearUpdateRanges();
    index.addUpdateRange(0, at);
    index.needsUpdate = true;
    instance.geometry.setDrawRange(0, at);
  };

  // The cut for the camera, every instance; reads for what it misses.
  const eye = new three.Vector3();
  const centre = new three.Vector3();
  const inverse = new three.Matrix4();
  const frustum = new three.Frustum();
  const projection = new three.Matrix4();
  const sphere = new three.Sphere();
  let lastTick = 0;
  let lastKey = "";
  const tick = (renderer, camera) => {
    if (stopped || !camera?.isCamera) return;
    const now = performance.now();
    const viewHeight = renderer?.domElement?.clientHeight || 1;
    const key = `${camera.matrixWorld.elements.join(",")}|${camera.projectionMatrix.elements.join(",")}|${viewHeight}|${version}`;
    if (key === lastKey || now - lastTick < TICK_MS) return;
    lastTick = now;
    lastKey = key;
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(projection);
    const perspective = camera.isPerspectiveCamera;
    const pixelsPerDistance = perspective ? viewHeight / (2 * Math.tan((camera.fov * Math.PI) / 360)) : 0;
    const views = instances.map((instance) => {
      const { mesh } = instance;
      inverse.copy(mesh.matrixWorld).invert();
      eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inverse);
      const scale = mesh.matrixWorld.getMaxScaleOnAxis();
      const pixelsPerUnit = perspective ? 0 : (viewHeight / ((camera.top - camera.bottom) / camera.zoom)) * scale;
      return {
        primitive: instance.primitive,
        projected: (g) => {
          const o = g * GROUP_FIELDS;
          centre.set(G[o + 1], G[o + 2], G[o + 3]);
          sphere.center.copy(centre).applyMatrix4(mesh.matrixWorld);
          sphere.radius = G[o + 4] * scale;
          if (!frustum.intersectsSphere(sphere)) return 0;
          if (!perspective) return G[o] * pixelsPerUnit;
          const distance = centre.distanceTo(eye) - G[o + 4];
          return distance <= 0 ? Infinity : (G[o] * pixelsPerDistance) / distance;
        },
      };
    });
    const cut = chooseCut(header, graph, { views, threshold: screenError, loaded: isLoaded, budget: maxTriangles });
    const drawnNow = new Set();
    cut.views.forEach((view, i) => {
      const instance = instances[i];
      view.drawn.forEach((c) => {
        drawnNow.add(c);
        loaded.get(c).used = now;
      });
      const changed = view.drawn.length !== instance.drawn.length || view.drawn.some((c, k) => c !== instance.drawn[k]);
      instance.drawn = view.drawn;
      if (changed) writeIndex(instance);
    });
    stats.drawnTriangles = cut.triangles;
    stats.loadedClusters = loaded.size;
    stats.missing = cut.missing.length;
    release(drawnNow);
    // The groups missing, most needed first: their inputs read, nearby
    // ranges together.
    // A group's inputs as a byte range of the cluster data.
    const span = (g) => {
      const list = graph.inputs[g];
      return [Math.min(...list.map((c) => field(c, 5))), Math.max(...list.map((c) => field(c, 5) + field(c, 6)))];
    };
    for (const g of cut.missing) {
      if (reading >= CONCURRENT_READS) break;
      if (inFlight.has(g)) continue;
      // With it, the other groups missing whose ranges lie close (the
      // file keeps a level's groups in space order): one read.
      const batch = [g];
      let [from, to] = span(g);
      for (const other of cut.missing) {
        if (other === g || inFlight.has(other)) continue;
        const [a, b] = span(other);
        const lo = Math.min(from, a);
        const hi = Math.max(to, b);
        if (hi - lo > MERGE_BYTES || (a > to + GAP_BYTES) || (b < from - GAP_BYTES)) continue;
        batch.push(other);
        from = lo;
        to = hi;
      }
      batch.forEach((b) => inFlight.add(b));
      reading += 1;
      // Groups next to each other in the table have their inputs next to
      // each other in the file: one range.
      readClusters(batch.flatMap((b) => graph.inputs[b]).filter((c) => !loaded.has(c)), from, to)
        .catch((error) => log(`a read of clusters failed: ${error?.message || error}`))
        .finally(() => {
          reading -= 1;
          batch.forEach((b) => inFlight.delete(b));
          lastKey = "";
        });
    }
  };

  // The clusters no group refines: drawn first, in place of the coarse level.
  await readClusters(graph.roots);
  for (const instance of instances) {
    const pool = poolOf(instance.primitive);
    if (!pool.attributes) grow(pool, instance.primitive, graph.roots.length + 16);
  }
  const coarse = new Set();
  for (const instance of instances) {
    coarse.add(instance.mesh.geometry);
    instance.drawn = graph.roots.filter((c) => field(c, 0) === instance.primitive);
    instance.geometry = makeGeometry(poolOf(instance.primitive), instance.primitive, null);
    writeIndex(instance);
    instance.mesh.geometry = instance.geometry;
    instance.mesh.onBeforeRender = (renderer, scene, camera) => tick(renderer, camera);
  }
  coarse.forEach((geometry) => geometry.dispose());

  object.userData.oneClusters = stats;
  // Faces of the full mesh, for annotations made on the GLB's faces.
  stats.faces = primitives.some((primitive) => primitive.faces);
  if (stats.faces) attachFaces({ header, graph, instances, loaded, read, decoder, three, field});
  log(`clusters: ${header.json.clusterCount} in ${header.json.groupCount} groups, ${graph.roots.length} drawn first`);

  // The full-size textures, after the first clusters.
  if (header.json.images?.length) {
    Promise.all(header.json.images.map(async (entry) => ({ ...entry, data: await read(dataOffset + entry.offset, entry.length) })))
      .then((images) => (stopped ? 0 : applyImages(object, images, { ktx2Loader })))
      .then((count) => { if (count) log(`clusters: ${count} textures full size`); })
      .catch((error) => log(`the full-size textures failed: ${error?.message || error}`));
  }

  // Stopped once the object leaves the scene.
  let attached = false;
  const watch = setInterval(() => {
    let node = object;
    while (node.parent) node = node.parent;
    if (node.isScene) attached = true;
    else if (attached) {
      stopped = true;
      clearInterval(watch);
    }
  }, 1000);
  return { header, stats };
}

// The faces of the full mesh on each streamed mesh (mesh.userData.oneFaces):
// what the viewer's annotations and face picking (editor/picking.js) use in
// place of the drawn triangles, which change with the camera.
//   fromDrawn(drawnFace) -> the full mesh's face a drawn triangle is, or
//     null when it is a coarser cluster's;
//   resolveHit(drawnFace, localPoint) -> Promise of the full mesh's face
//     at that point: a coarser triangle's finest clusters read for it;
//   vertices(face) -> its three corners (THREE.Vector3, the mesh's space),
//     or null until ensure() has read its cluster;
//   ensure(faces) -> Promise, true when it read clusters for them.
// The finest clusters read for this are kept apart from the drawn ones.
const MAX_HIT_CLUSTERS = 256;
function attachFaces({ header, graph, instances, loaded, read, decoder, three, field }) {
  const { dataOffset } = header.json;
  const lookup = faceLookup(header, read, decoder);
  const decoded = new Map(); // cluster -> Promise of { vertices, indices, stride, faces, byFace }
  const clusterOfFace = new Map(); // `${primitive}:${face}` -> cluster, or -1
  const clusterData = (c) => {
    if (!decoded.has(c)) {
      decoded.set(c, read(dataOffset + field(c, 5), field(c, 6)).then((bytes) => {
        const cluster = decodeCluster(header, c, bytes, decoder);
        cluster.byFace = new Map();
        cluster.faces?.forEach((face, t) => { if (face !== NO_FACE) cluster.byFace.set(face, t); });
        return cluster;
      }));
    }
    return decoded.get(c);
  };
  const ready = new Map(); // cluster -> decoded, once read
  const corners = (cluster, t) => [0, 1, 2].map((k) => {
    const v = cluster.indices[t * 3 + k] * cluster.stride;
    return new three.Vector3(cluster.vertices[v], cluster.vertices[v + 1], cluster.vertices[v + 2]);
  });
  // The finest clusters below a drawn one (made from the inputs of the
  // group it came out of, and so on down).
  const finestBelow = (c) => {
    const out = [];
    const stack = [c];
    while (stack.length && out.length <= MAX_HIT_CLUSTERS) {
      const next = stack.pop();
      const producer = field(next, 1) - 1;
      if (producer < 0) out.push(next);
      else stack.push(...graph.inputs[producer]);
    }
    return out.length > MAX_HIT_CLUSTERS ? null : out;
  };
  const closest = new three.Vector3();
  const triangle = new three.Triangle();

  for (const instance of instances) {
    const { primitive } = instance;
    if (!header.json.primitives[primitive]?.faces) continue;
    const drawnAt = (drawnFace) => {
      const starts = instance.starts;
      if (!starts?.length || !Number.isInteger(drawnFace) || drawnFace < 0) return null;
      let low = 0;
      let high = starts.length - 1;
      while (low < high) {
        const middle = (low + high + 1) >> 1;
        if (starts[middle] <= drawnFace) low = middle;
        else high = middle - 1;
      }
      const c = instance.drawn[low];
      const entry = loaded.get(c);
      const local = drawnFace - starts[low];
      return entry && local < entry.indices.length / 3 ? { c, entry, local } : null;
    };
    const faces = {
      primitive,
      fromDrawn(drawnFace) {
        const at = drawnAt(drawnFace);
        const face = at?.entry.faces?.[at.local];
        return face === undefined || face === NO_FACE ? null : face;
      },
      async resolveHit(drawnFace, localPoint) {
        const direct = faces.fromDrawn(drawnFace);
        if (direct !== null) return direct;
        const at = drawnAt(drawnFace);
        const below = at && localPoint ? finestBelow(at.c) : null;
        if (!below) return null;
        const clusters = await Promise.all(below.map(clusterData));
        let best = null;
        let bestDistance = Infinity;
        clusters.forEach((cluster, k) => {
          ready.set(below[k], cluster);
          cluster.faces?.forEach((face, t) => {
            if (face === NO_FACE) return;
            const [a, b, c] = corners(cluster, t);
            triangle.set(a, b, c).closestPointToPoint(localPoint, closest);
            const distance = closest.distanceToSquared(localPoint);
            if (distance < bestDistance) {
              bestDistance = distance;
              best = face;
            }
          });
          cluster.faces?.forEach((face) => { if (face !== NO_FACE) clusterOfFace.set(`${primitive}:${face}`, below[k]); });
        });
        return best;
      },
      vertices(face) {
        const c = clusterOfFace.get(`${primitive}:${face}`);
        const cluster = c >= 0 ? ready.get(c) : null;
        const t = cluster?.byFace.get(face);
        return t === undefined ? null : corners(cluster, t);
      },
      async ensure(list) {
        const wanted = [...new Set(list)].filter((face) => !clusterOfFace.has(`${primitive}:${face}`));
        if (!wanted.length) return false;
        wanted.forEach((face) => clusterOfFace.set(`${primitive}:${face}`, -1));
        const found = await lookup(primitive, wanted);
        const clusters = [...new Set(found.values())];
        await Promise.all(clusters.map(async (c) => { ready.set(c, await clusterData(c)); }));
        found.forEach((c, face) => clusterOfFace.set(`${primitive}:${face}`, c));
        return clusters.length > 0;
      },
    };
    // Not enumerable: a clone (Object3D.clone copies userData as JSON) is
    // not this mesh's stream.
    Object.defineProperty(instance.mesh.userData, "oneFaces", { value: faces, configurable: true, writable: true, enumerable: false });
  }
}

export { attachClusterStream, gpuType };
//# sourceMappingURL=one-cluster-stream-CWsK8bF-.js.map
