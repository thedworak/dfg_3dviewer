#!/usr/bin/env node
// The One (.one4d) container tool - see docs/one-format.md.
//
//   node scripts/one-pack.mjs pack <folder> -o model.one4d
//       The folder holds one.json (the manifest, without `files`) and the
//       files it names; every file in the folder is packed.
//   node scripts/one-pack.mjs pack --mesh lod0.glb --mesh lod1.glb \
//       [--points scan.laz] [--splats capture.spz] [--preview preview.webp] \
//       [--volume scan.nrrd] [--image photo.jpg ...] [--audio bell.ogg] \
//       [--scene manifest.json] [--title "..."] [--timeline timeline.json] \
//       [--view side0=side0.webp --view top=top.webp ...] -o model.one4d
//       One.json written from the options: the --mesh files are the levels
//       of detail of one mesh part, coarsest first; a .oneref refines the
//       level before it (scripts/one-refine.mjs).
//       --stage <year>=<file.glb> (repeated): the mesh's shape at each year,
//       the same vertices moved (a vertex animation texture, `deformation`).
//       --volume, --image, --audio: parts the viewer opens with its own
//       readers (a volume, 2D images as a set, a sound) when the file has
//       no 3D part; a volume of several files (a DICOM series, a header and
//       its data, an OME-Zarr) is packed as a folder.
//   node scripts/one-pack.mjs pack --part left.glb --part right.glb \
//       [--part tower=Tower_v2.glb] [--title "..."] [--units cm] -o model.one4d
//       One mesh part per --part file, all shown, the first one primary:
//       the halves of a building saved apart, its storeys. Ids and labels
//       from the files' names without what they share (Wolpa_left.glb,
//       Wolpa_right.glb: "left", "right", the title "Wolpa"); <id>=<file>
//       names one. --units: the files' unit (m by default).
//   A model that names files beside it (textures, buffers) gets them: a GLB
//   inside it, a .gltf as files next to it in the container. Only images
//   and .bin files, from the model's folder or the one above it (from the
//   packed folder); what is not there is reported.
//   Parts are stored; a part whose format is not compressed already (a
//   GLB without Meshopt/Draco, JSON, LAS) is deflated when that saves 10%
//   or more - --store keeps every part stored.
//   node scripts/one-pack.mjs inspect model.one4d     what is inside, where
//   node scripts/one-pack.mjs verify model.one4d [--trust key.pub.jwk]
//       CRC-32 and SHA-256 of every part, and the signature if it has one
//       (--trust: a public key, or a keyId, the signature must be by)
//   node scripts/one-pack.mjs keygen -o key.jwk
//       A signing key (ECDSA P-256): key.jwk (private - keep it) and
//       key.pub.jwk (public, with its keyId).
//   pack ... --sign key.jwk [--signer "Name"] [--signer-url https://...]
//       Signs the container (docs/one-format.md, "Signatures").
//   node scripts/one-pack.mjs sign model.one4d --sign key.jwk [--signer "Name"] -o signed.one4d
//       The same container signed (any earlier signature replaced).
//   node scripts/one-pack.mjs unpack model.one4d -d folder

import { closeSync, fstatSync, openSync, readFileSync, readSync, realpathSync, writeFileSync, writeSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { basename, dirname, extname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { deflateRawSync, inflateRawSync } from "node:zlib";
import {
  ONE_ALIGNMENT,
  ONE_FORMAT,
  ONE_MANIFEST,
  ONE_VIEWS,
  ONE_VERSION,
  crc32,
  gltfDependencies,
  openOneContainer,
  partLods,
  writeOneContainerChunks,
} from "../viewer/one/one-container.js";
import { embedGlbFiles, glbExternalFiles } from "../viewer/one/one-glb.js";
import { generateSigningKey, keyId as signingKeyId, verifyManifestSignature } from "../viewer/one/one-signature.js";
import { PART_MODEL_PATTERN, partsFromModels } from "../viewer/one/one-parts.js";
import { buildDeformation, glbPositions } from "../viewer/one/one-deformation.js";

function usage(message) {
  if (message) console.error(`one-pack: ${message}\n`);
  const text = readFileSync(new URL(import.meta.url), "utf8").split("\n").slice(1).filter((line, index, lines) => lines.slice(0, index + 1).every((text) => text.startsWith("//"))).join("\n");
  console.error(text.replace(/^\/\/ ?/gm, ""));
  process.exit(message ? 2 : 0);
}

function parseArgs(argv) {
  const options = { _: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (!arg.startsWith("-")) {
      options._.push(arg);
      continue;
    }
    if (arg === "--store") {
      options.store = true;
      continue;
    }
    const key = arg.replace(/^-+/, "");
    const value = argv[i + 1];
    if (value === undefined || value.startsWith("--")) usage(`${arg} needs a value`);
    i += 1;
    const name = { o: "output", d: "dir", "signer-url": "signerUrl" }[key] || key;
    if (["mesh", "part", "points", "splats", "volume", "image", "audio", "view", "stage"].includes(name)) (options[name] ??= []).push(value);
    else options[name] = value;
  }
  return options;
}

function walk(folder) {
  return readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

// A file whole, also one over the 2 GB readFileSync gives.
function readBytes(path) {
  const fd = openSync(path, "r");
  try {
    const out = new Uint8Array(fstatSync(fd).size);
    for (let at = 0; at < out.byteLength;) {
      const read = readSync(fd, out, at, Math.min(out.byteLength - at, 1 << 30), at);
      if (!read) break;
      at += read;
    }
    return out;
  } finally {
    closeSync(fd);
  }
}

// A container on disk read by range: a file over 2 GB is more than
// readFileSync gives.
function fileSource(path) {
  const fd = openSync(path, "r");
  const size = fstatSync(fd).size;
  return {
    name: basename(path),
    size,
    async read(offset, length) {
      const out = new Uint8Array(Math.max(0, Math.min(length, size - offset)));
      for (let at = 0; at < out.byteLength;) {
        const read = readSync(fd, out, at, Math.min(out.byteLength - at, 1 << 30), offset + at);
        if (!read) break;
        at += read;
      }
      return out;
    },
  };
}
const toPosix = (path) => path.split(sep).join("/");

// The file on disk a model names (`uri`, from `folder`): an image or a
// buffer within `bounds`, links followed. A model from elsewhere must not
// draw any other file into the container.
const MODEL_FILES = /\.(png|jpe?g|webp|ktx2|avif|bin)$/i;
function modelFile(uri, folder, bounds) {
  if (/^[a-z][a-z0-9+.-]*:/i.test(uri)) throw new Error("an address, not a file beside the model: kept as a link");
  const path = resolve(folder, decodeURIComponent(uri.split(/[?#]/)[0]));
  if (!MODEL_FILES.test(path)) throw new Error("not an image or a .bin file");
  let real;
  try {
    real = realpathSync(path);
  } catch {
    throw new Error("not found");
  }
  const inside = relative(realpathSync(bounds), real);
  if (inside.startsWith("..") || isAbsolute(inside) || !MODEL_FILES.test(real)) throw new Error("outside the model's folder");
  return real;
}

// The GLB with the files it names inside it: { bytes, used } (their paths).
async function wholeGlb(bytes, name, folder, bounds) {
  const used = [];
  const result = await embedGlbFiles(bytes, async (uri) => {
    const path = modelFile(uri, folder, bounds);
    const data = readBytes(path);
    used.push(path);
    return data;
  });
  if (result.embedded.length) console.log(`  ${name}: ${result.embedded.length} file(s) it names put inside (${result.embedded.join(", ")})`);
  result.missing.forEach(({ uri, reason }) => console.warn(`warning: ${name} names ${uri}: ${reason}`));
  return { bytes: result.bytes, used };
}

// Each GLB of a folder made whole; a file then named by nothing else in it
// is left out, as it would be in the container twice.
async function embedInFolder(folder, manifest, files) {
  const used = new Set();
  for (const name of Object.keys(files).filter((path) => /\.glb$/i.test(path))) {
    const whole = await wholeGlb(files[name], name, dirname(join(folder, name)), folder);
    files[name] = whole.bytes;
    whole.used.forEach((path) => used.add(toPosix(relative(realpathSync(folder), path))));
  }
  const texts = [JSON.stringify(manifest), ...Object.keys(files).filter((path) => /\.(json|gltf|jsonld)$/i.test(path)).map((path) => new TextDecoder().decode(files[path]))];
  for (const name of used) {
    const file = basename(name);
    if (files[name] && !texts.some((text) => text.includes(file) || text.includes(encodeURI(file)))) delete files[name];
  }
}

function packFolder(folder) {
  const manifest = JSON.parse(readFileSync(join(folder, ONE_MANIFEST), "utf8"));
  delete manifest.files;
  const files = {};
  walk(folder).forEach((path) => {
    const name = toPosix(relative(folder, path));
    if (name !== ONE_MANIFEST && !name.split("/").some((segment) => segment.startsWith("."))) {
      files[name] = readBytes(path);
    }
  });
  return { manifest, files };
}

// The files a .gltf names, next to it in the container; two levels may name
// the same file, not two different ones by one name.
function addGltfFiles(files, name, folder) {
  const json = JSON.parse(new TextDecoder().decode(files[name]));
  const uris = [...(json.buffers || []), ...(json.images || [])].map((item) => item.uri).filter((uri) => uri && !/^data:/i.test(uri));
  for (const uri of new Set(uris)) {
    try {
      const data = readBytes(modelFile(uri, folder, dirname(folder)));
      const [path] = gltfDependencies(name, new TextEncoder().encode(JSON.stringify({ images: [{ uri }] })));
      if (files[path] && Buffer.compare(files[path], data)) usage(`two different files are named ${path}`);
      files[path] = data;
    } catch (error) {
      console.warn(`warning: ${name} names ${uri}: ${error.message}`);
    }
  }
}

async function packFromOptions(options) {
  const files = {};
  const add = (folder, path) => {
    const name = `${folder}/${basename(path)}`;
    if (files[name]) usage(`two files are named ${name}`);
    files[name] = readBytes(path);
    return name;
  };
  // A model with what it names beside it: a GLB whole, a .gltf's files next to it.
  const addModel = async (name, path) => {
    files[name] = readBytes(path);
    const folder = dirname(resolve(path));
    if (/\.glb$/i.test(name)) files[name] = (await wholeGlb(files[name], name, folder, dirname(folder))).bytes;
    else if (/\.gltf$/i.test(name)) addGltfFiles(files, name, folder);
  };
  const parts = [];
  if (options.mesh?.length && options.part?.length) usage("give --mesh (the levels of one model) or --part (one part per file), not both");
  if (options.mesh?.length) {
    const lods = [];
    for (const path of options.mesh) {
      const name = `mesh/${basename(path)}`;
      if (files[name]) usage(`two files are named ${name}`);
      await addModel(name, path);
      lods.push(/\.oneref$/i.test(name) ? { path: name, refines: lods.length - 1 } : { path: name });
    }
    parts.push({ id: "model", kind: "mesh", role: "primary", lods });
  }
  let partsTitle = "";
  if (options.part?.length) {
    const models = options.part.map((entry) => {
      const at = entry.indexOf("=");
      // <id>=<file>, unless the "=" is the file's own (no file there by the id).
      return at > 0 && !/[\\/]/.test(entry.slice(0, at)) ? { id: entry.slice(0, at), file: entry.slice(at + 1) } : { file: entry };
    });
    models.forEach(({ file }) => {
      if (!PART_MODEL_PATTERN.test(file)) usage(`--part ${file}: a GLB or a glTF`);
    });
    const made = partsFromModels(models.map(({ id, file }) => ({ id, name: basename(file) })));
    for (const [index, part] of made.parts.entries()) await addModel(part.path, models[index].file);
    parts.push(...made.parts);
    partsTitle = made.title;
  }
  (options.points || []).forEach((path, index) => {
    parts.push({ id: index ? `points-${index + 1}` : "points", kind: "points", path: add("points", path) });
  });
  (options.splats || []).forEach((path, index) => {
    parts.push({ id: index ? `splats-${index + 1}` : "splats", kind: "splats", path: add("splats", path) });
  });
  for (const kind of ["volume", "image", "audio"]) {
    (options[kind] || []).forEach((path, index) => {
      parts.push({ id: index ? `${kind}-${index + 1}` : kind, kind, path: add(kind, path) });
    });
  }
  if (!parts.length) usage("nothing to pack: give a folder, or --mesh / --part / --points / --splats / --volume / --image / --audio");
  if (!parts.some((part) => part.role === "primary")) parts[0].role = "primary";

  const manifest = {
    format: ONE_FORMAT,
    version: ONE_VERSION,
    generator: "one-pack.mjs",
    created: new Date().toISOString(),
    ...(options.title || partsTitle ? { title: options.title || partsTitle } : {}),
    units: options.units || "m",
    upAxis: options.upAxis || "Y",
    parts,
  };
  if (options.preview) manifest.preview = add("meta", options.preview);
  if (options.scene) manifest.scene = add("meta", options.scene);
  // The model from every side, as a server renders it (`views`).
  for (const entry of options.view || []) {
    const at = entry.indexOf("=");
    const view = entry.slice(0, at);
    if (at < 1 || !ONE_VIEWS.includes(view)) usage(`--view ${entry}: give <view>=<image>, the view one of ${ONE_VIEWS.join(", ")}`);
    const path = entry.slice(at + 1);
    const name = `meta/views/${view}${extname(path).toLowerCase()}`;
    if (files[name]) usage(`--view ${view} given twice`);
    files[name] = readBytes(path);
    (manifest.views ??= {})[view] = name;
  }
  // The mesh's shape over time (`deformation`): GLBs of the same mesh at
  // each year, as a vertex animation texture.
  if (options.stage?.length) {
    const part = parts.find((item) => item.kind === "mesh");
    if (!part) usage("--stage needs a mesh part (--mesh or --part)");
    const stages = options.stage.map((entry) => {
      const at = entry.indexOf("=");
      const year = Number(entry.slice(0, at));
      if (at < 1 || !Number.isFinite(year)) usage(`--stage ${entry}: give <year>=<file.glb>`);
      return { year, glb: readBytes(entry.slice(at + 1)) };
    });
    const { png, deformation } = buildDeformation(stages);
    const finest = (part.lods ? part.lods.at(-1) : part).path;
    try {
      const count = glbPositions(files[finest]).length / 3;
      if (count !== deformation.vertices) console.warn(`warning: ${finest} has ${count} vertices, the stages ${deformation.vertices}: it is not deformed`);
    } catch (error) {
      console.warn(`warning: ${finest}: ${error.message}; its vertices are not checked against the stages`);
    }
    const path = `mesh/${part.id}.deformation.png`;
    files[path] = png;
    part.deformation = { path, ...deformation };
  }
  if (options.timeline) manifest.timeline = JSON.parse(readFileSync(options.timeline, "utf8"));
  if (options.certainty) manifest.certainty = JSON.parse(readFileSync(options.certainty, "utf8"));
  return { manifest, files };
}

async function pack(options) {
  if (!options.output) usage("pack needs -o <file.one4d>");
  const source = options._[1];
  const { manifest, files } = source ? packFolder(resolve(source)) : await packFromOptions(options);
  if (source) await embedInFolder(resolve(source), manifest, files);
  manifest.format ??= ONE_FORMAT;
  manifest.version ??= ONE_VERSION;
  await writeContainer(manifest, files, options);
}

// The signing key and signer the options give, or null.
function signingOptions(options) {
  if (!options.sign) {
    if (options.signer) usage("--signer needs --sign <key.jwk>");
    return null;
  }
  const privateKey = JSON.parse(readFileSync(options.sign, "utf8"));
  if (!privateKey.d) usage(`--sign ${options.sign}: not a private key (keygen writes key.jwk and key.pub.jwk)`);
  const signer = {
    ...(options.signer ? { name: options.signer } : {}),
    ...(options.signerUrl ? { url: options.signerUrl } : {}),
  };
  return { privateKey, signer };
}

async function writeContainer(manifest, files, options, mediaTypes = {}) {
  const deflate = options.store ? null : (data) => new Uint8Array(deflateRawSync(data, { level: 9 }));
  const sign = signingOptions(options);
  const { chunks, size, problems, manifest: written, zip64 } = await writeOneContainerChunks(manifest, files, { deflate, mediaTypes, sign });
  if (written.signature) console.log(`  signed: key ${written.signature.keyId}${written.signature.signer?.name ? ` (${written.signature.signer.name})` : ""}`);
  const deflated = Object.entries(written.files).filter(([, info]) => info.compression);
  deflated.forEach(([name, info]) => console.log(`  deflated ${name}: ${formatSize(info.size)} -> ${formatSize(info.length)}`));
  problems.forEach((problem) => console.warn(`${problem.level}: ${problem.message}`));
  mkdirSync(dirname(resolve(options.output)), { recursive: true });
  // Piece by piece: a container over 4 GB (ZIP64) is more than one buffer.
  const fd = openSync(options.output, "w");
  try {
    for (const chunk of chunks) {
      for (let at = 0; at < chunk.byteLength;) at += writeSync(fd, chunk, at, Math.min(chunk.byteLength - at, 1 << 30));
    }
  } finally {
    closeSync(fd);
  }
  console.log(`${options.output}: ${Object.keys(files).length + 1} entries, ${formatSize(size)}${zip64 ? ", ZIP64 (version 0.2)" : ""}`);
}

async function keygen(options) {
  if (!options.output) usage("keygen needs -o <key.jwk>");
  const key = await generateSigningKey();
  const publicPath = options.output.replace(/(\.jwk|\.json)?$/i, ".pub.jwk");
  mkdirSync(dirname(resolve(options.output)), { recursive: true });
  writeFileSync(options.output, `${JSON.stringify(key.privateKey, null, 2)}\n`, { mode: 0o600 });
  writeFileSync(publicPath, `${JSON.stringify({ ...key.publicKey, kid: key.keyId }, null, 2)}\n`);
  console.log(`${options.output}: the private key (keep it to yourself)`);
  console.log(`${publicPath}: the public key, keyId ${key.keyId}`);
}

// An existing container, signed: its files as they are, one.json again.
async function signContainer(path, options) {
  if (!options.output) usage("sign needs -o <signed.one4d>");
  if (!options.sign) usage("sign needs --sign <key.jwk>");
  const one = await open(path);
  const files = {};
  for (const name of one.entries.keys()) {
    if (name !== ONE_MANIFEST) files[name] = await one.readFile(name);
  }
  const { files: listed = {}, ...manifest } = one.manifest;
  const mediaTypes = Object.fromEntries(Object.entries(listed).filter(([, info]) => info?.mediaType).map(([name, info]) => [name, info.mediaType]));
  await writeContainer(manifest, files, options, mediaTypes);
}

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
}

async function open(path) {
  return openOneContainer(fileSource(path), { inflate: (data) => new Uint8Array(inflateRawSync(data)), directory: "read" });
}

async function inspect(path) {
  const one = await open(path);
  const { manifest } = one;
  console.log(`${basename(path)}  ${manifest.format} ${manifest.version}${manifest.title ? `  "${manifest.title}"` : ""}`);
  if (manifest.generator) console.log(`  generator: ${manifest.generator}${manifest.created ? `, ${manifest.created}` : ""}`);
  console.log(`  units: ${manifest.units || "m"}, up: ${manifest.upAxis || "Y"}`);
  if (manifest.preview) console.log(`  preview: ${manifest.preview}`);
  if (manifest.views) console.log(`  views: ${Object.keys(manifest.views).join(", ")}`);
  if (manifest.variants?.items) console.log(`  variants: ${manifest.variants.items.map((item) => `${item.id}${item.parts ? ` (${[item.parts].flat().join(", ")})` : ""}`).join(", ")}`);
  if (manifest.scene) console.log(`  scene manifest: ${manifest.scene}`);
  if (manifest.signature) console.log(`  signed: ${manifest.signature.signer?.name ? `${manifest.signature.signer.name}, ` : ""}key ${manifest.signature.keyId}, ${manifest.signature.signed}`);
  console.log("  parts:");
  manifest.parts.forEach((part) => {
    const lods = partLods(part);
    console.log(`    ${part.id} (${part.kind}${part.role ? `, ${part.role}` : ""}${part.load ? `, loaded ${part.load}` : ""}${part.certainty != null ? `, certainty ${part.certainty}` : ""})`);
    lods.forEach((lod, index) => {
      const size = manifest.files?.[lod.path]?.size;
      // A .gltf level: its bytes in the file with the files it names.
      const withFiles = Number.isFinite(lod.bytes) ? `  ${formatSize(lod.bytes)} with its files (in the file)` : "";
      console.log(`      ${lods.length > 1 ? `LoD ${index}: ` : ""}${lod.path}${Number.isInteger(lod.refines) ? ` (refines LoD ${lod.refines})` : ""}${withFiles || (size != null ? `  ${formatSize(size)}` : "")}`);
    });
  });
  if (manifest.timeline?.stages?.length) {
    console.log(`  timeline: ${manifest.timeline.stages.map((stage) => stage.yearLabel || stage.year).join(", ")}`);
  }
  if (manifest.certainty) console.log(`  certainty scale: ${(manifest.certainty.levels || []).length} levels`);
  console.log("  entries (offset, size, aligned):");
  for (const entry of one.entries.values()) {
    const { offset, length, stored } = await one.locate(entry.name);
    const aligned = offset % ONE_ALIGNMENT === 0;
    console.log(`    ${String(offset).padStart(10)}  ${formatSize(length).padStart(9)}  ${aligned ? "yes" : "NO "}  ${stored ? "" : "(deflated) "}${entry.name}`);
  }
  one.problems.forEach((problem) => console.log(`  ${problem.level}: ${problem.message}`));
}

// The keyId --trust names: a public key file, or the keyId itself.
async function trustedKeyId(value) {
  if (!value) return null;
  try {
    return await signingKeyId(JSON.parse(readFileSync(value, "utf8")));
  } catch {
    return value;
  }
}

async function verify(path, options = {}) {
  const one = await open(path);
  let failures = 0;
  const trusted = await trustedKeyId(options.trust);
  const signature = await verifyManifestSignature(one.manifest, { trustedKeys: trusted ? { [trusted]: "trusted" } : {} });
  if (signature.status === "unsigned") {
    console.log("      not signed");
    if (trusted) failures += 1;
  } else {
    const ok = signature.status === "valid" && (!trusted || signature.trusted);
    if (!ok) failures += 1;
    const by = `${signature.signer?.name ? `${signature.signer.name}, ` : ""}key ${signature.keyId}${signature.signed ? `, ${signature.signed}` : ""}`;
    console.log(`${ok ? "ok  " : "FAIL"}  signature (${by})${signature.message ? `  ${signature.message}` : ""}${trusted && signature.status === "valid" && !signature.trusted ? "  (not the key --trust names)" : ""}`);
  }
  for (const entry of one.entries.values()) {
    const data = await one.readFile(entry.name);
    const crcOk = crc32(data) === entry.crc32;
    const hash = entry.name === ONE_MANIFEST ? null : await one.verify(entry.name);
    const ok = crcOk && hash !== false;
    if (!ok) failures += 1;
    console.log(`${ok ? "ok  " : "FAIL"}  ${entry.name}${!crcOk ? "  (CRC-32)" : ""}${hash === false ? "  (SHA-256)" : ""}${hash === null && entry.name !== ONE_MANIFEST ? "  (no SHA-256 in one.json)" : ""}`);
  }
  Object.keys(one.manifest.files || {}).forEach((name) => {
    if (!one.has(name)) {
      failures += 1;
      console.log(`FAIL  ${name}  (in one.json, not in the container)`);
    }
  });
  // A model that names files the container does not hold opens without them.
  for (const name of one.entries.keys()) {
    const missing = /\.glb$/i.test(name) ? glbExternalFiles(await one.readFile(name))
      : /\.gltf$/i.test(name) ? gltfDependencies(name, await one.readFile(name)).filter((path) => !one.has(path)) : [];
    missing.forEach((uri) => console.warn(`warning: ${name} names ${uri}, not in the container`));
  }
  if (failures) {
    console.error(`${failures} problem(s)`);
    process.exit(1);
  }
}

async function unpack(path, dir) {
  if (!dir) usage("unpack needs -d <folder>");
  const one = await open(path);
  for (const entry of one.entries.values()) {
    const target = resolve(dir, entry.name);
    if (!target.startsWith(resolve(dir) + sep)) throw new Error(`${entry.name}: outside the folder`);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, await one.readFile(entry.name));
  }
  console.log(`${one.entries.size} files in ${dir}`);
}

const options = parseArgs(process.argv.slice(2));
const [command, file] = options._;
try {
  if (command === "pack") await pack(options);
  else if (command === "inspect" && file) await inspect(file);
  else if (command === "verify" && file) await verify(file, options);
  else if (command === "keygen") await keygen(options);
  else if (command === "sign" && file) await signContainer(file, options);
  else if (command === "unpack" && file) await unpack(file, options.dir);
  else usage(command ? `unknown command or missing file: ${command}` : null);
} catch (error) {
  console.error(`one-pack: ${error.message}`);
  process.exit(1);
}
