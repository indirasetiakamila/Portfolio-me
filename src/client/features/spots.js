// Things in a room that do something when tapped.

import { state } from '../state.js';
import { glideTo } from '../museum/movement.js';
import { pos } from '../scene/constants.js';
import { closePanel } from '../ui/panels.js';

/* a spot is something you can tap or walk up to */
export function addSpot(r, m, s) {
  const i =
    r.spots.push({
      range: 2,
      ...s,
    }) - 1;
  m.traverse((o) => {
    if (o.isMesh) {
      o.userData = {
        spot: i,
        room: r.i,
      };
      state.clickable.push(o);
    }
  });
  return r.spots[i];
}

export function useSpot(k, i) {
  const r = state.builtRooms[k];
  const s = r.spots[i];
  if (!s) {
    return;
  }
  const d = k === state.currentRoom ? Math.hypot(s.x - pos.x, s.z - pos.z) : 99;
  if (state.sitting?.on || d < s.range + 0.7) {
    return s.act(r);
  }
  closePanel();
  state.currentStop = -1;
  const st = s.stand || 1.3;
  glideTo(k, s.x + Math.sin(s.ry) * st, s.z + Math.cos(s.ry) * st, s.ry, s.pitch ?? -0.12, () => s.act(r));
}
