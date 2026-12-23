// Upstairs: a room cut in half by masking tape, a landing with a lookout, and a bed that is made.
import * as THREE from 'three';
import { Builder } from '../../gfx/builder';
import { mat } from '../../gfx/materials';
import { halo } from '../../gfx/fx';
import { PI, V } from '../../core/util';
import * as N from '../../kit/int';
import { ball, blk, ch, clear, cloth, dial, fab, gloss, pt, shade, small, wood } from '../../kit/base';
import { Ctx, frame, U, UH } from './plan';
import { switchplate } from './right';
const y = U;
export function kids(c: Ctx) {
  const { w, d, S } = c,
    b = w.b,
    o = w.obj,
    at = o.at as Record<string, THREE.Vector3>,
    on = (t: string) => d.lamps.includes(t);
  // ---- the border. Whoever crosses it owes the other one a quarter
  b.use(mat(null, { rough: 0.9, decal: true, key: 'tape' }), '#e0d0a0');
  b.box(-2.95, y + 0.001, 0, 4.0, 0.002, 0.05);
  // ---------------------------------------------------------------- June, by the front window
  N.bed(w, [-4.4, y, 2.95, PI], { c: '#3f6a72', c2: '#d8c8a8', under: true, slept: d.light === 'night' });
  N.table(w, [-1.35, y, 3.0, -PI / 2], 1.2, 0.6, 0.74, '#9a6a3e');
  N.chair(w, [-1.95, y, 3.0, PI / 2 + 0.2], '#9a6a3e');
  /* its light is counted from in front of the shade. From inside, a hand's breadth from the wall, it would eat her map */
  N.lamp(w, [-1.2, y + 0.74, 3.5, -PI * 0.7], 'desk', {
    on: on('desk'),
    i: d.light === 'night' ? 8.5 : 6.5,
    r: 5.5,
    shade: '#c8502f',
    tag: 'desk',
  }).p.set(-1.58, y + 1.2, 3.42);
  N.tapedeck(b, -1.3, y + 0.74, 2.8, -PI / 2, '#d9682b');
  N.headphones(b, -1.42, y + 0.74, 3.16, 0.6);
  N.cassettes(b, -1.12, y + 0.74, 2.5, 9, 3);
  N.cassettes(b, -1.24, y + 0.74, 2.48, 4, 8);
  N.papers().lie(b, 'list', -1.5, y + 0.742, 2.98, 0.2, -PI / 2 + 0.2);
  // the wall over the desk: the town, as it sounds
  b.push()
    .t(-0.982, y, 0)
    .ry(-PI / 2);
  S.pic(b, 'map', 2.98, 1.46, 0.0012, 0.98, undefined, '#cfc8ba');
  for (let i = 0; i < 6; i++) {
    const x = 2.52 + i * 0.165;
    b.push()
      .t(x, 1.045 + 0.006 * Math.sin(i * 5), 0.0014)
      .rz(0.05 * Math.sin(i * 4));
    S.pic(b, 'inlay' + i, 0, 0, 0, 0.115);
    b.pop();
  }
  b.push().t(2.25, 1.56, 0.0012).rz(0.02);
  S.pic(b, 'contest', 0, 0, 0, 0.19);
  b.pop();
  small(b, () => {
    b.use(gloss(), '#c8402c');
    dial(b, 2.25, 1.665, 0.001, 0.007, 0.008, 8);
  });
  S.pic(b, 'schedule', 2.25, 1.27, 0.0012, 0.17);
  S.pic(b, 'handles', 1.24, 1.5, 0.0012, 0.2);
  // egg cartons, because a refrigerator can be heard through a floor
  for (const [x, q] of [
    [3.72, 1.93],
    [3.72, 1.63],
    [3.72, 1.33],
    [2.25, 1.93],
  ])
    N.eggs(b, x, q, 0, 0.29, '#b0a890');
  b.pop();
  at.map = V(-1.05, y + 1.45, 2.98);
  at.handles = V(-1.05, y + 1.5, 1.24);
  at.contest = V(-1.05, y + 1.5, 2.25);
  at.inlays = V(-1.05, y + 1.05, 2.9);
  // ---- her shelf
  N.shelf(w, [-4.82, y, 1.24, PI / 2], 0.9, 1.35, { n: 4, kind: 'mixed', seed: 9 });
  N.cassettes(b, -4.8, y + 1.35, 1.0, 7, 5);
  N.cassettes(b, -4.8, y + 1.35, 1.14, 5, 6);
  N.alarm(b, -4.78, y + 1.35, 1.45, PI / 2, '#7fb8ae');
  b.push()
    .t(-4.918, y + 1.62, 2.4)
    .ry(PI / 2);
  S.pic(b, 'nightsignals', 0, 0, 0.0012, 0.55, 0.75);
  b.pop();
  // what she catches with it: a rod with a microphone at the end, in her brother's sock
  N.rodmike(b, -1.16, y, 3.86, PI * 0.25, 0.12);
  N.rug(w, [-3.32, y, 3.0, PI / 2], 1.3, 0.72, '#c8a05a', '#3f6a72', '#8a3a34', 'rag');
  // the cap she takes off when she records, on the bedpost
  small(b, () => {
    b.use(cloth(), '#c87a3a');
    b.sphere(-3.88, y + 0.98, 3.95, 0.09, 0.06, 0.1, 12, 7);
  });
  // ---- since Tuesday somebody sleeps on the floor on this side of the tape
  if (d.guest || d.mom) {
    const slept = d.light === 'day' || d.light === 'home' || d.light === 'dawn';
    b.push()
      .t(-2.62, y, 1.72)
      .ry(PI / 2);
    b.use(fab(), '#d8d0bc');
    b.box(0, 0.004, 0, 0.78, 0.1, 1.82, { r: 0.045 });
    b.use(mat('curtain', { bump: 0.5, rough: 1 }), '#8a3a44');
    b.surf(
      12,
      14,
      (u, v) => {
        const px = (u - 0.5) * 0.94,
          e = Math.abs(u - 0.5) * 2;
        return [
          px + (slept ? 0.09 * (1 - v) : 0),
          Math.max(0.114, 0.13 + 0.02 * Math.sin(u * 9 + v * 6) + (slept ? 0.03 * Math.sin(v * 9 + u * 5) + 0.06 * Math.max(0, 1 - v * 4) : 0)) -
            (e > 0.84 ? (e - 0.84) * 0.7 : 0),
          -0.38 + v * 1.3,
        ];
      },
      { flip: true, us: 1, vs: 1.4 },
    );
    N.pillow(b, 0, 0.1, -0.68, 0, { c: '#efe8d8', W: 0.56, D: 0.36, dent: slept ? 1 : 0.2 });
    b.pop();
    at.guest = V(-2.62, y + 0.25, 1.72);
  }
  // ---------------------------------------------------------------- Toby, towards the yard
  N.bed(w, [-4.4, y, -2.95, 0], { c: '#a83a2c', c2: '#e8dcc0', frame: '#a87a4a', under: true, slept: d.toby && d.light !== 'evening' });
  // what is under it: a shoe box, a puck, one sock
  small(b, () => {
    b.use(mat('kraft'), '#d8c8a8');
    b.box(-4.5, y, -2.5, 0.19, 0.11, 0.32, { r: 0.004 });
    b.col('#c8402c');
    b.box(-4.5, y + 0.096, -2.5, 0.2, 0.03, 0.33, { r: 0.004 });
    b.use(blk(), '#1c1a18');
    b.cyl(-4.12, y, -2.72, 0.038, 0.038, 0.025, 16);
    b.use(cloth(), '#e8dcc0');
    b.box(-4.2, y + 0.002, -3.2, 0.08, 0.02, 0.2, { r: 0.009 });
  });
  N.dresser(w, [-1.25, y, -3.0, -PI / 2], 1.05, 3, '#a87a4a');
  o.dresser = V(-1.3, y + 0.86, -3.0);
  N.rug(w, [-3.0, y, -2.2, 0], 1.7, 1.7, '#2f6a4a', '#e8dcc0', '#e8b04a', true);
  N.shelf(w, [-4.82, y, -1.24, PI / 2], 0.9, 1.0, { n: 3, kind: 'mixed', seed: 12 });
  {
    // a jar with holes in the lid. Nobody in it, for the moment
    const [x, z] = [-4.8, -1.42];
    small(b, () => {
      b.use(clear(), '#d8e8e0');
      b.cyl(x, y + 1.0, z, 0.075, 0.075, 0.17, 18, { cap: false });
      b.use(ch(), '#a8a498');
      b.cyl(x, y + 1.17, z, 0.072, 0.072, 0.018, 18);
      b.use(blk(), '#1c1a18');
      for (let i = 0; i < 7; i++)
        b.cyl(x + 0.04 * Math.sin(i * 2.4) * (i ? 1 : 0), y + 1.1882, z + 0.04 * Math.cos(i * 2.4) * (i ? 1 : 0), 0.0045, 0.0045, 0.0006, 6);
      b.use(pt(), '#6a8a4a');
      b.sphere(x, y + 1.012, z, 0.066, 0.016, 0.066, 12, 6);
      b.use(pt(), '#8a8478');
      b.sphere(x + 0.02, y + 1.028, z + 0.015, 0.028, 0.018, 0.024, 8, 6);
    });
    b.push()
      .t(x + 0.0765, y + 1.085, z)
      .ry(PI / 2);
    S.pic(b, 'frogname', 0, 0, 0, 0.095);
    b.pop();
    at.jar = V(x + 0.1, y + 1.12, z);
  }
  small(b, () => {
    /* three trophies: two are for coming */
    for (const [z, h, q] of [
      [-1.16, 0.15, '#d8b45a'],
      [-1.03, 0.11, '#c4c2ba'],
      [-0.92, 0.11, '#c4c2ba'],
    ] as [number, number, string][]) {
      b.use(wood(), '#4a2c1c');
      b.box(-4.82, y + 1.0, z, 0.055, 0.03, 0.055);
      b.use(ch(), q);
      b.cyl(-4.82, y + 1.03, z, 0.007, 0.007, h * 0.45, 7);
      b.cyl(-4.82, y + 1.03 + h * 0.45, z, 0.012, 0.03, h * 0.5, 10);
    }
  });
  // over the dresser: a pennant from the one game they won
  b.push()
    .t(-0.982, y, 0)
    .ry(-PI / 2);
  b.use(fab(), '#2f6a4a');
  b.surf(2, 8, (u, v) => [-3.42 + v * 0.84, 1.62 + (u - 0.5) * 0.36 * (1 - v) + 0.02 * v, 0.004 + 0.008 * Math.sin(v * 9)], {
    flip: true,
    us: 0.4,
    vs: 1,
  });
  small(b, () => {
    b.use(cloth(), '#e8dcc0');
    b.box(-3.43, 1.435, 0.006, 0.05, 0.37, 0.004);
    b.use(gloss(), '#e8b84a');
    b.push().t(-3.17, 1.625, 0.012);
    b.sphere(0, 0, 0, 0.085, 0.035, 0.003, 12, 6);
    b.box(0.09, -0.03, 0, 0.03, 0.06, 0.003);
    b.pop();
  });
  b.pop();
  at.pennant = V(-1.1, y + 1.6, -3.1);
  // over his bed: the Muskies, eighteen out of twenty, and a list of street lamps that does not come out right
  b.push()
    .t(-4.918, y, 0)
    .ry(PI / 2);
  S.pic(b, 'muskies', 2.62, 1.7, 0.0012, 0.6, 0.79);
  b.push().t(3.28, 1.32, 0.0012).rz(-0.05);
  S.pic(b, 'spelling', 0, 0, 0, 0.2);
  b.pop();
  b.push().t(1.98, 1.34, 0.0012).rz(0.04);
  S.pic(b, 'lamps', 0, 0, 0, 0.18);
  b.pop();
  small(b, () => {
    for (const [x, q, k] of [
      [3.28, 1.445, '#3f7f9a'],
      [1.98, 1.46, '#c8402c'],
    ] as [number, number, string][]) {
      b.use(gloss(), k);
      dial(b, x, q, 0.001, 0.007, 0.008, 8);
    }
  });
  b.pop();
  at.spelling = V(-4.85, y + 1.3, -3.28);
  at.lamps = V(-4.85, y + 1.3, -1.98);
  // a stick that has been broken twice, and his cards, in an order that must not be touched
  small(b, () => {
    b.push()
      .t(-1.62, y + 0.01, -4.06)
      .rx(-0.09)
      .rz(-0.1);
    b.use(wood(), '#c8a070');
    b.box(0, 0.05, 0, 0.032, 1.12, 0.019, { r: 0.004 });
    b.box(-0.11, 0, 0, 0.25, 0.062, 0.012, { r: 0.004 });
    b.use(blk(), '#1c1a18');
    b.box(-0.13, -0.001, 0, 0.19, 0.064, 0.0145);
    b.box(0, 1.03, 0, 0.0345, 0.15, 0.0215, { r: 0.004 });
    b.use(pt(), '#c8402c');
    b.box(0, 0.5, 0, 0.0345, 0.07, 0.0215);
    b.pop();
    b.use(gloss(), '#c8402c');
    b.box(-3.6, y + 0.03, -1.35, 0.2, 0.08, 0.1, { r: 0.02 });
    b.use(blk(), '#1c1a18');
    for (const [a, e] of [
      [-3.67, -1.3],
      [-3.53, -1.3],
      [-3.67, -1.4],
      [-3.53, -1.4],
    ])
      b.sphere(a, y + 0.03, e, 0.026, 0.026, 0.012, 8, 6);
    b.use(gloss(), '#e8b84a');
    b.box(-3.72, y + 0.02, -1.62, 0.17, 0.07, 0.09, { r: 0.018 });
  });
  for (let i = 0; i < 8; i++)
    S.lie(b, 'card' + i, -3.28 + (i % 4) * 0.105, y + 0.013, -2.0 + Math.floor(i / 4) * 0.13, 0.062, 0.04 * Math.sin(i * 5));
  small(b, () => {
    b.use(pt(), '#c8a02a');
    b.box(-2.72, y + 0.012, -1.92, 0.1, 0.05, 0.075, { r: 0.004 });
  });
  at.cards = V(-3.1, y + 0.1, -1.95);
  // on the dresser: a night light with a story, a comb nobody uses, a jar of quarters with Dez's name crossed out
  small(b, () => {
    b.use(gloss(), '#7fb8ae');
    b.box(-1.24, y + 0.85, -3.36, 0.03, 0.012, 0.13, { r: 0.004 });
    b.use(clear(), '#e0e8e4');
    b.cyl(-1.18, y + 0.85, -2.66, 0.04, 0.045, 0.11, 14, { cap: false });
    b.use(ch(), '#c4c2ba');
    for (let i = 0; i < 6; i++)
      b.cyl(-1.18 + 0.012 * Math.sin(i * 3), y + 0.853 + i * 0.004, -2.66 + 0.012 * Math.cos(i * 3), 0.013, 0.013, 0.003, 10);
  });
  N.bowl(b, -1.2, y + 0.85, -3.12, '#e8b84a', 0.055);
  // ---- light
  o.upLamp = N.lamp(w, [-2.95, y + UH, 0, 0], 'ceil', { on: on('uplamp'), i: 15, r: 7.5, drop: 0.24, tag: 'uplamp' });
  switchplate(c, -0.984, y + 1.25, -0.42, -PI / 2);
  if (d.light === 'night') {
    w.light(-1.05, y + 0.35, -1.4, '#ffb060', 5, 5, { tag: 'nl' });
    const h = halo('#ffb060', 0.4, 0.6);
    h.position.set(-1.0, y + 0.3, -1.4);
    w.scene.add(h);
    small(b, () => {
      b.use(gloss(), '#f0e4c4');
      b.box(-0.995, y + 0.26, -1.4, 0.03, 0.09, 0.06, { r: 0.012 });
    });
  }
  // under both beds there is room for one, if he keeps his feet in
  N.hideout(w, 'under', [-3.62, y, 2.5, PI / 2], { eye: V(-4.18, y + 0.1, 2.5) });
  N.hideout(w, 'under', [-3.62, y, -2.95, PI / 2 - 0.15], { eye: V(-4.18, y + 0.1, -2.95) });
}
export function landing(c: Ctx) {
  const { w, d, S } = c,
    b = w.b,
    at = w.obj.at as Record<string, THREE.Vector3>;
  // ---- where he sits from three to five: a chair, a thermos lid, field glasses, a spiral pad
  N.foldchair(w, [0.05, y, 3.28, 0.32]);
  b.use(wood(), '#e8dcc0');
  b.box(0.6, y + 0.855, 4.02, 1.06, 0.022, 0.2, { r: 0.005 });
  N.binoculars(b, 0.74, y + 0.877, 4.0, 2.6);
  N.mug(b, 0.34, y + 0.877, 4.0, 2.2, '#3f5a58', false);
  S.lie(b, 'log', 0.53, y + 0.8785, 4.0, 0.115, PI + 0.12);
  at.log = V(0.53, y + 0.8785, 4.0);
  small(b, () => {
    b.use(pt(), '#c8a02a');
    b.bar(0.6, y + 0.882, 3.95, 0.63, y + 0.882, 4.05, 0.0035, 6);
  });
  at.lookout = V(0.55, y + 1.0, 3.95);
  // the linen chest, with a quilt from her side of the family
  b.push()
    .t(-0.6, y, -3.5)
    .ry(PI / 2);
  b.use(wood(), '#7a4a28');
  b.box(0, 0.03, 0, 0.86, 0.42, 0.4, { r: 0.01 });
  b.box(0, 0.45, 0, 0.9, 0.03, 0.44, { r: 0.01 });
  b.use(ch(), '#b89a5a');
  b.box(0, 0.38, 0.203, 0.05, 0.06, 0.006);
  b.solid(0, 0, 0, 0.9, 0.5, 0.44, { nocam: true });
  small(b, () => {
    ['#8a3a44', '#d8c8a8', '#3f6a72', '#c8a05a'].forEach((q, i) => {
      b.use(cloth(), q);
      b.box(-0.02 + 0.01 * i, 0.482 + i * 0.045, 0, 0.5 - i * 0.02, 0.046, 0.3, { r: 0.018 });
    });
  });
  b.pop();
  N.rug(w, [0.1, y, 0.7, 0], 0.78, 3.0, '#6a4a3a', '#d8b46a', '#3f5a58', 'rag');
  // the encyclopedia. The store in Marrow sold it by the volume, one a month, and closed at S
  N.shelf(w, [-0.72, y, 1.62, PI / 2], 0.8, 0.62, { n: 2, kind: 'empty' });
  b.push()
    .t(-0.72, y, 1.62)
    .ry(PI / 2);
  N.volumes(b, -0.36, 0.33, 0, 19);
  b.pop();
  N.plant(b, -0.74, y + 0.62, 1.86, { k: 0.8, pot: '#c9b48a', seed: 6 });
  at.books = V(-0.6, y + 0.6, 1.62);
  N.lamp(w, [0.1, y + UH, -0.6, 0], 'ceil', { on: d.lamps.includes('lamps'), i: 12, r: 6.5, drop: 0.2, tag: 'lamps' });
}
export function bedroom(c: Ctx) {
  const { w, d, S } = c,
    b = w.b,
    o = w.obj,
    at = o.at as Record<string, THREE.Vector3>;
  // ---- the bed: made every morning by somebody who has not slept in it
  N.bed(w, [3.88, y, 1.95, -PI / 2], { W: 1.38, c: '#b0808a', c2: '#e8dcc8', tidy: true, turn: d.mom ? 1 : 0, frame: '#7a4a28' });
  at.bed = V(3.7, y + 0.65, 1.95);
  N.rug(w, [2.5, y, 1.95, PI / 2], 1.7, 0.85, '#8a6a7a', '#e8d8b8', '#3f6a72');
  // ---- his side, by the door: a lamp and nothing. Her side, by the window: as she put it down
  for (const z of [0.98, 2.92]) {
    b.use(wood(), '#7a4a28');
    b.box(4.7, y, z, 0.4, 0.5, 0.36, { r: 0.008 });
    b.box(4.7, y + 0.5, z, 0.44, 0.022, 0.4, { r: 0.006 });
    b.col(shade('#7a4a28', 0.85));
    b.box(4.495, y + 0.3, z, 0.014, 0.14, 0.3, { r: 0.004 });
    b.use(ch(), '#b89a5a');
    ball(b, 4.48, y + 0.37, z, 0.012, 7);
    b.solid(4.7, y, z, 0.42, 0.52, 0.38, { nocam: true });
  }
  o.bedLamp = N.lamp(w, [4.76, y + 0.522, 2.98, 0], 'table', { on: !!d.mom, i: 11, r: 6.5, shade: '#e8b8a0', tag: 'bedlamp' });
  at.bedLamp = V(4.7, y + 0.95, 2.95);
  N.lamp(w, [4.78, y + 0.522, 0.95, 0], 'table', { on: false, i: 11, r: 6.5, shade: '#e8cf9a', tag: 'bedlamp2' });
  {
    /* a book about moths, open on its face, two years over the date */
    b.push()
      .t(4.6, y + 0.525, 2.84)
      .ry(-PI / 2 + 0.25);
    b.use(pt(), '#3a5a4a');
    b.push().rz(0.16);
    b.box(-0.056, 0.004, 0, 0.11, 0.012, 0.155);
    b.pop();
    b.push().rz(-0.16);
    b.box(0.056, 0.004, 0, 0.11, 0.012, 0.155);
    S.lie(b, 'moths', 0.056, 0.0165, 0, 0.108, 0, 0.15);
    b.pop();
    b.pop();
    at.book = V(4.6, y + 0.58, 2.84);
    small(b, () => {
      b.use(ch(), '#b89a5a');
      for (const s of [1, -1]) {
        b.push()
          .t(4.6 + s * 0.028, y + 0.545, 3.05)
          .rx(-0.2);
        b.tube(
          Array.from({ length: 11 }, (_, i) => [Math.sin((i / 10) * PI * 2) * 0.022, Math.cos((i / 10) * PI * 2) * 0.017, 0]),
          0.0016,
          4,
        );
        b.pop();
      }
      b.use(gloss(), '#e8c8b8');
      b.cyl(4.83, y + 0.522, 2.8, 0.024, 0.024, 0.035, 12);
    });
  }
  // ---- the wardrobe, opposite the door. The uniform is on its hanger; it was ironed for the shift of the 25th
  const W = N.wardrobe(w, [4.6, y, -2.98, -PI / 2], {
    W: 1.2,
    col: '#6a3f24',
    clothes: ['#8a5a7a', '#c8a05a', '#3f6a72', '#e8dcc0', '#7a3a34', '#4a5a4a', '#5a4a6a'],
  });
  o.wardrobe = W;
  at.wardrobe = V(4.25, y + 1.2, -2.98);
  if (!d.mom) {
    const q = new Builder();
    q.cast = false;
    /* on the left door, seen from the front */
    N.dress(q, 0.29, 1.66, 0.02, { c: '#dfe6e4', L: 0.92, collar: '#e8eeec', pin: '#2f4f6a' });
    W.doors[1].add(q.build());
    /* the shoes under it are white because he sees to it every Sunday */
    b.push()
      .t(4.18, y, -2.7)
      .ry(-PI / 2);
    N.boots(b, 0, 0, 0, 0, { kind: 'shoe', c: '#f2efe6', s: 0.86, sole: '#d8d4c4' });
    small(b, () => {
      b.use(gloss(), '#e8e4d8');
      b.cyl(0.24, 0, 0.02, 0.026, 0.026, 0.085, 12);
      b.use(gloss(), '#3f6a9a');
      b.cyl(0.24, 0.085, 0.02, 0.017, 0.017, 0.024, 10);
      b.use(cloth(), '#c8c4b4');
      b.box(0.36, 0.001, 0.04, 0.12, 0.012, 0.09, { r: 0.005 });
    });
    b.pop();
  }
  at.shoes = V(4.15, y + 0.12, -2.7);
  N.hideout(w, 'in', [4.0, y, -2.98, -PI / 2], { eye: V(4.52, y + 1.24, -2.98), box: W, r: 1.4 });
  // ---- the sewing table at the back window: wings for the lantern parade, one done, one pinned
  N.table(w, [3.42, y, -3.78, 0], 1.06, 0.56, 0.72, '#8a5a34');
  N.chair(w, [3.4, y, -3.2, PI - 0.25], '#8a5a34', '#8a3a30');
  small(b, () => {
    b.use(blk(), '#1f2422');
    b.box(3.68, y + 0.72, -3.86, 0.4, 0.045, 0.17, { r: 0.012 });
    b.box(3.84, y + 0.76, -3.86, 0.075, 0.2, 0.12, { r: 0.02 });
    b.box(3.69, y + 0.91, -3.86, 0.36, 0.085, 0.1, { r: 0.028 });
    b.box(3.54, y + 0.82, -3.86, 0.05, 0.12, 0.075, { r: 0.014 });
    b.use(ch(), '#c4c2ba');
    b.cyl(3.54, y + 0.765, -3.86, 0.006, 0.006, 0.07, 6);
    b.push()
      .t(3.895, y + 0.87, -3.86)
      .rz(-PI / 2);
    b.cyl(0, 0, 0, 0.062, 0.062, 0.018, 16);
    b.pop();
    b.use(pt(), '#d8b45a');
    b.box(3.7, y + 0.93, -3.8085, 0.2, 0.02, 0.002);
    b.use(pt(), '#c8a05a');
    b.cyl(3.74, y + 0.995, -3.86, 0.014, 0.014, 0.04, 9);
  });
  {
    /* a moth's wing: muslin over wire, painted with an eye. For somebody four feet tall */
    const wing = (X: number, Y: number, Z: number, yaw: number, tilt: number, s: number, done: boolean) => {
      b.push().t(X, Y, Z).ry(yaw).rx(tilt).s(s, s, s);
      b.use(cloth(), done ? '#d8a860' : '#e8e0cc');
      const f = (u: number, v: number) => {
        const a = v * 1.9 - 0.35,
          r = u * (0.42 + 0.1 * Math.cos(a * 2) - 0.05 * Math.sin(a * 5));
        return [Math.cos(a) * r, Math.sin(a) * r, 0.02 * Math.sin(u * 7) * (0.4 + v)];
      };
      small(b, () => {
        b.surf(8, 16, f, { flip: false, us: 0.6, vs: 0.9, shade: (u) => (done ? 0.75 + 0.45 * Math.abs(Math.sin(u * 7)) : 1) });
        if (done) {
          for (const [r, q, k] of [
            [0.062, '#3a2418', 0.004],
            [0.042, '#c8502f', 0.007],
            [0.018, '#f0e4c4', 0.01],
          ] as [number, string, number][]) {
            b.use(cloth(), q);
            b.push().t(0.2, 0.17, 0.012);
            dial(b, 0, 0, k, r, 0.001, 16);
            b.pop();
          }
        } else {
          b.use(gloss(), '#c8402c');
          for (let i = 0; i < 6; i++) {
            const p = f(0.94, 0.12 + i * 0.15);
            ball(b, p[0], p[1], p[2] + 0.006, 0.0055, 5);
          }
        }
        b.use(ch(), '#8a8a84');
        b.tube(
          Array.from({ length: 15 }, (_, i) => f(1, i / 14)),
          0.0035,
          4,
        );
      });
      b.pop();
    };
    wing(3.02, y + 0.724, -3.62, 0.25, -PI / 2, 0.92, false);
    wing(2.16, y + 1.02, -4.04, 0.0, -0.12, 1.0, true);
    b.use(ch(), '#8a8a84');
    small(b, () => ball(b, 2.2, y + 1.5, -4.11, 0.006, 6));
    S.lie(b, 'pattern', 3.3, y + 0.7225, -3.62, 0.17, 0.2);
    at.wings = V(3.1, y + 0.9, -3.65);
  }
  // ---- a dresser with a mirror; on it his cap from the wedding and what was in her pockets
  N.dresser(w, [2.24, y, -1.2, PI / 2], 1.1, 3, '#7a4a28');
  b.push()
    .t(1.998, y, -1.2)
    .ry(PI / 2);
  b.use(wood(), '#7a4a28');
  b.box(0, 0.98, 0.02, 0.76, 0.82, 0.035, { r: 0.014 });
  b.use(mat(null, { rough: 0.06, metal: 1, env: 1.4, key: 'mirror' }), '#c4ccc8');
  b.cast = false;
  b.pic(0, 1.39, 0.0385, 0.66, 0.72);
  b.cast = true;
  small(b, () => {
    b.use(gloss(), '#c9d8d4');
    b.box(-0.3, 0.85, 0.28, 0.24, 0.012, 0.16, { r: 0.005 });
    for (const [q, h, r, k] of [
      [-0.36, 0.09, 0.022, '#c8a05a'],
      [-0.3, 0.06, 0.018, '#8a5a7a'],
      [-0.24, 0.12, 0.014, '#e8c8b8'],
    ] as [number, number, number, string][]) {
      b.use(gloss(), k);
      b.cyl(q, 0.862, 0.28, r, r * 0.8, h, 10);
    }
    b.use(wood(), '#5a3220');
    b.box(0.3, 0.85, 0.26, 0.2, 0.08, 0.14, { r: 0.006 });
    b.use(ch(), '#c8c4b8');
    b.box(0.04, 0.852, 0.32, 0.2, 0.006, 0.03, { r: 0.002 });
  });
  b.pop();
  at.mirror = V(2.1, y + 1.3, -1.2);
  // his shirts live on a chair by the door, so that he does not have to open the wardrobe
  N.chair(w, [2.3, y, -0.05, PI / 2 + 0.1], '#7a4a28');
  small(b, () => {
    (
      [
        ['#7a3a30', 0.02],
        ['#3f5a58', -0.03],
        ['#8a7a4a', 0.04],
        ['#5a5f6a', 0],
      ] as [string, number][]
    ).forEach(([q, a], i) => {
      b.push()
        .t(2.32, y + 0.462 + i * 0.043, -0.05)
        .ry(PI / 2 + 0.1 + a * 2);
      b.use(cloth(), q);
      b.box(0, 0, 0, 0.33, 0.043, 0.27, { r: 0.017 });
      b.col(shade(q, 0.8));
      b.box(0, 0.036, 0.05, 0.1, 0.012, 0.09, { r: 0.005 });
      b.pop();
    });
  });
  at.shirts = V(2.35, y + 0.65, -0.05);
  // the board has been up since the fall of 1984. He does her uniform on Sundays, when the boots are done
  N.ironing(w, [4.45, y, -0.75, PI / 2 + 0.05]);
  at.ironing = V(4.35, y + 0.95, -0.75);
  frame(c, 4.918, y + 1.58, -0.75, -PI / 2, 0.36, 'diploma', '#5a3a22');
  at.diploma = V(4.85, y + 1.55, -0.75);
  N.rug(w, [3.3, y, -0.75, 0], 1.15, 2.5, '#8a6a7a', '#e8d8b8', '#3f6a72', 'rag');
  o.bedroomLamp = N.lamp(w, [3.4, y + UH, -0.6, 0], 'ceil', { on: false, i: 14, r: 7.5, drop: 0.2, tag: 'bedroom', shade: '#e8d8c8' });
  switchplate(c, 1.984, y + 1.25, -2.7, PI / 2);
  at.bedSwitch = V(2.02, y + 1.25, -2.7);
}
