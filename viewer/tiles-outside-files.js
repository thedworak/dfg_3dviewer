import THREE from "./init.js";

// The files a glTF tile names outside itself, its images and buffers,
// for the streaming renderer (tiles.js):
//
// - read the way the tiles are, so from a .one4d too (its plugin's
//   fetchData answers them, as it answers the tiles);
// - an image several tiles name (one-tile.mjs writes a texture that
//   repeats once, in textures/, beside the tiles) decoded once and drawn
//   from one texture on the graphics card: each tile has a copy of the
//   texture object, which shares its source (three.js uploads a source
//   once). The source is an <img>, not an ImageBitmap: the renderer closes
//   a tile's ImageBitmaps when it drops the tile, which would close it for
//   every other tile.
//
// Outside KTX2 images are not covered: three.js' KTX2 extension loads them
// itself.

const IMAGE = /^(?!data:|blob:)[^?#]*\.(?:webp|png|jpe?g|avif)(?:[?#].*)?$/i;
const TYPES = { webp: "image/webp", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", avif: "image/avif" };

// `fetchData(url)`: a Response (or a promise of one) for a URL that a
// plugin of the renderer answers, else null.
export function outsideFiles(fetchData) {
  const images = new Map();
  // "2/../textures/0000.webp" as "textures/0000.webp": GLTFLoader joins a
  // tile's folder and the name as they are.
  const plain = (url) => new URL(url, globalThis.location?.href).href;
  const read = async (url) => {
    const response = await (fetchData(url) ?? fetch(url));
    if (!response.ok) throw new Error(`${url}: ${response.status}`);
    return response.arrayBuffer();
  };

  async function decode(url) {
    const bytes = await read(url);
    const extension = String(url).split(/[?#]/)[0].split(".").pop().toLowerCase();
    const address = URL.createObjectURL(new Blob([bytes], { type: TYPES[extension] || "" }));
    try {
      const image = new Image();
      image.src = address;
      await image.decode();
      const texture = new THREE.Texture(image);
      texture.needsUpdate = true;
      return texture;
    } finally {
      URL.revokeObjectURL(address);
    }
  }

  // A loader for the LoadingManager: GLTFLoader asks it for an image whose
  // name matches IMAGE (its address resolved), expecting a texture.
  const imageLoader = {
    load(address, onLoad, _onProgress, onError) {
      const url = plain(address);
      if (!images.has(url)) {
        const pending = decode(url);
        images.set(url, pending);
        pending.catch(() => images.delete(url));
      }
      images.get(url).then((texture) => onLoad(texture.clone()), onError);
    },
  };

  // A GLTFLoader plugin: a buffer view of a buffer named by its address
  // (a .gltf tile with its .bin beside it).
  const bufferPlugin = (parser) => {
    const buffers = new Map();
    return {
      name: "ONE4D_OUTSIDE_BUFFERS",
      loadBufferView(index) {
        const view = parser.json.bufferViews?.[index];
        const buffer = parser.json.buffers?.[view?.buffer];
        if (!buffer?.uri || buffer.uri.startsWith("data:") || view.extensions?.EXT_meshopt_compression) return null;
        if (!buffers.has(view.buffer)) buffers.set(view.buffer, read(plain(THREE.LoaderUtils.resolveURL(buffer.uri, parser.options.path))));
        return buffers.get(view.buffer).then((bytes) => bytes.slice(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength));
      },
    };
  };

  return {
    pattern: IMAGE,
    imageLoader,
    bufferPlugin,
    dispose() {
      images.forEach((pending) => pending.then((texture) => texture.dispose(), () => {}));
      images.clear();
    },
  };
}
