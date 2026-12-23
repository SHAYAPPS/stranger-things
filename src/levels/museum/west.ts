// The second room, round the glass schoolroom: the map, a pew, coats to try on, and the door to the stairs that go down and then down.
import * as THREE from 'three';
import { PI, rng, TAU } from '../../core/util';
import type { Builder } from '../../gfx/builder';
import { glow, mat } from '../../gfx/materials';
import { at, blk, chr, cloth, coat, pnt, radiator, wd } from '../school/stuff';
import { SelfDoor } from '../school/shell';
import { CASES } from './cases';
import { B0, B1, type Ctx, DEEP, H, N0, S0, WIN } from './plan';
import * as X from './things';
export const MAP = { x: -4.3, y: 1.55, w: 1.6 },
  PEW = { x: -0.5, z: -0.74, w: 1.56 },
  RACK = { x: -1.12, z: N0 + 0.36 };
export function west(c: Ctx, lens: THREE.Material, strip: THREE.Material) {
  const { w, art, glass } = c;
  c.area(
    'b',
    (p) => p.y > -1.7 && (p.x < 0.3 || (p.z > -2.2 && p.x < 9.1)),
    (b) => {
      // ---- the map, with a lamp of its own, and under it forty years of minutes that nobody has read
      at(b, MAP.x, 0, S0, PI, () => {
        const W = MAP.w,
          h = W / art.ratio('map'),
          y = MAP.y;
        b.use(wd(), '#3a2416');
        for (const s of [1, -1]) {
          b.box(0, y + (s * (h + 0.05)) / 2 - 0.03, 0.02, W + 0.12, 0.06, 0.04, { r: 0.01 });
          b.box((s * (W + 0.05)) / 2, y - h / 2, 0.02, 0.06, h, 0.04, { r: 0.01 });
        }
        art.hang(b, 'map', 0, y, 0.012, W);
        b.cast = b.recv = false;
        b.use(glass.m);
        b.pic(0, y, 0.027, W, h);
        b.cast = b.recv = true;
        b.use(chr(), X.BRASS);
        for (const s of [1, -1])
          b.tube(
            [
              [s * 0.34, y + h / 2 + 0.05, 0.02],
              [s * 0.34, y + h / 2 + 0.17, 0.08],
              [s * 0.34, y + h / 2 + 0.18, 0.24],
            ],
            0.006,
            6,
          );
        b.push()
          .t(-0.5, y + h / 2 + 0.175, 0.25)
          .rz(-PI / 2);
        b.cyl(0, 0, 0, 0.024, 0.024, 1.0, 10);
        b.pop();
        b.use(strip);
        b.box(0, y + h / 2 + 0.146, 0.25, 0.94, 0.006, 0.024);
        b.use(wd(), '#6e4526');
        b.box(0, 0.05, 0.17, 1.7, 0.026, 0.3);
        b.box(0, 0.4, 0.17, 1.66, 0.022, 0.28);
        b.box(0, 0.76, 0.17, 1.76, 0.03, 0.34, { r: 0.008 });
        b.box(0, 0.0, 0.01, 1.7, 0.78, 0.018);
        for (const s of [-0.84, -0.28, 0.28, 0.84]) b.box(s, 0, 0.17, 0.028, 0.76, 0.32);
        const r = rng(214);
        for (const y0 of [0.076, 0.422])
          for (let k = 0; k < 3; k++) {
            let x = -0.82 + k * 0.56;
            const e = x + 0.51;
            while (x < e - 0.05) {
              const t = r.r(0.026, 0.05),
                q = r.r(0.23, 0.29);
              if (r() < 0.93) {
                b.use(mat(null, { rough: 0.6, key: 'museum-book' }), ['#5a2430', '#3a4a42', '#6a5230', '#2f3a4a', '#4a3a2c'][r.i(0, 4)]);
                b.box(x + t / 2, y0, 0.17, t - 0.003, q, 0.22);
                b.col('#c8a860');
                b.box(x + t / 2, y0 + q * 0.7, 0.281, t * 0.8, 0.012, 0.001);
              }
              x += t;
            }
          }
        X.stands(b, art, 'w:map', -0.5, 0.835, 0.22, 0, 0.5, 0.34);
        /* a glass for reading small print. Somebody uses it */
        b.use(chr(), X.BRASS);
        b.push().t(0.38, 0.792, 0.2).ry(0.5);
        b.tube(
          Array.from({ length: 19 }, (_, i) => [Math.sin((i / 18) * TAU) * 0.045, 0.004, Math.cos((i / 18) * TAU) * 0.045]),
          0.005,
          5,
          false,
        );
        b.use(wd(), '#3a2416');
        b.bar(0, 0.006, 0.05, 0, 0.006, 0.15, 0.0085, 7);
        b.pop();
        b.solid(0, 0, 0.17, 1.74, 0.8, 0.33, { nocam: true });
      });
      // ---- what they were told
      at(b, -0.75, 0, S0, PI, () => {
        b.use(wd(), '#3a2416');
        b.box(0, 1.29, 0.01, 0.48, 0.62, 0.02, { r: 0.006 });
        art.hang(b, 'notice', 0, 1.6, 0.0215, 0.42);
        art.hang(b, 'w:navy', 0, 1.17, 0.004, 0.27);
      });
      // ---- the pew
      at(b, PEW.x, 0, PEW.z, -PI / 2, () => {
        const W = PEW.w;
        b.use(wd(), '#5c3a20');
        for (const s of [1, -1]) {
          b.push()
            .t((s * W) / 2, 0, 0)
            .ry(-PI / 2);
          b.prism(
            [
              [-0.21, 0],
              [0.23, 0],
              [0.2, 0.42],
              [-0.03, 0.47],
              [-0.13, 0.72],
              [-0.17, 0.96],
              [-0.23, 0.96],
              [-0.23, 0.5],
            ],
            -0.022,
            0.022,
          );
          b.pop();
        }
        b.col('#7a5030');
        b.box(0, 0.42, 0.02, W - 0.03, 0.032, 0.4, { r: 0.01 });
        b.push().t(0, 0.68, -0.185).rx(-0.12);
        b.box(0, -0.22, 0, W - 0.03, 0.46, 0.024, { r: 0.008 });
        b.pop();
        b.box(0, 0.92, -0.21, W - 0.02, 0.03, 0.06, { r: 0.01 });
        /* a hymn number, still up */
        b.col('#4a3020');
        b.box(0, 0.24, 0.09, W - 0.03, 0.12, 0.02);
        b.solid(0, 0, -0.02, W + 0.04, 0.95, 0.42, { nocam: true });
        art.hang(b, 'w:pew', 0.32, 1.32, -0.29, 0.3);
      });
      // ---- a pan for cooking from the next room
      at(b, B0 + 0.012, 1.62, -0.62, PI / 2, () => {
        X.warmer(b);
        b.use(chr(), '#8a867c');
        b.sphere(0, 0.49, 0.02, 0.008);
      });
      X.caseCard(
        b,
        art,
        CASES.find((k) => k.id === 'warmer')!,
        0.25,
      );
      at(b, B0 + 0.14, 0, WIN.west, PI / 2, () => radiator(b, 17, 0.62, '#b8ac90'));
      at(b, WIN.b[1], 0, S0 - 0.14, PI, () => radiator(b, 15, 0.62, '#b8ac90'));
      // ---- you may try one on
      at(b, RACK.x, 0, RACK.z, 0, () => {
        b.use(chr(), '#8a867c');
        for (const s of [1, -1]) {
          b.bar(s * 0.72, 0.03, 0, s * 0.72, 1.62, 0, 0.014, 7);
          b.bar(s * 0.72, 0.03, -0.24, s * 0.72, 0.03, 0.24, 0.014, 7);
        }
        b.bar(-0.72, 1.62, 0, 0.72, 1.62, 0, 0.014, 7);
        b.bar(-0.72, 0.14, 0, 0.72, 0.14, 0, 0.009, 6);
        ['#4a3a2c', '#6a3a34', '#3a4a42', '#7a6a4a', '#3f4a5a'].forEach((q, i) => {
          const x = -0.56 + i * 0.235 + (i === 4 ? 0.16 : 0);
          b.push()
            .t(x, 1.57, 0)
            .ry(PI / 2 + [0.2, -0.12, 0.25, 0.02, -0.3][i])
            .t(0, 0, -0.1);
          coat(b, q, { L: 0.78 - (i % 3) * 0.08, W: 0.2, seed: 40 + i });
          b.pop();
          b.use(chr(), '#c8c4b4');
          b.tube(
            [
              [x, 1.55, 0],
              [x, 1.6, 0],
              [x + 0.012, 1.64, 0],
              [x, 1.65, 0],
            ],
            0.003,
            4,
          );
        });
        /* one hanger is empty */
        b.use(wd(), '#a8713c');
        b.push().t(0.43, 1.53, 0).ry(1.35);
        for (const s of [1, -1]) b.bar(0, 0.02, 0, s * 0.19, -0.04, 0, 0.0085, 6);
        b.pop();
        X.stands(b, art, 'w:coats', 0.2, 1.8, 0.02, 0, 0.12, 0.34);
        b.use(chr(), '#8a867c');
        for (const s of [1, -1]) b.bar(0.2 + s * 0.1, 1.62, 0, 0.2 + s * 0.1, 1.745, 0.01, 0.005, 5);
        b.solid(0, 0, 0, 1.5, 1.7, 0.4, { nocam: true });
        /* boots nobody has tried on */
        b.use(mat(null, { rough: 0.35, key: 'rubber' }), '#2a2622');
        for (const [x, s] of [
          [-0.3, 1],
          [-0.17, 1],
        ]) {
          b.cyl(x, 0.02, 0.02, 0.045 * s, 0.055, 0.26, 10);
          b.box(x, 0, 0.07, 0.09, 0.07, 0.24, { r: 0.03 });
        }
      });
      // ---- a mirror, or what is left of it
      at(b, B1, 0, -2.72, -PI / 2, () => {
        b.use(wd(), '#6a4a2c');
        for (const s of [1, -1]) {
          b.box(s * 0.27, 0.72, 0.02, 0.07, 1.12, 0.04, { r: 0.012 });
          b.box(0, 1.28 + s * 0.56 - 0.035, 0.02, 0.6, 0.07, 0.04, { r: 0.012 });
        }
        b.sphere(0, 1.9, 0.02, 0.1, 0.05, 0.02, 12, 6);
        b.col('#8a6a4a');
        b.pic(0, 1.28, 0.004, 0.5, 1.08);
        b.use(mat(null, { rough: 0.02, metal: 1, env: 1.5, key: 'museum-mirror' }), '#c8d0cc');
        b.prism(
          [
            [-0.235, 0.755],
            [0.05, 0.755],
            [-0.04, 0.93],
            [-0.12, 0.98],
            [-0.235, 1.3],
          ],
          0.006,
          0.01,
        );
        b.prism(
          [
            [0.235, 1.8],
            [0.12, 1.8],
            [0.17, 1.62],
            [0.235, 1.58],
          ],
          0.006,
          0.01,
        );
        art.hang(b, 'w:mirror', 0.04, 1.42, 0.0055, 0.31);
      });
      // ---- a chair with a past
      at(b, B0 + 0.5, 0, S0 - 0.42, 2.45, () => {
        b.use(wd(), '#5c2f1c');
        const leg = (x: number, z: number, y0 = 0) =>
          b.tube(
            [
              [x * 1.12, y0, z * 1.12],
              [x * 0.98, 0.14, z * 0.98],
              [x * 1.08, 0.3, z * 1.06],
              [x, 0.42, z],
            ],
            (t) => 0.012 + 0.008 * Math.sin(t * PI),
            7,
          );
        leg(-0.17, 0.17);
        leg(-0.17, -0.17);
        leg(0.17, -0.17);
        leg(0.17, 0.17, 0.085);
        /* the fourth leg stands on the minutes of 1961 */
        b.use(mat(null, { rough: 0.6, key: 'museum-book' }), '#3a4a42');
        b.box(0.2, 0, 0.2, 0.17, 0.045, 0.22);
        b.col('#5a2430');
        b.box(0.2, 0.045, 0.19, 0.16, 0.038, 0.21);
        b.use(wd(), '#5c2f1c');
        b.box(0, 0.415, 0, 0.42, 0.03, 0.4, { r: 0.012 });
        b.use(cloth(), '#7a3a42');
        /* there is a dent in it */
        b.surf(12, 10, (u, v) => {
          const x = (u - 0.5) * 0.36,
            z = (v - 0.5) * 0.34;
          return [x, 0.446 + 0.035 * Math.min(1, 6 * Math.min(u, 1 - u, v, 1 - v)) - 0.045 * Math.exp(-(x * x + z * z) / 0.011), -z];
        });
        b.use(wd(), '#5c2f1c');
        b.tube(
          [
            [-0.17, 0.43, -0.18],
            [-0.19, 0.72, -0.24],
            [-0.12, 0.95, -0.28],
            [0, 0.99, -0.29],
            [0.12, 0.95, -0.28],
            [0.19, 0.72, -0.24],
            [0.17, 0.43, -0.18],
          ],
          0.016,
          7,
        );
        b.tube(
          [
            [-0.18, 0.68, -0.23],
            [0, 0.74, -0.255],
            [0.18, 0.68, -0.23],
          ],
          0.012,
          6,
        );
        b.solid(0, 0, 0, 0.44, 0.9, 0.44, { nocam: true });
        /* a cord from arm to arm, with the card on it */
        b.use(cloth(), '#7a2430');
        b.tube(
          [
            [-0.19, 0.72, -0.24],
            [-0.12, 0.62, 0.04],
            [0, 0.585, 0.13],
            [0.12, 0.62, 0.04],
            [0.19, 0.72, -0.24],
          ],
          0.007,
          6,
        );
        art.hang(b, 'w:chair', 0, 0.535, 0.142, 0.22);
      });
      X.pendant(b, lens, B_LAMP[0], 2.5, B_LAMP[1], H);
    },
  );
  glass.lamp(2, B_LAMP[0], 2.5, B_LAMP[1]);
  const lamp = w.light(B_LAMP[0], 2.42, B_LAMP[1], '#ffdba6', 7.0, 6.2, { tag: 'b', pri: 1.4 }),
    map = w.light(MAP.x, MAP.y + 0.78, S0 - 0.52, '#ffe2b0', 2.6, 2.7, { tag: 'b', pri: 1.2 });
  return { lamp, map, archive: archive(c) };
}
export const B_LAMP: [number, number] = [-3.05, 1.35];
/** down, and then down */
function archive(c: Ctx) {
  const { w, sh, art } = c,
    x0 = B0 - 0.2,
    n = 11,
    run = 0.255,
    drop = 0.2,
    z0 = DEEP.z - 0.48,
    z1 = DEEP.z + 0.48,
    x1 = x0 - n * run,
    low = -n * drop,
    bulb = glow('#ffdf9c', 3),
    seen = (p: THREE.Vector3) => p.x < -4.4 && p.z > -1.3;
  c.area('deep', seen, (b) => {
    const wash = mat('brick', { bump: 0.7, key: 'museum-cellar' }),
      stone = mat('concrete', { key: 'porchfloor' });
    // ---- whitewashed brick, a long time ago
    b.use(wash, '#d8d0bc');
    const T = (wash as any).tile || 1,
      wall = (z: number, s: number) => {
        /* follows the stairs down */
        const N = 8;
        for (let i = 0; i < N; i++) {
          const a = x0 + ((x1 - 1.5 - x0) * i) / N,
            d = x0 + ((x1 - 1.5 - x0) * (i + 1)) / N,
            f = (x: number) => Math.max(low, ((x - x0) / run) * drop * 1),
            ya = f(a) - 0.05,
            yd = f(d) - 0.05,
            ta = 2.4 + Math.max(low, ((a - x0) / run) * drop * 0.86),
            td = 2.4 + Math.max(low, ((d - x0) / run) * drop * 0.86),
            k = 1 - 0.5 * (i / N),
            q = [
              [a, ya, z],
              [a, ta, z],
              [d, td, z],
              [d, yd, z],
            ].map(([x, y, Z], j) => b.v(x, y, Z, 0, 0, s, x / T, y / T, k * (j === 0 || j === 3 ? 0.7 : 1)));
          if (s > 0) {
            b.tri(q[3], q[0], q[1]);
            b.tri(q[3], q[1], q[2]);
          } else {
            b.tri(q[0], q[3], q[2]);
            b.tri(q[0], q[2], q[1]);
          }
        }
      };
    wall(z0, 1);
    wall(z1, -1);
    /* the ceiling comes down with you */
    b.col('#b8b09c');
    const t0 = 2.4,
      t1 = 2.4 + low * 0.86;
    b.quad([x0, t0, z0], [x0, t0, z1], [x1, t1, z1], [x1, t1, z0]);
    b.quad([x1, t1, z0], [x1, t1, z1], [x1 - 1.5, t1, z1], [x1 - 1.5, t1, z0]);
    /* at the bottom it turns, and that is all you see */
    b.col('#3a362e');
    b.quad([x1 - 1.5, low, z1], [x1 - 1.5, low, z0], [x1 - 1.5, t1, z0], [x1 - 1.5, t1, z1]);
    b.use(blk(), '#050505');
    b.quad([x1 - 1.45, low, z0 + 0.012], [x1 - 0.55, low, z0 + 0.012], [x1 - 0.55, low + 1.95, z0 + 0.012], [x1 - 1.45, low + 1.95, z0 + 0.012]);
    // ---- steps, hollow in the middle
    for (let i = 0; i < n; i++) {
      const X_ = x0 - (i + 0.5) * run,
        y = -(i + 1) * drop;
      b.use(stone, '#b8b0a0');
      b.box(X_, y - 0.3, DEEP.z, run + 0.004, 0.27, z1 - z0);
      b.use(wd(), '#8a6a48');
      b.surf(
        8,
        1,
        (u, v) => {
          const z = z0 + 0.02 + u * (z1 - z0 - 0.04);
          return [X_ + (v - 0.5) * (run + 0.03), y - 0.012 * Math.exp(-Math.pow((u - 0.5) / 0.2, 2)), z];
        },
        { us: 1, vs: 0.3, flip: true },
      );
      b.box(X_ - run / 2 - 0.006, y - 0.035, DEEP.z, 0.012, 0.034, z1 - z0 - 0.02);
    }
    b.use(stone, '#a8a090');
    b.box(x1 - 0.75, low - 0.2, DEEP.z, 1.5, 0.2, z1 - z0);
    b.use(wd(), '#6e4526');
    b.bar(x0 - 0.1, 0.82, z1 - 0.06, x1, low + 0.86, z1 - 0.06, 0.02, 7);
    b.use(chr(), '#8a867c');
    for (const u of [0.08, 0.5, 0.92]) {
      const X_ = x0 - 0.1 + (x1 - x0 + 0.1) * u;
      b.box(X_, 0.82 + (low + 0.04) * u - 0.03, z1 - 0.03, 0.02, 0.05, 0.06);
    }
    /* one bulb, one string */
    b.use(blk(), '#1c1a18');
    b.bar(x0 - 1.3, 2.4 + low * 0.86 * (1.3 / (n * run)), DEEP.z, x0 - 1.3, 1.2, DEEP.z, 0.004, 5);
    b.cyl(x0 - 1.3, 1.16, DEEP.z, 0.018, 0.022, 0.05, 9);
    b.use(bulb);
    b.sphere(x0 - 1.3, 1.12, DEEP.z, 0.032, 0.04, 0.032, 12, 9);
    b.use(cloth(), '#e8dcc0');
    b.bar(x0 - 1.28, 1.14, DEEP.z + 0.02, x0 - 1.28, 0.62, DEEP.z + 0.03, 0.0016, 4);
    b.sphere(x0 - 1.28, 0.61, DEEP.z + 0.03, 0.009);
  });
  w.light(x0 - 1.3, 1.02, DEEP.z, '#ffd090', 2.6, 3.4, { tag: 'deep', pri: 1.1 });
  /* walkable: a ramp under the steps, and a floor at the end */
  w.phys.ramp((x0 + x1) / 2, DEEP.z, z1 - z0, n * run, low, 0, PI / 2);
  w.phys.box(x1 - 0.75, DEEP.z, 1.5, z1 - z0, low - 0.4, low);
  for (const z of [z0 - 0.05, z1 + 0.05]) w.phys.box((x0 + x1 - 1.5) / 2, z, x0 - x1 + 1.5, 0.1, low - 0.2, 2.4);
  w.phys.box(x1 - 1.55, DEEP.z, 0.1, 1.2, low - 0.2, 0.4);
  void sh;
  // ---- the door
  const door = new SelfDoor(w, B0 - 0.1, 0, DEEP.z, PI / 2, {
    w: DEEP.w - 0.02,
    h: DEEP.h - 0.01,
    dir: -1,
    near: 0,
    cast: true,
    paint: (b, W, D) => {
      b.use(wd(), '#5c4a34');
      b.box(W / 2, 0.006, 0, W, D - 0.008, 0.045, { r: 0.004 });
      for (const s of [1, -1]) {
        b.col('#4a3a28');
        for (const [y, h] of [
          [0.14, 0.62],
          [0.92, 0.94],
        ])
          b.box(W / 2, y, s * 0.02, W - 0.24, h, 0.012, { r: 0.006 });
        b.use(chr(), X.BRASS);
        b.sphere(W - 0.075, 0.96, s * 0.055, 0.026);
        b.cyl(W - 0.075, 0.955, s * 0.03, 0.01, 0.01, 0.01, 8);
        b.box(W - 0.075, 0.9, s * 0.0235, 0.045, 0.14, 0.004);
        b.use(wd(), '#5c4a34');
      }
      art.hang(b, 'w:archive', W / 2, 1.5, 0.0275, 0.46);
    },
  });
  door.auto = false;
  return {
    door,
    /** out of the room and down */
    open() {
      door.open(1.5);
    },
    close() {
      door.close();
    },
    low,
    x1,
  };
}
