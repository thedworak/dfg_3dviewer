// IIIF Image API services (versions 2 and 3): an image server that cuts any
// region of a large image at any size, or a static set of tiles made for one
// (level 0). The viewer reads the service's info.json and shows the image
// from tiles (image2d.js, deep zoom): a whole image at most BASE_SIZE pixels
// across first, then the tiles of the level the zoom needs.
//
//   info.json  { id | @id, width, height, tiles: [{ width, height?,
//              scaleFactors }], sizes: [{ width, height }], profile }
//   a region   {id}/{x},{y},{w},{h}/{size}/0/default.jpg
//   the size   3: "w,h"; 2: "w," (the canonical forms, what a static set
//              of tiles holds)

export const BASE_SIZE = 1024;

const CONTEXT_3 = "http://iiif.io/api/image/3";
const CONTEXT_2 = "http://iiif.io/api/image/2";

const asArray = (value) => (Array.isArray(value) ? value : value == null ? [] : [value]);

// A URL of a service's info.json?
export function isImageInfoUrl(url) {
  const path = String(url || "").split(/[?#]/)[0];
  return /(^|\/)info\.json$/i.test(path);
}

function versionOf(service) {
  const type = String(service?.type || service?.["@type"] || "");
  if (type === "ImageService3") return 3;
  if (type === "ImageService2" || type === "iiif:ImageProfile") return 2;
  const contexts = asArray(service?.["@context"]).map(String);
  if (contexts.some((context) => context.startsWith(CONTEXT_3))) return 3;
  if (contexts.some((context) => context.startsWith(CONTEXT_2))) return 2;
  const profile = asArray(service?.profile).map((entry) => String(entry?.["@id"] || entry));
  if (profile.some((entry) => entry.startsWith(CONTEXT_2))) return 2;
  return null;
}

// The image service of a Presentation API Image resource ({ id, version }),
// or null.
export function imageServiceOf(resource) {
  for (const service of asArray(resource?.service)) {
    const id = service?.id || service?.["@id"];
    const version = versionOf(service);
    if (id && version) return { id: String(id).replace(/\/+$/, ""), version };
  }
  return null;
}

// What the viewer opens for an Image with a service: its info.json.
export function imageInfoUrlOf(resource) {
  const service = imageServiceOf(resource);
  return service ? `${service.id}/info.json` : null;
}

// An Image body for a manifest, from the info.json the viewer opened: the
// whole image (a size every level-0 set may not hold, but the body's id is
// what a viewer without the service shows) and the service.
export function imageBodyFromInfoUrl(infoUrl, { version = 3, width, height } = {}) {
  const id = String(infoUrl).replace(/\/info\.json(?:[?#].*)?$/i, "");
  return {
    id: `${id}/full/${version === 2 ? "full" : "max"}/0/default.jpg`,
    type: "Image",
    format: "image/jpeg",
    ...(width && height ? { width, height } : {}),
    service: [version === 2
      ? { "@id": id, "@type": "ImageService2", profile: "level0" }
      : { id, type: "ImageService3", profile: "level0" }],
  };
}

function levelOf(info, version) {
  const profile = asArray(info.profile).map((entry) => String(entry?.["@id"] || entry));
  for (const entry of profile) {
    const match = entry.match(/level([012])/);
    if (match) return Number(match[1]);
  }
  return 0;
}

// info.json, normalised: { id, version, level, width, height, tiles:
// [{ width, height, scaleFactors (ascending) }], sizes (ascending) }.
// A relative id ("." in a static set) is read against info.json's own URL.
export function normalizeImageInfo(info, url) {
  if (!info || typeof info !== "object") throw new Error("Not an IIIF image service: no info.json.");
  const version = versionOf(info);
  const width = Number(info.width);
  const height = Number(info.height);
  if (!version || !(width > 0) || !(height > 0)) {
    throw new Error("Not an IIIF Image API 2 or 3 service: its info.json has no context, width or height.");
  }
  const rawId = String(info.id || info["@id"] || "");
  const base = url ? new URL(url, window.location.href) : null;
  let id;
  if (!rawId) id = base ? new URL(".", base).href : "";
  else if (/^[a-z][\w+.-]*:\/\//i.test(rawId)) id = rawId;
  else id = base ? new URL(rawId.endsWith("/") ? rawId : `${rawId}/`, base).href : rawId;
  id = id.replace(/\/+$/, "");
  const tiles = asArray(info.tiles)
    .map((tile) => ({
      width: Number(tile.width),
      height: Number(tile.height || tile.width),
      scaleFactors: asArray(tile.scaleFactors).map(Number).filter((s) => s >= 1).sort((a, b) => a - b),
    }))
    .filter((tile) => tile.width > 0 && tile.height > 0 && tile.scaleFactors.length);
  const sizes = asArray(info.sizes)
    .map((size) => ({ width: Number(size.width), height: Number(size.height) }))
    .filter((size) => size.width > 0 && size.height > 0)
    .sort((a, b) => a.width - b.width);
  return { id, version, level: levelOf(info, version), width, height, tiles, sizes };
}

export async function readImageInfo(url, { signal } = {}) {
  const response = await fetch(url, { signal, headers: { Accept: "application/ld+json, application/json" } });
  if (!response.ok) throw new Error(`Could not load the image service's info.json (${response.status}).`);
  return normalizeImageInfo(await response.json(), response.url || url);
}

function sizeParam(info, width, height) {
  return info.version === 2 ? `${width},` : `${width},${height}`;
}

// The URL of a region (image pixels) at a size.
export function regionUrl(info, { x, y, w, h }, width, height) {
  const region = x === 0 && y === 0 && w === info.width && h === info.height ? "full" : `${x},${y},${w},${h}`;
  return `${info.id}/${region}/${sizeParam(info, width, height)}/0/default.jpg`;
}

// The whole image at most `limit` pixels across: a size the service lists
// (a static set holds only those), the server's own "!w,h" (level 1 and
// above), or the coarsest tile when it holds the whole image.
export function wholeImageUrl(info, limit = BASE_SIZE) {
  const fits = info.sizes.filter((size) => Math.max(size.width, size.height) <= limit);
  if (fits.length) {
    const size = fits[fits.length - 1];
    return { url: regionUrl(info, { x: 0, y: 0, w: info.width, h: info.height }, size.width, size.height), ...size };
  }
  if (info.level >= 1) {
    const factor = Math.min(1, limit / Math.max(info.width, info.height));
    const width = Math.max(1, Math.round(info.width * factor));
    const height = Math.max(1, Math.round(info.height * factor));
    return { url: `${info.id}/full/!${limit},${limit}/0/default.jpg`, width, height };
  }
  const tile = info.tiles[0];
  if (tile) {
    const scale = tile.scaleFactors.find((s) => Math.ceil(info.width / s) <= tile.width && Math.ceil(info.height / s) <= tile.height);
    if (scale) {
      const width = Math.ceil(info.width / scale);
      const height = Math.ceil(info.height / scale);
      return { url: regionUrl(info, { x: 0, y: 0, w: info.width, h: info.height }, width, height), width, height };
    }
  }
  if (info.sizes.length) {
    const size = info.sizes[0];
    return { url: regionUrl(info, { x: 0, y: 0, w: info.width, h: info.height }, size.width, size.height), ...size };
  }
  throw new Error("The image service offers no size of the whole image the viewer can show.");
}

// The tiles of a level (scale factor `scale`) over a region of the image
// (image pixels): [{ key, scale, x, y, w, h, width, height, url }].
export function tilesOver(info, scale, { x0, y0, x1, y1 }) {
  const tile = info.tiles[0];
  const spanX = tile.width * scale;
  const spanY = tile.height * scale;
  const result = [];
  const c0 = Math.max(0, Math.floor(x0 / spanX));
  const c1 = Math.min(Math.ceil(info.width / spanX) - 1, Math.floor(Math.max(x0, x1 - 1) / spanX));
  const r0 = Math.max(0, Math.floor(y0 / spanY));
  const r1 = Math.min(Math.ceil(info.height / spanY) - 1, Math.floor(Math.max(y0, y1 - 1) / spanY));
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      const x = c * spanX;
      const y = r * spanY;
      const w = Math.min(spanX, info.width - x);
      const h = Math.min(spanY, info.height - y);
      const width = Math.ceil(w / scale);
      const height = Math.ceil(h / scale);
      result.push({ key: `${scale}/${c}/${r}`, scale, x, y, w, h, width, height, url: regionUrl(info, { x, y, w, h }, width, height) });
    }
  }
  return result;
}
