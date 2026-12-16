import THREE from "./init.js";

import { core } from "./core.js";
import { isAppBuild } from "./remote.js";
import { t } from "./i18n-utils.js";
import { AO_INTENSITY_MAX, applyRenderingSettings, getRenderingSettings, renderToneMappingPreviews } from "./rendering.js";
import { changeBackground, toastHelper } from './viewer-utils.js';
import { MODEL_UNITS } from "./editor/model-units.js";
import { UP_AXES } from "./up-axis.js";
import { upAxisLabel } from "./editor/up-axis.js";
import { isBugReportEnabled, reportBug } from "./bug-report.js";
import { canReplayIntro, replayIntro } from "./intro-overlay.js";
import { TOOL_PANEL_OPEN_EVENT } from "./ui/tool-panel-chrome.js";
import { appToolbarTools } from "./app-features.js";
import { expandMetadata, isMetadataWindowOpen } from "./metadata.js";
import {
  buildMenuToolbar,
  isMenuToolbar,
  isMenuToolbarEnabled,
  MENU_SKIPPED_TOOLS,
  menuToolbarBottomEdge,
  updateMenuToolbarLabels,
  updateMenuToolbarState,
} from "./ui/menu-toolbar.js";
import { syncFormatTools } from "./ui/format-tools.js";
import { filterTools } from "./ui/tool-filter.js";

const BUILD = (typeof __BUILD__ !== "undefined") ? __BUILD__ : "";

export function getEditorToolbarIcon(icon) {
  const icons = {
    moveToolbar: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="7" r="1.4" fill="currentColor"/><circle cx="16" cy="7" r="1.4" fill="currentColor"/><circle cx="8" cy="12" r="1.4" fill="currentColor"/><circle cx="16" cy="12" r="1.4" fill="currentColor"/><circle cx="8" cy="17" r="1.4" fill="currentColor"/><circle cx="16" cy="17" r="1.4" fill="currentColor"/></svg>',
    orbit: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 0 9 9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M16.5 2.75 21 3.5l-.75 4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.25" fill="currentColor"/></svg>',
    move: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M3 12h18M12 3l-2.5 2.5M12 3l2.5 2.5M12 21l-2.5-2.5M12 21l2.5-2.5M3 12l2.5-2.5M3 12l2.5 2.5M21 12l-2.5-2.5M21 12l-2.5 2.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    rotate: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6.5A7.5 7.5 0 1 1 5 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M8 3.5v3H5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    scale: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 8h8v8H8zM5 5h4M5 5v4M19 19h-4M19 19v-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    upAxis: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20V4M8 8l4-4 4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 20h14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    lightMove: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 5 13h5l-1 8 7-10h-5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    lightTarget: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    // Blender's camera: a frame, the lens beside it, a triangle on top.
    cameras: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10h12v9H3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="m15 12.5 5-3v10l-5-3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M6 7.5h6L9 3.5z" fill="currentColor"/></svg>',
    lights: '<svg viewBox="0 0 24 24" aria-hidden="true"> <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.8"/> <path d="M12 4V7M12 17v3M4 12h3M17 12h3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/> <path d="M6.5 6.5l2 2M15.5 15.5l2 2M17.5 6.5l-2 2M8.5 15.5l-2 2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/> </svg>',
    materials: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l8 4v8l-8 4-8-4V6l8-4z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 6l8 4M12 6v8M12 14l-8-4" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    shading: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    shadingStandard: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="currentColor" opacity="0.15"/><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="9" cy="9" r="2" fill="currentColor" opacity="0.6"/></svg>',
    shadingPhong: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="9" cy="9" r="2.2" fill="currentColor"/></svg>',
    shadingLambert: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="currentColor" opacity="0.25"/><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    shadingToon: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M6 9a6.5 6.5 0 0 1 9-3M6.5 15a6.5 6.5 0 0 0 8 2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    shadingOriginal: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M6.5 15.5c2-3 4-1 5.5-3.5s3.5-3 5.5-1.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="9" cy="9" r="1.4" fill="currentColor"/></svg>',
    shadingFlat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4 19 8v8l-7 4-7-4V8z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 4v8m0 0 7-4m-7 4-7-4m7 4v8" fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.7"/><path d="M12 12 19 8v8l-7 4z" fill="currentColor" opacity="0.3"/></svg>',
    shadingClay: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 18c0-4 2.5-6 4-9 1-2 2-4 3-4s2 2 3 4c1.5 3 4 5 4 9z" fill="currentColor" opacity="0.25"/><path d="M5 18c0-4 2.5-6 4-9 1-2 2-4 3-4s2 2 3 4c1.5 3 4 5 4 9zM4 18h16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/></svg>',
    shadingMatcap: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="currentColor" opacity="0.2"/><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M7 10a5.5 5.5 0 0 1 5-4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M15 18.5a7 7 0 0 0 3.5-4" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" opacity="0.7"/></svg>',
    shadingNormals: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 17c4-4 12-4 16 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M7.5 14.5 6 9m6 4V6.5m4.5 8L18 9" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="m4.6 10.6 1.3-1.8 1.9 1.1M10.3 8.2 12 6.3l1.7 1.9M16.2 9.9l1.9-1.1 1.3 1.8" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    sunStudy: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.2" fill="currentColor"/><path d="M9 1.5v2M9 12.5v2M2.5 8h2M13.5 8h2M4.4 3.4l1.4 1.4M12.2 11.2l1.4 1.4M4.4 12.6l1.4-1.4M12.2 4.8l1.4-1.4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><path d="M8 20h13l-4-6-3 3-2-2z" fill="currentColor" opacity="0.55"/></svg>',
    rakingLight: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 19h18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M7 19c1-2 2-2 3 0s2 2 3 0 2-2 3 0 2 2 3 0" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="5" cy="7" r="2.2" fill="currentColor"/><path d="M8 8.5 19 13M8 10.5 15 15.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" opacity="0.7"/></svg>',
    rakingDirection: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="2.5 2.5"/><circle cx="17.7" cy="6.3" r="2.3" fill="currentColor"/><path d="M12 12l4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    rakingHeight: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19h16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M6 19a10 10 0 0 1 3-7" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><path d="M6 19 17 9" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="18.5" cy="7.5" r="2" fill="currentColor"/></svg>',
    rakingSweep: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12a7 7 0 1 1-2.05-4.95" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M17.5 3.5v4h-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="12" r="2" fill="currentColor"/></svg>',
    ambientOcclusion: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 18V8l4-3h12v10l-4 3z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M8 5v13M8 18H4m4 0h8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M8 18l1-1h6v-9l1-3" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity="0.35"/></svg>',
    shadingCustom: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 8-5 4 5 4M15 8l5 4-5 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    ambientLight: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    //cameraLight: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h3l2-2h4l2 2h3v10H5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="13" r="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    weather: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 15.5a4 4 0 0 1-.4-7.98A5.5 5.5 0 0 1 17.2 8.1 3.75 3.75 0 0 1 17 15.5z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M8 18.5l-1 2.5M12 18.5l-1 2.5M16 18.5l-1 2.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
    seasons: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19C5 10 10 5 19 5c0 9-5 14-14 14z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M5 19l8-8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
    surroundings: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 21h19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M4 21v-7.5L7.5 10.5 11 13.5V21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M14 21V8h4.5v13M14 8l2.25-4L18.5 8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
    sceneSuggest: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 20 10-10" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="m14 10 2-2" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M17 3v3M15.5 4.5h3M20 9v2M19 10h2M10 3v2M9 4h2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    environmentMap: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 19 7v10l-7 4-7-4V7z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 3v18M5 7l7 4 7-4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><circle cx="18.25" cy="5.75" r="1.25" fill="currentColor"/></svg>',
    rendering: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 3.5 15.5 12M20.5 12l-8.5 3.5M12 20.5 8.5 12M3.5 12l8.5-3.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    toneMapping: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4v16h16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 20c5 0 6-11 16-12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    antialias: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4v-4h4v-4h4V8h4V4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" opacity="0.45"/><path d="M4 20 20 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    color: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a5 5 0 0 0-5 5c0 2.8 5 9 5 9s5-6.2 5-9a5 5 0 0 0-5-5Z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 14.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Z" fill="currentColor"/></svg>',
    intensity: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    picking: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 3 8 8-4 1 2 5-2.5 1-2-5-3 3Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    resetCamera: '<svg viewBox="0 0 24 24" aria-hidden="true"> <path d="M9 4H4v5M15 4h5v5M20 15v5h-5M4 15v5h5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/> <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.8"/> </svg>',
    resetSettings: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7.5A8 8 0 1 1 4 14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M5 3.5v4h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 8v4l2.5 1.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    preview: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16v12H4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="m8 14 2.5-3 2.5 2 2-3 3 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    generateThumbnails: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    save: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h11l3 3v13H5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M8 4v5h8M9 18h6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    mainMenu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2 2.2 3-.2.8 2.9 2.6 1.4-1 2.8 1 2.8-2.6 1.4-.8 2.9-3-.2L12 21l-2-2.2-3 .2-.8-2.9-2.6-1.4 1-2.8-1-2.8 2.6-1.4.8-2.9 3 .2Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    advancedEditor: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M4 17h16M14 7h6M4 12h6M12 12h8M8 5v4M16 10v4M10 15v4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    immersive: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8.5A2.5 2.5 0 0 1 5.5 6h13A2.5 2.5 0 0 1 21 8.5v6a2.5 2.5 0 0 1-2.5 2.5h-3.2l-1.8-2.6a1.8 1.8 0 0 0-3 0L8.7 17H5.5A2.5 2.5 0 0 1 3 14.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="8" cy="11.5" r="1.7" fill="currentColor"/><circle cx="16" cy="11.5" r="1.7" fill="currentColor"/></svg>',
    fullScreen: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h5M4 4v5M20 4h-5M20 4v5M4 20h5M4 20v-5M20 20h-5M20 20v-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    displayHelperX: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 8l8 8M16 8 8 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    displayHelperY: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7 12 13 17 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M12 13v4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    displayHelperZ: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7h10M7 17h10M17 7 7 17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    visible: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12Z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    clippingPlanes: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 6h10v12H7z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 5v14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M7 6h5v12H7z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-dasharray="2.5 2.5" stroke-linejoin="round"/></svg>',
    ruler: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="9" width="16" height="6" rx="1.8" fill="none" stroke="currentColor" stroke-width="1.8"/> <path d="M7 9v2.5 M9.5 9v1.6 M12 9v2.5 M14.5 9v1.6 M17 9v2.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    measureDistance: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 17 12 9l7 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="5" cy="17" r="2" fill="currentColor"/><circle cx="12" cy="9" r="2" fill="currentColor"/><circle cx="19" cy="14" r="2" fill="currentColor"/></svg>',
    measureAngle: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 19H5L15 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M10.5 19a5.5 5.5 0 0 0-2.4-4.4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    measureArea: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7 14 4l6 9-8 7-7-5z" fill="currentColor" fill-opacity="0.25" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    measureDimensions: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 20 7.5v9L12 21l-8-4.5v-9z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M4 7.5 12 12l8-4.5M12 12v9" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
    measureClear: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    certainty: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 10.5h12M4 15h8M4 19.5h4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M17.5 16.5l1.5 1.5 3-3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    annotate: '<svg viewBox="0 0 24 24" aria-hidden="true"> <path d="M5 5h14v10H9l-4 4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/> <path d="M9 9h6M9 12h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/> </svg>',
    annotateAdd: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h14v11H9l-4 4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 8v5M9.5 10.5h5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    annotateImport: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h14v11H9l-4 4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 6.8v7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M8.8 10.8 12 14l3.2-3.2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    annotatePhotos: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m3 16 5-5 4 4 3-3 6 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="16" cy="9" r="1.6" fill="currentColor"/></svg>',
    annotateTour: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h14v11H9l-4 4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M10 7.2v5.6l4.6-2.8z" fill="currentColor"/></svg>',
    annotateExport: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h14v11H9l-4 4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 14.2V7.2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M8.8 10.2 12 7l3.2 3.2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    manifestPreview: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h9l3 3v6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M6 3v18h5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 8h5M9 11h3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M12 18s1.8-3.2 5-3.2 5 3.2 5 3.2-1.8 3.2-5 3.2-5-3.2-5-3.2z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="17" cy="18" r="1.2" fill="currentColor"/></svg>',
    IIIFexport: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h9l3 3v12H6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M15 3v3h3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 18V9" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M8.8 12.2L12 9l3.2 3.2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 21h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    oneExport: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7.5 12 3l8 4.5v9L12 21l-8-4.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M4 7.5 12 12l8-4.5M12 12v9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    oneUpload: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7.5 12 3l8 4.5v4M4 7.5v9L12 21l2-1.1M4 7.5 12 12l8-4.5M12 12v9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M18 22v-7m-3 3 3-3 3 3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    partAdd: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8 10 4l7 4v4.5M3 8v8l7 4 1.5-.9M3 8l7 4 7-4M10 12v8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M18.5 14v7M15 17.5h7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    variantAdd: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20h12M5 20V11l5-4 5 4v9" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M18 3v6M15 6h6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    IIIFimport: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h9l3 3v12H6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M15 3v3h3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 9v9" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M8.8 14.8 12 18l3.2-3.2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 21h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    hierarchy: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h5v5H4zM15 4h5v5h-5zM4 15h5v5H4zM15 15h5v5h-5zM9 6h6M9 17h6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    performance: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 1-9 9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M12 3a9 9 0 0 1 9 9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M12 12 15 9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>',
    ifcQuery: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V9l6-4 6 4v11z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M8 20v-5h4v5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M18.5 2.5l.8 1.9 1.9.8-1.9.8-.8 1.9-.8-1.9-1.9-.8 1.9-.8z" fill="currentColor"/></svg>',
    publishCheck: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 3.5h7v3h-7z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M7 5H4.5v16h10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M17 5h2.5v7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M8 11h6M8 15h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M18.5 15v2.2M18.5 20.8V23M15.2 19h2.2M19.6 19h2.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    validationReport: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3.5h6v3H9z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M7.5 5H5v16h14V5h-2.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M8.5 13.5l2.5 2.5 4.5-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    eventLog: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18H6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 8h6M9 12h6M9 16h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    modelDetails: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 11v5.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="7.75" r="1.1" fill="currentColor"/></svg>',
    credits: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M14.8 9.4a3.6 3.6 0 1 0 0 5.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    intro: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10 9.2v5.6l4.8-2.8z" fill="currentColor"/></svg>',
    statistics: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 18h16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M7 14v4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M12 10v8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M17 6v12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    performanceDefault: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 1-9 9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M12 3a9 9 0 0 1 9 9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M12 12 15 9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>',
    performanceHigh: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 1-9 9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M12 3a9 9 0 0 1 9 9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M12 12 15 9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="12" r="1.5" fill="#FF4136"/></svg>',
    performanceLow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 1-9 9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M12 3a9 9 0 0 1 9 9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M12 12 15 9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="12" r="1.5" fill="#2ECC40"/></svg>',
    expand: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    collapse: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 9l5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    projection: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8l5-3h7v14h-7l-5-3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M11 5v14" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M6 8v8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    wireframe: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 19 7v10l-7 4-7-4V7z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 3v18M5 7l7 4 7-4M5 17l7-4 7 4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
    screenshot: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5H5a2 2 0 0 0-2 2v2M17 5h2a2 2 0 0 1 2 2v2M17 19h2a2 2 0 0 0 2-2v-2M7 19H5a2 2 0 0 1-2-2v-2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    download: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M5 12l7 7 7-7M4 19h16a1 1 0 0 1 1 1v2H3v-2a1 1 0 0 1 1-1z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    background: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="6" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="2" fill="currentColor"/></svg>',
    backgroundLinear: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="6" y="6" width="12" height="12" rx="1.5" fill="currentColor"/></svg>',
    backgroundGradient: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="5.7" fill="currentColor" fill-opacity="0.18"/><circle cx="12" cy="12" r="3.1" fill="currentColor" fill-opacity="0.56"/><circle cx="12" cy="12" r="1.1" fill="currentColor"/></svg>',
    backgroundInner: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="5" fill="currentColor"/></svg>',
    backgroundOuter: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M3 3h18v18H3zM12 7.5a4.5 4.5 0 1 0 0 9a4.5 4.5 0 0 0 0-9z"/><circle cx="12" cy="12" r="5.25" fill="none" stroke="currentColor" stroke-width="1.8" stroke-dasharray="2.2 1.6"/></svg>',
    ground: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="5" width="8" height="11" rx="1" fill="none" stroke="currentColor" stroke-width="1.8"/><ellipse cx="12" cy="18.5" rx="7" ry="1.8" fill="currentColor" fill-opacity="0.45"/></svg>',
    volume: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M12 2.5 20.5 7v10L12 21.5 3.5 17V7z"/><path d="M3.5 7 12 11.5 20.5 7M12 11.5v10" opacity=".55"/><circle cx="12" cy="11.5" r="2.2" fill="currentColor" stroke="none"/></svg>',
    image: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><rect x="3" y="4.5" width="18" height="15" rx="2"/><path d="m3.5 16.5 5-5 4 4 2.5-2.5 5.5 5.5"/><circle cx="15.5" cy="9" r="1.6"/></svg>',
    liveLink: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.2 10.9l7.6-3.8M8.2 13.1l7.6 3.8"/></svg>',
    liveData: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4" width="17" height="9" rx="1.5"/><path d="M3.5 8.5h17M9.5 4v9"/><path d="M3 18h4l2-3 3 5 2-3.5 1.5 1.5H21"/></svg>',
    sounds: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
    audio: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 11v2M6.5 8v8M10 4.5v15M13.5 7.5v9M17 10v4M20.5 11.25v1.5"/></svg>',
    pointCloud: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="8" r="1.6" fill="currentColor"/><circle cx="11" cy="5.5" r="1.6" fill="currentColor"/><circle cx="17" cy="7" r="1.6" fill="currentColor"/><circle cx="8.5" cy="12.5" r="1.6" fill="currentColor"/><circle cx="14" cy="11" r="1.6" fill="currentColor"/><circle cx="19" cy="12.5" r="1.6" fill="currentColor"/><circle cx="5.5" cy="17" r="1.6" fill="currentColor"/><circle cx="11.5" cy="17.5" r="1.6" fill="currentColor"/><circle cx="17" cy="18" r="1.6" fill="currentColor"/></svg>',
    reportBug: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 8.5a4 4 0 0 1 8 0V14a4 4 0 0 1-8 0z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9.5 5.5 8 4M14.5 5.5 16 4M8 11H4M20 11h-4M8 15.5l-3 2M16 15.5l3 2M12 10v8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    compare: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 3v18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M8 10l-2 2 2 2M16 10l2 2-2 2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    // The same model shaded two ways: a sphere, its right half shaded.
    compareLook: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 4.5a7.5 7.5 0 0 1 0 15z" fill="currentColor" opacity="0.4"/><path d="M12 2.5v19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    help: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.9.4-1.5 1-1.5 2.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="17" r="1" fill="currentColor" stroke="none"/></svg>',
  };

  return icons[icon] || icons.advancedEditor;
}

export function syncEditorToolbarSecondaryTrayWidth(viewer) {
  if (!viewer.editorToolbarSecondaryTray) return;

  const tray = viewer.editorToolbarSecondaryTray;
  const trayStyle = getComputedStyle(tray);
  const gapValue = Number.parseFloat(trayStyle.columnGap || trayStyle.gap || "0");
  const gap = Number.isFinite(gapValue) ? gapValue : 0;
  const childCount = tray.children.length;
  const buttonsWidth = Array.from(tray.children).reduce(
    (sum, el) => sum + (el?.offsetWidth || 0),
    0
  );
  const width = Math.max(0, buttonsWidth + Math.max(childCount - 1, 0) * gap);

  const widthValue = `${Math.ceil(width)}px`;
  viewer.editorToolbarSecondaryTray.style.setProperty(
    "--viewer-toolbar-secondary-width",
    widthValue
  );

  (core.editorToolbar || null)?.style.setProperty(
    "--viewer-toolbar-secondary-width",
    widthValue
  );
}

// Phones - the same media query as the phone toolbar rules in
// editor-toolbar.css: the secondary tools open as a card above the toolbar.
export const PHONE_TOOLBAR_QUERY = "(max-width: 640px), (max-height: 520px) and (pointer: coarse)";

// The hand of the interaction hint (#handHint, centred, sweeping
// GESTURE.handPx to each side): above whatever of the toolbar is under its
// sweep - with the menus on a phone that is the navigation over the tabs,
// outside the toolbar's own box - and 150px up from the bottom at least.
export function placeHandHint() {
  const hint = core.handHint;
  const host = core.container;
  if (!hint || !host) return;
  const hostRect = host.getBoundingClientRect();
  if (!hostRect.height) return;
  const hintSize = hint.getBoundingClientRect().height || 48;
  let top = hostRect.height - 150;

  const toolbar = core.editorToolbar;
  if (toolbar && !toolbar.classList.contains("editorToolbar-hidden")) {
    const dock = isMenuToolbar(toolbar) ? toolbar.querySelector(":scope > .viewer-menus_dock") : null;
    const parts = dock ? [dock, ...dock.children] : [toolbar];
    const sweep = (core.GESTURE?.handPx || 55) + hintSize / 2 + 8;
    const centre = hostRect.left + hostRect.width / 2;
    parts.forEach((element) => {
      const rect = element.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      if (rect.right < centre - sweep || rect.left > centre + sweep) return;
      if (rect.top - hostRect.top < hostRect.height / 2) return;
      top = Math.min(top, rect.top - hostRect.top - hintSize - 16);
    });
  }
  // #handHint's base CSS is `inset: 0; margin: auto;` (centred): with only
  // `top` set, the leftover `bottom: 0` over-constrains it and the margins
  // split the space instead - so `bottom` is cleared.
  hint.style.bottom = "auto";
  hint.style.top = `${Math.max(Math.round(top), 8)}px`;
}

// The hand is dark: over a dark model or background it turns light
// (.hand-hint-on-dark in main.css). What is under it is read from the
// rendered canvas (preserveDrawingBuffer) a few times a second; where the
// canvas is transparent (alpha), the page behind it counts.
const HAND_CONTRAST_INTERVAL = 150;
// Hysteresis, so it does not flicker over mid greys.
const HAND_DARK_BELOW = 0.4;
const HAND_LIGHT_ABOVE = 0.5;
let handSampleCanvas = null;
let handSampleTime = -Infinity;

function parseCssColor(value) {
  const m = /rgba?\(([^)]+)\)/.exec(value || "");
  if (!m) return null;
  const [r, g, b, a = 1] = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
  return { r, g, b, a };
}

// The first opaque background colour behind the canvas.
function backdropColor(element) {
  for (let el = element; el; el = el.parentElement) {
    const color = parseCssColor(getComputedStyle(el).backgroundColor);
    if (color && color.a > 0.5) return color;
  }
  return { r: 255, g: 255, b: 255, a: 1 };
}

export function updateHandHintContrast(time = performance.now()) {
  const hint = core.handHint;
  const canvas = core.renderer?.domElement;
  if (!hint || hint.hidden || !canvas) return;
  if (time - handSampleTime < HAND_CONTRAST_INTERVAL) return;
  handSampleTime = time;

  const hintRect = hint.getBoundingClientRect();
  const canvasRect = canvas.getBoundingClientRect();
  if (!hintRect.width || !canvasRect.width || !canvas.width) return;
  const scaleX = canvas.width / canvasRect.width;
  const scaleY = canvas.height / canvasRect.height;
  const sx = (hintRect.left - canvasRect.left) * scaleX;
  const sy = (hintRect.top - canvasRect.top) * scaleY;
  const sw = hintRect.width * scaleX;
  const sh = hintRect.height * scaleY;

  const size = 8;
  handSampleCanvas ??= Object.assign(document.createElement("canvas"), { width: size, height: size });
  const ctx = handSampleCanvas.getContext("2d", { willReadFrequently: true });
  let data;
  try {
    ctx.clearRect(0, 0, size, size);
    ctx.drawImage(canvas, sx, sy, sw, sh, 0, 0, size, size);
    data = ctx.getImageData(0, 0, size, size).data;
  } catch {
    // WebGPU canvas or a tainted one: keep the current colour.
    return;
  }

  const back = backdropColor(canvas.parentElement);
  let sum = 0;
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3] / 255;
    const r = data[i] * a + back.r * (1 - a);
    const g = data[i + 1] * a + back.g * (1 - a);
    const b = data[i + 2] * a + back.b * (1 - a);
    sum += (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  }
  const luminance = sum / (data.length / 4);
  const onDark = hint.classList.contains("hand-hint-on-dark");
  if (!onDark && luminance < HAND_DARK_BELOW) hint.classList.add("hand-hint-on-dark");
  else if (onDark && luminance > HAND_LIGHT_ABOVE) hint.classList.remove("hand-hint-on-dark");
}

// Where the notices start at the top of a phone's viewer (px) before the
// logo has its height: under the model details button (8px + 40px).
const NOTICE_TOP_FALLBACK = 56;

// Toasts sit at the bottom of the viewer; on phones the toolbar (and its
// expanded card, whose height depends on how many rows it wraps into, and an
// open submenu above that) covers that spot, so lift them above whatever of
// it is on screen.
export function syncNoticeAboveToolbar() {
  // The hand hint keeps off the same toolbar.
  placeHandHint();
  const notice = core.noticeContainer;
  const toolbar = core.editorToolbar;
  if (!notice) return;
  const parent = notice.offsetParent;
  // The menus on a phone (tabs, rail): the bottom is full of tools (the
  // navigation, AR, motion look) - the notices go to the top instead, the
  // width of the viewer under the logo and the model details button.
  const mode = toolbar && parent && isMenuToolbar(toolbar) ? toolbar.dataset.mode : null;
  const atTop = mode === "bar" || mode === "rail";
  notice.classList.toggle("viewer-notice-container--top", atTop);
  if (atTop) {
    notice.style.removeProperty("--viewer-notice-safe-bottom");
    const parentRect = parent.getBoundingClientRect();
    let top = NOTICE_TOP_FALLBACK;
    // The navigation too: on a phone held sideways it stands at the top.
    // The page header's button on a phone (ui/page-header-fold.js) too.
    const elements = [...parent.querySelectorAll(".viewer-brand-logo, #metadata-card"), toolbar.querySelector(".viewer-menus_nav"), document.getElementById("viewer-page-header-toggle")];
    elements.forEach((element) => {
      if (!element) return;
      const rect = element.getBoundingClientRect();
      if (rect.height > 0 && rect.bottom - parentRect.top < parentRect.height / 2) {
        top = Math.max(top, Math.round(rect.bottom - parentRect.top + 8));
      }
    });
    notice.style.setProperty("--viewer-notice-top", `${top}px`);
    const dock = toolbar.querySelector(":scope > .viewer-menus_dock");
    if (mode === "rail" && dock) {
      notice.style.setProperty("--viewer-notice-left", `${Math.round(dock.getBoundingClientRect().right - parentRect.left + 12)}px`);
    } else {
      notice.style.removeProperty("--viewer-notice-left");
    }
    return;
  }
  notice.style.removeProperty("--viewer-notice-top");
  notice.style.removeProperty("--viewer-notice-left");
  // The menus (ui/menu-toolbar.js): above the bar along the bottom, on any
  // screen - its names reach the middle, where the notices are.
  if (toolbar && parent && isMenuToolbar(toolbar)) {
    let edge = menuToolbarBottomEdge(toolbar);
    // And above the comparison's bar (editor/compare.js), which stands on it.
    const compareBar = edge == null ? null : document.querySelector("#viewerCompare .viewer-compare_bar");
    const compareRect = compareBar?.getBoundingClientRect();
    if (compareRect?.height) edge = Math.min(edge, compareRect.top);
    if (edge == null) notice.style.removeProperty("--viewer-notice-safe-bottom");
    else notice.style.setProperty("--viewer-notice-safe-bottom", `${Math.max(8, Math.round(parent.getBoundingClientRect().bottom - edge + 10))}px`);
    return;
  }
  if (!toolbar || !parent || !window.matchMedia(PHONE_TOOLBAR_QUERY).matches) {
    notice.style.removeProperty("--viewer-notice-safe-bottom");
    return;
  }
  let top = toolbar.getBoundingClientRect().top;
  const tray = toolbar.querySelector(":scope > .viewer-editor-toolbar_secondary-tray");
  if (tray && toolbar.classList.contains("expanded")) {
    top = Math.min(top, tray.getBoundingClientRect().top);
    // An open submenu (tapped on touch screens) sits above the card.
    tray.querySelectorAll(":scope > .submenu-open > .viewer-editor-tool_submenu").forEach((submenu) => {
      top = Math.min(top, submenu.getBoundingClientRect().top);
    });
  }
  const offset = Math.max(8, Math.round(parent.getBoundingClientRect().bottom - top + 10));
  notice.style.setProperty("--viewer-notice-safe-bottom", `${offset}px`);
}

// Touch screens have no hover: a tap leaves a tool "hovered" and focused, so
// its CSS-opened submenu could not be closed by tapping the tool again. In the
// secondary tray a tap toggles .submenu-open instead (see editor-toolbar.css);
// opening one closes the others, and a tap outside the toolbar closes all.
// Submenus are centred on their tool, so near a screen edge - or a nested
// one wider than a phone (the environment map) - they ran off
// screen. Shifts the submenu back inside with a margin (its transform is
// left to the CSS); in the toolbar's own units, as the toolbar is scaled.
// Rendering submenu buttons -> the setting value they select.
const RENDERING_TONE_MAPPING_KEYS = {
  renderingToneMappingNeutral: "neutral",
  renderingToneMappingAgx: "agx",
  renderingToneMappingAces: "aces",
  renderingToneMappingReinhard: "reinhard",
  renderingToneMappingCineon: "cineon",
  renderingToneMappingLinear: "linear",
  renderingToneMappingNone: "none",
};
// Render quality (editor/performance.js).
const RENDERING_QUALITY_KEYS = {
  renderingQualityHigh: "high",
  renderingQualityBalanced: "balanced",
  renderingQualityFast: "fast",
};
const RENDERING_ANTIALIAS_KEYS = {
  renderingAntialiasMsaa: "msaa",
  renderingAntialiasSmaa: "smaa",
  renderingAntialiasFxaa: "fxaa",
  renderingAntialiasNone: "none",
};

function getRenderingMenuLabels() {
  return {
    rendering: t("gui.rendering", "Rendering"),
    renderingToneMapping: t("gui.toneMapping", "Tone mapping"),
    renderingToneMappingNeutral: t("gui.toneMappingNeutral", "Neutral"),
    renderingToneMappingAgx: "AgX",
    renderingToneMappingAces: "ACES Filmic",
    renderingToneMappingReinhard: "Reinhard",
    renderingToneMappingCineon: "Cineon",
    renderingToneMappingLinear: t("gui.toneMappingLinear", "Linear"),
    renderingToneMappingNone: t("gui.toneMappingNone", "None"),
    renderingExposure: t("gui.exposure", "Exposure"),
    renderingPostprocessing: t("gui.postprocessing", "Post-processing"),
    renderingAo: t("gui.ambientOcclusion", "Ambient occlusion"),
    renderingAoIntensity: t("gui.ambientOcclusionIntensity", "Ambient occlusion strength"),
    renderingAntialias: t("gui.antialiasing", "Anti-aliasing"),
    renderingAntialiasMsaa: "MSAA",
    renderingAntialiasSmaa: "SMAA",
    renderingAntialiasFxaa: "FXAA",
    renderingAntialiasNone: t("gui.antialiasingNone", "None"),
    renderingQuality: t("performance.title", "Render quality"),
    renderingQualityHigh: t("performance.quality.high", "Full quality"),
    renderingQualityBalanced: t("performance.quality.balanced", "Balanced"),
    renderingQualityFast: t("performance.quality.fast", "Fast"),
  };
}

const SUBMENU_EDGE = 8;

function fitSubmenuToViewport(submenu) {
  if (!submenu) return;
  // Measured where it ends up open: the closed state has another transform,
  // and the opening transition would report a place on the way.
  const transition = submenu.style.transition;
  submenu.style.transition = "none";
  submenu.style.marginLeft = "";
  const rect = submenu.getBoundingClientRect();
  if (rect.width > 0) {
    const right = document.documentElement.clientWidth - SUBMENU_EDGE;
    let shift = 0;
    if (rect.width > right - SUBMENU_EDGE || rect.left < SUBMENU_EDGE) shift = SUBMENU_EDGE - rect.left;
    else if (rect.right > right) shift = right - rect.right;
    if (Math.abs(shift) >= 1) {
      const scale = rect.width / (submenu.offsetWidth || rect.width);
      submenu.style.marginLeft = `${shift / scale}px`;
    }
  }
  submenu.getBoundingClientRect();
  submenu.style.transition = transition;
}

function bindSubmenuFitting(viewer, toolbar) {
  const fit = (event) => {
    // Touch opens submenus on the tap itself (bindTouchSubmenus fits them).
    if (window.matchMedia("(hover: none)").matches) return;
    const item = event.target.closest?.(".has-submenu");
    if (item && toolbar.contains(item)) {
      fitSubmenuToViewport(item.querySelector(":scope > .viewer-editor-tool_submenu"));
    }
  };
  // Hover and keyboard open submenus in CSS.
  viewer.bindEventListener(toolbar, "pointerover", fit);
  viewer.bindEventListener(toolbar, "focusin", fit);
}

// On phones an open submenu stacked on top of the whole card of secondary
// tools and covered half the screen; while one is open the card is hidden
// (.submenu-focus, editor-toolbar.css) and the submenu sits right above the
// toolbar, led by its tool's icon (addSubmenuCloseButton), which closes it
// and brings the card back.
function syncSubmenuFocus(tray) {
  if (!tray) return;
  const focused = Boolean(tray.querySelector(":scope > .has-submenu.submenu-open"));
  if (tray.classList.contains("submenu-focus") === focused) return;
  tray.classList.toggle("submenu-focus", focused);
  updateToolbarGroups();
}

// Shown only in the phone tray (editor-toolbar.css). Its own listener: some
// submenus (save) stop clicks from reaching the tray.
function addSubmenuCloseButton(viewer, item, submenu, close) {
  if (submenu.querySelector(":scope > .viewer-editor-tool_submenu-close")) return;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "viewer-editor-tool viewer-editor-tool_submenu-button viewer-editor-tool_submenu-close is-active";
  const label = item.getAttribute("aria-label") || item.getAttribute("title") || "";
  button.setAttribute("aria-label", label);
  button.setAttribute("title", label);
  button.innerHTML = item.querySelector(":scope > .viewer-editor-tool_icon")?.outerHTML || "";
  viewer.bindEventListener(button, "click", (event) => {
    event.stopPropagation();
    close();
  });
  submenu.prepend(button);
}

function bindTouchSubmenus(viewer, toolbar, tray) {
  const closeOpenSubmenus = (keep = null) => {
    tray.querySelectorAll(".has-submenu.submenu-open").forEach((item) => {
      if (!keep || !item.contains(keep)) item.classList.remove("submenu-open");
    });
    syncSubmenuFocus(tray);
    syncNoticeAboveToolbar();
  };

  viewer.bindEventListener(tray, "click", (event) => {
    if (!window.matchMedia("(hover: none)").matches) return;
    const item = event.target.closest(".has-submenu");
    if (!item || !tray.contains(item)) return;
    const submenu = item.querySelector(":scope > .viewer-editor-tool_submenu");
    if (!submenu || submenu.contains(event.target)) return;
    const open = !item.classList.contains("submenu-open");
    closeOpenSubmenus(item);
    if (open && item.parentElement === tray) addSubmenuCloseButton(viewer, item, submenu, () => closeOpenSubmenus());
    item.classList.toggle("submenu-open", open);
    syncSubmenuFocus(tray);
    if (open) fitSubmenuToViewport(submenu);
    syncNoticeAboveToolbar();
  });

  viewer.bindEventListener(document, "click", (event) => {
    if (toolbar.contains(event.target) || !tray.querySelector(".submenu-open")) return;
    closeOpenSubmenus();
  });
}

export function getEditorToolbarHost(viewer) {
  if (core.container?.classList.contains("viewer-window-controls-enabled")) {
    return core.container;
  }
  return core.viewerWrapper || core.container || null;
}

function getEditorToolbarConfig(viewer) {
  return core.CONFIG?.viewer?.editorToolbar || viewer?.CONFIG?.viewer?.editorToolbar || {};
}

function isEditorToolbarEnabled(viewer) {
  const enabled = getEditorToolbarConfig(viewer).enabled;
  const parsedEnabled = viewer.parseBooleanParam?.(enabled);

  if (parsedEnabled != null) {
    return parsedEnabled;
  }

  return enabled !== false;
}

function getToolbarBaseLeft(toolbar) {
  if (!toolbar) return 0;
  const computedLeft = Number.parseFloat(getComputedStyle(toolbar).left);
  return Number.isFinite(computedLeft) ? computedLeft : 0;
}

function hasConfiguredToolbarPosition(viewer) {
  if (viewer?.editorToolbarPositionExplicit === true) return true;
  const position = getEditorToolbarConfig(viewer).position || {};
  const parsedX = viewer.parseFloatParam?.(position.x);
  const parsedY = viewer.parseFloatParam?.(position.y);
  if (parsedX == null && parsedY == null) return false;
  return Boolean((parsedX ?? 0) !== 0 || (parsedY ?? 0) !== 0);
}

function getInitialToolbarPosition(viewer, toolbar = null, host = null) {
  const position = getEditorToolbarConfig(viewer).position || {};
  const parsedX = viewer.parseFloatParam?.(position.x);
  const parsedY = viewer.parseFloatParam?.(position.y);

  if (parsedX != null || parsedY != null) {
    return {
      x: parsedX ?? 0,
      y: parsedY ?? 0,
    };
  }

  if (toolbar && host) {
    const hostRect = host.getBoundingClientRect();
    const baseLeft = getToolbarBaseLeft(toolbar);
    const centeredX = Math.max((hostRect.width - toolbar.offsetWidth) / 2 - baseLeft, 0);

    return {
      x: centeredX,
      y: 0,
    };
  }

  return {
    x: 0,
    y: 0,
  };
}

function syncToolbarExpandAnchorMode(viewer, toolbar = core.editorToolbar) {
  if (!toolbar) return;
  const isExplicit = viewer?.editorToolbarPositionExplicit === true;
  toolbar.classList.toggle("viewer-editor-toolbar_anchor-left", isExplicit);
  toolbar.classList.toggle("viewer-editor-toolbar_anchor-center", !isExplicit);
}

function syncToolbarExpandOffset(viewer, toolbar = core.editorToolbar) {
  if (!toolbar) return;
  const isExplicit = viewer?.editorToolbarPositionExplicit === true;
  const isExpanded = viewer?.isToolbarExpanded === true;
  const shift = !isExplicit && isExpanded
    ? "calc(var(--viewer-toolbar-secondary-width, 0px) / -2)"
    : "0px";
  toolbar.style.setProperty("--viewer-toolbar-expand-shift", shift);
}

export function setStoredToolbarPosition(viewer, x, y, options = {}) {
  const {
    explicit = true,
    toolbarElement = null,
  } = options;
  const nextPosition = {
    x: Number.isFinite(x) ? x : 0,
    y: Number.isFinite(y) ? y : 0,
  };

  viewer.editorToolbarPosition = nextPosition;
  viewer.editorToolbarPositionExplicit = explicit === true;

  core.CONFIG ??= {};
  core.CONFIG.viewer ??= {};
  core.CONFIG.viewer.editorToolbar ??= {};
  core.CONFIG.viewer.editorToolbar.position = nextPosition;

  const toolbar = toolbarElement || core.editorToolbar;
  syncToolbarExpandAnchorMode(viewer, toolbar);
  syncToolbarExpandOffset(viewer, toolbar);
}

export function getCurrentEditorToolbarState(viewer) {
  const position = viewer?.editorToolbarPosition || getInitialToolbarPosition(viewer);

  return {
    enabled: isEditorToolbarEnabled(viewer),
    position: {
      x: Number(position.x) || 0,
      y: Number(position.y) || 0,
    },
    expanded: viewer?.isToolbarExpanded === true,
    // The tools for the model's kind, as set (ui/format-tools.js).
    ...(getEditorToolbarConfig(viewer).profile !== undefined
      ? { profile: structuredClone(getEditorToolbarConfig(viewer).profile) }
      : {}),
    visible: Boolean(
      core.editorToolbar
      && !core.editorToolbar.classList.contains("editorToolbar-hidden")
      && core.editorToolbar.style.display !== "none"
    ),
  };
}

export function applyEditorToolbarConfig(viewer, toolbarConfig = {}) {
  if (!toolbarConfig || typeof toolbarConfig !== "object") return false;

  core.CONFIG ??= {};
  core.CONFIG.viewer ??= {};
  core.CONFIG.viewer.editorToolbar ??= {};

  const parsedEnabled = viewer.parseBooleanParam?.(toolbarConfig.enabled);
  const enabled = parsedEnabled != null ? parsedEnabled : toolbarConfig.enabled !== false;
  core.CONFIG.viewer.editorToolbar.enabled = enabled;
  // The tools for the model's kind (ui/format-tools.js), applied by the
  // update at the end.
  if (toolbarConfig.profile !== undefined) core.CONFIG.viewer.editorToolbar.profile = toolbarConfig.profile;

  const position = toolbarConfig.position || {};
  const nextPosition = {
    x: viewer.parseFloatParam?.(position.x) ?? 0,
    y: viewer.parseFloatParam?.(position.y) ?? 0,
  };
  setStoredToolbarPosition(viewer, nextPosition.x, nextPosition.y, { explicit: true });

  if (!core.editorToolbar && enabled && viewer.urlOptions?.hideUi !== true) {
    createEditorToolbar(viewer);
    attachEditorToolbar(viewer);
  }

  if (!core.editorToolbar) {
    viewer.isToolbarExpanded = toolbarConfig.expanded === true;
    return true;
  }

  core.editorToolbar.style.setProperty("--drag-x", `${nextPosition.x}px`);
  core.editorToolbar.style.setProperty("--drag-y", `${nextPosition.y}px`);
  // The menus keep the same offset (from their own corner).
  viewer.menuToolbar?.setOffset(nextPosition.x, nextPosition.y);
  core.editorToolbar.style.display = enabled ? "" : "none";

  if (typeof toolbarConfig.visible === "boolean") {
    core.editorToolbar.classList.toggle("editorToolbar-hidden", toolbarConfig.visible !== true);
    core.editorToolbar.classList.toggle("editorToolbar-visible", toolbarConfig.visible === true);
  }

  const expanded = toolbarConfig.expanded === true;
  viewer.isToolbarExpanded = expanded;
  core.editorToolbar.classList.toggle("expanded", expanded);
  core.editorToolbar.classList.toggle("collapsed", !expanded);
  syncToolbarExpandOffset(viewer, core.editorToolbar);
  requestAnimationFrame(updateToolbarGroups);
  viewer.editorToolbarButtons.expand?.classList.toggle("expanded-icon", expanded);
  viewer.editorToolbarButtons.expand?.setAttribute("aria-expanded", expanded ? "true" : "false");
  const icon = viewer.editorToolbarButtons.expand?.querySelector(".viewer-editor-tool_icon");
  if (icon) {
    icon.innerHTML = getEditorToolbarIcon(expanded ? "collapse" : "expand");
  }

  syncEditorToolbarSecondaryTrayWidth(viewer);
  viewer.updateEditorToolbarLabels?.();
  viewer.updateEditorToolbarState?.();
  return true;
}

function initializeEditorToolbarDrag(handle, viewer, toolbar, host) {
  let dragState = null;
  let positionIsExplicit = hasConfiguredToolbarPosition(viewer);

  // persistent toolbar position
  const initialPosition = getInitialToolbarPosition(viewer, toolbar, host);
  let currentX = initialPosition.x;
  let currentY = initialPosition.y;
  setStoredToolbarPosition(viewer, currentX, currentY, { explicit: positionIsExplicit });

  const getScale = () => {
    const style = getComputedStyle(toolbar);
    const scale = parseFloat(
      style.getPropertyValue("--viewer-toolbar-scale")
    );

    return Number.isFinite(scale) ? scale : 1;
  };

  const clampPosition = (x, y) => {
    const hostRect = host.getBoundingClientRect();

    return {
      x: Math.min(
        Math.max(x, -hostRect.width),
        hostRect.width
      ),

      y: Math.min(
        Math.max(y, -hostRect.height),
        hostRect.height
      ),
    };
  };

  const applyPosition = () => {
    toolbar.style.setProperty("--drag-x", `${currentX}px`);
    toolbar.style.setProperty("--drag-y", `${currentY}px`);
    setStoredToolbarPosition(viewer, currentX, currentY, {
      explicit: positionIsExplicit,
      toolbarElement: toolbar,
    });
  };

  toolbar.__setViewerToolbarPosition = (x, y, options = {}) => {
    if (Number.isFinite(x)) currentX = x;
    if (Number.isFinite(y)) currentY = y;
    if (typeof options.explicit === "boolean") {
      positionIsExplicit = options.explicit;
    }
    applyPosition();
  };

  const updateToolbarPosition = (event) => {
    if (!dragState) return;

    const scale = getScale();

    const dx = (event.clientX - dragState.startX) / scale;
    const dy = (event.clientY - dragState.startY) / scale;

    const pos = clampPosition(
      dragState.originX + dx,
      dragState.originY + dy
    );

    currentX = pos.x;
    currentY = pos.y;

    applyPosition();
  };

  const stopToolbarDrag = () => {
    if (!dragState) return;

    dragState = null;

    toolbar.classList.remove("viewer-editor-toolbar_dragging");

    document.removeEventListener(
      "pointermove",
      updateToolbarPosition
    );

    document.removeEventListener(
      "pointerup",
      stopToolbarDrag
    );

    document.removeEventListener(
      "pointercancel",
      stopToolbarDrag
    );

    requestAnimationFrame(() => {
      toolbar.style.removeProperty("transition");
    });
  };

  const startToolbarDrag = (event) => {
    if (event.button !== 0) return;

    event.preventDefault();
    event.stopPropagation();

    if (!positionIsExplicit && viewer.isToolbarExpanded === true) {
      const secondaryWidth = Number.parseFloat(
        getComputedStyle(toolbar).getPropertyValue("--viewer-toolbar-secondary-width")
      );
      if (Number.isFinite(secondaryWidth) && secondaryWidth > 0) {
        // Keep the current visual position when switching from center mode
        // (negative expand shift) to explicit left-anchor mode.
        currentX -= secondaryWidth / 2;
      }
    }

    positionIsExplicit = true;
    applyPosition();

    dragState = {
      startX: event.clientX,
      startY: event.clientY,
      originX: currentX,
      originY: currentY,
    };

    toolbar.classList.add("viewer-editor-toolbar_dragging");

    toolbar.style.transition = "none";

    document.addEventListener(
      "pointermove",
      updateToolbarPosition,
      {passive: true}
    );

    document.addEventListener(
      "pointerup",
      stopToolbarDrag
    );

    document.addEventListener(
      "pointercancel",
      stopToolbarDrag
    );
  };

  viewer.bindEventListener(
    handle,
    "pointerdown",
    startToolbarDrag
  );

  viewer.bindEventListener(handle, "click", (event) => {
    event.stopPropagation();
  });

  // keep position valid after resize
  const resizeObserver = new ResizeObserver(() => {
    const hostRect = host.getBoundingClientRect();
    const nextX = positionIsExplicit
      ? currentX
      : Math.max((hostRect.width - toolbar.offsetWidth) / 2 - getToolbarBaseLeft(toolbar), 0);
    const pos = clampPosition(nextX, currentY);

    currentX = pos.x;
    currentY = pos.y;

    applyPosition();
  });

  resizeObserver.observe(host);

  applyPosition();
}

export function attachEditorToolbar(viewer) {
  if (!core.editorToolbar || !core.container) return;
  if (getComputedStyle(core.container).position === 'static') {
    core.container.style.position = 'relative';
  }
  const host = core.container.classList.contains("viewer-window-controls-enabled")
    ? core.container
    : getEditorToolbarHost(viewer);
  if (!host || core.editorToolbar.parentElement === host) return;
  host.appendChild(core.editorToolbar);
}

export function toggleToolbarExpanded(viewer) {
  // The menus have no tray to expand.
  if (!core.editorToolbar || isMenuToolbar()) return;

  const host = getEditorToolbarHost(viewer);
  const previousRect = core.editorToolbar.getBoundingClientRect();
  const previousLeft = previousRect.left;

  syncEditorToolbarSecondaryTrayWidth(viewer);
  viewer.isToolbarExpanded = !viewer.isToolbarExpanded;
  if (!viewer.isToolbarExpanded) {
    viewer.editorToolbarSecondaryTray
      ?.querySelectorAll(".has-submenu.submenu-open")
      .forEach((item) => item.classList.remove("submenu-open"));
    syncSubmenuFocus(viewer.editorToolbarSecondaryTray);
  }
  // After the tray's open/close transition (0.2s on phones).
  setTimeout(syncNoticeAboveToolbar, 250);
  requestAnimationFrame(updateToolbarGroups);
  core.editorToolbar.classList.toggle("expanded", viewer.isToolbarExpanded);
  core.editorToolbar.classList.toggle("collapsed", !viewer.isToolbarExpanded);
  syncToolbarExpandOffset(viewer, core.editorToolbar);
  viewer.editorToolbarButtons.expand.classList.toggle("expanded-icon", viewer.isToolbarExpanded);
  viewer.editorToolbarButtons.expand.setAttribute("aria-expanded", viewer.isToolbarExpanded ? "true" : "false");
  const icon = viewer.editorToolbarButtons.expand.querySelector(".viewer-editor-tool_icon");
  if (icon) {
    icon.innerHTML = getEditorToolbarIcon(viewer.isToolbarExpanded ? "collapse" : "expand");
  }

  requestAnimationFrame(() => {
    if (!core.editorToolbar || !host) return;

    const isExplicitAnchor = viewer.editorToolbarPositionExplicit === true;
    if (!isExplicitAnchor) {
      return;
    }

    const nextRect = core.editorToolbar.getBoundingClientRect();
    const scale = (() => {
      const style = getComputedStyle(core.editorToolbar);
      const value = Number.parseFloat(style.getPropertyValue("--viewer-toolbar-scale"));
      return Number.isFinite(value) && value > 0 ? value : 1;
    })();

    const currentPosition = viewer.editorToolbarPosition || getInitialToolbarPosition(viewer);
    const offsetDelta = nextRect.left - previousLeft;

    if (Math.abs(offsetDelta) > 0.5) {
      const nextX = currentPosition.x - (offsetDelta / scale);
      setStoredToolbarPosition(viewer, nextX, currentPosition.y, {
        explicit: isExplicitAnchor,
      });
      core.editorToolbar.style.setProperty("--drag-x", `${nextX}px`);
    }
  });

  viewer.updateEditorToolbarLabels();
}

async function downloadFile(fileName = "model.glb") {
  if (!core.downloadModel) return;

  const handle = await window.showSaveFilePicker({
    suggestedName: fileName,
  });

  const writable = await handle.createWritable();

  const response = await fetch(core.downloadModelElement.href);
  const blob = await response.blob();
  if (!blob) {
    toastHelper("downloadError", "error");
    return;
  }

  await writable.write(blob);
  await writable.close();

  toastHelper("downloadSuccess", "success");
}

function normalizeLightsColorValue(value) {
  if (typeof value !== "string") return "#ffffff";
  if (value.startsWith("0x")) {
    return `#${value.slice(2).padStart(6, "0")}`;
  }
  return value.startsWith("#") ? value : `#${value}`;
}

// Builds the submenus of the Lights, Environment map and Rendering tools:
// plain buttons, toggles, sliders and colour pickers, nested via `children`.
// The buttons updateLightsSubmenuState keeps in sync go to
// viewer.lightsSubmenuButtons.
function appendLightsSubmenuItems(viewer, items, container) {
  items.forEach((item) => {
    const subButton = document.createElement("button");
    subButton.type = "button";
    subButton.className = "viewer-editor-tool viewer-editor-tool_submenu-button ";
    subButton.dataset.tool = item.key;
    subButton.setAttribute("title", item.label);
    subButton.setAttribute("aria-label", item.label);

    if (item.previewToneMapping) {
      // The view in this tone mapping (refreshToneMappingPreviews), captioned.
      subButton.classList.add("viewer-editor-tool_submenu-preview");
      const canvas = document.createElement("canvas");
      canvas.className = "viewer-editor-tool_preview-canvas";
      canvas.setAttribute("aria-hidden", "true");
      const caption = document.createElement("span");
      caption.className = "viewer-editor-tool_preview-label";
      caption.setAttribute("aria-hidden", "true");
      caption.textContent = item.label;
      subButton.append(canvas, caption);
      viewer.toneMappingPreviewCanvases[item.previewToneMapping] = canvas;
    } else {
      const iconSpan = document.createElement("span");
      iconSpan.className = "viewer-editor-tool_icon";
      iconSpan.setAttribute("aria-hidden", "true");
      iconSpan.innerHTML = item.iconHtml || getEditorToolbarIcon(item.icon);
      subButton.appendChild(iconSpan);
    }

    if (item.onOpen) {
      // Hover or focus opens the submenu on desktop, a tap on touch screens.
      ["pointerenter", "focusin", "click"].forEach((type) => viewer.bindEventListener(subButton, type, item.onOpen));
    }

    if (item.type === "color") {
      subButton.classList.add("viewer-editor-tool_submenu-control");
      if (item.compactPicker === true) {
        subButton.classList.add("viewer-editor-tool_submenu-control-picker-compact");
      }

      const colorInput = document.createElement("input");
      colorInput.type = "color";
      colorInput.value = normalizeLightsColorValue(item.value());
      colorInput.className = "viewer-editor-tool_submenu-input";
      colorInput.addEventListener("click", (event) => event.stopPropagation());
      colorInput.addEventListener("input", (event) => {
        const value = event.target.value;
        item.onChange(value);
        colorInput.value = normalizeLightsColorValue(value);
      });
      subButton.appendChild(colorInput);
    } else if (item.type === "slider") {
      subButton.classList.add("viewer-editor-tool_submenu-control");

      const slider = document.createElement("input");
      slider.type = "range";
      slider.min = item.min ?? 0;
      slider.max = item.max ?? 10;
      slider.step = item.step ?? 0.01;
      slider.value = String(item.value());
      slider.className = "viewer-editor-tool_submenu-input";
      slider.addEventListener("click", (event) => event.stopPropagation());
      slider.addEventListener("input", (event) => {
        const value = parseFloat(event.target.value);
        item.onChange(value);
        valueLabel.textContent = formatValue(value);
      });

      const formatValue = item.format || ((value) => value.toFixed(2));
      const valueLabel = document.createElement("span");
      valueLabel.className = "viewer-editor-tool_submenu-value";
      valueLabel.textContent = formatValue(Number(item.value()));
      valueLabel.setAttribute("aria-hidden", "true");

      subButton.appendChild(slider);
      subButton.appendChild(valueLabel);
    } else if (item.type === "toggle") {
      subButton.classList.add("viewer-editor-tool_submenu-control", "viewer-editor-tool_submenu-toggle");
      subButton.setAttribute("type", "button");

      const toggleState = document.createElement("span");
      toggleState.className = "viewer-editor-tool_submenu-toggle-state";
      const setToggleState = () => {
        const enabled = Boolean(item.value());
        toggleState.textContent = enabled ? t("gui.on", "ON") : t("gui.off", "OFF");
        subButton.setAttribute("aria-pressed", enabled ? "true" : "false");
        subButton.classList.toggle("is-active", enabled);
      };
      setToggleState();

      viewer.bindEventListener(subButton, "click", async (event) => {
        event.stopPropagation();
        const nextValue = !Boolean(item.value());
        if (item.onChange) {
          await item.onChange(nextValue);
        }
        setToggleState();
      });

      subButton.appendChild(toggleState);
    } else if (item.onClick) {
      viewer.bindEventListener(subButton, "click", (event) => {
        event.stopPropagation();
        item.onClick();
      });
    }

    if (item.children) {
      subButton.classList.add("has-submenu");
      const nested = document.createElement("div");
      nested.className = "viewer-editor-tool_submenu";
      appendLightsSubmenuItems(viewer, item.children, nested);
      subButton.appendChild(nested);
    }

    if (
      item.key.startsWith("environmentMap") ||
      item.key.startsWith("rendering") ||
      item.key.startsWith("lightRaking") ||
      item.key.startsWith("lightSun")
    ) {
      viewer.lightsSubmenuButtons[item.key] = subButton;
    }
    container.appendChild(subButton);
  });
}

// Redraws the tone mapping previews from the current view, at most once a frame.
function refreshToneMappingPreviews(viewer) {
  if (viewer.toneMappingPreviewPending) return;
  viewer.toneMappingPreviewPending = true;
  requestAnimationFrame(() => {
    viewer.toneMappingPreviewPending = false;
    const canvases = viewer.toneMappingPreviewCanvases;
    if (!renderToneMappingPreviews(canvases)) return;
    // Behind the transparent canvas, as in the viewer itself.
    const background = core.mainCanvas?.style.background || "";
    Object.values(canvases).forEach((canvas) => {
      canvas.style.background = background;
    });
  });
}

// Submenu contents of the Lights, Environment map and Rendering tools.
const LIGHTS_SUBMENU_ITEMS = {
  environmentMap: (viewer) => [
    {
      key: "environmentMapToggle",
      icon: "environmentMap",
      label: t("gui.environmentMapToggle", "Environment map"),
      type: "toggle",
      value: () => (core.scene?.environmentIntensity ?? 0) > 0,
      onChange: async (value) => {
        await viewer.setEnvironmentMapEnabled(value);
        if (!core.scene) return;
        viewer.updateEditorToolbarState();
        viewer.updateLightsSubmenuState();
      },
    },
    {
      key: "environmentMapIntensity",
      icon: "intensity",
      label: t("gui.intensity", "Intensity"),
      type: "slider",
      min: 0,
      max: 1,
      step: 0.01,
      value: () => core.environmentMapIntensity ?? 0.5,
      onChange: (value) => {
        if (!core.scene) return;
        core.scene.environmentIntensity = value;
        core.scene.traverse((child) => {
          const materials = child?.material
            ? Array.isArray(child.material)
              ? child.material
              : [child.material]
            : [];
          materials.forEach((material) => {
            if (material?.isMeshStandardMaterial || material?.isMeshPhysicalMaterial) {
              material.needsUpdate = true;
            }
          });
        });
      },
    },
    {
      key: "environmentMapBackground",
      icon: "environmentMap",
      label: t("gui.environmentMapBackground", "Show as background"),
      type: "toggle",
      value: () => viewer.isEnvironmentBackgroundShown?.() === true,
      onChange: async (value) => {
        await viewer.setEnvironmentBackground(value);
      },
    },
    {
      key: "environmentMapBlur",
      icon: "intensity",
      label: t("gui.environmentMapBlur", "Background blur"),
      type: "slider",
      min: 0,
      max: 1,
      step: 0.01,
      value: () => core.environmentBackgroundBlur ?? 0,
      onChange: (value) => viewer.setEnvironmentBackgroundBlur(value),
    },
    {
      key: "environmentMapStyleNeutral",
      iconHtml: "🌥",
      label: t("gui.environmentMapNeutral", "Neutral"),
      onClick: async () => {
        await viewer.setEnvironmentMapPreset("neutral");
        viewer.updateLightsSubmenuState();
      },
    },
    {
      key: "environmentMapStyleSunny",
      iconHtml: "☀️",
      label: t("gui.environmentMapSunny", "Sunny"),
      onClick: async () => {
        await viewer.setEnvironmentMapPreset("sunny");
        viewer.updateLightsSubmenuState();
      },
    },
    {
      key: "environmentMapStyleStudio",
      iconHtml: "📸",
      label: t("gui.environmentMapStudio", "Studio"),
      onClick: async () => {
        await viewer.setEnvironmentMapPreset("studio");
        viewer.updateLightsSubmenuState();
      },
    },
    {
      key: "environmentMapStyleGoldenHour",
      iconHtml: "🌅",
      label: t("gui.environmentMapGoldenHour", "Golden Hour"),
      onClick: async () => {
        await viewer.setEnvironmentMapPreset("goldenHour");
        viewer.updateLightsSubmenuState();
      },
    },
  ],
  rendering: (viewer) => [
    {
      key: "renderingToneMapping",
      icon: "toneMapping",
      label: t("gui.toneMapping", "Tone mapping"),
      onOpen: () => refreshToneMappingPreviews(viewer),
      children: Object.entries(RENDERING_TONE_MAPPING_KEYS).map(([key, toneMapping]) => ({
        key,
        previewToneMapping: toneMapping,
        label: getRenderingMenuLabels()[key],
        onClick: () => {
          applyRenderingSettings({ toneMapping });
          viewer.updateLightsSubmenuState();
        },
      })),
    },
    {
      key: "renderingExposure",
      icon: "intensity",
      label: t("gui.exposure", "Exposure"),
      type: "slider",
      min: 0,
      max: 3,
      step: 0.01,
      value: () => getRenderingSettings().exposure,
      onChange: (value) => applyRenderingSettings({ exposure: value }),
    },
    {
      key: "renderingPostprocessing",
      icon: "rendering",
      label: t("gui.postprocessing", "Post-processing"),
      type: "toggle",
      value: () => getRenderingSettings().postprocessing.enabled,
      onChange: (enabled) => {
        applyRenderingSettings({ postprocessing: { enabled } });
        viewer.updateLightsSubmenuState();
      },
    },
    {
      key: "renderingAo",
      icon: "ambientOcclusion",
      label: t("gui.ambientOcclusion", "Ambient occlusion"),
      type: "toggle",
      value: () => getRenderingSettings().postprocessing.ao,
      onChange: (ao) => {
        applyRenderingSettings({ postprocessing: { ao } });
        viewer.updateLightsSubmenuState();
      },
    },
    {
      key: "renderingAoIntensity",
      icon: "intensity",
      label: t("gui.ambientOcclusionIntensity", "Ambient occlusion strength"),
      type: "slider",
      min: 0,
      max: AO_INTENSITY_MAX,
      step: 0.05,
      value: () => getRenderingSettings().postprocessing.aoIntensity,
      onChange: (aoIntensity) => applyRenderingSettings({ postprocessing: { aoIntensity } }),
    },
    {
      key: "renderingAntialias",
      icon: "antialias",
      label: t("gui.antialiasing", "Anti-aliasing"),
      children: Object.entries(RENDERING_ANTIALIAS_KEYS).map(([key, antialias]) => ({
        key,
        icon: "antialias",
        label: getRenderingMenuLabels()[key],
        onClick: () => {
          applyRenderingSettings({ postprocessing: { antialias } });
          viewer.updateLightsSubmenuState();
        },
      })),
    },
    {
      key: "renderingQuality",
      icon: "statistics",
      label: getRenderingMenuLabels().renderingQuality,
      children: Object.entries(RENDERING_QUALITY_KEYS).map(([key, quality]) => ({
        key,
        icon: "statistics",
        label: getRenderingMenuLabels()[key],
        onClick: () => {
          viewer.setRenderQuality(quality);
          viewer.updateLightsSubmenuState();
        },
      })),
    },
  ],
  lights: (viewer) => [
    {
      key: "lightSun",
      icon: "sunStudy",
      label: t("sun.title", "Sun and shadows"),
      children: [
        {
          key: "lightSunToggle",
          icon: "sunStudy",
          label: t("sun.title", "Sun and shadows"),
          type: "toggle",
          value: () => viewer.sunStudy.enabled,
          onChange: (enabled) => viewer.setSunStudy(enabled),
        },
        {
          key: "lightSunPlay",
          icon: "rakingSweep",
          label: t("sun.play", "Play the day"),
          type: "toggle",
          value: () => viewer.sunStudy.playing,
          onChange: (playing) => viewer.playSunDay(playing),
        },
      ],
    },
    {
      key: "lightRaking",
      icon: "rakingLight",
      label: t("gui.rakingLight", "Raking light"),
      children: [
        {
          key: "lightRakingToggle",
          icon: "rakingLight",
          label: t("gui.rakingLight", "Raking light"),
          type: "toggle",
          value: () => viewer.rakingLight.enabled,
          onChange: (enabled) => viewer.setRakingLight(enabled),
        },
        {
          key: "lightRakingDirection",
          icon: "rakingDirection",
          label: t("gui.rakingLightDirection", "Direction"),
          type: "slider",
          min: 0,
          max: 359,
          step: 1,
          format: (value) => `${Math.round(value)}°`,
          value: () => Math.round(viewer.rakingLight.direction),
          onChange: (direction) => viewer.setRakingLightAngles({ direction }),
        },
        {
          key: "lightRakingHeight",
          icon: "rakingHeight",
          label: t("gui.rakingLightHeight", "Height above the surface"),
          type: "slider",
          min: 1,
          max: 60,
          step: 1,
          format: (value) => `${Math.round(value)}°`,
          value: () => viewer.rakingLight.height,
          onChange: (height) => viewer.setRakingLightAngles({ height }),
        },
        {
          key: "lightRakingSweep",
          icon: "rakingSweep",
          label: t("gui.rakingLightSweep", "Sweep around"),
          type: "toggle",
          value: () => viewer.rakingLight.sweep,
          onChange: (sweep) => viewer.setRakingLightSweep(sweep),
        },
      ],
    },
    /*{
      key: "lightCamera",
      icon: "cameraLight",
      label: t("gui.camera", "Camera"),
      children: [
        {
          key: "lightCameraColor",
          icon: "color",
          label: t("gui.color", "Color"),
          type: "color",
          value: () => viewer.colors.CameraLight,
          onChange: (value) => {
            viewer.colors.CameraLight = value;
            viewer.cameraLight.color = new THREE.Color(value);
          },
        },
        {
          key: "lightCameraIntensity",
          icon: "intensity",
          label: t("gui.intensity", "Intensity"),
          type: "slider",
          min: 0,
          max: 10,
          step: 0.01,
          value: () => viewer.intensity.startIntensityCamera,
          onChange: (value) => {
            viewer.intensity.startIntensityCamera = value;
            viewer.cameraLight.intensity = value;
          },
        },
      ],
    },*/
  ],
};

export function createEditorToolbar(viewer) {
  if (!core.EDITOR || viewer.urlOptions.hideUi || core.editorToolbar || !core.container || !isEditorToolbarEnabled(viewer)) return;

  const toolbar = document.createElement("div");
  toolbar.id = "viewerEditorToolbar";
  toolbar.setAttribute("role", "toolbar");
  toolbar.setAttribute("aria-label", t("toolbar.editor", "Editor tools"));

  // Ordered by theme; each `group` sits on a faint shared background
  // (updateToolbarGroups), without extra spacing.
  const tools = [
    { key: "moveToolbar", icon: "moveToolbar", onClick: () => {}, pressed:true, primary: true },
    // Transform the model.
    { key: "orbit", group: "transform", icon: "orbit", onClick: () => viewer.setObjectTransformMode(""), primary: true },
    { key: "move", group: "transform", icon: "move", onClick: () => viewer.toggleObjectTransformMode("translate"), pressed: true, primary: true },
    { key: "rotate", group: "transform", icon: "rotate", onClick: () => viewer.toggleObjectTransformMode("rotate"), pressed: true, primary: true },
    { key: "scale", group: "transform", icon: "scale", onClick: () => viewer.toggleObjectTransformMode("scale"), pressed: true, primary: true },
    // Which axis of the file is up (Z-up exports, models upside down).
    { key: "upAxis", group: "transform", icon: "upAxis", onClick: () => {}, pressed: false, primary: false },
    // Shown only while a point cloud is loaded (updateEditorToolbarState):
    // opens its settings window (editor/point-cloud-panel.js). Not primary:
    // the point cloud's tools come onto the bar then (ui/format-tools.js).
    { key: "pointCloud", group: "display", icon: "pointCloud", onClick: () => viewer.togglePointCloudPanel?.(), pressed: true, primary: false },
    // Likewise while a volume is loaded (editor/volume-panel.js).
    { key: "volume", group: "display", icon: "volume", onClick: () => viewer.toggleVolumePanel?.(), pressed: true, primary: false },
    // Likewise while a 2D image is shown (editor/image-panel.js).
    { key: "image", group: "display", icon: "image", onClick: () => viewer.toggleImagePanel?.(), pressed: true, primary: false },
    // Likewise while an audio file is loaded (editor/audio-panel.js).
    { key: "audio", group: "display", icon: "audio", onClick: () => viewer.toggleAudioPanel?.(), pressed: true, primary: false },
    { key: "immersive", group: "display", icon: "immersive", onClick: () => viewer.toggleXRPanel?.(), pressed: true, primary: true },
    { key: "fullScreen", group: "display", icon: "fullScreen", onClick: () => viewer.toggleFullscreen(), pressed: true, primary: true },
    // Camera and view.
    { key: "resetCamera", group: "view", icon: "resetCamera", onClick: () => viewer.resetCamera(), primary: false },
    // The scene's cameras: their window (editor/cameras-panel.js).
    { key: "cameras", group: "view", icon: "cameras", onClick: () => viewer.toggleCamerasPanel(), pressed: true, primary: false },
    { key: "projection", group: "view", icon: "projection", onClick: () => viewer.toggleCameraProjection(), pressed: true, primary: false },
    { key: "clippingPlanes", group: "view", icon: "clippingPlanes", onClick: () => viewer.toggleClippingPlanesPanel(), pressed: true, primary: false },
    // Appearance.
    // The lights window (editor/lights-panel.js); the sun and the raking
    // light in its submenu.
    { key: "lights", group: "appearance", icon: "lights", onClick: () => viewer.toggleLightsPanel(), pressed: true, primary: false },
    { key: "environmentMap", group: "appearance", icon: "environmentMap", onClick: () => {}, pressed: true, primary: false },
    // Rain, snow, fog and storms: their window (editor/weather.js, loaded on
    // first use by editor/weather-lazy.js).
    { key: "weather", group: "appearance", icon: "weather", onClick: () => viewer.toggleWeatherPanel(), prefetch: () => viewer.preloadWeather?.(), pressed: true, primary: false },
    // Spring, summer, autumn, winter: their window (editor/weather.js too).
    { key: "seasons", group: "appearance", icon: "seasons", onClick: () => viewer.toggleSeasonsPanel(), prefetch: () => viewer.preloadWeather?.(), pressed: true, primary: false },
    // Sound in the scene: ambient, point and spot sources (editor/scene-sounds.js).
    { key: "sounds", group: "appearance", icon: "sounds", onClick: () => viewer.toggleSoundsPanel?.(), pressed: true, primary: false },
    // A lighting, weather and rendering picked for the model by rules
    // (editor/scene-suggest.js).
    { key: "sceneSuggest", group: "appearance", icon: "sceneSuggest", onClick: () => viewer.toggleSceneSuggestPanel(), pressed: true, primary: false },
    // A typical setting round the model, generated: its window, the year on
    // a slider (editor/surroundings-panel.js).
    { key: "surroundings", group: "appearance", icon: "surroundings", onClick: () => viewer.toggleSurroundingsPanel(), pressed: true, primary: false },
    { key: "rendering", group: "appearance", icon: "rendering", onClick: () => {}, pressed: false, primary: false },
    // The model's materials, with built-in material types
    // (editor/materials-editor.js).
    { key: "materials", group: "appearance", icon: "materials", onClick: () => viewer.toggleMaterialsPanel(), pressed: true, primary: false },
    { key: "shading", group: "appearance", icon: "shading", onClick: () => viewer.toggleShadingPanel(), pressed: true, primary: false },
    { key: "wireframe", group: "appearance", icon: "wireframe", onClick: () => viewer.toggleWireframeMode(), pressed: true, primary: false },
    { key: "background", group: "appearance", icon: "background", onClick: () => {}, pressed: false, primary: false },
    // What the model stands on: a window of tiles (ui/ground-panel.js).
    { key: "ground", group: "appearance", icon: "ground", onClick: () => viewer.toggleGroundPanel(), pressed: true, primary: false },
    { key: "resetSettings", group: "appearance", icon: "resetSettings", onClick: () => viewer.resetModelSettings(), primary: false },
    // Inspect, measure, annotate.
    { key: "picking", group: "inspect", icon: "picking", onClick: () => viewer.togglePickingMode(), pressed: true, primary: false },
    { key: "hierarchy", group: "inspect", icon: "hierarchy", onClick: () => {}, pressed: true, primary: false },
    { key: "ruler", group: "inspect", icon: "ruler", onClick: () => viewer.toggleDistanceMeasurement(), pressed: true, primary: false },
    { key: "annotate", group: "inspect", icon: "annotate", onClick: () => viewer.openAnnotationDialogWithAutoPicking(), primary: false },
    { key: "certainty", group: "inspect", icon: "certainty", onClick: () => viewer.toggleCertaintyView(), pressed: true, primary: false },
    // A table that drives the model: colours, labels and alerts that follow
    // its rows as they change (editor/live-data.js).
    { key: "liveData", group: "inspect", icon: "liveData", onClick: () => viewer.toggleLiveDataPanel?.(), pressed: true, primary: false },
    // The scene connected to its manifest, its model's file and other
    // viewers: a shared session (editor/live-link.js).
    { key: "liveLink", group: "inspect", icon: "liveLink", onClick: () => viewer.toggleLiveLinkPanel?.(), pressed: true, primary: false },
    { key: "statistics", group: "inspect", icon: "statistics", onClick: () => {}, pressed: false, primary: false },
    // Is the model ready to publish (ui/validation-report.js).
    { key: "validationReport", group: "inspect", icon: "validationReport", onClick: () => viewer.toggleValidationReport(), pressed: true, primary: false },
    // Questions about a building model, answered by the AI assistant from
    // its IFC properties (ai/ifc-query.js); shown only when it can be used.
    { key: "ifcQuery", group: "inspect", icon: "ifcQuery", onClick: () => viewer.toggleIfcQuery(), pressed: true, primary: false },
    // Help.
    { key: "reportBug", group: "help", icon: "reportBug", onClick: () => reportBug(), primary: false },
    { key: "help", group: "help", icon: "help", onClick: () => viewer.showKeyboardShortcutsHint({ manual: true }), pressed: true, primary: false },
    // Every notice and console error, the quiet ones too (ui/event-log.js).
    { key: "eventLog", group: "help", icon: "eventLog", onClick: () => viewer.toggleEventLog(), pressed: true, primary: false },
    // The credits window (sandbox.js, main.js toggleCredits).
    { key: "credits", group: "help", icon: "credits", onClick: () => viewer.toggleCredits(), pressed: true, primary: false },
    // The intro once more, over the viewer (intro-overlay.js); only on the
    // standalone page and in the app, which ship it. The menu closes first;
    // the intro's model loads underneath while it plays.
    { key: "intro", group: "help", icon: "intro", onClick: () => { viewer.openToolbarMenu?.(null); if (replayIntro(core.currentLanguage)) viewer.openIntroModel?.(); }, primary: false },
  ];

  // Not in the app (remote.js): the WebView ignores download links, and the
  // preview and save buttons send to the server.
  if ((!core.isLightweight || core.isLocalPreview) && !isAppBuild()) {
    // File: before the help group.
    tools.splice(tools.findIndex((tool) => tool.group === "help"), 0,
      // What to fix before saving and rendering (editor/publish-check.js).
      { key: "publishCheck", group: "file", icon: "publishCheck", onClick: () => viewer.togglePublishCheckPanel(), pressed: true, primary: false },
      { key: "download", group: "file", icon: "download", onClick: () => downloadFile(core.fileObject.filename), pressed: true, primary: false },
      { key: "preview", group: "file", icon: "preview", onClick: () => viewer.takeScreenshot(), primary: false },
      // All the views of a model uploaded to the worker (thumbnail-capture.js);
      // Drupal keeps only the main thumbnail.
      ...(BUILD !== "drupal"
        ? [{ key: "generateThumbnails", group: "file", icon: "generateThumbnails", onClick: () => viewer.generateThumbnails(), primary: false }]
        : []),
      { key: "save", group: "file", icon: "save", onClick: () => {}, primary: false }
    );
  }

  // The app's own tools (app-features.js); none on the web.
  viewer.appToolbarTools = appToolbarTools(viewer);
  if (viewer.appToolbarTools.length) {
    tools.splice(tools.findIndex((tool) => tool.group === "help"), 0, ...viewer.appToolbarTools);
  }

  if (!isBugReportEnabled()) {
    tools.splice(tools.findIndex((tool) => tool.key === "reportBug"), 1);
  }

  // The menus layout (ui/menu-toolbar.js): the tools of the submenus that
  // belong to other menus there stand on their own.
  const menus = isMenuToolbarEnabled(viewer);
  if (menus) {
    MENU_SKIPPED_TOOLS.forEach((key) => {
      const index = tools.findIndex((tool) => tool.key === key);
      if (index >= 0) tools.splice(index, 1);
    });
    tools.push(
      { key: "rakingLight", group: "analysis", icon: "rakingLight", onClick: () => {}, primary: false },
      { key: "sunStudy", group: "analysis", icon: "sunStudy", onClick: () => {}, primary: false },
      // The comparisons lay their own bar over the model: the menu closes.
      { key: "compare", group: "analysis", icon: "compare", onClick: () => { viewer.toggleCompare?.(); viewer.openToolbarMenu?.(null); }, pressed: true, primary: false },
      { key: "compareLook", group: "view", icon: "compareLook", onClick: () => { viewer.toggleCompare?.({ kind: "look" }); viewer.openToolbarMenu?.(null); }, pressed: true, primary: false },
      // The model's details (metadata.js): on a phone or a tablet on its
      // side only here, the card in the corner giving way to the menus.
      { key: "modelDetails", group: "inspect", icon: "modelDetails", onClick: () => { expandMetadata(); viewer.openToolbarMenu?.(null); }, pressed: true, primary: false },
      { key: "annotateTour", group: "story", icon: "annotateTour", onClick: () => viewer.toggleTour(), pressed: true, primary: false },
      { key: "annotatePhotos", group: "story", icon: "annotatePhotos", onClick: () => viewer.togglePhotosPanel(), pressed: true, primary: false },
      { key: "annotateImport", group: "file", icon: "annotateImport", onClick: () => viewer.triggerAnnotationsXmlImport(), primary: false },
      { key: "annotateExport", group: "file", icon: "annotateExport", onClick: () => viewer.downloadAnnotationsXmlFile(), primary: false },
      { key: "IIIFimport", group: "file", icon: "IIIFimport", onClick: () => viewer.trigger3IFManifestImport(), primary: false },
      { key: "IIIFexport", group: "file", icon: "IIIFexport", onClick: () => viewer.export3IFManifest(), primary: false },
      { key: "oneExport", group: "file", icon: "oneExport", onClick: () => viewer.exportOneContainer(), primary: false },
      // Shown where models can be uploaded (updateEditorToolbarState).
      { key: "oneUpload", group: "file", icon: "oneUpload", onClick: () => viewer.uploadOneContainer(), primary: false },
      // Another reconstruction of a part, from a file (editor/variant-add.js).
      // Another model beside the one shown, a part of it (editor/variant-add.js).
      { key: "partAdd", group: "file", icon: "partAdd", onClick: () => { viewer.openToolbarMenu?.(null); viewer.addPartFromFile(); }, primary: false },
      { key: "variantAdd", group: "file", icon: "variantAdd", onClick: () => { viewer.openToolbarMenu?.(null); viewer.addVariantFromFile(); }, primary: false },
      // The manifest as it would be exported now (ui/manifest-preview.js).
      { key: "manifestPreview", group: "file", icon: "manifestPreview", onClick: () => viewer.toggleManifestPreview(), pressed: true, primary: false },
    );
  }

  // The tools the site offers (viewer.tools, ?tools=: ui/tool-filter.js).
  const offered = filterTools(tools);
  tools.splice(0, tools.length, ...offered);
  viewer.offeredTools = tools.map((tool) => tool.key);

  // A tool panel opening (touch devices, ui/tool-panel-chrome.js) folds the
  // secondary tools away, so the expanded tray does not cover the model too.
  // After the tap that opened it: bindTouchSubmenus would otherwise open the
  // tool's submenu again on the folded tray; folding closes submenus.
  viewer.bindEventListener(document, TOOL_PANEL_OPEN_EVENT, () => {
    setTimeout(() => {
      if (viewer.isToolbarExpanded) toggleToolbarExpanded(viewer);
    }, 0);
  });

  viewer.editorToolbarButtons = {};
  // The tools by key: their actions for the shortcuts of the menus
  // (ui/format-tools.js).
  viewer.editorToolbarTools = Object.fromEntries(tools.map((tool) => [tool.key, tool]));
  // Shared by the Lights, Environment map and Rendering submenus.
  viewer.lightsSubmenuButtons = {};
  viewer.toneMappingPreviewCanvases = {};
  // Tour and photos have their own buttons in the menus.
  viewer.annotateSubmenuButtons = {};
  const menuButtons = {};
  viewer.environmentMapPreset = viewer.environmentMapPreset || "neutral";
  viewer.shadingMode = viewer.shadingMode || "original";

  const secondaryTray = document.createElement("div");
  secondaryTray.className = "viewer-editor-toolbar_secondary-tray";
  viewer.editorToolbarSecondaryTray = secondaryTray;

  tools.forEach((tool) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "viewer-editor-tool";
    if (!tool.primary) {
      button.classList.add("viewer-editor-tool-not-primary");
    }
    button.dataset.tool = tool.key;
    if (tool.group) button.dataset.group = tool.group;
    button.dataset.pressed = tool.pressed ? "true" : "false";
    button.dataset.primary = tool.primary ? "true" : "false";
    if (tool.key === "materials") {
      const label = t("gui.materials", "Materials");
      button.setAttribute("title", label);
      button.setAttribute("aria-label", label);
    }
    if (tool.key === "shading") {
      const label = t("gui.shading", "Shading");
      button.setAttribute("title", label);
      button.setAttribute("aria-label", label);
    }
    button.innerHTML = `
      <span class="viewer-editor-tool_icon" aria-hidden="true">${tool.svg || getEditorToolbarIcon(tool.icon)}</span>
      <span class="viewer-editor-tool_sr"></span>
    `;
    if (tool.key === "moveToolbar") {
      // The menus drag the toolbar themselves (ui/menu-toolbar.js).
      if (!menus) initializeEditorToolbarDrag(button, viewer, toolbar, getEditorToolbarHost(viewer));
    }
    else if (tool.key === "clippingPlanes") {
      button.classList.add("has-submenu");
      const submenu = document.createElement("div");
      submenu.className = "viewer-editor-tool_submenu";
      const submenuItems = [
        { key: "displayHelperX", icon: "displayHelperX", label: t("gui.displayHelperX", "Show X helper"), onClick: () => viewer.toggleClippingPlaneHelper("x") },
        { key: "displayHelperY", icon: "displayHelperY", label: t("gui.displayHelperY", "Show Y helper"), onClick: () => viewer.toggleClippingPlaneHelper("y") },
        { key: "displayHelperZ", icon: "displayHelperZ", label: t("gui.displayHelperZ", "Show Z helper"), onClick: () => viewer.toggleClippingPlaneHelper("z") },
        { key: "visible", icon: "visible", label: t("gui.visible", "Visible"), onClick: () => viewer.toggleClippingPlaneVisible() },
      ];
      viewer.clippingPlaneSubmenuButtons = {};
      submenuItems.forEach((item) => {
        const subButton = document.createElement("button");
        subButton.type = "button";
        subButton.className = "viewer-editor-tool viewer-editor-tool_submenu-button";
        subButton.dataset.tool = item.key;
        subButton.innerHTML = `
          <span class="viewer-editor-tool_icon" aria-hidden="true">${getEditorToolbarIcon(item.icon)}</span>
        `;
        subButton.setAttribute("title", item.label);
        subButton.setAttribute("aria-label", item.label);
        viewer.bindEventListener(subButton, "click", (event) => {
          event.stopPropagation();
          item.onClick();
        });
        submenu.appendChild(subButton);
        viewer.clippingPlaneSubmenuButtons[item.key] = subButton;
      });
      button.appendChild(submenu);
    } else if (tool.key === "ruler") {
      button.classList.add("has-submenu");
      const submenu = document.createElement("div");
      submenu.className = "viewer-editor-tool_submenu";
      const submenuItems = [
        { key: "distance", icon: "measureDistance", onClick: () => viewer.setMeasurementMode("distance") },
        { key: "angle", icon: "measureAngle", onClick: () => viewer.setMeasurementMode("angle") },
        { key: "area", icon: "measureArea", onClick: () => viewer.setMeasurementMode("area") },
        { key: "dimensions", icon: "measureDimensions", onClick: () => viewer.toggleModelDimensions() },
        { key: "clear", icon: "measureClear", onClick: () => { viewer.clearMeasurements(); viewer.updateEditorToolbarState(); } },
      ];
      viewer.measurementSubmenuButtons = {};
      submenuItems.forEach((item) => {
        const subButton = document.createElement("button");
        subButton.type = "button";
        subButton.className = "viewer-editor-tool viewer-editor-tool_submenu-button";
        subButton.dataset.tool = `measure-${item.key}`;
        subButton.innerHTML = `
          <span class="viewer-editor-tool_icon" aria-hidden="true">${getEditorToolbarIcon(item.icon)}</span>
        `;
        viewer.bindEventListener(subButton, "click", (event) => {
          event.stopPropagation();
          viewer.stopHandMode();
          item.onClick();
        });
        submenu.appendChild(subButton);
        viewer.measurementSubmenuButtons[item.key] = subButton;
      });

      // Model unit: the button shows the unit in use; its menu picks another
      // (remembered for this model) or goes back to the automatic one.
      const unitsButton = document.createElement("button");
      unitsButton.type = "button";
      unitsButton.className = "viewer-editor-tool viewer-editor-tool_submenu-button has-submenu viewer-editor-tool_unit";
      unitsButton.dataset.tool = "measure-units";
      unitsButton.innerHTML = '<span class="viewer-editor-tool_icon viewer-editor-tool_unit-label" aria-hidden="true">m</span>';
      const unitsMenu = document.createElement("div");
      unitsMenu.className = "viewer-editor-tool_submenu viewer-editor-tool_submenu-units";
      viewer.measurementUnitButtons = {};
      ["auto", ...Object.keys(MODEL_UNITS)].forEach((unit) => {
        const choice = document.createElement("button");
        choice.type = "button";
        choice.className = "viewer-editor-tool viewer-editor-tool_submenu-button viewer-editor-tool_unit-choice";
        choice.dataset.unit = unit;
        choice.innerHTML = `<span class="viewer-editor-tool_icon viewer-editor-tool_unit-label" aria-hidden="true">${unit === "auto" ? "A" : unit}</span>`;
        viewer.bindEventListener(choice, "click", (event) => {
          event.stopPropagation();
          viewer.setModelUnit(unit);
        });
        unitsMenu.appendChild(choice);
        viewer.measurementUnitButtons[unit] = choice;
      });
      unitsButton.appendChild(unitsMenu);
      viewer.bindEventListener(unitsButton, "click", (event) => event.stopPropagation());
      submenu.appendChild(unitsButton);
      viewer.measurementSubmenuButtons.units = unitsButton;

      button.appendChild(submenu);
    } else if (tool.key === "annotate" && !menus) {
      button.classList.add("has-submenu");
      const submenu = document.createElement("div");
      submenu.className = "viewer-editor-tool_submenu";
      const submenuItems = [
        { key: "annotateAdd", icon: "annotateAdd", label: t("gui.annotateAdd", "Add Annotation"), onClick: () => viewer.openAnnotationDialogWithAutoPicking() },
        { key: "annotateTour", icon: "annotateTour", label: t("tour.start", "Start guided tour"), onClick: () => viewer.toggleTour() },
        { key: "annotatePhotos", icon: "annotatePhotos", label: t("gui.annotatePhotos", "Historical photos"), onClick: () => viewer.togglePhotosPanel() },
        { key: "annotateImport", icon: "annotateImport", label: t("gui.annotateImport", "Import Annotations"), onClick: () => viewer.triggerAnnotationsXmlImport() },
        { key: "annotateExport", icon: "annotateExport", label: t("gui.annotateExport", "Export Annotations"), onClick: () => viewer.downloadAnnotationsXmlFile() },
        { key: "IIIFimport", icon: "IIIFimport", label: t("gui.IIIFimport", "Import 3IF"), onClick: () => viewer.trigger3IFManifestImport() },
        { key: "IIIFexport", icon: "IIIFexport", label: t("gui.IIIFexport", "Export to IIIF"), onClick: () => viewer.export3IFManifest() },
        { key: "oneExport", icon: "oneExport", label: t("gui.oneExport", "Save as .one4d"), onClick: () => viewer.exportOneContainer() },
        { key: "oneUpload", icon: "oneUpload", label: t("gui.oneUpload", "Save .one4d to the repository"), onClick: () => viewer.uploadOneContainer() },
        { key: "partAdd", icon: "partAdd", label: t("gui.partAdd", "Add a part from a file…"), onClick: () => viewer.addPartFromFile() },
        { key: "variantAdd", icon: "variantAdd", label: t("gui.variantAdd", "Add variant from a file…"), onClick: () => viewer.addVariantFromFile() },
        { key: "manifestPreview", icon: "manifestPreview", label: t("gui.manifestPreview", "Preview manifest"), onClick: () => viewer.toggleManifestPreview() },
      ];
      submenuItems.forEach((item) => {
        const subButton = document.createElement("button");
        subButton.type = "button";
        subButton.className = "viewer-editor-tool viewer-editor-tool_submenu-button";
        subButton.dataset.tool = item.key;
        subButton.innerHTML = `
          <span class="viewer-editor-tool_icon" aria-hidden="true">${getEditorToolbarIcon(item.icon)}</span>
        `;
        subButton.setAttribute("title", item.label);
        subButton.setAttribute("aria-label", item.label);
        viewer.bindEventListener(subButton, "click", (event) => {
          event.stopPropagation();
          item.onClick();
        });
        submenu.appendChild(subButton);
        viewer.annotateSubmenuButtons[item.key] = subButton;
      });
      button.appendChild(submenu);
    } else if (tool.key === "hierarchy") {
      button.classList.add("has-submenu");
      const submenu = document.createElement("div");
      submenu.className = "viewer-editor-tool_submenu viewer-editor-hierarchy-submenu";
      viewer.hierarchySubmenu = submenu;
      const hierarchyList = document.createElement("div");
      hierarchyList.className = "viewer-editor-hierarchy-submenu-list";
      viewer.hierarchySubmenuList = hierarchyList;
      const clearButton = document.createElement("button");
      clearButton.type = "button";
      clearButton.className = "viewer-editor-tool viewer-editor-tool_submenu-button viewer-editor-hierarchy-clear";
      viewer.bindEventListener(clearButton, "click", (event) => {
        event.stopPropagation();
        viewer.clearHierarchySelection();
      });
      viewer.hierarchyClearButton = clearButton;
      viewer.hierarchySubmenuButtons = {};
      submenu.appendChild(hierarchyList);
      submenu.appendChild(clearButton);
      button.appendChild(submenu);
    } else if (tool.key === "save") {
      button.classList.add("has-submenu");
      const submenu = document.createElement("div");
      submenu.className = "viewer-editor-tool_submenu viewer-editor-save-submenu";
      viewer.bindEventListener(submenu, "click", (event) => {
        event.stopPropagation();
      });
      const submenuItems = [
        { key: "Position", label: t("gui.position", "Position") },
        { key: "Rotation", label: t("gui.rotation", "Rotation") },
        { key: "Scale", label: t("gui.scale", "Scale") },
        { key: "Camera", label: t("gui.camera", "Camera") },
        { key: "DirectionalLight", label: t("gui.directionalLight", "Directional Light") },
        { key: "AmbientLight", label: t("gui.ambientLight", "Ambient Light") },
        /*{ key: "CameraLight", label: t("gui.cameraLight", "Camera Light") },*/
        { key: "BackgroundColor", label: t("gui.backgroundColor", "Background Color") },
        { key: "Materials", label: t("gui.materials", "Materials") },
        { key: "ClippingPlanes", label: t("gui.saveClippingPlanes", "Section cuts") },
        { key: "Measurements", label: t("gui.saveMeasurements", "Measurements") },
      ];
      viewer.saveSubmenuCheckboxes = {};
      submenuItems.forEach((item) => {
        const row = document.createElement("label");
        row.className = "viewer-editor-save-option";
        row.setAttribute("title", item.label);
        row.setAttribute("aria-label", item.label);

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = Boolean(viewer.saveProperties[item.key]);
        checkbox.dataset.property = item.key;
        viewer.bindEventListener(checkbox, "click", (event) => {
          event.stopPropagation();
        });
        viewer.bindEventListener(checkbox, "change", (event) => {
          event.stopPropagation();
          viewer.saveProperties[item.key] = event.target.checked;
        });

        const text = document.createElement("span");
        text.className = "viewer-editor-save-option_label";
        text.textContent = item.label;

        row.appendChild(checkbox);
        row.appendChild(text);
        submenu.appendChild(row);
        viewer.saveSubmenuCheckboxes[item.key] = { row, checkbox, text };
      });

      const actions = document.createElement("div");
      actions.className = "viewer-editor-save-actions";

      const saveButton = document.createElement("button");
      saveButton.type = "button";
      saveButton.className = "viewer-editor-save-apply";
      saveButton.textContent = t("gui.saveSettings", "Save settings");
      viewer.bindEventListener(saveButton, "click", (event) => {
        event.stopPropagation();
        viewer.saveEditorMetadata();
      });
      viewer.saveSubmenuActionButton = saveButton;

      actions.appendChild(saveButton);
      submenu.appendChild(actions);
      button.appendChild(submenu);
    } else if (tool.key === "statistics") {
      button.classList.add("has-submenu");
      const submenu = document.createElement("div");
      submenu.className = "viewer-editor-tool_submenu";
      viewer.statisticsSubmenuButtons = {};

      const appendStatisticsSubmenuItems = (items, container) => {
        items.forEach((item) => {
          const subButton = document.createElement("button");
          subButton.type = "button";
          subButton.className = "viewer-editor-tool viewer-editor-tool_submenu-button";
          subButton.dataset.tool = item.key;
          subButton.setAttribute("title", item.label);
          subButton.setAttribute("aria-label", item.label);
          subButton.setAttribute("aria-pressed", item.pressed);

          const iconSpan = document.createElement("span");
          iconSpan.className = "viewer-editor-tool_icon";
          iconSpan.setAttribute("aria-hidden", "true");
          iconSpan.innerHTML = getEditorToolbarIcon(item.icon);
          subButton.appendChild(iconSpan);

          const srSpan = document.createElement("span");
          srSpan.className = "viewer-editor-tool_sr";
          srSpan.textContent = item.label;
          subButton.appendChild(srSpan);

          if (item.onClick) {
            viewer.bindEventListener(subButton, "click", (event) => {
              event.stopPropagation();
              item.onClick();
            });
          }

          if (item.children) {
            subButton.classList.add("has-submenu");
            const nested = document.createElement("div");
            nested.className = "viewer-editor-tool_submenu";
            appendStatisticsSubmenuItems(item.children, nested);
            subButton.appendChild(nested);
          }

          viewer.statisticsSubmenuButtons[item.key] = subButton;
          container.appendChild(subButton);
        });
      };

      appendStatisticsSubmenuItems([
        {
          key: "toggleStats",
          icon: "statistics",
          label: t("gui.statistics", "Statistics"),
          pressed: false,
          onClick: () => viewer.toggleStatsVisibility(),
        },
        {
          key: "performance",
          icon: "performance",
          label: t("gui.performance", "Performance"),
          children: [
            {
              key: "performanceDefault",
              icon: "statistics",
              label: t("gui.default", "Default"),
              onClick: () => viewer.setPerformanceMode("default"),
              pressed: true,
            },
            {
              key: "performanceHigh",
              icon: "performanceHigh",
              label: t("gui.highPerformance", "High-performance"),
              onClick: () => viewer.setPerformanceMode("high-performance"),
              pressed: true,
            },
            {
              key: "performanceLow",
              icon: "performanceLow",
              label: t("gui.lowPower", "Low-power"),
              onClick: () => viewer.setPerformanceMode("low-power"),
              pressed: true,
            },
          ],
        },
      ], submenu);

      button.appendChild(submenu);
    } else if (tool.key === "lights" || tool.key === "environmentMap" || tool.key === "rendering") {
      button.classList.add("has-submenu");
      const submenu = document.createElement("div");
      submenu.className = "viewer-editor-tool_submenu";
      // In the menus the sun and the raking light are under Analysis.
      const items = LIGHTS_SUBMENU_ITEMS[tool.key](viewer)
        .filter((item) => !menus || (item.key !== "lightSun" && item.key !== "lightRaking"));
      if (items.length) {
        appendLightsSubmenuItems(viewer, items, submenu);
        button.appendChild(submenu);
      } else {
        // The menus: nothing left under Lights, which opens its window.
        button.classList.remove("has-submenu");
      }
    } else if (tool.key === "sunStudy" || tool.key === "rakingLight") {
      button.classList.add("has-submenu");
      const submenu = document.createElement("div");
      submenu.className = "viewer-editor-tool_submenu";
      const source = tool.key === "sunStudy" ? "lightSun" : "lightRaking";
      const items = LIGHTS_SUBMENU_ITEMS.lights(viewer).find((item) => item.key === source)?.children || [];
      appendLightsSubmenuItems(viewer, items, submenu);
      button.appendChild(submenu);
    } else if (tool.key === "background") {
      button.classList.add("has-submenu");
      const submenu = document.createElement("div");
      submenu.className = "viewer-editor-tool_submenu";
      viewer.backgroundSubmenuButtons = {};

      const normalizeColorValue = (value) => {
        if (typeof value !== "string") return "#ffffff";
        if (value.startsWith("0x")) {
          return `#${value.slice(2).padStart(6, "0")}`;
        }
        return value.startsWith("#") ? value : `#${value}`;
      };

      const appendSubmenuItems = (items, container) => {
        items.forEach((item) => {
          const subButton = document.createElement("button");
          subButton.type = "button";
          subButton.className = "viewer-editor-tool viewer-editor-tool_submenu-button";
          subButton.dataset.tool = item.key;
          subButton.setAttribute("title", item.label);
          subButton.setAttribute("aria-label", item.label);

          if (item.hideIcon !== true) {
            const iconSpan = document.createElement("span");
            iconSpan.className = "viewer-editor-tool_icon";
            iconSpan.setAttribute("aria-hidden", "true");
            iconSpan.innerHTML = getEditorToolbarIcon(item.icon);
            subButton.appendChild(iconSpan);
          }

          if (item.type === "color") {
            subButton.classList.add("viewer-editor-tool_submenu-control");
            if (item.compactPicker === true) {
              subButton.classList.add("viewer-editor-tool_submenu-control-picker-compact");
            }
            if (item.hideIcon === true) {
              subButton.classList.add("viewer-editor-tool_submenu-control-no-icon");
            }

            const colorInput = document.createElement("input");
            colorInput.type = "color";
            colorInput.value = normalizeColorValue(item.value());
            colorInput.className = "viewer-editor-tool_submenu-input";
            colorInput.addEventListener("click", (event) => event.stopPropagation());
            colorInput.addEventListener("input", (event) => {
              const value = event.target.value;
              item.onChange(value);
              colorInput.value = normalizeColorValue(value);
            });
            subButton.appendChild(colorInput);
            subButton._colorInput = colorInput;
          } else if (item.onClick) {
            viewer.bindEventListener(subButton, "click", (event) => {
              event.stopPropagation();
              item.onClick();
            });
          }

          viewer.backgroundSubmenuButtons[item.key] = subButton;
          container.appendChild(subButton);
        });
      };

      appendSubmenuItems([
        {
          key: "backgroundTypeLinear",
          icon: "backgroundLinear",
          label: t("gui.linear", "Linear"),
          onClick: () => {
            viewer.backgroundType["Background Type"] = "linear";
            changeBackground(
              "linear",
              viewer.colors.BackgroundColor,
              viewer.colors.BackgroundColorOuter
            );
            viewer.updateEditorToolbarState();
          },
        },
        {
          key: "backgroundTypeGradient",
          icon: "backgroundGradient",
          label: t("gui.gradient", "Gradient"),
          onClick: () => {
            viewer.backgroundType["Background Type"] = "gradient";
            changeBackground(
              "gradient",
              viewer.colors.BackgroundColor,
              viewer.colors.BackgroundColorOuter
            );
            viewer.updateEditorToolbarState();
          },
        },
        {
          key: "backgroundColor",
          icon: "backgroundInner",
          label: t("gui.backgroundColor", "Background Color"),
          type: "color",
          compactPicker: true,
          value: () => viewer.colors.BackgroundColor,
          onChange: (value) => {
            viewer.colors.BackgroundColor = value;
            changeBackground(
              viewer.backgroundType["Background Type"],
              viewer.colors.BackgroundColor,
              viewer.colors.BackgroundColorOuter
            );
          },
        },
        {
          key: "backgroundColorOuter",
          icon: "backgroundOuter",
          label: t("gui.backgroundColorOuter", "Background Color Outer"),
          type: "color",
          compactPicker: true,
          value: () => viewer.colors.BackgroundColorOuter,
          onChange: (value) => {
            viewer.colors.BackgroundColorOuter = value;
            changeBackground(
              viewer.backgroundType["Background Type"],
              viewer.colors.BackgroundColor,
              viewer.colors.BackgroundColorOuter
            );
          },
        },
      ], submenu);

      button.appendChild(submenu);
    } else if (tool.key === "upAxis") {
      button.classList.add("has-submenu");
      const submenu = document.createElement("div");
      submenu.className = "viewer-editor-tool_submenu viewer-editor-tool_submenu--grid";
      viewer.upAxisSubmenuButtons = {};
      UP_AXES.forEach((axis) => {
        const label = upAxisLabel(axis);
        const subButton = document.createElement("button");
        subButton.type = "button";
        subButton.className = "viewer-editor-tool viewer-editor-tool_submenu-button";
        subButton.dataset.tool = `upAxis-${axis}`;
        subButton.setAttribute("title", label);
        subButton.setAttribute("aria-label", label);
        subButton.innerHTML = `
          <span class="viewer-editor-tool_icon" aria-hidden="true">${upAxisIcon(axis)}</span>
        `;
        viewer.bindEventListener(subButton, "click", (event) => {
          event.stopPropagation();
          viewer.setUpAxis(axis);
        });
        viewer.upAxisSubmenuButtons[axis] = subButton;
        submenu.appendChild(subButton);
      });
      button.appendChild(submenu);
    } else if (tool.key === "download") {
      if (!core.isLightweight || core.isLocalPreview) {
        button.href = core.downloadModelElement;
        button.target = "_blank";
        button.rel = "noopener noreferrer";
        button.download = core.fileObject.filename;
      }
    }
    viewer.bindEventListener(button, "click", (event) => {
      // A click on one of its submenu's items is that item's.
      if (event.target.closest?.(".viewer-editor-tool_submenu")) return;
      viewer.stopHandMode();
      if (tool.onClick) {
        tool.onClick();
      }
    });
    // A tool downloaded on first use (e.g. the weather): fetched as the
    // pointer or focus reaches its button, so the click finds it there.
    if (tool.prefetch) {
      ["pointerenter", "focusin"].forEach((type) => viewer.bindEventListener(button, type, tool.prefetch));
    }
    if (menus) menuButtons[tool.key] = button;
    else if (tool.primary) toolbar.appendChild(button);
    else secondaryTray.appendChild(button);
    viewer.editorToolbarButtons[tool.key] = button;
    if (["annotateTour", "annotatePhotos", "annotateImport", "annotateExport", "IIIFimport", "IIIFexport", "oneExport", "oneUpload", "partAdd", "variantAdd"].includes(tool.key)) {
      viewer.annotateSubmenuButtons[tool.key] = button;
    }
    if (!tool.primary) viewer.editorSecondaryKeys.push(button);
  });

  const actionMenuToolKeys = ["statistics", "publishCheck", "validationReport", "background", "preview", "generateThumbnails", "save"];
  if (viewer.actionMenuPanel && !menus) {
    actionMenuToolKeys.forEach((key) => {
      const button = viewer.editorToolbarButtons[key];
      if (!button) return;

      button.classList.add("viewer-action-menu_editor-tool");
      const label = document.createElement("span");
      label.className = "viewer-action-menu_editor-tool-label";
      label.textContent = button.getAttribute("aria-label") || key;
      button.appendChild(label);
      viewer.actionMenuPanel.appendChild(button);
    });
  }

  if (menus) {
    const host = getEditorToolbarHost(viewer);
    host?.appendChild(toolbar);
    core.editorToolbar = toolbar;
    core.editorToolbar.classList.add("editorToolbar-hidden");
    buildMenuToolbar(viewer, toolbar, host, menuButtons);
    viewer.updateFullscreenButtonIcon();
    viewer.updateEditorToolbarLabels();
    viewer.updateEditorToolbarState();
    return;
  }

  toolbar.appendChild(secondaryTray);
  bindTouchSubmenus(viewer, toolbar, secondaryTray);
  bindSubmenuFitting(viewer, toolbar);

  const expandButton = document.createElement("button");
  expandButton.type = "button";
  expandButton.className = "viewer-editor-tool viewer-editor-expand";
  expandButton.innerHTML = `<span class="viewer-editor-tool_icon" aria-hidden="true">${getEditorToolbarIcon("expand")}</span>`;
  expandButton.dataset.primary = "true";
  expandButton.setAttribute("aria-expanded", "false");
  expandButton.setAttribute("title", t("gui.expand", "Expand toolbar"));
  expandButton.setAttribute("aria-label", t("gui.expand", "Expand toolbar"));
  viewer.bindEventListener(expandButton, "click", () => toggleToolbarExpanded(viewer));
  toolbar.appendChild(expandButton);
  viewer.editorToolbarButtons.expand = expandButton;

  if (viewer.actionMenu) {
    viewer.actionMenu.classList.add("viewer-action-menu_in-toolbar");
    toolbar.appendChild(viewer.actionMenu);
  }

  getEditorToolbarHost(viewer)?.appendChild(toolbar);
  core.editorToolbar = toolbar;
  core.editorToolbar.classList.add("editorToolbar-hidden");
  core.editorToolbar.classList.add("collapsed");
  syncToolbarExpandAnchorMode(viewer, core.editorToolbar);
  syncToolbarExpandOffset(viewer, core.editorToolbar);

  if (!hasConfiguredToolbarPosition(viewer)) {
    requestAnimationFrame(() => {
      if (!core.editorToolbar) return;
      const host = getEditorToolbarHost(viewer);
      if (!host) return;

      const hostRect = host.getBoundingClientRect();
      const baseLeft = getToolbarBaseLeft(core.editorToolbar);
      const centeredX = Math.max((hostRect.width - core.editorToolbar.offsetWidth) / 2 - baseLeft, 0);
      core.editorToolbar.__setViewerToolbarPosition?.(
        centeredX,
        viewer.editorToolbarPosition?.y ?? 0,
        { explicit: false }
      );
    });
  }

  viewer.updateFullscreenButtonIcon();
  viewer.updateEditorToolbarLabels();
  viewer.updateEditorToolbarState();
  syncEditorToolbarSecondaryTrayWidth(viewer);
  viewer.bindEventListener(window, "resize", () => {
    // Phones have room for fewer of the model's own tools on the bar.
    syncFormatTools(viewer);
    syncEditorToolbarSecondaryTrayWidth(viewer);
    // The phone tray may wrap into different rows.
    updateToolbarGroups();
  });
}

export function updateHierarchySubmenuState(viewer) {
  if (!viewer.hierarchySubmenuButtons) return;

  const selectedIds = new Set(
    (core.selectedObjects || [])
      .filter((item) => item?.selected === true)
      .map((item) => String(item.id))
  );

  Object.entries(viewer.hierarchySubmenuButtons).forEach(([key, button]) => {
    const isActive = selectedIds.has(String(key));
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", isActive ? "true" : "false");
  });

  viewer.hierarchyClearButton?.toggleAttribute("disabled", selectedIds.size === 0);
}

export function updateStatisticsSubmenuState(viewer) {
  if (!viewer.statisticsSubmenuButtons) return;
  const isVisible = typeof core.stats !== "undefined" && core.stats?.dom?.style?.visibility !== "hidden";
  viewer.statisticsSubmenuButtons.toggleStats?.classList.toggle("is-active", isVisible);
  viewer.statisticsSubmenuButtons.toggleStats?.setAttribute("aria-pressed", isVisible ? "true" : "false");

  const currentMode = core.renderer?.powerPreference || core.CONFIG.viewer?.performanceMode || "default";
  const performanceMap = {
    performanceHigh: "high-performance",
    performanceLow: "low-power",
    performanceDefault: "default",
  };
  Object.entries(performanceMap).forEach(([key, value]) => {
    const isActive = currentMode === value;
    viewer.statisticsSubmenuButtons[key]?.classList.toggle("is-active", isActive);
    viewer.statisticsSubmenuButtons[key]?.setAttribute("aria-pressed", isActive ? "true" : "false");
  });
}

export function updateClippingPlanesSubmenuState(viewer) {
  if (!viewer.clippingPlaneSubmenuButtons) return;
  const clippingMode = core.planeParams?.clippingMode || {};

  viewer.clippingPlaneSubmenuButtons.displayHelperX?.classList.toggle(
    "is-active",
    Boolean(clippingMode.x)
  );
  viewer.clippingPlaneSubmenuButtons.displayHelperY?.classList.toggle(
    "is-active",
    Boolean(clippingMode.y)
  );
  viewer.clippingPlaneSubmenuButtons.displayHelperZ?.classList.toggle(
    "is-active",
    Boolean(clippingMode.z)
  );
  viewer.clippingPlaneSubmenuButtons.visible?.classList.toggle(
    "is-active",
    Boolean(core.planeParams?.outline?.visible)
  );
}

export function updateMeasurementSubmenuState(viewer) {
  if (!viewer.measurementSubmenuButtons) return;
  // The unit in use on the units button; the chosen one marked in its menu
  // ("auto" unless the user picked one).
  const unit = viewer.resolveModelUnit?.();
  const unitsLabel = viewer.measurementSubmenuButtons.units?.querySelector(":scope > .viewer-editor-tool_unit-label");
  if (unit && unitsLabel) unitsLabel.textContent = unit.key || "?";
  const chosen = unit?.source === "user" ? unit.key : "auto";
  Object.entries(viewer.measurementUnitButtons || {}).forEach(([key, choice]) => {
    choice.classList.toggle("is-active", key === chosen);
    choice.setAttribute("aria-pressed", key === chosen ? "true" : "false");
  });
  ["distance", "angle", "area"].forEach((mode) => {
    const active = viewer.RULER_MODE === true && viewer.measurementMode === mode;
    viewer.measurementSubmenuButtons[mode]?.classList.toggle("is-active", active);
    viewer.measurementSubmenuButtons[mode]?.setAttribute("aria-pressed", active ? "true" : "false");
  });
  const dimensionsShown = Boolean(viewer.measurementDimensions);
  viewer.measurementSubmenuButtons.dimensions?.classList.toggle("is-active", dimensionsShown);
  viewer.measurementSubmenuButtons.dimensions?.setAttribute("aria-pressed", dimensionsShown ? "true" : "false");
}

// An arrow up with the file's axis written under it.
function upAxisIcon(axis) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 13V3M8.5 6.5 12 3l3.5 3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><text x="12" y="22" text-anchor="middle" font-size="8.5" font-weight="700" font-family="Inter, system-ui, sans-serif" fill="currentColor">${axis}</text></svg>`;
}

export function updateUpAxisSubmenuState(viewer) {
  if (!viewer.upAxisSubmenuButtons) return;
  const activeAxis = viewer.getModelUpAxis?.();
  Object.entries(viewer.upAxisSubmenuButtons).forEach(([axis, button]) => {
    button?.classList.toggle("is-active", axis === activeAxis);
    button?.setAttribute("aria-pressed", axis === activeAxis ? "true" : "false");
  });
}

// The shading window (editor/shading.js) shows the mode.
export function updateShadingSubmenuState(viewer) {
  viewer.syncShadingPanel?.();
}

export function updateLightsSubmenuState(viewer) {
  if (!viewer.lightsSubmenuButtons) return;
  const environmentMapToggle = viewer.lightsSubmenuButtons.environmentMapToggle;
  if (environmentMapToggle) {
    const toggleLabel = environmentMapToggle.querySelector('.viewer-editor-tool_submenu-toggle-state');
    const isEnabled = (core.scene?.environmentIntensity ?? 0) > 0;
    if (toggleLabel) toggleLabel.textContent = isEnabled ? t("gui.on", "ON") : t("gui.off", "OFF");
    environmentMapToggle.setAttribute("aria-pressed", isEnabled ? "true" : "false");
    environmentMapToggle.classList.toggle("is-active", isEnabled);
  }


  const backgroundToggle = viewer.lightsSubmenuButtons.environmentMapBackground;
  if (backgroundToggle) {
    const shown = viewer.isEnvironmentBackgroundShown?.() === true;
    const label = backgroundToggle.querySelector(".viewer-editor-tool_submenu-toggle-state");
    if (label) label.textContent = shown ? t("gui.on", "ON") : t("gui.off", "OFF");
    backgroundToggle.setAttribute("aria-pressed", shown ? "true" : "false");
    backgroundToggle.classList.toggle("is-active", shown);
    viewer.lightsSubmenuButtons.environmentMapBlur?.classList.toggle("is-disabled", !shown);
  }

  const rendering = getRenderingSettings();
  const setPressed = (button, isActive) => {
    button?.classList.toggle("is-active", isActive);
    button?.setAttribute("aria-pressed", isActive ? "true" : "false");
  };
  Object.entries(RENDERING_TONE_MAPPING_KEYS).forEach(([key, toneMapping]) => {
    setPressed(viewer.lightsSubmenuButtons[key], rendering.toneMapping === toneMapping);
  });
  Object.entries(RENDERING_ANTIALIAS_KEYS).forEach(([key, antialias]) => {
    setPressed(viewer.lightsSubmenuButtons[key], rendering.postprocessing.antialias === antialias);
  });
  Object.entries(RENDERING_QUALITY_KEYS).forEach(([key, quality]) => {
    setPressed(viewer.lightsSubmenuButtons[key], viewer.getRenderQuality?.() === quality);
  });
  // Anti-aliasing belongs to the post-processing chain (which ambient
  // occlusion runs as well); the strength to ambient occlusion.
  viewer.lightsSubmenuButtons.renderingAntialias?.classList.toggle(
    "is-disabled",
    !rendering.postprocessing.enabled && !rendering.postprocessing.ao
  );
  viewer.lightsSubmenuButtons.renderingAoIntensity?.classList.toggle("is-disabled", !rendering.postprocessing.ao);
  const syncToggle = (button, isEnabled) => {
    const label = button?.querySelector(".viewer-editor-tool_submenu-toggle-state");
    if (label) label.textContent = isEnabled ? t("gui.on", "ON") : t("gui.off", "OFF");
    setPressed(button, isEnabled);
  };
  syncToggle(viewer.lightsSubmenuButtons.renderingAo, rendering.postprocessing.ao);
  syncToggle(viewer.lightsSubmenuButtons.lightRakingToggle, viewer.rakingLight?.enabled === true);
  syncToggle(viewer.lightsSubmenuButtons.lightSunToggle, viewer.sunStudy?.enabled === true);
  syncToggle(viewer.lightsSubmenuButtons.lightSunPlay, viewer.sunStudy?.playing === true);
  viewer.lightsSubmenuButtons.lightSunPlay?.classList.toggle("is-disabled", !viewer.sunStudy?.enabled);
  syncToggle(viewer.lightsSubmenuButtons.lightRakingSweep, viewer.rakingLight?.sweep === true);
  viewer.lightsSubmenuButtons.lightRakingDirection?.classList.toggle("is-disabled", !viewer.rakingLight?.enabled);
  viewer.lightsSubmenuButtons.lightRakingHeight?.classList.toggle("is-disabled", !viewer.rakingLight?.enabled);
  viewer.lightsSubmenuButtons.lightRakingSweep?.classList.toggle("is-disabled", !viewer.rakingLight?.enabled);

  const postprocessingToggle = viewer.lightsSubmenuButtons.renderingPostprocessing;
  if (postprocessingToggle) {
    const toggleLabel = postprocessingToggle.querySelector(".viewer-editor-tool_submenu-toggle-state");
    const isEnabled = rendering.postprocessing.enabled;
    if (toggleLabel) toggleLabel.textContent = isEnabled ? t("gui.on", "ON") : t("gui.off", "OFF");
    setPressed(postprocessingToggle, isEnabled);
  }

  // A manifest import may change the exposure after the slider was built.
  const exposureButton = viewer.lightsSubmenuButtons.renderingExposure;
  const exposureSlider = exposureButton?.querySelector('input[type="range"]');
  if (exposureSlider && Number(exposureSlider.value) !== rendering.exposure) {
    exposureSlider.value = String(rendering.exposure);
    const valueLabel = exposureButton.querySelector(".viewer-editor-tool_submenu-value");
    if (valueLabel) valueLabel.textContent = rendering.exposure.toFixed(2);
  }

  const environmentMapPreset = viewer.environmentMapPreset || "neutral";
  const environmentMapPresetStates = {
    environmentMapStyleNeutral: "neutral",
    environmentMapStyleSunny: "sunny",
    environmentMapStyleStudio: "studio",
    environmentMapStyleGoldenHour: "goldenHour",
  };

  Object.entries(environmentMapPresetStates).forEach(([key, value]) => {
    const isActive = environmentMapPreset === value;
    viewer.lightsSubmenuButtons[key]?.classList.toggle("is-active", isActive);
    viewer.lightsSubmenuButtons[key]?.setAttribute("aria-pressed", isActive ? "true" : "false");
  });
}

export function updateBackgroundSubmenuState(viewer) {
  if (!viewer.backgroundSubmenuButtons) return;

  const backgroundType = viewer.backgroundType?.["Background Type"] === "linear"
    ? "linear"
    : "gradient";
  const isLinear = backgroundType === "linear";

  viewer.backgroundSubmenuButtons.backgroundTypeLinear?.classList.toggle(
    "is-active",
    isLinear
  );
  viewer.backgroundSubmenuButtons.backgroundTypeLinear?.setAttribute(
    "aria-pressed",
    isLinear ? "true" : "false"
  );

  viewer.backgroundSubmenuButtons.backgroundTypeGradient?.classList.toggle(
    "is-active",
    !isLinear
  );
  viewer.backgroundSubmenuButtons.backgroundTypeGradient?.setAttribute(
    "aria-pressed",
    !isLinear ? "true" : "false"
  );

  const backgroundColorInput = viewer.backgroundSubmenuButtons.backgroundColor?._colorInput;
  const backgroundColorOuterInput = viewer.backgroundSubmenuButtons.backgroundColorOuter?._colorInput;

  if (backgroundColorInput) {
    backgroundColorInput.value = String(viewer.colors?.BackgroundColor || "#ffffff");
  }
  if (backgroundColorOuterInput) {
    backgroundColorOuterInput.value = String(viewer.colors?.BackgroundColorOuter || "#999999");
    backgroundColorOuterInput.disabled = isLinear;
  }

  viewer.backgroundSubmenuButtons.backgroundColorOuter?.classList.toggle(
    "is-disabled",
    isLinear
  );
}

export function updateEditorToolbarLabels(viewer) {
  if (!viewer.editorToolbarButtons) return;

  const labels = {
    moveToolbar: t("gui.moveToolbar", "Move toolbar"),
    orbit: t("gui.orbit", "Navigation mode"),
    move: t("gui.move", "Move"),
    rotate: t("gui.rotate", "Rotate"),
    scale: t("gui.scale", "Scale"),
    upAxis: t("gui.upAxis", "Up axis of the model"),
    lights: t("gui.lights", "Lights"),
    sounds: t("sounds.toggle", "Sounds in the scene"),
    liveData: t("liveData.toggle", "Live data on the model"),
    liveLink: t("liveLink.toggle", "Live link: manifest, model file, shared session"),
    cameras: t("gui.sceneCameras", "Scene cameras"),
    environmentMap: t("gui.environmentMap", "Environment map"),
    weather: t("weather.title", "Weather"),
    seasons: t("seasons.title", "Seasons"),
    sceneSuggest: t("scene.title", "Suggested scene"),
    surroundings: t("surroundings.title", "Generated surroundings"),
    rendering: t("gui.rendering", "Rendering"),
    picking: viewer.pickingMode
      ? t("controls.disablePickingMode", "Disable picking mode")
      : t("controls.enablePickingMode", "Enable picking mode"),
    annotate: t("gui.addAnnotations", "Add annotations"),
    certainty: viewer.certaintyView
      ? t("certainty.hideView", "Hide Level of Certainty")
      : t("certainty.showView", "Show Level of Certainty"),
    ruler: viewer.RULER_MODE
      ? t("controls.disableDistanceMeasurement", "Disable distance measurement")
      : t("controls.enableDistanceMeasurement", "Enable distance measurement"),
    resetCamera: t("gui.resetCameraPosition", "Reset camera position"),
    resetSettings: t("gui.resetSettings", "Reset settings"),
    preview: t("gui.renderPreview", "Change main thumbnail"),
    generateThumbnails: t("gui.generateThumbnails", "Generate thumbnails"),
    save: t("gui.saveSettings", "Save settings"),
    advancedEditor: viewer.isEditorAdvancedPanelVisible()
      ? t("gui.hideAdvancedEditor", "Hide advanced editor")
      : t("gui.showAdvancedEditor", "Show advanced editor"),
    fullScreen: viewer.FULLSCREEN
      ? t("fullscreen.exit", "Exit fullscreen")
      : t("fullscreen.enter", "Enter fullscreen"),
    clippingPlanes: viewer.clippingMode
      ? t("gui.disableClippingPlanesMode", "Disable clipping planes mode")
      : t("gui.enableClippingPlanesMode", "Enable clipping planes mode"),
    projection: core.camera && core.camera.isPerspectiveCamera
      ? t("gui.orthographicProjection", "Switch to orthographic projection")
      : t("gui.perspectiveProjection", "Switch to perspective projection"),
    wireframe: viewer.wireframeMode
      ? t("gui.disableWireframeMode", "Disable wireframe mode")
      : t("gui.enableWireframeMode", "Enable wireframe mode"),
    hierarchy: t("gui.hierarchy", "Hierarchy"),
    materials: t("gui.materials", "Materials"),
    shading: t("gui.shading", "Shading"),
    background: t("gui.backgroundColor", "Background Color"),
    ground: t("gui.groundTitle", "Ground"),
    statistics: t("gui.statistics", "Statistics"),
    credits: viewer.creditsWrapper && !viewer.creditsWrapper.hidden
      ? t("gui.hideCredits", "Hide credits")
      : t("gui.showCredits", "Show credits"),
    validationReport: t("gui.validationReport", "Validation report"),
    modelDetails: t("metadata.modelDetails", "Model details"),
    publishCheck: t("prepare.title", "Prepare for publishing"),
    eventLog: t("eventLog.title", "Event log"),
    ifcQuery: t("ai.ifc.toggle", "Ask the building model (AI)"),
    expand: viewer.isToolbarExpanded
      ? t("gui.collapse", "Collapse toolbar")
      : t("gui.expand", "Expand toolbar"),
    download: t("gui.download", "Download model"),
    pointCloud: t("pointCloud.toggle", "Point cloud settings"),
    volume: t("volume.toggle", "Volume settings"),
    audio: t("audio.toggle", "Audio player"),
    image: t("image.toggle", "Image tools"),
    immersive: t("xr.toggle", "View in VR or AR"),
    help: t("shortcuts.helpButtonAria", "Show usage hints"),
    reportBug: t("bugReport.button", "Report a bug"),
    intro: t("introOverlay.button", "Intro"),
    ...Object.fromEntries((viewer.appToolbarTools || []).map((tool) => [tool.key, tool.label?.()])),
  };

  Object.entries(viewer.editorToolbarButtons).forEach(([key, button]) => {
    const label = labels[key] || key;
    button.setAttribute("title", label);
    button.setAttribute("aria-label", label);
    const sr = button.querySelector(".viewer-editor-tool_sr");
    if (sr) sr.textContent = label;
    const actionMenuLabel = button.querySelector(".viewer-action-menu_editor-tool-label");
    if (actionMenuLabel) actionMenuLabel.textContent = label;
  });

  if (viewer.clippingPlaneSubmenuButtons) {
    const clippingPlaneSubmenuLabels = {
      displayHelperX: t("gui.displayHelperX", "Show X helper"),
      displayHelperY: t("gui.displayHelperY", "Show Y helper"),
      displayHelperZ: t("gui.displayHelperZ", "Show Z helper"),
      visible: t("gui.visible", "Visible"),
    };
    Object.entries(viewer.clippingPlaneSubmenuButtons).forEach(([key, button]) => {
      const label = clippingPlaneSubmenuLabels[key] || key;
      button.setAttribute("title", label);
      button.setAttribute("aria-label", label);
    });
  }

  if (viewer.measurementSubmenuButtons) {
    const measurementSubmenuLabels = {
      distance: t("measurement.distance", "Distance"),
      angle: t("measurement.angle", "Angle"),
      area: t("measurement.area", "Area"),
      dimensions: t("measurement.dimensions", "Model dimensions"),
      clear: t("measurement.clearAll", "Clear measurements"),
      units: t("measurement.modelUnit", "Model unit"),
    };
    Object.entries(viewer.measurementSubmenuButtons).forEach(([key, button]) => {
      const label = measurementSubmenuLabels[key] || key;
      button.setAttribute("title", label);
      button.setAttribute("aria-label", label);
    });
    Object.entries(viewer.measurementUnitButtons || {}).forEach(([key, button]) => {
      const label = t(`measurement.unitNames.${key}`, key);
      button.setAttribute("title", label);
      button.setAttribute("aria-label", label);
    });
  }

  if (viewer.annotateSubmenuButtons) {
    const annotateSubmenuLabels = {
      annotateAdd: t("gui.addAnnotations", "Add Annotation"),
      annotateTour: viewer.isTourActive?.()
        ? t("tour.stop", "Stop guided tour")
        : t("tour.start", "Start guided tour"),
      annotatePhotos: t("gui.annotatePhotos", "Historical photos"),
      annotateImport: t("gui.importAnnotationsXml", "Import Annotations"),
      annotateExport: t("gui.exportAnnotationsXml", "Export Annotations"),
      IIIFimport: t("gui.IIIFimport", "Import 3IF"),
      IIIFexport: t("gui.IIIFexport", "Export to IIIF"),
      oneExport: t("gui.oneExport", "Save as .one4d"),
      oneUpload: t("gui.oneUpload", "Save .one4d to the repository"),
      partAdd: t("gui.partAdd", "Add a part from a file…"),
      variantAdd: t("gui.variantAdd", "Add variant from a file…"),
      manifestPreview: t("gui.manifestPreview", "Preview manifest"),
    };
    Object.entries(viewer.annotateSubmenuButtons).forEach(([key, button]) => {
      const label = annotateSubmenuLabels[key] || key;
      button.setAttribute("title", label);
      button.setAttribute("aria-label", label);
    });
  }

  if (viewer.statisticsSubmenuButtons) {
    const statisticsSubmenuLabels = {
      toggleStats: t("gui.statistics", "Statistics"),
      performance: t("gui.performance", "Performance"),
      performanceDefault: t("gui.default", "Default"),
      performanceHigh: t("gui.highPerformance", "High-performance"),
      performanceLow: t("gui.lowPower", "Low-power"),
    };
    Object.entries(viewer.statisticsSubmenuButtons).forEach(([key, button]) => {
      const label = statisticsSubmenuLabels[key] || key;
      button.setAttribute("title", label);
      button.setAttribute("aria-label", label);
    });
  }

  if (viewer.lightsSubmenuButtons) {
    const lightsSubmenuLabels = {
      environmentMapToggle: t("gui.environmentMapToggle", "Environment map"),
      environmentMapIntensity: t("gui.intensity", "Intensity"),
      environmentMapBackground: t("gui.environmentMapBackground", "Show as background"),
      environmentMapBlur: t("gui.environmentMapBlur", "Background blur"),
      environmentMapStyleNeutral: t("gui.environmentMapNeutral", "Neutral"),
      environmentMapStyleSunny: t("gui.environmentMapSunny", "Sunny"),
      environmentMapStyleStudio: t("gui.environmentMapStudio", "Studio"),
      environmentMapStyleGoldenHour: t("gui.environmentMapGoldenHour", "Golden Hour"),
      lightSun: t("sun.title", "Sun and shadows"),
      lightSunToggle: t("sun.title", "Sun and shadows"),
      lightSunPlay: t("sun.play", "Play the day"),
      lightRaking: t("gui.rakingLight", "Raking light"),
      lightRakingToggle: t("gui.rakingLight", "Raking light"),
      lightRakingDirection: t("gui.rakingLightDirection", "Direction"),
      lightRakingHeight: t("gui.rakingLightHeight", "Height above the surface"),
      lightRakingSweep: t("gui.rakingLightSweep", "Sweep around"),
      ...getRenderingMenuLabels(),
    };
    Object.entries(viewer.lightsSubmenuButtons).forEach(([key, button]) => {
      const label = lightsSubmenuLabels[key] || key;
      button.setAttribute("title", label);
      button.setAttribute("aria-label", label);
      const caption = button.querySelector(":scope > .viewer-editor-tool_preview-label");
      if (caption) caption.textContent = label;
    });
  }

  if (viewer.backgroundSubmenuButtons) {
    const backgroundSubmenuLabels = {
      backgroundTypeLinear: t("gui.linear", "Linear"),
      backgroundTypeGradient: t("gui.gradient", "Gradient"),
      backgroundColor: t("gui.backgroundColor", "Background Color"),
      backgroundColorOuter: t("gui.backgroundColorOuter", "Background Color Outer"),
    };
    Object.entries(viewer.backgroundSubmenuButtons).forEach(([key, button]) => {
      const label = backgroundSubmenuLabels[key] || key;
      button.setAttribute("title", label);
      button.setAttribute("aria-label", label);
    });
  }

  if (viewer.hierarchyClearButton) {
    const label = t("gui.clearSelectedHierarchy", "Clear selected objects");
    viewer.hierarchyClearButton.setAttribute("title", label);
    viewer.hierarchyClearButton.setAttribute("aria-label", label);
    viewer.hierarchyClearButton.textContent = label;
  }

  if (viewer.saveSubmenuCheckboxes) {
    const saveSubmenuLabels = {
      Position: t("gui.position", "Position"),
      Rotation: t("gui.rotation", "Rotation"),
      Scale: t("gui.scale", "Scale"),
      Camera: t("gui.camera", "Camera"),
      DirectionalLight: t("gui.directionalLight", "Directional Light"),
      AmbientLight: t("gui.ambientLight", "Ambient Light"),
      /*CameraLight: t("gui.cameraLight", "Camera Light"),*/
      BackgroundColor: t("gui.backgroundColor", "Background Color"),
      Materials: t("gui.materials", "Materials"),
      ClippingPlanes: t("gui.saveClippingPlanes", "Section cuts"),
      Measurements: t("gui.saveMeasurements", "Measurements"),
    };
    Object.entries(viewer.saveSubmenuCheckboxes).forEach(([key, elements]) => {
      const label = saveSubmenuLabels[key] || key;
      elements.row.setAttribute("title", label);
      elements.row.setAttribute("aria-label", label);
      elements.text.textContent = label;
      elements.checkbox.checked = Boolean(viewer.saveProperties[key]);
    });
  }

  if (viewer.saveSubmenuActionButton) {
    viewer.saveSubmenuActionButton.textContent = t("gui.saveSettings", "Save settings");
  }

  core.editorToolbar?.setAttribute("aria-label", t("toolbar.editor", "Editor tools"));
  viewer.editorToolbarButtons.expand?.setAttribute("aria-expanded", viewer.isToolbarExpanded ? "true" : "false");
  updateMenuToolbarLabels(viewer);
  // The tooltips of the model's own tools, and of their shortcuts.
  syncFormatTools(viewer);
}

function updateTourSubmenuState(viewer) {
  const button = viewer.annotateSubmenuButtons?.annotateTour;
  if (!button) return;
  const active = viewer.isTourActive?.() === true;
  const label = active ? t("tour.stop", "Stop guided tour") : t("tour.start", "Start guided tour");
  button.classList.toggle("is-active", active);
  button.setAttribute("aria-pressed", active ? "true" : "false");
  button.setAttribute("title", label);
  button.setAttribute("aria-label", label);
  const photos = viewer.annotateSubmenuButtons?.annotatePhotos;
  if (photos) {
    const open = viewer.isPhotosPanelOpen?.() === true;
    photos.classList.toggle("is-active", open);
    photos.setAttribute("aria-pressed", open ? "true" : "false");
  }
}

// Groups of tools (data-group) share a faint background: every shown tool
// of a group draws its piece of it (.in-group), and the first and last one
// in a row round it off (.group-first/.group-last). Tools can be hidden
// (point cloud, app build, moved to the action menu), the tray folds away
// and on phones wraps into rows - hence worked out from what is on screen.
export function updateToolbarGroups() {
  const toolbar = core.editorToolbar;
  // The menus are lists: no group backgrounds.
  if (!toolbar || isMenuToolbar(toolbar)) return;
  const expanded = toolbar.classList.contains("expanded");
  const tools = [];
  for (const child of toolbar.children) {
    if (child.classList.contains("viewer-editor-toolbar_secondary-tray")) {
      if (expanded) tools.push(...child.children);
    } else {
      tools.push(child);
    }
  }
  toolbar
    .querySelectorAll(".in-group")
    .forEach((tool) => tool.classList.remove("in-group", "group-first", "group-last"));

  const shown = tools
    .map((tool) => ({ tool, rect: tool.getBoundingClientRect() }))
    .filter(({ tool, rect }) => !tool.hidden && rect.width > 0);
  const sameRun = (a, b) =>
    a && b && a.tool.dataset.group && a.tool.dataset.group === b.tool.dataset.group &&
    Math.abs(a.rect.top - b.rect.top) < a.rect.height / 2;
  shown.forEach((entry, index) => {
    if (!entry.tool.dataset.group) return;
    entry.tool.classList.add("in-group");
    entry.tool.classList.toggle("group-first", !sameRun(shown[index - 1], entry));
    entry.tool.classList.toggle("group-last", !sameRun(entry, shown[index + 1]));
  });
}

// A disabled tool's reason (`reason`, "" for none): after its name in the
// tooltip (title) and the accessible description, and as a line of its own
// (.viewer-editor-tool_reason, shown where the tools have names).
function setDisabledReason(button, reason) {
  const label = button.getAttribute("aria-label") || "";
  button.setAttribute("title", reason ? `${label} - ${reason}` : label);
  let line = button.querySelector(".viewer-editor-tool_reason");
  if (!reason) {
    line?.remove();
    button.removeAttribute("aria-description");
    return;
  }
  if (!line) {
    line = document.createElement("span");
    line.className = "viewer-editor-tool_reason";
    line.setAttribute("aria-hidden", "true");
    button.appendChild(line);
  }
  line.textContent = reason;
  button.setAttribute("aria-description", reason);
}

export function updateEditorToolbarState(viewer) {
  if (!viewer.editorToolbarButtons) return;

  const activeMap = {
    moveToolbar: viewer.transformText["Transform 3D Object"] === "translate" || viewer.transformText["Transform 3D Object"] === "rotate" || viewer.transformText["Transform 3D Object"] === "scale",
    orbit: viewer.transformText["Transform 3D Object"] === "",
    move: viewer.transformText["Transform 3D Object"] === "translate",
    rotate: viewer.transformText["Transform 3D Object"] === "rotate",
    scale: viewer.transformText["Transform 3D Object"] === "scale",
    picking: viewer.pickingMode === true,
    ruler: viewer.RULER_MODE === true,
    certainty: viewer.certaintyView === true,
    clippingPlanes: viewer.clippingMode === true,
    advancedEditor: viewer.isEditorAdvancedPanelVisible(),
    fullScreen: viewer.FULLSCREEN === true,
    credits: Boolean(viewer.creditsWrapper && !viewer.creditsWrapper.hidden),
    validationReport: viewer.isValidationReportOpen?.() === true,
    manifestPreview: viewer.isManifestPreviewOpen?.() === true,
    modelDetails: isMetadataWindowOpen(),
    publishCheck: viewer.isPublishCheckPanelOpen?.() === true,
    eventLog: viewer.isEventLogOpen?.() === true,
    ground: viewer.isGroundPanelOpen?.() === true,
    ifcQuery: viewer.isIfcQueryOpen?.() === true,
    wireframe: viewer.wireframeMode === true,
    environmentMap: (core.scene?.environmentIntensity ?? 0) > 0,
    weather: viewer.weather?.enabled === true || viewer.isWeatherPanelOpen?.() === true,
    seasons: (viewer.weather?.enabled === true && Boolean(viewer.weather?.season)) || viewer.isSeasonsPanelOpen?.() === true,
    sceneSuggest: viewer.isSceneSuggestPanelOpen?.() === true,
    surroundings: viewer.surroundings?.enabled === true || viewer.isSurroundingsPanelOpen?.() === true,
    materials: viewer.isMaterialsPanelOpen?.() === true,
    shading: viewer.isShadingPanelOpen?.() === true,
    lights: viewer.isLightsPanelOpen?.() === true,
    sounds: viewer.isSoundsPanelOpen?.() === true || viewer.isSceneSoundPlaying?.() === true,
    liveData: viewer.isLiveDataPanelOpen?.() === true,
    liveLink: viewer.isLiveLinkPanelOpen?.() === true || viewer.isLiveLinkActive?.() === true,
    cameras: viewer.isCamerasPanelOpen?.() === true,
    download: false,
    pointCloud: viewer.isPointCloudPanelVisible?.() === true,
    volume: viewer.isVolumePanelVisible?.() === true,
    audio: viewer.isAudioPanelVisible?.() === true,
    image: viewer.isImagePanelVisible?.() === true,
    immersive: viewer.isXRPanelOpen?.() === true || viewer.isXRPresenting?.() === true,
    help: viewer.statusNoticeActive === true && viewer.statusNoticeCurrent?.key === "keyboard-shortcuts-hint",
    ...Object.fromEntries((viewer.appToolbarTools || []).map((tool) => [tool.key, tool.isActive?.() === true])),
  };

  Object.entries(viewer.editorToolbarButtons).forEach(([key, button]) => {
    const isActive = activeMap[key] === true;
    button.classList.toggle("is-active", isActive);
    if (button.dataset.pressed === "true") {
      button.setAttribute("aria-pressed", isActive ? "true" : "false");
    } else {
      button.removeAttribute("aria-pressed");
    }
  });

  const pointCloudButton = viewer.editorToolbarButtons.pointCloud;
  if (pointCloudButton) pointCloudButton.hidden = !viewer.isPointCloudActive?.();
  const volumeButton = viewer.editorToolbarButtons.volume;
  if (volumeButton) volumeButton.hidden = !viewer.isVolumeActive?.();
  const audioButton = viewer.editorToolbarButtons.audio;
  if (audioButton) audioButton.hidden = !viewer.isAudioActive?.();
  const imageButton = viewer.editorToolbarButtons.image;
  if (imageButton) imageButton.hidden = !viewer.isImageActive?.();
  const immersiveButton = viewer.editorToolbarButtons.immersive;
  if (immersiveButton) immersiveButton.hidden = !viewer.isXRAvailable?.();
  // Point clouds and splats have no materials to edit.
  const materialsButton = viewer.editorToolbarButtons.materials;
  if (materialsButton) materialsButton.hidden = viewer.hasEditableMaterials?.() !== true;
  const weatherButton = viewer.editorToolbarButtons.weather;
  if (weatherButton) weatherButton.hidden = viewer.isWeatherAvailable?.() !== true;
  const seasonsButton = viewer.editorToolbarButtons.seasons;
  if (seasonsButton) seasonsButton.hidden = viewer.isWeatherAvailable?.() !== true;
  const ifcQueryButton = viewer.editorToolbarButtons.ifcQuery;
  if (ifcQueryButton) {
    const state = viewer.ifcQueryAIState?.() || "off";
    ifcQueryButton.hidden = state === "off";
    ifcQueryButton.classList.toggle("plan-locked", state === "locked");
  }
  const creditsButton = viewer.editorToolbarButtons.credits;
  if (creditsButton) creditsButton.hidden = !viewer.creditsWrapper;
  const introButton = viewer.editorToolbarButtons.intro;
  if (introButton) introButton.hidden = !canReplayIntro();
  const oneUploadButton = viewer.editorToolbarButtons.oneUpload;
  if (oneUploadButton) oneUploadButton.hidden = viewer.canUploadToRepository?.() !== true;
  const oneUploadSubmenuButton = viewer.annotateSubmenuButtons?.oneUpload;
  if (oneUploadSubmenuButton) oneUploadSubmenuButton.hidden = viewer.canUploadToRepository?.() !== true;
  // A variant or a part is added to a model shown, outside a presentation (editor/variant-add.js).
  [viewer.editorToolbarButtons.variantAdd, viewer.annotateSubmenuButtons?.variantAdd,
    viewer.editorToolbarButtons.partAdd, viewer.annotateSubmenuButtons?.partAdd].forEach((button) => {
    if (button) button.disabled = viewer.canAddVariant?.() !== true;
  });
  // The thumbnails only for who may change them, none until that is known
  // (editor/thumbnail-capture.js refreshThumbnailAccess).
  const thumbnailsAllowed = viewer.thumbnailAccess === true;
  // Why not, with the disabled buttons: in their tooltip, and under their
  // name where the tools are rows with names (menus, the action menu).
  const thumbnailsReason = !thumbnailsAllowed && viewer.thumbnailAccessReason
    ? t(`gui.${viewer.thumbnailAccessReason}`, viewer.thumbnailAccessReason)
    : "";
  ["preview", "generateThumbnails"].forEach((key) => {
    const button = viewer.editorToolbarButtons[key];
    if (!button) return;
    button.disabled = !thumbnailsAllowed;
    setDisabledReason(button, thumbnailsReason);
  });
  core.i18nGui?.renderPreviewController?.enable(thumbnailsAllowed);
  core.i18nGui?.generateThumbnailsController?.enable(thumbnailsAllowed);

  updateHierarchySubmenuState(viewer);
  updateClippingPlanesSubmenuState(viewer);
  updateMeasurementSubmenuState(viewer);
  updateTourSubmenuState(viewer);
  updateLightsSubmenuState(viewer);
  updateBackgroundSubmenuState(viewer);
  updateStatisticsSubmenuState(viewer);
  updateShadingSubmenuState(viewer);
  updateUpAxisSubmenuState(viewer);
  updateMenuToolbarState(viewer);
  // The tools for the kind of model shown on top, those it has no use for
  // left out (ui/format-tools.js) - after the rules above said which are
  // there for it.
  syncFormatTools(viewer);
  updateToolbarGroups();
  // The count of things to fix before publishing (editor/publish-check.js).
  viewer.schedulePublishBadge?.();
}
