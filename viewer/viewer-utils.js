// viewer-utils.js
import { createLogger } from "./log.js";
import THREE from "./init.js";
import { core, setCore } from './core.js';
import TWEEN, { add } from "three/examples/jsm/libs/tween.module.js";
import { normalizeColor, parseCssColor } from './utils.js';
import { t } from "./i18n-utils.js";
import { isQuietNotice, recordEvent } from "./ui/event-log-store.js";
import { applyUpAxis, getFirstModelChild, getUpAxis, normalizeUpAxis } from "./up-axis.js";
import { buildGround, setManifestGround } from "./ground.js";
import { placeDirectionalLight } from "./editor/scene-lights.js";

const log = createLogger("viewer");

export const initClippingPlanes = () => {
  const clippingPlanes = [
    new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0),
    new THREE.Plane(new THREE.Vector3(0, -1, 0), 0),
    new THREE.Plane(new THREE.Vector3(0, 0, -1), 0),
  ];
  setCore('clippingPlanes', clippingPlanes);
  if (!core.activeClippingPlanes) {
    const activeClippingPlanes = [];
    setCore('activeClippingPlanes', activeClippingPlanes);
  }
  setCore('updateActiveClippingPlanes', updateActiveClippingPlanes);
  return clippingPlanes;
};

export const updateActiveClippingPlanes = () => {
  if (core.PRESENTATION_MODE) {
    if (core.activeClippingPlanes) {
      core.activeClippingPlanes.length = 0;
    }
    return;
  }
  if (!core.activeClippingPlanes) {
    const activeClippingPlanes = [];
    setCore('activeClippingPlanes', activeClippingPlanes);
  }
  const mode = core.planeParams?.clippingMode || {};
  const activePlanes = [];
  if (mode.x && core.clippingPlanes?.[0]) activePlanes.push(core.clippingPlanes[0]);
  if (mode.y && core.clippingPlanes?.[1]) activePlanes.push(core.clippingPlanes[1]);
  if (mode.z && core.clippingPlanes?.[2]) activePlanes.push(core.clippingPlanes[2]);
  // The section box's other sides and the plane put to a face (editor/clipping.js).
  if (Array.isArray(core.extraClippingPlanes)) activePlanes.push(...core.extraClippingPlanes);

  core.activeClippingPlanes.length = 0;
  core.activeClippingPlanes.push(...activePlanes);

  const updateMat = (mat) => {
    if (!mat || typeof mat !== 'object') return;
    const mats = Array.isArray(mat) ? mat : [mat];
    mats.forEach((m) => {
      if (m && typeof m === 'object' && ('clippingPlanes' in m || m.isMaterial)) {
        m.clippingPlanes = core.activeClippingPlanes;
        m.needsUpdate = true;
      }
    });
  };

  // Tool overlays (section plane quads, measurements) flag themselves with
  // userData.noClipping so the cut never hides them.
  const visit = (node) => {
    if (!node || node.userData?.noClipping) return;
    if (node.material) updateMat(node.material);
    node.children?.forEach(visit);
  };
  visit(core.scene);
  // The WebGPU renderer clips by group, not by material: the models and the
  // section fill become clipping groups (three's ClippingGroup, by its
  // flags) sharing the active planes.
  if (core.rendererBackend === "webgpu") {
    const groups = [...(core.mainObject || []).flat(), core.outlineClipping];
    groups.forEach((group) => {
      if (!group?.isObject3D) return;
      group.isClippingGroup = true;
      group.enabled = true;
      group.clipIntersection = false;
      group.clipShadows = true;
      group.clippingPlanes = core.activeClippingPlanes;
    });
  }
  if (core.outlineClipping) {
    core.outlineClipping.traverse?.((child) => {
      if (child.material) {
        updateMat(child.material);
      }
    });
  }
};

const DEFAULT_NOTICE_DURATION = 4200;

function normalizeNoticeArgs(toneOrOptions, maybeOptions) {
  let tone = "info";
  let options = {};

  if (typeof toneOrOptions === "string") {
    tone = toneOrOptions;
    options = maybeOptions ?? {};
  } else if (toneOrOptions && typeof toneOrOptions === "object") {
    options = toneOrOptions;
    tone = toneOrOptions.tone ?? "info";
  }

  return { tone, options };
}

export const toastHelper = (key, toneOrOptions, maybeOptions) => {
  return showToast(`toasts.${key}`, toneOrOptions, maybeOptions);
};

export const showToast = (message, toneOrOptions, maybeOptions) => {
  const { tone, options } = normalizeNoticeArgs(toneOrOptions, maybeOptions);

  const duration = Number.isFinite(options.duration)
    ? options.duration
    : DEFAULT_NOTICE_DURATION;

  const key = String(options.key ?? "");
  const replace = options.replace === true;
  const persistent = options.persistent === true;
  const variant = String(options.variant ?? "");
  let i18nKey = "";
  let i18nVars = {};
  const detailI18nKey = String(options.detailI18nKey ?? "");
  const detailI18nVars = options.detailVars && typeof options.detailVars === "object" ? options.detailVars : options;

  // Resolve i18n key if possible, otherwise use the message as-is (for backward compatibility)
  let text;
  let detail = "";

  if (typeof message === "string" && message.includes(".")) {
    // try to resolve as i18n key with optional variables
    i18nKey = message;
    i18nVars = options;
    text = t(message, options);
  } else {
    // fallback (old way)
    text = String(message);
  }

  // detailRenderer: HTML rebuilt on every language change (the sandbox
  // notice's format groups, ui/sandbox-formats.js); onRender: called with the
  // notice element after each render, to bind its buttons.
  const detailRenderer = typeof options.detailRenderer === "function" ? options.detailRenderer : null;
  const onRender = typeof options.onRender === "function" ? options.onRender : null;

  if (detailRenderer) {
    detail = detailRenderer();
  } else if (detailI18nKey) {
    detail = t(detailI18nKey, detailI18nVars);
  } else if (options.detail != null) {
    detail = String(options.detail);
  }

  if (window.__E2E__ && window.viewer) {
    window.viewer.toasts ??= [];
    window.viewer.toasts.push([text, detail].filter(Boolean).join(" "));
  }

  // Every notice goes into the event log (ui/event-log.js); the routine ones
  // (QUIET_NOTICE_KEYS, or `quiet: true`) only there, not as a toast.
  const quiet = options.quiet === true || isQuietNotice(i18nKey);
  recordEvent({ tone, message: text, detail, quiet });
  if (quiet || !core.showNotifications) return;

  const statusNotice = core.statusNotice;
  const enqueueStatusNotice = core.enqueueStatusNotice;

  if (typeof enqueueStatusNotice === "function") {
    enqueueStatusNotice({ message: text, detail, tone, duration, key, replace, persistent, variant, i18nKey, i18nVars, detailI18nKey, detailI18nVars, detailRenderer, onRender });
    return;
  }

  if (!statusNotice) {
    log.info(`${tone}: ${text}`);
    return;
  }

  statusNotice.hidden = false;
  statusNotice.textContent = [text, detail].filter(Boolean).join(" ");
  statusNotice.dataset.tone = tone;
  statusNotice.classList.remove("is-visible", "is-hiding");

  void statusNotice.offsetWidth;
  statusNotice.classList.add("is-visible");

  if (core.statusNoticeTimer) {
    window.clearTimeout(core.statusNoticeTimer);
  }

  core.statusNoticeTimer = window.setTimeout(() => {
    statusNotice.classList.remove("is-visible");
    statusNotice.classList.add("is-hiding");

    window.setTimeout(() => {
      if (!statusNotice.classList.contains("is-visible")) {
        statusNotice.hidden = true;
        statusNotice.classList.remove("is-hiding");
      }
    }, 220);
  }, duration);
};

export function getErrorMessage(error) {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === "string") return error;
  return String(error);
}

export function reportViewerError(error, options = {}) {
  const {
    context = "",
    consoleLabel = "Viewer error",
    toast = true,
    e2e = true,
  } = options;

  const baseMessage = getErrorMessage(error);
  const message = context ? `${context}: ${baseMessage}` : baseMessage;

  console.error(consoleLabel, error);

  if (e2e && window.__E2E__ && window.viewer) {
    window.viewer.errors ??= [];
    window.viewer.errors.push(message);
  }

  if (toast) {
    showToast(message);
  }

  return message;
}

function fetchObjectFromConfig(_name) {
  //console.log("Fetching config for", _name, core.objectsConfig);
  return core.objectsConfig?.models?.find(model => model.name === _name);
}

function normalizeVec3(v) {
  if (!v) return null;

  if (Array.isArray(v) && v.length === 3) {
    return { x: v[0], y: v[1], z: v[2] };
  }

  if (
    typeof v === "object" &&
    typeof v.x === "number" &&
    typeof v.y === "number" &&
    typeof v.z === "number"
  ) {
    return v;
  }

  return null;
}


function normalizeGradient(gradient) {
  return {
    type: gradient.type,
    shapeOrDirection: gradient.shapeOrDirection,
    colors: gradient.colors
      .map(normalizeColor)
      .filter(Boolean)
  };
}

function setupObjectHandler(_object, _metadata) {
  if (!_metadata) return;

  const pos = normalizeVec3(_metadata.position ?? _metadata.objPosition);
  if (pos) {
    _object.position.set(pos.x, pos.y, pos.z);
  }

  const scale = normalizeVec3(_metadata.scale ?? _metadata.objScale);
  if (scale) {
    _object.scale.set(scale.x, scale.y, scale.z);
  }

  const rot = normalizeVec3(_metadata.rotation ?? _metadata.objRotation);
  if (rot) {
    _object.rotation.set(
      THREE.MathUtils.degToRad(rot.x),
      THREE.MathUtils.degToRad(rot.y),
      THREE.MathUtils.degToRad(rot.z)
    );
  }
}

function setupGeometryHandler (_object) {
  _object.needsUpdate = true;
  if (typeof _object.geometry !== "undefined") {
    _object.geometry.computeBoundingBox();
    _object.geometry.computeBoundingSphere();
  }
  _object.updateMatrix();
  _object.updateMatrixWorld(true);
}

// The world box of a model. A .one4d part shown at a coarse level carries
// its whole extent (userData.oneBounds, one-viewer.js): placed by that, the
// model stays where its finest level (and the GLB) would put it.
export function modelBounds(_object, precise = false) {
  _object.updateWorldMatrix(true, true);
  const own = _object.userData?.oneBounds;
  if (own?.isBox3) return own.clone().applyMatrix4(_object.matrixWorld);
  let carries = false;
  _object.traverse((child) => { if (child.userData?.oneBounds?.isBox3) carries = true; });
  if (!carries) return new THREE.Box3().setFromObject(_object, precise);
  const box = new THREE.Box3();
  _object.children.forEach((child) => box.union(modelBounds(child, precise)));
  if (_object.geometry) box.union(new THREE.Box3().setFromObject(new THREE.Mesh(_object.geometry), precise).applyMatrix4(_object.matrixWorld));
  return box;
}

function centerObjectAtOrigin(_object) {
  const boundingBox = modelBounds(_object, true);
  if (boundingBox.isEmpty()) return;

  const center = new THREE.Vector3();
  boundingBox.getCenter(center);
  _object.position.sub(center);
  _object.updateMatrixWorld(true);
}

// Centres a model on the grid: middle of its bounding box over the origin,
// bottom at y = 0. The shift is relative to the current position because the
// box is in world space - a streamed (tiled) model's group already carries
// the transform that centres/orients it (tiles.js).
export function placeOnGrid(_object) {
  const boundingBox = modelBounds(_object);
  if (boundingBox.isEmpty()) return;
  _object.position.x -= (boundingBox.min.x + boundingBox.max.x) / 2;
  _object.position.y -= boundingBox.min.y;
  _object.position.z -= (boundingBox.min.z + boundingBox.max.z) / 2;
  _object.updateMatrixWorld();
}

// The URL (?upAxis=) wins, as for testing a model or embedding it; then the
// model's saved metadata, then its config / manifest entry. None: +Y.
function resolveUpAxis(_metadata, configModel) {
  return normalizeUpAxis(window.Viewer?.urlOptions?.upAxis)
    ?? normalizeUpAxis(_metadata?.upAxis)
    ?? normalizeUpAxis(configModel?.upAxis)
    ?? null;
}

function setupCameraHandler(_object, meta) {
  if (!meta) return;

  const target = normalizeVec3(meta.controlsTarget);
  const camPos = normalizeVec3(meta.cameraPosition);

  if (!target && !camPos) return;

  const wasDamping = core.controls.enableDamping;
  core.controls.enableDamping = false;

  if (target) {
    core.controls.target?.set(target.x, target.y, target.z);
  }

  if (camPos) {
    core.camera.position?.set(camPos.x, camPos.y, camPos.z);
  }

  core.camera.updateProjectionMatrix();
  core.controls.update();
  core.controls.saveState();
  core.controls.enableDamping = wasDamping;
  // A saved camera is a start view chosen (the renders' front,
  // editor/publish-check.js).
  if (camPos) window.Viewer?.markStartViewChosen?.();
}

export const setupObject = (_object, _metadata) => {
  // Only a settings object counts as metadata. Anything else (e.g. the "" a
  // viewer without metadataUrl used to pass) would take the metadata branch
  // below, which leaves the model where it was loaded - neither centred nor
  // on the grid.
  if (_metadata === null || typeof _metadata !== "object") _metadata = null;
  let model;
  const firstChild = getFirstModelChild(_object);
  if (!firstChild) {
    model = fetchObjectFromConfig(_object.name);
  } else {
    model = fetchObjectFromConfig(firstChild.name); //TODO: check for multiple objects
  }
  // Models from a IIIF (or AIM3D) manifest carry their transform (Scale/
  // Rotate/TranslateTransform, PointSelector position) in the config entry of
  // the model being loaded, whatever the model's own node names are.
  const manifestSource = core.CONFIG?.entity?.metadata?.sourceType;
  if (!model && (manifestSource === "IIIF" || manifestSource === "AIM3IF")) {
    model = core.objectsConfig?.models?.[core.objectsConfig.setupIndex];
  }

  // Which axis of the file is up (up-axis.js), before any placement: the
  // transforms below and the grid placement are for the upright model.
  const configModel = model ?? core.objectsConfig?.models?.[core.objectsConfig?.setupIndex];
  applyUpAxis(_object, resolveUpAxis(_metadata, configModel));

  if (_metadata != null) {
    setupObjectHandler(_object, _metadata);
    setupGeometryHandler(_object);
    setupCameraHandler(_object, _metadata);
    // The materials edited and saved (editor/materials-editor.js).
    if (Array.isArray(_metadata.materials)) window.Viewer?.applySavedMaterials?.(_metadata.materials);
    // The section cuts and measurements saved with the settings
    // (editor/clipping.js, editor/measurement.js).
    if (_metadata.clipping) window.Viewer?.applySavedClipping?.(_metadata.clipping);
    if (Array.isArray(_metadata.measurements)) window.Viewer?.applySavedMeasurements?.(_metadata.measurements, _object);
  }
  else if (typeof core.objectsConfig !== "undefined" && model) { //Setup from config
    if ((!Array.isArray(core.objectsConfig.models) || core.objectsConfig.models.length === 0) && _metadata == null) {
      if (model.position != null) _object.position.set(model.position.x, model.position.y, model.position.z);

      if (model.scale != null) _object.scale.set(model.scale.x, model.scale.y, model.scale.z);
      
      if (model.rotation != null) _object.rotation.set(THREE.MathUtils.degToRad(model.rotation.x), THREE.MathUtils.degToRad(model.rotation.y), THREE.MathUtils.degToRad(model.rotation.z));
    } else {
      let m = core.objectsConfig.models[core.objectsConfig.setupIndex];
      if (m != undefined && _metadata == null) {
        //console.log("Applying config for index", core.objectsConfig.setupIndex, m);
        setupObjectHandler(_object, m);
      } else if (_metadata != null) {
        // Fallback to metadata
        setupObjectHandler(_object, _metadata);
      }        
    }
    setupGeometryHandler(_object);
  }
  else {
    var boundingBox = new THREE.Box3();
    if (Array.isArray(_object)) {
      for (let i = 0; i < _object.length; i++) {
        boundingBox.setFromObject(_object[i]);
        _object[i].position.set(
          -(boundingBox.min.x + boundingBox.max.x) / 2,
          -boundingBox.min.y,
          -(boundingBox.min.z + boundingBox.max.z) / 2
        );
        _object[i].needsUpdate = true;
        if (typeof _object[i].geometry !== "undefined") {
          _object[i].geometry.computeBoundingBox();
          _object[i].geometry.computeBoundingSphere();
        }
        _object[i].updateMatrixWorld();
      }
    } else if (_object.isGroup) {
      // Keep non-presentation behavior, but center fully in presentation mode.
      if (core.PRESENTATION_MODE) {
        centerObjectAtOrigin(_object);
      } else {
        placeOnGrid(_object);
      }
    } else if (!core.PRESENTATION_MODE) {
      // A single mesh (STL, PLY, IFC, ...): same placement as a group.
      placeOnGrid(_object);
      setupGeometryHandler(_object);
    } else {
      // In presentation mode keep local hierarchy transforms and center only the whole object.
      centerObjectAtOrigin(_object);
      setupGeometryHandler(_object);
    }
  }

  core.cameraLight.position.set(
    core.camera.position.x,
    core.camera.position.y,
    core.camera.position.z
  );
  if (Array.isArray(_object)) {
    core.cameraLightTarget.position.set(
      _object[0].position.x,
      _object[0].position.y,
      _object[0].position.z
    );
  } else {
    core.cameraLightTarget.position.set(
      _object.position.x,
      _object.position.y,
      _object.position.z
    );
  }
  core.cameraLight.target.updateMatrixWorld();
  core.objectsConfig.setupIndex++;
}

async function setupEmptyCamera(_object) {
  log.debug("Setting up an empty camera");
  _object.updateWorldMatrix(true, true);
  var boundingBox = new THREE.Box3();
  if (Array.isArray(_object)) {
    for (let i = 0; i < _object.length; i++) {
      const box = new THREE.Box3().setFromObject(_object[i], true);
      boundingBox.union(box);
    }
  } else {
    boundingBox.setFromObject(_object, true);
  }
  var size = new THREE.Vector3();
  boundingBox.getSize(size);
  var center = new THREE.Vector3();
  boundingBox.getCenter(center);
  // Set camera position at the center level, behind the model
  const distance = size.length();
  core.camera.position.set(center.x, center.y, center.z + distance);
  await fitCameraToCenteredObject(_object, true, null);
}

function parseColor(v) {
  if (Array.isArray(v)) {
    const [r, g, b, a = 1] = v;
    return { r, g, b, a };
  }

  if (typeof v === "string") {
    return parseCssColor(v); // #hex / rgb / rgba
  }

  return null;
}

function parseGradientArray(arr) {
  if (!Array.isArray(arr) || arr.length === 0) return null;

  // [r, g, b] → single color
  if (
    arr.length === 3 &&
    arr.every(v => typeof v === "number")
  ) {
    return {
      type: "linear",
      colors: [ { r: arr[0], g: arr[1], b: arr[2], a: 1 } ]
    };
  }

  // list of colors
  const colors = arr
    .map(parseColor)
    .filter(Boolean);

  if (colors.length < 2) return null;

  return {
    type: "linear",
    colors
  };
}

function resolveBackground(meta, sceneId) {
  const raw =
    meta?.scenes?.[sceneId]?.background ??
    meta?.scene?.background ??
    meta?.globals?.background ??
    core.objectsConfig?.scenes?.[sceneId]?.background ??
    null;

  if (!raw) return { kind: "default" };

  // object + array of colors
  if (typeof raw === "object" && Array.isArray(raw.value)) {
    const gradient = parseGradientArray(raw.value);
    if (gradient) {
      const normalizedGradient = normalizeGradient(gradient);
      return { kind: "gradient", normalizedGradient };
    }
  }

  // css string
  if (typeof raw === "string") {
    const gradient = parseGradient(raw);
    if (gradient) {
      const normalizedGradient = normalizeGradient(gradient);
      return { kind: "gradient", normalizedGradient };
    }
    return { kind: "color", color: raw };
  }

  return { kind: "default" };
}

export async function setupCamera(_object, _data) {
  const _light = core.lightObjects[0];
  const cfg = _data ?? core.CONFIG ?? null;
  const fallback = _data ?? null;
  setManifestGround(fallback, core.activeScene);
  const urlCameraPosition = normalizeVec3(window.Viewer?.urlOptions?.cameraPosition);
  const urlCameraTarget = normalizeVec3(window.Viewer?.urlOptions?.cameraTarget);
  const urlCameraFov = Number.isFinite(window.Viewer?.urlOptions?.cameraFov)
    ? window.Viewer.urlOptions.cameraFov
    : null;
  const toVec3Array = (value) => {
    const normalized = normalizeVec3(value);
    return normalized ? [normalized.x, normalized.y, normalized.z] : null;
  };

  // --- CAMERA POSITION ---
  const camPos = urlCameraPosition ?? cfg?.cameraPosition ?? fallback?.camera?.position;

  if (camPos === null || camPos === undefined || (camPos.x === 0 && camPos.y === 0 && camPos.z === 0)) {
    await setupEmptyCamera(_object);
  } else if (Array.isArray(camPos)) {
    core.camera.position.set(camPos[0], camPos[1], camPos[2]);
  } else if (camPos && typeof camPos === "object") {
    core.camera.position.set(camPos.x, camPos.y, camPos.z);
  } else {
    await setupEmptyCamera(_object);
  }

  // --- CONTROLS TARGET + ZOOM ---
  const target = urlCameraTarget ?? cfg?.controlsTarget ?? fallback?.camera?.target;

  if (Array.isArray(target)) {
    core.controls.target.set(target[0], target[1], target[2]);
  } else if (target) {
    core.controls?.target.set(target.x, target.y, target.z);
  }

  const customZoom = cfg?.controlsZoom?.[0];

  if (typeof customZoom === "number" && customZoom !== 0) {
    const dir = new THREE.Vector3()
    .subVectors(core.camera.position, core.controls?.target || new THREE.Vector3())
    .normalize();


    core.camera.position
    .copy(core.controls?.target || new THREE.Vector3())
    .add(dir.multiplyScalar(customZoom));
  }

  if (urlCameraFov !== null) {
    core.camera.fov = Math.min(179, Math.max(1, Number(urlCameraFov)));
  }

  // --- LIGHTS ---
  if (!cfg && fallback?.scene?.lights) {
    fallback.scene.lights.forEach(light => {
      switch (light.type) {
        case "directional":
        _light.position.set(light.position.x, light.position.y, light.position.z);
        _light.color = new THREE.Color(normalizeColor(light.color));
        _light.intensity = light.intensity;
        break;
        case "ambient":
        core.ambientLight.color = new THREE.Color(normalizeColor(light.color));
        core.ambientLight.intensity = light.intensity;
        break;
        case "point":
        core.cameraLight.color = new THREE.Color(normalizeColor(light.color));
        core.cameraLight.intensity = light.intensity;
        break;
      }
    });
  } 
  else if (cfg) {
    if (cfg.lightAmbientColor) {
      core.ambientLight.color = new THREE.Color(normalizeColor(cfg.lightAmbientColor[0]));
      core.ambientLight.intensity = cfg.lightAmbientIntensity?.[0] ?? core.ambientLight.intensity;
    }

    if (cfg.lightColor) {
      _light.color = new THREE.Color(normalizeColor(cfg.lightColor[0]));
      _light.intensity = cfg.lightIntensity?.[0] ?? _light.intensity;
    }

    if (cfg.lightCameraColor) {
      core.cameraLight.color = new THREE.Color(normalizeColor(cfg.lightCameraColor[0]));
      core.cameraLight.intensity = cfg.lightCameraIntensity?.[0] ?? core.cameraLight.intensity;
    }
  }

  // --- BACKGROUND ---
  //const sceneBg = fallback?.scene?.background;

  if (!core.PRESENTATION_MODE) {
    const bg = resolveBackground(fallback, core.activeScene);

    switch (bg.kind) {
      case "gradient":
      case "radial":
        applyGradientCss(bg.normalizedGradient);
        break;

      case "color":
      case "linear":
        changeBackground("linear", bg.color);
        break;

      case "default":
      case "unknown":
        changeBackground(
          "radial",
          core.colors.BackgroundColor,
          core.colors.BackgroundColorOuter
        );
        break;
    }
  } else {
    const grandient = {type: "radial", colors: [{r: 255, g: 255, b: 255, a: 0}, {r: 255, g: 255, b: 255, a: 0}]};
    applyGradientCss(grandient);
  }

  core.camera.updateProjectionMatrix();
  core.controls?.update();
  const fitConfig = cfg && typeof cfg === "object" ? { ...cfg } : {};
  const fitCameraPosition = toVec3Array(camPos);
  const fitControlsTarget = toVec3Array(target);
  if (fitCameraPosition) {
    fitConfig.cameraPosition = fitCameraPosition;
  }
  if (fitControlsTarget) {
    fitConfig.controlsTarget = fitControlsTarget;
  }
  // Where the directional light was saved (the metadata, a scene's lights);
  // without it, it goes round the model (editor/scene-lights.js).
  const sceneLight = fallback?.scene?.lights?.find?.((light) => light?.type === "directional");
  if (!fitConfig.lightPosition && sceneLight?.position) {
    fitConfig.lightPosition = sceneLight.position;
    fitConfig.lightTarget = sceneLight.target;
  }

  await fitCameraToCenteredObject(_object, true, fitConfig);
}

// Whether this browser (a cookie) or device (app storage) has used the
// viewer before: then the hand hint only sweeps twice instead of until the
// first touch. Set on the first interaction with the model.
const VIEWER_USED_KEY = "dfg3dviewer-used";

export function hasUsedViewer() {
  try {
    if (window.localStorage.getItem(VIEWER_USED_KEY) === "1") return true;
  } catch {
    // Storage blocked - the cookie may still say.
  }
  return document.cookie.split(";").some((part) => part.trim().startsWith(`${VIEWER_USED_KEY}=1`));
}

export function markViewerUsed() {
  try {
    window.localStorage.setItem(VIEWER_USED_KEY, "1");
  } catch {
    // Storage blocked: the cookie alone.
  }
  document.cookie = `${VIEWER_USED_KEY}=1; max-age=${365 * 24 * 3600}; path=/; SameSite=Lax`;
}

  // Show interaction hint on first load
  function showInteractionHint(boxCenter) {
  if (window.__E2E__) return;
  if (window.Viewer?.isEmbedMode?.()) return;
  if (window.Viewer?.urlOptions?.cameraPosition || window.Viewer?.urlOptions?.cameraTarget) return;
  // In a shared session (editor/live-link.js) the camera is the others' too:
  // the hint's sway would go to everyone.
  if (window.Viewer?.liveLinkState?.session || new URLSearchParams(window.location.search).get('session')) return;
  //if (localStorage.getItem("viewerHintSeen")) return;

  if (core.GESTURE == null) return;
  core.GESTURE.rotate = true;
  // Returning users: two sweeps, then it stops (0 = until the first touch).
  core.GESTURE.maxCycles = hasUsedViewer() ? 2 : 0;

  core.GESTURE.target = boxCenter.clone();
  core.controls.target.copy(core.GESTURE.target);

  if (core.handHint == null) return;
  core.handHint.hidden = false;
  window.Viewer?.placeHandHint?.();
  core.handHint.classList.add("hand-drag-animate");
}

async function animateCameraToPose ({
  finalCameraPos,     // THREE.Vector3 (target camera position)
  finalTarget,        // THREE.Vector3 (target)
  boundingBox,        // THREE.Box3 (optional, near/far)
  duration = 3500,
  easing = TWEEN.Easing.Cubic.Out,
  startOffsetFactor = 0.5, // % of moving back (0.2–0.4 should be good)
  animate = true,
  distanceOffsetFactor = 0,   // additional factor to move closer (0.1 = 10% closer) (optional)
  distanceOffsetUnits  = 0,   // additional world units to move closer (optional)
}) {
  const tweenToken = (core.cameraTweenToken ?? 0) + 1;
  core.cameraTweenToken = tweenToken;

  const endCamPos = finalCameraPos.clone();
  const endTarget = finalTarget.clone();

  const dir = endCamPos.clone().sub(endTarget).normalize();

  const baseDistance = endCamPos.distanceTo(endTarget);

  const distanceOffset =
    baseDistance * distanceOffsetFactor + distanceOffsetUnits;

  const startCamPos = endCamPos.clone().add(
    dir.multiplyScalar(
      baseDistance * startOffsetFactor + distanceOffset
    )
  );
  const startTarget = endTarget.clone(); // target

  // === (near / far / limits) ===
  // Set for the new model before anything moves the camera, not when the
  // fly-in completes: a manifest camera applied meanwhile cancels the fly-in
  // (stopCameraIntro), and OrbitControls.update() then clamped its distance
  // to the previous model's maxDistance - leaving the camera inside a larger
  // model, with no way to zoom out.
  const boxCenter = boundingBox ? boundingBox.getCenter(new THREE.Vector3()) : new THREE.Vector3();
  if (boundingBox) {
    const boxSize = boundingBox.getSize(new THREE.Vector3()).length();

    const maxDistance =
      endCamPos.distanceTo(boxCenter) + boxSize;

    core.camera.near = Math.max(maxDistance / 1000, 0.001);
    core.camera.far  = maxDistance * 10;
    core.camera.updateProjectionMatrix();

    if (core.controls) {
      core.controls.maxDistance = maxDistance * 2;
    }
  }

  if (!animate) {
    core.camera.position.copy(endCamPos);
    core.controls?.target.copy(endTarget);
    core.controls?.update();
    return;
  }

  core.camera.position.copy(startCamPos);
  core.controls?.target.copy(startTarget);
  core.controls?.update();

  const camTweenPos = startCamPos.clone();
  const targetTweenPos = startTarget.clone();

  core.cameraTween = new TWEEN.Tween(camTweenPos)
    .to(endCamPos, duration)
    .easing(easing)
    .onUpdate(() => {
      if (core.cameraTweenToken !== tweenToken) return;
      core.camera.position.copy(camTweenPos);
    });

  core.targetTween = new TWEEN.Tween(targetTweenPos)
    .to(endTarget, duration)
    .easing(easing)
    .onUpdate(() => {
      if (core.cameraTweenToken !== tweenToken) return;
      core.controls?.target.copy(targetTweenPos);
      core.controls?.update();
    });

  core.cameraTween.start();
  core.targetTween.start();
  // For the tests: whether a fly-in is still running (a slow frame rate can
  // make the camera look still for a while before it arrives).
  if (window.viewer) window.viewer.isCameraAnimating = () => Boolean(core.cameraTween?.isPlaying?.());

  // === (near / far / limits) ===
  core.cameraTween.onComplete(() => {
    if (core.cameraTweenToken !== tweenToken) return;
    core.camera.position.copy(endCamPos);
    core.controls?.target.copy(endTarget);
    core.controls?.update();

    if (window.Viewer?.urlOptions?.cameraPosition || window.Viewer?.urlOptions?.cameraTarget || Number.isFinite(window.Viewer?.urlOptions?.cameraFov)) {
      // Only reassert position/target/fov here - projection was already resolved
      // by the initial applyCameraOverridesFromUrl() call (or overridden by a
      // manifest's own perspectiveMode since). Re-applying it this late would
      // silently undo a manifest's camera choice made in between.
      window.Viewer?.applyCameraOverridesFromUrl?.({ skipProjection: true });
      core.controls?.saveState?.();
      return;
    }

    showInteractionHint(boxCenter);
  });
}

// How much of the view (from its middle to its edge) the model may take
// when it is framed: the rest is room round it, and for the toolbars over
// the canvas.
const FIT_VIEW_FILL = 0.7;

// The distance from the box's centre, along `toCamera`, at which all of the
// box is in view: each corner of it inside FIT_VIEW_FILL of the frustum, at
// its own depth. Not only the box's height and width at its centre - corners
// nearer the camera than the centre, and a box seen across its diagonal,
// stuck out of the view.
export function fitDistanceForBox(boundingBox, toCamera, camera = core.camera, fill = FIT_VIEW_FILL) {
  if (!boundingBox || boundingBox.isEmpty()) return 1;
  const fov = Number.isFinite(camera?.fov) ? camera.fov : 45;
  const aspect = Number.isFinite(camera?.aspect) && camera.aspect > 0 ? camera.aspect : 1;
  const tanY = Math.tan(THREE.MathUtils.degToRad(fov / 2)) * fill;
  const tanX = tanY * aspect;
  const back = toCamera.clone().normalize();
  const worldUp = Math.abs(back.y) > 0.999 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0);
  const right = new THREE.Vector3().crossVectors(worldUp, back).normalize();
  const up = new THREE.Vector3().crossVectors(back, right);
  const center = boundingBox.getCenter(new THREE.Vector3());
  const corner = new THREE.Vector3();
  let distance = 0;
  for (const x of [boundingBox.min.x, boundingBox.max.x]) {
    for (const y of [boundingBox.min.y, boundingBox.max.y]) {
      for (const z of [boundingBox.min.z, boundingBox.max.z]) {
        corner.set(x, y, z).sub(center);
        // In front of the camera by (distance - toward), sideways by
        // |across|: inside the view once that depth is |across| / tan.
        const toward = corner.dot(back);
        distance = Math.max(
          distance,
          toward + Math.abs(corner.dot(right)) / tanX,
          toward + Math.abs(corner.dot(up)) / tanY
        );
      }
    }
  }
  return Math.max(distance, boundingBox.getSize(new THREE.Vector3()).length() * 0.01, 1e-3);
}

// The models shown, as one box (non-precise: their geometries' boxes).
export function loadedModelsBox() {
  const box = new THREE.Box3();
  (core.mainObject || []).flat().forEach((object) => {
    if (object?.isObject3D) box.expandByObject(object);
  });
  return box;
}

// The view a manifest's camera was set on (AIM3DViewer.camera.aspect, or
// only its orientation): its width to height, or null when the manifest
// says neither - then nobody knows what the camera showed.
export function authoredViewAspect(cameraConfig) {
  const aspect = Number(cameraConfig?.aspect);
  if (Number.isFinite(aspect) && aspect > 0) return aspect;
  if (cameraConfig?.orientation === "portrait") return 9 / 16;
  if (cameraConfig?.orientation === "landscape") return 16 / 9;
  return null;
}

// The orientation of a view of that width to height.
export function viewOrientation(aspect) {
  return aspect < 1 ? "portrait" : "landscape";
}

// Where a manifest's camera goes back to along its line of sight, still
// looking at `target`, for the view it is shown in now:
// - set on a known view (authoredAspect): what it showed there was meant -
//   a model cut off there stays so. Only a narrower view than that (a phone
//   held upright seeing a desktop's camera) takes it back, until the model
//   is no wider in view than it was there (or than a fitted one,
//   FIT_VIEW_FILL, whichever is more);
// - set on an unknown one (null): the whole model is brought into view, as
//   a fitted one is (FIT_VIEW_FILL across and up) - never closer than set.
// A camera in the model (an interior) stays where it is.
export function positionForView(position, target, {
  camera = core.camera,
  boundingBox = loadedModelsBox(),
  authoredAspect = null,
} = {}) {
  const unchanged = position.clone();
  if (!camera?.isPerspectiveCamera || !boundingBox || boundingBox.isEmpty()) return unchanged;
  const aspect = camera.aspect;
  if (!(Number.isFinite(aspect) && aspect > 0)) return unchanged;
  const known = Number.isFinite(authoredAspect) && authoredAspect > 0;
  if (known && aspect >= authoredAspect) return unchanged;
  if (boundingBox.containsPoint(position)) return unchanged;
  const back = position.clone().sub(target);
  const authoredDistance = back.length();
  if (!(authoredDistance > 0)) return unchanged;
  back.divideScalar(authoredDistance);
  const worldUp = Math.abs(back.y) > 0.999 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0);
  const right = new THREE.Vector3().crossVectors(worldUp, back).normalize();
  const up = new THREE.Vector3().crossVectors(back, right);
  const tanY = Math.tan(THREE.MathUtils.degToRad((Number.isFinite(camera.fov) ? camera.fov : 45) / 2));

  const corners = [];
  const corner = new THREE.Vector3();
  for (const x of [boundingBox.min.x, boundingBox.max.x]) {
    for (const y of [boundingBox.min.y, boundingBox.max.y]) {
      for (const z of [boundingBox.min.z, boundingBox.max.z]) {
        corner.set(x, y, z).sub(target);
        const toward = corner.dot(back);
        // A corner behind the camera: it stands among the model's parts.
        if (authoredDistance - toward <= authoredDistance * 1e-3) return unchanged;
        corners.push({ toward, across: Math.abs(corner.dot(right)), upward: Math.abs(corner.dot(up)) });
      }
    }
  }
  let distance;
  if (known) {
    // How much of the width the model took where the camera was set.
    const authoredFill = Math.max(...corners.map(({ toward, across }) => (
      across / ((authoredDistance - toward) * tanY * authoredAspect)
    )));
    const tanX = tanY * aspect * Math.max(authoredFill, FIT_VIEW_FILL);
    distance = Math.max(...corners.map(({ toward, across }) => toward + across / tanX));
  } else {
    const tanX = tanY * aspect * FIT_VIEW_FILL;
    const tanUp = tanY * FIT_VIEW_FILL;
    distance = Math.max(...corners.map(({ toward, across, upward }) => (
      toward + Math.max(across / tanX, upward / tanUp)
    )));
  }
  if (!(distance > authoredDistance)) return unchanged;
  return target.clone().addScaledVector(back, distance);
}

async function fitCameraToCenteredObject(object, _fit, cfg) {
  const boundingBox = new THREE.Box3();
  if (Array.isArray(object)) {
    for (let i = 0; i < object.length; i++) {
      const box = new THREE.Box3().setFromObject(object[i], true);
      boundingBox.union(box);
    }
  } else {
    boundingBox.setFromObject(object, true);
  }

  var size = new THREE.Vector3(), center = new THREE.Vector3();
  boundingBox.getSize(size);
  boundingBox.getCenter(center); // center point
  // ground
  var distance1 = new THREE.Vector3(
    Math.abs(boundingBox.max.x - boundingBox.min.x),
    Math.abs(boundingBox.max.y - boundingBox.min.y),
    Math.abs(boundingBox.max.z - boundingBox.min.z)
  );
  core.gridSize = Math.max(distance1.x, distance1.y, distance1.z);

  // The directional light round the model, or where it was saved.
  placeDirectionalLight(core.dirLight, boundingBox, {
    position: cfg?.lightPosition,
    target: cfg?.lightTarget,
  });
  window.Viewer?.refreshLights?.();

  buildGround(boundingBox);
 
  // === fit camera distance ===
  // The view direction: from the front-left, a little above - or the
  // model's own (userData.viewDirection, [x, y, z]: an audio file's
  // landscape, audio.js, is seen from higher up).
  const own = (Array.isArray(object) ? object[0] : object)?.userData?.viewDirection;
  const dir = Array.isArray(own) && own.length === 3 && own.every(Number.isFinite) && own.some((value) => value !== 0)
    ? new THREE.Vector3(...own).normalize()
    : new THREE.Vector3(0.5, -0.25, -1).normalize();
  const distance = fitDistanceForBox(boundingBox, dir.clone().negate());
  dir.multiplyScalar(-distance);

  const finalCameraPos = center.clone().add(dir);
  const finalTarget = center.clone();

  // === override from config if available ===
  const overrideCameraPosition = normalizeVec3(cfg?.cameraPosition);
  if (overrideCameraPosition) {
    finalCameraPos.set(
      overrideCameraPosition.x,
      overrideCameraPosition.y,
      overrideCameraPosition.z
    );
  }

  const overrideControlsTarget = normalizeVec3(cfg?.controlsTarget);
  if (overrideControlsTarget) {
    finalTarget.set(
      overrideControlsTarget.x,
      overrideControlsTarget.y,
      overrideControlsTarget.z
    );
  }

  // Store reset position for "Reset camera" action
  core.cameraCoords = finalCameraPos.clone();
  core.controlsTarget = finalTarget.clone();

  // === animate ===
  await animateCameraToPose({
    finalCameraPos,
    finalTarget,
    boundingBox,
    duration: 3500,
    startOffsetFactor: 0.15,
    distanceOffsetFactor: -0.5, // 0.1 = 10% closer
    distanceOffsetUnits: 0, // +0.5 world units
  });

  if (_fit) {
    var rotateMetadata = new THREE.Vector3();
    rotateMetadata = new THREE.Vector3(
      THREE.MathUtils.radToDeg(core.helperObjects[0]?.rotation.x || 1),
      THREE.MathUtils.radToDeg(core.helperObjects[0]?.rotation.y || 5),
      THREE.MathUtils.radToDeg(core.helperObjects[0]?.rotation.z || 1)
    );
    const rootObject = Array.isArray(object) ? object[0] : object;
    core.objectsConfig.originalMetadata = {
      objPosition: [rootObject?.position?.x || 0, rootObject?.position?.y || 0, rootObject?.position?.z || 0],
      objRotation: [rotateMetadata.x, rotateMetadata.y, rotateMetadata.z],
      upAxis: getUpAxis(rootObject),
      objScale: [
        core.helperObjects[0]?.scale.x || 1,
        core.helperObjects[0]?.scale.y || 5,
        core.helperObjects[0]?.scale.z || 1,
      ],
      cameraPosition: [core.camera.position.x, core.camera.position.y, core.camera.position.z],
      controlsTarget: [core.controls.target.x, core.controls.target.y, core.controls.target.z],
    };
  }
  if (!core.PRESENTATION_MODE) {
    setupClippingPlanes(object);
  }

}

function parseGradient(str) {
  if (!str || typeof str !== "string") return null;

  // Match "radial-gradient" or "linear-gradient"
  const typeMatch = str.match(/(radial|linear)-gradient\s*\(([^,]+)/i);
  const gradientType = typeMatch ? typeMatch[1].toLowerCase() : null;
  const shapeOrDirection = typeMatch ? typeMatch[2].trim() : null;

  const colors = [];

  /* ==========================
     RGB / RGBA
  ========================== */
  const rgbMatches = str.matchAll(
    /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)/gi
  );

  for (const [, r, g, b, a] of rgbMatches) {
    colors.push({
      r: +r,
      g: +g,
      b: +b,
      a: a !== undefined ? +a : 1,
    });
  }

  /* ==========================
     HEX (#RGB / #RRGGBB)
  ========================== */
  // Six digits first: "#336699" is not "#336" followed by "699".
  const hexMatches = str.matchAll(/#([0-9a-f]{6}|[0-9a-f]{3})(?![0-9a-f])/gi);

  for (const [, hex] of hexMatches) {
    const fullHex =
      hex.length === 3
        ? hex.split("").map(c => c + c).join("")
        : hex;

    colors.push({
      r: parseInt(fullHex.slice(0, 2), 16),
      g: parseInt(fullHex.slice(2, 4), 16),
      b: parseInt(fullHex.slice(4, 6), 16),
      a: 1,
    });
  }

  return {
    type: gradientType,        // "radial" | "linear"
    shapeOrDirection,          // "circle", "to right", etc.
    colors,                    // [{ r, g, b, a }]
  };
}

function rgbaToCss(c) {
  return `rgba(${c.r}, ${c.g}, ${c.b}, ${c.a})`;
}

function changeBackgroundHelper(_color1, _color2, _alpha = 100) {
  core.mainCanvas.style.setProperty(
    "background",
    `radial-gradient(circle, ${_color1} 0%, ${_color2} ${_alpha}%)`
  );
}

export function applyGradientCss(gradient) {
  if (!gradient || !Array.isArray(gradient.colors) || gradient.colors.length === 0) {
    return;
  }

  const colors = gradient.colors;

  // 1 color → solid background
  if (colors.length === 1) {
    const c = rgbaToCss(colors[0]);
    changeBackground("linear", c);
    return;
  }

  // 2 colors → legacy helper
  if (colors.length === 2) {
    const c1 = rgbaToCss(colors[0]);
    const c2 = rgbaToCss(colors[1]);
    changeBackground(gradient.type, c1, c2);
    return;
  }

  // >= 3 stops → full CSS gradient
  const stops = colors.map((c, i) => {
    const t = Math.round((i / (colors.length - 1)) * 100);
    return `${rgbaToCss(c)} ${t}%`;
  });

  const css =
    gradient.type === "radial"
      ? `radial-gradient(circle, ${stops.join(", ")})`
      : `linear-gradient(to bottom, ${stops.join(", ")})`;

  core.mainCanvas.style.setProperty("background", css);
}

// The background as one CSS colour ("#rrggbb"), or null for a gradient.
function solidBackgroundHex(_type, _color1, _color2) {
  const solid = _type === "linear" || String(_color1).trim() === String(_color2).trim();
  if (!solid || typeof _color1 !== "string") return null;
  const parsed = parseCssColor(_color1);
  if (!parsed) return null;
  return `#${[parsed.r, parsed.g, parsed.b].map((value) => Math.round(value).toString(16).padStart(2, "0")).join("")}`;
}

export function changeBackground(_type, _color1, _color2 = _color1, _alpha = 100) {
  // Exports write it as the IIIF scene's backgroundColor.
  core.sceneBackgroundColor = solidBackgroundHex(_type, _color1, _color2);
  switch (_type) {
    case "linear":
      changeBackgroundHelper(_color1, _color1, _alpha);
      break;
    case "gradient":
    case "radial":
      changeBackgroundHelper(_color1, _color2, _alpha);
      break;
  }
}

// Fits the section planes to the freshly positioned model; see editor/clipping.js.
function setupClippingPlanes(_geom) {
  window.Viewer?.refreshClippingForModel?.(_geom);
}


// Color helpers
export function invertHexColor(hexTripletColor) {
  let color = hexTripletColor.substring(1);
  color = parseInt(color, 16);
  color = 0xffffff ^ color;
  color = color.toString(16);
  color = ("000000" + color).slice(-6);
  return "#" + color;
}

export function getOrAddGuiController(object, prop) {
  const findController = (folder) => {
    if (!folder) return null;
    const controller = folder.controllers?.find(c => c._name === prop || c.property === prop);
    if (controller) return controller;

    for (const subfolder of folder.folders || []) {
      const found = findController(subfolder);
      if (found) return found;
    }
    return null;
  };

  let controller = findController(core.clippingFolder);
  if (controller) return controller;

  return core.clippingFolder?.add(object, prop);
}
