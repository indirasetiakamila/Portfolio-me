// Short one-off animations, such as pouring a drink or flushing.

import { state } from '../state.js';
import { reducedMotion } from '../lib/dom.js';

/* small moving things in the room; each runs until it says it is done */
export const animations = new Set();
export function animate(d, f, end) {
  const a = {
    t: 0,
    d,
    f,
    end,
  };
  animations.add(a);
  if (reducedMotion) {
    a.t = d;
  }
  return a;
}

export function updateAnimations(dt) {
  for (const a of animations) {
    a.t += dt;
    const k = Math.min(1, a.t / a.d);
    a.f(k);
    state.framesToDraw = 2;
    if (k >= 1) {
      animations.delete(a);
      a.end?.();
    }
  }
}
