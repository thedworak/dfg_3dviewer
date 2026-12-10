// The figure in the middle of the viewer while a mesh model loads: an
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
// Used by the model loading card (loading-status.js): start(), setProgress(),
// complete({ failed }), cancel().

const SHOW_DELAY_MS = 250; // a model from the cache: no figure flashing by
const END_MS = 1700;
const SIZE_PX = 168;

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

function ring(radius, axis, part) {
  const k = unit(axis);
  const a = unit(cross(k, Math.abs(k[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
  const b = cross(k, a);
  return tube(
    (u) => {
      const v = u * Math.PI * 2;
      return add(mul(a, Math.cos(v) * radius), mul(b, Math.sin(v) * radius));
    },
    48, 4, 0.035, part, 0.06,
  );
}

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
  const axis = [Math.sin(0.41), Math.cos(0.41), 0];
  const triangles = [
    ...leonardoPolyhedron(0.12),
    ...ring(0.92, [0, 1, 0], 1),
    ...ring(0.92, [1, 0, 0], 2),
    ...ring(0.84, [0, 0, 1], 3),
    ...ring(0.8, cross(axis, [0, 0, 1]), 4),
    ...ring(0.86, unit([0, Math.cos(0.41), -Math.sin(0.41)]), 5),
    ...tube((u) => mul(axis, (u * 2 - 1) * 1.08), 2, 6, 0.025, 6),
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
  const context = canvas.getContext("2d");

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
    const [er, eg, eb] = colors.edge;
    const centerColor = colors.figure.map((c, i) => c + (colors.done[i] - c) * colorShift);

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
    context.globalAlpha = 1;
    frame = requestAnimationFrame(draw);
  };

  const run = () => {
    if (!frame) frame = requestAnimationFrame(draw);
  };

  return {
    start() {
      stop();
      figureTriangles ??= buildFigure();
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
