// Layout: the photo booth.

import * as THREE from 'three';
import { state } from '../state.js';
import { PALETTES } from '../config/palettes.js';
import { openPhotoBooth } from '../features/photobooth.js';
import { addSpot } from '../features/spots.js';
import { drawText, makeCanvas } from '../lib/canvas.js';
import { buildFlatRoom } from './shell.js';
import { addMirror } from '../scene/mirror.js';
import { addBench } from '../scene/furniture.js';
import {
  addBox,
  addContactShadow,
  addCylinder,
  addGlow,
  addGroup,
  addMesh,
  archPath,
  canvasTexture,
  extrude,
  makeGroup,
  materials,
  wallMaterial,
} from '../scene/kit.js';

/* ----- photo studio ----- */
export function buildStudio(room, items) {
  const W = 5;
  const Z = 7;
  const H = 4.1;
  buildFlatRoom(room, items, W, Z, H, {
    lane: 0.4,
  });
  const acc = wallMaterial(PALETTES[state.content.palette].accent);
  const bz = -3.5;
  const b = makeGroup(-3.65, 0, bz, Math.PI / 2);
  addGroup(b, () => {
    addBox(2.9, 2.45, 0.08, acc, 0, 1.23, -0.95);
    for (const s of [-1, 1]) {
      addBox(0.08, 2.45, 1.9, acc, s * 1.45, 1.23, 0);
    }
    addBox(3.06, 0.42, 2.06, materials.wood, 0, 2.62, 0);
    addBox(2.9, 0.05, 1.9, materials.wood, 0, 0.03, 0);
    addBox(1.05, 2.4, 0.08, acc, 0.93, 1.22, 0.95);
    for (let i = 0; i < 9; i++) {
      addCylinder(0.055, 0.06, 1.75, materials.cloth, -1.36 + i * 0.1, 1.42, 0.93 + (i % 2) * 0.03, 3, 10);
    }
    addCylinder(0.018, 0.018, 1.9, materials.metal, -0.5, 2.31, 0.95, 1, 10).rotation.z = Math.PI / 2;
    addCylinder(0.2, 0.2, 0.05, materials.wood, -0.3, 0.55, -0.25, 3, 28);
    addCylinder(0.03, 0.03, 0.52, materials.metal, -0.3, 0.28, -0.25, 1, 12);
    addBox(0.62, 0.5, 0.03, materials.black, 0.95, 1.55, 1);
    addMesh(new THREE.CircleGeometry(0.09, 24), materials.mirror, 0.95, 1.6, 1.02, 0);
    [
      ['#e9b18f', 0],
      ['#f3cfa6', 1],
      ['#d9643f', 2],
    ].forEach(([c, i]) => addBox(0.14, 0.3, 0.012, wallMaterial(c), 0.75 + i * 0.2, 1.02, 1.0));
    const [c, g] = makeCanvas(1200, 170);
    drawText(g, 'Photo booth', 600, 128, 130, '#ffe3bd', 'center');
    addMesh(
      new THREE.PlaneGeometry(2.4, 0.34),
      new THREE.MeshBasicMaterial({
        map: canvasTexture(c, room.tex),
        transparent: true,
        toneMapped: false,
      }),
      0,
      2.62,
      1.045,
      0,
    );
    for (let i = 0; i < 12; i++) {
      for (const y of [2.45, 2.79]) {
        addMesh(new THREE.SphereGeometry(0.026, 10, 8), materials.lamp, -1.43 + i * 0.26, y, 1.05, 0);
      }
    }
    addGlow(3.6, 1.6, 0.35, 0, 2.62, 1.06);
    addContactShadow(3.8, 3, 0, 0);
  });
  addSpot(room, b, {
    x: -2.7,
    z: bz,
    ry: Math.PI / 2,
    label: 'Step into the photo booth',
    range: 2.4,
    stand: 1.7,
    pitch: 0.02,
    act: () => openPhotoBooth('strip'),
  });
  room.solids.push([-3.65, bz, 1.35, 1.85]);
  const mr = makeGroup(W - 0.04, 0, bz, -Math.PI / 2);
  addGroup(mr, () => {
    const q = makeGroup(0, 0.55, 0);
    addGroup(q, () => {
      addMesh(
        new THREE.ShapeGeometry(new THREE.Shape(archPath(0.75, 1.25, 0.7).getPoints(40)), 40),
        materials.mirror,
        0,
        0,
        0.03,
        0,
      );
      addMirror(
        room,
        new THREE.ShapeGeometry(new THREE.Shape(archPath(0.75, 1.25, 0.7).getPoints(40)), 40),
        0,
        0,
        0.034,
      );
      const o = new THREE.Shape(archPath(0.81, 1.27, 0.75).getPoints(40));
      const h = archPath(0.74, 1.25, 0.69);
      o.holes.push(h);
      addMesh(extrude(o, 0.06), materials.metal, 0, -0.03, 0, 1);
    });
    for (const x of [-1.15, 1.15]) {
      addMesh(new THREE.SphereGeometry(0.12, 18, 12), materials.lamp, x, 1.75, 0.14, 0);
      addGlow(1.1, 1.1, 0.35, x, 1.75, 0.16);
    }
  });
  addSpot(room, mr, {
    x: W - 0.1,
    z: bz,
    ry: -Math.PI / 2,
    label: 'Take a mirror selfie',
    mirror: true,
    range: 1.9,
    stand: 1.9,
    pitch: 0,
    act: () => openPhotoBooth('single'),
  });
  addBench(room, 3.95, -1.35, 1.5);
  addBench(room, 3.95, -5.65, 1.5);
  addGroup(makeGroup(1.9, 0, -5.9, -2.2), () => {
    addMesh(new THREE.TorusGeometry(0.27, 0.035, 12, 48), materials.lamp, 0, 1.65, 0, 0);
    addGlow(1.3, 1.3, 0.35, 0, 1.65, 0.02);
    addCylinder(0.015, 0.015, 1.4, materials.black, 0, 0.7, 0, 1, 10);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1;
      const l = addCylinder(
        0.012,
        0.012,
        0.6,
        materials.black,
        Math.cos(a) * 0.18,
        0.24,
        Math.sin(a) * 0.18,
        1,
        8,
      );
      l.rotation.set(-Math.sin(a) * 0.65, 0, Math.cos(a) * 0.65);
    }
  });
  room.solids.push([1.9, -5.9, 0.45, 0.45]);
}
