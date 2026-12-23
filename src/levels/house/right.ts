// Ground floor, right: Linnea's piano in front, the washroom behind it, and the sauna in between, where it is warm on Saturdays.
import * as THREE from 'three';
import { mat } from '../../gfx/materials';
import { PI, V } from '../../core/util';
import * as N from '../../kit/int';
import { ball, blk, ch, cloth, dial, gloss, lit, pt, small, wood } from '../../kit/base';
import { Ctx, H } from './plan';
import { pies } from './down';
export function music(c: Ctx) {
  const { w, d, S } = c,
    b = w.b,
    o = w.obj,
    at = o.at as Record<string, THREE.Vector3>;
  // ---- an upright with its lid down. Eight keys have a strip of tape, for somebody who was six
  const p = N.piano(w, [3.42, 0, 0.79, 0], { col: '#6a3a22', name: 'Ahlgren & Daughter', tape: true, open: d.date === 'week' });
  o.piano = p;
  at.piano = V(3.42, 0.8, 0.95);
  b.push().t(3.42, 0, 0.79);
  S.pic(b, d.whole ? 'waltz2' : 'waltz', -0.02, 0.965, 0.0235, 0.19);
  b.pop();
  at.waltz = V(3.4, 0.97, 0.83);
  N.metronome(b, 2.92, 1.235, 0.67, 0.3);
  {
    // June 1973. They stood on the pier because the church was being painted
    const W = 0.15,
      h = W / S.ratio('wedding');
    b.push().t(3.88, 1.235, 0.68).ry(-0.22).rx(-0.12);
    b.use(ch(), '#b89a5a');
    b.box(0, 0, 0, W + 0.026, h + 0.026, 0.012, { r: 0.004 });
    S.pic(b, 'wedding', 0, h / 2 + 0.013, 0.0068, W);
    b.pop();
    at.wedding = V(3.88, 1.35, 0.72);
  }
  N.bowl(b, 3.5, 1.235, 0.66, '#7fa0a0', 0.07);
  // the stool turns; it is still at her height
  b.push().t(3.42, 0, 1.43);
  b.use(wood({ rough: 0.35 }), '#5a3220');
  b.cyl(0, 0.44, 0, 0.165, 0.17, 0.035, 22);
  b.cyl(0, 0.2, 0, 0.022, 0.022, 0.25, 9);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * PI * 2 + 0.4;
    b.bar(0, 0.24, 0, Math.sin(a) * 0.19, 0, Math.cos(a) * 0.19, 0.016, 7);
  }
  b.use(mat('fabric', { rough: 1 }), '#8a3a30');
  b.cyl(0, 0.475, 0, 0.155, 0.15, 0.028, 20);
  b.solid(0, 0, 0, 0.3, 0.5, 0.3, { nocam: true });
  b.pop();
  // ---- the lamp in this room is off, and everybody walks past the switch
  o.pianoLamp = N.lamp(w, [2.32, 0, 0.82, 0], 'floor', { on: !!d.mom, i: 17, r: 7, tag: 'piano', shade: '#e8c0a0' });
  at.pianoLamp = V(2.32, 1.1, 0.85);
  // ---- her chair at the window. On clear days you see the ore boats from it
  N.rocker(w, [3.95, 0, 3.18, -0.42], { col: '#7a4a2a', seat: '#8a3a30' });
  b.push().t(3.95, 0, 3.18).ry(-0.42);
  if (!d.mom) {
    /* her cardigan over the back */
    b.use(cloth(), '#8a5a7a');
    b.surf(
      18,
      8,
      (u, v) => {
        const px = (u - 0.5) * 0.52,
          back = v < 0.42,
          q = back ? v / 0.42 : (v - 0.42) / 0.58,
          y = back ? 0.62 + q * 0.47 : 1.09 - q * 0.62,
          z = back ? -0.235 - q * 0.075 : -0.345 + q * 0.05;
        return [px * (1 + 0.06 * Math.sin(v * 9)), y + 0.01 * Math.sin(u * 15), z - (back ? -0.014 : 0.012) + 0.008 * Math.sin(u * 24)];
      },
      { flip: false, us: 0.5, vs: 0.9 },
    );
    for (const s of [1, -1])
      b.tube(
        [
          [s * 0.25, 1.05, -0.36],
          [s * 0.275, 0.85, -0.37],
          [s * 0.255, 0.62, -0.35],
        ],
        (t) => 0.04 - 0.01 * t,
        8,
        false,
      );
  }
  b.pop();
  at.rocker = V(3.95, 0.9, 3.0);
  N.table(w, [4.6, 0, 3.55, 0], 0.4, 0.4, 0.55, '#7a5230');
  N.basket(b, 4.6, 0.55, 3.55, 0.5, { W: 0.3, full: ['#8a5a7a', '#3f6a72', '#e8c84a'] });
  small(b, () => {
    /* two needles in a sleeve that is finished to the elbow */
    b.use(ch(), '#c4c2ba');
    b.bar(4.5, 0.82, 3.5, 4.72, 0.98, 3.42, 0.0035, 5);
    b.bar(4.66, 0.82, 3.6, 4.52, 1.0, 3.44, 0.0035, 5);
  });
  // ---- records, and a geranium that lives because Toby is responsible for it
  N.shelf(w, [2.14, 0, 1.56, PI / 2], 0.86, 0.98, { n: 3, kind: 'records', seed: 17, D: 0.32 });
  N.plant(b, 2.14, 0.98, 1.32, { k: 0.85, pot: '#e8dcc0', leaf: '#5a7a4a', seed: 21 });
  small(b, () => {
    /* the player, and one record out of its sleeve since October 1984 */
    b.use(pt(), '#c8b48a');
    b.box(2.14, 0.98, 1.74, 0.3, 0.075, 0.36, { r: 0.01 });
    b.use(blk(), '#16130f');
    b.cyl(2.15, 1.057, 1.71, 0.142, 0.142, 0.006, 28);
    b.use(pt(), '#c8502f');
    b.cyl(2.15, 1.063, 1.71, 0.045, 0.045, 0.001, 18);
    b.use(ch(), '#c4c2ba');
    b.bar(2.04, 1.085, 1.89, 2.12, 1.077, 1.78, 0.004, 5);
  });
  b.use(wood(), '#c8a070');
  b.box(4.86, 0.845, 2.3, 0.2, 0.02, 1.0, { r: 0.005 });
  N.plant(b, 4.82, 0.865, 2.1, { k: 0.95, pot: '#b8623c', leaf: '#4a7a40', bloom: '#d8402c', seed: 9 });
  small(b, () => {
    b.use(gloss(), '#3f6a72');
    b.cyl(4.83, 0.865, 2.5, 0.05, 0.06, 0.09, 14, { cap: false });
    b.bar(4.83, 0.89, 2.44, 4.83, 0.97, 2.36, 0.009, 6);
  });
  at.geranium = V(4.8, 1.05, 2.1);
  N.rug(w, [3.25, 0, 2.35, 0], 1.7, 1.7, '#8a5a7a', '#e8d8b8', '#3f6a72', true);
}
export function washroom(c: Ctx) {
  const { w, d, S } = c,
    b = w.b,
    o = w.obj,
    at = o.at as Record<string, THREE.Vector3>;
  N.basin(w, [4.918, 0, -3.02, -PI / 2]);
  /* one toothbrush more than there were on Monday, as soon as Wren stays */
  N.brushes(b, 4.843, 1.166, -2.84, ['#c8402c', '#e8a83a', '#3f7f9a', '#4a9a5a', '#e8dcc0'].slice(0, d.brushes), d.brushes > 4);
  if (d.brushes > 4) {
    /* five do not fit into the glass. It is the jar that nobody was allowed to open */
    b.push()
      .t(4.8045, 1.166 + 0.054, -2.84)
      .ry(-PI / 2);
    S.pic(b, 'jar3', 0, 0, 0.0006, 0.05, 0.026);
    b.pop();
  }
  at.brushes = V(4.8, 1.24, -2.86);
  small(b, () => {
    b.use(pt(), '#e8f0ec');
    b.box(4.843, 1.166, -3.08, 0.03, 0.022, 0.15, { r: 0.006 });
    b.use(gloss(), '#c8402c');
    b.cyl(4.843, 1.166, -3.17, 0.011, 0.011, 0.018, 8);
    b.use(gloss(), '#e8c8b8');
    b.box(4.835, 0.822, -3.235, 0.05, 0.022, 0.075, { r: 0.01 });
  });
  N.toilet(w, [4.42, 0, -3.83, 0]);
  N.washer(w, [4.5, 0, -2.1, PI]);
  pies(c, [7]);
  N.basket(b, 3.95, 0, -2.0, 0.1, { W: 0.42, full: d.mom ? ['#dfe6e4', '#8a3a30'] : ['#23583e', '#a8322a', '#3a4a6a'] });
  // under the frosted window: a shelf with what a nurse keeps, in the order in which she left it
  b.use(wood(), '#e8e4d8');
  b.box(3.25, 1.12, -4.04, 0.86, 0.02, 0.15, { r: 0.004 });
  for (const s of [1, -1]) b.box(3.25 + s * 0.38, 1.02, -4.07, 0.02, 0.1, 0.09);
  small(b, () => {
    b.use(gloss(), '#f0ece0');
    b.box(3.02, 1.14, -4.04, 0.22, 0.13, 0.1, { r: 0.008 });
    b.use(gloss(), '#c8321e');
    b.box(3.02, 1.185, -3.989, 0.06, 0.018, 0.002);
    b.box(3.02, 1.164, -3.989, 0.018, 0.06, 0.002);
    for (const [x, h, r, q] of [
      [3.24, 0.12, 0.022, '#7a4a20'],
      [3.31, 0.09, 0.026, '#3f6a72'],
      [3.4, 0.14, 0.02, '#e2d6b4'],
      [3.55, 0.07, 0.032, '#8a5a7a'],
    ] as [number, number, number, string][]) {
      b.use(gloss(), q);
      b.cyl(x, 1.14, -4.04, r, r, h, 10);
      b.use(pt(), '#f4f2ea');
      b.cyl(x, 1.14 + h, -4.04, r * 0.6, r * 0.55, 0.018, 9);
    }
  });
  // a mat, and scales that everybody pretends not to see
  b.use(mat('carpet', { bump: 0.45 }), '#7a9a98');
  b.box(4.05, 0.001, -3.02, 0.44, 0.016, 0.72, { r: 0.006 });
  small(b, () => {
    b.use(gloss(), '#c9d8d4');
    b.box(2.32, 0.01, -3.92, 0.27, 0.045, 0.27, { r: 0.012 });
    b.use(ch(), '#c4c2ba');
    b.push()
      .t(2.32, 0.0555, -3.98)
      .rx(-PI / 2);
    dial(b, 0, 0, 0, 0.045, 0.003, 16);
    b.pop();
  });
  // ---- four hooks with names, three towels
  const T = ['#c8a05a', '#7a9ab0', '#c87a3a', '#4a8a5a'],
    list = ['#e8dcc0', '#f0ece0', '#3f5a58', '#e8c84a'];
  b.push().t(3.5, 1.52, -1.782).ry(PI);
  b.use(wood(), '#8a5a34');
  b.box(0, -0.06, 0.011, 1.04, 0.1, 0.02, { r: 0.005 });
  for (let i = 0; i < 4; i++) {
    const x = 0.375 - i * 0.25;
    small(b, () => {
      b.use(ch(), '#b89a5a');
      b.bar(x, -0.01, 0.02, x, 0.004, 0.07, 0.006, 6);
      ball(b, x, 0.006, 0.072, 0.01, 7);
    });
    S.pic(b, 'hook' + i, x, 0.075, 0.003, 0.13);
    if (i !== 1 || d.mom) N.towel(b, x, -0.004, 0.012, { c: T[i], c2: list[i], L: i === 3 ? 0.56 : 0.72, W: 0.21 });
  }
  if (d.date === 'week') {
    /* the fifth hook has a board of its own, and a label that somebody made himself */
    b.use(wood(), '#a87a4a');
    b.box(-0.625, -0.06, 0.011, 0.17, 0.1, 0.02, { r: 0.005 });
    small(b, () => {
      b.use(ch(), '#c4c2ba');
      b.bar(-0.625, -0.01, 0.02, -0.625, 0.004, 0.07, 0.006, 6);
      ball(b, -0.625, 0.006, 0.072, 0.01, 7);
    });
    S.pic(b, 'hook4', -0.625, 0.075, 0.003, 0.13);
    N.towel(b, -0.625, -0.004, 0.012, { c: '#3a5a80', c2: '#f0ece0', L: 0.52, W: 0.2 });
  }
  b.pop();
  at.towels = V(3.5, 1.4, -1.85);
  o.washLamp = N.lamp(w, [3.4, H, -3.0, 0], 'ceil', {
    on: d.lamps.includes('wash'),
    i: 12,
    r: 6,
    drop: 0.16,
    shade: '#e8e4d8',
    tag: 'wash',
    c: '#ffdcb0',
  });
  at.washLamp = V(2.02, 1.25, -2.62);
  switchplate(c, 1.982, 1.25, -2.66, PI / 2);
}
/** a switch on the wall, so that every lamp has one */
export function switchplate({ w }: Ctx, x: number, y: number, z: number, yaw: number) {
  const b = w.b;
  b.push().t(x, y, z).ry(yaw);
  small(b, () => {
    b.use(pt(), '#efe6d0');
    b.box(0, -0.057, 0.004, 0.075, 0.115, 0.008, { r: 0.003 });
    b.box(0, -0.012, 0.012, 0.014, 0.026, 0.02);
  });
  b.pop();
}
export function sauna(c: Ctx) {
  const { w, d, S } = c,
    b = w.b,
    o = w.obj,
    at = o.at as Record<string, THREE.Vector3>,
    hot = !!d.sauna;
  // two benches: the upper one is for people who can stand it
  N.bench(w, [2.98, 0, 0.0, PI], 1.9, 0.56, 0.94, { col: '#d8b07a', solid: false });
  N.bench(w, [2.98, 0, -0.5, PI], 1.9, 0.44, 0.48, { col: '#d8b07a', solid: false });
  b.solid(2.98, 0, 0.0, 1.9, 0.94, 0.6, { nocam: true });
  b.solid(2.98, 0, -0.5, 1.9, 0.48, 0.44, { nocam: true });
  b.use(wood(), '#c89a5c');
  b.box(2.98, 1.36, 0.3, 1.9, 0.09, 0.022, { r: 0.006 });
  b.box(2.98, 1.6, 0.3, 1.9, 0.09, 0.022, { r: 0.006 });
  N.saunastove(w, [4.5, 0, -0.14, PI], hot);
  // the pipe goes out through the wall, as the inspector asked
  b.use(blk(), '#23211e');
  b.cyl(4.5, 0.66, 0.06, 0.055, 0.055, 1.02, 11);
  b.bar(4.5, 1.66, 0.06, 4.94, 1.72, -0.1, 0.055, 11);
  N.bucket(b, 3.62, 0.48, -0.5, 0.4);
  at.bucket = V(3.62, 0.62, -0.55);
  N.whisk(b, 2.06, 1.52, -0.7, PI / 2);
  b.push()
    .t(4.918, 1.5, -1.45)
    .ry(-PI / 2);
  S.pic(b, 'thermo', 0, 0, 0.002, 0.075);
  b.pop();
  at.thermo = V(4.88, 1.5, -1.45);
  // a small lamp behind slats, and what the stove itself gives when it is on
  small(b, () => {
    b.use(wood(), '#c89a5c');
    for (let i = 0; i < 5; i++) b.box(2.02 + 0.03 * i, 1.72, 0.27 - 0.045 * i, 0.022, 0.3, 0.02, { r: 0.004 });
  });
  const g = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), lit('#ffb060', 4).clone());
  g.position.set(2.04, 1.88, 0.22);
  w.scene.add(g);
  o.saunaLamp = w.light(2.2, 1.85, 0.05, '#ff9a4a', 7, 4.2, { mesh: g, tag: 'sauna' });
  o.saunaLamp.on = hot;
  if (hot) {
    const gl = w.light(4.45, 0.45, -0.55, '#ff6a2a', 3.4, 2.4, { fl: 'fire', tag: 'sauna' });
    void gl;
    N.towel(b, 2.4, 0.98, -0.22, { c: '#4a8a5a', c2: '#e8c84a', L: 0.4, W: 0.34 });
  }
}
