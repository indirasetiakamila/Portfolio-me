// Keyboard, joystick, dragging and tapping.

import * as THREE from 'three';
import { state } from '../state.js';
import { closeWriter, writing } from '../editor/writer.js';
import { openShelf } from '../features/bookshelf.js';
import { closeReader } from '../features/reader.js';
import { useSpot } from '../features/spots.js';
import { $ } from '../lib/dom.js';
import { toLocal, toWorld } from './floorplan.js';
import { glideTo, keepInside, sitDown, standUp, updateStatus, visitStop } from './movement.js';
import { look } from '../scene/constants.js';
import { closeBoxes, closePanel } from '../ui/panels.js';
import { closePopup } from '../ui/popup.js';

export const keys = {};
export const viewCanvas = $('view');
export let drag = null;
export let stick = [0, 0];
export const KEY_ACTIONS = {
  w: 'f',
  arrowup: 'f',
  s: 'b',
  arrowdown: 'b',
  a: 'l',
  d: 'r',
  arrowleft: 'tl',
  arrowright: 'tr',
  shift: 'run',
};
export const raycaster = new THREE.Raycaster();
export function pickAt(e) {
  raycaster.setFromCamera(
    new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2),
    state.camera,
  );
  const h = raycaster.intersectObjects(
    [...state.floors, ...state.clickable].filter((o) => {
      let p = o;
      while (p) {
        if (!p.visible) {
          return false;
        }
        p = p.parent;
      }
      return true;
    }),
    false,
  )[0];
  if (!h || h.distance > 22) {
    return null;
  }
  const u = h.object.userData;
  return u.spot != null
    ? {
        spot: u.spot,
        room: u.room,
      }
    : u.shelf != null
      ? {
          shelf: u.shelf,
          room: u.room,
        }
      : u.floor
        ? {
            floor: h.point,
            room: u.room,
          }
        : u.seat != null
          ? {
              seat: u.seat,
              room: u.room,
            }
          : {
              i: u.i,
            };
}

export function setupInput() {
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!$('start').hidden) {
        $('wander').click();
        return;
      }
      if (!$('zoom').hidden) {
        $('zoom').hidden = true;
        return;
      }
      if (writing) {
        closeWriter();
        return;
      }
      if (!$('read').hidden) {
        closeReader();
        return;
      }
      if (!$('pop').hidden) {
        closePopup();
        return;
      }
      if (!$('shelf').hidden) {
        $('sX').click();
        return;
      }
      if (!$('edit').hidden) {
        return;
      }
      closeBoxes();
      closePanel();
      return;
    }
    if (
      !state.entered ||
      /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) ||
      e.ctrlKey ||
      e.metaKey ||
      !$('list').hidden ||
      !$('pop').hidden ||
      !$('shelf').hidden ||
      !$('read').hidden ||
      !$('edit').hidden
    ) {
      return;
    }
    if (e.key.toLowerCase() === 'e' && state.mainAction && !e.repeat) {
      state.mainAction.run();
      return;
    }
    const k = KEY_ACTIONS[e.key.toLowerCase()];
    if (k) {
      keys[k] = 1;
      e.preventDefault();
    }
  });
  addEventListener('keyup', (e) => {
    delete keys[KEY_ACTIONS[e.key.toLowerCase()]];
  });
  addEventListener('blur', () => {
    for (const k in keys) {
      delete keys[k];
    }
  });
  {
    const j = $('stick');
    const nub = j.firstElementChild;
    let id = null;
    const set = (e) => {
      const b = j.getBoundingClientRect();
      const m = b.width / 2;
      let x = (e.clientX - b.left - m) / (m - 14);
      let y = (e.clientY - b.top - m) / (m - 14);
      const l = Math.hypot(x, y);
      if (l > 1) {
        x /= l;
        y /= l;
      }
      stick = l < 0.12 ? [0, 0] : [x, y];
      nub.style.transform = `translate(${x * (m - 26)}px,${y * (m - 26)}px)`;
      state.framesToDraw = 3;
    };
    const end = () => {
      id = null;
      stick = [0, 0];
      nub.style.transform = '';
    };
    j.onpointerdown = (e) => {
      id = e.pointerId;
      j.setPointerCapture(id);
      set(e);
      e.preventDefault();
    };
    j.onpointermove = (e) => {
      if (e.pointerId === id) {
        set(e);
      }
    };
    j.onpointerup = j.onpointercancel = j.onlostpointercapture = end;
    addEventListener('blur', end);
  }
  viewCanvas.onpointerdown = (e) => {
    if (!state.entered || !state.scene || drag) {
      return;
    }
    viewCanvas.setPointerCapture(e.pointerId);
    drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      m: false,
    };
    viewCanvas.classList.add('drag');
    if ($('edit').hidden) {
      closeBoxes();
    }
  };
  viewCanvas.onpointermove = (e) => {
    if (!state.entered || !state.scene) {
      return;
    }
    if (drag) {
      if (e.pointerId !== drag.id) {
        return;
      }
      const a = e.clientX - drag.x;
      const b = e.clientY - drag.y;
      if (drag.m || Math.hypot(a, b) > 7) {
        if (!drag.m) {
          drag.m = true;
          if (!state.path?.hold) {
            state.path = null;
          }
          drag.x = e.clientX;
          drag.y = e.clientY;
          drag.yaw = look.yaw;
          drag.p = look.pitch;
          return;
        }
        const k = (1.9 * state.camera.fov * Math.PI) / 180 / innerHeight;
        look.yaw = drag.yaw + a * k;
        look.pitch = Math.max(-0.9, Math.min(1, drag.p + b * k));
        state.framesToDraw = 3;
      }
    } else if (e.pointerType === 'mouse') {
      const h = pickAt(e);
      viewCanvas.classList.toggle('hit', !!h);
      state.floorRing.visible = !!h?.floor && !state.sitting;
      if (h?.floor) {
        const p = toWorld(
          state.builtRooms[h.room],
          ...((q) => [q.x, q.z])(keepInside(toLocal(state.builtRooms[h.room], h.floor.x, h.floor.z), h.room)),
        );
        state.floorRing.position.set(p.x, 0.03, p.z);
      }
      state.framesToDraw = 2;
    }
  };
  viewCanvas.onpointerup = (e) => {
    if (drag && e.pointerId !== drag.id) {
      return;
    }
    viewCanvas.classList.remove('drag');
    const d = drag;
    drag = null;
    if (!d || d.m || !$('edit').hidden) {
      return;
    }
    const h = pickAt(e);
    if (!h) {
      return;
    }
    if (h.floor) {
      if (state.sitting) {
        return standUp();
      }
      const w = toLocal(state.builtRooms[h.room], h.floor.x, h.floor.z);
      const p = keepInside(w, h.room);
      const g = toWorld(state.builtRooms[h.room], p.x, p.z);
      closePanel();
      state.currentStop = -1;
      $('hint').hidden = true;
      state.floorRing.visible = true;
      state.floorRing.position.set(g.x, 0.03, g.z);
      glideTo(
        h.room,
        p.x,
        p.z,
        look.yaw + state.builtRooms[state.currentRoom].a - state.builtRooms[h.room].a,
        look.pitch * 0.5,
        () => {
          state.floorRing.visible = false;
        },
      );
      updateStatus();
    } else if (h.spot != null) {
      useSpot(h.room, h.spot);
    } else if (h.shelf != null) {
      openShelf(h);
    } else if (h.seat != null) {
      if (!state.sitting) {
        sitDown(h.room, h.seat);
      }
    } else {
      visitStop(h.i);
    }
  };
  viewCanvas.onpointercancel = () => {
    drag = null;
    viewCanvas.classList.remove('drag');
  };
  viewCanvas.onpointerleave = () => {
    if (state.floorRing && !state.path) {
      state.floorRing.visible = false;
    }
    state.framesToDraw = 2;
  };
}
