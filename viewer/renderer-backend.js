import THREE from "./init.js";
import { core, setCore } from "./core.js";
import { modelExtension } from "./model-extension.js";
import { createLogger } from "./log.js";

const log = createLogger("renderer");
// Why the WebGL renderer was used when WebGPU was asked for (logRenderer).
let fallbackReason = "";
// Whether WebGPU stands in for a WebGL context that could not be made.
let rescuedWebGL = false;

// Which renderer draws the viewer: three's WebGLRenderer (the default, every
// feature) or its WebGPURenderer (opt-in). Chosen once, when the viewer
// starts, from
//   ?renderer=webgl|webgpu|auto      (URL, for trying it out)
//   viewer.renderer                  (viewer-settings.json, default "webgl")
// "webgpu" and "auto" use WebGPU where the browser has it and the model does
// not need WebGL (WEBGL_ONLY_EXTENSIONS); "auto" exists so a deployment can
// opt in without asking for it explicitly per page. Otherwise, and when the
// WebGPU device cannot be created, the WebGL renderer is used.
//
// With WebGPU, three converts the loader's materials to node materials as it
// draws them, and the viewer's GLSL patches (onBeforeCompile) do not apply:
//   - the dimmed direct specular of setupSingleMaterial() (loaders.js) is
//     done by the lighting model registered here instead;
//   - post-processing and ambient occlusion are a TSL render pipeline
//     (rendering.js);
//   - what has no WebGPU version is left out and says so: the custom GLSL
//     scan view, the face selection rectangle (ID buffer), the tone mapping
//     previews and WebXR.
// Point clouds draw 1 px points in WebGPU (no point size there) and
// Gaussian splats (Spark) need WebGL, so those formats keep WebGL.

export const RENDERER_PREFERENCES = ["webgl", "webgpu", "auto"];

// Point clouds and splat scenes. A PLY may be either (or a mesh): it stays
// on WebGL too.
export const WEBGL_ONLY_EXTENSIONS = ["las", "laz", "xyz", "pcd", "ply", "spz", "splat", "ksplat", "sog", "rad", "dfgvol", "zarr", "zattrs", "lif", "tif", "tiff", "nrrd", "nhdr", "nii", "hdr", "mha", "mhd", "mrc", "rec", "ccp4", "vgi", "xtekct", "lsm", "dcm", "dicom", "png", "jpg", "jpeg", "bmp", "webp", "avif", "gif", "ptm", "rti", "hsh"];
// Streamed tilesets (3D Tiles, Potree), by file name.
const WEBGL_ONLY_FILES = ["tileset.json", "metadata.json"];

// The share of direct specular light kept (setupSingleMaterial, loaders.js).
export const DIRECT_SPECULAR_SCALE = 0.15;

function readUrlParam(name) {
  try {
    return new URL(window.location.href).searchParams.get(name);
  } catch (_error) {
    return null;
  }
}

function readUrlPreference() {
  return readUrlParam("renderer");
}

// For testing: ?renderer=webgpu&webgpuBackend=webgl2 runs three's WebGPU
// renderer - node materials, the TSL pipeline - on its WebGL 2 backend,
// where a browser (or a headless test runner) cannot present WebGPU.
function forcesWebGL2Backend() {
  return readUrlParam("webgpuBackend") === "webgl2";
}

export function resolveRendererPreference(config = core.CONFIG) {
  const candidates = [readUrlPreference(), config?.viewer?.renderer];
  const value = candidates.map((entry) => String(entry || "").trim().toLowerCase()).find((entry) => RENDERER_PREFERENCES.includes(entry));
  return value || "webgl";
}

export function modelNeedsWebGL(fileName) {
  const name = String(fileName || "").split(/[?#]/)[0].split("/").pop().toLowerCase();
  if (!name) return false;
  if (WEBGL_ONLY_FILES.includes(name)) return true;
  return WEBGL_ONLY_EXTENSIONS.includes(modelExtension(name));
}

export function isWebGPUBackend() {
  return core.rendererBackend === "webgpu";
}

// Three's MeshStandard/MeshPhysical node materials with the direct specular
// light scaled down, as the WebGL renderer's patched shader does, and taking
// the weather's wet and snow (editor/weather-webgpu.js). Registered for the
// plain material types, so the renderer's own conversion uses them.
function registerViewerMaterials(renderer, webgpu, weather) {
  const { MeshStandardNodeMaterial, MeshPhysicalNodeMaterial, PhysicalLightingModel } = webgpu;
  class DampedSpecularLightingModel extends PhysicalLightingModel {
    start(builder) {
      super.start(builder);
      builder.context.reflectedLight.directSpecular.mulAssign(DIRECT_SPECULAR_SCALE);
    }
  }
  // The weather's roughness and metalness for this build only: the
  // material keeps its own nodes.
  const withWeather = (material, setup) => {
    const { roughnessNode, metalnessNode } = material;
    Object.assign(material, weather.setupWeatherSurface(material));
    try {
      return setup();
    } finally {
      Object.assign(material, { roughnessNode, metalnessNode });
    }
  };
  class ViewerStandardNodeMaterial extends MeshStandardNodeMaterial {
    setupLightingModel() {
      return new DampedSpecularLightingModel();
    }
    setupVariants(builder) {
      return withWeather(this, () => super.setupVariants(builder));
    }
  }
  class ViewerPhysicalNodeMaterial extends MeshPhysicalNodeMaterial {
    setupLightingModel() {
      return new DampedSpecularLightingModel(
        this.useClearcoat, this.useSheen, this.useIridescence, this.useAnisotropy,
        this.useTransmission, this.useDispersion, this.useRetroreflection,
        this.useDiffuseRoughness
      );
    }
    setupVariants(builder) {
      return withWeather(this, () => super.setupVariants(builder));
    }
  }
  // addMaterial keeps a type already registered (three's own, here): taken
  // out first.
  [[ViewerStandardNodeMaterial, "MeshStandardMaterial"], [ViewerPhysicalNodeMaterial, "MeshPhysicalMaterial"]].forEach(([nodeClass, type]) => {
    renderer.library.materialNodes.delete(type);
    renderer.library.addMaterial(nodeClass, type);
  });
  log.tsl("Standard/Physical node materials", "damped direct specular, weather wet and snow")();
}

// three r187 (WebGPU): Attributes.delete() unregisters the attribute's
// `ref` and destroys its buffer, both made only when the attribute is first
// uploaded. An attribute whose entry was made but never uploaded - the
// PMREMGenerator's box, never drawn for an equirectangular map, disposed
// with the generator (loaders.js syncSceneEnvironment) - threw "Invalid
// unregisterToken" there, and the rest of the model's set-up was skipped.
// Such an entry is only forgotten: there is nothing on the GPU to free.
function guardAttributeDisposal(renderer) {
  const attributes = renderer._attributes;
  if (!attributes || typeof attributes.delete !== "function" || attributes.__viewerGuard) return;
  const remove = attributes.delete;
  attributes.delete = function (attribute) {
    if (attribute && this.has?.(attribute) && this.get(attribute).version === undefined) {
      const data = this.get(attribute);
      this.data.delete(attribute);
      return data;
    }
    return remove.call(this, attribute);
  };
  attributes.__viewerGuard = true;
}

// three sets `swizzle: "rgba"` (the identity) on every texture view;
// browsers from before the string form of that member (Chromium 140 and
// older took a dictionary) reject the whole call. Left out, it means the
// same everywhere.
function dropIdentitySwizzle() {
  const proto = globalThis.GPUTexture?.prototype;
  if (!proto || proto.__viewerSwizzleShim) return;
  const createView = proto.createView;
  proto.createView = function (descriptor) {
    if (descriptor?.swizzle === "rgba") {
      const { swizzle, ...rest } = descriptor;
      return createView.call(this, rest);
    }
    return createView.call(this, descriptor);
  };
  proto.__viewerSwizzleShim = true;
}

// A lost device (driver reset, out of GPU memory - on hybrid graphics often
// memory shared between the two GPUs) is for the rest of the page:
//   - while the viewer starts (no model shown yet, or within STARTUP_MS of
//     the renderer), the page reloads once with WebGL (WEBGL_ONCE_KEY,
//     taken by the next shouldTryWebGPU()), as nothing is lost yet;
//   - later, a notice: reloading would throw away the user's work;
//   - either way "auto" keeps to WebGL for the session (DEVICE_LOST_KEY).
const DEVICE_LOST_KEY = "viewer.webgpuDeviceLost";
const WEBGL_ONCE_KEY = "viewer.webglAfterDeviceLost";
const STARTUP_MS = 20_000;

function session(key, value) {
  try {
    const storage = window.sessionStorage;
    if (!storage) return null;
    if (value === undefined) return storage.getItem(key);
    if (value === null) storage.removeItem(key);
    else storage.setItem(key, value);
    return value;
  } catch {
    return null;
  }
}

function deviceLostThisSession() {
  return session(DEVICE_LOST_KEY) === "1";
}

// Whether this page fell back to WebGL after a lost device (for a notice).
let reloadedForWebGL = false;
export function fellBackAfterDeviceLoss() {
  return reloadedForWebGL;
}

function isStarting(createdAt) {
  return window.viewer?.modelLoaded !== true || performance.now() - createdAt < STARTUP_MS;
}

// In place of three's handler (a long error): one line, the details
// collapsed, the renderer stopped as three's does; then the reload with
// WebGL while starting, else `onLost` (a notice).
function handleDeviceLost(renderer, info, onLost, createdAt) {
  renderer._isDeviceLost = true;
  session(DEVICE_LOST_KEY, "1");
  const message = String(info?.message || "").split("\n")[0].trim().replace(/\.+$/, "");
  log.details("Device lost", { api: info?.api, reason: info?.reason, message: info?.message }, "info");
  // The flag must stick, or the reload would come back to WebGPU (and again).
  if (isStarting(createdAt) && session(WEBGL_ONCE_KEY, "1") === "1") {
    log.warn(`${info?.api || "WebGPU"} device lost while starting${message ? ` (${message})` : ""}: reloading with WebGL.`);
    window.location.reload();
    return;
  }
  log.error(`${info?.api || "WebGPU"} device lost${message ? `: ${message}` : ""}. Reload the page; ?renderer=webgl uses WebGL.`);
  try {
    onLost?.(info);
  } catch {
    // The notice must not hide the log line.
  }
}

async function createWebGPURenderer(options, { onDeviceLost } = {}) {
  dropIdentitySwizzle();
  const [webgpu, webgpuRendering, weatherWebGPU] = await Promise.all([
    import("three/webgpu"),
    import("./rendering-webgpu.js"),
    import("./editor/weather-webgpu.js"),
  ]);
  const forceWebGL = forcesWebGL2Backend();
  const renderer = new webgpu.WebGPURenderer({
    forceWebGL,
    antialias: options.antialias,
    alpha: options.alpha,
    logarithmicDepthBuffer: options.logarithmicDepthBuffer,
    powerPreference: options.powerPreference,
  });
  const createdAt = performance.now();
  renderer.onDeviceLost = (info) => handleDeviceLost(renderer, info, onDeviceLost, createdAt);
  await renderer.init();
  // init() falls back to WebGL 2 by itself when there is no WebGPU device;
  // the classic WebGL renderer does that better (every feature).
  if (!renderer.backend?.isWebGPUBackend && !forceWebGL) {
    renderer.dispose();
    throw new Error("No WebGPU device");
  }
  guardAttributeDisposal(renderer);
  registerViewerMaterials(renderer, webgpu, weatherWebGPU);
  setCore("threeWebGPU", webgpu);
  setCore("weatherWebGPU", weatherWebGPU);
  // What the WebGPU renderer runs on: "webgpu", or "webgl2" when forced.
  setCore("rendererDevice", renderer.backend?.isWebGPUBackend ? "webgpu" : "webgl2");
  setCore("webgpuRendering", webgpuRendering);
  return renderer;
}

// Whether to try WebGPU for the model about to be opened (`fileName`, for
// WEBGL_ONLY_EXTENSIONS). Sets core.rendererPreference.
export function shouldTryWebGPU(fileName) {
  const preference = resolveRendererPreference();
  setCore("rendererPreference", preference);
  const available = typeof navigator !== "undefined" && (Boolean(navigator.gpu) || forcesWebGL2Backend());
  const needsWebGL = modelNeedsWebGL(fileName);
  // Once, after the reload of handleDeviceLost(); the next reload tries
  // WebGPU again if it was asked for by name.
  reloadedForWebGL = preference !== "webgl" && session(WEBGL_ONCE_KEY) === "1";
  session(WEBGL_ONCE_KEY, null);
  fallbackReason = preference === "webgl" ? ""
    : reloadedForWebGL ? "the WebGPU device was lost while starting"
    : !available ? "this browser has no WebGPU"
    : needsWebGL ? "this model type needs WebGL"
    : preference === "auto" && deviceLostThisSession() ? "the WebGPU device was lost earlier in this session"
    : "";
  return preference !== "webgl" && available && !needsWebGL && !fallbackReason;
}

// Whether WebGPU may stand in when the WebGL context cannot be made (a
// browser or driver with WebGL off, blocklisted or out of contexts): a
// real WebGPU device, a model that does not need WebGL, not tried yet in
// this start, and no device lost in this session.
export function canStandInForWebGL(fileName, triedWebGPU) {
  const available = typeof navigator !== "undefined" && Boolean(navigator.gpu);
  return available && !triedWebGPU && !modelNeedsWebGL(fileName) && !reloadedForWebGL && !deviceLostThisSession();
}

export function markWebGLRescue() {
  rescuedWebGL = true;
}

// The WebGPU renderer, or null when its device cannot be created. Sets
// core.rendererBackend on success.
export async function tryCreateWebGPURenderer(options, handlers) {
  try {
    const renderer = await createWebGPURenderer(options, handlers);
    setCore("rendererBackend", "webgpu");
    return renderer;
  } catch (error) {
    fallbackReason = `no WebGPU device (${error?.message || error})`;
    log.warn("WebGPU unavailable:", error);
    return null;
  }
}

export function createWebGLRenderer(options) {
  const renderer = new THREE.WebGLRenderer(options);
  setCore("rendererBackend", "webgl");
  return renderer;
}

// The GPU's name, where the browser tells it.
function gpuName(renderer) {
  try {
    if (core.rendererBackend === "webgpu" && core.rendererDevice === "webgpu") {
      const info = renderer.backend?.device?.adapterInfo;
      return [info?.vendor, info?.architecture || info?.description].filter(Boolean).join(" ") || "";
    }
    const gl = renderer.getContext?.() || renderer.backend?.gl;
    if (!gl?.getParameter) return "";
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    return String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || "");
  } catch {
    return "";
  }
}

// One line on the renderer in use: backend, what it runs on, whether
// TSL is in play, and why WebGL when WebGPU was asked for.
export function logRenderer(renderer) {
  const webgpu = core.rendererBackend === "webgpu";
  const label = !webgpu ? "WebGL 2"
    : core.rendererDevice === "webgl2" ? "WebGPURenderer on WebGL 2 (test backend)"
    : "WebGPU";
  const notes = [];
  if (webgpu) notes.push("TSL node materials");
  if (webgpu && rescuedWebGL) notes.push("no WebGL context, WebGPU instead");
  if (!webgpu && fallbackReason) notes.push(`asked for ${core.rendererPreference}: ${fallbackReason}`);
  log.info(`${label}${notes.length ? ` · ${notes.join(" · ")}` : ""}`);
  log.details("Renderer", {
    backend: core.rendererBackend,
    device: core.rendererDevice || (webgpu ? "" : "webgl2"),
    preference: core.rendererPreference || "webgl",
    gpu: gpuName(renderer),
    "three.js": `r${THREE.REVISION}`,
  });
}
