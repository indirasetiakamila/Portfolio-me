// The drink or popcorn in the visitor's hand.

import { state } from '../state.js';
import { playNoise, playTone } from './sound.js';
import { $ } from '../lib/dom.js';
import { animate } from '../scene/animations.js';
import { updateControls } from '../ui/panels.js';
import { showToast } from '../ui/toast.js';

export let held = null;
export function holdItem(kind, name, mesh) {
  putDown(true);
  mesh.scale.setScalar(1.25);
  held = {
    kind,
    name,
    mesh,
    left: kind === 'drink' ? 5 : 6,
    sw: 0,
  };
  state.camera.add(mesh);
  placeHeldItem();
  state.framesToDraw = 4;
  updateControls();
}

export function placeHeldItem() {
  if (held) {
    const s = innerWidth / innerHeight < 0.8;
    held.mesh.scale.setScalar(s ? 0.85 : 1.25);
    held.mesh.visible = $('edit').hidden;
    held.mesh.position.set(s ? 0 : 0.18, (s ? -0.27 : -0.3) + held.sw * 0.12, -0.62 + held.sw * 0.16);
    held.mesh.rotation.set(held.sw * 0.9, -0.5, 0);
  }
}

export function putDown(q) {
  if (!held) {
    return;
  }
  state.camera.remove(held.mesh);
  if (!q) {
    showToast(held.left ? 'You leave it for later.' : 'All done.');
  }
  held = null;
  state.framesToDraw = 4;
}

export function sip() {
  const h = held;
  if (!h || h.sw) {
    return;
  }
  if (!h.left) {
    return showToast(h.kind === 'drink' ? 'The cup is empty. The café is open.' : 'Only crumbs left.');
  }
  h.left--;
  const n = h.kind === 'drink' ? 5 : 6;
  const a = (h.left + 1) / n;
  const b = h.left / n;
  const m = h.mesh.userData.m;
  if (h.kind === 'drink') {
    playNoise(0.5, 500, 900, 0.12, 2);
  } else {
    [0, 0.12, 0.26].forEach((t) => playTone(900 + Math.random() * 500, 300, 0.05, 0.12, 'square', t));
  }
  animate(
    0.95,
    (k) => {
      h.sw = Math.sin(k * Math.PI);
      m.level(a + (b - a) * k);
      placeHeldItem();
    },
    () => {
      h.sw = 0;
      placeHeldItem();
      if (!h.left) {
        showToast(
          h.kind === 'drink'
            ? `That was a good ${h.name.toLowerCase()}.`
            : 'Popcorn finished before the film. Classic.',
        );
      }
    },
  );
}

/* ----- café ----- */
