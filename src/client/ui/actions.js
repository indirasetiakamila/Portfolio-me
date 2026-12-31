// The buttons that appear near something, such as "Sit down" or "Order a drink".

import { state } from '../state.js';
import { openShelf } from '../features/bookshelf.js';
import { companions, waveAt } from '../features/company.js';
import { held, putDown, sip } from '../features/handheld.js';
import { chooseLook } from '../features/visitor.js';
import { $ } from '../lib/dom.js';
import { sitDown, standUp, visitStop } from '../museum/movement.js';
import { look, pos } from '../scene/constants.js';

const SEAT_REACH = 1.5;
const PIECE_REACH = 3.8;
const SHELF_REACH = 2.7;

const OVERLAYS = ['panel', 'edit', 'start', 'list', 'pop', 'shelf', 'read'];
const isBusyElsewhere = () => !state.entered || OVERLAYS.some((id) => !$(id).hidden) || state.path?.hold;

/** How far away something is, and how directly the visitor is looking at it (1 = straight at it). */
function sightOf(thing) {
  const dx = thing.x - pos.x;
  const dz = thing.z - pos.z;
  const distance = Math.hypot(dx, dz);
  const facing = (-dx * Math.sin(look.yaw) - dz * Math.cos(look.yaw)) / (distance || 1);
  return { distance, facing };
}

function nearestSeat(room) {
  let best = null;
  room.seats.forEach((seat, i) => {
    const distance = sightOf(seat).distance - (seat.rad || 0);
    if (distance < SEAT_REACH && (!best || distance < best.distance)) {
      best = {
        distance,
        key: `seat-${room.i}-${i}`,
        text: seat.label || 'Sit down',
        run: () => sitDown(room.i, i),
      };
    }
  });
  return best;
}

/** The piece or bookcase the visitor is looking at. */
function piecePointedAt(room) {
  let best = null;
  const consider = (thing, reach, action) => {
    const { distance, facing } = sightOf(thing);
    if (distance < reach && facing > (best?.facing ?? 0.72)) {
      best = { facing, ...action };
    }
  };
  state.stops.forEach((stop, i) => {
    if (stop.r === room.i) {
      consider(stop, PIECE_REACH, {
        key: `piece-${i}`,
        text: `View ${stop.d.title}`,
        run: () => visitStop(i),
      });
    }
  });
  room.shelves.forEach((shelf, i) => {
    consider(shelf, SHELF_REACH, {
      key: `shelf-${room.i}-${i}`,
      text: 'Browse the books',
      run: () => openShelf({ shelf: i, room: room.i }),
    });
  });
  return best;
}

/** Things that do something: taps, the bar, the photo booth. */
function spotPointedAt(room) {
  let best = null;
  room.spots.forEach((spot, i) => {
    const { distance, facing } = sightOf(spot);
    if (distance < spot.range && (facing > (best?.facing ?? 0.45) || distance < 0.7)) {
      best = {
        facing,
        key: `spot-${room.i}-${i}`,
        text: spot.label,
        mirror: spot.mirror,
        run: () => spot.act(room),
      };
    }
  });
  return best;
}

/** One main action, and smaller ones above it. */
function findActions() {
  if (isBusyElsewhere()) {
    return { main: null, more: [] };
  }
  let main = null;
  const more = [];
  const room = state.builtRooms[state.currentRoom];
  if (state.sitting?.on) {
    main = { key: 'stand-up', text: 'Stand up', run: standUp };
    more.push(...(state.sitting.acts || []).map((a) => ({ text: a.t, run: a.f })));
  } else if (!state.sitting && room) {
    const seat = nearestSeat(room);
    const piece = !seat || seat.distance > 0.9 ? piecePointedAt(room) : null;
    const spot = spotPointedAt(room);
    main = spot || piece || seat;
    if (spot && seat && !piece) {
      more.push(seat);
    }
  }
  if (held) {
    const text = held.kind === 'popcorn' ? 'Eat popcorn' : held.left ? 'Sip' : 'Empty cup';
    more.push({ text, run: sip }, { text: 'Put it down', run: () => putDown() });
  }
  const atMirror = !state.sitting && spotPointedAt(room)?.mirror;
  if (atMirror || companions().some((o) => o.place.room === room.key)) {
    more.push({ text: 'Wave', run: waveAt });
  }
  if (atMirror) {
    more.push({ text: 'Change your look', run: chooseLook });
  }
  return { main, more };
}

/** Called on every frame, so the buttons are only touched when the choice changes. */
export function updateActions() {
  const { main, more } = findActions();
  state.mainAction = main;
  const key = [main?.key, ...more.map((a) => a.text)].join('|');
  if (key === state.actionsKey) {
    return;
  }
  state.actionsKey = key;
  $('act').hidden = !main;
  $('act').textContent = main?.text ?? '';
  $('acts').replaceChildren(
    ...more.map((action) => {
      const button = document.createElement('button');
      button.className = 'btn';
      button.textContent = action.text;
      button.onclick = action.run;
      return button;
    }),
  );
}

export function setupActions() {
  $('act').onclick = () => state.mainAction?.run();
}
