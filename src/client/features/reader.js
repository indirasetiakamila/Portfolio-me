// The open book. Also the letter on the back of a piece, and film reviews.

import { state } from '../state.js';
import { isOwner } from '../editor/account.js';
import { FONTS, hasStory, plainText, storyHTML } from '../editor/blocks.js';
import { openEditor } from '../editor/editor.js';
import { coverHTML, starsHTML } from './bookshelf.js';
import { openLightbox } from './lightbox.js';
import { linksHTML } from './shop.js';
import { imageURL, thumbnail } from '../images/pictures.js';
import { $, escapeHTML, reducedMotion } from '../lib/dom.js';
import { flipPiece } from '../museum/loop.js';

export let openingTimer;
export let onReaderClose = null;
export function openReader({ cover, left, d, letter, edit, shut }) {
  const L = [...(d.images || [])].filter(imageURL);
  const t = plainText(d.story);
  const R = $('read');
  onReaderClose = shut || null;
  state.zoomImages = [
    ...(d.image ? [d.image] : []),
    ...L,
    ...(d.story || []).filter((b) => b.t === 'img').map((b) => b.src),
  ].filter((x, i, a) => imageURL(x) && a.indexOf(x) === i);
  R.className = letter ? 'letter' : '';
  R.innerHTML = `<button class="x" aria-label="Close">×</button><div class="book"><div class="pg l">${left}${edit && isOwner ? '<button class="btn alt" data-r="edit">Edit</button>' : ''}</div><div class="pg r"><article class="prose" data-font="${FONTS[d.font] ? d.font : 'clean'}" style='font-family:${FONTS[d.font]?.[1] || FONTS.clean[1]}'>${hasStory(d) ? storyHTML(d.story) : '<p class="none">No notes written yet.</p>'}</article>${L.length ? `<h3 class="gh">Photos</h3><div class="gal">${L.map((x) => `<button data-z="${escapeHTML(x)}"><img src="${escapeHTML(imageURL(x))}" alt=""></button>`).join('')}</div>` : ''}${t.length > 900 ? `<p class="mins">About ${Math.max(1, Math.round(t.split(/\s+/).length / 200))} min read</p>` : ''}</div><div class="flap" aria-hidden="true"><div class="fr">${cover}</div><div class="bk2"></div></div></div>`;
  R.hidden = false;
  clearTimeout(openingTimer);
  if (!reducedMotion) {
    R.classList.add('opening');
    openingTimer = setTimeout(() => R.classList.remove('opening'), 1150);
  }
  R.querySelector('.x').onclick = closeReader;
  R.querySelector('.x').focus({
    preventScroll: true,
  });
  const e = R.querySelector('[data-r=edit]');
  if (e) {
    e.onclick = () => {
      const f = edit;
      closeReader();
      f();
    };
  }
}

export function closeReader() {
  $('read').hidden = true;
  onReaderClose?.();
  onReaderClose = null;
}

export function readBook(i) {
  const b = state.content.books[i];
  openReader({
    d: b,
    cover: coverHTML(b),
    left: `${coverHTML(b)}<h2>${escapeHTML(b.title)}</h2><p class="by">${escapeHTML(b.author)}</p>${starsHTML(b.rating, 'r')}<dl>${b.fit ? `<dt>Good for</dt><dd>${escapeHTML(b.fit)}</dd>` : ''}${b.done ? `<dt>Finished</dt><dd>${escapeHTML(b.done)}</dd>` : ''}</dl>`,
    edit: () => {
      $('shelf').hidden = true;
      openEditor({
        v: 'book',
        b: b.id,
      });
    },
  });
}

export function readPiece(st) {
  const d = st.d;
  const go = () =>
    openReader({
      d,
      letter: true,
      shut: () => flipPiece(st, 0),
      cover: `<span class="cov env"><b>${escapeHTML(d.title)}</b></span>`,
      left: `<span class="ph"><img src="${escapeHTML(thumbnail(d))}" alt=""></span><h2>${escapeHTML(d.title)}</h2><p class="by">${escapeHTML([d.kind, d.year].filter(Boolean).join(', '))}</p>${toolsHTML(d)}${linksHTML(d)}`,
      edit: () =>
        openEditor({
          v: 'item',
          r: state.content.rooms[st.r].id,
          i: d.id,
        }),
    });
  if (reducedMotion || !st.flip || !state.scene) {
    return go();
  }
  flipPiece(st, Math.PI);
  setTimeout(go, 620);
}

export function toolsHTML(d) {
  return d.tools?.length
    ? `<div class="toolset"><b>Made with</b><ul>${d.tools.map((t) => `<li>${imageURL(t.image) ? `<img src="${escapeHTML(imageURL(t.image))}" alt="">` : ''}<span>${escapeHTML(t.name)}</span></li>`).join('')}</ul></div>`
    : '';
}

export function setupReader() {
  $('read').addEventListener('click', (e) => {
    const z = e.target.closest('[data-z]');
    const f = e.target.closest('figure');
    if (z) {
      openLightbox(z.dataset.z);
    } else if (f) {
      openLightbox(f.dataset.src);
    } else if (e.target === $('read')) {
      closeReader();
    }
  });
}
