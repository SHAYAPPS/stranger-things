// Sound Barn: records, tapes, hi-fi, and an owner with opinions. It was a feed store until 1974, which is why the walls are barn boards and there is a cow.
// What people can do in here is in a/soundbarn-life.ts, the records are in a/records.ts.
import * as THREE from 'three';
import type { LightDef, World } from '../../core/world';
import type { Builder } from '../../gfx/builder';
import { glow, mat } from '../../gfx/materials';
import { E } from '../../core/engine';
import { A, type Loop } from '../../core/audio';
import type { Tune } from '../../core/music/player';
import { damp, PI, rng, TAU } from '../../core/util';
import { shell, type Lot, type Shop, type When } from './shell';
import {
  alive,
  Builder as B2,
  dressed,
  Ease,
  hour,
  lights,
  lum,
  M,
  meshOf,
  mug,
  part,
  S_,
  shade,
  snd,
  till,
  today,
  whileIn,
  type Day3,
  type Seat,
  type Till,
} from './a/parts';
import { barnArt, BINS, BLANKS, guitarTag, windowCard } from './a/soundbarn-art';
import { photograph } from './a/photo';
export { soundbarnLife } from './a/soundbarn-life';
export { BLANKS } from './a/soundbarn-art';
/** what w.obj.soundbarn.obj holds. Points are in world coordinates */
export interface BarnObj {
  /** twenty bins: 0 to 7 along the wall, 8 to 13 the first island, 14 to 19 the second. `out` is the way you stand to look into it */
  bins: { p: THREE.Vector3; yaw: number; name: string }[];
  /** the turntable on the counter, whose record ended a while ago. `lift(true)` takes the needle off */
  deck: { p: THREE.Vector3; up: boolean; lift(up: boolean): void };
  /** the listening booth. `quiet` is on while somebody sits in it with the door shut */
  booth: {
    p: THREE.Vector3;
    seat: Seat;
    door: Ease;
    panel: THREE.Vector3;
    shut(on: boolean): void;
    now: string | null;
    play(id: string): Loop;
    stop(): void;
    /** the words that are being sung now. '' between two lines */
    line(): string;
  };
  /** the needles of the amplifier: 0 to 1, left and right */
  vu: { l: number; r: number };
  guitar: { p: THREE.Vector3; asked: number; ask(): number };
  cow: { p: THREE.Vector3; ear: THREE.Vector3 };
  /** three kinds of blank tape on the counter: C-60, C-90, chrome. `take(i)` lifts one off the pile and gives you the mesh */
  blanks: { p: THREE.Vector3; at: THREE.Vector3[]; take(i: number): THREE.Object3D; sold(i: number, out: boolean): void };
  flyer: THREE.Vector3;
  local: THREE.Vector3;
  notKey: THREE.Vector3;
  tapes: THREE.Vector3;
  demo: THREE.Vector3;
  rules: THREE.Vector3;
  shame: THREE.Vector3;
  /** a crate of polka records, for whoever needs a crate */
  crate: { p: THREE.Vector3; o: THREE.Object3D; take(): void };
  till: Till;
  lamps: { bins: LightDef; counter: LightDef; door: LightDef; booth: LightDef; guitar: LightDef; window: LightDef };
  posters: { window: { p: THREE.Vector3; yaw: number }; inside: { p: THREE.Vector3; yaw: number } };
  seats: Seat[];
  shots: Record<string, [THREE.Vector3, THREE.Vector3]>;
  dress(d: Day3): void;
}
const ORANGE = '#c8682c',
  BROWN = '#5a3a22',
  CREAM = '#e8dcc0',
  BARN = '#c8a888';
/* counter, booth */
const TOP = 1.0,
  CZ = -6.65,
  BX0 = -4.2,
  BX1 = -2.25,
  BZ = -6.78;
export function soundbarn(w: World, l: Lot, v: When) {
  const lit = v !== 'final',
    dark = v !== 'day' && v !== 'dusk',
    art = barnArt(),
    G = () => glow('#fff', 1, { vc: true }),
    L = { bins: G(), counter: G(), door: G(), booth: G(), guitar: G(), window: G() },
    lamps = {} as BarnObj['lamps'],
    at = {} as Record<string, THREE.Vector3>,
    bins: BarnObj['bins'] = [],
    seats: Seat[] = [];
  const S = shell(
    w,
    l,
    {
      id: 'soundbarn',
      name: 'Sound Barn',
      sub: 'records. tapes. hi-fi',
      w: 9,
      d: 9,
      bg: '#d9782a',
      fg: '#1c1712',
      neon: ['Tapes', '#58c8ff'],
      brick: '#c8a890',
      door: 3.0,
      lit,
      dark,
      open: lit,
      amb: 'records',
      surf: 'carpet',
      floor: mat('carpet'),
      floorCol: '#b8683a',
      wallCol: '#d8c49c',
      ceilCol: '#6a5238',
      exposure: 1.12,
      see: 12,
    },
    (b, c) => {
      b.cast = false;
      room(b, c);
      racks(b, c);
      tapes(b, c);
      counter(b, c);
      behind(b, c);
      booth(b, c);
      front(b, c);
      lamps.bins = c.light(-1.0, 2.3, -4.2, '#ffd4a0', 19, 7.5, { pri: 1.4 });
      lamps.counter = c.light(2.5, 2.25, -6.3, '#ffc98a', 14, 6.5, { pri: 1.4 });
      lamps.door = c.light(2.3, 2.4, -2.6, '#ffd8ac', 13, 6.5, { pri: 1.2 });
      lamps.booth = c.light(-3.2, 2.05, -7.6, '#ffb060', 5.5, 3.4, { pri: 1.2 });
      lamps.guitar = c.light(2.5, 1.75, -8.05, '#ffb870', 4, 3, { pri: 1 });
      lamps.window = c.light(-2.6, 1.75, -1.3, '#8cc8ff', 5, 4.6, { pri: 0.9 });
      c.mark('counter', 2.55, -7.5, 0);
      c.mark('till', 2.55, -5.72, PI);
      c.mark('a', 1.05, -4.15, -PI / 2);
      c.mark('b', -1.05, -4.6, -PI / 2);
      c.mark('c', 3.25, -3.3, PI / 2);
      c.mark('work', -1.05, -3.2, PI / 2);
      c.mark('shame', -1.1, -7.75, PI);
      c.mark('booth', -2.75, -6.2, PI);
      c.mark('window', -1.2, 1.0, PI);
      seats.forEach((q, i) => w.mark('soundbarn.seat' + (i + 1), q.p.x, q.p.z, q.yaw, q.p.y));
    },
  );
  function seat(c: Shop, x: number, z: number, yaw: number, y: number, ox: number, oz: number) {
    seats.push({ p: c.at(x, 0.012 + y, z), yaw: c.yaw(yaw), off: c.at(ox, 0.012, oz) });
  }

  // ---------- boards that have smelled of oats since 1911
  function room(b: Builder, c: Shop) {
    const bo = mat('board', { rough: 0.85, bump: 0.8 });
    b.use(bo, BARN);
    b.box(-4.235, 0, -4.5, 0.03, 2.5, 8.6);
    b.box(-0.0, 0, -8.735, 8.5, 2.5, 0.03);
    b.box(4.235, 0, -6.9, 0.03, 2.5, 3.7);
    b.use(M.wood(), '#7a5230');
    b.box(-4.22, 2.5, -4.5, 0.05, 0.1, 8.6);
    b.box(0, 2.5, -8.72, 8.5, 0.1, 0.05);
    b.box(4.22, 2.5, -6.9, 0.05, 0.1, 3.7);
    /* rafters, and what hangs from them */
    b.use(mat('wood', { rough: 0.6 }), '#6a4a2e');
    for (const z of [-2.1, -4.3, -6.5]) b.box(0, c.H - 0.26, z, 8.5, 0.24, 0.2, { r: 0.02 });
    b.box(0.0, c.H - 0.24, -4.4, 0.18, 0.2, 8.4, { r: 0.02 });
    b.use(M.paint(), '#c8a030');
    /* the weathervane: a rooster that has seen a clef */
    b.push().t(-2.9, 2.62, -2.1);
    b.bar(0, 0.34, 0, 0, -0.42, 0, 0.009, 6);
    b.bar(-0.42, -0.2, 0, 0.42, -0.2, 0, 0.008, 6);
    b.prism(
      [
        [0.42, -0.2],
        [0.34, -0.15],
        [0.34, -0.25],
      ],
      -0.006,
      0.006,
    );
    b.tube(
      [
        [0.05, -0.02, 0],
        [0.12, 0.06, 0],
        [0.02, 0.13, 0],
        [-0.12, 0.03, 0],
        [-0.03, -0.12, 0],
        [0.1, -0.06, 0],
        [0.02, 0.24, 0],
        [0.07, 0.32, 0],
        [0.0, 0.3, 0],
        [-0.02, -0.3, 0],
        [-0.08, -0.34, 0],
      ],
      0.013,
      6,
    );
    b.pop();
    /* barn lamps, green outside, white in */
    for (const [x, z, k] of [
      [-2.2, -4.2, 0],
      [0.05, -4.2, 0],
      [-3.4, -4.2, 0],
      [2.1, -2.5, 2],
      [1.6, -6.4, 1],
      [3.3, -6.4, 1],
    ])
      lamp(b, x, 2.3, z, [L.bins, L.counter, L.door][k], c.H);
    /* the path from the door to the counter, to the first bins, to the booth */
    const worn = (x: number, z: number, W: number, D: number, t = 0) => shade(b, x, z, W, D, { c: '#4a2c18', k: 0.3, edge: 0.3, turn: t, y: 0.0145 });
    worn(2.7, -2.6, 0.6, 3.6, 0.08);
    worn(2.2, -5.7, 2.4, 0.4);
    worn(-1.05, -4.2, 0.4, 3.2);
    worn(-3.2, -4.2, 0.35, 3.4);
    b.use(M.dull(), '#2c2420');
    b.box(3.0, 0.012, -0.72, 1.05, 0.012, 0.68, { r: 0.004 });
    /* a round rug that somebody's grandmother gave up on */
    for (const [r, k, y] of [
      [0.98, '#7a2c1c', 0],
      [0.82, '#d8a040', 0.0012],
      [0.66, '#2f5a5a', 0.0024],
      [0.48, '#d8c8a0', 0.0036],
      [0.3, '#7a2c1c', 0.0048],
    ] as [number, string, number][]) {
      b.use(M.cloth(), k);
      b.cyl(1.95, 0.0165 + y, -3.65, r, r, 0.003, 36);
    }
  }
  function lamp(b: Builder, x: number, y: number, z: number, g: THREE.Material, H: number) {
    b.use(M.dull(), '#1c1a18');
    b.bar(x, y + 0.2, z, x, H, z, 0.006, 4);
    b.use(M.paint(), '#2c5a48');
    b.lathe(
      x,
      y,
      z,
      [
        [0.198, 0.007],
        [0.21, 0],
        [0.205, 0.015],
        [0.1, 0.075],
        [0.055, 0.1],
        [0.05, 0.19],
        [0.001, 0.21],
      ],
      20,
    );
    lum(b, g, '#fff0d8', 1.35);
    b.surf(20, 2, (u, q) => [x + Math.sin(u * TAU) * (0.2 - 0.12 * q), y + 0.006 + 0.07 * q, z + Math.cos(u * TAU) * (0.2 - 0.12 * q)], {
      flip: true,
      shade: (_, q) => 0.55 + 0.5 * q,
    });
    lum(b, g, '#fff2dc', 3);
    b.sphere(x, y + 0.045, z, 0.036, 0.042, 0.036, 10, 7);
  }

  // ---------- bins: a box on legs, records on edge, a card that says what she thinks of them
  function bin(b: Builder, i: number, W: number) {
    /* origin: the middle of the front edge at the floor; you stand at +z */
    const r = rng(i * 17 + 3),
      n = 17,
      D = 0.44;
    /* the pile: thin sleeves leaning back, a few of them standing proud */
    for (let k = 0; k < n; k++) {
      const z = -0.045 - (k / n) * (D - 0.1),
        up = r() < 0.12 ? 0.045 : 0,
        c = r.pick(['#e8dcc0', '#c8482c', '#2f5a6a', '#1c1c20', '#d8a040', '#6a4a6a', '#5a6a3a', '#c8c4b8', '#8c4a2a']);
      b.use(M.dull(), c);
      b.push()
        .t(r.r(-0.012, 0.012), 0.62 + up + r.r(0, 0.012), z)
        .rx(-0.13 - r.r(0, 0.05));
      b.box(0, 0, 0, W - 0.07, 0.31, 0.009);
      b.pop();
    }
    /* the one you see */
    b.push().t(0, 0.625, -0.03).rx(-0.13);
    b.use(M.dull(), '#2a2420');
    b.box(0, 0, -0.004, 0.315, 0.315, 0.005);
    art.pic(b, 'r' + ((i * 7 + 2) % 30), 0, 0.158, 0.0005, 0.31);
    b.pop();
    /* the card behind it */
    b.push()
      .t(r.r(-0.05, 0.05), 0.9, -0.2 - r.r(0, 0.08))
      .rx(-0.12)
      .rz(r.r(-0.04, 0.04));
    b.use(M.dull(), '#d8ccb0');
    b.box(0, 0, -0.003, 0.3, 0.17, 0.004);
    art.pic(b, 'bin' + i, 0, 0.115, 0.0005, 0.29);
    b.pop();
  }
  function box(b: Builder, W: number, D: number, n: number) {
    /* the furniture round n bins side by side; origin like a bin, in the middle */
    b.use(M.wood(), '#a8744a');
    b.box(0, 0.5, -D / 2, W, 0.03, D);
    b.box(0, 0.5, 0.0, W, 0.24, 0.024, { r: 0.006 });
    b.box(0, 0.5, -D, W, 0.44, 0.024, { r: 0.006 });
    for (let i = 0; i <= n; i++) b.box(-W / 2 + 0.012 + ((W - 0.024) * i) / n, 0.5, -D / 2, 0.024, 0.28, D);
    b.use(M.wood(), BROWN);
    b.box(0, 0.012, -D / 2 - 0.02, W - 0.1, 0.49, D - 0.12);
    b.use(M.dull(), '#1c1612');
    b.box(0, 0.012, -D / 2, W - 0.06, 0.06, D - 0.06);
  }
  function racks(b: Builder, c: Shop) {
    const one = (i: number, x: number, z: number, yaw: number, W: number) => {
      b.push().t(x, 0, z).ry(yaw);
      bin(b, i, W);
      b.pop();
      const s = Math.sin(yaw),
        k = Math.cos(yaw);
      bins[i] = { p: c.at(x - s * 0.2, 0.95, z - k * 0.2), yaw: c.yaw(yaw + PI), name: BINS[i] };
    };
    /* along the wall: eight */
    const W = 0.52;
    b.push()
      .t(-3.72, 0, -4.15)
      .ry(PI / 2);
    box(b, W * 8, 0.48, 8);
    b.pop();
    b.solid(-3.96, 0, -4.15, 0.5, 0.94, W * 8, { nocam: true });
    shade(b, -3.96, -4.15, 0.5, W * 8, { k: 0.5 });
    for (let i = 0; i < 8; i++) one(i, -3.72, -4.15 + (3.5 - i) * W, PI / 2, W);
    /* two islands, back to back, six bins each */
    for (const [n, x] of [
      [8, -2.18],
      [14, 0.03],
    ]) {
      for (const s of [1, -1]) {
        b.push()
          .t(x + s * 0.47, 0, -4.15)
          .ry((s * PI) / 2);
        box(b, 0.86 * 3, 0.47, 3);
        b.pop();
        for (let i = 0; i < 3; i++) one(n + (s > 0 ? 0 : 3) + i, x + s * 0.47, -4.15 + (1 - i) * 0.86 * s, (s * PI) / 2, 0.6);
        /* the spaces between: singles, on edge */
        const r = rng(n + s);
        for (let i = 0; i < 2; i++) {
          void i;
          for (let k = 0; k < 9; k++) {
            b.use(M.dull(), r.pick(['#e8dcc0', '#c8482c', '#2f5a6a', '#d8a040', '#8c4a2a']));
            b.push()
              .t(x + s * (0.4 - k * 0.032), 0.53, -4.15 + (i - 0.5) * 0.86)
              .ry((s * PI) / 2)
              .rx(-0.12);
            b.box(0, 0, 0, 0.19, 0.18, 0.007);
            b.pop();
          }
        }
      }
      b.solid(x, 0, -4.15, 0.96, 0.94, 2.6, { nocam: true });
      shade(b, x, -4.15, 0.94, 2.6, { k: 0.5 });
      /* a board at the end of each island */
      b.use(M.wood(), BROWN);
      for (const s of [1, -1]) b.box(x, 0.012, -4.15 + s * 1.3, 0.96, 0.96, 0.03, { r: 0.006 });
      art.pic(b, n === 8 ? 'p3' : 'p4', x, 0.52, -4.15 + 1.317, 0.56);
    }
    /* posters over the wall bins */
    for (const [k, z] of [
      ['p0', -2.6],
      ['p2', -3.65],
      ['p5', -4.75],
    ] as [string, number][])
      b
        .push()
        .t(-4.215, 1.72, z)
        .ry(PI / 2)
        .rz(z === -3.65 ? 0.02 : 0) && (art.pic(b, k, 0, 0, 0, 0.78), b.pop());
    b.push()
      .t(-4.21, 1.62, -5.85)
      .ry(PI / 2);
    b.use(M.dull(), '#d8ccb0');
    b.box(0, -0.31, -0.004, 0.86, 0.62, 0.006);
    art.pic(b, 'rules', 0, 0, 0.0005, 0.84);
    b.pop();
    at.rules = c.at(-4.1, 1.6, -5.85);
    /* a spinner of 8-tracks nobody wants */
    b.push().t(1.98, 0, -3.65);
    b.use(M.chrome(), '#a8a49a');
    b.lathe(
      0,
      0.03,
      0,
      [
        [0.2, 0],
        [0.19, 0.02],
        [0.03, 0.04],
        [0.02, 0.06],
        [0.02, 1.42],
        [0.001, 1.43],
      ],
      16,
    );
    const r = rng(8);
    for (let k = 0; k < 6; k++) {
      b.use(M.chrome(), '#a8a49a');
      b.lathe(
        0,
        0.24 + k * 0.19,
        0,
        [
          [0.19, 0],
          [0.196, 0.004],
          [0.19, 0.008],
        ],
        18,
      );
      for (let i = 0; i < 8; i++) {
        if (r() < 0.16) continue;
        const a = (i / 8) * TAU + k * 0.1;
        b.push()
          .ry(a)
          .t(0, 0.25 + k * 0.19, 0.17);
        b.use(M.gloss(), r.pick(['#e8dcc0', '#c8482c', '#2c2c30', '#d8a040', '#4a7a78', '#7a4a6a']));
        b.box(0, 0, 0, 0.1, 0.135, 0.026, { r: 0.004 });
        b.col('#1c1a18');
        b.box(0, 0.012, 0.0135, 0.076, 0.03, 0.001);
        b.pop();
      }
    }
    art.pic(b, 'eight', 0, 1.53, 0.0, 0.3);
    b.push().ry(PI);
    art.pic(b, 'eight', 0, 1.53, 0.0, 0.3);
    b.pop();
    b.pop();
    const p = c.at(1.98, 0, -3.65);
    b.phys!.cyl(p.x, p.z, 0.22, p.y, p.y + 1.4, { nocam: true });
    shade(b, 1.98, -3.65, 0.2, 0.2, { k: 0.5 });
  }

  // ---------- tapes: behind glass, because of what happened in 1983
  function tapes(b: Builder, c: Shop) {
    const X = 4.235,
      Z = -3.45,
      W = 3.3,
      H = 2.12;
    b.push()
      .t(X, 0, Z)
      .ry(-PI / 2);
    b.use(M.wood(), '#7a5230');
    b.box(0, 0.0, 0.16, W, 0.42, 0.32);
    b.box(0, H - 0.09, 0.16, W, 0.09, 0.32);
    b.box(0, 0.4, 0.01, W, H - 0.45, 0.02);
    for (const x of [-W / 2 + 0.02, 0, W / 2 - 0.02]) b.box(x, 0.4, 0.16, 0.04, H - 0.45, 0.32);
    for (const s of [-1, 1])
      for (let k = 0; k < 11; k++) {
        const y = 0.44 + k * 0.146;
        b.use(M.wood(), '#8a6240');
        b.box((s * W) / 4, y - 0.012, 0.13, W / 2 - 0.05, 0.012, 0.13);
        const u = art.cells.spines.u,
          half = (u[2] - u[0]) * 0.96,
          o = ((k * 0.37 + (s > 0 ? 0.13 : 0)) % 1) * 0.04;
        b.use(art.mat, k % 4 === 2 ? '#e8d8c8' : '#ffffff');
        b.pic((s * W) / 4, y + 0.056, 0.172, W / 2 - 0.09, 0.108, u[0] + o * (u[2] - u[0]), u[1], u[0] + o * (u[2] - u[0]) + half, u[3]);
        b.use(M.dull(), '#1a1410');
        b.box((s * W) / 4, y, 0.12, W / 2 - 0.09, 0.109, 0.1);
      }
    lum(b, L.door, '#ffe8c4', 1.3);
    b.box(0, H - 0.108, 0.25, W - 0.2, 0.014, 0.03);
    b.use(M.glass(), '#4c5654');
    for (const s of [-1, 1]) b.pic((s * W) / 4, 0.4 + (H - 0.5) / 2, 0.312, W / 2 - 0.05, H - 0.5);
    b.use(M.brass(), '#c8a050');
    b.box(-0.045, 1.1, 0.318, 0.035, 0.07, 0.014, { r: 0.004 });
    b.use(M.dull(), '#111');
    b.box(-0.045, 1.125, 0.3255, 0.006, 0.02, 0.001);
    b.push().t(0.42, 1.02, 0.322).rz(-0.03);
    art.pic(b, 'locked', 0, 0, 0, 0.34);
    b.pop();
    b.pop();
    b.solid(X - 0.16, 0, Z, 0.34, H, W);
    shade(b, X - 0.16, Z, 0.32, W, { k: 0.5 });
    at.tapes = c.at(X - 0.34, 1.15, Z);
    /* the key that is not the key */
    b.push()
      .t(4.21, 1.55, -5.42)
      .ry(-PI / 2);
    b.use(M.dull(), '#2a2420');
    b.bar(0, 0, 0, 0, 0.012, 0.04, 0.004, 5);
    b.use(M.brass(), '#c8a050');
    b.push().t(0, -0.032, 0.03);
    b.tube(
      [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => [Math.sin((i / 8) * TAU) * 0.018, Math.cos((i / 8) * TAU) * 0.018 + 0.016, 0]),
      0.0035,
      5,
    );
    b.bar(0, -0.002, 0, 0, -0.06, 0, 0.0032, 5);
    b.box(0.007, -0.058, 0, 0.012, 0.008, 0.004);
    b.box(0.006, -0.042, 0, 0.01, 0.006, 0.004);
    b.pop();
    b.use(M.dull(), '#d8ccb0');
    b.box(0, -0.2, 0.002, 0.2, 0.076, 0.004);
    art.pic(b, 'notkey', 0, -0.162, 0.0045, 0.19);
    b.pop();
    at.notKey = c.at(4.1, 1.5, -5.42);
  }

  // ---------- where she stands
  function counter(b: Builder, c: Shop) {
    const x0 = 0.92,
      x1 = 4.24,
      m = (x0 + x1) / 2,
      W = x1 - x0;
    /* boards, an orange carpet somebody had left over, steel edge */
    b.use(mat('board', { rough: 0.85, bump: 0.8 }), '#b88a60');
    b.box(m, 0.09, CZ, W, TOP - 0.13, 0.54);
    b.use(M.cloth(), ORANGE);
    b.box(m, 0.16, CZ + 0.275, W - 0.12, 0.62, 0.02, { r: 0.008 });
    b.use(M.dull(), '#1c1612');
    b.box(m, 0, CZ - 0.02, W - 0.04, 0.09, 0.48);
    b.use(M.wood(), '#9a6a3c');
    b.box(m, TOP - 0.04, CZ, W + 0.06, 0.04, 0.66, { r: 0.012 });
    b.solid(m, 0, CZ, W, TOP, 0.64, { nocam: true });
    shade(b, m, CZ + 0.28, W, 0.16, { k: 0.5 });
    /* half a stable door, for a person of one meter sixty */
    b.use(mat('board', { rough: 0.85, bump: 0.8 }), '#a8784c');
    b.box(0.56, 0.1, CZ, 0.66, 0.78, 0.04);
    b.use(M.wood(), '#7a5230');
    for (const y of [0.16, 0.76]) b.box(0.56, y, CZ + 0.026, 0.66, 0.07, 0.014);
    b.push()
      .t(0.56, 0.5, CZ + 0.027)
      .rz(0.66);
    b.box(0, -0.035, 0, 0.72, 0.07, 0.012);
    b.pop();
    b.box(0.2, 0, CZ, 0.07, 1.05, 0.09);
    /* the turntable: a record that finished some time ago */
    const dx = 1.36;
    b.use(M.wood(), '#6a4428');
    b.box(dx, TOP, CZ, 0.46, 0.1, 0.38, { r: 0.012 });
    b.use(M.chrome(), '#c4c0b4');
    b.box(dx, TOP + 0.1, CZ, 0.45, 0.006, 0.37);
    b.use(M.dull(), '#1a1816');
    b.cyl(dx - 0.05, TOP + 0.106, CZ, 0.152, 0.152, 0.02, 30);
    b.use(M.chrome(), '#b0aca0');
    b.cyl(dx + 0.17, TOP + 0.106, CZ - 0.12, 0.024, 0.02, 0.045, 12);
    b.cyl(dx + 0.17, TOP + 0.106, CZ + 0.14, 0.014, 0.014, 0.014, 10);
    at.deck = c.at(dx - 0.05, TOP + 0.126, CZ);
    at.arm = c.at(dx + 0.17, TOP + 0.155, CZ - 0.12);
    /* flyers, held down by something heavy from the feed-store days */
    b.use(M.dull(), '#f8a83c');
    b.push()
      .t(1.92, TOP, CZ + 0.1)
      .ry(0.12);
    b.box(0, 0, 0, 0.15, 0.012, 0.215);
    b.pop();
    art.flat(b, 'flyer', 1.92, TOP + 0.0128, CZ + 0.1, 0.15, 0.12);
    b.use(M.paint(), '#3a3632');
    b.lathe(
      1.95,
      TOP + 0.012,
      CZ - 0.02,
      [
        [0.032, 0],
        [0.036, 0.004],
        [0.036, 0.03],
        [0.018, 0.036],
        [0.012, 0.052],
        [0.018, 0.062],
        [0.001, 0.066],
      ],
      14,
    );
    at.flyer = c.at(1.92, TOP + 0.05, CZ + 0.1);
    /* the shoebox: LOCAL */
    b.push()
      .t(3.12, TOP, CZ + 0.04)
      .ry(-0.1);
    b.use(M.dull(), '#c8a878');
    b.box(0, 0, 0, 0.34, 0.012, 0.19);
    for (const s of [1, -1]) (b.box(0, 0, s * 0.093, 0.34, 0.09, 0.006), b.box(s * 0.168, 0, 0, 0.006, 0.09, 0.19));
    const r = rng(12);
    for (let i = 0; i < 17; i++) {
      b.use(M.gloss(), r.pick(['#e8e4d8', '#2a2a2e', '#e8e4d8', '#c8482c', '#4a6a78']));
      b.push()
        .t(-0.145 + i * 0.018, 0.012, r.r(-0.02, 0.02))
        .rz(r.r(-0.1, 0.1));
      b.box(0, 0, 0, 0.013, 0.068, 0.106);
      b.pop();
    }
    b.push().t(0, 0.048, 0.0968);
    art.pic(b, 'local', 0, 0, 0, 0.21);
    b.pop();
    b.pop();
    at.local = c.at(3.12, TOP + 0.08, CZ + 0.04);
    /* the register, stickers all over it */
    const X = 3.86,
      Z = CZ - 0.02;
    b.use(M.paint(), '#c8c0a8');
    b.box(X, TOP, Z, 0.42, 0.09, 0.4, { r: 0.008 });
    b.box(X, TOP + 0.09, Z, 0.42, 0.1, 0.4, { r: 0.02 });
    b.push()
      .t(X, TOP + 0.18, Z - 0.06)
      .rx(-0.3);
    b.box(0, 0, 0, 0.4, 0.05, 0.24, { r: 0.012 });
    for (let i = 0; i < 20; i++) {
      b.use(M.gloss(), i % 5 === 4 ? '#c8482c' : '#2c2a28');
      b.box(-0.14 + (i % 5) * 0.052, 0.05, -0.08 + Math.floor(i / 5) * 0.05, 0.036, 0.012, 0.032, { r: 0.004 });
    }
    b.pop();
    b.use(M.paint(), '#c8c0a8');
    b.box(X, TOP + 0.19, Z + 0.13, 0.26, 0.12, 0.06, { r: 0.01 });
    lum(b, L.counter, '#7af0b0', 1.4);
    b.box(X, TOP + 0.225, Z + 0.161, 0.2, 0.05, 0.002);
    for (const [k, x, y, t] of [
      ['r3', -0.12, 0.13, 0.2],
      ['r16', 0.1, 0.125, -0.15],
      ['r9', 0.0, 0.05, 0.1],
    ] as [string, number, number, number][])
      (b
        .push()
        .t(X + x, TOP + y, Z + 0.2012)
        .rz(t),
        art.pic(b, k, 0, 0, 0, 0.07),
        b.pop());
    mug(b, 3.5, TOP, CZ - 0.16, 2.4, '#2f5a5a', { coffee: true });
    art.flat(b, 'slip', 3.42, TOP + 0.0015, CZ - 0.2, 0.1, PI + 0.2);
  }

  // ---------- behind her: hi-fi, the guitar, a keyboard that is her own fault, the stock room, and the shame
  function behind(b: Builder, c: Shop) {
    const B = -8.72;
    b.use(M.wood(), '#8a5c38');
    b.box(2.6, 0, B + 0.21, 3.2, 0.82, 0.42);
    b.use(M.wood(), '#a8744a');
    b.box(2.6, 0.82, B + 0.22, 3.24, 0.035, 0.46, { r: 0.01 });
    b.solid(2.6, 0, B + 0.22, 3.24, 0.86, 0.44, { nocam: true });
    /* the backs of a few hundred LPs in the cupboard */
    const r = rng(33);
    for (const x of [1.4, 2.2, 3.0, 3.8]) {
      b.use(M.dull(), '#17110c');
      b.box(x, 0.1, B + 0.425, 0.72, 0.62, 0.008);
      for (let i = 0; i < 46; i++) {
        b.use(M.dull(), r.pick(['#e8dcc0', '#c8482c', '#2f5a6a', '#1c1c20', '#d8a040', '#6a4a6a', '#5a6a3a', '#c8c4b8']));
        b.box(x - 0.345 + i * 0.0152, 0.12, B + 0.43, 0.009, 0.3 + r() * 0.012, 0.012);
      }
    }
    /* amplifier with two needles that go with the music, two speakers of a size you cannot carry */
    const ax = 1.5;
    b.use(M.wood(), '#6a4428');
    b.box(ax, 0.855, B + 0.24, 0.56, 0.17, 0.36, { r: 0.008 });
    art.pic(b, 'face', ax, 0.935, B + 0.4215, 0.53, 0.14);
    for (const s of [-1, 1]) {
      lum(b, L.counter, '#ffe8b0', 1.1);
      b.box(ax + s * 0.055 - 0.02, 0.92, B + 0.42, 0.1, 0.062, 0.003);
      art.pic(b, 'meter', ax + s * 0.055 - 0.02, 0.951, B + 0.4225, 0.094);
    }
    b.use(M.chrome(), '#c8c4b8');
    for (let i = 0; i < 4; i++) {
      b.push()
        .t(ax - 0.195 + i * 0.127, 0.9, B + 0.422)
        .rx(PI / 2);
      if (i !== 1 && i !== 2) b.cyl(0, 0, 0, 0.022, 0.019, 0.022, 14);
      b.pop();
    }
    at.vu = c.at(ax - 0.02, 0.925, B + 0.424);
    for (const [x, fixed] of [
      [1.02, 0],
      [4.0, 1],
    ]) {
      b.use(M.wood(), '#5c3a22');
      b.box(x, 0.855, B + 0.23, 0.34, 0.66, 0.34, { r: 0.008 });
      b.use(M.cloth(), '#3a3028');
      b.box(x, 0.88, B + 0.4, 0.3, 0.61, 0.012, { r: 0.004 });
      b.use(M.dull(), '#141210');
      for (const [y, q] of [
        [1.02, 0.11],
        [1.27, 0.06],
        [1.41, 0.03],
      ]) {
        b.push()
          .t(x, y, B + 0.404)
          .rx(PI / 2);
        b.lathe(
          0,
          0,
          0,
          [
            [q, 0.004],
            [q * 0.92, 0.008],
            [q * 0.4, -0.012],
            [q * 0.3, 0.004],
            [0.001, 0.008],
          ],
          20,
        );
        b.pop();
      }
      if (!fixed) art.pic(b, 'fix', x + 0.02, 0.9, B + 0.409, 0.2);
    }
    /* the guitar: a night-blue hollow body in a lit case of its own */
    b.use(M.wood(), '#4a2c1a');
    const gx = 2.62,
      gy = 1.72;
    b.box(gx, gy - 0.72, B + 0.012, 0.74, 1.42, 0.02);
    for (const s of [1, -1])
      (b.box(gx + s * 0.37, gy - 0.72, B + 0.08, 0.035, 1.42, 0.16), b.box(gx, gy + (s > 0 ? 0.685 : -0.72), B + 0.08, 0.775, 0.035, 0.16));
    lum(b, L.guitar, '#ffd49a', 2);
    for (const s of [1, -1]) b.box(gx + s * 0.345, gy - 0.62, B + 0.14, 0.012, 1.22, 0.014);
    b.use(M.cloth(), '#7a2c24');
    b.box(gx, gy - 0.69, B + 0.022, 0.7, 1.37, 0.006);
    guitar(b, gx, gy - 0.2, B + 0.075);
    b.use(M.glass(), '#343a3a');
    b.pic(gx, gy, B + 0.158, 0.7, 1.37);
    b.push()
      .t(gx + 0.235, gy - 0.5, B + 0.162)
      .rz(-0.06);
    art.pic(b, 'tag', 0, 0, 0, 0.19);
    b.pop();
    at.guitar = c.at(gx, gy - 0.1, B + 0.2);
    /* the keyboard */
    const kx = 3.42;
    b.use(M.dull(), '#26262a');
    b.box(kx, 0.855, B + 0.26, 0.72, 0.07, 0.26, { r: 0.01 });
    b.use(M.gloss(), '#f0ece0');
    for (let i = 0; i < 22; i++) b.box(kx - 0.33 + i * 0.0314, 0.925, B + 0.33, 0.0295, 0.008, 0.115);
    b.use(M.gloss(), '#141414');
    for (let i = 0; i < 22; i++) if (![2, 6].includes(i % 7)) b.box(kx - 0.314 + i * 0.0314, 0.933, B + 0.31, 0.016, 0.01, 0.07);
    for (let i = 0; i < 9; i++)
      (b.use(M.gloss(), ['#c8482c', '#e8c040', '#48a878'][i % 3]), b.box(kx - 0.28 + i * 0.045, 0.925, B + 0.19, 0.03, 0.008, 0.018));
    b.push()
      .t(kx + 0.02, 0.925, B + 0.15)
      .rx(-0.2);
    art.pic(b, 'demo', 0, 0.045, 0, 0.24);
    b.pop();
    at.demo = c.at(kx, 0.98, B + 0.34);
    /* tour poster, a clock that is a record, the switch */
    art.pic(b, 'p1', 3.55, 1.83, B + 0.004, 0.62);
    b.push()
      .t(1.55, 1.95, B + 0.004)
      .rx(PI / 2);
    b.use(M.gloss(), '#151312');
    b.cyl(0, 0, 0, 0.155, 0.155, 0.006, 30);
    b.use(M.dull(), '#c8482c');
    b.cyl(0, 0.0062, 0, 0.055, 0.055, 0.001, 20);
    b.pop();
    at.clock = c.at(1.55, 1.95, B + 0.013);
    /* stock room */
    b.push().t(-0.25, 0, B + 0.002);
    b.use(mat('board', { rough: 0.85, bump: 0.8 }), '#8a6a4c');
    b.box(0, 0.012, 0.02, 0.84, 2.05, 0.04);
    b.use(M.wood(), '#6a4428');
    for (const s of [1, -1]) b.box(s * 0.46, 0, 0.03, 0.08, 2.14, 0.07);
    b.box(0, 2.07, 0.03, 1.0, 0.09, 0.07);
    for (const y of [0.24, 1.0, 1.74]) b.box(0, y, 0.044, 0.84, 0.1, 0.014);
    b.use(M.dull(), '#1c1a18');
    b.bar(-0.31, 1.02, 0.06, -0.31, 1.16, 0.06, 0.009, 6);
    art.pic(b, 'stock', 0.04, 1.5, 0.043, 0.36);
    b.pop();
    /* the shame */
    b.push().t(-1.38, 0, B + 0.02);
    b.use(M.wood(), '#6a4c30');
    b.box(0, 0.012, 0.24, 0.98, 0.52, 0.46);
    for (const s of [1, -1]) b.box(0, 0.53, 0.24 + s * 0.225, 0.98, 0.2, 0.02);
    for (const s of [1, -1]) b.box(s * 0.48, 0.53, 0.24, 0.02, 0.2, 0.46);
    for (let i = 0; i < 26; i++) {
      b.use(M.dull(), r.pick(['#c8482c', '#e8dcc0', '#d8a040', '#2f5a6a', '#e8dcc0', '#8c2f24']));
      b.push()
        .t(-0.45 + i * 0.035, 0.545, 0.24)
        .rz(-0.08);
      b.box(0, 0, 0, 0.012, 0.31, 0.33);
      b.pop();
    }
    /* somebody has thrown a cloth over the worst of it */
    b.use(M.cloth(), '#3a3a42');
    b.surf(12, 8, (u, q) => [0.16 + u * 0.34, 0.875 - 0.2 * Math.max(0, q - 0.75) * 4 - 0.02 * Math.sin(u * 14), 0.03 + q * 0.5], {
      flip: true,
      shade: (u, q) => 0.8 + 0.2 * Math.sin(u * 9 + q * 7),
    });
    b.push().t(-0.14, 0.42, 0.473);
    art.pic(b, 'shame', 0, 0, 0, 0.4);
    b.pop();
    b.pop();
    b.solid(-1.38, 0, B + 0.25, 0.98, 0.88, 0.48, { nocam: true });
    shade(b, -1.38, B + 0.26, 0.98, 0.46, { k: 0.5 });
    at.shame = c.at(-1.38, 0.9, B + 0.4);
    /* an accordion, on top, asleep */
    b.push()
      .t(-1.62, 0.9, B + 0.24)
      .ry(0.3)
      .rz(0.04);
    b.use(M.gloss(), '#8c1c18');
    for (const s of [1, -1]) b.box(s * 0.12, 0, 0, 0.09, 0.2, 0.3, { r: 0.015 });
    b.use(M.dull(), '#1c1816');
    for (let i = 0; i < 9; i++) b.box(-0.068 + i * 0.017, 0.012, 0, 0.008, 0.176, 0.27);
    b.use(M.gloss(), '#f0ece0');
    for (let i = 0; i < 11; i++) b.box(0.176, 0.13, -0.12 + i * 0.024, 0.03, 0.012, 0.02);
    b.pop();
  }
  function guitar(b: Builder, x: number, y: number, z: number) {
    b.push().t(x, y, z);
    /* the outline, from the bottom up on the right and down again on the left, where the hand has to get in */
    const line = [
        [0, -0.408],
        [0.105, -0.392],
        [0.18, -0.33],
        [0.19, -0.25],
        [0.155, -0.175],
        [0.12, -0.115],
        [0.127, -0.05],
        [0.146, 0.005],
        [0.118, 0.06],
        [0.05, 0.083],
        [-0.04, 0.074],
        [-0.062, 0.03],
        [-0.108, 0.052],
        [-0.142, 0.012],
        [-0.127, -0.05],
        [-0.12, -0.115],
        [-0.155, -0.175],
        [-0.19, -0.25],
        [-0.18, -0.33],
        [-0.105, -0.392],
      ].map(([p, q]) => new THREE.Vector3(p, q, 0)),
      body = new THREE.CatmullRomCurve3(line, true).getPoints(56).slice(0, -1),
      /* dark at the rim, dusk in the middle, a cream line round all of it */
      layer = (k: number, col: string, z0: number, z1: number) => {
        b.col(col);
        b.prism(
          body.map((q) => [q.x * k, (q.y + 0.18) * k - 0.18]),
          z0,
          z1,
        );
      };
    b.use(M.gloss(), '#16244a');
    layer(1, '#121d3c', -0.03, 0.029);
    layer(1.012, '#e8dcc0', 0.027, 0.0302);
    layer(0.972, '#16244a', 0.029, 0.0312);
    layer(0.86, '#1f3566', 0.031, 0.0318);
    layer(0.72, '#2f5290', 0.0316, 0.0324);
    layer(0.54, '#4a78b4', 0.0322, 0.033);
    b.use(M.dull(), '#0c0a08');
    for (const s of [1, -1])
      b.tube(
        [
          [s * 0.086, -0.12, 0.034],
          [s * 0.096, -0.165, 0.034],
          [s * 0.084, -0.21, 0.034],
          [s * 0.096, -0.255, 0.034],
        ],
        0.006,
        5,
      );
    b.use(M.wood(), '#7a4a2a');
    b.box(0, 0.05, 0.02, 0.044, 0.52, 0.024);
    b.use(M.dull(), '#241814');
    b.box(0, -0.06, 0.044, 0.042, 0.63, 0.006);
    b.use(M.gloss(), '#e8dcc0');
    for (let i = 0; i < 7; i++) b.box(0, 0.0 + i * 0.075, 0.05, 0.02, 0.008, 0.001);
    b.use(M.wood(), '#16244a');
    b.prism(
      [
        [-0.022, 0.57],
        [0.022, 0.57],
        [0.042, 0.72],
        [0, 0.745],
        [-0.042, 0.72],
      ],
      0.014,
      0.034,
    );
    b.use(M.brass(), '#d8b860');
    for (const s of [1, -1]) for (let i = 0; i < 3; i++) b.box(s * 0.045, 0.6 + i * 0.042, 0.024, 0.018, 0.012, 0.012, { r: 0.003 });
    for (const q of [-0.09, -0.17]) b.box(0, q, 0.034, 0.075, 0.034, 0.012, { r: 0.004 });
    b.box(0, -0.26, 0.034, 0.07, 0.016, 0.014);
    b.box(0, -0.36, 0.032, 0.05, 0.07, 0.006);
    b.use(M.chrome(), '#d8d8d4');
    for (let i = 0; i < 6; i++) b.bar(-0.0125 + i * 0.005, -0.33, 0.052, -0.0125 + i * 0.005, 0.57, 0.052, 0.0007, 3);
    b.pop();
  }

  // ---------- the booth: three walls of egg cartons and a door that shuts out the world
  function booth(b: Builder, c: Shop) {
    const D0 = BZ,
      D1 = -8.72,
      mz = (D0 + D1) / 2,
      dx = -2.78;
    const fr = (x: number, y: number, z: number, W: number, H: number, D: number) => (
      b.use(M.wood(), '#6a4428'),
      b.box(x, y, z, W, H, D, { r: 0.006 })
    );
    /* right-hand side: solid, with a poster on it */
    b.use(M.wood(), '#8a5c38');
    b.box(BX1, 0, mz, 0.08, 2.35, D0 - D1);
    b.solid(BX1, 0, mz, 0.1, 2.35, D0 - D1);
    b.push()
      .t(BX1 + 0.042, 1.5, mz - 0.1)
      .ry(PI / 2);
    art.pic(b, 'p2', 0, 0, 0, 0.62);
    b.pop();
    /* on the inside: planks, burlap, and a list on a clipboard */
    b.use(mat('plank'), '#b48a5c');
    b.box(BX1 - 0.047, 0.012, mz, 0.014, 0.84, D0 - D1 - 0.1);
    fr(BX1 - 0.052, 0.85, mz, 0.03, 0.045, D0 - D1 - 0.1);
    b.use(M.cloth(), '#a8622c');
    b.box(BX1 - 0.047, 0.89, mz, 0.014, 1.45, D0 - D1 - 0.1);
    b.push()
      .t(BX1 - 0.056, 1.42, D1 + 0.82)
      .ry(-PI / 2)
      .rz(-0.03);
    b.use(M.wood(), '#7a5230');
    b.box(0, -0.2, 0.006, 0.27, 0.4, 0.01, { r: 0.004 });
    b.use(M.chrome(), '#b8b4a8');
    b.box(0, 0.165, 0.016, 0.12, 0.03, 0.012, { r: 0.004 });
    art.pic(b, 'cried', 0, -0.02, 0.013, 0.24);
    b.use(M.dull(), '#d8a83c');
    b.push().t(0.155, -0.3, 0.02).rz(0.05);
    b.cyl(0, 0, 0, 0.0045, 0.0045, 0.15, 6);
    b.pop();
    b.use(M.dull(), '#e8dcc0');
    b.tube(
      [
        [0.05, 0.17, 0.02],
        [0.135, 0.06, 0.03],
        [0.15, -0.15, 0.022],
      ],
      0.0018,
      4,
    );
    b.pop();
    /* front: a panel, a window, a doorway */
    b.use(M.wood(), '#8a5c38');
    b.box((BX0 + dx - 0.42) / 2, 0, D0, dx - 0.42 - BX0, 0.95, 0.08);
    fr((BX0 + dx - 0.42) / 2, 0.95, D0, dx - 0.42 - BX0, 0.05, 0.1);
    fr((BX0 + BX1) / 2, 2.12, D0, BX1 - BX0 + 0.08, 0.23, 0.1);
    fr(dx - 0.43, 0, D0, 0.06, 2.14, 0.1);
    fr(dx + 0.43, 0, D0, 0.06, 2.14, 0.1);
    b.solid((BX0 + dx - 0.42) / 2, 0, D0, dx - 0.42 - BX0, 2.35, 0.1, { nocam: true });
    b.use(M.glass(), '#e8f0ec');
    b.pic((BX0 + dx - 0.46) / 2, 1.56, D0 + 0.01, dx - 0.46 - BX0, 1.12);
    b.push().t(-3.55, 2.235, D0 + 0.0515);
    art.pic(b, 'booth', 0.42, 0, 0, 0.62);
    b.pop();
    /* its own low ceiling, a red lamp over the door that is on while it is in use */
    b.use(M.wood(), '#5c3a22');
    b.box((BX0 + BX1) / 2, 2.35, mz, BX1 - BX0 + 0.1, 0.05, D0 - D1 + 0.08);
    /* inside: foam in little pyramids. Two instanced triangles too many, so: rows of ridges */
    b.use(M.dull(), '#8c7a5c');
    b.box(-4.2, 0.85, mz, 0.05, 1.5, D0 - D1 - 0.1);
    b.box((BX0 + BX1) / 2, 0.85, D1 + 0.03, BX1 - BX0, 1.5, 0.05);
    for (let j = 0; j < 9; j++)
      for (let i = 0; i < 11; i++) {
        const y = 0.93 + j * 0.165;
        if (i < 10) pyr(b, -4.175, y, D1 + 0.13 + i * 0.175, 0);
        pyr(b, -4.1 + i * 0.172, y, D1 + 0.055, 1);
      }
    /* a shelf with everything you need, a stool */
    b.use(M.wood(), '#a8744a');
    b.box(-3.22, 0.76, D1 + 0.24, 1.8, 0.035, 0.44, { r: 0.008 });
    b.solid(-3.22, 0.3, D1 + 0.24, 1.8, 0.5, 0.44, { nocam: true });
    b.use(M.paint(), '#2c2a28');
    b.box(-3.72, 0.795, D1 + 0.24, 0.5, 0.13, 0.34, { r: 0.01 });
    lum(b, L.booth, '#9af0c8', 1.2);
    b.box(-3.72, 0.845, D1 + 0.413, 0.24, 0.05, 0.002);
    art.pic(b, 'dial', -3.72, 0.87, D1 + 0.4155, 0.22);
    b.use(M.chrome(), '#c0bcb0');
    for (const s of [1, -1])
      b.push()
        .t(-3.72 + s * 0.18, 0.865, D1 + 0.41)
        .rx(PI / 2)
        .cyl(0, 0, 0, 0.026, 0.022, 0.024, 14)
        .pop();
    /* a pile of sleeves, the hook for the headphones, a box of tissues */
    for (let i = 0; i < 7; i++)
      (b.use(M.dull(), ['#c8482c', '#e8dcc0', '#2f5a6a', '#d8a040'][i % 4]),
        b
          .push()
          .t(-3.05, 0.795 + i * 0.008, D1 + 0.25)
          .ry(i * 0.13 - 0.3)
          .box(0, 0, 0, 0.31, 0.006, 0.31)
          .pop());
    art.flat(b, 'r15', -3.05, 0.8525, D1 + 0.25, 0.305, 0.48);
    b.use(M.dull(), '#a8c4c0');
    b.box(-2.55, 0.795, D1 + 0.22, 0.2, 0.08, 0.12, { r: 0.006 });
    b.use(M.dull(), '#f8f4ec');
    b.surf(8, 5, (u, q) => [-2.55 + (u - 0.5) * 0.09 * (1 + q), 0.872 + q * 0.07, D1 + 0.22 + 0.02 * Math.sin(u * 9) * q], {});
    b.surf(8, 5, (u, q) => [-2.55 + (u - 0.5) * 0.09 * (1 + q), 0.872 + q * 0.07, D1 + 0.219 + 0.02 * Math.sin(u * 9) * q], { flip: true });
    at.panel = c.at(-3.3, 1.0, D1 + 0.5);
    b.use(M.chrome(), '#a8a49a');
    const sx = -3.3,
      sz = D1 + 0.92;
    b.lathe(
      sx,
      0.012,
      sz,
      [
        [0.17, 0],
        [0.165, 0.016],
        [0.03, 0.035],
        [0.024, 0.05],
        [0.024, 0.44],
      ],
      16,
    );
    b.use(M.vinyl(), '#7a2c24');
    b.lathe(
      sx,
      0.44,
      sz,
      [
        [0.16, 0],
        [0.172, 0.014],
        [0.17, 0.05],
        [0.14, 0.07],
        [0.001, 0.074],
      ],
      20,
    );
    const p = b.world(sx, 0, sz);
    b.phys!.cyl(p.x, p.z, 0.15, p.y, p.y + 0.5, { nocam: true });
    seat(c, sx, sz, PI, 0.05, -2.8, D1 + 1.35);
    at.booth = c.at(dx, 1.1, D0);
    lum(b, L.booth, '#ffcf90', 2);
    b.sphere(-3.3, 2.32, mz, 0.09, 0.05, 0.09, 14, 7);
  }
  function pyr(b: Builder, x: number, y: number, z: number, side: 0 | 1) {
    const s = 0.078,
      h = 0.05,
      p = (a: number, q: number, o: number): [number, number, number] => (side ? [x + a, y + q, z + o] : [x + o, y + q, z - a]),
      t = p(0, 0, h),
      c = [p(-s, -s, 0), p(s, -s, 0), p(s, s, 0), p(-s, s, 0)];
    for (let i = 0; i < 4; i++) {
      b.tint.set(['#5c4e38', '#7a6a4c', '#a08c68', '#8a7856'][i]);
      const q = c[i],
        k = c[(i + 1) % 4];
      b.quad(q, k, t, t);
    }
  }

  // ---------- the window: a couch, a crate, and Dolores
  function front(b: Builder, c: Shop) {
    const cx = -2.9,
      cz = -0.86;
    b.push().t(cx, 0, cz).ry(PI);
    /* origin: back at -z, you look at +z (into the shop) */
    b.use(M.wood(), '#4a3020');
    for (const sx of [1, -1]) for (const sz of [0.32, -0.3]) b.box(sx * 0.86, 0.012, sz, 0.06, 0.1, 0.06);
    const TW = '#8a6a34';
    b.use(M.cloth(), TW);
    b.box(0, 0.1, 0.02, 1.9, 0.2, 0.76, { r: 0.03 });
    for (const s of [1, -1]) {
      b.use(M.cloth(), s > 0 ? '#9a7838' : '#94723a');
      b.box(s * 0.4, 0.28, 0.08, 0.79, 0.15, 0.62, { r: 0.05 });
      b.box(s * 0.4, 0.4, -0.27, 0.79, 0.42, 0.18, { r: 0.07 });
      b.col(TW);
      b.box(s * 0.89, 0.1, 0.02, 0.2, 0.48, 0.78, { r: 0.07 });
    }
    b.box(0, 0.3, -0.36, 1.9, 0.48, 0.12, { r: 0.05 });
    /* a blanket for the one spring */
    b.use(M.cloth(), '#7a2c24');
    b.surf(
      10,
      10,
      (u, q) => [
        0.1 + u * 0.56,
        0.44 + (q < 0.6 ? 0.004 : 0.41 * ((q - 0.6) / 0.4)) + 0.012 * Math.sin(u * 7),
        0.36 - q * 0.52 - (q > 0.6 ? (q - 0.6) * 0.1 : 0),
      ],
      { shade: (u, q) => (Math.floor(u * 7) % 2 ? 1 : 0.7) * (Math.floor(q * 9) % 2 ? 1 : 0.8) },
    );
    b.pop();
    b.solid(cx, 0, cz, 1.95, 0.5, 0.8, { nocam: true });
    b.solid(cx, 0, cz + 0.36, 1.95, 0.8, 0.14, { nocam: true });
    shade(b, cx, cz, 1.9, 0.76, { k: 0.5 });
    seat(c, cx - 0.4, cz - 0.04, PI, -0.03, cx - 0.4, -1.75);
    seat(c, cx + 0.4, cz - 0.04, PI, -0.03, cx + 0.4, -1.75);
    /* an apple box with last month's music papers */
    b.push().t(-2.9, 0, -1.78).ry(0.12);
    b.use(mat('plank'), '#c8a070');
    for (let k = 0; k < 3; k++)
      for (const s of [1, -1]) (b.box(0, 0.02 + k * 0.105, s * 0.15, 0.5, 0.09, 0.014), b.box(s * 0.245, 0.02 + k * 0.105, 0, 0.014, 0.09, 0.3));
    b.box(0, 0.32, 0, 0.52, 0.018, 0.34);
    b.pop();
    b.solid(-2.9, 0, -1.78, 0.5, 0.34, 0.34, { nocam: true });
    for (const [i, k] of ['r28', 'r12'].entries()) art.flat(b, k, -3.0 + i * 0.19, 0.3395 + i * 0.002, -1.77 - i * 0.02, 0.22, PI + 0.3 - i * 0.7);
    /* Dolores, plywood, life size but for the legs */
    const X = 0.55,
      Z = -0.72;
    b.push().t(X, 0.02, Z);
    const cow: number[][] = [
      [-0.86, 0.0],
      [-0.72, 0.0],
      [-0.7, 0.42],
      [-0.6, 0.56],
      [0.28, 0.54],
      [0.34, 0.4],
      [0.33, 0.0],
      [0.47, 0.0],
      [0.5, 0.46],
      [0.6, 0.74],
      [0.68, 0.86],
      [0.8, 0.8],
      [0.98, 0.7],
      [1.1, 0.72],
      [1.13, 0.83],
      [1.06, 0.95],
      [0.94, 1.12],
      [0.98, 1.23],
      [0.9, 1.21],
      [0.86, 1.16],
      [0.77, 1.19],
      [0.72, 1.28],
      [0.66, 1.26],
      [0.69, 1.15],
      [0.58, 1.16],
      [0.55, 1.1],
      [0.66, 1.06],
      [0.5, 1.06],
      [0.2, 1.1],
      [-0.4, 1.09],
      [-0.74, 1.12],
      [-0.86, 1.02],
      [-0.93, 0.8],
      [-0.94, 0.46],
      [-1.0, 0.36],
      [-0.95, 0.3],
      [-0.89, 0.42],
      [-0.86, 0.6],
    ];
    b.use(M.paint(), '#f0e8d8');
    b.prism(cow, -0.012, 0.012);
    /* brown where a cow is brown */
    for (const [z, f] of [
      [0.0126, 1],
      [-0.0126, -1],
    ]) {
      b.use(M.paint(), '#7a4424');
      const blob = (x: number, y: number, rx: number, ry: number, s: number) => {
        const p: number[][] = [];
        for (let i = 0; i < 18; i++) {
          const a = (i / 18) * TAU * f,
            q = 1 + 0.16 * Math.sin(i * 2.1 + s) + 0.08 * Math.sin(i * 3.7 + s * 2);
          p.push([x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q]);
        }
        for (let i = 1; i < 17; i++)
          b.quad([p[0][0], p[0][1], z], [p[i][0], p[i][1], z], [p[i + 1][0], p[i + 1][1], z], [p[i + 1][0], p[i + 1][1], z]);
      };
      blob(-0.5, 0.86, 0.2, 0.16, 1);
      blob(0.05, 0.78, 0.17, 0.2, 2.2);
      blob(0.42, 0.93, 0.1, 0.09, 4);
      blob(0.78, 1.0, 0.1, 0.1, 5.2);
      b.col('#e8a8a0');
      blob(1.05, 0.81, 0.07, 0.075, 0.5);
      b.col('#1c1410');
      blob(0.885, 1.02, 0.02, 0.026, 0);
      blob(1.07, 0.84, 0.012, 0.016, 0);
    }
    /* her headphones: real ones, good ones */
    b.use(M.dull(), '#1c1a1c');
    b.tube(
      [
        [0.76, 1.03, 0.07],
        [0.74, 1.19, 0.075],
        [0.75, 1.29, 0.04],
        [0.75, 1.31, 0],
        [0.75, 1.29, -0.04],
        [0.74, 1.19, -0.075],
        [0.76, 1.03, -0.07],
      ],
      0.013,
      7,
    );
    for (const s of [1, -1]) {
      b.push()
        .t(0.76, 1.04, s * 0.055)
        .rx((s * PI) / 2);
      b.lathe(
        0,
        0,
        0,
        [
          [0.075, -0.03],
          [0.082, 0],
          [0.076, 0.022],
          [0.04, 0.03],
          [0.001, 0.03],
        ],
        18,
      );
      b.use(M.chrome(), '#c8c4b8');
      b.cyl(0, 0.03, 0, 0.032, 0.032, 0.003, 14);
      b.use(M.dull(), '#1c1a1c');
      b.pop();
    }
    b.tube(
      [
        [0.76, 0.97, 0.06],
        [0.7, 0.6, 0.1],
        [0.55, 0.3, 0.14],
        [0.2, 0.012, 0.1],
        [-0.6, 0.012, -0.1],
      ],
      0.006,
      5,
    );
    b.use(M.wood(), '#6a4428');
    b.box(0.0, -0.01, 0, 1.7, 0.03, 0.3, { r: 0.006 });
    b.push().t(-0.18, 0.02, 0.145);
    b.use(M.dull(), '#d8ccb0');
    b.box(0, 0.0, -0.004, 0.42, 0.135, 0.005);
    art.pic(b, 'cow', 0, 0.068, 0.0, 0.41);
    b.pop();
    b.pop();
    b.solid(X, 0, Z, 1.8, 1.2, 0.2, { nocam: true });
    at.cow = c.at(X + 0.76, 1.05, Z - 0.08);
    /* on the sill: sleeves for the street to look at, the big card, a cactus */
    b.use(M.wood(), '#7a5230');
    b.box(-0.85, 0.56, -0.13, 6.4, 0.025, 0.1);
    for (const [i, n] of [2, 11, 27, 18, 5].entries()) {
      const x = -3.75 + i * 0.42 + (i > 3 ? 3.2 : 0);
      b.push().t(x, 0.587, -0.13).rx(-0.14);
      b.use(M.dull(), '#2a2420');
      b.box(0, 0, -0.005, 0.31, 0.31, 0.006);
      art.pic(b, 'r' + n, 0, 0.155, 0.0, 0.305);
      /* and another one behind it, for whoever is inside already */
      b.push().t(0, 0, -0.0102).ry(PI);
      art.pic(b, 'r' + ((n + 9) % 30), 0, 0.155, 0, 0.305);
      b.pop();
      b.pop();
    }
    b.push().t(-1.72, 0.587, -0.12).rx(-0.1);
    b.use(M.dull(), '#d8ccb0');
    b.box(0, 0, -0.006, 0.47, 0.58, 0.008);
    art.pic(b, 'win', 0, 0.29, 0, 0.455);
    b.push().t(0, 0, -0.0122).ry(PI);
    art.pic(b, 'winback', 0, 0.3, 0, 0.36);
    b.pop();
    b.pop();
    b.use(M.dull(), '#a8583a');
    b.lathe(
      -1.28,
      0.585,
      -0.14,
      [
        [0.03, 0],
        [0.042, 0.06],
        [0.046, 0.062],
        [0.046, 0.074],
        [0.034, 0.074],
      ],
      12,
    );
    b.col('#5c7a4a');
    b.lathe(
      -1.28,
      0.65,
      -0.14,
      [
        [0.024, 0],
        [0.032, 0.04],
        [0.03, 0.1],
        [0.016, 0.13],
        [0.001, 0.135],
      ],
      10,
    );
    /* musicians wanted, musicians had enough */
    b.push()
      .t(4.24, 1.62, -1.25)
      .ry(-PI / 2);
    b.use(M.wood(), '#6a4428');
    b.box(0, -0.4, 0.01, 0.645, 0.8, 0.024, { r: 0.006 });
    art.pic(b, 'gigs', 0, 0, 0.024, 0.6);
    b.pop();
    /* switch by the door */
    b.use(M.gloss(), '#e8e0cc');
    b.box(4.23, 1.2, -0.62, 0.012, 0.115, 0.07, { r: 0.004 });
    b.box(4.218, 1.245, -0.62, 0.02, 0.024, 0.01);
  }

  // ---------- whatever moves
  for (const k of Object.keys(L) as (keyof typeof L)[]) lights(lamps[k], meshOf(S, L[k]));
  const live = (o: THREE.Object3D) => (o.traverse((m: any) => (m.matrixAutoUpdate = true)), o),
    make = (f: (b: Builder) => void) => {
      const b = new B2();
      b.cast = false;
      f(b);
      return live(b.build() as THREE.Object3D);
    };
  /* the record that has ended */
  const disc = part(S, 0, 0, 0);
  disc.position.copy(at.deck);
  disc.add(
    make((b) => {
      b.use(M.gloss(), '#0e0c0b');
      b.cyl(0, 0, 0, 0.148, 0.148, 0.002, 32);
      for (let i = 0; i < 6; i++)
        (b.col(i % 2 ? '#1c1a18' : '#100e0c'),
          b.lathe(
            0,
            0.0021,
            0,
            [
              [0.074 + i * 0.014, 0],
              [0.06 + i * 0.014, 0.0001],
            ],
            32,
          ));
      b.col('#d8a040');
      b.cyl(0, 0.0024, 0, 0.05, 0.05, 0.0004, 22);
      b.col('#2a1c14');
      b.box(0.02, 0.003, 0, 0.034, 0.0002, 0.05);
      b.use(M.chrome(), '#c8c4b8');
      b.cyl(0, 0.002, 0, 0.0035, 0.003, 0.012, 8);
    }),
  );
  const arm = part(S, 0, 0, 0);
  arm.position.copy(at.arm);
  arm.add(
    make((b) => {
      b.use(M.chrome(), '#c8c4b8');
      b.bar(0, 0, -0.05, 0, 0, 0.17, 0.005, 6);
      b.bar(0, 0, 0.17, 0.014, -0.004, 0.2, 0.005, 6);
      b.cyl(0, -0.012, -0.055, 0.015, 0.015, 0.026, 10);
      b.use(M.dull(), '#1c1a18');
      b.box(0.018, -0.018, 0.212, 0.02, 0.014, 0.034, { r: 0.003 });
    }),
  );
  let hiss: Loop | null = null,
    tk = 0;
  const armE = new Ease((k) => {
      /* over the last groove, or back on its rest and a little up */
      arm.rotation.y = S.yaw(-0.86 + 0.8 * k);
      arm.rotation.x = -0.1 * Math.sin(Math.min(1, k * 1.4) * PI) - 0.02 * k;
    }, 5),
    deck: BarnObj['deck'] = {
      p: at.deck,
      up: false,
      lift(up) {
        if (deck.up === up) return;
        deck.up = up;
        armE.go(up ? 1 : 0);
        up ? S_.clunk(at.deck, 1.8) : S_.tick(at.deck, 0.7, 0.4);
      },
    };
  whileIn(w, S, () => {
    hiss = A.loop('static', { p: at.deck, v: 0 });
    return () => {
      hiss?.stop(0.3);
      hiss = null;
    };
  });
  /* the needles of the amplifier */
  const needle = [-1, 1].map((s) => {
      const o = part(S, 0, 0, 0);
      o.position.copy(S.at(1.48 + s * 0.055, 0.921, -8.72 + 0.4245));
      o.add(
        make((b) => {
          b.use(M.dull(), '#8c1c14');
          b.box(0, 0, 0, 0.0016, 0.05, 0.0006);
        }),
      );
      return o;
    }),
    vu = { l: 0, r: 0 },
    seen = [0, 0];
  /* the clock that is a record */
  const hands = [0.07, 0.115].map((R, i) => {
    const o = part(S, 0, 0, 0);
    o.position.copy(at.clock);
    o.add(make((b) => (b.use(M.dull(), '#f4ecd4'), b.box(0, -0.015, i * 0.002, i ? 0.007 : 0.011, R + 0.015, 0.002))));
    return o;
  });
  const clock = (h: number, m: number) => {
    hands[0].rotation.z = -((h % 12) + m / 60) * (TAU / 12);
    hands[1].rotation.z = -(m / 60) * TAU;
  };
  /* the door of the booth, hinged on the right */
  const dx = -2.78,
    leaf = part(S, dx + 0.4, 0, BZ);
  leaf.add(
    make((b) => {
      b.use(M.wood(), '#8a5c38');
      b.box(-0.4, 0.02, 0, 0.8, 0.9, 0.05, { r: 0.006 });
      b.box(-0.4, 2.0, 0, 0.8, 0.1, 0.05, { r: 0.006 });
      for (const x of [-0.05, -0.75]) b.box(x, 0.9, 0, 0.1, 1.12, 0.05);
      b.use(M.brass(), '#c8a050');
      for (const s of [1, -1]) b.bar(-0.74, 0.98, s * 0.045, -0.74, 1.24, s * 0.045, 0.01, 6);
      b.use(M.glass(), '#e8f0ec');
      b.pic(-0.4, 1.46, 0.012, 0.62, 1.1);
    }),
  );
  const lp = S.at(dx, 0, BZ),
    leafCol = w.phys.box(lp.x, lp.z, 0.8, 0.08, lp.y, lp.y + 2.1, 0, { nocam: true });
  const door = new Ease((k) => {
    leaf.rotation.y = S.yaw(0) + k * 1.75;
    leafCol.off = k > 0.35;
  }, 6);
  door.k = door.to = 1;
  door.f(1);
  /* the air in there. Later zones win, so this one lies on top of the shop's */
  {
    const a = S.at(BX0, 0, BZ - 0.06),
      q = S.at(BX1, 0, -8.75);
    w.zone('soundbarn.booth', [Math.min(a.x, q.x), Math.min(a.z, q.z), Math.max(a.x, q.x), Math.max(a.z, q.z)], {
      interior: true,
      amb: 'booth',
      surf: 'carpet',
      exposure: 1.12,
    });
  }
  let song: Tune | null = null;
  const bo: BarnObj['booth'] = {
    p: at.booth,
    seat: seats[0],
    door,
    panel: at.panel,
    now: null,
    shut(on) {
      if ((door.to === 0) === on) return;
      door.go(on ? 0 : 1);
      A.sfx(on ? 'shut' : 'creak', { p: at.booth, v: on ? 0.8 : 0.3 });
    },
    play(id) {
      bo.stop();
      bo.now = id;
      /* the needle comes down. On the music bus: everything else is shut out in here */
      snd(
        undefined,
        0.35,
        (d, t) => {
          A.osc(d, t, 90, 0.16, 0.6, { to: 50 });
          A.nz(d, t + 0.1, 1.1, 0.12, { k: 'white', ty: 'highpass', f: 3200, a: 0.05 });
          for (let i = 0; i < 5; i++) A.nz(d, t + 0.3 + i * 0.17, 0.008, 0.3, { f: 3000 + i * 300, q: 2 });
        },
        0,
        undefined,
        'music',
      );
      return (song = A.song(id, { v: 0.95, end: () => bo.now === id && bo.stop() }));
    },
    stop() {
      song?.stop(0.3);
      song = null;
      bo.now = null;
    },
    line: () => song?.line() || '',
  };
  w.disposables.push({ dispose: () => song?.stop(0.1) });
  /* blank tapes: three piles in a tray, with her prices */
  const TZ = CZ + 0.24,
    each = [6, 5, 3];
  const bx = [2.24, 2.42, 2.6];
  const tape = (b: Builder, i: number, x: number, y: number, z: number, yaw: number) => {
    b.push().t(x, y, z).ry(yaw);
    b.use(M.gloss(), BLANKS[i].c[0]);
    b.box(0, 0, 0, 0.108, 0.0165, 0.07, { r: 0.002 });
    b.pop();
    art.flat(b, 'blank' + i, x, y + 0.0168, z, 0.106, yaw);
  };
  const piles = BLANKS.map((_, i) =>
      part(
        S,
        0,
        0,
        0,
        0,
        make((b) => {
          const r = rng(i + 5);
          for (let k = 0; k < each[i]; k++) tape(b, i, 0, k * 0.017, 0, r.r(-0.08, 0.08));
        }),
      ),
    ),
    signs = BLANKS.map((_, i) =>
      part(
        S,
        0,
        0,
        0,
        0,
        make((b) => {
          b.push().rx(-0.24);
          b.use(M.dull(), '#d8ccb0');
          b.box(0, 0, -0.003, 0.155, 0.086, 0.003);
          art.pic(b, 'bp' + i, 0, 0.043, 0, 0.15);
          b.pop();
        }),
      ),
    ),
    gone = part(
      S,
      0,
      0,
      0,
      0,
      make((b) => {
        b.push().rx(-0.24);
        b.use(M.dull(), '#d8ccb0');
        b.box(0, 0, -0.003, 0.155, 0.086, 0.003);
        b.pop();
      }),
    );
  gone.visible = false;
  piles.forEach((o, i) => o.position.copy(S.at(bx[i], TOP, TZ - 0.02)));
  signs.forEach((o, i) => o.position.copy(S.at(bx[i], TOP, TZ - 0.12)));
  const blanks: BarnObj['blanks'] = {
    p: S.at(2.42, TOP + 0.08, TZ),
    at: bx.map((x) => S.at(x, TOP + 0.06, TZ)),
    take(i) {
      piles[i].scale.y = Math.max(0.17, (each[i] - 1) / each[i]);
      const o = part(
        S,
        0,
        0,
        0,
        0,
        make((b) => tape(b, i, 0, 0, 0, 0)),
      );
      o.position.copy(S.at(bx[i], TOP + each[i] * 0.017, TZ - 0.02));
      return o;
    },
    sold(i, out) {
      piles[i].visible = !out;
    },
  };
  /* the crate that is only polka */
  const crate = part(
    S,
    1.72,
    0.012,
    -1.02,
    0.25,
    make((b) => {
      b.use(mat('plank'), '#d0a878');
      for (let k = 0; k < 3; k++)
        for (const s of [1, -1])
          (b.box(0, 0.015 + k * 0.11, s * 0.17, 0.42, 0.095, 0.014), b.box(s * 0.203, 0.015 + k * 0.11, 0, 0.014, 0.095, 0.33));
      for (const sx of [1, -1]) for (const sz of [1, -1]) b.box(sx * 0.19, 0, sz * 0.152, 0.025, 0.345, 0.025);
      b.box(0, 0.0, 0, 0.4, 0.014, 0.33);
      const r = rng(6);
      for (let i = 0; i < 19; i++)
        (b.use(M.dull(), r.pick(['#c8281c', '#e8dcc0', '#f0d050', '#c8281c', '#2f5a8a'])),
          b
            .push()
            .t(-0.17 + i * 0.0185, 0.02, 0)
            .rz(-0.06)
            .box(0, 0, 0, 0.007, 0.31, 0.31)
            .pop());
      b.push().t(0, 0.2, 0.1785).rz(0.03);
      art.pic(b, 'polka', 0, 0, 0, 0.3);
      b.pop();
    }),
  );
  const cp = S.at(1.72, 0, -1.02),
    crateCol = w.phys.box(cp.x, cp.z, 0.44, 0.36, cp.y, cp.y + 0.36, 0, { nocam: true });
  const reg = till(w, S, 3.86, TOP + 0.002, CZ - 0.225, { W: 0.4, D: 0.36, H: 0.085, col: '#b8b09a' });
  /* letters on the glass */
  {
    const b = w.b,
      cast = b.cast;
    b.cast = false;
    b.push()
      .t(S.at(0, 0, 0).x, S.at(0, 0, 0).y, S.at(0, 0, 0).z)
      .ry(S.yaw(0));
    art.pic(b, 'window', -0.85, 2.42, 0.022, 3.1);
    b.pop();
    b.cast = cast;
  }

  let asked = 0,
    spin = 0;
  alive(w, S, (dt, t) => {
    armE.tick(dt);
    door.tick(dt);
    if (!armE.k && lit) {
      disc.rotation.y -= dt * 3.49;
      spin += dt * 3.49;
      /* once round, once a click */
      if (spin > TAU) {
        spin -= TAU;
        if (w.here?.n === 'soundbarn') S_.tick(at.deck, 0.8, 0.13);
        tk = 1;
      }
      hiss?.vol(0.022, 0.1);
    } else hiss?.vol(0, 0.1);
    tk = damp(tk, 0, 9, dt);
    /* the needles: the click, or whatever somebody feeds them */
    needle.forEach((o, i) => {
      const to = Math.max((i ? vu.r : vu.l) * (0.75 + 0.25 * Math.sin(t * (9 + i) + i * 2)), tk * 0.35);
      seen[i] = damp(seen[i], to, to > seen[i] ? 18 : 6, dt);
      o.rotation.z = 0.72 - seen[i] * 1.35;
    });
  });

  const o = S.obj as BarnObj & Record<string, any>;
  Object.assign(o, {
    bins,
    seats,
    deck,
    booth: bo,
    vu,
    guitar: {
      p: at.guitar,
      get asked() {
        return asked;
      },
      ask() {
        asked++;
        art.again('tag', guitarTag(asked));
        return asked;
      },
    },
    cow: { p: at.cow, ear: at.cow },
    blanks,
    flyer: at.flyer,
    local: at.local,
    notKey: at.notKey,
    tapes: at.tapes,
    demo: at.demo,
    rules: at.rules,
    shame: at.shame,
    crate: {
      p: S.at(1.72, 0.4, -1.02),
      o: crate,
      take() {
        crate.visible = false;
        crateCol.off = true;
      },
    },
    till: reg,
    lamps,
    posters: { window: { p: S.at(1.95, 1.75, 0.03), yaw: S.yaw(0) }, inside: { p: S.at(2.42, 1.1, CZ + 0.29), yaw: S.yaw(0) } },
    shots: {
      counter: [S.at(1.2, 1.6, -4.9), S.at(2.7, 1.35, -7.4)],
      corinne: [S.at(2.2, 1.5, -5.9), S.at(2.55, 1.42, -7.5)],
      bins: [S.at(-1.0, 1.75, -1.9), S.at(-1.2, 0.95, -5)],
      booth: [S.at(-2.95, 1.45, -6.9), S.at(-3.35, 1.05, -8.4)],
      outOfBooth: [S.at(-3.9, 1.35, -8.45), S.at(0.6, 1.2, -4.2)],
      room: [S.at(3.5, 2.0, -0.7), S.at(-1.0, 0.9, -5.6)],
    },
    dress(d: Day3) {
      art.again('win', windowCard(d));
      /* on Wednesday the whole school wants to win a microphone */
      blanks.sold(0, d === 'wed');
      gone.visible = false;
      clock(...hour(v, today(w, d), -4));
    },
  } satisfies Partial<BarnObj> & Record<string, any>);
  art.again('tag', guitarTag(0));
  o.dress(dressed(w.obj.day));
  void E;
  photograph(w, S);
  return S;
}
