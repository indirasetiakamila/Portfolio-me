// Runs on every frame. Draws only when something changed.

import { state } from '../state.js';
import { drawScreen, filmsList } from '../features/films.js';
import { updateCompany } from '../features/company.js';
import { placeHeldItem } from '../features/handheld.js';
import { updateMyself } from '../features/visitor.js';
import { $, reducedMotion } from '../lib/dom.js';
import { goThroughDoor } from './build.js';
import { distanceToDoor, toLocal, toWorld } from './floorplan.js';
import { keys, stick } from './input.js';
import { keepInside, standUp, updateStatus, updateViewOffset, wrapAngle } from './movement.js';
import { animations, updateAnimations } from '../scene/animations.js';
import { EYE_HEIGHT, look, pos } from '../scene/constants.js';
import { updateActions } from '../ui/actions.js';
import { closePanel } from '../ui/panels.js';

/* a framed piece swings away from the wall and shows its back */
export const flips = new Map();
export function flipPiece(st, to) {
  if (st.flip) {
    flips.set(st, {
      from: st.flip.rotation.y,
      to,
      t: 0,
    });
  }
}

export function updateFlips(dt) {
  for (const [st, s] of flips) {
    s.t = Math.min(1, s.t + dt / 0.62);
    const e = s.t < 0.5 ? 2 * s.t * s.t : 1 - 2 * (1 - s.t) * (1 - s.t);
    const a = s.from + (s.to - s.from) * e;
    st.flip.rotation.y = a;
    st.flip.position.z = 0.05 + Math.abs(Math.sin(a)) * (st.w / 2);
    state.framesToDraw = 2;
    if (s.t >= 1) {
      flips.delete(st);
    }
  }
}
/* photos at full size */
export function resize() {
  const w = innerWidth;
  const h = innerHeight;
  state.renderer.setSize(w, h, false);
  state.camera.aspect = w / h;
  state.camera.fov = w / h < 0.8 ? 76 : w / h < 1.2 ? 68 : 60;
  updateViewOffset();
  state.viewOffset = [...state.viewOffsetTarget];
  placeHeldItem();
  state.framesToDraw = 4;
}
export let lastFrameTime = 0;
export function renderLoop(t) {
  requestAnimationFrame(renderLoop);
  const real = Math.min(0.3, (t - lastFrameTime) / 1000);
  const dt = Math.min(0.05, real);
  lastFrameTime = t;
  if (!$('list').hidden) {
    return;
  }
  let f = (keys.f ? 1 : 0) - (keys.b ? 1 : 0) - stick[1];
  let q = (keys.r ? 1 : 0) - (keys.l ? 1 : 0) + stick[0];
  const want =
    Math.hypot(f, q) > 0.05 &&
    state.entered &&
    $('start').hidden &&
    $('edit').hidden &&
    $('pop').hidden &&
    $('shelf').hidden &&
    $('read').hidden;
  if (want) {
    if (state.sitting?.on) {
      standUp();
    } else if (state.path && !state.path.hold) {
      state.path = null;
    }
    $('hint').hidden = true;
    if (!$('panel').hidden) {
      closePanel();
    }
  }
  if (state.path) {
    const p = state.path;
    p.t = Math.min(1, p.t + real / p.dur);
    const e = p.t < 0.5 ? 2 * p.t * p.t : 1 - 2 * (1 - p.t) * (1 - p.t);
    const c = p.c.getPointAt(e);
    {
      while (p.n < p.list.length - 1) {
        const d = state.builtRooms[state.currentRoom].doors.find((d) => d.to === p.list[p.n + 1]);
        const q = toLocal(state.builtRooms[state.currentRoom], c.x, c.z);
        if (!d || distanceToDoor(d, q).t >= 0) {
          break;
        }
        p.n++;
        goThroughDoor(p.list[p.n]);
      }
      const q = toLocal(state.builtRooms[state.currentRoom], c.x, c.z);
      pos.x = q.x;
      pos.z = q.z;
    }
    pos.y = p.h0 + (p.h1 - p.h0) * (p.hold ? Math.max(0, e * 2 - 1) : e);
    let y = p.y0 + wrapAngle(p.y1 - p.y0) * e;
    if (p.len > 5) {
      const g = p.c.getTangentAt(Math.min(0.98, Math.max(0.02, e)));
      const h = Math.atan2(-g.x, -g.z);
      const sm = (a, b, x) => {
        x = Math.max(0, Math.min(1, (x - a) / (b - a)));
        return x * x * (3 - 2 * x);
      };
      const a = p.y0 + wrapAngle(h - p.y0) * sm(0, 0.25, e);
      y = a + wrapAngle(p.y1 - a) * sm(0.68, 1, e);
    }
    look.yaw = y - state.builtRooms[state.currentRoom].a;
    look.pitch = p.p0 + (p.p1 - p.p0) * e;
    state.framesToDraw = 2;
    state.velocity = [0, 0];
    if (p.t >= 1) {
      const k = p.list.at(-1);
      if (k !== state.currentRoom) {
        goThroughDoor(k);
      }
      pos.x = p.end.x;
      pos.z = p.end.z;
      look.yaw = p.end.yaw;
      state.path = null;
      p.then?.();
      updateStatus();
    }
  } else if (!state.sitting) {
    const l = Math.max(1, Math.hypot(f, q));
    const sp = keys.run ? 5.2 : 3.1;
    const k = Math.min(1, dt * 9);
    if (!want) {
      f = q = 0;
    }
    state.velocity[0] += ((q / l) * sp - state.velocity[0]) * k;
    state.velocity[1] += ((f / l) * sp - state.velocity[1]) * k;
    const s = Math.hypot(...state.velocity);
    if (s > 0.03) {
      const a = Math.sin(look.yaw);
      const b = Math.cos(look.yaw);
      pos.x += (-a * state.velocity[1] + b * state.velocity[0]) * dt;
      pos.z += (-b * state.velocity[1] - a * state.velocity[0]) * dt;
      keepInside(pos);
      if (!reducedMotion) {
        state.headBob += s * dt * 5.2;
      }
      if (state.currentStop >= 0) {
        state.currentStop = -1;
        updateStatus();
      }
      state.framesToDraw = 2;
      if (pos.y !== EYE_HEIGHT) {
        pos.y += (EYE_HEIGHT - pos.y) * k;
      }
    }
  }
  const tr = (keys.tl ? 1 : 0) - (keys.tr ? 1 : 0);
  if (tr && state.entered) {
    look.yaw += tr * 1.7 * dt;
    state.framesToDraw = 2;
  }
  for (const i of [0, 1]) {
    if (Math.abs(state.viewOffset[i] - state.viewOffsetTarget[i]) > 0.3) {
      state.viewOffset[i] +=
        (state.viewOffsetTarget[i] - state.viewOffset[i]) * Math.min(1, reducedMotion ? 1 : dt * 5);
      state.framesToDraw = 2;
    } else {
      state.viewOffset[i] = state.viewOffsetTarget[i];
    }
  }
  if (!state.path && state.currentRoom >= 0) {
    for (const d of state.builtRooms[state.currentRoom].doors) {
      const { t, u } = distanceToDoor(d, pos);
      if (t < 0 && Math.abs(u) < 1.6) {
        goThroughDoor(d.to);
        break;
      }
    }
  }
  {
    const to = state.ambientLight.userData.to;
    if (to && Math.abs(state.ambientLight.intensity - to) > 0.02) {
      state.ambientLight.intensity += (to - state.ambientLight.intensity) * Math.min(1, dt * 3);
      state.framesToDraw = 2;
    }
  }
  if (animations.size) {
    updateAnimations(real);
  }
  if (
    state.builtRooms[state.currentRoom]?.screen &&
    !state.sitting &&
    filmsList().length > 1 &&
    $('pop').hidden
  ) {
    state.screenTimer += real;
    if (state.screenTimer > 8) {
      state.screenTimer = 0;
      state.filmOnScreen = (state.filmOnScreen + 1) % filmsList().length;
      drawScreen(state.builtRooms[state.currentRoom]);
    }
  }
  for (const l of state.lampPool) {
    const to = l.userData.to || 0;
    if (Math.abs(l.intensity - to) > 0.05) {
      l.intensity += (to - l.intensity) * Math.min(1, dt * 4);
      state.framesToDraw = 2;
    }
  }
  if (!reducedMotion) {
    for (const r of state.builtRooms) {
      if (r.spin.length && r.g.visible && $('edit').hidden) {
        r.spin.forEach((o) => (o.rotation.y = Math.sin(t / 1700) * 0.38));
        state.framesToDraw = Math.max(state.framesToDraw, 1);
      }
    }
  }
  updateFlips(real);
  updateCompany(real, t);
  updateActions();
  if (!state.framesToDraw) {
    return;
  }
  state.framesToDraw--;
  updateMyself(real);
  const cw = toWorld(state.builtRooms[state.currentRoom], pos.x, pos.z);
  state.camera.position.set(cw.x, pos.y + Math.sin(state.headBob) * 0.012, cw.z);
  state.camera.rotation.set(look.pitch, look.yaw + state.builtRooms[state.currentRoom].a, 0);
  state.sky.position.set(cw.x, 0, cw.z);
  const w = innerWidth;
  const h = innerHeight;
  if (state.viewOffset[0] || state.viewOffset[1]) {
    state.camera.setViewOffset(w, h, state.viewOffset[0], state.viewOffset[1], w, h);
  } else {
    state.camera.clearViewOffset();
  }
  state.camera.updateProjectionMatrix();
  state.renderer.render(state.scene, state.camera);
}
