// Small helpers for the page itself.

export function $(i) {
  return document.getElementById(i);
}

export function escapeHTML(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
}

export function safeLink(u) {
  return /^https?:\/\/\S+$/i.test((u || '').trim()) ? u.trim() : /^mailto:[^\s<>"]+$/i.test(u || '') ? u : '';
}
export const reducedMotion = matchMedia('(prefers-reduced-motion:reduce)').matches;
export function isSmallScreen() {
  return innerWidth <= 760;
}

export function newId() {
  return Math.random().toString(36).slice(2, 10);
}
