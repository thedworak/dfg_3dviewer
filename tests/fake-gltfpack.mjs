#!/usr/bin/env node
// A stand-in for gltfpack in the tests (one-tile.mjs --gltfpack): it takes
// `-i in.glb -o out.glb` and writes the model again with every texture
// replaced by one KTX2 image (FAKE_KTX2, a file), keeping extras; the
// arguments of every run are appended to FAKE_GLTFPACK_LOG, one line each.
// What it checks is one-tile's side of gltfpack: which files it gives it,
// with which options, and what it does with what comes back.

import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, KHRTextureBasisu } from "@gltf-transform/extensions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";

const args = process.argv.slice(2);
const value = (name) => args[args.indexOf(name) + 1];
if (process.env.FAKE_GLTFPACK_LOG) appendFileSync(process.env.FAKE_GLTFPACK_LOG, `${args.filter((arg) => !arg.includes("/")).join(" ")}\n`);
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });
const document = await io.read(value("-i"));
const ktx2 = new Uint8Array(readFileSync(process.env.FAKE_KTX2));
const textures = document.getRoot().listTextures();
if (textures.length) {
  textures.forEach((texture) => texture.setImage(ktx2).setMimeType("image/ktx2"));
  document.createExtension(KHRTextureBasisu).setRequired(true);
}
// The images WebP and KTX2 extensions it does not write.
document.getRoot().listExtensionsUsed().filter((extension) => extension.extensionName === "EXT_texture_webp").forEach((extension) => extension.dispose());
writeFileSync(value("-o"), await io.writeBinary(document));
