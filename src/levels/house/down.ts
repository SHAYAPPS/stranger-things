// Ground floor, left and middle: the living room where Ray sleeps, the kitchen where everybody talks, the hall with four pegs.
import * as THREE from 'three';
import { Builder } from '../../gfx/builder';
import { mat } from '../../gfx/materials';
import { C, PI, rng, V } from '../../core/util';
import * as N from '../../kit/int';
import { ball, ch, dial, gloss, lit, pt, small, wood } from '../../kit/base';
import { tube } from '../../play/tv';
import { Ctx, frame, H, U } from './plan';
import { DISHES, FAMS, HW } from './papers';
import { dayBox } from '../../kit/current';
import { pasty, Plates, tablecloth, TOP } from './table';
import './tv';
/** a fridge magnet, or a drawing pin */
const magnet = (b: Builder, x: number, y: number, z: number, c: string) => {
  b.use(gloss(), c);
  dial(b, x, y, z, 0.011, 0.007, 10);
};
export const DISH = ['#8c2f24', '#3f6a72', '#e2d6b4', '#c8862f', '#6a7a5a', '#8aa4b0', '#a8522c', '#d8cba8', '#5a4a6a', '#b8c4a0'];
export const FILL = ['#7a2f38', '#c8762c', '#3a2a50', '#a83a2c', '#c89a3a', '#7a2f38', '#5a3a24', '#c8762c', '#3a2a50'];
/** a dish from next door. Whose it is stands on a strip of tape, so that it finds its way back */
export function dish({ w, S }: Ctx, i: number, x: number, y: number, z: number, yaw: number, foil = true) {
  const b = w.b,
    long = i % 3 === 1,
    s = 0.92 + 0.05 * (i % 3);
  N.casserole(b, x, y, z, yaw, { col: DISH[i % DISH.length], long, foil, s });
  b.push().t(x, y, z).ry(yaw);
  S.pic(b, 'dish' + (i % DISHES.length), 0, 0.034, long ? 0.1055 * s : 0.128 * s, 0.13, 0.03);
  b.pop();
}
/** where the pies go, in the order in which they come through the door. By Saturday evening there are nine, one of them on the table */
const PIES: [number, number, number, number, boolean?][] = [
  [-2.62, 0.904, -3.69, 0.3, true],
  [-4.16, 1.039, -3.86, 1.8],
  [-4.79, 0.724, -1.9, 0.8],
  [-4.72, 0.904, -3.7, 1.2, true],
  [-4.49, 0.924, -2.57, 0.1],
  [-3.16, 0.381, 1.74, 0.6],
  [-0.27, 0.966, -3.84, 0.3, true],
  [4.45, 0.915, -2.14, 0.9],
];
export function pies({ w, d }: Ctx, which: number[]) {
  for (const i of which) {
    if (i >= d.pies - (d.pies > 8 ? 1 : 0)) continue;
    const [x, y, z, a, closed] = PIES[i];
    N.pie(w.b, x, y, z, a, FILL[i], { lattice: !closed });
  }
}
export function living(c: Ctx) {
  const { w, d, S } = c,
    b = w.b,
    o = w.obj,
    at = o.at as Record<string, THREE.Vector3>,
    on = (t: string) => d.lamps.includes(t);
  N.couch(w, [-4.42, 0, 2.05, PI / 2], 2, '#a86a3c');
  // his chair, turned to the television, out of the way of the arch
  N.couch(w, [-1.43, 0, 0.36, -0.12], 0.94, '#6a7a5a');
  N.rug(w, [-2.95, 0, 2.05, 0], 2.3, 1.7, '#8a4a34', '#d8b070', '#3f5a58');
  N.table(w, [-3.1, 0, 2.05, PI / 2], 1.0, 0.5, 0.38, '#8a5a34');
  N.table(w, [-4.62, 0, 0.55, 0], 0.5, 0.5, 0.55, '#8a5a34');
  N.lamp(w, [-4.62, 0.55, 0.55, 0], 'table', { on: on('lamps'), i: 16, r: 7, shade: '#e8c888', tag: 'lamps' });
  N.shelf(w, [-4.47, 0, -0.02, 0], 0.95, 1.5, { n: 4, seed: 6 });
  // the lake, painted by somebody's aunt
  b.push()
    .t(-4.9, 1.62, 3.4)
    .ry(PI / 2);
  b.use(wood(), '#5a3a22');
  b.box(0, -0.34, 0.004, 0.92, 0.68, 0.022, { r: 0.006 });
  S.pic(b, 'lake', 0, 0, 0.0165, 0.86, 0.62);
  b.pop();
  at.lake = V(-4.86, 1.6, 3.4);
  // ---- the television, and the recorder nobody can set
  const T = tube(d.tv || null),
    tv = N.tvset(w, [-1.35, 0, 3.7, -PI * 0.72], true, { tex: T.tex })!;
  tv.on = !!d.tv;
  w.ups.push((dt) => tv.on && T.tick(dt));
  o.tv = { l: tv, show: (id: string | null) => T.show(id), id: d.tv || null };
  at.tv = V(-1.5, 0.6, 3.55);
  o.vcr = N.vcr(w, [-1.35, 0.682, 3.7, -PI * 0.72], { t: d.vcr });
  b.push()
    .t(-1.35, 0.785, 3.7)
    .ry(-PI * 0.72);
  small(b, () => {
    b.use(pt(), '#23201c');
    b.box(-0.1, 0, 0.02, 0.19, 0.025, 0.105, { r: 0.003 });
    b.box(-0.09, 0.025, 0.01, 0.19, 0.025, 0.105, { r: 0.003 });
    b.use(pt(), '#efe6d0');
    b.box(-0.09, 0.03, 0.0625, 0.13, 0.014, 0.002);
  });
  b.pop();
  // ---- where he spends his evenings: a thermos and a mug within reach, and a clear view of the front door
  N.table(w, [-1.62, 0, 1.08, 0.1], 0.36, 0.34, 0.44, '#7a5230');
  N.mug(b, -1.56, 0.44, 1.0, 2.2, '#3f5a58', d.light === 'evening');
  small(b, () => {
    b.use(gloss(), '#3f5a44');
    b.cyl(-1.7, 0.44, 1.12, 0.045, 0.045, 0.22, 14);
    b.use(ch(), '#c4c2ba');
    b.cyl(-1.7, 0.66, 1.12, 0.046, 0.04, 0.06, 14);
    b.cyl(-1.7, 0.44, 1.12, 0.0465, 0.0465, 0.02, 14);
  });
  // what is on the low table: a schoolbook, the newspaper, a cup
  N.books(b, -3.0, 0.38, 2.36, 4, 5);
  N.newspaper(b, d.date, -3.16, 0.381, 1.98, 0.5);
  if (d.table !== 'morning' && d.pies < 6) N.mug(b, -3.0, 0.38, 1.72, 0.4, '#c8642f', false);
  // ---- the couch is his bed: he has not slept upstairs since
  if (d.couch === 'slept') {
    N.pillow(b, -4.26, 0.5, 2.74, PI / 2, { c: '#efe8d8', W: 0.42, D: 0.56, dent: 1, tilt: 0 });
    N.blanket(b, -4.16, 0.5, 1.8, PI / 2, { c: '#7a5a3a', c2: '#c8a05a', W: 1.24, D: 0.72, seed: 2, drop: 0.3 });
  } else if (d.couch === 'folded') {
    small(b, () => {
      b.use(mat('curtain', { side: THREE.DoubleSide, rough: 1 }), '#7a5a3a');
      b.box(-4.24, 0.5, 2.72, 0.44, 0.1, 0.34, { r: 0.035 });
      b.col('#c8a05a');
      b.box(-4.24, 0.502, 2.6, 0.446, 0.1, 0.03, { r: 0.012 });
    });
    N.pillow(b, -4.26, 0.6, 2.72, PI / 2, { c: '#efe8d8', W: 0.34, D: 0.52 });
  } else {
    const q = d.table === 'morning';
    N.pillow(b, -4.5, 0.55, q ? 2.78 : 2.62, PI / 2, { c: '#3f6a72', W: 0.38, D: 0.38, tilt: 1.15 });
    N.pillow(b, -4.46, 0.55, q ? 0.82 : 1.42, PI / 2 + 0.2, { c: '#c87a3a', W: 0.36, D: 0.36, tilt: 1.1 });
  }
  at.couch = V(-4.2, 0.55, 2.5);
  if (d.table === 'morning') {
    // everybody fell asleep where they sat; the blanket over them belongs to the scene
    for (const [x, z, q] of [
      [-3.02, 1.78, '#c8642f'],
      [-3.22, 2.02, '#3f6a72'],
      [-2.98, 2.24, '#e2d6b4'],
    ] as [number, number, string][])
      N.mug(b, x, 0.38, z, z * 3, q, false);
  }
  pies(c, [5]);
  // between the couch and the front wall you see the arch and nobody sees you
  N.hideout(w, 'behind', [-4.4, 0, 3.6, PI / 2 + 0.35]);
}
export function kitchen(c: Ctx) {
  const { w, d, S } = c,
    b = w.b,
    o = w.obj,
    at = o.at as Record<string, THREE.Vector3>,
    on = (t: string) => d.lamps.includes(t);
  /* the Friday after: five of everything, and one of each from somewhere else */
  const five = d.table === 'five';
  // ---- the table and its four chairs. The third one can be pulled out; the fourth has not been needed
  N.table(w, [-3.15, 0, -2.0, 0], 1.5, 0.92, 0.75, '#b8834e');
  o.table = V(-3.15, 0.76, -2.0);
  N.chair(w, [-3.6, 0, -1.32, PI], '#b8834e');
  N.chair(w, [-3.57, 0, -2.7, 0.05], '#b8834e');
  N.chair(w, [-2.71, 0, -2.68, 0], '#b8834e');
  if (five) {
    /* the fifth one stood at the window upstairs for two years, from three to five every night */
    N.foldchair(w, [-2.05, 0, -2.0, -PI / 2]);
    w.mark('chairE', -2.05, -2.0, -PI / 2, 0);
    at.chairE = V(-2.05, 0.75, -2.0);
  }
  {
    /* chair B is a thing of its own: `w.obj.chairB.pull(k)`, 0 = at the table, 1 = somebody can sit down */
    const g = new THREE.Group(),
      was = w.b,
      B = new Builder(),
      col = w.phys.box(-2.75, -1.3, 0.4, 0.42, 0, 0.9, 0, { nocam: true });
    w.b = B;
    N.chair(w, [0, 0, 0, 0], '#b8834e');
    B.build(g);
    w.b = was;
    w.scene.add(g);
    const q = {
      g,
      k: 0,
      pull(k: number) {
        q.k = k;
        g.position.set(-2.75 + 0.05 * k, 0, -1.3 + 0.34 * k);
        g.rotation.y = PI + 0.15 - 0.4 * k;
        col.off = k > 0.02;
      },
    };
    q.pull(0);
    o.chairB = q;
  }
  tablecloth(b, -3.15, -2.0, d.table === 'plan' || d.table === 'cleared');
  const T = new Plates(w, S, (q) => {
    /* what goes with the plates of this day */
    if (d.table === 'supper') {
      N.casserole(q, -3.05, TOP, -2.02, 0.4, { col: '#8c2f24', foil: false });
      for (const [x, z, m] of [
        [-3.4, -1.6, 1],
        [-2.55, -1.62, 0],
        [-3.36, -2.36, 1],
      ])
        N.glass(q, x, TOP, z, '#d8e4e0', !!m);
      N.bottle(q, -2.62, TOP, -2.2, '#3f6a3a', 0.24);
      N.saltpepper(q, -3.28, TOP, -2.08, 0.3);
    }
    if (five) {
      for (const [x, z, m] of [
        [-3.4, -1.6, 1],
        [-2.55, -1.6, 0],
        [-3.36, -2.4, 1],
        [-2.94, -2.38, 1],
        [-2.74, -2.01, 1],
      ])
        N.glass(q, x, TOP, z, '#d8e4e0', !!m);
      N.casserole(q, -3.14, TOP, -2.02, 0.2, { col: '#3f6a72', foil: false });
      N.saltpepper(q, -3.42, TOP, -2.04, 0.3);
    }
  });
  if (five) T.own = 5;
  o.plates = T;
  const lay: Record<string, [number, any][]> = {
    supper: [
      [0, 'supper'],
      [1, 'supper'],
      [2, 'supper'],
    ],
    kept: [[2, 'kept']],
    /* there have been three of them for two years, and Fern packs four */
    toast: [[0, 'supper']],
    three: [
      [0, 'supper'],
      [1, 'supper'],
      [2, 'supper'],
    ],
    five: [0, 1, 2, 3, 5].map((i) => [i, 'supper']),
    many: [
      [0, 'toast'],
      [2, 'plate'],
      [3, 'half'],
    ],
  };
  for (const [i, k] of lay[d.table] || []) T.seat[i] = k;
  T.show();
  if (d.table === 'toast' || d.table === 'many') {
    /* on Tuesday nothing stands between the camera and what is on the plate */
    const tue = d.table === 'toast';
    S.card(b, 'cereal', tue ? -3.7 : -3.02, TOP, tue ? -2.24 : -2.1, 0.19, 0.27, 0.065, pt(), '#d8b84a');
    N.glass(b, tue ? -3.16 : -3.3, TOP, tue ? -1.68 : -1.7, '#d8e4e0', true);
    N.bowl(b, tue ? -3.42 : -3.22, TOP, tue ? -2.22 : -1.94, '#7fa0a0', 0.075, '#f0e4c4');
    N.jar(b, -2.8, TOP, -1.96, '#7a2030', 0.12, 0.6);
  }
  if (d.table === 'kept') N.mug(b, -2.8, TOP, -1.86, 0.8, '#3f5a58', true);
  if (d.table === 'many') {
    for (const [x, z, q] of [
      [-2.62, -1.7, '#c8642f'],
      [-3.42, -2.2, '#3f6a72'],
    ] as [number, number, string][])
      N.mug(b, x, TOP, z, x * 5, q);
    N.pie(b, -2.6, TOP, -1.98, 0.5, FILL[0], { cut: 1 });
  }
  if (d.table === 'plan' || d.table === 'cleared') {
    /* a lake, a dam, a pier and everybody they can count on, out of what stood on the table */
    N.saltpepper(b, -3.02, TOP, -2.26, 0.2);
    N.jar(b, -3.72, TOP, -2.3, '#c89a3a', 0.12, 0.8);
    N.mug(b, -2.52, TOP, -1.74, 0.4, '#c8642f', d.table === 'plan');
    N.mug(b, -3.76, TOP, -1.72, 2.4, '#3f5a58', d.table === 'plan');
    if (d.table === 'plan')
      for (const [x, z, a] of [
        [-3.36, -2.02, 0.2],
        [-3.2, -1.86, 0.5],
        [-2.86, -2.02, -0.4],
        [-2.72, -2.24, 0.9],
      ])
        pasty(b, x, TOP, z, a);
    N.pie(b, -2.5, TOP, -2.24, 0.5, FILL[0], { cut: 1 });
  }
  if (d.table === 'morning') {
    N.saltpepper(b, -3.12, TOP, -2.06, 0.3);
    N.newspaper(b, d.date, -2.78, TOP, -1.88, 0.3, { w: 0.28 });
    /* the last of the blueberries, and a spoon that has been in it */
    N.jar(b, -3.36, TOP, -2.2, '#23203a', 0.155, 0.38, true);
    b.push()
      .t(-3.36 + 0.0385, TOP + 0.075, -2.2)
      .ry(PI / 2 - 0.0);
    S.pic(b, 'jar3', 0, 0, 0.0006, 0.058, 0.03);
    b.pop();
    small(b, () => {
      b.use(ch(), '#b89a5a');
      b.cyl(-3.27, TOP, -2.31, 0.034, 0.034, 0.012, 12);
      b.use(ch(), '#c8c6be');
      b.bar(-3.49, TOP + 0.006, -2.1, -3.4, TOP + 0.006, -2.04, 0.0042, 5);
      b.sphere(-3.385, TOP + 0.008, -2.03, 0.02, 0.005, 0.015, 10, 6);
    });
  }
  if (d.posters) {
    /* up: a stack that has to go into eighty windows. down: a stack that has come out of them again, on the empty bottle crate */
    const [x, y, z] = d.posters === 'up' ? [-2.76, TOP, -2.16] : [-1.2, 0.305, -0.55];
    for (let i = 0; i < (d.posters === 'up' ? 9 : 14); i++)
      S.lie(b, 'missing', x + 0.006 * Math.sin(i * 5), y + 0.002 + i * 0.0016, z + 0.006 * Math.cos(i * 3), 0.215, 0.1 + 0.05 * Math.sin(i * 7));
    if (d.posters === 'up')
      small(b, () => {
        b.use(gloss(), '#8c2f24');
        b.box(x + 0.2, y, z + 0.02, 0.035, 0.035, 0.15, { r: 0.008 });
        b.use(ch(), '#b8b6ae');
        b.box(x + 0.2, y + 0.036, z + 0.02, 0.028, 0.02, 0.15, { r: 0.006 });
      });
    at.posters = V(x, y + 0.03, z);
  }
  if (d.table !== 'plan' && d.table !== 'cleared' && !d.mom) {
    /* nobody sits here, so that is where the washing waits */
    N.basket(b, -2.71, 0.466, -2.68, 0.12, { W: 0.44, full: ['#8a3a30', '#e8dcc0', '#3f6a72', '#23583e', '#c9d8d4'] });
    at.basket = V(-2.71, 0.75, -2.68);
  }
  // ---- cupboards, sink and what stands beside it
  N.cabinet(w, [-3.5, 0, -3.86, 0], 2.9, { sink: 0.4, upper: false, col: '#b8c4a0', top: '#d8cba8' });
  b.push().t(-4.62, 0, -3.96);
  b.use(pt(), '#b8c4a0');
  b.box(0, 1.45, 0, 0.7, 0.72, 0.34, { r: 0.008 });
  b.col('#aebb96');
  b.box(0, 1.48, 0.175, 0.65, 0.66, 0.02, { r: 0.006 });
  b.use(ch(), '#b8a878');
  b.box(0.27, 1.54, 0.19, 0.012, 0.08, 0.014);
  b.pop();
  small(b, () => {
    // flour, sugar, coffee, in tins that were a wedding present
    for (const [i, h, x] of [
      [0, 0.2, -4.82],
      [1, 0.17, -4.66],
      [2, 0.14, -4.52],
    ]) {
      b.use(gloss(), '#d8862f');
      b.cyl(x, 0.9, -4.0, 0.062, 0.062, h, 14);
      b.use(ch(), '#c4c2ba');
      b.cyl(x, 0.9 + h, -4.0, 0.064, 0.062, 0.012, 14);
      void i;
    }
  });
  S.card(b, 'bread', -4.42, 0.9, -3.72, 0.24, 0.12, 0.11, pt(), '#e8dcc0');
  o.radio = N.radio(w, [-2.24, 0.9, -3.93, -0.08], { on: d.light === 'dawn' || d.light === 'home' });
  at.radio = V(-2.24, 1.0, -3.85);
  N.toaster(b, -2.58, 0.9, -3.95, 0.04);
  if (d.coat) {
    /* a coat with brass buttons, thirty-five years old, wet through. It drips on the floor */
    small(b, () => {
      const navy = '#27384f';
      b.use(mat('curtain', { side: THREE.DoubleSide, rough: 1 }), navy);
      b.surf(
        26,
        18,
        (u, v) => {
          const px = (u - 0.5) * 0.66,
            pz = (v - 0.5) * 0.62,
            over = Math.max(0, v - 0.76) / 0.24,
            h = 0.07 + 0.055 * Math.sin(u * 13 + v * 5) * Math.sin(v * 9 + 1) + 0.03 * Math.sin(u * 27 - v * 15);
          return [
            -3.1 + px * (1 - 0.08 * Math.sin(v * 9)),
            0.905 + h * (1 - over) + 0.045 * (1 - over) - over * over * 0.34,
            -3.86 + Math.min(pz, 0.17) + 0.02 * over + (over ? 0.012 * Math.sin(u * 20) : 0) + 0.02,
          ];
        },
        { flip: false, us: 0.7, vs: 0.7, shade: (u, v) => 0.8 + 0.25 * Math.sin(u * 13 + v * 5) * Math.sin(v * 9 + 1) },
      );
      b.use(ch(), '#d8b45a');
      for (let i = 0; i < 4; i++) ball(b, -3.02 + 0.012 * Math.sin(i * 3), 0.985 - i * 0.085, -3.655 + 0.014 * i * (i < 2 ? 1 : 0.9), 0.0115, 8);
    });
    b.use(mat(null, { rough: 0.05, transparent: true, opacity: 0.35, env: 1.6, key: 'puddle' }), '#8aa0a8');
    b.cast = false;
    b.cyl(-3.0, 0.002, -3.42, 0.2, 0.19, 0.002, 18);
    b.cast = true;
  }
  // ---- the stove, with the clock that somebody turns back on Saturday
  o.stoveClock = N.stove(w, [-4.62, 0, -2.75, PI / 2], { bare: true, clock: d.clock });
  N.kettle(b, -4.49, 0.922, -2.93, 2.5, '#3f6a72');
  N.percolator(b, -4.74, 0.922, -2.57, PI / 2);
  {
    /* `w.obj.kettle.set(true)`: the ring under it glows, after a while it steams. The whistle is in life.ts */
    const m = new THREE.Mesh(new THREE.RingGeometry(0.075, 0.116, 26).rotateX(-PI / 2), lit('#ff4a1c', 2.6)),
      st = N.steam(w, [-4.612, 1.05, -3.02], { size: 0.1, up: 0.36, lean: -0.05 }),
      k = {
        p: V(-4.49, 1.05, -2.93),
        on: false,
        t: 0,
        steam: st,
        set(on: boolean) {
          k.on = m.visible = on;
          k.t = 0;
        },
      };
    m.position.set(-4.49, 0.9235, -2.93);
    m.visible = false;
    w.scene.add(m);
    w.ups.push((dt) => {
      if (k.on) k.t += dt;
      st.on = k.on && k.t > 9;
    });
    o.kettle = k;
  }
  at.kettle = V(-4.45, 1.05, -2.93);
  if (d.table === 'supper' || d.table === 'three' || five) {
    small(b, () => {
      b.use(gloss(), '#8c2f24');
      b.cyl(-4.49, 0.922, -2.57, 0.09, 0.105, 0.12, 16);
      b.box(-4.33, 1.01, -2.57, 0.15, 0.016, 0.028, { r: 0.006 });
    });
  }
  // a line for the dish towels in front of the oven
  small(b, () => {
    N.towel(b, -4.25, 0.735, -2.62, { c: '#e8dcc0', c2: '#c8402c', L: 0.34, W: 0.26 });
  });
  // ---- the fridge is the notice board of the house
  N.fridge(w, [-4.6, 0, -0.72, PI / 2], '#d8c47a', { bare: true });
  b.push()
    .t(-4.268, 0, -0.72)
    .ry(PI / 2);
  const up = (n: string, x: number, y: number, W: number, r: number, m: string, my?: number) => {
    b.push().t(x, y, 0.0012).rz(r);
    S.pic(b, n, 0, 0, 0, W);
    b.pop();
    small(b, () => magnet(b, x, y + (my ?? W / S.ratio(n) / 2 - 0.015), 0.002, m));
  };
  up(five ? 'rota2' : 'rota', 0.13, 1.43, 0.36, -0.015, '#c8402c');
  up(d.toby ? 'five' : 'us', 0.12, 1.02, 0.34, 0.03, '#3f7f9a');
  up('biscuit', -0.13, 0.99, 0.18, -0.06, '#e8b84a');
  up('moose', 0.19, 0.74, 0.2, -0.04, '#23583e');
  up('florida', -0.14, 1.36, 0.19, 0.05, '#e8b84a', 0.045);
  up('ten', -0.1, 0.76, 0.26, 0.05, '#c8402c');
  b.pop();
  at.rota = V(-4.25, 1.43, -0.85);
  at.drawings = V(-4.25, 0.95, -0.78);
  at.florida = V(-4.25, 1.36, -0.58);
  // ---- the calendar. He writes the number in the morning, before he puts the coffee on
  {
    const x = -2.165,
      y = 1.63,
      W = 0.285,
      hh = W / S.ratio('cal'),
      nail = '#8a8a84';
    b.push().t(x, y, -4.118);
    small(b, () => {
      b.use(pt(), '#d8cfb8');
      b.box(0, -hh / 2, 0.0025, W + 0.002, hh, 0.005);
      b.use(ch(), nail);
      ball(b, 0, hh / 2 + 0.012, 0.006, 0.005, 6);
    });
    S.pic(b, 'cal', 0, 0, 0.0056, W);
    o.night = (n: number) => layNights(c, n);
    b.pop();
    at.calendar = V(x, y, -4.1);
    layNights(c, d.n, b);
    /* and after that it is a calendar */
    if (d.date === 'week')
      for (const n of [27, 29, 31]) {
        const cell = dayBox(n);
        b.push().t(x + (cell[0] - 0.5) * W, y + (0.5 - cell[1]) * hh, -4.118 + 0.0062);
        S.pic(b, 'w' + n, (cell[2] * W) / 2, (-cell[3] * hh) / 2, 0, cell[2] * W, cell[3] * hh);
        b.pop();
      }
  }
  // ---- the corner by the back door
  N.crate(b, -1.2, 0, -0.55, 0.2, 0.4, 0.3);
  if (d.posters !== 'down')
    for (let i = 0; i < 7; i++)
      N.bottle(b, -1.31 + (i % 3) * 0.105 + 0.03 * Math.floor(i / 3), 0.03, -0.65 + Math.floor(i / 3) * 0.1, i % 3 ? '#4a3020' : '#3f6a3a', 0.23);
  at.bottles = V(-1.2, 0.3, -0.55);
  N.broom(b, -1.03, 0, -4.02, -0.5, 0.06);
  small(b, () => {
    b.use(ch(), '#b89a5a');
    b.bar(-0.985, 1.56, -3.42, -1.03, 1.575, -3.42, 0.007, 6);
  });
  b.push()
    .t(-0.985, 1.56, -3.42)
    .ry(-PI / 2);
  small(b, () => N.towel(b, 0, 0, 0, { c: '#c87a3a', c2: '#f0e4c4', L: 0.78, W: 0.4 }));
  b.pop();
  // four jars on a board; nobody opens the last one, until Sunday
  b.use(wood(), '#8a5a34');
  b.box(-1.06, 1.36, -1.08, 0.15, 0.022, 0.86, { r: 0.005 });
  for (const z of [-1.42, -0.74]) b.box(-1.0, 1.22, z, 0.03, 0.14, 0.022);
  for (let i = 0; i < (d.mom ? 3 : 4); i++) {
    const z = -0.76 - i * 0.12 - (i === 3 ? 0.2 : 0);
    N.jar(b, -1.06, 1.382, z, ['#c8762c', '#7a2030', '#8a9a4a', '#23203a'][i], 0.155, i === 3 ? 0.95 : 0.9);
    b.push()
      .t(-1.099, 1.44, z)
      .ry(-PI / 2);
    S.pic(b, 'jar' + i, 0, 0, 0, 0.058, 0.03);
    b.pop();
  }
  at.jars = V(-1.08, 1.46, -1.32);
  // a radiator under the window
  small(b, () => {
    b.use(gloss(), '#e4dcc4');
    for (let i = 0; i < 14; i++) b.box(-4.86, 0.12, -2.16 + i * 0.062, 0.1, 0.56, 0.05, { r: 0.016 });
    b.use(pt(), '#d8cfb4');
    b.box(-4.82, 0.704, -1.75, 0.2, 0.02, 0.98, { r: 0.006 });
  });
  w.phys.box(-4.86, -1.75, 0.16, 0.98, 0, 0.72, 0, { nocam: true });
  N.plant(b, -4.83, 0.724, -1.44, { k: 0.6, pot: '#b8643a', leaf: '#4a7a42', seed: 5 });
  // ---- measured against the door frame, once a year, in stocking feet
  b.push()
    .t(-1.0085, 0.94, -2.91)
    .ry(-PI / 2);
  S.pic(b, 'heights', 0, 0, 0.0006, 0.088, 1.75);
  b.pop();
  at.heights = V(-1.0, 1.3, -2.9);
  if (d.mom) {
    /* on Sunday morning there is a new line, W, and on the Friday after another one a hair above it */
    const k = 1.75 / 470,
      h = HW[1] * k;
    b.push()
      .t(-1.0085, 1.815 - HW[0] * k - h / 2, -2.91)
      .ry(-PI / 2);
    S.pic(b, five ? 'heights2' : 'heights1', 0, 0, 0.0012, 0.088, h);
    b.pop();
  }
  // ---- supper from Fern, or what is left of it
  if (d.table === 'supper' || d.table === 'kept' || d.table === 'toast' || five) {
    b.push().t(-4.16, 0.9, -3.84).ry(0.35);
    small(b, () => {
      b.use(mat('kraft'), '#c8a47a');
      b.box(0, 0, 0, 0.2, 0.25, 0.12, { r: 0.008 });
    });
    S.pic(b, 'heron', 0, 0.13, 0.0612, 0.13);
    b.pop();
    at.bag = V(-4.16, 1.1, -3.8);
  } else {
    // the pasty tin: it goes to the Heron empty and comes back full
    small(b, () => {
      b.use(gloss(), '#b8402c');
      b.box(-4.16, 0.9, -3.86, 0.28, 0.13, 0.21, { r: 0.014 });
      b.col('#a8361f');
      b.box(-4.16, 1.018, -3.86, 0.29, 0.02, 0.22, { r: 0.008 });
    });
  }
  // ---- the neighbors
  const near: [number, number, number, number][] = [
    [-4.72, 1.672, -0.92, PI / 2],
    [-4.5, 1.672, -0.5, PI / 2 + 0.3],
    [-3.72, 0.904, -3.7, 0.1],
  ];
  if (d.dishes > 1) near.forEach((q, i) => dish(c, i, ...q));
  pies(c, [0, 1, 2, 3, 4]);
  // ---- light
  const kl = N.lamp(w, [-3.15, H, -2.0, 0], 'ceil', { on: on('lamps'), i: 10, r: 7.5, drop: 0.72, shade: '#c8502f', tag: 'lamps', pri: 1.6 });
  o.kitchenL = kl;
  if (d.light === 'evening') N.tie(w, kl, { p: V(-3.15, 1.86, -2.0), t: V(-3.15, 0, -2.0), c: C('#ffc684'), i: 4.5, ang: 1.12, r: 6 });
}
/** crosses and numbers from night 726 on, over the calendar as it hung there on Monday */
function layNights({ w, S }: Ctx, n: number, into?: Builder) {
  const b = into || new Builder(),
    W = 0.285,
    h = W / S.ratio('cal');

  for (let k = 727; k <= Math.min(n, 732); k++) {
    const cell = dayBox(k - 706);
    b.push().t(-2.165 + (cell[0] - 0.5) * W, 1.63 + (0.5 - cell[1]) * h, -4.118 + 0.0062);
    S.pic(b, 'n' + k, (cell[2] * W) / 2, (-cell[3] * h) / 2, 0, cell[2] * W, cell[3] * h);
    b.pop();
  }
  if (!into) b.build(w.scene);
}
export function hall(c: Ctx) {
  const { w, d, S } = c,
    b = w.b,
    o = w.obj,
    at = o.at as Record<string, THREE.Vector3>,
    on = (t: string) => d.lamps.includes(t);
  N.rug(w, [0.05, 0, 2.6, 0], 1.0, 1.8, '#3f5a58', '#d8b070', '#8a4a34', 'rag');
  // ---- four pegs, four sizes. One coat has not been down from its peg
  const dusty = !d.mom;
  N.pegs(
    w,
    [-0.818, 1.6, 3.69, PI / 2],
    [
      { c: '#8a9a70', L: 1.08, k: 1.12, kind: 'coat', c2: '#5a4a34' },
      { c: '#6f8a96', L: 1.0, k: 0.98, kind: 'coat', c2: '#4a5f6a', dust: dusty },
      d.light === 'evening' || d.light === 'night' ? { c: '#d8a02a', L: 0.86, k: 0.86, kind: 'slicker', hood: true } : null,
      { c: '#a83a2c', L: 0.62, k: 0.7, kind: 'parka', hood: true, c2: '#e8dcc0' },
    ],
    { gap: 0.18, col: '#8a5a34', shelf: true },
  );
  if (d.date === 'week') {
    /* a fifth hook, on the other side of the door. He used screws */
    N.pegs(w, [1.6, 1.48, 4.118, PI], [{ c: '#27384f', L: 0.8, k: 0.8, kind: 'coat', c2: '#e6dfcd' }], { gap: 0.2, col: '#8a5a34' });
    at.hook5 = V(1.6, 1.25, 4.0);
    N.boots(b, 1.62, 0, 3.94, PI + 0.1, { kind: 'shoe', c: '#3a2418', s: 0.76 });
  }
  for (const [z, s, k, dust, kind] of [
    [3.96, 1, '#3a3024', false, 'work'],
    [3.76, 0.86, '#5f6a5a', dusty, 'rubber'],
    [3.57, 0.84, '#c8a02a', false, 'rubber'],
    [3.4, 0.68, '#23583e', false, 'rubber'],
  ] as [number, number, string, boolean, any][])
    N.boots(b, -0.68, 0, z, PI / 2, { kind, c: k, s, dust, tip: s < 0.7 });
  at.pegs = V(-0.78, 1.35, 3.75);
  at.boots = V(-0.68, 0.2, 3.72);
  // nine bulbs that gave everything they had. Each has its date on the edge of the board
  for (let i = 0; i < 9; i++) {
    const x = -0.69 + (i % 2) * 0.03,
      z = 3.36 + i * 0.082,
      y = 1.752;
    small(b, () => {
      b.use(ch(), '#b89a5a');
      b.cyl(x, y, z, 0.0125, 0.0125, 0.022, 9);
      b.use(gloss(), i % 3 === 1 ? '#a8a090' : '#d8d4c4');
      b.cyl(x, y + 0.022, z, 0.0125, 0.024, 0.02, 9, { cap: false });
      b.sphere(x, y + 0.058, z, 0.0292, 0.0292, 0.0292, 10, 7);
    });
    b.push()
      .t(-0.5865, y - 0.011, z)
      .ry(PI / 2);
    S.pic(b, 'bulb' + i, 0, 0, 0, 0.056, 0.021);
    b.pop();
  }
  at.bulbs = V(-0.72, 1.8, 3.69);
  // ---- the telephone, and every number he has called in two years
  o.tel = N.telephone(w, [-0.818, 1.42, -1.0, PI / 2], { wall: true, col: '#d8c49a', cord: 2.4 });
  o.phone = V(-0.75, 1.4, -1.0);
  b.push()
    .t(-0.818, 1.44, -1.42)
    .ry(PI / 2);
  S.pic(b, 'numbers', 0, 0, 0.003, 0.17);
  small(b, () => magnet(b, 0, 0.11, 0.003, '#c8402c'));
  b.pop();
  b.use(wood(), '#8a5a34');
  b.box(-0.735, 1.12, -1.44, 0.15, 0.02, 0.32, { r: 0.005 });
  small(b, () => {
    b.use(pt(), '#c8a02a');
    b.box(-0.735, 1.14, -1.46, 0.13, 0.035, 0.2, { r: 0.003 });
    b.use(pt(), '#c8402c');
    b.bar(-0.7, 1.179, -1.38, -0.76, 1.179, -1.5, 0.0035, 6);
  });
  at.numbers = V(-0.8, 1.42, -1.42);
  // ---- pictures of the people who live here
  frame(c, -0.82, 1.6, 0.86, PI / 2, 0.44, 'family', '#b8904a');
  frame(c, -0.82, 1.6, 0.33, PI / 2, 0.24, 'nurse', '#5a3a22');
  frame(c, -0.82, 1.26, 0.33, PI / 2, 0.22, 'kids', '#8a5a34');
  o.family = V(-0.75, 1.6, 0.86);
  // one school photograph a year, up the stairs: four people, and then three with the place kept free
  FAMS.forEach((y, i) => {
    const z = 1.66 - i * 0.62,
      yy = ((2.0 - z) * U) / 4.3 + 1.42;
    /* on the Friday after, this year's has been done over */
    frame(c, 1.82, yy, z, -PI / 2, 0.33, y === 1986 && d.date === 'week' ? 'fam86b' : 'fam' + y, i > 4 ? '#3a2a1c' : '#7a5230', 0.045);
    at['fam' + y] = V(1.77, yy, z);
  });
  o.hallClock = N.clock(w, [1.815, 1.75, 2.28, -PI / 2], d.clock[0], d.clock[1]);
  // ---- the back of the hall, where things go that nobody wants to decide about
  N.freezer(w, [0.05, 0, -3.8, 0], 1.02, 0.86, 0.62);
  at.freezer = V(0.05, 0.95, -3.7);
  N.snowshoes(b, 0.05, 1.62, -4.1, 0.95);
  const fz: [number, number, number, number][] = [
    [-0.26, 0.862, -3.84, 0.1],
    [0.12, 0.862, -3.8, -0.15],
    [0.4, 0.862, -3.86, 0.05],
    [0.13, 0.965, -3.81, 0.3],
  ];
  if (d.dishes > 1) for (let i = 0; i < Math.min(4, d.dishes); i++) dish(c, 5 + i, ...fz[i]);
  else dish(c, 3, 0.36, 0.862, -3.86, -0.1);
  pies(c, [6]);
  // what always lies on the lowest step because it should go up
  if (d.light !== 'night' && d.light !== 'title')
    small(b, () => {
      b.use(mat('curtain', { side: THREE.DoubleSide, rough: 1 }), '#c9d8d4');
      b.box(1.66, 0.218, 1.84, 0.24, 0.05, 0.2, { r: 0.018 });
      b.col('#8a3a30');
      b.box(1.66, 0.266, 1.84, 0.22, 0.04, 0.19, { r: 0.015 });
    });
  N.lamp(w, [0.1, H, 1.2, 0], 'ceil', { on: on('lamps') || on('hall'), i: 17, r: 8, drop: 0.22, tag: 'lamps' });
  N.lamp(w, [0.45, H, -3.05, 0], 'bare', { on: on('lamps'), i: 6, r: 4.5, drop: 0.28, tag: 'lamps', pri: 0.6 });
}
