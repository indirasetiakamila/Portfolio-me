// Walking: collisions, routes through doors, visiting a piece, sitting down.

import * as THREE from 'three';
import { state } from '../state.js';
import { placeHeldItem } from '../features/handheld.js';
import { $, isSmallScreen, reducedMotion } from '../lib/dom.js';
import { enterRoom } from './build.js';
import { distanceToDoor, roomsBetween, toWorld } from './floorplan.js';
import { EYE_HEIGHT, look, pos } from '../scene/constants.js';
import { closeBoxes, closePanel, showDetails } from '../ui/panels.js';

export function keepInside(p, k = state.currentRoom) {
  const r = state.builtRooms[k];
  const Q = r.W - 0.75;
  for (const d of r.doors) {
    const { t, u } = distanceToDoor(d, p);
    if (t < d.edge && Math.abs(u) < 1.25) {
      const c = Math.max(-1.18, Math.min(1.18, u)) - u;
      p.x += -d.nz * c;
      p.z += d.nx * c;
      return p;
    }
  }
  if (r.round) {
    const dz = p.z + r.round;
    const d = Math.hypot(p.x, dz);
    if (d > Q) {
      p.x *= Q / d;
      p.z = (dz * Q) / d - r.round;
    }
  } else {
    p.x = Math.max(-Q, Math.min(Q, p.x));
    p.z = Math.max(-r.L + 0.85, Math.min(-0.85, p.z));
  }
  for (const [x, z, w, d] of r.solids) {
    const u = p.x - x;
    const v = p.z - z;
    if (Math.abs(u) < w && Math.abs(v) < d) {
      if (w - Math.abs(u) < d - Math.abs(v)) {
        p.x = x + (u < 0 ? -w : w);
      } else {
        p.z = z + (v < 0 ? -d : d);
      }
    }
  }
  return p;
}

export function wrapAngle(a) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}
/* the way from here to a spot in room k, through every door in between */
export function planRoute(k, x, z, list) {
  const pts = [];
  let here = [pos.x, pos.z];
  list.forEach((i, n) => {
    const r = state.builtRooms[i];
    const w = (p) => {
      const q = toWorld(r, ...p);
      pts.push([q.x, q.z]);
    };
    if (n) {
      const d = r.doors.find((d) => d.to === list[n - 1]);
      here = [d.x - d.nx * 0.9, d.z - d.nz * 0.9];
    }
    w(here);
    const o = list[n + 1] == null ? null : r.doors.find((d) => d.to === list[n + 1]);
    const q = o ? [o.x - o.nx * 0.9, o.z - o.nz * 0.9] : [x, z];
    const p = here;
    if (r.isHall) {
      if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 2) {
        w([0, -r.half]);
      }
    } else {
      const L = r.lane;
      if (
        Math.abs(p[1] - q[1]) > 2 &&
        (Math.abs(p[0]) < L - 0.4 || Math.abs(q[0]) < L - 0.4 || p[0] * q[0] < 0)
      ) {
        const s = Math.sign(q[0] || p[0] || 1) * L;
        const d = Math.sign(q[1] - p[1]);
        const D = Math.abs(q[1] - p[1]);
        w([s, p[1] + d * Math.min(1.6, D / 3)]);
        if (D > 4.5) {
          w([s, q[1] - d * 1.6]);
        }
      }
    }
    w(q);
  });
  return pts.filter((p, i) => !i || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 0.05);
}

export function fadeThen(f) {
  $('veil').classList.add('on');
  setTimeout(
    () => {
      f();
      state.framesToDraw = 8;
      setTimeout(() => $('veil').classList.remove('on'), 90);
    },
    reducedMotion ? 0 : 290,
  );
}

export function glideTo(k, x, z, yaw, pitch = 0, then, eye = EYE_HEIGHT, hold) {
  const list = roomsBetween(state.currentRoom, k);
  const jump = () => {
    state.path = null;
    pos.x = x;
    pos.z = z;
    pos.y = eye;
    look.yaw = yaw;
    look.pitch = pitch;
    enterRoom(k);
    then?.();
    state.framesToDraw = 4;
  };
  if (list.length > 3) {
    state.path = null;
    return fadeThen(jump);
  }
  if (reducedMotion) {
    return jump();
  }
  const l = planRoute(k, x, z, list);
  const Y = yaw + state.builtRooms[k].a;
  const y0 = look.yaw + state.builtRooms[state.currentRoom].a;
  if (l.length < 2) {
    const p = l[0];
    l.push([p[0] + 1e-3, p[1]]);
  }
  const c = new THREE.CatmullRomCurve3(
    l.map((p) => new THREE.Vector3(p[0], 0, p[1])),
    false,
    'centripetal',
  );
  const len = c.getLength();
  if (len < 0.02 && Math.abs(wrapAngle(Y - y0)) < 0.02 && Math.abs(eye - pos.y) < 0.02) {
    return jump();
  }
  state.path = {
    c,
    len,
    t: 0,
    dur: Math.min(7, Math.max(0.8, 0.7 + len / 3.4)),
    y0,
    y1: Y,
    p0: look.pitch,
    p1: pitch,
    h0: pos.y,
    h1: eye,
    then,
    hold,
    list,
    n: 0,
    end: {
      x,
      z,
      yaw,
    },
  };
}

export function sheetHeight() {
  return !$('edit').hidden ? innerHeight * 0.6 : !$('panel').hidden ? innerHeight * 0.46 + 74 : 0;
}

export function sidePanelWidth() {
  return !$('edit').hidden ? 448 : !$('panel').hidden ? 412 : 0;
}

export function viewingDistance(st) {
  const h = innerHeight;
  const s = isSmallScreen();
  const uw = innerWidth - (s ? 0 : sidePanelWidth());
  const uh = h - (s ? sheetHeight() + 60 : 140);
  const t = Math.tan((state.camera.fov * Math.PI) / 360);
  return Math.max((s ? st.w : st.w * 1.17) / 2 / ((t * uw) / h), st.h / 2 / ((t * uh) / h), 1.5);
}

export function visitStop(i, open = true) {
  if (!state.stops.length) {
    return;
  }
  state.sitting = null;
  closeBoxes();
  state.currentStop = (i + state.stops.length) % state.stops.length;
  const st = state.stops[state.currentStop];
  updateStatus();
  $('hint').hidden = true;
  if (open) {
    showDetails(st);
  }
  if (!state.scene) {
    return;
  }
  const d = Math.min(viewingDistance(st), st.max || 5);
  glideTo(
    st.r,
    st.x + Math.sin(st.ry) * d,
    st.z + Math.cos(st.ry) * d,
    st.ry,
    st.stand ? -0.1 : 0,
    null,
    st.stand ? st.y + 0.1 * d : st.y,
  );
}

export function goToRoom(k, done) {
  closeBoxes();
  closePanel();
  state.sitting = null;
  state.currentStop = -1;
  if (state.scene) {
    glideTo(k, 0, -1.1, 0, 0.03, done);
  }
  updateStatus();
}

export function updateStatus() {
  const st = state.stops[state.currentStop];
  const r = state.builtRooms[Math.max(0, state.currentRoom)]?.d;
  $('where').textContent = st
    ? `${state.currentStop + 1} of ${state.stops.length}: ${st.d.title}`
    : r?.name || '';
}

export function updateViewOffset() {
  placeHeldItem();
  state.viewOffsetTarget = isSmallScreen()
    ? [0, sheetHeight() ? (sheetHeight() - 46) / 2 : 0]
    : [sidePanelWidth() / 2, 0];
  state.framesToDraw = 4;
}

export function sitDown(k, i) {
  const r = state.builtRooms[k];
  const s = r.seats[i];
  if (!s) {
    return;
  }
  closeBoxes();
  closePanel();
  state.currentStop = -1;
  let x = s.x;
  let z = s.z;
  let yaw = s.yaw;
  const lx = pos.x - s.x;
  const lz = pos.z - s.z;
  if (k !== state.currentRoom) {
    return glideTo(
      k,
      ...((p) => [p.x, p.z])(
        keepInside(
          {
            x: s.x + 2,
            z: s.z,
          },
          k,
        ),
      ),
      0,
      0,
      () => sitDown(k, i),
    );
  }
  if (yaw === null) {
    yaw = lx < 0 ? Math.PI / 2 : -Math.PI / 2;
  } else if (yaw === 'out') {
    const a = Math.atan2(lx, lz);
    x += Math.sin(a) * s.rad;
    z += Math.cos(a) * s.rad;
    yaw = a + Math.PI;
  }
  const back = keepInside({
    x: pos.x,
    z: pos.z,
  });
  state.sitting = {
    back: {
      ...back,
    },
    on: false,
    acts: s.acts,
  };
  $('hint').hidden = true;
  glideTo(
    k,
    x,
    z,
    yaw,
    0.04,
    () => {
      if (state.sitting) {
        state.sitting.on = true;
      }
    },
    s.y,
    true,
  );
  updateStatus();
}

export function standUp() {
  if (!state.sitting?.on) {
    return;
  }
  const b = state.sitting.back;
  state.sitting = null;
  glideTo(state.currentRoom, b.x, b.z, look.yaw, look.pitch, null, EYE_HEIGHT, true);
}
