// Several models as the parts of one .one4d (docs/one-format.md, "Parts"):
// the halves of a building saved apart, its storeys, a building and its
// furnishings. Each file is a mesh part, shown at once, the first one
// primary; its id and label come from the file's name, without what the
// names share ("Wolpa_left.glb", "Wolpa_right.glb": parts "left" and
// "right", the title "Wolpa"). Used by `one-pack.mjs pack --part` and by
// the viewer when several GLB/glTF files are opened together.
//
// Browser and Node, no dependencies but the container's writer.

import { ONE_FORMAT, ONE_VERSION, writeOneContainer } from "./one-container.js";

export const PART_MODEL_PATTERN = /\.(glb|gltf)$/i;

// A part's id: lower case, ASCII letters, digits and hyphens.
export function partSlug(text, fallback = "part") {
  const value = String(text || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
  return value || fallback;
}

const stem = (name) => String(name || "").split(/[\\/]/).pop().replace(/\.[^.]+$/, "");
// "left_side" → "Left side"; a name with capitals is kept as it is.
const readable = (text) => {
  const value = String(text || "").replace(/[_]+/g, " ").replace(/\s+/g, " ").trim();
  return value === value.toLowerCase() ? value.charAt(0).toUpperCase() + value.slice(1) : value;
};

// What every name starts with, cut back to a separator (space, _, -, .), so
// "Wolpa_left" and "Wolpa_right" share "Wolpa_", not "Wolpa_" plus a letter.
function sharedPrefix(names) {
  if (names.length < 2) return "";
  let prefix = names[0];
  for (const name of names.slice(1)) {
    let n = 0;
    while (n < prefix.length && n < name.length && prefix[n].toLowerCase() === name[n].toLowerCase()) n += 1;
    prefix = prefix.slice(0, n);
  }
  const cut = Math.max(...[" ", "_", "-", "."].map((separator) => prefix.lastIndexOf(separator)));
  return cut > 0 ? prefix.slice(0, cut + 1) : "";
}

// `models`: [{ name, id?, label? }], the files' names (a path is fine) in
// the order given, an id or a label given for some. Returns { parts, title,
// paths }: the manifest's parts (`path` mesh/<file name>), a title from
// what the names share ("" when nothing), and each model's path in the
// container, in order. Ids and paths are unique; a given id is kept as
// given, slugged.
export function partsFromModels(models, { taken = [] } = {}) {
  const stems = models.map((model) => stem(model.name));
  const prefix = sharedPrefix(stems);
  const remainders = stems.map((name) => name.slice(prefix.length));
  // The shared part names them all only when every one keeps something.
  const own = prefix && remainders.every((rest) => partSlug(rest, "") !== "");
  const ids = new Set(taken);
  const paths = new Set();
  const unique = (set, base, format) => {
    let value = base;
    for (let n = 2; set.has(value); n += 1) value = format(base, n);
    set.add(value);
    return value;
  };
  const parts = models.map((model, index) => {
    const name = own ? remainders[index] : stems[index];
    const id = unique(ids, partSlug(model.id || name), (base, n) => `${base}-${n}`);
    const file = String(model.name || "").split(/[\\/]/).pop() || `${id}.glb`;
    const path = unique(paths, `mesh/${file}`, (base, n) => base.replace(/(\.[^./]+)?$/, `-${n}$1`));
    const label = readable(model.label || name) || id;
    return { id, kind: "mesh", ...(index === 0 ? { role: "primary" } : {}), label, path };
  });
  const title = own ? readable(prefix.replace(/[\s_.-]+$/, "")) : "";
  return { parts, title, paths: parts.map((part) => part.path) };
}

// The models (Files, or { name, bytes }) as one .one4d, a part each, stored
// (not deflated: opened or sent at once; saving it from the viewer writes
// it anew). Resolves to { bytes, name (<title>.one4d), manifest }.
export async function partsContainer(models, { generator = "ExPlora4D viewer" } = {}) {
  const { parts, title, paths } = partsFromModels(models.map((model) => ({ name: model.name })));
  const files = {};
  for (const [index, model] of models.entries()) {
    // A Blob has a bytes() method of its own: only given bytes are taken as they are.
    files[paths[index]] = model.bytes instanceof Uint8Array ? model.bytes : new Uint8Array(await model.arrayBuffer());
  }
  const manifest = {
    format: ONE_FORMAT,
    version: ONE_VERSION,
    generator,
    created: new Date().toISOString(),
    ...(title ? { title } : {}),
    upAxis: "Y",
    parts,
  };
  const { bytes, manifest: written } = await writeOneContainer(manifest, files);
  const name = `${(title || parts[0].id).replace(/[\\/:*?"<>|]+/g, "_")}.one4d`;
  return { bytes, name, manifest: written };
}
