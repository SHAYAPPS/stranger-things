// The Quarter Moon apart from its machines: walls, the ceiling with the moon on it, the change booth, the prizes, the snack counter, the Moon,
// and what forty winters of customers have left on the hooks.
// Everything is in the room's own coordinates: x to the right when you look out at the street, z towards the street (the doorway is z 0), y up.
import * as THREE from 'three';
import type { World } from '../../../core/world';
import { Builder } from '../../../gfx/builder';
import { glow, mat } from '../../../gfx/materials';
import { age, cut, F, fit, missing, sheetTex } from '../../../kit/signs';
import { A } from '../../../core/audio';
import { PI, rng, TAU, V } from '../../../core/util';
import { hoop, M, part, path, snd, Swing, tick, till, worn, type Till } from '../common-b';
import type { Shop } from '../shell';
import { carpet, paper } from './paper';
export const IW = 5.5,
  BACK = -12.7,
  FRONT = -0.6,
  H = 3.5;
/** red, blue, or both at once */
export type Slush = 'red' | 'blue' | 'both';
export interface RoomObj {
  /** Curtis's drawer full of quarters */
  till: Till;
  bell: THREE.Vector3;
  /** a coil of copper wire on a nail in the booth, for whoever needs to build an antenna */
  wire: THREE.Object3D;
  /** the card on the glass of the booth and the four frames behind it */
  booth: THREE.Vector3;
  /** the wall that everybody reads, and the poster beside it: hidden until a scene shows it */
  champs: THREE.Vector3;
  poster: THREE.Object3D;
  posterAt: THREE.Vector3;
  rules: THREE.Vector3;
  letter: THREE.Vector3;
  prizes: THREE.Vector3;
  /** the green flashlight for 400 tickets. The envelope under it says 312 */
  torch(there: boolean): void;
  envelope: THREE.Vector3;
  canoe(k: 'up' | 'gone' | 'wet'): void;
  canoeAt: THREE.Vector3;
  /** the little door: `door` opens it, `sun` is what a quarter buys, `card` the list of who has looked in here for Toby */
  moon: {
    p: THREE.Vector3;
    door(open: boolean): void;
    sun(on: boolean): void;
    card(on: boolean): void;
    from: THREE.Vector3;
    look: THREE.Vector3;
    out: THREE.Vector3;
  };
  slush: { p: THREE.Vector3; pour(k: Slush): void; clear(): void };
  gum: { p: THREE.Vector3; turn(): void; clear(): void };
  phone: { p: THREE.Vector3; lift(up: boolean): void };
  lost: THREE.Vector3;
}
const VIOLET = '#4a3f80',
  NIGHT = '#1b1f45',
  GOLD = '#d8a84a';
export function room(w: World, b: Builder, S: Shop, L: THREE.Group, X: RoomObj, v: string) {
  b.cast = false;
  floor(b, S);
  sky(b, S);
  walls(b, v);
  booth(w, b, S, L, X);
  prizes(w, b, S, L, X);
  backWall(b, S, L, X);
  moon(w, b, S, L, X);
  snacks(w, b, S, L, X);
  leftWall(b, S, L, X);
  rightWall(b, S, X);
  gum(w, b, S, L, X);
  canoe(w, b, S, L, X);
  for (const [x, z, a] of [
    [-2.55, -5.6, 0.3],
    [2.6, -4.5, 1.4],
  ])
    spool(b, x, z, a);
  /* the two lamps: moons, of course. Same place and color as ever */
  for (const [z, c, i] of [
    [-4, '#b8a0ff', 34],
    [-9.5, '#ffb890', 38],
  ] as [number, string, number][]) {
    b.use(M.chrome(), '#c8a85a');
    b.cyl(0, 3.2, z, 0.012, 0.012, H - 3.2, 6);
    b.cyl(0, H - 0.03, z, 0.09, 0.11, 0.03, 14);
    b.cyl(0, 3.18, z, 0.07, 0.05, 0.06, 14);
    const q = new Builder(null),
      m = glow('#ffffff', 1.5);
    q.cast = false;
    q.use(m);
    q.sphere(0, 0, 0, 0.19, 0.19, 0.19, 18, 12);
    const g = q.build(L) as THREE.Object3D;
    g.position.set(0, 3.02, z);
    const l = w.light(0, 3.2, z, c, i, 11, { tag: 'cab', mesh: g.children as any });
    l.on = S.lit;
  }
}
// ---- floor, ceiling, walls
function floor(b: Builder, S: Shop) {
  const near = (x: number, z: number, u: number, v: number, r: number) => Math.max(0, 1 - ((x - u) ** 2 + (z - v) ** 2) / (r * r));
  worn(
    b,
    S,
    carpet(),
    '#ffffff',
    (x, z) => {
      let k = 0.95 - 0.26 * path(x, z, [0, 0], [0, -10.8], 1.2) - 0.16 * path(x, z, [-3, -10.6], [1.4, -10.9], 0.8);
      for (let i = 0; i < 8; i++) k -= 0.24 * near(x, z, i < 4 ? -4.05 : 4.05, -2.4 - (i % 4) * 2.5, 0.62);
      /* table hockey stood here until it paid for the roof. This is what the carpet looked like */
      if (x > 1.15 && x < 2.55 && z < -6.1 && z > -8.5) k = 1.12;
      return Math.max(0.55, k);
    },
    0.3,
    (x, z) => {
      const a = near(x, z, 4.2, -5.75, 0.5),
        q = near(x, z, 3.9, -6.6, 0.42);
      return a > 0.25 ? '#ff8c98' : q > 0.25 ? '#8ea6ff' : '#ffffff';
    },
  );
  b.use(M.matte(), '#23211f');
  b.box(0, 0.012, -0.72, 2.3, 0.016, 1.1);
  b.use(M.matte(), '#34312d');
  for (let i = 0; i < 11; i++) b.box(-1.05 + i * 0.21, 0.028, -0.72, 0.05, 0.005, 1.04);
  b.use(M.chrome(), '#b89a58');
  b.box(0, 0.012, -0.06, 2.4, 0.012, 0.12);
}
function sky(b: Builder, S: Shop) {
  const P = paper(),
    y = H - 0.004;
  b.use(M.matte(), NIGHT);
  b.quad([-IW, y, BACK], [IW, y, BACK], [IW, y, FRONT], [-IW, y, FRONT]);
  /* sixteen tiles make the moon. One of them went back up the wrong way round, and it has been noticed */
  const [u0, v0, u1, v1] = P.uv('tiles'),
    T = 1.2,
    X0 = -2 * T,
    Z0 = -6.2 - 2 * T;
  b.use(P.m);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++) {
      const a = u0 + ((u1 - u0) * i) / 4,
        c = u0 + ((u1 - u0) * (i + 1)) / 4,
        d = v0 + ((v1 - v0) * j) / 4,
        e = v0 + ((v1 - v0) * (j + 1)) / 4,
        x = X0 + i * T,
        z = Z0 + j * T;
      b.quad(
        [x, y - 0.002, z],
        [x + T, y - 0.002, z],
        [x + T, y - 0.002, z + T],
        [x, y - 0.002, z + T],
        i === 0 && j === 1 ? [c, d, c, e, a, e, a, d] : [a, d, c, d, c, e, a, e],
      );
    }
  b.use(M.matte(), '#2b3060');
  const yy = y - 0.006;
  for (let i = -4; i <= 4; i++) b.quad([i * T - 0.012, yy, BACK], [i * T + 0.012, yy, BACK], [i * T + 0.012, yy, FRONT], [i * T - 0.012, yy, FRONT]);
  for (let j = 0; j < 10; j++) {
    const z = Z0 - 3 * T + j * T;
    b.quad([-IW, yy, z - 0.012], [IW, yy, z - 0.012], [IW, yy, z + 0.012], [-IW, yy, z + 0.012]);
  }
  /* stars that have soaked up seventeen years of light and give a little of it back when it is dark */
  const q = new Builder(null),
    r = rng(1969);
  q.cast = false;
  q.recv = false;
  q.use(glow('#d2ecb4', 0.2));
  const star = (x: number, z: number, s: number) => {
    const c = q.v(x, y - 0.008, z, 0, -1, 0, 0, 0),
      a0 = r() * TAU,
      p: number[] = [];
    for (let i = 0; i < 10; i++) {
      const a = a0 + (i / 10) * TAU,
        k = i & 1 ? s * 0.42 : s;
      p.push(q.v(x + Math.cos(a) * k, y - 0.008, z + Math.sin(a) * k, 0, -1, 0, 0, 0));
    }
    for (let i = 0; i < 10; i++) q.tri(c, p[i], p[(i + 1) % 10]);
  };
  for (let i = 0; i < 52; i++) {
    const x = r.r(-IW + 0.2, IW - 0.2),
      z = r.r(BACK + 0.3, FRONT - 0.3);
    if (Math.abs(x) < 2.5 && Math.abs(z + 6.2) < 2.5) continue;
    star(x, z, r.r(0.04, 0.1));
  }
  /* and the ones inside the Moon */
  for (let i = 0; i < 60; i++) {
    const s = r.r(0.003, 0.007),
      u = r(),
      yv = r.r(0.4, 1.3);
    if (i % 3) {
      const z = -12.66 + u * 1.8;
      q.quad([5.446, yv, z - s], [5.446, yv, z + s], [5.446, yv + s * 2, z + s], [5.446, yv + s * 2, z - s]);
    } else {
      const x = 4.46 + u * 0.96;
      q.quad([x - s, 1.373, -12.6 + yv], [x + s, 1.373, -12.6 + yv], [x + s, 1.373, -12.6 + yv + s * 2], [x - s, 1.373, -12.6 + yv + s * 2]);
    }
  }
  const g = q.build(S.obj.live) as THREE.Object3D;
  g.renderOrder = 1;
}
function walls(b: Builder, v: string) {
  const P = paper(),
    len = FRONT - BACK,
    zm = (FRONT + BACK) / 2;
  b.use(mat('plaster'), VIOLET);
  for (const s of [1, -1]) b.box(s * (IW - 0.012), 1.18, zm, 0.024, H - 1.18, len);
  b.box(0, 0, BACK + 0.012, IW * 2, H, 0.024);
  b.box(0, 2.9, FRONT - 0.012, IW * 2, H - 2.9, 0.024);
  b.use(mat('panel'), '#7a5a86');
  for (const s of [1, -1]) b.box(s * (IW - 0.02), 0, zm, 0.05, 1.2, len);
  b.box(-0.8, 0, BACK + 0.03, 5.1, 1.2, 0.02);
  b.use(M.dark(), GOLD);
  for (const s of [1, -1]) b.box(s * (IW - 0.035), 1.2, zm, 0.06, 0.04, len);
  /* seven moons and seven moons and seven moons. The third one in every seven is a banana: somebody had a sense of humor by then */
  const n = 6,
    ww = len / n;
  for (const s of [1, -1])
    for (let i = 0; i < n; i++) {
      b.push()
        .t(s * (IW - 0.026), 2.62, BACK + ww * (i + 0.5))
        .ry((-s * PI) / 2);
      P.pic(b, 'band', 0, 0, 0, ww, 0.15);
      b.pop();
    }
  /* under the windows, inside */
  b.use(mat('panel'), '#7a5a86');
  for (const s of [1, -1]) b.box(s * 3.36, 0, FRONT - 0.012, 4.3, 0.7, 0.024);
  b.use(M.wood(), '#a8744a');
  for (const s of [1, -1]) b.box(s * 3.36, 0.7, FRONT + 0.27, 4.3, 0.03, 0.66);
  /* the shutter rolls up under the lintel, and in winter there is a curtain, which is the door */
  b.use(M.dark(), '#4a4e56');
  b.box(0, 2.63, -0.42, 2.4, 0.27, 0.3, { r: 0.02 });
  for (const s of [1, -1]) b.box(s * 1.185, 0, -0.42, 0.03, 2.64, 0.07);
  b.use(M.chrome(), '#8a8d90');
  b.bar(-1.45, 2.56, -0.7, 1.45, 2.56, -0.7, 0.014, 6);
  for (const s of [1, -1]) {
    b.use(M.cloth(), '#6a6a4a');
    const f = (u: number, y: number) => {
      const k = y > 1.15 ? (y - 1.15) / 1.41 : (1.15 - y) / 1.9,
        ww2 = 0.09 + 0.3 * Math.pow(k, 0.8),
        z = Math.sin(u * PI * 7) * (0.02 + 0.026 * k);
      return [s * (1.44 - (y > 1.15 ? 0 : 0.03) - u * ww2), y, -0.72 + z];
    };
    for (const flip of [false, true]) b.surf(28, 8, (u, t) => f(u, 0.05 + t * 2.5), { flip });
    b.use(M.cloth(), GOLD);
    b.box(s * 1.39, 1.12, -0.72, 0.13, 0.05, 0.09, { r: 0.02 });
  }
  b.push().t(-1.42, 1.62, -0.755).ry(PI);
  P.pic(b, 'curtain', 0, 0, 0, 0.24);
  b.pop();
  /* cards in the window, for people outside */
  P.pic(b, 'hours', 1.56, 1.52, -0.025, 0.36);
  if (v === 'fest') P.pic(b, 'free', -1.62, 1.5, -0.025, 0.46);
  /* one lead along each wall, with all of the Quarter Moon on it */
  b.use(M.dark(), '#1a1a1c');
  for (const s of [1, -1]) {
    b.tube(
      Array.from({ length: 22 }, (_, i) => [s * (5.42 + Math.sin(i * 1.7) * 0.012), 0.032, -1.4 - i * 0.42]),
      0.009,
      4,
    );
    for (let i = 0; i < 4; i++) {
      const z = -2.4 - i * 2.5;
      b.box(s * 5.44, 0.24, z - 0.58, 0.02, 0.12, 0.08);
      b.tube(
        [
          [s * 5.42, 0.3, z - 0.58],
          [s * 5.36, 0.24, z - 0.55],
          [s * 5.36, 0.06, z - 0.5],
          [s * 5.37, 0.05, z - 0.3],
        ],
        0.007,
        4,
      );
    }
  }
}
// ---- the booth in the corner, where the quarters come from
function booth(w: World, b: Builder, S: Shop, L: THREE.Group, X: RoomObj) {
  const P = paper(),
    BLUE = '#26356e',
    RED = '#a8301e';
  b.use(mat('panel'), BLUE);
  b.box(-5.05, 0, -10.6, 0.9, 2.47, 0.06);
  b.solid(-5.05, 0, -10.6, 0.9, 2.47, 0.1);
  b.use(M.dark(), RED);
  b.box(-3.4, 2.05, -12.25, 0.06, 0.42, 0.9);
  b.use(M.dark(), GOLD);
  b.box(-3.4, 0, -12.66, 0.07, 2.05, 0.06);
  /* the slanted side with the window: here x runs along it and z towards the customer */
  b.push()
    .t(-4.0, 0, -11.2)
    .ry(PI / 4);
  const HL = 0.8485;
  b.use(mat('panel'), BLUE);
  b.box(0, 0, 0, HL * 2, 1.0, 0.06);
  b.solid(0, 0, 0, HL * 2, 2.4, 0.3);
  b.use(M.dark(), GOLD);
  for (const s of [1, -1]) b.box(s * HL, 0, 0, 0.075, 2.47, 0.1);
  for (const y of [0.09, 0.9]) b.box(0, y, 0.034, HL * 2 - 0.08, 0.022, 0.012);
  /* a quarter moon out of brass sheet, polished by thirty thousand knees */
  {
    b.use(M.chrome(), '#d8b04a');
    const n = 14,
      o: number[][] = [];
    for (let i = 0; i <= n; i++) {
      const a = PI * 0.5 + (i / n) * PI;
      o.push([0.05 + Math.cos(a) * 0.26, 0.5 + Math.sin(a) * 0.26]);
    }
    for (let i = 1; i < n; i++) {
      const a = PI * 1.5 - (i / n) * PI;
      o.push([0.05 + Math.cos(a) * 0.13, 0.5 + Math.sin(a) * 0.26]);
    }
    b.push().t(0, 0, 0.031);
    b.prism(o as any, 0, 0.006);
    b.pop();
  }
  b.use(M.wood(), '#a8744a');
  b.box(0, 1.0, 0, HL * 2 + 0.06, 0.045, 0.5, { r: 0.012 });
  b.use(M.chrome(), '#d8d8d2');
  b.tube(
    Array.from({ length: 13 }, (_, i) => [Math.cos((i / 12) * PI) * 0.17, 1.045 + Math.sin((i / 12) * PI) * 0.17, 0]),
    0.011,
    6,
  );
  /* the dip in the wood where the quarters are counted out */
  b.use(M.dark(), '#3a2618');
  b.push().t(0, 1.0455, 0.04).s(1, 1, 0.75);
  b.cyl(0, 0, 0, 0.1, 0.1, 0.0008, 20);
  b.pop();
  b.use(M.chrome(), '#d4d8d6');
  const r = rng(25);
  for (let i = 0; i < 11; i++) b.cyl(r.r(-0.3, -0.16), 1.046 + (i % 3) * 0.0018, r.r(-0.12, 0.02), 0.012, 0.012, 0.0018, 10);
  for (const [x, n] of [
    [-0.36, 9],
    [-0.42, 12],
    [-0.48, 12],
    [-0.54, 7],
  ])
    b.cyl(x, 1.046, -0.13, 0.0122, 0.0122, 0.0022 * n, 10);
  b.use(M.glass(), '#b8c8d0');
  for (const s of [1, -1]) b.pic(s * 0.51, 1.548, 0, 0.66, 1.005);
  b.pic(0, 1.64, 0, 0.36, 0.82);
  /* and round the arch, down to its rim */
  const rim = (i: number) => [-Math.cos((i / 12) * PI) * 0.17, 1.045 + Math.sin((i / 12) * PI) * 0.17];
  for (let i = 0; i < 12; i++) {
    const [x0, y0] = rim(i),
      [x1, y1] = rim(i + 1);
    b.quad([x0, y0, 0], [x1, y1, 0], [x1, 1.23, 0], [x0, 1.23, 0]);
  }
  for (const s of [1, -1]) b.pic(s * 0.175, 1.1378, 0, 0.01, 0.1845);
  P.pic(b, 'booth', -0.5, 1.8, 0.004, 0.36);
  /* the bell, and how it is meant */
  b.push().t(0.56, 1.046, 0.14);
  b.use(M.chrome(), '#d8d8d2');
  b.lathe(
    0,
    0,
    0,
    [
      [0.045, 0],
      [0.046, 0.008],
      [0.034, 0.03],
      [0.012, 0.042],
      [0.005, 0.044],
      [0.005, 0.054],
      [0, 0.056],
    ],
    16,
  );
  b.pop();
  X.bell = b.world(0.56, 1.1, 0.2);
  b.push().t(0.36, 1.046, 0.16).rx(-0.5);
  P.pic(b, 'bell', 0, 0.045, 0, 0.19);
  b.pop();
  b.use(M.dark(), RED);
  b.box(0, 2.05, 0, HL * 2 - 0.05, 0.42, 0.07);
  P.pic(b, 'change', 0, 2.26, 0.0365, 1.42);
  X.booth = b.world(-0.4, 1.75, 0.05);
  /* inside: a lower shelf with the drawer on it */
  b.use(M.wood(), '#8a5c38');
  b.box(0.5, 0.86, -0.38, 0.66, 0.035, 0.42);
  b.use(M.dark(), '#2a2c34');
  b.box(0.5, 0, -0.38, 0.6, 0.86, 0.36);
  const c = [-4.0 + 0.7071 * (0.5 - 0.38), -11.2 - 0.7071 * (0.5 + 0.38)];
  b.pop();
  X.till = till(w, S, b, L, c[0], 0.895, c[1], PI / 4 + PI, '#4a5a86');
  /* a stool with the shape of somebody in it */
  b.use(M.chrome(), '#b8bab6');
  for (let i = 0; i < 4; i++) {
    const a = i * (PI / 2) + 0.6;
    b.bar(-5.0 + Math.cos(a) * 0.2, 0.02, -12.05 + Math.sin(a) * 0.2, -5.0 + Math.cos(a) * 0.11, 0.62, -12.05 + Math.sin(a) * 0.11, 0.011, 6);
  }
  b.push()
    .t(-5.0, 0.24, -12.05)
    .rx(PI / 2);
  hoop(b, 0, 0, 0, 0.17, 0.007, 16, 4);
  b.pop();
  b.use(M.shiny(), '#8a2a20');
  b.cyl(-5.0, 0.62, -12.05, 0.17, 0.165, 0.05, 20);
  /* rolls of quarters, a mug, a transistor */
  b.use(M.wood(), '#8a5c38');
  b.box(-5.37, 1.3, -11.7, 0.22, 0.025, 1.1);
  for (let i = 0; i < 26; i++) {
    b.use(M.paint(), i % 7 === 3 ? '#e8b84a' : '#d86a3a');
    b.cyl(-5.42 + (i % 3) * 0.045, 1.325, -11.25 - Math.floor(i / 3) * 0.03, 0.0128, 0.0128, i % 7 === 3 ? 0.055 : 0.08, 7);
  }
  b.use(M.shiny(), '#e8e2d2');
  b.cyl(-5.36, 1.325, -11.72, 0.036, 0.04, 0.09, 14);
  b.use(M.dark(), '#2c2a2e');
  b.box(-5.38, 1.325, -12.02, 0.06, 0.11, 0.2, { r: 0.01 });
  b.use(M.chrome(), '#c8c8c2');
  b.cyl(-5.348, 1.375, -11.98, 0.002, 0.002, 0, 5);
  b.bar(-5.38, 1.43, -12.1, -5.33, 1.78, -12.18, 0.003, 4);
  /* employee of the month. There is only the one */
  ['jan', 'feb', 'mar', 'apr'].forEach((n, i) => {
    const x = -5.18 + i * 0.34;
    b.use(M.wood(), '#c89a5a');
    b.box(x, 1.62, BACK + 0.035, 0.27, 0.34, 0.02);
    P.pic(b, n, x, 1.79, BACK + 0.047, 0.235);
  });
  /* what became of the stick from Copper Cage */
  b.push().t(-3.68, 1.52, BACK + 0.03);
  b.use(M.dark(), '#1a1a1c');
  b.sphere(0, 0.16, 0.012, 0.008, 0.008, 0.008, 6, 4);
  b.use(M.chrome(), '#d0d0cc');
  b.bar(-0.02, -0.06, 0.02, 0.015, 0.02, 0.02, 0.006, 6);
  b.use(M.shiny(), '#e8a050');
  b.sphere(0.02, 0.032, 0.02, 0.021, 0.021, 0.021, 10, 7);
  P.pic(b, 'evidence', 0, 0.105, 0.034, 0.12);
  b.use(M.glass(), '#d8e4e8');
  b.pic(0, 0, 0.045, 0.17, 0.3);
  b.pop();
  X.wire = part(
    L,
    -IW + 0.05,
    1.72,
    -10.95,
    (q) => {
      q.use(M.chrome(), '#d08048');
      for (let i = 0; i < 4; i++) hoop(q, i * 0.004 - 0.006, -0.1 - i * 0.003, i * 0.009, 0.1, 0.0042, 20, 4);
      q.use(M.chrome(), '#8a8a86');
      q.bar(0, 0, -0.02, 0, 0.006, 0.05, 0.004, 5);
    },
    PI / 2,
  );
  /* the lamp in there, and bulbs along the sign */
  b.use(M.dark(), '#2f5a4a');
  b.lathe(
    -4.75,
    2.18,
    -11.75,
    [
      [0.17, 0],
      [0.16, 0.02],
      [0.05, 0.12],
      [0.02, 0.16],
      [0, 0.16],
    ],
    16,
  );
  b.use(M.dark(), '#1a1a1c');
  b.cyl(-4.75, 2.33, -11.75, 0.005, 0.005, H - 2.33, 4);
  const g = new Builder(null);
  g.cast = false;
  g.use(glow('#ffffff', 1.5));
  g.sphere(-4.75, 2.19, -11.75, 0.045, 0.05, 0.045, 10, 7);
  g.push()
    .t(-4.0, 0, -11.2)
    .ry(PI / 4);
  for (let i = 0; i < 12; i++) for (const y of [2.075, 2.445]) g.sphere(-0.76 + i * 0.138, y, 0.042, 0.015, 0.015, 0.015, 7, 5);
  g.pop();
  const gg = g.build(L) as THREE.Object3D;
  S.light(-4.6, 2.1, -11.55, '#ffd49a', 9, 3.6, { pri: 0.9, mesh: gg.children as any });
  S.mark('counter', -4.5, -11.7, PI / 4);
  S.mark('till', -3.2, -10.4, (-3 * PI) / 4);
}
// ---- what the tickets are for
function prizes(w: World, b: Builder, S: Shop, L: THREE.Group, X: RoomObj) {
  const P = paper(),
    Z = -11.7,
    r = rng(400);
  /* the counter stands where it always stood, but the front is glass */
  b.use(mat('panel'), '#7a5a44');
  b.box(0, 0, Z, 3.4, 0.34, 0.6);
  b.solid(0, 0, Z, 3.4, 1.05, 0.6);
  b.use(M.matte(), '#2f2656');
  b.box(0, 0.34, Z - 0.29, 3.4, 0.71, 0.02);
  for (const s of [1, -1]) b.box(s * 1.69, 0.34, Z, 0.02, 0.71, 0.6);
  b.use(M.cloth(), '#5a2f5e');
  b.box(0, 0.34, Z, 3.36, 0.008, 0.56);
  b.use(M.chrome(), '#d0b878');
  for (const x of [-1.7, 0, 1.7]) b.box(x, 0.34, Z + 0.297, 0.026, 0.71, 0.014);
  b.box(0, 0.335, Z + 0.3, 3.4, 0.02, 0.014);
  b.use(mat(null, { rough: 0.3 }), '#c8b89a');
  b.box(0, 1.05, Z, 3.5, 0.05, 0.7);
  b.use(M.glass(), '#c8d8dc');
  b.pic(0, 0.695, Z + 0.302, 3.38, 0.7);
  b.box(0, 0.7, Z - 0.04, 3.36, 0.008, 0.42);
  /* top shelf: what a careful person has after an afternoon */
  const tagged = (n: string, x: number, y: number, z: number) => {
    b.push().t(x, y, z).rx(-0.35);
    P.pic(b, 'p ' + n, 0, 0.026, 0, 0.1);
    b.pop();
  };
  const tray = (x: number, y: number, col: string, ww = 0.4) => {
    b.use(M.cloth(), col);
    b.box(x, y, Z - 0.04, ww, 0.018, 0.26);
  };
  const Y = 0.71,
    zz = Z - 0.04;
  tray(-1.36, Y, '#1c1c2c');
  for (let i = 0; i < 15; i++) {
    b.use(M.shiny(), ['#d8402e', '#3f8a4c', '#e8b84a', '#5a6ad8', '#1c1c1e'][i % 5]);
    b.push()
      .t(-1.5 + (i % 5) * 0.07, Y + 0.03, zz - 0.08 + Math.floor(i / 5) * 0.08)
      .rx(0.5);
    hoop(b, 0, 0, 0, 0.0105, 0.0022, 9, 3);
    b.sphere(0, 0.0125, 0, 0.0085, 0.006, 0.0085, 6, 4);
    b.pop();
  }
  tagged('ring', -1.36, Y, zz + 0.2);
  tray(-0.82, Y, '#d8d0b8');
  for (let i = 0; i < 9; i++) {
    b.use(M.paint(), ['#c8402e', '#1c1c1e', '#e8a0b8', '#5ab0a0'][i % 4]);
    b.push()
      .t(-0.98 + i * 0.04, Y + 0.02, zz)
      .ry(0.1 + r.r(-0.06, 0.06));
    b.box(0, 0, 0, 0.008, 0.004, 0.15);
    for (let q = 0; q < 9; q++) b.box(0.009, 0, -0.064 + q * 0.016, 0.014, 0.003, 0.005);
    b.pop();
  }
  tagged('comb', -0.82, Y, zz + 0.2);
  b.use(M.shiny(), '#7a86c8');
  b.cyl(-0.28, Y, zz, 0.05, 0.055, 0.1, 16, { cap: false });
  for (let i = 0; i < 14; i++) {
    const a = r() * TAU,
      q = r.r(0.01, 0.036);
    b.use(M.paint(), ['#e8b84a', '#c8402e', '#3f8a4c', '#e87aa0'][i % 4]);
    b.bar(-0.28 + Math.cos(a) * q, Y + 0.01, zz + Math.sin(a) * q, -0.28 + Math.cos(a) * q * 1.9, Y + 0.17, zz + Math.sin(a) * q * 1.9, 0.0035, 6);
  }
  tagged('pencil', -0.28, Y, zz + 0.2);
  tray(0.3, Y, '#3a5a3a', 0.44);
  for (let i = 0; i < 12; i++) {
    b.use(M.shiny(), ['#d85a7a', '#7ac85a', '#d8a03a', '#8a5ad8'][i % 4]);
    const x = r.r(0.14, 0.4),
      z = zz + r.r(-0.09, 0.07),
      a = r() * TAU;
    b.tube(
      Array.from({ length: 6 }, (_, k) => [
        x + Math.cos(a) * (k - 2.5) * 0.018 + Math.sin(k * 1.9 + i) * 0.007,
        Y + 0.024 + (i % 3) * 0.007,
        z + Math.sin(a) * (k - 2.5) * 0.018 + Math.cos(k * 1.9 + i) * 0.007,
      ]),
      0.0045,
      5,
    );
  }
  tagged('worm', 0.3, Y, zz + 0.2);
  tray(0.94, Y, '#e8dcc0', 0.44);
  for (let i = 0; i < 6; i++) {
    b.use(M.dark(), ['#c8402e', '#2f6a9a', '#e8b84a'][i % 3]);
    b.push()
      .t(0.78 + i * 0.062, Y + 0.034, zz)
      .rx(PI / 2);
    b.cyl(0, -0.06, 0, 0.008, 0.014, 0.12, 8);
    b.cyl(0, 0.0, -0.014, 0.01, 0.009, 0.012, 8);
    b.pop();
  }
  tagged('kazoo', 0.94, Y, zz + 0.2);
  /* a box of keys to nothing in particular */
  b.use(M.dark(), '#8a5c38');
  b.box(1.42, Y, zz, 0.3, 0.05, 0.2);
  b.use(M.chrome(), '#d8b04a');
  for (let i = 0; i < 9; i++) {
    b.push()
      .t(1.32 + (i % 5) * 0.05, Y + 0.056, zz - 0.04 + Math.floor(i / 5) * 0.07)
      .ry(r() * TAU);
    b.box(0, 0, 0.012, 0.004, 0.003, 0.03);
    b.cyl(0, 0, -0.008, 0.008, 0.008, 0.003, 8);
    b.pop();
  }
  /* bottom shelf: rubber balls, tin tops, and paddles for a game that went out the back door in 1974 */
  for (let i = 0; i < 24; i++) {
    b.use(M.shiny(), ['#d8402e', '#3a6ad0', '#e8c43a', '#4aa85a', '#e87ab0', '#f0ece0'][i % 6]);
    b.sphere(-1.5 + (i % 8) * 0.058, 0.368 + Math.floor(i / 16) * 0.036, zz - 0.06 + (Math.floor(i / 8) % 2) * 0.062, 0.026, 0.026, 0.026, 9, 6);
  }
  for (let i = 0; i < 6; i++) {
    b.push().t(-0.72 + i * 0.13, 0.35, zz + 0.02);
    b.use(M.shiny(), ['#c8402e', '#2f6a5a', '#e8b84a'][i % 3]);
    b.rz(0.34);
    b.lathe(
      0,
      0,
      0,
      [
        [0.002, 0],
        [0.012, 0.014],
        [0.044, 0.04],
        [0.046, 0.05],
        [0.02, 0.066],
        [0.006, 0.07],
        [0.005, 0.1],
        [0, 0.1],
      ],
      14,
    );
    b.pop();
  }
  for (let i = 0; i < 4; i++) {
    b.push()
      .t(0.36 + i * 0.3, 0.356, zz)
      .ry(r.r(-0.4, 0.4));
    b.use(M.wood(), ['#c8402e', '#3a6a8a', '#d8a84a', '#5a8a4a'][i]);
    b.cyl(0, 0, -0.03, 0.08, 0.08, 0.008, 18);
    b.box(0, 0, 0.09, 0.03, 0.012, 0.1);
    b.pop();
  }
  /* the wall behind it */
  b.use(M.matte(), '#c4ae84');
  b.box(0, 1.08, BACK + 0.034, 3.24, 1.14, 0.02);
  b.use(M.wood(), '#9a6a40');
  for (const y of [1.44, 1.84]) b.box(0, y, BACK + 0.14, 3.2, 0.022, 0.2);
  const zs = BACK + 0.13,
    y1 = 1.462,
    y2 = 1.862;
  const hung = (n: string, x: number, y: number) => P.pic(b, 'p ' + n, x, y - 0.045, zs + 0.112, 0.13);
  /* caps, three high */
  for (let i = 0; i < 3; i++) {
    b.use(M.cloth(), ['#26356e', '#a8301e', '#2f5a4a'][i]);
    b.sphere(-1.34, y1 + 0.02 + i * 0.03, zs, 0.086, 0.09, 0.098, 14, 7);
    b.push()
      .t(-1.34, y1 + 0.028 + i * 0.03, zs + 0.1)
      .s(1, 1, 0.9);
    b.cyl(0, 0, 0, 0.074, 0.07, 0.006, 14);
    b.pop();
  }
  hung('cap', -1.34, y1);
  for (let i = 0; i < 5; i++) {
    b.push()
      .t(-0.86 + (i % 2) * 0.13, y1 + Math.floor(i / 2) * 0.031, zs)
      .ry(r.r(-0.1, 0.1));
    b.use(M.dark(), i % 2 ? '#8a2a20' : '#2a4a7a');
    b.box(0, 0, 0, 0.11, 0.029, 0.045, { r: 0.004 });
    b.use(M.chrome(), '#d8d8d2');
    b.box(0, 0.007, 0.0232, 0.09, 0.012, 0.002);
    b.pop();
  }
  hung('harp', -0.8, y1);
  /* flashlights: a red one, a blue one, and a green one with an envelope under it */
  const torch = (q: Builder, col: string) => {
    q.use(M.dark(), col);
    q.push().rx(PI / 2);
    q.cyl(0, -0.1, 0, 0.017, 0.017, 0.13, 12);
    q.cyl(0, 0.03, 0, 0.017, 0.03, 0.035, 12);
    q.use(M.chrome(), '#e0e0da');
    q.cyl(0, 0.065, 0, 0.031, 0.031, 0.012, 14);
    q.cyl(0, -0.108, 0, 0.018, 0.018, 0.01, 12);
    q.pop();
    q.box(0, 0.016, -0.01, 0.009, 0.006, 0.02);
  };
  for (const [x, c] of [
    [-0.24, '#b8301e'],
    [-0.06, '#2a4a9a'],
  ] as [number, string][]) {
    b.push().t(x, y1 + 0.031, zs);
    torch(b, c);
    b.pop();
  }
  hung('torch', -0.15, y1);
  const green = part(L, 0.24, y1 + 0.031, zs, (q) => torch(q, '#3f8a3a'));
  X.torch = (on) => (green.visible = on);
  P.pic(b, 'envelope', 0.24, y1 - 0.085, zs + 0.113, 0.21);
  X.envelope = b.world(0.24, y1 - 0.02, zs + 0.12);
  for (let i = 0; i < 2; i++) {
    b.push()
      .t(0.74 + i * 0.22, y1, zs - 0.02)
      .ry(-0.1);
    b.use(M.dark(), i ? '#e8dcc0' : '#a8301e');
    b.box(0, 0, 0, 0.17, 0.115, 0.05, { r: 0.01 });
    b.use(M.dark(), '#1c1a1c');
    b.box(-0.035, 0.02, 0.0252, 0.08, 0.075, 0.003);
    b.use(M.chrome(), '#d8d8d2');
    b.push()
      .t(0.05, 0.075, 0.026)
      .rx(PI / 2);
    b.cyl(0, 0, 0, 0.017, 0.015, 0.006, 12);
    b.pop();
    b.pop();
  }
  hung('radio', 0.85, y1);
  /* the toaster has been up there since the first day. It is a very good toaster */
  b.push()
    .t(1.36, y1, zs - 0.01)
    .ry(-0.12);
  b.use(M.chrome(), '#e0e0dc');
  b.box(0, 0.012, 0, 0.26, 0.16, 0.13, { r: 0.045 });
  b.use(M.dark(), '#141416');
  b.box(0, 0, 0, 0.25, 0.022, 0.12);
  for (const z of [-0.026, 0.026]) b.box(0, 0.168, z, 0.18, 0.005, 0.02);
  b.box(0.133, 0.09, 0, 0.014, 0.022, 0.03);
  b.pop();
  hung('toast', 1.36, y1);
  /* above: things that nobody has asked the price of */
  b.push().t(-1.2, y2, zs);
  b.use(M.dark(), '#e8dcc0');
  b.cyl(0, 0, 0, 0.055, 0.065, 0.02, 16);
  b.cyl(0, 0.02, 0, 0.012, 0.012, 0.14, 8);
  b.use(M.cloth(), '#d86a3a');
  b.lathe(
    0,
    0.14,
    0,
    [
      [0.1, 0],
      [0.06, 0.12],
    ],
    16,
  );
  b.pop();
  for (let i = 0; i < 3; i++) {
    /* bears, with their arms up */
    b.push()
      .t(-0.62 + i * 0.27, y2 + 0.055, zs)
      .ry(r.r(-0.3, 0.3))
      .rz(r.r(-0.08, 0.08));
    const c = ['#a86a3a', '#e8c890', '#6a7ac8'][i];
    b.use(M.cloth(), c);
    b.sphere(0, 0, 0, 0.06, 0.064, 0.054, 11, 8);
    b.sphere(0, 0.09, 0.005, 0.048, 0.044, 0.044, 11, 8);
    for (const s of [1, -1]) {
      b.sphere(s * 0.034, 0.128, 0, 0.018, 0.018, 0.012, 7, 5);
      b.sphere(s * 0.062, 0.045, 0.012, 0.02, 0.038, 0.02, 7, 5);
      b.sphere(s * 0.034, -0.045, 0.036, 0.024, 0.022, 0.034, 7, 5);
    }
    b.use(M.cloth(), '#f0e4cc');
    b.sphere(0, 0.079, 0.042, 0.019, 0.015, 0.012, 7, 5);
    b.use(M.shiny(), '#1a1614');
    for (const s of [1, -1]) b.sphere(s * 0.018, 0.1, 0.042, 0.005, 0.005, 0.004, 6, 4);
    b.sphere(0, 0.084, 0.053, 0.006, 0.005, 0.004, 6, 4);
    b.pop();
  }
  b.push().t(0.42, y2, zs);
  b.use(M.dark(), '#2f6a9a');
  b.cyl(0, 0.012, 0, 0.09, 0.02, 0.008, 16);
  b.use(M.shiny(), '#3a7ab8');
  b.push().t(0, 0.16, 0).rz(0.4);
  b.sphere(0, 0, 0, 0.115, 0.115, 0.115, 18, 12);
  b.use(M.paint(), '#6aa850');
  for (const [a, q, s] of [
    [0.4, 0.3, 0.05],
    [0.9, -0.2, 0.04],
    [1.6, 0.5, 0.045],
    [2.2, 0.1, 0.05],
  ]) {
    b.push()
      .t(Math.cos(q) * Math.sin(a) * 0.1155, Math.sin(q) * 0.1155, Math.cos(q) * Math.cos(a) * 0.1155)
      .ry(a)
      .rx(-q);
    b.sphere(0, 0, 0, s, s * 0.7, 0.005, 10, 5);
    b.pop();
  }
  b.pop();
  b.pop();
  /* a stack of board games with the corners gone, for wet Saturdays */
  for (let i = 0; i < 4; i++) {
    b.use(M.paint(), ['#c8402e', '#2f5a8a', '#e8b84a', '#3f7a4a'][i]);
    b.push()
      .t(0.98, y2 + i * 0.045, zs)
      .ry(r.r(-0.07, 0.07));
    b.box(0, 0, 0, 0.36, 0.042, 0.19);
    b.use(M.paint(), '#f0e8d4');
    b.box(0, 0.008, 0.0955, 0.24, 0.026, 0.001);
    b.pop();
  }
  /* on the counter: how tickets are made */
  b.push()
    .t(1.36, 1.1, Z + 0.1)
    .rx(-0.28);
  P.pic(b, 'tickets', 0, 0.09, 0, 0.42);
  b.use(M.dark(), '#1c1838');
  b.box(0, 0.002, -0.008, 0.43, 0.176, 0.01);
  b.pop();
  b.push().t(0.86, 1.1, Z);
  b.use(M.dark(), '#a8301e');
  b.cyl(0, 0, 0, 0.12, 0.12, 0.012, 20);
  b.use(M.paint(), '#e8b84a');
  b.push()
    .t(0, 0.09, 0)
    .rx(PI / 2);
  hoop(b, 0, 0, 0, 0.058, 0.014, 18, 5);
  b.pop();
  for (let i = 0; i < 9; i++) b.box(0.14 + i * 0.045, 0.002 + (i % 2) * 0.006, 0.06 + Math.sin(i) * 0.012, 0.043, 0.001, 0.028);
  b.pop();
  /* a tube along the case and a lamp over the wall: this is the end of the room that you see first */
  const g = new Builder(null);
  g.cast = false;
  g.use(glow('#ffffff', 1.4));
  g.box(0, 1.028, Z + 0.25, 3.2, 0.018, 0.022);
  g.box(0, 2.16, BACK + 0.2, 2.6, 0.02, 0.03);
  const sign = cut('quarter moon prizes', 336, 78, (q, a, h) => {
    q.fillStyle = '#ffd05a';
    q.fillRect(0, 0, a, h);
    q.fillStyle = '#1c1838';
    fit(q, 'Prizes', a / 2, h * 0.54, a * 0.9, h * 0.76, F.mk);
    age(q, a, h, 1, 6);
  });
  g.use(glow('#ffffff', 1.1, { map: sheetTex(sign.page) }));
  g.pic(0, 2.5, BACK + 0.06, 2.6, 0.6, sign.u0, sign.v0, sign.u1, sign.v1);
  const gg = g.build(L) as THREE.Object3D;
  b.use(M.dark(), '#d8a84a');
  b.box(0, 2.18, BACK + 0.19, 2.7, 0.03, 0.1);
  S.light(0, 1.95, BACK + 0.95, '#ffd8a0', 11, 4.2, { pri: 1.05, mesh: gg.children as any });
  X.prizes = S.at(0, 1.55, BACK + 0.4);
  S.mark('work', 0.9, -12.3, 0);
  S.mark('a', 1.0, -10.85, PI);
}
// ---- the back wall: names, a machine that gave five, and the breaker
function backWall(b: Builder, S: Shop, L: THREE.Group, X: RoomObj) {
  const P = paper(),
    z = BACK + 0.024;
  const cx = -2.62,
    cy = 1.64;
  b.use(M.wood(), '#5a3018');
  b.box(cx, cy - 0.5, z + 0.012, 1.36, 1.0, 0.024);
  P.pic(b, 'champs', cx, cy, z + 0.026, 1.3);
  X.champs = S.at(cx, cy, z + 0.1);
  /* a brass picture lamp. It cost more than two of the machines did */
  b.use(M.chrome(), '#d0a850');
  b.push()
    .t(cx, cy + 0.6, z + 0.16)
    .rz(PI / 2);
  b.cyl(0, -0.3, 0, 0.022, 0.022, 0.6, 10);
  b.pop();
  for (const s of [1, -1]) b.bar(cx + s * 0.16, cy + 0.6, z + 0.15, cx + s * 0.16, cy + 0.53, z, 0.007, 5);
  const g = new Builder(null);
  g.cast = false;
  g.use(glow('#ffffff', 1.3));
  g.box(cx, cy + 0.572, z + 0.16, 0.52, 0.008, 0.026);
  const gg = g.build(L) as THREE.Object3D;
  S.light(cx + 0.1, cy + 0.5, z + 0.75, '#ffdca8', 6, 2.8, { pri: 0.95, mesh: gg.children as any });
  X.posterAt = S.at(-1.79, 1.6, z + 0.03);
  X.poster = part(L, -1.79, 1.6, z + 0.014, (q) => {
    q.use(mat(null, { map: missing(), rough: 0.9, key: 'missing' }));
    q.pic(0, 0, 0, 0.3, 0.4);
  });
  X.poster.visible = false;
  /* the change machine: a good man with one weakness */
  b.push().t(2.15, 0, BACK + 0.24);
  b.use(M.dark(), '#8a8f92');
  b.box(0, 0, 0, 0.5, 1.5, 0.38, { r: 0.012 });
  b.solid(0, 0, 0, 0.5, 1.5, 0.38);
  P.pic(b, 'changer', 0, 1.02, 0.1915, 0.44);
  P.pic((b.push().t(0.0, 1.02, 0.195).rz(-0.04), b), 'five', 0, 0, 0, 0.38);
  b.pop();
  b.use(M.dark(), '#1c1a1c');
  b.box(0, 0.05, 0, 0.46, 0.001, 0.36);
  b.pop();
  /* the breaker. Dez has read the label */
  b.use(mat('metal'), '#7a807a');
  b.box(3.9, 1.1, -12.58, 0.55, 0.8, 0.16, { r: 0.01 });
  b.use(M.dark(), '#6a706a');
  b.box(3.88, 1.16, -12.494, 0.44, 0.68, 0.012, { r: 0.004 });
  b.use(M.dark(), '#1c1c1e');
  b.box(4.2, 1.42, -12.58, 0.05, 0.16, 0.05);
  b.use(M.shiny(), '#c8301e');
  b.push().t(4.225, 1.55, -12.56).rx(0.5);
  b.box(0, 0, 0, 0.02, 0.15, 0.026, { r: 0.006 });
  b.pop();
  b.use(M.chrome(), '#a0a4a4');
  for (const x of [3.76, 3.86, 4.04]) b.bar(x, 1.9, -12.62, x, H, -12.62, 0.014, 6);
  P.pic(b, 'breaker', 3.42, 1.72, z + 0.012, 0.34);
  S.mark('b', -2.6, -11.3, PI);
}
// ---- one quarter, and mind your head
function moon(w: World, b: Builder, S: Shop, L: THREE.Group, X: RoomObj) {
  const P = paper(),
    x0 = 4.4,
    x1 = 5.5,
    z0 = BACK,
    z1 = -10.75,
    T = 0.04,
    h = 1.38,
    dz = -11.16,
    dw = 0.62,
    dh = 1.12;
  b.solid((x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0, h + 0.04, z1 - z0);
  b.use(mat('panel'), '#2b3a78');
  const a = dz + dw / 2,
    c = dz - dw / 2;
  b.box(x0 + T / 2, 0, (z1 + a) / 2, T, h, z1 - a);
  b.box(x0 + T / 2, 0, (z0 + c) / 2, T, h, c - z0);
  b.box(x0 + T / 2, dh, dz, T, h - dh, dw);
  b.box((x0 + x1) / 2, 0, z1 - T / 2, x1 - x0, h, T);
  b.box((x0 + x1) / 2, h, (z0 + z1) / 2, x1 - x0 + 0.04, 0.03, z1 - z0 + 0.04);
  b.use(M.dark(), GOLD);
  for (const s of [1, -1]) b.box(x0 - 0.006, 0, dz + s * (dw / 2 + 0.03), 0.024, dh + 0.05, 0.06);
  b.box(x0 - 0.006, dh, dz, 0.024, 0.06, dw + 0.12);
  /* inside, everything that is not the moon is black */
  b.use(M.matte(), '#04050b');
  const i0 = x0 + T + 0.002,
    i1 = x1 - 0.05,
    j0 = z0 + 0.03,
    j1 = z1 - T - 0.002,
    k = h - 0.004;
  b.quad([i1, 0, j1], [i1, 0, j0], [i1, k, j0], [i1, k, j1]);
  b.quad([i0, 0, j0], [i0, 0, c], [i0, k, c], [i0, k, j0]);
  b.quad([i0, 0, a], [i0, 0, j1], [i0, k, j1], [i0, k, a]);
  b.quad([i0, dh, c], [i0, dh, a], [i0, k, a], [i0, k, c]);
  b.quad([i0, 0, j0], [i1, 0, j0], [i1, k, j0], [i0, k, j0]);
  b.quad([i1, 0, j1], [i0, 0, j1], [i0, k, j1], [i1, k, j1]);
  b.quad([i0, k, j0], [i1, k, j0], [i1, k, j1], [i0, k, j1]);
  P.pic(b, 'earth', (i0 + i1) / 2, 0.74, j0 + 0.004, i1 - i0);
  /* the ground: plaster over chicken wire, and everybody who has ever stood on it */
  P.lay(b, 'ground', (i0 + i1) / 2, 0.03, j1 - 0.51, i1 - i0);
  b.use(M.matte(), '#b4b0a6');
  b.quad([i0, 0.028, j0], [i0, 0.028, j1], [i1, 0.028, j1], [i1, 0.028, j0]);
  const r = rng(69);
  b.surf(
    18,
    8,
    (u, v) => {
      const x = i0 + u * (i1 - i0),
        q = Math.sin(v * PI);
      return [x, 0.03 + q * (0.13 + 0.07 * Math.sin(u * 7 + 1) + 0.05 * Math.sin(u * 17)), j0 + 0.02 + v * 0.62];
    },
    { flip: true, shade: (u, v) => 0.72 + 0.28 * Math.sin(u * 9 + v * 5) },
  );
  for (const [x, z, s] of [
    [4.72, -11.95, 0.13],
    [5.2, -11.82, 0.1],
    [5.02, -12.08, 0.06],
    [4.6, -11.72, 0.05],
  ]) {
    b.use(M.matte(), '#a8a49a');
    b.lathe(
      x,
      0.028,
      z,
      [
        [s * 1.25, 0],
        [s * 1.02, s * 0.24],
        [s * 0.86, s * 0.2],
        [s * 0.6, 0.004],
        [0, 0.002],
      ],
      16,
    );
  }
  for (let i = 0; i < 14; i++) {
    const s = r.r(0.012, 0.035);
    b.sphere(r.r(i0 + 0.05, i1 - 0.05), 0.03 + s * 0.3, r.r(j0 + 0.5, j0 + 1.05), s, s * 0.7, s, 7, 5);
  }
  /* a flag that came with a box of cigars, and a flashlight in a coffee can, which is the sun */
  b.use(M.chrome(), '#c8c8c2');
  b.bar(5.28, 0.05, -12.18, 5.28, 0.52, -12.2, 0.004, 5);
  b.use(M.cloth(), '#e8b84a');
  for (const f of [1, -1])
    b.quad(
      f > 0 ? [5.1, 0.4, -12.2] : [5.28, 0.4, -12.2],
      f > 0 ? [5.28, 0.4, -12.2] : [5.1, 0.4, -12.2],
      f > 0 ? [5.28, 0.51, -12.2] : [5.1, 0.51, -12.2],
      f > 0 ? [5.1, 0.51, -12.2] : [5.28, 0.51, -12.2],
    );
  b.use(M.chrome(), '#b89a58');
  b.push()
    .t(5.36, 1.2, j1 - 0.1)
    .rx(-2.1)
    .rz(0.3);
  b.cyl(0, 0, 0, 0.05, 0.05, 0.12, 14, { cap: false });
  b.pop();
  /* the sign stands on the roof, among what is kept there */
  b.push()
    .t(x0 + 0.05, h + 0.03, -11.85)
    .ry(-PI / 2);
  b.use(M.dark(), '#151a38');
  b.box(0, 0, -0.02, 1.0, 0.6, 0.03);
  P.pic(b, 'moon', 0, 0.302, -0.003, 0.97);
  b.pop();
  b.use(mat('kraft'), '#c8a878');
  b.box(5.12, h + 0.03, -11.35, 0.46, 0.3, 0.38);
  b.box(5.16, h + 0.33, -11.38, 0.38, 0.22, 0.3);
  b.use(M.paint(), '#a8301e');
  b.box(5.2, h + 0.03, -12.2, 0.5, 0.26, 0.5);
  /* where the quarter goes */
  b.use(M.chrome(), '#c8c8c4');
  b.box(x0 - 0.02, 0.7, c - 0.16, 0.04, 0.24, 0.13, { r: 0.008 });
  b.use(M.dark(), '#0c0c0e');
  b.box(x0 - 0.0405, 0.82, c - 0.16, 0.003, 0.034, 0.005);
  b.push()
    .t(x0 - 0.012, 1.24, dz - 0.02)
    .ry(-PI / 2);
  P.pic(b, 'under', 0, 0, 0, 0.42);
  b.pop();
  /* the door itself */
  const door = part(
    L,
    x0 - 0.004,
    0.014,
    a,
    (q) => {
      q.use(M.dark(), '#e0a83a');
      q.box(dw / 2, 0, 0, dw - 0.01, dh - 0.02, 0.028, { r: 0.008 });
      q.use(M.dark(), '#2b3a78');
      const n = 14,
        o: number[][] = [];
      for (let i = 0; i <= n; i++) {
        const t = PI * 0.5 + (i / n) * PI;
        o.push([0.36 + Math.cos(t) * 0.17, 0.62 + Math.sin(t) * 0.17]);
      }
      for (let i = 1; i < n; i++) {
        const t = PI * 1.5 - (i / n) * PI;
        o.push([0.36 + Math.cos(t) * 0.08, 0.62 + Math.sin(t) * 0.17]);
      }
      q.push().t(0, 0, 0.0142);
      q.prism(o as any, 0, 0.004);
      q.pop();
      q.use(M.chrome(), '#d8d0b8');
      for (const s of [1, -1]) q.sphere(dw - 0.07, 0.52, s * 0.034, 0.018, 0.018, 0.018, 10, 7);
    },
    PI / 2,
  );
  door.traverse((o) => (o.matrixAutoUpdate = true));
  const list = part(door, 0.27, 0.86, 0.0165, (q) => P.pic(q, 'searched', 0, 0, 0, 0.27));
  list.visible = false;
  const sw = new Swing((q) => (door.rotation.y = PI / 2 + q * 1.95), 6);
  const sun = S.light(5.2, 1.12, j1 - 0.24, '#fff2d8', 5.2, 2.4, { pri: 1.6, on: false });
  let dark = 0;
  tick(w, S, (dt) => {
    sw.step(dt);
    if (dark > 0 && (dark -= dt) <= 0) sun.on = false;
  });
  X.moon = {
    p: S.at(x0 - 0.1, 1.0, dz),
    door(o) {
      if (!!sw.open === o) return;
      sw.open = +o;
      snd('squeak', X.moon.p, 0.7, 0.8);
    },
    sun(on) {
      sun.on = on;
      dark = on ? 14 : 0;
    },
    card: (on) => (list.visible = on),
    out: S.at(3.55, 1.12, -10.75),
    from: S.at(4.93, 0.86, j1 - 0.06),
    look: S.at(4.95, 0.5, -12.6),
  };
  S.mark('moon', 3.75, -11.1, PI / 2);
}
// ---- slush is food
function snacks(w: World, b: Builder, S: Shop, L: THREE.Group, X: RoomObj) {
  const P = paper();
  b.push()
    .t(5.2, 0, -6.15)
    .ry(-PI / 2);
  /* here x runs towards the street and z into the room */
  b.use(mat('panel'), '#8a3a4a');
  b.box(0, 0, 0, 1.42, 0.9, 0.44);
  b.solid(0, 0, 0, 1.42, 1.5, 0.5);
  b.use(M.chrome(), '#c8c8c4');
  b.box(0, 0.9, 0.01, 1.48, 0.035, 0.52, { r: 0.008 });
  b.use(M.dark(), '#1c1a1e');
  b.box(0, 0, 0.225, 1.4, 0.08, 0.01);
  b.use(M.dark(), GOLD);
  for (let i = 0; i < 5; i++) b.box(-0.6 + i * 0.3, 0.12, 0.2225, 0.02, 0.76, 0.008);
  const Y = 0.935;
  /* the machine: a red side and a blue side, and paddles that never stop */
  b.push().t(-0.34, Y, -0.02);
  b.use(M.dark(), '#e8e4da');
  b.box(0, 0, -0.03, 0.52, 0.17, 0.36, { r: 0.02 });
  b.box(0, 0.17, -0.14, 0.52, 0.44, 0.14, { r: 0.02 });
  b.use(M.chrome(), '#b8bab8');
  b.box(0, 0.0, 0.19, 0.46, 0.022, 0.14);
  b.use(M.dark(), '#2a2c30');
  for (let i = 0; i < 9; i++) b.box(-0.2 + i * 0.05, 0.022, 0.19, 0.02, 0.004, 0.12);
  const cols = ['#e0283a', '#2a62e8'];
  [-0.13, 0.13].forEach((x, i) => {
    b.use(M.dark(), cols[i]);
    b.box(x, 0.12, 0.145, 0.05, 0.05, 0.06, { r: 0.008 });
    b.push().t(x, 0.17, 0.18).rx(0.35);
    b.box(0, 0, 0, 0.022, 0.09, 0.016, { r: 0.006 });
    b.pop();
    b.use(M.dark(), '#1c1c20');
    b.cyl(x, 0.09, 0.15, 0.014, 0.012, 0.035, 8);
    b.box(x, 0.415, 0.04, 0.23, 0.03, 0.25, { r: 0.01 });
  });
  const mach = b.world(0, 0, 0);
  b.pop();
  /* a jar of pickles, one of licorice, pretzels as they are, cups, the box with the slot */
  b.push().t(0.13, Y, -0.06);
  b.use(M.shiny(), '#4a6a24');
  const r = rng(12);
  for (let i = 0; i < 9; i++) {
    const a = r() * TAU,
      q = r.r(0.01, 0.045);
    b.push()
      .t(Math.cos(a) * q, 0.03, Math.sin(a) * q)
      .rz(r.r(-0.15, 0.15));
    b.sphere(0, 0.06, 0, 0.017, 0.062, 0.017, 8, 6);
    b.pop();
  }
  b.use(M.glass(), '#a8c878');
  b.cyl(0, 0, 0, 0.078, 0.078, 0.21, 18);
  b.use(M.dark(), '#d8a83a');
  b.cyl(0, 0.21, 0, 0.066, 0.066, 0.025, 18);
  b.pop();
  b.push().t(0.33, Y, -0.08);
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4,
      q = 0.012 + (i % 5) * 0.008;
    b.use(M.shiny(), i % 5 ? '#1c1216' : '#b02430');
    b.bar(Math.cos(a) * q, 0.01, Math.sin(a) * q, Math.cos(a) * q * 2, 0.27 + (i % 3) * 0.02, Math.sin(a) * q * 2, 0.0045, 5);
  }
  b.use(M.glass(), '#d8e4e8');
  b.cyl(0, 0, 0, 0.062, 0.07, 0.19, 16, { cap: false });
  b.pop();
  b.push().t(0.54, Y, -0.04);
  b.use(M.wood(), '#c8984a');
  b.cyl(0, 0, 0, 0.095, 0.125, 0.07, 18, { cap: false });
  b.cyl(0, 0.012, 0, 0.1, 0.1, 0.004, 16);
  b.use(M.matte(), '#a8622c');
  for (let i = 0; i < 9; i++) {
    b.push()
      .t(r.r(-0.05, 0.05), 0.05 + i * 0.006, r.r(-0.05, 0.05))
      .ry(r() * TAU)
      .rx(PI / 2 + r.r(-0.4, 0.4));
    hoop(b, 0.016, 0, 0, 0.018, 0.006, 9, 4);
    hoop(b, -0.016, 0, 0, 0.018, 0.006, 9, 4);
    b.pop();
  }
  b.pop();
  b.push().t(0.2, Y, 0.17);
  b.use(M.dark(), '#2f5a4a');
  b.box(0, 0, 0, 0.17, 0.1, 0.1, { r: 0.006 });
  b.use(M.dark(), '#0c0c0e');
  b.box(0, 0.1, 0.0, 0.06, 0.0012, 0.006);
  P.pic(b, 'honor', 0, 0.052, 0.0512, 0.16);
  b.pop();
  b.use(M.paint(), '#f4efe4');
  for (let i = 0; i < 3; i++) for (let q = 0; q < 5; q++) b.cyl(0.4 + i * 0.075, Y + q * 0.012, 0.18, 0.024, 0.032, 0.085, 12, { cap: false });
  /* prices */
  b.use(M.dark(), '#d8a04a');
  b.box(0.36, 1.36, -0.262, 0.58, 0.72, 0.016);
  P.pic(b, 'prices', 0.36, 1.72, -0.252, 0.55);
  X.slush = {} as any;
  const p = b.world(-0.3, 1.25, 0.3),
    cup0 = b.world(-0.34 - 0.13, Y + 0.026, 0.17),
    cup1 = b.world(-0.34 + 0.13, Y + 0.026, 0.17);
  b.pop();
  /* what glows: two tanks. What turns: two paddles */
  const g = new Builder(null);
  g.cast = false;
  g.use(glow('#ffffff', 0.85, { vc: true }));
  g.push()
    .t(5.2, 0, -6.15)
    .ry(-PI / 2)
    .t(-0.34, Y, -0.02);
  [-0.13, 0.13].forEach((x, i) => {
    g.col(i ? '#1a48d0' : '#c81a2c');
    g.box(x, 0.18, 0.045, 0.2, 0.19, 0.2, { r: 0.05 });
  });
  g.col('#fff0d0');
  g.box(0, 0.62, -0.09, 0.44, 0.012, 0.03);
  g.pop();
  const gg = g.build(L) as THREE.Object3D;
  S.light(4.7, 1.55, -6.0, '#ff9ab0', 6, 3, { pri: 0.85, mesh: gg.children as any });
  b.push()
    .t(5.2, 0, -6.15)
    .ry(-PI / 2)
    .t(-0.34, Y, -0.02);
  b.use(M.glass(), '#e8f0f4');
  for (const x of [-0.13, 0.13]) b.box(x, 0.172, 0.045, 0.226, 0.245, 0.236, { r: 0.03 });
  b.pop();
  const paddles = [0, 1].map((i) => {
    const o = part(
      L,
      5.2 - 0.025,
      Y + 0.285,
      -6.15 - 0.34 + (i ? 0.13 : -0.13),
      (q) => {
        q.use(M.shiny(), i ? '#8ab0ff' : '#ff9aa8');
        q.box(0, -0.075, 0.02, 0.014, 0.15, 0.17);
        q.box(-0.075, -0.007, 0.02, 0.15, 0.014, 0.17);
      },
      -PI / 2,
    );
    return o;
  });
  let t = 0;
  tick(w, S, (dt) => {
    if (!S.lit) return;
    t += dt;
    paddles[0].children[0].rotation.z = -t * 1.3;
    paddles[1].children[0].rotation.z = t * 1.1;
  });
  for (const o of paddles) o.children[0].matrixAutoUpdate = true;
  const cup = part(L, 0, 0, 0, (q) => {
    q.use(M.paint(), '#f6f2e8');
    q.cyl(0, 0, 0, 0.026, 0.036, 0.1, 14, { cap: false });
    q.use(M.dark(), '#d8402e');
    q.cyl(0, 0.03, 0, 0.0295, 0.033, 0.03, 14, { cap: false });
  });
  const ice = [0, 1].map((i) =>
    part(cup, 0, 0.004, 0, (q) => {
      q.use(M.shiny(), cols[i]);
      q.cyl(0, 0, 0, 0.0255, 0.0345, 0.092, 14);
      q.sphere(0, 0.095, 0, 0.0345, 0.022, 0.0345, 12, 6);
    }),
  );
  for (const o of [cup, ...ice]) o.traverse((c) => (c.matrixAutoUpdate = true));
  cup.visible = false;
  let fill = -1,
    kind: Slush = 'red';
  const inv = (q: THREE.Vector3) => L.worldToLocal(q.clone());
  tick(w, S, (dt) => {
    if (fill < 0 || fill >= 1) return;
    fill = Math.min(1, fill + dt / 1.7);
    const k = 0.03 + 0.97 * fill;
    if (kind === 'both') {
      ice[0].scale.set(0.8 + 0.2 * Math.min(1, k * 2), Math.min(0.5, k), 0.8 + 0.2 * Math.min(1, k * 2));
      ice[1].visible = k > 0.5;
      ice[1].scale.set(0.96, k, 0.96);
      ice[0].scale.y = Math.min(0.52, k);
    } else ice[kind === 'red' ? 0 : 1].scale.set(0.86 + 0.14 * k, k, 0.86 + 0.14 * k);
  });
  X.slush = {
    p,
    pour(k) {
      kind = k;
      cup.position.copy(inv(k === 'blue' ? cup1 : cup0));
      if (k === 'both') cup.position.lerp(inv(cup1), 0.5);
      cup.visible = true;
      ice[0].visible = k !== 'blue';
      ice[1].visible = k === 'blue';
      fill = 0;
      snd('slush', mach, 0.9);
    },
    clear() {
      cup.visible = false;
      fill = -1;
    },
  };
  S.mark('snack', 4.35, -6.1, PI / 2);
}
// ---- the left wall from the door on: coats, rules, a letter, a telephone
function leftWall(b: Builder, S: Shop, L: THREE.Group, X: RoomObj) {
  const P = paper(),
    r = rng(31);
  /* coats and what stands under them */
  b.push()
    .t(-IW + 0.03, 0, -1.4)
    .ry(PI / 2);
  /* here x runs into the shop and z into the room */
  b.use(M.wood(), '#8a5c38');
  b.box(0, 1.66, 0.012, 1.3, 0.09, 0.024);
  b.use(M.chrome(), '#c8a85a');
  for (let i = 0; i < 5; i++) {
    b.bar(-0.52 + i * 0.26, 1.7, 0.02, -0.52 + i * 0.26, 1.695, 0.075, 0.006, 5);
    b.bar(-0.52 + i * 0.26, 1.695, 0.075, -0.52 + i * 0.26, 1.73, 0.09, 0.006, 5);
  }
  const coat = (x: number, c: string, lining: string, l: number, wide: number) => {
    b.use(M.cloth(), c);
    b.surf(
      20,
      9,
      (u, t) => {
        const a = u * TAU,
          y = 1.7 - t * l,
          k = t < 0.12 ? 0.35 + t * 5.2 : 0.97 + t * 0.12,
          q = 1 + Math.sin(a * 5 + x * 9) * 0.05 * t;
        return [x + Math.cos(a) * wide * k * q, y, 0.085 + Math.sin(a) * 0.075 * (0.7 + 0.5 * t) * q];
      },
      { closed: true, flip: true },
    );
    for (const s of [1, -1])
      b.tube(
        [
          [x + s * wide * 0.72, 1.6, 0.09],
          [x + s * wide * 1.12, 1.42, 0.1],
          [x + s * wide * 1.2, 1.14, 0.12],
          [x + s * wide * 1.12, 1.0, 0.13],
        ],
        (t) => 0.056 - t * 0.012,
        8,
      );
    b.use(M.cloth(), lining);
    b.push()
      .t(x, 1.67, 0.115)
      .rx(PI / 2 - 0.3);
    hoop(b, 0, 0, 0, 0.07, 0.024, 14, 6);
    b.pop();
    b.use(M.chrome(), '#d8c890');
    b.box(x, 1.7 - l * 0.97, 0.165, 0.006, l * 0.8, 0.004);
  };
  coat(-0.52, '#b8402e', '#e8dcc0', 0.78, 0.19);
  coat(-0.02, '#3a5a86', '#d8a84a', 0.72, 0.17);
  coat(0.49, '#4a5a34', '#8a6a4a', 0.92, 0.2);
  /* rubber, felt, bread bags */
  b.use(M.matte(), '#2a2826');
  b.box(0, 0.017, 0.2, 1.4, 0.012, 0.4);
  const boot = (x: number, z: number, c: string, s: number, yaw: number) => {
    b.push().t(x, 0.03, z).ry(yaw).s(s);
    b.use(M.dark(), '#1c1a18');
    b.box(0, 0, 0.03, 0.095, 0.02, 0.27, { r: 0.008 });
    b.use(M.dark(), c);
    b.box(0, 0.018, 0.06, 0.088, 0.075, 0.2, { r: 0.034 });
    b.cyl(0, 0.05, -0.045, 0.046, 0.052, 0.19, 12);
    b.use(M.cloth(), '#e8e0d0');
    b.cyl(0, 0.235, -0.045, 0.055, 0.053, 0.022, 12);
    b.pop();
  };
  for (const [x, c, s] of [
    [-0.5, '#3a3a40', 0.86],
    [-0.12, '#d86a2a', 0.72],
    [0.26, '#4a6a4a', 0.98],
  ] as [number, string, number][])
    for (const k of [1, -1]) boot(x + k * 0.058, 0.2, k > 0 && s === 0.72 ? '#3a6ad0' : c, s, r.r(-0.12, 0.12));
  b.pop();
  /* the rules, and Dale */
  b.push()
    .t(-IW + 0.03, 1.66, -3.65)
    .ry(PI / 2);
  b.use(M.dark(), '#0e1224');
  b.box(0, -0.65, 0.006, 0.88, 1.3, 0.02);
  P.pic(b, 'rules', 0, 0, 0.018, 0.84);
  P.pic((b.push().t(0.55, -0.4, 0.012).rz(-0.1), b), 'dale', 0, 0, 0, 0.17);
  b.pop();
  b.pop();
  X.rules = S.at(-IW + 0.12, 1.6, -3.65);
  /* the letter, the carpet that was ordered, and the only warm place to sit on */
  b.push()
    .t(-IW + 0.03, 0, -6.15)
    .ry(PI / 2);
  b.use(M.wood(), '#6a4426');
  b.box(-0.22, 1.36, 0.008, 0.42, 0.54, 0.02);
  P.pic(b, 'letter', -0.22, 1.63, 0.0195, 0.37);
  b.box(0.3, 1.42, 0.008, 0.36, 0.4, 0.02);
  P.pic(b, 'swatch', 0.3, 1.63, 0.0195, 0.31);
  P.pic(b, 'order', 0.3, 1.4, 0.03, 0.15);
  b.use(M.dark(), '#b8b4a8');
  for (let i = 0; i < 10; i++) b.box(-0.36 + i * 0.08, 0.08, 0.14, 0.066, 0.56, 0.17, { r: 0.028 });
  b.bar(-0.4, 0.14, 0.14, 0.4, 0.14, 0.14, 0.018, 6);
  b.bar(0.4, 0.14, 0.14, 0.48, 0.14, 0.14, 0.012, 6);
  b.bar(0.48, 0.0, 0.14, 0.48, 0.16, 0.14, 0.012, 6);
  b.use(M.dark(), '#a8301e');
  b.cyl(0.48, 0.16, 0.14, 0.024, 0.024, 0.02, 10);
  b.solid(0, 0, 0.12, 0.9, 0.7, 0.26, { nocam: true });
  for (const [x, c] of [
    [-0.24, '#c8402e'],
    [-0.1, '#c8402e'],
    [0.2, '#3a6a8a'],
  ] as [number, string][])
    mitten(b, x, 0.655, 0.12, c, 0.9, -PI / 2);
  b.pop();
  X.letter = S.at(-IW + 0.14, 1.55, -5.95);
  /* the telephone. The paint round it has been read more often than the book */
  b.push()
    .t(-IW + 0.03, 0, -8.65)
    .ry(PI / 2);
  P.pic(b, 'mum', 0.02, 1.52, 0.004, 0.86);
  b.use(M.dark(), '#1c1c20');
  b.box(0, 1.24, 0.07, 0.26, 0.5, 0.14, { r: 0.014 });
  b.use(M.chrome(), '#c8c8c4');
  b.box(0, 1.27, 0.142, 0.22, 0.13, 0.006, { r: 0.003 });
  b.box(0.06, 1.66, 0.143, 0.09, 0.04, 0.006);
  b.use(M.chrome(), '#d8d8d4');
  b.push()
    .t(0.03, 1.5, 0.142)
    .rx(PI / 2);
  b.cyl(0, 0, 0, 0.062, 0.062, 0.008, 22);
  b.use(M.dark(), '#0c0c0e');
  for (let i = 0; i < 10; i++) {
    const a = 0.7 + (i / 12) * TAU;
    b.cyl(Math.cos(a) * 0.045, 0.0082, Math.sin(a) * 0.045, 0.0095, 0.0095, 0.0006, 8);
  }
  b.pop();
  b.box(-0.055, 1.31, 0.146, 0.07, 0.05, 0.004);
  P.pic(b, 'phone', 0.05, 1.34, 0.1465, 0.1);
  b.use(M.wood(), '#8a5c38');
  b.box(0, 1.0, 0.13, 0.5, 0.025, 0.26);
  for (const s of [1, -1]) b.box(s * 0.22, 0.86, 0.06, 0.025, 0.14, 0.12);
  b.push()
    .t(0.13, 1.026, 0.14)
    .rx(-PI / 2)
    .rz(0.2);
  P.pic(b, 'book', 0, 0, 0.032, 0.17);
  b.use(M.paint(), '#e8e0cc');
  b.box(0, -0.105, 0.015, 0.168, 0.21, 0.03);
  b.pop();
  b.pop();
  const ph = S.at(-IW + 0.2, 1.42, -8.65);
  const hand = part(
    L,
    -IW + 0.03 + 0.165,
    1.52,
    -8.65 + 0.105,
    (q) => {
      q.use(M.dark(), '#232328');
      q.box(0, -0.1, 0.0, 0.036, 0.2, 0.03, { r: 0.012 });
      for (const y of [-0.1, 0.1]) {
        q.push()
          .t(0, y, -0.012)
          .rx(PI / 2);
        q.cyl(0, -0.012, 0, 0.03, 0.026, 0.03, 12);
        q.pop();
      }
    },
    PI / 2,
  );
  part(L, -IW + 0.03 + 0.15, 1.42, -8.65 + 0.1, (q) => {
    q.use(M.chrome(), '#a8a8a4');
    q.tube(
      [
        [0, 0, 0],
        [0.03, -0.2, 0.05],
        [0.02, -0.34, 0.01],
        [0.0, -0.24, -0.08],
        [-0.02, -0.12, -0.1],
      ],
      0.006,
      5,
    );
  });
  hand.traverse((o) => (o.matrixAutoUpdate = true));
  const h0 = hand.position.clone();
  X.phone = {
    p: ph,
    lift(up) {
      hand.position.copy(h0);
      if (up) hand.position.add(V(0.2, 0.12, 0.05));
      hand.rotation.z = up ? 0.5 : 0;
      A.sfx('click', { p: ph, v: 0.5 });
    },
  };
  S.mark('rules', -4.5, -3.65, -PI / 2);
  S.mark('phone', -4.65, -8.6, -PI / 2);
}
/** knitted by somebody's grandmother, lost by somebody */
export function mitten(b: Builder, x: number, y: number, z: number, c: string, s: number, rx = 0) {
  b.push().t(x, y, z).rx(rx).s(s);
  b.use(M.cloth(), c);
  b.prism(
    [
      [-0.036, -0.02],
      [0.036, -0.02],
      [0.042, -0.07],
      [0.066, -0.1],
      [0.064, -0.12],
      [0.044, -0.112],
      [0.044, -0.15],
      [0.026, -0.182],
      [0, -0.19],
      [-0.028, -0.18],
      [-0.044, -0.15],
      [-0.044, -0.06],
    ].reverse() as any,
    -0.011,
    0.011,
  );
  b.use(M.cloth(), '#f0e8d8');
  b.box(0, -0.024, 0, 0.078, 0.03, 0.028, { r: 0.008 });
  b.pop();
}
// ---- the right wall: mittens, and two chairs for people who are not playing
function rightWall(b: Builder, S: Shop, X: RoomObj) {
  const P = paper();
  b.push()
    .t(IW - 0.03, 0, -3.65)
    .ry(-PI / 2);
  b.use(M.cloth(), '#e8e0cc');
  const n = 14,
    y = (x: number) => 1.72 - 0.07 * (1 - (x / 0.62) ** 2);
  b.tube(
    Array.from({ length: n + 1 }, (_, i) => {
      const x = -0.62 + (i / n) * 1.24;
      return [x, y(x), 0.02];
    }),
    0.0035,
    4,
  );
  ['#c8402e', '#e8b84a', '#3a6a8a', '#7a4a8a', '#5a8a4a', '#e87aa0', '#e8e0d0'].forEach((c, i) => {
    const x = -0.52 + i * 0.173;
    mitten(b, x, y(x) + 0.012, 0.02, c, 0.86 + (i % 3) * 0.1);
    b.use(M.wood(), '#d8b888');
    b.box(x, y(x) - 0.028, 0.034, 0.01, 0.055, 0.012);
  });
  P.pic(b, 'lost', 0, 1.95, 0.006, 0.36);
  b.pop();
  X.lost = S.at(IW - 0.14, 1.6, -3.65);
  /* two seats from the Vista, from before it had the red ones */
  b.push()
    .t(IW - 0.24, 0, -8.65)
    .ry(-PI / 2);
  for (const s of [-1, 0, 1]) {
    b.use(M.dark(), '#2a2622');
    b.box(s * 0.56, 0, 0.0, 0.035, 0.58, 0.12);
    b.box(s * 0.56, 0, 0.04, 0.035, 0.03, 0.42);
    b.use(M.wood(), '#8a5630');
    b.box(s * 0.56, 0.6, 0.06, 0.055, 0.025, 0.34, { r: 0.01 });
    b.box(s * 0.56, 0.5, 0.02, 0.03, 0.11, 0.1);
  }
  for (const s of [-1, 1]) {
    b.use(M.cloth(), '#2f6a5a');
    b.push()
      .t(s * 0.28, 0.42, -0.1)
      .rx(-0.17);
    b.box(0, 0, 0, 0.5, 0.52, 0.07, { r: 0.03 });
    b.use(M.wood(), '#8a5630');
    b.box(0, -0.02, -0.045, 0.5, 0.56, 0.014);
    b.pop();
    b.use(M.cloth(), '#2f6a5a');
    if (s < 0) b.box(s * 0.28, 0.4, 0.14, 0.49, 0.075, 0.42, { r: 0.03 });
    else {
      /* this one tips up by itself, as it should */
      b.push()
        .t(s * 0.28, 0.4, 0.0)
        .rx(-1.15);
      b.box(0, 0, 0.2, 0.49, 0.075, 0.42, { r: 0.03 });
      b.pop();
    }
  }
  b.solid(0, 0, 0.06, 1.2, 0.9, 0.42, { nocam: true });
  P.pic(b, 'seats', 0, 1.36, -0.204, 0.4);
  b.pop();
  /* somebody's knitting, on the seat that stays down */
  b.push().t(IW - 0.4, 0.48, -8.93);
  b.use(M.cloth(), '#d8703c');
  b.sphere(0, 0.045, 0, 0.05, 0.045, 0.05, 11, 8);
  b.box(-0.02, 0, 0.13, 0.14, 0.012, 0.12);
  b.use(M.chrome(), '#c8d0d4');
  b.bar(-0.06, 0.02, 0.05, 0.04, 0.07, 0.24, 0.0025, 4);
  b.bar(0.04, 0.02, 0.06, -0.06, 0.075, 0.23, 0.0025, 4);
  b.pop();
  S.mark('seat1', 5.06, -8.37, -PI / 2);
}
/** sixty of them in every color there is. It has only ever given a green one */
function gum(w: World, b: Builder, S: Shop, L: THREE.Group, X: RoomObj) {
  const P = paper(),
    r = rng(1958),
    x = 4.75,
    z = -1.2;
  b.push().t(x, 0.017, z).ry(-0.7);
  b.use(M.dark(), '#a8281e');
  b.lathe(
    0,
    0,
    0,
    [
      [0.17, 0],
      [0.17, 0.03],
      [0.05, 0.07],
      [0.035, 0.12],
      [0.035, 0.62],
      [0.06, 0.66],
      [0.13, 0.7],
      [0.13, 0.74],
      [0, 0.74],
    ],
    20,
  );
  b.box(0, 0.74, 0, 0.24, 0.2, 0.24, { r: 0.03 });
  b.lathe(
    0,
    1.24,
    0,
    [
      [0.11, 0],
      [0.115, 0.03],
      [0.05, 0.07],
      [0.018, 0.09],
      [0, 0.09],
    ],
    20,
  );
  b.use(M.chrome(), '#d8d8d2');
  b.push()
    .t(0, 0.86, 0.12)
    .rx(PI / 2);
  b.cyl(0, 0, 0, 0.034, 0.03, 0.02, 16);
  b.pop();
  b.box(0, 0.765, 0.125, 0.075, 0.05, 0.02, { r: 0.006 });
  b.use(M.dark(), '#0e0c0c');
  b.box(0, 0.772, 0.1355, 0.05, 0.03, 0.002);
  P.pic(b, 'gum', 0, 0.913, 0.1212, 0.13);
  const cs = ['#d8303a', '#f0c43a', '#f4f0e4', '#e87a2a', '#3a7ad8', '#e87ab8', '#3fa04a'];
  for (let i = 0; i < 74; i++) {
    const a = r() * TAU,
      yy = r(),
      q = 0.13 * Math.sqrt(1 - Math.pow(yy * 1.5 - 0.75, 2)) * (0.72 + 0.24 * r());
    b.use(M.shiny(), cs[i % 7]);
    b.sphere(Math.cos(a) * q, 0.965 + yy * 0.2, Math.sin(a) * q, 0.0145, 0.0145, 0.0145, 7, 5);
  }
  b.use(M.glass(), '#e4eef0');
  b.sphere(0, 1.095, 0, 0.165, 0.16, 0.165, 22, 14);
  b.solid(0, 0, 0, 0.34, 1.3, 0.34);
  const front = b.world(0, 0.9, 0.2),
    slot = b.world(0, 0.79, 0.16);
  b.pop();
  const L0 = (q: THREE.Vector3) => L.worldToLocal(q.clone());
  const crank = part(
    L,
    0,
    0,
    0,
    (q) => {
      q.use(M.chrome(), '#e4e4de');
      q.box(0, -0.008, 0.02, 0.07, 0.016, 0.018, { r: 0.006 });
    },
    -0.7,
  );
  const c0 = V(Math.sin(-0.7) * 0.142 + x, 0.877, Math.cos(-0.7) * 0.142 + z);
  crank.position.copy(c0);
  /* one each, it says. It has always given two */
  const pairs = [
    ['#d8303a', '#f0c43a'],
    ['#3a7ad8', '#f4f0e4'],
    ['#e87ab8', '#e87a2a'],
  ].map((c) => {
    const o = part(
      L,
      0,
      0,
      0,
      (q) =>
        c.forEach((k, i) => {
          q.use(M.shiny(), k);
          q.sphere(i ? 0.0135 : -0.0145, 0, i ? 0.004 : 0, 0.0145, 0.0145, 0.0145, 12, 8);
        }),
      -0.7,
    );
    o.position.copy(L0(slot));
    o.visible = false;
    return o;
  });
  crank.traverse((o) => (o.matrixAutoUpdate = true));
  let t = 9;
  tick(w, S, (dt) => {
    if (t > 1.2) return;
    t += dt;
    crank.rotation.z = -Math.min(1, t / 0.45) * PI;
    if (t > 1.05) pairs[n % 3].visible = true;
  });
  const clear = () => pairs.forEach((o) => (o.visible = false));
  let n = -1;
  X.gum = {
    p: front,
    turn() {
      t = 0;
      n++;
      clear();
      snd('gumball', front);
    },
    clear() {
      t = 9;
      clear();
    },
  };
}
/** what is left when the cable is on the poles */
function spool(b: Builder, x: number, z: number, a: number) {
  b.push().t(x, 0.017, z).ry(a);
  b.use(M.wood(), '#a87c50');
  b.cyl(0, 0, 0, 0.38, 0.38, 0.045, 24);
  b.cyl(0, 0.045, 0, 0.17, 0.17, 0.5, 14, { cap: false });
  b.cyl(0, 0.545, 0, 0.38, 0.38, 0.045, 24);
  b.use(M.dark(), '#1c1a18');
  b.cyl(0, 0.5901, 0, 0.035, 0.035, 0.0008, 12);
  b.use(M.chrome(), '#8a8d8c');
  for (let i = 0; i < 4; i++) b.cyl(Math.cos(i * 1.57) * 0.11, 0.59, Math.sin(i * 1.57) * 0.11, 0.014, 0.014, 0.008, 6);
  b.solid(0, 0, 0, 0.62, 0.6, 0.62, { nocam: true });
  /* rings from cups, red and blue */
  for (const [u, v, c] of [
    [0.16, 0.1, '#a83a4a'],
    [-0.12, 0.2, '#4a5aa8'],
    [0.05, -0.22, '#a83a4a'],
  ] as [number, number, string][]) {
    b.use(M.wood(), c);
    b.push()
      .t(u, 0.5905, v)
      .rx(PI / 2);
    hoop(b, 0, 0, 0, 0.03, 0.0012, 14, 3);
    b.pop();
  }
  for (let i = 0; i < 3; i++) {
    const t = i * (TAU / 3) + 0.5,
      sx = Math.cos(t) * 0.64,
      sz = Math.sin(t) * 0.64;
    b.use(M.chrome(), '#b0b2b0');
    for (let q = 0; q < 3; q++) {
      const e = q * (TAU / 3) + t;
      b.bar(sx + Math.cos(e) * 0.17, 0, sz + Math.sin(e) * 0.17, sx + Math.cos(e) * 0.09, 0.42, sz + Math.sin(e) * 0.09, 0.01, 5);
    }
    b.use(M.shiny(), ['#c8402e', '#e0a83a', '#2f6a7a'][i]);
    b.cyl(sx, 0.42, sz, 0.155, 0.15, 0.045, 16);
    b.solid(sx, 0, sz, 0.26, 0.45, 0.26, { nocam: true });
  }
  b.pop();
}
// ---- 25,000 tickets
function canoe(w: World, b: Builder, S: Shop, L: THREE.Group, X: RoomObj) {
  const P = paper(),
    x = -3.35,
    y = 2.72,
    z = -6.15,
    LEN = 3.7,
    half = (u: number) => 0.4 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * u - 1), 2.6)), 0.75),
    deep = (u: number) => 0.29 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * u - 1), 5)), 0.6) + 0.02,
    rim = (u: number) => 0.16 * Math.pow(Math.abs(2 * u - 1), 3.2);
  const hull = (q: Builder, c: string, inner: string) => {
    const f = (u: number, t: number, k: number) => {
      const a = (t - 0.5) * PI;
      return [Math.sin(a) * half(u) * k, rim(u) - Math.pow(Math.cos(a), 0.7) * deep(u) * k, (u - 0.5) * LEN * (k < 1 ? 0.985 : 1)];
    };
    q.use(M.dark(), c);
    q.surf(26, 14, (u, t) => f(u, t, 1));
    q.use(M.wood(), inner);
    q.surf(26, 14, (u, t) => f(u, t, 0.96), { flip: true });
    q.use(M.wood(), '#c89a5c');
    for (const s of [1, -1])
      q.tube(
        Array.from({ length: 25 }, (_, i) => {
          const u = i / 24;
          return [s * half(u), rim(u) + 0.004, (u - 0.5) * LEN];
        }),
        0.012,
        5,
      );
    for (const u of [0.3, 0.52, 0.74]) q.box(0, rim(u) - 0.03, (u - 0.5) * LEN, half(u) * 2, 0.02, u === 0.52 ? 0.05 : 0.2);
    for (let i = 0; i < 15; i++) {
      const u = 0.12 + i * 0.054;
      q.tube(
        Array.from({ length: 9 }, (_, k) => {
          const p = f(u, 0.04 + (k / 8) * 0.92, 0.94);
          return [p[0], p[1], p[2]];
        }),
        0.007,
        3,
        false,
      );
    }
  };
  const dry = part(L, x, y, z, (q) => hull(q, '#a8402a', '#b8834a'));
  const wet = part(L, x, y, z, (q) => {
    hull(q, '#74261a', '#80542c');
    /* weed on the keel */
    q.use(M.cloth(), '#4a5a2c');
    for (let i = 0; i < 6; i++)
      q.tube(
        [
          [0.02 * (i % 3), -0.28, -0.9 + i * 0.33],
          [0.05 - 0.02 * i, -0.4, -0.86 + i * 0.33],
          [0.03, -0.46 - (i % 2) * 0.08, -0.9 + i * 0.34],
        ],
        (t) => 0.007 * (1 - t) + 0.002,
        4,
      );
  });
  const pail = part(L, x - 0.05, 0.017, z + 0.1, (q) => {
    q.use(M.chrome(), '#a8b0b4');
    q.cyl(0, 0, 0, 0.11, 0.145, 0.25, 18, { cap: false });
    q.use(mat(null, { rough: 0.2, metal: 0.95, side: THREE.DoubleSide, key: 'pail' }), '#8a9296');
    q.cyl(0, 0.01, 0, 0.108, 0.142, 0.235, 18, { cap: false });
    q.use(M.shiny(), '#3a4a4e');
    q.cyl(0, 0.09, 0, 0.12, 0.12, 0.001, 16);
    q.use(M.chrome(), '#8a9296');
    q.tube(
      Array.from({ length: 9 }, (_, i) => [Math.cos((i / 8) * PI) * 0.148, 0.24 - Math.sin((i / 8) * PI) * 0.09, 0.0 + Math.sin((i / 8) * PI) * 0.1]),
      0.004,
      4,
    );
  });
  /* two slings of rope, which stay */
  b.use(M.cloth(), '#c8b890');
  for (const s of [1, -1]) {
    const zz = z + s * 1.05,
      hw = half(0.5 + (s * 1.05) / LEN) + 0.012;
    for (const e of [1, -1]) b.bar(x + e * hw, y + 0.02, zz, x + e * hw * 0.72, H, zz, 0.008, 5);
    b.tube(
      Array.from({ length: 9 }, (_, i) => {
        const a = PI + (i / 8) * PI;
        return [x + Math.cos(a) * hw, y + 0.02 + Math.sin(a) * 0.29, zz];
      }),
      0.008,
      5,
    );
  }
  /* the card hangs off the bow on two strings; the other one is pinned where only a tall person reads it */
  b.push().t(x + 0.0, 2.24, z + 1.98);
  b.use(M.cloth(), '#e8e0cc');
  for (const s of [1, -1]) b.bar(s * 0.2, 0.1, 0, s * 0.16, H - 2.24, 0, 0.0025, 3);
  P.pic(b, 'canoe', 0, 0, 0.003, 0.52);
  b.use(M.paint(), '#d8a84a');
  b.box(0, -0.118, 0, 0.52, 0.236, 0.004);
  b.pop();
  b.push()
    .t(-IW + 0.032, 2.2, -5.62)
    .ry(PI / 2);
  P.pic(b, 'away', 0, 0, 0, 0.26);
  b.pop();
  X.canoeAt = S.at(x, 1.7, z + 1.9);
  let drip = 0,
    k: 'up' | 'gone' | 'wet' = 'up';
  X.canoe = (q) => {
    k = q;
    dry.visible = q === 'up';
    wet.visible = pail.visible = q === 'wet';
  };
  X.canoe('up');
  tick(w, S, (dt) => {
    if (k !== 'wet' || (drip -= dt) > 0) return;
    drip = 1.6 + Math.random() * 1.8;
    A.sfx('drip', { p: S.at(x, 0.2, z + 0.1), v: 0.5 });
  });
}
