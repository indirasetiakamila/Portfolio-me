// One pop-up card, shared by the drinks menu, the film list and the photo booth.

import { $ } from '../lib/dom.js';
import { closePanel, updateControls } from './panels.js';

/* one pop-up card shared by the menu, the film list and the photo booth */
export let onPopupClose = null;
export function openPopup(html, cls = '', end) {
  onPopupClose?.();
  onPopupClose = end || null;
  $('pop').className = cls;
  $('pop').innerHTML = `<div role="dialog"><button class="x" aria-label="Close">×</button>${html}</div>`;
  $('pop').hidden = false;
  closePanel();
  $('pop').querySelector('.x').onclick = closePopup;
  updateControls();
}

export function closePopup() {
  $('pop').hidden = true;
  $('pop').innerHTML = '';
  onPopupClose?.();
  onPopupClose = null;
  updateControls();
}
