// Layout: long vaulted hall.

import {
  addEndWalls,
  addFloor,
  addLightBeams,
  addSideWalls,
  addVault,
  ceilingMaterial,
  ribGeometry,
  roomWallMaterial,
  wallSlots,
} from './shell.js';
import { addBench } from '../scene/furniture.js';
import { addPlant } from '../scene/plants.js';
import { addBox, addMesh, materials, wallProfile } from '../scene/kit.js';
import { addPiece } from '../scene/pieces.js';

export function buildGallery(room, items) {
  const nb = Math.max(2, Math.ceil(items.length / 2));
  const B = 4.2;
  const H = 3.5;
  const RY = 2.7;
  room.W = 5;
  room.L = nb * B + 2;
  room.lane = 1.85;
  const w = roomWallMaterial(room);
  const c = ceilingMaterial(room);
  addFloor(room, materials.floor);
  addSideWalls(room, H, w, c);
  addVault(room, H, RY, c, 0.3);
  addEndWalls(room, () => wallProfile(5, H, RY), w, roomWallMaterial(room, 1), 4.72, 4.4);
  const rg = ribGeometry(5, RY, 0.2);
  for (let i = 0; i <= nb; i++) {
    const z = -1 - i * B;
    addMesh(rg, c, 0, H, z - 0.12);
    for (const s of [-1, 1]) {
      addBox(0.2, H, 0.34, w, s * 4.9, H / 2, z);
    }
  }
  for (let z = -1.6; z > -room.L + 0.6; z -= 1.05) {
    addBox(2.9, 0.05, 0.05, c, 0, H + RY - 0.1, z, 1);
  }
  addLightBeams(room, 6, 1.3, 2.1);
  wallSlots(items.length, 5, B, -1 - B / 2).forEach((s, i) => addPiece(room, items[i], s));
  for (let i = 1; i < nb; i++) {
    addBench(room, 0, -1 - i * B);
  }
  if (nb < 3) {
    addBench(room, 0, -1 - B * 0.5 + 0.2, 1.6);
  }
  addPlant(room, -3.4, -room.L + 0.95, 1.15);
  addPlant(room, 3.4, -room.L + 0.95, 1.15);
}
