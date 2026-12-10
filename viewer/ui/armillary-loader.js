// The figure in the middle of the viewer while a model loads: an
// armillary sphere drawn on a 2D canvas (no three.js, so it shows before the
// renderer has anything to draw). Its rings, axis and stand come in with the
// download progress, around a small rhombicuboctahedron (Leonardo's drawing
// for Pacioli's De divina proportione) that turns inside. When the model is
// in, the turning slows to a stop, the polyhedron takes the accent colour and
// the figure fades out.
//
// Colours: --viewer-loader-figure while loading (default: the brand's
// secondary colour), --viewer-loader-figure-done at the end (default: the
// loader accent); both follow "branding.colors" (docs/branding.md).
// prefers-reduced-motion: no turning, the figure only fills in and fades.
//
// Two styles: "mesh" (surface models) builds the faces of the figure;
// "points" (point clouds, Gaussian splats) draws it as a cloud of points
// that fly in from around it and settle on the rings, denser as the
// download goes on. "voxels" (volumes: CT, microscopy) draws it as voxels
// built up in layers from the stand upwards, like a stack of slices, the
// newest layer lit. "audio" (sound files) draws it as lines with a ring of
// spectrum bars on the equator, playing and lighting up around it with the
// progress, after the spectrogram the sound is shown as. "image" (2D
// images) draws the mesh figure whole and coarsely pixelated, sharper level
// after level with the progress, as a progressive JPEG or an image pyramid
// comes in.
//
// Used by the model loading card (loading-status.js): start(style),
// setProgress(), complete({ failed }), cancel().

const SHOW_DELAY_MS = 250; // a model from the cache: no figure flashing by
const END_MS = 1700;
const SIZE_PX = 168;
const POINT_FLIGHT_MS = 650;
const OUTER_POINTS = 1500;
const CENTER_POINTS = 320;
const VOXEL_GRID = 30;
const VOXEL_HALF = 1.25; // the grid spans -1.25..1.25 on each axis
const SPECTRUM_BARS = 64;
const EQUATOR_PART = 3;
// "image": the pixel size (CSS pixels) from the start to the end.
const PIXEL_LEVELS = [24, 16, 10, 6, 4, 2, 1];

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => {
  const length = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / length, a[1] / length, a[2] / length];
};
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const easeOut = (x) => 1 - Math.pow(1 - clamp01(x), 3);
const smooth = (x) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};
const rotateY = (p, a) => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];
};
const rotateX = (p, a) => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c];
};

// A tube along f(u), u in 0..1, as triangles; `part` orders the build.
function tube(f, segments, sides, radius, part, radiusB = radius) {
  const rings = [];
  const reference = [0.31, 0.87, 0.38];
  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const p = f(u);
    const tangent = unit(sub(f(Math.min(1, u + 1e-3)), f(Math.max(0, u - 1e-3))));
    const normal = unit(cross(tangent, reference));
    const binormal = cross(tangent, normal);
    const ring = [];
    for (let j = 0; j < sides; j++) {
      const v = (j / sides) * Math.PI * 2;
      ring.push(add(p, add(mul(normal, Math.cos(v) * radius), mul(binormal, Math.sin(v) * radiusB))));
    }
    rings.push(ring);
  }
  const triangles = [];
  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < sides; j++) {
      const a = rings[i][j];
      const b = rings[i + 1][j];
      const c = rings[i + 1][(j + 1) % sides];
      const d = rings[i][(j + 1) % sides];
      triangles.push({ points: [a, b, c], part, order: i / segments }, { points: [a, c, d], part, order: i / segments });
    }
  }
  return triangles;
}

// A circle of `radius` around `axis` through the middle, u in 0..1.
function circle(radius, axis) {
  const k = unit(axis);
  const a = unit(cross(k, Math.abs(k[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
  const b = cross(k, a);
  return (u) => {
    const v = u * Math.PI * 2;
    return add(mul(a, Math.cos(v) * radius), mul(b, Math.sin(v) * radius));
  };
}

// The sphere's lines: five rings (horizon, meridian, equator, ecliptic,
// colure), the tilted axis; parts 1-6 in the order they are built.
const AXIS = [Math.sin(0.41), Math.cos(0.41), 0];
const FIGURE_LINES = [
  { part: 1, ring: true, at: circle(0.92, [0, 1, 0]) },
  { part: 2, ring: true, at: circle(0.92, [1, 0, 0]) },
  { part: 3, ring: true, at: circle(0.84, [0, 0, 1]) },
  { part: 4, ring: true, at: circle(0.8, cross(AXIS, [0, 0, 1])) },
  { part: 5, ring: true, at: circle(0.86, unit([0, Math.cos(0.41), -Math.sin(0.41)])) },
  { part: 6, ring: false, at: (u) => mul(AXIS, (u * 2 - 1) * 1.08) },
];

// Rhombicuboctahedron with open faces: each face is a frame around a hole
// half its size, as in Leonardo's "vacuum" drawings.
function leonardoPolyhedron(scale) {
  const q = 1 + Math.SQRT2;
  const vertices = [];
  for (const base of [[1, 1, q], [1, q, 1], [q, 1, 1]]) {
    for (let m = 0; m < 8; m++) vertices.push(base.map((x, i) => x * ((m >> i) & 1 ? -1 : 1)));
  }
  const normals = [];
  for (let a = 0; a < 3; a++) {
    for (const s of [1, -1]) {
      const v = [0, 0, 0];
      v[a] = s;
      normals.push(v);
    }
  }
  for (let a = 0; a < 3; a++) {
    for (let b = a + 1; b < 3; b++) {
      for (const s of [1, -1]) {
        for (const t of [1, -1]) {
          const v = [0, 0, 0];
          v[a] = s;
          v[b] = t;
          normals.push(v);
        }
      }
    }
  }
  for (let m = 0; m < 8; m++) normals.push([m & 1 ? -1 : 1, m & 2 ? -1 : 1, m & 4 ? -1 : 1]);

  const triangles = [];
  normals.forEach((n0, faceIndex) => {
    const n = unit(n0);
    const top = Math.max(...vertices.map((v) => dot(v, n)));
    const face = vertices.filter((v) => dot(v, n) > top - 1e-6);
    const center = mul(face.reduce(add, [0, 0, 0]), 1 / face.length);
    const u = unit(sub(face[0], center));
    const w = cross(n, u);
    const angle = (p) => Math.atan2(dot(sub(p, center), w), dot(sub(p, center), u));
    face.sort((a, b) => angle(a) - angle(b));
    const inner = face.map((p) => add(center, mul(sub(p, center), 0.5)));
    for (let i = 0; i < face.length; i++) {
      const j = (i + 1) % face.length;
      const order = faceIndex / normals.length;
      triangles.push(
        { points: [face[i], face[j], inner[j]].map((p) => mul(p, scale)), part: 0, order, center: true },
        { points: [face[i], inner[j], inner[i]].map((p) => mul(p, scale)), part: 0, order, center: true },
      );
    }
  });
  return triangles;
}

function buildFigure() {
  const triangles = [
    ...leonardoPolyhedron(0.12),
    ...FIGURE_LINES.flatMap((line) =>
      line.ring ? tube(line.at, 48, 4, 0.035, line.part, 0.06) : tube(line.at, 2, 6, 0.025, line.part),
    ),
    ...tube((u) => [0, -1.18 + u * 0.12, 0], 1, 12, 0.34, 7),
  ];
  triangles.sort((a, b) => a.part * 10 + a.order - (b.part * 10 + b.order));
  // The polyhedron in the first 12 % of the progress, the rest after it.
  const outer = triangles.filter((t) => !t.center);
  outer.forEach((t, i) => (t.at = 0.06 + (0.94 * i) / outer.length));
  triangles.filter((t) => t.center).forEach((t) => (t.at = t.order * 0.12));
  return triangles;
}

let figureTriangles = null;
let figurePoints = null;
let figureVoxels = null;
let polyhedronEdges = null;

// The rhombicuboctahedron's 48 edges, for the line figure.
function buildPolyhedronEdges(scale) {
  const q = 1 + Math.SQRT2;
  const vertices = [];
  for (const base of [[1, 1, q], [1, q, 1], [q, 1, 1]]) {
    for (let m = 0; m < 8; m++) vertices.push(base.map((x, i) => x * ((m >> i) & 1 ? -1 : 1) * scale));
  }
  const edges = [];
  for (let i = 0; i < vertices.length; i++) {
    for (let j = i + 1; j < vertices.length; j++) {
      if (Math.abs(Math.hypot(...sub(vertices[i], vertices[j])) - 2 * scale) < 1e-6) edges.push([vertices[i], vertices[j]]);
    }
  }
  return edges;
}

// The "voxels" figure: the lines of the rings and the axis put into a 30³
// grid (one voxel thick), the stand as a disc, and a small solid
// polyhedron of voxels in the middle (the open one would be too fine for
// the grid).
function buildVoxelFigure() {
  const cell = (2 * VOXEL_HALF) / VOXEL_GRID;
  const cells = new Map();
  const put = (p) => {
    const index = p.map((x) => Math.max(0, Math.min(VOXEL_GRID - 1, Math.floor((x + VOXEL_HALF) / cell))));
    const key = index.join(",");
    if (!cells.has(key)) cells.set(key, index.map((i) => -VOXEL_HALF + (i + 0.5) * cell));
  };
  for (const line of FIGURE_LINES) {
    for (let i = 0; i <= 600; i++) put(line.at(i / 600));
  }
  // The stand as a solid disc.
  for (let x = -0.34; x <= 0.34; x += cell / 2) {
    for (let z = -0.34; z <= 0.34; z += cell / 2) {
      if (x * x + z * z < 0.34 * 0.34) put([x, -1.15, z]);
    }
  }
  const voxels = [...cells.values()].map((p) => ({ p, center: false, size: cell }));
  // Rhombicuboctahedron |x|,|y|,|z| <= 1+√2, |x|+|y|+|z| <= 3+√2 (scaled),
  // on a finer grid of its own.
  const q = 1 + Math.SQRT2;
  const step = cell * 0.62;
  const scale = 0.11;
  for (let i = -3; i <= 3; i++) {
    for (let j = -3; j <= 3; j++) {
      for (let k = -3; k <= 3; k++) {
        const p = [i * step, j * step, k * step];
        const [x, y, z] = p.map((value) => Math.abs(value) / scale);
        if (x <= q && y <= q && z <= q && x + y + z <= q + 2.2) {
          voxels.push({ p, center: true, size: step, at: Math.random() * 0.12 });
        }
      }
    }
  }
  return { voxels, cell };
}

// The "points" figure: points on the faces of the "mesh" one. The
// polyhedron first, then part after part (rings, axis, stand), each part
// filling in at random places, so the rings grow denser rather than longer.
function buildPointFigure(triangles) {
  const center = triangles.filter((t) => t.center);
  const outer = triangles.filter((t) => !t.center);
  const onTriangle = ({ points: [a, b, c] }) => {
    let u = Math.random();
    let v = Math.random();
    if (u + v > 1) {
      u = 1 - u;
      v = 1 - v;
    }
    return add(a, add(mul(sub(b, a), u), mul(sub(c, a), v)));
  };
  const flyFrom = () =>
    mul(unit([Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5]), 2.2 + Math.random());
  const points = [];
  for (let i = 0; i < CENTER_POINTS; i++) {
    const t = center[Math.floor(Math.random() * center.length)];
    points.push({ p: onTriangle(t), center: true, at: Math.random() * 0.12, from: flyFrom() });
  }
  for (let i = 0; i < OUTER_POINTS; i++) {
    const t = outer[Math.floor(Math.random() * outer.length)];
    points.push({ p: onTriangle(t), center: false, at: 0.06 + (0.94 * (t.part - 1 + Math.random())) / 7, from: flyFrom() });
  }
  return points;
}

// Any CSS colour as [r, g, b] (the canvas parses it).
function parseColor(context, value, fallback) {
  context.fillStyle = fallback;
  if (value) context.fillStyle = value;
  const hex = context.fillStyle;
  if (hex.startsWith("#")) {
    return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  }
  const match = hex.match(/[\d.]+/g);
  return match ? match.slice(0, 3).map(Number) : [200, 200, 200];
}

export function createArmillaryLoader(host) {
  const canvas = document.createElement("canvas");
  canvas.className = "armillary-loader";
  canvas.setAttribute("aria-hidden", "true");
  canvas.hidden = true;
  host.appendChild(canvas);
  // The canvas drawn on: the figure's own, or for "image" the sharp
  // picture first (drawImageFigure).
  const ownContext = canvas.getContext("2d");
  let context = ownContext;
  let sharp = null;
  let coarse = null;

  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  const light = unit([-0.4, 0.7, 0.6]);

  let state = "idle"; // idle | waiting | loading | ending
  let showTimer = null;
  let frame = 0;
  let last = 0;
  let progress = 0;
  let shown = 0;
  let turn = 0;
  let spin = 0;
  let endStart = 0;
  let endShown = 0;
  let failed = false;
  let colors = null;
  let style = "mesh";
  const bars = new Float32Array(SPECTRUM_BARS).map(() => Math.random());

  const readColors = () => {
    const style = getComputedStyle(canvas);
    const read = (name) => style.getPropertyValue(name).trim();
    colors = {
      figure: parseColor(context, read("--viewer-loader-figure"), "#d9c3a0"),
      done: parseColor(context, read("--viewer-loader-figure-done"), "#f5a524"),
      edge: parseColor(context, read("--viewer-panel-text"), "#ffffff"),
    };
  };

  const stop = () => {
    if (showTimer) window.clearTimeout(showTimer);
    showTimer = null;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    canvas.hidden = true;
    // Nothing of this figure on the next one's first frame.
    ownContext.clearRect(0, 0, canvas.width, canvas.height);
    state = "idle";
  };

  const draw = (now) => {
    frame = 0;
    if (state === "idle") return;
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    const still = Boolean(reducedMotion?.matches);

    const end = state === "ending" ? clamp01((now - endStart) / END_MS) : 0;
    if (state === "ending" && end >= 1) {
      stop();
      return;
    }
    // Settle: the turning slows to a stop in the first 60 % of the end.
    const slow = 1 - smooth(end / 0.6);
    if (!still) {
      turn += dt * 0.35 * slow;
      spin += dt * 1.2 * slow;
    }
    // While loading the figure follows the progress; at the end what is
    // still missing comes in within the first 35 % of the end, before the
    // fade (by time, so a slow frame rate does not leave it half built).
    if (state === "ending") shown = endShown + (1 - endShown) * smooth(end / 0.35);
    else shown += (progress - shown) * Math.min(1, dt * 5);
    const fade = 1 - smooth((end - 0.55) / 0.45);
    const colorShift = failed ? 0 : smooth(end / 0.5);

    const dpr = window.devicePixelRatio || 1;
    const size = Math.round(SIZE_PX * dpr);
    if (canvas.width !== size) {
      canvas.width = size;
      canvas.height = size;
    }
    context.clearRect(0, 0, size, size);
    context.lineWidth = 0.7 * dpr;
    context.lineJoin = "round";
    const scale = size * 0.36;
    const reach = shown * 1.12;
    const centerColor = colors.figure.map((c, i) => c + (colors.done[i] - c) * colorShift);
    const look = { now, dt, slow, still, size, scale, reach, fade, centerColor };
    if (style === "points") drawPoints(look);
    else if (style === "voxels") drawVoxels(look);
    else if (style === "audio") drawAudio(look);
    else if (style === "image") drawImageFigure(look);
    else drawSurfaces(look);
    context.globalAlpha = 1;
    frame = requestAnimationFrame(draw);
  };

  const project = (p, size, scale) => {
    const f = 3.4 / (3.4 + p[2]);
    return [size / 2 + p[0] * f * scale, size / 2 - p[1] * f * scale, p[2]];
  };

  const drawPoints = ({ now, still, size, scale, reach, fade, centerColor }) => {
    const dpr = window.devicePixelRatio || 1;
    const dotSize = Math.max(1.5, 1.6 * dpr);
    const visible = [];
    for (const point of figurePoints) {
      if (point.at > reach) {
        point.born = -1;
        continue;
      }
      if (point.born < 0) point.born = now;
      const flight = still ? 1 : easeOut((now - point.born) / POINT_FLIGHT_MS);
      let p = flight < 1 ? add(point.from, mul(sub(point.p, point.from), flight)) : point.p;
      // The polyhedron's points turn with it once they have landed.
      if (point.center && flight >= 1) p = rotateX(rotateY(p, spin), spin * 0.6);
      const [x, y, depth] = project(rotateX(rotateY(p, turn), 0.35), size, scale);
      visible.push({ x, y, depth, flight, center: point.center });
    }
    visible.sort((a, b) => b.depth - a.depth);
    const figure = `rgb(${colors.figure.join(",")})`;
    const center = `rgb(${centerColor.map(Math.round).join(",")})`;
    for (const v of visible) {
      // Points at the back are dimmer: the sphere reads as round.
      context.globalAlpha = (0.35 + 0.65 * v.flight) * (v.depth > 0 ? 0.55 : 1) * fade;
      context.fillStyle = v.center ? center : figure;
      const s = v.center ? dotSize * 1.2 : dotSize;
      context.fillRect(v.x - s / 2, v.y - s / 2, s, s);
    }
  };

  // Layers from the bottom of the grid to its top with the progress; the
  // polyhedron in the first 12 %. The newest layer is lit (panel text
  // colour) and drawn smaller, as the slice being read.
  const drawVoxels = ({ size, scale, reach, fade, centerColor }) => {
    const { voxels, cell } = figureVoxels;
    const top = -VOXEL_HALF + (reach / 1.12) * 2 * VOXEL_HALF * 1.02;
    const lit = state === "loading";
    const visible = [];
    for (const voxel of voxels) {
      let p = voxel.p;
      if (voxel.center) {
        if (voxel.at > reach) continue;
        p = rotateX(rotateY(p, spin), spin * 0.6);
      } else if (p[1] >= top) {
        continue;
      }
      const view = rotateX(rotateY(p, turn), 0.35);
      const f = 3.4 / (3.4 + view[2]);
      const newest = lit && !voxel.center && top - voxel.p[1] < cell * 1.5;
      visible.push({
        x: size / 2 + view[0] * f * scale,
        y: size / 2 - view[1] * f * scale,
        depth: view[2],
        side: voxel.size * f * scale * (newest ? 0.6 : 0.92),
        newest,
        center: voxel.center,
      });
    }
    visible.sort((a, b) => b.depth - a.depth);
    const shaded = (color, depth) => `rgb(${color.map((c) => Math.round(c * (depth > 0 ? 0.62 : 1))).join(",")})`;
    const newestColor = `rgb(${colors.edge.join(",")})`;
    context.globalAlpha = fade;
    for (const v of visible) {
      context.fillStyle = v.newest ? newestColor : shaded(v.center ? centerColor : colors.figure, v.depth);
      context.fillRect(v.x - v.side / 2, v.y - v.side / 2, v.side, v.side);
    }
  };

  // Lines: the rings but the equator come in one after another, the
  // polyhedron's edges turn in the middle; on the equator the spectrum
  // bars light up around it with the progress and play (random levels,
  // eased), flattening as the figure settles at the end.
  const drawAudio = ({ dt, slow, still, size, scale, reach, fade, centerColor }) => {
    const dpr = window.devicePixelRatio || 1;
    const toScreen = (p, center = false) => {
      if (center) p = rotateX(rotateY(p, spin), spin * 0.6);
      return project(rotateX(rotateY(p, turn), 0.35), size, scale);
    };
    const line = (points, color, alpha, width) => {
      context.globalAlpha = alpha * fade;
      context.strokeStyle = color;
      context.lineWidth = width * dpr;
      context.beginPath();
      points.forEach(([x, y], i) => (i ? context.lineTo(x, y) : context.moveTo(x, y)));
      context.stroke();
    };
    context.lineCap = "round";
    const figure = `rgb(${colors.figure.join(",")})`;
    const dim = `rgb(${colors.figure.map((c) => Math.round(c * 0.7)).join(",")})`;
    const center = `rgb(${centerColor.map(Math.round).join(",")})`;
    const progress = reach / 1.12;

    // The other rings and the axis: parts 1, 2, 4, 5, 6 in turn after the
    // polyhedron (12 %).
    const others = FIGURE_LINES.filter((l) => l.part !== EQUATOR_PART);
    others.forEach((l, i) => {
      const built = smooth((progress - 0.12 - i * 0.17) / 0.17);
      if (built <= 0) return;
      const steps = l.ring ? 120 : 8;
      const points = [];
      for (let j = 0; j <= Math.round(steps * built); j++) points.push(toScreen(l.at(j / steps)));
      if (points.length > 1) line(points, figure, 0.45, 1.2);
    });
    for (const [a, b] of polyhedronEdges) line([toScreen(a, true), toScreen(b, true)], center, 1, 1.4);

    const equator = FIGURE_LINES.find((l) => l.part === EQUATOR_PART).at;
    const lit = Math.floor(smooth(progress * 1.05) * SPECTRUM_BARS);
    for (let j = 0; j < SPECTRUM_BARS; j++) {
      if (!still) bars[j] += (Math.random() - bars[j]) * Math.min(1, dt * 8);
      const u = j / SPECTRUM_BARS;
      const base = equator(u);
      const radius = Math.hypot(...base);
      const level = still ? 0.5 : bars[j] * (0.4 + 0.6 * Math.abs(Math.sin(u * Math.PI * 4 + spin)));
      const height = j < lit ? (0.05 + 0.22 * level) * slow + 0.02 : 0.015;
      const tip = mul(base, (radius + height) / radius);
      line([toScreen(base), toScreen(tip)], j < lit ? figure : dim, j < lit ? 1 : 0.35, 2.2);
    }
  };

  // The whole mesh figure drawn sharp off screen, then shrunk to the
  // level's pixel size and blown up without smoothing.
  const drawImageFigure = (look) => {
    const { size, reach, fade } = look;
    const dpr = window.devicePixelRatio || 1;
    sharp ??= document.createElement("canvas");
    coarse ??= document.createElement("canvas");
    if (sharp.width !== size) {
      sharp.width = size;
      sharp.height = size;
    }
    const sharpContext = sharp.getContext("2d");
    sharpContext.clearRect(0, 0, size, size);
    sharpContext.lineWidth = 0.7 * dpr;
    sharpContext.lineJoin = "round";
    context = sharpContext;
    drawSurfaces({ ...look, still: true, reach: 2, fade: 1 });
    context = ownContext;

    const progress = Math.min(1, reach / 1.12);
    const level = PIXEL_LEVELS[Math.min(PIXEL_LEVELS.length - 1, Math.floor(progress * PIXEL_LEVELS.length))];
    const cells = Math.max(2, Math.round(size / (level * dpr)));
    if (coarse.width !== cells) {
      coarse.width = cells;
      coarse.height = cells;
    }
    const coarseContext = coarse.getContext("2d");
    coarseContext.imageSmoothingEnabled = true;
    coarseContext.clearRect(0, 0, cells, cells);
    coarseContext.drawImage(sharp, 0, 0, cells, cells);
    context.imageSmoothingEnabled = false;
    context.globalAlpha = fade * Math.min(1, 0.35 + progress * 2);
    context.drawImage(coarse, 0, 0, size, size);
    context.imageSmoothingEnabled = true;
  };

  const drawSurfaces = ({ still, size, scale, reach, fade, centerColor }) => {
    const [er, eg, eb] = colors.edge;
    const visible = [];
    for (const triangle of figureTriangles) {
      const build = easeOut((reach - triangle.at) * 14);
      if (build <= 0) continue;
      const fill = easeOut((reach - triangle.at - 0.1) * 9);
      let points = triangle.points;
      if (triangle.center) points = points.map((p) => rotateX(rotateY(p, spin), spin * 0.6));
      points = points.map((p) => rotateX(rotateY(p, turn), 0.35));
      const normal = unit(cross(sub(points[1], points[0]), sub(points[2], points[0])));
      const lift = still ? 0 : (1 - fill) * 0.18;
      const screen = points.map((p) => {
        const f = 3.4 / (3.4 + p[2]);
        return [size / 2 + (p[0] + normal[0] * lift) * f * scale, size / 2 - (p[1] + normal[1] * lift) * f * scale];
      });
      visible.push({
        screen,
        depth: (points[0][2] + points[1][2] + points[2][2]) / 3,
        build,
        fill,
        shade: 0.55 + Math.abs(dot(normal, light)) * 0.6,
        color: triangle.center ? centerColor : colors.figure,
      });
    }
    visible.sort((a, b) => b.depth - a.depth);
    for (const t of visible) {
      context.beginPath();
      context.moveTo(t.screen[0][0], t.screen[0][1]);
      context.lineTo(t.screen[1][0], t.screen[1][1]);
      context.lineTo(t.screen[2][0], t.screen[2][1]);
      context.closePath();
      if (t.fill > 0) {
        const [r, g, b] = t.color.map((c) => Math.min(255, Math.round(c * t.shade)));
        context.globalAlpha = t.fill * fade;
        context.fillStyle = `rgb(${r},${g},${b})`;
        context.fill();
      }
      context.globalAlpha = t.build * fade * (t.fill > 0 ? 0.1 : 0.35);
      context.strokeStyle = `rgb(${er},${eg},${eb})`;
      context.stroke();
    }
  };

  const run = () => {
    if (!frame) frame = requestAnimationFrame(draw);
  };

  return {
    start(figureStyle = "mesh") {
      stop();
      style = ["points", "voxels", "audio", "image"].includes(figureStyle) ? figureStyle : "mesh";
      if (style === "audio") polyhedronEdges ??= buildPolyhedronEdges(0.12);
      figureTriangles ??= buildFigure();
      if (style === "voxels") figureVoxels ??= buildVoxelFigure();
      if (style === "points") {
        figurePoints ??= buildPointFigure(figureTriangles);
        figurePoints.forEach((point) => (point.born = -1));
      }
      progress = 0;
      shown = 0;
      failed = false;
      last = 0;
      state = "waiting";
      showTimer = window.setTimeout(() => {
        showTimer = null;
        if (state !== "waiting") return;
        state = "loading";
        canvas.hidden = false;
        readColors();
        run();
      }, SHOW_DELAY_MS);
    },
    setProgress(value) {
      if (state === "idle" || state === "ending") return;
      if (Number.isFinite(value)) progress = clamp01(value);
    },
    complete({ failed: loadFailed = false } = {}) {
      // Done before the figure ever showed: nothing to end.
      if (state !== "loading") {
        stop();
        return;
      }
      failed = loadFailed;
      progress = 1;
      state = "ending";
      endShown = shown;
      endStart = performance.now();
      run();
    },
    cancel: stop,
    isActive: () => state !== "idle",
  };
}
