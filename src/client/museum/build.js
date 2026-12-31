// Builds every room from the content, and decides which rooms are drawn.

import * as THREE from 'three';
import { state } from '../state.js';
import { PALETTES } from '../config/palettes.js';
import { $ } from '../lib/dom.js';
import { DIRECTIONS, arrangeRooms, placeRooms, roomDistances, toLocal, toWorld } from './floorplan.js';
import { drag } from './input.js';
import { updateStatus } from './movement.js';
import { buildHall } from '../rooms/hall.js';
import { ROOM_BUILDERS } from '../rooms/index.js';
import { look, pos } from '../scene/constants.js';
import { switchMirrors } from '../scene/mirror.js';

export function buildMuseum() {
  if (state.world) {
    state.scene.remove(state.world);
    // other visitors keep their bodies; they step into the new rooms on the next frame
    for (const r of state.builtRooms) {
      r.g.children.filter((o) => o.userData.isPerson).forEach((o) => o.removeFromParent());
    }
    state.world.traverse((o) => {
      if (o.geometry && !o.geometry.userData.shared) {
        o.geometry.dispose();
      }
      if (o.isInstancedMesh || o.isReflector) {
        o.dispose();
      }
    });
    for (const r of state.builtRooms) {
      r.lazy.forEach((l) => l.free());
      r.tex.forEach((t) => t.dispose());
    }
  }
  const keep = state.builtRooms[state.currentRoom]
    ? [
        state.builtRooms[state.currentRoom].key,
        {
          ...pos,
        },
      ]
    : null;
  state.world = new THREE.Group();
  state.scene.add(state.world);
  state.builtRooms = [];
  state.stops = [];
  state.clickable = [];
  state.floors = [];
  state.currentRoom = -1;
  const LO = arrangeRooms(state.content.rooms);
  const turnOf = (i) => {
    let a = 0;
    for (; i > 0; i = LO[i].p) {
      a += DIRECTIONS[LO[i].dir][2];
    }
    return a;
  };
  const node = (d, i, o) => {
    const r = {
      d,
      i,
      x: 0,
      z: 0,
      a: 0,
      doors: [],
      slots: [],
      seats: [],
      solids: [],
      lamps: [],
      lazy: [],
      tex: [],
      spin: [],
      shelves: [],
      spots: [],
      mirrors: [],
      g: new THREE.Group(),
      ...o,
    };
    state.builtRooms[i] = r;
    state.world.add(r.g);
    state.parentGroup = r.g;
    return r;
  };
  let extra = state.content.rooms.length;
  state.content.rooms.forEach((d, i) => {
    const k = LO[i].kids;
    const split = k.left != null || k.right != null;
    const r = node(d, i, {
      key: d.id,
      root: !i,
      leaf: !Object.keys(k).length,
      kids: k,
      turn: turnOf(i),
      hall: split ? extra++ : null,
    });
    (ROOM_BUILDERS[d.layout] || ROOM_BUILDERS.gallery)(r, d.items);
  });
  for (const p of state.builtRooms.slice(0, state.content.rooms.length)) {
    if (p.hall != null) {
      const h = node(
        {
          name: 'Hall',
          wall: p.d.wall,
          items: [],
        },
        p.hall,
        {
          key: 'h' + p.key,
          isHall: true,
          kids: p.kids,
          parent: p.i,
          turn: p.turn,
        },
      );
      h.arm = Math.max(p.W, p.kids.ahead != null ? state.builtRooms[p.kids.ahead].W : 0, 2.8) + 0.7 - 2.8;
      buildHall(h);
      const m = h.half;
      h.doors = [
        {
          x: 0,
          z: 0,
          nx: 0,
          nz: 1,
          edge: 0.85,
          to: p.i,
        },
      ];
      for (const d in p.kids) {
        h.doors.push(
          d === 'ahead'
            ? {
                dir: d,
                x: 0,
                z: -h.L,
                nx: 0,
                nz: -1,
                edge: 0.85,
                to: p.kids[d],
              }
            : {
                dir: d,
                x: (d === 'left' ? -1 : 1) * (m + h.arm),
                z: -m,
                nx: d === 'left' ? -1 : 1,
                nz: 0,
                edge: h.arm + 0.85,
                to: p.kids[d],
              },
        );
      }
    }
  }
  state.parentGroup = state.scene;
  placeRooms(LO);
  /* keep the tour in the order of the list */
  const order = state.content.rooms.flatMap((r) => r.items);
  const map = new Map(state.stops.map((s, i) => [s.d, i]));
  const old = state.stops;
  state.stops = order.map((d) => old[map.get(d)]);
  const ix = new Map(state.stops.map((s, i) => [s, i]));
  for (const h of state.clickable) {
    if (h.userData.i != null) {
      h.userData.i = ix.get(old[h.userData.i]);
    }
  }
  const was = keep ? state.builtRooms.findIndex((r) => r.key === keep[0]) : -1;
  if (was < 0) {
    Object.assign(pos, {
      x: 0,
      z: -1.1,
    });
  }
  enterRoom(Math.max(0, was));
  updateStatus();
  state.framesToDraw = 6;
}
/* only rooms near you are drawn, lit and loaded; a far one that would stand in the same spot stays hidden */
export function enterRoom(k) {
  if (k === state.currentRoom) {
    return;
  }
  const was = state.builtRooms[state.currentRoom];
  if (was?.leave && state.entered) {
    was.leave();
  }
  state.currentRoom = k;
  state.ambientLight.userData.to =
    2.5 * (PALETTES[state.content.palette]?.amb || 1) * (state.builtRooms[k].dim || 1);
  const d = roomDistances(k);
  const on = [];
  for (const [i, n] of [...d].sort((a, b) => a[1] - b[1])) {
    const r = state.builtRooms[i];
    const b = r.box;
    const ok =
      n <= 3 &&
      !on.some(
        (o) =>
          n > 1 &&
          !o.doors.some((q) => q.to === i) &&
          b[0] < o.box[2] &&
          b[2] > o.box[0] &&
          b[1] < o.box[3] &&
          b[3] > o.box[1],
      );
    r.g.visible = ok;
    if (ok) {
      on.push(r);
      r.lazy.forEach((l) => l.load());
    } else if (n > 4) {
      r.lazy.forEach((l) => l.free());
    }
  }
  switchMirrors(state.builtRooms[k]);
  const X0 = Math.min(...on.map((r) => r.box[0]));
  const X1 = Math.max(...on.map((r) => r.box[2]));
  const Z0 = Math.min(...on.map((r) => r.box[1]));
  const Z1 = Math.max(...on.map((r) => r.box[3]));
  const cx = (X0 + X1) / 2;
  const cz = (Z0 + Z1) / 2;
  const w = (X1 - X0) / 2 + 4;
  const h = (Z1 - Z0) / 2 + 4;
  const sc = state.sunLight.shadow.camera;
  state.sunLight.position.set(cx + 4.2, 14, cz + 4.5);
  state.sunLight.target.position.set(cx, 0, cz);
  state.sunLight.target.updateMatrixWorld();
  const m = Math.hypot(w, h);
  sc.left = sc.bottom = -m;
  sc.right = sc.top = m;
  sc.near = -m - 10;
  sc.far = m + 40;
  sc.updateProjectionMatrix();
  state.sunLight.shadow.needsUpdate = true;
  state.renderer.shadowMap.needsUpdate = true;
  const r = state.builtRooms[k];
  state.lampPool.forEach((l, i) => {
    const q = r.lamps[i];
    l.intensity = 0;
    l.userData.to = q ? q[3] : 0;
    if (q) {
      const p = toWorld(r, q[0], q[2]);
      l.position.set(p.x, q[1], p.z);
    }
  });
  updateStatus();
  state.framesToDraw = 6;
}
/* step through a door: the same spot, now measured in the next room */
export function goThroughDoor(k) {
  const o = state.builtRooms[state.currentRoom];
  const r = state.builtRooms[k];
  const p = toWorld(o, pos.x, pos.z);
  const q = toLocal(r, p.x, p.z);
  const t = o.a - r.a;
  pos.x = q.x;
  pos.z = q.z;
  look.yaw += t;
  if (drag?.m) {
    drag.yaw += t;
  }
  if (k < state.content.rooms.length) {
    $('where').dataset.k = k;
  }
  enterRoom(k);
}
