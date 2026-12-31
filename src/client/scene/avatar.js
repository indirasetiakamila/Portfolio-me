// The little people: how a visitor looks in the mirror and to others in the museum.
// A look is five small numbers, so it can be sent to other visitors and checked by the server.

import * as THREE from 'three';

export const SKINS = ['#f6d7bd', '#eac09b', '#d29f74', '#a8714a', '#6f4630'];
export const HAIR_COLORS = ['#2a1a16', '#55301f', '#8c5530', '#c99150', '#b0b0ac', '#a32b2b'];
export const CLOTHES = [
  '#7a2025',
  '#d98a5b',
  '#efe0cc',
  '#66724a',
  '#46525c',
  '#2b1f1e',
  '#e5a9a0',
  '#c49a3e',
];
export const HAIR_STYLES = ['Short', 'Long', 'Bun', 'Curly', 'Hijab', 'Cap'];
export const OUTFITS = ['Shirt and trousers', 'Long dress', 'Jacket'];

/** Name of each part of a look, with the number of choices. The server uses the same limits. */
export const LOOK_PARTS = {
  skin: SKINS.length,
  hair: HAIR_STYLES.length,
  hairColor: HAIR_COLORS.length,
  outfit: OUTFITS.length,
  color: CLOTHES.length,
};

export function randomLook() {
  return Object.fromEntries(
    Object.entries(LOOK_PARTS).map(([part, count]) => [part, Math.floor(Math.random() * count)]),
  );
}

const materialCache = new Map();
function material(color, roughness = 0.75) {
  const key = color + roughness;
  if (!materialCache.has(key)) {
    materialCache.set(
      key,
      new THREE.MeshStandardMaterial({ color, roughness, envMapIntensity: 0.35, side: THREE.DoubleSide }),
    );
  }
  return materialCache.get(key);
}

function mesh(parent, geometry, mat, x = 0, y = 0, z = 0, scale) {
  const m = new THREE.Mesh(geometry, mat);
  m.position.set(x, y, z);
  if (scale) {
    m.scale.set(...scale);
  }
  m.castShadow = true;
  parent.add(m);
  return m;
}

const lathe = (points, segments = 28) =>
  new THREE.LatheGeometry(
    points.map(([r, y]) => new THREE.Vector2(r, y)),
    segments,
  );
const capsule = (radius, length) => new THREE.CapsuleGeometry(radius, length, 6, 14);

function addFace(head, skin) {
  const dark = material('#2a1714', 0.4);
  for (const side of [-1, 1]) {
    mesh(head, new THREE.SphereGeometry(0.0165, 12, 10), dark, side * 0.054, 0.004, -0.146, [1, 1.35, 0.6]);
    mesh(
      head,
      new THREE.SphereGeometry(0.005, 8, 6),
      material('#ffffff', 0.3),
      side * 0.054 - 0.005,
      0.012,
      -0.157,
    );
    mesh(
      head,
      new THREE.CircleGeometry(0.021, 16),
      material('#e08f7c'),
      side * 0.083,
      -0.036,
      -0.1335,
    ).rotation.set(0, Math.PI + side * -0.55, 0);
    const brow = mesh(
      head,
      new THREE.CapsuleGeometry(0.0045, 0.028, 4, 8),
      dark,
      side * 0.055,
      0.043,
      -0.1455,
    );
    brow.rotation.set(0.1, 0, Math.PI / 2 - side * 0.14);
  }
  mesh(head, new THREE.SphereGeometry(0.014, 12, 10), skin, 0, -0.02, -0.158, [1, 0.9, 0.8]);
  const smile = mesh(
    head,
    new THREE.TorusGeometry(0.03, 0.0048, 8, 18, Math.PI * 0.8),
    material('#8a3a36'),
    0,
    -0.043,
    -0.1455,
  );
  smile.rotation.set(-0.22, 0, Math.PI * 1.1);
}

function addHair(head, style, color, cloth) {
  const cap = (mat, radius = 0.166, open = 0.56) => {
    const g = new THREE.SphereGeometry(radius, 34, 20, 0, Math.PI * 2, 0, Math.PI * open);
    const m = mesh(head, g, mat, 0, 0.012, 0.012, [1.02, 1.05, 1.03]);
    m.rotation.x = 0.42;
    return m;
  };
  const fringe = () => {
    for (const [x, turn, s] of [
      [-0.06, 0.5, 1],
      [0, 0.1, 1.05],
      [0.065, -0.45, 0.95],
    ]) {
      const f = mesh(head, new THREE.SphereGeometry(0.052, 16, 12), color, x, 0.098, -0.117, [
        1.15 * s,
        0.6,
        0.55,
      ]);
      f.rotation.set(-0.5, 0, turn);
    }
  };
  if (style === 0) {
    cap(color);
    fringe();
  } else if (style === 1) {
    cap(color, 0.169, 0.57);
    fringe();
    mesh(
      head,
      lathe([
        [0.02, -0.34],
        [0.12, -0.33],
        [0.155, -0.2],
        [0.166, 0],
        [0.12, 0.1],
      ]),
      color,
      0,
      0,
      0.05,
      [1.02, 1, 0.72],
    );
    for (const side of [-1, 1]) {
      mesh(head, capsule(0.034, 0.2), color, side * 0.143, -0.13, -0.035, [0.8, 1, 1.1]);
    }
  } else if (style === 2) {
    cap(color);
    fringe();
    mesh(head, new THREE.SphereGeometry(0.075, 22, 16), color, 0, 0.19, 0.045);
    mesh(head, new THREE.TorusGeometry(0.045, 0.012, 8, 22), cloth, 0, 0.14, 0.035).rotation.x =
      Math.PI / 2 - 0.2;
  } else if (style === 3) {
    cap(color, 0.158);
    for (let i = 0; i < 46; i++) {
      const a = i * 2.4;
      const t = (i + 0.5) / 46;
      const up = 1 - t * 1.25;
      const r = Math.sqrt(Math.max(0, 1 - up * up));
      const z = Math.sin(a) * r;
      if (z < -0.55 && up < 0.35) {
        continue;
      }
      mesh(
        head,
        new THREE.SphereGeometry(0.043 + (i % 3) * 0.006, 10, 8),
        color,
        Math.cos(a) * r * 0.158,
        0.03 + up * 0.152,
        0.015 + z * 0.155,
      );
    }
  } else if (style === 4) {
    // Hijab: a hood with an opening for the face, and a drape over the shoulders.
    const hood = new THREE.SphereGeometry(0.182, 40, 30);
    const p = hood.attributes.position;
    const keep = [];
    const at = new THREE.Vector3();
    const index = hood.index.array;
    const open = (i) => {
      at.fromBufferAttribute(p, i);
      return at.z < -0.075 && (at.x / 0.128) ** 2 + ((at.y + 0.006) / 0.148) ** 2 < 1;
    };
    for (let i = 0; i < index.length; i += 3) {
      if (!open(index[i]) && !open(index[i + 1]) && !open(index[i + 2])) {
        keep.push(index[i], index[i + 1], index[i + 2]);
      }
    }
    hood.setIndex(keep);
    mesh(head, hood, cloth, 0, 0.004, 0.008, [1, 1.06, 1.02]);
    const rim = mesh(
      head,
      new THREE.TorusGeometry(0.128, 0.0125, 10, 44),
      cloth,
      0,
      -0.002,
      -0.118,
      [1, 1.16, 1],
    );
    rim.rotation.x = 0.03;
    mesh(
      head,
      lathe(
        [
          [0.235, -0.39],
          [0.243, -0.36],
          [0.222, -0.27],
          [0.165, -0.2],
          [0.13, -0.13],
          [0.125, -0.07],
        ],
        36,
      ),
      cloth,
      0,
      0,
      0.012,
      [1, 1, 0.8],
    );
    const fold = mesh(
      head,
      new THREE.TorusGeometry(0.17, 0.02, 8, 34, Math.PI * 1.1),
      cloth,
      0,
      -0.2,
      -0.01,
      [1, 1, 0.75],
    );
    fold.rotation.set(Math.PI / 2 - 0.25, 0, Math.PI * 0.95);
  } else {
    cap(color, 0.163, 0.6);
    const hat = mesh(
      head,
      new THREE.SphereGeometry(0.174, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.44),
      cloth,
      0,
      0.03,
      0.006,
      [1.02, 1, 1.05],
    );
    hat.rotation.x = 0.08;
    const brim = mesh(
      head,
      new THREE.CylinderGeometry(0.12, 0.12, 0.012, 30, 1, false, Math.PI / 2, Math.PI),
      cloth,
      0,
      0.062,
      -0.13,
      [1, 1, 0.95],
    );
    brim.rotation.x = -0.1;
    mesh(head, new THREE.SphereGeometry(0.013, 10, 8), cloth, 0, 0.206, 0);
  }
}

/**
 * Builds a person who looks towards -z. `userData.pose()` makes them walk, sit and wave.
 */
export function makeAvatar(look) {
  const root = new THREE.Group();
  root.userData.isPerson = true;
  const body = new THREE.Group();
  root.add(body);
  const skin = material(SKINS[look.skin] || SKINS[0]);
  const hair = material(HAIR_COLORS[look.hairColor] || HAIR_COLORS[0], 0.6);
  const cloth = material(CLOTHES[look.color] || CLOTHES[0], 0.85);
  const second = material(look.color === 5 ? '#d9b698' : '#2f2625', 0.85);
  const shoes = material('#f3e8da', 0.6);
  const dress = look.outfit === 1;
  const jacket = look.outfit === 2;

  mesh(
    body,
    lathe([
      [0.001, 0.8],
      [0.135, 0.8],
      [0.155, 0.86],
      [0.145, 1],
      [0.165, 1.16],
      [0.172, 1.25],
      [0.13, 1.315],
      [0.058, 1.35],
      [0.001, 1.35],
    ]),
    cloth,
    0,
    0,
    0,
    [1.08, 1, 0.72],
  );
  mesh(body, new THREE.CylinderGeometry(0.047, 0.052, 0.1, 18), skin, 0, 1.375, 0);
  if (dress) {
    mesh(
      body,
      lathe(
        [
          [0.27, 0.13],
          [0.275, 0.15],
          [0.225, 0.5],
          [0.165, 0.84],
          [0.15, 0.95],
        ],
        36,
      ),
      cloth,
      0,
      0,
      0,
      [1.05, 1, 0.86],
    );
    mesh(body, new THREE.TorusGeometry(0.156, 0.011, 8, 36), second, 0, 0.94, 0, [1.08, 0.74, 1]).rotation.x =
      Math.PI / 2;
  }
  if (jacket) {
    const inner = material('#f6ecdf', 0.85);
    const front = mesh(
      body,
      new THREE.CapsuleGeometry(0.045, 0.36, 4, 12),
      inner,
      0,
      1.08,
      -0.095,
      [1, 1, 0.55],
    );
    front.rotation.x = -0.05;
    for (const side of [-1, 1]) {
      const lapel = mesh(body, new THREE.BoxGeometry(0.05, 0.2, 0.014), cloth, side * 0.052, 1.22, -0.121);
      lapel.rotation.set(-0.18, side * 0.25, side * 0.32);
    }
    mesh(
      body,
      lathe(
        [
          [0.17, 0.72],
          [0.176, 0.74],
          [0.162, 0.88],
        ],
        30,
      ),
      cloth,
      0,
      0,
      0,
      [1.08, 1, 0.78],
    );
  }

  const head = new THREE.Group();
  head.position.y = 1.535;
  body.add(head);
  mesh(head, new THREE.SphereGeometry(0.155, 34, 26), skin, 0, 0, 0, [0.97, 1.06, 0.99]);
  if (look.hair !== 4) {
    for (const side of [-1, 1]) {
      mesh(head, new THREE.SphereGeometry(0.028, 14, 10), skin, side * 0.15, -0.012, 0.004, [0.55, 1, 0.8]);
    }
  }
  addFace(head, skin);
  addHair(head, look.hair, hair, cloth);

  const legs = [-1, 1].map((side) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.078, 0.84, 0);
    body.add(hip);
    mesh(hip, capsule(0.068, 0.3), dress ? cloth : second, 0, -0.19, 0);
    const knee = new THREE.Group();
    knee.position.y = -0.4;
    hip.add(knee);
    mesh(knee, capsule(0.058, 0.26), dress ? skin : second, 0, -0.17, 0);
    mesh(knee, new THREE.SphereGeometry(0.072, 18, 12), shoes, 0, -0.395, -0.035, [0.86, 0.6, 1.45]);
    return { hip, knee };
  });
  const arms = [-1, 1].map((side) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.192, 1.265, 0);
    body.add(shoulder);
    const sleeve = look.hair === 4 || jacket || dress;
    mesh(shoulder, capsule(0.05, 0.17), cloth, 0, -0.1, 0);
    const elbow = new THREE.Group();
    elbow.position.y = -0.245;
    shoulder.add(elbow);
    mesh(elbow, capsule(sleeve ? 0.043 : 0.037, 0.17), sleeve ? cloth : skin, 0, -0.09, 0);
    mesh(elbow, new THREE.SphereGeometry(0.044, 16, 12), skin, 0, -0.22, 0, [0.85, 1.1, 0.75]);
    return { shoulder, elbow, side };
  });

  root.userData.head = head;
  /** walk: phase in radians; stride: 0 to 1; sit: 0 or 1; wave: 0 to 1; nod: head tilt */
  root.userData.pose = ({ walk = 0, stride = 0, sit = 0, wave = 0, time = 0, nod = 0 } = {}) => {
    const swing = Math.sin(walk) * stride;
    legs.forEach(({ hip, knee }, i) => {
      const s = i ? swing : -swing;
      hip.rotation.x = sit ? 1.45 : s * 0.55;
      knee.rotation.x = sit ? -1.45 : -Math.max(0, -s) * 0.7 - stride * 0.08;
    });
    arms.forEach(({ shoulder, elbow, side }, i) => {
      const s = i ? -swing : swing;
      shoulder.rotation.set(sit ? 0.55 : s * 0.5, 0, side * 0.12);
      elbow.rotation.set(sit ? 0.75 : 0.15 + stride * 0.3, 0, 0);
      if (i === 1 && wave > 0) {
        shoulder.rotation.set(0.15 * wave, 0, side * (0.12 + 2.45 * wave));
        elbow.rotation.set(0, 0, Math.sin(time * 11) * 0.4 * wave);
      }
    });
    body.position.y = sit ? -0.4 : Math.abs(Math.cos(walk)) * 0.018 * stride;
    head.rotation.x = nod;
  };
  root.userData.pose();
  return root;
}

export function disposeAvatar(avatar) {
  avatar.removeFromParent();
  avatar.traverse((o) => {
    o.geometry?.dispose();
    if (o.isSprite) {
      o.material.map?.dispose();
      o.material.dispose();
    }
  });
}
