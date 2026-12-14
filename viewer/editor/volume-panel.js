import { core } from "../core.js";
import { t } from "../i18n-utils.js";
import { getViewerSideStack } from "../ui/side-stack.js";
import { attachToolPanelChrome, isToolPanelMinimized, PANEL_ICONS, isPhoneLayout, setToolPanelMinimized } from "../ui/tool-panel-chrome.js";
import { fillRange, filledRange } from "../ui/range-fill.js";
import { toastHelper } from "../viewer-utils.js";

const VOLUME_KEYS = ["mode", "isoChannel", "iso", "density", "brightness", "sampling", "backdrop", "shade"];
const VOLUME_MODES = ["mip", "dvr", "iso"];

// Of `value`, the keys `like` has, with values of the same kind.
function sameKind(value, like) {
  const result = {};
  if (!value || typeof value !== "object") return result;
  Object.keys(like).forEach((key) => {
    const given = value[key];
    if (typeof given !== typeof like[key] || given === null) return;
    if (typeof given === "number" ? Number.isFinite(given) : typeof given === "boolean" || (typeof given === "string" && given.length <= 200)) result[key] = given;
  });
  return result;
}

// Volume display controls, shown when the loaded model is a volume (image
// stacks converted by the worker, drawn by volume.js):
//
//   the stack shown (a .lif holds several), the rendering - maximum
//   intensity projection, emission/absorption or isosurface - and per
//   channel: shown or not, its colour and its window (low/high); the
//   isosurface's channel and threshold, the density, brightness and
//   sampling; below, what the stack is: voxels, voxel size, objective,
//   microscope, lasers, when it was taken.
//
// The settings live on the volume mesh (userData.volume) and are pushed into
// its shader by applyVolumeSettings(). It opens by itself, in the side
// stack; on phones - where its settings would cover the model - it appears
// minimized to its icon and opens as a modal window over the viewer
// (tool-panel-chrome.js), folded again by a tap beside it. The toolbar's
// volume button toggles it (on phones: opens or folds the window).

const DENSITY_MIN = 0.002;
const DENSITY_MAX = 1;

function sliderToDensity(value) {
  return DENSITY_MIN * Math.pow(DENSITY_MAX / DENSITY_MIN, Number(value) / 100);
}

function densityToSlider(density) {
  return Math.round((Math.log(density / DENSITY_MIN) / Math.log(DENSITY_MAX / DENSITY_MIN)) * 100);
}

const SAMPLING = [0.5, 1, 2];
// Radiology's usual CT windows (Hounsfield units), offered with the ones a
// DICOM file suggests.
const CT_WINDOWS = [
  { id: "soft", center: 40, width: 400 },
  { id: "bone", center: 400, width: 1800 },
  { id: "lung", center: -600, width: 1500 },
  { id: "brain", center: 40, width: 80 },
];

const percent = (value) => `${Math.round(value * 100)}%`;
// The menus' phone layout (bar or rail), as the sheets go by.
const isPhone = () => isPhoneLayout();

export function attachVolumePanel(Viewer) {
  Object.assign(Viewer, {
    volumeState: null,

    // Called after a model is added to the scene (loaders.js).
    setupVolumeControls(root) {
      Viewer.disposeVolumeControls();
      let mesh = null;
      root?.traverse?.((child) => {
        if (!mesh && child.isMesh && child.userData?.isVolume) mesh = child;
      });
      if (!mesh) return false;
      const state = {
        root,
        mesh,
        api: null,
        loading: false,
        collapsed: false,
        hidden: false,
        ui: null,
      };
      Viewer.volumeState = state;
      // volume.js is loaded already (loaders.js); this only fetches the module.
      import("../volume.js").then((api) => {
        if (Viewer.volumeState !== state) return;
        state.api = api;
        Viewer.createVolumePanel();
        Viewer.updateEditorToolbarState?.();
        // A manifest's settings that came first.
        if (state.pending) Viewer.apply3IFManifestVolume(state.pending);
        state.pending = null;
      });
      return true;
    },

    disposeVolumeControls() {
      const hadState = Boolean(Viewer.volumeState);
      Viewer.volumeState?.ui?.root.remove();
      Viewer.volumeState = null;
      if (hadState) Viewer.updateEditorToolbarState?.();
    },

    isVolumeActive() {
      return Boolean(Viewer.volumeState?.ui);
    },

    // Its toolbar button pressed: shown - on phones, open (not its icon).
    isVolumePanelVisible() {
      const state = Viewer.volumeState;
      return Boolean(state?.ui && !state.hidden && !(isPhone() && isToolPanelMinimized(state.ui.root)));
    },

    toggleVolumePanel() {
      const state = Viewer.volumeState;
      if (!state?.ui) return;
      // Phones: the modal window opens (from its icon, or closed), or folds
      // back to its icon.
      if (isPhone()) {
        const open = !state.hidden && !isToolPanelMinimized(state.ui.root);
        state.hidden = false;
        state.collapsed = false;
        Viewer.syncVolumePanel();
        setToolPanelMinimized(state.ui.root, open);
        Viewer.updateEditorToolbarState?.();
        return;
      }
      state.hidden = !state.hidden;
      if (!state.hidden) state.collapsed = false;
      Viewer.syncVolumePanel();
      Viewer.updateEditorToolbarState?.();
    },

    // Changes the settings (mesh.userData.volume) and redraws.
    updateVolumeSettings(change, { rebuild = false } = {}) {
      const state = Viewer.volumeState;
      if (!state?.api) return;
      change(state.mesh.userData.volume);
      state.api.applyVolumeSettings(state.root);
      if (rebuild) Viewer.buildVolumePanelBody();
      else Viewer.syncVolumePanel();
    },

    // ---- manifests (AIM3DViewer.volume) and shared sessions ----

    // The stack shown and its rendering: the mode, the isosurface, density,
    // brightness, sampling and each channel's on, colour and window.
    getVolumeForExport() {
      const settings = Viewer.volumeState?.api ? Viewer.volumeState.mesh.userData.volume : null;
      if (!settings) return undefined;
      const round = (value) => (typeof value === "number" ? Math.round(value * 1e5) / 1e5 : value);
      const frames = Viewer.volumeState.api.volumeFrames?.(Viewer.volumeState.root);
      return {
        seriesIndex: settings.seriesIndex,
        ...(frames ? { frame: frames.frame } : {}),
        ...Object.fromEntries(VOLUME_KEYS.map((key) => [key, round(settings[key])])),
        channels: (settings.channels || []).map(({ name: _name, ...channel }) => (
          Object.fromEntries(Object.entries(channel).map(([key, value]) => [key, round(value)]))
        )),
      };
    },

    // Over the volume's settings: those given, each of the kind it has
    // (from a manifest or another viewer); another stack first when named.
    apply3IFManifestVolume(value) {
      const state = Viewer.volumeState;
      if (!state || !value || typeof value !== "object") return false;
      if (!state.api) {
        state.pending = value;
        return true;
      }
      const merge = (settings) => {
        const { mode, ...numbers } = sameKind(value, Object.fromEntries(VOLUME_KEYS.map((key) => [key, settings[key]])));
        Object.assign(settings, numbers, VOLUME_MODES.includes(mode) ? { mode } : {});
        (Array.isArray(value.channels) ? value.channels : []).forEach((channel, index) => {
          const own = settings.channels?.[index];
          if (!own) return;
          const { name: _name, ...like } = own;
          const given = sameKind(channel, like);
          if (given.color !== undefined && !/^#[0-9a-f]{6}$/i.test(given.color)) delete given.color;
          Object.assign(own, given);
        });
      };
      const apply = () => {
        if (Viewer.volumeState !== state) return;
        Viewer.updateVolumeSettings(merge, { rebuild: true });
        // A time point of a series (OME-Zarr t).
        if (Number.isInteger(value.frame) && value.frame > 0) Viewer.showVolumeFrame(value.frame);
      };
      const index = value.seriesIndex;
      if (Number.isInteger(index) && index >= 0 && index !== state.mesh.userData.volume.seriesIndex) {
        Promise.resolve(Viewer.showVolumeSeries(index)).then(apply);
      } else apply();
      return true;
    },

    // Time point `frame` of the series shown (from 0). Asked again while
    // one is read, the last asked is read next.
    async showVolumeFrame(frame) {
      const state = Viewer.volumeState;
      if (!state?.api?.volumeFrames?.(state.root)) return;
      state.wantedFrame = frame;
      if (state.frameLoading) return state.frameLoading;
      state.frameLoading = (async () => {
        try {
          while (state.wantedFrame !== undefined && Viewer.volumeState === state) {
            const next = state.wantedFrame;
            state.wantedFrame = undefined;
            await state.api.loadVolumeFrame(state.root, next);
            Viewer.syncVolumeFrame();
          }
        } catch (error) {
          console.error("Could not load the time point", error);
          toastHelper("volumeSeriesError", "error");
          Viewer.stopVolumePlay();
        } finally {
          state.frameLoading = null;
        }
      })();
      return state.frameLoading;
    },

    // Plays the time points over and over (a time point a quarter of a
    // second at least, longer while one is read); again: stops.
    toggleVolumePlay() {
      const state = Viewer.volumeState;
      const frames = state?.api?.volumeFrames?.(state.root);
      if (!frames) return;
      if (state.playing) {
        Viewer.stopVolumePlay();
        return;
      }
      state.playing = true;
      const step = async () => {
        if (!state.playing || Viewer.volumeState !== state) return;
        const started = performance.now();
        const now = state.api.volumeFrames(state.root);
        await Viewer.showVolumeFrame((now.frame + 1) % now.frames);
        state.playTimer = setTimeout(step, Math.max(0, 250 - (performance.now() - started)));
      };
      Viewer.syncVolumeFrame();
      step();
    },

    stopVolumePlay() {
      const state = Viewer.volumeState;
      if (!state) return;
      state.playing = false;
      clearTimeout(state.playTimer);
      Viewer.syncVolumeFrame();
    },

    // The time slider, its number and the play button as the frame shown.
    syncVolumeFrame() {
      const state = Viewer.volumeState;
      const ui = state?.ui?.frame;
      const frames = state?.api?.volumeFrames?.(state.root);
      if (!ui || !frames) return;
      if (document.activeElement !== ui.slider) {
        ui.slider.value = String(frames.frame);
        fillRange(ui.slider);
      }
      ui.value.textContent = `${frames.frame + 1} / ${frames.frames}`;
      const label = state.playing ? t("volume.pause", "Pause") : t("volume.play", "Play the time points");
      ui.play.textContent = state.playing ? "❚❚" : "▶";
      ui.play.title = label;
      ui.play.setAttribute("aria-label", label);
      ui.play.setAttribute("aria-pressed", state.playing ? "true" : "false");
    },

    async showVolumeSeries(index) {
      const state = Viewer.volumeState;
      if (!state?.api || state.loading) return;
      state.loading = true;
      Viewer.syncVolumePanel();
      try {
        await state.api.loadVolumeSeries(state.root, index);
      } catch (error) {
        console.error("Could not load the image stack", error);
        toastHelper("volumeSeriesError", "error");
      } finally {
        state.loading = false;
        if (Viewer.volumeState === state) Viewer.buildVolumePanelBody();
      }
    },

    createVolumePanel() {
      const state = Viewer.volumeState;
      const stack = getViewerSideStack();
      if (!state || !stack || core.PRESENTATION_MODE || Viewer.urlOptions?.hideUi === true) return;

      const root = document.createElement("section");
      root.id = "viewerVolumePanel";
      root.className = "viewer-pointcloud-panel viewer-volume-panel";
      ["pointerdown", "pointerup", "wheel", "keydown"].forEach((type) => {
        root.addEventListener(type, (event) => event.stopPropagation());
      });

      const header = document.createElement("div");
      header.className = "viewer-pointcloud-panel_header";
      const title = document.createElement("strong");
      const collapse = document.createElement("button");
      collapse.type = "button";
      collapse.className = "viewer-pointcloud-panel_collapse";
      collapse.addEventListener("click", () => {
        state.collapsed = !state.collapsed;
        Viewer.syncVolumePanel();
      });
      header.append(title, collapse);
      attachToolPanelChrome(root, header, {
        icon: PANEL_ICONS.volume,
        label: () => t("volume.title", "Volume"),
        modal: isPhone,
        onClose: () => Viewer.closeVolumePanel(),
      });

      const body = document.createElement("div");
      body.className = "viewer-pointcloud-panel_body";
      root.append(header, body);
      stack.appendChild(root);
      state.ui = { root, title, collapse, body, labels: [] };
      Viewer.buildVolumePanelBody();
      if (isPhone()) setToolPanelMinimized(root, true, { focus: false });
      // Minimized or restored from its icon, its backdrop or Escape too.
      new MutationObserver(() => Viewer.updateEditorToolbarState?.()).observe(root, { attributes: true, attributeFilter: ["class"] });
    },

    // Its close button: gone until the toolbar's volume button.
    closeVolumePanel() {
      const state = Viewer.volumeState;
      if (!state?.ui) return;
      state.hidden = true;
      Viewer.syncVolumePanel();
      Viewer.updateEditorToolbarState?.();
    },

    // The controls, built again when the stack or the rendering changes
    // (they differ per mode and per number of channels).
    buildVolumePanelBody() {
      const state = Viewer.volumeState;
      const ui = state?.ui;
      if (!ui) return;
      const settings = state.mesh.userData.volume;
      const { manifest } = settings;
      const series = manifest.series[settings.seriesIndex];
      ui.body.replaceChildren();
      // [label element, () => text] pairs, refreshed by syncVolumePanel().
      ui.labels = [];
      ui.colors = [];

      const row = (text, control, parent = ui.body) => {
        const element = document.createElement("label");
        element.className = "viewer-pointcloud-panel_row";
        const label = document.createElement("span");
        element.append(label, control);
        parent.appendChild(element);
        ui.labels.push([label, text]);
        return element;
      };
      const select = (values, current, labelOf, onChange) => {
        const element = document.createElement("select");
        values.forEach((value) => element.appendChild(new Option(labelOf(value), String(value))));
        element.value = String(current);
        element.addEventListener("change", () => onChange(element.value));
        return element;
      };
      const slider = (value, onInput) => {
        const element = document.createElement("input");
        element.type = "range";
        element.min = "0";
        element.max = "100";
        element.value = String(Math.round(value));
        element.addEventListener("input", () => onInput(Number(element.value)));
        return filledRange(element);
      };

      if (manifest.series.length > 1) {
        const seriesSelect = select(
          manifest.series.map((_s, i) => i),
          settings.seriesIndex,
          (i) => `${manifest.series[i].name} (${manifest.series[i].dims.join("×")})`,
          (value) => Viewer.showVolumeSeries(Number(value)),
        );
        seriesSelect.disabled = state.loading;
        row(() => t("volume.series", "Image stack"), seriesSelect);
      }

      // The time points of a series read one at a time (OME-Zarr t).
      const frames = state.api.volumeFrames?.(state.root);
      ui.frame = null;
      if (frames) {
        const line = document.createElement("span");
        line.className = "viewer-volume-panel_frame";
        const frameSlider = filledRange(Object.assign(document.createElement("input"), { type: "range", min: "0", max: String(frames.frames - 1), step: "1", value: String(frames.frame) }));
        frameSlider.addEventListener("input", () => Viewer.showVolumeFrame(Number(frameSlider.value)));
        const value = document.createElement("output");
        const play = document.createElement("button");
        play.type = "button";
        play.className = "viewer-volume-panel_play";
        play.addEventListener("click", (event) => {
          event.preventDefault();
          Viewer.toggleVolumePlay();
        });
        line.append(play, frameSlider, value);
        row(() => t("volume.frame", "Time point"), line);
        ui.labels.push([frameSlider, () => t("volume.frame", "Time point")]);
        ui.frame = { slider: frameSlider, value, play };
      }

      row(() => t("volume.mode", "Rendering"), select(
        state.api.VOLUME_MODES,
        settings.mode,
        (mode) => t(`volume.modes.${mode}`, mode),
        (mode) => Viewer.updateVolumeSettings((s) => { s.mode = mode; }, { rebuild: true }),
      ));

      settings.channels.forEach((channel, index) => {
        const group = document.createElement("div");
        group.className = "viewer-volume-panel_channel";
        const head = document.createElement("div");
        head.className = "viewer-volume-panel_channel-head";
        const on = document.createElement("input");
        on.type = "checkbox";
        on.checked = channel.on;
        on.addEventListener("change", () => Viewer.updateVolumeSettings((s) => { s.channels[index].on = on.checked; }));
        const name = document.createElement("span");
        name.textContent = channel.name;
        name.title = channel.name;
        const color = document.createElement("input");
        color.type = "color";
        // The colour drawn: a default white one follows the background
        // (volume.js shownChannelColor) until a colour is picked here.
        color.value = state.api.shownChannelColor(channel);
        color.addEventListener("input", () => Viewer.updateVolumeSettings((s) => {
          s.channels[index].color = color.value;
          s.channels[index].auto = false;
        }));
        ui.colors.push([color, channel]);
        head.append(on, name, color);
        ui.labels.push([on, () => t("volume.channelShown", "Show channel")]);
        ui.labels.push([color, () => t("volume.channelColor", "Channel colour")]);
        group.appendChild(head);
        // In the channel's unit when it has one (CT: HU), else in percent.
        const meta = series.channels[index] || {};
        const inUnits = Boolean(meta.unit) && Array.isArray(meta.range);
        const toUnits = (fraction) => meta.range[0] + fraction * (meta.range[1] - meta.range[0]);
        const level = (fraction) => (inUnits ? `${Math.round(toUnits(fraction))} ${meta.unit}` : percent(fraction));
        const windows = [
          ...(meta.windows || []).map((w, i) => ({ ...w, id: `file-${i}` })),
          ...(meta.unit === "HU" ? CT_WINDOWS : []),
        ];
        if (windows.length && inUnits) {
          const fraction = (value) => Math.min(1, Math.max(0, (value - meta.range[0]) / (meta.range[1] - meta.range[0])));
          const choice = select(
            ["", ...windows.map((w) => w.id), "full"],
            channel.window || "",
            (id) => {
              if (!id) return "–";
              if (id === "full") return t("volume.windows.full", "Full range");
              const w = windows.find((item) => item.id === id);
              const label = id.startsWith("file-") ? w.name : t(`volume.windows.${id}`, id);
              return `${label} (${w.center} / ${w.width})`;
            },
            (id) => Viewer.updateVolumeSettings((s) => {
              const target = s.channels[index];
              target.window = id;
              if (id === "full") {
                target.low = 0;
                target.high = 1;
              } else if (id) {
                const w = windows.find((item) => item.id === id);
                target.low = fraction(w.center - w.width / 2);
                target.high = Math.max(fraction(w.center + w.width / 2), target.low + 0.004);
              }
            }, { rebuild: true }),
          );
          row(() => t("volume.window", "Window (centre / width)"), choice, group);
        }
        row(
          () => t("volume.low", { value: level(Viewer.volumeState.mesh.userData.volume.channels[index].low) }, "Black below {value}"),
          slider(channel.low * 100, (value) => Viewer.updateVolumeSettings((s) => {
            s.channels[index].low = value / 100;
            s.channels[index].window = "";
          })),
          group,
        );
        row(
          () => t("volume.high", { value: level(Viewer.volumeState.mesh.userData.volume.channels[index].high) }, "Full above {value}"),
          slider(channel.high * 100, (value) => Viewer.updateVolumeSettings((s) => {
            s.channels[index].high = Math.max(value / 100, 0.01);
            s.channels[index].window = "";
          })),
          group,
        );
        ui.body.appendChild(group);
      });

      // The threshold in the surface channel's unit (CT: HU), else in percent.
      const isoLevel = () => {
        const current = Viewer.volumeState.mesh.userData.volume;
        const channel = current.channels[current.isoChannel];
        const meta = series.channels[current.isoChannel] || {};
        if (!meta.unit || !Array.isArray(meta.range) || !channel) return percent(current.iso);
        const fraction = channel.low + current.iso * (channel.high - channel.low);
        return `${Math.round(meta.range[0] + fraction * (meta.range[1] - meta.range[0]))} ${meta.unit}`;
      };
      if (settings.mode === "iso") {
        if (settings.channels.length > 1) {
          row(() => t("volume.isoChannel", "Surface of"), select(
            settings.channels.map((_c, i) => i),
            settings.isoChannel,
            (i) => settings.channels[i].name,
            (value) => Viewer.updateVolumeSettings((s) => { s.isoChannel = Number(value); }),
          ));
        }
        row(
          () => t("volume.iso", { value: isoLevel() }, "Threshold {value}"),
          slider(settings.iso * 100, (value) => Viewer.updateVolumeSettings((s) => { s.iso = Math.max(value / 100, 0.01); })),
        );
      }
      if (settings.mode === "dvr") {
        row(
          () => t("volume.density", { value: Viewer.volumeState.mesh.userData.volume.density.toPrecision(2) }, "Density {value}"),
          slider(densityToSlider(settings.density), (value) => Viewer.updateVolumeSettings((s) => { s.density = sliderToDensity(value); })),
        );
      }
      row(
        () => t("volume.brightness", { value: percent(Viewer.volumeState.mesh.userData.volume.brightness) }, "Brightness {value}"),
        slider(settings.brightness * 25, (value) => Viewer.updateVolumeSettings((s) => { s.brightness = Math.max(value / 25, 0.04); })),
      );
      row(() => t("volume.sampling", "Quality"), select(
        // A manifest's own value (e.g. 1.5) among the panel's.
        [...new Set([...SAMPLING, settings.sampling])].sort((a, b) => a - b),
        settings.sampling,
        (value) => t(`volume.samplings.${value}`, `×${value}`),
        (value) => Viewer.updateVolumeSettings((s) => { s.sampling = Number(value); }),
      ));
      // A switch before its label, as the section panel's.
      const toggle = (text, checked, onChange) => {
        const element = document.createElement("label");
        element.className = "viewer-pointcloud-panel_row viewer-clipping-panel_option";
        const input = document.createElement("input");
        input.type = "checkbox";
        input.setAttribute("role", "switch");
        input.checked = checked;
        input.addEventListener("change", () => onChange(input.checked));
        const label = document.createElement("span");
        element.append(input, label);
        ui.body.appendChild(element);
        ui.labels.push([label, text]);
        return input;
      };
      // The light and edges of the translucent and surface modes.
      if (settings.mode !== "mip") {
        toggle(() => t("volume.shade", "Shading"), settings.shade !== false, (on) => Viewer.updateVolumeSettings((s) => { s.shade = on; }));
      }
      // Dark behind the volume while it is shown, when no background was set.
      toggle(() => t("volume.backdrop", "Dark background"), settings.backdrop !== false, (on) => Viewer.updateVolumeSettings((s) => { s.backdrop = on; }));

      const summary = document.createElement("dl");
      summary.className = "viewer-volume-panel_summary";
      const fact = (term, value) => {
        if (value === undefined || value === null || value === "") return;
        const dt = document.createElement("dt");
        const dd = document.createElement("dd");
        dd.textContent = value;
        summary.append(dt, dd);
        ui.labels.push([dt, term]);
      };
      // Micrometres, millimetres from 1 mm on (CT, MRI).
      const length = (value) => {
        const unit = series.unit || "µm";
        if (unit === "µm" && value >= 1000) return `${Number((value / 1000).toPrecision(3))} mm`;
        // Electron microscopy (MRC): nanometres, and ångströms below one.
        if (unit === "µm" && value > 0 && value < 0.001) return `${Number((value * 1e4).toPrecision(3))} Å`;
        if (unit === "µm" && value > 0 && value < 0.1) return `${Number((value * 1000).toPrecision(3))} nm`;
        return `${Number(value.toPrecision(3))} ${unit}`;
      };
      const [nx, ny, nz] = series.dims;
      const reduced = series.sourceDims && series.sourceDims.join() !== series.dims.join();
      fact(() => t("volume.voxels", "Voxels"), `${nx}×${ny}×${nz}${reduced ? ` (${series.sourceDims.join("×")})` : ""}`);
      fact(() => t("volume.voxelSize", "Voxel size"), series.voxelSize.map(length).join(" × "));
      fact(() => t("volume.size", "Size"), series.voxelSize.map((v, i) => length(v * series.dims[i])).join(" × "));
      const acquisition = series.acquisition || {};
      fact(() => t("volume.modality", "Modality"), acquisition.modality);
      fact(() => t("volume.bodyPart", "Body part"), acquisition.bodyPart);
      fact(() => t("volume.objective", "Objective"), acquisition.objective);
      fact(() => t("volume.microscope", "Instrument"), [acquisition.system, acquisition.stand].filter(Boolean).join(", "));
      fact(() => t("volume.lasers", "Lasers"), acquisition.laserLinesNm?.map((nm) => `${nm} nm`).join(", "));
      fact(() => t("volume.acquired", "Acquired"), acquisition.acquired ? new Date(acquisition.acquired).toLocaleString() : "");
      if (series.frames > 1 && !frames) fact(() => t("volume.frames", "Time points"), t("volume.firstFrame", { total: series.frames }, "first of {total}"));
      if (manifest.skipped?.length) fact(() => t("volume.skipped", "Not shown"), manifest.skipped.map((s) => s.name).join(", "));
      ui.body.appendChild(summary);
      Viewer.syncVolumePanel();
      Viewer.syncVolumeFrame();
    },

    syncVolumePanel() {
      const state = Viewer.volumeState;
      const ui = state?.ui;
      if (!ui) return;
      const title = t("volume.title", "Volume");
      ui.root.setAttribute("aria-label", title);
      ui.title.textContent = state.loading ? t("volume.loading", "Loading the stack…") : title;
      ui.root.hidden = state.hidden;
      // A modal window (phones) has no folding of its own: its icon is that.
      ui.body.hidden = state.collapsed && !isPhone();
      ui.collapse.textContent = state.collapsed ? "+" : "–";
      const collapseLabel = state.collapsed ? t("volume.expand", "Show settings") : t("volume.collapse", "Hide settings");
      ui.collapse.title = collapseLabel;
      ui.collapse.setAttribute("aria-label", collapseLabel);
      ui.collapse.setAttribute("aria-expanded", state.collapsed ? "false" : "true");
      ui.labels.forEach(([element, text]) => {
        if (element instanceof HTMLInputElement) element.setAttribute("aria-label", text());
        else element.textContent = text();
      });
      (ui.colors || []).forEach(([input, channel]) => {
        if (channel.auto && document.activeElement !== input) input.value = state.api.shownChannelColor(channel);
      });
    },
  });
}
