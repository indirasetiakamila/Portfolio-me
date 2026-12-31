// Layout: sofas and bookcases.

import {
  addEndWalls,
  addFloor,
  addSideWalls,
  ceilingMaterial,
  roomWallMaterial,
  hangOnWalls,
  wallCount,
  wallSlots,
} from './shell.js';
import { addBookcase, addPendantLamp, addSofa } from '../scene/furniture.js';
import { addPlant } from '../scene/plants.js';
import { addBox, addCylinder, materials, wallMaterial, wallProfile } from '../scene/kit.js';

export function buildLounge(room, items) {
  const nb = Math.max(2, Math.ceil(wallCount(room, items) / 2));
  const B = 4.3;
  const H = 4.05;
  room.W = 4.7;
  room.L = nb * B + 2;
  room.lane = 2.75;
  const w = roomWallMaterial(room);
  const c = ceilingMaterial(room);
  addFloor(room, materials.floor);
  addSideWalls(room, H, w, c);
  room.lightFar = room.d.wall === 'light';
  addEndWalls(room, () => wallProfile(4.7, H, 0), w, w, 3.72, 2.1);
  addBox(9.7, 0.2, room.L, c, 0, H + 0.1, -room.L / 2);
  for (let z = -1; z > -room.L + 0.5; z -= B / 2) {
    addBox(9.4, 0.16, 0.18, materials.wood, 0, H - 0.08, z, 2);
  }
  for (const x of [-2.4, 2.4]) {
    addBox(0.18, 0.14, room.L - 0.5, materials.wood, x, H - 0.07, -room.L / 2, 2);
  }
  for (const s of [-1, 1]) {
    addBox(0.05, 0.94, room.L - 0.5, materials.wood, s * 4.67, 0.47, -room.L / 2);
    addBox(0.1, 0.05, room.L - 0.5, materials.wood, s * 4.65, 0.95, -room.L / 2);
  }
  hangOnWalls(
    room,
    items,
    wallSlots(wallCount(room, items), 4.66, B, -1 - B / 2, {
      y: 1.98,
      max: 6.8,
    }),
  );
  for (let i = 0; i <= nb; i++) {
    for (const s of [-1, 1]) {
      const z = -1 - i * B + (i ? (i === nb ? 0.12 : 0) : -0.12);
      addBookcase(room, s * 4.62, z, (-s * Math.PI) / 2);
    }
  }
  for (let i = 0; i < nb; i++) {
    const z = -1 - (i + 0.5) * B;
    addCylinder(1.95, 1.95, 0.02, i % 2 ? materials.cloth2 : materials.cloth, 0, 0.012, z, 2, 64);
    addSofa(room, -1.32, z, Math.PI / 2, 2.1, i % 2 ? materials.cloth : materials.cloth2);
    addSofa(room, 1.35, z - 0.62, -Math.PI / 2, 0.98, i % 2 ? materials.cloth2 : materials.cloth);
    addSofa(room, 1.35, z + 0.62, -Math.PI / 2, 0.98, i % 2 ? materials.cloth2 : materials.cloth);
    addCylinder(0.48, 0.48, 0.04, materials.wood, 0, 0.42, z, 3, 40);
    addCylinder(0.05, 0.05, 0.4, materials.metal, 0, 0.21, z, 3, 14);
    addCylinder(0.26, 0.27, 0.02, materials.metal, 0, 0.03, z);
    addBox(0.26, 0.035, 0.36, wallMaterial('#c4694b'), 0.06, 0.46, z + 0.05).rotation.y = 0.4;
    addBox(0.24, 0.03, 0.33, wallMaterial('#f0dcc6'), 0.05, 0.493, z + 0.05).rotation.y = 0.15;
    addPendantLamp(0, 2.55, z, H, 1.5);
  }
  room.lamps = [
    [0, 2.4, -1 - B / 2, 13],
    [0, 2.4, -1 - B * 1.5, 13],
  ];
  if (room.leaf) {
    addPlant(room, 0, -room.L + 0.75, 1.2);
  }
}
