// The floor plan and the "Where to first?" question.

import { chooseLook } from '../features/visitor.js';
import { state } from '../state.js';
import { LAYOUTS } from '../config/layouts.js';
import { openShelf } from '../features/bookshelf.js';
import { $, escapeHTML } from '../lib/dom.js';
import { toWorld } from '../museum/floorplan.js';
import { goToRoom } from '../museum/movement.js';
import { DOOR_HALF_WIDTH } from '../scene/constants.js';
import { showHint } from './entrance.js';
import { updateControls } from './panels.js';

/* the floor plan, used to choose a room */
export function floorPlanSVG(sel) {
  const P = state.builtRooms.length && state.scene ? state.builtRooms : null;
  if (!P) {
    return '';
  }
  let a = [1e9, 1e9, -1e9, -1e9];
  const rc = (r, arm) => {
    const l = arm
      ? [
          [-r.half - r.arm * (r.kids.left != null), -r.half - DOOR_HALF_WIDTH],
          [r.half + r.arm * (r.kids.right != null), -r.half + DOOR_HALF_WIDTH],
        ]
      : [
          [-r.W, 0],
          [r.W, -r.L],
        ];
    const p = toWorld(r, ...l[0]);
    const q = toWorld(r, ...l[1]);
    return [Math.min(p.x, q.x), Math.min(p.z, q.z), Math.max(p.x, q.x), Math.max(p.z, q.z)];
  };
  const grow = (q) => {
    a = [Math.min(a[0], q[0]), Math.min(a[1], q[1]), Math.max(a[2], q[2]), Math.max(a[3], q[3])];
  };
  let halls = '';
  let rooms = '';
  for (const r of P) {
    const q = rc(r);
    grow(q);
    if (r.isHall) {
      for (const z of [q, rc(r, 1)]) {
        grow(z);
        halls += `<rect class="h" x="${z[0]}" y="${z[1]}" width="${z[2] - z[0]}" height="${z[3] - z[1]}"/>`;
      }
      continue;
    }
    const cx = (q[0] + q[2]) / 2;
    const cy = (q[1] + q[3]) / 2;
    const shape = r.round
      ? `<circle cx="${cx}" cy="${cy}" r="${r.W}"/>`
      : `<rect x="${q[0]}" y="${q[1]}" width="${q[2] - q[0]}" height="${q[3] - q[1]}"/>`;
    rooms += `<g data-k="${r.i}" class="${r.i === sel ? 'on' : ''}">${shape}<text x="${cx}" y="${cy}" dy=".36em">${r.i + 1}</text></g>`;
  }
  const m = 2.5;
  const W = Math.max(a[2] - a[0] + 2 * m, 26);
  const H = a[3] - a[1] + 2 * m;
  const e = toWorld(P[0], 0, 1.2);
  return `<svg class="map" viewBox="${(a[0] + a[2]) / 2 - W / 2} ${a[1] - m} ${W} ${H}" aria-hidden="true">${halls}${rooms}<path class="in" d="M${e.x - 1.3} ${e.z + 1}h2.600l-1.300-1.900z"/></svg>`;
}

export function roomCards(sel) {
  return (
    state.content.rooms
      .map(
        (r, i) =>
          `<button data-k="${i}" aria-current="${i === sel}"><i class="num">${i + 1}</i><span><b>${escapeHTML(r.name)}</b><span>${LAYOUTS[r.layout]?.name || ''}${r.items.length ? `, ${r.items.length} ${r.items.length === 1 ? 'piece' : 'pieces'}` : ''}</span></span></button>`,
      )
      .join('') +
    (state.content.books?.length
      ? `<button data-shelf="1"><i class="num bs"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h4v16H3zM8 7h4v13H8zM13 5h3v15h-3zM17.500 6l3-.700 2 14-3 .700z"/></svg></i><span><b>Bookshelf</b><span>${state.content.books.length} ${state.content.books.length === 1 ? 'book' : 'books'}</span></span></button>`
      : '')
  );
}

export function handleRoomClick(e) {
  if (e.target.closest('[data-shelf]')) {
    $('start').hidden = true;
    const k = state.builtRooms.findIndex((r) => r.shelves?.length);
    openShelf(
      k < 0
        ? null
        : {
            room: k,
            shelf: 0,
          },
    );
    return true;
  }
  const b = e.target.closest('[data-k]');
  if (b) {
    $('start').hidden = true;
    goToRoom(+b.dataset.k);
    return true;
  }
}
/* asked once, right after walking in */
export function askWhereFirst() {
  if (!state.scene || (state.content.rooms.length < 2 && !state.content.books?.length)) {
    return;
  }
  $('start').innerHTML =
    `<div role="dialog" aria-label="Choose a room"><h2>${state.visitor ? `Hi ${escapeHTML(state.visitor)}, where to first?` : 'Where to first?'}</h2><div class="cols">${floorPlanSVG(-1)}<div class="cards">${roomCards(-1)}</div></div><div class="links"><button class="btn alt" id="wander">Just walk around</button><button class="btn alt" id="dressUp">Choose your look</button></div></div>`;
  $('start').hidden = false;
  updateControls();
  $('wander').focus({
    preventScroll: true,
  });
  $('dressUp').onclick = () => {
    $('start').hidden = true;
    chooseLook();
  };
  $('wander').onclick = () => {
    $('start').hidden = true;
    updateControls();
    showHint();
  };
}
