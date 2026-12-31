// Other visitors who are in the museum right now. The server only passes on a name, a look and a position;
// nothing is stored, and there is no chat.

import * as THREE from 'three';
import { state } from '../state.js';
import { drawText, fillRect, makeCanvas } from '../lib/canvas.js';
import { $, escapeHTML, reducedMotion } from '../lib/dom.js';
import { glideTo } from '../museum/movement.js';
import { disposeAvatar, makeAvatar } from '../scene/avatar.js';
import { look, pos } from '../scene/constants.js';
import { closePopup, openPopup } from '../ui/popup.js';
import { showToast } from '../ui/toast.js';
import { playTone } from './sound.js';
import { chooseLook, myLook, onLookChange, waveMyself } from './visitor.js';

const SEND_EVERY = 160; // milliseconds
const REPEAT_EVERY = 20_000;
const GONE_AFTER = 70_000;
const LEAVE_WHEN_HIDDEN = 45_000;

const others = new Map();
let socket = null;
let retry = 0;
let retryTimer;
let hiddenTimer;
let lastSent = '';
let lastSentAt = 0;

export const isSocial = () => state.content.social !== false;
export const companions = () => [...others.values()].filter((o) => o.place);
const nameOf = (o) => o.name || 'A visitor';

function nameTag(text) {
  const [c, g] = makeCanvas(512, 112);
  g.font = '46px Marcellus,Georgia,serif';
  const w = Math.min(500, g.measureText(text).width + 64);
  fillRect(g, 'rgba(43,22,20,.82)', 256 - w / 2, 12, w, 84, 42);
  drawText(g, text, 256, 70, 46, '#fff3e6', 'center', undefined, 440);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }),
  );
  sprite.scale.set(0.92, 0.2, 1);
  sprite.position.y = 1.93;
  return sprite;
}

function dress(other) {
  if (other.avatar) {
    disposeAvatar(other.avatar);
  }
  other.avatar = makeAvatar(other.look);
  other.tag = nameTag(nameOf(other));
  other.avatar.add(other.tag);
  other.room = null;
}

function meet(id, person, isNew) {
  const other = others.get(id) || { id, x: 0, z: 0, yaw: 0, steps: 0, stride: 0, waving: 0 };
  Object.assign(other, person, { heard: performance.now() });
  others.set(id, other);
  dress(other);
  if (isNew && state.entered) {
    showToast(`${nameOf(other)} just walked in.`);
    playTone(660, 880, 0.25, 0.05);
  }
  showCount();
}

function leave(id) {
  const other = others.get(id);
  if (other) {
    disposeAvatar(other.avatar);
    others.delete(id);
    state.framesToDraw = 4;
    showCount();
  }
}

function showCount() {
  const badge = $('people');
  badge.hidden = !others.size || !state.entered;
  badge.textContent = others.size === 1 ? '2 people here' : `${others.size + 1} people here`;
}

function receive(message) {
  if (message.t === 'hello') {
    [...others.keys()].forEach(leave);
    message.people.forEach((p) => meet(p.id, { name: p.name, look: p.look }));
    lastSent = '';
  } else if (message.t === 'join') {
    meet(message.id, { name: message.name, look: message.look }, !others.has(message.id));
    lastSent = '';
  } else if (message.t === 'leave') {
    leave(message.id);
  } else if (message.t === 'at') {
    const other = others.get(message.id);
    if (other) {
      other.heard = performance.now();
      const jumped = !other.place || other.place.room !== message.room;
      other.place = message;
      if (jumped) {
        other.x = message.x;
        other.z = message.z;
        other.yaw = message.yaw;
      }
      state.framesToDraw = Math.max(state.framesToDraw, 2);
    }
  } else if (message.t === 'wave') {
    const other = others.get(message.id);
    if (other) {
      other.waving = 2.4;
      if (other.place?.room === state.builtRooms[state.currentRoom]?.key) {
        showToast(`${nameOf(other)} waves at you.`);
        playTone(880, 1180, 0.18, 0.06);
      }
    }
  }
}

const send = (message) => {
  if (socket?.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(message));
  }
};
export const introduce = () => send({ t: 'me', name: state.visitor, look: myLook });

/** Called when the visitor walks in. Works quietly in the background; the museum is complete without it. */
export function joinCompany() {
  if (socket || !isSocial() || !state.scene || !state.entered) {
    return;
  }
  clearTimeout(retryTimer);
  const s = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/live`);
  socket = s;
  s.onopen = () => {
    introduce();
  };
  s.onmessage = (e) => {
    retry = 0;
    try {
      receive(JSON.parse(e.data));
    } catch (error) {
      console.error(error);
    }
  };
  s.onclose = () => {
    if (socket !== s) {
      return;
    }
    socket = null;
    [...others.keys()].forEach(leave);
    if (document.visibilityState === 'visible' && retry < 6) {
      retryTimer = setTimeout(joinCompany, 2000 * 2 ** retry++);
    }
  };
}

export function leaveCompany() {
  clearTimeout(retryTimer);
  const s = socket;
  socket = null;
  s?.close();
  [...others.keys()].forEach(leave);
}

export function waveAt() {
  waveMyself();
  send({ t: 'wave' });
  playTone(740, 990, 0.16, 0.05);
}

function sendMyPlace(now) {
  const room = state.builtRooms[state.currentRoom];
  if (!socket || !others.size || !room || now - lastSentAt < SEND_EVERY) {
    return;
  }
  const round = (v) => Math.round(v * 100) / 100;
  const place = {
    t: 'at',
    room: room.key,
    x: round(pos.x),
    z: round(pos.z),
    yaw: round(look.yaw),
    sit: state.sitting?.on ? 1 : 0,
  };
  const text = JSON.stringify(place);
  // now and then the same place again, so that others know you are still here
  if ((text !== lastSent || now - lastSentAt > REPEAT_EVERY) && socket.readyState === WebSocket.OPEN) {
    lastSent = text;
    lastSentAt = now;
    socket.send(text);
  }
}

/** Moves everybody a little closer to where they really are. */
export function updateCompany(dt, now) {
  sendMyPlace(now);
  for (const other of [...others.values()]) {
    if (now - other.heard > GONE_AFTER) {
      leave(other.id);
      continue;
    }
    const room = other.place && state.builtRooms.find((r) => r.key === other.place.room);
    if (!room) {
      other.avatar.removeFromParent();
      other.room = null;
      continue;
    }
    if (other.room !== room) {
      other.room = room;
      room.g.add(other.avatar);
    }
    const { x, z, yaw, sit } = other.place;
    const ease = reducedMotion ? 1 : Math.min(1, dt * 7);
    const dx = (x - other.x) * ease;
    const dz = (z - other.z) * ease;
    const turn = Math.atan2(Math.sin(yaw - other.yaw), Math.cos(yaw - other.yaw)) * ease;
    const moved = Math.hypot(dx, dz);
    other.x += dx;
    other.z += dz;
    other.yaw += turn;
    other.steps += moved * 5.4;
    other.stride += ((moved / Math.max(dt, 0.001) > 0.25 ? 1 : 0) - other.stride) * Math.min(1, dt * 10);
    other.waving = Math.max(0, other.waving - dt);
    other.avatar.position.set(other.x, 0, other.z);
    other.avatar.rotation.y = other.yaw;
    other.tag.position.y = sit ? 1.53 : 1.93;
    other.avatar.userData.pose({
      walk: other.steps,
      stride: other.stride,
      sit,
      wave: Math.min(1, other.waving * 3),
      time: now / 1000,
    });
    if (
      room.g.visible &&
      (moved > 0.001 || Math.abs(turn) > 0.002 || other.stride > 0.02 || other.waving > 0)
    ) {
      state.framesToDraw = Math.max(state.framesToDraw, 2);
    }
  }
}

/** Who is here and where, with a way to walk up to them. */
function showPeople() {
  const rows = [...others.values()].map((o) => {
    const k = state.builtRooms.findIndex((r) => r.key === o.place?.room);
    const room = k < 0 ? 'Just arriving' : state.builtRooms[k].d?.name || 'In the hall';
    return `<div class="person"><span><b>${escapeHTML(nameOf(o))}</b><span>${escapeHTML(room)}</span></span>${k < 0 ? '' : `<button class="btn" data-go="${o.id}">Go there</button>`}</div>`;
  });
  openPopup(
    `<h2>In the museum now</h2><div class="person"><span><b>${escapeHTML(state.visitor || 'You')}</b><span>You</span></span><button class="btn alt" id="myLook">Change your look</button></div>${rows.join('')}<p class="ex">People see each other’s name, look and place while they are here. Nothing is kept.</p>`,
  );
  $('myLook').onclick = chooseLook;
  $('pop').onclick = (e) => {
    const other = others.get(e.target.closest('[data-go]')?.dataset.go);
    const k = other ? state.builtRooms.findIndex((r) => r.key === other.place?.room) : -1;
    if (k >= 0) {
      closePopup();
      state.sitting = null;
      const { x, z } = other.place;
      // stand on the entrance side of them, facing them
      glideTo(
        k,
        x * 0.6,
        Math.min(-0.9, z + 1.9),
        Math.atan2(x * 0.6 - x, Math.min(-0.9, z + 1.9) - z),
        0,
        () => {},
      );
    }
  };
}

export function setupCompany() {
  $('people').onclick = showPeople;
  onLookChange(introduce);
  document.addEventListener('visibilitychange', () => {
    clearTimeout(hiddenTimer);
    if (document.visibilityState === 'hidden') {
      hiddenTimer = setTimeout(leaveCompany, LEAVE_WHEN_HIDDEN);
    } else {
      retry = 0;
      joinCompany();
    }
  });
}
