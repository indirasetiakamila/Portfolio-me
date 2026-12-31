// The front door and the first hint.

import { state } from '../state.js';
import { $ } from '../lib/dom.js';
import { glideTo, updateStatus } from '../museum/movement.js';
import { askWhereFirst } from './map.js';
import { updateControls } from './panels.js';

export function updateDoor() {
  $('owner').textContent = $('brand').textContent = state.content.owner;
  $('tagline').textContent = state.content.tagline;
  $('sample').hidden = !state.content.sample;
}
export let hintTimer;
export function enterMuseum(quiet) {
  state.entered = true;
  state.visitor = $('visitor').value.trim();
  $('door').classList.add('gone');
  $('door').inert = true;
  $('top').hidden = false;
  updateControls();
  updateStatus();
  if (state.scene) {
    state.builtRooms[0].letter();
    if (!quiet) {
      glideTo(0, 0, -2.1, 0, 0.05);
      askWhereFirst();
    }
  } else {
    $('toList').click();
  }
}

export function showHint() {
  {
    $('hint').hidden = false;
    $('hint').textContent = matchMedia('(pointer:coarse)').matches
      ? 'Use the joystick to walk and drag to look around. Tap a piece to open it.'
      : 'Walk with WASD, the arrow keys or the joystick. Drag to look around. Click a piece to open it.';
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => ($('hint').hidden = true), 9000);
  }
}

export function setupEntrance() {
  $('enter').onsubmit = (e) => {
    e.preventDefault();
    $('visitor').blur();
    enterMuseum();
  };
}
