import './main-CmwZEazX.js';
import { ak as DataTexture, av as RGBAFormat, aP as UnsignedByteType, a4 as NoColorSpace, j as LinearFilter, fj as ShaderMaterial, bp as PlaneGeometry, h as Mesh, i as Scene, a2 as OrthographicCamera, f_ as WebGLRenderTarget, L as LinearMipmapLinearFilter, eS as MathUtils } from './three-DFOZOE3B.js';
import './feature-icons-7SqMV4aZ.js';
import './model-extension-CzToYsyW.js';
import './intro-scene-pjir86Ue.js';
import './room-acoustics-Bwk-VQOn.js';
import './_commonjsHelpers-1n8l_yFW.js';
import './slice-stack-HPsHxT3J.js';
import './image-slices-reader-DOIF19sD.js';
import './volume-voxels-CI6ldnye.js';

// Reflectance Transformation Imaging: a surface photographed under many
// lights, kept as a few coefficients per pixel from which the image under
// any light is computed - raking light on worn inscriptions, tool marks,
// coins, seals. Read here: PTM (Polynomial Texture Maps, HP Labs) and RTI
// with hemispherical harmonics (HSH, Cultural Heritage Imaging's RTIBuilder);
// shown by image2d.js, relit on the GPU into the texture its tools work on.
//
//   .ptm  "PTM_1.2", a format line, width, height, 6 scales, 6 biases, then
//         bytes: coefficient = (byte - bias) * scale.
//         PTM_FORMAT_LRGB  6 luminance coefficients a pixel, then R, G, B a
//                          pixel: colour = L(lu, lv) * RGB / 255
//         PTM_FORMAT_RGB   6 coefficients a pixel for red, then for green,
//                          then for blue
//         L = a0 lu² + a1 lv² + a2 lu lv + a3 lu + a4 lv + a5
//   .rti  "#" comment lines, "3" (HSH), "width height 3", "terms 2 1"
//         (4 or 9 terms), the terms' scales and biases (float32), then
//         a byte a term a band a pixel: coefficient = byte / 255 * scale + bias
//
// Rows run from the bottom up in both (they are flipped here, to the top
// first as an image's). Compressed PTMs (PTM_FORMAT_JPEG_*) are not read.

const HSH = 3;
const MAX_SLOTS = 28;
const ascii = (bytes, from, to) => String.fromCharCode(...bytes.subarray(from, to));

// The text lines at the start of `bytes`, and where the bytes after them
// begin (`count` lines; lines of comments starting with "#" skipped when
// `comments`).
function headerLines(bytes, count, { comments = false } = {}) {
  const lines = [];
  let at = 0;
  while (lines.length < count && at < bytes.length) {
    let end = at;
    while (end < bytes.length && bytes[end] !== 10) end += 1;
    const line = ascii(bytes, at, Math.min(end, at + 4096)).replace(/\r$/, "").trim();
    at = end + 1;
    if (comments && line.startsWith("#")) continue;
    if (!line && lines.length) continue;
    lines.push(line);
  }
  return { lines, offset: at };
}

const numbers = (line) => line.split(/\s+/).filter(Boolean).map(Number);

// Rows from the bottom up -> top first, each `rowBytes` long.
function flipRows(source, height, rowBytes) {
  const out = new Uint8Array(source.length);
  for (let y = 0; y < height; y += 1) out.set(source.subarray(y * rowBytes, (y + 1) * rowBytes), (height - 1 - y) * rowBytes);
  return out;
}

// Coefficients as RGBA planes: `slots` values a pixel (interleaved in
// `values`, top first), 4 a plane.
function toPlanes(values, width, height, slots) {
  const count = width * height;
  const planes = [];
  for (let p = 0; p < Math.ceil(slots / 4); p += 1) {
    const plane = new Uint8Array(count * 4);
    for (let i = 0; i < count; i += 1) {
      for (let c = 0; c < 4; c += 1) {
        const slot = p * 4 + c;
        plane[i * 4 + c] = slot < slots ? values[i * slots + slot] : 0;
      }
    }
    planes.push(plane);
  }
  return planes;
}

function readPtm(bytes) {
  // The format line may be on the version line's own.
  const { lines } = headerLines(bytes, 2);
  const format = (lines[1] || "").split(/\s+/)[0];
  if (/JPEG/i.test(format)) throw new Error(`${format}: compressed PTMs are not supported`);
  if (format !== "PTM_FORMAT_LRGB" && format !== "PTM_FORMAT_RGB") throw new Error(`${format || "This PTM"} is not supported (PTM_FORMAT_LRGB and PTM_FORMAT_RGB are)`);
  // Width, height, scales and biases: whatever their lines, 2 + 6 + 6 numbers.
  let { offset } = headerLines(bytes, 2);
  const values = [];
  while (values.length < 14 && offset < bytes.length) {
    let end = offset;
    while (end < bytes.length && bytes[end] !== 10) end += 1;
    values.push(...numbers(ascii(bytes, offset, end).replace(/\r$/, "")));
    offset = end + 1;
  }
  const [width, height] = values;
  const scale = values.slice(2, 8);
  const bias = values.slice(8, 14);
  if (!(width > 0 && height > 0) || scale.length < 6 || bias.length < 6) throw new Error("Not a PTM: its header has no size, scales or biases");
  const count = width * height;
  const data = bytes.subarray(offset);
  if (format === "PTM_FORMAT_LRGB") {
    if (data.length < count * 9) throw new Error("The PTM is shorter than its size says");
    const coefficients = flipRows(data.subarray(0, count * 6), height, width * 6);
    const rgb = flipRows(data.subarray(count * 6, count * 9), height, width * 3);
    const values9 = new Uint8Array(count * 9);
    for (let i = 0; i < count; i += 1) {
      values9.set(coefficients.subarray(i * 6, i * 6 + 6), i * 9);
      values9.set(rgb.subarray(i * 3, i * 3 + 3), i * 9 + 6);
    }
    return {
      kind: "ptm",
      format: "PTM (LRGB)",
      width,
      height,
      terms: 6,
      luminance: true,
      planes: toPlanes(values9, width, height, 9),
      // byte / 255 * s + b: (byte - bias) * scale; R, G, B as bytes.
      scale: [...scale.map((s) => s * 255), 255, 255, 255],
      bias: [...scale.map((s, i) => -bias[i] * s), 0, 0, 0],
      output: 1 / (255 * 255),
    };
  }
  if (data.length < count * 18) throw new Error("The PTM is shorter than its size says");
  const bands = [0, 1, 2].map((band) => flipRows(data.subarray(band * count * 6, (band + 1) * count * 6), height, width * 6));
  const values18 = new Uint8Array(count * 18);
  for (let i = 0; i < count; i += 1) {
    for (let band = 0; band < 3; band += 1) values18.set(bands[band].subarray(i * 6, i * 6 + 6), i * 18 + band * 6);
  }
  return {
    kind: "ptm",
    format: "PTM (RGB)",
    width,
    height,
    terms: 6,
    luminance: false,
    planes: toPlanes(values18, width, height, 18),
    scale: [0, 1, 2].flatMap(() => scale.map((s) => s * 255)),
    bias: [0, 1, 2].flatMap(() => scale.map((s, i) => -bias[i] * s)),
    output: 1 / 255,
  };
}

function readHsh(bytes) {
  const { lines, offset } = headerLines(bytes, 3, { comments: true });
  const [type] = numbers(lines[0] || "");
  if (type !== HSH) throw new Error(`RTI type ${type}: only hemispherical harmonics (3) are supported`);
  const [width, height, bands] = numbers(lines[1] || "");
  const [terms, , elementSize] = numbers(lines[2] || "");
  if (!(width > 0 && height > 0) || bands !== 3) throw new Error("The RTI has no size, or not 3 colour bands");
  if (![4, 9].includes(terms)) throw new Error(`An RTI of ${terms} terms is not supported (4 and 9 are)`);
  if (elementSize && elementSize !== 1) throw new Error("Only RTIs of a byte a coefficient are supported");
  if (bands * terms > MAX_SLOTS) throw new Error("Too many coefficients");
  const view = new DataView(bytes.buffer, bytes.byteOffset + offset, terms * 8);
  const scale = Array.from({ length: terms }, (_v, t) => view.getFloat32(t * 4, true));
  const bias = Array.from({ length: terms }, (_v, t) => view.getFloat32(terms * 4 + t * 4, true));
  const start = offset + terms * 8;
  const count = width * height;
  const slots = bands * terms;
  if (bytes.length - start < count * slots) throw new Error("The RTI is shorter than its size says");
  const values = flipRows(bytes.subarray(start, start + count * slots), height, width * slots);
  return {
    kind: "hsh",
    format: `RTI (HSH, ${terms} terms)`,
    width,
    height,
    terms,
    luminance: false,
    planes: toPlanes(values, width, height, slots),
    scale: [0, 1, 2].flatMap(() => scale),
    bias: [0, 1, 2].flatMap(() => bias),
    output: 1,
  };
}

function readRelightable(buffer) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  if (ascii(bytes, 0, 3) === "PTM") return readPtm(bytes);
  return readHsh(bytes);
}

// The weights of the terms for a light.
function basisWeights(data, [lx, ly, lz]) {
  if (data.kind === "ptm") return [lx * lx, ly * ly, lx * ly, lx, ly, 1];
  let phi = Math.atan2(ly, lx);
  if (phi < 0) phi += 2 * Math.PI;
  const theta = Math.min(Math.acos(MathUtils.clamp(lz, -1, 1)), Math.PI / 2 - 0.04);
  const ct = Math.cos(theta);
  const ct2 = ct * ct;
  const root = Math.sqrt(Math.max(0, ct - ct2));
  const w = [
    1 / Math.sqrt(2 * Math.PI),
    Math.sqrt(6 / Math.PI) * Math.cos(phi) * root,
    Math.sqrt(3 / (2 * Math.PI)) * (-1 + 2 * ct),
    Math.sqrt(6 / Math.PI) * root * Math.sin(phi),
  ];
  if (data.terms > 4) {
    w.push(
      Math.sqrt(30 / Math.PI) * Math.cos(2 * phi) * (-ct + ct2),
      Math.sqrt(30 / Math.PI) * Math.cos(phi) * (-1 + 2 * ct) * root,
      Math.sqrt(5 / (2 * Math.PI)) * (1 - 6 * ct + 6 * ct2),
      Math.sqrt(30 / Math.PI) * (-1 + 2 * ct) * root * Math.sin(phi),
      Math.sqrt(30 / Math.PI) * (-ct + ct2) * Math.sin(2 * phi),
    );
  }
  return w;
}

const PLANES = MAX_SLOTS / 4;
const fragmentShader = `
${Array.from({ length: PLANES }, (_v, p) => `uniform sampler2D plane${p};`).join("\n")}
uniform float scale[${MAX_SLOTS}];
uniform float bias[${MAX_SLOTS}];
uniform float weights[9];
uniform int terms;
uniform bool lrgb;
uniform float outScale;
varying vec2 vUv;
void main() {
  float c[${MAX_SLOTS}];
${Array.from({ length: PLANES }, (_v, p) => `  { vec4 v = texture2D(plane${p}, vUv); c[${p * 4}] = v.r; c[${p * 4 + 1}] = v.g; c[${p * 4 + 2}] = v.b; c[${p * 4 + 3}] = v.a; }`).join("\n")}
  for (int i = 0; i < ${MAX_SLOTS}; i++) c[i] = c[i] * scale[i] + bias[i];
  vec3 color;
  if (lrgb) {
    float l = 0.0;
    for (int t = 0; t < 6; t++) l += weights[t] * c[t];
    color = l * vec3(c[6], c[7], c[8]);
  } else {
    for (int b = 0; b < 3; b++) {
      float v = 0.0;
      for (int t = 0; t < 9; t++) {
        if (t < terms) v += weights[t] * c[b * terms + t];
      }
      color[b] = v;
    }
  }
  gl_FragColor = vec4(clamp(color * outScale, 0.0, 1.0), 1.0);
}`;

const vertexShader = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

// The relit image as a texture (rendered on the GPU at the image's size):
// render(light) when the light moves; pixels(size) for statistics.
function createRelighter(renderer, data) {
  const limit = renderer.capabilities.maxTextureSize;
  if (data.width > limit || data.height > limit) throw new Error(`The image is larger than this device's textures (${limit} pixels)`);
  const empty = new DataTexture(new Uint8Array(4), 1, 1);
  empty.needsUpdate = true;
  const textures = data.planes.map((plane) => {
    const texture = new DataTexture(plane, data.width, data.height, RGBAFormat, UnsignedByteType);
    texture.colorSpace = NoColorSpace;
    texture.minFilter = LinearFilter;
    texture.magFilter = LinearFilter;
    texture.generateMipmaps = false;
    texture.needsUpdate = true;
    return texture;
  });
  const pad = (list) => Array.from({ length: MAX_SLOTS }, (_v, i) => Number(list[i]) || 0);
  const uniforms = {
    scale: { value: pad(data.scale) },
    bias: { value: pad(data.bias) },
    weights: { value: new Array(9).fill(0) },
    terms: { value: data.terms },
    lrgb: { value: data.luminance },
    outScale: { value: data.output },
  };
  for (let p = 0; p < PLANES; p += 1) uniforms[`plane${p}`] = { value: textures[p] || empty };
  const material = new ShaderMaterial({ uniforms, vertexShader, fragmentShader, depthTest: false, depthWrite: false });
  const geometry = new PlaneGeometry(2, 2);
  const quad = new Mesh(geometry, material);
  quad.frustumCulled = false;
  const scene = new Scene();
  scene.add(quad);
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const target = new WebGLRenderTarget(data.width, data.height, {
    generateMipmaps: true,
    minFilter: LinearMipmapLinearFilter,
    magFilter: LinearFilter,
    colorSpace: NoColorSpace,
    depthBuffer: false,
  });
  const draw = (into) => {
    const previous = renderer.getRenderTarget();
    const xr = renderer.xr.enabled;
    renderer.xr.enabled = false;
    try {
      renderer.setRenderTarget(into);
      renderer.render(scene, camera);
    } finally {
      renderer.setRenderTarget(previous);
      renderer.xr.enabled = xr;
    }
  };
  let light = null;
  return {
    texture: target.texture,
    width: data.width,
    height: data.height,
    get light() {
      return light;
    },
    render(direction) {
      light = direction.slice();
      const weights = basisWeights(data, direction);
      uniforms.weights.value = [...weights, ...new Array(9 - weights.length).fill(0)];
      draw(target);
    },
    // The image at most `size` across, RGBA (rows bottom-up).
    pixels(size) {
      const factor = Math.min(1, size / Math.max(data.width, data.height));
      const width = Math.max(1, Math.round(data.width * factor));
      const height = Math.max(1, Math.round(data.height * factor));
      const small = new WebGLRenderTarget(width, height, { depthBuffer: false });
      const pixels = new Uint8Array(width * height * 4);
      try {
        draw(small);
        renderer.readRenderTargetPixels(small, 0, 0, width, height, pixels);
      } finally {
        small.dispose();
      }
      return { pixels, width, height };
    },
    dispose() {
      target.dispose();
      textures.forEach((texture) => texture.dispose());
      empty.dispose();
      material.dispose();
      geometry.dispose();
    },
  };
}

export { basisWeights, createRelighter, readRelightable };
//# sourceMappingURL=rti-relight-D0hIbw2-.js.map
