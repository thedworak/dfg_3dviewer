import { a as core, w as wholeImageUrl, b as readImageMetadata, t as tilesOver, d as readImageInfo, B as BASE_SIZE } from './main-CmwZEazX.js';
import { eS as MathUtils, aM as Group, h as Mesh, bp as PlaneGeometry, f_ as WebGLRenderTarget, a2 as OrthographicCamera, i as Scene, ab as Texture, a4 as NoColorSpace, L as LinearMipmapLinearFilter, j as LinearFilter, a7 as NearestFilter, ak as DataTexture, fj as ShaderMaterial, Y as Vector4, M as Matrix3, V as Vector3, Q as Vector2, a1 as Matrix4, aq as Plane, ff as Ray } from './three-DFOZOE3B.js';
import './feature-icons-7SqMV4aZ.js';
import './model-extension-CzToYsyW.js';
import './intro-scene-pjir86Ue.js';
import './room-acoustics-Bwk-VQOn.js';
import './_commonjsHelpers-1n8l_yFW.js';
import './slice-stack-HPsHxT3J.js';
import './image-slices-reader-DOIF19sD.js';
import './volume-voxels-CI6ldnye.js';

// 2D images (JPEG, PNG, WebP, AVIF, GIF, BMP): one image, or a set of them
// (a .zip of photos, several files dropped at once), shown as a plane facing
// the camera and enhanced on the GPU. Loaded dynamically by loaders.js.
//
// The plane is the image's size in metres when the file gives its
// resolution (DPI: a scan, a document), so the ruler measures the object;
// else one scene unit per pixel. Its shader (FRAGMENT) applies, in order:
//
//   sharpen      unsharp mask (the pixel against its four neighbours)
//   black, white the black and white points (set on the histogram, which is
//                the original's): the range between them stretched to the
//                whole
//   dstretch     decorrelation stretch: the colours rotated onto their
//                principal axes, each stretched to the same spread and
//                rotated back - faint pigments (rock art, faded ink, a
//                palimpsest) stand out in strong colours
//   levels       auto levels: each channel from its 0.5th to its 99.5th
//                percentile stretched to the full range
//   equalize     histogram equalisation of the luminance (a LUT)
//   channel      all, red, green, blue or the luminance alone
//   brightness, contrast, gamma, saturation
//   relief       embossed in a light direction: worn inscriptions, tool
//                marks, coins (as a raking light does to a 3D model)
//   edges        Sobel edges
//   invert
//   falseColor   the luminance through a colour map (inferno, viridis,
//                turbo): small differences in brightness seen as hues
//
// and, comparing, shows the original: in a loupe under the cursor, a little
// magnified (`loupeZoom`), or left of a line at `split` (`compareMode`). Transparency over a
// checkerboard. The statistics (histogram, percentiles, LUT, colour
// covariance) come once per image from a copy at most STATS_SIZE pixels
// across. Settings (root.userData.image) are JSON and shared by the images
// of a set.
//
// Deep zoom: an image from an IIIF Image API service (an item with `iiif`,
// IIIF/image-service.js) is the whole image at most BASE_SIZE pixels across,
// with the statistics of it, and over it the tiles of the level the zoom
// needs, each a plane of its own with the same shader and settings (its
// `region`: where it is in the image). Tiles of a coarser level stay until
// the finer ones are in. A filter that reads neighbours (sharpen, relief,
// edges) sees a tile's edge as the image's.

const IMAGE_FILTER_DEFAULTS = Object.freeze({
  brightness: 0,
  contrast: 1,
  gamma: 1,
  saturation: 1,
  invert: false,
  channel: "rgb",
  autoLevels: false,
  equalize: false,
  sharpen: 0,
  relief: 0,
  reliefAngle: 135,
  edges: 0,
  dstretch: false,
  falseColor: "none",
  // The light of a relit image (PTM, RTI): from (degrees, 0: the right, 90:
  // the top), and its height above the surface (degrees).
  lightAzimuth: 135,
  lightElevation: 45,
  black: 0,
  white: 1,
  compare: false,
  compareMode: "loupe",
  loupeZoom: 1.5,
  split: 0.5,
});
const COMPARE_MODES = ["loupe", "line"];
const IMAGE_CHANNELS = ["rgb", "red", "green", "blue", "luminance"];
const FALSE_COLOR_MAPS = ["none", "inferno", "viridis", "turbo"];
const STATS_SIZE = 512;
const MAX_TEXTURE = 8192;
const THUMBNAIL_SIZE = 160;

const states = new WeakMap();
const getImageState = (root) => states.get(root) || null;

const VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Colour maps: polynomial fits of matplotlib's inferno and viridis and of
// Google's turbo.
const FRAGMENT = /* glsl */ `
  uniform sampler2D map;
  uniform sampler2D lut;
  uniform vec2 texel;
  uniform float brightness;
  uniform float contrast;
  uniform float gamma;
  uniform float saturation;
  uniform float sharpen;
  uniform float relief;
  uniform float reliefAngle;
  uniform float edges;
  uniform float split;
  uniform float black;
  uniform float white;
  uniform vec4 loupe;
  uniform vec2 loupeAt;
  uniform bool invert;
  uniform bool equalize;
  uniform bool dstretch;
  uniform bool levels;
  uniform bool encodeLinear;
  uniform int channel;
  uniform int falseColor;
  uniform vec3 levelLow;
  uniform vec3 levelHigh;
  uniform vec3 dMean;
  uniform mat3 dMatrix;
  uniform vec4 region;
  varying vec2 vUv;

  vec4 tex(vec2 uv) { return texture2D(map, vec2(uv.x, 1.0 - uv.y)); }
  float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

  vec3 inferno(float t) {
    const vec3 c0 = vec3(0.0002189403691192265, 0.001651004631001012, -0.01948089843709184);
    const vec3 c1 = vec3(0.1065134194856116, 0.5639564367884091, 3.932712388889277);
    const vec3 c2 = vec3(11.60249308247187, -3.972853965665698, -15.9423941062914);
    const vec3 c3 = vec3(-41.70399613139459, 17.43639888205313, 44.35414519872813);
    const vec3 c4 = vec3(77.162935699427, -33.40235894210092, -81.80730925738993);
    const vec3 c5 = vec3(-71.31942824499214, 32.62606426397723, 73.20951985803202);
    const vec3 c6 = vec3(25.13112622477341, -12.24266895238567, -23.07032500287172);
    return c0 + t * (c1 + t * (c2 + t * (c3 + t * (c4 + t * (c5 + t * c6)))));
  }
  vec3 viridis(float t) {
    const vec3 c0 = vec3(0.2777273272234177, 0.005407344544966578, 0.3340998053353061);
    const vec3 c1 = vec3(0.1050930431085774, 1.404613529898575, 1.384590162594685);
    const vec3 c2 = vec3(-0.3308618287255563, 0.214847559468213, 0.09509516302823659);
    const vec3 c3 = vec3(-4.634230498983486, -5.799100973351585, -19.33244095627987);
    const vec3 c4 = vec3(6.228269936347081, 14.17993336680509, 56.69055260068105);
    const vec3 c5 = vec3(4.776384997670288, -13.74514537774601, -65.35303263337234);
    const vec3 c6 = vec3(-5.435455855934631, 4.645852612178535, 26.3124352495832);
    return c0 + t * (c1 + t * (c2 + t * (c3 + t * (c4 + t * (c5 + t * c6)))));
  }
  vec3 turbo(float t) {
    const vec4 kr = vec4(0.13572138, 4.61539260, -42.66032258, 132.13108234);
    const vec4 kg = vec4(0.09140261, 2.19418839, 4.84296658, -14.18503333);
    const vec4 kb = vec4(0.10667330, 12.64194608, -60.58204836, 110.36276771);
    const vec2 kr2 = vec2(-152.94239396, 59.28637943);
    const vec2 kg2 = vec2(4.27729857, 2.82956604);
    const vec2 kb2 = vec2(-89.90310912, 27.34824973);
    vec4 v4 = vec4(1.0, t, t * t, t * t * t);
    vec2 v2 = v4.zw * v4.z;
    return vec3(dot(v4, kr) + dot(v2, kr2), dot(v4, kg) + dot(v2, kg2), dot(v4, kb) + dot(v2, kb2));
  }
  vec3 toLinear(vec3 c) {
    return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c));
  }

  void main() {
    // Where in the whole image (a tile is a part of it).
    vec2 g = region.xy + vUv * region.zw;
    // The loupe (x, y, radius in the drawing buffer's pixels; zoom): in it
    // the original, magnified about the point under its centre. Where that
    // is in another tile, this one leaves the pixel to the image under it.
    float inLoupe = -1.0;
    vec2 uv = vUv;
    if (loupe.w > 0.0) {
      inLoupe = distance(gl_FragCoord.xy, loupe.xy) - loupe.z;
      if (inLoupe < 0.0) {
        uv = (loupeAt + (g - loupeAt) / loupe.w - region.xy) / region.zw;
        if (any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) discard;
      }
    }
    vec4 source = tex(uv);
    vec3 c = source.rgb;
    if (sharpen > 0.0) {
      vec3 around = tex(vUv + vec2(texel.x, 0.0)).rgb + tex(vUv - vec2(texel.x, 0.0)).rgb
        + tex(vUv + vec2(0.0, texel.y)).rgb + tex(vUv - vec2(0.0, texel.y)).rgb;
      c = clamp(c + sharpen * (4.0 * c - around), 0.0, 1.0);
    }
    // The black and white points are on the original's histogram: first.
    // The stretch spreads the colours itself: of them it keeps the clipping.
    float range = max(white - black, 0.004);
    if (black > 0.0 || white < 1.0) c = clamp((c - black) / range, 0.0, 1.0);
    if (dstretch) c = clamp(dMatrix * (c * range + black - dMean) + vec3(0.5), 0.0, 1.0);
    if (levels) c = clamp((c - (levelLow - black) / range) / max((levelHigh - levelLow) / range, vec3(0.004)), 0.0, 1.0);
    if (equalize) {
      float y = luma(c);
      float mapped = texture2D(lut, vec2(y * (255.0 / 256.0) + 0.5 / 256.0, 0.5)).r;
      c = clamp(c * (mapped / max(y, 0.004)), 0.0, 1.0);
    }
    if (channel == 1) c = vec3(c.r);
    else if (channel == 2) c = vec3(c.g);
    else if (channel == 3) c = vec3(c.b);
    else if (channel == 4) c = vec3(luma(c));
    c = (c - 0.5) * contrast + 0.5 + brightness;
    c = pow(clamp(c, 0.0, 1.0), vec3(1.0 / gamma));
    c = clamp(mix(vec3(luma(c)), c, saturation), 0.0, 1.0);
    if (relief > 0.0) {
      vec2 d = vec2(cos(reliefAngle), sin(reliefAngle)) * texel * 1.5;
      float shade = clamp(0.5 + (luma(tex(vUv - d).rgb) - luma(tex(vUv + d).rgb)) * 4.0, 0.0, 1.0);
      c = mix(c, vec3(shade), relief);
    }
    if (edges > 0.0) {
      float tl = luma(tex(vUv + vec2(-texel.x, texel.y)).rgb);
      float t = luma(tex(vUv + vec2(0.0, texel.y)).rgb);
      float tr = luma(tex(vUv + texel).rgb);
      float l = luma(tex(vUv - vec2(texel.x, 0.0)).rgb);
      float r = luma(tex(vUv + vec2(texel.x, 0.0)).rgb);
      float bl = luma(tex(vUv - texel).rgb);
      float b = luma(tex(vUv - vec2(0.0, texel.y)).rgb);
      float br = luma(tex(vUv + vec2(texel.x, -texel.y)).rgb);
      float gx = tr + 2.0 * r + br - tl - 2.0 * l - bl;
      float gy = tl + 2.0 * t + tr - bl - 2.0 * b - br;
      c = mix(c, vec3(clamp(length(vec2(gx, gy)) * 1.5, 0.0, 1.0)), edges);
    }
    if (invert) c = 1.0 - c;
    if (falseColor == 1) c = inferno(luma(c));
    else if (falseColor == 2) c = viridis(luma(c));
    else if (falseColor == 3) c = turbo(luma(c));
    c = clamp(c, 0.0, 1.0);
    if (split >= 0.0 && g.x < split) c = source.rgb;
    if (inLoupe < 0.0 && loupe.w > 0.0) c = source.rgb;
    // Transparency over a checkerboard.
    float check = mod(floor(gl_FragCoord.x / 8.0) + floor(gl_FragCoord.y / 8.0), 2.0);
    c = mix(vec3(0.78 + 0.12 * check), c, source.a);
    if (split >= 0.0 && abs(g.x - split) < max(fwidth(g.x), texel.x * region.z) * 1.5) c = vec3(1.0, 0.72, 0.3);
    // The loupe's rim, with a soft shadow outside it.
    if (loupe.w > 0.0) {
      float rim = loupe.z / 45.0;
      if (abs(inLoupe + rim) < rim) c = vec3(1.0, 0.72, 0.3);
      else if (inLoupe >= 0.0 && inLoupe < 4.0 * rim) c *= mix(0.55, 1.0, inLoupe / (4.0 * rim));
    }
    gl_FragColor = vec4(encodeLinear ? toLinear(c) : c, 1.0);
    #include <colorspace_fragment>
  }
`;

function createMaterial() {
  const lut = new DataTexture(new Uint8Array(256 * 4).fill(255), 256, 1);
  lut.needsUpdate = true;
  return new ShaderMaterial({
    name: "Image",
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    toneMapped: false,
    uniforms: {
      map: { value: null },
      lut: { value: lut },
      texel: { value: new Vector2(1 / 1024, 1 / 1024) },
      brightness: { value: 0 },
      contrast: { value: 1 },
      gamma: { value: 1 },
      saturation: { value: 1 },
      sharpen: { value: 0 },
      relief: { value: 0 },
      reliefAngle: { value: 0 },
      edges: { value: 0 },
      split: { value: -1 },
      black: { value: 0 },
      white: { value: 1 },
      loupe: { value: new Vector4(0, 0, 0, 0) },
      loupeAt: { value: new Vector2(0.5, 0.5) },
      invert: { value: false },
      equalize: { value: false },
      dstretch: { value: false },
      levels: { value: false },
      encodeLinear: { value: true },
      channel: { value: 0 },
      falseColor: { value: 0 },
      levelLow: { value: new Vector3(0, 0, 0) },
      levelHigh: { value: new Vector3(1, 1, 1) },
      dMean: { value: new Vector3(0.5, 0.5, 0.5) },
      dMatrix: { value: new Matrix3() },
      region: { value: new Vector4(0, 0, 1, 1) },
    },
  });
}

// A tile's material: the image's own uniforms (the settings, the
// statistics), its own texture, texel size and place in the image.
function createTileMaterial(base, texture, tile, info) {
  return new ShaderMaterial({
    name: "Image tile",
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    toneMapped: false,
    uniforms: {
      ...base.uniforms,
      map: { value: texture },
      texel: { value: new Vector2(1 / tile.width, 1 / tile.height) },
      region: { value: new Vector4(tile.x / info.width, tile.y / info.height, tile.w / info.width, tile.h / info.height) },
    },
  });
}

// ---- statistics ----

// Eigen decomposition of a symmetric 3×3 matrix (Jacobi rotations):
// { values: [3], vectors: [3][3] (columns) }.
function symmetricEigen(m) {
  const a = m.map((row) => row.slice());
  const v = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let sweep = 0; sweep < 32; sweep++) {
    let off = 0;
    for (let p = 0; p < 3; p++) for (let q = p + 1; q < 3; q++) off += a[p][q] ** 2;
    if (off < 1e-14) break;
    for (let p = 0; p < 3; p++) {
      for (let q = p + 1; q < 3; q++) {
        if (Math.abs(a[p][q]) < 1e-15) continue;
        const theta = (a[q][q] - a[p][p]) / (2 * a[p][q]);
        const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
        const c = 1 / Math.sqrt(t * t + 1);
        const s = t * c;
        for (let k = 0; k < 3; k++) {
          const akp = a[k][p];
          const akq = a[k][q];
          a[k][p] = c * akp - s * akq;
          a[k][q] = s * akp + c * akq;
        }
        for (let k = 0; k < 3; k++) {
          const apk = a[p][k];
          const aqk = a[q][k];
          a[p][k] = c * apk - s * aqk;
          a[q][k] = s * apk + c * aqk;
        }
        for (let k = 0; k < 3; k++) {
          const vkp = v[k][p];
          const vkq = v[k][q];
          v[k][p] = c * vkp - s * vkq;
          v[k][q] = s * vkp + c * vkq;
        }
      }
    }
  }
  return { values: [a[0][0], a[1][1], a[2][2]], vectors: v };
}

// Histogram, percentiles, the equalisation LUT and the decorrelation
// stretch of RGBA pixels (0..255).
function imageStatistics(pixels) {
  const histogram = [new Uint32Array(256), new Uint32Array(256), new Uint32Array(256), new Uint32Array(256)];
  let count = 0;
  const sum = [0, 0, 0];
  const products = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < 8) continue;
    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];
    histogram[0][r] += 1;
    histogram[1][g] += 1;
    histogram[2][b] += 1;
    histogram[3][Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b)] += 1;
    const x = r / 255;
    const y = g / 255;
    const z = b / 255;
    sum[0] += x; sum[1] += y; sum[2] += z;
    products[0] += x * x; products[1] += x * y; products[2] += x * z;
    products[3] += y * y; products[4] += y * z; products[5] += z * z;
    count += 1;
  }
  const n = Math.max(1, count);
  const percentile = (bins, fraction) => {
    const goal = fraction * n;
    let total = 0;
    for (let i = 0; i < 256; i++) {
      total += bins[i];
      if (total >= goal) return i / 255;
    }
    return 1;
  };
  const low = [0, 1, 2].map((c) => percentile(histogram[c], 0.005));
  const high = [0, 1, 2].map((c) => Math.max(percentile(histogram[c], 0.995), low[c] + 1 / 255));
  // Equalisation: the luminance's cumulative distribution.
  const lut = new Uint8Array(256 * 4);
  let total = 0;
  for (let i = 0; i < 256; i++) {
    total += histogram[3][i];
    const value = Math.round((total / n) * 255);
    lut.set([value, value, value, 255], i * 4);
  }
  // Decorrelation stretch: T = V · diag(target / sqrt(λ)) · Vᵀ.
  const mean = sum.map((value) => value / n);
  const cov = (k, a, b) => products[k] / n - mean[a] * mean[b];
  const covariance = [
    [cov(0, 0, 0), cov(1, 0, 1), cov(2, 0, 2)],
    [cov(1, 0, 1), cov(3, 1, 1), cov(4, 1, 2)],
    [cov(2, 0, 2), cov(4, 1, 2), cov(5, 2, 2)],
  ];
  const { values, vectors } = symmetricEigen(covariance);
  const target = 0.15;
  const scale = values.map((value) => target / Math.sqrt(Math.max(value, 1e-6)));
  const matrix = [0, 1, 2].map((row) => [0, 1, 2].map((column) => (
    [0, 1, 2].reduce((acc, k) => acc + vectors[row][k] * scale[k] * vectors[column][k], 0)
  )));
  return { histogram, count, low, high, lut, dstretch: { mean, matrix } };
}

// ---- loading ----

// An item of a service: its whole image at most BASE_SIZE across.
function itemUrl(item) {
  return item.iiif ? wholeImageUrl(item.iiif, Math.min(BASE_SIZE, maxTextureSize())).url : item.url;
}

// onProgress({ loaded, total }): the download, read as a stream when the
// server gives its length.
async function itemBytes(item, onProgress = null) {
  if (item.file) return item.file.arrayBuffer();
  const response = await fetch(itemUrl(item));
  if (!response.ok) throw new Error(`Could not load ${item.name} (${response.status}).`);
  const total = Number(response.headers.get("content-length")) || 0;
  if (!onProgress || !total || !response.body) return response.arrayBuffer();
  const bytes = new Uint8Array(total);
  const reader = response.body.getReader();
  let loaded = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    // A compressed response is longer than its Content-Length: read whole.
    if (loaded + value.length > total) {
      const chunks = [bytes.subarray(0, loaded), value];
      for (;;) {
        const next = await reader.read();
        if (next.done) break;
        chunks.push(next.value);
      }
      return new Blob(chunks).arrayBuffer();
    }
    bytes.set(value, loaded);
    loaded += value.length;
    onProgress({ loaded, total });
  }
  return bytes.buffer.slice(0, loaded);
}

function maxTextureSize() {
  return Math.min(MAX_TEXTURE, core.renderer?.capabilities?.maxTextureSize || 4096);
}

// The whole image of a service that reads its own pixels: at most BASE_SIZE
// across when tiles follow, else at most the texture size.
async function readerImage(reader) {
  const limit = reader.tiles.length ? Math.min(BASE_SIZE, maxTextureSize()) : maxTextureSize();
  const bitmap = await reader.readWhole(limit);
  return { bitmap, width: reader.width, height: reader.height };
}

// A PTM or RTI relit under the settings' light: a texture rendered at its
// size (rti-relight.js).
async function relitImage(state, bytes) {
  const { readRelightable, createRelighter } = await import('./rti-relight-BcZ5BtpL.js');
  const data = readRelightable(bytes);
  const relighter = createRelighter(core.renderer, data);
  relighter.render(relightDirection(state.root.userData.image));
  return { relighter, width: data.width, height: data.height, format: data.format };
}

function relightDirection(settings) {
  const azimuth = MathUtils.degToRad(settings.lightAzimuth);
  const elevation = MathUtils.degToRad(MathUtils.clamp(settings.lightElevation, 1, 90));
  return [Math.cos(elevation) * Math.cos(azimuth), Math.cos(elevation) * Math.sin(azimuth), Math.sin(elevation)];
}

function relitStatistics(relighter) {
  const { pixels } = relighter.pixels(STATS_SIZE);
  return imageStatistics(pixels);
}

// The image decoded, upright (EXIF orientation), at most the texture size.
async function decode(blob) {
  const options = { imageOrientation: "from-image", premultiplyAlpha: "none", colorSpaceConversion: "none" };
  let bitmap = await createImageBitmap(blob, options);
  const limit = maxTextureSize();
  const largest = Math.max(bitmap.width, bitmap.height);
  if (largest > limit) {
    const factor = limit / largest;
    const resized = await createImageBitmap(blob, {
      ...options,
      resizeWidth: Math.max(1, Math.round(bitmap.width * factor)),
      resizeHeight: Math.max(1, Math.round(bitmap.height * factor)),
      resizeQuality: "high",
    });
    const size = { width: bitmap.width, height: bitmap.height };
    bitmap.close();
    return { bitmap: resized, width: size.width, height: size.height };
  }
  return { bitmap, width: bitmap.width, height: bitmap.height };
}

function statisticsOf(bitmap) {
  const factor = Math.min(1, STATS_SIZE / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * factor));
  const height = Math.max(1, Math.round(bitmap.height * factor));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(bitmap, 0, 0, width, height);
  return imageStatistics(context.getImageData(0, 0, width, height).data);
}

const extensionOf = (item) => String(item.file?.name || item.url || item.name || "").split(/[?#]/)[0].split(".").pop().toLowerCase();

// An item read as a service when it is shown: an image service's info.json
// (a manifest's Image: IIIF/image-manifest.js; its file when the service
// fails), or a TIFF read a region at a time (tiff-image.js).
async function serviceItem(item) {
  if (item.iiif) return;
  if (item.infoUrl) {
    try {
      item.iiif = await readImageInfo(item.infoUrl);
      return;
    } catch (error) {
      if (!item.url) throw error;
      console.warn(`${item.name}: its image service failed, its file shown`, error);
      delete item.infoUrl;
    }
  }
  if (!/^tiff?$/.test(extensionOf(item))) return;
  const { tiffImageInfo } = await import('./tiff-image-DIx8pTMT.js');
  item.iiif = await tiffImageInfo(item.file ? { file: item.file } : { url: item.url }, item.name, null, { image: true });
}

// A small JPEG of the image for the filmstrip (a data: URL).
async function imageThumbnail(item) {
  if (item.thumbnail) return item.thumbnail;
  await serviceItem(item);
  let bitmap;
  if (item.iiif?.readWhole) {
    bitmap = await item.iiif.readWhole(THUMBNAIL_SIZE * 2);
  } else {
    const url = item.iiif ? wholeImageUrl(item.iiif, THUMBNAIL_SIZE * 2).url : item.url;
    const blob = (item.iiif ? null : item.file) || await (await fetch(url)).blob();
    bitmap = await createImageBitmap(blob, { imageOrientation: "from-image" });
  }
  const factor = Math.min(1, THUMBNAIL_SIZE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * factor));
  canvas.height = Math.max(1, Math.round(bitmap.height * factor));
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  item.thumbnail = canvas.toDataURL("image/jpeg", 0.8);
  return item.thumbnail;
}

// items: [{ name, file } | { name, url }], the set (one item: one image).
// onProgress: the download of the first image shown (the loading bar).
async function buildImageModel(items, { index = 0, name = "Image", onProgress = null } = {}) {
  const root = new Group();
  root.name = name;
  root.userData.isImage2D = true;
  root.userData.image = { ...IMAGE_FILTER_DEFAULTS };
  // Seen straight on (viewer-utils.js fitCameraToCenteredObject).
  root.userData.viewDirection = [0, 0, -1];
  const material = createMaterial();
  const plane = new Mesh(new PlaneGeometry(1, 1), material);
  plane.name = "Image";
  plane.userData.isImagePlane = true;
  root.add(plane);
  const state = { root, plane, material, items, index: -1, texture: null, stats: null, loading: null, listeners: new Set(), deep: null };
  states.set(root, state);
  // Deep zoom: the tiles the view needs, chosen as the plane is drawn.
  // Only for the viewer's own camera: other passes (a thumbnail, a helper's
  // view) draw the scene with theirs.
  plane.onBeforeRender = (renderer, _scene, camera) => {
    if (camera === core.camera || (camera.isArrayCamera && core.renderer?.xr?.isPresenting)) updateDeepZoom(state, renderer, camera);
  };
  await showImage(root, index, { onProgress });
  return root;
}

function onImageChange(root, listener) {
  const state = states.get(root);
  state?.listeners.add(listener);
  return () => state?.listeners.delete(listener);
}

// Shows image `index` of the set: its texture, its size, its statistics;
// the settings stay.
async function showImage(root, index, { onProgress = null } = {}) {
  const state = states.get(root);
  if (!state) return false;
  const count = state.items.length;
  const next = ((index % count) + count) % count;
  const item = state.items[next];
  const token = {};
  state.loading = token;
  await serviceItem(item);
  // A service that reads its own pixels (a TIFF: tiff-image.js) or one
  // read by URL.
  const reader = item.iiif?.readWhole ? item.iiif : null;
  // PTM, RTI: relit on the GPU (rti-relight.js).
  const relit = !item.iiif && /^(ptm|rti|hsh)$/.test(extensionOf(item));
  const bytes = reader ? null : await itemBytes(item, onProgress);
  let metadata;
  let decoded;
  if (relit) {
    decoded = await relitImage(state, bytes);
    metadata = { format: decoded.format, tags: {} };
  } else {
    metadata = reader ? { ...reader.metadata } : readImageMetadata(bytes, item.iiif ? "jpg" : extensionOf(item));
    decoded = reader ? await readerImage(reader) : await decode(new Blob([bytes]));
  }
  const { bitmap, relighter } = decoded;
  // A service's image: its full size, not the size of the whole image read.
  const width = item.iiif ? item.iiif.width : decoded.width;
  const height = item.iiif ? item.iiif.height : decoded.height;
  if (state.loading !== token || !states.has(root)) {
    bitmap?.close();
    relighter?.dispose();
    return false;
  }
  let texture;
  let stats;
  if (relighter) {
    texture = relighter.texture;
    texture.anisotropy = core.renderer?.capabilities?.getMaxAnisotropy?.() || 1;
    stats = relitStatistics(relighter);
  } else {
    stats = statisticsOf(bitmap);
    texture = new Texture(bitmap);
    texture.flipY = false;
    texture.colorSpace = NoColorSpace;
    texture.generateMipmaps = true;
    texture.minFilter = LinearMipmapLinearFilter;
    texture.magFilter = bitmap.width < width ? LinearFilter : NearestFilter;
    texture.anisotropy = core.renderer?.capabilities?.getMaxAnisotropy?.() || 1;
    texture.needsUpdate = true;
  }
  const previous = state.texture;
  const previousRelighter = state.relighter;
  disposeDeepZoom(state);
  state.relighter = relighter || null;
  state.texture = texture;
  state.stats = stats;
  state.index = next;
  state.loading = null;
  if (previousRelighter) previousRelighter.dispose();
  else if (previous) {
    previous.image?.close?.();
    previous.dispose();
  }
  // Metres per pixel from the resolution; else a unit per pixel.
  const metersPerPixel = metadata.dpi ? 0.0254 / metadata.dpi : null;
  const unit = metersPerPixel || 1;
  state.plane.scale.set(width * unit, height * unit, 1);
  state.plane.updateMatrixWorld(true);
  root.userData.imageMetersPerUnit = metersPerPixel ? 1 : null;
  root.userData.imageInfo = {
    name: item.name,
    index: next,
    count,
    size: bytes?.byteLength ?? item.file?.size,
    width,
    height,
    shown: [texture.image.width, texture.image.height],
    ...(relighter ? { relight: true } : {}),
    metersPerPixel,
    ...(item.iiif && !reader ? {
      service: { id: item.iiif.id, version: item.iiif.version, level: item.iiif.level },
      deepZoom: true,
    } : {}),
    ...(reader && item.iiif.tiles.length ? { deepZoom: true } : {}),
    ...metadata,
    tags: metadata.tags,
    // The service's image: its full size (the file read is its overview).
    ...(item.iiif && !reader ? { width, height, size: undefined, format: `IIIF Image API ${item.iiif.version}` } : {}),
    ...(reader ? { width, height } : {}),
  };
  const uniforms = state.material.uniforms;
  uniforms.map.value = texture;
  uniforms.texel.value.set(1 / texture.image.width, 1 / texture.image.height);
  uniforms.levelLow.value.fromArray(stats.low);
  uniforms.levelHigh.value.fromArray(stats.high);
  uniforms.lut.value.image.data.set(stats.lut);
  uniforms.lut.value.needsUpdate = true;
  uniforms.dMean.value.fromArray(stats.dstretch.mean);
  const m = stats.dstretch.matrix;
  uniforms.dMatrix.value.set(m[0][0], m[0][1], m[0][2], m[1][0], m[1][1], m[1][2], m[2][0], m[2][1], m[2][2]);
  if (item.iiif?.tiles.length) state.deep = createDeepZoom(state, item.iiif, texture.image.width);
  applyImageSettings(root);
  state.listeners.forEach((listener) => listener("image"));
  return true;
}

// ---- deep zoom ----

const MAX_TILES_SHOWN = 96;
const MAX_TILES_KEPT = 320;
const TILE_REQUESTS = 6;
const tileGeometry = new PlaneGeometry(1, 1);

function createDeepZoom(state, info, shownWidth) {
  const group = new Group();
  group.name = "Image tiles";
  state.plane.add(group);
  // The levels finer than the whole image shown, finest first.
  const baseScale = info.width / shownWidth;
  const levels = info.tiles[0].scaleFactors.filter((scale) => scale < baseScale * 0.99);
  return {
    info, group, levels, baseScale,
    tiles: new Map(), active: 0, frame: 0, level: null, failed: 0,
    publish() {
      state.root.userData.imageDeepZoom = {
        levels: levels.slice(),
        level: this.level,
        tiles: [...this.tiles.values()].filter((tile) => tile.texture).length,
        shown: this.group.children.filter((mesh) => mesh.visible).length,
        failed: this.failed,
      };
    },
  };
}

function disposeDeepZoom(state) {
  const deep = state.deep;
  if (!deep) return;
  state.deep = null;
  deep.closed = true;
  deep.tiles.forEach((tile) => disposeTile(tile));
  deep.group.removeFromParent();
  delete state.root.userData.imageDeepZoom;
}

function disposeTile(tile) {
  tile.abort?.abort();
  tile.mesh?.removeFromParent();
  tile.mesh?.material.dispose();
  tile.texture?.image?.close?.();
  tile.texture?.dispose();
}

const ndc = new Vector3();
const local = new Vector3();
const inverse = new Matrix4();
const ray = new Ray();
const facing = new Plane();
const hit = new Vector3();

// Screen pixels per image pixel, and the image's pixels in view, or null.
function viewOfImage(state, renderer, camera, info) {
  const plane = state.plane;
  plane.updateWorldMatrix(true, false);
  const size = renderer.getDrawingBufferSize(new Vector2());
  if (!size.x || !size.y) return null;
  inverse.copy(plane.matrixWorld).invert();
  facing.setFromNormalAndCoplanarPoint(
    new Vector3(0, 0, 1).transformDirection(plane.matrixWorld),
    new Vector3().setFromMatrixPosition(plane.matrixWorld),
  );
  let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
  let hits = 0;
  for (const [nx, ny] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]]) {
    ray.origin.setFromMatrixPosition(camera.matrixWorld);
    if (camera.isOrthographicCamera) {
      ray.origin.set(nx, ny, -1).unproject(camera);
      ray.direction.set(0, 0, -1).transformDirection(camera.matrixWorld);
    } else {
      ray.direction.set(nx, ny, 0.5).unproject(camera).sub(ray.origin).normalize();
    }
    if (!ray.intersectPlane(facing, hit)) continue;
    local.copy(hit).applyMatrix4(inverse);
    const px = (local.x + 0.5) * info.width;
    const py = (0.5 - local.y) * info.height;
    x0 = Math.min(x0, px); x1 = Math.max(x1, px);
    y0 = Math.min(y0, py); y1 = Math.max(y1, py);
    hits += 1;
  }
  if (hits < 4) return null;
  // One image pixel at the view's centre, on the screen.
  const centre = new Vector3((x0 + x1) / 2 / info.width - 0.5, 0.5 - (y0 + y1) / 2 / info.height, 0);
  const a = ndc.copy(centre).applyMatrix4(plane.matrixWorld).project(camera).clone();
  const b = ndc.copy(centre).setX(centre.x + 1 / info.width).applyMatrix4(plane.matrixWorld).project(camera);
  const screenPerImage = Math.hypot((b.x - a.x) * size.x / 2, (b.y - a.y) * size.y / 2);
  return {
    screenPerImage,
    x0: Math.max(0, x0), y0: Math.max(0, y0), x1: Math.min(info.width, x1), y1: Math.min(info.height, y1),
  };
}

function updateDeepZoom(state, renderer, camera) {
  const deep = state.deep;
  if (!deep || !camera) return;
  deep.frame += 1;
  const { info } = deep;
  const view = viewOfImage(state, renderer, camera, info);
  let wanted = [];
  let level = null;
  if (view && view.x1 > view.x0 && view.y1 > view.y0 && view.screenPerImage > 0) {
    // Image pixels per screen pixel: the coarsest level still as sharp.
    const need = 1 / view.screenPerImage;
    const sharp = deep.levels.filter((scale) => scale <= need * 1.01);
    level = sharp.length ? sharp[sharp.length - 1] : deep.levels[0] ?? null;
    if (need >= deep.baseScale * 0.99) level = null;
    // Too many tiles in view (a wide view of a huge image): a coarser level.
    while (level !== null) {
      wanted = tilesOver(info, level, view);
      if (wanted.length <= MAX_TILES_SHOWN) break;
      const coarser = deep.levels.find((scale) => scale > level);
      level = coarser ?? null;
      wanted = [];
    }
  }
  deep.level = level;
  const wantedKeys = new Set(wanted.map((tile) => tile.key));
  for (const spec of wanted) {
    let tile = deep.tiles.get(spec.key);
    if (!tile) {
      tile = { ...spec, texture: null, mesh: null, used: 0, loading: false, failed: false };
      deep.tiles.set(spec.key, tile);
    }
    tile.used = deep.frame;
  }
  // Load: the wanted tiles not in yet, a few at a time.
  for (const spec of wanted) {
    if (deep.active >= TILE_REQUESTS) break;
    const tile = deep.tiles.get(spec.key);
    if (!tile.texture && !tile.loading && !tile.failed) loadTile(state, deep, tile);
  }
  // Shown: the wanted tiles that are in, and the coarser ones in view under
  // them until the finer are in.
  const inView = (tile) => view && tile.x < view.x1 && tile.x + tile.w > view.x0 && tile.y < view.y1 && tile.y + tile.h > view.y0;
  const allIn = wanted.every((spec) => deep.tiles.get(spec.key).texture);
  deep.tiles.forEach((tile) => {
    if (!tile.mesh) return;
    const shown = level !== null && (wantedKeys.has(tile.key)
      || (!allIn && tile.scale > level && tile.scale < deep.baseScale && inView(tile)));
    tile.mesh.visible = shown;
    if (shown) tile.used = deep.frame;
  });
  // Kept: the tiles used last, up to MAX_TILES_KEPT.
  if (deep.tiles.size > MAX_TILES_KEPT) {
    const old = [...deep.tiles.values()].filter((tile) => !tile.loading && tile.used < deep.frame)
      .sort((a, b) => a.used - b.used)
      .slice(0, deep.tiles.size - MAX_TILES_KEPT);
    old.forEach((tile) => {
      disposeTile(tile);
      deep.tiles.delete(tile.key);
    });
  }
  deep.publish();
}

async function loadTile(state, deep, tile) {
  tile.loading = true;
  tile.abort = new AbortController();
  deep.active += 1;
  try {
    let bitmap;
    if (deep.info.readTile) {
      bitmap = await deep.info.readTile(tile, tile.abort.signal);
    } else {
      const response = await fetch(tile.url, { signal: tile.abort.signal });
      if (!response.ok) throw new Error(`${response.status}`);
      bitmap = await createImageBitmap(await response.blob(), {
        imageOrientation: "none", premultiplyAlpha: "none", colorSpaceConversion: "none",
      });
    }
    if (deep.closed || !deep.tiles.has(tile.key)) {
      bitmap.close();
      return;
    }
    const texture = new Texture(bitmap);
    texture.flipY = false;
    texture.colorSpace = NoColorSpace;
    texture.generateMipmaps = false;
    texture.minFilter = LinearFilter;
    texture.magFilter = tile.scale > 1 ? LinearFilter : NearestFilter;
    texture.needsUpdate = true;
    tile.texture = texture;
    const { info } = deep;
    const mesh = new Mesh(tileGeometry, createTileMaterial(state.material, texture, tile, info));
    mesh.name = `Image tile ${tile.key}`;
    mesh.userData.isImageTile = true;
    // Measured and picked on the image plane under it.
    mesh.raycast = () => {};
    // Finer levels in front of coarser ones, all just in front of the image.
    const rank = deep.levels.length - deep.levels.indexOf(tile.scale);
    const lift = Math.max(state.plane.scale.x, state.plane.scale.y) * 1e-5 * rank;
    mesh.position.set((tile.x + tile.w / 2) / info.width - 0.5, 0.5 - (tile.y + tile.h / 2) / info.height, lift);
    mesh.scale.set(tile.w / info.width, tile.h / info.height, 1);
    mesh.renderOrder = rank;
    mesh.visible = false;
    mesh.frustumCulled = false;
    tile.mesh = mesh;
    deep.group.add(mesh);
  } catch (error) {
    if (error?.name !== "AbortError") {
      tile.failed = true;
      deep.failed += 1;
      if (deep.failed <= 3) console.warn("Could not load an image tile", tile.url, error);
    }
  } finally {
    tile.loading = false;
    tile.abort = null;
    deep.active -= 1;
  }
}

// The settings (root.userData.image) into the shader.
function applyImageSettings(root) {
  const state = states.get(root);
  if (!state) return;
  const s = root.userData.image;
  const u = state.material.uniforms;
  u.brightness.value = s.brightness;
  u.contrast.value = s.contrast;
  u.gamma.value = s.gamma;
  u.saturation.value = s.saturation;
  u.invert.value = Boolean(s.invert);
  u.channel.value = Math.max(0, IMAGE_CHANNELS.indexOf(s.channel));
  u.levels.value = Boolean(s.autoLevels);
  u.equalize.value = Boolean(s.equalize);
  u.sharpen.value = s.sharpen;
  u.relief.value = s.relief;
  u.reliefAngle.value = MathUtils.degToRad(s.reliefAngle);
  u.edges.value = s.edges;
  u.dstretch.value = Boolean(s.dstretch);
  u.falseColor.value = Math.max(0, FALSE_COLOR_MAPS.indexOf(s.falseColor));
  u.black.value = MathUtils.clamp(Number(s.black) || 0, 0, 0.99);
  u.white.value = MathUtils.clamp(Number.isFinite(s.white) ? s.white : 1, u.black.value + 0.01, 1);
  if (state.relighter) relight(state, s);
  const line = s.compare && s.compareMode === "line";
  u.split.value = line ? s.split : -1;
  state.loupeOn = Boolean(s.compare && !line);
  showLoupe(state);
}

// A relit image under the settings' light; its statistics (the histogram,
// auto levels) follow once the light rests.
function relight(state, settings) {
  const direction = relightDirection(settings);
  const last = state.relighter.light;
  if (last && direction.every((value, i) => Math.abs(value - last[i]) < 1e-6)) return;
  state.relighter.render(direction);
  clearTimeout(state.relitStats);
  state.relitStats = setTimeout(() => {
    if (!state.relighter || !states.has(state.root)) return;
    const stats = relitStatistics(state.relighter);
    state.stats = stats;
    const u = state.material.uniforms;
    u.levelLow.value.fromArray(stats.low);
    u.levelHigh.value.fromArray(stats.high);
    u.lut.value.image.data.set(stats.lut);
    u.lut.value.needsUpdate = true;
    u.dMean.value.fromArray(stats.dstretch.mean);
    const m = stats.dstretch.matrix;
    u.dMatrix.value.set(m[0][0], m[0][1], m[0][2], m[1][0], m[1][1], m[1][2], m[2][0], m[2][1], m[2][2]);
    state.listeners.forEach((listener) => listener("statistics"));
  }, 250);
}

// Where the loupe is (image2d's settings say whether there is one): `x`,
// `y` and `radius` in the drawing buffer's pixels (y up), `at` the image's
// point under it (0..1, y up); null: the pointer is not over the image.
function setImageLoupe(root, place) {
  const state = states.get(root);
  if (!state) return;
  state.loupePlace = place || null;
  showLoupe(state);
}

function showLoupe(state) {
  const u = state.material.uniforms;
  const place = state.loupePlace;
  const zoom = Number(state.root?.userData.image?.loupeZoom) || 1;
  if (!state.loupeOn || !place) {
    u.loupe.value.set(0, 0, 0, 0);
    return;
  }
  u.loupe.value.set(place.x, place.y, place.radius, MathUtils.clamp(zoom, 1, 8));
  u.loupeAt.value.set(place.at[0], place.at[1]);
}

// The image as enhanced, at the resolution it is shown in, as a PNG Blob
// (no comparison line, no checkerboard behind opaque pixels).
async function renderEnhancedImage(root) {
  const state = states.get(root);
  const renderer = core.renderer;
  if (!state?.texture || !renderer?.isWebGLRenderer) return null;
  const { width, height } = state.texture.image;
  const target = new WebGLRenderTarget(width, height);
  const camera = new OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0, 2);
  camera.position.z = 1;
  const scene = new Scene();
  const quad = new Mesh(new PlaneGeometry(1, 1), state.material);
  scene.add(quad);
  const u = state.material.uniforms;
  const split = u.split.value;
  const loupe = u.loupe.value.w;
  u.split.value = -1;
  u.loupe.value.w = 0;
  u.encodeLinear.value = false;
  const previous = renderer.getRenderTarget();
  const pixels = new Uint8Array(width * height * 4);
  try {
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.readRenderTargetPixels(target, 0, 0, width, height, pixels);
  } finally {
    renderer.setRenderTarget(previous);
    u.split.value = split;
    u.loupe.value.w = loupe;
    u.encodeLinear.value = true;
    target.dispose();
    quad.geometry.dispose();
  }
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const image = new ImageData(width, height);
  const row = width * 4;
  // WebGL rows run bottom-up.
  for (let y = 0; y < height; y++) image.data.set(pixels.subarray((height - 1 - y) * row, (height - y) * row), y * row);
  canvas.getContext("2d").putImageData(image, 0, 0);
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}

function disposeImage(root) {
  const state = states.get(root);
  if (!state) return;
  disposeDeepZoom(state);
  states.delete(root);
  state.loading = null;
  state.listeners.clear();
  clearTimeout(state.relitStats);
  if (state.relighter) state.relighter.dispose();
  else {
    state.texture?.image?.close?.();
    state.texture?.dispose();
  }
  state.relighter = null;
  state.material.uniforms.lut.value.dispose();
  state.material.dispose();
  state.plane.geometry.dispose();
}

export { COMPARE_MODES, FALSE_COLOR_MAPS, IMAGE_CHANNELS, IMAGE_FILTER_DEFAULTS, applyImageSettings, buildImageModel, disposeImage, getImageState, imageStatistics, imageThumbnail, onImageChange, renderEnhancedImage, setImageLoupe, showImage };
//# sourceMappingURL=image2d-DcmMO7rF.js.map
