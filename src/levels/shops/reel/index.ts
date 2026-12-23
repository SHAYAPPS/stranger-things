// Second Reel, the video rental. Tina Pelto opened it in June in what had been Lahti's shoe shop for forty-eight years,
// and some of the shoes are still there. Her father owns the drive-in out on the county road. They do not speak about it.
import * as THREE from 'three';
import type { World } from '../../../core/world';
import type { Builder } from '../../../gfx/builder';
import { glow, mat } from '../../../gfx/materials';
import * as I from '../../../kit/int';
import { missing } from '../../../kit/signs';
import { PI, rng, type RNG } from '../../../core/util';
import { fav } from '../../../play/state';
import { lit as after, type Lot, type Shop, type When } from '../shell';
import { card, glaze, hoop, kind, M, part, path, shop, till, view, woken, worn, type Sheet, type Till, shots, type Shots } from '../common-b';
import { cover, SPINE } from './covers';
import { onShelf, type ShelfId } from './films';
import { loanTag, paper, PICK, SPINES, TODAY, view as fromOutside } from './paper';
import { beads, popper, snail, telly } from './parts';
export { reelLife } from './life';
/** everything a scene can get hold of, in `w.obj.reel.obj` */
export interface ReelObj {
  /** camera places that have been looked at with people on the marks: `[from, look]`, good with fov 36 to 58 */
  shots: Shots;
  /** how it looks on a day of the week. The street has done this for its own day. `wally`: has her father written on the tag? */
  dress(day: string, wally?: boolean): void;
  /** the prompts of the ten shelves: where they are and which shelf it is */
  shelves: { id: ShelfId; p: THREE.Vector3 }[];
  snail: ReturnType<typeof snail>;
  popcorn: ReturnType<typeof popper>;
  tv: ReturnType<typeof telly>;
  till: Till;
  /** half a film: "Old Marrow, Oct. '51. 2 of 2", in its can. On the floor against the door, or wherever `put` says */
  can: THREE.Object3D;
  /** true: the can holds the street door open */
  prop(on: boolean): void;
  /** the MISSING poster on top of the set: hidden until a scene shows it. `posterAt` is where it goes */
  poster: THREE.Object3D;
  posterAt: THREE.Vector3;
  /** Tina, six, on the hood of car fourteen: 'wall' turned to the wall, 'away' put away, 'up' hung up properly */
  photo(how: 'wall' | 'away' | 'up'): void;
  photoAt: THREE.Vector3;
  /** a ladder under the sign outside, and a chair by the window. Both are put away until a scene wants them */
  ladder(on: boolean): void;
  chair(on: boolean): void;
  /** the left loudspeaker, which hums */
  hum: THREE.Vector3;
  returns: THREE.Vector3;
  /** a tape comes through the slot in the door panel */
  drop(): void;
  cards: THREE.Vector3;
  loan: THREE.Vector3;
}
const HW = 4.05,
  BZ = -8.75,
  WOOD = '#8a5c38',
  TEAL = '#35706a';
export function reel(w: World, l: Lot, v: When, day?: string) {
  const P = paper(),
    lit = v !== 'final',
    X = {} as ReelObj;
  const S = shop(
    w,
    l,
    {
      id: 'reel',
      name: 'Second Reel',
      sub: 'video rental',
      w: 8.6,
      bg: '#1f3b38',
      brick: '#e8d0b8',
      lit,
      dark: after(v),
      open: lit,
      floor: mat('carpet'),
      floorCol: '#6a4234',
      surf: 'carpet',
      amb: 'video',
      wallCol: '#d8c39a',
      ceilCol: '#e4dcc8',
      door: -2.6,
      exposure: 1.12,
      see: 10,
    },
    (b, s, L) => inside(w, b, s, L, X),
  );
  glaze(S, '#1f3b38');
  view(w, S, 'reel', fromOutside);
  outside(w, S, X);
  X.dress = (d, wally = fav('pelto') >= 2) => {
    const k = kind(d);
    P.again('today', card(TODAY[k], { bg: k === 'wed' ? '#f4ead0' : '#ffe27a', fg: '#8c2f24', tape: true }));
    P.again('tina', cover(PICK[k]));
    P.again('tag', loanTag(k === 'sat' && wally));
    X.prop(k === 'mon' && lit);
    X.photo(k === 'mon' ? 'wall' : k === 'wed' ? 'away' : 'up');
    X.popcorn.on(k !== 'wed' && lit);
    X.tv.show(!lit ? 'reel.off' : k === 'wed' ? 'fish' : 'reel');
  };
  X.shots = shots(S, {
    room: [
      [-2.5, 1.5, -0.7],
      [0.4, 1.15, -6],
    ],
    counter: [
      [0.1, 1.55, -2.5],
      [-2.9, 1.2, -3.85],
    ],
    tina: [
      [-2.2, 1.5, -2.95],
      [-3.62, 1.4, -3.75],
    ],
    customer: [
      [-3.75, 1.7, -4.75],
      [-1.95, 1.15, -3.5],
    ],
    wall: [
      [1.7, 1.45, -2.0],
      [4, 1.25, -4.6],
    ],
    middle: [
      [-1.3, 1.5, -2.2],
      [1.0, 0.9, -4.4],
    ],
    popcorn: [
      [-1.7, 1.4, -2.9],
      [-3.7, 0.85, -1.0],
    ],
    chairs: [
      [1.2, 1.5, -3.1],
      [2.7, 0.55, -0.6],
    ],
    window: [
      [1.2, 1.4, 1.7],
      [1.1, 0.95, -0.4],
    ],
  });
  X.dress(day ?? w.obj.day);
  woken(w, (on) => {
    X.popcorn.on(on);
    X.tv.show(on ? 'reel' : 'reel.off');
  });
  Object.assign(S.obj, X);
  P.wake(w, S.at(0, 1.5, 0));
  return S;
}
// ---- shelves
interface Rack {
  /** height of the uprights */
  H?: number;
  /** boards with boxes facing you, boards with backs of boxes */
  faces?: number[];
  backs?: number[];
  /** old shoe boxes on the bottom */
  shoes?: boolean;
}
const PITCH = 0.0303;
/** `n` films that only show their backs, the first one at x */
function backsOf(b: Builder, P: Sheet, r: RNG, x: number, y: number, n: number) {
  for (let k = n; k > 0; k -= SPINES) {
    const m = Math.min(k, SPINES),
      [u0, v0, u1, v1] = P.uv('spines' + r.i(0, 3)),
      q = (u1 - u0) / SPINES,
      i = r.i(0, SPINES - m),
      w = m * PITCH;
    b.use(M.paint(), '#241c18');
    b.box(x + w / 2, y, 0.12, w, 0.196, 0.12);
    b.use(P.m);
    b.pic(x + w / 2, y + 0.098, 0.1815, w, 0.196, u0 + q * i, v0, u0 + q * (i + m), v1);
    x += w;
  }
}
/** one section, 1.36 wide, its back at the origin, looking along +z */
function rack(b: Builder, x: number, z: number, yaw: number, id: ShelfId | null, seed: number, o: Rack = {}) {
  const P = paper(),
    r = rng(seed * 31 + 5),
    W = 1.36,
    D = 0.25,
    H = o.H ?? 1.72;
  b.push().t(x, 0, z).ry(yaw);
  b.use(M.wood(), WOOD);
  for (const s of [1, -1]) b.box(s * (W / 2 - 0.012), 0, D / 2, 0.024, H, D);
  b.box(0, 0, 0.007, W - 0.04, H, 0.014);
  b.box(0, 0, D / 2, W - 0.05, 0.08, D - 0.02);
  const faces = o.faces ?? [1.36, 1.06],
    backs = o.backs ?? [0.72, 0.4];
  for (const y of [...faces, ...backs]) b.box(0, y - 0.018, D / 2, W - 0.048, 0.018, D);
  b.box(0, H - 0.018, D / 2, W, 0.022, D + 0.02);
  /* a lip of brass on the two rows that matter */
  b.use(M.chrome(), '#b89a58');
  for (const y of faces) b.box(0, y - 0.018, D + 0.002, W - 0.05, 0.034, 0.004);
  /* every film once with its face to you, and between them the ones that only show their backs */
  const films = id ? onShelf(id) : [],
    half = Math.ceil(films.length / faces.length),
    CW = 0.158;
  faces.forEach((y, row) => {
    const here = films.slice(row * half, (row + 1) * half),
      gaps = here.map(() => 0).concat(0);
    /* `true` keeps a hand's width free at the end of its first row */
    let left = Math.floor((W - 0.07 - here.length * (CW + 0.014) - (id === 'true' && !row ? 0.05 : 0)) / PITCH);
    while (left > 2) {
      const n = Math.min(left > 8 ? r.i(3, 6) : left, left);
      gaps[r.i(0, gaps.length - 1)] += n;
      left -= n;
    }
    let x = -W / 2 + 0.035;
    gaps.forEach((n, i) => {
      if (n) backsOf(b, P, r, x, y, n);
      x += n * PITCH;
      const f = here[i];
      if (!f) return;
      b.push()
        .t(x + CW / 2 + 0.007, y, 0.125)
        .ry(r.r(-0.05, 0.05))
        .rx(-0.09);
      P.carton(b, f.id, 0, 0, 0, CW, 0.034, SPINE[f.id][0]);
      b.pop();
      x += CW + 0.014;
    });
  });
  for (const y of backs) for (const x of [-0.641, 0.005]) backsOf(b, P, r, x, y, SPINES);
  if (id === 'true') {
    /* and one that says nothing at all, pushed in at the end */
    b.push()
      .t(W / 2 - 0.04, faces[0], 0.135)
      .ry(0.1);
    b.use(M.matte(), '#ebe6d8');
    b.box(0, 0, 0, 0.032, 0.232, 0.15);
    b.pop();
  }
  if (o.shoes !== false) {
    /* what the bottom shelf was made for */
    for (let i = 0; i < 4; i++) {
      const h = r() < 0.5 ? 1 : 2;
      for (let k = 0; k < h; k++) {
        b.use(M.matte(), r.pick(['#8a6a48', '#6a5a4a', '#a88a5a', '#5a4a3a']));
        b.box(-0.48 + i * 0.32 + r.r(-0.02, 0.02), 0.08 + k * 0.105, 0.12 + r.r(-0.02, 0.02), 0.28, 0.1, 0.17);
        if (r() < 0.7) P.pic(b, 'size', -0.48 + i * 0.32, 0.13 + k * 0.105, 0.226, 0.17, 0.066);
      }
    }
  }
  if (id) {
    /* her sign, on two sticks */
    b.use(M.wood(), '#c89a62');
    for (const s of [1, -1]) b.box(s * 0.42, H, 0.1, 0.014, 0.2, 0.008);
    b.use(M.matte(), '#e8dfc8');
    b.box(0, H + 0.05, 0.108, 1.14, 0.206, 0.006);
    P.pic(b, 'sign ' + id, 0, H + 0.153, 0.1125, 1.13);
    if (P.has('back ' + id)) {
      b.push()
        .t(0, H + 0.153, 0.1035)
        .ry(PI);
      P.pic(b, 'back ' + id, 0, 0, 0, 1.13);
      b.pop();
    }
  }
  b.pop();
}
/** a shoe nobody bought */
function shoe(b: Builder, x: number, y: number, z: number, yaw: number, col: string, k = 1, heel = 0.02) {
  b.push()
    .t(x, y, z)
    .ry(yaw - PI / 2)
    .s(k);
  b.use(M.dark(), '#1c1512');
  b.prism(
    [
      [-0.13, 0],
      [-0.075, 0],
      [-0.07, heel * 0.8],
      [0.05, 0],
      [0.14, 0.004],
      [0.14, 0.016],
      [-0.13, heel + 0.012],
    ],
    -0.04,
    0.04,
  );
  b.use(M.shiny(), col);
  b.surf(
    8,
    7,
    (u, v) => {
      const a = u * PI,
        k2 = v,
        X = -0.128 + 0.266 * k2,
        top = k2 < 0.45 ? 0.092 - 0.03 * Math.sin(k2 * 7) : 0.092 * Math.pow(1 - (k2 - 0.45) / 0.56, 0.55) + 0.004,
        wd = 0.036 + 0.008 * Math.sin(k2 * PI),
        base = heel * (1 - k2) + 0.012;
      return [X, base + Math.sin(a) * top, Math.cos(a) * wd * (0.5 + 0.5 * Math.min(1, (1.02 - k2) * 9))];
    },
    {},
  );
  b.pop();
}
// ---- the room
function inside(w: World, b: Builder, S: Shop, L: THREE.Group, X: ReelObj) {
  const P = paper(),
    r = rng(1986);
  b.cast = false;
  /* carpet: where people have walked for forty-eight years, and dark squares where the shoe racks stood */
  worn(
    b,
    S,
    mat('carpet'),
    '#6e4436',
    (x, z) =>
      1 +
      0.62 * path(x, z, [-2.5, -0.2], [-1.9, -3.4], 0.7) +
      0.4 * path(x, z, [-1.9, -3.4], [-1.4, -7.4], 0.65) +
      0.3 * path(x, z, [-1.4, -7.6], [3, -7.4], 0.6) +
      0.25 * path(x, z, [2.5, -1.8], [2.8, -7.2], 0.6) +
      0.3 * path(x, z, [-2.2, -2], [2.6, -1.6], 0.5),
    0.34,
    (x, z) => ((Math.abs(x - 0.95) < 0.6 && z < -1.6 && z > -6.3) || (x > 2.2 && x < 3.2 && z < -6.6) ? '#553026' : '#7a4c3c'),
  );
  /* panels as high as a shoe shop needs, and over them the paint. It ran out in the last corner */
  b.use(mat('panel'), '#a8744a');
  for (const s of [1, -1]) b.box(s * (HW - 0.008), 0, -4.4, 0.016, 1.02, 8.6);
  b.box(0, 0, BZ + 0.008, HW * 2, 1.02, 0.016);
  b.use(M.wood(), '#7a4c2c');
  for (const s of [1, -1]) b.box(s * (HW - 0.014), 1.02, -4.4, 0.03, 0.035, 8.6);
  b.box(0, 1.02, BZ + 0.014, HW * 2, 0.035, 0.03);
  b.use(M.matte(), TEAL);
  b.box(-HW + 0.004, 1.05, -4.4, 0.008, 2.15, 8.7);
  b.box(HW - 0.004, 1.05, -3.7, 0.008, 2.15, 7.2);
  b.box(-1.05, 1.05, BZ + 0.004, 6, 2.15, 0.008);
  for (let i = 0; i < 11; i++) {
    const y = 1.05 + i * 0.195;
    b.box(HW - 0.004, y, -7.3 - r.r(0.05, 0.42), 0.008, 0.195, r.r(0.2, 0.7));
    b.box(1.95 + r.r(0.05, 0.3), y, BZ + 0.004, r.r(0.2, 0.6), 0.195, 0.008);
  }
  /* the walls of film */
  X.shelves = [];
  const put = (id: ShelfId, x: number, z: number, yaw: number, seed: number, o?: Rack) => {
    rack(b, x, z, yaw, id, seed, o);
    X.shelves.push({ id, p: S.at(x + Math.sin(yaw) * 0.3, 1.25, z + Math.cos(yaw) * 0.3) });
  };
  (['space', 'loud', 'bed', 'far'] as ShelfId[]).forEach((id, i) => put(id, HW - 0.02, -2.12 - i * 1.39, -PI / 2, i + 1));
  b.solid(HW - 0.14, 0, -4.2, 0.28, 1.72, 5.6, { nocam: true });
  (['kiss', 'leave', 'rain'] as ShelfId[]).forEach((id, i) => put(id, -1.46 + i * 1.39, BZ + 0.02, 0, i + 6));
  b.solid(-0.07, 0, BZ + 0.14, 4.2, 1.72, 0.28, { nocam: true });
  /* the low one in the middle, one can look over it */
  const low: Rack = { H: 1.26, faces: [0.92, 0.62], backs: [0.32], shoes: false };
  put('car', 0.94, -3.42, -PI / 2, 11, low);
  put('true', 0.94, -4.81, -PI / 2, 12, low);
  for (const z of [-3.42, -4.81]) rack(b, 0.96, z, PI / 2, null, 13 + z, { H: 1.26, faces: [], backs: [0.92, 0.62, 0.32] });
  b.solid(0.95, 0, -4.115, 0.52, 1.26, 2.78, { nocam: true });
  same(b, 1.09, 1.36, -4.115);
  pick(b);
  shoes(b, r);
  alcove(w, b, S, L, X);
  counter(w, b, S, L, X);
  corner(w, b, S, L, X);
  chairs(w, b, S);
  /* what is on the walls where there is no shelf */
  (['robot', 'truck', 'waving', 'squint'] as const).forEach((id, i) => {
    b.push()
      .t(HW - 0.012, 2.56, -1.75 - i * 1.42)
      .ry(-PI / 2);
    b.use(M.dark(), '#1c1816');
    b.box(0, -0.37, 0, 0.53, 0.74, 0.012);
    P.pic(b, 'big ' + id, 0, 0, 0.0135, 0.47);
    b.pop();
  });
  /* the paint ran out here, and the can has been standing on the shelf since */
  b.push()
    .t(1.98, 2.36, BZ + 0.012)
    .rz(-0.05);
  P.pic(b, 'week', 0, 0, 0.004, 0.52);
  b.pop();
  b.use(M.chrome(), '#a8aaa6');
  b.cyl(1.86, 1.72, BZ + 0.15, 0.085, 0.085, 0.19, 16);
  b.use(M.dark(), '#1a6a5c');
  b.cyl(1.86, 1.91, BZ + 0.15, 0.088, 0.088, 0.012, 16);
  b.box(1.9, 1.76, BZ + 0.232, 0.05, 0.15, 0.006, { r: 0.003 });
  b.box(1.83, 1.82, BZ + 0.233, 0.022, 0.09, 0.006, { r: 0.003 });
  b.use(M.wood(), '#c89a5a');
  b.push()
    .t(1.84, 1.93, BZ + 0.15)
    .ry(0.5);
  b.box(0.05, 0, 0, 0.16, 0.012, 0.03, { r: 0.005 });
  b.use(M.dark(), '#164a42');
  b.box(-0.08, 0, 0, 0.09, 0.014, 0.05, { r: 0.004 });
  b.pop();
  /* two loudspeakers. The left one hums */
  for (const s of [-1, 1]) {
    b.push()
      .t(s * (HW - 0.14), 2.52, s < 0 ? -2.15 : -7.75)
      .ry((-s * PI) / 2 - s * 0.35)
      .rx(0.16);
    b.use(M.wood(), '#5a3a24');
    b.box(0, 0, 0, 0.27, 0.42, 0.2);
    b.use(M.cloth(), '#2a2420');
    b.box(0, 0.02, 0.101, 0.24, 0.38, 0.006);
    b.pop();
  }
  X.hum = S.at(-HW + 0.2, 2.6, -2.15);
  lamps(b, S);
  S.mark('a', -1.4, -7.55, PI);
  S.mark('b', 2.95, -3.5, PI / 2);
  S.mark('c', -1.35, -4.55, -1.92);
  S.mark('work', 0.2, -3.6, PI / 2);
  S.mark('counter', -3.62, -3.75, PI / 2);
  S.mark('till', -1.95, -3.6, -PI / 2);
  S.mark('popcorn', -2.72, -1.75, -PI / 2);
  S.mark('suomi', -3.22, -7.9, PI);
}
/** on top of the middle shelf, for the side that has nothing but backs of boxes */
function same(b: Builder, x: number, y: number, z: number) {
  const P = paper();
  b.push()
    .t(x, y, z)
    .ry(PI / 2)
    .rx(-0.12);
  b.use(M.matte(), '#e8dfc8');
  b.box(0, -0.09, 0, 0.92, 0.18, 0.006);
  P.pic(b, 'same', 0, 0, 0.0045, 0.9);
  b.pop();
}
/** at the head of the middle shelf, where one sees it from the street: what Tina says this week */
function pick(b: Builder) {
  const P = paper();
  b.push().t(0.95, 0, -2.7);
  b.use(M.wood(), WOOD);
  b.box(0, 0, 0.012, 0.52, 1.26, 0.03);
  b.box(0, 0.62, 0.12, 0.5, 0.02, 0.22);
  b.push().t(0, 0.64, 0.13).rx(-0.12);
  P.carton(b, 'tina', 0, 0, 0, 0.34, 0.05, '#2a2420');
  b.pop();
  P.pic(b, 'pick', 0, 0.45, 0.029, 0.44);
  b.pop();
}
/** the corner that is still Lahti's */
function shoes(b: Builder, r: ReturnType<typeof rng>) {
  const P = paper();
  b.push()
    .t(HW - 0.02, 0, -8.02)
    .ry(-PI / 2);
  b.use(M.wood(), '#b08a5a');
  for (const [y, d] of [
    [0.5, 0.26],
    [0.86, 0.24],
    [1.22, 0.22],
  ]) {
    b.push()
      .t(0, y, d / 2)
      .rx(0.2);
    b.box(0, 0, 0, 1.16, 0.014, d);
    b.pop();
  }
  for (const s of [1, -1]) b.box(s * 0.59, 0, 0.13, 0.02, 1.5, 0.26);
  const col = ['#5a2a1a', '#1c1a1c', '#e8dcc4', '#8a2a24', '#3a4a6a', '#c8a040'];
  for (let i = 0; i < 11; i++) {
    if (i === 4) continue;
    const y = [0.5, 0.86, 1.22][i % 3];
    shoe(b, -0.44 + ((i * 0.29) % 0.95), y + 0.03, 0.12, r.r(-0.25, 0.25), col[i % 6], r.r(0.86, 1.02), i % 3 === 2 ? 0.055 : 0.02);
  }
  P.pic(b, 'shoes', 0, 1.62, 0.02, 0.46);
  b.pop();
  /* the enamel sign that came with the shop, and the thing one stood on */
  b.push().t(3.1, 2.3, BZ + 0.02);
  b.use(M.dark(), '#3a2e24');
  b.box(0, -0.2, 0, 0.98, 0.4, 0.014);
  P.pic(b, 'size', 0, 0, 0.009, 0.94, 0.37);
  b.pop();
  for (let i = 0; i < 9; i++) {
    b.use(M.matte(), r.pick(['#8a6a48', '#6a5a4a', '#a88a5a', '#5a4a3a', '#93754f']));
    const k = i % 3;
    b.box(2.55 + k * 0.33 + r.r(-0.02, 0.02), ((i / 3) | 0) * 0.112, BZ + 0.2 + r.r(-0.02, 0.03), 0.3, 0.108, 0.19);
    P.pic(b, 'size', 2.55 + k * 0.33, ((i / 3) | 0) * 0.112 + 0.055, BZ + 0.33, 0.17, 0.066);
  }
  b.solid(HW - 0.15, 0, -8.02, 0.3, 1.5, 1.2, { nocam: true });
  b.solid(2.9, 0, BZ + 0.2, 1.05, 0.4, 0.26, { nocam: true });
}
/** behind the beads: eight films, a stool, a thermos, a lamp */
function alcove(w: World, b: Builder, S: Shop, L: THREE.Group, X: ReelObj) {
  const P = paper(),
    z = -7.12;
  b.use(mat('panel'), '#8a5a38');
  b.box(-2.42, 0, (BZ + z) / 2, 0.07, S.H, z - BZ);
  for (const [x, W] of [
    [-3.9, 0.3],
    [-2.55, 0.3],
  ])
    b.box(x, 0, z, W, S.H, 0.07);
  b.box(-3.22, 2.12, z, 1.1, S.H - 2.12, 0.07);
  b.solid(-2.42, 0, (BZ + z) / 2, 0.08, S.H, z - BZ);
  for (const x of [-3.9, -2.55]) b.solid(x, 0, z, 0.3, S.H, 0.09);
  b.solid(-3.22, 2.12, z, 1.1, S.H - 2.12, 0.09, { nocam: true });
  b.use(M.wood(), '#6a4026');
  for (const x of [-3.72, -2.72]) b.box(x, 0, z, 0.06, 2.14, 0.11);
  b.box(-3.22, 2.1, z, 1.06, 0.07, 0.11);
  P.pic(b, 'beads', -3.22, 2.32, z + 0.04, 0.74);
  beads(w, S, L, -3.22, 2.1, z, 0.94);
  rack(b, -3.22, BZ + 0.02, 0, 'suomi', 9, { faces: [1.36, 1.06], backs: [0.72], shoes: false });
  b.solid(-3.22, 0, BZ + 0.14, 1.36, 1.72, 0.28, { nocam: true });
  X.shelves.push({ id: 'suomi', p: S.at(-3.22, 1.25, BZ + 0.3) });
  /* somebody sits here on Thursdays */
  I.stool(w, [-3.8, 0, -7.5, 0.4], 0.46);
  b.use(M.paint(), '#a8322a');
  b.cyl(-2.64, 0, -7.42, 0.05, 0.05, 0.24, 14);
  b.use(M.chrome(), '#d0d4d2');
  b.cyl(-2.64, 0.24, -7.42, 0.042, 0.046, 0.055, 14);
  b.use(M.cloth(), '#d8d0bc');
  b.box(-3.8, 0.472, -7.5, 0.24, 0.02, 0.2, { r: 0.008 });
}
/** the long counter along the left wall, and everything that stands on it */
function counter(w: World, b: Builder, S: Shop, L: THREE.Group, X: ReelObj) {
  const P = paper(),
    x = -2.86,
    z = -4.1,
    len = 2.6,
    Y = 1.0;
  b.use(mat('panel'), '#7a4c2e');
  b.box(x + 0.02, 0.06, z, 0.52, Y - 0.1, len - 0.04);
  b.use(M.dark(), '#1c1512');
  b.box(x + 0.0, 0, z, 0.5, 0.07, len - 0.08);
  b.use(mat(null, { rough: 0.35, key: 'formica' }), '#d0a24a');
  b.box(x, Y - 0.04, z, 0.64, 0.04, len, { r: 0.012 });
  b.use(M.chrome(), '#c8ccc8');
  b.box(x, Y - 0.034, z, 0.648, 0.022, len + 0.008);
  b.solid(x, 0, z, 0.64, Y, len, { nocam: true });
  /* its front: what it costs, and the two films she would like people to ask for */
  b.push()
    .t(x + 0.281, 0, z)
    .ry(PI / 2);
  P.pic(b, 'rules', 0.72, 0.62, 0.002, 0.5);
  P.pic(b, 'big silo', 0.12, 0.52, 0.002, 0.4);
  P.pic(b, 'big row', -0.38, 0.52, 0.002, 0.4);
  P.pic(b, 'big canoe', -0.88, 0.52, 0.002, 0.4);
  b.pop();
  X.till = till(w, S, b, L, x + 0.02, Y, -3.52, -PI / 2, '#5a4a3a', [P, 'flag']);
  X.snail = snail(w, S, P, L, x + 0.04, Y, -4.32, 0.5);
  X.tv = telly(w, S, b, x - 0.02, Y, -5.02, 1.12);
  S.light(-2.2, 1.35, -4.75, '#9ab4ff', 2.6, 3.4, { fl: 'tv', pri: 0.7 });
  /* what stands about: the box of cards, three pens, a jar for sinners, a ledger, a cup with a ring under it */
  b.push()
    .t(x + 0.12, Y, -3.02)
    .ry(PI / 2);
  b.use(M.wood(), '#a8743e');
  b.box(0, 0, 0, 0.3, 0.012, 0.2);
  b.box(0, 0, 0.095, 0.3, 0.09, 0.012);
  b.box(0, 0, -0.095, 0.3, 0.13, 0.012);
  for (const s of [1, -1]) b.box(s * 0.144, 0, 0, 0.012, 0.11, 0.2);
  const r = rng(5);
  for (let i = 0; i < 15; i++) {
    b.use(M.matte(), i % 5 ? '#f2ead2' : '#d8b45a');
    b.box((i % 3) * 0.01 - 0.01, 0.012, -0.08 + i * 0.0112, 0.25, 0.105 + r() * 0.012, 0.0022);
  }
  P.pic(b, 'cards', 0, 0.048, 0.1025, 0.2);
  b.pop();
  X.cards = S.at(x + 0.12, Y + 0.12, -3.02);
  b.use(M.paint(), '#c8d0c4');
  b.cyl(x - 0.18, Y, -3.05, 0.036, 0.034, 0.095, 12);
  for (const [i, c] of ['#b5261c', '#24406a', '#1c1c1c'].entries()) {
    b.use(M.paint(), c);
    b.bar(x - 0.18 + (i - 1) * 0.012, Y + 0.02, -3.05, x - 0.18 + (i - 1) * 0.036, Y + 0.17, -3.05 + (i % 2) * 0.03, 0.004, 5);
  }
  b.use(M.matte(), '#2f4a3a');
  b.box(x - 0.14, Y, -4.02, 0.24, 0.026, 0.32, { r: 0.004 });
  P.lay(b, 'due', x - 0.14, Y + 0.028, -4.02, 0.2, PI / 2 + 0.1);
  b.use(M.glass(), '#e8f0e8');
  b.cyl(x + 0.18, Y, -3.92, 0.045, 0.045, 0.11, 14);
  b.use(M.chrome(), '#c8a85a');
  for (let i = 0; i < 12; i++) b.cyl(x + 0.18 + r.r(-0.026, 0.026), Y + 0.004 + i * 0.003, -3.92 + r.r(-0.026, 0.026), 0.012, 0.012, 0.003, 8);
  b.push()
    .t(x + 0.2275, Y + 0.05, -3.92)
    .ry(PI / 2);
  P.pic(b, 'never', 0, 0, 0, 0.075);
  b.pop();
  /* what the snail asks for */
  b.push()
    .t(x + 0.26, Y, -4.13)
    .ry(PI / 2 - 0.12)
    .rx(-0.2);
  b.use(M.matte(), '#fffaf0');
  b.box(0, 0, -0.002, 0.18, 0.062, 0.002);
  P.pic(b, 'rewind', 0, 0.031, 0, 0.176);
  b.pop();
  /* and behind her: everything that has been brought back and not put away */
  b.use(M.wood(), '#6a4430');
  for (const y of [1.12, 1.44, 1.76, 2.08]) {
    b.box(-HW + 0.09, y, -4.1, 0.17, 0.02, 2.4);
    for (let i = 0; i < 4; i++) {
      if (y > 2 && i === 1) continue;
      b.push()
        .t(-HW + 0.1, y + 0.02, -5.02 + i * 0.61 + r.r(-0.03, 0.03))
        .ry(PI / 2);
      b.use(M.paint(), '#201a18');
      b.box(0, 0, 0, 0.52, 0.19, 0.12);
      P.pic(b, 'spines' + ((i + Math.round(y * 9)) % 4), 0, 0.095, 0.0615, 0.52, 0.19);
      b.pop();
      b.use(M.wood(), '#6a4430');
    }
  }
  b.use(M.wood(), '#6a4430');
  for (const s of [1, -1]) b.box(-HW + 0.09, 1.0, -4.1 + s * 1.2, 0.17, 1.3, 0.024);
  I.stool(w, [-3.72, 0, -5.0, 0], 0.62);
  I.deskphone(w, [-3.02, Y, -4.62, -PI / 2 + 0.3], '#c8b88a');
}
/** left of the door: the slot, its box, and the popcorn machine */
function corner(w: World, b: Builder, S: Shop, L: THREE.Group, X: ReelObj) {
  const P = paper(),
    r = rng(44);
  const lamp = S.light(-3.3, 1.5, -1.75, '#ffcf80', 5, 3.4, { pri: 0.8 });
  X.popcorn = popper(w, S, P, b, L, -3.66, -1.78, PI / 2, lamp);
  X.popcorn.on(S.lit);
  /* the tag on its handle: her father has never asked for it back */
  b.push()
    .t(-3.41, 0.99, -1.5)
    .ry(PI / 2 - 0.1);
  P.pic(b, 'tag', 0, 0, 0, 0.11);
  b.pop();
  X.loan = S.at(-3.4, 1.0, -1.5);
  /* returns: a wooden box that was made for boots, with a blanket so that nothing breaks */
  b.push().t(-3.62, 0, -0.42);
  b.use(M.wood(), '#9a6c42');
  b.box(0, 0, 0, 0.7, 0.03, 0.46);
  b.box(0, 0, 0.22, 0.7, 0.62, 0.022);
  b.box(0, 0, -0.22, 0.7, 0.5, 0.022);
  for (const s of [1, -1]) b.box(s * 0.34, 0, 0, 0.022, 0.56, 0.46);
  b.use(M.cloth(), '#7a5a6a');
  b.surf(8, 6, (u, v2) => [-0.32 + u * 0.64, 0.26 + 0.05 * Math.sin(u * 9) * Math.cos(v2 * 5), 0.2 - v2 * 0.4]);
  for (let i = 0; i < 5; i++) {
    b.push()
      .t(r.r(-0.2, 0.2), 0.3 + i * 0.012, r.r(-0.12, 0.12))
      .ry(r.r(-1, 1));
    b.use(M.dark(), i % 2 ? '#1c1a1c' : '#c8c0b0');
    b.box(0, 0, 0, 0.19, 0.03, 0.105);
    b.pop();
  }
  /* a case with a strap round it. It is thirty-five years late */
  b.push().t(0.19, 0.335, 0.03).ry(-0.34).rx(0.12);
  b.use(M.matte(), '#6a5a44');
  b.box(0, 0, 0, 0.25, 0.07, 0.25, { r: 0.006 });
  b.use(M.cloth(), '#3a2a1c');
  b.box(-0.085, -0.002, 0, 0.022, 0.075, 0.254);
  P.lay(b, 'lyric', 0.03, 0.0715, 0, 0.165, 0.05);
  b.pop();
  b.solid(0, 0, 0, 0.72, 0.6, 0.48, { nocam: true });
  b.push().t(0, 0.34, -0.234).ry(PI);
  P.pic(b, 'returns', 0, 0, 0, 0.42);
  b.pop();
  b.pop();
  X.returns = S.at(-3.62, 0.62, -0.62);
  const g = part(L, -3.55, 0.86, -0.12, (q) => {
    q.use(M.dark(), '#1c1a1c');
    q.box(0, 0, 0, 0.19, 0.03, 0.105);
    P.lay(q, 'case', 0, 0.031, 0, 0.1);
  });
  g.visible = false;
  let t = -1;
  X.drop = () => {
    if (t >= 0) return;
    t = 0;
    g.visible = true;
  };
  w.ups.push((dt) => {
    if (t < 0) return;
    t += dt;
    const k = Math.min(1, Math.max(0, t - 0.25) / 0.32);
    g.position.set(-3.55, 0.86 - 0.5 * k * k, -0.1 - 0.12 * Math.min(1, t / 0.25) - 0.15 * k);
    g.rotation.set(-0.5 * k, 0.6 * k, 0);
    if (t > 9) {
      t = -1;
      g.visible = false;
    }
  });
  /* the photograph */
  const ph = part(L, -HW + 0.02, 1.52, -6.0, (q) => {
    q.use(M.wood(), '#7a4a2a');
    q.box(0, -0.13, 0, 0.36, 0.26, 0.022);
    P.pic(q, 'photo', 0, 0, 0.0125, 0.31, 0.213);
    q.push().ry(PI);
    P.pic(q, 'photoback', 0, 0, 0.0125, 0.34, 0.24);
    q.pop();
  });
  X.photoAt = S.at(-HW + 0.1, 1.52, -6.0);
  X.photo = (how) => {
    ph.visible = how !== 'away';
    ph.rotation.set(0, how === 'wall' ? -PI / 2 : PI / 2, how === 'wall' ? 0.05 : 0);
  };
  X.photo('wall');
  b.use(M.dark(), '#1a1512');
  b.cyl(-HW + 0.012, 1.68, -6.0, 0.005, 0.005, 0.008, 6);
  I.clock(w, [-HW + 0.02, 2.3, -6.3, PI / 2], 3, 36, 0.17, '#c8a24a');
}
/** three chairs that never belonged to a video shop, a stool to put your foot on, the thing that measures it */
function chairs(w: World, b: Builder, S: Shop) {
  const z = -0.98;
  for (let i = 0; i < 3; i++) {
    const x = 1.72 + i * 0.6;
    b.push().t(x, 0, z).ry(PI);
    b.use(M.shiny(), '#c08a2a');
    b.box(0, 0.38, 0.02, 0.5, 0.09, 0.48, { r: 0.03 });
    b.push().t(0, 0.5, -0.24).rx(-0.18);
    b.box(0, 0, 0, 0.5, 0.36, 0.07, { r: 0.028 });
    b.pop();
    b.pop();
    const p = S.at(x, 0.012 + 0.03, z);
    w.mark('reel.seat' + (i + 1), p.x, p.z, S.yaw(PI), p.y);
  }
  b.use(M.chrome(), '#c8ccca');
  for (const i of [-1, 0, 1, 2]) {
    const x = 2.02 + i * 0.6;
    b.bar(x, 0, z - 0.2, x, 0.6, z - 0.22, 0.012, 6);
    b.bar(x, 0, z + 0.24, x, 0.6, z + 0.24, 0.012, 6);
    b.bar(x, 0.6, z - 0.24, x, 0.6, z + 0.27, 0.014, 6);
    b.bar(x, 0.36, z - 0.2, x, 0.36, z + 0.24, 0.012, 6);
  }
  /* a hand higher than it looks: whoever sits there must not be lifted on top of it */
  b.solid(2.32, 0, z, 1.9, 0.55, 0.5, { nocam: true });
  b.solid(2.32, 0, z + 0.28, 1.9, 0.9, 0.1, { nocam: true });
  /* the fitting stool: a seat with a slide in front of it */
  b.push().t(3.42, 0, -1.98).ry(-2.2);
  b.use(M.shiny(), '#8a2f24');
  b.box(0, 0.36, -0.16, 0.36, 0.06, 0.34, { r: 0.02 });
  b.use(M.dark(), '#2a2420');
  b.push().t(0, 0.2, 0.18).rx(0.75);
  b.box(0, 0, 0, 0.26, 0.012, 0.42);
  b.pop();
  b.use(M.chrome(), '#b8bcba');
  for (const s of [1, -1]) {
    b.bar(s * 0.15, 0, -0.3, s * 0.15, 0.36, -0.28, 0.011, 6);
    b.bar(s * 0.15, 0, -0.02, s * 0.15, 0.36, -0.04, 0.011, 6);
    b.bar(s * 0.12, 0, 0.32, s * 0.12, 0.1, 0.32, 0.011, 6);
  }
  b.solid(0, 0, -0.06, 0.36, 0.4, 0.6, { nocam: true });
  b.pop();
  b.push().t(2.7, 0.012, -1.72).ry(0.5);
  b.use(M.chrome(), '#a8acaa');
  b.box(0, 0, 0, 0.12, 0.008, 0.33);
  b.box(0, 0.008, -0.14, 0.13, 0.04, 0.02);
  b.box(0.05, 0.008, 0.03, 0.016, 0.02, 0.16);
  b.box(0, 0.008, 0.08, 0.11, 0.022, 0.014);
  b.use(M.dark(), '#1c1a18');
  for (let i = 0; i < 9; i++) b.box(-0.02, 0.0082, -0.1 + i * 0.026, i % 3 ? 0.03 : 0.05, 0.0008, 0.003);
  b.pop();
  /* a mirror for shoes: nothing above the knee has ever been seen in it */
  b.push()
    .t(-0.35, 0, -0.42)
    .ry(PI + 0.1);
  b.use(M.wood(), '#6a4026');
  b.push().t(0, 0.02, 0).rx(-0.35);
  b.box(0, 0, 0, 0.44, 0.42, 0.03);
  b.use(mat(null, { rough: 0.06, metal: 1, key: 'shoemirror' }), '#c8d0d0');
  b.pic(0, 0.21, 0.016, 0.38, 0.36);
  b.pop();
  b.pop();
}
/** lampshades made of popcorn tubs. The bulbs are one piece, so they go out together */
function lamps(b: Builder, S: Shop) {
  const at: [number, number, number][] = [
    [-2.75, 2.22, -3.75],
    [2.35, 2.42, -2.9],
    [0.0, 2.42, -6.7],
    [2.35, 2.42, -6.1],
  ];
  const bulb = (S.obj.bulb = glow('#ffdcae', 1.5));
  for (const [x, y, z] of at) {
    b.use(M.dark(), '#1c1816');
    b.bar(x, y + 0.24, z, x, S.H, z, 0.005, 4);
    b.cyl(x, y + 0.2, z, 0.03, 0.03, 0.06, 8);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * PI * 2,
        c = ((i + 1) / 14) * PI * 2,
        p = (q: number, R: number, Y: number): any => [x + Math.sin(q) * R, y + Y, z + Math.cos(q) * R];
      b.use(M.matte(), i % 2 ? '#f0e4c8' : '#b5342a');
      b.quad(p(a, 0.17, 0), p(c, 0.17, 0), p(c, 0.11, 0.24), p(a, 0.11, 0.24));
      b.quad(p(c, 0.168, 0), p(a, 0.168, 0), p(a, 0.108, 0.24), p(c, 0.108, 0.24));
    }
    b.use(bulb);
    b.sphere(x, y + 0.07, z, 0.045, 0.05, 0.045, 10, 8);
  }
  S.light(-2.5, 2.1, -3.7, '#ffcf98', 13, 6.4, { pri: 1.5, mesh: { material: bulb } as any });
  S.light(2.2, 2.3, -3.0, '#ffd2a0', 15, 7, { pri: 1.4 });
  S.light(0.3, 2.3, -6.6, '#ffc890', 15, 7, { pri: 1.3 });
  S.light(-3.22, 2.3, -7.8, '#ffc27a', 5, 2.6, { pri: 0.7 });
}
// ---- the street side: always there, so it is part of the town's own geometry
function outside(w: World, S: Shop, X: ReelObj) {
  const P = paper(),
    b = w.b,
    o = S.at(0, 0, 0),
    r = rng(6);
  const cast = b.cast;
  b.push().t(o.x, o.y, o.z).ry(S.yaw(0));
  b.cast = false;
  /* the board over the slot, with a flap that is worn where hands touch it */
  b.use(mat(null, { rough: 0.62, key: 'wpaint' }), '#c8a24a');
  b.box(-3.53, 0.55, 0.02, 0.62, 0.62, 0.05);
  b.box(-3.53, 0.55, -0.05, 0.62, 0.62, 0.03);
  b.use(M.chrome(), '#d8b868');
  b.box(-3.53, 0.8, 0.048, 0.3, 0.09, 0.012);
  b.use(M.dark(), '#100d0a');
  b.box(-3.53, 0.815, 0.0545, 0.24, 0.045, 0.002);
  P.pic(b, 'returns', -3.53, 1.03, 0.0465, 0.5);
  /* the floor of the window */
  b.use(M.wood(), '#8a5f3c');
  b.box(0.93, 0.51, -0.21, 5.86, 0.04, 0.36);
  const at = (id: string, x: number, y: number, z: number, W: number, yaw = 0) => {
    b.push().t(x, y, z).ry(yaw);
    b.use(M.paint(), '#e4d8bc');
    b.box(0, 0, 0, W, W * 1.5, 0.016);
    P.pic(b, 'big ' + id, 0, W * 0.75, 0.0095, W * 0.97);
    b.pop();
  };
  at('moose', -1.42, 0.55, -0.24, 0.62, 0.05);
  at('countess', 2.92, 0.55, -0.26, 0.5, -0.06);
  at('earl', 3.46, 0.55, -0.2, 0.42, -0.14);
  /* a tower of boxes, each a little less careful than the one below */
  const T = ['goose', 'casserole', 'skipper', 'umbrella', 'retired', 'comet', 'pony', 'butler', 'undertaker', 'robot'];
  let n = 0;
  for (let row = 0; row < 4; row++)
    for (let i = 0; i < 4 - row; i++) {
      const id = T[n++ % T.length];
      P.carton(b, id, 0.02 + (i - (3 - row) / 2) * 0.185 + r.r(-0.006, 0.006), 0.55 + row * 0.253, -0.2, 0.166, 0.05, SPINE[id][0], r.r(-0.08, 0.08));
    }
  /* a reel from the drive-in, and what has run off it */
  b.push().t(1.62, 0.86, -0.27).rx(-0.12);
  b.use(M.chrome(), '#b8bcc0');
  for (const s of [1, -1]) {
    hoop(b, 0, 0, s * 0.03, 0.3, 0.008, 28, 4);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * PI * 2;
      b.push().rz(a);
      b.box(0, 0.05, s * 0.03, 0.05, 0.25, 0.004);
      b.pop();
    }
    b.push()
      .t(0, 0, s * 0.03)
      .rx(PI / 2);
    b.cyl(0, -0.004, 0, 0.075, 0.075, 0.008, 16);
    b.pop();
  }
  b.use(M.dark(), '#2a1c18');
  b.push().rx(PI / 2);
  b.cyl(0, -0.026, 0, 0.2, 0.2, 0.052, 24);
  b.pop();
  b.pop();
  b.use(M.shiny(), '#3a221c');
  b.surf(46, 1, (u, v) => {
    const k = u * 7.5;
    return [
      1.86 + u * 0.85 + 0.09 * Math.sin(k * 1.9),
      0.565 + 0.12 * Math.max(0, Math.sin(k)) * (1 - u) + v * 0.035,
      -0.2 + 0.07 * Math.cos(k * 1.9),
    ];
  });
  shoe(b, 0.92, 0.55, -0.15, 0.5, '#8a2a24', 0.95, 0.05);
  shoe(b, 1.04, 0.55, -0.19, 0.8, '#8a2a24', 0.95, 0.05);
  P.pic(b, 'door', 2.32, 0.72, -0.1, 0.42);
  P.pic(b, 'today', -0.75, 0.72, -0.08, 0.46);
  b.pop();
  /* the hours are on the glass of the door; they go with it */
  const hr = part(S.door.h, 0.5, 1.72, 0.004, (q) => P.pic(q, 'open', 0, 0, 0, 0.34));
  hr.traverse((c) => (c.matrixAutoUpdate = true));
  S.mark('window', 1.2, 1.0, PI);
  S.mark('ladder', 0.95, 1.05, -PI / 2 - 0.4);
  S.mark('out', 1.9, 0.62, 0);
  /* half a film */
  const G = new THREE.Group();
  w.scene.add(G);
  G.position.copy(o);
  G.rotation.y = S.yaw(0);
  X.can = part(G, -1.98, 0.02, 0.16, (q) => {
    q.use(M.chrome(), '#8f9490');
    q.cyl(0, 0, 0, 0.135, 0.135, 0.03, 26);
    q.cyl(0, 0.03, 0, 0.138, 0.138, 0.008, 26);
    q.cyl(0, 0.038, 0, 0.05, 0.05, 0.003, 18);
    q.push().t(0, 0.0415, 0.03);
    P.lay(q, 'can', 0, 0, 0.03, 0.2, 0.16);
    q.pop();
  });
  X.can.visible = false;
  let propped = false;
  X.prop = (on) => {
    if (on === propped) return;
    propped = on;
    X.can.visible = on;
    if (on) {
      S.door.dir = 1;
      S.door.snap(1.3);
    } else S.door.close();
  };
  w.ups.push(() => {
    if (!propped || S.door.t) return;
    S.door.open(1.3);
  });
  /* the poster: on top of the set, where everybody looks anyhow */
  X.posterAt = X.tv.top.clone();
  X.posterAt.y += 0.2;
  const live = S.obj.live as THREE.Group,
    top = live.worldToLocal(X.tv.top.clone());
  const po = part(live, top.x, top.y, top.z, (q) => {
    q.push().rx(-0.16);
    q.use(mat(null, { map: missing(), rough: 0.9, key: 'missing' }));
    q.pic(0, 0.2, 0, 0.3, 0.4);
    q.pop();
  });
  po.rotation.y = 1.12;
  po.visible = false;
  X.poster = po;
  /* a ladder and a chair for Saturday */
  const la = part(G, 0.35, 0, 0.62, (q) => {
    q.use(M.wood(), '#c89a5a');
    for (const s of [1, -1]) {
      q.bar(s * 0.24, 0, 0.42, s * 0.17, 2.1, 0.0, 0.019, 4);
      q.bar(s * 0.24, 0, -0.42, s * 0.17, 2.1, -0.02, 0.016, 4);
    }
    for (let i = 1; i < 7; i++) q.box(0, i * 0.29, 0.42 - i * 0.058, 0.46 - i * 0.018, 0.022, 0.09);
    q.box(0, 2.1, 0, 0.4, 0.024, 0.16);
    q.use(M.paint(), '#e8e0c8');
    q.cyl(0.06, 2.124, 0, 0.05, 0.045, 0.1, 12);
  });
  la.traverse((c) => (c.castShadow = true));
  const p1 = S.at(0.35, 0, 0.62),
    c1 = w.phys.box(p1.x, p1.z, 0.5, 0.85, o.y, o.y + 2.1, 0) as any;
  X.ladder = (on) => {
    la.visible = on;
    c1.off = !on;
  };
  X.ladder(false);
  const ch = part(G, 1.9, 0, 0.62, (q) => {
    q.use(M.shiny(), '#c08a2a');
    q.box(0, 0.42, 0, 0.42, 0.05, 0.4, { r: 0.015 });
    q.push().t(0, 0.56, -0.2).rx(-0.16);
    q.box(0, 0, 0, 0.42, 0.28, 0.035, { r: 0.014 });
    q.pop();
    q.use(M.chrome(), '#c0c4c2');
    for (const s of [1, -1]) {
      q.bar(s * 0.2, 0, 0.22, s * 0.2, 0.42, -0.14, 0.011, 6);
      q.bar(s * 0.2, 0, -0.22, s * 0.2, 0.42, 0.16, 0.011, 6);
      q.bar(s * 0.2, 0.42, -0.16, s * 0.2, 0.86, -0.25, 0.011, 6);
    }
  });
  la.updateMatrixWorld();
  ch.traverse((c) => (c.castShadow = true));
  const p2 = S.at(1.9, 0, 0.62),
    c2 = w.phys.box(p2.x, p2.z, 0.42, 0.42, o.y, o.y + 0.46, 0, { nocam: true }) as any;
  X.chair = (on) => {
    ch.visible = on;
    c2.off = !on;
  };
  X.chair(false);
  b.cast = cast;
}
