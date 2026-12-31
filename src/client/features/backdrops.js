// The painted backgrounds of the photo booth. Each one fills any size.

import { fillCircle, fillRect, makeCanvas } from '../lib/canvas.js';
import { heart, star } from './frames.js';

function wash(g, w, h, ...colors) {
  const s = g.createLinearGradient(0, 0, 0, h);
  colors.forEach((c, i) => s.addColorStop(i / (colors.length - 1), c));
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
}
function glow(g, x, y, r, color) {
  const s = g.createRadialGradient(x, y, 0, x, y, r);
  s.addColorStop(0, color);
  s.addColorStop(1, color.replace(/[\d.]+\)$/, '0)')); // the same colour, faded out
  g.fillStyle = s;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}
/** A line of hills from left to right, filled down to the bottom. */
function hills(g, w, h, color, level, height, seed) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(0, h);
  for (let i = 0; i <= 80; i++) {
    const t = i / 80;
    const y =
      Math.sin(t * 5 + seed) * 0.5 +
      Math.sin(t * 11 + seed * 2.3) * 0.28 +
      Math.sin(t * 27 + seed * 5) * 0.07;
    g.lineTo(t * w, level * h - y * height * h);
  }
  g.lineTo(w, h);
  g.fill();
}
function leaf(g, color, x, y, long, wide, turn) {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(0, 0);
  g.quadraticCurveTo(wide, -long * 0.45, 0, -long);
  g.quadraticCurveTo(-wide, -long * 0.45, 0, 0);
  g.fill();
  g.restore();
}
function arch(g, color, x, bottom, half, spring) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x - half, bottom);
  g.lineTo(x - half, spring);
  g.arc(x, spring, half, Math.PI, 0);
  g.lineTo(x + half, bottom);
  g.fill();
}
const back = (id, name, draw) => ({ id, name, draw });

export const BACKDROPS = [
  back('arches', 'Arches', (g, w, h) => {
    wash(g, w, h, '#7a2527', '#5b1a1e', '#3f1014');
    for (const x of [0.16, 0.5, 0.84]) {
      arch(g, '#efd3b8', x * w, h, w * 0.125, h * 0.36);
      arch(g, '#c58a68', x * w, h, w * 0.105, h * 0.37);
      glow(g, x * w, h * 0.34, w * 0.17, 'rgba(255,220,160,.6)');
    }
    fillRect(g, '#d9b58a', 0, h * 0.045, w, h * 0.012);
    wash2(g, 0, h * 0.86, w, h * 0.14, '#8a5a3c', '#5e3624');
  }),
  back('bromo', 'Sunrise mountains', (g, w, h) => {
    wash(g, w, h, '#3d4a78', '#c97a78', '#f6b26b', '#fbe0a6');
    glow(g, w * 0.7, h * 0.5, w * 0.36, 'rgba(255,240,190,.95)');
    hills(g, w, h, '#8d6a86', 0.6, 0.06, 1);
    // a volcano with a flat crater
    g.fillStyle = '#5e4a68';
    g.beginPath();
    g.moveTo(w * 0.02, h * 0.82);
    g.quadraticCurveTo(w * 0.2, h * 0.62, w * 0.26, h * 0.43);
    g.quadraticCurveTo(w * 0.32, h * 0.46, w * 0.38, h * 0.43);
    g.quadraticCurveTo(w * 0.45, h * 0.64, w * 0.66, h * 0.82);
    g.fill();
    for (let i = 0; i < 9; i++) {
      glow(
        g,
        w * (0.32 + i * 0.012),
        h * (0.41 - i * 0.035),
        w * (0.03 + i * 0.008),
        'rgba(255,235,225,.35)',
      );
    }
    glow(g, w * 0.4, h * 0.85, w * 0.7, 'rgba(255,225,200,.35)');
    hills(g, w, h, '#443650', 0.84, 0.05, 4);
    hills(g, w, h, '#2b2233', 0.94, 0.03, 7);
  }),
  back('beach', 'Beach', (g, w, h) => {
    wash(g, w, h, '#7cc4dd', '#c6e8ea', '#fbeccb');
    fillCircle(g, '#fff6d8', w * 0.78, h * 0.2, w * 0.05);
    glow(g, w * 0.78, h * 0.2, w * 0.2, 'rgba(255,250,215,.8)');
    wash2(g, 0, h * 0.52, w, h * 0.24, '#2d94a5', '#8fd3cd');
    g.strokeStyle = 'rgba(255,255,255,.6)';
    g.lineWidth = h * 0.004;
    for (let i = 0; i < 26; i++) {
      const y = h * (0.54 + ((i * 0.37) % 1) * 0.2);
      const x = ((i * 0.618) % 1) * w;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + w * 0.06, y);
      g.stroke();
    }
    hills(g, w, h, '#fffaf0', 0.755, 0.012, 2);
    hills(g, w, h, '#efd5a4', 0.775, 0.012, 2);
    g.strokeStyle = '#7a5236';
    g.lineCap = 'round';
    g.lineWidth = w * 0.018;
    g.beginPath();
    g.moveTo(w * 0.1, h * 0.92);
    g.quadraticCurveTo(w * 0.09, h * 0.5, w * 0.19, h * 0.2);
    g.stroke();
    for (let i = 0; i < 9; i++) {
      leaf(g, i % 2 ? '#3f7a4a' : '#5a9455', w * 0.19, h * 0.2, w * 0.21, w * 0.035, -2.1 + i * 0.55);
    }
  }),
  back('night', 'City at night', (g, w, h) => {
    wash(g, w, h, '#141a35', '#3a2f58', '#8d4f63');
    for (let i = 0; i < 90; i++) {
      fillCircle(
        g,
        'rgba(255,255,255,.7)',
        ((i * 0.618) % 1) * w,
        ((i * 0.377) % 0.5) * h,
        w * 0.0014 * (1 + (i % 3)),
      );
    }
    fillCircle(g, '#fdf0cf', w * 0.17, h * 0.18, w * 0.045);
    for (const [color, base, seed] of [
      ['#2a2549', 0.34, 3],
      ['#191732', 0.5, 8],
    ]) {
      for (let i = 0; i < 13; i++) {
        const bw = w / 12;
        const top = h * (base + ((i * seed * 0.271) % 1) * 0.26);
        fillRect(g, color, i * bw - bw * 0.2, top, bw * 1.04, h - top);
        for (let y = top + h * 0.03; y < h; y += h * 0.042) {
          for (let k = 0; k < 4; k++) {
            if ((i * 7 + k * 5 + Math.round(y)) % 3) {
              fillRect(
                g,
                (i + k) % 4 ? '#f7c873' : '#fbe7bd',
                i * bw - bw * 0.2 + bw * (0.14 + k * 0.21),
                y,
                bw * 0.1,
                h * 0.018,
              );
            }
          }
        }
      }
    }
  }),
  back('cafe', 'Café', (g, w, h) => {
    wash(g, w, h, '#ecd2b8', '#dcb596');
    for (let y = 0; y < 9; y++) {
      for (let x = -1; x < 13; x++) {
        fillRect(
          g,
          (x * 3 + y) % 4 ? '#d9a987' : '#cf9a78',
          (x + (y % 2) * 0.5) * (w / 12) + 2,
          y * h * 0.066 + 2,
          w / 12 - 4,
          h * 0.066 - 4,
          3,
        );
      }
    }
    for (const y of [0.24, 0.46]) {
      fillRect(g, '#6b4029', w * 0.06, y * h, w * 0.88, h * 0.018);
      for (let i = 0; i < 13; i++) {
        const x = w * (0.09 + i * 0.065);
        const tall = h * (0.06 + ((i * 7) % 5) * 0.012);
        fillRect(
          g,
          ['#7a2025', '#f6ecdf', '#66724a', '#c98363', '#46525c'][(i * 3 + (y > 0.3 ? 2 : 0)) % 5],
          x,
          y * h - tall,
          w * 0.036,
          tall,
          5,
        );
      }
    }
    for (const x of [0.2, 0.5, 0.8]) {
      fillRect(g, '#3a2220', x * w - 1.5, 0, 3, h * 0.1);
      glow(g, x * w, h * 0.14, w * 0.17, 'rgba(255,224,160,.85)');
      arch(g, '#7a2025', x * w, h * 0.135, w * 0.035, h * 0.125);
    }
    wash2(g, 0, h * 0.72, w, h * 0.28, '#7b4a30', '#4f2d1e');
    fillRect(g, '#8f5a3b', 0, h * 0.7, w, h * 0.035);
  }),
  back('garden', 'Garden', (g, w, h) => {
    wash(g, w, h, '#e4efd3', '#a9c48a', '#5d7a45');
    for (let i = 0; i < 260; i++) {
      const t = i / 260;
      leaf(
        g,
        ['#5b7a44', '#7f9c58', '#456236', '#9cb674', '#6c8c4c'][i % 5],
        ((i * 0.618) % 1) * w,
        h * (0.16 + t * 0.95),
        h * (0.1 + (i % 5) * 0.02),
        h * 0.04,
        Math.sin(i * 2.1) * 1.3,
      );
    }
    for (let i = 0; i < 34; i++) {
      const x = ((i * 0.618 + 0.2) % 1) * w;
      const y = h * (0.3 + ((i * 0.41) % 1) * 0.66);
      const r = h * (0.016 + (i % 3) * 0.006);
      for (let k = 0; k < 5; k++) {
        fillCircle(
          g,
          ['#fff6ee', '#f0a79b', '#c9484a'][i % 3],
          x + Math.cos(k * 1.257) * r,
          y + Math.sin(k * 1.257) * r,
          r * 0.8,
        );
      }
      fillCircle(g, '#f0b75c', x, y, r * 0.55);
    }
  }),
  back('library', 'Library', (g, w, h) => {
    wash(g, w, h, '#4a2a1d', '#2f190f');
    const colors = ['#7a2025', '#c98a4b', '#46525c', '#66724a', '#efe0cc', '#a2482c', '#2b1f1e', '#d9b698'];
    for (let r = 0; r < 5; r++) {
      const floor = h * (0.19 + r * 0.2);
      let x = 4;
      for (let i = r * 17; x < w; i++) {
        const bw = w * (0.012 + ((i * 7) % 5) * 0.0035);
        const bh = h * (0.115 + ((i * 11) % 6) * 0.01);
        if (i % 13) {
          fillRect(g, colors[(i * 5 + r) % 8], x, floor - bh, bw - 2, bh, 2);
          fillRect(g, 'rgba(255,230,180,.5)', x + 2, floor - bh * 0.8, bw - 6, h * 0.004);
        }
        x += bw;
      }
      fillRect(g, '#7b4a30', 0, floor, w, h * 0.02);
    }
    for (const x of [0, 0.33, 0.66, 0.985]) {
      fillRect(g, '#6b3f28', x * w, 0, w * 0.018, h);
    }
    glow(g, w / 2, h * 0.2, w * 0.6, 'rgba(255,205,130,.35)');
  }),
  back('sakura', 'Blossom trees', (g, w, h) => {
    wash(g, w, h, '#bfe0ee', '#fbe9e6', '#f6cfd0');
    g.strokeStyle = '#6d4a3f';
    g.lineCap = 'round';
    for (const [x, s] of [
      [0.04, 1],
      [0.96, -1],
    ]) {
      g.lineWidth = w * 0.03;
      g.beginPath();
      g.moveTo(x * w, h);
      g.quadraticCurveTo(x * w, h * 0.5, (x + s * 0.12) * w, h * 0.2);
      g.stroke();
      g.lineWidth = w * 0.012;
      g.beginPath();
      g.moveTo((x + s * 0.03) * w, h * 0.5);
      g.quadraticCurveTo((x + s * 0.12) * w, h * 0.36, (x + s * 0.27) * w, h * 0.3);
      g.stroke();
      for (let i = 0; i < 130; i++) {
        const a = i * 2.4;
        const q = Math.sqrt(i / 130);
        fillCircle(
          g,
          ['#f7b9c2', '#fbdadb', '#ee9cab', '#fff1f0'][i % 4],
          (x + s * 0.13 + Math.cos(a) * q * 0.26) * w,
          (0.2 + Math.sin(a) * q * 0.24) * h,
          w * (0.018 + (i % 3) * 0.006),
        );
      }
    }
    for (let i = 0; i < 50; i++) {
      leaf(g, '#f3a9b5', ((i * 0.618) % 1) * w, ((i * 0.377) % 1) * h, h * 0.022, h * 0.014, i);
    }
  }),
  back('space', 'Outer space', (g, w, h) => {
    wash(g, w, h, '#0e0b24', '#2b1a4b', '#120d2b');
    glow(g, w * 0.25, h * 0.3, w * 0.4, 'rgba(200,80,140,.45)');
    glow(g, w * 0.8, h * 0.7, w * 0.4, 'rgba(70,120,220,.45)');
    for (let i = 0; i < 240; i++) {
      fillCircle(
        g,
        i % 5 ? '#ffffff' : '#ffe3a8',
        ((i * 0.7549) % 1) * w,
        ((i * 0.5698) % 1) * h,
        w * 0.0011 * (1 + (i % 4)),
      );
    }
    fillCircle(g, '#e39a63', w * 0.84, h * 0.25, w * 0.08);
    fillCircle(g, 'rgba(90,30,50,.35)', w * 0.865, h * 0.27, w * 0.075);
    g.strokeStyle = '#f7dca9';
    g.lineWidth = w * 0.009;
    g.beginPath();
    g.ellipse(w * 0.84, h * 0.25, w * 0.14, w * 0.03, -0.35, -0.35, Math.PI + 0.35);
    g.stroke();
    fillCircle(g, '#7fc3c4', w * 0.12, h * 0.72, w * 0.035);
  }),
  back('underwater', 'Under the sea', (g, w, h) => {
    wash(g, w, h, '#6fd0d6', '#1f8399', '#0b3f5c');
    g.fillStyle = 'rgba(255,255,255,.12)';
    for (let i = 0; i < 6; i++) {
      g.beginPath();
      g.moveTo(w * (0.1 + i * 0.16), 0);
      g.lineTo(w * (0.16 + i * 0.16), 0);
      g.lineTo(w * (0.06 + i * 0.2), h);
      g.lineTo(w * (-0.06 + i * 0.2), h);
      g.fill();
    }
    for (let i = 0; i < 30; i++) {
      leaf(
        g,
        ['#1c6b5a', '#2f8a66', '#e07a5f', '#c9485b'][i % 4],
        (i / 29) * w,
        h * 1.02,
        h * (0.16 + ((i * 7) % 6) * 0.035),
        h * 0.035,
        Math.sin(i * 1.7) * 0.3,
      );
    }
    for (let i = 0; i < 9; i++) {
      const x = ((i * 0.618 + 0.1) % 1) * w;
      const y = h * (0.14 + ((i * 0.41) % 1) * 0.55);
      const r = h * 0.026;
      g.fillStyle = ['#f6b24f', '#ff8a6b', '#fff0c9'][i % 3];
      g.beginPath();
      g.ellipse(x, y, r * 1.7, r, 0, 0, 7);
      g.fill();
      g.beginPath();
      g.moveTo(x - r * 1.4, y);
      g.lineTo(x - r * 2.6, y - r);
      g.lineTo(x - r * 2.6, y + r);
      g.fill();
      fillCircle(g, '#14313d', x + r * 0.95, y - r * 0.2, r * 0.18);
    }
    g.strokeStyle = 'rgba(255,255,255,.6)';
    g.lineWidth = 2;
    for (let i = 0; i < 34; i++) {
      g.beginPath();
      g.arc(((i * 0.7548) % 1) * w, ((i * 0.57) % 1) * h, h * 0.005 * (1 + (i % 4)), 0, 7);
      g.stroke();
    }
  }),
  back('party', 'Party', (g, w, h) => {
    wash(g, w, h, '#f7d3c2', '#efb09b');
    const c = ['#a32b2b', '#f0b75c', '#66724a', '#fff6ee', '#46525c'];
    for (let row = 0; row < 2; row++) {
      const sag = (t) => h * (0.05 + row * 0.13 + Math.sin(t * Math.PI) * 0.1);
      for (let i = 0; i < 13; i++) {
        const t = (i + 0.5) / 13;
        g.fillStyle = c[(i + row * 2) % 5];
        g.beginPath();
        g.moveTo((t - 0.034) * w, sag(t - 0.034));
        g.lineTo((t + 0.034) * w, sag(t + 0.034));
        g.lineTo(t * w, sag(t) + h * 0.1);
        g.fill();
      }
    }
    for (const [x, y, k] of [
      [0.08, 0.5, 0],
      [0.17, 0.64, 1],
      [0.05, 0.77, 3],
      [0.92, 0.48, 2],
      [0.83, 0.62, 0],
      [0.95, 0.75, 1],
    ]) {
      g.strokeStyle = '#8a5a4a';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x * w, y * h);
      g.quadraticCurveTo((x + 0.02) * w, (y + 0.2) * h, x * w, h);
      g.stroke();
      g.fillStyle = c[k];
      g.beginPath();
      g.ellipse(x * w, y * h, w * 0.052, w * 0.063, 0, 0, 7);
      g.fill();
      fillCircle(g, 'rgba(255,255,255,.45)', x * w - w * 0.018, y * h - w * 0.024, w * 0.011);
    }
    for (let i = 0; i < 90; i++) {
      g.save();
      g.translate(((i * 0.618) % 1) * w, ((i * 0.377) % 1) * h);
      g.rotate(i);
      fillRect(g, c[i % 5], 0, 0, w * 0.012, w * 0.005);
      g.restore();
    }
  }),
  back('hearts', 'Hearts', (g, w, h) => {
    wash(g, w, h, '#f7c9c2', '#e98f8c');
    for (let i = 0; i < 70; i++) {
      heart(
        g,
        ['#c9484a', '#fff0ea', '#f3a9a2', '#a32b2b'][i % 4],
        ((i * 0.7549) % 1) * w,
        ((i * 0.5698) % 1) * h,
        h * (0.018 + (i % 5) * 0.009),
      );
    }
  }),
  back('rainbow', 'Rainbow sky', (g, w, h) => {
    wash(g, w, h, '#8fc9e6', '#dff1f4');
    ['#d9605a', '#ef9b57', '#f5d272', '#8fbf7a', '#6aa3cf', '#9a82bd'].forEach((c, i) => {
      g.strokeStyle = c;
      g.lineWidth = w * 0.03;
      g.beginPath();
      g.arc(w / 2, h * 0.98, w * (0.47 - i * 0.03), Math.PI, 0);
      g.stroke();
    });
    for (const [x, y, k] of [
      [0.06, 0.92, 1.4],
      [0.94, 0.92, 1.4],
      [0.16, 0.18, 0.7],
      [0.82, 0.14, 0.8],
    ]) {
      for (const [a, b, r] of [
        [-0.05, 0.01, 0.035],
        [0, -0.015, 0.05],
        [0.055, 0.01, 0.038],
        [0, 0.022, 0.045],
      ]) {
        fillCircle(g, '#ffffff', (x + a * k) * w, y * h + b * k * w, r * k * w);
      }
    }
  }),
  back('stage', 'Red curtain', (g, w, h) => {
    for (let i = 0; i < 22; i++) {
      const x = (i * w) / 22;
      const s = g.createLinearGradient(x, 0, x + w / 22, 0);
      s.addColorStop(0, '#5a1217');
      s.addColorStop(0.45, '#b5333a');
      s.addColorStop(1, '#4b0d12');
      g.fillStyle = s;
      g.fillRect(x, 0, w / 22 + 1, h);
    }
    for (let i = 0; i < 6; i++) {
      fillCircle(g, '#8f2229', ((i + 0.5) * w) / 6, 0, w * 0.1);
      g.strokeStyle = '#e0b05e';
      g.lineWidth = w * 0.007;
      g.beginPath();
      g.arc(((i + 0.5) * w) / 6, 0, w * 0.1, 0, Math.PI);
      g.stroke();
    }
    glow(g, w / 2, h * 0.45, w * 0.55, 'rgba(255,225,170,.35)');
  }),
  back('memphis', 'Shapes', (g, w, h) => {
    fillRect(g, '#f6ecdf', 0, 0, w, h);
    const c = ['#c9484a', '#f0b75c', '#2f7f8c', '#2b1f1e', '#f3a9a2'];
    for (let i = 0; i < 60; i++) {
      const x = ((i * 0.7549) % 1) * w;
      const y = ((i * 0.5698) % 1) * h;
      const r = h * 0.032;
      g.strokeStyle = g.fillStyle = c[i % 5];
      g.lineWidth = h * 0.011;
      g.beginPath();
      if (i % 4 === 0) {
        g.arc(x, y, r, 0, 7);
        g.stroke();
      } else if (i % 4 === 1) {
        for (let k = 0; k < 7; k++) {
          g.lineTo(x + k * r * 0.6, y + (k % 2) * r * 0.7);
        }
        g.stroke();
      } else if (i % 4 === 2) {
        g.moveTo(x, y - r);
        g.lineTo(x + r, y + r);
        g.lineTo(x - r, y + r);
        g.fill();
      } else {
        star(g, c[i % 5], x, y, r);
      }
    }
  }),
  ...[
    ['ox', 'Dark red', '#8a2a2e', '#5b1a1e'],
    ['cream', 'Cream', '#fbf3e6', '#ecd9c4'],
    ['sage', 'Sage', '#b9c49a', '#8b9a68'],
    ['sky', 'Sky blue', '#cfe5ee', '#93bfd4'],
    ['peach', 'Peach', '#fbd9c0', '#f0a98a'],
  ].map(([id, name, a, b]) =>
    back('plain-' + id, name, (g, w, h) => {
      const s = g.createRadialGradient(w / 2, h * 0.42, 0, w / 2, h * 0.42, w * 0.75);
      s.addColorStop(0, a);
      s.addColorStop(1, b);
      g.fillStyle = s;
      g.fillRect(0, 0, w, h);
    }),
  ),
];

function wash2(g, x, y, w, h, from, to) {
  const s = g.createLinearGradient(0, y, 0, y + h);
  s.addColorStop(0, from);
  s.addColorStop(1, to);
  g.fillStyle = s;
  g.fillRect(x, y, w, h);
}

const painted = new Map();
/** A backdrop at the asked size, painted once. */
export function paintBackdrop(id, w, h) {
  const key = `${id}:${w}x${h}`;
  if (!painted.has(key)) {
    if (painted.size > 40) {
      painted.clear();
    }
    const [c, g] = makeCanvas(w, h);
    BACKDROPS.find((b) => b.id === id).draw(g, w, h);
    painted.set(key, c);
  }
  return painted.get(key);
}
