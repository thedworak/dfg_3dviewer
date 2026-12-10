// A GLB or glTF opened from this device that names files beside it
// (textures, .bin buffers: `"uri": "tex/wall.png"`): opened from the
// device, the model has a blob: address, and those names lead nowhere.
// Given with it - dropped or picked together, a folder dropped, in the
// same ZIP, chosen together in the upload window - they go into the model
// itself (one/one-glb.js), so it shows, saves as .one4d and uploads whole.
//
// A file is found by the path the model names, relative to the model's own
// folder (in a folder or a ZIP), else by the end of its path, else by its
// name alone (files picked side by side have no folders). What is not
// found is reported by name.

import { embedGlbFiles, glbExternalFiles } from "./one/one-glb.js";

const MODEL_PATTERN = /\.(glb|gltf)$/i;
const IMAGE_MIME = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", ktx2: "image/ktx2", avif: "image/avif" };
// What archivers and file managers add: never a resource.
const HIDDEN = /(^|\/)(__MACOSX\/|\.)/;

export const isGltfModel = (name) => MODEL_PATTERN.test(String(name || ""));

const cleanPath = (path) => String(path || "").replace(/\\/g, "/").replace(/^(\.\/)+/, "").replace(/^\/+/, "");
const folderOf = (path) => cleanPath(path).replace(/[^/]*$/, "");
const baseName = (path) => cleanPath(path).split("/").pop();

// "a/b/../c.png" → "a/c.png"; null when it climbs out of the top.
function joinPath(folder, uri) {
  const parts = [];
  for (const segment of `${folder}${uri}`.split("/")) {
    if (segment === "" || segment === ".") continue;
    if (segment === "..") {
      if (!parts.length) return null;
      parts.pop();
    } else parts.push(segment);
  }
  return parts.join("/");
}

function decoded(uri) {
  const clean = String(uri || "").split(/[?#]/)[0];
  try {
    return decodeURIComponent(clean);
  } catch {
    return clean;
  }
}

// The file of `files` (Files named by their path) a model at `modelPath`
// means by `uri`, or null. Addresses with a scheme (http:, blob:) are not
// files given with it.
export function findResource(files, uri, modelPath = "") {
  const name = decoded(uri);
  if (!name || /^[a-z][a-z0-9+.-]*:/i.test(name)) return null;
  const real = files.filter((file) => !HIDDEN.test(cleanPath(file.name)));
  const lower = (text) => text.toLowerCase();
  const wanted = joinPath(folderOf(modelPath), cleanPath(name));
  const exact = wanted && real.find((file) => cleanPath(file.name) === wanted);
  if (exact) return exact;
  const relative = cleanPath(name).replace(/^(\.\.\/)+/, "");
  const ending = real.filter((file) => lower(`/${cleanPath(file.name)}`).endsWith(lower(`/${relative}`)));
  if (ending.length) return ending[0];
  return real.find((file) => lower(baseName(file.name)) === lower(baseName(relative))) || null;
}

// The files a GLB or a glTF names beside it (not data: URIs).
export async function externalFilesOf(file) {
  if (/\.glb$/i.test(file.name)) return glbExternalFiles(new Uint8Array(await file.arrayBuffer()));
  if (/\.gltf$/i.test(file.name)) {
    try {
      const json = JSON.parse(await file.text());
      return [...new Set([...(json.buffers || []), ...(json.images || [])].map((item) => item.uri).filter((uri) => uri && !/^data:/i.test(uri)))];
    } catch {
      return [];
    }
  }
  return [];
}

async function dataUri(file, mime) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `data:${mime || "application/octet-stream"};base64,${btoa(binary)}`;
}

// The model with the files it names from `files` inside it: { file (named
// as the model, without its folder), embedded: [uri], missing: [uri] }. A
// GLB gets them into its own buffer; a glTF as data: URIs. A model naming
// nothing comes back as it is.
export async function withLocalResources(model, files) {
  const names = await externalFilesOf(model);
  if (!names.length) return { file: model, embedded: [], missing: [] };
  const name = baseName(model.name) || model.name;
  if (/\.glb$/i.test(model.name)) {
    const { bytes, embedded, missing } = await embedGlbFiles(new Uint8Array(await model.arrayBuffer()), async (uri) => {
      const found = findResource(files, uri, model.name);
      if (!found) throw new Error("not given with the model");
      return new Uint8Array(await found.arrayBuffer());
    });
    return { file: embedded.length ? new File([bytes], name, { type: "model/gltf-binary" }) : model, embedded, missing: missing.map((item) => item.uri) };
  }
  const json = JSON.parse(await model.text());
  const embedded = [];
  const missing = [];
  for (const item of [...(json.buffers || []), ...(json.images || [])]) {
    if (!item.uri || /^data:/i.test(item.uri)) continue;
    const found = findResource(files, item.uri, model.name);
    if (!found) {
      if (!missing.includes(item.uri)) missing.push(item.uri);
      continue;
    }
    const isImage = json.images?.includes(item);
    const mime = isImage ? item.mimeType || IMAGE_MIME[decoded(item.uri).split(".").pop().toLowerCase()] : null;
    embedded.push(item.uri);
    item.uri = await dataUri(found, mime);
  }
  return {
    file: embedded.length ? new File([JSON.stringify(json)], name, { type: "model/gltf+json" }) : model,
    embedded: [...new Set(embedded)],
    missing,
  };
}

// The files of a drop, those of dropped folders too, each named by its
// path in what was dropped ("house/tex/wall.png"). Plain files when the
// browser gives no entries.
export async function filesFromDataTransfer(dataTransfer) {
  const items = [...(dataTransfer?.items || [])];
  const entries = items.map((item) => (item.kind === "file" ? item.webkitGetAsEntry?.() : null));
  if (!entries.length || entries.some((entry) => !entry)) return [...(dataTransfer?.files || [])];
  const files = [];
  const readEntries = (reader) => new Promise((resolve, reject) => reader.readEntries(resolve, reject));
  const walk = async (entry, prefix) => {
    if (entry.isFile) {
      const file = await new Promise((resolve, reject) => entry.file(resolve, reject));
      files.push(prefix ? new File([file], `${prefix}${file.name}`, { type: file.type, lastModified: file.lastModified }) : file);
      return;
    }
    if (!entry.isDirectory) return;
    const reader = entry.createReader();
    // readEntries gives at most 100 at a time.
    for (let batch = await readEntries(reader); batch.length; batch = await readEntries(reader)) {
      for (const child of batch) await walk(child, `${prefix}${entry.name}/`);
    }
  };
  for (const entry of entries) await walk(entry, "");
  return files;
}
