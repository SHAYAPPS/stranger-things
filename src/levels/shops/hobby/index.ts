// The Hobby Horse. Onni Salmela sells toys and models and has tried every one of them. A train runs round the shop under the ceiling,
// the town stands on a table in the middle, and there is a step by the counter with the paint worn off by one pair of sneakers.
import * as THREE from 'three';
import type { World } from '../../../core/world';
import type { Builder } from '../../../gfx/builder';
import { glow, mat } from '../../../gfx/materials';
import * as I from '../../../kit/int';
import { missing, paint } from '../../../kit/signs';
import { PI, rng, TAU } from '../../../core/util';
import { lit as after, type Lot, type Shop, type When } from '../shell';
import { card, checks, glaze, kind, M, part, path, shop, till, view, woken, type Till, shots, type Shots } from '../common-b';
import { KITS } from './kits';
import { DOOR, front as facade, LANTERN, paper, SOUTH, view as fromOutside, walkies } from './paper';
import { street, type Street } from './street';
import { flown, flyer, frog, gliders, goose, horse, jars, kites, mask } from './toys';
import { track, train, type Train } from './train';
export { hobbyLife } from './life';
/** everything a scene can get hold of, in `w.obj.hobby.obj` */
export interface HobbyObj {
  /** camera places that have been looked at with people on the marks: `[from, look]`, good with fov 36 to 58 */
  shots: Shots;
  /** how it looks on a day of the week. The street has done this for its own day */
  dress(day: string): void;
  train: Train;
  street: Street;
  goose: ReturnType<typeof goose>;
  frog: ReturnType<typeof frog>;
  horse: ReturnType<typeof horse>;
  jars: ReturnType<typeof jars>;
  gliders: ReturnType<typeof gliders>;
  till: Till;
  /** where the three hockey cards lie on the counter, left to right as the customer sees them. The mat under them is there already */
  cards: THREE.Vector3[];
  /** which way they face: turn a card by this so that the customer can read it */
  cardsYaw: number;
  /** the MISSING poster by the train: hidden until a scene shows it. `posterAt` is where it goes */
  poster: THREE.Object3D;
  posterAt: THREE.Vector3;
  /** the note on the step by the train: "This step is taken." */
  keep: THREE.Object3D;
  /** more or fewer lantern kits on their table: 0 to 9 */
  kits(n: number): void;
  book: THREE.Vector3;
  boxes: THREE.Vector3;
  drawers: THREE.Vector3;
  walkies: THREE.Vector3;
  /** the one that lies on his bench: what is said into the others comes out here */
  other: THREE.Vector3;
  faces: THREE.Vector3;
  gliderBin: THREE.Vector3;
}
const HW = 4.05,
  BZ = -8.75,
  PINE = '#c8925a',
  GREEN = '#3f6a52';
export function hobby(w: World, l: Lot, v: When, day?: string) {
  const P = paper(),
    lit = v !== 'final',
    X = {} as HobbyObj;
  const S = shop(
    w,
    l,
    {
      id: 'hobby',
      name: 'The Hobby Horse',
      sub: 'toys & models',
      w: 8.6,
      bg: '#8c2f24',
      aw: ['#e8b84a', '#8c2f24'],
      seed: 15.6,
      lit,
      dark: after(v),
      open: lit,
      floor: mat('lino'),
      floorCol: '#7a8a68',
      surf: 'wood',
      amb: 'hobby',
      wallCol: '#ead9ae',
      ceilCol: '#efe8d6',
      door: 2.6,
      exposure: 1.08,
      see: 10,
    },
    (b, s, L) => inside(w, b, s, L, X),
  );
  glaze(S, '#8c2f24');
  view(w, S, 'hobby', fromOutside);
  outside(w, S, X);
  X.dress = (d) => {
    const k = kind(d),
      shoes = SOUTH.find((q) => q.id === 'reel')!,
      down = flown();
    P.again('lantern', card(LANTERN[k], { bg: '#ffe9b0', fg: '#8c2f24', tape: true }));
    P.again('door', card(DOOR[k], { bg: '#f4f1e6', fg: '#24406a', tape: true }));
    P.again('walkie', walkies(k));
    /* it was a shoe store until June. By Saturday he has caught up */
    P.again('lot reel', facade(k === 'sat' ? { ...shoes, name: 'Second Reel', bg: '#2a2440' } : shoes));
    X.street.day(d);
    X.kits(k === 'mon' ? 9 : k === 'wed' ? 2 : 5);
    X.keep.visible = k === 'wed';
    X.train.k = k === 'mon' ? 1 : k === 'wed' ? 0.3 : 1.15;
    X.gliders.lie(k === 'sat' && !down.includes('train') ? [...down, 'train'] : down);
  };
  X.shots = shots(S, {
    room: [
      [2.5, 1.5, -0.8],
      [-0.6, 1.25, -6],
    ],
    counter: [
      [0.9, 1.55, -4.0],
      [2.5, 1.2, -6.6],
    ],
    onni: [
      [1.75, 1.5, -5.6],
      [2.5, 1.4, -6.95],
    ],
    customer: [
      [1.7, 1.65, -7.6],
      [2.75, 1.1, -5.2],
    ],
    bench: [
      [2.4, 1.6, -6.7],
      [2.0, 1.05, -8.6],
    ],
    table: [
      [0.1, 1.5, -1.2],
      [0.05, 0.7, -3.2],
    ],
    wall: [
      [-1.2, 1.5, -3.4],
      [-4.0, 1.25, -3.2],
    ],
    ships: [
      [1.5, 1.5, -2.6],
      [4, 1.3, -4.0],
    ],
    window: [
      [-1.2, 1.4, 1.9],
      [-1.3, 0.95, -0.4],
    ],
  });
  X.shots.street = [X.street.eye, X.street.far];
  X.dress(day ?? w.obj.day);
  if (!lit) X.train.set(0, true);
  X.street.on(lit);
  /* the last night: the big street has light again, and so has the little one */
  woken(w, (on) => {
    X.train.set(on ? 1 : 0, true);
    X.street.on(on);
  });
  Object.assign(S.obj, X);
  P.wake(w, S.at(0, 1.5, 0));
  return S;
}
function inside(w: World, b: Builder, S: Shop, L: THREE.Group, X: HobbyObj) {
  const P = paper();
  b.cast = false;
  /* linoleum in squares, green and what used to be cream, worn to the brown along the ways people take */
  const tile = new THREE.Color(),
    brown = new THREE.Color('#8a6a48'),
    q = rng(38);
  checks(b, S, 0.42, (i, j, x, z, edge) => {
    const foot = Math.max(
      path(x, z, [2.6, -0.2], [2.4, -5.3], 0.8),
      path(x, z, [2.4, -5.3], [-2.6, -5.8], 0.7),
      path(x, z, [-1.9, -1.2], [-2.1, -5.6], 0.7),
      0.8 * path(x, z, [0.2, -5.3], [0.2, -5.2], 0.7),
    );
    tile.set(edge ? '#4a5c46' : (i + j) % 2 ? '#6f8462' : '#d8d0b0');
    return tile.lerp(brown, foot * 0.3).multiplyScalar(0.9 + 0.12 * q() + foot * 0.08);
  });
  b.use(mat('panel'), '#b07c4c');
  for (const s of [1, -1]) b.box(s * (HW - 0.008), 0, -4.4, 0.016, 0.96, 8.6);
  b.box(0, 0, BZ + 0.008, HW * 2, 0.96, 0.016);
  b.use(M.wood(), GREEN);
  for (const s of [1, -1]) b.box(s * (HW - 0.014), 0.96, -4.4, 0.03, 0.04, 8.6);
  b.box(0, 0.96, BZ + 0.014, HW * 2, 0.04, 0.03);
  track(b, P, S.H);
  X.train = train(w, S, P, L, [0.86, 1.0, -6.0, 0.35]);
  kitWall(b, S, X);
  gameWall(b);
  leftWall(w, b, S, L, X);
  counter(w, b, S, L, X);
  workbench(w, b, S, X);
  X.street = street(S, b, P, L, 0.05, -3.35, [2.02, 0.905, -8.32]);
  front(b, S, L, X);
  lamps(b, S);
  flyer(w, S, L, 0.4, 2.36, -5.0);
  X.gliders = gliders(w, S, L, X.train, {
    street: { p: [-0.02, 0.665, -3.3], yaw: 0.12 },
    horse: { p: [-1.5, 1.19, -0.24], yaw: 1.7, roll: 0.35 },
    counter: { p: [1.55, 1.01, -5.98], yaw: 0.6, roll: 0.03 },
    hill: { p: [-3.02, 2.76, -7.6], yaw: 2.6, pitch: 0.75 },
    lamp: { p: [0.35, 2.93, -2.6], yaw: 1.3, roll: 0.12 },
  });
  S.mark('counter', 2.5, -6.95, 0);
  S.mark('till', 2.75, -5.2, PI);
  S.mark('work', 2.55, -7.72, PI);
  S.mark('a', 3.0, -3.3, PI / 2);
  S.mark('b', -2.9, -3.2, -PI / 2);
  S.mark('c', 1.25, -3.6, -PI / 2);
  S.mark('train', 0.3, -5.3, 2.4);
  S.mark('bend', 0.05, -1.55, PI);
  S.mark('throw', 1.35, -1.5, 2.9);
}
// ---- the right wall: ships
function kitWall(b: Builder, S: Shop, X: HobbyObj) {
  const P = paper(),
    r = rng(1898);
  b.push()
    .t(HW - 0.02, 0, -3.3)
    .ry(-PI / 2);
  const W = 3.9,
    D = 0.34;
  b.use(M.wood(), PINE);
  for (const x of [-W / 2, -W / 6, W / 6, W / 2]) b.box(x, 0, D / 2, 0.028, 2.02, D);
  b.box(0, 0, 0.007, W, 2.02, 0.014);
  for (const y of [0.1, 0.52, 0.94, 1.3, 1.66]) b.box(0, y - 0.022, D / 2, W, 0.022, D);
  b.box(0, 2.0, D / 2, W + 0.06, 0.03, D + 0.03);
  b.use(M.paint(), GREEN);
  for (const y of [0.94, 1.3, 1.66]) b.box(0, y - 0.03, D + 0.003, W, 0.034, 0.008);
  /* the lids on the two rows one can see, the stacks below */
  KITS.forEach((k, i) => {
    const x = -W / 2 + 0.36 + i * 0.638 + r.r(-0.01, 0.01);
    b.push().t(x, 1.66, 0.13).rx(-0.12);
    P.carton(b, 'kit ' + k.id, 0, 0, 0, 0.44, 0.07, '#a8322a');
    b.pop();
    const q = KITS[(i * 5 + 3) % 6];
    b.push()
      .t(x + r.r(-0.02, 0.02), 1.3, 0.15)
      .rx(-0.1);
    P.carton(b, 'kit ' + q.id, 0, 0, 0, 0.42, 0.07, '#a8322a');
    b.pop();
  });
  for (const [y, n] of [
    [0.94, 3],
    [0.52, 4],
    [0.1, 4],
  ] as [number, number][])
    for (let i = 0; i < 6; i++) {
      const x = -W / 2 + 0.36 + i * 0.638,
        k = r.i(1, n);
      for (let j = 0; j < k; j++) {
        const q = KITS[r.i(0, 5)];
        b.push()
          .t(x + r.r(-0.03, 0.03), y + j * 0.082, 0.17)
          .ry(r.r(-0.05, 0.05));
        b.use(M.paint(), j % 2 ? '#e4d8b8' : '#d8caa4');
        b.box(0, 0, 0, 0.44, 0.08, 0.28);
        /* the end of the box shows the band with the name */
        const [u0, v0, u1, v1] = P.uv('kit ' + q.id);
        b.use(P.m);
        b.pic(0, 0.04, 0.1408, 0.43, 0.072, u0, v0, u1, v0 + (v1 - v0) * 0.19);
        b.pop();
      }
    }
  /* two that he has built himself */
  const deck = (x: number, z: number, k: number, hull: string) => {
    b.push().t(x, 2.03, z).s(k);
    b.use(M.wood(), '#6a4426');
    b.box(0, 0, 0, 0.7, 0.018, 0.1);
    for (const s of [0.2, -0.2]) b.box(s, 0.018, 0, 0.02, 0.03, 0.03);
    b.use(M.shiny(), hull);
    b.surf(
      10,
      16,
      (u, v) => {
        const a = PI + u * PI,
          l = v * 2 - 1,
          e = Math.pow(1 - Math.pow(Math.abs(l), l > 0 ? 7 : 5), 0.5);
        return [l * 0.44, 0.1 + Math.sin(a) * 0.052 * Math.min(1, e * 1.4), Math.cos(a) * 0.042 * e];
      },
      { flip: true },
    );
    b.use(M.matte(), '#8a5a44');
    b.surf(1, 16, (u, v) => {
      const l = 1 - v * 2,
        e = Math.pow(1 - Math.pow(Math.abs(l), l > 0 ? 7 : 5), 0.5);
      return [l * 0.44, 0.1, (0.5 - u) * 0.084 * e];
    });
    b.use(M.paint(), '#eee4cc');
    b.box(0.34, 0.1, 0, 0.08, 0.03, 0.06);
    b.box(0.345, 0.13, 0, 0.05, 0.022, 0.044);
    b.box(-0.35, 0.1, 0, 0.1, 0.028, 0.062);
    b.use(M.dark(), '#1c1a18');
    b.cyl(-0.34, 0.128, 0, 0.012, 0.011, 0.07, 10);
    for (let i = 0; i < 9; i++) b.box(-0.24 + i * 0.06, 0.1, 0, 0.03, 0.007, 0.056);
    b.bar(0.29, 0.1, 0, 0.29, 0.22, 0, 0.0025, 5);
    b.bar(-0.27, 0.1, 0, -0.27, 0.22, 0, 0.0025, 5);
    b.pop();
  };
  b.pop();
  b.solid(HW - 0.19, 0, -3.3, 0.36, 2.0, W, { nocam: true });
  X.boxes = S.at(HW - 0.4, 1.45, -3.3);
  /* the finished one stands on the counter side, in a case of its own */
  b.push()
    .t(HW - 0.24, 0, -5.62)
    .ry(-PI / 2);
  b.use(M.wood(), '#7a4c2a');
  b.box(0, 0, 0, 0.62, 0.98, 0.42, { r: 0.008 });
  b.pop();
  b.push()
    .t(HW - 0.24, -1.05, -5.62)
    .ry(-PI / 2);
  deck(0, 0, 0.66, '#7a2a20');
  b.pop();
  b.push()
    .t(HW - 0.24, 0.98, -5.62)
    .ry(-PI / 2);
  b.use(M.glass(), '#dfeceb');
  for (const s of [1, -1]) b.box(0, 0, s * 0.15, 0.6, 0.3, 0.004);
  for (const s of [1, -1]) b.box(s * 0.298, 0, 0, 0.004, 0.3, 0.3);
  b.box(0, 0.3, 0, 0.6, 0.004, 0.3);
  P.pic(b, 'tested glue', 0.2, -0.14, 0.212, 0.13);
  b.pop();
  b.solid(HW - 0.24, 0, -5.62, 0.42, 1.28, 0.62, { nocam: true });
}
// ---- the back wall, left half: what families do in winter
function gameWall(b: Builder) {
  const P = paper(),
    r = rng(60);
  b.push().t(-1.75, 0, BZ + 0.02);
  const W = 3.2,
    D = 0.36;
  b.use(M.wood(), PINE);
  for (const x of [-W / 2, 0, W / 2]) b.box(x, 0, D / 2, 0.028, 2.02, D);
  b.box(0, 0, 0.007, W, 2.02, 0.014);
  for (const y of [0.1, 0.5, 0.9, 1.26, 1.62]) b.box(0, y - 0.022, D / 2, W, 0.022, D);
  b.box(0, 2.0, D / 2, W + 0.06, 0.03, D + 0.03);
  const G = ['plow', 'quiet', 'turn', 'potluck', 'gas', 'grandpa'],
    Z = ['fog', 'gravel', 'cow', 'feb'];
  G.forEach((id, i) => {
    b.push()
      .t(-W / 2 + 0.28 + i * 0.53, 1.62, 0.15)
      .rx(-0.12);
    P.carton(b, 'game ' + id, 0, 0, 0, 0.42, 0.055, '#5a4a3a');
    b.pop();
  });
  Z.forEach((id, i) => {
    b.push()
      .t(-W / 2 + 0.4 + i * 0.78, 1.26, 0.15)
      .rx(-0.12);
    P.carton(b, 'puzzle ' + id, 0, 0, 0, 0.36, 0.06, '#24406a');
    b.pop();
  });
  for (const y of [0.9, 0.5, 0.1])
    for (let i = 0; i < 6; i++) {
      let h = 0;
      for (let j = 0; j < r.i(2, 5); j++) {
        const k = r.r(0.045, 0.075),
          id = r() < 0.6 ? 'game ' + r.pick(G) : 'puzzle ' + r.pick(Z),
          [u0, v0, u1, v1] = P.uv(id);
        if (h + k > 0.32) break;
        b.push()
          .t(-W / 2 + 0.28 + i * 0.53 + r.r(-0.03, 0.03), y + h, 0.18)
          .ry(r.r(-0.05, 0.05));
        b.use(M.paint(), r.pick(['#24406a', '#a8322a', '#3a6a4a', '#d8a03a', '#e4dcc4', '#4a3a5a']));
        b.box(0, 0, 0, 0.42, k - 0.002, 0.29);
        if (id[0] === 'g') {
          b.use(P.m);
          b.pic(0, k / 2, 0.1458, 0.4, k * 0.8, u0, v0 + (v1 - v0) * 0.6, u1, v0 + (v1 - v0) * 0.92);
        }
        b.pop();
        h += k;
      }
    }
  P.pic(b, 'tested puzzle', 0.62, 1.2, 0.395, 0.13);
  b.pop();
  b.solid(-1.75, 0, BZ + 0.2, W, 2.0, 0.4, { nocam: true });
}
// ---- the left wall: kites above, small things that move below
function leftWall(w: World, b: Builder, S: Shop, L: THREE.Group, X: HobbyObj) {
  const P = paper();
  b.push()
    .t(-HW + 0.03, 1.02, -1.35)
    .ry(PI / 2);
  b.t(0.1, 0.2, 0);
  kites(b);
  b.pop();
  /* a long low cupboard with a green top */
  const z = -3.7,
    len = 4.6,
    x = -HW + 0.28,
    Y = 0.78;
  b.use(M.wood(), PINE);
  b.box(x, 0.06, z, 0.5, Y - 0.1, len);
  b.use(M.paint(), GREEN);
  b.box(x + 0.01, Y - 0.04, z, 0.56, 0.04, len + 0.04, { r: 0.008 });
  b.use(M.dark(), '#2a1c14');
  b.box(x - 0.02, 0, z, 0.44, 0.07, len - 0.04);
  b.use(M.wood(), '#b47e48');
  for (let i = 0; i < 6; i++) {
    const c = z - len / 2 + (i + 0.5) * (len / 6);
    b.box(x + 0.254, 0.12, c, 0.014, Y - 0.24, len / 6 - 0.05, { r: 0.004 });
  }
  b.use(M.chrome(), '#c8a858');
  for (let i = 0; i < 6; i++) b.sphere(x + 0.274, 0.5, z - len / 2 + (i + 0.5) * (len / 6) + (i % 2 ? 0.26 : -0.26), 0.012, 0.012, 0.012, 8, 6);
  b.solid(x, 0, z, 0.56, Y, len, { nocam: true });
  X.jars = jars(w, S, b, P, L, x + 0.02, Y, -2.5, PI / 2);
  b.push()
    .t(x - 0.15, Y + 0.2, -1.6)
    .ry(PI / 2);
  b.use(M.wood(), '#9a6636');
  b.box(0, -0.2, 0, 0.02, 0.2, 0.02);
  P.pic(b, 'guess', 0, 0.0, 0.012, 0.26);
  b.pop();
  /* the frog has a runway of its own */
  X.frog = frog(w, S, L, x + 0.1, Y, -4.05, PI, 1.05);
  b.push()
    .t(x - 0.16, Y + 0.05, -4.3)
    .ry(PI / 2)
    .rx(-0.2);
  P.pic(b, 'tested frog', 0, 0, 0, 0.14);
  b.pop();
  X.goose = goose(w, S, L, x + 0.02, Y, -5.55, 1.25);
  b.push()
    .t(x + 0.06, Y + 0.03, -5.84)
    .ry(PI / 2)
    .rx(-0.35);
  P.pic(b, 'tested jack', 0, 0, 0, 0.13);
  b.pop();
  /* tops, a tin horn, a rope, all lying where he put them down */
  const r = rng(9);
  for (let i = 0; i < 5; i++) {
    b.push()
      .t(x - 0.12 + (i % 2) * 0.09, Y, -3.45 - i * 0.075)
      .rz(r.r(0.3, 0.5));
    b.use(M.shiny(), ['#c8322a', '#2f6a8a', '#e8b84a', '#3a6a4a', '#7a3a6a'][i]);
    b.cyl(0, 0.012, 0, 0.004, 0.034, 0.022, 14);
    b.cyl(0, 0.034, 0, 0.034, 0.01, 0.012, 14);
    b.use(M.chrome());
    b.cyl(0, 0.046, 0, 0.003, 0.003, 0.03, 6);
    b.pop();
  }
  /* the bin with the gliders */
  b.push().t(-HW + 0.32, 0, -1.02);
  b.use(M.wood(), '#a8743e');
  b.cyl(0, 0, 0, 0.17, 0.2, 0.52, 16);
  b.use(M.dark(), '#4a3a28');
  b.cyl(0, 0.36, 0, 0.187, 0.187, 0.01, 16);
  b.use(M.chrome(), '#8a8478');
  for (const y of [0.08, 0.42]) b.cyl(0, y, 0, 0.176 + y * 0.058, 0.178 + y * 0.058, 0.022, 16, { cap: false });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU;
    b.push()
      .t(Math.sin(a) * 0.09, 0.36, Math.cos(a) * 0.09)
      .ry(a + 0.6)
      .rx(0.16 + 0.1 * (i % 3))
      .rz(0.05 * (i % 4))
      .rx(-PI / 2);
    b.use(M.wood(), '#ecd6a4');
    b.box(0, -0.003, 0, 0.006, 0.012, 0.3);
    b.box(0, 0.008, 0.03, 0.3, 0.003, 0.05);
    b.pop();
  }
  b.pop();
  b.solid(-HW + 0.32, 0, -1.02, 0.4, 0.6, 0.4, { nocam: true });
  b.push()
    .t(-HW + 0.03, 0.98, -0.98)
    .ry(PI / 2);
  P.pic(b, 'gliders', 0, 0, 0.012, 0.36);
  P.pic(b, 'tested glider', 0.12, -0.14, 0.016, 0.13);
  b.pop();
  X.gliderBin = S.at(-HW + 0.5, 0.75, -1.02);
}
// ---- the counter across the back
function counter(w: World, b: Builder, S: Shop, L: THREE.Group, X: HobbyObj) {
  const P = paper(),
    z = -6.05,
    x0 = 0.6,
    x1 = HW - 0.02,
    x = (x0 + x1) / 2,
    len = x1 - x0,
    Y = 1.0;
  b.use(M.wood(), '#9a6636');
  b.box(x, 0.08, z, len, Y - 0.12, 0.56);
  b.use(M.dark(), '#2a1c14');
  b.box(x, 0, z, len - 0.06, 0.09, 0.48);
  b.use(M.wood(), '#c8925a');
  b.box(x, Y - 0.04, z, len + 0.02, 0.04, 0.66, { r: 0.012 });
  b.use(M.paint(), GREEN);
  for (let i = 0; i < 5; i++) b.box(x0 + (i + 0.5) * (len / 5), 0.16, z + 0.284, len / 5 - 0.09, 0.66, 0.012, { r: 0.004 });
  b.solid(x, 0, z, len, Y, 0.66, { nocam: true });
  X.till = till(w, S, b, L, 3.05, Y, z - 0.02, PI, '#7a3a2a');
  /* the mat for looking at three cards, and the packs they come from */
  b.use(M.cloth(), '#2f4a3a');
  b.box(2.2, Y, z + 0.13, 0.4, 0.006, 0.2, { r: 0.002 });
  X.cards = [-0.12, 0, 0.12].map((q) => S.at(2.2 + q, Y + 0.009, z + 0.13));
  X.cardsYaw = S.yaw(0);
  b.push().t(1.72, Y, z - 0.02);
  b.use(M.paint(), '#e0a63a');
  b.box(0, 0, 0, 0.26, 0.09, 0.22);
  b.use(M.dark(), '#1a3a34');
  b.box(0, 0.088, 0, 0.24, 0.004, 0.2);
  const r = rng(35);
  for (let i = 0; i < 11; i++) {
    b.push()
      .t(((i % 3) - 1) * 0.078, 0.062, 0.076 - ((i / 3) | 0) * 0.045)
      .rx(-0.25)
      .rz(r.r(-0.08, 0.08));
    P.pic(b, 'pack', 0, 0.045, 0, 0.068);
    b.push().ry(PI);
    b.use(M.paint(), '#1f5b52');
    b.pic(0, 0.045, 0.001, 0.068, 0.09);
    b.pop();
    b.pop();
  }
  b.push().t(0, 0.2, -0.108).rx(-0.08);
  b.use(M.paint(), '#1f5b52');
  b.box(0, -0.11, -0.004, 0.27, 0.19, 0.005);
  P.pic(b, 'hockey', 0, 0.035, 0.0005, 0.26);
  b.pop();
  b.pop();
  /* a bell nobody needs: he has heard you */
  b.use(M.chrome(), '#d8b868');
  b.sphere(2.62, Y + 0.006, z + 0.15, 0.036, 0.03, 0.036, 14, 7);
  b.cyl(2.62, Y + 0.034, z + 0.15, 0.005, 0.005, 0.012, 8);
  P.pic(b, 'five', 3.42, Y + 0.14, z + 0.22, 0.28);
  b.use(M.wood(), '#9a6636');
  b.box(3.42, Y, z + 0.2, 0.22, 0.08, 0.02);
  P.pic(b, 'train', 1.25, 0.6, z + 0.2925, 0.62);
  /* the book of tests */
  b.push()
    .t(3.62, Y, z - 0.02)
    .ry(-0.3);
  b.use(M.cloth(), '#7a2a22');
  b.box(0, 0, 0, 0.36, 0.012, 0.26);
  b.use(M.matte(), '#f0e8d0');
  for (const s of [1, -1]) {
    b.push()
      .t(s * 0.087, 0.012, 0)
      .rz(s * 0.05);
    b.box(0, 0, 0, 0.17, 0.014, 0.245, { r: 0.002 });
    b.pop();
  }
  b.use(M.paint(), '#24406a');
  for (let i = 0; i < 9; i++)
    for (const s of [1, -1]) b.box(s * 0.087 - 0.01 * (i % 3), 0.0275, -0.1 + i * 0.024, 0.12 - 0.02 * (i % 3), 0.0007, 0.003);
  b.pop();
  X.book = S.at(3.6, Y + 0.12, z + 0.1);
  /* the step by the lever. The paint has come off in the shape of two small feet */
  b.push().t(0.2, 0, -5.75).ry(0.2);
  b.use(M.paint(), '#b5342a');
  b.box(0, 0.2, 0, 0.44, 0.03, 0.3, { r: 0.006 });
  b.box(0, 0.4, -0.2, 0.44, 0.03, 0.22, { r: 0.006 });
  for (const s of [1, -1]) {
    b.box(s * 0.2, 0, -0.03, 0.024, 0.2, 0.26);
    b.box(s * 0.2, 0, -0.2, 0.024, 0.4, 0.2);
  }
  b.use(M.wood(), '#d8b078');
  for (const s of [1, -1]) {
    b.push()
      .t(s * 0.075, 0.2306, 0.015)
      .ry(s * -0.1);
    b.cyl(0, 0, 0.045, 0.038, 0.038, 0.0006, 12);
    b.cyl(0, 0, -0.045, 0.03, 0.03, 0.0006, 12);
    b.box(0, 0, 0, 0.06, 0.0006, 0.09);
    b.pop();
  }
  b.solid(0, 0, 0, 0.44, 0.22, 0.32, { nocam: true });
  b.solid(0, 0, -0.2, 0.44, 0.42, 0.22, { nocam: true });
  b.pop();
  X.keep = part(
    L,
    0.2,
    0.47,
    -5.93,
    (q) => {
      q.push().rx(-0.35);
      P.pic(q, 'keep', 0, 0, 0, 0.24);
      q.pop();
    },
    0.2,
  );
  X.keep.visible = false;
}
// ---- behind it: where he is when nobody is in the shop
function workbench(w: World, b: Builder, S: Shop, X: HobbyObj) {
  const P = paper(),
    z = BZ + 0.32,
    Y = 0.88,
    x = 2.55,
    len = 2.3;
  b.use(M.wood(), '#7a5230');
  b.box(x, Y - 0.05, z, len, 0.05, 0.6, { r: 0.008 });
  for (const s of [1, -1]) b.box(x + s * (len / 2 - 0.05), 0, z, 0.08, Y - 0.05, 0.54);
  b.box(x, 0.2, z, len - 0.1, 0.02, 0.5);
  b.solid(x, 0, z, len, Y, 0.6, { nocam: true });
  /* holes in a board, and round every tool a line of paint, so that one sees which one he has lost */
  const peg = paint('pegboard', 128, 128, (g, a, h) => {
    g.fillStyle = '#c8a878';
    g.fillRect(0, 0, a, h);
    g.fillStyle = '#4a3420';
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        g.beginPath();
        g.arc(16 + i * 32, 16 + j * 32, 4, 0, TAU);
        g.fill();
      }
  });
  peg.wrapS = peg.wrapT = THREE.RepeatWrapping;
  b.use(mat(null, { map: peg, rough: 0.85, key: 'pegboard' }), '#f0e4d0');
  b.pic(x, 1.5, BZ + 0.024, len, 0.98, 0, 0, 11.5, 4.9);
  b.push().t(x, 1.5, BZ + 0.03);
  const T = (X0: number, Y0: number, f: () => void, gone = false) => {
    b.push().t(X0, Y0, 0);
    b.use(M.matte(), '#f0ead8');
    b.push().s(1.18, 1.1, 0.12);
    f();
    b.pop();
    if (!gone) f();
    b.pop();
  };
  const outline = (f: (c: (m: THREE.Material, t: string) => void) => void) => {
    let ghost = true;
    return () => {
      f((m, t) => (ghost ? b.use(M.matte(), '#f4ecd6') : b.use(m, t)));
      ghost = false;
    };
  };
  const hammer = (k: number) =>
    outline((c) => {
      c(M.wood(), '#c89a5a');
      b.box(0, -0.14 * k, 0.01, 0.02 * k, 0.22 * k, 0.014);
      c(M.chrome(), '#8a8e90');
      b.box(0, 0.08 * k, 0.012, 0.1 * k, 0.032 * k, 0.024);
    });
  const pliers = (col: string) =>
    outline((c) => {
      c(M.paint(), col);
      for (const s of [1, -1]) b.bar(s * 0.004, 0, 0.012, s * 0.028, -0.12, 0.012, 0.008, 6);
      c(M.chrome(), '#8a8e90');
      b.box(0, 0, 0.012, 0.03, 0.05, 0.012, { r: 0.004 });
    });
  const driver = (col: string, l: number) =>
    outline((c) => {
      c(M.paint(), col);
      b.cyl(0, 0, 0.014, 0.012, 0.014, 0.07, 8);
      c(M.chrome(), '#a8acae');
      b.cyl(0, -l, 0.014, 0.003, 0.003, l, 6);
    });
  T(-0.98, 0.16, hammer(1));
  T(-0.8, 0.16, hammer(0.62));
  T(-0.62, 0.2, pliers('#b5261c'));
  T(-0.48, 0.2, pliers('#2f5a8a'), true);
  for (let i = 0; i < 5; i++) T(-0.32 + i * 0.09, 0.2, driver(['#e8b84a', '#c8322a', '#2f6a4a', '#e8842a', '#1c1c1c'][i], 0.16 - i * 0.022));
  /* saw */
  T(
    0.36,
    0.2,
    outline((c) => {
      c(M.chrome(), '#a8acae');
      b.prism(
        [
          [-0.2, -0.05],
          [0.12, -0.08],
          [0.12, 0.05],
          [-0.2, -0.01],
        ],
        0.008,
        0.011,
      );
      c(M.wood(), '#8a5a30');
      b.box(0.16, -0.09, 0.01, 0.07, 0.15, 0.02, { r: 0.008 });
    }),
  );
  P.pic(b, 'club', 0.86, 0.12, 0.004, 0.3);
  b.pop();
  /* paint in very small tins */
  b.use(M.wood(), '#9a6636');
  b.box(x - 0.45, 1.26, BZ + 0.09, 1.2, 0.016, 0.12);
  const col = ['#b5261c', '#e8842a', '#e8c84a', '#3a6a4a', '#2f6a8a', '#24406a', '#7a3a6a', '#e8e0cc', '#1c1c1c', '#8a5a34', '#d88a9a', '#6a8a5a'];
  col.forEach((c, i) => {
    b.use(M.chrome(), '#c4c8c4');
    b.cyl(x - 0.98 + i * 0.094, 1.276, BZ + 0.09, 0.028, 0.028, 0.048, 12);
    b.use(M.paint(), c);
    b.cyl(x - 0.98 + i * 0.094, 1.324, BZ + 0.09, 0.024, 0.024, 0.003, 12);
    b.cyl(x - 0.98 + i * 0.094, 1.276, BZ + 0.09, 0.0288, 0.0288, 0.03, 12, { cap: false });
  });
  /* what he is working on: a house that is too small to be one of this street */
  b.push()
    .t(x + 0.42, Y, z + 0.02)
    .ry(0.4);
  b.use(M.wood(), '#e4c890');
  b.box(0, 0, 0, 0.26, 0.012, 0.22);
  b.use(M.matte(), '#e8e2d0');
  b.box(0, 0.012, 0, 0.13, 0.1, 0.1);
  b.use(M.wood(), '#6a4a34');
  b.push()
    .t(0, 0.112, 0)
    .ry(PI / 2);
  b.prism(
    [
      [-0.06, 0],
      [0.06, 0],
      [0, 0.055],
    ],
    -0.075,
    0.075,
  );
  b.pop();
  b.use(M.dark(), '#2a2824');
  for (const X0 of [-0.036, 0.036]) b.box(X0, 0.05, 0.0505, 0.022, 0.03, 0.001);
  b.box(0, 0.012, 0.0505, 0.02, 0.05, 0.001);
  b.pop();
  /* two cups, and it matters */
  for (const [i, n] of ['cups', 'cups2'].entries()) {
    b.push()
      .t(x + 0.82 + i * 0.13, Y, z + 0.05 - i * 0.1)
      .ry(0.2 - i * 0.5);
    b.use(M.shiny(), i ? '#8ab0a8' : '#e8e0cc');
    b.cyl(0, 0, 0, 0.036, 0.04, 0.088, 16);
    b.use(M.dark(), i ? '#6a7a8a' : '#2a160c');
    b.cyl(0, 0.084, 0, 0.035, 0.035, 0.0045, 14);
    P.pic(b, n, 0, 0.05, 0.0405, 0.05);
    if (i)
      for (const k of [-1, 0, 1]) {
        b.use(M.wood(), '#c89a5a');
        b.bar(k * 0.01, 0.02, 0, k * 0.03, 0.17, 0.01 * k, 0.003, 5);
      }
    b.pop();
  }
  /* a chest with twenty drawers */
  b.push().t(1.0, 0, BZ + 0.2);
  b.use(M.wood(), '#6a4426');
  b.box(0, 0.62, 0, 0.72, 0.56, 0.32);
  b.box(0, 0, 0, 0.66, 0.62, 0.3);
  P.pic(b, 'drawers', 0, 0.9, 0.162, 0.7);
  b.pop();
  b.solid(1.0, 0, BZ + 0.2, 0.72, 1.18, 0.34, { nocam: true });
  X.drawers = S.at(1.0, 0.95, BZ + 0.42);
  /* the lamp with a glass in it, over the place where he works */
  b.use(M.chrome(), '#b8bcb8');
  b.cyl(1.62, Y, z - 0.12, 0.06, 0.05, 0.02, 14);
  b.tube(
    [
      [1.62, Y + 0.02, z - 0.12],
      [1.6, Y + 0.34, z - 0.1],
      [1.82, Y + 0.52, z - 0.04],
      [2.02, Y + 0.44, z + 0.05],
    ],
    0.008,
    6,
  );
  b.push()
    .t(2.05, Y + 0.38, z + 0.07)
    .rx(0.25);
  b.use(M.paint(), GREEN);
  b.cyl(0, 0, 0, 0.09, 0.05, 0.07, 18, { cap: false });
  b.cyl(0, 0.07, 0, 0.05, 0.03, 0.015, 14);
  b.pop();
  const bulb = glow('#ffe2b0', 2.2);
  b.use(bulb);
  b.sphere(2.05, Y + 0.395, z + 0.07, 0.03, 0.03, 0.03, 10, 8);
  S.light(2.05, Y + 0.34, z + 0.09, '#ffd8a0', 3.4, 2.6, { pri: 0.8, mesh: { material: bulb } as any });
  /* the fourth walkie-talkie, on his side */
  walkie(b, 3.1, Y, z + 0.1, -0.5);
  X.other = S.at(3.1, Y + 0.15, z + 0.1);
  I.clock(w, [0.35, 2.42 - 0.62, BZ + 0.03, 0], 3, 41, 0.15, GREEN);
  /* he sits on a stool with a cushion his sister made */
  I.stool(w, [2.95, 0, -7.55, 0], 0.66);
}
/** a walkie-talkie standing up */
function walkie(b: Builder, x: number, y: number, z: number, yaw: number) {
  b.push().t(x, y, z).ry(yaw);
  b.use(M.dark(), '#2a3a34');
  b.box(0, 0, 0, 0.062, 0.15, 0.036, { r: 0.006 });
  b.col('#101412');
  for (let i = 0; i < 5; i++) b.box(0, 0.095 + i * 0.008, 0.0182, 0.04, 0.003, 0.001);
  b.col('#c8b45a');
  b.box(0, 0.05, 0.0182, 0.024, 0.02, 0.001);
  b.use(M.chrome(), '#c8ccc8');
  b.bar(0.02, 0.15, 0, 0.02, 0.36, 0, 0.0022, 5);
  b.pop();
}
// ---- by the window
function front(b: Builder, S: Shop, L: THREE.Group, X: HobbyObj) {
  const P = paper();
  /* faces for Friday, on a rack by the window */
  b.push().t(-2.75, 0, -0.8).ry(-0.05);
  b.use(M.wood(), '#a8743e');
  for (const s of [1, -1]) {
    b.box(s * 0.56, 0, 0, 0.036, 1.72, 0.036);
    b.box(s * 0.56, 0, 0, 0.05, 0.03, 0.44);
  }
  for (const y of [0.72, 1.16, 1.6]) b.box(0, y, 0, 1.12, 0.02, 0.02);
  b.push().ry(PI);
  const row = (y: number, ns: string[], ears: Record<string, string>) =>
    ns.forEach((n, i) => mask(b, P, n, (i - (ns.length - 1) / 2) * 0.27, y, 0.03, 1, ears[n]));
  const ears = { cat: '#d88a3a', bear: '#5a3a24' };
  row(1.42, ['loon', 'moon', 'cat', 'fish'], ears);
  row(0.98, ['bear', 'loon', 'moon', 'cat'], ears);
  P.pic(b, 'masks', 0.0, 1.69, 0.02, 0.4);
  P.pic(b, 'tested mask', 0.36, 0.74, 0.02, 0.14);
  b.pop();
  b.pop();
  b.solid(-2.75, 0, -0.8, 1.2, 1.7, 0.3, { nocam: true });
  X.faces = S.at(-2.75, 1.25, -1.0);
  /* lanterns for Friday: a table that is empty by Wednesday */
  b.push().t(0.95, 0, -0.72);
  b.use(M.wood(), '#b88450');
  b.box(0, 0.58, 0, 1.1, 0.03, 0.44, { r: 0.006 });
  for (const s of [1, -1]) for (const q of [1, -1]) b.box(s * 0.49, 0, q * 0.17, 0.04, 0.58, 0.04);
  b.push().t(0, 0.47, -0.222).ry(PI);
  P.pic(b, 'lantern', 0, 0, 0.002, 0.52);
  b.pop();
  b.pop();
  b.solid(0.95, 0, -0.72, 1.1, 0.6, 0.44, { nocam: true });
  const lant = Array.from({ length: 9 }, (_, i) =>
    part(
      L,
      0.95 + ((i % 4) - 1.5) * 0.25,
      0.61 + (i >= 4 ? 0.055 : 0) + (i >= 8 ? 0.055 : 0),
      -0.72 + (i % 2) * 0.06 - 0.03,
      (q) => {
        q.use(M.paint(), i % 3 === 1 ? '#c8402e' : i % 3 ? '#e8c06a' : '#e4d8b8');
        q.box(0, 0, 0, 0.22, 0.05, 0.3, { r: 0.003 });
        q.col('#8c2f24');
        q.box(0, 0.05, 0, 0.06, 0.0008, 0.3);
        q.box(0, 0.05, 0, 0.22, 0.0009, 0.06);
      },
      0.08 * ((i % 3) - 1),
    ),
  );
  X.kits = (n) => lant.forEach((g, i) => (g.visible = i < n));
  X.kits(9);
  /* one that he has put together, for show */
  b.push().t(1.42, 0.61, -0.62);
  b.use(M.wood(), '#6a4426');
  for (const s of [1, -1]) for (const q of [1, -1]) b.box(s * 0.055, 0, q * 0.055, 0.01, 0.2, 0.01);
  b.box(0, 0, 0, 0.125, 0.012, 0.125);
  b.box(0, 0.19, 0, 0.125, 0.012, 0.125);
  const flame = glow('#ffcf8a', 0.9);
  b.use(flame);
  b.box(0, 0.014, 0, 0.1, 0.174, 0.1);
  S.light(1.42, 0.72, -0.62, '#ffcf8a', 1, 1, { noPool: true, mesh: { material: flame } as any });
  b.use(M.chrome(), '#8a8478');
  b.tube(
    [
      [-0.05, 0.2, 0],
      [-0.035, 0.25, 0],
      [0.035, 0.25, 0],
      [0.05, 0.2, 0],
    ],
    0.0025,
    5,
  );
  b.pop();
  /* four walkie-talkies in a box, or what is left of them */
  b.push()
    .t(HW - 0.24, 0, -0.75)
    .ry(-PI / 2);
  b.use(M.wood(), PINE);
  b.box(0, 0, 0, 0.62, 0.9, 0.42, { r: 0.006 });
  b.use(M.paint(), '#3a5a6a');
  b.push().t(0, 0.9, 0.02).rx(0.12);
  b.box(0, 0, 0, 0.52, 0.03, 0.3);
  b.box(0, 0.03, -0.15, 0.52, 0.28, 0.012);
  b.use(M.dark(), '#1c2226');
  for (let i = 0; i < 4; i++) b.box(-0.18 + i * 0.12, 0.0295, 0.02, 0.078, 0.002, 0.2);
  P.pic(b, 'walkie', 0, 0.175, -0.143, 0.44);
  for (const i of [0, 1]) {
    b.push()
      .t(-0.18 + i * 0.12, 0.048, 0.1)
      .rx(-PI / 2);
    walkie(b, 0, 0, 0, 0);
    b.pop();
  }
  b.pop();
  P.pic(b, 'tested walkie', 0.18, 0.7, 0.212, 0.15);
  b.pop();
  b.solid(HW - 0.24, 0, -0.75, 0.42, 0.9, 0.62, { nocam: true });
  X.walkies = S.at(HW - 0.36, 1.05, -0.75);
  /* snow saucers and a sled lean where the snow will need them */
  b.push().t(1.98, 0, -0.38).ry(-0.1);
  for (let i = 0; i < 3; i++) {
    b.push()
      .t(-0.02 * i, 0.31, -0.06 * i)
      .rx(-0.2 + PI / 2);
    b.use(M.shiny(), ['#a8b4ba', '#c8322a', '#3a6a8a'][i]);
    b.lathe(
      0,
      0,
      0,
      [
        [0.3, 0.05],
        [0.29, 0.035],
        [0.2, 0.01],
        [0.0, 0.0],
      ],
      22,
    );
    b.pop();
  }
  b.pop();
}
function lamps(b: Builder, S: Shop) {
  /* two long tubes that he has to tap in the morning */
  const bulb = (S.obj.bulb = glow('#fff0d4', 1.5));
  for (const [x, z] of [
    [0.35, -2.6],
    [0.35, -6.9],
  ]) {
    b.use(M.paint(), '#e8e2d0');
    b.box(x, 2.9, z, 1.5, 0.05, 0.2, { r: 0.01 });
    b.use(M.dark(), '#3a3834');
    for (const s of [1, -1]) b.bar(x + s * 0.6, 2.95, z, x + s * 0.6, S.H, z, 0.006, 4);
    b.use(bulb);
    for (const s of [1, -1]) {
      b.push()
        .t(x - 0.7, 2.875, z + s * 0.045)
        .rz(-PI / 2);
      b.cyl(0, 0, 0, 0.017, 0.017, 1.4, 8);
      b.pop();
    }
  }
  S.light(0.35, 2.75, -2.6, '#ffe6bc', 17, 7.4, { fl: 'tube', pri: 1.4, mesh: { material: bulb } as any });
  S.light(0.6, 2.75, -6.7, '#ffe2b4', 15, 7, { pri: 1.5 });
  S.light(-3.0, 2.0, -4.2, '#ffd8a4', 6, 4.6, { pri: 0.9 });
}
// ---- the street side
function outside(w: World, S: Shop, X: HobbyObj) {
  const P = paper(),
    b = w.b,
    o = S.at(0, 0, 0),
    cast = b.cast;
  b.push().t(o.x, o.y, o.z).ry(S.yaw(0));
  b.cast = false;
  b.use(M.wood(), '#b07c4c');
  b.box(-0.93, 0.51, -0.21, 5.86, 0.04, 0.36);
  const r = rng(26);
  /* a harbor of boxes. Whoever stands inside sees a lid as well */
  const both = (n: string, back: string, x: number, y: number, z: number, W: number, d: number, side: string, yaw: number) => {
    P.carton(b, n, x, y, z, W, d, side, yaw);
    const h = W * P.shape(n);
    b.push()
      .t(x, y, z)
      .ry(yaw + PI);
    P.pic(b, back, 0, h / 2, d / 2 + 0.0015, W * 0.985, h * 0.99);
    b.pop();
  };
  [0, 1, 2].forEach((i) =>
    both('kit ' + KITS[i].id, 'kit ' + KITS[5 - i].id, 0.42 + (i - 1) * 0.46, 0.55, -0.25, 0.43, 0.06, '#a8322a', r.r(-0.06, 0.06)),
  );
  both('kit sisters', 'kit marjorie', 0.2, 0.84, -0.25, 0.43, 0.06, '#a8322a', 0.05);
  both('kit marjorie', 'kit sisters', 0.66, 0.84, -0.25, 0.43, 0.06, '#a8322a', -0.04);
  both('game plow', 'game gas', 1.5, 0.55, -0.24, 0.4, 0.05, '#24406a', -0.12);
  both('puzzle fog', 'puzzle cow', 1.72, 0.55, -0.12, 0.26, 0.05, '#24406a', -0.2);
  /* three heads on sticks, waiting for somebody to gallop */
  b.push().t(-2.62, 0.55, -0.2);
  b.use(M.chrome(), '#9aa29a');
  b.cyl(0, 0, 0, 0.1, 0.13, 0.26, 16);
  for (const [i, c] of ['#8a5a34', '#e4dcc8', '#3a2a22'].entries()) {
    b.push()
      .t((i - 1) * 0.05, 0.05, (i % 2) * 0.04)
      .rz(-(i - 1) * 0.3)
      .ry([-1.2, 1.25, 0.95][i]);
    b.use(M.wood(), '#c89a5a');
    b.bar(0, 0, 0, 0, 0.62, 0, 0.011, 6);
    b.use(M.cloth(), c);
    b.tube(
      [
        [0, 0.55, 0],
        [0, 0.68, 0.012],
        [0, 0.76, 0.05],
        [0, 0.735, 0.13],
        [0, 0.7, 0.17],
      ],
      (t) => 0.052 - 0.022 * t,
      9,
    );
    for (const s of [1, -1]) b.cyl(s * 0.024, 0.795, 0.03, 0.014, 0.002, 0.05, 6);
    b.col(i === 1 ? '#8a5a34' : '#e8d8b0');
    for (let k = 0; k < 7; k++) b.sphere(0, 0.62 + k * 0.03, -0.03 + k * 0.008 - (k > 4 ? 0 : 0.012), 0.02, 0.024, 0.024, 6, 5);
    b.use(M.dark(), '#101010');
    for (const s of [1, -1]) b.sphere(s * 0.043, 0.76, 0.075, 0.007, 0.007, 0.007, 6, 5);
    b.pop();
  }
  b.pop();
  P.pic(b, 'horse', -1.42, 0.66, -0.045, 0.42);
  P.pic(b, 'door', 1.24, 1.12, -0.05, 0.4);
  P.pic(b, 'saucer', 3.52, 0.74, -0.05, 0.34);
  /* and three faces, on stands made from thread reels */
  (['loon', 'cat', 'moon'] as const).forEach((n, i) => {
    b.push()
      .t(-3.66 + i * 0.27, 0.55, -0.24 + (i % 2) * 0.1)
      .ry(0.3 - i * 0.14);
    b.use(M.wood(), '#c89a5a');
    b.cyl(0, 0, -0.012, 0.045, 0.04, 0.022, 14);
    b.cyl(0, 0.022, -0.012, 0.011, 0.011, 0.12, 8);
    mask(b, P, n, 0, 0.2, 0, 1.12, n === 'cat' ? '#d88a3a' : undefined);
    b.pop();
  });
  /* a step under the window: low, warm in the afternoon, polished by the seats of pants */
  b.use(M.wood(), '#8a5f3c');
  b.box(-1.4, 0.24, 0.62, 1.5, 0.06, 0.34, { r: 0.012 });
  for (const s of [1, -1]) b.box(-1.4 + s * 0.6, -0.02, 0.62, 0.08, 0.26, 0.28);
  b.solid(-1.4, 0, 0.62, 1.5, 0.3, 0.34, { nocam: true });
  b.pop();
  b.cast = cast;
  const G = new THREE.Group();
  w.scene.add(G);
  G.position.copy(o);
  G.rotation.y = S.yaw(0);
  G.updateMatrixWorld();
  X.horse = horse(w, G, P, -1.5, 0.55, -0.34, 1.35);
  const p = S.at(-1.4, 0, 0.66);
  w.mark('hobby.step', p.x, p.z, S.yaw(0), o.y);
  S.mark('window', -1.0, 1.25, PI);
  /* the poster hangs where he stands to look at the train */
  X.posterAt = S.at(0.24, 1.36, -8.6);
  const po = part(S.obj.live, 0.24, 1.16, BZ + 0.03, (q) => {
    q.use(mat(null, { map: missing(), rough: 0.9, key: 'missing' }));
    q.pic(0, 0.2, 0, 0.3, 0.4);
  });
  po.visible = false;
  X.poster = po;
}
