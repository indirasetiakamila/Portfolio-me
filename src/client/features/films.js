// The film list and what plays on the cinema screen.

import { state } from '../state.js';
import { isOwner } from '../editor/account.js';
import { hasStory, plainText } from '../editor/blocks.js';
import { openEditor } from '../editor/editor.js';
import { SPINE_COLORS, hashCode, spineColor, starsHTML } from './bookshelf.js';
import { star } from './frames.js';
import { openReader } from './reader.js';
import { imageURL } from '../images/pictures.js';
import {
  SANS_FONT,
  canvasToURL,
  drawText,
  fillCircle,
  fillRect,
  loadImage,
  makeCanvas,
} from '../lib/canvas.js';
import { $, escapeHTML, safeLink } from '../lib/dom.js';
import { sitDown } from '../museum/movement.js';
import { closePopup, openPopup } from '../ui/popup.js';

export function filmsList() {
  return state.content.films || [];
}

/** What the film is about. Older films may only have a review, so that is shown instead. */
export function aboutFilm(f) {
  return f.text?.trim() || plainText(f.story);
}

function wrapLines(g, text, font, width) {
  g.font = font;
  const lines = [];
  for (const paragraph of text.split(/\n+/)) {
    let line = '';
    for (const word of paragraph.split(/\s+/)) {
      const longer = (line + ' ' + word).trim();
      if (line && g.measureText(longer).width > width) {
        lines.push(line);
        line = word;
      } else {
        line = longer;
      }
    }
    if (line) {
      lines.push(line);
    }
  }
  return lines;
}

export function drawScreen(r) {
  const s = r?.screen;
  if (!s) {
    return;
  }
  const f = filmsList()[state.filmOnScreen % Math.max(1, filmsList().length)];
  const { g, t } = s;
  const W = 1400;
  const H = 720;
  const [a] = f ? spineColor(f) : SPINE_COLORS[2];
  const gr = g.createLinearGradient(0, 0, W, H);
  gr.addColorStop(0, a);
  gr.addColorStop(1, '#160909');
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  if (!f) {
    drawText(g, 'Films coming soon', W / 2, H / 2, 90, '#f3d9b8', 'center');
    t.needsUpdate = true;
    return;
  }
  const px = 80;
  const py = 80;
  const pw = 390;
  const ph = 560;
  const paintP = (i) => {
    g.save();
    g.beginPath();
    g.rect(px, py, pw, ph);
    g.clip();
    if (i) {
      const k = Math.max(pw / i.width, ph / i.height);
      g.drawImage(i, px + (pw - i.width * k) / 2, py + (ph - i.height * k) / 2, i.width * k, i.height * k);
    } else {
      posterArt(g, f, px, py, pw, ph);
    }
    g.restore();
    t.needsUpdate = true;
    state.framesToDraw = 4;
  };
  paintP();
  if (imageURL(f.image)) {
    const id = f.id;
    loadImage(imageURL(f.image))
      .then((i) => {
        if (filmsList()[state.filmOnScreen % filmsList().length]?.id === id) {
          paintP(i);
        }
      })
      .catch(() => {});
  }
  g.font = '88px Marcellus,Georgia,serif';
  let L = [''];
  for (const q of f.title.split(/\s+/)) {
    const n = (L.at(-1) + ' ' + q).trim();
    if (g.measureText(n).width > 780 && L.at(-1)) {
      L.push(q);
    } else {
      L[L.length - 1] = n;
    }
  }
  L = L.slice(0, 3);
  L.forEach((l, i) => drawText(g, l, 540, 190 + i * 96, 88, '#fff3e2', 'left', undefined, 800));
  let y = 190 + L.length * 96 - 20;
  drawText(g, [f.done, f.author].filter(Boolean).join(', '), 540, y, 40, '#e6bfa0', 'left', SANS_FONT, 800);
  y += 80;
  const n = +f.rating || 0;
  if (n) {
    for (let i = 0; i < 5; i++) {
      star(g, n >= i + 1 ? '#f0b65a' : n > i ? '#a87b3c' : '#5c3a30', 552 + i * 31, y - 30, 12);
    }
    y += 36;
  }
  // the description, as many lines as there is room for
  const lines = wrapLines(g, aboutFilm(f), `36px ${SANS_FONT}`, 780);
  const room = Math.max(1, Math.floor((650 - y) / 50));
  lines.slice(0, room).forEach((l, i) => {
    const cut = i === room - 1 && lines.length > room;
    drawText(g, cut ? l.replace(/[\s,.;:]*\S*$/, '…') : l, 540, y + i * 50, 36, '#fff3e2', 'left', SANS_FONT);
  });
  t.needsUpdate = true;
  state.framesToDraw = 4;
}
/* made-up poster for a film without a picture */
export function posterArt(g, f, x, y, w, h) {
  const [a, b] = spineColor(f);
  const k = hashCode(f.id);
  fillRect(g, a, x, y, w, h);
  g.save();
  g.globalAlpha = 0.9;
  fillCircle(g, b, x + w * (0.3 + (k % 5) * 0.1), y + h * 0.36, w * 0.27);
  g.globalAlpha = 0.55;
  g.fillStyle = '#160909';
  g.beginPath();
  g.moveTo(x, y + h);
  g.lineTo(x, y + h * 0.62);
  for (let i = 0; i <= 6; i++) {
    g.lineTo(x + (w * i) / 6, y + h * (0.62 - ((k >> i) % 5) * 0.045));
  }
  g.lineTo(x + w, y + h);
  g.fill();
  g.restore();
  g.font = w * 0.13 + 'px Marcellus,Georgia,serif';
  const L = [''];
  for (const q of f.title.split(/\s+/)) {
    const n = (L.at(-1) + ' ' + q).trim();
    if (g.measureText(n).width > w * 0.84 && L.at(-1)) {
      L.push(q);
    } else {
      L[L.length - 1] = n;
    }
  }
  L.forEach((l, i) =>
    drawText(
      g,
      l,
      x + w * 0.08,
      y + h * 0.92 - (L.length - 1 - i) * w * 0.145,
      (w * 0.13) | 0,
      '#fff3e2',
      'left',
      undefined,
      w * 0.84,
    ),
  );
}
export const posterCache = {};
export function posterURL(f) {
  return (
    imageURL(f.image) ||
    (posterCache[f.id + f.title + f.color] ||= (() => {
      const [c, g] = makeCanvas(420, 600);
      posterArt(g, f, 0, 0, 420, 600);
      return canvasToURL(c);
    })())
  );
}

export function openFilmList() {
  const l = filmsList();
  openPopup(
    `<h2>Films I would watch again</h2>${l.length ? `<div class="films"><div class="flist">${l.map((f, i) => `<button data-f="${i}" aria-label="${escapeHTML(f.title)}"><img src="${escapeHTML(posterURL(f))}" alt=""></button>`).join('')}</div><div class="fone" aria-live="polite"></div></div>` : `<p class="none">${isOwner ? 'No films yet. Add your first one in Edit, under Films.' : 'No films here yet.'}</p>`}`,
    'wide',
  );
  if (!l.length) {
    return;
  }
  const one = (i) => {
    state.filmOnScreen = i;
    state.screenTimer = -40;
    state.builtRooms.forEach(drawScreen);
    const f = l[i];
    const p = $('pop');
    p.querySelectorAll('[data-f]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.f === i));
    const o = p.querySelector('.fone');
    o.innerHTML = `<h3>${escapeHTML(f.title)}</h3><p class="by">${escapeHTML([f.done, f.author].filter(Boolean).join(', '))}</p>${starsHTML(f.rating, 'f')}${aboutFilm(f) ? `<p class="about">${escapeHTML(aboutFilm(f))}</p>` : isOwner ? '<p class="ex">No description yet. Add one in Edit, under Films.</p>' : ''}${f.fit ? `<p class="ex"><b>Watch it</b> ${escapeHTML(f.fit)}</p>` : ''}<div class="links">${safeLink(f.watch) ? `<a class="btn" target="_blank" rel="noopener" href="${escapeHTML(safeLink(f.watch))}">Where to watch</a>` : ''}${safeLink(f.trailer) ? `<a class="btn alt" target="_blank" rel="noopener" href="${escapeHTML(safeLink(f.trailer))}">Trailer</a>` : ''}${hasStory(f) ? '<button class="btn alt" id="fRead">Read my review</button>' : ''}<button class="btn alt" id="fShow">Show it on the big screen</button></div>`;
    $('fShow').onclick = () => {
      closePopup();
      if (!state.sitting) {
        const k = state.builtRooms.findIndex((r) => r.screen);
        if (k >= 0) {
          sitDown(k, 1);
        }
      }
    };
    const q = $('fRead');
    if (q) {
      q.onclick = () => readFilm(f);
    }
  };
  $('pop').querySelector('.flist').onclick = (e) => {
    const b = e.target.closest('[data-f]');
    if (b) {
      one(+b.dataset.f);
    }
  };
  one(state.filmOnScreen % l.length);
}

export function filmCover(f) {
  return `<span class="cov"><img src="${escapeHTML(posterURL(f))}" alt=""></span>`;
}

export function readFilm(f) {
  return openReader({
    d: f,
    cover: filmCover(f),
    left: `${filmCover(f)}<h2>${escapeHTML(f.title)}</h2><p class="by">${escapeHTML([f.done, f.author].filter(Boolean).join(', '))}</p>${starsHTML(f.rating, 'g')}${f.fit ? `<dl><dt>Watch it</dt><dd>${escapeHTML(f.fit)}</dd></dl>` : ''}`,
    edit: () => {
      closePopup();
      openEditor({
        v: 'book',
        l: 'films',
        b: f.id,
      });
    },
  });
}
