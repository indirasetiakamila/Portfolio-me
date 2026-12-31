// The frames of the photo booth. `fn` paints under the photos, `edge` paints over them.

import { fillCircle, fillRect } from '../lib/canvas.js';

/** Spreads things evenly around the four sides of the photo. */
function aroundEdge(i, w, h, inset) {
  let d = ((i * 0.618034) % 1) * 2 * (w + h);
  if (d < w) {
    return [d, inset];
  }
  if ((d -= w) < h) {
    return [w - inset, d];
  }
  if ((d -= h) < w) {
    return [d, h - inset];
  }
  return [inset, d - w];
}

export function star(g, color, x, y, r, inner = 0.42) {
  g.fillStyle = color;
  g.beginPath();
  for (let k = 0; k < 10; k++) {
    const a = (k * Math.PI) / 5;
    const q = k % 2 ? r * inner : r;
    g.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q);
  }
  g.fill();
}

export function heart(g, color, x, y, r) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x, y + r);
  g.bezierCurveTo(x - r * 1.9, y - r * 0.3, x - r * 0.8, y - r * 1.4, x, y - r * 0.45);
  g.bezierCurveTo(x + r * 0.8, y - r * 1.4, x + r * 1.9, y - r * 0.3, x, y + r);
  g.fill();
}

function makeFrame(id, name, bg, ink, fn, edge) {
  return {
    id,
    name,
    bg,
    ink,
    fn,
    edge,
  };
}
export const FRAMES = [
  makeFrame('ox', 'Oxblood', '#5b1a1e', '#f3d9b8', (g, w, h) => {
    g.strokeStyle = '#c49a5e';
    g.lineWidth = 4;
    g.strokeRect(16, 16, w - 32, h - 32);
  }),
  makeFrame('plaster', 'Plaster', '#f1e7de', '#5b1a1e', (g, w, h) => {
    for (let i = 0; i * 70 < w + 70; i++) {
      g.strokeStyle = '#d8b9a4';
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(i * 70 - 25, h);
      g.lineTo(i * 70 - 25, h - 26);
      g.arc(i * 70, h - 26, 25, Math.PI, 0);
      g.lineTo(i * 70 + 25, h);
      g.stroke();
    }
  }),
  makeFrame('film', 'Film', '#17100f', '#f6e7d3', (g, w, h) => {
    for (let y = 14; y < h; y += 38) {
      for (const x of [8, w - 28]) {
        fillRect(g, '#f6e7d3', x, y, 20, 22, 4);
      }
    }
  }),
  makeFrame('matcha', 'Matcha', '#dfe7bd', '#42522a', (g, w, h) => {
    const q = 20;
    for (let y = 0; y < h / q; y++) {
      for (let x = 0; x < w / q; x++) {
        if ((x + y) % 2 && (x < 2 || y < 2 || x >= w / q - 2 || y >= h / q - 2)) {
          fillRect(g, '#8ba05a', x * q, y * q, q, q);
        }
      }
    }
  }),
  makeFrame('sudoku', 'Sudoku', '#fbf5ea', '#2b1614', (g, w, h) => {
    const q = w / 9;
    g.strokeStyle = '#cbb3a4';
    for (let i = 0; i <= 9; i++) {
      g.lineWidth = i % 3 ? 1.5 : 5;
      g.beginPath();
      g.moveTo(i * q, 0);
      g.lineTo(i * q, h);
      g.stroke();
    }
    for (let i = 0; i * q < h; i++) {
      g.lineWidth = i % 3 ? 1.5 : 5;
      g.beginPath();
      g.moveTo(0, i * q);
      g.lineTo(w, i * q);
      g.stroke();
    }
  }),
  makeFrame('garden', 'Garden', '#f3d6c6', '#4a5a30', null, (g, w, h) => {
    for (let i = 0; i < 74; i++) {
      const a = i * 2.4;
      const s = i % 4;
      const t = (i * 0.618) % 1;
      const x = s === 0 ? t * w : s === 1 ? w - 14 : s === 2 ? t * w : 14;
      const y = s === 0 ? 14 : s === 1 ? t * h : s === 2 ? h - 14 : t * h;
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.fillStyle = ['#66724a', '#8ba05a', '#4f5d3b'][i % 3];
      g.beginPath();
      g.ellipse(0, 0, 8, 25, 0, 0, 7);
      g.fill();
      g.restore();
      if (i % 6 === 0) {
        fillCircle(g, '#c4694b', x, y, 9);
      }
    }
  }),
  makeFrame(
    'ticket',
    'Cinema',
    '#a32b2b',
    '#fff1dc',
    (g, w, h) => {
      for (let i = 0; i < w / 44; i += 2) {
        fillRect(g, '#fff1dc', i * 44, 0, 44, h);
      }
    },
    (g, w) => {
      for (let i = 0; i < w / 44; i++) {
        fillCircle(g, i % 2 ? '#a32b2b' : '#fff1dc', i * 44 + 22, 4, 21);
      }
    },
  ),
  makeFrame('party', 'Confetti', '#fff6ea', '#a32b2b', (g, w, h) => {
    const c = ['#a32b2b', '#e08a62', '#c49a5e', '#8ba05a', '#46525c'];
    for (let i = 0; i < 260; i++) {
      g.save();
      g.translate((i * 97.3) % w, (i * 211.7) % h);
      g.rotate(i);
      fillRect(g, c[i % 5], -9, -4, 18, 8, 2);
      g.restore();
    }
  }),
  makeFrame('polaroid', 'Plain white', '#fffdf9', '#3a2220'),
  makeFrame('batik', 'Batik', '#3b2417', '#f2d9a8', (g, w, h) => {
    // kawung: four petals around every point of a grid
    const q = 58;
    for (let y = 0; y * q < h + q; y++) {
      for (let x = 0; x * q < w + q; x++) {
        for (let i = 0; i < 4; i++) {
          g.save();
          g.translate(x * q, y * q);
          g.rotate(Math.PI / 4 + (i * Math.PI) / 2);
          g.fillStyle = '#d9a75c';
          g.beginPath();
          g.ellipse(0, -21, 10, 18, 0, 0, 7);
          g.fill();
          g.fillStyle = '#3b2417';
          g.beginPath();
          g.ellipse(0, -21, 3, 9, 0, 0, 7);
          g.fill();
          g.restore();
        }
        fillCircle(g, '#a2482c', x * q + q / 2, y * q + q / 2, 4);
      }
    }
  }),
  makeFrame('gingham', 'Picnic', '#fff8f0', '#a32b2b', (g, w, h) => {
    const q = 36;
    g.fillStyle = 'rgba(163,43,43,.42)';
    for (let x = 0; x < w; x += q * 2) {
      g.fillRect(x, 0, q, h);
    }
    for (let y = 0; y < h; y += q * 2) {
      g.fillRect(0, y, w, q);
    }
  }),
  makeFrame('blossom', 'Blossom', '#fbe3df', '#8a2f3f', null, (g, w, h) => {
    for (let i = 0; i < 46; i++) {
      const [x, y] = aroundEdge(i, w, h, 20);
      const r = 13 + (i % 4) * 5;
      for (let k = 0; k < 5; k++) {
        const a = (k * Math.PI * 2) / 5 + i;
        fillCircle(
          g,
          i % 3 ? '#f3a9ae' : '#fff3f0',
          x + Math.cos(a) * r * 0.72,
          y + Math.sin(a) * r * 0.72,
          r * 0.62,
        );
      }
      fillCircle(g, '#e0a13f', x, y, r * 0.34);
    }
  }),
  makeFrame('night', 'Starry night', '#1d2440', '#f7e6b5', (g, w, h) => {
    for (let i = 0; i < 190; i++) {
      const s = i % 9 ? 1.6 + (i % 3) : 9 + (i % 5);
      star(g, i % 4 ? '#f7e6b5' : '#ffffff', (i * 97.3) % w, (i * 211.7) % h, s, i % 9 ? 0.6 : 0.36);
    }
  }),
  makeFrame('clouds', 'Clouds', '#a9cfe3', '#23455a', null, (g, w, h) => {
    for (let i = 0; i < 26; i++) {
      const [x, y] = aroundEdge(i, w, h, 8);
      for (const [a, b, r] of [
        [-30, 6, 22],
        [0, -6, 32],
        [32, 6, 24],
        [0, 14, 26],
      ]) {
        fillCircle(g, i % 5 ? '#ffffff' : '#eef7fb', x + a, y + b, r);
      }
    }
  }),
  makeFrame('hearts', 'Hearts', '#7a2025', '#ffe6dd', (g, w, h) => {
    for (let y = 0; y * 62 < h + 40; y++) {
      for (let x = 0; x * 62 < w + 60; x++) {
        heart(g, (x + y) % 3 ? '#b5484a' : '#f0a79b', x * 62 + (y % 2) * 31, y * 62, 15);
      }
    }
  }),
  makeFrame('retro', 'Retro sun', '#f0b75c', '#6b2418', (g, w, h) => {
    for (let i = 0; i < 28; i += 2) {
      const a = (i * Math.PI) / 14;
      g.fillStyle = i % 4 ? '#d9653b' : '#f7dfa8';
      g.beginPath();
      g.moveTo(w / 2, h / 2);
      g.lineTo(w / 2 + Math.cos(a) * 2000, h / 2 + Math.sin(a) * 2000);
      g.lineTo(w / 2 + Math.cos(a + Math.PI / 14) * 2000, h / 2 + Math.sin(a + Math.PI / 14) * 2000);
      g.fill();
    }
  }),
  makeFrame('checker', 'Checkerboard', '#fff7ec', '#2b1614', (g, w, h) => {
    const q = 40;
    for (let y = 0; y * q < h; y++) {
      for (let x = y % 2; x * q < w; x += 2) {
        fillRect(g, '#2b1614', x * q, y * q, q, q);
      }
    }
  }),
  makeFrame('sea', 'Seaside', '#2f7f8c', '#fdf3dc', (g, w, h) => {
    for (let y = 0; y < h + 30; y += 30) {
      g.strokeStyle = ['#7fc3c4', '#fdf3dc', '#4d9da6'][(y / 30) % 3];
      g.lineWidth = 6;
      g.beginPath();
      for (let x = -10; x <= w + 10; x += 10) {
        g.lineTo(x, y + Math.sin(x / 17 + y) * 7);
      }
      g.stroke();
    }
  }),
  makeFrame('news', 'Front page', '#f2ead9', '#231a14', (g, w, h) => {
    g.fillStyle = '#8d8374';
    for (let y = 10; y < h; y += 13) {
      for (let x = 10; x < w - 30; x += 106) {
        g.fillRect(x, y, y % 7 ? 94 : 60, 4);
      }
    }
  }),
  makeFrame('lights', 'Fairy lights', '#2a1a1c', '#ffe2ab', null, (g, w, h) => {
    g.strokeStyle = '#6d5147';
    g.lineWidth = 3;
    g.strokeRect(20, 20, w - 40, h - 40);
    for (let i = 0; i < 44; i++) {
      const [x, y] = aroundEdge(i, w, h, 20);
      const glow = g.createRadialGradient(x, y, 2, x, y, 30);
      glow.addColorStop(0, 'rgba(255,205,120,.85)');
      glow.addColorStop(1, 'rgba(255,205,120,0)');
      g.fillStyle = glow;
      g.fillRect(x - 30, y - 30, 60, 60);
      fillCircle(g, '#fff0c9', x, y, 7);
    }
  }),
];
