// Behind the front room: the cell, which has been full since the ordinance about lawn furniture, and the small room, which has three chairs.
import * as THREE from 'three';
import { Builder } from '../../gfx/builder';
import { mat } from '../../gfx/materials';
import * as N from '../../kit/int';
import { E } from '../../core/engine';
import { canvasTex } from '../../gfx/textures';
import { canvas, clamp, lerp, PI, rng, TAU, V } from '../../core/util';
import type { World } from '../../core/world';
import { at } from '../whitlock/kitchen';
import type { Sheet } from '../whitlock/sheet';
import { Mirror } from '../lanes/reflect';
import { black, china, chrome, fabric, gloss, paint, steel, tagged, wood } from './front';
import { rainLight, rainPane } from './rain';
// ---------------------------------------------------------------- the cell
const WEB: [string, string][] = [
  ['#3f7a5a', '#e8e2cc'],
  ['#c8602f', '#e8c24a'],
  ['#2f6a8a', '#e8e2cc'],
  ['#a83a2c', '#e8e2cc'],
];
/** a lawn chair: a bent tube and eleven yards of webbing */
function lawnChair(b: Builder, c: [string, string], flat = false) {
  b.use(chrome(), '#c4c6c0');
  const W = 0.27,
    fr = (s: number) => {
      b.tube(
        [
          [s * W, 0.02, -0.22],
          [s * W, 0.38, 0.22],
          [s * W, 0.4, 0.25],
        ],
        0.011,
        6,
      );
      b.tube(
        [
          [s * (W + 0.012), 0.02, 0.24],
          [s * (W + 0.012), 0.4, -0.18],
          [s * (W + 0.012), 0.6, -0.26],
          [s * (W + 0.012), 0.86, -0.36],
        ],
        0.011,
        6,
      );
      b.tube(
        [
          [s * (W + 0.02), 0.4, 0.25],
          [s * (W + 0.02), 0.6, 0.24],
          [s * (W + 0.02), 0.6, -0.24],
        ],
        0.011,
        6,
      );
      b.use(gloss(), '#e8e4d4');
      b.box(s * (W + 0.02), 0.605, 0.02, 0.04, 0.02, 0.32, { r: 0.008 });
      b.use(chrome(), '#c4c6c0');
    };
  if (flat) {
    for (const s of [1, -1]) b.bar(s * W, 0.02, 0, s * W, 0.95, 0, 0.011, 6);
    b.bar(-W, 0.95, 0, W, 0.95, 0, 0.011, 6);
    b.bar(-W, 0.04, 0.02, W, 0.04, 0.02, 0.011, 6);
    b.use(paint(), c[0]);
    for (let i = 0; i < 5; i++) b.box(-W + 0.07 + i * 0.1, 0.06, 0.004, 0.056, 0.88, 0.004);
    b.col(c[1]);
    for (let i = 0; i < 7; i++) b.box(0, 0.1 + i * 0.12, 0.008 - (i % 2) * 0.008, W * 2, 0.056, 0.004);
    return;
  }
  fr(1);
  fr(-1);
  b.bar(-W, 0.86, -0.36, W, 0.86, -0.36, 0.011, 6);
  b.bar(-W, 0.02, 0.24, W, 0.02, 0.24, 0.011, 6);
  b.bar(-W, 0.02, -0.22, W, 0.02, -0.22, 0.011, 6);
  b.bar(-W, 0.4, 0.25, W, 0.4, 0.25, 0.011, 6);
  b.use(paint(), c[0]);
  for (let i = 0; i < 5; i++) {
    const x = -W + 0.07 + i * 0.1;
    b.box(x, 0.392, 0.03, 0.056, 0.004, 0.44);
    b.push().t(x, 0.4, -0.18).rx(-0.36);
    b.box(0, 0, 0, 0.056, 0.48, 0.004);
    b.pop();
  }
  b.col(c[1]);
  for (let i = 0; i < 4; i++) b.box(0, 0.394 + (i % 2) * 0.004, -0.13 + i * 0.105, W * 2, 0.004, 0.056);
  b.push().t(0, 0.4, -0.18).rx(-0.36);
  for (let i = 0; i < 4; i++) b.box(0, 0.05 + i * 0.105, (i % 2) * 0.006 - 0.003, W * 2, 0.056, 0.004);
  b.pop();
}
/** a goose made of concrete. People here dress them */
function goose(b: Builder) {
  b.use(paint(), '#d8d4c8');
  b.push().t(0, 0, 0);
  b.sphere(0, 0.17, -0.02, 0.125, 0.15, 0.19, 16, 10);
  b.tube(
    [
      [0, 0.22, 0.1],
      [0, 0.34, 0.15],
      [0, 0.45, 0.14],
      [0, 0.53, 0.15],
    ],
    (t) => 0.07 - 0.028 * t,
    12,
  );
  b.sphere(0, 0.565, 0.165, 0.052, 0.05, 0.066, 12, 8);
  b.use(gloss(), '#d88a2c');
  b.push()
    .t(0, 0.555, 0.22)
    .rx(PI / 2);
  b.cyl(0, 0, 0, 0.024, 0.008, 0.07, 10);
  b.pop();
  for (const s of [1, -1]) b.box(s * 0.05, 0, 0.09, 0.06, 0.02, 0.1, { r: 0.006 });
  b.use(black(), '#141210');
  for (const s of [1, -1]) b.sphere(s * 0.043, 0.578, 0.19, 0.009, 0.009, 0.009, 7, 5);
  /* a yellow raincoat with a hood, size 2 */
  b.use(gloss(), '#e8c02a');
  b.surf(
    20,
    7,
    (u, v) => {
      const a = u * TAU,
        k = lerp(0.066, 0.2, Math.pow(v, 0.75));
      return [Math.sin(a) * k * 0.92, lerp(0.42, 0.07, v), 0.09 - v * 0.09 + Math.cos(a) * k * (1 + 0.1 * v) + 0.006 * Math.sin(u * 40) * v];
    },
    { closed: true, flip: true },
  );
  b.lathe(
    0,
    0.41,
    0.115,
    [
      [0.075, 0],
      [0.088, 0.012],
      [0.07, 0.03],
    ],
    16,
  );
  b.surf(
    14,
    6,
    (u, v) => {
      const a = lerp(0.62, TAU - 0.62, u),
        e = v * PI * 0.5;
      return [Math.sin(a) * 0.072 * Math.cos(e), 0.545 + 0.075 * Math.sin(e), 0.15 + Math.cos(a) * 0.078 * Math.cos(e)];
    },
    { flip: false },
  );
  b.use(black(), '#2a2620');
  for (let i = 0; i < 3; i++) b.sphere(0, 0.36 - i * 0.09, 0.185 + i * 0.022, 0.009, 0.009, 0.005, 7, 5);
  b.pop();
}
/** nobody in this town has ever owned a tuba, and here it is */
function tuba(b: Builder) {
  b.use(mat(null, { rough: 0.24, metal: 0.95, side: THREE.DoubleSide, key: 'brass' }), '#d8a848');
  const loop = (cx: number, cy: number, rx: number, ry: number, z: number, r: number) =>
    b.tube(
      Array.from({ length: 27 }, (_, i) => {
        const a = (i / 26) * TAU;
        return [cx + Math.sin(a) * rx, cy + Math.cos(a) * ry, z];
      }),
      r,
      9,
      false,
    );
  loop(0, 0.42, 0.17, 0.32, 0, 0.034);
  loop(0.01, 0.4, 0.105, 0.24, 0.045, 0.017);
  loop(-0.02, 0.38, 0.07, 0.17, -0.05, 0.014);
  b.tube(
    [
      [0.17, 0.35, 0],
      [0.175, 0.55, 0],
      [0.17, 0.72, 0.0],
    ],
    (t) => 0.036 + 0.02 * t,
    12,
    false,
  );
  b.lathe(
    0.17,
    0.7,
    0,
    [
      [0.056, 0],
      [0.072, 0.1],
      [0.098, 0.18],
      [0.15, 0.25],
      [0.21, 0.285],
      [0.214, 0.29],
      [0.206, 0.288],
      [0.145, 0.245],
      [0.09, 0.175],
      [0.06, 0.09],
      [0.03, 0],
    ],
    24,
  );
  for (let i = 0; i < 3; i++) {
    b.cyl(-0.04 + i * 0.045, 0.36, 0.075, 0.018, 0.018, 0.15, 12);
    b.cyl(-0.04 + i * 0.045, 0.51, 0.075, 0.006, 0.006, 0.035, 8);
    b.cyl(-0.04 + i * 0.045, 0.545, 0.075, 0.014, 0.014, 0.005, 12);
  }
  b.tube(
    [
      [-0.16, 0.55, 0.0],
      [-0.2, 0.66, 0.07],
      [-0.17, 0.7, 0.15],
    ],
    0.01,
    8,
  );
  b.cyl(-0.17, 0.69, 0.145, 0.018, 0.022, 0.03, 12);
}
export function cell(w: World, S: Sheet) {
  const b = w.b,
    X0 = -3.57,
    X1 = -1.06,
    Z = -2.6,
    H = 2.5;
  // ---- the bars, and a door in them that opens as far as the first chair
  const bar = (B: Builder, x: number, y0 = 0.05, y1 = H - 0.02) => B.cyl(x, y0, 0, 0.0115, 0.0115, y1 - y0, 7, { cap: false });
  b.push().t(0, 0, Z);
  b.use(gloss(), '#5c6a66');
  const D0 = -2.0,
    D1 = -1.16;
  for (let x = X0 + 0.07; x < D0 - 0.06; x += 0.118) bar(b, x);
  for (const y of [0.04, 1.0, H - 0.05]) b.box((X0 + D0) / 2, y, 0, D0 - X0, 0.045, 0.03);
  for (const x of [D0 - 0.03, D1 + 0.03]) b.box(x, 0, 0, 0.055, H, 0.055);
  b.box((D0 + D1) / 2, 2.12, 0, D1 - D0, 0.045, 0.03);
  b.box((D0 + D1) / 2, H - 0.05, 0, D1 - D0, 0.045, 0.03);
  for (let x = D0 + 0.09; x < D1; x += 0.118) bar(b, x, 2.12);
  b.pop();
  b.phys?.box((X0 + X1) / 2, Z, X1 - X0, 0.1, 0, H, 0, { nocam: true } as any);
  const d = new Builder(),
    W = D1 - D0 - 0.02;
  d.use(gloss(), '#667570');
  for (const y of [0.06, 0.98, 2.03]) d.box(W / 2, y, 0, W, 0.045, 0.028);
  for (const x of [0.014, W - 0.014]) d.box(x, 0.06, 0, 0.028, 2.015, 0.028);
  for (let x = 0.09; x < W - 0.04; x += 0.1) bar(d, x, 0.07, 2.04);
  d.box(W - 0.09, 0.93, 0.0, 0.16, 0.16, 0.05, { r: 0.006 });
  d.use(black(), '#12110f');
  d.box(W - 0.09, 0.985, 0.0255, 0.012, 0.04, 0.002);
  d.push()
    .t(W * 0.42, 1.5, 0.018)
    .rz(-0.035);
  S.card(d, 'full', 0, -0.055, 0, 0.44, 0.11, 0.0015, paint(), '#efe6d0');
  d.pop();
  const door = new THREE.Group(),
    dm = d.build(door);
  dm.traverse((o: any) => o.isMesh && (o.matrixAutoUpdate = true));
  door.position.set(D0 + 0.01, 0, Z);
  w.scene.add(door);
  let a = 0,
    s = 0,
    want = 0;
  w.ups.push((dt) => {
    s += ((want - a) * 26 - s * 4.5) * dt;
    a += s * dt;
    if (a > 0.3) {
      a = 0.3;
      s *= -0.25;
    }
    door.rotation.y = a;
  });
  /** try the cell door: it opens a hand's breadth and hits a lawn chair */
  w.obj.cell = { p: V(-1.4, 1.1, -2.5), door, try: () => ((want = 0.5), (s = 2.6)), shut: () => (want = 0) };
  // ---- who is in it
  const G = (x: number, y: number, z: number, yaw: number, f: () => void) => at(b, [x, y, z, yaw], f);
  b.use(steel(), '#5a645e');
  G(-3.12, 0, -4.02, 0, () => {
    for (const sx of [1, -1]) for (const sz of [0.9, -0.9]) b.bar(sx * 0.36, 0, sz, sx * 0.36, 0.42, sz, 0.016, 7);
    for (const sx of [1, -1]) b.box(sx * 0.36, 0.38, 0, 0.03, 0.04, 1.86);
    for (const sz of [0.92, -0.92]) b.box(0, 0.38, sz, 0.74, 0.04, 0.03);
    b.use(mat('stripes'), '#c8ccd0');
    b.box(0, 0.42, 0, 0.74, 0.1, 1.84, { r: 0.04 });
    b.use(fabric(), '#e4dcc8');
    b.box(0.02, 0.52, -0.7, 0.52, 0.1, 0.32, { r: 0.045 });
    b.use(fabric(), '#6a7a5a');
    b.box(0, 0.515, -0.05, 0.76, 0.03, 0.62, { r: 0.012 });
  });
  G(-3.14, 0.515, -3.36, 0.28, () => goose(b));
  tagged(b, S, 't goose', -3.0, 0.99, -3.2, 0.3, { s: 0.16, drop: 0.1 });
  G(-2.42, 0, -3.42, 0.2, () => lawnChair(b, WEB[0]));
  G(-1.62, 0, -3.36, -0.16, () => lawnChair(b, WEB[1]));
  tagged(b, S, 't chairs', -1.36, 0.6, -3.12, -0.16, { s: 0.17, drop: 0.08 });
  for (let i = 0; i < 6; i++) {
    b.push()
      .t(-1.62 + i * 0.012, 0, -4.7 + i * 0.075)
      .ry(0.05 * Math.sin(i * 5))
      .rx(-0.2);
    lawnChair(b, WEB[(i + 2) % 4], true);
    b.pop();
  }
  /* the grill */
  G(-0.78, 0, -4.2, 0.4, () => {
    b.use(gloss(), '#a8342a');
    b.lathe(
      0,
      0.58,
      0,
      [
        [0.05, 0],
        [0.18, 0.05],
        [0.26, 0.14],
        [0.275, 0.2],
        [0.27, 0.205],
      ],
      22,
    );
    b.lathe(
      0,
      0.79,
      0,
      [
        [0.28, 0],
        [0.27, 0.05],
        [0.2, 0.12],
        [0.08, 0.155],
        [0.001, 0.16],
      ],
      22,
    );
    b.use(black(), '#1c1a16');
    b.cyl(0, 0.95, 0, 0.012, 0.012, 0.03, 8);
    b.box(0, 0.975, 0, 0.12, 0.02, 0.025, { r: 0.008 });
    b.use(chrome(), '#b8b8b0');
    for (let i = 0; i < 3; i++)
      b.bar(Math.sin(i * 2.094) * 0.12, 0.62, Math.cos(i * 2.094) * 0.12, Math.sin(i * 2.094) * 0.3, 0, Math.cos(i * 2.094) * 0.3, 0.012, 7);
  });
  tagged(b, S, 't grill', -0.74, 0.8, -3.9, 0.3, { s: 0.14 });
  /* a mower that ran away */
  G(-2.62, 0, -4.35, 0.7, () => {
    b.use(gloss(), '#3a6a44');
    b.box(0, 0.1, 0, 0.46, 0.1, 0.5, { r: 0.04 });
    b.use(chrome(), '#9a9a90');
    b.cyl(0, 0.2, 0, 0.09, 0.08, 0.12, 14);
    b.use(black(), '#1a1815');
    for (const sx of [1, -1])
      for (const sz of [1, -1]) {
        b.push()
          .t(sx * 0.245, 0.09, sz * 0.19)
          .rz(PI / 2);
        b.cyl(0, -0.02, 0, 0.09, 0.09, 0.04, 16);
        b.pop();
      }
    b.use(chrome(), '#9a9a90');
    for (const sx of [1, -1]) b.bar(sx * 0.19, 0.18, -0.22, sx * 0.19, 1.0, -0.6, 0.012, 7);
    b.bar(-0.19, 1.0, -0.6, 0.19, 1.0, -0.6, 0.014, 7);
  });
  G(-0.62, 0, -3.02, -0.5, () => tuba(b));
  tagged(b, S, 't tuba', -0.96, 0.62, -2.86, -0.1, { s: 0.16, drop: 0.09 });
  /* umbrellas, which are only ever handed in the day after */
  G(-2.32, 0, -2.86, 0, () => {
    b.use(gloss(), '#8a9298');
    b.cyl(0, 0, 0, 0.13, 0.16, 0.34, 18, { cap: false });
    b.cyl(0, 0.01, 0, 0.128, 0.128, 0.01, 18);
    const r = rng(22);
    for (let i = 0; i < 13; i++) {
      const t = r() * TAU,
        q = r.r(0.02, 0.1),
        lean = r.r(0.05, 0.16),
        x = Math.sin(t) * q,
        z = Math.cos(t) * q;
      b.push()
        .t(x, 0.03, z)
        .rx(Math.cos(t) * lean)
        .rz(-Math.sin(t) * lean);
      b.use(fabric(), r.pick(['#1c1c22', '#1c1c22', '#22283a', '#7a2a2a', '#2f5a4a', '#c8a23a', '#4a3a5a']));
      b.lathe(
        0,
        0.05,
        0,
        [
          [0.006, 0],
          [0.022, 0.12],
          [0.03, 0.42],
          [0.022, 0.56],
          [0.008, 0.6],
        ],
        9,
      );
      b.use(chrome(), '#c0c0b8');
      b.bar(0, 0.6, 0, 0, 0.7, 0, 0.004, 5);
      b.use(wood(), r.pick(['#6a3f22', '#a87a4a', '#2a2018']));
      if (r() < 0.6)
        b.tube(
          Array.from({ length: 8 }, (_, k) => [
            0.03 - 0.03 * Math.cos((k / 7) * PI),
            0.72 + 0.03 * Math.sin((k / 7) * PI) - (k === 7 ? 0.015 : 0),
            0,
          ]),
          0.007,
          6,
        );
      else b.cyl(0, 0.68, 0, 0.012, 0.014, 0.08, 8);
      b.pop();
    }
  });
  tagged(b, S, 't umbrellas', -2.26, 0.33, -2.7, 0.12, { s: 0.16, drop: 0.05 });
  /* a white dress on a pipe under the window. In the evening it looks as if somebody were standing there */
  G(-2.2, 2.12, -4.72, 0.12, () => {
    b.use(wood(), '#a87a4a');
    b.tube(
      [
        [-0.19, -0.06, 0],
        [0, 0, 0],
        [0.19, -0.06, 0],
      ],
      0.009,
      6,
    );
    b.use(chrome(), '#a8a8a0');
    b.tube(
      [
        [0, 0, 0],
        [0, 0.05, 0],
        [0.025, 0.075, 0],
        [0, 0.1, 0],
      ],
      0.003,
      5,
    );
    b.use(mat('curtain', { side: THREE.DoubleSide, rough: 1 }), '#f2ece0');
    b.surf(
      26,
      12,
      (u, v) => {
        const a = u * TAU,
          W2 =
            v < 0.12
              ? lerp(0.19, 0.17, v / 0.12)
              : v < 0.34
                ? lerp(0.17, 0.12, (v - 0.12) / 0.22)
                : lerp(0.12, 0.34, Math.pow((v - 0.34) / 0.66, 0.8)),
          f = 1 + 0.09 * Math.sin(a * 9 + v * 2) * smooth01((v - 0.3) / 0.4);
        return [Math.sin(a) * W2 * f, -0.05 - v * 1.42, Math.cos(a) * W2 * 0.46 * f];
      },
      { closed: true, us: 3, vs: 3, flip: true },
    );
  });
  b.use(chrome(), '#8a8f88');
  b.bar(-3.57, 2.2, -4.72, -0.08, 2.2, -4.72, 0.012, 7);
  tagged(b, S, 't dress', -2.02, 2.04, -4.6, 0.1, { s: 0.16, drop: 0.2 });
  /* one ski */
  b.push().t(-3.42, 0, -2.76).rz(-0.05).rx(-0.05);
  b.use(gloss(), '#2f5a8a');
  b.box(0, 0, 0, 0.08, 1.7, 0.014, { r: 0.004 });
  b.push().t(0, 1.7, 0.0).rx(0.5);
  b.box(0, 0, 0, 0.08, 0.16, 0.012, { r: 0.004 });
  b.pop();
  b.use(black(), '#1a1815');
  b.box(0, 0.75, 0.016, 0.06, 0.16, 0.03);
  b.pop();
  tagged(b, S, 't ski', -3.41, 1.12, -2.725, 0.05, { s: 0.14, drop: 0.05 });
  tagged(b, S, 't mower', -2.5, 1.0, -4.66, 0.5, { s: 0.15 });
  w.obj.tags = {
    goose: V(-3.05, 0.95, -2.7),
    chairs: V(-1.7, 0.7, -2.7),
    umbrellas: V(-2.32, 0.6, -2.7),
    tuba: V(-0.98, 0.62, -2.5),
    dress: V(-2.2, 1.5, -2.7),
    ski: V(-3.41, 1.12, -2.66),
  } as Record<string, THREE.Vector3>;
  /* a bulb in a cage */
  const l = N.lamp(w, [-2.1, 2.88, -3.7, 0], 'bare', { i: 6, r: 5, drop: 0.12, tag: 'cell' });
  b.use(chrome(), '#8a8a80');
  for (let i = 0; i < 6; i++) {
    const t = (i / 6) * TAU;
    b.tube(
      [
        [-2.1 + Math.sin(t) * 0.05, 2.78, -3.7 + Math.cos(t) * 0.05],
        [-2.1 + Math.sin(t) * 0.075, 2.68, -3.7 + Math.cos(t) * 0.075],
        [-2.1, 2.59, -3.7],
      ],
      0.003,
      4,
    );
  }
  w.obj.cellLamp = l;
}
const smooth01 = (t: number) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
// ---------------------------------------------------------------- the small room
/** the table, where everything is laid. Its middle; Ada sits at the low x, he sits at the high x, the third chair has its back to the mirror */
export const TABLE = { x: 1.9, z: -4.25, W: 1.36, D: 0.8, H: 0.75 };
/** how strong the lamp's own shadow light is */
const KEY = 3.4;
export function smallRoom(w: World, S: Sheet, v: 'fri' | 'sat') {
  const b = w.b,
    { x: TX, z: TZ, W, D, H } = TABLE;
  /* a table too heavy to throw */
  at(b, [TX, 0, TZ, 0], () => {
    b.use(wood(), '#8a5a34');
    b.box(0, H - 0.045, 0, W, 0.045, D, { r: 0.01 });
    b.box(0, H - 0.14, 0, W - 0.14, 0.095, D - 0.14);
    for (const sx of [1, -1]) for (const sz of [1, -1]) b.box(sx * (W / 2 - 0.09), 0, sz * (D / 2 - 0.09), 0.075, H - 0.05, 0.075, { r: 0.008 });
    b.solid(0, 0, 0, W, H, D, { nocam: true });
    /* somebody who was eleven at the time, with a nail */
    S.lie(b, 'carve', -0.36, H + 0.0008, 0.24, 0.3, 0.09, -0.06);
  });
  w.obj.carve = V(TX - 0.36, H, TZ + 0.24);
  N.chair(w, [TX - 0.98, 0, TZ, PI / 2], '#7a5030');
  N.chair(w, [TX + 0.98, 0, TZ, -PI / 2], '#7a5030');
  N.chair(w, [TX - 0.05, 0, TZ + 0.84, PI + 0.18], '#7a5030');
  // ---- the lamp: green outside, white inside, on a flex that has been knotted to make it shorter
  const l = N.lamp(w, [TX, 2.88, TZ, 0], 'bare', { i: v === 'fri' ? 8 : 6, r: 6, drop: 1.02, tag: 'small', pri: 1.7, c: '#ffd09a' });
  /* you are meant to look at what is under it */
  (l.mesh as THREE.Mesh as any).material.color.multiplyScalar(0.3);
  l.halo!.userData.o = 0.22;
  b.use(gloss(), '#2f5a48');
  b.push().t(TX, 1.83, TZ);
  b.lathe(
    0,
    0,
    0,
    [
      [0.23, -0.045],
      [0.226, -0.02],
      [0.13, 0.05],
      [0.055, 0.085],
      [0.045, 0.13],
      [0.001, 0.135],
    ],
    26,
  );
  b.use(mat(null, { rough: 0.5, side: THREE.DoubleSide, emissive: '#ffcf96', ei: 1.1, key: 'police shade' }), '#fff6e2');
  b.lathe(
    0,
    0,
    0,
    [
      [0.222, -0.043],
      [0.216, -0.022],
      [0.124, 0.044],
      [0.04, 0.07],
    ],
    26,
  );
  b.pop();
  b.use(black(), '#1c1a17');
  b.sphere(TX, 2.42, TZ, 0.022, 0.026, 0.02, 9, 7);
  const shade = mat(null, { rough: 0.5, side: THREE.DoubleSide, emissive: '#ffcf96', ei: 1.1, key: 'police shade' }) as THREE.MeshStandardMaterial;
  if (v === 'fri') w.key = { p: V(TX, 1.77, TZ), t: V(TX, 0, TZ), c: '#ffd09a', i: KEY, ang: 1.12, r: 6.5 };
  w.ups.push(() => {
    shade.emissiveIntensity = 0.62 * l.v;
    if (E.world === w && w.key) E.pool.key.intensity = KEY * l.v;
  });
  w.obj.smallLamp = l;
  // ---- the window: high, wired, and looking at the back of the bakery
  const wx = 2.35,
    wy = 1.98,
    WW = 1.16,
    WH = 0.56,
    wz = -5.8;
  const pane = new THREE.Mesh(
    new THREE.PlaneGeometry(WW, WH),
    v === 'fri' ? rainPane('#b9c6cc', '#46545c', { a: 0.72 }) : rainPane('#f0dcb0', '#8a7a5a', { a: 0.7, rain: 0 }),
  );
  uvMetres(pane.geometry, WW, WH);
  pane.position.set(wx, wy, wz + 0.01);
  pane.renderOrder = 2;
  w.scene.add(pane);
  b.use(black(), '#3a4244');
  for (let i = 1; i < 12; i++) b.box(wx - WW / 2 + (i * WW) / 12, wy - WH / 2, wz + 0.02, 0.002, WH, 0.002);
  for (let i = 1; i < 6; i++) b.box(wx, wy - WH / 2 + (i * WH) / 6, wz + 0.02, WW, 0.002, 0.002);
  b.use(paint(), '#dcd4bc');
  b.box(wx, wy - WH / 2, wz + 0.03, 0.03, WH, 0.03);
  /* the light it throws: across the ceiling end of the wall behind his chair, and it runs */
  const patchW = 1.5,
    patchH = 1.0,
    lit = new THREE.Mesh(
      new THREE.PlaneGeometry(patchW, patchH),
      rainLight(v === 'fri' ? '#a9bcc8' : '#ffcf8a', patchW, patchH, v === 'fri' ? 0.2 : 0.16, 2),
    );
  uvMetres(lit.geometry, patchW, patchH);
  lit.position.set(0.0885, 1.62, -4.55);
  lit.rotation.y = PI / 2;
  if (v === 'sat') (lit.material as THREE.ShaderMaterial).uniforms.uTime = { value: 0 };
  w.scene.add(lit);
  w.light(wx, wy - 0.15, wz + 0.5, v === 'fri' ? '#b4c8d4' : '#ffd8a0', v === 'fri' ? 5 : 6, 5, { tag: 'day' });
  w.obj.window = V(wx, wy, wz);
  // ---- the mirror
  w.obj.mirror = mirror(w, S);
  // ---- on the table
  if (v === 'fri') things(w, S);
  /* a jug of water and two glasses. The third is at the dentist's */
  at(b, [TX + 0.36, H, TZ - 0.27, 0.3], () => {
    b.use(chrome(), '#b0b0a8');
    b.lathe(
      0,
      0,
      0,
      [
        [0.05, 0],
        [0.056, 0.01],
        [0.052, 0.11],
        [0.046, 0.15],
        [0.05, 0.165],
        [0.044, 0.163],
        [0.044, 0.05],
        [0.001, 0.05],
      ],
      18,
    );
    b.tube(
      [
        [0.05, 0.14, 0],
        [0.09, 0.13, 0],
        [0.09, 0.06, 0],
        [0.055, 0.04, 0],
      ],
      0.007,
      7,
    );
    N.glass(b, -0.12, 0, 0.03, '#d8e4e0');
    N.glass(b, -0.2, 0, -0.02, '#d8e4e0');
  });
  /* by the door: a hook, a calendar from a year that was better */
  b.use(china(), '#e8e2d0');
  b.box(1.32, 1.2, -2.69, 0.075, 0.115, 0.01, { r: 0.003 });
  b.use(black(), '#2a2620');
  b.box(1.32, 1.245, -2.7, 0.01, 0.026, 0.014);
  w.obj.smallSwitch = V(1.32, 1.26, -2.72);
  /* a pipe that knocks when the bakery next door runs its water */
  b.use(steel(), '#9aa694');
  b.tube(
    [
      [3.52, 0, -5.68],
      [3.52, 2.88, -5.68],
    ],
    0.035,
    10,
    false,
  );
  b.tube(
    [
      [3.52, 0.4, -5.68],
      [0.2, 0.4, -5.68],
    ],
    0.018,
    8,
    false,
  );
  b.use(gloss(), '#c8ccb8');
  for (let i = 0; i < 9; i++) {
    const x = 2.0 + i * 0.09;
    for (const z of [-0.05, 0.02]) b.box(x, 0.12, -5.62 + z, 0.055, 0.46, 0.034, { r: 0.016 });
    b.box(x, 0.54, -5.635, 0.062, 0.05, 0.12, { r: 0.02 });
  }
  w.phys.box(2.36, -5.62, 0.9, 0.2, 0, 0.6, 0, { nocam: true } as any);
}
const uvMetres = (g: THREE.BufferGeometry, W: number, H: number) => {
  const u = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * W, u.getY(i) * H);
};
/** From in here it is a mirror, and if the light is on out there it is not a good one. From out there it is a window. Everybody knows. */
function mirror(w: World, S: Sheet) {
  const b = w.b,
    X = 2.35,
    Y = 1.42,
    W = 1.5,
    H = 0.86,
    Z = -2.6;
  /* frame on both sides, a strip of label tape on this one and a note on the other */
  b.use(wood(), '#5e4028');
  for (const s of [1, -1]) {
    const z = Z + s * 0.095;
    b.box(X, Y + H / 2, z, W + 0.12, 0.06, 0.03, { r: 0.008 });
    b.box(X, Y - H / 2 - 0.06, z, W + 0.12, 0.06, 0.03, { r: 0.008 });
    for (const q of [1, -1]) b.box(X + q * (W / 2 + 0.03), Y - H / 2, z, 0.06, H, 0.03, { r: 0.008 });
  }
  b.push()
    .t(X - 0.4, Y + H / 2 + 0.03, Z - 0.1115)
    .ry(PI);
  S.pic(b, 'mirror', 0, 0, 0, 0.115, 0.02);
  b.pop();
  b.push().t(X + 0.02, Y + H / 2 + 0.135, Z + 0.083);
  S.card(b, 'one way', 0, -0.045, 0, 0.62, 0.0943, 0.0015, paint(), '#efe6d0');
  b.pop();
  w.phys.box(X, Z, W + 0.1, 0.12, 0.9, 1.95, 0, {} as any);
  /* smudges, where foreheads have been */
  const [c, g] = canvas(256, 148);
  g.fillStyle = '#000';
  g.fillRect(0, 0, 256, 148);
  const r = rng(77);
  for (let i = 0; i < 26; i++) {
    const x = r() * 256,
      y = r() * 148,
      q = g.createRadialGradient(x, y, 1, x, y, r.r(8, 30));
    q.addColorStop(0, `rgba(255,255,255,${r.r(0.05, 0.2)})`);
    q.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = q;
    g.fillRect(0, 0, 256, 148);
  }
  const far: THREE.Object3D[] = [],
    /* police.ts fills in what the mirror cannot see, or need not */
    M = { far, who: (): THREE.Object3D[] => [] };
  const smear = canvasTex(c),
    m = new Mirror({ p: V(X, Y, Z - 0.07), n: V(0, 0, -1), k: 0.55, hide: () => [face, back, ...far, ...M.who()] }),
    mm = new THREE.ShaderMaterial({
      uniforms: { ...m.u, tS: { value: smear }, uFake: { value: new THREE.Color('#20282a') } },
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader:
        'uniform mat4 uMir;varying vec4 vM;varying vec2 vU;void main(){vU=uv;vec4 p=modelMatrix*vec4(position,1.);vM=uMir*p;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: `uniform sampler2D tMir,tS;uniform float uMirOn;uniform vec3 uFake;varying vec4 vM;varying vec2 vU;
       void main(){float s=texture2D(tS,vU).r;vec3 c=uFake;if(uMirOn>.5)c=texture2D(tMir,vM.xy/vM.w).rgb*vec3(.74,.79,.77);c=c*(1.-s*.5)+s*vec3(.05,.052,.05);gl_FragColor=vec4(c*.84,.8);}`,
    });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mm);
  face.position.set(X, Y, Z - 0.07);
  face.rotation.y = PI;
  face.renderOrder = 3;
  face.onBeforeRender = (R, s, c2) => m.draw(R, s, c2);
  w.scene.add(face);
  /* the same pane from the front room: smoked glass */
  const bm = new THREE.MeshBasicMaterial({ color: '#0c1214', transparent: true, opacity: 0.42, depthWrite: false }),
    back = new THREE.Mesh(new THREE.PlaneGeometry(W, H), bm);
  back.position.set(X, Y, Z + 0.07);
  back.renderOrder = 3;
  w.scene.add(back);
  w.disposables.push({ dispose: () => (m.dispose(), mm.dispose(), bm.dispose(), smear.dispose()) });
  return Object.assign(M, { p: V(X, Y, Z), m, face });
}
// ---------------------------------------------------------------- what the lake left lying about
/** four things in bags on a tray, a pair of boots, his ledger, her pencil. Each is a group of its own; scenes may lift, hide or replace them */
function things(w: World, S: Sheet) {
  const H = TABLE.H,
    out: Record<string, { g: THREE.Group; p: THREE.Vector3 }> = {},
    put = (n: string, x: number, z: number, yaw: number, f: (b: Builder) => void, y = H) => {
      const b = new Builder(),
        g = new THREE.Group();
      f(b);
      b.build(g);
      g.position.set(x, y, z);
      g.rotation.y = yaw;
      g.traverse((o: any) => {
        if (!o.isMesh) return;
        o.matrixAutoUpdate = true;
        if (o.material.transparent) o.castShadow = false;
      });
      w.scene.add(g);
      out[n] = { g, p: V(x, y + 0.05, z) };
      return g;
    },
    TX = TABLE.x,
    TZ = TABLE.z,
    bag = (b: Builder, n: string, W: number, D: number, h: number) => {
      /* a clear bag, folded over once, with a card in it */
      b.use(mat(null, { rough: 0.18, transparent: true, opacity: 0.2, env: 1.6, side: THREE.DoubleSide, key: 'bag' }), '#e8eef0');
      b.surf(10, 6, (u, q) => {
        const e = Math.min(u, 1 - u, q, 1 - q) * 6;
        return [(u - 0.5) * W, 0.002 + h * Math.min(1, e) + 0.003 * Math.sin(u * 23 + q * 17), (0.5 - q) * D];
      });
      S.lie(b, 'b ' + n, W * 0.1, h + 0.004, D * 0.32, 0.1, 0.046, 0.04);
    };
  const b = w.b;
  at(b, [TX - 0.18, H, TZ - 0.21, 0.02], () => {
    b.use(steel(), '#8a948c');
    b.box(0, 0.001, 0, 0.72, 0.004, 0.32);
    for (const s of [1, -1]) {
      b.box(s * 0.36, 0.001, 0, 0.005, 0.024, 0.32);
      b.box(0, 0.001, s * 0.16, 0.72, 0.024, 0.005);
    }
  });
  /* 1952: a folding rule */
  put(
    'rule',
    TX - 0.42,
    TZ - 0.2,
    0.2,
    (q) => {
      const L = 0.165;
      for (let i = 0; i < 5; i++) {
        q.push().t(0, 0.004 + i * 0.0034, (i % 2) * 0.004);
        q.use(paint(), '#d8b84a');
        q.box(0, 0, 0, L, 0.003, 0.017);
        q.pop();
      }
      const [u0, v0, u1, v1] = S.uv('rule');
      q.use(S.m);
      q.quad(
        [-L / 2, 0.0202, 0.0085],
        [L / 2, 0.0202, 0.0085],
        [L / 2, 0.0202, -0.0085],
        [-L / 2, 0.0202, -0.0085],
        [u0, v0, u1, v0, u1, v1, u0, v1],
      );
      q.use(chrome(), '#b89048');
      for (const s of [1, -1]) q.cyl(s * (L / 2 - 0.008), 0.0045, 0, 0.006, 0.006, 0.0172, 10);
      bag(q, 'rule', 0.24, 0.13, 0.026);
    },
    H + 0.005,
  );
  /* 1958: a loop of wire */
  put(
    'snare',
    TX - 0.18,
    TZ - 0.215,
    -0.15,
    (q) => {
      q.use(chrome(), '#b08a5a');
      q.tube(
        Array.from({ length: 64 }, (_, i) => {
          const a = (i / 63) * TAU * 3.1;
          return [Math.sin(a) * (0.058 - i * 0.00012), 0.004 + i * 0.00016, Math.cos(a) * (0.05 - i * 0.0001)];
        }),
        0.0011,
        4,
        false,
      );
      q.tube(
        [
          [0.03, 0.013, 0.04],
          [0.06, 0.008, 0.055],
          [0.085, 0.004, 0.04],
        ],
        0.0011,
        4,
        false,
      );
      q.use(wood(), '#a8804e');
      q.bar(0.085, 0.006, 0.05, 0.085, 0.006, -0.03, 0.005, 7);
      bag(q, 'snare', 0.22, 0.17, 0.018);
    },
    H + 0.005,
  );
  /* 1971: a road map, folded wrong */
  put(
    'map',
    TX + 0.04,
    TZ - 0.2,
    0.12,
    (q) => {
      q.use(paint(), '#d8cba4');
      for (let i = 0; i < 5; i++) {
        q.push()
          .t(0.001 * (i % 2), 0.001 + i * 0.0026, 0)
          .ry(0.01 * (i - 2));
        q.box(0, 0, 0, 0.112, 0.0022, 0.176);
        q.pop();
      }
      S.lie(q, 'roads', 0, 0.0146, 0, 0.112, 0.171);
      bag(q, 'map', 0.17, 0.24, 0.02);
    },
    H + 0.005,
  );
  /* 1985: a pair of boots. They do not fit into a bag */
  put('boots', TX + 0.06, TZ + 0.1, 0.7, (q) => {
    for (const s of [1, -1]) {
      q.push()
        .t(s * 0.062, 0, s * 0.012)
        .ry(s * -0.05);
      q.use(black(), '#2a1e16');
      q.box(0, 0, 0.03, 0.094, 0.022, 0.29, { r: 0.012 });
      q.box(0, 0, -0.085, 0.086, 0.034, 0.07, { r: 0.008 });
      q.use(mat(null, { rough: 0.62, key: 'boot leather' }), '#8a5a30');
      q.surf(
        16,
        9,
        (u, t) => {
          const a = u * TAU,
            up = Math.pow(t, 1.15);
          const L = lerp(0.142, 0.064, Math.min(1, up * 2.2)),
            W2 = lerp(0.046, 0.048, up),
            cz = lerp(0.03, -0.055, Math.min(1, up * 2.0));
          return [Math.sin(a) * W2, 0.02 + up * 0.17, cz + Math.cos(a) * L];
        },
        { closed: true },
      );
      q.use(fabric(), '#3a3028');
      q.lathe(
        0,
        0.188,
        -0.055,
        [
          [0.05, 0],
          [0.056, 0.012],
          [0.05, 0.022],
          [0.04, 0.012],
          [0.036, -0.05],
        ].map(([r2, y]) => [r2, y]),
        14,
      );
      q.use(paint(), '#c8a878');
      for (let i = 0; i < 5; i++) q.bar(-0.022, 0.095 + i * 0.02, 0.066 - i * 0.012, 0.022, 0.101 + i * 0.02, 0.064 - i * 0.012, 0.0022, 4);
      q.pop();
    }
    tagged(q, S, 'b boots', 0.09, 0.18, 0.06, 0.3, { s: 0.11, drop: 0.05 });
  });
  /* his book. Nobody else has ever written in it, except once, in pencil */
  put('ledger', TX + 0.42, TZ + 0.1, -PI / 2, (q) => {
    q.use(mat('kraft'), '#3c5148');
    q.box(0, 0, 0, 0.46, 0.012, 0.31, { r: 0.004 });
    q.use(paint(), '#e6e4d2');
    for (const s of [1, -1]) q.box(s * 0.108, 0.012, 0, 0.212, 0.014, 0.288, { r: 0.004 });
    S.lie(q, 'ledger', 0, 0.0268, 0, 0.424, 0.28);
    q.use(gloss(), '#8a2c20');
    q.box(0.004, 0.0275, 0.09, 0.005, 0.0008, 0.16);
  });
  /* a pencil, sharp */
  put('pencil', TX - 0.5, TZ + 0.13, 0.5, (q) => {
    q.use(gloss(), '#d8a83a');
    q.bar(-0.085, 0.005, 0, 0.07, 0.005, 0, 0.0038, 6);
    q.use(wood(), '#d8b88a');
    q.tube(
      [
        [0.07, 0.005, 0],
        [0.086, 0.005, 0],
      ],
      (t) => 0.0038 * (1 - t * 0.75),
      6,
    );
    q.use(black(), '#1c1a16');
    q.tube(
      [
        [0.086, 0.005, 0],
        [0.091, 0.005, 0],
      ],
      0.0009,
      5,
    );
    q.use(gloss(), '#c87a6a');
    q.bar(-0.095, 0.005, 0, -0.085, 0.005, 0, 0.0039, 6);
  });
  w.obj.things = out;
}
