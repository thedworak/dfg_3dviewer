// What an AIM3D/IIIF manifest contains and whether each of its values is
// right: every attribute (every leaf of the JSON) is checked against a
// description of the known attributes below, and the result is grouped into
// features (model, annotations, timeline, photos...) - one icon each in the
// manifest lists. No three.js and no DOM here: this also runs in Node
// (scripts/inspect-manifest.mjs, the tests).
//
//   inspectAIM3DManifest(manifest) -> {
//     status: "ok" | "warning" | "error",
//     summary: { errors, warnings, infos, attributes, unknown },
//     features: [{ id, icon, label, present, count, status, errors, warnings }],
//     attributes: [{ path, value, level, feature, known, issues: [{ level, message }] }],
//     version: manifestVersionStatus(manifest) (manifest-version.js),
//   }
//
// Levels: "error" - the viewer cannot use the value (validateAIM3DManifest
// would reject the manifest, or IIIF requires otherwise); "warning" - it
// loads, but the value is probably wrong (a local URL, an empty text, a
// colour the browser does not know); "info" - worth knowing (an attribute
// the viewer does not know and ignores, a recommended one missing); "ok".
// validateAIM3DManifest stays the authority: its errors always win.

import {
  COMPARE_KINDS,
  COMPARE_LIGHTINGS,
  COMPARE_MODES,
  MATERIAL_PRESET_KEYS,
  MODEL_UP_AXES,
  RENDERING_ANTIALIAS_MODES,
  RENDERING_TONE_MAPPINGS,
  SHADING_MODES,
  TIMELINE_STAGE_TYPES,
  TIMELINE_TRANSITIONS,
  WEATHER_TYPES,
  WEATHER_SEASONS,
  SURROUNDINGS_KINDS,
  SURROUNDINGS_PERIODS,
  SURROUNDINGS_SEASONS,
  SURROUNDINGS_STYLES,
  SURROUNDINGS_TERRAINS,
  SURROUNDINGS_REGIONS,
  SURROUNDINGS_MASONRY,
  normalizeAIM3DManifest,
  validateAIM3DManifest,
} from "./aim3dviewer-validation.js";
import { CERTAINTY_SCOPES } from "./certainty-scale.js";
import { manifestVersionStatus } from "./manifest-version.js";
import { LIVE_DATA_RAMP_NAMES } from "../live-data-table.js";

export const INSPECTION_SCHEMA = "explora4d-manifest-inspection/1";

const LEVELS = ["ok", "info", "warning", "error"];
const MAX_TEXT = 200;

// Keep in sync with LIGHT_TYPES / CAMERA_TYPES in viewer/IIIF/presentation4.js
// and the light types annotations.js exports.
const LIGHT_TYPES = ["AmbientLight", "DirectionalLight", "PointLight", "SpotLight", "HemisphereLight"];
const CAMERA_TYPES = ["PerspectiveCamera", "OrthographicCamera"];
const SOUND_TYPES = ["AmbientAudio", "PointAudio", "SpotAudio"];
const TRANSFORM_TYPES = ["RotateTransform", "ScaleTransform", "TranslateTransform"];
const MOTIVATIONS = [
  "painting", "supplementing", "commenting", "describing", "tagging", "linking", "highlighting",
  "identifying", "assessing", "bookmarking", "classifying", "editing", "moderating", "questioning",
  "replying", "contentState", "activating", "transforming",
];
const ROTATION_ORDERS = ["XYZ", "XZY", "YXZ", "YZX", "ZXY", "ZYX"];

// ---- the features (icons) ------------------------------------------------------

const isObject = (value) => value != null && typeof value === "object" && !Array.isArray(value);
const asArray = (value) => (Array.isArray(value) ? value : value === undefined ? [] : [value]);
const typeOf = (value) => (isObject(value) ? value.type || value["@type"] || null : null);
const block = (manifest) => (isObject(manifest.AIM3DViewer) ? manifest.AIM3DViewer : {});
const has = (value) => (value !== undefined ? 1 : 0);
const length = (value) => (Array.isArray(value) ? value.length : 0);

function annotationsOf(manifest, pages) {
  return asArray(manifest.items).flatMap((scene) => asArray(scene?.[pages]))
    .concat(pages === "annotations" ? asArray(manifest.annotations) : [])
    .flatMap((page) => asArray(page?.items))
    .filter(isObject);
}

function paintedBodies(manifest) {
  return annotationsOf(manifest, "items").flatMap((annotation) => asArray(annotation.body))
    .map((body) => (typeOf(body) === "SpecificResource" && isObject(body.source) ? body.source : body))
    .filter(isObject);
}

function bodyFeature(body) {
  const resource = typeOf(body) === "SpecificResource" && isObject(body?.source) ? body.source : body;
  const type = typeOf(resource);
  if (CAMERA_TYPES.includes(type)) return "camera";
  if (LIGHT_TYPES.includes(type)) return "lights";
  if (SOUND_TYPES.includes(type)) return "sounds";
  return "model";
}

// The order is the order of the icons. `count` says whether the manifest has
// the feature (0 = not set) and how much of it.
export const MANIFEST_FEATURES = [
  { id: "model", label: "3D model", count: (m) => paintedBodies(m).filter((body) => bodyFeature(body) === "model").length },
  {
    id: "metadata",
    label: "Descriptive metadata",
    count: (m) => ["label", "summary", "metadata", "provider", "homepage", "navDate"].filter((key) => m[key] !== undefined).length,
  },
  { id: "rights", label: "Rights and attribution", count: (m) => has(m.rights) + has(m.requiredStatement) },
  { id: "annotations", label: "Annotations", count: (m) => annotationsOf(m, "annotations").length },
  {
    id: "camera",
    label: "Camera view",
    count: (m) => has(block(m).camera) + paintedBodies(m).filter((body) => bodyFeature(body) === "camera").length,
  },
  {
    id: "lights",
    label: "Lights",
    count: (m) => length(block(m).lights) + paintedBodies(m).filter((body) => bodyFeature(body) === "lights").length,
  },
  { id: "raking-light", label: "Raking light", count: (m) => has(block(m).rakingLight) },
  { id: "clipping", label: "Section planes", count: (m) => has(block(m).clipping) + has(block(m).viewer?.clipping) },
  { id: "timeline", label: "4D timeline", count: (m) => (block(m).timeline ? Math.max(length(block(m).timeline.stages), 1) : 0) },
  { id: "variants", label: "Reconstruction variants", count: (m) => length(block(m).variants?.items) || has(block(m).variants) },
  { id: "compare", label: "Comparison view", count: (m) => has(block(m).compare) },
  { id: "photos", label: "Historical photos", count: (m) => length(block(m).photos) },
  { id: "image", label: "Image tools", count: (m) => has(block(m).image) },
  { id: "volume", label: "Volume rendering", count: (m) => has(block(m).volume) },
  { id: "audio", label: "Audio view and playback", count: (m) => has(block(m).audio) },
  {
    id: "sounds",
    label: "Sounds",
    // The block's sources, else those painted into the scene (the same ones
    // when both are there), and the annotations' narrations.
    count: (m) => (length(block(m).sounds?.sources) || paintedBodies(m).filter((body) => bodyFeature(body) === "sounds").length)
      + annotationsOf(m, "annotations").filter((annotation) => annotation.AIM3DViewer?.audio !== undefined).length,
  },
  { id: "data", label: "Live data", count: (m) => (block(m).data ? Math.max(length(block(m).data.rows), 1) : 0) },
  { id: "location", label: "Geographic location", count: (m) => has(block(m).location) },
  { id: "sun", label: "Sun study", count: (m) => has(block(m).sun) },
  { id: "weather", label: "Weather", count: (m) => has(block(m).weather) },
  { id: "surroundings", label: "Generated surroundings", count: (m) => has(block(m).surroundings) },
  { id: "scene-suggest", label: "Suggested scene", count: (m) => has(block(m).sceneSuggest) },
  { id: "materials", label: "Materials", count: (m) => length(block(m).materials) },
  { id: "measurements", label: "Measurements", count: (m) => length(block(m).measurements) },
  {
    id: "certainty",
    label: "Level of certainty",
    count: (m) => has(block(m).certainty)
      + annotationsOf(m, "annotations").filter((annotation) => annotation.AIM3DViewer?.certainty !== undefined).length,
  },
  { id: "thumbnails", label: "Thumbnails", count: (m) => length(block(m).thumbnails) },
  { id: "transform", label: "Model transform and shading", count: (m) => has(block(m).modelTransform) },
  {
    id: "rendering",
    label: "Rendering and environment",
    count: (m) => has(block(m).viewer?.rendering) + has(block(m).viewer?.environmentMap) + has(block(m).viewer?.backgroundColor)
      + has(block(m).viewer?.splatLighting),
  },
  { id: "tour", label: "Guided tour", count: (m) => has(block(m).viewer?.tour) },
  { id: "settings", label: "Viewer settings", count: (m) => has(block(m).viewer) + has(block(m).integration) },
  { id: "manifest", label: "IIIF structure", count: () => 1 },
];

// ---- value checks ------------------------------------------------------------
// A check returns null (fine) or [level, message].

const isFiniteNumber = (value) => typeof value === "number" && Number.isFinite(value);

function text(value) {
  if (typeof value !== "string") return ["error", "must be a string"];
  if (!value.trim()) return ["warning", "is empty"];
  return null;
}

const anyString = (value) => (typeof value === "string" ? null : ["error", "must be a string"]);
const bool = (value) => (typeof value === "boolean" ? null : ["error", "must be a boolean"]);

function number({ min, max, above, below, integer, level = "error" } = {}) {
  return (value) => {
    if (!isFiniteNumber(value)) return ["error", "must be a finite number"];
    if (integer && !Number.isInteger(value)) return [level, "must be a whole number"];
    if (min !== undefined && value < min) return [level, max !== undefined ? `must be from ${min} to ${max}` : `must be >= ${min}`];
    if (max !== undefined && value > max) return [level, min !== undefined ? `must be from ${min} to ${max}` : `must be <= ${max}`];
    if (above !== undefined && value <= above) return [level, below !== undefined ? `must be between ${above} and ${below}` : `must be > ${above}`];
    if (below !== undefined && value >= below) return [level, above !== undefined ? `must be between ${above} and ${below}` : `must be < ${below}`];
    return null;
  };
}

const num = number();

function oneOf(values, level = "error") {
  return (value) => (values.includes(value) ? null : [level, `must be one of: ${values.join(", ")}`]);
}

const LOCAL_HOST = /^(localhost|127(?:\.\d+){3}|0\.0\.0\.0|\[::1\])$/i;

// An absolute URI (http(s), urn, data, mailto...) or a path relative to the
// manifest. Addresses of this computer work for nobody else.
function url(value, fetched = false) {
  const problem = text(value);
  if (problem) return problem;
  const trimmed = value.trim();
  if (/\s/.test(trimmed)) return ["warning", "contains spaces - must be URL-encoded"];
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    // Relative: resolved against the manifest's own URL.
    return null;
  }
  if (/^https?:$/.test(parsed.protocol) && LOCAL_HOST.test(parsed.hostname)) {
    return ["warning", `points at ${parsed.hostname} - works only on the computer that made it`];
  }
  // Identifiers may be http; files the viewer downloads are blocked on https pages.
  if (fetched && parsed.protocol === "http:") return ["info", "uses http - browsers block it on https pages (mixed content)"];
  return null;
}

// Colours the viewer passes to three.js / CSS: #rgb, #rrggbb, rgb(), hsl()
// or a colour name.
function color(value) {
  if (typeof value !== "string") return ["error", "must be a colour string"];
  const trimmed = value.trim();
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(trimmed)) return null;
  if (/^#([0-9a-f]{4}|[0-9a-f]{8})$/i.test(trimmed)) return ["info", "has an alpha channel, which the viewer ignores"];
  if (/^(rgb|hsl)a?\([^)]*\)$/i.test(trimmed) || /^[a-z]+$/i.test(trimmed)) return null;
  return ["warning", "is not a colour (#rrggbb expected)"];
}

function isoDate(value) {
  if (typeof value !== "string") return ["error", "must be a date string"];
  if (!/^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/.test(value.trim()) || Number.isNaN(Date.parse(value))) {
    return ["warning", "is not an ISO 8601 date (YYYY-MM-DDThh:mm:ssZ)"];
  }
  return null;
}

function mediaType(value) {
  if (typeof value !== "string") return ["error", "must be a string"];
  return /^[a-z]+\/[a-z0-9.+-]+$/i.test(value.trim()) ? null : ["warning", "is not a media type (e.g. model/gltf-binary)"];
}

// IIIF rights: a Creative Commons licence or a RightsStatements.org statement.
function rights(value) {
  if (typeof value === "string" && !/^[a-z][a-z0-9+.-]*:/i.test(value.trim())) {
    return ["warning", "must be a licence URI, e.g. https://creativecommons.org/licenses/by/4.0/"];
  }
  const problem = url(value);
  if (problem) return problem;
  if (!/^https?:\/\/(creativecommons\.org\/(licenses|publicdomain)\/|rightsstatements\.org\/vocab\/)/.test(value.trim())) {
    return ["info", "is not a Creative Commons or RightsStatements.org URI, which IIIF expects"];
  }
  return null;
}

const languageKey = (key) => (
  key === "none" || /^[a-z]{2,3}(-[A-Za-z0-9]{1,8})*$/.test(key) ? null : ["warning", `"${key}" is not a language code (BCP 47, e.g. "en", "pl")`]
);

const sunDate = (value) => (
  typeof value === "string" && /^(-?\d{1,4}-)?(0?[1-9]|1[0-2])-(0?[1-9]|[12]\d|3[01])$/.test(value.trim())
    ? null : ["error", 'must be "MM-DD" or "YYYY-MM-DD"']
);
const sunTime = (value) => (
  typeof value === "string" && /^([01]?\d|2[0-3]):[0-5]\d$|^24:00$/.test(value.trim()) ? null : ["error", 'must be "HH:MM"']
);

// ---- the known attributes ------------------------------------------------------
// leaf(check) a value; obj({...}) an object with these keys (others: "info,
// unknown"), arr(item) an array, map(value) an object with free keys (language
// maps), alt({ string, number, boolean, array, object }) by the value's type,
// ANY a free-form value the viewer passes on as it is. A function is a lazy
// spec (for recursion).

const leaf = (check) => ({ kind: "leaf", check });
const obj = (props, options = {}) => ({ kind: "object", props, ...options });
const arr = (items, options = {}) => ({ kind: "array", items, ...options });
const map = (value, options = {}) => ({ kind: "map", value, ...options });
const alt = (byType, options = {}) => ({ kind: "alt", byType, ...options });
const ANY = { kind: "any" };
const tag = (feature, spec) => ({ ...spec, feature });

const TEXT = leaf(text);
const STRING = leaf(anyString);
const BOOL = leaf(bool);
const NUM = leaf(num);
const URL_ = leaf(url);
// A file the viewer downloads (model, photo, thumbnail, metadata).
const FILE_URL = leaf((value) => url(value, true));
const COLOR = leaf(color);
const DATE = leaf(isoDate);
const LANG = alt({ string: TEXT, object: map(alt({ array: arr(TEXT), string: TEXT }), { key: languageKey }) }, { name: "a string or a language map" });
const NODE_NAMES = arr(TEXT);

const vector = (size) => alt({
  array: arr(NUM, { minLength: size }),
  object: obj(Object.fromEntries(["x", "y", "z"].slice(0, size).map((axis) => [axis, NUM])), { expect: [["x", "error"], ["y", "error"], ...(size === 3 ? [["z", "error"]] : [])] }),
}, { name: `a ${size}D vector array or object` });
const VEC2 = vector(2);
const VEC3 = vector(3);
const TRIPLE = arr(NUM, { exactLength: 3 });

const PANEL = obj({ position: VEC2, size: obj({ width: alt({ number: NUM, null: leaf(() => null) }), height: alt({ number: NUM, null: leaf(() => null) }) }) });
const CLIPPING = tag("clipping", obj({
  mode: obj({ x: BOOL, y: BOOL, z: BOOL }),
  // Planes flipped to keep the other side (editor/clipping.js).
  negated: obj({ x: BOOL, y: BOOL, z: BOOL }),
  constants: VEC3,
  outlineVisible: BOOL,
  outline: BOOL,
  // The cut faces' colour and the part cut away as a ghost (editor/clipping.js).
  fillColor: leaf(oneOf(["neutral", "plane"])),
  fillPattern: leaf(oneOf(["solid", "hatch"])),
  ghost: BOOL,
  // The section box (each axis' other side) and a plane put to a face.
  box: obj({ enabled: BOOL, low: obj({ x: NUM, y: NUM, z: NUM }) }),
  face: obj({ point: TRIPLE, normal: TRIPLE, depth: NUM, negated: BOOL }),
}));

const VIEWER = obj({
  container: TEXT,
  mailUrl: TEXT,
  mainUrl: FILE_URL,
  baseModulePath: STRING,
  background: STRING,
  credits: ANY,
  auth: obj({ enabled: BOOL, allowRegistration: BOOL }),
  manifestoForm: PANEL,
  metadataContainer: PANEL,
  baseNamespace: URL_,
  metadataUrl: FILE_URL,
  theme: leaf(oneOf(["light", "dark"])),
  language: leaf(oneOf(["en", "pl", "de"])),
  backgroundColor: tag("rendering", COLOR),
  environmentMap: tag("rendering", obj({ intensity: leaf(number({ min: 0 })), preset: TEXT, enabled: BOOL })),
  rendering: tag("rendering", obj({
    toneMapping: leaf(oneOf(RENDERING_TONE_MAPPINGS)),
    exposure: leaf(number({ min: 0 })),
    postprocessing: obj({
      enabled: BOOL,
      antialias: leaf(oneOf(RENDERING_ANTIALIAS_MODES)),
      ao: BOOL,
      aoIntensity: leaf(number({ min: 0, max: 2 })),
    }),
  })),
  splatLighting: tag("rendering", obj({
    enabled: BOOL,
    strength: leaf(number({ min: 0, max: 1 })),
    occlusion: leaf(number({ min: 0, max: 1 })),
  })),
  ...Object.fromEntries([
    "presentationMode", "sandbox", "lightweight", "editor", "forceLocalPreview", "autorotate",
    "disableInteraction", "hideUi", "hideMetadata", "showNotifications",
  ].map((key) => [key, BOOL])),
  autorotateSpeed: NUM,
  scale: VEC2,
  window: obj({ position: VEC2, size: obj({ width: NUM, height: NUM }) }),
  performance: leaf((value) => anyString(value) || oneOf(["high-performance", "low-power", "default"], "warning")(value)),
  units: alt({ number: NUM, string: TEXT }),
  gallery: ANY,
  editorToolbar: obj({ enabled: BOOL, position: VEC2, expanded: BOOL, visible: BOOL }),
  menuToolbar: obj({ enabled: BOOL, position: VEC2 }),
  clipping: CLIPPING,
  tour: tag("tour", obj({
    autostart: BOOL,
    autoplay: BOOL,
    loop: BOOL,
    stepDuration: leaf(number({ above: 0 })),
    transitionDuration: leaf(number({ min: 0 })),
  })),
});

const CERTAINTY_LEVEL = obj({ value: NUM, code: TEXT, symbol: STRING, color: COLOR, label: LANG, description: LANG }, {
  expect: [["value", "error"], ["code", "error"], ["color", "error"]],
});

const AIM3D_BLOCK = obj({
  version: TEXT,
  generatedAt: DATE,
  camera: tag("camera", obj({
    position: VEC3,
    target: VEC3,
    up: VEC3,
    fov: leaf(number({ above: 0, below: 180, level: "warning" })),
    zoom: leaf(number({ above: 0, level: "warning" })),
    distance: leaf(number({ min: 0, level: "warning" })),
    perspectiveMode: leaf(oneOf(["perspective", "orthographic"])),
    aspect: leaf(number({ above: 0, level: "warning" })),
    orientation: leaf(oneOf(["landscape", "portrait"])),
  })),
  viewer: tag("settings", VIEWER),
  integration: tag("settings", obj({
    type: TEXT,
    exportViewerUrl: URL_,
    api: obj({ thumbnailUploadEndpoint: STRING }),
  }, { open: true })),
  lights: tag("lights", arr(obj({
    type: leaf(oneOf(LIGHT_TYPES, "warning")),
    position: VEC3,
    target: VEC3,
    color: COLOR,
    groundColor: COLOR,
    intensity: leaf(number({ min: 0, level: "warning" })),
    distance: leaf(number({ min: 0, level: "warning" })),
    decay: leaf(number({ min: 0, level: "warning" })),
    angle: leaf(number({ above: 0, max: Math.PI / 2, level: "warning" })),
    penumbra: leaf(number({ min: 0, max: 1, level: "warning" })),
    visible: BOOL,
    name: TEXT,
    castShadow: BOOL,
  }))),
  certainty: tag("certainty", obj({
    label: LANG,
    min: NUM,
    max: NUM,
    unassessedColor: COLOR,
    visible: BOOL,
    opacity: leaf(number({ min: 0, max: 1 })),
    levels: arr(CERTAINTY_LEVEL, { minLength: 1 }),
  })),
  rakingLight: tag("raking-light", obj({
    enabled: BOOL,
    sweep: BOOL,
    direction: leaf(number({ min: 0, max: 360 })),
    height: leaf(number({ min: 1, max: 89 })),
  })),
  timeline: tag("timeline", obj({
    enabled: BOOL,
    showPanel: BOOL,
    year: NUM,
    startYear: NUM,
    endYear: NUM,
    label: LANG,
    description: LANG,
    transition: leaf(oneOf(TIMELINE_TRANSITIONS)),
    transitionDuration: leaf(number({ min: 0 })),
    playback: obj({
      autoplay: BOOL,
      loop: BOOL,
      yearsPerSecond: leaf(number({ above: 0 })),
      speed: leaf(number({ above: 0 })),
      pauseAtEvents: leaf(number({ min: 0 })),
    }),
    stages: arr(obj({
      year: NUM,
      type: leaf(oneOf(TIMELINE_STAGE_TYPES)),
      approximate: BOOL,
      yearLabel: LANG,
      label: LANG,
      description: LANG,
      source: LANG,
      nodes: NODE_NAMES,
    }, { expect: [["year", "error"], ["label", "info"]] })),
  })),
  variants: tag("variants", obj({
    enabled: BOOL,
    showPanel: BOOL,
    label: LANG,
    description: LANG,
    active: alt({ string: TEXT, array: arr(TEXT) }, { name: "an id, or one per group" }),
    groups: arr(obj({
      id: TEXT,
      label: LANG,
      description: LANG,
    }, { expect: [["id", "error"], ["label", "info"]] })),
    items: arr(obj({
      id: TEXT,
      label: LANG,
      description: LANG,
      source: LANG,
      certainty: NUM,
      group: TEXT,
      nodes: NODE_NAMES,
    }, { expect: [["id", "error"], ["label", "info"]] })),
  })),
  compare: tag("compare", obj({
    enabled: BOOL,
    mode: leaf(oneOf(COMPARE_MODES)),
    kind: leaf(oneOf(COMPARE_KINDS)),
    position: leaf(number({ min: 0, max: 1 })),
    left: obj({ variant: TEXT, year: NUM, shading: leaf(oneOf(SHADING_MODES)), lighting: leaf(oneOf(COMPARE_LIGHTINGS)) }),
    right: obj({ variant: TEXT, year: NUM, shading: leaf(oneOf(SHADING_MODES)), lighting: leaf(oneOf(COMPARE_LIGHTINGS)) }),
  })),
  photos: tag("photos", arr(obj({
    id: TEXT,
    src: FILE_URL,
    service: alt({ string: FILE_URL, object: ANY }),
    label: LANG,
    description: LANG,
    source: LANG,
    year: leaf(number({ integer: true, level: "warning" })),
    opacity: leaf(number({ min: 0, max: 1 })),
    view: obj({
      position: TRIPLE,
      target: TRIPLE,
      fov: leaf(number({ above: 0, below: 180 })),
      roll: NUM,
    }, { expect: [["position", "error"], ["target", "error"]] }),
  }, { expect: [["label", "info"], ["source", "info"]] }))),
  image: tag("image", obj({
    index: leaf(number({ min: 0, integer: true })),
    brightness: leaf(number({ min: -0.5, max: 0.5 })),
    contrast: leaf(number({ min: 0, max: 3 })),
    gamma: leaf(number({ min: 0.2, max: 3 })),
    saturation: leaf(number({ min: 0, max: 3 })),
    invert: BOOL,
    channel: leaf(oneOf(["rgb", "red", "green", "blue", "luminance"])),
    autoLevels: BOOL,
    equalize: BOOL,
    sharpen: leaf(number({ min: 0, max: 2 })),
    relief: leaf(number({ min: 0, max: 1 })),
    reliefAngle: leaf(number({ min: 0, max: 360 })),
    lightAzimuth: leaf(number({ min: 0, max: 360 })),
    lightElevation: leaf(number({ min: 1, max: 90 })),
    edges: leaf(number({ min: 0, max: 1 })),
    dstretch: BOOL,
    falseColor: leaf(oneOf(["none", "inferno", "viridis", "turbo"])),
    black: leaf(number({ min: 0, max: 1 })),
    white: leaf(number({ min: 0, max: 1 })),
    compare: BOOL,
    compareMode: leaf(oneOf(["loupe", "line"])),
    loupeZoom: leaf(number({ min: 1, max: 4 })),
    split: leaf(number({ min: 0, max: 1 })),
  })),
  volume: tag("volume", obj({
    seriesIndex: leaf(number({ min: 0, integer: true })),
    frame: leaf(number({ min: 0, integer: true })),
    mode: leaf(oneOf(["mip", "dvr", "iso"])),
    isoChannel: leaf(number({ min: 0, max: 3, integer: true })),
    iso: leaf(number({ min: 0, max: 1 })),
    density: leaf(number({ above: 0 })),
    brightness: leaf(number({ above: 0 })),
    sampling: leaf(number({ above: 0, max: 8 })),
    shade: BOOL,
    backdrop: BOOL,
    channels: arr(obj({
      on: BOOL,
      color: COLOR,
      auto: BOOL,
      low: leaf(number({ min: 0, max: 1 })),
      high: leaf(number({ min: 0, max: 1 })),
      window: STRING,
    })),
  })),
  audio: tag("audio", obj({
    frequencyScale: leaf(oneOf(["log", "linear"])),
    range: leaf(number({ min: 30, max: 120 })),
    heightScale: leaf(number({ above: 0 })),
    showTerrain: BOOL,
    showWaveform: BOOL,
    playback: obj({
      volume: leaf(number({ min: 0, max: 1 })),
      rate: leaf(number({ above: 0 })),
      preservePitch: BOOL,
      loop: BOOL,
      region: obj({ start: leaf(number({ min: 0 })), end: leaf(number({ min: 0 })) }),
      channelMode: leaf(oneOf(["stereo", "mono", "left", "right"])),
      filter: obj({ type: leaf(oneOf(["off", "lowpass", "highpass", "bandpass", "notch"])), frequency: leaf(number({ above: 0 })), q: leaf(number({ above: 0 })) }),
      compressor: BOOL,
      reverb: leaf(oneOf(["off", "room", "hall", "church"])),
      reverbMix: leaf(number({ min: 0, max: 1 })),
    }),
  })),
  data: tag("data", obj({
    src: FILE_URL,
    refresh: leaf(number({ min: 0 })),
    rows: arr(ANY),
    key: TEXT,
    color: alt({ string: TEXT, object: obj({ column: TEXT, ramp: alt({ string: leaf(oneOf(LIVE_DATA_RAMP_NAMES)), array: arr(COLOR, { minLength: 2 }) }), reverse: BOOL, min: NUM, max: NUM, categories: ANY }, { expect: [["column", "error"]] }) }),
    label: alt({ string: TEXT, object: obj({ column: TEXT, unit: STRING, name: BOOL }, { expect: [["column", "error"]] }) }),
    alert: alt({ string: TEXT, object: obj({ column: TEXT, above: NUM, below: NUM, equals: alt({ string: STRING, number: NUM }) }, { expect: [["column", "error"]] }) }),
    visible: alt({ string: TEXT, object: obj({ column: TEXT }, { expect: [["column", "error"]] }) }),
    strength: leaf(number({ min: 0, max: 1 })),
    transition: leaf(number({ min: 0 })),
    open: BOOL,
  })),
  sounds: tag("sounds", obj({
    autoplay: BOOL,
    volume: leaf(number({ min: 0, max: 1 })),
    sources: arr(obj({
      id: TEXT,
      type: leaf(oneOf(["ambient", "point", "spot"])),
      src: FILE_URL,
      label: TEXT,
      position: TRIPLE,
      lookAt: TRIPLE,
      angle: leaf(number({ above: 0, max: 360 })),
      distance: leaf(number({ above: 0 })),
      volume: leaf(number({ min: 0, max: 1 })),
      loop: BOOL,
      years: ANY,
      on: BOOL,
      acoustics: BOOL,
    }, { expect: [["src", "error"], ["label", "info"]] })),
    acoustics: obj({
      on: BOOL,
      position: TRIPLE,
      material: leaf(oneOf(["stone", "plaster", "brick", "wood", "glass", "fabric", "ground"])),
      floor: leaf(oneOf(["material", "pews", "people"])),
      amount: leaf(number({ min: 0, max: 2 })),
    }),
  })),
  location: tag("location", obj({
    latitude: leaf(number({ min: -90, max: 90 })),
    longitude: leaf(number({ min: -180, max: 180 })),
    north: leaf(number({ min: -360, max: 360, level: "warning" })),
    utcOffset: leaf(number({ min: -14, max: 14 })),
  }, { expect: [["latitude", "error"], ["longitude", "error"]] })),
  sun: tag("sun", obj({ enabled: BOOL, followTimeline: BOOL, animate: BOOL, date: leaf(sunDate), time: leaf(sunTime) })),
  weather: tag("weather", obj({
    type: leaf(oneOf(WEATHER_TYPES)),
    intensity: leaf(number({ min: 0, max: 1 })),
    wind: leaf(number({ min: 0, max: 1 })),
    windDirection: leaf(number({ min: -360, max: 360, level: "warning" })),
    mistHeight: leaf(number({ min: 0, max: 1 })),
    mistDensity: leaf(number({ min: 0, max: 1 })),
    mistSpread: leaf(number({ min: 0, max: 1 })),
    season: leaf(oneOf(WEATHER_SEASONS)),
    sky: BOOL,
    surfaces: BOOL,
  }, { expect: [["type", "error"]] })),
  surroundings: tag("surroundings", obj({
    generated: BOOL,
    kind: leaf(oneOf(SURROUNDINGS_KINDS)),
    period: leaf(oneOf(SURROUNDINGS_PERIODS)),
    year: leaf(number({ integer: true, level: "warning" })),
    season: leaf(oneOf(SURROUNDINGS_SEASONS)),
    seed: leaf(number({ min: 0, integer: true })),
    density: leaf(number({ min: 0, max: 1 })),
    style: leaf(oneOf(SURROUNDINGS_STYLES)),
    water: BOOL,
    terrain: leaf(oneOf(SURROUNDINGS_TERRAINS)),
    masonry: leaf(oneOf(SURROUNDINGS_MASONRY)),
    region: leaf(oneOf(SURROUNDINGS_REGIONS)),
    open: BOOL,
    pastTerrain: BOOL,
    life: BOOL,
    waterUrl: URL_,
    layoutUrl: URL_,
    mapOverlay: obj({ url: STRING, opacity: leaf(number({ min: 0, max: 1 })), attribution: STRING }),
    followTimeline: BOOL,
    growth: leaf(number({ min: 0, max: 1 })),
    latitude: leaf(number({ min: -85, max: 85 })),
    longitude: leaf(number({ min: -180, max: 180 })),
  }, { expect: [["kind", "error"]] })),
  sceneSuggest: tag("scene-suggest", obj({ open: BOOL, purpose: leaf(oneOf(["documentation", "presentation"])) })),
  materials: tag("materials", arr(obj({
    index: leaf(number({ min: 0, integer: true })),
    name: STRING,
    preset: alt({ string: leaf(oneOf(MATERIAL_PRESET_KEYS)), null: leaf(() => null) }),
    keepTexture: BOOL,
    params: obj({
      color: COLOR,
      emissive: COLOR,
      roughness: leaf(number({ min: 0, max: 1 })),
      metalness: leaf(number({ min: 0, max: 1 })),
      opacity: leaf(number({ min: 0, max: 1 })),
      transmission: leaf(number({ min: 0, max: 1 })),
      thickness: leaf(number({ min: 0 })),
      ior: leaf(number({ min: 0 })),
      clearcoat: leaf(number({ min: 0, max: 1 })),
      clearcoatRoughness: leaf(number({ min: 0, max: 1 })),
      sheen: leaf(number({ min: 0, max: 1 })),
      emissiveIntensity: leaf(number({ min: 0 })),
      doubleSided: BOOL,
    }),
  }))),
  // The measurements placed (editor/measurement.js), points in the model's
  // own coordinates; distance from 2 points, angle and area from 3.
  measurements: tag("measurements", arr(obj({
    mode: leaf(oneOf(["distance", "angle", "area"])),
    points: arr(TRIPLE, { minLength: 2 }),
  }, { expect: [["mode", "error"], ["points", "error"]] }))),
  thumbnails: tag("thumbnails", arr(alt({ string: FILE_URL, object: obj({ src: FILE_URL, label: LANG }, { expect: [["src", "error"]] }) }))),
  modelTransform: tag("transform", obj({
    position: VEC3,
    rotation: obj({ x: NUM, y: NUM, z: NUM, order: leaf(oneOf(ROTATION_ORDERS, "warning")) }),
    scale: VEC3,
    upAxis: leaf(oneOf(MODEL_UP_AXES)),
    wireframe: BOOL,
    shadingMode: leaf(oneOf(SHADING_MODES)),
    customShader: obj({ vertexShader: TEXT, fragmentShader: TEXT }),
  })),
  clipping: CLIPPING,
  // The metadata manifest: embedded, or its URL (manifest-metadata.js).
  metadata: tag("metadata", alt({ string: FILE_URL, object: () => METADATA_MANIFEST })),
});

// IIIF Presentation 3/4. Linking and descriptive properties every resource
// may have.
const DESCRIPTIVE = {
  label: LANG,
  summary: LANG,
  metadata: arr(obj({ label: LANG, value: LANG }, { expect: [["label", "error"], ["value", "error"]] })),
  requiredStatement: tag("rights", obj({ label: LANG, value: LANG }, { expect: [["label", "error"], ["value", "error"]] })),
  rights: tag("rights", leaf(rights)),
  provider: ANY,
  homepage: ANY,
  thumbnail: ANY,
  logo: ANY,
  seeAlso: ANY,
  service: ANY,
  services: ANY,
  partOf: ANY,
  rendering: ANY,
  start: ANY,
  navDate: DATE,
  navPlace: ANY,
  behavior: arr(TEXT),
  viewingDirection: leaf(oneOf(["left-to-right", "right-to-left", "top-to-bottom", "bottom-to-top"])),
  created: DATE,
  modified: DATE,
};

// A metadata manifest (type "AIM3DMetadata"), embedded in AIM3DViewer.metadata.
const METADATA_MANIFEST = obj({
  "@context": alt({ string: URL_, array: arr(alt({ string: URL_, object: ANY })) }),
  id: URL_,
  type: leaf(oneOf(["AIM3DMetadata"])),
  version: TEXT,
  synthetic: alt({ boolean: BOOL, object: obj({ note: LANG }) }),
  ...DESCRIPTIVE,
});

const QUANTITY = obj({ type: leaf(oneOf(["Quantity"], "warning")), quantityValue: NUM, unit: TEXT }, { expect: [["quantityValue", "error"]] });
const POINT = obj({ type: TEXT, x: NUM, y: NUM, z: NUM, id: URL_ });
const TRANSFORM = obj({ type: leaf(oneOf(TRANSFORM_TYPES)), x: NUM, y: NUM, z: NUM }, { expect: [["type", "error"]] });
const SELECTOR = obj({ type: TEXT, x: NUM, y: NUM, z: NUM, value: STRING }, { open: true });

// Bodies: a model, a light, a camera, a SpecificResource around one of them,
// a TextualBody of a comment, or a Choice / List of bodies.
const BODY = () => obj({
  id: FILE_URL,
  type: TEXT,
  format: leaf(mediaType),
  // An Image's size in pixels (a large one from its IIIF image service).
  width: leaf(number({ above: 0, level: "warning" })),
  height: leaf(number({ above: 0, level: "warning" })),
  language: alt({ string: TEXT, array: arr(TEXT) }),
  value: STRING,
  label: LANG,
  source: alt({ string: URL_, object: BODY }),
  selector: alt({ object: SELECTOR, array: arr(SELECTOR) }),
  transform: arr(TRANSFORM),
  items: arr(BODY),
  color: COLOR,
  intensity: alt({ number: leaf(number({ min: 0, level: "warning" })), object: QUANTITY }),
  angle: leaf(number({ above: 0, max: 90, level: "warning" })),
  fieldOfView: leaf(number({ above: 0, below: 180, level: "warning" })),
  // An OrthographicCamera's view height (IIIF Presentation 4).
  viewHeight: leaf(number({ above: 0, level: "warning" })),
  near: leaf(number({ min: 0, level: "warning" })),
  far: leaf(number({ above: 0, level: "warning" })),
  lookAt: alt({ string: URL_, object: POINT }),
  // Audio emitters (AmbientAudio, PointAudio, SpotAudio): how loud, and how
  // the file fits the scene's time (loop, trim, scale).
  volume: alt({ number: leaf(number({ min: 0, level: "warning" })), object: QUANTITY }),
  timeMode: leaf(oneOf(["trim", "scale", "loop"])),
  purpose: TEXT,
  ...DESCRIPTIVE,
});

const TARGET = obj({
  id: URL_,
  type: TEXT,
  source: alt({ string: URL_, object: obj({ id: URL_, type: TEXT }) }),
  selector: alt({ object: SELECTOR, array: arr(SELECTOR) }),
});

// annotation.AIM3DViewer: where an annotation sits on the model.
const ANNOTATION_AIM3D = obj({
  certainty: tag("certainty", obj({ value: NUM, code: TEXT, scope: leaf(oneOf(CERTAINTY_SCOPES)), targetId: STRING })),
  faceIndex: leaf(number({ min: 0, integer: true })),
  faceNumbers: arr(leaf(number({ min: 0, integer: true }))),
  groupId: STRING,
  key: alt({ string: STRING, number: NUM }),
  object: STRING,
  point: TRIPLE,
  targetId: STRING,
  view: obj({ position: TRIPLE, target: TRIPLE, fov: leaf(number({ above: 0, below: 180 })) }),
  // Its narration and the narration's captions (editor/narration.js).
  audio: tag("sounds", alt({ string: FILE_URL, object: obj({ src: FILE_URL, captions: FILE_URL }, { expect: [["src", "error"]] }) })),
});

const MOTIVATION = leaf((value) => anyString(value) || oneOf(MOTIVATIONS, "info")(value));

const annotation = (feature) => obj({
  id: URL_,
  type: leaf(oneOf(["Annotation"])),
  motivation: alt({ string: MOTIVATION, array: arr(MOTIVATION) }),
  body: alt({ string: URL_, object: BODY, array: arr(BODY) }),
  bodyValue: STRING,
  target: alt({ string: URL_, object: TARGET, array: arr(TARGET) }),
  scope: ANY,
  stylesheet: ANY,
  timeMode: ANY,
  AIM3DViewer: ANNOTATION_AIM3D,
  ...DESCRIPTIVE,
}, {
  feature,
  expect: [["id", "warning"], ["type", "warning"], ["target", "error"], ["motivation", "info"]],
});

// Painting annotations are the model, its lights and cameras; the others
// are the annotations of the "annotations" feature.
const PAINTING = annotation((value) => bodyFeature(asArray(value?.body)[0]));
const COMMENT = annotation("annotations");

const page = (item) => obj({
  id: URL_,
  type: leaf(oneOf(["AnnotationPage"])),
  items: arr(item),
  ...DESCRIPTIVE,
}, { expect: [["id", "warning"], ["type", "warning"]] });

const SCENE = obj({
  id: URL_,
  type: leaf(oneOf(["Scene", "Canvas"])),
  backgroundColor: tag("rendering", COLOR),
  spatialScale: QUANTITY,
  height: leaf(number({ above: 0 })),
  width: leaf(number({ above: 0 })),
  duration: leaf(number({ above: 0 })),
  items: arr(page(PAINTING)),
  annotations: arr(page(COMMENT)),
  placeholderContainer: ANY,
  accompanyingContainer: ANY,
  ...DESCRIPTIVE,
}, { expect: [["id", "warning"], ["type", "warning"], ["items", "warning"]] });

const MANIFEST = obj({
  "@context": alt({ string: URL_, array: arr(alt({ string: URL_, object: ANY })) }),
  id: URL_,
  type: leaf(oneOf(["Manifest"])),
  items: arr(SCENE),
  structures: ANY,
  annotations: arr(page(COMMENT)),
  AIM3DViewer: AIM3D_BLOCK,
  ...Object.fromEntries(Object.entries(DESCRIPTIVE).map(([key, spec]) => [key, spec.feature ? spec : tag("metadata", spec)])),
}, {
  feature: "manifest",
  expect: [["id", "warning"], ["type", "warning"], ["label", "warning"], ["items", "info"], ["summary", "info"], ["rights", "info"]],
});

// ---- the walk ----------------------------------------------------------------

function kindOf(value) {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  return typeof value;
}

function shown(value) {
  if (typeof value === "string") return value.length > MAX_TEXT ? `${value.slice(0, MAX_TEXT)}…` : value;
  if (Array.isArray(value)) return `[${value.length}]`;
  if (isObject(value)) return `{${Object.keys(value).length}}`;
  return value;
}

class Collector {
  constructor() {
    this.entries = new Map();
  }

  entry(path, value, feature, known = true) {
    let entry = this.entries.get(path);
    if (!entry) {
      entry = { path, value: shown(value), level: "ok", feature, known, issues: [] };
      this.entries.set(path, entry);
    }
    return entry;
  }

  issue(path, level, message, value, feature) {
    const entry = this.entry(path, value, feature);
    if (entry.issues.some((issue) => issue.message === message)) return;
    entry.issues.push({ level, message });
    if (LEVELS.indexOf(level) > LEVELS.indexOf(entry.level)) entry.level = level;
  }
}

function walk(value, spec, path, feature, out) {
  if (typeof spec === "function") spec = spec();
  if (spec.feature) feature = typeof spec.feature === "function" ? spec.feature(value) : spec.feature;

  switch (spec.kind) {
    case "any":
      out.entry(path, value, feature);
      return;
    case "leaf": {
      out.entry(path, value, feature);
      const problem = spec.check(value);
      if (problem) out.issue(path, problem[0], problem[1], value, feature);
      return;
    }
    case "alt": {
      const next = spec.byType[kindOf(value)];
      if (!next) {
        const expected = spec.name || Object.keys(spec.byType).join(" or ");
        out.issue(path, "error", `must be ${expected}`, value, feature);
        return;
      }
      walk(value, next, path, feature, out);
      return;
    }
    case "array": {
      if (!Array.isArray(value)) {
        out.issue(path, "error", "must be an array", value, feature);
        return;
      }
      if (value.length === 0) out.entry(path, value, feature);
      if (spec.minLength !== undefined && value.length < spec.minLength) {
        out.issue(path, "error", `must contain at least ${spec.minLength} item${spec.minLength === 1 ? "" : "s"}`, value, feature);
      }
      if (spec.exactLength !== undefined && value.length !== spec.exactLength) {
        out.issue(path, "error", `must contain exactly ${spec.exactLength} items`, value, feature);
      }
      value.forEach((item, index) => walk(item, spec.items, `${path}[${index}]`, feature, out));
      return;
    }
    case "map": {
      if (!isObject(value)) {
        out.issue(path, "error", "must be an object", value, feature);
        return;
      }
      if (Object.keys(value).length === 0) out.issue(path, "warning", "is empty", value, feature);
      Object.entries(value).forEach(([key, item]) => {
        const problem = spec.key?.(key);
        if (problem) out.issue(`${path}.${key}`, problem[0], problem[1], item, feature);
        walk(item, spec.value, `${path}.${key}`, feature, out);
      });
      return;
    }
    case "object": {
      if (!isObject(value)) {
        out.issue(path, "error", "must be an object", value, feature);
        return;
      }
      if (Object.keys(value).length === 0) out.entry(path, value, feature);
      (spec.expect || []).forEach(([key, level]) => {
        if (value[key] === undefined) {
          out.issue(`${path}.${key}`, level, level === "info" ? "is not set (recommended)" : "is missing", undefined, feature);
        }
      });
      Object.entries(value).forEach(([key, item]) => {
        const childPath = `${path}.${key}`;
        const child = spec.props[key];
        if (child) {
          walk(item, child, childPath, feature, out);
        } else if (spec.open) {
          out.entry(childPath, item, feature);
        } else {
          out.entry(childPath, item, feature, false);
          out.issue(childPath, "info", "is not a known attribute - the viewer ignores it", item, feature);
        }
      });
      return;
    }
    default:
      throw new Error(`Unknown spec kind: ${spec.kind}`);
  }
}

// ---- checks across attributes --------------------------------------------------

function crossChecks(manifest, out) {
  const aim = block(manifest);

  // IIIF resources need their own ids; the viewer looks scenes up by id.
  const ids = new Map();
  const remember = (resource, path) => {
    if (!isObject(resource) || typeof resource.id !== "string") return;
    if (ids.has(resource.id)) {
      out.issue(`${path}.id`, "warning", `is the same id as ${ids.get(resource.id)}`, resource.id);
    } else {
      ids.set(resource.id, path);
    }
  };
  const sceneIds = new Set();
  remember(manifest, "$");
  asArray(manifest.items).forEach((scene, sceneIndex) => {
    const scenePath = `$.items[${sceneIndex}]`;
    remember(scene, scenePath);
    if (typeof scene?.id === "string") sceneIds.add(scene.id);
    ["items", "annotations"].forEach((pages) => {
      asArray(scene?.[pages]).forEach((annotationPage, pageIndex) => {
        const pagePath = `${scenePath}.${pages}[${pageIndex}]`;
        remember(annotationPage, pagePath);
        asArray(annotationPage?.items).forEach((item, index) => remember(item, `${pagePath}.items[${index}]`));
      });
    });
  });

  // Annotation targets must be one of the manifest's scenes.
  if (sceneIds.size) {
    asArray(manifest.items).forEach((scene, sceneIndex) => {
      ["items", "annotations"].forEach((pages) => {
        asArray(scene?.[pages]).forEach((annotationPage, pageIndex) => {
          asArray(annotationPage?.items).forEach((item, index) => {
            asArray(item?.target).forEach((target, targetIndex) => {
              const source = typeof target === "string" ? target : typeof target?.source === "string" ? target.source : target?.source?.id ?? target?.id;
              if (typeof source !== "string") return;
              const scene = source.split("#")[0];
              if (sceneIds.has(scene)) return;
              const targets = Array.isArray(item.target) ? `.target[${targetIndex}]` : ".target";
              out.issue(
                `$.items[${sceneIndex}].${pages}[${pageIndex}].items[${index}]${targets}`,
                "warning",
                `points at "${shown(scene)}", which is not a scene of this manifest`,
                target,
              );
            });
          });
        });
      });
    });
  }

  // The comparison view shows variants by id.
  const variantIds = new Set(asArray(aim.variants?.items).map((item) => item?.id).filter((id) => typeof id === "string"));
  ["left", "right"].forEach((side) => {
    const variant = aim.compare?.[side]?.variant;
    if (typeof variant === "string" && !variantIds.has(variant)) {
      out.issue(`$.AIM3DViewer.compare.${side}.variant`, "warning", "is not the id of one of AIM3DViewer.variants.items", variant, "compare");
    }
  });

  // Vectors that make the view or the model degenerate.
  const zero = (vector) => {
    const values = Array.isArray(vector) ? vector.slice(0, 3) : isObject(vector) ? [vector.x, vector.y, vector.z] : null;
    return values && values.every(isFiniteNumber) && values.every((v) => v === 0);
  };
  if (zero(aim.camera?.up)) out.issue("$.AIM3DViewer.camera.up", "warning", "is a zero vector - the camera has no up direction", aim.camera.up, "camera");
  const scale = aim.modelTransform?.scale;
  const scales = Array.isArray(scale) ? scale : isObject(scale) ? [scale.x, scale.y, scale.z] : [];
  if (scales.some((v) => v === 0)) {
    out.issue("$.AIM3DViewer.modelTransform.scale", "warning", "has a zero component - the model becomes flat or invisible", scale, "transform");
  }
  const { startYear, endYear } = aim.timeline || {};
  asArray(aim.timeline?.stages).forEach((stage, index) => {
    if (!isFiniteNumber(stage?.year)) return;
    if ((isFiniteNumber(startYear) && stage.year < startYear) || (isFiniteNumber(endYear) && stage.year > endYear)) {
      out.issue(`$.AIM3DViewer.timeline.stages[${index}].year`, "warning", "lies outside startYear..endYear", stage.year, "timeline");
    }
  });
}

// ---- the result ----------------------------------------------------------------

// The feature an attribute path belongs to, for validator errors at paths
// the walk did not reach (e.g. a missing value).
const LAST_SEGMENT = /(\.[^.[\]]+|\[\d+\])$/;

function featureOfPath(path, out) {
  let prefix = path;
  while (true) {
    const entry = out.entries.get(prefix);
    if (entry) return entry.feature;
    if (!LAST_SEGMENT.test(prefix)) return "manifest";
    prefix = prefix.replace(LAST_SEGMENT, "");
  }
}

export function inspectAIM3DManifest(manifest) {
  const out = new Collector();
  if (!isObject(manifest)) {
    out.issue("$", "error", "must be an object", manifest, "manifest");
  } else {
    // As the viewer reads it: older exports keep numbers as strings.
    const normalized = normalizeAIM3DManifest(structuredClone(manifest));
    walk(normalized, MANIFEST, "$", "manifest", out);
    crossChecks(normalized, out);
    // The validator decides what the viewer rejects; an attribute the walk
    // already marked as an error keeps that message.
    validateAIM3DManifest(normalized).errors.forEach(({ path, message }) => {
      if (out.entries.get(path)?.level === "error") return;
      out.issue(path, "error", message, undefined, featureOfPath(path, out));
    });
  }

  const attributes = [...out.entries.values()];
  const count = (level) => attributes.reduce((sum, entry) => sum + entry.issues.filter((issue) => issue.level === level).length, 0);
  const summary = {
    errors: count("error"),
    warnings: count("warning"),
    infos: count("info"),
    attributes: attributes.length,
    unknown: attributes.filter((entry) => !entry.known).length,
  };

  const features = MANIFEST_FEATURES.map((feature) => {
    const own = attributes.filter((entry) => entry.feature === feature.id);
    const issues = own.flatMap((entry) => entry.issues);
    const errors = issues.filter((issue) => issue.level === "error").length;
    const warnings = issues.filter((issue) => issue.level === "warning").length;
    const featureCount = isObject(manifest) ? feature.count(manifest) : 0;
    return {
      id: feature.id,
      icon: feature.id,
      label: feature.label,
      present: featureCount > 0,
      count: featureCount,
      status: errors ? "error" : warnings ? "warning" : "ok",
      errors,
      warnings,
    };
  });

  return {
    schema: INSPECTION_SCHEMA,
    status: summary.errors ? "error" : summary.warnings ? "warning" : "ok",
    summary,
    features,
    attributes,
    // Made for a newer viewer: the up arrow in the lists (ui/manifest-update.js).
    version: manifestVersionStatus(manifest),
  };
}

// The model files a manifest paints (body ids), resolved against its URL.
export function manifestModelUrls(manifest, base = undefined) {
  if (!isObject(manifest)) return [];
  return paintedBodies(manifest)
    .filter((body) => bodyFeature(body) === "model" && typeof body.id === "string")
    .map((body) => {
      try {
        return base ? new URL(body.id, base).href : body.id;
      } catch {
        return body.id;
      }
    });
}

// What the manifest lists show: the features that are set, in icon order,
// with their status (the structure itself only when something is wrong).
export function manifestFeatureIcons(inspection) {
  return inspection.features
    .filter((feature) => feature.present && (feature.id !== "manifest" || feature.status !== "ok"))
    .map(({ id, icon, label, count, status }) => ({ id, icon, label, count, status }));
}
