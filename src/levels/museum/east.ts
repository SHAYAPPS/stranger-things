// The first room: a kitchen without electricity, a shop where everything cost a nickel, a rope nobody may pull, and Mrs. Kivela's desk.
import * as THREE from 'three';
import { clamp, damp, PI, rng, TAU } from '../../core/util';
import { Builder } from '../../gfx/builder';
import { glow, mat } from '../../gfx/materials';
import { at, blk, china, chr, cloth, coat, pnt, radiator, wd, woodChair } from '../school/stuff';
import { typing } from './art';
import { CASES } from './cases';
import { dummy } from './dummy';
import { A1, type Ctx, H, LONG, N0, S0, WIN } from './plan';
import * as X from './things';
export const ROPE = { x: 7.35, z: -0.55 },
  DESK = { x: 7.75, z: 2.95 },
  PHOTO = { z: -0.62, y: 1.56, w: 0.96 },
  BUCKET = { x: 8.42, z: -0.62 },
  PASTY = { x: 0.75, z: 0.5 };
/** small things that move by themselves get their own little group, and no shadow */
export const part = (w: Ctx['w'], f: (b: Builder) => void, x = 0, y = 0, z = 0, yaw = 0) => {
  const b = new Builder(),
    g = new THREE.Group();
  b.cast = false;
  f(b);
  g.add(b.build());
  g.traverse((m: any) => (m.matrixAutoUpdate = true));
  g.position.set(x, y, z);
  g.rotation.y = yaw;
  w.scene.add(g);
  return g;
};
export function east(c: Ctx) {
  const { w, art, glass } = c,
    /** the opal lamps and the small lamps in the cases: two materials for the whole floor */
    lens = glow('#ffe2b8', 1.35),
    strip = glow('#ffe8c4', 1.5);
  c.area(
    'north',
    (p) => p.y > -1.2 && (p.x > -0.4 || p.z > 1.2),
    (b) => {
      kitchen(c, b);
      shop(c, b);
      // ---- the long case
      const L = LONG;
      at(b, L.x, 0, L.z, 0, () => {
        X.vitrine(b, glass, { w: L.w, d: L.d, y: L.y, top: L.top, wall: true, doors: 4 });
        art.hang(b, 'case3', 0, L.y - 0.045, L.d / 2 + 0.004, 0.3);
        b.use(strip);
        b.box(0, L.top - 0.05, L.d / 2 - 0.06, L.w - 0.3, 0.012, 0.02);
        b.use(chr(), X.BRASS);
        b.box(0, L.top - 0.042, L.d / 2 - 0.052, L.w - 0.26, 0.016, 0.05);
        /* it says so on two little chains */
        const y = L.top - 0.24;
        for (const s of [1, -1]) b.bar(s * 0.21, y + 0.035, 0.1, s * 0.21, L.top - 0.03, 0.1, 0.0016, 4);
        b.use(wd(), '#5c3a20');
        b.box(0, y - 0.041, 0.096, 0.55, 0.082, 0.006);
        art.hang(b, 'w:touch', 0, y, 0.1006, 0.53);
        /* one mitten. If you have the other, ask at the desk */
        b.use(chr(), '#b8b4a8');
        b.sphere(0, 1.07, -L.d / 2 + 0.03, 0.005);
        at(b, 0, 1.05, -L.d / 2 + 0.035, 0, X.redMitten);
        art.hang(b, 'w:mitten', 0, 0.815, -L.d / 2 + 0.018, 0.24);
      });
      const put = (id: string, y: number, f: (b: Builder) => void, yaw = 0, z = -3.48) => {
        const q = CASES.find((k) => k.id === id)!;
        if (y > L.y) {
          b.use(wd(), '#8a5a30');
          b.box(q.at[0], L.y, z, 0.36, y - L.y, 0.3, { r: 0.008 });
        }
        at(b, q.at[0], y + 0.001, z, yaw, f);
      };
      put('churn', L.y, X.churn);
      put('pot', L.y + 0.2, X.pot, 0.35);
      put('washer', L.y, X.washer, -0.25);
      put('pail', L.y + 0.2, (q) => X.pail(q, art), -0.2);
      for (const k of CASES) if (k.swap || k.id === 'toaster' || k.id === 'peeler') X.caseCard(b, art, k, k.swap ? 0.31 : 0.23);
    },
  );
  w.light(L_.x - 0.75, LONG.top - 0.16, LONG.z + 0.42, '#ffdca8', 2.6, 2.6, { tag: 'a', pri: 1 });
  c.area(
    'a',
    (p) => p.x > -4.6 && p.y > -1.7,
    (b) => {
      // ---- between the windows: something to grate cabbage with, and something to play at weddings
      for (const [id, f] of [
        ['kantele', X.kantele],
        ['board', X.board],
      ] as [string, (b: Builder) => void][]) {
        const q = CASES.find((k) => k.id === id)!;
        at(b, q.at[0], q.at[1], S0 - 0.012, PI, () => {
          f(b);
          b.use(chr(), '#8a867c');
          b.sphere(0, id === 'board' ? 0.27 : 0.345, 0.02, 0.007);
        });
      }
      for (const k of CASES) if (!k.swap && k.at[0] > 0 && k.at[2] > -2) X.caseCard(b, art, k, k.tilt ? 0.27 : 0.23);
      // ---- a table with a lid of glass
      at(b, 6.15, 0, 1.3, 0, () => X.vitrine(b, glass, { w: 2.0, d: 0.75, y: 0.88, top: 1.1, legs: true, felt: '#5a2f2a' }));
      at(b, 5.5, 0.881, 1.24, 0.25, X.egg);
      at(b, 6.15, 0.881, 1.24, -0.12, X.hook);
      at(b, 6.8, 0.881, 1.24, 0.35, X.iron);
      // ---- the hat and the umbrella
      at(b, 5.55, 0, 3.43, PI, () => {
        X.vitrine(b, glass, { w: 2.1, d: 0.66, y: 0.74, top: 1.72, wall: true, doors: 3 });
        /* a head to put it on */
        b.use(pnt(), '#d8ccb0');
        b.cyl(0.5, 0.74, 0.0, 0.07, 0.055, 0.03, 14);
        b.cyl(0.5, 0.77, 0.0, 0.035, 0.03, 0.06, 10);
        b.sphere(0.5, 0.92, 0.0, 0.08, 0.105, 0.09, 14, 10);
        at(b, 0.5, 0.955, 0, 0.1, X.hat);
        at(b, -0.5, 0.741, 0, 0.2, X.swift);
      });
      // ---- a pasty. It has a pillar of its own
      at(b, PASTY.x, 0, PASTY.z, PI / 2, () => {
        b.use(pnt(), '#c8bca0');
        b.box(0, 0, 0, 0.42, 0.08, 0.42, { r: 0.01 });
        b.box(0, 0.08, 0, 0.34, 0.86, 0.34, { r: 0.006 });
        b.box(0, 0.94, 0, 0.42, 0.05, 0.42, { r: 0.012 });
        b.use(cloth(), '#5a2f2a');
        b.cyl(0, 0.99, 0, 0.165, 0.165, 0.012, 24);
        at(b, 0, 1.002, 0, 0, X.pasty);
        b.cast = b.recv = false;
        b.use(glass.m);
        b.lathe(
          0,
          1.0,
          0,
          [
            [0.15, 0],
            [0.15, 0.13],
            [0.142, 0.19],
            [0.11, 0.245],
            [0.06, 0.275],
            [0.001, 0.284],
          ],
          24,
        );
        b.cast = b.recv = true;
        b.use(chr(), X.BRASS);
        b.sphere(0, 1.296, 0, 0.014);
        b.solid(0, 0, 0, 0.4, 1.28, 0.4, { nocam: true });
      });
      // ---- the last class. A frame, a lamp of its own, and its card
      at(b, 0.0, 0, PHOTO.z, PI / 2, () => {
        const W = PHOTO.w,
          h = W / art.ratio('class'),
          y = PHOTO.y;
        b.use(wd(), '#4a2c18');
        for (const s of [1, -1]) {
          b.box(0, y + (s * (h + 0.05)) / 2 - 0.03, 0.02, W + 0.12, 0.06, 0.04, { r: 0.01 });
          b.box((s * (W + 0.05)) / 2, y - h / 2, 0.02, 0.06, h, 0.04, { r: 0.01 });
        }
        art.hang(b, 'class', 0, y, 0.012, W);
        art.hang(b, 'w:photo', 0, y - h / 2 - 0.16, 0.006, 0.62);
        b.cast = b.recv = false;
        b.use(glass.m);
        b.pic(0, y, 0.026, W, h);
        b.cast = b.recv = true;
        b.use(chr(), X.BRASS);
        b.tube(
          [
            [0, y + h / 2 + 0.05, 0.02],
            [0, y + h / 2 + 0.15, 0.06],
            [0, y + h / 2 + 0.17, 0.17],
          ],
          0.006,
          6,
        );
        b.push()
          .t(-0.16, y + h / 2 + 0.165, 0.18)
          .rz(-PI / 2);
        b.cyl(0, 0, 0, 0.02, 0.02, 0.32, 10);
        b.pop();
        b.use(strip);
        b.box(0, y + h / 2 + 0.141, 0.18, 0.28, 0.006, 0.02);
      });
      desk(c, b);
      // ---- two opal lamps
      for (const [x, z] of LAMPS) X.pendant(b, lens, x, 2.5, z, H);
      // ---- radiators, and what stands on them
      for (const x of WIN.a) at(b, x, 0, S0 - 0.14, PI, () => radiator(b, 15, 0.62, '#b8ac90'));
      b.use(china(), '#a85a3a');
      b.cyl(WIN.a[1] + 0.4, WIN.y0, S0 + 0.02, 0.05, 0.07, 0.11, 14);
      b.use(cloth(), '#5a7a42');
      const r = rng(3);
      for (let i = 0; i < 16; i++) {
        const a = i * 2.4,
          R = r.r(0.05, 0.14);
        b.push()
          .t(WIN.a[1] + 0.4, WIN.y0 + 0.11, S0 + 0.02)
          .ry(a)
          .rz(-0.5 - R * 3);
        b.sphere(0, 0.07, 0, 0.022, 0.075, 0.005, 6, 5);
        b.pop();
      }
      b.use(cloth(), '#c03a5a');
      for (const [x, y] of [
        [0.36, 0.26],
        [0.44, 0.24],
        [0.41, 0.29],
      ])
        b.sphere(WIN.a[1] + x, WIN.y0 + y, S0 - 0.02, 0.018, 0.014, 0.018, 7, 5);
      // ---- a bucket. It has its own card, because people kept asking
      at(b, BUCKET.x, 0, BUCKET.z, 0, () => {
        b.use(chr(), '#8f9694');
        b.cyl(0, 0, 0, 0.115, 0.15, 0.25, 20, { cap: false });
        b.cyl(0, 0.246, 0, 0.153, 0.153, 0.008, 20, { cap: false });
        b.tube(
          Array.from({ length: 9 }, (_, i) => [
            Math.cos((i / 8) * PI) * 0.152,
            0.23 - Math.sin((i / 8) * PI) * 0.1,
            0.02 + Math.sin((i / 8) * PI) * 0.12,
          ]),
          0.004,
          5,
        );
        b.use(mat(null, { rough: 0.05, env: 1.6, key: 'museum-water' }), '#3a3f3c');
        b.cyl(0, 0.11, 0, 0.131, 0.131, 0.001, 20);
        b.solid(0, 0, 0, 0.28, 0.24, 0.28, { nocam: true });
        art.hang(b, 'w:bucket', 0, 0.15, 0.139, 0.17);
      });
      /* what comes through the ceiling above it */
      b.use(mat(null, { rough: 1, transparent: true, opacity: 0.34, key: 'museum-stain' }), '#7a5426');
      b.cast = false;
      for (const [x, z, R] of [
        [0, 0, 0.34],
        [0.26, 0.16, 0.2],
        [-0.2, 0.2, 0.17],
        [0.02, 0.02, 0.21],
      ]) {
        b.push()
          .t(BUCKET.x + x, H - 0.003 - R * 0.004, BUCKET.z + z)
          .rx(PI);
        b.cyl(0, 0, 0, R, R, 0, 22);
        b.pop();
      }
      b.cast = true;
      // ---- by the door: her coat, her real umbrella, two switches, the duster on its nail
      at(b, A1 - 0.32, 0, S0 - 0.34, -2.4, () => {
        b.use(wd(), '#5c3219');
        b.cyl(0, 0, 0, 0.2, 0.17, 0.035, 16);
        b.cyl(0, 0.03, 0, 0.022, 0.018, 1.72, 10);
        b.sphere(0, 1.77, 0, 0.03);
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * TAU + 0.4;
          b.tube(
            [
              [0, 1.6, 0],
              [Math.sin(a) * 0.12, 1.56, Math.cos(a) * 0.12],
              [Math.sin(a) * 0.17, 1.64, Math.cos(a) * 0.17],
            ],
            0.011,
            6,
          );
        }
        b.solid(0, 0, 0, 0.3, 1.8, 0.3, { nocam: true });
        b.use(cloth(), '#6a3a4a');
        b.sphere(-0.11, 1.68, -0.06, 0.12, 0.028, 0.11, 14, 7);
        b.sphere(-0.11, 1.71, -0.06, 0.075, 0.06, 0.07, 12, 7);
        b.col('#2a2024');
        b.cyl(-0.11, 1.69, -0.06, 0.076, 0.074, 0.02, 14, { cap: false });
        b.push().t(0.02, 1.6, 0.05).ry(0.25);
        coat(b, '#4a5a4a', { L: 0.98, W: 0.2, seed: 7 });
        b.pop();
        /* a real umbrella, for comparison */
        b.use(cloth(), '#2a2c34');
        b.push().t(0.2, 0.32, -0.1).rz(0.1);
        b.cyl(0, 0, 0, 0.012, 0.036, 0.5, 9);
        b.cyl(0, 0.5, 0, 0.036, 0.014, 0.06, 9);
        b.use(wd(), '#8a5a30');
        b.tube(
          [
            [0, 0.55, 0],
            [0, 0.7, 0],
            [0.02, 0.745, 0],
            [0.055, 0.745, 0],
            [0.07, 0.71, 0],
          ],
          0.0085,
          6,
        );
        b.pop();
      });
      at(b, A1 - 0.004, 0, 0, -PI / 2, () => {
        /* x runs along the wall here: z = x */
        b.use(pnt(), '#e8dcc0');
        b.box(2.32, 1.22, 0.004, 0.15, 0.12, 0.012, { r: 0.004 });
        b.use(blk(), '#2a2622');
        for (const s of [1, -1]) {
          b.push()
            .t(2.32 + s * 0.035, 1.28, 0.012)
            .rx(s > 0 ? -0.5 : 0.5);
          b.box(0, -0.008, 0, 0.012, 0.016, 0.022, { r: 0.003 });
          b.pop();
        }
        art.hang(b, 'w:switch', 2.32, 1.13, 0.004, 0.17);
        art.hang(b, 'w:duster', 2.74, 1.62, 0.004, 0.19);
        b.use(chr(), '#8a867c');
        b.sphere(2.74, 1.52, 0.02, 0.007);
      });
    },
  );
  // ---- light
  const lamps = LAMPS.map(([x, z], i) => {
      glass.lamp(i, x, 2.5, z);
      return w.light(x, 2.42, z, '#ffdba6', 7.2, 6.4, { tag: 'a', pri: 1.4 });
    }),
    photo = w.light(0.34, PHOTO.y + 0.42, PHOTO.z, '#ffdca8', 1.5, 2.1, { tag: 'a', pri: 1.1 });
  /* the pumpkin hangs from one nail: you can lift its lower edge and look behind it */
  const PW = 0.56,
    PH = PW / art.ratio('pumpkin'),
    top = 1.78 + PH / 2 + 0.03,
    pic = part(
      w,
      (b) => {
        b.cast = false;
        b.use(wd(), '#4a2c18');
        for (const s of [1, -1]) {
          b.box(0, -0.03 - PH / 2 + (s * (PH + 0.03)) / 2 - 0.02, 0.014, PW + 0.07, 0.04, 0.028, { r: 0.006 });
          b.box((s * (PW + 0.03)) / 2, -0.03 - PH, 0.014, 0.04, PH, 0.028, { r: 0.006 });
        }
        art.hang(b, 'pumpkin', 0, -0.03 - PH / 2, 0.01, PW);
      },
      DESK.x - 0.1,
      top,
      S0,
      PI,
    ),
    pumpkin = {
      /** the middle of the photograph */
      at: new THREE.Vector3(DESK.x - 0.1, 1.78, S0 - 0.03),
      /** the wall behind it, where something can hang and nobody would know */
      behind: new THREE.Vector3(DESK.x - 0.1, 1.72, S0 - 0.008),
      /** 0 it hangs, 1 somebody holds up its lower edge */
      lift: (k: number) => void (pic.rotation.x = -0.85 * k),
      want: 0,
    };
  w.ups.push((dt) => {
    const k = pic.rotation.x / -0.85;
    if (Math.abs(k - pumpkin.want) > 0.001) pumpkin.lift(damp(k, pumpkin.want, 6, dt));
  });
  const duster = part(w, X.duster, A1 - 0.012, 1.5, 2.74, -PI / 2),
    rope = bellRope(c),
    till = register(c),
    type = typeCard(c);
  /* a drop every now and then, for the sake of the bucket */
  const drip = { n: 4, at: new THREE.Vector3(BUCKET.x, 0.2, BUCKET.z), on: c.day === 'thu', cb: null as null | (() => void) },
    d = part(w, (b) => {
      b.use(mat(null, { rough: 0.05, env: 1.6, key: 'museum-water' }), '#c8d4d0');
      b.sphere(0, 0, 0, 0.006, 0.011, 0.006, 7, 6);
    });
  let y = -1,
    v = 0;
  w.ups.push((dt) => {
    if (y < 0) {
      if (d.visible) d.visible = false;
      if (drip.on && (drip.n -= dt) < 0) {
        y = H - 0.02;
        v = 0;
        drip.n = 5 + ((y * 7919 + w.r() * 5) % 5);
        d.visible = true;
      }
      return;
    }
    v += 9.8 * dt;
    y -= v * dt;
    d.position.set(BUCKET.x + 0.02, y, BUCKET.z);
    if (y < 0.12) {
      y = -1;
      drip.cb?.();
    }
  });
  return { lens, strip, lamps, photo, duster, rope, till, type, drip, pumpkin };
}
const L_ = LONG;
/** where the opal lamps hang */
export const LAMPS: [number, number][] = [
  [1.75, -1.12],
  [6.1, -0.75],
];
/** the way people who were not there remember it */
function kitchen(c: Ctx, b: Builder) {
  const { w, art } = c,
    Y = 0.1,
    x0 = 0.02,
    x1 = 3.36,
    zf = -2.06,
    n = N0 + 0.03;
  b.use(wd(), '#6e4526');
  b.box((x0 + x1) / 2, 0, (N0 + zf) / 2, x1 - x0, Y - 0.004, zf - N0);
  b.solid((x0 + x1) / 2, 0, (N0 + zf) / 2, x1 - x0, Y, zf - N0);
  b.use(mat('lino', { rough: 0.8, key: 'school-lino' }), '#d8c49a');
  b.quad([x0, Y, zf - 0.03], [x1 - 0.03, Y, zf - 0.03], [x1 - 0.03, Y, N0], [x0, Y, N0]);
  /* a wall like on a stage. It stops when nobody is looking any more */
  b.use(mat('floral', { rough: 0.9, key: 'museum-floral' }), '#f0dcb8');
  b.box((x0 + x1) / 2, Y, N0 + 0.015, x1 - x0, 2.3, 0.03);
  b.use(pnt(), '#cfc8a4');
  b.box((x0 + x1) / 2, Y, n + 0.006, x1 - x0, 0.92, 0.014);
  for (let i = 0; i < 28; i++) b.box(x0 + 0.06 + i * 0.12, Y, n + 0.014, 0.008, 0.9, 0.004);
  b.col('#8a9a72');
  b.box((x0 + x1) / 2, Y + 0.92, n + 0.012, x1 - x0, 0.04, 0.03);
  // ---- the range
  at(b, 0.66, Y, N0 + 0.38, 0, () => {
    b.use(blk(), '#2c2a2a');
    for (const s of [1, -1]) for (const q of [1, -1]) b.box(s * 0.36, 0, q * 0.22, 0.05, 0.12, 0.05);
    b.box(0, 0.12, 0, 0.88, 0.6, 0.58, { r: 0.015 });
    b.box(0, 0.72, 0, 0.94, 0.04, 0.64, { r: 0.012 });
    b.box(0, 0.76, -0.27, 0.92, 0.5, 0.06, { r: 0.01 });
    b.box(0, 1.24, -0.2, 0.94, 0.03, 0.22, { r: 0.01 });
    b.cyl(-0.2, 1.27, -0.22, 0.07, 0.07, H - Y - 1.27, 14, { cap: false });
    b.col('#1c1a1a');
    b.box(0.13, 0.22, 0.292, 0.46, 0.36, 0.02, { r: 0.012 });
    b.box(-0.27, 0.4, 0.292, 0.24, 0.18, 0.02, { r: 0.01 });
    b.box(-0.27, 0.2, 0.292, 0.24, 0.12, 0.02, { r: 0.01 });
    for (const [x, z] of [
      [-0.28, 0.12],
      [0.02, 0.12],
      [0.3, 0.12],
      [-0.28, -0.12],
      [0.02, -0.12],
    ])
      b.cyl(x, 0.758, z, 0.095, 0.095, 0.006, 18);
    b.use(chr(), '#c8c4b4');
    b.bar(-0.44, 0.68, 0.34, 0.44, 0.68, 0.34, 0.011, 7);
    b.box(0.13, 0.52, 0.315, 0.3, 0.014, 0.02, { r: 0.004 });
    b.box(0.13, 0.335, 0.304, 0.2, 0.05, 0.004);
    b.box(-0.27, 0.485, 0.306, 0.1, 0.012, 0.014);
    /* two eggs that have been nearly done for eighteen years */
    b.use(blk(), '#2a2828');
    b.cyl(0.3, 0.765, 0.12, 0.1, 0.125, 0.03, 18, { cap: false });
    b.cyl(0.3, 0.767, 0.12, 0.1, 0.1, 0.004, 18);
    b.bar(0.4, 0.785, 0.17, 0.56, 0.8, 0.26, 0.009, 6);
    b.use(china(), '#f4efe2');
    b.sphere(0.27, 0.771, 0.13, 0.05, 0.008, 0.042, 12, 6);
    b.sphere(0.335, 0.771, 0.1, 0.044, 0.008, 0.048, 12, 6);
    b.col('#e8a83a');
    b.sphere(0.27, 0.777, 0.13, 0.018, 0.011, 0.018, 10, 6);
    b.sphere(0.337, 0.777, 0.1, 0.018, 0.011, 0.018, 10, 6);
    /* a kettle */
    b.col('#3f6a8a');
    b.lathe(
      -0.28,
      0.765,
      0.1,
      [
        [0.001, 0],
        [0.1, 0],
        [0.115, 0.04],
        [0.095, 0.11],
        [0.045, 0.145],
        [0.04, 0.15],
        [0.001, 0.165],
      ],
      18,
    );
    b.tube(
      [
        [-0.185, 0.81, 0.13],
        [-0.13, 0.85, 0.15],
        [-0.115, 0.905, 0.155],
      ],
      (t) => 0.018 - 0.008 * t,
      7,
    );
    b.use(blk(), '#1c1a18');
    b.tube(
      [
        [-0.36, 0.87, 0.08],
        [-0.36, 0.985, 0.08],
        [-0.28, 1.01, 0.1],
        [-0.2, 0.985, 0.12],
        [-0.2, 0.87, 0.12],
      ],
      0.007,
      6,
    );
    b.solid(0, 0, 0, 0.94, 1.3, 0.62, { nocam: true });
  });
  // ---- counter, shelf, window without a view
  const cx = 2.27,
    cw = 2.1;
  b.use(pnt(), '#d8d4b0');
  b.box(cx, Y + 0.08, N0 + 0.31, cw, 0.76, 0.5);
  b.use(blk(), '#3a3426');
  b.box(cx, Y, N0 + 0.29, cw - 0.06, 0.08, 0.46);
  b.use(wd(), '#b98148');
  b.box(cx, Y + 0.84, N0 + 0.32, cw + 0.04, 0.036, 0.56, { r: 0.008 });
  for (let i = 0; i < 5; i++) {
    const X_ = cx + (i - 2) * 0.41;
    b.use(pnt(), '#e2deba');
    b.box(X_, Y + 0.12, N0 + 0.564, 0.37, i % 2 ? 0.48 : 0.66, 0.014, { r: 0.005 });
    if (i % 2) b.box(X_, Y + 0.63, N0 + 0.564, 0.37, 0.16, 0.014, { r: 0.005 });
    b.use(china(), '#3f6a8a');
    b.sphere(X_ + (i % 2 ? 0 : 0.14), Y + (i % 2 ? 0.71 : 0.5), N0 + 0.58, 0.013, 0.013, 0.013, 8, 6);
  }
  b.solid(cx, Y, N0 + 0.3, cw, 0.88, 0.54, { nocam: true });
  const T = Y + 0.876;
  at(b, 1.86, 1.62, N0 + 0.03, 0, () => {
    b.use(glow('#ffdf9c', 0.75));
    b.pic(0, 0, 0.004, 0.66, 0.7);
    b.use(pnt(), '#efe8d0');
    for (const s of [1, -1]) {
      b.box(s * 0.35, -0.39, 0.015, 0.05, 0.78, 0.03);
      b.box(0, s * 0.37 - 0.025, 0.015, 0.75, 0.05, 0.03);
    }
    b.box(0, -0.35, 0.012, 0.022, 0.7, 0.016);
    b.box(0, -0.011, 0.012, 0.7, 0.022, 0.016);
    const u = art.uv('oilcloth');
    b.use(art.paper);
    for (const s of [1, -1])
      for (let i = 0; i < 8; i++) {
        const f = (k: number) => [s * (0.36 - k * 0.026), 0.028 + 0.013 * Math.sin(k * 2.1)],
          [xa, za] = f(i),
          [xb, zb] = f(i + 1),
          q = [
            [xa, za],
            [xb, zb],
          ];
        if (s > 0) q.reverse();
        const [[a0, d0], [a1, d1]] = q,
          U = (k: number) => u[0] + (u[2] - u[0]) * k;
        b.quad([a0, -0.4, d0], [a1, -0.4, d1], [a1, 0.36, d1], [a0, 0.36, d0], [U(0.02), u[1], U(0.27), u[1], U(0.27), u[3], U(0.02), u[3]]);
      }
    b.use(wd(), '#8a5a30');
    b.bar(-0.42, 0.37, 0.035, 0.42, 0.37, 0.035, 0.009, 6);
  });
  /* a shelf: five plates, one of them glued */
  b.use(wd(), '#b98148');
  b.box(2.86, 1.62, N0 + 0.13, 0.86, 0.022, 0.2);
  b.box(2.86, 1.98, N0 + 0.13, 0.86, 0.022, 0.2);
  for (const s of [1, -1]) b.box(2.86 + s * 0.42, 1.5, N0 + 0.12, 0.022, 0.52, 0.17);
  for (let i = 0; i < 4; i++) {
    b.use(china(), ['#e8e2d0', '#dfe4dc', '#e8e2d0', '#e4dcc4'][i]);
    b.push()
      .t(2.56 + i * 0.2, 1.742, N0 + 0.085)
      .rx(PI / 2 - 0.16);
    b.cyl(0, 0, 0, 0.06, 0.098, 0.012, 22);
    b.col('#3f6a8a');
    b.cyl(0, 0.0125, 0, 0.09, 0.09, 0.0008, 22);
    b.col('#e8e2d0');
    b.cyl(0, 0.0135, 0, 0.078, 0.078, 0.0008, 22);
    b.pop();
  }
  for (let i = 0; i < 5; i++) X.tin(b, art, [1, 4, 0, 3, 5][i], 2.54 + i * 0.16, 2.002, N0 + 0.14, 0.045, 0.12, 0.2 - i * 0.13);
  art.hang(b, 'cal51', 1.34, 1.66, n + 0.004, 0.26);
  // ---- on the counter: the letters
  at(b, 2.84, T, -3.5, 0.0, X.toaster);
  b.use(blk(), '#1c1a18');
  b.tube(
    [
      [2.94, T + 0.03, -3.52],
      [3.02, T + 0.008, -3.45],
      [3.1, T + 0.008, -3.38],
      [3.05, T + 0.008, -3.3],
      [3.17, T + 0.008, -3.28],
      [3.24, T + 0.012, -3.33],
    ],
    0.0045,
    5,
  );
  b.box(3.255, T + 0.002, -3.345, 0.028, 0.02, 0.034, { r: 0.004 });
  b.use(china(), '#d8c8a0');
  b.lathe(
    1.42,
    T,
    -3.5,
    [
      [0.001, 0.002],
      [0.075, 0],
      [0.14, 0.09],
      [0.145, 0.1],
      [0.13, 0.092],
      [0.07, 0.012],
      [0.001, 0.01],
    ],
    20,
  );
  b.use(wd(), '#a8713c');
  b.bar(1.42, T + 0.03, -3.5, 1.56, T + 0.2, -3.44, 0.008, 6);
  // ---- mother. She has been looking for the sugar since the room opened
  at(b, 2.1, Y, -2.96, PI, () =>
    dummy(b, art, {
      face: 3,
      h: 1.68,
      hair: 'waves',
      hc: '#3a2418',
      top: '#5f8a86',
      collar: '#f0e8d4',
      bottom: '#5f8a86',
      skirt: true,
      apron: '#efe6d0',
      lady: true,
      head: [0.1, 0.5, 0.06],
      L: [0.17, 0.98, 0.27],
      R: [-0.2, 0.98, 0.28],
    }),
  );
  /* the bow of the apron, at the back, where we are */
  at(b, 2.1, Y + 0.98, -2.96 + 0.1, 0, () => {
    b.use(cloth(), '#efe6d0');
    for (const s of [1, -1]) {
      b.push()
        .t(s * 0.045, 0.012, 0.012)
        .rz(s * 0.3);
      b.sphere(0, 0, 0, 0.046, 0.024, 0.012, 9, 6);
      b.pop();
      b.push()
        .t(s * 0.026, -0.09, 0.02)
        .rz(s * -0.12);
      b.box(0, -0.09, 0, 0.032, 0.2, 0.006);
      b.pop();
    }
    b.sphere(0, 0.01, 0.016, 0.014);
  });
  // ---- the table
  at(b, 1.58, Y, -2.53, 0, () => {
    b.use(wd(), '#a8713c');
    b.box(0, 0.725, 0, 0.98, 0.028, 0.54, { r: 0.01 });
    b.box(0, 0.64, 0, 0.86, 0.085, 0.42);
    for (const s of [1, -1]) for (const q of [1, -1]) b.box(s * 0.41, 0, q * 0.2, 0.05, 0.72, 0.05, { r: 0.008 });
    b.solid(0, 0, 0, 0.98, 0.76, 0.54, { nocam: true });
  });
  at(b, 1.27, Y + 0.7535, -2.5, 0.3, X.ham);
  X.stands(b, art, 'w:ham', 1.28, Y + 0.79, -2.31, 0, 0.6, 0.24);
  at(b, 1.8, Y + 0.7535, -2.5, 0, X.peeler);
  at(b, 0.86, Y, -2.55, PI / 2 + 0.12, () => woodChair(b, '#8a5a34'));
  // ---- as far as you may go
  for (const x of [0.16, 1.75, 3.34]) X.post(b, x, -1.92);
  X.rope(b, 0.16, -1.92, 1.75, -1.92);
  X.rope(b, 1.75, -1.92, 3.34, -1.92);
  X.stands(b, art, 'w:kitchen', 0.98, 0.98, -1.92, 0, 0.75, 0.42);
  b.use(chr(), X.BRASS);
  b.cyl(0.98, 0, -1.94, 0.11, 0.09, 0.025, 16);
  b.cyl(0.98, 0.02, -1.94, 0.012, 0.012, 0.93, 8, { cap: false });
  w.phys.box(1.75, -1.92, 3.3, 0.06, 0, 1, 0, { nocam: true });
  w.light(2.2, 2.05, -2.75, '#ffd9a0', 2.4, 3.0, { tag: 'a', pri: 0.85 });
}
/** everything cost a nickel */
function shop(c: Ctx, b: Builder) {
  const { w, art } = c,
    x0 = 6.98,
    x1 = 8.96,
    mid = (x0 + x1) / 2,
    n = N0,
    r = rng(51);
  b.use(wd(), '#5c3a20');
  b.box(mid, 0, n + 0.012, x1 - x0, 2.36, 0.024);
  for (const y of [0.42, 0.86, 1.28, 1.68, 2.06]) b.box(mid, y, n + 0.15, x1 - x0 - 0.04, 0.024, 0.27);
  for (const x of [x0 + 0.02, mid - 0.3, mid + 0.36, x1 - 0.02]) b.box(x, 0, n + 0.15, 0.03, 2.36, 0.28);
  b.box(mid, 2.36, n + 0.16, x1 - x0 + 0.08, 0.07, 0.34, { r: 0.012 });
  [0.884, 1.304, 1.704, 2.084].forEach((y, row) => {
    let x = x0 + 0.11;
    while (x < x1 - 0.1) {
      const post = [mid - 0.3, mid + 0.36].some((q) => Math.abs(x - q) < 0.075);
      if (!post) {
        const k = r.i(0, 7);
        if (r() < 0.8) {
          X.tin(b, art, k, x, y, n + 0.2, 0.043, 0.115, r.r(-0.4, 0.4));
          if (r() < 0.45) X.tin(b, art, k, x + r.r(-0.004, 0.004), y + 0.119, n + 0.2, 0.043, 0.115, r.r(-0.5, 0.5));
        } else {
          b.use(pnt(), ['#7a3a2a', '#c8a03a', '#3f5a5a', '#d8c8a0'][k % 4]);
          b.box(x, y, n + 0.18, 0.075, r.r(0.12, 0.2), 0.1);
        }
      }
      x += 0.108;
    }
    for (const s of [-0.62, 0.04, 0.7]) if ((row + Math.round(s * 9)) % 3) art.hang(b, 'nickel', mid + s, y - 0.026, n + 0.293, 0.085);
  });
  /* brooms nobody bought */
  b.use(wd(), '#b98148');
  b.bar(x1 - 0.13, 0.35, n + 0.36, x1 - 0.1, 1.55, n + 0.32, 0.011, 7);
  b.use(cloth(), '#c8a04a');
  b.push().t(x1 - 0.135, 0.02, n + 0.37);
  b.surf(
    12,
    3,
    (u, v) => {
      const a = u * TAU,
        R = 0.1 - 0.06 * v;
      return [Math.sin(a) * R, v * 0.36, Math.cos(a) * 0.035];
    },
    { closed: true, shade: (u) => 0.8 + 0.2 * Math.sin(u * TAU * 11) },
  );
  b.pop();
  // ---- the man behind the counter. The moustache is not from the store
  at(b, 7.72, 0, -3.02, 0, () =>
    dummy(b, art, {
      face: 4,
      h: 1.76,
      hair: 'part',
      hc: '#8a5a30',
      top: '#e4dcc8',
      collar: '#f4efe0',
      bottom: '#4a4038',
      apron: '#6a7a5a',
      head: [0.04, 0.12, 0],
      L: [0.24, 0.975, 0.3],
      R: [-0.21, 1.3, 0.3],
    }),
  );
  /* he, too */
  b.push()
    .t(7.66, 1.29, -3.02 + 0.118)
    .ry(-0.1)
    .rz(0.08);
  art.hang(b, 'nickel', 0, 0, 0.012, 0.075);
  b.pop();
  // ---- the counter
  const W = 1.9,
    cx = 7.99,
    cz = -2.36;
  b.use(wd(), '#7a4a28');
  b.box(cx, 0.08, cz, W - 0.06, 0.8, 0.46);
  b.col('#3a2416');
  b.box(cx, 0, cz, W - 0.14, 0.08, 0.4);
  b.col('#8a5a34');
  for (let i = 0; i < 4; i++) b.box(cx + (i - 1.5) * 0.45, 0.14, cz + 0.232, 0.4, 0.66, 0.014, { r: 0.006 });
  b.col('#a8713c');
  b.box(cx, 0.88, cz, W, 0.04, 0.56, { r: 0.012 });
  b.solid(cx, 0, cz, W, 0.93, 0.54, { nocam: true });
  X.stands(b, art, 'w:shop', 7.36, 0.985, cz + 0.17, 0, 0.6, 0.32);
  /* licorice whips, in a jar */
  at(b, 7.86, 0.92, cz + 0.06, 0, () => {
    b.use(blk(), '#1c1412');
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4,
        R = 0.012 + 0.0033 * i;
      b.tube(
        [
          [Math.sin(a) * R, 0.012, Math.cos(a) * R],
          [Math.sin(a + 0.4) * R, 0.09, Math.cos(a + 0.4) * R],
          [Math.sin(a + 0.7) * (R + 0.006), 0.155 + 0.006 * (i % 4), Math.cos(a + 0.7) * (R + 0.006)],
        ],
        0.0036,
        4,
      );
    }
    b.cast = b.recv = false;
    b.use(c.glass.m);
    b.cyl(0, 0.002, 0, 0.066, 0.066, 0.18, 18, { cap: false });
    b.cast = b.recv = true;
    b.use(chr(), '#b8b4a8');
    b.cyl(0, 0.182, 0, 0.068, 0.068, 0.018, 18);
    art.hang(b, 'nickel', 0, 0.05, 0.07, 0.07);
  });
  /* flour, and what the mill thought of modesty */
  at(b, 6.74, 0, -2.36, 0.12, () => {
    b.use(cloth(), '#d8c8a4');
    b.surf(
      18,
      8,
      (u, v) => {
        const a = u * TAU,
          R = 1 - 0.35 * Math.pow(Math.abs(v * 2 - 1), 5) + 0.03 * Math.sin(a * 3 + v * 5);
        return [Math.sin(a) * 0.16 * R, v * 0.46, Math.cos(a) * 0.115 * R];
      },
      { closed: true, shade: (u, v) => 0.9 + 0.1 * Math.sin(u * TAU * 5 + v * 4) },
    );
    b.col('#c8b488');
    b.sphere(0, 0.48, 0, 0.07, 0.05, 0.04, 9, 6);
    b.solid(0, 0, 0, 0.3, 0.5, 0.24, { nocam: true });
    art.hang(b, 'sack', 0, 0.23, 0.124, 0.22);
  });
  w.phys.box(mid, -3.1, x1 - x0, 1.0, 0, 1.2, 0, { nocam: true });
}
/** her desk: a book, a machine, a jar for the roof */
function desk(c: Ctx, b: Builder) {
  const { w, art, glass } = c;
  at(b, DESK.x, 0, DESK.z, 0, () => {
    const W = 1.25,
      D = 0.6;
    b.use(wd(), '#7a4a28');
    for (const s of [1, -1]) {
      b.box(s * (W / 2 - 0.19), 0.05, 0, 0.34, 0.66, D - 0.06, { r: 0.006 });
      for (let i = 0; i < 3; i++) b.box(s * (W / 2 - 0.19), 0.08 + i * 0.21, D / 2 - 0.02, 0.3, 0.19, 0.014, { r: 0.005 });
    }
    b.box(0, 0.22, -D / 2 + 0.05, W - 0.7, 0.48, 0.016);
    b.col('#8a5a34');
    b.box(0, 0.71, 0, W, 0.034, D, { r: 0.012 });
    b.use(chr(), X.BRASS);
    for (const s of [1, -1]) for (let i = 0; i < 3; i++) b.box(s * (W / 2 - 0.19), 0.17 + i * 0.21, D / 2 - 0.006, 0.1, 0.014, 0.02, { r: 0.004 });
    b.solid(0, 0, 0, W, 0.76, D, { nocam: true });
    const T = 0.744;
    /* the visitors' book lies the way visitors need it */
    b.use(mat(null, { rough: 0.6, key: 'museum-book' }), '#5a2430');
    b.push().t(-0.36, T, -0.12).ry(-0.06);
    b.box(0, 0, 0, 0.44, 0.012, 0.29, { r: 0.004 });
    b.use(pnt(), '#efe6cc');
    b.box(0, 0.01, 0, 0.41, 0.022, 0.262, { r: 0.004 });
    b.pop();
    art.lay(b, 'book', -0.36, T + 0.0335, -0.12, 0.4, PI - 0.06);
    b.use(blk(), '#1c2430');
    b.push()
      .t(-0.09, T + 0.008, -0.2)
      .ry(0.5)
      .rx(PI / 2);
    b.cyl(0, 0, 0, 0.005, 0.004, 0.13, 7);
    b.pop();
    at(b, 0.17, T, 0.06, 0.0, () => X.typewriter(b, art));
    /* for the roof */
    at(b, 0.5, T, -0.17, PI, () => {
      b.use(chr(), '#b8864a');
      const r = rng(7);
      for (let i = 0; i < 26; i++) {
        const a = r() * TAU,
          R = Math.sqrt(r()) * 0.042;
        b.push()
          .t(Math.sin(a) * R, 0.006 + (i % 5) * 0.0035, Math.cos(a) * R)
          .rx(r.r(-0.3, 0.3))
          .rz(r.r(-0.3, 0.3));
        b.col(i % 3 ? '#a8683a' : '#c0c0b8');
        b.cyl(0, 0, 0, 0.0105, 0.0105, 0.002, 9);
        b.pop();
      }
      b.use(pnt(), '#5a4a30');
      b.box(0.012, 0.022, 0.0, 0.03, 0.012, 0.03, { r: 0.005 });
      b.cast = b.recv = false;
      b.use(glass.m);
      b.cyl(0, 0.001, 0, 0.056, 0.056, 0.15, 18, { cap: false });
      b.cast = b.recv = true;
      b.use(chr(), '#c8c4b4');
      b.cyl(0, 0.15, 0, 0.052, 0.052, 0.014, 18, { cap: false });
      art.hang(b, 'w:jar', 0, 0.062, 0.0595, 0.105);
    });
    /* a lamp with a green shade that has seen better offices */
    at(b, 0.5, T, 0.18, 2.6, () => {
      b.use(chr(), X.BRASS);
      b.cyl(0, 0, 0, 0.075, 0.06, 0.02, 18);
      b.cyl(0, 0.02, 0, 0.008, 0.008, 0.3, 8);
      b.use(mat(null, { rough: 0.25, emissive: '#2f7a4a', ei: 0.55, key: 'museum-shade' }), '#2f6a42');
      b.push().t(0, 0.31, 0.03).rx(0.2);
      b.surf(16, 4, (u, v) => {
        const a = (u - 0.5) * PI;
        return [(v - 0.5) * 0.24, Math.cos(a) * 0.058, Math.sin(a) * 0.07];
      });
      b.surf(
        16,
        4,
        (u, v) => {
          const a = (u - 0.5) * PI;
          return [(v - 0.5) * 0.24, Math.cos(a) * 0.056, Math.sin(a) * 0.068];
        },
        { flip: true },
      );
      b.pop();
    });
    /* coffee, and the plate where the pie was */
    b.use(china(), '#a85a3a');
    b.cyl(-0.05, T, 0.2, 0.034, 0.038, 0.085, 14, { cap: false });
    b.col('#2a1a12');
    b.cyl(-0.05, T + 0.07, 0.2, 0.036, 0.036, 0.001, 14);
    b.use(china(), '#e8e2d0');
    b.cyl(-0.42, T, 0.18, 0.06, 0.09, 0.012, 20);
    b.use(pnt(), '#a8682c');
    b.sphere(-0.41, T + 0.012, 0.19, 0.012, 0.006, 0.009, 6, 4);
    b.sphere(-0.45, T + 0.012, 0.16, 0.008, 0.005, 0.008, 6, 4);
    b.use(chr(), '#c8c4b4');
    b.push()
      .t(-0.36, T + 0.016, 0.2)
      .ry(0.7);
    b.box(0, 0, 0, 0.012, 0.003, 0.14);
    b.pop();
  });
  at(b, DESK.x + 0.05, 0, DESK.z + 0.52, PI, () => woodChair(b, '#6e4526', false));
  b.use(cloth(), '#8a4a5a');
  b.box(DESK.x + 0.05, 0.456, DESK.z + 0.52, 0.38, 0.05, 0.38, { r: 0.022 });
  // ---- behind her, where she does not have to look at it: the pumpkin
  at(b, DESK.x - 0.1, 0, S0, PI, () => {
    const W = 0.56,
      h = W / art.ratio('pumpkin'),
      y = 1.78;
    art.hang(b, 'w:pumpkin', 0, y - h / 2 - 0.12, 0.004, 0.32);
    /* first prize */
    b.push().t(0.34, y - 0.02, 0.03);
    b.use(cloth(), '#2f4a8a');
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      b.sphere(Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0, 0.018, 0.018, 0.006, 7, 5);
    }
    for (const s of [1, -1]) {
      b.push().rz(s * 0.16);
      b.box(s * 0.004, -0.2, -0.004, 0.034, 0.17, 0.004);
      b.pop();
    }
    b.push().rx(PI / 2);
    b.cyl(0, 0, 0, 0.045, 0.045, 0.008, 18);
    b.pop();
    art.hang(b, 'first', 0, 0, 0.0095, 0.06);
    b.pop();
  });
  w.light(DESK.x + 0.42, 1.1, DESK.z + 0.02, '#f0e4a8', 1.6, 2.2, { tag: 'a', pri: 0.95 });
}
/** a rope out of a hole in the ceiling. Nobody has ever found the other end */
function bellRope(c: Ctx) {
  const { w, art } = c,
    top = H + 0.02,
    g = part(
      w,
      (b) => {
        b.use(mat(null, { rough: 0.9, key: 'museum-rope' }), '#c8b48c');
        const L = 2.28;
        b.tube(
          [
            [0, 0.6, 0],
            [0, -L * 0.5, 0.004],
            [0.004, -L, 0],
          ],
          0.013,
          7,
        );
        b.sphere(0.004, -L - 0.02, 0, 0.026, 0.034, 0.026, 9, 7);
        for (let i = 0; i < 5; i++) b.bar(0.004, -L - 0.03, 0, 0.004 + Math.sin(i * 1.3) * 0.022, -L - 0.14, Math.cos(i * 1.3) * 0.022, 0.005, 4);
        /* the woolly part, for the hands */
        b.use(cloth());
        for (let i = 0; i < 9; i++) {
          b.col(['#a8322c', '#efe6d0', '#3c5f86'][i % 3]);
          b.cyl(0, -1.46 - i * 0.055, 0, 0.026, 0.026, 0.056, 10);
        }
        /* and the card: on a string, so that it cannot be missed */
        b.use(cloth(), '#8a7a5a');
        for (const s of [1, -1]) b.bar(0.014, -1.42, 0.016, s * 0.06, -1.545 - 0.02, 0.036, 0.0014, 4);
        for (const yaw of [0, PI]) {
          b.push().t(0, -1.62, 0.036).ry(yaw);
          art.hang(b, 'w:rope', 0, 0, 0.0008, 0.18);
          b.pop();
        }
      },
      ROPE.x,
      top,
      ROPE.z,
      0.75,
    );
  /* the hole */
  part(
    w,
    (b) => {
      b.use(chr(), X.BRASS);
      b.tube(
        Array.from({ length: 23 }, (_, i) => [Math.sin((i / 22) * TAU) * 0.085, -0.006, Math.cos((i / 22) * TAU) * 0.085]),
        0.011,
        6,
        false,
      );
      b.use(blk(), '#060504');
      b.push().rx(PI);
      b.cyl(0, 0.002, 0, 0.082, 0.082, 0, 20);
      b.pop();
    },
    ROPE.x,
    H,
    ROPE.z,
  );
  const shoes = [0, 1].map((i) => {
    const s = part(w, X.shoe);
    s.visible = false;
    if (i) s.scale.x = -1;
    return s;
  });
  /** where they end up */
  const LIE: [number, number, number, number][] = [
      [ROPE.x + 0.36, ROPE.z + 0.3, 0.9, 1.45],
      [ROPE.x + 0.5, ROPE.z + 0.12, 2.1, 0],
    ],
    fall: ({ t: number; hit: number } | null)[] = [null, null];
  let k = 0,
    v = 0,
    pulls = 0,
    wait = -1,
    sway = 0;
  const R = {
    /** where a hand goes */
    at: new THREE.Vector3(ROPE.x, 1.45, ROPE.z),
    g,
    shoes,
    get pulls() {
      return pulls;
    },
    /** somebody has done it anyway. The first time something comes down */
    pull() {
      v = -3.1;
      sway = 1;
      if (pulls++ === 0) wait = 1.5;
    },
    /** and here is the other one */
    other() {
      if (!shoes[1].visible) fall[1] = { t: 0, hit: 0 };
    },
    /** something has come down: which, and how hard (1 the first time it hits the floor) */
    onShoe: null as null | ((i: number, k: number) => void),
  };
  w.ups.push((dt, t) => {
    /* it is held by a spring, or by something that behaves like one */
    v += (-k * 95 - v * 7) * dt;
    k += v * dt;
    if (Math.abs(k) + Math.abs(v) < 1e-4) k = v = 0;
    sway *= Math.exp(-dt * 0.5);
    g.position.y = top + clamp(k, -0.4, 0.08);
    g.rotation.z = 0.007 * Math.sin(t * 1.7) + sway * 0.05 * Math.sin(t * 2.6);
    g.rotation.x = 0.006 * Math.sin(t * 1.3 + 1) + sway * 0.03 * Math.cos(t * 2.1);
    if (wait > 0 && (wait -= dt) <= 0) fall[0] = { t: 0, hit: 0 };
    fall.forEach((f, i) => {
      if (!f) return;
      const s = shoes[i],
        [lx, lz, yaw, roll] = LIE[i],
        T0 = Math.sqrt((2 * (H - 0.05)) / 9.8),
        T1 = 0.3,
        T2 = 0.16;
      f.t += dt;
      s.visible = true;
      const u = clamp(f.t / (T0 + T1 + T2)),
        q = f.t;
      let y = 0;
      if (q < T0) y = H - 0.05 - 4.9 * q * q;
      else if (q < T0 + T1) y = 4.9 * (q - T0) * (T1 - (q - T0));
      else if (q < T0 + T1 + T2) y = 4.9 * (q - T0 - T1) * (T2 - (q - T0 - T1));
      const hits = q < T0 ? 0 : q < T0 + T1 ? 1 : q < T0 + T1 + T2 ? 2 : 3;
      if (hits > f.hit) {
        f.hit = hits;
        R.onShoe?.(i, [1, 0.4, 0.15][hits - 1]);
      }
      const e = q < T0 ? 0.35 * (q / T0) : 0.35 + 0.65 * clamp((q - T0) / (T1 + T2));
      s.position.set(ROPE.x + (lx - ROPE.x) * e, y + (roll ? 0.044 * clamp(u * 1.4) : 0.012), ROPE.z + (lz - ROPE.z) * e);
      s.rotation.set((1 - u) * 5 * (i ? 1 : -1), yaw * u + (1 - u) * 2, roll * u, 'YXZ');
      if (u >= 1) fall[i] = null;
    });
  });
  return R;
}
/** the till: it rings, the drawer comes out, and there is one piece of paper in it */
function register(c: Ctx) {
  const { w, art } = c,
    x = 8.42,
    y = 0.921,
    z = -2.38,
    b0 = (b: Builder) => {
      b.use(chr(), '#b8894a');
      b.box(0, 0, 0, 0.4, 0.13, 0.36, { r: 0.01 });
      /* its shoulders */
      b.push()
        .t(0, 0.13, 0)
        .ry(-PI / 2);
      b.prism(
        [
          [-0.17, 0],
          [0.15, 0],
          [0.06, 0.12],
          [-0.03, 0.2],
          [-0.17, 0.2],
        ],
        -0.185,
        0.185,
      );
      b.pop();
      b.box(0, 0.33, -0.09, 0.36, 0.1, 0.13, { r: 0.02 });
      b.box(0, 0.43, -0.09, 0.3, 0.025, 0.09, { r: 0.01 });
      b.use(blk(), '#141210');
      b.box(0, 0.35, -0.022, 0.24, 0.056, 0.004);
      /* it says so in all three windows */
      for (const s of [-0.075, 0, 0.075]) art.hang(b, 'nickel', s, 0.378, -0.0185, 0.07);
      b.use(china(), '#efe8d4');
      for (let r = 0; r < 4; r++)
        for (let i = 0; i < 6; i++) {
          b.push()
            .t(-0.125 + i * 0.05, 0.165 + r * 0.033, 0.135 - r * 0.024)
            .rx(0.95);
          b.cyl(0, 0, 0, 0.013, 0.013, 0.014, 10);
          b.pop();
        }
      b.use(chr(), X.BRASS);
      b.push()
        .t(0.2, 0.16, 0.0)
        .rz(-PI / 2);
      b.cyl(0, 0, 0, 0.02, 0.02, 0.02, 12);
      b.pop();
    };
  part(w, b0, x, y, z);
  const crank = part(
    w,
    (b) => {
      b.use(chr(), X.BRASS);
      b.box(0.012, -0.012, 0.05, 0.01, 0.024, 0.13);
      b.use(wd(), '#5c3219');
      b.push()
        .t(0.012, 0, 0.108)
        .rz(-PI / 2);
      b.cyl(0, 0, 0, 0.013, 0.015, 0.06, 10);
      b.pop();
    },
    x + 0.21,
    y + 0.16,
    z,
  );
  const drawer = part(
    w,
    (b) => {
      b.use(wd(), '#7a4a28');
      b.box(0, 0.012, 0.176, 0.37, 0.1, 0.014, { r: 0.004 });
      b.box(0, 0.014, 0.02, 0.34, 0.008, 0.3);
      for (const s of [1, -1]) b.box(s * 0.166, 0.014, 0.02, 0.008, 0.07, 0.3);
      for (const q of [-0.08, 0.0, 0.08]) b.box(q, 0.02, 0.02, 0.005, 0.05, 0.29);
      b.box(0, 0.02, 0.05, 0.33, 0.05, 0.005);
      b.use(chr(), X.BRASS);
      b.sphere(0, 0.062, 0.19, 0.012);
      art.lay(b, 'iou', 0.041, 0.034, 0.11, 0.075, 0.12);
      b.use(chr(), '#c0c0b8');
      b.cyl(-0.12, 0.023, 0.11, 0.0106, 0.0106, 0.002, 10);
    },
    x,
    y,
    z,
  );
  let k = 0,
    want = 0,
    turn = 0;
  const T = {
    at: new THREE.Vector3(x, y + 0.25, z + 0.1),
    /** the drawer: out, or in again */
    open(yes = true) {
      if (yes && !want) turn = 1;
      want = yes ? 1 : 0;
    },
    get isOpen() {
      return want > 0;
    },
    note: new THREE.Vector3(x + 0.04, y + 0.04, z + 0.28),
  };
  w.ups.push((dt) => {
    if (turn > 0) {
      turn = Math.max(0, turn - dt * 2.2);
      crank.rotation.x = -Math.sin((1 - turn) * PI) * 1.1;
    }
    const go = want && turn > 0.35 ? 0 : want;
    if (Math.abs(k - go) < 5e-4) return;
    k = damp(k, go, go ? 13 : 7, dt);
    drawer.position.z = z + k * 0.17;
  });
  return T;
}
/** the card in her machine */
function typeCard(c: Ctx) {
  let n = -1,
    t: string[] = [];
  const v = {
    at: new THREE.Vector3(DESK.x + 0.17, 0.95, DESK.z + 0.02),
    /** somebody types: letter by letter if you call `step`, or at once */
    set(lines: string[], letters = 1e3) {
      t = lines;
      n = letters;
      c.art.redo('typing', typing(t, n));
    },
    /** one letter more. False when there is none left */
    step() {
      if (n >= t.join('').length) return false;
      c.art.redo('typing', typing(t, ++n));
      return true;
    },
  };
  return v;
}
