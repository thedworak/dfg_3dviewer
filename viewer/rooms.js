import THREE from "./init.js";
import { core } from "./core.js";

// Rooms: grounds (ground.js) that put the model inside an interior, to see a
// small object as it would look indoors. One of:
//   studio      photo studio: a tabletop sweep, two softboxes, dark room
//   livingroom  living room by day: coffee table, sofa, shelf, big window
//   evening     the same kind of room at night: dining table, warm lamps,
//               dusk in the window
//   gallery     museum room: white plinth under a track spotlight, framed
//               pictures
//   vitrine     museum display case: the object under glass, lit from the
//               lid, in a dim room with wall cases
//   shelf       a compartment of a wall unit among books, lit from above
//   desk        a study: desk with an architect's lamp, laptop, books
//   terrace     outdoors: a table on a wooden deck by a house, sky, trees
// The room's brightness and its wall colour (the backdrop in the studio,
// the facade on the terrace), the material of what the object stands on,
// the terrace's time of day and the object's shadow are the user's:
// setRoomOptions().
// Built in metres at the model's real size (editor/model-units.js; a model
// of unknown unit too big for a room is taken in cm or mm, as the
// surroundings do), with the object standing on the table, plinth or
// sweep. Walls, floor and ceiling face inwards only: from outside the room
// (zoomed out) the near walls are not drawn and the room is seen as a
// doll's house. Each room lights the model on its own: an environment map
// made from a simplified copy of the room, lights of its own (lamps,
// window, spotlight) and the viewer's key and ambient lights dimmed to
// suit, while the scene is drawn only (buildRoom).

export const ROOM_PRESETS = ["studio", "livingroom", "evening", "gallery", "vitrine", "shelf", "desk", "terrace"];

export function isRoomPreset(preset) {
  return ROOM_PRESETS.includes(preset);
}

// key / ambient: share of the viewer's own lights; environment: the scene's
// environment intensity; background: the canvas behind the room.
const LOOKS = {
  studio: {
    key: 0.7,
    ambient: 0.6,
    environment: 0.85,
    background: "radial-gradient(circle at 50% 45%, #3a3a3e 0%, #1c1c1f 70%, #131315 100%)",
  },
  livingroom: {
    key: 0.6,
    ambient: 0.8,
    environment: 0.75,
    background: "linear-gradient(#ece7df, #cdc4b6)",
  },
  evening: {
    key: 0.1,
    ambient: 0.25,
    environment: 0.45,
    background: "radial-gradient(circle at 50% 60%, #2d241b 0%, #120f0c 70%, #0b0908 100%)",
  },
  gallery: {
    key: 0.25,
    ambient: 0.45,
    environment: 0.7,
    background: "linear-gradient(#f4f3f0, #d8d7d3)",
  },
  vitrine: {
    key: 0.12,
    ambient: 0.3,
    environment: 0.5,
    background: "radial-gradient(circle at 50% 55%, #2c333b 0%, #15181c 70%, #0d0f11 100%)",
  },
  shelf: {
    key: 0.5,
    ambient: 0.7,
    environment: 0.7,
    background: "linear-gradient(#e9ece4, #c9cfc2)",
  },
  desk: {
    key: 0.4,
    ambient: 0.6,
    environment: 0.6,
    background: "linear-gradient(#e6ebed, #c3ccd0)",
  },
  terrace: {
    key: 0.35,
    ambient: 0.7,
    environment: 1,
    background: "linear-gradient(#7fb0e0, #dfeaf1)",
    // The time of day (roomOptions.time), over the above (noon).
    times: {
      morning: { key: 0.3, ambient: 0.6, environment: 0.85, background: "linear-gradient(#8db3dc, #f3e1cb)" },
      dusk: { key: 0.12, ambient: 0.35, environment: 0.5, background: "linear-gradient(#27345f, #d9875a)" },
    },
  },
};

export const ROOM_TIMES = ["morning", "noon", "dusk"];

// The rooms whose light changes with the time of day.
export function roomHasTime(preset) {
  return Boolean(LOOKS[preset]?.times);
}

function lookOf(preset) {
  const look = LOOKS[preset];
  return { ...look, ...(look?.times?.[roomOptions.time] || {}) };
}

export function roomBackground(preset) {
  return lookOf(preset)?.background || null;
}

// Drawn before the contact shadow, which lies on it (ground.js).
const SUPPORT_ORDER = -1001;

const isWebGPU = () => core.rendererBackend === "webgpu";


// --- Helpers ----------------------------------------------------------------

function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvasTexture(width, height, draw, repeat = true) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d"), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  if (repeat) texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function shade(hex, amount) {
  const color = new THREE.Color(hex);
  const hsl = {};
  color.getHSL(hsl);
  color.setHSL(hsl.h, hsl.s, Math.min(1, Math.max(0, hsl.l + amount)));
  return `#${color.getHexString()}`;
}

// Planks along u: rows of `rows` planks a tile, staggered, with grain.
function woodTexture(base, seed, rows = 8) {
  return canvasTexture(1024, 1024, (g, w, h) => {
    const random = seeded(seed);
    const rowHeight = h / rows;
    for (let row = 0; row < rows; row += 1) {
      let x = -random() * w * 0.5;
      while (x < w) {
        const length = w * (0.35 + random() * 0.45);
        g.fillStyle = shade(base, (random() - 0.5) * 0.08);
        g.fillRect(x, row * rowHeight, length, rowHeight);
        g.save();
        g.beginPath();
        g.rect(x, row * rowHeight, length, rowHeight);
        g.clip();
        for (let line = 0; line < 14; line += 1) {
          const y = row * rowHeight + random() * rowHeight;
          g.strokeStyle = `rgba(40, 22, 10, ${0.05 + random() * 0.08})`;
          g.lineWidth = 0.6 + random() * 1.6;
          g.beginPath();
          g.moveTo(x, y);
          for (let step = 0; step <= 8; step += 1) {
            g.lineTo(x + (length * step) / 8, y + Math.sin(step * 0.9 + line) * rowHeight * 0.05);
          }
          g.stroke();
        }
        g.restore();
        g.fillStyle = "rgba(25, 14, 6, 0.55)";
        g.fillRect(x, row * rowHeight, 2, rowHeight);
        x += length;
      }
      g.fillStyle = "rgba(25, 14, 6, 0.5)";
      g.fillRect(0, row * rowHeight, w, 2);
    }
  });
}

// Fine speckle on a flat colour: plaster, paint, concrete.
function speckleTexture(base, seed, strength = 0.05, blotches = 0) {
  return canvasTexture(512, 512, (g, w, h) => {
    const random = seeded(seed);
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    for (let index = 0; index < blotches; index += 1) {
      const x = random() * w;
      const y = random() * h;
      const r = 20 + random() * 90;
      const gradient = g.createRadialGradient(x, y, 0, x, y, r);
      const tone = random() > 0.5 ? "255,255,255" : "0,0,0";
      gradient.addColorStop(0, `rgba(${tone},${strength * 0.9})`);
      gradient.addColorStop(1, `rgba(${tone},0)`);
      g.fillStyle = gradient;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let index = 0; index < 6000; index += 1) {
      g.fillStyle = random() > 0.5 ? `rgba(255,255,255,${strength})` : `rgba(0,0,0,${strength})`;
      g.fillRect(random() * w, random() * h, 1 + random() * 1.5, 1 + random() * 1.5);
    }
  });
}

function rugTexture(field, border, accent) {
  return canvasTexture(512, 768, (g, w, h) => {
    g.fillStyle = border;
    g.fillRect(0, 0, w, h);
    g.fillStyle = field;
    g.fillRect(28, 28, w - 56, h - 56);
    g.strokeStyle = accent;
    g.lineWidth = 6;
    g.strokeRect(46, 46, w - 92, h - 92);
    g.fillStyle = accent;
    for (let y = 110; y < h - 90; y += 70) {
      for (let x = 100; x < w - 80; x += 78) {
        g.beginPath();
        g.moveTo(x, y - 18);
        g.lineTo(x + 18, y);
        g.lineTo(x, y + 18);
        g.lineTo(x - 18, y);
        g.closePath();
        g.globalAlpha = 0.55;
        g.fill();
      }
    }
    g.globalAlpha = 1;
  }, false);
}

// What the window shows: "day" (sky over a garden) or "dusk" (a town at
// nightfall).
function skyTexture(kind) {
  return canvasTexture(512, 512, (g, w, h) => {
    const random = seeded(kind === "day" ? 7 : 11);
    const sky = g.createLinearGradient(0, 0, 0, h);
    if (kind === "day") {
      sky.addColorStop(0, "#a8c8ea");
      sky.addColorStop(0.65, "#e4eef6");
      sky.addColorStop(1, "#f4f6f2");
    } else {
      sky.addColorStop(0, "#0b1430");
      sky.addColorStop(0.55, "#2a3b66");
      sky.addColorStop(0.78, "#b86c4a");
      sky.addColorStop(1, "#e3a066");
    }
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    if (kind === "day") {
      // Trees across the bottom, soft.
      for (let index = 0; index < 26; index += 1) {
        const x = random() * w;
        const r = 30 + random() * 50;
        g.fillStyle = `rgba(${90 + random() * 40}, ${130 + random() * 40}, ${80 + random() * 30}, 0.85)`;
        g.beginPath();
        g.arc(x, h - 20 - random() * 50, r, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = "#a9be8c";
      g.fillRect(0, h - 40, w, 40);
    } else {
      // Roofs, some windows lit.
      let x = 0;
      while (x < w) {
        const width = 30 + random() * 60;
        const top = h * (0.62 + random() * 0.2);
        g.fillStyle = "#141626";
        g.fillRect(x, top, width + 1, h - top);
        for (let y = top + 10; y < h - 8; y += 16) {
          for (let column = x + 6; column < x + width - 8; column += 14) {
            if (random() > 0.78) {
              g.fillStyle = random() > 0.3 ? "#f2c46d" : "#d8e2f2";
              g.fillRect(column, y, 6, 8);
            }
          }
        }
        x += width;
      }
      g.fillStyle = "rgba(255,250,230,0.9)";
      g.beginPath();
      g.arc(w * 0.78, h * 0.18, 13, 0, Math.PI * 2);
      g.fill();
    }
  }, false);
}

function artTexture(seed, palette) {
  return canvasTexture(512, 640, (g, w, h) => {
    const random = seeded(seed);
    g.fillStyle = palette[0];
    g.fillRect(0, 0, w, h);
    for (let index = 0; index < 6; index += 1) {
      g.fillStyle = palette[1 + Math.floor(random() * (palette.length - 1))];
      g.globalAlpha = 0.75 + random() * 0.25;
      if (random() > 0.5) {
        g.beginPath();
        g.arc(random() * w, random() * h, 40 + random() * 140, 0, Math.PI * 2);
        g.fill();
      } else {
        g.fillRect(random() * w * 0.8, random() * h * 0.8, 60 + random() * 220, 40 + random() * 260);
      }
    }
    g.globalAlpha = 1;
  }, false);
}

// Vertical folds, for curtains.
function foldsTexture(base) {
  return canvasTexture(256, 32, (g, w, h) => {
    const gradient = g.createLinearGradient(0, 0, w, 0);
    for (let index = 0; index <= 8; index += 1) {
      gradient.addColorStop(index / 8, shade(base, index % 2 ? -0.06 : 0.05));
    }
    g.fillStyle = gradient;
    g.fillRect(0, 0, w, h);
  }, false);
}

// Veined stone, for a marble top or plinth.
function marbleTexture(base, vein, seed) {
  return canvasTexture(1024, 1024, (g, w, h) => {
    const random = seeded(seed);
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    for (let index = 0; index < 18; index += 1) {
      const x = random() * w;
      const y = random() * h;
      const r = 60 + random() * 200;
      const gradient = g.createRadialGradient(x, y, 0, x, y, r);
      gradient.addColorStop(0, `rgba(${random() > 0.5 ? "255,255,255" : "120,120,120"},0.06)`);
      gradient.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gradient;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    g.strokeStyle = vein;
    for (let index = 0; index < 22; index += 1) {
      let x = random() * w;
      let y = random() * h;
      let angle = random() * Math.PI * 2;
      g.globalAlpha = 0.3 + random() * 0.45;
      g.lineWidth = 1 + random() * 3;
      g.beginPath();
      g.moveTo(x, y);
      for (let step = 0; step < 40; step += 1) {
        angle += (random() - 0.5) * 0.7;
        x += Math.cos(angle) * 14;
        y += Math.sin(angle) * 14;
        g.lineTo(x, y);
      }
      g.stroke();
    }
    g.globalAlpha = 1;
  });
}

// Woven cloth: fine threads both ways.
function linenTexture(base, seed) {
  return canvasTexture(512, 512, (g, w, h) => {
    const random = seeded(seed);
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    for (let line = 0; line < w; line += 3) {
      g.fillStyle = `rgba(${random() > 0.5 ? "255,255,255" : "0,0,0"},${0.03 + random() * 0.05})`;
      g.fillRect(line, 0, 1.5, h);
      g.fillRect(0, line, w, 1.5);
    }
  });
}

function standard(color, parameters = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...parameters });
}

// What lights up by itself: lamp shades, softboxes, the window.
function glowing(color, parameters = {}) {
  return new THREE.MeshBasicMaterial({ color, toneMapped: false, ...parameters });
}

// Walls (and the studio's backdrop): their colour can be changed
// (setRoomOptions), over a neutral speckle.
function wallMaterial(color, seed, strength = 0.03, parameters = {}) {
  const material = standard(color, { map: speckleTexture("#ffffff", seed, strength), ...parameters });
  material.userData.roomWall = true;
  material.userData.roomWallColor = new THREE.Color(color).getHexString();
  return material;
}

// What the object stands on (the table's top, the plinth, the shelf),
// by the user's choice; null: each room's own.
export const ROOM_SURFACES = ["oak", "walnut", "marble", "linen", "concrete", "black"];
const SURFACE_MATERIALS = {
  oak: () => standard(0xffffff, { map: woodTexture("#c49a68", 111, 9), roughness: 0.55 }),
  walnut: () => standard(0xffffff, { map: woodTexture("#5b3a26", 112, 9), roughness: 0.4 }),
  marble: () => standard(0xffffff, { map: marbleTexture("#e8e5df", "#6f6a64", 113), roughness: 0.18 }),
  linen: () => standard(0xffffff, { map: linenTexture("#d9d1c0", 114), roughness: 1 }),
  concrete: () => standard(0xffffff, { map: speckleTexture("#9d9a95", 115, 0.06, 40), roughness: 0.9 }),
  black: () => standard(0x1c1c1e, { roughness: 0.3 }),
};

function tiled(geometry, u, v) {
  const uv = geometry.attributes.uv;
  for (let index = 0; index < uv.count; index += 1) uv.setXY(index, uv.getX(index) * u, uv.getY(index) * v);
  return geometry;
}

function part(parent, geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.receiveShadow = true;
  mesh.userData.isGround = true;
  mesh.userData.noClipping = true;
  parent.add(mesh);
  return mesh;
}

// A box by its size, standing on `bottom`.
function block(parent, w, h, d, material, x, bottom, z) {
  return part(parent, new THREE.BoxGeometry(w, h, d), material, x, bottom + h / 2, z);
}

function cylinder(parent, top, bottomRadius, h, material, x, bottom, z, segments = 32) {
  return part(parent, new THREE.CylinderGeometry(top, bottomRadius, h, segments), material, x, bottom + h / 2, z);
}

// --- Room parts (metres; the object stands at the origin) -------------------

// Floor, ceiling and walls, each seen from inside only. Skirting along the
// walls when `skirting` is a material. Returns the floor.
function addShell(parent, bounds, materials) {
  const { x0, x1, z0, z1, y0, y1 } = bounds;
  const w = x1 - x0;
  const d = z1 - z0;
  const h = y1 - y0;
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  const cy = (y0 + y1) / 2;
  const floorTile = materials.floorTile || 1.6;
  const wallTile = materials.wallTile || 1.2;
  const floor = part(parent, tiled(new THREE.PlaneGeometry(w, d), w / floorTile, d / floorTile).rotateX(-Math.PI / 2), materials.floor, cx, y0, cz);
  // The object stands on the floor itself: drawn before the contact shadow.
  if (Math.abs(y0) < 1e-6) floor.renderOrder = SUPPORT_ORDER;
  part(parent, new THREE.PlaneGeometry(w, d).rotateX(Math.PI / 2), materials.ceiling, cx, y1, cz);
  const walls = [
    [w, 0, cx, z0],
    [w, Math.PI, cx, z1],
    [d, Math.PI / 2, x0, cz],
    [d, -Math.PI / 2, x1, cz],
  ];
  walls.forEach(([length, turn, x, z]) => {
    part(parent, tiled(new THREE.PlaneGeometry(length, h), length / wallTile, h / wallTile).rotateY(turn), materials.wall, x, cy, z);
    if (!materials.skirting) return;
    // A hand's width off the wall, facing in as the wall does.
    const normal = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), turn);
    const skirting = part(parent, new THREE.PlaneGeometry(length, 0.09).rotateY(turn), materials.skirting, x, y0 + 0.045, z);
    skirting.position.addScaledVector(normal, 0.012);
  });
  return floor;
}

// A window in the back wall (z = z0), looking out on `sky`.
function addWindow(parent, { x, z, bottom, width, height, sky, frame, curtains }) {
  const front = z + 0.004;
  part(parent, new THREE.PlaneGeometry(width, height), glowing(0xffffff, { map: sky }), x, bottom + height / 2, front);
  const bar = 0.055;
  const pieces = [
    [width + bar * 2, bar, x, bottom + height + bar / 2],
    [width + bar * 2, bar, x, bottom - bar / 2],
    [bar, height, x - width / 2 - bar / 2, bottom + height / 2],
    [bar, height, x + width / 2 + bar / 2, bottom + height / 2],
    [bar * 0.7, height, x, bottom + height / 2],
    [width, bar * 0.7, x, bottom + height * 0.68],
  ];
  pieces.forEach(([w, h, px, py]) => part(parent, new THREE.PlaneGeometry(w, h), frame, px, py, front + 0.004));
  block(parent, width + 0.2, 0.035, 0.2, frame, x, bottom - bar - 0.035, z + 0.1);
  if (curtains) {
    const drop = height + 0.55;
    [-1, 1].forEach((side) => {
      part(parent, new THREE.PlaneGeometry(0.55, drop), curtains, x + side * (width / 2 + 0.22), bottom + height + 0.3 - drop / 2, z + 0.09);
    });
    block(parent, width + 1.2, 0.025, 0.025, standard(0x2b2b2b, { metalness: 0.6, roughness: 0.4 }), x, bottom + height + 0.32, z + 0.1);
  }
}

// A table whose top is at y = 0: the object stands on it.
// `x`, `z`: the table's middle, when the object does not stand there.
function addTable(parent, { width, depth, height, top, legs, round = false, thickness = 0.035, x = 0, z = 0 }) {
  if (x || z) {
    const table = new THREE.Group();
    table.position.set(x, 0, z);
    parent.add(table);
    return addTable(table, { width, depth, height, top, legs, round, thickness });
  }
  const geometry = round
    ? new THREE.CylinderGeometry(width / 2, width / 2, thickness, 64)
    : new THREE.BoxGeometry(width, thickness, depth);
  const slab = part(parent, geometry, top, 0, -thickness / 2, 0);
  slab.renderOrder = SUPPORT_ORDER;
  const leg = Math.max(0.035, Math.min(width, depth) * 0.05);
  const legHeight = height - thickness;
  if (round) {
    cylinder(parent, leg * 0.7, leg * 1.3, legHeight, legs, 0, -height, 0);
    cylinder(parent, width * 0.22, width * 0.24, 0.025, legs, 0, -height, 0, 48);
    return;
  }
  const insetX = width / 2 - leg * 1.6;
  const insetZ = depth / 2 - leg * 1.6;
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    block(parent, leg, legHeight, leg, legs, sx * insetX, -height, sz * insetZ);
  });
  // Apron under the top.
  block(parent, width - leg * 3, 0.07, 0.02, legs, 0, -thickness - 0.07, insetZ);
  block(parent, width - leg * 3, 0.07, 0.02, legs, 0, -thickness - 0.07, -insetZ);
}

function addSofa(parent, { x, floor, z, turn, length, fabric, feet }) {
  const sofa = new THREE.Group();
  sofa.position.set(x, floor, z);
  sofa.rotation.y = turn;
  parent.add(sofa);
  const depth = 0.92;
  const cushionFabric = standard(shade(`#${fabric.color.getHexString()}`, 0.04), { roughness: 0.95 });
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    block(sofa, 0.05, 0.08, 0.05, feet, sx * (length / 2 - 0.1), 0, sz * (depth / 2 - 0.1));
  });
  block(sofa, length, 0.22, depth, fabric, 0, 0.08, 0);
  block(sofa, length, 0.48, 0.2, fabric, 0, 0.3, -depth / 2 + 0.1);
  [-1, 1].forEach((side) => block(sofa, 0.18, 0.34, depth, fabric, side * (length / 2 - 0.09), 0.3, 0));
  const seats = length > 1.8 ? 3 : 2;
  const seatWidth = (length - 0.36) / seats;
  for (let index = 0; index < seats; index += 1) {
    const cx = -length / 2 + 0.18 + seatWidth * (index + 0.5);
    block(sofa, seatWidth - 0.02, 0.14, depth - 0.24, cushionFabric, cx, 0.3, 0.1);
    const back = block(sofa, seatWidth - 0.04, 0.42, 0.14, cushionFabric, cx, 0.42, -depth / 2 + 0.26);
    back.rotation.x = -0.12;
  }
}

function addPlant(parent, { x, floor, z, height, seed }) {
  const random = seeded(seed);
  const pot = standard(0xb8734f, { roughness: 0.9 });
  cylinder(parent, 0.17, 0.13, 0.34, pot, x, floor, z);
  cylinder(parent, 0.155, 0.155, 0.01, standard(0x3b2a1e), x, floor + 0.32, z);
  const stem = standard(0x5b4a32);
  cylinder(parent, 0.015, 0.02, height * 0.6, stem, x, floor + 0.32, z, 8);
  const leaves = [standard(0x4f7a3a, { flatShading: true }), standard(0x3f6a33, { flatShading: true }), standard(0x5f8c45, { flatShading: true })];
  for (let index = 0; index < 11; index += 1) {
    const angle = random() * Math.PI * 2;
    const reach = 0.05 + random() * 0.24;
    const r = 0.12 + random() * 0.12;
    part(
      parent,
      new THREE.IcosahedronGeometry(r, 1),
      leaves[index % leaves.length],
      x + Math.cos(angle) * reach,
      floor + 0.34 + height * (0.4 + random() * 0.6) - r,
      z + Math.sin(angle) * reach
    );
  }
}

// Against a wall: `turn` turns its front (+z) into the room.
function addBookshelf(parent, { x, floor, z, turn, seed }) {
  const shelf = new THREE.Group();
  shelf.position.set(x, floor, z);
  shelf.rotation.y = turn;
  parent.add(shelf);
  const random = seeded(seed);
  const wood = standard(0xd9cbb4, { roughness: 0.7 });
  const width = 1.0;
  const height = 1.95;
  const depth = 0.32;
  const board = 0.025;
  block(shelf, board, height, depth, wood, -width / 2 + board / 2, 0, 0);
  block(shelf, board, height, depth, wood, width / 2 - board / 2, 0, 0);
  part(shelf, new THREE.PlaneGeometry(width, height), wood, 0, height / 2, -depth / 2 + 0.005);
  const spines = ["#7b2e2a", "#264653", "#2a9d8f", "#e9c46a", "#f4a261", "#3d405b", "#81b29a", "#f2cc8f", "#6d597a", "#b56576", "#ddd6c7"]
    .map((color) => standard(color, { roughness: 0.75 }));
  const levels = 5;
  for (let level = 0; level <= levels; level += 1) {
    const y = level === levels ? height - board : 0.06 + (level * (height - 0.1)) / levels;
    block(shelf, width - board * 2, board, depth, wood, 0, y, 0);
    if (level === levels) break;
    let bx = -width / 2 + board + 0.02;
    while (bx < width / 2 - 0.12) {
      if (random() > 0.88) {
        bx += 0.08 + random() * 0.12;
        continue;
      }
      const thick = 0.022 + random() * 0.035;
      const tall = 0.19 + random() * 0.12;
      block(shelf, thick, tall, depth * (0.65 + random() * 0.2), spines[Math.floor(random() * spines.length)], bx + thick / 2, y + board, 0.02);
      bx += thick + 0.002;
    }
  }
}

function addSideboard(parent, { x, floor, z, turn, length }) {
  const sideboard = new THREE.Group();
  sideboard.position.set(x, floor, z);
  sideboard.rotation.y = turn;
  parent.add(sideboard);
  const wood = standard(0x5a3b26, { map: woodTexture("#6a4630", 21, 4), roughness: 0.55 });
  const height = 0.78;
  const depth = 0.45;
  block(sideboard, length, height - 0.12, depth, wood, 0, 0.12, 0);
  const brass = standard(0xb08d57, { metalness: 0.8, roughness: 0.35 });
  [-1, 1].forEach((side) => block(sideboard, 0.04, 0.12, 0.04, brass, side * (length / 2 - 0.08), 0, 0));
  const doors = 3;
  const seam = standard(0x2a1a10);
  for (let index = 1; index < doors; index += 1) {
    part(sideboard, new THREE.PlaneGeometry(0.006, height - 0.2), seam, -length / 2 + (length * index) / doors, 0.12 + (height - 0.12) / 2, depth / 2 + 0.001);
  }
  for (let index = 0; index < doors; index += 1) {
    block(sideboard, 0.012, 0.12, 0.02, brass, -length / 2 + (length * (index + 0.5)) / doors + 0.12, 0.42, depth / 2);
  }
  return { top: floor + height };
}

// A lamp's shade, lit: a cone open both ends, glowing warm, and a bulb.
function addShade(parent, { x, y, z, radius, height, color }) {
  const shadeMaterial = new THREE.MeshStandardMaterial({
    color: 0xf3e2c4,
    emissive: color,
    emissiveIntensity: 1.6,
    roughness: 0.9,
    side: THREE.DoubleSide,
  });
  part(parent, new THREE.CylinderGeometry(radius * 0.75, radius, height, 40, 1, true), shadeMaterial, x, y, z);
  part(parent, new THREE.SphereGeometry(radius * 0.25, 16, 12), glowing(new THREE.Color(color).multiplyScalar(1.4)), x, y - height * 0.15, z);
}

function addFloorLamp(parent, { x, floor, z, height }) {
  const metal = standard(0x1d1d1f, { metalness: 0.7, roughness: 0.4 });
  cylinder(parent, 0.16, 0.17, 0.025, metal, x, floor, z, 40);
  cylinder(parent, 0.012, 0.012, height - 0.2, metal, x, floor, z, 12);
  addShade(parent, { x, y: floor + height - 0.15, z, radius: 0.24, height: 0.32, color: 0xffa94d });
  return new THREE.Vector3(x, floor + height - 0.2, z);
}

function addTableLamp(parent, { x, floor, z }) {
  const ceramic = standard(0x2f4a4a, { roughness: 0.35 });
  part(parent, new THREE.SphereGeometry(0.11, 32, 24), ceramic, x, floor + 0.11, z);
  cylinder(parent, 0.01, 0.01, 0.2, standard(0xb08d57, { metalness: 0.8, roughness: 0.3 }), x, floor + 0.2, z, 10);
  addShade(parent, { x, y: floor + 0.48, z, radius: 0.17, height: 0.22, color: 0xffb25e });
  return new THREE.Vector3(x, floor + 0.45, z);
}

// A picture on the wall at `z` (facing +z), or turned with `turn`.
function addPicture(parent, { x, y, z, turn = 0, width, height, texture }) {
  const picture = new THREE.Group();
  picture.position.set(x, y, z);
  picture.rotation.y = turn;
  parent.add(picture);
  const frame = standard(0x1e1e1e, { roughness: 0.5 });
  const border = 0.04;
  block(picture, width + border * 2, height + border * 2, 0.03, frame, 0, -(height + border * 2) / 2, 0.015);
  part(picture, new THREE.PlaneGeometry(width, height), standard(0xffffff, { map: texture, roughness: 0.8 }), 0, 0, 0.031);
}

function addSoftbox(parent, { position, target, width, height, floor }) {
  const softbox = new THREE.Group();
  softbox.position.copy(position);
  softbox.lookAt(target);
  parent.add(softbox);
  const black = standard(0x161617, { roughness: 0.6 });
  // Facing the object along its +z (lookAt), the housing behind.
  const housing = part(softbox, new THREE.BoxGeometry(width * 1.04, height * 1.04, width * 0.35), black, 0, 0, -width * 0.18);
  housing.castShadow = false;
  part(softbox, new THREE.PlaneGeometry(width, height), glowing(0xf6f6f2), 0, 0, 0.001);
  // Stand: pole and three legs.
  const metal = standard(0x2a2a2c, { metalness: 0.6, roughness: 0.4 });
  const poleHeight = position.y - height * 0.5 - floor;
  if (poleHeight > 0.05) {
    cylinder(parent, 0.012, 0.014, poleHeight, metal, position.x, floor, position.z, 10);
    // From a foot on the floor up to the pole.
    const top = new THREE.Vector3(position.x, floor + Math.min(0.45, poleHeight), position.z);
    for (let index = 0; index < 3; index += 1) {
      const angle = (index / 3) * Math.PI * 2 + 0.4;
      const foot = new THREE.Vector3(position.x + Math.cos(angle) * 0.32, floor, position.z + Math.sin(angle) * 0.32);
      const along = top.clone().sub(foot);
      const leg = part(parent, new THREE.CylinderGeometry(0.01, 0.01, along.length(), 8), metal, (foot.x + top.x) / 2, (foot.y + top.y) / 2, (foot.z + top.z) / 2);
      leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), along.normalize());
    }
  }
}

// The photo studio's paper sweep: a floor running back into a quarter
// circle and up a wall, open at the front and the sides.
function sweepGeometry({ width, front, back, radius, height }) {
  const profile = [[front, 0], [-back, 0]];
  for (let step = 1; step <= 16; step += 1) {
    const angle = (step / 16) * (Math.PI / 2);
    profile.push([-back - Math.sin(angle) * radius, radius - Math.cos(angle) * radius]);
  }
  profile.push([-back - radius, height]);
  const lengths = [0];
  for (let index = 1; index < profile.length; index += 1) {
    lengths.push(lengths[index - 1] + Math.hypot(profile[index][0] - profile[index - 1][0], profile[index][1] - profile[index - 1][1]));
  }
  const total = lengths[lengths.length - 1];
  const positions = [];
  const uvs = [];
  const indices = [];
  profile.forEach(([z, y], index) => {
    positions.push(-width / 2, y, z, width / 2, y, z);
    uvs.push(0, lengths[index] / total, 1, lengths[index] / total);
    if (index > 0) {
      const a = (index - 1) * 2;
      // Facing up and forward (+y, +z): the inside of the sweep.
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

// --- The rooms ----------------------------------------------------------------

// Every builder gets the object's size in metres ({ x, y, z, largest,
// footprint }) and returns { lights: [...], far: metres to the farthest
// corner }.

function buildStudio(room, object) {
  const tabletop = object.largest <= 0.6;
  const support = tabletop ? 0.78 : 0;
  const floor = -support;
  const scale = Math.max(object.largest, 0.12);
  const sweep = {
    width: Math.max(1.1, scale * 6),
    front: Math.max(0.45, scale * 2.2),
    back: Math.max(0.3, scale * 1.2),
    radius: Math.max(0.25, scale * 1.1),
    height: Math.max(0.8, scale * 3.2),
  };
  const paper = part(room, sweepGeometry(sweep), wallMaterial("#e9e9e7", 33, 0.012, { roughness: 0.95 }));
  paper.renderOrder = SUPPORT_ORDER;
  const sweepDepth = sweep.front + sweep.back + sweep.radius;
  if (tabletop) {
    const wood = standard(0x2b2b2d, { roughness: 0.6 });
    const tableZ = (sweep.front - sweep.back - sweep.radius) / 2;
    const table = new THREE.Group();
    table.position.set(0, -0.003, tableZ);
    room.add(table);
    addTable(table, { width: sweep.width + 0.06, depth: sweepDepth + 0.06, height: support - 0.003, top: wood, legs: wood, thickness: 0.04 });
    // The sweep's back held up by two clamps on a bar.
    const metal = standard(0x3a3a3c, { metalness: 0.6, roughness: 0.4 });
    const barZ = -sweep.back - sweep.radius - 0.03;
    [-1, 1].forEach((side) => cylinder(room, 0.012, 0.012, sweep.height + 0.05, metal, side * (sweep.width / 2 + 0.03), 0, barZ, 10));
    part(room, new THREE.CylinderGeometry(0.012, 0.012, sweep.width + 0.1, 10).rotateZ(Math.PI / 2), metal, 0, sweep.height + 0.04, barZ);
  }

  const width = Math.max(7, sweep.width * 2.5);
  const depth = Math.max(6, sweepDepth * 3);
  const height = Math.max(3.4, sweep.height + support + 1.2);
  // Standing on the sweep on the floor: the room's floor just under it.
  const y0 = tabletop ? floor : -0.005;
  const bounds = { x0: -width / 2, x1: width / 2, z0: -sweep.back - sweep.radius - 1.4, z1: depth - sweep.back - sweep.radius - 1.4, y0, y1: floor + height };
  addShell(room, bounds, {
    floor: standard(0xffffff, { map: speckleTexture("#3b3b3e", 31, 0.04, 12), roughness: 0.7 }),
    ceiling: standard(0x1a1a1c),
    wall: standard(0xffffff, { map: speckleTexture("#2a2a2d", 32, 0.03) }),
    floorTile: 2.5,
    wallTile: 2.5,
  });

  // Two softboxes at the front corners, a third high at the back left.
  const target = new THREE.Vector3(0, object.y * 0.45, 0);
  const reach = Math.max(0.9, scale * 4.5);
  const panel = Math.max(0.5, scale * 2.4);
  const lights = [];
  [
    { position: new THREE.Vector3(-reach * 0.8, reach * 0.55, reach * 0.75), size: [panel, panel * 1.3], intensity: 1.4 },
    { position: new THREE.Vector3(reach * 0.85, reach * 0.4, reach * 0.55), size: [panel * 0.8, panel * 1.1], intensity: 0.7 },
    { position: new THREE.Vector3(-reach * 0.5, reach * 1.1, -reach * 0.9), size: [panel * 0.45, panel * 1.4], intensity: 0.6 },
  ].forEach(({ position, size, intensity }) => {
    addSoftbox(room, { position, target, width: size[0], height: size[1], floor });
    const light = new THREE.DirectionalLight(0xffffff, intensity);
    light.position.copy(position);
    light.target.position.copy(target);
    lights.push(light);
  });
  lights[0].userData.roomShadow = true;
  return { lights, bounds };
}

function buildLivingRoom(room, object) {
  const onTable = object.largest <= 0.9;
  const support = onTable ? 0.45 : 0;
  const floor = -support;
  const width = Math.max(5.2, object.footprint * 5);
  const depth = Math.max(4.6, object.footprint * 4.5);
  const height = Math.max(2.75, support + object.y * 2);
  const back = -Math.max(1.6, object.footprint * 1.5 + 0.9);
  const bounds = { x0: -width * 0.45, x1: width * 0.55, z0: back, z1: back + depth, y0: floor, y1: floor + height };
  addShell(room, bounds, {
    floor: standard(0xffffff, { map: woodTexture("#b98a5e", 3), roughness: 0.55 }),
    ceiling: standard(0xf6f3ee),
    wall: wallMaterial("#ebe4d8", 4, 0.025),
    skirting: standard(0xf8f6f1, { roughness: 0.5 }),
  });

  const tableSize = Math.max(1.1, object.footprint * 2.2);
  if (onTable) {
    addTable(room, {
      width: tableSize,
      depth: Math.max(0.65, object.footprint * 2.2),
      height: support,
      top: standard(0xffffff, { map: woodTexture("#7b5236", 5, 9), roughness: 0.45 }),
      legs: standard(0x3a2a1e, { roughness: 0.5 }),
    });
  }
  // Rug under the table.
  const rug = part(
    room,
    new THREE.PlaneGeometry(tableSize + 1.2, Math.max(1.9, object.footprint * 3)).rotateX(-Math.PI / 2),
    standard(0xffffff, { map: rugTexture("#c9b79a", "#7d5a44", "#8f3f2f"), roughness: 1 }),
    0,
    floor + 0.004,
    0
  );
  rug.rotation.y = Math.PI / 2;

  const opening = { x: bounds.x0 + width * 0.62, width: 1.7, height: 1.55, bottom: floor + 0.85 };
  addWindow(room, {
    ...opening,
    z: back,
    sky: skyTexture("day"),
    frame: standard(0xfbfbf8, { roughness: 0.4 }),
    curtains: standard(0xffffff, { map: foldsTexture("#d8cdbb"), roughness: 1, side: THREE.DoubleSide }),
  });
  addSofa(room, {
    x: bounds.x0 + 0.5,
    floor,
    z: Math.min(0.1, back + depth * 0.3),
    turn: Math.PI / 2,
    length: 2.1,
    fabric: standard(0x557a78, { roughness: 1 }),
    feet: standard(0x2a1d14),
  });
  addBookshelf(room, { x: bounds.x1 - 0.17, floor, z: back + 1.2, turn: -Math.PI / 2, seed: 9 });
  addPlant(room, { x: bounds.x1 - 0.45, floor, z: back + 0.4, height: 1.25, seed: 13 });
  addPicture(room, { x: bounds.x0 + width * 0.2, y: floor + 1.75, z: back, width: 0.7, height: 0.9, texture: artTexture(17, ["#efe8dc", "#c96f4a", "#2f5d62", "#e0b45f", "#1f2a33"]) });

  // Daylight through the window, from behind and above.
  const sun = new THREE.DirectionalLight(0xfff3e2, 1.3);
  sun.position.set(opening.x, opening.bottom + opening.height * 1.6, back - 1.5);
  sun.target.position.set(0, 0, 0);
  sun.userData.roomShadow = true;
  const fill = new THREE.HemisphereLight(0xf4f1ea, 0x8a6a4a, 0.35);
  return { lights: [sun, fill], bounds };
}

function buildEvening(room, object) {
  const support = object.largest <= 0.6 ? 0.75 : object.largest <= 1.2 ? 0.45 : 0;
  const floor = -support;
  const width = Math.max(5, object.footprint * 5);
  const depth = Math.max(4.4, object.footprint * 4.5);
  const height = Math.max(2.7, support + object.y * 2);
  const back = -Math.max(1.5, object.footprint * 1.5 + 0.9);
  const bounds = { x0: -width * 0.5, x1: width * 0.5, z0: back, z1: back + depth, y0: floor, y1: floor + height };
  addShell(room, bounds, {
    floor: standard(0xffffff, { map: woodTexture("#5a3a24", 23), roughness: 0.5 }),
    ceiling: standard(0x4a423a),
    wall: wallMaterial("#5b5246", 24, 0.03),
    skirting: standard(0x3a2c22, { roughness: 0.5 }),
  });
  if (support > 0) {
    const tableWidth = Math.max(1.2, object.footprint * 2.4);
    addTable(room, {
      width: tableWidth,
      depth: Math.max(0.85, object.footprint * 2.2),
      height: support,
      round: support > 0.6 && tableWidth < 1.4,
      top: standard(0xffffff, { map: woodTexture("#3f2617", 25, 9), roughness: 0.35 }),
      legs: standard(0x24160d, { roughness: 0.45 }),
    });
  }

  const lights = [];
  const opening = { x: bounds.x0 + width * 0.38, width: 1.5, height: 1.5, bottom: floor + 0.9 };
  addWindow(room, {
    ...opening,
    z: back,
    sky: skyTexture("dusk"),
    frame: standard(0x8c857a, { roughness: 0.5 }),
    curtains: standard(0xffffff, { map: foldsTexture("#6e2f2a"), roughness: 1, side: THREE.DoubleSide }),
  });
  const lampAt = addFloorLamp(room, { x: bounds.x0 + 0.55, floor, z: back + 0.7, height: 1.6 });
  const sideboard = addSideboard(room, { x: bounds.x1 - 0.24, floor, z: back + 1.4, turn: -Math.PI / 2, length: 1.6 });
  const tableLampAt = addTableLamp(room, { x: bounds.x1 - 0.26, floor: sideboard.top, z: back + 0.95 });
  addPicture(room, { x: bounds.x1 - 0.002, y: floor + 1.85, z: back + 1.6, turn: -Math.PI / 2, width: 0.8, height: 0.6, texture: artTexture(29, ["#2b2a33", "#c48a3f", "#7e3b2f", "#3e5a6b", "#d9c7a7"]) });
  addPlant(room, { x: bounds.x0 + width * 0.72, floor, z: back + 0.35, height: 1.0, seed: 31 });

  [[lampAt, 3.2], [tableLampAt, 1.4]].forEach(([at, intensity], index) => {
    const light = new THREE.PointLight(0xffa457, intensity, 0, 2);
    light.position.copy(at);
    // The floor lamp at the side casts the object's shadow across the table.
    if (index === 0) light.userData.roomShadow = true;
    lights.push(light);
  });
  // A warm pool over the table, from a pendant well above the object.
  const ceiling = height - support;
  const hang = Math.min(ceiling - 0.3, Math.max(1.3, object.y + 0.7));
  if (support > 0 && hang > object.y + 0.4) {
    const pendant = new THREE.SpotLight(0xffc27a, 4, 0, 0.75, 0.8, 2);
    pendant.position.set(0, hang, 0.05);
    pendant.target.position.set(0, 0, 0);
    lights.push(pendant);
    cylinder(room, 0.004, 0.004, ceiling - hang - 0.1, standard(0x111111), 0, hang + 0.1, 0.05, 6);
    addShade(room, { x: 0, y: hang + 0.06, z: 0.05, radius: 0.16, height: 0.14, color: 0xffa94d });
  }
  // Dusk from the window, faint and cool.
  const dusk = new THREE.DirectionalLight(0x7d95d1, 0.25);
  dusk.position.set(opening.x, opening.bottom + opening.height, back - 1);
  dusk.target.position.set(0, 0, 0);
  lights.push(dusk);
  return { lights, bounds };
}

function buildGallery(room, object) {
  const support = object.largest <= 0.5 ? 1.0 : object.largest <= 1.5 ? 0.6 : 0.15;
  const floor = -support;
  const width = Math.max(6, object.footprint * 6);
  const depth = Math.max(5.5, object.footprint * 5.5);
  const height = Math.max(3.3, support + object.y * 2.2);
  const back = -Math.max(2.2, object.footprint * 2 + 1);
  const bounds = { x0: -width * 0.5, x1: width * 0.5, z0: back, z1: back + depth, y0: floor, y1: floor + height };
  addShell(room, bounds, {
    floor: standard(0xffffff, { map: speckleTexture("#a9a7a2", 41, 0.05, 40), roughness: 0.35 }),
    ceiling: standard(0xf5f5f3),
    wall: wallMaterial("#f2f1ee", 42, 0.015),
    skirting: standard(0xdedcd8, { roughness: 0.6 }),
    floorTile: 3,
  });
  // The plinth: a white block under the object, a little wider.
  const plinthWidth = Math.max(0.32, object.footprint * 1.9);
  const plinth = block(room, plinthWidth, support, plinthWidth, standard(0xf7f7f5, { roughness: 0.6 }), 0, floor, 0);
  plinth.renderOrder = SUPPORT_ORDER;

  addPicture(room, { x: bounds.x0 + width * 0.25, y: floor + 1.9, z: back, width: 1.0, height: 1.25, texture: artTexture(51, ["#f1ede4", "#1d3557", "#e63946", "#a8dadc", "#457b9d"]) });
  addPicture(room, { x: bounds.x0 + width * 0.7, y: floor + 1.75, z: back, width: 0.75, height: 0.55, texture: artTexture(52, ["#ede6d6", "#6b705c", "#cb997e", "#3f4238", "#ddbea9"]) });
  addPicture(room, { x: bounds.x1, y: floor + 1.85, z: back + depth * 0.4, turn: -Math.PI / 2, width: 0.9, height: 1.1, texture: artTexture(53, ["#f4f1de", "#e07a5f", "#3d405b", "#81b29a", "#f2cc8f"]) });
  // A bench for visitors, in front of the pictures.
  const oak = standard(0xffffff, { map: woodTexture("#b48a5a", 55, 3), roughness: 0.5 });
  const steel = standard(0x2d2d2f, { metalness: 0.7, roughness: 0.35 });
  block(room, 1.5, 0.05, 0.42, oak, bounds.x0 + width * 0.3, floor + 0.4, back + depth * 0.55);
  [-1, 1].forEach((side) => block(room, 0.04, 0.4, 0.38, steel, bounds.x0 + width * 0.3 + side * 0.65, floor, back + depth * 0.55));

  // A ceiling track with spotlights; the one in front lights the object.
  const ceiling = floor + height;
  const trackZ = Math.min(1.4, depth * 0.3);
  block(room, width * 0.7, 0.035, 0.05, steel, 0, ceiling - 0.035, trackZ);
  const target = new THREE.Vector3(0, object.y * 0.5, 0);
  // From the left, so the object's shadow falls across the plinth.
  const spot = new THREE.Vector3(-Math.min(0.9, width * 0.15), ceiling - 0.12, trackZ);
  const heads = [spot, new THREE.Vector3(-width * 0.25, ceiling - 0.12, trackZ), new THREE.Vector3(width * 0.25, ceiling - 0.12, trackZ)];
  const aims = [target, new THREE.Vector3(bounds.x0 + width * 0.25, floor + 1.9, back), new THREE.Vector3(bounds.x0 + width * 0.7, floor + 1.75, back)];
  const lights = [];
  heads.forEach((head, index) => {
    const can = part(room, new THREE.CylinderGeometry(0.045, 0.04, 0.16, 20), steel, head.x, head.y, head.z);
    const direction = aims[index].clone().sub(head).normalize();
    can.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), direction);
    part(room, new THREE.CircleGeometry(0.036, 20), glowing(0xfff4e0), head.x + direction.x * 0.081, head.y + direction.y * 0.081, head.z + direction.z * 0.081)
      .lookAt(head.clone().addScaledVector(direction, 1));
    const distance = head.distanceTo(aims[index]);
    const spread = index === 0 ? Math.min(0.7, Math.atan((object.largest * 0.9 + 0.15) / distance)) : 0.35;
    const light = new THREE.SpotLight(0xfff1dc, index === 0 ? 16 : 5, 0, spread, 0.55, 2);
    light.position.copy(head);
    light.target.position.copy(aims[index]);
    if (index === 0) light.userData.roomShadow = true;
    lights.push(light);
  });
  return { lights, bounds };
}

// --- Parts of the newer rooms -------------------------------------------------

const SPINES = ["#7b2e2a", "#264653", "#2a9d8f", "#e9c46a", "#f4a261", "#3d405b", "#81b29a", "#f2cc8f", "#6d597a", "#b56576", "#ddd6c7"];

// A row of books standing on `y` from x0 to x1, at `z` (their middle).
function addBooks(parent, { x0, x1, y, z, depth, random, maxHeight = 0.3 }) {
  const spines = SPINES.map((color) => standard(color, { roughness: 0.75 }));
  let x = x0;
  while (x < x1 - 0.03) {
    const thick = 0.022 + random() * 0.035;
    const tall = Math.min(maxHeight, 0.18 + random() * 0.12);
    if (x + thick > x1) break;
    block(parent, thick, tall, depth * (0.7 + random() * 0.2), spines[Math.floor(random() * spines.length)], x + thick / 2, y, z);
    x += thick + 0.002;
  }
}

// Small things for shelves: a vase, a bowl, a framed photo.
function addOrnament(parent, { x, y, z, kind, random }) {
  const glaze = standard(["#b5523b", "#3f6e8c", "#d8cfb8", "#5b7553"][Math.floor(random() * 4)], { roughness: 0.3 });
  if (kind === 0) {
    const points = [[0, 0], [0.045, 0], [0.06, 0.06], [0.05, 0.14], [0.025, 0.2], [0.03, 0.22]].map(([r, h]) => new THREE.Vector2(r, h));
    part(parent, new THREE.LatheGeometry(points, 32), glaze, x, y, z);
  } else if (kind === 1) {
    const points = [[0, 0], [0.04, 0], [0.09, 0.04], [0.1, 0.07]].map(([r, h]) => new THREE.Vector2(r, h));
    const bowl = part(parent, new THREE.LatheGeometry(points, 32), glaze, x, y, z);
    bowl.material.side = THREE.DoubleSide;
  } else {
    const frame = new THREE.Group();
    frame.position.set(x, y, z);
    frame.rotation.x = -0.12;
    parent.add(frame);
    block(frame, 0.16, 0.2, 0.015, standard(0x2b2b2b), 0, 0, 0);
    part(frame, new THREE.PlaneGeometry(0.13, 0.17), standard(0xffffff, { map: artTexture(Math.floor(random() * 1000), ["#e8e2d4", "#8aa1b1", "#c47f5a", "#4f5d4a"]) }), 0, 0.1, 0.008);
  }
}

// A cork board with notes pinned on it, on the wall at `z`.
function addPinboard(parent, { x, y, z, width, height, random }) {
  const cork = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = "#b88a5a";
    g.fillRect(0, 0, w, h);
    for (let index = 0; index < 3000; index += 1) {
      g.fillStyle = random() > 0.5 ? "rgba(90,55,25,0.35)" : "rgba(230,200,150,0.3)";
      g.fillRect(random() * w, random() * h, 2, 2);
    }
  }, false);
  block(parent, width + 0.04, height + 0.04, 0.02, standard(0xd9cbb4), x, y - (height + 0.04) / 2, z + 0.01);
  part(parent, new THREE.PlaneGeometry(width, height), standard(0xffffff, { map: cork, roughness: 1 }), x, y, z + 0.021);
  const notes = ["#fff3a6", "#ffd1dc", "#cdeffd", "#ffffff", "#d7f5c8"];
  for (let index = 0; index < 7; index += 1) {
    const w = 0.08 + random() * 0.09;
    const h = 0.07 + random() * 0.1;
    const note = part(parent, new THREE.PlaneGeometry(w, h), standard(notes[index % notes.length], { roughness: 0.9 }),
      x + (random() - 0.5) * (width - w), y + (random() - 0.5) * (height - h), z + 0.023 + index * 0.0004);
    note.rotation.z = (random() - 0.5) * 0.25;
  }
}

// An architect's lamp standing at (x, top, z), its head over `target`.
// Returns the head's position.
function addDeskLamp(parent, { x, top, z, target }) {
  const metal = standard(0x2f3a40, { metalness: 0.6, roughness: 0.35 });
  cylinder(parent, 0.075, 0.08, 0.02, metal, x, top, z, 32);
  const shoulder = new THREE.Vector3(x, top + 0.04, z);
  const head = new THREE.Vector3(
    x + (target.x - x) * 0.55,
    Math.max(top + 0.42, target.y + 0.3),
    z + (target.z - z) * 0.55
  );
  const along = head.clone().sub(shoulder);
  const elbow = shoulder.clone().addScaledVector(along, 0.45).add(new THREE.Vector3(0, along.length() * 0.38, 0));
  [[shoulder, elbow], [elbow, head]].forEach(([from, to]) => {
    const arm = to.clone().sub(from);
    const rod = part(parent, new THREE.CylinderGeometry(0.008, 0.008, arm.length(), 8), metal, (from.x + to.x) / 2, (from.y + to.y) / 2, (from.z + to.z) / 2);
    rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), arm.normalize());
  });
  part(parent, new THREE.SphereGeometry(0.014, 12, 8), metal, elbow.x, elbow.y, elbow.z);
  const aim = target.clone().sub(head).normalize();
  const cone = part(parent, new THREE.CylinderGeometry(0.03, 0.075, 0.12, 32, 1, true), new THREE.MeshStandardMaterial({ color: 0x2f3a40, metalness: 0.6, roughness: 0.35, side: THREE.DoubleSide }), head.x, head.y, head.z);
  cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), aim);
  const bulb = head.clone().addScaledVector(aim, 0.03);
  part(parent, new THREE.SphereGeometry(0.025, 16, 12), glowing(new THREE.Color(0xffc98a).multiplyScalar(1.4)), bulb.x, bulb.y, bulb.z);
  return head;
}

// A glass box, seen from outside: faint, reflecting the room.
function glassMaterial() {
  return new THREE.MeshStandardMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.12,
    roughness: 0.03,
    metalness: 0.1,
    depthWrite: false,
  });
}

// A sky round the whole scene, inside a sphere: gradient and clouds.
// The sky round the terrace, by the time of day: [height, colour] stops
// from the zenith (0) down to the ground (1), the horizon at 0.5; clouds
// in `clouds`.
const SKIES = {
  morning: { stops: [[0, "#5d8fcb"], [0.4, "#a9c6e4"], [0.49, "#f6dcc0"], [0.5, "#f2e6d4"], [0.52, "#93a072"], [1, "#56643a"]], clouds: "255,236,214" },
  noon: { stops: [[0, "#4f86c6"], [0.42, "#9cc3e8"], [0.5, "#e6eef2"], [0.52, "#9aa77a"], [1, "#5d6b3f"]], clouds: "255,255,255" },
  dusk: { stops: [[0, "#141c3d"], [0.3, "#3a3f6e"], [0.44, "#a8607a"], [0.49, "#f0915a"], [0.5, "#f6b26b"], [0.52, "#3b3f2c"], [1, "#22261a"]], clouds: "214,128,118" },
};

function skyDome(parent, radius, time = "noon") {
  const sky = SKIES[time] || SKIES.noon;
  const texture = canvasTexture(1024, 512, (g, w, h) => {
    const random = seeded(71);
    const gradient = g.createLinearGradient(0, 0, 0, h);
    sky.stops.forEach(([stop, color]) => gradient.addColorStop(stop, color));
    g.fillStyle = gradient;
    g.fillRect(0, 0, w, h);
    for (let index = 0; index < 40; index += 1) {
      const x = random() * w;
      const y = h * (0.12 + random() * 0.3);
      const r = 14 + random() * 36;
      g.fillStyle = `rgba(${sky.clouds},${(0.35 + random() * 0.4) * (time === "dusk" ? 0.6 : 1)})`;
      for (let puff = 0; puff < 5; puff += 1) {
        g.beginPath();
        g.ellipse(x + puff * r * 0.7, y + (random() - 0.5) * r * 0.4, r, r * 0.55, 0, 0, Math.PI * 2);
        g.fill();
      }
    }
  }, false);
  const dome = part(parent, new THREE.SphereGeometry(radius, 48, 24), new THREE.MeshBasicMaterial({ map: texture, side: THREE.BackSide, toneMapped: false, depthWrite: false }));
  dome.receiveShadow = false;
  dome.renderOrder = -2000;
  return dome;
}

// --- The newer rooms ------------------------------------------------------------

function buildVitrine(room, object) {
  const support = object.largest <= 0.6 ? 0.95 : object.largest <= 1.5 ? 0.5 : 0.1;
  const floor = -support;
  const caseWidth = Math.max(0.28, object.x * 1.45 + 0.08);
  const caseDepth = Math.max(0.28, object.z * 1.45 + 0.08);
  const caseHeight = Math.max(0.28, object.y * 1.3 + 0.06);
  const width = Math.max(6, object.footprint * 6);
  const depth = Math.max(5.5, object.footprint * 5.5);
  const height = Math.max(3.2, support + caseHeight + 1.2);
  const back = -Math.max(2, object.footprint * 2 + 1);
  const bounds = { x0: -width * 0.5, x1: width * 0.5, z0: back, z1: back + depth, y0: floor, y1: floor + height };
  addShell(room, bounds, {
    floor: standard(0xffffff, { map: woodTexture("#4a3a2c", 61, 10), roughness: 0.45 }),
    ceiling: standard(0x1b1c1f),
    wall: wallMaterial("#34404d", 62, 0.03),
    skirting: standard(0x1f2328, { roughness: 0.6 }),
  });

  // The cabinet under the case, a linen top for the object.
  const charcoal = standard(0x25272a, { roughness: 0.5 });
  const linen = standard(0xffffff, { map: speckleTexture("#d8d0bf", 63, 0.05), roughness: 1 });
  const cabinet = part(room, new THREE.BoxGeometry(caseWidth + 0.08, support, caseDepth + 0.08), [charcoal, charcoal, linen, charcoal, charcoal, charcoal], 0, floor + support / 2, 0);
  cabinet.renderOrder = SUPPORT_ORDER;
  // A label on the front.
  const label = canvasTexture(256, 96, (g, w, h) => {
    g.fillStyle = "#e9e3d3";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#2b2b2b";
    [[16, 22, 150, 9], [16, 44, 210, 5], [16, 58, 190, 5], [16, 72, 120, 5]].forEach(([x, y, lw, lh]) => g.fillRect(x, y, lw, lh));
  }, false);
  part(room, new THREE.PlaneGeometry(0.16, 0.06), standard(0xffffff, { map: label, roughness: 0.8 }), 0, floor + support * 0.78, caseDepth / 2 + 0.041);

  // The glass, its posts and the lid with its light.
  const glass = part(room, new THREE.BoxGeometry(caseWidth, caseHeight, caseDepth), glassMaterial(), 0, caseHeight / 2, 0);
  glass.receiveShadow = false;
  const brass = standard(0x8a7350, { metalness: 0.8, roughness: 0.35 });
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => block(room, 0.012, caseHeight, 0.012, brass, sx * caseWidth / 2, 0, sz * caseDepth / 2));
  block(room, caseWidth + 0.04, 0.045, caseDepth + 0.04, charcoal, 0, caseHeight, 0);
  part(room, new THREE.PlaneGeometry(caseWidth * 0.7, 0.012).rotateX(Math.PI / 2), glowing(0xfff3dc), 0, caseHeight - 0.001, caseDepth * 0.25);
  const lights = [];
  const led = new THREE.SpotLight(0xfff1dc, 2.4 * caseHeight * caseHeight, 0, 1.0, 0.7, 2);
  led.position.set(0, caseHeight - 0.01, caseDepth * 0.25);
  led.target.position.set(0, 0, 0);
  lights.push(led);

  // Wall cases along the back, a few pots in them.
  const random = seeded(64);
  [-1, 1].forEach((side) => {
    const x = side * Math.min(width * 0.3, 1.6);
    const wallCase = new THREE.Group();
    wallCase.position.set(x, floor, back + 0.3);
    room.add(wallCase);
    block(wallCase, 1.2, 0.8, 0.55, charcoal, 0, 0, 0);
    block(wallCase, 1.2, 0.06, 0.55, charcoal, 0, 1.9, 0);
    part(wallCase, new THREE.PlaneGeometry(1.18, 1.1), standard(0xffffff, { map: speckleTexture("#d8d0bf", 65, 0.05) }), 0, 1.35, -0.27);
    const front = part(wallCase, new THREE.BoxGeometry(1.2, 1.1, 0.55), glassMaterial(), 0, 1.35, 0);
    front.receiveShadow = false;
    for (let index = 0; index < 3; index += 1) addOrnament(wallCase, { x: -0.38 + index * 0.38, y: 0.8, z: -0.02, kind: index % 2, random });
    part(wallCase, new THREE.PlaneGeometry(1.0, 0.01).rotateX(Math.PI / 2), glowing(0xfff3dc), 0, 1.899, 0.1);
    const glow = new THREE.PointLight(0xfff1dc, 0.6, 0, 2);
    glow.position.set(x, floor + 1.8, back + 0.35);
    lights.push(glow);
  });

  // A ceiling spot on the case, faint.
  const spot = new THREE.SpotLight(0xfff1dc, 7, 0, 0.35, 0.6, 2);
  spot.position.set(-1.1, floor + height - 0.1, 1.4);
  spot.target.position.set(0, caseHeight * 0.5, 0);
  spot.userData.roomShadow = true;
  lights.push(spot);
  return { lights, bounds };
}

function buildShelf(room, object) {
  const fits = object.largest <= 0.7;
  const support = fits ? 1.15 : 0;
  const floor = -support;
  const width = Math.max(4.6, object.footprint * 5);
  const depth = Math.max(4.2, object.footprint * 4.5);
  const height = Math.max(2.7, support + object.y * 2);
  const random = seeded(81);
  const wood = standard(0xffffff, { map: woodTexture("#c9a77c", 82, 6), roughness: 0.55 });
  let back;
  if (fits) {
    // The wall unit: three columns, the middle one round the object.
    const cell = { width: Math.max(0.5, object.x * 1.5 + 0.16), height: Math.max(0.3, object.y + 0.12), depth: Math.max(0.32, object.z * 1.5 + 0.08) };
    const side = 0.75;
    const unitWidth = cell.width + side * 2 + 0.08;
    back = -cell.depth / 2 - 0.012;
    const board = 0.025;
    const top = floor + Math.max(2.1, support + cell.height + 0.5);
    // Uprights.
    [-unitWidth / 2, -cell.width / 2 - 0.0125, cell.width / 2 + 0.0125, unitWidth / 2].forEach((x) => {
      block(room, board, top - floor, cell.depth, wood, x, floor, 0);
    });
    part(room, new THREE.PlaneGeometry(unitWidth, top - floor), standard(0xffffff, { map: woodTexture("#b8946a", 83, 6), roughness: 0.7 }), 0, (top + floor) / 2, back + 0.006);
    // Boards: the object's at 0, one over it, others every 36 cm.
    const levels = new Set([0, cell.height + board]);
    for (let y = cell.height + board + 0.38; y < top - floor - support - 0.1; y += 0.38) levels.add(y);
    for (let y = -0.38; y > floor + 0.1; y -= 0.38) levels.add(y);
    levels.add(floor + 0.06);
    levels.add(top - board);
    [...levels].sort((a, b) => a - b).forEach((y) => {
      const shelf = block(room, unitWidth, board, cell.depth, wood, 0, y - board, 0);
      if (y === 0) shelf.renderOrder = SUPPORT_ORDER;
    });
    // Fill the side columns: books, now and then an ornament.
    const sorted = [...levels].sort((a, b) => a - b);
    sorted.forEach((y, index) => {
      const next = sorted[index + 1];
      if (next === undefined) return;
      const gap = next - y - board;
      [-1, 1].forEach((sideSign) => {
        const x0 = sideSign < 0 ? -unitWidth / 2 + 0.03 : cell.width / 2 + 0.04;
        const x1 = x0 + side - 0.04;
        if (y < 0 || y > cell.height) {
          if (random() > 0.35) addBooks(room, { x0, x1: x1 - (random() > 0.5 ? 0.25 : 0), y, z: -0.01, depth: cell.depth * 0.8, random, maxHeight: gap - 0.02 });
          if (random() > 0.5 && gap > 0.24) addOrnament(room, { x: x1 - 0.12, y, z: 0, kind: Math.floor(random() * 3), random });
        } else if (y === 0) {
          addBooks(room, { x0, x1: x0 + 0.3, y, z: -0.01, depth: cell.depth * 0.8, random, maxHeight: gap - 0.02 });
          addOrnament(room, { x: x1 - 0.15, y, z: 0, kind: 2, random });
        }
      });
    });
    // A light strip under the board over the object.
    part(room, new THREE.PlaneGeometry(cell.width * 0.8, 0.012).rotateX(Math.PI / 2), glowing(0xffe2b8), 0, cell.height - 0.001, cell.depth * 0.3);
  } else {
    back = -Math.max(1.2, object.z * 0.5 + 0.6);
    addBookshelf(room, { x: -0.6, floor, z: back + 0.17, turn: 0, seed: 84 });
    addBookshelf(room, { x: 0.6, floor, z: back + 0.17, turn: 0, seed: 85 });
  }
  const bounds = { x0: -width * 0.5, x1: width * 0.5, z0: back, z1: back + depth, y0: floor, y1: floor + height };
  addShell(room, bounds, {
    floor: standard(0xffffff, { map: woodTexture("#a77b52", 86), roughness: 0.55 }),
    ceiling: standard(0xf4f2ee),
    wall: wallMaterial("#cfd6c6", 87, 0.025),
    skirting: standard(0xf2f0ea, { roughness: 0.5 }),
  });

  // Daylight from a window on the left wall.
  const windowGroup = new THREE.Group();
  windowGroup.position.set(bounds.x0, 0, back + depth * 0.45);
  windowGroup.rotation.y = Math.PI / 2;
  room.add(windowGroup);
  addWindow(windowGroup, { x: 0, z: 0, bottom: floor + 0.85, width: 1.4, height: 1.5, sky: skyTexture("day"), frame: standard(0xfbfbf8, { roughness: 0.4 }), curtains: standard(0xffffff, { map: foldsTexture("#e3d9c7"), roughness: 1, side: THREE.DoubleSide }) });
  addPlant(room, { x: bounds.x0 + 0.45, floor, z: back + 0.45, height: 1.1, seed: 88 });
  addSofa(room, { x: bounds.x1 - 0.5, floor, z: back + depth * 0.55, turn: -Math.PI / 2, length: 1.9, fabric: standard(0x9a6b4f, { roughness: 1 }), feet: standard(0x2a1d14) });

  const lights = [];
  const sun = new THREE.DirectionalLight(0xfff4e6, 1.1);
  sun.position.set(bounds.x0 - 1.5, floor + 2.6, back + depth * 0.45);
  sun.target.position.set(0, 0, 0);
  sun.userData.roomShadow = true;
  lights.push(sun);
  if (fits) {
    const strip = new THREE.PointLight(0xffd9a8, 1.2 * Math.max(0.3, object.y + 0.12) ** 2, 0, 2);
    strip.position.set(0, Math.max(0.3, object.y + 0.12) - 0.02, 0.05);
    lights.push(strip);
  }
  lights.push(new THREE.HemisphereLight(0xf4f1ea, 0x8a6a4a, 0.3));
  return { lights, bounds };
}

function buildDesk(room, object) {
  const support = object.largest <= 0.6 ? 0.75 : object.largest <= 1.2 ? 0.45 : 0;
  const floor = -support;
  const width = Math.max(4.4, object.footprint * 5);
  const depth = Math.max(4, object.footprint * 4.5);
  const height = Math.max(2.7, support + object.y * 2);
  const deskWidth = Math.max(1.5, object.footprint * 3.2);
  const deskDepth = Math.max(0.75, object.footprint * 2);
  const deskZ = -deskDepth * 0.12;
  const back = deskZ - deskDepth / 2 - 0.03;
  const bounds = { x0: -width * 0.55, x1: width * 0.45, z0: back, z1: back + depth, y0: floor, y1: floor + height };
  addShell(room, bounds, {
    floor: standard(0xffffff, { map: woodTexture("#9c7650", 91), roughness: 0.55 }),
    ceiling: standard(0xf3f1ec),
    wall: wallMaterial("#b7c3c8", 92, 0.025),
    skirting: standard(0xf2f0ea, { roughness: 0.5 }),
  });
  const random = seeded(93);
  const top = 0;
  const lights = [];
  if (support > 0) {
    addTable(room, {
      width: deskWidth,
      depth: deskDepth,
      height: support,
      z: deskZ,
      thickness: 0.03,
      top: standard(0xffffff, { map: woodTexture("#d9c3a0", 94, 9), roughness: 0.5 }),
      legs: standard(0x2b2f33, { metalness: 0.5, roughness: 0.4 }),
    });
    const left = -deskWidth / 2;
    const right = deskWidth / 2;
    const target = new THREE.Vector3(0, object.y * 0.5, 0);
    const head = addDeskLamp(room, { x: left + 0.18, top, z: back + 0.15, target });
    const lamp = new THREE.SpotLight(0xffc98a, 3.2 * head.distanceTo(target) ** 2, 0, 0.7, 0.6, 2);
    lamp.position.copy(head);
    lamp.target.position.copy(target);
    lamp.userData.roomShadow = true;
    lights.push(lamp);
    // A closed laptop, books, a mug, a notebook.
    const laptopX = right - 0.32;
    if (laptopX - 0.17 > object.x / 2 + 0.05) {
      block(room, 0.32, 0.018, 0.22, standard(0xb8bcc2, { metalness: 0.7, roughness: 0.35 }), laptopX, top, deskZ - 0.05).rotation.y = -0.15;
    }
    const stackX = right - 0.18;
    [0.035, 0.03, 0.045].forEach((thick, index) => {
      const book = block(room, 0.22 - index * 0.02, thick, 0.16, standard(SPINES[(index * 3) % SPINES.length], { roughness: 0.75 }), stackX, top + [0, 0.035, 0.065][index], back + 0.14);
      book.rotation.y = (random() - 0.5) * 0.3;
    });
    const mugX = left + 0.42;
    if (mugX + 0.05 < -object.x / 2 - 0.03) {
      const mug = part(room, new THREE.CylinderGeometry(0.04, 0.038, 0.095, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0xe8e4dc, roughness: 0.3, side: THREE.DoubleSide }), mugX, top + 0.0475, deskZ + deskDepth * 0.28);
      mug.castShadow = false;
      part(room, new THREE.TorusGeometry(0.025, 0.006, 8, 16), standard(0xe8e4dc, { roughness: 0.3 }), mugX + 0.045, top + 0.05, deskZ + deskDepth * 0.28).rotation.y = Math.PI / 2;
    }
    block(room, 0.15, 0.012, 0.21, standard(0x2f4b6e, { roughness: 0.8 }), right - 0.55, top, deskZ + deskDepth * 0.28).rotation.y = 0.2;
    // Above the desk: a cork board and a shelf.
    addPinboard(room, { x: left + deskWidth * 0.3, y: top + 0.75, z: back, width: 0.7, height: 0.5, random });
    block(room, 0.8, 0.025, 0.22, standard(0xffffff, { map: woodTexture("#d9c3a0", 95, 3) }), right - 0.45, top + 0.75, back + 0.11);
    addBooks(room, { x0: right - 0.8, x1: right - 0.35, y: top + 0.775, z: back + 0.1, depth: 0.18, random });
    addOrnament(room, { x: right - 0.18, y: top + 0.775, z: back + 0.1, kind: 0, random });
  }
  // A window on the right wall, late afternoon.
  const windowGroup = new THREE.Group();
  windowGroup.position.set(bounds.x1, 0, back + depth * 0.4);
  windowGroup.rotation.y = -Math.PI / 2;
  room.add(windowGroup);
  addWindow(windowGroup, { x: 0, z: 0, bottom: floor + 0.9, width: 1.3, height: 1.45, sky: skyTexture("day"), frame: standard(0xfbfbf8, { roughness: 0.4 }) });
  addPlant(room, { x: bounds.x1 - 0.4, floor, z: back + 0.4, height: 1.2, seed: 96 });
  addBookshelf(room, { x: bounds.x0 + 0.17, floor, z: back + depth * 0.5, turn: Math.PI / 2, seed: 97 });
  const sun = new THREE.DirectionalLight(0xffe2bd, 0.9);
  sun.position.set(bounds.x1 + 2, floor + 2.4, back + depth * 0.4);
  sun.target.position.set(0, 0, 0);
  lights.push(sun, new THREE.HemisphereLight(0xeef2f4, 0x7a6248, 0.3));
  return { lights, bounds };
}

// The terrace's sun and sky light by the time of day.
const TERRACE_LIGHT = {
  morning: { sun: [0xffdcb0, 1.7, [7, 3.6, 5]], sky: [0xcfdcec, 0x6f7a4a, 0.6] },
  noon: { sun: [0xfff0d8, 2.0, [-6, 9, 6]], sky: [0xbfd8f2, 0x6f7a4a, 0.7] },
  dusk: { sun: [0xff8a4a, 1.3, [-9, 1.6, 3]], sky: [0x5a6496, 0x2e2a22, 0.4] },
};

function buildTerrace(room, object) {
  const time = TERRACE_LIGHT[roomOptions.time] ? roomOptions.time : "noon";
  const support = object.largest <= 0.6 ? 0.74 : object.largest <= 1.2 ? 0.45 : 0;
  const floor = -support;
  const deckWidth = Math.max(6, object.footprint * 6);
  const deckDepth = Math.max(4.5, object.footprint * 4.5);
  const back = -Math.max(1.6, object.footprint * 1.5 + 1);
  const random = seeded(101);
  // The deck, its edge, the garden round it.
  const deck = part(room, tiled(new THREE.PlaneGeometry(deckWidth, deckDepth), deckWidth / 1.6, deckDepth / 1.6).rotateX(-Math.PI / 2), standard(0xffffff, { map: woodTexture("#9b7350", 102), roughness: 0.7 }), 0, floor, back + deckDepth / 2);
  if (support === 0) deck.renderOrder = SUPPORT_ORDER;
  const edge = standard(0x6e5038, { roughness: 0.8 });
  block(room, deckWidth, 0.18, 0.04, edge, 0, floor - 0.18, back + deckDepth);
  [-1, 1].forEach((side) => block(room, 0.04, 0.18, deckDepth, edge, side * deckWidth / 2, floor - 0.18, back + deckDepth / 2));
  const radius = Math.max(60, object.footprint * 40);
  const grass = part(room, new THREE.CircleGeometry(radius, 64).rotateX(-Math.PI / 2), standard(0xffffff, { map: speckleTexture("#6f8a45", 103, 0.08, 40), roughness: 1 }), 0, floor - 0.18, 0);
  grass.material.map.repeat.set(radius / 2, radius / 2);
  skyDome(room, radius * 1.05, time);
  // Trees round the garden.
  const trunk = standard(0x5b4632);
  const crowns = [standard(0x3f6a33, { flatShading: true }), standard(0x4f7a3a, { flatShading: true }), standard(0x557f3c, { flatShading: true })];
  for (let index = 0; index < 34; index += 1) {
    const angle = random() * Math.PI * 2;
    const distance = 9 + random() * (radius * 0.5);
    const x = Math.cos(angle) * distance;
    const z = Math.sin(angle) * distance;
    if (z < back - 0.5 && Math.abs(x) < deckWidth) continue;
    const tall = 3 + random() * 5;
    cylinder(room, 0.12, 0.18, tall * 0.45, trunk, x, floor - 0.18, z, 8);
    part(room, new THREE.IcosahedronGeometry(tall * 0.35, 1), crowns[index % 3], x, floor - 0.18 + tall * 0.7, z);
  }
  // The house: a facade with a glazed door and a window.
  const facadeHeight = 3.4;
  const facade = part(room, tiled(new THREE.PlaneGeometry(deckWidth + 2, facadeHeight + 0.18), (deckWidth + 2) / 1.2, facadeHeight / 1.2), wallMaterial("#e8dcc8", 104, 0.03), 0, floor - 0.18 + (facadeHeight + 0.18) / 2, back);
  facade.receiveShadow = true;
  // At dusk the house's lights are on.
  const darkGlass = time === "dusk" ? glowing(0xf0b46a) : standard(0x2a3542, { roughness: 0.08, metalness: 0.4 });
  const frame = standard(0x3b3b3b, { roughness: 0.5 });
  [[-deckWidth * 0.22, 0.9, 1.0, 2.2], [deckWidth * 0.25, 1.4, 1.3, 1.2]].forEach(([x, w, bottomOffset, h]) => {
    const bottom = floor + (bottomOffset === 1.0 ? 0 : 0.9);
    part(room, new THREE.PlaneGeometry(w + 0.1, h + 0.1), frame, x, bottom + h / 2, back + 0.003);
    part(room, new THREE.PlaneGeometry(w, h), darkGlass, x, bottom + h / 2, back + 0.006);
  });
  // A railing on the open sides.
  const rail = standard(0x7a5a3e, { roughness: 0.7 });
  const railHeight = 0.95;
  [[-1, 0], [1, 0]].forEach(([side]) => {
    const x = side * (deckWidth / 2 - 0.04);
    for (let z = back + 0.6; z <= back + deckDepth; z += 1.0) block(room, 0.06, railHeight, 0.06, rail, x, floor, z);
    block(room, 0.07, 0.05, deckDepth - 0.4, rail, x, floor + railHeight, back + deckDepth / 2 + 0.2);
    block(room, 0.03, 0.03, deckDepth - 0.4, rail, x, floor + railHeight * 0.5, back + deckDepth / 2 + 0.2);
  });
  // The table (round, metal), plants in pots, a bench by the wall.
  if (support > 0) {
    addTable(room, {
      width: Math.max(0.8, object.footprint * 2.4),
      depth: Math.max(0.8, object.footprint * 2.4),
      height: support,
      round: true,
      top: standard(0xffffff, { map: woodTexture("#b58a5c", 105, 9), roughness: 0.6 }),
      legs: standard(0x2d3033, { metalness: 0.6, roughness: 0.4 }),
    });
  }
  addPlant(room, { x: -deckWidth / 2 + 0.5, floor, z: back + 0.45, height: 1.3, seed: 106 });
  addPlant(room, { x: deckWidth / 2 - 0.5, floor, z: back + 0.45, height: 1.0, seed: 107 });
  addSofa(room, { x: deckWidth * 0.02, floor, z: back + 0.5, turn: 0, length: 1.7, fabric: standard(0xd9d2c3, { roughness: 1 }), feet: standard(0x2a1d14) });

  const { sun: [sunColor, sunIntensity, sunAt], sky: [skyColor, groundColor, skyIntensity] } = TERRACE_LIGHT[time];
  const sun = new THREE.DirectionalLight(sunColor, sunIntensity);
  sun.position.set(...sunAt);
  sun.target.position.set(0, 0, 0);
  sun.userData.roomShadow = true;
  const sky = new THREE.HemisphereLight(skyColor, groundColor, skyIntensity);
  const bounds = { x0: -radius, x1: radius, z0: -radius, z1: radius, y0: floor - 0.2, y1: radius };
  return { lights: [sun, sky], bounds };
}

const BUILDERS = {
  studio: buildStudio,
  livingroom: buildLivingRoom,
  evening: buildEvening,
  gallery: buildGallery,
  vitrine: buildVitrine,
  shelf: buildShelf,
  desk: buildDesk,
  terrace: buildTerrace,
};

// --- Environment maps -------------------------------------------------------

// A simplified copy of each room, in metres round the object: coloured
// walls and the bright things (window, softboxes, lamps).
const ENVIRONMENTS = {
  studio: {
    box: [8, 4, 7],
    floor: -0.78,
    colors: { wall: 0x1e1e20, floor: 0x3a3a3c, ceiling: 0x161617 },
    extra: [{ size: [2.4, 1.6], at: [0, 0.6, -1.1], face: [0, 0, 1], color: 0xb9b9b6, strength: 1 }],
    panels: [
      { size: [0.9, 1.2], at: [-1.6, 1.1, 1.5], color: 0xffffff, strength: 9 },
      { size: [0.7, 1.0], at: [1.7, 0.8, 1.1], color: 0xffffff, strength: 6 },
      { size: [0.4, 1.3], at: [-1.0, 2.0, -1.8], color: 0xffffff, strength: 6 },
    ],
  },
  livingroom: {
    box: [5.2, 2.75, 4.6],
    floor: -0.45,
    colors: { wall: 0xd9d0c2, floor: 0x8f6a48, ceiling: 0xefebe4 },
    panels: [
      { size: [1.7, 1.5], at: [0.7, 1.15, -1.95], color: 0xdbe9f7, strength: 5 },
      { size: [1.8, 0.8], at: [-2.0, -0.1, 0.4], color: 0x557a78, strength: 0.5 },
    ],
  },
  evening: {
    box: [5, 2.7, 4.4],
    floor: -0.75,
    colors: { wall: 0x2d2720, floor: 0x24180f, ceiling: 0x2a251f },
    panels: [
      { size: [0.4, 0.3], at: [-1.95, 0.7, -0.8], color: 0xffa457, strength: 14 },
      { size: [0.3, 0.2], at: [2.2, 0.5, -0.55], color: 0xffa457, strength: 10 },
      { size: [0.3, 0.12], at: [0, 1.35, 0.05], color: 0xffb46b, strength: 12 },
      { size: [1.5, 1.5], at: [-0.6, 0.9, -1.48], color: 0x34416a, strength: 1.2 },
    ],
  },
  gallery: {
    box: [6, 3.3, 5.5],
    floor: -1.0,
    colors: { wall: 0xe3e1dc, floor: 0x9b9893, ceiling: 0xeeeeec },
    panels: [
      { size: [0.12, 0.12], at: [0.25, 2.15, 1.4], color: 0xfff1dc, strength: 40 },
      { size: [0.12, 0.12], at: [-1.5, 2.15, 1.4], color: 0xfff1dc, strength: 30 },
      { size: [0.12, 0.12], at: [1.5, 2.15, 1.4], color: 0xfff1dc, strength: 30 },
      { size: [5.5, 0.6], at: [0, 2.28, -0.5], color: 0xffffff, strength: 1.4 },
    ],
  },
  vitrine: {
    box: [6, 3.2, 5.5],
    floor: -0.95,
    colors: { wall: 0x252c35, floor: 0x2e251c, ceiling: 0x141518 },
    panels: [
      { size: [0.3, 0.02], at: [0, 0.3, 0.05], color: 0xfff3dc, strength: 30 },
      { size: [1.0, 0.03], at: [-1.6, 0.9, -1.7], color: 0xfff3dc, strength: 12 },
      { size: [1.0, 0.03], at: [1.6, 0.9, -1.7], color: 0xfff3dc, strength: 12 },
      { size: [0.1, 0.1], at: [0.4, 2.1, 1.4], color: 0xfff1dc, strength: 30 },
    ],
  },
  shelf: {
    box: [4.6, 2.7, 4.2],
    floor: -1.15,
    colors: { wall: 0xc8cfbf, floor: 0x8a6646, ceiling: 0xeeece7 },
    extra: [{ size: [2.2, 2.0], at: [0, -0.1, -0.2], face: [0, 0, 1], color: 0xa7855e, strength: 1 }],
    panels: [
      { size: [1.4, 1.5], at: [-2.25, 0.45, 0.2], color: 0xdbe9f7, strength: 5 },
      { size: [0.4, 0.02], at: [0, 0.3, 0.05], color: 0xffe2b8, strength: 10 },
    ],
  },
  desk: {
    box: [4.4, 2.7, 4],
    floor: -0.75,
    colors: { wall: 0xaeb9bd, floor: 0x86663f, ceiling: 0xefede8 },
    panels: [
      { size: [1.3, 1.45], at: [1.95, 0.85, 0.6], color: 0xffeacc, strength: 5 },
      { size: [0.06, 0.06], at: [-0.4, 0.45, -0.25], color: 0xffc98a, strength: 60 },
    ],
  },
  terrace: {
    box: [60, 30, 60],
    floor: -0.74,
    colors: { wall: 0xcfe0ee, floor: 0x6c7a45, ceiling: 0x86b2e4 },
    extra: [{ size: [8, 3.6], at: [0, 0.9, -2.2], face: [0, 0, 1], color: 0xe8dcc8, strength: 1.2 }],
    panels: [
      { size: [1.5, 1.5], at: [-12, 18, 12], color: 0xfff3dc, strength: 80 },
    ],
    times: {
      morning: {
        colors: { wall: 0xe9dccb, floor: 0x5f6b3d, ceiling: 0x8fb0da },
        panels: [{ size: [1.6, 1.6], at: [16, 8, 11], color: 0xffdcb0, strength: 70 }],
      },
      dusk: {
        colors: { wall: 0x8a5a5a, floor: 0x2b2a1e, ceiling: 0x2c335e },
        extra: [
          { size: [8, 3.6], at: [0, 0.9, -2.2], face: [0, 0, 1], color: 0x9c8a78, strength: 0.6 },
          { size: [60, 4], at: [0, 1, -29], face: [0, 0, 1], color: 0xf0915a, strength: 1.4 },
        ],
        panels: [{ size: [2, 1.2], at: [-25, 3, 8], color: 0xff8a4a, strength: 30 }],
      },
    },
  },
};

// A room's environment at the time of day set (only the terrace has one).
function environmentSpec(preset) {
  const spec = ENVIRONMENTS[preset];
  return spec ? { ...spec, ...(spec.times?.[roomOptions.time] || {}) } : null;
}

// Per renderer: a texture belongs to the one that made it.
const environmentCache = new WeakMap();

function environmentScene(spec) {
  const scene = new THREE.Scene();
  const [w, h, d] = spec.box;
  const color = (hex, strength = 1) => new THREE.Color(hex).multiplyScalar(strength);
  // BoxGeometry's faces: +x, -x, +y (ceiling), -y (floor), +z, -z.
  const faces = [spec.colors.wall, spec.colors.wall, spec.colors.ceiling, spec.colors.floor, spec.colors.wall, spec.colors.wall]
    .map((hex) => new THREE.MeshBasicMaterial({ color: color(hex), side: THREE.BackSide }));
  const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), faces);
  box.position.y = spec.floor + h / 2;
  scene.add(box);
  [...(spec.extra || []), ...spec.panels].forEach((panel) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(panel.size[0], panel.size[1]),
      new THREE.MeshBasicMaterial({ color: color(panel.color, panel.strength), side: THREE.DoubleSide })
    );
    mesh.position.set(...panel.at);
    if (panel.face) mesh.lookAt(mesh.position.clone().add(new THREE.Vector3(...panel.face)));
    else mesh.lookAt(0, 0, 0);
    scene.add(mesh);
  });
  return scene;
}

// Made once a room and kept (as the viewer's own environment presets).
function roomEnvironment(preset) {
  const renderer = core.renderer;
  const spec = environmentSpec(preset);
  if (!renderer || !spec) return null;
  if (!environmentCache.has(renderer)) environmentCache.set(renderer, new Map());
  const cache = environmentCache.get(renderer);
  const key = spec.times ? `${preset}:${roomOptions.time}` : preset;
  if (cache.has(key)) return cache.get(key);
  let texture = null;
  const PMREMGenerator = isWebGPU() ? core.threeWebGPU?.PMREMGenerator : THREE.PMREMGenerator;
  const scene = environmentScene(spec);
  let pmrem = null;
  try {
    pmrem = new PMREMGenerator(renderer);
    texture = pmrem.fromScene(scene, 0.035).texture;
  } catch (error) {
    console.warn("Room: environment map failed", error);
    texture = null;
  } finally {
    pmrem?.dispose?.();
    scene.traverse((object) => {
      object.geometry?.dispose?.();
      (Array.isArray(object.material) ? object.material : [object.material]).forEach((material) => material?.dispose?.());
    });
  }
  cache.set(key, texture);
  return texture;
}

// --- Size and placement ---------------------------------------------------------

// Metres per scene unit. An unknown unit that makes the object too big for
// a room (models made in cm or mm, exported as they are) is taken as the
// one that makes it fit.
function metresPerUnit(size) {
  const unit = window.Viewer?.resolveModelUnit?.() || { meters: 1, source: "default" };
  let meters = Number(unit.meters) > 0 ? Number(unit.meters) : 1;
  const largest = Math.max(size.x, size.y, size.z);
  if ((unit.source === "default" || unit.source === "config") && largest * meters > 3) {
    const guess = [0.01, 0.001].find((candidate) => largest * candidate <= 3 && largest * candidate >= 0.02);
    if (guess) meters = guess;
  }
  return meters;
}

// --- The user's settings ------------------------------------------------------

// brightness: 0.25-2, the room's lights and environment together;
// wallColor: "#rrggbb", or null for each room's own; surface: what the
// object stands on (ROOM_SURFACES), or null for each room's own; time: the
// terrace's time of day (ROOM_TIMES); shadows: the object casts its shadow
// on the room, from the room's main light.
export const DEFAULT_ROOM_OPTIONS = Object.freeze({ brightness: 1, wallColor: null, surface: null, time: "noon", shadows: true });
const roomOptions = { ...DEFAULT_ROOM_OPTIONS };
const liveRooms = new Set();
// Called when an option changes what a room is built from (the time of
// day): ground.js builds the room shown again.
let rebuildRoom = null;
export function onRoomRebuild(callback) {
  rebuildRoom = callback;
}

export function normalizeRoomOptions(value) {
  if (!value || typeof value !== "object") return null;
  const options = {};
  const brightness = Number(value.brightness);
  if (Number.isFinite(brightness)) options.brightness = Math.min(2, Math.max(0.25, brightness));
  if (value.wallColor === null || value.wallColor === "") options.wallColor = null;
  else if (typeof value.wallColor === "string" && /^#[0-9a-f]{6}$/i.test(value.wallColor.trim())) options.wallColor = value.wallColor.trim().toLowerCase();
  if (value.surface === null || value.surface === "") options.surface = null;
  else if (ROOM_SURFACES.includes(value.surface)) options.surface = value.surface;
  if (ROOM_TIMES.includes(value.time)) options.time = value.time;
  if (typeof value.shadows === "boolean") options.shadows = value.shadows;
  return options;
}

export function getRoomOptions() {
  return { ...roomOptions };
}

// Only what differs from the defaults (a manifest's `viewer.room`), or null.
export function changedRoomOptions() {
  const changed = {};
  Object.keys(DEFAULT_ROOM_OPTIONS).forEach((key) => {
    if (roomOptions[key] !== DEFAULT_ROOM_OPTIONS[key]) changed[key] = roomOptions[key];
  });
  return Object.keys(changed).length ? changed : null;
}

// Applies to the room shown (at once) and the ones built later.
export function setRoomOptions(value) {
  const options = normalizeRoomOptions(value);
  if (!options) return getRoomOptions();
  const timeChanged = options.time !== undefined && options.time !== roomOptions.time;
  Object.assign(roomOptions, options);
  liveRooms.forEach((room) => room.refresh());
  if (timeChanged && [...liveRooms].some((room) => roomHasTime(room.preset))) rebuildRoom?.();
  return getRoomOptions();
}

export function resetRoomOptions() {
  return setRoomOptions({ ...DEFAULT_ROOM_OPTIONS });
}

// Builds the room for the object of `size` (scene units) standing at
// `center` on the ground's floor (the ground group's origin). Returns its
// group (to add to the ground), apply() to light the scene for it and
// dispose(), which puts back what apply() changed.
export function buildRoom(preset, size, center) {
  const builder = BUILDERS[preset];
  if (!builder) return null;
  const meters = metresPerUnit(size);
  const object = {
    x: size.x * meters,
    y: size.y * meters,
    z: size.z * meters,
    largest: Math.max(size.x, size.y, size.z) * meters,
    footprint: Math.max(size.x, size.z) * meters,
  };
  const group = new THREE.Group();
  group.name = `room-${preset}`;
  group.userData.isGround = true;
  group.userData.noClipping = true;
  group.position.set(center.x, 0, center.z);
  group.scale.setScalar(1 / meters);
  const { lights, bounds } = builder(group, object);
  // Lights fall off with the distance in scene units: their intensity
  // (candela at a metre) goes with the unit's square.
  lights.forEach((light) => {
    if (light.isPointLight || light.isSpotLight) light.intensity /= meters * meters;
    light.userData.roomIntensity = light.intensity;
    light.castShadow = false;
    group.add(light);
    if (light.target) group.add(light.target);
  });

  const look = lookOf(preset);
  const walls = new Set();
  // What the object stands on (not the studio's sweep, a wall): its own
  // material, kept for when the user's surface goes.
  const supports = [];
  group.traverse((object) => {
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    materials.forEach((material) => {
      if (material?.userData?.roomWall) walls.add(material);
    });
    if (!object.isMesh) return;
    // The object's shadow lies on what it stands on only: the room's
    // furniture casts none, so its shadow would reach the floor through
    // the table.
    object.receiveShadow = object.renderOrder === SUPPORT_ORDER;
    if (object.renderOrder === SUPPORT_ORDER && !materials.some((material) => material?.userData?.roomWall)) {
      supports.push({ mesh: object, own: object.material });
    }
  });
  let surface = { kind: null, material: null };
  const disposeSurface = (material) => {
    material?.map?.dispose?.();
    material?.dispose?.();
  };

  // The object's shadow on the room: from every lamp, window, spotlight
  // or sun that lights the object (a spotlight aimed at it; at most four,
  // the room's main light first), cast by the model only, so the room's
  // lamp housings and walls never block their own light. In metres round
  // the object, in scene units for the shadow cameras. The maps are drawn
  // again only when the model moves (shadowsChanged(), from ground.js): the
  // room stands still.
  const middle = new THREE.Vector3(0, object.y * 0.5, 0);
  const casters = lights
    .filter((light) => {
      if (light.isDirectionalLight || light.isPointLight) return true;
      if (!light.isSpotLight) return false;
      const aim = light.target.position.clone().sub(light.position);
      return aim.angleTo(middle.clone().sub(light.position)) <= light.angle * 1.15;
    })
    .sort((a, b) => Number(Boolean(b.userData.roomShadow)) - Number(Boolean(a.userData.roomShadow)))
    .slice(0, 4);
  const reach = Math.max(object.footprint * 2.5, object.y * 1.5, 0.35);
  casters.forEach((light) => {
    const shadow = light.shadow;
    shadow.mapSize.set(light.userData.roomShadow ? 2048 : 1024, light.userData.roomShadow ? 2048 : 1024);
    const distance = light.position.distanceTo(light.target ? light.target.position : middle);
    const shadowCamera = shadow.camera;
    if (light.isDirectionalLight) {
      shadowCamera.left = shadowCamera.bottom = -reach / meters;
      shadowCamera.right = shadowCamera.top = reach / meters;
      shadowCamera.near = Math.max(0.01, distance - reach * 3) / meters;
      shadowCamera.far = (distance + reach * 3) / meters;
    } else {
      const near = light.position.distanceTo(middle);
      shadowCamera.near = Math.max(0.01, near * 0.15) / meters;
      shadowCamera.far = (near + reach * 4) / meters;
    }
    shadowCamera.updateProjectionMatrix();
    shadow.bias = -0.0008;
    shadow.normalBias = (object.largest * 0.008) / meters;
    shadow.radius = 4;
    shadow.autoUpdate = false;
  });

  // On while the room is shown and the user wants it, not frame by frame:
  // the WebGPU renderer's lights are nodes built from the lights' state, so
  // a shadow turned on and off each frame rebuilt them while the frame
  // before still used their buffers. The viewer's key light (its shadow set
  // up for the whole model) casts none meanwhile; what it had is kept in
  // userData.roomHeldCastShadow, which the lights panel and the manifest
  // read (heldCastShadow()).
  let shadowState = null;
  const shadowsChanged = () => {
    casters.forEach((light) => { light.shadow.needsUpdate = true; });
  };
  const holdKeyShadow = (key) => {
    if (!key?.castShadow) return;
    key.userData.roomHeldCastShadow = true;
    key.castShadow = false;
  };
  const setShadows = (on) => {
    const renderer = core.renderer;
    if (on && !shadowState && casters.length && renderer?.shadowMap) {
      const key = core.dirLight || null;
      shadowState = { renderer, enabled: renderer.shadowMap.enabled, key };
      renderer.shadowMap.enabled = true;
      if (key) {
        key.userData.roomHeldCastShadow = key.castShadow;
        key.castShadow = false;
      }
      casters.forEach((light) => { light.castShadow = true; });
      shadowsChanged();
    } else if (!on && shadowState) {
      const { renderer: held, enabled, key } = shadowState;
      held.shadowMap.enabled = enabled;
      if (key && "roomHeldCastShadow" in key.userData) {
        key.castShadow = key.userData.roomHeldCastShadow === true;
        delete key.userData.roomHeldCastShadow;
      }
      casters.forEach((light) => { light.castShadow = false; });
      shadowState = null;
    }
  };

  let hooks = null;
  let camera = null;
  let casting = [];

  // The user's brightness, wall colour and surface.
  const refresh = () => {
    lights.forEach((light) => { light.intensity = light.userData.roomIntensity * roomOptions.brightness; });
    walls.forEach((material) => material.color.set(roomOptions.wallColor || `#${material.userData.roomWallColor}`));
    const kind = SURFACE_MATERIALS[roomOptions.surface] ? roomOptions.surface : null;
    if (kind !== surface.kind) {
      const previous = surface.material;
      surface = { kind, material: kind ? SURFACE_MATERIALS[kind]() : null };
      // On the material itself: a box with a material a face (the vitrine's
      // cabinet) has an array, without userData.
      if (surface.material) surface.material.userData.roomSurface = kind;
      supports.forEach(({ mesh, own }) => {
        if (!surface.material) mesh.material = own;
        // A box with a material a face: its top (+y) only.
        else if (Array.isArray(own)) mesh.material = own.map((material, index) => (index === 2 ? surface.material : material));
        else mesh.material = surface.material;
      });
      disposeSurface(previous);
    }
    if (hooks) setShadows(roomOptions.shadows !== false);
  };
  refresh();
  const handle = { refresh, preset, shadowsChanged };
  liveRooms.add(handle);
  // The room's light only while the scene is drawn (scene.onBeforeRender,
  // put back in onAfterRender): the viewer's lights and environment keep
  // their values everywhere else - in the lights panel, a saved manifest, a
  // shared session.

  const apply = () => {
    const scene = core.scene;
    if (!scene) return;
    const environment = roomEnvironment(preset);
    let held = null;
    const before = scene.onBeforeRender;
    const after = scene.onAfterRender;
    const onBeforeRender = function (...args) {
      before.apply(this, args);
      // Not while the ground is hidden (AR, a 2D image) or gone.
      if (held || !hooks || core.basicGrid !== group.parent || !group.parent.visible) return;
      const key = core.dirLight;
      const ambient = core.ambientLight;
      held = {
        environment: scene.environment,
        environmentIntensity: scene.environmentIntensity,
        key: key ? [key, key.intensity] : null,
        ambient: ambient ? [ambient, ambient.intensity] : null,
      };
      // The key light's shadow turned on meanwhile (a manifest, the lights
      // panel): held as well.
      if (shadowState) holdKeyShadow(shadowState.key);
      const brightness = roomOptions.brightness;
      if (environment) {
        scene.environment = environment;
        scene.environmentIntensity = look.environment * brightness;
      }
      if (key) key.intensity *= look.key * brightness;
      if (ambient) ambient.intensity *= look.ambient * brightness;
    };
    const onAfterRender = function (...args) {
      if (held) {
        scene.environment = held.environment;
        scene.environmentIntensity = held.environmentIntensity;
        if (held.key) held.key[0].intensity = held.key[1];
        if (held.ambient) held.ambient[0].intensity = held.ambient[1];
        held = null;
      }
      after.apply(this, args);
    };
    scene.onBeforeRender = onBeforeRender;
    scene.onAfterRender = onAfterRender;
    hooks = { scene, before, after, onBeforeRender, onAfterRender };

    // The model casts its shadow (the loaders set this only for some
    // formats) and takes none: the lamps close above it would darken its
    // roofs with their own shadow (and its acne). Put back when the room goes.
    casting = [];
    [core.mainObject].flat(2).forEach((root) => root?.traverse?.((child) => {
      if (!child.isMesh || (child.castShadow && !child.receiveShadow)) return;
      casting.push({ child, cast: child.castShadow, receive: child.receiveShadow });
      child.castShadow = true;
      child.receiveShadow = false;
    }));
    setShadows(roomOptions.shadows !== false);

    // The far wall stays inside the view; put back when the room goes
    // (unless changed meanwhile).
    const view = core.camera;
    if (view && Number.isFinite(view.far)) {
      const corner = Math.hypot(bounds.x1 - bounds.x0, bounds.y1 - bounds.y0, bounds.z1 - bounds.z0) / meters;
      const zoom = Number.isFinite(core.controls?.maxDistance) ? Math.min(core.controls.maxDistance, corner * 4) : corner * 4;
      const needed = corner * 1.2 + zoom;
      if (needed > view.far) {
        camera = { view, before: view.far, set: needed };
        view.far = needed;
        view.updateProjectionMatrix();
      }
    }
  };

  const dispose = () => {
    liveRooms.delete(handle);
    setShadows(false);
    casting.forEach(({ child, cast, receive }) => {
      child.castShadow = cast;
      child.receiveShadow = receive;
    });
    casting = [];
    // The room's own materials back on, for ground.js to dispose with the
    // rest; the user's surface goes here.
    if (surface.material) {
      supports.forEach(({ mesh, own }) => { mesh.material = own; });
      disposeSurface(surface.material);
      surface = { kind: null, material: null };
    }
    if (hooks) {
      const { scene } = hooks;
      // Another hook added after ours keeps ours inside it: left in place,
      // it does nothing once the room is gone (hooks is null).
      if (scene.onBeforeRender === hooks.onBeforeRender) scene.onBeforeRender = hooks.before;
      if (scene.onAfterRender === hooks.onAfterRender) scene.onAfterRender = hooks.after;
      hooks = null;
    }
    if (camera && camera.view.far === camera.set) {
      camera.view.far = camera.before;
      camera.view.updateProjectionMatrix();
    }
    camera = null;
  };

  return { group, apply, dispose, meters, shadowsChanged };
}

// A light's shadow as it was set, while a room holds the viewer's key
// light's (buildRoom): for the lights panel and the manifest.
export function heldCastShadow(light) {
  const held = light?.userData?.roomHeldCastShadow;
  return typeof held === "boolean" ? held : light?.castShadow === true;
}

// Sets a light's shadow; while a room holds it, the value it gets back.
export function setHeldCastShadow(light, value) {
  if (!light) return;
  if (typeof light.userData?.roomHeldCastShadow === "boolean") light.userData.roomHeldCastShadow = value === true;
  else light.castShadow = value === true;
}
