// A light first level of a GLB, made in the browser for "Save as .one4d"
// (one-export.js): what scripts/one-coarse.mjs makes on a server, so that a
// .one4d saved from the viewer shows its model after a few MB, not after
// the whole file (the finest level then streams in behind it).
//
// - every triangle list simplified (meshoptimizer) towards a budget of
//   triangles for the whole model; a scan or photogrammetry, whose texture
//   atlas cuts the surface into islands the ordinary simplifier keeps, falls
//   back to the sloppy simplifier;
// - the textures scaled down (TEXTURE_SIZE) and written as WebP (JPEG/PNG
//   where the browser cannot write WebP);
// - unused data pruned, shared data kept shared, then Meshopt compression.
//
// Loaded on first use: gltf-transform and meshoptimizer are a chunk of
// their own.

// Below this a GLB is light already: no second level.
export const COARSE_MIN_BYTES = 8 * 1024 * 1024;
// The coarse level's budget for the whole model, and the share of the
// original it never goes over.
const TARGET_TRIANGLES = 250_000;
const MAX_RATIO = 0.25;
const SIMPLIFY_ERROR = 0.01;
const TEXTURE_SIZE = 1024;
// The coarse level is kept only when it is at most this share of the full one.
const MAX_SHARE = 0.5;

async function encodeImage(bytes, mimeType) {
  const bitmap = await createImageBitmap(new Blob([bytes], { type: mimeType }));
  const scale = Math.min(1, TEXTURE_SIZE / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = typeof OffscreenCanvas === "function" ? new OffscreenCanvas(width, height) : Object.assign(document.createElement("canvas"), { width, height });
  const context = canvas.getContext("2d");
  context.imageSmoothingQuality = "high";
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close?.();
  const toBlob = (type, quality) => (canvas.convertToBlob
    ? canvas.convertToBlob({ type, quality })
    : new Promise((resolve) => canvas.toBlob(resolve, type, quality)));
  let blob = await toBlob("image/webp", 0.8);
  // No WebP writer (Safari): the source's own kind.
  if (blob?.type !== "image/webp") blob = await toBlob(mimeType === "image/jpeg" ? "image/jpeg" : "image/png", 0.85);
  if (!blob) throw new Error("the browser could not write the texture");
  return { data: new Uint8Array(await blob.arrayBuffer()), mimeType: blob.type };
}

// GLB bytes -> { bytes, triangles: [before, after] }, or null when a light
// level would not be lighter (a small or already light model). Throws on a
// GLB it cannot read (Draco, which needs its decoder, for one).
export async function buildCoarseGlb(glb, { onProgress = () => {} } = {}) {
  const [{ WebIO }, { ALL_EXTENSIONS, EXTTextureWebP }, { compactPrimitive, dedup, meshopt, prune }, { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier }] = await Promise.all([
    import("@gltf-transform/core"),
    import("@gltf-transform/extensions"),
    import("@gltf-transform/functions"),
    import("meshoptimizer"),
  ]);
  await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
  const io = new WebIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
    "meshopt.decoder": MeshoptDecoder,
    "meshopt.encoder": MeshoptEncoder,
  });
  onProgress("read");
  const document = await io.readBinary(glb);
  const root = document.getRoot();

  // Triangle lists, the same primitive once (an instanced mesh shares it).
  const prims = [...new Set(root.listMeshes().flatMap((mesh) => mesh.listPrimitives()))]
    .filter((prim) => prim.getMode() === 4 && prim.getAttribute("POSITION"));
  const triangleCount = (prim) => (prim.getIndices()?.getCount() ?? prim.getAttribute("POSITION").getCount()) / 3;
  const before = prims.reduce((sum, prim) => sum + triangleCount(prim), 0);
  const ratio = Math.min(MAX_RATIO, TARGET_TRIANGLES / Math.max(1, before));

  onProgress("simplify");
  for (const prim of prims) {
    const position = prim.getAttribute("POSITION");
    const count = position.getCount();
    const positions = new Float32Array(count * 3);
    const element = [0, 0, 0];
    for (let i = 0; i < count; i += 1) positions.set(position.getElement(i, element), i * 3);
    let indices = prim.getIndices();
    const source = indices ? Uint32Array.from(indices.getArray()) : Uint32Array.from({ length: count }, (_, i) => i);
    const target = Math.max(3, Math.floor((source.length * ratio) / 3) * 3);
    if (target >= source.length) continue;
    let [result] = MeshoptSimplifier.simplify(source, positions, 3, target, SIMPLIFY_ERROR);
    // Stopped far above the target at the atlas' seams: the sloppy one.
    if (result.length > target * 2) [result] = MeshoptSimplifier.simplifySloppy(source, positions, 3, null, target, SIMPLIFY_ERROR);
    if (!result.length) continue;
    const array = count > 65535 ? new Uint32Array(result) : new Uint16Array(result);
    if (!indices) {
      indices = document.createAccessor().setType("SCALAR").setBuffer(position.getBuffer());
      prim.setIndices(indices);
    }
    indices.setArray(array);
    compactPrimitive(prim);
  }
  const after = prims.reduce((sum, prim) => sum + triangleCount(prim), 0);

  onProgress("textures");
  let webp = false;
  for (const texture of root.listTextures()) {
    const mimeType = texture.getMimeType();
    // KTX2 and others the browser cannot draw: as they are.
    if (!["image/png", "image/jpeg", "image/webp"].includes(mimeType)) continue;
    try {
      const { data, mimeType: written } = await encodeImage(texture.getImage(), mimeType);
      if (data.byteLength >= texture.getImage().byteLength && written === mimeType) continue;
      texture.setImage(data).setMimeType(written);
      if (texture.getURI()) texture.setURI(texture.getURI().replace(/\.\w+$/, `.${written.split("/")[1]}`));
      webp ||= written === "image/webp";
    } catch (_error) {
      // Kept at full size.
    }
  }
  if (webp) document.createExtension(EXTTextureWebP).setRequired(true);

  onProgress("compress");
  await document.transform(dedup(), prune(), meshopt({ encoder: MeshoptEncoder, level: "medium" }));
  const bytes = await io.writeBinary(document);
  if (bytes.byteLength > glb.byteLength * MAX_SHARE) return null;
  return { bytes, triangles: [before, after] };
}
