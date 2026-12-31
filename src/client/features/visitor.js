// You, as others and the mirror see you: your look, your steps and your wave.

import * as THREE from 'three';
import { state } from '../state.js';
import { $, escapeHTML } from '../lib/dom.js';
import { toWorld } from '../museum/floorplan.js';
import {
  CLOTHES,
  HAIR_COLORS,
  HAIR_STYLES,
  LOOK_PARTS,
  OUTFITS,
  SKINS,
  disposeAvatar,
  makeAvatar,
  randomLook,
} from '../scene/avatar.js';
import { look as view, pos } from '../scene/constants.js';
import { SELF_LAYER } from '../scene/mirror.js';
import { setVisitorName } from '../ui/entrance.js';
import { closePopup, openPopup } from '../ui/popup.js';

const STORAGE_KEY = 'museum-look';

function loadLook() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (Object.entries(LOOK_PARTS).every(([part, count]) => saved[part] >= 0 && saved[part] < count)) {
      return saved;
    }
  } catch {}
  return randomLook();
}

export const myLook = loadLook();
let me = null;
let steps = 0;
let stride = 0;
let waving = 0;
let last = null;
const listeners = [];
export const onLookChange = (listener) => listeners.push(listener);

function rebuild() {
  if (me) {
    disposeAvatar(me);
  }
  me = makeAvatar(myLook);
  me.traverse((o) => {
    o.layers.set(SELF_LAYER);
    o.castShadow = false;
  });
  state.scene?.add(me);
  state.framesToDraw = 4;
}

export function setLook(part, value) {
  myLook[part] = value;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(myLook));
  } catch {}
  rebuild();
  listeners.forEach((listener) => listener());
}

export function waveMyself() {
  waving = 2.2;
}

/** Keeps your reflection where you stand. Runs before every drawn frame. */
export function updateMyself(dt) {
  const room = state.builtRooms[state.currentRoom];
  if (!room?.mirrors.length) {
    if (me) {
      me.visible = false;
    }
    last = null;
    waving = Math.max(0, waving - dt);
    return;
  }
  if (!me) {
    rebuild();
  }
  me.visible = state.entered;
  const at = toWorld(room, pos.x, pos.z);
  const moved = last ? Math.min(0.4, Math.hypot(at.x - last.x, at.z - last.z)) : 0;
  last = at;
  steps += moved * 5.4;
  stride += ((moved > 0.002 ? 1 : 0) - stride) * Math.min(1, dt * 10);
  if (waving > 0) {
    waving = Math.max(0, waving - dt);
  }
  if (waving > 0 || stride > 0.02) {
    state.framesToDraw = Math.max(state.framesToDraw, 2);
  }
  me.position.set(at.x, 0, at.z);
  me.rotation.y = view.yaw + room.a;
  me.userData.pose({
    walk: steps,
    stride,
    sit: state.sitting?.on ? 1 : 0,
    wave: Math.min(1, waving * 3),
    time: performance.now() / 1000,
    nod: Math.max(-0.5, Math.min(0.5, view.pitch)),
  });
}

/** A card with a turning figure and the choices. */
export function chooseLook() {
  const swatches = (part, colors) =>
    `<div class="dots" data-part="${part}">${colors.map((c, i) => `<button data-v="${i}" style="background:${c}" aria-label="${part} ${i + 1}"></button>`).join('')}</div>`;
  const words = (part, names) =>
    `<div class="seg" data-part="${part}">${names.map((n, i) => `<button data-v="${i}">${n}</button>`).join('')}</div>`;
  let renderer;
  let frame;
  openPopup(
    `<h2>Your look</h2><div class="looks"><canvas id="lookView" width="520" height="720" aria-label="Preview of your character"></canvas><div>
    <label>Your name<input id="lookName" maxlength="24" autocomplete="off" value="${escapeHTML(state.visitor)}" placeholder="Optional"></label><h3>Hair</h3>${words('hair', HAIR_STYLES)}<div id="lookHair"><h3>Hair colour</h3>${swatches('hairColor', HAIR_COLORS)}</div>
    <h3>Skin</h3>${swatches('skin', SKINS)}<h3>Outfit</h3>${words('outfit', OUTFITS)}<h3>Colour</h3>${swatches('color', CLOTHES)}
    <div class="links"><button class="btn" id="lookDone">Looks good</button><button class="btn alt" id="lookRandom">Surprise me</button></div>
    <p class="ex">You see yourself in the mirrors. Other visitors see you walk around.</p></div></div>`,
    'wide',
    () => {
      cancelAnimationFrame(frame);
      renderer?.dispose();
      renderer?.forceContextLoss();
    },
  );
  const card = $('pop');
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 520 / 720, 0.1, 20);
  camera.position.set(0, 1.05, -3.7);
  camera.lookAt(0, 0.86, 0);
  scene.add(new THREE.HemisphereLight('#fff6ee', '#c79f88', 2.6));
  const sun = new THREE.DirectionalLight('#ffe2c0', 2.2);
  sun.position.set(-2, 4, -3);
  scene.add(sun);
  let figure = null;
  const refresh = () => {
    $('lookHair').hidden = HAIR_STYLES[myLook.hair] === 'Hijab';
    if (figure) {
      disposeAvatar(figure);
    }
    figure = makeAvatar(myLook);
    scene.add(figure);
    card.querySelectorAll('[data-part] button').forEach((b) => {
      b.setAttribute('aria-pressed', myLook[b.parentNode.dataset.part] === +b.dataset.v);
    });
  };
  refresh();
  card.querySelector('.looks').addEventListener('click', (e) => {
    const b = e.target.closest('[data-v]');
    if (b) {
      setLook(b.parentNode.dataset.part, +b.dataset.v);
      refresh();
    }
  });
  $('lookName').onchange = () => setVisitorName($('lookName').value);
  $('lookDone').onclick = closePopup;
  $('lookRandom').onclick = () => {
    for (const [part, value] of Object.entries(randomLook())) {
      setLook(part, value);
    }
    refresh();
  };
  try {
    renderer = new THREE.WebGLRenderer({ canvas: $('lookView'), antialias: true, alpha: true });
    const draw = (t) => {
      frame = requestAnimationFrame(draw);
      figure.rotation.y = Math.sin(t / 1400) * 0.6;
      figure.userData.pose({ time: t / 1000, wave: Math.max(0, Math.sin(t / 1900)) });
      renderer.render(scene, camera);
    };
    frame = requestAnimationFrame(draw);
  } catch {
    $('lookView').hidden = true;
  }
}
