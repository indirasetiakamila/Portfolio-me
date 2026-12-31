// Layout: a bar with drinks to order.

import * as THREE from 'three';
import { state } from '../state.js';
import { PALETTES } from '../config/palettes.js';
import { DRINKS, openDrinksMenu } from '../features/drinks.js';
import { addSpot } from '../features/spots.js';
import { drawText, fillCircle, fillRect, makeCanvas } from '../lib/canvas.js';
import { buildFlatRoom } from './shell.js';
import { addChair, addPendantLamp } from '../scene/furniture.js';
import { addLeaves } from '../scene/plants.js';
import {
  addBox,
  addCushion,
  addCylinder,
  addGroup,
  addMesh,
  canvasTexture,
  makeGroup,
  materials,
  wallMaterial,
} from '../scene/kit.js';

export function buildCafe(room, items) {
  const W = 5;
  const Z = 7.4;
  const H = 4.1;
  buildFlatRoom(room, items, W, Z, H, {
    lane: 0.3,
    lamp: 7,
  });
  const X = 3.15;
  const cz = -3.7;
  const LB = 5;
  const bar = makeGroup(X, 0, cz);
  addGroup(bar, () => {
    addBox(0.62, 1.02, LB, materials.wood, 0, 0.51, 0);
    for (let i = 0; i < 17; i++) {
      addBox(
        0.02,
        0.86,
        0.2,
        wallMaterial(PALETTES[state.content.palette].accent),
        -0.32,
        0.5,
        -LB / 2 + 0.3 + i * 0.275,
      );
    }
    addCushion(0.84, 0.06, LB + 0.16, wallMaterial(PALETTES[state.content.palette].vault), 0, 1.05, 0, 0.02);
    addBox(0.03, 0.03, LB, materials.metal, -0.42, 0.2, 0);
    addCushion(0.44, 0.42, 0.8, materials.metal, 0.05, 1.3, 1.15, 0.04);
    addBox(0.3, 0.1, 0.7, materials.black, -0.05, 1.36, 1.15);
    for (const q of [-0.2, 0.2]) {
      addCylinder(0.035, 0.035, 0.05, materials.black, -0.16, 1.3, 1.15 + q, 1, 16);
      addBox(0.03, 0.02, 0.16, materials.wood, -0.24, 1.31, 1.15 + q);
    }
    for (let i = 0; i < 6; i++) {
      addCylinder(
        0.035,
        0.028,
        0.05,
        materials.ceramic,
        0.02 + (i > 2 ? 0.13 : 0),
        1.54,
        0.93 + (i % 3) * 0.2,
        1,
        16,
      );
    }
    addCylinder(0.18, 0.18, 0.02, materials.wood, 0, 1.1, -1.7, 3, 32);
    addMesh(new THREE.SphereGeometry(0.19, 28, 14, 0, 7, 0, Math.PI / 2), materials.glass, 0, 1.11, -1.7, 0);
    addCylinder(0.12, 0.12, 0.09, wallMaterial('#8a4b32'), 0, 1.155, -1.7, 1, 28);
    addCylinder(0.12, 0.12, 0.02, materials.foam, 0, 1.21, -1.7, 1, 28);
    for (let i = 0; i < 6; i++) {
      addMesh(
        new THREE.SphereGeometry(0.014, 10, 8),
        wallMaterial('#b0312f'),
        Math.cos(i) * 0.08,
        1.23,
        -1.7 + Math.sin(i) * 0.08,
        0,
      );
    }
    addCylinder(0.08, 0.05, 0.08, wallMaterial('#5a6b3c'), 0.05, 1.12, -0.95, 3, 24);
    addCylinder(0.02, 0.03, 0.11, wallMaterial('#dcb87e'), 0.2, 1.14, -0.95, 3, 14);
    addCylinder(0.05, 0.05, 0.13, wallMaterial('#8ba05a'), 0.12, 1.145, -1.18, 3, 20);
  });
  addSpot(room, bar, {
    x: X - 0.3,
    z: cz,
    ry: -Math.PI / 2,
    label: 'Order a drink',
    range: 2.3,
    stand: 1.6,
    act: () => openDrinksMenu(room),
  });
  room.solids.push([X, cz, 0.7, LB / 2 + 0.35]);
  room.solids.push([W - 0.6, cz, 0.9, LB / 2 + 0.3]);
  room.brew = {
    x: X - 0.18,
    y: 1.08,
    z: cz + 0.25,
  };
  {
    const [c, g] = makeCanvas(1400, 560);
    fillRect(g, '#2b1614', 0, 0, 1400, 560, 10);
    drawText(g, 'Today’s drinks', 70, 100, 74, '#f3d9b8');
    DRINKS.forEach((d, i) => {
      const x = 70 + (i > 3 ? 670 : 0);
      const y = 200 + (i % 4) * 88;
      fillCircle(g, d[2], x + 18, y - 14, 18);
      fillCircle(g, d[3], x + 18, y - 14, 8);
      drawText(g, d[0], x + 58, y, 44, '#fbeedd', 'left', undefined, 560);
    });
    const b = makeGroup(W - 0.05, 2.45, cz, -Math.PI / 2);
    addGroup(b, () => {
      addBox(4.1, 1.72, 0.05, materials.wood, 0, 0, 0);
      addMesh(
        new THREE.PlaneGeometry(3.95, 1.58),
        new THREE.MeshBasicMaterial({
          map: canvasTexture(c, room.tex),
          toneMapped: false,
        }),
        0,
        0,
        0.03,
        0,
      );
      addBox(4.1, 0.05, 0.26, materials.wood, 0, -1.05, 0.12);
      for (let i = 0; i < 14; i++) {
        addCylinder(
          0.045,
          0.036,
          0.09,
          i % 3 ? materials.ceramic : wallMaterial(PALETTES[state.content.palette].clay),
          -1.85 + i * 0.285,
          -0.98,
          0.12,
          1,
          16,
        );
      }
    });
    addSpot(room, b, {
      x: X - 0.3,
      z: cz,
      ry: -Math.PI / 2,
      label: 'Order a drink',
      range: 0,
      stand: 1.6,
      act: () => openDrinksMenu(room),
    });
  }
  for (const q of [-1.5, 0, 1.5]) {
    addPendantLamp(X - 0.1, 2.55, cz + q, H, 0.9);
    addChair(room, 2.25, cz + q, Math.PI / 2, {
      stool: 1,
      h: 0.72,
    });
  }
  for (const z of [-2.1, -5.3]) {
    const x = -3;
    addCylinder(0.48, 0.48, 0.04, wallMaterial(PALETTES[state.content.palette].vault), x, 0.74, z, 3, 40);
    addCylinder(0.035, 0.035, 0.72, materials.metal, x, 0.37, z, 3, 14);
    addCylinder(0.24, 0.26, 0.03, materials.metal, x, 0.03, z, 3, 28);
    addCylinder(0.045, 0.055, 0.12, materials.pot, x + 0.1, 0.82, z, 3, 18);
    addLeaves(34, 0.42, x + 0.1, 0.94, z, 0.07, 0.07);
    room.solids.push([x, z, 0.65, 0.65]);
    addChair(room, x, z + 0.78, Math.PI);
    addChair(room, x, z - 0.78, 0);
    addPendantLamp(x, 2.35, z, H, 1.1);
  }
  room.lamps = [
    [2, 2.6, cz, 6],
    [-2.6, 2.3, cz, 6],
  ];
}
