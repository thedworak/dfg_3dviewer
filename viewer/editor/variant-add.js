import { core } from "../core.js";
import THREE from "../init.js";
import { t } from "../i18n-utils.js";
import { loadGLTFObject } from "../loaders.js";
import { refreshModelHierarchyAndStats } from "../metadata.js";
import { certaintyText } from "../manifesto/certainty-scale.js";
import { toastHelper } from "../viewer-utils.js";

// A reconstruction variant added from a file: another model (GLB, or a
// glTF with everything inside it) of a part of the model shown - a second
// roof, a lost tower - offered in the variants panel (editor/compare.js)
// next to the model as it is, and kept by Save as .one4d (one/one-export.js)
// as a part of the container named by a variant (`variants`, docs/
// one-format.md), read only when that variant is shown.
//
// The file is in the model's own coordinates: it goes under the model's
// root as `one-<id>`, the name the container's part will have, so a
// variant saved and opened again is found by the same name.
//
// The first variant added also makes the model's own variant: the objects
// of the model it replaces (none: the new one is an addition), shown
// whenever it is.

const ACCEPT = ".glb,.gltf";
// Named objects offered as what a variant replaces.
const MAX_CANDIDATES = 80;
const MAX_DEPTH = 6;

function slug(text) {
  const value = String(text || "").normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
  return value || "variant";
}

function pickFile() {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ACCEPT;
    input.style.display = "none";
    input.addEventListener("change", () => {
      resolve(input.files?.[0] || null);
      input.remove();
    }, { once: true });
    input.addEventListener("cancel", () => {
      resolve(null);
      input.remove();
    }, { once: true });
    document.body.appendChild(input);
    input.click();
  });
}

export function attachVariantAdd(Viewer) {
  Object.assign(Viewer, {
    // [{ id, label, fileName, data, object }]: the variants' models added
    // in this session, for Save as .one4d.
    addedVariantParts: [],

    // The model's root the variants go under.
    variantModelRoot() {
      const roots = Viewer.variantsRoots?.length ? Viewer.variantsRoots : (Array.isArray(core.mainObject) ? core.mainObject : [core.mainObject]);
      return roots.flat().find((root) => root?.isObject3D) || null;
    },

    // A variant can be added to a model shown, outside a presentation.
    canAddVariant() {
      return core.PRESENTATION_MODE !== true && Boolean(Viewer.variantModelRoot()) && window.viewer?.modelLoaded === true;
    },

    // The model's named objects a new variant may replace, outermost first,
    // with their depth: [{ name, depth }]. The variants' own models and the
    // primitives three.js splits a node into are left out.
    getVariantReplaceCandidates() {
      const root = Viewer.variantModelRoot();
      if (!root) return [];
      const added = new Set(Viewer.addedVariantParts.map((part) => part.object));
      const found = [];
      const seen = new Set();
      const walk = (node, depth) => {
        if (found.length >= MAX_CANDIDATES || depth > MAX_DEPTH || added.has(node)) return;
        if (node.userData?.isPickingOverlay || node.userData?.isCertaintyOverlay) return;
        const split = node.parent?.name && new RegExp(`^${node.parent.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}_\\d+$`).test(node.name);
        const listed = node !== root && node.name && !split && !seen.has(node.name);
        if (listed) {
          seen.add(node.name);
          found.push({ name: node.name, depth });
        }
        node.children.forEach((child) => walk(child, depth + (listed ? 1 : 0)));
      };
      walk(root, 0);
      return found;
    },

    // File picker, then the form, then the variant.
    async addVariantFromFile() {
      if (!Viewer.canAddVariant()) {
        toastHelper("variantAddNoModel", "warning");
        return null;
      }
      const file = await pickFile();
      if (!file) return null;
      const options = await Viewer.openVariantAddDialog({ fileName: file.name });
      if (!options) return null;
      return Viewer.addVariant({ ...options, data: new Uint8Array(await file.arrayBuffer()), fileName: file.name });
    },

    // `data`: the GLB/glTF bytes; `label`; `replaces`: names of the model's
    // objects the model's own variant has (when there is no variant yet);
    // `originalLabel`: its name; `certainty`: the new variant's value on
    // the scale, or null. Resolves to the new variant's id.
    async addVariant({ data, fileName = "variant.glb", label = "", replaces = [], originalLabel = "", certainty = null }) {
      const root = Viewer.variantModelRoot();
      if (!root) throw new Error("No model to add a variant to");
      let object;
      try {
        object = await loadGLTFObject(data);
      } catch (error) {
        toastHelper("variantAddError", "error", { reason: error.message });
        throw error;
      }
      const name = label.trim() || fileName.replace(/\.[^.]+$/, "");
      const taken = new Set([
        ...(Viewer.variantsState?.items || []).map((item) => item.id),
        ...(core.oneContainer?.manifest?.parts || []).map((part) => part?.id),
        ...Viewer.addedVariantParts.map((part) => part.id),
        // The model's own part when saved (one/one-export.js) and its variant.
        "model",
        "original",
      ]);
      let id = slug(name);
      for (let n = 2; taken.has(id); n += 1) id = `${slug(name)}-${n}`;

      const holder = new THREE.Group();
      holder.name = `one-${id}`;
      holder.userData.addedVariant = id;
      holder.add(object);
      root.add(holder);
      root.updateMatrixWorld(true);
      Viewer.addedVariantParts.push({ id, label: name, fileName, data, object: holder });

      const item = { id, label: name, nodes: [holder.name], ...(Number.isFinite(certainty) ? { certainty } : {}) };
      const current = Viewer.getVariantsForExport?.();
      const config = current?.items?.length
        ? { ...current, items: [...current.items, item] }
        : {
          items: [
            { id: "original", label: originalLabel.trim() || t("variantAdd.originalDefault", "As modelled"), nodes: replaces },
            item,
          ],
        };
      config.active = id;
      Viewer.apply3IFManifestVariants(config, Viewer.compareManifestConfig);
      Viewer.setActiveVariant(id);
      refreshModelHierarchyAndStats(root);
      if (Viewer.certaintyView) Viewer.applyCertaintyView?.();
      Viewer.updateEditorToolbarState?.();
      toastHelper("variantAdded", "success", { name });
      return id;
    },

    // After the model's root was replaced (a finer level of detail, the full
    // model after its preview): the added variants' models go under the new
    // root (from setupVariants).
    reattachAddedVariants(roots) {
      const root = roots.find((item) => item?.isObject3D);
      if (!root) return;
      Viewer.addedVariantParts.forEach(({ object }) => {
        let inside = false;
        for (let node = object.parent; node; node = node.parent) if (roots.includes(node)) inside = true;
        if (!inside) {
          root.add(object);
          root.updateMatrixWorld(true);
        }
      });
    },

    // A new model: the variants added to the last one go.
    disposeAddedVariants() {
      Viewer.addedVariantParts.forEach(({ object }) => {
        object.removeFromParent();
        Viewer.disposeObjectResources?.(object);
      });
      Viewer.addedVariantParts = [];
    },

    getAddedVariantParts() {
      return Viewer.addedVariantParts.map(({ id, label, fileName, data }) => ({ id, label, fileName, data }));
    },

    // The form: the variant's name, what of the model it replaces (the first
    // variant only), its level of certainty. Resolves to the options for
    // addVariant, or null.
    openVariantAddDialog({ fileName = "" } = {}) {
      return new Promise((resolve) => {
        const first = !Viewer.variantsState;
        const backdrop = document.createElement("div");
        backdrop.className = "viewer-confirm-backdrop model-metadata-backdrop";
        const dialog = document.createElement("form");
        dialog.className = "viewer-confirm model-metadata-dialog variant-add-dialog";
        dialog.setAttribute("role", "dialog");
        dialog.setAttribute("aria-modal", "true");
        dialog.setAttribute("aria-labelledby", "variantAddTitle");

        const heading = document.createElement("h2");
        heading.id = "variantAddTitle";
        heading.className = "model-metadata-title";
        heading.textContent = t("variantAdd.title", "Add a reconstruction variant");
        const intro = document.createElement("p");
        intro.className = "model-metadata-intro";
        intro.textContent = t("variantAdd.intro", { file: fileName }, "{file}, in the model's coordinates, shown instead of what it replaces. Save as .one4d to keep it.");

        const grid = document.createElement("div");
        grid.className = "model-metadata-grid";
        const field = (labelText, control, { wide = true, hint = "" } = {}) => {
          const wrapper = document.createElement("label");
          wrapper.className = `model-metadata-field${wide ? " model-metadata-field--wide" : ""}`;
          const caption = document.createElement("span");
          caption.className = "model-metadata-label";
          caption.textContent = labelText;
          wrapper.append(caption, control);
          if (hint) {
            const note = document.createElement("span");
            note.className = "model-metadata-hint";
            note.textContent = hint;
            wrapper.appendChild(note);
          }
          grid.appendChild(wrapper);
          return control;
        };
        const textInput = (value) => {
          const input = document.createElement("input");
          input.type = "text";
          input.maxLength = 120;
          input.autocomplete = "off";
          input.value = value;
          return input;
        };
        const nameInput = field(t("variantAdd.name", "Name of this variant"), textInput(fileName.replace(/\.[^.]+$/, "")));
        nameInput.name = "label";
        const levels = Viewer.certaintyScale?.levels || [];
        const certaintySelect = document.createElement("select");
        certaintySelect.name = "certainty";
        certaintySelect.appendChild(new Option(t("variantAdd.certaintyNone", "Not assessed"), ""));
        levels.forEach((level) => {
          const label = certaintyText(level.label, core.currentLanguage || "en");
          certaintySelect.appendChild(new Option([level.code, level.symbol, label].filter(Boolean).join(" "), String(level.value)));
        });
        if (levels.length) field(t("variantAdd.certainty", "Level of certainty"), certaintySelect, { wide: false });

        let originalInput = null;
        const boxes = [];
        if (first) {
          originalInput = field(
            t("variantAdd.original", "Name of the model as it is"),
            textInput(t("variantAdd.originalDefault", "As modelled")),
            { wide: false },
          );
          originalInput.name = "originalLabel";
          const fieldset = document.createElement("fieldset");
          fieldset.className = "model-metadata-field model-metadata-field--wide variant-add-replaces";
          const legend = document.createElement("legend");
          legend.className = "model-metadata-label";
          legend.textContent = t("variantAdd.replaces", "What it replaces in the model");
          const hint = document.createElement("span");
          hint.className = "model-metadata-hint";
          hint.textContent = t("variantAdd.replacesHint", "Shown with the model as it is, hidden with this variant. Nothing ticked: the variant is an addition.");
          const list = document.createElement("div");
          list.className = "variant-add-list";
          Viewer.getVariantReplaceCandidates().forEach(({ name, depth }) => {
            const row = document.createElement("label");
            row.className = "variant-add-node";
            row.style.paddingInlineStart = `${depth * 14}px`;
            const box = document.createElement("input");
            box.type = "checkbox";
            box.value = name;
            const caption = document.createElement("span");
            caption.textContent = name;
            row.append(box, caption);
            list.appendChild(row);
            boxes.push(box);
          });
          fieldset.append(legend, hint, list);
          grid.appendChild(fieldset);
        }

        const actions = document.createElement("div");
        actions.className = "viewer-confirm-actions";
        const cancel = document.createElement("button");
        cancel.type = "button";
        cancel.className = "viewer-confirm-cancel";
        cancel.textContent = t("modelMetadata.cancel", "Cancel");
        const submit = document.createElement("button");
        submit.type = "submit";
        submit.className = "viewer-confirm-ok";
        submit.textContent = t("variantAdd.add", "Add variant");
        actions.append(cancel, submit);
        dialog.append(heading, intro, grid, actions);
        backdrop.appendChild(dialog);

        const finish = (value) => {
          document.removeEventListener("keydown", onKey, true);
          backdrop.remove();
          resolve(value);
        };
        const onKey = (event) => {
          if (event.key !== "Escape") return;
          event.preventDefault();
          event.stopPropagation();
          finish(null);
        };
        document.addEventListener("keydown", onKey, true);
        cancel.addEventListener("click", () => finish(null));
        backdrop.addEventListener("pointerdown", (event) => event.stopPropagation());
        dialog.addEventListener("submit", (event) => {
          event.preventDefault();
          const value = certaintySelect.value === "" ? null : Number(certaintySelect.value);
          finish({
            label: nameInput.value.trim(),
            originalLabel: originalInput?.value.trim() || "",
            replaces: boxes.filter((box) => box.checked).map((box) => box.value),
            certainty: Number.isFinite(value) ? value : null,
          });
        });
        core.container.appendChild(backdrop);
        nameInput.focus();
        nameInput.select();
      });
    },
  });
}
