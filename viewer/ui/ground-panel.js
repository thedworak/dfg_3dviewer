import { core } from "../core.js";
import { t } from "../i18n-utils.js";
import { makePanelWindow } from "./panel-window.js";
import { attachToolPanelChrome, refreshToolPanelChrome } from "./tool-panel-chrome.js";
import { DEFAULT_ROOM_OPTIONS, ROOM_PRESETS, ROOM_SURFACES, ROOM_TIMES, isRoomPreset, roomHasTime, roomShadowsSupported } from "../rooms.js";
import { SURFACE_PRESETS } from "../ground.js";

// What the model stands on (ground.js), picked in a window of tiles: Look ->
// Ground; the surfaces first, then the rooms round the model (rooms.js). The window stays open after a pick, to compare the grounds; it
// moves by its header and minimizes to a round icon (ui/tool-panel-chrome.js).

const GROUND_LABELS = {
  contact: "Contact shadow",
  mirror: "Mirror",
  grid: "Grid",
  turntable: "Turntable",
  spotlight: "Spotlight",
  dots: "Dot grid",
  studio: "Studio",
  livingroom: "Living room",
  evening: "Evening",
  gallery: "Gallery",
  vitrine: "Display case",
  shelf: "Shelf",
  desk: "Desk",
  terrace: "Terrace",
};

// The rooms' own wall colours, offered next to the picker.
const WALL_SWATCHES = ["#f2f1ee", "#ebe4d8", "#cfd6c6", "#b7c3c8", "#34404d", "#5b5246", "#7a2f2a", "#1f1f22"];

// What the object stands on: a swatch each (its look), the room's own first.
const SURFACE_SWATCHES = {
  oak: "linear-gradient(90deg, #c49a68, #b0855a 40%, #c9a172)",
  walnut: "linear-gradient(90deg, #5b3a26, #4a2f1f 40%, #664330)",
  marble: "linear-gradient(135deg, #eeece8 45%, #9a9792 50%, #eeece8 55%)",
  linen: "repeating-linear-gradient(90deg, #d9d1c0 0 2px, #cdc4b2 2px 3px)",
  concrete: "radial-gradient(circle at 30% 30%, #aaa7a2, #8f8c87)",
  black: "#1c1c1e",
};
const SURFACE_LABELS = { own: "Room's own", oak: "Oak", walnut: "Walnut", marble: "Marble", linen: "Linen", concrete: "Concrete", black: "Black lacquer" };
const TIME_LABELS = { morning: "Morning", noon: "Noon", dusk: "Dusk" };

const SECTIONS = [
  { key: "surfaces", presets: SURFACE_PRESETS, label: "Surface" },
  { key: "rooms", presets: ROOM_PRESETS, label: "Room" },
];

// Drawn at 48 px: the floor in perspective, the model as a block.
const VASE = '<path d="M21 40c-3-3-3-8 0-11v-4h6v4c3 3 3 8 0 11z" fill="currentColor" fill-opacity="0.3" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>';
const VASE_ON_TABLE = '<path d="M25 31c-2-2-2-5.5 0-7.5v-2.5h4v2.5c2 2 2 5.5 0 7.5z" fill="currentColor" fill-opacity="0.35" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round"/>';
const BLOCK = '<path d="M19 13h10v15H19z" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>';
export const GROUND_ICONS = {
  contact: `<svg viewBox="0 0 48 48" aria-hidden="true"><ellipse cx="24" cy="30" rx="13" ry="3.6" fill="currentColor" fill-opacity="0.45"/><ellipse cx="24" cy="29" rx="7" ry="1.6" fill="currentColor" fill-opacity="0.55"/>${BLOCK}</svg>`,
  mirror: `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M4 28h40" stroke="currentColor" stroke-width="1.2" stroke-opacity="0.6"/><path d="M19 28h10v11H19z" fill="currentColor" fill-opacity="0.12"/><path d="M19 39h10" stroke="currentColor" stroke-width="1" stroke-opacity="0.25"/>${BLOCK}</svg>`,
  grid: `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M2 42 12 26h24l10 16zM8.7 32h30.6M5.3 37.5h37.4M18 26l-4 16M24 26v16M30 26l4 16" fill="none" stroke="currentColor" stroke-width="1" stroke-opacity="0.55" stroke-linejoin="round"/><path d="M24 26v16" stroke="#3f74d6" stroke-width="1.4"/><path d="M5.3 37.5h37.4" stroke="#d24a4a" stroke-width="1.4"/>${BLOCK}</svg>`,
  turntable: `<svg viewBox="0 0 48 48" aria-hidden="true"><ellipse cx="24" cy="30" rx="17" ry="5.5" fill="currentColor" fill-opacity="0.12" stroke="currentColor" stroke-width="1.4"/><path d="M7 30v2.5c0 3 7.6 5.5 17 5.5s17-2.5 17-5.5V30" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M24 24.5v1.6M38 30h-1.6M10 30h1.6" stroke="currentColor" stroke-width="1.2"/><path d="M12 43h6M24 43h6" stroke="currentColor" stroke-width="2"/><path d="M18 43h6" stroke="currentColor" stroke-opacity="0.35" stroke-width="2"/>${BLOCK}</svg>`,
  spotlight: `<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="2" y="2" width="44" height="44" rx="6" fill="currentColor" fill-opacity="0.16"/><path d="M20 3h8l-1.5 4h-5z" fill="currentColor"/><path d="M21.5 7 9 30M26.5 7 39 30" fill="none" stroke="#e9c37f" stroke-width="1" stroke-dasharray="2 2"/><ellipse cx="24" cy="30" rx="15" ry="4.5" fill="#e9c37f" fill-opacity="0.5"/>${BLOCK}</svg>`,
  dots: `<svg viewBox="0 0 48 48" aria-hidden="true"><g fill="currentColor" fill-opacity="0.6">${[24, 30, 36, 42].map((y, row) => [-3, -2, -1, 0, 1, 2, 3].map((column) => `<circle cx="${24 + column * (5.5 + row * 1.5)}" cy="${y}" r="${0.8 + row * 0.25}"/>`).join("")).join("")}</g>${BLOCK}</svg>`,
  // The rooms: a corner of the room, the object (a small vase) in it.
  studio: `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 40h30c0-8 0-16 0-28" fill="none" stroke="currentColor" stroke-width="1.2" stroke-opacity="0.55"/><path d="M8 40h22c6 0 8-4 8-10V12H8z" fill="currentColor" fill-opacity="0.1"/><rect x="2" y="8" width="7" height="10" rx="1" fill="#f3efe3" stroke="currentColor" stroke-width="1.2" transform="rotate(-18 5.5 13)"/><path d="M6 18v24" stroke="currentColor" stroke-width="1"/>${VASE}</svg>`,
  livingroom: `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M2 36h44" stroke="currentColor" stroke-width="1.2" stroke-opacity="0.6"/><rect x="27" y="6" width="15" height="17" fill="#bcd5ec" stroke="currentColor" stroke-width="1.3"/><path d="M34.5 6v17M27 17h15" stroke="currentColor" stroke-width="1"/><path d="M3 27h13v9H3z" fill="#6f9592" fill-opacity="0.75" stroke="currentColor" stroke-width="1.1"/><path d="M3 23h13v4" fill="none" stroke="currentColor" stroke-width="1.1"/><path d="M18 31h18M20 31v5M34 31v5" stroke="currentColor" stroke-width="1.6"/>${VASE_ON_TABLE}</svg>`,
  evening: `<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="2" y="2" width="44" height="44" rx="6" fill="currentColor" fill-opacity="0.18"/><rect x="29" y="6" width="13" height="15" fill="#26355e" stroke="currentColor" stroke-width="1.2"/><circle cx="38" cy="10" r="1.6" fill="#f6efd5"/><path d="M6 13h7l2 6H4z" fill="#ffb25e"/><path d="M9.5 19v21" stroke="currentColor" stroke-width="1.2"/><ellipse cx="10" cy="22" rx="8" ry="5" fill="#ffb25e" fill-opacity="0.3"/><path d="M18 31h18M20 31v9M34 31v9" stroke="currentColor" stroke-width="1.6"/>${VASE_ON_TABLE}</svg>`,
  vitrine: `<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="2" y="2" width="44" height="44" rx="6" fill="currentColor" fill-opacity="0.16"/><path d="M14 30h20v14H14z" fill="currentColor" fill-opacity="0.35" stroke="currentColor" stroke-width="1.2"/><path d="M15 10h18v20H15z" fill="#bcd5ec" fill-opacity="0.25" stroke="currentColor" stroke-width="1.2"/><path d="M14 8h20v2H14z" fill="currentColor"/><path d="M18 11h12" stroke="#fff3dc" stroke-width="1.2"/><path d="M28 13l2-1M28 17l3-2" stroke="#fff" stroke-opacity="0.7" stroke-width="0.8"/>${VASE}</svg>`,
  shelf: `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M3 4h42v40H3zM17 4v40M31 4v40M3 16h42M3 31h42" fill="none" stroke="currentColor" stroke-width="1.3"/><g fill="currentColor" fill-opacity="0.45"><path d="M5 7h2v9H5zM8 8h2v8H8zM11 6h2v10h-2zM33 21h2v10h-2zM36 22h2v9h-2zM39 20h2v11h-2zM5 34h2v10H5zM8 35h3v9H8zM33 35h2v9h-2z"/></g><path d="M20 30.5c-1.4-1.4-1.4-4 0-5.4v-2.6h4v2.6c1.4 1.4 1.4 4 0 5.4z" fill="currentColor" fill-opacity="0.35" stroke="currentColor" stroke-width="1.1"/><path d="M19 17.5h10" stroke="#ffd9a8" stroke-width="1.4"/></svg>`,
  desk: `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M3 31h42M6 31v13M42 31v13" stroke="currentColor" stroke-width="1.6"/><path d="M8 30h8M12 30l-4-12 9-5" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M15 10l6 2-2 5-6-2z" fill="currentColor"/><path d="M19 17l5 6" stroke="#ffc98a" stroke-width="1" stroke-dasharray="2 2"/><rect x="30" y="5" width="13" height="10" fill="#b88a5a" fill-opacity="0.6" stroke="currentColor" stroke-width="1"/><path d="M34 29h8v1.5h-8z" fill="currentColor" fill-opacity="0.5"/><path d="M24 30.5c-1.6-1.6-1.6-4.6 0-6.2V21.5h4v2.8c1.6 1.6 1.6 4.6 0 6.2z" fill="currentColor" fill-opacity="0.35" stroke="currentColor" stroke-width="1.1"/></svg>`,
  terrace: `<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="2" y="2" width="44" height="30" rx="4" fill="#9cc3e8" fill-opacity="0.45"/><circle cx="38" cy="10" r="4" fill="#f6d06b"/><path d="M2 32h44" stroke="currentColor" stroke-width="1.2"/><path d="M2 40h44M2 36h44" stroke="currentColor" stroke-opacity="0.35"/><circle cx="8" cy="22" r="5" fill="#5f8c45"/><path d="M8 27v5" stroke="currentColor"/><path d="M15 31h18M24 31v10M19 41h10" stroke="currentColor" stroke-width="1.5"/><path d="M23 30.5c-1.5-1.5-1.5-4.3 0-5.8V22h4v2.7c1.5 1.5 1.5 4.3 0 5.8z" fill="currentColor" fill-opacity="0.35" stroke="currentColor" stroke-width="1.1"/></svg>`,
  gallery: `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M2 40h44" stroke="currentColor" stroke-width="1.2" stroke-opacity="0.6"/><rect x="4" y="9" width="11" height="13" fill="#a8c5da" stroke="currentColor" stroke-width="1.4"/><rect x="34" y="11" width="10" height="8" fill="#d9a07e" stroke="currentColor" stroke-width="1.4"/><path d="M14 3h20" stroke="currentColor" stroke-width="1.4"/><path d="M24 3v3" stroke="currentColor" stroke-width="1.4"/><path d="M22 6h4l-1 2h-2z" fill="currentColor"/><path d="M23 8 17 29M25 8l6 21" stroke="#e9c37f" stroke-width="1" stroke-dasharray="2 2"/><path d="M18 29h12v11H18z" fill="currentColor" fill-opacity="0.12" stroke="currentColor" stroke-width="1.3"/><path d="M22 29c-1.5-1.5-1.5-4 0-5.5v-2h4v2c1.5 1.5 1.5 4 0 5.5z" fill="currentColor" fill-opacity="0.35" stroke="currentColor" stroke-width="1.1"/></svg>`,
};

// The minimized window's icon, as the toolbar's (editor-toolbar.js).
const GROUND_PIP_ICON = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><rect x="8" y="5" width="8" height="11" rx="1" fill="none" stroke="currentColor" stroke-width="1.8"/><ellipse cx="12" cy="18.5" rx="7" ry="1.8" fill="currentColor" fill-opacity="0.45"/></svg>';

export function groundLabel(preset) {
  return t(`gui.ground.${preset}`, GROUND_LABELS[preset]);
}

export function attachGroundPanel(Viewer) {
  Object.assign(Viewer, {
    isGroundPanelOpen() {
      return Boolean(this.groundPanel && !this.groundPanel.hidden);
    },

    closeGroundPanel() {
      if (this.groundPanel) this.groundPanel.hidden = true;
      this.updateEditorToolbarState?.();
    },

    toggleGroundPanel() {
      if (this.isGroundPanelOpen()) {
        this.closeGroundPanel();
        return;
      }
      this.createGroundPanel();
      if (!this.groundPanel) return;
      this.refreshGroundPanel();
      this.groundPanel.hidden = false;
      this.openToolbarMenu?.(null);
      this.updateEditorToolbarState?.();
    },

    createGroundPanel() {
      if (!core.container || this.groundPanel) return;
      const panel = document.createElement("div");
      panel.id = "groundPanel";
      panel.hidden = true;
      panel.setAttribute("role", "dialog");
      panel.setAttribute("aria-labelledby", "groundPanelTitle");
      panel.innerHTML = `
        <div class="upload-panel-header">
          <span id="groundPanelTitle"></span>
          <button type="button" data-action="close">X</button>
        </div>
        <div class="ground-panel-sections" role="radiogroup"></div>
      `;
      const sections = panel.querySelector(".ground-panel-sections");
      SECTIONS.forEach((section) => {
        const heading = document.createElement("div");
        heading.className = "ground-panel-section";
        heading.dataset.section = section.key;
        heading.id = `groundPanelSection-${section.key}`;
        const grid = document.createElement("div");
        grid.className = "ground-panel-grid";
        grid.setAttribute("role", "group");
        grid.setAttribute("aria-labelledby", heading.id);
        section.presets.forEach((preset) => {
          const tile = document.createElement("button");
          tile.type = "button";
          tile.className = "ground-panel-tile";
          tile.dataset.ground = preset;
          tile.setAttribute("role", "radio");
          tile.innerHTML = `<span class="ground-panel-icon">${GROUND_ICONS[preset]}</span><span class="ground-panel-label"></span>`;
          this.bindEventListener(tile, "click", () => this.setGroundPreset(preset));
          grid.appendChild(tile);
        });
        sections.append(heading, grid);
      });
      // The room's settings (rooms.js), shown while a room is.
      const settings = document.createElement("div");
      settings.className = "ground-panel-room";
      settings.hidden = true;
      settings.innerHTML = `
        <div class="ground-panel-section" data-text="roomSettings"></div>
        <label class="ground-panel-row">
          <span data-text="brightness"></span>
          <input type="range" min="0.25" max="2" step="0.05" data-room="brightness">
          <output data-room="brightnessValue"></output>
        </label>
        <div class="ground-panel-row">
          <span data-text="wallColor"></span>
          <div class="ground-panel-swatches">
            ${WALL_SWATCHES.map((color) => `<button type="button" class="ground-panel-swatch" data-wall="${color}" style="background:${color}"></button>`).join("")}
            <input type="color" data-room="wallColor">
          </div>
        </div>
        <div class="ground-panel-row" data-row="surface">
          <span data-text="surface"></span>
          <div class="ground-panel-swatches">
            <button type="button" class="ground-panel-swatch ground-panel-swatch--own" data-surface="">A</button>
            ${ROOM_SURFACES.map((kind) => `<button type="button" class="ground-panel-swatch" data-surface="${kind}" style="background:${SURFACE_SWATCHES[kind]}"></button>`).join("")}
          </div>
        </div>
        <div class="ground-panel-row" data-row="time">
          <span data-text="time"></span>
          <div class="ground-panel-segments" role="radiogroup">
            ${ROOM_TIMES.map((time) => `<button type="button" class="ground-panel-segment" role="radio" data-time="${time}"></button>`).join("")}
          </div>
        </div>
        <label class="ground-panel-row">
          <span data-text="shadows"></span>
          <input type="checkbox" data-room="shadows">
        </label>
        <button type="button" class="ground-panel-reset" data-room="reset"></button>
      `;
      sections.after(settings);
      const brightness = settings.querySelector('[data-room="brightness"]');
      this.bindEventListener(brightness, "input", () => this.setRoomOptions({ brightness: Number(brightness.value) }));
      const wall = settings.querySelector('[data-room="wallColor"]');
      this.bindEventListener(wall, "input", () => this.setRoomOptions({ wallColor: wall.value }));
      settings.querySelectorAll("[data-wall]").forEach((swatch) => {
        this.bindEventListener(swatch, "click", () => this.setRoomOptions({ wallColor: swatch.dataset.wall }));
      });
      settings.querySelectorAll("[data-surface]").forEach((swatch) => {
        this.bindEventListener(swatch, "click", () => this.setRoomOptions({ surface: swatch.dataset.surface || null }));
      });
      settings.querySelectorAll("[data-time]").forEach((button) => {
        this.bindEventListener(button, "click", () => this.setRoomOptions({ time: button.dataset.time }));
      });
      const shadows = settings.querySelector('[data-room="shadows"]');
      this.bindEventListener(shadows, "change", () => this.setRoomOptions({ shadows: shadows.checked }));
      this.bindEventListener(settings.querySelector('[data-room="reset"]'), "click", () => this.setRoomOptions({ ...DEFAULT_ROOM_OPTIONS }));
      core.container.appendChild(panel);
      this.groundPanel = panel;
      this.bindEventListener(panel.querySelector('[data-action="close"]'), "click", () => this.closeGroundPanel());
      const header = panel.querySelector(".upload-panel-header");
      makePanelWindow(this, panel, header, () => this.closeGroundPanel());
      // Dragged by the header already (makePanelWindow): no grip.
      attachToolPanelChrome(panel, header, {
        before: header.querySelector('[data-action="close"]'),
        movable: false,
        icon: GROUND_PIP_ICON,
        label: () => t("gui.groundTitle", "Ground"),
      });
      this.localizeGroundPanel();
    },

    localizeGroundPanel() {
      const panel = this.groundPanel;
      if (!panel) return;
      const title = t("gui.groundTitle", "Ground");
      panel.querySelector("#groundPanelTitle").textContent = title;
      panel.querySelector(".ground-panel-sections").setAttribute("aria-label", title);
      panel.querySelectorAll(".ground-panel-section[data-section]").forEach((heading) => {
        const section = SECTIONS.find((item) => item.key === heading.dataset.section);
        heading.textContent = t(`gui.groundSection.${section.key}`, section.label);
      });
      const labels = {
        roomSettings: t("gui.groundRoom.settings", "Room settings"),
        brightness: t("gui.groundRoom.brightness", "Brightness"),
        wallColor: t("gui.groundRoom.wallColor", "Wall colour"),
        surface: t("gui.groundRoom.surface", "Stands on"),
        time: t("gui.groundRoom.time", "Time of day"),
        shadows: t("gui.groundRoom.shadows", "Object's shadow"),
      };
      panel.querySelectorAll(".ground-panel-room [data-text]").forEach((element) => {
        element.textContent = labels[element.dataset.text];
      });
      panel.querySelector('[data-room="brightness"]').setAttribute("aria-label", labels.brightness);
      panel.querySelector('[data-room="wallColor"]').setAttribute("aria-label", labels.wallColor);
      panel.querySelectorAll("[data-wall]").forEach((swatch) => {
        swatch.title = `${labels.wallColor}: ${swatch.dataset.wall}`;
        swatch.setAttribute("aria-label", swatch.title);
      });
      panel.querySelectorAll("[data-surface]").forEach((swatch) => {
        const kind = swatch.dataset.surface || "own";
        swatch.title = `${labels.surface}: ${t(`gui.groundRoom.surfaces.${kind}`, SURFACE_LABELS[kind])}`;
        swatch.setAttribute("aria-label", swatch.title);
      });
      panel.querySelectorAll("[data-time]").forEach((button) => {
        button.textContent = t(`gui.groundRoom.times.${button.dataset.time}`, TIME_LABELS[button.dataset.time]);
      });
      panel.querySelector('[data-room="reset"]').textContent = t("gui.groundRoom.reset", "Room's own light and colours");
      const close = panel.querySelector('[data-action="close"]');
      close.title = t("validationReport.close", "Close");
      close.setAttribute("aria-label", close.title);
      panel.querySelectorAll(".ground-panel-tile").forEach((tile) => {
        const label = groundLabel(tile.dataset.ground);
        tile.querySelector(".ground-panel-label").textContent = label;
        tile.title = label;
      });
      refreshToolPanelChrome(panel);
    },

    // The tile of the ground shown now, marked.
    refreshGroundPanel() {
      const panel = this.groundPanel;
      if (!panel) return;
      const current = this.getGroundPreset?.();
      panel.querySelectorAll(".ground-panel-tile").forEach((tile) => {
        const active = tile.dataset.ground === current;
        tile.classList.toggle("is-active", active);
        tile.setAttribute("aria-checked", active ? "true" : "false");
      });
      const settings = panel.querySelector(".ground-panel-room");
      settings.hidden = !isRoomPreset(current);
      const options = this.getRoomOptions?.() || DEFAULT_ROOM_OPTIONS;
      settings.querySelector('[data-room="brightness"]').value = String(options.brightness);
      settings.querySelector('[data-room="brightnessValue"]').textContent = `${Math.round(options.brightness * 100)}%`;
      settings.querySelector('[data-room="wallColor"]').value = options.wallColor || "#ffffff";
      settings.querySelectorAll("[data-wall]").forEach((swatch) => {
        swatch.classList.toggle("is-active", swatch.dataset.wall === options.wallColor);
      });
      settings.querySelectorAll("[data-surface]").forEach((swatch) => {
        swatch.classList.toggle("is-active", (swatch.dataset.surface || null) === (options.surface || null));
      });
      // The studio's object stands on its sweep (the wall colour); the time
      // of day, where the room has one.
      settings.querySelector('[data-row="surface"]').hidden = current === "studio";
      settings.querySelector('[data-row="time"]').hidden = !roomHasTime(current);
      settings.querySelectorAll("[data-time]").forEach((button) => {
        const active = button.dataset.time === options.time;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-checked", active ? "true" : "false");
      });
      // Not drawn by the WebGPU renderer: the switch off and greyed.
      const shadows = settings.querySelector('[data-room="shadows"]');
      const supported = roomShadowsSupported();
      shadows.disabled = !supported;
      shadows.checked = supported && options.shadows !== false;
      shadows.title = supported ? "" : t("gui.groundRoom.shadowsWebgpu", "Not with the WebGPU renderer");
    },
  });
}
