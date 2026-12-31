// Benches, sofas, chairs, plants, trees, lamps and bookcases.

import * as THREE from 'three';
import { state } from '../state.js';
import { hashCode, spineColor } from '../features/bookshelf.js';
import { openDrinksMenu } from '../features/drinks.js';
import { drawText, fillRect, makeCanvas } from '../lib/canvas.js';
import {
  addBox,
  addContactShadow,
  addCushion,
  addCylinder,
  addGlow,
  addGroup,
  addMesh,
  canvasTexture,
  makeGroup,
  materials,
  standardMaterial,
  wallMaterial,
} from './kit.js';

export function addSeat(room, m, s) {
  const i = room.seats.push(s) - 1;
  m.traverse((o) => {
    if (o.isMesh) {
      o.userData = {
        seat: i,
        room: room.i,
      };
      state.clickable.push(o);
    }
  });
}

export function addBench(room, x, z, len = 2) {
  const g = makeGroup(x, 0, z);
  addGroup(g, () => {
    addCushion(0.86, 0.17, len, materials.cloth, 0, 0.42, 0);
    addBox(0.8, 0.06, len - 0.06, materials.wood, 0, 0.31, 0);
    for (const a of [-0.32, 0.32]) {
      for (const b of [-len / 2 + 0.15, len / 2 - 0.15]) {
        addBox(0.05, 0.29, 0.05, materials.metal, a, 0.145, b, 1);
      }
    }
    addContactShadow(1.5, len + 0.7, 0, 0);
  });
  room.solids.push([x, z, 0.75, len / 2 + 0.3]);
  addSeat(room, g, {
    x,
    z,
    yaw: null,
    y: 1.16,
  });
}

export function addSofa(room, x, z, ry, w, mat) {
  const g = makeGroup(x, 0, z, ry);
  addGroup(g, () => {
    addCushion(w, 0.24, 0.92, mat, 0, 0.28, 0);
    addCushion(w, 0.56, 0.24, mat, 0, 0.62, -0.36, 0.08);
    for (const s of [-1, 1]) {
      addCushion(0.2, 0.42, 0.9, mat, s * (w / 2 - 0.08), 0.42, 0, 0.07);
    }
    const n = w > 1.4 ? 2 : 1;
    const q = (w - 0.36) / n;
    for (let i = 0; i < n; i++) {
      addCushion(q - 0.02, 0.17, 0.66, mat, (i - (n - 1) / 2) * q, 0.47, 0.08, 0.06);
    }
    if (w > 1.4) {
      const p = addCushion(0.42, 0.4, 0.14, materials.cloth2, -w / 2 + 0.42, 0.74, -0.12, 0.06);
      p.rotation.set(-0.25, 0.2, 0.1);
    }
    for (const a of [-1, 1]) {
      for (const b of [-0.36, 0.36]) {
        addCylinder(0.025, 0.018, 0.17, materials.metal, a * (w / 2 - 0.12), 0.085, b, 1, 10);
      }
    }
    addContactShadow(w + 0.6, 1.6, 0, 0);
  });
  const n = [Math.sin(ry), Math.cos(ry)];
  const side = Math.abs(n[0]) > 0.5;
  room.solids.push([x, z, side ? 0.8 : w / 2 + 0.35, side ? w / 2 + 0.35 : 0.8]);
  addSeat(room, g, {
    x: x + n[0] * 0.12,
    z: z + n[1] * 0.12,
    yaw: ry + Math.PI,
    y: 1.14,
  });
}
export const leafGeometry = new THREE.SphereGeometry(1, 7, 5);
export function addLeaves(n, k, x, y, z, rx, ry, big = 1) {
  const m = new THREE.InstancedMesh(leafGeometry, materials.leaf, n);
  const o = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const a = i * 2.4;
    const t = (i + 0.5) / n;
    const u = 1 - 2 * t;
    const q = Math.sqrt(1 - u * u) * (0.72 + (((i * 53) % 100) / 100) * 0.3);
    o.position.set(x + Math.cos(a) * q * rx, y + u * ry, z + Math.sin(a) * q * rx);
    o.rotation.set(a, a * 1.7, i);
    o.scale.set(0.028 * k * big, 0.1 * k * big, 0.05 * k * big);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
  }
  m.castShadow = true;
  state.parentGroup.add(m);
}

export function addPlant(room, x, z, k = 1) {
  addCylinder(0.27 * k, 0.2 * k, 0.5 * k, materials.pot, x, 0.25 * k, z, 3, 28);
  addCylinder(0.022, 0.035, 1.3 * k, materials.wood, x, 1 * k, z, 1, 8);
  addLeaves(150, k, x, 1.62 * k, z, 0.48 * k, 0.5 * k);
  addContactShadow(1.1 * k, 1.1 * k, x, z);
  room.solids.push([x, z, 0.55, 0.55]);
}

export function addTree(room, x, z, h = 3.6, low) {
  addCylinder(0.95, 1, 0.42, materials.pot, x, 0.21, z);
  addCylinder(0.86, 0.86, 0.03, materials.wood, x, 0.41, z, 2);
  if (low) {
    for (const [a, b, c, q] of [
      [0, 0.3, 0, 0.62],
      [0.4, 0.1, 0.25, 0.42],
      [-0.4, 0.12, -0.2, 0.42],
      [0.05, 0.08, -0.45, 0.4],
    ]) {
      addLeaves(200, 1.2, x + a, 0.62 + b, z + c, q, q * 0.7);
    }
  } else {
    const tr = addCylinder(0.07, 0.13, h * 0.62, materials.wood, x, 0.4 + h * 0.31, z, 1, 10);
    tr.rotation.z = 0.04;
    for (const [a, b, c] of [
      [0.5, 0.4, 0.3],
      [-0.5, 0.2, -0.35],
      [0.1, 0.6, -0.4],
    ]) {
      const t = addCylinder(
        0.03,
        0.05,
        1.1,
        materials.wood,
        x + a * 0.5,
        h * 0.72 + b * 0.3,
        z + c * 0.5,
        1,
        8,
      );
      t.rotation.set(c * 0.9, 0, -a * 0.9);
    }
    for (const [a, b, c, s] of [
      [0, 0.35, 0, 1.1],
      [0.75, 0, 0.4, 0.8],
      [-0.75, -0.05, -0.35, 0.85],
      [0.1, -0.1, -0.85, 0.7],
      [-0.2, 0.1, 0.8, 0.7],
    ]) {
      addLeaves(230, 1.5, x + a, h * 0.9 + b, z + c, s, s * 0.72);
    }
  }
  const b = addMesh(new THREE.TorusGeometry(1.28, 0.2, 10, 48), materials.wood, x, 0.42, z);
  b.rotation.x = Math.PI / 2;
  b.scale.z = 0.34;
  const g = makeGroup(x, 0, z);
  addGroup(g, () => {
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      addCylinder(0.03, 0.03, 0.38, materials.metal, Math.cos(a) * 1.3, 0.19, Math.sin(a) * 1.3, 1, 8);
    }
  });
  addContactShadow(3.6, 3.6, x, z);
  room.solids.push([x, z, 1.65, 1.65]);
  addSeat(room, b, {
    x,
    z,
    yaw: 'out',
    rad: 1.3,
    y: 1.14,
  });
}

export function addPendantLamp(x, y, z, top, k = 1) {
  addMesh(new THREE.SphereGeometry(0.15 * k, 24, 16), materials.lamp, x, y, z, 0);
  addBox(0.012, top - y, 0.012, materials.metal, x, (top + y) / 2, z, 0);
  addGlow(1.1 * k, 1.1 * k, 0.35, x, y, z + 0.02);
}

export function addBookcase(room, x, z, ry, h = 2.7) {
  const si =
    room.shelves.push({
      x,
      z,
      ry,
    }) - 1;
  const g0 = makeGroup(x, 0, z, ry);
  const lib = state.content.books || [];
  const mine = [...Array(Math.min(16, lib.length))].map(
    (_, i) => lib[(si * (lib.length > 16 ? 16 : 3) + i) % lib.length],
  );
  addGroup(g0, () => {
    const w = 1.1;
    const d = 0.3;
    for (const s of [-1, 1]) {
      addBox(0.05, h, d, materials.wood, (s * w) / 2, h / 2, d / 2);
    }
    addBox(w, h, 0.03, materials.wood, 0, h / 2, 0.015);
    const n = 6;
    for (let i = 0; i <= n; i++) {
      addBox(w, 0.035, d, materials.wood, 0, 0.06 + (i * (h - 0.08)) / n, d / 2);
    }
    const cols = ['#8a2a2c', '#e2b48d', '#f0dcc6', '#c4694b', '#6b3a33', '#d8c4b4', '#7d8a62'].map(
      (c) => new THREE.Color(c),
    );
    const N = n * 15;
    const m = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1, 1),
      materials.book || (materials.book = standardMaterial('#fff', 0.8)),
      N,
    );
    const o = new THREE.Object3D();
    let k = 0;
    const real = [3, 2].map((i, k) => [i, mine.slice(k * 8, k * 8 + 8)]);
    const used = {};
    for (const [i, l] of real) {
      if (l.length) {
        const [c, cg] = makeCanvas(1024, 400);
        const y = 0.08 + (i * (h - 0.08)) / n;
        let q = -w / 2 + 0.05;
        l.forEach((b) => {
          const k = hashCode(b.id || b.title);
          const t = 0.062 + (k % 4) * 0.008;
          const bh = 0.3 + (k % 5) * 0.014;
          const [a, f] = spineColor(b);
          const X = ((q + w / 2) / w) * 1024;
          const W2 = (t / w) * 1024;
          const H2 = (bh / 0.4) * 400;
          addBox(t * 0.95, bh, 0.21, wallMaterial(a), q + t / 2, y + bh / 2, 0.175);
          cg.save();
          fillRect(cg, a, X, 400 - H2, W2 * 0.95, H2);
          cg.translate(X + W2 * 0.48, 400 - H2 + 16);
          cg.rotate(Math.PI / 2);
          drawText(cg, b.title, 0, W2 * 0.2, Math.min(40, W2 * 0.62) | 0, f, 'left', undefined, H2 - 32);
          cg.restore();
          q += t + 0.003;
        });
        used[i] = q;
        const m = new THREE.MeshStandardMaterial({
          map: canvasTexture(c, room.tex),
          transparent: true,
          roughness: 0.7,
        });
        addMesh(new THREE.PlaneGeometry(w, 0.4), m, 0, y + 0.2, 0.2815, 2);
      }
    }
    for (let i = 0; i < n; i++) {
      let q = used[i] ?? -w / 2 + 0.05;
      for (let j = 0; j < 15; j++) {
        const e = ((i * 37 + j * 61 + Math.abs((x * 10) | 0)) % 17) / 17;
        const t = 0.032 + e * 0.032;
        const bh = (h / n - 0.1) * (0.68 + 0.3 * (((j * 29 + i * 13) % 11) / 11));
        const gap = j > 10 + (i % 4) || q > 0.32;
        o.position.set(q + t / 2, 0.08 + (i * (h - 0.08)) / n + bh / 2, 0.17);
        o.scale.set(gap ? 0 : t * 0.94, gap ? 0 : bh, 0.2);
        o.updateMatrix();
        m.setMatrixAt(k, o.matrix);
        m.setColorAt(k++, cols[(i * 5 + j * 3 + ((e * 9) | 0)) % 7]);
        q += t + 0.002;
      }
    }
    m.castShadow = m.receiveShadow = true;
    state.parentGroup.add(m);
    [1, 3, 4].forEach((i, j) =>
      addMesh(
        new THREE.SphereGeometry(0.075, 16, 12),
        j % 2 ? materials.metal : materials.pot,
        0.44,
        0.16 + (i * (h - 0.08)) / n,
        0.18,
      ),
    );
  });
  g0.traverse((o) => {
    if (o.isMesh) {
      o.userData = {
        shelf: si,
        room: room.i,
      };
      state.clickable.push(o);
    }
  });
}

/* ----- café ----- */
export function addChair(room, x, z, ry, o = {}) {
  const g = makeGroup(x, 0, z, ry);
  const h = o.h || 0.44;
  addGroup(g, () => {
    addCushion(0.44, 0.08, 0.44, materials.cloth, 0, h, 0, 0.03);
    if (!o.stool) {
      addCushion(0.44, 0.42, 0.06, materials.wood, 0, h + 0.34, -0.2, 0.02);
    }
    for (const a of [-0.17, 0.17]) {
      for (const b of [-0.17, 0.17]) {
        addCylinder(0.014, 0.012, h - 0.02, o.stool ? materials.metal : materials.wood, a, h / 2, b, 1, 10);
      }
    }
    if (o.stool) {
      addMesh(new THREE.TorusGeometry(0.2, 0.01, 6, 30), materials.metal, 0, 0.24, 0).rotation.x =
        Math.PI / 2;
    }
    addContactShadow(0.9, 0.9, 0, 0);
  });
  room.solids.push([x, z, 0.42, 0.42]);
  addSeat(room, g, {
    x,
    z,
    yaw: ry + Math.PI,
    y: h + 0.72,
    acts: [
      {
        t: 'Order a drink',
        f: () => openDrinksMenu(room),
      },
    ],
  });
}
