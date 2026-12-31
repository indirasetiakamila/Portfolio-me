// What is on show: framed pictures, books, screens, boxes and bundles on stands.

import * as THREE from 'three';
import { state } from '../state.js';
import { PALETTES } from '../config/palettes.js';
import { hasStory } from '../editor/blocks.js';
import { bundleItems } from '../features/shop.js';
import { picture, pictureCache } from '../images/pictures.js';
import { SANS_FONT, drawText, fillRect, makeCanvas } from '../lib/canvas.js';
import {
  addBox,
  addContactShadow,
  addCylinder,
  addGlow,
  addGroup,
  addMesh,
  archPath,
  canvasTexture,
  makeGroup,
  materials,
  standardMaterial,
  wallMaterial,
} from './kit.js';

export function makeLabel(d, w, o) {
  const [c, g] = makeCanvas(640, 300);
  fillRect(g, '#f8efe4', 0, 0, 640, 300, 10);
  drawText(g, d.title, 40, 120, 76, '#2b1614', 'left', undefined, 560);
  const a = d.price || d.kind;
  const b = d.price ? d.kind : d.year;
  if (a) {
    drawText(g, a, 40, 190, 40, d.price ? '#7a2a2c' : '#6d4f48', 'left', SANS_FONT, 560);
  }
  if (b) {
    drawText(g, b, 40, 246, 36, '#6d4f48', 'left', SANS_FONT, 560);
  }
  return new THREE.Mesh(
    new THREE.PlaneGeometry(w, (w * 300) / 640),
    new THREE.MeshBasicMaterial({
      map: canvasTexture(c, o),
      color: '#efe6dc',
    }),
  );
}
/* textures load when a room comes near and are freed when it is far */
export function lazyTexture(room, d, apply) {
  let t = null;
  let on = false;
  room.lazy.push({
    load() {
      if (on) {
        return;
      }
      on = true;
      const p = picture(d);
      const put = () => {
        if (!on) {
          return;
        }
        t?.dispose();
        t = canvasTexture(p.c);
        apply(t, p);
        state.framesToDraw = 4;
      };
      put();
      p.ready?.then(put);
    },
    free() {
      on = false;
      t?.dispose();
      t = null;
      apply(null);
      pictureCache.delete(picture(d).key);
    },
  });
}

export function registerStop(g, st) {
  const i = state.stops.push(st) - 1;
  g.traverse((o) => {
    if (o.isMesh) {
      o.userData = {
        i,
      };
      state.clickable.push(o);
    }
  });
}

export function backMaterial(room, d) {
  const [c, g] = makeCanvas(512, 384);
  fillRect(g, '#f3e6d3', 0, 0, 512, 384);
  fillRect(g, '#e6d3ba', 0, 0, 512, 10);
  fillRect(g, '#e6d3ba', 0, 374, 512, 10);
  drawText(g, d.title, 40, 74, 40, '#5b1a1e', 'left', undefined, 430);
  g.fillStyle = '#b79c88';
  if (hasStory(d)) {
    for (let i = 0; i < 8; i++) {
      g.fillRect(40, 112 + i * 30, i % 4 === 3 ? 250 : 420 - ((i * 37) % 60), 4);
    }
  }
  return new THREE.MeshBasicMaterial({
    map: canvasTexture(c, room.tex),
  });
}

export function addFrame(room, d, s) {
  const g = makeGroup(s.x, s.y || 1.82, s.z, s.ry);
  addGroup(g, () => {
    const st = {
      d,
      r: room.i,
      x: s.x,
      z: s.z,
      ry: s.ry,
      y: s.y || 1.82,
      max: s.max,
      w: 2.1,
      h: 1.6,
    };
    addGlow(4, 4, 0.3, 0, 0.25, 0.02);
    let f;
    let m;
    let p;
    let bk;
    const pm = new THREE.MeshBasicMaterial({
      toneMapped: false,
      color: '#f4eee8',
    });
    const fl = (st.flip = addGroup(new THREE.Group(), () => {
      f = addBox(1, 1, 0.09, materials.wood, 0, 0, 0);
      m = addBox(1, 1, 0.02, materials.paper, 0, 0, 0.046, 2);
      p = addMesh(new THREE.PlaneGeometry(1, 1), pm, 0, 0, 0.062, 0);
      bk = addMesh(new THREE.PlaneGeometry(1, 1), backMaterial(room, d), 0, 0, -0.047, 0);
      bk.rotation.y = Math.PI;
    }));
    fl.position.z = 0.05;
    const l1 = addBox(0.9, 0.045, 0.06, materials.metal, 0, 1.16, 0.26, 0);
    const l2 = addBox(0.03, 0.03, 0.26, materials.metal, 0, 1.16, 0.13, 0);
    const l = makeLabel(d, 0.42, room.tex);
    state.parentGroup.add(l);
    const size = (a) => {
      const w = Math.min(2.04, 1.56 * a);
      const h = w / a;
      f.scale.set(w + 0.38, h + 0.34, 1);
      m.scale.set(w + 0.28, h + 0.24, 1);
      p.scale.set(w, h, 1);
      bk.scale.set(w + 0.26, h + 0.22, 1);
      l1.position.y = l2.position.y = h / 2 + 0.4;
      l.position.set(w / 2 + 0.48, -Math.min(h / 2 - 0.12, 0.62), 0.025);
      st.w = w + 0.4;
      st.h = h + 0.8;
    };
    size(4 / 3);
    lazyTexture(room, d, (t, q) => {
      pm.map = t;
      pm.needsUpdate = true;
      if (q) {
        size(q.a);
      }
    });
    registerStop(g, st);
  });
}

export function makeObject(room, d, k) {
  const bl = d.image ? [] : bundleItems(d).slice(0, 3);
  if (d.form === 'bundle' && bl.length) {
    return addGroup(new THREE.Group(), () =>
      bl.forEach((b, i) => {
        const n = i - (bl.length - 1) / 2;
        const t = makeObject(
          room,
          {
            ...b,
            form: b.form === 'tablet' ? 'tablet' : 'book',
          },
          k * 0.86,
        );
        t.position.set(n * 0.27 * k, 0, (1 - Math.abs(n)) * 0.1 * k + n * 0.03);
        t.rotation.y = -n * 0.32;
        state.parentGroup.add(t);
      }),
    );
  }
  const g = new THREE.Group();
  const w = 0.5 * k;
  const h = 0.7 * k;
  addGroup(g, () => {
    if (d.form === 'tablet') {
      addBox(w + 0.05 * k, h + 0.05 * k, 0.03 * k, materials.black, 0, h / 2 + 0.025 * k, 0);
      const m = new THREE.MeshBasicMaterial({
        toneMapped: false,
      });
      addMesh(new THREE.PlaneGeometry(w, h), m, 0, h / 2 + 0.025 * k, 0.017 * k, 0);
      g.rotation.x = -0.12;
      addBox(0.1 * k, h * 0.6, 0.012, materials.metal, 0, h * 0.28, -0.1 * k, 1).rotation.x = 0.3;
      lazyTexture(room, d, (t) => {
        m.map = t;
        m.needsUpdate = true;
      });
    } else {
      const face = standardMaterial('#fff', 0.55, 0, 0.5, {
        emissive: '#ffffff',
        emissiveIntensity: 0.22,
      });
      const cov = standardMaterial('#7a2a2c', 0.6);
      const bx = d.form === 'box';
      const D = (bx ? 0.3 : 0.085) * k;
      lazyTexture(room, d, (t, q) => {
        face.map = face.emissiveMap = t;
        face.needsUpdate = true;
        if (q) {
          const p = q.c.getContext('2d').getImageData(4, q.c.height - 6, 1, 1).data;
          cov.color.setStyle(`rgb(${p[0]},${p[1]},${p[2]})`);
        }
      });
      if (bx) {
        addMesh(new THREE.BoxGeometry(w, h, D), [cov, cov, cov, cov, face, cov], 0, h / 2, 0);
      } else {
        addBox(w - 0.02 * k, h - 0.03 * k, D - 0.012 * k, materials.paper, -0.004, h / 2, 0, 1);
        addMesh(new THREE.BoxGeometry(w, h, 0.008 * k), [cov, cov, cov, cov, face, cov], 0, h / 2, D / 2);
        addBox(w, h, 0.008 * k, cov, 0, h / 2, -D / 2);
        addBox(0.01 * k, h, D, cov, -w / 2, h / 2, 0);
      }
    }
  });
  return g;
}

export function addStand(room, d, s) {
  const nx = Math.sin(s.ry);
  const nz = Math.cos(s.ry);
  if (s.hero) {
    const g = makeGroup(s.x, 0, s.z);
    addGroup(g, () => {
      addCylinder(0.62, 0.66, 0.86, wallMaterial(PALETTES[state.content.palette].vault), 0, 0.43, 0, 3, 48);
      addCylinder(0.67, 0.67, 0.05, materials.metal, 0, 0.88, 0, 3, 48);
      const t = makeObject(room, d, 1.5);
      t.position.y = 0.905;
      room.spin.push(t);
      const l = makeLabel(d, 0.5, room.tex);
      l.position.set(0, 0.55, 0.68);
      state.parentGroup.add(l);
      addContactShadow(2.3, 2.3, 0, 0);
      registerStop(g, {
        d,
        r: room.i,
        x: s.x,
        z: s.z,
        ry: 0,
        y: 1.3,
        stand: 1,
        max: s.max,
        w: 1.9,
        h: 1.9,
      });
    });
    room.solids.push([s.x, s.z, 0.95, 0.95]);
    return;
  }
  const o = s.off || 0.42;
  const x = s.x + nx * o;
  const z = s.z + nz * o;
  const g = makeGroup(x, 0, z, s.ry);
  addGroup(g, () => {
    if (s.niche) {
      addMesh(
        new THREE.ShapeGeometry(new THREE.Shape(archPath(0.85, 1.95, 0.8).getPoints(30)), 30),
        materials.niche,
        0,
        0,
        -o + 0.02,
        0,
      );
      addGlow(1.7, 2.2, 0.24, 0, 1.7, -o + 0.03);
    } else {
      addGlow(2.6, 2.8, 0.2, 0, 1.6, -o + 0.03);
    }
    addBox(1.05, 0.94, 0.62, materials.wood, 0, 0.47, 0);
    addBox(1.11, 0.035, 0.68, materials.metal, 0, 0.955, 0);
    const t = makeObject(room, d, 1.05);
    t.position.set(0, 0.975, 0.02);
    if (d.form !== 'tablet' && d.form !== 'bundle') {
      t.rotation.y = 0.32;
    }
    const l = makeLabel(d, 0.42, room.tex);
    l.position.set(0, 0.62, 0.32);
    state.parentGroup.add(l);
    addContactShadow(1.9, 1.6, 0, 0);
    registerStop(g, {
      d,
      r: room.i,
      x,
      z,
      ry: s.ry,
      y: 1.28,
      stand: 1,
      max: s.max - o,
      w: 1.7,
      h: 1.5,
    });
  });
  room.solids.push([x, z, 0.85, 0.85]);
}

export function addPiece(room, d, s) {
  return d.type === 'object' ? addStand(room, d, s) : addFrame(room, d, s);
}
