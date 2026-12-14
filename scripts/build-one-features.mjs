#!/usr/bin/env node
// Examples of what a .one4d holds besides a model (docs/one-format.md),
// each with its AIM3D manifest in viewer/manifesto/examples:
//
// - viewer/examples/pagoda/Pagoda_Features.one4d - the pagoda and a stone
//   stele in front of it, signed: the stele leans over the years (a vertex
//   animation texture, `deformation`), its surface is assessed area by
//   area (`certaintyMask`), and the scene manifest has two Scenes (the
//   pagoda with the stele; the stele alone, close up).
// - viewer/examples/pagoda/Stele_Compare.one4d - the stele as surveyed in
//   2025, compared with an earlier survey kept inside it as another .one4d
//   (`compare.model`).
// - viewer/examples/volumes/Amphora_CT.one4d - the amphora's CT scan as a
//   part of kind `volume`.
//
// The story is invented, as the pagoda is. The stele is made here: a slab
// of 1.0 × 2.2 × 0.3 m, its faces subdivided so it can lean. The key that
// signs Pagoda_Features.one4d is made at each build and thrown away; its
// public half is written next to the file (Pagoda_Features.pub.jwk).
//
// The manifests: viewer/manifesto/examples/pagoda-aim3d-local-one-features
// .json, pagoda-aim3d-local-one-compare.json, volumes-aim3d-amphora-one.json.
//
//   node scripts/build-one-features.mjs

import { writeFileSync } from "node:fs";
import { readFileSync } from "node:fs";
import { deflateRawSync } from "node:zlib";
import { Document, NodeIO } from "@gltf-transform/core";
import sharp from "sharp";
import { writeOneContainer } from "../viewer/one/one-container.js";
import { buildDeformation } from "../viewer/one/one-deformation.js";
import { generateSigningKey } from "../viewer/one/one-signature.js";

const PAGODA = "viewer/examples/pagoda";
const text = (en, pl, de) => ({ en: [en], pl: [pl], de: [de] });
const deflate = (data) => new Uint8Array(deflateRawSync(data, { level: 9 }));
const json = (value) => new TextEncoder().encode(JSON.stringify(value, null, 2));

const CERTAINTY = {
  levels: [
    { value: 10, code: "A", symbol: "✓", color: "#1a9850", label: text("Preserved / surveyed", "Stan zachowany / pomiar", "Erhalten / vermessen") },
    { value: 8, code: "B", symbol: "■", color: "#2166ac", label: text("Direct documentation", "Dokumentacja bezpośrednia", "Direkte Dokumentation") },
    { value: 6, code: "C", symbol: "▲", color: "#ffd400", label: text("Indirect sources", "Źródła pośrednie", "Indirekte Quellen") },
    { value: 4, code: "D", symbol: "≈", color: "#f46d00", label: text("Analogy", "Analogia", "Analogie") },
    { value: 0, code: "E", symbol: "?", color: "#c51b7d", label: text("Hypothesis", "Hipoteza", "Hypothese") },
  ],
};

// --- The stele ---

const STELE = { width: 1.0, height: 2.2, depth: 0.3, x: 0, z: 10.5 };
const SEGMENTS = { x: 6, y: 16, z: 2 };

// The slab's vertices at rest (its base centred at the origin), with
// normals and UVs: each face a grid. UVs: u along the face's width, v from
// the top (0) to the foot (1), so the mask's rows run down the stone.
function steleGeometry() {
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];
  const { width: w, height: h, depth: d } = STELE;
  // A face: its origin corner, its two edges, its normal, its grid.
  const face = (origin, along, up, normal, nu, nv) => {
    const start = positions.length / 3;
    for (let j = 0; j <= nv; j += 1) {
      for (let i = 0; i <= nu; i += 1) {
        const a = i / nu;
        const b = j / nv;
        positions.push(...origin.map((value, c) => value + along[c] * a + up[c] * b));
        normals.push(...normal);
        uvs.push(a, 1 - (origin[1] + up[1] * b) / h);
      }
    }
    for (let j = 0; j < nv; j += 1) {
      for (let i = 0; i < nu; i += 1) {
        const k = start + j * (nu + 1) + i;
        indices.push(k, k + 1, k + nu + 2, k, k + nu + 2, k + nu + 1);
      }
    }
  };
  face([-w / 2, 0, d / 2], [w, 0, 0], [0, h, 0], [0, 0, 1], SEGMENTS.x, SEGMENTS.y); // front
  face([w / 2, 0, -d / 2], [-w, 0, 0], [0, h, 0], [0, 0, -1], SEGMENTS.x, SEGMENTS.y); // back
  face([w / 2, 0, d / 2], [0, 0, -d], [0, h, 0], [1, 0, 0], SEGMENTS.z, SEGMENTS.y); // right
  face([-w / 2, 0, -d / 2], [0, 0, d], [0, h, 0], [-1, 0, 0], SEGMENTS.z, SEGMENTS.y); // left
  face([-w / 2, h, d / 2], [w, 0, 0], [0, 0, -d], [0, 1, 0], SEGMENTS.x, SEGMENTS.z); // top
  return { positions: new Float32Array(positions), normals: new Float32Array(normals), uvs: new Float32Array(uvs), indices: new Uint32Array(indices) };
}

// The stele leaning forward (away from the pagoda) by `degrees` about its
// front foot, sunk by `sink` metres, its upper part bowed a little more.
function leaned(positions, degrees, sink) {
  const out = new Float32Array(positions.length);
  const pivotZ = STELE.depth / 2;
  for (let i = 0; i < positions.length; i += 3) {
    const [x, y, z] = [positions[i], positions[i + 1], positions[i + 2]];
    const angle = (degrees * Math.PI) / 180 * (1 + 0.15 * (y / STELE.height) ** 2);
    const dz = z - pivotZ;
    out[i] = x;
    out[i + 1] = y * Math.cos(angle) - dz * Math.sin(angle) - sink;
    out[i + 2] = pivotZ + y * Math.sin(angle) + dz * Math.cos(angle);
  }
  return out;
}

// A GLB of the stele with these positions (uncompressed: the deformation
// builder reads its vertices).
async function steleGlb(positions, { noise = 0 } = {}) {
  const geometry = steleGeometry();
  const moved = positions.slice();
  if (noise) {
    // Another survey: a few millimetres off, the same vertices.
    for (let i = 0; i < moved.length; i += 1) moved[i] += Math.sin(i * 12.9898) * noise;
  }
  const document = new Document();
  const buffer = document.createBuffer();
  const accessor = (array, type) => document.createAccessor().setArray(array).setType(type).setBuffer(buffer);
  const material = document.createMaterial("Granite").setBaseColorFactor([0.36, 0.35, 0.33, 1]).setRoughnessFactor(0.9).setMetallicFactor(0);
  const primitive = document.createPrimitive()
    .setAttribute("POSITION", accessor(moved, "VEC3"))
    .setAttribute("NORMAL", accessor(geometry.normals, "VEC3"))
    .setAttribute("TEXCOORD_0", accessor(geometry.uvs, "VEC2"))
    .setIndices(accessor(geometry.indices, "SCALAR"))
    .setMaterial(material);
  const mesh = document.createMesh("Stele").addPrimitive(primitive);
  const node = document.createNode("Stele").setMesh(mesh);
  document.createScene("Stele").addChild(node);
  return new NodeIO().writeBinary(document);
}

// Which parts of the stone were measured (A, the shaft), which follow an
// old photograph (C, the top, broken off in 1944 and put back), and a
// strip along its left edge, weathered away, not assessed (alpha 0).
async function steleMask() {
  const size = 64;
  const raw = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const i = (y * size + x) * 4;
      const top = y < size * 0.3;
      raw[i] = top ? 6 : 10;
      raw[i + 1] = top ? 160 : 90;
      raw[i + 2] = 60;
      raw[i + 3] = x < size * 0.12 && !top ? 0 : 255;
    }
  }
  return new Uint8Array(await sharp(raw, { raw: { width: size, height: size, channels: 4 } }).png().toBuffer());
}

const placeStele = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, STELE.x, 0, STELE.z, 1];

// --- The scene manifest of Pagoda_Features: two Scenes ---

function featuresScene() {
  const base = "https://explora4d.eu/examples/pagoda/features";
  const point = (x, y, z) => ({ type: "PointSelector", x, y, z });
  const scene = (key, label, parts, camera, comments) => {
    const id = `${base}/scene/${key}`;
    return {
      id,
      type: "Scene",
      label,
      items: [{
        id: `${id}/page`,
        type: "AnnotationPage",
        items: [
          ...parts.map((part) => ({
            id: `${id}/model/${part}`,
            type: "Annotation",
            motivation: ["painting"],
            body: { id: `./mesh/${part}`, type: "Model", format: "model/gltf-binary" },
            target: { id, type: "Scene" },
          })),
          {
            id: `${id}/camera`,
            type: "Annotation",
            motivation: ["painting"],
            body: { type: "PerspectiveCamera", fieldOfView: 45, lookAt: point(...camera.target) },
            target: { type: "SpecificResource", source: { id, type: "Scene" }, selector: [point(...camera.position)] },
          },
        ],
      }],
      annotations: [{
        id: `${id}/comments`,
        type: "AnnotationPage",
        items: comments.map((comment, index) => ({
          id: `${id}/comment/${index}`,
          type: "Annotation",
          motivation: ["commenting"],
          label: comment.label,
          body: {
            type: "Choice",
            items: Object.entries(comment.text).map(([language, [value]]) => ({ type: "TextualBody", value, format: "text/plain", language: [language] })),
          },
          target: { id, type: "Scene" },
          AIM3DViewer: { point: comment.point },
        })),
      }],
    };
  };
  const steleTop = [STELE.x, STELE.height + 0.05, STELE.z + 0.3];
  return {
    "@context": "http://iiif.io/api/presentation/4/context.json",
    id: `${base}/scene.json`,
    type: "Manifest",
    label: text("The pagoda and its stele", "Pagoda i jej stela", "Die Pagode und ihre Stele"),
    items: [
      scene("pagoda", text("The pagoda and the stele", "Pagoda i stela", "Pagode und Stele"), ["pagoda.glb", "stele.glb"],
        { position: [16, 9, 30], target: [0, 6, 2] },
        [{
          label: text("The stele", "Stela", "Die Stele"),
          text: text(
            "Set up in 1615 when the pagoda was built; it has leant forward ever since. Play the timeline to see it lean.",
            "Postawiona w 1615 roku razem z pagodą; od tamtej pory pochyla się do przodu. Odtwórz oś czasu, żeby zobaczyć, jak się pochyla.",
            "1615 mit der Pagode errichtet; seitdem neigt sie sich nach vorn. Die Zeitleiste abspielen, um sie sich neigen zu sehen."),
          point: steleTop,
        }]),
      scene("stele", text("The stele, close up", "Stela z bliska", "Die Stele aus der Nähe"), ["stele.glb"],
        { position: [5.2, 2.6, 18.2], target: [0, 1.1, 10.8] },
        [{
          label: text("The top, put back", "Zwieńczenie, osadzone ponownie", "Die Spitze, wieder aufgesetzt"),
          text: text(
            "Broken off in 1944 and put back after a photograph: certainty C. The shaft below is surveyed (A); its weathered left edge is not assessed.",
            "Odłamane w 1944 roku i osadzone z powrotem według fotografii: pewność C. Trzon poniżej jest zmierzony (A); zwietrzała lewa krawędź nie jest oceniona.",
            "1944 abgebrochen und nach einer Fotografie wieder aufgesetzt: Gewissheit C. Der Schaft darunter ist vermessen (A); seine verwitterte linke Kante ist nicht bewertet."),
          point: [STELE.x + 1.1, STELE.height - 0.2, STELE.z + 0.4],
        }]),
    ],
    AIM3DViewer: { version: "1.4", certainty: CERTAINTY },
  };
}

// --- The files ---

async function buildFeatures() {
  const geometry = steleGeometry();
  const stages = [
    { year: 1615, positions: leaned(geometry.positions, 0, 0) },
    { year: 1890, positions: leaned(geometry.positions, 3.5, 0.05) },
    { year: 2025, positions: leaned(geometry.positions, 8, 0.14) },
  ];
  const glbs = await Promise.all(stages.map((stage) => steleGlb(stage.positions)));
  const { png, deformation } = buildDeformation(stages.map((stage, index) => ({ year: stage.year, glb: glbs[index] })));
  const key = await generateSigningKey();
  const one = {
    format: "one",
    version: "0.1",
    generator: "build-one-features.mjs",
    title: "Pagoda Features - The One",
    units: "m",
    upAxis: "Y",
    preview: "meta/preview.png",
    scene: "meta/scene.json",
    parts: [
      { id: "pagoda", kind: "mesh", role: "primary", label: "Pagoda", certainty: "A", lods: ["mesh/pagoda.preview.glb", "mesh/pagoda.glb"] },
      {
        id: "stele",
        kind: "mesh",
        label: "Stele",
        // The finest level as it stands today; the texture moves it.
        path: "mesh/stele.glb",
        transform: placeStele,
        // No level of its own: the mask says it area by area, and where
        // it says nothing the stone is not assessed.
        certaintyMask: "certainty/stele.png",
        deformation: { path: "mesh/stele.deformation.png", ...deformation },
      },
    ],
    timeline: {
      // Opened today: the stele as it leans now.
      year: 2025,
      stages: [
        { year: 1615, label: "Built", parts: ["pagoda", "stele"], type: "documented" },
        { year: 1890, label: "Survey of 1890", parts: ["pagoda", "stele"], type: "documented" },
        { year: 2025, label: "Today", parts: ["pagoda", "stele"], type: "documented" },
      ],
    },
    certainty: CERTAINTY,
  };
  const files = {
    "meta/preview.png": new Uint8Array(readFileSync("viewer/examples/gallery/pagoda/Pagoda-progressive_side45.png")),
    "meta/scene.json": json(featuresScene()),
    "mesh/pagoda.preview.glb": new Uint8Array(readFileSync(`${PAGODA}/Pagoda-progressive.preview.glb`)),
    "mesh/pagoda.glb": new Uint8Array(readFileSync(`${PAGODA}/Pagoda-progressive.glb`)),
    "mesh/stele.glb": glbs.at(-1),
    "mesh/stele.deformation.png": png,
    "certainty/stele.png": await steleMask(),
  };
  const out = `${PAGODA}/Pagoda_Features.one4d`;
  const { bytes, problems } = await writeOneContainer(one, files, {
    deflate,
    sign: { privateKey: key.privateKey, signer: { name: "ExPlora4D examples" } },
  });
  report(out, bytes, problems);
  writeFileSync(`${PAGODA}/Pagoda_Features.pub.jwk`, `${JSON.stringify({ ...key.publicKey, kid: key.keyId }, null, 2)}\n`);
  return { geometry };
}

async function buildCompare({ geometry }) {
  const today = await steleGlb(leaned(geometry.positions, 8, 0.14));
  const earlier = await steleGlb(leaned(geometry.positions, 7.2, 0.12), { noise: 0.004 });
  const survey = (title, path, glb) => writeOneContainer({
    format: "one", version: "0.1", generator: "build-one-features.mjs", title, units: "m", upAxis: "Y",
    parts: [{ id: "stele", kind: "mesh", role: "primary", path }],
  }, { [path]: glb }, { deflate });
  const before = await survey("Survey of 2019", "mesh/stele-2019.glb", earlier);
  const one = {
    format: "one",
    version: "0.1",
    generator: "build-one-features.mjs",
    title: "Stele Compare - The One",
    units: "m",
    upAxis: "Y",
    parts: [{ id: "stele", kind: "mesh", role: "primary", label: "Survey of 2025", path: "mesh/stele-2025.glb" }],
    compare: { model: "compare/stele-2019.one4d", label: "Survey of 2019", originalLabel: "Survey of 2025", mode: "swipe" },
  };
  const out = `${PAGODA}/Stele_Compare.one4d`;
  const { bytes, problems } = await writeOneContainer(one, { "mesh/stele-2025.glb": today, "compare/stele-2019.one4d": before.bytes }, { deflate });
  report(out, bytes, problems);
}

async function buildVolume() {
  const one = {
    format: "one",
    version: "0.1",
    generator: "build-one-features.mjs",
    title: "Amphora CT - The One",
    units: "mm",
    parts: [{ id: "ct", kind: "volume", role: "primary", label: "Amphora, CT", path: "volume/amphora-ct.nrrd" }],
  };
  const out = "viewer/examples/volumes/Amphora_CT.one4d";
  const { bytes, problems } = await writeOneContainer(one, {
    "volume/amphora-ct.nrrd": new Uint8Array(readFileSync("viewer/examples/volumes/amphora-ct.nrrd")),
  }, { deflate });
  report(out, bytes, problems);
}

function report(out, bytes, problems) {
  problems.forEach((problem) => console.warn(`${problem.level}: ${problem.message}`));
  if (problems.some((problem) => problem.level === "error")) process.exit(1);
  writeFileSync(out, bytes);
  console.log(`${out}: ${(bytes.byteLength / 1024 / 1024).toFixed(2)} MB`);
}

// --- The AIM3D manifests painting them ---

const VARIANTS_MANIFEST = "viewer/manifesto/examples/pagoda-aim3d-local-one-variants.json";

function manifestFor({ file, name, label, summary, camera = null, metadata = null, look = true }) {
  const model = `./examples/${file}`;
  const own = JSON.parse(readFileSync(VARIANTS_MANIFEST, "utf8")).AIM3DViewer;
  const scene = `${model}/scene`;
  return {
    "@context": "http://iiif.io/api/presentation/4/context.json",
    id: `${model}/manifest-${name}.json`,
    type: "Manifest",
    label,
    summary,
    rights: "https://creativecommons.org/publicdomain/zero/1.0/",
    items: [{
      id: scene,
      type: "Scene",
      spatialScale: { type: "Quantity", quantityValue: 1, unit: "m" },
      label: { en: [label.en[0].split(" - ")[0]] },
      items: [{
        id: `${scene}/page/model`,
        type: "AnnotationPage",
        items: [{
          id: `${scene}/annotation/model`,
          type: "Annotation",
          motivation: ["painting"],
          body: { id: model, type: "Model" },
          target: { id: scene, type: "Scene" },
        }],
      }],
      annotations: [{ id: `${scene}/page/annotations`, type: "AnnotationPage", items: [] }],
    }],
    AIM3DViewer: {
      version: "1.4",
      generatedAt: "2026-12-13T00:00:00.000Z",
      ...(camera ? { camera: { ...own.camera, ...camera } } : {}),
      ...(look ? { viewer: own.viewer, lights: own.lights } : {}),
      ...(metadata ? { metadata } : {}),
    },
  };
}

function writeManifests() {
  const write = (name, manifest) => {
    writeFileSync(`viewer/manifesto/examples/${name}`, `${JSON.stringify(manifest, null, 2)}\n`);
    console.log(`viewer/manifesto/examples/${name}`);
  };
  write("pagoda-aim3d-local-one-features.json", manifestFor({
    file: "pagoda/Pagoda_Features.one4d",
    name: "features",
    label: text(
      "Pagoda Features - The One: a signed file, a stele leaning over time, its certainty by area, two scenes (AIM3D, localhost)",
      "Pagoda Features - The One: podpisany plik, stela pochylająca się w czasie, jej pewność fragmentami, dwie sceny (AIM3D, localhost)",
      "Pagode Features - The One: eine signierte Datei, eine Stele, die sich mit der Zeit neigt, ihre Gewissheit nach Bereichen, zwei Szenen (AIM3D, localhost)"),
    summary: text(
      "One signed .one4d with the pagoda and a stone stele in front of it (an invented story). Play the timeline: the stele leans forward from 1615 to today - one mesh moved by a vertex animation texture. The Level of Certainty view paints the stele area by area: the surveyed shaft, the top put back after a photograph, a weathered edge not assessed. Two scenes: the pagoda with the stele, and the stele close up.",
      "Jeden podpisany plik .one4d z pagodą i kamienną stelą przed nią (zmyślona historia). Odtwórz oś czasu: stela pochyla się do przodu od 1615 roku do dziś - jedna siatka poruszana teksturą animacji wierzchołków. Widok poziomu pewności maluje stelę fragmentami: zmierzony trzon, zwieńczenie osadzone według fotografii, zwietrzała krawędź bez oceny. Dwie sceny: pagoda ze stelą i stela z bliska.",
      "Eine signierte .one4d-Datei mit der Pagode und einer Steinstele davor (eine erfundene Geschichte). Die Zeitleiste abspielen: Die Stele neigt sich von 1615 bis heute nach vorn - ein Netz, bewegt von einer Vertex-Animationstextur. Die Ansicht der Gewissheit färbt die Stele nach Bereichen: der vermessene Schaft, die nach einer Fotografie wieder aufgesetzte Spitze, eine verwitterte Kante ohne Bewertung. Zwei Szenen: die Pagode mit der Stele und die Stele aus der Nähe."),
    camera: { position: [16, 9, 30], target: [0, 6, 2], distance: 30.6 },
    metadata: "./examples/pagoda/metadata.json",
  }));
  write("pagoda-aim3d-local-one-compare.json", manifestFor({
    file: "pagoda/Stele_Compare.one4d",
    name: "compare",
    label: text(
      "Stele Compare - The One: two surveys of the stele, one file inside the other (AIM3D, localhost)",
      "Stele Compare - The One: dwa pomiary steli, jeden plik w drugim (AIM3D, localhost)",
      "Stele Compare - The One: zwei Vermessungen der Stele, eine Datei in der anderen (AIM3D, localhost)"),
    summary: text(
      "The stele in front of the pagoda as surveyed in 2025, compared with the survey of 2019 - another .one4d kept inside this one (compare.model). Drag the divider: it has leant almost a degree further in six years.",
      "Stela przed pagodą zmierzona w 2025 roku, porównana z pomiarem z 2019 roku - innym plikiem .one4d zapisanym w tym (compare.model). Przeciągnij linię podziału: przez sześć lat pochyliła się o prawie stopień.",
      "Die Stele vor der Pagode, vermessen 2025, verglichen mit der Vermessung von 2019 - einer anderen .one4d-Datei in dieser (compare.model). Den Teiler ziehen: In sechs Jahren hat sie sich fast um ein Grad weiter geneigt."),
    camera: { position: [3.6, 1.4, 2.2], target: [0, 1.05, 0.2], distance: 4.3 },
    metadata: "./examples/pagoda/metadata.json",
  }));
  write("volumes-aim3d-amphora-one.json", manifestFor({
    file: "volumes/Amphora_CT.one4d",
    name: "volume",
    label: text(
      "Amphora CT - The One: a volume in a .one4d (AIM3D, localhost)",
      "Amphora CT - The One: wolumen w pliku .one4d (AIM3D, localhost)",
      "Amphore CT - The One: ein Volumen in einer .one4d-Datei (AIM3D, localhost)"),
    summary: text(
      "The CT scan of an amphora as a part of kind volume: opened from the container with the volume tools, as the NRRD file would be on its own.",
      "Tomografia amfory jako część rodzaju volume: otwierana z kontenera z narzędziami wolumenu, tak jak sam plik NRRD.",
      "Der CT-Scan einer Amphore als Teil der Art volume: aus dem Container mit den Volumenwerkzeugen geöffnet, wie die NRRD-Datei allein."),
    look: false,
  }));
}

const features = await buildFeatures();
await buildCompare(features);
await buildVolume();
writeManifests();
