// The rest of the ground floor: hall, stairs and front room. Lived in since May, unpacked in the order of what mattered.
import * as THREE from 'three';
import { mat } from '../../gfx/materials';
import * as N from '../../kit/int';
import { PI, rng, TAU, V } from '../../core/util';
import type { World } from '../../core/world';
import { print } from './prints';
import { YEARS } from './photos';
import { cloth } from './prints';
import { at, coat, pack } from './kitchen';
const wood = () => mat('wood', { rough: 0.6 }),
  paint = () => mat(null, { rough: 0.55, key: 'ipaint' }),
  black = () => mat(null, { rough: 0.45, key: 'iblack' }),
  chrome = () => mat(null, { rough: 0.2, metal: 0.95 }),
  china = () => mat(null, { rough: 0.25, key: 'china' }),
  gloss = () => mat(null, { rough: 0.3, key: 'fridge' }),
  fabric = () => mat('fabric', { rough: 1 }),
  tint = () => mat(null, { map: cloth(), rough: 1, side: THREE.DoubleSide, key: 'whitlock cloth' });
/** a cardboard box with what is in it written on the side it shows (+z) */
export function box(w: World, n: string, x: number, y: number, z: number, a: number, W = 0.44, H = 0.32, D = 0.36, solid = true) {
  const b = w.b;
  b.push().t(x, y, z).ry(a);
  b.use(mat('kraft'), '#ffffff');
  b.box(0, 0, 0, W, H, D, solid ? { solid: { nocam: true } } : {});
  b.use(paint(), '#c9b48a');
  b.box(0, H + 0.0006, 0, W * 1.004, 0.0015, 0.05);
  b.box(0, H - 0.07, D / 2 + 0.0005, 0.05, 0.07, 0.001);
  const q = Math.min(0.33, W * 0.76);
  print().pic(b, n, -0.02, H * 0.44, D / 2 + 0.0016, q, q * 0.373);
  b.pop();
}
/** the same stairs as next door, up into the dark, and full of things that are on their way somewhere */
export function stairs(w: World, U: number, H: number) {
  const b = w.b,
    n = 14,
    z0 = 2.0,
    z1 = -2.3,
    white = '#efe6d2';
  for (let i = 0; i < n; i++) {
    const z = z0 + ((z1 - z0) * (i + 0.5)) / n,
      y = ((i + 1) * U) / n;
    b.use(wood(), '#b8885a');
    b.box(1.45, y - 0.035, z, 0.88, 0.035, Math.abs(z1 - z0) / n + 0.03);
    b.use(paint(), white);
    b.box(1.45, y - U / n, z + 0.15, 0.88, U / n - 0.03, 0.02);
    b.use(mat('carpet'), '#3f6a68');
    b.box(1.45, y, z, 0.5, 0.012, Math.abs(z1 - z0) / n + 0.02);
    if (i < 11) {
      b.use(paint(), white);
      for (const q of [-0.08, 0.08]) b.cyl(1.03, y, z + q, 0.016, 0.016, 0.86, 6);
    }
  }
  b.use(mat('wood', { rough: 0.45 }), '#8a5a34');
  b.bar(1.03, 0.98, z0 + 0.02, 1.03, 0.98 + U * 0.8, z0 + (z1 - z0) * 0.8, 0.032, 8);
  b.box(1.03, 0, z0 + 0.06, 0.1, 1.12, 0.1, { r: 0.01 });
  b.sphere(1.03, 1.16, z0 + 0.06, 0.06, 0.06, 0.06, 12, 8);
  w.phys.box(1.0, (z0 + z1) / 2, 0.06, z0 - z1, 0, 1, 0, { nocam: true });
  /* nobody gets past the boxes */
  w.phys.box(1.45, 1.35, 0.9, 1.1, 0, 1.3, 0, { nocam: true });
  w.phys.box(1.45, -0.6, 0.9, 3.4, 0, 2.2);
  const pan = mat('panel');
  b.use(pan, '#e8c8a0');
  b.quad([1.02, 0, z0], [1.02, 0, z1], [1.02, U * 0.99, z1], [1.02, 0.02, z0]);
  b.quad([1.0, 0.02, z0], [1.0, U * 0.99, z1], [1.0, 0, z1], [1.0, 0, z0]);
  /* what is going up, some day */
  box(w, 'b wire1', 1.62, 0.204 * 1, 1.55, 0.06, 0.4, 0.27, 0.28, false);
  box(w, 'b wire2', 1.6, 0.204 * 3, 0.93, -0.05, 0.42, 0.3, 0.28, false);
  box(w, 'b wire3', 1.63, 0.204 * 5, 0.32, 0.08, 0.36, 0.34, 0.28, false);
  b.use(fabric(), '#d8c8a8');
  b.box(1.28, 0.204 * 6, 0.02, 0.26, 0.1, 0.24, { r: 0.03 });
  b.use(fabric(), '#8a4a5a');
  b.box(1.28, 0.204 * 6 + 0.1, 0.02, 0.25, 0.08, 0.23, { r: 0.03 });
  // ---- the landing: walls, a ceiling, a closed door. It is his, and it is a mess, and it is not today's problem
  const fl = mat('floral'),
    UH = 2.4;
  for (const q of [
    [1.9, -3.9, 1.9, 3.9],
    [-0.9, 3.9, -0.9, -3.9],
    [-0.9, -3.9, 1.9, -3.9],
    [1.9, 3.9, -0.9, 3.9],
  ])
    N.wall(w, q[0], q[1], q[2], q[3], UH, { y: U, in_: fl, ic: '#e8dcc0', out: fl, oc: '#e8dcc0', solid: false });
  N.ceil(w, -0.9, -4.2, 1.9, 4.2, U + UH, mat('plaster', { bump: 0.22 }), '#efe6d2');
  b.use(mat('parquet'), '#c8a47c');
  b.quad([-0.9, U, 4.2], [1.0, U, 4.2], [1.0, U, -4.2], [-0.9, U, -4.2]);
  b.quad([1.0, U, 4.2], [1.9, U, 4.2], [1.9, U, 2.0], [1.0, U, 2.0]);
  b.quad([1.0, U, -2.3], [1.9, U, -2.3], [1.9, U, -4.2], [1.0, U, -4.2]);
  b.use(mat('wood', { rough: 0.45 }), '#8a5a34');
  b.bar(0.98, U + 0.92, 2.0, 0.98, U + 0.92, -2.3, 0.03, 8);
  b.use(paint(), white);
  for (let i = 0; i <= 20; i++) b.cyl(0.98, U, 2.0 - i * 0.215, 0.015, 0.015, 0.92, 5);
  b.box(0.98, H, -0.25, 0.04, U - H, 4.5);
  b.box(1.45, H, 2.0, 0.9, U - H, 0.04);
  b.box(1.45, H, -2.5, 0.9, U - H, 0.04);
}
export function hall(w: World) {
  const b = w.b,
    S = print();
  N.rug(w, [0.05, 0, 2.6, 0], 1.0, 1.8, '#a8482c', '#e9b44c', '#2f6a66');
  /* six school photographs. The boy gets bigger; the glasses get bigger faster */
  YEARS.forEach((y, i) => {
    b.push()
      .t(-0.82, 1.56 + (i % 2) * 0.02, 1.16 - i * 0.255)
      .ry(PI / 2);
    b.use(wood(), i % 2 ? '#4a2e1c' : '#8a5a34');
    b.box(0, -0.115, 0.008, 0.166, 0.21, 0.015, { r: 0.003 });
    S.pic(b, 'ph s' + y, 0, -0.01, 0.0165, 0.128, 0.168);
    b.pop();
  });
  w.obj.school = V(-0.75, 1.55, 0.52);
  /* the telephone, and the reason there is a pencil next to it */
  N.wallphone(w, [-0.8, 1.42, -1.0, PI / 2], '#5a8a84');
  w.obj.phone = V(-0.75, 1.4, -1.0);
  b.push()
    .t(-0.82, 1.42, -1.32)
    .ry(PI / 2);
  b.use(wood(), '#8a5a34');
  b.box(0, -0.11, 0.006, 0.12, 0.2, 0.01);
  S.pic(b, 'pad', 0, -0.005, 0.0125, 0.108, 0.153);
  b.pop();
  w.obj.pad = V(-0.75, 1.42, -1.32);
  /* hooks: the only yellow coat in the county, his jacket for the dam, and what was bought for a winter somebody described to them */
  b.use(wood(), '#8a5a34');
  b.box(-0.78, 1.62, 3.74, 0.04, 0.12, 0.84);
  for (let i = 0; i < 4; i++) {
    b.use(chrome(), '#b89a5a');
    b.bar(-0.77, 1.66, 3.4 + i * 0.22, -0.7, 1.7, 3.4 + i * 0.22, 0.009, 6);
  }
  at(b, [-0.745, 1.69, 3.42, PI / 2 + 0.3], () => coat(b, '#d9a53a', { L: 1.02, k: 0.92, btn: '#6a4418', belt: '#b8862a', collar: '#c08f2c' }));
  at(b, [-0.745, 1.69, 3.64, PI / 2 + 0.16], () => coat(b, '#3d4a42', { L: 0.84, k: 1.04, collar: '#2f3a34', zip: true }));
  at(b, [-0.745, 1.69, 3.98, PI / 2 - 0.1], () => coat(b, '#a8342a', { L: 0.78, k: 0.8, zip: true }));
  /* and a boy's backpack, where he drops it: on the nearest thing that will hold it */
  at(b, [-0.72, 1.24, 3.86, PI / 2 - 0.3], () => pack(b, '#3f5d3a'));
  /* boots on newspaper. The new pair is for that winter too */
  b.use(paint(), '#ddd6c2');
  b.push().t(-0.52, 0.002, 3.72).ry(0.06);
  b.box(0, 0, 0, 0.42, 0.003, 0.72);
  b.pop();
  const boot = (x: number, z: number, a: number, c: string, h: number, k = 1, sole = '#1c1a18') => {
    b.push().t(x, 0.006, z).ry(a).s(k);
    b.use(black(), sole);
    b.box(0, 0, 0.03, 0.1, 0.026, 0.28, { r: 0.01 });
    b.use(mat(null, { rough: 0.5, key: 'vinyl' }), c);
    b.box(0, 0.024, 0.075, 0.092, 0.075, 0.17, { r: 0.034 });
    b.cyl(0, 0.03, -0.045, 0.048, 0.053, h, 14);
    b.use(fabric(), '#e8e0cc');
    b.cyl(0, 0.03 + h, -0.045, 0.054, 0.05, 0.03, 12);
    b.pop();
  };
  for (const s of [0, 1]) {
    boot(-0.58, 3.5 + s * 0.12, PI / 2 + 0.05, '#7a4a2a', 0.15, 0.92);
    boot(-0.57, 3.8 + s * 0.115, PI / 2 - 0.04, '#2f5a5a', 0.17, 0.82);
    boot(-0.56, 4.05 - (1 - s) * 0.13 + 0.0, PI / 2 + 0.02, '#3a3a34', 0.3, 1.2, '#c8a45a');
  }
  /* a snow shovel with a bow on it, in October, from everybody on the street */
  b.push()
    .t(1.74, 0.02, 2.62)
    .rz(0.1)
    .ry(-PI / 2);
  b.use(wood(), '#c89a5a');
  b.bar(0, 0.36, 0, 0, 1.36, 0, 0.016, 8);
  b.box(0, 1.35, 0, 0.13, 0.03, 0.03, { r: 0.01 });
  b.use(mat('metal', { rough: 0.7 }), '#a83a2a');
  b.surf(6, 3, (u, v) => [(u - 0.5) * 0.44, v * 0.4, 0.05 * Math.pow(Math.abs(u - 0.5) * 2, 2)], {});
  b.surf(6, 3, (u, v) => [(u - 0.5) * 0.44, v * 0.4, 0.05 * Math.pow(Math.abs(u - 0.5) * 2, 2) - 0.004], { flip: true });
  b.use(tint(), '#ffffff');
  for (const s of [1, -1])
    b.surf(
      6,
      4,
      (u, v) => {
        const a = u * TAU;
        return [s * (0.05 - Math.cos(a) * 0.05), 1.0 + Math.sin(a) * 0.036, 0.024 + (v - 0.5) * 0.03];
      },
      { us: 0.2, vs: 0.1 },
    );
  b.use(paint(), '#f4efe2');
  b.box(0.07, 0.86, 0.02, 0.09, 0.06, 0.002);
  b.pop();
  w.obj.shovel = V(1.66, 1.0, 2.62);
  /* the front room door. He works nights; the day is when he sleeps */
  b.push()
    .t(1.772, 1.52, 3.1)
    .ry(-PI / 2)
    .rz(-0.03);
  S.pic(b, 'sleeper', 0, 0, 0.001, 0.32, 0.209);
  b.pop();
  w.obj.sleeper = V(1.7, 1.5, 3.1);
  /* and the light switch, with a sticker */
  b.use(china(), '#f0e8d4');
  b.box(1.17, 1.2, 4.112, 0.075, 0.115, 0.01, { r: 0.003 });
  b.push().t(1.17, 1.16, 4.106).ry(PI);
  S.pic(b, 'ok', 0, -0.02, 0.001, 0.055, 0.033);
  b.pop();
  /* a square foot of what was on these walls before */
  b.push().t(0.4, 1.62, -4.11);
  b.use(wood(), '#b08a4a');
  b.box(0, -0.24, 0.006, 0.42, 0.49, 0.02, { r: 0.004 });
  S.pic(b, 'before', 0, 0.005, 0.0175, 0.36, 0.43);
  b.pop();
  w.obj.before = V(0.4, 1.6, -4.0);
  /* back of the hall: a chest nobody has found the right wall for, and the boxes that live on it */
  N.dresser(w, [0.38, 0, -3.88, 0], 0.9, 3, '#6a3f26', 0.8);
  box(w, 'b mother', 0.3, 0.8, -3.9, 0.08, 0.4, 0.26, 0.32, false);
  box(w, 'b misc', -0.52, 0, -3.85, 0.05, 0.46, 0.36, 0.38);
  box(w, 'b misc2', -0.53, 0.36, -3.87, -0.09, 0.42, 0.28, 0.34, false);
  /* an umbrella. It did not survive its first storm off the lake and has been kept as a warning */
  b.use(black(), '#23262c');
  b.push().t(-0.74, 0.0, -1.66).rz(-0.08);
  b.bar(0, 0.05, 0, 0, 0.74, 0, 0.006, 6);
  b.surf(
    10,
    4,
    (u, v) => {
      const a = u * TAU;
      return [Math.sin(a) * 0.045 * (0.3 + v) * (1 + 0.4 * Math.sin(a * 4)), 0.62 - v * 0.42, Math.cos(a) * 0.045 * (0.3 + v)];
    },
    { closed: true },
  );
  for (const a of [0.4, 1.9, 2.6]) b.bar(0, 0.5, 0, Math.sin(a) * 0.16, 0.32, Math.cos(a) * 0.12, 0.0025, 4);
  b.pop();
}
/** the front room. She has the window; he has the corner with the loudspeakers */
export function living(w: World) {
  const b = w.b,
    S = print(),
    r = rng(21);
  N.couch(w, [-4.42, 0, 2.05, PI / 2], 2, '#b8602c');
  b.use(tint(), '#ffffff');
  /* a throw, over one arm */
  b.surf(
    6,
    12,
    (u, v) => {
      const s = v * 1.15,
        x = -4.72 + s;
      return [
        Math.min(x, -4.1),
        0.63 - Math.max(0, x + 4.1) + 0.008 * Math.sin(u * 9 + v * 4),
        1.0 + (u - 0.5) * 0.3 - 0.0 + 0.012 * Math.sin(v * 9),
      ];
    },
    { us: 0.7, vs: 2, flip: true },
  );
  for (const [z, a, c] of [
    [2.92, 0.3, '#2f6a66'],
    [2.6, -0.15, '#e9b44c'],
  ] as [number, number, string][]) {
    b.push()
      .t(-4.6, 0.68, z)
      .ry(PI / 2 + a)
      .rx(-0.3);
    b.use(fabric(), c);
    b.box(0, -0.17, 0, 0.36, 0.34, 0.12, { r: 0.055 });
    b.pop();
  }
  N.rug(w, [-2.95, 0, 2.05, 0], 2.3, 1.7, '#2f5a5a', '#e9b44c', '#a8482c');
  /* his chair. It came out of a truck, it does not match, and it is not up for discussion */
  N.couch(w, [-1.95, 0, 0.5, 0.25], 0.98, '#5a4030');
  N.table(w, [-3.1, 0, 2.05, PI / 2], 1.0, 0.5, 0.38, '#8a5a34');
  /* this morning's paper. He read the front page out loud, and laughed */
  S.lie(b, 'front', -3.12, 0.384, 2.27, 0.29, 0.387, 0.28 + PI / 2);
  w.obj.paper = V(-3.12, 0.4, 2.27);
  b.use(china(), '#2f6a66');
  b.cyl(-3.02, 0.382, 1.74, 0.04, 0.043, 0.085, 16);
  // ---- her board, at the window, where the light is
  at(b, [-2.95, 0, 3.52, PI], () => {
    b.use(wood(), '#a8703e');
    for (const s of [1, -1]) {
      b.bar(s * 0.5, 0, 0.26, s * 0.44, 0.8, 0.02, 0.022, 7);
      b.bar(s * 0.5, 0, -0.26, s * 0.44, 0.8, -0.02, 0.022, 7);
      b.bar(s * 0.49, 0.2, 0.2, s * 0.49, 0.2, -0.2, 0.014, 6);
    }
    b.bar(-0.48, 0.2, 0, 0.48, 0.2, 0, 0.014, 6);
    b.solid(0, 0, 0, 1.24, 1.1, 0.7, { nocam: true });
    b.push().t(0, 0.84, 0).rx(0.42);
    b.use(wood(), '#d8b684');
    b.box(0, -0.022, 0, 1.24, 0.026, 0.8, { r: 0.004 });
    b.use(chrome(), '#c0c4c0');
    b.box(0, 0.004, 0.4, 1.24, 0.02, 0.012);
    S.lie(b, 'plat', 0.0, 0.0052, -0.02, 0.8, 0.6, 0, '#cfc8ba');
    b.use(wood(), '#c89a5a');
    b.box(-0.02, 0.006, 0.21, 1.1, 0.004, 0.05);
    b.box(-0.6, 0.006, 0.21, 0.04, 0.01, 0.28);
    b.use(mat(null, { rough: 0.05, transparent: true, opacity: 0.42, env: 2.4, key: 'tumbler' }), '#e8c890');
    b.prism(
      [
        [0.12, 0],
        [0.34, 0],
        [0.12, 0.3],
      ],
      0,
      0.003,
    );
    b.pop();
    /* pens in a jam jar on the ledge of the window */
  });
  for (let i = 0; i < 7; i++) {
    const a = r() * TAU;
    b.use(i % 3 ? wood() : black(), i % 3 ? r.pick(['#d8a04a', '#c8502f', '#3f8480']) : '#1c1a18');
    b.bar(
      -3.72 + Math.sin(a) * 0.01,
      0.9,
      4.0 + Math.cos(a) * 0.01,
      -3.72 + Math.sin(a) * 0.035,
      1.05 + r() * 0.03,
      4.0 + Math.cos(a) * 0.03,
      0.0036,
      5,
    );
  }
  b.use(mat(null, { rough: 0.05, transparent: true, opacity: 0.42, env: 2.4, key: 'tumbler' }), '#d8e4e0');
  b.cyl(-3.72, 0.862, 4.0, 0.032, 0.034, 0.09, 14);
  N.stool(w, [-2.9, 0, 2.86, 0], 0.62);
  w.obj.plat = V(-2.95, 0.95, 3.45);
  // ---- one side of one street
  b.push().t(-4.2, 1.66, -0.115);
  b.use(wood(), '#1f1a17');
  b.box(0, -0.2, 0.004, 1.32, 0.4, 0.02, { r: 0.004 });
  S.pic(b, 'hastings', 0, 0, 0.0155, 1.26, 0.3375);
  b.pop();
  w.obj.hastings = V(-4.2, 1.6, 0.0);
  /* books: two shelves out of the boxes, the rest behind them */
  N.shelf(w, [-4.2, 0, 0.05, 0], 1.3, 0.86, { n: 2, seed: 16, col: '#8a5a34', D: 0.28 });
  b.use(china(), '#c8552c');
  b.lathe(
    -4.62,
    0.86,
    0.05,
    [
      [0.05, 0],
      [0.075, 0.06],
      [0.05, 0.15],
      [0.03, 0.19],
      [0.04, 0.21],
    ],
    18,
  );
  // ---- the hi-fi. The wire to the loudspeakers is stapled every six inches, and he can tell you why
  at(b, [-1.52, 0, 3.86, PI], () => {
    b.use(mat('concrete'), '#b8b0a4');
    for (const s of [1, -1]) b.box(s * 0.36, 0, 0, 0.16, 0.19, 0.36);
    b.use(wood(), '#c89a62');
    b.box(0, 0.19, 0, 0.98, 0.03, 0.4);
    /* records under it, in order, and by order he means his */
    const cols = ['#c8502f', '#1f3a4a', '#e8dcc0', '#4a2f4a', '#e9b44c', '#2f6a66', '#8a3a2a'];
    for (let i = 0; i < 46; i++) {
      b.use(paint(), r.pick(cols));
      b.box(-0.25 + i * 0.0112, 0.0, 0.0, 0.0075, 0.183, 0.31);
    }
    b.use(gloss(), '#2a2420');
    b.box(-0.2, 0.222, 0, 0.42, 0.09, 0.34, { r: 0.006 });
    b.use(chrome(), '#b8bcb8');
    b.cyl(-0.24, 0.315, 0, 0.145, 0.145, 0.014, 32);
    b.use(gloss(), '#141210');
    b.cyl(-0.24, 0.33, 0, 0.142, 0.142, 0.003, 32);
    b.use(paint(), '#e9b44c');
    b.cyl(-0.24, 0.3332, 0, 0.045, 0.045, 0.001, 20);
    b.use(chrome(), '#d8dcdc');
    b.bar(-0.05, 0.345, -0.12, -0.13, 0.342, 0.06, 0.004, 6);
    b.cyl(-0.05, 0.31, -0.12, 0.02, 0.018, 0.04, 12);
    b.use(chrome(), '#c0c0b4');
    b.box(0.23, 0.222, 0, 0.38, 0.13, 0.3, { r: 0.004 });
    b.use(black(), '#1c1a18');
    b.box(0.23, 0.3, 0.151, 0.3, 0.03, 0.002);
    for (let i = 0; i < 4; i++) {
      b.push()
        .t(0.1 + i * 0.085, 0.262, 0.152)
        .rx(PI / 2);
      b.use(chrome(), '#d8d8d0');
      b.cyl(0, 0, 0, 0.018, 0.016, 0.02, 14);
      b.pop();
    }
    b.solid(0, 0, 0, 0.98, 0.5, 0.42, { nocam: true });
    /* the sleeve of what was playing */
    b.push().t(0.36, 0.352, 0.02).rx(-0.2);
    S.pic(b, 'rec0', 0, 0.15, 0.002, 0.3, 0.3);
    b.use(paint(), '#e8b04a');
    b.box(0, 0, 0, 0.3, 0.3, 0.003);
    b.pop();
  });
  /* and three that are waiting their turn, on the floor against the wall */
  at(b, [-2.18, 0, 3.98, PI], () => {
    [3, 1, 2].forEach((k, i) => {
      b.push()
        .t([0.035, -0.03, 0.005][i], 0.002, 0.012 + i * 0.016)
        .rx(-0.24 - i * 0.012);
      b.use(paint(), ['#e8dcc0', '#c8502f', '#1f3a4a'][i]);
      b.box(0, 0, 0, 0.3, 0.3, 0.003);
      S.pic(b, 'rec' + k, 0, 0.15, 0.002, 0.3, 0.3);
      b.pop();
    });
  });
  w.obj.hifi = V(-1.52, 0.5, 3.7);
  for (const [x, a] of [
    [-4.62, PI - 0.5],
    [-1.18, PI + 0.55],
  ]) {
    if (x > -2) continue;
    at(b, [x, 0, 3.86, a], () => speaker(w));
  }
  at(b, [-1.2, 0, 3.26, -PI / 2 - 0.25], () => speaker(w));
  b.use(paint(), '#d8c8a0');
  for (let i = 0; i < 18; i++) b.box(-4.4 + i * 0.152, 0.138, 4.095, 0.006, 0.01, 0.004);
  b.use(black(), '#6a4a30');
  b.bar(-4.45, 0.142, 4.1, -1.9, 0.142, 4.1, 0.0028, 4);
  // ---- what is still in boxes
  box(w, 'b rec', -4.6, 0, 3.32, PI / 2, 0.44, 0.36, 0.38);
  box(w, 'b china', -1.32, 0, 1.0, -PI / 2 - 0.05, 0.46, 0.34, 0.4);
  box(w, 'b win1', -1.24, 0, 0.18, -PI / 2 + 0.1, 0.5, 0.36, 0.4);
  box(w, 'b win2', -1.25, 0.36, 0.2, -PI / 2 - 0.12, 0.44, 0.32, 0.36, false);
  box(w, 'b xmas', -1.26, 0.68, 0.19, -PI / 2 + 0.04, 0.38, 0.26, 0.34, false);
  w.obj.winter = V(-1.4, 0.6, 0.2);
  /* three squares of paint on the old paper */
  [0, 1, 2].forEach((i) => {
    b.push()
      .t(-0.982, 1.62 + [0, 0.03, -0.02][i], 0.98 - i * 0.36)
      .ry(-PI / 2);
    S.pic(b, 'patch' + (i + 1), 0, 0, 0.0012, 0.31, 0.31);
    b.pop();
  });
  w.obj.patches = V(-1.06, 1.6, 0.62);
  // ---- a rubber plant in a scarf, next to the only radiator, being talked to
  b.use(mat('metal', { rough: 0.7 }), '#e0d6be');
  for (let i = 0; i < 9; i++) b.box(-4.86, 0.09, -0.02 + i * 0.0 + 0.58 + i * 0.062, 0.1, 0.5, 0.044, { r: 0.018 });
  b.box(-4.86, 0.07, 0.83, 0.05, 0.03, 0.6);
  at(b, [-4.42, 0, 0.78, 0.4], () => {
    b.use(china(), '#c87a4a');
    b.lathe(
      0,
      0,
      0,
      [
        [0.09, 0],
        [0.13, 0.17],
        [0.145, 0.19],
        [0.14, 0.215],
        [0.125, 0.2],
      ],
      18,
    );
    b.use(paint(), '#4a3424');
    b.cyl(0, 0.18, 0, 0.125, 0.125, 0, 18);
    b.use(mat('bark'), '#8a6a4a');
    b.tube(
      [
        [0, 0.18, 0],
        [0.02, 0.45, 0.01],
        [-0.02, 0.74, 0.0],
        [0.015, 1.02, 0.02],
      ],
      0.0145,
      7,
    );
    /* big dark leaves with a pale rib. It used to have twice as many */
    const leaf = (y: number, a: number, k: number, droop: number, c: string) => {
      const L = 0.3 * k,
        W = 0.075 * k;
      b.use(gloss(), c);
      b.push()
        .t(0.015 * Math.sin(y * 9), y, 0.01)
        .ry(a);
      const f = (off: number) => (u: number, v: number) => {
        const s = (u - 0.5) * 2,
          wd = Math.sin(Math.min(1, 0.06 + v * 0.98) * PI) ** 0.75 * W;
        return [s * wd, 0.05 + L * (0.42 * v - droop * v * v) - Math.abs(s) * 0.016 + off, 0.04 + L * v * (1 - 0.2 * droop * v)] as [
          number,
          number,
          number,
        ];
      };
      b.surf(6, 7, f(0), { flip: true });
      b.surf(6, 7, f(-0.002), {});
      b.use(paint(), '#a8b070');
      b.tube(
        [0, 0.3, 0.65, 0.97].map((v) => f(0.0012)(0.5, v)),
        0.0028,
        4,
      );
      b.bar(0, 0, 0, 0, 0.05, 0.042, 0.004, 5);
      b.pop();
    };
    leaf(1.0, 0.5, 0.9, 0.1, '#3d6a3c');
    leaf(0.97, 3.3, 0.8, 0.25, '#3d6a3c');
    leaf(0.88, 1.7, 1, 0.5, '#2f5a34');
    leaf(0.82, 4.9, 1, 0.55, '#35603a');
    leaf(0.72, 0.1, 1.08, 0.75, '#2f5a34');
    leaf(0.66, 2.7, 1.05, 0.9, '#6f7a34');
    leaf(0.54, 5.6, 1, 1.15, '#a8922e');
    /* two that have already gone */
    for (const [x, z, a, c] of [
      [0.25, 0.1, 1, '#7a4a24'],
      [0.1, 0.27, 2.6, '#9a7a30'],
    ] as [number, number, number, string][]) {
      b.use(gloss(), c);
      b.push().t(x, 0.004, z).ry(a);
      b.surf(4, 6, (u, v) => [(u - 0.5) * 2 * Math.sin(v * PI) ** 0.75 * 0.06, 0.004 + 0.022 * Math.abs(u - 0.5) + 0.02 * v * v, v * 0.25], {
        flip: true,
      });
      b.pop();
    }
    b.use(fabric(), '#c8402c');
    b.lathe(
      0,
      0.4,
      0.005,
      [
        [0.02, 0],
        [0.042, 0.012],
        [0.045, 0.045],
        [0.022, 0.062],
      ],
      14,
    );
    b.surf(3, 6, (u, v) => [0.035 + 0.012 * Math.sin(v * 5), 0.44 - v * 0.2, (u - 0.5) * 0.05 + 0.01], {});
    b.surf(3, 6, (u, v) => [0.031 + 0.012 * Math.sin(v * 5), 0.44 - v * 0.2, (u - 0.5) * 0.05 + 0.01], { flip: true });
    b.use(wood(), '#d8b888');
    b.bar(0.07, 0.18, 0.05, 0.075, 0.36, 0.055, 0.0025, 4);
    b.push().t(0.075, 0.36, 0.058).ry(0.35);
    S.pic(b, 'plant', 0, 0, 0.001, 0.12, 0.088);
    b.use(paint(), '#e8dfc8');
    b.box(0, -0.044, -0.001, 0.12, 0.088, 0.0012);
    b.pop();
    b.solid(0, 0, 0, 0.26, 0.9, 0.26, { nocam: true });
  });
  w.obj.plant = V(-4.4, 0.8, 0.8);
}
function speaker(w: World) {
  const b = w.b;
  b.use(wood(), '#5a3a24');
  b.box(0, 0, 0, 0.36, 0.62, 0.3, { r: 0.006 });
  b.use(fabric(), '#3a3028');
  b.box(0, 0.025, 0.15, 0.32, 0.57, 0.008);
  b.use(chrome(), '#c8a45a');
  b.box(0.11, 0.06, 0.156, 0.05, 0.014, 0.002);
  b.solid(0, 0, 0, 0.36, 0.62, 0.3, { nocam: true });
}
