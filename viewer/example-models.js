import { t } from "./i18n-utils.js";
import { isOnline } from "./connectivity.js";
import { configuredUrl, createRemoteList, isRelativeUrl, listSite, localizedName } from "./remote-list.js";
import DEFAULT_LIST from "./examples/index.json";

// The example models of the header's "Models" select (main.js). The list
// is fetched at runtime (remote-list.js; when: main.js's watchExampleModelList)
// from viewer.exampleModelsUrl (viewer-settings.json), so
// a new example needs no new build or app release. The bundled copy is
// examples/index.json, the same file published at <site>/examples/index.json.
//
// Format: { "models": [entry] }, entry = { url, name, group?, app? }. "name"
// may be a string or { en, de, pl }; "./examples/..." URLs are served with
// the viewer. group: any id ("tempietto", "volumes"...) - the entries of a
// group are listed under its name (renderExampleModelOptions()), from the
// list's "groups": { id: name } (a string or { en, de, pl }; else the id).
// app: false - not offered in the app (test files, and models the app has a
// lighter version of; the app build leaves them out of its bundle).
// testing: true - only in the testing build (BUILD=test: build:test and the
// dev server), e.g. the broken files for checking the error messages.
// levels: true - a "<name>.levels.one4d" is next to the GLB (loaders.js
// resolveSiblingOneUrl): only then is it looked for, for an example.
//
// The app has the models of the list it was built with. Any other "./" entry
// is a model added since: it is loaded from the list's site, online only.
const IS_MOBILE_BUILD = typeof __BUILD__ !== "undefined" && __BUILD__ === "mobile";
const IS_TESTING_BUILD = typeof __BUILD__ !== "undefined" && __BUILD__ === "test";
// The web viewer serves the list itself; the app fetches it from the site.
const DEFAULT_URL = IS_MOBILE_BUILD ? "https://explora4d.eu/viewer/examples/index.json" : "./examples/index.json";

const listUrl = () => configuredUrl("exampleModelsUrl", DEFAULT_URL);

const BUNDLED = new Set((DEFAULT_LIST.models || []).filter((entry) => entry.app !== false).map((entry) => entry.url));

function normalizeList(data) {
  if (!Array.isArray(data?.models)) return null;
  const site = IS_MOBILE_BUILD ? listSite(listUrl()) : null;
  const groups = data.groups && typeof data.groups === "object" ? data.groups : {};
  return data.models
    .filter((entry) => entry && typeof entry.url === "string" && entry.url.trim())
    .filter((entry) => !(IS_MOBILE_BUILD && entry.app === false))
    .filter((entry) => IS_TESTING_BUILD || entry.testing !== true)
    .map((entry) => (typeof entry.group === "string" && groups[entry.group] ? { ...entry, groupName: groups[entry.group] } : entry))
    .flatMap((entry) => {
      if (!isRelativeUrl(entry.url)) return [{ ...entry, online: true }];
      if (!IS_MOBILE_BUILD || BUNDLED.has(entry.url)) return [{ ...entry, online: false }];
      return site ? [{ ...entry, url: new URL(entry.url, site).href, online: true }] : [];
    });
}

const list = createRemoteList({
  name: "Example models",
  cacheKey: "dfg3dviewer-example-models",
  keep: IS_MOBILE_BUILD,
  defaultData: DEFAULT_LIST,
  url: listUrl,
  normalize: normalizeList,
});

export function getExampleModels() {
  return list.get();
}

export function refreshExampleModels() {
  return list.refresh();
}

// The list's entry of a model URL (any form: "./examples/...", a path, a
// full URL; the query left out), or null when the model is no example.
export function exampleModelEntry(url) {
  if (typeof window === "undefined" || !url) return null;
  const key = (value) => {
    try {
      const resolved = new URL(value, window.location.href);
      return resolved.origin + resolved.pathname;
    } catch {
      return "";
    }
  };
  const wanted = key(url);
  if (!wanted) return null;
  return getExampleModels().find((entry) => key(entry.url) === wanted) || null;
}

// Not offered in the app (a device may still remember it as its last model).
export function isHiddenInApp(url) {
  return IS_MOBILE_BUILD && (DEFAULT_LIST.models || []).some((entry) => entry.url === url && entry.app === false);
}

// Fills the select with the list, keeping its <button> (customizable select,
// external-sources.css), the options marked data-keep (dev.html's own test
// files) and the chosen model. base: prefix for the "./" URLs of a page not
// served from the site root (dev.html: "./viewer/"). The same list in the
// same language leaves the options as they are (an open list stays open);
// only the online-only ones follow the network.
// A group's name: the list's, else its id ("volumes" -> "Volumes").
function groupLabel(entry) {
  const id = typeof entry.group === "string" ? entry.group : "";
  if (!id) return "";
  return localizedName(entry.groupName) || id.charAt(0).toUpperCase() + id.slice(1);
}

// An example's name where its group is not shown ("Tempietto · GLB"): the
// names in the list say only what sets each apart within its group.
export function exampleModelLabel(entry) {
  const name = localizedName(entry?.name) || entry?.url || "";
  const group = entry ? groupLabel(entry) : "";
  return group ? `${group} · ${name}` : name;
}

export function renderExampleModelOptions(select) {
  if (!select) return;
  const base = select.dataset.exampleBase || "";
  const online = isOnline();
  const options = getExampleModels().map((entry) => ({
    value: base && isRelativeUrl(entry.url) ? base + entry.url.replace(/^\.\//, "") : entry.url,
    text: localizedName(entry.name) || entry.url,
    online: entry.online,
    group: typeof entry.group === "string" ? entry.group : "",
    groupLabel: groupLabel(entry),
  }));
  // Shown while the model on screen came from elsewhere (the repository, the
  // device, a manifest): clearExampleModelSelection().
  let placeholder = select.querySelector("option[data-placeholder]");
  if (!placeholder) {
    placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.dataset.placeholder = "true";
    placeholder.disabled = true;
    placeholder.hidden = true;
    const button = select.querySelector(":scope > button");
    select.insertBefore(placeholder, button ? button.nextSibling : select.firstChild);
  }
  placeholder.textContent = shownName(select);
  const signature = JSON.stringify(options);
  if (select.dataset.exampleList !== signature) {
    select.dataset.exampleList = signature;
    const value = select.value;
    select.querySelectorAll("option:not([data-keep]):not([data-placeholder]), optgroup[data-example-group], hr[data-example-group]").forEach((option) => option.remove());
    const kept = select.querySelector("option[data-keep]");
    // A line before the page's own data-keep options. Customizable selects
    // draw it; native lists may leave it out.
    const separate = () => {
      const line = document.createElement("hr");
      line.dataset.exampleGroup = "true";
      select.insertBefore(line, kept);
    };
    // Each group under its name: an optgroup, its legend drawn as a line
    // with the name in it by customizable selects (external-sources.css),
    // its label shown as a heading by native lists.
    let container = null;
    options.forEach(({ value: url, text, online: needsNetwork, group, groupLabel: label }, index) => {
      if (index === 0 || group !== options[index - 1].group) {
        container = null;
        if (group) {
          container = document.createElement("optgroup");
          container.dataset.exampleGroup = group;
          container.label = label;
          const legend = document.createElement("legend");
          legend.textContent = label;
          container.appendChild(legend);
          select.insertBefore(container, kept);
        }
      }
      const option = document.createElement("option");
      option.value = url;
      option.textContent = text;
      if (needsNetwork) option.dataset.online = "true";
      if (container) container.appendChild(option);
      else select.insertBefore(option, kept);
    });
    if (kept && options.length) separate();
    select.value = value;
    if (select.selectedIndex < 0) select.value = "";
  }
  const label = t("examplesPanel.online", "Needs an internet connection");
  select.querySelectorAll("option[data-online]").forEach((option) => {
    option.title = label;
    option.disabled = !online;
  });
}

// Shows `url` in the select: its example also when written another way
// ("/examples/x.glb" for "./examples/x.glb"), else the placeholder.
export function selectExampleModel(select, url) {
  if (!select) return;
  const key = (value) => String(value || "").replace(/^\.?\//, "");
  const option = [...select.options].find((entry) => !entry.dataset.placeholder && key(entry.value) === key(url));
  select.value = option ? option.value : "";
}

// What the placeholder says while the model on screen is not one of the
// examples: the scene it belongs to, else the model's own name once it has
// loaded (showLoadedModelName()), else "Choose a model" - no longer a bare
// "Other model".
function shownName(select) {
  const { sceneName, modelName } = select.dataset;
  if (sceneName) return t("localPreview.currentScene", { name: sceneName }, "Scene: {name}");
  return modelName || t("localPreview.noExampleModel", "Choose a model");
}

// A model opened from anywhere but the select: the select shows none of its
// examples (the placeholder of renderExampleModelOptions()), but the name
// of the scene when one was opened (examples-panel.js), or the model's
// name when it has loaded.
export function clearExampleModelSelection({ scene = "" } = {}) {
  const select = document.getElementById("example-model-select");
  if (!select) return;
  delete select.dataset.modelName;
  if (scene) select.dataset.sceneName = scene;
  else delete select.dataset.sceneName;
  renderExampleModelOptions(select);
  select.value = "";
}

// A model has loaded (loaders.js): when the select shows none of its
// examples and no scene, it shows the model's name instead.
export function showLoadedModelName(name) {
  const select = document.getElementById("example-model-select");
  if (!select || select.value !== "" || select.dataset.sceneName || !name) return;
  select.dataset.modelName = name;
  const placeholder = select.querySelector("option[data-placeholder]");
  if (placeholder) placeholder.textContent = shownName(select);
}
