// The boots Gil's friend left at the edge of the lake in October 1985: brown, size ten, unlaced by somebody who had time, and put down side by side.
// They are the one thing on that table that does not fit into a bag, so they have to bear being picked up, turned over and looked into.
import * as THREE from 'three';
import type { Builder } from '../../gfx/builder';
import { mat } from '../../gfx/materials';
import { clamp, lerp, smooth, TAU } from '../../core/util';
import { black, chrome, fabric, paint } from './front';
/** the outline seen from the side: height, and where the leather is there. In front, and behind */
const FRONT: [number, number][] = [
    [0.02, 0.17],
    [0.036, 0.172],
    [0.052, 0.162],
    [0.064, 0.138],
    [0.073, 0.108],
    [0.084, 0.082],
    [0.1, 0.056],
    [0.12, 0.034],
    [0.142, 0.019],
    [0.168, 0.01],
    [0.196, 0.007],
    [0.214, 0.012],
  ],
  BACK: [number, number][] = [
    [0.02, -0.108],
    [0.045, -0.115],
    [0.08, -0.108],
    [0.12, -0.099],
    [0.165, -0.103],
    [0.214, -0.112],
  ],
  TOP = 0.214;
/** a cord has no corners */
const cord = (p: number[][], n = 22) => new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q))).getPoints(n).map((q) => q.toArray());
const along = (t: [number, number][], y: number) => {
  for (let i = 1; i < t.length; i++)
    if (y <= t[i][0])
      return lerp(
        t[i - 1][1],
        t[i][1],
        smooth(0, 1, clamp((y - t[i - 1][0]) / (t[i][0] - t[i - 1][0]))) * 0.4 + clamp((y - t[i - 1][0]) / (t[i][0] - t[i - 1][0])) * 0.6,
      );
  return t[t.length - 1][1];
};
/** the edge of the foot at a height, going round: a = 0 is the toe, half way is the heel. `k` makes it a little bigger or smaller */
function round(a: number, y: number, side: number, k = 1): [number, number] {
  const f = along(FRONT, y),
    e = along(BACK, y),
    q = (1 + Math.cos(a)) / 2,
    /* a sole is narrow at the heel, wide at the ball, and leans towards the other foot */
    s = clamp((lerp(e, f, q) - BACK[0][1]) / (FRONT[0][1] - BACK[0][1])),
    sole = (0.035 + 0.016 * smooth(0.28, 0.72, s)) * Math.sqrt(1 - Math.pow(Math.abs(q * 2 - 1), 2.7)),
    leg = lerp(0.04, 0.047, smooth(0.12, TOP, y)) * Math.sqrt(1 - (q * 2 - 1) ** 2),
    x = lerp(sole, leg, smooth(0.05, 0.13, y)),
    m = lerp(e, f, 0.5);
  return [Math.sign(Math.sin(a)) * x * k - side * 0.012 * smooth(0.45, 1, s) * (1 - smooth(0.05, 0.12, y)), m + (lerp(e, f, q) - m) * k];
}
/** one boot, standing on y = 0 with its toe to +z. `side` 1 is the left one */
function boot(b: Builder, side: number) {
  const N = 28,
    hull = mat(null, { rough: 0.58, key: 'boot leather' });
  b.use(hull, '#7a4a26');
  b.surf(
    N,
    18,
    (u, v) => {
      const y = lerp(0.02, TOP, Math.pow(v, 0.92)),
        [x, z] = round(u * TAU, y, side);
      return [x, y, z];
    },
    {
      closed: true,
      shade: (u, v) => {
        const c = Math.cos(u * TAU),
          toe = smooth(0.45, 1, c) * (1 - smooth(0.05, 0.42, v)),
          /* two creases where the toes bend, dirt just over the sole, and pale where the sand got at it */
          crease = Math.exp(-(((v - 0.33) / 0.022) ** 2)) + 0.8 * Math.exp(-(((v - 0.4) / 0.02) ** 2));
        return (
          (0.92 + 0.34 * toe - 0.3 * crease * smooth(0.1, 0.7, c)) * (0.62 + 0.38 * smooth(0, 0.09, v)) * (0.94 + 0.1 * Math.sin(u * 61 + v * 17))
        );
      },
    },
  );
  /* the sole, with an underside: heel, arch, and lugs that are worn down on the outside of the heel, the way he walked */
  b.use(black(), '#2a2018');
  const under = (s: number) => 0.007 * smooth(0.3, 0.42, s) * (1 - smooth(0.46, 0.62, s)) + 0.006 * smooth(0.86, 1, s);
  b.surf(
    N,
    2,
    (u, v) => {
      const [x, z] = round(u * TAU, 0.02, side, 1.045),
        s = (z - BACK[0][1]) / (FRONT[0][1] - BACK[0][1]);
      return [x, v < 0.4 ? under(s) : v < 0.9 ? 0.012 : 0.0225, z];
    },
    { closed: true },
  );
  b.surf(
    N,
    3,
    (u, v) => {
      const [x, z] = round(u * TAU, 0.02, side, 1.045),
        s = (z - BACK[0][1]) / (FRONT[0][1] - BACK[0][1]);
      return [x * (1 - v), lerp(under(s), 0.003, v), lerp(z, 0.03, v)];
    },
    { closed: true, flip: true },
  );
  for (const z of [-0.085, -0.062, 0.05, 0.075, 0.1, 0.125]) {
    const w = z < 0 ? 0.05 : z > 0.11 ? 0.06 : 0.078;
    b.box(-side * (z > 0 ? 0.009 : 0), -0.0025, z, z < -0.07 ? w * 0.8 : w, 0.005, 0.011);
  }
  const ring = (y: number, k: number, r: number, from = 0, to = 1, n = 30) =>
    b.tube(
      Array.from({ length: n + 1 }, (_, i) => {
        const [x, z] = round(lerp(from, to, i / n) * TAU, y, side, k);
        return [x, y, z];
      }),
      r,
      5,
      false,
    );
  /* the welt, and the seam behind the toe */
  b.use(paint(), '#a8804e');
  ring(0.0235, 1.03, 0.0019);
  b.use(black(), '#3a2414');
  b.tube(
    Array.from({ length: 13 }, (_, i) => {
      const a = lerp(-1, 1, i / 12) * 0.62,
        y = lerp(0.066, 0.026, Math.abs(i / 6 - 1) ** 1.6),
        [x, z] = round(a * 1.5, y, side, 1.004);
      return [x, y + 0.0004, z];
    }),
    0.0011,
    4,
    false,
  );
  /* a soft collar, and a dark inside that goes down as far as anybody can see */
  b.use(hull, '#54341e');
  ring(TOP, 0.985, 0.0062);
  b.use(mat(null, { rough: 0.95, side: THREE.DoubleSide, key: 'boot inside' }), '#1c130c');
  b.surf(
    20,
    4,
    (u, v) => {
      const y = lerp(TOP, 0.05, v),
        [x, z] = round(u * TAU, Math.max(y, 0.09), side, lerp(0.95, 0.8, v));
      return [x, y, z];
    },
    { closed: true, flip: true },
  );
  b.surf(16, 1, (u, v) => {
    const [x, z] = round(u * TAU, 0.09, side, 0.8 * (1 - v));
    return [x, 0.052, z];
  });
  /* the tongue has come forward, as it does when somebody pulls a boot off with both hands */
  b.use(hull, '#8a5a34');
  b.surf(
    6,
    8,
    (u, v) => {
      const y = lerp(0.1, 0.23, v),
        w = lerp(0.017, 0.027, smooth(0.2, 0.8, v)) * (v > 0.94 ? 0.72 : 1),
        x = (u - 0.5) * 2 * w;
      return [x, y, along(FRONT, Math.min(y, TOP)) - 0.004 + 0.007 * smooth(0.7, 1, v) - 9 * x * x];
    },
    {},
  );
  b.surf(
    6,
    8,
    (u, v) => {
      const y = lerp(0.1, 0.23, v),
        w = lerp(0.017, 0.027, smooth(0.2, 0.8, v)) * (v > 0.94 ? 0.72 : 1),
        x = (u - 0.5) * 2 * w;
      return [x, y, along(FRONT, Math.min(y, TOP)) - 0.008 + 0.007 * smooth(0.7, 1, v) - 9 * x * x];
    },
    { flip: true },
  );
  /* a loop at the back to pull them on by */
  b.use(fabric(), '#4a3a28');
  b.tube(
    [
      [-0.008, TOP - 0.018, -0.114],
      [-0.008, TOP + 0.016, -0.12],
      [0.008, TOP + 0.016, -0.12],
      [0.008, TOP - 0.018, -0.114],
    ],
    0.0035,
    5,
  );
  // ---- laces: loosened, not cut
  const ROWS = [0.09, 0.106, 0.124, 0.143, 0.163, 0.184],
    eye = (i: number, s: number): number[] => {
      const y = ROWS[i],
        x = s * lerp(0.019, 0.025, i / 5);
      return [x, y, along(FRONT, y) - 0.0035 - 5 * x * x];
    };
  b.use(chrome(), '#a8803e');
  for (let i = 0; i < ROWS.length; i++)
    for (const s of [1, -1]) {
      const p = eye(i, s);
      b.sphere(p[0], p[1], p[2], 0.0034, 0.0034, 0.0022, 7, 4);
    }
  b.use(fabric(), '#b89868');
  for (let i = 0; i < ROWS.length - 1; i++)
    for (const s of [1, -1]) {
      const p = eye(i, s),
        q = eye(i + 1, -s),
        up = s > 0 ? 0.0052 : 0.0034;
      b.tube(
        [
          p,
          [lerp(p[0], q[0], 0.3), lerp(p[1], q[1], 0.3), lerp(p[2], q[2], 0.3) + up],
          [lerp(p[0], q[0], 0.7), lerp(p[1], q[1], 0.7), lerp(p[2], q[2], 0.7) + up],
          q,
        ],
        0.0017,
        5,
      );
    }
  /* the ends hang down and lie on whatever the boot stands on */
  for (const s of [1, -1]) {
    const p = eye(5, s),
      o = s * side > 0 ? 1 : 0;
    b.tube(
      cord([
        p,
        [p[0] + s * 0.009, p[1] + 0.002, p[2] + 0.007],
        [p[0] + s * 0.02, 0.135, p[2] + 0.014],
        [p[0] + s * 0.027, 0.06, p[2] + 0.024],
        [p[0] + s * (0.031 + 0.008 * o), 0.006, p[2] + 0.04],
        [p[0] + s * (0.027 + 0.03 * o), 0.0018, p[2] + 0.08 + 0.02 * o],
        [p[0] + s * (0.045 - 0.016 * o), 0.0018, p[2] + 0.118 + 0.02 * o],
        [p[0] + s * (0.03 + 0.012 * o), 0.0018, p[2] + 0.14 + 0.012 * o],
      ]),
      0.0016,
      5,
    );
  }
}
/** both of them, side by side. The middle of the pair is at 0, 0 */
export function boots(b: Builder) {
  for (const s of [1, -1]) {
    b.push()
      .t(s * 0.064, 0, s * 0.012)
      .ry(s * 0.07);
    boot(b, s);
    b.pop();
  }
}
