// Sample pictures drawn in code, and the plain poster a piece gets until it has a photo.

import { SANS_FONT, drawText, fillCircle, fillRect } from '../lib/canvas.js';

export function sudokuSolution(r, c) {
  return ((3 * (r % 3) + Math.floor(r / 3) + c) % 9) + 1;
}

export function isGivenNumber(r, c) {
  return (r * 7 + c * 5 + r * c) % 11 < 5;
}

export function drawSudoku(g, x, y, s, ink, line, hot) {
  const q = s / 9;
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (hot && r === 4 && c === 4) {
        fillRect(g, hot, x + c * q, y + r * q, q, q);
      }
      if (isGivenNumber(r, c) && !(hot && r === 4 && c === 4)) {
        drawText(
          g,
          sudokuSolution(r, c),
          x + c * q + q / 2,
          y + r * q + q * 0.7,
          (q * 0.58) | 0,
          ink,
          'center',
        );
      }
    }
  }
  g.strokeStyle = line;
  for (let i = 0; i <= 9; i++) {
    g.lineWidth = i % 3 ? s * 0.0025 : s * 0.009;
    g.beginPath();
    g.moveTo(x + i * q, y);
    g.lineTo(x + i * q, y + s);
    g.moveTo(x, y + i * q);
    g.lineTo(x + s, y + i * q);
    g.stroke();
  }
}
export const ART = {
  habit(g) {
    fillRect(g, '#e9a27c', 0, 0, 1200, 900);
    fillCircle(g, '#f6d3a8', 600, 560, 330);
    fillCircle(g, '#fbe9cf', 600, 560, 215);
    fillRect(g, '#7a2a2c', 0, 640, 1200, 260);
    fillRect(g, '#5b1a1e', 0, 770, 1200, 130);
    fillRect(g, '#2b1614', 430, 110, 340, 690, 48);
    fillRect(g, '#fbeee2', 446, 126, 308, 658, 36);
    g.save();
    g.beginPath();
    g.roundRect(446, 126, 308, 658, 36);
    g.clip();
    fillCircle(g, '#e9a27c', 600, 420, 120);
    fillRect(g, '#d9745a', 446, 430, 308, 360);
    g.restore();
    drawText(g, 'Pagi', 600, 245, 64, '#5b1a1e', 'center');
    [
      ['Open the window', 1],
      ['Drink water', 1],
      ['Ten slow breaths', 0],
    ].forEach(([s, d], i) => {
      fillRect(g, '#fbeee2', 470, 500 + i * 84, 260, 66, 14);
      if (d) {
        fillCircle(g, '#5b1a1e', 502, 533 + i * 84, 14);
      } else {
        g.strokeStyle = '#5b1a1e';
        g.lineWidth = 3;
        g.beginPath();
        g.arc(502, 533 + i * 84, 13, 0, 7);
        g.stroke();
      }
      drawText(g, s, 530, 541 + i * 84, 21, '#2b1614', 'left', SANS_FONT);
    });
  },
  cafe(g) {
    fillRect(g, '#43161a', 0, 0, 1200, 900);
    fillCircle(g, '#d9643f', 600, 470, 300);
    fillRect(g, '#43161a', 0, 470, 1200, 430);
    [0, 1, 2, 3].forEach((i) => fillRect(g, '#d9643f', 330 + i * 45, 510 + i * 42, 540 - i * 90, 14, 7));
    g.fillStyle = '#f4e6d8';
    g.beginPath();
    g.moveTo(470, 300);
    g.lineTo(730, 300);
    g.lineTo(695, 760);
    g.lineTo(505, 760);
    g.fill();
    g.fillStyle = 'rgba(67,22,26,.13)';
    g.beginPath();
    g.moveTo(660, 300);
    g.lineTo(730, 300);
    g.lineTo(695, 760);
    g.lineTo(642, 760);
    g.fill();
    fillRect(g, '#2b0e10', 452, 252, 296, 52, 12);
    fillRect(g, '#2b0e10', 482, 218, 236, 40, 10);
    fillCircle(g, '#d9643f', 600, 510, 62);
    fillRect(g, '#f4e6d8', 530, 510, 140, 64);
    drawText(g, 'Kopi Senja', 600, 630, 38, '#43161a', 'center');
  },
  sudoku(g) {
    fillRect(g, '#d8c4b4', 0, 0, 1200, 900);
    fillRect(g, 'rgba(60,20,15,.18)', 130, 150, 960, 640, 8);
    fillRect(g, '#fbf5ec', 110, 125, 490, 640, 6);
    fillRect(g, '#f6eee3', 600, 125, 490, 640, 6);
    const l = g.createLinearGradient(540, 0, 660, 0);
    l.addColorStop(0, 'rgba(80,40,30,0)');
    l.addColorStop(0.5, 'rgba(80,40,30,.28)');
    l.addColorStop(1, 'rgba(80,40,30,0)');
    g.fillStyle = l;
    g.fillRect(540, 125, 120, 640);
    drawSudoku(g, 165, 230, 370, '#2b1614', '#2b1614', '#e9b9a4');
    drawText(g, 'Gentle', 165, 195, 34, '#7a2a2c');
    drawText(g, 'Answers', 670, 195, 34, '#7a2a2c');
    for (let k = 0; k < 4; k++) {
      drawSudoku(g, 670 + (k % 2) * 190, 230 + (k >> 1) * 195, 165, '#6d4f48', '#a58a80');
    }
    g.save();
    g.translate(850, 700);
    g.rotate(-0.5);
    fillRect(g, '#7a2a2c', 0, 0, 330, 24, 4);
    fillRect(g, '#e9c9a0', -34, 0, 36, 24);
    fillRect(g, '#2b1614', -42, 8, 14, 8);
    fillRect(g, '#c49a5e', 330, 0, 24, 24);
    g.restore();
  },
  map(g) {
    fillRect(g, '#efd9c3', 0, 0, 1200, 900);
    const cs = ['#b8463c', '#d98a5b', '#7a2a2c', '#e3b27b', '#96584a'];
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 8; c++) {
        const x = 70 + c * 136;
        const y = 70 + r * 160;
        fillRect(g, 'rgba(70,25,20,.16)', x + 8, y + 9, 104, 100, 8);
        fillRect(g, cs[(r * 3 + c * 2) % 5], x, y, 104, 100, 8);
        for (let k = 0; k < 3; k++) {
          fillRect(g, 'rgba(255,240,225,.34)', x + 10 + k * 32, y, 16, 100);
        }
      }
    }
    g.strokeStyle = '#2b1614';
    g.lineWidth = 13;
    g.lineJoin = g.lineCap = 'round';
    g.setLineDash([2, 26]);
    g.beginPath();
    g.moveTo(53, 870);
    g.lineTo(53, 680);
    g.lineTo(461, 680);
    g.lineTo(461, 360);
    g.lineTo(869, 360);
    g.lineTo(869, 245);
    g.stroke();
    g.setLineDash([]);
    g.fillStyle = '#2b1614';
    g.beginPath();
    g.arc(869, 165, 46, Math.PI * 0.9, Math.PI * 2.1);
    g.lineTo(869, 250);
    g.fill();
    fillCircle(g, '#efd9c3', 869, 162, 18);
  },
  shelf(g) {
    fillRect(g, '#7a2a2c', 0, 0, 1200, 900);
    fillRect(g, '#5b1a1e', 0, 700, 1200, 200);
    g.fillStyle = 'rgba(30,6,8,.35)';
    g.beginPath();
    g.moveTo(330, 760);
    g.lineTo(1010, 760);
    g.lineTo(1110, 820);
    g.lineTo(400, 820);
    g.fill();
    const w = '#dba878';
    const d = '#b57f52';
    fillRect(g, d, 360, 170, 30, 590);
    fillRect(g, d, 810, 170, 30, 590);
    [230, 420, 610].forEach((y) => {
      fillRect(g, w, 290, y, 620, 34);
      fillRect(g, '#8d5c39', 290, y + 34, 620, 8);
    });
    fillRect(g, w, 360, 170, 14, 590);
    fillRect(g, w, 810, 170, 14, 590);
    [
      ['#efe0d0', 400, 120],
      ['#e9a27c', 434, 150],
      ['#2b1614', 462, 135],
    ].forEach(([c, x, h]) => fillRect(g, c, x, 420 - h, 26, h));
    fillCircle(g, '#efe0d0', 720, 365, 55);
    fillRect(g, '#efe0d0', 700, 285, 40, 40);
    fillRect(g, '#c49a5e', 560, 540, 130, 70, 6);
    fillRect(g, '#efe0d0', 575, 510, 100, 30, 4);
    [-40, -15, 15, 40].forEach((a, i) => {
      g.save();
      g.translate(600, 230);
      g.rotate((a * Math.PI) / 180);
      g.fillStyle = i % 2 ? '#96a07a' : '#7d8a62';
      g.beginPath();
      g.ellipse(0, -72, 17, 54, 0, 0, 7);
      g.fill();
      g.restore();
    });
    fillRect(g, '#efe0d0', 565, 185, 70, 45, 6);
  },
  sound(g) {
    fillRect(g, '#2b0f13', 0, 0, 1200, 900);
    const cs = ['#5b1a1e', '#7f2a2b', '#b04a3c', '#dd8a61', '#f3cfa6'];
    cs.forEach((c, i) => {
      g.fillStyle = c;
      g.beginPath();
      for (let a = 0; a <= 6.3; a += 0.03) {
        const r = 390 - i * 78 + Math.sin(a * (5 + i * 2) + i) * (20 - i * 3);
        g.lineTo(600 + Math.cos(a) * r, 450 + Math.sin(a) * r);
      }
      g.fill();
    });
    fillCircle(g, '#2b0f13', 600, 450, 34);
    [
      [985, 450],
      [600, 146],
      [368, 450],
    ].forEach(([x, y]) => fillCircle(g, '#fff3ea', x, y, 15));
  },
  sudokuCover(g) {
    fillRect(g, '#7d2025', 0, 0, 800, 1120);
    fillCircle(g, '#e08a62', 800, 0, 430);
    fillCircle(g, '#f3cfa6', 800, 0, 260);
    drawText(g, 'Nine', 70, 560, 190, '#fff0e2');
    drawText(g, 'by Nine', 70, 720, 150, '#fff0e2', 'left', undefined, 660);
    drawSudoku(g, 76, 800, 240, '#fff0e2', '#e9b18f', '#e08a62');
    drawText(g, '120 Sudoku', 360, 1000, 42, '#f3cfa6', 'left', SANS_FONT);
    drawText(g, 'puzzles', 360, 1036, 42, '#f3cfa6', 'left', SANS_FONT);
  },
  planner(g) {
    fillRect(g, '#e9d3bd', 0, 0, 800, 1120);
    for (let i = 0; i < 7; i++) {
      fillRect(
        g,
        ['#5b1a1e', '#7f2a2b', '#a34238', '#c4694b', '#d98f68', '#e4b48d', '#eccaa8'][i],
        70,
        420 + i * 88,
        660 - i * 62,
        62,
        31,
      );
    }
    drawText(g, 'Slow Week', 70, 230, 128, '#43161a', 'left', undefined, 660);
    drawText(g, 'An undated planner', 72, 300, 40, '#6d4f48', 'left', SANS_FONT);
  },
  budget(g) {
    fillRect(g, '#f7ebdf', 0, 0, 800, 1120);
    fillRect(g, '#5b1a1e', 0, 0, 800, 270);
    drawText(g, 'Uang Rapi', 60, 150, 92, '#fff0e2');
    drawText(g, 'What is left this month', 60, 215, 34, '#f0cdb4', 'left', SANS_FONT);
    [
      ['Food', 0.62],
      ['Transport', 0.35],
      ['Home', 0.8],
      ['Fun', 0.22],
      ['Savings', 0.93],
    ].forEach(([s, v], i) => {
      const y = 350 + i * 146;
      drawText(g, s, 60, y, 38, '#2b1614', 'left', SANS_FONT);
      drawText(g, Math.round(v * 100) + '%', 740, y, 38, '#7f2a2b', 'right', SANS_FONT);
      fillRect(g, '#ead3c2', 60, y + 22, 680, 40, 20);
      fillRect(g, ['#a34238', '#c4694b', '#7f2a2b', '#d98f68', '#5b1a1e'][i], 60, y + 22, 680 * v, 40, 20);
    });
  },
  maze(g) {
    fillRect(g, '#dfb48f', 0, 0, 800, 1120);
    fillRect(g, '#5f6a45', 90, 360, 620, 620, 12);
    const n = 15;
    const q = 580 / n;
    const m = [...Array(n)].map(() => Array(n).fill(1));
    let sd = 7;
    const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    (function dig(r, c) {
      m[r][c] = 0;
      [
        [0, 2],
        [2, 0],
        [0, -2],
        [-2, 0],
      ]
        .map((d) => [rnd(), d])
        .sort((a, b) => a[0] - b[0])
        .forEach(([, [a, b]]) => {
          const y = r + a;
          const x = c + b;
          if (y > 0 && x > 0 && y < n - 1 && x < n - 1 && m[y][x]) {
            m[r + a / 2][c + b / 2] = 0;
            dig(y, x);
          }
        });
    })(1, 1);
    m[0][1] = m[n - 1][n - 2] = 0;
    m.forEach((l, r) =>
      l.forEach((v, c) => {
        if (!v) {
          fillRect(g, '#f3dcc0', 110 + c * q, 380 + r * q, q + 1, q + 1);
        }
      }),
    );
    drawText(g, 'Maze Garden', 400, 215, 122, '#5b1a1e', 'center', undefined, 640);
    drawText(g, '60 puzzles to wander through', 400, 290, 36, '#6b3527', 'center', SANS_FONT);
  },
  icons(g) {
    fillRect(g, '#a34238', 0, 0, 800, 1120);
    drawText(g, 'Warm Icons', 400, 170, 110, '#fff0e2', 'center', undefined, 660);
    const p = '#fff0e2';
    const q = '#f0b48c';
    const b = '#5b1a1e';
    for (let i = 0; i < 12; i++) {
      const x = 100 + (i % 3) * 210;
      const y = 250 + ((i / 3) | 0) * 205;
      const cx = x + 90;
      const cy = y + 90;
      fillRect(g, b, x, y, 180, 180, 40);
      [
        () => {
          fillRect(g, p, cx - 40, cy - 20, 80, 60, 8);
          g.fillStyle = q;
          g.beginPath();
          g.moveTo(cx - 56, cy - 14);
          g.lineTo(cx, cy - 62);
          g.lineTo(cx + 56, cy - 14);
          g.fill();
        },
        () => {
          fillCircle(g, p, cx, cy, 48);
          fillCircle(g, q, cx, cy, 22);
        },
        () => {
          fillRect(g, p, cx - 42, cy - 30, 84, 74, 10);
          fillRect(g, q, cx - 22, cy - 54, 44, 24, 10);
        },
        () => {
          fillCircle(g, p, cx - 20, cy - 12, 28);
          fillCircle(g, p, cx + 20, cy - 12, 28);
          g.fillStyle = p;
          g.beginPath();
          g.moveTo(cx - 46, cy);
          g.lineTo(cx, cy + 52);
          g.lineTo(cx + 46, cy);
          g.fill();
        },
        () => {
          fillRect(g, p, cx - 52, cy - 36, 104, 72, 10);
          g.strokeStyle = b;
          g.lineWidth = 8;
          g.beginPath();
          g.moveTo(cx - 48, cy - 30);
          g.lineTo(cx, cy + 6);
          g.lineTo(cx + 48, cy - 30);
          g.stroke();
        },
        () => {
          for (let k = 0; k < 3; k++) {
            fillRect(g, k % 2 ? q : p, cx - 48 + k * 36, cy + 44 - (40 + k * 26), 26, 40 + k * 26, 6);
          }
        },
      ][i % 6]();
    }
  },
};
ART.about = (g) => {
  fillRect(g, '#d9a184', 0, 0, 1200, 900);
  fillRect(g, '#7a2a2c', 0, 640, 1200, 260);
  fillCircle(g, '#f3cfa6', 860, 250, 120);
  fillRect(g, '#5b1a1e', 380, 500, 440, 24, 6);
  fillRect(g, '#2b1614', 455, 330, 290, 175, 12);
  fillRect(g, '#f4e6d8', 469, 344, 262, 147, 4);
  fillRect(g, '#e08a62', 490, 366, 110, 12, 6);
  fillRect(g, '#b04a3c', 490, 392, 170, 12, 6);
  fillRect(g, '#e9b18f', 490, 418, 140, 12, 6);
  fillRect(g, '#5b1a1e', 410, 524, 18, 220);
  fillRect(g, '#5b1a1e', 772, 524, 18, 220);
  fillRect(g, '#f4e6d8', 300, 585, 0, 0);
  fillRect(g, '#f4e6d8', 770, 446, 44, 54, 8);
  [-34, -10, 14, 36].forEach((a, i) => {
    g.save();
    g.translate(420, 440);
    g.rotate((a * Math.PI) / 180);
    g.fillStyle = i % 2 ? '#7d8a62' : '#66724a';
    g.beginPath();
    g.ellipse(0, -66, 15, 50, 0, 0, 7);
    g.fill();
    g.restore();
  });
  fillRect(g, '#fff0e2', 394, 440, 52, 60, 8);
};
ART.hello = (g) => {
  fillRect(g, '#5b1a1e', 0, 0, 1200, 900);
  fillCircle(g, '#7f2a2b', 600, 450, 360);
  g.save();
  g.translate(600, 470);
  g.rotate(-0.07);
  fillRect(g, 'rgba(20,4,5,.35)', -290, -170, 600, 400, 14);
  fillRect(g, '#f4e6d8', -300, -190, 600, 400, 14);
  g.fillStyle = '#e9cdb6';
  g.beginPath();
  g.moveTo(-300, -176);
  g.lineTo(0, 50);
  g.lineTo(300, -176);
  g.lineTo(290, -190);
  g.lineTo(-290, -190);
  g.fill();
  g.strokeStyle = '#b08a78';
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(-298, -178);
  g.lineTo(0, 50);
  g.lineTo(298, -178);
  g.stroke();
  fillCircle(g, '#b04a3c', 0, 46, 48);
  drawText(g, 'hi', 0, 62, 50, '#fff0e2', 'center');
  g.restore();
};
ART.mind = (g) => {
  fillRect(g, '#fbf3e8', 0, 0, 1200, 900);
  const N = [
    ['Protect the morning', 250, 190, '#7a2a2c'],
    ['One thing at a time', 930, 170, '#c4694b'],
    ['Rest on purpose', 1000, 470, '#66724a'],
    ['Say no kindly', 900, 740, '#a9826a'],
    ['Fewer tools', 280, 730, '#46525c'],
    ['Notice the pull', 190, 460, '#b04a3c'],
  ];
  g.lineWidth = 9;
  g.lineCap = 'round';
  for (const [, x, y, c] of N) {
    g.strokeStyle = c;
    g.beginPath();
    g.moveTo(600, 450);
    g.quadraticCurveTo((600 + x) / 2, y, x, y);
    g.stroke();
  }
  fillCircle(g, '#5b1a1e', 600, 450, 132);
  drawText(g, 'Quiet', 600, 440, 62, '#fbe8d6', 'center');
  drawText(g, 'focus', 600, 500, 62, '#fbe8d6', 'center');
  for (const [t, x, y, c] of N) {
    g.font = '34px ' + SANS_FONT;
    const w = g.measureText(t).width + 56;
    fillRect(g, c, x - w / 2, y - 38, w, 76, 38);
    drawText(g, t, x, y + 12, 34, '#fff6ea', 'center', SANS_FONT);
  }
};
export const POSTER_COLORS = [
  ['#7a2a2c', '#e9b18f'],
  ['#e9d3bd', '#7a2a2c'],
  ['#c4694b', '#fff0e2'],
  ['#2b1614', '#f3cfa6'],
  ['#dba878', '#5b1a1e'],
];
export function drawPoster(g, w, h, it) {
  let k = 0;
  for (const c of it.id) {
    k = (k * 31 + c.charCodeAt(0)) >>> 0;
  }
  const [a, b] = POSTER_COLORS[k % 5];
  fillRect(g, a, 0, 0, w, h);
  g.save();
  g.globalAlpha = 0.22;
  fillCircle(g, b, w * (k % 2 ? 0.86 : 0.14), h * 0.12, w * 0.36);
  g.restore();
  g.fillStyle = b;
  let z = w * 0.13;
  const words = (it.title || 'Untitled').split(/\s+/);
  let L;
  do {
    g.font = z + 'px Marcellus,Georgia,serif';
    L = [''];
    for (const q of words) {
      const t = (L.at(-1) + ' ' + q).trim();
      if (g.measureText(t).width > w * 0.8 && L.at(-1)) {
        L.push(q);
      } else {
        L[L.length - 1] = t;
      }
    }
    z *= 0.94;
  } while (z > 16 && (L.length * z * 1.1 > h * 0.62 || L.some((t) => g.measureText(t).width > w * 0.84)));
  L.forEach((t, i) => drawText(g, t, w * 0.09, h * 0.88 - (L.length - 1 - i) * z * 1.15, z | 0, b));
}
