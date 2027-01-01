// Turns a piece into a picture: an uploaded photo, a sample drawing or a fan of covers for a bundle.

import { markText, signPicture } from '../features/guard.js';
import { bundleItems } from '../features/shop.js';
import { ART, drawPoster } from './artwork.js';
import { canvasToURL, fillCircle, fillRect, loadImage, makeCanvas } from '../lib/canvas.js';

export const sampleArtURLs = {};
export function imageURL(i) {
  return /^art:\w+$/.test(i)
    ? ART[i.slice(4)]
      ? (sampleArtURLs[i] ||= (() => {
          const [c, g] = makeCanvas(1200, 900);
          ART[i.slice(4)](g);
          return c.toDataURL('image/jpeg', 0.88);
        })())
      : ''
    : /^[\w-]{8,64}$/.test(i)
      ? '/media/' + i
      : /^data:image\/(jpeg|png|webp);base64,/.test(i)
        ? i
        : '';
}
export const pictureCache = new Map();
export function picture(it) {
  const obj = it.type === 'object';
  const bun = obj && !it.image ? bundleItems(it).slice(0, 3) : [];
  const key = [
    it.id,
    it.type,
    it.image,
    it.art,
    it.image ? markText() : '',
    it.image || it.art ? '' : it.title,
    ...bun.map((b) => b.id + b.image + b.art),
  ].join('|');
  if (pictureCache.has(key)) {
    return pictureCache.get(key);
  }
  const p = {
    a: obj ? 5 / 7 : 4 / 3,
  };
  const draw = (w, h) => {
    const [c, g] = makeCanvas(w, h);
    p.c = c;
    return g;
  };
  const g = obj ? draw(800, 1120) : draw(1200, 900);
  if ((!it.image || !imageURL(it.image)) && ART[it.art]) {
    ART[it.art](g);
  } else {
    drawPoster(g, p.c.width, p.c.height, it);
  }
  p.ready =
    it.image && imageURL(it.image)
      ? loadImage(imageURL(it.image))
          .then((i) => {
            if (obj) {
              const c = p.c;
              const s = Math.max(c.width / i.width, c.height / i.height);
              const q = c.getContext('2d');
              q.fillStyle = '#fff';
              q.fillRect(0, 0, c.width, c.height);
              q.drawImage(
                i,
                (c.width - i.width * s) / 2,
                (c.height - i.height * s) / 2,
                i.width * s,
                i.height * s,
              );
              signPicture(q, c.width, c.height);
            } else {
              const s = Math.min(1, 1280 / Math.max(i.width, i.height));
              p.a = i.width / i.height;
              const q = draw(Math.round(i.width * s), Math.round(i.height * s));
              q.drawImage(i, 0, 0, p.c.width, p.c.height);
              signPicture(q, p.c.width, p.c.height);
            }
          })
          .catch(() => {})
      : null;
  if (bun.length) {
    const q = bun.map(picture);
    const fan = () => {
      const g = p.c.getContext('2d');
      fillRect(g, '#ecd3bd', 0, 0, 800, 1120);
      fillCircle(g, '#e0b394', 400, 600, 330);
      q.forEach((x, i) => {
        const k = i - (q.length - 1) / 2;
        g.save();
        g.translate(400 + k * 175, 590 + Math.abs(k) * 24);
        g.rotate(k * 0.16);
        fillRect(g, 'rgba(43,22,20,.28)', -198, -276, 420, 588, 6);
        g.drawImage(x.c, -210, -294, 420, 588);
        g.restore();
      });
    };
    fan();
    const w = q.map((x) => x.ready).filter(Boolean);
    if (w.length) {
      p.ready = Promise.all(w).then(fan);
    }
  }
  p.key = key;
  pictureCache.set(key, p);
  return p;
}

export function thumbnail(it) {
  return imageURL(it.image) || canvasToURL(picture(it).c);
}
