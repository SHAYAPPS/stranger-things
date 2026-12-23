// What stood in a house in 1951: velvet and carved wood, a range of cast iron, a radio as big as a child. Nothing here is from the Makis'.
import * as THREE from 'three';
import type { Builder } from '../../gfx/builder';
import { mat } from '../../gfx/materials';
import { lerp, PI, rng, TAU } from '../../core/util';
import { brass, cloth, iron, matt, paint_, shiny, type Town, wood } from './common';
import { flat, pic } from './art';
import { thing } from './carts';
type P = [x: number, y: number, z: number, yaw: number];
const at = (b: Builder, p: P, f: () => void) => {
  b.push().t(p[0], p[1], p[2]).ry(p[3]);
  f();
  b.pop();
};
const pw = (a: number, e: number) => Math.sign(a) * Math.abs(a) ** e;
const dark = (c: string, k = 0.7) => new THREE.Color(c).multiplyScalar(k);
/** a turned leg, h high */
const leg = (b: Builder, x: number, z: number, h: number, r = 0.028, y = 0) =>
  b.lathe(
    x,
    y,
    z,
    [
      [r * 0.5, 0],
      [r * 0.62, h * 0.12],
      [r * 0.45, h * 0.3],
      [r * 0.95, h * 0.62],
      [r * 0.6, h * 0.72],
      [r, h * 0.8],
      [r, h],
    ],
    8,
  );
/** A sofa with a camel's back, or, one metre wide, the chair that goes with it. The seat is 0.5 high, faces +z, and is 0.88 deep */
export function settee(b: Builder, p: P, W: number, c: string, o: { lace?: boolean; frame?: string } = {}) {
  at(b, p, () => {
    const v = mat('fabric', { rough: 0.85 }),
      fr = o.frame || '#4e2f1c',
      wide = W > 1.4,
      top = (x: number) =>
        0.86 + (wide ? 0.13 : 0.1) * Math.cos((x / (W / 2)) * PI * 0.94) ** 2 * (wide ? 1 : 0.6) + (wide ? 0 : 0.12 * Math.cos((x / W) * PI));
    b.use(wood(), fr);
    b.box(0, 0.17, 0.02, W - 0.1, 0.08, 0.76, { r: 0.012 });
    for (const sx of [1, -1]) for (const sz of [0.36, -0.34]) leg(b, sx * (W / 2 - 0.1), sz, 0.18);
    if (wide) leg(b, 0, 0.36, 0.18);
    b.use(v, c);
    b.box(0, 0.24, 0.03, W - 0.18, 0.15, 0.74, { r: 0.04 });
    const n = wide ? 2 : 1,
      cw = (W - 0.36) / n;
    for (let i = 0; i < n; i++) b.box(-W / 2 + 0.18 + cw * (i + 0.5), 0.38, 0.08, cw - 0.012, 0.125, 0.66, { r: 0.055 });
    // the back is one soft sheet round a frame, leaning a little
    const L = W - 0.2;
    b.surf(
      wide ? 22 : 12,
      14,
      (u, q) => {
        const x = (u - 0.5) * L,
          a = q * TAU,
          t = top(x),
          y0 = 0.3,
          y = (y0 + t) / 2 + ((t - y0) / 2) * pw(Math.sin(a), 0.62);
        return [x, y, -0.27 + 0.085 * pw(Math.cos(a), 0.7) - (y - 0.4) * 0.16];
      },
      { us: 1, vs: 1 },
    );
    // buttons, in two rows, pulled in
    b.use(v, dark(c, 0.55));
    for (let i = 0; i < (wide ? 7 : 3); i++)
      for (const h of [0.62, 0.76]) {
        const x = lerp(-L / 2 + 0.16, L / 2 - 0.16, (i + (h > 0.7 ? 0 : 0.5)) / (wide ? 7 : 3));
        if (h < top(x) - 0.08) b.sphere(x, h, -0.187 - (h - 0.4) * 0.16, 0.014, 0.014, 0.008, 7, 4);
      }
    b.use(wood(), fr);
    const crest: number[][] = [];
    for (let i = 0; i <= 18; i++) {
      const x = lerp(-L / 2, L / 2, i / 18);
      crest.push([x, top(x) + 0.012, -0.26 - (top(x) - 0.4) * 0.16]);
    }
    b.tube(crest, 0.02, 7, true);
    b.use(v, c);
    for (const s of [1, -1]) {
      b.box(s * (W / 2 - 0.09), 0.22, 0.02, 0.13, 0.4, 0.74, { r: 0.045 });
      b.tube(
        [
          [s * (W / 2 - 0.085), 0.605, 0.4],
          [s * (W / 2 - 0.08), 0.62, 0.1],
          [s * (W / 2 - 0.085), 0.64, -0.3],
        ],
        0.082,
        11,
        true,
      );
    }
    b.use(wood(), fr);
    for (const s of [1, -1]) {
      // the arm ends in a carved snail
      b.push()
        .t(s * (W / 2 - 0.085), 0.605, 0.405)
        .rx(PI / 2);
      b.cyl(0, 0, 0, 0.062, 0.058, 0.02, 16);
      b.cyl(0, 0.02, 0, 0.034, 0.03, 0.012, 12);
      b.pop();
      b.box(s * (W / 2 - 0.085), 0.24, 0.396, 0.05, 0.31, 0.022, { r: 0.01 });
    }
    if (o.lace !== false) {
      // lace, so that heads leave nothing behind
      b.use(cloth(), '#efe8d4');
      for (let i = 0; i < n; i++) {
        const x = n > 1 ? (i - 0.5) * W * 0.44 : 0;
        b.surf(8, 8, (u, q) => {
          const xx = x + (u - 0.5) * 0.36,
            t = top(xx),
            k = q * 0.42;
          return k < 0.1
            ? [xx, t + 0.036, -0.33 - (t - 0.4) * 0.16 + (0.1 - k) * -0.2 + k * 1.1]
            : [
                xx,
                t + 0.036 - (k - 0.1) + 0.008 * Math.abs(Math.sin(u * PI * 6)) * (q > 0.9 ? 1 : 0),
                -0.215 - (t - (k - 0.1) - 0.4) * 0.16 + 0.036 * Math.min(1, (k - 0.1) * 14),
              ];
        });
      }
    }
    b.solid(0, 0, 0, W, 0.8, 0.88, { nocam: true });
  });
}
/** a small table with a marble top, 0.5 high, too heavy to go anywhere */
export function marble(b: Builder, p: P, W = 1, D = 0.6) {
  at(b, p, () => {
    b.use(mat(null, { rough: 0.24, env: 1.1, key: 'oldmarble' }), '#dcd8cc');
    b.box(0, 0.47, 0, W, 0.03, D, { r: 0.012 });
    b.use(wood(), '#4e2f1c');
    b.box(0, 0.4, 0, W - 0.14, 0.07, D - 0.14, { r: 0.01 });
    for (const sx of [1, -1]) for (const sz of [1, -1]) leg(b, sx * (W / 2 - 0.13), sz * (D / 2 - 0.13), 0.4, 0.034);
    b.box(0, 0.14, 0, W - 0.24, 0.018, D - 0.24, { r: 0.006 });
    b.solid(0, 0, 0, W, 0.5, D, { nocam: true });
  });
}
/** a kitchen table with a cloth of oilskin, and what it is laid with */
export function kitchenTable(b: Builder, p: P, W = 1.5, D = 0.9, c = '#a8784a', cover = '#b8483a') {
  at(b, p, () => {
    b.use(wood(), c);
    b.box(0, 0.715, 0, W, 0.03, D, { r: 0.008 });
    b.box(0, 0.62, 0, W - 0.16, 0.095, D - 0.16);
    for (const sx of [1, -1]) for (const sz of [1, -1]) leg(b, sx * (W / 2 - 0.12), sz * (D / 2 - 0.12), 0.7, 0.038);
    // checks, painted on with a ruler
    b.use(mat(null, { rough: 0.42, key: 'oldoil' }), '#ece4d0');
    b.box(0, 0.745, 0, W + 0.02, 0.005, D + 0.02);
    b.col(cover);
    for (let i = 0; i < 11; i++) b.box(-W / 2 + (W / 11) * (i + 0.5), 0.7503, 0, W / 26, 0.0006, D + 0.02);
    for (let i = 0; i < 7; i++) b.box(0, 0.7506, -D / 2 + (D / 7) * (i + 0.5), W + 0.02, 0.0006, D / 17);
    b.col('#ece4d0');
    for (const s of [1, -1]) {
      b.box(0, 0.6, s * (D / 2 + 0.008), W + 0.02, 0.15, 0.004);
      b.box(s * (W / 2 + 0.008), 0.6, 0, 0.004, 0.15, D + 0.02);
    }
    b.col(cover);
    for (const s of [1, -1]) {
      b.box(0, 0.6, s * (D / 2 + 0.0105), W + 0.022, 0.03, 0.002);
      b.box(s * (W / 2 + 0.0105), 0.6, 0, 0.002, 0.03, D + 0.022);
    }
    b.solid(0, 0, 0, W, 0.76, D, { nocam: true });
  });
}
/** a plate with a blue rim, a knife, a fork, a glass turned over so that no dust gets in. The seat is at -z */
export function place(b: Builder, x: number, y: number, z: number, yaw: number, cup = true) {
  at(b, [x, y, z, yaw], () => {
    b.use(shiny(), '#efeadb');
    b.lathe(
      0,
      0,
      0,
      [
        [0.058, 0],
        [0.066, 0.005],
        [0.118, 0.017],
        [0.119, 0.02],
        [0.07, 0.0105],
        [0.001, 0.009],
      ],
      24,
    );
    b.col('#3a5a86');
    b.lathe(
      0,
      0.0004,
      0,
      [
        [0.1125, 0.0165],
        [0.1062, 0.0176],
      ],
      24,
    );
    b.use(mat(null, { rough: 0.25, metal: 0.85, env: 1.2, key: 'oldsilver' }), '#c8c8c0');
    b.box(0.155, 0.001, 0, 0.014, 0.003, 0.2, { r: 0.001 });
    b.box(-0.155, 0.001, -0.03, 0.009, 0.003, 0.14);
    b.box(-0.155, 0.001, 0.07, 0.024, 0.003, 0.06, { r: 0.001 });
    if (cup) {
      b.use(mat(null, { rough: 0.06, transparent: true, opacity: 0.3, env: 1.8, side: THREE.DoubleSide, key: 'oldclear2' }), '#dff0ea');
      b.lathe(
        0.16,
        0.001,
        0.17,
        [
          [0.034, 0],
          [0.028, 0.095],
          [0.001, 0.097],
        ],
        14,
      );
    }
  });
}
/** The range: black iron, nickel, a warming shelf, a pipe. Its top is 0.91 high. `open`: the oven door is down */
export function range(b: Builder, p: P, o: { open?: boolean; pipe?: number } = {}) {
  at(b, p, () => {
    const I = iron(),
      k = '#2c2c2a',
      nk = '#b8b4a8';
    b.use(I, k);
    // the body is built round its oven, so that one can look in
    b.box(0, 0.2, -0.28, 0.92, 0.66, 0.03);
    b.box(-0.33, 0.2, 0, 0.26, 0.66, 0.56);
    b.box(0.43, 0.2, 0, 0.06, 0.66, 0.56);
    b.box(0.1, 0.2, 0, 0.62, 0.1, 0.56);
    b.box(0.1, 0.72, 0, 0.62, 0.14, 0.56);
    b.box(0, 0.86, 0, 1.02, 0.05, 0.66, { r: 0.012 });
    for (const sx of [1, -1]) for (const sz of [1, -1]) leg(b, sx * 0.4, sz * 0.23, 0.21, 0.04);
    b.col('#141412');
    b.box(0.1, 0.3, -0.25, 0.6, 0.42, 0.01);
    for (const [x, z] of [
      [-0.27, 0.13],
      [-0.27, -0.15],
      [0.18, 0.13],
      [0.18, -0.15],
    ]) {
      b.cyl(x, 0.9095, z, 0.108, 0.108, 0.003, 20);
      b.use(I, '#3c3b38');
      b.cyl(x, 0.9125, z, 0.098, 0.098, 0.002, 20);
      b.col('#141412');
    }
    b.use(mat(null, { rough: 0.3, metal: 0.8, env: 1.2, key: 'oldnickel' }), nk);
    b.box(0, 0.845, 0.335, 1.0, 0.02, 0.012);
    b.box(-0.33, 0.62, 0.284, 0.2, 0.012, 0.01);
    b.bar(-0.46, 0.79, 0.36, 0.46, 0.79, 0.36, 0.01, 7);
    for (const s of [0.46, -0.46]) b.bar(s, 0.79, 0.28, s, 0.79, 0.36, 0.008, 6);
    // fire door, ash door, and the damper
    b.use(I, '#383734');
    b.box(-0.33, 0.52, 0.286, 0.2, 0.2, 0.014, { r: 0.006 });
    b.box(-0.33, 0.27, 0.286, 0.2, 0.17, 0.014, { r: 0.006 });
    b.use(brass(), '#c8a45a');
    b.sphere(-0.25, 0.62, 0.304, 0.014, 0.014, 0.014, 8, 5);
    b.sphere(-0.25, 0.36, 0.304, 0.014, 0.014, 0.014, 8, 5);
    // the oven door, with a thermometer on it that has not moved
    b.push().t(0.1, 0.3, 0.286);
    if (o.open) b.rx(PI / 2 - 0.05);
    b.use(I, '#34332f');
    b.box(0, 0, 0, 0.56, 0.42, 0.018, { r: 0.006 });
    b.use(mat(null, { rough: 0.3, metal: 0.8, env: 1.2, key: 'oldnickel' }), nk);
    b.push()
      .t(0, 0.24, 0.01)
      .rx(PI / 2);
    b.cyl(0, 0, 0, 0.062, 0.058, 0.012, 18);
    b.use(matt(), '#e8e0c8');
    b.cyl(0, 0.012, 0, 0.048, 0.048, 0.001, 18);
    b.use(matt(), '#a83a2c');
    b.box(0.012, 0.0125, -0.008, 0.03, 0.002, 0.004);
    b.pop();
    b.use(mat(null, { rough: 0.3, metal: 0.8, env: 1.2, key: 'oldnickel' }), nk);
    b.bar(-0.16, 0.37, 0.03, 0.16, 0.37, 0.03, 0.009, 7);
    b.pop();
    // the shelf above, where the plates were warmed
    b.use(I, k);
    b.box(0, 0.91, -0.27, 0.92, 0.5, 0.03);
    b.box(0, 1.36, -0.17, 1.0, 0.03, 0.26, { r: 0.008 });
    for (const s of [0.42, -0.42])
      b.tube(
        [
          [s, 0.95, -0.25],
          [s, 1.1, -0.16],
          [s, 1.3, -0.08],
          [s, 1.36, -0.07],
        ],
        0.009,
        6,
        false,
      );
    b.box(0, 1.41, -0.285, 0.7, 0.06, 0.016, { r: 0.02 });
    b.cyl(0.26, 1.39, -0.2, 0.066, 0.066, (o.pipe ?? 1.3) - 0.02, 14);
    b.cyl(0.26, 1.39, -0.2, 0.078, 0.07, 0.04, 14);
    b.solid(0, 0, 0, 1.0, 0.94, 0.66, { nocam: true });
  });
}
/** a kettle that has just been put down */
export function kettle(b: Builder, x: number, y: number, z: number, yaw: number, c = '#3f6a78') {
  at(b, [x, y, z, yaw], () => {
    b.use(shiny(), c);
    b.lathe(
      0,
      0,
      0,
      [
        [0.09, 0],
        [0.105, 0.012],
        [0.1, 0.075],
        [0.066, 0.118],
        [0.05, 0.122],
        [0.046, 0.132],
        [0.012, 0.142],
        [0.012, 0.152],
        [0.001, 0.158],
      ],
      18,
    );
    b.tube(
      [
        [0.085, 0.045, 0],
        [0.14, 0.075, 0],
        [0.166, 0.125, 0],
      ],
      (t: number) => 0.022 - 0.011 * t,
      8,
      false,
    );
    b.use(iron(), '#2a2826');
    b.tube(
      [
        [-0.075, 0.115, 0],
        [-0.07, 0.19, 0],
        [0, 0.215, 0],
        [0.07, 0.19, 0],
        [0.075, 0.115, 0],
      ],
      0.006,
      6,
      false,
    );
  });
}
/** a dry sink with a pump: boards, zinc, a curtain in front of the pails */
export function sink(b: Builder, p: P, W = 2.6, c = '#c8c4a8') {
  at(b, p, () => {
    const pt = paint_();
    b.use(pt, c);
    b.box(0, 0.08, -0.05, W, 0.72, 0.44);
    b.box(0, 0.8, 0, W + 0.04, 0.03, 0.58, { r: 0.008 });
    b.box(0, 0.83, -0.27, W, 0.42, 0.024);
    b.box(0, 1.25, -0.24, W + 0.02, 0.022, 0.11, { r: 0.006 });
    b.use(pt, dark(c, 0.8));
    for (let i = 0; i < 2; i++) {
      b.box(W * 0.29, 0.14 + i * 0.33, 0.176, W * 0.34, 0.29, 0.014, { r: 0.004 });
      b.use(brass(), '#b8944a');
      b.sphere(W * 0.29, 0.3 + i * 0.33, 0.196, 0.017, 0.017, 0.017, 8, 5);
      b.use(pt, dark(c, 0.8));
    }
    // the curtain
    b.use(cloth(), '#7a9a8c');
    b.surf(40, 5, (u, q) => [lerp(-W / 2 + 0.06, W * 0.1, u), 0.75 - q * 0.64, 0.182 + 0.016 * Math.sin(u * 70) * (0.4 + 0.6 * q)], { flip: true });
    b.use(mat(null, { rough: 0.45, metal: 0.55, env: 0.9, key: 'oldzinc' }), '#a8aca4');
    b.box(-W * 0.19, 0.829, 0.01, W * 0.5, 0.008, 0.46);
    b.use(matt(), '#5a605a');
    b.box(-W * 0.19, 0.8375, 0.01, W * 0.42, 0.001, 0.36, { r: 0.0004 });
    // a pump with a long iron arm
    b.push().t(-W * 0.39, 0.83, -0.12);
    b.use(iron(), '#3f6a5a');
    b.cyl(0, 0, 0, 0.055, 0.045, 0.05, 12);
    b.cyl(0, 0.05, 0, 0.036, 0.036, 0.24, 12);
    b.cyl(0, 0.29, 0, 0.05, 0.046, 0.05, 12);
    b.tube(
      [
        [0, 0.22, 0.02],
        [0, 0.235, 0.1],
        [0, 0.2, 0.15],
        [0, 0.17, 0.155],
      ],
      0.018,
      8,
      false,
    );
    b.bar(0, 0.33, 0, 0, 0.45, 0, 0.008, 6);
    b.tube(
      [
        [0, 0.45, 0.03],
        [0, 0.46, -0.04],
        [0.16, 0.4, -0.05],
        [0.28, 0.3, -0.04],
      ],
      0.012,
      7,
      true,
    );
    b.pop();
    b.solid(0, 0, 0, W, 0.86, 0.6, { nocam: true });
  });
}
const CHINA = ['#efeadb', '#dfe6e0', '#e8dcc0'];
/** a dresser with its best plates standing up, and cups on hooks */
export function hutch(b: Builder, p: P, W = 0.9, c = '#7a5030', o: { cups?: boolean } = {}) {
  at(b, p, () => {
    const pt = wood();
    b.use(pt, c);
    b.box(0, 0.07, 0, W, 0.8, 0.4);
    b.box(0, 0.87, 0.01, W + 0.05, 0.03, 0.44, { r: 0.008 });
    b.box(0, 0.9, -0.185, W, 1.08, 0.02);
    for (const s of [1, -1]) b.box(s * (W / 2 - 0.012), 0.9, -0.09, 0.024, 1.08, 0.2);
    for (const h of [1.24, 1.58]) b.box(0, h, -0.09, W - 0.03, 0.02, 0.2);
    b.box(0, 1.97, -0.07, W + 0.08, 0.05, 0.28, { r: 0.012 });
    b.use(pt, dark(c, 0.78));
    for (const s of [1, -1]) {
      b.box(s * W * 0.245, 0.12, 0.202, W * 0.45, 0.48, 0.014, { r: 0.004 });
      b.box(s * W * 0.245, 0.65, 0.202, W * 0.45, 0.17, 0.014, { r: 0.004 });
    }
    b.use(brass(), '#c8a45a');
    for (const s of [1, -1]) {
      b.sphere(s * W * 0.06, 0.38, 0.216, 0.013, 0.013, 0.013, 8, 5);
      b.sphere(s * W * 0.245, 0.735, 0.216, 0.013, 0.013, 0.013, 8, 5);
    }
    const n = Math.floor((W - 0.1) / 0.22);
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * 0.22;
        b.push()
          .t(x, 0.905 + j * 0.355, -0.135)
          .rx(PI / 2 - 0.16);
        b.use(shiny(), CHINA[(i + j) % 3]);
        b.lathe(
          0,
          0,
          -0.1,
          [
            [0.05, 0],
            [0.058, 0.005],
            [0.1, 0.016],
            [0.101, 0.019],
            [0.06, 0.01],
            [0.001, 0.009],
          ],
          20,
        );
        b.col(['#3a5a86', '#a8473a', '#5a7a4a'][(i + j * 2) % 3]);
        b.lathe(
          0,
          0.0004,
          -0.1,
          [
            [0.095, 0.0158],
            [0.0885, 0.0168],
          ],
          20,
        );
        b.pop();
      }
    if (o.cups !== false)
      for (let i = 0; i < n + 1; i++) {
        const x = (i - n / 2) * 0.17;
        b.use(brass(), '#c8a45a');
        b.bar(x, 1.575, -0.02, x, 1.55, -0.015, 0.0035, 4);
        b.use(shiny(), CHINA[i % 3]);
        b.push()
          .t(x, 1.51, -0.015)
          .rz(PI / 2 + 0.3);
        b.lathe(
          0,
          -0.035,
          0,
          [
            [0.022, 0],
            [0.036, 0.03],
            [0.038, 0.06],
            [0.034, 0.06],
            [0.02, 0.008],
          ],
          12,
        );
        b.pop();
      }
    b.solid(0, 0, 0, W, 2, 0.42);
  });
}
/** a bookcase with glass doors that fold up into it */
export function lawyer(b: Builder, p: P, W = 1.4, n = 4, c = '#6a4428', seed = 3) {
  at(b, p, () => {
    const r = rng(seed),
      W_ = wood();
    b.use(W_, c);
    b.box(0, 0, 0, W + 0.04, 0.12, 0.34, { r: 0.008 });
    b.box(0, 0.12 + n * 0.42, 0, W + 0.06, 0.05, 0.36, { r: 0.012 });
    for (let i = 0; i < n; i++) {
      const h = 0.12 + i * 0.42;
      b.use(W_, c);
      b.box(0, h, -0.15, W, 0.42, 0.02);
      for (const s of [1, -1]) b.box(s * (W / 2 - 0.012), h, 0, 0.024, 0.42, 0.3);
      b.box(0, h, 0, W, 0.022, 0.32);
      for (const q of [0.022, 0.382]) b.box(0, h + q, 0.158, W, 0.032, 0.018, { r: 0.004 });
      for (let x = -W / 2 + 0.05; x < W / 2 - 0.08;) {
        const t = r.r(0.02, 0.05),
          bh = r.r(0.22, 0.32);
        if (r() < 0.05) x += 0.09;
        b.use(matt(), r.pick(['#5a2f2c', '#3a4a3c', '#2f3f56', '#6a5030', '#4a3040', '#7a6a4a']));
        b.push()
          .t(x + t / 2, h + 0.022, -0.02)
          .rz(r() < 0.12 ? -0.14 : 0);
        b.box(0, 0, 0, t - 0.002, bh, 0.19, { r: 0.004 });
        b.col('#c8a45a');
        for (const q of [0.2, 0.82]) b.box(0, bh * q, 0.0955, t * 0.82, 0.006, 0.001);
        b.pop();
        x += t;
      }
      b.use(brass(), '#c8a45a');
      for (const s of [1, -1]) b.sphere(s * W * 0.22, h + 0.04, 0.172, 0.01, 0.01, 0.01, 7, 4);
    }
    b.use(mat(null, { rough: 0.04, metal: 0.2, transparent: true, opacity: 0.13, env: 2, key: 'oldcase' }), '#dfeee6');
    for (let i = 0; i < n; i++) b.pic(0, 0.12 + i * 0.42 + 0.215, 0.16, W - 0.04, 0.34);
    b.solid(0, 0, 0, W, 0.17 + n * 0.42, 0.34);
  });
}
/** a radio on legs, as high as a child. The cloth in front has a sun woven in it */
export function radio(b: Builder, p: P, c = '#6e4228') {
  at(b, p, () => {
    const W_ = mat('wood', { rough: 0.4 });
    b.use(W_, c);
    b.box(0, 0.1, 0, 0.62, 0.86, 0.32, { r: 0.05 });
    b.box(0, 0.94, 0, 0.66, 0.03, 0.35, { r: 0.012 });
    for (const sx of [1, -1]) for (const sz of [1, -1]) leg(b, sx * 0.25, sz * 0.11, 0.12, 0.026);
    b.use(cloth(), '#b0935c');
    b.box(0, 0.18, 0.155, 0.44, 0.42, 0.012, { r: 0.004 });
    b.use(W_, dark(c, 0.62));
    for (let i = 0; i < 5; i++) {
      const a = (i - 2) * 0.42;
      b.bar(0, 0.19, 0.17, Math.sin(a) * 0.22, 0.19 + Math.cos(a) * 0.38, 0.17, 0.009, 5);
    }
    b.use(shiny(), '#2a2018');
    b.box(0, 0.7, 0.152, 0.4, 0.12, 0.018, { r: 0.008 });
    b.use(matt(), '#e8c67a');
    b.box(0, 0.72, 0.1615, 0.34, 0.08, 0.002);
    b.use(matt(), '#a83a2c');
    b.box(0.05, 0.722, 0.163, 0.004, 0.076, 0.001);
    b.use(shiny(), '#4a3020');
    for (const x of [-0.13, 0, 0.13]) {
      b.push()
        .t(x, 0.65, 0.16)
        .rx(PI / 2);
      b.cyl(0, 0, 0, 0.022, 0.019, 0.022, 12);
      b.pop();
    }
    b.solid(0, 0, 0, 0.62, 0.96, 0.34, { nocam: true });
  });
}
/** a standing lamp with a fringe. `up`: how far the fringe floats, 0 to 1 */
export function fringe(b: Builder, p: P, c = '#c8885a', up = 0) {
  at(b, p, () => {
    b.use(brass(), '#a88a4a');
    b.lathe(
      0,
      0,
      0,
      [
        [0.15, 0],
        [0.15, 0.012],
        [0.05, 0.035],
        [0.018, 0.07],
        [0.014, 0.7],
        [0.024, 0.74],
        [0.012, 0.78],
        [0.012, 1.36],
      ],
      14,
    );
    b.use(mat('fabric', { side: THREE.DoubleSide, rough: 0.9, key: 'oldshade' }), c);
    b.surf(24, 6, (u, q) => {
      const a = u * TAU,
        R = lerp(0.26, 0.1, q ** 0.7) * (1 + 0.05 * Math.cos(a * 8) * (1 - q));
      return [Math.sin(a) * R, 1.26 + q * 0.26, Math.cos(a) * R];
    });
    b.use(matt(), '#e8d2a0');
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * TAU,
        R = 0.262 * (1 + 0.05 * Math.cos(a * 8)),
        l = 0.07,
        q = up * 1.9 + 0.2 * Math.sin(i * 2.7) * up;
      b.bar(
        Math.sin(a) * R,
        1.262,
        Math.cos(a) * R,
        Math.sin(a) * (R + l * Math.sin(q)),
        1.262 - l * Math.cos(q),
        Math.cos(a) * (R + l * Math.sin(q)),
        0.0022,
        3,
      );
    }
    b.solid(0, 0, 0, 0.26, 1.4, 0.26, { nocam: true });
  });
}
/** a cage on a stand, its door open: whoever lives in it can go, and does not */
export function cageStand(b: Builder, p: P) {
  at(b, p, () => {
    b.use(brass(), '#c8a45a');
    b.lathe(
      0,
      0,
      0,
      [
        [0.16, 0],
        [0.16, 0.012],
        [0.04, 0.04],
        [0.013, 0.08],
        [0.013, 1.2],
      ],
      14,
    );
    b.tube(
      [
        [0, 1.18, 0],
        [0, 1.72, 0],
        [0.05, 1.84, 0],
        [0.16, 1.88, 0],
        [0.25, 1.82, 0],
        [0.26, 1.74, 0],
      ],
      0.01,
      7,
      true,
    );
    b.push().t(0.26, 1.22, 0).s(1.08, 1.08, 1.08);
    thing(b, 'cage', 0, 0, 0);
    b.pop();
    b.solid(0, 0, 0, 0.3, 1.8, 0.3, { nocam: true });
  });
}
/** a wall clock with a door, and a picture on the door */
export function wallClock(b: Builder, p: P, c = '#5a3a22') {
  at(b, p, () => {
    b.use(wood(), c);
    b.box(0, 0, 0.05, 0.27, 0.42, 0.1, { r: 0.01 });
    b.prism(
      [
        [-0.17, 0.42],
        [0.17, 0.42],
        [0.05, 0.53],
        [-0.05, 0.53],
      ],
      0,
      0.11,
    );
    pic(b, 'dial', 0, 0.28, 0.1015, 0.2, 0.2);
    b.use(brass(), '#c8a45a');
    b.cyl(0, 0.04, 0.09, 0.028, 0.028, 0.006, 12);
  });
}
/** The telephone with a crank, on a wall: 0,0,0 is the middle of its lower edge. `crank`: with the handle, for one that nobody turns */
export function wallPhone(b: Builder, p: P, c = '#8a5a30', crank = false) {
  at(b, p, () => {
    b.use(mat('wood', { rough: 0.5 }), c);
    b.box(0, 0, 0.07, 0.24, 0.52, 0.14, { r: 0.012 });
    b.prism(
      [
        [-0.13, 0],
        [0.13, 0],
        [0.13, 0.03],
        [-0.13, 0.03],
      ],
      0.02,
      0.24,
    );
    b.use(brass(), '#c8a85a');
    for (const s of [1, -1]) b.sphere(s * 0.055, 0.47, 0.155, 0.036, 0.036, 0.022, 12, 8);
    b.use(mat(null, { rough: 0.5, key: 'iblack' }), '#1a1a18');
    b.push()
      .t(0, 0.27, 0.14)
      .rx(PI / 2 + 0.2);
    b.cyl(0, 0, 0, 0.018, 0.018, 0.1, 10);
    b.cyl(0, 0.1, 0, 0.022, 0.045, 0.05, 16);
    b.pop();
    b.cyl(-0.16, 0.2, 0.08, 0.034, 0.02, 0.14, 12);
    b.use(brass(), '#a8a49a');
    b.bar(0.12, 0.2, 0.08, 0.19, 0.2, 0.08, 0.008, 6);
    if (!crank) return;
    b.bar(0.19, 0.2, 0.08, 0.19, 0.12, 0.05, 0.008, 6);
    b.use(wood(), '#5a3a20');
    b.bar(0.19, 0.12, 0.05, 0.24, 0.12, 0.05, 0.014, 8);
  });
}
/** a rug of rags, braided round and round by somebody in winter */
export function ragRug(b: Builder, x: number, y: number, z: number, W: number, D: number, yaw = 0, seed = 1) {
  const r = rng(seed * 31 + 7),
    cs = ['#8a4a3c', '#5a6a5c', '#c8a868', '#3f5566', '#a8785a', '#7a5a68'],
    n = 7;
  b.push()
    .t(x, y, z)
    .ry(yaw)
    .s(1, 1, D / W);
  for (let i = 0; i < n; i++) {
    const R0 = (W / 2) * (1 - i / n),
      R1 = (W / 2) * (1 - (i + 1) / n);
    b.use(cloth(), r.pick(cs));
    b.lathe(
      0,
      0,
      0,
      i === n - 1
        ? [
            [R0, 0.006],
            [0.001, 0.014],
          ]
        : [
            [R0, i ? 0.006 : 0],
            [lerp(R0, R1, 0.25), 0.013],
            [lerp(R0, R1, 0.75), 0.013],
            [R1, 0.006],
          ],
      30,
    );
  }
  b.pop();
}
/** pictures hang from a rail on long cords, leaning forward a little, as they did */
export function hung(b: Builder, k: string, p: P, W: number, H: number, c = '#5a3a22') {
  at(b, p, () => {
    b.use(iron(), '#6a5a44');
    for (const s of [1, -1]) b.bar(s * W * 0.3, H / 2 + 0.03, 0.03, 0, H / 2 + 0.34, 0.006, 0.0016, 3);
    b.push().rx(0.05);
    b.use(wood(), c);
    b.box(0, -H / 2 - 0.035, 0.018, W + 0.07, H + 0.07, 0.026, { r: 0.006 });
    b.use(brass(), '#c8a45a');
    b.box(0, -H / 2 - 0.006, 0.0318, W + 0.012, H + 0.012, 0.001);
    pic(b, k, 0, 0, 0.0332, W, H);
    b.pop();
  });
}
export { flat, thing };
export type { Town };
