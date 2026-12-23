// The people who stand about. Each of them is somebody (see thirtysix.ts), and each is two draws: a body, and a head that can turn.
import * as THREE from 'three';
import type { World } from '../../core/world';
import { E } from '../../core/engine';
import { A } from '../../core/audio';
import { Builder } from '../../gfx/builder';
import { patch } from '../../gfx/materials';
import { Actor } from '../../actors/actor';
import { folk } from '../../actors/cast';
import { F, fit } from '../../kit/signs';
import { clamp, damp, lerp, PI, smooth, TAU, V, wrapA } from '../../core/util';
import { matt, shiny } from './common';
import { has } from '../../play/state';
import { type Arm, LEFT } from './left';
import { keepId, type Slot, type Soul, soul, thirtySix } from './thirtysix';
/* ---- one sheet for everybody's clothes ---- */
const S = 2048,
  CW = 204,
  CH = 409,
  Y0 = 1640,
  KINDS = ['cloth', 'lining', 'skin', 'eye', 'hair', 'fuzz', 'trim', 'shoe', 'gloss', 'glass'],
  ROUGH: Record<string, number> = { cloth: 0.9, skin: 0.58, eye: 0.14, hair: 0.55, fuzz: 1, trim: 0.8, shoe: 0.5, gloss: 0.34 };
type Tag = 'STOP' | 'SLOW' | '214' | 'TUBES' | 'TEAGUE' | 'MIKE' | 'patch' | 'news' | 'stars';
const TAGS: Tag[] = ['STOP', 'SLOW', '214', 'TUBES', 'TEAGUE', 'MIKE', 'patch', 'news', 'stars'];
let cv: HTMLCanvasElement | null = null,
  tex: THREE.CanvasTexture | null = null,
  mt: THREE.MeshStandardMaterial | null = null;
const eyes = new Map<string, number>();
function sheet() {
  if (cv) return cv.getContext('2d')!;
  cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const g = cv.getContext('2d')!;
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, S, S);
  TAGS.forEach((t, i) => {
    const x = i * 200,
      y = Y0 + 200;
    g.save();
    g.translate(x, y);
    g.beginPath();
    g.rect(0, 0, 196, 196);
    g.clip();
    const bg: Record<string, string> = {
      STOP: '#b8322a',
      SLOW: '#e07a28',
      '214': '#f4eee0',
      TUBES: '#3a3a38',
      TEAGUE: '#565c3e',
      MIKE: '#4a6a84',
      patch: '#e8dcc0',
      news: '#e8e2d2',
      stars: '#24304a',
    };
    g.fillStyle = bg[t];
    g.fillRect(0, 0, 196, 196);
    g.fillStyle = t === '214' || t === 'news' ? '#1c1a18' : '#f4eee0';
    if (t === 'news') {
      fit(g, 'Marrow Current', 98, 26, 180, 26, F.cap, 400);
      fit(g, 'LEVEL DOWN AGAIN', 98, 62, 180, 24, F.ov, 800);
      g.fillStyle = 'rgba(30,26,22,.55)';
      for (let k = 0; k < 9; k++) for (const q of [8, 104]) g.fillRect(q, 84 + k * 12, 84 - (k % 3) * 9, 4);
    } else if (t === 'stars') {
      for (let k = 0; k < 40; k++) {
        const a = k * 2.4,
          d = Math.sqrt(k / 40) * 84;
        g.beginPath();
        g.arc(98 + Math.cos(a) * d, 98 + Math.sin(a) * d, 1 + (k % 4), 0, 7);
        g.fill();
      }
      g.strokeStyle = '#f4eee0';
      for (const r of [30, 60, 88]) {
        g.beginPath();
        g.arc(98, 98, r, 0, 7);
        g.stroke();
      }
    } else if (t === 'patch') {
      ['#3f6a78', '#c8503a', '#5a8a5a', '#d8a03c'].forEach((c, k) => {
        g.fillStyle = c;
        g.beginPath();
        g.arc(50 + (k % 2) * 96, 50 + Math.floor(k / 2) * 96, 40, 0, 7);
        g.fill();
      });
    } else fit(g, t === 'MIKE' ? 'Dale' : t, 98, 104, 170, t === '214' ? 110 : 74, t === 'MIKE' ? F.cap : F.ov, t === 'MIKE' ? 400 : 800);
    g.restore();
  });
  tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return g;
}
const cellUV = (x: number, y: number, w: number, h: number) => (u: number, v: number) => [(x + clamp(u) * w) / S, 1 - (y + (1 - clamp(v)) * h) / S];
const WHITE = cellUV(1900, Y0 + 60, 1, 1);
const tagUV = (t: Tag) => {
  const i = TAGS.indexOf(t);
  return [(i * 200 + 3) / S, 1 - (Y0 + 393) / S, (i * 200 + 193) / S, 1 - (Y0 + 203) / S] as const;
};
/** the one material: clothes from the sheet, everything else from the vertex colours, how much it shines from their alpha */
function skin() {
  if (mt) return mt;
  sheet();
  mt = patch(new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: 1, side: THREE.DoubleSide }), {
    rim: 1.1,
    fuzz: 0.28,
  }) as THREE.MeshStandardMaterial;
  const f = mt.onBeforeCompile,
    k = mt.customProgramCacheKey!;
  mt.onBeforeCompile = (s, r) => {
    f.call(mt, s, r);
    s.fragmentShader = s.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n float shine_=diffuseColor.a;diffuseColor.a=1.;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=shine_;');
  };
  mt.customProgramCacheKey = () => k.call(mt!) + 'soul';
  return mt;
}
/* ---- hats and things in hands ---- */
const TAG = new THREE.MeshBasicMaterial();
const tag = (q: Builder, t: Tag, x: number, y: number, z: number, w: number, h: number) => {
  q.use(TAG, '#ffffff');
  const u = tagUV(t);
  q.pic(x, y, z, w, h, u[0], u[1], u[2], u[3]);
};
const ring = (q: Builder, rx: number, rz: number, y: number, r: number, n = 18, tilt = 0) => {
  const p: number[][] = [];
  for (let i = 0; i <= n; i++) p.push([Math.sin((i / n) * TAU) * rx, y - Math.cos((i / n) * TAU) * tilt, Math.cos((i / n) * TAU) * rz]);
  q.tube(p, r, 5, false);
};
/** measured in heads: 0 is the middle of the face, .5 the crown, x .36 the temple. prof is [radius, height] from the brim up */
const crown = (q: Builder, prof: [number, number][], n = 22, sq = 1.16, z = -0.03) => {
  q.surf(
    n,
    prof.length - 1,
    (u, v) => {
      const i = Math.min(prof.length - 2, Math.floor(v * (prof.length - 1) + 1e-6)),
        f = v * (prof.length - 1) - i,
        r = lerp(prof[i][0], prof[i + 1][0], f),
        a = u * TAU;
      return [Math.cos(a) * r, lerp(prof[i][1], prof[i + 1][1], f), -Math.sin(a) * r * sq + z];
    },
    { closed: true },
  );
};
const HATS: Record<string, (q: Builder, c: string, c2: string) => void> = {
  fedora(q, c, c2) {
    q.use(matt(), c);
    crown(q, [
      [0.72, 0.21],
      [0.7, 0.225],
      [0.43, 0.22],
      [0.42, 0.3],
      [0.4, 0.52],
      [0.34, 0.63],
      [0.2, 0.6],
      [0.01, 0.55],
    ]);
    q.col(c2);
    crown(q, [
      [0.445, 0.225],
      [0.436, 0.33],
    ]);
  },
  flat(q, c, c2) {
    q.use(matt(), c);
    crown(q, [
      [0.8, 0.215],
      [0.8, 0.235],
      [0.43, 0.23],
      [0.42, 0.42],
      [0.4, 0.5],
      [0.01, 0.51],
    ]);
    q.col(c2);
    crown(q, [
      [0.445, 0.235],
      [0.436, 0.31],
    ]);
  },
  ranger(q, c, c2) {
    q.use(matt(), c);
    crown(q, [
      [0.86, 0.215],
      [0.86, 0.23],
      [0.43, 0.225],
      [0.42, 0.34],
      [0.34, 0.6],
      [0.16, 0.76],
      [0.01, 0.78],
    ]);
    q.col(c2);
    crown(q, [
      [0.446, 0.23],
      [0.436, 0.29],
    ]);
    q.use(shiny(), '#d8b45c');
    q.sphere(0, 0.34, 0.47, 0.05, 0.06, 0.03, 8, 6);
  },
  hard(q, c) {
    q.use(shiny(), c);
    crown(q, [
      [0.52, 0.2],
      [0.53, 0.22],
      [0.47, 0.235],
      [0.46, 0.36],
      [0.4, 0.52],
      [0.24, 0.63],
      [0.01, 0.66],
    ]);
    q.push().t(0, 0.21, 0.46);
    q.box(0, 0, 0, 0.62, 0.025, 0.24, { r: 0.012 });
    q.pop();
    q.box(0, 0.6, -0.03, 0.07, 0.09, 0.6, { r: 0.03 });
  },
  fur(q, c) {
    q.use(matt(), c);
    crown(
      q,
      [
        [0.46, 0.13],
        [0.5, 0.2],
        [0.49, 0.34],
        [0.45, 0.48],
        [0.3, 0.6],
        [0.01, 0.63],
      ],
      20,
    );
    q.col(new THREE.Color(c).multiplyScalar(0.72));
    for (const s of [1, -1]) q.sphere(s * 0.4, 0.02, -0.06, 0.09, 0.24, 0.2, 8, 7);
    q.sphere(0, 0.29, 0.42, 0.34, 0.11, 0.1, 12, 6);
    // a tail, because he was proud of it
    q.tube(
      [
        [0.16, 0.24, -0.5],
        [0.2, 0.02, -0.6],
        [0.22, -0.26, -0.58],
        [0.22, -0.46, -0.52],
      ],
      (t: number) => 0.07 - 0.05 * t * t,
      7,
    );
  },
  kerchief(q, c, c2) {
    // open at the face: the hem runs over the forehead, down in front of the ears and under the chin
    const R: [number, number][] = [
        [-0.42, 0.3],
        [-0.3, 0.41],
        [-0.1, 0.455],
        [0.12, 0.468],
        [0.32, 0.445],
        [0.5, 0.345],
        [0.575, 0.185],
        [0.595, 0.01],
      ],
      at = (y: number) => {
        let i = 0;
        while (i < R.length - 2 && y > R[i + 1][0]) i++;
        return lerp(R[i][1], R[i + 1][1], clamp((y - R[i][0]) / (R[i + 1][0] - R[i][0])));
      },
      // f: 1 straight ahead, -1 at the back of the neck
      low = (f: number) => lerp(-0.4, 0.29, smooth(0.42, 0.8, f)),
      p = (a: number, v: number, o = 0) => {
        const f = Math.cos(a),
          l = low(f),
          y = lerp(l, 0.595, 1 - (1 - v) ** 1.25),
          r = at(y) + o;
        return [Math.sin(a) * r, y, f * r * 1.1 - 0.075 + 0.03 * smooth(0.3, 0.9, f)];
      };
    q.use(matt(), c);
    q.surf(40, 9, (u, v) => p(u * TAU, v), { closed: true });
    const hem: number[][] = [];
    for (let i = 0; i <= 40; i++) hem.push(p((i / 40) * TAU, 0, 0.004));
    q.tube(hem, 0.014, 5, false);
    q.col(c2);
    for (let i = 0; i < 38; i++) {
      const d = p(i * 2.39996, 0.94 - 0.84 * ((i + 0.5) / 38) ** 0.8, 0.004);
      q.sphere(d[0], d[1], d[2], 0.026, 0.026, 0.026, 5, 4);
    }
    // tied under the chin
    q.col(c);
    for (const s of [1, -1]) {
      const e = p(s * 1.02, 0, 0);
      q.tube([e, [s * 0.29, -0.45, 0.13], [s * 0.17, -0.545, 0.24], [s * 0.03, -0.585, 0.29]], (t: number) => 0.085 - 0.04 * t, 7);
      q.tube(
        [
          [s * 0.02, -0.59, 0.3],
          [s * 0.09, -0.68, 0.33],
          [s * 0.13, -0.79, 0.31],
        ],
        (t: number) => 0.024 + 0.026 * t,
        6,
      );
    }
    q.sphere(0, -0.585, 0.3, 0.05, 0.045, 0.04, 8, 6);
  },
  tiara(q, c, c2) {
    q.use(matt(), c);
    q.surf(12, 2, (u, v) => {
      const a = (u - 0.5) * 2.3;
      return [Math.sin(a) * 0.43, 0.4 + v * (0.2 * Math.cos(a * 0.62)), Math.cos(a) * 0.36 - 0.02 * v];
    });
    q.surf(
      12,
      2,
      (u, v) => {
        const a = (u - 0.5) * 2.3;
        return [Math.sin(a) * 0.42, 0.4 + v * (0.2 * Math.cos(a * 0.62)), Math.cos(a) * 0.345 - 0.02 * v];
      },
      { flip: true },
    );
    q.col(c2);
    q.box(0, 0.47, 0.36, 0.34, 0.03, 0.012);
  },
  bucket(q, c, c2) {
    q.use(matt(), c);
    crown(q, [
      [0.64, 0.08],
      [0.62, 0.09],
      [0.45, 0.25],
      [0.43, 0.46],
      [0.36, 0.55],
      [0.01, 0.57],
    ]);
    q.col(c2);
    crown(q, [
      [0.462, 0.25],
      [0.456, 0.32],
    ]);
  },
  side(q, c, c2) {
    q.use(matt(), c);
    q.push().t(0.05, 0.3, 0).rz(-0.16);
    q.surf(
      14,
      4,
      (u, v) => {
        const a = u * TAU,
          k = 1 - 0.7 * v;
        return [Math.cos(a) * 0.4 * k, 0.03 + v * 0.34 + 0.05 * Math.abs(Math.sin(a)) * v, -Math.sin(a) * (0.5 + 0.06 * v) - 0.02];
      },
      { closed: true },
    );
    q.pop();
    q.use(shiny(), c2);
    q.sphere(0.2, 0.44, 0.38, 0.04, 0.04, 0.02, 7, 5);
  },
  band(q, c) {
    q.use(matt(), c);
    crown(q, [
      [0.41, 0.2],
      [0.44, 0.23],
      [0.435, 0.32],
      [0.4, 0.34],
    ]);
  },
  pillbox(q, c, c2) {
    q.use(matt(), c);
    q.push().t(0, 0.02, -0.04).rx(-0.08);
    crown(
      q,
      [
        [0.33, 0.42],
        [0.35, 0.44],
        [0.345, 0.64],
        [0.32, 0.665],
        [0.01, 0.675],
      ],
      22,
      1.05,
      0,
    );
    q.col(c2);
    q.sphere(0.26, 0.58, 0.24, 0.09, 0.09, 0.09, 9, 7);
    q.bar(0.28, 0.6, 0.22, 0.42, 0.92, 0.02, 0.012, 4);
    q.pop();
  },
};
const box = (q: Builder, x: number, y: number, z: number, w: number, h: number, d: number, c: any, m = matt()) => {
  q.use(m, c);
  q.box(x, y, z, w, h, d, { r: Math.min(w, h, d) * 0.12 });
};
/** 0,0,0 is the middle of the palm with y up the forearm; on the chest, back and hip it is the bone; at the foot it is the ground a step to the left */
const PROPS: Record<string, (q: Builder, c: string) => void> = {
  transit(q) {
    q.use(matt(), '#a8783c');
    for (let i = 0; i < 3; i++) q.bar(0, 1.28, 0, Math.sin(i * 2.094) * 0.42, 0, Math.cos(i * 2.094) * 0.42, 0.018, 5);
    q.use(shiny(), '#c8a45a');
    q.cyl(0, 1.27, 0, 0.09, 0.09, 0.03, 14);
    q.cyl(0, 1.3, 0, 0.03, 0.03, 0.07, 8);
    q.push()
      .t(0, 1.44, 0)
      .rx(PI / 2);
    q.cyl(0, -0.14, 0, 0.032, 0.026, 0.28, 12);
    q.pop();
    q.col('#2a2622');
    q.sphere(0, 1.44, 0.15, 0.036, 0.036, 0.014, 10, 6);
    q.use(matt(), '#c8503a');
    q.bar(0, 1.24, 0, 0, 0.9, 0, 0.003, 3);
    q.sphere(0, 0.88, 0, 0.014, 0.03, 0.014, 6, 5);
  },
  spoon(q) {
    q.use(matt(), '#d0a468');
    q.bar(0, 0.1, 0.02, 0, -0.24, 0.07, 0.009, 6);
    q.sphere(0, -0.29, 0.078, 0.034, 0.05, 0.014, 9, 6);
  },
  belt(q) {
    q.use(matt(), '#5a3418');
    ring(q, 0.185, 0.15, -0.02, 0.028, 20);
    for (const [x, z] of [
      [0.2, 0.04],
      [-0.2, 0.02],
      [0.13, -0.14],
    ])
      box(q, x, -0.2, z, 0.07, 0.17, 0.06, '#6a4020');
    q.use(shiny(), '#b8b4a8');
    q.sphere(0, -0.02, 0.17, 0.04, 0.03, 0.012, 8, 5);
    q.bar(0.21, -0.06, 0.05, 0.22, -0.32, 0.07, 0.01, 5);
    q.col('#c03a28');
    q.bar(-0.21, -0.02, 0.03, -0.22, -0.2, 0.04, 0.014, 5);
  },
  coil(q) {
    q.use(shiny(), '#2a2824');
    q.push()
      .t(0.13, 0.05, 0)
      .rz(-0.5)
      .rx(PI / 2);
    for (let i = 0; i < 4; i++) ring(q, 0.2 - i * 0.012, 0.25 - i * 0.012, (i - 1.5) * 0.022, 0.012, 16);
    q.pop();
  },
  letter(q) {
    q.use(matt(), '#f0e8d4');
    q.box(0, 0.006, 0.03, 0.155, 0.0035, 0.09);
    q.use(matt(), '#3a4a6a');
    for (let i = 0; i < 3; i++) q.box(-0.006 + i * 0.006, 0.0098, 0.022 + i * 0.013, 0.07 - i * 0.012, 0.0006, 0.0034);
  },
  brooch(q) {
    q.use(shiny(), '#c8a45a');
    q.sphere(0, 0.125, 0.125, 0.018, 0.022, 0.012, 12, 7);
    q.use(matt(), '#e8dcc8');
    q.sphere(0, 0.125, 0.131, 0.012, 0.016, 0.01, 10, 6);
  },
  chalk(q) {
    box(q, 0, -0.09, 0.03, 0.08, 0.05, 0.13, '#e8d8a0');
    q.use(matt(), '#f4f0e4');
    for (let i = 0; i < 4; i++) q.bar(-0.024 + i * 0.016, -0.04, 0.03, -0.024 + i * 0.016, -0.02, 0.09, 0.006, 5);
  },
  snowshoes(q) {
    for (const s of [1, -1]) {
      q.push()
        .t(s * 0.06, -0.08, -0.2 - (s > 0 ? 0.03 : 0))
        .rz(s * 0.42);
      q.use(matt(), '#a87a48');
      const p: number[][] = [];
      for (let i = 0; i <= 18; i++) {
        const a = (i / 18) * TAU,
          y = Math.cos(a) * 0.46;
        p.push([Math.sin(a) * 0.15 * (y < 0 ? 1 + y * 1.4 : 1), y, 0]);
      }
      q.tube(p, 0.014, 5, false);
      q.use(matt(), '#d8c49a');
      for (let i = -3; i <= 4; i++) q.bar(-0.13, i * 0.085, 0, 0.13, i * 0.085 + 0.05, 0, 0.004, 3);
      for (let i = -3; i <= 4; i++) q.bar(-0.13, i * 0.085 + 0.05, 0, 0.13, i * 0.085, 0, 0.004, 3);
      q.pop();
    }
  },
  decoy(q) {
    q.push()
      .t(-0.06, -0.12, 0.25)
      .ry(PI / 2 + 0.3);
    q.use(matt(), '#6a5a40');
    q.sphere(0, 0, 0, 0.09, 0.075, 0.17, 14, 9);
    q.col('#2f4a3a');
    q.sphere(0, 0.13, 0.13, 0.05, 0.055, 0.065, 12, 8);
    q.col('#e8e0cc');
    q.cyl(0, 0.055, 0.115, 0.042, 0.046, 0.022, 10);
    q.col('#c8a03c');
    q.sphere(0, 0.12, 0.2, 0.022, 0.01, 0.04, 8, 5);
    q.pop();
  },
  camera(q) {
    box(q, 0, -0.1, 0.25, 0.2, 0.17, 0.1, '#1c1a18');
    q.use(shiny(), '#3a3834');
    q.push()
      .t(0, -0.015, 0.3)
      .rx(PI / 2);
    q.cyl(0, 0, 0, 0.055, 0.05, 0.07, 14);
    q.pop();
    q.use(shiny(), '#d8d8d0');
    q.push()
      .t(0.15, 0.13, 0.27)
      .rx(PI / 2);
    q.lathe(
      0,
      0,
      0,
      [
        [0.02, -0.02],
        [0.075, 0.04],
        [0.078, 0.045],
        [0.02, 0],
      ],
      16,
    );
    q.pop();
    q.bar(0.15, -0.08, 0.26, 0.15, 0.13, 0.26, 0.014, 6);
    q.use(matt(), '#f4f0e4');
    q.sphere(0.15, 0.13, 0.29, 0.024, 0.024, 0.024, 8, 6);
    q.use(matt(), '#4a3020');
    q.tube(
      [
        [0.1, -0.02, 0.25],
        [0.13, 0.12, 0.17],
        [0.09, 0.22, 0.03],
      ],
      0.008,
      4,
    );
    q.tube(
      [
        [-0.1, -0.02, 0.25],
        [-0.13, 0.12, 0.17],
        [-0.09, 0.22, 0.03],
      ],
      0.008,
      4,
    );
  },
  plane(q) {
    box(q, 0, -0.13, 0.05, 0.06, 0.055, 0.24, '#8a5a30');
    q.use(shiny(), '#b8b8b0');
    q.push().t(0, -0.09, 0.06).rx(-0.6);
    q.box(0, 0, 0, 0.045, 0.12, 0.006);
    q.pop();
    q.use(matt(), '#5a3418');
    q.sphere(0, -0.06, 0.14, 0.018, 0.028, 0.018, 8, 6);
  },
  pencil(q) {
    q.use(matt(), '#e0b03c');
    q.bar(0.1, 0.34, 0.04, 0.09, 0.36, -0.1, 0.005, 5);
  },
  pad(q) {
    box(q, 0, -0.13, 0.03, 0.09, 0.14, 0.014, '#f4eedc');
    box(q, 0, 0.0, 0.03, 0.092, 0.02, 0.018, '#8a2f2c');
    q.use(matt(), '#c8a03c');
    q.bar(0.03, -0.1, 0.045, 0.07, 0.02, 0.05, 0.005, 5);
  },
  apron(q, c) {
    q.use(matt(), c);
    q.surf(
      8,
      5,
      (u, v) => {
        const a = (u - 0.5) * 1.9;
        return [Math.sin(a) * (0.17 + 0.03 * v), 0.04 - v * 0.34, Math.cos(a) * (0.15 + 0.045 * v)];
      },
      { flip: true },
    );
  },
  guitar(q) {
    q.push().t(0.02, -0.05, -0.2).rz(-0.62).ry(PI);
    q.use(matt(), '#c88a44');
    q.sphere(0, -0.24, 0, 0.19, 0.18, 0.05, 18, 8);
    q.sphere(0, -0.02, 0, 0.145, 0.14, 0.048, 16, 8);
    q.use(matt(), '#2a1a10');
    q.sphere(0, -0.09, 0.045, 0.048, 0.048, 0.008, 12, 5);
    q.box(0, 0.08, 0.03, 0.05, 0.44, 0.022);
    q.box(0, 0.5, 0.022, 0.07, 0.13, 0.016);
    q.box(0, -0.27, 0.048, 0.1, 0.018, 0.01);
    q.use(shiny(), '#d8d0b8');
    for (let i = 0; i < 3; i++) q.bar(-0.012 + i * 0.012, -0.26, 0.056, -0.012 + i * 0.012, 0.54, 0.046, 0.0016, 3);
    q.pop();
    // the strap: somebody has embroidered it, badly
    q.use(matt(), '#a83a4c');
    q.tube(
      [
        [-0.14, 0.14, -0.13],
        [-0.1, 0.235, 0.02],
        [-0.02, 0.09, 0.165],
        [0.09, -0.09, 0.19],
        [0.17, -0.2, 0.12],
        [0.18, -0.28, -0.08],
      ],
      0.016,
      5,
    );
  },
  binoculars(q) {
    for (const s of [1, -1]) {
      q.use(matt(), '#1c1a18');
      q.cyl(s * 0.034, -0.12, 0.2, 0.034, 0.024, 0.12, 12);
      q.use(shiny(), '#7a90a8');
      q.cyl(s * 0.034, -0.124, 0.2, 0.03, 0.03, 0.006, 10);
      q.use(matt(), '#5a3a24');
      q.tube(
        [
          [s * 0.05, 0, 0.19],
          [s * 0.1, 0.12, 0.13],
          [s * 0.08, 0.23, 0.0],
        ],
        0.006,
        4,
      );
    }
    box(q, 0, -0.06, 0.2, 0.04, 0.03, 0.03, '#1c1a18');
  },
  accordion(q) {
    for (const s of [1, -1]) {
      box(q, s * 0.17, -0.2, 0.24, 0.085, 0.36, 0.17, '#8a2030', shiny());
      q.use(shiny(), '#e8d8a8');
      q.box(s * 0.17, 0.16, 0.24, 0.088, 0.012, 0.172);
      q.box(s * 0.17, -0.21, 0.24, 0.088, 0.012, 0.172);
    }
    q.use(matt(), '#2a2220');
    for (let i = 0; i < 9; i++) q.box(-0.112 + i * 0.028, -0.18, 0.24, 0.013, 0.32, 0.15 - (i % 2) * 0.016);
    q.col('#d8c8a0');
    for (let i = 0; i < 4; i++) q.box(-0.098 + i * 0.056, -0.175, 0.24, 0.006, 0.31, 0.155);
    q.use(shiny(), '#f4f0e4');
    q.box(-0.17, -0.15, 0.335, 0.06, 0.27, 0.014);
    q.use(matt(), '#1c1a18');
    for (let i = 0; i < 9; i++) q.box(-0.158, -0.14 + i * 0.03, 0.344, 0.034, 0.013, 0.008);
    q.use(shiny(), '#f4f0e4');
    for (let i = 0; i < 3; i++) for (let j = 0; j < 7; j++) q.sphere(0.15 + i * 0.022, -0.13 + j * 0.036, 0.328, 0.007, 0.007, 0.006, 5, 4);
  },
  duffel(q) {
    q.use(matt(), '#5a6040');
    q.lathe(
      0,
      0,
      0,
      [
        [0.001, 0],
        [0.18, 0.01],
        [0.2, 0.12],
        [0.195, 0.6],
        [0.16, 0.8],
        [0.07, 0.86],
        [0.09, 0.92],
        [0.001, 0.9],
      ],
      16,
    );
    q.push().t(0, 0.42, 0).ry(-0.2);
    tag(q, 'TEAGUE', 0, 0, 0.202, 0.26, 0.17);
    q.pop();
    q.use(matt(), '#3a3e2a');
    q.tube(
      [
        [0.08, 0.84, 0.05],
        [0.24, 0.6, 0.1],
        [0.22, 0.2, 0.06],
      ],
      0.014,
      5,
    );
  },
  basket(q, c) {
    q.use(matt(), '#b88a50');
    q.lathe(
      0,
      -0.46,
      0.02,
      [
        [0.001, 0.01],
        [0.13, 0.01],
        [0.18, 0.17],
        [0.19, 0.17],
        [0.14, 0],
        [0.001, 0],
      ],
      14,
    );
    q.tube(
      [
        [-0.18, -0.3, 0.02],
        [-0.13, -0.1, 0.02],
        [0, -0.03, 0.02],
        [0.13, -0.1, 0.02],
        [0.18, -0.3, 0.02],
      ],
      0.012,
      6,
    );
    q.use(shiny(), c);
    for (const [x, z] of [
      [0.05, 0.05],
      [-0.06, 0.02],
      [0.02, -0.06],
      [-0.02, 0.09],
    ])
      q.sphere(x, -0.34, z + 0.02, 0.043, 0.04, 0.043, 9, 7);
  },
  case(q, c) {
    box(q, 0, -0.42, 0.02, 0.14, 0.33, 0.46, c);
    q.push()
      .t(0.074, -0.25, 0.02)
      .ry(PI / 2);
    tag(q, 'TUBES', 0, 0, 0, 0.24, 0.12);
    q.pop();
    q.push()
      .t(-0.074, -0.25, 0.02)
      .ry(-PI / 2);
    tag(q, 'TUBES', 0, 0, 0, 0.24, 0.12);
    q.pop();
    q.use(matt(), '#1c1a18');
    q.tube(
      [
        [0, -0.1, -0.08],
        [0, -0.05, -0.05],
        [0, -0.05, 0.09],
        [0, -0.1, 0.12],
      ],
      0.012,
      5,
    );
  },
  pocket(q) {
    tag(q, 'MIKE', 0.09, 0.02, 0.168, 0.085, 0.042);
    q.use(matt(), '#c8503a');
    q.bar(-0.09, 0.0, 0.17, -0.09, 0.09, 0.165, 0.005, 4);
    q.col('#3f6a78');
    q.bar(-0.075, 0.0, 0.17, -0.075, 0.08, 0.166, 0.005, 4);
  },
  framepack(q) {
    q.use(shiny(), '#c8ccc8');
    for (const s of [1, -1])
      q.tube(
        [
          [s * 0.15, -0.38, -0.2],
          [s * 0.16, 0.2, -0.17],
          [s * 0.15, 0.48, -0.16],
        ],
        0.011,
        5,
      );
    q.bar(-0.15, 0.48, -0.16, 0.15, 0.48, -0.16, 0.011, 5);
    box(q, 0, -0.22, -0.29, 0.34, 0.56, 0.17, '#d8662a');
    box(q, 0, 0.3, -0.28, 0.35, 0.08, 0.2, '#b84e1e');
    for (const s of [1, -1]) box(q, s * 0.19, -0.18, -0.29, 0.07, 0.2, 0.12, '#b84e1e');
    q.use(matt(), '#3f6a78');
    q.push()
      .t(0, 0.47, -0.27)
      .rz(PI / 2);
    q.cyl(0, -0.22, 0, 0.075, 0.075, 0.44, 12);
    q.pop();
    q.push()
      .t(0, -0.32, -0.27)
      .rz(PI / 2);
    q.col('#5a7a4a');
    q.cyl(0, -0.2, 0, 0.09, 0.09, 0.4, 12);
    q.pop();
    q.col('#b84e1e');
    for (const s of [1, -1])
      q.tube(
        [
          [s * 0.1, 0.22, -0.17],
          [s * 0.11, 0.24, 0.0],
          [s * 0.12, 0.08, 0.15],
          [s * 0.15, -0.14, 0.08],
        ],
        0.02,
        5,
      );
    q.use(shiny(), '#c0c4bc');
    q.lathe(
      0.2,
      -0.32,
      -0.36,
      [
        [0.036, 0],
        [0.042, 0.08],
        [0.033, 0.008],
      ],
      10,
    );
  },
  thermos(q, c) {
    q.use(matt(), c);
    q.cyl(0, -0.27, 0.03, 0.045, 0.045, 0.24, 14);
    q.col('#2f5a4a');
    for (const y of [-0.24, -0.17, -0.1]) q.cyl(0, y, 0.03, 0.0458, 0.0458, 0.018, 14, { cap: false });
    q.use(shiny(), '#d8d4c4');
    q.cyl(0, -0.03, 0.03, 0.04, 0.036, 0.055, 14);
    q.tube(
      [
        [0.045, -0.08, 0.03],
        [0.08, -0.1, 0.03],
        [0.08, -0.2, 0.03],
        [0.045, -0.22, 0.03],
      ],
      0.007,
      5,
    );
  },
  paperbag(q) {
    box(q, 0.22, -0.3, 0.02, 0.09, 0.32, 0.36, '#d8c89c');
    q.push()
      .t(0.268, -0.14, 0.02)
      .ry(PI / 2);
    tag(q, 'news', 0, 0.03, 0, 0.2, 0.2);
    q.pop();
    q.use(matt(), '#e8e2d2');
    for (let i = 0; i < 4; i++) {
      q.push()
        .t(0.2 + (i % 2) * 0.035, 0.02, -0.1 + i * 0.075)
        .rx(0.15);
      q.cyl(0, 0, 0, 0.026, 0.026, 0.12, 8);
      q.pop();
    }
    q.use(matt(), '#b8a474');
    q.tube(
      [
        [0.2, -0.02, 0.14],
        [0.05, 0.3, 0.16],
        [-0.12, 0.48, 0.03],
        [0.0, 0.3, -0.16],
        [0.2, -0.02, -0.12],
      ],
      0.014,
      4,
    );
  },
  bundle(q) {
    for (let i = 0; i < 9; i++) box(q, 0.004 * (i % 3), i * 0.022, 0, 0.3, 0.02, 0.4, i % 2 ? '#e4dcc8' : '#d8d0ba');
    q.push()
      .t(0, 0.2, 0)
      .rx(-PI / 2);
    tag(q, 'news', 0, 0, 0.001, 0.29, 0.38);
    q.pop();
    q.use(matt(), '#a8783c');
    q.box(0, 0, 0, 0.012, 0.204, 0.41);
    q.box(0, 0, 0, 0.31, 0.204, 0.012);
  },
  paddle(q) {
    q.use(matt(), '#d8c49a');
    q.bar(0, -0.95, 0.03, 0, 0.92, 0.03, 0.015, 6);
    for (const s of [0, PI]) {
      q.push().t(0, 1.1, 0.03).ry(s);
      q.use(matt(), s ? '#e07a28' : '#b8322a');
      q.push()
        .rx(PI / 2)
        .ry(PI / 8);
      q.cyl(0, 0.002, 0, 0.24, 0.24, 0.008, 8);
      q.pop();
      tag(q, s ? 'SLOW' : 'STOP', 0, 0, 0.013, 0.31, 0.31);
      q.pop();
    }
  },
  hammer(q) {
    q.use(matt(), '#3a5a8a');
    q.bar(0, 0.03, 0.02, 0, -0.27, 0.05, 0.014, 6);
    q.use(shiny(), '#b0b4ac');
    q.box(0, -0.31, 0.04, 0.035, 0.035, 0.1);
    q.bar(0, -0.295, 0.0, 0, -0.32, -0.11, 0.009, 5);
  },
  stones(q) {
    box(q, -0.2, -0.24, 0.06, 0.07, 0.16, 0.14, '#94804f');
    q.use(matt(), '#8a9a94');
    q.sphere(-0.21, -0.08, 0.05, 0.035, 0.025, 0.04, 8, 6);
    q.col('#a87a6a');
    q.sphere(-0.2, -0.075, 0.1, 0.03, 0.024, 0.026, 8, 6);
  },
  paintcan(q) {
    for (const [x, z, c] of [
      [0, 0, '#e8dcbc'],
      [0.2, 0.12, '#2a3a34'],
    ] as [number, number, string][]) {
      q.use(shiny(), '#b8bcb4');
      q.cyl(x, 0, z, 0.075, 0.075, 0.15, 14);
      q.use(matt(), c);
      q.cyl(x, 0.15, z, 0.068, 0.068, 0.003, 14);
      q.box(x + 0.06, 0.04, z, 0.034, 0.11, 0.03);
    }
  },
  mic(q) {
    q.use(shiny(), '#c8ccc4');
    q.bar(0, 0.04, 0.02, 0, -0.13, 0.04, 0.014, 8);
    q.sphere(0, -0.16, 0.045, 0.032, 0.036, 0.032, 10, 8);
    q.use(matt(), '#1c1a18');
    q.tube(
      [
        [0, 0.05, 0.02],
        [-0.03, 0.12, -0.08],
        [0.02, -0.2, -0.16],
        [0.05, -0.5, -0.12],
      ],
      0.006,
      5,
    );
  },
  bib(q) {
    tag(q, '214', 0, -0.05, 0.158, 0.2, 0.16);
  },
  leash(q, c) {
    q.use(matt(), c);
    q.tube(
      [
        [0, 0.02, 0.02],
        [0, -0.16, 0.06],
        [0.02, -0.42, 0.16],
        [0.02, -0.66, 0.36],
        [0, -0.7, 0.62],
      ],
      0.008,
      5,
    );
    q.push().t(0, -0.68, 0.7);
    ring(q, 0.075, 0.075, 0, 0.012, 14, 0.02);
    q.use(shiny(), '#d8b45c');
    q.sphere(0, -0.03, 0.08, 0.016, 0.02, 0.004, 7, 5);
    q.pop();
  },
  clipboard(q) {
    q.push().t(0, -0.1, 0.05).rx(-0.5);
    box(q, 0, -0.16, 0, 0.23, 0.32, 0.01, '#8a5a30');
    q.use(matt(), '#f4f0e4');
    q.box(0, -0.145, 0.006, 0.2, 0.28, 0.004);
    q.use(shiny(), '#b8bcb4');
    q.box(0, 0.12, 0.01, 0.08, 0.03, 0.014);
    q.use(matt(), '#5a6a8a');
    for (let i = 0; i < 9; i++) q.box(0, 0.09 - i * 0.026, 0.0105, 0.17, 0.004, 0.001);
    q.pop();
  },
  shoulderbag(q, c) {
    box(q, 0.21, -0.26, 0, 0.08, 0.24, 0.28, c);
    q.use(matt(), c);
    q.tube(
      [
        [0.2, -0.04, 0.12],
        [0.04, 0.3, 0.15],
        [-0.12, 0.46, 0.02],
        [0, 0.3, -0.15],
        [0.2, -0.04, -0.12],
      ],
      0.011,
      4,
    );
  },
  cb(q) {
    box(q, 0, -0.13, 0.03, 0.06, 0.1, 0.035, '#1c1a18');
    q.use(shiny(), '#b8bcb4');
    q.box(0, -0.12, 0.05, 0.04, 0.05, 0.003);
    q.use(matt(), '#1c1a18');
    const p: number[][] = [];
    for (let i = 0; i <= 60; i++) p.push([Math.cos(i * 1.05) * 0.016, -0.14 - i * 0.006, 0.02 + Math.sin(i * 1.05) * 0.016]);
    q.tube(p, 0.0035, 3);
  },
  buckle(q) {
    q.use(shiny(), '#d8b45c');
    q.sphere(0, -0.035, 0.18, 0.055, 0.04, 0.014, 12, 6);
  },
  scope(q) {
    q.use(matt(), '#a8783c');
    for (let i = 0; i < 3; i++) q.bar(0, 1.12, 0, Math.sin(i * 2.094 + 0.5) * 0.4, 0, Math.cos(i * 2.094 + 0.5) * 0.4, 0.018, 5);
    q.push()
      .t(0, 1.2, 0)
      .rx(PI / 2 + 0.62);
    q.use(shiny(), '#efe8d6');
    q.cyl(0, -0.45, 0, 0.05, 0.045, 0.85, 14);
    q.use(shiny(), '#c8a45a');
    q.cyl(0, 0.38, 0, 0.062, 0.062, 0.09, 14);
    q.cyl(0, -0.52, 0, 0.022, 0.03, 0.09, 10);
    q.pop();
  },
  garment(q) {
    q.push().t(-0.1, 0.1, -0.17).rz(0.12);
    box(q, 0, -0.95, -0.03, 0.44, 1.05, 0.05, '#5a4a6a');
    q.use(matt(), '#d8d4c8');
    q.bar(0, -0.92, 0.0, 0, 0.08, 0.0, 0.006, 4);
    q.use(shiny(), '#c0c4bc');
    q.tube(
      [
        [0, 0.1, -0.03],
        [0, 0.17, -0.02],
        [0.03, 0.2, 0.02],
        [0.02, 0.17, 0.06],
      ],
      0.006,
      5,
    );
    q.pop();
  },
  bedroll(q) {
    box(q, 0, -0.26, -0.24, 0.32, 0.42, 0.16, '#3a5a4a');
    box(q, 0, 0.1, -0.24, 0.33, 0.07, 0.18, '#2f4a3c');
    q.use(matt(), '#3f6a9a');
    q.push()
      .t(0, 0.25, -0.24)
      .rz(PI / 2);
    q.cyl(0, -0.25, 0, 0.09, 0.09, 0.5, 14);
    q.col('#e8dcc0');
    for (const y of [-0.16, 0.13]) q.cyl(0, y, 0, 0.093, 0.093, 0.03, 14, { cap: false });
    q.pop();
    for (const s of [1, -1]) {
      q.use(matt(), '#2f4a3c');
      q.tube(
        [
          [s * 0.1, 0.14, -0.16],
          [s * 0.11, 0.24, 0.0],
          [s * 0.12, 0.08, 0.16],
          [s * 0.15, -0.16, 0.08],
        ],
        0.02,
        5,
      );
    }
  },
  patches(q) {
    tag(q, 'patch', 0.085, 0.03, 0.185, 0.1, 0.1);
  },
};
/* ---- making one ---- */
interface Baked {
  body: THREE.BufferGeometry;
  head: THREE.BufferGeometry;
  neck: THREE.Vector3;
  /** where what they left belongs, and whether it is there */
  hand?: THREE.Matrix4;
  got: boolean;
  pose?: (a: Actor) => void;
}
const thing = (year: number, hand: THREE.Matrix4) => {
  const q = new Builder();
  LEFT[year].draw(q, (t, x, y, z, w, h) => tag(q, t, x, y, z, w, h), hand.elements[13] / hand.getMaxScaleOnAxis());
  return q;
};
const cache = new Map<string, Baked>();
type Buf = { p: number[]; n: number[]; u: number[]; c: number[]; i: number[] };
const HEAD = new Set(['head', 'eyeL', 'eyeR', 'lidL', 'lidR', 'browL', 'browR', 'mU', 'mD', 'mL', 'mR']);
/** [upper arm, forearm, hand], side 1 is the left */
const ARMS: Record<string, (s: number) => number[][]> = {
  // held out, with the palm up. This is what all of them do who are still waiting for what they put down
  open: (s) => [
    [-0.7, 0.12 * s, 0.1 * s],
    [-0.68, 0.85 * s, 0],
    [-0.1, 0.62 * s, 0],
  ],
  lap: (s) => [
    [-0.36, 0.05 * s, 0.06 * s],
    [-1.02, 0.85 * s, 0],
    [0.05, 0.62 * s, 0],
  ],
  hip: (s) => [
    [0.25, 0, 0.75 * s],
    [-1, 0, -1.25 * s],
  ],
  point: (s) => [
    [-1.42, 0.05 * s, 0.12 * s],
    [-0.12, 0, 0],
  ],
  high: (s) => [
    [-1.75, 0.1 * s, 0.12 * s],
    [-0.5, 0, 0],
  ],
  ear: (s) => [
    [-0.75, -0.55 * s, 0.36 * s],
    [-2.3, -0.1 * s, 0],
  ],
  mic: (s) => [
    [-0.62, -0.45 * s, 0.18 * s],
    [-2, -0.1 * s, 0],
  ],
  up: (s) => [
    [-0.4, 0, 0.12 * s],
    [-1.6, 0, 0],
  ],
  load: (s) => [
    [-0.04, 0, 0.11 * s],
    [-0.14, 0, 0],
  ],
  staff: (s) => [
    [-0.5, 0.05 * s, 0.22 * s],
    [-0.95, 0, 0],
  ],
};
function pose_(a: Actor, side: 'R' | 'L', p: Arm | undefined, H: number) {
  if (!p || p === 'down') return;
  if (Array.isArray(p)) return a.an.ik(side, V(p[0] * H, p[1] * H, p[2] * H), 1, a.root);
  const B = a.B.bones as any,
    [u, l, h] = ARMS[p](side === 'L' ? 1 : -1);
  B['up' + side].rotation.set(u[0], u[1], u[2]);
  B['lo' + side].rotation.set(l[0], l[1], l[2]);
  B['ha' + side].rotation.set(h?.[0] || 0, h?.[1] || 0, h?.[2] || 0);
}
/** for the sandbox: `all` shows everybody with what they left in their hand */
export const hands = { all: false };
/** has the player found what this one put down? */
export const holds = (s: Soul) => !!LEFT[s.year] && s.stands !== false && (hands.all || has(keepId(s)));
function bake(s: Soul, pose?: (a: Actor) => void): Baked {
  const left = s.stands === false ? undefined : LEFT[s.year],
    got = holds(s),
    id = `${s.year}${s.name}${pose ? '!' : ''}${got ? '+' : ''}`,
    had = pose ? undefined : cache.get(id);
  if (had) return had;
  const cell = thirtySix.indexOf(s),
    a = new Actor('soul' + s.year, s.look);
  a.an.mode = 'still';
  a.expr('still');
  pose?.(a);
  const seated = (a.an.mode as string) === 'sit';
  a.root.position.set(0, 0, 0);
  a.root.rotation.set(0, 0, 0);
  for (let i = 0; i < 3; i++) a.an.update(0.4, a.root);
  if (left)
    for (const side of ['R', 'L'] as const) {
      const mine = side === left.hand,
        p = mine ? (got && left.arm) || s.arms?.[side] || 'open' : s.arms?.[side];
      pose_(a, side, seated ? (mine ? 'lap' : undefined) : p, s.look.h);
    }
  a.root.updateMatrixWorld(true);
  const g = sheet(),
    out: Record<'body' | 'head', Buf> = { body: { p: [], n: [], u: [], c: [], i: [] }, head: { p: [], n: [], u: [], c: [], i: [] } },
    clothUV = cellUV((cell % 10) * CW + 1, Math.floor(cell / 10) * CH + 1, CW - 2, CH - 2),
    v = new THREE.Vector3(),
    n = new THREE.Vector3(),
    bm = new THREE.Matrix4(),
    nm = new THREE.Matrix3(),
    bones = (a.B.meshes[0]?.skeleton.bones || []) as THREE.Bone[],
    isHead = bones.map((b) => {
      for (let q: any = b; q; q = q.parent) if (HEAD.has(q.name)) return true;
      return false;
    }),
    foot = bones.findIndex((b) => b.name === 'ft' + s.bare),
    sk = new THREE.Color(s.look.skin || '#e0b494'),
    M = bones.map((b, i) => new THREE.Matrix4().multiplyMatrices(b.matrixWorld, a.B.meshes[0].skeleton.boneInverses[i]));
  for (const o of a.B.meshes) {
    const kind = KINDS[a.B.mats.indexOf(o.material as THREE.Material)];
    if (kind === 'lining' || kind === 'glass' || !kind) continue;
    const ge = o.geometry,
      P = ge.attributes.position,
      Nn = ge.attributes.normal,
      Uv = ge.attributes.uv,
      Co = ge.attributes.color,
      si = ge.attributes.skinIndex as any,
      sw = ge.attributes.skinWeight as any,
      N = P.count,
      where = new Uint8Array(N),
      map = new Int32Array(N).fill(-1);
    let ev: ((u: number, v: number) => number[]) | null = null;
    if (kind === 'cloth') {
      const im = (o.material as any).map?.image;
      if (im) g.drawImage(im, 0, 0, im.width, im.height, (cell % 10) * CW, Math.floor(cell / 10) * CH, CW, CH);
    } else if (kind === 'eye') {
      const im = (o.material as any).map?.image,
        k = s.look.eye || '#5a4632';
      if (!eyes.has(k)) {
        eyes.set(k, eyes.size);
        const x = (eyes.size - 1) % 18;
        if (im) g.drawImage(im, 0, 0, im.width, im.height, x * 100, Y0, 98, 98);
      }
      ev = cellUV((eyes.get(k)! % 18) * 100 + 1, Y0 + 1, 96, 96);
    }
    const put = (i: number, b: Buf) => {
      bm.elements.fill(0);
      for (let k = 0; k < 4; k++) {
        const wt = sw.getComponent(i, k);
        if (!wt) continue;
        const e = M[si.getComponent(i, k)].elements;
        for (let q = 0; q < 16; q++) bm.elements[q] += e[q] * wt;
      }
      v.fromBufferAttribute(P as any, i).applyMatrix4(bm);
      nm.setFromMatrix4(bm);
      n.fromBufferAttribute(Nn as any, i)
        .applyMatrix3(nm)
        .normalize();
      b.p.push(v.x, v.y, v.z);
      b.n.push(n.x, n.y, n.z);
      const q = kind === 'cloth' ? clothUV(Uv.getX(i), Uv.getY(i)) : ev ? ev(Uv.getX(i), Uv.getY(i)) : WHITE(0, 0);
      b.u.push(q[0], q[1]);
      if (kind === 'shoe' && s.bare && si.getComponent(i, 0) === foot) b.c.push(sk.r, sk.g, sk.b, ROUGH.skin);
      else if (kind === 'eye' || !Co) b.c.push(1, 1, 1, ROUGH[kind]);
      else b.c.push(Co.getX(i), Co.getY(i), Co.getZ(i), ROUGH[kind]);
      return b.p.length / 3 - 1;
    };
    for (let i = 0; i < N; i++) {
      let k = 0;
      for (let j = 0; j < 4; j++) if (isHead[si.getComponent(i, j)]) k += sw.getComponent(i, j);
      where[i] = k > 0.5 ? 1 : 0;
    }
    const ix = ge.index!.array;
    for (let t = 0; t < ix.length; t += 3) {
      const h = where[ix[t]] + where[ix[t + 1]] + where[ix[t + 2]] > 1,
        b = h ? out.head : out.body;
      for (let j = 0; j < 3; j++) {
        const i = ix[t + j];
        // a vertex on the line between neck and head is needed on both sides of it
        if ((where[i] === 1) === h) {
          if (map[i] < 0) map[i] = put(i, b);
          b.i.push(map[i]);
        } else b.i.push(put(i, b));
      }
    }
  }
  tex!.needsUpdate = true;
  // hats and hands
  const add = (q: Builder, m: THREE.Matrix4, b: Buf) => {
    const mats = q.gs.values() as Iterable<any>;
    nm.getNormalMatrix(m);
    for (const e of mats) {
      const o = b.p.length / 3,
        r = e.mat === TAG ? 0.8 : ((e.mat as THREE.MeshStandardMaterial).roughness ?? 0.8);
      for (let i = 0; i < e.p.length; i += 3) {
        v.set(e.p[i], e.p[i + 1], e.p[i + 2]).applyMatrix4(m);
        n.set(e.n[i], e.n[i + 1], e.n[i + 2])
          .applyMatrix3(nm)
          .normalize();
        b.p.push(v.x, v.y, v.z);
        b.n.push(n.x, n.y, n.z);
        b.c.push(e.c[i], e.c[i + 1], e.c[i + 2], r);
        const w = WHITE(0, 0);
        e.mat === TAG ? b.u.push(e.u[(i / 3) * 2], e.u[(i / 3) * 2 + 1]) : b.u.push(w[0], w[1]);
      }
      for (const i of e.i) b.i.push(i + o);
    }
  };
  const B = a.B.bones as any,
    H = s.look.h,
    hh = (a.B as any).hh as number,
    ear = a.B.dim.ear as number[],
    m = new THREE.Matrix4();
  if (s.hat) {
    const q = new Builder();
    HATS[s.hat[0]](q, s.hat[1], s.hat[2] || s.hat[1]);
    m.makeScale(hh, hh, hh).setPosition(0, ear[1] + 0.015 * hh, ear[2] + 0.035 * hh);
    add(q, m.premultiply(B.head.matrixWorld), out.head);
  }
  const sc = H / 1.75,
    /** the open palm: x to their left, y out of it, z to the finger tips */
    palm = (side: 'R' | 'L') => {
      const q = side === 'L' ? 1 : -1;
      return new THREE.Matrix4()
        .makeBasis(V(0, 0, q), V(-q, 0, 0), V(0, -1, 0))
        .setPosition(-q * 0.0125 * H, -0.052 * H, 0.004 * H)
        .premultiply(B['ha' + side].matrixWorld);
    },
    /** the closed hand, upright */
    grip = (side: 'R' | 'L') => {
      const p = V(0, -0.05 * H, 0.008 * H).applyMatrix4(B['ha' + side].matrixWorld);
      return new THREE.Matrix4().makeScale(sc, sc, sc).setPosition(p);
    };
  for (const [k, at, c] of s.has || []) {
    if (k === 'lantern' || (seated && (at === 'back' || at === 'foot' || at.endsWith('!')))) continue;
    const q = new Builder();
    PROPS[k](q, c || '#8a5a34');
    if (at === 'foot') m.makeTranslation(0.52, 0, 0.16);
    else if (at === 'open') m.copy(palm(left?.hand || 'R'));
    else if (at === 'R!' || at === 'L!') m.copy(grip(at[0] as 'R' | 'L'));
    else {
      m.makeScale(sc, sc, sc);
      if (at === 'R' || at === 'L') m.setPosition(0, -0.045 * H, 0.01 * H);
      m.premultiply(B[{ R: 'haR', L: 'haL', chest: 'chest', back: 'chest', hip: 'hips' }[at as 'R' | 'L' | 'chest' | 'back' | 'hip']].matrixWorld);
    }
    add(q, m, out.body);
  }
  let hand: THREE.Matrix4 | undefined;
  if (left) {
    hand =
      left.how === 'hang' && !seated
        ? grip(left.hand)
        : left.how === 'chest'
          ? new THREE.Matrix4().makeScale(sc, sc, sc).premultiply(B.chest.matrixWorld)
          : palm(left.hand);
    if (got) add(thing(s.year, hand), hand, out.body);
  }
  const geo = (b: Buf, off: THREE.Vector3) => {
      const ge = new THREE.BufferGeometry();
      for (let i = 0; i < b.p.length; i += 3) {
        b.p[i] -= off.x;
        b.p[i + 1] -= off.y;
        b.p[i + 2] -= off.z;
      }
      ge.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
      ge.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
      ge.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2));
      ge.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 4));
      ge.setIndex(b.i);
      ge.computeBoundingSphere();
      ge.userData.keep = true;
      return ge;
    },
    neck = new THREE.Vector3().setFromMatrixPosition(B.head.matrixWorld),
    r: Baked = { body: geo(out.body, V()), head: geo(out.head, neck), neck, hand, got, pose };
  // the figure itself was only a pattern
  a.B.meshes.forEach((o) => o.geometry.dispose());
  a.B.mats.forEach((q: any) => {
    if (q.map && q === a.B.mats[0]) q.map.dispose();
    q.dispose();
  });
  if (!pose) cache.set(id, r);
  return r;
}
/** a group that stands somewhere, with a head of its own */
export interface Person extends THREE.Group {
  userData: {
    yaw: number;
    head: number;
    col: any;
    who: Soul;
    h: THREE.Object3D;
    /** where the head wants to be, against the body: left and right, up and down */
    ty: number;
    tx: number;
    /** how fast it gets there */
    k: number;
    wait: number;
    /** the body turns as well when the head alone cannot */
    by: number | null;
    b: Baked;
  };
}
/** Put one of the thirty-six somewhere: `person(w, 1971, x, z, yaw)`. Finds the ground by itself */
export function person(w: World, who: number | Soul, x: number, z: number, yaw: number, pose?: (a: Actor) => void): Person {
  const s = typeof who === 'number' ? soul(who)! : who,
    b = bake(s, pose),
    g = new THREE.Group() as Person,
    h = new THREE.Group(),
    body = new THREE.Mesh(b.body, skin()),
    head = new THREE.Mesh(b.head, skin());
  h.position.copy(b.neck);
  h.rotation.order = 'YXZ';
  h.add(head);
  g.add(body, h);
  for (const m of [body, head]) {
    m.castShadow = m.receiveShadow = true;
  }
  g.position.set(x, w.phys.ground(x, z, 4), z);
  g.rotation.y = yaw;
  w.scene.add(g);
  (w.obj.stills ||= []).push(g);
  (w.obj.who ||= new Set()).add(s);
  g.userData = {
    yaw,
    head: 1.5,
    col: w.phys.cyl(x, z, 0.26, g.position.y, g.position.y + 1.7, { nocam: true } as any),
    who: s,
    h,
    ty: 0,
    tx: 0,
    k: 1.6,
    wait: 0,
    by: null,
    b,
  };
  if (!w.obj.gazing) {
    w.obj.gazing = true;
    w.ups.push((dt) => heads(w, dt));
  }
  return g;
}
/** Somebody gets back what they put down, now: their thing is in their hand. False if they are not here or already have it */
export function give(w: World, year: number) {
  const g = people(w).find((q) => q.userData.who.year === year),
    b = g?.userData.b;
  if (!g || !b || b.got || !b.hand) return false;
  const s = g.userData.who,
    was = hands.all;
  hands.all = true;
  const n = bake(s, b.pose);
  hands.all = was;
  (g.children[0] as THREE.Mesh).geometry = n.body;
  g.userData.b = n;
  return true;
}
const people = (w: World) => ((w.obj.stills || []) as Person[]).filter((g) => g.userData.who);
function heads(w: World, dt: number) {
  for (const g of people(w)) {
    if (!g.visible) continue;
    const u = g.userData,
      far = Math.hypot(g.position.x - E.cam.position.x, g.position.z - E.cam.position.z) > 17;
    for (const m of g.children[0].type === 'Mesh' ? [g.children[0], u.h.children[0]] : []) m.castShadow = !far;
    if ((u.wait -= dt) > 0) continue;
    u.h.rotation.y = damp(u.h.rotation.y, u.ty, u.k, dt);
    u.h.rotation.x = damp(u.h.rotation.x, u.tx, u.k, dt);
    if (u.by !== null) {
      g.rotation.y += wrapA(u.by - g.rotation.y) * (1 - Math.exp(-u.k * 0.7 * dt));
      if (Math.abs(wrapA(u.by - g.rotation.y)) < 0.01) u.by = null;
    }
  }
}
/**
 * They all look at one place, slowly and together, and that is all they do. `null` lets them look straight ahead again.
 * `body: true` turns the shoulders too when the place is behind somebody; `k` is how fast (1.6 is slow); `quiet` leaves out the sound.
 */
export function gaze(
  w: World,
  to: THREE.Vector3 | [number, number, number] | 'me' | null,
  o: { k?: number; body?: boolean; quiet?: boolean; only?: (p: Person) => boolean } = {},
) {
  const q = to === 'me' ? E.player.pos.clone().setY(E.player.pos.y + 1.2) : Array.isArray(to) ? V(...to) : to,
    l = people(w).filter((p) => p.visible && (!o.only || o.only(p)));
  l.forEach((g, i) => {
    const u = g.userData;
    u.k = o.k ?? 1.6;
    u.wait = ((i * 7) % 5) * 0.03;
    if (!q) {
      u.ty = u.tx = 0;
      return;
    }
    const dx = q.x - g.position.x,
      dz = q.z - g.position.z,
      d = Math.hypot(dx, dz),
      a = wrapA(Math.atan2(dx, dz) - g.rotation.y),
      turn = o.body && Math.abs(a) > 1.1 ? a - Math.sign(a) * 0.5 : 0;
    u.by = turn ? g.rotation.y + turn : null;
    u.ty = clamp(a - turn, -1.25, 1.25);
    u.tx = clamp(-Math.atan2(q.y - (g.position.y + g.userData.h.position.y), Math.max(0.5, d)), -0.5, 0.4);
  });
  if (!o.quiet && l.length > 2) A.sfx('creak', { v: 0.16, r: 0.42, rev: 1.6 });
  return l.length;
}
/** The other way: every head goes as far round as it was, on the other side */
export const otherWay = (w: World, k = 1.6) => people(w).forEach((g) => ((g.userData.ty *= -1), (g.userData.k = k)));
/**
 * Stand everybody who is not here yet where they stopped (thirtysix.ts, `at`), a few on every frame. Gives back a promise.
 * `keep` false leaves somebody out. Not used by any scene by itself: they would be in the way of people who have to hide.
 */
export function standAll(w: World, keep: (s: Soul) => boolean = () => true): Promise<Person[]> {
  const todo = thirtySix.filter((s) => s.stands !== false && !w.obj.who?.has(s) && keep(s)),
    out: Person[] = [];
  return new Promise((res) => {
    const f = () => {
      const s = todo.shift();
      if (!s) {
        w.ups = w.ups.filter((u) => u !== f);
        return res(out);
      }
      out.push(person(w, s, ...s.at));
    };
    w.ups.push(f);
    if (!todo.length) f();
  });
}
/** Somebody of a year, if they are standing in this world */
export const find = (w: World, year: number) => people(w).find((g) => g.userData.who.year === year) || null;
/**
 * They stand, and now and then something makes them look: the boat overhead, the bell, you. Then the other way. Returns a function that ends it.
 */
export function restless(w: World, o: { every?: number; at?: [number, number, number][] } = {}) {
  const at = o.at || [
    [0, 9, 31],
    [0, 5, -80],
  ];
  let t = 6,
    i = 0,
    up = false;
  const f = (dt: number) => {
    const bo = w.obj.boat;
    // a boat goes over, and thirty-six faces go with it
    if (bo && bo.state && bo.state !== 'away' && bo.group) {
      up = true;
      gaze(w, bo.group.position, { quiet: true, k: 1.2 });
      t = 5;
      return;
    }
    if (up) {
      up = false;
      gaze(w, null, { quiet: true });
    }
    if ((t -= dt) > 0) return;
    t = (o.every ?? 14) * (0.8 + 0.4 * Math.random());
    const k = i++ % 4;
    if (k === 0) gaze(w, at[0]);
    else if (k === 1) gaze(w, at[1]);
    else if (k === 2) gaze(w, 'me');
    else gaze(w, null, { quiet: true });
  };
  w.ups.push(f);
  return () => {
    w.ups = w.ups.filter((u) => u !== f);
    gaze(w, null, { quiet: true });
  };
}
/** Dressed people who stopped. `era` is the year without its century, and picks the person: 71 is Dorothy Voss. With a `look`, or for 1986, it is a stranger from a seed */
export function still(w: World, x: number, z: number, yaw: number, seed: number, era: number, look?: any, pose?: (a: Actor) => void): THREE.Group {
  if (!look && era <= 85 && era >= 51) {
    // the same person cannot be in two places. The next year stands in
    for (let k = 0; k < 35; k++) {
      const s = soul(1951 + ((era - 51 + k) % 35));
      if (!s || s.stands === false || s.year === 1951 || s.year === 1984 || w.obj.who?.has(s)) continue;
      return person(w, s, x, z, yaw, pose);
    }
  }
  return stranger(w, x, z, yaw, seed, era, look, pose);
}
function stranger(w: World, x: number, z: number, yaw: number, seed: number, era: number, look?: any, pose?: (a: Actor) => void): THREE.Group {
  const a = new Actor((pose ? 'folk' : 'still') + seed, look || folk(seed, era, 0.42));
  a.an.mode = 'still';
  a.expr('still');
  pose?.(a);
  a.root.position.set(0, 0, 0);
  a.root.rotation.set(0, 0, 0);
  for (let i = 0; i < 3; i++) a.an.update(0.4, a.root);
  a.root.updateMatrixWorld(true);
  const g = new THREE.Group(),
    p = new THREE.Vector3(),
    n = new THREE.Vector3(),
    nm = new THREE.Matrix3(),
    bm = new THREE.Matrix4();
  a.root.traverse((o: any) => {
    if (!o.isMesh && !o.isSkinnedMesh) return;
    const geo = (o.geometry as THREE.BufferGeometry).clone();
    if (o.isSkinnedMesh) {
      const P = geo.attributes.position as THREE.BufferAttribute,
        Nn = geo.attributes.normal as THREE.BufferAttribute,
        si = geo.attributes.skinIndex as any,
        sw = geo.attributes.skinWeight as any,
        M = o.skeleton.bones.map((bn: any, i: number) =>
          new THREE.Matrix4().multiplyMatrices(bn.matrixWorld, o.skeleton.boneInverses[i]).multiply(o.bindMatrix),
        );
      for (let i = 0; i < P.count; i++) {
        bm.elements.fill(0);
        for (let k = 0; k < 4; k++) {
          const wt = sw.getComponent(i, k);
          if (!wt) continue;
          const e = M[si.getComponent(i, k)].elements;
          for (let q = 0; q < 16; q++) bm.elements[q] += e[q] * wt;
        }
        p.fromBufferAttribute(P, i).applyMatrix4(bm);
        P.setXYZ(i, p.x, p.y, p.z);
        nm.setFromMatrix4(bm);
        n.fromBufferAttribute(Nn, i).applyMatrix3(nm).normalize();
        Nn.setXYZ(i, n.x, n.y, n.z);
      }
      geo.deleteAttribute('skinIndex');
      geo.deleteAttribute('skinWeight');
    } else geo.applyMatrix4(o.matrixWorld);
    const q = new THREE.Mesh(geo, o.material);
    q.castShadow = q.receiveShadow = q.frustumCulled = true;
    geo.computeBoundingSphere();
    g.add(q);
  });
  g.position.set(x, w.phys.ground(x, z, 4), z);
  g.rotation.y = yaw;
  w.scene.add(g);
  (w.obj.stills ||= []).push(g);
  g.userData = { yaw, head: 1.5, col: w.phys.cyl(x, z, 0.26, g.position.y, g.position.y + 1.7, { nocam: true } as any) };
  return g;
}
