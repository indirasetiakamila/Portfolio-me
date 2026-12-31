// Layout: open courtyard with trees.

import * as THREE from 'three';
import { state } from '../state.js';
import { PALETTES } from '../config/palettes.js';
import {
  addEndWalls,
  addFloor,
  addSideWalls,
  ceilingMaterial,
  roomWallMaterial,
  wallSlots,
} from './shell.js';
import { addLeaves, addPlant, addTree, leafGeometry } from '../scene/furniture.js';
import { addBox, materials, wallMaterial, wallProfile } from '../scene/kit.js';
import { addPiece } from '../scene/pieces.js';

export function buildGarden(room, items) {
  const nb = Math.max(2, Math.ceil(items.length / 2));
  const B = 4.6;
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
    const n = Math.round(room.L * 52);
    const m = new THREE.InstancedMesh(leafGeometry, materials.leaf, n);
    const o = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const a = i * 2.4;
      o.position.set(
        s * (6.28 + Math.cos(a) * 0.24),
        H + 0.12 + (((i * 37) % 100) / 100) * 0.42 + Math.sin(i * 0.13) * 0.08,
        -0.4 - ((i * 0.618) % 1) * (room.L - 0.8),
      );
      o.rotation.set(a, i, a * 1.3);
      o.scale.set(0.03, 0.13, 0.07);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    state.parentGroup.add(m);
  }
  wallSlots(items.length, 6.2, B, -1.2 - B / 2, {
    max: 4.1,
  }).forEach((s, i) => addPiece(room, items[i], s));
  for (let i = 0; i <= nb; i++) {
    for (const s of [-1, 1]) {
      const z = -1.2 - i * B + (i ? (i === nb ? 0.1 : 0) : -0.1);
      addBox(0.62, 0.42, 1.5, wallMaterial(PALETTES[state.content.palette].clay), s * 5.88, 0.21, z);
      addLeaves(170, 1.1, s * 5.86, 0.62, z - 0.35, 0.36, 0.3);
      addLeaves(170, 1.1, s * 5.86, 0.66, z + 0.35, 0.36, 0.34);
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
