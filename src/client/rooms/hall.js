// The small hall that appears where the way splits or turns.

import * as THREE from 'three';
import { state } from '../state.js';
import { drawText, makeCanvas } from '../lib/canvas.js';
import { DIRECTIONS } from '../museum/floorplan.js';
import { addFloor, ceilingMaterial, roomWallMaterial } from './shell.js';
import { DOOR_HALF_WIDTH, DOOR_RISE, DOOR_SPRING, WALL_THICKNESS } from '../scene/constants.js';
import { addLeaves } from '../scene/furniture.js';
import {
  addArchTrim,
  addBox,
  addCylinder,
  addGlow,
  addGroup,
  addMesh,
  archPath,
  canvasTexture,
  extrude,
  makeGroup,
  materials,
  wallProfile,
} from '../scene/kit.js';

/* the hall where the way splits: four arches under a round skylight */
export function buildHall(room) {
  const h = (room.half = 2.8);
  const H = 4.25;
  room.W = h;
  room.L = 2 * h;
  room.lane = 0;
  const w = roomWallMaterial(room);
  const c = ceilingMaterial(room);
  addGroup(makeGroup(0, 0, -h), () => {
    for (const [d, s] of [
      [
        'back',
        {
          a: Math.PI,
        },
      ],
      ...Object.entries(DIRECTIONS).map(([k, v]) => [
        k,
        {
          a: v[2],
        },
      ]),
    ]) {
      const to = d === 'back' ? room.parent : room.kids[d];
      const open = to != null;
      const g = makeGroup(0, 0, 0, s.a);
      addGroup(g, () => {
        const p = wallProfile(h, H, 0);
        p.holes.push(archPath());
        addMesh(extrude(p, WALL_THICKNESS), w, 0, 0, -h);
        addArchTrim(-h + WALL_THICKNESS + 0.02);
        addBox(2 * h, 0.14, 0.16, materials.wood, 0, 0.07, -h + WALL_THICKNESS + 0.06, 2).visible = !open;
        addBox(2 * h, 0.12, 0.26, c, 0, H - 0.06, -h + WALL_THICKNESS + 0.1, 2);
        if (open) {
          const [cc, cg] = makeCanvas(1200, 240);
          drawText(cg, state.content.rooms[to].name, 600, 160, 130, '#f3d9b8', 'center', undefined, 1130);
          if (room.d.wall === 'light') {
            cg.clearRect(0, 0, 1200, 240);
            drawText(cg, state.content.rooms[to].name, 600, 160, 130, '#5b1a1e', 'center', undefined, 1130);
          }
          addMesh(
            new THREE.PlaneGeometry(2.5, 0.5),
            new THREE.MeshBasicMaterial({
              map: canvasTexture(cc, room.tex),
              transparent: true,
              toneMapped: false,
            }),
            0,
            3.78,
            -h + WALL_THICKNESS + 0.02,
            0,
          );
          const arm = d === 'left' || d === 'right' ? room.arm : 0;
          if (arm) {
            const L = arm;
            const m = -h - L / 2;
            for (const q of [-1, 1]) {
              addBox(0.2, DOOR_SPRING + 0.02, L, w, q * (DOOR_HALF_WIDTH + 0.1), DOOR_SPRING / 2, m);
              addBox(0.05, 0.14, L, materials.wood, q * (DOOR_HALF_WIDTH - 0.02), 0.07, m, 2);
            }
            const pt = [];
            const ix = [];
            for (let i = 0; i <= 20; i++) {
              const a = (Math.PI * i) / 20;
              pt.push(
                Math.cos(a) * DOOR_HALF_WIDTH,
                DOOR_SPRING + Math.sin(a) * DOOR_RISE,
                -h + 0.02,
                Math.cos(a) * DOOR_HALF_WIDTH,
                DOOR_SPRING + Math.sin(a) * DOOR_RISE,
                -h - L,
              );
              if (i < 20) {
                const k = i * 2;
                ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
              }
            }
            const vg = new THREE.BufferGeometry();
            vg.setAttribute('position', new THREE.Float32BufferAttribute(pt, 3));
            vg.setIndex(ix);
            vg.computeVertexNormals();
            addMesh(vg, c);
            const f = addMesh(
              new THREE.PlaneGeometry(2 * DOOR_HALF_WIDTH + 0.3, L + 0.1),
              materials.floor,
              0,
              0.001,
              m,
              2,
            );
            const u = f.geometry.attributes.uv;
            for (let i = 0; i < 4; i++) {
              u.setXY(i, u.getX(i) * 1.1, (u.getY(i) * L) / 3);
            }
            f.rotation.x = -Math.PI / 2;
            f.userData = {
              floor: 1,
              room: room.i,
            };
            state.floors.push(f);
            for (let z = 1.6; z < L - 0.5; z += 2.4) {
              addMesh(
                new THREE.SphereGeometry(0.09, 16, 12),
                materials.lamp,
                0,
                DOOR_SPRING + DOOR_RISE - 0.24,
                -h - z,
                0,
              );
              addGlow(0.9, 0.9, 0.35, 0, DOOR_SPRING + DOOR_RISE - 0.24, -h - z + 0.02);
            }
          }
        } else {
          addBox(3.4, 3.6, 0.08, materials.niche, 0, 1.8, -h - 0.32, 2);
          addGlow(3, 3.4, 0.26, 0, 1.9, -h - 0.27);
          addBox(3.2, 0.02, 0.6, materials.wood, 0, 0.012, -h, 2);
          addCylinder(0.27, 0.2, 0.5, materials.pot, 0, 0.27, -h + 0.05, 3, 28);
          addCylinder(0.022, 0.035, 1.2, materials.wood, 0, 1, -h + 0.05, 1, 8);
          addLeaves(150, 1, 0, 1.62, -h + 0.05, 0.46, 0.48);
        }
      });
    }
    const cs = new THREE.Shape();
    cs.moveTo(-h, -h);
    cs.lineTo(h, -h);
    cs.lineTo(h, h);
    cs.lineTo(-h, h);
    cs.lineTo(-h, -h);
    const ho = new THREE.Path();
    ho.absarc(0, 0, 1.35, 0, Math.PI * 2);
    cs.holes.push(ho);
    const top = addMesh(extrude(cs, 0.12), c, 0, H + 0.12, 0);
    top.rotation.x = Math.PI / 2;
    addMesh(new THREE.CylinderGeometry(1.35, 1.35, 0.7, 48, 1, true), c, 0, H + 0.4, 0);
    const o = addMesh(new THREE.CircleGeometry(1.36, 48), materials.sky, 0, H + 0.75, 0, 0);
    o.rotation.x = Math.PI / 2;
    const t = addMesh(new THREE.TorusGeometry(1.36, 0.05, 8, 64), materials.metal, 0, H - 0.01, 0, 0);
    t.rotation.x = Math.PI / 2;
    for (const [a, b] of [
      [1.62, 1.66],
      [1.74, 1.8],
    ]) {
      const m = addMesh(new THREE.RingGeometry(a, b, 72), materials.metal, 0, 0.008, 0, 2);
      m.rotation.x = -Math.PI / 2;
    }
    const st = new THREE.Shape();
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8;
      const q = i % 2 ? 0.46 : i % 4 ? 1.05 : 1.55;
      st[i ? 'lineTo' : 'moveTo'](Math.sin(a) * q, Math.cos(a) * q);
    }
    const sm = addMesh(new THREE.ShapeGeometry(st), materials.cloth, 0, 0.009, 0, 2);
    sm.rotation.x = -Math.PI / 2;
  });
  addFloor(room, materials.floor);
}

/* the floor plan, used to choose a room */
