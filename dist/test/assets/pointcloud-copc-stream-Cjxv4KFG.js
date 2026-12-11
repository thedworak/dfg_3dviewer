import { p as preparePointCloudMaterial, d as createLinkedPointMaterial, s as setPointRaycastSkipped, e as syncLinkedPointMaterial, a as core } from './main-CkizrU8w.js';
import { aM as Group, am as BufferGeometry, a9 as BufferAttribute, f1 as Points, ba as PointsMaterial, a1 as Matrix4, du as Box3, V as Vector3, bg as Frustum, Q as Vector2, eS as MathUtils, G as Sphere } from './three-DFOZOE3B.js';
import './feature-icons-BRjeCtQn.js';
import './model-extension-DiDzwKTl.js';
import './intro-scene-pjir86Ue.js';
import './room-acoustics-Bwk-VQOn.js';
import './_commonjsHelpers-1n8l_yFW.js';
import './slice-stack-HPsHxT3J.js';
import './image-slices-reader-DOIF19sD.js';
import './volume-voxels-CI6ldnye.js';

// A COPC point cloud streamed by the camera (copc.io): its octree's nodes
// are read by range and drawn where the view needs them - the root first,
// then, wherever a node's points stand further apart on screen than
// viewer.pointCloud.copcScreenSpacing pixels (default 2), its children,
// nearest and coarsest first - up to viewer.pointCloud.maxPoints points
// shown. Moving the camera asks for more where it looks and lets go of
// what it left: nodes not shown stay in memory, the longest unused given
// up past one and a half budgets. A cloud of a billion points costs what
// the view of it costs.
//
// The levels add up (COPC is additive): a node's points stay drawn under
// its children's. A node's points are sized by the spacing of the finest
// level shown in its place, so a refined area is not covered by the
// coarser points around it.
//
// One Points per node, under the cloud's group, each with its own material
// that follows the cloud's (`proxy`: a Points of the cloud's bounds that
// draws nothing, the one the point cloud panel changes; its colour modes,
// filters and Eye-Dome Lighting are shared, the EDL drawn in one pass for
// all the nodes shown). Decoding in a worker (pointcloud-copc-worker.js;
// on the main thread where none starts).
//
// loadCopcStreamed(url, { name, copc: { blob, offset }, lazPerfWasm })
// resolves, once the root node is in, with { object, done } as
// loadLasPointCloud does (pointcloud-las.js); done resolves when the first
// view's nodes are in.

const DEFAULT_MAX_POINTS = 5_000_000;
const DEFAULT_SCREEN_SPACING = 2;
const DEFAULT_POINT_SIZE = 2;
const CONCURRENT_NODES = 4;
const CACHE_FACTOR = 1.5;

function options() {
  const config = core.CONFIG?.viewer?.pointCloud || {};
  const positive = (value, fallback) => (Number.isFinite(Number(value)) && Number(value) > 0 ? Number(value) : fallback);
  return {
    maxPoints: positive(config.maxPoints, DEFAULT_MAX_POINTS),
    screenSpacing: positive(config.copcScreenSpacing, DEFAULT_SCREEN_SPACING),
    pointSize: positive(config.pointSize, DEFAULT_POINT_SIZE),
  };
}

// The decoder: the worker, else the same service on the main thread.
// request(message) -> Promise of its answer.
function startService() {
  let nextId = 1;
  const waiting = new Map();
  let worker = null;
  let local = null;
  let ready = null;

  const answer = (message) => {
    const id = message.type === "opened" || (message.type === "error" && message.id === "open") ? "open" : message.id;
    const pending = waiting.get(id);
    if (!pending) return;
    waiting.delete(id);
    if (message.type === "error") pending.reject(new Error(message.message));
    else pending.resolve(message);
  };
  const useMainThread = async () => {
    worker?.terminate();
    worker = null;
    const { createCopcService } = await import('./pointcloud-copc-service-BfPPgLJR.js');
    local = createCopcService();
  };

  ready = new Promise((resolve) => {
    try {
      worker = new Worker(new URL(new URL('pointcloud-copc-worker-DkhtfZ-U.js', import.meta.url).href), { type: "module" });
    } catch {
      worker = null;
    }
    if (!worker) {
      useMainThread().then(resolve);
      return;
    }
    let started = false;
    worker.onmessage = (event) => {
      if (event.data?.type === "ready") {
        started = true;
        resolve();
        return;
      }
      answer(event.data);
    };
    worker.onerror = (event) => {
      event.preventDefault?.();
      if (!started) useMainThread().then(resolve);
      else waiting.forEach((pending) => pending.reject(new Error(event.message || "Point cloud worker failed")));
    };
  });

  return {
    async request(message) {
      await ready;
      const id = message.type === "open" ? "open" : nextId++;
      const promise = new Promise((resolve, reject) => waiting.set(id, { resolve, reject }));
      if (worker) worker.postMessage({ ...message, id });
      else local.handle({ ...message, id }).then(([result]) => answer(result));
      return promise;
    },
    get decoder() {
      return worker ? "worker" : "main-thread";
    },
    stop() {
      worker?.terminate();
      worker = null;
      waiting.clear();
    },
  };
}

const keyOf = (depth, x, y, z) => `${depth}-${x}-${y}-${z}`;

// The octree from the hierarchy rows: each node with its cube (in the
// cloud's coordinates, from `center`) and its parent and children.
function buildTree(rows, info, center) {
  const nodes = new Map();
  for (let i = 0; i < rows.length; i += 7) {
    const [depth, x, y, z, offset, byteSize, pointCount] = rows.subarray(i, i + 7);
    const size = (2 * info.halfsize) / 2 ** depth;
    const min = [0, 1, 2].map((axis) => info.center[axis] - info.halfsize + [x, y, z][axis] * size - center[axis]);
    nodes.set(keyOf(depth, x, y, z), {
      key: keyOf(depth, x, y, z),
      depth, offset, byteSize, pointCount,
      center: new Vector3(min[0] + size / 2, min[1] + size / 2, min[2] + size / 2),
      box: new Box3(new Vector3(...min), new Vector3(min[0] + size, min[1] + size, min[2] + size)),
      radius: (size * Math.sqrt(3)) / 2,
      spacing: info.spacing / 2 ** depth,
      parent: null,
      children: [],
      state: pointCount > 0 ? "idle" : "loaded",
      object: null,
      lastUsed: 0,
      sse: 0,
    });
  }
  nodes.forEach((node) => {
    const [depth, x, y, z] = node.key.split("-").map(Number);
    if (depth === 0) return;
    const parent = nodes.get(keyOf(depth - 1, x >> 1, y >> 1, z >> 1));
    if (parent) {
      node.parent = parent;
      parent.children.push(node);
    }
  });
  return nodes;
}

async function loadCopcStreamed(url, { name = "Point cloud", copc = {}, lazPerfWasm = null } = {}) {
  const { maxPoints, screenSpacing, pointSize } = options();
  const service = startService();
  let opened;
  try {
    opened = await service.request({ type: "open", url: copc.blob ? null : url, blob: copc.blob || null, offset: copc.offset || 0, lazPerfWasm });
  } catch (error) {
    service.stop();
    throw error;
  }
  const { header, info, center } = opened;
  const nodes = buildTree(opened.nodes, info, center);
  const root = nodes.get(keyOf(0, 0, 0, 0));
  if (!root) {
    service.stop();
    throw new Error("The COPC file has no root node");
  }

  // ---- The scene ----------------------------------------------------------
  const object = new Group();
  object.name = name;
  const cloud = new Group();
  cloud.name = name;
  // Z up in the file, Y up in the viewer.
  cloud.rotation.x = -Math.PI / 2;
  object.add(cloud);

  const bounds = [header.bounds.min.map((value, axis) => value - center[axis]), header.bounds.max.map((value, axis) => value - center[axis])];
  const proxyGeometry = new BufferGeometry();
  proxyGeometry.setAttribute("position", new BufferAttribute(new Float32Array([...bounds[0], ...bounds[1]]), 3));
  proxyGeometry.setAttribute("color", new BufferAttribute(new Uint8Array(6), 3, true));
  proxyGeometry.setAttribute("intensity", new BufferAttribute(new Uint16Array(2), 1));
  proxyGeometry.setDrawRange(0, 0);
  proxyGeometry.computeBoundingBox();
  proxyGeometry.computeBoundingSphere();
  const proxy = new Points(proxyGeometry, new PointsMaterial({ size: pointSize, sizeAttenuation: false, vertexColors: true }));
  proxy.name = `${name} (bounds)`;
  proxy.frustumCulled = false;
  // First of the cloud: its EDL pass and the choice of nodes come before
  // the nodes are drawn.
  proxy.renderOrder = -1;
  proxy.userData.pointSpacing = info.spacing;
  const material = preparePointCloudMaterial(proxy);
  cloud.add(proxy);

  const stats = {
    totalPoints: header.pointCount,
    loadedPoints: 0,
    skip: 1,
    colorMode: opened.hasColor ? "rgb" : "intensity",
    originOffset: center,
    loading: false,
    decoder: service.decoder,
    streamed: true,
    nodes: nodes.size,
  };
  cloud.userData.pointCloud = stats;
  proxy.userData.pointCloud = stats;

  // ---- Nodes ----------------------------------------------------------------
  const shown = new Set();
  const loaded = new Set();
  let inFlight = 0;
  let frame = 0;
  let dirty = true;
  let stopped = false;
  // The classes of the nodes in memory (the panel's list).
  const classCounts = new Map();
  const listeners = new Set();
  const changed = () => listeners.forEach((listener) => listener());
  let intensityMax = 0;

  const nodeObject = (node, message) => {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(message.positions, 3));
    geometry.setAttribute("color", new BufferAttribute(message.colors || new Uint8Array(message.count * 3), 3, true));
    geometry.setAttribute("intensity", new BufferAttribute(message.intensity, 1));
    geometry.setAttribute("classification", new BufferAttribute(message.classification, 1));
    geometry.boundingSphere = new Sphere(node.center.clone(), node.radius);
    geometry.boundingBox = new Box3().setFromCenterAndSize(node.center, new Vector3().setScalar(node.radius * 2 / Math.sqrt(3)));
    const points = new Points(geometry, createLinkedPointMaterial(material));
    points.name = `${name} ${node.key}`;
    points.userData.copcNode = node.key;
    // Picked on the GPU (pointcloud-picking.js), not by the raycast.
    setPointRaycastSkipped(points);
    points.userData.pointSpacing = node.spacing;
    points.visible = false;
    points.onBeforeRender = () => {
      syncLinkedPointMaterial(points.material, material, node.sizeSpacing / info.spacing);
    };
    return points;
  };

  const countClasses = (classification, sign) => {
    for (let i = 0; i < classification.length; i += 1) {
      const classId = classification[i];
      const count = (classCounts.get(classId) || 0) + sign;
      if (count > 0) classCounts.set(classId, count);
      else classCounts.delete(classId);
    }
  };

  const release = (node) => {
    if (!node.object) return;
    countClasses(node.object.geometry.getAttribute("classification").array, -1);
    cloud.remove(node.object);
    node.object.geometry.dispose();
    node.object.material.dispose();
    node.object.userData.edlDepthMaterial?.dispose();
    node.object = null;
    node.state = "idle";
    loaded.delete(node);
    changed();
  };

  const load = (node) => {
    node.state = "loading";
    inFlight += 1;
    service.request({ type: "node", offset: node.offset, byteSize: node.byteSize, pointCount: node.pointCount })
      .then((message) => {
        if (stopped) return;
        node.object = nodeObject(node, message);
        node.state = "loaded";
        loaded.add(node);
        cloud.add(node.object);
        countClasses(message.classification, 1);
        if (message.intensityMax > intensityMax) {
          intensityMax = message.intensityMax;
          proxyGeometry.getAttribute("intensity").setX(1, intensityMax);
          proxyGeometry.getAttribute("intensity").needsUpdate = true;
        }
        changed();
      })
      .catch((error) => {
        if (stopped) return;
        node.state = "failed";
        console.warn(`[copc] node ${node.key}: ${error.message}`);
      })
      .finally(() => {
        inFlight -= 1;
        dirty = true;
      });
  };

  // ---- Choosing the nodes -----------------------------------------------------
  const frustum = new Frustum();
  const matrix = new Matrix4();
  const lastView = new Matrix4();
  const lastProjection = new Matrix4();
  const sphere = new Sphere();
  const size = new Vector2();

  const choose = (renderer, camera) => {
    cloud.updateWorldMatrix(true, false);
    matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(matrix);
    const scale = cloud.matrixWorld.getMaxScaleOnAxis();
    const height = renderer.getSize(size).y || 1;
    const perspective = camera.isPerspectiveCamera;
    const pixelsPerUnit = perspective
      ? height / (2 * Math.tan(MathUtils.degToRad(camera.fov) / 2))
      : (height * camera.zoom) / (camera.top - camera.bottom);
    // The camera in the cloud's own coordinates (the nodes' boxes).
    const eye = camera.getWorldPosition(new Vector3()).applyMatrix4(new Matrix4().copy(cloud.matrixWorld).invert());
    // Spacing on screen in pixels, from the nearest point of the node's
    // cube; Infinity with the camera inside (then the nearer centre first).
    const onScreen = (node) => {
      sphere.center.copy(node.center).applyMatrix4(cloud.matrixWorld);
      sphere.radius = node.radius * scale;
      node.inView = frustum.intersectsSphere(sphere);
      node.centerDistance = node.center.distanceTo(eye);
      if (!perspective) return node.spacing * scale * pixelsPerUnit;
      const distance = node.box.distanceToPoint(eye) * scale;
      return distance <= 0 ? Infinity : (node.spacing * scale * pixelsPerUnit) / distance;
    };
    const before = (a, b) => a.sse > b.sse || (a.sse === b.sse && a.centerDistance < b.centerDistance);

    frame += 1;
    const chosen = new Set();
    let points = 0;
    root.sse = onScreen(root);
    const queue = [root];
    while (queue.length) {
      // The node whose points stand furthest apart on screen.
      let best = 0;
      for (let i = 1; i < queue.length; i += 1) if (before(queue[i], queue[best])) best = i;
      const node = queue.splice(best, 1)[0];
      if (node !== root && (!node.inView || points + node.pointCount > maxPoints)) continue;
      chosen.add(node);
      node.lastUsed = frame;
      points += node.pointCount;
      if (node.sse <= screenSpacing) continue;
      node.children.forEach((child) => {
        child.sse = onScreen(child);
        queue.push(child);
      });
    }

    // Loads: the parent drawn first, the furthest apart first.
    const due = [...chosen].filter((node) => node.state === "idle" && (!node.parent || node.parent.state === "loaded"));
    due.sort((a, b) => (before(a, b) ? -1 : before(b, a) ? 1 : 0));
    while (inFlight < CONCURRENT_NODES && due.length) load(due.shift());

    // What is drawn, each node's points sized by the finest level shown
    // in its place.
    shown.clear();
    let drawnPoints = 0;
    const byDepth = [...chosen].filter((node) => node.state === "loaded").sort((a, b) => b.depth - a.depth);
    byDepth.forEach((node) => {
      shown.add(node);
      node.finest = node.depth;
      node.children.forEach((child) => {
        if (shown.has(child)) node.finest = Math.max(node.finest, child.finest);
      });
      node.sizeSpacing = info.spacing / 2 ** node.finest;
      drawnPoints += node.pointCount;
    });
    loaded.forEach((node) => {
      if (node.object) node.object.visible = shown.has(node);
    });
    stats.loadedPoints = drawnPoints;

    // Memory: what is not shown goes, the longest unused first.
    let kept = [...loaded].reduce((sum, node) => sum + node.pointCount, 0);
    if (kept > maxPoints * CACHE_FACTOR) {
      const unused = [...loaded].filter((node) => !chosen.has(node)).sort((a, b) => a.lastUsed - b.lastUsed);
      for (const node of unused) {
        if (kept <= maxPoints * CACHE_FACTOR) break;
        kept -= node.pointCount;
        release(node);
      }
    }

    const settled = inFlight === 0 && !due.length && [...chosen].every((node) => node.state !== "loading" && node.state !== "idle");
    return settled;
  };

  // Every frame the cloud is drawn: the nodes chosen again when the camera
  // moved or a node came in.
  const proxyBeforeRender = proxy.onBeforeRender;
  let resolveDone;
  const done = new Promise((resolve) => {
    resolveDone = resolve;
  });
  let settledOnce = false;
  proxy.onBeforeRender = function onBeforeRender(renderer, scene, camera, ...rest) {
    if (!stopped && camera && !camera.userData?.copcIgnore) {
      const moved = !lastView.equals(camera.matrixWorldInverse) || !lastProjection.equals(camera.projectionMatrix);
      if (moved || dirty) {
        lastView.copy(camera.matrixWorldInverse);
        lastProjection.copy(camera.projectionMatrix);
        dirty = false;
        const settled = choose(renderer, camera);
        if (settled && !settledOnce) {
          settledOnce = true;
          resolveDone(stats);
        }
      }
    }
    proxyBeforeRender?.call(this, renderer, scene, camera, ...rest);
  };
  // The EDL depth pass: the nodes drawn.
  proxy.userData.edlMembers = () => [...shown].map((node) => node.object).filter(Boolean);

  // For the point cloud panel (editor/point-cloud-panel.js).
  proxy.userData.copcStream = {
    classCounts: () => new Map(classCounts),
    onChange(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    get shownNodes() {
      return shown.size;
    },
  };

  // Removed from the scene (another model opened): the worker stops.
  let attached = false;
  const watch = setInterval(() => {
    if (object.parent) attached = true;
    else if (attached) {
      stopped = true;
      clearInterval(watch);
      service.stop();
      [...loaded].forEach(release);
    }
  }, 2000);

  // The root before anything is shown: the cloud is there at once.
  await new Promise((resolve, reject) => {
    load(root);
    const wait = setInterval(() => {
      if (root.state === "loaded") {
        clearInterval(wait);
        root.object.visible = true;
        shown.add(root);
        root.sizeSpacing = root.spacing;
        stats.loadedPoints = root.pointCount;
        resolve();
      } else if (root.state === "failed") {
        clearInterval(wait);
        clearInterval(watch);
        service.stop();
        reject(new Error("The point cloud's root node could not be read"));
      }
    }, 20);
  });
  dirty = true;
  return { object, done };
}

export { loadCopcStreamed };
//# sourceMappingURL=pointcloud-copc-stream-CkUFY_cU.js.map
