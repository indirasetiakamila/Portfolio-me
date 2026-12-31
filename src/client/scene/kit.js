// Building blocks for the 3D rooms: boxes, cylinders, cushions, glows, shadows, arches.

import * as THREE from 'three';
import { state } from '../state.js';
import { DOOR_HALF_WIDTH, DOOR_RISE, DOOR_SPRING } from './constants.js';

export let materials = {};
export function standardMaterial(c, r = 0.9, m = 0, e = 0.3, o = {}) {
  return new THREE.MeshStandardMaterial({
    color: c,
    roughness: r,
    metalness: m,
    envMapIntensity: e,
    ...o,
  });
}

export function wallMaterial(c, ds) {
  const k = c + (ds ? 'd' : '');
  return (
    materials[k] ||
    (materials[k] = standardMaterial(
      c,
      0.93,
      0,
      0.28,
      ds
        ? {
            side: THREE.DoubleSide,
          }
        : {},
    ))
  );
}

export function addMesh(geo, mat, x = 0, y = 0, z = 0, s = 3) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = !!(s & 1);
  m.receiveShadow = !!(s & 2);
  state.parentGroup.add(m);
  return m;
}

export function addBox(w, h, d, mat, x, y, z, s) {
  return addMesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, s);
}

export function addCylinder(a, b, h, mat, x, y, z, s, n = 40) {
  return addMesh(new THREE.CylinderGeometry(a, b, h, n), mat, x, y, z, s);
}

export function addGroup(g, f) {
  const o = state.parentGroup;
  o.add(g);
  state.parentGroup = g;
  f();
  state.parentGroup = o;
  return g;
}

export function makeGroup(x, y, z, ry = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  return g;
}
/* cushion: a box with rounded edges */
export function addCushion(w, h, d, mat, x, y, z, b = 0.05) {
  const s = new THREE.Shape();
  const a = w / 2 - b;
  const c = d / 2 - b;
  const r = Math.min(a, c, 0.1);
  s.moveTo(-a + r, -c);
  s.lineTo(a - r, -c);
  s.quadraticCurveTo(a, -c, a, -c + r);
  s.lineTo(a, c - r);
  s.quadraticCurveTo(a, c, a - r, c);
  s.lineTo(-a + r, c);
  s.quadraticCurveTo(-a, c, -a, c - r);
  s.lineTo(-a, -c + r);
  s.quadraticCurveTo(-a, -c, -a + r, -c);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: Math.max(0.01, h - 2 * b),
    bevelSize: b,
    bevelThickness: b,
    bevelSegments: 4,
    curveSegments: 5,
  });
  g.rotateX(-Math.PI / 2);
  g.translate(0, b - h / 2, 0);
  return addMesh(g, mat, x, y, z);
}

export function canvasTexture(c, o) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  o?.push(t);
  return t;
}

export function addGlow(w, h, o, x, y, z) {
  const m = addMesh(
    new THREE.PlaneGeometry(w, h),
    materials['g' + o] ||
      (materials['g' + o] = new THREE.MeshBasicMaterial({
        map: state.glowTexture,
        transparent: true,
        opacity: o,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      })),
    x,
    y,
    z,
    0,
  );
  return m;
}

export function addShade(w, h, x, y, z, rx, ry, rz) {
  const m = addMesh(new THREE.PlaneGeometry(w, h), state.shadeMaterial, x, y, z, 0);
  m.rotation.set(rx, ry, rz, 'YXZ');
  return m;
}

export function addContactShadow(w, d, x, z) {
  addMesh(new THREE.PlaneGeometry(w, d), state.contactShadowMaterial, x, 0.012, z, 0).rotation.x =
    -Math.PI / 2;
}

export function extrude(s, d) {
  return new THREE.ExtrudeGeometry(s, {
    depth: d,
    bevelEnabled: false,
    curveSegments: 40,
  });
}

export function archPath(w = DOOR_HALF_WIDTH, sp = DOOR_SPRING, h = DOOR_RISE, P = THREE.Path) {
  const p = new P();
  p.moveTo(-w, 0);
  p.lineTo(w, 0);
  p.lineTo(w, sp);
  p.absellipse(0, sp, w, h, 0, Math.PI, false);
  p.lineTo(-w, 0);
  return p;
}

export function wallProfile(W, H, ry) {
  const s = new THREE.Shape();
  s.moveTo(-W, 0);
  s.lineTo(W, 0);
  s.lineTo(W, H);
  if (ry) {
    s.absellipse(0, H, W, ry, 0, Math.PI, false);
  } else {
    s.lineTo(-W, H);
  }
  s.lineTo(-W, 0);
  return s;
}

export function addArchTrim(z, w = DOOR_HALF_WIDTH + 0.03, sp = DOOR_SPRING, h = DOOR_RISE + 0.03) {
  const p = [new THREE.Vector3(-w, 0, 0), new THREE.Vector3(-w, sp * 0.5, 0)];
  for (let i = 0; i <= 24; i++) {
    const a = Math.PI - (Math.PI * i) / 24;
    p.push(new THREE.Vector3(Math.cos(a) * w, sp + Math.sin(a) * h, 0));
  }
  p.push(new THREE.Vector3(w, sp * 0.5, 0), new THREE.Vector3(w, 0, 0));
  addMesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, false, 'centripetal'), 70, 0.035, 8),
    materials.metal,
    0,
    0,
    z,
    0,
  );
}

export function buildInto(g, f) {
  const o = state.parentGroup;
  state.parentGroup = g;
  f();
  state.parentGroup = o;
}
