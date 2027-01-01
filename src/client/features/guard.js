// Makes the pictures harder to take: no saving, no dragging, no printing, and the owner's name across large photos.
// Nobody can stop a screenshot on a website, so the name is what stays on it.

import { state } from '../state.js';
import { isOwner } from '../editor/account.js';
import { escapeHTML } from '../lib/dom.js';
import { hasOwnerName } from '../lib/names.js';

export const isGuarded = () => state.content.guard !== false;
export const markText = () =>
  isGuarded() ? `© ${hasOwnerName() ? state.content.owner.trim() : location.hostname}` : '';

/** Turns the protection on or off everywhere; also runs when the owner changes the name. */
export function updateGuard() {
  const text = markText();
  document.documentElement.classList.toggle('guard', !!text);
  if (text) {
    const w = Math.max(190, text.length * 11 + 70);
    const words = (x, y) =>
      `<text x="${x}" y="${y}" transform="rotate(-24 ${x} ${y})" text-anchor="middle" font-family="sans-serif" font-size="17" font-weight="600" fill="#fff" fill-opacity=".42" stroke="#200" stroke-opacity=".22" stroke-width=".7">${escapeHTML(text)}</text>`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${w}">${words(w / 2, w / 4)}${words(0, w * 0.75)}${words(w, w * 0.75)}</svg>`;
    document.documentElement.style.setProperty(
      '--mark',
      `url("data:image/svg+xml,${encodeURIComponent(svg)}")`,
    );
  }
}

/** One small line in the corner of an uploaded picture on the wall. */
export function signPicture(g, w, h) {
  const text = markText();
  if (!text) {
    return;
  }
  const size = Math.max(16, Math.round(Math.min(w, h) * 0.028));
  g.save();
  g.font = `600 ${size}px Figtree,sans-serif`;
  g.textAlign = 'right';
  g.lineWidth = size / 7;
  g.strokeStyle = 'rgba(30,8,8,.4)';
  g.fillStyle = 'rgba(255,255,255,.85)';
  g.strokeText(text, w - size, h - size, w * 0.8);
  g.fillText(text, w - size, h - size, w * 0.8);
  g.restore();
}

export function setupGuard() {
  const stop = (e) => {
    // visitors may keep their own photo from the booth, and links and text fields work as usual
    const free = e.target.closest?.('#pop .stage, input, textarea, a');
    if (isGuarded() && !isOwner && !free && (e.type !== 'dragstart' || e.target.nodeName === 'IMG')) {
      e.preventDefault();
    }
  };
  document.addEventListener('contextmenu', stop);
  document.addEventListener('dragstart', stop);
}
