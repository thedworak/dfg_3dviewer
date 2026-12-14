import { imageInfoUrlOf } from "./image-service.js";

// A IIIF Presentation manifest of images (3, or 2): Canvases each painted
// with an Image, with no Scene - a book, an album, a set of photographs -
// opened as a set of 2D images (image2d.js): the filmstrip, the grid, the
// image tools on each.
//
//   3  items: [Canvas { label, thumbnail, items: [AnnotationPage { items:
//      [Annotation { motivation: "painting", body: Image | Choice }] }] }]
//   2  sequences[0].canvases: [{ label, images: [{ resource: Image }] }]
//
// An Image with an image service (ImageService2/3) is shown from its tiles
// (deep zoom): its info.json, read when it is shown; else its file.

const asArray = (value) => (Array.isArray(value) ? value : value == null ? [] : [value]);
const idOf = (value) => (typeof value === "string" ? value : value?.id || value?.["@id"] || "");
const typeOf = (value) => String(value?.type || value?.["@type"] || "").replace(/^dctypes:/, "");

function labelOf(value, language) {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return labelOf(value[0], language);
  if (value && typeof value === "object") {
    if (value["@value"]) return String(value["@value"]);
    const keys = Object.keys(value);
    const key = keys.find((k) => k === language) || keys.find((k) => k === "none") || keys.find((k) => k === "en") || keys[0];
    return key ? asArray(value[key]).join(" ") : "";
  }
  return "";
}

// The first Image of a body (a Choice: its first item).
function imageOf(body) {
  for (const entry of asArray(body)) {
    if (typeOf(entry) === "Choice") {
      const image = imageOf(entry.items || entry.item);
      if (image) return image;
    } else if (typeOf(entry) === "Image" || entry?.service || /\.(jpe?g|png|webp|avif|gif|bmp|tiff?)(?:[?#]|$)/i.test(idOf(entry))) {
      return entry;
    }
  }
  return null;
}

function canvasesOf(manifest) {
  if (typeOf(manifest) === "Manifest" || manifest?.items) {
    return asArray(manifest.items).filter((item) => typeOf(item) === "Canvas").map((canvas) => ({
      canvas,
      image: imageOf(asArray(canvas.items).flatMap((page) => asArray(page?.items))
        .filter((annotation) => asArray(annotation?.motivation).includes("painting"))
        .map((annotation) => annotation.body)),
    }));
  }
  return asArray(asArray(manifest?.sequences)[0]?.canvases).map((canvas) => ({
    canvas,
    image: imageOf(asArray(canvas.images).map((annotation) => annotation?.resource)),
  }));
}

// Has the manifest Scenes (a 3D manifest)?
function hasScenes(manifest) {
  return asArray(manifest?.items).some((item) => typeOf(item) === "Scene");
}

// The images of a manifest of images, as image2d.js items, or null:
// [{ name, url?, infoUrl?, thumbnail?, width?, height? }].
export function manifestImageItems(manifest, { baseUrl = null, language = "en" } = {}) {
  if (!manifest || typeof manifest !== "object" || hasScenes(manifest)) return null;
  const resolve = (url) => {
    if (!url) return "";
    try {
      return baseUrl ? new URL(url, baseUrl).href : url;
    } catch {
      return url;
    }
  };
  const items = canvasesOf(manifest)
    .filter(({ image }) => image && (idOf(image) || imageInfoUrlOf(image)))
    .map(({ canvas, image }, index) => {
      const infoUrl = imageInfoUrlOf(image);
      const url = idOf(image);
      const thumbnail = idOf(asArray(canvas.thumbnail)[0] || asArray(image.thumbnail)[0]);
      const name = labelOf(canvas.label, language) || labelOf(image.label, language) || `${index + 1}`;
      return {
        name,
        ...(url ? { url: resolve(url) } : {}),
        ...(infoUrl ? { infoUrl: resolve(infoUrl) } : {}),
        ...(thumbnail ? { thumbnail: resolve(thumbnail) } : {}),
      };
    });
  return items.length ? items : null;
}

// What the viewer opens first for a set: the first image's info.json (deep
// zoom), else its file.
export function firstImageUrl(items) {
  return items[0].infoUrl || items[0].url;
}
