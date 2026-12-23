// The fourth grade, Toby's: small chairs, a hamster of great age, and leaves on the windows so that nobody has to look at the lake.
import * as THREE from 'three';
import { Builder } from '../../gfx/builder';
import { mat } from '../../gfx/materials';
import { motes } from '../../gfx/fx';
import { clamp, damp, PI, rng, TAU } from '../../core/util';
import { type Ctx, FOUR_PLAN, FOUR_SEATS, FOURTH, H } from './plan';
import type { Skin } from './shell';
import { wallM } from './corridor';
import * as T from './stuff';
export const FOURW: Skin = {
  c: '#f0e4c6',
  get m() {
    return wallM();
  },
  low: '#d6a64e',
  lh: 0.98,
  cap: '#8a5a2a',
  base: '#4a3622',
};
const [X0, Z0, X1, Z1] = FOURTH;
/** middle of the three windows */
export const WIN4 = [-3.1, -0.1, 2.9];
export const seesFour = (c: Ctx) => (p: THREE.Vector3) => {
  const inside = p.x > X0 && p.x < X1 && p.z > 0 && p.z < Z1;
  return inside || (p.z <= 0.1 && p.z > -3.4 && Math.abs(p.x - 3.3) < (c.doors.four?.isOpen ? 9 : 3.6)) || (p.z > Z1 && Math.abs(p.x) < 11);
};
export function fourth(c: Ctx) {
  const { w, art, mon } = c,
    see = seesFour(c),
    r = rng(4);
  c.area('four', see, (b) => {
    // ---- ten tables, twenty chairs, and what nine-year-olds have on tables
    const wood = ['#d8ac70', '#d0a062', '#dcb47c'],
      seat = ['#c8703a', '#3f7a74', '#c8a03a', '#a8503e', '#54708e'];
    for (let i = 0; i < 20; i += 4)
      for (const k of [0, 2]) {
        const [x] = FOUR_SEATS[i],
          z = (FOUR_SEATS[i + k][1] + FOUR_SEATS[i + k + 1][1]) / 2;
        T.at(b, x + 0.46, 0, z, -PI / 2, () => {
          T.twoTable(b, wood[(i + k) % 3], 1.16, 0.5);
          b.solid(0, 0, 0, 1.14, 0.57, 0.48, { nocam: true });
        });
      }
    FOUR_SEATS.forEach(([x, z], i) => {
      const toby = FOUR_PLAN[i] === 11;
      T.at(b, x - (toby && !mon ? -0.14 : 0), 0, z, PI / 2 + (toby ? 0 : r.r(-0.05, 0.05)), () => {
        T.smallChair(b, seat[(i * 3) % 5]);
        b.solid(0, 0, -0.04, 0.32, 0.47, 0.3, { nocam: true });
      });
      if (toby) return;
      /* paper, scissors, the shape a leaf leaves behind */
      const tx = x + 0.46;
      if (!mon) {
        b.push()
          .t(tx - 0.06, 0.571, z + r.r(-0.05, 0.05))
          .ry(-PI / 2 + r.r(-0.3, 0.3));
        b.use(T.pnt(), ['#c8502c', '#e0982c', '#b83a2c', '#d8b83a'][i % 4]);
        b.box(0, 0, 0, 0.2, 0.002, 0.16);
        b.pop();
        art.lay(b, 'plain' + (i % 4), tx + 0.1, 0.5735, z + r.r(-0.12, 0.12), 0.13, r.r(0, 6));
        if (i % 3 === 0) art.lay(b, 'plain' + ((i + 1) % 4), tx - 0.2, 0.574, z + 0.16, 0.12, r.r(0, 6));
      } else {
        b.push()
          .t(tx, 0.571, z)
          .ry(-PI / 2 + r.r(-0.1, 0.1));
        b.use(T.pnt(), ['#2f5a5a', '#7a3a2a', '#c8a03a'][i % 3]);
        b.box(0, 0, 0, 0.17, 0.016, 0.22);
        b.pop();
      }
      b.use(T.pnt(), ['#d8a03a', '#c8503a', '#3f6a8a'][i % 3]);
      b.bar(tx + 0.13, 0.578, z - 0.1, tx + 0.15, 0.578, z + 0.06, 0.0038, 5);
    });
    /* Rachel has kept to her half of the table, with a ruler */
    {
      const [x, z] = FOUR_SEATS[7],
        tx = x + 0.46;
      if (!mon) {
        b.use(T.wd(), '#e0c080');
        b.box(tx, 0.571, z - 0.3, 0.3, 0.004, 0.03);
        /* what the others made for him */
        for (let i = 0; i < 7; i++) {
          b.push()
            .t(tx + r.r(-0.05, 0.05), 0.572 + i * 0.0035, z + r.r(-0.05, 0.05))
            .ry(-PI / 2 + r.r(-0.35, 0.35));
          b.use(T.pnt(), ['#f0d8d0', '#d8e4e8', '#f0e8c8', '#e0e8d0'][i % 4]);
          b.box(0, 0, 0, 0.17, 0.003, 0.12);
          b.pop();
        }
        art.lay(b, 'mail', tx, 0.5985, z, 0.19, -PI / 2 + 0.1);
      } else {
        for (let i = 0; i < 9; i++) {
          b.push()
            .t(tx - 0.12 + (i % 3) * 0.12, 0.571, z - 0.16 + Math.floor(i / 3) * 0.15)
            .ry(-PI / 2 + r.r(-0.2, 0.2))
            .rx(-1.25);
          b.use(T.pnt(), ['#f0d8d0', '#d8e4e8', '#f0e8c8', '#e0e8d0'][i % 4]);
          b.box(0, 0, 0, 0.12, 0.002, 0.09);
          b.pop();
        }
      }
    }
    // ---- the front wall
    T.at(b, X1 - 0.005, 0, 4.75, -PI / 2, () => {
      art.hang(b, 'bb4', 0, 1.56, 0.014, 4.1, 1.2);
      b.use(T.wd(), '#b07c46');
      for (const y of [0.925, 2.165]) b.box(0, y, 0.014, 4.24, 0.05, 0.036);
      for (const s of [1, -1]) b.box(s * 2.08, 0.93, 0.014, 0.06, 1.25, 0.036);
      b.box(0, 0.9, 0.06, 4.1, 0.022, 0.09);
      b.use(T.pnt(), '#f0ead8');
      for (let i = 0; i < 6; i++) {
        b.col(['#f4f0e4', '#e8c860', '#e89a8a'][i % 3]);
        b.bar(-1.5 + i * 0.15, 0.93, 0.06, -1.43 + i * 0.15, 0.93, 0.055, 0.0055, 5);
      }
      art.hang(b, 'abc', 0, 2.36, 0.008, 4.5, 0.27);
      art.hang(b, 'clock', 2.42, 2.66, 0.028, 0.32);
      art.hang(b, 'saturn', 2.42, 2.34, 0.006, 0.36);
      b.push().t(2.42, 2.66, 0);
      T.hands(b, 9, 6, 0.16);
      b.pop();
      b.push().t(-2.55, 2.42, 0);
      T.speaker(b);
      b.pop();
    });
    /* Mr. Ostrander's desk. He sits on the edge of it: his knees do not go under */
    T.at(b, 3.2, 0, 6.85, -PI / 2, () => {
      T.bigDesk(b, { col: '#b8884e', top: '#c89a5c', W: 1.3 });
      b.push().t(-0.42, 0.735, -0.05);
      T.heap(b, 7, '#f0ead8', 8);
      b.pop();
      /* the roll book, open */
      b.use(T.pnt(), '#4a2f28');
      b.box(0.02, 0.733, 0.02, 0.44, 0.008, 0.3);
      b.col('#f2ecd8');
      for (const s of [1, -1]) b.box(0.02 + s * 0.104, 0.741, 0.02, 0.2, 0.012, 0.28, { r: 0.004 });
      b.use(T.blk(), '#3a4a7a');
      for (const s of [1, -1]) for (let i = 0; i < 10; i++) b.box(0.02 + s * 0.104, 0.7535, -0.095 + i * 0.024, 0.16, 0.0004, 0.0035);
      b.use(T.china(), '#c8603a');
      b.cyl(0.5, 0.735, 0.14, 0.037, 0.042, 0.095, 12);
      b.push().t(0.5, 0.735, -0.18);
      T.plant(b, 3, 0.2, '#6a8a4c');
      b.pop();
      /* scissors and a tower of orange paper */
      b.use(T.pnt(), '#d88a2c');
      b.box(0.28, 0.735, -0.14, 0.2, 0.05, 0.16);
    });
    /* what one bumps into is a little nearer to the window: whoever gets up comes out towards the door, and not behind the chair, where it ends */
    T.at(b, 3.92, 0, 6.85, -PI / 2, () => T.woodChair(b, '#9a6a3c', false));
    w.phys.box(4, 6.98, 0.4, 0.4, 0, 0.9, 0, { nocam: true });
    /* Saturn, by the class of 1982. It hangs exactly as high as his forehead */
    b.push().t(3.15, 1.98, 5.6).rz(0.42).rx(0.12);
    b.use(T.pnt(), '#d8a860');
    b.sphere(0, 0, 0, 0.125, 0.125, 0.125, 14, 10);
    b.col('#b88444');
    b.cyl(0, -0.02, 0, 0.1262, 0.1262, 0.022, 16, { cap: false });
    b.cyl(0, 0.045, 0, 0.1195, 0.1165, 0.016, 16, { cap: false });
    b.col('#e8dcc0');
    b.lathe(
      0,
      0,
      0,
      [
        [0.165, 0.001],
        [0.25, 0.001],
        [0.25, -0.001],
        [0.165, -0.001],
        [0.165, 0.001],
      ],
      26,
    );
    b.pop();
    b.use(T.chr(), '#c8c4b8');
    b.bar(3.15, 2.09, 5.6, 3.15, H, 5.6, 0.0012, 3);
    // ---- the wall to the corridor: the hamster's shelf, the jobs, a clothes line with streets on it
    T.at(b, 0.95, 0, Z0 + 0.19, 0, () => {
      b.use(T.wd(), '#c08f54');
      b.box(0, 0, 0, 2.6, 0.05, 0.36);
      b.box(0, 0.55, 0, 2.66, 0.03, 0.38, { r: 0.008 });
      b.box(0, 0.05, -0.17, 2.6, 0.5, 0.012);
      for (let i = 0; i <= 3; i++) b.box(-1.285 + i * 0.857, 0.05, 0, 0.026, 0.5, 0.36);
      T.row(b, -1.25, -0.5, 0.05, 0.02, 21, { h: 0.27 });
      T.row(b, -0.4, 0.2, 0.05, 0.02, 24, { h: 0.24 });
      b.use(T.pnt(), '#c8503a');
      b.box(0.86, 0.05, 0.02, 0.62, 0.2, 0.3, { r: 0.01 });
      b.col('#3f7a74');
      b.box(0.8, 0.25, 0.02, 0.5, 0.16, 0.28, { r: 0.01 });
      b.solid(0, 0, 0, 2.6, 0.6, 0.38, { nocam: true });
      /* rain boots with seedlings in them, for the science of it */
      for (const [x, k] of [
        [-1.05, 1],
        [-0.82, 2],
      ]) {
        b.use(mat(null, { rough: 0.35, key: 'rubber' }), k === 1 ? '#c8a03a' : '#3f6a8a');
        b.cyl(x, 0.58, 0.02, 0.045, 0.055, 0.2, 10);
        b.box(x, 0.58, 0.07, 0.09, 0.08, 0.2, { r: 0.03 });
        b.push().t(x, 0.66, 0.02).s(0.55);
        T.plant(b, k + 6, 0.34, '#7a9a4c', '#3a2a1c');
        b.pop();
      }
    });
    T.at(b, 0, 0, Z0 + 0.003, 0, () => {
      art.hang(b, 'jobs', -0.05, 1.42, 0.005, 0.62);
      art.hang(b, 'hamster', 1.42, 1.42, 0.005, 0.38);
      art.hang(b, 'rules', 2.28, 1.45, 0.005, 0.4);
      /* the line */
      b.use(T.cloth(), '#e8dcc0');
      const Y = (x: number) => 1.83 - 0.07 * Math.sin(((x + 4.35) / 3.7) * PI);
      b.tube(
        Array.from({ length: 15 }, (_, i) => [-4.35 + (i * 3.7) / 14, Y(-4.35 + (i * 3.7) / 14), 0.045]),
        0.004,
        4,
      );
      const line: [string, number, number][] = [
        ['draw0', -4.08, 0.42],
        ['street1', -3.58, 0.46],
        ['draw1', -3.08, 0.42],
        ['street', -2.32, 0.84],
        ['street2', -1.6, 0.46],
        ['draw3', -1.12, 0.42],
      ];
      for (const [id, x, W] of line) {
        const h = W / art.ratio(id);
        b.push().t(x, Y(x), 0.042).rz(r.r(-0.025, 0.025)).rx(-0.05);
        art.hang(b, id, 0, -h / 2 - 0.005, 0, W);
        b.use(T.wd(), '#d8b078');
        for (const s of [1, -1]) b.box(s * W * 0.36, -0.03, 0.008, 0.011, 0.06, 0.014);
        b.pop();
      }
      /* the rest are pinned below it, lower down, where their owners can see them */
      art.hang(b, 'draw4', -3.98, 1.12, 0.004, 0.42);
      art.hang(b, 'street3', -3.44, 1.1, 0.004, 0.46);
      art.hang(b, 'draw2', -2.92, 1.13, 0.004, 0.42);
    });
    // ---- the back: birthdays, a rug, a tent of a book
    T.at(b, X0 + 0.004, 0, 4.1, PI / 2, () => {
      art.hang(b, 'bday', 0.4, 1.5, 0.005, 2.6);
      art.hang(b, 'nums', 0, 1.06, 0.022, 6.6, 0.26);
      for (let i = 0; i < 9; i++) {
        b.push()
          .t(-2.9 + i * 0.27, 1.95 + 0.12 * Math.sin(i * 2.1), 0.004 + i * 0.0005)
          .rz(r.r(-0.6, 0.6));
        art.hang(b, 'plain' + (i % 4), 0, 0, 0, 0.2);
        b.pop();
      }
      if (mon)
        for (let i = 0; i < 12; i++) art.hang(b, 'plain' + (i % 4), 1.9 + (i % 4) * 0.22, 1.86 + Math.floor(i / 4) * 0.2, 0.004 + i * 0.0004, 0.19);
    });
    b.use(mat('carpet', { rough: 1, key: 'rug4' }), '#a8584a');
    b.box(-4, 0, 1.6, 1.1, 0.014, 2.3);
    b.col('#d8b060');
    b.box(-4, 0.004, 1.6, 0.86, 0.014, 2.0);
    b.use(T.cloth(), '#3f6a74');
    b.box(-4.25, 0.015, 1.1, 0.46, 0.12, 0.44, { r: 0.05 });
    b.col('#c8953a');
    b.push().t(-4.2, 0.015, 2.1).ry(0.4);
    b.box(0, 0, 0, 0.46, 0.12, 0.44, { r: 0.05 });
    b.pop();
    b.use(T.pnt(), '#7a3a5a');
    b.push().t(-3.85, 0.02, 1.62).ry(0.5);
    for (const s of [1, -1]) {
      b.push().rz(s * 0.95);
      b.box(s * 0.075, 0, 0, 0.004, 0.15, 0.2);
      b.pop();
    }
    b.pop();
    // ---- under the windows
    for (const x of WIN4) T.at(b, x, 0, Z1 - 0.13, PI, () => T.radiator(b, 22, 0.56));
    [
      [-3.9, 1, 0.34],
      [-1.0, 2, 0.24],
      [0.6, 4, 0.3],
    ].forEach(([x, s, h]) =>
      T.at(b, x, 0.76, Z1 - 0.075, s, () => {
        b.s(0.7);
        T.plant(b, s, h / 0.7, s === 2 ? '#8a8a4a' : '#5f8248');
      }),
    );
    if (!mon) leaves(c, b);
    else {
      /* the leaves have moved to the door */
      T.at(b, 3.3, 0, Z0 + 0.012, 0, () => {
        for (let i = 0; i < 26; i++) {
          const q = i / 25,
            a = q * 2.9,
            x = a < 1 ? -0.68 : a < 1.9 ? -0.68 + ((a - 1) / 0.9) * 1.36 : 0.68,
            y = a < 1 ? 0.7 + a * 1.55 : a < 1.9 ? 2.32 : 2.32 - (a - 1.9) * 1.55;
          b.push()
            .t(x + r.r(-0.05, 0.05), y + r.r(-0.05, 0.05), 0.02 + (i % 5) * 0.001)
            .rz(r.r(-1, 1));
          art.hang(b, i % 5 === 2 ? 'leaf' + (i % 6) : 'plain' + (i % 4), 0, 0, 0, 0.2);
          b.pop();
        }
      });
    }
  });
  // ---- lamps: only the row away from the windows is on
  c.area('four', see, (b) => {
    b.cast = false;
    for (const x of [-2.8, 0, 2.6]) for (const z of [2.1, 5.6]) T.at(b, x, H, z, 0, () => T.tubeLamp(b, 1.24, z < 3 && !mon ? T.tubeGlow() : null));
  });
  for (const x of [-2.4, 2]) w.light(x, H - 0.3, 2.4, '#fff0d4', mon ? 6 : 8, 7, { tag: 'four' });
  /* what the sun does to the room when it comes back off the floor */
  w.light(0.4, 1.0, 5.4, '#ffcf8a', mon ? 6 : 4.5, 6.5, { tag: 'four', pri: 1.2 });
  const dust = motes(150, [8.6, 2.6, 5], { c: '#ffe2b0', size: 0.011, vel: [0.01, -0.006, 0.008], swirl: 0.18, op: 0.55 });
  dust.follow(new THREE.Vector3(-0.1, 1.45, 5.4));
  w.scene.add(dust);
  w.ups.push(() => (dust.visible = c.areas.four![0].g.visible));
  return { hamster: hamster(c, see) };
}
/** paper leaves on the panes, as high as a child's eyes when the child sits down. Close together, except that nobody is ever finished */
function leaves(c: Ctx, b: Builder) {
  const r = rng(21),
    { art } = c;
  for (const [k, x] of WIN4.entries())
    T.at(b, x, 0, Z1 + 0.135, PI, () => {
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 11; i++) {
          if ((k === 2 && j === 2 && i > 4) || (k === 0 && j > 0 && i > 7)) continue;
          b.push()
            .t(-1.14 + i * 0.226 + r.r(-0.05, 0.05) + (j % 2) * 0.1, 0.93 + j * 0.185 + r.r(-0.04, 0.04), 0.004 + ((i * 3 + j) % 7) * 0.0008)
            .rz(r.r(-0.8, 0.8));
          const id = 'plain' + ((i * 5 + j * 3 + k) % 4),
            W = r.r(0.2, 0.25);
          art.hang(b, id, 0, 0, 0, W);
          b.pop();
          /* the same from outside, so that the sun finds something to stop it */
        }
    });
}
/** seven years old, or nine, and still turning his wheel, a little */
function hamster(c: Ctx, see: (p: THREE.Vector3) => boolean) {
  const { w, art } = c,
    G = new THREE.Vector3(1.72, 0.58, Z0 + 0.22);
  c.area('four', see, (b) => {
    T.at(b, G.x, G.y, G.z, 0, () => {
      b.use(T.pnt(), '#8a3a2a');
      b.box(0, 0, 0, 0.62, 0.05, 0.34, { r: 0.01 });
      b.use(mat('kraft', { key: 'shavings', rough: 1 }), '#f0d8a0');
      b.box(0, 0.045, 0, 0.58, 0.02, 0.3);
      b.use(T.chr(), '#b8b8b0');
      for (let i = 0; i <= 20; i++) {
        const x = -0.3 + i * 0.03;
        b.bar(x, 0.05, 0.16, x, 0.35, 0.16, 0.0016, 3);
        b.bar(x, 0.05, -0.16, x, 0.35, -0.16, 0.0016, 3);
        b.bar(x, 0.35, -0.16, x, 0.35, 0.16, 0.0016, 3);
      }
      for (const s of [1, -1]) for (let i = 1; i < 10; i++) b.bar(s * 0.3, 0.05, -0.16 + i * 0.032, s * 0.3, 0.35, -0.16 + i * 0.032, 0.0016, 3);
      for (const y of [0.05, 0.2, 0.35]) for (const s of [1, -1]) b.bar(-0.3, y, s * 0.16, 0.3, y, s * 0.16, 0.0024, 4);
      b.use(T.china(), '#e8dcc0');
      b.cyl(-0.2, 0.065, 0.08, 0.035, 0.045, 0.025, 12);
      b.use(T.pnt(), '#6a5030');
      for (let i = 0; i < 7; i++) b.sphere(-0.2 + 0.02 * Math.cos(i), 0.09, 0.08 + 0.02 * Math.sin(i * 1.7), 0.007, 0.004, 0.005, 5, 3);
      /* a house made of a milk carton */
      b.use(T.pnt(), '#d8d8d0');
      b.box(-0.18, 0.06, -0.07, 0.11, 0.1, 0.12);
      b.prism(
        [
          [-0.235, 0.16],
          [-0.125, 0.16],
          [-0.18, 0.2],
        ],
        -0.13,
        -0.01,
      );
      b.use(T.blk(), '#1c1814');
      b.box(-0.18, 0.06, -0.008, 0.06, 0.065, 0.004);
      b.use(T.wd(), '#c8a060');
      b.bar(0.36, 0.33, 0.17, 0.36, 0.05, 0.19, 0.0025, 4);
    });
    /* the log hangs on a string */
    T.at(b, G.x + 0.72, 0.9, Z0 + 0.012, 0, () => {
      art.hang(b, 'log', 0, 0, 0.012, 0.36);
      b.use(T.cloth(), '#e8dcc0');
      b.bar(0, 0.12, 0.01, 0, 0.26, 0.004, 0.0025, 4);
    });
  });
  /* the wheel and the animal move */
  const wheel = new THREE.Group(),
    q = new Builder();
  q.use(T.chr(), '#c0beb4');
  for (const z of [0.05, -0.05])
    q.tube(
      Array.from({ length: 21 }, (_, i) => [Math.cos((i / 20) * TAU) * 0.1, Math.sin((i / 20) * TAU) * 0.1, z]),
      0.0025,
      4,
      false,
    );
  for (let i = 0; i < 20; i++)
    q.bar(
      Math.cos((i / 20) * TAU) * 0.1,
      Math.sin((i / 20) * TAU) * 0.1,
      0.05,
      Math.cos((i / 20) * TAU) * 0.1,
      Math.sin((i / 20) * TAU) * 0.1,
      -0.05,
      0.0014,
      3,
    );
  for (let i = 0; i < 3; i++)
    q.bar(
      -Math.cos((i / 3) * PI) * 0.1,
      -Math.sin((i / 3) * PI) * 0.1,
      -0.05,
      Math.cos((i / 3) * PI) * 0.1,
      Math.sin((i / 3) * PI) * 0.1,
      -0.05,
      0.002,
      3,
    );
  wheel.add(q.build());
  wheel.position.set(G.x + 0.13, G.y + 0.18, G.z - 0.02);
  const pet = new THREE.Group(),
    p = new Builder();
  p.use(mat('fabric', { rough: 1, key: 'hamster' }), '#b07c48');
  p.sphere(0, 0.03, 0, 0.055, 0.034, 0.034, 12, 8);
  p.col('#c89a64');
  p.sphere(0.05, 0.036, 0, 0.026, 0.024, 0.024, 10, 7);
  p.col('#efe2c8');
  p.sphere(0.012, 0.018, 0, 0.046, 0.02, 0.029, 10, 6);
  p.col('#d8a890');
  for (const s of [1, -1]) {
    p.sphere(0.038, 0.058, s * 0.017, 0.006, 0.009, 0.008, 6, 5);
    p.sphere(0.03, 0.004, s * 0.018, 0.009, 0.005, 0.006, 6, 4);
  }
  p.sphere(0.076, 0.034, 0, 0.004, 0.004, 0.004, 5, 4);
  p.use(T.china(), '#140e0a');
  for (const s of [1, -1]) p.sphere(0.062, 0.044, s * 0.016, 0.0042, 0.0042, 0.0042, 6, 5);
  pet.add(p.build());
  for (const g of [wheel, pet]) {
    g.traverse((o: any) => {
      o.matrixAutoUpdate = true;
      if (o.isMesh) o.castShadow = false;
    });
    w.scene.add(g);
  }
  const bowl = new THREE.Vector3(G.x - 0.13, G.y + 0.065, G.z + 0.08),
    run = new THREE.Vector3(G.x + 0.13, G.y + 0.084, G.z - 0.02);
  let state: 'sleep' | 'eat' | 'run' | 'look' = 'sleep',
    k = 0,
    v = 0,
    tm = 0;
  pet.position.set(G.x - 0.03, G.y + 0.064, G.z + 0.05);
  pet.rotation.y = 0.4;
  const go = new THREE.Vector3().copy(pet.position);
  let yaw = 0.4;
  const o = {
    at: G,
    pet,
    /** 'sleep', 'eat', 'run' (his wheel) or 'look' (at whoever is there) */
    do(s: typeof state) {
      state = s;
      tm = 0;
      go.copy(s === 'eat' ? bowl : s === 'run' ? run : s === 'look' ? new THREE.Vector3(G.x + 0.02, G.y + 0.064, G.z + 0.11) : pet.position);
      yaw = s === 'eat' ? PI : s === 'run' ? 0 : s === 'look' ? -PI / 2 : pet.rotation.y;
    },
    get state() {
      return state;
    },
  };
  w.ups.push((dt) => {
    if (!c.areas.four![0].g.visible) return;
    tm += dt;
    const d = pet.position.distanceTo(go);
    if (d > 0.004) {
      pet.position.lerp(go, clamp((0.09 * dt) / d));
      pet.rotation.y = damp(pet.rotation.y, yaw, 4, dt);
    } else pet.rotation.y = damp(pet.rotation.y, yaw, 6, dt);
    k += dt * (state === 'sleep' ? 1.6 : state === 'run' ? 17 : 6);
    const breathe = state === 'sleep' ? 0.05 * Math.sin(k) : state === 'eat' ? 0.03 * Math.sin(k * 5) : 0.015 * Math.sin(k);
    pet.scale.set(1, 1 + breathe, 1 + breathe * 0.6);
    pet.position.y = go.y + (state === 'run' && d < 0.01 ? 0.003 * Math.abs(Math.sin(k)) : 0);
    v = damp(v, state === 'run' && d < 0.02 ? 5.5 : 0, state === 'run' ? 1.5 : 0.7, dt);
    wheel.rotation.z += v * dt;
    if (state === 'run' && tm > 9) o.do('sleep');
    if (state === 'eat' && tm > 14) o.do('look');
  });
  return o;
}
