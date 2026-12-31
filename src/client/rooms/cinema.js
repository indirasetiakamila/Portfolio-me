// Layout: a big screen, seats and popcorn.

import * as THREE from 'three';
import { state } from '../state.js';
import { PALETTES } from '../config/palettes.js';
import { popcornMesh } from '../features/drinks.js';
import { drawScreen, openFilmList } from '../features/films.js';
import { holdItem } from '../features/handheld.js';
import { playTone } from '../features/sound.js';
import { addSpot } from '../features/spots.js';
import { drawText, fillRect, makeCanvas } from '../lib/canvas.js';
import { buildFlatRoom } from './shell.js';
import { addSeat } from '../scene/furniture.js';
import {
  addBox,
  addCushion,
  addCylinder,
  addGlow,
  addGroup,
  addMesh,
  buildInto,
  canvasTexture,
  makeGroup,
  materials,
  wallMaterial,
} from '../scene/kit.js';
import { showToast } from '../ui/toast.js';

export function buildCinema(room, items) {
  const W = 6;
  const Z = 9.2;
  const H = 4.4;
  buildFlatRoom(room, items, W, Z, H, {
    lane: 0.35,
    sky: false,
    lamp: 5,
  });
  room.dim = 0.42;
  const cz = -Z / 2 - 0.1;
  const c0 = makeCanvas(1400, 720);
  room.screen = {
    c: c0[0],
    g: c0[1],
    t: canvasTexture(c0[0], room.tex),
  };
  const sc = makeGroup(-W + 0.1, 2.1, cz, Math.PI / 2);
  addGroup(sc, () => {
    addBox(6, 3.14, 0.05, materials.black, 0, 0, -0.03);
    addMesh(
      new THREE.PlaneGeometry(5.8, 2.98),
      new THREE.MeshBasicMaterial({
        map: room.screen.t,
        toneMapped: false,
      }),
      0,
      0,
      0.01,
      0,
    );
    addGlow(8.6, 5, 0.2, 0, 0, -0.05);
  });
  addSpot(room, sc, {
    x: -W + 0.1,
    z: cz,
    ry: Math.PI / 2,
    label: 'Pick a film',
    range: 3.6,
    stand: 4.4,
    pitch: 0.05,
    act: openFilmList,
  });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      addCylinder(0.09, 0.1, 3.7, materials.cloth, -W + 0.2, 1.9, cz + s * (3.12 + i * 0.13), 3, 12);
    }
  }
  addBox(0.3, 0.34, 8.1, materials.cloth, -W + 0.2, 3.86, cz);
  [0, 1, 2].forEach((k) => {
    const x = 2.1 + k * 1.3;
    const h = k * 0.24;
    if (h) {
      addBox(1.3, h, 5.6, wallMaterial(PALETTES[state.content.palette].ink), x, h / 2, cz);
    }
    for (let i = 0; i < 4; i++) {
      const z = cz - 1.95 + i * 1.3;
      const g = makeGroup(x, h, z, -Math.PI / 2);
      addGroup(g, () => {
        addCushion(0.78, 0.2, 0.7, materials.cloth, 0, 0.4, 0, 0.06);
        addCushion(0.78, 0.74, 0.2, materials.cloth, 0, 0.84, -0.34, 0.07);
        for (const s of [-1, 1]) {
          addCushion(0.13, 0.34, 0.7, materials.wood, s * 0.46, 0.5, 0, 0.03);
        }
        addBox(0.84, 0.3, 0.6, materials.black, 0, 0.15, 0);
        addCylinder(0.045, 0.045, 0.02, materials.metal, 0.46, 0.68, 0.2, 1, 16);
      });
      addSeat(room, g, {
        x: x - 0.05,
        z,
        yaw: Math.PI / 2,
        y: 1.2 + h,
        acts: [
          {
            t: 'Pick a film',
            f: openFilmList,
          },
        ],
      });
    }
  });
  room.solids.push([3.7, cz, 2.45, 2.95]);
  const bm = new THREE.Mesh(new THREE.ConeGeometry(2.7, 9.4, 4, 1, true), state.beamMaterial);
  bm.position.set(-0.9, 2.75, cz);
  bm.rotation.set(0, 0, -Math.PI / 2);
  bm.scale.set(0.55, 1, 1);
  bm.rotation.order = 'XYZ';
  room.g.add(bm);
  buildInto(room.g, () => {
    addCushion(0.5, 0.3, 0.36, materials.black, W - 0.4, 3.1, cz, 0.04);
    addCylinder(0.08, 0.08, 0.1, materials.metal, W - 0.7, 3.1, cz, 1, 20).rotation.z = Math.PI / 2;
    for (const z of [-1.1, -Z + 0.5]) {
      for (const s of [-1, 1]) {
        addMesh(new THREE.SphereGeometry(0.09, 16, 12), materials.lamp, s * (W - 0.14), 2.5, z, 0);
        addGlow(1, 1, 0.35, s * (W - 0.2), 2.5, z);
      }
    }
  });
  const cart = makeGroup(3.6, 0, -0.95);
  addGroup(cart, () => {
    const [c, x] = makeCanvas(256, 64);
    for (let i = 0; i < 8; i++) {
      fillRect(x, i % 2 ? '#fbf0e2' : '#8f2526', i * 32, 0, 32, 64);
    }
    addBox(
      0.9,
      0.8,
      0.55,
      new THREE.MeshStandardMaterial({
        map: canvasTexture(c, room.tex),
        roughness: 0.7,
      }),
      0,
      0.5,
      0,
    );
    addBox(0.84, 0.62, 0.5, materials.glass, 0, 1.22, 0, 0);
    addBox(0.96, 0.1, 0.62, materials.cloth, 0, 1.58, 0);
    addBox(0.96, 0.05, 0.62, materials.metal, 0, 0.92, 0);
    const n = 150;
    const m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 7, 5), materials.foam, n);
    const o = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const a = i * 2.4;
      o.position.set(
        Math.cos(a) * 0.37 * Math.sqrt((i % 50) / 50),
        0.97 + (i / n) * 0.26,
        Math.sin(a) * 0.2 * Math.sqrt((i % 50) / 50),
      );
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    state.parentGroup.add(m);
    const [c2, g2] = makeCanvas(512, 96);
    drawText(g2, 'Popcorn', 256, 72, 74, '#f3d9b8', 'center');
    addMesh(
      new THREE.PlaneGeometry(0.52, 0.098),
      new THREE.MeshBasicMaterial({
        map: canvasTexture(c2, room.tex),
        transparent: true,
        toneMapped: false,
      }),
      0,
      1.58,
      0.315,
      0,
    ).position.z = -0.315;
    for (const a of [-0.36, 0.36]) {
      addMesh(new THREE.TorusGeometry(0.12, 0.02, 8, 24), materials.metal, a, 0.13, 0.3);
    }
  });
  cart.rotation.y = Math.PI;
  cart.position.z = -1;
  room.solids.push([3.6, -1, 0.75, 0.6]);
  addSpot(room, cart, {
    x: 3.6,
    z: -1.3,
    ry: Math.PI,
    label: 'Grab popcorn',
    range: 2,
    stand: 1.3,
    act: () => {
      for (let i = 0; i < 9; i++) {
        playTone(700 + Math.random() * 900, 240, 0.05, 0.13, 'square', i * 0.09 + Math.random() * 0.05);
      }
      holdItem('popcorn', 'Popcorn', popcornMesh());
      showToast('Fresh popcorn. Try not to finish it before the film.');
    },
  });
  drawScreen(room);
}
