// Parts that most rooms share: walls, doors, vaults, floors and signs.

import * as THREE from 'three';
import { state } from '../state.js';
import { PALETTES, WALLS } from '../config/palettes.js';
import { SANS_FONT, drawText, fillRect, makeCanvas } from '../lib/canvas.js';
import { DIRECTIONS } from '../museum/floorplan.js';
import { WALL_THICKNESS } from '../scene/constants.js';
import { hasOwnerName, museumName } from '../lib/names.js';
import { framesPerWall } from '../config/layouts.js';
import { addPrint } from '../scene/prints.js';
import { addPlant } from '../scene/plants.js';
import {
  addArchTrim,
  addBox,
  addCylinder,
  addGlow,
  addMesh,
  addShade,
  archPath,
  canvasTexture,
  extrude,
  materials,
  standardMaterial,
  wallMaterial,
  wallProfile,
} from '../scene/kit.js';
import { addPiece } from '../scene/pieces.js';

export function roomWallMaterial(room, far) {
  const p = PALETTES[state.content.palette];
  if (far && room.d.wall === 'light') {
    return wallMaterial(p.accent);
  }
  return wallMaterial(p[WALLS[room.d.wall]?.[1] || 'wall']);
}

export function ceilingMaterial(room) {
  const p = PALETTES[state.content.palette];
  const w = room.d.wall;
  return wallMaterial(
    w === 'light'
      ? p.vault
      : '#' + new THREE.Color(p[WALLS[w][1]]).lerp(new THREE.Color('#e8a988'), 0.12).getHexString(),
    true,
  );
}

export function addLettering(room, y, w, z) {
  const [c, g] = makeCanvas(1400, 360);
  const t = canvasTexture(c, room.tex);
  addMesh(
    new THREE.PlaneGeometry(w, (w * 360) / 1400),
    new THREE.MeshBasicMaterial({
      map: t,
      transparent: true,
      toneMapped: false,
    }),
    0,
    y,
    z,
    0,
  );
  room.letter = () => {
    g.clearRect(0, 0, 1400, 360);
    const way = Object.keys(DIRECTIONS)
      .filter((d) => room.kids[d] != null)
      .map((d) =>
        room.hall == null
          ? 'Next: ' + state.content.rooms[room.kids[d]].name
          : DIRECTIONS[d][1] + ' ' + state.content.rooms[room.kids[d]].name,
      )
      .join('      ');
    const a = room.i ? room.d.name : state.visitor ? 'Welcome, ' + state.visitor : museumName();
    const b = room.i
      ? way
      : state.visitor && hasOwnerName()
        ? state.content.owner + ' is glad you came'
        : state.content.tagline;
    const col = room.d.wall === 'light' && room.i && room.lightFar ? '#5b1a1e' : '#f3d9b8';
    drawText(g, a, 700, b ? 190 : 230, 170, col, 'center', undefined, 1330);
    if (b) {
      drawText(g, b, 700, 290, 62, col, 'center', SANS_FONT, 1200);
    }
    t.needsUpdate = true;
    state.framesToDraw = 4;
  };
  room.letter();
}
/* front and back walls, with a door, a closed entrance or the end niche */
export function addEndWalls(room, prof, mFront, mBack, ly, lw) {
  const L = room.L;
  const first = room.root;
  const last = room.leaf;
  const f = prof();
  const b = prof();
  if (!first) {
    f.holes.push(archPath());
  }
  b.holes.push(archPath());
  addMesh(extrude(f, WALL_THICKNESS), mFront, 0, 0, -WALL_THICKNESS);
  addArchTrim(-WALL_THICKNESS - 0.02);
  if (first) {
    const d = addMesh(
      new THREE.ShapeGeometry(new THREE.Shape(archPath().getPoints(40)), 40),
      materials.wood,
      0,
      0,
      -WALL_THICKNESS - 0.015,
      2,
    );
    d.rotation.y = Math.PI;
    d.scale.x = -1;
    d.rotation.y = Math.PI;
    d.scale.x = 1;
    addBox(0.02, 3.36, 0.02, materials.metal, 0, 1.68, -WALL_THICKNESS - 0.02, 0);
    for (const s of [-1, 1]) {
      addCylinder(0.03, 0.03, 0.4, materials.metal, s * 0.14, 1.15, -WALL_THICKNESS - 0.07, 0, 12);
    }
  }
  addMesh(extrude(b, last ? 0.75 : WALL_THICKNESS), mBack, 0, 0, -L - (last ? 0.5 : 0));
  addArchTrim(-L + WALL_THICKNESS + 0.02);
  if (last) {
    addBox(3.6, 4, 0.1, materials.niche, 0, 2, -L - 0.52, 2);
    addGlow(3.6, 3.8, 0.26, 0, 1.9, -L - 0.46);
    addBox(3.1, 0.02, 0.8, materials.wood, 0, 0.012, -L - 0.12, 2);
  }
  addLettering(room, ly, lw, -L + WALL_THICKNESS + 0.03);
}

export function addSideWalls(room, H, mat, cap, skirt = true) {
  const L = room.L - 2 * WALL_THICKNESS;
  const m = -room.L / 2;
  const W = room.W;
  for (const s of [-1, 1]) {
    addBox(0.3, H, L, mat, s * (W + 0.15), H / 2, m);
    if (skirt) {
      addBox(0.16, 0.14, L, materials.wood, s * (W - 0.06), 0.07, m, 2);
    }
    if (cap) {
      addBox(0.24, 0.1, L, cap, s * (W - 0.1), H, m, 2);
    }
    addShade(L, 1.5, s * (W - 0.012), 0.75, m, 0, (-s * Math.PI) / 2, 0);
    if (cap) {
      addShade(L, 1.1, s * (W - 0.013), H - 0.55, m, 0, (-s * Math.PI) / 2, Math.PI);
    }
    const f = addMesh(new THREE.PlaneGeometry(L, 1.3), state.shadeMaterial, s * (W - 0.65), 0.01, m, 0);
    f.rotation.set(-Math.PI / 2, 0, (s * Math.PI) / 2);
  }
}

export function addVault(room, H, ry, mat, open) {
  const f = (a0, a1, m, s) => {
    const p = [];
    const ix = [];
    const n = 20;
    const z0 = 0;
    const z1 = -room.L;
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      const x = Math.cos(a) * room.W;
      const y = H + Math.sin(a) * ry;
      p.push(x, y, z0, x, y, z1);
      if (i < n) {
        const k = i * 2;
        ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    addMesh(g, m, 0, 0, 0, s);
  };
  const h = Math.PI / 2;
  f(0, h - open, mat, 3);
  f(h + open, Math.PI, mat, 3);
  f(h - open, h + open, materials.sky, 0);
}

export function ribGeometry(rx, ry, d) {
  const s = new THREE.Shape();
  s.absellipse(0, 0, rx, ry, 0, Math.PI, false);
  s.lineTo(-(rx - d), 0);
  s.absellipse(0, 0, rx - d, ry - d, Math.PI, 0, true);
  return extrude(s, 0.24);
}

export function addLightBeams(room, y, w, step) {
  const bx = 0.3 * Math.cos(room.turn) - 0.32 * Math.sin(room.turn);
  const bz = 0.3 * Math.sin(room.turn) + 0.32 * Math.cos(room.turn);
  for (let z = -2; z > -room.L + 2.4; z -= step) {
    const g = new THREE.BufferGeometry();
    g.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        [-w, y, z, w, y, z, -w - y * bx, 0, z - y * bz, w - y * bx, 0, z - y * bz],
        3,
      ),
    );
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2));
    g.setIndex([0, 2, 1, 1, 2, 3]);
    addMesh(g, state.beamMaterial, 0, 0, 0, 0);
  }
}

export function wallSlots(n, W, bay, z0, o = {}) {
  return [...Array(n)].map((_, i) => {
    const s = i % 2 ? 1 : -1;
    return {
      x: s * W,
      z: z0 - (i >> 1) * bay,
      ry: (-s * Math.PI) / 2,
      max: W + 2.4,
      ...o,
    };
  });
}

/** Works first, then art prints until both walls have the number of frames the room asks for. */
export function wallCount(room, items) {
  return Math.max(items.length, 2 * framesPerWall(room.d));
}

export function hangOnWalls(room, items, places) {
  places.forEach((s, i) => (items[i] ? addPiece(room, items[i], s) : addPrint(s, i + room.i * 3)));
}

export function addFloor(room, m, rep = 2.94) {
  const w = room.W * 2 + 0.6;
  const g = new THREE.PlaneGeometry(w, room.L);
  const u = g.attributes.uv;
  for (let i = 0; i < u.count; i++) {
    u.setXY(i, (u.getX(i) * w) / rep, (u.getY(i) * room.L) / rep);
  }
  const f = addMesh(g, m, 0, 0, -room.L / 2, 2);
  f.rotation.x = -Math.PI / 2;
  f.userData = {
    floor: 1,
    room: room.i,
  };
  state.floors.push(f);
}

export function prepareMaterials() {
  if (materials.ceramic) {
    return;
  }
  materials.ceramic = standardMaterial('#fbf7f0', 0.16, 0, 0.9);
  materials.mirror = standardMaterial('#e8efef', 0.05, 1, 1.5);
  materials.water = standardMaterial('#9fc4cc', 0.08, 0, 1, {
    transparent: true,
    opacity: 0.75,
  });
  materials.poo = standardMaterial('#6b4226', 0.6);
  materials.glass = standardMaterial('#ffffff', 0.05, 0, 1, {
    transparent: true,
    opacity: 0.18,
  });
  materials.foam = standardMaterial('#fff6e6', 0.8);
  const tile = (n, a, b, gap) => {
    const [c, g] = makeCanvas(512, 512);
    const q = 512 / n;
    fillRect(g, gap || a, 0, 0, 512, 512);
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        fillRect(
          g,
          (x + y) % 2 ? a : b,
          x * q + (gap ? 3 : 0),
          y * q + (gap ? 3 : 0),
          q - (gap ? 6 : 0),
          q - (gap ? 6 : 0),
          gap ? 5 : 0,
        );
      }
    }
    const t = canvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  };
  materials.check = standardMaterial('#fff', 0.25, 0, 0.6);
  materials.check.map = tile(4, '#f3e4d3', '#b0624a');
  materials.tiles = standardMaterial('#fff', 0.2, 0, 0.7);
  materials.tiles.map = tile(8, '#fbf3e8', '#f6eadb', '#dcc5b2');
}
/* plain room with a flat ceiling: first the special part (Z metres), then walls for pictures */
export function buildFlatRoom(room, items, W, Z, H, o = {}) {
  prepareMaterials();
  const nb = Math.ceil(wallCount(room, items) / 2);
  const B = 4.2;
  room.W = W;
  room.L = Z + (nb ? nb * B + 0.9 : 0.5);
  room.lane = o.lane ?? 1.2;
  const w = roomWallMaterial(room);
  const c = ceilingMaterial(room);
  addFloor(room, o.floor || materials.floor, o.rep);
  addSideWalls(room, H, w, c, o.skirt ?? true);
  room.lightFar = room.d.wall === 'light';
  addEndWalls(room, () => wallProfile(W, H, 0), w, w, 3.74, 2.2);
  addBox(2 * W + 0.3, 0.2, room.L, c, 0, H + 0.1, -room.L / 2);
  if (o.sky !== false) {
    addBox(1.7, 0.03, room.L - 2.4, materials.sky, 0, H - 0.01, -room.L / 2, 0);
    for (const s of [-1, 1]) {
      addBox(0.08, 0.1, room.L - 2.4, materials.wood, s * 0.88, H - 0.05, -room.L / 2, 2);
    }
  }
  hangOnWalls(room, items, wallSlots(wallCount(room, items), W, B, -Z - B / 2));
  if (room.leaf) {
    addPlant(room, 0, -room.L + 0.75, 1.2);
  }
  room.lamps = [[0, 3, -Z / 2, o.lamp ?? 7]];
}

/* ----- restroom ----- */
