// The garage under the loft: Ray's. Everything has a place, the outline of the place is painted on the wall, and half of it is somewhere else.
import * as THREE from 'three';
import * as N from '../../kit/int';
import { Builder } from '../../gfx/builder';

import { mat } from '../../gfx/materials';
import { parkedCar } from '../../kit/cars';
import { calendar, current, type Day } from '../../kit/current';
import { cut, stick as put } from '../../kit/signs';
import { lerp, PI, rng, TAU, V } from '../../core/util';
import type { LightDef, World } from '../../core/world';
import { F, LoftV, X, Z } from './plan';
import { lit, M } from './mats';
import { stick } from './paper';
import { jar, slats } from './attic';
import { bayDoor } from './shell';
import { type Basin, hillWall } from './basin';
type B = Builder;
/** the Marrow Current of a day, and the calendar from the feed store: the same ones as everywhere else in town */
const front = (d: Day) => cut('garage-current-' + d, 330, 440, (g, w, h) => current(g, w, h, d));
const october = (v: LoftV) =>
  cut('garage-october-' + v, 330, 440, (g, w, h) =>
    calendar(
      g,
      w,
      h,
      ({ mon: 'mon', tue: 'mon', night: 'mon', sat: 'sat', week: 'sun' } as const)[v],
      v === 'week' ? { 24: 'lanterns', 31: 'again' } : { 24: 'lanterns' },
    ),
  );
/** a tyre lying flat (or standing, if somebody turned the builder first). One that lies under another has no inside: nobody can see it */
export function tyre(b: B, x: number, y: number, z: number, r = 0.33, t = 0.21, under = false) {
  b.push().t(x, y, z);
  b.use(M.rubber(), '#24221e');
  const wall = [[r * 0.8, 0], [r * 0.96, t * 0.16], [r, t * 0.3], [r, t * 0.7], [r * 0.96, t * 0.84], [r * 0.8, t]], // prettier-ignore
    well = [
      [r * 0.62, t - 0.01],
      [r * 0.56, t * 0.8],
      [r * 0.56, t * 0.2],
      [r * 0.62, 0.01],
    ];
  b.lathe(0, 0, 0, under ? wall : [[r * 0.62, 0.01], ...wall, ...well], under ? 22 : 26);
  b.pop();
}
/** a dish somebody's mother brought, with foil on it and a name on tape */
function dish(b: B, x: number, y: number, z: number, yaw: number, k: number, foil = true) {
  b.push().t(x, y, z).ry(yaw);
  b.use(mat(null, { rough: 0.25, key: 'china' }), ['#c87a3a', '#e4dcc4', '#5a7a6a', '#a83a2c'][k % 4]);
  b.box(0, 0, 0, 0.32, 0.065, 0.22, { r: 0.018 });
  b.box(0, 0.045, 0, 0.4, 0.012, 0.09, { r: 0.004 });
  if (foil) {
    b.use(M.chrome(), '#c8c8c4');
    b.box(0, 0.062, 0, 0.33, 0.012, 0.23, { r: 0.004 });
  }
  b.push()
    .t(0.02, 0.0755, 0.02)
    .rx(-PI / 2);
  stick(b, 'dish' + (k % 5), 0, 0, 0, 0.17, 0.06);
  b.pop();
  b.pop();
}
export interface Garage {
  lamps: Record<'bench' | 'desk' | 'pit', LightDef>;
  /** the telephone, the radio, the tin can, the stove, the wall of keys, the frog, the calendar */
  p: Record<'phone' | 'radio' | 'can' | 'stove' | 'keys' | 'frog' | 'calendar' | 'bench' | 'cooler' | 'photo' | 'prices' | 'jobs', THREE.Vector3>;
  /** where one washes one's hands */
  basin: Basin;
  frog: { g: THREE.Object3D; hop(): void };
  /** the niche behind the parts shelf, and the lane that leads to it */
  den: { p: THREE.Vector3; under: THREE.Vector3; block: { off?: boolean } };
  /** the pick-up lamp, or null when the truck is out */
  truck: { p: THREE.Vector3; yaw: number } | null;
}
export function garage(w: World, v: LoftV): Garage {
  const b = w.b,
    r = rng(77),
    here = v === 'mon' || v === 'sat' || v === 'week',
    day = v === 'mon' || v === 'tue' || v === 'sat',
    skyC = { mon: '#e8dcc0', tue: '#c8d0d0', sat: '#dce4e8', week: '#5a5478', night: '#2c3a5a' }[v],
    glass = lit(skyC, v === 'night' ? 0.4 : v === 'week' ? 0.6 : 1.1);
  bayDoor(w, -2.6, v === 'tue' ? 0.5 : 0, '#5a7068', { sky: glass });
  bayDoor(w, 2.6, 0, '#5a7068', { sky: glass });
  // ---------- the truck
  let truck: Garage['truck'] = null;
  if (here) {
    parkedCar(b, 'wrecker', '#2f5a4a', -2.6, 0.001, 1.25, 0);
    truck = { p: V(-2.6, 0, 1.25), yaw: 0 };
    if (v === 'sat') {
      /* it has been in the lake. It has kept some */
      const g = ['#3f5a34', '#5a6a3a', '#2f4a34'];
      for (let i = 0; i < 26; i++) {
        b.use(M.cloth(), g[i % 3]);
        const x = -2.6 + r.r(-0.96, 0.96),
          z = 1.25 + r.r(-2.4, 2.6),
          s = Math.abs(x + 2.6) > 0.8 ? 1.0 : 1.32;
        b.push()
          .t(x, s - r.r(0.15, 0.5), z)
          .ry(r.r(0, 6));
        b.box(0, 0, 0, 0.02, r.r(0.1, 0.34), 0.004);
        b.pop();
      }
    }
  } else {
    /* a shape on the floor where it stands, and a pan for what it leaves */
    b.use(M.steel(), '#6a6a60');
    b.lathe(
      -2.6,
      0.002,
      2.6,
      [
        [0.2, 0],
        [0.23, 0.05],
        [0.22, 0.05],
        [0.19, 0.01],
        [0.001, 0.01],
      ],
      20,
    );
    b.use(mat(null, { rough: 0.06, metal: 0.3, env: 1.6, key: 'pitwater' }), '#0c0b0a');
    b.cyl(-2.6, 0.014, 2.6, 0.2, 0.2, 0.002, 18);
  }
  /* oil, where trucks have stood since 1924 */
  b.use(mat(null, { rough: 0.35, transparent: true, opacity: 0.5, decal: true, key: 'oil' }), '#0e0c0a');
  b.cast = false;
  for (let i = 0; i < 9; i++) {
    const x = -2.6 + r.r(-0.9, 0.9),
      z = r.r(0.4, 3.6),
      R = r.r(0.06, 0.3);
    b.push().t(x, 0.004 + i * 0.0004, z);
    b.surf(
      14,
      1,
      (u, k) => [Math.sin(u * TAU) * R * k * (1 + 0.16 * Math.sin(u * 19 + i)), 0, Math.cos(u * TAU) * R * k * (1 + 0.12 * Math.cos(u * 25 + i))],
      { closed: true },
    );
    b.pop();
  }
  b.cast = true;
  // ---------- the workbench along the back
  const bx0 = -3.55,
    bx1 = -1.3,
    bz = -Z + 0.36;
  b.use(M.wood(), '#8f6f48');
  for (let i = 0; i < 3; i++) b.box((bx0 + bx1) / 2, 0.92, bz - 0.23 + i * 0.235, bx1 - bx0, 0.05, 0.228, { r: 0.005 });
  b.col('#7a5c3a');
  b.box((bx0 + bx1) / 2, 0.83, bz + 0.33, bx1 - bx0, 0.09, 0.03);
  for (const x of [bx0 + 0.05, bx1 - 0.05]) for (const z of [bz - 0.3, bz + 0.3]) b.box(x, 0, z, 0.09, 0.92, 0.09);
  w.phys.box((bx0 + bx1) / 2, bz, bx1 - bx0, 0.72, 0.925, 1.0, 0, { nocam: true });
  for (const x of [bx0 + 0.05, bx1 - 0.05]) w.phys.box(x, bz + 0.3, 0.09, 0.09, 0, 0.92, 0, { nocam: true });
  w.phys.box(bx1 - 0.05, bz - 0.12, 0.09, 0.5, 0, 0.92, 0, { nocam: true });
  /* a blanket hangs down in front, except where somebody goes in and out */
  b.use(M.drape(), '#6a5a48');
  b.surf(
    26,
    3,
    (u, k) => {
      const x = lerp(bx0 + 0.02, -2.42, u);
      return [x, 0.9 - k * (0.82 - 0.06 * Math.sin(u * 7)), bz + 0.345 + 0.022 * Math.sin(u * 34) * k + 0.03 * Math.sin(u * 9) * k];
    },
    { us: 1.2, vs: 0.9 },
  );
  w.phys.box((bx0 - 2.42) / 2, bz + 0.34, -2.42 - bx0, 0.05, 0, 0.92, 0, { nocam: true });
  /* on it: a vice, a grinder, tins, a gasket, Tuesday's thermos */
  b.use(mat(null, { rough: 0.5, key: 'canoe' }), '#3a5a6a');
  b.push().t(-1.6, 0.97, bz + 0.22);
  b.box(0, 0, 0, 0.16, 0.05, 0.16, { r: 0.01 });
  b.box(0, 0.05, 0, 0.11, 0.1, 0.12, { r: 0.012 });
  b.box(0, 0.05, 0.14, 0.11, 0.1, 0.05, { r: 0.012 });
  b.use(M.chrome(), '#a8a49a');
  b.box(0, 0.15, 0.03, 0.13, 0.03, 0.03);
  b.box(0, 0.15, 0.11, 0.13, 0.03, 0.03);
  b.bar(0, 0.1, 0.16, 0, 0.1, 0.26, 0.013, 8);
  b.bar(-0.1, 0.1, 0.25, 0.1, 0.1, 0.25, 0.006, 6);
  b.pop();
  b.use(M.dark(), '#2a2c2a');
  b.push()
    .t(-2.05, 0.97, bz - 0.1)
    .rz(PI / 2);
  b.cyl(0.09, -0.12, 0, 0.055, 0.055, 0.24, 14);
  b.use(M.steel(), '#9a968a');
  for (const s of [-0.16, 0.13]) b.cyl(0.09, s, 0, 0.075, 0.075, 0.03, 18);
  b.pop();
  b.use(M.dark(), '#2a2c2a');
  b.box(-2.05, 0.97, bz - 0.1, 0.14, 0.04, 0.12);
  for (let i = 0; i < 5; i++) {
    const c = ['#a83226', '#d9a03a', '#3f6a5a', '#8a8478', '#2f4a6a'][i];
    b.use(M.paint(), c);
    b.cyl(-3.36 + i * 0.135, 0.97, bz - 0.24, 0.052, 0.052, 0.12 + (i % 2) * 0.02, 14);
    b.use(M.chrome(), '#b8b4a8');
    b.cyl(-3.36 + i * 0.135, 1.09 + (i % 2) * 0.02, bz - 0.24, 0.053, 0.053, 0.006, 14);
  }
  b.push()
    .t(-3.22, 0.971, bz + 0.05)
    .ry(0.3);
  b.use(M.card(), '#b8a078');
  b.box(0, 0, 0, 0.34, 0.003, 0.22);
  b.use(M.steel(), '#5a5650');
  b.lathe(
    0.02,
    0.003,
    0.0,
    [
      [0.03, 0],
      [0.09, 0.002],
      [0.092, 0.03],
      [0.05, 0.034],
      [0.03, 0.03],
    ],
    18,
  );
  b.pop();
  b.use(M.steel(), '#3f6a5a');
  b.cyl(-2.55, 0.97, bz + 0.16, 0.045, 0.045, 0.24, 14);
  b.use(M.paint(), '#d8d0b8');
  b.cyl(-2.55, 1.21, bz + 0.16, 0.036, 0.04, 0.06, 14);
  /* the board with the outlines, and what came home */
  b.push().t((bx0 + bx1) / 2 + 0.08, 1.62, -Z + 0.012);
  b.use(M.wood(), '#6b5034');
  b.box(0, -0.46, -0.004, 1.98, 0.92, 0.012);
  stick(b, 'peg', 0, 0, 0.01, 1.92);
  b.use(M.chrome(), '#b4b0a4');
  const px = (u: number) => (u / 640 - 0.5) * 1.92,
    py = (q: number) => (0.5 - q / 300) * 0.9;
  for (const i of [0, 1, 2, 4, 5]) {
    const L = (60 + i * 11) * 0.003;
    b.bar(px(36 + i * 34), py(50), 0.02, px(36 + i * 34), py(50) - L, 0.02, 0.008, 6);
    for (const y of [py(40), py(50) - L - 0.025]) b.lathe(px(36 + i * 34), y - 0.004, 0.02, [[0.012, 0], [0.03, 0], [0.03, 0.01], [0.012, 0.01], [0.012, 0]], 12); // prettier-ignore
  }
  b.use(M.wood(), '#c09a5c');
  b.bar(px(310), py(60), 0.03, px(310), py(160), 0.03, 0.013, 8);
  b.use(M.steel(), '#7a7a74');
  b.box(px(310), py(44) - 0.025, 0.03, 0.15, 0.05, 0.035, { r: 0.006 });
  b.pop();
  b.use(M.wood(), '#8a6844');
  b.box((bx0 + bx1) / 2 + 0.08, 2.12, -Z + 0.11, 1.98, 0.024, 0.22);
  /* small drawers with labels in her hand: 5 by 2 */
  b.push().t(-3.0, 2.144, -Z + 0.11);
  b.use(M.steel(), '#6a7a70');
  b.box(0, 0, 0, 0.86, 0.3, 0.2, { r: 0.004 });
  for (let i = 0; i < 10; i++) {
    const x = -0.336 + (i % 5) * 0.168,
      y = 0.02 + (1 - Math.floor(i / 5)) * 0.138;
    b.use(M.steel(), '#8a988c');
    b.box(x, y, 0.102, 0.158, 0.126, 0.008, { r: 0.002 });
    stick(b, 'part' + i, x, y + 0.085, 0.1072, 0.12);
    b.use(M.chrome(), '#b8a878');
    b.box(x, y + 0.028, 0.111, 0.05, 0.014, 0.014);
  }
  b.pop();
  for (let i = 0; i < 6; i++) {
    const x = -2.36 + i * 0.16;
    b.use(M.paint(), ['#1f3f64', '#1f3f64', '#c89a2c', '#a83226', '#1f3f64', '#d8d0bc'][i]);
    b.cyl(x, 2.144, -Z + 0.1, 0.052, 0.052, 0.2, 14);
    b.use(M.chrome(), '#b8b4a8');
    b.cyl(x, 2.344, -Z + 0.1, 0.053, 0.053, 0.004, 14);
    if (i === 0 || i === 1 || i === 4) stick(b, 'oil', x, 2.25, -Z + 0.1535, 0.085);
  }
  const bench = N.tube(w, -2.4, 2.62, -Z + 0.42, PI / 2, {
    L: 1.2,
    i: 9,
    r: 6,
    c: '#e8f0d8',
    tag: 'garage',
    on: v === 'mon' || v === 'week' || v === 'sat',
  });
  // ---------- the parts shelf, and what is behind it: the other office
  const sx = -3.72;
  b.use(M.steel(), '#5a645c');
  for (const z of [-3.62, -2.62]) for (const x of [sx - 0.17, sx + 0.17]) b.box(x, 0, z, 0.03, 2.2, 0.03);
  for (const y of [0.98, 1.34, 1.7, 2.12]) b.box(sx, y, -3.12, 0.38, 0.018, 1.04);
  b.use(M.board(), '#8a7a68');
  b.box(sx - 0.18, 0, -3.12, 0.02, 0.98, 1.04);
  b.box(sx - 0.18, 1.0, -3.12, 0.012, 0.3, 1.04);
  for (let i = 0; i < 11; i++) {
    const y = [0.998, 1.358, 1.718][i % 3],
      z = -3.5 + Math.floor(i / 3) * 0.25;
    if (i % 4 === 1) {
      b.push()
        .t(sx + 0.02, y, z)
        .rz(0);
      tyre(b, 0, 0, 0, 0.12, 0.1);
      b.pop();
    } else {
      b.use(i % 2 ? M.card() : M.steel(), ['#c8b08c', '#7a6a5a', '#8a988c', '#a83a2c'][i % 4]);
      b.box(sx, y, z, 0.26, r.r(0.12, 0.26), 0.2, { r: 0.004 });
    }
  }
  b.use(M.steel(), '#5a5650');
  b.push().t(sx, 0.55, -3.12);
  tyre(b, 0.02, -0.54, -0.3, 0.3, 0.2, true);
  tyre(b, 0.02, -0.34, -0.3, 0.3, 0.2);
  tyre(b, 0.02, -0.54, 0.32, 0.3, 0.2);
  b.pop();
  w.phys.box(sx, -3.12, 0.4, 1.06, 0, 2.2);
  /* the end of it is a door off somebody's Olds, leaning */
  b.push().t(-4.28, 0, -2.56).rx(-0.12);
  b.use(mat(null, { rough: 0.4, key: 'canoe' }), '#8a7a4a');
  b.box(0, 0.02, 0, 1.0, 0.62, 0.09, { r: 0.03 });
  b.col('#6e6038');
  for (const x of [-0.47, 0.47]) b.box(x, 0.6, 0, 0.05, 0.46, 0.05, { r: 0.012 });
  b.box(0, 1.03, 0, 0.98, 0.05, 0.05, { r: 0.012 });
  b.use(M.chrome(), '#b8b4a8');
  b.box(-0.34, 0.5, 0.055, 0.14, 0.03, 0.03, { r: 0.01 });
  b.pop();
  b.use(M.card(), '#c0a078');
  b.box(-4.3, 1.1, -2.62, 1.0, 1.5, 0.02);
  w.phys.box(-4.27, -2.58, 1.06, 0.14, 0, 2.7);
  /* inside: a bucket to sit on, a crate for a desk, a periscope made of milk cartons, three frogs */
  b.use(M.steel(), '#9aa09a');
  b.lathe(
    -4.32,
    0,
    -3.35,
    [
      [0.15, 0],
      [0.12, 0.27],
      [0.12, 0.275],
      [0.001, 0.275],
    ],
    18,
  );
  b.use(M.cloth(), '#b8402e');
  b.cyl(-4.32, 0.275, -3.35, 0.13, 0.12, 0.035, 16);
  slats(b, -4.5, 0, -3.95, 0, 0.42, 0.36, 0.34, '#a88a5c');
  b.use(M.wood(), '#b8945f');
  b.box(-4.5, 0.36, -3.95, 0.44, 0.014, 0.36);
  jar(b, -4.62, 0.374, -4.0, 0.7, 'tag4', '#a8a498', 0.32, 1.3);
  b.push().t(-4.36, 0.374, -3.9).ry(0.9);
  b.use(M.paint(), '#ece6d8');
  b.box(0, 0, 0, 0.09, 0.42, 0.09, { r: 0.004 });
  b.box(0, 0.36, 0.05, 0.088, 0.088, 0.1);
  b.use(M.paint(), '#3f7f9a');
  b.box(0, 0.08, 0, 0.0915, 0.12, 0.0915, { r: 0.004 });
  b.use(M.chrome(), '#c8d0d0');
  b.box(0, 0.37, 0.101, 0.06, 0.06, 0.002);
  b.pop();
  b.push()
    .t(-X + 0.012, 0, -3.5)
    .ry(PI / 2);
  stick(b, 'frog1', 0.3, 0.86, 0, 0.18, 0.04);
  stick(b, 'frog2', 0.07, 0.83, 0.001, 0.18, -0.05);
  stick(b, 'frog3', -0.16, 0.88, 0, 0.18, 0.02);
  b.pop();
  const den = { p: V(-4.28, 0, -3.62), under: V(-1.98, 0, -3.42), block: null as any };
  /* grown ups do not fit. The hole is open for everybody else (see `enter` in ladder.ts) */
  den.block = w.phys.box(-3.0, bz, 0.4, 0.7, 0, 0.92, 0, { nocam: true, tag: 'den' });
  den.block.off = true;
  // ---------- the stove
  const st = V(-0.75, 0, -3.92);
  b.push().t(st.x, 0, st.z);
  b.use(M.dark(), '#2a2624');
  b.push()
    .t(0, 0.52, 0)
    .rx(PI / 2);
  b.cyl(0, -0.32, 0, 0.27, 0.27, 0.66, 20);
  for (const y of [-0.3, 0.3]) b.cyl(0, y, 0, 0.28, 0.28, 0.03, 20);
  b.pop();
  for (const sx1 of [1, -1]) for (const sz of [1, -1]) b.bar(sx1 * 0.16, 0.3, sz * 0.22, sx1 * 0.22, 0, sz * 0.25, 0.018, 6);
  b.cyl(0, 0.77, -0.03, 0.082, 0.082, F - 0.98, 14, { cap: false });
  b.use(M.steel(), '#6a665e');
  b.box(0, 0.4, 0.342, 0.24, 0.24, 0.02, { r: 0.03 });
  const fire = v === 'mon' || v === 'week' || v === 'sat';
  b.use(M.shine(), lit('#ff8a3a', fire ? 3 : 0.02));
  for (let i = 0; i < 4; i++) b.box(-0.06 + i * 0.04, 0.45, 0.353, 0.016, 0.09, 0.002);
  b.use(M.dark(), '#1c1a18');
  b.box(0.1, 0.51, 0.36, 0.05, 0.02, 0.03);
  /* the kettle is always on, whether anybody is coming or not */
  b.use(mat(null, { rough: 0.3, key: 'enamel', side: THREE.DoubleSide }), '#3f6a8c');
  b.lathe(
    0.02,
    0.795,
    0.14,
    [
      [0.09, 0],
      [0.1, 0.03],
      [0.09, 0.09],
      [0.05, 0.12],
      [0.001, 0.13],
    ],
    18,
  );
  b.bar(0.1, 0.84, 0.14, 0.17, 0.9, 0.14, 0.012, 7);
  b.tube(
    [
      [-0.07, 0.9, 0.14],
      [-0.05, 0.98, 0.14],
      [0.05, 0.98, 0.14],
      [0.08, 0.9, 0.14],
    ],
    0.006,
    6,
  );
  b.pop();
  w.phys.box(st.x, st.z, 0.58, 0.74, 0, 1.1, 0, { nocam: true });
  if (fire) w.light(st.x, 0.5, st.z + 0.5, '#ff9a4a', 4.5, 3.4, { fl: 'fire', tag: 'stove', pri: 0.8 });
  /* boots on an old paper, a chair with one good arm, wood. A week later the ones about the search are good for that, too */
  b.push()
    .t(-0.02, 0.003, -3.62)
    .ry(0.24)
    .rx(-PI / 2);
  put(b, front({ mon: 'mon', tue: 'mon', night: 'mon', sat: 'fri', week: 'wed' }[v] as Day), 0, 0, 0, 0.42, 0.56);
  b.pop();
  for (const [x, z, a, c, s] of [
    [-0.1, -3.68, 0.5, '#4a3626', 1],
    [0.08, -3.6, 0.2, '#4a3626', 1],
    [-0.02, -3.84, 0.4, '#a83226', 0.62],
    [0.1, -3.82, 0.3, '#a83226', 0.62],
  ] as [number, number, number, string, number][]) {
    b.push().t(x, 0.004, z).ry(a).s(s);
    b.use(M.rubber(), '#1e1a16');
    b.box(0, 0, 0.03, 0.1, 0.03, 0.29, { r: 0.012 });
    b.use(mat(null, { rough: 0.6, key: 'leather' }), c);
    b.box(0, 0.025, 0.06, 0.09, 0.085, 0.21, { r: 0.035 });
    b.box(0, 0.05, -0.06, 0.092, 0.22, 0.11, { r: 0.03 });
    b.pop();
  }
  b.use(M.wood(), '#9a7a50');
  for (let i = 0; i < 9; i++) {
    b.push()
      .t(-1.17 + (i % 2) * 0.01, 0.06 + Math.floor(i / 3) * 0.1, -4.2 + (i % 3) * 0.12)
      .rz(PI / 2);
    b.col(['#a8865a', '#8a6a42', '#c0a070'][i % 3]);
    b.cyl(0, -0.14, 0, 0.05, 0.05, 0.28, 7);
    b.pop();
  }
  // ---------- keys, desk, telephone, radio, calendar
  b.push().t(1.78, 1.52, -Z + 0.012);
  b.use(M.wood(), '#8a6a44');
  b.box(0, -0.36, 0, 0.86, 0.72, 0.02, { r: 0.004 });
  for (let i = 0; i < 6; i++) {
    const y = 0.26 - Math.floor(i / 1) * 0.112;
    b.use(M.dark(), '#4a3a28');
    b.box(0, y, 0.012, 0.8, 0.003, 0.002);
  }
  for (let i = 0; i < 42; i++) {
    const x = -0.36 + (i % 7) * 0.12,
      y = 0.262 - Math.floor(i / 7) * 0.112;
    b.use(M.chrome(), '#b8a868');
    b.bar(x, y, 0.01, x, y + 0.008, 0.028, 0.0025, 4);
    if (r() < 0.24) continue;
    b.use(M.chrome(), r() < 0.5 ? '#c0b8a0' : '#b89a4a');
    b.push()
      .t(x, y - 0.004, 0.026)
      .rz(r.r(-0.2, 0.2));
    b.lathe(
      0,
      -0.021,
      0,
      [
        [0.011, 0],
        [0.012, 0.0015],
        [0.011, 0.003],
      ],
      10,
    );
    b.box(0, -0.056, 0, 0.007, 0.034, 0.0025);
    b.use(M.paint(), ['#e8e0c8', '#a83226', '#2f5a8a', '#d9a03a', '#3f6a48'][r.i(0, 4)]);
    b.box(0.013, -0.06, 0.003, 0.026, 0.042, 0.002);
    b.pop();
  }
  b.pop();
  b.push().t(1.78, 1.94, -Z + 0.0175);
  stick(b, 'keys', 0, 0, 0, 0.62);
  b.pop();
  const dk = { x: 3.35, z: -Z + 0.42 };
  b.push().t(dk.x, 0, dk.z);
  b.use(M.steel(), '#5f6a62');
  for (const s of [1, -1]) {
    b.box(s * 0.55, 0, 0, 0.42, 0.72, 0.66, { r: 0.006 });
    b.col('#727e74');
    for (const y of [0.05, 0.28, 0.5]) b.box(s * 0.55, y, 0.332, 0.36, 0.2, 0.012, { r: 0.004 });
    b.use(M.chrome(), '#a8a898');
    for (const y of [0.17, 0.4, 0.61]) b.box(s * 0.55, y, 0.345, 0.1, 0.014, 0.014);
    b.use(M.steel(), '#5f6a62');
  }
  b.use(mat(null, { rough: 0.5, key: 'vinyl' }), '#4a4640');
  b.box(0, 0.72, 0, 1.62, 0.035, 0.74, { r: 0.008 });
  b.pop();
  w.phys.box(dk.x, dk.z, 1.62, 0.76, 0, 0.8, 0, { nocam: true });
  N.swivel(w, [3.2, 0, -3.18, PI + 0.4], '#6a3a28');
  N.deskphone(w, [3.02, 0.755, dk.z + 0.06, 0.25], '#8a2f24');
  /* the radio is older than he is and louder than he likes */
  b.push()
    .t(3.95, 0.755, dk.z - 0.12)
    .ry(-0.35);
  b.use(mat(null, { rough: 0.35, key: 'bake' }), '#d8cdb0');
  b.box(0, 0, 0, 0.34, 0.2, 0.16, { r: 0.03 });
  b.use(M.dark(), '#5a4a38');
  b.box(-0.06, 0.03, 0.079, 0.18, 0.14, 0.006, { r: 0.004 });
  b.use(M.shine(), lit('#f0c878', fire ? 1.3 : 0.05));
  b.lathe(
    0.1,
    0.12,
    0.082,
    [
      [0.001, 0],
      [0.001, 0.001],
    ],
    3,
  );
  b.push()
    .t(0.105, 0.125, 0.0815)
    .rx(PI / 2);
  b.cyl(0, 0, 0, 0.038, 0.038, 0.003, 18);
  b.pop();
  b.use(M.dark(), '#2a1c14');
  b.push().t(0.105, 0.125, 0.087).rz(0.6);
  b.box(0, -0.002, 0, 0.003, 0.034, 0.001);
  b.pop();
  b.push()
    .t(0.105, 0.052, 0.08)
    .rx(PI / 2);
  b.cyl(0, 0, 0, 0.018, 0.016, 0.02, 12);
  b.pop();
  b.pop();
  /* the ledger, a mug with no handle, a spike with receipts, the end of the tin-can line */
  b.push()
    .t(3.42, 0.756, dk.z + 0.1)
    .ry(-0.08);
  b.use(M.paint(), '#3a4a3c');
  b.box(0, 0, 0, 0.46, 0.012, 0.31, { r: 0.003 });
  b.use(M.paint(), '#efe8d4');
  for (const s of [1, -1]) {
    b.push()
      .t(s * 0.11, 0.012, 0)
      .rz(s * 0.03);
    b.box(0, 0, 0, 0.21, 0.012, 0.29, { r: 0.002 });
    b.pop();
  }
  b.use(M.dark(), '#4a4a58');
  for (let i = 0; i < 13; i++)
    for (const s of [1, -1]) if (r() < 0.8) b.box(s * 0.11 - r.r(0, 0.03), 0.0285, -0.115 + i * 0.018, r.r(0.08, 0.15), 0.0004, 0.003);
  b.pop();
  b.use(mat(null, { rough: 0.25, key: 'china' }), '#d8d0bc');
  b.cyl(2.78, 0.755, dk.z - 0.16, 0.04, 0.043, 0.095, 14);
  b.use(M.dark(), '#2a1a10');
  b.cyl(2.78, 0.8505, dk.z - 0.16, 0.038, 0.038, 0.001, 14);
  b.use(M.steel(), '#c8c4b8');
  b.cyl(3.72, 0.755, dk.z + 0.22, 0.05, 0.05, 0.01, 14);
  b.bar(3.72, 0.76, dk.z + 0.22, 3.72, 0.9, dk.z + 0.22, 0.002, 4);
  for (let i = 0; i < 7; i++)
    N.paper(b, 3.72 + r.r(-0.01, 0.01), 0.775 + i * 0.009, dk.z + 0.22 + r.r(-0.01, 0.01), r.r(0, 6), 0.08, 0.12, r() < 0.5 ? '#efe8d4' : '#e8d0c0');
  /* somebody may want to look through them (play/finds) */
  w.obj.spike = V(3.72, 0.846, dk.z + 0.22);
  const can = V(2.66, 0.755, dk.z + 0.18);
  /* it stands on its open end when nobody is talking, so the string comes out on top */
  b.use(M.steel(), '#b8b0a0');
  b.lathe(can.x, can.y, can.z, [[0.0355, 0], [0.038, 0], [0.038, 0.098], [0.036, 0.1], [0.035, 0.097], [0.001, 0.097]], 18); // prettier-ignore
  b.use(M.paint(), '#a83226');
  b.lathe(can.x, can.y + 0.022, can.z, [[0.0385, 0], [0.0385, 0.055]], 18); // prettier-ignore
  /* up through the hatch to the rail. Pulled tight it works, which still surprises him */
  b.use(mat(null, { rough: 0.95, key: 'twine' }), '#d8c8a0');
  b.bar(can.x, can.y + 0.097, can.z, 0.115, F + 0.9, -2.95, 0.0022, 4);
  /* calendars, rules for the telephone, prices, one photograph */
  b.push().t(0, 0, -Z + 0.012);
  stick(b, 'oldmonth', 3.13, 1.275, 0.001, 0.3, 0.03);
  /* every night the porch light was on, he makes a stroke. He stopped on the last Sunday */
  put(b, october(v), 3.1, 1.62, 0.006, 0.36, 0.48);
  b.use(M.dark(), '#4a3a28');
  b.cyl(3.1, 1.86, 0.008, 0.005, 0.005, 0.01, 6);
  stick(b, 'numbers', 3.56, 1.5, 0.002, 0.24, -0.02);
  /* Saturday's paper. This one nobody puts boots on */
  if (v === 'week') put(b, front('sat'), 3.77, 2.02, 0.004, 0.36, 0.48);
  stick(b, 'prices', 2.58, 1.62, 0.002, 0.42, 0.01);
  b.use(M.wood(), '#5a3a24');
  b.box(3.96, 1.44, 0, 0.35, 0.27, 0.015, { r: 0.004 });
  stick(b, 'photo', 3.96, 1.575, 0.009, 0.31);
  b.pop();
  const desk = N.lamp(w, [2.66, 0.755, dk.z - 0.18, 0.7], 'desk', {
    i: 5,
    r: 4.2,
    c: '#ffc27a',
    shade: '#2f5a4a',
    on: !day || v === 'tue',
    tag: 'garage',
  });
  if (v === 'tue') {
    /* the town has been to see him. It brought noodles */
    dish(b, 3.56, 0.79, dk.z - 0.18, 0.1, 0);
    dish(b, 3.54, 0.87, dk.z - 0.17, -0.12, 1);
    dish(b, -2.85, 0.97, bz + 0.1, 0.2, 2);
    dish(b, -2.42, 0.97, bz - 0.05, -0.15, 3);
    dish(b, -2.84, 1.05, bz + 0.09, 0.05, 4);
    b.push()
      .t(3.98, 0.755, dk.z + 0.2)
      .ry(0.2)
      .rx(-PI / 2);
    b.pop();
  } else if (v === 'sat' || v === 'week') {
    /* washed, stacked, and nobody knows whose the blue one is */
    for (let i = 0; i < 4; i++) dish(b, -2.8, 0.97 + i * 0.05, bz + 0.05, 0.1 * (i % 3) - 0.1, i + 1, false);
  }
  // ---------- the other side: tyres, air, a cooler, the winch cable
  let k = 0;
  for (const [x, z, n] of [
    [4.36, 3.86, 5],
    [4.36, 3.12, 4],
    [4.4, 2.4, 2],
  ] as [number, number, number][]) {
    for (let i = 0; i < n; i++) tyre(b, x + r.r(-0.02, 0.02), i * 0.212, z + r.r(-0.02, 0.02), 0.335, 0.21, i < n - 1);
    w.phys.cyl(x, z, 0.35, 0, n * 0.212, { nocam: true });
    k += n;
  }
  b.push()
    .t(X - 0.012, 0, 3.2)
    .ry(-PI / 2);
  b.use(M.steel(), '#a8842c');
  b.box(0, 1.66, 0, 0.92, 0.34, 0.01);
  stick(b, 'tires', 0, 1.83, 0.0065, 0.88);
  b.pop();
  b.push().t(4.36, 0, 0.55);
  b.use(mat(null, { rough: 0.45, key: 'canoe' }), '#a83a2c');
  b.push()
    .t(0, 0.36, 0)
    .rx(PI / 2);
  b.cyl(0, -0.42, 0, 0.2, 0.2, 0.84, 18);
  b.pop();
  b.use(M.dark(), '#2a2826');
  b.box(0, 0.56, 0.1, 0.2, 0.2, 0.34, { r: 0.02 });
  for (const s of [1, -1]) b.box(0, 0, s * 0.3, 0.3, 0.18, 0.04);
  b.push()
    .t(-0.13, 0.66, -0.22)
    .rz(PI / 2);
  b.cyl(0, 0, 0, 0.13, 0.13, 0.03, 18);
  b.pop();
  b.pop();
  w.phys.box(4.36, 0.55, 0.42, 0.9, 0, 0.8, 0, { nocam: true });
  /* the hose, on half a wheel */
  b.push()
    .t(X - 0.03, 1.5, 1.9)
    .ry(-PI / 2);
  b.use(M.steel(), '#7a7a70');
  b.push().rx(PI / 2);
  b.lathe(
    0,
    -0.02,
    0,
    [
      [0.17, 0],
      [0.19, 0.0],
      [0.19, 0.03],
      [0.14, 0.03],
      [0.14, 0.1],
      [0.17, 0.1],
    ],
    18,
  );
  b.pop();
  b.use(mat(null, { rough: 0.6, key: 'leather' }), '#8a3a2a');
  for (let i = 0; i < 4; i++) b.tube(Array.from({ length: 25 }, (_, j) => [Math.sin((j / 24) * TAU) * (0.165 + i * 0.006), Math.cos((j / 24) * TAU) * (0.165 + i * 0.014) - i * 0.012, 0.03 + i * 0.018]), 0.0095, 5, false); // prettier-ignore
  b.pop();
  /* six hundred feet of cable, on its drum */
  b.push()
    .t(-4.28, 0, -1.55)
    .ry(PI / 2);
  b.push()
    .t(0, 0.36, 0)
    .rx(PI / 2);
  b.use(M.wood(), '#9a7a4e');
  for (const y of [-0.27, 0.23]) b.cyl(0, y, 0, 0.36, 0.36, 0.04, 26);
  b.use(M.steel(), '#7a7872');
  for (let i = 0; i < 9; i++)
    b.lathe(
      0,
      -0.21 + i * 0.047,
      0,
      [
        [0.2, 0],
        [0.262, 0.012],
        [0.262, 0.036],
        [0.2, 0.047],
      ],
      26,
    );
  b.pop();
  b.use(M.steel(), '#8a8880');
  b.tube(
    [
      [0.2, 0.26, 0.05],
      [0.42, 0.06, 0.12],
      [0.56, 0.012, 0.3],
      [0.7, 0.012, 0.36],
    ],
    0.012,
    6,
    false,
  );
  b.pop();
  w.phys.box(-4.28, -1.55, 0.6, 0.74, 0, 0.74, 0, { nocam: true });
  for (const [x, z, c, h] of [
    [-4.5, 0.35, '#a83226', 0.34],
    [-4.46, 0.68, '#c89a2c', 0.4],
    [-4.5, 0.02, '#3f6a5a', 0.3],
  ] as [number, number, string, number][]) {
    b.use(mat(null, { rough: 0.45, key: 'canoe' }), c);
    b.box(x, 0, z, 0.24, h, 0.17, { r: 0.02 });
    b.use(M.dark(), '#1c1a18');
    b.bar(x - 0.06, h, z, x - 0.09, h + 0.09, z, 0.014, 7);
    b.tube(
      [
        [x + 0.08, h - 0.01, z],
        [x + 0.07, h + 0.05, z],
        [x - 0.02, h + 0.05, z],
        [x - 0.03, h - 0.01, z],
      ],
      0.008,
      5,
    );
  }
  w.phys.box(-4.5, 0.35, 0.3, 0.9, 0, 0.42, 0, { nocam: true });
  /* a sled with a rope and a lifebuoy that says nothing yet, high on the wall over the window */
  b.push()
    .t(-X + 0.05, 2.42, -0.4)
    .ry(PI / 2)
    .rz(0.05);
  b.use(M.wood(), '#b07a42');
  for (let i = 0; i < 4; i++) b.box(0, -0.13 + i * 0.075, 0, 1.12, 0.055, 0.016, { r: 0.004 });
  b.use(M.steel(), '#a83226');
  for (const y of [-0.12, 0.1])
    b.tube(
      [
        [-0.5, y, 0.05],
        [0.4, y, 0.05],
        [0.58, y, 0.02],
        [0.64, y, -0.03],
      ],
      0.009,
      6,
    );
  b.pop();
  /* cold drinks; it has never once been plugged in at the right time */
  b.push()
    .t(0.72, 0, Z - 0.36)
    .ry(PI);
  b.use(mat(null, { rough: 0.35, key: 'canoe' }), '#b8402e');
  b.box(0, 0.06, 0, 0.6, 0.76, 0.5, { r: 0.03 });
  b.use(M.paint(), '#efe6cf');
  b.box(0, 0.82, 0, 0.62, 0.05, 0.52, { r: 0.014 });
  b.use(M.dark(), '#1c1a18');
  b.box(0, 0, 0, 0.54, 0.06, 0.44);
  stick(b, 'pop', 0, 0.5, 0.2525, 0.5);
  b.use(M.chrome(), '#b8b4a8');
  b.box(0.2, 0.2, 0.256, 0.05, 0.09, 0.02, { r: 0.004 });
  b.pop();
  w.phys.box(0.72, Z - 0.36, 0.62, 0.54, 0, 0.88, 0, { nocam: true });
  /* over the door, for luck and for the insurance */
  b.push()
    .t(-0.15, 2.42, Z - 0.012)
    .ry(PI);
  b.use(M.wood(), '#3a2a1c');
  b.box(0, -0.17, -0.004, 1.12, 0.34, 0.012);
  stick(b, 'shop', 0, 0, 0.009, 1.08);
  b.pop();
  N.clock(
    w,
    [1.02, 2.2, -Z + 0.02, 0],
    v === 'mon' ? 4 : v === 'tue' ? 3 : v === 'sat' ? 9 : v === 'week' ? 6 : 1,
    v === 'mon' ? 4 : v === 'tue' ? 20 : v === 'sat' ? 40 : v === 'week' ? 10 : 25,
    0.15,
    '#7a2f24',
  );
  const basin = hillWall(w, v);
  // ---------- a lamp over the pit, and who lives in it
  const pit = N.lamp(w, [2.6, F - 0.23, 1.3, 0], 'ceil', {
    i: 13,
    r: 7,
    c: '#ffcf90',
    drop: 0.28,
    shade: '#3f5a48',
    on: v === 'sat' || v === 'week',
    tag: 'garage',
  });
  const fr = frog(w, V(2.32, -1.2, 3.18));
  /* what the street sends in under the door when it is half up */
  if (v === 'tue') w.light(-2.6, 1.0, Z - 0.5, skyC, 9, 6.5, { tag: 'daylight', pri: 1 });
  return {
    lamps: { bench, desk, pit },
    p: {
      phone: V(3.02, 0.85, dk.z + 0.06),
      radio: V(3.95, 0.9, dk.z - 0.12),
      can,
      stove: V(st.x, 0.7, st.z + 0.36),
      keys: V(1.78, 1.52, -Z + 0.03),
      frog: V(2.55, 0.1, 3.0),
      calendar: V(3.1, 1.6, -Z + 0.03),
      bench: V(-2.2, 1.05, bz + 0.2),
      cooler: V(0.72, 0.8, Z - 0.62),
      photo: V(3.96, 1.57, -Z + 0.03),
      prices: V(2.58, 1.62, -Z + 0.03),
      jobs: basin.jobs,
    },
    basin,
    frog: fr,
    den,
    truck,
  };
}
/** he came in with the spring flood of '79 and pays no rent */
function frog(w: World, p: THREE.Vector3) {
  const b = new Builder(),
    g = new THREE.Group();
  b.use(mat(null, { rough: 0.3, key: 'canoe' }), '#4a7a3a');
  b.sphere(0, 0.028, 0, 0.034, 0.026, 0.044, 12, 8);
  b.sphere(0, 0.04, 0.036, 0.026, 0.018, 0.024, 10, 7);
  for (const s of [1, -1]) {
    b.sphere(s * 0.016, 0.058, 0.036, 0.009, 0.009, 0.009, 8, 6);
    b.sphere(s * 0.036, 0.018, -0.012, 0.013, 0.016, 0.03, 8, 6);
    b.sphere(s * 0.034, 0.005, 0.03, 0.012, 0.004, 0.016, 7, 5);
    b.col('#12100c');
    b.sphere(s * 0.021, 0.0595, 0.0405, 0.005, 0.005, 0.005, 6, 5);
    b.col('#4a7a3a');
  }
  const m = b.build();
  m.traverse((o: any) => o.isMesh && (o.matrixAutoUpdate = true));
  g.add(m);
  g.position.copy(p);
  g.rotation.y = 2.6;
  w.scene.add(g);
  let t = -1;
  const home = p.clone(),
    st = {
      g: g as THREE.Object3D,
      hop() {
        t = 0;
      },
    };
  w.ups.push((dt, T) => {
    /* breathing; it makes him look busy */
    g.scale.y = 1 + 0.04 * Math.sin(T * 5);
    if (t < 0) return;
    t += dt * 1.8;
    const u = Math.min(1, t);
    g.position.set(home.x + 0.16 * Math.sin(u * PI), home.y + 0.28 * Math.sin(u * PI), home.z - 0.06 * Math.sin(u * PI * 2));
    if (u >= 1) t = -1;
  });
  return st;
}
