// The valley, one table long, by Onni Salmela. The lake hangs above it on four chains: turn the wheel, and it comes down on the town.
// When it is down, lights go on in the houses under it. He left one house off. There is a light there, too.
import * as THREE from 'three';
import { clamp, lerp, PI, rng, smooth, TAU } from '../../core/util';
import { Builder } from '../../gfx/builder';
import { glow } from '../../gfx/materials';
import { halo } from '../../gfx/fx';
import { mat } from '../../gfx/materials';
import { blk, chr, cloth, pnt, wd } from '../school/stuff';
import * as X from './things';
import { LAMP_STEPS } from '../../play/finds/lamp';
import { type Ctx, H, VALLEY } from './plan';
const L = VALLEY.w / 2,
  D = VALLEY.d / 2,
  /** how high the water stands above the table, and how high it hangs */
  DOWN = 0.137,
  UP = 1.3,
  river = (x: number) => 0.05 * Math.sin(x * 2.4 + 0.6) + 0.022 * Math.sin(x * 6.3),
  half = (x: number) => 0.04 + 0.17 * smooth(0.8, 0.28, x) * (0.5 + 0.5 * smooth(-1.25, -0.75, x)),
  /** the new town stands on a shelf above the water */
  shelf = (x: number, z: number) => smooth(1, 0.55, Math.hypot((x - 0.4) / 0.36, (z - 0.44) / 0.2));
/** how high the ground is */
export function hgt(x: number, z: number) {
  const d = Math.abs(z - river(x)) - half(x),
    n = 0.5 * Math.sin(x * 7.1 + z * 4.3) + 0.3 * Math.sin(x * 13.7 - z * 11.2 + 1) + 0.2 * Math.sin(z * 23 + x * 5);
  let h = 0.02 - 0.012 * x;
  /* he made the hills on the side of the visitors a little lower than they are */
  if (d > 0) h += (z > 0 ? lerp(0.31, 0.2, smooth(0.1, 0.5, z)) : 0.31) * (1 - Math.exp(-Math.pow(d / 0.24, 1.3))) + 0.03 * n * smooth(0.02, 0.2, d);
  return lerp(h, 0.168, shelf(x, z));
}
/** Old Marrow, near enough: [along the road, away from it, turned, width, depth, height, walls, roof]. The road runs along x */
const OLD: [number, number, number, number, number, number, string, string][] = [
  [-0.76, -0.088, 0, 0.044, 0.036, 0.03, '#c8b894', '#5a4a3a'],
  [-0.79, 0.092, PI, 0.05, 0.036, 0.04, '#b8b49e', '#4a4038'],
  [-0.655, -0.09, 0, 0.04, 0.034, 0.026, '#a8a890', '#6a4a3a'],
  /* the school, with its little bell */
  [-0.585, 0.094, PI, 0.07, 0.044, 0.034, '#b04a38', '#4a4038'],
  [-0.53, -0.08, 0, 0.06, 0.038, 0.04, '#4a6a5a', '#4a4038'],
  [-0.485, 0.092, PI, 0.046, 0.036, 0.038, '#c0b098', '#5a4a3a'],
  [-0.445, -0.078, 0, 0.056, 0.036, 0.034, '#d8d0b8', '#6a4a3a'],
  [-0.37, -0.092, 0.25, 0.048, 0.036, 0.038, '#b0b4a4', '#4a4038'],
  [-0.355, 0.096, PI - 0.3, 0.04, 0.034, 0.026, '#b8a890', '#5a4a3a'],
];
/** where the house of the bell ringer is not */
export const MISSING = { x: -0.205, z: -0.1 };
/**
 * The lamp without moths, on the Thursday (`LAMP_STEPS[3]`, src/play/finds/lamp.ts): on the main street of the new town, seen from the hills. The model
 * lies the other way round than the plan of the town, 278 times smaller
 */
export const LAMP = { x: 0.4 - (LAMP_STEPS[3].at[0] - 8) * 0.0036, z: 0.403, h: 0.0185 };
/** walls, a roof, and lights: the windows go into a second builder, because they come on later */
function tiny(b: Builder, q: Builder, w: number, d: number, h: number, c: string, roof: string, up = 0.6) {
  b.use(pnt(), c);
  b.box(0, -0.02, 0, w, h + 0.02, d);
  b.col(c);
  b.push()
    .t(0, h, 0)
    .ry(PI / 2);
  b.prism(
    [
      [-d / 2, 0],
      [d / 2, 0],
      [0, d * up],
    ],
    -w / 2,
    w / 2,
  );
  b.pop();
  b.col(roof);
  for (const s of [1, -1]) {
    b.push()
      .t(0, h + (d * up) / 2 + 0.001, (s * d) / 4)
      .rx(s * Math.atan(up * 2));
    b.box(0, 0, 0, w + 0.008, 0.0024, Math.hypot(d / 2, d * up) + 0.006);
    b.pop();
  }
  const n = Math.max(2, Math.round(w / 0.016));
  for (const s of [1, -1])
    for (let i = 0; i < n; i++) {
      if (n > 2 && i === n >> 1 && s > 0) continue;
      b.push().ry(s > 0 ? 0 : PI);
      const x = (i - (n - 1) / 2) * (w / n);
      b.col('#2a2622');
      b.pic(x, h * 0.55, d / 2 + 0.0006, 0.0072, 0.0095);
      q.push();
      q.M.copy(b.M);
      q.pic(x, h * 0.55, d / 2 + 0.0011, 0.0068, 0.009);
      q.pop();
      b.pop();
    }
}
export function valley(c: Ctx) {
  const { w, art } = c,
    lit = glow('#ffcf80', 3.4),
    soft = glow('#ffcf80', 0.9, { add: true }),
    q = new Builder(),
    base = VALLEY.y;
  q.M.makeTranslation(VALLEY.x, base, VALLEY.z);
  q.use(lit);
  c.area(
    'a',
    (p) => p.x > -4.6 && p.y > -1.7,
    (b) => {
      b.push().t(VALLEY.x, 0, VALLEY.z);
      // ---- a table with a skirt, so that nobody sees what is kept under it
      b.use(wd(), '#6e4526');
      b.box(0, base - 0.06, 0, VALLEY.w + 0.1, 0.06, VALLEY.d + 0.1, { r: 0.012 });
      for (const s of [1, -1]) {
        b.box(0, base, s * (D + 0.026), VALLEY.w + 0.1, 0.035, 0.048, { r: 0.01 });
        b.box(s * (L + 0.026), base, 0, 0.048, 0.035, VALLEY.d + 0.004, { r: 0.01 });
      }
      b.use(cloth(), '#5a2f2a');
      const A = L - 0.03,
        B = D - 0.03;
      for (const [x0, z0, x1, z1] of [
        [-A, B, A, B],
        [A, B, A, -B],
        [A, -B, -A, -B],
        [-A, -B, -A, B],
      ]) {
        const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.035),
          nx = (z1 - z0) / Math.hypot(x1 - x0, z1 - z0),
          nz = -(x1 - x0) / Math.hypot(x1 - x0, z1 - z0);
        b.surf(
          n,
          1,
          (u, v) => {
            const f = 0.012 * Math.sin(u * n * 1.05) * (1 - 0.7 * v);
            return [lerp(x0, x1, u) - nx * f, 0.015 + v * (base - 0.075), lerp(z0, z1, u) - nz * f];
          },
          { us: n * 0.06, vs: 1, shade: (u, v) => 0.62 + 0.3 * v + 0.16 * Math.sin(u * n * 1.05) },
        );
      }
      b.solid(0, 0, 0, VALLEY.w + 0.06, base + 0.24, VALLEY.d + 0.06, { nocam: true });
      // ---- the ground: plaster over chicken wire, painted on winter evenings
      b.push().t(0, base, 0);
      b.use(mat('plaster', { bump: 0.7, key: 'museum-ground' }), '#ffffff');
      const NX = 58,
        NZ = 32,
        id: number[] = [],
        C = new THREE.Color(),
        mix = (a: string, d: string, k: number) => C.set(a).lerp(new THREE.Color(d), clamp(k));
      for (let j = 0; j <= NZ; j++)
        for (let i = 0; i <= NX; i++) {
          const x = -L + (i / NX) * 2 * L,
            z = -D + (j / NZ) * 2 * D,
            h = hgt(x, z),
            e = 0.012,
            gx = (hgt(x + e, z) - hgt(x - e, z)) / (2 * e),
            gz = (hgt(x, z + e) - hgt(x, z - e)) / (2 * e),
            n = Math.sin(x * 31 + z * 17) * Math.sin(z * 37 - x * 11),
            k = new THREE.Vector3(-gx, 1, -gz).normalize();
          if (shelf(x, z) > 0.6) mix('#8c8a50', '#7a7a42', 0.5 + n * 0.5);
          else if (h < 0.06) mix('#a09a58', '#8a7c44', 0.5 + n * 0.5);
          else if (h < 0.2) mix('#8c6a34', '#7a4a26', 0.5 + n * 0.6);
          else mix('#6a5a34', '#8a8472', smooth(0.24, 0.34, h) + n * 0.2);
          b.col(C);
          id.push(b.v(x, h, z, k.x, k.y, k.z, x * 1.6, z * 1.6, 0.9 + 0.1 * n));
        }
      for (let j = 0; j < NZ; j++)
        for (let i = 0; i < NX; i++) {
          const a = id[j * (NX + 1) + i],
            d = id[(j + 1) * (NX + 1) + i];
          b.tri(a, d, d + 1);
          b.tri(a, d + 1, a + 1);
        }
      /* where it was sawn off, you see what the hills are made of */
      const cut = (x0: number, z0: number, x1: number, z1: number, n: number) => {
        for (let i = 0; i < n; i++) {
          const f = (u: number) => [lerp(x0, x1, u), lerp(z0, z1, u)],
            [ax, az] = f(i / n),
            [dx, dz] = f((i + 1) / n),
            ha = hgt(ax, az),
            hd = hgt(dx, dz);
          for (const [lo, hi, c] of [
            [0, 0.45, '#4a3a2c'],
            [0.45, 0.82, '#6a4a30'],
            [0.82, 1, '#8a7a4a'],
          ] as [number, number, string][]) {
            b.col(c);
            b.quad([ax, ha * lo, az], [dx, hd * lo, dz], [dx, hd * hi, dz], [ax, ha * hi, az]);
          }
        }
      };
      cut(-L, D, L, D, 40);
      cut(L, D, L, -D, 24);
      cut(L, -D, -L, -D, 40);
      cut(-L, -D, -L, D, 24);
      // ---- river and roads, laid on like ribbon
      const ribbon = (pts: [number, number][], W: number, c: string, up: number, m = pnt()) => {
        b.use(m, c);
        let pr: number[] = [];
        pts.forEach(([x, z], i) => {
          const [ax, az] = pts[Math.max(0, i - 1)],
            [dx, dz] = pts[Math.min(pts.length - 1, i + 1)],
            l = Math.hypot(dx - ax, dz - az) || 1,
            nx = -(dz - az) / l,
            nz = (dx - ax) / l,
            r = [1, -1].map((s) => {
              const X_ = x + (nx * s * W) / 2,
                Z_ = z + (nz * s * W) / 2;
              return b.v(X_, Math.max(hgt(X_, Z_), hgt(x, z)) + up, Z_, 0, 1, 0, 0, 0);
            });
          if (pr.length) {
            b.tri(pr[0], r[0], r[1]);
            b.tri(pr[0], r[1], pr[1]);
          }
          pr = r;
        });
      };
      const N = 60;
      ribbon(
        Array.from({ length: N + 1 }, (_, i) => {
          const x = -L + (i / N) * 2 * L;
          return [x, river(x) + 0.028 + 0.012 * Math.sin(x * 9)] as [number, number];
        }),
        0.026,
        '#5c86a0',
        0.003,
        mat(null, { rough: 0.12, env: 1.2, key: 'museum-river' }),
      );
      const road = (x: number) => river(-0.55) - 0.005 + 0.012 * Math.sin(x * 5);
      ribbon(
        Array.from({ length: 24 }, (_, i) => {
          const x = -0.92 + (i / 23) * 0.86;
          return [x, road(x)] as [number, number];
        }),
        0.017,
        '#c8b48c',
        0.0045,
      );
      /* the road they went up in the trucks, and the new one along the shore */
      ribbon(
        [
          [-0.1, 0.03],
          [-0.02, 0.09],
          [0.02, 0.16],
          [0.0, 0.23],
          [0.06, 0.3],
          [0.16, 0.36],
          [0.26, 0.41],
          [0.4, 0.43],
          [0.56, 0.42],
          [0.68, 0.34],
          [0.76, 0.24],
          [0.79, 0.14],
        ].map(([x, z]) => [x, z] as [number, number]),
        0.015,
        '#b8a47c',
        0.005,
      );
      // ---- Old Marrow
      const put = (x: number, z: number, yaw: number, f: () => void) => {
        b.push().t(x, hgt(x, z), z).ry(yaw);
        f();
        b.pop();
      };
      for (const [x, dz, yaw, W, d, h, wall, roof] of OLD) put(x, road(x) + dz, yaw, () => tiny(b, q, W, d, h, wall, roof));
      /* a bell for the school */
      put(-0.585, road(-0.585) + 0.094, PI, () => {
        b.use(pnt(), '#d8d0b8');
        b.box(0, 0.056, 0, 0.012, 0.016, 0.012);
        b.col('#4a4038');
        b.cyl(0, 0.072, 0, 0.0095, 0.0005, 0.012, 4);
      });
      /* the church at the end of it */
      put(-0.13, road(-0.13) - 0.052, 0.06, () => {
        tiny(b, q, 0.078, 0.042, 0.045, '#ece4d0', '#4a4038', 0.75);
        b.use(pnt(), '#ece4d0');
        b.box(-0.046, -0.01, 0, 0.026, 0.1, 0.026);
        b.col('#4a4038');
        b.cyl(-0.046, 0.09, 0, 0.0195, 0.0005, 0.052, 4);
        b.use(chr(), X.BRASS);
        b.box(-0.046, 0.142, 0, 0.0014, 0.013, 0.0014);
        b.box(-0.046, 0.149, 0, 0.0075, 0.0014, 0.0014);
      });
      /* a gate, a path, a row of cabbages, and no house. In November there is one */
      put(MISSING.x, road(MISSING.x) + MISSING.z, 0.1, () => {
        b.use(pnt(), '#e8e0cc');
        for (let i = 0; i < 8; i++) if (i !== 4) b.box(-0.035 + i * 0.01, 0, 0.03, 0.0026, 0.0075, 0.0018);
        b.box(-0.0165, 0.004, 0.03, 0.036, 0.0016, 0.0012);
        b.box(0.0265, 0.004, 0.03, 0.02, 0.0016, 0.0012);
        b.col('#c8b48c');
        b.box(0.005, 0.0012, 0.014, 0.0075, 0.0022, 0.036);
        b.col('#5a7a3a');
        for (let i = 0; i < 5; i++) b.sphere(-0.032 + i * 0.0065, 0.004, 0.018, 0.0024, 0.0024, 0.0024, 5, 3);
        if (c.day === 'after') {
          b.push().t(0.002, 0, -0.018);
          tiny(b, q, 0.044, 0.034, 0.03, '#d8b878', '#5a3a30');
          b.pop();
        }
      });
      /* one street lamp, as high as a thumbnail. He never made it any lamps */
      put(LAMP.x, LAMP.z, 0, () => {
        b.use(pnt(), '#3a4640');
        b.cyl(0, 0, 0, 0.0011, 0.0007, LAMP.h, 5);
        b.bar(0, LAMP.h, 0, 0, LAMP.h + 0.0012, -0.006, 0.0006, 4);
        b.box(0, LAMP.h + 0.0008, -0.0072, 0.0036, 0.0012, 0.0052);
        b.cast = false;
        b.use(lit, '#fff0c0');
        b.sphere(0, LAMP.h + 0.0002, -0.0072, 0.0014, 0.0009, 0.0022, 6, 4);
        b.cast = true;
      });
      // ---- the dam. He was proud of this
      put(0.8, river(0.8), 0, () => {
        b.use(mat('concrete', { key: 'porchfloor' }), '#c8c4b4');
        b.push()
          .ry(PI / 2)
          .t(0, 0, 0);
        b.surf(10, 3, (u, v) => [(u - 0.5) * 0.3, v * 0.15 - 0.01, 0.05 - 0.035 * v - 0.02 * Math.cos((u - 0.5) * 2.4)], { us: 0.5, vs: 0.3 });
        b.box(0, 0.138, 0.002, 0.3, 0.012, 0.03);
        b.box(0, 0.0, -0.018, 0.3, 0.138, 0.02);
        b.use(pnt(), '#d8d0b8');
        for (let i = 0; i < 7; i++) b.box(-0.12 + i * 0.04, 0.15, 0.014, 0.002, 0.008, 0.002);
        b.pop();
        b.push().t(0.075, -0.004, 0.062);
        tiny(b, q, 0.03, 0.04, 0.024, '#a85a40', '#4a4038');
        b.pop();
      });
      /* water, white and in a hurry */
      b.use(cloth(), '#f0ece0');
      for (let i = 0; i < 3; i++)
        b.sphere(0.868 + i * 0.012, hgt(0.87, river(0.87)) + 0.006, river(0.87) - 0.004 + i * 0.006, 0.01, 0.006, 0.008, 6, 4);
      // ---- the new town: six rows of the same very nice house
      const r = rng(1971);
      for (let i = 0; i < 17; i++) {
        const x = 0.2 + (i % 6) * 0.072 + 0.01 * Math.floor(i / 6),
          z = 0.37 + Math.floor(i / 6) * 0.066;
        if (Math.abs(z - 0.43) < 0.02 && i % 6 > 3) continue;
        put(x, z, i % 2 ? PI : 0, () => tiny(b, q, 0.036, 0.028, 0.024, ['#d8d0b8', '#c8d0c0', '#e0c8a0', '#c8b8a8'][i % 4], '#5a4a40'));
      }
      /* the water tower, and the mast on the ridge with a light on top */
      put(0.12, 0.47, 0, () => {
        b.use(pnt(), '#a8b0a8');
        for (let i = 0; i < 4; i++) {
          const a = PI / 4 + (i / 4) * TAU;
          b.bar(Math.sin(a) * 0.016, 0, Math.cos(a) * 0.016, Math.sin(a) * 0.009, 0.06, Math.cos(a) * 0.009, 0.0014, 4);
        }
        b.sphere(0, 0.072, 0, 0.02, 0.016, 0.02, 10, 6);
      });
      put(-0.9, -0.5, 0, () => {
        b.use(pnt(), '#b84a34');
        b.cyl(0, 0, 0, 0.004, 0.001, 0.13, 5);
        b.sphere(0, 0.132, 0, 0.0036);
      });
      // ---- bits of sponge, dipped in October
      b.use(cloth());
      const near = (x: number, z: number) =>
        Math.abs(z - river(x)) < half(x) * 0.95 ||
        shelf(x, z) > 0.2 ||
        (x > 0.66 && x < 0.95 && Math.abs(z - river(x)) < 0.2) ||
        (x > -0.15 && x < 0.2 && z > 0.05 && z < 0.4);
      for (let i = 0, n = 0; i < 700 && n < 215; i++) {
        const x = r.r(-L + 0.03, L - 0.03),
          z = r.r(-D + 0.03, D - 0.03);
        if (near(x, z)) continue;
        n++;
        const h = hgt(x, z),
          s = r.r(0.012, 0.021),
          pine = h > 0.24 ? r() < 0.7 : r() < 0.3;
        b.col(pine ? ['#3f5a38', '#4a6240', '#34503a'][n % 3] : ['#c8742c', '#a84a24', '#d8a034', '#8a5a2a', '#b85a2c'][n % 5]);
        if (pine) b.cyl(x, h - 0.004, z, s * 0.72, 0.001, s * 2.9, 6, { cap: false });
        else b.sphere(x, h + s * 0.7, z, s, s * 0.86, s, 6, 4);
      }
      // ---- paper flags on pins
      for (const [id_, x, z, yaw] of [
        ['f:old', -0.66, 0.23, 0.12],
        ['f:here', 0.42, 0.6, -0.1],
        ['f:dam', 0.98, 0.16, -0.15],
      ] as [string, number, number, number][])
        put(x, z, yaw, () => {
          b.use(chr(), '#c8c4b4');
          b.bar(0, 0, 0, 0, 0.115, 0, 0.0012, 4);
          art.hang(b, id_, 0.047, 0.1, 0, 0.092);
          b.push().ry(PI);
          b.use(pnt(), '#e8dcc0');
          b.pic(-0.047, 0.1, 0.0008, 0.092, 0.0184);
          b.pop();
        });
      b.pop();
      // ---- the card, and the wheel at the end of the table
      X.stands(b, art, 'w:model', -0.02, base + 0.062, D + 0.075, 0, 0.7, 0.34);
      b.use(wd(), '#5c3a20');
      b.box(-0.02, base - 0.055, D + 0.075, 0.38, 0.05, 0.06, { r: 0.01 });
      b.push().t(L + 0.17, 0, 0);
      b.use(wd(), '#6e4526');
      b.box(0, 0, 0, 0.24, 0.98, 0.3, { r: 0.015 });
      b.box(0, 0.98, 0, 0.28, 0.03, 0.34, { r: 0.01 });
      b.solid(0, 0, 0, 0.26, 1.0, 0.32, { nocam: true });
      b.use(blk(), '#3a3632');
      b.push()
        .t(0, 1.06, 0)
        .rz(-PI / 2);
      b.cyl(0, -0.05, 0, 0.034, 0.034, 0.1, 14);
      b.cyl(0, 0.05, 0, 0.044, 0.044, 0.01, 14);
      b.cyl(0, -0.06, 0, 0.044, 0.044, 0.01, 14);
      b.pop();
      for (const s of [1, -1]) b.box(s * 0.075, 1.0, 0, 0.014, 0.085, 0.05);
      b.use(mat(null, { rough: 0.9, key: 'museum-rope' }), '#c8b48c');
      b.bar(0, 1.06, -0.034, 0, H - 0.06, -0.034, 0.0058, 5);
      for (let i = 0; i < 6; i++) b.cyl(-0.04 + i * 0.016, 1.06, 0, 0.001, 0.001, 0.001, 3);
      at2(b, 0.124, 0.8, 0, PI / 2, () => art.hang(b, 'w:lake', 0, 0, 0.002, 0.26));
      b.use(chr(), X.BRASS);
      for (const [x, z] of [[0, -0.034] as [number, number]]) b.cyl(x, H - 0.06, z, 0.03, 0.045, 0.06, 12);
      b.pop();
      /* four roses in the ceiling where the chains go through */
      for (const [x, z] of CHAIN) b.cyl(x, H - 0.012, z, 0.02, 0.03, 0.012, 12);
      b.pop();
    },
  );
  // ---- the lights in the houses
  const lamps = new THREE.Group(),
    gl = q.build(lamps).children[0] as THREE.Mesh,
    total = (gl.geometry.index as THREE.BufferAttribute).count / 6;
  gl.geometry.setDrawRange(0, 0);
  gl.visible = false;
  w.scene.add(lamps);
  const mx = VALLEY.x + MISSING.x,
    mz = VALLEY.z + river(-0.55) - 0.005 + 0.012 * Math.sin(MISSING.x * 5) + MISSING.z,
    my = base + hgt(MISSING.x, mz - VALLEY.z),
    odd = new THREE.Group(),
    o = new Builder();
  o.use(lit);
  o.sphere(0, 0.016, 0, 0.0034, 0.0034, 0.0034, 8, 6);
  o.use(soft);
  o.push().rx(-PI / 2);
  o.cyl(0, 0, 0, 0.02, 0.02, 0, 14);
  o.pop();
  o.build(odd);
  const hl = halo('#ffcf80', 0.1, 0.5);
  hl.position.set(0, 0.016, 0);
  odd.add(hl);
  odd.position.set(mx, my, mz - 0.012);
  odd.visible = false;
  w.scene.add(odd);
  /* a little light in the street round it, by day as well */
  const lampAt = new THREE.Vector3(VALLEY.x + LAMP.x, base + hgt(LAMP.x, LAMP.z) + LAMP.h, VALLEY.z + LAMP.z - 0.007),
    shine = halo('#ffe6a8', 0.034, 0.55);
  shine.position.copy(lampAt);
  w.scene.add(shine);
  const under = w.light(VALLEY.x - 0.45, base + 0.24, VALLEY.z + 0.02, '#ffc878', 0.55, 1.5, { tag: 'a', pri: 0.5 });
  under.on = false;
  // ---- the lake itself: a sheet of blue plastic, cut out with a fretsaw
  const lake = new THREE.Group(),
    lb = new Builder(),
    water = mat(null, { rough: 0.07, transparent: true, opacity: 0.46, env: 1.7, key: 'museum-lake' });
  {
    const pts: [number, number, number][] = [],
      n = 74;
    for (let i = 0; i <= n; i++) {
      const x = -1.2 + (i / n) * 1.985,
        z0 = river(x);
      const go = (s: number) => {
        let z = z0;
        while (Math.abs(z) < D - 0.012 && hgt(x, z) < DOWN + 0.004) z += s * 0.004;
        return z;
      };
      pts.push([x, go(-1), go(1)]);
    }
    lb.cast = false;
    lb.use(water, '#3f86b8');
    const T = 0.0045;
    for (const [y, s] of [
      [T, 1],
      [0, -1],
    ]) {
      let p = -1;
      for (const [x, a, d] of pts) {
        const i = lb.v(x, y, a, 0, s, 0, 0, 0);
        lb.v(x, y, d, 0, s, 0, 0, 0);
        if (p >= 0) {
          if (s > 0) {
            lb.tri(p, p + 1, i + 1);
            lb.tri(p, i + 1, i);
          } else {
            lb.tri(p, i + 1, p + 1);
            lb.tri(p, i, i + 1);
          }
        }
        p = i;
      }
    }
    /* the edge of a sheet like that is always brighter than the rest */
    lb.use(mat(null, { rough: 0.3, emissive: '#3f9fd0', ei: 0.35, key: 'museum-lake-edge' }), '#8ccae8');
    for (let i = 0; i < pts.length - 1; i++) {
      const [x, a, d] = pts[i],
        [X1, A1_, D1] = pts[i + 1];
      lb.quad([x, 0, d], [X1, 0, D1], [X1, T, D1], [x, T, d]);
      lb.quad([X1, 0, A1_], [x, 0, a], [x, T, a], [X1, T, A1_]);
    }
    const [e, ea, ed] = pts[pts.length - 1],
      [f, fa, fd] = pts[0];
    lb.quad([e, 0, ed], [e, 0, ea], [e, T, ea], [e, T, ed]);
    lb.quad([f, 0, fa], [f, 0, fd], [f, T, fd], [f, T, fa]);
    lb.use(chr(), '#b8b4a8');
    const LEN = H - base - DOWN + 0.02;
    for (const [x, z] of CHAIN) {
      lb.cyl(x, T, z, 0.007, 0.007, 0.006, 8);
      lb.cyl(x, T, z, 0.0022, 0.0022, LEN, 4, { cap: false });
    }
  }
  lake.add(lb.build());
  lake.traverse((m: any) => (m.matrixAutoUpdate = true));
  lake.position.set(VALLEY.x, base + UP, VALLEY.z);
  w.scene.add(lake);
  // ---- the wheel
  const wheel = new THREE.Group(),
    wb = new Builder();
  wb.cast = false;
  wb.use(blk(), '#3a3632');
  wb.tube(
    Array.from({ length: 25 }, (_, i) => [0, Math.cos((i / 24) * TAU) * 0.135, Math.sin((i / 24) * TAU) * 0.135]),
    0.009,
    6,
    false,
  );
  for (let i = 0; i < 5; i++) wb.bar(0, 0, 0, 0, Math.cos((i / 5) * TAU) * 0.132, Math.sin((i / 5) * TAU) * 0.132, 0.0065, 5);
  wb.sphere(0, 0, 0, 0.018);
  wb.use(pnt(), '#a8302a');
  wb.bar(0.006, 0.135, 0, 0.07, 0.135, 0, 0.014, 9);
  wheel.add(wb.build());
  wheel.traverse((m: any) => (m.matrixAutoUpdate = true));
  wheel.position.set(VALLEY.x + L + 0.17 + 0.095, 1.06, VALLEY.z);
  w.scene.add(wheel);
  // ---- how it moves
  let k = 0,
    want = 0,
    vel = 0,
    shown = 0,
    late = 0;
  const V = {
    /** where the wheel is */
    at: wheel.position.clone(),
    /** the middle of the old town, on the table */
    town: new THREE.Vector3(VALLEY.x - 0.5, base + 0.05, VALLEY.z + 0.03),
    /** the place without a house: a good place for a moth */
    missing: new THREE.Vector3(mx, my + 0.006, mz - 0.012),
    /** the head of the street lamp that Onni never made */
    lamp: lampAt,
    /** true: down onto the town. false: up again */
    turn(down = true) {
      want = down ? 1 : 0;
    },
    /** at once */
    snap(down = true) {
      k = want = down ? 1 : 0;
      lay();
    },
    /** 0 it hangs, 1 it is a lake */
    get level() {
      return k;
    },
    get down() {
      return want > 0;
    },
    get moving() {
      return Math.abs(k - want) > 0.002;
    },
    /** how many lights are on under the water, 0 to 1 */
    get lights() {
      return shown / total;
    },
    /** the one light too many */
    get odd() {
      return odd.visible;
    },
    onTouch: null as null | (() => void),
    onOdd: null as null | (() => void),
  };
  const lay = () => {
    lake.position.y = base + lerp(UP, DOWN, k);
    wheel.rotation.x = k * TAU * 7;
  };
  w.ups.push((dt, t) => {
    if (k !== want) {
      /* it takes a moment to get going, and he has built in a brake */
      const d = want - k,
        top = 0.17 * clamp(Math.abs(d) * 9 + 0.12);
      vel = lerp(vel, Math.sign(d) * top, 1 - Math.exp(-dt * 3));
      k += vel * dt;
      if (Math.abs(want - k) < 0.0015 || (want - k) * d < 0) {
        k = want;
        vel = 0;
        if (k === 1) V.onTouch?.();
      }
      lay();
      lake.rotation.z = Math.sin(t * 2.3) * 0.004 * (1 - k);
      lake.rotation.x = Math.sin(t * 1.7 + 1) * 0.006 * (1 - k);
    }
    /* one window after another, and then the one that should not be there. It is also the last to go */
    const goal = k > 0.995 ? total : 0;
    if (shown !== goal) {
      shown = clamp(shown + Math.sign(goal - shown) * dt * (goal ? 26 : 60), 0, total);
      gl.geometry.setDrawRange(0, Math.floor(shown) * 6);
      gl.visible = shown >= 1;
      under.on = shown > total * 0.4;
    }
    late = goal && shown === total ? late + dt : goal ? 0 : Math.max(0, Math.min(late, 1.4) - dt);
    const on = late > (goal ? 1.6 : 0) && c.day !== 'after';
    if (on !== odd.visible) {
      odd.visible = on;
      if (on) V.onOdd?.();
    }
    if (odd.visible) odd.scale.setScalar(0.9 + 0.1 * Math.sin(t * 3.1) * Math.sin(t * 1.3));
  });
  return V;
}
const CHAIN: [number, number][] = [
  [-0.98, -0.02],
  [-0.78, 0.16],
  [0.42, 0.06],
  [0.52, -0.03],
];
const at2 = (b: Builder, x: number, y: number, z: number, yaw: number, f: () => void) => {
  b.push().t(x, y, z).ry(yaw);
  f();
  b.pop();
};
