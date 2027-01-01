// The edit panel for the owner: rooms, pieces, books and films.

import { state } from '../state.js';
import { framesPerWall, LAYOUTS, layoutIcon } from '../config/layouts.js';
import { PALETTES, WALLS } from '../config/palettes.js';
import { request, saveMuseum } from './account.js';
import { hasStory, plainText } from './blocks.js';
import { openWriter } from './writer.js';
import { SPINE_COLORS } from '../features/bookshelf.js';
import { updateGuard } from '../features/guard.js';
import { joinCompany, leaveCompany } from '../features/company.js';
import { drawScreen, filmsList, readFilm } from '../features/films.js';
import { readBook, readPiece } from '../features/reader.js';
import { SHOPS } from '../features/shop.js';
import { imageURL } from '../images/pictures.js';
import { fillRect, loadImage, makeCanvas } from '../lib/canvas.js';
import { $, escapeHTML, newId, safeLink } from '../lib/dom.js';
import { buildMuseum, enterRoom } from '../museum/build.js';
import { DIRECTIONS, arrangeRooms } from '../museum/floorplan.js';
import { keepInside, updateStatus, updateViewOffset, viewingDistance } from '../museum/movement.js';
import { EYE_HEIGHT, look, pos } from '../scene/constants.js';
import { applyPalette } from '../scene/setup.js';
import { floorPlanSVG } from '../ui/map.js';
import { closeBoxes, closePanel, updateControls } from '../ui/panels.js';
import { hasOwnerName } from '../lib/names.js';
import { updateDoor } from '../ui/entrance.js';

export let editing = null;
export let rebuildTimer = 0;
export const DRAFT_KEY = 'museum-draft';
export function saveDraft() {
  try {
    localStorage.setItem(
      DRAFT_KEY,
      JSON.stringify({
        base: state.baseRevision,
        s: state.content,
      }),
    );
  } catch {}
}

export function markChanged(re = true) {
  state.hasChanges = true;
  state.saveNote = '';
  saveDraft();
  updateSaveBar();
  clearTimeout(rebuildTimer);
  if (re && state.scene) {
    rebuildTimer = setTimeout(() => {
      buildMuseum();
      aimAtEdited();
    }, 420);
  }
}

export function editedList() {
  return state.content[editing.l === 'films' ? 'films' : 'books'] || [];
}

export function editedBook() {
  return editedList().find((b) => b.id === editing.b);
}

export function editedRoom() {
  return state.content.rooms.find((r) => r.id === editing.r);
}

export function editedItem() {
  return editedRoom()?.items.find((i) => i.id === editing.i);
}
/* show the piece or room being edited behind the panel */
export function aimAtEdited() {
  if (!editing || !state.scene || $('edit').hidden) {
    return;
  }
  let to = 0;
  if (editing.v === 'item') {
    const i = state.stops.findIndex((s) => s.d.id === editing.i);
    if (i < 0) {
      return;
    }
    state.currentStop = i;
    const st = state.stops[i];
    const d = Math.min(viewingDistance(st), st.max || 5);
    const x = st.x + Math.sin(st.ry) * d;
    const z = st.z + Math.cos(st.ry) * d;
    to = st.r;
    pos.x = x;
    pos.z = z;
    pos.y = st.stand ? st.y + 0.1 * d : st.y;
    look.yaw = st.ry;
    look.pitch = st.stand ? -0.1 : 0;
  } else if (editing.v === 'book' && editing.l === 'films') {
    const r = state.builtRooms.find((r) => r.screen);
    if (r) {
      state.filmOnScreen = Math.max(
        0,
        filmsList().findIndex((f) => f.id === editing.b),
      );
      drawScreen(r);
      state.currentStop = -1;
      to = r.i;
      pos.x = 0.2;
      pos.z = -4.7;
      pos.y = 1.9;
      look.yaw = Math.PI / 2;
      look.pitch = 0.03;
    }
  } else if (editing.v === 'book' && state.builtRooms.some((r) => r.shelves.length)) {
    const r = state.builtRooms.find((r) => r.shelves.length);
    const q =
      r.shelves[
        Math.min(
          r.shelves.length - 1,
          Math.max(
            0,
            state.content.books.findIndex((b) => b.id === editing.b),
          ) >> 4,
        )
      ];
    state.currentStop = -1;
    pos.x = q.x + Math.sin(q.ry) * 1.7;
    to = r.i;
    pos.z = q.z + Math.cos(q.ry) * 1.7;
    pos.y = 1.5;
    look.yaw = q.ry;
    look.pitch = 0;
  } else {
    const k = Math.max(
      0,
      state.content.rooms.findIndex((r) => r.id === editing.r),
    );
    state.currentStop = -1;
    to = k;
    pos.x = 0;
    pos.y = EYE_HEIGHT;
    pos.z = k ? -0.75 : -1.1;
    look.yaw = 0;
    look.pitch = 0.03;
  }
  state.path = null;
  state.sitting = null;
  enterRoom(to);
  updateStatus();
  state.framesToDraw = 6;
}

export function openEditor(v) {
  closePanel();
  closeBoxes();
  editing = v ||
    editing || {
      v: 'home',
    };
  $('edit').hidden = false;
  $('toEdit').setAttribute('aria-expanded', true);
  updateControls();
  updateViewOffset();
  renderEditor();
  aimAtEdited();
}

export function storySection(d, t, n) {
  return `<h3>${t}</h3>${hasStory(d) ? `<p class="ex">${escapeHTML(plainText(d.story).slice(0, 150) || 'Photos only')}${plainText(d.story).length > 150 ? '…' : ''}</p>` : `<p class="ex">${n}</p>`}<div class="line" style="margin:10px 0 20px"><button class="btn" data-a="write">${hasStory(d) ? 'Keep writing' : 'Start writing'}</button>${hasStory(d) ? '<button class="btn alt" data-a="preview">See how it looks</button>' : ''}</div>`;
}

export function photosSection(d, l, max = 12) {
  const a = [d.image, ...(d.images || [])].filter(Boolean);
  return `<label>${l}</label><div class="thumbs">${a.map((q, i) => `<div class="${i === 0 && d.image ? 'main' : ''}"><img src="${escapeHTML(imageURL(q))}" alt="">${i === 0 && d.image ? '<span>Main</span>' : `<button class="mk" data-a="mkMain" data-n="${d.image ? i - 1 : i}">Make main</button>`}<button class="rm" data-a="${i === 0 && d.image ? 'rmMain' : 'rmMore'}" data-n="${d.image ? i - 1 : i}" aria-label="Remove photo">×</button></div>`).join('')}${a.length < max ? '<label class="up">Add photos<input type="file" id="f-more" accept="image/*" multiple data-up="more"></label>' : ''}</div>`;
}

export function textField(k, l, v, o = '') {
  return `<label>${l}<input id="f-${k}" data-f="${k}" value="${escapeHTML(v)}" ${o}></label>`;
}

export function moveButtons(k, i, n) {
  return `<button class="mv" data-a="${k}Up" data-n="${i}" aria-label="Move up" ${i ? '' : 'disabled'}>↑</button><button class="mv" data-a="${k}Down" data-n="${i}" aria-label="Move down" ${i < n - 1 ? '' : 'disabled'}>↓</button>`;
}

export function renderEditor() {
  const E = $('edit');
  const r = editedRoom();
  const it = r && editedItem();
  const bk = editedBook();
  let h;
  if (
    ((editing.v === 'room' || editing.v === 'item') && !r) ||
    (editing.v === 'item' && !it) ||
    (editing.v === 'book' && !bk)
  ) {
    editing = {
      v: 'home',
    };
  }
  if (editing.v === 'home') {
    h = `<h2>Edit your space</h2>${state.olderDraft ? '<p class="todo">You have older unsaved changes on this device.</p><div class="line" style="margin:10px 0 20px"><button class="btn" data-a="loadDraft">Load them</button><button class="btn alt" data-a="dropDraft">Delete them</button></div>' : ''}${textField('owner', 'Your name or the name of your space', hasOwnerName() ? state.content.owner : '', 'maxlength="40" placeholder="Visitors see this at the door and on the wall"')}${textField('tagline', 'Line under the name', state.content.tagline, 'maxlength="80"')}
  <h3>Rooms</h3>${floorPlanSVG(-1)}${state.content.rooms.map((q, i) => `<div class="row"><button data-a="room" data-id="${q.id}"><b>${i + 1}. ${escapeHTML(q.name)}</b><small>${LAYOUTS[q.layout]?.name}, ${q.items.length} ${q.items.length === 1 ? 'piece' : 'pieces'}</small></button>${moveButtons('r', i, state.content.rooms.length)}</div>`).join('')}<div class="line"><button class="btn" data-a="addRoom" ${state.content.rooms.length >= 16 ? 'disabled' : ''}>Add a room</button></div>
  <h3>Bookshelf</h3>${(state.content.books || []).map((q, i) => `<div class="row"><button data-a="book" data-id="${q.id}"><b>${escapeHTML(q.title || 'Untitled')}</b><small>${escapeHTML([q.author, q.rating ? q.rating + ' out of 5' : ''].filter(Boolean).join(', '))}</small></button>${moveButtons('b', i, state.content.books.length)}</div>`).join('') || '<p class="ex">No books yet.</p>'}${state.content.rooms.some((q) => q.layout === 'lounge') ? '' : '<p class="ex">The shelves stand in a Reading lounge. Add one so visitors can find your books.</p>'}<div class="line"><button class="btn" data-a="addBook" ${(state.content.books || []).length >= 120 ? 'disabled' : ''}>Add a book</button></div>
  <h3>Films</h3>${
    filmsList()
      .map(
        (q, i) =>
          `<div class="row"><button data-a="film" data-id="${q.id}"><b>${escapeHTML(q.title || 'Untitled')}</b><small>${escapeHTML([q.done, q.rating ? q.rating + ' out of 5' : ''].filter(Boolean).join(', '))}</small></button>${moveButtons('m', i, filmsList().length)}</div>`,
      )
      .join('') || '<p class="ex">No films yet.</p>'
  }${state.content.rooms.some((q) => q.layout === 'cinema') ? '' : '<p class="ex">Films play in a Cinema room. Add one so visitors can find them.</p>'}<div class="line"><button class="btn" data-a="addFilm" ${filmsList().length >= 60 ? 'disabled' : ''}>Add a film</button></div>
  <h3>Colours</h3><div class="pick">${Object.entries(PALETTES)
    .map(
      ([k, p]) =>
        `<button data-a="pal" data-id="${k}" aria-pressed="${k === state.content.palette}"><span class="sw">${[p.accent, p.wall, p.floor].map((c) => `<i style="background:${c}"></i>`).join('')}</span>${p.name}</button>`,
    )
    .join(
      '',
    )}</div><label class="chk"><input type="checkbox" id="f-sample" data-c="sample" ${state.content.sample ? 'checked' : ''}>Show the “sample” note at the door</label><label class="chk"><input type="checkbox" id="f-social" data-c="social" ${state.content.social !== false ? 'checked' : ''}>Let visitors see each other walk around</label><label class="chk"><input type="checkbox" id="f-guard" data-c="guard" ${state.content.guard !== false ? 'checked' : ''}>Protect my photos: no saving, and my name across large photos</label><div class="line"><button class="btn alt" data-a="signOut">Sign out</button></div>`;
  } else if (editing.v === 'book') {
    h = `<button class="back" data-a="home">← Back</button><h2>${editing.l === 'films' ? 'Film' : 'Book'}</h2>${textField('title', 'Title', bk.title, 'maxlength="90"')}${textField('author', editing.l === 'films' ? 'Director or cast' : 'Author', bk.author, 'maxlength="80"')}<div class="two"><label>Your rating<select id="f-rating" data-c="rating"><option value="0">Not rated</option>${[5, 4.5, 4, 3.5, 3, 2.5, 2, 1.5, 1].map((n) => `<option value="${n}" ${+bk.rating === n ? 'selected' : ''}>${n} out of 5</option>`).join('')}</select></label>${editing.l === 'films' ? textField('done', 'Year', bk.done, 'maxlength="30" placeholder="2024"') : textField('done', 'Finished', bk.done, 'maxlength="30" placeholder="March 2026"')}</div>${editing.l === 'films' ? `<label>What it is about<textarea id="f-text" data-f="text" maxlength="1500" placeholder="The story in a few sentences. This is what visitors read first.">${escapeHTML(bk.text || '')}</textarea></label>` + textField('fit', 'Watch it', bk.fit, 'maxlength="140" placeholder="on a rainy Sunday with tea"') + textField('watch', 'Where to watch, link (optional)', bk.watch, 'inputmode="url" placeholder="https://"') + textField('trailer', 'Trailer link (optional)', bk.trailer, 'inputmode="url" placeholder="https://"') : textField('fit', 'Good for', bk.fit, 'maxlength="140" placeholder="People starting their first job"')}
  <label>${editing.l === 'films' ? 'Poster colour' : 'Spine colour'}</label><div class="dots">${SPINE_COLORS.map(([c], i) => `<button data-a="bcol" data-n="${i}" style="background:${c}" aria-label="Colour ${i + 1}" aria-pressed="${(bk.color || 0) === i}"></button>`).join('')}</div>${editing.l === 'films' ? storySection(bk, 'Your review', 'Why you love it, favourite scenes, who to watch it with.') + photosSection(bk, 'Poster and photos. The main one is the poster.') : storySection(bk, 'Your notes', 'A summary, what you took from it, quotes, key points, photos of your mind map.') + photosSection(bk, 'Cover and photos. The main one is the cover.')}<div class="line"><button class="btn alt" data-a="delBook">Delete this ${editing.l === 'films' ? 'film' : 'book'}</button></div>`;
  } else if (editing.v === 'room') {
    h = `<button class="back" data-a="home">← All rooms</button><h2>Room</h2>${textField('name', 'Room name', r.name, 'maxlength="40"')}${(() => {
      const i = state.content.rooms.indexOf(r);
      if (!i) {
        return '<p class="ex">This is the entrance. Visitors always start here.</p>';
      }
      const LO = arrangeRooms(state.content.rooms);
      const me = LO[i];
      const below = new Set([i]);
      for (let k = 0; k < state.content.rooms.length; k++) {
        LO.forEach((o, j) => {
          if (below.has(o.p)) {
            below.add(j);
          }
        });
      }
      return `<label>Comes after<select id="f-from" data-c="from">${state.content.rooms.map((q, j) => (below.has(j) ? '' : `<option value="${q.id}" ${j === me.p ? 'selected' : ''}>${j + 1}. ${escapeHTML(q.name)}</option>`)).join('')}</select></label><label>Which way from there</label><div class="pick" style="grid-template-columns:repeat(3,1fr)">${Object.entries(
        DIRECTIONS,
      )
        .map(([d, [n, a]]) => {
          const u = LO[me.p].kids[d];
          const o = u != null && u !== i;
          return `<button data-a="dir" data-id="${d}" aria-pressed="${me.dir === d}"><span>${a} ${n}${o ? `<small>Swap with ${escapeHTML(state.content.rooms[u].name)}</small>` : ''}</span></button>`;
        })
        .join('')}</div>${floorPlanSVG(i)}`;
    })()}<label>Layout</label><div class="pick">${Object.entries(LAYOUTS)
      .map(
        ([k, l]) =>
          `<button data-a="lay" data-id="${k}" aria-pressed="${k === r.layout}">${layoutIcon(k)}<span><b>${l.name}</b><br>${l.note}</span></button>`,
      )
      .join('')}</div>
  <label>Wall colour</label><div class="pick">${Object.entries(WALLS)
    .map(
      ([k, [n, c]]) =>
        `<button data-a="wall" data-id="${k}" aria-pressed="${k === r.wall}"><span class="sw"><i style="background:${PALETTES[state.content.palette][c]}"></i></span>${n}</button>`,
    )
    .join('')}</div>
  ${
    r.layout === 'shop'
      ? ''
      : `<label>Frames on each side wall<select id="f-perWall" data-c="perWall">${[0, 2, 3, 4, 5].map((n) => `<option value="${n}" ${framesPerWall(r) === n ? 'selected' : ''}>${n || 'Only what I add'}</option>`).join('')}</select></label><p class="ex">Your own work hangs first. Free places get an art print until you add more. With more works than places, the room simply grows.</p>`
  }
  <h3>In this room</h3>${r.items.map((q, i) => `<div class="row"><button data-a="item" data-id="${q.id}"><b>${escapeHTML(q.title || 'Untitled')}</b><small>${q.type === 'object' ? 'On a stand' : 'On the wall'}${q.price ? ', ' + escapeHTML(q.price) : ''}</small></button>${moveButtons('i', i, r.items.length)}</div>`).join('') || '<p>Empty for now.</p>'}
  <div class="line"><button class="btn" data-a="addPic" ${r.items.length >= 20 ? 'disabled' : ''}>Add a picture</button><button class="btn" data-a="addObj" ${r.items.length >= 20 ? 'disabled' : ''}>Add a product</button></div><div class="line" style="margin-top:34px"><button class="btn alt" data-a="delRoom" ${state.content.rooms.length < 2 ? 'disabled' : ''}>Delete this room</button></div>`;
  } else {
    h = `<button class="back" data-a="room" data-id="${r.id}">← ${escapeHTML(r.name)}</button><h2>${it.type === 'object' ? 'Product' : 'Picture'}</h2>
  <div class="pick"><button data-a="type" data-id="picture" aria-pressed="${it.type !== 'object'}">Framed on the wall</button><button data-a="type" data-id="object" aria-pressed="${it.type === 'object'}">Object on a stand</button></div>
  ${
    it.type === 'object'
      ? `<label>Shape</label><div class="pick" style="grid-template-columns:repeat(4,1fr)">${[
          ['book', 'Book'],
          ['tablet', 'Screen'],
          ['box', 'Box'],
          ['bundle', 'Bundle'],
        ]
          .map(
            ([k, n]) =>
              `<button data-a="form" data-id="${k}" aria-pressed="${k === it.form}" style="min-height:46px;justify-content:center">${n}</button>`,
          )
          .join('')}</div>`
      : ''
  }
  ${textField('title', 'Title', it.title, 'maxlength="60"')}${textField('kind', 'What it is', it.kind, 'maxlength="60" placeholder="Mobile app, Sudoku book"')}<div class="two">${textField('price', 'Price (optional)', it.price, 'maxlength="30" placeholder="Rp 89.000"')}${it.type === 'object' ? textField('was', 'Old price (optional)', it.was, 'maxlength="30" placeholder="Rp 168.000"') : textField('year', 'Year (optional)', it.year, 'maxlength="12"')}</div>${
    it.type === 'object' && it.form === 'bundle'
      ? (() => {
          const o = state.content.rooms
            .flatMap((q) => q.items)
            .filter((q) => q.type === 'object' && q.form !== 'bundle');
          return `<label>What is in the bundle</label>${o.map((q) => `<label class="chk"><input type="checkbox" id="f-b${q.id}" data-c="inb" value="${q.id}" ${(it.bundle || []).includes(q.id) ? 'checked' : ''}>${escapeHTML(q.title)}</label>`).join('') || '<p class="ex">Add single products first, then pick them here.</p>'}`;
        })()
      : ''
  }
  ${photosSection(it, 'Photos. The main one is on show.')}
  <label>Short description<textarea id="f-text" data-f="text" maxlength="1500">${escapeHTML(it.text)}</textarea></label><label>Short points, one per line<textarea id="f-facts" data-f="facts" maxlength="800">${escapeHTML((it.facts || []).join('\n'))}</textarea></label>
  ${storySection(it, 'The story behind it', 'A longer letter: what it means, how you made it, the proof that it worked.')}
  <h3>Made with</h3>${(it.tools || []).map((t, i) => `<div class="tool"><label class="up">${imageURL(t.image) ? `<img src="${escapeHTML(imageURL(t.image))}" alt="">` : 'Logo'}<input type="file" id="f-tl${i}" accept="image/*" data-up="logo" data-n="${i}" aria-label="Logo for tool ${i + 1}"></label><input id="f-tn${i}" data-t="${i}" value="${escapeHTML(t.name)}" maxlength="30" placeholder="Figma" aria-label="Tool name"><button class="mv" data-a="rmTool" data-n="${i}" aria-label="Remove tool">×</button></div>`).join('')}<div class="line" style="margin:8px 0 20px"><button class="btn alt" data-a="addTool" ${(it.tools || []).length >= 12 ? 'disabled' : ''}>Add a tool</button></div>
  ${it.type === 'object' ? `<h3>Where to buy</h3><p class="ex">Fill in only the ones you use. Each one becomes a button.</p>${SHOPS.map(([k, n]) => `<label>${n} link<input id="f-s${k}" data-s="${k}" value="${escapeHTML(it.shop?.[k])}" inputmode="url" placeholder="https://"></label>`).join('')}<label>WhatsApp number<input id="f-swa" data-s="wa" value="${escapeHTML(it.shop?.wa)}" inputmode="tel" placeholder="0812 3456 7890"></label>` : ''}
  <label>${it.type === 'object' ? 'Other buttons' : 'Buttons and links'}</label>${(it.links || []).map((l, i) => `<div class="two">${`<label>Button text<input id="f-ll${i}" data-l="label" data-n="${i}" value="${escapeHTML(l.label)}" maxlength="30"></label><label>Link<input id="f-lu${i}" data-l="url" data-n="${i}" value="${escapeHTML(l.url)}" inputmode="url" placeholder="https://"></label>`}</div>`).join('')}<div class="line" style="margin:0 0 20px"><button class="btn alt" data-a="addLink" ${(it.links || []).length >= 4 ? 'disabled' : ''}>Add a link</button>${it.links?.length ? '<button class="btn alt" data-a="rmLink">Remove last</button>' : ''}</div>
  <label>Room<select id="f-move" data-c="move">${state.content.rooms.map((q) => `<option value="${q.id}" ${q === r ? 'selected' : ''}>${escapeHTML(q.name)}</option>`).join('')}</select></label><div class="line"><button class="btn alt" data-a="delItem">Delete this piece</button></div>`;
  }
  E.innerHTML = `<div class="body">${h}</div><div class="bar"><p id="note" role="status"></p><button class="btn alt" data-a="undoAll" id="undo">Discard</button><button class="btn" data-a="save" id="save">Save</button></div>`;
  updateSaveBar();
}

export function updateSaveBar() {
  if (!$('save')) {
    return;
  }
  $('save').disabled = !state.hasChanges || state.isBusy;
  $('undo').hidden = !state.hasChanges || state.isBusy;
  $('note').textContent =
    state.saveNote ||
    (state.hasChanges ? 'Not saved yet. Visitors still see the old version.' : 'Everything is saved.');
}
/* write down where every room is now, so that reordering the list does not move the building */
export function pinDirections() {
  const LO = arrangeRooms(state.content.rooms);
  const id = state.content.rooms.map((r) => r.id);
  state.content.rooms.forEach((r, i) => {
    if (i) {
      r.from = id[LO[i].p];
      r.dir = LO[i].dir;
    }
  });
}
/* the floor plan is drawn from the built rooms, so build first */
export function rebuildNow() {
  const y = $('edit').querySelector('.body').scrollTop;
  markChanged(false);
  buildMuseum();
  aimAtEdited();
  renderEditor();
  $('edit').querySelector('.body').scrollTop = y;
}

export function moveInList(l, i, d) {
  return l.splice(i + d, 0, l.splice(i, 1)[0]);
}

export function newPiece(t) {
  return {
    id: newId(),
    type: t,
    title: t === 'object' ? 'New product' : 'New picture',
    kind: '',
    year: '',
    price: '',
    form: 'book',
    art: '',
    image: '',
    images: [],
    text: '',
    facts: [],
    links: [],
    story: [],
    tools: [],
    ...(t === 'object'
      ? {
          shop: {
            wa: state.content.rooms.flatMap((r) => r.items).findLast((i) => i.shop?.wa)?.shop.wa || '',
          },
        }
      : {}),
  };
}

export async function uploadPhoto(f, logo) {
  const u = URL.createObjectURL(f);
  let i;
  try {
    i = await loadImage(u);
  } catch {
    throw {
      message: 'This file does not open as a photo here. Try a JPG or PNG.',
    };
  }
  const s = Math.min(1, (logo ? 320 : 1600) / Math.max(i.width, i.height));
  const [c, g] = makeCanvas(Math.max(1, Math.round(i.width * s)), Math.max(1, Math.round(i.height * s)));
  if (!logo) {
    fillRect(g, '#fff', 0, 0, c.width, c.height);
  }
  g.drawImage(i, 0, 0, c.width, c.height);
  URL.revokeObjectURL(u);
  const b = await new Promise((r) => c.toBlob(r, logo ? 'image/png' : 'image/jpeg', 0.86));
  return (await request('POST', '/api/media', b)).id;
}
/* Save sends the content to the server, which only accepts it from the owner. */
export function setupEditor() {
  $('toEdit').onclick = () => {
    if ($('edit').hidden) {
      openEditor(
        state.currentRoom > 0 || editing
          ? editing && (editing.v === 'home' || editedRoom() || editedBook())
            ? editing
            : {
                v: 'home',
              }
          : {
              v: 'home',
            },
      );
    } else {
      closeBoxes();
      pos.y = EYE_HEIGHT;
      keepInside(pos);
    }
  };
  $('edit').addEventListener('click', (e) => {
    const b = e.target.closest('[data-a]');
    if (!b || b.disabled) {
      return;
    }
    const a = b.dataset.a;
    const id = b.dataset.id;
    const n = +b.dataset.n;
    const r = editedRoom();
    const it = r && editedItem();
    const T0 = editing.v === 'book' ? editedBook() : it;
    if (/^del|^undoAll/.test(a) && !b.dataset.sure) {
      b.dataset.sure = 1;
      b.dataset.t = b.textContent;
      b.textContent = 'Tap again to confirm';
      b.classList.remove('alt');
      setTimeout(() => {
        if (b.isConnected) {
          delete b.dataset.sure;
          b.textContent = b.dataset.t;
          b.classList.add('alt');
        }
      }, 3500);
      return;
    }
    const go = (v) => {
      editing = v;
      renderEditor();
      aimAtEdited();
      $('edit').querySelector('.body').scrollTop = 0;
    };
    const re = () => {
      const t = $('edit').querySelector('.body').scrollTop;
      markChanged();
      renderEditor();
      $('edit').querySelector('.body').scrollTop = t;
    };
    ({
      home: () =>
        go({
          v: 'home',
          r: editing.r,
        }),
      room: () =>
        go({
          v: 'room',
          r: id,
        }),
      item: () =>
        go({
          v: 'item',
          r: r.id,
          i: id,
        }),
      rUp: () => {
        pinDirections();
        moveInList(state.content.rooms, n, -1);
        rebuildNow();
      },
      rDown: () => {
        pinDirections();
        moveInList(state.content.rooms, n, 1);
        rebuildNow();
      },
      iUp: () => {
        moveInList(r.items, n, -1);
        re();
      },
      iDown: () => {
        moveInList(r.items, n, 1);
        re();
      },
      addRoom: () => {
        pinDirections();
        const q = {
          from: state.content.rooms.at(-1).id,
          dir: 'ahead',
          id: newId(),
          name: 'New room',
          layout: 'rotunda',
          wall: 'light',
          items: [],
        };
        state.content.rooms.push(q);
        editing = {
          v: 'room',
          r: q.id,
        };
        rebuildNow();
        $('f-name').select();
      },
      addPic: () => {
        const q = newPiece('picture');
        r.items.push(q);
        editing = {
          v: 'item',
          r: r.id,
          i: q.id,
        };
        markChanged();
        renderEditor();
      },
      addObj: () => {
        const q = newPiece('object');
        r.items.push(q);
        editing = {
          v: 'item',
          r: r.id,
          i: q.id,
        };
        markChanged();
        renderEditor();
      },
      delRoom: () => {
        pinDirections();
        const i = state.content.rooms.indexOf(r);
        for (const q of state.content.rooms) {
          if (q.from === r.id) {
            if (i) {
              q.from = r.from;
              if (
                state.content.rooms.some((x) => x !== r && x !== q && x.from === r.from && x.dir === q.dir)
              ) {
                delete q.dir;
              } else if (!state.content.rooms.some((x) => x.from === r.from && x.dir === r.dir && x !== r)) {
                q.dir = r.dir;
              }
            } else {
              delete q.from;
            }
          }
        }
        state.content.rooms = state.content.rooms.filter((x) => x !== r);
        editing = {
          v: 'home',
        };
        rebuildNow();
      },
      delItem: () => {
        r.items = r.items.filter((x) => x !== it);
        editing = {
          v: 'room',
          r: r.id,
        };
        re();
      },
      dir: () => {
        pinDirections();
        const o = state.content.rooms.find((q) => q !== r && q.from === r.from && q.dir === id);
        if (o) {
          o.dir = r.dir;
        }
        r.dir = id;
        rebuildNow();
      },
      lay: () => {
        r.layout = id;
        delete r.perWall; // every layout has its own best number
        rebuildNow();
      },
      wall: () => {
        r.wall = id;
        re();
      },
      pal: () => {
        state.content.palette = id;
        applyPalette();
        re();
      },
      type: () => {
        it.type = id;
        re();
      },
      form: () => {
        it.form = id;
        re();
      },
      rmMain: () => {
        T0.image = '';
        re();
      },
      rmMore: () => {
        T0.images.splice(n, 1);
        re();
      },
      mkMain: () => {
        const q = T0.images.splice(n, 1)[0];
        if (T0.image) {
          T0.images.unshift(T0.image);
        }
        T0.image = q;
        re();
      },
      write: () => openWriter(T0, T0.title || 'Untitled'),
      preview: () =>
        editing.v === 'book'
          ? editing.l === 'films'
            ? readFilm(T0)
            : readBook(state.content.books.indexOf(T0))
          : readPiece({
              d: T0,
              r: state.content.rooms.indexOf(r),
            }),
      addTool: () => {
        (it.tools ||= []).push({
          name: '',
          image: '',
        });
        re();
        $('f-tn' + (it.tools.length - 1)).focus();
      },
      rmTool: () => {
        it.tools.splice(n, 1);
        re();
      },
      book: () =>
        go({
          v: 'book',
          b: id,
        }),
      film: () =>
        go({
          v: 'book',
          l: 'films',
          b: id,
        }),
      mUp: () => {
        moveInList(state.content.films, n, -1);
        re();
      },
      mDown: () => {
        moveInList(state.content.films, n, 1);
        re();
      },
      addFilm: () => {
        const q = {
          id: newId(),
          title: 'New film',
          author: '',
          rating: 0,
          fit: '',
          text: '',
          done: '',
          watch: '',
          trailer: '',
          color: (state.content.films ||= []).length % SPINE_COLORS.length,
          image: '',
          images: [],
          font: 'clean',
          story: [],
        };
        state.content.films.unshift(q);
        editing = {
          v: 'book',
          l: 'films',
          b: q.id,
        };
        markChanged();
        renderEditor();
        $('f-title').select();
      },
      addBook: () => {
        const q = {
          id: newId(),
          title: 'New book',
          author: '',
          rating: 0,
          fit: '',
          done: '',
          color: (state.content.books ||= []).length % SPINE_COLORS.length,
          image: '',
          images: [],
          font: 'book',
          story: [],
        };
        state.content.books.unshift(q);
        editing = {
          v: 'book',
          b: q.id,
        };
        markChanged();
        renderEditor();
        $('f-title').select();
      },
      bUp: () => {
        moveInList(state.content.books, n, -1);
        re();
      },
      bDown: () => {
        moveInList(state.content.books, n, 1);
        re();
      },
      bcol: () => {
        T0.color = n;
        re();
      },
      delBook: () => {
        const k = editing.l === 'films' ? 'films' : 'books';
        state.content[k] = state.content[k].filter((x) => x !== T0);
        editing = {
          v: 'home',
        };
        re();
      },
      addLink: () => {
        (it.links ||= []).push({
          label: 'Open',
          url: '',
        });
        re();
      },
      rmLink: () => {
        it.links.pop();
        re();
      },
      loadDraft: () => {
        state.content = state.olderDraft.s;
        state.olderDraft = null;
        state.hasChanges = true;
        applyPalette();
        buildMuseum();
        renderEditor();
        saveDraft();
      },
      dropDraft: () => {
        state.olderDraft = null;
        try {
          localStorage.removeItem(DRAFT_KEY);
        } catch {}
        renderEditor();
      },
      signOut: async () => {
        try {
          await request('POST', '/api/auth/logout');
        } catch {}
        location.href = '/';
      },
      undoAll: () => {
        state.content = structuredClone(state.savedContent);
        state.content.rev = state.baseRevision;
        state.hasChanges = false;
        try {
          localStorage.removeItem(DRAFT_KEY);
        } catch {}
        editing = {
          v: 'home',
        };
        applyPalette();
        if (state.scene) {
          buildMuseum();
        }
        renderEditor();
        aimAtEdited();
      },
      save: saveMuseum,
    })[a]?.();
  });
  $('edit').addEventListener('input', (e) => {
    const t = e.target;
    const v = t.value;
    const r = editedRoom();
    const it = r && editedItem();
    if (t.dataset.s) {
      (it.shop ||= {})[t.dataset.s] = v;
      markChanged(false);
    } else if (t.dataset.t) {
      it.tools[+t.dataset.t].name = v;
      markChanged(false);
    } else if (t.dataset.f) {
      const k = t.dataset.f;
      if (editing.v === 'home') {
        state.content[k] = v;
        updateDoor();
      } else if (editing.v === 'book') {
        editedBook()[k] = v;
      } else if (editing.v === 'room') {
        r[k] = v;
      } else if (k === 'facts') {
        it.facts = v
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean);
      } else {
        it[k] = v;
      }
      markChanged(
        (!/text|facts|was|watch|trailer/.test(k) && !(k === 'fit' || k === 'done')) ||
          (editing.l === 'films' && editing.v === 'book'),
      );
    } else if (t.dataset.l) {
      it.links[+t.dataset.n][t.dataset.l] = v;
      markChanged(false);
    }
  });
  $('edit').addEventListener('change', async (e) => {
    const t = e.target;
    const r = editedRoom();
    const it = r && editedItem();
    const T0 = editing.v === 'book' ? editedBook() : it;
    if (
      t.dataset.s &&
      t.dataset.s !== 'wa' &&
      t.value &&
      !safeLink(t.value) &&
      /^[\w-]+(\.[\w-]+)+/.test(t.value)
    ) {
      it.shop[t.dataset.s] = t.value = 'https://' + t.value;
      markChanged(false);
    } else if (
      (t.dataset.f === 'watch' || t.dataset.f === 'trailer') &&
      t.value &&
      !safeLink(t.value) &&
      /^[\w-]+(\.[\w-]+)+/.test(t.value)
    ) {
      T0[t.dataset.f] = t.value = 'https://' + t.value;
      markChanged(false);
    } else if (t.dataset.c === 'rating') {
      T0.rating = +t.value;
      markChanged(editing.l === 'films');
    } else if (t.dataset.c === 'inb') {
      const l = (it.bundle ||= []);
      it.bundle = t.checked ? [...l, t.value] : l.filter((x) => x !== t.value);
      markChanged();
    } else if (t.dataset.c === 'social') {
      state.content.social = t.checked;
      t.checked ? joinCompany() : leaveCompany();
      markChanged(false);
    } else if (t.dataset.c === 'guard') {
      state.content.guard = t.checked;
      updateGuard();
      markChanged();
    } else if (t.dataset.c === 'sample') {
      state.content.sample = t.checked;
      markChanged(false);
    } else if (t.dataset.c === 'perWall') {
      r.perWall = +t.value;
      rebuildNow();
    } else if (t.dataset.c === 'from') {
      pinDirections();
      r.from = t.value;
      const f = Object.keys(DIRECTIONS)
        .sort((a, b) => (b === r.dir) - (a === r.dir) || (b === 'ahead') - (a === 'ahead'))
        .find((d) => !state.content.rooms.some((q) => q !== r && q.from === r.from && q.dir === d));
      r.dir = f || r.dir;
      rebuildNow();
    } else if (t.dataset.c === 'move') {
      const q = state.content.rooms.find((x) => x.id === t.value);
      r.items = r.items.filter((x) => x !== it);
      q.items.push(it);
      editing.r = q.id;
      markChanged();
      renderEditor();
    } else if (t.dataset.l === 'url' && t.value && !safeLink(t.value) && /^[\w-]+(\.[\w-]+)+/.test(t.value)) {
      it.links[+t.dataset.n].url = t.value = 'https://' + t.value;
      markChanged(false);
    } else if (t.dataset.up && t.files.length) {
      const fs = [...t.files];
      const logo = t.dataset.up === 'logo';
      state.isBusy = true;
      state.saveNote = 'Uploading…';
      updateSaveBar();
      try {
        for (const f of logo ? fs.slice(0, 1) : fs.slice(0, 12 - (T0.images?.length || 0))) {
          const id = await uploadPhoto(f, logo);
          if (logo) {
            it.tools[+t.dataset.n].image = id;
          } else if (!T0.image) {
            T0.image = id;
          } else {
            (T0.images ||= []).push(id);
          }
        }
        state.saveNote = '';
      } catch (x) {
        state.saveNote = x?.message || 'That photo could not be uploaded. Try a JPG or PNG.';
      }
      const n = state.saveNote;
      state.isBusy = false;
      markChanged(!logo);
      state.saveNote = n;
      const y = $('edit').querySelector('.body')?.scrollTop;
      if (editing.i === it?.id || editing.b === T0?.id) {
        renderEditor();
        $('edit').querySelector('.body').scrollTop = y;
      } else {
        updateSaveBar();
      }
    }
  });
}
