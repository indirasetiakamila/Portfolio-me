// Photos at full size.

import { state } from '../state.js';
import { imageURL } from '../images/pictures.js';
import { $ } from '../lib/dom.js';

export let zoomIndex = 0;
/* photos at full size */
export function openLightbox(id) {
  zoomIndex = Math.max(0, state.zoomImages.indexOf(id));
  if (!state.zoomImages.length) {
    state.zoomImages = [id];
  }
  $('zoom').hidden = false;
  renderLightbox();
}

export function renderLightbox() {
  $('zImg').src = imageURL(state.zoomImages[zoomIndex]);
  $('zPrev').hidden = $('zNext').hidden = state.zoomImages.length < 2;
}

export function setupLightbox() {
  $('zPrev').onclick = () => {
    zoomIndex = (zoomIndex + state.zoomImages.length - 1) % state.zoomImages.length;
    renderLightbox();
  };
  $('zNext').onclick = () => {
    zoomIndex = (zoomIndex + 1) % state.zoomImages.length;
    renderLightbox();
  };
  $('zoom').onclick = (e) => {
    if (e.target === $('zoom') || e.target.id === 'zX' || e.target.id === 'zImg') {
      $('zoom').hidden = true;
    }
  };
}
