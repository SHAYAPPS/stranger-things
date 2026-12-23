// Outside: the glass porch, the steps, the bikes, a bus; on the other side the playground, the birches and the lake with four boats on it.
// And the gym, as far as you can see it through a pane with wire in it.
import * as THREE from 'three';
import type { Builder } from '../../gfx/builder';
import { glow, mat } from '../../gfx/materials';
import { lake } from '../../gfx/sky';
import { PI, rng, smooth, TAU } from '../../core/util';
import { Flora } from '../../kit/flora';
import * as X from '../../kit/ext';
import { type Ctx, E0, H, N0, OUT, W0 } from './plan';
import { pane, SelfDoor } from './shell';
import * as T from './stuff';
/** where the porch ends */
export const PORCH = 14.4;
/** the shape of the ground behind the school: flat, then down to the water */
export const slope = (z: number) => OUT - 2.3 * smooth(27, 40, z);
export function porch(c: Ctx) {
  const { w, sh, art } = c,
    b = w.b,
    z0 = N0 - 0.02,
    z1 = 0.02;
  /* floor, step, roof */
  b.use(mat('concrete', { key: 'porchfloor' }), '#d8ccb8');
  b.box((E0 + PORCH + 1) / 2 + 0.08, -0.6, -1.6, PORCH + 1 - E0, 0.6, 3.6);
  w.phys.box((E0 + PORCH + 1) / 2, -1.6, PORCH + 1.2 - E0, 3.6, -0.6, 0);
  for (let i = 0; i < 2; i++) {
    const x = PORCH + 1.24 + i * 0.32,
      y = -0.15 * (i + 1);
    b.box(x, OUT - 0.1, -1.6, 0.34, y - OUT + 0.1, 3.6);
    w.phys.box(x, -1.6, 0.34, 3.6, OUT - 0.1, y);
  }
  b.use(T.pnt(), '#d8d2bc');
  b.box((E0 + PORCH + 1) / 2 + 0.05, 2.66, -1.6, PORCH + 1.3 - E0, 0.24, 4);
  b.col('#c8c0a8');
  b.box((E0 + PORCH + 1) / 2 + 0.05, 2.86, -1.6, PORCH + 1.4 - E0, 0.06, 4.1);
  /* glass on two sides, in frames the colour of the lockers */
  const f = '#6f8f84',
    post = (x: number, z: number, W: number, d: number, y0 = 0, y1 = 2.66) => {
      b.use(T.pnt(), f);
      b.box(x, y0, z, W, y1 - y0, d);
    };
  for (const x of [E0 + 0.2, E0 + 1.2, PORCH - 0.04]) post(x, z1, 0.08, 0.08);
  for (const y of [0, 0.42, 2.08, 2.58]) post((E0 + PORCH) / 2 + 0.08, z1, PORCH - E0 - 0.1, 0.07, y, y + 0.07);
  for (const z of [z0 + 0.04, -2.56, -0.64, z1 - 0.02]) post(PORCH, z, 0.08, 0.08);
  for (const y of [2.08, 2.58]) post(PORCH, -1.6, 0.07, 3.2, y, y + 0.07);
  for (const z of [(z0 - 2.52) / 2, (-0.68 + z1) / 2]) for (const y of [0, 0.42]) post(PORCH, z, 0.07, 0.62, y, y + 0.07);
  const k = b.cast;
  b.cast = false;
  b.use(pane(), '#9ab4c0');
  const both = (p: number[][]) => {
    b.quad(p[0], p[1], p[2], p[3]);
    b.quad(p[1], p[0], p[3], p[2]);
  };
  both([
    [E0 + 0.15, 0, z1],
    [PORCH, 0, z1],
    [PORCH, 2.66, z1],
    [E0 + 0.15, 2.66, z1],
  ]);
  for (const [a, d, y] of [
    [z0, -2.56, 0],
    [-0.64, z1, 0],
    [-2.56, -0.64, 2.1],
  ])
    both([
      [PORCH, y, d],
      [PORCH, y, a],
      [PORCH, 2.66, a],
      [PORCH, 2.66, d],
    ]);
  b.cast = k;
  w.phys.box((E0 + PORCH) / 2, z1, PORCH - E0, 0.1, 0, 2.7);
  w.phys.box(PORCH, (z0 - 2.56) / 2, 0.1, 0.66, 0, 2.7);
  w.phys.box(PORCH, (-0.64 + z1) / 2, 0.1, 0.66, 0, 2.7);
  w.phys.box(PORCH, -1.6, 0.1, 3.2, 2.1, 2.7);
  /* brick on the side of the office, with the Navy's plaque on it */
  const brick = { c: '#d8b8a0', m: mat('brick') };
  sh.ew(N0 - 0.06, E0 + 0.15, PORCH + 0.04, { ...brick, base: null }, { ...brick, base: '#3a342c' }, [], { h: 2.66 });
  T.at(b, 13.25, 1.6, N0 + 0.03, 0, () => {
    b.use(T.wd(), '#4a2c18');
    b.box(0, -0.24, 0, 0.86, 0.5, 0.03, { r: 0.01 });
    art.hang(b, 'plaque', 0, 0.01, 0.017, 0.78);
  });
  c.area(
    'yard',
    (p) => p.x > 2,
    (q) => {
      q.cast = false;
      /* mats, and what came in on them */
      q.use(mat('carpet', { rough: 1, key: 'mat' }), '#3a3a34');
      q.box(13.25, 0, -1.6, 1.7, 0.016, 2.2);
      q.use(T.pnt(), '#d8d0b8');
      q.box(12.7, 0.001, -0.3, 0.9, 0.004, 0.42);
      const r = rng(17);
      for (let i = 0; i < 4; i++)
        T.at(q, 12.42 + i * 0.2, 0.005, -0.3, PI + r.r(-0.3, 0.3), () =>
          T.boots(q, ['#2a2a28', '#7a4a2a', '#c8a03a', '#28384a'][i], 0.9 - (i % 2) * 0.1),
        );
      for (let i = 0; i < 9; i++) art.lay(q, 'plain' + (i % 4), r.r(12.3, 15.2), 0.018, r.r(-3, -0.2), 0.09, r.r(0, 6), 0.09);
    },
  );
  /* two leaves that give way to anybody with a slip in his hand */
  const leaf = (s: number) => (q: Builder, W: number, Hh: number) => {
    q.use(T.pnt(), f);
    for (const [x, y, a, e] of [
      [0.05, 0, 0.1, Hh],
      [W - 0.05, 0, 0.1, Hh],
      [W / 2, 0, W, 0.3],
      [W / 2, Hh - 0.1, W, 0.1],
    ])
      q.box(x, y, 0, a, e, 0.045);
    q.cast = false;
    q.use(T.chr(), '#c8c4b4');
    for (const z of [0.05, -0.05]) q.bar(s > 0 ? 0.14 : W - 0.14, 1.02, z, s > 0 ? W - 0.14 : 0.14, 1.02, z, 0.013, 6);
    q.use(mat(null, { rough: 0.05, transparent: true, opacity: 0.18, env: 2, side: THREE.DoubleSide, key: 'wireglass2' }), '#b4c8be');
    q.pic(W / 2, (0.3 + Hh - 0.1) / 2, 0, W - 0.2, Hh - 0.4);
  };
  c.doors.frontN = new SelfDoor(w, PORCH, 0, -2.08, -PI / 2, { paint: leaf(1), w: 0.94, h: 2.08, dir: -1, near: 1.3, cast: true });
  c.doors.frontS = new SelfDoor(w, PORCH, 0, -1.12, PI / 2, { paint: leaf(1), w: 0.94, h: 2.08, dir: 1, near: 1.3, cast: true });
}
/** the front of the building, up to the second floor, where high school is */
export function facade(c: Ctx) {
  const { w, art } = c,
    b = w.b,
    brick = mat('brick'),
    x = E0 + 0.15,
    top = 7.1;
  b.use(brick, '#d8b8a0');
  /* above the ground floor: east and south faces, and a lid so that no sun gets in from above */
  const face = (a: number[], d: number[], y0: number, y1: number) => b.quad([a[0], y0, a[1]], [d[0], y0, d[1]], [d[0], y1, d[1]], [a[0], y1, a[1]]);
  face([x, 8.3], [x, -9.3], H, top);
  face([W0 - 0.3, 8.3], [x, 8.3], H, top);
  face([x, -9.3], [W0 - 0.3, -9.3], OUT - 0.2, top);
  b.use(mat('concrete', { key: 'porchfloor' }), '#c8bca4');
  b.box((W0 + x) / 2 - 0.15, H + 0.06, -0.5, x - W0 + 0.22, 0.12, 17.5);
  b.box((W0 + x) / 2 - 0.15, top, -0.5, x - W0 + 0.7, 0.14, 18);
  b.use(brick, '#c8a890');
  b.box(x - 0.1, OUT - 0.2, 4.2, 0.28, 0.66, 8.4);
  b.box(x - 0.1, OUT - 0.2, -6.3, 0.28, 0.66, 6);
  b.use(brick, '#d8b8a0');
  face([W0 - 0.3, 8.3], [x, 8.3], OUT - 2.6, 0.02);
  /* windows of the second floor, with somebody's paper skeleton already up */
  const win = (q: number[], yaw: number, W: number) =>
    T.at(b, q[0], 4.4, q[1], yaw, () => {
      b.use(T.pnt(), '#d8d2bc');
      b.box(0, -0.06, 0.03, W + 0.16, 0.08, 0.12);
      b.box(0, 1.6, 0.02, W + 0.16, 0.1, 0.06);
      for (let i = 0; i <= 4; i++) b.box(-W / 2 + (i * W) / 4, 0, 0.02, 0.06, 1.6, 0.05);
      b.box(0, 0.8, 0.02, W, 0.05, 0.04);
      b.use(mat(null, { rough: 0.08, metal: 0.4, env: 2, key: 'outglass' }), '#5a6a70');
      b.pic(0, 0.8, 0.012, W, 1.6);
    });
  for (const z of [6, 2.2, -5.4]) win([x, z], PI / 2, 2.8);
  for (const X0 of [-15, -11, -6, -1.5, 3, 7.5]) win([X0, 8.3], 0, 3.2);
  /* iron letters on the edge of the porch roof */
  T.at(b, PORCH + 0.98, 2.93, -1.6, PI / 2, () => {
    art.hang(b, 'front', 0, 0.17, 0, 3.8, 0.27);
    b.use(T.chr(), '#5a5248');
    for (const y of [0.05, 0.27]) b.bar(-1.9, y, -0.012, 1.9, y, -0.012, 0.008, 4);
    for (let i = 0; i < 5; i++) b.bar(-1.8 + i * 0.9, 0, -0.02, -1.8 + i * 0.9, 0.28, -0.02, 0.01, 4);
  });
}
export function yard(c: Ctx) {
  const { w, art, mon } = c,
    out = (p: THREE.Vector3) => (p.x > -19 && p.z > N0 - 0.4 && p.z < 0.4 ? true : p.x > E0 || (p.z < N0 && p.x > 4.8));
  c.area('yard', out, (b) => {
    const r = rng(1952);
    b.use(mat('grass'), '#d8c890');
    const lawn = (x0: number, z0: number, x1: number, z1: number, n = 6) => {
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) {
          const X0 = x0 + ((x1 - x0) * i) / n,
            Z0 = z0 + ((z1 - z0) * j) / n,
            W = (x1 - x0) / n,
            D = (z1 - z0) / n;
          b.col(new THREE.Color('#d8c890').multiplyScalar(r.r(0.86, 1.1)));
          b.quad([X0, OUT, Z0 + D], [X0 + W, OUT, Z0 + D], [X0 + W, OUT, Z0], [X0, OUT, Z0]);
        }
    };
    lawn(E0, -44, 23.4, 40, 8);
    lawn(32.4, -50, 80, 50, 6);
    lawn(-60, -60, E0, 0, 6);
    /* and as far as the hills, so that the world does not end at the corner of the building */
    b.col('#b8aa78');
    b.quad([-260, OUT - 0.12, 8.3], [260, OUT - 0.12, 8.3], [260, OUT - 0.12, -260], [-260, OUT - 0.12, -260]);
    b.quad([32.4, OUT - 0.12, 50], [260, OUT - 0.12, 50], [260, OUT - 0.12, 8.3], [32.4, OUT - 0.12, 8.3]);
    X.hills(w, 250, 24, '#6a6e64', 0.95, TAU - 0.95, -1, 5);
    boilers(c, b);
    b.use(mat('concrete'), '#d8d0c0');
    b.quad([15.5, OUT + 0.012, -0.5], [23.4, OUT + 0.012, -0.5], [23.4, OUT + 0.012, -2.7], [15.5, OUT + 0.012, -2.7]);
    b.box(24.2, OUT - 0.1, 0, 1.7, 0.12, 90);
    b.col('#b8b0a4');
    b.box(25.15, OUT - 0.15, 0, 0.18, 0.18, 90);
    b.box(32.3, OUT - 0.15, 0, 0.18, 0.18, 90);
    b.use(mat('asphalt'), '#ffffff');
    b.quad([25.24, OUT - 0.08, 45], [32.2, OUT - 0.08, 45], [32.2, OUT - 0.08, -45], [25.24, OUT - 0.08, -45]);
    b.use(T.pnt(), '#c8a03a');
    for (let i = 0; i < 9; i++) b.box(28.7, OUT - 0.079, -36 + i * 9, 0.11, 0.004, 3.4);
    /* handrails */
    b.use(T.pnt(), '#4a5a54');
    for (const z of [-3.2, 0]) {
      b.bar(PORCH + 0.95, 0.9, z, PORCH + 1.9, 0.48, z, 0.02, 7);
      b.bar(PORCH + 0.95, 0, z, PORCH + 0.95, 0.9, z, 0.02, 7);
      b.bar(PORCH + 1.9, OUT, z, PORCH + 1.9, 0.48, z, 0.02, 7);
      w.phys.box(PORCH + 1.4, z, 1.1, 0.08, OUT, 0.9, 0, { nocam: true });
    }
    /* the letters on this sign are two short since the wind of '84 */
    T.at(b, 19.6, OUT, -5.6, -PI / 2 + 0.62, () => {
      b.use(mat('brick'), '#d8b8a0');
      b.box(0, 0, 0, 2.7, 0.55, 0.4);
      b.use(T.pnt(), '#d8d2bc');
      b.box(0, 0.55, 0, 2.5, 1.26, 0.2, { r: 0.012 });
      for (const s of [0, PI]) {
        b.push().ry(s);
        art.hang(b, 'sign', 0, 1.18, 0.104, 2.36);
        b.pop();
      }
      b.solid(0, 0, 0, 2.7, 1.8, 0.4, { nocam: true });
    });
    /* a flag that has nothing to do today */
    b.use(T.chr(), '#c8ccc8');
    b.cyl(18.4, OUT, 2.6, 0.05, 0.03, 8.4, 8, { solid: true });
    b.sphere(18.4, 8, 2.6, 0.07, 0.07, 0.07, 8, 6);
    b.use(T.cloth());
    for (let i = 0; i < 7; i++) {
      b.col(i % 2 ? '#e8e0d0' : '#a8302c');
      b.surf(4, 8, (u, v) => {
        const q = (i + u) / 7;
        return [
          18.45 + 0.13 * Math.sin(q * 9 + v * 1.4) * (0.3 + q) + q * 0.12,
          7.75 - v * 1.15 - q * 0.75,
          2.6 + q * 0.34 + 0.05 * Math.cos(q * 11),
        ];
      });
    }
    /* bikes: who is in school today, more or less */
    b.use(T.pnt(), '#8a9288');
    for (const z of [3.1, 4.1]) b.bar(16.9, OUT + 0.36, z, 20.9, OUT + 0.36, z, 0.02, 6);
    for (let i = 0; i <= 10; i++) b.bar(16.9 + i * 0.4, OUT + 0.36, 3.1, 16.9 + i * 0.4, OUT + 0.36, 4.1, 0.01, 5);
    for (const x of [16.9, 20.9]) for (const z of [3.1, 4.1]) b.bar(x, OUT, z, x, OUT + 0.36, z, 0.02, 6);
    const bikes: [number, string, any][] = [
      [17.1, '#a83a2c', {}],
      [17.52, '#2f5a7a', { flag: '#d8b04a' }],
      [17.9, '#c8953a', { s: 0.86 }],
      [18.72, '#3f6a4a', { basket: true }],
      [19.9, '#6a3f5a', {}],
      [20.3, '#28384a', { s: 1.08 }],
    ];
    for (const [x, col, o] of bikes) T.at(b, x, OUT, 3.62 + r.r(-0.06, 0.06), PI + r.r(-0.07, 0.07), () => T.rackBike(b, col, o));
    w.phys.box(17.75, 3.6, 2.1, 1.5, OUT, 0.6, 0, { nocam: true });
    w.phys.box(20.1, 3.6, 0.9, 1.5, OUT, 0.6, 0, { nocam: true });
    /* the bus that brought them, asleep */
    bus(c, b);
    /* across the road */
    for (const [x, z, yaw, col, rc] of [
      [43, -20, -0.2, '#d8d0b8', '#5a4a44'],
      [45, 2, 0.1, '#a8b0a8', '#4a4a50'],
      [42, 23, 0.25, '#c8a898', '#4a3a34'],
    ] as const)
      T.at(b, x, OUT, z, yaw - PI / 2, () => {
        b.use(mat('siding'), col);
        b.box(0, 0, 0, 8, 3.2, 7);
        b.prism(
          [
            [-4, 3.2],
            [4, 3.2],
            [0, 5.6],
          ],
          -3.5,
          3.5,
        );
        b.use(mat('shingle'), rc);
        for (const s of [1, -1]) {
          b.push()
            .t(s * 2.05, 4.42, 0)
            .rz(-s * 0.54);
          b.box(0, 0, 0, 5, 0.12, 7.6);
          b.pop();
        }
        b.use(glow('#f0c070', 0.7));
        b.pic(-2, 1.7, 3.51, 1.1, 1.2);
        b.use(mat(null, { rough: 0.08, metal: 0.4, env: 2, key: 'outglass' }), '#5a6a70');
        b.pic(2.1, 1.7, 3.51, 1.1, 1.2);
        b.use(T.pnt(), '#4a2c20');
        b.box(0.1, 0, 3.5, 0.95, 2.05, 0.04);
      });
    X.pole(w, 33.4, -13, 0);
    X.pole(w, 33.4, 19, 0);
    X.hydrant(b, 24.2, OUT + 0.02, 6.4);
    const f = new Flora(w);
    for (const [x, z, h, s] of [
      [20.6, 12.5, 8.5, 2],
      [21, -13, 9.5, 3],
      [35.5, -5, 9, 4],
      [36, 11, 8, 5],
    ])
      f.maple(x, z, { h, seed: s, y: OUT });
    for (const [x, z] of [
      [36.5, -30],
      [38, 33],
      [18, -24],
    ])
      f.pine(x, z, { h: 13, seed: x, y: OUT });
    for (let i = 0; i < 5; i++) f.bush(E0 + 1, 1.6 + i * 1.35, { r: 0.62, seed: i + 2, y: OUT, pal: ['#5a3a24', '#7a4a2a', '#6a5a2c'] });
    /* this is where the school stops being the school's: a hedge towards either neighbor */
    f.hedge(E0 + 0.7, -13.45, 22.9, -13.45, 1.15);
    f.hedge(E0 + 0.9, 8.4, 22.9, 8.4, 1.05);
    f.done();
  });
  // ---- behind the school
  const rooms = (p: THREE.Vector3) => (p.z > 0 && p.z < 8 && p.x < 5) || p.z > 8,
    back = (p: THREE.Vector3) => rooms(p) || p.x > E0 + 0.15,
    field = (b: Builder, x0: number, n: number, seed: number) => {
      const r = rng(seed);
      b.use(mat('grass'), '#d0c088');
      for (let i = 0; i < n; i++)
        for (let j = 0; j < 8; j++) {
          const X = x0 + i * 10,
            Z = 8.3 + j * 4.6;
          b.col(new THREE.Color('#d0c088').multiplyScalar(r.r(0.86, 1.1)));
          b.quad([X, slope(Z + 4.6), Z + 4.6], [X + 10, slope(Z + 4.6), Z + 4.6], [X + 10, slope(Z), Z], [X, slope(Z), Z]);
        }
    };
  /* seen from the windows it goes on to the east; from the front there are a lawn and a road */
  c.area(
    'south',
    (p) => rooms(p) && !out(p),
    (b) => {
      b.cast = false;
      field(b, E0, 3, 39);
    },
  );
  c.area('south', back, (b) => {
    b.cast = false;
    field(b, E0 - 60, 6, 38);
    b.use(mat('asphalt'), '#ffffff');
    b.quad([-14, OUT + 0.015, 22], [5, OUT + 0.015, 22], [5, OUT + 0.015, 10.5], [-14, OUT + 0.015, 10.5]);
    b.use(T.pnt(), '#e0d8c0');
    for (const [x, z, W, D] of [
      [-5, 13, 5, 0.06],
      [-5, 18, 5, 0.06],
      [-7.5, 15.5, 0.06, 5],
      [-2.5, 15.5, 0.06, 5],
      [-5, 15.5, 5, 0.05],
      [-5, 15.5, 0.05, 5],
    ])
      b.box(x, OUT + 0.016, z, W, 0.003, D);
    /* swings: four, and one of them low enough for a six-year-old */
    b.use(T.pnt(), '#7a8a88');
    for (const x of [6.4, 11.4]) for (const s of [1, -1]) b.bar(x, OUT, 20 + s * 1.2, x, 2.1, 20, 0.04, 7);
    b.bar(6.4, 2.1, 20, 11.4, 2.1, 20, 0.04, 7);
    for (let i = 0; i < 4; i++) {
      const x = 7.1 + i * 1.2,
        y = OUT + (i === 1 ? 0.26 : 0.44);
      b.use(T.chr(), '#8a8a84');
      for (const s of [0.22, -0.22]) b.bar(x + s, 2.08, 20, x + s, y, 20, 0.007, 4);
      b.use(T.blk(), '#2a2622');
      b.box(x, y, 20, 0.48, 0.03, 0.2);
    }
    /* a fence with a hole that everybody knows */
    b.use(T.chr(), '#9aa09a');
    for (let i = 0; i < 21; i++) if (i !== 13) b.bar(-26 + i * 2.4, slope(26), 26, -26 + i * 2.4, slope(26) + 1.35, 26, 0.024, 6);
    for (const y of [0.1, 1.3]) {
      b.bar(-26, slope(26) + y, 26, 2.8, slope(26) + y, 26, 0.014, 5);
      b.bar(7.6, slope(26) + y, 26, 22, slope(26) + y, 26, 0.014, 5);
    }
    const f = new Flora(w);
    [-24, -17.5, -11, -7.5, 0.5, 4, 9.5, 15, 22].forEach((x, i) =>
      f.birch(x, 31 + ((i * 3) % 4), { h: 7 + ((i * 5) % 4), seed: i + 11, y: slope(31 + ((i * 3) % 4)) }),
    );
    f.pine(-31, 30, { h: 12, seed: 5, y: slope(30) });
    f.pine(37, 33, { h: 14, seed: 6, y: slope(33) });
    f.done();
    X.hills(w, 250, 26, '#5a6a6c', -1.25, 1.25, -3, 9);
  });
  const L = lake(700, 260, {
    deep: '#2c4850',
    sky: mon ? '#a8c0cc' : '#b0bcbe',
    low: mon ? '#dce0d4' : '#e0d2b4',
    glit: mon ? '#ffe8b8' : '#ffd8a0',
    chop: 0.7,
  }) as unknown as THREE.Mesh;
  /* a flat sheet is enough from here: nobody sees the shore of it */
  L.geometry.dispose();
  const g = new THREE.PlaneGeometry(700, 260, 1, 1).rotateX(-PI / 2);
  g.setAttribute('aD', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(9), 1));
  L.geometry = g;
  L.position.set(0, -2.45, 166);
  c.areas.south!.at(-1)!.g.add(L);
  if (!mon) {
    c.area('south', back, (b) => {
      b.cast = false;
      const r = rng(4);
      for (const [x, z, yaw] of [
        [-26, 74, 1.2],
        [-4, 92, 1.45],
        [17, 70, 1.7],
        [33, 104, 1.3],
      ])
        T.at(b, x, -2.55, z, yaw, () => {
          X.boat(b, 0, 0, 0, 0, ['#8a8a84', '#2f5a5a', '#a8a090'][r.i(0, 2)], 4.4);
          for (const [q, h] of [
            [-1.1, 0.72],
            [0.7, 1.18],
          ]) {
            b.use(T.cloth(), '#d8702c');
            b.cyl(0, 0.3, q, 0.2, 0.17, h, 7);
            b.col('#4a4238');
            b.sphere(0, 0.42 + h, q, 0.13, 0.15, 0.13, 7, 5);
            b.col('#a83a2c');
            b.sphere(0, 0.52 + h, q, 0.14, 0.09, 0.14, 7, 4);
          }
          /* a pole that goes all the way down */
          b.use(T.wd(), '#c8b088');
          b.bar(0.3, 1.3, 0.7, 1.1, -0.2, 1, 0.025, 5);
        });
    });
  }
}
/** a board fence round the boiler house, a gate in it, and the chimney that says the radiators are on */
function boilers(c: Ctx, b: Builder) {
  const { w, art } = c,
    r = rng(1953),
    x = E0 + 0.12,
    z0 = -9.3,
    z1 = -13.5,
    G = [-10.6, -12.2],
    /* boards from a to d; along z if `side` */
    boards = (a: number, d: number, side: boolean, h: number, y = OUT + 0.06) => {
      const n = Math.round(Math.abs(d - a) / 0.152),
        W = (d - a) / n;
      for (let i = 0; i < n; i++) {
        b.col(new THREE.Color('#6d7f6c').multiplyScalar(r.r(0.8, 1.12)));
        const q = a + (i + 0.5) * W,
          H = h + r.r(-0.018, 0.012);
        if (side) b.box(x, y, q, 0.022, H, Math.abs(W) - 0.008);
        else b.box(q, y, z1, Math.abs(W) - 0.008, H, 0.022);
      }
    };
  b.use(T.wd(), '#6d7f6c');
  boards(z0, G[0], true, 1.94);
  boards(G[1], z1, true, 1.94);
  boards(x, -7, false, 1.94);
  boards(G[0] - 0.03, G[1] + 0.03, true, 1.78, OUT + 0.12);
  b.col('#4f5f50');
  for (const q of [z0 + 0.06, G[0], G[1], z1]) b.box(x - 0.06, OUT, q, 0.11, 2.08, 0.11);
  for (const y of [0.42, 1.56]) b.box(x - 0.045, OUT + y, (z0 + z1) / 2, 0.05, 0.09, z0 - z1);
  /* the gate: two boards across, and one that keeps it from sagging, which it does */
  b.col('#5d6d5c');
  for (const y of [0.4, 1.5]) b.box(x + 0.022, OUT + y, (G[0] + G[1]) / 2, 0.024, 0.11, G[0] - G[1] - 0.1);
  b.bar(x + 0.022, OUT + 0.5, G[0] - 0.08, x + 0.022, OUT + 1.52, G[1] + 0.08, 0.045, 4);
  b.use(T.blk(), '#2a2622');
  for (const y of [0.455, 1.555]) b.box(x + 0.037, OUT + y - 0.02, G[0] - 0.2, 0.008, 0.04, 0.42);
  b.box(x + 0.04, OUT + 0.98, G[1] + 0.06, 0.02, 0.09, 0.2);
  T.at(b, x + 0.0135, OUT + 1.34, (z0 + G[0]) / 2, PI / 2, () => art.hang(b, 'gate', 0, 0, 0, 0.62));
  w.phys.box(x, (z0 + z1) / 2, 0.16, z0 - z1 + 0.3, OUT - 0.1, 2.4, 0, { nocam: true });
  /* half of it would do; the Navy paid by the brick */
  b.use(mat('brick'), '#c8a890');
  b.cyl(2.4, OUT, -11.6, 0.62, 0.46, 9.4, 12);
  b.use(mat('concrete'), '#a89c8c');
  b.cyl(2.4, OUT + 9.4, -11.6, 0.54, 0.54, 0.16, 12);
}
/** nine metres of yellow. Number 3; there are two */
function bus(c: Ctx, b: Builder) {
  const { w, art } = c;
  T.at(b, 27, OUT - 0.08, -11.5, PI, () => {
    const Y = '#d89a26',
      L = 9.4,
      W = 2.4;
    b.use(T.pnt(), Y);
    b.box(0, 0.62, -0.5, W, 0.62, L - 1.4, { r: 0.05 });
    b.box(0, 1.98, -0.5, W, 0.72, L - 1.4, { r: 0.16 });
    b.box(0, 0.62, L / 2 - 0.55, W * 0.86, 0.66, 1.2, { r: 0.14 });
    for (let i = 0; i <= 9; i++) for (const s of [1, -1]) b.box(s * (W / 2 - 0.03), 1.22, -4.66 + i * 0.89, 0.05, 0.8, 0.09);
    b.col('#1c1a16');
    for (const y of [0.72, 1.16]) for (const s of [1, -1]) b.box(s * (W / 2 + 0.002), y, -0.5, 0.012, 0.05, L - 1.5);
    b.use(mat(null, { rough: 0.08, metal: 0.4, env: 2, key: 'outglass' }), '#4a5a60');
    b.box(0, 1.24, -0.5, W - 0.1, 0.76, L - 1.5);
    b.use(T.blk(), '#1f1d1a');
    b.box(0, 0.5, L / 2 + 0.08, W * 0.9, 0.18, 0.12, { r: 0.03 });
    b.box(0, 0.5, -L / 2 - 0.0 + 0.16, W, 0.18, 0.12, { r: 0.03 });
    b.box(0, 0.78, L / 2 + 0.06, 0.9, 0.34, 0.02);
    for (const z of [-2.9, 2.5])
      for (const s of [1, -1]) {
        b.push()
          .t(s * (W / 2 - 0.18), 0.46, z)
          .rz(PI / 2);
        b.use(T.blk(), '#1f1d1a');
        b.cyl(0, -0.14, 0, 0.46, 0.46, 0.28, 18);
        b.use(T.pnt(), '#b8b4a8');
        b.cyl(0, s > 0 ? -0.15 : 0.14, 0, 0.2, 0.2, 0.014, 12);
        b.pop();
      }
    b.use(T.chr(), '#d8d8cc');
    for (const s of [1, -1]) b.sphere(s * 0.82, 0.95, L / 2 + 0.03, 0.12, 0.12, 0.05, 10, 7);
    b.use(T.pnt(), '#a8302c');
    for (const s of [1, -1]) b.sphere(s * 0.9, 2.56, 3.5, 0.09, 0.09, 0.05, 9, 6);
    for (const s of [1, -1]) {
      b.push()
        .t(s * (W / 2 + 0.004), 2.34, -0.5)
        .ry((s * PI) / 2);
      art.hang(b, 'bus', 0, 0, 0, 3.4);
      b.pop();
    }
  });
  w.phys.box(27, -11.5, 2.5, 9.5, OUT - 0.1, 2.6);
}
/** the gym. Friday's band has left its chairs, and a tuba that came back */
export function gym(c: Ctx) {
  const { w } = c,
    X0 = -27,
    X1 = W0 - 0.16,
    Z0 = -8.4,
    Z1 = 4.6,
    Y = 5.6;
  c.area(
    'gym',
    (p) => p.x < -6 && p.z < 0.3 && p.z > -3.6,
    (b) => {
      b.cast = false;
      b.use(mat('parquet', { rough: 0.6, key: 'gymfloor' }), '#f0c890');
      b.quad([X0, 0, Z1], [X1, 0, Z1], [X1, 0, Z0], [X0, 0, Z0]);
      const wall = (a: number[], d: number[]) => {
        b.use(mat('tile', { rough: 0.75, env: 0.8, bump: 0.7, key: 'school-tile' }), '#a8bca8');
        b.quad([a[0], 0, a[1]], [d[0], 0, d[1]], [d[0], 2.2, d[1]], [a[0], 2.2, a[1]]);
        b.use(mat('plaster', { bump: 0.4, key: 'school-wall' }), '#d8d0b4');
        b.quad([a[0], 2.2, a[1]], [d[0], 2.2, d[1]], [d[0], Y, d[1]], [a[0], Y, a[1]]);
      };
      wall([X0, Z1], [X0, Z0]);
      wall([X0, Z0], [X1, Z0]);
      wall([X1, Z1], [X0, Z1]);
      b.use(mat('ceiling'), '#c8c4b4');
      b.quad([X0, Y, Z0], [X1, Y, Z0], [X1, Y, Z1], [X0, Y, Z1]);
      /* high windows on the lake side: the only light that is on */
      b.use(glow('#cfdcd8', 1.5));
      for (let i = 0; i < 3; i++) {
        b.push()
          .t(-25 + i * 2.6, 4.1, Z1 - 0.02)
          .ry(PI);
        b.pic(0, 0, 0, 2.1, 1.5);
        b.pop();
      }
      b.use(T.pnt(), '#4a5a54');
      for (let i = 0; i < 3; i++) for (let k = -1; k <= 1; k++) b.box(-25 + i * 2.6 + k * 0.7, 3.35, Z1 - 0.04, 0.05, 1.5, 0.03);
      /* lines, hoop, rope */
      b.use(T.pnt(), '#a83a2c');
      for (const z of [-3.4, 0.2]) b.box(-25, 0.001, z, 4, 0.003, 0.06);
      b.box(-23, 0.001, -1.6, 0.06, 0.003, 3.6);
      T.at(b, X0 + 0.02, 0, -1.6, PI / 2, () => {
        b.use(T.wd(), '#e8dcc0');
        b.box(0, 2.85, 0.5, 1.7, 1.05, 0.04);
        b.use(T.pnt(), '#a83a2c');
        for (const [x, y, W, h] of [
          [0, 3.02, 0.6, 0.04],
          [0, 3.46, 0.6, 0.04],
          [-0.3, 3.02, 0.04, 0.46],
          [0.3, 3.02, 0.04, 0.46],
        ])
          b.box(x, y, 0.524, W, h, 0.004);
        b.tube(
          Array.from({ length: 19 }, (_, i) => [Math.sin((i / 18) * TAU) * 0.23, 3.02, 0.78 + Math.cos((i / 18) * TAU) * 0.23]),
          0.012,
          6,
        );
        b.use(T.cloth(), '#e8e0cc');
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * TAU,
            d = a + 0.35;
          b.bar(Math.sin(a) * 0.23, 3.01, 0.78 + Math.cos(a) * 0.23, Math.sin(d) * 0.14, 2.62, 0.78 + Math.cos(d) * 0.14, 0.004, 3);
          b.bar(Math.sin(a) * 0.23, 3.01, 0.78 + Math.cos(a) * 0.23, Math.sin(a - 0.35) * 0.14, 2.62, 0.78 + Math.cos(a - 0.35) * 0.14, 0.004, 3);
        }
        b.use(T.pnt(), '#5a645e');
        for (const s of [1, -1]) b.bar(s * 0.5, 3.3, 0, s * 0.5, 3.3, 0.5, 0.03, 6);
      });
      b.use(T.wd(), '#c8b088');
      b.bar(-21.2, 0.9, -5.4, -21.2, Y, -5.4, 0.022, 7);
      b.sphere(-21.2, 0.9, -5.4, 0.06, 0.08, 0.06, 8, 6);
      /* the pep band is six chairs, five stands and a tuba lying down */
      for (let i = 0; i < 6; i++) {
        const a = -1.15 + i * 0.46;
        T.at(b, -21.6 - Math.cos(a) * 1.7, 0, -1.2 + Math.sin(a) * 2, PI / 2 - a, () => {
          T.woodChair(b, '#9a6a3c', false);
          if (i < 5) {
            b.use(T.blk(), '#2a2826');
            b.bar(0, 0, 0.62, 0, 0.95, 0.62, 0.01, 5);
            b.push().t(0, 0.98, 0.6).rx(-0.45);
            b.box(0, 0, 0, 0.44, 0.32, 0.012);
            b.pop();
            for (let k = 0; k < 3; k++) b.bar(0, 0.14, 0.62, Math.sin(k * 2.1) * 0.2, 0, 0.62 + Math.cos(k * 2.1) * 0.2, 0.008, 4);
          }
        });
      }
      T.at(b, -20.4, 0.24, -0.4, 0.8, () => {
        b.use(mat(null, { rough: 0.24, metal: 0.9, key: 'prize' }), '#d8b45a');
        b.push().rx(PI / 2 - 0.12);
        b.lathe(
          0,
          0,
          0,
          [
            [0.05, -0.3],
            [0.07, 0],
            [0.1, 0.25],
            [0.2, 0.42],
            [0.27, 0.48],
            [0.2, 0.43],
          ],
          18,
        );
        b.pop();
        b.tube(
          Array.from({ length: 22 }, (_, i) => [Math.cos(i * 0.62) * 0.19 + 0.05, Math.sin(i * 0.62) * 0.16, -0.1 + i * 0.006]),
          0.026,
          7,
        );
      });
      b.use(T.wd(), '#b08850');
      for (let i = 0; i < 5; i++) b.box(-22.5, 0.2 + i * 0.36, Z1 - 0.3 + i * 0.03, 7.6, 0.3, 0.5 - i * 0.05);
    },
  );
  w.light(-22.5, 3.4, 2, '#d8e4dc', 9, 11, { tag: 'gym' });
}
