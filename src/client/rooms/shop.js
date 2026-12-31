// Layout: lit niches and one big stand.

import * as THREE from 'three';
import {
  addEndWalls,
  addFloor,
  addSideWalls,
  addVault,
  ceilingMaterial,
  ribGeometry,
  roomWallMaterial,
  wallSlots,
} from './shell.js';
import { addPendantLamp } from '../scene/furniture.js';
import { addLeaves, addPlant } from '../scene/plants.js';
import { addBox, addCylinder, addMesh, materials, wallMaterial, wallProfile } from '../scene/kit.js';
import { addPiece, addStand } from '../scene/pieces.js';

export function buildShop(room, items) {
  const last = room.leaf;
  const hero = items.findIndex((d) => d.type === 'object');
  const rest = items.filter((d, i) => i !== hero);
  const ns = Math.max(2, Math.ceil(rest.length / 2));
  const B = 3.3;
  const H = 3;
  const RY = 1.8;
  room.W = 5;
  room.L = ns * B + 4.4;
  room.lane = 2.2;
  const w = roomWallMaterial(room);
  const c = ceilingMaterial(room);
  addFloor(room, materials.floor);
  addSideWalls(room, H, w, c);
  addVault(room, H, RY, c, 0.16);
  room.lightFar = room.d.wall === 'light';
  addEndWalls(room, () => wallProfile(5, H, RY), w, w, 3.88, 2.5);
  const sg = ribGeometry(5, RY, 0.14);
  for (let i = 0; i <= ns; i++) {
    addMesh(sg, c, 0, H, -1 - i * B, 2);
  }
  wallSlots(rest.length, 5, B, -1.1 - B / 2, {
    niche: 1,
  }).forEach((s, i) => addPiece(room, rest[i], s));
  const z = -1 - B / 2 - 0.5;
  if (hero >= 0) {
    addStand(room, items[hero], {
      hero: 1,
      x: 0,
      z: last ? -room.L + 0.95 : z - 1.4,
      ry: 0,
      max: last ? 5.4 : 3.4,
    });
  }
  addCylinder(1.75, 1.75, 0.02, materials.cloth, 0, 0.012, hero >= 0 && !last ? z - 1.4 : z, 2, 64);
  addMesh(
    new THREE.TorusGeometry(1.62, 0.02, 6, 64),
    materials.metal,
    0,
    0.022,
    hero >= 0 && !last ? z - 1.4 : z,
    0,
  ).rotation.x = Math.PI / 2;
  if (last || hero < 0) {
    addCylinder(0.8, 0.8, 0.05, materials.wood, 0, 0.62, z, 3, 48);
    addCylinder(0.09, 0.09, 0.6, materials.metal, 0, 0.31, z, 3, 20);
    addCylinder(0.4, 0.42, 0.03, materials.metal, 0, 0.04, z);
    room.solids.push([0, z, 1.05, 1.05]);
    ['#8a2a2c', '#e2b48d', '#f0dcc6', '#c4694b', '#8a2a2c'].forEach((q, i) => {
      addBox(0.42, 0.055, 0.58, wallMaterial(q), -0.25, 0.675 + i * 0.057, z + 0.1).rotation.y =
        0.25 + Math.sin(i * 2.3) * 0.18;
    });
    addCylinder(0.075, 0.1, 0.2, materials.pot, 0.36, 0.745, z - 0.15, 3, 24);
    addLeaves(48, 0.6, 0.36, 1, z - 0.15, 0.13, 0.14);
  }
  for (const [x, y, d] of [
    [-0.55, 2.55, 0.2],
    [0.1, 2.85, -0.3],
    [0.6, 2.4, 0.25],
  ]) {
    addPendantLamp(x, y, z + d, H + RY);
  }
  if (last && hero < 0) {
    addPlant(room, 0, -room.L + 0.75, 1.2);
  }
  room.lamps = [
    [0, 2.4, z, 11],
    [0, 2.6, -room.L + 3, 8],
  ];
  addPlant(room, -3.2, -room.L + 0.95);
  addPlant(room, 3.2, -room.L + 0.95);
}
