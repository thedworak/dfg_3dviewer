import THREE from "./init.js";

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

const toLocal = new THREE.Matrix4();
const ray = new THREE.Ray();
const localPlane = new THREE.Plane();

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

export function raycastVolume(mesh, raycaster, intersects) {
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
  const q = new THREE.Vector3();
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
  toLocal.copy(mesh.matrixWorld).invert();
  ray.copy(raycaster.ray).applyMatrix4(toLocal);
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
    localPlane.copy(plane).applyMatrix4(toLocal);
    const start = localPlane.normal.dot(origin) + localPlane.constant;
    const rate = localPlane.normal.dot(direction);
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
  const at = (t) => new THREE.Vector3().copy(direction).multiplyScalar(t).add(origin).addScalar(0.5);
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

  const local = new THREE.Vector3().copy(direction).multiplyScalar(found.t).add(origin);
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
