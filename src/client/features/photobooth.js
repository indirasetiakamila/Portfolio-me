// The photo booth: camera, frames and download. Photos never leave the visitor's device.

import { state } from '../state.js';
import { playNoise, playTone } from './sound.js';
import {
  SANS_FONT,
  canvasToURL,
  drawText,
  fillCircle,
  fillRect,
  loadImage,
  makeCanvas,
} from '../lib/canvas.js';
import { $, escapeHTML } from '../lib/dom.js';
import { openPopup } from '../ui/popup.js';

/* drawn faces for the frame previews */
export function sampleFaces(k) {
  return [0, 1, 2, 3].map((i) => {
    const [c, g] = makeCanvas(400, 300);
    const B = ['#e9a27c', '#f3cfa6', '#b04a3c', '#8ba05a', '#d9a184'][(i + k) % 5];
    fillRect(g, B, 0, 0, 400, 300);
    const x = 200 + (i % 2 ? 22 : -18);
    const y = 165;
    fillCircle(g, '#7d4a35', x, y - 22, 92);
    fillCircle(g, '#efc7a4', x, y, 78);
    fillRect(g, '#5b1a1e', x - 95, y + 88, 190, 90, 40);
    g.fillStyle = '#7d4a35';
    g.beginPath();
    g.arc(x, y - 28, 80, Math.PI, 0);
    g.fill();
    g.strokeStyle = '#43161a';
    g.lineWidth = 6;
    g.lineCap = 'round';
    for (const s of [-1, 1]) {
      g.beginPath();
      if (i === 1 && s > 0) {
        g.moveTo(x + 18, y);
        g.lineTo(x + 38, y);
      } else {
        g.arc(x + s * 28, y, 6, 0, 7);
      }
      g.stroke();
    }
    g.beginPath();
    if (i === 2) {
      g.arc(x, y + 34, 12, 0, 7);
    } else {
      g.arc(x, y + 18, 26, 0.3, Math.PI - 0.3);
    }
    g.stroke();
    return c;
  });
}

export function makeFrame(id, name, bg, ink, fn, edge) {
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
];
export const SHAPES = {
  strip: ['Strip of 4', 4],
  grid: ['Grid of 4', 4],
  single: ['One big photo', 1],
};
export const FILTERS = {
  none: 'Natural',
  warm: 'Warm',
  mono: 'Black and white',
};
export function composePhoto(shots, f, shape, cap) {
  const P = {
    strip: {
      w: 600,
      b: [0, 1, 2, 3].map((i) => [44, 44 + i * 408, 512, 384]),
      h: 44 + 4 * 408 + 130,
    },
    grid: {
      w: 1180,
      b: [0, 1, 2, 3].map((i) => [44 + (i % 2) * 556, 44 + (i >> 1) * 427, 536, 402]),
      h: 44 + 2 * 427 + 140,
    },
    single: {
      w: 960,
      b: [[52, 52, 856, 856]],
      h: 1090,
    },
  }[shape];
  const [c, g] = makeCanvas(P.w, P.h);
  fillRect(g, f.bg, 0, 0, P.w, P.h);
  f.fn?.(g, P.w, P.h);
  P.b.forEach(([x, y, w, h], i) => {
    const s = shots[i % Math.max(1, shots.length)];
    fillRect(g, f.id === 'film' ? '#000' : '#fff', x - 6, y - 6, w + 12, h + 12, 4);
    if (s) {
      const k = Math.max(w / s.width, h / s.height);
      const sw = w / k;
      const sh = h / k;
      g.drawImage(s, (s.width - sw) / 2, (s.height - sh) / 2, sw, sh, x, y, w, h);
    } else {
      fillRect(g, '#d9c6b8', x, y, w, h);
    }
  });
  f.edge?.(g, P.w, P.h);
  const y = P.h - (shape === 'single' ? 100 : 62);
  g.font = '46px Marcellus,Georgia,serif';
  const cw = Math.min(P.w - 110, g.measureText(cap).width + 60);
  fillRect(g, f.bg, P.w / 2 - cw / 2, y - 46, cw, 90, 6);
  drawText(g, cap, P.w / 2, y, 46, f.ink, 'center', undefined, P.w - 130);
  drawText(
    g,
    new Date().toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }),
    P.w / 2,
    y + 36,
    22,
    f.ink,
    'center',
    SANS_FONT,
  );
  return c;
}

export function applyFilter(s, k) {
  if (k === 'none') {
    return s;
  }
  const [c, g] = makeCanvas(s.width, s.height);
  g.drawImage(s, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height);
  const a = d.data;
  for (let i = 0; i < a.length; i += 4) {
    if (k === 'mono') {
      const v = a[i] * 0.3 + a[i + 1] * 0.59 + a[i + 2] * 0.11;
      const q = (v - 128) * 1.12 + 132;
      a[i] = a[i + 1] = a[i + 2] = q;
    } else {
      a[i] = a[i] * 1.07 + 10;
      a[i + 1] = a[i + 1] * 1.01 + 4;
      a[i + 2] *= 0.86;
    }
  }
  g.putImageData(d, 0, 0);
  return c;
}

export function openPhotoBooth(shape) {
  const st = {
    shape,
    f: 0,
    filt: 'none',
    shots: [],
    cap:
      state.content.owner && state.content.owner !== 'Your name'
        ? `At ${state.content.owner}’s museum`
        : 'A day at the museum',
    stream: null,
    gone: false,
    run: false,
  };
  const stop = () => {
    st.gone = true;
    st.stream?.getTracks().forEach((t) => t.stop());
    st.stream = null;
  };
  openPopup(
    `<h2>Photo booth</h2><div class="booth"><div class="stage"><video playsinline muted autoplay hidden></video><canvas id="bOut"></canvas><b id="bCount" aria-live="assertive"></b><i id="bFlash"></i></div><div class="opts"><p id="bSay" role="status"></p><div class="line" id="bGo"></div><h3>Photos</h3><div class="seg" data-g="shape">${Object.entries(
      SHAPES,
    )
      .map(([k, v]) => `<button data-v="${k}">${v[0]}</button>`)
      .join(
        '',
      )}</div><h3>Frame</h3><div class="frs">${FRAMES.map((f, i) => `<button data-fr="${i}" aria-label="${f.name}"><img src="${frameThumbnail(i)}" alt=""><span>${f.name}</span></button>`).join('')}</div><h3>Look</h3><div class="seg" data-g="filt">${Object.entries(
      FILTERS,
    )
      .map(([k, v]) => `<button data-v="${k}">${v}</button>`)
      .join(
        '',
      )}</div><label>Words at the bottom<input id="bCap" maxlength="34" value="${escapeHTML(st.cap)}"></label><p class="ex">Your photos stay on this device. The museum does not keep them.</p></div></div>`,
    'booths',
    stop,
  );
  const p = $('pop');
  const v = p.querySelector('video');
  const need = () => SHAPES[st.shape][1];
  let cooked = [];
  let key = '';
  const draw = () => {
    const k = st.filt + st.shots.length + st.stamp;
    if (k !== key) {
      key = k;
      cooked = st.shots.map((s) => applyFilter(s, st.filt));
    }
    const c = composePhoto(cooked, FRAMES[st.f], st.shape, st.cap);
    const o = $('bOut');
    o.width = c.width;
    o.height = c.height;
    o.getContext('2d').drawImage(c, 0, 0);
    p.querySelectorAll('[data-g] button').forEach((b) =>
      b.setAttribute('aria-pressed', st[b.parentNode.dataset.g] === b.dataset.v),
    );
    p.querySelectorAll('[data-fr]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.fr === st.f));
    return c;
  };
  const print = () => {
    view();
    draw();
    go();
    const e = p.querySelector('.stage');
    e.classList.remove('printing');
    void e.offsetWidth;
    e.classList.add('printing');
    playNoise(1.5, 420, 380, 0.1, 4);
    [0, 0.3, 0.6, 0.9, 1.2].forEach((t) => playTone(170, 150, 0.12, 0.05, 'square', t));
    p.firstElementChild.scrollTop = 0;
  };
  const go = () => {
    const done = st.shots.length >= need();
    const b = $('bGo');
    const touch = matchMedia('(pointer:coarse)').matches;
    b.innerHTML = done
      ? `<button class="btn" id="bSave">Download</button><button class="btn alt" id="bAgain">Take new ones</button>`
      : st.stream
        ? `<button class="btn" id="bShoot">${st.run ? 'Smile…' : need() > 1 ? 'Start, 4 photos in a row' : 'Take the photo'}</button>`
        : `${st.nocam ? '' : '<button class="btn" id="bCam">Turn on the camera</button>'}<label class="btn ${st.nocam ? '' : 'alt'} up2">${touch ? (st.shots.length ? `Take photo ${st.shots.length + 1} of ${need()}` : 'Use the phone camera') : 'Choose photos'}<input type="file" id="bFile" accept="image/*" ${touch ? 'capture="user"' : 'multiple'}></label>${touch ? '<label class="btn alt up2">Pick from gallery<input type="file" id="bPick" accept="image/*" multiple></label>' : ''}`;
    $('bSay').textContent = done
      ? 'Here it is. Download it, or try another frame first.'
      : st.stream
        ? 'The camera is on. Get ready.'
        : st.nocam ||
          (touch
            ? `${need() > 1 ? 'Four photos' : 'One photo'}, one frame, no rules.`
            : 'Take new photos, or choose some you already have.');
    const q = (i) => $(i);
    if (q('bCam')) {
      q('bCam').onclick = cam1;
    }
    if (q('bShoot')) {
      q('bShoot').onclick = shoot;
    }
    if (q('bAgain')) {
      q('bAgain').onclick = () => {
        st.shots = [];
        st.stamp = Math.random();
        view();
        draw();
        go();
      };
    }
    if (q('bSave')) {
      q('bSave').onclick = () => downloadPhoto(draw());
    }
    for (const i of ['bFile', 'bPick']) {
      if (q(i)) {
        q(i).onchange = (e) => files(e.target.files);
      }
    }
  };
  const view = () => {
    const on = st.stream && st.shots.length < need();
    v.hidden = !on;
    $('bOut').hidden = !!on;
  };
  async function cam1() {
    $('bSay').textContent = 'Asking for the camera…';
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw 0;
      }
      const s = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: {
            ideal: 1280,
          },
          height: {
            ideal: 960,
          },
        },
        audio: false,
      });
      if (st.gone) {
        s.getTracks().forEach((t) => t.stop());
        return;
      }
      st.stream = s;
      v.srcObject = s;
      await v.play().catch(() => {});
    } catch {
      if (st.gone) {
        return;
      }
      st.nocam = 'The live camera is not available here. You can still use photos.';
    }
    view();
    go();
  }
  const wait = (n) => new Promise((r) => setTimeout(r, n));
  async function shoot() {
    if (st.run) {
      return;
    }
    st.run = true;
    go();
    st.shots = [];
    while (st.shots.length < need()) {
      for (const n of [3, 2, 1]) {
        if (st.gone) {
          return;
        }
        $('bCount').textContent = n;
        playTone(660, 660, 0.12, 0.12);
        await wait(800);
      }
      if (st.gone) {
        return;
      }
      $('bCount').textContent = '';
      const w = v.videoWidth || 640;
      const h = v.videoHeight || 480;
      const [c, g] = makeCanvas(w, h);
      g.translate(w, 0);
      g.scale(-1, 1);
      g.drawImage(v, 0, 0, w, h);
      st.shots.push(c);
      st.stamp = Math.random();
      playNoise(0.12, 4000, 1500, 0.3);
      $('bFlash').className = '';
      void $('bFlash').offsetWidth;
      $('bFlash').className = 'go';
      await wait(650);
    }
    st.run = false;
    print();
  }
  async function files(l) {
    for (const f of [...l].slice(0, need() - st.shots.length)) {
      const u = URL.createObjectURL(f);
      try {
        const i = await loadImage(u);
        const k = Math.min(1, 1280 / Math.max(i.width, i.height));
        const [c, g] = makeCanvas((i.width * k) | 0, (i.height * k) | 0);
        g.drawImage(i, 0, 0, c.width, c.height);
        st.shots.push(c);
        st.stamp = Math.random();
      } catch {
        $('bSay').textContent = 'That file does not open as a photo.';
      }
      URL.revokeObjectURL(u);
    }
    if (st.gone) {
      return;
    }
    if (!matchMedia('(pointer:coarse)').matches || l.length > 1) {
      while (st.shots.length && st.shots.length < need()) {
        st.shots.push(st.shots[st.shots.length % Math.max(1, l.length)]);
      }
    }
    if (st.shots.length >= need()) {
      print();
    } else {
      view();
      draw();
      go();
    }
  }
  p.querySelector('.opts').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || st.run) {
      return;
    }
    if (b.dataset.fr) {
      st.f = +b.dataset.fr;
    } else if (b.dataset.v) {
      st[b.parentNode.dataset.g] = b.dataset.v;
      view();
    } else {
      return;
    }
    draw();
    go();
  });
  $('bCap').oninput = () => {
    st.cap = $('bCap').value || ' ';
    draw();
  };
  view();
  draw();
  go();
}
export const frameThumbs = {};
export function frameThumbnail(i) {
  return (frameThumbs[i] ||= (() => {
    const c = composePhoto(sampleFaces(i).slice(0, 1), FRAMES[i], 'single', 'Hello');
    const [o, g] = makeCanvas(150, 170);
    g.drawImage(c, 0, 0, 150, 170);
    return canvasToURL(o);
  })());
}

export async function downloadPhoto(c) {
  const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.92));
  const name = 'museum-photo.jpg';
  const u = URL.createObjectURL(b);
  const a = document.createElement('a');
  a.href = u;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 9000);
  $('bSay').textContent = 'Downloaded. Come again!';
}
