// Framed art prints for the places on a wall that have no work yet.
// They are quiet on purpose: no label, nothing to open. A new work takes over the first free place.

import * as THREE from 'three';
import { fillCircle, fillRect, makeCanvas } from '../lib/canvas.js';
import { addBox, addGlow, addGroup, addMesh, canvasTexture, makeGroup, materials } from './kit.js';

const TALL = [600, 780];
const WIDE = [820, 600];

function shape(g, color, points) {
  g.fillStyle = color;
  g.beginPath();
  points.forEach(([x, y]) => g.lineTo(x, y));
  g.fill();
}

function wave(g, color, w, h, level, height, turns, shift) {
  const points = [[0, h]];
  for (let i = 0; i <= 60; i++) {
    points.push([(i / 60) * w, level * h + Math.sin((i / 60) * turns + shift) * height * h]);
  }
  shape(g, color, [...points, [w, h]]);
}

const DESIGNS = [
  // sun over hills
  [
    WIDE,
    (g, w, h) => {
      fillRect(g, '#f4dcc3', 0, 0, w, h);
      fillCircle(g, '#c4553d', w * 0.64, h * 0.4, h * 0.21);
      wave(g, '#dd9a72', w, h, 0.6, 0.08, 5, 1);
      wave(g, '#a23b34', w, h, 0.73, 0.07, 4, 3);
      wave(g, '#5b1a1e', w, h, 0.87, 0.05, 6, 0);
    },
  ],
  // three arches
  [
    TALL,
    (g, w, h) => {
      fillRect(g, '#efe3d3', 0, 0, w, h);
      ['#7a2025', '#c98363', '#eec9a4', '#5b1a1e'].forEach((c, i) => {
        const r = w * (0.38 - i * 0.09);
        fillRect(g, c, w / 2 - r, h * 0.5, r * 2, h * 0.38);
        fillCircle(g, c, w / 2, h * 0.5, r);
      });
    },
  ],
  // branch with leaves
  [
    TALL,
    (g, w, h) => {
      fillRect(g, '#f7efe3', 0, 0, w, h);
      fillCircle(g, '#efc6a4', w * 0.58, h * 0.36, w * 0.3);
      g.strokeStyle = '#4f5d3b';
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(w * 0.42, h * 0.92);
      g.quadraticCurveTo(w * 0.4, h * 0.5, w * 0.6, h * 0.14);
      g.stroke();
      for (let i = 0; i < 12; i++) {
        const t = 0.12 + (i / 11) * 0.88;
        const x = (1 - t) ** 2 * 0.42 + 2 * t * (1 - t) * 0.4 + t * t * 0.6;
        const y = (1 - t) ** 2 * 0.92 + 2 * t * (1 - t) * 0.5 + t * t * 0.14;
        g.save();
        g.translate(x * w, y * h);
        g.rotate((i % 2 ? 0.95 : -0.75) + t * 0.2);
        g.fillStyle = i % 3 ? '#66724a' : '#8b9a68';
        g.beginPath();
        g.ellipse(0, -w * 0.12, w * 0.045, w * 0.125, 0, 0, 7);
        g.fill();
        g.restore();
      }
    },
  ],
  // blocks of colour
  [
    WIDE,
    (g, w, h) => {
      fillRect(g, '#f1e2cf', 0, 0, w, h);
      fillRect(g, '#7a2025', w * 0.08, h * 0.12, w * 0.4, h * 0.5);
      fillRect(g, '#d9925f', w * 0.52, h * 0.12, w * 0.4, h * 0.24);
      fillRect(g, '#66724a', w * 0.52, h * 0.41, w * 0.18, h * 0.47);
      fillRect(g, '#e7bd8f', w * 0.74, h * 0.41, w * 0.18, h * 0.21);
      fillRect(g, '#2b1f1e', w * 0.74, h * 0.67, w * 0.18, h * 0.21);
      fillRect(g, '#c4694b', w * 0.08, h * 0.67, w * 0.4, h * 0.21);
    },
  ],
  // vase
  [
    TALL,
    (g, w, h) => {
      fillRect(g, '#e2b48d', 0, 0, w, h);
      fillRect(g, '#7a2025', 0, h * 0.72, w, h * 0.28);
      g.strokeStyle = '#5b1a1e';
      g.lineWidth = 6;
      for (const [x, y] of [
        [0.3, 0.2],
        [0.5, 0.11],
        [0.7, 0.23],
      ]) {
        g.beginPath();
        g.moveTo(w * 0.5, h * 0.5);
        g.quadraticCurveTo(w * 0.5, h * 0.35, x * w, y * h);
        g.stroke();
        for (let k = 0; k < 6; k++) {
          fillCircle(
            g,
            '#fbeedd',
            x * w + Math.cos(k * 1.047) * w * 0.055,
            y * h + Math.sin(k * 1.047) * w * 0.055,
            w * 0.04,
          );
        }
        fillCircle(g, '#c4553d', x * w, y * h, w * 0.04);
      }
      g.fillStyle = '#f6ecdf';
      g.beginPath();
      g.moveTo(w * 0.44, h * 0.47);
      g.lineTo(w * 0.56, h * 0.47);
      g.bezierCurveTo(w * 0.54, h * 0.56, w * 0.74, h * 0.6, w * 0.7, h * 0.72);
      g.bezierCurveTo(w * 0.67, h * 0.84, w * 0.33, h * 0.84, w * 0.3, h * 0.72);
      g.bezierCurveTo(w * 0.26, h * 0.6, w * 0.46, h * 0.56, w * 0.44, h * 0.47);
      g.fill();
    },
  ],
  // moon and sea
  [
    WIDE,
    (g, w, h) => {
      fillRect(g, '#3a1216', 0, 0, w, h);
      fillCircle(g, '#f3d9b8', w * 0.32, h * 0.34, h * 0.15);
      for (let i = 0; i < 6; i++) {
        wave(
          g,
          ['#5b1a1e', '#7a2a2c', '#a2483c', '#c97a58', '#e0a47c', '#f0cfae'][i],
          w,
          h,
          0.56 + i * 0.08,
          0.022,
          13,
          i * 1.6,
        );
      }
    },
  ],
  // half circles
  [
    TALL,
    (g, w, h) => {
      fillRect(g, '#f6ecdf', 0, 0, w, h);
      const q = w * 0.27;
      [
        '#7a2025',
        '#d9925f',
        '#66724a',
        '#c4694b',
        '#2b1f1e',
        '#e7bd8f',
        '#a23b34',
        '#8b9a68',
        '#5b1a1e',
      ].forEach((c, i) => {
        g.save();
        g.translate(w * 0.23 + (i % 3) * q, h * 0.27 + Math.floor(i / 3) * h * 0.23);
        g.rotate(((i * 5) % 4) * (Math.PI / 2));
        g.fillStyle = c;
        g.beginPath();
        g.arc(0, 0, q * 0.46, 0, Math.PI);
        g.fill();
        g.restore();
      });
    },
  ],
  // pebbles
  [
    WIDE,
    (g, w, h) => {
      fillRect(g, '#d8bfa8', 0, 0, w, h);
      for (const [c, x, y, a, b, r] of [
        ['#5b1a1e', 0.3, 0.72, 0.2, 0.13, -0.05],
        ['#c98363', 0.33, 0.5, 0.15, 0.11, 0.08],
        ['#f4e6d4', 0.31, 0.32, 0.105, 0.085, -0.1],
        ['#66724a', 0.7, 0.7, 0.16, 0.15, 0.06],
        ['#a23b34', 0.71, 0.46, 0.11, 0.1, -0.12],
      ]) {
        g.fillStyle = c;
        g.beginPath();
        g.ellipse(x * w, y * h, a * w, b * h, r, 0, 7);
        g.fill();
      }
    },
  ],
];

const surfaces = [];
function surface(n) {
  return (surfaces[n] ||= (() => {
    const [[w, h], draw] = DESIGNS[n];
    const [c, g] = makeCanvas(w, h);
    draw(g, w, h);
    return new THREE.MeshBasicMaterial({ map: canvasTexture(c), toneMapped: false, color: '#f4eee8' });
  })());
}

/** `s` is a place on the wall, the same as for a work; `n` picks the design. */
export function addPrint(s, n) {
  const k = n % DESIGNS.length;
  const [pw, ph] = DESIGNS[k][0];
  const h = pw > ph ? 1.2 : 1.5;
  const w = (h * pw) / ph;
  addGroup(makeGroup(s.x, s.y || 1.82, s.z, s.ry), () => {
    addGlow(3.4, 3.6, 0.2, 0, 0.2, 0.02);
    addBox(w + 0.36, h + 0.34, 0.07, materials.wood, 0, 0, 0.045);
    addBox(w + 0.27, h + 0.25, 0.02, materials.paper, 0, 0, 0.08, 2);
    addMesh(new THREE.PlaneGeometry(w, h), surface(k), 0, 0, 0.093, 0);
    addBox(0.7, 0.045, 0.06, materials.metal, 0, h / 2 + 0.4, 0.25, 0);
    addBox(0.03, 0.03, 0.25, materials.metal, 0, h / 2 + 0.4, 0.125, 0);
  });
}
