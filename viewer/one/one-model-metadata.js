// A .one4d's descriptive metadata (one.json: title, units, metadata) and
// the model metadata of the repository (the form of ui/model-metadata.js,
// worker/model_metadata.py), both ways:
//
//   modelMetadataFromOne(manifest) -> { name, type, author, copyright, date,
//     location, description, license, unit } - only what the file gives;
//   oneMetadataFromModel(metadata) -> { title, units, metadata } to merge
//     into a manifest being written.
//
// worker/one4d.py model_metadata_from() reads a manifest the same way.

// The form's choices (worker/model_metadata.py TYPES, LICENSES, UNITS).
const TYPES = ["building", "interior", "urban", "site", "object", "sculpture", "other"];
const UNITS = ["m", "cm", "mm", "in", "ft"];

// SPDX identifiers of the form and their canonical URLs (one.json's
// `rights` is a URL; a text naming one of the identifiers is read too).
const LICENSE_URLS = {
  "CC-BY-4.0": "https://creativecommons.org/licenses/by/4.0/",
  "CC-BY-SA-4.0": "https://creativecommons.org/licenses/by-sa/4.0/",
  "CC-BY-NC-4.0": "https://creativecommons.org/licenses/by-nc/4.0/",
  "CC-BY-NC-SA-4.0": "https://creativecommons.org/licenses/by-nc-sa/4.0/",
  "CC-BY-ND-4.0": "https://creativecommons.org/licenses/by-nd/4.0/",
  "CC-BY-NC-ND-4.0": "https://creativecommons.org/licenses/by-nc-nd/4.0/",
  "CC0-1.0": "https://creativecommons.org/publicdomain/zero/1.0/",
  "public-domain": "https://creativecommons.org/publicdomain/mark/1.0/",
};

// The form's licence for a `rights` value: a Creative Commons URL (http or
// https, with or without the trailing slash or a "deed.xx"), or an
// identifier; "" when it is neither.
export function licenseFromRights(rights) {
  const text = typeof rights === "string" ? rights.trim() : "";
  if (!text) return "";
  const lower = text.toLowerCase();
  const id = Object.keys(LICENSE_URLS).find((key) => key.toLowerCase() === lower);
  if (id) return id;
  if (lower === "all-rights-reserved") return "all-rights-reserved";
  const match = lower.match(/creativecommons\.org\/(licenses\/[a-z-]+\/[\d.]+|publicdomain\/(?:zero|mark)\/[\d.]+)/);
  if (!match) return "";
  return Object.keys(LICENSE_URLS).find((key) => LICENSE_URLS[key].includes(`/${match[1]}/`)) || "";
}

// A person or a list of them, as text: "A", { name: "A" }, ["A", "B"].
function personText(value) {
  if (Array.isArray(value)) return value.map(personText).filter(Boolean).join(", ");
  if (value && typeof value === "object") return personText(value.name || value.label || value["@value"] || "");
  return typeof value === "string" ? value.trim() : "";
}

function textOf(value) {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number") return String(value);
  // A language map ({ en: "…" } or { en: ["…"] }): the first value.
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const first = Object.values(value)[0];
    return textOf(Array.isArray(first) ? first[0] : first);
  }
  return "";
}

const cut = (text, limit) => (text.length > limit ? text.slice(0, limit).trim() : text);

export function modelMetadataFromOne(manifest) {
  if (!manifest || typeof manifest !== "object") return {};
  const meta = manifest.metadata && typeof manifest.metadata === "object" ? manifest.metadata : {};
  const result = {};
  const set = (field, value, limit) => {
    const text = cut(textOf(value), limit);
    if (text) result[field] = text;
  };
  set("name", manifest.title, 200);
  result.author = cut(personText(meta.creator ?? meta.author), 200);
  if (!result.author) delete result.author;
  set("date", meta.date ?? meta.created, 100);
  set("location", meta.location ?? meta.place, 200);
  set("description", meta.description, 4000);
  const license = licenseFromRights(meta.rights) || licenseFromRights(meta.license);
  if (license) result.license = license;
  // Rights given as text, not a licence: the copyright line.
  const copyright = textOf(meta.copyright) || (!license && typeof meta.rights === "string" && !/^https?:/i.test(meta.rights) ? meta.rights.trim() : "");
  if (copyright) result.copyright = cut(copyright, 300);
  if (TYPES.includes(meta.type)) result.type = meta.type;
  if (UNITS.includes(manifest.units)) result.unit = manifest.units;
  return result;
}

export function oneMetadataFromModel(metadata) {
  if (!metadata || typeof metadata !== "object") return { metadata: {} };
  const out = {};
  const fields = {};
  if (metadata.name) out.title = metadata.name;
  if (UNITS.includes(metadata.unit)) out.units = metadata.unit;
  if (metadata.author) fields.creator = metadata.author;
  if (metadata.copyright) fields.copyright = metadata.copyright;
  if (metadata.date) fields.date = metadata.date;
  if (metadata.location) fields.location = metadata.location;
  if (metadata.description) fields.description = metadata.description;
  if (TYPES.includes(metadata.type)) fields.type = metadata.type;
  if (metadata.license) fields.rights = LICENSE_URLS[metadata.license] || metadata.license;
  return { ...out, metadata: fields };
}
