// Old Marrow, the town at the bottom of the lake. It has not been drowned so much as kept.
// Each part of it is a file of its own in this folder; this one puts them together in the right order.
import * as THREE from 'three';
import { World } from '../../core/world';
import { mat } from '../../gfx/materials';
import { Builder } from '../../gfx/builder';
import * as X from '../../kit/ext';
import * as N from '../../kit/int';
import { oldCar } from '../../kit/cars';
import { board } from '../../kit/signs';
import { PI, V } from '../../core/util';
import { ENV, air } from './air';
import { lastEvening } from './carts';
import { church } from './church';
import { iron, type OldV, pack, Panes, type Town } from './common';
import { lit, streetLamps, thrift } from './lamps';
import { farHouses, green, ground, valley } from './land';
import { dwellers, ripples } from './drowned';
import { lindqvist, UP } from './lindqvist';
import { places } from './marks';
import { school } from './school';
import { broom, families, HOMES, lyric, shops, things } from './street';
export type { OldV } from './common';
export { still, person, gaze, otherWay, standAll, restless, find, give, hands, holds } from './people';
export type { Person } from './people';
export { thirtySix, soul, keepId } from './thirtysix';
export { oldtownLife } from './life';
export { operate, HILL, TAKEN } from './exchange';
export type { Exchange } from './exchange';
/** Old Marrow. The road comes down from the north (-z). The church is at the bottom of the street (+z). */
export function oldtown(v: OldV): World {
  const w = new World(26),
    b = w.b,
    deep = v === 'deep' || v === 'hour',
    c = new THREE.Color();
  w.name = 'oldtown';
  w.env = ENV[v];
  const T: Town = {
    w,
    b,
    v,
    deep,
    y: 0.35,
    H: 2.7,
    wp: (q) => (deep ? c.set(q).multiplyScalar(0.95).lerp(new THREE.Color('#6a8a84'), 0.1).getStyle() : q),
    trim: deep ? '#dfe2d2' : v === 'bell' ? '#ece4d0' : '#e0d8c4',
    stone: deep ? '#a8b0a4' : '#a8a498',
    roof: deep ? '#5a5650' : '#4c443e',
    panes: new Panes(),
  };
  ground(T);
  farHouses(T);
  lindqvist(T);
  school(T);
  church(T);
  w.obj.homes = HOMES.map(([x, z, a, o], i) =>
    X.house(w, x, z, a, {
      seed: 60 + i,
      ruin: true,
      lit: 0,
      porchOn: false,
      pumpkin: false,
      w: 8.4,
      d: 7.4,
      porchTag: 'old' + i,
      roof: T.roof,
      trim: T.trim,
      ...o,
      col: T.wp(o.col),
      door: T.wp(o.door),
    }),
  );
  shops(T);
  lyric(T);
  families(T);
  things(T);
  streetLamps(T);
  count(T);
  trough(T);
  kerb(T);
  green(T);
  if (v === 'bell') {
    lastEvening(T);
    valley(T);
  }
  air(T);
  if (deep) broom(T);
  if (v === 'deep') {
    dwellers(T, { board: w.obj.board, counter: w.obj.candy });
    // the light that comes up again, on every ceiling one can stand under
    ripples(T, [
      [-17.4, -30.4, -8.6, -28.1, T.y + T.H],
      [-12.9, -28.1, -8.6, -21.6, T.y + T.H],
      [-17.4, -27.0, -12.9, -21.6, T.y + T.H],
      [-12.8, -30.4, -8.6, -27.1, UP + 2.6],
      [-17.4, -26.9, -8.6, -25.1, UP + 2.6],
      [8.6, -5.9, 18.4, 1.9, T.y + 3.4],
      [-4.9, 33.5, 4.9, 47.9, 5.03],
      [-17.65, 0.65, -10.4, 10.15, 3.24],
    ]);
  }
  places(T);
  lit(T);
  T.panes.build(w);
  thrift(T);
  pack(b);
  w.build();
  return w;
}
/** the sign that keeps count */
function count(T: Town) {
  const { w, b, deep } = T,
    x = 5.6,
    z = -47,
    y = w.phys.height(x, z);
  b.push()
    .t(x, y, z)
    .ry(PI - 0.25);
  b.use(mat('wood'), '#7a6e5c');
  for (const s of [0.95, -0.95]) b.box(s, -0.3, -0.07, 0.14, 2.9, 0.14);
  const q = (w.obj.sign = new THREE.Group());
  q.position.copy(b.world(0, 2.0, 0.02));
  q.rotation.y = PI - 0.25;
  b.pop();
  w.obj.pop = (n: number | string) => {
    q.clear();
    const bb = new Builder();
    board(bb, 0, 0, 0, 2.5, 1.2, 'Old Marrow', { sub: 'pop. ' + n, bg: '#e8dcbc', fg: '#2a3a34', frame: '#5a4c3a', age: deep ? 1.5 : 1 });
    bb.build(q);
    q.traverse((m: any) => (m.castShadow = true));
  };
  w.obj.pop(deep ? 36 : 214);
  w.scene.add(q);
  w.obj.signP = q.position.clone();
  w.phys.box(x, z, 2.2, 0.2, y - 1, y + 2.6, PI - 0.25, { nocam: true });
  w.mark('sign', 3.8, -48.6, 0.6);
}
/** the green: a stone trough, two benches */
function trough(T: Town) {
  const { w, b, wp, deep } = T,
    [x, z] = [2.6, 24.6];
  b.use(mat('stone'), T.stone);
  b.lathe(
    x,
    0,
    z,
    [
      [0.9, -0.05],
      [0.85, 0.02],
      [0.88, 0.42],
      [0.86, 0.46],
      [0.72, 0.46],
      [0.7, 0.42],
      [0.66, 0.1],
      [0.001, 0.1],
    ],
    22,
  );
  b.solid(x, -0.2, z, 1.6, 0.66, 1.6, { nocam: true });
  // the trough has water in it. Down here that is only a matter of opinion
  b.use(mat(null, { rough: 0.05, metal: 0.3, env: 2, key: 'glassdark' }), deep ? '#1c4a4a' : '#2a3440');
  b.cyl(x, 0.36, z, 0.7, 0.7, 0.004, 22);
  b.use(iron(), wp('#3c5a4a'));
  b.cyl(x, 0.1, z, 0.12, 0.09, 0.93, 12);
  b.cyl(x, 1.03, z, 0.11, 0.06, 0.16, 12);
  b.tube(
    [
      [x, 0.82, z],
      [x, 0.9, z - 0.3],
      [x, 0.78, z - 0.46],
      [x, 0.68, z - 0.48],
    ],
    0.035,
    8,
  );
  b.tube(
    [
      [x, 1.12, z],
      [x, 1.2, z + 0.26],
      [x, 0.7, z + 0.54],
    ],
    0.022,
    7,
  );
  w.obj.trough = V(x, 0.46, z);
  X.bench(b, -3.6, 0, 26.0, PI / 2);
  X.bench(b, 4.4, 0, 27.4, -PI / 2);
}
/** what people left on the kerb because the last truck was full. It is also what you can crouch behind */
function kerb(T: Town) {
  const { w, b, wp, deep } = T;
  const junk = (x: number, z: number, a: number, k: number) => {
    // the sidewalk is ten centimetres high
    b.push().t(x, 0.1, z).ry(a);
    if (k === 0) {
      // a chest of drawers with one drawer that will not shut
      b.use(mat('wood'), wp('#9a6a3c'));
      b.box(0, 0.08, 0, 1, 0.82, 0.45, { solid: { nocam: true } });
      b.box(0, 0.9, 0.0, 1.08, 0.05, 0.5);
      for (const s of [1, -1]) for (const q of [1, -1]) b.box(s * 0.44, 0, q * 0.17, 0.06, 0.1, 0.06);
      b.col(wp('#a87848'));
      for (let i = 0; i < 3; i++) b.box(0, 0.13 + i * 0.255, 0.2 + (i === 1 ? 0.09 : 0), 0.9, 0.225, 0.07);
      b.use(iron(), '#c8b070');
      for (let i = 0; i < 3; i++)
        for (const s of [1, -1]) b.sphere(s * 0.26, 0.245 + i * 0.255, 0.245 + (i === 1 ? 0.09 : 0), 0.024, 0.02, 0.02, 7, 5);
    } else if (k === 1) {
      // a bedstead and its mattress, made
      b.use(iron(), wp('#8a8478'));
      b.box(0, 0.25, 0, 1.4, 0.05, 1.9);
      b.bar(-0.7, 0, -0.95, -0.7, 0.95, -0.95, 0.02);
      b.bar(0.7, 0, -0.95, 0.7, 0.95, -0.95, 0.02);
      b.bar(-0.7, 0.95, -0.95, 0.7, 0.95, -0.95, 0.02);
      for (let i = 1; i < 6; i++) b.bar(-0.7 + i * 0.233, 0.28, -0.95, -0.7 + i * 0.233, 0.95, -0.95, 0.01, 4);
      for (const s of [1, -1]) b.bar(s * 0.7, 0, 0.95, s * 0.7, 0.6, 0.95, 0.02);
      b.bar(-0.7, 0.6, 0.95, 0.7, 0.6, 0.95, 0.02);
      b.use(mat('stripes'), '#d8d4c4');
      b.box(0, 0.3, 0.02, 1.34, 0.17, 1.8, { r: 0.05 });
      b.solid(0, 0, 0, 1.4, 0.5, 1.9, { nocam: true });
    } else {
      N.crate(b, 0, 0, 0, 0.2, 0.55, 0.42);
      N.crate(b, 0.15, 0.42, 0.05, 0.6, 0.42, 0.3);
      b.solid(0, 0, 0, 0.6, 0.7, 0.5, { nocam: true });
    }
    b.pop();
  };
  junk(5.0, -24, 0.4, 0);
  junk(-5.0, -15, -0.3, 2);
  junk(5.1, 3.4, 1.2, 2);
  junk(-5.1, 11, 0.2, 1);
  junk(4.9, 16, -0.4, 0);
  w.hide(5.7, -24.4, PI / 2, true);
  w.hide(-5.8, -14.6, -PI / 2, true);
  w.hide(5.8, 3.0, PI / 2, true);
  w.hide(-5.9, 11.6, -PI / 2, true);
  w.hide(5.8, 16.4, PI / 2, true);
  if (deep) {
    // the car of 1971. It has been washed
    b.push()
      .t(-3.7, w.phys.height(-3.7, -29) - 0.02, -29)
      .ry(0.12);
    oldCar(b, '#6a9a9c', { silt: '#a9b5a4' });
    b.solid(0, 0.3, 0, 1.7, 0.6, 4.3);
    b.pop();
    w.hide(-5.2, -29, -PI / 2, true);
  }
}
