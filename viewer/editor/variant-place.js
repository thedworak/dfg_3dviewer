import { TransformControls } from "three/examples/jsm/controls/TransformControls.js";
import { core } from "../core.js";
import THREE from "../init.js";
import { t } from "../i18n-utils.js";
import { getViewerSideStack } from "../ui/side-stack.js";

// Placing a variant added from a file (editor/variant-add.js) on the model:
// a model made elsewhere is seldom in the model's coordinates - another
// origin, centimetres instead of metres. Its holder (`one-<id>`) gets a
// transform of its own, kept by Save as .one4d as the part's `transform`.
//
// - fitVariant(id): onto what it replaces - its footprint (the horizontal
//   extent, the larger side) to theirs, uniformly, its base centre on
//   theirs; the height follows, a lower roof stays lower;
// - placeVariant(id): a panel and a gizmo of its own (not the model's
//   transform tool, whose changes go to the model's scale) to move, turn
//   and scale it, a scale typed or picked by the file's units, fit, reset.

// The file's units, the model taken to be in metres.
const UNITS = [
  ["m", 1],
  ["cm", 0.01],
  ["mm", 0.001],
  ["in", 0.0254],
  ["ft", 0.3048],
];

const worldBox = (objects) => {
  const box = new THREE.Box3();
  objects.forEach((object) => {
    object.updateWorldMatrix(true, true);
    box.union(new THREE.Box3().setFromObject(object, true));
  });
  return box;
};

const baseCentre = (box) => new THREE.Vector3((box.min.x + box.max.x) / 2, box.min.y, (box.min.z + box.max.z) / 2);

export function attachVariantPlace(Viewer) {
  const part = (id) => Viewer.addedVariantParts.find((item) => item.id === id) || null;

  // The model's objects a variant is fitted to: those it replaces (the
  // model's own variant's, or those of the variant shown when it was added),
  // found by name under the model's root, the variants' own models left out.
  const fitTargets = (record) => {
    const root = Viewer.variantModelRoot();
    if (!root || !record?.replaces?.length) return [];
    const names = new Set(record.replaces);
    const added = new Set(Viewer.addedVariantParts.map((item) => item.object));
    const found = [];
    const walk = (node) => {
      if (added.has(node)) return;
      if (names.has(node.name)) {
        found.push(node);
        return;
      }
      node.children.forEach(walk);
    };
    walk(root);
    return found;
  };

  const changed = (record) => {
    record.object.updateMatrixWorld(true);
    Viewer.syncVariantPlacePanel?.();
    Viewer.render?.();
  };

  Object.assign(Viewer, {
    isAddedVariant(id) {
      return Boolean(part(id));
    },

    canFitVariant(id) {
      const record = part(id);
      return Boolean(record) && !worldBox(fitTargets(record)).isEmpty();
    },

    // Onto what it replaces; false when there is nothing to fit to.
    fitVariant(id) {
      const record = part(id);
      if (!record) return false;
      const target = worldBox(fitTargets(record));
      const holder = record.object;
      const source = worldBox([holder]);
      if (target.isEmpty() || source.isEmpty()) return false;
      const targetSize = target.getSize(new THREE.Vector3());
      const sourceSize = source.getSize(new THREE.Vector3());
      const across = Math.max(sourceSize.x, sourceSize.z);
      const wanted = Math.max(targetSize.x, targetSize.z);
      const scale = across > 0 && wanted > 0 ? wanted / across : 1;
      // In the world: about the variant's base centre, onto theirs.
      const from = baseCentre(source);
      const to = baseCentre(target);
      const change = new THREE.Matrix4().makeTranslation(to.x, to.y, to.z)
        .multiply(new THREE.Matrix4().makeScale(scale, scale, scale))
        .multiply(new THREE.Matrix4().makeTranslation(-from.x, -from.y, -from.z));
      const world = change.multiply(holder.matrixWorld);
      const local = holder.parent ? holder.parent.matrixWorld.clone().invert().multiply(world) : world;
      local.decompose(holder.position, holder.quaternion, holder.scale);
      changed(record);
      return true;
    },

    // The variant's transform as the file had it.
    resetVariantPlacement(id) {
      const record = part(id);
      if (!record) return;
      record.object.position.set(0, 0, 0);
      record.object.quaternion.identity();
      record.object.scale.set(1, 1, 1);
      changed(record);
    },

    // Its uniform scale (the larger of the three when they differ).
    setVariantScale(id, value) {
      const record = part(id);
      if (!record || !(value > 0)) return;
      record.object.scale.setScalar(value);
      changed(record);
    },

    // The holder's matrix in the model's root: the part's `transform`, or
    // null when it is where the file put it.
    getAddedVariantTransform(id) {
      const record = part(id);
      if (!record) return null;
      record.object.updateMatrix();
      return record.object.matrix.equals(new THREE.Matrix4()) ? null : record.object.matrix.toArray();
    },

    // The gizmo and its panel, on the variant (shown first).
    placeVariant(id, mode = "translate") {
      const record = part(id);
      if (!record || !core.camera || !core.renderer) return false;
      // A variant is shown first; a part added beside the model always is.
      if (!record.part && Viewer.getActiveVariant?.()?.id !== id) Viewer.setActiveVariant?.(id);
      if (!Viewer.variantGizmo) {
        const gizmo = new TransformControls(core.camera, core.renderer.domElement);
        gizmo.space = "local";
        gizmo.addEventListener("change", () => Viewer.render?.());
        gizmo.addEventListener("objectChange", () => {
          const placed = part(Viewer.variantPlacing);
          if (placed) changed(placed);
        });
        gizmo.addEventListener("dragging-changed", (event) => {
          if (core.controls) core.controls.enabled = !event.value;
        });
        core.scene.add(gizmo.getHelper());
        Viewer.variantGizmo = gizmo;
      }
      Viewer.variantPlacing = id;
      Viewer.variantGizmo.setMode(mode);
      Viewer.variantGizmo.attach(record.object);
      Viewer.openVariantPlacePanel();
      Viewer.syncVariantsPanel?.();
      Viewer.render?.();
      return true;
    },

    stopPlacingVariant() {
      Viewer.variantGizmo?.detach();
      Viewer.variantPlacing = null;
      Viewer.variantPlacePanel?.remove();
      Viewer.variantPlacePanel = null;
      Viewer.syncVariantsPanel?.();
      Viewer.render?.();
    },

    openVariantPlacePanel() {
      Viewer.variantPlacePanel?.remove();
      const el = (tag, className, text) => {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text != null) node.textContent = text;
        return node;
      };
      const panel = el("section", "viewer-variant-place");
      panel.id = "viewerVariantPlace";
      panel.setAttribute("role", "group");
      const title = el("p", "viewer-variant-place_title");
      const modes = el("div", "viewer-variant-place_modes");
      const modeButtons = [
        ["translate", t("variantPlace.move", "Move")],
        ["rotate", t("variantPlace.rotate", "Turn")],
        ["scale", t("variantPlace.scale", "Scale")],
      ].map(([mode, label]) => {
        const button = el("button", "viewer-variant-place_mode", label);
        button.type = "button";
        button.dataset.mode = mode;
        button.addEventListener("click", () => {
          Viewer.variantGizmo?.setMode(mode);
          Viewer.syncVariantPlacePanel();
        });
        modes.appendChild(button);
        return button;
      });

      const scaleRow = el("div", "viewer-variant-place_row");
      const scaleLabel = el("label", "viewer-variant-place_label");
      const scaleCaption = el("span", null, t("variantPlace.scaleValue", "Scale"));
      const scaleInput = el("input", "viewer-variant-place_scale");
      scaleInput.type = "number";
      scaleInput.min = "0";
      scaleInput.step = "any";
      scaleLabel.append(scaleCaption, scaleInput);
      const unitsLabel = el("label", "viewer-variant-place_label");
      const unitsCaption = el("span", null, t("variantPlace.units", "File in"));
      const units = el("select", "viewer-variant-place_units");
      units.appendChild(new Option("…", ""));
      UNITS.forEach(([unit, factor]) => units.appendChild(new Option(unit, String(factor))));
      units.title = t("variantPlace.unitsHint", "The file's units, the model in metres");
      unitsLabel.append(unitsCaption, units);
      scaleRow.append(scaleLabel, unitsLabel);

      const actions = el("div", "viewer-variant-place_actions");
      const fit = el("button", "viewer-variant-place_fit", t("variantPlace.fit", "Fit to what it replaces"));
      fit.type = "button";
      const reset = el("button", "viewer-variant-place_reset", t("variantPlace.reset", "As in the file"));
      reset.type = "button";
      const done = el("button", "viewer-variant-place_done", t("variantPlace.done", "Done"));
      done.type = "button";
      actions.append(fit, reset, done);
      panel.append(title, modes, scaleRow, actions);

      ["pointerdown", "pointerup", "wheel", "keydown"].forEach((type) => {
        panel.addEventListener(type, (event) => event.stopPropagation());
      });
      const id = () => Viewer.variantPlacing;
      scaleInput.addEventListener("change", () => {
        const value = Number(scaleInput.value);
        if (value > 0) Viewer.setVariantScale(id(), value);
      });
      units.addEventListener("change", () => {
        const value = Number(units.value);
        if (value > 0) Viewer.setVariantScale(id(), value);
        units.value = "";
      });
      fit.addEventListener("click", () => Viewer.fitVariant(id()));
      reset.addEventListener("click", () => Viewer.resetVariantPlacement(id()));
      done.addEventListener("click", () => Viewer.stopPlacingVariant());

      getViewerSideStack()?.append(panel);
      Viewer.variantPlacePanel = panel;
      Viewer.variantPlaceUi = { panel, title, modeButtons, scaleInput, fit };
      Viewer.syncVariantPlacePanel();
    },

    syncVariantPlacePanel() {
      const ui = Viewer.variantPlaceUi;
      const record = part(Viewer.variantPlacing);
      if (!ui || !Viewer.variantPlacePanel || !record) return;
      ui.title.textContent = t("variantPlace.title", { name: record.label }, "Placing “{name}”");
      ui.panel.setAttribute("aria-label", ui.title.textContent);
      const mode = Viewer.variantGizmo?.getMode?.() || Viewer.variantGizmo?.mode;
      ui.modeButtons.forEach((button) => {
        const on = button.dataset.mode === mode;
        button.classList.toggle("is-active", on);
        button.setAttribute("aria-pressed", on ? "true" : "false");
      });
      if (document.activeElement !== ui.scaleInput) {
        const { scale } = record.object;
        ui.scaleInput.value = String(Number(Math.max(scale.x, scale.y, scale.z).toPrecision(4)));
      }
      // A part replaces nothing: there is nothing to fit it to.
      ui.fit.hidden = Boolean(record.part);
      ui.fit.disabled = !Viewer.canFitVariant(record.id);
      ui.fit.title = ui.fit.disabled ? t("variantPlace.fitNone", "It replaces nothing: an addition stays where it is") : "";
    },
  });
}
