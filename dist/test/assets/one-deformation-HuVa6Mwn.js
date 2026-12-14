import { unzlibSync } from './browser-DVoBUnfG.js';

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


const PNG_SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];

// --- PNG, 8 or 16 bits per channel, grey/RGB/RGBA, not interlaced ---

function decodePng(bytes) {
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

// --- Reading and applying it ---

// The part's deformation from its PNG: { years, vertices, positions } with
// positions[k] the Float32Array of year k.
function readDeformation(deformation, bytes) {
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
function deformationBlend(years, year) {
  if (!(year > years[0])) return { from: 0, to: 0, t: 0 };
  const last = years.length - 1;
  if (year >= years[last]) return { from: last, to: last, t: 0 };
  let from = 0;
  while (years[from + 1] <= year) from += 1;
  return { from, to: from + 1, t: (year - years[from]) / (years[from + 1] - years[from]) };
}

// The meshes of a part's object, in the order above, if their vertices add
// up to `vertices`; else null (a coarser level: not deformed).
function deformationTargets(object, vertices) {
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
function applyDeformationAt(deformation, targets, year, floatAttribute) {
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

export { applyDeformationAt, decodePng, deformationBlend, deformationTargets, readDeformation };
//# sourceMappingURL=one-deformation-BJTJ8UDZ.js.map
