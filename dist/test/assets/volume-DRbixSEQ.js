import { i as isLightBackground, a as core } from './main-Fu0t-WeL.js';
import { a1 as Matrix4, ff as Ray, aq as Plane, V as Vector3, h as Mesh, B as BoxGeometry, aM as Group, dW as Data3DTexture, aw as RedFormat, aP as UnsignedByteType, j as LinearFilter, al as ClampToEdgeWrapping, bs as Quaternion, fj as ShaderMaterial, f as BackSide, ed as GLSL3, Y as Vector4, Q as Vector2, C as Color } from './three-DFOZOE3B.js';
import './feature-icons-CoGosgEy.js';
import './model-extension-CzToYsyW.js';
import './intro-scene-pjir86Ue.js';
import './room-acoustics-Bwk-VQOn.js';
import './_commonjsHelpers-1n8l_yFW.js';
import './slice-stack-HPsHxT3J.js';
import './image-slices-reader-DOIF19sD.js';
import './volume-voxels-CI6ldnye.js';

// A volume's point under a ray (Object3D.raycast for the box volume.js
// draws): the ray marched through the voxels the shader samples, as it
// samples them - the windows, the channels shown, the section planes, the
// full-resolution detail where there is one - so a pick lands on what is
// drawn:
//
//   iso  the isosurface's first crossing (refined between two steps)
//   mip  the brightest point along the ray
//   dvr  where the colour drawn is half opaque (or, a fainter ray, half its
//        opacity), its edges as opaque as the shader makes them
//
// The hit is a raycast's ({ distance, point, object }), so the ruler, the
// double-tap focus and annotations take it as on a mesh; with `volume`:
// { value (0-1, windowed), raw (0-1, the stored level), channel, voxel
// [i, j, k] of the stack shown, position [x, y, z] in the stack's unit
// from its corner }.

const toLocal$1 = new Matrix4();
const ray = new Ray();
const localPlane$1 = new Plane();

// Trilinear, as the GPU filters: p in 0-1 of the box, texel centres at
// (i + 0.5) / n, clamped to the edge.
function trilinear(image, p) {
  const { data, width: nx, height: ny, depth: nz } = image;
  const x = Math.min(Math.max(p.x * nx - 0.5, 0), nx - 1);
  const y = Math.min(Math.max(p.y * ny - 0.5, 0), ny - 1);
  const z = Math.min(Math.max(p.z * nz - 0.5, 0), nz - 1);
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const z0 = Math.floor(z);
  const x1 = Math.min(x0 + 1, nx - 1);
  const y1 = Math.min(y0 + 1, ny - 1);
  const z1 = Math.min(z0 + 1, nz - 1);
  const fx = x - x0;
  const fy = y - y0;
  const fz = z - z0;
  const at = (i, j, k) => data[(k * ny + j) * nx + i];
  const plane = (k) => (at(x0, y0, k) * (1 - fx) + at(x1, y0, k) * fx) * (1 - fy) + (at(x0, y1, k) * (1 - fx) + at(x1, y1, k) * fx) * fy;
  return (plane(z0) * (1 - fz) + plane(z1) * fz) / 255;
}

function raycastVolume(mesh, raycaster, intersects) {
  const uniforms = mesh.material?.uniforms;
  const state = mesh.userData.volume;
  if (!uniforms || !state?.channels?.length || !mesh.visible) return;
  const channels = uniforms.uChannelCount.value;
  const base = Array.from({ length: channels }, (_, c) => uniforms[`uVolume${c}`].value?.image);
  if (!base[0]?.data || base[0].width < 2) return;
  const detail = uniforms.uHasDetail.value === 1 ? Array.from({ length: channels }, (_, c) => uniforms[`uDetail${c}`].value?.image) : null;
  const detailMin = uniforms.uDetailMin.value;
  const detailMax = uniforms.uDetailMax.value;
  const inDetail = (p) => detail?.[0]?.data && p.x >= detailMin.x && p.y >= detailMin.y && p.z >= detailMin.z && p.x <= detailMax.x && p.y <= detailMax.y && p.z <= detailMax.z;
  const q = new Vector3();
  const raw = (c, p) => {
    if (inDetail(p)) {
      q.copy(p).sub(detailMin).divide(q.clone().copy(detailMax).sub(detailMin));
      return trilinear(detail[c], q);
    }
    return trilinear(base[c], p);
  };
  const windowed = (c, value) => {
    const w = uniforms.uWindow.value[c];
    return Math.min(Math.max((value - w.x) / Math.max(w.y - w.x, 1e-4), 0), 1) * uniforms.uOn.value[c];
  };

  // The ray in the box's own space (-0.5 to 0.5), its stretch inside the
  // box and kept by the section planes (as clipRay in the shader).
  mesh.updateMatrixWorld();
  toLocal$1.copy(mesh.matrixWorld).invert();
  ray.copy(raycaster.ray).applyMatrix4(toLocal$1);
  const origin = ray.origin;
  const direction = ray.direction;
  let near = -Infinity;
  let far = Infinity;
  for (const axis of ["x", "y", "z"]) {
    const d = direction[axis];
    const o = origin[axis];
    if (Math.abs(d) < 1e-12) {
      if (o < -0.5 || o > 0.5) return;
      continue;
    }
    const t0 = (-0.5 - o) / d;
    const t1 = (0.5 - o) / d;
    near = Math.max(near, Math.min(t0, t1));
    far = Math.min(far, Math.max(t0, t1));
  }
  near = Math.max(near, 0);
  for (const plane of mesh.material.clippingPlanes || []) {
    localPlane$1.copy(plane).applyMatrix4(toLocal$1);
    const start = localPlane$1.normal.dot(origin) + localPlane$1.constant;
    const rate = localPlane$1.normal.dot(direction);
    if (Math.abs(rate) < 1e-12) {
      if (start < 0) return;
    } else if (rate > 0) near = Math.max(near, -start / rate);
    else far = Math.min(far, -start / rate);
  }
  if (!(near < far)) return;

  // Half a voxel of the finest data along the ray.
  const dims = uniforms.uDims.value;
  const finest = detail ? Math.max(1, uniforms.uDetailDims.value.x / Math.max(detailMax.x - detailMin.x, 1e-6) / dims.x) : 1;
  const step = 0.5 / (Math.hypot(direction.x * dims.x, direction.y * dims.y, direction.z * dims.z) * finest);
  const at = (t) => new Vector3().copy(direction).multiplyScalar(t).add(origin).addScalar(0.5);
  const mode = state.mode;
  let found = null;

  if (mode === "iso") {
    const c = Math.min(uniforms.uIsoChannel.value, channels - 1);
    const iso = uniforms.uIso.value;
    let previous = near;
    for (let t = near; t <= far; t += step) {
      if (windowed(c, raw(c, at(t))) >= iso) {
        let [a, b] = [previous, t];
        for (let k = 0; k < 8 && t > near; k += 1) {
          const m = (a + b) / 2;
          if (windowed(c, raw(c, at(m))) >= iso) b = m; else a = m;
        }
        found = { t: b, channel: c };
        break;
      }
      previous = t;
    }
  } else {
    const strongest = (p) => {
      let best = 0;
      let channel = 0;
      for (let c = 0; c < channels; c += 1) {
        const value = windowed(c, raw(c, p));
        if (value > best) [best, channel] = [value, c];
      }
      return [best, channel];
    };
    if (mode === "mip") {
      let best = 0.05;
      for (let t = near; t <= far; t += step) {
        const [value, channel] = strongest(at(t));
        if (value > best) {
          best = value;
          found = { t, channel };
        }
      }
    } else {
      // Opacity as the shader adds it up, per voxel of the overview.
      const baseVoxel = 1 / Math.hypot(direction.x * dims.x, direction.y * dims.y, direction.z * dims.z);
      const density = uniforms.uDensity.value;
      let alpha = 0;
      const marks = [];
      const size = uniforms.uSize.value;
      const shade = uniforms.uShade.value === 1;
      for (let t = near; t <= far && alpha < 0.98; t += step) {
        const p = at(t);
        const [value, channel] = strongest(p);
        if (value <= 0) continue;
        let opacity = value * density;
        // More opaque where the density changes, as the shader draws it.
        if (shade) {
          const n = inDetail(p) ? uniforms.uDetailDims.value.clone().divide(detailMax.clone().sub(detailMin)) : dims;
          const g = ["x", "y", "z"].map((axis) => {
            const d = 1 / n[axis];
            const plus = p.clone();
            const minus = p.clone();
            plus[axis] += d;
            minus[axis] -= d;
            return ((strongest(plus)[0] - strongest(minus)[0]) / d) / size[axis];
          });
          const edge = 0.5 * Math.hypot(...g) * Math.hypot(size.x / dims.x, size.y / dims.y, size.z / dims.z) / Math.sqrt(3);
          if (edge > 0.01) opacity *= 1 + 12 * edge;
        }
        const a = 1 - (1 - Math.min(opacity, 0.999)) ** (step / baseVoxel);
        alpha += (1 - alpha) * a;
        marks.push({ t, channel, alpha });
      }
      if (alpha >= 0.02) found = marks.find((mark) => mark.alpha >= Math.min(0.5, alpha / 2));
    }
  }
  if (!found) return;

  const local = new Vector3().copy(direction).multiplyScalar(found.t).add(origin);
  const point = local.clone().applyMatrix4(mesh.matrixWorld);
  const distance = raycaster.ray.origin.distanceTo(point);
  if (distance < raycaster.near || distance > raycaster.far) return;
  const p = local.clone().addScalar(0.5);
  const series = state.manifest?.series?.[state.seriesIndex];
  const size = uniforms.uSize.value;
  const level = raw(found.channel, p);
  intersects.push({
    distance,
    point,
    object: mesh,
    face: null,
    volume: {
      channel: found.channel,
      raw: level,
      value: windowed(found.channel, level),
      voxel: [Math.floor(p.x * dims.x), Math.floor(p.y * dims.y), Math.floor(p.z * dims.z)].map((v, i) => Math.min(Math.max(v, 0), [dims.x, dims.y, dims.z][i] - 1)),
      position: [p.x * size.x, p.y * size.y, p.z * size.z],
      unit: series?.unit || "µm",
    },
  });
}

// Volumes: microscope image stacks (Leica .lif, converted by the worker -
// worker/lif.py) drawn by ray marching through 3D textures. Loaded
// dynamically by loaders.js, like splats.js, with the first volume.
//
// The worker writes a manifest (<name>.dfgvol, JSON) listing the stacks of
// the file, each with its 8-bit voxels in a gzip file next to it (channel by
// channel, x fastest), its voxel size in µm and its channels' colours and
// value ranges. One stack is shown at a time; loadVolumeSeries() switches.
// A .lif, TIFF stack, NRRD, NIfTI or MetaImage file opened without the
// worker (from the disk, or a URL) is read here in the browser -
// lif-reader.js, tiff-reader.js, raw-volume-reader.js - into the same
// manifest and voxels.
//
// The stack is a unit box under a group (afterLoad() resets the root's
// transform), scaled to its size in µm - the scene unit is a micrometre
// (detectFileUnit(), editor/model-units.js) - and turned so the image
// planes lie flat and the stack's Z points up. Its back faces are drawn, so
// the camera may also go inside; each pixel marches through the box from
// the camera, roughly a step per voxel (times the "sampling"), with a
// random start against banding:
//
//   mip  the maximum of each channel along the ray, channels added in their
//        colours - the usual first look at fluorescence;
//   dvr  emission and absorption: each voxel glows in its channels' colours
//        and hides what is behind it as much as it is bright (× density);
//   iso  the first point where a channel crosses the threshold, shaded by
//        the gradient of that channel as a surface lit from the camera.
//
// Each channel has its window: values below `low` are left out and those
// above `high` are full. The box is not picked (its faces are not the
// sample's surface) and casts no shadows. The section planes
// (editor/clipping.js) cut the rays, not the box: each active plane, taken
// into the box's own space before each frame (clipVolumeRays), shortens the
// stretch of the ray marched through - the inside shows at the cut.

const MAX_CHANNELS = 4;
// Bricks of a large volume's detail at once (volume-zarr.js).
const MAX_DETAIL_BRICKS = 3;
const VOLUME_MODES = ["mip", "dvr", "iso"];
const MAX_STEPS = 2048;
// One per world axis (editor/clipping.js).
const MAX_CLIP_PLANES = 3;
const DEFAULT_DENSITY = 0.01;

// Each instance's textures, by mesh (not in userData, which is serialised).
const textures = new WeakMap();
// A file opened directly (lif-reader.js, tiff-reader.js), by mesh: reads its
// stacks itself.
const directReaders = new WeakMap();
// The detail read from a stack's OME-Zarr pyramid (volume-zarr.js), by mesh.
const details = new WeakMap();

async function gunzip(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

const vertexShader = /* glsl */ `
  out vec3 vOrigin;
  out vec3 vDirection;

  void main() {
    mat4 toLocal = inverse(modelMatrix);
    if (projectionMatrix[3][3] == 1.0) {
      // Orthographic: parallel rays along the camera's view direction.
      vec3 forward = -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
      vec3 direction = normalize((toLocal * vec4(forward, 0.0)).xyz);
      vOrigin = position - direction * 4.0;
      vDirection = direction * 4.0;
    } else {
      vOrigin = (toLocal * vec4(cameraPosition, 1.0)).xyz;
      vDirection = position - vOrigin;
    }
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  precision highp float;
  precision highp sampler3D;

  uniform sampler3D uVolume0;
  uniform sampler3D uVolume1;
  uniform sampler3D uVolume2;
  uniform sampler3D uVolume3;
  // The detail of the part in view (volume-zarr.js): up to
  // ${MAX_DETAIL_BRICKS} bricks, finest first, each a texture of all channels
  // (r, g, b, a) over the box uDetailMin..uDetailMax (texture coordinates)
  // - near the point looked at finer, around it coarser. uHasDetail: how
  // many there are.
  uniform sampler3D uDetail0;
  uniform sampler3D uDetail1;
  uniform sampler3D uDetail2;
  uniform int uHasDetail;
  uniform vec3 uDetailMin[${MAX_DETAIL_BRICKS}];
  uniform vec3 uDetailMax[${MAX_DETAIL_BRICKS}];
  uniform vec3 uDetailDims[${MAX_DETAIL_BRICKS}];
  uniform int uChannelCount;
  uniform vec3 uColor[${MAX_CHANNELS}];
  uniform vec2 uWindow[${MAX_CHANNELS}];
  uniform float uOn[${MAX_CHANNELS}];
  uniform int uMode;
  uniform int uIsoChannel;
  uniform float uIso;
  uniform float uDensity;
  uniform float uBrightness;
  uniform float uSampling;
  uniform vec3 uDims;
  uniform vec3 uSize;
  uniform int uClipCount;
  uniform vec4 uClip[${MAX_CLIP_PLANES}];
  // The light, from above and left of the camera, in the stack's own
  // space at its true proportions (as the gradient over uSize).
  uniform vec3 uLight;
  uniform int uShade;

  in vec3 vOrigin;
  in vec3 vDirection;
  out vec4 outColor;

  vec2 hitBox(vec3 origin, vec3 direction) {
    vec3 reciprocal = 1.0 / direction;
    vec3 t0 = (vec3(-0.5) - origin) * reciprocal;
    vec3 t1 = (vec3(0.5) - origin) * reciprocal;
    vec3 near = min(t0, t1);
    vec3 far = max(t0, t1);
    return vec2(max(max(near.x, near.y), near.z), min(min(far.x, far.y), far.z));
  }

  // The stretch of the ray the section planes keep: those points p of the
  // box (its own space) with dot(normal, p) + constant >= 0, as three's
  // clipping keeps them.
  vec2 clipRay(vec3 origin, vec3 direction, vec2 bounds) {
    for (int i = 0; i < ${MAX_CLIP_PLANES}; i++) {
      if (i >= uClipCount) break;
      vec3 normal = uClip[i].xyz;
      float start = dot(normal, origin) + uClip[i].w;
      float rate = dot(normal, direction);
      if (abs(rate) < 1e-6) {
        if (start < 0.0) return vec2(1.0, 0.0);
      } else if (rate > 0.0) {
        bounds.x = max(bounds.x, -start / rate);
      } else {
        bounds.y = min(bounds.y, -start / rate);
      }
    }
    return bounds;
  }

  float windowed(float value, int channel) {
    vec2 w = uWindow[channel];
    return clamp((value - w.x) / max(w.y - w.x, 1e-4), 0.0, 1.0) * uOn[channel];
  }

  // The finest brick holding p, or -1 (unrolled: constant indices compile
  // faster, software WebGL above all).
  bool inBrick(vec3 p, vec3 lo, vec3 hi) {
    return all(greaterThanEqual(p, lo)) && all(lessThanEqual(p, hi));
  }
  int brickAt(vec3 p) {
    if (uHasDetail < 1) return -1;
    if (inBrick(p, uDetailMin[0], uDetailMax[0])) return 0;
    if (uHasDetail > 1 && inBrick(p, uDetailMin[1], uDetailMax[1])) return 1;
    if (uHasDetail > 2 && inBrick(p, uDetailMin[2], uDetailMax[2])) return 2;
    return -1;
  }

  vec4 detailAt(int b, vec3 p) {
    if (b == 0) return texture(uDetail0, (p - uDetailMin[0]) / (uDetailMax[0] - uDetailMin[0]));
    if (b == 1) return texture(uDetail1, (p - uDetailMin[1]) / (uDetailMax[1] - uDetailMin[1]));
    return texture(uDetail2, (p - uDetailMin[2]) / (uDetailMax[2] - uDetailMin[2]));
  }

  vec3 brickDims(int b) {
    if (b == 0) return uDetailDims[0] / max(uDetailMax[0] - uDetailMin[0], vec3(1e-6));
    if (b == 1) return uDetailDims[1] / max(uDetailMax[1] - uDetailMin[1], vec3(1e-6));
    return uDetailDims[2] / max(uDetailMax[2] - uDetailMin[2], vec3(1e-6));
  }

  float raw(int channel, vec3 p) {
    int b = brickAt(p);
    if (b >= 0) {
      vec4 v = detailAt(b, p);
      if (channel == 0) return v.r;
      if (channel == 1) return v.g;
      if (channel == 2) return v.b;
      return v.a;
    }
    if (channel == 0) return texture(uVolume0, p).r;
    if (channel == 1) return texture(uVolume1, p).r;
    if (channel == 2) return texture(uVolume2, p).r;
    return texture(uVolume3, p).r;
  }

  vec4 sampleAll(vec3 p) {
    vec4 v = vec4(0.0);
    int b = brickAt(p);
    if (b >= 0) {
      vec4 d = detailAt(b, p);
      v.x = windowed(d.r, 0);
      if (uChannelCount > 1) v.y = windowed(d.g, 1);
      if (uChannelCount > 2) v.z = windowed(d.b, 2);
      if (uChannelCount > 3) v.w = windowed(d.a, 3);
      return v;
    }
    v.x = windowed(texture(uVolume0, p).r, 0);
    if (uChannelCount > 1) v.y = windowed(texture(uVolume1, p).r, 1);
    if (uChannelCount > 2) v.z = windowed(texture(uVolume2, p).r, 2);
    if (uChannelCount > 3) v.w = windowed(texture(uVolume3, p).r, 3);
    return v;
  }

  // Voxels across the whole box at the resolution of point p.
  vec3 dimsAt(vec3 p) {
    int b = brickAt(p);
    return b >= 0 ? brickDims(b) : uDims;
  }

  // The step at p: a voxel of what is sampled there, times the sampling.
  float brickStep0;
  float brickStep1;
  float brickStep2;
  float stepAt(vec3 p, float baseStep) {
    int b = brickAt(p);
    if (b == 0) return brickStep0;
    if (b == 1) return brickStep1;
    if (b == 2) return brickStep2;
    return baseStep;
  }

  vec3 colorOf(vec4 v) {
    return uColor[0] * v.x + uColor[1] * v.y + uColor[2] * v.z + uColor[3] * v.w;
  }

  float isoValue(vec3 p) {
    return windowed(raw(uIsoChannel, p), uIsoChannel);
  }

  float strongestAt(vec3 p) {
    vec4 v = sampleAll(p);
    return max(max(v.x, v.y), max(v.z, v.w));
  }

  // Lit as a surface facing n (at the stack's proportions): a headlight
  // that never leaves a side black, the key light from above left, a
  // little shine.
  vec3 lit(vec3 color, vec3 n, vec3 view) {
    float facing = abs(dot(n, view));
    float key = abs(dot(n, uLight));
    vec3 h = normalize(uLight + view);
    return color * (0.22 + 0.38 * facing + 0.5 * key) + vec3(0.2) * pow(abs(dot(n, h)), 32.0);
  }

  void main() {
    vec3 direction = normalize(vDirection);
    vec2 bounds = hitBox(vOrigin, direction);
    if (bounds.x > bounds.y) discard;
    bounds.x = max(bounds.x, 0.0);
    bounds = clipRay(vOrigin, direction, bounds);
    if (bounds.x > bounds.y) discard;
    // A step per voxel of the base (times the sampling), finer inside the
    // detail; the opacity of a step is that of its length in base voxels.
    float baseStep = 1.0 / (length(direction * uDims) * uSampling);
    float baseVoxel = 1.0 / length(direction * uDims);
    brickStep0 = uHasDetail > 0 ? 1.0 / (length(direction * brickDims(0)) * uSampling) : baseStep;
    brickStep1 = uHasDetail > 1 ? 1.0 / (length(direction * brickDims(1)) * uSampling) : baseStep;
    brickStep2 = uHasDetail > 2 ? 1.0 / (length(direction * brickDims(2)) * uSampling) : baseStep;
    float jitter = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
    float t = bounds.x + baseStep * jitter;
    float stepSize = baseStep;

    if (uMode == 0) {
      vec4 peak = vec4(0.0);
      for (int i = 0; i < ${MAX_STEPS}; i++) {
        if (t > bounds.y) break;
        vec3 p = vOrigin + direction * t + 0.5;
        peak = max(peak, sampleAll(p));
        t += stepAt(p, baseStep);
      }
      vec3 color = colorOf(peak) * uBrightness;
      float alpha = clamp(max(max(color.r, color.g), color.b), 0.0, 1.0);
      if (alpha < 0.004) discard;
      outColor = vec4(min(color / alpha, vec3(1.0)), alpha);
      return;
    }

    if (uMode == 1) {
      vec4 sum = vec4(0.0);
      for (int i = 0; i < ${MAX_STEPS}; i++) {
        if (t > bounds.y || sum.a > 0.98) break;
        vec3 p = vOrigin + direction * t + 0.5;
        vec4 v = sampleAll(p);
        stepSize = stepAt(p, baseStep);
        float strongest = max(max(v.x, v.y), max(v.z, v.w));
        if (strongest > 0.0) {
          vec3 color = colorOf(v) / strongest * uBrightness;
          float opacity = strongest * uDensity;
          // Shaded where the density changes (a wall, an edge), and more
          // opaque there: flat fog says nothing of shape, and a thin wall
          // (a vessel's) gathers too little to show.
          if (uShade == 1) {
            vec3 d = 1.0 / dimsAt(p);
            vec3 gradient = vec3(
              strongestAt(p + vec3(d.x, 0.0, 0.0)) - strongestAt(p - vec3(d.x, 0.0, 0.0)),
              strongestAt(p + vec3(0.0, d.y, 0.0)) - strongestAt(p - vec3(0.0, d.y, 0.0)),
              strongestAt(p + vec3(0.0, 0.0, d.z)) - strongestAt(p - vec3(0.0, 0.0, d.z))
            ) / d;
            // The change across one voxel (0 to about 1).
            float edge = 0.5 * length(gradient / uSize) * length(uSize / uDims) / sqrt(3.0);
            if (edge > 0.01) {
              vec3 n = normalize(gradient / uSize);
              color = mix(color, lit(color, n, -normalize(direction * uSize)), clamp(edge * 6.0, 0.0, 1.0));
              opacity *= 1.0 + 12.0 * edge;
            }
          }
          // Opacity per base voxel, corrected for the step length.
          float alpha = 1.0 - pow(1.0 - clamp(opacity, 0.0, 0.999), stepSize / baseVoxel);
          sum.rgb += (1.0 - sum.a) * alpha * color;
          sum.a += (1.0 - sum.a) * alpha;
        }
        t += stepSize;
      }
      if (sum.a < 0.004) discard;
      outColor = vec4(min(sum.rgb / sum.a, vec3(1.0)), sum.a);
      return;
    }

    for (int i = 0; i < ${MAX_STEPS}; i++) {
      if (t > bounds.y) break;
      stepSize = stepAt(vOrigin + direction * t + 0.5, baseStep);
      float value = isoValue(vOrigin + direction * t + 0.5);
      if (value >= uIso && i > 0) {
        // The crossing, between the last step and this one.
        float a = t - stepSize;
        float b = t;
        for (int k = 0; k < 5; k++) {
          float m = 0.5 * (a + b);
          if (isoValue(vOrigin + direction * m + 0.5) >= uIso) b = m; else a = m;
        }
        vec3 p = vOrigin + direction * b + 0.5;
        vec3 d = 1.0 / dimsAt(p);
        vec3 gradient = vec3(
          isoValue(p + vec3(d.x, 0.0, 0.0)) - isoValue(p - vec3(d.x, 0.0, 0.0)),
          isoValue(p + vec3(0.0, d.y, 0.0)) - isoValue(p - vec3(0.0, d.y, 0.0)),
          isoValue(p + vec3(0.0, 0.0, d.z)) - isoValue(p - vec3(0.0, 0.0, d.z))
        );
        // In µm, where the box is not a cube: the gradient over the size.
        vec3 view = -normalize(direction * uSize);
        vec3 normal = length(gradient) > 0.0 ? normalize(gradient / uSize) : view;
        vec3 color = lit(uColor[uIsoChannel], normal, view);
        outColor = vec4(min(color * uBrightness, vec3(1.0)), 1.0);
        return;
      }
      t += stepSize;
    }
    discard;
  }
`;

function createMaterial() {
  const empty = volumeTexture(new Uint8Array(1), 1, 1, 1);
  return new ShaderMaterial({
    glslVersion: GLSL3,
    vertexShader,
    fragmentShader,
    side: BackSide,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uVolume0: { value: empty },
      uVolume1: { value: empty },
      uVolume2: { value: empty },
      uVolume3: { value: empty },
      uDetail0: { value: empty },
      uDetail1: { value: empty },
      uDetail2: { value: empty },
      uHasDetail: { value: 0 },
      uDetailMin: { value: Array.from({ length: MAX_DETAIL_BRICKS }, () => new Vector3()) },
      uDetailMax: { value: Array.from({ length: MAX_DETAIL_BRICKS }, () => new Vector3(1, 1, 1)) },
      uDetailDims: { value: Array.from({ length: MAX_DETAIL_BRICKS }, () => new Vector3(1, 1, 1)) },
      uChannelCount: { value: 1 },
      uColor: { value: Array.from({ length: MAX_CHANNELS }, () => new Color(0xffffff)) },
      uWindow: { value: Array.from({ length: MAX_CHANNELS }, () => new Vector2(0, 1)) },
      uOn: { value: new Array(MAX_CHANNELS).fill(0) },
      uMode: { value: 0 },
      uIsoChannel: { value: 0 },
      uIso: { value: 0.3 },
      uDensity: { value: DEFAULT_DENSITY },
      uBrightness: { value: 1 },
      uSampling: { value: 1 },
      uDims: { value: new Vector3(1, 1, 1) },
      uSize: { value: new Vector3(1, 1, 1) },
      uClipCount: { value: 0 },
      uClip: { value: Array.from({ length: MAX_CLIP_PLANES }, () => new Vector4()) },
      uLight: { value: new Vector3(0, 0, 1) },
      uShade: { value: 1 },
    },
  });
}

const toLocal = new Matrix4();
const localPlane = new Plane();

// Before each frame: the section planes the viewer gives the material
// (viewer-utils.js updateActiveClippingPlanes), in the box's own space.
function clipVolumeRays(mesh) {
  const uniforms = mesh.material.uniforms;
  const planes = mesh.material.clippingPlanes || [];
  toLocal.copy(mesh.matrixWorld).invert();
  let count = 0;
  for (const plane of planes) {
    if (count >= MAX_CLIP_PLANES) break;
    localPlane.copy(plane).applyMatrix4(toLocal);
    uniforms.uClip.value[count].set(localPlane.normal.x, localPlane.normal.y, localPlane.normal.z, localPlane.constant);
    count += 1;
  }
  uniforms.uClipCount.value = count;
}

// The key light for this camera: above and left of it, in the stack's own
// space at its proportions (the box's rotation undone, its scale kept out).
const LIGHT_FROM_CAMERA = new Vector3(-0.45, 0.6, 0.65).normalize();
const turn = new Matrix4();
const lightScale = new Vector3();
const lightPosition = new Vector3();
const lightRotation = new Quaternion();
function lightVolume(mesh, camera) {
  const light = mesh.material.uniforms.uLight.value;
  light.copy(LIGHT_FROM_CAMERA).transformDirection(camera.matrixWorld);
  mesh.matrixWorld.decompose(lightPosition, lightRotation, lightScale);
  turn.makeRotationFromQuaternion(lightRotation).invert();
  light.applyMatrix4(turn).normalize();
}

function volumeTexture(data, x, y, z) {
  const texture = new Data3DTexture(data, x, y, z);
  texture.format = RedFormat;
  texture.type = UnsignedByteType;
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.wrapS = texture.wrapT = texture.wrapR = ClampToEdgeWrapping;
  texture.unpackAlignment = 1;
  texture.needsUpdate = true;
  return texture;
}

// A channel left at the default white (a CT scan, image slices: files
// without colours of their own) disappears into a light background - the
// maximum intensity projection is white on light grey. Such a channel
// (`auto`) is drawn in CONTRAST_COLOR while the background is light, white
// while it is dark; a colour picked in the panel is used as it is.
const CONTRAST_COLOR = "#1f5fff";
const isWhite = (color) => /^#?(fff|ffffff)$/i.test(String(color || "").trim());

function shownChannelColor(channel) {
  if (!channel?.auto) return channel?.color || "#ffffff";
  return isLightBackground() ? CONTRAST_COLOR : "#ffffff";
}

// The background is checked this often while a volume is shown: it changes
// from settings, manifests and the GUI, through several paths (like the
// logo, ui/brand-logo.js).
const BACKGROUND_CHECK_MS = 1000;
const backgroundWatchers = new Map();

function watchBackground(root, mesh) {
  if (backgroundWatchers.has(mesh)) return;
  let light = isLightBackground();
  backgroundWatchers.set(mesh, setInterval(() => {
    updateBackdrop();
    const now = isLightBackground();
    if (now === light) return;
    light = now;
    if (!mesh.userData.volume?.channels.some((channel) => channel.auto)) return;
    applyVolumeSettings(root);
    // The panel's colour fields show the colour drawn.
    globalThis.window?.Viewer?.syncVolumePanel?.();
  }, BACKGROUND_CHECK_MS));
}

// The display settings of a stack's channels, from the manifest: transmitted
// light (a detector named "Trans ...") starts hidden, since it fills the
// whole box; the window starts at half the channel's threshold, above the
// background noise.
function channelSettings(series) {
  return series.channels.slice(0, MAX_CHANNELS).map((channel) => {
    const settings = {
      name: channel.name,
      on: !/^trans\b/i.test(channel.name),
      color: channel.color || "#ffffff",
      auto: !channel.color || isWhite(channel.color),
      low: Math.min(0.5, (Number(channel.threshold) || 0) * 0.5),
      high: 1,
      window: "",
    };
    // A DICOM file's own window (centre / width, in its unit) when it has one.
    const window = channel.windows?.[0];
    const [from, to] = channel.range || [];
    if (window && to > from) {
      const fraction = (value) => Math.min(1, Math.max(0, (value - from) / (to - from)));
      settings.low = fraction(window.center - window.width / 2);
      settings.high = Math.max(fraction(window.center + window.width / 2), settings.low + 0.004);
      settings.window = "file-0";
    }
    return settings;
  });
}

function getVolumeMesh(root) {
  let mesh = null;
  root?.traverse?.((child) => {
    if (!mesh && child.userData?.isVolume && child.isMesh) mesh = child;
  });
  return mesh;
}

// Pushes mesh.userData.volume (the settings the panel changes) into the shader.
function applyVolumeSettings(root) {
  const mesh = getVolumeMesh(root);
  const state = mesh?.userData.volume;
  if (!state) return;
  const uniforms = mesh.material.uniforms;
  uniforms.uMode.value = Math.max(0, VOLUME_MODES.indexOf(state.mode));
  state.channels.forEach((channel, i) => {
    uniforms.uColor.value[i].set(shownChannelColor(channel));
    uniforms.uWindow.value[i].set(channel.low, Math.max(channel.high, channel.low + 0.004));
    uniforms.uOn.value[i] = channel.on ? 1 : 0;
  });
  uniforms.uIsoChannel.value = Math.min(state.isoChannel, state.channels.length - 1);
  uniforms.uIso.value = state.iso;
  uniforms.uDensity.value = state.density;
  uniforms.uBrightness.value = state.brightness;
  uniforms.uSampling.value = state.sampling;
  uniforms.uShade.value = state.shade === false ? 0 : 1;
  backdrops.set(mesh, state.backdrop !== false);
  updateBackdrop();
}

// A volume is read best on dark (CT, microscopy are seen so): while one is
// shown with `backdrop` on, the canvas's default gradient (it is behind a
// scene without a background colour of its own) turns dark - a colour set
// in the settings or a manifest is drawn over it and stays. Channels left
// white (`auto`) follow, as on any dark background.
const backdrops = new Map();
const BACKDROP_CLASS = "viewer-volume-backdrop";
function updateBackdrop() {
  const canvas = core.mainCanvas || globalThis.document?.getElementById("MainCanvas");
  if (!canvas) return;
  // Only one in the scene and shown (a stack is set up before it is added).
  const shown = (mesh) => {
    let node = mesh;
    for (; node.parent; node = node.parent) if (node.visible === false) return false;
    return node === core.scene;
  };
  canvas.classList.toggle(BACKDROP_CLASS, isDefaultBackground(canvas) && [...backdrops].some(([mesh, on]) => on && shown(mesh)));
}

// The canvas's background is the viewer's default (viewer-settings.json
// viewer.background, or none): not one picked in the settings, by a
// manifest or a shared session, which are set on it the same way.
function isDefaultBackground(canvas) {
  const own = canvas.style.getPropertyValue("background");
  if (!own) return true;
  const probe = globalThis.document.createElement("div");
  probe.style.setProperty("background", core.CONFIG?.viewer?.background || "");
  return probe.style.getPropertyValue("background") === own;
}

// The voxels of a converted stack, next to its manifest.
async function fetchSeriesBytes(state, series, onProgress) {
  const response = await fetch(new URL(series.data, state.url).href);
  if (!response.ok) throw new Error(`Volume data ${series.data}: HTTP ${response.status}`);
  const total = Number(response.headers.get("Content-Length")) || 0;
  let bytes;
  if (onProgress && response.body && total) {
    const reader = response.body.getReader();
    const parts = [];
    let loaded = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(value);
      loaded += value.length;
      onProgress({ loaded, total });
    }
    bytes = new Uint8Array(loaded);
    let at = 0;
    parts.forEach((part) => {
      bytes.set(part, at);
      at += part.length;
    });
  } else {
    bytes = new Uint8Array(await response.arrayBuffer());
  }
  // A .gz is served as it is; behind a proxy that decodes it, it arrives unpacked.
  if (bytes[0] === 0x1f && bytes[1] === 0x8b) bytes = await gunzip(bytes);
  return bytes;
}

// Shows stack `index` of the manifest: reads its voxels and replaces the
// textures, size and channel settings.
async function loadVolumeSeries(root, index, { onProgress } = {}) {
  const mesh = getVolumeMesh(root);
  const state = mesh?.userData.volume;
  const series = state?.manifest.series[index];
  if (!series) throw new Error(`No image stack ${index} in the volume`);
  const direct = directReaders.get(mesh);
  const bytes = direct ? await direct.loadSeries(index, { onProgress }) : await fetchSeriesBytes(state, series, onProgress);
  const [nx, ny, nz] = series.dims;
  const voxels = nx * ny * nz;
  if (bytes.length < voxels * series.channels.length) {
    throw new Error(`Volume data of ${series.name} is shorter than ${nx}×${ny}×${nz}×${series.channels.length}`);
  }

  const uniforms = mesh.material.uniforms;
  (textures.get(mesh) || []).forEach((texture) => texture.dispose());
  const created = series.channels.slice(0, MAX_CHANNELS).map((_channel, c) => (
    volumeTexture(bytes.subarray(c * voxels, (c + 1) * voxels), nx, ny, nz)
  ));
  textures.set(mesh, created);
  created.forEach((texture, c) => {
    uniforms[`uVolume${c}`].value = texture;
  });
  uniforms.uChannelCount.value = created.length;
  uniforms.uDims.value.set(nx, ny, nz);
  const [vx, vy, vz] = series.voxelSize;
  uniforms.uSize.value.set(nx * vx, ny * vy, nz * vz);
  mesh.scale.copy(uniforms.uSize.value);
  orientVolume(mesh, series.orientation);
  mesh.updateMatrixWorld(true);

  state.seriesIndex = index;
  state.channels = channelSettings(series);
  state.isoChannel = Math.max(0, state.channels.findIndex((channel) => channel.on));
  // A quarter of the way from the channel's Otsu threshold to full: Otsu
  // alone splits off the background and leaves its noise on the surface.
  const otsu = Number(series.channels[state.isoChannel]?.threshold) || 0.2;
  state.iso = Math.min(0.9, otsu + (1 - otsu) * 0.25);
  // "µm", or "px" when the file does not say (editor/model-units.js).
  root.userData.volumeSeries = { name: series.name, dims: series.dims, voxelSize: series.voxelSize, unit: series.unit || "µm" };
  state.frame = direct?.frame || 0;
  if (direct?.frames > 1) root.userData.volumeSeries.frame = state.frame;
  applyVolumeSettings(root);
  watchBackground(root, mesh);
  await attachDetail(root, mesh, series, direct);
  return series;
}

// The time points of the stack shown, when its reader reads others than
// the first (an OME-Zarr's t axis): { frame, frames }, else null.
function volumeFrames(root) {
  const mesh = getVolumeMesh(root);
  const direct = mesh && directReaders.get(mesh);
  if (!(direct?.frames > 1)) return null;
  return { frame: mesh.userData.volume.frame || 0, frames: direct.frames };
}

// Shows time point `frame` of the stack shown: its voxels in place of the
// last one's, the settings kept (one scale for the whole series); the
// detail in view read again for it.
async function loadVolumeFrame(root, frame, { onProgress } = {}) {
  const mesh = getVolumeMesh(root);
  const state = mesh?.userData.volume;
  const direct = mesh && directReaders.get(mesh);
  if (!direct || !(direct.frames > 1)) throw new Error("The volume has one time point");
  const at = Math.max(0, Math.min(direct.frames - 1, Math.round(Number(frame) || 0)));
  const series = state.manifest.series[state.seriesIndex];
  const bytes = await direct.loadSeries(state.seriesIndex, { onProgress, frame: at });
  const [nx, ny, nz] = series.dims;
  const voxels = nx * ny * nz;
  (textures.get(mesh) || []).forEach((texture, c) => {
    texture.image.data = bytes.subarray(c * voxels, (c + 1) * voxels);
    texture.needsUpdate = true;
  });
  state.frame = at;
  if (root.userData.volumeSeries) root.userData.volumeSeries.frame = at;
  details.get(mesh)?.setFrame(at);
  return at;
}

// A stack with a full-resolution pyramid (the worker's OME-Zarr, or an
// OME-Zarr opened by its address): its detail follows the view. Published
// as root.userData.volumeDetail { levels, level, region, dims, voxelSize,
// chunks, loading, failed, updates }.
async function attachDetail(root, mesh, series, direct) {
  details.get(mesh)?.dispose();
  details.delete(mesh);
  const uniforms = mesh.material.uniforms;
  uniforms.uHasDetail.value = 0;
  delete root.userData.volumeDetail;
  const multiscale = series.multiscale;
  if (!multiscale) return;
  const { OmeZarrSource, VolumeDetail } = await import('./volume-zarr-ClscwIl9.js');
  let source = multiscale.source;
  try {
    if (!source) source = await OmeZarrSource.open(new URL(multiscale.path, mesh.userData.volume.url).href);
  } catch (error) {
    // The overview is shown all the same.
    console.warn("Volume detail: the OME-Zarr pyramid could not be read", error);
    root.userData.volumeDetail = { levels: 0, failed: error.message || String(error) };
    return;
  }
  const [nx, ny, nz] = series.dims;
  const [vx, vy, vz] = series.voxelSize;
  const detail = new VolumeDetail(mesh, source, {
    extent: [nx * vx, ny * vy, nz * vz],
    baseVoxel: series.voxelSize,
    channels: Math.min(series.channels.length, MAX_CHANNELS),
    mappers: direct?.mappers || [],
    bricks: MAX_DETAIL_BRICKS,
    frame: direct?.frame || 0,
    isMainCamera: (camera) => camera === core.camera || Boolean(camera?.isArrayCamera),
    focus: () => core.controls?.target || null,
    onChange: () => globalThis.window?.Viewer?.syncVolumePanel?.(),
  });
  details.set(mesh, detail);
  // The detail's own state, changed in place: the loader may copy the
  // root's userData onto the object it shows.
  root.userData.volumeDetail = detail.state;
}

// Image planes flat, the stack's Z up.
const FLAT = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2);

// An oblique stack (the series' orientation, volume-orientation.js: a
// rotation in the stack's own axes) turned as it lies; else axis-aligned.
function orientVolume(mesh, orientation) {
  mesh.quaternion.copy(FLAT);
  if (!Array.isArray(orientation) || orientation.length !== 9) return;
  const m = orientation.map(Number);
  const rotation = new Matrix4().set(m[0], m[1], m[2], 0, m[3], m[4], m[5], 0, m[6], m[7], m[8], 0, 0, 0, 0, 1);
  mesh.quaternion.multiply(new Quaternion().setFromRotationMatrix(rotation));
}

function createVolumeRoot(manifest, url, name) {
  const mesh = new Mesh(new BoxGeometry(1, 1, 1), createMaterial());
  mesh.name = "Volume";
  mesh.quaternion.copy(FLAT);
  mesh.raycast = (raycaster, intersects) => raycastVolume(mesh, raycaster, intersects);
  mesh.onBeforeRender = (renderer, _scene, camera) => {
    clipVolumeRays(mesh);
    lightVolume(mesh, camera);
    details.get(mesh)?.onRender(camera, renderer);
  };
  mesh.userData.isVolume = true;
  mesh.userData.volume = {
    url,
    manifest,
    seriesIndex: 0,
    mode: "mip",
    channels: [],
    isoChannel: 0,
    iso: 0.3,
    density: DEFAULT_DENSITY,
    brightness: 1,
    sampling: 1,
    shade: true,
    backdrop: true,
  };
  const root = new Group();
  root.name = name;
  root.userData.isVolume = true;
  root.add(mesh);
  return root;
}

// The volume of the manifest at url (absolute), with its first stack loaded.
async function buildVolumeModel(url, { name = "Volume", onProgress } = {}) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Volume manifest: HTTP ${response.status}`);
  const manifest = await response.json();
  if (manifest?.format !== "dfg-volume" || !manifest.series?.length) {
    throw new Error("Not a volume manifest, or no image stack in it");
  }
  const root = createVolumeRoot(manifest, url, name);
  await loadVolumeSeries(root, 0, { onProgress });
  return root;
}

// Readers of the formats opened without the worker, by model extension.
const DIRECT_READERS = {
  lif: async (source, fileName) => (await import('./lif-reader-rdBUzYOe.js')).openLif(source, fileName),
  tiff: async (source, fileName, siblings) => (await import('./tiff-reader-nzMQTGY5.js').then(function (n) { return n.t; })).openTiff(source, fileName, siblings),
  raw: async (source, fileName, siblings) => (await import('./raw-volume-reader-DdkkhuIW.js')).openRawVolume(source, fileName, siblings),
  dicom: async (source, fileName, siblings) => (await import('./dicom-reader-wWNzun0o.js')).openDicom(source, fileName, siblings),
  slices: async (source, fileName, siblings) => (await import('./image-slices-reader-DOIF19sD.js')).openImageSlices(source, fileName, siblings),
  // By its address only: a folder of files.
  zarr: async (source, fileName) => {
    if (!source.url) throw new Error("An OME-Zarr is opened by its address (…/name.ome.zarr), not as a file");
    // viewer.volume.baseMaxAxis: the largest level drawn whole (512).
    const baseMaxAxis = Number(core.CONFIG?.viewer?.volume?.baseMaxAxis);
    return (await import('./volume-zarr-ClscwIl9.js')).openOmeZarr(source.url, fileName, { baseMaxAxis });
  },
};
const DIRECT_FORMATS = {
  lif: "lif", tif: "tiff", tiff: "tiff", nrrd: "raw", nhdr: "raw", nii: "raw", hdr: "raw", mha: "raw", mhd: "raw", mrc: "raw", rec: "raw", ccp4: "raw", vgi: "raw", xtekct: "raw", lsm: "tiff", dcm: "dicom", dicom: "dicom",
  png: "slices", jpg: "slices", jpeg: "slices", bmp: "slices",
  zarr: "zarr", zattrs: "zarr",
};
const DIRECT_VOLUME_EXTENSIONS = Object.keys(DIRECT_FORMATS);

// An image stack read in the browser from a File ({ file }) or a URL
// ({ url }), with its first stack loaded; siblings: the other files of the
// archive it came from (TIFF or image slices, a header's data file).
async function buildDirectVolumeModel(extension, source, { name = "Volume", fileName = "image", siblings = null, onProgress } = {}) {
  const reader = await DIRECT_READERS[DIRECT_FORMATS[extension]](source, fileName, siblings);
  const root = createVolumeRoot(reader.manifest, null, name);
  directReaders.set(getVolumeMesh(root), reader);
  await loadVolumeSeries(root, 0, { onProgress });
  return root;
}

function disposeVolume(mesh) {
  clearInterval(backgroundWatchers.get(mesh));
  backgroundWatchers.delete(mesh);
  backdrops.delete(mesh);
  updateBackdrop();
  details.get(mesh)?.dispose();
  details.delete(mesh);
  (textures.get(mesh) || []).forEach((texture) => texture.dispose());
  textures.delete(mesh);
  directReaders.delete(mesh);
  Object.values(mesh.material?.uniforms || {}).forEach(({ value }) => {
    if (value?.isTexture) value.dispose();
  });
}

export { BACKDROP_CLASS, CONTRAST_COLOR, DIRECT_VOLUME_EXTENSIONS, MAX_CHANNELS, VOLUME_MODES, applyVolumeSettings, buildDirectVolumeModel, buildVolumeModel, disposeVolume, getVolumeMesh, loadVolumeFrame, loadVolumeSeries, shownChannelColor, volumeFrames };
//# sourceMappingURL=volume-CCO_EC9Y.js.map
