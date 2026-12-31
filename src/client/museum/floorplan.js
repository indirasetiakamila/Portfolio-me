// How rooms connect: which room follows which, on what side, and where that puts them.
// A position is always measured inside a room: x across, z from the entrance (0) to the far wall (-L).

import { state } from '../state.js';

export const DIRECTIONS = {
  left: ['Left', '←', Math.PI / 2],
  ahead: ['Straight on', '↑', 0],
  right: ['Right', '→', -Math.PI / 2],
};
/* parent and direction of each room, tidied so that nothing overlaps or loops */
export function arrangeRooms(rooms) {
  const id = new Map(rooms.map((r, i) => [r.id, i]));
  const kids = rooms.map(() => ({}));
  const out = rooms.map(() => null);
  const done = new Set([0]);
  out[0] = {
    p: -1,
    dir: 'ahead',
  };
  const put = (i, p, dir) => {
    for (;;) {
      const d = [dir, 'ahead', 'right', 'left'].find((d) => d && !kids[p][d]);
      if (d) {
        kids[p][d] = i + 1;
        out[i] = {
          p,
          dir: d,
        };
        done.add(i);
        return;
      }
      p = kids[p].ahead - 1;
    }
  };
  const want = (i) => {
    const p = rooms[i].from != null ? id.get(rooms[i].from) : undefined;
    return p === undefined || p === i ? i - 1 : p;
  };
  for (let go = true; go;) {
    go = false;
    for (let i = 1; i < rooms.length; i++) {
      if (!done.has(i) && done.has(want(i))) {
        put(i, want(i), DIRECTIONS[rooms[i].dir] ? rooms[i].dir : 'ahead');
        go = true;
      }
    }
  }
  for (let i = 1; i < rooms.length; i++) {
    if (!done.has(i)) {
      put(i, 0, rooms[i].dir);
    }
  }
  return out.map((o, i) => ({
    ...o,
    kids: Object.fromEntries(Object.entries(kids[i]).map(([d, k]) => [d, k - 1])),
  }));
}

export function toWorld(r, x, z) {
  const c = Math.cos(r.a);
  const s = Math.sin(r.a);
  return {
    x: r.x + x * c + z * s,
    z: r.z - x * s + z * c,
  };
}

export function toLocal(r, X, Z) {
  const c = Math.cos(r.a);
  const s = Math.sin(r.a);
  const x = X - r.x;
  const z = Z - r.z;
  return {
    x: x * c - z * s,
    z: x * s + z * c,
  };
}
/* a door: where it is, which way is out, and how far inside its passage begins */
export function distanceToDoor(d, p) {
  return {
    t: -((p.x - d.x) * d.nx + (p.z - d.z) * d.nz),
    u: (p.x - d.x) * -d.nz + (p.z - d.z) * d.nx,
  };
}

export function placeRooms(LO) {
  const n = state.content.rooms.length;
  for (let i = 0; i < n; i++) {
    const r = state.builtRooms[i];
    const k = LO[i].kids;
    const e = r.round ? r.round - Math.sqrt(Math.max(1, (r.W - 0.75) ** 2 - 1.44)) : 0.85;
    r.edge = e;
    if (!r.root) {
      r.doors.push({
        x: 0,
        z: 0,
        nx: 0,
        nz: 1,
        edge: e,
        to: -1,
      });
    }
    if (r.hall != null) {
      r.doors.push({
        x: 0,
        z: -r.L,
        nx: 0,
        nz: -1,
        edge: e,
        to: r.hall,
      });
    } else if (k.ahead != null) {
      r.doors.push({
        x: 0,
        z: -r.L,
        nx: 0,
        nz: -1,
        edge: e,
        to: k.ahead,
      });
    }
  }
  const place = (r, x, z, a, from) => {
    r.x = x;
    r.z = z;
    r.a = a;
    if (!r.root) {
      r.doors[0].to = from;
    }
    r.g.position.set(x, 0, z);
    r.g.rotation.y = a;
    const c = [
      [-r.W, 0],
      [r.W, 0],
      [-r.W, -r.L],
      [r.W, -r.L],
    ].map((q) => toWorld(r, ...q));
    const X = c.map((q) => q.x);
    const Z = c.map((q) => q.z);
    r.box = [Math.min(...X) + 0.3, Math.min(...Z) + 0.3, Math.max(...X) - 0.3, Math.max(...Z) - 0.3];
  };
  const walk = (i, x, z, a, from) => {
    const r = state.builtRooms[i];
    const k = LO[i].kids;
    place(r, x, z, a, from);
    const e = toWorld(r, 0, -r.L);
    if (r.hall != null) {
      const h = state.builtRooms[r.hall];
      place(h, e.x, e.z, a, i);
      for (const d of h.doors.slice(1)) {
        const q = toWorld(h, d.x, d.z);
        walk(d.to, q.x, q.z, a + DIRECTIONS[d.dir][2], r.hall);
      }
    } else if (k.ahead != null) {
      walk(k.ahead, e.x, e.z, a, i);
    }
  };
  walk(0, 0, 0, 0, -1);
}

export function roomDistances(k) {
  const d = new Map([[k, 0]]);
  const q = [k];
  while (q.length) {
    const i = q.shift();
    for (const o of state.builtRooms[i].doors) {
      if (!d.has(o.to)) {
        d.set(o.to, d.get(i) + 1);
        q.push(o.to);
      }
    }
  }
  return d;
}

export function roomsBetween(a, b) {
  const from = new Map([[a, null]]);
  const q = [a];
  while (q.length) {
    const i = q.shift();
    if (i === b) {
      break;
    }
    for (const o of state.builtRooms[i].doors) {
      if (!from.has(o.to)) {
        from.set(o.to, i);
        q.push(o.to);
      }
    }
  }
  const l = [];
  for (let i = b; i != null; i = from.get(i)) {
    l.unshift(i);
  }
  return l;
}
