#!/usr/bin/env node
// The Pagoda as one The One file (viewer/examples/pagoda/Pagoda.one4d,
// docs/one-format.md): everything the viewer knows of it, in one container.
//
// - mesh "pagoda": today's model, two levels of detail (the preview the
//   conversion writes, and the full model: Meshopt + KTX2);
// - mesh "pagoda-4d": the 4D model (eleven stages 1615-2025 in one glTF),
//   with a coarse level made here (simplified geometry, Meshopt, 256 px
//   textures);
// - points "scan": a laser scan of today's pagoda - synthetic: points
//   spread over the full model's surface with its texture colours
//   (scripts/build-intro-points.mjs), as LAS 1.2;
// - the scene (meta/scene.json, an AIM3D manifest) put together from the
//   Pagoda manifests: the 4D timeline with a last stage, 2026, showing
//   today's model and the scan; the Level of Certainty scale and its
//   assessed annotations; the night tour's annotations; the bell and the
//   room's acoustics; the monitoring table; the measurements; the place
//   and the sun (not the gallery's thumbnails: the file has its preview);
// - every file that scene links to (res/: the bell, the table, the
//   metadata manifest), a preview picture, the metadata
//   and the provenance of each part.
//
//   node scripts/build-pagoda-one.mjs [out.one4d]
//
// With --4d, the 4D model alone (viewer/examples/pagoda/Pagoda_4D.one4d):
// its two levels and its timeline 1615-2025, nothing else - the smallest
// .one4d of the Pagoda, for a quick look on a phone.
//
//   node scripts/build-pagoda-one.mjs --4d [out.one4d]
//
// With --inside, today's model outside first, inside later
// (viewer/examples/pagoda/Pagoda_Inside.one4d): the preview, then the
// outside in full detail (scripts/one-shell.mjs), then - once the outside
// is in, or when the camera goes in - the inside: the ground storey's
// altar, pillars and coffered ceiling, the floors and stairs.
//
//   node scripts/build-pagoda-one.mjs --inside [out.one4d]
//   GLTFPACK_BIN=/path/to/gltfpack node scripts/build-pagoda-one.mjs --inside
//     the halves packed by gltfpack from the JPEG model, KTX2 textures (-tc),
//     as Pagoda-progressive.glb itself is made; GLTFPACK_FLAGS="..." for
//     other flags (a gltfpack without BasisU: "-cc -kn -km -ke")

import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { deflateRawSync } from "node:zlib";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, meshopt, prune, simplify, textureCompress, weld } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";
import { gltfDependencies, writeOneContainer } from "../viewer/one/one-container.js";

const ONLY_4D = process.argv.includes("--4d");
const INSIDE = process.argv.includes("--inside");
const OUT = process.argv.slice(2).find((arg) => !arg.startsWith("--"))
  || (ONLY_4D ? "viewer/examples/pagoda/Pagoda_4D.one4d"
    : INSIDE ? "viewer/examples/pagoda/Pagoda_Inside.one4d"
      : "viewer/examples/pagoda/Pagoda.one4d");
const EXAMPLES = "viewer/manifesto/examples";
const MODEL = "./examples/pagoda/Pagoda-progressive.glb";
const MODEL_4D = "./examples/pagoda/4D/Pagoda_4D.glb";
const POINTS = 150000;
const SIMPLIFY_RATIO = 0.25;
const COARSE_TEXTURE = 256;

const read = (path) => new Uint8Array(readFileSync(path));
const manifest = (name) => JSON.parse(readFileSync(`${EXAMPLES}/pagoda-aim3d-local-${name}.json`, "utf8"));
const viewerPath = (url) => `viewer/${url.replace(/^\.\//, "")}`;

// --- The 4D model's coarse level ------------------------------------------

async function coarse4D() {
  await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
    "meshopt.decoder": MeshoptDecoder,
    "meshopt.encoder": MeshoptEncoder,
  });
  const document = await io.read(viewerPath(MODEL_4D));
  // The eleven stages share their geometry (one set of buffers, other
  // materials): welding and simplifying give each its own copy, dedup
  // merges the identical results back. Then Meshopt, as for today's model.
  await document.transform(
    weld(),
    simplify({ simplifier: MeshoptSimplifier, ratio: SIMPLIFY_RATIO, error: 0.002 }),
    dedup(),
    prune(),
    textureCompress({ encoder: sharp, targetFormat: "webp", resize: [COARSE_TEXTURE, COARSE_TEXTURE], quality: 70 }),
    meshopt({ encoder: MeshoptEncoder, level: "medium" }),
  );
  return io.writeBinary(document);
}

// --- The scan: the full model's surface as points, written as LAS 1.2 ------

function lasFromE4DP(bin) {
  const view = new DataView(bin.buffer, bin.byteOffset, bin.byteLength);
  if (String.fromCharCode(...bin.subarray(0, 4)) !== "E4DP") throw new Error("not an E4DP point file");
  const count = view.getUint32(4, true);
  const min = [8, 12, 16].map((offset) => view.getFloat32(offset, true));
  const max = [20, 24, 28].map((offset) => view.getFloat32(offset, true));
  const quantized = 32;
  const colours = quantized + count * 6;
  // LAS 1.2, point data record format 2 (x, y, z, intensity, ..., RGB):
  // 227-byte header, 26 bytes a point, millimetre scale. The model is Y-up;
  // LAS is Z-up, so y and z swap (and the viewer turns it back).
  const HEADER = 227;
  const RECORD = 26;
  const scale = 0.001;
  const out = new Uint8Array(HEADER + count * RECORD);
  const o = new DataView(out.buffer);
  out.set(new TextEncoder().encode("LASF"), 0);
  o.setUint8(24, 1);
  o.setUint8(25, 2);
  out.set(new TextEncoder().encode("ExPlora4D build-pagoda-one"), 26);
  out.set(new TextEncoder().encode("build-pagoda-one.mjs"), 58);
  o.setUint16(90, 332, true); // day of year
  o.setUint16(92, 2026, true);
  o.setUint16(94, HEADER, true);
  o.setUint32(96, HEADER, true); // offset to point data
  o.setUint32(100, 0, true); // variable length records
  o.setUint8(104, 2); // point format
  o.setUint16(105, RECORD, true);
  o.setUint32(107, count, true);
  o.setUint32(111, count, true); // points by return (first)
  [scale, scale, scale].forEach((value, index) => o.setFloat64(131 + index * 8, value, true));
  [0, 0, 0].forEach((value, index) => o.setFloat64(155 + index * 8, value, true));
  const lasMin = [min[0], -max[2], min[1]];
  const lasMax = [max[0], -min[2], max[1]];
  // max x, min x, max y, min y, max z, min z
  [lasMax[0], lasMin[0], lasMax[1], lasMin[1], lasMax[2], lasMin[2]].forEach((value, index) => o.setFloat64(179 + index * 8, value, true));
  for (let i = 0; i < count; i += 1) {
    const q = (axis) => view.getUint16(quantized + i * 6 + axis * 2, true) / 65535;
    const x = min[0] + q(0) * (max[0] - min[0]);
    const y = min[1] + q(1) * (max[1] - min[1]);
    const z = min[2] + q(2) * (max[2] - min[2]);
    const p = HEADER + i * RECORD;
    o.setInt32(p, Math.round(x / scale), true);
    o.setInt32(p + 4, Math.round(-z / scale), true);
    o.setInt32(p + 8, Math.round(y / scale), true);
    o.setUint16(p + 12, 1000, true); // intensity
    o.setUint8(p + 14, 0b00001001); // return 1 of 1
    o.setUint8(p + 15, 6); // class: building
    const c = colours + i * 3;
    o.setUint16(p + 20, bin[c] * 257, true);
    o.setUint16(p + 22, bin[c + 1] * 257, true);
    o.setUint16(p + 24, bin[c + 2] * 257, true);
  }
  return out;
}

function scan() {
  const dir = mkdtempSync(join(tmpdir(), "pagoda-one-"));
  try {
    const bin = join(dir, "points.bin");
    execFileSync(process.execPath, ["scripts/build-intro-points.mjs", String(POINTS), "viewer/examples/pagoda/Pagoda.glb", bin], { stdio: "ignore" });
    return lasFromE4DP(new Uint8Array(readFileSync(bin)));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// --- The scene ------------------------------------------------------------

const annotationsOf = (json) => json.items.flatMap((scene) => (scene.annotations || []).flatMap((page) => page.items || []));

function scene() {
  const base = manifest("4d");
  const certainty = manifest("certainty");
  const tour = manifest("night-tour");
  const sound = manifest("acoustics");
  const data = manifest("live-data");
  const measured = manifest("measured");
  const place = manifest("surroundings");
  const aim = base.AIM3DViewer;

  const label = {
    en: ["Pagoda - The One: everything in one .one4d file"],
    pl: ["Pagoda - The One: wszystko w jednym pliku .one4d"],
    de: ["Pagode - The One: alles in einer .one4d-Datei"],
  };
  base.label = label;
  base.summary = {
    en: ["The Pagoda's history 1615-2025 and today's model with a laser scan, certainty, a tour, its bell, monitoring data and measurements - read from one file, the lighter levels first."],
    pl: ["Historia pagody 1615-2025 i dzisiejszy model ze skanem laserowym, poziomem pewności, wycieczką, dzwonem, danymi z monitoringu i pomiarami - czytane z jednego pliku, najpierw lżejsze poziomy."],
    de: ["Die Geschichte der Pagode 1615-2025 und das heutige Modell mit Laserscan, Gewissheit, Rundgang, Glocke, Monitoring-Daten und Messungen - aus einer Datei gelesen, die leichteren Stufen zuerst."],
  };
  // Today's model, its certainty assessments and the tour's stops on the
  // scene's annotation page.
  const page = base.items[0].annotations?.[0] || (base.items[0].annotations = [{ id: `${MODEL_4D}/scene/page/annotations`, type: "AnnotationPage", items: [] }])[0];
  page.items = [...(page.items || []), ...annotationsOf(certainty), ...annotationsOf(tour)];

  delete aim.thumbnails;
  aim.certainty = certainty.AIM3DViewer.certainty;
  aim.sounds = sound.AIM3DViewer.sounds;
  aim.data = data.AIM3DViewer.data;
  aim.measurements = measured.AIM3DViewer.measurements;
  aim.location = place.AIM3DViewer.location;
  aim.sun = place.AIM3DViewer.sun;
  aim.viewer = { ...(aim.viewer || {}), tour: tour.AIM3DViewer.viewer.tour };

  // The timeline: the 4D model's eleven stages, then today - the model
  // with its levels of detail and the scan - which the viewer opens on.
  const timeline = aim.timeline;
  timeline.endYear = 2026;
  timeline.year = 2026;
  timeline.stages.push({
    year: 2026,
    type: "documented",
    label: { en: ["Today: survey"], pl: ["Dziś: inwentaryzacja"], de: ["Heute: Bestandsaufnahme"] },
    description: {
      en: ["Today's model, read at the level of detail the view needs, with a laser scan of the pagoda (synthetic: sampled from the model)."],
      pl: ["Dzisiejszy model, czytany na poziomie szczegółowości, jakiego wymaga widok, ze skanem laserowym pagody (syntetycznym: próbkowanym z modelu)."],
      de: ["Das heutige Modell, in der Detailstufe gelesen, die die Ansicht braucht, mit einem Laserscan der Pagode (synthetisch: aus dem Modell abgetastet)."],
    },
    nodes: ["one-pagoda", "one-scan"],
  });
  return base;
}

// The files the scene links to, into res/ (the links rewritten); the two
// models' URLs (and the ids built on them) to their paths in the file.
function embed(json, files) {
  const text = JSON.stringify(json)
    .split(MODEL_4D).join("./mesh/Pagoda_4D.glb")
    .split(MODEL).join("./mesh/Pagoda-progressive.glb");
  const out = JSON.parse(text);
  const walk = (value, holder, key) => {
    if (typeof value === "string") {
      if (/^\.\/examples\/.+\.[a-z0-9]+$/i.test(value) && key !== "id" && existsSync(viewerPath(value))) {
        const path = `res/${basename(value)}`;
        files[path] ??= read(viewerPath(value));
        holder[key] = `./${path}`;
      }
      return;
    }
    if (Array.isArray(value)) value.forEach((item, index) => walk(item, value, index));
    else if (value && typeof value === "object") Object.entries(value).forEach(([name, item]) => walk(item, value, name));
  };
  walk(out, null, null);
  return out;
}

async function main() {
  const files = {
    "mesh/Pagoda-progressive.preview.glb": read("viewer/examples/pagoda/Pagoda-progressive.preview.glb"),
    "mesh/Pagoda-progressive.glb": read("viewer/examples/pagoda/Pagoda-progressive.glb"),
    "mesh/Pagoda_4D.coarse.glb": await coarse4D(),
    "mesh/Pagoda_4D.glb": read(viewerPath(MODEL_4D)),
    "points/pagoda-scan.las": scan(),
    "meta/preview.png": read("viewer/examples/gallery/pagoda/Pagoda-progressive_side45.png"),
  };
  files["meta/scene.json"] = new TextEncoder().encode(JSON.stringify(embed(scene(), files), null, 2));
  const certaintyScale = JSON.parse(new TextDecoder().decode(files["meta/scene.json"])).AIM3DViewer.certainty;

  const one = {
    format: "one",
    version: "0.1",
    generator: "build-pagoda-one.mjs",
    created: new Date().toISOString(),
    title: "Pagoda - The One",
    units: "m",
    upAxis: "Y",
    preview: "meta/preview.png",
    scene: "meta/scene.json",
    metadata: {
      creator: "ExPlora4D",
      rights: "https://creativecommons.org/publicdomain/zero/1.0/",
      description: "Synthetic example: the pagoda is the project's own model; its history, place, scan and data are invented to show what the viewer can display.",
      record: "res/metadata.json",
      provenance: [
        { activity: "modelling", software: "Blender", method: "procedural model (scripts/pagoda/)" },
        { activity: "conversion", software: "glTF-Transform", parameters: { geometry: "EXT_meshopt_compression", textures: "KHR_texture_basisu" } },
        { activity: "4D stages", method: "eleven textured stages 1615-2025 in one glTF", source: MODEL_4D },
        { activity: "decimation", software: "meshoptimizer (glTF-Transform simplify)", parameters: { ratio: SIMPLIFY_RATIO, textures: `${COARSE_TEXTURE} px WebP` }, target: "mesh/Pagoda_4D.coarse.glb" },
        { activity: "scan (synthetic)", software: "scripts/build-intro-points.mjs", parameters: { points: POINTS, colour: "texture", format: "LAS 1.2, point format 2" } },
        { activity: "packing", software: "scripts/build-pagoda-one.mjs" },
      ],
    },
    parts: [
      {
        id: "pagoda",
        kind: "mesh",
        role: "primary",
        label: "Today's model",
        lods: [{ path: "mesh/Pagoda-progressive.preview.glb" }, { path: "mesh/Pagoda-progressive.glb" }],
        certainty: "A",
      },
      {
        id: "pagoda-4d",
        kind: "mesh",
        label: "History 1615-2025 (4D)",
        lods: [{ path: "mesh/Pagoda_4D.coarse.glb" }, { path: "mesh/Pagoda_4D.glb" }],
        certainty: "C",
      },
      {
        id: "scan",
        kind: "points",
        label: "Laser scan 2026 (synthetic)",
        path: "points/pagoda-scan.las",
        certainty: "A",
        metadata: { synthetic: true, points: POINTS },
      },
    ],
    // The same timeline in the container's own terms (the scene's, which
    // the viewer applies, names the 4D model's nodes).
    timeline: {
      startYear: 1615,
      endYear: 2026,
      stages: [
        { year: 1615, label: "Built (the 4D model's first stage)", nodes: ["Stage_1615"], parts: ["pagoda-4d"], type: "modelled" },
        { year: 2025, label: "Before the survey", nodes: ["Stage_2025"], parts: ["pagoda-4d"], type: "modelled" },
        { year: 2026, label: "Today: survey", parts: ["pagoda", "scan"], type: "documented" },
      ],
    },
    certainty: certaintyScale,
  };
  const { bytes, manifest: written } = await writeOneContainer(one, files, {
    deflate: (data) => new Uint8Array(deflateRawSync(data, { level: 9 })),
  });
  writeFileSync(OUT, bytes);
  console.log(`${OUT}: ${(bytes.byteLength / 1024 / 1024).toFixed(2)} MB, ${Object.keys(written.files).length} files`);
  Object.entries(written.files).forEach(([name, info]) => {
    console.log(`  ${name.padEnd(36)} ${(info.size / 1024).toFixed(0).padStart(6)} KB${info.compression ? ` -> ${(info.length / 1024).toFixed(0)} KB deflated` : ""}`);
  });
}

// The 4D model alone: its levels, its timeline, the metadata.
async function main4D() {
  const files = {
    "mesh/Pagoda_4D.coarse.glb": await coarse4D(),
    "mesh/Pagoda_4D.glb": read(viewerPath(MODEL_4D)),
    "meta/preview.png": read("viewer/examples/gallery/pagoda/Pagoda_side45.png"),
  };
  const base = manifest("4d");
  base.label = {
    en: ["Pagoda 4D - The One: the history in one .one4d file"],
    pl: ["Pagoda 4D - The One: historia w jednym pliku .one4d"],
    de: ["Pagode 4D - The One: die Geschichte in einer .one4d-Datei"],
  };
  delete base.AIM3DViewer.thumbnails;
  files["meta/scene.json"] = new TextEncoder().encode(JSON.stringify(embed(base, files), null, 2));
  const one = {
    format: "one",
    version: "0.1",
    generator: "build-pagoda-one.mjs --4d",
    created: new Date().toISOString(),
    title: "Pagoda 4D - The One",
    units: "m",
    upAxis: "Y",
    preview: "meta/preview.png",
    scene: "meta/scene.json",
    metadata: {
      creator: "ExPlora4D",
      rights: "https://creativecommons.org/publicdomain/zero/1.0/",
      description: "Synthetic example: the pagoda is the project's own model; its history is invented to show the viewer's timeline.",
      record: "res/metadata.json",
      provenance: [
        { activity: "4D stages", method: "eleven textured stages 1615-2025 in one glTF", source: MODEL_4D },
        { activity: "decimation", software: "meshoptimizer (glTF-Transform simplify)", parameters: { ratio: SIMPLIFY_RATIO, textures: `${COARSE_TEXTURE} px WebP` }, target: "mesh/Pagoda_4D.coarse.glb" },
        { activity: "packing", software: "scripts/build-pagoda-one.mjs --4d" },
      ],
    },
    parts: [{
      id: "pagoda-4d",
      kind: "mesh",
      role: "primary",
      label: "History 1615-2025 (4D)",
      lods: [{ path: "mesh/Pagoda_4D.coarse.glb" }, { path: "mesh/Pagoda_4D.glb" }],
    }],
  };
  const { bytes, manifest: written } = await writeOneContainer(one, files, {
    deflate: (data) => new Uint8Array(deflateRawSync(data, { level: 9 })),
  });
  writeFileSync(OUT, bytes);
  console.log(`${OUT}: ${(bytes.byteLength / 1024 / 1024).toFixed(2)} MB, ${Object.keys(written.files).length} files`);
}

async function mainInside() {
  // The model split in two by rays (scripts/one-shell.mjs): two .gltf with
  // their .bin, and their textures, named by their content, in textures/.
  const dir = mkdtempSync(join(tmpdir(), "pagoda-inside-"));
  try {
    const gltfpack = process.env.GLTFPACK_BIN;
    execFileSync(process.execPath, gltfpack
      ? ["scripts/one-shell.mjs", "viewer/examples/pagoda/Pagoda.glb", "--out", dir, "--gltfpack", gltfpack, "--gltfpack-flags", process.env.GLTFPACK_FLAGS || "-cc -kn -km -ke -vpf -vtf -tc"]
      : ["scripts/one-shell.mjs", viewerPath(MODEL), "--out", dir], { stdio: ["ignore", "inherit", "inherit"] });
    const files = {
      "mesh/Pagoda-progressive.preview.glb": read("viewer/examples/pagoda/Pagoda-progressive.preview.glb"),
      "meta/preview.png": read("viewer/examples/gallery/pagoda/Pagoda-progressive_side45.png"),
    };
    const source = gltfpack ? "Pagoda" : "Pagoda-progressive";
    const shell = `${source}.shell.gltf`;
    const inside = `${source}.inside.gltf`;
    for (const name of [shell, inside]) {
      const bytes = read(join(dir, name));
      files[`mesh/${name}`] = bytes;
      for (const dependency of gltfDependencies(`mesh/${name}`, bytes)) {
        files[dependency] ??= read(join(dir, dependency.slice("mesh/".length)));
      }
    }
    const base = JSON.parse(readFileSync(`${EXAMPLES}/pagoda-aim3d-local.json`, "utf8"));
    base.label = {
      en: ["Pagoda Inside - The One: outside first, inside later"],
      pl: ["Pagoda Inside - The One: najpierw zewnątrz, wnętrze później"],
      de: ["Pagode Inside - The One: zuerst außen, das Innere danach"],
    };
    delete base.AIM3DViewer.thumbnails;
    files["meta/scene.json"] = new TextEncoder().encode(JSON.stringify(embed(base, files), null, 2));
    const one = {
      format: "one",
      version: "0.1",
      generator: "build-pagoda-one.mjs --inside",
      created: new Date().toISOString(),
      title: "Pagoda Inside - The One",
      units: "m",
      upAxis: "Y",
      preview: "meta/preview.png",
      scene: "meta/scene.json",
      metadata: {
        creator: "ExPlora4D",
        rights: "https://creativecommons.org/publicdomain/zero/1.0/",
        description: "The project's own pagoda delivered outside first: what is seen from outside in full detail, the inside after it.",
        record: "res/metadata.json",
        provenance: [
          { activity: "outside and inside", software: "scripts/one-shell.mjs", method: "rays from every triangle: outside when one leaves the model unhit", source: MODEL },
          { activity: "packing", software: "scripts/build-pagoda-one.mjs --inside" },
        ],
      },
      parts: [
        {
          id: "pagoda",
          kind: "mesh",
          role: "primary",
          label: "Today's model: the outside",
          lods: [{ path: "mesh/Pagoda-progressive.preview.glb" }, { path: `mesh/${shell}` }],
        },
        {
          id: "pagoda-inside",
          kind: "mesh",
          load: "later",
          label: "The inside: altar, pillars, coffered ceiling, floors and stairs",
          lods: [{ path: `mesh/${inside}` }],
        },
      ],
    };
    const { bytes, manifest: written } = await writeOneContainer(one, files, {
      deflate: (data) => new Uint8Array(deflateRawSync(data, { level: 9 })),
    });
    writeFileSync(OUT, bytes);
    const size = (paths) => paths.reduce((sum, path) => sum + (written.files[path].length ?? written.files[path].size), 0);
    const outsidePaths = [`mesh/${shell}`, ...gltfDependencies(`mesh/${shell}`, files[`mesh/${shell}`])];
    const insidePaths = [`mesh/${inside}`, ...gltfDependencies(`mesh/${inside}`, files[`mesh/${inside}`])].filter((path) => !outsidePaths.includes(path));
    const mb = (value) => `${(value / 1024 / 1024).toFixed(2)} MB`;
    console.log(`${OUT}: ${mb(bytes.byteLength)}, ${Object.keys(written.files).length} files; outside ${mb(size(outsidePaths))}, inside ${mb(size(insidePaths))} more`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

(ONLY_4D ? main4D : INSIDE ? mainInside : main)().catch((error) => {
  console.error(error);
  process.exit(1);
});
