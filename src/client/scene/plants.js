// Plants. Every leaf shape is made once and repeated many times, so a full room of green stays light to draw.

import * as THREE from 'three';
import { state } from '../state.js';
import { makeCanvas } from '../lib/canvas.js';
import {
  addContactShadow,
  addCylinder,
  addMesh,
  canvasTexture,
  materials,
  standardMaterial,
  wallMaterial,
} from './kit.js';

/** Always the same "random" numbers, so the plants do not change shape between visits. */
function dice(seed) {
  let s = ((seed * 9301 + 49297) % 233280) | 0;
  return () => (s = (s * 9301 + 49297) % 233280) / 233280;
}

/* ---------- leaf shapes: they start at the origin, grow along +y and bend over towards +z ---------- */

/** A surface between two edges. `half(t)` is the half width, `bend(t)` how far it leans back at height t. */
function bladeGeometry(rows, half, bend, fold = 0.25, wave = 0, across = [-1, -0.5, 0, 0.5, 1]) {
  const position = [];
  const uv = [];
  const index = [];
  for (let i = 0; i <= rows; i++) {
    const t = i / rows;
    const [y, z] = bend(t);
    const w = half(t);
    for (const u of across) {
      position.push(u * w, y, z + Math.abs(u) * w * fold + Math.sin(t * 19 + u * 2) * wave * Math.abs(u));
      uv.push((u + 1) / 2, t);
    }
  }
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < across.length - 1; j++) {
      const a = i * across.length + j;
      const b = a + across.length;
      index.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  return finish(position, uv, index);
}

function finish(position, uv, index) {
  for (let i = 2; i < position.length; i += 3) {
    position[i] = -position[i];
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  g.userData.shared = true; // rooms are rebuilt while editing; shared shapes must survive that
  return g;
}

/** Bends like a real leaf: up first, then over. */
const arc = (amount) => (t) => [Math.sin(t * amount) / amount, -(1 - Math.cos(t * amount)) / amount];
const oval =
  (width, tip = 1) =>
  (t) =>
    width * Math.sin(Math.PI * Math.min(1, t ** 0.72)) ** tip * (1 - t * 0.12) + 0.002;

/** Monstera: a heart with deep cuts. Built as an outline, then bent. */
function monsteraGeometry() {
  const shape = new THREE.Shape();
  const side = (s) => {
    const cuts = [
      [0.44, 0.02],
      [0.57, 0.17],
      [0.3, 0.255],
      [0.6, 0.31],
      [0.565, 0.44],
      [0.24, 0.44],
      [0.51, 0.54],
      [0.44, 0.67],
      [0.17, 0.61],
      [0.37, 0.76],
      [0.26, 0.87],
      [0.1, 0.77],
      [0.13, 0.95],
    ];
    return cuts.map(([x, y]) => [x * s, y]);
  };
  shape.moveTo(0, 0.1);
  shape.bezierCurveTo(0.06, -0.06, 0.3, -0.12, 0.44, 0.02);
  const right = side(1);
  for (let i = 1; i < right.length; i++) {
    const [x, y] = right[i];
    const [px, py] = right[i - 1];
    shape.quadraticCurveTo((x + px) / 2 + 0.03, (y + py) / 2, x, y);
  }
  shape.quadraticCurveTo(0.05, 0.99, 0, 1.04);
  const left = side(-1).reverse();
  shape.quadraticCurveTo(-0.05, 0.99, ...left[0]);
  for (let i = 1; i < left.length; i++) {
    const [x, y] = left[i];
    const [px, py] = left[i - 1];
    shape.quadraticCurveTo((x + px) / 2 - 0.03, (y + py) / 2, x, y);
  }
  shape.bezierCurveTo(-0.3, -0.12, -0.06, -0.06, 0, 0.1);
  const flat = new THREE.ShapeGeometry(shape, 5);
  const p = flat.attributes.position;
  const position = [];
  const uv = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    position.push(x, y * 0.95, -0.34 * y * y + Math.abs(x) * 0.2 - x * x * 0.5);
    uv.push(x / 1.3 + 0.5, y);
  }
  const g = finish(position, uv, [...flat.index.array]);
  flat.dispose();
  return g;
}

/** Palm: one long stem with many thin leaflets hanging from it. */
function frondGeometry() {
  const position = [];
  const uv = [];
  const index = [];
  const spine = (t) => [Math.sin(t * 1.35) / 1.3, -(1 - Math.cos(t * 1.35)) / 1.3];
  const strip = (points) => {
    const start = position.length / 3;
    points.forEach(([ax, ay, az, bx, by, bz], i) => {
      position.push(ax, ay, az, bx, by, bz);
      const t = i / (points.length - 1);
      uv.push(0.3, t, 0.7, t);
      if (i) {
        const a = start + i * 2;
        index.push(a - 2, a - 1, a, a - 1, a + 1, a);
      }
    });
  };
  strip(
    [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => {
      const [y, z] = spine(t);
      const w = 0.011 * (1 - t * 0.8);
      return [-w, y, z, w, y, z];
    }),
  );
  for (let i = 0; i < 17; i++) {
    const t = 0.2 + (i / 16) * 0.8;
    const [y, z] = spine(t);
    const long = 0.36 * Math.sin(Math.PI * (0.18 + t * 0.72)) ** 0.8;
    for (const s of [-1, 1]) {
      const wide = 0.017;
      strip(
        [0, 0.35, 0.7, 1].map((q) => {
          const x = s * q * long * 0.88;
          const drop = -q * q * long * 0.38;
          const up = q * long * 0.42;
          const w = wide * Math.sin(Math.PI * (0.14 + q * 0.84));
          return [
            x,
            y + up * Math.cos(t * 1.35) - w,
            z + drop - up * Math.sin(t * 1.35),
            x,
            y + up * Math.cos(t * 1.35) + w,
            z + drop - up * Math.sin(t * 1.35),
          ];
        }),
      );
    }
  }
  return finish(position, uv, index);
}

const SHAPES = {
  small: () => bladeGeometry(3, oval(0.25), arc(0.8), 0.3, 0, [-1, 0, 1]),
  olive: () => bladeGeometry(2, oval(0.12), arc(0.5), 0.35, 0, [-1, 0, 1]),
  broad: () => bladeGeometry(8, oval(0.33, 0.8), arc(1.1), 0.2, 0.012),
  rubber: () => bladeGeometry(8, oval(0.25, 0.75), arc(0.65), 0.3),
  sword: () =>
    bladeGeometry(
      9,
      (t) => 0.058 * Math.min(1, 0.62 + t * 1.3) * Math.min(1, (1 - t) * 3.2 + 0.02),
      arc(0.22),
      0.55,
      0.006,
    ),
  monstera: monsteraGeometry,
  frond: frondGeometry,
};
const shapeCache = {};
const leafShape = (name) => (shapeCache[name] ||= SHAPES[name]());

/* ---------- leaf surfaces ---------- */

function veins(kind) {
  const [c, g] = makeCanvas(128, 256);
  g.fillStyle = '#e9e9e9';
  g.fillRect(0, 0, 128, 256);
  if (kind === 'sword') {
    for (let i = 0; i < 46; i++) {
      g.fillStyle = i % 2 ? '#8f9c8d' : '#c9cfc3';
      g.beginPath();
      const y = i * 5.8;
      g.moveTo(0, y);
      for (let x = 0; x <= 128; x += 16) {
        g.lineTo(x, y + Math.sin(x * 0.09 + i * 1.7) * 5);
      }
      g.lineTo(128, y + 3);
      g.lineTo(0, y + 3);
      g.fill();
    }
    g.fillStyle = '#fff6b8';
    g.fillRect(0, 0, 15, 256);
    g.fillRect(113, 0, 15, 256);
  } else {
    const shade = g.createLinearGradient(0, 256, 0, 0);
    shade.addColorStop(0, 'rgba(60,70,50,.45)');
    shade.addColorStop(0.35, 'rgba(60,70,50,0)');
    g.fillStyle = shade;
    g.fillRect(0, 0, 128, 256);
    g.strokeStyle = 'rgba(255,255,235,.95)';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(64, 256);
    g.lineTo(64, 0);
    g.stroke();
    g.lineWidth = 2;
    for (let y = 250; y > 10; y -= 27) {
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(64, y);
        g.quadraticCurveTo(64 + s * 34, y - 18, 64 + s * 64, y - 46);
        g.stroke();
      }
    }
  }
  return canvasTexture(c);
}

const surface = (name) =>
  (materials['leaf-' + name] ||= {
    plain: () => standardMaterial('#ffffff', 0.7, 0, 0.35, { side: THREE.DoubleSide }),
    glossy: () => standardMaterial('#ffffff', 0.42, 0, 0.55, { side: THREE.DoubleSide, map: veins('leaf') }),
    sword: () => standardMaterial('#ffffff', 0.5, 0, 0.45, { side: THREE.DoubleSide, map: veins('sword') }),
  }[name]());

const GREENS = {
  hedge: ['#5a6b3c', '#6d7f48', '#4c5c36', '#7f9055'],
  tree: ['#6c8a45', '#7f9d54', '#587539', '#93ad66', '#66843f'],
  olive: ['#7d8a62', '#929d77', '#6b7852', '#a3ab87'],
  deep: ['#4c6e40', '#5d8049', '#3f5f38', '#6e9153'],
  rubber: ['#40583a', '#4d6640', '#5f4038', '#385034'],
  sword: ['#6f9266', '#7c9c70', '#5f845b'],
  palm: ['#6d8c4a', '#7e9d56', '#5c7b41'],
};

const helper = new THREE.Object3D();
const tint = new THREE.Color();

/** Draws many leaves at once. Each one: { at, turn, tilt, roll, size } with the stem end at `at`. */
function drawLeaves(shape, look, greens, leaves, shadow = true) {
  const mesh = new THREE.InstancedMesh(leafShape(shape), surface(look), leaves.length);
  helper.rotation.order = 'YXZ';
  leaves.forEach((leaf, i) => {
    helper.position.set(...leaf.at);
    // tilt 0 points up, 1.57 points outwards, in the direction of `turn`
    helper.rotation.set(leaf.tilt, leaf.turn, leaf.roll || 0);
    helper.scale.setScalar(leaf.size);
    helper.updateMatrix();
    mesh.setMatrixAt(i, helper.matrix);
    const c = greens[(i * 7 + (i >> 2)) % greens.length];
    mesh.setColorAt(i, tint.set(c).multiplyScalar(0.9 + ((i * 37) % 23) / 90));
  });
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  state.parentGroup.add(mesh);
  return mesh;
}

/** A dense cushion of small leaves, for hedges, tree crowns and small pots. */
export function addLeaves(n, k, x, y, z, rx, ry, big = 1, kind = 'hedge') {
  const roll = dice(n + Math.round(x * 31 + z * 17 + y * 7));
  if (n > 60) {
    const heart = addMesh(new THREE.SphereGeometry(1, 14, 10), materials.hedge, x, y, z, 1);
    heart.scale.set(rx * 0.62, ry * 0.62, rx * 0.62);
  }
  const leaves = [];
  for (let i = 0; i < n; i++) {
    const turn = i * 2.4;
    const u = 1 - (2 * (i + 0.5)) / n;
    const lump = 0.8 + 0.12 * Math.sin(turn * 3 + u * 5) + roll() * 0.16;
    const flat = Math.sqrt(1 - u * u) * lump;
    leaves.push({
      // the leaf faces outwards, so its angle is the angle of the spot it grows from
      at: [x + Math.sin(turn) * flat * rx, y + u * ry * lump, z + Math.cos(turn) * flat * rx],
      turn: turn + (roll() - 0.5) * 1.3,
      tilt: Math.acos(u) * 0.8 + (n > 60 ? 0.75 : 0) + (roll() - 0.5) * 0.8,
      roll: (roll() - 0.5) * 1.6,
      size: (0.125 + roll() * 0.06) * k * big,
    });
  }
  drawLeaves(kind === 'olive' ? 'olive' : 'small', 'plain', GREENS[kind], leaves);
}

/* ---------- pots ---------- */

const POTS = [
  // tapered, with a thick rim
  [
    [
      [0, 0],
      [0.19, 0],
      [0.2, 0.02],
      [0.255, 0.4],
      [0.285, 0.4],
      [0.29, 0.415],
      [0.29, 0.49],
      [0.28, 0.5],
      [0.25, 0.5],
      [0.245, 0.44],
      [0, 0.44],
    ],
    '#c98363',
  ],
  // round
  [
    [
      [0, 0],
      [0.15, 0],
      [0.17, 0.015],
      [0.255, 0.12],
      [0.29, 0.24],
      [0.28, 0.36],
      [0.235, 0.46],
      [0.235, 0.5],
      [0.215, 0.5],
      [0.21, 0.44],
      [0, 0.44],
    ],
    '#efe3d3',
  ],
  // straight, on a foot
  [
    [
      [0, 0],
      [0.17, 0],
      [0.17, 0.04],
      [0.24, 0.06],
      [0.262, 0.08],
      [0.262, 0.49],
      [0.255, 0.5],
      [0.235, 0.5],
      [0.23, 0.44],
      [0, 0.44],
    ],
    '#7a2f2b',
  ],
];

function addPot(x, z, k, kind) {
  const [points, color] = POTS[kind];
  const profile = points.map(([r, y]) => new THREE.Vector2(r * k, y * k));
  addMesh(new THREE.LatheGeometry(profile, 44), wallMaterial(color), x, 0, z);
  addCylinder(0.225 * k, 0.225 * k, 0.02, wallMaterial('#4a3226'), x, 0.45 * k, z, 2, 28);
  if (kind === 1) {
    for (const y of [0.17, 0.3]) {
      const ring = addMesh(
        new THREE.TorusGeometry(0.284 * k, 0.006 * k, 6, 44),
        wallMaterial('#c98363'),
        x,
        y * k,
        z,
        0,
      );
      ring.rotation.x = Math.PI / 2;
      ring.scale.setScalar(y === 0.17 ? 0.965 : 1.012);
    }
  }
}

/** A stem that follows a curve. Returns the curve, so leaves can grow along it. */
function addStem(points, radius, material = materials.wood, sides = 7, thinner = 0) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const rings = 14;
  const g = new THREE.TubeGeometry(curve, rings, radius, sides);
  if (thinner) {
    const p = g.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i <= rings; i++) {
      const middle = curve.getPointAt(i / rings);
      for (let j = 0; j <= sides; j++) {
        const n = i * (sides + 1) + j;
        v.fromBufferAttribute(p, n).lerp(middle, (thinner * i) / rings);
        p.setXYZ(n, v.x, v.y, v.z);
      }
    }
  }
  addMesh(g, material, 0, 0, 0, 1);
  return curve;
}

/* ---------- potted plants: x, z on the floor; k is the size ---------- */

const PLANTS = {
  monstera(x, z, k, roll) {
    const leaves = [];
    for (let i = 0; i < 15; i++) {
      const turn = i * 2.4 + roll() * 0.4;
      const t = i / 14;
      const out = (0.44 - t * 0.27) * k;
      const top = (0.86 + t * 0.82 + roll() * 0.1) * k;
      const end = [x + Math.sin(turn) * out, top, z + Math.cos(turn) * out];
      addStem(
        [
          [x + Math.sin(turn) * 0.05 * k, 0.44 * k, z + Math.cos(turn) * 0.05 * k],
          [x + Math.sin(turn) * out * 0.42, top * 0.72, z + Math.cos(turn) * out * 0.42],
          end,
        ],
        0.0095 * k,
        wallMaterial('#6f8a4c'),
        5,
      );
      leaves.push({
        at: end,
        turn,
        tilt: 1.15 - t * 0.55 + roll() * 0.25,
        roll: (roll() - 0.5) * 0.5,
        size: (0.5 - t * 0.13) * k,
      });
    }
    drawLeaves('monstera', 'glossy', GREENS.deep, leaves);
  },
  fiddle(x, z, k, roll) {
    const leaves = [];
    for (const [lean, turn0, height] of [
      [0.03, 0.5, 1.95],
      [0.17, 2.6, 1.5],
      [0.2, 4.9, 1.25],
    ]) {
      const curve = addStem(
        [
          [x, 0.42 * k, z],
          [x + Math.sin(turn0) * lean * 0.7 * k, height * 0.62 * k, z + Math.cos(turn0) * lean * 0.7 * k],
          [x + Math.sin(turn0) * lean * k, height * k, z + Math.cos(turn0) * lean * k],
        ],
        0.017 * k,
      );
      const count = Math.round(height * 11);
      for (let i = 0; i < count; i++) {
        const t = 0.4 + (i / (count - 1)) * 0.6;
        const p = curve.getPoint(t);
        leaves.push({
          at: [p.x, p.y, p.z],
          turn: i * 2.4 + turn0,
          tilt: 1.25 - (t - 0.4) * 1.45 + (roll() - 0.5) * 0.3,
          roll: (roll() - 0.5) * 0.4,
          size: (0.44 - Math.max(0, t - 0.8) * 0.6 + roll() * 0.06) * k,
        });
      }
    }
    drawLeaves('broad', 'glossy', GREENS.deep, leaves);
  },
  palm(x, z, k, roll) {
    const leaves = [];
    for (let i = 0; i < 17; i++) {
      const t = i / 16;
      const turn = i * 2.4;
      leaves.push({
        at: [x + Math.sin(turn) * 0.06 * k, (0.46 + t * 0.16) * k, z + Math.cos(turn) * 0.06 * k],
        turn,
        tilt: 0.5 - t * 0.44 + roll() * 0.1,
        size: (1.0 + t * 0.55 + roll() * 0.12) * k,
      });
    }
    drawLeaves('frond', 'plain', GREENS.palm, leaves);
  },
  snake(x, z, k, roll) {
    const leaves = [];
    for (let i = 0; i < 19; i++) {
      const t = i / 18;
      const turn = i * 2.4;
      const out = Math.sqrt(t) * 0.165 * k;
      leaves.push({
        at: [x + Math.sin(turn) * out, 0.43 * k, z + Math.cos(turn) * out],
        turn: turn + (roll() - 0.5),
        tilt: 0.03 + t * 0.24,
        roll: (roll() - 0.5) * 0.14,
        size: (1.32 - t * 0.55 + roll() * 0.16) * k,
      });
    }
    drawLeaves('sword', 'sword', GREENS.sword, leaves);
  },
  rubber(x, z, k, roll) {
    const leaves = [];
    for (const [turn0, height] of [
      [1, 1.85],
      [3.2, 1.55],
      [5.2, 1.3],
    ]) {
      const curve = addStem(
        [
          [x + Math.sin(turn0) * 0.05 * k, 0.42 * k, z + Math.cos(turn0) * 0.05 * k],
          [x + Math.sin(turn0) * 0.12 * k, height * 0.6 * k, z + Math.cos(turn0) * 0.12 * k],
          [x + Math.sin(turn0) * 0.2 * k, height * k, z + Math.cos(turn0) * 0.2 * k],
        ],
        0.014 * k,
        wallMaterial('#7a4a3c'),
      );
      for (let i = 0; i < 15; i++) {
        const t = 0.22 + (i / 14) * 0.78;
        const p = curve.getPoint(t);
        leaves.push({
          at: [p.x, p.y, p.z],
          turn: i * 2.4 + turn0,
          tilt: 1.05 - (t - 0.2) * 1 + (roll() - 0.5) * 0.3,
          roll: (roll() - 0.5) * 0.3,
          size: (0.33 + roll() * 0.06) * k,
        });
      }
    }
    drawLeaves('rubber', 'glossy', GREENS.rubber, leaves);
  },
  olive(x, z, k, roll) {
    const crown = [];
    const curve = addStem(
      [
        [x, 0.42 * k, z],
        [x + 0.04 * k, 0.8 * k, z - 0.03 * k],
        [x - 0.02 * k, 1.25 * k, z + 0.02 * k],
      ],
      0.024 * k,
    );
    const top = curve.getPoint(1);
    for (let i = 0; i < 13; i++) {
      const turn = i * 2.4;
      const spread = (0.2 + (i % 4) * 0.07) * k;
      const up = (0.18 + (i / 12) * 0.62) * k;
      const branch = addStem(
        [
          [top.x, top.y - 0.14 * k, top.z],
          [top.x + Math.sin(turn) * spread * 0.55, top.y + up * 0.45, top.z + Math.cos(turn) * spread * 0.55],
          [top.x + Math.sin(turn) * spread * 1.25, top.y + up * 0.85, top.z + Math.cos(turn) * spread * 1.25],
        ],
        0.0065 * k,
        materials.wood,
        5,
      );
      for (let j = 0; j < 24; j++) {
        const p = branch.getPoint(0.25 + (j / 23) * 0.75);
        crown.push({
          at: [p.x, p.y, p.z],
          turn: turn + j * 2.2,
          tilt: 0.75 + (roll() - 0.5) * 0.7,
          roll: (roll() - 0.5) * 0.8,
          size: (0.15 + roll() * 0.05) * k,
        });
      }
    }
    drawLeaves('olive', 'plain', GREENS.olive, crown);
  },
};
const KINDS = Object.keys(PLANTS);

/** A plant without floor space of its own. `kind` picks the species by number. */
export function growPlant(x, z, k, kind) {
  const n = ((kind % KINDS.length) + KINDS.length) % KINDS.length;
  addPot(x, z, k, n % POTS.length);
  PLANTS[KINDS[n]](x, z, k, dice(kind + 3));
}

/** A potted plant that people walk around. Neighbours are always of a different species. */
export function addPlant(room, x, z, k = 1) {
  growPlant(x, z, k, room.i + (x > 0.5 ? 2 : x < -0.5 ? 0 : 1));
  addContactShadow(1.1 * k, 1.1 * k, x, z);
  room.solids.push([x, z, 0.55, 0.55]);
}

/** The green part of a garden tree: a real trunk with branches, or a round shrub when `low`. */
export function growTree(x, z, h, low) {
  if (low) {
    for (const [a, b, c, q] of [
      [0, 0.32, 0, 0.6],
      [0.42, 0.08, 0.25, 0.42],
      [-0.42, 0.1, -0.2, 0.42],
      [0.05, 0.06, -0.48, 0.4],
    ]) {
      addLeaves(300, 1, x + a, 0.62 + b, z + c, q, q * 0.75);
    }
    return;
  }
  const seed = Math.round(Math.abs(x * 13 + z * 7));
  const roll = dice(seed);
  const fork = [x + 0.1, 0.4 + h * 0.36, z - 0.05];
  addStem(
    [[x, 0.38, z], [x - 0.05, 0.4 + h * 0.13, z + 0.03], [x + 0.05, 0.4 + h * 0.26, z - 0.02], fork],
    0.12,
    materials.wood,
    12,
    0.38,
  );
  const crowns = [];
  for (let i = 0; i < 5; i++) {
    // five big branches that lean and split in two or three
    const turn = i * 1.2566 + roll() * 0.5;
    const spread = i === 0 ? 0.12 : 0.36 + roll() * 0.16;
    const up = h * (0.2 + roll() * 0.08);
    const elbow = [fork[0] + Math.sin(turn) * spread, fork[1] + up, fork[2] + Math.cos(turn) * spread];
    addStem(
      [
        [fork[0], fork[1] - 0.1, fork[2]],
        [
          fork[0] + Math.sin(turn) * spread * 0.45,
          fork[1] + up * 0.35,
          fork[2] + Math.cos(turn) * spread * 0.45,
        ],
        elbow,
      ],
      0.06,
      materials.wood,
      8,
      0.45,
    );
    for (let j = 0; j < (i === 0 ? 3 : 2); j++) {
      const t2 = turn + (j - 0.5) * 1.1 + (roll() - 0.5) * 0.5;
      const far = 0.24 + roll() * 0.34;
      const rise = h * (0.07 + roll() * 0.12);
      const tip = [elbow[0] + Math.sin(t2) * far, elbow[1] + rise, elbow[2] + Math.cos(t2) * far];
      addStem(
        [
          elbow,
          [elbow[0] + Math.sin(t2) * far * 0.4, elbow[1] + rise * 0.65, elbow[2] + Math.cos(t2) * far * 0.4],
          tip,
        ],
        0.032,
        materials.wood,
        6,
        0.6,
      );
      crowns.push([tip, 0.42 + roll() * 0.16]);
    }
  }
  crowns.forEach(([[a, b, c], s]) => addCrown(420, a, b + 0.06, c, s));
}

/** A loose cloud of leaves with gaps, so that branches and sky show through. */
function addCrown(n, x, y, z, size) {
  const roll = dice(n + Math.round(x * 53 + y * 19 + z * 31));
  const leaves = [];
  for (let i = 0; i < n; i++) {
    const turn = i * 2.4;
    const u = 1 - (2 * (i + 0.5)) / n;
    const depth = 0.4 + roll() * 0.66 + 0.1 * Math.sin(turn * 2 + u * 7);
    const flat = Math.sqrt(1 - u * u) * depth * size;
    leaves.push({
      at: [x + Math.sin(turn) * flat, y + u * depth * size * 0.62, z + Math.cos(turn) * flat],
      turn: turn + (roll() - 0.5) * 2,
      tilt: 0.9 + (roll() - 0.5) * 1.5,
      roll: (roll() - 0.5) * 1.4,
      size: 0.13 + roll() * 0.075,
    });
  }
  drawLeaves('small', 'plain', GREENS.tree, leaves);
}

/** Leaves that spill over an edge: `at(t)` gives the place for t from 0 to 1. */
export function addTrailing(n, at) {
  const roll = dice(n);
  const leaves = [];
  for (let i = 0; i < n; i++) {
    const [x, y, z, outwards] = at((i * 0.618) % 1, roll);
    leaves.push({
      at: [x, y, z],
      turn: outwards + (roll() - 0.5) * 2.4,
      tilt: 0.5 + roll() * 1.6,
      roll: roll() - 0.5,
      size: 0.14 + roll() * 0.08,
    });
  }
  drawLeaves('small', 'plain', GREENS.hedge, leaves);
}
