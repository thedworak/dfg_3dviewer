import { core } from "../core.js";
import THREE from "../init.js";
import { t } from "../i18n-utils.js";
import { loadGLTFObject } from "../loaders.js";
import { refreshModelHierarchyAndStats } from "../metadata.js";
import { certaintyText } from "../manifesto/certainty-scale.js";
import { toastHelper } from "../viewer-utils.js";
import { partSlug } from "../one/one-parts.js";
import { isOneContainer } from "../one/one-container.js";
import { attachVariantPlace } from "./variant-place.js";

// A reconstruction variant added from a file: another model (GLB, or a
// glTF with everything inside it) of a part of the model shown - a second
// roof, a lost tower - offered in the variants panel (editor/compare.js)
// next to the model as it is, and kept by Save as .one4d (one/one-export.js)
// as a part of the container named by a variant (`variants`, docs/
// one-format.md), read only when that variant is shown.
//
// The file goes under the model's root as `one-<id>`, the name the
// container's part will have, so a variant saved and opened again is found
// by the same name. Where the file puts it, fitted to what it replaces, or
// placed by hand (editor/variant-place.js): the part's `transform`.
//
// The first variant added also makes the model's own variant: the objects
// of the model it replaces (none: the new one is an addition), shown
// whenever it is.
//
// A part added from a file (addPartFromFile, the + of the File menu) is
// another model beside the one shown, shown always and replacing nothing:
// the other half of a building saved apart, a storey, the furnishings.
// It is kept with the variants' models (`part: true`), placed the same way,
// and saved as a part of no variant (`mesh/<id>.glb`).

const ACCEPT = ".glb,.gltf,.one4d";
// Named objects offered as what a variant replaces.
const MAX_CANDIDATES = 80;
const MAX_DEPTH = 6;

function slug(text) {
  const value = String(text || "").normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
  return value || "variant";
}

function pickFile({ multiple = false } = {}) {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ACCEPT;
    input.multiple = multiple;
    input.style.display = "none";
    input.addEventListener("change", () => {
      resolve(multiple ? [...(input.files || [])] : input.files?.[0] || null);
      input.remove();
    }, { once: true });
    input.addEventListener("cancel", () => {
      resolve(multiple ? [] : null);
      input.remove();
    }, { once: true });
    document.body.appendChild(input);
    input.click();
  });
}

export function attachVariantAdd(Viewer) {
  attachVariantPlace(Viewer);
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
    // the scale, or null; `fit`: fitted to what it replaces; `adjust`: the
    // placing gizmo opened on it. With variants already there: `group`, the
    // id of the group it is another hypothesis in (default: the variant
    // shown's), or `newGroup` ({ label, existingLabel }): a variant of
    // another part of the model, which `replaces` names, its own variant
    // called `originalLabel`; `existingLabel` names the group of the
    // variants without one. Resolves to the new variant's id.
    async addVariant({
      data, fileName = "variant.glb", label = "", replaces = [], originalLabel = "", certainty = null,
      fit = false, adjust = false, group = null, newGroup = null, quiet = false,
    }) {
      const root = Viewer.variantModelRoot();
      if (!root) throw new Error("No model to add a variant to");
      let object;
      try {
        if (isOneContainer(data)) {
          // Another .one4d: its mesh parts (one/one-viewer.js oneAsObject);
          // its GLB kept when it is a single part, else saved without it.
          const other = await (await import("../one/one-viewer.js")).oneAsObject(data, loadGLTFObject);
          object = other.object;
          data = other.glb;
          if (!label.trim() && other.title) label = other.title;
          if (other.glb) fileName = fileName.replace(/\.one4d$/i, ".glb");
        } else object = await loadGLTFObject(data);
      } catch (error) {
        if (!quiet) toastHelper("variantAddError", "error", { reason: error.message });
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

      taken.add(id);
      const unique = (base) => {
        let value = base;
        for (let n = 2; taken.has(value); n += 1) value = `${base}-${n}`;
        taken.add(value);
        return value;
      };

      const holder = new THREE.Group();
      holder.name = `one-${id}`;
      holder.userData.addedVariant = id;
      holder.add(object);
      root.add(holder);
      root.updateMatrixWorld(true);

      const state = Viewer.variantsState;
      const current = Viewer.getVariantsForExport?.();
      const item = { id, label: name, nodes: [holder.name], ...(Number.isFinite(certainty) ? { certainty } : {}) };
      const originalName = originalLabel.trim() || t("variantAdd.originalDefault", "As modelled");
      let config;
      // What it is fitted to: what it replaces, or what the variant shown in
      // its group shows (another hypothesis of the same thing).
      let fitTo = replaces;
      if (!current?.items?.length) {
        config = { items: [{ id: "original", label: originalName, nodes: replaces }, item] };
      } else {
        config = structuredClone(current);
        delete config.active;
        const groups = config.groups || [];
        const groupIds = new Set([...groups.map((entry) => entry.id), ...config.items.map((entry) => entry.group).filter(Boolean)]);
        const newGroupId = (text) => {
          let value = `group-${slug(text)}`;
          for (let n = 2; groupIds.has(value); n += 1) value = `group-${slug(text)}-${n}`;
          groupIds.add(value);
          return value;
        };
        if (newGroup) {
          // The variants without a group get one, if it is named.
          const existing = String(newGroup.existingLabel || "").trim();
          if (existing && config.items.some((entry) => !entry.group)) {
            const groupId = newGroupId(existing);
            groups.push({ id: groupId, label: existing });
            config.items.forEach((entry) => {
              if (!entry.group) entry.group = groupId;
            });
          }
          const groupLabel = String(newGroup.label || "").trim() || name;
          const groupId = newGroupId(groupLabel);
          groups.push({ id: groupId, label: groupLabel });
          item.group = groupId;
          config.items.push({ id: unique(`original-${slug(groupLabel)}`), label: originalName, group: groupId, nodes: replaces }, item);
        } else {
          const shownId = state?.activeByGroup?.[group ?? Viewer.getActiveVariant?.()?.group ?? ""] ?? state?.active;
          const shown = state?.items.find((entry) => entry.id === shownId);
          if (shown?.group) item.group = shown.group;
          fitTo = Viewer.addedVariantParts.find((added) => added.id === shown?.id)?.replaces || shown?.nodes || [];
          config.items.push(item);
        }
        if (groups.length) config.groups = groups;
        // The variants shown in the other groups stay.
        const groupOf = (itemId) => config.items.find((entry) => entry.id === itemId)?.group || "";
        const others = Object.values(state?.activeByGroup || {}).filter((itemId) => groupOf(itemId) !== (item.group || ""));
        config.active = [id, ...others];
      }
      Viewer.addedVariantParts.push({ id, label: name, fileName, data, object: holder, replaces: [...fitTo] });
      if (!Array.isArray(config.active)) config.active = id;
      Viewer.apply3IFManifestVariants(config, Viewer.compareManifestConfig);
      Viewer.setActiveVariant(id);
      if (fit) Viewer.fitVariant(id);
      refreshModelHierarchyAndStats(root);
      if (Viewer.certaintyView) Viewer.applyCertaintyView?.();
      Viewer.updateEditorToolbarState?.();
      if (!quiet) toastHelper("variantAdded", "success", { name });
      if (adjust) Viewer.placeVariant(id);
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

    // File picker (several files at once), then a part per file. A part that
    // does not touch the model (another origin, other units) gets the
    // placing gizmo at once.
    async addPartFromFile() {
      if (!Viewer.canAddVariant()) {
        toastHelper("partAddNoModel", "warning");
        return [];
      }
      const files = await pickFile({ multiple: true });
      const ids = [];
      for (const file of files) {
        try {
          ids.push(await Viewer.addPart({ data: new Uint8Array(await file.arrayBuffer()), fileName: file.name, adjust: "apart" }));
        } catch (_error) {
          // Reported by addPart.
        }
      }
      return ids;
    },

    // `data`: the GLB/glTF bytes; `label` (default: the file's name);
    // `adjust`: true opens the placing gizmo on it, "apart" only when it
    // does not touch the model. Resolves to the new part's id.
    async addPart({ data, fileName = "part.glb", label = "", adjust = false }) {
      const root = Viewer.variantModelRoot();
      if (!root) throw new Error("No model to add a part to");
      let object;
      try {
        object = await loadGLTFObject(data);
      } catch (error) {
        toastHelper("partAddError", "error", { reason: error.message });
        throw error;
      }
      const name = label.trim() || fileName.replace(/\.[^.]+$/, "").replace(/_+/g, " ").trim();
      const taken = new Set([
        ...(Viewer.variantsState?.items || []).map((item) => item.id),
        ...(core.oneContainer?.manifest?.parts || []).map((part) => part?.id),
        ...Viewer.addedVariantParts.map((part) => part.id),
        "model",
        "original",
      ]);
      const base = partSlug(name);
      let id = base;
      for (let n = 2; taken.has(id); n += 1) id = `${base}-${n}`;

      // The model as it is, before the part joins it.
      root.updateMatrixWorld(true);
      const modelBox = new THREE.Box3().setFromObject(root, true);
      const holder = new THREE.Group();
      holder.name = `one-${id}`;
      holder.userData.addedPart = id;
      holder.add(object);
      root.add(holder);
      root.updateMatrixWorld(true);
      Viewer.addedVariantParts.push({ id, label: name, fileName, data, object: holder, replaces: [], part: true });
      refreshModelHierarchyAndStats(root);
      if (Viewer.certaintyView) Viewer.applyCertaintyView?.();
      Viewer.updateEditorToolbarState?.();
      Viewer.render?.();
      toastHelper("partAdded", "success", { name });
      const partBox = new THREE.Box3().setFromObject(holder, true);
      const grown = modelBox.clone().expandByScalar(0.05 * modelBox.getSize(new THREE.Vector3()).length());
      const apart = !modelBox.isEmpty() && !partBox.isEmpty() && !grown.intersectsBox(partBox);
      if (adjust === true || (adjust === "apart" && apart)) Viewer.placeVariant(id);
      return id;
    },

    isAddedPart(id) {
      return Viewer.addedVariantParts.some((item) => item.id === id && item.part);
    },

    // A new model: the variants added to the last one go.
    disposeAddedVariants() {
      if (Viewer.variantPlacing) Viewer.stopPlacingVariant();
      Viewer.addedVariantParts.forEach(({ object }) => {
        object.removeFromParent();
        Viewer.disposeObjectResources?.(object);
      });
      Viewer.addedVariantParts = [];
    },

    getAddedVariantParts() {
      return Viewer.addedVariantParts.map(({ id, label, fileName, data, part }) => {
        const transform = Viewer.getAddedVariantTransform(id);
        return { id, label, fileName, data, ...(part ? { part: true } : {}), ...(transform ? { transform } : {}) };
      });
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
        intro.textContent = t("variantAdd.intro", { file: fileName }, "{file}, shown instead of what it replaces. Save as .one4d to keep it.");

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

        // With variants already there: another hypothesis in one of their
        // groups, or a variant of another part of the model (a new group:
        // its name, the model's own variant of it, what it replaces).
        const state = Viewer.variantsState;
        let targetSelect = null;
        if (!first) {
          targetSelect = document.createElement("select");
          targetSelect.name = "target";
          const grouped = state.groups.length > 1;
          state.groups.forEach((group) => {
            const shown = state.items.find((item) => item.id === state.activeByGroup[group.id]);
            const what = grouped ? Viewer.getVariantGroupLabel(group.id) || t("compare.variantsGroupDefault", "Variants") : (shown?.label || shown?.id || "");
            targetSelect.appendChild(new Option(t("variantAdd.targetGroup", { what }, "Another hypothesis of: {what}"), `group:${group.id}`));
          });
          targetSelect.appendChild(new Option(t("variantAdd.targetNew", "A variant of another part of the model"), "new"));
          targetSelect.value = `group:${Viewer.getActiveVariant()?.group ?? ""}`;
          field(t("variantAdd.target", "What it is a variant of"), targetSelect);
        }
        const partFields = [];
        let groupInput = null;
        let existingInput = null;
        if (!first) {
          groupInput = field(t("variantAdd.group", "Name of this part"), textInput(""), { wide: false });
          groupInput.name = "groupLabel";
          groupInput.placeholder = t("variantAdd.groupPlaceholder", "e.g. Tower");
          partFields.push(groupInput.parentElement);
          if (state.groups.some((group) => group.id === "") && state.groups.length === 1) {
            existingInput = field(t("variantAdd.existingGroup", "Name of the variants already there"), textInput(""), { wide: false });
            existingInput.name = "existingLabel";
            existingInput.placeholder = t("variantAdd.groupPlaceholderExisting", "e.g. Roof");
            partFields.push(existingInput.parentElement);
          }
        }
        const originalInput = field(
          t("variantAdd.original", "Name of the model as it is"),
          textInput(t("variantAdd.originalDefault", "As modelled")),
          { wide: false },
        );
        originalInput.name = "originalLabel";
        partFields.push(originalInput.parentElement);
        const boxes = [];
        {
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
          partFields.push(fieldset);
        }
        const newPart = () => first || targetSelect?.value === "new";

        // Where it goes: as the file has it, or onto what it replaces (the
        // first variant: what is ticked; later ones: the variant shown).
        const placeSelect = document.createElement("select");
        placeSelect.name = "place";
        placeSelect.appendChild(new Option(t("variantAdd.placeFile", "As in the file (the model's coordinates)"), "file"));
        placeSelect.appendChild(new Option(t("variantAdd.placeFit", "Fitted to what it replaces"), "fit"));
        field(t("variantAdd.place", "Placement"), placeSelect, { wide: false });
        const adjustBox = document.createElement("input");
        adjustBox.type = "checkbox";
        adjustBox.name = "adjust";
        adjustBox.checked = true;
        const adjustRow = document.createElement("label");
        adjustRow.className = "model-metadata-field variant-add-adjust";
        const adjustCaption = document.createElement("span");
        adjustCaption.textContent = t("variantAdd.adjust", "Then adjust it by hand");
        adjustRow.append(adjustBox, adjustCaption);
        grid.appendChild(adjustRow);
        const syncPlace = () => {
          partFields.forEach((element) => {
            element.hidden = !newPart();
          });
          const fitOption = placeSelect.options[1];
          fitOption.disabled = newPart() && !boxes.some((box) => box.checked);
          if (fitOption.disabled && placeSelect.value === "fit") placeSelect.value = "file";
        };
        boxes.forEach((box) => box.addEventListener("change", syncPlace));
        targetSelect?.addEventListener("change", syncPlace);
        syncPlace();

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
          const target = targetSelect?.value || "";
          finish({
            label: nameInput.value.trim(),
            originalLabel: newPart() ? originalInput.value.trim() : "",
            replaces: newPart() ? boxes.filter((box) => box.checked).map((box) => box.value) : [],
            ...(target.startsWith("group:") ? { group: target.slice(6) } : {}),
            ...(target === "new" ? { newGroup: { label: groupInput.value.trim(), existingLabel: existingInput?.value.trim() || "" } } : {}),
            certainty: Number.isFinite(value) ? value : null,
            fit: placeSelect.value === "fit",
            adjust: adjustBox.checked,
          });
        });
        core.container.appendChild(backdrop);
        nameInput.focus();
        nameInput.select();
      });
    },
  });
}
