import THREE from "../init.js";
import { core } from "../core.js";
import { t } from "../i18n-utils.js";
import { getViewerSideStack } from "../ui/side-stack.js";
import { attachToolPanelChrome, isToolPanelMinimized, PANEL_ICONS, isPhoneLayout, setToolPanelMinimized } from "../ui/tool-panel-chrome.js";
import { toastHelper } from "../viewer-utils.js";
import { filledRange, fillRange } from "../ui/range-fill.js";

// A 2D image (image2d.js): the window to enhance it, and - for a set - the
// filmstrip of its images and their grid.
//
// The window: the histogram (red, green, blue, luminance; linear or
// logarithmic), the black and white points dragged on it; brightness,
// contrast, gamma, saturation; one channel alone; auto levels, histogram
// equalisation, inversion; sharpening, relief (embossed in a light
// direction), edges, decorrelation stretch, false colour; a comparison with
// the original (in a loupe under the cursor, a little magnified, or left of
// a divider across the image); reset, and the enhanced image
// saved as PNG; below, what the file is (size, resolution, camera, place).
// The settings are the set's: the next image is shown the same way.
//
// The filmstrip, over the top of the scene: the images of the set as
// thumbnails, the one shown marked, ‹ › and ← → to step; the grid button
// shows all of them at once (a contact sheet; Escape closes it).
//
// While an image is shown the camera does not turn: a drag moves the image,
// the wheel zooms; the ground is hidden. Comparing in a loupe, it follows
// the cursor (a finger: where it touched); with a line, the line is dragged
// across the image with the cursor (or a finger) as well as by its slider.

// The menus' phone layout (bar or rail), as the sheets go by.
const isPhone = () => isPhoneLayout();
// How near the comparison's divider (CSS pixels) a press takes it; twice
// that for a finger.
const SPLIT_GRAB_PX = 10;
// The comparison's loupe: its radius (CSS pixels), at most a fifth of the
// view across.
const LOUPE_RADIUS_PX = 90;
const percent = (value) => `${Math.round(value * 100)}%`;

function formatBytes(bytes) {
  if (!Number.isFinite(bytes)) return "";
  if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} kB`;
}

function physicalSize(info) {
  if (!info.metersPerPixel) return "";
  const cm = (pixels) => pixels * info.metersPerPixel * 100;
  // (A hair over: 6.35 is 6.3499... in floating point.)
  const format = (value) => (value >= 100 ? `${(value / 100 + 1e-9).toFixed(2)} m` : `${(value + 1e-9).toFixed(1)} cm`);
  return `${format(cm(info.width))} × ${format(cm(info.height))}`;
}

export function attachImagePanel(Viewer) {
  Object.assign(Viewer, {
    imageState: null,

    // Called after a model is added to the scene (loaders.js).
    setupImageControls(root) {
      Viewer.disposeImageControls();
      if (!root?.userData?.isImage2D) return false;
      const state = { root, api: null, hidden: false, collapsed: false, ui: null, strip: null, grid: null, controls: null, unsubscribe: null };
      Viewer.imageState = state;
      // A flat picture: moved and zoomed, not turned.
      const controls = core.controls;
      if (controls) {
        state.controls = {
          enableRotate: controls.enableRotate,
          left: controls.mouseButtons?.LEFT,
          one: controls.touches?.ONE,
        };
        controls.enableRotate = false;
        if (controls.mouseButtons) controls.mouseButtons.LEFT = THREE.MOUSE.PAN;
        if (controls.touches) controls.touches.ONE = THREE.TOUCH.PAN;
      }
      state.onKey = (event) => Viewer.handleImageKey(event);
      window.addEventListener("keydown", state.onKey);
      Viewer.attachImageSplitDrag(state);
      import("../image2d.js").then((api) => {
        if (Viewer.imageState !== state) return;
        state.api = api;
        // Settings a manifest gave before the module was there, and the
        // image of the set it showed.
        api.applyImageSettings(root);
        if (Number.isInteger(state.pendingIndex)) {
          const index = state.pendingIndex;
          state.pendingIndex = null;
          if (index > 0 && index < Viewer.getImageSet().length) Viewer.showImageAt(index);
        }
        // A relit image's new statistics: its histogram again, not the window.
        state.unsubscribe = api.onImageChange(root, (change) => (change === "statistics" ? Viewer.drawImageHistogram() : Viewer.onImageShown()));
        Viewer.createImagePanel();
        Viewer.createImageStrip();
        Viewer.updateEditorToolbarState?.();
      });
      return true;
    },

    disposeImageControls() {
      const state = Viewer.imageState;
      if (!state) return;
      state.unsubscribe?.();
      window.removeEventListener("keydown", state.onKey);
      state.detachSplitDrag?.();
      const controls = core.controls;
      if (controls && state.controls) {
        controls.enableRotate = state.controls.enableRotate;
        if (controls.mouseButtons && state.controls.left !== undefined) controls.mouseButtons.LEFT = state.controls.left;
        if (controls.touches && state.controls.one !== undefined) controls.touches.ONE = state.controls.one;
      }
      if (core.basicGrid) core.basicGrid.visible = true;
      state.ui?.root.remove();
      state.strip?.remove();
      state.grid?.remove();
      Viewer.imageState = null;
      Viewer.updateEditorToolbarState?.();
    },

    // The comparison's divider, dragged on the image: a press near the line
    // (SPLIT_GRAB_PX) takes it, before the camera controls see the press;
    // elsewhere the drag still moves the image. The cursor shows where.
    attachImageSplitDrag(state) {
      const canvas = core.renderer?.domElement;
      if (!canvas) return;
      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      const point = new THREE.Vector3();
      let drag = null;
      const plane = () => state.api?.getImageState(state.root)?.plane || null;
      const comparing = () => Boolean(state.api && state.root.userData.image?.compare && state.root.userData.image.compareMode === "line" && core.camera);
      // The line's x on the canvas (CSS pixels), and the image's left and
      // right edges there.
      const lineGeometry = () => {
        const mesh = plane();
        if (!mesh) return null;
        const rect = canvas.getBoundingClientRect();
        const toScreen = (x, y) => {
          point.set(x, y, 0).applyMatrix4(mesh.matrixWorld).project(core.camera);
          return { x: rect.left + ((point.x + 1) / 2) * rect.width, y: rect.top + ((1 - point.y) / 2) * rect.height };
        };
        const split = state.root.userData.image.split;
        const top = toScreen(split - 0.5, 0.5);
        const bottom = toScreen(split - 0.5, -0.5);
        return { x: (top.x + bottom.x) / 2, top: Math.min(top.y, bottom.y), bottom: Math.max(top.y, bottom.y) };
      };
      // The image's point (u 0 left .. 1 right, v 0 bottom .. 1 top) under
      // the pointer, unclamped.
      const pointAt = (event) => {
        const mesh = plane();
        if (!mesh) return null;
        const rect = canvas.getBoundingClientRect();
        pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
        raycaster.setFromCamera(pointer, core.camera);
        const surface = new THREE.Plane().setFromNormalAndCoplanarPoint(
          new THREE.Vector3(0, 0, 1).transformDirection(mesh.matrixWorld),
          new THREE.Vector3().setFromMatrixPosition(mesh.matrixWorld),
        );
        if (!raycaster.ray.intersectPlane(surface, point)) return null;
        mesh.worldToLocal(point);
        return [point.x + 0.5, point.y + 0.5];
      };
      const uAt = (event) => pointAt(event)?.[0] ?? null;
      // The loupe, under the cursor (a finger: where it last touched), kept
      // on the same point of the screen as the image is moved or zoomed.
      // Before the pointer has been over the image: in the middle of the view.
      let last;
      const loupeOn = () => Boolean(state.api && state.root.userData.image?.compare && state.root.userData.image.compareMode !== "line" && core.camera);
      const placeLoupe = () => {
        if (!state.api) return;
        if (last === null || !loupeOn()) {
          state.api.setImageLoupe(state.root, null);
          return;
        }
        const rect = canvas.getBoundingClientRect();
        if (last === undefined) last = { clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2 };
        const at = pointAt(last);
        if (!at || rect.width === 0) {
          state.api.setImageLoupe(state.root, null);
          return;
        }
        const ratio = canvas.width / rect.width;
        state.api.setImageLoupe(state.root, {
          x: (last.clientX - rect.left) * ratio,
          y: (rect.bottom - last.clientY) * ratio,
          radius: Math.min(LOUPE_RADIUS_PX, rect.width / 5, rect.height / 4) * ratio,
          at,
        });
      };
      state.placeLoupe = placeLoupe;
      const follow = (event) => {
        last = { clientX: event.clientX, clientY: event.clientY };
        placeLoupe();
      };
      const onLeave = (event) => {
        if (event.pointerType !== "mouse") return;
        last = null;
        placeLoupe();
      };
      const nearLine = (event) => {
        if (!comparing()) return false;
        const line = lineGeometry();
        if (!line) return false;
        const grab = event.pointerType === "touch" ? SPLIT_GRAB_PX * 2 : SPLIT_GRAB_PX;
        return Math.abs(event.clientX - line.x) <= grab && event.clientY >= line.top - grab && event.clientY <= line.bottom + grab;
      };
      const setCursor = (on) => {
        if (on) canvas.style.cursor = "ew-resize";
        else if (canvas.style.cursor === "ew-resize") canvas.style.cursor = "";
      };
      const onDown = (event) => {
        if (event.pointerType !== "mouse") follow(event);
        if (drag || (event.pointerType === "mouse" && event.button !== 0) || !nearLine(event)) return;
        // Before OrbitControls (a listener on the same canvas, added
        // earlier but not capturing): the image does not move.
        event.stopImmediatePropagation();
        event.preventDefault();
        drag = { id: event.pointerId };
        canvas.setPointerCapture?.(event.pointerId);
        setCursor(true);
      };
      const onMove = (event) => {
        if (!drag) follow(event);
        if (drag && event.pointerId === drag.id) {
          event.stopImmediatePropagation();
          const u = uAt(event);
          if (u !== null) Viewer.updateImageSettings((s) => { s.split = Math.round(THREE.MathUtils.clamp(u, 0, 1) * 1000) / 1000; });
          return;
        }
        if (event.pointerType === "mouse" && event.buttons === 0) setCursor(nearLine(event));
      };
      const onUp = (event) => {
        if (!drag || event.pointerId !== drag.id) return;
        event.stopImmediatePropagation();
        canvas.releasePointerCapture?.(event.pointerId);
        drag = null;
        setCursor(false);
      };
      const options = { capture: true };
      canvas.addEventListener("pointerdown", onDown, options);
      canvas.addEventListener("pointermove", onMove, options);
      canvas.addEventListener("pointerup", onUp, options);
      canvas.addEventListener("pointercancel", onUp, options);
      canvas.addEventListener("pointerleave", onLeave);
      core.controls?.addEventListener?.("change", placeLoupe);
      state.detachSplitDrag = () => {
        canvas.removeEventListener("pointerleave", onLeave);
        core.controls?.removeEventListener?.("change", placeLoupe);
        canvas.removeEventListener("pointerdown", onDown, options);
        canvas.removeEventListener("pointermove", onMove, options);
        canvas.removeEventListener("pointerup", onUp, options);
        canvas.removeEventListener("pointercancel", onUp, options);
        setCursor(false);
      };
    },

    isImageActive() {
      return Boolean(Viewer.imageState?.api);
    },

    isImagePanelVisible() {
      const state = Viewer.imageState;
      return Boolean(state?.ui && !state.hidden && !(isPhone() && isToolPanelMinimized(state.ui.root)));
    },

    toggleImagePanel() {
      const state = Viewer.imageState;
      if (!state?.ui) return;
      if (isPhone()) {
        const open = !state.hidden && !isToolPanelMinimized(state.ui.root);
        state.hidden = false;
        state.collapsed = false;
        Viewer.syncImagePanel();
        setToolPanelMinimized(state.ui.root, open);
        Viewer.updateEditorToolbarState?.();
        return;
      }
      state.hidden = !state.hidden;
      if (!state.hidden) state.collapsed = false;
      Viewer.syncImagePanel();
      Viewer.updateEditorToolbarState?.();
    },

    // Each frame (main.js animate): no ground under a picture.
    updateImageView() {
      if (Viewer.imageState && core.basicGrid?.visible) core.basicGrid.visible = false;
    },

    getImageSet() {
      const state = Viewer.imageState;
      return state?.api ? state.api.getImageState(state.root)?.items || [] : [];
    },

    getImageIndex() {
      const state = Viewer.imageState;
      return state?.api ? state.api.getImageState(state.root)?.index ?? -1 : -1;
    },

    async showImageAt(index) {
      const state = Viewer.imageState;
      if (!state?.api) return false;
      const before = state.root.userData.imageInfo;
      try {
        const shown = await state.api.showImage(state.root, index);
        // Another size: framed again.
        const after = state.root.userData.imageInfo;
        if (shown && before && (before.width !== after.width || before.height !== after.height || before.metersPerPixel !== after.metersPerPixel)) {
          Viewer.frameImage();
        }
        return shown;
      } catch (error) {
        console.error("Could not show the image", error);
        toastHelper("imageLoadError", "error");
        return false;
      }
    },

    stepImage(direction) {
      const count = Viewer.getImageSet().length;
      if (count < 2) return false;
      Viewer.showImageAt(Viewer.getImageIndex() + direction);
      return true;
    },

    // The camera straight on to the image, all of it in view.
    frameImage() {
      const state = Viewer.imageState;
      const camera = core.camera;
      if (!state || !camera || !core.controls) return;
      // Takes over from a camera flight still running (the fly-in to the
      // first image).
      core.cameraTweenToken = (core.cameraTweenToken ?? 0) + 1;
      core.cameraTween?.stop?.();
      core.targetTween?.stop?.();
      const box = new THREE.Box3().setFromObject(state.root);
      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      const fov = THREE.MathUtils.degToRad(camera.fov || 45);
      const aspect = camera.aspect || 1;
      const distance = Math.max(size.y / (2 * Math.tan(fov / 2) * 0.85), size.x / (2 * Math.tan(fov / 2) * aspect * 0.85));
      core.controls.target.copy(center);
      camera.position.set(center.x, center.y, center.z + distance);
      camera.near = Math.max(distance / 1000, 1e-6);
      camera.far = distance * 100;
      camera.updateProjectionMatrix();
      // The zoom's range follows the image (the first one's set it).
      core.controls.maxDistance = distance * 4;
      core.controls.minDistance = 0;
      core.controls.update();
    },

    handleImageKey(event) {
      const state = Viewer.imageState;
      if (!state || Viewer.isTourActive?.() || event.defaultPrevented) return;
      if (event.target?.closest?.("input, select, textarea, [contenteditable='true']")) return;
      if (state.grid && !state.grid.hidden && event.key === "Escape") {
        Viewer.toggleImageGrid(false);
        event.preventDefault();
        return;
      }
      if (Viewer.getImageSet().length < 2) return;
      const steps = { ArrowLeft: -1, ArrowRight: 1, PageUp: -1, PageDown: 1 };
      if (event.key in steps) {
        Viewer.stepImage(steps[event.key]);
        event.preventDefault();
      } else if (event.key === "Home" || event.key === "End") {
        Viewer.showImageAt(event.key === "Home" ? 0 : Viewer.getImageSet().length - 1);
        event.preventDefault();
      }
    },

    updateImageSettings(change) {
      const state = Viewer.imageState;
      if (!state?.api) return;
      change(state.root.userData.image);
      state.api.applyImageSettings(state.root);
      state.placeLoupe?.();
      Viewer.syncImagePanel();
    },

    resetImageSettings() {
      const state = Viewer.imageState;
      if (!state?.api) return;
      state.root.userData.image = { ...state.api.IMAGE_FILTER_DEFAULTS };
      state.api.applyImageSettings(state.root);
      state.placeLoupe?.();
      Viewer.buildImagePanelBody();
    },

    async saveEnhancedImage() {
      const state = Viewer.imageState;
      if (!state?.api) return false;
      const blob = await state.api.renderEnhancedImage(state.root);
      if (!blob) return false;
      const info = state.root.userData.imageInfo || {};
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `${String(info.name || "image").replace(/\.[^.]+$/, "")}-enhanced.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 0);
      return true;
    },

    // ---- manifests ----

    // AIM3DViewer.image: the settings that are not the defaults.
    getImageForExport() {
      const state = Viewer.imageState;
      if (!state?.api) return undefined;
      const defaults = state.api.IMAGE_FILTER_DEFAULTS;
      const changed = Object.fromEntries(Object.entries(state.root.userData.image)
        .filter(([key, value]) => key in defaults && value !== defaults[key])
        .map(([key, value]) => [key, typeof value === "number" ? Math.round(value * 1000) / 1000 : value]));
      // The image shown of a set.
      const index = Viewer.getImageIndex();
      if (Viewer.getImageSet().length > 1 && index > 0) changed.index = index;
      return Object.keys(changed).length ? changed : undefined;
    },

    // Over the image's settings: the manifest's (the others the defaults).
    apply3IFManifestImage(config) {
      const state = Viewer.imageState;
      if (!state || !config || typeof config !== "object") return false;
      const settings = state.root.userData.image;
      // Another image of the set first (once the module is there).
      if (Number.isInteger(config.index) && config.index >= 0) {
        if (!state.api) state.pendingIndex = config.index;
        else if (config.index < Viewer.getImageSet().length && config.index !== Viewer.getImageIndex()) Viewer.showImageAt(config.index);
      }
      Object.entries(config).forEach(([key, value]) => {
        if (key in settings && typeof value === typeof settings[key]) settings[key] = value;
      });
      // Written before the loupe: a comparison with its line where it was.
      if (config.compare && typeof config.split === "number" && !("compareMode" in config)) settings.compareMode = "line";
      if (state.api) {
        state.api.applyImageSettings(state.root);
        state.placeLoupe?.();
        Viewer.buildImagePanelBody();
      }
      return true;
    },

    // Another image of the set shown (image2d.js).
    onImageShown() {
      Viewer.buildImagePanelBody();
      Viewer.syncImageStrip();
    },

    // ---- the window ----

    createImagePanel() {
      const state = Viewer.imageState;
      const stack = getViewerSideStack();
      if (!state || !stack || core.PRESENTATION_MODE || Viewer.urlOptions?.hideUi === true) return;
      const root = document.createElement("section");
      root.id = "viewerImagePanel";
      root.className = "viewer-pointcloud-panel viewer-volume-panel viewer-image-panel";
      ["pointerdown", "pointerup", "wheel"].forEach((type) => root.addEventListener(type, (event) => event.stopPropagation()));
      root.addEventListener("keydown", (event) => {
        if (event.target?.closest?.("input, select, textarea")) event.stopPropagation();
      });
      const header = document.createElement("div");
      header.className = "viewer-pointcloud-panel_header";
      const title = document.createElement("strong");
      title.className = "viewer-audio-panel_title";
      const collapse = document.createElement("button");
      collapse.type = "button";
      collapse.className = "viewer-pointcloud-panel_collapse";
      collapse.addEventListener("click", () => {
        state.collapsed = !state.collapsed;
        Viewer.syncImagePanel();
      });
      header.append(title, collapse);
      attachToolPanelChrome(root, header, {
        icon: PANEL_ICONS.image,
        label: () => t("image.title", "Image"),
        modal: isPhone,
        onClose: () => {
          state.hidden = true;
          Viewer.syncImagePanel();
          Viewer.updateEditorToolbarState?.();
        },
      });
      const body = document.createElement("div");
      body.className = "viewer-pointcloud-panel_body";
      root.append(header, body);
      stack.appendChild(root);
      state.ui = { root, title, collapse, body, labels: [] };
      Viewer.buildImagePanelBody();
      if (isPhone()) setToolPanelMinimized(root, true, { focus: false });
      new MutationObserver(() => Viewer.updateEditorToolbarState?.()).observe(root, { attributes: true, attributeFilter: ["class"] });
    },

    buildImagePanelBody() {
      const state = Viewer.imageState;
      const ui = state?.ui;
      if (!ui || !state.api) return;
      const { api } = state;
      const settings = state.root.userData.image;
      const info = state.root.userData.imageInfo || {};
      ui.body.replaceChildren();
      ui.labels = [];
      const labels = ui.labels;
      const el = (tag, className) => {
        const element = document.createElement(tag);
        if (className) element.className = className;
        return element;
      };
      const row = (text, control, parent = ui.body) => {
        const element = el("label", "viewer-pointcloud-panel_row");
        const label = el("span");
        element.append(label, control);
        parent.appendChild(element);
        labels.push([label, text]);
        return element;
      };
      const slider = (min, max, step, value, onInput) => {
        const input = el("input");
        input.type = "range";
        Object.assign(input, { min: String(min), max: String(max), step: String(step), value: String(value) });
        input.addEventListener("input", () => onInput(Number(input.value)));
        return filledRange(input);
      };
      // A switch, as in the other tool windows.
      const check = (text, checked, onChange, parent = ui.body) => {
        const element = el("label", "viewer-pointcloud-panel_row viewer-clipping-panel_option");
        const input = el("input");
        input.type = "checkbox";
        input.setAttribute("role", "switch");
        input.checked = checked;
        input.addEventListener("change", () => onChange(input.checked));
        const label = el("span");
        element.append(input, label);
        parent.appendChild(element);
        labels.push([label, text]);
        return input;
      };
      const select = (values, current, labelOf, onChange) => {
        const element = el("select");
        values.forEach((value) => element.appendChild(new Option(labelOf(value), value)));
        element.value = current;
        element.addEventListener("change", () => onChange(element.value));
        return element;
      };
      const heading = (text) => {
        const element = el("div", "viewer-audio-panel_heading");
        ui.body.appendChild(element);
        labels.push([element, text]);
      };
      const button = (className, text, onClick, parent) => {
        const element = el("button", `viewer-pointcloud-panel_button ${className}`);
        element.type = "button";
        element.addEventListener("click", onClick);
        parent.appendChild(element);
        labels.push([element, text]);
        return element;
      };
      const live = () => Viewer.imageState?.root.userData.image || settings;

      // The set: where in it, and the way through it.
      const count = info.count || 1;
      if (count > 1) {
        const nav = el("div", "viewer-audio-panel_transport viewer-image-panel_nav");
        button("viewer-image-panel_prev", () => "‹", () => Viewer.stepImage(-1), nav);
        const position = el("span", "viewer-audio-panel_time");
        position.textContent = `${info.index + 1} / ${count}`;
        nav.appendChild(position);
        button("viewer-image-panel_next", () => "›", () => Viewer.stepImage(1), nav);
        button("viewer-image-panel_grid", () => t("image.grid", "All images"), () => Viewer.toggleImageGrid(), nav);
        ui.body.appendChild(nav);
      }

      // Histogram of the image (its own, before the settings), with the
      // black and white points dragged on it; below, its scale, the
      // channels it shows and the points set from it or reset.
      ui.histogram = el("canvas", "viewer-image-panel_histogram");
      ui.histogram.tabIndex = 0;
      ui.body.appendChild(ui.histogram);
      labels.push([ui.histogram, () => t("image.histogram", "Histogram: drag the black and white points; arrow keys move the last one")]);
      Viewer.attachImageLevelsDrag(ui.histogram);
      const view = Viewer.imageHistogramView;
      const tools = el("div", "viewer-image-panel_histogram-tools");
      // A title (and the name read out) that follows the language.
      const tip = (element, text) => labels.push([{ set textContent(value) { element.title = value; element.setAttribute("aria-label", value); } }, text]);
      const toggle = (className, text, title, pressed, onClick) => {
        const element = el("button", `viewer-image-panel_toggle ${className}`);
        element.type = "button";
        element.setAttribute("aria-pressed", String(pressed()));
        element.addEventListener("click", () => {
          onClick();
          element.setAttribute("aria-pressed", String(pressed()));
          Viewer.drawImageHistogram();
        });
        tools.appendChild(element);
        labels.push([element, text]);
        tip(element, title);
        return element;
      };
      toggle("viewer-image-panel_log", () => "log", () => t("image.histogramLog", "Logarithmic scale"), () => view.log, () => { view.log = !view.log; });
      ["red", "green", "blue", "luminance"].forEach((channel, index) => {
        toggle(`viewer-image-panel_show-${channel} is-${channel}`, () => "RGBL"[index], () => t(`image.channels.${channel}`, channel),
          () => view.channels[index], () => { view.channels[index] = !view.channels[index]; });
      });
      ui.levelsValue = el("span", "viewer-image-panel_levels-value");
      tools.appendChild(ui.levelsValue);
      tip(button("viewer-image-panel_levels-auto", () => t("image.levelsAuto", "Auto"), () => Viewer.autoImageLevels(), tools),
        () => t("image.levelsAutoTitle", "Black and white points from the histogram (0.5% clipped at each end)"));
      tip(button("viewer-image-panel_levels-reset", () => "↺", () => Viewer.updateImageSettings((s) => { s.black = 0; s.white = 1; }), tools),
        () => t("image.levelsReset", "Reset the black and white points"));
      ui.body.appendChild(tools);

      // A relit image (PTM, RTI): where its light is - dragged on a disc
      // (the centre: from straight above; the rim: raking), or set by its
      // direction and height.
      if (info.relight) {
        heading(() => t("image.light", "Light"));
        ui.lightPad = el("canvas", "viewer-image-panel_light-pad");
        ui.lightPad.width = 264;
        ui.lightPad.height = 264;
        ui.lightPad.tabIndex = 0;
        ui.body.appendChild(ui.lightPad);
        labels.push([ui.lightPad, () => t("image.lightPad", "Light: drag on the disc - the centre lights from above, the rim rakes; arrow keys move it")]);
        Viewer.attachImageLightDrag(ui.lightPad);
        ui.lightAzimuth = slider(0, 359, 1, Math.round(settings.lightAzimuth), (value) => Viewer.updateImageSettings((s) => { s.lightAzimuth = value; }));
        row(() => t("image.lightAzimuth", { value: `${Math.round(live().lightAzimuth)}°` }, "Light from {value}"), ui.lightAzimuth);
        ui.lightElevation = slider(1, 90, 1, Math.round(settings.lightElevation), (value) => Viewer.updateImageSettings((s) => { s.lightElevation = value; }));
        row(() => t("image.lightElevation", { value: `${Math.round(live().lightElevation)}°` }, "Light height {value}"), ui.lightElevation);
      }

      heading(() => t("image.adjust", "Adjust"));
      row(() => t("image.brightness", { value: `${Math.round(live().brightness * 200)}` }, "Brightness {value}"),
        slider(-100, 100, 1, Math.round(settings.brightness * 200), (value) => Viewer.updateImageSettings((s) => { s.brightness = value / 200; })));
      row(() => t("image.contrast", { value: percent(live().contrast) }, "Contrast {value}"),
        slider(0, 300, 1, Math.round(settings.contrast * 100), (value) => Viewer.updateImageSettings((s) => { s.contrast = value / 100; })));
      row(() => t("image.gamma", { value: live().gamma.toFixed(2) }, "Gamma {value}"),
        slider(20, 300, 1, Math.round(settings.gamma * 100), (value) => Viewer.updateImageSettings((s) => { s.gamma = value / 100; })));
      row(() => t("image.saturation", { value: percent(live().saturation) }, "Saturation {value}"),
        slider(0, 300, 1, Math.round(settings.saturation * 100), (value) => Viewer.updateImageSettings((s) => { s.saturation = value / 100; })));
      row(() => t("image.channel", "Channel"), select(api.IMAGE_CHANNELS, settings.channel, (channel) => t(`image.channels.${channel}`, channel), (channel) => {
        Viewer.updateImageSettings((s) => { s.channel = channel; });
      }));
      check(() => t("image.autoLevels", "Auto levels (each channel to its full range)"), settings.autoLevels, (on) => Viewer.updateImageSettings((s) => { s.autoLevels = on; }));
      check(() => t("image.equalize", "Equalise the histogram"), settings.equalize, (on) => Viewer.updateImageSettings((s) => { s.equalize = on; }));
      check(() => t("image.invert", "Invert (negative)"), settings.invert, (on) => Viewer.updateImageSettings((s) => { s.invert = on; }));

      heading(() => t("image.enhance", "Enhance"));
      row(() => t("image.sharpen", { value: percent(live().sharpen / 2) }, "Sharpen {value}"),
        slider(0, 100, 1, Math.round(settings.sharpen * 50), (value) => Viewer.updateImageSettings((s) => { s.sharpen = value / 50; })));
      row(() => t("image.relief", { value: percent(live().relief) }, "Relief {value}"),
        slider(0, 100, 1, Math.round(settings.relief * 100), (value) => Viewer.updateImageSettings((s) => { s.relief = value / 100; })));
      const angle = row(() => t("image.reliefAngle", { value: `${Math.round(live().reliefAngle)}°` }, "Light from {value}"),
        slider(0, 359, 1, settings.reliefAngle, (value) => Viewer.updateImageSettings((s) => { s.reliefAngle = value; })));
      angle.classList.add("viewer-image-panel_relief-angle");
      row(() => t("image.edges", { value: percent(live().edges) }, "Edges {value}"),
        slider(0, 100, 1, Math.round(settings.edges * 100), (value) => Viewer.updateImageSettings((s) => { s.edges = value / 100; })));
      check(() => t("image.dstretch", "Decorrelation stretch (faint pigments)"), settings.dstretch, (on) => Viewer.updateImageSettings((s) => { s.dstretch = on; }));
      row(() => t("image.falseColor", "False colour"), select(api.FALSE_COLOR_MAPS, settings.falseColor, (map) => t(`image.falseColors.${map}`, map), (map) => {
        Viewer.updateImageSettings((s) => { s.falseColor = map; });
      }));

      heading(() => t("image.compareHeading", "Compare"));
      check(() => t("image.compare", "With the original"), settings.compare, (on) => Viewer.updateImageSettings((s) => { s.compare = on; }));
      row(() => t("image.compareMode", "Shown"), select(api.COMPARE_MODES, settings.compareMode, (mode) => t(`image.compareModes.${mode}`, mode), (mode) => {
        Viewer.updateImageSettings((s) => { s.compareMode = mode; });
      })).classList.add("viewer-image-panel_compare-mode");
      row(() => t("image.loupeZoom", { value: `${live().loupeZoom.toFixed(1)}×` }, "Magnified {value}"),
        slider(10, 40, 1, Math.round(settings.loupeZoom * 10), (value) => Viewer.updateImageSettings((s) => { s.loupeZoom = value / 10; })))
        .classList.add("viewer-image-panel_loupe-zoom");
      const split = row(() => t("image.split", "Line"),
        slider(0, 100, 1, Math.round(settings.split * 100), (value) => Viewer.updateImageSettings((s) => { s.split = value / 100; })));
      split.classList.add("viewer-image-panel_split");
      ui.splitInput = split.querySelector("input");

      const actions = el("div", "viewer-sounds-panel_placing");
      button("viewer-image-panel_reset", () => t("image.reset", "Reset"), () => Viewer.resetImageSettings(), actions);
      button("viewer-image-panel_save", () => t("image.save", "Save the image (PNG)"), () => Viewer.saveEnhancedImage(), actions);
      ui.body.appendChild(actions);

      // What the file is.
      const summary = el("dl", "viewer-volume-panel_summary");
      const fact = (term, value) => {
        if (value === undefined || value === null || value === "") return;
        const dt = el("dt");
        const dd = el("dd");
        dd.textContent = value;
        summary.append(dt, dd);
        labels.push([dt, term]);
      };
      const tags = info.tags || {};
      fact(() => t("image.file", "File"), info.name);
      fact(() => t("image.format", "Format"), info.format);
      const shownAt = info.deepZoom
        ? t("image.deepZoom", "tiles to full resolution as you zoom in")
        : info.shown && info.shown[0] !== info.width ? t("image.shownAt", { value: `${info.shown[0]} × ${info.shown[1]}` }, "shown at {value}") : "";
      fact(() => t("image.pixels", "Pixels"), info.width ? `${info.width} × ${info.height}${shownAt ? ` (${shownAt})` : ""}` : "");
      if (info.service) {
        fact(() => t("image.service", "IIIF image service"), `${info.service.id} (Image API ${info.service.version}, level ${info.service.level})`);
      }
      fact(() => t("image.bitDepth", "Bit depth"), info.bitDepth ? `${info.bitDepth} bit` : "");
      fact(() => t("image.resolution", "Resolution"), info.dpi ? `${info.dpi} dpi` : t("image.noResolution", "not given: measured in pixels"));
      fact(() => t("image.physicalSize", "Size"), physicalSize(info));
      fact(() => t("image.size", "File size"), formatBytes(info.size));
      ["title", "description", "artist", "copyright", "date", "camera", "lens", "exposure", "aperture", "iso", "focalLength", "software"].forEach((key) => {
        fact(() => t(`image.tags.${key}`, key), tags[key]);
      });
      if (info.gps) {
        fact(() => t("image.gps", "Place (GPS)"), `${info.gps.latitude.toFixed(5)}, ${info.gps.longitude.toFixed(5)}${Number.isFinite(info.gps.altitude) ? `, ${Math.round(info.gps.altitude)} m` : ""}`);
      }
      ui.body.appendChild(summary);
      Viewer.syncImagePanel();
    },

    syncImagePanel() {
      const state = Viewer.imageState;
      const ui = state?.ui;
      if (!ui) return;
      const info = state.root.userData.imageInfo || {};
      const settings = state.root.userData.image;
      const name = info.tags?.title || info.name || t("image.title", "Image");
      ui.title.textContent = name;
      ui.title.title = name;
      ui.root.setAttribute("aria-label", t("image.title", "Image"));
      ui.root.hidden = state.hidden;
      ui.body.hidden = state.collapsed && !isPhone();
      ui.collapse.textContent = state.collapsed ? "+" : "–";
      const collapseLabel = state.collapsed ? t("image.expand", "Show settings") : t("image.collapse", "Hide settings");
      ui.collapse.title = collapseLabel;
      ui.collapse.setAttribute("aria-label", collapseLabel);
      ui.body.querySelector(".viewer-image-panel_relief-angle")?.toggleAttribute("hidden", !(settings.relief > 0));
      ui.body.querySelector(".viewer-image-panel_compare-mode")?.toggleAttribute("hidden", !settings.compare);
      ui.body.querySelector(".viewer-image-panel_loupe-zoom")?.toggleAttribute("hidden", !settings.compare || settings.compareMode === "line");
      ui.body.querySelector(".viewer-image-panel_split")?.toggleAttribute("hidden", !settings.compare || settings.compareMode !== "line");
      if (ui.levelsValue) ui.levelsValue.textContent = `${Math.round(settings.black * 255)}–${Math.round(settings.white * 255)}`;
      if (ui.splitInput && document.activeElement !== ui.splitInput) fillRange(Object.assign(ui.splitInput, { value: String(Math.round(settings.split * 100)) }));
      ui.labels.forEach(([element, text]) => {
        if (element instanceof HTMLCanvasElement) element.setAttribute("aria-label", text());
        else element.textContent = text();
      });
      [["lightAzimuth", ui.lightAzimuth], ["lightElevation", ui.lightElevation]].forEach(([key, input]) => {
        if (input && document.activeElement !== input) fillRange(Object.assign(input, { value: String(Math.round(settings[key])) }));
      });
      Viewer.drawImageHistogram();
      Viewer.drawImageLightPad();
    },

    // The light of a relit image on its disc: a dot where it is seen from
    // above the surface (the centre: overhead), a line from the centre.
    drawImageLightPad() {
      const state = Viewer.imageState;
      const canvas = state?.ui?.lightPad;
      if (!canvas?.isConnected) return;
      const context = canvas.getContext("2d");
      const { width, height } = canvas;
      const settings = state.root.userData.image;
      const radius = width / 2 - 8;
      const cx = width / 2;
      const cy = height / 2;
      const style = getComputedStyle(canvas);
      const accent = style.getPropertyValue("--viewer-gui-slider-fill").trim() || "#f5a524";
      context.clearRect(0, 0, width, height);
      const shade = context.createRadialGradient(cx - radius * 0.3, cy - radius * 0.3, radius * 0.1, cx, cy, radius);
      shade.addColorStop(0, "rgba(255,255,255,0.18)");
      shade.addColorStop(1, "rgba(255,255,255,0.04)");
      context.fillStyle = shade;
      context.beginPath();
      context.arc(cx, cy, radius, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = "rgba(255,255,255,0.25)";
      context.lineWidth = 2;
      context.stroke();
      [0.5].forEach((ring) => {
        context.beginPath();
        context.arc(cx, cy, radius * ring, 0, Math.PI * 2);
        context.stroke();
      });
      const azimuth = THREE.MathUtils.degToRad(settings.lightAzimuth);
      const reach = Math.cos(THREE.MathUtils.degToRad(settings.lightElevation));
      const x = cx + Math.cos(azimuth) * reach * radius;
      const y = cy - Math.sin(azimuth) * reach * radius;
      context.strokeStyle = accent;
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(cx, cy);
      context.lineTo(x, y);
      context.stroke();
      context.fillStyle = accent;
      context.beginPath();
      context.arc(x, y, 12, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = "rgba(0,0,0,0.5)";
      context.lineWidth = 2;
      context.stroke();
    },

    // Dragging the light on its disc; arrow keys turn it (left, right) and
    // raise or lower it (up, down), Shift by 10°.
    attachImageLightDrag(canvas) {
      const place = (event) => {
        const box = canvas.getBoundingClientRect();
        const radius = box.width / 2 - (8 * box.width) / canvas.width;
        const dx = (event.clientX - box.left - box.width / 2) / radius;
        const dy = -(event.clientY - box.top - box.height / 2) / radius;
        const reach = Math.min(1, Math.hypot(dx, dy));
        Viewer.updateImageSettings((s) => {
          s.lightAzimuth = Math.round(((THREE.MathUtils.radToDeg(Math.atan2(dy, dx)) + 360) % 360) * 10) / 10;
          s.lightElevation = Math.round(THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(Math.acos(reach)), 1, 90) * 10) / 10;
        });
      };
      canvas.addEventListener("pointerdown", (event) => {
        canvas.setPointerCapture(event.pointerId);
        place(event);
      });
      canvas.addEventListener("pointermove", (event) => {
        if (canvas.hasPointerCapture(event.pointerId)) place(event);
      });
      canvas.addEventListener("keydown", (event) => {
        const step = event.shiftKey ? 10 : 2;
        const turn = { ArrowLeft: step, ArrowRight: -step }[event.key] || 0;
        const raise = { ArrowUp: step, ArrowDown: -step }[event.key] || 0;
        if (!turn && !raise) return;
        event.preventDefault();
        Viewer.updateImageSettings((s) => {
          s.lightAzimuth = (s.lightAzimuth + turn + 360) % 360;
          s.lightElevation = THREE.MathUtils.clamp(s.lightElevation + raise, 1, 90);
        });
      });
    },

    // How the histogram is shown (not a setting of the image): its scale
    // and its channels (red, green, blue, luminance).
    imageHistogramView: { log: false, channels: [true, true, true, true] },

    // The black and white points: a press on the histogram takes the nearer
    // one and drags it; arrow keys move the one taken last (Shift: by 10);
    // a double click resets both.
    attachImageLevelsDrag(canvas) {
      let key = "black";
      let pointer = null;
      const valueAt = (event) => {
        const rect = canvas.getBoundingClientRect();
        return Math.min(1, Math.max(0, (event.clientX - rect.left) / Math.max(1, rect.width)));
      };
      const set = (which, value) => Viewer.updateImageSettings((s) => {
        const v = Math.round(value * 255) / 255;
        if (which === "black") s.black = Math.min(v, s.white - 1 / 255);
        else s.white = Math.max(v, s.black + 1 / 255);
      });
      canvas.addEventListener("pointerdown", (event) => {
        if (event.button !== 0 || !Viewer.imageState?.api) return;
        const { black, white } = Viewer.imageState.root.userData.image;
        const value = valueAt(event);
        const toBlack = Math.abs(value - black);
        const toWhite = Math.abs(value - white);
        key = toBlack < toWhite || (toBlack === toWhite && value <= black) ? "black" : "white";
        pointer = event.pointerId;
        canvas.setPointerCapture?.(event.pointerId);
        set(key, value);
        event.preventDefault();
      });
      canvas.addEventListener("pointermove", (event) => {
        if (pointer === event.pointerId) set(key, valueAt(event));
      });
      const end = (event) => {
        if (pointer !== event.pointerId) return;
        pointer = null;
        canvas.releasePointerCapture?.(event.pointerId);
      };
      canvas.addEventListener("pointerup", end);
      canvas.addEventListener("pointercancel", end);
      canvas.addEventListener("dblclick", () => Viewer.updateImageSettings((s) => { s.black = 0; s.white = 1; }));
      canvas.addEventListener("keydown", (event) => {
        const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[event.key];
        if (!step || !Viewer.imageState?.api) return;
        event.preventDefault();
        event.stopPropagation();
        const settings = Viewer.imageState.root.userData.image;
        set(key, settings[key] + (step * (event.shiftKey ? 10 : 1)) / 255);
      });
    },

    // The black and white points from the histogram: the darkest of the
    // channels' 0.5th percentiles and the brightest of their 99.5th - one
    // range for all three, so the colours keep their balance (auto levels
    // stretches each channel on its own).
    autoImageLevels() {
      const state = Viewer.imageState;
      const histogram = state?.api?.getImageState(state.root)?.stats?.histogram;
      if (!histogram) return false;
      const at = (bins, fraction) => {
        const total = bins.reduce((sum, value) => sum + value, 0);
        let sum = 0;
        for (let i = 0; i < 256; i++) {
          sum += bins[i];
          if (sum >= fraction * total) return i;
        }
        return 255;
      };
      const channels = histogram.slice(0, 3);
      if (!channels[0].some((value) => value > 0)) return false;
      const black = Math.min(...channels.map((bins) => at(bins, 0.005)));
      const white = Math.min(255, Math.max(black + 1, ...channels.map((bins) => at(bins, 0.995))));
      Viewer.updateImageSettings((s) => { s.black = black / 255; s.white = white / 255; });
      return true;
    },

    drawImageHistogram() {
      const state = Viewer.imageState;
      const canvas = state?.ui?.histogram;
      const stats = state?.api?.getImageState(state.root)?.stats;
      if (!canvas || !stats || canvas.hidden) return;
      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * ratio));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * ratio));
      const context = canvas.getContext("2d");
      const { width, height } = canvas;
      context.clearRect(0, 0, width, height);
      const view = Viewer.imageHistogramView;
      // Bins 0 and 255 (clipped pixels) can tower over the rest: not the peak.
      const scale = view.log ? (value) => Math.log1p(value) : (value) => value;
      const shown = stats.histogram.filter((bins, channel) => view.channels[channel]);
      const peak = Math.max(1e-9, ...shown.flatMap((bins) => Array.from(bins.subarray(1, 255), scale)));
      const colors = ["rgba(235, 80, 70, 0.55)", "rgba(90, 200, 110, 0.55)", "rgba(80, 140, 240, 0.55)", "rgba(240, 240, 240, 0.85)"];
      context.globalCompositeOperation = "lighter";
      stats.histogram.forEach((bins, channel) => {
        if (!view.channels[channel]) return;
        context.fillStyle = colors[channel];
        context.beginPath();
        context.moveTo(0, height);
        for (let i = 0; i < 256; i++) {
          context.lineTo((i / 255) * width, height - Math.min(1, scale(bins[i]) / peak) * height);
        }
        context.lineTo(width, height);
        context.closePath();
        if (channel < 3) context.fill();
        else {
          context.strokeStyle = colors[3];
          context.lineWidth = ratio;
          context.stroke();
        }
      });
      context.globalCompositeOperation = "source-over";
      // The black and white points: what falls outside them, dimmed; their
      // lines and handles.
      const { black, white } = state.root.userData.image;
      const xb = black * width;
      const xw = white * width;
      context.fillStyle = "rgba(0, 0, 0, 0.45)";
      context.fillRect(0, 0, xb, height);
      context.fillRect(xw, 0, width - xw, height);
      const handle = (x, fill) => {
        context.strokeStyle = "rgba(255, 184, 77, 0.9)";
        context.lineWidth = ratio;
        context.beginPath();
        context.moveTo(x, 0);
        context.lineTo(x, height);
        context.stroke();
        const size = 6 * ratio;
        context.beginPath();
        context.moveTo(x, height - size * 1.4);
        context.lineTo(x - size, height);
        context.lineTo(x + size, height);
        context.closePath();
        context.fillStyle = fill;
        context.fill();
        context.stroke();
      };
      handle(Math.max(xb, ratio / 2), "#111");
      handle(Math.min(xw, width - ratio / 2), "#f5f5f5");
    },

    // ---- the filmstrip and the grid of a set ----

    createImageStrip() {
      const state = Viewer.imageState;
      const items = Viewer.getImageSet();
      if (!state || items.length < 2 || Viewer.urlOptions?.hideUi === true) return;
      const strip = document.createElement("div");
      strip.className = "viewer-image-strip";
      strip.setAttribute("role", "toolbar");
      ["pointerdown", "pointerup", "wheel"].forEach((type) => strip.addEventListener(type, (event) => event.stopPropagation()));
      const prev = document.createElement("button");
      prev.type = "button";
      prev.className = "viewer-image-strip_step";
      prev.textContent = "‹";
      prev.addEventListener("click", () => Viewer.stepImage(-1));
      const list = document.createElement("div");
      list.className = "viewer-image-strip_list";
      const next = document.createElement("button");
      next.type = "button";
      next.className = "viewer-image-strip_step";
      next.textContent = "›";
      next.addEventListener("click", () => Viewer.stepImage(1));
      const counter = document.createElement("span");
      counter.className = "viewer-image-strip_counter";
      const gridButton = document.createElement("button");
      gridButton.type = "button";
      gridButton.className = "viewer-image-strip_grid";
      gridButton.innerHTML = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><rect x="1" y="1" width="6" height="6" rx="1" fill="currentColor"/><rect x="9" y="1" width="6" height="6" rx="1" fill="currentColor"/><rect x="1" y="9" width="6" height="6" rx="1" fill="currentColor"/><rect x="9" y="9" width="6" height="6" rx="1" fill="currentColor"/></svg>';
      gridButton.addEventListener("click", () => Viewer.toggleImageGrid());
      items.forEach((item, index) => {
        const thumb = document.createElement("button");
        thumb.type = "button";
        thumb.className = "viewer-image-strip_thumb";
        thumb.dataset.index = String(index);
        thumb.title = item.name;
        thumb.setAttribute("aria-label", item.name);
        thumb.addEventListener("click", () => Viewer.showImageAt(index));
        list.appendChild(thumb);
      });
      strip.append(prev, list, next, counter, gridButton);
      (core.container || document.body).appendChild(strip);
      state.strip = strip;
      state.stripUi = { prev, next, counter, gridButton, list };
      Viewer.syncImageStrip();
      Viewer.loadImageThumbnails();
    },

    // The thumbnails, one after another, into the strip and the grid.
    async loadImageThumbnails() {
      const state = Viewer.imageState;
      if (!state?.api) return;
      const items = Viewer.getImageSet();
      for (const [index, item] of items.entries()) {
        if (Viewer.imageState !== state) return;
        try {
          const url = await state.api.imageThumbnail(item);
          [state.strip, state.grid].forEach((container) => {
            const thumb = container?.querySelector(`[data-index="${index}"]`);
            if (thumb && !thumb.querySelector("img")) {
              const img = document.createElement("img");
              img.alt = "";
              img.src = url;
              thumb.prepend(img);
            }
          });
        } catch (error) {
          console.warn("Could not make a thumbnail", item.name, error);
        }
      }
    },

    syncImageStrip() {
      const state = Viewer.imageState;
      const index = Viewer.getImageIndex();
      const count = Viewer.getImageSet().length;
      if (state?.stripUi) {
        const { prev, next, counter, gridButton, list } = state.stripUi;
        counter.textContent = `${index + 1} / ${count}`;
        prev.setAttribute("aria-label", t("image.previous", "Previous image (←)"));
        prev.title = prev.getAttribute("aria-label");
        next.setAttribute("aria-label", t("image.next", "Next image (→)"));
        next.title = next.getAttribute("aria-label");
        gridButton.setAttribute("aria-label", t("image.grid", "All images"));
        gridButton.title = gridButton.getAttribute("aria-label");
        gridButton.setAttribute("aria-pressed", state.grid && !state.grid.hidden ? "true" : "false");
        list.querySelectorAll(".viewer-image-strip_thumb").forEach((thumb) => {
          const current = Number(thumb.dataset.index) === index;
          thumb.classList.toggle("is-current", current);
          thumb.setAttribute("aria-current", current ? "true" : "false");
          if (current) thumb.scrollIntoView?.({ block: "nearest", inline: "center" });
        });
      }
      state?.grid?.querySelectorAll(".viewer-image-grid_item").forEach((thumb) => {
        thumb.classList.toggle("is-current", Number(thumb.dataset.index) === index);
      });
    },

    toggleImageGrid(open) {
      const state = Viewer.imageState;
      if (!state || Viewer.getImageSet().length < 2) return;
      const show = typeof open === "boolean" ? open : !(state.grid && !state.grid.hidden);
      if (show && !state.grid) {
        const grid = document.createElement("div");
        grid.className = "viewer-image-grid";
        grid.setAttribute("role", "dialog");
        ["pointerdown", "pointerup", "wheel"].forEach((type) => grid.addEventListener(type, (event) => event.stopPropagation()));
        const header = document.createElement("div");
        header.className = "viewer-image-grid_header";
        const title = document.createElement("strong");
        const close = document.createElement("button");
        close.type = "button";
        close.className = "viewer-image-grid_close";
        close.textContent = "×";
        close.addEventListener("click", () => Viewer.toggleImageGrid(false));
        header.append(title, close);
        const list = document.createElement("div");
        list.className = "viewer-image-grid_list";
        Viewer.getImageSet().forEach((item, index) => {
          const thumb = document.createElement("button");
          thumb.type = "button";
          thumb.className = "viewer-image-grid_item";
          thumb.dataset.index = String(index);
          const caption = document.createElement("span");
          caption.textContent = item.name;
          thumb.appendChild(caption);
          if (item.thumbnail) {
            const img = document.createElement("img");
            img.alt = "";
            img.src = item.thumbnail;
            thumb.prepend(img);
          }
          thumb.addEventListener("click", () => {
            Viewer.showImageAt(index);
            Viewer.toggleImageGrid(false);
          });
          list.appendChild(thumb);
        });
        grid.append(header, list);
        (core.container || document.body).appendChild(grid);
        state.grid = grid;
        state.gridTitle = title;
        state.gridClose = close;
      }
      if (state.grid) {
        state.grid.hidden = !show;
        state.gridTitle.textContent = t("image.gridTitle", { count: Viewer.getImageSet().length }, "All images ({count})");
        state.gridClose.setAttribute("aria-label", t("image.closeGrid", "Close (Esc)"));
        state.grid.setAttribute("aria-label", state.gridTitle.textContent);
        if (show) state.grid.querySelector(".is-current, .viewer-image-grid_item")?.focus?.();
      }
      Viewer.syncImageStrip();
    },
  });
}
