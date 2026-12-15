// A KTX2 image's pixels in node, through three's Basis transcoder: what
// one-tile uses to unpack KTX2 textures and ktx2-colour-shift to compare them.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

let basisModule = null;
export async function basisTranscoder() {
  if (basisModule) return basisModule;
  const require = createRequire(import.meta.url);
  const folder = dirname(require.resolve("three/examples/jsm/libs/basis/basis_transcoder.js"));
  // An Emscripten script (CommonJS) in a package of ES modules.
  const module = { exports: {} };
  new Function("module", "exports", "require", "__dirname", readFileSync(join(folder, "basis_transcoder.js"), "utf8"))(module, module.exports, require, folder);
  basisModule = await module.exports({ wasmBinary: readFileSync(join(folder, "basis_transcoder.wasm")) });
  basisModule.initializeBasis();
  return basisModule;
}

// A KTX2 image's pixels: { data (RGBA), width, height }.
export async function ktx2Pixels(bytes, name = "") {
  const basis = await basisTranscoder();
  const RGBA32 = 13;
  const file = new basis.KTX2File(bytes);
  try {
    if (!file.isValid() || !file.startTranscoding()) throw new Error(`KTX2 texture "${name}" cannot be read`);
    const [width, height] = [file.getWidth(), file.getHeight()];
    const pixels = new Uint8Array(file.getImageTranscodedSizeInBytes(0, 0, 0, RGBA32));
    if (!file.transcodeImage(pixels, 0, 0, 0, RGBA32, 0, -1, -1)) throw new Error(`KTX2 texture "${name}" cannot be decoded`);
    return { data: pixels, width, height };
  } finally {
    file.close();
    file.delete();
  }
}
