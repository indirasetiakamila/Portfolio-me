// Long texts are stored as a list of plain blocks, never as HTML. This turns blocks into HTML and back.

import { imageURL } from '../images/pictures.js';
import { escapeHTML, safeLink } from '../lib/dom.js';

export const HIGHLIGHTS = {
  1: ['Yellow', 'rgb(250, 224, 150)'],
  2: ['Rose', 'rgb(246, 196, 186)'],
  3: ['Sage', 'rgb(209, 219, 184)'],
};
export const FONTS = {
  clean: ['Clean', 'Figtree,system-ui,sans-serif'],
  book: ['Bookish', 'Lora,Georgia,serif'],
  type: ['Typewriter', '"Courier Prime",Courier,monospace'],
  hand: ['Handwritten', 'Caveat,cursive'],
};
export function runsHTML(c) {
  return (c || [])
    .map((r) => {
      const [t, f = '', u] = typeof r === 'string' ? [r] : r;
      let h = escapeHTML(t).replace(/\n/g, '<br>');
      const m = /[123]/.exec(f)?.[0];
      if (m) {
        h = `<mark style="background-color:${HIGHLIGHTS[m][1]}">${h}</mark>`;
      }
      if (f.includes('u')) {
        h = `<u>${h}</u>`;
      }
      if (f.includes('i')) {
        h = `<i>${h}</i>`;
      }
      if (f.includes('b')) {
        h = `<b>${h}</b>`;
      }
      if (u && safeLink(u)) {
        h = `<a href="${escapeHTML(safeLink(u))}" target="_blank" rel="noopener">${h}</a>`;
      }
      return h;
    })
    .join('');
}

export function storyHTML(l, edit) {
  return (l || [])
    .map((b) => {
      const c = runsHTML(b.c) || (edit ? '<br>' : '');
      switch (b.t) {
        case 'h2':
          return `<h2>${c}</h2>`;
        case 'h3':
          return `<h3>${c}</h3>`;
        case 'quote':
          return `<blockquote>${c}</blockquote>`;
        case 'key':
        case 'note':
          return `<p class="${b.t}">${c}</p>`;
        case 'ul':
        case 'ol':
          return `<${b.t}>${(b.l || []).map((i) => `<li>${runsHTML(i) || (edit ? '<br>' : '')}</li>`).join('')}</${b.t}>`;
        case 'hr':
          return '<hr>';
        case 'img':
          return imageURL(b.src)
            ? `<figure ${edit ? 'contenteditable="false"' : ''} data-src="${escapeHTML(b.src)}"><img src="${escapeHTML(imageURL(b.src))}" alt="${escapeHTML(b.cap || '')}">${edit ? `<button type="button" class="rm" aria-label="Remove photo">×</button><figcaption contenteditable="true" data-ph="Add a caption">${escapeHTML(b.cap)}</figcaption>` : b.cap ? `<figcaption>${escapeHTML(b.cap)}</figcaption>` : ''}</figure>`
            : '';
        default:
          return `<p>${c}</p>`;
      }
    })
    .join('');
}

export function plainText(l) {
  return (l || [])
    .map((b) =>
      [b.c, ...(b.l || [])]
        .filter(Boolean)
        .map((c) => c.map((r) => (typeof r === 'string' ? r : r[0])).join(''))
        .join(' '),
    )
    .join(' ')
    .trim();
}

export function hasStory(d) {
  return (d.story || []).some((b) => b.t === 'img' || plainText([b]));
}

export function runsFromDOM(n, f = '', u = '') {
  const o = [];
  const push = (r) => {
    const p = o.at(-1);
    if (p && p[1] === r[1] && p[2] === r[2]) {
      p[0] += r[0];
    } else {
      o.push(r);
    }
  };
  const walk = (n, f, u) => {
    if (n.nodeType === 3) {
      const t = n.data.replace(/[\n\t]+/g, ' ').replace(/\u00a0/g, ' ');
      if (t) {
        push([t, f, u]);
      }
      return;
    }
    if (n.nodeType !== 1 || /^(SCRIPT|STYLE|BUTTON|FIGURE|IMG|UL|OL)$/.test(n.tagName)) {
      return;
    }
    if (n.tagName === 'BR') {
      if (n.nextSibling) {
        push(['\n', f, u]);
      }
      return;
    }
    const on = (c) => {
      if (!f.includes(c)) {
        f += c;
      }
    };
    const g = n.tagName;
    const s = n.style;
    if (g === 'B' || g === 'STRONG' || +s.fontWeight >= 600 || s.fontWeight === 'bold') {
      on('b');
    }
    if (g === 'I' || g === 'EM' || s.fontStyle === 'italic') {
      on('i');
    }
    if (g === 'U' || (/underline/.test(s.textDecoration) && g !== 'A')) {
      on('u');
    }
    const bg = s.backgroundColor;
    for (const k in HIGHLIGHTS) {
      if (bg === HIGHLIGHTS[k][1]) {
        f = f.replace(/[123]/, '') + k;
      }
    }
    if (g === 'A' && safeLink(n.getAttribute('href'))) {
      u = safeLink(n.getAttribute('href'));
    }
    n.childNodes.forEach((c) => walk(c, f, u));
  };
  n.childNodes.forEach((c) => walk(c, f, u));
  return o.map(([t, f, u]) => (u ? [t, f, u] : f ? [t, f] : t));
}

export function isBlockElement(n) {
  return (
    n.nodeType === 1 &&
    /^(P|DIV|H[1-6]|BLOCKQUOTE|UL|OL|HR|FIGURE|SECTION|ARTICLE|MAIN|LI|TABLE|TBODY|TR|TD|PRE)$/.test(
      n.tagName,
    )
  );
}

export function blocksFromDOM(root) {
  const o = [];
  let loose = null;
  const flush = () => {
    if (loose) {
      const c = runsFromDOM(loose);
      if (
        c.length &&
        plainText([
          {
            c,
          },
        ])
      ) {
        o.push({
          t: 'p',
          c,
        });
      }
      loose = null;
    }
  };
  const go = (n, as) => {
    for (const c of [...n.childNodes]) {
      if (
        !isBlockElement(c) &&
        !(c.nodeType === 1 && c.querySelector?.('p,div,h1,h2,h3,ul,ol,figure,blockquote'))
      ) {
        if (
          c.nodeType === 8 ||
          (c.nodeType === 1 && /^(SCRIPT|STYLE|BUTTON|META|LINK|TITLE)$/.test(c.tagName))
        ) {
          continue;
        }
        (loose ||= document.createElement('p')).append(c.cloneNode(true));
        continue;
      }
      flush();
      const g = c.tagName;
      if (g === 'HR') {
        o.push({
          t: 'hr',
        });
      } else if (g === 'FIGURE') {
        if (imageURL(c.dataset.src || '')) {
          o.push({
            t: 'img',
            src: c.dataset.src,
            cap: (c.querySelector('figcaption')?.textContent || '').trim(),
          });
        }
      } else if (g === 'UL' || g === 'OL') {
        o.push({
          t: g.toLowerCase(),
          l: [...c.children].map((i) => runsFromDOM(i)),
        });
      } else {
        const t = /^H[12]$/.test(g)
          ? 'h2'
          : /^H/.test(g)
            ? 'h3'
            : g === 'BLOCKQUOTE'
              ? 'quote'
              : c.classList.contains('key')
                ? 'key'
                : c.classList.contains('note')
                  ? 'note'
                  : as || 'p';
        if ([...c.children].some(isBlockElement)) {
          go(c, t);
        } else {
          o.push({
            t,
            c: runsFromDOM(c),
          });
        }
      }
    }
    flush();
  };
  go(root);
  return o.filter(
    (b) => b.t === 'hr' || b.t === 'img' || (b.l ? (b.l = b.l.filter((c) => c.length)).length : b.c.length),
  );
}

/* the writing page */
