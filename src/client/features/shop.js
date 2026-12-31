// Bundles and the buy buttons (Shopee, Lynk.id, Tokopedia, WhatsApp).

import { state } from '../state.js';
import { escapeHTML, safeLink } from '../lib/dom.js';

export const SHOPS = [
  ['shopee', 'Shopee', 'Buy on Shopee'],
  ['lynk', 'Lynk.id', 'Buy on Lynk.id'],
  ['tokopedia', 'Tokopedia', 'Buy on Tokopedia'],
];
export function whatsappNumber(n) {
  let d = String(n || '').replace(/\D/g, '');
  if (d.startsWith('0')) {
    d = '62' + d.slice(1);
  } else if (d.startsWith('8')) {
    d = '62' + d;
  }
  return d.length >= 9 && d.length <= 15 ? d : '';
}

export function shopLinks(d) {
  if (d.type !== 'object') {
    return [];
  }
  const s = d.shop || {};
  const o = SHOPS.filter(([k]) => safeLink(s[k])).map(([k, , l]) => ({
    label: l,
    url: safeLink(s[k]),
  }));
  const w = whatsappNumber(s.wa);
  if (w) {
    o.push({
      label: 'Order on WhatsApp',
      url: `https://wa.me/${w}?text=${encodeURIComponent(`Halo, saya mau pesan ${d.title}${d.price ? ` (${d.price})` : ''}.`)}`,
    });
  }
  return o;
}

export function linksHTML(d) {
  const l = [...shopLinks(d), ...(d.links || []).filter((l) => safeLink(l.url))];
  return l.length
    ? `<div class="links">${l.map((l) => `<a class="btn" target="_blank" rel="noopener" href="${escapeHTML(safeLink(l.url))}">${escapeHTML(l.label || 'Open')}</a>`).join('')}</div>`
    : '';
}

export function bundleItems(d) {
  return d.form === 'bundle'
    ? (d.bundle || [])
        .map((i) =>
          state.content.rooms
            .flatMap((r) => r.items)
            .find((x) => x.id === i && x !== d && x.type === 'object' && x.form !== 'bundle'),
        )
        .filter(Boolean)
    : [];
}
