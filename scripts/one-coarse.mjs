#!/usr/bin/env node
// A coarse level of detail of a GLB, for a .one4d (docs/one-format.md):
// the geometry simplified (meshoptimizer), parts that share geometry kept
// shared (dedup), the textures scaled down to WebP, then Meshopt.
//
//   node scripts/one-coarse.mjs model.glb model.preview.glb [--ratio 0.05] [--error 0.005] [--texture 512] [--sloppy]
//
// --sloppy: meshoptimizer's sloppy simplifier, which ignores the mesh's
// topology - for scans and photogrammetry, whose texture atlas cuts the
// surface into islands the ordinary simplifier keeps (it stops at those
// seams long before the ratio).
//
// The input's textures must be ones sharp can read (PNG, JPEG, WebP): for a
// model whose textures are KTX2 already, start from its original.
// Big models need memory: node --max-old-space-size=12000 scripts/one-coarse.mjs ...

import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { compactPrimitive, dedup, meshopt, prune, simplify, textureCompress, weld } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";
import { statSync } from "node:fs";

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const index = args.indexOf(`--${name}`);
  return index >= 0 ? Number(args[index + 1]) : fallback;
};
const [input, output] = args.filter((arg, index) => !arg.startsWith("--") && !args[index - 1]?.startsWith("--"));
if (!input || !output) {
  console.error("usage: node scripts/one-coarse.mjs in.glb out.glb [--ratio 0.05] [--error 0.005] [--texture 512]");
  process.exit(2);
}
const ratio = option("ratio", 0.05);
const error = option("error", 0.005);
const texture = option("texture", 512);
const sloppy = args.includes("--sloppy");

// Every indexed triangle list cut to `ratio` of its triangles, the vertices
// no longer used dropped.
function simplifySloppy() {
  return (doc) => {
    for (const mesh of doc.getRoot().listMeshes()) {
      for (const prim of mesh.listPrimitives()) {
        const position = prim.getAttribute("POSITION");
        const indices = prim.getIndices();
        if (!position || !indices || prim.getMode() !== 4) continue;
        const count = position.getCount();
        const positions = new Float32Array(count * 3);
        const element = [0, 0, 0];
        for (let i = 0; i < count; i += 1) positions.set(position.getElement(i, element), i * 3);
        const source = Uint32Array.from(indices.getArray());
        const target = Math.max(3, Math.floor((source.length * ratio) / 3) * 3);
        const [result] = MeshoptSimplifier.simplifySloppy(source, positions, 3, null, target, error);
        indices.setArray(count > 65535 ? new Uint32Array(result) : new Uint16Array(result));
        compactPrimitive(prim);
      }
    }
  };
}

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  "meshopt.decoder": MeshoptDecoder,
  "meshopt.encoder": MeshoptEncoder,
});
const started = Date.now();
const document = await io.read(input);
await document.transform(
  ...(sloppy ? [simplifySloppy()] : [weld(), simplify({ simplifier: MeshoptSimplifier, ratio, error })]),
  dedup(),
  prune(),
  textureCompress({ encoder: sharp, targetFormat: "webp", resize: [texture, texture], quality: 75 }),
  meshopt({ encoder: MeshoptEncoder, level: "medium" }),
);
await io.write(output, document);
const mb = (bytes) => `${(bytes / 1024 / 1024).toFixed(2)} MB`;
console.log(`${output}: ${mb(statSync(output).size)} from ${mb(statSync(input).size)} (ratio ${ratio}, textures ${texture} px) in ${((Date.now() - started) / 1000).toFixed(0)} s`);
