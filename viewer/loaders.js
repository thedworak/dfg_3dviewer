import { createLogger } from "./log.js";
import THREE from "./init.js";
import { createSectionFillMaterial } from "./editor/section-fill.js";
import { DIRECT_SPECULAR_SCALE } from "./renderer-backend.js";
export const loadDDSLoader = async () => (await import("three/examples/jsm/loaders/DDSLoader.js")).DDSLoader;
export const loadMTLLoader = async () => (await import("three/examples/jsm/loaders/MTLLoader.js")).MTLLoader;
export const loadOBJLoader = async () => (await import("three/examples/jsm/loaders/OBJLoader.js")).OBJLoader;
export const loadFBXLoader = async () => (await import("three/examples/jsm/loaders/FBXLoader.js")).FBXLoader;
export const loadPLYLoader = async () => (await import("three/examples/jsm/loaders/PLYLoader.js")).PLYLoader;
export const loadColladaLoader = async () => (await import("three/examples/jsm/loaders/ColladaLoader.js")).ColladaLoader;
export const loadSTLLoader = async () => (await import("three/examples/jsm/loaders/STLLoader.js")).STLLoader;
export const loadXYZLoader = async () => (await import("three/examples/jsm/loaders/XYZLoader.js")).XYZLoader;
export const loadTDSLoader = async () => (await import("three/examples/jsm/loaders/TDSLoader.js")).TDSLoader;
export const loadPCDLoader = async () => (await import("three/examples/jsm/loaders/PCDLoader.js")).PCDLoader;
export const loadGLTFLoader = async () => (await import("three/examples/jsm/loaders/GLTFLoader.js")).GLTFLoader;
export const loadDRACOLoader = async () => (await import("three/examples/jsm/loaders/DRACOLoader.js")).DRACOLoader;
export const loadKTX2Loader = async () => (await import("three/examples/jsm/loaders/KTX2Loader.js")).KTX2Loader;
export const loadMeshoptDecoder = async () => (await import("three/examples/jsm/libs/meshopt_decoder.module.js")).MeshoptDecoder;
export const loadUSDLoader = async () => (await import("three/examples/jsm/loaders/USDLoader.js")).USDLoader;
export const loadThreeMFLoader = async () => (await import("three/examples/jsm/loaders/3MFLoader.js")).ThreeMFLoader;
export const loadAMFLoader = async () => (await import("three/examples/jsm/loaders/AMFLoader.js")).AMFLoader;
export const loadVRMLLoader = async () => (await import("three/examples/jsm/loaders/VRMLLoader.js")).VRMLLoader;
export const loadKMZLoader = async () => (await import("three/examples/jsm/loaders/KMZLoader.js")).KMZLoader;
export const loadVOXLoader = async () => (await import("three/examples/jsm/loaders/VOXLoader.js")).VOXLoader;
export const loadVOXBuildMesh = async () => (await import("three/examples/jsm/loaders/VOXLoader.js")).buildMesh;
export const loadLWOLoader = async () => (await import("three/examples/jsm/loaders/LWOLoader.js")).LWOLoader;
export const loadIFCLoader = async () => (await import("./js/loaders/IFCLoader.js")).IFCLoader;
export const loadRoomEnvironment = async () => (await import("three/examples/jsm/environments/RoomEnvironment.js")).RoomEnvironment;
// LAS/LAZ parsing (loaders.gl + laz-perf, in a Web Worker) only downloads with the first such file.
export const loadLasPointCloud = async () => (await import("./pointcloud-las.js")).loadLasPointCloud;
// Gaussian splats (Spark) likewise only download with the first splat file.
export const loadSplats = async () => import("./splats.js");
// Volumes (microscope image stacks, worker/lif.py) likewise with the first one.
export const loadVolume = async () => import("./volume.js");
// Audio files: the player and the spectrogram landscape, with the first one.
export const loadAudio = async () => import("./audio.js");
// 2D images, one or a set (image2d.js).
export const loadImage2D = async () => import("./image2d.js");

// The images of a manifest of images (main.js setupManifesto), when the
// model opened is one of them (set.index: which; the first by default);
// taken once. The items carry it as their own `shown` property.
function takeManifestImageSet(modelPath) {
  const set = core.manifestImageSet;
  if (!set) return null;
  const url = new URL(modelPath, window.location.href).href;
  if (url !== set.url) return null;
  core.manifestImageSet = null;
  return Object.assign(set.items, { shown: set.index || 0 });
}
// The One (.one4d) containers (one/one-viewer.js), with the first one.
export const loadOne = async () => import("./one/one-viewer.js");
// The surface volume the worker builds next to an uploaded splat model
// (worker/splat_volume.py); none for a model opened from a File.
const splatVolumeUrl = (modelPath) => (modelPath.startsWith("blob:") ? null : `${new URL(modelPath, window.location.href).href}.light`);

// True for a PLY whose vertices are Gaussians (spherical harmonics colour,
// scales and rotations) or a PlayCanvas compressed splat PLY.
export function isSplatPly(buffer) {
  const bytes = new Uint8Array(buffer, 0, Math.min(buffer.byteLength, 65536));
  const header = new TextDecoder("latin1").decode(bytes);
  const end = header.indexOf("end_header");
  if (!header.startsWith("ply") || end < 0) return false;
  const text = header.slice(0, end);
  const has = (name) => new RegExp(`\\bproperty\\s+\\w+\\s+${name}\\b`).test(text);
  return (has("f_dc_0") && has("scale_0") && has("rot_0")) || has("packed_position");
}
export const loadHDRLoader = async () => (await import("three/examples/jsm/loaders/HDRLoader.js")).HDRLoader;

import { core, StaleModelLoad, isStaleModelLoad } from './core.js';
import {
  fetchSettings,
  presentationMode,
  refreshModelHierarchyAndStats,
  replaceModelSettingsResetObject,
} from "./metadata.js";
import { applyUpAxis, getUpAxis } from "./up-axis.js";
import { modelKindFromExtension } from "./model-kind.js";
import { loadIfcProperties, ifcPropertiesUrlForModel, setIfcModel } from "./ifc-properties.js";
import { reportViewerError, showToast, toastHelper } from "./viewer-utils.js";
import { t } from "./i18n-utils.js";
import { detectTiledFormat, loadTiledModel, releaseTilesCamera } from "./tiles.js";
import { isImageInfoUrl, readImageInfo } from "./IIIF/image-service.js";
import { detectFileUnit } from "./editor/model-units.js";
import { modelNeedsWebGL } from "./renderer-backend.js";
import { maybeShowFirstRunHints } from "./ui/first-run-hints.js";
import { exampleModelEntry, showLoadedModelName } from "./example-models.js";
import { hideAppSplash, onAppModelLoaded } from "./app-hooks.js";

const log = createLogger("loaders");

export var outlineClipping;
let environmentTextureCache = {};
// One KTX2 (Basis Universal) transcoder for the page - it owns a worker pool.
let ktx2LoaderPromise = null;

// The KTX2 loader all glTF loaders share (and the .one4d's refinements).
function sharedKtx2Loader() {
  if (!ktx2LoaderPromise) {
    ktx2LoaderPromise = (async () => {
      const KTX2Loader = await loadKTX2Loader();
      return new KTX2Loader()
        .setTranscoderPath(normalizeWasmPath(`${getModuleAssetBasePath()}/basis/`))
        .detectSupport(core.renderer);
    })();
  }
  return ktx2LoaderPromise;
}

// Decoders for compressed glTF: Draco (KHR_draco_mesh_compression, what
// Blender exports), Meshopt (EXT_meshopt_compression) and KTX2/Basis
// textures (KHR_texture_basisu) - the latter two are what the worker's
// gltfpack step produces (see worker/optimize.py). The KTX2 loader is shared;
// dispose() releases the Draco decoder made for this caller.
async function createGLTFDecoders() {
  const dracoBase = normalizeWasmPath(`${getModuleAssetBasePath()}/draco/gltf/`);
  const DRACOLoader = await loadDRACOLoader();
  const dracoLoader = new DRACOLoader();
  if (ENV_BUILD === 'drupal') {
    dracoLoader.setDecoderConfig({ type: 'js' });
  }
  dracoLoader.setDecoderPath(dracoBase);
  return {
    dracoLoader,
    ktx2Loader: await sharedKtx2Loader(),
    meshoptDecoder: await loadMeshoptDecoder(),
    dispose: () => dracoLoader.dispose(),
  };
}

async function configureGLTFDecoders(loader) {
  const decoders = await createGLTFDecoders();
  loader.setDRACOLoader(decoders.dracoLoader);
  loader.setKTX2Loader(decoders.ktx2Loader);
  loader.setMeshoptDecoder(decoders.meshoptDecoder);
  return decoders.dispose;
}

// A GLB or a self-contained glTF (bytes) as a scene, read with the
// viewer's decoders (Meshopt, Draco, KTX2) and its materials set up as the
// model's: a reconstruction variant added from a file
// (editor/variant-add.js).
export async function loadGLTFObject(data) {
  const loader = await createLoader("glb");
  const disposeDecoders = await configureGLTFDecoders(loader);
  try {
    const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
    const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    const gltf = await loader.parseAsync(buffer, "");
    traverseMesh(gltf.scene);
    return gltf.scene;
  } finally {
    disposeDecoders();
  }
}

// Progressive loading: a lightweight "<name>.preview.glb" next to the model
// (simplified geometry, small textures - written by the worker, see
// worker/optimize.py) is shown first and swapped for the full model once
// that has downloaded. Settings: viewer.progressive.enabled (default true,
// except in the Drupal build, whose pipeline writes no previews - there the
// probe would only add a 404 per model); URL: ?preview=<url> to name the
// preview, ?preview=0 to skip it.
async function resolvePreviewModelUrl(rawModelPath) {
  if (core.PRESENTATION_MODE || core.fileObject.filename.startsWith('blob:')) return null;
  const params = new URLSearchParams(window.location.search);
  const explicit = params.get('preview');
  if (explicit === '0' || explicit === 'false') return null;
  const configured = core.CONFIG?.viewer?.progressive?.enabled;
  const probeByDefault = ENV_BUILD !== 'drupal';
  if (!explicit && (configured === false || (configured !== true && !probeByDefault))) return null;

  let candidate = explicit && explicit !== '1' && explicit !== 'true'
    ? explicit
    : rawModelPath.replace(/\.(glb|gltf)(?=($|[?#]))/i, '.preview.glb');
  if (!candidate || candidate === rawModelPath || /\.preview\.glb/i.test(rawModelPath)) return null;
  if (core.CONFIG.entity?.proxyPath !== undefined) candidate = core.getProxyPath(candidate);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const response = await fetch(candidate, { method: 'HEAD', cache: 'no-cache', signal: controller.signal });
    const type = response.headers.get('content-type') || '';
    // Single-page hosts answer unknown paths with index.html.
    return response.ok && !type.includes('text/html') ? candidate : null;
  } catch (_error) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// A "<name>.levels.one4d" next to the model (written by the worker, see
// worker/one4d_build.py: a coarse level and what refines it, or meshlets
// read as the camera needs them) is opened instead of the GLB and its
// preview: the model shows from the coarse level and is not downloaded
// twice. Settings: viewer.progressive.one4d (default true wherever the
// preview is looked for); URL: ?one4d=0 to skip it. An example of the
// models list (example-models.js) has one only with `levels: true`: the
// others are not looked for (no 404 for each), unless asked for by name
// (?one4d=1, viewer.progressive.one4d: true).
async function resolveSiblingOneUrl(rawModelPath) {
  if (core.PRESENTATION_MODE || core.fileObject.filename.startsWith('blob:')) return null;
  const params = new URLSearchParams(window.location.search);
  const asked = params.get('one4d');
  if (asked === '0' || asked === 'false') return null;
  const progressive = core.CONFIG?.viewer?.progressive || {};
  if (progressive.one4d === false) return null;
  const probeByDefault = ENV_BUILD !== 'drupal';
  if (asked !== '1' && progressive.one4d !== true && (progressive.enabled === false || (progressive.enabled !== true && !probeByDefault))) return null;
  if (params.get('preview') && params.get('preview') !== '1' && params.get('preview') !== 'true') return null;
  if (!/\.(glb|gltf)(?=($|[?#]))/i.test(rawModelPath) || /\.preview\.glb/i.test(rawModelPath)) return null;
  const example = exampleModelEntry(rawModelPath);
  if (example && example.levels !== true && asked !== '1' && progressive.one4d !== true) return null;
  let candidate = rawModelPath.replace(/\.(glb|gltf)(?=($|[?#]))/i, '.levels.one4d');
  if (core.CONFIG.entity?.proxyPath !== undefined) candidate = core.getProxyPath(candidate);

  // Its first bytes, not only whether something answers: a host that
  // answers any path (a page, the GLB itself, an error of a proxy) leaves
  // the GLB the model, not a load error.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const response = await fetch(candidate, { headers: { Range: 'bytes=0-63' }, cache: 'no-cache', signal: controller.signal });
    const type = response.headers.get('content-type') || '';
    if (!response.ok || type.includes('text/html') || !response.body) return null;
    // A server without ranges sends the whole file: only its start is read.
    const reader = response.body.getReader();
    const head = new Uint8Array(64);
    let have = 0;
    while (have < head.length) {
      const { done, value } = await reader.read();
      if (done) break;
      const take = Math.min(value.byteLength, head.length - have);
      head.set(value.subarray(0, take), have);
      have += take;
    }
    reader.cancel().catch(() => {});
    return startsLikeOne(head.subarray(0, have)) ? candidate : null;
  } catch (_error) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// A .one4d's first bytes: a ZIP whose first entry is one.json
// (one/one-container.js isOneContainer, not loaded for this).
function startsLikeOne(bytes) {
  if (bytes.byteLength < 38) return false;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return view.getUint32(0, true) === 0x04034b50 && view.getUint16(26, true) === 8
    && new TextDecoder().decode(bytes.subarray(30, 38)) === 'one.json';
}

// The "Preview · ..." badge over the viewer, for a model shown while a
// better one loads or is still being built (also used by upload-panel.js).
export function showPreviewBadge(text) {
  if (!core.container) return;
  let badge = core.container.querySelector(':scope > .viewer-progressive-badge');
  if (!badge) {
    badge = document.createElement('div');
    badge.className = 'viewer-progressive-badge';
    badge.setAttribute('role', 'status');
    core.container.appendChild(badge);
  }
  badge.textContent = text;
}

export function hidePreviewBadge() {
  core.container?.querySelector(':scope > .viewer-progressive-badge')?.remove();
}

function showProgressiveBadge(percent) {
  showPreviewBadge(Number.isFinite(percent)
    ? t('loadingLog.fullQualityProgress', { percent }, 'Preview · loading full quality {percent}%')
    : t('loadingLog.fullQuality', 'Preview · loading full quality...'));
}

const hideProgressiveBadge = hidePreviewBadge;

// Replaces the preview root with the full model: same root transform (which
// fetchSettings/metadata applied to the preview), fresh materials setup,
// clipping, animations, hierarchy and annotation markers. The camera is left
// where it is.
async function swapInFullModel(previewRoot, fullRoot) {
  const slot = core.mainObject.indexOf(previewRoot);
  if (slot < 0) return false; // another model was loaded meanwhile

  window.Viewer?.clearSelectedFaces?.();
  window.Viewer?.clearHierarchySelection?.();
  window.Viewer?.endFaceAreaSelection?.();

  // The preview's up-axis fix (up-axis.js) lives under its root.
  applyUpAxis(fullRoot, getUpAxis(previewRoot));
  fullRoot.position.copy(previewRoot.position);
  fullRoot.quaternion.copy(previewRoot.quaternion);
  fullRoot.scale.copy(previewRoot.scale);
  fullRoot.updateMatrixWorld(true);
  // The materials edited on the preview go on with the full model.
  const materialEdits = window.Viewer?.getMaterialOverridesForPersistence?.() || [];
  traverseMesh(fullRoot);
  window.Viewer?.applySavedMaterials?.(materialEdits);

  core.scene.remove(previewRoot);
  core.scene.add(fullRoot);
  core.mainObject[slot] = fullRoot;
  const helperIndex = core.helperObjects.indexOf(previewRoot);
  if (helperIndex >= 0) core.helperObjects[helperIndex] = fullRoot;
  if (core.transformControl?.object === previewRoot) core.transformControl.attach(fullRoot);
  replaceModelSettingsResetObject(previewRoot, fullRoot);

  if (core.outlineClipping) {
    const wasVisible = core.outlineClipping.visible;
    core.scene.remove(core.outlineClipping);
    core.outlineClipping = prepareOutlineClipping(fullRoot);
    core.outlineClipping.visible = wasVisible;
    core.scene.add(core.outlineClipping);
  }

  window.Viewer?.setupModelAnimations?.(fullRoot);
  // A .one4d's scene shown: only the parts it paints (one/one-viewer.js).
  window.Viewer?.applyOneSceneVisibility?.();
  window.Viewer?.setupPointCloudControls?.(fullRoot);
  window.Viewer?.refreshClippingForModel?.(fullRoot);
  refreshModelHierarchyAndStats(fullRoot);
  window.Viewer?.disposeFacePickCache?.();
  window.Viewer?.disposeObjectResources?.(previewRoot);
  // Face indices of annotations refer to the full model's triangles.
  window.Viewer?.refreshAnnotationPOIs?.();
  // The look set on the preview (a manifest's shading mode, wireframe, the
  // Level of Certainty view) goes on with the full model.
  window.Viewer?.applyShadingMode?.();
  markEnvironmentMaterialsDirty(fullRoot);
  // The preview was lighter (editor/performance.js).
  window.Viewer?.assessModelWeight?.();
  return true;
}

const loaderMap = {
  gltf: loadGLTFLoader,
  glb: loadGLTFLoader,
  obj: loadOBJLoader,
  fbx: loadFBXLoader,
  ply: loadPLYLoader,
  stl: loadSTLLoader,
  dae: loadColladaLoader,
  xyz: loadXYZLoader,
  '3ds': loadTDSLoader,
  pcd: loadPCDLoader,
  usd: loadUSDLoader,
  usda: loadUSDLoader,
  usdc: loadUSDLoader,
  usdz: loadUSDLoader,
  '3mf': loadThreeMFLoader,
  amf: loadAMFLoader,
  wrl: loadVRMLLoader,
  kmz: loadKMZLoader,
  vox: loadVOXLoader,
  lwo: loadLWOLoader,
  ifc: loadIFCLoader
};

async function createLoader(ext) {

  const loadLoader = loaderMap[ext];

  if (!loadLoader) {
    throw new Error(`Unsupported format: ${ext}`);
  }

  const LoaderClass = await loadLoader();
  return new LoaderClass();
}

const ENV_BUILD = __BUILD__;
const MODULES_PATH = __MODULES_PATH__;
const ENV_SUBDIR = __ENV_SUBDIR__;
log.details("Build paths", { build: ENV_BUILD, "modules path": MODULES_PATH, "env subdir": ENV_SUBDIR });

function normalizeWasmPath(path) {
  if (typeof window === 'undefined' || !path) return path;
  let normalized = path.trim();

  // Force secure scheme for explicit http resources
  if (normalized.startsWith('http://')) {
    normalized = 'https://' + normalized.slice('http://'.length);
  } else if (normalized.startsWith('//')) {
    normalized = `${window.location.protocol}${normalized}`;
  } else if (normalized.startsWith('/')) {
    normalized = `${window.location.protocol}//${window.location.host}${normalized}`;
  } else if (!/^[a-zA-Z][\w+-.]*:/.test(normalized)) {
    normalized = new URL(normalized, window.location.href).href;
  }

  // Normalize duplicate slashes while keeping protocol separator intact
  try {
    const url = new URL(normalized);
    url.pathname = url.pathname.replace(/\/\/{2,}/g, '/');
    normalized = url.href;
  } catch (err) {
    normalized = normalized.replace(/\/\/{2,}/g, '/');
  }

  return normalized;
}

function sanitizeModuleAssetBasePath(input) {
  if (!input || typeof input !== 'string') {
    return '';
  }

  let basePath = input.trim().replace(/\/$/, '');

  if (!basePath) {
    return '';
  }

  if (/^[a-zA-Z][\w+-.]*:\/\//.test(basePath)) {
    try {
      const url = new URL(basePath);
      const hostSegment = `/${url.host}`;

      if (url.pathname.startsWith(hostSegment)) {
        url.pathname = url.pathname.slice(hostSegment.length) || '/';
      }

      url.pathname = url.pathname.replace(/\/\/{2,}/g, '/');
      return url.href.replace(/\/$/, '');
    } catch (_err) {
      return basePath;
    }
  }

  if (/^[^\/]+\.[^\/]+\/.+/.test(basePath)) {
    const parts = basePath.split('/');
    const host = parts.shift();
    const remainder = `/${parts.join('/')}`.replace(/\/\/{2,}/g, '/');

    if (
      host &&
      typeof window !== 'undefined' &&
      (host === window.location.host || /^\w[\w.-]*\.[a-z]{2,}$/i.test(host))
    ) {
      return remainder.replace(/\/$/, '');
    }
  }

  if (/^\/[^\/]+\.[^\/]+\/.+/.test(basePath)) {
    const parts = basePath.split('/').filter(Boolean);
    const host = parts.shift();
    const remainder = `/${parts.join('/')}`.replace(/\/\/{2,}/g, '/');

    if (
      host &&
      typeof window !== 'undefined' &&
      (host === window.location.host || /^\w[\w.-]*\.[a-z]{2,}$/i.test(host))
    ) {
      return remainder.replace(/\/$/, '');
    }
  }

  return basePath.replace(/\/\/{2,}/g, '/');
}

function prepareOutlineClipping(_object) {
  core.outlineClipping = _object.clone(true);
  // Only the geometry: a model's own lights and cameras (glTF) would light
  // the scene twice once the section outline is shown.
  const extras = [];
  core.outlineClipping.traverse((child) => {
    if (child.isLight || child.isCamera) extras.push(child);
    // A volume's box is not its surface: no fill for it (volume.js, where
    // the planes cut the rays instead).
    else if (child.isMesh && child.userData?.isVolume) extras.push(child);
    // Points have no cut faces to fill: a copy would draw the cloud twice
    // while a section is on (and a streamed cloud's copy would stay as it
    // was when copied, pointcloud-copc-stream.js).
    else if (child.isPoints) extras.push(child);
  });
  extras.forEach((child) => child.removeFromParent());
  // The cut faces: a neutral dark fill (an architect's poché) by default,
  // the cutting plane's colour on request (editor/clipping.js, which finds
  // this material in userData.fillMaterial).
  var gutsMaterial = createSectionFillMaterial({
    color: 0x2f3034,
    side: THREE.BackSide,
    clippingPlanes: core.PRESENTATION_MODE ? [] : (core.activeClippingPlanes || []),
    clipShadows: true,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });

  core.outlineClipping.traverse(function (child) {
    if (child.type == "Mesh" || child.type == "Object3D") {
      child.material = gutsMaterial;
    }
  });
  core.outlineClipping.userData.fillMaterial = gutsMaterial;
  core.outlineClipping.visible = false;
  window.Viewer?.applyClippingFillStyle?.();
  return core.outlineClipping;
}

function setupSingleMaterial(materials, material) {
  if (material.map) {
    material.map.anisotropy = 16;
    material.map.colorSpace = THREE.SRGBColorSpace;
  }
  material.envMapIntensity = 0.76;
  material.roughness = Math.min(material.roughness * 1.35, 1);
  material.clipShadows = true;
  // Built two-sided on purpose (an audio file's landscape, audio.js): kept.
  if (!material.userData?.keepSide) material.side = core.PRESENTATION_MODE ? THREE.DoubleSide : THREE.FrontSide;
  material.clippingPlanes = core.PRESENTATION_MODE ? [] : (core.activeClippingPlanes || []);
  //material.clipIntersection = false;
  // The direct specular light scaled down (the WebGPU renderer's lighting
  // model does the same, renderer-backend.js): every direct light has been
  // added once lights_fragment_begin is through, the environment's comes
  // after. The shader still has its #includes here.
  material.onBeforeCompile = (shader) => {
    if (!material.isMeshStandardMaterial) return;
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <lights_fragment_begin>",
      `#include <lights_fragment_begin>\n\treflectedLight.directSpecular *= ${DIRECT_SPECULAR_SCALE.toFixed(4)};`
    );
  };

  material.needsUpdate = true;
  if (material.name === "") material.name = material.uuid;
  var newMaterial = { name: material.name, uuid: material.uuid };
  if (!materials.some((item) => item.uuid === newMaterial.uuid)) materials.push(newMaterial);
}

function setupMaterials(_object) {
  var materials = [];
  // A volume's ray-marching shader draws its back faces and casts no shadow.
  if (_object.isMesh && !_object.userData?.isVolume) {
    _object.castShadow = true;
    _object.receiveShadow = true;
    if (
      _object.geometry &&
      typeof _object.geometry.computeVertexNormals === "function" &&
      !_object.geometry.getAttribute?.("normal")
    ) {
      _object.geometry.computeVertexNormals();
    }
    if (_object.material.isMaterial) {
      setupSingleMaterial(materials, _object.material);
    } else if (Array.isArray(_object.material)) {
      _object.material.forEach((material) =>
        setupSingleMaterial(materials, material)
      );
    }
  }
  return materials;
}

function getMaterialByID(_object, _uuid) {
  var _material;
  _object.traverse(function (child) {
    if (
      child.isMesh &&
      child.material.isMaterial &&
      child.material.uuid === _uuid
    ) {
      _material = child.material;
    }
  });
  return _material;
}

function traverseMesh(object) {
  setupMaterials(object);

  object.traverse(function (child) {
    setupMaterials(child);
  });

  if (window.Viewer?.initializeMaterialsEditor && core.PRESENTATION_MODE !== true) {
    window.Viewer.initializeMaterialsEditor(object);
  }
}

function getEnvironmentTextureForPreset(renderer, preset = "neutral") {
  if (!renderer) return Promise.resolve(null);

  core.scene.environmentIntensity = core.environmentMapIntensity || 0.5;
  
  // Initialize cache for this preset if not exists
  if (!environmentTextureCache[preset]) {
    environmentTextureCache[preset] = (async () => {
      // The WebGPU renderer has a PMREM generator of its own (renderer-backend.js).
      const PMREMGenerator = core.rendererBackend === "webgpu" ? core.threeWebGPU.PMREMGenerator : THREE.PMREMGenerator;
      const pmrem = new PMREMGenerator(renderer);
      try {
        if (preset === "studio") {
          // Studio uses RoomEnvironment
          const TempRoomEnvironment = await loadRoomEnvironment();
          const room = new TempRoomEnvironment();
          try {
            return pmrem.fromScene(room).texture;
          } finally {
            room.dispose();
          }
        } else if (preset === "neutral" || preset === "sunny" || preset === "goldenHour") {
          // Load HDR map for other presets
          const HDRLoader = await loadHDRLoader();
          const loader = new HDRLoader();
          const baseModulePath = getModuleAssetBasePath() || '/assets';
          const mapFilename = preset === "goldenHour" ? "golden_hour.hdr" : `${preset}.hdr`;
          // The lightweight viewer loads the 256x128 copies in maps/lite/
          // (scripts/downscale-hdr.py): ~100 KB instead of ~1.4 MB each.
          // They light the model the same; only mirror-like surfaces show
          // a softer reflection.
          const mapDir = core.isLightweight ? "maps/lite" : "maps";
          const mapUrl = `${baseModulePath.replace(/\/$/, '')}/${mapDir}/${mapFilename}`;
          
          const texture = await new Promise((resolve, reject) => {
            loader.load(mapUrl, resolve, undefined, reject);
          });
          texture.mapping = THREE.EquirectangularReflectionMapping;
          try {
            return pmrem.fromEquirectangular(texture).texture;
          } finally {
            // The PMREM is a render target of its own; the source is not kept.
            texture.dispose();
          }
        }
        return null;
      } finally {
        pmrem.dispose();
      }
    })();
  }
  
  return environmentTextureCache[preset];
}

function getEnvironmentTexture(renderer) {
  // Legacy function for backwards compatibility
  return getEnvironmentTextureForPreset(renderer, "neutral");
}

// A preset's environment texture (made once, cached), without switching the
// scene to it: the comparison (editor/compare.js) shows it on one side only.
export function loadEnvironmentTexture(preset) {
  if (!core.scene || !core.renderer) return Promise.resolve(null);
  // getEnvironmentTextureForPreset sets the scene's intensity; kept as it was.
  const intensity = core.scene.environmentIntensity;
  const texture = getEnvironmentTextureForPreset(core.renderer, preset);
  core.scene.environmentIntensity = intensity;
  return texture;
}

function markEnvironmentMaterialsDirty(root) {
  root?.traverse?.((child) => {
    const materials = child?.material
      ? (Array.isArray(child.material) ? child.material : [child.material])
      : [];
    materials.forEach((material) => {
      if (material?.isMeshStandardMaterial || material?.isMeshPhysicalMaterial) {
        material.needsUpdate = true;
      }
    });
  });
}

// The environment map shown behind the model (environmentMap.background):
// the preset's own picture - the HDR file, at the lightweight viewer's size
// there; the studio preset's room as made for the lighting - blurred by
// core.environmentBackgroundBlur (0-1). Independent of the lighting being
// on. What the scene had behind it before comes back when switched off,
// and stays what a saved manifest gives as its background colour.
const environmentBackgroundCache = {};
const environmentBackground = { texture: null, saved: null, token: 0 };

function loadEnvironmentBackground(preset) {
  if (!environmentBackgroundCache[preset]) {
    environmentBackgroundCache[preset] = (async () => {
      if (preset === "neutral" || preset === "sunny" || preset === "goldenHour") {
        const HDRLoader = await loadHDRLoader();
        const baseModulePath = getModuleAssetBasePath() || "/assets";
        const mapFilename = preset === "goldenHour" ? "golden_hour.hdr" : `${preset}.hdr`;
        const mapDir = core.isLightweight ? "maps/lite" : "maps";
        const texture = await new HDRLoader().loadAsync(`${baseModulePath.replace(/\/$/, "")}/${mapDir}/${mapFilename}`);
        texture.mapping = THREE.EquirectangularReflectionMapping;
        return texture;
      }
      return loadEnvironmentTexture(preset);
    })().catch((error) => {
      delete environmentBackgroundCache[preset];
      throw error;
    });
  }
  return environmentBackgroundCache[preset];
}

export function isEnvironmentBackgroundShown() {
  return Boolean(environmentBackground.texture && core.scene?.background === environmentBackground.texture);
}

// The scene's background as if the environment were not shown behind it.
export function sceneBackgroundUnderEnvironment() {
  return isEnvironmentBackgroundShown() ? environmentBackground.saved : core.scene?.background ?? null;
}

export async function syncEnvironmentBackground() {
  const scene = core.scene;
  if (!scene) return;
  const token = ++environmentBackground.token;
  if (core.environmentBackground !== true) {
    if (isEnvironmentBackgroundShown()) scene.background = environmentBackground.saved;
    environmentBackground.texture = null;
    environmentBackground.saved = null;
    scene.backgroundBlurriness = 0;
    return;
  }
  const preset = core.environmentMapPreset || window.viewer?.environmentMapPreset || "neutral";
  let texture = null;
  try {
    texture = await loadEnvironmentBackground(preset);
  } catch (error) {
    console.warn("Environment background failed", error);
  }
  if (token !== environmentBackground.token || !texture || core.scene !== scene) return;
  if (!isEnvironmentBackgroundShown()) environmentBackground.saved = scene.background;
  environmentBackground.texture = texture;
  scene.background = texture;
  scene.backgroundBlurriness = environmentBackgroundBlurriness(texture);
}

// The blur asked for; a little at least for a map made for lighting only
// (the studio's), whose pixels show when sharp.
export function environmentBackgroundBlurriness(texture = environmentBackground.texture) {
  const blur = Number(core.environmentBackgroundBlur);
  const value = Number.isFinite(blur) ? Math.min(1, Math.max(0, blur)) : 0;
  return texture?.mapping === THREE.CubeUVReflectionMapping ? Math.max(value, 0.05) : value;
}

export async function syncSceneEnvironment(enabled = true, preset = null) {
  if (!core.scene) return;
  
  // Use provided preset or fall back to viewer's preset, then neutral
  const effectivePreset = preset || window.viewer?.environmentMapPreset || "neutral";
  
  if (enabled) {
    core.scene.environment = await getEnvironmentTextureForPreset(core.renderer, effectivePreset);
    if (core.scene.environmentIntensity === 0) {
      core.scene.environmentIntensity = 0.5;
    }
  } else {
    core.scene.environment = null;
    core.scene.environmentIntensity = 0;
  }
  
  markEnvironmentMaterialsDirty(core.scene);
}

function reportLoadError(error, context = "") {
  const message = reportViewerError(error, {
    context,
    consoleLabel: "Viewer load error:",
  });
  core.circle?.complete?.(1200, { failed: true });
  if (typeof core.EXIT_CODE !== "undefined") core.EXIT_CODE = 1;
  return message;
}

// A directly loaded LAS/LAZ cloud (pointcloud-las.js) once all its points
// are in: the point cloud panel (it waits for the whole cloud), the stats.
function finishPointCloudLoading(root, done) {
  done
    .then((info) => {
      if (!root.parent) return;
      window.Viewer?.setupPointCloudControls?.(root);
      refreshModelHierarchyAndStats(root);
      toastHelper("pointCloudLoaded", "success", { count: info.loadedPoints.toLocaleString() });
    })
    .catch((error) => {
      if (!root.parent) return;
      // A broken download: the points that came in stay.
      root.traverse((child) => {
        if (child.userData.pointCloud) child.userData.pointCloud.loading = false;
      });
      window.Viewer?.setupPointCloudControls?.(root);
      reportViewerError(error, { context: "Point cloud loading stopped", consoleLabel: "Viewer load error:" });
      toastHelper("pointCloudIncomplete", "warning");
    })
    .finally(() => {
      if (core.progressiveLoad?.pointCloud !== root) return;
      core.progressiveLoad = null;
      window.viewer.fullModelLoaded = true;
    });
}

// The armillary sphere in the middle of the viewer while the model loads
// (ui/armillary-loader.js): built of faces for surface models, of points
// flying in for point clouds and Gaussian splats, of voxel layers for
// volumes (and the images of a .zip read as a scan's slices), with a ring of
// spectrum bars for sound, pixelated and sharpening for 2D images (and IIIF
// image services).
// viewer.loadingFigure: false in the settings leaves only the progress bar.
function loadingFigureStyle(modelPath) {
  if (core.CONFIG?.viewer?.loadingFigure === false) return null;
  if (isImageInfoUrl(core.fileObject?.filename || "")) return "image";
  const kind = modelKindFromExtension(core.fileObject?.extension);
  if (kind === "mesh" || kind === "bim") return "mesh";
  if (kind === "pointcloud" || kind === "splats") return "points";
  if (kind === "volume") return "voxels";
  if (kind === "audio") return "audio";
  const file = core.localFiles?.get(modelPath);
  if (kind === "image") {
    return file && core.archiveFiles?.includes(file) && core.archiveImageMode === "slices" ? "voxels" : "image";
  }
  return null;
}

export async function loadModel() {
  // The scene this model is for: when it has been reset meanwhile (another
  // manifest or model opened), the model is dropped on arrival.
  const generation = core.modelLoadGeneration;
  core.loadingLog?.start?.();
  // A point cloud still filling in belongs to the model being replaced.
  if (core.progressiveLoad?.pointCloud) core.progressiveLoad = null;
  let modelPath = core.fileObject.filename.startsWith('blob:') ? core.fileObject.filename : core.fileObject.path + core.fileObject.filename;
  if (core.CONFIG.entity.proxyPath !== undefined && !core.fileObject.filename.startsWith('blob:')) {
    modelPath = core.getProxyPath(modelPath, core.CONFIG, core.fileObject);
  }
  // Shown from the start, not only from the first download progress: loaders
  // that report none (3D Tiles, Potree, ...) move it by their stages.
  core.circle?.reset?.();
  core.circle?.show?.({ figure: loadingFigureStyle(modelPath) });

  function loadAsync(loader, url, progressHandler = onProgress) {
    return new Promise((resolve, reject) => {
      loader.load(url, resolve, progressHandler, reject);
    });
  }

  function updateLoadingStage(stageKey, progressValue = null) {
    core.circle?.setStage?.(stageKey, progressValue);
    core.loadingLog?.setStage?.(stageKey, progressValue);
  }

  // A model that arrived for a scene no longer shown: released, and the load
  // ends quietly - the newer one owns the scene, the camera and the progress.
  function dropIfStale(object) {
    if (!isStaleModelLoad(generation)) return;
    (Array.isArray(object) ? object : [object]).forEach((root) => window.Viewer?.disposeObjectResources?.(root));
    throw new StaleModelLoad();
  }

  async function afterLoad({ object }) {
    if (object === null || typeof object === "undefined") {
      throw new Error("Loaded object is null or undefined.");
    }
    dropIfStale(object);
    // For the settings' camera (metadata.js, handleMetadataResponse).
    (Array.isArray(object) ? object : [object]).forEach((root) => {
      if (root?.userData) root.userData.modelLoadGeneration = generation;
    });
    updateLoadingStage("loadingLog.loadingTextures", 99);

    // The file's own unit (for measurements) - read before the reset below,
    // which drops the root scale COLLADA and USD keep their unit in. The
    // first model of a scene decides.
    if (!(core.objectsConfig?.index > 0)) {
      window.Viewer.detectedModelUnitMeters = await detectFileUnit(
        object,
        core.fileObject.extension,
        modelPath
      );
      dropIfStale(object);
    }

    // Keep authoring transforms in presentation mode to avoid collapsing model parts.
    // Tiled models keep the transform that centres/orients them (tiles.js).
    if (!core.PRESENTATION_MODE && !object.userData?.isTiledModel) {
      // Reset transform to ensure consistent positioning
      if (Array.isArray(object)) {
        object.forEach(obj => {
          obj.position.set(0, 0, 0);
          obj.rotation.set(0, 0, 0);
          obj.scale.set(1, 1, 1);
          obj.updateMatrixWorld(true);
        });
      } else {
        object.position.set(0, 0, 0);
        object.rotation.set(0, 0, 0);
        object.scale.set(1, 1, 1);
        object.updateMatrixWorld(true);
      }
    }
    // Stops the hint's sweep of the previous model, for tiled models too:
    // it orbits the camera around the pose it started from, and while it
    // runs the camera's fly-in to the new model is held - a streamed cloud
    // was left seen from the old model's close-up.
    if (!core.PRESENTATION_MODE && core.handHint) core.handHint.hidden = true;

    updateLoadingStage("loadingLog.preparingGeometry", 99);
    traverseMesh(object);

    if (!core.PRESENTATION_MODE) {
      const isArchiveDerivedPath = /\/[^/]+_(ZIP|RAR|TAR|XZ|GZ)\/gltf\/$/i.test(core.fileObject.path);
      if (!isArchiveDerivedPath) {
        if (core.fileObject.extension.toLowerCase() === "gltf" || core.fileObject.extension.toLowerCase() === "glb") {
          core.fileObject.path = core.fileObject.path.replace("/gltf/", "/");
        } else {
          core.fileObject.path = core.fileObject.path.replace("gltf/", "");
        }
      }
      updateLoadingStage("loadingLog.fetchingMetadata", 99);
      await fetchSettings(object);
      dropIfStale(object);
      loadIfcProperties(ifcPropertiesUrlForModel(modelPath));

      updateLoadingStage("loadingLog.settingUpMaterials", 99);
      // A streamed (tiled) model's meshes change with the level of detail;
      // a cloned section outline would only show the tiles loaded now.
      // Gaussian splats have no surface to fill (and a cloned SplatMesh
      // would be an empty second one): splats.js cuts them itself.
      core.outlineClipping = object.userData?.isTiledModel || object.userData?.isGaussianSplats
        ? new THREE.Group()
        : prepareOutlineClipping(object);
      if (Array.isArray(object)) {
        core.helperObjects.push(object[0]);
      } else {
        core.helperObjects.push(object);
      }
      core.scene.add(core.outlineClipping);
    } else {
      updateLoadingStage("loadingLog.settingUpMaterials", 99);
      presentationMode(object, null).catch(error => {
        reportLoadError(error, "Presentation mode setup failed");
        showToast("toasts.presentationModeError", "error");
      });
    }
    // Loaded once the model is the viewer's (helperObjects), its saved
    // settings applied: not before, while they are still fetched.
    window.viewer.modelLoaded = true;

    updateLoadingStage("loadingLog.settingUpLighting", 99);
    if (Array.isArray(object)) {
      object.forEach(o => core.scene.add(o));
    } else {
      core.scene.add(object);
    }
    core.mainObject.push(object);
    window.Viewer?.setupModelAnimations?.(object);
    window.Viewer?.setupPointCloudControls?.(object);
    window.Viewer?.setupVolumeControls?.(object);
    window.Viewer?.setupAudioControls?.(object);
    window.Viewer?.setupImageControls?.(object);
    window.Viewer?.refreshClippingForModel?.(object);

    updateLoadingStage("loadingLog.compilingShaders", 99);
    await syncSceneEnvironment(core.environmentMapEnabled !== false);
  }

  async function loadOBJWithMTL() {
    const DDSLoader = await loadDDSLoader();
    const MTLLoader = await loadMTLLoader();
    const OBJLoader = await loadOBJLoader();
    const manager = new THREE.LoadingManager();
    manager.onLoad = () => toastHelper("objLoaded", "success");
    manager.addHandler(/\.dds$/i, new DDSLoader());

    const basename = core.fileObject.filename.replace(/\.[^/.]+$/, "");
    const filename = core.fileObject.filename;

    if (!core.CONFIG.noMTL) {
      try {
        const materials = await new Promise((resolve, reject) => {
          new MTLLoader(manager)
          .setPath(core.fileObject.path)
          .load(basename + ".mtl", resolve, undefined, reject);
        });
        materials.preload();

        const obj = await new Promise((resolve, reject) => {
          new OBJLoader(manager)
          .setMaterials(materials)
          .setPath(core.fileObject.path)
          .load(filename, resolve, onProgress, reject);
        });

        obj.position.set(0, 0, 0);
        return obj;
      } catch (error) {
        core.CONFIG.noMTL = true;
        toastHelper("mtlLoadError", "error");
        console.warn("MTL load failed, falling back to OBJ-only load.", error);
      }
    }

  const obj = await new Promise((resolve, reject) => {
      new OBJLoader()
      .setPath(core.fileObject.path)
      .load(filename, resolve, onProgress, reject);
    });

    obj.position.set(0, 0, 0);
    return obj;
  }

  function normalizePath(path) {
    if (!path || typeof path !== 'string') {
      return path;
    }

    if (/^[a-zA-Z][\w+-.]*:\/\//.test(path)) {
      try {
        const url = new URL(path);
        url.pathname = url.pathname.replace(/\/{2,}/g, '/');
        return url.href;
      } catch (_err) {
        return path;
      }
    }

    return path.replace(/\/{2,}/g, '/');
  }

  async function resolveIfcWasmPath(basePath) {
    const candidates = [
      normalizePath(basePath.replace(/\/$/, '') + '/ifc/'),
      normalizePath(basePath.replace(/\/$/, '') + '/ifc'),
    ];

    for (const candidate of candidates) {
      const wasmUrl = candidate.replace(/\/$/, '') + '/web-ifc.wasm';
      try {
        const res = await fetch(wasmUrl, { method: 'HEAD', cache: 'no-store' });
        if (res.ok) {
          return candidate;
        }
      } catch (err) {
        // ignored, try next candidate
      }
    }
    return null;
  }

  function getGLTFModelPath() {
    const rawPath = core.fileObject.filename.startsWith('blob:')
      ? core.fileObject.filename
      : core.fileObject.path + core.fileObject.basename + "." + core.fileObject.extension;
    const proxied = core.CONFIG.entity.proxyPath !== undefined && !core.fileObject.filename.startsWith('blob:')
      ? core.getProxyPath(rawPath)
      : rawPath;
    return { rawPath, url: proxied };
  }

  async function loadGLTFModel(url, progressHandler = progressLoaderHandler) {
    const loader = await createLoader("glb");
    const disposeDecoders = await configureGLTFDecoders(loader);
    try {
      const gltf = await new Promise((resolve, reject) => {
        loader.load(url, resolve, progressHandler, reject);
      });
      // Loaders for other formats already keep clips on the returned root.
      gltf.scene.animations = gltf.animations || [];
      return gltf.scene;
    } finally {
      disposeDecoders();
    }
  }

  // A .one4d's levels of detail following the camera (one/one-viewer.js
  // createOneLod): checked twice a second while the camera has moved and
  // stands still, a root with the levels wanted built behind the one shown
  // and swapped in. The first check, once the camera's intro flight is
  // over, ends the progressive load (badge, fullModelLoaded).
  function startOneLevels(one, lod, firstRoot) {
    let shownRoot = firstRoot;
    let busy = false;
    let first = true;
    let lastView = "";
    let lastSample = "";
    // An intermediate level was built on the way to the one wanted: the
    // next one follows without waiting for the camera.
    let continuing = false;
    const viewKey = () => {
      const camera = core.camera;
      if (!camera) return "";
      return [...camera.position.toArray(), ...camera.quaternion.toArray(), camera.zoom, camera.fov, core.renderer?.domElement?.clientHeight]
        .map((value) => Number(value || 0).toFixed(3)).join(",") + `|${lod.visibleKey()}`;
    };
    // The "Preview · loading full quality" badge goes in any case (a
    // manifest's own steps may have cleared progressiveLoad meanwhile).
    const finishFirst = () => {
      if (!first) return;
      first = false;
      core.progressiveLoad = null;
      hideProgressiveBadge();
      window.viewer.fullModelLoaded = true;
    };
    const step = async () => {
      if (core.oneContainer !== one || !core.mainObject.includes(shownRoot)) {
        clearInterval(timer);
        if (first) hideProgressiveBadge();
        return;
      }
      // A part loaded later that the camera or a section now calls for: its
      // bytes start at once, even while another level is being built.
      if (!lod.deferredDone()) lod.watchDeferred(core.camera, core.renderer?.domElement?.clientHeight || window.innerHeight);
      if (busy || core.cameraTween?.isPlaying?.()) return;
      // Acted on once the camera stands still (two equal samples) - or at
      // once when a part loaded later is due.
      const key = viewKey();
      const viewHeight = core.renderer?.domElement?.clientHeight || window.innerHeight;
      const due = !first && (continuing || ((!lod.deferredDone() || lod.onDemandWaiting()) && lod.differs(lod.wanted(core.camera, viewHeight))));
      if (!first && !due) {
        if (key !== lastSample) {
          lastSample = key;
          return;
        }
        if (key === lastView) return;
      }
      lastSample = key;
      lastView = key;
      const wanted = lod.wanted(core.camera, viewHeight);
      if (!lod.differs(wanted)) {
        if (first) one.log?.levelsDone();
        finishFirst();
        return;
      }
      one.log?.event(`${first ? "Camera in place" : "Camera still"}: ${lod.explain(core.camera, viewHeight, wanted)}`, "camera");
      busy = true;
      // The .one4d's own bar (one/one-log.js) says it already.
      if (first && !one.log?.visible()) showProgressiveBadge(NaN);
      let target = wanted;
      try {
        // On a slow line an intermediate level first (or none, on a fast
        // one): one/one-viewer.js stepToward.
        target = lod.stepToward(wanted, one.log?.speed?.());
        lod.chainReads(target, wanted);
        const next = await lod.rootFor(target);
        if (core.oneContainer !== one || !(await swapInFullModel(shownRoot, next))) {
          window.Viewer?.disposeObjectResources?.(next);
          clearInterval(timer);
          return;
        }
        shownRoot = next;
        lod.commit(next);
        one.log?.event(`Levels now: ${lod.parts.map((part, index) => `${part.id} ${lod.levels()[index]}`).join(", ")}`, "level");
        continuing = lod.differs(wanted);
        if (first && !continuing) {
          one.log?.levelsDone();
          toastHelper("fullModelLoaded", "success");
        }
        // Every part loaded later is in: what a benchmark waits for.
        if (lod.deferredDone()) window.viewer.oneDeferredLoaded = true;
      } catch (error) {
        continuing = false;
        reportLoadError(error, `Failed to load a level of detail of ${core.fileObject.filename}`);
        clearInterval(timer);
      } finally {
        busy = false;
        if (!continuing) finishFirst();
      }
    };
    // The bytes of the level the view will call for (or of the
    // intermediate one on the way) start now, behind the coarse levels.
    lod.prefetchNext({ camera: core.camera, viewHeight: core.renderer?.domElement?.clientHeight || window.innerHeight, speed: one.log?.speed?.() });
    const timer = setInterval(step, 500);
    step();
  }

  // Background half of progressive loading: fetch the full model while the
  // preview is on screen, then swap it in. `source`: the full model's URL,
  // or a function building it (a .one4d's finest levels).
  async function loadFullModelBehindPreview(previewRoot, source) {
    showProgressiveBadge(typeof source === "function" ? NaN : 0);
    try {
      const fullRoot = typeof source === "function" ? await source() : await loadGLTFModel(source, (xhr) => {
        if (xhr?.lengthComputable && xhr.total > 0) {
          showProgressiveBadge(Math.round((xhr.loaded / xhr.total) * 100));
        }
      });
      const swapped = await swapInFullModel(previewRoot, fullRoot);
      if (!swapped) {
        window.Viewer?.disposeObjectResources?.(fullRoot);
        return;
      }
      toastHelper("fullModelLoaded", "success");
    } catch (error) {
      reportLoadError(error, `Failed to load the full model ${core.fileObject.filename}; keeping the preview`);
      toastHelper("fullModelLoadError", "warning");
    } finally {
      if (core.progressiveLoad?.preview === previewRoot) {
        core.progressiveLoad = null;
        hideProgressiveBadge();
        window.viewer.fullModelLoaded = true;
      }
    }
  }

  try {
    // Point clouds and Gaussian splats need the WebGL renderer, chosen when
    // the viewer started (renderer-backend.js).
    if (core.rendererBackend === "webgpu" && modelNeedsWebGL(core.fileObject.filename)) {
      toastHelper("webglOnlyModel", "error", { duration: 10000 });
      throw new Error(`${core.fileObject.filename} needs the WebGL renderer (open the viewer with ?renderer=webgl)`);
    }
    let extension = core.fileObject.extension.toLowerCase();
    // The worker's .one4d of this GLB, when there is one: opened instead.
    if (extension === "glb" || extension === "gltf") {
      const oneUrl = await resolveSiblingOneUrl(getGLTFModelPath().rawPath);
      if (oneUrl) {
        modelPath = oneUrl;
        extension = "one4d";
      }
    }
    switch (extension) {
      case "obj": {
        const object = await loadOBJWithMTL();
        await afterLoad({ object });
        break;
      }

      case "fbx": {
        const loader = await createLoader(core.fileObject.extension.toLowerCase());
        const object = await loadAsync(loader, modelPath, onProgress);
        object.position.set(0, 0, 0);
        await afterLoad({ object });
        break;
      }

      case "ply": {
        const buffer = await loadAsync(new THREE.FileLoader().setResponseType("arraybuffer"), modelPath, onProgress);
        // A PLY of Gaussians (3D Gaussian Splatting) is drawn as splats.
        if (isSplatPly(buffer)) {
          updateLoadingStage("loadingLog.preparingGeometry", 99);
          const { buildSplatModel } = await loadSplats();
          const object = await buildSplatModel(buffer, {
            fileName: core.fileObject.filename,
            name: core.fileObject.basename || "Gaussian splats",
            volumeUrl: splatVolumeUrl(modelPath),
          });
          await afterLoad({ object });
          break;
        }
        const loader = await createLoader(core.fileObject.extension.toLowerCase());
        const geometry = loader.parse(buffer);
        if (!geometry.getAttribute?.("normal")) {
          geometry.computeVertexNormals();
        }
        const material = new THREE.MeshStandardMaterial({ color: 0x0055ff, flatShading: true });
        const object = new THREE.Mesh(geometry, material);
        object.position.set(0, 0, 0);
        object.castShadow = true;
        object.receiveShadow = true;
        await afterLoad({ object });
        break;
      }

      case "dae": {
        const loader = await createLoader(core.fileObject.extension.toLowerCase());
        const collada = await loadAsync(loader, modelPath, onProgress);
        const object = collada.scene;
        object.position.set(0, 0, 0);
        await afterLoad({ object });
        break;
      }

      case "ifc": {
        const loader = await createLoader(core.fileObject.extension.toLowerCase());
        const basePath = getModuleAssetBasePath();

        let ifcWasmPath = await resolveIfcWasmPath(basePath);

        if (!ifcWasmPath && ENV_BUILD === 'drupal') {
          const fallback = basePath.includes('/drupal/main')
            ? basePath.replace('/drupal/main', '/drupal/custom')
            : basePath.replace('/drupal/custom', '/drupal/main');
          ifcWasmPath = await resolveIfcWasmPath(fallback);
        }

        if (!ifcWasmPath) {
          const errorMsg = `[loadModel] IFC WASM not found in ${basePath}/ifc or fallback; please verify path and permissions`;
          log.error(errorMsg);
          throw new Error(errorMsg);
        }

        const normalizedIfcWasmPath = normalizeWasmPath(ifcWasmPath);
        log.debug("IFC WASM path:", normalizedIfcWasmPath);
        loader.ifcManager.setWasmPath(normalizedIfcWasmPath, true);
        const object = await loadAsync(loader, modelPath, onProgress);
        await afterLoad({ object });
        setIfcModel(object);
        break;
      }

      case "stl": {
        const loader = await createLoader(core.fileObject.extension.toLowerCase());
        const geometry = await loadAsync(loader, modelPath, onProgress);
        let meshMaterial = new THREE.MeshPhongMaterial({ color: 0xff5533, specular: 0x111111, shininess: 200 });
        if (geometry.hasColors) {
          meshMaterial = new THREE.MeshPhongMaterial({ opacity: geometry.alpha, vertexColors: true });
        }
        const object = new THREE.Mesh(geometry, meshMaterial);
        object.position.set(0, 0, 0);
        object.castShadow = true;
        object.receiveShadow = true;
        await afterLoad({ object });
        break;
      }

      case "spz":
      case "splat":
      case "ksplat":
      case "sog":
      case "rad": {
        // A .rad on a server is paged: Spark fetches its tree chunk by chunk
        // (splats.js). Opened from a File, or without range support, it is
        // loaded whole like the other formats.
        if (core.fileObject.extension.toLowerCase() === "rad" && !modelPath.startsWith("blob:")) {
          const { buildPagedSplatModel } = await loadSplats();
          const object = await buildPagedSplatModel(new URL(modelPath, window.location.href).href, {
            fileName: core.fileObject.filename,
            name: core.fileObject.basename || "Gaussian splats",
          });
          if (object) {
            updateLoadingStage("loadingLog.preparingGeometry", 99);
            await afterLoad({ object });
            break;
          }
        }
        const buffer = await loadAsync(new THREE.FileLoader().setResponseType("arraybuffer"), modelPath, onProgress);
        updateLoadingStage("loadingLog.preparingGeometry", 99);
        const { buildSplatModel } = await loadSplats();
        const object = await buildSplatModel(buffer, {
          fileName: core.fileObject.filename,
          name: core.fileObject.basename || "Gaussian splats",
          volumeUrl: splatVolumeUrl(modelPath),
        });
        await afterLoad({ object });
        break;
      }

      case "dfgvol": {
        // Image stacks converted by the worker (worker/lif.py): the manifest,
        // then the voxels of its first stack.
        const { buildVolumeModel } = await loadVolume();
        const object = await buildVolumeModel(new URL(modelPath, window.location.href).href, {
          name: core.fileObject.basename || "Volume",
          onProgress,
        });
        updateLoadingStage("loadingLog.preparingGeometry", 99);
        await afterLoad({ object });
        break;
      }

      case "png":
      case "jpg":
      case "jpeg":
      case "bmp":
      case "webp":
      case "avif":
      case "gif":
      case "ptm":
      case "rti":
      case "hsh": {
        // A 2D image (PTM, RTI: relit, rti-relight.js), or the images of a set (a .zip of photos, several
        // files dropped together: image2d.js) - unless they are the slices
        // of a scan (extract-helper.js), a volume: on to the case below.
        const file = core.localFiles.get(modelPath);
        const fromArchive = Boolean(file && core.archiveFiles?.includes(file));
        if (!(fromArchive && core.archiveImageMode === "slices")) {
          const { buildImageModel } = await loadImage2D();
          const set = fromArchive && core.archiveImageMode === "set" ? core.archiveFiles : null;
          const manifestSet = file ? null : takeManifestImageSet(modelPath);
          const items = manifestSet || (set
            ? set.map((item) => ({ name: item.name.split("/").pop(), file: item }))
            : [file
              ? { name: file.name, file }
              : { name: core.fileObject.filename.split("/").pop(), url: new URL(modelPath, window.location.href).href }]);
          // The download of the image shown first moves the progress.
          updateLoadingStage("loadingLog.preparingGeometry");
          const object = await buildImageModel(items, {
            index: set ? Math.max(0, set.indexOf(file)) : manifestSet?.shown || 0,
            name: core.fileObject.basename || "Image",
            onProgress,
          });
          await afterLoad({ object });
          break;
        }
      }
      // falls through
      case "lif":
      case "tif":
      case "tiff":
      case "nrrd":
      case "nhdr":
      case "nii":
      case "hdr":
      case "mha":
      case "mhd":
      case "mrc":
      case "rec":
      case "ccp4":
      case "vgi":
      case "xtekct":
      case "lsm":
      case "dcm":
      case "dicom":
      case "zarr":
      case "zattrs": {
        // An OME-Zarr by its address (volume-zarr.js) the same way.
        // Image stacks opened without the worker: read in the browser, a
        // stack at a time (lif-reader.js, tiff-reader.js,
        // raw-volume-reader.js) - from the File when dropped, else by HTTP
        // (range) requests. A file unpacked from a .zip may need the
        // archive's other files: TIFF or image slices (PNG, JPEG, BMP only
        // come here from a .zip), a header's data file, the rest of a
        // DICOM series.
        const { buildDirectVolumeModel } = await loadVolume();
        const file = core.localFiles.get(modelPath);
        // A TIFF of one page, or a pyramid (its reduced copies after it):
        // a 2D image, read a region at a time (tiff-image.js).
        const manifestSet = /^tiff?$/i.test(core.fileObject.extension) && !file ? takeManifestImageSet(modelPath) : null;
        if (manifestSet) {
          const { buildImageModel } = await loadImage2D();
          const object = await buildImageModel(manifestSet, { index: manifestSet.shown || 0, name: core.fileObject.basename || "Image", onProgress });
          await afterLoad({ object });
          break;
        }
        if (/^tiff?$/i.test(core.fileObject.extension)) {
          const { tiffImageInfo } = await import("./tiff-image.js");
          const fileName = file?.name || core.fileObject.filename;
          const info = await tiffImageInfo(
            file ? { file } : { url: new URL(modelPath, window.location.href).href },
            fileName,
            file && core.archiveFiles?.includes(file) ? core.archiveFiles : null,
          );
          if (info) {
            const { buildImageModel } = await loadImage2D();
            updateLoadingStage("loadingLog.preparingGeometry", 99);
            const object = await buildImageModel([{ name: fileName.split("/").pop(), iiif: info, file }], {
              name: core.fileObject.basename || "Image",
            });
            await afterLoad({ object });
            break;
          }
        }
        const object = await buildDirectVolumeModel(
          core.fileObject.extension.toLowerCase(),
          file ? { file } : { url: new URL(modelPath, window.location.href).href },
          {
            name: core.fileObject.basename || "Volume",
            fileName: file?.name || core.fileObject.filename,
            siblings: file && core.archiveFiles?.includes(file) ? core.archiveFiles : null,
            onProgress,
          },
        );
        updateLoadingStage("loadingLog.preparingGeometry", 99);
        await afterLoad({ object });
        break;
      }

      case "wav":
      case "wave":
      case "bwf":
      case "mp3":
      case "ogg":
      case "oga":
      case "opus":
      case "flac":
      case "m4a":
      case "aac":
      case "weba": {
        // Sound (audio.js): played, and drawn as its spectrogram - from the
        // File when dropped, else downloaded whole (its tags and cue points
        // may be at its end).
        // The progress: the download up to 70 %, the spectrum analysis (in
        // a worker, often longer than the download) the rest.
        const file = core.localFiles.get(modelPath);
        const downloadProgress = (xhr) =>
          onProgress(xhr.total ? { loaded: xhr.loaded * 0.7, total: xhr.total } : xhr);
        const buffer = file
          ? await file.arrayBuffer()
          : await loadAsync(new THREE.FileLoader().setResponseType("arraybuffer"), modelPath, downloadProgress);
        updateLoadingStage("loadingLog.preparingGeometry", 70);
        const { buildAudioModel } = await loadAudio();
        const object = await buildAudioModel(buffer, {
          name: core.fileObject.basename || "Audio",
          fileName: file?.name || core.fileObject.filename,
          extension: core.fileObject.extension,
          onProgress: ({ loaded, total }) =>
            updateLoadingStage("loadingLog.preparingGeometry", 70 + 29 * Math.min(1, loaded / (total || 1))),
        });
        await afterLoad({ object });
        break;
      }

      case "las":
      case "laz": {
        const loadLas = await loadLasPointCloud();
        // The download bar covers the time to the first points; after that
        // the cloud visibly fills in on its own.
        let firstBatchIn = false;
        const { object, done } = await loadLas(new URL(modelPath, window.location.href).href, {
          name: core.fileObject.basename || "Point cloud",
          compressed: core.fileObject.extension.toLowerCase() === "laz" ? true : null,
          lazPerfWasm: lazPerfWasmUrl(),
          // A COPC file from this device: sliced, node by node (a URL's
          // .copc.laz name says it to the decoder).
          copc: /\.copc\.laz$/i.test(core.fileObject.filename || "") && core.localFiles.get(modelPath)
            ? { blob: core.localFiles.get(modelPath) }
            : null,
          onProgress: (progress) => {
            if (!firstBatchIn) onProgress(progress);
          },
        });
        firstBatchIn = true;
        updateLoadingStage("loadingLog.preparingGeometry", 99);
        const info = object.children[0].userData.pointCloud;
        if (info.skip > 1) {
          toastHelper("pointCloudThinned", "info", {
            loaded: Math.ceil(info.totalPoints / info.skip).toLocaleString(),
            total: info.totalPoints.toLocaleString(),
          });
        }
        window.viewer.fullModelLoaded = false;
        core.progressiveLoad = { pointCloud: object };
        await afterLoad({ object });
        // Not awaited: the viewer is usable while the rest of the points arrive.
        finishPointCloudLoading(object, done);
        break;
      }

      case "xyz": {
        const loader = await createLoader(core.fileObject.extension.toLowerCase());
        const geometry = await loadAsync(loader, modelPath, onProgress);
        geometry.center();
        const material = new THREE.PointsMaterial({ size: 0.1, vertexColors: geometry.hasAttribute("color") === true });
        const object = new THREE.Points(geometry, material);
        object.position.set(0, 0, 0);
        await afterLoad({ object });
        break;
      }

      case "pcd": {
        const loader = await createLoader(core.fileObject.extension.toLowerCase());
        const mesh = await loadAsync(loader, modelPath, onProgress);
        mesh.geometry?.center?.();
        if (mesh.material) {
          mesh.material.size = Math.max(mesh.material.size ?? 0, 0.1);
        }
        await afterLoad({ object: mesh });
        break;
      }

      case "json": {
        // An IIIF Image API service: a large image shown from its tiles
        // (image2d.js, deep zoom).
        if (isImageInfoUrl(core.fileObject.filename)) {
          const [{ buildImageModel }, info] = await Promise.all([
            loadImage2D(),
            readImageInfo(new URL(modelPath, window.location.href).href),
          ]);
          updateLoadingStage("loadingLog.preparingGeometry", 99);
          const name = decodeURIComponent(info.id.split("/").pop() || "Image");
          // The first image of a manifest's set: the set.
          const manifestSet = takeManifestImageSet(modelPath);
          if (manifestSet) manifestSet[manifestSet.shown || 0].iiif = info;
          const object = await buildImageModel(manifestSet || [{ name, iiif: info }], { index: manifestSet?.shown || 0, name: manifestSet ? core.fileObject.basename || name : name });
          await afterLoad({ object });
          break;
        }
        const tiledFormat = detectTiledFormat(core.fileObject.filename);
        if (tiledFormat) {
          updateLoadingStage("loadingLog.loadingModel", 10);
          const object = await loadTiledModel({
            url: modelPath,
            format: tiledFormat,
            configureGLTFLoader: createGLTFDecoders,
            // Tiles loaded later get the same material setup (clipping planes, shadows).
            onModel: (scene) => {
              scene.traverse((child) => {
                if (child.isMesh) setupMaterials(child);
              });
              window.Viewer?.applyPointCloudSettingsToTile?.(scene);
            },
            // And when shown: one loaded before the point cloud panel was set
            // up is only in the group (which the panel goes through) once shown.
            onShow: (scene) => window.Viewer?.applyPointCloudSettingsToTile?.(scene),
            onProgress: (value) => updateLoadingStage("loadingLog.loadingModel", value),
          });
          await afterLoad({ object });
          releaseTilesCamera();
          window.viewer.fullModelLoaded = true;
          break;
        }
        const loader = new THREE.ObjectLoader();
        const object = await loadAsync(loader, modelPath, onProgress);
        object.position.set(0, 0, 0);
        await afterLoad({ object });
        break;
      }

      case "3ds": {
        const loader = await createLoader(core.fileObject.extension.toLowerCase());
        loader.setResourcePath(core.fileObject.path);
        let mp = core.fileObject.path;
        if (core.CONFIG.entity.proxyPath !== undefined) mp = core.getProxyPath(mp);
        const object = await loadAsync(loader, mp + core.fileObject.basename + "." + core.fileObject.extension, onProgress);
        await afterLoad({ object });
        break;
      }

      // Formats whose three.js loader returns a ready-to-add object/group.
      case "usd":
      case "usda":
      case "usdc":
      case "usdz":
      case "3mf":
      case "amf":
      case "wrl": {
        const loader = await createLoader(core.fileObject.extension.toLowerCase());
        const object = await loadAsync(loader, modelPath, onProgress);
        object.position.set(0, 0, 0);
        await afterLoad({ object });
        break;
      }

      case "kmz": {
        const loader = await createLoader("kmz");
        const kmz = await loadAsync(loader, modelPath, onProgress);
        await afterLoad({ object: kmz.scene });
        break;
      }

      case "vox": {
        const loader = await createLoader("vox");
        const buildMesh = await loadVOXBuildMesh();
        const vox = await loadAsync(loader, modelPath, onProgress);
        // Files with a scene graph come back assembled in vox.scene; plain
        // ones only carry their chunks.
        const object = vox.scene ?? new THREE.Group();
        if (!vox.scene) {
          vox.chunks.forEach((chunk) => object.add(buildMesh(chunk)));
        }
        await afterLoad({ object });
        break;
      }

      case "lwo": {
        const loader = await createLoader("lwo");
        const lwo = await loadAsync(loader, modelPath, onProgress);
        const object = new THREE.Group();
        (lwo.meshes || []).forEach((mesh) => object.add(mesh));
        await afterLoad({ object });
        break;
      }

      case "one4d":
      case "one": {
        // The One container (docs/one-format.md): its parts at their
        // coarsest levels of detail, then at the level the camera calls for
        // (startOneLevels).
        const { openOneForViewer, createOneLod, applyOneScene, needsWebGL, hidePoster, tiledPartOf, containerTilesUrl, containerTilesPlugin, mediaPartsOf } = await loadOne();
        const one = await openOneForViewer(modelPath, core.localFiles.get(modelPath));
        one.problems.forEach((problem) => console.warn(`[one] ${problem.message}`));
        // A volume, 2D images or a sound in the file, and no 3D part: opened
        // as that file would be on its own.
        const media = mediaPartsOf(one.manifest);
        if (media) {
          updateLoadingStage("loadingLog.loadingModel", 10);
          const object = await openOneMedia(one, media);
          updateLoadingStage("loadingLog.preparingGeometry", 99);
          core.oneContainer = one;
          await afterLoad({ object });
          hidePoster();
          one.log?.shown();
          await applyOneScene(one, window.Viewer);
          window.viewer.fullModelLoaded = true;
          one.log?.levelsDone();
          break;
        }
        // A tileset or a Potree cloud in the file: streamed tile by tile
        // from the container, as from a server (tiles.js).
        const tiled = tiledPartOf(one.manifest);
        if (tiled) {
          if (core.rendererBackend === "webgpu" && tiled.format === "potree") {
            toastHelper("webglOnlyModel", "error", { duration: 10000 });
            throw new Error(`${core.fileObject.filename} has a point cloud, which needs the WebGL renderer`);
          }
          updateLoadingStage("loadingLog.loadingModel", 10);
          const object = await loadTiledModel({
            url: containerTilesUrl(one, tiled.path),
            format: tiled.format,
            plugins: [containerTilesPlugin(one)],
            configureGLTFLoader: createGLTFDecoders,
            onModel: (scene) => {
              scene.traverse((child) => {
                if (child.isMesh) setupMaterials(child);
              });
              window.Viewer?.applyPointCloudSettingsToTile?.(scene);
            },
            onShow: (scene) => window.Viewer?.applyPointCloudSettingsToTile?.(scene),
            onProgress: (value) => updateLoadingStage("loadingLog.loadingModel", value),
          });
          object.name = `one-${tiled.part.id}`;
          core.oneContainer = one;
          await afterLoad({ object });
          releaseTilesCamera();
          hidePoster();
          one.log?.shown();
          await applyOneScene(one, window.Viewer);
          window.viewer.fullModelLoaded = true;
          one.log?.levelsDone();
          break;
        }
        if (core.rendererBackend === "webgpu" && needsWebGL(one.manifest)) {
          toastHelper("webglOnlyModel", "error", { duration: 10000 });
          throw new Error(`${core.fileObject.filename} has point clouds or splats, which need the WebGL renderer`);
        }
        // The point cloud and splat code only downloads for such parts.
        const lod = createOneLod(one, {
          gltf: (partUrl) => loadGLTFModel(partUrl, () => {}),
          las: async (partUrl, options) => (await loadLasPointCloud())(new URL(partUrl, window.location.href).href, { ...options, lazPerfWasm: lazPerfWasmUrl() }),
          splats: async (buffer, options) => (await loadSplats()).buildSplatModel(buffer, options),
          // A .rad stored in the container: paged by Spark, by range.
          pagedSplats: async (url, options) => (await loadSplats()).buildPagedSplatModel(url, options),
          ktx2: sharedKtx2Loader,
          // viewer.meshlets: { screenError, maxTriangles } (one/one-cluster-stream.js).
          meshletOptions: () => core.CONFIG?.viewer?.meshlets || {},
        }, {
          sectioned: () => !core.PRESENTATION_MODE && (core.activeClippingPlanes?.length || 0) > 0,
          // The variants shown or compared (editor/compare.js): their parts are read then.
          requested: () => window.Viewer?.getVariantNodesInUse?.() || null,
        });
        const root = await lod.rootFor(lod.firstLevels());
        window.viewer.oneDeferredLoaded = lod.deferredDone();
        updateLoadingStage("loadingLog.preparingGeometry", 99);
        core.oneContainer = one;
        core.oneLevels = lod;
        if (lod.refinable) {
          root.userData.isPreviewModel = true;
          window.viewer.fullModelLoaded = false;
          core.progressiveLoad = { preview: root };
        }
        await afterLoad({ object: root });
        lod.commit(root);
        hidePoster();
        one.log?.shown();
        // The primary part's finer level starts now; the others once the
        // scene (its timeline) has said which are shown.
        lod.prefetchNext({ only: [lod.parts[0].id], camera: core.camera, viewHeight: core.renderer?.domElement?.clientHeight || window.innerHeight, speed: one.log?.speed?.() });
        await applyOneScene(one, window.Viewer);
        // Not awaited: the viewer is usable on the coarse levels meanwhile.
        if (lod.refinable) startOneLevels(one, lod, root);
        else {
          window.viewer.fullModelLoaded = true;
          one.log?.levelsDone();
        }
        break;
      }

      case "glb":
      case "gltf": {
        const { rawPath, url } = getGLTFModelPath();
        const previewUrl = await resolvePreviewModelUrl(rawPath);
        if (previewUrl) {
          const preview = await loadGLTFModel(previewUrl);
          preview.userData.isPreviewModel = true;
          window.viewer.fullModelLoaded = false;
          core.progressiveLoad = { preview };
          await afterLoad({ object: preview });
          // Not awaited: the viewer is usable on the preview meanwhile.
          loadFullModelBehindPreview(preview, url);
        } else {
          const object = await loadGLTFModel(url);
          await afterLoad({ object });
          window.viewer.fullModelLoaded = true;
        }
        break;
      }
      default:
        toastHelper("unsupportedExtension", "warning");
        core.loadingLog?.fail?.();
        core.circle?.hide?.();
        hideAppSplash();
        return;
    }

    updateLoadingStage("loadingLog.modelLoaded", 100);
    // afterLoad (settings, camera intro) is done. A progressive preview
    // keeps this false until the full model is swapped in.
    if (!core.progressiveLoad) window.viewer.fullModelLoaded = true;
    core.circle?.complete?.(2600);
    core.editorToolbar?.classList.remove('editorToolbar-hidden');
    core.editorToolbar?.classList.add('editorToolbar-visible');
    // The tools for the kind of model now shown (ui/format-tools.js).
    window.Viewer?.updateEditorToolbarState?.();
    core.loadingLog?.finish?.();
    hideAppSplash();
    onAppModelLoaded();
    // Who may change its thumbnails (editor/thumbnail-capture.js).
    window.Viewer?.refreshThumbnailAccess?.();
    // A model lying on its side is pointed out (editor/publish-check.js).
    window.Viewer?.schedulePublishHints?.();
    // Too heavy for this device: the lower quality offered at once
    // (editor/performance.js).
    window.Viewer?.assessModelWeight?.();
    if (!core.PRESENTATION_MODE) {
      maybeShowFirstRunHints();
      // A file from the device (or a .zip by URL) is a blob: URL - its own
      // name instead.
      const { filename, basename, extension } = core.fileObject;
      const shownName = filename.startsWith("blob:") ? `${basename}.${extension}` : filename;
      toastHelper("modelLoaded", "success", { filename: shownName });
      // The header's model list names it, if it is none of its examples.
      showLoadedModelName(shownName);
    } else {
      toastHelper("presentationModeReady", "success");
    }
    if (typeof core.EXIT_CODE !== "undefined") core.EXIT_CODE = 0;
    core.UltraLoader?.finish();
    core.poller?.updateSteps(2);
  } catch (error) {
    if (error instanceof StaleModelLoad) {
      log.debug("A model arrived after another one was opened; dropped.");
      return;
    }
    core.loadingLog?.fail?.();
    hideAppSplash();
    reportLoadError(error, `Failed to load ${core.fileObject.filename}`);
    throw error;
  }
}

// laz-perf's wasm (COPC point clouds), where the build copies it and the
// dev server serves it: absolute, as the point cloud worker resolves URLs
// against its own script.
function lazPerfWasmUrl() {
  return new URL(`${getModuleAssetBasePath()}/laz-perf/laz-perf.wasm`, window.location.href).href;
}

export const getModuleAssetBasePath = function() {
  let basePath = sanitizeModuleAssetBasePath(core.CONFIG?.baseModulePath);
  const scriptBasePath = core.DFG_ASSETS ? core.DFG_ASSETS.replace(/\/$/, '') : '';
  const scriptLooksLikeDrupalAssets = (
    ENV_BUILD === 'drupal' &&
    scriptBasePath.includes(`/dist/${ENV_BUILD}/`) &&
    /\/assets$/.test(scriptBasePath)
  );

  if (!basePath) {
    basePath = ENV_BUILD === 'drupal'
      ? `/modules/${MODULES_PATH ? `${MODULES_PATH}/` : ''}dfg_3dviewer/dist/${ENV_BUILD}/${ENV_SUBDIR}/assets`
      : '/assets';
  }

  // Override for localhost
  if (core.isLocalPreview) {
    basePath = '/assets';
  }

  // Standalone dev builds used to inherit /modules/.../viewer from the Drupal
  // settings template. Assets are emitted beside the loaded bundle instead.
  if (
    scriptBasePath &&
    /\/viewer$/.test(basePath)
  ) {
    const bundleAssetPath = /\/assets$/.test(scriptBasePath)
      ? scriptBasePath
      : `${scriptBasePath}/assets`;
    log.warn('legacy baseModulePath points to viewer source; using bundle asset path instead.', {
      configuredBasePath: basePath,
      scriptBasePath: bundleAssetPath,
    });
    basePath = bundleAssetPath;
  }

  // Drupal legacy configs may still point to /modules/.../viewer instead of the built dist assets.
  if (
    ENV_BUILD === 'drupal' &&
    scriptBasePath &&
    (/\/viewer$/.test(basePath) || !basePath.includes(`/dist/${ENV_BUILD}/`))
  ) {
    basePath = scriptBasePath;
  }

  // When the loaded Drupal bundle lives in a different module root than config
  // (for example /modules/custom/... vs /modules/...), trust the bundle path.
  // The same place written as a path and as a full URL is no difference.
  const sameAsScript = (() => {
    try {
      const trim = (url) => url.replace(/\/+$/, '');
      return trim(new URL(basePath, window.location.href).href) === trim(new URL(scriptBasePath, window.location.href).href);
    } catch {
      return false;
    }
  })();
  if (
    scriptLooksLikeDrupalAssets &&
    basePath &&
    !sameAsScript &&
    /\/modules\//.test(basePath)
  ) {
    log.warn('baseModulePath differs from loaded script path; using script path instead.', {
      configuredBasePath: basePath,
      scriptBasePath,
    });
    basePath = scriptBasePath;
  }

  basePath = sanitizeModuleAssetBasePath(basePath);

  // Rising path mismatch: if we are in drupal custom and config path still has /drupal/main, try custom fallback.
  if (ENV_BUILD === 'drupal' && ENV_SUBDIR === 'custom' && basePath.includes('/drupal/main')) {
    basePath = basePath.replace('/drupal/main', '/drupal/custom');
  }

  log.once(`asset-path:${basePath}`)("Module asset path:", basePath);
  core.CONFIG.baseModulePath = basePath; // Cache for future use
  core.DFG_ASSETS = basePath;
  return basePath;
};

export const onError = function (_event) {
  reportLoadError(_event, "Loader error");
};

export const onErrorMTL = async function (_event) {
  core.CONFIG.noMTL = true;
  toastHelper("mtlLoadError", "error");
  await loadModel();
};

export const onErrorGLB = async function (_event, params, loadedTimes) {
  log.warn("Loader error:", _event);
  if (window.__E2E__ && window.viewer) {
    window.viewer.errors ??= [];
    window.viewer.errors.push(String(_event));
  }
  core.loadedFile = params.path + params.basename + core.loadedFile + "gltf/";
  if (typeof _event !== undefined && loadedTimes <= 1 && window.viewer.modelLoaded === false) {
    await loadModel();
    loadedTimes++;
  } else {
    toastHelper("glbLoadError", "error");
  }
};

// The volume, 2D images or sound of a .one4d (one-viewer.js mediaPartsOf),
// by the same readers as the files on their own; an OME-Zarr in it is read
// file by file from the container.
async function openOneMedia(one, { kind, parts }) {
  const { containerFile, containerSiblings, containerTilesUrl, containerTilesPlugin } = await loadOne();
  const [part] = parts;
  const path = (part) => {
    const lods = Array.isArray(part.lods) && part.lods.length ? part.lods : [part.path];
    const last = lods.at(-1);
    return typeof last === "string" ? last : last.path;
  };
  const name = part.label || one.manifest.title || core.fileObject.basename || "Model";
  const file = path(part);
  const extension = file.replace(/\/+$/, "").split(".").pop().toLowerCase();
  let object;
  if (kind === "volume") {
    const { buildDirectVolumeModel } = await loadVolume();
    if (/\.zarr\/*$|\.z(attrs|group)$|\.zarr\/zarr\.json$/i.test(file)) {
      const url = containerTilesUrl(one, file);
      const plugin = containerTilesPlugin(one);
      (await import("./volume-zarr.js")).setZarrFetch(one.tilesPrefix, (address, init) => plugin.fetchData(address, init));
      object = await buildDirectVolumeModel("zarr", { url }, { name, fileName: file.split("/").filter(Boolean).at(-2) || file, onProgress });
    } else {
      object = await buildDirectVolumeModel(extension, { file: await containerFile(one, file) }, {
        name,
        fileName: file,
        siblings: await containerSiblings(one, file),
        onProgress,
      });
    }
  } else if (kind === "image") {
    const { buildImageModel } = await loadImage2D();
    const items = await Promise.all(parts.map(async (item) => ({
      name: item.label || path(item).split("/").pop(),
      file: await containerFile(one, path(item)),
    })));
    object = await buildImageModel(items, { index: 0, name, onProgress });
  } else {
    const { buildAudioModel } = await loadAudio();
    const bytes = await (await containerFile(one, file)).arrayBuffer();
    object = await buildAudioModel(bytes, { name, fileName: file.split("/").pop(), extension, onProgress: () => {} });
  }
  object.userData.onePart = { id: part.id, kind: part.kind, level: 0, path: file };
  return object;
}

export const onProgress = function (xhr) {
  progressLoaderHandler(xhr);
};

const progressLoaderHandler = function (xhr) {
  if (!core.circle) return;
  const total = xhr.total || xhr.loaded || 1;
  const percentComplete = Math.min((xhr.loaded / total) * 100, 99);
  if (!Number.isFinite(percentComplete)) return;
  core.circle.show();
  core.circle.set(percentComplete, 100);
  core.editorToolbar?.classList.remove('editorToolbar-hidden');
  core.editorToolbar?.classList.add('editorToolbar-visible');
  core.loadingLog?.update?.(percentComplete);
  core.UltraLoader?.set(percentComplete);
}
