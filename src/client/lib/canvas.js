// Helpers for drawing on a 2D canvas (signs, labels, posters, photo frames).

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

export function fillRect(g, c, x, y, w, h, r = 0) {
  g.fillStyle = c;
  g.beginPath();
  if (r) {
    g.roundRect(x, y, w, h, r);
  } else {
    g.rect(x, y, w, h);
  }
  g.fill();
}

export function fillCircle(g, c, x, y, r) {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fill();
}

export function drawText(g, s, x, y, z, c, a = 'left', f = 'Marcellus,Georgia,serif', mw) {
  g.fillStyle = c;
  g.textAlign = a;
  g.textBaseline = 'alphabetic';
  g.font = z + 'px ' + f;
  while (mw && g.measureText(s).width > mw && z > 10) {
    z -= 2;
    g.font = z + 'px ' + f;
  }
  g.fillText(s, x, y);
}
export const SANS_FONT = 'Figtree,system-ui,sans-serif';
export function loadImage(u) {
  return new Promise((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = no;
    i.src = u;
  });
}

export function canvasToURL(c) {
  return c.toDataURL('image/jpeg', 0.85);
}

export function cropToURL(c, x, y, k) {
  const [o, g] = makeCanvas(480, 360);
  g.drawImage(c, x * c.width, y * c.height, c.width * k, c.width * k * 0.75, 0, 0, 480, 360);
  return canvasToURL(o);
}
