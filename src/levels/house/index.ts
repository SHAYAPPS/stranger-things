import * as THREE from 'three';
import { World, Env } from '../../core/world';
import { mat, glow } from '../../gfx/materials';
import { lake } from '../../gfx/sky';
import { motes, Moths, halo } from '../../gfx/fx';
import { Flora } from '../../kit/flora';
import * as X from '../../kit/ext';
import * as N from '../../kit/int';
import { paint, fit, F, board } from '../../kit/signs';
import { E } from '../../core/engine';
import { showroom } from './showroom';
import { PI, V, rng, smooth, C, noise2, TAU } from '../../core/util';
export type HouseV = 'evening' | 'night' | 'day' | 'home' | 'dawn' | 'title' | 'kit';
const nightSky = {
  top: '#0a1228',
  mid: '#182440',
  low: '#2c3450',
  stars: 0.6,
  cloud: 0.4,
  cloudCol: '#141c2e',
  cloudLit: '#343c58',
  moon: [-0.45, 0.42, 0.75],
  moonI: 1,
};
const base = (o: any): Env => ({
  interior: true,
  fog: { c: '#141c2c', d: 0.004, max: 0.9 },
  hemi: { s: '#5a5a72', g: '#4a3a2c', i: 0.6 },
  env: 0.4,
  rim: '#3a3a50',
  amb: 'house',
  ...o,
});
const ENV: Record<Exclude<HouseV, 'kit'>, Env> = {
  evening: base({
    sky: { top: '#1a2448', mid: '#5a4668', low: '#a86a60', stars: 0.3, cloud: 0.6, cloudCol: '#2c2848', cloudLit: '#8a5060' },
    fog: { c: '#3a3450', d: 0.006, max: 0.9 },
    sun: { c: '#8a80c0', i: 0.5, dir: [-0.6, 0.5, 0.7] },
    hemi: { s: '#8a7c88', g: '#7a5c40', i: 0.95 },
    post: { exposure: 1.12, bloom: 0.42, sat: 1.06, shadow: '#7a7c8c', high: '#92846e', vig: 0.42 },
  }),
  night: base({
    sky: nightSky,
    sun: { c: '#8fb0e8', i: 1.5, dir: [-0.5, 0.55, 0.75] },
    hemi: { s: '#46587e', g: '#30303a', i: 0.8 },
    wind: 0.7,
    wet: 0.1,
    amb: 'house',
    post: { exposure: 1.28, bloom: 0.6, sat: 1.0, shadow: '#6c7a94', high: '#90826c', vig: 0.55 },
  }),
  title: base({
    sky: nightSky,
    fog: { c: '#16203a', d: 0.012, max: 0.92 },
    sun: { c: '#8fb0e8', i: 1.3, dir: [-0.5, 0.55, 0.75] },
    hemi: { s: '#46587e', g: '#2c2c38', i: 0.95 },
    wind: 0.8,
    amb: 'night',
    interior: false,
    post: { exposure: 1.25, bloom: 0.7, sat: 1.02, shadow: '#6c7a94', high: '#96846a', vig: 0.5 },
  }),
  day: base({
    sky: { top: '#8a9aa4', mid: '#b8c0c0', low: '#d0d0c4', cloud: 1, cloudCol: '#949c9c', cloudLit: '#d8dcd4' },
    fog: { c: '#b0b8b8', d: 0.006, max: 0.9 },
    sun: { c: '#e8ece8', i: 2.6, dir: [-0.55, 0.62, 0.72] },
    hemi: { s: '#c4ccd0', g: '#8a7a64', i: 1.25 },
    env: 0.55,
    rim: '#2a3034',
    post: { exposure: 1.0, bloom: 0.4, sat: 0.96, shadow: '#7c8488', high: '#8c8474', vig: 0.4 },
  }),
  home: base({
    sky: { top: '#5a86b4', mid: '#a8c4d4', low: '#f0dcb8', cloud: 0.5, cloudCol: '#c0c8cc', cloudLit: '#fff4e0' },
    fog: { c: '#c4ccc8', d: 0.004, max: 0.85 },
    sun: { c: '#ffe0b0', i: 5.2, dir: [-0.62, 0.5, 0.68] },
    hemi: { s: '#c0ccd8', g: '#a08058', i: 1.1 },
    env: 0.55,
    rim: '#4a3c30',
    post: { exposure: 0.98, bloom: 0.5, sat: 1.05, shadow: '#7e8290', high: '#948670', vig: 0.4 },
  }),
  dawn: base({
    sky: {
      top: '#5878a8',
      mid: '#f0b89c',
      low: '#ffd09a',
      sun: [0.55, 0.1, 0.83],
      sunCol: '#ffd8a8',
      sunSize: 0.9,
      cloud: 0.55,
      cloudCol: '#a88a9c',
      cloudLit: '#ffcfa8',
    },
    fog: { c: '#d0b0a4', sun: '#ffd0a0', d: 0.007, max: 0.9 },
    sun: { c: '#ffc890', i: 4.6, dir: [0.55, 0.24, 0.83] },
    hemi: { s: '#b0b8d0', g: '#8a6c54', i: 1.15 },
    env: 0.6,
    rim: '#6a5048',
    amb: 'town',
    post: { exposure: 1.0, bloom: 0.55, sat: 1.06, shadow: '#7c7e92', high: '#968470', vig: 0.4 },
  }),
};
/** 114 Shoreline Road. Front door faces the lake (+z). Porch light is always on. */
export function house(v: HouseV): World {
  if (v === 'kit') return showroom();
  const w = new World(0),
    b = w.b,
    r = rng(114);
  w.name = 'house';
  w.env = ENV[v];
  const night = v === 'night' || v === 'title',
    eve = v === 'evening',
    dayish = v === 'day' || v === 'home' || v === 'dawn',
    H = 2.62,
    U = 2.86,
    gy = -0.55;
  const lampsOn = eve;
  const yf = v === 'title';
  w.phys.height = (x, z) => (Math.abs(x) < 5.2 && z > -4.4 && z < 4.3 ? -0.4 : gy - smooth(26, 34, z) * 1.6);
  w.phys.bounds = [-16, -11, 16, 15];
  w.surf = (x, z) => (z > 6.5 ? 'leaves' : z > 4.2 ? 'wood' : z < -0.3 && x < -0.9 ? 'tile' : x < -1 ? 'carpet' : 'wood');
  const stripe = mat('stripes'),
    flor = mat('floral'),
    pan = mat('panel'),
    sid = mat('siding'),
    pl = mat('plaster'),
    wd = '#e8dcc0';
  // ---- ground floor
  N.floor(w, -5, -0.2, -0.9, 4.2, 0, mat('carpet'), '#a8845c');
  N.floor(w, -5, -4.2, -0.9, -0.2, 0, mat('lino'), '#d8c8a0');
  N.floor(w, -0.9, -4.2, 1.9, 4.2, 0, mat('parquet'), '#d8b890');
  N.floor(w, 1.9, -4.2, 5, 4.2, 0, mat('parquet'), '#c8a880');
  const day = dayish ? undefined : undefined;
  void day;
  const win = (u: number, W = 1.25, cur = '#c8a05a'): N.Op => ({ u, w: W, k: 'win', y0: 0.86, y1: 2.12, cur });
  N.wall(w, 5, 4.2, -5, 4.2, H, {
    in_: stripe,
    ic: '#e0cc9c',
    out: sid,
    oc: '#a9b8a8',
    trim: wd,
    ops: [{ u: 4.4, w: 0.94, k: 'door', y1: 2.08 }, win(7.9, 2.1, undefined as any), { u: 1.6, w: 1.2, k: 'win', y0: 0.86, y1: 2.12 }],
  });
  N.curtains(b, -2.9, 0.86, 4.2 - 0.17, 2.1, 1.26, '#c87a3a', 0.24);
  N.wall(w, -5, 4.2, -5, -4.2, H, { in_: stripe, ic: '#e0cc9c', out: sid, oc: '#a9b8a8', ops: [win(2.4, 1.2), win(5.95, 1.1)] });
  N.wall(w, -5, -4.2, 5, -4.2, H, {
    in_: flor,
    ic: '#efe4c8',
    out: sid,
    oc: '#a9b8a8',
    ops: [win(1.9, 1.3, '#d8b85a'), { u: 3.55, w: 0.86, k: 'door' }, win(8.4, 1.1)],
  });
  N.wall(w, 5, -4.2, 5, 4.2, H, { in_: stripe, ic: '#c8d0c0', out: sid, oc: '#a9b8a8', ops: [win(4.2)] });
  N.wall(w, -5, -0.2, -0.9, -0.2, H, { in_: stripe, ic: '#e0cc9c', out: flor, oc: '#efe4c8', ops: [{ u: 2.4, w: 1.7, k: 'arch', y1: 2.16 }] });
  N.wall(w, -0.9, 4.2, -0.9, -4.2, H, {
    in_: pan,
    ic: '#e8c8a0',
    out: stripe,
    oc: '#e0cc9c',
    ops: [
      { u: 1.9, w: 1.7, k: 'arch', y1: 2.16 },
      { u: 6.6, w: 0.92, k: 'door' },
    ],
  });
  N.wall(w, 1.9, -4.2, 1.9, 4.2, H, { in_: stripe, ic: '#c8d0c0', out: pan, oc: '#e8c8a0', ops: [{ u: 7.3, w: 0.88, k: 'door' }] });
  new N.Door(w, 1.9, 0, 3.1, -PI / 2, { col: '#a8784c' });
  w.obj.front = new N.Door(w, 0.6, 0, 4.2, 0, { w: 0.92, h: 2.05, col: '#2f5a5a', glass: false, dir: 1 });
  w.obj.back = new N.Door(w, -1.45, 0, -4.2, 0, { w: 0.84, col: '#d8cfb8', glass: true, dir: 1 });
  // ceilings, with a hole over the stairs
  const cl = mat('plaster');
  for (const [a, c, d, e] of [
    [-5, -4.2, 1.0, 4.2],
    [1.9, -4.2, 5, 4.2],
    [1.0, 2.0, 1.9, 4.2],
    [1.0, -4.2, 1.9, -2.5],
  ]) {
    N.ceil(w, a, c, d, e, H, cl, '#f0e8d4');
  }
  b.use(pl, '#e8dcc4');
  b.box(0.98, H, -0.25, 0.04, U - H, 4.5);
  b.box(1.88, H, -0.25, 0.04, U - H, 4.5);
  b.box(1.45, H, 2.0, 0.9, U - H, 0.04);
  b.box(1.45, H, -2.5, 0.9, U - H, 0.04);
  // stairs: up towards the back
  {
    const n = 14,
      z0 = 2.0,
      z1 = -2.3;
    for (let i = 0; i < n; i++) {
      const z = z0 + ((z1 - z0) * (i + 0.5)) / n,
        y = ((i + 1) * U) / n;
      b.use(mat('wood', { rough: 0.6 }), '#b8885a');
      b.box(1.45, y - 0.035, z, 0.88, 0.035, Math.abs(z1 - z0) / n + 0.03);
      b.use(mat(null, { rough: 0.55, key: 'ipaint' }), wd);
      b.box(1.45, y - U / n, z + 0.15, 0.88, U / n - 0.03, 0.02);
      b.use(mat('carpet'), '#8a4a34');
      b.box(1.45, y, z, 0.5, 0.012, Math.abs(z1 - z0) / n + 0.02);
      if (i < 11) {
        b.use(mat(null, { rough: 0.55, key: 'ipaint' }), wd);
        for (const q of [-0.08, 0.08]) b.cyl(1.03, y, z + q, 0.016, 0.016, 0.86, 7);
      }
    }
    b.use(mat('wood', { rough: 0.45 }), '#8a5a34');
    b.bar(1.03, 0.98, z0 + 0.02, 1.03, 0.98 + U * 0.8, z0 + (z1 - z0) * 0.8, 0.032, 8);
    b.box(1.03, 0, z0 + 0.06, 0.1, 1.12, 0.1, { r: 0.01 });
    b.sphere(1.03, 1.16, z0 + 0.06, 0.06, 0.06, 0.06, 12, 8);
    w.phys.ramp(1.45, (z0 + z1) / 2, 0.9, z0 - z1, U, 0, 0);
    w.phys.box(1.0, (z0 + z1) / 2, 0.06, z0 - z1, 0, 1, 0, { nocam: true });
    b.use(pan, '#e8c8a0');
    b.quad([1.02, 0, z0], [1.02, 0, z1], [1.02, U * 0.99, z1], [1.02, 0.02, z0]);
    b.quad([1.0, 0.02, z0], [1.0, U * 0.99, z1], [1.0, 0, z1], [1.0, 0, z0]);
    w.phys.box(1.45, -1.7, 0.9, 1.2, 0, 1.8);
    b.use(pan, '#e8c8a0');
    b.box(1.45, 0, z1 + 0.02, 0.9, H, 0.04);
  }
  // ---- upstairs
  for (const [a, c, d, e] of [
    [-5, -4.2, 1.0, 4.2],
    [1.9, -4.2, 5, 4.2],
    [1.0, 2.0, 1.9, 4.2],
    [1.0, -4.2, 1.9, -2.3],
  ])
    N.floor(w, a, c, d, e, U, a === -5 ? mat('plank') : mat('parquet'), '#c8a47c');
  const UH = 2.4;
  N.wall(w, 5, 4.2, -5, 4.2, UH, {
    y: U,
    in_: mat('stripes'),
    ic: '#b8c8c0',
    out: sid,
    oc: '#a9b8a8',
    ops: [win(7.4, 1.5, undefined as any), { u: 4.4, w: 0.9, k: 'win', y0: 0.9, y1: 2.0 }, win(1.6, 1.2)],
  });
  N.curtains(b, -2.4, U + 0.86, 4.03, 1.5, 1.26, '#4a7a7a', 0.26);
  N.wall(w, -5, 4.2, -5, -4.2, UH, { y: U, in_: stripe, ic: '#b8c8c0', out: sid, oc: '#a9b8a8', ops: [win(4.2, 1.1, '#4a7a7a')] });
  N.wall(w, -5, -4.2, 5, -4.2, UH, { y: U, in_: stripe, ic: '#b8c8c0', out: sid, oc: '#a9b8a8', ops: [win(2, 1.2, '#4a7a7a')] });
  N.wall(w, 5, -4.2, 5, 4.2, UH, { y: U, in_: flor, out: sid, oc: '#a9b8a8' });
  N.wall(w, -0.9, 4.2, -0.9, -4.2, UH, { y: U, in_: flor, ic: '#e8dcc0', out: stripe, oc: '#b8c8c0', ops: [{ u: 4.0, w: 0.9, k: 'door' }] });
  N.wall(w, 1.9, -4.2, 1.9, 4.2, UH, { y: U, in_: stripe, out: flor, oc: '#e8dcc0', ops: [{ u: 0.9, w: 0.88, k: 'door' }] });
  new N.Door(w, 1.9, U, -3.3, -PI / 2, { col: '#a8784c' });
  N.ceil(w, -5, -4.2, 5, 4.2, U + UH, cl, '#efe6d2');
  b.use(mat('wood', { rough: 0.45 }), '#8a5a34');
  b.bar(0.98, U + 0.92, 2.0, 0.98, U + 0.92, -2.3, 0.03, 8);
  b.bar(0.98, U + 0.92, 2.0, 1.9, U + 0.92, 2.0, 0.03, 8);
  b.use(mat(null, { rough: 0.55, key: 'ipaint' }), wd);
  for (let i = 0; i <= 26; i++) b.cyl(0.98, U, 2.0 - i * 0.165, 0.015, 0.015, 0.92, 6);
  for (let i = 1; i < 6; i++) b.cyl(0.98 + i * 0.153, U, 2.0, 0.015, 0.015, 0.92, 6);
  w.phys.box(0.98, -0.15, 0.08, 4.3, U, U + 1, 0, { nocam: true });
  w.phys.box(1.45, 2.0, 0.9, 0.08, U, U + 1, 0, { nocam: true });
  // a board round the house between the floors: without it you look in under the bedroom
  b.use(mat(null, { rough: 0.62, key: 'wpaint' }), '#efe8d6');
  for (const s of [1, -1]) {
    b.box(0, H - 0.02, s * 4.24, 10.24, U - H + 0.06, 0.08);
    b.box(s * 5.04, H - 0.02, 0, 0.08, U - H + 0.06, 8.4);
  }
  // roof mass so the sun can't get in
  b.use(mat('shingle'), '#5a4a42');
  b.push()
    .t(0, U + UH + 0.12, 0)
    .ry(PI / 2);
  b.prism(
    [
      [-4.9, 0],
      [4.9, 0],
      [0, 3.1],
    ],
    -5.4,
    5.4,
  );
  b.pop();
  // ---- kitchen and table
  const tl = (x: number, z: number) => {
    N.table(w, [x, 0, z, 0], 1.5, 0.92, 0.75, '#b8834e');
    for (const [dx, dz, a] of [
      [-0.45, 0.68, PI],
      [0.4, 0.7, PI + 0.15],
      [-0.42, -0.7, 0.05],
      [0.44, -0.68, 0],
    ])
      N.chair(w, [x + dx, 0, z + dz, a], '#b8834e');
  };
  tl(-3.15, -2.0);
  w.obj.table = V(-3.15, 0.76, -2.0);
  b.use(mat(null, { rough: 0.4, key: 'oilcl' }), '#8a9a86');
  b.box(-3.15, 0.75, -2.0, 1.3, 0.004, 0.75);
  if (eve) {
    N.plate(b, -3.6, 0.757, -1.76);
    N.plate(b, -2.75, 0.757, -1.76);
    N.plate(b, -3.58, 0.757, -2.26);
    b.use(mat(null, { rough: 0.3, key: 'pyrex' }), '#8c2f24');
    b.cyl(-3.05, 0.757, -2.05, 0.15, 0.17, 0.11, 22);
    b.use(mat(null, { rough: 0.9 }), '#c8843c');
    b.cyl(-3.05, 0.85, -2.05, 0.155, 0.155, 0.022, 20);
    for (const [x, z] of [
      [-3.4, -1.6],
      [-2.55, -1.62],
      [-3.36, -2.36],
    ])
      N.glass(b, x, 0.757, z, '#d8e4e0', x < -3.38 || z < -2);
    b.use(mat(null, { rough: 0.6 }), '#4a8a5a');
    b.cyl(-2.62, 0.757, -2.2, 0.024, 0.035, 0.22, 10);
  } else if (v === 'home' || v === 'day') {
    N.plate(b, -3.58, 0.757, -1.76);
    b.use(mat(null, { rough: 0.5 }), '#d8b84a');
    b.box(-3.0, 0.757, -2.1, 0.07, 0.27, 0.19, { r: 0.005 });
    N.glass(b, -3.3, 0.757, -1.7, '#d8e4e0', true);
  }
  N.cabinet(w, [-3.5, 0, -3.86, 0], 2.9, { sink: 0.4, upper: false, col: '#b8c4a0', top: '#d8cba8' });
  for (const [x, L] of [[-4.62, 0.7]]) {
    b.push().t(x, 0, -3.96);
    b.use(mat(null, { rough: 0.55, key: 'ipaint' }), '#b8c4a0');
    b.box(0, 1.45, 0, L, 0.72, 0.34, { r: 0.008 });
    b.col('#aebb96');
    b.box(0, 1.48, 0.175, L - 0.05, 0.66, 0.02, { r: 0.006 });
    b.pop();
  }
  N.stove(w, [-4.62, 0, -2.75, PI / 2]);
  N.fridge(w, [-4.6, 0, -0.72, PI / 2]);
  b.use(mat(null, { rough: 0.5 }), '#c8502f');
  b.box(-2.6, 0.9, -3.95, 0.2, 0.17, 0.26, { r: 0.03 });
  N.crate(b, -1.2, 0.0, -0.55, 0.2, 0.4, 0.3);
  // ---- living room
  N.couch(w, [-4.42, 0, 2.05, PI / 2], 2, '#a86a3c');
  N.couch(w, [-1.95, 0, 0.42, 0.15], 0.96, '#6a7a5a');
  const tv = N.tvset(w, [-1.35, 0, 3.7, -PI * 0.72], eve);
  void tv;
  N.rug(w, [-2.95, 0, 2.05, 0], 2.3, 1.7, '#8a4a34', '#d8b070', '#3f5a58');
  N.table(w, [-3.1, 0, 2.05, PI / 2], 1.0, 0.5, 0.38, '#8a5a34');
  N.books(b, -3.0, 0.38, 2.3, 4, 5);
  b.use(mat(null, { rough: 0.3, key: 'china' }), '#c8642f');
  b.cyl(-3.15, 0.38, 1.75, 0.04, 0.045, 0.09, 14);
  N.table(w, [-4.62, 0, 0.55, 0], 0.5, 0.5, 0.55, '#8a5a34');
  N.lamp(w, [-4.62, 0.55, 0.55, 0], 'table', { on: lampsOn, i: 16, r: 7, shade: '#e8c888', tag: 'lamps' });
  N.shelf(w, [-4.47, 0, -0.02, 0], 0.95, 1.5, { n: 4, seed: 6 });
  N.picture(w, [-4.9, 1.62, 3.4, PI / 2], 0.86, 0.62, 'lakep', (g, a, h) => {
    const q = g.createLinearGradient(0, 0, 0, h);
    q.addColorStop(0, '#d8b48a');
    q.addColorStop(0.5, '#e8d4a8');
    q.addColorStop(0.52, '#5a8a8a');
    q.addColorStop(1, '#2f5a5f');
    g.fillStyle = q;
    g.fillRect(0, 0, a, h);
    g.fillStyle = '#3f5a44';
    g.beginPath();
    g.moveTo(0, h * 0.52);
    for (let i = 0; i <= 20; i++) g.lineTo((i * a) / 20, h * 0.52 - 16 - 14 * noise2(i * 0.7, 3));
    g.lineTo(a, h * 0.52);
    g.fill();
    g.fillStyle = '#f0e4c8';
    g.beginPath();
    g.moveTo(a * 0.6, h * 0.74);
    g.lineTo(a * 0.6, h * 0.34);
    g.lineTo(a * 0.74, h * 0.7);
    g.fill();
    g.fillStyle = '#8c3a24';
    g.fillRect(a * 0.54, h * 0.74, a * 0.22, h * 0.05);
  });
  const fam = (g: CanvasRenderingContext2D, a: number, h: number) => {
    const q = g.createLinearGradient(0, 0, 0, h);
    q.addColorStop(0, '#9ab4b8');
    q.addColorStop(0.62, '#c8c8a4');
    q.addColorStop(1, '#7a8a58');
    g.fillStyle = q;
    g.fillRect(0, 0, a, h);
    const P: any[] = [
      [0.24, 0.3, '#8c3a24', '#6a4a30', 1.05],
      [0.46, 0.34, '#e8d8a8', '#a8622c', 0.98],
      [0.66, 0.5, '#4a7a8a', '#a8622c', 0.75],
      [0.83, 0.6, '#2f6a4a', '#5a3a24', 0.6],
    ];
    for (const [x, y, c, hc, s] of P) {
      g.fillStyle = c;
      g.beginPath();
      g.ellipse(a * x, h * (y + 0.44 * s), a * 0.1 * s, h * 0.32 * s, 0, 0, 7);
      g.fill();
      g.fillStyle = hc;
      g.beginPath();
      g.arc(a * x, h * (y + 0.05), a * 0.075 * s, 0, 7);
      g.fill();
      g.fillStyle = '#e0b890';
      g.beginPath();
      g.ellipse(a * x, h * (y + 0.075), a * 0.055 * s, h * 0.09 * s, 0, 0, 7);
      g.fill();
    }
  };
  N.picture(w, [-0.795, 1.62, 0.75, PI / 2], 0.42, 0.32, 'family', fam, '#b8904a');
  w.obj.family = V(-0.75, 1.6, 0.75);
  N.picture(
    w,
    [-0.795, 1.55, 1.35 - 1.1 - 0.0, PI / 2],
    0.26,
    0.34,
    'nurse',
    (g, a, h) => {
      g.fillStyle = '#a8b8b4';
      g.fillRect(0, 0, a, h);
      g.fillStyle = '#f0ece0';
      g.beginPath();
      g.ellipse(a / 2, h * 0.98, a * 0.36, h * 0.36, 0, 0, 7);
      g.fill();
      g.fillStyle = '#a8562c';
      g.beginPath();
      g.ellipse(a / 2, h * 0.42, a * 0.25, h * 0.24, 0, 0, 7);
      g.fill();
      g.fillStyle = '#e8c09a';
      g.beginPath();
      g.ellipse(a / 2, h * 0.45, a * 0.17, h * 0.18, 0, 0, 7);
      g.fill();
      g.fillStyle = '#f4f0e4';
      g.fillRect(a * 0.34, h * 0.18, a * 0.32, h * 0.09);
      g.strokeStyle = '#8c4a3a';
      g.lineWidth = 3;
      g.beginPath();
      g.arc(a / 2, h * 0.5, 14, 0.3, 2.8);
      g.stroke();
    },
    '#5a3a22',
  );
  // ---- hall
  N.wallphone(w, [-0.8, 1.42, -1.0, PI / 2], '#d8c49a');
  w.obj.phone = V(-0.75, 1.4, -1.0);
  b.use(mat('wood', { rough: 0.6 }), '#8a5a34');
  b.box(-0.78, 1.62, 3.82, 0.04, 0.12, 0.6);
  for (let i = 0; i < 4; i++) {
    b.use(mat(null, { rough: 0.3, metal: 0.8 }), '#b89a5a');
    b.bar(-0.77, 1.66, 3.6 + i * 0.15, -0.7, 1.7, 3.6 + i * 0.15, 0.009, 6);
  }
  b.use(mat('fabric', { rough: 1 }), '#3c5a6a');
  b.surf(
    8,
    5,
    (u, q) => {
      const a = u * TAU;
      return [-0.68 + Math.cos(a) * 0.06 * (0.6 + q * 0.7), 1.68 - q * 0.75, 3.6 + Math.sin(a) * 0.13 * (0.6 + q * 0.5)];
    },
    { closed: true, flip: true },
  );
  N.rug(w, [0.05, 0, 2.6, 0], 1.0, 1.8, '#3f5a58', '#d8b070', '#8a4a34');
  N.clock(
    w,
    [1.78, 1.75, 2.28, -PI / 2],
    v === 'night' ? 3 : eve ? 6 : v === 'dawn' ? 6 : 10,
    v === 'night' ? 12 : eve ? 31 : v === 'dawn' ? 58 : 20,
  );
  const hl = N.lamp(w, [0.1, H, 1.2, 0], 'ceil', { on: eve, i: 17, r: 8, drop: 0.22, tag: 'lamps' });
  void hl;
  const kl = N.lamp(w, [-3.15, H, -2.0, 0], 'ceil', { on: eve, i: 10, r: 7.5, drop: 0.72, shade: '#c8502f', tag: 'lamps', pri: 1.6 });
  w.obj.kitchenL = kl;
  if (eve) w.key = { p: V(-3.15, 1.86, -2.0), t: V(-3.15, 0, -2.0), c: C('#ffc684'), i: 4.5, ang: 1.12, r: 6 };
  // ---- the kids' room: June's half, Toby's half, a line of masking tape
  const y = U;
  N.bed(w, [-4.4, y, 2.95, PI], { c: '#3f6a72', c2: '#d8c8a8' });
  N.bed(w, [-4.4, y, -2.95, 0], { c: '#a83a2c', c2: '#e8dcc0', frame: '#a87a4a' });
  b.use(mat(null, { rough: 0.9, decal: true, key: 'tape' }), '#e0d0a0');
  b.box(-2.95, y + 0.001, 0.0, 4.0, 0.002, 0.05);
  N.table(w, [-1.35, y, 3.0, -PI / 2], 1.2, 0.6, 0.74, '#9a6a3e');
  N.chair(w, [-1.95, y, 3.0, PI / 2 + 0.2], '#9a6a3e');
  N.lamp(w, [-1.2, y + 0.74, 3.45, -PI * 0.7], 'desk', { on: eve || v === 'night', i: 10, r: 5.5, shade: '#c8502f', tag: 'desk' });
  b.use(mat(null, { rough: 0.4, metal: 0.2 }), '#d9682b');
  b.box(-1.3, y + 0.74, 2.8, 0.2, 0.05, 0.26, { r: 0.012 });
  for (let i = 0; i < 14; i++) {
    b.use(mat(null, { rough: 0.4 }), r.pick(['#1c1a18', '#e8dcc0', '#c8502f', '#7fb8ae']));
    b.push()
      .t(-1.12, y + 0.74 + (i % 7) * 0.017, 2.55 - Math.floor(i / 7) * 0.12)
      .ry(r.r(-0.1, 0.1));
    b.box(0, 0, 0, 0.11, 0.016, 0.07);
    b.pop();
  }
  N.shelf(w, [-4.82, y, 0.75, PI / 2], 0.9, 1.35, { n: 4, kind: 'mixed', seed: 9 });
  N.shelf(w, [-4.82, y, -0.85, PI / 2], 0.9, 1.0, { n: 3, kind: 'mixed', seed: 12 });
  N.dresser(w, [-1.25, y, -3.0, -PI / 2], 1.05, 3, '#a87a4a');
  w.obj.dresser = V(-1.3, y + 0.86, -3.0);
  N.rug(w, [-3.0, y, -2.2, 0], 1.7, 1.7, '#2f6a4a', '#e8dcc0', '#e8b04a', true);
  {
    const post = (x: number, yy: number, z: number, a: number, W: number, h: number, k: string, f: any) => {
      b.push().t(x, yy, z).ry(a);
      b.use(mat(null, { map: paint(k, 200, Math.round((200 * h) / W), f), rough: 0.8, key: k }));
      b.pic(0, 0, 0, W, h);
      b.pop();
    };
    post(-4.905, y + 1.62, 2.4, PI / 2, 0.55, 0.75, 'pband', (g: any, a: number, h: number) => {
      g.fillStyle = '#1c2f3c';
      g.fillRect(0, 0, a, h);
      for (let i = 0; i < 9; i++) {
        g.strokeStyle = ['#ffb454', '#e0762a', '#7fb8ae'][i % 3];
        g.lineWidth = 7;
        g.beginPath();
        g.arc(a / 2, h * 0.64, 16 + i * 15, PI, TAU);
        g.stroke();
      }
      g.fillStyle = '#f7ecd6';
      fit(g, 'Night Signals', a / 2, h * 0.84, a * 0.86, 34, F.mk);
    });
    post(-4.905, y + 1.7, -2.5, PI / 2, 0.6, 0.8, 'phock', (g: any, a: number, h: number) => {
      g.fillStyle = '#e8dcc0';
      g.fillRect(0, 0, a, h);
      g.fillStyle = '#23583e';
      g.fillRect(0, h * 0.62, a, h * 0.38);
      g.strokeStyle = '#c8402c';
      g.lineWidth = 9;
      g.beginPath();
      g.moveTo(a * 0.2, h * 0.2);
      g.lineTo(a * 0.66, h * 0.76);
      g.lineTo(a * 0.86, h * 0.76);
      g.stroke();
      g.fillStyle = '#1c1712';
      g.beginPath();
      g.ellipse(a * 0.32, h * 0.76, 17, 8, 0, 0, 7);
      g.fill();
      g.fillStyle = '#e8dcc0';
      fit(g, 'Marrow Muskies', a / 2, h * 0.9, a * 0.9, 34, F.cap);
    });
  }
  {
    b.use(mat(null, { rough: 0.5 }), '#c8402c');
    b.box(-3.6, y + 0.03, -1.4, 0.2, 0.08, 0.1, { r: 0.02 });
    b.col('#e8b84a');
    b.box(-3.2, y + 0.03, -1.1, 0.16, 0.07, 0.09, { r: 0.02 });
    b.use(mat('wood'), '#c8a070');
    b.push()
      .t(-2.2, y + 0.02, -3.7)
      .ry(0.4)
      .rx(PI / 2);
    b.box(0, -0.6, -0.01, 0.045, 1.2, 0.02);
    b.box(0.11, -0.62, -0.01, 0.26, 0.06, 0.02);
    b.pop();
    for (let i = 0; i < 6; i++) {
      b.use(mat(null, { rough: 0.6 }), r.pick(['#e8dcc0', '#7fb8ae', '#e8b84a', '#c8502f']));
      b.push()
        .t(-2.6 + r.r(-0.7, 0.7), y + 0.004, -1.7 + r.r(-0.5, 0.5))
        .ry(r() * 3);
      b.box(0, 0, 0, 0.065, 0.002, 0.09);
      b.pop();
    }
  }
  const ul = N.lamp(w, [-2.95, y + UH, 0, 0], 'ceil', { on: eve, i: 15, r: 7.5, drop: 0.24, tag: 'uplamp' });
  void ul;
  const land = N.lamp(w, [0.1, y + UH, -0.6, 0], 'ceil', { on: eve, i: 12, r: 6.5, drop: 0.2, tag: 'lamps' });
  void land;
  if (night && !yf) {
    const nl = w.light(-1.05, y + 0.35, -1.4, '#ffb060', 5, 5, { tag: 'nl' });
    void nl;
    const h = halo('#ffb060', 0.4, 0.6);
    h.position.set(-1.0, y + 0.3, -1.4);
    w.scene.add(h);
    w.light(-3.1, 1.6, -3.4, '#8ab0e0', 5, 7, {});
    w.light(-3, 1.4, 3.2, '#8ab0e0', 6, 7, {});
    w.light(0.1, 1.9, 2.6, '#ffb060', 5, 6, { tag: 'porchspill' });
  }
  if (dayish) {
    w.light(-3.1, 1.7, -3.2, v === 'day' ? '#dfe8ec' : '#ffe8c4', 9, 7, {});
    w.light(-3, 1.7, 3.2, v === 'day' ? '#dfe8ec' : '#ffe0b0', 10, 7, {});
    w.light(0, 1.9, 3, '#e8ece4', 7, 7, {});
    w.light(-2.6, y + 1.5, 3, '#f0e8d4', 9, 7, {});
    w.light(-3, y + 1.5, -3, '#e8ece4', 8, 7, {});
  }
  // ---- porch
  b.use(mat('plank'), '#8f8676');
  b.box(0, -0.12, 5.35, 10, 0.1, 2.3);
  w.phys.box(0, 5.35, 10, 2.3, -1.5, -0.02);
  b.use(mat(null, { rough: 0.62, key: 'wpaint' }), '#efe8d6');
  b.box(0, -0.4, 6.47, 10, 0.28, 0.05);
  const posts = [-4.9, -2.7, -0.55, 1.75, 3.4, 4.9];
  for (const x of posts) {
    b.box(x, -0.02, 6.36, 0.13, 2.5, 0.13);
    b.box(x, 2.34, 6.36, 0.22, 0.1, 0.22);
  }
  for (let i = 0; i < posts.length - 1; i++) {
    if (i === 2) continue;
    const a = posts[i],
      c = posts[i + 1];
    b.box((a + c) / 2, 0.76, 6.36, c - a, 0.06, 0.08);
    b.box((a + c) / 2, 0.1, 6.36, c - a, 0.05, 0.05);
    const k = Math.round((c - a) / 0.16);
    for (let j = 1; j < k; j++) b.box(a + ((c - a) * j) / k, 0.12, 6.36, 0.035, 0.66, 0.035);
    w.phys.box((a + c) / 2, 6.36, c - a, 0.12, -1, 0.9, 0, { nocam: true });
  }
  b.box(0, 2.48, 5.35, 10.2, 0.16, 2.4);
  b.use(mat('board', { bump: 0.35 }), '#c8d4cc');
  b.box(0, 2.46, 5.3, 9.9, 0.02, 2.2);
  b.use(mat('shingle'), '#5a4a42');
  // its upper edge ends inside the wall, not in June's room
  b.push().t(0, 2.86, 5.5).rx(0.2);
  b.box(0, -0.05, 0, 10.7, 0.09, 2.6);
  b.pop();
  b.use(mat('plank'), '#8a8070');
  for (let i = 0; i < 3; i++) b.box(0.6, -0.17 - i * 0.15, 6.65 + i * 0.3, 1.9, 0.055, 0.33);
  w.phys.ramp(0.6, 6.98, 1.9, 1.05, -0.02, gy, 0);
  w.phys.bounds[3] = 15;
  X.pumpkin(b, 1.55, -0.02, 6.05, 0.2);
  X.pumpkin(b, 1.22, -0.02, 6.16, 0.13);
  X.pumpkin(b, -0.35, -0.02, 6.12, 0.17);
  b.use(mat('kraft', { rough: 1 }), '#8a6a44');
  b.box(0.6, -0.02, 4.72, 0.86, 0.02, 0.5, { r: 0.005 });
  b.push().t(-3.4, 0, 5.2);
  b.use(mat('plank'), '#c9bfa8');
  b.box(0, 0.42, 0, 1.4, 0.05, 0.46);
  b.box(0, 0.52, -0.22, 1.4, 0.46, 0.04);
  b.use(mat('metal'), '#666');
  for (const s of [1, -1]) b.bar(s * 0.66, 0.45, 0, s * 0.66, 2.46, 0, 0.008, 4);
  b.solid(0, 0, 0, 1.5, 0.9, 0.5, { nocam: true });
  b.pop();
  b.push().t(-0.32, 1.72, 4.295);
  b.use(
    mat(null, {
      map: paint('n114', 128, 64, (g, a, h) => {
        g.fillStyle = '#23302e';
        g.fillRect(0, 0, a, h);
        g.fillStyle = '#e8d8a8';
        fit(g, '114', a / 2, h / 2 + 3, a * 0.86, 48, F.ov, 800);
      }),
      rough: 0.5,
      key: 'n114',
    }),
  );
  b.pic(0, 0, 0, 0.32, 0.16);
  b.pop();
  // the porch light. it is always on
  {
    const lx = 1.36,
      ly = 1.96,
      lz = 4.42;
    b.use(mat(null, { rough: 0.4, metal: 0.5 }), '#2a2622');
    b.box(lx, ly + 0.1, lz - 0.12, 0.1, 0.2, 0.04);
    b.tube(
      [
        [lx, ly + 0.24, lz - 0.1],
        [lx, ly + 0.3, lz - 0.04],
        [lx, ly + 0.24, lz],
      ],
      0.012,
      6,
    );
    b.use(mat(null, { rough: 0.35, side: THREE.DoubleSide, key: 'enamel' }), '#2f4a48');
    b.lathe(
      lx,
      ly + 0.1,
      lz,
      [
        [0.13, -0.01],
        [0.115, 0.03],
        [0.045, 0.1],
        [0.02, 0.14],
      ],
      18,
    );
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.046, 14, 10), glow('#ffc070', 9));
    bulb.position.set(lx, ly + 0.04, lz);
    bulb.scale.y = 1.25;
    w.scene.add(bulb);
    const h = halo('#ffb260', 1.3, 0.6);
    h.position.copy(bulb.position);
    w.scene.add(h);
    const pl2 = w.light(lx, ly - 0.1, lz + 0.25, '#ffb060', dayish ? 5 : 19, 11, { mesh: bulb, halo: h, tag: 'porch', moths: true, pri: 2 });
    w.obj.porch = pl2;
    w.obj.bulb = bulb.position.clone();
    w.obj.switchP = V(1.32, 1.25, 4.02);
    b.use(mat(null, { rough: 0.4 }), '#efe6d0');
    b.box(1.32, 1.2, 4.11, 0.075, 0.115, 0.012, { r: 0.003 });
    b.box(1.32, 1.245, 4.1, 0.014, 0.026, 0.02);
    const mo = new Moths(26, { path: 0.4, size: 0.055, glow: 0.8, c: '#ffe2b0' } as any) as any;
    mo.centres([bulb.position], 26);
    w.scene.add(mo.mesh);
    w.obj.moths = mo;
    if (dayish && v !== 'dawn') mo.mesh.visible = false;
    if (!dayish) {
      w.key = w.key || { p: V(lx, ly, lz + 0.12), t: V(0.7, -0.4, 6.6), c: C('#ffb468'), i: 17, ang: 1.25, r: 9 };
    }
  }
  // ---- outside
  X.terrain(
    w,
    [-34, 6, 34, 30],
    2,
    () => mat('grass'),
    (x, z) => C('#fff').multiplyScalar(0.85 + 0.3 * noise2(x * 0.3, z * 0.3)),
  );
  X.terrain(
    w,
    [-34, -20, 34, -4],
    2,
    () => mat('grass'),
    (x, z) => C('#fff').multiplyScalar(0.85 + 0.3 * noise2(x * 0.3, z * 0.3)),
  );
  X.strip(
    w,
    [
      [0.6, 7.2],
      [0.6, 12.6],
    ],
    1.3,
    { m: mat('concrete'), y: 0.03, crown: 0 },
  );
  X.strip(
    w,
    [
      [-34, 13.4],
      [34, 13.4],
    ],
    1.7,
    { m: mat('concrete'), y: 0.06, crown: 0 },
  );
  X.strip(
    w,
    [
      [-34, 18.6],
      [34, 18.6],
    ],
    7,
    { m: mat('asphalt', { bump: 0.45 }), y: 0.03 },
  );
  X.dashes(
    w,
    [
      [-34, 18.6],
      [34, 18.6],
    ],
    {},
  );
  X.mailbox(b, 2.6, gy, 12.3, PI, 'Maki');
  const lon = !dayish;
  X.streetLamp(w, -9, 14.6, 0, { on: lon, y: gy });
  X.streetLamp(w, 13, 14.6, 0, { on: lon, y: gy });
  const f = new Flora(w);
  f.maple(-4.6, 11.2, { h: 8, seed: 3, y: gy });
  f.maple(7.5, 11.4, { h: 7, seed: 6, y: gy });
  f.maple(-14, 24.5, { h: 8, seed: 7, y: gy });
  f.birch(5, 25, { h: 9, seed: 9, y: gy });
  f.maple(18, 24.6, { h: 8, seed: 11, y: gy });
  for (const x of [-4.2, -2.6, 2.9, 4.4]) f.bush(x, 7.1, { r: 0.5, y: gy, seed: x * 3 + 20 });
  f.grass([-16, 7, 16, 12.6], 1100, (x) => Math.abs(x - 0.6) < 1, undefined, 0.3);
  f.litter([-14, 6.9, 14, 21], 700, () => false);
  f.maple(-6, -9, { h: 8, seed: 21, y: gy });
  f.hedge(-11, -10, 11, -10, 1.6);
  f.litter([-10, -10, 10, -4.6], 250);
  f.done();
  const lk = lake(
    500,
    260,
    night
      ? { deep: '#0a1424', sky: '#1c2840', low: '#343c58', glit: '#b8c8f0', chop: 0.6 }
      : v === 'dawn'
        ? { deep: '#5a6478', sky: '#e8b0a0', low: '#ffd0a0', glit: '#ffe8c0', chop: 0.6 }
        : eve
          ? { deep: '#2a3450', sky: '#6a5070', low: '#a87068', glit: '#d8a090', chop: 0.6 }
          : { deep: '#4a6470', sky: '#b0c4cc', low: '#e0dcc8', glit: '#ffffff', chop: 0.8 },
  ) as any;
  lk.position.set(0, gy - 1.1, 160);
  w.scene.add(lk);
  const hc = night ? '#141c30' : v === 'dawn' ? '#a88a94' : eve ? '#4a4260' : '#8a9aa0';
  X.hills(w, 260, 26, hc, -1.5, 1.5, -2, 5);
  {
    const du = motes(90, [7, 2.6, 7], {
      c: dayish ? '#fff0d0' : '#ffd8a0',
      size: 0.012,
      vel: [0.02, 0.01, 0.02],
      swirl: 0.25,
      add: true,
      kind: 'dot',
      op: v === 'home' || v === 'dawn' ? 0.5 : 0.2,
    } as any) as any;
    w.scene.add(du);
    w.ups.push(() => du.follow?.(E.cam));
    if (yf || v === 'dawn') {
      const lf = motes(50, [20, 7, 16], {
        c: '#d98a3a',
        size: 0.09,
        vel: [0.7, -0.5, 0.2],
        swirl: 0.8,
        kind: 'leaf',
        op: yf ? 0.5 : 1,
      } as any) as any;
      w.scene.add(lf);
      w.ups.push(() => lf.follow?.(E.cam));
    }
  }
  w.mark('frontin', 0.5, 3.2, PI, 0)
    .mark('porch', 0.6, 5.4, 0, -0.02)
    .mark('porchgirl', 0.62, 5.55, PI, -0.02)
    .mark('walk', 0.6, 8.2, PI, gy)
    .mark('gate', 0.6, 12.6, PI, gy)
    .mark('street', 0.6, 15.6, PI, gy)
    .mark('phone', -0.28, -1.0, -PI / 2, 0)
    .mark('hall', 0, 0.8, PI, 0)
    .mark('dining', -3.1, -0.9, PI, 0)
    .mark('stove', -4.0, -2.75, -PI / 2, 0)
    .mark('sink', -3.1, -3.3, PI, 0)
    .mark('backdoor', -1.45, -3.6, PI, 0)
    .mark('backyard', -1.45, -5.6, PI, gy)
    .mark('living', -2.4, 1.6, -PI / 2, 0)
    .mark('sofa', -4.28, 1.75, PI / 2, 0)
    .mark('stairs', 1.45, 2.5, PI, 0)
    .mark('landing', 0.2, -2.0, PI, U)
    .mark('kids', -1.6, 0.2, -PI / 2, U)
    .mark('kidsmid', -2.9, 0.4, -PI / 2, U)
    .mark('junebed', -3.55, 2.7, -PI / 2, U)
    .mark('tobybed', -3.55, -2.6, -PI / 2, U)
    .mark('desk', -1.95, 3.0, PI / 2, U)
    .mark('dress', -1.95, -3.0, PI / 2, U)
    .mark('window', -2.4, 3.4, 0, U)
    .mark('chairA', -3.6, -1.32, PI, 0)
    .mark('chairB', -2.75, -1.3, PI, 0)
    .mark('chairC', -3.57, -2.7, 0, 0)
    .mark('chairD', -2.71, -2.68, 0, 0);
  w.obj.U = U;
  void board;
  void V;
  w.build();
  return w;
}
