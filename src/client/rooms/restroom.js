// Layout: toilets, sinks and a hand dryer. They all work.

import * as THREE from 'three';
import { state } from '../state.js';
import { PALETTES } from '../config/palettes.js';
import { openPhotoBooth } from '../features/photobooth.js';
import { playNoise, playTone } from '../features/sound.js';
import { addSpot } from '../features/spots.js';
import { buildFlatRoom, prepareMaterials } from './shell.js';
import { animate } from '../scene/animations.js';
import { addMirror } from '../scene/mirror.js';
import { addSeat } from '../scene/furniture.js';
import {
  addBox,
  addContactShadow,
  addCushion,
  addCylinder,
  addGlow,
  addGroup,
  addMesh,
  makeGroup,
  materials,
  standardMaterial,
  wallMaterial,
} from '../scene/kit.js';
import { showToast } from '../ui/toast.js';

/* ----- restroom ----- */
export const restroomVisit = {
  did: false,
  flushed: true,
  washed: true,
};
export function addToilet(room, x, z, ry) {
  const g = makeGroup(x, 0, z, ry);
  const me = {};
  addGroup(g, () => {
    const P = [
      [0.02, 0],
      [0.17, 0],
      [0.15, 0.1],
      [0.12, 0.2],
      [0.17, 0.3],
      [0.23, 0.4],
      [0.23, 0.43],
      [0.17, 0.43],
      [0.15, 0.34],
      [0.06, 0.27],
      [0.01, 0.26],
    ].map((p) => new THREE.Vector2(...p));
    const b = addMesh(new THREE.LatheGeometry(P, 36), materials.ceramic, 0, 0, 0.12);
    b.scale.z = 1.24;
    const s = addMesh(new THREE.TorusGeometry(0.195, 0.032, 10, 40), materials.wood, 0, 0.445, 0.12);
    s.rotation.x = Math.PI / 2;
    s.scale.set(1, 1.24, 0.6);
    me.water = addMesh(new THREE.CircleGeometry(0.13, 28), materials.water, 0, 0.325, 0.12, 0);
    me.water.rotation.x = -Math.PI / 2;
    addCushion(0.46, 0.4, 0.2, materials.ceramic, 0, 0.68, -0.24, 0.04);
    addCushion(0.5, 0.05, 0.24, materials.ceramic, 0, 0.9, -0.24, 0.02);
    addCushion(0.4, 0.46, 0.04, materials.wood, 0, 0.69, -0.11, 0.015);
    me.poo = new THREE.Group();
    me.poo.position.set(0, 0.33, 0.12);
    state.parentGroup.add(me.poo);
    me.poo.visible = false;
    addGroup(me.poo, () => {
      [
        [0.075, 0.035, 0],
        [0.052, 0.03, 0.045],
        [0.028, 0.024, 0.085],
      ].forEach(([a, b, y]) => {
        const t = addMesh(new THREE.TorusGeometry(a, b, 10, 22), materials.poo, 0, y, 0, 1);
        t.rotation.x = Math.PI / 2;
      });
      addMesh(new THREE.ConeGeometry(0.022, 0.06, 12), materials.poo, 0, 0.13, 0, 1);
    });
    addContactShadow(1, 1.1, 0, 0.05);
  });
  const n = [Math.sin(ry), Math.cos(ry)];
  const btn = addGroup(makeGroup(x, 0, z, ry), () => {
    addCylinder(0.045, 0.045, 0.03, materials.metal, 0, 0.94, -0.24, 1, 20);
  });
  const flush = () => {
    playNoise(2.6, 1400, 260, 0.32, 0.6);
    playTone(210, 70, 2.2, 0.06, 'triangle');
    const had = me.poo.visible;
    animate(
      2.3,
      (k) => {
        me.water.rotation.z = k * 16;
        me.water.scale.setScalar(1 - 0.35 * Math.sin(k * Math.PI));
        if (had) {
          me.poo.rotation.y = k * 20;
          me.poo.scale.setScalar(Math.max(0.01, 1 - k * 1.25));
          me.poo.position.y = 0.33 - k * 0.1;
        }
      },
      () => {
        me.poo.visible = false;
        me.poo.scale.setScalar(1);
        me.poo.position.y = 0.33;
      },
    );
    restroomVisit.flushed = true;
    showToast(had ? 'Whoosh. Gone forever.' : 'Whoosh. Very clean already.');
  };
  const poop = () => {
    if (me.poo.visible) {
      return showToast('You already did. Time to flush.');
    }
    showToast('Take your time…');
    playTone(130, 85, 0.5, 0.1, 'sawtooth', 0.2);
    animate(
      1.5,
      () => {},
      () => {
        playTone(620, 140, 0.16, 0.32);
        playNoise(0.25, 900, 300, 0.1);
        me.poo.visible = true;
        restroomVisit.did = true;
        restroomVisit.flushed = restroomVisit.washed = false;
        showToast(
          ['Plop. Well done.', 'Plop. A masterpiece.', 'Plop. The whole building is proud of you.'][
            (Math.random() * 3) | 0
          ],
        );
        state.framesToDraw = 4;
      },
    );
  };
  room.solids.push([x + n[0] * 0.1, z, 0.55, 0.5]);
  addSeat(room, g, {
    x: x + n[0] * 0.2,
    z: z + n[1] * 0.2,
    yaw: ry + Math.PI,
    y: 1.08,
    label: 'Sit on the toilet',
    acts: [
      {
        t: 'Poop',
        f: poop,
      },
      {
        t: 'Flush',
        f: flush,
      },
    ],
  });
  addSpot(room, btn, {
    x: x + n[0] * 0.1,
    z,
    ry,
    label: 'Flush',
    range: 1.6,
    act: flush,
  });
}

export function buildRestroom(room, items) {
  const W = 4.3;
  const Z = 6.6;
  const H = 4.1;
  prepareMaterials();
  buildFlatRoom(room, items, W, Z, H, {
    floor: materials.check,
    rep: 2.2,
    lane: 0.35,
    skirt: false,
  });
  for (const s of [-1, 1]) {
    const m = addBox(0.05, 1.45, room.L - 0.5, materials.tiles, s * (W - 0.02), 0.725, -room.L / 2);
    const u = m.geometry.attributes.uv;
    for (let i = 0; i < u.count; i++) {
      u.setXY(i, (u.getX(i) * room.L) / 1.5, u.getY(i) * 1);
    }
    addBox(0.09, 0.05, room.L - 0.5, materials.wood, s * (W - 0.03), 1.47, -room.L / 2);
  }
  for (const z of [-0.95, -2.75, -4.55]) {
    addBox(1.7, 1.95, 0.05, materials.wood, -W + 0.85, 1.12, z);
    room.solids.push([-W + 0.85, z, 0.95, 0.3]);
  }
  [-1.85, -3.65].forEach((z) => {
    for (const q of [-1, 1]) {
      addBox(0.06, 2.1, 0.2, materials.wood, -W + 1.7, 1.05, z + q * 0.82);
    }
    addBox(1.75, 0.07, 1.8, materials.wood, -W + 0.88, 2.12, z);
    const d = makeGroup(-W + 1.7, 0, z + 0.72, -1.95);
    addGroup(d, () => {
      addBox(0.045, 1.6, 1.24, wallMaterial(PALETTES[state.content.palette].accent), 0, 1.05, -0.62);
      addMesh(new THREE.SphereGeometry(0.035, 14, 10), materials.metal, 0.05, 1.02, -1.12);
    });
    addToilet(room, -W + 0.45, z, Math.PI / 2);
    addCylinder(0.06, 0.06, 0.12, materials.foam, -W + 0.35, 0.75, z + 0.72, 1, 18).rotation.x = Math.PI / 2;
  });
  const X = W - 0.32;
  const cz = -2.6;
  addCushion(0.62, 0.12, 3.5, wallMaterial(PALETTES[state.content.palette].vault), X, 0.88, cz, 0.03);
  addBox(0.5, 0.6, 3.3, materials.wood, X + 0.04, 0.52, cz);
  room.solids.push([X, cz, 0.65, 1.95]);
  const mi = addBox(0.04, 1.25, 3.3, materials.mirror, W - 0.05, 1.85, cz, 0);
  addMirror(room, new THREE.PlaneGeometry(3.3, 1.25), W - 0.09, 1.85, cz, -Math.PI / 2);
  const mg = makeGroup(W - 0.075, 1.85, cz, -Math.PI / 2);
  addGroup(mg, () => {
    for (const q of [-1, 1]) {
      addBox(3.42, 0.06, 0.07, materials.metal, 0, q * 0.65, 0);
      addBox(0.06, 1.36, 0.07, materials.metal, q * 1.68, 0, 0);
      addMesh(new THREE.SphereGeometry(0.1, 18, 12), materials.lamp, q * 1.95, 0.2, 0.1, 0);
      addGlow(0.9, 0.9, 0.35, q * 1.95, 0.2, 0.12);
    }
  });
  addSpot(room, mi, {
    x: W - 0.1,
    z: cz,
    ry: -Math.PI / 2,
    label: 'Take a mirror selfie',
    mirror: true,
    range: 1.5,
    pitch: 0,
    stand: 1.7,
    act: () => openPhotoBooth('single'),
  });
  for (const z of [cz + 0.85, cz - 0.85]) {
    const sk = addGroup(makeGroup(X - 0.02, 0.95, z), () => {
      const b = addMesh(
        new THREE.SphereGeometry(0.21, 30, 14, 0, 7, Math.PI / 2, Math.PI / 2),
        standardMaterial('#fbf7f0', 0.16, 0, 0.9, {
          side: THREE.DoubleSide,
        }),
        0,
        0.02,
        0,
      );
      b.scale.y = 0.55;
      addMesh(new THREE.TorusGeometry(0.21, 0.022, 10, 36), materials.ceramic, 0, 0.02, 0).rotation.x =
        Math.PI / 2;
      addBox(0.04, 0.24, 0.04, materials.metal, 0.26, 0.12, 0);
      addBox(0.2, 0.03, 0.035, materials.metal, 0.17, 0.24, 0);
    });
    const wt = addCylinder(0.014, 0.018, 0.22, materials.water, X + 0.06, 1.07, z, 0, 10);
    wt.visible = false;
    const foam = makeGroup(X - 0.02, 1, z);
    addGroup(foam, () => {
      for (let i = 0; i < 12; i++) {
        addMesh(
          new THREE.SphereGeometry(0.03 + (i % 3) * 0.014, 10, 8),
          materials.foam,
          Math.sin(i * 2.4) * 0.11,
          0.01 + (i % 4) * 0.02,
          Math.cos(i * 2.4) * 0.11,
          0,
        );
      }
    });
    foam.visible = false;
    addCylinder(
      0.035,
      0.04,
      0.14,
      wallMaterial(PALETTES[state.content.palette].clay),
      X + 0.12,
      1.01,
      z + 0.36,
      3,
      18,
    );
    addSpot(room, sk, {
      x: X,
      z,
      ry: -Math.PI / 2,
      label: 'Wash your hands',
      range: 1.7,
      act: () => {
        if (wt.visible) {
          return;
        }
        playNoise(3, 2600, 2200, 0.16);
        wt.visible = foam.visible = true;
        animate(
          3,
          (k) => {
            foam.scale.setScalar(Math.sin(Math.min(1, k * 1.3) * Math.PI) * 1.1 + 0.01);
            foam.rotation.y = k * 5;
          },
          () => {
            wt.visible = foam.visible = false;
            restroomVisit.washed = true;
            showToast('Clean hands. Now dry them.');
          },
        );
      },
    });
  }
  const dr = addGroup(makeGroup(W - 0.14, 1.35, -5.3, -Math.PI / 2), () => {
    addCushion(0.34, 0.36, 0.22, materials.metal, 0, 0, 0, 0.05);
    addCylinder(0.05, 0.06, 0.08, materials.black, 0, -0.2, 0.04, 1, 16);
  });
  addSpot(room, dr, {
    x: W - 0.2,
    z: -5.3,
    ry: -Math.PI / 2,
    label: 'Dry your hands',
    range: 1.6,
    act: () => {
      playNoise(2.4, 700, 900, 0.26, 1.2);
      animate(
        2.4,
        (k) => {
          dr.position.y = 1.35 + Math.sin(k * 160) * 0.002;
        },
        () => {
          dr.position.y = 1.35;
          showToast('Toasty.');
        },
      );
    },
  });
  room.leave = () => {
    if (restroomVisit.did && !restroomVisit.flushed) {
      showToast('Psst. You forgot to flush.');
      restroomVisit.did = false;
    } else if (restroomVisit.did && !restroomVisit.washed) {
      showToast('Psst. Go back and wash your hands.');
      restroomVisit.did = false;
    }
  };
}
