// Under the town hall. Everything the town would rather not have upstairs.
// The History Room above belongs to Mrs. Kivela. Down here belongs to nobody, so every October it belongs to Ada.
import * as THREE from 'three';
import { World } from '../../core/world';
import { mat, glow } from '../../gfx/materials';
import { halo, motes } from '../../gfx/fx';
import * as N from '../../kit/int';
import { Builder } from '../../gfx/builder';
import { E } from '../../core/engine';
import { A } from '../../core/audio';
import { clamp, damp, lerp, PI, rng, TAU, V } from '../../core/util';
import {
  aluM,
  chromeM,
  clothM,
  darkM,
  Dials,
  finish,
  Leds,
  metalM,
  paintM,
  paneM,
  Paper,
  part,
  Plan,
  shelving,
  tubes,
  wire,
  woodM,
} from '../works/kit';
import * as Q from '../works/props';
import { kept } from './kept';
import { oldMarrow } from './model';
import { BOXES, PINS, sheets, type ArchiveV } from './paper';
export { archiveLife, bulbSings, fileStatement } from './life';
export type { ArchiveV } from './paper';
/** x of a column and y of a row on the long shelf; boxes are counted from the upper left */
const COL = (i: number) => 3.645 + (i % 12) * 0.29,
  ROW = (i: number) => 1.345 - Math.floor(i / 12) * 0.46,
  OPEN = [1963, 1971, 1976];
export function archive(v: ArchiveV = 'four'): World {
  const w = new World(0),
    b = w.b,
    H = 2.7,
    r = rng(51),
    O = w.obj;
  w.name = 'archive';
  w.env = {
    interior: true,
    bg: '#07090a',
    fog: { c: '#0e1412', d: 0.02, max: 0.8 },
    hemi: { s: '#7a8c80', g: '#5a4a38', i: 0.95 },
    env: 0.35,
    rim: '#2c3a34',
    amb: 'archive',
    surface: 'concrete',
    post: { exposure: 1.16, bloom: 0.5, sat: 0.98, shadow: '#6c7c78', high: '#948468', vig: 0.55 },
  };
  w.phys.height = () => -2;
  w.phys.bounds = [-7.4, -5.4, 7.4, 6.8];
  const L = new Leds(),
    D = new Dials(w),
    P = new Paper('archive-' + v, 1024, sheets(v)),
    plan = new Plan(w);
  Object.assign(O, { leds: L, dials: D, paper: P, plan, v });
  plan.room('main', -7.3, -5.3, 7.3, 5.25).room('stairs', 4.4, 5.25, 6.6, 7.6);
  D.time(16, 10);
  // ------------------------------------------------------------ the cellar
  const br = mat('brick'),
    con = mat('concrete'),
    pl = mat('damp', { bump: 0.25 }),
    IC = '#f0dcc4';
  N.floor(w, -7.2, -5.2, 7.2, 5.2, 0, con, '#a8a090');
  N.ceil(w, -7.2, -5.2, 7.2, 5.2, H, pl, '#8a8676');
  N.wall(w, -7.2, -5.2, 7.2, -5.2, H, { in_: br, ic: IC, base: null });
  N.wall(w, 7.2, -5.2, 7.2, 5.2, H, { in_: br, ic: IC, base: null });
  N.wall(w, 7.2, 5.2, -7.2, 5.2, H, { in_: br, ic: IC, base: null, ops: [{ u: 1.7, w: 1.1, k: 'door', y1: 2.2 }] });
  N.wall(w, -7.2, 5.2, -7.2, -5.2, H, { in_: br, ic: IC, base: null });
  O.door = new N.Door(w, 5.5, 0, 5.2, 0, { w: 1.06, h: 2.16, metal: true, col: '#5a6a5e', window: true });
  O.door.onSnd = (op: boolean) => A.sfx(op ? 'door' : 'shut', { v: 0.5, r: 0.8, p: O.door.p });
  plan.link('main', 'stairs', { d: O.door, k: 0.9 });
  /* whitewash up to the shoulder, long ago */
  b.use(paintM(), '#c8c4b0');
  b.cast = false;
  for (const [x, z, a, W] of [
    [0, -5.115, 0, 14.2],
    [7.115, 0, -PI / 2, 10.2],
    [-7.115, 0, PI / 2, 10.2],
    [-1.3, 5.115, PI, 11.7],
  ])
    b.at(x, 0, z, a, () => {
      b.col('#6a7a6c');
      b.pic(0, 0.55, 0, W, 1.1);
      b.col('#3f4c42');
      b.pic(0, 1.115, 0.0005, W, 0.03);
    });
  b.cast = true;
  for (const x of [-3.4, -0.35, 2.7]) {
    b.use(con, '#9a9484');
    b.box(x, 0, -1.6, 0.36, H, 0.36, { solid: true, r: 0.015 });
    b.box(x, H - 0.34, 0, 0.34, 0.34, 10.2);
  }
  N.pipe(
    w,
    [
      [-7.1, 2.3, 4.72],
      [6.9, 2.3, 4.72],
    ],
    0.07,
    '#6a5a48',
  );
  N.pipe(
    w,
    [
      [-6.8, 2.42, -5],
      [-6.8, 2.42, 4.9],
    ],
    0.05,
    '#5a6a60',
  );
  N.pipe(
    w,
    [
      [-6.5, 2.5, -5],
      [-6.5, 2.5, 4.9],
    ],
    0.035,
    '#7a4a34',
  );
  // ------------------------------------------------------------ what the town has too much of
  const lab = [0, 7, 1, 2, 5, 6, 3, 4];
  let k = 0;
  for (const z of [-4.86, -3.2])
    for (let i = 0; i < 6; i++) {
      if (z === -3.2 && i === 3) continue;
      const x = -6.0 + i * 1.72;
      N.shelf(w, [x, 0, z, 0], 1.6, 2.15, { n: 5, kind: i % 3 === 2 ? 'mixed' : 'boxes', metal: true, seed: 60 + k, D: 0.46 });
      if (z === -3.2) P.pic(b, 'lab' + lab[k % 8], x, 2.05, z + 0.236, 0.62);
      else if (i % 2) P.pic(b, 'lab' + lab[k % 8], x, 2.05, z + 0.236, 0.62);
      k++;
    }
  N.files(w, [6.86, 0, -1.55, -PI / 2], 3, 1.34, '#7a6f5c');
  b.use(clothM(), '#8a5a4a');
  b.box(6.84, 1.34, -1.1, 0.4, 0.1, 0.5, { r: 0.03 });
  Q.plant(b, 6.8, 1.34, -0.66, 1.2, '#7a8a84', 4, true);
  // ------------------------------------------------------------ the cage
  cage(w, v, P, D);
  // ------------------------------------------------------------ where Ada reads
  reader(w, v, P);
  // ------------------------------------------------------------ the town they drowned, under glass
  {
    b.push().t(-3.6, 0, 2.6);
    b.use(woodM(), '#7a5030');
    b.box(0, 0.62, 0, 2.5, 0.18, 1.5, { r: 0.01 });
    b.box(0, 0.08, 0, 2.3, 0.54, 1.3);
    b.box(0, 0, 0, 2.42, 0.09, 1.42, { r: 0.01 });
    b.solid(0, 0, 0, 2.5, 1.38, 1.5, { nocam: true });
    b.push().t(0, 0.8, 0);
    const at = oldMarrow(b, L, 5);
    O.modelLamp = b.world(at[0], at[1], at[2]);
    b.pop();
    b.use(mat(null, { rough: 0.03, transparent: true, opacity: 0.1, env: 2.4, key: 'vitrine' }), '#c8dcd8');
    b.cast = false;
    for (const s of [0, PI]) {
      b.push().ry(s).t(0, 1.1, 0.74);
      b.pic(0, 0, 0, 2.48, 0.6);
      b.pop();
    }
    for (const s of [1, -1]) {
      b.push()
        .ry((s * PI) / 2)
        .t(0, 1.1, 1.24);
      b.pic(0, 0, 0, 1.48, 0.6);
      b.pop();
    }
    b.push()
      .t(0, 1.4, 0)
      .rx(-PI / 2);
    b.pic(0, 0, 0, 2.48, 1.48);
    b.pop();
    b.cast = true;
    b.use(chromeM(), '#a88a4a');
    for (const sx of [1, -1]) for (const sz of [1, -1]) b.bar(sx * 1.24, 0.8, sz * 0.74, sx * 1.24, 1.4, sz * 0.74, 0.007, 6);
    for (const y of [0.803, 1.4]) {
      for (const sz of [1, -1]) b.bar(-1.24, y, sz * 0.74, 1.24, y, sz * 0.74, 0.007, 6);
      for (const sx of [1, -1]) b.bar(sx * 1.24, y, -0.74, sx * 1.24, y, 0.74, 0.007, 6);
    }
    P.pic(b, 'plate', 0, 0.71, 0.7535, 0.62);
    b.push()
      .t(0.62, 0.71, 0.75)
      .rx(PI / 2);
    b.cyl(0, 0, 0, 0.032, 0.03, 0.012, 16);
    b.use(darkM(), '#a8281c');
    b.cyl(0, 0.012, 0, 0.019, 0.017, 0.012, 14);
    b.pop();
    O.townBtn = b.world(0.62, 0.74, 0.78);
    /* people come down once, look for their own house, and leave a note */
    for (const [n, x, a] of [
      ['fix0', -0.98, 0.07],
      ['fix2', -0.6, -0.05],
      ['fix1', 0.94, -0.08],
    ] as const)
      P.pic(b, n, x, 0.872, 0.752, 0.17, { rz: a, curl: 0.02 });
    b.push()
      .t(1.262, 0.872, 0.2)
      .ry(PI / 2);
    P.pic(b, 'fix3', 0, 0, 0, 0.17, { rz: 0.05, curl: 0.02 });
    b.pop();
    b.pop();
    O.model = V(-3.6, 1.1, 2.6);
  }
  L.set(5, 0);
  // ------------------------------------------------------------ the map, and a lamp just for it
  {
    b.push()
      .t(-7.1, 1.55, 1.6)
      .ry(PI / 2);
    b.use(woodM(), '#5a3a22');
    b.box(0, -0.645, 0.005, 1.92, 1.29, 0.02);
    b.use(woodM(), '#6a4426');
    for (const s of [1, -1]) {
      b.box(s * 0.94, -0.645, 0.012, 0.05, 1.29, 0.04, { r: 0.006 });
      b.box(0, s * 0.62 - 0.025, 0.012, 1.92, 0.05, 0.04, { r: 0.006 });
    }
    P.pic(b, 'map', 0, 0, 0.0165, 1.8);
    if (v !== 'after')
      for (const [px, py] of PINS) {
        const x = (px - 0.5) * 1.8,
          y = (py - 0.5) * 1.188;
        b.use(chromeM(), '#c8c4b8');
        b.bar(x, y, 0.015, x + 0.002, y + 0.003, 0.034, 0.0014, 4);
        b.use(darkM(), '#c8301c');
        b.sphere(x + 0.002, y + 0.003, 0.038, 0.0095, 0.0095, 0.0095, 7, 5);
      }
    /* a brass picture lamp with a chain */
    b.use(chromeM(), '#b8924a');
    b.box(0, 0.7, 0.012, 0.14, 0.09, 0.02, { r: 0.005 });
    b.tube(
      [
        [0, 0.745, 0.02],
        [0, 0.83, 0.09],
        [0, 0.84, 0.2],
        [0, 0.79, 0.27],
      ],
      0.009,
      7,
    );
    b.push().t(0, 0.765, 0.27);
    b.use(mat(null, { rough: 0.3, metal: 0.8, side: THREE.DoubleSide, key: 'w-brass' }), '#b8924a');
    b.surf(
      1,
      8,
      (u, q) => {
        const a = -0.35 + q * PI * 1.02;
        return [(u - 0.5) * 0.86, Math.sin(a) * 0.045, Math.cos(a) * 0.045];
      },
      { flip: true },
    );
    b.use(chromeM(), '#b8924a');
    b.bar(0.3, -0.01, 0.0, 0.3, -0.2, 0.0, 0.0022, 4);
    b.sphere(0.3, -0.21, 0, 0.009, 0.011, 0.009, 8, 6);
    const q = new Builder();
    q.M.copy(b.M);
    q.use(glow('#ffd89a', 5));
    q.push()
      .t(-0.38, 0.004, 0)
      .rz(-PI / 2);
    q.cyl(0, 0, 0, 0.014, 0.014, 0.76, 10);
    q.pop();
    const g = q.build(w.scene);
    O.mapL = w.light(0, 0, 0, '#ffd090', 7, 3.6, { tag: 'map', mesh: g.children as any, pri: 1.3 });
    O.mapL.p.copy(b.world(0, -0.1, 0.12));
    O.mapSw = b.world(0.3, -0.18, 0.02);
    b.pop();
    b.pop();
    O.map = V(-6.9, 1.5, 1.6);
    b.at(-7.106, 0, 0, PI / 2, () => {
      P.pic(b, 'oct', -3.02, 1.72, 0.002, 0.4, { rz: 0.012, curl: 0.02 });
      P.pic(b, 'pad', -0.38, 1.62, 0.002, 0.27, { rz: -0.03, curl: 0.02 });
      P.pic(b, 'news0', -3.72, 1.62, 0.002, 0.24, { rz: 0.05, curl: 0.03 });
      P.pic(b, 'news1', -3.5, 1.24, 0.003, 0.24, { rz: -0.04, curl: 0.02 });
      P.pic(b, 'news2', -3.02, 1.2, 0.002, 0.24, { rz: 0.03, curl: 0.03 });
    });
  }
  N.wallphone(w, [-7.1, 1.42, -0.9, PI / 2], '#1c1a18');
  O.phone = V(-7.0, 1.4, -0.9);
  // ------------------------------------------------------------ the door side
  b.at(0, 0, 5.108, PI, () => {
    b.use(woodM(), '#8a6a44');
    b.box(-4.36, 1.12, 0.004, 0.26, 0.36, 0.008);
    P.pic(b, 'signin', -4.36, 1.3, 0.0085, 0.235, { curl: 0.012 });
    b.use(chromeM(), '#b8b4a8');
    b.box(-4.36, 1.455, 0.012, 0.1, 0.03, 0.014);
    Q.sag(b, [-4.25, 1.46, 0.012], [-4.2, 1.18, 0.02], 0.01, 0.0014, '#e8e0cc', 6);
    b.use(paintM(), '#e8b84a');
    b.push().t(-4.2, 1.12, 0.02).rz(0.12);
    b.cyl(0, -0.02, 0, 0.0036, 0.0036, 0.12, 6);
    b.pop();
    P.pic(b, 'rules', -3.9, 1.6, 0.002, 0.25, { rz: 0.02, curl: 0.015 });
    P.pic(b, 'sw', -6.5, 1.36, 0.002, 0.3);
    for (let i = 0; i < 4; i++) Q.wallSwitch(b, -6.612 + i * 0.075, 1.24, 0, i !== 3);
    D.clock(b, -5.5, 2.44, 0, 0.15);
    Q.extinguisher(b, -6.86, 0.5, 0.09, 0.2);
    b.use(chromeM(), '#8a8a82');
    b.box(-6.86, 0.9, 0.02, 0.05, 0.05, 0.03);
  });
  O.signin = V(4.36, 1.3, 5.05);
  O.clock = V(5.5, 2.44, 5.05);
  // ------------------------------------------------------------ the bucket
  bucket(w, v, P);
  // ------------------------------------------------------------ something under a sheet
  fish(w, P);
  // ------------------------------------------------------------ and along the street side
  kept(w, v, P);
  N.crate(b, -1.6, 0, 3.9, 0.3);
  N.crate(b, -1.2, 0, 4.4, -0.1, 0.5, 0.4);
  N.crate(b, -1.5, 0.35, 4.1, 0.6, 0.38, 0.3);
  N.crate(b, 1.7, 0, 4.72, 0.05, 0.5, 0.36);
  /* a banner nobody has the heart to unroll */
  b.use(clothM(), '#e8dcc0');
  b.push()
    .t(-0.4, 0.09, 4.75)
    .rz(PI / 2);
  b.cyl(0, -0.75, 0, 0.085, 0.085, 1.5, 14);
  b.use(clothM(), '#a83a2c');
  for (const q of [-0.5, 0.5]) b.cyl(0, q, 0, 0.088, 0.088, 0.05, 14, { cap: false });
  b.pop();
  N.stool(w, [-2.2, 0, -1.0, 0], 0.5);
  N.crate(b, -2.2, 0.5, -1.0, 0.4, 0.38, 0.28);
  Q.stepStool(b, -1.75, 0, -4.35, 1.2, '#5a6a60');
  // ------------------------------------------------------------ up to the History Room
  N.floor(w, 4.6, 5.2, 6.4, 7, 0, con, '#a8a090');
  for (let i = 0; i < 9; i++) {
    b.use(con, '#8a8474');
    b.box(5.5, 0, 6.2 + i * 0.28, 1.5, 0.18 * (i + 1), 0.28);
  }
  b.use(pl, '#a8a490');
  for (const s of [1, -1]) b.box(5.5 + s * 0.83, 0, 7, 0.12, 3.4, 3.5);
  b.box(5.5, 0, 8.75, 1.7, 3.4, 0.1);
  b.use(woodM(), '#5a3a22');
  b.bar(6.24, 0.95, 6.1, 6.24, 2.55, 8.6, 0.022, 7);
  w.light(5.5, 2.5, 6.6, '#ffcf90', 9, 5, { tag: 'stairs' });
  // ------------------------------------------------------------ lamps
  const bulb = N.lamp(w, [3.3, H, 1.0, 0], 'bare', { i: 13, r: 8, drop: 0.62, tag: 'bulb', c: '#ffcf96' });
  O.bulb = bulb;
  O.bulbP = V(3.3, H - 0.72, 1.0);
  tubes(w, [[-1.6, H, -2.4, 0]], { fl: 'dying', i: 11, r: 7, tag: 'bad' });
  tubes(w, [[-5.4, H, -3.98, 0]], { i: 10, r: 6.5, tag: 'aisle' });
  const [cl] = tubes(w, [[4.95, H, -3.75, 0]], { i: 13, r: 6, tag: 'cage', on: v !== 'four', pri: 1.3 });
  const ml = N.lamp(w, [-3.6, H, 2.6, 0], 'ceil', { i: 12, r: 5, drop: 0.42, shade: '#2f4a42', c: '#ffd8a0', tag: 'model' });
  {
    const h = halo('#ffd8a0', 0.7, 0.16);
    h.position.set(-3.6, 2.1, 2.6);
    w.scene.add(h);
    w.ups.push(() => (h.visible = ml.v > 0.3));
  }
  plan
    .key('main', [3.3, 1.98, 1.0], [2.9, 0, 1.3], '#ffd29a', 24, 1.24, 7, { l: bulb })
    .key('main', [-3.6, 2.2, 2.6], [-3.6, 0.8, 2.6], '#ffdcae', 26, 0.95, 5, { l: ml })
    .key('main', [4.95, 2.56, -3.55], [4.95, 0, -4.1], '#e0efe4', 22, 1.2, 5.5, { l: cl })
    .key('main', [-1.6, 2.56, -2.4], [-1.8, 0, -2.6], '#dcefe2', 16, 1.25, 6, { f: () => 0.9 })
    .hear('main', 'tube', 0.22, [-1.6, 2.6, -2.4])
    .hear('main', 'lamp', 0.12, [3.3, 2, 1], { f: () => bulb.v });
  {
    const d = motes(110, [7, 2.6, 6], {
      c: '#e8f0d8',
      size: 0.011,
      vel: [0.015, -0.008, 0.02],
      swirl: 0.25,
      add: true,
      kind: 'dot',
      op: 0.36,
    } as any) as any;
    w.scene.add(d);
    w.ups.push(() => d.follow?.(E.cam));
  }
  // ------------------------------------------------------------ it is one place with an evening in it
  let T = 0;
  w.ups.push((dt) => (T += dt));
  /** the same day, a few hours on */
  O.late = () => {
    O.gateDoor.snap(1);
    O.bucket.level = 0.97;
    O.statement.visible = true;
    D.time(20, 35);
  };
  /* the lamp in the cage comes on when the gate opens, and the other way round: scenes only say `setLights('cage', true)` */
  const set = w.setLights.bind(w);
  w.setLights = (tag: string, on: boolean) => {
    set(tag, on);
    if (tag === 'cage' && on && v === 'four') T < 0.3 ? O.late() : O.gateDoor.open();
  };
  if (v !== 'four') O.late();
  if (v === 'after') {
    O.statement.visible = false;
    D.time(11, 20);
  }
  w.mark('start', 5.5, 4.4, PI, 0)
    .mark('stairs', 5.5, 6.0, PI, 0)
    .mark('reader', 0.9, 2.3, PI, 0)
    .mark('readside', 2.3, 2.0, -PI * 0.6, 0)
    .mark('model', -3.6, 4.0, PI, 0)
    .mark('map', -6.2, 1.6, -PI / 2, 0)
    .mark('phone', -6.4, -0.9, -PI / 2, 0)
    .mark('aisle', -1.0, -4.0, -PI / 2, 0)
    .mark('cage', 4.75, -3.8, PI, 0)
    .mark('gate', 4.75, -1.7, PI, 0)
    .mark('mid', 2.6, 0.2, PI, 0)
    .mark('box', -6.0, -2.6, PI, 0)
    /* new ones */
    .mark('seat', 0.9, 2.38, PI, 0)
    .mark('modelL', -5.2, 2.6, PI / 2, 0)
    .mark('modelR', -2.0, 2.6, -PI / 2, 0)
    .mark('drawer', 5.75, -3.55, PI / 2, 0)
    .mark('shelfL', 3.95, -4.0, PI, 0)
    .mark('shelfR', 6.1, -4.15, PI, 0)
    .mark('bulb', 3.3, 1.75, PI, 0)
    .mark('bucket', 3.4, 3.85, 0, 0)
    .mark('sheet', -5.6, 3.6, 0, 0)
    .mark('booth', 5.75, 0.33, PI / 2, 0)
    .mark('mayors', 5.85, 3.1, PI / 2, 0)
    .mark('signin', 4.36, 4.4, 0, 0);
  finish(w);
  void lerp;
  void r;
  void aluM;
  return w;
}
// ================================================================ thirty-six boxes behind a gate
function cage(w: World, v: ArchiveV, P: Paper, D: Dials) {
  const b = w.b,
    O = w.obj,
    X0 = 3.46,
    Z1 = -2.35;
  void D;
  wire(b, X0, -5.1, X0, Z1, 2.36);
  wire(b, X0, Z1, 3.85, Z1, 2.36);
  wire(b, 5.25, Z1, 7.1, Z1, 2.36);
  b.box(4.55, 2.36, Z1, 1.4, 0.04, 0.04);
  b.solid(X0, 0, (-5.1 + Z1) / 2, 0.08, 2.4, 2.75, { nocam: true });
  b.solid(3.66, 0, Z1, 0.42, 2.4, 0.08, { nocam: true });
  b.solid(6.18, 0, Z1, 1.86, 2.4, 0.08, { nocam: true });
  P.pic(b, 'evac', 6.2, 1.62, Z1 + 0.02, 0.5);
  b.use(chromeM(), '#8a8a82');
  b.box(5.28, 2.3, Z1 + 0.05, 2.96, 0.05, 0.03);
  /* the gate runs on a rail, so it is never in anybody's way */
  {
    const g = part(
        w,
        3.85,
        0,
        Z1 + 0.055,
        (q) => {
          q.use(metalM(), '#6f7a6c');
          for (let i = 1; i < 17; i++) q.box(i * 0.0835, 0.05, 0, 0.007, 2.2, 0.007);
          for (let i = 0; i <= 8; i++) q.box(0.71, 0.05 + i * 0.275, 0.004, 1.42, 0.008, 0.007);
          for (const x of [0.012, 1.408]) q.box(x, 0.04, 0, 0.034, 2.22, 0.034);
          for (const y of [0.04, 1.08, 2.23]) q.box(0.71, y, 0, 1.42, 0.034, 0.034);
          q.use(chromeM(), '#8a8a82');
          for (const x of [0.2, 1.22]) {
            q.push()
              .t(x, 2.33, 0.012)
              .rx(PI / 2);
            q.cyl(0, 0, 0, 0.04, 0.04, 0.02, 14);
            q.pop();
            q.box(x, 2.24, 0.03, 0.03, 0.12, 0.008);
          }
          q.box(0.06, 1.02, 0.02, 0.09, 0.05, 0.012);
        },
        true,
      ),
      lock = part(w, 3.9, 1.0, Z1 + 0.1, (q) => {
        q.use(chromeM(), '#c8a04a');
        q.box(0, -0.04, 0, 0.055, 0.055, 0.022, { r: 0.006 });
        q.tube(
          [
            [-0.018, 0.01, 0],
            [-0.018, 0.045, 0],
            [0, 0.055, 0],
            [0.018, 0.045, 0],
            [0.018, 0.01, 0],
          ],
          0.005,
          6,
        );
      }),
      col = w.phys.box(4.55, Z1 + 0.05, 1.42, 0.1, 0, 2.3, 0, { nocam: true }) as any,
      st = {
        k: 0,
        t: 0,
        v: 0,
        open: () => {
          if (st.t) return;
          st.t = 1;
          col.off = true;
          lock.position.set(3.72, 1.12, Z1 + 0.02);
          lock.rotation.z = 0.5;
          A.sfx('coin', { v: 0.3, r: 0.7, p: O.gate });
          A.sfx('chain', { v: 0.35, p: O.gate });
        },
        close: () => {
          st.t = 0;
          col.off = false;
          lock.position.set(3.9, 1.0, Z1 + 0.1);
          lock.rotation.z = 0;
        },
        snap: (k = 1) => {
          const s = A.sfx;
          void s;
          st.t = st.k = k;
          col.off = !!k;
          if (k) {
            lock.position.set(3.72, 1.12, Z1 + 0.02);
            lock.rotation.z = 0.5;
          }
          g.position.x = 3.85 + 1.4 * k;
        },
      };
    w.ups.push((dt) => {
      if (Math.abs(st.t - st.k) < 0.0005) return;
      /* heavy: slow to start, and it knocks a little when it arrives */
      st.v = damp(st.v, clamp((st.t - st.k) * 5, -1.1, 1.1), 4, dt);
      st.k = clamp(st.k + st.v * dt, 0, 1);
      g.position.x = 3.85 + 1.4 * st.k;
    });
    O.gateDoor = st;
    O.gate = V(4.75, 1.2, Z1);
  }
  /* the long shelf */
  b.push().t(5.24, 0, -4.93);
  b.use(metalM(), '#6a746e');
  for (const x of [-1.75, -0.585, 0.585, 1.75]) b.box(x, 0, 0, 0.03, 1.86, 0.42);
  for (const y of [0.1, 0.4, 0.86, 1.32, 1.84]) b.box(0, y - 0.006, 0, 3.5, 0.025, 0.42);
  b.solid(0, 0, 0, 3.5, 1.86, 0.42, { nocam: false });
  b.pop();
  O.boxes = {};
  BOXES.forEach(([y], i) => {
    if (i < 2) return;
    const x = COL(i),
      q = ROW(i),
      z = -4.93;
    if (v === 'after') {
      /* only the dust knows what stood here */
      b.use(paintM(), '#8a9086');
      b.cast = false;
      b.box(x, q, z, 0.24, 0.0012, 0.36);
      b.cast = true;
      P.pic(b, 'b' + i, x, q - 0.013, z + 0.2125, 0.045, { h: 0.024 });
      return;
    }
    if (OPEN.includes(y)) O.boxes[y] = opener(w, P, i, y, x, q, z);
    else carton(b, P, i, x, q, z);
  });
  if (v === 'after')
    /* flattened and tied up with string: somebody will want them again */
    b.at(6.3, 0.128, -4.92, 0.04, () => {
      for (let i = 0; i < 9; i++) {
        b.use(mat('kraft'), i % 2 ? '#d8cbb0' : '#e8dcc4');
        b.box(0, i * 0.02, 0, 0.6, 0.018, 0.38);
      }
      b.use(paintM(), '#efe6d0');
      b.box(0, -0.001, 0, 0.006, 0.186, 0.385);
      b.box(0, -0.001, 0, 0.605, 0.186, 0.006);
    });
  /* a book cart with what she is looking at */
  b.push().t(4.72, 0, -4.32);
  b.use(metalM(), '#5a6a5e');
  for (const sx of [1, -1]) for (const sz of [1, -1]) b.box(sx * 0.35, 0.08, sz * 0.18, 0.025, 0.86, 0.025);
  for (const y of [0.2, 0.52, 0.86]) {
    b.box(0, y, 0, 0.72, 0.02, 0.38);
    b.box(0, y, 0.19, 0.72, 0.05, 0.012);
  }
  b.use(darkM(), '#1c1a18');
  for (const sx of [1, -1])
    for (const sz of [1, -1]) {
      b.push()
        .t(sx * 0.35 - 0.012, 0.04, sz * 0.18)
        .rz(-PI / 2);
      b.cyl(0, 0, 0, 0.04, 0.04, 0.024, 12);
      b.pop();
    }
  b.solid(0, 0, 0, 0.74, 0.95, 0.4, { nocam: true });
  if (v !== 'after') {
    b.push().t(-0.2, 0.88, 0).ry(0.05);
    carton(b, P, 0, 0, 0, 0, 0.2);
    b.pop();
    /* the last box is new, flat, and has nothing written on it yet */
    b.use(mat('kraft'), '#f4e8d0');
    b.box(0.02, 0.54, 0, 0.56, 0.022, 0.32);
    b.use(darkM(), '#a8281c');
    b.push()
      .t(0.1, 0.572, 0.06)
      .ry(0.7)
      .rz(PI / 2);
    b.cyl(0, -0.06, 0, 0.009, 0.009, 0.12, 8);
    b.pop();
  }
  N.books(b, 0.12, 0.22, 0, 3, 12);
  const top = b.world(0.17, 0.882, 0.02);
  b.pop();
  O.cage = V(4.75, 1.0, -4.4);
  {
    /* 1951, the second box: open since four o'clock */
    const g = part(w, top.x, top.y, top.z, (q) => {
      if (v !== 'after') carton(q, P, 1, 0, 0, 0, 0.2);
    });
    void g;
    const s = part(w, 4.9, 1.215, -4.3, (q) => P.flat(q, 'state', 0, 0, 0, 0.12, 0.2));
    s.visible = false;
    O.statement = s;
  }
  // ---- a cabinet with one drawer that means something
  {
    const zf = -3.45,
      x = 6.82;
    b.push()
      .t(x, 0, zf)
      .ry(-PI / 2);
    for (let i = 0; i < 2; i++) {
      const u = i * 0.47;
      b.use(metalM(), '#6f7a6c');
      if (i) b.box(u, 0, 0, 0.455, 1.34, 0.62, { r: 0.008 });
      else {
        for (const s of [1, -1]) b.box(u + s * 0.221, 0, 0, 0.014, 1.34, 0.62);
        b.box(u, 0, -0.303, 0.43, 1.34, 0.014);
        b.box(u, 0, 0, 0.44, 0.66, 0.6);
        b.box(u, 0.985, 0, 0.44, 0.355, 0.6);
      }
      for (let q = 0; q < 4; q++) {
        if (!i && q === 2) continue;
        const y = 0.05 + q * 0.315;
        b.use(metalM(), '#7d897a');
        b.box(u, y, 0.312, 0.41, 0.29, 0.014, { r: 0.005 });
        b.use(chromeM(), '#a8a89c');
        b.box(u, y + 0.195, 0.33, 0.12, 0.018, 0.022);
        P.pic(b, 'dr' + (i ? 3 - q : q === 3 ? 1 : 2), u, y + 0.25, 0.3205, 0.1, { h: 0.038 });
      }
    }
    b.solid(0.235, 0, 0, 0.94, 1.34, 0.62, { nocam: true });
    b.pop();
    const g = part(
        w,
        x,
        0.67,
        zf,
        (q) => {
          q.ry(-PI / 2);
          q.use(metalM(), '#7d897a');
          q.box(0, 0.01, 0.312, 0.41, 0.29, 0.014, { r: 0.005 });
          q.use(chromeM(), '#a8a89c');
          q.box(0, 0.205, 0.33, 0.12, 0.018, 0.022);
          P.pic(q, 'dr0', 0, 0.26, 0.3205, 0.1, { h: 0.038 });
          q.use(metalM(), '#5a645c');
          q.box(0, 0.012, 0, 0.4, 0.012, 0.6);
          for (const s of [1, -1]) q.box(s * 0.2, 0.012, 0, 0.01, 0.2, 0.6);
          const r = rng(51);
          for (let i = 0; i < 26; i++) {
            q.use(mat('kraft'), r.pick(['#ffffff', '#e0d4bc', '#d0c0a4']));
            q.box(0, 0.026, -0.26 + i * 0.0205, 0.37, 0.2 + r.r(-0.012, 0.012), 0.004);
            if (i % 3 === 0) {
              q.use(paintM(), '#efe6d0');
              q.box(r.r(-0.13, 0.13), 0.225, -0.26 + i * 0.0205, 0.07, 0.022, 0.003);
            }
          }
        },
        true,
      ),
      s = part(w, 0, 0, 0, (q) => q.ry(-PI / 2) && P.pic(q, 'state', 0, 0.19, 0.12, 0.2)),
      st = {
        k: 0,
        t: 0,
        p: V(x - 0.42, 0.98, zf),
        open: () => {
          if (!st.t) A.sfx('cabinet', { v: 0.4, p: st.p });
          st.t = 1;
        },
        close: () => {
          if (st.t) A.sfx('cabinet', { v: 0.45, r: 0.86, p: st.p });
          st.t = 0;
        },
        /** the sheet lies in the drawer */
        file: (on = true) => {
          s.visible = on;
          O.statement.visible = !on;
        },
      };
    s.visible = false;
    s.removeFromParent();
    g.add(s);
    w.ups.push((dt) => {
      st.k = damp(st.k, st.t, 6, dt);
      g.position.x = x - 0.4 * st.k;
    });
    O.drawer = st;
  }
}
/** one box with a lid and a label, standing at x,y,z and facing +z. h2: how deep */
function carton(b: Builder, P: Paper, i: number, x: number, y: number, z: number, h2 = 0.36, lid = true) {
  const t = 0.88 + 0.14 * Math.abs(Math.sin(i * 7.7)),
    kr = new THREE.Color('#e8dcc4').multiplyScalar(t);
  b.use(mat('kraft'), kr);
  b.box(x, y, z, 0.252, 0.3, h2);
  if (lid) {
    b.tint.multiplyScalar(1.07);
    b.box(x, y + 0.245, z, 0.262, 0.07, h2 + 0.012);
  }
  P.pic(b, 'b' + i, x, y + 0.128, z + h2 / 2 + 0.0015, 0.2, { rz: 0.03 * Math.sin(i * 3.1) });
}
/** a box you can pull out and look into */
function opener(w: World, P: Paper, i: number, y: number, x: number, q: number, z: number) {
  const W = 0.252,
    D = 0.36,
    g = part(
      w,
      x,
      q,
      z,
      (b) => {
        const kr = '#e2d6bd';
        b.use(mat('kraft'), kr);
        b.box(0, 0, 0, W, 0.008, D);
        for (const s of [1, -1]) {
          b.box((s * W) / 2 - s * 0.004, 0, 0, 0.008, 0.3, D);
          b.box(0, 0, (s * D) / 2 - s * 0.004, W, 0.3, 0.008);
        }
        P.pic(b, 'b' + i, 0, 0.128, D / 2 + 0.0015, 0.2, { rz: 0.03 * Math.sin(i * 3.1) });
        if (y === 1976) {
          b.push().t(0, 0.1, 0.02);
          Q.sneakers(b, 0, 0, 0, 0, '#8a7a5c', '#d8d0bc', '#c8402c');
          b.pop();
          b.use(clothM(), '#c8bfa8');
          b.box(0, 0.01, 0, 0.23, 0.09, 0.33, { r: 0.02 });
        } else if (y === 1963) {
          b.push().t(0, 0.232, 0.05).rx(-0.32);
          P.pic(b, 'any', 0, 0, 0, 0.235);
          b.use(mat('kraft'), '#b08a58');
          b.box(0, -0.051, -0.004, 0.235, 0.102, 0.005);
          b.pop();
          b.push().t(0, 0.04, -0.06).rx(-0.1);
          Q.boots(b, 0, 0, 0, 0.1, '#5a3a24', '#c8b48a', 0.115);
          b.pop();
        } else {
          b.push().t(0, 0.185, -0.105).rx(-0.3);
          b.use(darkM(), '#1c1a18');
          b.box(0, 0, 0, 0.2, 0.085, 0.09, { r: 0.006 });
          b.use(chromeM(), '#c8c4b8');
          for (const s of [1, -1]) {
            b.push()
              .t(s * 0.085, 0.042, 0.045)
              .rx(PI / 2);
            b.cyl(0, 0, 0, 0.014, 0.012, 0.022, 12);
            b.pop();
          }
          P.pic(b, 'dial', 0, 0.044, 0.046, 0.135, { h: 0.055 });
          b.pop();
          b.use(darkM(), '#c8402c');
          b.tube(
            [
              [-0.06, 0.19, -0.12],
              [-0.1, 0.17, -0.02],
              [-0.075, 0.125, 0.06],
              [0.03, 0.12, 0.12],
            ],
            0.003,
            4,
          );
          b.use(clothM(), '#b8ae98');
          b.box(0, 0.01, 0, 0.234, 0.1, 0.334, { r: 0.02 });
          /* on their sides, so that one sees at once what they are */
          for (const k of [0, 1]) {
            b.push()
              .t(-0.03 + k * 0.075, 0.148, 0.05 - k * 0.035)
              .ry(0.42)
              .rz(-PI / 2);
            Q.heels(b, -0.05, 0, 0, 0, '#8a4e2c', '#e0b048', 1);
            b.pop();
          }
        }
      },
      true,
    ),
    lid = part(w, 0, 0.245, -D / 2, (b) => {
      b.use(mat('kraft'), '#efe3cb');
      b.box(0, 0.062, D / 2, 0.262, 0.008, D + 0.012);
      for (const s of [1, -1]) {
        b.box(s * 0.129, 0, D / 2, 0.006, 0.066, D + 0.012);
        b.box(0, 0, D / 2 + s * (D / 2 + 0.004), 0.262, 0.066, 0.006);
      }
    });
  lid.removeFromParent();
  g.add(lid);
  const st = {
    g,
    k: 0,
    t: 0,
    p: V(x, q + 0.2, z + 0.32),
    open: () => {
      if (!st.t) A.sfx('paper', { v: 0.5, r: 0.7, p: st.p });
      st.t = 1;
    },
    close: () => {
      if (st.t) A.sfx('paper', { v: 0.4, r: 0.6, p: st.p });
      st.t = 0;
    },
  };
  w.ups.push((dt) => {
    st.k = damp(st.k, st.t, 5, dt);
    g.position.z = z + 0.27 * clamp(st.k * 1.5);
    lid.rotation.x = -1.95 * clamp(st.k * 1.6 - 0.6);
    lid.position.y = 0.245 + 0.05 * clamp(st.k * 1.6 - 0.6);
  });
  return st;
}
// ================================================================ one chair, one lamp, thirty-five years of newspaper
function reader(w: World, v: ArchiveV, P: Paper) {
  const b = w.b,
    O = w.obj,
    r = rng(5);
  N.table(w, [0.9, 0, 1.5, 0], 1.9, 0.95, 0.76, '#7a5a3a');
  {
    b.push().t(0.9, 0.76, 1.45);
    b.use(paintM(), '#8a9484');
    b.box(0, 0, -0.1, 0.62, 0.16, 0.6, { r: 0.02 });
    b.box(0, 0.16, -0.3, 0.6, 0.6, 0.22, { r: 0.03 });
    b.box(0, 0.7, -0.08, 0.6, 0.08, 0.62, { r: 0.025 });
    for (const s of [1, -1]) b.box(s * 0.285, 0.16, -0.05, 0.035, 0.56, 0.5);
    b.use(darkM(), '#1a1c1a');
    b.box(0, 0.165, 0.02, 0.5, 0.006, 0.34);
    for (const s of [1, -1]) {
      b.push()
        .t(s * 0.37, 0.1, 0.02)
        .rz((s * -PI) / 2);
      b.use(chromeM(), '#b8b4a8');
      b.cyl(0, 0, 0, 0.06, 0.06, 0.03, 18);
      b.sphere(0.035, 0.034, 0, 0.012, 0.02, 0.012, 8, 6);
      b.pop();
    }
    const q = new Builder(),
      { u } = P.at.film;
    q.M.copy(b.M);
    q.use(glow('#eaffea', 1.2, { map: P.t }));
    q.pic(0, 0.43, -0.186, 0.5, 0.52, u[0], u[1], u[2], u[3]);
    const g = q.build(w.scene);
    b.pop();
    O.readerL = w.light(0.9, 1.25, 1.95, '#c8f0d0', 1.7, 4.5, { mesh: g.children as any, tag: 'reader' });
    O.reader = V(0.9, 1.2, 1.6);
  }
  N.chair(w, [0.9, 0, 2.38, PI], '#7a5a3a', '#6a2f24');
  /* her cardigan has hung on this chair since September */
  b.push().t(0.9, 1.0, 2.6);
  Q.jacket(b, '#8a7a5a', { trim: '#6a5c42', L: 0.44, hanger: false, thin: 0.42 });
  b.pop();
  N.lamp(w, [1.62, 0.76, 1.6, -2.4], 'desk', { i: 7, r: 5, shade: '#2f5a4a', tag: 'desk' });
  N.books(b, 0.16, 0.76, 1.7, 4, 9);
  Q.mug(b, 1.36, 0.76, 1.86, '#e8dcc0', { full: v === 'four' });
  Q.thermos(b, 1.6, 0.76, 1.24, '#4a5a4a');
  if (v !== 'after') Q.pasty(b, 0.34, 0.76, 1.93, 0.4, v === 'late');
  P.flat(b, 'pad', 1.18, 0.7625, 1.72, -0.25, 0.2);
  b.use(paintM(), '#e8b84a');
  b.push()
    .t(1.22, 0.7685, 1.78)
    .ry(0.9)
    .rz(PI / 2);
  b.cyl(0, -0.07, 0, 0.004, 0.004, 0.14, 6);
  b.pop();
  for (let i = 0; i < 9; i++) {
    b.use(mat('kraft'), r.pick(['#ffffff', '#c8b89a']));
    b.box(0.24 + (i % 3) * 0.075, 0.76 + Math.floor(i / 3) * 0.04, 1.25, 0.07, 0.04, 0.07);
  }
  /* nobody pays for heat down here except Ada */
  b.push().t(0.24, 0, 2.18).ry(0.55);
  b.use(metalM(), '#8a7a64');
  b.box(0, 0.03, 0, 0.44, 0.26, 0.13, { r: 0.02 });
  b.use(darkM(), '#1a120e');
  b.box(0, 0.06, 0.063, 0.38, 0.2, 0.01);
  for (const y of [0.1, 0.16, 0.22]) O.leds.put(b, 0, y, 0.07, 0.35, 0.012, '#ff6a2a', 3.4, { g: 6 });
  b.use(chromeM(), '#a8a498');
  for (let i = 0; i < 8; i++) b.box(-0.17 + i * 0.0485, 0.06, 0.078, 0.004, 0.2, 0.004);
  const h = b.world(0, 0.2, 0.28);
  b.solid(0, 0, 0, 0.44, 0.3, 0.14, { nocam: true });
  b.pop();
  Q.sag(b, [0.1, 0.05, 2.14], [-0.02, 0.012, 1.2], 0.02, 0.006, '#3a2a1c', 8);
  O.heater = w.light(h.x, h.y, h.z, '#ff7a3a', 2.6, 2.4, { tag: 'heater', fl: 'fire' });
  w.ups.push(() => O.leds.set(6, O.heater.v));
}
// ================================================================ a drip with a mind of its own
function bucket(w: World, v: ArchiveV, P: Paper) {
  const b = w.b,
    O = w.obj,
    Z = 4.55,
    XS = [3.4, 2.62, 1.0];
  for (const x of XS) {
    b.use(metalM(), '#8a5a3a');
    b.push()
      .t(x, 2.3, 4.72)
      .rz(PI / 2);
    b.cyl(0, -0.05, 0, 0.088, 0.088, 0.1, 14);
    b.pop();
    b.use(darkM(), '#5a4030');
    b.sphere(x, 2.215, 4.7, 0.012, 0.016, 0.012, 8, 6);
  }
  const g = part(
      w,
      XS[0],
      0,
      Z + 0.1,
      (q) => {
        Q.bucket(q, 0, 0, 0, '#8a9a9a');
        q.push().t(0, 0.13, -0.138).ry(PI).rx(0.15);
        P.pic(q, 'bucket', 0, 0, 0.004, 0.12);
        q.pop();
      },
      true,
    ),
    water = new THREE.Mesh(
      new THREE.CircleGeometry(1, 22).rotateX(-PI / 2),
      new THREE.MeshStandardMaterial({ color: '#1c2a2c', roughness: 0.04, metalness: 0.3, envMapIntensity: 2.4 }),
    ),
    ring = new THREE.Mesh(
      new THREE.RingGeometry(0.82, 1, 24).rotateX(-PI / 2),
      new THREE.MeshBasicMaterial({ color: '#c8e0dc', transparent: true, opacity: 0, depthWrite: false }),
    ),
    drop = new THREE.Mesh(
      new THREE.SphereGeometry(0.0085, 8, 6).scale(0.8, 1.4, 0.8),
      new THREE.MeshStandardMaterial({ color: '#c8dcd8', roughness: 0.05, envMapIntensity: 3, emissive: new THREE.Color('#4a5a58') }),
    ),
    wet = new THREE.Mesh(
      new THREE.CircleGeometry(0.34, 22).rotateX(-PI / 2),
      new THREE.MeshStandardMaterial({ color: '#1a1c1a', roughness: 0.08, transparent: true, opacity: 0, envMapIntensity: 1.6, depthWrite: false }),
    ),
    col = w.phys.cyl(XS[0], Z + 0.1, 0.15, 0, 0.28, { nocam: true } as any) as any;
  g.add(water, ring);
  w.scene.add(drop, wet);
  wet.position.set(XS[0], 0.004, Z + 0.14);
  const st = {
    /** how full: 0 to 1 */ level: 0.38,
    /** over which joint it stands, and which joint drips */ at: 0,
    drips: 0,
    p: V(XS[0], 0.55, Z - 0.05),
    /** you move it. It never helps */
    move: () => {
      st.at = (st.at + 1) % XS.length;
      A.sfx('scrape', { v: 0.4, p: st.p });
      col.x = XS[st.at];
      st.p.x = XS[st.at];
      miss = 0;
    },
  };
  let T = 1.2,
    fall = -1,
    hit = 9,
    miss = 0;
  const y0 = 2.2,
    sfx = (inn: boolean) => {
      if (A.c) A.sfx('drip', { v: inn ? 0.5 : 0.3, r: inn ? 0.72 + 0.6 * st.level : 0.5, p: drop.position.clone() });
    };
  w.ups.push((dt) => {
    g.position.x = damp(g.position.x, XS[st.at], 7, dt);
    const R = lerp(0.1, 0.14, st.level),
      y = 0.012 + 0.236 * st.level,
      inn = Math.abs(g.position.x - XS[st.drips]) < 0.1;
    water.scale.setScalar(R);
    water.position.y = y;
    hit += dt;
    ring.position.set(0, y + 0.0015, -0.02);
    ring.scale.setScalar(R * clamp(hit * 1.6, 0.05, 1));
    (ring.material as any).opacity = 0.5 * clamp(1 - hit * 1.7);
    (wet.material as any).opacity = damp((wet.material as any).opacity, st.level > 0.94 || miss > 0 ? 0.55 : 0, 1.2, dt);
    wet.position.x = damp(wet.position.x, XS[st.drips], 9, dt);
    if (fall < 0) {
      T -= dt;
      const k = clamp(1 - T / 0.8);
      drop.visible = T < 0.8;
      drop.scale.setScalar(k);
      drop.position.set(XS[st.drips], y0 - 0.012 * k, 4.7);
      if (T <= 0) fall = 0;
    } else {
      fall += dt;
      const q = y0 - 4.9 * fall * fall,
        fl = inn ? y : 0;
      drop.position.y = Math.max(fl, q);
      if (q <= fl) {
        fall = -1;
        T = 1.7 + 0.9 * Math.abs(Math.sin(st.level * 90 + miss));
        sfx(inn);
        if (inn) {
          hit = 0;
          st.level = Math.min(0.985, st.level + 0.0012);
        } else if (++miss >= 2) {
          /* two on the floor, and then it finds the bucket again */
          st.drips = st.at;
          miss = 0;
          T = 2.4;
        }
      }
    }
  });
  if (v === 'late') {
    b.use(clothM(), '#c8b89a');
    b.box(3.4, 0, 4.3, 0.46, 0.022, 0.3, { r: 0.01 });
  }
  O.bucket = st;
}
// ================================================================ Smelt Days, 1962
function fish(w: World, P: Paper) {
  void P;
  const b = w.b,
    x = -5.9,
    z = 4.5,
    O = w.obj;
  b.push()
    .t(x, 0, z)
    .ry(PI - 0.35);
  b.use(woodM(), '#5a3a22');
  b.cyl(0, 0, 0, 0.2, 0.18, 0.04, 16);
  b.cyl(0, 0.04, 0, 0.02, 0.02, 0.5, 8);
  /* a smelt, one and a half meters tall, with arm holes */
  const sil = mat(null, { rough: 0.3, metal: 0.55, key: 'alu' });
  b.use(sil, '#b8c4c0');
  b.surf(
    20,
    16,
    (u, q) => {
      const a = u * TAU,
        R = 0.02 + 0.27 * Math.pow(Math.sin(Math.min(1, q * 1.06) * PI * 0.94 + 0.08), 0.62),
        s = Math.sin(a),
        c = Math.cos(a);
      return [s * R * 0.82, 0.42 + q * 1.24, c * R * (0.86 + 0.14 * q)];
    },
    { closed: true },
  );
  b.col('#7a9088');
  for (const s of [1, -1]) {
    b.push()
      .t(s * 0.2, 0.95, 0.06)
      .ry(s * 0.7)
      .rz(-s * 0.5);
    b.prism(
      [
        [0, 0],
        [s * 0.26, -0.12],
        [s * 0.22, 0.04],
      ],
      -0.008,
      0.008,
    );
    b.pop();
  }
  b.prism(
    [
      [0, 0.52],
      [0.26, 0.3],
      [0.1, 0.36],
      [0, 0.3],
      [-0.1, 0.36],
      [-0.26, 0.3],
    ],
    -0.012,
    0.012,
  );
  b.use(paintM(), '#f4efe0');
  for (const s of [1, -1]) b.sphere(s * 0.17, 1.42, 0.17, 0.075, 0.075, 0.06, 14, 10);
  b.use(darkM(), '#14120f');
  for (const s of [1, -1]) b.sphere(s * 0.185, 1.42, 0.215, 0.036, 0.036, 0.03, 10, 8);
  b.use(paintM(), '#d8705a');
  b.tube(
    [
      [-0.11, 1.26, 0.215],
      [-0.05, 1.225, 0.25],
      [0.05, 1.225, 0.25],
      [0.11, 1.26, 0.215],
    ],
    0.014,
    6,
  );
  /* and a crown, because she won */
  b.use(chromeM(), '#d8b04a');
  b.cyl(0, 1.63, 0, 0.1, 0.11, 0.06, 14, { cap: false });
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU;
    b.push().ry(a).t(0, 1.69, 0.108);
    b.prism(
      [
        [-0.03, 0],
        [0.03, 0],
        [0, 0.07],
      ],
      -0.003,
      0.003,
    );
    b.pop();
  }
  b.use(clothM(), '#c8a04a');
  b.push().t(0, 1.0, 0).rz(0.62);
  b.surf(20, 1, (u, q) => [Math.sin(u * TAU) * 0.262, (q - 0.5) * 0.075, Math.cos(u * TAU) * 0.285], { closed: true });
  b.pop();
  b.solid(0, 0, 0, 0.55, 1.6, 0.55, { nocam: true });
  O.fishP = b.world(0, 1.35, 0.35);
  b.pop();
  /* until somebody lifts it, it is only a shape under a sheet */
  const sheetM = mat(null, { rough: 1, side: THREE.DoubleSide, key: 'w-sheet' }),
    drape = (f: (a: number, q: number) => number[]) =>
      part(
        w,
        x,
        0,
        z,
        (q) => {
          q.use(sheetM, '#cfc8b6');
          q.surf(34, 14, (u, t) => f(u * TAU, t), { closed: true });
        },
        true,
      ),
    on = drape((a, t) => {
      const top = 1.79,
        fold = Math.pow(t, 1.3) * 0.05 * Math.sin(a * 7 + 1) + Math.pow(t, 2) * 0.03 * Math.sin(a * 13),
        R = t < 0.12 ? t * 1.15 : 0.138 + 0.21 * Math.pow((t - 0.12) / 0.88, 0.42) + 0.06 * t;
      return [
        Math.sin(a) * (R + fold),
        top - 0.03 * Math.cos(t * 9) - Math.pow(t, 1.12) * 1.62 + 0.03 * t * Math.sin(a * 5),
        Math.cos(a) * (R + fold),
      ];
    }),
    off = drape((a, t) => {
      const R = t * 0.46 + 0.05 * Math.sin(a * 5 + t * 9);
      return [
        0.42 + Math.sin(a) * R,
        0.012 + 0.09 * (1 - t) * (0.6 + 0.4 * Math.sin(a * 3 + t * 14)) + 0.02 * Math.sin(a * 9) * t + 0.02 * t,
        -0.42 + Math.cos(a) * R,
      ];
    });
  off.visible = false;
  O.sheet = {
    p: V(x + 0.2, 1.25, z - 0.4),
    lifted: false,
    lift: () => {
      O.sheet.lifted = true;
      on.visible = false;
      off.visible = true;
      A.sfx('whoosh', { v: 0.35, r: 0.8, p: O.sheet.p });
    },
    cover: () => {
      O.sheet.lifted = false;
      on.visible = true;
      off.visible = false;
      A.sfx('whoosh', { v: 0.25, r: 0.7, p: O.sheet.p });
    },
  };
}
