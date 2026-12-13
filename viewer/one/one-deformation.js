// 4D as a vertex animation texture (docs/one-format.md, "Shape over time"):
// a mesh part's `deformation` names a 16-bit PNG holding the positions of
// its vertices at each of `years`. The viewer moves the vertices between
// them as the timeline goes; the builder reads them from GLBs of the same
// mesh at each stage.
//
// Layout: each year takes `rows` rows (ceil(vertices / width)); vertex v of
// year k is pixel (v % width, k * rows + floor(v / width)); its red, green
// and blue are x, y, z quantized over the part's `min`..`max` (0..65535).
// The vertices are those of the level's meshes in node order (depth first,
// a node's primitives before its children), each primitive's in order, in
// the mesh's own space.

import { unzlibSync, zlibSync } from "fflate";
import { crc32 } from "./one-container.js";

const PNG_SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];
const MAX_WIDTH = 4096;

// --- PNG, 8 or 16 bits per channel, grey/RGB/RGBA, not interlaced ---

export function decodePng(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (!PNG_SIGNATURE.every((value, i) => bytes[i] === value)) throw new Error("not a PNG");
  let offset = 8;
  let header = null;
  const idat = [];
  while (offset + 8 <= bytes.length) {
    const length = view.getUint32(offset);
    const type = String.fromCharCode(...bytes.subarray(offset + 4, offset + 8));
    const data = bytes.subarray(offset + 8, offset + 8 + length);
    if (type === "IHDR") {
      header = {
        width: view.getUint32(offset + 8),
        height: view.getUint32(offset + 12),
        depth: data[8],
        colorType: data[9],
        interlace: data[12],
      };
    } else if (type === "IDAT") idat.push(data);
    else if (type === "IEND") break;
    offset += 12 + length;
  }
  if (!header) throw new Error("PNG without IHDR");
  const channels = { 0: 1, 2: 3, 4: 2, 6: 4 }[header.colorType];
  if (!channels || ![8, 16].includes(header.depth) || header.interlace) {
    throw new Error(`PNG of colour type ${header.colorType}, ${header.depth} bits${header.interlace ? ", interlaced" : ""}: not read`);
  }
  const joined = new Uint8Array(idat.reduce((sum, part) => sum + part.length, 0));
  idat.reduce((at, part) => (joined.set(part, at), at + part.length), 0);
  const raw = unzlibSync(joined);
  const bpp = channels * (header.depth / 8);
  const stride = header.width * bpp;
  const pixels = new Uint8Array(stride * header.height);
  for (let y = 0; y < header.height; y += 1) {
    const filter = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    const out = pixels.subarray(y * stride, (y + 1) * stride);
    const up = y ? pixels.subarray((y - 1) * stride, y * stride) : null;
    for (let x = 0; x < stride; x += 1) {
      const a = x >= bpp ? out[x - bpp] : 0;
      const b = up ? up[x] : 0;
      const c = up && x >= bpp ? up[x - bpp] : 0;
      let value = line[x];
      if (filter === 1) value += a;
      else if (filter === 2) value += b;
      else if (filter === 3) value += (a + b) >> 1;
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        value += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      } else if (filter !== 0) throw new Error(`PNG filter ${filter}`);
      out[x] = value & 255;
    }
  }
  const count = header.width * header.height * channels;
  let data;
  if (header.depth === 16) {
    data = new Uint16Array(count);
    for (let i = 0; i < count; i += 1) data[i] = (pixels[i * 2] << 8) | pixels[i * 2 + 1];
  } else data = pixels;
  return { width: header.width, height: header.height, depth: header.depth, channels, data };
}

// A 16-bit RGB PNG of `data` (width × height × 3 values, 0..65535).
export function encodePng16(width, height, data) {
  const stride = width * 6;
  const raw = new Uint8Array((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    for (let i = 0; i < width * 3; i += 1) {
      const value = data[y * width * 3 + i];
      raw[y * (stride + 1) + 1 + i * 2] = value >> 8;
      raw[y * (stride + 1) + 2 + i * 2] = value & 255;
    }
  }
  const chunk = (type, body) => {
    const out = new Uint8Array(12 + body.length);
    const view = new DataView(out.buffer);
    view.setUint32(0, body.length);
    for (let i = 0; i < 4; i += 1) out[4 + i] = type.charCodeAt(i);
    out.set(body, 8);
    view.setUint32(8 + body.length, crc32(out.subarray(4, 8 + body.length)));
    return out;
  };
  const ihdr = new Uint8Array(13);
  const view = new DataView(ihdr.buffer);
  view.setUint32(0, width);
  view.setUint32(4, height);
  ihdr.set([16, 2, 0, 0, 0], 8);
  const parts = [new Uint8Array(PNG_SIGNATURE), chunk("IHDR", ihdr), chunk("IDAT", zlibSync(raw, { level: 9 })), chunk("IEND", new Uint8Array(0))];
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  parts.reduce((at, part) => (out.set(part, at), at + part.length), 0);
  return out;
}

// --- Building it ---

// The vertex positions of a GLB, in the order above: one Float32Array of
// x, y, z. Meshopt- or Draco-compressed GLBs are not read.
export function glbPositions(glb) {
  const view = new DataView(glb.buffer, glb.byteOffset, glb.byteLength);
  if (view.getUint32(0, true) !== 0x46546c67) throw new Error("not a GLB");
  let offset = 12;
  let json = null;
  let bin = null;
  while (offset < glb.byteLength) {
    const length = view.getUint32(offset, true);
    const type = view.getUint32(offset + 4, true);
    const body = glb.subarray(offset + 8, offset + 8 + length);
    if (type === 0x4e4f534a) json = JSON.parse(new TextDecoder().decode(body));
    else if (type === 0x004e4942) bin = body;
    offset += 8 + length;
  }
  if (!json) throw new Error("GLB without JSON");
  const compressed = (json.extensionsUsed || []).filter((name) => /meshopt|draco/i.test(name));
  if (compressed.length) throw new Error(`compressed GLB (${compressed.join(", ")}): give the uncompressed one`);
  const read = (index) => {
    const accessor = json.accessors[index];
    if (accessor.componentType !== 5126 || accessor.type !== "VEC3") throw new Error("POSITION is not float VEC3");
    const bufferView = json.bufferViews[accessor.bufferView];
    const stride = bufferView.byteStride || 12;
    const start = (bufferView.byteOffset || 0) + (accessor.byteOffset || 0);
    const data = new DataView(bin.buffer, bin.byteOffset, bin.byteLength);
    const out = new Float32Array(accessor.count * 3);
    for (let i = 0; i < accessor.count; i += 1) {
      for (let c = 0; c < 3; c += 1) out[i * 3 + c] = data.getFloat32(start + i * stride + c * 4, true);
    }
    return out;
  };
  const chunks = [];
  const visit = (index) => {
    const node = json.nodes[index];
    if (node.mesh != null) json.meshes[node.mesh].primitives.forEach((primitive) => chunks.push(read(primitive.attributes.POSITION)));
    (node.children || []).forEach(visit);
  };
  const scene = json.scenes?.[json.scene ?? 0];
  (scene?.nodes || []).forEach(visit);
  const out = new Float32Array(chunks.reduce((sum, chunk) => sum + chunk.length, 0));
  chunks.reduce((at, chunk) => (out.set(chunk, at), at + chunk.length), 0);
  return out;
}

// `stages`: [{ year, glb }], the same mesh (same vertices, in the same
// order) at each year. { png, deformation } - the part's `deformation`
// without its path.
export function buildDeformation(stages) {
  const sorted = [...stages].sort((a, b) => a.year - b.year);
  const frames = sorted.map((stage) => glbPositions(stage.glb));
  const vertices = frames[0].length / 3;
  frames.forEach((frame, index) => {
    if (frame.length / 3 !== vertices) throw new Error(`the stage of ${sorted[index].year} has ${frame.length / 3} vertices, the first ${vertices}`);
  });
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  frames.forEach((frame) => {
    for (let i = 0; i < frame.length; i += 1) {
      min[i % 3] = Math.min(min[i % 3], frame[i]);
      max[i % 3] = Math.max(max[i % 3], frame[i]);
    }
  });
  const width = Math.min(vertices, MAX_WIDTH);
  const rows = Math.ceil(vertices / width);
  const data = new Uint16Array(width * rows * frames.length * 3);
  frames.forEach((frame, k) => {
    for (let v = 0; v < vertices; v += 1) {
      const pixel = (k * rows + Math.floor(v / width)) * width + (v % width);
      for (let c = 0; c < 3; c += 1) {
        const span = max[c] - min[c];
        data[pixel * 3 + c] = span > 0 ? Math.round(((frame[v * 3 + c] - min[c]) / span) * 65535) : 0;
      }
    }
  });
  return {
    png: encodePng16(width, rows * frames.length, data),
    deformation: { years: sorted.map((stage) => stage.year), vertices, min, max },
  };
}

// --- Reading and applying it ---

// The part's deformation from its PNG: { years, vertices, positions } with
// positions[k] the Float32Array of year k.
export function readDeformation(deformation, bytes) {
  const image = decodePng(bytes);
  const { years, vertices, min, max } = deformation;
  if (image.channels < 3) throw new Error("a deformation PNG is RGB or RGBA");
  const scale = image.depth === 16 ? 65535 : 255;
  const width = image.width;
  const rows = Math.ceil(vertices / width);
  if (image.height < rows * years.length) throw new Error(`${years.length} years of ${vertices} vertices need ${rows * years.length} rows, the PNG has ${image.height}`);
  const positions = years.map((_year, k) => {
    const out = new Float32Array(vertices * 3);
    for (let v = 0; v < vertices; v += 1) {
      const pixel = (k * rows + Math.floor(v / width)) * width + (v % width);
      for (let c = 0; c < 3; c += 1) {
        out[v * 3 + c] = min[c] + (image.data[pixel * image.channels + c] / scale) * (max[c] - min[c]);
      }
    }
    return out;
  });
  return { years: [...years], vertices, positions };
}

// The two years around `year` and how far between them (0..1).
export function deformationBlend(years, year) {
  if (!(year > years[0])) return { from: 0, to: 0, t: 0 };
  const last = years.length - 1;
  if (year >= years[last]) return { from: last, to: last, t: 0 };
  let from = 0;
  while (years[from + 1] <= year) from += 1;
  return { from, to: from + 1, t: (year - years[from]) / (years[from + 1] - years[from]) };
}

// The meshes of a part's object, in the order above, if their vertices add
// up to `vertices`; else null (a coarser level: not deformed).
export function deformationTargets(object, vertices) {
  const meshes = [];
  object.traverse((child) => {
    if (child.isMesh && child.geometry?.attributes?.position && !child.userData?.isCertaintyOverlay) meshes.push(child);
  });
  let total = 0;
  const targets = meshes.map((mesh) => {
    const target = { mesh, offset: total };
    total += mesh.geometry.attributes.position.count;
    return target;
  });
  return total === vertices ? targets : null;
}

// Moves the targets' vertices to `year`. Normals recomputed.
// `floatAttribute(count)`: a new float position attribute, for a mesh
// whose positions are quantized or interleaved (set once, then written).
export function applyDeformationAt(deformation, targets, year, floatAttribute) {
  const { from, to, t } = deformationBlend(deformation.years, year);
  const a = deformation.positions[from];
  const b = deformation.positions[to];
  targets.forEach(({ mesh, offset }) => {
    const geometry = mesh.geometry;
    let position = geometry.attributes.position;
    if (position.isInterleavedBufferAttribute || !(position.array instanceof Float32Array) || position.normalized) {
      position = floatAttribute(position.count);
      geometry.setAttribute("position", position);
    }
    const array = position.array;
    const start = offset * 3;
    for (let i = 0; i < position.count * 3; i += 1) {
      array[i] = a[start + i] + (b[start + i] - a[start + i]) * t;
    }
    position.needsUpdate = true;
    if (geometry.attributes.normal) geometry.computeVertexNormals();
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
  });
}
