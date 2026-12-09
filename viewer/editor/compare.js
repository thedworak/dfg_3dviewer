import { core } from "../core.js";
import { t } from "../i18n-utils.js";
import THREE from "../init.js";
import { getViewerSideStack } from "../ui/side-stack.js";
import { SHADING_MODES, shadingModeLabel } from "./shading.js";
import { syncNoticeAboveToolbar } from "../editor-toolbar.js";
import { loadEnvironmentTexture } from "../loaders.js";
import { DIM_FACTOR, RAKING_INTENSITY, placeRakingLight } from "./raking-light.js";

// Reconstruction variants and the comparison view.
//
// Variants are alternative hypotheses of the same object - two roofs, three
// versions of a lost tower - each a set of model nodes. One variant is shown
// at a time, picked in the variants panel; nodes of no variant are always
// shown. Variants come from the model (glTF scene extras `variants`, or nodes
// whose extras carry a `variant` id) and/or the manifest (AIM3DViewer.variants),
// which may relabel them, describe them, cite their sources and give each a
// Level of Certainty value (manifesto/certainty-scale.js).
//
// The comparison view draws the scene twice per frame, each time with one
// side shown: a variant, or a stage of the 4D timeline (timeline.js) by its
// year. "swipe": both sides in the same view, split by a divider that is
// dragged across the canvas; "split": side by side, each in its own half,
// the camera shared. Settings: AIM3DViewer.compare in a manifest; URL
// overrides ?compare=swipe|split, ?compareLeft=<variant id|year>,
// ?compareRight=..., ?variant=<id>.
//
// Two kinds of comparison: "content" (the variants and the timeline's
// stages, above) and "look" - the same model shaded (editor/shading.js) and
// lit two ways: { kind: "look" } in the manifest, ?compareKind=look, the
// sides { shading: "clay", lighting: "raking" }, or "clay,raking" in a URL.
// Lighting: as set, without the environment map, one of its presets, or
// the raking light (editor/raking-light.js); each side's set on the scene
// for that side only - an environment by swapping scene.environment, the
// raking light by a light of the comparison's own, dark on the other side,
// so the count of lights (and so the shaders) stays the same.

export const COMPARE_MODES = ["swipe", "split"];
export const COMPARE_KINDS = ["content", "look"];
export const COMPARE_LIGHTINGS = ["current", "noEnvironment", "neutral", "sunny", "studio", "goldenHour", "raking"];
const ENVIRONMENT_PRESETS = ["neutral", "sunny", "studio", "goldenHour"];

function lightingLabel(lighting) {
  const environment = {
    neutral: () => t("gui.environmentMapNeutral", "Neutral"),
    sunny: () => t("gui.environmentMapSunny", "Sunny"),
    studio: () => t("gui.environmentMapStudio", "Studio"),
    goldenHour: () => t("gui.environmentMapGoldenHour", "Golden hour"),
  }[lighting];
  if (environment) return t("compare.lightingEnvironment", { name: environment() }, "Environment: {name}");
  if (lighting === "noEnvironment") return t("compare.lightingNoEnvironment", "No environment map");
  if (lighting === "raking") return t("gui.rakingLight", "Raking light");
  return t("compare.lightingCurrent", "Lighting as set");
}

// A look side's name: the shading, and the lighting unless as set.
function lookLabel(side) {
  const shading = shadingModeLabel(side?.shading ?? "original");
  return side?.lighting && side.lighting !== "current" ? `${shading} · ${lightingLabel(side.lighting)}` : shading;
}
const DEFAULT_POSITION = 0.5;
// The divider stays this far (share of the canvas) from the edges.
const EDGE = 0.02;
// Arrow keys move the divider by this share of the canvas.
const KEY_STEP = 0.02;

function isPlainObject(value) {
  return value != null && typeof value === "object" && !Array.isArray(value);
}

function toArray(value) {
  if (value == null || value === "") return [];
  return (Array.isArray(value) ? value : [value]).map(String).filter(Boolean);
}

// IIIF language map ({ "pl": ["..."] }) or a plain string, in the viewer's language.
function readText(value) {
  if (value == null) return "";
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map(readText).filter(Boolean).join("\n");
  if (isPlainObject(value)) {
    const lang = core.currentLanguage || "en";
    return readText(value[lang] ?? value.en ?? value.none ?? Object.values(value)[0]);
  }
  return String(value);
}

function findObject(roots, name) {
  const sanitized = THREE.PropertyBinding.sanitizeNodeName(name);
  for (const root of roots) {
    const object = root.getObjectByName(name) || root.getObjectByName(sanitized);
    if (object) return object;
  }
  return null;
}

// How far up from the canvas's bottom the toolbar reaches there (px; 0 when
// it is not along the bottom): the comparison's bar stands above it. With
// the menus, the navigation bar floats outside the dock's own box.
function toolbarClearance(canvasRect) {
  const toolbar = core.editorToolbar;
  if (!toolbar || toolbar.classList.contains("editorToolbar-hidden")) return 0;
  const dock = toolbar.querySelector(":scope > .viewer-menus_dock");
  let top = Infinity;
  (dock ? [dock, ...dock.children] : [toolbar]).forEach((element) => {
    const rect = element.getBoundingClientRect();
    if (!rect.width || !rect.height || rect.height > rect.width) return;
    if (rect.top - canvasRect.top < canvasRect.height / 2) return;
    top = Math.min(top, rect.top);
  });
  return Number.isFinite(top) ? Math.max(0, Math.round(canvasRect.bottom - top)) : 0;
}

function clampPosition(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return DEFAULT_POSITION;
  return Math.min(Math.max(number, EDGE), 1 - EDGE);
}

// The variants written into the model: glTF scene extras `variants` (an
// array, or { label, description, active, items }), else nodes whose extras
// carry a `variant` id (with `variantLabel`, `variantDescription`).
function readModelVariants(roots) {
  let found = null;
  roots.forEach((root) => root.traverse((object) => {
    const value = object.userData?.variants;
    if (!found && (Array.isArray(value) || isPlainObject(value))) found = value;
  }));
  if (found) return Array.isArray(found) ? { items: found } : found;

  const byId = new Map();
  roots.forEach((root) => root.traverse((object) => {
    const id = object.userData?.variant;
    if (object === root || !object.name || id == null || id === "") return;
    const key = String(id);
    if (!byId.has(key)) byId.set(key, { id: key, nodes: [] });
    const variant = byId.get(key);
    variant.nodes.push(object.name);
    if (object.userData.variantLabel != null && variant.label == null) variant.label = object.userData.variantLabel;
    if (object.userData.variantDescription != null && variant.description == null) variant.description = object.userData.variantDescription;
  }));
  return byId.size >= 2 ? { items: [...byId.values()] } : null;
}

// Model and manifest merged. Manifest variants replace the model's list; a
// manifest variant without nodes takes those of the model's variant with the
// same id.
function buildVariants(roots, manifestConfig) {
  const config = isPlainObject(manifestConfig) ? manifestConfig : {};
  if (config.enabled === false) return null;
  const model = readModelVariants(roots) || {};
  const modelItems = Array.isArray(model.items) ? model.items : [];
  const modelById = new Map(modelItems.filter((item) => item?.id != null).map((item) => [String(item.id), item]));
  const rawItems = Array.isArray(config.items) && config.items.length ? config.items : modelItems;

  const items = rawItems
    .map((raw, index) => {
      if (!isPlainObject(raw)) return null;
      const id = String(raw.id ?? `variant-${index + 1}`);
      const inherited = modelById.get(id) || {};
      const nodes = toArray(raw.nodes ?? raw.node ?? inherited.nodes ?? inherited.node);
      const objects = nodes.map((name) => findObject(roots, name)).filter(Boolean);
      const certainty = Number(raw.certainty ?? inherited.certainty);
      const group = raw.group ?? inherited.group;
      return {
        id,
        label: raw.label ?? inherited.label ?? id,
        description: raw.description ?? inherited.description ?? "",
        source: raw.source ?? inherited.source ?? null,
        certainty: Number.isFinite(certainty) ? certainty : null,
        group: group != null && group !== "" ? String(group) : "",
        nodes,
        objects,
      };
    })
    .filter(Boolean);
  if (items.length < 2) return null;

  // Groups: variants of different things (the roof, the tower), one shown
  // in each. Those declared first (`groups`: id, label, description),
  // then the others as their items come; items without one are a group of
  // their own ("").
  const declared = (Array.isArray(config.groups) ? config.groups : Array.isArray(model.groups) ? model.groups : [])
    .filter((group) => isPlainObject(group) && group.id != null && group.id !== "");
  const groups = [];
  const groupOf = (id) => {
    let group = groups.find((entry) => entry.id === id);
    if (!group) {
      const raw = declared.find((entry) => String(entry.id) === id) || {};
      group = { id, label: raw.label ?? null, description: raw.description ?? null, items: [] };
      groups.push(group);
    }
    return group;
  };
  declared.forEach((group) => {
    if (items.some((item) => item.group === String(group.id))) groupOf(String(group.id));
  });
  items.forEach((item) => groupOf(item.group).items.push(item.id));

  // `active`: an id, or one per group (the first the one described).
  const wanted = toArray(config.active ?? model.active).map(String);
  const activeByGroup = {};
  groups.forEach((group) => {
    activeByGroup[group.id] = wanted.find((id) => group.items.includes(id)) ?? group.items[0];
  });
  const active = wanted.find((id) => items.some((item) => item.id === id)) ?? items[0].id;
  return {
    items,
    groups,
    activeByGroup,
    active,
    label: config.label ?? model.label ?? null,
    description: config.description ?? model.description ?? null,
    showPanel: typeof config.showPanel === "boolean" ? config.showPanel : true,
    fromManifest: Boolean(Array.isArray(config.items) && config.items.length),
  };
}

// A side as written in manifests and URLs: { variant: id } | { year: n } |
// { shading: mode, lighting: id }, or a bare id / year / "mode,lighting".
function normalizeSide(raw) {
  if (isPlainObject(raw)) {
    const shading = raw.shading != null && raw.shading !== "" ? String(raw.shading) : null;
    const lighting = raw.lighting != null && raw.lighting !== "" ? String(raw.lighting) : null;
    if (shading || lighting) return { ...(shading ? { shading } : {}), ...(lighting ? { lighting } : {}) };
    if (raw.variant != null && raw.variant !== "") return { variant: String(raw.variant) };
    if (Number.isFinite(Number(raw.year)) && raw.year !== "" && raw.year !== null) return { year: Number(raw.year) };
    return null;
  }
  if (raw == null || raw === "") return null;
  return { key: String(raw) };
}

function sideKey(side) {
  if (!side) return "";
  if (side.shading != null || side.lighting != null) return `look:${side.shading ?? ""}|${side.lighting || "current"}`;
  if (side.variant != null) return `variant:${side.variant}`;
  if (side.year != null) return `year:${side.year}`;
  return "";
}

export function attachCompare(Viewer) {
  Object.assign(Viewer, {
    variantsState: null,
    // AIM3DViewer.variants / AIM3DViewer.compare of the manifest shown.
    variantsManifestConfig: null,
    compareManifestConfig: null,
    variantsRoots: null,
    compareState: null,

    // From setupModelAnimations, after the timeline.
    setupVariants(object) {
      const roots = (Array.isArray(object) ? object.flat() : [object]).filter((root) => root?.isObject3D);
      const previousActive = Viewer.variantsState?.active;
      const previousGroups = Viewer.variantsState?.activeByGroup;
      const wasComparing = Viewer.compareState?.active === true;
      const previousCompare = wasComparing ? Viewer.getCompareForExport() : null;
      Viewer.disposeVariants({ keepConfig: true });
      Viewer.variantsRoots = roots;
      // Variants added from a file (editor/variant-add.js) go on with a new root.
      Viewer.reattachAddedVariants?.(roots);
      if (roots.length) {
        const variants = buildVariants(roots, Viewer.variantsManifestConfig);
        if (variants) {
          Viewer.variantsState = { ...variants, ui: null };
          const urlVariant = new URLSearchParams(window.location.search).get("variant");
          const keep = [previousActive, urlVariant].find((id) => id && variants.items.some((item) => item.id === id));
          // The variants shown before (a finer level, the full model
          // after its preview), then the one the URL asks for.
          if (previousGroups) {
            Object.values(previousGroups).forEach((id) => {
              if (variants.items.some((item) => item.id === id)) Viewer.setActiveVariantState(id);
            });
          }
          if (keep) Viewer.setActiveVariantState(keep);
          Viewer.applyVariantVisibility();
          if (Viewer.variantsState.showPanel && Viewer.urlOptions?.hideUi !== true) Viewer.createVariantsPanel();
        }
      }
      // The comparison asked for by the manifest or the URL, or the one
      // open before the model was swapped (a progressive preview).
      const requested = previousCompare || Viewer.getRequestedCompare();
      if (requested) Viewer.openCompare(requested);
      return Viewer.variantsState;
    },

    hasVariants() {
      return Boolean(Viewer.variantsState);
    },

    getActiveVariant() {
      const state = Viewer.variantsState;
      return state?.items.find((item) => item.id === state.active) || null;
    },

    // The variant shown in its group, and the one described.
    setActiveVariantState(id) {
      const state = Viewer.variantsState;
      const item = state?.items.find((entry) => entry.id === String(id));
      if (!item) return false;
      state.active = item.id;
      state.activeByGroup[item.group] = item.id;
      return true;
    },

    // The variants shown, one per group.
    getShownVariants() {
      const state = Viewer.variantsState;
      if (!state) return [];
      return state.groups.map((group) => state.items.find((item) => item.id === state.activeByGroup[group.id])).filter(Boolean);
    },

    getVariantGroupLabel(groupId) {
      const group = Viewer.variantsState?.groups.find((entry) => entry.id === groupId);
      return readText(group?.label) || groupId || "";
    },

    setActiveVariant(id) {
      if (!Viewer.setActiveVariantState(id)) return false;
      const state = Viewer.variantsState;
      // The placing gizmo stays with the variant it moves.
      if (Viewer.variantPlacing && Viewer.variantPlacing !== state.active) Viewer.stopPlacingVariant?.();
      Viewer.applyVariantVisibility();
      Viewer.syncVariantsPanel();
      return true;
    },

    // The nodes of the variant shown and of those compared: a .one4d reads
    // their parts then (one/one-viewer.js createOneLod).
    getVariantNodesInUse() {
      const state = Viewer.variantsState;
      if (!state) return null;
      const ids = new Set(Object.values(state.activeByGroup));
      const compare = Viewer.compareState;
      if (compare?.active && compare.kind !== "look") {
        [compare.left, compare.right].forEach((side) => side?.variant != null && ids.add(side.variant));
      }
      return new Set(state.items.filter((item) => ids.has(item.id)).flatMap((item) => item.nodes));
    },

    // Among the variants' objects only those of the variant shown in each
    // group; `id` (a side of the comparison) instead of its group's.
    applyVariantVisibility(id = null) {
      const state = Viewer.variantsState;
      if (!state) return;
      const actives = { ...state.activeByGroup };
      const override = id != null ? state.items.find((item) => item.id === String(id)) : null;
      if (override) actives[override.group] = override.id;
      const shown = new Set(state.items.filter((item) => actives[item.group] === item.id).flatMap((item) => item.objects));
      state.items.forEach((item) => item.objects.forEach((object) => {
        object.visible = shown.has(object);
      }));
    },

    // ---- comparison sides -----------------------------------------------------

    // Everything a side can show: the variants, then the timeline's stages;
    // or, comparing the look, the shading modes.
    getCompareOptions(kind = Viewer.compareState?.kind || "content") {
      const options = [];
      if (kind === "look") {
        if (!Viewer.getShadingRootObjects?.().length) return options;
        (Viewer.getCompareShadingModes?.() || []).forEach((mode) => {
          options.push({ side: { shading: mode }, label: shadingModeLabel(mode), shading: mode });
        });
        return options;
      }
      const grouped = (Viewer.variantsState?.groups.length || 0) > 1;
      Viewer.variantsState?.items.forEach((item) => {
        const label = readText(item.label) || item.id;
        const group = grouped ? Viewer.getVariantGroupLabel(item.group) : "";
        options.push({ side: { variant: item.id }, label: group ? `${group}: ${label}` : label, item });
      });
      const timeline = Viewer.timelineState;
      timeline?.visualStages.forEach((stage) => {
        const year = Math.round(stage.year * 100) / 100;
        const label = readText(stage.label);
        options.push({
          side: { year: stage.year },
          label: label ? `${year} – ${label}` : String(year),
          stage,
        });
      });
      return options;
    },

    // A side as an option of getCompareOptions(); null when nothing matches.
    resolveCompareSide(raw, kind = Viewer.compareState?.kind || "content") {
      const side = normalizeSide(raw);
      if (!side) return null;
      const options = Viewer.getCompareOptions(kind);
      if (kind === "look") {
        const [keyShading, keyLighting] = side.key != null ? side.key.split(",").map((part) => part.trim()) : [];
        const shown = SHADING_MODES.includes(Viewer.shadingMode) ? Viewer.shadingMode : "original";
        const mode = side.shading ?? (keyShading || shown);
        const lighting = side.lighting ?? (keyLighting || "current");
        const option = options.find((entry) => entry.shading === mode);
        if (!option || !COMPARE_LIGHTINGS.includes(lighting)) return null;
        const resolved = { shading: mode, ...(lighting !== "current" ? { lighting } : {}) };
        return { side: resolved, label: lookLabel(resolved), shading: mode };
      }
      if (side.shading != null || side.lighting != null) return null;
      if (side.key != null) {
        const byVariant = options.find((option) => option.side.variant === side.key);
        if (byVariant) return byVariant;
        const year = Number(side.key);
        if (!Number.isFinite(year)) return null;
        side.year = year;
      }
      if (side.variant != null) return options.find((option) => option.side.variant === side.variant) || null;
      // A year between stages shows the last stage reached.
      const stages = options.filter((option) => option.stage);
      if (!stages.length) return null;
      let match = null;
      stages.forEach((option) => {
        if (option.side.year <= side.year + 1e-4) match = option;
      });
      return match || stages[0];
    },

    // Two different sides to start from: the manifest's, else the first and
    // the last option (two variants, or the first and last stage).
    // Comparing the look: the shading shown against the original materials
    // (or clay, when the original ones are shown).
    getDefaultCompareSides(kind = Viewer.compareState?.kind || "content") {
      const options = Viewer.getCompareOptions(kind);
      if (options.length < 2) return null;
      if (kind === "look") {
        const shown = SHADING_MODES.includes(Viewer.shadingMode) ? Viewer.shadingMode : "original";
        const left = options.find((option) => option.shading === shown) || options[0];
        const right = options.find((option) => option.shading === (shown === "original" ? "clay" : "original"))
          || options.find((option) => option !== left);
        return [left, right];
      }
      const variants = options.filter((option) => option.item);
      if (variants.length >= 2) {
        const active = Viewer.variantsState?.active;
        const left = variants.find((option) => option.item.id === active) || variants[0];
        // Another hypothesis of the same thing, if there is one.
        const right = variants.find((option) => option !== left && option.item.group === left.item.group)
          || variants.find((option) => option !== left);
        return [left, right];
      }
      return [options[0], options[options.length - 1]];
    },

    // The comparison the manifest or URL asks for, or null.
    getRequestedCompare() {
      const params = new URLSearchParams(window.location.search);
      const config = isPlainObject(Viewer.compareManifestConfig) ? Viewer.compareManifestConfig : null;
      const mode = params.get("compare") ?? (config && config.enabled !== false ? (config.mode || "swipe") : null);
      if (!mode || mode === "0" || mode === "false" || mode === "off") return null;
      const kind = params.get("compareKind") ?? config?.kind;
      return {
        kind: COMPARE_KINDS.includes(kind) ? kind : "content",
        mode: COMPARE_MODES.includes(mode) ? mode : "swipe",
        left: params.get("compareLeft") ?? config?.left ?? null,
        right: params.get("compareRight") ?? config?.right ?? null,
        position: config?.position,
      };
    },

    canCompare(kind = "content") {
      return Viewer.getCompareOptions(kind).length >= 2;
    },

    // ---- comparison view ------------------------------------------------------

    openCompare({ kind = "content", mode = "swipe", left = null, right = null, position = DEFAULT_POSITION } = {}) {
      if (!COMPARE_KINDS.includes(kind)) kind = "content";
      if (!Viewer.canCompare(kind)) return false;
      const defaults = Viewer.getDefaultCompareSides(kind);
      let leftOption = Viewer.resolveCompareSide(left, kind) || defaults[0];
      let rightOption = Viewer.resolveCompareSide(right, kind) || defaults[1];
      if (sideKey(leftOption.side) === sideKey(rightOption.side)) {
        const options = Viewer.getCompareOptions(kind);
        rightOption = options.find((option) => sideKey(option.side) !== sideKey(leftOption.side)) || defaults[1];
      }
      const previousKind = Viewer.compareState?.active ? Viewer.compareState.kind : null;
      if (!Viewer.compareState) Viewer.compareState = { active: false, ui: null };
      Object.assign(Viewer.compareState, {
        active: true,
        kind,
        mode: COMPARE_MODES.includes(mode) ? mode : "swipe",
        position: clampPosition(position),
        left: leftOption.side,
        right: rightOption.side,
      });
      // From the other kind: the panels' state back, the new kind's options.
      if (previousKind && previousKind !== kind) {
        if (previousKind === "content") {
          Viewer.applyVariantVisibility();
          Viewer.renderTimelineStages?.(0, { force: true });
        } else {
          Viewer.clearCompareShadingMaterials?.();
          Viewer.disposeCompareLighting();
        }
        Viewer.updateCompareLabels();
      }
      Viewer.prepareCompareLighting();
      Viewer.createCompareOverlay();
      Viewer.syncCompareOverlay(true);
      Viewer.syncVariantsPanel();
      Viewer.updateEditorToolbarState?.();
      return true;
    },

    closeCompare() {
      const state = Viewer.compareState;
      if (!state) return;
      state.active = false;
      state.ui?.root.remove();
      state.ui = null;
      syncNoticeAboveToolbar();
      Viewer.compareState = null;
      // Back to what the panels show.
      if (state.kind === "look") {
        Viewer.clearCompareShadingMaterials?.();
        Viewer.disposeCompareLighting();
      } else {
        Viewer.applyVariantVisibility();
        Viewer.renderTimelineStages?.(0, { force: true });
      }
      Viewer.syncVariantsPanel();
      Viewer.updateEditorToolbarState?.();
    },

    // The comparison of options.kind: closed when open, else opened (in
    // place of one of the other kind).
    toggleCompare(options = {}) {
      if (Viewer.isComparing(options.kind || "content")) {
        Viewer.closeCompare();
        return false;
      }
      return Viewer.openCompare(options);
    },

    // Comparing at all, or comparing that kind.
    isComparing(kind = null) {
      const state = Viewer.compareState;
      return state?.active === true && (!kind || state.kind === kind);
    },

    setCompareMode(mode) {
      const state = Viewer.compareState;
      if (!state || !COMPARE_MODES.includes(mode)) return;
      state.mode = mode;
      Viewer.syncCompareOverlay(true);
    },

    setCompareSide(which, raw) {
      const state = Viewer.compareState;
      const option = Viewer.resolveCompareSide(raw);
      if (!state || !option || (which !== "left" && which !== "right")) return false;
      state[which] = option.side;
      Viewer.prepareCompareLighting();
      Viewer.syncCompareOverlay(true);
      return true;
    },

    setComparePosition(position) {
      const state = Viewer.compareState;
      if (!state) return;
      state.position = clampPosition(position);
      Viewer.syncCompareOverlay();
    },

    // What one side shows, set on the scene before it is drawn. Returns what
    // undoes it after that side is drawn, if anything has to be.
    applyCompareSide(side) {
      if (side?.shading != null || side?.lighting != null) {
        const undoShading = side.shading != null ? Viewer.showShadingForCompare?.(side.shading) : null;
        const undoLighting = Viewer.showLightingForCompare(side.lighting);
        if (!undoShading && !undoLighting) return null;
        return () => {
          undoLighting?.();
          undoShading?.();
        };
      }
      if (side?.variant != null) {
        Viewer.applyVariantVisibility(side.variant);
      } else {
        Viewer.applyVariantVisibility();
      }
      if (side?.year != null) Viewer.showTimelineStagesAt?.(side.year);
      else Viewer.renderTimelineStages?.(0, { force: true });
      return null;
    },

    // ---- the look's lighting ---------------------------------------------------

    // What the sides' lighting needs, ready before they are drawn: the
    // environment maps (loaded once; until then that side is lit as set)
    // and the comparison's raking light, there only while a side uses it.
    prepareCompareLighting() {
      const state = Viewer.compareState;
      if (!state || state.kind !== "look" || !core.scene) return;
      const used = new Set([state.left?.lighting, state.right?.lighting]);
      const lighting = Viewer.compareLighting || (Viewer.compareLighting = { textures: {}, raking: null });
      ENVIRONMENT_PRESETS.filter((preset) => used.has(preset) && !(preset in lighting.textures)).forEach((preset) => {
        lighting.textures[preset] = null;
        loadEnvironmentTexture(preset).then((texture) => {
          if (Viewer.compareLighting === lighting) lighting.textures[preset] = texture;
        }).catch((error) => console.warn("Comparison: environment map not loaded", preset, error));
      });
      if (used.has("raking") && !lighting.raking) {
        const light = new THREE.DirectionalLight(0xffffff, 0);
        light.name = "compare-raking-light";
        const target = new THREE.Object3D();
        light.target = target;
        core.scene.add(light, target);
        lighting.raking = { light, target, center: Viewer.getRakingLightCenter?.() || new THREE.Vector3() };
      } else if (!used.has("raking") && lighting.raking) {
        Viewer.removeCompareRakingLight();
      }
    },

    removeCompareRakingLight() {
      const raking = Viewer.compareLighting?.raking;
      if (!raking) return;
      raking.light.removeFromParent();
      raking.target.removeFromParent();
      raking.light.dispose();
      Viewer.compareLighting.raking = null;
    },

    disposeCompareLighting() {
      Viewer.removeCompareRakingLight();
      Viewer.compareLighting = null;
    },

    // Lights one side, and returns what puts the lighting back.
    showLightingForCompare(lighting) {
      const scene = core.scene;
      const objects = Viewer.compareLighting;
      if (!lighting || lighting === "current" || !scene) return null;
      const environment = scene.environment;
      const intensity = scene.environmentIntensity;
      if (lighting === "noEnvironment") {
        scene.environment = null;
        return () => {
          scene.environment = environment;
        };
      }
      if (ENVIRONMENT_PRESETS.includes(lighting)) {
        const texture = objects?.textures[lighting];
        if (!texture) return null;
        scene.environment = texture;
        // Switched off in the viewer: at its usual strength (dimmed under
        // the raking light, as that dims the environment).
        if (!environment || !intensity) {
          scene.environmentIntensity = (core.environmentMapIntensity || 0.5) * (Viewer.rakingLight?.enabled ? DIM_FACTOR : 1);
        }
        return () => {
          scene.environment = environment;
          scene.environmentIntensity = intensity;
        };
      }
      if (lighting === "raking") {
        const raking = objects?.raking;
        // The viewer's own raking light already on: lit as set.
        if (!raking || Viewer.rakingLight?.enabled || !core.camera) return null;
        placeRakingLight(raking.light, raking.target, raking.center, core.camera, Viewer.rakingLight);
        const dimmed = [];
        scene.traverse((object) => {
          if (!object.isLight || object === raking.light) return;
          dimmed.push([object, object.intensity]);
          object.intensity *= DIM_FACTOR;
        });
        raking.light.intensity = RAKING_INTENSITY;
        scene.environmentIntensity = intensity * DIM_FACTOR;
        return () => {
          dimmed.forEach(([light, value]) => {
            light.intensity = value;
          });
          raking.light.intensity = 0;
          scene.environmentIntensity = intensity;
        };
      }
      return null;
    },

    getCompareLightingOptions() {
      return COMPARE_LIGHTINGS.map((lighting) => ({ lighting, label: lightingLabel(lighting) }));
    },

    // Instead of renderFrame() while comparing (main.js animate). Returns
    // false when there is nothing to compare, so the caller draws as usual.
    renderCompareFrame(renderFrame) {
      const state = Viewer.compareState;
      const renderer = core.renderer;
      const camera = core.camera;
      if (!state?.active || !renderer || !camera || !core.scene) return false;
      if (renderer.xr?.isPresenting) return false;

      const size = renderer.getSize(new THREE.Vector2());
      const width = size.x;
      const height = size.y;
      const split = state.mode === "split";
      const content = state.kind !== "look";
      const divider = split ? Math.round(width / 2) : Math.round(width * state.position);
      const savedViewport = renderer.getViewport(new THREE.Vector4());
      const savedScissor = renderer.getScissor(new THREE.Vector4());
      const savedScissorTest = renderer.getScissorTest();
      const saved = camera.isPerspectiveCamera
        ? { aspect: camera.aspect }
        : { left: camera.left, right: camera.right };

      try {
        [["left", 0, divider], ["right", divider, width - divider]].forEach(([which, x, w]) => {
          if (w <= 0) return;
          const undo = Viewer.applyCompareSide(state[which]);
          renderer.setScissorTest(true);
          renderer.setScissor(x, 0, w, height);
          if (split) {
            // Each half its own view with the shared camera, narrowed to it.
            renderer.setViewport(x, 0, w, height);
            if (camera.isPerspectiveCamera) {
              camera.aspect = w / Math.max(height, 1);
            } else {
              const center = (saved.left + saved.right) / 2;
              const half = ((saved.right - saved.left) / 2) * (w / Math.max(width, 1));
              camera.left = center - half;
              camera.right = center + half;
            }
            camera.updateProjectionMatrix();
          } else {
            renderer.setViewport(0, 0, width, height);
          }
          try {
            renderFrame();
          } finally {
            undo?.();
          }
          if (split) {
            Object.assign(camera, saved);
            camera.updateProjectionMatrix();
          }
        });
      } finally {
        renderer.setScissorTest(savedScissorTest);
        renderer.setScissor(savedScissor);
        renderer.setViewport(savedViewport);
        // The scene stays as the panels show it between frames (picking,
        // exports, thumbnails).
        if (content) {
          Viewer.applyVariantVisibility();
          Viewer.renderTimelineStages?.(0, { force: true });
        }
      }
      Viewer.syncCompareOverlay();
      return true;
    },

    // ---- comparison overlay ---------------------------------------------------

    createCompareOverlay() {
      const state = Viewer.compareState;
      if (!state || state.ui || !core.container) return;
      const el = (tag, className, text) => {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text != null) node.textContent = text;
        return node;
      };

      const root = el("div", "viewer-compare");
      root.id = "viewerCompare";
      const divider = el("div", "viewer-compare_divider");
      const handle = el("button", "viewer-compare_handle");
      handle.type = "button";
      handle.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor"><path d="M9 6.5v11L3.5 12zM15 6.5v11l5.5-5.5z"/></svg>';
      divider.append(handle);

      const bar = el("div", "viewer-compare_bar");
      bar.setAttribute("role", "group");
      const leftSelect = el("select", "viewer-compare_select is-left");
      const rightSelect = el("select", "viewer-compare_select is-right");
      // Comparing the look: each side's lighting, under its shading.
      const leftLighting = el("select", "viewer-compare_select viewer-compare_lighting is-left");
      const rightLighting = el("select", "viewer-compare_select viewer-compare_lighting is-right");
      const modeButton = el("button", "viewer-compare_mode");
      modeButton.type = "button";
      const closeButton = el("button", "viewer-compare_close", "×");
      closeButton.type = "button";
      bar.append(leftSelect, leftLighting, modeButton, rightSelect, rightLighting, closeButton);

      const leftLabel = el("div", "viewer-compare_label is-left");
      const rightLabel = el("div", "viewer-compare_label is-right");
      root.append(leftLabel, rightLabel, divider, bar);

      // Input on the overlay stays away from the orbit controls and shortcuts.
      [bar, handle].forEach((node) => ["pointerdown", "pointerup", "wheel", "keydown", "click", "dblclick"].forEach((type) => {
        node.addEventListener(type, (event) => event.stopPropagation());
      }));

      const positionAt = (clientX) => {
        const rect = root.getBoundingClientRect();
        Viewer.setComparePosition((clientX - rect.left) / Math.max(rect.width, 1));
      };
      handle.addEventListener("pointerdown", (event) => {
        if (state.mode !== "swipe") return;
        event.preventDefault();
        handle.setPointerCapture?.(event.pointerId);
        state.dragging = true;
        root.classList.add("is-dragging");
      });
      handle.addEventListener("pointermove", (event) => {
        if (state.dragging) positionAt(event.clientX);
      });
      const endDrag = (event) => {
        if (!state.dragging) return;
        state.dragging = false;
        root.classList.remove("is-dragging");
        handle.releasePointerCapture?.(event.pointerId);
      };
      handle.addEventListener("pointerup", endDrag);
      handle.addEventListener("pointercancel", endDrag);
      handle.addEventListener("keydown", (event) => {
        if (state.mode !== "swipe") return;
        const step = event.shiftKey ? KEY_STEP * 5 : KEY_STEP;
        if (event.key === "ArrowLeft") Viewer.setComparePosition(state.position - step);
        else if (event.key === "ArrowRight") Viewer.setComparePosition(state.position + step);
        else if (event.key === "Home") Viewer.setComparePosition(0);
        else if (event.key === "End") Viewer.setComparePosition(1);
        else return;
        event.preventDefault();
      });

      // A look side keeps its lighting when its shading changes, and back.
      const pick = (which, value) => Viewer.setCompareSide(which, state.kind === "look" ? { ...state[which], ...value } : value);
      leftSelect.addEventListener("change", () => pick("left", JSON.parse(leftSelect.value)));
      rightSelect.addEventListener("change", () => pick("right", JSON.parse(rightSelect.value)));
      leftLighting.addEventListener("change", () => pick("left", { lighting: leftLighting.value }));
      rightLighting.addEventListener("change", () => pick("right", { lighting: rightLighting.value }));
      modeButton.addEventListener("click", () => Viewer.setCompareMode(state.mode === "swipe" ? "split" : "swipe"));
      closeButton.addEventListener("click", () => Viewer.closeCompare());

      core.container.append(root);
      state.ui = {
        root, divider, handle, bar, leftSelect, rightSelect, leftLighting, rightLighting, modeButton, closeButton, leftLabel, rightLabel,
        shown: "",
      };
      Viewer.updateCompareLabels();
    },

    // Static texts and the options (language switch, a new stage list).
    updateCompareLabels() {
      const state = Viewer.compareState;
      const ui = state?.ui;
      if (!ui) return;
      const options = Viewer.getCompareOptions();
      [ui.leftSelect, ui.rightSelect].forEach((select) => {
        select.innerHTML = "";
        const groups = [
          [t("compare.variantsGroup", "Variants"), options.filter((option) => option.item)],
          [t("compare.timelineGroup", "Timeline"), options.filter((option) => option.stage)],
          [t("compare.shadingGroup", "Shading"), options.filter((option) => option.shading)],
        ].filter(([, items]) => items.length);
        groups.forEach(([label, items]) => {
          const parent = groups.length > 1 ? document.createElement("optgroup") : select;
          if (parent !== select) {
            parent.label = label;
            select.append(parent);
          }
          items.forEach((option) => {
            const node = document.createElement("option");
            node.value = JSON.stringify(option.side);
            node.textContent = option.label;
            parent.append(node);
          });
        });
      });
      ui.leftSelect.title = t("compare.left", "Left side");
      ui.leftSelect.setAttribute("aria-label", ui.leftSelect.title);
      ui.rightSelect.title = t("compare.right", "Right side");
      ui.rightSelect.setAttribute("aria-label", ui.rightSelect.title);
      const lightingOptions = Viewer.getCompareLightingOptions();
      [[ui.leftLighting, t("compare.leftLighting", "Left side: lighting")], [ui.rightLighting, t("compare.rightLighting", "Right side: lighting")]].forEach(([select, title]) => {
        select.innerHTML = "";
        lightingOptions.forEach(({ lighting, label }) => {
          const node = document.createElement("option");
          node.value = lighting;
          node.textContent = label;
          select.append(node);
        });
        select.title = title;
        select.setAttribute("aria-label", title);
      });
      ui.closeButton.title = t("compare.close", "Close the comparison");
      ui.closeButton.setAttribute("aria-label", ui.closeButton.title);
      ui.handle.title = t("compare.divider", "Drag to compare (arrow keys move it)");
      ui.handle.setAttribute("aria-label", ui.handle.title);
      ui.bar.setAttribute("aria-label", t("compare.title", "Compare"));
      Viewer.syncCompareOverlay(true);
    },

    // Follows the canvas, the divider and the sides; only touches the DOM
    // when something changed.
    syncCompareOverlay(force = false) {
      const state = Viewer.compareState;
      const ui = state?.ui;
      if (!ui) return;
      const canvas = core.renderer?.domElement;
      const container = core.container;
      let box = "";
      let clearance = 0;
      if (canvas && container) {
        const canvasRect = canvas.getBoundingClientRect();
        clearance = toolbarClearance(canvasRect);
        const containerRect = container.getBoundingClientRect();
        box = [
          canvasRect.left - containerRect.left + container.scrollLeft,
          canvasRect.top - containerRect.top + container.scrollTop,
          canvasRect.width,
          canvasRect.height,
        ].map((value) => Math.round(value)).join(",");
      }
      const position = state.mode === "split" ? 0.5 : state.position;
      const key = [box, clearance, state.mode, position.toFixed(4), sideKey(state.left), sideKey(state.right), core.currentLanguage].join("|");
      if (!force && key === ui.shown) return;
      ui.shown = key;

      if (box) {
        const [left, top, width, height] = box.split(",").map(Number);
        Object.assign(ui.root.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` });
      }
      // The bar (and on a phone the sides' names over it) above the toolbar,
      // the notices above the bar.
      if (clearance > 0) ui.root.style.setProperty("--viewer-compare-bar-bottom", `${clearance + 8}px`);
      else ui.root.style.removeProperty("--viewer-compare-bar-bottom");
      if (ui.clearance !== clearance) {
        ui.clearance = clearance;
        syncNoticeAboveToolbar();
      }
      ui.root.classList.toggle("is-split", state.mode === "split");
      ui.divider.style.left = `${position * 100}%`;
      ui.handle.tabIndex = state.mode === "swipe" ? 0 : -1;
      ui.handle.setAttribute("aria-valuenow", String(Math.round(position * 100)));
      const look = state.kind === "look";
      ui.root.classList.toggle("is-look", look);
      ui.leftLighting.hidden = !look;
      ui.rightLighting.hidden = !look;
      ui.leftSelect.value = JSON.stringify(look ? { shading: state.left.shading } : state.left);
      ui.rightSelect.value = JSON.stringify(look ? { shading: state.right.shading } : state.right);
      if (look) {
        ui.leftLighting.value = state.left.lighting || "current";
        ui.rightLighting.value = state.right.lighting || "current";
      }
      const optionLabel = (side) => (look
        ? lookLabel(side)
        : Viewer.getCompareOptions().find((option) => sideKey(option.side) === sideKey(side))?.label || "");
      ui.leftLabel.textContent = optionLabel(state.left);
      ui.rightLabel.textContent = optionLabel(state.right);
      ui.leftLabel.style.right = state.mode === "split" ? "50%" : `${(1 - position) * 100}%`;
      ui.rightLabel.style.left = `${position * 100}%`;
      const modeLabel = state.mode === "swipe"
        ? t("compare.toSplit", "Side by side")
        : t("compare.toSwipe", "Swipe");
      ui.modeButton.textContent = modeLabel;
      ui.modeButton.title = state.mode === "swipe"
        ? t("compare.toSplitHint", "Show the two sides side by side")
        : t("compare.toSwipeHint", "Show both sides in one view, split by a divider");
    },

    // ---- variants panel -------------------------------------------------------

    createVariantsPanel() {
      const state = Viewer.variantsState;
      if (!state || !core.container) return;
      const el = (tag, className, text) => {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text != null) node.textContent = text;
        return node;
      };

      const panel = el("section", "viewer-variants");
      panel.id = "viewerVariants";
      panel.setAttribute("role", "group");
      const header = el("div", "viewer-variants_header");
      const title = el("span", "viewer-variants_title");
      const compareButton = el("button", "viewer-variants_compare");
      compareButton.type = "button";
      // Another variant from a file (editor/variant-add.js).
      const addButton = el("button", "viewer-variants_add", "+");
      addButton.type = "button";
      addButton.hidden = Viewer.canAddVariant?.() !== true;
      const collapseButton = el("button", "viewer-variants_collapse");
      collapseButton.type = "button";
      header.append(title, addButton, compareButton, collapseButton);

      const body = el("div", "viewer-variants_body");
      const info = el("p", "viewer-variants_info");
      // A list per group (one with its heading when there are several).
      const lists = el("div", "viewer-variants_groups");
      const grouped = state.groups.length > 1;
      const groupUi = state.groups.map((group) => {
        const heading = grouped ? el("p", "viewer-variants_group") : null;
        if (heading) heading.id = `viewerVariantsGroup-${state.groups.indexOf(group)}`;
        const groupList = el("div", "viewer-variants_list");
        groupList.setAttribute("role", "radiogroup");
        if (heading) groupList.setAttribute("aria-labelledby", heading.id);
        groupList.dataset.group = group.id;
        if (heading) lists.append(heading);
        lists.append(groupList);
        return { group, heading, list: groupList };
      });
      const buttons = state.items.map((item) => {
        const list = groupUi.find((entry) => entry.group.id === item.group).list;
        const button = el("button", "viewer-variants_item");
        button.type = "button";
        button.setAttribute("role", "radio");
        button.dataset.variant = item.id;
        const name = el("span", "viewer-variants_name");
        const badge = el("span", "viewer-variants_badge");
        button.append(name, badge);
        button.addEventListener("click", () => Viewer.setActiveVariant(item.id));
        list.append(button);
        return { item, button, name, badge };
      });
      const card = el("div", "viewer-variants_card");
      const description = el("p", "viewer-variants_description");
      const source = el("p", "viewer-variants_source");
      // A variant added from a file: placed on the model (editor/variant-place.js).
      const placeButton = el("button", "viewer-variants_place");
      placeButton.type = "button";
      placeButton.hidden = true;
      placeButton.addEventListener("click", () => {
        const id = Viewer.variantsState?.active;
        if (Viewer.variantPlacing === id) Viewer.stopPlacingVariant?.();
        else Viewer.placeVariant?.(id);
      });
      card.append(description, source, placeButton);
      // The AI comparison and paradata review (ai/variants-review.js).
      const ai = el("div", "viewer-variants_ai");
      ai.hidden = true;
      body.append(info, lists, card, ai);
      panel.append(header, body);

      ["pointerdown", "pointerup", "wheel", "keydown"].forEach((type) => {
        panel.addEventListener(type, (event) => event.stopPropagation());
      });
      compareButton.addEventListener("click", () => Viewer.toggleCompare());
      addButton.addEventListener("click", () => Viewer.addVariantFromFile?.());
      collapseButton.addEventListener("click", () => {
        panel.classList.toggle("is-collapsed");
        Viewer.updateVariantsLabels();
      });

      getViewerSideStack()?.append(panel);
      state.ui = { panel, title, info, compareButton, addButton, collapseButton, buttons, groupUi, description, source, placeButton };
      Viewer.attachVariantsAI?.(ai);
      Viewer.updateVariantsLabels();
    },

    updateVariantsLabels() {
      const state = Viewer.variantsState;
      const ui = state?.ui;
      if (ui) {
        const title = readText(state.label) || t("compare.variantsTitle", "Reconstruction variants");
        ui.panel.setAttribute("aria-label", title);
        ui.title.textContent = title;
        ui.info.textContent = readText(state.description);
        ui.info.hidden = !ui.info.textContent;
        const collapsed = ui.panel.classList.contains("is-collapsed");
        ui.collapseButton.textContent = collapsed ? "▾" : "▴";
        ui.collapseButton.title = collapsed ? t("compare.expand", "Show variants") : t("compare.collapse", "Hide variants");
        ui.collapseButton.setAttribute("aria-label", ui.collapseButton.title);
        ui.collapseButton.setAttribute("aria-expanded", collapsed ? "false" : "true");
        if (ui.addButton) {
          ui.addButton.title = t("variantAdd.button", "Add a variant from a file");
          ui.addButton.setAttribute("aria-label", ui.addButton.title);
        }
        ui.groupUi?.forEach(({ group, heading }) => {
          if (heading) heading.textContent = readText(group.label) || group.id || t("compare.variantsGroupDefault", "Variants");
        });
        ui.buttons.forEach(({ item, name, badge }) => {
          name.textContent = readText(item.label) || item.id;
          const level = item.certainty != null ? Viewer.getCertaintyLevel?.(item.certainty) : null;
          badge.hidden = !level;
          if (level) {
            badge.textContent = [level.code, level.symbol].filter(Boolean).join(" ");
            badge.title = Viewer.formatCertaintyLevel?.(level) || level.code;
            badge.style.setProperty("--viewer-variant-level", level.color);
          }
        });
        Viewer.syncVariantsPanel();
        Viewer.renderVariantsAI?.();
      }
      Viewer.updateCompareLabels();
    },

    syncVariantsPanel() {
      const state = Viewer.variantsState;
      const ui = state?.ui;
      if (!ui) return;
      const comparing = Viewer.isComparing("content");
      ui.buttons.forEach(({ item, button }) => {
        const active = state.activeByGroup[item.group] === item.id;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-checked", active ? "true" : "false");
      });
      const active = Viewer.getActiveVariant();
      ui.description.textContent = readText(active?.description);
      ui.description.hidden = !ui.description.textContent;
      const source = readText(active?.source);
      ui.source.textContent = source ? t("timeline.source", { source }, "Source: {source}") : "";
      ui.source.hidden = !source;
      if (ui.placeButton) {
        const added = Boolean(active && Viewer.isAddedVariant?.(active.id));
        const placing = added && Viewer.variantPlacing === active.id;
        ui.placeButton.hidden = !added;
        ui.placeButton.textContent = placing ? t("variantPlace.done", "Done") : t("variantPlace.open", "Place on the model…");
        ui.placeButton.setAttribute("aria-pressed", placing ? "true" : "false");
      }
      ui.compareButton.classList.toggle("is-active", comparing);
      ui.compareButton.setAttribute("aria-pressed", comparing ? "true" : "false");
      ui.compareButton.textContent = t("compare.title", "Compare");
      ui.compareButton.title = comparing ? t("compare.close", "Close the comparison") : t("compare.open", "Compare two variants side by side");
    },

    // ---- manifests ------------------------------------------------------------

    // AIM3DViewer.variants of an exported manifest.
    getVariantsForExport() {
      const state = Viewer.variantsState;
      if (!state) return Viewer.variantsManifestConfig?.enabled === false ? { enabled: false } : undefined;
      const grouped = state.groups.length > 1;
      const groups = state.groups.filter((group) => group.id).map((group) => ({
        id: group.id,
        ...(group.label != null && group.label !== "" ? { label: group.label } : {}),
        ...(group.description ? { description: group.description } : {}),
      }));
      return {
        ...(state.label ? { label: state.label } : {}),
        ...(state.description ? { description: state.description } : {}),
        // One per group, the one described first.
        active: grouped
          ? [state.active, ...state.groups.map((group) => state.activeByGroup[group.id]).filter((id) => id !== state.active)]
          : state.active,
        ...(state.showPanel ? {} : { showPanel: false }),
        ...(groups.length ? { groups } : {}),
        items: state.items.map((item) => ({
          id: item.id,
          ...(item.group ? { group: item.group } : {}),
          ...(item.label != null && item.label !== item.id ? { label: item.label } : {}),
          ...(item.description ? { description: item.description } : {}),
          ...(item.source ? { source: item.source } : {}),
          ...(item.certainty != null ? { certainty: item.certainty } : {}),
          ...(item.nodes.length ? { nodes: item.nodes } : {}),
        })),
      };
    },

    // AIM3DViewer.compare of an exported manifest, while comparing.
    getCompareForExport() {
      const state = Viewer.compareState;
      if (!state?.active) return undefined;
      return {
        ...(state.kind === "look" ? { kind: "look" } : {}),
        mode: state.mode,
        left: { ...state.left },
        right: { ...state.right },
        ...(state.mode === "swipe" ? { position: Math.round(state.position * 1000) / 1000 } : {}),
      };
    },

    // A manifest's variants and comparison (absent: the model's own
    // variants, no comparison).
    apply3IFManifestVariants(variantsConfig, compareConfig) {
      Viewer.variantsManifestConfig = isPlainObject(variantsConfig) ? variantsConfig : null;
      Viewer.compareManifestConfig = isPlainObject(compareConfig) ? compareConfig : null;
      const roots = Viewer.variantsRoots;
      if (!roots?.length) return false;
      Viewer.closeCompare();
      Viewer.setupVariants(roots.length === 1 ? roots[0] : roots);
      return Boolean(variantsConfig || compareConfig) && Boolean(Viewer.variantsState || Viewer.compareState);
    },

    disposeVariants({ keepConfig = false } = {}) {
      Viewer.closeCompare();
      const state = Viewer.variantsState;
      if (state) {
        state.items.forEach((item) => item.objects.forEach((object) => {
          object.visible = true;
        }));
        state.ui?.panel.remove();
      }
      Viewer.variantsAIContainer = null;
      Viewer.variantsState = null;
      if (!keepConfig) {
        Viewer.disposeAddedVariants?.();
        Viewer.variantsManifestConfig = null;
        Viewer.compareManifestConfig = null;
        Viewer.variantsRoots = null;
      }
    },
  });
}
