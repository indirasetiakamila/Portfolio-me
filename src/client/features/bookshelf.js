// The bookshelf: pick a book by its spine.

import { state } from '../state.js';
import { isOwner } from '../editor/account.js';
import { readBook } from './reader.js';
import { imageURL } from '../images/pictures.js';
import { $, escapeHTML, isSmallScreen } from '../lib/dom.js';
import { glideTo } from '../museum/movement.js';
import { closeBoxes, closePanel, updateControls } from '../ui/panels.js';

export const SPINE_COLORS = [
  ['#7a2a2c', '#fbe8d6'],
  ['#e2b48d', '#43161a'],
  ['#2b1614', '#f3cfa6'],
  ['#c4694b', '#fff3e6'],
  ['#efe0cc', '#5b1a1e'],
  ['#66724a', '#f7f0dc'],
  ['#a9826a', '#2b1614'],
  ['#46525c', '#f6e7d6'],
];
export function spineColor(b) {
  return SPINE_COLORS[b.color] || SPINE_COLORS[0];
}

export function hashCode(s) {
  let k = 7;
  for (const c of s) {
    k = (k * 31 + c.charCodeAt(0)) >>> 0;
  }
  return k;
}

export function starsHTML(n, l = '') {
  const v = Math.max(0, Math.min(5, +n || 0));
  return v
    ? `<span class="stars" role="img" aria-label="${v} out of 5"><svg viewBox="0 0 100 20" aria-hidden="true"><defs><clipPath id="s${l}${v * 2}"><rect width="${v * 20}" height="20"/></clipPath></defs>${[0, 1].map((k) => `<g ${k ? `clip-path="url(#s${l}${v * 2})" class="on"` : ''}>${[0, 1, 2, 3, 4].map((i) => `<path transform="translate(${i * 20} 0)" d="M10 1.800l2.500 5.300 5.800.800-4.200 4 1 5.800-5.100-2.800-5.100 2.800 1-5.800-4.200-4 5.800-.800z"/>`).join('')}</g>`).join('')}</svg><b>${v}</b></span>`
    : '';
}

export function coverHTML(b) {
  const [a, f] = spineColor(b);
  return imageURL(b.image)
    ? `<span class="cov" style="background:${a}"><img src="${escapeHTML(imageURL(b.image))}" alt=""></span>`
    : `<span class="cov" style="background:${a};color:${f}"><b>${escapeHTML(b.title)}</b><i>${escapeHTML(b.author)}</i></span>`;
}
export let selectedBook = -1;
export function openShelf(unit) {
  closeBoxes();
  closePanel();
  state.sitting = null;
  const go = () => {
    $('shelf').hidden = false;
    renderShelves();
    updateControls();
    const l = state.content.books || [];
    selectBook(l.length ? Math.min(l.length - 1, Math.max(0, selectedBook)) : -1);
  };
  if (unit && state.scene) {
    const r = state.builtRooms[unit.room];
    const q = r.shelves[unit.shelf];
    state.currentStop = -1;
    glideTo(unit.room, q.x + Math.sin(q.ry) * 1.5, q.z + Math.cos(q.ry) * 1.5, q.ry, 0, go);
  } else {
    go();
  }
}

export function renderShelves() {
  const box = $('sRows');
  const W = box.clientWidth - 20;
  const l = state.content.books || [];
  let out = [[]];
  let w = 0;
  const room = isSmallScreen() ? 64 : 100;
  l.forEach((b, i) => {
    const k = hashCode(b.id || b.title);
    const t = (isSmallScreen() ? 38 : 46) + (k % 5) * 4;
    const h = (isSmallScreen() ? 190 : 246) + (k % 7) * 7;
    if (w + t + 4 + room > W && out.at(-1).length) {
      out.push([]);
      w = 0;
    }
    w += t + 4;
    out.at(-1).push({
      b,
      i,
      t,
      h,
    });
  });
  if (out.length < 2 && innerHeight > 860) {
    out.push([]);
  }
  box.innerHTML = l.length
    ? out
        .map(
          (r) =>
            `<div class="srow">${r
              .map(({ b, i, t, h }) => {
                const [a, f] = spineColor(b);
                return `<button class="bk" data-i="${i}" style="--t:${t}px;--h:${h}px;--c:${a};--f:${f}" aria-label="${escapeHTML(b.title)}${b.author ? ', ' + escapeHTML(b.author) : ''}"><span class="b3"><span class="sp"><b>${escapeHTML(b.title)}</b>${b.title.length < (isSmallScreen() ? 12 : 20) ? `<i>${escapeHTML(b.author)}</i>` : ''}</span>${coverHTML(b)}</span></button>`;
              })
              .join('')}</div>`,
        )
        .join('')
    : `<p class="none">${isOwner ? 'No books yet. Add your first one in Edit, under Bookshelf.' : 'No books here yet.'}</p>`;
}

export function selectBook(i) {
  selectedBook = i;
  const b = (state.content.books || [])[i];
  $('sRows')
    .querySelectorAll('.bk')
    .forEach((x) => x.classList.toggle('on', +x.dataset.i === i));
  $('sInfo').innerHTML = b
    ? `${coverHTML(b)}<div><h3>${escapeHTML(b.title)}</h3><p>${escapeHTML(b.author)}</p>${starsHTML(b.rating, 'p')}${b.fit ? `<p class="fit"><b>Good for</b> ${escapeHTML(b.fit)}</p>` : ''}<button class="btn" id="sOpen">Open the book</button></div>`
    : '';
  if (b) {
    $('sOpen').onclick = () => readBook(i);
  }
}

export function setupBookshelf() {
  {
    const s = $('sRows');
    s.addEventListener('pointerover', (e) => {
      const b = e.target.closest('.bk');
      if (b && e.pointerType === 'mouse' && +b.dataset.i !== selectedBook) {
        selectBook(+b.dataset.i);
      }
    });
    s.addEventListener('focusin', (e) => {
      const b = e.target.closest('.bk');
      if (b && b.matches(':focus-visible')) {
        selectBook(+b.dataset.i);
      }
    });
    let was = -1;
    s.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('.bk');
      was = b && e.pointerType !== 'mouse' ? selectedBook : b ? +b.dataset.i : -1;
    });
    s.addEventListener('click', (e) => {
      const b = e.target.closest('.bk');
      if (!b) {
        return;
      }
      const i = +b.dataset.i;
      if (e.detail === 0 || was === i) {
        readBook(i);
      } else {
        selectBook(i);
      }
      was = -1;
    });
  }
  $('sX').onclick = () => {
    $('shelf').hidden = true;
    updateControls();
  };
}
