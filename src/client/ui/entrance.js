// The front door and the first hint.

import { state } from '../state.js';
import { $ } from '../lib/dom.js';
import { introduce, joinCompany } from '../features/company.js';
import { updateGuard } from '../features/guard.js';
import { museumName } from '../lib/names.js';
import { glideTo, updateStatus } from '../museum/movement.js';
import { askWhereFirst } from './map.js';
import { updateControls } from './panels.js';

export function updateDoor() {
  $('owner').textContent = $('brand').textContent = museumName();
  document.title = museumName();
  updateGuard();
  $('seen').hidden = state.content.social === false;
  $('tagline').textContent = state.content.tagline;
  $('sample').hidden = !state.content.sample;
}
/** Everything that greets the visitor follows this name. */
export function setVisitorName(name) {
  state.visitor = name.trim().slice(0, 24);
  try {
    localStorage.setItem('museum-visitor', state.visitor);
  } catch {}
  state.builtRooms[0]?.letter();
  introduce();
}
export let hintTimer;
export function enterMuseum(quiet) {
  state.entered = true;
  setVisitorName($('visitor').value);
  joinCompany();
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
  try {
    $('visitor').value = localStorage.getItem('museum-visitor') || '';
  } catch {}
  $('enter').onsubmit = (e) => {
    e.preventDefault();
    $('visitor').blur();
    enterMuseum();
  };
}
