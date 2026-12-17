/*
DFG 3D-Viewer
Copyright (C) 2026 - Daniel Dworak

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details at 
https://www.gnu.org/licenses/.
*/

//Supported file formats: OBJ, DAE, FBX, PLY, IFC, STL, XYZ, JSON, 3DS, PCD, glTF, USD/USDZ, 3MF, AMF, WRL, KMZ, VOX, LWO

const SOURCE = (typeof __BUILD_SOURCE__ !== 'undefined') ? __BUILD_SOURCE__ : "";
const BUILD = (typeof __BUILD__ !== 'undefined') ? __BUILD__ : "";
const IS_PROD = (typeof __IS_PROD__ !== 'undefined') ? __IS_PROD__ === true : false;
const isE2E = (typeof __IS_PROD__ !== 'undefined') ? window.__E2E__ === true : false;
const envSubDir = (typeof __ENV_SUBDIR__ !== 'undefined') ? __ENV_SUBDIR__ : "main";
const BUILD_ID = (typeof __BUILD_ID__ !== 'undefined') ? __BUILD_ID__ : "";
const log = createLogger("viewer");
// How many visits have had the controls hint shown by itself.
const KEYBOARD_HINT_COUNT_KEY = "viewerControlsHintAutoCount";
// The example list is fetched again when the select opens, at most this often.
const EXAMPLE_MODELS_REFRESH_MS = 60_000;

// ?gldebug=1: on-screen WebGL / console diagnostics (phones). First, so it
// sees the console messages of everything after it.
installDebugOverlay();

window.viewer = {
  ready: false,
  modelLoaded: false,
  webglReady: false,
  camera: null,
  scene: null,
  renderer: null,
  controls: null
};

import { core, setCore, isStaleModelLoad } from './core.js';
import { installDebugOverlay } from './debug-overlay.js';
import { initConnectivity, isOnline, onConnectivityChange } from './connectivity.js';
import { retargetManifest } from './manifesto/retarget-manifest.js';
import { clearExampleModelSelection, exampleModelLabel, getExampleModels, selectExampleModel, isHiddenInApp, refreshExampleModels, renderExampleModelOptions } from './example-models.js';
import { apiUrl, hasRemote, initRemote, isAppBuild } from './remote.js';
import { initAppEarly, initAppSettings, attachAppUi, hideAppSplash } from './app-hooks.js';

import {
  normalizeColor,
} from "./utils.js";

import { initClippingPlanes, updateActiveClippingPlanes, reportViewerError, showToast, toastHelper, changeBackground, markViewerUsed } from './viewer-utils.js';
import { attachEmbedConfigurator } from "./ui/embed-configurator.js";
import { attachUploadPanel } from "./ui/upload-panel.js";
import { attachModelsPanel } from "./ui/models-panel.js";
import { attachModelMetadata } from "./ui/model-metadata.js";
import { attachLibraryPanel } from "./ui/library-panel.js";
import { attachModelsSource } from "./ui/models-source.js";
import { attachExamplesPanel } from "./ui/examples-panel.js";
import { attachValidationReport } from "./ui/validation-report.js";
import { attachManifestPreview } from "./ui/manifest-preview.js";
import { attachGroundPanel } from "./ui/ground-panel.js";
import { attachEventLogPanel } from "./ui/event-log.js";
import { installEventLog } from "./ui/event-log-store.js";
import { attachIfcQuery } from "./ai/ifc-query.js";
import { attachVariantsReview } from "./ai/variants-review.js";
import { attachAdminPanel } from "./ui/admin-panel.js";
import { attachLoginPanel } from "./ui/login-panel.js";
import { buildThumbnailGallery, getManifestThumbnails } from "./ui/thumbnail-gallery.js";
import { attachLocalizationTheme } from "./ui/localization-theme.js";
import { attachLoadingStatus } from "./ui/loading-status.js";
import { attachMaterialsEditor } from "./editor/materials-editor.js";
import { attachPerformance } from "./editor/performance.js";
import { attachPublishCheck } from "./editor/publish-check.js";
import { attachShadingEditor } from "./editor/shading.js";
import { attachUpAxisEditor } from "./editor/up-axis.js";
import { normalizeUpAxis } from "./up-axis.js";
import { buildEditorMetadata, saveEditorMetadata as persistEditorMetadata } from "./editor/metadata-persistence.js";
import { attachAnnotations } from "./editor/annotations.js";
import { attachMeasurement } from "./editor/measurement.js";
import { attachAnimations } from "./animations.js";
import { attachTimeline } from "./timeline.js";
import { attachCompare } from "./editor/compare.js";
import { attachVariantAdd } from "./editor/variant-add.js";
import { attachPhotoOverlay } from "./editor/photo-overlay.js";
import { attachPhotoOnSite } from "./editor/photo-onsite.js";
import { attachSunStudy } from "./editor/sun-study.js";
// Weather: a stub; the weather itself is downloaded on first use.
import { attachWeatherLazy } from "./editor/weather-lazy.js";
// Generated surroundings: a typical setting drawn round the model.
import { attachSurroundings } from "./editor/surroundings.js";
import { attachSceneSuggest } from "./editor/scene-suggest.js";
import { attachWebXR } from "./editor/webxr.js";
import { attachTour } from "./editor/tour.js";
import { attachAnnotationSpread } from "./editor/annotation-spread.js";
import { attachAnnotationStack } from "./editor/annotation-stack.js";
import { attachCertainty } from "./editor/certainty.js";
import { attachRakingLight } from "./editor/raking-light.js";
import { attachSceneLights } from "./editor/scene-lights.js";
import { attachLightsPanel } from "./editor/lights-panel.js";
import { attachLightMarkers } from "./editor/light-markers.js";
import { attachSceneCameras } from "./editor/scene-cameras.js";
import { attachCamerasPanel } from "./editor/cameras-panel.js";
import { attachCameraMarkers } from "./editor/camera-markers.js";
import { updateTiles, disposeTiles } from "./tiles.js";
import { attachViewHelper } from "./ui/view-helper.js";
import { installPanelDock, isPanelDockEnabled } from "./ui/panel-dock.js";
import { sandboxDropDetailHtml, bindSandboxDropNotice } from "./ui/sandbox-formats.js";
import { attachClipping } from "./editor/clipping.js";
import { attachPicking } from "./editor/picking.js";
import { attachContextMenu } from "./editor/context-menu.js";
import { attachBackNavigation } from "./ui/back-navigation.js";
import { attachFaceAreaSelection } from "./editor/face-area-selection.js";
import { attachPointCloudPanel } from "./editor/point-cloud-panel.js";
import { attachVolumePanel } from "./editor/volume-panel.js";
import { attachAudioPanel } from "./editor/audio-panel.js";
import { attachSceneSounds } from "./editor/scene-sounds.js";
import { attachLiveData } from "./editor/live-data.js";
import { attachLiveLink } from "./editor/live-link.js";
import { attachSceneAcoustics } from "./editor/scene-acoustics.js";
import { attachNarration } from "./editor/narration.js";
import { attachImagePanel } from "./editor/image-panel.js";
import { isDicomFile, modelBasename, modelExtension } from "./model-extension.js";
import { attachModelUnits } from "./editor/model-units.js";
import { canStandInForWebGL, createWebGLRenderer, fellBackAfterDeviceLoss, logRenderer, markWebGLRescue, shouldTryWebGPU, tryCreateWebGPURenderer } from "./renderer-backend.js";
import { createLogger, printBanner } from "./log.js";
import { ALL_VIEWS as THUMBNAIL_VIEWS, bundledManifestName, captureAndUploadThumbnail, fetchStoredManifestNames, completeUploadThumbnails, generateAllThumbnails, refreshThumbnailAccess } from "./editor/thumbnail-capture.js";
import { attachWindowControls } from "./ui/window-controls.js";

import { loadModel, outlineClipping, getModuleAssetBasePath, syncSceneEnvironment, syncEnvironmentBackground, isEnvironmentBackgroundShown, environmentBackgroundBlurriness } from "./loaders.js";
import { getGroundPreset, normalizeGroundPreset, setGroundPreset, updateGround } from "./ground.js";
import { getRoomOptions, setRoomOptions } from "./rooms.js";
import { attachBrandLogo } from "./ui/brand-logo.js";
import { applyBranding } from "./branding.js";
import { createIIIFDropdown, createManifestUI, createManifestSourceSwitch, createAIM3IFDropdown, displayManifestInForm, renderManifestMetadata, resetModelSettings, updateMetadataCounts as updateMetadataCardCounts } from "./metadata.js";
import { resolveManifestMetadata } from "./manifesto/manifest-metadata.js";
import { initRendering, applyRenderingSettings, getRenderingSettings, isAmbientOcclusionActive, isPostProcessingActive, renderFrame } from "./rendering.js";
import { UltraLoader } from "./ultra-loader.js";
import { StatusPoller } from "./status-poller.js";

//three.js core
import THREE from "./init.js";

//three.js components
import TWEEN from "three/examples/jsm/libs/tween.module.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { TransformControls } from "three/examples/jsm/controls/TransformControls.js";
import { FontLoader } from "three/examples/jsm/loaders/FontLoader.js";

//custom libraries
import Stats from "stats.js";
import { GUI } from "./js/external_libs/lil-gui.esm.min.js";
import { objectsConfig, setObjectsConfig } from "./object-settings.js";

import { loadIIIFManifest, getAnnotations } from "./IIIF/iiif-api.js";
import {
  applyCamera as applyIIIFCamera,
  applyLights as applyIIIFLights,
  applyCanvases as applyIIIFCanvases,
  applyModelFeatures,
  commentsToAnnotationEntries,
  manifestScenes,
  removeImportedCanvases,
  readSceneContent,
  readSpatialScale,
  removeImportedLights,
  sceneIndexOf,
} from "./IIIF/presentation4.js";
import { loadAIM3IFManifest, applyManifestConfig, applyManifestSettings, applyManifestBootstrapSettings, getManifestWindowState } from "./manifesto/manifesto-api.js";
import { isAIM3DManifest } from "./manifesto/aim3dviewer-validation.js";
import { ManifestVersionError } from "./manifesto/manifest-version.js";
import { showManifestUpdateDialog } from "./ui/manifest-update.js";
import {
  applyEditorToolbarConfig,
  attachEditorToolbar,
  createEditorToolbar,
  getCurrentEditorToolbarState,
  getEditorToolbarIcon,
  getEditorToolbarHost,
  syncEditorToolbarSecondaryTrayWidth,
  syncNoticeAboveToolbar,
  placeHandHint,
  updateHandHintContrast,
  toggleToolbarExpanded as toggleEditorToolbarExpanded,
  updateClippingPlanesSubmenuState,
  updateEditorToolbarLabels as syncEditorToolbarLabels,
  updateEditorToolbarState as syncEditorToolbarState,
  updateHierarchySubmenuState,
  updateLightsSubmenuState,
  updateShadingSubmenuState,
  updateStatisticsSubmenuState,
  updateUpAxisSubmenuState,
} from "./editor-toolbar.js";
import { VIEWER_DEFAULTS } from "./viewer-defaults.js";
import { getModelKind } from "./model-kind.js";
import { syncFormatTools } from "./ui/format-tools.js";
import {
  parseBooleanParam,
  parseFloatParam,
  parseVector2Param,
  parseVector3Param,
  formatVector3Param,
  parseProjectionParam,
  parseClippingModeParam,
  formatClippingModeParam,
  normalizeLanguage,
} from "./viewer-param-utils.js";
import {
  normalizeDrupalFilesPath,
  normalizeArchiveModelPath,
  setModelPaths,
  disableInteractionHint,
  addTextWatermark,
  addTextPoint,
  selectObjectHierarchy,
  recreateBoundingBox,
  normalizeFileUrl,
  shouldIgnoreLegacyEmbedDefaultModel,
  setModelAttribute,
  buildGallery,
  renderModelGalleryImages,
  toHexColor,
  toThreeColor,
  getWrapperSize,
} from "./viewer-helpers.js";
import { t, setLanguageSource } from "./i18n-utils.js";
import { foldPageHeader } from "./ui/page-header-fold.js";
import { showScenesHint } from "./ui/scenes-hint.js";
import { findMainModelFile, imageSet, loadDroppedArchive, withDroppedResources } from "./extract-helper.js";
import { filesFromDataTransfer, isGltfModel } from "./local-resources.js";
import { loadDroppedModel, createCreditsElement } from "./sandbox.js";
import { initErrorTracking } from "./error-tracking.js";
import { isToolPanelChromeEnabled } from "./ui/tool-panel-chrome.js";
import { applySceneInset } from "./scene-inset.js";
import { anchorPanelUnder, makePanelWindow } from "./ui/panel-window.js";
import { bindHoverOpen } from "./ui/hover-open.js";
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';
import { introModelUrl, showIntroOverlay } from "./intro-overlay.js";

// t() follows the viewer's language (localization-theme.js).
setLanguageSource(() => core.currentLanguage);

// Small inline icons for the keyboard-shortcuts hint (see
// getKeyboardShortcutsDetailHtml() below) - inline SVG rather than image
// assets so they pick up the notice's `currentColor` in both themes without
// separate light/dark files.
// The interaction hint over a 2D image: the camera nearer and farther by
// this fraction of its distance, the hand growing and shrinking by this.
const HAND_ZOOM_AMOUNT = 0.08;
const HAND_ZOOM_SCALE = 0.18;

const SHORTCUT_ICONS = {
  mouse: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="2" width="12" height="19" rx="6"/><line x1="12" y1="2" x2="12" y2="10"/><circle cx="12" cy="6" r="1" fill="currentColor" stroke="none"/></svg>',
  keyboard: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2"/><rect x="5" y="9.5" width="1.6" height="1.6" fill="currentColor" stroke="none"/><rect x="9.2" y="9.5" width="1.6" height="1.6" fill="currentColor" stroke="none"/><rect x="13.4" y="9.5" width="1.6" height="1.6" fill="currentColor" stroke="none"/><rect x="17.4" y="9.5" width="1.6" height="1.6" fill="currentColor" stroke="none"/><rect x="6" y="13.2" width="12" height="1.6" fill="currentColor" stroke="none"/></svg>',
  touch: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="2.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="7" stroke-dasharray="1.5 3"/></svg>',
  dragAndDrop: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="3" x2="12" y2="13"/><polyline points="8 9 12 13 16 9"/><line x1="4" y1="19" x2="20" y2="19"/></svg>',
};


// The example manifests use URLs relative to the viewer ("./examples/...").
// Loaded from another site (the app's online-only examples,
// example-manifests.js), they must point at that site instead: every
// "./" or "../" string becomes absolute against `baseUrl`.
// Spark sorts the splats asynchronously - a depth readback from the GPU, then
// a worker - and also on a timer. Disposed in the middle of that, its sort
// went on to read a render target that no longer existed: "Uncaught (in
// promise) Error: No target" on switching away from a splat model. So it
// leaves the scene at once, sorts no more, and is disposed once the sort in
// flight is done (or after 5 s, should that never end). The sort waits on
// a worker, whose answer can take longer than that while the next model
// loads; dispose() terminates the worker and rejects the call, and that
// rejection was uncaught too: "Uncaught (in promise) Error: Worker
// terminate". So the calls still waiting on Spark's workers are let go
// first - they never settle, and the sort they belong to goes no further.
// Uses Spark's sorting / sortDirty / sortTimeoutId and its workers' messages
// (@sparkjsdev/spark is pinned to 2.4.0).
function sparkWorkerCalls(spark) {
  return [spark.sortWorker, spark.lodWorker].flatMap((worker) => Object.values(worker?.messages ?? {}));
}

function disposeSparkRenderer(spark) {
  if (!spark) return;
  spark.removeFromParent();
  if (spark.sortTimeoutId !== undefined) {
    clearTimeout(spark.sortTimeoutId);
    spark.sortTimeoutId = undefined;
  }
  spark.sortDirty = false;
  const started = performance.now();
  const disposeWhenIdle = () => {
    const busy = spark.sorting || sparkWorkerCalls(spark).length > 0;
    if (busy && performance.now() - started < 5000) {
      setTimeout(disposeWhenIdle, 50);
      return;
    }
    sparkWorkerCalls(spark).forEach((call) => { call.reject = () => {}; });
    spark.dispose?.();
  };
  disposeWhenIdle();
}

function rebaseManifestUrls(value, baseUrl) {
  if (!baseUrl) return value;
  if (typeof value === "string") {
    return /^\.\.?\//.test(value) ? new URL(value, baseUrl).href : value;
  }
  if (Array.isArray(value)) return value.map((item) => rebaseManifestUrls(item, baseUrl));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, rebaseManifestUrls(item, baseUrl)]));
  }
  return value;
}

// A `.json` file can be either a legacy Three.js geometry or a manifest.
// Check the document itself before sending it to the JSON geometry loader:
// filenames and MIME types do not distinguish the two reliably, especially
// for files picked from a device in sandbox mode.
function localManifestType(json) {
  if (!json || typeof json !== "object" || Array.isArray(json)) return null;
  if (isAIM3DManifest(json)) return "aim3if";
  const types = [json.type, json["@type"]].flatMap((type) => Array.isArray(type) ? type : [type]);
  // Presentation 2 used `sc:Manifest`; Presentation 3/4 use `Manifest`.
  return types.some((type) => typeof type === "string" && /(?:^|:)Manifest$/.test(type)) ? "iiif" : null;
}

// A bundled manifest with the thumbnails the worker keeps for it. The
// worker's copy is the whole manifest as it was when they were saved, so
// only its thumbnails are taken - everything else (rights, lights, ...) comes
// from the bundled one, edited perhaps since. As the worker merges them
// (worker/manifests.py save): its views first, then the bundled entries,
// unless it has all of the views.

function withStoredThumbnails(manifest, storedManifest, name) {
  const storedThumbnails = storedManifest?.AIM3DViewer?.thumbnails;
  if (!Array.isArray(storedThumbnails)) return manifest;
  const marker = `/api/manifests/${name}/`;
  const ours = storedThumbnails.filter((entry) => {
    const src = typeof entry === "string" ? entry : entry?.src;
    return typeof src === "string" && src.includes(marker);
  });
  if (!ours.length) return manifest;
  const bundled = Array.isArray(manifest.AIM3DViewer?.thumbnails) ? manifest.AIM3DViewer.thumbnails : [];
  return {
    ...manifest,
    AIM3DViewer: {
      ...manifest.AIM3DViewer,
      thumbnails: ours.length >= THUMBNAIL_VIEWS.length ? ours : [...ours, ...bundled],
    },
  };
}

export const Viewer = {
  ...VIEWER_DEFAULTS,

  getE2EModelOverride() {
    if (!window.__E2E__) return null;
    const model = new URLSearchParams(window.location.search).get('e2eModel');
    return model || null;
  },

  ensureE2EState() {
    if (!window.__E2E__) return null;

    if (!window.viewer || window.viewer.e2eMode !== true) {
      window.viewer = {
        e2eMode: true,
        modelLoaded: false,
        errors: [],
        toasts: [],

        get camera() {
          return core.camera;
        },

        // The model's sphere the lights are placed round (editor/scene-lights.js).
        get lightBounds() {
          return core.lightBounds;
        },

        get scene() {
          return core.scene;
        },

        // The section fill and the planes cutting now (editor/clipping.js).
        get outlineClipping() {
          return core.outlineClipping;
        },

        get activeClippingPlanes() {
          return core.activeClippingPlanes;
        },

        get renderer() {
          return core.renderer;
        },

        get rendering() {
          return getRenderingSettings();
        },

        get postProcessing() {
          return isPostProcessingActive();
        },

        get ambientOcclusion() {
          return isAmbientOcclusionActive();
        },

        // "webgl" or "webgpu" (renderer-backend.js).
        get rendererBackend() {
          return core.rendererBackend;
        },

        get rendererDevice() {
          return core.rendererDevice ?? (core.rendererBackend === "webgl" ? "webgl2" : null);
        },

        // The current view as a data URL; with WebGPU read back from a
        // target (the canvas cannot always be copied).
        async captureFrame() {
          const canvas = core.rendererBackend === "webgpu"
            ? await core.webgpuRendering.captureWebGPUFrame(core.renderer, core.renderer.domElement.width, core.renderer.domElement.height)
            : (renderFrame(), core.renderer.domElement);
          return canvas.toDataURL("image/png");
        },
      };
    } else {
      window.viewer.errors ??= [];
      window.viewer.toasts ??= [];
    }

    return window.viewer;
  },

  recordE2EError(error) {
    if (!window.__E2E__) return;
    const state = this.ensureE2EState();
    const message = error instanceof Error ? error.message : String(error);
    state.errors.push(message);
  },

  addCleanup(callback) {
    if (typeof callback === "function") {
      this.cleanupCallbacks.push(callback);
    }
  },

  bindEventListener(target, type, handler, options) {
    if (!target || typeof target.addEventListener !== "function") return;
    target.addEventListener(type, handler, options);
    this.addCleanup(() => target.removeEventListener(type, handler, options));
  },

  closeActionMenu() {
    if (this.actionMenuToggle) {
      this.actionMenuToggle.checked = false;
    }
    if (this.languageModeDropdown) {
      this.languageModeDropdown.hidden = true;
    }
    this.updateEditorToolbarState();
  },

  stopHandMode() {
    markViewerUsed();
    const g = core.GESTURE;
    if (g) {
      g.rotate = false;
      g.active = false;
      g.baseAngle = null;
      g.target = null;
      g.zoom = false;
      g.basePosition = null;
    }

    if (core.handHint) {
      core.handHint.hidden = true;
      core.handHint.classList.remove("hand-drag-animate");
    }

    if (core.controls) {
      core.controls.enabled = true;
      core.controls.update?.();
    }
  },

  getEditorToolbarIcon(icon) {
    return getEditorToolbarIcon(icon);
  },

  toggleToolbarExpanded() {
    return toggleEditorToolbarExpanded(this);
  },

  // The toolbar's state in a manifest (AIM3DViewer.viewer.editorToolbar):
  // exported and applied by editor/annotations.js.
  getCurrentEditorToolbarState() {
    return getCurrentEditorToolbarState(this);
  },

  applyEditorToolbarConfig(viewer, toolbarConfig) {
    return applyEditorToolbarConfig(viewer || this, toolbarConfig);
  },

  // The kind of model shown: "mesh", "bim", "pointcloud", "splats",
  // "volume", "audio", "image" or null (model-kind.js).
  getModelKind() {
    return getModelKind(this);
  },

  // The toolbar's tools for that kind on top (ui/format-tools.js).
  syncFormatTools() {
    return syncFormatTools(this);
  },

  syncEditorToolbarSecondaryTrayWidth() {
    return syncEditorToolbarSecondaryTrayWidth(this);
  },

  getEditorToolbarHost() {
    return getEditorToolbarHost(this);
  },

  attachEditorToolbar() {
    return attachEditorToolbar(this);
  },

  syncEditorToolbarFullscreenHost() {
    if (!core.editorToolbar || !core.container) return;

    const host = document.fullscreenElement === core.container
      ? core.container
      : this.getEditorToolbarHost();

    if (host && core.editorToolbar.parentElement !== host) {
      host.appendChild(core.editorToolbar);
    }
  },

  createEditorToolbar() {
    return createEditorToolbar(this);
  },

  updateEditorToolbarLabels() {
    return syncEditorToolbarLabels(this);
  },

  isEditorAdvancedPanelVisible() {
    if (!this.editorFolder?.domElement) return false;
    return this.editorFolder.domElement.style.display !== "none";
  },

  setEditorAdvancedPanelVisible(visible) {
    if (!this.editorFolder) return;
    if (visible) {
      if (core.guiContainer) {
        core.guiContainer.hidden = false;
      }
      if (core.gui?.domElement?.style) {
        core.gui.domElement.style.visibility = "visible";
      }
      this.editorFolder.show?.();
    } else {
      this.editorFolder.hide?.();
    }
    this.updateEditorToolbarLabels();
    this.updateEditorToolbarState();
  },

  toggleEditorAdvancedPanel() {
    this.setEditorAdvancedPanelVisible(!this.isEditorAdvancedPanelVisible());
  },

  toggleCameraProjection () {
    if (!core.camera) return;
    const isPerspective = core.camera.isPerspectiveCamera === true;
    Viewer.setCameraProjection(isPerspective ? "orthographic" : "perspective");
  },

  updateOrthoFrustum(camera, width, height) {
    const target = core.controls?.target || new THREE.Vector3(0, 0, 0);
    const distance = core.camera.position.distanceTo(target);
    const aspect = width / height;

    const frustumHeight = distance;
    const frustumWidth = frustumHeight * aspect;

    camera.left = -frustumWidth / 2;
    camera.right = frustumWidth / 2;
    camera.top = frustumHeight / 2;
    camera.bottom = -frustumHeight / 2;

    camera.updateProjectionMatrix();
  },

  setCameraProjection(projection) {
    if (!core.camera) return;

    const currentProjection = core.camera.isPerspectiveCamera
      ? "perspective"
      : "orthographic";

    if (projection === currentProjection) return;

    const aspect =
      core.CONFIG.viewer.canvasDimensions.x /
      core.CONFIG.viewer.canvasDimensions.y;

    const target = core.controls?.target || new THREE.Vector3(0, 0, 0);

    const distance = core.camera.position.distanceTo(target);

    let newCamera;

    const size = core.boundingSphere ? core.boundingSphere.radius : core.camera.position.distanceTo(core.controls?.target) || 100;
    const near = Math.max(size / 1000, 0.01);
    const far = distance + size * 100;
    // core.camera.fov is undefined on an OrthographicCamera, so fall back to a sane default
    const fovDeg = Number.isFinite(core.camera.fov) ? core.camera.fov : 45;
    const fovRad = THREE.MathUtils.degToRad(fovDeg);

    if (projection === "orthographic") {
      const visibleHeight = 2 * distance * Math.tan(fovRad / 2);

      newCamera = new THREE.OrthographicCamera(
          -visibleHeight * aspect / 2,
          visibleHeight * aspect / 2,
          visibleHeight / 2,
          -visibleHeight / 2,
          near,
          far
      );

      newCamera.zoom = 1;
    } else {
      newCamera = new THREE.PerspectiveCamera(
        fovDeg,
        aspect,
        near,
        far
      );
    }

    newCamera.position.copy(core.camera.position);
    newCamera.quaternion.copy(core.camera.quaternion);
    newCamera.up.copy(core.camera.up);

    newCamera.updateProjectionMatrix();

    core.camera = newCamera;

    if (core.controls) {
      core.controls.object = core.camera;
      core.controls.update();
    }
    // The handles pick with the camera they were given: the new one.
    [core.transformControl, core.transformControlLight, core.transformControlLightTarget, core.transformControlSceneCamera].forEach((control) => {
      if (control) control.camera = core.camera;
    });

    this.updateCamera();
    this.updateFullscreenButtonIcon();
    this.updateEditorToolbarLabels();
    this.updateEditorToolbarState();
  },

  updateCamera () {
    if (!core.camera || !core.controls) return;
    core.controls.object = core.camera;
    core.controls.update();
  },

  toggleWireframeMode() {
    if (typeof core.scene === "undefined") return;
    core.wireframeMode = !core.wireframeMode;
    core.scene.traverse((child) => {
      if (child.material) {
        child.material.wireframe = core.wireframeMode;
        child.material.needsUpdate = true;
        child.material.wireframeLinewidth = 1;
      }
    });    
    this.updateEditorToolbarLabels();
    this.updateEditorToolbarState();
  },

  async setEnvironmentMapEnabled(enabled) {
    this.environmentMapEnabled = enabled !== false;
    setCore("environmentMapEnabled", this.environmentMapEnabled);
    await syncSceneEnvironment(this.environmentMapEnabled);
    this.updateEditorToolbarState();
  },

  async setEnvironmentMapPreset(preset) {
    this.environmentMapPreset = preset || "studio";
    setCore("environmentMapPreset", this.environmentMapPreset);
    // If environment is enabled, sync with the new preset
    const isEnabled = (core.scene?.environmentIntensity ?? 0) > 0;
    if (isEnabled) {
      await syncSceneEnvironment(true, this.environmentMapPreset);
    }
    if (core.environmentBackground) await syncEnvironmentBackground();
    this.updateEditorToolbarState();
  },

  // The environment map shown behind the model, blurred by `blur` (0-1).
  async setEnvironmentBackground(shown) {
    setCore("environmentBackground", shown === true);
    await syncEnvironmentBackground();
    this.updateEditorToolbarState();
    this.updateLightsSubmenuState?.();
  },

  setEnvironmentBackgroundBlur(blur) {
    const value = Math.min(1, Math.max(0, Number(blur) || 0));
    setCore("environmentBackgroundBlur", value);
    if (core.scene && isEnvironmentBackgroundShown()) core.scene.backgroundBlurriness = environmentBackgroundBlurriness();
  },

  isEnvironmentBackgroundShown() {
    return isEnvironmentBackgroundShown();
  },

  async toggleEnvironmentMap() {
    await this.setEnvironmentMapEnabled(!this.environmentMapEnabled);
  },

  // What the model stands on; see ground.js.
  setGroundPreset(preset) {
    setGroundPreset(preset);
    this.refreshGroundPanel?.();
    this.updateEditorToolbarState();
  },

  getGroundPreset() {
    return getGroundPreset();
  },

  // A room's brightness and wall colour (rooms.js): { brightness, wallColor }.
  setRoomOptions(options) {
    const applied = setRoomOptions(options);
    this.refreshGroundPanel?.();
    return applied;
  },

  getRoomOptions() {
    return getRoomOptions();
  },

  addHierarchySubmenuItem(name, meshId) {
    if (!this.hierarchySubmenu) return;
    
    const subButton = document.createElement("button");
    subButton.type = "button";
    subButton.className = "viewer-editor-tool viewer-editor-tool_submenu-button viewer-editor-hierarchy-item";
    subButton.dataset.tool = `hierarchy-item-${meshId}`;
    subButton.innerHTML = `<span class="viewer-editor-tool_sr">${name}</span>`;
    subButton.setAttribute("title", name);
    subButton.setAttribute("aria-label", name);
    
    const textLabel = document.createElement("span");
    textLabel.className = "viewer-editor-hierarchy-submenu-label";
    textLabel.style.marginLeft = "8px";
    textLabel.style.marginRight = "8px";
    textLabel.textContent = name;
    textLabel.style.maxWidth = "120px";
    textLabel.style.overflow = "hidden";
    textLabel.style.textOverflow = "ellipsis";
    textLabel.style.whiteSpace = "nowrap";
    textLabel.style.display = "inline-block";
    subButton.appendChild(textLabel);
    
    this.bindEventListener(subButton, "click", (event) => {
      event.stopPropagation();
      Viewer.selectObjectHierarchy(meshId, core.container);
    });
    
    this.hierarchySubmenuList.appendChild(subButton);
    this.hierarchySubmenuButtons[meshId] = subButton;
    this.updateHierarchySubmenuState();
  },

  clearHierarchySubmenu() {
    if (!this.hierarchySubmenuList) return;
    this.hierarchySubmenuList.innerHTML = "";
    this.hierarchySubmenuButtons = {};
    this.updateHierarchySubmenuState();
  },

  updateHierarchySubmenuState() {
    return updateHierarchySubmenuState(this);
  },

  clearHierarchySelection() {
    if (!Array.isArray(core.selectedObjects) || core.selectedObjects.length === 0) {
      Viewer.updateHierarchySubmenuState();
      return;
    }

    core.selectedObjects.forEach((item) => {
      const object = core.scene?.getObjectById?.(item.id);
      if (!object || !item?.originalMaterial) return;
      object.material = item.originalMaterial;
      object.material.needsUpdate = true;
    });

    core.selectedObjects.length = 0;
    Viewer.updateHierarchySubmenuState();
  },

  toggleStatsVisibility() {
    if (typeof core.stats === "undefined" || !core.stats?.dom) return;
    const isVisible = core.stats.dom.style.visibility !== "visible";
    core.stats.dom.style.visibility = isVisible ? "visible" : "hidden";
    this.updateEditorToolbarState();
  },

  setPerformanceMode(value) {
    if (typeof core.renderer !== "undefined") {
      core.renderer.powerPreference = value;
    }
    if (!core.CONFIG.viewer) {
      core.CONFIG.viewer = {};
    }
    core.CONFIG.viewer.performanceMode = value;
    showToast("toasts.performanceModeSet", { mode: value }, 2000);
    this.updateEditorToolbarState();
  },

  updateStatisticsSubmenuState() {
    return updateStatisticsSubmenuState(this);
  },

  toggleMainMenu() {
    if (!this.actionMenuToggle) return;
    this.actionMenuToggle.checked = !this.actionMenuToggle.checked;
    if (!this.actionMenuToggle.checked && this.languageModeDropdown) {
      this.languageModeDropdown.hidden = true;
    }
    this.updateEditorToolbarLabels();
    this.updateEditorToolbarState();
  },

  setObjectTransformMode(mode = "") {
    const normalizedMode = ["translate", "rotate", "scale"].includes(mode) ? mode : "";
    if (normalizedMode && !core.helperObjects?.[0]) return;

    if (core.i18nGui.transformObjectController?.setValue) {
      core.i18nGui.transformObjectController.setValue(normalizedMode);
    } else {
      this.transformText["Transform 3D Object"] = normalizedMode;
    }
    this.updateEditorToolbarState();
  },

  toggleObjectTransformMode(mode = "") {
    const nextMode = this.transformText["Transform 3D Object"] === mode ? "" : mode;
    this.setObjectTransformMode(nextMode);
  },

  setLightTransformMode(mode = "") {
    const normalizedMode = ["translate", "rotate"].includes(mode) ? mode : "";
    this.attachLightTransform(normalizedMode);
    const hints = {
      translate: t("toasts.transformLightMove", "Transform Light - Move: drag axis arrows to move the directional light."),
      rotate: t("toasts.transformLightTarget", "Transform Light - Target: drag axis arrows to reposition the light target."),
    };
    const hint = hints[this.transformText["Transform Light"]];
    if (hint) showToast(hint, { duration: 5200 });
    this.updateEditorToolbarState();
  },

  toggleLightTransformMode(mode = "") {
    const nextMode = this.transformText["Transform Light"] === mode ? "" : mode;
    this.setLightTransformMode(nextMode);
  },

  // The lights are in their own window now (editor/lights-panel.js).
  openLightFolder() {
    this.toggleLightsPanel(true);
  },

  togglePickingMode() {
    this.pickingMode = !this.pickingMode;
    toastHelper(this.pickingMode ? "facePickingEnabled" : "facePickingDisabled", {
      duration: 1400
    });
    if (!this.pickingMode) {
      this.restoreLastPickedFace();
      this.clearSelectedFaces();
    } else {
      this.RULER_MODE = false;
      this.updateDistanceMeasurementControllerLabel();
    }
    this.updatePickingModeControllerLabel();
    this.updatePickingControlsVisibility();
    this.updateEditorToolbarLabels();
    this.updateEditorToolbarState();
  },

  toggleDistanceMeasurement() {
    this.RULER_MODE = !this.RULER_MODE;
    if (this.RULER_MODE) {
      if (this.measurementMode === "distance") {
        toastHelper("distanceEnabled", {
          duration: 2600
        });
      }
      this.showMeasurementHint();
    } else {
      toastHelper(this.RULER_MODE ? "distanceModeEnabled" : "distanceModeDisabled");
    }
    if (!this.RULER_MODE) {
      this.clearMeasurements();
    } else {
      this.pickingMode = false;
      this.restoreLastPickedFace();
      this.clearSelectedFaces();
      this.updatePickingModeControllerLabel();
      this.updatePickingControlsVisibility();
    }
    this.updateDistanceMeasurementControllerLabel();
    this.updateMeasurementReadout();
    this.updateEditorToolbarLabels();
    this.updateEditorToolbarState();
  },

  updateClippingPlanesControllerLabel() {
    if (core.i18nGui.clippingPlanesController?.name) {
      core.i18nGui.clippingPlanesController.name(this.clippingMode
        ? t("controls.disableClippingPlanesMode", "Disable clipping planes mode")
        : t("controls.enableClippingPlanesMode", "Enable clipping planes mode"));
    }
  },

  refreshClippingHintVisibility() {
    const clippingMode = core.planeParams?.clippingMode || {};
    if (this.clippingHint) {
      this.clippingHint.hidden = !(clippingMode.x || clippingMode.y || clippingMode.z) || this.isClippingPanelReplacingHint();
    }
  },

  // On touch devices the section planes panel (with its sliders) is shown
  // with the planes, and the drag hint over the model only takes up room.
  isClippingPanelReplacingHint() {
    return this.clippingMode === true && isToolPanelChromeEnabled();
  },

  updateClippingPlanesSubmenuState() {
    return updateClippingPlanesSubmenuState(this);
  },

  updateAnnotateSubmenuState() {
    if (!this.annotateSubmenuButtons) return;

  },

  updateLightsSubmenuState() {
    return updateLightsSubmenuState(this);
  },

  updateShadingSubmenuState() {
    return updateShadingSubmenuState(this);
  },

  updateUpAxisSubmenuState() {
    return updateUpAxisSubmenuState(this);
  },

  async saveEditorMetadata() {
    return persistEditorMetadata(this);
  },

  updateEditorToolbarState() {
    return syncEditorToolbarState(this);
  },

  tFormat(key, params = {}, fallback = "") {
    const template = t(key, fallback);
    return String(template).replace(/\{(\w+)\}/g, (_match, token) => {
      const replacement = params?.[token];
      return replacement == null ? "" : String(replacement);
    });
  },

  parseBooleanParam(value) {
    return parseBooleanParam(value);
  },

  parseFloatParam(value) {
    return parseFloatParam(value);
  },

  parseVector2Param(value) {
    return parseVector2Param(value);
  },

  parseVector3Param(value) {
    return parseVector3Param(value);
  },

  formatVector3Param(vector) {
    return formatVector3Param(vector);
  },

  parseProjectionParam(value) {
    return parseProjectionParam(value);
  },

  parseClippingModeParam(value) {
    return parseClippingModeParam(value);
  },

  formatClippingModeParam(mode) {
    return formatClippingModeParam(mode);
  },

  normalizeLanguage(value) {
    return normalizeLanguage(value);
  },

  parseUrlOptions() {
    const params = new URLSearchParams(window.location.search);
    const modelFromQuery = params.get("model") || params.get("src");
    const themeFromQuery = (params.get("theme") || "").trim().toLowerCase();
    const languageFromQuery = this.normalizeLanguage(params.get("lang") || params.get("language"));
    const autoRotateFromQuery = this.parseBooleanParam(params.get("autorotate"));
    const disableInteractionFromQuery = this.parseBooleanParam(params.get("disableInteraction"));
    const hideUiFromQuery = this.parseBooleanParam(params.get("hideUi"));
    const hideMetadataFromQuery = this.parseBooleanParam(params.get("hideMetadata"));
    const presentationModeFromQuery = this.parseBooleanParam(params.get("presentationMode"));
    const sandboxModeFromQuery = this.parseBooleanParam(params.get("sandbox"));
    if (presentationModeFromQuery !== null) {
      core.PRESENTATION_MODE = presentationModeFromQuery;
    }
    if (sandboxModeFromQuery !== null) {
      core.SANDBOX_MODE = sandboxModeFromQuery;
    }

    this.urlOptions = {
      model: modelFromQuery || null,
      id: params.get("id") || null,
      theme: themeFromQuery === "light" || themeFromQuery === "dark" ? themeFromQuery : null,
      language: languageFromQuery,
      autoRotate: autoRotateFromQuery,
      autoRotateSpeed: this.parseFloatParam(params.get("autorotateSpeed")),
      disableInteraction: disableInteractionFromQuery === true,
      hideUi: hideUiFromQuery === true,
      hideMetadata: hideMetadataFromQuery === true,
      cameraPosition: this.parseVector3Param(params.get("camPos") || params.get("cameraPos")),
      cameraTarget: this.parseVector3Param(params.get("camTarget") || params.get("cameraTarget")),
      cameraFov: this.parseFloatParam(params.get("fov")),
      cameraProjection: this.parseProjectionParam(params.get("projection") || params.get("cameraProjection") || params.get("proj")),
      cameraZoom: this.parseFloatParam(params.get("zoom") || params.get("cameraZoom")),
      clippingMode: this.parseClippingModeParam(params.get("clip") || params.get("clippingMode")),
      clippingConstants: this.parseVector3Param(params.get("clipConst") || params.get("clipConstants")),
      clippingOutline: this.parseBooleanParam(params.get("clipOutline")),
      clippingNegated: (() => {
        const flipped = params.get("clipFlip");
        if (flipped == null) return null;
        return this.parseClippingModeParam(flipped) || { x: false, y: false, z: false };
      })(),
      // Keep these null when the query param is absent (parseBooleanParam's
      // own "not specified" value) rather than coercing to a hard boolean -
      // the config-driven fallback below (`sandboxModeFromConfig ?? ...`)
      // only runs when this is not itself a boolean, so a coerced `false`
      // here would permanently shadow viewer-settings.json's own value.
      presentationMode: presentationModeFromQuery,
      sandboxMode: sandboxModeFromQuery,
      scale: this.parseVector2Param(params.get("scale")) ?? null,
      // Which axis of the model file is up (Z+ for Z-up exports, Y- for a
      // model upside down); see up-axis.js.
      upAxis: normalizeUpAxis(params.get("upAxis")),
      showNotifications: this.parseBooleanParam(params.get("showNotifications")),
      // What the model stands on (ground.js).
      ground: normalizeGroundPreset(params.get("ground")),
    };
  },

  setGuiFolderTitle(folder, title) {
    if (!folder || !title) return;
    if (typeof folder.title === "function") {
      folder.title(title);
      return;
    }
    if (folder.$title) {
      folder.$title.textContent = title;
    }
    folder._title = title;
  },

  refreshOptionController(controller, optionsMap) {
    if (!controller || typeof controller.options !== "function") return;
    const currentValue = typeof controller.getValue === "function" ? controller.getValue() : undefined;
    controller.options(optionsMap);
    if (currentValue !== undefined && typeof controller.setValue === "function") {
      controller.setValue(currentValue);
    }
    if (typeof controller.updateDisplay === "function") {
      controller.updateDisplay();
    }
  },

  updatePickingModeControllerLabel() {
    if (!this.pickingModeController?.name) return;
    this.pickingModeController.name(
      this.pickingMode
        ? t("controls.disablePickingMode", "Disable picking mode")
        : t("controls.enablePickingMode", "Enable picking mode")
    );
  },

  updateMaterialControllerLabel() {
    if (!this.materialController?.name) return;
    this.materialController.name(
      this.materialMode
        ? t("controls.disableMaterialMode", "Disable material mode")
        : t("controls.enableMaterialMode", "Enable material mode")
    );
  },

  updateDistanceMeasurementControllerLabel() {
    if (!this.distanceMeasurementController?.name) return;
    this.distanceMeasurementController.name(
      this.RULER_MODE
        ? t("controls.disableDistanceMeasurement", "Disable distance measurement")
        : t("controls.enableDistanceMeasurement", "Enable distance measurement")
    );
  },

  // Meters per scene unit (see editor/model-units.js for where it comes from).
  getDistanceMeasurementScaleMeters() {
    return this.resolveModelUnit().meters;
  },

  formatMeasuredDistance(rawDistanceInModelUnits) {
    const { text, meters } = this.formatLength(rawDistanceInModelUnits);
    return { text, meters, scaleMeters: this.getDistanceMeasurementScaleMeters() };
  },

  updateSelectedFacesControllerLabel() {
    if (!this.selectedFacesCountController?.name) return;
    this.selectedFacesCountController.name(t("controls.selectedFaces", "Selected faces"));
  },

  updatePickingHintVisibility() {
    if (!this.pickingHint) return;
    const count = Array.isArray(this.selectedFaces) ? this.selectedFaces.length : 0;
    const touch = Boolean(this.pickingTouchInput);
    let text;
    if (touch) {
      text = count > 0
        ? t("hints.pickingSelectedTouch", { count }, "{count} faces selected · tap a face to add or remove it")
        : t("hints.pickingTouch", "Tap faces to select them, tap again to deselect");
    } else {
      text = count > 0
        ? t("hints.pickingSelected", { count }, "{count} faces selected · Enter: add annotation · Esc: clear")
        : t("hints.picking", "Click a face, Ctrl + click to add more, Shift + drag to select an area");
    }
    const message = document.createElement("span");
    message.textContent = text;
    const nodes = [message];
    // A phone has no Enter or Esc: the same actions as buttons.
    if (touch && count > 0) {
      const actions = document.createElement("span");
      actions.className = "viewer-notice-actions";
      const button = (label, run, primary) => {
        const element = document.createElement("button");
        element.type = "button";
        element.className = primary ? "viewer-notice-action viewer-notice-action--primary" : "viewer-notice-action";
        element.textContent = label;
        element.addEventListener("click", (event) => {
          event.stopPropagation();
          run();
        });
        return element;
      };
      actions.append(
        button(t("hints.pickingAnnotate", "Add annotation"), () => this.openAnnotationDialog(), true),
        button(t("hints.pickingClear", "Clear"), () => this.clearSelectedFaces(), false),
      );
      nodes.push(actions);
    }
    this.pickingHint.replaceChildren(...nodes);
    this.pickingHint.classList.toggle("viewer-notice-hint--actions", nodes.length > 1);
    this.pickingHint.hidden = !this.pickingMode;
    this.updateClippingHintVisibility();
  },

  updateClippingHintVisibility() {
    if (!this.clippingHint) return;
    const clippingMode = this.planeParams?.clippingMode || {};
    const hasActiveClipping = Boolean(clippingMode.x || clippingMode.y || clippingMode.z);
    const pickingHintVisible = Boolean(this.pickingHint && this.pickingHint.hidden === false);
    this.clippingHint.hidden = !hasActiveClipping || pickingHintVisible || this.isClippingPanelReplacingHint();
  },

  updatePickingControlsVisibility() {
    const method = this.pickingMode ? "show" : "hide";
    this.clearSelectedFacesController?.[method]?.();
    this.selectedFacesCountController?.[method]?.();
    this.updateAddAnnotationControllerState();
    this.updatePickingHintVisibility();
    this.updateEditorToolbarLabels();
    this.updateEditorToolbarState();
  },

  updateAddAnnotationControllerState() {
    if (!this.addAnnotationController) return;
    this.addAnnotationController.enable?.();
  },

  getKeyboardShortcutsRows() {
    const rows = [
      { icon: "mouse", text: t("shortcuts.mouse") },
      { icon: "keyboard", text: t("shortcuts.keyboard") },
      { icon: "touch", text: t("shortcuts.touch") },
    ];
    if (core.CONFIG?.viewer?.enableDragAndDrop === true) {
      rows.push({ icon: "dragAndDrop", text: t("shortcuts.dragAndDrop") });
    }
    return rows;
  },

  // One <span class="viewer-notice-detail"> per row (see
  // renderStatusNoticeContent() in ui/loading-status.js, which splits the
  // `detail` option on newlines and inserts each line via innerHTML) - lets
  // every shortcut line carry its own icon instead of one dense text block.
  getKeyboardShortcutsDetailHtml() {
    return this.getKeyboardShortcutsRows()
      .map(({ icon, text }) => `<span class="viewer-shortcut-row">${SHORTCUT_ICONS[icon]}<span>${text}</span></span>`)
      .join("\n");
  },

  showKeyboardShortcutsHint({ manual = false } = {}) {
    const isHintCurrentlyShown =
      this.statusNoticeActive === true && this.statusNoticeCurrent?.key === "keyboard-shortcuts-hint";
    if (manual && isHintCurrentlyShown) {
      this.dismissStatusNotice("keyboard-shortcuts-hint");
      return;
    }

    const duration = manual || !this.keyboardHintShownOnce
      ? this.keyboardHintFirstDurationMs
      : this.keyboardHintDurationMs;
    this.keyboardHintShownOnce = true;
    this.lastKeyboardHintAt = Date.now();
    this.showStatusNotice(t("shortcuts.title", "Controls"), duration, {
      detail: this.getKeyboardShortcutsDetailHtml(),
      variant: "shortcuts",
      key: "keyboard-shortcuts-hint",
      dismissible: true,
    });
  },

  getSupportedFormatsText() {
    // Not .dfgvol: the worker's converted volumes, nothing to drop in.
    return core.SUPPORTED_EXTENSIONS
      .filter((extension) => extension !== "dfgvol")
      .map((extension) => extension.toUpperCase())
      .join(", ");
  },

  getSupportedArchiveFormatsText() {
    return core.SUPPORTED_ARCHIVES.map((extension) => extension.toUpperCase()).join(", ");
  },

  updateDragAndDropHint() {
    if (!this.dragAndDropHint) return;
    if (core.CONFIG?.viewer?.enableDragAndDrop === true) {
      this.dragAndDropHint.textContent = t("shortcuts.dragAndDrop", "You can also drag and drop a model file here to load it");
      this.dragAndDropHint.hidden = false;
    } else {
      this.dragAndDropHint.hidden = true;
    }

  },

  // Shown by itself (the pointer coming over the scene) at most once a
  // visit and on the first few visits only (keyboardHintAutoLimit, counted
  // in localStorage); after that only from the help button.
  maybeShowKeyboardHint() {
    // The app shows it from the help button only (first-run-hints.js
    // points at the buttons instead).
    if (isAppBuild()) return;
    if (this.keyboardHintShownOnce) return;
    let shownBefore = 0;
    try {
      shownBefore = Number(window.localStorage.getItem(KEYBOARD_HINT_COUNT_KEY)) || 0;
    } catch (_err) {
      // No storage: once a visit.
    }
    if (shownBefore >= this.keyboardHintAutoLimit) return;
    try {
      if (window.localStorage.getItem("viewerHintSeen") !== "1") return;
    } catch (_err) {
      // If storage is unavailable, keep previous behavior.
    }
    if (document.visibilityState !== "visible" || !document.hasFocus()) return;
    const now = Date.now();
    if (now - this.lastWindowFocusAt < this.keyboardHintAfterFocusDelayMs) return;
    if (this.pickingMode) return;
    const clippingMode = this.planeParams?.clippingMode || {};
    if (clippingMode.x || clippingMode.y || clippingMode.z) return;
    if (!core.handHint?.hidden || core.GESTURE?.active) return;
    this.showKeyboardShortcutsHint();
    try {
      window.localStorage.setItem(KEYBOARD_HINT_COUNT_KEY, String(shownBefore + 1));
    } catch (_err) {
      // No storage: once a visit.
    }
  },

  isInteractiveTextInput(element) {
    if (!element || typeof element.closest !== "function") return false;
    return Boolean(
      element.closest("input, textarea, select, [contenteditable='true'], [contenteditable='']")
    );
  },

  isViewerKeyboardActive(event) {
    if (this.isInteractiveTextInput(event?.target)) return false;
    if (!core.renderer?.domElement) return false;
    const active = document.activeElement;
    return active === core.renderer.domElement || core.renderer.domElement.contains(active);
  },

  isPointerDirectlyOverCanvas(event) {
    if (!core.renderer?.domElement || !event) return false;
    const x = Number(event.clientX);
    const y = Number(event.clientY);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
    const topElement = document.elementFromPoint(x, y);
    if (!topElement) return false;
    return topElement === core.renderer.domElement;
  },

  animateKeyboardCameraTo(nextCameraPosition, nextTarget, duration = this.keyboardTweenDurationMs) {
    if (!core.camera || !core.controls || !nextCameraPosition || !nextTarget) return;

    const startCamera = core.camera.position.clone();
    const startTarget = core.controls.target.clone();
    const targetCamera = nextCameraPosition.clone();
    const targetControls = nextTarget.clone();

    core.cameraTween?.stop?.();
    core.targetTween?.stop?.();

    core.cameraTween = new TWEEN.Tween(startCamera)
      .to(targetCamera, duration)
      .easing(TWEEN.Easing.Quadratic.Out)
      .onUpdate(() => {
        core.camera.position.copy(startCamera);
        core.cameraLight?.position.copy(startCamera);
        core.camera.updateProjectionMatrix();
      })
      .onComplete(() => {
        core.camera.position.copy(targetCamera);
        core.cameraLight?.position.copy(targetCamera);
        core.camera.updateProjectionMatrix();
      });

    core.targetTween = new TWEEN.Tween(startTarget)
      .to(targetControls, duration)
      .easing(TWEEN.Easing.Quadratic.Out)
      .onUpdate(() => {
        core.controls.target.copy(startTarget);
        core.controls.update();
      })
      .onComplete(() => {
        core.controls.target.copy(targetControls);
        core.controls.update();
      });

    core.cameraTween.start();
    core.targetTween.start();
  },

  rotateCameraByKeyboard(deltaTheta = 0, deltaPhi = 0) {
    if (!core.camera || !core.controls) return;

    const target = core.controls.target.clone();
    const offset = core.camera.position.clone().sub(target);
    if (offset.lengthSq() === 0) return;

    const spherical = new THREE.Spherical().setFromVector3(offset);
    const minPolar = 0.05;
    const maxPolar = Math.PI - 0.05;
    spherical.theta += deltaTheta;
    spherical.phi = THREE.MathUtils.clamp(spherical.phi + deltaPhi, minPolar, maxPolar);

    offset.setFromSpherical(spherical);
    const nextCamera = target.clone().add(offset);
    this.animateKeyboardCameraTo(nextCamera, target);
  },

  panCameraByKeyboard(directionX = 0, directionY = 0) {
    if (!core.camera || !core.controls) return;
    const distance = core.camera.position.distanceTo(core.controls.target) || 1;
    const panStep = distance * this.keyboardStep.panFactor;

    const forward = core.controls.target.clone().sub(core.camera.position).normalize();
    const right = new THREE.Vector3().crossVectors(forward, core.camera.up).normalize();
    const up = core.camera.up.clone().normalize();

    const panOffset = right.multiplyScalar(directionX * panStep).add(up.multiplyScalar(directionY * panStep));
    const nextCamera = core.camera.position.clone().add(panOffset);
    const nextTarget = core.controls.target.clone().add(panOffset);
    this.animateKeyboardCameraTo(nextCamera, nextTarget);
  },

  zoomCameraByKeyboard(zoomIn = true) {
    if (!core.camera || !core.controls) return;
    const factor = zoomIn ? 1 / this.keyboardStep.zoomFactor : this.keyboardStep.zoomFactor;
    const offset = core.camera.position.clone().sub(core.controls.target);
    let nextDistance = offset.length() * factor;

    if (Number.isFinite(core.controls.minDistance)) {
      nextDistance = Math.max(core.controls.minDistance, nextDistance);
    }
    if (Number.isFinite(core.controls.maxDistance) && core.controls.maxDistance > 0) {
      nextDistance = Math.min(core.controls.maxDistance, nextDistance);
    }
    if (nextDistance <= 0) return;

    offset.setLength(nextDistance);
    const nextTarget = core.controls.target.clone();
    const nextCamera = nextTarget.clone().add(offset);
    this.animateKeyboardCameraTo(nextCamera, nextTarget);
  },

  toggleAutoRotateByKeyboard() {
    if (!core.controls) return;
    core.controls.autoRotate = !core.controls.autoRotate;
    this.showStatusNotice(
      core.controls.autoRotate ? "Auto-rotate enabled" : "Auto-rotate disabled",
      1400
    );
    this.updateEmbedConfiguratorPreview();
  },

  applyTransformSnapFromShift() {
    const control = core.transformControl;
    if (!control) return;

    const mode = control.getMode?.() || "";
    const useSnap = Viewer.shiftSnapActive === true;

    control.rotationSnap = useSnap && mode === "rotate" ? Viewer.transformSnap.rotate : null;
    control.scaleSnap = useSnap && mode === "scale" ? Viewer.transformSnap.scale : null;
  },

  onTransformSnapKeyDown(event) {
    if (event?.key !== "Shift") return;
    if (Viewer.shiftSnapActive) return;
    Viewer.shiftSnapActive = true;
    Viewer.applyTransformSnapFromShift();
  },

  onTransformSnapKeyUp(event) {
    if (event?.key !== "Shift") return;
    if (!Viewer.shiftSnapActive) return;
    Viewer.shiftSnapActive = false;
    Viewer.applyTransformSnapFromShift();
  },

  onTransformSnapBlur() {
    if (!Viewer.shiftSnapActive) return;
    Viewer.shiftSnapActive = false;
    Viewer.applyTransformSnapFromShift();
  },

  onViewerKeyDown(event) {
    if (!Viewer.isViewerKeyboardActive(event)) return;

    // Arrows keep orbiting during a tour; the tour has its own keys.
    if (!event.key.startsWith("Arrow") && Viewer.handleTourKey(event.key)) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }

    const isFast = event.shiftKey;
    const rotateStep = isFast ? Viewer.keyboardStep.rotateFast : Viewer.keyboardStep.rotate;
    const isPanMode = event.ctrlKey || event.metaKey;
    let handled = false;

    switch (event.key) {
      case "ArrowLeft":
        if (isPanMode) Viewer.panCameraByKeyboard(-1, 0);
        else Viewer.rotateCameraByKeyboard(-rotateStep, 0);
        handled = true;
        break;
      case "ArrowRight":
        if (isPanMode) Viewer.panCameraByKeyboard(1, 0);
        else Viewer.rotateCameraByKeyboard(rotateStep, 0);
        handled = true;
        break;
      case "ArrowUp":
        if (isPanMode) Viewer.panCameraByKeyboard(0, 1);
        else Viewer.rotateCameraByKeyboard(0, -rotateStep);
        handled = true;
        break;
      case "ArrowDown":
        if (isPanMode) Viewer.panCameraByKeyboard(0, -1);
        else Viewer.rotateCameraByKeyboard(0, rotateStep);
        handled = true;
        break;
      case "+":
      case "=":
        Viewer.zoomCameraByKeyboard(true);
        handled = true;
        break;
      case "-":
      case "_":
        Viewer.zoomCameraByKeyboard(false);
        handled = true;
        break;
      case " ":
      case "Spacebar":
        Viewer.toggleAutoRotateByKeyboard();
        handled = true;
        break;
      case "Enter":
        if (Viewer.RULER_MODE && Viewer.measurementDraft) {
          Viewer.finishMeasurementDraft();
          handled = true;
        } else if (
          Viewer.pickingMode
          && Viewer.selectedFaces?.length
          && (!Viewer.annotationDialog || Viewer.annotationDialog.hidden)
        ) {
          // Accept the selected area: same as clicking the annotate icon again.
          Viewer.openAnnotationDialog();
          handled = true;
        }
        break;
      case "Backspace":
        if (Viewer.RULER_MODE) handled = Viewer.undoMeasurementPoint();
        break;
      case "Escape":
        if (Viewer.RULER_MODE) handled = Viewer.cancelMeasurementDraft();
        else if (Viewer.pickingMode && Viewer.selectedFaces?.length) {
          Viewer.clearSelectedFaces();
          handled = true;
        }
        break;
      case "k":
      case "K":
        handled = Viewer.toggleAnimationPlayback() || Viewer.toggleTimelinePlayback();
        break;
      default:
        break;
    }

    if (handled) {
      event.preventDefault();
      event.stopPropagation();
    }
  },

  updateFullscreenButtonIcon() {
    if (core.editorToolbar) {
      if (Viewer.FULLSCREEN) {
        core.editorToolbar.classList.add("with-fullscreen");
      } else {
        core.editorToolbar.classList.remove("with-fullscreen");
      }
    }
  },

  cleanupRuntimeBindings() {
    while (this.cleanupCallbacks.length > 0) {
      const callback = this.cleanupCallbacks.pop();
      try {
        callback();
      } catch (error) {
        console.warn("Viewer cleanup callback failed:", error);
      }
    }

    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
  },

  cleanupTransientUI() {
    const manifestoForm = document.getElementById("form-manifesto");
    if (manifestoForm) {
      manifestoForm.remove();
    }
  },

  reportError(error, options = {}) {
    return reportViewerError(error, {
      consoleLabel: "Viewer error:",
      ...options,
    });
  },

  disposeMaterial(material) {
    if (!material) return;

    const materials = Array.isArray(material) ? material : [material];

    materials.forEach((entry) => {
      if (!entry || typeof entry !== "object") return;

      Object.values(entry).forEach((value) => {
        if (value && typeof value === "object" && value.isTexture === true) {
          value.dispose();
        }
      });

      entry.dispose?.();
    });
  },

  disposeObjectResources(object) {
    if (!object) return;

    const disposeNode = (node) => {
      if (!node || typeof node !== "object") return;
      node.geometry?.dispose?.();
      Viewer.disposeMaterial(node.material);
      // Gaussian splats (splats.js) hold their own GPU textures.
      if (node.userData?.isGaussianSplats) node.dispose?.();
      // A volume's 3D textures (volume.js), by then loaded.
      if (node.isMesh && node.userData?.isVolume) import("./volume.js").then(({ disposeVolume }) => disposeVolume(node));
      // An audio file's player and its blob: URL (audio.js).
      if (node.userData?.isAudio) import("./audio.js").then(({ disposeAudio }) => disposeAudio(node));
      // A 2D image's texture and shader (image2d.js).
      if (node.userData?.isImage2D) import("./image2d.js").then(({ disposeImage }) => disposeImage(node));
      // Under a shading mode (editor/shading.js) the loader's materials are
      // kept aside, not on the mesh.
      const originals = node.userData?.__shadingBaseMaterials;
      if (originals && originals[0] !== (Array.isArray(node.material) ? node.material[0] : node.material)) {
        Viewer.disposeMaterial(originals);
      }
    };

    if (Array.isArray(object)) {
      object.forEach((entry) => Viewer.disposeObjectResources(entry));
      return;
    }

    object.traverse?.((child) => disposeNode(child));
  },

  removeAndDisposeFromScene(object) {
    if (!object) return;

    if (Array.isArray(object)) {
      object.forEach((entry) => Viewer.removeAndDisposeFromScene(entry));
      return;
    }

    if (object.parent) {
      object.parent.remove(object);
    } else {
      core.scene?.remove?.(object);
    }

    Viewer.disposeObjectResources(object);
  },

  disposeFaceOverlay(entry) {
    if (!entry?.overlay) return;
    entry.overlay.removeFromParent();
    Viewer.disposeObjectResources(entry.overlay);
  },

  resetLoadedModelState() {
    // Models still loading belong to the scene being cleared (core.js).
    core.modelLoadGeneration += 1;
    Viewer.disposeAnimations();
    Viewer.disposeVariants();
    Viewer.disposePhotos();
    Viewer.disposeTimeline();
    Viewer.stopTour();
    // Rebuilt for the new model's annotations while still switched on.
    Viewer.disposeAnnotationSpread();
    Viewer.disposeAnnotationStack();
    Viewer.disposeCertaintyView();
    Viewer.disposeRakingLight();
    Viewer.disposeSunStudy();
    Viewer.disposeWeather();
    Viewer.disposeSurroundings();
    Viewer.disposeSceneSuggest();
    // The next model's materials are listed when it has loaded.
    Viewer.disposeMaterialsEditor({ keepPanel: true });
    Viewer.disposePublishCheck();
    // Spark's splat renderer (splats.js) comes back with the next splat model.
    disposeSparkRenderer(core.sparkRenderer);
    core.sparkRenderer = null;
    // The next model comes with its own materials: shown as they are.
    Viewer.shadingMode = "original";
    Viewer.updateShadingSubmenuState?.();
    Viewer.disposePointCloudControls();
    Viewer.disposeAudioControls();
    Viewer.disposeImageControls();
    // The scene's sounds come with its manifest (editor/scene-sounds.js).
    Viewer.disposeSceneSounds();
    // The table that drives the model, too (editor/live-data.js).
    Viewer.disposeLiveData();
    // What followed the scene's manifest and model (editor/live-link.js).
    Viewer.disposeLiveLink();
    Viewer.stopNarration();
    disposeTiles();
    removeImportedLights();
    removeImportedCanvases();
    Viewer.resetModelUnits();
    Viewer.resetCameraLens();
    Viewer.currentManifest = null;
    Viewer.manifestCameras = [];
    Viewer.clearSceneCameras();
    Viewer.manifestCameraPosition = null;
    document.getElementById("manifesto-camera-switch")?.remove();
    document.getElementById("manifesto-scene-switch")?.remove();
    Viewer.restoreLastPickedFace();
    Viewer.clearSelectedFaces();
    Viewer.closeAnnotationDialog();
    Viewer.annotationEntries.length = 0;
    Viewer.pendingAnnotationsXml = "";
    Viewer.clearAnnotationPOIs();
    core.transformControl?.detach?.();
    core.transformControlLight?.detach?.();
    core.transformControlLightTarget?.detach?.();
    Viewer.transformText["Transform 3D Object"] = "";
    Viewer.transformText["Transform Light"] = "";
    if (core.lightHelper) core.lightHelper.visible = false;
    Viewer.pickingMode = false;
    Viewer.RULER_MODE = false;
    Viewer.cancelClippingDrag();
    Viewer.clearClippingPlanes?.();
    Viewer.updateEditorToolbarLabels();
    Viewer.updateEditorToolbarState();

    if (core.outlineClipping) {
      Viewer.removeAndDisposeFromScene(core.outlineClipping);
      core.outlineClipping = null;
      setCore('outlineClipping', null);
    }

    if (Viewer.textMesh) {
      Viewer.removeAndDisposeFromScene(Viewer.textMesh);
      Viewer.textMesh = null;
    }

    Viewer.clearMeasurements();
    if (Viewer.ruler?.length) {
      Viewer.ruler.forEach((item) => Viewer.removeAndDisposeFromScene(item));
    }
    Viewer.ruler = [];
    Viewer.rulerObject = null;
    Viewer.textMeshDistance = null;

    if (core.mainObject?.length) {
      core.mainObject.forEach((obj) => Viewer.removeAndDisposeFromScene(obj));
      core.mainObject.length = 0;
    }

    if (Array.isArray(core.helperObjects)) core.helperObjects.length = 0;
    if (Array.isArray(core.selectedObjects)) core.selectedObjects.length = 0;
    if (Array.isArray(Viewer.helperObjects)) Viewer.helperObjects.length = 0;
    if (Array.isArray(Viewer.selectedObjects)) Viewer.selectedObjects.length = 0;
    if (Array.isArray(Viewer.selectedFaces)) Viewer.selectedFaces.length = 0;
    Viewer.selectionOverlays = [];
    Viewer.endFaceAreaSelection();
    Viewer.disposeFacePickCache();
    Viewer.updateSelectedFacesCount();
    Viewer.lastPickedFace = { id: "", object: "", faceIndex: null, overlay: null };
  },

  // The lens a model starts with. A manifest's camera (its fov, zoom, up,
  // orthographic projection), a tour or a photo may have changed it, and the
  // next model is fitted and flown to with whatever is left - switching
  // examples, it was framed through the previous one's fov.
  resetCameraLens() {
    if (!core.camera) return;
    Viewer.setCameraProjection("perspective");
    core.camera.fov = 45;
    core.camera.zoom = 1;
    core.camera.up.set(0, 1, 0);
    core.camera.updateProjectionMatrix();
  },

  // Opens or closes the credits window (sandbox.js).
  toggleCredits(show = Viewer.creditsWrapper?.hidden) {
    if (!Viewer.creditsWrapper) return;
    Viewer.creditsWrapper.hidden = !show;
    Viewer.updateEditorToolbarLabels();
    Viewer.updateEditorToolbarState();
  },

  renderFatalError(error) {
    hideAppSplash();
    const message = this.reportError(error, {
      context: "Viewer initialization failed",
      toast: false,
      consoleLabel: "Viewer initialization error:",
    });
    const container =
      this.container ||
      document.getElementById(core.CONFIG?.viewer?.container || "DFG_3DViewer") ||
      document.body;
    
    this.noticeContainer.style.bottom = "50%";
    if (!container) {
      showToast("toasts.containerNotFound", "error", { duration: 5000 });
      return;
    }

    showToast("toasts.missingFiles", "error", { duration: 5000 });
  },

  async loadRequiredJson(url) {
    let response;

    try {
      response = await fetch(url, { cache: "no-store" });
    } catch (err) {
      throw new Error(
        `Cannot access required file "${url.href}". ${err.message}`
      );
    }

    if (!response.ok) {
      const errorText = [
        `Required configuration file is missing: ${url.href} (HTTP ${response.status})`,
        'The viewer cannot start without "viewer-settings.json".',
        'Please verify that the file was copied during the build/deployment.'
      ].join('\n');
      toastHelper("missingJsonSettings", "error", { duration: 5000, url: url.href, status: response.status });
      //throw new Error(errorText);
    }

    try {
      return await response.json();
    } catch (err) {
      toastHelper("invalidJSON", "error", { duration: 5000, error: err.message });
      throw new Error(
        `File "${url.href}" contains invalid JSON. ${err.message}`
      );
    }
  },

  // viewer.lightweight / editor / sandbox / presentationMode decide how the UI
  // is built, so the AIM3D manifest configured in viewer-settings.json is
  // peeked at before that happens. This deliberately uses the *configured*
  // source type, not the build's forced one (the dev build always loads IIIF
  // models) - the manifest is the settings carrier, e.g. for the Docker
  // profiles. Any failure (no manifest, network error, invalid JSON) silently
  // keeps the viewer-settings.json values.
  async applyBootstrapSettingsFromManifest() {
    const metadata = core.CONFIG?.entity?.metadata;
    const sourceType = String(metadata?.sourceType || SOURCE).toLowerCase();
    if (sourceType !== "aim3if" || !metadata?.url) return;

    try {
      const manifest = await this.getManifestJson(metadata.url, "url");
      if (isAIM3DManifest(manifest)) {
        applyManifestBootstrapSettings(manifest, core.CONFIG);
        applyManifestSettings(manifest, core.CONFIG);
      }
    } catch (err) {
      console.warn("Could not read settings from AIM3D manifest; using viewer-settings.json.", err);
    }
  },

  async MainInit() {
    if (window.__E2E__) {
      this.ensureE2EState();
    }

    this.cleanupRuntimeBindings();
    this.cleanupTransientUI();
    this.resetLoadedModelState();

    await new Promise(r => {
      if (document.readyState !== 'loading') r();
      else document.addEventListener('DOMContentLoaded', r);
    });
    let moduleUrl = new URL(import.meta.url);
    if (moduleUrl.protocol !== 'http:' && moduleUrl.protocol !== 'https:') {
      // Some dev bundlers (Parcel's dev server, at least as of 2.16) don't
      // resolve import.meta.url to the module's real served URL when it's
      // used for a dynamically-constructed path like this one - they hand
      // back a non-fetchable placeholder (e.g. a "file:" URL) instead. Fall
      // back to the page's own URL so viewer-settings.json still resolves
      // relative to the site root, matching where every built target
      // (dist/test, dist/dev, dist/prod, dist/drupal) co-locates it with the
      // bundled module.
      moduleUrl = new URL(window.location.href);
    }
    const settingsPath = moduleUrl.pathname.includes('/assets/')
      ? '../viewer-settings.json'
      : './viewer-settings.json';

    //Setup core variables first to make them available in the loaders and utils
    initConnectivity();
    initAppEarly();
    setCore('viewEntity', this.viewEntity);
    setCore('CONFIG', this.CONFIG);
    setCore('loadedFile', this.loadedFile);
    setCore('stats', this.stats);
    setCore('guiContainer', this.guiContainer);
    setCore('gui', this.gui);
    setCore('i18nGui', this.i18nGui);
    setCore('SUPPORTED_EXTENSIONS', this.SUPPORTED_EXTENSIONS);
    setCore('SUPPORTED_ARCHIVES', this.SUPPORTED_ARCHIVES);
    setCore('enqueueStatusNotice', this.enqueueStatusNotice.bind(this));
    setCore('dismissStatusNotice', this.dismissStatusNotice.bind(this));
    setCore('updateClippingHintVisibility', this.updateClippingHintVisibility.bind(this));
    setCore('editorToolbar', this.editorToolbar);
    setCore('wireframeMode', this.wireframeMode);
    setCore('boundingBox', this.boundingBox);
    this.noticeContainer = document.createElement("div");
    this.noticeContainer.id = "viewerNoticeContainer";
    this.statusNotice = document.createElement("div");
    this.statusNotice.id = "viewerStatusNotice";
    this.statusNotice.className = "viewer-notice viewer-notice-status";
    this.statusNotice.hidden = true;
    this.statusNotice.setAttribute("role", "status");
    this.statusNotice.setAttribute("aria-live", "polite");
    this.noticeContainer.appendChild(this.statusNotice);
    // Mount early so startup errors can be shown before viewer container is resolved.
    if (!this.noticeContainer.parentNode) {
      document.body.appendChild(this.noticeContainer);
    }
    setCore("statusNotice", this.statusNotice);
    this.parseUrlOptions();
    setCore('showNotifications', this.showNotifications);
  
    this.statusNoticeQueue = [];
    this.statusNoticeActive = false;
    if (this.statusNoticeTimer) {
      clearTimeout(this.statusNoticeTimer);
      this.statusNoticeTimer = null;
    }
    if (this.urlOptions.showNotifications !== undefined && this.urlOptions.showNotifications !== null) {
      core.showNotifications = this.urlOptions.showNotifications;
    }

    core.CONFIG = await this.loadRequiredJson(new URL(settingsPath, moduleUrl));
    log.debug("viewer-settings.json", core.CONFIG.viewer);
    initErrorTracking();

    if (Object.keys(core.CONFIG).length === 0) {
      core.CONFIG = {
        mainUrl: "https://dfg-repository.wisski.cloud",
        baseNamespace: "https://dfg-repository.wisski.cloud",
        metadataUrl: "https://dfg-repository.wisski.cloud",
        api: {
          thumbnailUploadEndpoint: "/api/editor/upload-thumbnail",
        },
        baseModulePath: "/modules/dfg_3dviewer-main/viewer",
        entity: {
          bundle: "bd3d7baa74856d141bcff7b4193fa128",
          fieldDf: "field_df",
          exportViewer: "field_df",
          idUri: "/wisski/navigate/(.*)/view",
          viewEntityPath: "/wisski/navigate/",
          attributeId: "wisski_id",
          metadata: {
            source: "IIIF",
          },
        },
        viewer: {
          container: "DFG_3DViewer",
          fileUpload: "fbf95bddee5160d515b982b3fd2e05f7",
          fileName: "faa602a0be629324806aef22892cdbe5",
          imageGeneration: "f605dc6b727a1099b9e52b3ccbdf5673",
          presentationMode: "false",
          sandboxMode: "false",
          lightweight: 0,
          scaleContainer: {
            x: 0.85,
            y: 1.4,
          },
          editor: true,
          gallery: {
            build: true,
            container: "block-bootstrap5-content",
            imageClass: "field--name-fd6a974b7120d422c7b21b5f1f2315d9",
            imageId: "",
            buildFake: false,
            testImages: [],
          },
          background:
            "radial-gradient(circle, #ffffff 0%, #999999 100%)",
          performanceMode: {
            Performance: "high-performance",
          },
          editorToolbar: {
            enabled: true,
            position: {
              x: 0,
              y: 0
            }
          },
          measurement: {
            modelUnitInMeters: 1,
          }
        },
      };
    }

    await this.applyBootstrapSettingsFromManifest();
    // The deployment's look (title, favicon, colours, stylesheet) before the
    // UI is built; the logo and thumbnails read it later (branding.js).
    applyBranding(core.CONFIG);
    // The app build's own settings first: remote.js reads hasFeature() for
    // the repository address.
    initAppSettings();
    initRemote();

    this.isLightweight = Boolean(core.CONFIG.viewer.lightweight);
    setCore('isLightweight', this.isLightweight);
  
    this.EDITOR = Boolean(core.CONFIG.viewer.editor);
    setCore('EDITOR', this.EDITOR);

    const presentationModeFromConfig = this.parseBooleanParam(core.CONFIG.viewer.presentationMode);
    const presentationModeFromUrl = this.urlOptions?.presentationMode;
    this.PRESENTATION_MODE = typeof presentationModeFromUrl === "boolean"
      ? presentationModeFromUrl
      : (presentationModeFromConfig ?? Boolean(core.CONFIG.viewer.presentationMode));
    setCore('PRESENTATION_MODE', this.PRESENTATION_MODE);

    const sandboxModeFromConfig = this.parseBooleanParam(core.CONFIG.viewer.sandboxMode);
    const sandboxModeFromUrl = this.urlOptions?.sandboxMode;
    this.SANDBOX_MODE = typeof sandboxModeFromUrl === "boolean"
      ? sandboxModeFromUrl
      : (sandboxModeFromConfig ?? Boolean(core.CONFIG.viewer.sandboxMode));
    setCore('SANDBOX_MODE', this.SANDBOX_MODE);
    if (BUILD === "dev" && SOURCE) {
      core.CONFIG.entity.metadata.sourceType = SOURCE;
    } else if (!core.CONFIG.entity.metadata.sourceType) {
      core.CONFIG.entity.metadata.sourceType = SOURCE;
    }

    const modes = [this.PRESENTATION_MODE && "presentation", this.SANDBOX_MODE && "sandbox"].filter(Boolean);
    printBanner({
      name: "AIM 3D-Viewer",
      edition: [this.isLightweight ? "lightweight" : "full", ...modes].join(" + "),
      version: `three.js r${THREE.REVISION}`,
      details: {
        build: [BUILD, BUILD_ID].filter(Boolean).join(" ") || "source",
        "presentation mode": this.PRESENTATION_MODE ? "on" : "off",
        "sandbox mode": this.SANDBOX_MODE ? "on" : "off",
        "metadata source": core.CONFIG.entity.metadata.sourceType || "(none)",
        "env subdir": envSubDir,
      },
    });

    this.container = document.getElementById(core.CONFIG.viewer.container);

    if (!this.container) {
      document.body.appendChild(this.noticeContainer);
      this.noticeContainer.style.bottom = "50%";
      showToast("toasts.containerNotFound", "error", { duration: 5000 });
      return;
    }
    setCore('container', this.container);
    document.body.classList.toggle("viewer-embed-page", this.isEmbedMode());
    // viewer.fillViewport (default on): on the standalone page the viewer
    // takes all the height the header and gallery leave (main.css).
    document.body.classList.toggle(
      "viewer-fill-viewport",
      this.parseBooleanParam(core.CONFIG.viewer.fillViewport) ?? true
    );

    core.container?.appendChild(this.noticeContainer);
    setCore("noticeContainer", this.noticeContainer);
    
    this.currentLanguage = this.getStoredLanguage();
    setCore('currentLanguage', this.currentLanguage);
    // viewer.intro (viewer/intro-overlay.js): the intro over the standalone
    // page (and in the app build), while the viewer starts and loads the
    // intro's model underneath (introShown: below, the model picked).
    this.introShown = showIntroOverlay(core.CONFIG.viewer.intro, {
      standalone: document.body.classList.contains("viewer-standalone-page")
        && !this.isEmbedMode() && BUILD !== "drupal",
      lang: this.currentLanguage,
    });
    // The intro's own language switch: the viewer underneath follows it.
    window.addEventListener("explora4d-intro-language", (event) => {
      const lang = event.detail?.lang;
      if (!["pl", "en", "de"].includes(lang) || lang === core.currentLanguage) return;
      if (this.languageModeDropdown) {
        this.selectLanguage(lang);
      } else {
        this.currentLanguage = lang;
        setCore("currentLanguage", lang);
      }
    });

    if (this.urlOptions.model) {
      setModelAttribute(this.container, this.urlOptions.model);
    }
    if (this.shouldIgnoreLegacyEmbedDefaultModel()) {
      this.container.removeAttribute("3d");
    }

    this.scrollTop = window.scrollY || document.documentElement.scrollTop;
    this.rect = core.container.getBoundingClientRect();
    this.baseContainerRect = { width: this.rect.width, height: this.rect.height };
    const e2eModel = this.getE2EModelOverride();
    if (e2eModel) {
      setModelAttribute(core.container, e2eModel);
    }

    this.fileObject.originalPath = this.normalizeFileUrl(core.container.getAttribute("3d"));
    setCore('fileObject', this.fileObject);
    if (this.urlOptions.scale !== undefined && this.urlOptions.scale !== null) {
      core.CONFIG.viewer.scaleContainer.x = this.urlOptions.scale.x;
      core.CONFIG.viewer.scaleContainer.y = this.urlOptions.scale.y;
    }
    core.CONFIG.viewer.canvasDimensions = {
      x: this.rect.width * Number(core.CONFIG.viewer.scaleContainer.x),
      y: this.rect.height * Number(core.CONFIG.viewer.scaleContainer.y),
    };
    this.bottomLineGUI = core.CONFIG.viewer.canvasDimensions.y - 85;
    setCore('bottomLineGUI', this.bottomLineGUI);

    if (core.isLightweight) {
      core.CONFIG.viewer.lightweight = core.container.getAttribute("proxy");
    }
    var elementsURL = window.location.pathname;
    elementsURL = elementsURL.match(core.CONFIG.entity.idUri);
    if (elementsURL !== null) {
      core.CONFIG.entity.id = elementsURL[1];
    } else {
      if (this.urlOptions.id) {
        core.CONFIG.entity.id = this.urlOptions.id;
      }
    }
    if (core.CONFIG.entity.id) {
      core.container.setAttribute(core.CONFIG.entity.attributeId, core.CONFIG.entity.id);
      log.debug("Entity ID:", core.CONFIG.entity.id);
    }

    // Initialize clipping planes at startup
    this.core = initClippingPlanes();
    setCore('EXIT_CODE', this.EXIT_CODE);
    // Initialize objectsConfig in core
    setCore('objectsConfig', objectsConfig);
    setCore('outlineClipping', outlineClipping);
    core.objectsConfig.setupIndex = core.objectsConfig.index = 0;

    this.cameraTween = new TWEEN.Tween();
    setCore('cameraTween', this.cameraTween);

    this.targetTween = new TWEEN.Tween();
    setCore('targetTween', this.targetTween);

    core.container.classList.add("mainContainer");
    Viewer.setupWindowControls(core.container);

    if (core.container.hasAttribute("basePath")) {
      core.CONFIG.baseModulePath = core.container.getAttribute("basePath");
    }

    this.setModelPaths();

    core.CONFIG.viewer.exportPath = "/api/editor/xml-export/";    
    this.loadedFile = `${core.fileObject.basename}.${core.fileObject.extension}`;

    if (!core.PRESENTATION_MODE) {
      this.handHint = document.createElement("div");
      this.handHint.id = "handHint";
      this.handHint.hidden = true;
      core.container.appendChild(this.handHint);
      setCore('handHint', this.handHint);

      this.pickingHint = document.createElement("div");
      this.pickingHint.id = "pickingHint";
      this.pickingHint.className = "viewer-notice viewer-notice-hint";
      this.pickingHint.textContent = t("hints.picking", "Click a face, Ctrl + click to add more, Shift + drag to select an area");
      this.pickingHint.hidden = true;
      this.noticeContainer.appendChild(this.pickingHint);
      setCore("pickingHint", this.pickingHint);

      this.clippingHint = document.createElement("div");
      this.clippingHint.id = "clippingHint";
      this.clippingHint.className = "viewer-notice viewer-notice-hint";
      this.clippingHint.textContent = "Drag active clipping plane helper to adjust cut";
      this.clippingHint.hidden = true;
      this.noticeContainer.appendChild(this.clippingHint);
      setCore("clippingHint", this.clippingHint);

      core.guiContainer = document.createElement("div");
      core.guiContainer.id = "guiContainer";
      core.guiContainer.className = "guiContainer";
      core.guiContainer.hidden = core.SANDBOX_MODE === true;
      core.container.appendChild(core.guiContainer);

      core.gui  = new GUI({ container: core.guiContainer, width: 300, autoPlace: false, injectStyles: true });
      core.gui.domElement.style.visibility = "hidden";

      this.metadataContainer = document.createElement("div");
      this.metadataContainer.setAttribute("id", "metadata-container");
      this.metadataContainer.style.top = -this.metadataContainer.getBoundingClientRect().top + "px";
      if (this.urlOptions.hideMetadata) {
        this.metadataContainer.style.display = "none";
      }
      setCore('metadataContainer', this.metadataContainer);
      setCore('colors', this.colors);
      setCore("planeHelpers", this.planeHelpers);    
      setCore("planeParams", this.planeParams);
      setCore('materialProperties', this.materialProperties);
      setCore('materialsPropertiesText', this.materialsPropertiesText);
      setCore('intensity', this.intensity);
      setCore('environmentMapEnabled', this.environmentMapEnabled);
      setCore('environmentMapIntensity', this.environmentMapIntensity);
      setCore('environmentMapPreset', this.environmentMapPreset);
      this.clippingPlanes = this.core;
      setCore("clippingPlanes", this.clippingPlanes);
      setCore('helperObjects', this.helperObjects);
      setCore('lightHelper', this.lightHelper);
      setCore('selectedObjects', this.selectedObjects);
      core.showNotifications = true;
    }

    this.spinnerContainer = document.createElement("div");
    this.spinnerContainer.id = "spinnerContainer";
    this.spinnerElement = document.createElement("div");
    this.spinnerElement.id = "spinner";
    this.spinnerContainer.appendChild(this.spinnerElement);
    core.container.appendChild(this.spinnerContainer);

    this.circle = this.createModelLoadingProgress(this.spinnerElement);
    setCore('circle', this.circle);
    if (!core.PRESENTATION_MODE) {
      this.loadingLog = this.createLoadingLog();
      setCore('loadingLog', this.loadingLog);
    }
    this.rect = core.container.getBoundingClientRect();

    this.clock = new THREE.Timer();
    // Ignore the time spent in a hidden tab instead of jumping animations forward.
    this.clock.connect?.(document);

    Viewer.init();
    if (!core.PRESENTATION_MODE) {
      Viewer.prepareStats();
    }
    localStorage.setItem("viewerHintSeen", "0");
    
    this.updateSize();
    /*if (core.CONFIG.entity?.metadata?.source != null) {
      await Viewer.mainLoadModel();
    }*/
    Viewer.animate();
    // Shows the VR / AR button once the browser says it can.
    Viewer.checkXRSupport();
  },

  normalizeDrupalFilesPath(path) {
    return normalizeDrupalFilesPath(path);
  },

  normalizeArchiveModelPath(path) {
    return normalizeArchiveModelPath(path);
  },

  setModelPaths() {
    return setModelPaths(this);
  },

  disableInteractionHint() {
    return disableInteractionHint(this);
  },

  addTextWatermark(_text, _scale) {
    return addTextWatermark(this, _text, _scale);
  },

  addTextPoint(_text, _scale, _point) {
    return addTextPoint(this, _text, _scale, _point);
  },

  selectObjectHierarchy(_id) {
    return selectObjectHierarchy(this, _id);
  },

  recreateBoundingBox(object) {
    return recreateBoundingBox(object);
  },

  normalizeFileUrl(rawUrl) {
    return normalizeFileUrl(this, rawUrl);
  },

  // The intro shown again (Help > Intro): its model, loading while it plays,
  // unless it is open already. Through the example picker, which loads it
  // and remembers it as the last one.
  openIntroModel() {
    const url = introModelUrl(core.CONFIG.viewer?.intro);
    const select = document.getElementById("example-model-select");
    if (!url || !select) return false;
    const key = (value) => String(value || "").replace(/^\.?\//, "");
    if (key(core.autoPath) === key(url) && key(select.value) === key(url)) return false;
    selectExampleModel(select, url);
    if (!select.value) return false;
    select.dispatchEvent(new Event("change"));
    return true;
  },

  shouldIgnoreLegacyEmbedDefaultModel() {
    return shouldIgnoreLegacyEmbedDefaultModel(this);
  },

  buildGallery() {
    return buildGallery(this);
  },

  renderModelGalleryImages(imageUrls) {
    return renderModelGalleryImages(this, imageUrls);
  },

  // The example list (example-models.js) is fetched again - so a new
  // example needs no new release of the app - at start, when the select
  // opens (at most once a minute), when the app comes back to the
  // foreground and when the network returns. The options change only when
  // the list did.
  watchExampleModelList(select) {
    let lastFetch = 0;
    const refresh = async ({ force = false } = {}) => {
      if (!force && Date.now() - lastFetch < EXAMPLE_MODELS_REFRESH_MS) return;
      lastFetch = Date.now();
      const { updated } = await refreshExampleModels();
      if (updated) renderExampleModelOptions(select);
    };
    refresh({ force: true });
    this.bindEventListener(select, "pointerdown", () => refresh());
    this.bindEventListener(select, "focus", () => refresh());
    this.bindEventListener(document, "visibilitychange", () => {
      if (document.visibilityState === "visible") refresh();
    });
    this.addCleanup(onConnectivityChange((online) => {
      // Online-only examples are enabled again, or disabled.
      renderExampleModelOptions(select);
      if (online) refresh({ force: true });
    }));
  },

  // Mirrors the static #example-model-picker markup in this repo's own
  // index.html, for pages (Drupal/WissKI, etc.) that embed the viewer
  // without that markup - see the forceLocalPreview handling above.
  createExampleModelPicker() {
    const picker = document.createElement("div");
    picker.id = "example-model-picker";

    // The scenes (example manifests), the main content: first in the row.
    const browseManifests = document.createElement("button");
    browseManifests.type = "button";
    browseManifests.id = "browseManifestsButton";
    picker.appendChild(browseManifests);

    const label = document.createElement("label");
    label.setAttribute("for", "example-model-select");
    label.textContent = "Models";
    picker.appendChild(label);

    const select = document.createElement("select");
    select.id = "example-model-select";
    // The closed select shows the chosen name through <selectedcontent>,
    // cut to one line (external-sources.css). Browsers without customizable
    // selects ignore the button.
    const selectButton = document.createElement("button");
    selectButton.appendChild(document.createElement("selectedcontent"));
    select.appendChild(selectButton);
    // The options come from the example list (example-models.js).
    renderExampleModelOptions(select);
    picker.appendChild(select);

    const themeToggle = document.createElement("button");
    themeToggle.type = "button";
    themeToggle.id = "example-theme-toggle";
    themeToggle.title = "Toggle dark mode";
    themeToggle.textContent = "🌙";
    picker.appendChild(themeToggle);

    const uploadModel = document.createElement("button");
    uploadModel.type = "button";
    uploadModel.id = "uploadModel";
    picker.appendChild(uploadModel);

    const browseModels = document.createElement("button");
    browseModels.type = "button";
    browseModels.id = "browseModelsButton";
    picker.appendChild(browseModels);

    const openLocalFile = document.createElement("button");
    openLocalFile.type = "button";
    openLocalFile.id = "openLocalFileButton";
    picker.appendChild(openLocalFile);

    return picker;
  },

  // The row above the viewer (#viewer-page-header): the example picker on
  // the left, the account area (sign-in, user management) on the right.
  // Mirrors the static markup of index.html, like createExampleModelPicker().
  createViewerPageHeader() {
    const header = document.createElement("div");
    header.id = "viewer-page-header";
    header.appendChild(Viewer.createExampleModelPicker());

    const accountBar = document.createElement("div");
    accountBar.id = "viewer-account-bar";
    ["loginButton", "manageUsersButton"].forEach((id) => {
      const button = document.createElement("button");
      button.type = "button";
      button.id = id;
      button.hidden = true;
      accountBar.appendChild(button);
    });
    header.appendChild(accountBar);
    return header;
  },

  toHexColor(input) {
    return toHexColor(input);
  },

  toThreeColor(input) {
    return toThreeColor(input);
  },

  // Drupal's file field (the viewer's field formatter) is given room for the
  // canvas, from its own top (a label above the viewer is in it too) to the
  // canvas's bottom, plus 10% as it always had. Not when it is the
  // container's own parent - one value, the label hidden (Olivero): the
  // container is 100% of its height, the canvas the container's, so each
  // resize made all three 10% taller, without end. When the page sized the
  // viewer (Drupal's "Viewer height": a .viewer-wrapper with its own
  // height), the field keeps its own height unless the canvas is taller
  // (a height factor above 1), then just reaches the canvas's bottom.
  // Where no field can be sized (that parent, or a theme without the field
  // classes, Stark), a canvas taller than the viewer's box gets room below
  // it as the box's bottom margin, which no height depends on - on a Drupal
  // page.
  syncFileFieldHeight(canvasHeight) {
    const container = core.container;
    if (!container || !Number.isFinite(canvasHeight)) return;
    const wrapper = core.viewerWrapper;
    const field = this.fileElement?.[0];
    const sized = !!(wrapper && wrapper !== field && wrapper.style.height);
    const box = sized ? wrapper : container;
    box.style.removeProperty("margin-bottom");

    if (field && field !== container.parentElement && field.contains(container)) {
      if (sized && canvasHeight <= wrapper.getBoundingClientRect().height + 1) {
        field.style.removeProperty("height");
        return;
      }
      const above = Math.max(0, container.getBoundingClientRect().top - field.getBoundingClientRect().top);
      field.style.height = `${above + canvasHeight * (sized ? 1 : 1.1)}px`;
      return;
    }
    if (field && field === container.parentElement) field.style.removeProperty("height");

    // On a Drupal page only (the module's library brings Drupal): the
    // standalone viewer's pages lay the viewer out themselves.
    if (!globalThis.Drupal) return;
    const overflow = canvasHeight - box.getBoundingClientRect().height;
    if (overflow > 1) box.style.marginBottom = `${Math.ceil(overflow)}px`;
  },

  getWrapperSize() {
    return getWrapperSize(this);
  },

  /* picking and measurement moved to viewer/editor modules */
  updateSize() {
    const isFullscreen = !!document.fullscreenElement;
    Viewer.FULLSCREEN = isFullscreen;

    if (
      !core.mainCanvas ||
      !Viewer.fullscreenMode ||
      !core.guiContainer
    ) {
      return;
    }

    let widthCSS;
    let heightCSS;

    const hasWindowControls = core.container.classList.contains("viewer-window-controls-enabled");
    if (hasWindowControls && !isFullscreen) Viewer.syncWindowFlowSpace?.();
    const isManuallyResized = !!Viewer.manuallyResized;
    let scale = { x: 1, y: 1 };

    const rect = hasWindowControls
      ? core.container.getBoundingClientRect()
      : Viewer.getWrapperSize();

    if (isFullscreen) {
      widthCSS = window.innerWidth;
      heightCSS = window.innerHeight;
    } else {
      if (!isManuallyResized) {
        scale = {
          x: Number(
            core.CONFIG.viewer.scaleContainer?.x || 1
          ),
          y: Number(
            core.CONFIG.viewer.scaleContainer?.y || 1
          ),
        };
      }

      widthCSS = rect.width || 800;
      heightCSS = rect.height || 600;
    }

    // final visual size
    const effectiveWidth = widthCSS * scale.x;
    const effectiveHeight = heightCSS * scale.y;

    // CSS size only
    core.mainCanvas.style.width = `${effectiveWidth}px`;
    core.mainCanvas.style.height = `${effectiveHeight}px`;

    const canvasRect = core.mainCanvas.getBoundingClientRect();
    const parentRect = core.container.getBoundingClientRect();

    const bottom = parentRect.bottom - canvasRect.bottom + 12 || 24;
    // The menus (ui/menu-toolbar.js) place themselves from the canvas's
    // bottom edge: a phone's tab bar stands right on it.
    const placeToolbar = () => {
      if (!core.editorToolbar) return;
      if (core.editorToolbar.classList.contains("viewer-menus")) {
        core.editorToolbar.style.bottom = "";
        core.editorToolbar.style.setProperty("--viewer-canvas-bottom", `${bottom - 12}px`);
      } else {
        core.editorToolbar.style.bottom = `${bottom}px`;
      }
    };

    if (isFullscreen) {
      core.mainCanvas.style.width = "100vw";
      // dvh: the visible height, below a mobile browser's address bar.
      core.mainCanvas.style.height = "100dvh";
      placeToolbar();
    } else {
      placeToolbar();
    }

    core.guiContainer.style.right = (-core.guiContainer.getBoundingClientRect().width + 10) + 'px !important';

    // metadata overlay
    if (core.metadataContainer) {
      core.metadataContainer.style.width = "100%";
      core.metadataContainer.style.height = "100%";
    }

    // optional wrapper sync
    Viewer.syncFileFieldHeight(effectiveHeight);

    // camera
    if (core.camera.isOrthographicCamera) {
      this.updateOrthoFrustum(
        core.camera,
        effectiveWidth,
        effectiveHeight
      );
    } else {
      core.camera.aspect =
        effectiveWidth / effectiveHeight;

      core.camera.updateProjectionMatrix();
    }

    // renderer: at the render quality's pixel ratio (editor/performance.js)
    core.renderer.setPixelRatio(Viewer.getRenderPixelRatio?.() ?? (window.devicePixelRatio || 1));

    core.renderer.setSize( effectiveWidth, effectiveHeight, false);

    // action menu
    if (Viewer.actionMenu) {
      if (
        Viewer.actionMenu.classList.contains(
          "viewer-action-menu_in-toolbar"
        )
      ) {
        Viewer.actionMenu.style.top = "";
        Viewer.actionMenu.style.right = "";
        Viewer.actionMenu.style.bottom = "";
      } else {
        const menuMargin = 16;

        const toggleSize =
          Viewer.actionMenu
            .querySelector(
              ".viewer-action-menu_toggle"
            )
            ?.getBoundingClientRect().height || 45;

        Viewer.actionMenu.style.top =
          `${effectiveHeight - toggleSize - menuMargin}px`;

        Viewer.actionMenu.style.right =
          `${menuMargin}px`;

        Viewer.actionMenu.style.bottom = "auto";
      }
    }

    // hand hint
    placeHandHint();

    core.controls?.update();

    core.CONFIG.viewer.canvasDimensions = {
      x: effectiveWidth,
      y: effectiveHeight,
    };
  },


  async toggleFullscreen() {
    Viewer.closeActionMenu();
    try {
      if (!document.fullscreenElement) {
        await core.container.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
      Viewer.syncEditorToolbarFullscreenHost();
      Viewer.updateSize();
      Viewer.updateFullscreenButtonIcon();
      Viewer.updateEditorToolbarLabels();
      Viewer.updateEditorToolbarState();
    } catch (err) {
      Viewer.reportError(err, {
        context: "Fullscreen error",
        toast: false,
        e2e: false,
      });
    }
  },

  // The hand hint above the toolbar (editor-toolbar.js), for viewer-utils.js.
  placeHandHint() {
    placeHandHint();
  },

  onFullscreenChange () {
    Viewer.syncEditorToolbarFullscreenHost();

    // Layout (ESC + click)
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        Viewer.updateSize();
        Viewer.updateEditorToolbarLabels();
        Viewer.updateEditorToolbarState();
        // The toolbar moves (in the app, above the ad banner): so do toasts.
        syncNoticeAboveToolbar();
      });
    });

    Viewer.updateFullscreenButtonIcon();
    Viewer.closeActionMenu();
  },

  exitFullscreenHandler() {
    var fullscreenElement =
      document.fullscreenElement ||
      document.mozFullScreenElement ||
      document.webkitFullscreenElement;
    var fullscreenElement2 =
      document.webkitIsFullScreen &&
      document.mozFullScreen &&
      document.msFullscreenElement;
    if (
      !fullscreenElement &&
      typeof (fullscreenElement2 === undefined) &&
      Viewer.FULLSCREEN
    ) {
      fullscreen();
    }
  },

  updateHandAnimation: (time) => {
    const g = core.GESTURE;
    if (!g) return;
  
    if (!g.active || !g.baseAngle || !g.target) return;

    const t = (time - g.startTime) / 1000;
    // Returning users (showInteractionHint): done after maxCycles sweeps,
    // back where it started.
    if (g.maxCycles && t >= g.maxCycles * g.period) {
      Viewer.stopGesture();
      core.handHint?.classList.remove("hand-drag-animate");
      return;
    }
    const s = Math.sin((t / core.GESTURE.period) * Math.PI * 2);

    // EASE-IN (smoothstep)
    const ei = Math.min(t / g.easeInTime, 1);
    const ease = ei * ei * (3 - 2 * ei); // smoothstep(0..1)

    // A 2D image: zoomed in and out a little, the hand still in the middle
    // and growing with it - not swept sideways, not turned (an orbit would
    // tilt the flat picture into perspective).
    if (g.zoom) {
      core.handHint?.style.setProperty('--hand-x', '0px');
      core.handHint?.style.setProperty('--hand-scale', `${1 + s * HAND_ZOOM_SCALE}`);
      updateHandHintContrast(time);
      // Nearer as the hand grows: the image under it a little bigger.
      const factor = 1 - s * g.zoomAmount * ease;
      core.camera.position.copy(g.basePosition).sub(g.target).multiplyScalar(factor).add(g.target);
      // The target held too: what is left of a drag's damping would move it
      // away from the camera's line and tilt the picture.
      core.controls?.target.copy(g.target);
      return;
    }

    // hand icon
    core.handHint?.style.setProperty(
      '--hand-x',
      `${s * core.GESTURE.handPx}px`
    );
    core.handHint?.style.setProperty('--hand-scale', '1');
    // light over dark, dark over light
    updateHandHintContrast(time);

    // camera - orbit
    const sph = g.baseAngle.clone();
    sph.theta = g.baseAngle.theta + s * core.GESTURE.orbitAngle * ease;


    core.camera.position
      .setFromSpherical(sph)
      .add(g.target);

    core.camera.lookAt(g.target);
  },

  startGesture: (time) => {
    const g = core.GESTURE;
    if (!g) return;
    if (g.active) return;

    g.rotate = true;
    g.startTime = time;
    g.active = true;

    g.target = core.controls.target.clone();

    g.baseAngle = new THREE.Spherical().setFromVector3(
      core.camera.position.clone().sub(g.target)
    );
    // A 2D image (editor/image-panel.js): zoomed a little, not orbited.
    g.zoom = Boolean(Viewer.imageState);
    g.zoomAmount = HAND_ZOOM_AMOUNT;
    g.basePosition = core.camera.position.clone();

    core.controls.enabled = false;
  },

  stopGesture: () => {
    if (!core.handHint) return;
    const g = core.GESTURE;
    if (!g) return;
    if (!g.active) return;
    g.rotate = false;
    g.active = false;

    core.controls.target.copy(g.target);

    core.controls.object.position.copy(core.camera.position);
    core.controls.update();
    core.controls.enabled = true;

    g.baseAngle = null;
    g.target = null;
    g.zoom = false;
    g.basePosition = null;
    core.handHint.hidden = true;
    core.GESTURE.active = false;
  },

  animate: (time) => {
    // In VR or AR the session gives the frames (editor/webxr.js).
    if (!core.renderer?.xr?.isPresenting && !Viewer.xr?.session) requestAnimationFrame(Viewer.animate);
    // The frame rate, for the render quality hint (editor/performance.js).
    Viewer.samplePerformance(time);
    // THREE.Timer only advances on update(); without it getDelta() stays 0.
    Viewer.clock.update(time);
    const delta = Viewer.clock.getDelta();

    if (!core.PRESENTATION_MODE) {

      // =========================
      // GESTURE LIFECYCLE
      // =========================
      const canGesture =
        !window.__E2E__ &&
        !core.handHint?.hidden;

      if (canGesture && core.GESTURE?.rotate && !core.GESTURE?.active ) {
        Viewer.startGesture(time);
      }

      if (core.GESTURE?.active && (!core.GESTURE?.rotate || !canGesture)) {
        Viewer.stopGesture();
      }

      // =========================
      // GESTURE UPDATE
      // =========================
      Viewer.updateHandAnimation(time);

      if (!Viewer.xr?.session) core.controls?.update();

      if (Viewer.textMesh !== null) {
        Viewer.textMesh.lookAt(core.camera.position);
      }

      if (Viewer.ruler?.length) {
        Viewer.ruler.forEach((rulerObject) => {
          rulerObject?.traverse?.((child) => {
            if (child?.userData?.isDistanceLabel === true) {
              child.lookAt(core.camera.position);
            }
          });
        });
      }
      Viewer.updateAnnotationPOITooltipPosition();
      Viewer.updateMeasurementLabels();
    }
    // In VR or AR the headset moves the camera, not the orbit controls.
    if ((!core.GESTURE?.active || core.PRESENTATION_MODE) && !Viewer.xr?.session) {
      core.controls?.update();
    }

    if ((core.PRESENTATION_MODE ||core.handHint?.hidden) && !core.GESTURE?.active) {
      core.cameraTween?.update(time);
      core.targetTween?.update(time);
    }

    // =========================
    // LOOP UPDATE
    // =========================
    
    Viewer.updateTour(time);
    Viewer.updatePhotoOverlay(time);
    Viewer.updateRakingLight(delta);
    Viewer.updateLightMarkers();
    Viewer.updateSceneCameraFlight(time);
    Viewer.updateCameraMarkers();
    Viewer.updateSunStudy(delta);
    Viewer.updateWeather(delta);
    Viewer.updateSurroundings(delta);
    Viewer.updateTimeline(delta);
    Viewer.updateAudio();
    Viewer.updateSceneSounds(delta);
    Viewer.updateLiveData(delta);
    Viewer.updateLiveLink(delta);
    Viewer.updateImageView();
    Viewer.updateAnnotationSpread();
    Viewer.updateAnnotationStack();
    updateTiles();

    if (Viewer.mixer) {
      Viewer.mixer.update(delta);
      Viewer.updateAnimationTimeline();
    }
    updateGround();

    // The model in the middle of what a phone's settings sheet leaves seen.
    applySceneInset(delta);
    // The comparison view (editor/compare.js) draws its two sides itself.
    if (!Viewer.renderCompareFrame(renderFrame)) renderFrame();
    Viewer.renderViewHelper(delta);
    core.stats?.update();
  },

  onDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  },

  showSandboxGuiAfterModelLoad() {
    if (!core.guiContainer) return;

    core.guiContainer.hidden = false;

    const updateAfterLayout = () => {
      Viewer.updateSize();
      requestAnimationFrame(() => Viewer.updateSize());
    };

    requestAnimationFrame(updateAfterLayout);
  },

  async onDrop(e) {
    e.preventDefault();

    // Dropped folders too: their files named by their paths, so a model
    // finds the textures it names beside it (local-resources.js).
    const files = await filesFromDataTransfer(e.dataTransfer);

    if (!files || files.length === 0) {
      return;
    }

    await Viewer.openDroppedFiles([...files]);
  },

  // Files dropped on the viewer or picked in the sandbox notice
  // (ui/sandbox-formats.js): several images at once are a set to browse
  // (image2d.js); GLB/glTF files take the textures and buffers they name
  // from the files given with them (withDroppedResources), several of them
  // one model of as many parts (openModelsAsParts); anything else opens the
  // model among them (the first file when none is).
  async openDroppedFiles(files) {
    if (!files?.length) return false;
    const all = [...files];
    const images = imageSet(all);
    if (all.length > 1 && images.length === all.length) {
      return Viewer.openImageSet(images);
    }
    const models = all.filter((file) => isGltfModel(file.name) && !/(^|\/)(__MACOSX\/|\.)/.test(file.name));
    if (models.length) {
      const whole = await Viewer.withDroppedResources(models, all);
      return whole.length > 1 ? Viewer.openModelsAsParts(whole) : Viewer.openLocalFile(whole[0]);
    }
    return Viewer.openLocalFile(all.length > 1 ? findMainModelFile(all) || all[0] : all[0]);
  },

  withDroppedResources(models, files) {
    return withDroppedResources(models, files);
  },

  // Several models opened together - the halves of a building saved apart,
  // its storeys - as the parts of one .one4d (one/one-parts.js), written in
  // memory and opened like any: each part keeps its own coordinates, and
  // Save as .one4d (or to the repository) keeps them as parts, with a light
  // first level each.
  async openModelsAsParts(files) {
    const { partsContainer } = await import("./one/one-parts.js");
    const { bytes, name } = await partsContainer(files);
    toastHelper("modelPartsOpened", "info", { count: files.length });
    return Viewer.openLocalFile(new File([bytes], name, { type: "model/vnd.one4d+zip" }));
  },

  // Images from the device as one set, in natural name order (dropped
  // together, or picked together in a file dialog).
  async openImageSet(files) {
    const images = imageSet([...files]);
    if (!images.length) return false;
    clearExampleModelSelection();
    Viewer.shownModelUrl = null;
    core.archiveFiles = images;
    core.archiveImageMode = "set";
    try {
      await loadDroppedModel(images[0]);
      return true;
    } catch (_error) {
      return false;
    }
  },

  // A model (or .zip with a model and its textures) from the user's device -
  // dropped on the viewer, or picked in the library panel. Resolves to
  // whether it loaded.
  async openLocalFile(file) {
    const extension = modelExtension(file.name);

    // JSON also names the old Three.js geometry format. A manifest must be
    // recognized from its contents first, or it reaches that geometry loader
    // and fails there. This intentionally leaves arbitrary JSON (including
    // actual geometry) on the existing model-loading route.
    if (extension === "json") {
      let manifest;
      try {
        manifest = JSON.parse(await file.text());
      } catch (_error) {
        // Keep the established loader's parse error for non-manifest JSON.
      }
      const manifestType = localManifestType(manifest);
      if (manifestType) {
        clearExampleModelSelection();
        Viewer.shownModelUrl = null;
        try {
          // A File has no usable URL to resolve relative resources from, so
          // resolve them as text manifests have always done: from this page.
          await Viewer.setupManifesto(JSON.stringify(manifest), "text", manifestType, {
            baseUrl: window.location.href,
          });
          if (core.SANDBOX_MODE) {
            Viewer.showSandboxGuiAfterModelLoad();
            Viewer.dismissStatusNotice("sandbox-drop-model");
          }
          return true;
        } catch (error) {
          Viewer.reportError(error, { context: "Error loading local manifest" });
          return false;
        }
      }
    }

    // Not one of the examples: the select says so. Nor on the web: nothing
    // to embed.
    if (core.SUPPORTED_EXTENSIONS.includes(extension) || Viewer.SUPPORTED_ARCHIVES.includes(extension)) {
      clearExampleModelSelection();
      Viewer.shownModelUrl = null;
    }

    if (core.SUPPORTED_EXTENSIONS.includes(extension)) {
      try {
        await loadDroppedModel(file);
        return true;
      } catch (_error) {
        // Already reported to the user by the loader.
        return false;
      }
    }

    if (Viewer.SUPPORTED_ARCHIVES.includes(extension)) {
      return loadDroppedArchive(file);
    }

    // A DICOM file without an extension (IM0001...).
    if (await isDicomFile(file)) {
      clearExampleModelSelection();
      Viewer.shownModelUrl = null;
      try {
        await loadDroppedModel(file, "dcm");
        return true;
      } catch (_error) {
        return false;
      }
    }

    toastHelper("unsupportedFormat", "error");
    return false;
  },

  async changeScale() {
    if (core.transformControl.getMode() === "scale") {
      switch (core.transformControl.axis) {
        case "X":
        case "XY":
          core.helperObjects[0].scale.set(
            core.helperObjects[0].scale.x,
            core.helperObjects[0].scale.x,
            core.helperObjects[0].scale.x
          );
          break;
        case "Y":
        case "YZ":
          core.helperObjects[0].scale.set(
            core.helperObjects[0].scale.y,
            core.helperObjects[0].scale.y,
            core.helperObjects[0].scale.y
          );
          break;
        case "Z":
        case "XZ":
          core.helperObjects[0].scale.set(
            core.helperObjects[0].scale.x,
            core.helperObjects[0].scale.x,
            core.helperObjects[0].scale.x
          );
          break;
      }
    }
  },

  syncOutlineClippingTransform() {
    const outline = core.outlineClipping;
    const object = core.helperObjects?.[0];
    if (!outline || !object) return;
    outline.position.copy(object.position);
    outline.quaternion.copy(object.quaternion);
    outline.scale.copy(object.scale);
    outline.updateMatrixWorld(true);
  },

  async calculateObjectScale() {
    if (core.renderer) {
      core.renderer.localClippingEnabled = true;
    }
    Viewer.syncOutlineClippingTransform();
    const boundingBox = new THREE.Box3();
    if (Array.isArray(core.helperObjects[0])) {
      for (let i = 0; i < core.helperObjects[0].length; i++) {
        const box = new THREE.Box3().setFromObject(core.helperObjects[0][i], true);
        boundingBox.union(box);
      }
    } else {
      boundingBox.setFromObject(core.helperObjects[0], true);
    }

    if (boundingBox.isEmpty()) return;

    const center = new THREE.Vector3();
    boundingBox.getCenter(center);
    const _distance = new THREE.Vector3(
      Math.max(Math.abs(boundingBox.max.x), Math.abs(boundingBox.min.x)),
      Math.max(Math.abs(boundingBox.max.y), Math.abs(boundingBox.min.y)),
      Math.max(Math.abs(boundingBox.max.z), Math.abs(boundingBox.min.z))
    );

    Viewer.distanceGeometry = _distance;
    setCore("distanceGeometry", Viewer.distanceGeometry);

    var _maxDistance = Math.max(_distance.x, _distance.y, _distance.z);

    core.boundingSphere = new THREE.Sphere(center, _maxDistance);
    core.boundingSphere.center.copy(center);
    // Keep the section planes at the same relative place on the moved model.
    Viewer.refreshClippingForModel();
  },

  // The light or its target dragged by its handles.
  changeLightRotation() {
    Viewer.syncActiveLight();
  },

  takeScreenshot() {
    return captureAndUploadThumbnail(this);
  },

  generateThumbnails() {
    return generateAllThumbnails(this);
  },

  completeUploadThumbnails(imageUrls) {
    return completeUploadThumbnails(this, imageUrls);
  },

  refreshThumbnailAccess() {
    return refreshThumbnailAccess(this);
  },

  // `conversionOf`: autoPath is the converted file of the page's model (a
  // Drupal entity's export), which stays its originalPath.
  async mainLoadModelWrapper({ conversionOf = false } = {}) {
    // Where the model on screen comes from, as given (the embed options,
    // ui/embed-configurator.js); the first model of a scene. A file from
    // the device has none (openLocalFile).
    if (!(core.objectsConfig?.index > 0)) {
      const source = core.autoPath !== '' ? core.autoPath : core.fileObject.originalPath;
      Viewer.shownModelUrl = source && !String(source).startsWith('blob:') ? source : null;
    }
    if (core.autoPath !== '') {
      core.autoPath = Viewer.normalizeFileUrl(core.autoPath);
      core.autoPath = Viewer.normalizeArchiveModelPath(core.autoPath);
      // An OME-Zarr's folder (…/scan.ome.zarr/): named by the folder.
      core.autoPath = core.autoPath.replace(/(\.zarr)\/+(?=$|[?#])/i, "$1");
      // The model's address follows the model opened (another example, a
      // repository model, a remembered one): the scene manifest, the .one4d
      // export, the units and the validation are of it. Not where the page's
      // proxy address is built on the entity's file (utils.js getProxyPath).
      // Lightweight: only when its proxy address (mainUrl) is built on the
      // file, as getProxyPath does - without one the address is the model's.
      const proxyBase = core.isLightweight && core.CONFIG.mainUrl ? decodeURIComponent(core.CONFIG.mainUrl) : "";
      const proxied = core.CONFIG.entity?.proxyPath !== undefined
        || Boolean(proxyBase && core.fileObject.originalPath && proxyBase.includes(core.fileObject.originalPath));
      if (!conversionOf && !proxied && !(core.objectsConfig?.index > 0)) {
        core.fileObject.originalPath = core.autoPath;
      }
      core.fileObject.filename = core.autoPath.split('/').pop();
      // brain.nii.gz: "brain", "nii" - a volume, not a gzip archive.
      core.fileObject.basename = modelBasename(core.fileObject.filename);
      core.fileObject.extension = modelExtension(core.fileObject.filename);
      Viewer._ext = core.fileObject.extension.toLowerCase();
      core.fileObject.path =
        core.autoPath.substring(0, core.autoPath.lastIndexOf(core.fileObject.filename));
    }

    await Viewer.mainLoadModel();
    Viewer.applyPendingAnnotationsIfAny();
    Viewer.maybeAutostartTour();
  },

  async mainLoadModel() {
    const generation = core.modelLoadGeneration;
    log.info(`Loading model ${core.fileObject.basename}.${core.fileObject.extension}`);
    if (Viewer._ext === "glb" || Viewer._ext === "gltf") {
      await loadModel();
    } else if (Viewer.SUPPORTED_ARCHIVES.includes(Viewer._ext)) {
      // A .zip by URL the repository has not converted (an example, a
      // link): opened in the browser, as when dropped.
      if (Viewer._ext === "zip" && await Viewer.openZipFromUrl()) return;
      core.loadedFile = "_" + Viewer._ext.toUpperCase() + "/";
      core.fileObject.path = core.fileObject.path + core.fileObject.basename + core.loadedFile
      core.fileObject.extension = "glb";
      core.fileObject.newExtension = Viewer._ext;
      await loadModel();
    } else {
      //core.fileObject.extension = "glb";
      if (Viewer._ext === "glb") {
        await loadModel();
      }
      else await loadModel();
    }

    // Another model was opened meanwhile: the camera is its own.
    if (isStaleModelLoad(generation)) return;
    this.applyCameraOverridesFromUrl();
  },

  // A .zip URL: the repository keeps its conversion next to it
  // (<name>_ZIP/<name>.glb, or under gltf/), loaded as before. Without one -
  // a 404, not a server that only refuses HEAD - the archive itself is
  // downloaded and opened like a dropped one (extract-helper.js): a model
  // with its textures, TIFF or image slices, a volume header with its data
  // file, a DICOM series. Resolves to whether it took the model over.
  async openZipFromUrl() {
    const { path, filename, basename } = core.fileObject;
    if (!filename || filename.startsWith("blob:")) return false;
    const proxied = (url) => (core.CONFIG.entity?.proxyPath !== undefined ? core.getProxyPath(url, core.CONFIG, core.fileObject) : url);
    const converted = `${path}${basename}_ZIP/`;
    for (const candidate of [`${converted}${basename}.glb`, `${converted}gltf/${basename}.glb`]) {
      const response = await fetch(proxied(candidate), { method: "HEAD" }).catch(() => null);
      // A page in its place (a server answering every path) is no model.
      const page = response?.ok && /text\/html/i.test(response.headers.get("Content-Type") || "");
      if (!response || (response.ok && !page) || (!page && ![404, 410].includes(response.status))) return false;
    }
    let response;
    try {
      response = await fetch(proxied(path + filename));
    } catch {
      return false;
    }
    if (!response.ok) return false;
    const blob = await response.blob();
    // Opened as if dropped, but still the model of this URL (embedding).
    const shown = Viewer.shownModelUrl;
    await loadDroppedArchive(new File([blob], filename, { type: blob.type || "application/zip" }));
    Viewer.shownModelUrl = shown;
    return true;
  },

  prepareSandboxScene() {
    if (core.mainObject?.length) {
      core.mainObject.forEach((obj) => Viewer.removeAndDisposeFromScene(obj));
      core.mainObject.length = 0;
    }

    if (core.circle) {
      core.circle.set?.(0, 100);
      core.circle.complete();
    }

    if (core.mainCanvas && core.CONFIG?.viewer?.background) {
      core.mainCanvas.style.setProperty("background", core.CONFIG.viewer.background);
    }

    core.camera?.position.set(0, 60, 180);
    core.controls?.target.set(0, 0, 0);
    core.controls?.update();
    this.applyCameraOverridesFromUrl();

    if (window.viewer) {
      window.viewer.modelLoaded = false;
    }

    toastHelper("sandboxDropModel", "info", {
      detailRenderer: sandboxDropDetailHtml,
      onRender: (node) => bindSandboxDropNotice(Viewer, node),
      key: "sandbox-drop-model",
      replace: true,
      persistent: true,
      variant: "sandbox",
    });
  },

  applyCameraOverridesFromUrl({ skipProjection = false } = {}) {
    if (!core.camera) return;

    const requestedProjection = this.urlOptions?.cameraProjection;
    if (!skipProjection && (requestedProjection === "orthographic" || requestedProjection === "perspective")) {
      this.setCameraProjection(requestedProjection);
    }

    const cameraPosition = this.urlOptions?.cameraPosition;
    const cameraTarget = this.urlOptions?.cameraTarget;
    const cameraFov = this.urlOptions?.cameraFov;
    const cameraZoom = this.urlOptions?.cameraZoom;
    const hasPosition = cameraPosition && Number.isFinite(cameraPosition.x) && Number.isFinite(cameraPosition.y) && Number.isFinite(cameraPosition.z);
    const hasTarget = cameraTarget && Number.isFinite(cameraTarget.x) && Number.isFinite(cameraTarget.y) && Number.isFinite(cameraTarget.z);
    const hasFov = Number.isFinite(cameraFov) && core.camera.isPerspectiveCamera === true;
    const hasZoom = Number.isFinite(cameraZoom) && core.camera.isOrthographicCamera === true;
  
    if (hasPosition) {
      core.camera.position.copy(cameraPosition);
      core.cameraLight?.position.copy(cameraPosition);
    }
    if (hasTarget) {
      core.controls?.target.copy(cameraTarget);
      core.camera.lookAt(cameraTarget);
    }
    if (hasFov) {
      const normalizedFov = Math.min(179, Math.max(1, Number(cameraFov)));
      core.camera.fov = normalizedFov;
      if (this.embedConfigInputs?.fov && this.embedConfigInputs.fov.value === "") {
        this.embedConfigInputs.fov.value = String(normalizedFov);
      }
    }
    if (hasZoom) {
      core.camera.zoom = Math.max(0.001, Number(cameraZoom));
    }

    core.camera.updateProjectionMatrix();
    if (hasPosition) {
      core.controls?.object?.position.copy(core.camera.position);
    }
    core.controls?.update();

    this.applyClippingOverridesFromUrl();

  },

  resetCamera() {
    const targetCamera = core.cameraCoords || core.camera.position.clone();
    const targetControls =
      core.controlsTarget ||
      core.controls?.target?.clone() ||
      new THREE.Vector3();

    if (!targetCamera || typeof targetCamera.x !== 'number') {
      return;
    }

    const startCam = core.camera.position.clone();
    const startTarget = core.controls?.target?.clone() || new THREE.Vector3();
    //const targetDistance = startTarget.distanceTo(targetControls);
    const startDir = startTarget.clone().sub(startCam).normalize();
    const endDir = targetControls.clone().sub(targetCamera).normalize();

    const angle = startDir.angleTo(endDir);
    const rotationFactor = 2.0;
    const rotationDistance = angle * rotationFactor;

    const linearDistance = Math.max(
      startCam.distanceTo(targetCamera),
      startTarget.distanceTo(targetControls)
    );

    const distance = Math.max(linearDistance, rotationDistance);

    const speed = 1.25;
    const duration = THREE.MathUtils.clamp((distance / speed) * 1000, 300, 3000);

    core.cameraTween = new TWEEN.Tween(startCam)
      .to(targetCamera, duration)
      .easing(TWEEN.Easing.Cubic.Out)
      .onUpdate(() => {
        core.camera.position.copy(startCam);
        core.cameraLight.position.copy(startCam);
        core.camera.updateProjectionMatrix();
      });

    core.targetTween = new TWEEN.Tween(startTarget)
      .to(targetControls, duration)
      .easing(TWEEN.Easing.Cubic.Out)
      .onUpdate(() => {
        core.controls?.target.copy(startTarget);
        core.controls?.update();
      });

    core.cameraTween.onComplete(() => {
      core.camera.position.copy(targetCamera);
      core.cameraLight.position.copy(targetCamera);
      core.controls?.target.copy(targetControls);
      core.controls?.update();
      core.camera.updateProjectionMatrix();
    });

    core.cameraTween.start();
    core.targetTween.start();
  },

  async resetModelSettings() {
    await resetModelSettings();
  },

  buildMetadata(rotateMetadata) {
    return buildEditorMetadata(this, rotateMetadata);
  },

  prepareStats () {
    // stats
    core.stats = new Stats();
    core.stats.domElement.classList.add("viewer-stats");
    if (typeof core.guiContainer !== "undefined" && core.stats?.dom) {
      core.guiContainer.appendChild(core.stats.dom);
      core.guiContainer.style.right = (-core.guiContainer.getBoundingClientRect().width) + 'px !important';
      core.stats.dom.style.visibility = 'hidden';
    }

    Viewer.windowHalfX = core.CONFIG.viewer.canvasDimensions.x / 2;
    Viewer.windowHalfY = core.CONFIG.viewer.canvasDimensions.y / 2;

    Viewer.editorFolder = core.gui.addFolder(t("gui.editor", "Editor")).close();
    Viewer.editorFolder.domElement?.classList.add("viewer-gui-main-folder");
    Viewer.editorFolder.domElement?.setAttribute("data-gui-main-folder", "editor");
    core.i18nGui.editorFolder = Viewer.editorFolder;
    const showTransformHintToast = (mode) => {
      const hints = {
        translate: t("toasts.transformMove", "Move: drag axis arrows to reposition the object."),
        rotate: t("toasts.transformRotate", "Rotate: drag rotation rings to rotate the object. Hold Shift to snap angle."),
        scale: t("toasts.transformScale", "Scale: drag axis handles to resize the object. Hold Shift to snap scale."),
      };
      const message = hints[mode];
      if (!message) return;
        showToast(message, {
          duration: 5200
        });
    };

    core.i18nGui.transformObjectController = Viewer.editorFolder
      .add(Viewer.transformText, "Transform 3D Object", {
        [t("gui.none", "None")]: "",
        [t("gui.move", "Move")]: "translate",
        [t("gui.rotate", "Rotate")]: "rotate",
        [t("gui.scale", "Scale")]: "scale",
      })
      .name(t("gui.transform3dObject", "Transform 3D Object"))
      .onChange(function (value) {
        if (value === "") {
          core.transformControl.detach();
          core.axesHelper.visible = false;
          core.renderer.localClippingEnabled = true;
        } else {
          const object = core.helperObjects?.[0];

          if (!object) {
            return;
          }
          core.axesHelper.visible = true;
          core.renderer.localClippingEnabled = true;

          core.transformControl.setMode(value);
          Viewer.applyTransformSnapFromShift();
          core.transformControl.attach(object);
          showTransformHintToast(value);

        }
        Viewer.updateEditorToolbarState();
      });
    core.i18nGui.transformModeController = Viewer.editorFolder
      .add(Viewer.transformText, "Transform Mode", {
        [t("gui.local", "Local")]: "local",
        [t("gui.global", "Global")]: "global",
      })
      .name(t("gui.transformMode", "Transform Mode"))
      .onChange(function (value) {
        core.transformControl.space = value;
        Viewer.updateEditorToolbarState();
      });
    // The lights (key, added, imported, ambient) are edited in their own
    // window (editor/lights-panel.js, Lights > Scene lights).

    /*const lightFolderCamera = Viewer.editorFolder.addFolder(t("gui.cameraLight", "Camera Light")).close();
    core.i18nGui.lightFolderCamera = lightFolderCamera;
    core.i18nGui.cameraLightColorController = lightFolderCamera
      .addColor(Viewer.colors, "CameraLight")
      .name(t("gui.color", "Color"))
      .onChange(function (value) {
        Viewer.cameraLight.color = new THREE.Color(value);
      })
      .listen();
    core.i18nGui.cameraLightIntensityController = lightFolderCamera
      .add(Viewer.intensity, "startIntensityCamera", 0, 10)
      .name(t("gui.intensity", "Intensity"))
      .onChange(function (value) {
        Viewer.cameraLight.intensity = value;
      })
      .listen();*/

    setCore("clippingFolder", Viewer.clippingFolder);

    if (core.EDITOR) {
      core.clippingFolder = Viewer.editorFolder.addFolder(t("gui.clippingFolder", "Clipping Planes")).close();
      core.i18nGui.clippingFolder = core.clippingFolder;
      
      core.materialsFolder = Viewer.editorFolder.addFolder(t("gui.materials", "Materials")).close();
      core.i18nGui.materialsFolder = core.materialsFolder;
      setCore("materialsFolder", core.materialsFolder);

      Viewer.pickingModeController = Viewer.editorFolder.add(
        {
          togglePickingMode() {
            Viewer.togglePickingMode();
          },
        },
        "togglePickingMode"
      );
      Viewer.updatePickingModeControllerLabel();

      Viewer.clearSelectedFacesController = Viewer.editorFolder.add(
        {
          [t("gui.clearSelectedFaces", "Clear selected faces")]() {
            Viewer.clearSelectedFaces();
            Viewer.restoreLastPickedFace();
          },
        },
        t("gui.clearSelectedFaces", "Clear selected faces")
      );
      core.i18nGui.clearSelectedFacesController = Viewer.clearSelectedFacesController;

      Viewer.selectedFacesCountController = Viewer.editorFolder
        .add(Viewer.pickingStats, "Selected faces")
        .listen();
      Viewer.updateSelectedFacesControllerLabel();
      Viewer.selectedFacesCountController.disable();

      //Viewer.metadataFolder = core.gui.addFolder(t("gui.metadata", "Metadata")).close();
      //Viewer.metadataFolder.domElement?.classList.add("viewer-gui-main-folder");
      //Viewer.metadataFolder.domElement?.setAttribute("data-gui-main-folder", "metadata");
      //core.i18nGui.metadataFolder = Viewer.metadataFolder;

      Viewer.updatePickingControlsVisibility();

      Viewer.distanceMeasurementController = Viewer.editorFolder.add(
        {
          toggleDistanceMeasurement() {
            Viewer.toggleDistanceMeasurement();
          },
        },
        "toggleDistanceMeasurement"
      );
      Viewer.updateDistanceMeasurementControllerLabel();

      core.i18nGui.resetCameraController = Viewer.editorFolder.add(
        {
          [t("gui.resetCameraPosition", "Reset camera position")]() {
            Viewer.resetCamera();
          },
        },
        t("gui.resetCameraPosition", "Reset camera position")
      );
    }

    if (!core.isLightweight) {
      Viewer.propertiesFolder = Viewer.editorFolder.addFolder(t("gui.saveProperties", "Save properties")).close();
      core.i18nGui.propertiesFolder = Viewer.propertiesFolder;
      core.i18nGui.savePropPositionController = Viewer.propertiesFolder.add(Viewer.saveProperties, "Position").name(t("gui.position", "Position"));
      core.i18nGui.savePropRotationController = Viewer.propertiesFolder.add(Viewer.saveProperties, "Rotation").name(t("gui.rotation", "Rotation"));
      core.i18nGui.savePropScaleController = Viewer.propertiesFolder.add(Viewer.saveProperties, "Scale").name(t("gui.scale", "Scale"));
      core.i18nGui.savePropCameraController = Viewer.propertiesFolder.add(Viewer.saveProperties, "Camera").name(t("gui.camera", "Camera"));
      core.i18nGui.savePropDirectionalController = Viewer.propertiesFolder.add(Viewer.saveProperties, "DirectionalLight").name(t("gui.directionalLight", "Directional Light"));
      core.i18nGui.savePropAmbientController = Viewer.propertiesFolder.add(Viewer.saveProperties, "AmbientLight").name(t("gui.ambientLight", "Ambient Light"));
      core.i18nGui.savePropCameraLightController = Viewer.propertiesFolder.add(Viewer.saveProperties, "CameraLight").name(t("gui.cameraLight", "Camera Light"));
      core.i18nGui.savePropBackgroundController = Viewer.propertiesFolder.add(Viewer.saveProperties, "BackgroundColor").name(t("gui.backgroundColor", "Background Color"));
    }

    if (core.EDITOR && !core.isLightweight) {
      core.i18nGui.saveController = Viewer.editorFolder.add(
        {
          [t("gui.save", "Save")]() {
            Viewer.saveEditorMetadata();
          }
        },
        t("gui.save", "Save")
      );
      core.i18nGui.renderPreviewController = Viewer.editorFolder.add(
        {
          [t("gui.renderPreview", "Change main thumbnail")]() {
            Viewer.takeScreenshot();
          },
        },
        t("gui.renderPreview", "Change main thumbnail")
      );
      if (BUILD !== "drupal") {
        core.i18nGui.generateThumbnailsController = Viewer.editorFolder.add(
          {
            [t("gui.generateThumbnails", "Generate thumbnails")]() {
              Viewer.generateThumbnails();
            },
          },
          t("gui.generateThumbnails", "Generate thumbnails")
        );
      }
    }

    if (core.EDITOR) {
      Viewer.createEditorToolbar();
      Viewer.setEditorAdvancedPanelVisible(false);
    }

    Viewer.updateLocalizedUI();
  },

  async startModelProcessing() {
    /*const r = await fetch("/api/model/create", {method:"POST" });

    const data = await r.json();

    const id = data.entity_id;*/

    const _id = core.CONFIG.entity.id;

    if (!_id) {
      log.debug("Model-status polling skipped: no entity ID.");
      return;
    }

    localStorage.setItem("processing_model_id", _id);

    let loadingMap = [...this.processingLoadingStepKeys];

    loadingMap = core.isLocalPreview ? loadingMap.slice(-2) : loadingMap;

    UltraLoader.start(loadingMap);
    setCore("UltraLoader", UltraLoader);

    const poller = new StatusPoller(_id);
    setCore("poller", poller);
    poller.start();
  },

  // IIIF setup and loading. A manifest's Scenes are shown one at a time:
  // `sceneIndex` picks one (the first by default; showManifestScene switches).
  // `baseUrl`: what "./" and "../" URLs in the manifest are relative to
  // (by default the viewer page) - see rebaseManifestUrls().
  async setupManifesto(newUrlOrJson, type="url", manifestType = "iiif", { sceneIndex, baseUrl } = {}) {
    // A manifest chosen while an earlier one still loads takes over: the
    // earlier one stops at its next step, so its late model, camera and
    // settings don't land on the newer scene (another model opened
    // meanwhile resets the scene - core.modelLoadGeneration).
    const request = (Viewer.manifestRequest ?? 0) + 1;
    Viewer.manifestRequest = request;
    let generation = null;
    const superseded = () => request !== Viewer.manifestRequest || isStaleModelLoad(generation);
    const manifestJson = await Viewer.getManifestJson(newUrlOrJson, type, baseUrl);
    if (superseded()) return;
    // Parsed copy in the form's tree/JSON views, for inspecting and editing
    // (applied with "Load from Text").
    displayManifestInForm(manifestJson);
    const resolvedManifestType = isAIM3DManifest(manifestJson) ? "aim3if" : "iiif";
    const isAim3ifManifest = resolvedManifestType === "aim3if";
    const shownScene = sceneIndexOf(manifestJson, sceneIndex);
    Viewer.activeScene = shownScene;
    setCore("activeScene", shownScene);

    if (resolvedManifestType !== manifestType) {
      log.info(`Detected ${isAim3ifManifest ? "AIM3D" : "IIIF"} manifest; using its matching loader.`);
    }

    // fetchSettings() only applies the loaded model's position/rotation/scale
    // (and other per-model config) when sourceType reads "IIIF" - keep it in
    // sync with what actually got loaded, regardless of how setupManifesto
    // was invoked, so it doesn't silently lag behind the UI's source switch.
    core.CONFIG.entity.metadata.sourceType = isAim3ifManifest ? "AIM3IF" : "IIIF";

    if (isAim3ifManifest) {
      if (type !== "text") {
        core.CONFIG.entity.metadata.url = newUrlOrJson;
      }
    } else if (type === "text") {
      Viewer.iiifConfigURL.url = "";
    } else {
      Viewer.iiifConfigURL.url = newUrlOrJson;
    }
    let loadedManifest;
    try {
      loadedManifest = isAim3ifManifest
        ? await loadAIM3IFManifest(manifestJson, { sceneIndex: shownScene })
        : await loadIIIFManifest(manifestJson, { sceneIndex: shownScene });
    } catch (error) {
      // A manifest of a newer format than this viewer reads: not an error
      // of the manifest - the viewer is to be updated (ui/manifest-update.js).
      // The model shown stays.
      if (!(error instanceof ManifestVersionError)) throw error;
      if (superseded()) return;
      hideAppSplash();
      showManifestUpdateDialog(error.status, error.detail);
      return;
    }
    if (superseded()) return;
    if (isAim3ifManifest) {
      // Manifest settings take precedence over viewer-settings.json, which
      // remains the fallback for anything the manifest doesn't define.
      applyManifestSettings(loadedManifest.manifest, core.CONFIG);
      Viewer.applyWindowState?.(getManifestWindowState(loadedManifest.manifest));
      // A manifest with its own tour settings may autostart its tour even
      // if an earlier manifest's tour already autostarted.
      if (loadedManifest.manifest?.AIM3DViewer?.viewer?.tour) Viewer.tourAutostartDone = false;
    }
    // A manifest of images (Canvases painted with Images, no Scene): its
    // images as a set (IIIF/image-manifest.js), the first opened as the
    // model, the others with it (loaders.js takeManifestImageSet).
    core.manifestImageSet = null;
    if (isAim3ifManifest && loadedManifest.modelUrls.length === 1) {
      // A set this viewer wrote: its Canvases beside the scene, whose model
      // is one of their images (editor/annotations.js build3IFManifest).
      const { manifestImageItems, imageItemIndex } = await import("./IIIF/image-manifest.js");
      const items = manifestImageItems(manifestJson, { baseUrl: baseUrl || window.location.href, language: core.currentLanguage, withScenes: true });
      const url = new URL(loadedManifest.modelUrls[0], baseUrl || window.location.href).href;
      const index = imageItemIndex(items, url);
      if (items?.length > 1 && index >= 0) core.manifestImageSet = { url, items, index };
    }
    if (!isAim3ifManifest && loadedManifest.modelUrls.length === 0) {
      const { manifestImageItems, firstImageUrl } = await import("./IIIF/image-manifest.js");
      const items = manifestImageItems(manifestJson, {
        // Relative ids against the page, as the viewer reads a 3D manifest's.
        baseUrl: baseUrl || window.location.href,
        language: core.currentLanguage,
      });
      if (items) {
        core.manifestImageSet = { url: firstImageUrl(items), items };
        loadedManifest.modelUrls.push(core.manifestImageSet.url);
        if (loadedManifest.placements) loadedManifest.placements.canvases = [];
      }
    }
    // A scene of Canvases only has no model to fall back on.
    if (loadedManifest.modelUrls.length === 0 && !loadedManifest.placements?.canvases?.length) { // no 3D model found, use example model
      loadedManifest.modelUrls.push('https://raw.githubusercontent.com/IIIF/3d/main/assets/astronaut/astronaut.glb');
      showToast(t("toasts.noIiiifModelFallback", "No 3D model found in IIIF manifest, loading example model."));
    }
    // reset scene and release GPU resources from the previous model batch
    Viewer.resetLoadedModelState();
    generation = core.modelLoadGeneration;
    // The manifest shown (after the reset, which forgets it): its scenes,
    // cameras and descriptive properties, for switching and exporting.
    Viewer.currentManifest = { source: newUrlOrJson, type, manifestType, json: manifestJson, baseUrl };
    // Its descriptive metadata - embedded, a shared metadata manifest it
    // links to, or its own properties (manifesto/manifest-metadata.js) -
    // fetched while the model loads, for the metadata window.
    Viewer.currentManifest.descriptive = resolveManifestMetadata(manifestJson).then((resolved) => {
      if (resolved?.error) console.warn(`Manifest metadata skipped (${resolved.url || resolved.kind}): ${resolved.error}`);
      return resolved;
    });
    // The size of a scene unit (Scene.spatialScale), for measurements.
    Viewer.manifestUnitMeters = readSpatialScale(manifestJson, shownScene);
    // A previous AIM3D manifest may have left the camera in orthographic mode.
    // Always start from perspective; AIM3D's own camera config (applied below)
    // switches back to orthographic only if it explicitly asks for it.
    Viewer.setCameraProjection("perspective");
    // A previous manifest's viewer.backgroundColor sets an opaque THREE.Color
    // on the scene, which is never cleared - it would otherwise paint over
    // this manifest's own (possibly unset) background on every future load.
    if (core.scene) core.scene.background = null;
    core.objectsConfig.setupIndex = 0;
    core.axesHelper.visible = false;
    log.debug(`Manifest annotations: ${loadedManifest.annotations.length}`);
    if (loadedManifest.annotations.length !== loadedManifest.modelUrls.length) {
      //console.warn("Number of annotations does not match number of model URLs, adding testing model...");
        const diff = loadedManifest.annotations.length - loadedManifest.modelUrls.length;
        if (diff > 0) {
          // Need more model URLs → push empty strings (or null)
          for (let i = 0; i < diff; i++) {
            loadedManifest.modelUrls.push(Viewer.testModelURL);
            core.objectsConfig.models.push({name: "Test Model", url: Viewer.testModelURL});
          }
        }
    }

    for (const [i, url] of loadedManifest.modelUrls?.entries()) {
      core.objectsConfig.index = i;
      const modelConfig = core.objectsConfig.models[i] ??= {
        name: `Manifest model ${i + 1}`,
      };
      // A previous AIM3D manifest may have supplied a transform. Do not let
      // it carry over to a newly selected IIIF model.
      modelConfig.url = url;
      modelConfig.position = { x: 0, y: 0, z: 0 };
      modelConfig.rotation = { x: 0, y: 0, z: 0 };
      modelConfig.scale = { x: 1, y: 1, z: 1 };
      // AIM3DViewer.modelTransform is the first model's: its upAxis is
      // needed before placing the model, not after (import3IFManifest).
      modelConfig.upAxis = isAim3ifManifest && i === 0
        ? normalizeUpAxis(loadedManifest.manifest?.AIM3DViewer?.modelTransform?.upAxis)
        : null;
      core.fileObject.originalPath = loadedManifest.modelUrl = url;
      //fileObject.originalPath = loadedManifest.modelUrl;
      Viewer.setModelPaths();
      isAim3ifManifest
        ? await applyManifestConfig(loadedManifest, core.objectsConfig)
        : await getAnnotations(loadedManifest, core.objectsConfig);
      if (superseded()) return;
      if (loadedManifest.scenes && loadedManifest.scenes.length > 0) {
        core.objectsConfig.scenes = loadedManifest.scenes;
      }
      Viewer._ext = core.fileObject.extension.toLowerCase();
      await Viewer.mainLoadModel();
      if (superseded()) return;

      if (isAim3ifManifest && i === loadedManifest.modelUrls.length - 1) {
        Viewer.import3IFManifest?.(loadedManifest.manifest);
        // A manifest naming a .one4d: the scene inside the file (its
        // timeline, annotations, certainty...) again, over this manifest,
        // which says less (one/one-viewer.js; its files are in memory) -
        // but this manifest's own variants and comparison stay.
        if (core.oneContainer && ["one4d", "one"].includes(Viewer._ext)) {
          const { applyOneScene } = await import("./one/one-viewer.js");
          await applyOneScene(core.oneContainer, Viewer, { over: loadedManifest.manifest?.AIM3DViewer });
        }
      }
    }
    applyIIIFCanvases(loadedManifest.placements?.canvases || []);
    const content = isAim3ifManifest ? Viewer.readManifestSceneContent(manifestJson) : Viewer.applyIIIFSceneContent(manifestJson);
    // The models' own cameras and lights, unless their annotations exclude
    // them - where the manifest has none of its own (an AIM3D manifest's
    // camera counts as its own).
    const roots = (loadedManifest.placements?.models || []).map((_, slot) => Viewer.resolveObjectByTargetId(`m${slot}:root`));
    applyModelFeatures(loadedManifest.placements?.models, roots, {
      lights: content?.lights || [],
      defaultCamera: content?.defaultCamera || (isAim3ifManifest && manifestJson?.AIM3DViewer?.camera) || null,
    }, Viewer);
    Viewer.manifestCameras = content?.cameraChoices || [];
    // The scene's cameras (editor/scene-cameras.js): the cameras window, the
    // switch below and the exported manifest.
    Viewer.setSceneCameras(Viewer.manifestCameras, content?.defaultCamera || null);
    Viewer.updateManifestSceneSwitch(manifestJson);
    // The scene's sounds painted into it (AmbientAudio, PointAudio,
    // SpotAudio), unless the manifest's AIM3DViewer.sounds - the same, with
    // what only this viewer keeps - gave them (import3IFManifest).
    if (!manifestJson?.AIM3DViewer?.sounds && content?.sounds?.length) {
      Viewer.apply3IFManifestSounds?.({ sources: content.sounds });
    }
    // The gallery follows the manifest: its AIM3DViewer.thumbnails, else the
    // generic images (thumbnail-gallery.js) - not the previous model's
    // renders. The page's own gallery (Drupal fields, gallery.build) is
    // built once from the page and only replaced by a manifest's renders.
    const galleryCfg = core.CONFIG.viewer?.gallery;
    const manifestThumbnails = getManifestThumbnails(Viewer) || [];
    if ((galleryCfg?.buildFake === true || (galleryCfg?.build === true && manifestThumbnails.length > 0))
      && !core.SANDBOX_MODE && !Viewer.isEmbedMode()) {
      Viewer.buildGallery();
    }
  },

  readManifestSceneContent(manifestJson) {
    try {
      return readSceneContent(manifestJson, core.activeScene);
    } catch (error) {
      console.warn("Could not read IIIF scene content", error);
      return null;
    }
  },

  // Shows one of the scene's cameras (editor/scene-cameras.js).
  showManifestCamera(index) {
    const camera = Viewer.getSceneCameras()[Number(index)];
    if (!camera) return false;
    return Viewer.viewSceneCamera(camera);
  },

  // A camera selector in the manifest form, for a scene that offers several
  // (several cameras, or a Choice of them, or ones added in the cameras
  // window); it follows the chosen camera.
  updateManifestCameraSwitch() {
    const cameras = Viewer.getSceneCameras?.() || [];
    const content = document.getElementById("form-manifesto-content");
    let group = document.getElementById("manifesto-camera-switch");
    if (cameras.length < 2 || !content) {
      group?.remove();
      return;
    }
    if (!group) {
      group = document.createElement("div");
      group.className = "form-manifesto-group";
      group.id = "manifesto-camera-switch";
      const label = document.createElement("label");
      label.className = "form-manifesto-label";
      label.htmlFor = "manifesto-camera-select";
      label.textContent = t("manifesto.camera", "Camera");
      const select = document.createElement("select");
      select.id = "manifesto-camera-select";
      select.addEventListener("change", () => Viewer.showManifestCamera(select.value));
      group.append(label, select);
      const sceneSwitch = document.getElementById("manifesto-scene-switch");
      if (sceneSwitch) sceneSwitch.after(group);
      else content.prepend(group);
    }
    const select = group.querySelector("select");
    const active = Viewer.getActiveSceneCamera();
    select.replaceChildren(...cameras.map((camera, index) => {
      const option = document.createElement("option");
      option.value = String(index);
      option.textContent = Viewer.getSceneCameraLabel(camera);
      option.selected = camera === active;
      return option;
    }));
  },

  // The metadata card's counts in the viewer's language, and the
  // manifest's metadata rows (language maps) with them.
  updateMetadataCounts(root) {
    updateMetadataCardCounts(root);
    renderManifestMetadata();
  },

  // Shows another Scene of the manifest loaded last.
  async showManifestScene(index) {
    const current = Viewer.currentManifest;
    if (!current) return;
    await Viewer.setupManifesto(current.source, current.type, current.manifestType, {
      sceneIndex: Number(index),
      baseUrl: current.baseUrl,
    });
  },

  // A Scene selector in the manifest form, for a manifest with several.
  updateManifestSceneSwitch(manifestJson) {
    document.getElementById("manifesto-scene-switch")?.remove();
    const scenes = manifestScenes(manifestJson);
    const content = document.getElementById("form-manifesto-content");
    if (scenes.length < 2 || !content) return;

    const group = document.createElement("div");
    group.className = "form-manifesto-group";
    group.id = "manifesto-scene-switch";
    const label = document.createElement("label");
    label.className = "form-manifesto-label";
    label.htmlFor = "manifesto-scene-select";
    label.textContent = t("manifesto.scene", "Scene");
    const select = document.createElement("select");
    select.id = "manifesto-scene-select";
    scenes.forEach((scene) => {
      const option = document.createElement("option");
      option.value = String(scene.index);
      option.textContent = scene.label || t("manifesto.sceneNumber", { number: scene.index + 1 }, "Scene {number}");
      option.selected = scene.index === core.activeScene;
      select.appendChild(option);
    });
    select.addEventListener("change", () => {
      Viewer.showManifestScene(select.value).catch((error) => console.error("Could not show the scene", error));
    });
    group.append(label, select);
    content.prepend(group);
  },

  // IIIF Presentation 4 cameras, lights and point comments of a plain IIIF
  // manifest (AIM3D manifests carry their own camera/lights/annotations,
  // applied by import3IFManifest).
  applyIIIFSceneContent(manifestJson) {
    const content = Viewer.readManifestSceneContent(manifestJson);
    if (!content) return null;
    if (content.defaultCamera) applyIIIFCamera(content.defaultCamera, Viewer);
    if (content.lights.length) applyIIIFLights(content.lights);
    if (content.comments.length) {
      const root = Viewer.resolveObjectByTargetId("m0:root");
      Viewer.annotationEntries = commentsToAnnotationEntries(content.comments, root);
      Viewer.refreshAnnotationPOIs();
    }
    return content;
  },

  async getManifestJson(manifestUrlOrJson, type, baseUrl) {
    if (type === "text") {
      return rebaseManifestUrls(JSON.parse(manifestUrlOrJson), baseUrl);
    }

    if (manifestUrlOrJson && typeof manifestUrlOrJson === "object") {
      return rebaseManifestUrls(manifestUrlOrJson, baseUrl);
    }

    // The viewer's own manifests with thumbnails rendered since: the
    // worker's copy (editor/thumbnail-capture.js) holds them. Asked only
    // for the names the worker lists.
    const name = BUILD !== "drupal" && hasRemote() ? bundledManifestName(manifestUrlOrJson) : null;
    const stored = name
      ? fetchStoredManifestNames()
        .then((names) => (names.has(name) ? fetch(apiUrl(`/api/manifests/${name}.json`), { cache: "no-cache" }) : null))
        .then((response) => (response?.ok ? response.json() : null))
        .catch(() => null) // No worker: the bundled manifest.
      : null;

    const response = await fetch(manifestUrlOrJson);
    if (!response.ok) {
      throw new Error(`Unable to load manifest: ${response.status} ${response.statusText}`);
    }
    const manifest = await response.json();
    const storedManifest = await stored;
    return rebaseManifestUrls(storedManifest ? withStoredThumbnails(manifest, storedManifest, name) : manifest, baseUrl);
  },

  async setupManifestSource(type, { loadInitialManifest = true } = {}) {
    const manifestType = type === "aim3if" ? "aim3if" : "iiif";
    const metadata = core.CONFIG.entity.metadata;

    Viewer.cleanupTransientUI();
    createManifestUI(manifestType);
    createManifestSourceSwitch(manifestType);

    if (manifestType === "iiif") {
      createIIIFDropdown(Viewer.iiifConfigURL);
    } else {
      createAIM3IFDropdown(metadata.url);
    }

    await Viewer.loadManifestoURL(manifestType);
    metadata.sourceType = manifestType === "iiif" ? "IIIF" : "AIM3IF";

    const initialUrl = manifestType === "iiif" ? Viewer.iiifConfigURL.url : metadata.url;
    if (loadInitialManifest && initialUrl) {
      await Viewer.setupManifesto(initialUrl, "url", manifestType);
    }
  },

  async loadManifestoURL(type = "iiif") {
    // Load IIIF URL
    const className = type === "iiif" ? "IIIF" : "AIM3IF";
    const titleKey = type === "iiif" ? "iiif" : "aim3if";
    const form = document.getElementById("form-manifesto");
    const collapseBtn = document.getElementById("manifesto-toggle-collapse");
    const sourceSwitch = document.getElementById("manifesto-source-switch");
    form?.setAttribute("data-viewer-theme", Viewer.currentTheme);
    Viewer.updateIIIFFormLabels();

    sourceSwitch?.addEventListener("change", async (ev) => {
      const nextType = ev.target.checked ? "aim3if" : "iiif";
      if (nextType === type) return;

      try {
        await Viewer.setupManifestSource(nextType);
      } catch (err) {
        Viewer.reportError(err, { context: "Error switching manifest source" });
      }
    });

    Viewer.bindEventListener(collapseBtn, "click", () => {
      form.classList.toggle("collapsed");
      collapseBtn.textContent = form.classList.contains("collapsed") ? "▸" : "▾";
      collapseBtn.dataset.i18nTitle = `${titleKey}.${form.classList.contains("collapsed") ? "expand" : "collapse"}`;
      collapseBtn.title = t(collapseBtn.dataset.i18nTitle, form.classList.contains("collapsed") ? "Expand" : "Collapse");
    });
    // create a small dropdown to switch iiif manifests at runtime
    Viewer.bindEventListener(document.getElementById("manifesto-manifest-select"), "change", async (ev) => {
      try {
        if (ev.target.value !== Viewer.iiifConfigURL.url) {
          clearExampleModelSelection();
          core.objectsConfig.setupIndex = 0;
          await Viewer.setupManifesto(ev.target.value, "url", type);
        }
      } catch (err) {
        Viewer.reportError(err, {
          context: `Error loading ${className} manifest`,
        });
      }
      });

    Viewer.bindEventListener(document.getElementById("load-manifesto-from-url"), "click", async (ev) => {
      try {
        const inputElement = document.getElementById("manifesto-manifest-url");
        if (inputElement.value === "" || !Viewer.isUrlFlexible(inputElement.value)) {
        inputElement.style.border = "2px solid red";
        showToast("manifesto.invalidUrl", "warning");
        return;
      } else {
        inputElement.style.border = "2px solid green";
        core.objectsConfig.setupIndex = 0;
          clearExampleModelSelection();
          log.info(`Loading ${className} manifest from ${inputElement.value}`);
          await Viewer.setupManifesto(inputElement.value, "url", type);
        }
      } catch (err) {
        Viewer.reportError(err, {
          context: `Error loading ${className} manifest`,
        });
      }
      });

    Viewer.bindEventListener(document.getElementById("load-manifesto-from-text"), "click", async (ev) => {
      try {
        const inputElement = document.getElementById("manifesto-manifest-text");
        if (inputElement.value === "" || !Viewer.isValidJsonObject(inputElement.value)) {
          inputElement.style.border = "2px solid red";
          showToast("manifesto.invalidJson", "warning");
        return;
      } else {
        inputElement.style.border = "2px solid green";
        core.objectsConfig.setupIndex = 0;
          clearExampleModelSelection();
          log.info(`Loading ${className} manifest from the pasted text`);
          if (type === "iiif") {
            await Viewer.setupManifesto(inputElement.value, "text", type);
          } else {
            await Viewer.setupManifesto(inputElement.value, "text", type);
          }
        }
      } catch (err) {
        Viewer.reportError(err, {
          context: `Error loading ${className} manifest`,
        });
      }
    });

    Viewer.bindManifestRetarget(type);
  },

  // The manifest form's "Use these settings with another model": the viewer's
  // current state (manifest-retarget.js keeps the look, drops what belongs to
  // the model) for the URL entered, loaded and shown in the form's text
  // field. The URL field suggests the example models.
  bindManifestRetarget(type) {
    const input = document.getElementById("manifesto-retarget-url");
    const button = document.getElementById("manifesto-retarget-apply");
    const suggestions = document.getElementById("manifesto-retarget-models");
    if (!input || !button) return;
    if (suggestions) {
      suggestions.textContent = "";
      getExampleModels().forEach((entry) => {
        const option = document.createElement("option");
        option.value = entry.url;
        option.label = exampleModelLabel(entry);
        suggestions.appendChild(option);
      });
    }
    Viewer.bindEventListener(button, "click", async () => {
      const modelUrl = input.value.trim();
      if (!modelUrl) {
        input.style.border = "2px solid red";
        showToast("manifesto.retargetInvalidUrl", "warning");
        return;
      }
      input.style.border = "";
      const current = core.fileObject?.originalPath ? Viewer.build3IFManifest() : null;
      const manifest = current && retargetManifest(current, modelUrl, {
        keepCamera: document.getElementById("manifesto-retarget-camera")?.checked === true,
      });
      if (!manifest) {
        showToast("manifesto.retargetNoModel", "warning");
        return;
      }
      const text = JSON.stringify(manifest, null, 2);
      try {
        button.disabled = true;
        core.objectsConfig.setupIndex = 0;
        // Shown in the form's tree/JSON views by setupManifesto.
        await Viewer.setupManifesto(text, "text", type);
        showToast("manifesto.retargetDone", "success", { model: modelUrl.split(/[?#]/)[0].split("/").pop() });
      } catch (error) {
        Viewer.reportError(error, { context: "Error applying the manifest settings to another model" });
      } finally {
        button.disabled = false;
      }
    });
  },

  isUrlFlexible(string) {
    try {
      new URL(string);
      return true;
    } catch {
      return /^(https?:\/\/)?([\w-]+\.)+[\w-]{2,}(\/\S*)?$/i.test(string);
    }
  },

  isValidJsonObject(text) {
    try {
      const parsed = JSON.parse(text);
      return typeof parsed === 'object' && parsed !== null;
    } catch {
      return false;
    }
  },

  async init() {
    if (!Viewer.renderer) {
      Viewer.camera = new THREE.PerspectiveCamera(
        45,
        core.CONFIG.viewer.canvasDimensions.x / core.CONFIG.viewer.canvasDimensions.y,
        0.001,
        999000000
      );
      Viewer.camera.position.set(0, 0, 0);
      setCore('renderer', Viewer.renderer);
      setCore('camera', Viewer.camera);
      setCore('embedCamera', Viewer.embedCamera);
      setCore('mainObject', Viewer.mainObject);

      Viewer.scene = new THREE.Scene();
      setCore('scene', Viewer.scene);
      setCore('activeScene', Viewer.activeScene);

      const hostname = window.location.hostname;
      const isLocal = ['localhost', '127.0.0.1', '::1'].includes(window.location.hostname);
      const isLocalNetwork = hostname.startsWith('192.168.') || hostname.startsWith('10.') || hostname.endsWith('.local');
      const isCodeSandbox = hostname.includes('codesandbox.io') || hostname.includes('csb.app');
      const autoDetectedLocalPreview = isLocal || isLocalNetwork || isCodeSandbox;
      // viewer.forceLocalPreview lets a real deployment opt into the local-
      // preview UI (example-model picker, credits placement, etc.) even
      // though its hostname is never localhost/LAN/CodeSandbox - or opt out
      // of it on a machine that would otherwise auto-detect as local. Only
      // an explicit boolean overrides the hostname check; anything else
      // (unset, non-boolean) keeps the previous auto-detection behavior.
      const localPreviewOverride = core.CONFIG?.viewer?.forceLocalPreview;
      this.isLocalPreview = typeof localPreviewOverride === 'boolean'
        ? localPreviewOverride
        : autoDetectedLocalPreview;
      setCore('isLocalPreview', this.isLocalPreview);
      log.debug(`Host ${window.location.hostname} · local preview: ${core.isLocalPreview ? "on" : "off"}`);

      if (!core.PRESENTATION_MODE && !core.SANDBOX_MODE) {
        Viewer.startModelProcessing();
      }

      const hemiLight = new THREE.HemisphereLight(0xffffff, 0x444444);
      hemiLight.position.set(0, 200, 0);
      core.scene.add(hemiLight);

      Viewer.ambientLight = new THREE.AmbientLight(0x404040); // soft white light
      core.scene.add(Viewer.ambientLight);

      setCore('ambientLight', Viewer.ambientLight);

      Viewer.dirLight = new THREE.DirectionalLight(0xffffff);
      Viewer.dirLight.position.set(0, 100, 50);
      Viewer.dirLight.castShadow = true;
      Viewer.dirLight.shadow.camera.top = 180;
      Viewer.dirLight.shadow.camera.bottom = -100;
      Viewer.dirLight.shadow.camera.left = -120;
      Viewer.dirLight.shadow.camera.right = 120;
      Viewer.dirLight.shadow.bias = -0.0001;
      Viewer.dirLight.shadow.mapSize.width = 1024 * 4;
      Viewer.dirLight.shadow.mapSize.height = 1024 * 4;
      core.scene.add(Viewer.dirLight);
      Viewer.lightObjects.push(Viewer.dirLight);
      setCore('dirLight', Viewer.dirLight);
      setCore('lightObjects', Viewer.lightObjects);

      Viewer.cameraLightTarget = new THREE.Object3D();
      Viewer.cameraLightTarget.position.set(
        Viewer.camera.position.x,
        Viewer.camera.position.y,
        Viewer.camera.position.z
      );
      core.scene.add(Viewer.cameraLightTarget);
      // Store in core
      setCore('cameraLightTarget', Viewer.cameraLightTarget);

      Viewer.cameraLight = new THREE.DirectionalLight(0xffffff);
      Viewer.cameraLight.position.set(core.camera.position);
      Viewer.cameraLight.castShadow = false;
      Viewer.cameraLight.intensity = 0.3;
      core.scene.add(Viewer.cameraLight);
      Viewer.cameraLight.target = Viewer.cameraLightTarget;
      Viewer.cameraLight.target.updateMatrixWorld();
      // Store in core
      setCore('cameraLight', Viewer.cameraLight);      

      const rendererOptions = {
        antialias: true,
        logarithmicDepthBuffer: true,
        colorManagement: true,
        sortObjects: true,
        preserveDrawingBuffer: true,
        powerPreference: "high-performance",
        alpha: true
      };
      // WebGPU only when asked for (renderer-backend.js); the WebGL renderer
      // is made without waiting, as before.
      const webgpuHandlers = {
        onDeviceLost: () => showToast("toasts.webgpuDeviceLost", "error", { duration: 15000 }),
      };
      const triedWebGPU = shouldTryWebGPU(core.fileObject?.filename);
      let webgpuRenderer = triedWebGPU ? await tryCreateWebGPURenderer(rendererOptions, webgpuHandlers) : null;
      try {
        core.renderer = webgpuRenderer || createWebGLRenderer(rendererOptions);
      } catch (err) {
        // No WebGL context (WebGL off, blocklisted driver...): WebGPU, where
        // the browser has it and the model does not need WebGL.
        webgpuRenderer = canStandInForWebGL(core.fileObject?.filename, triedWebGPU)
          ? await tryCreateWebGPURenderer(rendererOptions, webgpuHandlers)
          : null;
        if (!webgpuRenderer) {
          log.warn("WebGL context could not be created:", err);
          showToast("toasts.webglUnavailable", "error", { duration: 10000 });
          return;
        }
        log.warn("WebGL context could not be created; using WebGPU instead:", err);
        markWebGLRescue();
        core.renderer = webgpuRenderer;
        showToast("toasts.webgpuForWebGL", "warning", { duration: 8000 });
      }
      // MainInit asks for VR / AR without waiting for the renderer: asked
      // again, as WebXR runs on the WebGL renderer only (editor/webxr.js).
      if (webgpuRenderer) Viewer.checkXRSupport();
      logRenderer(core.renderer);
      if (fellBackAfterDeviceLoss()) showToast("toasts.webgpuFellBack", "warning", { duration: 8000 });

      core.renderer.localClippingEnabled = true;

      setCore('renderer', core.renderer);
      // Tone mapping, exposure and the optional post-processing chain.
      initRendering(core.renderer, core.CONFIG.viewer?.rendering);

      core.renderer.domElement.id = "MainCanvas";
      Viewer.mainCanvas = document.getElementById("MainCanvas") || core.renderer.domElement;
      setCore('mainCanvas', Viewer.mainCanvas);

      if (window.__E2E__) {
        document.body.appendChild(core.renderer.domElement);
      }

      core.renderer.domElement.tabIndex = 0;
      core.renderer.domElement.setAttribute("aria-label", "3D viewer canvas");

      if (!core.PRESENTATION_MODE) {

        Viewer.bindEventListener(core.renderer.domElement, "pointerdown", Viewer.onPointerDown);
        Viewer.bindEventListener(core.renderer.domElement, "pointerup", Viewer.onPointerUp);
        Viewer.bindEventListener(core.renderer.domElement, "pointermove", Viewer.onPointerMove);
        Viewer.bindDoubleTapFocus();
        Viewer.bindContextMenu();
        Viewer.bindBackNavigation();
        Viewer.bindFaceAreaSelection();
        Viewer.bindEventListener(core.renderer.domElement, "mouseenter", (event) => {
          if (!Viewer.isPointerDirectlyOverCanvas(event)) return;
          Viewer.maybeShowKeyboardHint();
        });
        Viewer.lastWindowFocusAt = Date.now();
        Viewer.bindEventListener(window, "focus", () => {
          Viewer.lastWindowFocusAt = Date.now();
        });
        Viewer.bindEventListener(document, "visibilitychange", () => {
          if (document.visibilityState === "visible") {
            Viewer.lastWindowFocusAt = Date.now();
          }
        });

        Viewer.bindEventListener(core.renderer.domElement, "pointerdown", () => {
          core.renderer.domElement.focus();
        });
        Viewer.bindEventListener(core.renderer.domElement, "keydown", Viewer.onViewerKeyDown);
        Viewer.bindEventListener(window, "keydown", Viewer.onTransformSnapKeyDown);
        Viewer.bindEventListener(window, "keyup", Viewer.onTransformSnapKeyUp);
        Viewer.bindEventListener(window, "blur", Viewer.onTransformSnapBlur);

        if (core.isLocalPreview || core.SANDBOX_MODE) {
          Viewer.bindEventListener(core.renderer.domElement, "dragover", Viewer.onDragOver);
          Viewer.bindEventListener(core.renderer.domElement, "drop", Viewer.onDrop);
        }
      }

      const devicePixelRatio = window.devicePixelRatio || 1;
      core.renderer.setSize(core.CONFIG.viewer.canvasDimensions.x, core.CONFIG.viewer.canvasDimensions.y);

      if (isE2E) {
        log.info("E2E mode");
        core.renderer.setPixelRatio(1);
        applyRenderingSettings({ exposure: 1, postprocessing: { enabled: false } });
        this.ensureE2EState();
      } else {
            core.renderer.setPixelRatio(devicePixelRatio);
      }
      core.renderer.domElement.style.width = core.CONFIG.viewer.canvasDimensions.x + "px";
      core.renderer.domElement.style.height = core.CONFIG.viewer.canvasDimensions.y + "px";

      core.renderer.domElement.style.display = "block";
      core.container.appendChild(core.renderer.domElement);
      core.mainCanvas.classList.add("mainCanvas");

      Viewer.viewerWrapper = core.container.closest('.viewer-wrapper');
      setCore('viewerWrapper', Viewer.viewerWrapper);

      if (!core.viewerWrapper) {
        core.viewerWrapper = core.container.parentElement;
        core.viewerWrapper.classList.add('viewer-wrapper');
      }

      Viewer.attachEditorToolbar();

      core.camera.aspect = core.CONFIG.viewer.canvasDimensions.x / core.CONFIG.viewer.canvasDimensions.y;
      core.camera.updateProjectionMatrix();

      // In presentation mode the asset path comes from the configuration
      // alone (no DFG_ASSETS), as for the model loaders.
      if (core.PRESENTATION_MODE) attachBrandLogo(core.container);

      if (!core.PRESENTATION_MODE) {
        const scriptUrl = document.currentScript?.src || import.meta.url;
        Viewer.DFG_ASSETS = scriptUrl.replace(/\/[^\/]*$/, '');

        setCore('DFG_ASSETS', Viewer.DFG_ASSETS);
        getModuleAssetBasePath();
        attachBrandLogo(core.container);

        Viewer.actionMenu = document.createElement("div");
        Viewer.actionMenu.setAttribute("id", "viewerActionMenu");
        Viewer.actionMenu.innerHTML = `
          <input
            id="viewerActionMenuToggle"
            class="viewer-action-menu_checkbox"
            type="checkbox"
            aria-label="Open main menu"
          />
          <label
            for="viewerActionMenuToggle"
            class="viewer-action-menu_toggle"
            aria-label="Open main menu"
            title="Main menu"
          >
            <span class="viewer-action-menu_settings-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2 2.2 3-.2.8 2.9 2.6 1.4-1 2.8 1 2.8-2.6 1.4-.8 2.9-3-.2L12 21l-2-2.2-3 .2-.8-2.9-2.6-1.4 1-2.8-1-2.8 2.6-1.4.8-2.9 3 .2Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>
            </span>
            <b class="viewer-editor-tool_sr">Main menu</b>
          </label>
          <div class="viewer-action-menu_panel" aria-label="Main menu"></div>
        `;
        core.container.appendChild(Viewer.actionMenu);

        Viewer.actionMenuToggle = Viewer.actionMenu.querySelector("#viewerActionMenuToggle");
        Viewer.actionMenuPanel = Viewer.actionMenu.querySelector(".viewer-action-menu_panel");
        Viewer.applyTheme(Viewer.getStoredTheme(), { persist: false });

        Viewer.viewEntity = document.createElement("button");
        Viewer.viewEntity.setAttribute("id", "viewEntity");
        Viewer.viewEntity.setAttribute("type", "button");
        Viewer.viewEntity.hidden = true;

        Viewer.shareView = document.createElement("button");
        Viewer.shareView.setAttribute("id", "shareView");
        Viewer.shareView.setAttribute("type", "button");
        Viewer.shareView.hidden = true;

        Viewer.downloadModelElement = document.createElement("a");
        setCore('downloadModel', Viewer.downloadModel);
        setCore('downloadModelElement', Viewer.downloadModelElement);
        core.downloadModelElement.setAttribute("id", "downloadModel");
        core.downloadModelElement.hidden = true;

        Viewer.fullscreenMode = document.createElement("button");
        Viewer.updateFullscreenButtonIcon();

        Viewer.themeMode = document.createElement("button");
        Viewer.themeMode.setAttribute("id", "viewerThemeMode");
        Viewer.themeMode.setAttribute("type", "button");
        
        // Create language mode container and dropdown
        Viewer.languageModeContainer = document.createElement("div");
        Viewer.languageModeContainer.setAttribute("id", "viewerLanguageModeContainer");
        Viewer.languageModeContainer.className = "language-mode-container";
        
        Viewer.languageMode = document.createElement("button");
        Viewer.languageMode.setAttribute("id", "viewerLanguageMode");
        Viewer.languageMode.setAttribute("type", "button");
        
        Viewer.languageModeDropdown = document.createElement("div");
        Viewer.languageModeDropdown.setAttribute("id", "viewerLanguageModeDropdown");
        Viewer.languageModeDropdown.className = "language-mode-dropdown";
        Viewer.languageModeDropdown.hidden = true;
        
        const languages = [
          { code: "en", label: "EN", class: "language-dropdown-item-english" },
          { code: "pl", label: "PL", class: "language-dropdown-item-polish" },
          { code: "de", label: "DE", class: "language-dropdown-item-german" }
        ];
        
        languages.forEach(lang => {
          const item = document.createElement("div");
          item.className = `language-dropdown-item ${lang.class}`;
          item.dataset.lang = lang.code;
          item.textContent = lang.label;
          item.setAttribute("role", "option");
          item.setAttribute("aria-selected", core.currentLanguage === lang.code ? "true" : "false");
          Viewer.bindEventListener(item, "click", () => Viewer.selectLanguage(lang.code));
          Viewer.languageModeDropdown.appendChild(item);
        });
        
        Viewer.languageModeContainer.appendChild(Viewer.languageMode);
        Viewer.languageModeContainer.appendChild(Viewer.languageModeDropdown);
        
        Viewer.updateThemeControlLabels();
        Viewer.updateLanguageControlLabels();

        Viewer.actionMenuPanel.appendChild(Viewer.languageModeContainer);
        Viewer.actionMenuPanel.appendChild(Viewer.themeMode);
        Viewer.actionMenuPanel.appendChild(Viewer.shareView);
        Viewer.actionMenuPanel.appendChild(Viewer.viewEntity);
        //Viewer.actionMenuPanel.appendChild(Viewer.downloadModelElement);
        if (Viewer.urlOptions.hideUi) {
          Viewer.actionMenu.hidden = true;
        }

        setCore('viewEntity', Viewer.viewEntity);
        Viewer.bindEventListener(Viewer.languageMode, "click", Viewer.toggleLanguage.bind(Viewer));
        Viewer.bindEventListener(Viewer.themeMode, "click", Viewer.toggleTheme.bind(Viewer));
        Viewer.bindEventListener(Viewer.shareView, "click", Viewer.copyShareViewUrl.bind(Viewer));
        Viewer.bindEventListener(Viewer.viewEntity, "click", Viewer.openEmbedConfiguratorFromMenu.bind(Viewer));
        Viewer.updateShareMenuEntryState();
        Viewer.updateEmbedMenuEntryState();
        Viewer.applyLanguage({ persist: false });
        //Viewer.bindEventListener(Viewer.downloadModelElement, "click", () => Viewer.closeActionMenu());
        Viewer.bindEventListener(document, "click", (event) => {
          // The menus layout moves the panel (language, theme) out of the
          // action menu into its Settings menu.
          if (
            !Viewer.actionMenu?.contains(event.target) &&
            !Viewer.actionMenuPanel?.contains(event.target) &&
            !Viewer.embedConfiguratorPanel?.contains(event.target)
          ) {
            Viewer.closeActionMenu();
          }
        });
        Viewer.bindEventListener(document, "click", (event) => {
          if (Viewer.statusNoticeCurrent?.key !== "keyboard-shortcuts-hint") return;
          if (Viewer.statusNotice?.contains(event.target)) return;
          if (Viewer.editorToolbarButtons?.help?.contains(event.target)) return;
          Viewer.dismissStatusNotice("keyboard-shortcuts-hint");
        });

        Viewer.handHint.innerHTML = `<img src="${core.DFG_ASSETS}/img/hand-hint.png" alt="Hand hint" width=48 height=48 title="Hand hint animation"/>`;
        
        Viewer.rect = core.container.getBoundingClientRect();
        if (core.viewerWrapper === core.container && core.CONFIG.viewer?.scaleContainer) {
          const scale = {
            x: Number(core.CONFIG.viewer.scaleContainer.x || 1),
            y: Number(core.CONFIG.viewer.scaleContainer.y || 1),
          };
          Viewer.baseContainerRect = {
            width: Viewer.rect.width / scale.x,
            height: Viewer.rect.height / scale.y,
          };
        }
        core.guiContainer.style.maxHeight = `${Viewer.rect.height - 20}px`;

        Viewer.fileElement = document.getElementsByClassName("field--type-file");
        Viewer.syncFileFieldHeight(core.CONFIG.viewer.canvasDimensions.y);

        // Gallery is (re)built once the initial model load below has
        // actually finished - see the buildGallery() call after that
        // if/else chain. Building it here instead would run before
        // core.fileObject holds anything (it's still the empty default
        // from viewer-defaults.js at this point), so the per-model
        // thumbnails in thumbnail-gallery.js would resolve against the
        // wrong - empty - model and show mismatched/dummy content on the
        // very first page load, never getting corrected afterwards since
        // nothing else called buildGallery() again.
      }

      Viewer.controls = new OrbitControls(core.camera, core.renderer.domElement);
      Viewer.controls.target.set(0, 100, 0);
      Viewer.controls.enableDamping = true;
      Viewer.controls.dampingFactor = 0.05;
      Viewer.controls.enableRotate = true;

      if (core.PRESENTATION_MODE) {
        //TODO
        Viewer.controls.autoRotate = true;
        Viewer.controls.autoRotateSpeed = 1.5; // in seconds
        document.body.classList.add("presentation-mode");
        document.documentElement.classList.add("presentation-mode");
        core.renderer.setClearColor(0x000000, 0);
      }
      if (typeof Viewer.urlOptions.autoRotate === "boolean") {
        Viewer.controls.autoRotate = Viewer.urlOptions.autoRotate;
      }
      if (Number.isFinite(Viewer.urlOptions.autoRotateSpeed)) {
        Viewer.controls.autoRotateSpeed = Viewer.urlOptions.autoRotateSpeed;
      }
      if (Viewer.urlOptions.disableInteraction || core.PRESENTATION_MODE) {
        Viewer.controls.enabled = false;
        Viewer.controls.enableRotate = false;
        Viewer.controls.enablePan = false;
        Viewer.controls.enableZoom = false;
      }
      Viewer.controls.update();
      setCore('controls', Viewer.controls);
      Viewer.initViewHelper();
      if (isPanelDockEnabled(Viewer)) installPanelDock();
      setCore('GESTURE', Viewer.GESTURE);
      setCore('lastTime', Viewer.lastTime);
      setCore('helperObjects', Viewer.helperObjects);

      if (!core.PRESENTATION_MODE) {
        Viewer.transformControl = new TransformControls(core.camera, core.renderer.domElement);
        Viewer.transformControl.rotationSnap = null;
        Viewer.transformControl.scaleSnap = null;
        Viewer.transformControl.space = "local";
        Viewer.transformControl.addEventListener("change", Viewer.render);
        Viewer.transformControl.addEventListener("objectChange", () => {
          Viewer.changeScale();
          Viewer.syncOutlineClippingTransform();
          Viewer.calculateObjectScale();
        });
        Viewer.transformControl.addEventListener("mouseUp", () => {
          Viewer.syncOutlineClippingTransform();
          Viewer.calculateObjectScale();
        });
        Viewer.transformControl.addEventListener("dragging-changed", function (event) {
          core.controls.enabled = !event.value;
        });
        core.scene.add(Viewer.transformControl.getHelper());
        setCore('transformControl', Viewer.transformControl);

        Viewer.transformControlLight = new TransformControls(core.camera, core.renderer.domElement);
        Viewer.transformControlLight.space = "local";
        Viewer.transformControlLight.addEventListener("change", Viewer.render);
        Viewer.transformControlLight.addEventListener("objectChange", Viewer.changeLightRotation);
        Viewer.transformControlLight.addEventListener(
          "dragging-changed",
          function (event) {
            core.controls.enabled = !event.value;
          }
        );
        core.scene.add(Viewer.transformControlLight.getHelper());
        setCore('transformControlLight', Viewer.transformControlLight);

        Viewer.transformControlLightTarget = new TransformControls(
          core.camera,
          core.renderer.domElement
        );
        Viewer.transformControlLightTarget.space = "global";
        Viewer.transformControlLightTarget.addEventListener("change", Viewer.render);
        Viewer.transformControlLightTarget.addEventListener(
          "objectChange",
          Viewer.changeLightRotation
        );
        Viewer.transformControlLightTarget.addEventListener(
          "dragging-changed",
          function (event) {
            core.controls.enabled = !event.value;
          }
        );
        core.scene.add(Viewer.transformControlLightTarget.getHelper());
        setCore('transformControlLightTarget', Viewer.transformControlLightTarget);

        setCore('clippingPlanes', Viewer.clippingPlanes);
        setCore('selectObjectHierarchy', Viewer.selectObjectHierarchy);

      }

      Viewer.GESTURE.handPx *= Math.min(window.innerWidth / 1200, 1);

      Viewer._ext = core.fileObject.extension.toLowerCase();
      if (Viewer.SUPPORTED_ARCHIVES.includes(Viewer._ext)) {
        Viewer.archiveType = Viewer._ext;
      }
      
      core.autoPath = "";

      if (core.isLocalPreview && !core.PRESENTATION_MODE && !core.SANDBOX_MODE) {
        const viewerElement = document.getElementById('DFG_3DViewer');
        // #example-model-picker/#example-model-select only exist as static
        // markup in this repo's own index.html. A real deployment (Drupal/
        // WissKI) renders its own page template, which never includes them -
        // so on forceLocalPreview:true there, document.getElementById found
        // nothing and this whole block silently no-opped. Build the same
        // markup on the fly when it's missing, so local-preview mode works
        // regardless of which page embeds the viewer.
        let picker = document.getElementById('example-model-picker');
        let selectModel = document.getElementById('example-model-select');
        let themeToggle = document.getElementById('example-theme-toggle');
        let uploadModelButton = document.getElementById('uploadModel');
        let loginButton = document.getElementById('loginButton');
        let browseModelsButton = document.getElementById('browseModelsButton');
        let openLocalFileButton = document.getElementById('openLocalFileButton');
        let browseManifestsButton = document.getElementById('browseManifestsButton');
        let manageUsersButton = document.getElementById('manageUsersButton');
        if (!picker && !selectModel && viewerElement) {
          const header = Viewer.createViewerPageHeader();
          picker = header.querySelector('#example-model-picker');
          selectModel = header.querySelector('#example-model-select');
          themeToggle = header.querySelector('#example-theme-toggle');
          uploadModelButton = header.querySelector('#uploadModel');
          loginButton = header.querySelector('#loginButton');
          browseModelsButton = header.querySelector('#browseModelsButton');
          openLocalFileButton = header.querySelector('#openLocalFileButton');
          browseManifestsButton = header.querySelector('#browseManifestsButton');
          manageUsersButton = header.querySelector('#manageUsersButton');
          // An embedded viewer is the viewer alone: the header still reads
          // the model from the address, but is not shown.
          if (!Viewer.isEmbedMode()) viewerElement.parentNode.insertBefore(header, viewerElement);
        }
        // The header buttons' panels drop down below them (ui/panel-window.js).
        // On a desktop they open on hover too, like submenus (ui/hover-open.js).
        const openUnder = (button, open, panelKey, close) => {
          const show = (event) => {
            open.call(Viewer, event);
            anchorPanelUnder(Viewer[panelKey], button);
          };
          const hover = bindHoverOpen(Viewer, button, {
            panel: () => Viewer[panelKey],
            isOpen: () => Viewer[panelKey]?.hidden === false,
            open: () => show(),
            close: () => close.call(Viewer),
          });
          return (event) => {
            if (hover.consumeClick()) {
              event?.preventDefault?.();
              return;
            }
            show(event);
          };
        };
        if (loginButton) {
          Viewer.loginButton = loginButton;
          Viewer.updateLoginMenuEntryState();
          // In the app the account panel drops down under its button too
          // (otherwise it sits inside the viewer, below the gallery).
          Viewer.bindEventListener(loginButton, "click", (event) => {
            Viewer.openLoginPanel(event);
            if (isAppBuild()) anchorPanelUnder(Viewer.loginPanel, loginButton);
          });
        }
        if (manageUsersButton) {
          Viewer.manageUsersButton = manageUsersButton;
          Viewer.updateAdminMenuEntryState();
          Viewer.bindEventListener(manageUsersButton, "click", Viewer.openAdminPage.bind(Viewer));
        }
        if (uploadModelButton) {
          Viewer.uploadModel = uploadModelButton;
          Viewer.updateUploadMenuEntryState();
          Viewer.bindEventListener(uploadModelButton, "click", openUnder(uploadModelButton, Viewer.openUploadPanel, "uploadPanel", Viewer.closeUploadPanel));
        }
        // ExHUB, the repository: the same button on a page and in the app,
        // always there (ui/models-panel.js). In the app it goes through
        // ui/models-source.js, which remembers it and knows the plan's lock.
        if (browseModelsButton) {
          browseModelsButton.innerHTML = '<span class="browse-models-icon" aria-hidden="true"></span>';
          const browseModelsLabel = t("menu.openModelsPanel", "ExHUB - models in the repository");
          browseModelsButton.setAttribute("aria-label", browseModelsLabel);
          browseModelsButton.setAttribute("title", browseModelsLabel);
          Viewer.bindEventListener(
            browseModelsButton,
            "click",
            isAppBuild()
              ? Viewer.toggleExhub.bind(Viewer)
              : openUnder(browseModelsButton, Viewer.openModelsPanel, "modelsPanel", Viewer.closeModelsPanel)
          );
          if (isAppBuild()) Viewer.applyModelsSourceLocks?.();
        }
        if (openLocalFileButton) {
          openLocalFileButton.innerHTML = '<span class="open-local-file-icon" aria-hidden="true"></span>';
          // The app: one button for the device, ExHUB and the examples
          // (ui/models-source.js), besides ExHUB's own.
          const openLocalFileLabel = isAppBuild()
            ? t("menu.openModels", "Models")
            : t("menu.openLocalFile", "Models on this device");
          openLocalFileButton.setAttribute("aria-label", openLocalFileLabel);
          openLocalFileButton.setAttribute("title", openLocalFileLabel);
          Viewer.bindEventListener(
            openLocalFileButton,
            "click",
            isAppBuild()
              ? Viewer.toggleModelsSource.bind(Viewer)
              : openUnder(openLocalFileButton, Viewer.openLibraryPanel, "libraryPanel", Viewer.closeLibraryPanel)
          );
        }
        // The example manifests, as a list with what each one contains
        // (ui/examples-panel.js). The app reaches them through its "Models"
        // button instead (ui/models-source.js); hidden there (main.css).
        // The main content, so a labelled button, not one more round icon,
        // pulsing until the scenes have been opened once (scenes-hint.js).
        if (browseManifestsButton) {
          const browseManifestsLabel = t("menu.openExampleManifests", "4D scenes");
          browseManifestsButton.innerHTML = '<span class="browse-manifests-icon" aria-hidden="true"></span><span class="browse-manifests-label"></span><span class="browse-manifests-chevron" aria-hidden="true"></span>';
          browseManifestsButton.setAttribute("aria-haspopup", "dialog");
          browseManifestsButton.setAttribute("aria-expanded", "false");
          browseManifestsButton.querySelector(".browse-manifests-label").textContent = browseManifestsLabel;
          browseManifestsButton.setAttribute("aria-label", browseManifestsLabel);
          browseManifestsButton.setAttribute("title", browseManifestsLabel);
          Viewer.bindEventListener(browseManifestsButton, "click", openUnder(browseManifestsButton, Viewer.toggleExamplesPanel, "examplesPanel", Viewer.closeExamplesPanel));
        }
        // The app build's own controls (app-hooks.js).
        Viewer.initAppUi?.();
        // updateAdminMenuEntryState() above only ran against Viewer.authState
        // as it stood before any auth check - undefined on a fresh load - so
        // "Manage users" stayed hidden even for an already-logged-in admin
        // until something else (opening the upload panel, logging in)
        // happened to call refreshAuthState() first. Do that once up front so
        // an admin's session is recognized, and the button shown, right away.
        Viewer.refreshAuthState?.();
        // On a phone the row folds into one button over the viewer.
        if (!Viewer.isEmbedMode()) Viewer.pageHeaderFold ||= foldPageHeader(Viewer);
        // The way to the scenes pulses until they are opened once.
        if (!Viewer.isEmbedMode()) showScenesHint();
        if (picker && selectModel && viewerElement) {
          Viewer.updateLocalPreviewLabels();
          const localurl = new URL(window.location.href);
          let selectedModel = localurl.searchParams.get('model');
          // Through the intro: its model (the synagogue), loaded while the
          // intro plays, over the one opened last - and remembered as such.
          const introModel = !selectedModel && this.introShown ? introModelUrl(core.CONFIG.viewer.intro) : null;
          if (introModel) {
            selectedModel = introModel;
            try {
              localStorage.setItem('dfg3dviewer-example-model', introModel);
            } catch {
              // no storage: only this time
            }
          }
          if (!selectedModel) {
            selectedModel = localStorage.getItem('dfg3dviewer-example-model');
          }
          // Not in the app bundle any more (rollup.config.js) - a device that
          // last opened it gets the progressive one instead.
          if (BUILD === 'mobile' && selectedModel === './examples/WolpaSynagogue.glb') {
            selectedModel = './examples/WolpaSynagogue-progressive.glb';
          } else if (BUILD === 'mobile' && selectedModel && isHiddenInApp(selectedModel)) {
            // A box.* sample, replaced by the Tempietto ones: the default model.
            selectedModel = null;
          } else if (selectedModel && !isOnline()
            && getExampleModels().some((entry) => entry.online && entry.url === selectedModel)) {
            // An example from the site, and no network: the default model.
            selectedModel = null;
          }
          // The app's first model (mobile.defaultModel, rollup.config.js).
          if (!selectedModel) {
            selectedModel = core.CONFIG?.mobile?.defaultModel || null;
          }
          if (!selectedModel) {
            selectedModel = viewerElement.getAttribute('3d');
          }
          if (!selectedModel) {
            selectedModel = './examples/tempietto/Tempietto.glb';
          }
          core.autoPath = selectedModel;
          picker.style.display = 'inline-flex';
          renderExampleModelOptions(selectModel);
          selectExampleModel(selectModel, selectedModel);
          Viewer.watchExampleModelList(selectModel);
          setModelAttribute(viewerElement, selectedModel);
          if (themeToggle) {
            themeToggle.hidden = true;
          }

          selectModel.addEventListener('change', async () => {
            // core.fileObject is a single shared, mutable object: a second
            // switch mutates it synchronously (at the top of
            // mainLoadModelWrapper) before this first switch's own load
            // finishes awaiting. Without this token, the first switch's
            // slower-to-resolve buildGallery() call could run after the
            // second switch's, reading fileObject values that no longer
            // match the model actually on screen - stamp+check a generation
            // number so a superseded switch skips rebuilding the gallery.
            const switchGeneration = (this.exampleModelSwitchGeneration ?? 0) + 1;
            this.exampleModelSwitchGeneration = switchGeneration;
            // One of the examples: no longer a scene or another model's name.
            delete selectModel.dataset.sceneName;
            delete selectModel.dataset.modelName;
            core.autoPath = selectModel.value;
            window.localStorage.setItem('dfg3dviewer-example-model', selectModel.value);
            this.resetLoadedModelState();
            await this.mainLoadModelWrapper();
            if (switchGeneration !== this.exampleModelSwitchGeneration) return;
            // Rebuild the gallery after the switch so it picks up the newly
            // loaded model's own thumbnails (see thumbnail-gallery.js) -
            // otherwise it keeps showing whatever was built for the example
            // loaded at page startup until a manual refresh.
            const galleryCfg = core.CONFIG.viewer?.gallery;
            if ((galleryCfg?.build === true || galleryCfg?.buildFake === true) && !core.SANDBOX_MODE && !this.isEmbedMode()) {
              this.buildGallery();
            }
          });
        }
      }
      if ((core.isLocalPreview || core.SANDBOX_MODE) && !core.PRESENTATION_MODE) {
        Viewer.creditsWrapper = await createCreditsElement();
        if (Viewer.creditsWrapper) {
          // A window over the viewer, like the models panel: closed until
          // opened from Help → Credits; dragged by its header, one window
          // at a time, closed by a click on the model or Back.
          const credits = Viewer.creditsWrapper;
          core.container.appendChild(credits);
          const close = () => Viewer.toggleCredits(false);
          credits.querySelector(".credits-close")?.addEventListener("click", close);
          makePanelWindow(Viewer, credits, credits.querySelector(".credits-header"), close);
          Viewer.updateEditorToolbarLabels();
          Viewer.updateEditorToolbarState();
        }
      }
      if (core.SANDBOX_MODE) {
        Viewer.prepareSandboxScene();
      } else if (!core.PRESENTATION_MODE) {
        const sourceType = core.CONFIG.entity.metadata.sourceType.toLowerCase();
        log.debug(`Metadata source: ${sourceType || "(none)"}`);
            
        if (window.__E2E__) {
          try {
            await Viewer.mainLoadModelWrapper();
          } catch (error) {
            Viewer.reportError(error, {
              context: "E2E model load error",
            });
          }
        } 
        else if (sourceType === "drupal") {
          try {
            if (core.CONFIG.entity.metadata.exportUrl && core.CONFIG.entity.metadata.exportUrl !== "") 
            {
              const response = await fetch(core.CONFIG.viewer.exportPath + core.CONFIG.entity.id, 
              {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Accept': 'application/xml'
                },
                body: JSON.stringify({
                  id: core.CONFIG.entity.id,
                  domain: core.CONFIG.metadataUrl
                })
              });

              if (!response.ok) {
                throw new Error(`XML export failed: ${response.status}`);
              }

              const xmlText = await response.text();

              const parser = new DOMParser();
              const doc = parser.parseFromString(xmlText, 'application/xml');
              Viewer.pendingAnnotationsXml = Viewer.extractAnnotationsXmlFromExportDocument(doc);

              core.autoPath = '';

              const nodes = doc.getElementsByTagName('*');
              for (let i = 0; i < nodes.length; i++) {
                const node = nodes[i];
                if (
                  node.tagName?.includes('converted_file') &&
                  node.textContent
                ) {
                  core.autoPath = node.textContent;
                  break;
                  }
                }
            }
            await Viewer.mainLoadModelWrapper({ conversionOf: true });
          } catch (err) {
            Viewer.reportError(err, {
              context: core.isLightweight ? "Lightweight model load error" : "Metadata load error",
            });
          }
        } else if (sourceType === "iiif" || sourceType === "aim3if") {
          await Viewer.setupManifestSource(sourceType);
        } else {
          log.debug(`Custom metadata source: ${core.CONFIG.entity.metadata.sourceType || "(none)"}`);
          try {
            switch(core.CONFIG.entity.metadata.sourceType.substring(0, 6).toLowerCase()) {
              case "drupal":
                log.debug(`Metadata URL: ${core.CONFIG.entity.metadata.url}`);

                break;
              case "file": //TODO: add more sources
                break;
            }
            // Load model for custom metadata sources
            await Viewer.mainLoadModelWrapper();
          } catch (error) {
            Viewer.reportError(error, {
              context: core.isLightweight ? "Lightweight model load error" : "Custom metadata load error",
            });
          }
        }
      } else {
        await Viewer.mainLoadModelWrapper();
      }

      // gallery.build gates the real Drupal-field-based gallery; it's
      // forced false for the test/dev rollup targets since there's no
      // Drupal DOM to scrape there (see rollup.config.js). buildFake is
      // the separate, dedicated opt-in for the local-testing fallback
      // (see thumbnail-gallery.js), so it must still reach buildGallery()
      // even when the real gallery is switched off. This runs here, after
      // the initial load above has settled core.fileObject, so the very
      // first page load shows thumbnails matching whatever actually ended
      // up on screen instead of momentarily-correct-then-stale content.
      const initialGalleryCfg = core.CONFIG.viewer.gallery;
      if ((initialGalleryCfg?.build === true || initialGalleryCfg?.buildFake === true) && !core.SANDBOX_MODE && !this.isEmbedMode()) {
        Viewer.buildGallery();
      }

      core.renderer.setPixelRatio(devicePixelRatio);
      const update = () => Viewer.updateSize();

      Viewer.bindEventListener(window, 'resize', update);

      Viewer.resizeObserver = new ResizeObserver(update);
      Viewer.resizeObserver.observe(core.viewerWrapper);
      // On the standalone and embed pages the viewer is a flex item sized by
      // the page (flex-basis 0, see main.css / embed.html), not by its
      // canvas, so it is safe to follow its own size too - e.g. when the
      // gallery above it appears and takes some of the height.
      if (core.container !== core.viewerWrapper && core.container.closest(".viewer-standalone-page, .viewer-embed-page")) {
        Viewer.resizeObserver.observe(core.container);
      }


      Viewer.bindEventListener(document, 'fullscreenchange', Viewer.onFullscreenChange);

      const onOrientationChange = () => setTimeout(update, 100);
      Viewer.bindEventListener(window, 'orientationchange', onOrientationChange);
	  }
  },
  render() {
    core.controls?.update();
    core.renderer?.render(core.scene, core.camera);
  }
};

attachLocalizationTheme(Viewer);
attachLoadingStatus(Viewer);
attachMaterialsEditor(Viewer);
attachPerformance(Viewer);
attachPublishCheck(Viewer);
attachShadingEditor(Viewer);
attachUpAxisEditor(Viewer);
attachAnnotations(Viewer);
attachPicking(Viewer);
attachContextMenu(Viewer);
attachBackNavigation(Viewer);
attachFaceAreaSelection(Viewer);
attachPointCloudPanel(Viewer);
attachVolumePanel(Viewer);
attachAudioPanel(Viewer);
attachSceneSounds(Viewer);
attachLiveData(Viewer);
attachLiveLink(Viewer);
attachSceneAcoustics(Viewer);
attachNarration(Viewer);
attachImagePanel(Viewer);
attachModelUnits(Viewer);
attachMeasurement(Viewer);
attachAnimations(Viewer);
attachTimeline(Viewer);
attachCompare(Viewer);
attachVariantAdd(Viewer);
attachPhotoOverlay(Viewer);
attachPhotoOnSite(Viewer);
attachSunStudy(Viewer);
attachWeatherLazy(Viewer);
attachSurroundings(Viewer);
attachSceneSuggest(Viewer);
attachWebXR(Viewer);
attachTour(Viewer);
attachAnnotationSpread(Viewer);
attachAnnotationStack(Viewer);
attachCertainty(Viewer);
// "Save as .one4d" (one/one-export.js, loaded on first use). `save: false`
// returns the container without downloading it; `coarse: false` leaves out
// the light first level made for a heavy single-level mesh.
const oneExportProgress = (step) => {
  if (step === "coarse") toastHelper("oneExportCoarse", "info", { key: "one-export", replace: true });
};
// The signature of the .one4d shown (one/one-signature.js): { status:
// "unsigned" | "valid" | "invalid" | "unsupported" | "changed", keyId,
// signer, signed, trusted, changed: [paths] }, or null for another model.
Viewer.getOneSignature = () => core.oneContainer?.signatureState || null;
Viewer.exportOneContainer = async function exportOneContainer({ save = true, coarse = true } = {}) {
  toastHelper("oneExportStarted", "info", { key: "one-export", replace: true });
  try {
    const { exportOneContainer: run } = await import("./one/one-export.js");
    const result = await run(Viewer, { save, coarse, onProgress: oneExportProgress });
    toastHelper(result.linked.length ? "oneExportedWithLinks" : "oneExported", result.linked.length ? "warning" : "success", {
      key: "one-export", replace: true, duration: 8000,
      fileName: result.fileName, parts: result.manifest.parts.length, embedded: result.embedded.length, linked: result.linked.length,
    });
    return result;
  } catch (error) {
    if (error?.extension) toastHelper("oneExportUnsupported", "warning", { key: "one-export", replace: true, extension: error.extension });
    else reportViewerError(error, { context: "Saving as .one4d failed" });
    return null;
  }
};
// "Save .one4d to the repository": the same container, sent to the worker
// as an upload (ui/upload-panel.js uploadFileToRepository) with the
// metadata form filled from it; the uploaded model then opens. The files
// are gathered first; the light first level (a checkbox of the form, on by
// default) is made and the container written once the form is sent.
Viewer.uploadOneContainer = async function uploadOneContainer() {
  if (!Viewer.canUploadToRepository()) return false;
  toastHelper("oneUploadPreparing", "info", { key: "one-export", replace: true });
  let one;
  let prepared;
  let fileName;
  try {
    one = await import("./one/one-export.js");
    prepared = await one.prepareOneExport(Viewer);
    fileName = one.oneExportFileName();
  } catch (error) {
    if (error?.extension) toastHelper("oneExportUnsupported", "warning", { key: "one-export", replace: true, extension: error.extension });
    else reportViewerError(error, { context: "Saving as .one4d failed" });
    return false;
  }
  const { modelMetadataFromOne } = await import("./one/one-model-metadata.js");
  const options = one.coarseCandidates(prepared).length ? [{
    name: "coarse",
    label: t("modelMetadata.oneCoarse", "Add a light first level (opens in seconds; the full model streams in behind it)"),
    hint: t("modelMetadata.oneCoarseHint", "Made here, from the model's own geometry and textures: it takes a while for a big model."),
    checked: true,
  }] : [];
  const size = Object.values(prepared.files).reduce((sum, data) => sum + data.byteLength, 0);
  return Viewer.uploadFileToRepository({ name: fileName, size }, {
    initial: modelMetadataFromOne(prepared.manifest),
    options,
    finalize: async (chosen) => {
      try {
        const coarse = chosen.find((item) => item.name === "coarse")?.checked ?? false;
        const result = await one.finishOneExport(prepared, { coarse, onProgress: oneExportProgress });
        result.problems.forEach((problem) => console.warn(`[one export] ${problem}`));
        return new File([result.bytes], fileName, { type: "model/vnd.one4d+zip" });
      } catch (error) {
        reportViewerError(error, { context: "Saving as .one4d failed" });
        return null;
      }
    },
  });
};
// Where models can be uploaded: a worker behind the page and its upload
// button (not the Drupal module, an embed or the sandbox).
Viewer.canUploadToRepository = function canUploadToRepository() {
  return Boolean(Viewer.uploadModel && hasRemote() && typeof Viewer.uploadFileToRepository === "function");
};
attachRakingLight(Viewer);
attachSceneLights(Viewer);
attachLightsPanel(Viewer);
attachLightMarkers(Viewer);
attachSceneCameras(Viewer);
attachCamerasPanel(Viewer);
attachCameraMarkers(Viewer);
attachViewHelper(Viewer);
attachClipping(Viewer);
attachEmbedConfigurator(Viewer);
attachLoginPanel(Viewer);
attachUploadPanel(Viewer);
attachModelsPanel(Viewer);
attachModelMetadata(Viewer);
attachLibraryPanel(Viewer);
attachModelsSource(Viewer);
attachExamplesPanel(Viewer);
attachValidationReport(Viewer);
attachManifestPreview(Viewer);
attachGroundPanel(Viewer);
attachEventLogPanel(Viewer);
// From the start, so the log has the console's errors of the loading too.
installEventLog();
attachIfcQuery(Viewer);
attachVariantsReview(Viewer);
attachAppUi(Viewer);
attachAdminPanel(Viewer);
attachWindowControls(Viewer);


export async function expectWebGL(page, showToast) {
  await expect
    .poll(async () => {
      return page.evaluate(() => {
        const canvas = document.querySelector('canvas');

        if (!canvas) return false;

        return !!(
          canvas.getContext('webgl2') ||
          canvas.getContext('webgl')
        );
      });
    }, {
      timeout: 5000,
      message: 'WebGL context not available',
    })
    .toBeTruthy();
}

window.Viewer = Viewer;

(async () => {
  try {
    await Viewer.MainInit();
  } catch (error) {
    Viewer.renderFatalError(error);
  }
})();
