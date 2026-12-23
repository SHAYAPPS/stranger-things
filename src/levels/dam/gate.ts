import * as THREE from 'three';
import { World } from '../../core/world';
import { mat } from '../../gfx/materials';
import { lake } from '../../gfx/sky';
import { mist, halo } from '../../gfx/fx';
import * as X from '../../kit/ext';
import * as N from '../../kit/int';
import { paint, board } from '../../kit/signs';
import { parkedCar } from '../../kit/cars';
import { Builder } from '../../gfx/builder';
import { Flora } from '../../kit/flora';
import { PI, rng, lerp } from '../../core/util';
import { glowsOf } from '../../kit/glows';
import { air, metalM, paintM } from '../works/kit';
import { boardM, bulkhead, conM, haz } from './shared';
/** the road along the top. Water on one side, a long drop on the other, a locked gate at the end */
export function gate(): World {
  const w = new World(0),
    b = w.b,
    r = rng(9);
  w.name = 'gate';
  w.env = {
    ...air({ cold: 1 }),
    sky: {
      top: '#0a1226',
      mid: '#182840',
      low: '#2c3e54',
      stars: 0.75,
      cloud: 0.45,
      cloudCol: '#121c2c',
      cloudLit: '#30425c',
      moon: [0.2, 0.42, 0.88],
      moonI: 1,
    },
    fog: { c: '#1a283a', sun: '#30465c', d: 0.011, k: 0.05, y: 0, max: 0.94 },
    sun: { c: '#9cbcf0', i: 1.9, dir: [0.2, 0.6, 0.75] },
    hemi: { s: '#5a7098', g: '#2c3230', i: 1.3 },
    env: 0.7,
    wind: 1.4,
    wet: 0.4,
    rim: '#34507a',
    amb: 'shorenight',
    post: { stock: 'night', exposure: 1.25, bloom: 0.65, sat: 1, shadow: '#6a7c94', high: '#928468', vig: 0.55 },
  };
  const con = conM(),
    form = boardM(),
    metal = metalM();
  w.phys.height = (x, z) => (x > 33 ? 0.02 * (x - 33) : z > 4.6 ? -7 : z < -4.6 ? -30 : 0);
  w.phys.bounds = [-29.4, -4.1, 62, 4.1];
  w.surf = () => 'road';
  b.use(con, '#b8bcb0');
  b.box(2, -26, 0, 64, 25.98, 9.6);
  w.phys.box(2, 0, 64, 9.6, -5, 0);
  X.strip(
    w,
    [
      [-30, 0],
      [36, 0],
    ],
    6.8,
    { m: mat('asphalt', { bump: 0.45 }), y: 0.02, crown: 0.02 },
  );
  X.strip(
    w,
    [
      [33, 0],
      [50, 0.4],
      [84, 5],
    ],
    7,
    { m: mat('asphalt', { bump: 0.45 }), y: 0.05 },
  );
  X.dashes(
    w,
    [
      [-28, 0],
      [34, 0],
    ],
    {},
  );
  for (const s of [1, -1]) {
    b.use(con, '#b0b4a8');
    b.box(2, 0, s * 4.5, 64, 1.05, 0.42);
    b.box(2, 1.05, s * 4.5, 64, 0.1, 0.56);
    w.phys.box(2, s * 4.5, 64, 0.5, -1, 1.15, 0, { nocam: true });
    for (let i = 0; i < 9; i++) b.box(-28 + i * 7.6, 0, s * 4.62, 0.8, 1.3, 0.6);
  }
  // station house at the west end
  b.push()
    .t(-32.4, 0, 0)
    .ry(PI / 2);
  b.use(form, '#a8aca0');
  b.box(0, 0, 0, 9.4, 6.4, 6);
  b.solid(0, 0, 0, 9.6, 7, 6);
  b.use(con, '#8a8e84');
  b.box(0, 6.4, 0, 10, 0.5, 6.6);
  X.door_(b, 0, 0, 3.02, '#5a6e62', { w: 1.2, h: 2.2, trim: '#7a8a7e' });
  for (const s of [-3, 3]) X.window_(b, w, s, 1.4, 3.02, 1.4, 1.1, { lit: '#a8793a', trim: '#7a8a7e' });
  board(b, 0, 3.6, 3.05, 5.4, 0.9, 'Marrow Dam', { sub: 'U.S. Naval Acoustic Station', bg: '#23405a', fg: '#f0e8d4' });
  b.pop();
  bulkhead(w, -29.36, 2.75, 0, PI / 2, { i: 22, r: 10 });
  // gate and fence at the east end
  const fence = (g: THREE.Object3D | null, x0: number, z0: number, x1: number, z1: number) => {
    const q = g ? new Builder() : b,
      L = Math.hypot(x1 - x0, z1 - z0),
      n = Math.round(L / 2.4);
    const t = paint('chain', 64, 64, (c, a) => {
      c.clearRect(0, 0, a, a);
      c.strokeStyle = '#c8ccc4';
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(a, a);
      c.moveTo(a, 0);
      c.lineTo(0, a);
      c.stroke();
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    q.use(mat(null, { map: t, alphaTest: 0.4, rough: 0.5, metal: 0.4, side: THREE.DoubleSide, key: 'chain' }), '#a8b0a8');
    q.quad([x0, 0.05, z0], [x1, 0.05, z1], [x1, 2.6, z1], [x0, 2.6, z0], [0, 0, L * 5, 0, L * 5, 13, 0, 13]);
    q.use(metal, '#8a948c');
    for (let i = 0; i <= n; i++) q.bar(lerp(x0, x1, i / n), 0, lerp(z0, z1, i / n), lerp(x0, x1, i / n), 2.75, lerp(z0, z1, i / n), 0.035, 7);
    for (const y of [0.1, 1.35, 2.6]) q.bar(x0, y, z0, x1, y, z1, 0.022, 6);
    if (g) {
      (q as Builder).build(g);
    }
  };
  const GX = 32;
  w.obj.gates = [] as THREE.Group[];
  for (const s of [1, -1]) {
    const g = new THREE.Group();
    g.position.set(GX, 0, s * 3.9);
    fence(g, 0, 0, 0, -s * 3.85);
    w.scene.add(g);
    w.obj.gates.push(g);
  }
  w.obj.gateCol = w.phys.box(GX, 0, 0.3, 8, -1, 3, 0, { nocam: true });
  fence(null, GX, 4.1, GX, 9);
  fence(null, GX, -4.1, GX, -9);
  b.use(mat(null, { map: haz(1), rough: 0.6, key: 'haz' }));
  w.mark('gate', GX - 1.6, 0, PI / 2, 0);
  {
    b.push()
      .t(GX - 1.8, 0, 3.5)
      .ry(-PI / 2);
    b.use(form, '#a8aca0');
    b.box(0, 0, 0, 1.6, 2.5, 1.5, { solid: true });
    b.use(con, '#8a8e84');
    b.box(0, 2.5, 0, 1.9, 0.14, 1.8);
    X.window_(b, w, 0, 1.1, 0.77, 0.9, 0.9, { lit: '#a8793a', trim: '#7a8a7e' });
    b.pop();
  }
  for (const s of [1, -1]) {
    const x = GX - 0.4;
    b.use(metal, '#5a645c');
    b.bar(x, 0, s * 4.3, x, 5.2, s * 4.3, 0.06, 8);
    b.box(x - 0.15, 5.1, s * 4.3, 0.5, 0.3, 0.4);
    const h = halo('#e8f0ff', 2, 0.8);
    h.position.set(x - 0.45, 5.2, s * 4.3);
    w.scene.add(h);
    w.light(x - 1.6, 4.6, s * 3.4, '#dce8ff', 50, 15, { tag: 'flood', pri: 1.3, halo: h, moths: true });
  }
  /* real lamps have moths. When one goes out, they go */
  for (const [x, z] of [
    [-18, 3.6],
    [-6, -3.6],
    [6, 3.6],
    [18, -3.6],
  ])
    X.streetLamp(w, x, z, z > 0 ? PI : 0, { on: true, tag: 'crest', y: 0 });
  w.obj.moths = glowsOf(w).moths;
  /* sand for the winter, in boxes, with a lid that keeps the snow out. Every fall somebody shortens one shovel */
  for (const [x, z] of [
    [-12, -2.6],
    [0.5, 2.5],
    [11, -2.4],
    [22.6, 2.2],
  ]) {
    const s = z > 0 ? -1 : 1;
    b.solid(x, 0, z, 1.3, 1.0, 1.0, { nocam: true });
    b.use(mat('board', { bump: 0.5 }), '#6a7a5e');
    b.box(x, 0.05, z, 1.26, 0.8, 0.96);
    b.use(paintM(), '#46543e');
    for (const q of [-0.56, 0.56]) b.box(x + q, 0.02, z + s * 0.49, 0.09, 0.84, 0.03);
    b.box(x, 0, z, 1.2, 0.05, 0.9);
    b.push()
      .t(x, 0.9, z)
      .rx(s * 0.12);
    b.box(0, -0.02, 0, 1.4, 0.06, 1.12, { r: 0.01 });
    for (const q of [-0.45, 0.45]) b.box(q, 0.04, 0, 0.08, 0.02, 1.08);
    b.pop();
    b.push()
      .t(x, 0.47, z + s * 0.485)
      .ry(s > 0 ? 0 : PI);
    board(b, 0, 0, 0, 0.62, 0.22, 'Sand', { bg: '#5c6c52', fg: '#e8e0c4' });
    b.pop();
    N.crate(b, x + 0.95, 0, z + 0.3, 0.4, 0.6, 0.5);
    w.hide(x - 1.1, z, PI / 2, true);
  }
  parkedCar(b, 'pickup', '#5a6a72', -20, 0.03, -2.7, PI / 2);
  parkedCar(b, 'sedan', '#5a6a72', 13.6, 0.03, 2.7, -PI / 2);
  const lk = lake(700, 500, { deep: '#050c14', sky: '#14243a', low: '#26384c', glit: '#b8d0f8', chop: 0.9 });
  lk.position.set(0, -3.2, 256);
  w.scene.add(lk);
  X.hills(w, 330, 34, '#101a2c', -1.5, 1.5, -6, 3);
  X.hills(w, 180, 44, '#0c1420', 1.7, 4.6, -40, 9);
  const f = new Flora(w);
  w.phys.height = (
    (h0) => (x: number, z: number) =>
      h0(x, z)
  )(w.phys.height);
  for (let i = 0; i < 40; i++) {
    const x = r.r(36, 86),
      z = r.s() * r.r(6.5, 34);
    f.pine(x, z, { h: r.r(9, 17), seed: i, y: 0 });
  }
  f.grass([34, -14, 70, 14], 500, (_x, z) => Math.abs(z) < 4.4, undefined, 0.6);
  f.done();
  X.terrain(
    w,
    [32.6, -46, 110, 46],
    4,
    () => mat('grass'),
    () => new THREE.Color('#b8c0a8'),
    -0.06,
  );
  w.scene.add(mist(14, [-30, 6, 60, 40], -1.5, 18, '#5a7890', 0.1, 6));
  w.mark('door', -28.2, 0, PI / 2, 0)
    .mark('start', -26.5, 0, PI / 2, 0)
    .mark('mid', 2, 0, PI / 2, 0)
    .mark('climb', -23, 3.2, PI / 2, 0)
    .mark('truckfar', 60, 0.6, -PI / 2, 0.1)
    .mark('truckin', 26, 0, -PI / 2, 0)
    .mark('truckstop', 24, 0.2, -PI / 2, 0);
  w.build();
  return w;
}
