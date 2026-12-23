// The Blue Heron: diner, and the place the whole town ends up in. Fern has run it since it stood on the other Main Street.
// Counter and eight stools, five booths, two tables, a kitchen behind the hatch. What people can do in here is in a/heron-life.ts.
import * as THREE from 'three';
import type { World, LightDef } from '../../core/world';
import type { Builder } from '../../gfx/builder';
import { glow, mat } from '../../gfx/materials';
import { E } from '../../core/engine';
import { A, type Loop } from '../../core/audio';
import { PI, rng, TAU, V } from '../../core/util';
import { shell, type Lot, type Shop, type When } from './shell';
import {
  bed,
  alive,
  Builder as B2,
  condiments,
  dressed,
  Ease,
  hour,
  lights,
  lum,
  M,
  many,
  meshOf,
  mug,
  part,
  rod,
  S_,
  shade,
  snd,
  stream,
  till,
  today,
  type Day3,
  type Till,
} from './a/parts';
import { bag, pasty, pie, type Pie } from './a/food';
import { heronArt, LINNEA, MUGS, paperFront, pieBoard, wallCalendar } from './a/heron-art';
import { photograph } from './a/photo';
export { heronLife } from './a/heron-life';
/** what w.obj.heron.obj holds. Points are in world coordinates */
export interface HeronObj {
  /** eight of them, left to right. `turn(i, a)` */
  stools: { n: number; at: THREE.Vector3[]; turn(i: number, a: number): void; spin(i: number, v?: number): void };
  /** 'heron.seat1' and so on; `off` is where you stand when you get up */
  seats: { p: THREE.Vector3; yaw: number; off: THREE.Vector3; turn?: (a: number) => void }[];
  juke: { p: THREE.Vector3; now: string | null; play(id: string): Loop; stop(): void; thump(): void };
  pies: { p: THREE.Vector3; show(k: Pie[]): void; light: LightDef };
  /** Fern's packing place: white paper, pasties, a bag */
  pack: {
    p: THREE.Vector3;
    at: THREE.Vector3[];
    one: THREE.Object3D[];
    show(n: number): void;
    bag(k: 'none' | 'open' | 'shut'): void;
    bagAt: THREE.Vector3;
  };
  mugs: { at: THREE.Vector3[]; names: string[]; linnea: number; p: THREE.Vector3 };
  photo: THREE.Vector3;
  /** 'Last One on the Pier', before it was a song */
  napkin: THREE.Vector3;
  burn: THREE.Vector3;
  phone: THREE.Vector3;
  cork: THREE.Vector3;
  gum: { p: THREE.Vector3; turn(): void };
  wheel: { p: THREE.Vector3; spin(v?: number): void };
  bell: { p: THREE.Vector3; ring(): void };
  flap: { p: THREE.Vector3; up: boolean; set(up: boolean): void };
  tap: { p: THREE.Vector3; on: boolean; run(on: boolean): void };
  till: Till;
  drip: THREE.Vector3;
  bird: THREE.Vector3;
  /** the lamps by group; `w.setLights('heron', false)` puts out all of them */
  lamps: { bar: LightDef; booths: LightDef; tables: LightDef; pie: LightDef; juke: LightDef; kitchen: LightDef };
  /** where a sheet of paper (0.5 x 0.67) can hang: `window` is seen from the street, `inside` is where Fern would put it, by the register */
  posters: { window: { p: THREE.Vector3; yaw: number }; inside: { p: THREE.Vector3; yaw: number } };
  /** good places for a camera: [from, look] */
  shots: Record<string, [THREE.Vector3, THREE.Vector3]>;
  /** Monday, Wednesday or Saturday: pies, paper, calendar, what the wooden heron wears */
  dress(d: Day3): void;
}
const BLUE = '#2c4a66',
  CREAM = '#e8dcc0',
  TEAL = '#4a7c80',
  GOLD = '#c8902c',
  PINE = '#e6a864';
/* the counter */
const TOP = 0.98,
  CZ = -7.2,
  SZ = -6.36,
  P0 = -9.3;
const stool = (i: number) => -1.62 + i * 0.68;
export function heron(w: World, l: Lot, v: When) {
  const lit = v !== 'final',
    dark = v !== 'day' && v !== 'dusk',
    art = heronArt(),
    L = {
      bar: glow('#fff', 1, { vc: true }),
      booths: glow('#fff', 1, { vc: true }),
      tables: glow('#fff', 1, { vc: true }),
      pie: glow('#fff', 1, { vc: true }),
      juke: glow('#fff', 1, { vc: true }),
      kitchen: glow('#fff', 1, { vc: true }),
    },
    lamps = {} as HeronObj['lamps'],
    at = {} as Record<string, THREE.Vector3>,
    seats: HeronObj['seats'] = [];
  let flapCol: any;
  const S = shell(
    w,
    l,
    {
      id: 'heron',
      name: 'Blue Heron',
      sub: 'diner. pie all day',
      w: 11,
      d: 12.5,
      bg: '#23405e',
      fg: '#f4e6c8',
      fl: 1,
      neon: ['Open', '#ff7a5c'],
      brick: '#b8c4c8',
      aw: ['#23405e', '#e8e0cc'],
      door: 3.9,
      lit,
      dark,
      open: lit,
      amb: 'diner',
      surf: 'tile',
      floor: mat('lino'),
      floorCol: '#d8ccb0',
      wallCol: '#ead9b4',
      ceilCol: '#e4dcc8',
      exposure: 1.08,
      see: 13,
    },
    (b, c) => {
      b.cast = false;
      room(b, c);
      counter(b, c);
      backbar(b, c);
      booths(b, c);
      walls(b, c);
      jukebox(b, c);
      kitchen(b, c);
      /* ---- lights */
      lamps.bar = c.light(1.5, 2.3, -6.9, '#ffd09a', 21, 8, { pri: 1.5 });
      lamps.booths = c.light(-2.7, 1.85, -1.7, '#ffc487', 13, 6.5, { pri: 1.1 });
      lamps.tables = c.light(0.1, 2.15, -3.9, '#ffdcae', 15, 8, { pri: 1.2 });
      /* a step in front of the glass: any nearer and the pies are nothing but light */
      lamps.pie = c.light(4.0, 1.5, -5.2, '#ffe2b0', 3.4, 3.8, { pri: 1.2 });
      lamps.juke = c.light(-4.2, 1.0, -7.9, '#ff8a4a', 6, 4.2, { pri: 1.1 });
      lamps.kitchen = c.light(1.6, 2.5, -10.6, '#e8f0dc', 13, 6.5, { pri: 0.9 });
      /* ---- places to stand */
      c.mark('counter', 3.72, -8.05, 0);
      c.mark('till', 3.72, -6.18, PI);
      c.mark('a', 3.95, -5.2, PI / 2);
      c.mark('b', -4.4, -7.95, PI);
      c.mark('c', 4.42, -1.75, PI / 2);
      c.mark('work', 0.9, -7.95, 0);
      c.mark('pack', 2.55, -7.95, 0);
      c.mark('hatch', 1.4, -8.3, PI);
      c.mark('stove', 1.6, -11.2, PI);
      c.mark('kitchen', 1.4, -10.55, 0);
      c.mark('photo', -3.6, -3.95, -PI / 2);
      c.mark('window', -1.6, 1.0, PI);
      seats.forEach((q, i) => w.mark('heron.seat' + (i + 1), q.p.x, q.p.z, q.yaw, q.p.y));
    },
  );
  /** somewhere to sit: x, z, which way you face, how high the feet are, and where you stand up to */
  function seat(c: Shop, x: number, z: number, yaw: number, y: number, ox: number, oz: number) {
    seats.push({ p: c.at(x, 0.012 + y, z), yaw: c.yaw(yaw), off: c.at(ox, 0.012, oz) });
  }

  // ---------- the room: panelling below, cream above, the wall with the hatch, and what feet have done to the floor
  function room(b: Builder, c: Shop) {
    const pine = mat('board', { rough: 0.62, bump: 0.5 }),
      rail = (x: number, y: number, z: number, W: number, D: number) => {
        b.use(M.wood(), '#8a5a34');
        b.box(x, y, z, W, 0.05, D);
        b.box(x, 0, z, W + (W < D ? 0.012 : 0), 0.09, D + (W < D ? 0 : 0.012));
      };
    b.use(pine, PINE);
    b.box(-5.24, 0, -4.7, 0.03, 1.05, 9.2);
    b.box(5.24, 0, -4.7, 0.03, 1.05, 9.2);
    rail(-5.232, 1.05, -4.7, 0.05, 9.2);
    rail(5.232, 1.05, -4.7, 0.05, 9.2);
    /* wall with hatch and swing door */
    const pl = mat('plaster'),
      hole = (x0: number, x1: number, y0: number, y1: number) => {
        b.use(pl, '#ead9b4');
        b.box((x0 + x1) / 2, y0, P0 - 0.06, x1 - x0, y1 - y0, 0.12);
      };
    hole(-5.25, -1.88, 0, c.H);
    hole(-1.88, -0.92, 2.08, c.H);
    b.use(M.paint(), '#5c7c82');
    for (const x of [-1.9, -0.9]) b.box(x, 0, P0 - 0.06, 0.05, 2.12, 0.17);
    b.box(-1.4, 2.075, P0 - 0.06, 1.05, 0.06, 0.17);
    hole(-0.92, 0.3, 0, c.H);
    hole(0.3, 2.6, 0, 1.06);
    hole(0.3, 2.6, 1.82, c.H);
    hole(2.6, 5.25, 0, c.H);
    b.solid(-3.56, 0, P0 - 0.06, 3.38, 3.2, 0.14);
    b.solid(2.17, 0, P0 - 0.06, 6.16, 3.2, 0.14);
    b.use(pine, PINE);
    b.box(-4.0, 0, P0 + 0.012, 2.5, 1.05, 0.03);
    rail(-4.0, 1.05, P0 + 0.018, 2.5, 0.05);
    /* the low wall that ends the counter */
    b.use(pine, PINE);
    b.box(-2.72, 0, -8.42, 0.1, 1.0, 1.76);
    b.use(M.wood(), '#8a5a34');
    b.box(-2.72, 1.0, -8.42, 0.16, 0.035, 1.8, { r: 0.01 });
    b.solid(-2.72, 0, -8.42, 0.12, 1.04, 1.8, { nocam: true });
    b.box(-2.72, 0, -7.2, 0.12, TOP, 0.6);
    b.solid(-2.72, 0, -7.2, 0.12, TOP, 0.6, { nocam: true });
    /* the way people walk: from the door to the till, along the stools, to the jukebox */
    const worn = (x: number, z: number, W: number, D: number, turn = 0) =>
      shade(b, x, z, W, D, { c: '#6a5638', k: 0.3, edge: 0.32, turn, y: 0.0145 });
    worn(3.8, -1.4, 0.7, 2.4);
    worn(3.4, -4.1, 0.6, 3.2, 0.12);
    worn(0.7, -5.75, 6.0, 0.4);
    worn(-3.5, -6.6, 0.5, 1.9, 0.5);
    /* where a leg of something stood for thirty years */
    shade(b, 0.35, -4.9, 0.5, 0.5, { c: '#f0e8d0', k: 0.3, edge: 0.05, y: 0.0142 });
    /* the mat, and boots drying on last week's news */
    b.use(M.dull(), '#2c2a28');
    b.box(3.9, 0.012, -0.72, 1.05, 0.012, 0.7, { r: 0.004 });
    for (let i = 0; i < 9; i++) (b.col('#3a3632'), b.box(3.45 + i * 0.112, 0.024, -0.72, 0.05, 0.004, 0.62));
    /* ceiling: the stain, older than some of the customers */
    b.push()
      .t(-2.05, c.H - 0.004, -7.15)
      .rx(PI);
    shade(b, 0, 0, 0.5, 0.42, { c: '#7a4f1e', k: 0.3, edge: 0.16, y: 0 });
    b.pop();
  }

  // ---------- the counter, the stools' feet, the till's place
  function counter(b: Builder, c: Shop) {
    const x0 = -1.92,
      x1 = 5.24,
      m = (x0 + x1) / 2,
      W = x1 - x0;
    b.use(M.paint(), BLUE);
    b.box(m, 0.1, CZ + 0.17, W, TOP - 0.14, 0.12);
    b.box(x0 + 0.05, 0.1, CZ - 0.02, 0.1, TOP - 0.14, 0.5);
    b.col('#1a1c1e');
    b.box(m, 0, CZ + 0.12, W, 0.1, 0.1);
    b.col(CREAM);
    for (let i = 0; i <= 14; i++) b.box(x0 + 0.03 + (i * (W - 0.06)) / 14, 0.16, CZ + 0.236, 0.045, TOP - 0.26, 0.016);
    for (const y of [0.13, 0.86]) (b.use(M.chrome(), '#b8b8b2'), b.box(m, y, CZ + 0.238, W, 0.028, 0.022));
    /* laminate, worn pale where elbows go, with a steel edge */
    b.use(M.laminate(), '#d8cca8');
    b.box(m, TOP - 0.036, CZ - 0.005, W + 0.02, 0.036, 0.66);
    b.use(M.chrome(), '#c4c2ba');
    b.box(m, TOP - 0.042, CZ + 0.33, W + 0.03, 0.045, 0.014);
    b.box(x0 - 0.012, TOP - 0.042, CZ - 0.005, 0.014, 0.045, 0.67);
    /* on Fern's side: shelves */
    b.use(M.paint(), '#d8ccac');
    for (const y of [0.1, 0.5]) b.box(m, y, CZ - 0.13, W, 0.022, 0.42);
    for (let i = 0; i <= 5; i++) b.box(x0 + 0.02 + (i * (W - 0.04)) / 5, 0.1, CZ - 0.13, 0.024, TOP - 0.14, 0.42);
    const r = rng(41);
    for (let i = 0; i < 5; i++)
      for (const y of [0.122, 0.522]) {
        const x = x0 + 0.72 + i * 1.43;
        const k = (i * 2 + (y > 0.3 ? 1 : 0)) % 4;
        if (k === 0) for (const s of [-0.34, -0.04, 0.27]) stack(b, x + s, y, CZ - 0.16, 7 + ((r() * 6) | 0));
        else if (k === 1) for (let j = 0; j < 8; j++) tumbler(b, x - 0.42 + (j % 4) * 0.095, y, CZ - 0.24 + (j >> 2) * 0.1);
        else if (k === 2) {
          b.use(M.dull(), '#c8b48c');
          b.box(x - 0.15, y, CZ - 0.16, 0.42, 0.24, 0.3);
          b.col('#e8e0cc');
          b.box(x + 0.32, y, CZ - 0.16, 0.24, 0.14, 0.24);
        } else {
          b.use(M.dull(), '#7a3a2c');
          b.box(x, y, CZ - 0.14, 0.5, 0.2, 0.3);
          b.col('#e8dcc0');
          for (let j = 0; j < 5; j++) b.box(x - 0.2 + j * 0.1, y + 0.2, CZ - 0.14, 0.08, 0.05, 0.26);
        }
      }
    b.solid(m, 0, CZ, W, TOP, 0.66, { nocam: true });
    /* foot rail */
    b.use(M.chrome(), '#b4b2aa');
    b.bar(x0 + 0.05, 0.232, SZ - 0.36, 3.6, 0.232, SZ - 0.36, 0.021, 8);
    for (const x of [-1.7, 0.05, 1.75, 3.45]) b.bar(x, 0.232, SZ - 0.36, x, 0.2, CZ + 0.24, 0.012, 6);
    /* stools: what does not turn */
    for (let i = 0; i < 8; i++) {
      const x = stool(i);
      b.use(M.chrome(), '#b0aea6');
      b.lathe(
        x,
        0.012,
        SZ,
        [
          [0.17, 0],
          [0.165, 0.014],
          [0.06, 0.03],
          [0.034, 0.05],
          [0.034, 0.6],
        ],
        16,
      );
      const p = b.world(x, 0, SZ);
      b.phys!.cyl(p.x, p.z, 0.17, p.y, p.y + 0.27);
      b.phys!.cyl(p.x, p.z, 0.17, p.y + 0.27, p.y + 0.68, { nocam: true });
      shade(b, x, SZ, 0.24, 0.24, { k: 0.42 });
      seat(c, x, SZ, PI, 0.262, x, SZ + 0.52);
    }
    shade(b, m, CZ + 0.32, W, 0.16, { k: 0.42 });
    /* places laid: napkins and friends, a menu, two cups that belong to somebody */
    for (const x of [-0.6, 1.5]) condiments(b, x, TOP, CZ + 0.02, 0);
    at.burn = c.at(1.02, TOP, CZ + 0.2);
    art.flat(b, 'burn', 1.02, TOP + 0.0012, CZ + 0.2, 0.052, 0.35);
    art.flat(b, 'plate', 1.02, TOP + 0.0015, CZ + 0.135, 0.13, 0);
    mug(b, 1.92, TOP, CZ + 0.1, 0.6, '#b8883a', { coffee: true });
    /* the paper, the plate for the change, the box for the roof */
    art.flat(b, 'paper', 3.12, TOP + 0.004, CZ + 0.05, 0.27, 0.22);
    b.use(M.dull(), '#d8ceb4');
    b.push()
      .t(3.12, TOP, CZ + 0.05)
      .ry(0.22);
    b.box(0, 0, 0, 0.275, 0.0035, 0.365);
    b.pop();
    b.use(M.glass(), '#e8f0ec');
    b.cyl(3.44, TOP, CZ - 0.12, 0.052, 0.052, 0.15, 14);
    b.use(M.chrome(), '#a8643a');
    b.cyl(3.44, TOP + 0.002, CZ - 0.12, 0.048, 0.048, 0.04, 14);
    art.wrap(b, 'roof', 3.44, TOP + 0.05, CZ - 0.12, 0.0535, 0.045, 1.7);
    /* the register: brown steel, forty years old, one key worn blank */
    const X = 4.62,
      Z = CZ - 0.04;
    b.use(M.paint(), '#5c3a26');
    b.box(X, TOP + 0.1, Z, 0.42, 0.14, 0.4, { r: 0.02 });
    b.box(X, TOP + 0.24, Z + 0.09, 0.42, 0.2, 0.2, { r: 0.03 });
    b.box(X, TOP, Z, 0.42, 0.1, 0.4, { r: 0.008 });
    b.use(M.chrome(), '#b8b2a0');
    b.box(X, TOP + 0.235, Z + 0.05, 0.43, 0.012, 0.32, { r: 0.004 });
    b.box(X, TOP + 0.3, Z + 0.194, 0.3, 0.1, 0.008, { r: 0.003 });
    b.use(M.gloss(), '#15140f');
    b.box(X, TOP + 0.315, Z + 0.199, 0.26, 0.07, 0.004);
    b.push()
      .t(X, TOP + 0.21, Z - 0.1)
      .rx(0.32);
    for (let i = 0; i < 24; i++) {
      b.use(M.gloss(), i % 6 === 5 ? '#a8281c' : i === 8 ? '#b8b09c' : '#e8e0cc');
      b.box(-0.155 + (i % 6) * 0.062, 0.02, -0.1 + Math.floor(i / 6) * 0.055, 0.04, 0.02, 0.036, { r: 0.006 });
    }
    b.pop();
    art.pic(b, 'checks', X, TOP + 0.5, Z + 0.1, 0.34);
    b.use(M.wood(), '#8a6a44');
    b.box(X, TOP + 0.44, Z + 0.09, 0.05, 0.03, 0.05);
    /* Fern's roof bucket */
    b.use(M.gloss(), '#c8d0c8');
    b.lathe(
      -1.62,
      TOP,
      CZ - 0.03,
      [
        [0.1, 0],
        [0.112, 0.01],
        [0.122, 0.17],
        [0.128, 0.176],
        [0.12, 0.178],
        [0.11, 0.02],
        [0.001, 0.018],
      ],
      20,
    );
    b.col('#2c4a66');
    b.lathe(
      -1.62,
      TOP + 0.171,
      CZ - 0.03,
      [
        [0.122, 0],
        [0.13, 0.004],
        [0.122, 0.009],
      ],
      20,
    );
    b.col('#4a5a5c');
    b.cyl(-1.62, TOP + 0.09, CZ - 0.03, 0.113, 0.113, 0.001, 18);
    art.wrap(b, 'temp', -1.62, TOP + 0.045, CZ - 0.03, 0.119, 0.062, 1.35);
    at.drip = c.at(-1.62, TOP + 0.09, CZ - 0.03);
    /* a menu standing up, a cake dome */
    b.push()
      .t(0.2, TOP, CZ + 0.06)
      .ry(-0.3);
    b.use(M.gloss(), '#23405e');
    b.box(0, 0, 0, 0.17, 0.25, 0.012);
    art.pic(b, 'held', 0, 0.125, 0.0068, 0.16);
    b.pop();
    b.use(M.gloss(), '#e4dac4');
    b.lathe(
      2.5,
      TOP,
      CZ - 0.08,
      [
        [0.07, 0],
        [0.03, 0.02],
        [0.03, 0.07],
        [0.15, 0.085],
        [0.152, 0.095],
        [0.001, 0.095],
      ],
      20,
    );
    b.use(M.dull(), '#7a4a24');
    for (let i = 0; i < 6; i++)
      b.lathe(
        2.5 + Math.sin(i * 1.05) * 0.078,
        TOP + 0.096,
        CZ - 0.08 + Math.cos(i * 1.05) * 0.078,
        [
          [0.036, 0],
          [0.043, 0.012],
          [0.034, 0.03],
          [0.012, 0.03],
          [0.012, 0.004],
        ],
        10,
      );
    b.use(M.glass(), '#f0f4f0');
    b.lathe(
      2.5,
      TOP + 0.096,
      CZ - 0.08,
      [
        [0.138, 0],
        [0.138, 0.06],
        [0.11, 0.11],
        [0.05, 0.135],
        [0.012, 0.14],
        [0.016, 0.16],
        [0.001, 0.168],
      ],
      18,
    );
  }
  function stack(b: Builder, x: number, y: number, z: number, n: number) {
    b.use(M.gloss(), '#ece4d2');
    const p: number[][] = [[0.06, 0]];
    for (let i = 0; i < n; i++) p.push([0.105, 0.012 + i * 0.013], [0.108, 0.016 + i * 0.013], [0.1, 0.019 + i * 0.013]);
    p.push([0.001, 0.014 + n * 0.013]);
    b.lathe(x, y, z, p, 14);
  }
  function tumbler(b: Builder, x: number, y: number, z: number) {
    b.use(M.glass(), '#dce8e4');
    b.lathe(
      x,
      y,
      z,
      [
        [0.036, 0],
        [0.03, 0.12],
        [0.001, 0.12],
      ],
      10,
    );
  }

  // ---------- behind it: shelf, coffee, the hatch, the mugs, the bird
  function backbar(b: Builder, c: Shop) {
    b.use(M.paint(), '#d8ccac');
    b.box(2.72, 0.08, P0 + 0.24, 4.9, 0.8, 0.46);
    b.col('#2a2622');
    b.box(2.72, 0, P0 + 0.2, 4.9, 0.08, 0.4);
    for (let i = 0; i < 8; i++) {
      b.use(M.paint(), i % 2 ? '#dcd2b4' : '#e0d6ba');
      b.box(0.58 + i * 0.612, 0.13, P0 + 0.475, 0.57, 0.7, 0.012, { r: 0.004 });
      b.use(M.chrome(), '#a8a498');
      b.box(0.58 + i * 0.612 + (i % 2 ? -0.22 : 0.22), 0.64, P0 + 0.49, 0.016, 0.11, 0.02, { r: 0.004 });
    }
    b.use(M.chrome(), '#9ca09a');
    b.box(2.72, 0.88, P0 + 0.25, 4.94, 0.03, 0.52);
    b.solid(2.72, 0, P0 + 0.24, 4.94, 0.92, 0.5, { nocam: true });
    /* the shelf of the hatch, cut back where the tap comes up, and two lamps to keep things warm */
    b.box(0.57, 1.055, P0 - 0.14, 0.58, 0.022, 0.32);
    b.box(1.74, 1.055, P0 - 0.02, 1.76, 0.022, 0.56);
    b.box(1.45, 1.8, P0 - 0.02, 2.34, 0.02, 0.2);
    for (const x of [1.15, 1.95]) {
      b.use(M.chrome(), '#a8a49a');
      b.lathe(
        x,
        1.56,
        P0 - 0.02,
        [
          [0.085, 0],
          [0.09, 0.012],
          [0.04, 0.1],
          [0.012, 0.13],
          [0.012, 0.24],
        ],
        14,
      );
      lum(b, L.kitchen, '#ff8a3a', 2.2);
      b.cyl(x, 1.562, P0 - 0.02, 0.0001, 0.08, 0.02, 14);
    }
    /* an order waiting: a plate, a pie with a flag in it */
    pie(b, 0.98, 1.078, P0 + 0.08, 'apple', 0.72, 2.4);
    stack(b, 1.36, 1.077, P0 - 0.05, 4);
    b.use(M.brass(), '#d8b060');
    b.lathe(
      2.28,
      1.077,
      P0 + 0.12,
      [
        [0.052, 0],
        [0.052, 0.008],
        [0.046, 0.012],
        [0.04, 0.036],
        [0.02, 0.05],
        [0.004, 0.053],
        [0.007, 0.064],
        [0.001, 0.068],
      ],
      16,
    );
    at.bell = c.at(2.28, 1.13, P0 + 0.12);
    at.wheel = c.at(0.62, 1.62, P0 + 0.16);
    b.use(M.chrome(), '#b0aca0');
    b.bar(0.62, 1.62, P0 + 0.16, 0.62, 1.86, P0 + 0.16, 0.008, 6);
    b.bar(0.62, 1.86, P0 + 0.16, 0.62, 1.86, P0, 0.008, 6);
    /* steel sink at the left end, a tap with a neck */
    const tx = 0.62,
      tz = P0 + 0.26;
    b.use(M.dull(), '#3c4040');
    b.box(tx, 0.9105, tz, 0.4, 0.002, 0.32);
    b.use(M.chrome(), '#c0beb6');
    for (const s of [1, -1]) (b.box(tx + s * 0.205, 0.905, tz, 0.022, 0.014, 0.36), b.box(tx, 0.905, tz + s * 0.17, 0.43, 0.014, 0.022));
    b.tube(
      [
        [tx, 0.91, P0 + 0.06],
        [tx, 1.1, P0 + 0.06],
        [tx, 1.16, P0 + 0.1],
        [tx, 1.16, P0 + 0.17],
        [tx, 1.12, P0 + 0.2],
      ],
      0.011,
      8,
    );
    for (const s of [1, -1])
      (b.bar(tx + s * 0.07, 0.91, P0 + 0.06, tx + s * 0.07, 0.95, P0 + 0.06, 0.012, 8),
        b.bar(tx + s * 0.05, 0.955, P0 + 0.06, tx + s * 0.1, 0.955, P0 + 0.08, 0.007, 6));
    at.tap = c.at(tx, 1.12, P0 + 0.2);
    /* the coffee machine: two pots, regular and the brave kind */
    const mx = 3.35;
    b.use(M.chrome(), '#b8b6ae');
    b.box(mx, 0.91, P0 + 0.25, 0.46, 0.05, 0.36, { r: 0.01 });
    b.box(mx, 0.96, P0 + 0.13, 0.46, 0.4, 0.12, { r: 0.01 });
    b.box(mx, 1.22, P0 + 0.24, 0.46, 0.15, 0.34, { r: 0.02 });
    b.use(M.paint(), '#1c1a18');
    for (const s of [-0.11, 0.11]) {
      b.cyl(mx + s, 0.96, P0 + 0.29, 0.075, 0.075, 0.008, 14);
      b.cyl(mx + s, 1.165, P0 + 0.29, 0.05, 0.06, 0.055, 12);
    }
    b.box(mx, 1.225, P0 + 0.413, 0.2, 0.05, 0.004);
    lum(b, L.bar, '#ff3a1c', 3);
    b.box(mx + 0.15, 1.245, P0 + 0.411, 0.016, 0.016, 0.008);
    for (const [s, col] of [
      [-0.11, '#5a3418'],
      [0.11, '#e0702a'],
    ] as [number, string][]) {
      b.use(M.gloss(), '#2a1408');
      b.lathe(
        mx + s,
        0.968,
        P0 + 0.29,
        [
          [0.055, 0],
          [0.072, 0.03],
          [0.066, 0.075],
          [0.001, 0.08],
        ],
        14,
      );
      b.use(M.glass(), '#f0f0ea');
      b.lathe(
        mx + s,
        0.968,
        P0 + 0.29,
        [
          [0.057, 0],
          [0.076, 0.03],
          [0.07, 0.08],
          [0.042, 0.125],
          [0.046, 0.14],
        ],
        14,
      );
      b.use(M.gloss(), col);
      b.tube(
        [
          [mx + s, 1.1, P0 + 0.33],
          [mx + s, 1.105, P0 + 0.39],
          [mx + s, 1.06, P0 + 0.41],
          [mx + s, 1.0, P0 + 0.39],
        ],
        0.011,
        6,
      );
      b.cyl(mx + s, 1.086, P0 + 0.29, 0.045, 0.045, 0.018, 12);
    }
    at.coffee = c.at(mx, 1.1, P0 + 0.3);
    /* the milkshake mixer, glasses, cups, the kitchen radio */
    b.use(M.gloss(), '#8ec0a8');
    b.box(3.98, 0.91, P0 + 0.24, 0.17, 0.035, 0.2, { r: 0.012 });
    b.box(3.98, 0.94, P0 + 0.17, 0.09, 0.36, 0.07, { r: 0.02 });
    b.box(3.98, 1.28, P0 + 0.22, 0.13, 0.13, 0.19, { r: 0.04 });
    b.use(M.chrome(), '#c8c6be');
    b.lathe(
      3.98,
      0.945,
      P0 + 0.28,
      [
        [0.038, 0],
        [0.05, 0.17],
        [0.053, 0.175],
      ],
      14,
    );
    b.bar(3.98, 1.1, P0 + 0.28, 3.98, 1.3, P0 + 0.28, 0.006, 5);
    for (let i = 0; i < 12; i++) tumbler(b, 4.24 + (i % 4) * 0.082, 0.912, P0 + 0.14 + Math.floor(i / 4) * 0.085);
    for (let i = 0; i < 6; i++) mug(b, 4.7 + (i % 3) * 0.1, 0.912, P0 + 0.16 + (i > 2 ? 0.12 : 0), i * 1.1, '#ece4d2', { ring: false });
    b.use(M.wood(), '#7a4a2a');
    b.box(5.02, 0.91, P0 + 0.24, 0.32, 0.2, 0.17, { r: 0.02 });
    b.use(M.cloth(), '#c8b088');
    b.box(4.95, 0.93, P0 + 0.326, 0.15, 0.15, 0.004);
    lum(b, L.bar, '#ffc060', 1.5);
    b.box(5.1, 1.0, P0 + 0.326, 0.09, 0.05, 0.004);
    at.radio = c.at(5.02, 1.0, P0 + 0.3);
    /* signs up there */
    b.use(M.wood(), '#4a3220');
    b.box(3.86, 1.755, P0 + 0.012, 2.06, 0.9, 0.03, { r: 0.008 });
    art.pic(b, 'menu', 3.86, 2.205, P0 + 0.03, 1.96);
    b.use(M.wood(), '#6a4a2c');
    b.push()
      .t(2.86, 0.91, P0 + 0.13)
      .rx(-0.16);
    b.box(0, 0, -0.012, 0.44, 0.3, 0.018);
    art.pic(b, 'pie', 0, 0.15, 0.001, 0.4);
    b.pop();
    b.use(M.dull(), '#e8e0cc');
    b.box(-0.3, 2.38, P0 + 0.004, 0.84, 0.17, 0.006);
    art.pic(b, 'hurry', -0.3, 2.465, P0 + 0.009, 0.82);
    /* the clock from the dairy */
    b.use(M.chrome(), '#b8b4a8');
    b.push()
      .t(2.62, 2.48, P0)
      .rx(PI / 2);
    b.cyl(0, 0, 0, 0.19, 0.18, 0.045, 28);
    b.pop();
    {
      const u = art.cells.clock.u;
      b.use(art.mat);
      const n = 28,
        z = P0 + 0.046,
        m = b.v(2.62, 2.48, z, 0, 0, 1, (u[0] + u[2]) / 2, (u[1] + u[3]) / 2);
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * TAU,
          q = b.v(
            2.62 + Math.cos(a) * 0.168,
            2.48 + Math.sin(a) * 0.168,
            z,
            0,
            0,
            1,
            u[0] + (u[2] - u[0]) * (0.5 + 0.5 * Math.cos(a)),
            u[1] + (u[3] - u[1]) * (0.5 + 0.5 * Math.sin(a)),
          );
        if (i) b.tri(m, q - 1, q);
      }
    }
    mugs(b, c);
    bird(b, c);
    /* pendant lamps, harvest gold */
    for (const x of [-1.25, 0.6, 2.45, 4.25]) pendant(b, x, 2.02, CZ + 0.04, L.bar, GOLD, c.H);
  }
  function pendant(b: Builder, x: number, y: number, z: number, g: THREE.Material, col: string, H: number, k = 1) {
    b.use(M.dull(), '#2a2622');
    b.bar(x, y + 0.2 * k, z, x, H, z, 0.005, 4);
    b.use(M.paint(), col);
    b.lathe(
      x,
      y,
      z,
      [
        [0.184 * k, 0.013],
        [0.19 * k, 0],
        [0.192 * k, 0.012],
        [0.15 * k, 0.09 * k],
        [0.06 * k, 0.18 * k],
        [0.03, 0.22 * k],
        [0.001, 0.23 * k],
      ],
      20,
    );
    lum(b, g, '#ffcf90', 1.7);
    b.surf(
      20,
      2,
      (u, q) => [x + Math.sin(u * TAU) * (0.186 - 0.14 * q) * k, y + 0.012 + 0.13 * q * k, z + Math.cos(u * TAU) * (0.186 - 0.14 * q) * k],
      { flip: true, shade: (_, q) => 0.5 + q },
    );
    lum(b, g, '#fff0d0', 3.4);
    b.sphere(x, y + 0.075 * k, z, 0.036, 0.042, 0.036, 10, 7);
  }
  function mugs(b: Builder, c: Shop) {
    const X = -0.32,
      Y = 1.72,
      z = P0 + 0.012;
    b.use(M.wood(), '#7a5230');
    b.box(X, 1.14, z, 1.16, 0.72, 0.024, { r: 0.006 });
    const cols = ['#8c5a34', '#e0d6bc', '#b8883a', '#5a6e5c', '#3a5a78', '#a8482c', '#d8ccac', '#6a4a5a', '#c8b48c', '#4a5a48', '#e4dcc8', '#9a7a4a'],
      r = rng(20);
    at.mugsP = c.at(X, 1.5, z);
    for (let i = 0; i < 24; i++) {
      const x = X - 0.49 + (i % 8) * 0.14,
        y = Y - Math.floor(i / 8) * 0.225,
        me = i === LINNEA;
      at['mug' + i] = c.at(x, y, z + 0.07);
      b.use(M.brass(), '#b89850');
      b.tube(
        [
          [x, y + 0.075, z + 0.012],
          [x, y + 0.075, z + 0.045],
          [x, y + 0.088, z + 0.06],
        ],
        0.0035,
        5,
      );
      art.pic(b, 'mug' + i, x, y - 0.088, z + 0.0135, 0.118);
      if (i === 21) continue; /* a guest has it */
      b.push()
        .t(x, y + 0.012, z + 0.062)
        .ry(me ? 1.0 : r.r(0.75, 1.15))
        .rz(PI / 2)
        .t(0, -0.046, 0);
      mug(b, 0, 0, 0, 0, me ? '#f2eee2' : cols[(i * 5) % 12], { ring: !me, h: 0.09, r: 0.038 });
      if (me) {
        b.use(M.gloss(), '#e0b03c');
        b.lathe(
          0,
          0.07,
          0,
          [
            [0.0382, 0],
            [0.0386, 0.003],
            [0.0382, 0.006],
          ],
          14,
        );
      }
      b.pop();
    }
  }
  /* carved by a customer who could not pay: life size, or nearly */
  function bird(b: Builder, c: Shop) {
    const X = 1.45,
      Y = 1.93,
      Z = P0 + 0.17;
    b.use(M.wood(), '#6a4628');
    b.box(X, Y - 0.03, P0 + 0.15, 1.3, 0.03, 0.3, { r: 0.006 });
    for (const s of [1, -1]) b.box(X + s * 0.45, Y - 0.15, P0 + 0.07, 0.03, 0.12, 0.14, { r: 0.01 });
    b.push().t(X - 0.12, Y, Z);
    b.col('#8a6238');
    b.cyl(0.03, 0, 0, 0.13, 0.12, 0.022, 14);
    const W = M.dull();
    b.use(W, '#6a5a34');
    b.tube(
      [
        [0.0, 0.02, 0.02],
        [0.012, 0.2, 0.02],
        [-0.004, 0.36, 0.01],
      ],
      0.0085,
      6,
    );
    b.tube(
      [
        [0.07, 0.02, -0.02],
        [0.05, 0.2, -0.02],
        [0.03, 0.36, -0.01],
      ],
      0.0085,
      6,
    );
    /* body, along x: tail to the left, chest to the right */
    b.use(W, '#58728a');
    b.push().t(0.02, 0.43, 0).rz(0.32);
    b.surf(
      16,
      12,
      (u, q) => {
        const a = u * TAU,
          t = q * 2 - 1,
          k = Math.pow(Math.max(0, 1 - t * t), 0.62) * (t < 0 ? 0.75 + 0.25 * (1 + t) : 1);
        return [t * 0.23, Math.cos(a) * 0.088 * k, Math.sin(a) * 0.072 * k];
      },
      { closed: true, shade: (u, q) => 0.84 + 0.3 * Math.cos(u * TAU) * 0.4 - (Math.sin(q * 34 + Math.sin(u * TAU) * 2) > 0.72 ? 0.2 : 0) },
    );
    /* wing feathers: three rows cut with a gouge */
    for (const s of [1, -1])
      for (let i = 0; i < 9; i++) {
        b.col(i % 2 ? '#4a6278' : '#64809a');
        b.push().t(-0.2 + (i % 5) * 0.045, 0.03 - Math.floor(i / 5) * 0.034, s * (0.066 + 0.004 * (i % 2)));
        b.box(0, 0, 0, 0.1, 0.022, 0.008, { r: 0.004 });
        b.pop();
      }
    b.pop();
    /* neck: a question that has been asked before */
    b.use(W, '#8a9cac');
    const n: number[][] = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      n.push([0.2 + 0.075 * Math.sin(t * PI * 1.75 + 0.5) - 0.03 * t, 0.47 + t * 0.4, 0]);
    }
    b.tube(n, (t) => 0.044 - 0.021 * t, 10);
    const h = n[16];
    b.use(W, '#ece6d6');
    b.sphere(h[0] + 0.02, h[1] + 0.012, 0, 0.046, 0.031, 0.027, 12, 8);
    b.col('#1c2228');
    for (const s of [1, -1])
      b.tube(
        [
          [h[0] + 0.03, h[1] + 0.026, s * 0.022],
          [h[0] - 0.03, h[1] + 0.028, s * 0.02],
          [h[0] - 0.13, h[1] + 0.006, s * 0.008],
        ],
        (t) => 0.009 * (1 - t * 0.8),
        5,
      );
    b.use(M.gloss(), '#e8c040');
    for (const s of [1, -1]) b.sphere(h[0] + 0.036, h[1] + 0.013, s * 0.024, 0.0065, 0.0065, 0.005, 8, 6);
    b.col('#101010');
    for (const s of [1, -1]) b.sphere(h[0] + 0.038, h[1] + 0.013, s * 0.0285, 0.0032, 0.0032, 0.002, 6, 5);
    b.use(W, '#d8a43c');
    b.tube(
      [
        [h[0] + 0.05, h[1] + 0.008, 0],
        [h[0] + 0.21, h[1] - 0.012, 0],
      ],
      (t) => 0.0145 * (1 - t) + 0.001,
      8,
    );
    b.pop();
    at.bird = c.at(X + 0.1, Y + 0.55, Z);
    at.birdHead = c.at(X - 0.12 + h[0], Y + h[1], Z);
    at.birdNeck = c.at(X - 0.12 + 0.21, Y + 0.5, Z);
  }

  // ---------- five booths, two tables
  function bench(b: Builder, x: number, z: number, yaw: number, back: 1 | 2, tape = false) {
    /* origin in the middle of the back; the seat looks at +z. 1.24 wide */
    const W = 1.24;
    b.push().t(x, 0, z).ry(yaw);
    b.use(M.wood(), '#6a4428');
    b.box(0, 0.012, 0, W + 0.04, 1.08, 0.05);
    for (const s of [1, -1]) b.box(s * (W / 2 + 0.012), 0.012, back > 1 ? 0 : 0.14, 0.026, 0.95, back > 1 ? 0.5 : 0.36);
    b.box(0, 1.09, 0, W + 0.06, 0.03, 0.09, { r: 0.012 });
    for (const s of back > 1 ? [1, -1] : [1]) {
      b.push().ry(s > 0 ? 0 : PI);
      b.use(M.dull(), '#2a2420');
      b.box(0, 0.012, 0.28, W - 0.04, 0.26, 0.4);
      b.use(M.vinyl(), TEAL);
      b.box(0, 0.27, 0.285, W, 0.19, 0.48, { r: 0.045 });
      /* the back: eight channels */
      for (let i = 0; i < 8; i++) b.box(-W / 2 + (i + 0.5) * (W / 8), 0.47, 0.062, W / 8 - 0.004, 0.57, 0.075, { r: 0.03 });
      if (tape && s > 0) {
        b.use(M.dull(), '#a4a8a6');
        b.push().t(0.2, 0.4615, 0.33).ry(0.4);
        b.box(0, 0, 0, 0.2, 0.0015, 0.05);
        b.pop();
        b.push().t(0.24, 0.462, 0.3).ry(-0.5);
        b.box(0, 0, 0, 0.17, 0.0015, 0.05);
        b.pop();
      }
      b.pop();
    }
    /* what stops people: the seat, a little too high to be climbed by accident, and the back */
    b.solid(0, 0, back > 1 ? 0 : 0.26, W, 0.5, back > 1 ? 1.04 : 0.52, { nocam: true });
    b.solid(0, 0, 0, W, 1.12, 0.14, { nocam: true });
    shade(b, 0, back > 1 ? 0 : 0.26, W, back > 1 ? 1.0 : 0.5, { k: 0.42 });
    b.pop();
  }
  function booth(b: Builder, x: number, z: number, yaw: number) {
    b.push().t(x, 0, z).ry(yaw);
    /* table: origin in the middle; benches at ±z, the wall at -x */
    b.use(M.laminate(), '#e0d4b4');
    b.box(0, 0.715, 0, 1.22, 0.032, 0.74, { r: 0.004 });
    b.use(M.chrome(), '#bcbab2');
    for (const s of [1, -1]) b.box(0, 0.712, s * 0.371, 1.235, 0.038, 0.01);
    b.box(0.616, 0.712, 0, 0.01, 0.038, 0.75);
    b.cyl(0.18, 0.012, 0, 0.032, 0.032, 0.7, 12);
    b.lathe(
      0.18,
      0.012,
      0,
      [
        [0.24, 0],
        [0.235, 0.014],
        [0.05, 0.035],
        [0.032, 0.05],
      ],
      18,
    );
    b.solid(0, 0.3, 0, 1.2, 0.45, 0.72, { nocam: true });
    condiments(b, -0.47, 0.747, 0.02, 1.4);
    for (const [px, s, a] of [
      [0.24, 1, 0.04],
      [0.26, -1, -0.06],
    ])
      art.flat(b, 'mat', px, 0.7478, s * 0.225, 0.36, (s > 0 ? 0 : PI) + a);
    b.pop();
  }
  function booths(b: Builder, c: Shop) {
    b.cast = true;
    /* three at the window */
    for (const [i, x] of [-5.17, -3.335, -1.5, 0.335].entries()) bench(b, x, -0.84, i === 3 ? -PI / 2 : PI / 2, i === 1 || i === 2 ? 2 : 1, i === 1);
    /* two on the left */
    for (const [i, z] of [-2.12, -3.955, -5.79].entries()) bench(b, -4.6, z, i === 0 ? PI : 0, i === 1 ? 2 : 1, i === 2);
    b.cast = false;
    const X = [-4.25, -2.418, -0.583],
      Z = [-3.04, -4.87];
    X.forEach((x, i) => {
      booth(b, x, -0.84, -PI / 2);
      pendant(b, x, 1.72, -0.84, L.booths, i === 1 ? '#a8482c' : GOLD, c.H, 0.86);
      for (const [s, z] of [
        [-1, -0.5],
        [-1, -1.12],
        [1, -0.5],
        [1, -1.12],
      ])
        seat(c, x + s * 0.6, z, s < 0 ? PI / 2 : -PI / 2, 0, x + s * 0.3, -1.95);
    });
    Z.forEach((z) => {
      booth(b, -4.6, z, 0);
      pendant(b, -4.6, 1.72, z, L.booths, GOLD, c.H, 0.86);
      for (const [s, x] of [
        [1, -4.9],
        [1, -4.3],
        [-1, -4.9],
        [-1, -4.3],
      ])
        seat(c, x, z + s * 0.6, s > 0 ? PI : 0, 0, -3.55, z + s * 0.3);
    });
    /* two round tables. One is taken: the cards may not be touched */
    for (const [i, x, z] of [
      [0, 1.75, -3.35],
      [1, -1.55, -4.05],
    ]) {
      b.use(M.laminate(), '#e0d4b4');
      b.cyl(x, 0.725, z, 0.46, 0.46, 0.028, 28);
      b.use(M.chrome(), '#b8b6ae');
      b.lathe(
        x,
        0.718,
        z,
        [
          [0.455, 0],
          [0.468, 0.004],
          [0.468, 0.034],
          [0.458, 0.037],
        ],
        28,
      );
      b.cyl(x, 0.012, z, 0.035, 0.035, 0.71, 12);
      b.lathe(
        x,
        0.012,
        z,
        [
          [0.28, 0],
          [0.27, 0.016],
          [0.06, 0.04],
          [0.035, 0.07],
        ],
        20,
      );
      const p = b.world(x, 0, z);
      b.phys!.cyl(p.x, p.z, 0.44, p.y, p.y + 0.76, { nocam: true });
      shade(b, x, z, 0.62, 0.62, { k: 0.42, edge: 0.24 });
      for (let k = 0; k < 4; k++) {
        const a = k * (PI / 2) + (i ? 0.4 : 0.15),
          cx = x + Math.sin(a) * 0.66,
          cz = z + Math.cos(a) * 0.66;
        chair(b, cx, cz, a + PI + (k === 2 && !i ? 0.5 : 0), k === 1 && i ? '#a8482c' : TEAL);
        seat(c, cx, cz, a + PI, 0, x + Math.sin(a) * 1.15, z + Math.cos(a) * 1.15);
      }
      if (!i) condiments(b, x + 0.05, 0.754, z - 0.1, 0.5);
      else {
        /* cribbage */
        b.use(M.wood(), '#8a5a30');
        b.push()
          .t(x + 0.02, 0.754, z + 0.02)
          .ry(0.5);
        b.box(0, 0, 0, 0.34, 0.018, 0.085, { r: 0.004 });
        b.use(M.dull(), '#2a1a0c');
        for (let q = 0; q < 30; q++) for (const s of [-0.024, -0.012, 0.012, 0.024]) b.box(-0.145 + q * 0.01, 0.0182, s, 0.0032, 0.0004, 0.0032);
        for (const [q, s, col] of [
          [23, -0.024, '#a8281c'],
          [19, -0.024, '#a8281c'],
          [22, 0.024, '#23405e'],
          [16, 0.024, '#23405e'],
        ] as [number, number, string][])
          (b.col(col), b.cyl(-0.145 + q * 0.01, 0.018, s, 0.002, 0.0026, 0.02, 6));
        b.pop();
        b.use(M.dull(), '#f0e8d4');
        for (const [dx, dz, n, a] of [
          [-0.22, 0.17, 6, 0.4],
          [0.2, -0.24, 6, 2.6],
          [-0.02, -0.17, 26, 0.9],
        ])
          b.push()
            .t(x + dx, 0.754, z + dz)
            .ry(a)
            .box(0, 0, 0, 0.06, 0.0009 * n + 0.001, 0.088)
            .pop();
        b.push()
          .t(x - 0.14, 0.756, z - 0.1)
          .ry(0.35)
          .rx(-0.28);
        art.pic(b, 'crib', 0, 0.045, 0, 0.17);
        b.pop();
        at.crib = c.at(x, 0.8, z);
      }
    }
  }
  function chair(b: Builder, x: number, z: number, yaw: number, col: string) {
    b.push().t(x, 0, z).ry(yaw);
    b.use(M.chrome(), '#aeaca4');
    for (const s of [1, -1]) {
      b.tube(
        [
          [s * 0.19, 0.012, 0.2],
          [s * 0.185, 0.43, 0.17],
          [s * 0.18, 0.44, -0.17],
          [s * 0.18, 0.92, -0.22],
        ],
        0.011,
        6,
      );
      b.bar(s * 0.185, 0.43, -0.13, s * 0.195, 0.012, -0.21, 0.011, 6);
    }
    b.use(M.vinyl(), col);
    b.box(0, 0.435, 0, 0.41, 0.055, 0.4, { r: 0.025 });
    b.push().t(0, 0.8, -0.205).rx(-0.12);
    b.box(0, -0.12, 0, 0.4, 0.25, 0.045, { r: 0.02 });
    b.pop();
    b.solid(0, 0, 0, 0.42, 0.5, 0.42, { nocam: true });
    shade(b, 0, 0, 0.3, 0.32, { k: 0.42 });
    b.pop();
  }

  // ---------- along the walls
  function walls(b: Builder, c: Shop) {
    const R = (x: number, y: number, z: number, f: () => void) =>
        b
          .push()
          .t(x, y, z)
          .ry(-PI / 2) && (f(), b.pop()),
      LF = (x: number, y: number, z: number, f: () => void) =>
        b
          .push()
          .t(x, y, z)
          .ry(PI / 2) && (f(), b.pop()),
      IN = 5.224;
    /* the pay telephone, its shelf, its rule */
    R(IN, 1.35, -1.75, () => {
      b.use(M.paint(), '#1c1c1c');
      b.box(0, -0.2, 0.07, 0.2, 0.5, 0.14, { r: 0.02 });
      b.use(M.chrome(), '#b8b6ae');
      b.box(0.01, -0.02, 0.143, 0.16, 0.27, 0.008, { r: 0.003 });
      b.box(0, -0.17, 0.145, 0.07, 0.055, 0.008, { r: 0.004 });
      b.cyl(0.01, 0.27, 0.07, 0.03, 0.03, 0.02, 12);
      b.use(M.gloss(), '#e8e4d8');
      for (let i = 0; i < 12; i++) b.box(-0.03 + (i % 3) * 0.036, 0.02 + Math.floor(i / 3) * 0.034, 0.148, 0.025, 0.022, 0.006, { r: 0.004 });
      b.use(M.paint(), '#161616');
      b.box(-0.135, 0.09, 0.12, 0.05, 0.05, 0.05, { r: 0.012 });
      b.box(-0.135, -0.07, 0.12, 0.05, 0.05, 0.05, { r: 0.012 });
      b.box(-0.135, -0.05, 0.135, 0.032, 0.17, 0.028, { r: 0.012 });
      b.use(M.chrome(), '#9c9a92');
      b.tube(
        [
          [-0.135, -0.07, 0.12],
          [-0.17, -0.3, 0.13],
          [-0.1, -0.42, 0.13],
          [0.0, -0.3, 0.1],
          [0.02, -0.19, 0.09],
        ],
        0.007,
        6,
      );
      art.pic(b, 'phone', 0.29, 0.13, 0.004, 0.2);
      b.use(M.wood(), '#8a5a34');
      b.box(0.03, -0.34, 0.12, 0.5, 0.022, 0.24, { r: 0.006 });
      b.use(M.dull(), '#d8b83c');
      b.push().t(0.12, -0.318, 0.13).ry(0.3);
      b.box(0, 0, 0, 0.2, 0.03, 0.17);
      b.pop();
    });
    at.phone = c.at(IN - 0.12, 1.35, -1.75);
    /* hooks: the coat nobody has come back for */
    R(IN, 1.72, -2.85, () => {
      b.use(M.wood(), '#7a5230');
      b.box(0, 0, 0.012, 1.0, 0.09, 0.024, { r: 0.006 });
      for (let i = 0; i < 5; i++) {
        b.use(M.brass(), '#a88a4c');
        b.tube(
          [
            [-0.4 + i * 0.2, 0.05, 0.02],
            [-0.4 + i * 0.2, 0.03, 0.07],
            [-0.4 + i * 0.2, 0.065, 0.085],
          ],
          0.006,
          6,
        );
      }
      const coat = (x: number, len: number, col: string, plaid: boolean) => {
        b.use(M.dull(), col);
        const sh = (u: number, q: number) =>
          plaid ? (Math.floor(u * 16) % 2 ? 0.62 : 1) * (Math.floor(q * 12) % 2 ? 0.5 : 1) : 0.86 + 0.14 * Math.sin(u * 32);
        b.surf(
          32,
          12,
          (u, q) => {
            const a = u * TAU,
              s = q < 0.1 ? 0.035 + q * 1.35 : 0.17 + 0.05 * q,
              f = 1 + 0.07 * Math.sin(a * 4 + 1) * q;
            return [x + Math.sin(a) * s * f, 0.05 - q * len, 0.07 + Math.cos(a) * (0.035 + 0.04 * Math.min(1, q * 3)) * f];
          },
          { closed: true, flip: true, shade: sh },
        );
        /* sleeves, a collar, a row of buttons */
        for (const s of [1, -1])
          b.surf(
            10,
            8,
            (u, q) => {
              const a = u * TAU,
                k = 0.047 - 0.008 * q;
              return [x + s * (0.13 + 0.07 * Math.min(1, q * 2.2)) + Math.sin(a) * k, -0.045 - q * 0.52, 0.085 + Math.cos(a) * k];
            },
            { closed: true, flip: true, shade: (u, q) => sh(u * 0.4, q * 0.62) },
          );
        b.tint.multiplyScalar(0.7);
        b.surf(12, 2, (u, q) => [x + Math.sin(u * TAU) * (0.052 + 0.03 * q), 0.062 - 0.035 * q, 0.07 + Math.cos(u * TAU) * (0.045 + 0.028 * q)], {
          closed: true,
          flip: true,
        });
        b.use(M.gloss(), '#1c1814');
        for (let i = 0; i < 4; i++) b.sphere(x + 0.012, -0.14 - i * 0.15, 0.146, 0.012, 0.012, 0.005, 8, 5);
      };
      coat(-0.4, 0.86, '#a8382c', true);
      coat(0.2, 0.98, '#6a6a48', false);
      b.use(M.dull(), '#d9a032');
      b.sphere(0.4, 0.06, 0.09, 0.09, 0.07, 0.075, 12, 7);
      b.col('#8c2f24');
      b.lathe(
        0.4,
        0.0,
        0.09,
        [
          [0.088, 0],
          [0.094, 0.012],
          [0.09, 0.03],
        ],
        12,
      );
    });
    /* boots, on the paper from the day before */
    art.flat(b, 'paper', 4.98, 0.0165, -2.5, 0.42, 1.5, '#d8d0bc');
    art.flat(b, 'paper', 4.95, 0.0168, -3.05, 0.42, 1.72, '#d0c8b4');
    boots(b, 4.98, -2.52, -1.5, '#4a3a24');
    boots(b, 4.96, -3.02, -1.25, '#2c3a34', 0.78);
    /* the board where the town talks to itself */
    R(IN, 1.6, -4.05, () => {
      b.use(M.wood(), '#6a4428');
      b.box(0, -0.38, 0.01, 1.06, 0.76, 0.024, { r: 0.006 });
      art.pic(b, 'cork', 0, 0, 0.024, 1.0);
    });
    at.cork = c.at(IN - 0.03, 1.6, -4.05);
    /* the case with the pies: what does not turn */
    const px = 4.86,
      pz = -5.2;
    b.use(M.paint(), CREAM);
    b.box(px, 0.012, pz, 0.68, 0.3, 0.68, { r: 0.02 });
    b.col(BLUE);
    b.box(px, 0.03, pz, 0.7, 0.06, 0.7);
    b.box(px, 1.74, pz, 0.7, 0.13, 0.7, { r: 0.02 });
    b.use(M.chrome(), '#c0beb6');
    b.box(px, 0.312, pz, 0.7, 0.024, 0.7);
    b.box(px, 1.72, pz, 0.7, 0.024, 0.7);
    for (const sx of [1, -1]) for (const sz of [1, -1]) b.box(px + sx * 0.33, 0.33, pz + sz * 0.33, 0.026, 1.4, 0.026);
    b.box(px - 0.352, 0.9, pz + 0.27, 0.02, 0.16, 0.02, { r: 0.006 });
    lum(b, L.pie, '#fff0cc', 1.25);
    b.box(px, 1.7, pz, 0.56, 0.018, 0.56);
    lum(b, L.pie, '#ffe8c0', 0.95);
    for (const sz of [1, -1]) b.box(px + 0.31, 0.36, pz + sz * 0.3, 0.02, 1.34, 0.02);
    /* dark glass: with a lamp this close, pale glass is a fog with pies in it */
    b.use(M.glass(), '#2c3432');
    for (let i = 0; i < 4; i++)
      b.push()
        .t(px, 1.03, pz)
        .ry((i * PI) / 2)
        .pic(0, 0, 0.337, 0.64, 1.38)
        .pop();
    b.solid(px, 0, pz, 0.7, 1.9, 0.7);
    shade(b, px, pz, 0.7, 0.7, { k: 0.5 });
    R(px - 0.352, 1.805, pz, () => art.pic(b, 'label', 0, 0, 0.004, 0.22));
    at.pies = c.at(px - 0.2, 1.2, pz);
    /* gumballs, by the door, at the height of the people who care */
    const gx = 4.86,
      gz = -0.72;
    b.use(M.paint(), '#a8281c');
    b.lathe(
      gx,
      0.012,
      gz,
      [
        [0.16, 0],
        [0.155, 0.02],
        [0.03, 0.05],
        [0.028, 0.56],
        [0.1, 0.58],
        [0.105, 0.6],
        [0.105, 0.76],
        [0.125, 0.79],
        [0.12, 0.795],
        [0.001, 0.79],
      ],
      18,
    );
    b.lathe(
      gx,
      1.05,
      gz,
      [
        [0.1, 0],
        [0.105, 0.02],
        [0.06, 0.05],
        [0.001, 0.06],
      ],
      18,
    );
    b.use(M.chrome(), '#c4c2ba');
    b.push()
      .t(gx - 0.1, 0.68, gz)
      .rz(PI / 2);
    b.cyl(0, 0, 0, 0.035, 0.035, 0.012, 14);
    b.pop();
    b.box(gx - 0.115, 0.605, gz, 0.03, 0.04, 0.05, { r: 0.006 });
    const g = rng(5),
      balls = ['#c8281c', '#e8c030', '#2a7a9c', '#e8782c', '#f0ece0', '#c85a8a'];
    for (let i = 0; i < 62; i++) {
      const y = g() * 0.17,
        rr = Math.sqrt(Math.max(0.001, 0.0132 - (y - 0.12) ** 2)) * Math.sqrt(g()),
        a = g() * TAU;
      b.use(M.gloss(), balls[i % 6]);
      b.sphere(gx + Math.sin(a) * rr, 0.815 + y, gz + Math.cos(a) * rr, 0.0125, 0.0125, 0.0125, 6, 4);
    }
    b.use(M.glass(), '#f0f4f0');
    b.sphere(gx, 0.925, gz, 0.135, 0.135, 0.135, 18, 12);
    R(gx - 0.122, 0.73, gz, () => art.pic(b, 'gum', 0, 0.02, -0.01, 0.085));
    b.solid(gx, 0, gz, 0.26, 1.1, 0.26, { nocam: true });
    shade(b, gx, gz, 0.22, 0.22, { k: 0.42 });
    at.gum = c.at(gx - 0.12, 0.7, gz);
    /* on the left: June 1950, and a fish */
    LF(-IN, 1.78, -3.95, () => {
      b.use(M.wood(), '#3c2818');
      b.box(0, -0.4, 0.012, 1.18, 0.86, 0.03, { r: 0.008 });
      b.use(M.dull(), '#ece2c8');
      b.box(0, -0.37, 0.026, 1.1, 0.8, 0.004);
      art.pic(b, 'photo', 0, 0.045, 0.0285, 0.98);
      art.pic(b, 'caption', 0, -0.305, 0.0288, 0.98);
    });
    at.photo = c.at(-IN + 0.03, 1.82, -3.95);
    LF(-IN, 1.9, -6.75, () => trout(b));
    /* beside the jukebox: where its B-side comes from */
    LF(-IN, 1.56, -7.95, () => {
      b.use(M.wood(), '#6a4426');
      b.box(0, -0.2, 0.01, 0.4, 0.4, 0.022, { r: 0.006 });
      b.use(M.dull(), '#8c9c94');
      b.box(0, -0.18, 0.019, 0.36, 0.36, 0.004);
      art.pic(b, 'napkin', 0, 0, 0.0222, 0.3);
      art.pic(b, 'harju', 0, -0.262, 0.004, 0.36);
    });
    at.napkin = c.at(-IN + 0.03, 1.54, -7.95);
    /* rest room */
    b.push().t(-3.38, 0, P0 + 0.001);
    b.use(M.wood(), '#9a6a40');
    b.box(0, 0.012, 0.02, 0.76, 2.02, 0.04);
    b.col('#7a4e2c');
    for (const s of [1, -1]) b.box(s * 0.42, 0, 0.03, 0.08, 2.12, 0.06);
    b.box(0, 2.04, 0.03, 0.92, 0.08, 0.06);
    for (const [y, h] of [
      [0.16, 0.7],
      [1.0, 0.86],
    ])
      (b.col('#8a5c36'), b.box(0, y, 0.042, 0.52, h, 0.012, { r: 0.004 }));
    b.use(M.brass(), '#b89850');
    b.sphere(-0.31, 0.98, 0.09, 0.028, 0.028, 0.028, 10, 7);
    art.pic(b, 'rest', 0, 1.62, 0.056, 0.26);
    b.pop();
    /* a kerosene heater that has seen worse winters */
    b.push()
      .t(-4.98, 0, -6.78)
      .ry(PI / 2);
    b.use(M.paint(), '#5a4630');
    b.box(0, 0.05, 0, 0.56, 0.62, 0.3, { r: 0.02 });
    b.use(M.dull(), '#17130f');
    b.box(0, 0.12, 0.146, 0.46, 0.44, 0.012);
    lum(b, L.tables, '#ff6a24', 1.5);
    for (let i = 0; i < 5; i++) b.box(-0.16 + i * 0.08, 0.16, 0.15, 0.03, 0.34, 0.006);
    b.use(M.chrome(), '#8c8880');
    for (let i = 0; i < 6; i++) b.box(0, 0.16 + i * 0.066, 0.165, 0.47, 0.006, 0.006);
    b.solid(0, 0, 0, 0.56, 0.68, 0.32, { nocam: true });
    shade(b, 0, 0, 0.54, 0.28, { k: 0.42 });
    b.pop();
    /* the corner that was never good for anything: a high chair, folded aprons on it */
    b.push().t(-4.95, 0, -1.72).ry(0.7);
    b.use(M.wood(), '#b08048');
    for (const sx of [1, -1]) for (const sz of [1, -1]) b.bar(sx * 0.21, 0.012, sz * 0.2, sx * 0.14, 0.56, sz * 0.13, 0.014, 6);
    b.box(0, 0.55, 0, 0.32, 0.025, 0.3, { r: 0.008 });
    for (const s of [1, -1]) b.bar(s * 0.14, 0.56, -0.14, s * 0.15, 0.95, -0.17, 0.012, 6);
    b.box(0, 0.86, -0.165, 0.32, 0.09, 0.02, { r: 0.008 });
    b.use(M.cloth(), '#e8e0d0');
    b.box(0, 0.575, 0, 0.26, 0.05, 0.22, { r: 0.02 });
    b.pop();
    /* ceiling lamps over the tables */
    for (const [x, z] of [
      [1.75, -3.35],
      [-1.55, -4.05],
    ]) {
      b.use(M.brass(), '#a88a50');
      b.cyl(x, c.H - 0.03, z, 0.15, 0.15, 0.03, 18);
      lum(b, L.tables, '#ffe8c4', 1.9);
      b.lathe(
        x,
        c.H - 0.12,
        z,
        [
          [0.001, 0],
          [0.09, 0.02],
          [0.14, 0.06],
          [0.145, 0.09],
        ],
        18,
      );
    }
    /* window sill: a geranium that is doing its best */
    b.use(M.wood(), '#8a5a34');
    b.box(-0.85, 0.56, -0.13, 8.3, 0.025, 0.1);
    b.use(M.dull(), '#a8583a');
    b.lathe(
      1.05,
      0.585,
      -0.17,
      [
        [0.05, 0],
        [0.07, 0.11],
        [0.078, 0.112],
        [0.078, 0.13],
        [0.06, 0.13],
      ],
      14,
    );
    for (let i = 0; i < 26; i++) {
      const a = g() * TAU,
        q = g.r(0.03, 0.15),
        y = 0.75 + g.r(0, 0.17);
      b.use(M.dull(), i % 7 === 0 ? '#c8342c' : g.pick(['#4c6a34', '#5c7a3c', '#7a7a34']));
      b.sphere(1.05 + Math.sin(a) * q, y, -0.17 + Math.cos(a) * q * 0.5, 0.034, i % 7 === 0 ? 0.03 : 0.007, 0.03, 7, 4);
    }
  }
  function boots(b: Builder, x: number, z: number, yaw: number, col: string, k = 1) {
    b.push().t(x, 0.018, z).ry(yaw).s(k);
    for (const s of [1, -1]) {
      b.push()
        .t(s * 0.08, 0, s * 0.02)
        .ry(s * 0.12);
      b.use(M.dull(), '#1c1814');
      b.box(0, 0, 0.04, 0.1, 0.028, 0.29, { r: 0.012 });
      b.use(M.vinyl(), col);
      b.box(0, 0.024, 0.09, 0.095, 0.085, 0.18, { r: 0.035 });
      b.lathe(
        0,
        0.03,
        -0.045,
        [
          [0.05, 0],
          [0.052, 0.12],
          [0.058, 0.25],
          [0.06, 0.252],
          [0.05, 0.25],
          [0.044, 0.1],
        ],
        12,
      );
      b.pop();
    }
    b.pop();
  }
  function trout(b: Builder) {
    b.use(M.wood(), '#6a4428');
    b.prism(
      [
        [-0.5, -0.12],
        [0.5, -0.12],
        [0.56, 0],
        [0.5, 0.17],
        [-0.5, 0.17],
        [-0.56, 0],
      ],
      0,
      0.025,
    );
    b.use(M.gloss(), '#5c6a52');
    b.push().t(0.02, 0.045, 0.06);
    b.surf(
      14,
      16,
      (u, q) => {
        const t = q * 2 - 1,
          a = u * TAU,
          k = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2.4)), 0.7) * (t < 0 ? 1 : 1 - 0.55 * t);
        return [t * 0.42, Math.cos(a) * 0.082 * k + 0.012 * Math.sin(q * PI * 2), Math.sin(a) * 0.045 * k];
      },
      { closed: true, shade: (u, q) => (Math.cos(u * TAU) < -0.25 ? 1.9 : 1) * (Math.sin(q * 60) * Math.sin(u * 40) > 0.6 ? 1.5 : 1) },
    );
    b.use(M.dull(), '#6a5a34');
    b.prism(
      [
        [0.38, 0],
        [0.53, -0.09],
        [0.5, 0],
        [0.53, 0.1],
      ],
      -0.006,
      0.006,
    );
    b.prism(
      [
        [0.12, 0.06],
        [0.09, 0.13],
        [-0.02, 0.075],
      ],
      -0.004,
      0.004,
    );
    b.prism(
      [
        [-0.12, -0.07],
        [-0.06, -0.12],
        [-0.03, -0.075],
      ],
      -0.004,
      0.004,
    );
    b.use(M.gloss(), '#e8c040');
    b.sphere(-0.345, 0.02, 0.032, 0.012, 0.012, 0.006, 8, 6);
    b.pop();
    art.pic(b, 'fish', 0, -0.17, 0.02, 0.34);
  }

  // ---------- the jukebox: a Merganser 200, 1961, bought from a bowling alley that burned down round it
  function jukebox(b: Builder, c: Shop) {
    b.push().t(-4.42, 0, P0 + 0.4);
    b.use(M.wood(), '#5c3420');
    for (const s of [1, -1]) side(b, s);
    /* below: the lit front, behind a grille */
    b.use(M.dull(), '#1a1410');
    b.box(0, 0.012, 0, 0.9, 0.1, 0.56);
    lum(b, L.juke, '#ffffff', 1);
    const cols = ['#ff5a24', '#ff9a30', '#ffc84a', '#58b8a8', '#ffc84a', '#ff9a30', '#ff5a24'];
    for (let i = 0; i < 7; i++) {
      lum(b, L.juke, cols[i], i === 3 ? 0.9 : 1.15);
      b.box(-0.375 + i * 0.125, 0.13, 0.262, 0.122, 0.62, 0.012);
    }
    b.use(M.chrome(), '#c8c4b8');
    for (let i = 0; i < 15; i++) b.box(-0.42 + i * 0.06, 0.12, 0.276, i % 5 ? 0.008 : 0.018, 0.64, i % 5 ? 0.01 : 0.022);
    for (const y of [0.115, 0.755]) b.box(0, y, 0.276, 0.9, 0.022, 0.032, { r: 0.006 });
    art.pic(b, 'brand', 0, 0.835, 0.3035, 0.42);
    b.use(M.paint(), '#8c1c18');
    b.box(0, 0.775, 0.262, 0.89, 0.12, 0.08, { r: 0.01 });
    /* the keys, the slot, the titles */
    b.push().t(0, 0.905, 0.29).rx(-0.55);
    b.use(M.chrome(), '#bcb8ac');
    b.box(0, 0, -0.012, 0.88, 0.12, 0.02);
    for (let i = 0; i < 8; i++) {
      b.use(M.gloss(), i < 4 ? '#f4ecd4' : '#d8e0dc');
      b.box(-0.33 + i * 0.066 + (i > 3 ? 0.05 : 0), 0.035, 0.0, 0.052, 0.04, 0.02, { r: 0.006 });
    }
    b.use(M.dull(), '#0c0a08');
    b.box(0.33, 0.04, 0.0, 0.006, 0.035, 0.0122);
    b.pop();
    b.push().t(0, 1.005, 0.23).rx(-0.55);
    lum(b, L.juke, '#fff0cc', 1.15);
    b.box(0, 0, -0.02, 0.88, 0.235, 0.012);
    b.pop();
    b.push().t(0, 1.005, 0.23).rx(-0.55);
    for (const s of [-1, 1]) art.pic(b, 'strips', s * 0.215, 0.118, -0.004, 0.37);
    b.pop();
    /* above: glass, and the works */
    b.use(M.dull(), '#231a14');
    b.box(0, 1.07, -0.12, 0.88, 0.02, 0.36);
    lum(b, L.juke, '#ffb458', 0.6);
    b.box(0, 1.09, -0.293, 0.88, 0.33, 0.01);
    b.use(M.chrome(), '#c4c0b4');
    b.cyl(0.2, 1.09, -0.1, 0.125, 0.125, 0.05, 20);
    b.tube(
      [
        [0.38, 1.09, -0.2],
        [0.38, 1.18, -0.2],
        [0.36, 1.19, -0.14],
        [0.27, 1.16, -0.05],
      ],
      0.008,
      6,
    );
    /* the records, on edge */
    b.use(M.dull(), '#16120e');
    for (let i = 0; i < 40; i++) {
      const a = -1.35 + (i / 39) * 2.7;
      b.push()
        .t(-0.2 + Math.sin(a) * 0.09, 1.175, -0.18 + Math.cos(a) * 0.045)
        .ry(a);
      b.col(i % 9 === 4 ? '#8c2f24' : i % 5 ? '#16120e' : '#2a241c');
      b.box(0, -0.075, 0.03, 0.003, 0.17, 0.15);
      b.pop();
    }
    b.use(M.chrome(), '#c8c4b8');
    b.tube(
      [
        [-0.44, 0.93, 0.285],
        [-0.44, 1.25, 0.1],
        [-0.44, 1.44, 0.0],
        [0.44, 1.44, 0.0],
        [0.44, 1.25, 0.1],
        [0.44, 0.93, 0.285],
      ],
      0.012,
      6,
    );
    b.use(M.glass(), '#f4f0e4');
    b.quad([-0.43, 1.22, 0.11], [0.43, 1.22, 0.11], [0.43, 1.43, 0.0], [-0.43, 1.43, 0.0]);
    b.use(M.wood(), '#5c3420');
    b.box(0, 1.42, -0.15, 0.94, 0.03, 0.31, { r: 0.01 });
    b.solid(0, 0, 0, 0.94, 1.45, 0.62);
    shade(b, 0, 0, 0.94, 0.6, { k: 0.5 });
    b.pop();
    at.juke = c.at(-4.42, 1.0, P0 + 0.7);
    at.record = c.at(-4.42 + 0.2, 1.144, P0 + 0.4 - 0.1);
  }
  function side(b: Builder, s: number) {
    const p = [
      [0.3, 0.012],
      [0.3, 0.92],
      [0.1, 1.26],
      [0.02, 1.43],
      [-0.3, 1.43],
      [-0.3, 0.012],
    ];
    b.push()
      .t(s * 0.455, 0, 0)
      .ry(-PI / 2);
    b.use(M.wood(), '#6a3e26');
    b.prism(
      p.map(([z, y]) => [z, y]),
      -0.015,
      0.015,
    );
    b.pop();
  }

  // ---------- the kitchen: seen through the hatch, walked into by those who lift the flap
  function kitchen(b: Builder, c: Shop) {
    const B = -12.24;
    b.use(mat('tile'), '#e8ece4');
    b.box(1.2, 0, B + 0.012, 8.1, 1.6, 0.02);
    b.box(-2.83, 0, -10.84, 0.1, c.H, 2.8);
    b.solid(-2.85, 0, -10.84, 0.14, c.H, 2.8);
    b.box(5.235, 0, -10.84, 0.02, 1.6, 2.8);
    b.use(M.paint(), '#dce0d2');
    b.box(1.2, 0, P0 - 0.127, 8.1, 1.02, 0.012);
    /* range, hood, pots */
    b.use(M.paint(), '#2a2a28');
    b.box(1.6, 0.012, B + 0.36, 1.3, 0.88, 0.68, { r: 0.012 });
    b.use(M.chrome(), '#8c8a84');
    b.box(1.6, 0.86, B + 0.36, 1.32, 0.035, 0.7);
    for (const s of [1, -1])
      (b.box(1.6 + s * 0.32, 0.2, B + 0.71, 0.58, 0.5, 0.02, { r: 0.006 }),
        b.bar(1.6 + s * 0.32 - 0.24, 0.66, B + 0.75, 1.6 + s * 0.32 + 0.24, 0.66, B + 0.75, 0.01, 6));
    b.box(1.6, 0.76, B + 0.715, 1.28, 0.08, 0.02);
    for (let i = 0; i < 6; i++)
      (b.use(M.gloss(), '#1a1816'),
        b
          .push()
          .t(1.1 + i * 0.2, 0.8, B + 0.725)
          .rx(PI / 2),
        b.cyl(0, 0, 0, 0.022, 0.02, 0.03, 10),
        b.pop());
    b.use(M.dull(), '#161412');
    for (let i = 0; i < 6; i++) b.cyl(1.17 + (i % 3) * 0.43, 0.895, B + 0.2 + (i > 2 ? 0.32 : 0), 0.13, 0.13, 0.012, 14);
    lum(b, L.kitchen, '#4a8aff', 1.6);
    b.lathe(
      1.17,
      0.9,
      B + 0.52,
      [
        [0.09, 0],
        [0.11, 0.006],
        [0.09, 0.012],
      ],
      14,
    );
    b.use(M.chrome(), '#a8a69e');
    const pot = (x: number, z: number, r: number, h: number) => {
      b.lathe(
        x,
        0.908,
        z,
        [
          [r, 0],
          [r, h],
          [r + 0.008, h + 0.004],
          [r * 0.95, h + 0.012],
          [r * 0.4, h + 0.04],
          [0.02, h + 0.045],
          [0.02, h + 0.065],
          [0.001, h + 0.068],
        ],
        18,
      );
      for (const s of [1, -1])
        b.tube(
          [
            [x + s * r, h + 0.86, z - 0.04],
            [x + s * (r + 0.04), h + 0.86, z],
            [x + s * r, h + 0.86, z + 0.04],
          ],
          0.007,
          6,
        );
    };
    pot(1.17, B + 0.52, 0.14, 0.2);
    pot(1.6, B + 0.22, 0.17, 0.28);
    b.use(M.dull(), '#1c1a18');
    b.lathe(
      2.03,
      0.908,
      B + 0.52,
      [
        [0.11, 0],
        [0.14, 0.04],
        [0.134, 0.04],
        [0.105, 0.008],
        [0.001, 0.008],
      ],
      16,
    );
    b.bar(2.03, 0.945, B + 0.65, 2.06, 0.97, B + 0.85, 0.011, 6);
    b.use(M.chrome(), '#9a9890');
    b.push().t(1.6, 0, B + 0.4);
    b.quad([-0.8, 1.85, 0.42], [0.8, 1.85, 0.42], [0.45, 2.45, 0.1], [-0.45, 2.45, 0.1]);
    b.quad([-0.8, 1.85, -0.38], [-0.8, 1.85, 0.42], [-0.45, 2.45, 0.1], [-0.45, 2.45, -0.38]);
    b.quad([0.8, 1.85, 0.42], [0.8, 1.85, -0.38], [0.45, 2.45, -0.38], [0.45, 2.45, 0.1]);
    b.box(0, 1.79, 0.02, 1.62, 0.07, 0.82);
    b.box(0, 2.45, -0.14, 0.9, 0.75, 0.48);
    b.pop();
    b.solid(1.6, 0, B + 0.36, 1.32, 0.9, 0.7, { nocam: true });
    /* pans on hooks */
    for (let i = 0; i < 4; i++) {
      const x = 2.72 + i * 0.26,
        r = 0.09 + (i % 3) * 0.018;
      b.use(M.chrome(), i % 2 ? '#a87a4c' : '#8c8a84');
      b.push()
        .t(x, 1.72, B + 0.075)
        .rx(-PI / 2);
      b.lathe(
        0,
        0,
        0,
        [
          [0.001, 0],
          [r, 0.004],
          [r + 0.012, 0.035],
        ],
        16,
      );
      b.pop();
      b.bar(x, 1.72 + r, B + 0.05, x, 1.72 + r + 0.16, B + 0.04, 0.007, 5);
    }
    /* sink with the lunch in it */
    b.use(M.chrome(), '#a4a29a');
    b.box(3.55, 0.012, B + 0.3, 1.5, 0.86, 0.56);
    b.use(M.dull(), '#4a4e4c');
    b.box(3.35, 0.873, B + 0.3, 0.56, 0.004, 0.4);
    b.use(M.gloss(), '#c8d8d4');
    b.box(3.35, 0.876, B + 0.3, 0.54, 0.003, 0.38);
    for (const [x, z, t] of [
      [3.25, 0.26, 0.3],
      [3.4, 0.36, -0.2],
      [3.46, 0.22, 0.5],
    ])
      (b.use(M.gloss(), '#ece4d2'),
        b
          .push()
          .t(x, 0.88, B + z)
          .rz(t),
        b.lathe(
          0,
          0,
          0,
          [
            [0.05, 0],
            [0.1, 0.012],
            [0.104, 0.016],
            [0.001, 0.008],
          ],
          14,
        ),
        b.pop());
    b.use(M.chrome(), '#b8b6ae');
    b.tube(
      [
        [3.35, 0.88, B + 0.05],
        [3.35, 1.12, B + 0.05],
        [3.35, 1.18, B + 0.12],
        [3.35, 1.16, B + 0.24],
      ],
      0.012,
      8,
    );
    stack(b, 3.95, 0.875, B + 0.3, 9);
    stack(b, 4.18, 0.875, B + 0.3, 6);
    b.solid(3.55, 0, B + 0.3, 1.5, 0.88, 0.58, { nocam: true });
    /* the table under the hatch: flour, pin, two dozen pasties, on a Monday like on any other day */
    b.use(M.wood(), '#b88a58');
    b.box(1.45, 0.86, -9.86, 2.5, 0.05, 0.66, { r: 0.008 });
    for (const sx of [1, -1]) for (const sz of [1, -1]) b.box(1.45 + sx * 1.18, 0.012, -9.86 + sz * 0.27, 0.07, 0.85, 0.07);
    b.box(1.45, 0.25, -9.86, 2.3, 0.03, 0.56);
    b.solid(1.45, 0, -9.86, 2.5, 0.91, 0.66, { nocam: true });
    b.use(M.dull(), '#e8e0cc');
    b.cyl(0.6, 0.27, -9.86, 0.2, 0.2, 0.42, 14);
    b.col('#d8c8a0');
    b.box(1.5, 0.28, -9.86, 0.6, 0.3, 0.4, { r: 0.08 });
    b.col('#8a9a98');
    b.box(2.0, 0.911, -9.92, 0.78, 0.012, 0.42);
    for (let i = 0; i < 10; i++) pasty(b, 1.72 + (i % 5) * 0.145, 0.923, -10.02 + (i > 4 ? 0.2 : 0), PI / 2 + 0.06 * ((i % 3) - 1), 0.92);
    shadeOn(b, 1.0, 0.913, -9.86, 0.6, 0.4, '#f4f0e4');
    b.use(M.wood(), '#c89a64');
    b.push()
      .t(0.82, 0.937, -9.72)
      .ry(0.3)
      .rz(PI / 2);
    b.lathe(
      0,
      0,
      0,
      [
        [0.001, -0.25],
        [0.012, -0.246],
        [0.011, -0.172],
        [0.022, -0.17],
        [0.026, -0.16],
        [0.026, 0.16],
        [0.022, 0.17],
        [0.011, 0.172],
        [0.012, 0.246],
        [0.001, 0.25],
      ],
      12,
    );
    b.pop();
    b.use(M.dull(), '#e8d8b0');
    b.sphere(1.12, 0.93, -9.95, 0.1, 0.045, 0.085, 14, 8);
    b.use(M.gloss(), '#c8a878');
    b.lathe(
      0.46,
      0.911,
      -9.98,
      [
        [0.06, 0],
        [0.13, 0.1],
        [0.138, 0.104],
        [0.128, 0.104],
        [0.055, 0.012],
        [0.001, 0.01],
      ],
      18,
    );
    /* pie rack against the right wall; icebox, harvest gold, with an opinion on it */
    b.use(M.chrome(), '#8c8a82');
    for (const sx of [1, -1]) for (const sz of [1, -1]) b.box(4.92 + sx * 0.24, 0.012, -10.3 + sz * 0.3, 0.025, 1.65, 0.025);
    for (let k = 0; k < 6; k++) {
      b.use(M.chrome(), '#8c8a82');
      b.box(4.92, 0.2 + k * 0.27, -10.3, 0.5, 0.014, 0.62);
      for (const s of [1, -1])
        if ((k * 3 + s) % 5)
          pie(
            b,
            4.92,
            0.214 + k * 0.27,
            -10.3 + s * 0.15,
            (['apple', 'blueberry', 'apple', 'thimbleberry', 'pumpkin', 'lemon'] as Pie[])[(k + (s > 0 ? 1 : 0)) % 6],
            1,
            k,
          );
    }
    b.solid(4.92, 0, -10.3, 0.52, 1.7, 0.64);
    b.use(M.gloss(), GOLD);
    b.box(-2.38, 0.05, -10.55, 0.68, 1.72, 0.78, { r: 0.05 });
    b.use(M.chrome(), '#b0aea6');
    b.bar(-2.02, 0.8, -10.26, -2.02, 1.35, -10.26, 0.012, 6);
    b.use(M.dull(), '#7a5a1c');
    b.box(-2.037, 0.62, -10.55, 0.004, 0.012, 0.76);
    b.solid(-2.38, 0, -10.55, 0.68, 1.8, 0.78);
    /* the calendar, her other apron, the light in the back door */
    b.push()
      .t(3.6, 1.62, P0 - 0.136)
      .ry(PI);
    art.pic(b, 'cal', 0, 0, 0, 0.32);
    b.pop();
    b.push()
      .t(-2.775, 1.9, -11.6)
      .ry(PI / 2);
    b.use(M.brass(), '#a88a4c');
    b.bar(0, 0, 0, 0, 0.02, 0.06, 0.006, 6);
    b.use(M.cloth(), '#d8dcd4');
    b.surf(10, 8, (u, q) => [(u - 0.5) * (0.08 + 0.42 * Math.min(1, q * 1.6)), -0.02 - q * 0.82, 0.045 + 0.022 * Math.sin(u * 15) * q], {
      flip: true,
      shade: (u) => 0.9 + 0.1 * Math.sin(u * 15),
    });
    b.pop();
    b.use(M.paint(), '#6a7a74');
    b.box(-1.3, 0.012, B + 0.02, 0.88, 2.04, 0.05);
    b.col('#8a9a94');
    for (const s of [1, -1]) b.box(-1.3 + s * 0.48, 0, B + 0.03, 0.08, 2.12, 0.07);
    b.box(-1.3, 2.06, B + 0.03, 1.04, 0.08, 0.07);
    b.use(M.gloss(), dark ? '#141c2c' : '#b8c8cc');
    b.box(-1.3, 1.25, B + 0.046, 0.5, 0.58, 0.006);
    b.use(M.brass(), '#b89850');
    b.sphere(-0.95, 1.0, B + 0.08, 0.026, 0.026, 0.026, 8, 6);
    b.use(M.dull(), '#c8c4b8');
    b.box(1.6, c.H - 0.07, -10.75, 1.3, 0.06, 0.2);
    lum(b, L.kitchen, '#eaf6e4', 2.4);
    for (const s of [1, -1]) b.box(1.6, c.H - 0.095, -10.75 + s * 0.05, 1.22, 0.03, 0.03);
  }
  function shadeOn(b: Builder, x: number, y: number, z: number, W: number, D: number, c: string) {
    shade(b, x, z, W, D, { y, c, k: 0.3, edge: 0.08 });
  }

  // ---------- whatever moves
  const g = S.room.g,
    T = (m: THREE.Material) => meshOf(S, m);
  for (const k of Object.keys(L) as (keyof typeof L)[]) lights(lamps[k], T(L[k]));
  /* stools: the seats */
  const pad = many(
      w,
      S,
      M.vinyl(),
      8,
      (b) => {
        b.col('#ffffff');
        b.lathe(
          0,
          0.045,
          0,
          [
            [0.176, 0],
            [0.19, 0.016],
            [0.19, 0.045],
            [0.17, 0.068],
            [0.09, 0.076],
            [0.001, 0.07],
          ],
          22,
        );
        b.col('#d8d8d8');
        for (let i = 0; i < 6; i++)
          b.push()
            .ry((i * PI) / 3)
            .box(0, 0.113, 0.085, 0.004, 0.006, 0.16)
            .pop();
        b.sphere(0, 0.117, 0, 0.016, 0.006, 0.016, 8, 5);
      },
      'stools',
    ),
    band = many(
      w,
      S,
      M.chrome(),
      8,
      (b) => {
        b.col('#c4c2ba');
        b.lathe(
          0,
          0,
          0,
          [
            [0.05, 0],
            [0.16, 0.014],
            [0.184, 0.02],
            [0.187, 0.05],
            [0.18, 0.055],
          ],
          22,
        );
      },
      'stoolbands',
    );
  const ang = Array.from({ length: 8 }, (_, i) => i * 1.3),
    vel = new Array(8).fill(0),
    m4 = new THREE.Matrix4(),
    put = (i: number) => {
      const p = S.at(stool(i), 0.592, SZ);
      m4.makeRotationY(ang[i]).setPosition(p);
      /* number three has been off its axis since the Homecoming */
      if (i === 2) m4.multiply(new THREE.Matrix4().makeRotationX(0.045));
      pad.setMatrixAt(i, m4);
      band.setMatrixAt(i, m4);
      pad.instanceMatrix.needsUpdate = band.instanceMatrix.needsUpdate = true;
    };
  for (let i = 0; i < 8; i++) {
    pad.setColorAt(i, new THREE.Color(i === 5 ? '#a8482c' : TEAL));
    put(i);
  }
  const stools: HeronObj['stools'] = {
    n: 8,
    at: Array.from({ length: 8 }, (_, i) => S.at(stool(i), 0.72, SZ)),
    turn(i, a) {
      ang[i] += a;
      put(i);
    },
    spin(i, q = 7) {
      vel[i] = q;
      S_.squeak(stools.at[i], [1, 1.12, 0.8, 1.05, 1.2, 0.9, 1.3, 0.96][i]);
    },
  };
  seats.slice(0, 8).forEach((q, i) => (q.turn = (a) => stools.turn(i, a)));
  /* pies, going round and round */
  const tower = part(S, 4.86, 0.34, -5.2);
  let set: THREE.Object3D | null = null;
  const pies: HeronObj['pies'] = {
    p: at.pies,
    light: lamps.pie,
    show(kinds) {
      if (set) {
        tower.remove(set);
        set.traverse((o: any) => o.geometry?.dispose());
      }
      const b = new B2();
      b.cast = false;
      let n = 0;
      for (let k = 0; k < 4; k++) {
        b.use(M.chrome(), '#b8b6ae');
        b.lathe(
          0,
          k * 0.335,
          0,
          [
            [0.001, 0],
            [0.286, 0],
            [0.29, 0.006],
            [0.286, 0.01],
            [0.001, 0.008],
          ],
          28,
        );
        b.cyl(0, k * 0.335 + 0.008, 0, 0.013, 0.013, 0.33, 8);
        for (let j = 0; j < 3; j++) {
          const a = (j * TAU) / 3 + k * 0.5,
            left = [1, 0.62, 1, 0.3, 1, 1, 0.8, 0.12, 1, 0.5, 1, 1][n];
          pie(b, Math.sin(a) * 0.157, k * 0.335 + 0.01, Math.cos(a) * 0.157, kinds[n++ % kinds.length], left, a + 0.4);
        }
      }
      tower.add((set = b.build()));
      for (const m of set.children as THREE.Mesh[]) m.matrixAutoUpdate = true;
    },
  };
  /* the record */
  const disc = part(S, 0, 0, 0);
  disc.position.copy(at.record);
  {
    const b = new B2();
    b.cast = false;
    b.use(M.gloss(), '#0e0c0b');
    b.cyl(0, 0, 0, 0.115, 0.115, 0.002, 26);
    for (let i = 0; i < 9; i++)
      (b.col(i % 2 ? '#1a1816' : '#100e0c'),
        b.lathe(
          0,
          0.002,
          0,
          [
            [0.05 + i * 0.007, 0],
            [0.057 + i * 0.007, 0.0001],
          ],
          26,
        ));
    b.col('#c8482c');
    b.cyl(0, 0.0022, 0, 0.045, 0.045, 0.0004, 20);
    b.col('#f4e8c8');
    b.box(0.018, 0.0027, 0, 0.03, 0.0002, 0.034);
    disc.add(b.build());
    (disc.children[0].children as THREE.Mesh[]).forEach((m) => (m.matrixAutoUpdate = true));
  }
  let song: Loop | null = null,
    vol = -1;
  const juke: HeronObj['juke'] = {
    p: at.juke,
    now: null,
    play(id) {
      juke.stop();
      juke.now = id;
      vol = -1;
      lamps.juke.fl = 'pulse';
      snd(at.juke, 0.7, (d, t) => {
        /* the arm goes along the rack, takes one, lays it down */
        for (let i = 0; i < 9; i++) A.nz(d, t + i * 0.07, 0.02, 0.4, { f: 1900, q: 3 });
        A.osc(d, t + 0.75, 180, 0.12, 0.5, { to: 90 });
        A.nz(d, t + 1.05, 0.5, 0.18, { k: 'white', ty: 'highpass', f: 3800, a: 0.04 });
      });
      return (song = A.song(id, { p: at.juke, v: 0, ref: 3.2, medium: 'jukebox', end: () => juke.now === id && juke.stop() }));
    },
    stop() {
      song?.stop(0.25);
      song = null;
      juke.now = null;
      lamps.juke.fl = undefined;
    },
    thump() {
      snd(at.juke, 0.9, (d, t) => {
        A.osc(d, t, 86, 0.25, 1, { to: 44 });
        A.nz(d, t, 0.08, 0.5, { f: 500, q: 0.7 });
        for (let i = 0; i < 4; i++) A.osc(d, t + 0.05 + i * 0.03, 900 + i * 210, 0.2, 0.05);
      });
    },
  };
  w.disposables.push({ dispose: () => song?.stop(0.1) });
  /* order wheel */
  const wheel = part(S, 0, 0, 0);
  wheel.position.copy(at.wheel);
  {
    const b = new B2();
    b.cast = false;
    b.use(M.chrome(), '#c0beb4');
    b.cyl(0, -0.02, 0, 0.02, 0.02, 0.05, 10);
    b.lathe(
      0,
      0,
      0,
      [
        [0.128, 0],
        [0.134, 0.004],
        [0.128, 0.008],
      ],
      24,
    );
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8;
      b.bar(0, 0.004, 0, Math.sin(a) * 0.13, 0.004, Math.cos(a) * 0.13, 0.003, 4);
      b.box(Math.sin(a) * 0.13, -0.012, Math.cos(a) * 0.13, 0.016, 0.026, 0.016, { r: 0.003 });
      if (i === 3 || i === 6 || i === 7) continue;
      const u = art.cells.tickets.u,
        k = i % 4,
        x0 = u[0] + ((u[2] - u[0]) * k) / 4 + 0.001,
        x1 = u[0] + ((u[2] - u[0]) * (k + 1)) / 4 - 0.002;
      for (const s of [0, PI]) {
        b.push().ry(a).t(0, -0.075, 0.13).ry(s);
        b.use(art.mat);
        b.pic(0, 0, 0.001, 0.068, 0.1, x0, u[1], x1, u[3]);
        b.pop();
      }
      b.use(M.chrome(), '#c0beb4');
    }
    wheel.add(b.build());
    (wheel.children[0].children as THREE.Mesh[]).forEach((m) => (m.matrixAutoUpdate = true));
  }
  let wv = 0;
  /* the flap */
  const flapG = part(S, -1.92, TOP - 0.018, CZ);
  {
    const b = new B2();
    b.cast = false;
    b.use(M.laminate(), '#d8cca8');
    b.box(-0.37, -0.018, -0.005, 0.72, 0.036, 0.64);
    b.use(M.chrome(), '#c4c2ba');
    b.box(-0.37, -0.024, 0.32, 0.74, 0.045, 0.014);
    flapG.add(b.build());
    (flapG.children[0].children as THREE.Mesh[]).forEach((m) => (m.matrixAutoUpdate = true));
    const p = S.at(-2.3, 0, CZ);
    flapCol = w.phys.box(p.x, p.z, 0.74, 0.62, p.y, p.y + TOP, 0, { nocam: true });
  }
  const flapE = new Ease((k) => (flapG.rotation.z = -k * 1.5), 8),
    flap: HeronObj['flap'] = {
      p: S.at(-2.3, 1.0, CZ + 0.2),
      up: false,
      set(up) {
        flap.up = up;
        flapE.go(up ? 1 : 0);
        flapCol.off = up;
        up ? S_.drawer(flap.p) : A.sfx('shut', { p: flap.p, v: 0.4 });
      },
    };
  /* the swing door: gives way to anybody who walks at it */
  const swing = part(S, -1.855, 0, P0 - 0.06);
  {
    const b = new B2();
    b.cast = false;
    b.use(M.paint(), '#7a9aa0');
    b.box(0.455, 0.03, 0, 0.93, 2.04, 0.035, { r: 0.006 });
    b.use(M.chrome(), '#a8a69e');
    for (const s of [1, -1]) (b.box(0.455, 0.05, s * 0.019, 0.88, 0.26, 0.004), b.box(0.78, 1.0, s * 0.02, 0.12, 0.28, 0.004));
    for (const s of [1, -1]) {
      b.push()
        .t(0.455, 1.52, 0)
        .ry(s > 0 ? 0 : PI);
      b.use(M.chrome(), '#a8a69e');
      b.push()
        .t(0, 0, 0.018)
        .rx(PI / 2);
      b.cyl(0, 0, 0, 0.16, 0.155, 0.01, 22);
      b.pop();
      b.use(M.gloss(), lit ? '#c8d4c0' : '#1c2222');
      b.push()
        .t(0, 0, 0.0285)
        .rx(PI / 2);
      b.cyl(0, 0, 0, 0.135, 0.135, 0.001, 22);
      b.pop();
      art.pic(b, 'staff', 0, -0.3, 0.0195, 0.2);
      b.pop();
    }
    swing.add(b.build());
    (swing.children[0].children as THREE.Mesh[]).forEach((m) => (m.matrixAutoUpdate = true));
  }
  let sa = 0,
    sv = 0,
    swung = 0;
  const sp = S.at(-1.4, 0, P0 - 0.06),
    doorCol = w.phys.box(sp.x, sp.z, 0.92, 0.1, sp.y, sp.y + 2, 0);
  /* water, from the tap at the hatch */
  const water = part(S, 0, 0, 0);
  water.position.copy(at.tap);
  {
    const b = new B2();
    b.cast = false;
    b.use(M.glass(), '#e8f4f8');
    b.cyl(0, -0.2, 0, 0.0065, 0.0055, 0.2, 7, { cap: false });
    b.col('#ffffff');
    b.lathe(
      0,
      -0.205,
      0,
      [
        [0.03, 0],
        [0.012, 0.006],
        [0.001, 0.007],
      ],
      10,
    );
    water.add(b.build());
  }
  water.visible = false;
  let flow: Loop | null = null;
  const tap: HeronObj['tap'] = {
    p: at.tap,
    on: false,
    run(on) {
      tap.on = water.visible = on;
      flow?.stop(0.1);
      flow = on ? bed('tap', 2, stream, { p: at.tap, v: 0.4, ref: 1.2 }) : null;
      A.sfx('switch', { p: at.tap, v: 0.3, r: 1.4 });
    },
  };
  w.disposables.push({ dispose: () => flow?.stop(0.1) });
  /* what falls from the ceiling since the second of April 1979 */
  const drop = new THREE.Mesh(new THREE.SphereGeometry(0.0065, 8, 6), M.gloss());
  {
    const n = drop.geometry.attributes.position.count,
      col = new Float32Array(n * 3).fill(0.5);
    drop.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  drop.scale.y = 1.5;
  g.add(drop);
  let dt0 = 0;
  /* hands of the clock */
  const hands = [0.095, 0.14].map((R, i) => {
    const b = new B2();
    b.cast = false;
    b.use(M.dull(), '#1c1a18');
    b.box(0, -0.02, 0.002 * i, i ? 0.009 : 0.014, R + 0.02, 0.002);
    const o = part(S, 2.62, 2.48, P0 + 0.05, 0, b.build());
    (o.children as THREE.Mesh[]).forEach((m) => (m.matrixAutoUpdate = true));
    return o;
  });
  const clock = (h: number, m: number) => {
    hands[0].rotation.z = -((h % 12) + m / 60) * (TAU / 12);
    hands[1].rotation.z = -(m / 60) * TAU;
  };
  /* what the wooden bird has on */
  const wear: Record<Day3, THREE.Object3D> = {} as any;
  for (const d of ['mon', 'wed', 'sat'] as Day3[]) {
    const b = new B2();
    b.cast = false;
    if (d === 'mon') {
      /* a counterman's paper cap */
      b.use(M.dull(), '#f2ecdc');
      b.prism(
        [
          [-0.075, 0],
          [0.075, 0],
          [0.066, 0.05],
          [0, 0.034],
          [-0.066, 0.05],
        ],
        -0.026,
        0.026,
      );
      b.col('#a8281c');
      b.box(0, 0.004, 0, 0.152, 0.007, 0.054);
    } else if (d === 'wed') {
      /* somebody has hung a flashlight round its neck */
      b.use(M.dull(), '#6a4a2c');
      b.tube(
        Array.from({ length: 17 }, (_, i) => [
          Math.sin((i / 16) * TAU) * 0.062,
          0.05 - 0.11 * (0.5 + 0.5 * Math.cos((i / 16) * TAU)),
          Math.cos((i / 16) * TAU) * 0.075,
        ]),
        0.004,
        5,
      );
      b.use(M.chrome(), '#b8b8b4');
      b.push().t(0, -0.07, 0.08).rx(0.25);
      rod(b, 0, -0.13, 0, 0.018, 0.018, 0.14, 12);
      b.use(M.paint(), '#a8281c');
      rod(b, 0, -0.17, 0, 0.032, 0.02, 0.045, 14);
      b.use(M.gloss(), '#fff4d0');
      rod(b, 0, -0.171, 0, 0.028, 0.028, 0.002, 14);
      b.pop();
    } else {
      /* green and gold, as big as itself */
      b.use(M.cloth(), '#1f5c46');
      b.surf(
        18,
        5,
        (u, q) => [Math.sin(u * TAU) * (0.062 + 0.02 * Math.sin(q * PI)), -0.045 + q * 0.09, Math.cos(u * TAU) * (0.058 + 0.02 * Math.sin(q * PI))],
        { closed: true, shade: (u) => (Math.floor(u * 8) % 2 ? 1 : 1.0) },
      );
      for (const s of [0, 1]) {
        for (let i = 0; i < 6; i++) {
          b.col(i % 2 ? '#d9a032' : '#1f5c46');
          b.push()
            .t(0.02 + s * 0.045, -0.07 - i * 0.052, 0.075 + 0.006 * Math.sin(i))
            .rz(0.06 * (s ? 1 : -1));
          b.box(0, 0, 0, 0.055, 0.054, 0.012, { r: 0.004 });
          b.pop();
        }
      }
    }
    const o = b.build();
    part(S, 0, 0, 0, 0, o);
    o.position.copy(d === 'mon' ? at.birdHead.clone().add(V(0.01 * l.side, 0.036, 0)) : at.birdNeck);
    if (d === 'mon') o.rotation.z = 0.12;
    (o.children as THREE.Mesh[]).forEach((m) => (m.matrixAutoUpdate = true));
    wear[d] = o;
  }
  /* four at a time */
  const pp = S.at(2.86, TOP, CZ - 0.12),
    one: THREE.Object3D[] = [];
  const packAt = (i: number) => S.at(2.86 - 0.115 + (i % 2) * 0.225, TOP + 0.004, CZ - 0.1 + (i > 1 ? -0.12 : 0.05));
  const paperG = part(S, 0, 0, 0);
  {
    const b = new B2();
    b.cast = false;
    b.use(M.dull(), '#f4efe2');
    b.box(0, 0.0005, 0, 0.5, 0.002, 0.36);
    b.quad([-0.25, 0.003, 0.18], [0.25, 0.003, 0.18], [0.25, 0.012, 0.21], [-0.25, 0.016, 0.21]);
    paperG.add(b.build());
    paperG.position.copy(S.at(2.86, TOP, CZ - 0.13));
  }
  const bags = (['open', 'shut'] as const).map((k) => {
    const b = new B2();
    b.cast = false;
    bag(b, 0, 0, 0, 0.2, k === 'open');
    return part(S, 3.24, TOP, CZ - 0.14, 0, b.build());
  });
  for (let i = 0; i < 4; i++) {
    const b = new B2();
    b.cast = false;
    pasty(b, 0, 0, 0, [0.2, -0.15, 0.1, 0.35][i], 1.04);
    const o = part(S, 0, 0, 0, 0, b.build());
    o.position.copy(packAt(i));
    (o.children as THREE.Mesh[]).forEach((m) => (m.matrixAutoUpdate = true));
    one.push(o);
  }
  for (const o of [paperG, ...bags]) o.traverse((m: any) => (m.matrixAutoUpdate = true));
  const pack: HeronObj['pack'] = {
    p: pp,
    at: [0, 1, 2, 3].map(packAt),
    one,
    bagAt: S.at(3.24, TOP + 0.24, CZ - 0.14),
    show(n) {
      one.forEach((o, i) => (o.visible = i < n));
      paperG.visible = n > 0 || bags[0].visible;
    },
    bag(k) {
      bags[0].visible = k === 'open';
      bags[1].visible = k === 'shut';
    },
  };
  pack.bag('none');
  pack.show(0);
  /* the register */
  const reg = till(w, S, 4.62, TOP, CZ - 0.24, { W: 0.4, D: 0.36, H: 0.085, col: '#5c3a26' });
  /* signs that are only there on some days */
  const notes: Record<string, THREE.Object3D> = {};
  for (const [k, n] of [
    ['wed', 'urn'],
    ['sat', 'toby'],
    ['fest', 'stall'],
  ]) {
    const b = new B2();
    b.cast = false;
    b.push().rx(-0.2);
    b.use(M.dull(), '#d8c8a0');
    b.box(0, 0, -0.006, 0.31, 0.125, 0.008);
    art.pic(b, n, 0, 0.0625, 0, 0.3);
    b.pop();
    notes[k] = part(S, 2.16, TOP, CZ - 0.02, 0, b.build());
    notes[k].traverse((m: any) => (m.matrixAutoUpdate = true));
  }
  /* letters on the glass: they belong to the front, so they are always there */
  {
    const b = w.b,
      cast = b.cast;
    b.cast = false;
    b.push()
      .t(l.x, S.at(0, 0, 0).y, S.at(0, 0, 0).z)
      .ry(S.yaw(0));
    art.pic(b, 'window', -2.75, 2.28, 0.022, 2.5);
    b.pop();
    b.cast = cast;
  }

  alive(w, S, (dt, t) => {
    const here = Math.hypot(E.cam.position.x - S.at(0, 0, -5).x, E.cam.position.z - S.at(0, 0, -5).z) < 14;
    tower.rotation.y += dt * (lamps.pie.on ? 0.22 : 0);
    if (juke.now) disc.rotation.y -= dt * 4.7;
    if (wv) {
      wheel.rotation.y += wv * dt;
      wv *= Math.exp(-dt * 0.8);
      if (Math.abs(wv) < 0.05) wv = 0;
    }
    for (let i = 0; i < 8; i++)
      if (vel[i]) {
        ang[i] += vel[i] * dt;
        vel[i] *= Math.exp(-dt * 0.75);
        if (Math.abs(vel[i]) < 0.06) vel[i] = 0;
        put(i);
      }
    flapE.tick(dt);
    /* who is at the kitchen door? */
    let want = 0;
    for (const p of [E.player.mode === 'foot' ? E.player.pos : null, ...w.actors.map((a) => (a.pos && a.speed > 0.2 ? a.pos : null))])
      if (p && Math.hypot(p.x - sp.x, p.z - sp.z) < 0.85) want = (p.z - sp.z) * l.side > 0 ? 1 : -1;
    doorCol.off = !!want;
    if (want && !swung) A.sfx('creak', { p: sp, v: 0.25 });
    swung = want;
    sv += ((want ? want * 1.35 : 0) - sa) * 34 * dt;
    sv *= Math.exp(-dt * 4.2);
    sa += sv * dt;
    swing.rotation.y = S.yaw(0) + sa;
    /* drip */
    dt0 += dt;
    if (dt0 > 2.7) {
      dt0 = 0;
      if (here)
        snd(
          at.drip,
          0.5,
          (d, q) => (A.osc(d, q, 1240, 0.22, 0.25, { to: 1310 }), A.osc(d, q, 2790, 0.12, 0.1), A.osc(d, q + 0.012, 620, 0.09, 0.16, { to: 1180 })),
          0.2,
        );
    }
    const f = Math.max(0, dt0 - 1.98),
      y0 = S.at(0, S.H - 0.02, 0).y;
    drop.visible = dt0 > 0.9;
    drop.position.set(at.drip.x, Math.max(at.drip.y, y0 - 4.9 * f * f), at.drip.z);
    drop.scale.setScalar(Math.min(1, (dt0 - 0.9) / 0.9 + 0.1));
    if (water.visible) water.scale.x = water.scale.z = 1 + 0.12 * Math.sin(t * 40);
  });
  /* the jukebox can be heard through the wall */
  let chk = 0;
  w.ups.push((dt) => {
    if (!song || (chk -= dt) > 0) return;
    chk = 0.25;
    const n = w.here?.n || '',
      q = n.startsWith('heron') || E.player.mode === 'none' ? 0.9 : S.door.t ? 0.4 : 0.16;
    if (q !== vol) song.vol((vol = q), 0.3);
  });

  const o = S.obj as HeronObj & Record<string, any>;
  Object.assign(o, {
    stools,
    seats,
    juke,
    /** the same place under the name systems.md promises */
    jukebox: juke.p,
    pies,
    pack,
    mugs: { at: MUGS.map((_, i) => at['mug' + i]), names: MUGS, linnea: LINNEA, p: at.mugsP },
    photo: at.photo,
    napkin: at.napkin,
    burn: at.burn,
    phone: at.phone,
    cork: at.cork,
    crib: at.crib,
    coffee: at.coffee,
    radio: at.radio,
    gum: {
      p: at.gum,
      turn: () =>
        snd(at.gum, 0.6, (d, t) => {
          for (let i = 0; i < 7; i++) A.nz(d, t + i * 0.05, 0.02, 0.5, { f: 1500 + i * 60, q: 2 });
          for (let i = 0; i < 6; i++) A.osc(d, t + 0.45 + i * 0.09 * (1 - i * 0.06), 1900 - i * 90, 0.04, 0.25);
        }),
    },
    wheel: {
      p: at.wheel,
      spin(q = 9) {
        wv = q;
        snd(at.wheel, 0.5, (d, t) => {
          for (let i = 0, k = 0; i < 22; i++) {
            A.nz(d, t + k, 0.014, 0.4, { f: 2400, q: 3 });
            k += 0.045 + i * i * 0.0007;
          }
        });
      },
    },
    bell: { p: at.bell, ring: () => S_.ding(at.bell) },
    flap,
    tap,
    till: reg,
    drip: at.drip,
    bird: at.bird,
    lamps,
    notes,
    posters: { window: { p: S.at(2.55, 1.42, 0.03), yaw: S.yaw(0) }, inside: { p: S.at(5.2, 1.52, -6.62), yaw: S.yaw(-PI / 2) } },
    shots: {
      counter: [S.at(1.9, 1.22, -5.3), S.at(3.55, 1.42, -7.9)],
      fern: [S.at(3.1, 1.5, -6.6), S.at(3.72, 1.45, -8.05)],
      pack: [S.at(3.35, 1.62, -6.85), S.at(2.9, 1.0, CZ - 0.12)],
      booth: [S.at(-3.3, 1.45, -2.2), S.at(-4.25, 1.0, -0.84)],
      room: [S.at(4.4, 2.0, -1.2), S.at(-1.2, 1.0, -5.6)],
      kitchen: [S.at(3.2, 1.7, -11.3), S.at(1.2, 1.05, -9.6)],
    },
    dress(d: Day3) {
      for (const k of ['mon', 'wed', 'sat'] as Day3[]) wear[k].visible = k === d;
      pies.show(
        d === 'mon' ? ['blueberry', 'blueberry', 'apple'] : d === 'wed' ? ['apple'] : ['apple', 'blueberry', 'lemon', 'thimbleberry', 'pumpkin'],
      );
      art.again('pie', pieBoard(d));
      const D = today(w, d);
      art.again('paper', paperFront(D));
      art.again('cal', wallCalendar(D));
      for (const k in notes) notes[k].visible = k === (v === 'fest' ? 'fest' : d);
      /* three minutes fast, so that people get to work */
      clock(...hour(v, D, 3));
    },
  } satisfies Partial<HeronObj> & Record<string, any>);
  o.dress(dressed(w.obj.day));
  photograph(w, S);
  return S;
}
