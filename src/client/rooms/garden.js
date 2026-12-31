// Layout: open courtyard with trees.

import { state } from '../state.js';
import { PALETTES } from '../config/palettes.js';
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
import { addTree } from '../scene/furniture.js';
import { addLeaves, addPlant, addTrailing } from '../scene/plants.js';
import { addBox, materials, wallMaterial, wallProfile } from '../scene/kit.js';

export function buildGarden(room, items) {
  const nb = Math.max(2, Math.ceil(wallCount(room, items) / 2));
  const B = 4.1;
  const H = 3.3;
  room.W = 6.2;
  room.L = nb * B + 2.4;
  room.lane = 0.35;
  const w = roomWallMaterial(room);
  const c = ceilingMaterial(room);
  addFloor(room, materials.stone, 2.6);
  addSideWalls(room, H, w, null, false);
  room.lightFar = false;
  addEndWalls(room, () => wallProfile(6.2, H, 3.5), w, roomWallMaterial(room, 1), 4.55, 4);
  for (const s of [-1, 1]) {
    addBox(0.5, 0.1, room.L - 0.5, c, s * 6.3, H + 0.05, -room.L / 2);
    // ivy that hangs over the edge of the roof
    addTrailing(Math.round(room.L * 48), (t, roll) => {
      const z = -0.4 - t * (room.L - 0.8);
      const long = 0.16 + 0.34 * Math.abs(Math.sin(z * 1.9) * Math.sin(z * 0.7 + s));
      const down = roll() ** 1.5;
      return [s * (6.02 + roll() * 0.4 * (1 - down)), H + 0.16 - down * long, z, (-s * Math.PI) / 2];
    });
  }
  hangOnWalls(
    room,
    items,
    wallSlots(wallCount(room, items), 6.2, B, -1.2 - B / 2, {
      max: 4.1,
    }),
  );
  for (let i = 0; i <= nb; i++) {
    for (const s of [-1, 1]) {
      const z = -1.2 - i * B + (i ? (i === nb ? 0.1 : 0) : -0.1);
      addBox(0.62, 0.42, 1.5, wallMaterial(PALETTES[state.content.palette].clay), s * 5.88, 0.21, z);
      addLeaves(240, 0.9, s * 5.86, 0.6, z - 0.35, 0.34, 0.3);
      addLeaves(240, 0.9, s * 5.86, 0.64, z + 0.35, 0.34, 0.36);
    }
  }
  for (let i = 1; i < nb; i++) {
    for (const q of [-1, 1]) {
      if (nb < 3 || (i + (q > 0 ? 1 : 0)) % 2) {
        addTree(room, q * 3.05, -1.2 - i * B, 3.7);
      }
    }
  }
  for (let z = -1.1; z > -room.L + 1; z -= 0.62) {
    if (z > -3.2 || z < -room.L + 3.2) {
      addBox(12.6, 0.12, 0.07, materials.wood, 0, H + 0.02, z, 1);
    }
  }
  for (const z of [-3.2, -room.L + 3.2]) {
    addBox(12.6, 0.18, 0.12, materials.wood, 0, H - 0.08, z);
  }
  if (room.leaf) {
    addPlant(room, 0, -room.L + 0.75, 1.2);
  }
}
