// The back half of Marrow Lanes: where people sit, eat, complain about shoes and wait for their turn. Two steps up from the lanes,
// so that everybody can see. Dot stands where she can see all six, and has never once said why.
import * as THREE from 'three';
import { Builder } from '../../gfx/builder';
import { glow, mat } from '../../gfx/materials';
import * as N from '../../kit/int';
import { C, lerp, PI, rng, TAU, V } from '../../core/util';
import type { World } from '../../core/world';
import type { Sheet } from '../whitlock/sheet';
import { at, coat } from '../whitlock/kitchen';
import { glassDoor } from '../whitlock/door';
import { BALLS, black, china, chrome, fabric, gloss, HW, paint, R, TOP, vinyl, wood } from './hall';
import { FOUL, LX, PX } from './oil';
import { has } from '../../play/state';
import { TEAMS } from './prints';
import { PROJ } from './wall';
/** the two steps up, and where each floor begins */
export const Y1 = 0.18,
  Y2 = 0.36,
  ZA = 4.85,
  ZB = 6.1,
  ZW = 10.6,
  /** the two ways down between the seats */
  AISLE = 1.8,
  ROWA = 4.25,
  ROWB = 5.45,
  /** where the four seats of a bench are, from its middle */
  FOUR = [-0.87, -0.29, 0.29, 0.87];
export const plastic = () => mat(null, { rough: 0.35, side: THREE.DoubleSide, key: 'enamel' });
/** house balls, resting: a colour, three holes, and a shine */
export function ball(b: Builder, x: number, y: number, z: number, k: number, turn = 0) {
  b.use(gloss(), BALLS[k % BALLS.length][0]);
  b.sphere(x, y, z, R, R, R, 16, 11);
  b.use(black(), '#0c0a08');
  b.push()
    .t(x, y, z)
    .ry(turn)
    .rx(-0.9 - (k % 3) * 0.2);
  for (const [u, v] of [
    [-0.014, 0.02],
    [0.014, 0.02],
    [0, -0.034],
  ]) {
    const n = Math.sqrt(Math.max(0, R * R - u * u - v * v));
    b.push().t(u, v, n + 0.0006);
    b.cyl(0, 0, 0, 0.0001, 0.0001, 0, 3);
    b.surf(8, 1, (a, q) => [Math.cos(a * TAU) * 0.0105 * q, Math.sin(a * TAU) * 0.0105 * q, 0], { flip: true });
    b.pop();
  }
  b.pop();
}
// ---- where people sit
/** one moulded seat, looking +z, its floor at y 0 */
function seat(b: Builder, c: string) {
  const P: [number, number][] = [
      [0.225, 0.405],
      [0.205, 0.432],
      [0.12, 0.428],
      [0, 0.412],
      [-0.11, 0.422],
      [-0.172, 0.47],
      [-0.2, 0.58],
      [-0.222, 0.7],
      [-0.25, 0.79],
      [-0.27, 0.805],
    ],
    n = P.length - 1;
  b.use(plastic(), c);
  b.surf(8, n, (u, v) => {
    const i = Math.round(v * n),
      [z, y] = P[i],
      s = u * 2 - 1,
      e = s * s * s * s,
      up = i < 5 ? 0.045 : 0,
      fw = i >= 5 ? 0.075 : 0,
      W = 0.235 - (i > 7 ? 0.035 * (i - 7) : 0);
    return [s * W, y + e * up, z + e * fw];
  });
}
export function seats(w: World) {
  const b = w.b,
    row = (x: number, y: number, z: number, first: number) => {
      at(b, [x, y, z, PI], () => {
        FOUR.forEach((q, i) => {
          b.push().t(-q, 0, 0);
          seat(b, (i + first) % 2 ? '#7a3f1e' : '#d2652a');
          b.pop();
        });
        b.use(black(), '#2a2420');
        b.box(0, 0.33, -0.02, 2.2, 0.05, 0.06);
        for (const s of [-0.58, 0.58]) {
          b.box(s, 0, -0.02, 0.05, 0.34, 0.05);
          b.box(s, 0, -0.02, 0.07, 0.02, 0.42);
        }
      });
      w.phys.box(x, z + 0.05, 2.2, 0.42, y, y + 0.7, 0, { nocam: true } as any);
    };
  for (const x of PX) {
    row(x, 0, ROWA, 0);
    row(x, Y1, ROWB, 1);
  }
  /* what people leave on seats */
  at(b, [PX[2] + 0.87, 0, ROWA, PI + 0.2], () => {
    b.use(fabric(), '#3a5a4a');
    b.box(0, 0.43, 0.02, 0.3, 0.07, 0.22, { r: 0.03 });
  });
  at(b, [PX[0] - 0.29, Y1, ROWB, PI + 0.2], () => {
    b.use(vinyl(), '#a83a2a');
    b.box(0, 0.425, 0, 0.34, 0.2, 0.2, { r: 0.05 });
    b.use(black(), '#1c1712');
    b.tube(
      [
        [-0.09, 0.61, 0],
        [-0.07, 0.69, 0],
        [0.07, 0.69, 0],
        [0.09, 0.61, 0],
      ],
      0.01,
      5,
    );
  });
}
/** a desk for whoever keeps the score, with the sheet, a pencil on a string and half a hot dog */
function scoreDesk(w: World, S: Sheet, x: number, k: number) {
  const b = w.b;
  at(b, [x, 0, 3.12, 0], () => {
    b.use(black(), '#2a2420');
    b.cyl(0, 0, 0, 0.19, 0.16, 0.03, 18);
    b.cyl(0, 0.02, 0, 0.035, 0.035, 0.68, 10);
    b.use(paint(), '#c05a28');
    b.box(0, 0.68, 0, 0.92, 0.09, 0.44, { r: 0.015 });
    b.use(wood(), '#8a5630');
    b.box(0, 0.77, 0, 0.96, 0.02, 0.48, { r: 0.006 });
    S.lie(b, 'score', -0.12, 0.7925, 0, 0.42, 0.29, PI + 0.06 * (k ? 1 : -1));
    b.use(paint(), '#e9b44c');
    b.bar(0.12, 0.797, 0.03, 0.27, 0.797, -0.06, 0.0035, 6);
    b.use(black(), '#1c1712');
    b.tube(
      [
        [0.27, 0.797, -0.06],
        [0.32, 0.795, -0.12],
        [0.36, 0.795, -0.04],
        [0.44, 0.793, -0.1],
      ],
      0.0012,
      4,
    );
    /* a pop with a straw, and a basket of what is left */
    b.use(china(), k ? '#f4efe0' : '#d2652a');
    b.lathe(
      0.33,
      0.79,
      0.13,
      [
        [0.032, 0],
        [0.044, 0.115],
        [0.041, 0.115],
        [0.03, 0.006],
      ],
      14,
    );
    b.use(paint(), '#f4efe0');
    b.bar(0.33, 0.8, 0.13, 0.355, 0.97, 0.14, 0.003, 5);
    b.use(paint(), '#a83a2a');
    b.box(-0.39, 0.79, 0.1, 0.14, 0.035, 0.1, { r: 0.01 });
    b.use(paint(), '#e2b45a');
    const r = rng(7 + k);
    for (let i = 0; i < 9; i++)
      at(b, [-0.39 + r.r(-0.05, 0.05), 0.815, 0.1 + r.r(-0.03, 0.03), r.r(0, 3)], () => b.box(0, 0, 0, 0.055, 0.009, 0.009));
  });
  w.phys.box(x, 3.12, 0.9, 0.44, 0, 0.8, 0, { nocam: true } as any);
}
/** the trolley with the projector on it. The school lent it to her in 1968 */
function trolley(w: World) {
  const b = w.b,
    { x, z } = PROJ;
  at(b, [x, 0, z, 0], () => {
    b.use(mat('metal', { rough: 0.8 }), '#7a7c70');
    b.box(0, 0.785, 0, 0.78, 0.025, 0.5, { r: 0.004 });
    b.box(0, 0.4, 0, 0.74, 0.02, 0.46);
    b.box(0, 0.12, 0, 0.74, 0.02, 0.46);
    for (const s of [1, -1]) for (const q of [1, -1]) b.box(s * 0.365, 0.07, q * 0.225, 0.025, 0.73, 0.025);
    b.use(black(), '#1c1a17');
    for (const s of [1, -1])
      for (const q of [1, -1]) {
        b.push()
          .t(s * 0.365, 0.035, q * 0.225)
          .rz(PI / 2);
        b.cyl(0, -0.012, 0, 0.035, 0.035, 0.024, 12);
        b.pop();
      }
    /* clean sheets, and the pencils that write on them */
    b.use(gloss(), '#c8d4d4');
    b.box(-0.02, 0.42, 0.02, 0.34, 0.035, 0.3);
    b.use(china(), '#8a4a2a');
    b.lathe(
      -0.31,
      0.81,
      0.14,
      [
        [0.03, 0],
        [0.036, 0.09],
        [0.032, 0.09],
        [0.026, 0.01],
      ],
      12,
    );
    ['#1c1712', '#1c1712', '#a83a2a'].forEach((c, i) => {
      b.use(paint(), c);
      b.bar(-0.31 + (i - 1) * 0.01, 0.82, 0.14, -0.31 + (i - 1) * 0.034, 0.965, 0.13 + i * 0.014, 0.0055, 6);
    });
    /* the flex goes off under the carpet, and everybody has fallen over it once */
    b.use(black(), '#1c1a17');
    b.tube(
      [
        [-0.23, 0.9, 0.1],
        [-0.42, 0.7, 0.2],
        [-0.45, 0.1, 0.28],
        [-0.5, 0.008, 0.42],
        [-0.7, 0.008, 0.9],
        [-1.1, 0.008, 1.05],
      ],
      0.006,
      5,
    );
  });
  w.phys.box(x, z, 0.78, 0.5, 0, 1.0, 0, { nocam: true } as any);
  w.obj.sheets = V(x - 0.02, 0.5, z);
  w.obj.pencil = V(x - 0.31, 0.93, z + 0.14);
}
/** where the balls come back to: a long dish on a stand, with a hole in the end that is one ball wide */
export const RACK = { z0: 0.98, z1: 2.02, y: 0.6 };
function ballRack(w: World, x: number, n: number, seed: number) {
  const b = w.b,
    r = rng(seed),
    L = RACK.z1 - RACK.z0,
    m = (RACK.z0 + RACK.z1) / 2,
    ring = 30,
    pw = (q: number) => Math.sign(q) * Math.abs(q) ** 0.72;
  /* a long tub on a foot, with a chrome lip. Rows: how wide, how high */
  const shell = (rows: [number, number][]) =>
    b.surf(ring, rows.length - 1, (u, v) => {
      const a = u * TAU,
        [k, y] = rows[Math.round(v * (rows.length - 1))];
      return [x + pw(Math.sin(a)) * 0.245 * k, y, m + pw(Math.cos(a)) * (L / 2) * k];
    });
  b.use(black(), '#241a14');
  shell([
    [0.66, 0],
    [0.66, 0.075],
  ]);
  b.use(gloss(), '#8a3f1c');
  shell([
    [0.68, 0.07],
    [0.8, 0.09],
    [0.87, 0.2],
    [0.9, 0.3],
  ]);
  b.use(gloss(), '#f0dfb4');
  shell([
    [0.9, 0.3],
    [0.912, 0.335],
  ]);
  b.use(gloss(), '#d2652a');
  shell([
    [0.912, 0.335],
    [0.95, 0.44],
    [1, 0.53],
    [1, 0.59],
    [0.985, 0.6],
    [0.95, 0.6],
  ]);
  b.use(fabric(), '#4a3a30');
  shell([
    [0.95, 0.6],
    [0.93, 0.56],
    [0.86, 0.532],
    [0.4, 0.525],
    [0.001, 0.525],
  ]);
  b.use(chrome(), '#c8c2b4');
  b.tube(
    Array.from({ length: ring + 1 }, (_, i) => {
      const a = (i / ring) * TAU;
      return [x + pw(Math.sin(a)) * 0.245, 0.6, m + pw(Math.cos(a)) * (L / 2)];
    }),
    0.0105,
    6,
    false,
  );
  /* a fan for wet hands. The front half of the dish belongs to the ball that is in the game */
  b.use(chrome(), '#c8c2b4');
  b.cyl(x, 0.6, RACK.z1 - 0.045, 0.052, 0.058, 0.05, 16);
  b.use(black(), '#1c1712');
  b.cyl(x, 0.65, RACK.z1 - 0.045, 0.043, 0.043, 0.002, 16);
  const P: [number, number][] = [
    [-0.115, 0.44],
    [0.11, 0.35],
    [-0.105, 0.2],
  ];
  for (let i = 0; i < n; i++) ball(b, x + P[i][0], RACK.y + 0.045, m + P[i][1] - 0.12, r.i(0, 8), r() * 6);
  w.phys.box(x, m, 0.5, L + 0.1, 0, 0.75, 0, { nocam: true } as any);
}
/** two shelves of house balls along each wall */
function ballShelf(w: World, s: number) {
  const b = w.b,
    x = s * (HW - 0.17),
    r = rng(s + 5);
  b.use(wood(), '#8a5630');
  for (const y of [0.24, 0.66]) {
    b.box(x, y, 3.95, 0.28, 0.03, 1.72);
    b.box(x - s * 0.13, y + 0.03, 3.95, 0.02, 0.05, 1.72);
  }
  for (const z of [3.08, 4.82]) b.box(x, 0, z, 0.3, 1.0, 0.04);
  b.box(x, 1.0, 3.95, 0.32, 0.035, 1.8);
  for (const y of [0.27, 0.69])
    for (let i = 0; i < 7; i++) {
      if (r() < 0.22) continue;
      ball(b, x, y + R, 3.24 + i * 0.237, r.i(0, 8), r() * 6);
    }
  w.phys.box(x, 3.95, 0.34, 1.84, 0, 1.0, 0, { nocam: true } as any);
}
// ---- the shoe counter
/** one half of a pair, heel towards +z: a person who rents shoes looks at heels */
function shoe(b: Builder, x: number, y: number, z: number, a: string, c: string, k: number) {
  const prof = (u: number) => 0.034 + 0.012 * Math.sin(u * PI * 0.9 + 0.4) * k;
  b.push().t(x, y, z);
  b.use(black(), '#5a3a22');
  b.surf(7, 1, (u, v) => {
    const q = u * PI;
    return [Math.cos(q) * prof(0) * 1.04, v * 0.018, Math.sin(q) * 0.028 - 0.02];
  });
  b.use(vinyl(), a);
  /* the heel and what you see of the sides */
  b.surf(8, 4, (u, v) => {
    const q = u * PI,
      h = 0.018 + v * 0.062,
      t = 1 - v * 0.24;
    return [Math.cos(q) * prof(0) * t, h, Math.sin(q) * 0.03 * t - 0.02 - (1 - Math.sin(q)) * 0.12];
  });
  b.use(vinyl(), c);
  b.box(0, 0.026, 0.0085 - 0.0005, 0.024, 0.026, 0.004);
  b.surf(4, 2, (u, v) => [(u - 0.5) * 0.052, 0.078 + 0.018 * Math.sin(v * PI), -0.03 - v * 0.09]);
  b.pop();
}
const COLS = 10,
  ROWS_ = 6;
export const HOLES = { x0: -5.68, x1: -3.12, y0: 0.92, y1: 2.72, z: ZW - 0.02 };
function shoes(w: World, S: Sheet) {
  const b = w.b,
    { x0, x1, y0, y1, z } = HOLES,
    W = x1 - x0,
    H = y1 - y0,
    D = 0.27,
    r = rng(53),
    cw = W / COLS,
    rh = H / ROWS_;
  b.use(wood(), '#6a4326');
  b.box((x0 + x1) / 2, y0 - 0.03, z - 0.012, W + 0.06, H + 0.06, 0.02);
  b.use(wood(), '#a87444');
  for (let i = 0; i <= COLS; i++) b.box(x0 + i * cw, y0, z - D / 2 - 0.01, 0.018, H, D);
  for (let j = 0; j <= ROWS_; j++) b.box((x0 + x1) / 2, y0 + j * rh - 0.009, z - D / 2 - 0.01, W + 0.018, 0.018, D);
  at(b, [(x0 + x1) / 2, y1 + 0.06, z - D - 0.022, PI], () => {
    b.use(wood(), '#6a4326');
    b.box(0, -0.045, -0.012, W + 0.05, 0.13, 0.02);
    S.pic(b, 'sizes', 0, 0.02, 0, W, 0.105);
  });
  /* a pair for nearly everybody, heels out. The league has most of the nines */
  for (let j = 0; j < ROWS_; j++)
    for (let i = 0; i < COLS; i++) {
      const cx = x1 - (i + 0.5) * cw,
        y = y0 + j * rh + 0.009,
        out = r() < (i > 3 && i < 8 ? 0.34 : 0.12);
      if (i === 5 && j === 3) continue;
      if (out) {
        /* what they came in is here instead, until ours come back */
        const c = ['#5a3a24', '#3a2a1e', '#7a5a34', '#4a4a44', '#8a2f24'][r.i(0, 5)];
        at(b, [cx, y, z - 0.17, PI + r.r(-0.15, 0.15)], () => {
          for (const s of [1, -1]) {
            b.use(vinyl(), c);
            b.push().t(s * 0.055, 0, 0.03);
            b.box(0, 0.014, -0.05, 0.074, 0.07, 0.17, { r: 0.022 });
            b.box(0, 0.05, 0.0, 0.07, r.r(0.05, 0.15), 0.075, { r: 0.022 });
            b.use(black(), '#1c1712');
            b.box(0, 0, -0.05, 0.08, 0.018, 0.18, { r: 0.006 });
            b.pop();
          }
        });
        continue;
      }
      const t = r.i(0, 3),
        a = ['#a83a2a', '#23405e', '#2f6a4a'][t],
        c = ['#ece0c4', '#d8962c', '#ece0c4'][t];
      at(b, [cx, y, z - D + 0.03, PI], () => {
        shoe(b, 0.05, 0, 0, a, c, i / COLS);
        shoe(b, -0.05, 0, -0.004, c, a, i / COLS);
      });
    }
  /* the postmaster */
  at(b, [x1 - 5.5 * cw, y0 + 3 * rh + 0.012, z - D + 0.012, PI], () => {
    S.card(b, 'halvorsen', 0, 0.02, 0, 0.21, 0.1, 0.002, paint(), '#f4ecd6');
  });
  w.obj.holes = V((x0 + x1) / 2, 1.8, z - D);
  w.obj.halvorsen = V(x1 - 5.5 * cw, y0 + 3 * rh + 0.1, z - D);
  /* over them: her father's snowshoes. He walked everywhere, and quietly */
  for (const s of [1, -1])
    at(b, [-4.4 + s * 0.16, 2.93, z - 0.05, PI], () => {
      b.rz(s * 1.12);
      b.use(wood(), '#b88a54');
      b.tube(
        Array.from({ length: 25 }, (_, i) => {
          const a = (i / 24) * TAU,
            y = Math.cos(a);
          return [Math.sin(a) * 0.12 * (1 - 0.32 * (y < 0 ? -y : 0)), y * (y < 0 ? 0.52 : 0.34), s * 0.012];
        }),
        0.008,
        5,
        false,
      );
      b.use(paint(), '#e0cfa4');
      for (let i = 0; i < 9; i++) b.bar(-0.1 + 0.003 * i, 0.24 - i * 0.055, s * 0.012, 0.1 - 0.003 * i, 0.27 - i * 0.06, s * 0.012, 0.0016, 3);
      for (const q of [-0.06, 0, 0.06]) b.bar(q, 0.28, s * 0.012, q * 0.7, -0.3, s * 0.012, 0.0016, 3);
      b.use(wood(), '#b88a54');
      for (const q of [0.14, -0.13]) b.bar(-0.11, q, s * 0.012, 0.11, q, s * 0.012, 0.006, 5);
    });
  w.obj.snowshoes = V(-4.4, 2.9, z - 0.1);
}
export const DESK = { x0: -5.8, x1: -2.95, z: 8.05, H: 1.04, D: 0.56 };
function shoeCounter(w: World, S: Sheet, day: boolean) {
  const b = w.b,
    { x0, x1, z, H, D } = DESK,
    c = (x0 + x1) / 2,
    W = x1 - x0,
    T = Y2 + H;
  b.use(paint(), '#c05a28');
  b.box(c, Y2, z, W, H - 0.04, D - 0.1);
  b.use(paint(), '#dc9a34');
  b.box(c, Y2 + 0.52, z - D / 2 + 0.046, W, 0.09, 0.01);
  b.use(paint(), '#6a3a20');
  b.box(c, Y2 + 0.4, z - D / 2 + 0.046, W, 0.09, 0.01);
  b.box(x1 + 0.005, Y2 + 0.4, z, 0.01, 0.21, D - 0.1);
  b.use(black(), '#2a2018');
  b.box(c, Y2, z - 0.03, W, 0.1, D - 0.02);
  b.use(wood(), '#8a5630');
  b.box(c + 0.02, T - 0.04, z, W + 0.06, 0.04, D, { r: 0.012 });
  b.solid(c, Y2, z, W, H, D, { nocam: true });
  /* the price, on two chains */
  at(b, [c - 0.1, 2.86, z - 0.12, PI], () => {
    S.card(b, 'shoes', 0, 0, 0, 1.56, 0.37, 0.03, wood(), '#7a4a28');
    b.push().t(0, 0, -0.032).ry(PI);
    S.pic(b, 'shoes', 0, 0.185, 0, 1.56, 0.37);
    b.pop();
    b.use(chrome(), '#a8a49a');
    for (const s of [1, -1]) b.bar(s * 0.66, 0.36, -0.015, s * 0.66, 0.66, -0.015, 0.004, 4);
  });
  /* on top, from the wall: the till, the spray, a bell, pencils */
  at(b, [x0 + 0.42, T, z + 0.02, PI], () => {
    b.use(paint(), '#8a8474');
    b.box(0, 0, 0, 0.42, 0.12, 0.38, { r: 0.012 });
    b.push().t(0, 0.12, 0.04).rx(-0.5);
    b.box(0, 0, 0, 0.38, 0.05, 0.26, { r: 0.01 });
    b.use(china(), '#e8e0cc');
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) b.box(-0.14 + i * 0.056, 0.05, -0.08 + j * 0.055, 0.034, 0.014, 0.034, { r: 0.005 });
    b.use(china(), '#a83a2a');
    b.box(0.15, 0.05, 0, 0.034, 0.014, 0.18, { r: 0.005 });
    b.pop();
    b.use(paint(), '#8a8474');
    b.box(0, 0.12, -0.13, 0.36, 0.26, 0.1, { r: 0.014 });
    b.use(black(), '#15110d');
    b.box(0, 0.24, -0.078, 0.28, 0.09, 0.004);
  });
  for (const [x, dz] of [
    [-4.72, 0.05],
    [-4.62, -0.08],
  ]) {
    b.use(gloss(), '#e8e0c8');
    b.cyl(x, T, z + dz, 0.031, 0.031, 0.17, 16);
    b.use(chrome(), '#c8c2b4');
    b.lathe(
      x,
      T + 0.17,
      z + dz,
      [
        [0.031, 0],
        [0.026, 0.012],
        [0.012, 0.018],
        [0.012, 0.032],
        [0.001, 0.034],
      ],
      14,
    );
    at(b, [x, T + 0.085, z + dz, PI + 0.2], () => {
      S.pic(b, 'spray', 0, 0, 0.0318, 0.05, 0.12);
    });
  }
  b.use(mat(null, { rough: 0.35, metal: 0.85, key: 'brass' }), '#c8a04a');
  b.lathe(
    -3.95,
    T + 0.012,
    z - 0.05,
    [
      [0.045, 0],
      [0.043, 0.018],
      [0.028, 0.036],
      [0.006, 0.044],
      [0.006, 0.052],
      [0.001, 0.054],
    ],
    18,
  );
  b.use(black(), '#1c1712');
  b.cyl(-3.95, T, z - 0.05, 0.05, 0.05, 0.012, 18);
  at(b, [-3.62, T, z - 0.12, PI + 0.12], () => {
    S.card(b, 'pencil', 0, 0.0, 0.05, 0.16, 0.064, 0.002, paint(), '#f4ecd6');
    b.use(china(), '#dc9a34');
    b.lathe(
      0,
      0,
      0,
      [
        [0.036, 0],
        [0.04, 0.1],
        [0.036, 0.1],
        [0.032, 0.01],
      ],
      14,
    );
    b.use(paint(), '#e9b44c');
    b.bar(0.005, 0.02, 0, 0.03, 0.17, 0.01, 0.0035, 6);
  });
  /* a pair waiting to be put back, a pad of score sheets, her cup */
  at(b, [-4.25, T, z + 0.02, PI + 0.5], () => {
    shoe(b, 0.05, 0, 0.05, '#a83a2a', '#ece0c4', 0.4);
    shoe(b, -0.05, 0, 0.03, '#ece0c4', '#a83a2a', 0.4);
  });
  b.use(paint(), '#e8ead8');
  at(b, [-5.02, T, z - 0.02, 0.12], () => b.box(0, 0, 0, 0.3, 0.03, 0.21));
  b.use(china(), '#2f7a74');
  b.lathe(
    -3.2,
    T,
    z + 0.12,
    [
      [0.03, 0],
      [0.038, 0.02],
      [0.04, 0.09],
      [0.036, 0.09],
      [0.034, 0.02],
    ],
    16,
  );
  /* on the front of it */
  at(b, [-3.5, Y2 + 0.62, z - D / 2 + 0.04, PI], () => S.card(b, 'lost', 0, 0, 0.012, 0.3, 0.215, 0.002, paint(), '#eee6d0'));
  at(b, [-4.9, Y2 + 0.6, z - D / 2 + 0.04, PI], () => S.card(b, 'rules', 0, -0.32, 0.012, 0.46, 0.58, 0.002, paint(), '#f0e6cc'));
  w.obj.lost = V(-3.5, Y2 + 0.75, z - D / 2);
  w.obj.rules = V(-4.9, Y2 + 0.58, z - D / 2);
  w.obj.bell = V(-3.95, T + 0.06, z - 0.05);
  w.obj.spray = V(-4.66, T + 0.1, z);
  /* behind it: a stool with a cushion, the oil, the mop that nobody else may touch */
  at(b, [-5.25, Y2, 9.1, 0.4], () => {
    b.use(wood(), '#8a5630');
    b.cyl(0, 0.62, 0, 0.17, 0.17, 0.03, 20);
    for (let i = 0; i < 4; i++) {
      const a = PI / 4 + (i * PI) / 2;
      b.bar(Math.cos(a) * 0.1, 0.62, Math.sin(a) * 0.1, Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2, 0.014, 7);
    }
    b.use(fabric(), '#4a2f5e');
    b.sphere(0, 0.675, 0, 0.17, 0.04, 0.17, 16, 7);
  });
  const can: [number, number, number, number] = day ? [PX[0] + 0.55, 0, -0.35, PI * 0.12] : [-3.2, Y2, 8.75, PI];
  at(b, can, () => {
    b.use(gloss(), '#c05a28');
    b.box(0, 0, 0, 0.23, 0.3, 0.13, { r: 0.015 });
    b.use(black(), '#1c1712');
    b.cyl(0.06, 0.3, 0, 0.022, 0.022, 0.03, 12);
    b.box(-0.03, 0.31, 0, 0.1, 0.016, 0.02);
    S.pic(b, 'oil', 0, 0.15, 0.0655, 0.215, 0.24);
  });
  w.obj.oil = V(can[0], can[1] + 0.2, can[2] - 0.07);
  if (day) oiling(w, S);
  b.use(wood(), '#c8a06a');
  b.bar(-2.99, Y2 + 0.05, 10.3, -2.99, Y2 + 1.5, 10.52, 0.012, 7);
  b.use(fabric(), '#e8dcc0');
  b.sphere(-2.99, Y2 + 0.05, 10.27, 0.13, 0.06, 0.09, 12, 6);
  /* on the wall behind her: the telephone, and next to it three minutes of sand on a shelf of its own */
  N.wallphone(w, [-HW + 0.012, Y2 + 1.42, 9.5, PI / 2], '#d8c49a');
  w.obj.phone = V(-HW + 0.09, Y2 + 1.38, 9.5);
  at(b, [-HW + 0.012, Y2 + 1.2, 9.98, PI / 2], () => {
    b.use(wood(), '#8a5630');
    b.box(0, 0, 0.05, 0.2, 0.016, 0.1, { r: 0.004 });
    for (const s of [1, -1]) b.box(s * 0.07, -0.05, 0.03, 0.014, 0.05, 0.06);
    S.card(b, 'minutes', 0, 0.19, 0.002, 0.17, 0.109, 0.002, paint(), '#f4ecd6');
    b.push().t(0.02, 0.016, 0.055);
    b.use(wood(), '#a83a2a');
    for (const y of [0, 0.128]) b.cyl(0, y, 0, 0.034, 0.034, 0.008, 16);
    for (let i = 0; i < 3; i++) {
      const a = (i * TAU) / 3 + 0.4;
      b.bar(Math.cos(a) * 0.027, 0.004, Math.sin(a) * 0.027, Math.cos(a) * 0.027, 0.132, Math.sin(a) * 0.027, 0.003, 6);
    }
    /* it has run out. It usually has */
    b.use(fabric(), '#e8c890');
    b.lathe(
      0,
      0.009,
      0,
      [
        [0.017, 0],
        [0.0185, 0.014],
        [0.012, 0.026],
        [0.001, 0.031],
      ],
      12,
    );
    b.use(mat(null, { rough: 0.08, metal: 0.1, transparent: true, opacity: 0.32, env: 1.6, key: 'jar' }), '#c8d0cc');
    b.lathe(
      0,
      0.008,
      0,
      [
        [0.018, 0],
        [0.0215, 0.02],
        [0.015, 0.044],
        [0.0035, 0.06],
        [0.015, 0.076],
        [0.0215, 0.1],
        [0.018, 0.12],
      ],
      14,
    );
    b.pop();
  });
  w.obj.timer = V(-HW + 0.07, Y2 + 1.34, 9.98);
  /* the trophy. It says 1897 */
  at(b, [-3.16, T, z - 0.1, PI + 0.25], () => {
    b.use(wood(), '#4a2f1c');
    b.box(0, 0, 0, 0.17, 0.075, 0.15, { r: 0.006 });
    S.pic(b, 'trophy', 0, 0.038, 0.0765, 0.15, 0.056);
    b.use(mat(null, { rough: 0.35, metal: 0.85, key: 'brass' }), '#d8ae54');
    b.lathe(
      0,
      0.075,
      0,
      [
        [0.05, 0],
        [0.045, 0.012],
        [0.014, 0.03],
        [0.018, 0.06],
        [0.012, 0.09],
        [0.03, 0.12],
        [0.062, 0.17],
        [0.074, 0.24],
        [0.07, 0.24],
        [0.05, 0.17],
        [0.001, 0.13],
      ],
      20,
    );
    for (const s of [1, -1])
      b.tube(
        [
          [s * 0.068, 0.3, 0],
          [s * 0.11, 0.295, 0],
          [s * 0.112, 0.25, 0],
          [s * 0.058, 0.225, 0],
        ],
        0.006,
        6,
      );
    b.push().t(0.13, 0, 0.07).rx(-0.12);
    S.card(b, 'off', 0, 0, 0, 0.12, 0.067, 0.0015, paint(), '#f4ecd6');
    b.pop();
  });
  w.obj.trophy = V(-3.16, T + 0.14, z - 0.14);
  w.obj.shoeDesk = V(-4.3, T, z);
}
// ---- something to eat
export const BAR = { x: 4.35, z0: 6.8, z1: 9.6, H: 1.04, D: 0.56 };
function snacks(w: World, S: Sheet, day: boolean) {
  const b = w.b,
    { x, z0, z1, H, D } = BAR,
    c = (z0 + z1) / 2,
    L = z1 - z0,
    T = Y2 + H;
  b.use(paint(), '#dc9a34');
  b.box(x, Y2, c, D - 0.12, H - 0.04, L);
  b.use(paint(), '#6a3a20');
  for (let i = 0; i < 24; i++) b.box(x - D / 2 + 0.055, Y2 + 0.12, z0 + 0.06 + i * (L / 24), 0.016, H - 0.2, 0.05);
  b.use(black(), '#2a2018');
  b.box(x - 0.03, Y2, c, D - 0.04, 0.1, L);
  b.use(wood(), '#8a5630');
  b.box(x, T - 0.04, c, D, 0.04, L + 0.06, { r: 0.012 });
  b.use(chrome(), '#b8b2a4');
  b.tube(
    [
      [x - 0.42, Y2 + 0.2, z0 + 0.05],
      [x - 0.42, Y2 + 0.2, z1 - 0.05],
    ],
    0.018,
    8,
  );
  for (let i = 0; i < 4; i++) b.bar(x - 0.42, Y2 + 0.2, z0 + 0.3 + i * 0.72, x - 0.24, Y2 + 0.2, z0 + 0.3 + i * 0.72, 0.009, 6);
  b.solid(x, Y2, c, D, H, L, { nocam: true });
  /* stools that turn */
  for (const z of STOOLS) {
    b.use(chrome(), '#b8b2a4');
    b.cyl(x - 0.66, Y2, z, 0.17, 0.15, 0.02, 18);
    b.cyl(x - 0.66, Y2 + 0.02, z, 0.028, 0.028, 0.6, 10);
    b.lathe(
      x - 0.66,
      Y2 + 0.6,
      z,
      [
        [0.16, 0],
        [0.172, 0.012],
        [0.172, 0.05],
        [0.165, 0.055],
      ],
      20,
    );
    b.use(vinyl(), '#a83a2a');
    b.lathe(
      x - 0.66,
      Y2 + 0.645,
      z,
      [
        [0.166, 0],
        [0.17, 0.02],
        [0.15, 0.042],
        [0.001, 0.05],
      ],
      20,
    );
    w.phys.box(x - 0.66, z, 0.3, 0.3, Y2, Y2 + 0.7, 0, { nocam: true } as any);
  }
  // on the counter
  /* eggs. The label has a year on it, and it is not this one */
  b.use(china(), '#efe2b8');
  const eg = rng(74);
  for (let i = 0; i < 13; i++)
    b.sphere(x + 0.02 + eg.r(-0.05, 0.05), T + 0.04 + Math.floor(i / 4) * 0.05, 7.12 + eg.r(-0.05, 0.05), 0.022, 0.029, 0.022, 8, 6);
  b.use(mat(null, { rough: 0.08, metal: 0.1, transparent: true, opacity: 0.32, env: 1.6, key: 'jar' }), '#c8c88a');
  b.lathe(
    x + 0.02,
    T + 0.002,
    7.12,
    [
      [0.001, 0],
      [0.095, 0.002],
      [0.1, 0.02],
      [0.1, 0.24],
      [0.075, 0.275],
      [0.075, 0.3],
    ],
    20,
  );
  b.use(chrome(), '#c8c2b4');
  b.cyl(x + 0.02, T + 0.3, 7.12, 0.082, 0.082, 0.025, 20);
  at(b, [x - 0.085, T + 0.09, 7.12, -PI / 2], () => S.pic(b, 'eggs', 0, 0, 0, 0.1, 0.075));
  w.obj.eggs = V(x - 0.02, T + 0.16, 7.12);
  /* red, yellow, and napkins you can only get out in eights */
  for (const z of [7.75, 8.9]) {
    b.use(gloss(), '#b8281c');
    b.lathe(x + 0.06, T, z, SQUEEZE, 12);
    b.use(gloss(), '#e2a82a');
    b.lathe(x + 0.06, T, z + 0.09, SQUEEZE, 12);
    b.use(chrome(), '#c8c2b4');
    b.box(x + 0.05, T, z - 0.14, 0.1, 0.13, 0.12, { r: 0.012 });
    b.use(paint(), '#f4efe0');
    b.box(x - 0.002, T + 0.02, z - 0.14, 0.006, 0.09, 0.08);
  }
  /* pie. There is one piece missing, as there is under every glass dome in the world */
  at(b, [x + 0.02, T, 8.32, 0], () => {
    b.use(china(), '#f4efe0');
    b.cyl(0, 0, 0, 0.05, 0.07, 0.05, 16);
    b.cyl(0, 0.05, 0, 0.17, 0.17, 0.012, 26);
    b.use(fabric(), '#c8924a');
    b.surf(22, 1, (u, v) => {
      const a = 0.5 + u * (TAU - 0.85);
      return [Math.sin(a) * 0.14, 0.062 + v * 0.045, Math.cos(a) * 0.14];
    });
    b.use(fabric(), '#d8a85a');
    b.surf(22, 2, (u, v) => {
      const a = 0.5 + u * (TAU - 0.85),
        q = 1 - v;
      return [Math.sin(a) * 0.14 * q, 0.107 + 0.012 * Math.sin(v * PI * 0.5) + 0.003 * Math.sin(a * 9) * q, Math.cos(a) * 0.14 * q];
    });
    b.use(vinyl(), '#6a1c2a');
    for (const a of [0.5, 0.5 + TAU - 0.85])
      b.surf(1, 1, (u, v) => [Math.sin(a) * 0.138 * u, 0.064 + v * 0.045, Math.cos(a) * 0.138 * u], { flip: a > 1 });
    b.use(mat(null, { rough: 0.08, metal: 0.1, transparent: true, opacity: 0.32, env: 1.6, key: 'jar' }), '#c8d0cc');
    b.lathe(
      0,
      0.062,
      0,
      [
        [0.165, 0],
        [0.162, 0.08],
        [0.13, 0.14],
        [0.06, 0.17],
        [0.012, 0.176],
        [0.016, 0.2],
        [0.001, 0.21],
      ],
      22,
    );
  });
  w.obj.pie = V(x, T + 0.12, 8.32);
  /* Saturday's paper. Dot has a stack of them under the counter and is not selling */
  if (!day) {
    S.lie(b, 'paper', x - 0.03, T + 0.003, 9.3, 0.29, 0.387, 0.09 - PI / 2);
    w.obj.paper = V(x - 0.03, T + 0.02, 9.3);
  }
  // along the wall
  const X = HW - 0.26;
  b.use(paint(), '#7a3f1e');
  b.box(X, Y2, c, 0.46, 0.86, L);
  b.use(chrome(), '#a8a294');
  b.box(X - 0.01, Y2 + 0.86, c, 0.5, 0.035, L);
  b.use(paint(), '#6a3418');
  for (let i = 0; i < 4; i++) {
    b.box(X - 0.232, Y2 + 0.12, z0 + (i + 0.5) * (L / 4), 0.014, 0.66, L / 4 - 0.05, { r: 0.004 });
    b.use(chrome(), '#b8b2a4');
    b.box(X - 0.246, Y2 + 0.68, z0 + (i + 0.5) * (L / 4), 0.012, 0.014, 0.12);
    b.use(paint(), '#6a3418');
  }
  b.solid(X, Y2, c, 0.5, 0.9, L);
  const Q = Y2 + 0.895;
  /* the griddle, and six sausages that have been going round since four o'clock */
  b.use(black(), '#241f1a');
  b.box(X, Q, 9.2, 0.42, 0.1, 0.6, { r: 0.01 });
  b.use(chrome(), '#8a857a');
  b.box(X, Q + 0.1, 9.2, 0.38, 0.012, 0.56);
  b.use(vinyl(), '#a85a34');
  for (const [dx, dz] of [
    [-0.08, -0.12],
    [0.05, -0.1],
    [-0.05, 0.1],
  ])
    b.cyl(X + dx, Q + 0.112, 9.2 + dz, 0.05, 0.048, 0.014, 14);
  b.use(chrome(), '#c8c2b4');
  b.box(X, Q, 8.42, 0.36, 0.07, 0.62, { r: 0.012 });
  for (let i = 0; i < 6; i++) {
    b.push()
      .t(X - 0.13 + i * 0.052, Q + 0.095, 8.42)
      .rx(PI / 2);
    b.cyl(0, -0.27, 0, 0.013, 0.013, 0.54, 10);
    b.pop();
  }
  b.use(vinyl(), '#b04a30');
  for (let i = 0; i < 5; i++)
    for (const q of i % 2 ? [-0.1] : [-0.14, 0.08]) {
      b.push()
        .t(X - 0.104 + i * 0.052, Q + 0.124, 8.42 + q)
        .rx(PI / 2);
      b.cyl(0, -0.07, 0, 0.014, 0.014, 0.14, 9);
      b.pop();
    }
  w.obj.dogs = V(X - 0.1, Q + 0.12, 8.42);
  /* coffee: two pots on two rings */
  at(b, [X + 0.02, Q, 7.72, -PI / 2], () => {
    b.use(chrome(), '#c8c2b4');
    b.box(0, 0, -0.02, 0.5, 0.05, 0.34, { r: 0.01 });
    b.box(0, 0.05, -0.13, 0.5, 0.36, 0.1, { r: 0.01 });
    b.box(0, 0.36, -0.02, 0.5, 0.07, 0.32, { r: 0.012 });
    for (const s of [1, -1]) {
      b.use(black(), '#1c1712');
      b.cyl(s * 0.125, 0.05, 0.03, 0.07, 0.07, 0.008, 18);
      b.use(mat(null, { rough: 0.08, metal: 0.1, transparent: true, opacity: 0.32, env: 1.6, key: 'jar' }), '#c8d0cc');
      b.lathe(
        s * 0.125,
        0.058,
        0.03,
        [
          [0.06, 0],
          [0.07, 0.03],
          [0.066, 0.08],
          [0.04, 0.12],
          [0.042, 0.13],
        ],
        18,
      );
      b.use(vinyl(), '#2a160c');
      b.cyl(s * 0.125, 0.06, 0.03, 0.062, 0.066, s > 0 ? 0.055 : 0.018, 18);
      b.use(black(), s > 0 ? '#1c1712' : '#c05a28');
      b.box(s * 0.125, 0.09, 0.118, 0.022, 0.085, 0.03, { r: 0.008 });
      b.cyl(s * 0.125, 0.182, 0.03, 0.043, 0.043, 0.012, 16);
    }
  });
  w.obj.coffee = V(X - 0.1, Q + 0.14, 7.72);
  /* cups, stacked the way somebody stacks them who has been doing it for thirty-three years */
  b.use(china(), '#e8dcc0');
  for (let i = 0; i < 9; i++) {
    const [dz, y] = i < 5 ? [i * 0.082, 0] : i < 8 ? [0.041 + (i - 5) * 0.082, 0.07] : [0.123, 0.14];
    b.lathe(X - 0.08, Q + y, 7.0 + dz, CUP, 12);
  }
  // over it
  at(b, [HW - 0.02, 2.02, 8.42, -PI / 2], () => {
    b.use(wood(), '#6a4326');
    b.box(0, 0, 0, 1.12, 1.18, 0.04);
    S.pic(b, 'menu', 0, 0.59, 0.0215, 1.04, 1.1);
  });
  w.obj.menu = V(HW - 0.1, 2.6, 8.42);
  /* the shelf. The thermos came back in 1958 with his name on it; she fills it every morning */
  at(b, [HW - 0.13, 1.86, 7.28, -PI / 2], () => {
    b.use(wood(), '#a87444');
    b.box(0, -0.03, 0, 0.92, 0.03, 0.24, { r: 0.005 });
    for (const s of [1, -1]) b.box(s * 0.36, -0.15, -0.02, 0.025, 0.12, 0.16);
    b.use(gloss(), '#2f5a40');
    b.cyl(-0.12, 0, 0.02, 0.05, 0.05, 0.235, 20);
    b.use(chrome(), '#b8b2a4');
    b.lathe(
      -0.12,
      0.235,
      0.02,
      [
        [0.051, 0],
        [0.051, 0.01],
        [0.044, 0.02],
        [0.043, 0.075],
        [0.036, 0.085],
        [0.001, 0.087],
      ],
      18,
    );
    b.cyl(-0.12, 0, 0.02, 0.0515, 0.0515, 0.014, 20);
    b.use(chrome(), '#8a8578');
    b.sphere(-0.1, 0.1, 0.068, 0.012, 0.016, 0.004, 8, 5);
    at(b, [-0.12, 0.165, 0.072, 0], () => S.pic(b, 'jb', 0, 0, 0, 0.056, 0.02));
    at(b, [0.03, 0, 0.09, 0.14], () => S.card(b, 'nosale', 0, 0, 0, 0.13, 0.06, 0.0015, paint(), '#f4ecd6'));
    b.use(wood(), '#4a2f1c');
    b.push().t(0.22, 0, 0).rx(-0.1);
    b.box(0, 0, -0.008, 0.2, 0.25, 0.012);
    S.pic(b, 'trapper', 0, 0.125, 0, 0.168, 0.218);
    b.pop();
    /* and a clean ring in the dust, the size of a cup */
    b.use(fabric(), '#b8946a');
    for (const [x0, x1] of [
      [-0.45, -0.335],
      [-0.245, -0.18],
    ])
      b.box((x0 + x1) / 2, 0.0004, 0.01, x1 - x0, 0.0006, 0.2);
    b.use(wood(), '#8a5a34');
    b.lathe(
      -0.29,
      0.0005,
      0.02,
      [
        [0.041, 0],
        [0.045, 0.0008],
        [0.041, 0.0012],
      ],
      24,
    );
  });
  /* when somebody has found it, it stands where it belongs */
  {
    const q = new Builder();
    q.cast = false;
    q.push()
      .t(HW - 0.13, 1.86, 7.28)
      .ry(-PI / 2);
    q.use(mat(null, { rough: 0.4, side: THREE.DoubleSide, key: 'enamel' }), '#b8beba');
    q.lathe(
      -0.29,
      0.001,
      0.02,
      [
        [0.001, 0.003],
        [0.036, 0],
        [0.04, 0.006],
        [0.043, 0.075],
        [0.0445, 0.077],
        [0.041, 0.075],
      ],
      18,
    );
    q.tube(
      [
        [-0.332, 0.062, 0.02],
        [-0.362, 0.058, 0.02],
        [-0.362, 0.024, 0.02],
        [-0.331, 0.018, 0.02],
      ],
      0.004,
      5,
    );
    q.pop();
    const cup = q.build(w.scene);
    cup.visible = has('keep-1958');
    w.obj.cup = cup;
  }
  w.obj.thermos = V(HW - 0.2, 2.0, 7.4);
  w.obj.trapper = V(HW - 0.15, 1.99, 7.06);
  w.obj.bar = V(x, T, c);
}
export const STOOLS = [7.35, 8.0, 8.65, 9.3];
const SQUEEZE: [number, number][] = [
    [0.027, 0],
    [0.029, 0.01],
    [0.029, 0.13],
    [0.02, 0.145],
    [0.006, 0.19],
    [0.001, 0.192],
  ],
  CUP: [number, number][] = [
    [0.028, 0],
    [0.037, 0.014],
    [0.039, 0.07],
    [0.035, 0.07],
    [0.033, 0.016],
  ];
// ---- the jukebox
/** it only has a mind of its own as long as it is plugged in */
function jukebox(w: World, S: Sheet) {
  const b = w.b,
    p: [number, number, number, number] = [-1.35, Y2, 10.2, PI],
    lit = new Builder(),
    m = glow('#ffffff', 1.7, { vc: true });
  lit.cast = false;
  for (const q of [b, lit]) {
    q.push().t(p[0], p[1], p[2]).ry(p[3]);
  }
  b.use(wood(), '#5a3420');
  /* sides, back and belly */
  const side = (x: number) => {
    b.box(x, 0.05, 0, 0.045, 0.74, 0.56, { r: 0.008 });
    b.box(x, 0.76, -0.1, 0.045, 0.56, 0.36, { r: 0.008 });
  };
  side(-0.455);
  side(0.455);
  b.box(0, 0.05, -0.26, 0.9, 1.27, 0.03);
  b.box(0, 1.29, -0.12, 0.95, 0.035, 0.34, { r: 0.008 });
  b.use(black(), '#1c1712');
  b.box(0, 0, 0, 0.86, 0.05, 0.5);
  b.box(0, 0.06, -0.02, 0.87, 0.72, 0.5);
  b.use(chrome(), '#d0c8b8');
  for (const s of [1, -1]) {
    b.box(s * 0.455, 0.05, 0.285, 0.05, 0.75, 0.014, { r: 0.005 });
    b.box(s * 0.36, 0.1, 0.262, 0.012, 0.42, 0.012);
  }
  b.box(0, 0.77, 0.24, 0.93, 0.025, 0.1, { r: 0.006 });
  b.box(0, 0.56, 0.262, 0.87, 0.02, 0.02);
  /* the grille: light behind bars, orange below and pink above */
  for (let i = 0; i < 6; i++) {
    const v0 = i / 6,
      v1 = (i + 1) / 6;
    lit.use(m, C('#ff7a1e').lerp(C('#e0387a'), (v0 + v1) / 2));
    lit.surf(1, 1, (u, v) => [(u - 0.5) * 0.72, 0.1 + lerp(v0, v1, v) * 0.44, 0.236], {
      shade: (_, v) => 0.4 + 0.6 * Math.sin(lerp(v0, v1, v) * PI),
    });
  }
  b.use(black(), '#2a1a12');
  for (let i = 0; i < 17; i++) b.box(-0.35 + i * 0.04375, 0.1, 0.244, 0.013, 0.45, 0.014);
  b.use(chrome(), '#d0c8b8');
  for (const y of [0.24, 0.4]) b.box(0, y, 0.256, 0.72, 0.012, 0.008);
  /* the name */
  lit.use(m, '#ffd9a0');
  lit.pic(0, 0.665, 0.236, 0.84, 0.16, 0, 0, 1, 1);
  S.pic(b, 'juke', 0, 0.665, 0.2375, 0.8, 0.13);
  /* a slope of titles under glass, lit from below */
  const tilt = Math.atan2(0.34, 0.24);
  b.push()
    .t(0, 0.8, 0.25)
    .rx(tilt - PI / 2);
  S.pic(b, 'strips', 0, 0.21, 0.004, 0.62, 0.37);
  b.use(chrome(), '#d0c8b8');
  for (const s of [1, -1]) b.box(s * 0.335, 0.01, 0.003, 0.016, 0.4, 0.012);
  b.box(0, 0.4, 0.003, 0.69, 0.016, 0.012);
  b.use(black(), '#241a14');
  for (const s of [1, -1]) b.box(s * 0.395, 0.01, -0.002, 0.1, 0.4, 0.008);
  /* buttons: letters on the left, numbers on the right */
  b.use(china(), '#f4ead0');
  for (let i = 0; i < 5; i++) b.box(-0.395, 0.06 + i * 0.066, 0.006, 0.05, 0.034, 0.014, { r: 0.006 });
  for (let i = 0; i < 2; i++) b.box(0.395, 0.24 + i * 0.066, 0.006, 0.05, 0.034, 0.014, { r: 0.006 });
  b.use(chrome(), '#d0c8b8');
  b.box(0.395, 0.08, 0.006, 0.05, 0.08, 0.012, { r: 0.006 });
  b.pop();
  /* the window at the top, where the arm thinks about it */
  lit.use(m, '#ffb45a');
  lit.surf(1, 3, (u, v) => [(u - 0.5) * 0.84, 1.14 + v * 0.14, 0.045 - v * 0.02], { shade: (_, v) => 0.25 + 0.6 * v });
  b.use(black(), '#15110d');
  for (let i = 0; i < 40; i++) b.box(-0.39 + i * 0.02, 1.15, 0.03, 0.004, 0.1, 0.02);
  b.pop();
  lit.pop();
  b.solid(p[0], Y2, p[2], 0.96, 1.3, 0.58);
  const g = lit.build(w.scene).children[0] as THREE.Mesh;
  /* the flex, and the socket with its warning */
  /* at the height of a knee, so that it can be seen who pulls it, and that there is a note */
  const sock = V(-0.62, Y2 + 0.74, ZW - 0.03);
  at(b, [sock.x, sock.y, sock.z, PI], () => {
    b.use(china(), '#e8dcc0');
    b.box(0, -0.06, 0, 0.075, 0.12, 0.012, { r: 0.004 });
    b.use(black(), '#2a2018');
    for (const y of [-0.028, 0.022]) for (const s of [1, -1]) b.box(s * 0.008, y, 0.0125, 0.003, 0.012, 0.001);
    S.card(b, 'plug', 0.17, -0.02, 0.0, 0.2, 0.105, 0.002, paint(), '#f4e27a');
  });
  const wire = (pts: number[][], plug: number[] | null) => {
    const q = new Builder();
    q.cast = false;
    q.use(black(), '#241a14');
    q.tube(pts, 0.006, 6);
    if (plug) {
      q.box(plug[0], plug[1] - 0.016, plug[2] - 0.022, 0.032, 0.034, 0.045, { r: 0.008 });
    } else {
      const e = pts[pts.length - 1];
      q.push().t(e[0], e[1], e[2]).ry(0.7);
      q.box(0, -0.012, 0, 0.034, 0.03, 0.046, { r: 0.008 });
      q.use(chrome(), '#d8b860');
      for (const s of [1, -1]) q.box(s * 0.008, 0, 0.032, 0.002, 0.006, 0.022);
      q.pop();
    }
    const g2 = q.build(w.scene);
    return g2;
  };
  const a = [-0.93, Y2 + 0.09, 10.38],
    in_ = wire(
      [
        a,
        [-0.84, Y2 + 0.012, 10.36],
        [-0.72, Y2 + 0.012, 10.44],
        [-0.64, Y2 + 0.12, 10.5],
        [-0.612, Y2 + 0.45, 10.5],
        [-0.615, Y2 + 0.68, 10.46],
        [sock.x, sock.y + 0.022, sock.z - 0.05],
      ],
      [sock.x, sock.y + 0.022, sock.z - 0.01],
    ),
    out = wire([a, [-0.84, Y2 + 0.012, 10.3], [-0.66, Y2 + 0.012, 10.12], [-0.5, Y2 + 0.012, 10.16], [-0.44, Y2 + 0.02, 10.26]], null);
  out.visible = false;
  const l = w.light(p[0], Y2 + 0.75, p[2] - 0.55, '#ff8a4a', 3.4, 3.2, { mesh: g, tag: 'juke', pri: 0.8 });
  w.obj.juke = {
    p: V(p[0], Y2 + 1.0, p[2] - 0.3),
    plug: sock,
    l,
    /** pull it out, or put it back. The record is life.ts's business */
    cord(on: boolean) {
      in_.visible = on;
      out.visible = !on;
      l.on = on;
    },
  };
}
// ---- the walls
function walls(w: World, S: Sheet, day: boolean) {
  const b = w.b,
    H = TOP - Y2;
  /* three stripes that run on from the lanes, all the way round to the door */
  const bands: [number, number, string][] = [
      [0, 0.465, '#5a3822'],
      [0.642, 0.355, '#6a3a20'],
      [1.025, 0.355, '#c05a28'],
      [1.408, 0.355, '#dc9a34'],
    ],
    CR = '#e6d6b0';
  for (const s of [1, -1]) {
    b.use(paint(), CR);
    const X = s * HW,
      q = (y0: number, y1: number, x: number) =>
        s > 0
          ? b.quad([x, y0, 2.75], [x, y0, ZW], [x, y1, ZW], [x, y1, 2.75], [0, 0, 1, 0, 1, 1, 0, 1])
          : b.quad([x, y0, ZW], [x, y0, 2.75], [x, y1, 2.75], [x, y1, ZW], [0, 0, 1, 0, 1, 1, 0, 1]);
    q(0, TOP, X);
    for (const [y, h, c] of bands) {
      b.col(c);
      q(y, y + h, X - s * 0.004);
    }
    w.phys.box(X + s * 0.1, 6.7, 0.2, 8.2, 0, 4);
  }
  N.wall(w, HW, ZW, -HW, ZW, H, {
    y: Y2,
    in_: paint(),
    ic: CR,
    out: mat('brick'),
    oc: '#8a5a48',
    trim: '#6a4326',
    base: null,
    ops: [{ u: HW - DOOR.x, w: DOOR.w, k: 'door', y1: 2.12 }],
  } as any);
  /* the same stripes on the back wall, on both sides of the door */
  for (const [x0, x1] of [
    [DOOR.x + DOOR.w / 2 + 0.09, HW],
    [-HW, DOOR.x - DOOR.w / 2 - 0.09],
  ])
    for (const [y, h, c] of bands) {
      if (y + h < Y2 + 0.05) continue;
      b.use(paint(), c);
      b.box((x0 + x1) / 2, Math.max(y, Y2), ZW - 0.084, x1 - x0, y + h - Math.max(y, Y2), 0.006);
    }
  b.use(mat('ceiling'), '#c8b48c');
  b.quad([-HW, TOP, 2.75], [HW, TOP, 2.75], [HW, TOP, ZW], [-HW, TOP, ZW], [0, 0, 6, 0, 6, 4, 0, 4]);
  b.use(wood(), '#7a4a28');
  for (const z of [2.75, 6.15]) b.box(0, TOP - 0.2, z, HW * 2, 0.2, 0.14);
  // west: ten lockers, and what goes on top of them
  at(b, [-HW + 0.2, Y2, 6.98, PI / 2], () => {
    b.use(paint(), '#5a3a22');
    b.box(0, 0, -0.01, 1.36, 1.46, 0.36);
    S.pic(b, 'lockers', 0, 0.76, 0.171, 1.32, 1.38);
    b.use(vinyl(), '#2f5a6a');
    b.box(-0.36, 1.46, 0, 0.36, 0.22, 0.24, { r: 0.05 });
    b.use(vinyl(), '#7a2230');
    b.box(0.1, 1.46, -0.02, 0.4, 0.2, 0.24, { r: 0.05 });
    b.use(black(), '#1c1712');
    for (const [x, y] of [
      [-0.36, 1.68],
      [0.1, 1.66],
    ])
      b.tube(
        [
          [x - 0.08, y - 0.01, 0],
          [x - 0.06, y + 0.07, 0],
          [x + 0.06, y + 0.07, 0],
          [x + 0.08, y - 0.01, 0],
        ],
        0.01,
        5,
      );
  });
  b.solid(-HW + 0.2, Y2, 6.98, 0.36, 1.5, 1.36);
  w.obj.lockers = V(-HW + 0.4, Y2 + 1.1, 6.98);
  /* over the ball shelves: the best there ever was, and two teams who are sure they will be next */
  at(b, [-HW + 0.012, 1.36, 3.5, PI / 2], () => S.card(b, 'high', 0, 0, 0, 0.62, 0.79, 0.012, wood(), '#6a4326'));
  at(b, [-HW + 0.012, 1.42, 4.42, PI / 2], () => frame(b, S, 'team night', 0.62, 0.43));
  at(b, [HW - 0.012, 1.42, 4.42, -PI / 2], () => frame(b, S, 'team press', 0.62, 0.43));
  at(b, [HW - 0.012, 1.45, 3.45, -PI / 2], () => S.card(b, 'balls', 0, 0, 0, 0.6, 0.287, 0.006, paint(), '#f0e4c4'));
  w.obj.high = V(-HW + 0.05, 1.75, 3.5);
  w.obj.balls = V(HW - 0.05, 1.6, 3.45);
  w.obj.teams = V(-HW + 0.05, 1.63, 4.42);
  // back wall, from the shoes to the door
  /* the rest room is behind a door that jiggles */
  at(b, [-2.42, Y2, ZW - 0.09, PI], () => {
    b.use(wood(), '#8a5630');
    b.box(0, 0, 0, 0.74, 2.02, 0.04);
    b.use(wood(), '#6a4326');
    for (const s of [1, -1]) b.box(s * 0.41, 0, 0.004, 0.08, 2.08, 0.05);
    b.box(0, 2.02, 0.004, 0.9, 0.08, 0.05);
    for (const y of [0.2, 1.05]) b.box(0, y, 0.021, 0.5, 0.72, 0.006);
    b.use(mat(null, { rough: 0.35, metal: 0.85, key: 'brass' }), '#c8a04a');
    b.sphere(0.3, 0.98, 0.055, 0.028, 0.028, 0.028, 10, 7);
    S.card(b, 'restroom', 0, 1.5, 0.028, 0.3, 0.16, 0.004, paint(), '#f4ecd6');
  });
  w.obj.restroom = V(-2.42, Y2 + 1.1, ZW - 0.1);
  /* how the league stands */
  at(b, [0.06, Y2 + 0.84, ZW - 0.09, PI], () => {
    b.use(wood(), '#6a4326');
    b.box(0, 0, 0, 1.06, 1.02, 0.05);
    S.pic(b, 'standings', 0, 0.51, 0.026, 0.99, 0.945);
    b.use(chrome(), '#c8c2b4');
    b.box(0.5, 0.48, 0.028, 0.012, 0.05, 0.012);
  });
  w.obj.standings = V(0.06, Y2 + 1.3, ZW - 0.12);
  /* shirts: one of each team, on a rail under the ceiling */
  b.use(chrome(), '#b8b2a4');
  b.bar(-2.95, 3.36, ZW - 0.24, 0.72, 3.36, ZW - 0.24, 0.011, 7);
  for (const x of [-2.9, -1.1, 0.68]) b.bar(x, 3.36, ZW - 0.24, x, 3.36, ZW - 0.08, 0.009, 5);
  /* on Saturdays two of them are at work */
  Object.keys(TEAMS).forEach((k, i) => shirt(b, S, k, -2.7 + i * 0.452, 3.35, ZW - 0.24, !day && (k === 'night' || k === 'press')));
  w.obj.shirts = V(-1.1, 2.95, ZW - 0.3);
  // back wall, from the door to the snacks
  at(b, [3.12, Y2 + 1.18, ZW - 0.088, PI], () => S.card(b, 'league', 0, 0, 0.002, 0.42, 0.54, 0.003, paint(), '#e8a83c'));
  w.obj.league = V(3.12, Y2 + 1.45, ZW - 0.1);
  b.use(wood(), '#6a4326');
  b.box(4.45, Y2 + 1.52, ZW - 0.095, 1.9, 0.09, 0.02);
  const cs: [number, string, any][] = [
    [3.68, '#7a2f24', { L: 0.86, k: 1.02, btn: '#c8a85a' }],
    [4.06, '#3a4a5a', { L: 0.96, collar: '#5a4634', btn: '#1c1712' }],
    [4.42, '#6a5a34', { L: 0.8, k: 0.95, zip: true }],
    [4.98, '#4a2f4a', { L: 1.0, k: 0.96, btn: '#c8a85a' }],
  ];
  for (const [x, c, o] of cs) {
    if (day && x !== 4.06) {
      b.use(mat(null, { rough: 0.35, metal: 0.85, key: 'brass' }), '#c8a04a');
      b.box(x, Y2 + 1.53, ZW - 0.13, 0.014, 0.02, 0.06);
      continue;
    }
    b.use(mat(null, { rough: 0.35, metal: 0.85, key: 'brass' }), '#c8a04a');
    b.box(x, Y2 + 1.53, ZW - 0.13, 0.014, 0.02, 0.06);
    at(b, [x, Y2 + 1.52, ZW - 0.17, PI], () => coat(b, c, o));
  }
  w.obj.coats = V(4.3, Y2 + 1.1, ZW - 0.3);
  /* boots that had to stay outside the conversation */
  b.use(black(), '#241f1a');
  b.box(4.4, Y2, ZW - 0.3, 1.7, 0.02, 0.36);
  const r = rng(12);
  for (let i = 0; i < (day ? 1 : 5); i++)
    at(b, [3.75 + i * 0.32, Y2 + 0.02, ZW - 0.28, r.r(-0.2, 0.2)], () => {
      const c = ['#5a3a24', '#2a2a2a', '#4a5a3a', '#7a5a34', '#8a3024'][i],
        h = [0.2, 0.26, 0.3, 0.16, 0.24][i];
      for (const s of [1, -1]) {
        b.use(vinyl(), c);
        b.box(s * 0.055, 0, 0, 0.085, 0.075, 0.25, { r: 0.026 });
        b.box(s * 0.055, 0.03, -0.075, 0.08, h, 0.1, { r: 0.026 });
      }
    });
  w.obj.boots = V(4.4, Y2 + 0.2, ZW - 0.4);
  /* a glass ball full of red gum. The machine takes a cent, and has since 1961 */
  at(b, [0.55, Y2, 9.95, PI + 0.3], () => {
    b.use(black(), '#2a2420');
    b.cyl(0, 0, 0, 0.13, 0.12, 0.03, 18);
    b.cyl(0, 0.03, 0, 0.025, 0.025, 0.66, 10);
    b.use(gloss(), '#a82c1e');
    b.lathe(
      0,
      0.66,
      0,
      [
        [0.06, 0],
        [0.11, 0.03],
        [0.12, 0.16],
        [0.09, 0.2],
        [0.09, 0.22],
      ],
      18,
    );
    b.use(chrome(), '#c8c2b4');
    b.box(0, 0.72, 0.112, 0.07, 0.07, 0.02, { r: 0.006 });
    b.cyl(0, 0.735, 0.125, 0.012, 0.012, 0.02, 8);
    b.box(0, 0.69, 0.115, 0.05, 0.025, 0.02);
    S.pic(b, 'gum', 0, 0.83, 0.1215, 0.09, 0.062);
    const g = rng(61);
    for (let i = 0; i < 46; i++) {
      const a = g() * TAU,
        q = Math.sqrt(g()) * 0.09,
        y = g() * 0.12;
      b.use(gloss(), i === 7 ? '#3a8a4a' : ['#c8301e', '#b8281a', '#d83a24'][i % 3]);
      b.sphere(Math.sin(a) * q, 0.905 + y, Math.cos(a) * q, 0.0135, 0.0135, 0.0135, 7, 5);
    }
    b.use(mat(null, { rough: 0.08, metal: 0.1, transparent: true, opacity: 0.32, env: 1.6, key: 'jar' }), '#d0d8d4');
    b.sphere(0, 1.0, 0, 0.128, 0.128, 0.128, 18, 12);
    b.use(gloss(), '#a82c1e');
    b.lathe(
      0,
      1.115,
      0,
      [
        [0.06, 0],
        [0.05, 0.025],
        [0.012, 0.035],
        [0.001, 0.045],
      ],
      14,
    );
  });
  w.phys.box(0.55, 9.95, 0.26, 0.26, Y2, 1.5, 0, { nocam: true } as any);
  w.obj.gum = V(0.55, Y2 + 0.95, 9.85);
  /* a gate as high as your hip. It is not there to stop anybody, it is there to say it */
  at(b, [HW - 0.27, 0, -0.95, 0], () => {
    b.use(paint(), '#dc9a34');
    b.box(0, 0.34, 0, 0.5, 0.42, 0.03, { r: 0.006 });
    S.pic(b, 'kyle', 0, 0.56, 0.0165, 0.4, 0.16);
    b.use(wood(), '#6a4326');
    for (const s of [1, -1]) b.box(s * 0.255, 0, 0, 0.045, 0.82, 0.045);
  });
  w.phys.box(HW - 0.27, -0.95, 0.54, 0.1, 0, 1.0);
  w.obj.gate = V(HW - 0.27, 0.66, -0.92);
}
function frame(b: Builder, S: Sheet, n: string, W: number, H: number) {
  b.use(wood(), '#4a2f1c');
  b.box(0, -0.025, 0, W + 0.05, H + 0.05, 0.018);
  S.pic(b, n, 0, H / 2, 0.0095, W, H);
}
/** a bowling shirt on a hanger, its back to the room (the room is at -z) */
function shirt(b: Builder, S: Sheet, k: string, x: number, y: number, z: number, gone = false) {
  const T = TEAMS[k],
    sw = 0.05 * Math.sin(x * 9),
    dark = new THREE.Color(T.c).multiplyScalar(0.8);
  at(b, [x, y, z, PI + sw], () => {
    b.use(chrome(), '#b8b2a4');
    b.tube(
      [
        [0, 0.02, 0],
        [0.012, 0.0, 0],
        [0, -0.04, 0],
        [0, -0.07, 0],
      ],
      0.003,
      5,
    );
    for (const s of [1, -1]) b.bar(0, -0.07, 0, s * 0.17, -0.125, 0, 0.0045, 5);
    b.bar(-0.17, -0.125, 0, 0.17, -0.125, 0, 0.003, 5);
    if (gone) return;
    b.use(plastic(), T.c);
    /* the body: a flat tube with shoulders */
    b.surf(
      18,
      7,
      (u, v) => {
        const a = u * TAU,
          W = v < 0.14 ? lerp(0.06, 0.185, Math.sin((v / 0.14) * PI * 0.5)) : lerp(0.185, 0.198, (v - 0.14) / 0.86),
          D = v < 0.14 ? lerp(0.03, 0.05, v / 0.14) : 0.055 + 0.018 * v;
        return [Math.cos(a) * W, -0.07 - v * 0.62 + (v < 0.14 ? 0 : 0), Math.sin(a) * D * (1 + 0.09 * Math.sin(a * 5 + x * 7) * v)];
      },
      { flip: true },
    );
    for (const s of [1, -1]) {
      b.surf(10, 2, (u, v) => {
        const a = u * TAU,
          q = lerp(0.075, 0.092, v);
        return [s * (0.15 + v * 0.115), -0.135 - v * 0.17 + Math.cos(a) * q * 0.5, Math.sin(a) * q * 0.55];
      });
      b.use(plastic(), T.s);
      b.surf(10, 1, (u, v) => {
        const a = u * TAU;
        return [s * (0.262 + v * 0.012), -0.3 - v * 0.018 + Math.cos(a) * 0.0475, Math.sin(a) * 0.052];
      });
      b.use(plastic(), T.c);
    }
    b.use(plastic(), dark);
    b.surf(12, 1, (u, v) => [Math.cos(u * TAU) * (0.062 + v * 0.012), -0.066 - v * 0.03, Math.sin(u * TAU) * (0.034 + v * 0.012)]);
    S.pic(b, 'back ' + k, 0, -0.33, 0.066, 0.31, 0.162);
  });
}
/** the way in. Both halves swing, and the left one sticks */
export const DOOR = { x: 1.8, w: 1.72 };
function doorway(w: World, S: Sheet) {
  const W = DOOR.w / 2,
    L = glassDoor(w, DOOR.x - W / 2, ZW, 0, { w: W - 0.01, h: 2.07, col: '#7a3f1e', cross: false, low: 0.5, dir: 1, y: Y2 }),
    Rr = glassDoor(w, DOOR.x + W / 2, ZW, PI, { w: W - 0.01, h: 2.07, col: '#7a3f1e', cross: false, low: 0.5, dir: -1, y: Y2 });
  w.obj.doors = [L, Rr];
  w.obj.door = V(DOOR.x, Y2 + 1.05, ZW - 0.05);
  const b = w.b;
  /* when she is open: over the door, where one reads it on the way out */
  at(b, [DOOR.x, Y2 + 2.3, ZW - 0.088, PI], () => S.card(b, 'hours', 0, 0, 0, 0.5, 0.5, 0.012, paint(), '#f0e6cc'));
  w.obj.hours = V(DOOR.x, Y2 + 2.55, ZW - 0.1);
  b.use(fabric(), '#4a3a2c');
  b.box(DOOR.x, Y2, ZW - 0.62, 1.5, 0.014, 0.8);
  /* the lights */
  b.use(china(), '#e8dcc0');
  b.box(0.76, Y2 + 1.2, ZW - 0.086, 0.12, 0.12, 0.012, { r: 0.004 });
  b.use(black(), '#2a2018');
  for (const s of [-0.028, 0.028]) b.box(0.76 + s, Y2 + 1.245, ZW - 0.1, 0.012, 0.028, 0.016);
  w.obj.switch = V(0.76, Y2 + 1.26, ZW - 0.12);
}
/** `day`: a weekday afternoon. Nobody's coat, nobody's boots, and the first two lanes are being oiled */
export function back(w: World, S: Sheet, day = false) {
  const keep = w.b,
    b = (w.b = new Builder(w.phys));
  b.cast = false;
  // ---- floors, each a step higher
  const cp = mat('carpet'),
    FL = '#9a5a34';
  b.use(cp, FL);
  b.quad([-HW, 0, ZA], [HW, 0, ZA], [HW, 0, 2.75], [-HW, 0, 2.75], [0, 0, 11.6, 0, 11.6, 2.1, 0, 2.1]);
  b.use(cp, '#7a4428');
  b.quad([-HW, Y1, ZB], [HW, Y1, ZB], [HW, Y1, ZA], [-HW, Y1, ZA], [0, 0, 11.6, 0, 11.6, 1.25, 0, 1.25]);
  b.use(mat('lino'), '#c8a878');
  b.quad([-HW, Y2, ZW + 0.1], [HW, Y2, ZW + 0.1], [HW, Y2, ZB], [-HW, Y2, ZB], [0, 0, 11.6, 0, 11.6, 4.6, 0, 4.6]);
  b.use(wood(), '#6a4326');
  b.box(0, 0, ZA + 0.02, HW * 2, Y1 - 0.004, 0.04);
  b.box(0, Y1, ZB + 0.02, HW * 2, Y1 - 0.004, 0.04);
  b.use(chrome(), '#c8b890');
  for (const [y, z] of [
    [Y1, ZA],
    [Y2, ZB],
  ]) {
    b.box(0, y - 0.012, z + 0.012, HW * 2, 0.014, 0.05);
  }
  b.use(chrome(), '#a89a78');
  b.box(0, -0.004, 2.75, HW * 2, 0.008, 0.05);
  w.phys.box(0, (FL_ + ZA) / 2, HW * 2 + 1, ZA - FL_, -0.5, 0);
  w.phys.box(0, (ZA + ZB) / 2, HW * 2 + 1, ZB - ZA, -0.5, Y1);
  w.phys.box(0, (ZB + ZW + 3) / 2, HW * 2 + 1, ZW + 3 - ZB, -0.5, Y2);
  walls(w, S, day);
  seats(w);
  scoreDesk(w, S, PX[0], 0);
  scoreDesk(w, S, PX[2], 1);
  trolley(w);
  ballRack(w, PX[0], 3, 3);
  ballRack(w, PX[1], 3, 12);
  ballRack(w, PX[2], 2, 8);
  ballShelf(w, -1);
  ballShelf(w, 1);
  at(b, [PX[1] + 0.31, 0, RACK.z1 - 0.12, 0.35], () => {
    b.use(black(), '#2a2420');
    b.bar(0, 0, 0, 0, 1.02, 0, 0.007, 6);
    b.cyl(0, 0, 0, 0.09, 0.09, 0.014, 14);
    S.card(b, 'four', 0, 1.0, 0, 0.24, 0.115, 0.004, paint(), '#f4ecd6');
  });
  w.obj.four = V(PX[1] + 0.31, 1.06, RACK.z1 - 0.08);
  /* a rail with a shelf for your elbows and somebody else's beer */
  for (const [x0, x1] of [
    [-HW, -AISLE - 0.62],
    [-AISLE + 0.62, AISLE - 0.62],
    [AISLE + 0.62, HW],
  ]) {
    const c = (x0 + x1) / 2,
      W = x1 - x0;
    b.use(wood(), '#8a5630');
    b.box(c, Y2 + 0.98, 6.24, W, 0.035, 0.2, { r: 0.01 });
    b.use(paint(), '#8a4a26');
    b.box(c, Y2, 6.24, W, 0.5, 0.05);
    b.use(paint(), '#dc9a34');
    b.box(c, Y2 + 0.36, 6.24, W, 0.07, 0.056);
    b.use(paint(), '#c05a28');
    b.box(c, Y2 + 0.26, 6.24, W, 0.07, 0.056);
    b.use(wood(), '#8a5630');
    b.box(c, Y2 + 0.5, 6.24, W, 0.025, 0.08, { r: 0.006 });
    b.use(chrome(), '#b8b2a4');
    const n = Math.max(1, Math.round((W - 0.1) / 1.1));
    for (let i = 0; i <= n; i++) b.box(lerp(x0 + 0.05, x1 - 0.05, i / n), Y2 + 0.52, 6.24, 0.03, 0.46, 0.03);
    w.phys.box(c, 6.24, W, 0.16, Y2, Y2 + 1.0, 0, { nocam: true } as any);
  }
  shoes(w, S);
  shoeCounter(w, S, day);
  snacks(w, S, day);
  jukebox(w, S);
  doorway(w, S);
  const g = b.build(w.scene);
  w.b = keep;
  return g;
}
const FL_ = 2.75;
/** Wednesday afternoon: two lanes get their oil, with a lambskin as wide as a door, and there is a sign for the one person who never looks */
function oiling(w: World, S: Sheet) {
  const b = w.b;
  at(b, [LX[1] - 0.08, 0, -1.75, 0.12], () => {
    b.use(fabric(), '#ece2c8');
    b.box(0, 0.003, 0, 0.92, 0.055, 0.13, { r: 0.025 });
    b.use(wood(), '#7a4a28');
    b.box(0, 0.055, 0, 0.8, 0.022, 0.07, { r: 0.006 });
    b.use(wood(), '#c8a06a');
    b.bar(0, 0.075, 0, 0.12, 0.016, 1.75, 0.0125, 8);
  });
  at(b, [LX[0] + 0.1, 0, FOUL + 0.34, -0.1], () => {
    for (const s of [1, -1]) {
      b.push()
        .t(0, 0, s * 0.11)
        .rx(s * -0.24);
      b.use(paint(), '#e8b83c');
      b.box(0, 0, 0, 0.3, 0.5, 0.012, { r: 0.004 });
      if (s > 0) S.pic(b, 'wet', 0, 0.28, 0.0065, 0.27, 0.3);
      b.pop();
    }
  });
  w.phys.box(LX[0] + 0.1, FOUL + 0.34, 0.32, 0.28, 0, 0.6, 0, { nocam: true } as any);
  w.obj.wet = V(LX[0] + 0.1, 0.32, FOUL + 0.5);
  /* somebody has homework */
  at(b, [HW - 0.62, 0, -0.5, 0.5], () => {
    b.use(fabric(), '#5a6a4a');
    b.box(0, 0, 0, 0.3, 0.33, 0.15, { r: 0.05 });
    b.box(0, 0.05, 0.085, 0.22, 0.16, 0.05, { r: 0.022 });
    b.use(fabric(), '#3a4632');
    b.tube(
      [
        [-0.1, 0.32, -0.05],
        [-0.12, 0.42, -0.1],
        [0.02, 0.36, -0.2],
        [0.12, 0.05, -0.22],
      ],
      0.012,
      5,
    );
    b.use(paint(), '#8a3a2c');
    b.push().t(0.32, 0, 0.1).ry(0.5);
    b.box(0, 0, 0, 0.19, 0.032, 0.25, { r: 0.004 });
    b.use(paint(), '#efe6d0');
    b.box(0.004, 0.004, 0, 0.19, 0.024, 0.242);
    b.pop();
  });
  w.obj.bag = V(HW - 0.62, 0.25, -0.45);
}
