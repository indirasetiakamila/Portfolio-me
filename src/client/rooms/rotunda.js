// Layout: round room with a dome.

import * as THREE from 'three';
import { state } from '../state.js';
import { PALETTES, WALLS } from '../config/palettes.js';
import { addEndWalls, addFloor, ceilingMaterial, hangOnWalls, roomWallMaterial, wallCount } from './shell.js';
import { WALL_THICKNESS } from '../scene/constants.js';
import { addTree } from '../scene/furniture.js';
import { addMesh, materials, standardMaterial, wallMaterial, wallProfile } from '../scene/kit.js';

export function buildRotunda(room, items) {
  const total = wallCount(room, items);
  const side = Math.max(1, Math.ceil(total / 2));
  const H = 4.2;
  let Q = 5.4;
  let al;
  for (; ; Q += 0.2) {
    al = Math.asin(2.1 / Q);
    if ((Math.PI - 2 * al) * Q >= side * 3.3 + 0.3) {
      break;
    }
  }
  const c0 = Math.sqrt(Q * Q - 2.1 * 2.1) + WALL_THICKNESS;
  room.W = Q;
  room.L = 2 * c0;
  room.round = c0;
  room.lane = 2.6;
  const w = roomWallMaterial(room);
  const c = ceilingMaterial(room);
  const zc = -c0;
  addFloor(room, materials.floor);
  room.lightFar = room.d.wall === 'light';
  const wm = wallMaterial(PALETTES[state.content.palette][WALLS[room.d.wall][1]], true);
  for (const a of [al, Math.PI + al]) {
    addMesh(new THREE.CylinderGeometry(Q, Q, H, 40, 1, true, a, Math.PI - 2 * al), wm, 0, H / 2, zc);
    for (const [h, y, R1, mt] of [
      [0.14, 0.07, Q - 0.05, materials.wood],
      [0.1, H - 0.05, Q - 0.12, c],
    ]) {
      addMesh(
        new THREE.CylinderGeometry(R1, R1, h, 48, 1, true, a, Math.PI - 2 * al),
        mt === materials.wood
          ? materials.wood2 ||
              (materials.wood2 = standardMaterial('#5a3524', 0.5, 0, 0.45, {
                side: THREE.DoubleSide,
              }))
          : mt,
        0,
        y,
        zc,
        2,
      );
    }
  }
  const dg = new THREE.SphereGeometry(Q, 56, 24, 0, Math.PI * 2, 0.3, Math.PI / 2 - 0.3);
  const dp = dg.attributes.position;
  const dl = c0 - WALL_THICKNESS - 0.01;
  for (let i = 0; i < dp.count; i++) {
    dp.setZ(i, Math.max(-dl, Math.min(dl, dp.getZ(i))));
  }
  const dome = addMesh(dg, c, 0, H, zc);
  dome.scale.y = 0.62;
  const oy = H + Math.cos(0.3) * Q * 0.62;
  const o = addMesh(new THREE.CircleGeometry(Math.sin(0.3) * Q, 48), materials.sky, 0, oy, zc, 0);
  o.rotation.x = Math.PI / 2;
  const tr = addMesh(
    new THREE.TorusGeometry(Math.sin(0.3) * Q, 0.07, 8, 64),
    materials.metal,
    0,
    oy - 0.02,
    zc,
    0,
  );
  tr.rotation.x = Math.PI / 2;
  for (let i = 0; i < 16; i++) {
    const p = [];
    for (let j = 0; j <= 12; j++) {
      const t = 0.3 + ((Math.PI / 2 - 0.3) * j) / 12;
      p.push(new THREE.Vector3(0, Math.cos(t) * Q * 0.62, Math.sin(t) * (Q - 0.02)));
    }
    const m = addMesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 14, 0.05, 6), c, 0, H, zc, 2);
    m.rotation.y = ((i + 0.5) * Math.PI) / 8;
  }
  addEndWalls(room, () => wallProfile(2.35, H + 0.08, 0), w, w, 3.8, 2.2);
  for (const [a, b] of [
    [2.1, 2.14],
    [Q - 1.2, Q - 1.12],
  ]) {
    const m = addMesh(new THREE.RingGeometry(a, b, 80), materials.metal, 0, 0.008, zc, 2);
    m.rotation.x = -Math.PI / 2;
  }
  const places = [...Array(total)].map((_, i) => {
    const s = i % 2 ? 1 : -1;
    const k = i >> 1;
    const m = s < 0 ? Math.ceil(total / 2) : total >> 1;
    const arc = Math.PI - 2 * al;
    const a = al + (arc * (k + 0.5)) / m;
    const x = s * Math.sin(a) * (Q - 0.16);
    const z = zc + Math.cos(a) * (Q - 0.16);
    return {
      x,
      z,
      ry: Math.atan2(-x, zc - z),
      max: Q - 0.4,
      off: 0.5,
    };
  });
  hangOnWalls(room, items, places);
  addTree(room, 0, zc, 0, true);
}
