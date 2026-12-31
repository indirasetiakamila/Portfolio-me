// The full-page writing view.

import { FONTS, HIGHLIGHTS, blocksFromDOM, runsHTML, storyHTML } from './blocks.js';
import { markChanged, renderEditor, uploadPhoto } from './editor.js';
import { $, safeLink } from '../lib/dom.js';

/* the writing page */
export let writing = null;
export function openWriter(d, name) {
  writing = {
    d,
    name,
    hist: [],
    at: -1,
  };
  const w = $('write');
  w.hidden = false;
  $('wTitle').textContent = name;
  const e = $('wPage');
  e.innerHTML = storyHTML(d.story, true) || '<p><br></p>';
  e.style.fontFamily = FONTS[d.font]?.[1] || FONTS.clean[1];
  e.dataset.font = d.font || 'clean';
  $('wFont').value = d.font || 'clean';
  $('wLinkRow').hidden = true;
  $('wNote').textContent = '';
  takeSnapshot();
  w.querySelector('.scr').scrollTop = 0;
  try {
    document.execCommand('defaultParagraphSeparator', false, 'p');
  } catch {}
  e.focus();
  updateToolbar();
}

export function closeWriter() {
  if (!writing) {
    return;
  }
  syncStory();
  const d = writing.d;
  writing = null;
  $('write').hidden = true;
  renderEditor();
  return d;
}

export function syncStory() {
  if (!writing) {
    return;
  }
  writing.d.story = blocksFromDOM($('wPage'));
  updatePlaceholder();
  markChanged(false);
}

export function updatePlaceholder() {
  const e = $('wPage');
  e.classList.toggle(
    'empty',
    !e.textContent.trim() && e.children.length < 2 && !e.querySelector('figure,ul,ol,hr'),
  );
}

export function topBlock(n) {
  const e = $('wPage');
  while (n && n.parentNode !== e) {
    n = n.parentNode;
  }
  return n;
}

export function blockType(b) {
  return !b
    ? 'p'
    : b.tagName === 'BLOCKQUOTE'
      ? 'quote'
      : /^(H2|H3|UL|OL)$/.test(b.tagName)
        ? b.tagName.toLowerCase()
        : b.classList?.contains('key')
          ? 'key'
          : b.classList?.contains('note')
            ? 'note'
            : 'p';
}
/* undo keeps whole-page copies, because some buttons change the page themselves */
export function caretPosition() {
  const s = getSelection();
  const e = $('wPage');
  if (!s.rangeCount || !e.contains(s.anchorNode)) {
    return null;
  }
  const r = s.getRangeAt(0).cloneRange();
  r.setStart(e, 0);
  return r.toString().length;
}

export function setCaret(n) {
  const e = $('wPage');
  const w = document.createTreeWalker(e, 4);
  let t;
  let last = null;
  while ((t = w.nextNode())) {
    last = t;
    if (n <= t.length) {
      getSelection().collapse(t, n);
      return;
    }
    n -= t.length;
  }
  if (last) {
    getSelection().collapse(last, last.length);
  } else {
    getSelection().collapse(e, 0);
  }
}
export let snapshotTimer;
export function takeSnapshot() {
  if (!writing) {
    return;
  }
  const h = $('wPage').innerHTML;
  if (writing.hist[writing.at]?.h === h) {
    return;
  }
  writing.hist.splice(writing.at + 1);
  writing.hist.push({
    h,
    c: caretPosition(),
  });
  if (writing.hist.length > 120) {
    writing.hist.shift();
  }
  writing.at = writing.hist.length - 1;
}

export function undoRedo(n) {
  takeSnapshot();
  const h = writing.hist[writing.at + n];
  if (!h) {
    return;
  }
  writing.at += n;
  $('wPage').innerHTML = h.h;
  $('wPage').focus();
  setCaret(h.c ?? 1e9);
  syncStory();
  updateToolbar();
}

export function setBlock(t) {
  const s = getSelection();
  const e = $('wPage');
  if (!s.rangeCount || !e.contains(s.anchorNode)) {
    e.focus();
    if (!s.rangeCount || !e.contains(s.anchorNode)) {
      s.collapse(e.lastElementChild || e, 0);
    }
  }
  const g = s.getRangeAt(0);
  const mem = [s.anchorNode, s.anchorOffset, s.focusNode, s.focusOffset];
  const swap = new Map();
  const x = topBlock(g.startContainer) || e.firstElementChild;
  const y = topBlock(g.endContainer) || x;
  if (!x) {
    return;
  }
  const l = [];
  for (let n = x; n; n = n.nextSibling) {
    l.push(n);
    if (n === y) {
      break;
    }
  }
  const to = blockType(x) === t ? 'p' : t;
  const isL = (t) => t === 'ul' || t === 'ol';
  const out = [];
  /* take the chosen lines out of their old blocks, and leave the other items of a list where they are */
  for (const n of l) {
    if (n.nodeType === 1 && /^(FIGURE|HR)$/.test(n.tagName)) {
      out.push(null);
      continue;
    }
    if (n.nodeType === 1 && /^(UL|OL)$/.test(n.tagName)) {
      const all = [...n.children];
      const sel = all.filter((i) => g.intersectsNode(i));
      const pick = sel.length ? sel : all;
      const rest = all.slice(all.indexOf(pick.at(-1)) + 1);
      const spot = document.createComment('');
      n.after(spot);
      if (rest.length) {
        const q = n.cloneNode(false);
        q.append(...rest);
        spot.after(q);
      }
      for (const i of pick) {
        i.remove();
        out.push({
          old: i,
          kids: [...i.childNodes],
          spot,
        });
      }
      if (!n.children.length) {
        n.remove();
      }
    } else {
      const spot = document.createComment('');
      n.before(spot);
      n.remove();
      out.push({
        old: n,
        kids: n.nodeType === 1 ? [...n.childNodes] : [n],
        spot,
      });
    }
  }
  let list = null;
  for (const u of out) {
    if (!u) {
      list = null;
      continue;
    }
    let q;
    if (isL(to)) {
      q = document.createElement('li');
      if (!list) {
        list = document.createElement(to);
        u.spot.before(list);
      }
      list.append(q);
    } else {
      q = document.createElement(to === 'quote' ? 'blockquote' : /^h/.test(to) ? to : 'p');
      if (to === 'key' || to === 'note') {
        q.className = to;
      }
      u.spot.before(q);
    }
    q.append(...u.kids);
    if (!q.childNodes.length) {
      q.innerHTML = '<br>';
    }
    swap.set(u.old, q);
  }
  for (const n of [...e.childNodes]) {
    if (n.nodeType === 8) {
      n.remove();
    }
  }
  if (list) {
    const pv = list.previousElementSibling;
    const nx = list.nextElementSibling;
    if (pv?.tagName === list.tagName) {
      list.prepend(...pv.childNodes);
      pv.remove();
    }
    if (nx?.tagName === list.tagName) {
      list.append(...nx.childNodes);
      nx.remove();
    }
  }
  const at = (n) => swap.get(n) || (n?.isConnected ? n : null);
  const A = at(mem[0]);
  const B = at(mem[2]);
  try {
    if (A && B) {
      s.setBaseAndExtent(
        A,
        Math.min(mem[1], A.nodeType === 3 ? A.length : A.childNodes.length),
        B,
        Math.min(mem[3], B.nodeType === 3 ? B.length : B.childNodes.length),
      );
    } else {
      s.collapse([...swap.values()][0] || e, 0);
    }
  } catch {}
  afterChange();
}
/* put finished blocks after the current line, or in its place when it is empty */
export function insertBlocks(l) {
  const e = $('wPage');
  const s = getSelection();
  const h = document.createElement('template');
  h.innerHTML = storyHTML(l, true);
  const n = [...h.content.children];
  if (!n.length) {
    return;
  }
  const b = s.rangeCount && e.contains(s.anchorNode) ? topBlock(s.anchorNode) : e.lastElementChild;
  if (b) {
    b.after(...n);
  } else {
    e.append(...n);
  }
  if (b && !b.textContent.trim() && !/^(FIGURE|HR)$/.test(b.tagName)) {
    b.remove();
  }
  let z = n.at(-1);
  if (/^(FIGURE|HR)$/.test(z.tagName) && !z.nextElementSibling) {
    const p = document.createElement('p');
    p.innerHTML = '<br>';
    z.after(p);
    z = p;
  }
  const w = document.createTreeWalker(z, 4);
  let t;
  let k = null;
  while ((t = w.nextNode())) {
    k = t;
  }
  if (!z.closest?.('figure') && z.tagName !== 'FIGURE') {
    if (k) {
      s.collapse(k, k.length);
    } else {
      s.collapse(z, 0);
    }
  }
  z.scrollIntoView?.({
    block: 'nearest',
  });
  afterChange();
}

export function afterChange() {
  takeSnapshot();
  syncStory();
  updateToolbar();
}

export function applyInline(c, v) {
  $('wPage').focus();
  document.execCommand('styleWithCSS', false, c === 'hiliteColor');
  document.execCommand(c, false, v);
  afterChange();
}

export function updateToolbar() {
  if (!writing) {
    return;
  }
  const s = getSelection();
  const b = s.rangeCount && $('wPage').contains(s.anchorNode) ? topBlock(s.anchorNode) : null;
  const t = blockType(b);
  $('write')
    .querySelectorAll('[data-b]')
    .forEach((x) => x.setAttribute('aria-pressed', x.dataset.b === t));
  for (const [k, c] of [
    ['wB', 'bold'],
    ['wI', 'italic'],
    ['wU', 'underline'],
  ]) {
    $(k).setAttribute('aria-pressed', document.queryCommandState(c));
  }
  updatePlaceholder();
}

export async function addPhotos(files) {
  const l = [...files].filter((f) => /^image\//.test(f.type)).slice(0, 12);
  if (!l.length || !writing) {
    return;
  }
  const w = writing;
  const s = getSelection();
  const ids = [];
  const at =
    s.rangeCount && $('wPage').contains(s.anchorNode) ? topBlock(s.anchorNode) : $('wPage').lastElementChild;
  $('wNote').textContent = 'Uploading…';
  try {
    for (const f of l) {
      const id = await uploadPhoto(f);
      if (writing !== w) {
        return;
      }
      ids.push(id);
    }
    if (at?.isConnected && at.nodeType === 1 && !/^(FIGURE|HR)$/.test(at.tagName)) {
      const z = document.createRange();
      z.selectNodeContents(at);
      z.collapse(false);
      s.removeAllRanges();
      s.addRange(z);
    }
    insertBlocks(
      ids.map((i) => ({
        t: 'img',
        src: i,
      })),
    );
    $('wNote').textContent = '';
  } catch (x) {
    $('wNote').textContent = x?.message || 'That photo could not be uploaded.';
  }
}

export function setupWriter() {
  document.addEventListener('selectionchange', () => {
    if (writing && $('wPage').contains(getSelection().anchorNode)) {
      updateToolbar();
    }
  });
  {
    const w = $('write');
    const e = $('wPage');
    w.addEventListener('mousedown', (x) => {
      if (x.target.closest('.tools button')) {
        x.preventDefault();
      }
    });
    w.addEventListener('click', (x) => {
      const b = x.target.closest('button');
      if (!b) {
        return;
      }
      if (b.dataset.b) {
        setBlock(b.dataset.b);
      } else if (b.dataset.h) {
        applyInline('hiliteColor', b.dataset.h === '0' ? 'transparent' : HIGHLIGHTS[b.dataset.h][1]);
      } else if (b.classList.contains('rm')) {
        b.closest('figure').remove();
        afterChange();
      }
    });
    $('wB').onclick = () => applyInline('bold');
    $('wI').onclick = () => applyInline('italic');
    $('wU').onclick = () => applyInline('underline');
    $('wUndo').onclick = () => undoRedo(-1);
    $('wRedo').onclick = () => undoRedo(1);
    $('wDone').onclick = closeWriter;
    $('wHr').onclick = () => {
      const s = getSelection();
      const b = s.rangeCount ? topBlock(s.anchorNode) : null;
      const h = document.createElement('hr');
      const p = document.createElement('p');
      p.innerHTML = '<br>';
      if (b) {
        b.after(h, p);
      } else {
        e.append(h, p);
      }
      s.collapse(p, 0);
      afterChange();
    };
    $('wFont').onchange = () => {
      writing.d.font = $('wFont').value;
      e.style.fontFamily = FONTS[writing.d.font][1];
      e.dataset.font = writing.d.font;
      syncStory();
    };
    $('wPhoto').onchange = () => {
      addPhotos($('wPhoto').files);
      $('wPhoto').value = '';
    };
    let rg = null;
    $('wLink').onclick = () => {
      const s = getSelection();
      if (!s.rangeCount || s.isCollapsed || !e.contains(s.anchorNode)) {
        $('wNote').textContent = 'Select some words first, then tap Link.';
        return;
      }
      rg = s.getRangeAt(0).cloneRange();
      $('wNote').textContent = '';
      $('wLinkRow').hidden = false;
      $('wUrl').value = '';
      $('wUrl').focus();
    };
    $('wLinkRow').onsubmit = (x) => {
      x.preventDefault();
      let u = $('wUrl').value.trim();
      if (u && !/^(https?:|mailto:)/i.test(u)) {
        u = 'https://' + u;
      }
      const s = getSelection();
      e.focus();
      s.removeAllRanges();
      if (rg) {
        s.addRange(rg);
      }
      if (!u) {
        applyInline('unlink');
      } else if (safeLink(u)) {
        applyInline('createLink', safeLink(u));
      } else {
        $('wNote').textContent = 'That link does not look right.';
        return;
      }
      $('wLinkRow').hidden = true;
    };
    e.addEventListener('input', () => {
      const s = getSelection();
      const b = s.rangeCount ? topBlock(s.anchorNode) : null;
      if (b && b.nodeType === 3) {
        const p = document.createElement('p');
        const o = s.anchorOffset;
        b.before(p);
        p.append(b);
        s.collapse(b, o);
      } else if (b && blockType(b) === 'p') {
        const m = /^(#{1,2}|>|-|\*|1\.)[ \u00a0]/.exec(b.textContent);
        if (m && caretIn(b) <= m[0].length + 1) {
          const t = {
            '#': 'h2',
            '##': 'h3',
            '>': 'quote',
            '-': 'ul',
            '*': 'ul',
            '1.': 'ol',
          }[m[1]];
          let n = m[0].length;
          const wk = document.createTreeWalker(b, 4);
          let q;
          while (n && (q = wk.nextNode())) {
            const k = Math.min(n, q.length);
            q.deleteData(0, k);
            n -= k;
          }
          if (!b.textContent) {
            b.innerHTML = '<br>';
          }
          s.collapse(b, 0);
          setBlock(t);
          return;
        }
      }
      updatePlaceholder();
      clearTimeout(snapshotTimer);
      snapshotTimer = setTimeout(() => {
        takeSnapshot();
        syncStory();
      }, 350);
    });
    const caretIn = (b) => {
      const s = getSelection();
      const r = s.getRangeAt(0).cloneRange();
      r.setStart(b, 0);
      return r.toString().length;
    };
    e.addEventListener('keydown', (x) => {
      const m = x.ctrlKey || x.metaKey;
      const k = x.key.toLowerCase();
      if (m && k === 'z') {
        x.preventDefault();
        undoRedo(x.shiftKey ? 1 : -1);
        return;
      }
      if (m && k === 'y') {
        x.preventDefault();
        undoRedo(1);
        return;
      }
      if (x.target.closest('figcaption')) {
        if (k === 'enter') {
          x.preventDefault();
        }
        return;
      }
      if (k === 'enter' && !x.shiftKey) {
        const s = getSelection();
        const b = s.rangeCount ? topBlock(s.anchorNode) : null;
        const t = blockType(b);
        if (t === 'ul' || t === 'ol') {
          let i = s.anchorNode;
          while (i && i.nodeName !== 'LI') {
            i = i.parentNode;
          }
          if (i && !i.textContent.trim()) {
            x.preventDefault();
            setBlock('p');
          }
        } else if (b && t !== 'p' && !b.textContent.trim()) {
          x.preventDefault();
          setBlock('p');
        } else if (/^h/.test(t) && s.isCollapsed && caretIn(b) >= b.textContent.length) {
          x.preventDefault();
          const p = document.createElement('p');
          p.innerHTML = '<br>';
          b.after(p);
          s.collapse(p, 0);
          afterChange();
        }
      }
    });
    e.addEventListener('paste', (x) => {
      x.preventDefault();
      const c = x.clipboardData;
      const f = [...c.files];
      if (f.some((q) => /^image\//.test(q.type)) && !c.getData('text/plain')) {
        return addPhotos(f);
      }
      if (x.target.closest?.('figcaption')) {
        document.execCommand('insertText', false, c.getData('text/plain').replace(/\s+/g, ' '));
        return;
      }
      const h = c.getData('text/html');
      let l;
      if (h) {
        l = blocksFromDOM(new DOMParser().parseFromString(h, 'text/html').body);
      } else {
        l = c
          .getData('text/plain')
          .split(/\n\s*\n|\r\n\r\n/)
          .map((t) => ({
            t: 'p',
            c: [t],
          }));
      }
      if (!l.length) {
        return;
      }
      if (l.length === 1 && l[0].c && l[0].t === 'p') {
        document.execCommand('insertHTML', false, runsHTML(l[0].c));
      } else {
        insertBlocks(l);
        return;
      }
      afterChange();
    });
    e.addEventListener('drop', (x) => {
      if (x.dataTransfer?.files.length) {
        x.preventDefault();
        addPhotos(x.dataTransfer.files);
      } else {
        x.preventDefault();
      }
    });
  }
}
