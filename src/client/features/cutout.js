// Cuts a person out of a photo, on the visitor's own device. The photo is not sent anywhere.
// The tool behind it (about 6 MB) is only fetched when somebody chooses a background.

import { makeCanvas } from '../lib/canvas.js';
import { paintBackdrop } from './backdrops.js';

const FOLDER = '/cutout/';
let ready;
let deliver;

function loadScript(src) {
  return new Promise((done, fail) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = done;
    s.onerror = () => fail(new Error('Could not load ' + src));
    document.head.append(s);
  });
}

function prepare() {
  ready ||= (async () => {
    await loadScript(FOLDER + 'selfie_segmentation.js');
    const tool = new window.SelfieSegmentation({ locateFile: (file) => FOLDER + file });
    tool.setOptions({ modelSelection: 0, selfieMode: false });
    tool.onResults((result) => deliver?.(result.segmentationMask));
    await tool.initialize();
    return tool;
  })();
  ready.catch(() => (ready = null));
  return ready;
}

const cutouts = new WeakMap();
let queue = Promise.resolve();

/** The person alone, on a transparent canvas. `found` tells whether there was anybody. */
export function cutOut(shot) {
  if (!cutouts.has(shot)) {
    const job = queue.then(async () => {
      const tool = await prepare();
      const { width: w, height: h } = shot;
      const [c, g] = makeCanvas(w, h);
      await new Promise((done, fail) => {
        const timer = setTimeout(() => fail(new Error('The cut-out took too long')), 30000);
        deliver = (mask) => {
          clearTimeout(timer);
          g.drawImage(mask, 0, 0, w, h);
          done();
        };
        tool.send({ image: shot }).catch(fail);
      });
      deliver = null;
      const mask = g.getImageData(0, 0, w, h);
      let seen = 0;
      for (let i = 3; i < mask.data.length; i += 4) {
        // a firmer edge, so that no halo of the old background is left
        const t = Math.max(0, Math.min(1, (mask.data[i] / 255 - 0.4) / 0.42));
        const a = t * t * (3 - 2 * t);
        mask.data[i] = a * 255;
        seen += a;
      }
      g.putImageData(mask, 0, 0);
      g.globalCompositeOperation = 'source-in';
      g.drawImage(shot, 0, 0);
      c.found = seen / (w * h) > 0.015;
      return c;
    });
    queue = job.catch(() => {});
    cutouts.set(shot, job);
    job.catch(() => cutouts.delete(shot));
  }
  return cutouts.get(shot);
}

function blurred(shot) {
  // shrinking and growing a photo a few times blurs it in every browser
  let from = shot;
  for (const n of [8, 24, 12]) {
    const [c, g] = makeCanvas(
      Math.max(8, Math.round(shot.width / n)),
      Math.max(8, Math.round(shot.height / n)),
    );
    g.imageSmoothingQuality = 'high';
    g.drawImage(from, 0, 0, c.width, c.height);
    from = c;
  }
  return from;
}

/** The same photo with another background. A photo without a person stays as it is. */
export async function changeBackground(shot, backdrop) {
  const person = await cutOut(shot);
  if (!person.found) {
    return shot;
  }
  const [c, g] = makeCanvas(shot.width, shot.height);
  g.imageSmoothingQuality = 'high';
  g.drawImage(
    backdrop === 'blur' ? blurred(shot) : paintBackdrop(backdrop, c.width, c.height),
    0,
    0,
    c.width,
    c.height,
  );
  g.drawImage(person, 0, 0);
  c.changed = true;
  return c;
}
