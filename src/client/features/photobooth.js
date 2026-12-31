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
import { hasOwnerName, museumName } from '../lib/names.js';
import { openPopup } from '../ui/popup.js';
import { BACKDROPS, paintBackdrop } from './backdrops.js';
import { changeBackground } from './cutout.js';
import { FRAMES } from './frames.js';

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
    back: 'none',
    cap: (state.visitor
      ? `${state.visitor} at ${museumName()}`
      : hasOwnerName()
        ? `At ${museumName()}`
        : 'A day at the museum'
    ).slice(0, 34),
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
      )}</div><h3>Frame</h3><div class="frs">${FRAMES.map((f, i) => `<button data-fr="${i}" aria-label="${f.name}"><img src="${frameThumbnail(i)}" alt=""><span>${f.name}</span></button>`).join('')}</div><h3>Background</h3><div class="frs backs"><button data-back="none"><span class="asis">Keep mine</span></button><button data-back="blur"><span class="asis soft">Soft blur</span></button>${BACKDROPS.map((b) => `<button data-back="${b.id}" aria-label="${b.name}"><img src="${backdropThumbnail(b.id)}" alt=""><span>${b.name}</span></button>`).join('')}</div><h3>Colours</h3><div class="seg" data-g="filt">${Object.entries(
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
  let swapped = null; // the photos with the chosen background, once they are ready
  /** Cuts the visitor out of every photo and puts the chosen background behind. */
  const swapBackground = async () => {
    const back = st.back;
    const stamp = st.stamp;
    swapped = null;
    if (back === 'none' || st.shots.length < need()) {
      return;
    }
    const stage = p.querySelector('.stage');
    stage.classList.add('working');
    $('bSay').textContent = 'Putting the background behind you…';
    let note = '';
    try {
      const done = [];
      for (const s of st.shots) {
        done.push(await changeBackground(s, back));
      }
      if (st.gone || st.back !== back || st.stamp !== stamp) {
        return;
      }
      swapped = done;
      if (!done.some((c) => c.changed)) {
        note = 'I could not find a person in this photo, so the background stays as it was.';
      }
    } catch (error) {
      console.error(error);
      if (st.gone || st.back !== back || st.stamp !== stamp) {
        return;
      }
      st.back = 'none';
      note = 'The background could not be changed on this device. Your photo is still here.';
    }
    stage.classList.remove('working');
    st.version = Math.random();
    draw();
    go();
    if (note) {
      $('bSay').textContent = note;
    }
  };
  const draw = () => {
    const k = [st.filt, st.shots.length, st.stamp, st.version, st.back].join();
    if (k !== key) {
      key = k;
      const empty = st.back === 'none' || st.back === 'blur' ? [] : [paintBackdrop(st.back, 960, 720)];
      cooked = (st.shots.length ? swapped || st.shots : empty).map((s) => applyFilter(s, st.filt));
    }
    const c = composePhoto(cooked, FRAMES[st.f], st.shape, st.cap);
    const o = $('bOut');
    o.width = c.width;
    o.height = c.height;
    o.getContext('2d').drawImage(c, 0, 0);
    p.querySelectorAll('[data-g] button').forEach((b) =>
      b.setAttribute('aria-pressed', st[b.parentNode.dataset.g] === b.dataset.v),
    );
    p.querySelectorAll('[data-back]').forEach((b) =>
      b.setAttribute('aria-pressed', b.dataset.back === st.back),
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
    swapBackground();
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
        swapped = null;
        p.querySelector('.stage').classList.remove('working');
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
    swapped = null;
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
    } else if (b.dataset.back) {
      st.back = b.dataset.back;
      p.querySelector('.stage').classList.remove('working');
      swapped = null;
      draw();
      go();
      return swapBackground();
    } else if (b.dataset.v) {
      st[b.parentNode.dataset.g] = b.dataset.v;
      view();
      if (st.back !== 'none' && !swapped) {
        draw();
        go();
        return swapBackground();
      }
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
const backdropThumbs = {};
function backdropThumbnail(id) {
  return (backdropThumbs[id] ||= (() => {
    const [o, g] = makeCanvas(200, 150);
    g.drawImage(paintBackdrop(id, 400, 300), 0, 0, 200, 150);
    return canvasToURL(o);
  })());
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
