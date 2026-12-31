// Short messages that disappear by themselves.

import { $ } from '../lib/dom.js';

export let toastTimer;
export function showToast(t) {
  const e = $('say');
  e.textContent = t;
  e.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (e.hidden = true), 3600);
}
