// The drinks menu, the cups and the brewing.

import * as THREE from 'three';
import { holdItem } from './handheld.js';
import { playNoise, playTone } from './sound.js';
import { fillRect, makeCanvas } from '../lib/canvas.js';
import { $, escapeHTML } from '../lib/dom.js';
import { animate } from '../scene/animations.js';
import {
  addBox,
  addCylinder,
  addGroup,
  addMesh,
  buildInto,
  canvasTexture,
  makeGroup,
  materials,
  standardMaterial,
  wallMaterial,
} from '../scene/kit.js';
import { closePopup, openPopup } from '../ui/popup.js';
import { showToast } from '../ui/toast.js';

/* ----- something in your hand: a drink or popcorn ----- */
export const DRINKS = [
  ['Espresso', 'Small and serious', '#3b2015', '#a9713f', 0],
  ['Cappuccino', 'Soft foam on top', '#b98352', '#fff3e0', 0],
  ['Kopi susu gula aren', 'Iced, with palm sugar', '#a8703f', '#e8caa0', 1],
  ['Matcha latte', 'Whisked by hand', '#a9bd6d', '#e3ecc0', 0],
  ['Iced matcha', 'Green and cold', '#8fae55', '#f3ead6', 1],
  ['Hot chocolate', 'For slow days', '#57301d', '#8a5434', 0],
  ['Teh tarik', 'Pulled twice', '#c07c43', '#ecd2a8', 0],
  ['Lemon iced tea', 'Bright and sour', '#d98f35', '#f0c063', 1],
];
export let brewing = false;
export function cupMesh(d) {
  const g = new THREE.Group();
  const ice = d[4];
  const liq = standardMaterial(d[2], 0.25, 0, 0.7);
  const top = standardMaterial(d[3], 0.7, 0, 0.3);
  const m = {};
  addGroup(g, () => {
    if (ice) {
      const s = addMesh(
        new THREE.CylinderGeometry(0.052, 0.042, 0.17, 30, 1, true),
        materials.glass,
        0,
        0.085,
        0,
        1,
      );
      s.renderOrder = 2;
      m.liq = addCylinder(0.048, 0.039, 0.14, liq, 0, 0.075, 0, 1, 28);
      m.top = addCylinder(0.048, 0.048, 0.004, top, 0, 0.147, 0, 0, 28);
      m.ice = makeGroup(0, 0.13, 0);
      addGroup(m.ice, () => {
        for (let i = 0; i < 4; i++) {
          const b = addBox(
            0.026,
            0.026,
            0.026,
            materials.glass,
            Math.sin(i * 1.7) * 0.022,
            (i % 2) * 0.01,
            Math.cos(i * 1.7) * 0.022,
            0,
          );
          b.rotation.set(i, i * 2, 0);
        }
      });
      const s2 = addCylinder(0.005, 0.005, 0.22, wallMaterial('#b0312f'), 0.015, 0.15, 0, 1, 10);
      s2.rotation.z = -0.16;
    } else {
      addMesh(
        new THREE.CylinderGeometry(0.055, 0.036, 0.09, 32, 1, true),
        standardMaterial('#fbf3e6', 0.3, 0, 0.7, {
          side: THREE.DoubleSide,
        }),
        0,
        0.055,
        0,
      );
      addCylinder(0.036, 0.036, 0.006, materials.ceramic, 0, 0.012, 0, 1, 28);
      const h = addMesh(
        new THREE.TorusGeometry(0.024, 0.007, 8, 20, Math.PI),
        materials.ceramic,
        0.05,
        0.06,
        0,
      );
      h.rotation.z = -Math.PI / 2;
      addCylinder(0.082, 0.06, 0.01, materials.ceramic, 0, 0.005, 0, 3, 36);
      m.liq = addCylinder(0.05, 0.034, 0.068, liq, 0, 0.046, 0, 0, 28);
      m.top = addCylinder(0.05, 0.05, 0.003, top, 0, 0.081, 0, 0, 28);
      if (d[0] !== 'Espresso') {
        const a = addMesh(new THREE.TorusGeometry(0.018, 0.005, 6, 20), liq, 0, 0.0835, 0, 0);
        a.rotation.x = Math.PI / 2;
        a.scale.y = 1.3;
        m.art = a;
      }
    }
  });
  m.level = (v) => {
    const H = ice ? 0.14 : 0.068;
    const y = ice ? 0.005 : 0.012;
    const w = ice ? 0.83 + 0.16 * v : 0.69 + 0.27 * v;
    m.liq.scale.set(w, Math.max(0.02, v), w);
    m.top.scale.set(w, 1, w);
    m.liq.position.y = y + (H * v) / 2;
    m.top.position.y = y + H * v + 0.001;
    m.top.visible = m.liq.visible = v > 0.02;
    if (m.ice) {
      m.ice.position.y = Math.max(0.02, y + H * v - 0.015);
    }
    if (m.art) {
      m.art.visible = v > 0.9;
    }
  };
  m.level(1);
  g.userData.m = m;
  return g;
}

export function popcornMesh() {
  const g = new THREE.Group();
  const m = {};
  addGroup(g, () => {
    const [c, x] = makeCanvas(256, 64);
    for (let i = 0; i < 8; i++) {
      fillRect(x, i % 2 ? '#fbf0e2' : '#a32b2b', i * 32, 0, 32, 64);
    }
    const t = canvasTexture(c);
    addMesh(
      new THREE.CylinderGeometry(0.075, 0.055, 0.14, 28, 1, true),
      new THREE.MeshStandardMaterial({
        map: t,
        roughness: 0.8,
        side: THREE.DoubleSide,
      }),
      0,
      0.07,
      0,
    );
    m.k = makeGroup(0, 0.13, 0);
    addGroup(m.k, () => {
      for (let i = 0; i < 34; i++) {
        const a = i * 2.4;
        const q = Math.sqrt(i / 34) * 0.066;
        addMesh(
          new THREE.SphereGeometry(0.014 + (i % 3) * 0.003, 8, 6),
          materials.foam,
          Math.cos(a) * q,
          0.022 * (1 - q / 0.08) + (i % 4) * 0.004,
          Math.sin(a) * q,
          0,
        );
      }
    });
  });
  m.level = (v) => {
    m.k.position.y = 0.02 + 0.11 * v;
    m.k.visible = v > 0.02;
  };
  g.userData.m = m;
  return g;
}

export function cupIcon(d) {
  return d[4]
    ? `<svg viewBox="0 0 60 64" aria-hidden="true"><path d="M40 4 32 40" stroke="#b0312f" stroke-width="4"/><path d="M14 14h32l-4 44H18z" fill="#fff" opacity=".7"/><path d="M15 22h30l-3 36H18z" fill="${d[2]}"/><path d="M15 22h30l-.5 6h-29z" fill="${d[3]}"/><path d="M21 27h9v9h-9zM32 32h8v8h-8z" fill="#fff" opacity=".45"/></svg>`
    : `<svg viewBox="0 0 60 64" aria-hidden="true"><ellipse cx="29" cy="55" rx="25" ry="5" fill="#d5bfae"/><path d="M45 28c12-1 12 16-1 15" fill="none" stroke="#fffaf2" stroke-width="5"/><path d="M10 22h37c0 20-6 32-18 32S10 42 10 22z" fill="#fffaf2"/><ellipse cx="28.500" cy="22" rx="18.500" ry="5.500" fill="${d[2]}"/><ellipse cx="28.500" cy="22" rx="11" ry="3" fill="${d[3]}"/><path d="M22 14c-4-4 4-6 0-11M34 14c-4-4 4-6 0-11" fill="none" stroke="#c9a48e" stroke-width="2.500" stroke-linecap="round"/></svg>`;
}

export function openDrinksMenu(r) {
  if (brewing) {
    return showToast('Yours is on its way.');
  }
  openPopup(
    `<h2>What would you like?</h2><div class="drinks">${DRINKS.map((d, i) => `<button data-d="${i}">${cupIcon(d)}<span><b>${escapeHTML(d[0])}</b>${escapeHTML(d[1])}</span></button>`).join('')}</div>`,
    'wide',
  );
  $('pop').querySelector('.drinks').onclick = (e) => {
    const b = e.target.closest('[data-d]');
    if (b) {
      closePopup();
      brewDrink(r, DRINKS[b.dataset.d]);
    }
  };
}

export function brewDrink(r, d) {
  brewing = true;
  showToast(`One ${d[0].toLowerCase()}, coming up.`);
  const g = cupMesh(d);
  const m = g.userData.m;
  const b = r.brew;
  g.position.set(b.x, b.y, b.z);
  g.scale.setScalar(1.35);
  r.g.add(g);
  m.level(0);
  const st = addCylinder;
  let pour;
  buildInto(r.g, () => {
    pour = st(0.008, 0.01, 0.3, standardMaterial(d[2], 0.3), b.x, b.y + 0.27, b.z, 0, 10);
  });
  playNoise(2.6, d[4] ? 1800 : 900, d[4] ? 2400 : 1500, 0.15, 1.4);
  if (d[4]) {
    [0.1, 0.3, 0.5].forEach((t) => playTone(2100, 1500, 0.06, 0.09, 'triangle', t));
  }
  animate(
    2.9,
    (k) => {
      m.level(Math.min(1, k * 1.15));
      pour.visible = k < 0.86;
    },
    () => {
      r.g.remove(g, pour);
      brewing = false;
      playTone(1250, 1250, 0.35, 0.12);
      playTone(1660, 1660, 0.45, 0.1, 'sine', 0.12);
      holdItem('drink', d[0], cupMesh(d));
      showToast(`Enjoy your ${d[0].toLowerCase()}. You can carry it anywhere.`);
    },
  );
}

/* ----- cinema ----- */
