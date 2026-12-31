// The details panel, the room menu, the list view and the tour bar.

import { state } from '../state.js';
import { isOwner } from '../editor/account.js';
import { hasStory } from '../editor/blocks.js';
import { openEditor } from '../editor/editor.js';
import { coverHTML, starsHTML } from '../features/bookshelf.js';
import { openLightbox } from '../features/lightbox.js';
import { readBook, readPiece } from '../features/reader.js';
import { bundleItems, linksHTML } from '../features/shop.js';
import { imageURL, thumbnail } from '../images/pictures.js';
import { $, escapeHTML, isSmallScreen } from '../lib/dom.js';
import { goToRoom, updateViewOffset, visitStop } from '../museum/movement.js';
import { floorPlanSVG, handleRoomClick, roomCards } from './map.js';

export function showDetails(st) {
  const d = st.d;
  const p = $('panel');
  const bun = bundleItems(d);
  state.zoomImages = [d.image, ...(d.images || [])].filter(imageURL);
  const shots = state.zoomImages.length > 1 ? state.zoomImages : [];
  const more = hasStory(d) || d.tools?.length;
  p.innerHTML = `<button class="x" aria-label="Close">×</button><h2>${escapeHTML(d.title)}</h2><p class="kind">${escapeHTML([d.kind, d.year].filter(Boolean).join(', '))}</p>${d.price ? `<p class="price">${escapeHTML(d.price)}${d.was ? ` <s>${escapeHTML(d.was)}</s>` : ''}</p>` : ''}${d.text ? `<p class="txt">${escapeHTML(d.text)}</p>` : ''}${bun.length ? `<div class="inb"><b>In this bundle</b>${bun.map((b) => `<button data-go="${escapeHTML(b.id)}"><img src="${escapeHTML(thumbnail(b))}" alt=""><span>${escapeHTML(b.title)}${b.price ? `<small>${escapeHTML(b.price)}</small>` : ''}</span></button>`).join('')}</div>` : ''}${shots.length ? `<div class="shots">${shots.map((s) => `<button data-z="${escapeHTML(s)}"><img src="${escapeHTML(imageURL(s))}" alt="Photo of ${escapeHTML(d.title)}"></button>`).join('')}</div>` : ''}${d.facts?.length ? `<ul>${d.facts.map((f) => `<li>${escapeHTML(f)}</li>`).join('')}</ul>` : ''}${more ? `<button class="btn wide" id="readIt">${d.type === 'object' ? 'Read more about it' : 'Turn it over and read'}</button>` : ''}${linksHTML(d)}${isOwner ? '<div class="links"><button class="btn alt" id="editThis">Edit this piece</button></div>' : ''}`;
  p.hidden = false;
  p.scrollTop = 0;
  p.querySelector('.x').onclick = closePanel;
  const e = $('editThis');
  const q = $('readIt');
  if (e) {
    e.onclick = () =>
      openEditor({
        v: 'item',
        r: state.content.rooms[st.r].id,
        i: d.id,
      });
  }
  if (q) {
    q.onclick = () => readPiece(st);
  }
  updateControls();
  updateViewOffset();
}

export function closePanel() {
  $('panel').hidden = true;
  updateControls();
  updateViewOffset();
}

export function closeBoxes() {
  $('shelf').hidden = $('start').hidden = true;
  for (const [b, x] of [
    ['list', 'toList'],
    ['rooms', 'toRooms'],
    ['edit', 'toEdit'],
  ]) {
    $(b).hidden = true;
    $(x).setAttribute('aria-expanded', false);
  }
  updateControls();
  updateViewOffset();
}

export function updateControls() {
  const e = !$('edit').hidden;
  const l = !$('list').hidden || !$('shelf').hidden || !$('start').hidden || !$('pop').hidden;
  const p = !$('panel').hidden;
  $('tour').hidden = !state.entered || l || e;
  $('top').hidden = !state.entered || !$('shelf').hidden || !$('start').hidden || !$('pop').hidden;
  $('stick').hidden = !state.entered || !state.scene || l || e || (isSmallScreen() && p);
  if (l || e || p) {
    $('act').hidden = true;
    $('acts').innerHTML = '';
    state.actionsKey = '';
    state.mainAction = null;
  }
}

export function togglePanel(b, x, f) {
  return () => {
    const o = $(b).hidden;
    closeBoxes();
    closePanel();
    if (o) {
      f();
      $(b).hidden = false;
      $(x).setAttribute('aria-expanded', true);
      updateControls();
      updateViewOffset();
    }
  };
}

export function roomForTour() {
  return state.builtRooms[state.currentRoom]?.isHall
    ? state.builtRooms[state.currentRoom].parent + 1
    : state.currentRoom;
}

export function setupPanels() {
  $('panel').addEventListener('click', (e) => {
    const z = e.target.closest('[data-z]');
    const g = e.target.closest('[data-go]');
    if (z) {
      openLightbox(z.dataset.z);
    } else if (g) {
      const i = state.stops.findIndex((s) => s.d.id === g.dataset.go);
      if (i >= 0) {
        visitStop(i);
      }
    }
  });
  $('toRooms').onclick = togglePanel(
    'rooms',
    'toRooms',
    () => ($('rooms').innerHTML = floorPlanSVG(state.currentRoom) + roomCards(state.currentRoom)),
  );
  $('rooms').onclick = $('start').onclick = (e) => {
    handleRoomClick(e);
  };
  $('toList').onclick = togglePanel('list', 'toList', () => {
    let n = 0;
    $('list').firstElementChild.innerHTML =
      state.content.rooms
        .map(
          (r) =>
            `<h2>${escapeHTML(r.name)}</h2><div class="grid">${r.items.map((d) => `<button data-i="${n++}"><img ${d.type === 'object' ? 'class="p"' : ''} alt="" src="${escapeHTML(thumbnail(d))}"><h3>${escapeHTML(d.title)}</h3><p>${escapeHTML([d.kind, d.price].filter(Boolean).join(', '))}</p></button>`).join('') || '<p>Nothing here yet.</p>'}</div>`,
        )
        .join('') +
      (state.content.books?.length
        ? `<h2>Bookshelf</h2><div class="grid bl">${state.content.books.map((b, i) => `<button data-bk="${i}">${coverHTML(b)}<h3>${escapeHTML(b.title)}</h3><p>${escapeHTML(b.author)}</p>${starsHTML(b.rating, 'l')}</button>`).join('')}</div>`
        : '');
  });
  $('list').onclick = (e) => {
    const k = e.target.closest('[data-bk]');
    if (k) {
      return readBook(+k.dataset.bk);
    }
    const b = e.target.closest('[data-i]');
    if (b) {
      if (state.scene) {
        visitStop(+b.dataset.i);
      } else {
        showDetails({
          d: state.content.rooms.flatMap((r) => r.items)[+b.dataset.i],
          r: 0,
        });
      }
    }
  };
  $('brand').onclick = () => goToRoom(0);
  $('next').onclick = () => {
    if (state.currentStop < 0) {
      const i = state.stops.findIndex((s) => s.r >= roomForTour());
      visitStop(i < 0 ? 0 : i);
    } else {
      visitStop(state.currentStop + 1);
    }
  };
  $('prev').onclick = () => {
    if (state.currentStop < 0) {
      const i = state.stops.findLastIndex((s) => s.r < roomForTour());
      visitStop(i);
    } else {
      visitStop(state.currentStop - 1);
    }
  };
}
