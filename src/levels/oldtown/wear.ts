// What the thirty-six wear on their heads and carry about: hats, an accordion, a sign that says STOP. Drawn into the one solid body of whoever has it (people.ts).
import * as THREE from 'three';
import type { Builder } from '../../gfx/builder';
import { patch } from '../../gfx/materials';
import { F, fit } from '../../kit/signs';
import { clamp, lerp, PI, smooth, TAU } from '../../core/util';
import { matt, shiny } from './common';
/* ---- small pictures ---- */
const GROUND = {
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
export type Tag = keyof typeof GROUND;
const TAGS = Object.keys(GROUND) as Tag[],
  /** one picture, and the whole sheet of them */ Q = 196,
  SW = 1024,
  SH = 512;
/** a picture on something: its corners, bottom left first, a hair in front of the thing */
export interface Pict {
  t: Tag;
  p: THREE.Vector3[];
  n: THREE.Vector3;
}
const picts = new WeakMap<Builder, Pict[]>();
export const pictsOf = (q: Builder) => picts.get(q) || [];
/** From far away it is a patch of its own colour. Close up the picture itself lies over it */
export const tag = (q: Builder, t: Tag, x: number, y: number, z: number, w: number, h: number) => {
  q.use(matt(), GROUND[t]);
  q.pic(x, y, z, w, h, 0, 0, 1, 1);
  const f = z + 0.0018,
    c = [-0.5, 0.5].flatMap((v) => [-0.5, 0.5].map((u) => q.world(x + u * w, y + v * h, f))),
    l = picts.get(q) || [];
  l.push({
    t,
    p: c,
    n: q
      .world(x, y, f + 1)
      .sub(q.world(x, y, f))
      .normalize(),
  });
  picts.set(q, l);
};
export const tagUV = (t: Tag) => {
  const i = TAGS.indexOf(t),
    x = (i % 5) * 200,
    y = Math.floor(i / 5) * 200;
  return [(x + 3) / SW, 1 - (y + Q - 3) / SH, (x + Q - 3) / SW, 1 - (y + 3) / SH] as const;
};
let mt: THREE.MeshStandardMaterial | null = null;
export function tagMat() {
  if (mt) return mt;
  const cv = document.createElement('canvas');
  cv.width = SW;
  cv.height = SH;
  const g = cv.getContext('2d')!;
  TAGS.forEach((t, i) => {
    g.save();
    g.translate((i % 5) * 200, Math.floor(i / 5) * 200);
    g.beginPath();
    g.rect(0, 0, Q, Q);
    g.clip();
    g.fillStyle = GROUND[t];
    g.fillRect(0, 0, Q, Q);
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
  const tx = new THREE.CanvasTexture(cv);
  tx.colorSpace = THREE.SRGBColorSpace;
  tx.anisotropy = 4;
  return (mt = patch(
    new THREE.MeshStandardMaterial({ map: tx, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }),
    {},
  ) as THREE.MeshStandardMaterial);
}
/* ---- hats, and things in hands ---- */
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
export const HATS: Record<string, (q: Builder, c: string, c2: string) => void> = {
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
export const PROPS: Record<string, (q: Builder, c: string) => void> = {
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
