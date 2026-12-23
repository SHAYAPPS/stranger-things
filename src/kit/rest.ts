// Beds, chairs, washroom and sauna, and what stands on a shelf. Passed on by int.ts: N.rocker, N.basin, N.vcr ...
import * as THREE from 'three';
import { Builder } from '../gfx/builder';
import { glow, mat } from '../gfx/materials';
import { lerp, PI, rng, TAU } from '../core/util';
import type { World } from '../core/world';
import { paint } from './signs';
import { at, blk, ch, clear, cloth, dial, fab, gloss, linen, P, pt, put, shade, small, wood } from './base';
type B = Builder;
// ---------- to put things in and on
/** a white chest that hums. Its lid is a good place for what the neighbors bring */
export const freezer = (w: World, p: P, W = 0.98, H = 0.86, D = 0.62) =>
  at(w, p, (b) => {
    b.use(gloss(), '#e4e0d2');
    b.box(0, 0.05, 0, W, H - 0.13, D, { r: 0.018 });
    b.box(0, H - 0.075, 0.004, W + 0.012, 0.075, D + 0.016, { r: 0.022 });
    small(b, () => {
      b.use(blk(), '#2a2620');
      b.box(0, 0, 0, W - 0.06, 0.05, D - 0.06);
      b.box(0, H - 0.083, 0, W - 0.004, 0.008, D + 0.004);
      b.use(ch(), '#c4c2ba');
      b.box(0, H - 0.055, D / 2 + 0.018, 0.14, 0.028, 0.02, { r: 0.006 });
    });
    b.solid(0, 0, 0, W, H, D, { nocam: true });
  });
// ---------- bed and couch
export const pillow = (
  b: B,
  x: number,
  y: number,
  z: number,
  yaw = 0,
  o: { c?: string; W?: number; D?: number; dent?: number; tilt?: number } = {},
) => {
  const W = o.W ?? 0.62,
    D = o.D ?? 0.4,
    d = o.dent ?? 0;
  b.push()
    .t(x, y, z)
    .ry(yaw)
    .rx(o.tilt || 0);
  b.use(linen(), o.c || '#efe8d8');
  for (const s of [1, -1])
    b.surf(
      10,
      8,
      (u, v) => {
        const px = (u - 0.5) * 2,
          pz = (v - 0.5) * 2,
          e = Math.pow(Math.max(0, (1 - px ** 4) * (1 - pz ** 4)), 0.5),
          q = 1 - 0.07 * (px * px * pz * pz);
        return [px * (W / 2) * q, 0.05 + s * 0.058 * e - (s > 0 ? d * 0.045 * Math.exp(-(px * px * 5 + pz * pz * 4)) : 0), pz * (D / 2) * q];
      },
      { flip: s > 0, us: 0.4, vs: 0.3 },
    );
  b.pop();
};
/** a blanket somebody has just got out from under: W along x, D along z, thrown back at one end */
export const blanket = (
  b: B,
  x: number,
  y: number,
  z: number,
  yaw = 0,
  o: { c?: string; c2?: string; W?: number; D?: number; seed?: number; drop?: number } = {},
) => {
  const W = o.W ?? 1.3,
    D = o.D ?? 0.62,
    q = o.seed ?? 1,
    dr = o.drop ?? 0.22;
  b.push().t(x, y, z).ry(yaw);
  b.use(linen(), o.c || '#7a5a3a');
  const f = (u: number, v: number) => {
    const px = (u - 0.5) * W,
      e = Math.max(0, v - 0.72) / 0.28,
      r =
        0.02 +
        0.026 * Math.sin(u * 13 + q + v * 3) * Math.sin(v * 6 + q) +
        0.045 * Math.exp(-((u - 0.86) ** 2) * 60) +
        0.02 * Math.sin(u * 27 + v * 9);
    return [
      px + 0.02 * Math.sin(v * 9 + q),
      0.01 + r * (1 - e) - e * e * dr - e * 0.03,
      -D / 2 + v * D * (1 - 0.1 * e) + 0.03 * Math.sin(u * 9 + q) * (0.4 + v),
    ];
  };
  b.surf(20, 12, f, {
    flip: false,
    us: 1.2,
    vs: 0.6,
    shade: (u, v) => 0.86 + 0.2 * Math.sin(u * 13 + q + v * 3) * Math.sin(v * 6 + q) + (o.c2 ? 0 : 0),
  });
  if (o.c2) {
    b.col(o.c2);
    for (const k of [0.06, 0.12, 0.86, 0.92])
      b.surf(1, 12, (u, v) => {
        const a = f(k + u * 0.028, v);
        return [a[0], a[1] + 0.004, a[2] + (v > 0.72 ? 0.004 : 0)];
      });
  }
  b.pop();
};
/** a rocking chair that has not been moved for a while, or has it. `k`: how far it is tipped */
export const rocker = (w: World, p: P, o: { col?: string; seat?: string; k?: number } = {}) =>
  at(w, p, (b) => {
    const c = o.col || '#7a4a2a';
    b.t(0, 0.015, 0).rx(o.k || 0);
    b.use(wood(), c);
    for (const s of [1, -1]) {
      const pts: number[][] = [];
      for (let i = 0; i <= 8; i++) {
        const t = -0.42 + (i / 8) * 0.84;
        pts.push([s * 0.235, 0.012 + t * t * 0.2, t]);
      }
      b.tube(pts, 0.015, 6);
      b.bar(s * 0.235, 0.03, 0.2, s * 0.215, 0.62, 0.17, 0.016, 7);
      b.bar(s * 0.235, 0.03, -0.2, s * 0.19, 1.06, -0.32, 0.016, 7);
      b.bar(s * 0.24, 0.62, 0.23, s * 0.2, 0.64, -0.24, 0.019, 7);
    }
    b.box(0, 0.38, 0, 0.46, 0.03, 0.44, { r: 0.013 });
    b.box(0, 1.0, -0.312, 0.42, 0.085, 0.022, { r: 0.01 });
    b.box(0, 0.47, -0.226, 0.4, 0.035, 0.018, { r: 0.006 });
    for (let i = 0; i < 6; i++) b.bar(-0.15 + i * 0.06, 0.48, -0.225, -0.15 + i * 0.06, 1.02, -0.31, 0.0085, 5);
    b.bar(-0.22, 0.2, 0.18, 0.22, 0.2, 0.18, 0.011, 6);
    if (o.seat) {
      b.use(fab(), o.seat);
      b.box(0, 0.405, 0.01, 0.41, 0.045, 0.39, { r: 0.02 });
    }
    b.solid(0, 0, 0, 0.5, 0.95, 0.62, { nocam: true });
  });
/** a wooden folding chair, the kind a church has two hundred of */
export const foldchair = (w: World, p: P, col = '#a8784a') =>
  at(w, p, (b) => {
    b.use(wood(), col);
    for (const s of [1, -1]) {
      b.bar(s * 0.2, 0, 0.22, s * 0.2, 0.82, -0.2, 0.014, 6);
      b.bar(s * 0.17, 0, -0.24, s * 0.17, 0.43, 0.14, 0.014, 6);
    }
    for (let i = 0; i < 5; i++) b.box(0, 0.425, -0.12 + i * 0.075, 0.37, 0.016, 0.06, { r: 0.005 });
    for (const y of [0.66, 0.76]) b.box(0, y, -0.12 - (y - 0.6) * 0.5, 0.38, 0.06, 0.014, { r: 0.005 });
    b.solid(0, 0, 0, 0.42, 0.8, 0.44, { nocam: true });
  });
/** an ironing board, the iron standing on its heel at the square end (+x) */
export const ironing = (w: World, p: P, o: { col?: string; iron?: boolean; H?: number } = {}) =>
  at(w, p, (b) => {
    const H = o.H ?? 0.84,
      L = 1.3;
    b.use(ch(), '#b4b2aa');
    for (const s of [1, -1]) {
      b.bar(-0.42, 0.015, s * 0.13, 0.36, H - 0.03, s * 0.09, 0.011, 6);
      b.bar(0.42, 0.015, s * 0.15, -0.3, H - 0.03, s * 0.07, 0.011, 6);
    }
    b.bar(-0.42, 0.015, -0.15, -0.42, 0.015, 0.15, 0.011, 6);
    b.bar(0.42, 0.015, -0.17, 0.42, 0.015, 0.17, 0.011, 6);
    b.use(fab(), o.col || '#c9d4cc');
    const half = (t: number) => (t < 0.32 ? 0.03 + 0.135 * Math.sin((t / 0.32) * (PI / 2)) : 0.165);
    b.surf(
      8,
      22,
      (u, v) => {
        const h = half(v),
          a = u * TAU;
        return [-L / 2 + v * L, H + 0.016 * Math.sin(a), -Math.cos(a) * h];
      },
      { closed: true, us: 0.5, vs: 1.2 },
    );
    b.box(L / 2 - 0.006, H - 0.014, 0, 0.012, 0.028, 0.32, { r: 0.005 });
    if (o.iron !== false)
      small(b, () => {
        b.push().t(L / 2 - 0.1, H + 0.02, 0.02);
        b.use(ch(), '#c8c6be');
        b.surf(
          2,
          12,
          (u, v) => {
            const q = Math.sin(v * PI) ** 0.6 * 0.055;
            return [0.0, v * 0.21, (u - 0.5) * 2 * q];
          },
          { flip: false },
        );
        b.use(gloss(), '#3f6a72');
        b.surf(
          8,
          12,
          (u, v) => {
            const q = Math.sin(v * PI) ** 0.6 * 0.054,
              a = u * PI;
            return [0.004 + Math.sin(a) * 0.052 * Math.sin(v * PI) ** 0.5, v * 0.21, -Math.cos(a) * q];
          },
          { flip: true },
        );
        b.use(blk(), '#1c1a18');
        b.tube(
          [
            [0.05, 0.03, 0],
            [0.1, 0.05, 0],
            [0.1, 0.16, 0],
            [0.048, 0.18, 0],
          ],
          0.011,
          6,
        );
        b.pop();
      });
    b.solid(0, 0, 0, L, H, 0.32, { nocam: true });
  });
/** a fishing rod with a microphone where the hook should be, and a sock over the microphone. Stands on (x, y, z) and leans by `lean` along its yaw */
export const rodmike = (b: B, x: number, y: number, z: number, yaw = 0, lean = 0.12) =>
  put(b, x, y, z, yaw, () => {
    b.push().rx(lean);
    b.use(wood(), '#b88a5a');
    b.cyl(0, 0, 0, 0.012, 0.013, 0.3, 8);
    b.use(pt(), '#3f5a4a');
    b.cyl(0, 0.3, 0, 0.0075, 0.003, 1.62, 6);
    small(b, () => {
      b.use(ch(), '#a8a49a');
      b.cyl(0.0, 0.34, 0.03, 0.026, 0.026, 0.028, 12);
      for (const [q, r] of [
        [0.6, 0.012],
        [0.95, 0.01],
        [1.3, 0.008],
        [1.62, 0.006],
      ])
        b.box(0, q, 0.009, 0.003, 0.003, r * 1.6);
      b.use(cloth(), '#8a5a4a');
      b.sphere(0, 1.98, 0, 0.034, 0.075, 0.034, 10, 9);
      b.col('#d8cfb8');
      b.cyl(0, 1.91, 0, 0.02, 0.031, 0.02, 10);
      b.use(blk(), '#1c1a18');
      b.tube(
        Array.from({ length: 26 }, (_, i) => {
          const a = i * 1.15,
            q = 1.9 - i * 0.062;
          return [Math.sin(a) * 0.013, q, Math.cos(a) * 0.013];
        }),
        0.0024,
        4,
      );
      b.tube(
        Array.from({ length: 34 }, (_, i) => [Math.sin(i * 0.6) * 0.075 + 0.03, 0.02 + i * 0.0014, Math.cos(i * 0.6) * 0.075 + 0.09]),
        0.0035,
        4,
      );
    });
    b.pop();
  });
/** a set of books that all look the same, n of them, for the encyclopedia nobody finished paying for. x is its left end */
export const volumes = (b: B, x: number, y: number, z: number, n = 19, col = '#6a2028') => {
  for (let i = 0; i < n; i++) {
    b.use(pt(), shade(col, 0.92 + 0.13 * ((i * 7) % 5) * 0.25));
    b.box(x + 0.0165 + i * 0.033, y, z, 0.031, 0.235, 0.165, { r: 0.005 });
    b.use(pt(), '#c8a04a');
    b.box(x + 0.0165 + i * 0.033, y + 0.17, z + 0.0826, 0.025, 0.018, 0.0012);
    b.box(x + 0.0165 + i * 0.033, y + 0.045, z + 0.0826, 0.025, 0.006, 0.0012);
  }
};
// ---------- washroom
export const toilet = (w: World, p: P, col = '#e8e4d8') =>
  at(w, p, (b) => {
    b.use(gloss(), col);
    b.lathe(
      0,
      0,
      0.03,
      [
        [0.13, 0],
        [0.115, 0.06],
        [0.1, 0.16],
        [0.15, 0.28],
        [0.185, 0.36],
      ],
      16,
    );
    b.push().t(0, 0.36, 0.05).s(1, 1, 1.22);
    b.cyl(0, 0, 0, 0.19, 0.185, 0.03, 18);
    b.pop();
    b.box(0, 0.36, -0.2, 0.44, 0.36, 0.17, { r: 0.022 });
    b.box(0, 0.715, -0.2, 0.46, 0.03, 0.19, { r: 0.012 });
    b.use(gloss(), '#c9b48a');
    b.push().t(0, 0.392, 0.05).s(1, 1, 1.22);
    b.cyl(0, 0, 0, 0.192, 0.186, 0.022, 18);
    b.pop();
    small(b, () => {
      b.use(ch(), '#c4c2ba');
      b.box(-0.16, 0.64, -0.108, 0.07, 0.014, 0.014, { r: 0.004 });
    });
    b.solid(0, 0, 0, 0.44, 0.74, 0.62, { nocam: true });
  });
/** a washbasin on a wall at -z with its cupboard and mirror. The edge of the basin is at y 0.82 */
export const basin = (w: World, p: P, o: { col?: string; mirror?: boolean; W?: number } = {}) =>
  at(w, p, (b) => {
    const W = o.W ?? 0.54;
    b.use(gloss(), o.col || '#e8e4d8');
    b.box(0, 0.66, 0.22, W, 0.16, 0.42, { r: 0.05 });
    b.box(0, 0.8, 0.02, W, 0.07, 0.04, { r: 0.012 });
    small(b, () => {
      b.use(gloss(), shade(o.col || '#e8e4d8', 0.62));
      b.push().t(0, 0.8215, 0.235).s(1, 1, 0.76);
      b.cyl(0, 0, 0, W * 0.38, W * 0.38, 0.002, 18);
      b.pop();
      b.use(ch(), '#c8c6be');
      b.tube(
        [
          [0, 0.82, 0.07],
          [0, 0.92, 0.08],
          [0, 0.93, 0.15],
          [0, 0.9, 0.17],
        ],
        0.011,
        7,
      );
      for (const s of [1, -1]) {
        b.cyl(s * 0.1, 0.82, 0.07, 0.014, 0.012, 0.035, 8);
        b.box(s * 0.1, 0.855, 0.07, 0.055, 0.01, 0.014, { r: 0.004 });
      }
      b.tube(
        [
          [0, 0.66, 0.22],
          [0, 0.46, 0.22],
          [0.03, 0.4, 0.18],
          [0, 0.46, 0.1],
          [0, 0.46, 0],
        ],
        0.017,
        7,
        false,
      );
      if (o.mirror !== false) {
        b.use(gloss(), '#d8d4c4');
        b.box(0, 1.22, 0.05, 0.5, 0.62, 0.1, { r: 0.006 });
        b.use(ch(), '#c4c2ba');
        b.box(0, 1.235, 0.1, 0.47, 0.59, 0.004, { r: 0.002 });
        b.box(0, 1.16, 0.075, 0.48, 0.006, 0.11);
      }
    });
    /* what you see in it is only a brightness; in a mirror this old that is enough */
    if (o.mirror !== false) {
      b.use(mat(null, { rough: 0.06, metal: 1, env: 1.4, key: 'mirror' }), '#c4ccc8');
      b.pic(0, 1.53, 0.1035, 0.45, 0.57);
    }
    b.solid(0, 0, 0.22, W, 0.84, 0.42, { nocam: true });
  });
/** toothbrushes in a glass, one for each colour */
/** toothbrushes in a glass. When there are many of them it is a jar (`jar`), 0.13 high */
export const brushes = (b: B, x: number, y: number, z: number, cols: string[], jar = false) =>
  put(b, x, y, z, 0, () => {
    const R = jar ? 0.029 : 0.024;
    cols.forEach((c, i) => {
      const a = i * (jar ? (Math.PI * 2) / cols.length : 2.1) + 0.6,
        dx = Math.sin(a) * R,
        dz = Math.cos(a) * R;
      b.use(gloss(), c);
      b.bar(-dx * 0.4, 0.01, -dz * 0.4, dx * 1.35, 0.165, dz * 1.35, 0.0038, 5);
      b.use(pt(), '#f4f2ea');
      b.push()
        .t(dx * 1.3, 0.15, dz * 1.3)
        .ry(a);
      b.box(0, 0, 0.006, 0.009, 0.026, 0.01);
      b.pop();
    });
    b.use(clear(), '#d8e6e4');
    if (jar) {
      b.cyl(0, 0, 0, 0.0375, 0.0375, 0.112, 14, { cap: false });
      b.cyl(0, 0.112, 0, 0.0335, 0.0335, 0.016, 14, { cap: false });
    } else b.cyl(0, 0, 0, 0.03, 0.035, 0.1, 12, { cap: false });
  });
export const washer = (w: World, p: P, col = '#e6e2d4') =>
  at(w, p, (b) => {
    b.use(gloss(), col);
    b.box(0, 0.04, 0, 0.68, 0.86, 0.64, { r: 0.022 });
    b.box(0, 0.9, -0.27, 0.68, 0.17, 0.09, { r: 0.018 });
    small(b, () => {
      b.use(blk(), '#2a2620');
      b.box(0, 0, 0, 0.62, 0.05, 0.58);
      b.use(gloss(), shade(col, 0.9));
      b.box(0, 0.899, 0.045, 0.46, 0.012, 0.46, { r: 0.005 });
      b.use(ch(), '#b8b6ae');
      dial(b, 0.2, 0.985, -0.224, 0.042, 0.03, 16);
      dial(b, 0.08, 0.985, -0.224, 0.018, 0.02);
      b.use(pt(), '#3f6a72');
      b.box(-0.14, 0.955, -0.224, 0.24, 0.05, 0.002);
    });
    b.solid(0, 0, 0, 0.68, 0.92, 0.64, { nocam: true });
  });
// ---------- sauna
/** the stove of a sauna: a steel box full of stones behind a wooden rail */
export const saunastove = (w: World, p: P, hot = false) =>
  at(w, p, (b) => {
    b.use(gloss(), '#3a3c3a');
    b.box(0, 0.16, 0, 0.42, 0.5, 0.36, { r: 0.012 });
    b.use(blk(), '#1c1a18');
    for (const s of [1, -1]) b.box(s * 0.17, 0, 0, 0.03, 0.17, 0.3);
    const r = rng(41);
    small(b, () => {
      b.box(0, 0.24, 0.181, 0.3, 0.05, 0.003);
      b.use(ch(), '#8a8880');
      b.box(0, 0.655, 0.18, 0.43, 0.02, 0.012);
      dial(b, 0.13, 0.36, 0.18, 0.022, 0.02);
      for (let i = 0; i < 16; i++) {
        const q = r.r(0.052, 0.078);
        b.use(pt(), r.pick(['#5a5650', '#6a645c', '#4a4844', '#5e5a58']));
        b.sphere(
          -0.14 + (i % 4) * 0.094 + r.r(-0.02, 0.02),
          0.66 + (i > 11 ? 0.075 : 0.012),
          -0.12 + (Math.floor(i / 4) % 3) * 0.115 + r.r(-0.02, 0.02),
          q,
          q * 0.66,
          q * 0.86,
          6,
          5,
        );
      }
    });
    b.use(wood(), '#d8b07a');
    for (const y of [0.42, 0.74]) {
      b.box(0, y, 0.29, 0.66, 0.045, 0.028, { r: 0.006 });
      for (const s of [1, -1]) b.box(s * 0.316, y, 0.03, 0.028, 0.045, 0.52, { r: 0.006 });
    }
    for (const s of [1, -1]) b.box(s * 0.316, 0, 0.29, 0.04, 0.785, 0.04, { r: 0.008 });
    void hot;
    b.solid(0, 0, 0.02, 0.68, 0.8, 0.6, { nocam: true });
  });
/** a bench of planed slats, L along x */
export const bench = (w: World, p: P, L: number, D: number, H: number, o: { col?: string; solid?: boolean; back?: boolean } = {}) =>
  at(w, p, (b) => {
    const n = Math.max(2, Math.round(D / 0.115));
    b.use(wood(), o.col || '#dcb884');
    for (let i = 0; i < n; i++) b.box(0, H - 0.03, -D / 2 + (D / n) * (i + 0.5), L, 0.03, D / n - 0.016, { r: 0.007 });
    b.col(shade(o.col || '#dcb884', 0.86));
    for (const s of [1, -1]) {
      b.box(s * (L / 2 - 0.09), 0, D / 2 - 0.05, 0.055, H - 0.03, 0.055);
      b.box(s * (L / 2 - 0.09), 0, -D / 2 + 0.05, 0.055, H - 0.03, 0.055);
      b.box(s * (L / 2 - 0.09), H - 0.09, 0, 0.04, 0.06, D - 0.06);
    }
    if (o.solid !== false) b.solid(0, 0, 0, L, H, D, { nocam: true });
  });
/** a wooden bucket with water in it and its ladle */
export const bucket = (b: B, x: number, y: number, z: number, yaw = 0, ladle = true) =>
  put(b, x, y, z, yaw, () => {
    b.use(wood(), '#c89a5c');
    b.surf(
      18,
      2,
      (u, v) => {
        const a = u * TAU,
          r = lerp(0.105, 0.125, v);
        return [Math.sin(a) * r, v * 0.21, Math.cos(a) * r];
      },
      { closed: true, shade: (u) => (Math.round(u * 18) % 2 ? 0.8 : 1) },
    );
    b.lathe(
      0,
      0,
      0,
      [
        [0.125, 0.21],
        [0.116, 0.21],
        [0.112, 0.165],
      ],
      18,
    );
    b.use(ch(), '#8a7a5a');
    for (const [q, r] of [
      [0.035, 0.1105],
      [0.165, 0.1235],
    ])
      b.cyl(0, q, 0, r, r + 0.0015, 0.014, 18, { cap: false });
    b.use(blk(), '#20302e');
    b.cyl(0, 0.17, 0, 0.12, 0.12, 0.002, 16);
    b.use(wood(), '#b8854a');
    b.tube(
      [
        [-0.125, 0.18, 0],
        [-0.1, 0.32, 0],
        [0, 0.36, 0],
        [0.1, 0.32, 0],
        [0.125, 0.18, 0],
      ],
      0.009,
      6,
    );
    if (ladle) {
      b.bar(0.02, 0.17, 0.02, 0.2, 0.4, 0.07, 0.009, 6);
      b.use(ch(), '#b87a4a');
      b.sphere(0.0, 0.165, 0.014, 0.045, 0.03, 0.045, 10, 6);
    }
  });
/** birch twigs tied in a bunch, hung up by the handle */
export const whisk = (b: B, x: number, y: number, z: number, yaw = 0, col = '#6a7a42') =>
  put(b, x, y, z, yaw, () => {
    const r = rng(6);
    b.use(wood(), '#8a6a44');
    b.cyl(0, -0.2, 0.03, 0.014, 0.018, 0.2, 7);
    b.use(cloth(), col);
    for (let i = 0; i < 34; i++) {
      const a = r() * TAU,
        d = 0.02 + r() * 0.07,
        q = -0.18 - r() * 0.32,
        s = 0.028 + r() * 0.02;
      b.push()
        .t(Math.sin(a) * d, q, 0.05 + Math.cos(a) * d * 0.5)
        .ry(r() * TAU)
        .rx(r.r(-0.7, 0.7));
      b.col(shade(col, r.r(0.7, 1.25)));
      b.quad([-s * 0.5, -s, 0], [s * 0.5, -s, 0], [s * 0.36, s * 0.6, 0], [-s * 0.36, s * 0.6, 0]);
      b.pop();
    }
  });
// ---------- what stands and lies about
export interface Vcr {
  /** what the clock shows. Without an argument it flashes 12:00 again */
  set(t?: string): void;
  t: string;
  flash: boolean;
  p: THREE.Vector3;
}
/** a video recorder. Somebody has to know how to set the clock */
export const vcr = (w: World, p: P, o: { t?: string; tag?: string } = {}): Vcr => {
  const q = new Builder();
  at(w, p, (b) => {
    small(b, () => {
      b.use(pt(), '#2c2a28');
      b.box(0, 0.008, 0, 0.42, 0.095, 0.32, { r: 0.006 });
      b.use(pt(), '#a19f97');
      b.box(0, 0.012, 0.1605, 0.416, 0.034, 0.004);
      b.use(blk(), '#0e0d0c');
      b.box(-0.08, 0.062, 0.1605, 0.22, 0.032, 0.004);
      b.box(0.125, 0.056, 0.1605, 0.13, 0.04, 0.004);
      b.use(pt(), '#5a5854');
      for (let i = 0; i < 6; i++) b.box(-0.17 + i * 0.05, 0.019, 0.164, 0.036, 0.016, 0.006, { r: 0.002 });
    });
    q.M.copy(b.M);
  });
  const m = glow('#5ff0c0', 1.7, { transparent: true });
  q.use(m);
  q.pic(0.125, 0.076, 0.1632, 0.1, 0.032);
  const g = q.build(w.scene),
    v: Vcr = {
      t: '',
      flash: false,
      p: q.world(0.125, 0.076, 0.17),
      set(t) {
        v.flash = !t;
        v.t = t || '12:00';
        m.map = paint('vcr' + v.t, 160, 52, (c) => {
          c.clearRect(0, 0, 160, 52);
          c.fillStyle = '#fff';
          c.strokeStyle = '#fff';
          /* the sticks of a digit: top, upper left, upper right, middle, lower left, lower right, bottom */
          const D: Record<string, number> = { 0: 119, 1: 36, 2: 93, 3: 109, 4: 46, 5: 107, 6: 123, 7: 37, 8: 127, 9: 111 };
          let x = 14;
          for (const ch_ of v.t.padStart(5, ' ')) {
            if (ch_ === ':') {
              c.fillRect(x, 16, 5, 5);
              c.fillRect(x - 1, 31, 5, 5);
              x += 13;
              continue;
            }
            const k = D[ch_] || 0,
              S = [
                [3, 0, 16, 4],
                [0, 3, 4, 17],
                [18, 3, 4, 17],
                [3, 20, 16, 4],
                [0, 24, 4, 17],
                [18, 24, 4, 17],
                [3, 40, 16, 4],
              ];
            S.forEach(([a, y, ww, h], i) => k & (1 << i) && c.fillRect(x + a, 4 + y, ww, h));
            x += 32;
          }
        });
        m.needsUpdate = true;
      },
    };
  v.set(o.t);
  let s = 0;
  w.ups.push((dt) => {
    s = (s + dt) % 1;
    g.visible = !v.flash || s < 0.55;
  });
  return v;
};
/** a plant in a pot that somebody waters. `k` 0.6 small to 1.2 big */
export const plant = (b: B, x: number, y: number, z: number, o: { k?: number; pot?: string; leaf?: string; bloom?: string; seed?: number } = {}) => {
  const k = o.k ?? 1,
    r = rng(o.seed ?? 5);
  b.push().t(x, y, z).s(k);
  small(b, () => {
    b.use(pt(), o.pot || '#b8623c');
    b.cyl(0, 0, 0, 0.052, 0.072, 0.1, 14);
    b.cyl(0, 0.095, 0, 0.08, 0.08, 0.024, 14);
    b.use(blk(), '#2a1c12');
    b.cyl(0, 0.119, 0, 0.07, 0.07, 0.002, 12);
    const L = o.leaf || '#4a7040';
    for (let i = 0; i < 15; i++) {
      const a = i * 2.4,
        d = 0.03 + r() * 0.1,
        h = 0.15 + r() * 0.17,
        X = Math.sin(a) * d,
        Z = Math.cos(a) * d,
        s = 0.034 + r() * 0.022;
      b.use(pt(), shade(L, 0.7));
      if (i % 2) b.bar(X * 0.2, 0.115, Z * 0.2, X, h - 0.01, Z, 0.003, 3);
      b.use(cloth(), shade(L, r.r(0.8, 1.25)));
      b.push()
        .t(X, h, Z)
        .ry(a)
        .rx(0.5 + r() * 0.5);
      b.cyl(0, 0, 0, s, s, 0, 7);
      b.pop();
    }
    if (o.bloom)
      for (let i = 0; i < 3; i++) {
        const a = i * 2.2 + 0.7,
          X = Math.sin(a) * 0.06,
          Z = Math.cos(a) * 0.06,
          h = 0.34 + i * 0.03;
        b.use(pt(), '#5a7a44');
        b.bar(X * 0.3, 0.12, Z * 0.3, X, h, Z, 0.003, 3);
        b.use(pt(), o.bloom);
        for (let j = 0; j < 5; j++)
          b.sphere(X + Math.sin(j * 1.3) * 0.018, h + (j % 3) * 0.01, Z + Math.cos(j * 1.3) * 0.018, 0.012, 0.01, 0.012, 5, 4);
      }
  });
  b.pop();
};
/** a pair of snowshoes crossed on the wall at -z */
export const snowshoes = (b: B, x: number, y: number, z: number, s = 1) =>
  put(b, x, y, z, 0, () => {
    for (const q of [1, -1]) {
      b.push()
        .t(q * 0.03, 0, 0.02 + (q > 0 ? 0.024 : 0))
        .rz(q * 0.42);
      b.use(wood(), '#a87a48');
      const pts: number[][] = [];
      for (let i = 0; i <= 16; i++) {
        const a = (i / 16) * TAU;
        pts.push([
          Math.sin(a) * 0.125 * s * (1 - 0.25 * Math.cos(a) * -1 * 0.4),
          (0.1 + Math.cos(a) * 0.3 - (Math.cos(a) < 0 ? Math.cos(a) * Math.cos(a) * 0.14 : 0)) * s,
          0,
        ]);
      }
      b.tube(pts, 0.0085, 5, false);
      b.bar(0, -0.34 * s, 0, 0, -0.62 * s, 0, 0.009, 5);
      b.bar(-0.11 * s, 0.2 * s, 0, 0.11 * s, 0.2 * s, 0, 0.007, 4);
      b.bar(-0.12 * s, 0.0, 0, 0.12 * s, 0.0, 0, 0.007, 4);
      b.use(pt(), '#d8c090');
      for (let i = 0; i < 5; i++) {
        b.bar(-0.1 * s, (-0.12 + i * 0.075) * s, 0, 0.1 * s, (-0.02 + i * 0.075) * s, 0, 0.0018, 3);
        b.bar(0.1 * s, (-0.12 + i * 0.075) * s, 0, -0.1 * s, (-0.02 + i * 0.075) * s, 0, 0.0018, 3);
      }
      b.pop();
    }
  });
/** a hockey stick lying on its side: the shaft along x, the blade at +x */
export const stick = (b: B, x: number, y: number, z: number, yaw = 0, L = 1.1, tape = '#1c1a18') =>
  put(b, x, y, z, yaw, () => {
    b.use(wood(), '#c8a070');
    b.box(0, 0, 0, L, 0.018, 0.03, { r: 0.004 });
    b.push()
      .t(L / 2 - 0.01, 0, 0)
      .ry(-1.0);
    b.box(0.12, 0, 0, 0.26, 0.012, 0.062, { r: 0.004 });
    b.use(blk(), tape);
    b.box(0.14, -0.001, 0, 0.19, 0.0145, 0.0635);
    b.pop();
    b.box(-L / 2 + 0.06, -0.001, 0, 0.13, 0.0205, 0.0325, { r: 0.004 });
  });
export const binoculars = (b: B, x: number, y: number, z: number, yaw = 0) =>
  put(b, x, y, z, yaw, () => {
    b.use(blk(), '#23211e');
    for (const s of [1, -1]) {
      b.push()
        .t(s * 0.034, 0.026, -0.05)
        .rx(PI / 2);
      b.cyl(0, 0, 0, 0.018, 0.022, 0.05, 10);
      b.cyl(0, 0.05, 0, 0.026, 0.028, 0.075, 10);
      b.pop();
    }
    b.box(0, 0.018, -0.02, 0.04, 0.014, 0.05);
    b.use(ch(), '#8aa0a8');
    for (const s of [1, -1]) dial(b, s * 0.034, 0.026, 0.0752, 0.023, 0.001, 10);
  });
export const broom = (b: B, x: number, y: number, z: number, yaw = 0, lean = 0.12) =>
  put(b, x, y, z, yaw, () => {
    b.rx(-lean);
    b.use(wood(), '#b8885a');
    b.cyl(0, 0.24, 0, 0.012, 0.012, 1.16, 7);
    b.use(cloth(), '#c8a85a');
    b.cyl(0, 0, 0, 0.13, 0.05, 0.26, 10);
    b.use(pt(), '#8c2f24');
    b.cyl(0, 0.2, 0, 0.064, 0.056, 0.03, 10);
  });
/** pressed cardboard for thirty eggs, the way it hangs on the walls of people who record things. Facing +z, s = side */
export const eggs = (b: B, x: number, y: number, z: number, s = 0.3, col = '#a8a090') => {
  b.use(mat('kraft'), col);
  const n = 5,
    g = s / n;
  b.box(x, y - s / 2, z + 0.004, s, s, 0.008);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const X = x - s / 2 + (i + 0.5) * g,
        Y = y - s / 2 + (j + 0.5) * g,
        h = 0.034,
        q = g * 0.46,
        t: [number, number][] = [
          [-q, -q],
          [q, -q],
          [q, q],
          [-q, q],
        ];
      for (let k = 0; k < 4; k++) {
        const [a, c] = [t[k], t[(k + 1) % 4]];
        b.quad(
          [X + a[0], Y + a[1], z + 0.008],
          [X + c[0], Y + c[1], z + 0.008],
          [X + c[0] * 0.25, Y + c[1] * 0.25, z + h],
          [X + a[0] * 0.25, Y + a[1] * 0.25, z + h],
        );
      }
    }
};
export const tapedeck = (b: B, x: number, y: number, z: number, yaw = 0, col = '#d9682b') =>
  put(b, x, y, z, yaw, () => {
    b.use(pt(), col);
    b.box(0, 0, 0, 0.27, 0.055, 0.2, { r: 0.012 });
    b.use(blk(), '#1c1a18');
    b.box(-0.03, 0.052, -0.02, 0.16, 0.006, 0.1, { r: 0.002 });
    b.box(0.09, 0.054, -0.03, 0.05, 0.004, 0.09);
    b.use(pt(), '#e8dcc0');
    b.box(-0.03, 0.058, -0.02, 0.1, 0.003, 0.062);
    b.use(ch(), '#c4c2ba');
    for (let i = 0; i < 6; i++) b.box(-0.1 + i * 0.038, 0.05, 0.068, 0.03, 0.016, 0.03, { r: 0.003 });
  });
export const cassettes = (
  b: B,
  x: number,
  y: number,
  z: number,
  n: number,
  seed = 1,
  cols = ['#1c1a18', '#e8dcc0', '#c8502f', '#7fb8ae', '#3a3a3e'],
) => {
  const r = rng(seed);
  small(b, () => {
    b.use(pt());
    for (let i = 0; i < n; i++) {
      b.col(r.pick(cols));
      b.push()
        .t(x + r.r(-0.004, 0.004), y + i * 0.0168, z + r.r(-0.004, 0.004))
        .ry(r.r(-0.1, 0.1));
      b.box(0, 0, 0, 0.109, 0.0158, 0.069);
      b.col('#f0e9d8');
      b.box(0, 0.003, 0.0349, 0.1, 0.01, 0.0006);
      b.pop();
    }
  });
};
export const headphones = (b: B, x: number, y: number, z: number, yaw = 0) =>
  put(b, x, y, z, yaw, () => {
    b.use(blk(), '#23211e');
    b.tube(
      [
        [-0.075, 0.035, 0],
        [-0.078, 0.04, -0.09],
        [0, 0.04, -0.165],
        [0.078, 0.04, -0.09],
        [0.075, 0.035, 0],
      ],
      0.007,
      5,
    );
    for (const s of [1, -1]) {
      b.push()
        .t(s * 0.075, 0.036, 0.012)
        .rz(s * 1.45);
      b.cyl(0, -0.014, 0, 0.036, 0.036, 0.028, 12);
      b.use(pt(), '#d9682b');
      b.cyl(0, 0.014, 0, 0.026, 0.022, 0.006, 12);
      b.use(blk(), '#23211e');
      b.pop();
    }
  });
/** an alarm clock with two bells */
export const alarm = (b: B, x: number, y: number, z: number, yaw = 0, col = '#c8502f') =>
  put(b, x, y, z, yaw, () => {
    b.use(gloss(), col);
    dial(b, 0, 0.062, -0.022, 0.05, 0.046, 16);
    for (const s of [1, -1]) {
      b.bar(s * 0.03, 0.018, 0, s * 0.044, 0, 0, 0.005, 5);
      b.sphere(s * 0.03, 0.112, 0, 0.019, 0.013, 0.019, 9, 5);
    }
    b.use(pt(), '#f2ecdc');
    dial(b, 0, 0.062, 0.0245, 0.044, 0.001, 16);
    b.use(blk(), '#1c1a18');
    for (const [a, L] of [
      [0.6, 0.026],
      [3.6, 0.036],
    ]) {
      b.push().t(0, 0.062, 0.026).rz(-a);
      b.box(0, 0, 0, 0.004, L, 0.001);
      b.pop();
    }
  });
