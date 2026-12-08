#!/usr/bin/env node
// The Pagoda with two reconstructions of its top (viewer/examples/pagoda/
// Pagoda_Variants.one4d, docs/one-format.md "Reconstruction variants"):
// reconstruction variants and the Level of Certainty of parts in one
// .one4d.
//
// The story is invented, as the pagoda is (the project's own model): the
// top roof and the finial burnt in 1886; two reconstructions of them stand
// side by side in the file:
//
// - "print": the steep top roof and the nine-ring finial the model has,
//   after a woodblock print of 1830 (indirect source: certainty C);
// - "analogy": a lower top roof, as the storeys below, and a five-ring
//   finial, by analogy with pagodas of the region (certainty D).
//
// Parts: "body" (the rest, surveyed: A) and one part per variant, each a
// .gltf whose textures (KTX2, from Pagoda-progressive.glb) are shared
// files - the second variant reads no texture again. The viewer reads a
// variant's part only when it is shown or compared.
//
//   node scripts/build-pagoda-variants.mjs [out.one4d]

import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { deflateRawSync } from "node:zlib";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { cloneDocument, meshopt, prune } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import { writeOneContainer } from "../viewer/one/one-container.js";
import { Builder } from "./pagoda/builder.mjs";
import { MATERIALS, buildPagoda } from "./pagoda/pagoda.mjs";

const OUT = process.argv[2] || "viewer/examples/pagoda/Pagoda_Variants.one4d";
const MODEL = "viewer/examples/pagoda/Pagoda-progressive.glb";
const PREVIEW = "viewer/examples/gallery/pagoda/Pagoda-progressive_side45.png";
const CROWN = ["Roof 3", "Finial"];
// The second reconstruction: the top roof as low as the ones below, its
// corners turned up a little more, and five rings.
const ANALOGY = { top: { rise: 1.2, pow: 1.5, lift: 0.5 }, rings: 5 };

const text = (en, pl, de) => ({ en: [en], pl: [pl], de: [de] });

async function io() {
  await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
  return new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
    "meshopt.decoder": MeshoptDecoder,
    "meshopt.encoder": MeshoptEncoder,
  });
}

// The model with only the nodes `keep` says yes to (the root stays).
async function withNodes(source, keep) {
  const document = cloneDocument(source);
  const root = document.getRoot().listScenes()[0].listChildren()[0];
  root.listChildren().forEach((node) => {
    if (!keep(node.getName())) node.dispose();
  });
  await document.transform(prune());
  return document;
}

// The crown's meshes rebuilt from the pagoda's generator with `options`:
// a primitive per material, the model's own materials (and so textures).
function rebuildCrown(document, options) {
  const builder = new Builder(MATERIALS);
  buildPagoda(builder, options);
  const buffer = document.getRoot().listBuffers()[0];
  const materials = new Map(document.getRoot().listMaterials().map((material) => [material.getName(), material]));
  for (const node of document.getRoot().listNodes().filter((node) => CROWN.includes(node.getName()))) {
    const mesh = node.getMesh();
    mesh.listPrimitives().forEach((primitive) => primitive.dispose());
    for (const [name, b] of builder.parts.get(node.getName())) {
      const material = materials.get(name);
      if (!material) throw new Error(`${node.getName()}: no material ${name} in the model`);
      const count = b.p.length / 3;
      mesh.addPrimitive(document.createPrimitive()
        .setAttribute("POSITION", document.createAccessor().setType("VEC3").setArray(new Float32Array(b.p)).setBuffer(buffer))
        .setAttribute("NORMAL", document.createAccessor().setType("VEC3").setArray(new Float32Array(b.n)).setBuffer(buffer))
        .setAttribute("TEXCOORD_0", document.createAccessor().setType("VEC2").setArray(new Float32Array(b.uv)).setBuffer(buffer))
        .setIndices(document.createAccessor().setType("SCALAR").setArray(count > 65535 ? new Uint32Array(b.i) : new Uint16Array(b.i)).setBuffer(buffer))
        .setMaterial(material));
    }
  }
}

// `document` as mesh/<name>.gltf with its .bin, its images in
// mesh/textures/ named by their content: the same texture in two parts is
// one file of the container.
async function asGltf(io, document, name, files) {
  await document.transform(meshopt({ encoder: MeshoptEncoder, level: "medium" }));
  const { json, resources } = await io.writeJSON(document, { basename: name });
  (json.images || []).forEach((image) => {
    const data = resources[image.uri];
    const ext = image.mimeType === "image/ktx2" ? "ktx2" : image.uri.split(".").pop();
    const hash = createHash("sha256").update(data).digest("hex").slice(0, 12);
    const path = `textures/${image.name || "image"}-${hash}.${ext}`;
    files[`mesh/${path}`] = new Uint8Array(data);
    image.uri = path;
  });
  (json.buffers || []).forEach((buffer) => {
    files[`mesh/${buffer.uri}`] = new Uint8Array(resources[buffer.uri]);
  });
  files[`mesh/${name}.gltf`] = new TextEncoder().encode(JSON.stringify(json));
  return `mesh/${name}.gltf`;
}

async function main() {
  const reader = await io();
  const model = await reader.read(MODEL);
  const files = { "meta/preview.png": new Uint8Array(readFileSync(PREVIEW)) };
  const body = await asGltf(reader, await withNodes(model, (name) => !CROWN.includes(name)), "body", files);
  const print = await asGltf(reader, await withNodes(model, (name) => CROWN.includes(name)), "crown-print", files);
  const analogyDocument = await withNodes(model, (name) => CROWN.includes(name));
  rebuildCrown(analogyDocument, ANALOGY);
  const analogy = await asGltf(reader, analogyDocument, "crown-analogy", files);

  const one = {
    format: "one",
    version: "0.1",
    generator: "build-pagoda-variants.mjs",
    created: new Date().toISOString(),
    title: "Pagoda Variants - The One",
    units: "m",
    upAxis: "Y",
    preview: "meta/preview.png",
    metadata: {
      creator: "ExPlora4D",
      rights: "https://creativecommons.org/publicdomain/zero/1.0/",
      description: "Synthetic example: the pagoda is the project's own model; the fire of 1886, the print of 1830 and both reconstructions of the top are invented to show reconstruction variants and the certainty of parts.",
      provenance: [
        { activity: "modelling", method: "procedural model (scripts/pagoda/)", source: MODEL },
        { activity: "reconstruction", method: "the top roof and finial after a woodblock print (1830)", target: print },
        { activity: "reconstruction", method: "the top roof and finial by analogy with pagodas of the region", parameters: ANALOGY, target: analogy },
        { activity: "packing", software: "scripts/build-pagoda-variants.mjs" },
      ],
    },
    parts: [
      { id: "body", kind: "mesh", role: "primary", label: "The pagoda below the top roof (surveyed)", certainty: "A", path: body },
      { id: "crown-print", kind: "mesh", label: "Top roof and finial after the print of 1830", certainty: "C", path: print },
      { id: "crown-analogy", kind: "mesh", label: "Top roof and finial by analogy", certainty: "D", path: analogy },
    ],
    variants: {
      label: text("Top roof and finial", "Górny dach i iglica", "Oberstes Dach und Spitze"),
      description: text(
        "Burnt in 1886; two reconstructions.",
        "Spłonęły w 1886 roku; dwie rekonstrukcje.",
        "1886 verbrannt; zwei Rekonstruktionen.",
      ),
      active: "print",
      items: [
        {
          id: "print",
          label: text("After the print of 1830", "Według drzewrytu z 1830", "Nach dem Holzschnitt von 1830"),
          description: text(
            "A steep top roof and a nine-ring finial, as a woodblock print of 1830 shows them.",
            "Stromy górny dach i iglica o dziewięciu pierścieniach, jak na drzeworycie z 1830 roku.",
            "Ein steiles oberstes Dach und eine Spitze mit neun Ringen, wie ein Holzschnitt von 1830 sie zeigt.",
          ),
          source: "Woodblock print, 1830 (invented for this example)",
          parts: ["crown-print"],
        },
        {
          id: "analogy",
          label: text("By analogy", "Przez analogię", "Nach Analogie"),
          description: text(
            "A lower top roof, as the storeys below, and a five-ring finial, by analogy with pagodas of the region.",
            "Niższy górny dach, jak na kondygnacjach poniżej, i iglica o pięciu pierścieniach – przez analogię z pagodami regionu.",
            "Ein niedrigeres oberstes Dach wie bei den Geschossen darunter und eine Spitze mit fünf Ringen, nach Analogie mit Pagoden der Region.",
          ),
          parts: ["crown-analogy"],
        },
      ],
    },
    certainty: {
      label: text("Level of Certainty (LoC)", "Poziom pewności (LoC)", "Grad der Gewissheit (LoC)"),
      min: 0,
      max: 10,
      unassessedColor: "#9ca3af",
      opacity: 0.4,
      levels: [
        { value: 10, code: "A", symbol: "✓", color: "#1a9850", label: text("Preserved / surveyed", "Stan zachowany / pomiar", "Erhalten / vermessen") },
        { value: 8, code: "B", symbol: "■", color: "#2166ac", label: text("Direct documentation", "Dokumentacja bezpośrednia", "Direkte Dokumentation") },
        { value: 6, code: "C", symbol: "▲", color: "#ffd400", label: text("Indirect sources", "Źródła pośrednie", "Indirekte Quellen") },
        { value: 4, code: "D", symbol: "≈", color: "#f46d00", label: text("Analogy", "Analogia", "Analogie") },
        { value: 0, code: "E", symbol: "?", color: "#c51b7d", label: text("Hypothesis", "Hipoteza", "Hypothese") },
      ],
    },
  };
  const { bytes, manifest: written, problems } = await writeOneContainer(one, files, {
    deflate: (data) => new Uint8Array(deflateRawSync(data, { level: 9 })),
  });
  problems.forEach((problem) => console.warn(`${problem.level}: ${problem.message}`));
  writeFileSync(OUT, bytes);
  const mb = (value) => `${(value / 1024 / 1024).toFixed(2)} MB`;
  const stored = (path) => written.files[path].length ?? written.files[path].size;
  const filesOf = (path) => {
    const json = JSON.parse(new TextDecoder().decode(files[path]));
    return [path, ...[...(json.buffers || []), ...(json.images || [])].map((item) => `mesh/${item.uri}`)];
  };
  const bodyFiles = new Set(filesOf(body));
  console.log(`${OUT}: ${mb(bytes.byteLength)}, ${Object.keys(written.files).length} files`);
  console.log(`  body: ${mb([...bodyFiles].reduce((sum, path) => sum + stored(path), 0))}`);
  for (const path of [print, analogy]) {
    const more = filesOf(path).filter((name) => !bodyFiles.has(name));
    console.log(`  ${path}: ${mb(more.reduce((sum, name) => sum + stored(name), 0))} more (${more.length} files)`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
