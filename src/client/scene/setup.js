// Creates the renderer, the lights and the shared materials.

import * as THREE from 'three';
import { state } from '../state.js';
import { PALETTES } from '../config/palettes.js';
import { fillRect, makeCanvas } from '../lib/canvas.js';
import { $ } from '../lib/dom.js';
import { canvasTexture, materials, standardMaterial } from './kit.js';

export function initScene() {
  state.renderer = new THREE.WebGLRenderer({
    canvas: $('view'),
    antialias: true,
    powerPreference: 'high-performance',
  });
  state.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  state.renderer.shadowMap.enabled = true;
  state.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  state.renderer.shadowMap.autoUpdate = false;
  state.renderer.toneMapping = THREE.ACESFilmicToneMapping;
  state.renderer.toneMappingExposure = 1.02;
  state.scene = new THREE.Scene();
  state.parentGroup = state.scene;
  state.camera = new THREE.PerspectiveCamera(62, 1, 0.05, 220);
  state.camera.rotation.order = 'YXZ';
  state.scene.add(state.camera);
  const env = new THREE.Scene();
  env.background = new THREE.Color('#a08a7c');
  const eb = new THREE.Mesh(
    new THREE.PlaneGeometry(6, 20),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(5, 4.5, 3.9),
      side: THREE.DoubleSide,
    }),
  );
  eb.position.y = 6;
  eb.rotation.x = Math.PI / 2;
  env.add(eb);
  state.scene.environment = new THREE.PMREMGenerator(state.renderer).fromScene(env, 0.03).texture;
  {
    const [c, g] = makeCanvas(256, 256);
    const r = g.createRadialGradient(128, 96, 8, 128, 128, 128);
    r.addColorStop(0, 'rgba(255,225,185,1)');
    r.addColorStop(0.45, 'rgba(255,205,155,.42)');
    r.addColorStop(1, 'rgba(255,190,140,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 256, 256);
    state.glowTexture = canvasTexture(c);
  }
  {
    const [c, g] = makeCanvas(4, 256);
    const l = g.createLinearGradient(0, 256, 0, 0);
    l.addColorStop(0, 'rgba(45,12,8,.6)');
    l.addColorStop(0.25, 'rgba(45,12,8,.2)');
    l.addColorStop(1, 'rgba(45,12,8,0)');
    g.fillStyle = l;
    g.fillRect(0, 0, 4, 256);
    state.shadeMaterial = new THREE.MeshBasicMaterial({
      map: canvasTexture(c),
      transparent: true,
      depthWrite: false,
      opacity: 0.75,
    });
  }
  {
    const [c, g] = makeCanvas(128, 128);
    const r = g.createRadialGradient(64, 64, 10, 64, 64, 64);
    r.addColorStop(0, 'rgba(30,8,5,.7)');
    r.addColorStop(1, 'rgba(30,8,5,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
    state.contactShadowMaterial = new THREE.MeshBasicMaterial({
      map: canvasTexture(c),
      transparent: true,
      depthWrite: false,
    });
  }
  {
    const [c, g] = makeCanvas(128, 128);
    for (let x = 0; x < 128; x++) {
      const l = g.createLinearGradient(0, 0, 0, 128);
      const e = Math.sin((Math.PI * x) / 127);
      l.addColorStop(0, `rgba(255,226,184,${0.9 * e})`);
      l.addColorStop(1, 'rgba(255,226,184,0)');
      g.fillStyle = l;
      g.fillRect(x, 0, 1, 128);
    }
    state.beamMaterial = new THREE.MeshBasicMaterial({
      map: canvasTexture(c),
      transparent: true,
      opacity: 0.085,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
  }
  materials.floor = standardMaterial('#fff', 0.36, 0, 0.5);
  materials.stone = standardMaterial('#fff', 0.9, 0, 0.3);
  materials.wood = standardMaterial('#fff', 0.5, 0, 0.45);
  materials.metal = standardMaterial('#fff', 0.3, 1, 1.1);
  materials.cloth = standardMaterial('#fff', 1, 0, 0.2);
  materials.cloth2 = standardMaterial('#fff', 1, 0, 0.2);
  materials.paper = standardMaterial('#f3e8d8', 1);
  materials.black = standardMaterial('#241615', 0.4, 0, 0.5);
  materials.leaf = standardMaterial('#66724a', 0.8, 0, 0.3, {
    side: THREE.DoubleSide,
  });
  materials.hedge = standardMaterial('#4f5d3b', 1);
  materials.pot = standardMaterial('#d9b9a4', 0.9);
  materials.niche = standardMaterial('#f0cfae', 1, 0, 0.3, {
    emissive: '#d98a55',
    emissiveIntensity: 0.12,
  });
  materials.sky = new THREE.MeshBasicMaterial({
    color: '#fff4e2',
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  materials.lamp = new THREE.MeshBasicMaterial({
    color: '#ffe3bd',
    toneMapped: false,
  });
  /* chevron parquet and stone paving, drawn in grey and tinted by the palette */
  {
    const [c, g] = makeCanvas(1024, 1024);
    const [b, h] = makeCanvas(1024, 1024);
    let sd = 3;
    const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    fillRect(h, '#fff', 0, 0, 1024, 1024);
    for (let k = 0; k < 4; k++) {
      const seed = [];
      for (let i = 0; i < 8; i++) {
        seed.push([rnd(), rnd()]);
      }
      for (let i = -3; i < 9; i++) {
        const x = k * 256;
        const y = i * 128;
        const s = (k % 2 ? -1 : 1) * 160;
        const q = seed[(i + 8) % 8];
        const v = (205 + q[0] * 50) | 0;
        const a = y + (k % 2 ? 160 : 0);
        g.save();
        g.beginPath();
        g.moveTo(x, a);
        g.lineTo(x + 256, a + s);
        g.lineTo(x + 256, a + s + 128);
        g.lineTo(x, a + 128);
        g.closePath();
        g.fillStyle = `rgb(${v},${v - 4},${v - 9})`;
        g.fill();
        g.clip();
        g.globalAlpha = 0.09;
        g.strokeStyle = '#3a1c10';
        for (let j = 0; j < 11; j++) {
          const o = j * 12 + q[1] * 9;
          g.lineWidth = 1 + ((j * 7) % 3);
          g.beginPath();
          g.moveTo(x, a + o);
          g.lineTo(x + 256, a + s + o);
          g.stroke();
        }
        g.globalAlpha = 0.5;
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(x, a);
        g.lineTo(x + 256, a + s);
        g.stroke();
        g.restore();
        h.strokeStyle = '#555';
        h.lineWidth = 4;
        h.beginPath();
        h.moveTo(x, a);
        h.lineTo(x + 256, a + s);
        h.stroke();
      }
      fillRect(g, 'rgba(50,25,15,.4)', k * 256, 0, 2, 1024);
    }
    const t = canvasTexture(c);
    const u = new THREE.CanvasTexture(b);
    for (const q of [t, u]) {
      q.wrapS = q.wrapT = THREE.RepeatWrapping;
    }
    materials.floor.map = t;
    materials.floor.bumpMap = u;
    materials.floor.bumpScale = 0.6;
    const [d, e] = makeCanvas(1024, 1024);
    fillRect(e, '#8a7f76', 0, 0, 1024, 1024);
    for (let r = 0; r < 4; r++) {
      for (let q = -1; q < 3; q++) {
        const v = (214 + rnd() * 38) | 0;
        fillRect(e, `rgb(${v},${v - 3},${v - 8})`, q * 512 + (r % 2) * 256 + 4, r * 256 + 4, 504, 248, 6);
      }
    }
    for (let i = 0; i < 2600; i++) {
      e.fillStyle = `rgba(90,60,45,${rnd() * 0.09})`;
      e.fillRect(rnd() * 1024, rnd() * 1024, 3, 3);
    }
    const st = canvasTexture(d);
    st.wrapS = st.wrapT = THREE.RepeatWrapping;
    materials.stone.map = st;
  }
  {
    const [c, g] = makeCanvas(8, 512);
    const l = g.createLinearGradient(0, 0, 0, 512);
    l.addColorStop(0, '#8fb0c4');
    l.addColorStop(0.32, '#d9d6cb');
    l.addColorStop(0.5, '#f6d2ae');
    l.addColorStop(1, '#d9a584');
    g.fillStyle = l;
    g.fillRect(0, 0, 8, 512);
    state.sky = new THREE.Mesh(
      new THREE.SphereGeometry(150, 24, 24),
      new THREE.MeshBasicMaterial({
        map: canvasTexture(c),
        side: THREE.BackSide,
        toneMapped: false,
        fog: false,
      }),
    );
    state.scene.add(state.sky);
  }
  state.ambientLight = new THREE.HemisphereLight('#fff6ee', '#d9bba6', 2.5);
  state.scene.add(state.ambientLight);
  state.sunLight = new THREE.DirectionalLight('#ffdcb4', 3.2);
  state.sunLight.castShadow = true;
  const q = Math.min(
    state.renderer.capabilities.maxTextureSize,
    matchMedia('(pointer:coarse)').matches ? 2048 : 4096,
  );
  state.sunLight.shadow.mapSize.set(q, q);
  state.sunLight.shadow.bias = -0.0004;
  state.sunLight.shadow.normalBias = 0.03;
  state.sunLight.shadow.radius = 3;
  state.scene.add(state.sunLight, state.sunLight.target);
  state.lampPool = [0, 1].map(() => {
    const l = new THREE.PointLight('#ffc48c', 0, 12, 1.7);
    state.scene.add(l);
    return l;
  });
  state.floorRing = new THREE.Mesh(
    new THREE.RingGeometry(0.2, 0.25, 40),
    new THREE.MeshBasicMaterial({
      color: '#fff3e2',
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    }),
  );
  state.floorRing.rotation.x = -Math.PI / 2;
  state.floorRing.visible = false;
  state.scene.add(state.floorRing);
}

export function applyPalette() {
  const p = PALETTES[state.content.palette] || PALETTES.oxblood;
  for (const [n, v] of Object.entries(p.ui)) {
    document.documentElement.style.setProperty('--' + n, v);
  }
  if (!state.scene) {
    return;
  }
  for (const n of ['floor', 'stone', 'wood', 'metal']) {
    materials[n].color.set(p[n]);
  }
  materials.cloth.color.set(p.accent).lerp(new THREE.Color('#a03a34'), 0.35);
  materials.cloth2.color.set('#dcb79c');
  state.ambientLight.intensity = 2.5 * p.amb;
  state.framesToDraw = 4;
}
