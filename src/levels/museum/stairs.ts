// The way up: a landing, a flight of stairs with four mayors who share one nose, and a tall window. And what you see from up here.
import { lerp, PI, rng } from '../../core/util';
import { mat } from '../../gfx/materials';
import { at, chr, cloth, pnt, wd } from '../school/stuff';
import { type Ctx, DOOR, LOW } from './plan';
import * as X from './things';
export const LAND = { x0: 9.2, x1: 10.6, x2: 13.3, x3: 14.6, z0: -0.1, zm: 1.55, z1: 3.2, mid: -1.55 };
const N = 9;
export function stairs(c: Ctx) {
  const { w, art } = c,
    { x0, x1, x2, x3, z0, zm, z1, mid } = LAND,
    run = (x2 - x1) / N,
    drop = -mid / N;
  c.area(
    'stairs',
    (p) => p.x > 7.2 || (p.z > 0.2 && p.z < 3 && p.x > 1),
    (b) => {
      const stone = mat('concrete', { key: 'porchfloor' }),
        tread = (x: number, y: number, za: number, zb: number, W = run) => {
          b.use(stone, '#c4b8a0');
          b.box(x, y - 0.26, (za + zb) / 2, W + 0.002, 0.25, zb - za);
          b.use(wd(), '#8a5a34');
          b.box(x, y - 0.028, (za + zb) / 2, W + 0.03, 0.028, zb - za);
        };
      // ---- landing
      b.use(mat('plank', { rough: 0.9, key: 'museum-floor' }), '#b08458');
      b.quad([x0 - 0.2, 0, z1], [x1, 0, z1], [x1, 0, z0], [x0 - 0.2, 0, z0]);
      b.use(wd(), '#6e4526');
      b.box(x1 + 0.01, -0.3, (z0 + zm) / 2, 0.04, 0.3, zm - z0);
      b.use(mat('plaster', { bump: 0.4, key: 'school-wall' }), '#a89c84');
      b.quad([x0, -0.3, z0], [x1, -0.3, z0], [x1, -0.3, z1], [x0, -0.3, z1]);
      // ---- down to the half landing, and down again into the dark
      for (let i = 0; i < N; i++) {
        tread(x1 + (i + 0.5) * run, -(i + 1) * drop, zm + 0.04, z1);
        tread(x2 - (i + 0.5) * run, mid - (i + 1) * drop, z0, zm - 0.04);
      }
      b.use(mat('plank', { rough: 0.9, key: 'museum-floor' }), '#a07a50');
      b.quad([x2, mid + 0.001, z1], [x3, mid + 0.001, z1], [x3, mid + 0.001, z0], [x2, mid + 0.001, z0]);
      b.use(mat('tile', { rough: 0.9, key: 'museum-tile' }), '#6a5f50');
      b.quad([x0, LOW, z1], [x3, LOW, z1], [x3, LOW, z0], [x0, LOW, z0]);
      /* a carpet somebody has nailed to it since the war */
      b.use(mat('carpet', { rough: 1, key: 'museum-runner' }), '#8a3a34');
      for (let i = 0; i < N; i++) {
        const X_ = x1 + (i + 0.5) * run,
          y = -(i + 1) * drop;
        b.quad(
          [X_ - run / 2, y + 0.004, z1 - 0.32],
          [X_ + run / 2 + 0.017, y + 0.004, z1 - 0.32],
          [X_ + run / 2 + 0.017, y + 0.004, zm + 0.36],
          [X_ - run / 2, y + 0.004, zm + 0.36],
        );
        b.quad(
          [X_ - run / 2 + 0.004, y, z1 - 0.32],
          [X_ - run / 2 + 0.004, y, zm + 0.36],
          [X_ - run / 2 + 0.004, y + drop, zm + 0.36],
          [X_ - run / 2 + 0.004, y + drop, z1 - 0.32],
        );
      }
      // ---- banisters
      const baluster = (xa: number, ya: number, za: number, xb: number, yb: number, zb: number, n: number) => {
        b.use(pnt(), '#e0d4b8');
        for (let i = 0; i <= n; i++) {
          const u = i / n,
            X_ = lerp(xa, xb, u),
            Y = lerp(ya, yb, u),
            Z = lerp(za, zb, u);
          b.tube(
            [
              [X_, Y, Z],
              [X_, Y + 0.25, Z],
              [X_, Y + 0.45, Z],
              [X_, Y + 0.82, Z],
            ],
            (t) => 0.013 + 0.007 * Math.sin(t * PI * 2.4),
            6,
          );
        }
        b.use(wd(), '#5c3219');
        b.tube(
          [
            [xa, ya + 0.86, za],
            [xb, yb + 0.86, zb],
          ],
          0.032,
          8,
        );
      };
      baluster(x1 + 0.02, 0, z0 + 0.05, x1 + 0.02, 0, zm - 0.05, 10);
      baluster(x1 + 0.12, -0.05, zm, x2, mid + 0.02, zm, 14);
      baluster(x2 - 0.08, mid - 0.05, zm - 0.03, x1 + 0.2, LOW + 0.1, zm - 0.03, 12);
      b.use(wd(), '#5c3219');
      for (const [x, y, z, h] of [
        [x1 + 0.04, 0, zm, 1.06],
        [x2 + 0.04, mid, zm - 0.01, 1.06],
      ]) {
        b.box(x, y - 0.3, z, 0.1, h + 0.3, 0.1, { r: 0.01 });
        b.sphere(x, y + h + 0.05, z, 0.065, 0.065, 0.065, 12, 9);
      }
      // ---- our mayors. Hale, Hale, somebody else, Hale
      for (let i = 0; i < 4; i++) {
        const x = x1 + 0.36 + i * 0.72,
          y = 1.62 - (x - x1) * (drop / run);
        at(b, x, 0, z1, PI, () => {
          b.use(chr(), '#a8823c');
          for (const s of [1, -1]) {
            b.box(0, y + s * 0.235 - 0.025, 0.016, 0.44, 0.05, 0.032, { r: 0.008 });
            b.box(s * 0.195, y - 0.235, 0.016, 0.05, 0.47, 0.032, { r: 0.008 });
          }
          art.hang(b, 'mayor' + i, 0, y, 0.012, 0.35, 0.44);
        });
      }
      at(b, x1 - 0.12, 0, z1, PI, () => art.hang(b, 'w:mayors', 0, 1.46, 0.004, 0.44));
      // ---- a sign on an easel, so that people know they are in the right place
      at(b, x0 + 0.42, 0, z1 - 0.36, 1.2, () => {
        b.use(wd(), '#8a5a34');
        for (const s of [1, -1]) b.bar(s * 0.26, 0, 0.08, s * 0.05, 1.5, -0.05, 0.014, 6);
        b.bar(0, 0, -0.34, 0, 1.46, -0.06, 0.014, 6);
        b.push().t(0, 1.0, 0.03).rx(-0.095);
        b.box(0, -0.2, -0.012, 0.76, 0.4, 0.014, { r: 0.004 });
        b.box(0, -0.215, 0.006, 0.7, 0.018, 0.04);
        art.hang(b, 'w:welcome', 0, 0, 0.001, 0.72);
        b.pop();
        b.solid(0, 0, -0.1, 0.5, 1.4, 0.44, { nocam: true });
      });
      /* the doors stand open. They have stood open since the hinge */
      for (const s of [1, -1]) {
        const z = DOOR.z + s * (DOOR.w / 2),
          W = DOOR.w / 2;
        b.use(wd(), '#6a4a30');
        b.box(x0 + 0.05, 0.01, z + (s * W) / 2, 0.045, DOOR.h - 0.02, W - 0.02, { r: 0.004 });
        b.col('#54381f');
        for (const [y, h] of [
          [0.16, 0.7],
          [1.06, 1.04],
        ])
          b.box(x0 + 0.074, y, z + (s * W) / 2, 0.008, h, W - 0.2, { r: 0.003 });
        b.use(chr(), X.BRASS);
        b.sphere(x0 + 0.1, 1.0, z + s * (W - 0.08), 0.026);
      }
    },
  );
  w.light(13.7, 1.0, 1.55, '#c4d6e4', 7, 6, { tag: 'stairs', pri: 1.1 });
  // ---- to walk on
  const P = w.phys;
  P.box((x0 + x1) / 2 - 0.1, (z0 + z1) / 2, x1 - x0 + 0.2, z1 - z0, -0.3, 0);
  P.ramp((x1 + x2) / 2, (zm + z1) / 2, z1 - zm, x2 - x1, 0, mid, PI / 2);
  P.box((x2 + x3) / 2, (z0 + z1) / 2, x3 - x2, z1 - z0, mid - 0.3, mid);
  P.box((x1 + x2) / 2, zm, x2 - x1 + 0.1, 0.08, LOW, 0.9, 0, { nocam: true });
  P.box(x1 + 0.02, (z0 + zm) / 2, 0.08, zm - z0, LOW, 1, 0, { nocam: true });
  P.box(x2 - 0.03, (z0 + zm) / 2, 0.08, zm - z0, LOW, mid + 1, 0, { nocam: true });
}
/** roofs, October, and the lake behind them */
export function outside(c: Ctx) {
  const day = c.day;
  c.area(
    'out',
    (p) => p.y > -1.4,
    (b) => {
      const g = -4.4,
        r = rng(86);
      b.cast = b.recv = false;
      b.use(mat('grass', { rough: 1, key: 'museum-grass' }), '#8a7c50');
      b.quad([-120, g, 90], [90, g, 90], [90, g, -60], [-120, g, -60]);
      b.use(mat(null, { rough: 0.12, env: 1.3, key: 'museum-lakeview' }), day === 'after' ? '#7a96a4' : '#a08468');
      b.quad([-420, g + 0.1, 420], [200, g + 0.1, 420], [200, g + 0.1, 86], [-420, g + 0.1, 62]);
      b.quad([-420, g + 0.1, 420], [-116, g + 0.1, 80], [-116, g + 0.1, -160], [-420, g + 0.1, -160]);
      const house = (x: number, z: number, yaw: number, W: number, D: number, h: number, wall: string, roof: string, up = 0.5) => {
        b.push().t(x, g, z).ry(yaw);
        b.use(pnt(), wall);
        b.box(0, 0, 0, W, h, D);
        b.push()
          .t(0, h, 0)
          .ry(PI / 2);
        b.prism(
          [
            [-D / 2, 0],
            [D / 2, 0],
            [0, D * up],
          ],
          -W / 2,
          W / 2,
        );
        b.pop();
        b.col(roof);
        for (const s of [1, -1]) {
          b.push()
            .t(0, h + (D * up) / 2 + 0.05, (s * D) / 4)
            .rx(s * Math.atan(up * 2));
          b.box(0, 0, 0, W + 0.5, 0.12, Math.hypot(D / 2, D * up) + 0.35);
          b.pop();
        }
        b.col('#8a5a48');
        b.box(W * 0.28, h + D * up * 0.5, -D * 0.16, 0.6, D * up * 0.5 + 0.9, 0.6);
        b.col('#f0dca8');
        for (let i = 0; i < 3; i++) b.box(-W * 0.3 + i * W * 0.3, h * 0.55, D / 2 + 0.02, 0.9, 1.2, 0.04);
        b.pop();
      };
      house(3, 23, PI, 11, 8, 3.0, '#b8a07c', '#5a4a40', 0.36);
      house(16, 24, PI, 9, 8, 2.6, '#8a9a8c', '#4a4038', 0.36);
      house(-12, 25, PI, 10, 8, 2.8, '#a85a44', '#54443a', 0.36);
      house(-25, 21, PI + 0.1, 9, 7, 2.4, '#c8c0a8', '#5a4a40', 0.4);
      house(-30, 3, PI / 2, 10, 8, 2.9, '#c0b088', '#6a4a3a', 0.38);
      house(-31, -10, PI / 2, 9, 7, 2.6, '#90a09c', '#4a4038', 0.4);
      house(33, 1, -PI / 2, 10, 8, 2.8, '#c8c0a8', '#54443a', 0.38);
      house(34, 14, -PI / 2, 9, 7, 2.6, '#b07a54', '#4a4038', 0.4);
      /* a flat roof with a water tank, straight across */
      b.use(mat('brick', { key: 'museum-brick' }), '#c09078');
      b.box(-3, g, 41, 16, 4.6, 9);
      b.use(cloth());
      for (let i = 0; i < 46; i++) {
        const a = r() < 0.6,
          x = a ? r.r(-60, 40) : r.r(-62, -34),
          z = a ? r.r(30, 78) : r.r(-30, 60),
          s = r.r(1.8, 3.4);
        b.use(pnt(), '#4a3a2c');
        b.cyl(x, g, z, 0.22, 0.14, s * 1.3, 5, { cap: false });
        b.use(cloth(), ['#b8702c', '#8a4a24', '#a8862c', '#5a6a34', '#9a5a28'][i % 5]);
        b.sphere(x, g + s * 1.7, z, s, s * 1.05, s, 8, 6);
        b.sphere(x + s * 0.5, g + s * 1.35, z + s * 0.3, s * 0.66, s * 0.6, s * 0.66, 7, 5);
      }
      /* close by: a maple that taps on the window when it is windy */
      b.use(wd(), '#5a4634');
      b.tube(
        [
          [-9.8, g, 8.6],
          [-9.6, g + 3, 8.4],
          [-9.9, g + 5.4, 8.2],
        ],
        (t) => 0.24 - 0.1 * t,
        8,
      );
      for (let i = 0; i < 15; i++) {
        b.use(cloth(), ['#c8742c', '#b85a24', '#d89a34'][i % 3]);
        b.sphere(-9.8 + r.r(-1.7, 1.7), g + 5.4 + r.r(-0.9, 1.9), 8.4 + r.r(-1.4, 1.4), r.r(0.5, 0.9), r.r(0.4, 0.7), r.r(0.5, 0.9), 7, 5);
      }
      b.cast = b.recv = true;
    },
  );
}
