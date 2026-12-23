// Everything that stands, hangs and lies about in the loft.
import * as THREE from 'three';
import * as N from '../../kit/int';
import { Builder } from '../../gfx/builder';
import { cone, halo } from '../../gfx/fx';
import { glow, mat } from '../../gfx/materials';
import { C, clamp, damp, lerp, PI, rng, smooth, TAU, V } from '../../core/util';
import type { LightDef, World } from '../../core/world';
import { lantern } from '../../kit/signs';
import { F, HIGH, LAMP, LoftV, PIECE, RAFTERS, RIDGE, roofAt, ROUND, SHELF, SLOPE, Z } from './plan';
import { dress } from './dress';
import { lit, M } from './mats';
import { Nap } from './nap';
import { paperMat, stick, uv, WANTED } from './paper';
import { stood } from './days';
type B = Builder;
const TILT = PI / 2 - Math.atan(SLOPE);
/** draw something flat on the underside of the roof: `s` 1 is the side of Dez's table, -1 the side of the sofa. `x` how far from the middle, `off` how far below the boards. Up is towards the ridge */
export function onSlope(b: B, s: number, x: number, z: number, f: () => void, off = 0.135) {
  const n = [-s * Math.cos(TILT), -Math.sin(TILT)];
  b.push()
    .t(s * x + n[0] * off, F + roofAt(x) + n[1] * off, z)
    .ry((-s * PI) / 2)
    .rx(TILT);
  f();
  b.pop();
}
/** how many lines of June's list are done on which day */
export const CROSSED: Record<LoftV, number> = { mon: 5, tue: 7, night: 7, sat: 8, week: 9 };
const COVERS = ['#7a2f2a', '#2f4a5a', '#c9a24a', '#e0d4b4', '#3f5a40', '#6a3f5a', '#b8602f', '#33383c', '#8a7a5a', '#5a7a84', '#94482f', '#d8c49a'];
/** one book lying flat: `l` along z, `w` along x. Its pages show on the +x side */
function book(b: B, x: number, y: number, z: number, w: number, t: number, l: number, c: string, r: () => number) {
  b.use(M.paint(), c);
  b.box(x, y, z, w, t, l);
  if (r() < 0.55) {
    b.col('#e6dcc2');
    b.box(x + 0.002, y + t * 0.14, z, w, t * 0.72, l - 0.012);
  } else {
    b.col(C(c).lerp(C('#e8d8a8'), 0.55));
    b.box(x + 0.0015, y + t * 0.22, z - l * 0.2, w, t * 0.5, 0.012);
    b.box(x + 0.0015, y + t * 0.22, z + l * 0.24, w, t * 0.5, 0.012);
  }
}
/** a stair of things lying flat, `n` layers of `t`, each beginning one tread further on. Goes from z0 towards z1 */
function stair(
  b: B,
  x: number,
  z0: number,
  z1: number,
  n: number,
  t: number,
  o: { w?: number; seed?: number; cols?: string[]; lens?: [number, number]; from?: number; keep?: number } = {},
) {
  const r = rng(o.seed ?? 3),
    s = Math.sign(z1 - z0),
    tread = Math.abs(z1 - z0) / n,
    end = z1 + s * (o.keep ?? 0);
  for (let j = 0; j < n; j++) {
    if (o.from !== undefined && (j + 1) * t <= o.from + 1e-6) {
      /* a crate stands under the high end: only the part in front of it is books */
    }
    let z = z0 + s * tread * j;
    const cols = o.cols ?? COVERS;
    while (s * (end - z) > 0.01) {
      let l = r.r(...(o.lens ?? [0.15, 0.25]));
      if (s * (end - z) - l < 0.1) l = s * (end - z);
      book(b, x + r.r(-0.012, 0.012), j * t, z + (s * l) / 2, (o.w ?? 0.2) + r.r(-0.03, 0.03), t - 0.0008, l - 0.003, r.pick(cols), r);
      z += s * l;
    }
  }
}
/** a cardboard box somebody packed and somebody else never opened */
export function carton(b: B, x: number, y: number, z: number, yaw: number, w: number, h: number, d: number, label = '', open = false) {
  b.push().t(x, y, z).ry(yaw);
  b.use(M.card(), '#d8c0a0');
  b.box(0, 0, 0, w, h, d);
  b.use(M.paint(), '#b89a66');
  b.box(0, h * 0.0 + 0.001, 0, w + 0.002, h, 0.045);
  if (open) {
    b.use(M.dark(), '#1c1610');
    b.box(0, h + 0.0005, 0, w - 0.03, 0.001, d - 0.03);
    b.use(M.card(), '#d8c0a0');
    for (const s of [1, -1])
      b.quad([-w / 2, h, (s * d) / 2], [w / 2, h, (s * d) / 2], [w / 2, h + 0.09, s * (d / 2 + 0.1)], [-w / 2, h + 0.09, s * (d / 2 + 0.1)]);
    for (const s of [1, -1])
      b.quad([w / 2, h, (s * d) / 2], [-w / 2, h, (s * d) / 2], [-w / 2, h + 0.09, s * (d / 2 + 0.1)], [w / 2, h + 0.09, s * (d / 2 + 0.1)]);
  }
  if (label) stick(b, label, 0, h * 0.55, d / 2 + 0.002, Math.min(w * 0.82, 0.36));
  b.solid(0, 0, 0, w, h, d, { nocam: true });
  b.pop();
}
/** a wooden crate with slats */
export function slats(b: B, x: number, y: number, z: number, yaw: number, w: number, h: number, d: number, c = '#b08c5e') {
  b.push().t(x, y, z).ry(yaw);
  b.use(M.wood(), c);
  const n = Math.max(2, Math.round(h / 0.11));
  for (let i = 0; i < n; i++) {
    const yy = (i * h) / n,
      hh = h / n - 0.018;
    for (const s of [1, -1]) {
      b.box(0, yy, s * (d / 2 - 0.006), w, hh, 0.012);
      b.box(s * (w / 2 - 0.006), yy, 0, 0.012, hh, d - 0.024);
    }
  }
  b.col(C(c).multiplyScalar(0.8));
  for (const sx of [1, -1]) for (const sz of [1, -1]) b.box(sx * (w / 2 - 0.022), 0, sz * (d / 2 - 0.022), 0.02, h - 0.01, 0.02);
  b.box(0, 0.004, 0, w - 0.024, 0.01, d - 0.024);
  b.pop();
}
function suitcase(b: B, x: number, y: number, z: number, yaw: number, w: number, h: number, d: number, c: string) {
  b.push().t(x, y, z).ry(yaw);
  b.use(mat(null, { rough: 0.6, key: 'leather' }), c);
  b.box(0, 0, 0, w, h, d, { r: 0.03 });
  b.use(M.chrome(), '#b8a070');
  for (const s of [1, -1]) b.box(s * w * 0.3, h * 0.42, d / 2 + 0.002, 0.05, 0.05, 0.012);
  b.use(M.dark(), '#2a1a12');
  b.box(0, h * 0.5 - 0.004, 0, w + 0.003, 0.008, d + 0.003);
  b.tube(
    [
      [-0.07, h * 0.5, d / 2 + 0.004],
      [-0.05, h * 0.5, d / 2 + 0.035],
      [0.05, h * 0.5, d / 2 + 0.035],
      [0.07, h * 0.5, d / 2 + 0.004],
    ],
    0.008,
    6,
  );
  b.pop();
}
/** a glass jar with a lid, a label and something in it */
export function jar(b: B, x: number, y: number, z: number, yaw: number, label: string, fill: string | null, k = 0.6, s = 1, lid = '#b8a070') {
  b.push().t(x, y, z).ry(yaw).s(s);
  if (fill) {
    b.use(M.paint(), fill);
    b.cyl(0, 0.004, 0, 0.041, 0.041, 0.115 * k, 12);
  }
  b.use(M.chrome(), lid);
  b.cyl(0, 0.128, 0, 0.037, 0.037, 0.016, 14);
  if (label) stick(b, label, 0, 0.062, 0.0462, 0.068);
  b.use(M.glass(), '#d4e2dc');
  b.cast = false;
  b.lathe(
    0,
    0,
    0,
    [
      [0.04, 0],
      [0.045, 0.006],
      [0.045, 0.104],
      [0.036, 0.126],
    ],
    14,
  );
  b.cast = true;
  b.pop();
}
/** a hub cap on a nail, facing +z */
function hub(b: B, x: number, y: number, z: number, r0: number, k: number) {
  b.push()
    .t(x, y, z)
    .rx(PI / 2);
  b.use(M.chrome(), ['#c8c8c0', '#b8b4a8', '#a8a49a'][k % 3]);
  b.lathe(
    0,
    0,
    0,
    k % 3 === 0
      ? [
          [r0, 0],
          [r0 * 0.96, 0.016],
          [r0 * 0.7, 0.012],
          [r0 * 0.5, 0.034],
          [r0 * 0.2, 0.044],
          [0.001, 0.046],
        ]
      : k % 3 === 1
        ? [
            [r0, 0],
            [r0 * 0.9, 0.02],
            [r0 * 0.6, 0.022],
            [r0 * 0.34, 0.05],
            [0.001, 0.054],
          ]
        : [
            [r0, 0],
            [r0 * 0.97, 0.01],
            [r0 * 0.8, 0.03],
            [r0 * 0.3, 0.032],
            [r0 * 0.24, 0.05],
            [0.001, 0.05],
          ],
    22,
  );
  if (k % 2) {
    b.use(M.paint(), ['#7a2f28', '#2f4a6a'][(k >> 1) % 2]);
    b.lathe(
      0,
      0.0545,
      0,
      [
        [r0 * 0.2, 0],
        [0.001, 0.003],
      ],
      12,
    );
  }
  b.pop();
}
/** a braided rug: rings that got bigger every winter */
function braid(b: B, x: number, z: number, rx: number, rz: number, yaw: number, cols: string[]) {
  b.push().t(x, 0, z).ry(yaw);
  b.use(M.cloth());
  const n = cols.length;
  for (let i = 0; i < n; i++) {
    const a = i / n,
      e = (i + 1) / n;
    b.col(cols[i]);
    b.surf(
      36,
      2,
      (u, v) => {
        const q = u * TAU,
          k = lerp(a, e, v),
          y = 0.006 + 0.011 * Math.sin(v * PI) * (0.8 + 0.2 * Math.sin(u * 160));
        return [Math.sin(q) * rx * k, y, Math.cos(q) * rz * k];
      },
      { closed: true, flip: true, us: 10, vs: 0.3 },
    );
  }
  b.pop();
}
/** granny squares */
function afghan(b: B, f: (u: number, v: number) => number[], nu: number, nv: number, cols: string[]) {
  const r = rng(4);
  b.use(mat('fabric', { rough: 1, side: THREE.DoubleSide, key: 'afghan' }));
  for (let i = 0; i < nu; i++)
    for (let j = 0; j < nv; j++) {
      const c = [r.pick(cols), r.pick(cols), '#e4d8bc'],
        /* which way is up, for this square: the inner ones lie on the outer one, also where it hangs down */
        at = (a: number, e: number) => V(...(f((i + a) / nu, (j + e) / nv) as [number, number, number])),
        n = at(1, 0.5)
          .sub(at(0, 0.5))
          .cross(at(0.5, 1).sub(at(0.5, 0)))
          .normalize();
      if (n.x + n.y < 0) n.negate();
      for (let k = 0; k < 3; k++) {
        const q = 0.5 - (k === 0 ? 0.2 : k === 1 ? 0.42 : 0.5),
          g = (a: number, e: number) =>
            at(a, e)
              .addScaledVector(n, (2 - k) * 0.003)
              .toArray();
        b.col(c[k]);
        b.quad(g(q, 1 - q), g(1 - q, 1 - q), g(1 - q, q), g(q, q));
      }
    }
}
export interface Attic {
  /** the headlight lamp, the bulb on its string, June's little lamp, Dez's desk lamp. `bed` is Toby's flashlight, on `tue` only */
  lamps: Record<'head' | 'bulb' | 'june' | 'dez', LightDef> & { bed?: LightDef };
  /** where a paper lantern can hang: the point its string is tied to. On `week` something hangs there already */
  lanterns: THREE.Vector3[];
  drawer: { open(k?: number): void; k: number; g: THREE.Object3D; p: THREE.Vector3 };
  /** where Moose sleeps. `nap.now()` puts him there asleep, `nap.wake()` makes him lift his head */
  basket: { p: THREE.Vector3; yaw: number; nap: Nap };
  hum: THREE.Vector3;
}
export function attic(w: World, v: LoftV): Attic {
  const b = w.b,
    r = rng(1986),
    tue = v === 'tue',
    sat = v === 'sat',
    week = v === 'week',
    made = tue || week;
  // ---------- the line: what it stands on
  b.push().t(0, F, 0);
  stair(b, -3.23, 3.35, 1.15, 22, 0.045, { seed: 12, w: 0.22, keep: -0.0 });
  b.pop();
  w.phys.box(-3.23, 1.75, 0.3, 1.2, F, F + 0.7, 0, { nocam: true });
  N.couch(w, [-2.9, F, 0.2, PI / 2], 2.02, '#8a6a3c');
  b.push().t(0, F, 0);
  /* a crocheted blanket over the far end, and a cushion that used to be a seat. It goes over the back, down the back, over the seat and over the front:
     where it bends there is always a seam between two rows */
  const over = [
    [-3.09, 0.878],
    [-3.0, 0.838],
    [-2.995, 0.738],
    [-2.993, 0.638],
    [-2.982, 0.545],
    [-2.89, 0.518],
    [-2.79, 0.516],
    [-2.69, 0.518],
    [-2.6, 0.518],
    [-2.512, 0.513],
    [-2.479, 0.437],
    [-2.436, 0.35],
    [-2.431, 0.252],
  ];
  afghan(
    b,
    (u, k) => {
      const q = Math.min(k * 12, 11.9999),
        i = Math.floor(q),
        y = 0.003 * Math.sin(u * 9 + i);
      return [
        lerp(over[i][0], over[i + 1][0], q - i),
        lerp(over[i][1], over[i + 1][1], q - i) + y,
        lerp(-0.585, 0.02, u) + (i > 9 ? 0.012 * (q - 10) : 0),
      ];
    },
    6,
    12,
    ['#c8502c', '#d9a03a', '#3f7f7a', '#efe2c4', '#7a3f5a', '#5a7a3c'],
  );
  b.use(M.cloth(), '#a83a2c');
  b.push().t(-3.0, 0.52, 0.9).rx(-0.1).rz(0.35);
  b.box(0, 0, 0, 0.12, 0.36, 0.38, { r: 0.05 });
  b.pop();
  /* the shelf board along the back of the sofa, on three piles of whatever was the right height */
  for (const z of [-0.7, 0.15, 1.0]) {
    let y = 0.855;
    while (y < HIGH - 0.028 - 0.012) {
      const t = Math.min(HIGH - 0.026 - y, r.r(0.022, 0.04));
      book(b, -3.23, y, z, 0.17, t, 0.23, r.pick(COVERS), r);
      y += t;
    }
  }
  b.use(M.wood(), '#c09a68');
  b.box(-3.23, HIGH - 0.026, 0.1, 0.15, 0.026, 2.12, { r: 0.004 });
  /* the corner: a trunk and two suitcases that have been to Duluth */
  suitcase(b, -3.0, 0, -1.12, 0.06, 0.78, 0.4, 0.5, '#5a4030');
  suitcase(b, -3.02, 0.4, -1.1, -0.08, 0.66, 0.2, 0.44, '#7a4a34');
  suitcase(b, -2.98, 0.6, -1.12, 0.1, 0.6, 0.17, 0.42, '#3f5058');
  b.use(M.wood(), '#b08a58');
  for (const x of [-3.2, -2.82]) b.box(x, 0.77, -1.12, 0.09, 0.19, 0.4);
  b.box(-3.0, 0.96, -1.12, 0.64, 0.03, 0.56, { r: 0.004 });
  w.phys.box(-3.0, -1.12, 0.8, 0.52, F, F + 1.1, 0, { nocam: true });
  /* the skis: hickory, 1950s, one pole */
  for (const s of [1, -1]) {
    b.push().t(0, HIGH, -1.3 + s * 0.041);
    b.use(mat('wood', { rough: 0.42, bump: 0.3 }), '#b9793a');
    b.surf(
      2,
      26,
      (u, k) => {
        const x = lerp(-3.16, -0.74, k),
          q = clamp((x + 0.98) / 0.24),
          tip = q * q * 0.13,
          W = 0.072 * (q > 0.6 ? 1 - ((q - 0.6) / 0.4) ** 2 * 0.86 : 1) * (1 + 0.06 * Math.cos(k * 9));
        return [x, tip, (0.5 - u) * W];
      },
      { us: 0.05, vs: 1.6 },
    );
    b.col('#8a5a2a');
    b.surf(
      2,
      26,
      (u, k) => {
        const x = lerp(-3.16, -0.74, k),
          q = clamp((x + 0.98) / 0.24),
          tip = q * q * 0.13,
          W = 0.072 * (q > 0.6 ? 1 - ((q - 0.6) / 0.4) ** 2 * 0.86 : 1);
        return [x, tip - 0.014 - 0.012 * Math.sin(k * PI), (u - 0.5) * W];
      },
      { us: 0.05, vs: 1.6 },
    );
    for (const e of [1, -1])
      b.surf(
        1,
        26,
        (u, k) => {
          const x = lerp(-3.16, -0.74, k),
            q = clamp((x + 0.98) / 0.24),
            tip = q * q * 0.13,
            W = 0.036 * (q > 0.6 ? 1 - ((q - 0.6) / 0.4) ** 2 * 0.86 : 1);
          return [x, tip - (e > 0 ? u : 1 - u) * (0.014 + 0.012 * Math.sin(k * PI)), e * W];
        },
        { us: 0.02, vs: 1.6 },
      );
    b.use(M.paint(), '#a83226');
    b.box(-0.93, 0.004, 0, 0.012, 0.004, 0.07);
    b.pop();
  }
  /* the rope that keeps them from rolling, round the post */
  b.use(mat(null, { rough: 0.95, key: 'twine' }), '#b8a478');
  b.tube(
    Array.from({ length: 22 }, (_, i) => [-1.3 + Math.sin(i * 0.62) * 0.1, HIGH - 0.05 + 0.0025 * i, -1.42 + Math.cos(i * 0.62) * 0.15]),
    0.006,
    5,
    false,
  );
  /* the drum */
  b.push().t(-1.03, 0, -1.13);
  b.use(M.steel(), '#5f7f8c');
  b.lathe(
    0,
    0,
    0,
    [
      [0.285, 0],
      [0.292, 0.02],
      [0.285, 0.05],
      [0.285, 0.28],
      [0.297, 0.3],
      [0.285, 0.32],
      [0.285, 0.56],
      [0.297, 0.58],
      [0.285, 0.6],
      [0.285, 0.84],
      [0.293, 0.87],
      [0.285, 0.88],
      [0.27, 0.866],
      [0.001, 0.866],
    ],
    26,
  );
  b.push().ry(1.9);
  /* its label bends with it */
  const [u0, v0, u1, v1] = uv('fuel');
  b.use(paperMat());
  for (let i = 0; i < 8; i++) {
    const a = -0.8 + i * 0.2,
      e = a + 0.2,
      p = (q: number, y: number) => [Math.sin(q) * 0.2885, y, Math.cos(q) * 0.2885],
      U = (k: number) => lerp(u0, u1, k / 8);
    b.quad(p(a, 0.35), p(e, 0.35), p(e, 0.53), p(a, 0.53), [U(i), v0, U(i + 1), v0, U(i + 1), v1, U(i), v1]);
  }
  b.pop();
  b.use(M.wood(), '#a88454');
  for (const z of [-0.17, 0.14]) b.box(0, 0.88, z, 0.6, 0.08, 0.09);
  b.box(0.0, 0.96, -0.05, 0.66, 0.03, 0.56, { r: 0.004 });
  b.pop();
  w.phys.cyl(-1.03, -1.13, 0.31, F, F + 1.1, { nocam: true });
  /* the hockey stick, with a stair on it that he cut out of paint stirrers */
  const st = { x: -0.85, z0: -0.9, z1: 0.3, y0: HIGH, k: 0.9 / 1.2 };
  const under = (z: number) => HIGH - st.k * (z - st.z0) - 0.087;
  b.use(mat('wood', { rough: 0.5, bump: 0.3 }), '#d0a868');
  b.push().t(st.x, under(-0.88), -0.88).rx(Math.atan(st.k));
  const Ls = Math.hypot(1.15, 1.15 * st.k);
  b.box(0, -0.03, Ls / 2, 0.021, 0.03, Ls);
  b.use(M.cloth(), '#e8e2d2');
  b.box(0, -0.0312, Ls - 0.2, 0.0235, 0.0325, 0.36);
  b.use(M.paint(), '#2f5a4a');
  b.box(0, -0.0305, 0.55, 0.0222, 0.0312, 0.18);
  b.pop();
  b.use(M.cloth(), '#26221e');
  b.push()
    .t(st.x - 0.14, 0.004, 0.285)
    .rz(0.02);
  b.box(0, 0, 0, 0.3, 0.075, 0.014, { r: 0.005 });
  b.pop();
  for (let k = 0; k < 12; k++) {
    const z = st.z0 + 0.1 * k,
      y = HIGH - 0.075 * (k + 1);
    b.use(M.wood(), k % 3 ? '#d8bc88' : '#c8a46c');
    b.push()
      .t(st.x, 0, 0)
      .ry(-PI / 2);
    /* local x is z in the level */
    b.prism(
      [
        [z + 0.002, y - 0.012],
        [z + 0.098, y - 0.084],
        [z + 0.098, y - 0.012],
      ],
      -0.0105,
      0.0105,
    );
    b.pop();
    b.box(st.x, y - 0.012, z + 0.05, 0.052, 0.012, 0.096, { r: 0.002 });
  }
  /* the end: a stair of cassette boxes and cigar boxes up to the shelf */
  stair(b, 1.7, 2.95, 3.86, 9, 0.05, {
    seed: 31,
    w: 0.15,
    cols: ['#d8cdb0', '#a83226', '#2f3a44', '#c89a3c', '#5a7a84', '#7a4a34', '#e6dcc2'],
    lens: [0.1, 0.2],
  });
  b.use(M.wood(), '#b08c5c');
  b.box(1.62, SHELF - 0.03, 4.12, 1.47, 0.03, 0.52, { r: 0.004 });
  for (const x of [1.02, 2.28]) b.box(x, 0, 4.14, 0.04, SHELF - 0.03, 0.44);
  b.col('#9a7a50');
  b.box(1.65, 0.16, 4.16, 1.22, 0.02, 0.4);
  w.phys.box(1.62, 4.12, 1.47, 0.52, F, F + 0.6, 0, { nocam: true });
  w.phys.box(1.7, 3.4, 0.2, 0.9, F, F + 0.6, 0, { nocam: true });
  /* what is on the lower board: games with a piece missing each, a skate, a roll of wire */
  {
    for (const [bw, bh, c] of [
      [0.3, 0.05, '#a83226'],
      [0.28, 0.045, '#2f5a6a'],
      [0.26, 0.06, '#c89a3c'],
    ] as [number, number, string][]) {
      b.use(M.paint(), c);
      b.box(1.3, 0.18 + (c === '#a83226' ? 0 : c === '#2f5a6a' ? 0.051 : 0.097), 4.14, bw, bh, 0.24, { r: 0.004 });
    }
    b.use(mat(null, { rough: 0.35, metal: 0.8, key: 'copper' }), '#b8683c');
    b.push()
      .t(1.72, 0.25, 4.12)
      .rx(PI / 2);
    b.lathe(
      0,
      -0.03,
      0,
      [
        [0.03, 0],
        [0.07, 0],
        [0.074, 0.03],
        [0.07, 0.06],
        [0.03, 0.06],
      ],
      16,
    );
    b.pop();
  }
  /* the hook with the bell, and the coffee can that waits for the last piece */
  b.use(M.dark(), '#2a2826');
  b.tube(
    [
      [0.8, SHELF + 0.27, 4.4],
      [0.8, SHELF + 0.29, 4.3],
      [0.8, SHELF + 0.27, 4.18],
      [0.8, SHELF + 0.2, 4.14],
      [0.8, SHELF + 0.155, 4.15],
    ],
    0.006,
    6,
  );
  b.use(M.steel(), '#a83a2c');
  b.lathe(
    0.8,
    0,
    4.13,
    [
      [0.064, 0],
      [0.064, 0.15],
      [0.067, 0.153],
      [0.06, 0.153],
      [0.06, 0.01],
      [0.001, 0.01],
    ],
    18,
  );
  /* crossing one: a bridge with a rail on each side */
  {
    const hw = 0.43;
    b.use(M.wood(), '#b8945f');
    for (const z of [0.575, 0.825]) b.box(0, 0.168, z, 2 * hw - 0.01, 0.024, 0.235, { r: 0.004 });
    b.col('#96764a');
    for (const s of [1, -1]) {
      b.box(0, 0.0, 0.7 + s * 0.35, 2 * hw - 0.03, 0.094, 0.19, { r: 0.006 });
      b.box(0, 0.094, 0.7 + s * 0.235, 2 * hw - 0.07, 0.074, 0.04);
      for (const x of [1, -1]) b.box(x * hw, 0, 0.7 + s * 0.42, 0.03, 0.62, 0.03, { r: 0.004 });
    }
    b.use(mat(null, { rough: 0.95, key: 'twine' }), '#c8b484');
    for (const x of [1, -1])
      for (const y of [0.58, 0.36])
        b.tube(
          [0, 1, 2, 3, 4].map((i) => [x * hw, y - 0.05 * Math.sin((i / 4) * PI), 0.28 + i * 0.21]),
          0.005,
          5,
          false,
        );
    w.phys.box(0, 0.7, 2 * hw, 0.52, F + 0.1, F + 0.192);
    for (const s of [1, -1]) {
      w.phys.box(0, 0.7 + s * 0.35, 2 * hw, 0.19, F, F + 0.094);
      w.phys.box(s * (hw + 0.01), 0.7, 0.05, 0.92, F, F + 0.8, 0, { nocam: true });
    }
    /* its sign, for traffic from both sides */
    b.use(M.wood(), '#8a6a42');
    b.box(hw, 0.6, 0.28, 0.03, 0.34, 0.03);
    b.push()
      .t(hw - 0.095, 0.84, 0.262)
      .ry(PI);
    stick(b, 'crossing', 0, 0, 0.004, 0.27, 0.03);
    b.pop();
    b.use(M.wood(), '#a8824e');
    b.box(hw - 0.095, 0.757, 0.27, 0.275, 0.168, 0.012);
    stick(b, 'crossing', hw - 0.095, 0.84, 0.2775, 0.27, -0.02);
  }
  /* crossing two: an upside-down crate with a hole at each end. It is a tunnel */
  {
    b.use(M.paint(), '#a85a34');
    b.box(1.7, 0.168, 2.5, 0.58, 0.022, 0.74, { r: 0.004 });
    for (const s of [1, -1]) {
      b.box(1.7 + s * 0.275, 0, 2.5, 0.02, 0.17, 0.72);
      for (const q of [1, -1]) b.box(1.7 + q * 0.165, 0, 2.5 + s * 0.35, 0.2, 0.17, 0.02);
      b.box(1.7, 0.115, 2.5 + s * 0.35, 0.14, 0.055, 0.02);
    }
    b.push()
      .t(1.7, 0.191, 2.5)
      .ry(-PI / 2)
      .rx(-PI / 2);
    stick(b, 'tag2', 0, 0.02, 0.0005, 0.3);
    b.pop();
    w.phys.box(1.7, 2.5, 0.58, 0.74, F + 0.1, F + 0.19);
  }
  // ---------- the lamp the line goes round: a headlight, a spring, a brake drum
  const heads: THREE.Mesh[] = [];
  let head: LightDef;
  {
    b.use(M.rust(), '#c8a890');
    b.lathe(
      LAMP.x,
      0,
      LAMP.z,
      [
        [0.17, 0],
        [0.172, 0.035],
        [0.15, 0.05],
        [0.15, 0.075],
        [0.06, 0.08],
        [0.001, 0.08],
      ],
      24,
    );
    b.use(M.dark(), '#3a3834');
    b.tube(
      Array.from({ length: 70 }, (_, i) => [LAMP.x + Math.sin(i * 0.52) * 0.05, 0.08 + i * 0.0051, LAMP.z + Math.cos(i * 0.52) * 0.05]),
      0.0085,
      6,
      false,
    );
    const aim = V(-0.42, 0.86, 0.28).normalize(),
      q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), aim),
      hp = V(LAMP.x, 0.5, LAMP.z);
    b.push();
    b.M.multiply(new THREE.Matrix4().compose(hp, q, V(1, 1, 1)));
    b.use(M.chrome(), '#d0ccc0');
    b.lathe(
      0,
      -0.075,
      0,
      [
        [0.012, 0],
        [0.05, 0.012],
        [0.082, 0.05],
        [0.094, 0.1],
        [0.1, 0.112],
        [0.1, 0.122],
        [0.09, 0.124],
      ],
      26,
    );
    b.pop();
    const lens = new Builder();
    lens.push().t(0, F, 0);
    lens.M.multiply(new THREE.Matrix4().compose(hp, q, V(1, 1, 1)));
    lens.use(glow('#ffdca0', 5));
    lens.lathe(
      0,
      0.045,
      0,
      [
        [0.09, 0],
        [0.07, 0.012],
        [0.04, 0.02],
        [0.001, 0.022],
      ],
      24,
    );
    lens.pop();
    lens.build(w.scene).traverse((m: any) => m.isMesh && heads.push(m));
    const hw = V(hp.x, F + hp.y, hp.z).addScaledVector(aim, 0.07),
      hl = halo('#ffcf8a', 0.75, 0.6),
      beam = cone('#ffce8c', 0.95, 2.2, 0.34, 0.09);
    hl.position.copy(hw);
    w.scene.add(hl);
    beam.position.copy(hw);
    beam.quaternion.setFromUnitVectors(V(0, -1, 0), aim);
    w.scene.add(beam);
    head = w.light(0, 0, 0, '#ffc27a', 13, 8, { mesh: heads, halo: hl, cone: beam, tag: 'loft', pri: 1.5 });
    head.p.copy(hw).addScaledVector(aim, 0.42);
    /* its cable, and a switch the size of a sandwich */
    b.use(M.dark(), '#1a1816');
    b.tube(
      [
        [LAMP.x + 0.15, 0.02, LAMP.z - 0.06],
        [2.36, 0.006, 1.0],
        [2.8, 0.006, 0.78],
        [3.3, 0.006, 1.1],
        [4.1, 0.006, 0.9],
        [4.74, 0.01, 1.0],
        [4.77, 0.3, 1.0],
      ],
      0.006,
      5,
      false,
    );
    b.box(2.72, 0, 0.8, 0.1, 0.03, 0.06, { r: 0.008 });
    b.use(M.paint(), '#a83226');
    b.box(2.72, 0.03, 0.8, 0.04, 0.012, 0.03, { r: 0.004 });
  }
  // ---------- the armchair that lost its legs
  b.push().t(-1.45, 0, 2.5).ry(1.15);
  {
    b.use(mat('floral', { rough: 1, bump: 0.6 }), '#b9b890');
    b.box(0, 0, -0.02, 0.86, 0.14, 0.78, { r: 0.03 });
    b.box(0, 0.12, 0.05, 0.56, 0.16, 0.62, { r: 0.06 });
    b.push().t(0, 0.16, -0.33).rx(-0.16);
    b.box(0, 0, 0, 0.74, 0.72, 0.17, { r: 0.07 });
    for (const s of [1, -1]) {
      b.push()
        .t(s * 0.36, 0.3, 0.1)
        .ry(-s * 0.25);
      b.box(0, 0, 0, 0.1, 0.4, 0.26, { r: 0.045 });
      b.pop();
    }
    b.pop();
    for (const s of [1, -1]) b.box(s * 0.36, 0.08, 0.0, 0.17, 0.36, 0.68, { r: 0.07 });
    /* patches: one denim, one that was a mitten */
    b.use(M.cloth(), '#4a6a8a');
    b.push().t(0.36, 0.443, 0.18).ry(0.2);
    b.box(0, 0, 0, 0.12, 0.006, 0.13, { r: 0.002 });
    b.pop();
    b.use(M.cloth(), '#b8402e');
    b.box(-0.15, 0.282, 0.12, 0.13, 0.005, 0.11, { r: 0.002 });
  }
  b.pop();
  w.phys.box(-1.45, 2.5, 0.84, 0.76, F, F + 0.7, 1.15, { nocam: true });
  braid(b, -0.28, 2.72, 0.86, 0.6, 0.15, ['#3f5a6a', '#d8c8a0', '#a83a2c', '#4a5a3c', '#d9a03a', '#6a3f4a', '#3a4450', '#c8b48c', '#8a4a34']);
  /* the spool table: paint, brushes, a cigar box of spare pieces, half a sandwich */
  b.push().t(-2.02, 0, 1.78);
  b.use(M.wood(), '#a5835a');
  b.cyl(0, 0.38, 0, 0.35, 0.35, 0.04, 26);
  b.cyl(0, 0.0, 0, 0.35, 0.35, 0.04, 26);
  b.cyl(0, 0.04, 0, 0.13, 0.13, 0.34, 14);
  b.col('#6a5238');
  for (let i = 0; i < 6; i++) {
    b.push().ry(i * 1.047);
    b.box(0, 0.4205, 0.02 + 0.15, 0.004, 0.0008, 0.3);
    b.pop();
  }
  if (!tue && !sat) {
    for (const [x, z, c] of [
      [-0.18, 0.12, '#b8402e'],
      [-0.1, 0.2, '#e0b13c'],
      [-0.22, 0.0, '#3f7f8c'],
    ] as [number, number, string][]) {
      b.use(M.steel(), '#b8b4a8');
      b.cyl(x, 0.42, z, 0.032, 0.032, 0.06, 14);
      b.use(M.paint(), c);
      b.cyl(x, 0.4805, z, 0.029, 0.029, 0.001, 12);
      b.push()
        .t(x + 0.03, 0.45, z)
        .rz(0.18);
      b.box(0, 0, 0, 0.012, 0.03, 0.0335);
      b.pop();
    }
  }
  b.use(M.wood(), '#c8a878');
  b.bar(-0.05, 0.425, 0.05, 0.12, 0.43, 0.16, 0.004, 5);
  b.use(mat('kraft', { rough: 1 }), '#e8c890');
  b.push().t(0.12, 0.42, -0.1).ry(0.4);
  b.box(0, 0, 0, 0.24, 0.012, 0.18);
  for (const s of [1, -1]) {
    b.box(0, 0, s * 0.088, 0.24, 0.05, 0.005);
    b.box(s * 0.118, 0, 0, 0.005, 0.05, 0.18);
  }
  b.use(M.paint());
  for (let i = 0; i < 16; i++) {
    b.col(['#efe6d0', '#1c1a18', '#b8402e', '#4a8a68', '#c9a878'][i % 5]);
    b.push()
      .t(r.r(-0.08, 0.08), 0.014 + (i % 3) * 0.012, r.r(-0.055, 0.055))
      .ry(r.r(0, 6));
    b.box(0, 0, 0, PIECE.w, PIECE.d, PIECE.h);
    b.pop();
  }
  b.pop();
  if (!tue && !sat) {
    b.use(M.paint(), '#e8e0c8');
    b.box(0.05, 0.421, 0.2, 0.13, 0.002, 0.13);
    b.use(M.cloth(), '#c08a4a');
    b.box(0.04, 0.423, 0.2, 0.06, 0.03, 0.09, { r: 0.012 });
  }
  b.pop();
  w.phys.cyl(-2.02, 1.78, 0.33, F, F + 0.5, { nocam: true });
  // ---------- Toby's corner: things in jars, on two boards under the shelf
  b.use(M.wood(), '#a07c50');
  for (const y of [0.3, 0.6]) b.box(-3.05, y, Z - 0.1, 2.5, 0.022, 0.18, { r: 0.003 });
  for (const x of [-4.2, -3.05, -1.9]) b.box(x, 0, Z - 0.1, 0.03, 0.62, 0.17);
  const J: [number, number, string, string | null, number, number][] = [
    [-1.98, 0.62, 'jar0', '#9ab4b8', 0.8, 1],
    [-2.12, 0.62, 'jar1', '#4a3220', 0.7, 0.92],
    [-2.27, 0.62, 'jar2', '#e8dcc0', 0.08, 0.8],
    [-2.43, 0.62, 'jar3', null, 0, 1.15],
    [-2.78, 0.62, 'jar5', '#c8a43c', 0.12, 0.9],
    [-2.92, 0.62, 'jar6', '#b98a54', 0.55, 0.95],
    [-2.05, 0.32, 'jar7', '#a89a70', 0.35, 1],
    [-2.2, 0.32, 'jar8', '#c8d8dc', 0.6, 1.05],
    [-2.4, 0.32, 'jar9', '#8a8478', 0.8, 1.2],
    [-2.58, 0.32, 'jar10', '#7a7468', 0.5, 0.9],
  ];
  for (const [x, y, l, f, k, s] of J) jar(b, x, y, Z - 0.11, PI + r.r(-0.3, 0.3), l, f, k, s);
  /* the one that hums */
  const hum = V(-2.6, F + 0.62, Z - 0.12);
  jar(b, hum.x, 0.62, hum.z, PI + 0.1, 'jar4', v === 'mon' || tue ? '#5a8488' : '#7a9ca4', 0.78, 1.35, '#8a8474');
  /* more of what he keeps: a wasps' nest, pine cones in a row by size, a traffic cone, one ice skate */
  b.use(M.card(), '#b8b0a0');
  b.lathe(
    -3.25,
    0.62,
    Z - 0.12,
    [
      [0.02, 0],
      [0.06, 0.03],
      [0.085, 0.08],
      [0.08, 0.13],
      [0.04, 0.17],
      [0.001, 0.18],
    ],
    14,
  );
  for (let i = 0; i < 7; i++) {
    const s = 0.5 + i * 0.12;
    b.use(M.wood(), '#6a4a2e');
    b.lathe(
      -3.42 - i * 0.085,
      0.622,
      Z - 0.1,
      [
        [0.012 * s, 0],
        [0.032 * s, 0.015 * s],
        [0.035 * s, 0.035 * s],
        [0.022 * s, 0.075 * s],
        [0.001, 0.1 * s],
      ],
      8,
    );
  }
  b.use(M.paint(), '#c8602c');
  b.lathe(
    -4.05,
    0.001,
    Z - 0.55,
    [
      [0.13, 0],
      [0.13, 0.02],
      [0.09, 0.02],
      [0.02, 0.36],
      [0.001, 0.36],
    ],
    16,
  );
  b.col('#efe6cf');
  b.lathe(
    -4.05,
    0.17,
    Z - 0.55,
    [
      [0.0615, 0],
      [0.043, 0.09],
    ],
    16,
  );
  /* his notice: one missing */
  b.push()
    .t(-0.98, 0, 3.86)
    .ry(PI - 0.35)
    .rx(-0.3);
  stick(b, 'donot', 0, 0.06, 0, 0.2);
  b.pop();
  b.push()
    .t(-0.98, 0, 3.87)
    .ry(PI - 0.35)
    .rx(-0.3);
  b.use(M.card(), '#e8d8b8');
  b.box(0, 0, -0.006, 0.2, 0.12, 0.004);
  b.pop();
  if (tue) {
    /* and June's, for when he is not here to say it: a broom in a paint can, right behind the first piece and in nobody's way */
    b.pop();
    b.push()
      .t(-0.64, F, 4.05)
      .ry(PI - 0.12);
    b.use(M.steel(), '#a8a498');
    b.cyl(0, 0, 0, 0.09, 0.09, 0.19, 18);
    b.use(M.paint(), '#c8662c');
    b.cyl(0, 0.004, 0, 0.0915, 0.0915, 0.09, 18, { cap: false });
    b.use(M.concrete(), '#c8b89a');
    b.cyl(0, 0.186, 0, 0.084, 0.084, 0.006, 14);
    b.use(M.wood(), '#c89a5a');
    b.bar(0, 0.05, 0, 0.03, 1.16, -0.02, 0.012, 7);
    b.use(M.card(), '#e0c8a0');
    b.push().t(0.02, 0.86, 0.004).rz(-0.05).rx(-0.06);
    b.box(0, -0.15, 0, 0.46, 0.31, 0.005);
    b.push().t(0, 0, 0.0058);
    stick(b, 'nobody', 0, 0, 0, 0.44);
    b.pop();
    b.pop();
    b.pop();
    b.push().t(0, F, 0);
    w.phys.cyl(-0.64, 4.05, 0.1, F, F + 1.1, { nocam: true });
  }
  // ---------- June's corner: a door on two crates, and quiet
  slats(b, 3.9, 0, 2.3, 0, 0.6, 0.38, 0.34, '#9a7a52');
  slats(b, 3.9, 0, 3.5, 0, 0.6, 0.38, 0.34, '#a88a5c');
  b.use(M.paint(), '#c9bfa0');
  b.box(3.9, 0.38, 2.9, 0.74, 0.036, 1.86, { r: 0.004 });
  b.col('#b8ae90');
  for (const z of [2.45, 3.35]) b.box(3.9, 0.4165, z, 0.5, 0.004, 0.66, { r: 0.002 });
  b.use(M.chrome(), '#b8a070');
  b.sphere(3.62, 0.44, 2.92, 0.028, 0.028, 0.028, 10, 7);
  w.phys.box(3.95, 2.9, 0.8, 1.9, F, F + 0.6, 0, { nocam: true });
  /* the big recorder: silver, second hand, two needles */
  b.push()
    .t(4.03, 0.418, 2.72)
    .ry(-PI / 2 - 0.08);
  b.use(mat(null, { rough: 0.35, metal: 0.55, key: 'deckface' }), '#b4b2a8');
  b.box(0, 0, 0, 0.44, 0.15, 0.26, { r: 0.006 });
  b.use(M.dark(), '#191715');
  b.box(-0.1, 0.03, 0.1305, 0.17, 0.09, 0.004);
  b.box(0, -0.0, 0, 0.42, 0.012, 0.25);
  b.use(M.shine(), lit('#f0c070', v === 'mon' || week ? 0.9 : 0.08));
  for (const x of [0.06, 0.15]) b.box(x, 0.075, 0.1305, 0.07, 0.045, 0.003);
  b.use(M.dark(), '#201812');
  for (const x of [0.06, 0.15]) {
    b.push().t(x, 0.078, 0.1325).rz(0.5);
    b.box(0, 0, 0, 0.0016, 0.036, 0.001);
    b.pop();
  }
  for (let i = 0; i < 6; i++) {
    b.use(M.chrome(), '#d8d4c8');
    b.box(0.02 + i * 0.03, 0.028, 0.134, 0.024, 0.022, 0.012, { r: 0.002 });
  }
  b.pop();
  /* headphones, splicing tape, a mug with pencils in it, the microphone in a sock */
  b.push().t(3.82, 0.42, 3.2).ry(0.6);
  b.use(M.dark(), '#24211e');
  b.tube(
    Array.from({ length: 13 }, (_, i) => [Math.cos((i / 12) * PI) * 0.085, 0.05 + 0.004 * i * (i < 7 ? 1 : 0), Math.sin((i / 12) * PI) * 0.1]),
    0.007,
    6,
  );
  for (const s of [1, -1]) {
    b.push()
      .t(s * 0.088, 0.036, -0.01)
      .rz(PI / 2);
    b.cyl(0, -0.014, 0, 0.036, 0.036, 0.028, 16);
    b.pop();
  }
  b.pop();
  b.use(mat(null, { rough: 0.25, key: 'china' }), '#c8d4cc');
  b.cyl(4.12, 0.418, 3.12, 0.036, 0.04, 0.09, 14);
  for (let i = 0; i < 5; i++) {
    b.use(M.paint(), ['#d9a03a', '#a83226', '#2f5a6a', '#e0c060', '#3a3a3a'][i]);
    b.bar(4.12, 0.45, 3.12, 4.12 + Math.sin(i * 1.3) * 0.045, 0.59 + 0.012 * i, 3.12 + Math.cos(i * 1.3) * 0.045, 0.0035, 5);
  }
  /* the shoe box: White, 7 1/2 */
  b.push()
    .t(3.78, 0.418, 2.28)
    .ry(-PI / 2 + 0.22);
  b.use(M.card(), '#e8e0cc');
  b.box(0, 0, 0, 0.2, 0.01, 0.32);
  for (const s of [1, -1]) {
    b.box(0, 0, s * 0.158, 0.2, 0.115, 0.004);
    b.box(s * 0.098, 0, 0, 0.004, 0.115, 0.32);
  }
  stick(b, 'shoe', 0, 0.056, 0.1612, 0.196);
  for (let i = 0; i < 17; i++) {
    b.use(M.paint(), ['#26221f', '#d8d0bc', '#a83226', '#3a4a54', '#c89a3c'][(i * 7) % 5]);
    b.push()
      .t(0, 0.012, -0.145 + i * 0.0175)
      .rx(-0.12);
    b.box(0.0, 0, 0, 0.108, 0.07, 0.0145);
    b.use(M.paint(), '#efe8d4');
    b.box(0.0, 0.0705, 0, 0.09, 0.0006, 0.0115);
    b.pop();
  }
  b.pop();
  /* its lid leans on the wall */
  b.use(M.card(), '#e8e0cc');
  b.push().t(4.24, 0.42, 2.2).rz(-0.25);
  b.box(0, 0, 0, 0.02, 0.2, 0.33);
  b.pop();
  b.pop();
  /* egg boxes on the slope, so that the roof keeps its opinions to itself */
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 2; j++)
      onSlope(
        b,
        1,
        3.72 + j * 0.31,
        2.0 + i * 0.44,
        () => {
          b.use(M.card(), ['#c8c8c0', '#d8b8b0', '#b8c4b0'][(i + j * 2) % 3]);
          b.box(0, -0.15, 0, 0.42, 0.3, 0.004);
          for (let p = 0; p < 6; p++)
            for (let q = 0; q < 4; q++) {
              const x = -0.175 + p * 0.07,
                y = -0.108 + q * 0.072,
                R = 0.033,
                e = 0.012,
                h = 0.038;
              for (const [c, k] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) b.quad([x + (c + k) * R, y + (k - c) * R, 0.004], [x + (c - k) * R, y + (k + c) * R, 0.004], [x + (c - k) * e, y + (k + c) * e, h], [x + (c + k) * e, y + (k - c) * e, h]); // prettier-ignore
              b.quad([x - e, y - e, h], [x + e, y - e, h], [x + e, y + e, h], [x - e, y + e, h]);
            }
        },
        0.14,
      );
  /* the list, at the height of her nose. Whatever she has got is crossed out */
  onSlope(b, 1, 3.3, 3.2, () => {
    stick(b, 'want', 0, 0, 0, 0.34, 0.02);
    b.rz(0.02);
    b.use(M.dark(), '#22314e');
    for (let i = 0; i < CROSSED[v]; i++) {
      const L = (WANTED[i].length * 8.4 + 14) * (0.34 / 260),
        x = -0.17 + 38 * (0.34 / 260);
      b.push().t(x + L / 2, (330 / 2 - 66 - i * 26) * (0.34 / 260), 0.0015).rz(0.02 * Math.sin(i * 2.7)); // prettier-ignore
      b.box(0, -0.0012, 0, L, 0.0024, 0.0006);
      b.pop();
    }
  });
  b.push().t(0, F, 0);
  /* where she sits: an inner tube with a cushion in it */
  b.use(M.rubber(), '#26241f');
  b.push().t(3.12, 0, 2.9);
  b.surf(
    24,
    10,
    (u, k) => {
      const a = u * TAU,
        q = k * TAU,
        R = 0.24 + Math.cos(q) * 0.1;
      return [Math.sin(a) * R, 0.1 + Math.sin(q) * 0.1, Math.cos(a) * R];
    },
    { closed: true },
  );
  b.use(M.cloth(), '#c87a3a');
  b.sphere(0, 0.14, 0, 0.22, 0.075, 0.22, 18, 8);
  b.pop();
  /* posters: the band that never came, the contest that does */
  b.push()
    .t(3.02, 0.86, Z - 0.012)
    .ry(PI);
  stick(b, 'band', 0, 0, 0, 0.4, 0.015);
  b.pop();
  b.push()
    .t(3.52, 0.72, Z - 0.012)
    .ry(PI);
  stick(b, 'contest', 0, 0, 0, 0.21, -0.03);
  /* June changes the card every morning. On Tuesday nobody thought of it */
  stick(b, 'in' + { mon: 10, tue: 10, night: 10, sat: 6, week: 0 }[v], 0.045, -0.128, 0.002, 0.1, 0.05);
  b.pop();
  // ---------- Dez's corner: a drafting table made of a door, maps on the rafters
  b.use(M.steel(), '#6a746a');
  for (const z of [-3.1, -1.9]) {
    b.box(3.58, 0, z, 0.56, 0.68, 0.4, { r: 0.006 });
    b.col('#7c8678');
    for (const y of [0.06, 0.38]) b.box(3.292, y, z, 0.012, 0.27, 0.34, { r: 0.003 });
    b.use(M.chrome(), '#a8a89c');
    for (const y of [0.25, 0.57]) b.box(3.28, y, z, 0.02, 0.014, 0.1);
    b.use(M.steel(), '#6a746a');
  }
  b.use(M.wood(), '#c2a070');
  b.box(3.56, 0.68, -2.5, 0.82, 0.035, 1.78, { r: 0.004 });
  w.phys.box(3.6, -2.5, 0.86, 1.8, F, F + 0.72, 0, { nocam: true });
  b.push()
    .t(3.5, 0.7165, -2.62)
    .ry(-PI / 2 + 0.05)
    .rx(-PI / 2);
  stick(b, 'drains', 0, 0, 0, 0.52);
  b.pop();
  N.paper(b, 3.42, 0.717, -2.12, 1.3, 0.21, 0.28);
  N.paper(b, 3.7, 0.7175, -2.2, 1.75, 0.21, 0.28, '#dfe6e2');
  /* set square, ruler, compass, label maker, a tin of sharp pencils in order of length */
  b.use(M.wood(), '#d8bc80');
  b.push().t(3.34, 0.719, -2.6).ry(1.45);
  b.box(0, 0, 0, 0.46, 0.003, 0.03);
  b.pop();
  b.use(mat(null, { rough: 0.35, key: 'bake' }), '#3a6a94');
  b.push().t(3.52, 0.717, -1.86).ry(-1.2);
  b.box(0, 0, 0, 0.06, 0.045, 0.16, { r: 0.012 });
  b.cyl(0, 0.045, 0.045, 0.042, 0.042, 0.018, 18);
  b.use(M.paint(), '#e8e0cc');
  b.cyl(0, 0.0635, 0.045, 0.03, 0.03, 0.001, 16);
  b.pop();
  b.use(M.steel(), '#b8a878');
  b.cyl(3.82, 0.716, -1.92, 0.038, 0.038, 0.1, 14);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    b.use(M.paint(), i % 2 ? '#d9a03a' : '#c8902c');
    b.bar(
      3.82 + Math.sin(a) * 0.02,
      0.73,
      -1.92 + Math.cos(a) * 0.02,
      3.82 + Math.sin(a) * 0.028,
      0.84 + i * 0.012,
      -1.92 + Math.cos(a) * 0.028,
      0.0036,
      5,
    );
  }
  b.use(M.dark(), '#1c1a18');
  b.push()
    .t(3.78, 0.716, -2.98)
    .ry(-PI / 2 + 0.3);
  b.box(0, 0, 0, 0.26, 0.05, 0.19, { r: 0.012 });
  b.use(M.paint(), '#c8c0ac');
  b.box(0, 0.05, -0.05, 0.2, 0.012, 0.06, { r: 0.004 });
  b.pop();
  /* pulled out, for whoever wants to see what he is doing. (This frame already stands on the loft's floor) */
  N.stool(w, [2.94, 0, -2.74, 0], 0.46);
  /* the big walkie at home: it has a handle, a lamp that means yes, and a coat hanger for an aerial */
  b.push()
    .t(3.76, 0.716, -3.2)
    .ry(-PI / 2 + 0.25);
  b.use(M.steel(), '#5a6a58');
  b.box(0, 0, 0, 0.27, 0.12, 0.17, { r: 0.008 });
  b.use(M.dark(), '#1c1b1a');
  b.box(-0.055, 0.02, 0.086, 0.12, 0.08, 0.004);
  for (const [x, q] of [
    [0.045, 0.014],
    [0.095, 0.018],
  ]) {
    b.push()
      .t(x, 0.055, 0.086)
      .rx(PI / 2);
    b.cyl(0, 0, 0, q, q * 0.9, 0.016, 12);
    b.pop();
  }
  b.use(M.chrome(), '#b8b4a8');
  b.tube(
    [
      [-0.09, 0.12, 0],
      [-0.08, 0.155, 0],
      [0.08, 0.155, 0],
      [0.09, 0.12, 0],
    ],
    0.006,
    5,
  );
  b.tube(
    [
      [0.11, 0.12, -0.06],
      [0.115, 0.44, -0.08],
      [0.06, 0.52, -0.08],
      [0.12, 0.6, -0.09],
      [0.175, 0.52, -0.09],
      [0.12, 0.45, -0.08],
    ],
    0.0028,
    4,
    false,
  );
  b.use(M.shine(), lit('#7ae08a', v === 'night' ? 0.5 : 1.6));
  b.sphere(0.07, 0.098, 0.086, 0.0042, 0.0042, 0.0042, 7, 5);
  b.push().t(-0.055, 0.108, 0.0885);
  stick(b, 'tag9', 0, 0, 0, 0.055);
  b.pop();
  /* its microphone lies in front of it, on a curly cord */
  b.use(M.dark(), '#262422');
  b.box(-0.02, 0.0, 0.18, 0.05, 0.022, 0.075, { r: 0.007 });
  b.tube(
    Array.from({ length: 40 }, (_, i) => [
      -0.08 + 0.06 * (i / 39) + 0.007 * Math.sin(i * 1.6),
      0.02 + 0.007 * Math.cos(i * 1.6) + 0.012 * Math.sin((i / 39) * PI),
      0.09 + 0.085 * (i / 39),
    ]),
    0.0026,
    4,
    false,
  );
  b.pop();
  b.pop();
  // the maps: on the rafters, so that you have to look up to find out where you are
  onSlope(b, 1, 2.72, -2.72, () => {
    b.use(M.card(), '#c8a878');
    b.box(0, -0.35, -0.012, 1.02, 0.7, 0.01);
    stick(b, 'map', 0, 0, 0, 0.98, 0.008);
  });
  onSlope(b, 1, 2.62, -1.62, () => stick(b, 'dogs', 0, 0, 0, 0.42, -0.03));
  onSlope(b, 1, 1.86, -2.55, () => stick(b, 'drains', 0.32, 0, 0, 0.44, 0.03));
  b.push().t(0, F, 0);
  // ---------- the hideout: a mattress, and everything that was put here for now
  b.use(mat('stripes', { rough: 1, bump: 0.5 }), '#c4c8cc');
  b.box(-3.6, 0, -3.02, 0.95, 0.17, 1.88, { r: 0.05 });
  w.phys.box(-3.6, -3.02, 0.95, 1.88, F, F + 0.17);
  if (made) {
    const q = ['#a83a2c', '#e0c890', '#3f5a6a', '#6a7a4a', '#d8b0a0', '#c87a3a', '#efe6d0'],
      top2 = (u: number, k: number) => [
        -3.6 + (u - 0.5) * 1.12,
        0.178 + 0.05 * Math.sin(u * PI) * (0.7 + 0.3 * Math.sin(k * 5 + u * 3)) - (Math.abs(u - 0.5) > 0.44 ? 0.14 : 0),
        lerp(-3.4, -2.06, k),
      ];
    b.use(M.cloth());
    for (let i = 0; i < 9; i++)
      for (let j = 0; j < 11; j++) {
        b.col(q[(i * 3 + j * 5) % 7]);
        b.quad(top2(i / 9, (j + 1) / 11), top2((i + 1) / 9, (j + 1) / 11), top2((i + 1) / 9, j / 11), top2(i / 9, j / 11));
      }
    b.use(M.cloth(), '#ece4d2');
    b.push().t(-3.6, 0.17, -3.72).rx(0.12);
    b.box(0, 0, 0, 0.6, 0.12, 0.34, { r: 0.055 });
    b.pop();
  } else {
    /* a sleeping bag, rolled; one blanket, folded */
    b.use(M.cloth(), '#7a3a2c');
    b.push()
      .t(-4.02, 0.29, -3.6)
      .rx(PI / 2);
    b.cyl(0, -0.24, 0, 0.12, 0.12, 0.48, 16);
    b.use(M.cloth(), '#d8b060');
    b.cyl(0, -0.2401, 0, 0.09, 0.09, 0.4802, 14);
    b.pop();
    if (sat) {
      b.use(M.cloth(), '#5a7a84');
      for (let i = 0; i < 4; i++) b.box(-3.5, 0.17 + i * 0.035, -2.5, 0.46, 0.034, 0.34, { r: 0.014 });
    }
  }
  /* a crate by the bed, for whoever needs a place to put a glass of milk */
  slats(b, -2.86, 0, -3.62, 0.1, 0.4, 0.34, 0.34, '#a07c50');
  b.use(M.wood(), '#b8945f');
  b.box(-2.86, 0.34, -3.62, 0.42, 0.016, 0.36);
  w.phys.box(-2.86, -3.62, 0.42, 0.36, F, F + 0.5, 0, { nocam: true });
  if (made) {
    N.glass(b, -2.94, 0.356, -3.54, '#d8e4e0', true);
    N.plate(b, -2.8, 0.356, -3.68, '#e8dcc0');
    b.push()
      .t(-4.36, 0.62, -2.86)
      .ry(PI / 2)
      .rx(0.2);
    b.pop();
    b.pop();
    if (week) onSlope(b, -1, 3.72, -3.31, () => stick(b, 'still', 0, 0, 0, 0.33, 0.02));
    b.push().t(0, F, 0);
  }
  /* a flashlight standing on its end: whoever sleeps here has slept with the light on */
  let night: LightDef | null = null;
  if (tue) {
    b.use(M.steel(), '#a83226');
    b.cyl(-2.98, 0.356, -3.72, 0.019, 0.019, 0.13, 14);
    b.use(M.chrome(), '#c8c4b8');
    b.lathe(-2.98, 0.486, -3.72, [[0.019, 0], [0.033, 0.03], [0.033, 0.045], [0.029, 0.045]], 16); // prettier-ignore
    const q = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 6), glow('#ffd9a0', 5)),
      h = halo('#ffcf90', 0.5, 0.5);
    q.scale.y = 0.4;
    q.position.set(-2.98, F + 0.53, -3.72);
    h.position.copy(q.position);
    w.scene.add(q, h);
    night = w.light(0, 0, 0, '#ffc684', 4.2, 4.6, { mesh: q, halo: h, tag: 'bed', pri: 1.3 });
    night.p.set(-3.0, F + 0.95, -3.6);
  }
  /* cartons in Ray's writing */
  if (week) {
    /* on Sunday they ran out of plates, so KITCHEN (L.) went down the ladder, and her books after it. The dust knows where they stood */
    stood(b, -2.62, 0.001, -4.12, 0.03, 0.56, 0.42);
  } else {
    carton(b, -2.62, 0, -4.12, 0.03, 0.56, 0.4, 0.42, 'box0');
    carton(b, -2.6, 0.4, -4.13, -0.06, 0.5, 0.34, 0.4, 'box1');
  }
  carton(b, -4.2, 0.42, -1.66, PI / 2 - 0.05, 0.42, 0.26, 0.36, 'box6', week);
  carton(b, 4.22, 0, -1.2, -PI / 2 - 0.04, 0.46, 0.5, 0.42, 'box7');
  carton(b, -4.1, 0, -4.15, 0.0, 0.5, 0.36, 0.4, 'box2');
  carton(b, -4.22, 0, -1.62, PI / 2 + 0.08, 0.6, 0.42, 0.44, 'box3');
  carton(b, -4.28, 0, -0.92, PI / 2, 0.5, 0.34, 0.4, 'box4');
  carton(b, 4.2, 0, -0.62, -PI / 2 + 0.1, 0.56, 0.4, 0.44, 'box5', true);
  /* the broomstick rail: winter coats, and the dress in its bag. Hub caps all round */
  b.use(M.wood(), '#b8905c');
  b.bar(-2.66, 1.78, -4.1, -1.02, 1.78, -4.1, 0.014, 8);
  b.use(mat(null, { rough: 0.95, key: 'twine' }), '#b8a478');
  for (const x of [-2.52, -1.12]) b.bar(x, 1.78, -4.1, x, roofAt(x) + 0.01, -4.16, 0.005, 5);
  const garment = (x: number, W: number, H: number, c: string, m: THREE.Material, flare = 1.1, z = -4.1) => {
    b.use(M.dark(), '#4a4640');
    b.tube(
      [
        [x, 1.8, z],
        [x, 1.755, z],
        [x, 1.73, z],
      ],
      0.003,
      4,
    );
    b.use(m, c);
    b.surf(
      16,
      9,
      (u, k) => {
        const a = u * TAU,
          sh = clamp(k * 7),
          hw = lerp(0.04, W / 2, Math.sqrt(sh)) * lerp(1, flare, k),
          d = 0.055 * lerp(0.5, 1, sh) * (1 + 0.25 * Math.sin(a * 5 + x * 9) * k);
        return [x + Math.sin(a) * hw, 1.73 - k * H, z + Math.cos(a) * d];
      },
      { closed: true, flip: true, us: 1.4, vs: H },
    );
  };
  /* a coat is not a sack: it has arms, a collar, and one button that does not match */
  const coat = (x: number, W: number, H: number, c: string, z: number, odd: number) => {
    garment(x, W, H, c, M.cloth(), 1.06, z);
    for (const s of [1, -1]) {
      b.use(M.cloth(), c);
      b.surf(
        10,
        5,
        (u, v) => {
          const a = u * TAU,
            r = lerp(0.05, 0.043, v) * smooth(-0.2, 0.12, v);
          return [x + s * (W * 0.42 + 0.05 * Math.sin(v * 1.6)) + Math.sin(a) * r, 1.69 - v * 0.62, z + 0.03 + 0.03 * v + Math.cos(a) * r];
        },
        { closed: true, flip: true, shade: (u) => 0.82 + 0.18 * Math.cos(u * TAU) },
      );
      b.col('#2c2620');
      b.box(x + s * (W * 0.42 + 0.05), 1.075, z + 0.06, 0.094, 0.05, 0.094, { r: 0.03 });
      /* the collar lies open */
      b.push()
        .t(x + s * 0.045, 1.66, z + 0.068)
        .rz(s * 0.42)
        .rx(-0.12);
      b.box(0, -0.12, 0, 0.055, 0.17, 0.014, { r: 0.006 });
      b.pop();
    }
    b.use(M.dark(), '#1a1614');
    for (let i = 0; i < 4; i++) {
      if (i === odd) b.use(M.chrome(), '#b89048');
      b.sphere(x, 1.47 - i * 0.12, z + 0.072, 0.013, 0.013, 0.006, 8, 5);
      if (i === odd) b.use(M.dark(), '#1a1614');
    }
  };
  coat(-2.38, 0.42, 0.95, '#5a4a3c', -4.1, 2);
  coat(-2.12, 0.4, 0.82, '#3f5a4a', -4.13, -1);
  /* white, long, a little lace; it looks at nobody */
  b.use(M.dark(), '#4a4640');
  b.bar(-1.52, 1.8, -4.1, -1.52, 1.72, -4.1, 0.003, 4);
  dress(b, -1.52, 1.73, -4.1);
  if (!week) {
    b.cast = false;
    b.use(mat(null, { rough: 0.12, transparent: true, opacity: 0.2, env: 1.8, side: THREE.DoubleSide, key: 'drybag' }), '#e4eef0');
    b.surf(
      18,
      8,
      (u, k) => {
        const a = u * TAU,
          sh = clamp(k * 5);
        return [
          -1.52 + Math.sin(a) * lerp(0.03, 0.25, Math.sqrt(sh)) * lerp(1, 1.42, k),
          1.775 - k * 1.48,
          -4.1 + Math.cos(a) * (0.03 + 0.075 * sh) * (1 + 0.16 * Math.sin(a * 7 + k * 8)),
        ];
      },
      { closed: true, flip: true },
    );
    b.cast = true;
    b.push().t(-1.52, 1.5, -3.995).rx(-0.02);
    stick(b, 'cleaners', 0, 0, 0, 0.3);
    b.pop();
  } else {
    /* he has taken the bag off. The ticket is still on the hanger */
    b.push().t(-1.325, 1.735, -4.03).rz(-0.14); // prettier-ignore
    b.bar(-0.19, 0.025, -0.07, 0, 0.028, 0, 0.001, 3);
    stick(b, 'cleaners', 0, 0, 0, 0.1);
    b.pop();
  }
  let k = 0;
  for (const [x, y, q] of [
    [-0.72, 1.92, 0.19],
    [-0.28, 1.62, 0.17],
    [-0.98, 1.4, 0.18],
    [-0.62, 1.28, 0.165],
    [-0.24, 1.14, 0.18],
    [-0.5, 0.82, 0.19],
    [-1.02, 0.94, 0.16],
    [-2.5, 1.36, 0.17],
  ])
    hub(b, x, y, -Z + 0.014, q, k++);
  for (const [x, z, a] of [
    [-0.95, -4.24, 0.3],
    [-1.24, -4.2, 0.36],
    [-1.9, -4.22, 0.28],
  ]) {
    b.push().t(x, 0.17, z).rx(-a);
    hub(b, 0, 0, 0, 0.175, k++);
    b.pop();
  }
  /* her skates, on a nail, laces tied */
  for (const s of [0, 1]) {
    b.push()
      .t(-3.02 - s * 0.1, 1.02 - s * 0.05, -4.3 + s * 0.03)
      .rz(0.1 - s * 0.24)
      .ry(0.3);
    b.use(mat(null, { rough: 0.45, key: 'leather' }), '#e8e2d4');
    b.box(0, 0.06, 0.05, 0.075, 0.09, 0.24, { r: 0.03 });
    b.box(0, 0.12, -0.02, 0.07, 0.17, 0.1, { r: 0.03 });
    b.use(M.chrome(), '#c8c8c0');
    b.box(0, 0.012, 0.03, 0.005, 0.03, 0.27);
    b.box(0, 0.036, 0.11, 0.02, 0.03, 0.02);
    b.box(0, 0.036, -0.03, 0.02, 0.03, 0.02);
    b.pop();
  }
  /* the stovepipe from downstairs is warm: mittens */
  b.use(M.steel(), '#5a5854');
  b.cyl(-0.75, 0, -3.95, 0.078, 0.078, roofAt(0.75) - 0.02, 16, { cap: false });
  b.use(M.dark(), '#2a2826');
  b.cyl(-0.75, 0.001, -3.95, 0.17, 0.15, 0.03, 20);
  b.cyl(-0.75, 1.2, -3.95, 0.083, 0.083, 0.03, 16, { cap: false });
  b.tube(
    Array.from({ length: 17 }, (_, i) => [-0.75 + Math.sin((i / 16) * TAU) * 0.17, 0.92, -3.95 + Math.cos((i / 16) * TAU) * 0.17]),
    0.004,
    5,
    false,
  );
  for (const a of [0.6, 2.2, 4.0])
    b.bar(-0.75 + Math.sin(a) * 0.17, 0.92, -3.95 + Math.cos(a) * 0.17, -0.75 + Math.sin(a) * 0.08, 0.92, -3.95 + Math.cos(a) * 0.08, 0.003, 4);
  [
    ['#b8402e', 0.2],
    ['#b8402e', 0.75],
    ['#3f6a7a', 1.7],
  ].forEach(([c, a]) => {
    b.push()
      .t(-0.75 + Math.sin(a as number) * 0.175, 0.92, -3.95 + Math.cos(a as number) * 0.175)
      .ry(a as number);
    b.use(M.cloth(), c as string);
    b.box(0, -0.17, 0, 0.085, 0.17, 0.028, { r: 0.013 });
    b.box(0.052, -0.1, 0, 0.035, 0.07, 0.024, { r: 0.01 });
    b.pop();
  });
  w.phys.cyl(-0.75, -3.95, 0.16, F, F + 2.6, { nocam: true });
  b.pop();
  // ---------- the drawer that needs a kick
  const dr = kickDrawer(w, 2.28, F, -4.13);
  // ---------- up among the ties: a canoe, upside down. It says WE'LL SEE on the bow
  b.push().t(0.25, F + 2.49, -1.9);
  {
    const L = 4.3,
      half = (t: number) => 0.42 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2.4)), 0.72),
      deep = (t: number) => 0.3 + 0.1 * Math.pow(Math.abs(t), 6);
    const hull = (g: number) => (u: number, q: number) => {
      const t = q * 2 - 1,
        a = (u - 0.5) * PI,
        hw = half(t) - g;
      return [Math.sin(a) * Math.max(0.004, hw), Math.pow(Math.cos(a), 0.7) * (deep(t) - g), (t * L) / 2];
    };
    b.use(mat(null, { rough: 0.4, key: 'canoe' }), '#7a2f28');
    b.surf(12, 28, hull(0), { us: 1, vs: 2 });
    b.use(M.wood(), '#c89a5c');
    b.surf(12, 28, hull(0.012), { flip: true, us: 1.6, vs: 4 });
    b.col('#b88c50');
    for (let i = 3; i < 22; i++) {
      const q = i / 24,
        f = hull(0.016);
      b.tube(
        Array.from({ length: 9 }, (_, j) => f(0.03 + (j / 8) * 0.94, q)),
        0.008,
        4,
        false,
      );
    }
    b.col('#8a5a30');
    for (const s of [1, -1])
      b.tube(
        Array.from({ length: 21 }, (_, i) => [s * (half(i / 10 - 1) + 0.004), 0.004, ((i / 10 - 1) * L) / 2]),
        0.014,
        5,
      );
    for (const z of [-1.05, 0.95]) b.box(0, 0.0, z, 0.72 * (Math.abs(z) > 1 ? 0.96 : 1.02), 0.02, 0.18);
    for (const s of [1, -1]) {
      const P = (k: number, e: number) => [e * half(s * (1 - 0.17 * k)), -0.006, (s * (1 - 0.17 * k) * L) / 2];
      for (let i = 0; i < 6; i++) {
        const a = i / 6,
          e = (i + 1) / 6,
          q = [P(a, -1), P(a, 1), P(e, 1), P(e, -1)];
        if (s > 0) b.quad(q[0], q[1], q[2], q[3]);
        else b.quad(q[1], q[0], q[3], q[2]);
      }
    }
    b.box(0, 0.0, 0, 0.82, 0.02, 0.05);
  }
  b.pop();
  // ---------- posts and beams with something on them
  const north = RAFTERS[3] + 0.0665;
  /* the measuring board: 0.3 to 1.62 m, at its true height, two screws. Nobody has to say which kitchen it comes from */
  b.use(M.wood(), '#c4a26e');
  b.box(1.3, F + 0.28, north + 0.009, 0.228, 1.37, 0.018, { r: 0.003 });
  b.push().t(1.3, F + 0.3 + 0.66, north + 0.0185);
  stick(b, 'marks', 0, 0, 0, 0.2135);
  b.pop();
  if (week) {
    /* there was no room left on it at 1.42 m, so it has been made wider */
    b.use(M.wood(), '#e0c08a');
    b.box(1.113, F + 1.365, north + 0.008, 0.168, 0.115, 0.016, { r: 0.002 });
    b.use(M.wood(), '#8a6a42');
    b.box(1.16, F + 1.385, north - 0.004, 0.16, 0.02, 0.008);
    b.box(1.16, F + 1.44, north - 0.004, 0.16, 0.02, 0.008);
    b.push().t(1.112, F + 1.42 + 0.0127, north + 0.0165);
    stick(b, 'wrenmark', 0, 0, 0, 0.156);
    b.pop();
  }
  b.use(M.chrome(), '#c8b070');
  for (const y of [0.31, 1.635]) b.sphere(1.3, F + y, north + 0.018, 0.006, 0.006, 0.002, 8, 4);
  /* label tape, where it is needed */
  const tag = (i: number, x: number, y: number, z: number, yaw: number, W: number) => {
    b.push().t(x, y, z).ry(yaw);
    stick(b, 'tag' + i, 0, 0, 0, W);
    b.pop();
  };
  tag(1, 0, F + 2.42, RAFTERS[3] + 0.074, 0, 0.13);
  tag(1, 0.4, F + 2.42, RAFTERS[1] + 0.0735, 0, 0.13);
  tag(0, 0, F + ROUND.y + ROUND.r + 0.16, Z - 0.012, PI, 0.14);
  tag(3, -0.75, F + 1.42, -3.95 + 0.0795, 0, 0.1);
  tag(6, 2.28, F + 0.78, -4.13 + 0.232, 0, 0.18);
  // ---------- light
  const bulb = N.lamp(w, [0, F + RIDGE - 0.2, -1.0, 0], 'bare', { i: 15, r: 9, c: '#ffc27c', drop: RIDGE - 2.22, on: false, tag: 'loft' });
  b.use(mat(null, { rough: 0.95, key: 'twine' }), '#d8c8a0');
  b.bar(0.04, F + 1.98, -1.0, 0.04, F + 1.5, -1.0, 0.0025, 4);
  b.use(M.wood(), '#a83226');
  b.sphere(0.04, F + 1.49, -1.0, 0.014, 0.018, 0.014, 8, 6);
  const jl = N.lamp(w, [4.22, F + 0.418, 3.55, -2.2], 'desk', { i: 3.6, r: 4, c: '#ffb868', shade: '#a83a2c', on: v === 'mon' || week, tag: 'loft' }),
    dl = N.lamp(w, [3.86, F + 0.716, -2.5, -PI / 2], 'desk', { i: 4, r: 4.5, c: '#ffd09a', shade: '#2f5a6a', on: v === 'mon' || week, tag: 'loft' });
  head.on = week;
  bulb.on = false;
  /* a bulb that is off is a glass one, not a dark orange one */
  b.use(M.glass(), '#e8e4d8');
  b.sphere(0, F + 1.93, -1.0, 0.043, 0.05, 0.043, 12, 9);
  const lights = [bulb, jl, dl, ...(night ? [night] : [])];
  w.ups.push(() => {
    for (const l of lights) (l.mesh as THREE.Mesh).visible = l.v > 0.02;
  });
  // ---------- lantern night, second try: they have hung theirs up to dry
  const ties = [RAFTERS[3] + 0.05, RAFTERS[5] + 0.05, RAFTERS[7] + 0.05],
    hooks = [
      V(-1.05, F + 2.34, ties[1]),
      V(0.92, F + 2.34, ties[1]),
      V(-0.62, F + 2.34, ties[2]),
      V(1.12, F + 2.34, ties[2]),
      V(0.1, F + 2.34, ties[0]),
      V(-0.98, F + 2.34, ties[0]),
    ];
  if (week) lanterns(w, hooks);
  return { lamps: { head, bulb, june: jl, dez: dl, ...(night ? { bed: night } : {}) }, lanterns: hooks, drawer: dr, basket: basket(w), hum };
}
/** six paper lanterns, each on its own string from the ties, each by somebody else */
function lanterns(w: World, at: THREE.Vector3[]) {
  const b = w.b,
    pic = lantern(),
    g = new Builder(),
    tint = ['#ffc080', '#ff9a6a', '#ffe0a0', '#e8b8ff', '#a8e0c8', '#ffb0a0'];
  at.forEach((p, i) => {
    const drop = [0.36, 0.5, 0.42, 0.3, 0.34, 0.52][i],
      R = [0.115, 0.1, 0.13, 0.105, 0.12, 0.1][i],
      H = [0.24, 0.3, 0.22, 0.27, 0.25, 0.28][i],
      y = p.y - drop;
    b.use(mat(null, { rough: 0.95, key: 'twine' }), '#d8c8a0');
    b.bar(p.x, p.y + 0.1, p.z, p.x, y + 0.05, p.z, 0.002, 4);
    b.use(M.dark(), '#4a3a28');
    for (const yy of [y - 0.004, y - H]) b.cyl(p.x, yy, p.z, R + 0.002, R + 0.002, 0.008, 18, { cap: false });
    for (const s of [1, -1]) b.bar(p.x + s * R, y, p.z, p.x, y + 0.05, p.z, 0.0025, 4);
    g.use(glow('#ffffff', 1.5, { map: pic, vc: true, side: THREE.DoubleSide }), tint[i]);
    g.push()
      .t(p.x, y - H, p.z)
      .ry(i * 1.1);
    g.surf(20, 4, (u, k) => [Math.sin(u * TAU) * R * (1 + 0.1 * Math.sin(k * PI)), k * H, Math.cos(u * TAU) * R * (1 + 0.1 * Math.sin(k * PI))], {
      closed: true,
      us: 2,
    });
    g.pop();
  });
  g.cast = false;
  g.build(w.scene).traverse((m: any) => (m.castShadow = false));
  w.light(-0.7, F + 1.62, 1.5, '#ffc68a', 9, 7.5, { tag: 'lanterns', pri: 1.5, fl: 'fire' });
  w.light(0.6, F + 1.68, -0.4, '#ffbe88', 8, 7, { tag: 'lanterns', pri: 1.4, fl: 'fire' });
}
/** wicker, with a jacket in it that says Maki on the back */
const PAD = 0.06;
function basket(w: World) {
  const b = w.b,
    p = V(0.98, F, 0.18),
    yaw = -0.5;
  b.push().t(p.x, F, p.z).ry(yaw);
  b.use(M.wood(), '#b08a54');
  for (let i = 0; i < 5; i++) {
    const y = 0.014 + i * 0.026;
    b.tube(
      Array.from({ length: 33 }, (_, j) => {
        const a = (j / 32) * TAU,
          dip = i > 2 ? Math.pow(Math.max(0, Math.cos(a)), 6) : 0,
          R = 1 + 0.02 * i + 0.012 * Math.sin(a * 16 + i * PI);
        return [Math.sin(a) * 0.32 * R, y - dip * (i - 2) * 0.026, Math.cos(a) * 0.25 * R];
      }),
      0.0145,
      5,
      false,
    );
  }
  b.use(M.cloth(), '#3a4a5a');
  b.sphere(0, 0.045, 0, 0.29, 0.05, 0.22, 18, 8);
  b.col('#c8a04a');
  b.push().t(0.1, 0.088, 0.03).ry(0.4);
  b.box(0, 0, 0, 0.13, 0.008, 0.05, { r: 0.003 });
  b.pop();
  b.pop();
  /* a floor to lie on, and nobody's feet in it: what keeps people out begins above his ears */
  w.phys.cyl(p.x, p.z, 0.24, F, F + PAD);
  w.phys.cyl(p.x, p.z, 0.3, F + 0.48, F + 0.9, { nocam: true });
  p.y = F + PAD;
  return { p, yaw, nap: new Nap(w, p, yaw) };
}
/** three drawers. The middle one has been stuck since before anybody was born */
function kickDrawer(w: World, x: number, y: number, z: number) {
  const b = w.b,
    W = 0.86,
    H = 0.86;
  b.push().t(x, y, z);
  b.use(M.wood(), '#8a5c38');
  for (const s of [1, -1]) b.box(s * (W / 2 - 0.012), 0.05, 0, 0.024, H - 0.09, 0.44);
  b.box(0, 0.05, -0.21, W, H - 0.09, 0.02);
  b.box(0, H - 0.04, 0.005, W + 0.05, 0.036, 0.49, { r: 0.01 });
  b.box(0, 0.05, 0, W - 0.02, 0.02, 0.44);
  for (const s of [1, -1]) for (const q of [1, -1]) b.cyl(s * (W / 2 - 0.05), 0, q * 0.17, 0.016, 0.026, 0.06, 8);
  const face = (q: Builder, yy: number, zz: number) => {
    q.use(M.wood(), '#9c6a42');
    q.box(0, yy, zz, W - 0.05, 0.225, 0.02, { r: 0.006 });
    q.use(M.chrome(), '#b89a5a');
    for (const s of [1, -1]) q.sphere(s * W * 0.27, yy + 0.115, zz + 0.026, 0.019, 0.019, 0.019, 10, 7);
  };
  face(b, 0.075, 0.222);
  face(b, 0.567, 0.222);
  for (const yy of [0.303, 0.549]) {
    b.use(M.wood(), '#6a4428');
    b.box(0, yy, 0, W - 0.03, 0.016, 0.43);
  }
  /* two arms at the back and nothing between them but a card. What they held is on a pole outside (pole.ts) */
  b.use(M.wood(), '#8a5c38');
  for (const s of [1, -1]) {
    b.tube([[s * 0.36, H - 0.02, -0.19], [s * 0.41, H + 0.2, -0.19], [s * 0.43, H + 0.42, -0.19], [s * 0.4, H + 0.62, -0.19]], 0.017, 7); // prettier-ignore
    b.sphere(s * 0.4, H + 0.64, -0.19, 0.026, 0.026, 0.026, 10, 7);
    b.box(s * 0.36, H - 0.01, -0.19, 0.08, 0.03, 0.05, { r: 0.008 });
    b.use(M.chrome(), '#b89a5a');
    b.sphere(s * 0.405, H + 0.42, -0.19, 0.014, 0.014, 0.014, 8, 6);
    b.box(s * 0.39, H + 0.405, -0.19, 0.012, 0.03, 0.008);
    b.use(M.wood(), '#8a5c38');
  }
  b.use(M.cloth(), '#d8c8a0');
  b.tube([[-0.415, H + 0.42, -0.19], [-0.2, H + 0.345, -0.188], [0, H + 0.32, -0.187], [0.2, H + 0.345, -0.188], [0.415, H + 0.42, -0.19]], 0.0022, 4); // prettier-ignore
  stick(b, 'mirror', 0.02, H + 0.255, -0.183, 0.21, -0.03);
  /* the dent, at the height of a nine-year-old's boot */
  b.use(M.dark(), '#4a3020');
  b.sphere(0.24, 0.2, 0.2335, 0.05, 0.03, 0.003, 12, 6);
  b.solid(0, 0, 0, W, H, 0.46, { nocam: true });
  b.pop();
  const q = new Builder(),
    g = new THREE.Group();
  face(q, 0, 0.222);
  q.use(M.wood(), '#b08858');
  q.box(0, 0.01, 0.0, W - 0.08, 0.012, 0.42);
  for (const s of [1, -1]) q.box(s * (W / 2 - 0.045), 0.01, 0, 0.012, 0.17, 0.42);
  q.box(0, 0.01, -0.2, W - 0.09, 0.17, 0.012);
  /* what he keeps in it: string, a pasty in waxed paper with a date, a flashlight that nearly works, chalk */
  q.use(M.card(), '#e8d8b0');
  q.box(-0.18, 0.024, 0.06, 0.2, 0.06, 0.13, { r: 0.02 });
  q.use(mat(null, { rough: 0.95, key: 'twine' }), '#d8c8a0');
  q.sphere(0.05, 0.062, 0.03, 0.045, 0.04, 0.045, 12, 8);
  q.use(M.steel(), '#a83226');
  q.push()
    .t(0.24, 0.045, 0.05)
    .rx(PI / 2)
    .rz(0.3);
  q.cyl(0, -0.08, 0, 0.02, 0.026, 0.17, 12);
  q.pop();
  q.use(M.paint(), '#efe8d8');
  for (let i = 0; i < 4; i++) q.bar(0.1 + i * 0.02, 0.03, -0.1, 0.13 + i * 0.022, 0.03, -0.04, 0.005, 6);
  const m = q.build();
  m.traverse((o: any) => o.isMesh && (o.matrixAutoUpdate = true));
  g.add(m);
  g.position.set(x, y + 0.321, z);
  w.scene.add(g);
  const st = {
    k: 0,
    t: 0,
    g: g as THREE.Object3D,
    p: V(x, y + 0.45, z + 0.24),
    open(k = 1) {
      this.t = k;
    },
  };
  w.ups.push((dt) => {
    if (st.k === st.t) return;
    /* out with a jerk, in without one */
    st.k = Math.abs(st.t - st.k) < 0.004 ? st.t : damp(st.k, st.t, st.t > st.k ? 16 : 7, dt);
    g.position.z = z + 0.27 * st.k;
  });
  return st;
}
