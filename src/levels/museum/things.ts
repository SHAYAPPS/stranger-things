// The exhibits. Origin at the foot of each thing (the hanging ones: at the nail, the wall behind them at -z), the front to +z.
import type * as THREE from 'three';
import { PI, rng, TAU } from '../../core/util';
import type { Builder } from '../../gfx/builder';
import { mat } from '../../gfx/materials';
import type { Sheet } from '../school/sheet';
import type { Case } from './cases';
import type { Glass } from './glass';
import { at, blk, china, chr, cloth, pnt, wd } from '../school/stuff';
export const BRASS = '#cfa04a',
  IRON = '#4a4d4e',
  TIN = '#a3aaa8',
  ENAMEL = '#efe9d8';
const ring = (b: Builder, y: number, R: number, r = 0.004, seg = 22) =>
  b.tube(
    Array.from({ length: seg + 1 }, (_, i) => [Math.sin((i / seg) * TAU) * R, y, Math.cos((i / seg) * TAU) * R]),
    r,
    5,
    false,
  );
/** a wheel with teeth, flat against x, y */
const cog = (b: Builder, R: number, n: number, t = 0.012) => {
  const p: number[][] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * TAU,
      q = i % 2 ? R : R * 0.88;
    p.push([Math.cos(a) * q, Math.sin(a) * q]);
  }
  b.prism(p, -t / 2, t / 2);
};
/** staves: a wooden tub that is wider at one end */
const tub = (b: Builder, r0: number, r1: number, h: number, c: string, n = 14) => {
  b.use(wd(), c);
  b.surf(
    n * 2,
    1,
    (u, v) => {
      const a = u * TAU,
        R = (r0 + (r1 - r0) * v) * (1 - 0.018 * (Math.round(u * n * 2) % 2));
      return [Math.sin(a) * R, v * h, Math.cos(a) * R];
    },
    { closed: true, us: 3, vs: h * 2, shade: (u) => 0.86 + 0.14 * Math.cos(u * TAU * n) },
  );
  b.cyl(0, 0.01, 0, r0 * 0.97, r0 * 0.97, 0.004, 16);
};
/** up and down for an hour */
export function churn(b: Builder) {
  tub(b, 0.135, 0.1, 0.44, '#a8713c');
  b.use(blk(), IRON);
  for (const [y, R] of [
    [0.06, 0.133],
    [0.22, 0.121],
    [0.39, 0.106],
  ])
    b.cyl(0, y, 0, R + 0.001, R - 0.002, 0.022, 20, { cap: false });
  b.use(wd(), '#b98148');
  b.cyl(0, 0.43, 0, 0.112, 0.108, 0.03, 18);
  b.cyl(0, 0.46, 0, 0.03, 0.026, 0.022, 12);
  b.col('#c08a50');
  b.cyl(0.004, 0.48, 0, 0.012, 0.011, 0.36, 9);
  b.sphere(0.004, 0.85, 0, 0.02, 0.018, 0.02, 10, 7);
}
/** two storeys: tea below, pasty above. Scratched into it with a nail: J. TERVO */
export function pail(b: Builder, art: Sheet) {
  b.push().s(1, 1, 0.74);
  b.use(chr(), TIN);
  b.cyl(0, 0, 0, 0.098, 0.104, 0.13, 20);
  b.cyl(0, 0.13, 0, 0.098, 0.096, 0.055, 20);
  b.cyl(0, 0.186, 0, 0.099, 0.07, 0.022, 20);
  b.cyl(0, 0.208, 0, 0.036, 0.04, 0.036, 14);
  b.col('#7f8886');
  ring(b, 0.131, 0.1035, 0.004);
  ring(b, 0.244, 0.04, 0.003, 14);
  b.pop();
  b.use(chr(), '#8f9694');
  b.tube(
    [
      [-0.104, 0.13, 0],
      [-0.1, 0.24, 0],
      [-0.05, 0.315, 0],
      [0.05, 0.315, 0],
      [0.1, 0.24, 0],
      [0.104, 0.13, 0],
    ],
    0.0032,
    5,
  );
  b.use(wd(), '#a8713c');
  b.push()
    .t(-0.045, 0.317, 0)
    .rz(-PI / 2);
  b.cyl(0, 0, 0, 0.011, 0.011, 0.09, 9);
  b.pop();
  art.hang(b, 'tervo', 0.005, 0.06, 0.0785, 0.085);
}
/** kept under the bed */
export function pot(b: Builder) {
  b.use(china(), ENAMEL);
  b.lathe(
    0,
    0,
    0,
    [
      [0.001, 0.004],
      [0.075, 0],
      [0.108, 0.035],
      [0.128, 0.085],
      [0.124, 0.128],
    ],
    22,
  );
  b.tube(
    [
      [0.118, 0.12, 0],
      [0.17, 0.118, 0],
      [0.176, 0.08, 0],
      [0.122, 0.05, 0],
    ],
    0.009,
    7,
  );
  /* the lid does not sit quite straight. Nobody wants to touch it */
  b.push().t(0.004, 0.135, 0).rz(0.07);
  b.lathe(
    0,
    0,
    0,
    [
      [0.132, 0],
      [0.118, 0.02],
      [0.07, 0.042],
      [0.001, 0.05],
    ],
    22,
  );
  b.col('#35568f');
  b.sphere(0, 0.062, 0, 0.016, 0.013, 0.016, 10, 7);
  b.pop();
  b.col('#35568f');
  ring(b, 0.13, 0.1275, 0.006);
  /* flowers, to make up for it */
  for (const [a, y, s] of [
    [-0.35, 0.08, 1],
    [0.3, 0.07, 0.8],
    [-0.95, 0.065, 0.7],
    [0.9, 0.085, 0.9],
  ]) {
    const R = 0.1265,
      X = Math.sin(a) * R,
      Z = Math.cos(a) * R;
    for (let i = 0; i < 5; i++) {
      b.col('#4d6fa8');
      b.push().t(X, y, Z).ry(a);
      b.sphere(Math.cos((i / 5) * TAU) * 0.012 * s, Math.sin((i / 5) * TAU) * 0.012 * s, 0, 0.0085 * s, 0.0085 * s, 0.003, 6, 4);
      b.pop();
    }
    b.col('#e0a83e');
    b.push().t(X, y, Z).ry(a);
    b.sphere(0, 0, 0.0015, 0.006 * s, 0.006 * s, 0.003, 6, 4);
    b.pop();
  }
}
/** six shirts at a time: a tub on three legs, a wheel, a wringer */
export function washer(b: Builder) {
  b.use(wd(), '#6b4322');
  for (let i = 0; i < 3; i++) {
    const a = 0.5 + (i / 3) * TAU;
    b.bar(Math.sin(a) * 0.2, 0, Math.cos(a) * 0.2, Math.sin(a) * 0.16, 0.2, Math.cos(a) * 0.16, 0.016, 7);
  }
  b.push().t(0, 0.18, 0);
  tub(b, 0.17, 0.2, 0.26, '#a8713c', 16);
  b.use(blk(), IRON);
  for (const [y, R] of [
    [0.04, 0.176],
    [0.19, 0.194],
  ])
    b.cyl(0, y, 0, R, R + 0.002, 0.02, 24, { cap: false });
  b.use(wd(), '#b98148');
  b.cyl(0, 0.26, 0, 0.208, 0.208, 0.026, 24);
  b.pop();
  /* the wheel stands across, with its crank */
  b.use(blk(), IRON);
  b.push().t(-0.08, 0.545, 0.08);
  b.cyl(0, -0.08, -0.02, 0.012, 0.012, 0.08, 8);
  b.rz(0.5);
  cog(b, 0.075, 16, 0.014);
  b.use(chr(), '#8b8f8c');
  b.box(0.05, -0.008, 0.014, 0.12, 0.016, 0.01);
  b.push()
    .t(0.105, 0, 0.018)
    .rx(PI / 2);
  b.use(pnt(), '#c8502f');
  b.cyl(0, 0, 0, 0.012, 0.014, 0.045, 10);
  b.pop();
  b.pop();
  /* two rolls to put your thumb between */
  b.use(wd(), '#8a5a30');
  for (const x of [0.03, 0.2]) b.box(x, 0.46, -0.06, 0.024, 0.24, 0.05);
  b.box(0.115, 0.69, -0.06, 0.2, 0.02, 0.055);
  b.use(pnt(), '#e9ddc0');
  for (const y of [0.55, 0.606]) {
    b.push()
      .t(0.042, y, -0.06)
      .rz(-PI / 2);
    b.cyl(0, 0, 0, 0.026, 0.026, 0.148, 12);
    b.pop();
  }
  b.use(chr(), '#8b8f8c');
  b.cyl(0.115, 0.71, -0.06, 0.008, 0.008, 0.04, 7);
  b.box(0.115, 0.745, -0.06, 0.07, 0.01, 0.014);
}
/** somebody has mended the thumb with what there was */
export function redMitten(b: Builder) {
  b.use(cloth(), '#a8322c');
  b.sphere(0, -0.075, 0, 0.042, 0.062, 0.014, 12, 9);
  b.box(0, -0.035, 0, 0.07, 0.05, 0.022, { r: 0.01 });
  b.push().t(0.045, -0.062, 0).rz(-0.6);
  b.sphere(0, 0, 0, 0.016, 0.032, 0.012, 8, 6);
  b.col('#3c5f86');
  b.sphere(0, 0.018, 0, 0.0168, 0.017, 0.0128, 8, 6);
  b.pop();
  b.col('#7a241f');
  for (let i = 0; i < 3; i++) b.box(0, -0.03 + i * 0.014, 0, 0.073, 0.005, 0.025);
}
export function egg(b: Builder) {
  b.use(wd(), '#c08a50');
  b.push().rz(0).t(-0.03, 0.026, 0);
  b.sphere(0, 0, 0, 0.038, 0.026, 0.026, 14, 10);
  b.pop();
  b.push()
    .t(0.002, 0.024, 0)
    .rz(-PI / 2 - 0.12);
  b.cyl(0, 0, 0, 0.008, 0.006, 0.075, 9);
  b.sphere(0, 0.078, 0, 0.009);
  b.pop();
}
export function hook(b: Builder) {
  b.use(china(), '#e8dcc0');
  b.push()
    .t(-0.085, 0.008, 0)
    .rz(-PI / 2);
  b.cyl(0, 0, 0, 0.007, 0.0085, 0.08, 9);
  b.pop();
  b.use(chr(), '#b8b4a8');
  b.tube(
    [
      [-0.005, 0.008, 0],
      [0.07, 0.008, 0],
      [0.09, 0.008, -0.005],
      [0.094, 0.008, -0.018],
      [0.082, 0.008, -0.026],
      [0.07, 0.008, -0.021],
    ],
    0.0026,
    6,
  );
}
export function iron(b: Builder) {
  const p = [
    [-0.06, -0.045],
    [0.03, -0.045],
    [0.085, 0],
    [0.03, 0.045],
    [-0.06, 0.045],
  ];
  b.use(blk(), IRON);
  b.push().rx(-PI / 2);
  b.prism(p, 0, 0.034);
  b.pop();
  b.tube(
    [
      [-0.045, 0.03, 0],
      [-0.05, 0.085, 0],
      [0.03, 0.09, 0],
      [0.035, 0.03, 0],
    ],
    0.006,
    6,
  );
  b.use(wd(), '#5c3219');
  b.push()
    .t(-0.045, 0.0885, 0)
    .rz(-PI / 2 + 0.05);
  b.cyl(0, 0, 0, 0.0115, 0.0115, 0.07, 10);
  b.pop();
}
/** hard felt, and a candle in a lump of clay */
export function hat(b: Builder) {
  b.use(pnt(), '#5a4a38');
  b.lathe(
    0,
    0,
    0,
    [
      [0.155, 0.004],
      [0.158, 0.012],
      [0.105, 0.02],
      [0.1, 0.06],
      [0.082, 0.1],
      [0.04, 0.12],
      [0.001, 0.124],
    ],
    22,
  );
  b.col('#8a7a60');
  b.sphere(0, 0.075, 0.092, 0.024, 0.02, 0.02, 9, 7);
  b.col('#efe6cc');
  b.cyl(0, 0.085, 0.1, 0.0095, 0.009, 0.075, 9);
  b.col('#2a2018');
  b.cyl(0, 0.16, 0.1, 0.0014, 0.0014, 0.012, 5);
  /* he had a name for it */
  b.col('#e8dcc0');
  b.sphere(0.012, 0.13, 0.106, 0.005, 0.012, 0.004, 6, 5);
}
/** it opens like an umbrella and turns, and somebody has left the red wool on */
export function swift(b: Builder) {
  b.use(wd(), '#b98148');
  b.cyl(0, 0, 0, 0.055, 0.04, 0.03, 14);
  b.cyl(0, 0.03, 0, 0.012, 0.01, 0.5, 9);
  b.sphere(0, 0.545, 0, 0.022, 0.03, 0.022, 10, 7);
  b.cyl(0, 0.13, 0, 0.022, 0.022, 0.03, 10);
  b.cyl(0, 0.43, 0, 0.022, 0.022, 0.03, 10);
  const n = 10;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU,
      x = Math.sin(a),
      z = Math.cos(a),
      /* every slat crosses its neighbor */ p = 0.32;
    for (const s of [1, -1]) {
      const X = Math.sin(a + s * p) * 0.17,
        Z = Math.cos(a + s * p) * 0.17;
      b.bar(x * 0.02, 0.145, z * 0.02, X, 0.29 + 0.05 * s, Z, 0.0042, 4);
      b.bar(x * 0.02, 0.445, z * 0.02, X, 0.29 - 0.05 * s, Z, 0.0042, 4);
    }
  }
  b.use(cloth(), '#a8322c');
  for (let k = 0; k < 4; k++)
    b.tube(
      Array.from({ length: 21 }, (_, i) => {
        const a = (i / 20) * TAU;
        return [Math.sin(a) * (0.168 + 0.004 * (k % 2)), 0.272 + k * 0.012 + 0.004 * Math.sin(a * 5 + k), Math.cos(a) * (0.168 + 0.004 * (k % 2))];
      }),
      0.0062,
      5,
      false,
    );
}
/** ten strings. Hangs by its narrow end */
export function kantele(b: Builder) {
  b.use(wd(), '#a86a34');
  const p = [
    [-0.035, 0.36],
    [0.045, 0.3],
    [0.13, -0.3],
    [0.1, -0.37],
    [-0.13, -0.36],
    [-0.1, 0.0],
  ].reverse();
  b.prism(p, 0.004, 0.044);
  b.use(blk(), '#1c140e');
  /* a sound hole shaped like a flower */
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + 0.3;
    b.push()
      .t(-0.012 + Math.cos(a) * 0.017, -0.12 + Math.sin(a) * 0.017, 0.0452)
      .rx(PI / 2);
    b.cyl(0, 0, 0, 0.011, 0.011, 0.0006, 9);
    b.pop();
  }
  b.use(chr(), '#d8d4c4');
  for (let i = 0; i < 10; i++) {
    const u = i / 9,
      x1 = -0.105 + u * 0.2,
      y1 = -0.335 + u * 0.01;
    b.bar(-0.025 + u * 0.06, 0.33 - u * 0.045, 0.047, x1, y1, 0.049, 0.0009, 3);
    b.cyl(x1, y1 - 0.004, 0.05, 0.0035, 0.0035, 0.008, 5);
  }
}
/** hangs from its frame */
export function board(b: Builder) {
  b.use(wd(), '#c09a64');
  for (const x of [-0.13, 0.13]) b.box(x, -0.32, 0.015, 0.026, 0.62, 0.022);
  b.box(0, 0.2, 0.015, 0.25, 0.1, 0.018);
  b.box(0, -0.2, 0.015, 0.25, 0.024, 0.02);
  b.use(chr(), '#b8bcb8');
  b.surf(1, 44, (u, v) => [(u - 0.5) * 0.24, -0.18 + v * 0.38, 0.014 + 0.005 * Math.sin(v * TAU * 11)], { flip: false });
}
/** a turnover with the letters of its owner in the corner */
export function pasty(b: Builder) {
  b.use(china(), '#e8e2d0');
  b.lathe(
    0,
    0,
    0,
    [
      [0.001, 0.004],
      [0.06, 0.002],
      [0.105, 0.014],
      [0.108, 0.018],
      [0.06, 0.009],
      [0.001, 0.009],
    ],
    24,
  );
  b.use(pnt(), '#a8783c');
  b.surf(
    18,
    8,
    (u, v) => {
      const a = u * PI,
        r = Math.sin(v * PI * 0.5);
      return [Math.cos(a) * 0.092 * (1 - 0.16 * v * v), 0.012 + 0.036 * r, Math.sin(a) * 0.058 * Math.cos(v * PI * 0.5) - 0.022];
    },
    { flip: true, shade: (u, v) => 0.8 + 0.25 * v + 0.1 * Math.sin(u * 19) },
  );
  /* the crimp */
  b.col('#8c5c2a');
  b.tube(
    Array.from({ length: 25 }, (_, i) => {
      const a = (i / 24) * PI;
      return [Math.cos(a) * 0.094, 0.016 + 0.003 * Math.sin(i * 2.6), Math.sin(a) * 0.061 - 0.022];
    }),
    0.0075,
    6,
  );
  b.col('#a8783c');
  b.push().t(0, 0.012, -0.022);
  b.box(0, 0, 0, 0.18, 0.036, 0.004, { r: 0.002 });
  b.pop();
  /* E. C. */
  b.use(blk(), '#3a2210');
  const L = (x: number, y: number, w: number, h: number) => {
    b.push().t(0.034, 0.041, 0.012).rx(-0.75);
    b.box(x, y, 0, w, h, 0.003);
    b.pop();
  };
  L(-0.012, -0.007, 0.002, 0.015);
  for (const y of [-0.007, 0, 0.007]) L(-0.008, y, 0.008, 0.002);
  L(0.004, -0.007, 0.002, 0.015);
  for (const y of [-0.007, 0.007]) L(0.008, y, 0.008, 0.002);
}
/** hangs by its handle, the pan at the bottom */
export function warmer(b: Builder) {
  b.use(wd(), '#5c3219');
  b.bar(0, 0.46, 0.03, 0, -0.18, 0.035, 0.013, 8);
  b.sphere(0, 0.475, 0.03, 0.018, 0.024, 0.018, 8, 6);
  b.use(chr(), BRASS);
  b.cyl(0, -0.2, 0.036, 0.018, 0.015, 0.05, 9);
  b.push()
    .t(0, -0.36, 0.035)
    .rx(PI / 2);
  b.cyl(0, -0.035, 0, 0.12, 0.155, 0.045, 26);
  b.lathe(
    0,
    0.01,
    0,
    [
      [0.158, 0],
      [0.16, 0.008],
      [0.12, 0.02],
      [0.001, 0.026],
    ],
    26,
  );
  b.pop();
  b.use(blk(), '#3a2210');
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    b.push()
      .t(Math.cos(a) * 0.075, -0.36 + Math.sin(a) * 0.075, 0.0625)
      .rx(PI / 2);
    b.cyl(0, 0, 0, 0.0055, 0.0055, 0.001, 7);
    b.pop();
  }
}
/** two letters in it */
export function toaster(b: Builder) {
  b.use(chr(), '#c8ccc8');
  b.box(0, 0.016, 0, 0.17, 0.15, 0.1, { r: 0.03 });
  b.use(blk(), '#1c1a18');
  b.box(0, 0, 0, 0.18, 0.02, 0.11, { r: 0.006 });
  for (const z of [0.022, -0.022]) b.box(0, 0.1652, z, 0.125, 0.0015, 0.022);
  b.box(0.095, 0.09, 0, 0.018, 0.014, 0.03, { r: 0.004 });
  b.use(pnt(), '#efe6d0');
  b.push().t(0.004, 0.1, 0.022).rz(0.05);
  b.box(0, 0, 0, 0.115, 0.13, 0.002);
  b.col('#a83a2a');
  b.box(0.043, 0.1, 0.0012, 0.018, 0.022, 0.001);
  b.pop();
  b.col('#d8c8a4');
  b.push().t(-0.006, 0.1, -0.022).rz(-0.08);
  b.box(0, 0, 0, 0.12, 0.105, 0.002);
  b.pop();
}
/** clamped to the table, and with a pencil in it, so that people understand */
export function peeler(b: Builder) {
  b.use(blk(), '#5a2420');
  b.box(0, -0.05, 0, 0.05, 0.05, 0.07, { r: 0.006 });
  b.box(0, 0, 0, 0.03, 0.12, 0.03, { r: 0.006 });
  b.push()
    .t(-0.03, 0.12, 0)
    .ry(PI / 2);
  cog(b, 0.062, 20, 0.009);
  b.pop();
  b.push()
    .t(-0.03, 0.055, 0.045)
    .ry(PI / 2);
  cog(b, 0.026, 10, 0.009);
  b.pop();
  b.push()
    .t(-0.08, 0.12, 0)
    .rz(-PI / 2);
  b.cyl(0, 0, 0, 0.006, 0.006, 0.18, 8);
  b.pop();
  b.box(-0.085, 0.085, 0, 0.008, 0.1, 0.014);
  b.use(wd(), '#8a5a30');
  b.push()
    .t(-0.125, 0.09, 0)
    .rz(-PI / 2);
  b.cyl(0, 0, 0, 0.011, 0.013, 0.04, 9);
  b.pop();
  b.use(chr(), '#b8b4a8');
  for (const d of [0, 1, 2]) b.bar(0.1, 0.12, 0, 0.13, 0.12 + 0.012 * Math.cos(d * 2.1), 0.012 * Math.sin(d * 2.1), 0.0016, 4);
  b.tube(
    [
      [0.02, 0.1, 0.04],
      [0.09, 0.16, 0.05],
      [0.16, 0.145, 0.02],
      [0.168, 0.13, 0.004],
    ],
    0.0035,
    5,
  );
  b.use(pnt(), '#d8a828');
  b.push()
    .t(0.115, 0.12, 0)
    .rz(-PI / 2);
  b.cyl(0, 0, 0, 0.0042, 0.0042, 0.13, 6);
  b.col('#c8605a');
  b.cyl(0, -0.012, 0, 0.0044, 0.0044, 0.013, 7);
  b.col('#e0c08a');
  b.cyl(0, 0.13, 0, 0.0042, 0.001, 0.016, 6);
  b.pop();
}
/** a stick, and what was once most of a rooster. On its nail */
export function duster(b: Builder) {
  b.use(wd(), '#8a5a30');
  b.cyl(0, -0.26, 0.03, 0.011, 0.009, 0.28, 8);
  b.use(pnt(), '#b8402f');
  b.cyl(0, -0.285, 0.03, 0.017, 0.014, 0.03, 10);
  b.use(cloth(), '#4a3528');
  const r = rng(4);
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4,
      u = i / 26;
    b.col(['#4a3528', '#6b4a34', '#8a6a4a', '#3a2a24'][i % 4]);
    b.push()
      .t(0, -0.29, 0.03)
      .ry(a)
      .rx(PI - 0.22 - 0.5 * u + r.r(-0.05, 0.05));
    b.sphere(0, 0.085, 0, 0.021, 0.085, 0.009, 7, 5);
    b.pop();
  }
}
/** what a teacher rings when it is over. Stands on its mouth */
export function handbell(b: Builder) {
  b.use(chr(), BRASS);
  b.lathe(
    0,
    0,
    0,
    [
      [0.074, 0],
      [0.071, 0.012],
      [0.054, 0.04],
      [0.045, 0.085],
      [0.03, 0.118],
      [0.012, 0.13],
      [0.001, 0.132],
    ],
    20,
  );
  b.use(wd(), '#5c3219');
  b.lathe(
    0,
    0.128,
    0,
    [
      [0.009, 0],
      [0.014, 0.02],
      [0.011, 0.055],
      [0.015, 0.095],
      [0.012, 0.125],
      [0.001, 0.135],
    ],
    12,
  );
}
/** a card on its little stand: back edge up */
export function stands(b: Builder, art: Sheet, id: string, x: number, y: number, z: number, yaw: number, tilt: number, w = 0.2) {
  at(b, x, y, z, yaw, () => {
    b.rx(-tilt);
    art.hang(b, id, 0, 0, 0.003, w);
    b.use(wd(), '#5c3a20');
    b.box(0, -(w / art.ratio(id)) / 2 - 0.008, -0.004, w * 1.02, 0.008, 0.018);
  });
}
/** the typed card that belongs to a thing: on its holder, or pinned to the wall */
export function caseCard(b: Builder, art: Sheet, k: Case, w = 0.24) {
  const [x, y, z] = k.card,
    id = 'c:' + k.id;
  if (k.tilt) return stands(b, art, id, x, y, z, k.yaw, k.tilt, w);
  at(b, x, y, z, k.yaw, () => {
    art.hang(b, id, 0, 0, 0.002, w);
    b.use(chr(), '#c0beb0');
    b.sphere(0, w / art.ratio(id) / 2 - 0.009, 0.004, 0.0035, 0.0035, 0.0035, 7, 5);
  });
}
/**
 * A case: wood below, glass above. Middle on the floor at the origin of the builder. `y` is where the felt is, `top` where the lid is.
 * `wall`: its back stands against a wall at -z and is made of wood. `legs`: a table with a glass lid
 */
export function vitrine(
  b: Builder,
  g: Glass,
  o: { w: number; d: number; y: number; top: number; legs?: boolean; wall?: boolean; felt?: string; wood?: string; doors?: number },
) {
  const { w, d, y, top } = o,
    c = o.wood || '#6e4526',
    P = 0.032;
  b.use(wd(), c);
  if (o.legs) {
    for (const s of [1, -1]) for (const q of [1, -1]) b.box(s * (w / 2 - 0.05), 0, q * (d / 2 - 0.05), 0.055, y - 0.1, 0.055, { r: 0.006 });
    b.box(0, y - 0.12, 0, w - 0.02, 0.1, d - 0.02, { r: 0.006 });
    b.box(0, 0.2, 0, w - 0.1, 0.022, 0.05);
  } else {
    b.box(0, 0.06, 0, w - 0.03, y - 0.08, d - 0.03);
    b.col('#3a2416');
    b.box(0, 0, 0, w - 0.08, 0.06, d - 0.08);
    b.col(c);
    const n = o.doors ?? Math.round(w / 0.7);
    for (let i = 0; i < n; i++) {
      const W = (w - 0.1) / n,
        X = (i - (n - 1) / 2) * W;
      b.box(X, 0.1, d / 2 - 0.012, W - 0.03, y - 0.19, 0.016, { r: 0.005 });
      b.use(chr(), BRASS);
      b.sphere(X + (i % 2 ? -1 : 1) * (W / 2 - 0.06), y * 0.55, d / 2 + 0.006, 0.011, 0.011, 0.011, 8, 6);
      b.use(wd(), c);
    }
  }
  b.box(0, y - 0.03, 0, w, 0.028, d, { r: 0.006 });
  b.use(cloth(), o.felt || '#4a5a3c');
  b.quad([-w / 2 + P, y, d / 2 - P], [w / 2 - P, y, d / 2 - P], [w / 2 - P, y, -d / 2 + P], [-w / 2 + P, y, -d / 2 + P]);
  /* the frame */
  b.use(wd(), c);
  for (const s of [1, -1]) {
    for (const q of [1, -1]) b.box(s * (w / 2 - P / 2), y, q * (d / 2 - P / 2), P, top - y, P);
    b.box(0, top - P, s * (d / 2 - P / 2), w, P, P);
    b.box(s * (w / 2 - P / 2), top - P, 0, P, P, d);
  }
  if (o.wall) {
    b.col('#c8b48c');
    b.box(0, y, -d / 2 + 0.008, w - 0.02, top - y, 0.012);
  }
  const k = b.cast;
  b.cast = b.recv = false;
  b.use(g.m);
  b.pic(0, (y + top) / 2, d / 2 - 0.006, w - P * 2, top - y - P);
  if (!o.wall) b.pic(0, (y + top) / 2, -d / 2 + 0.006, w - P * 2, top - y - P);
  for (const s of [1, -1]) at(b, s * (w / 2 - 0.006), 0, 0, PI / 2, () => b.pic(0, (y + top) / 2, 0, d - P * 2, top - y - P));
  b.quad(
    [-w / 2 + P, top - 0.004, d / 2 - P],
    [w / 2 - P, top - 0.004, d / 2 - P],
    [w / 2 - P, top - 0.004, -d / 2 + P],
    [-w / 2 + P, top - 0.004, -d / 2 + P],
  );
  b.cast = k;
  b.recv = true;
  b.solid(0, 0, 0, w, top, d, { nocam: true });
}
/** one tin with a label from the row of eight */
export function tin(b: Builder, art: Sheet, i: number, x: number, y: number, z: number, r = 0.042, h = 0.11, turn = 0) {
  const u = art.uv('tins'),
    u0 = u[0] + ((u[2] - u[0]) * i) / 8,
    u1 = u[0] + ((u[2] - u[0]) * (i + 1)) / 8,
    n = 14;
  b.use(art.paper);
  let p = -1;
  for (let k = 0; k <= n; k++) {
    const a = turn + (k / n - 0.5) * TAU,
      s = Math.sin(a),
      c = Math.cos(a),
      /* the label goes round once, and a bit of it is always at the back */ f = Math.abs(k / n - 0.5) * 2,
      U = f < 0.62 ? 0.5 + ((k / n - 0.5) / 0.62) * 0.98 : k / n < 0.5 ? 0.01 : 0.99,
      j = b.v(x + s * r, y, z + c * r, s, 0, c, u0 + (u1 - u0) * U, u[1]);
    b.v(x + s * r, y + h, z + c * r, s, 0, c, u0 + (u1 - u0) * U, u[3]);
    if (p >= 0) {
      b.tri(p, j, j + 1);
      b.tri(p, j + 1, p + 1);
    }
    p = j;
  }
  b.use(chr(), '#b8b4a8');
  b.cyl(x, y + h, z, r * 1.02, r * 1.02, 0.004, 12);
}
/** a brass post with a hook on top, for ropes */
export function post(b: Builder, x: number, z: number, h = 0.92) {
  b.use(chr(), BRASS);
  b.cyl(x, 0, z, 0.12, 0.09, 0.03, 18);
  b.cyl(x, 0.03, z, 0.016, 0.016, h - 0.05, 9, { cap: false });
  b.sphere(x, h, z, 0.03, 0.03, 0.03, 10, 7);
}
/** the rope between two of them */
export function rope(b: Builder, x0: number, z0: number, x1: number, z1: number, y = 0.86, c = '#7a2430') {
  b.use(cloth(), c);
  b.tube(
    Array.from({ length: 13 }, (_, i) => {
      const u = i / 12;
      return [x0 + (x1 - x0) * u, y - 0.2 * (1 - Math.pow(u * 2 - 1, 2)), z0 + (z1 - z0) * u];
    }),
    0.017,
    7,
  );
}
/** an opal globe on a brass rod. The light is the level's business */
export function pendant(b: Builder, lens: THREE.Material, x: number, y: number, z: number, ceil: number, r = 0.15) {
  b.use(chr(), BRASS);
  b.cyl(x, ceil - 0.03, z, 0.05, 0.075, 0.03, 16);
  b.cyl(x, y + r * 0.9, z, 0.008, 0.008, ceil - y - r * 0.9 - 0.02, 7, { cap: false });
  b.cyl(x, y + r * 0.86, z, 0.075, 0.05, 0.05, 16);
  b.use(lens);
  b.sphere(x, y, z, r, r * 0.92, r, 20, 14);
}
/** she is slow, but she hits every key. Faces +z: that is where the person sits */
export function typewriter(b: Builder, art: Sheet) {
  b.use(blk(), '#26282a');
  b.box(0, 0.01, 0, 0.36, 0.07, 0.34, { r: 0.02 });
  b.push().t(0, 0.08, -0.05).rx(0.5);
  b.box(0, 0, 0, 0.3, 0.08, 0.13, { r: 0.02 });
  b.pop();
  b.box(0, 0.08, -0.115, 0.36, 0.09, 0.07, { r: 0.02 });
  b.use(pnt(), '#1c1a18');
  b.push()
    .t(-0.21, 0.2, -0.12)
    .rz(-PI / 2);
  b.cyl(0, 0, 0, 0.022, 0.022, 0.42, 12);
  b.pop();
  b.use(chr(), '#c0beb0');
  b.box(0, 0.185, -0.098, 0.34, 0.006, 0.006);
  b.bar(-0.2, 0.2, -0.12, -0.27, 0.235, -0.09, 0.005, 5);
  b.use(pnt(), '#e8dcc0');
  for (let r = 0; r < 4; r++)
    for (let i = 0; i < 10; i++) b.cyl(-0.135 + i * 0.03 + r * 0.004, 0.078 + (3 - r) * 0.012, 0.045 + r * 0.032, 0.0105, 0.0105, 0.012, 8);
  b.use(wd(), '#8a5a30');
  b.box(0, 0.074, 0.172, 0.2, 0.012, 0.018, { r: 0.004 });
  /* the card that is in it */
  b.push().t(0, 0.27, -0.13).rx(-0.22);
  art.hang(b, 'typing', 0, 0, 0.004, 0.23);
  b.pop();
}
/** everybody asks what is in it. A plaster bone */
export function ham(b: Builder) {
  b.use(china(), '#e8e2d0');
  b.lathe(
    0,
    0,
    0,
    [
      [0.001, 0.004],
      [0.09, 0.002],
      [0.165, 0.016],
      [0.17, 0.02],
      [0.09, 0.01],
      [0.001, 0.01],
    ],
    24,
  );
  b.use(pnt(), '#b4583c');
  b.push().t(-0.015, 0.078, 0).rz(0.12);
  b.surf(
    20,
    12,
    (u, v) => {
      const a = u * TAU,
        t = (v - 0.5) * PI,
        R = Math.cos(t) * (0.075 + 0.02 * Math.sin(t * 1.2 - 0.5));
      return [Math.sin(t) * 0.125, Math.cos(a) * R * 0.94, Math.sin(a) * R];
    },
    { closed: true, flip: true, shade: (u, v) => 0.82 + 0.18 * Math.abs(Math.sin(u * TAU * 6 + v * 9)) },
  );
  b.col('#efe6d0');
  b.push()
    .t(-0.12, 0, 0)
    .rz(PI / 2);
  b.cyl(0, 0, 0, 0.013, 0.012, 0.05, 9);
  b.sphere(0.008, 0.055, 0, 0.016);
  b.sphere(-0.008, 0.055, 0, 0.016);
  b.pop();
  /* somebody has checked */
  for (const [x, y, z, r] of [
    [0.055, 0.058, 0.052, 0.031],
    [0.028, 0.068, 0.056, 0.025],
    [0.08, 0.036, 0.05, 0.024],
  ])
    b.sphere(x, y, z, r, r, r * 0.8, 9, 7);
  b.pop();
}
/** a shoe. Nobody knows whose */
export function shoe(b: Builder, c = '#5a3a26') {
  b.use(mat(null, { rough: 0.5, key: 'museum-shoe' }), c);
  b.box(0, 0, 0.0, 0.088, 0.02, 0.27, { r: 0.008 });
  b.sphere(0, 0.045, 0.07, 0.044, 0.036, 0.07, 12, 8);
  b.box(0, 0.016, -0.055, 0.078, 0.07, 0.15, { r: 0.028 });
  b.cyl(0, 0.07, -0.075, 0.04, 0.043, 0.075, 12, { cap: false });
  b.col('#241812');
  b.cyl(0, 0.138, -0.075, 0.04, 0.04, 0.002, 12);
  b.box(0, -0.012, -0.1, 0.08, 0.02, 0.07, { r: 0.004 });
  b.use(cloth(), '#2a2420');
  for (let i = 0; i < 4; i++) b.bar(-0.024, 0.078 + i * 0.017, 0.012 - i * 0.014, 0.024, 0.08 + i * 0.017, 0.01 - i * 0.014, 0.0032, 4);
}
