// The street: two shops, a barber, a picture house, a gas pump, five families, and everything they put down for a minute.
import * as THREE from 'three';
import { mat, glow } from '../../gfx/materials';
import { Builder } from '../../gfx/builder';
import { E } from '../../core/engine';
import { A } from '../../core/audio';
import * as X from '../../kit/ext';
import * as N from '../../kit/int';
import { clamp, damp, lerp, PI, rng, smooth, TAU, V } from '../../core/util';
import { type Town, brass, cloth, iron, matt, paint_, shiny, wood } from './common';
import { artFlat, artGlow, artMat, flat, pic, sign, uv as art0 } from './art';
import { halvorsen } from './halvorsen';
import { inside } from './lindqvist';
import { mailbox } from './mail';
import { walk } from './land';
import { lift, slope, tide } from './drowned';
const pane = () => mat(null, { rough: 0.04, metal: 0.2, transparent: true, opacity: 0.2, env: 2.2, key: 'iglass' });
/** something that moves by itself: a group of its own, one material, so one draw */
export function mover(T: Town, x: number, y: number, z: number, f: (q: Builder) => void) {
  const g = new THREE.Group(),
    q = new Builder();
  q.use(matt(), '#ffffff');
  f(q);
  q.build(g);
  g.traverse((o: any) => o.isMesh && ((o.castShadow = o.receiveShadow = true), (o.matrixAutoUpdate = true)));
  g.position.set(x, y, z);
  T.w.scene.add(g);
  return g;
}
interface Hole {
  x: number;
  w: number;
  sill?: number;
  top?: number;
  /** a display window with this picture as its back wall, or a door */
  back?: string;
  door?: string;
  card?: string;
}
/** A shop front with real depth: piers, sills, a lintel, display windows you can look into. Local frame: the front is z = 0 and faces +z */
function front(T: Town, W: number, D: number, H: number, LT: number, wall: THREE.Material, wc: string, fc: string, hs: Hole[], hollow = false) {
  const { b, trim, deep } = T,
    dp = 0.95,
    pt = paint_(),
    zc = -(D + dp) / 2;
  b.use(wall, wc);
  b.box(0, LT, -dp / 2, W, H - LT, dp);
  if (hollow) {
    // somebody can go in: four walls, and a floor above
    for (const s of [1, -1]) {
      b.box(s * (W / 2 - 0.09), -0.3, zc, 0.18, LT + 0.3, D - dp);
      b.solid(s * (W / 2 - 0.09), -1, zc, 0.18, H + 1, D - dp);
    }
    b.box(0, -0.3, -D + 0.09, W - 0.36, LT + 0.3, 0.18);
    b.solid(0, -1, -D + 0.09, W - 0.36, H + 1, 0.18);
    b.box(0, LT, zc, W, H - LT, D - dp);
    b.solid(0, LT, zc, W, H - LT, D - dp);
  } else {
    b.box(0, -0.3, zc, W, H + 0.3, D - dp);
    b.solid(0, -1, zc + 0.12, W, H + 1, D - dp + 0.24);
  }
  const s = [...hs].sort((a, c) => a.x - c.x);
  let at = -W / 2;
  const pier = (x0: number, x1: number) => {
    if (x1 - x0 < 0.01) return;
    b.use(pt, fc);
    b.box((x0 + x1) / 2, -0.3, -dp / 2, x1 - x0, LT + 0.3, dp);
    b.use(pt, trim);
    if (x1 - x0 > 0.2) b.box((x0 + x1) / 2, 0.25, 0.012, x1 - x0 - 0.12, LT - 0.5, 0.02);
    b.solid((x0 + x1) / 2, -1, -dp / 2, x1 - x0, LT + 1, dp);
  };
  for (const h of s) {
    const x0 = h.x - h.w / 2,
      x1 = h.x + h.w / 2,
      top = h.top ?? 2.6,
      sill = h.sill ?? 0.55;
    pier(at, x0);
    at = x1;
    b.use(pt, fc);
    b.box(h.x, top, -dp / 2, h.w, LT - top, dp);
    if (h.door) {
      const dw = h.w - 0.26,
        dh = Math.min(2.15, top - 0.12);
      b.use(mat('stone'), T.stone);
      b.box(h.x, -0.3, -0.2, h.w, 0.31, 0.9);
      if (hollow) {
        const p = b.world(h.x, 0.01, -0.62),
          D1 = new N.Door(T.w, p.x, p.y, p.z, PI / 2, { w: dw, h: dh, col: h.door, glass: true }),
          q = new Builder();
        b.use(pt, trim);
        for (const e of [1, -1]) {
          b.box(h.x + e * (dw / 2 + 0.065), 0, -0.62, 0.13, top, 0.13);
          b.solid(h.x + e * (dw / 2 + 0.065), -1, -0.62, 0.13, top + 1, 0.13);
        }
        b.box(h.x, dh + 0.02, -0.62, dw + 0.02, top - dh - 0.02, 0.1);
        if (h.card) pic(q, h.card, dw / 2, 1.5, 0.028, 0.34, 0.21);
        D1.h.add(q.build());
        T.w.obj.storeD = D1;
        continue;
      }
      X.door_(b, h.x, 0, -0.62, h.door, { trim, glass: true, w: dw, h: dh });
      if (h.card) pic(b, h.card, h.x, 1.5, -0.575, 0.34, 0.21);
      b.solid(h.x, -1, -0.78, h.w, LT + 1, 0.3);
      continue;
    }
    b.use(pt, fc);
    b.box(h.x, -0.3, -dp / 2, h.w, sill + 0.3, dp);
    b.use(pt, trim);
    for (let i = 0; i < Math.round(h.w / 0.8); i++) {
      const n = Math.round(h.w / 0.8);
      b.box(x0 + (h.w * (i + 0.5)) / n, 0.1, 0.012, h.w / n - 0.12, sill - 0.2, 0.02);
    }
    b.box(h.x, sill - 0.02, 0.05, h.w + 0.1, 0.05, 0.16);
    b.box(h.x, top - 0.04, 0.02, h.w, 0.06, 0.08);
    for (const e of [x0 + 0.03, x1 - 0.03]) b.box(e, sill, 0.01, 0.06, top - sill, 0.07);
    b.use(pane(), '#9ab4c0');
    b.pic(h.x, (sill + top) / 2, 0.006, h.w - 0.1, top - sill, 0, 0, 1, 1);
    pic(b, h.back || 'shelvesA', h.x, (sill + top) / 2, -dp + 0.012, h.w, top - sill, deep ? { glow: 0.62 } : { tint: '#b8a890' });
    b.solid(h.x, -1, -dp / 2, h.w, LT + 1, dp);
  }
  pier(at, W / 2);
  // cornice and parapet
  b.use(pt, trim);
  b.box(0, LT - 0.08, 0.07, W + 0.1, 0.12, 0.2);
  b.box(0, H, -0.06, W + 0.22, 0.13, 0.5);
  b.box(0, H + 0.13, -0.02, W + 0.34, 0.09, 0.6);
  b.use(wall, wc);
  b.box(0, H + 0.2, -0.1, W, 0.42, 0.24);
  for (const e of [1, -1]) b.box((e * (W - 0.2)) / 2, H, -D / 2, 0.22, 0.45, D);
  b.use(mat('asphalt'), '#8a8680');
  b.box(0, H, -D / 2, W - 0.3, 0.06, D - 0.3);
}
const card = (b: Builder, k: string, x: number, y: number, z: number, a = 0, s = 1) => {
  b.push().t(x, y, z).ry(a).rx(-0.16);
  pic(b, k, 0, 0.07 * s, 0.006, 0.28 * s, 0.14 * s);
  b.pop();
};
/** a coat on a stand, waiting for shoulders */
const dressForm = (b: Builder, x: number, y: number, z: number, a: number, col: string | null, hat?: string) => {
  b.push().t(x, y, z).ry(a);
  b.use(wood(), '#7a5030');
  b.cyl(0, 0, 0, 0.17, 0.15, 0.03, 14);
  b.cyl(0, 0.03, 0, 0.02, 0.02, 0.62, 8);
  const P = [
    [0.15, 0.62],
    [0.17, 0.72],
    [0.135, 0.92],
    [0.175, 1.12],
    [0.165, 1.24],
    [0.06, 1.33],
    [0.05, 1.39],
    [0.001, 1.4],
  ];
  b.use(cloth(), '#d8c8a4');
  b.push().s(1, 1, 0.72);
  b.lathe(0, 0, 0, P, 18);
  b.pop();
  if (col) {
    b.use(cloth(), col);
    b.push().s(1.12, 1, 0.86);
    b.lathe(
      0,
      0,
      0,
      [
        [0.27, 0.3],
        [0.235, 0.6],
        [0.18, 0.86],
        [0.19, 1.1],
        [0.175, 1.23],
        [0.09, 1.31],
      ],
      20,
    );
    b.pop();
    for (const s of [1, -1])
      b.tube(
        [
          [s * 0.17, 1.2, 0],
          [s * 0.25, 1.05, 0.02],
          [s * 0.27, 0.72, 0.05],
        ],
        0.055,
        8,
      );
    b.use(matt(), '#2a2018');
    for (let i = 0; i < 4; i++) b.sphere(0.03, 0.72 + i * 0.13, 0.165 - i * 0.004, 0.014, 0.014, 0.008, 8, 5);
  }
  if (hat) {
    b.use(cloth(), hat);
    b.lathe(
      0,
      1.4,
      0,
      [
        [0.001, 0.12],
        [0.08, 0.11],
        [0.1, 0.03],
        [0.17, 0.015],
        [0.175, 0],
        [0.001, 0],
      ].reverse(),
      18,
    );
  }
  b.pop();
};
const suitcase = (b: Builder, x: number, y: number, z: number, a: number, w: number, h: number, c: string) => {
  b.push().t(x, y, z).ry(a);
  b.use(matt(), c);
  b.box(0, 0, 0, w, h, 0.19, { r: 0.02 });
  b.use(brass(), '#c8a45a');
  for (const s of [1, -1]) b.box(s * w * 0.3, h * 0.72, 0.097, 0.05, 0.05, 0.008);
  b.use(matt(), '#3a2418');
  b.tube(
    [
      [-0.07, h, 0],
      [-0.05, h + 0.045, 0],
      [0.05, h + 0.045, 0],
      [0.07, h, 0],
    ],
    0.01,
    5,
  );
  b.pop();
};
/** dry goods and the post office, a creamery, a barber who had been told the talk was free */
export function shops(T: Town) {
  const { w, b, deep, wp, trim } = T;
  const X0 = -9.4,
    fl = 0.16;
  /* a boardwalk in front of all of them */
  b.use(mat('plank'), wp('#a08a6c'));
  for (const [z0, z1] of [
    [0.4, 10.4],
    [12, 20],
  ]) {
    b.box(X0 + 1.02, 0.02, (z0 + z1) / 2, 2.06, fl - 0.02, z1 - z0);
    w.phys.box(X0 + 1.02, (z0 + z1) / 2, 2.06, z1 - z0, -1, fl, 0, { nocam: true });
  }
  /* Halvorsen’s */
  b.push()
    .t(X0, fl, 5.4)
    .ry(PI / 2);
  const g = wp('#2f5a4a');
  front(
    T,
    10,
    8.5,
    6.15,
    3.1,
    mat('brick'),
    wp('#d8b098'),
    g,
    [
      { x: -2.85, w: 3.5, back: 'shelvesA' },
      { x: 0, w: 1.5, door: wp('#7a4a2c'), card: deep ? 'open' : 'closed' },
      { x: 2.85, w: 3.5, back: 'shelvesA' },
    ],
    deep,
  );
  b.use(paint_(), trim);
  b.box(0, 3.12, 0.05, 9, 1.16, 0.1);
  pic(b, 'halvorsen', 0, 3.7, 0.108, 8.6, 1.07);
  pic(b, 'glass', 0, 2.36, -0.56, 0.9, 0.36);
  for (const [i, x] of [-3.6, -1.2, 1.2, 3.6].entries()) {
    X.window_(b, null, x, 4.55, 0.02, 1.0, 1.25, { trim, dark: '#0a1012' });
    b.use(mat('concrete'), T.stone);
    b.box(x, 5.92, 0.03, 1.3, 0.14, 0.08);
    if (deep) lampIn(T, ['paneB', 'paneD', 'paneA', 'paneC'][i], x, 5.17, 0.078, 0.94, 1.2, 1.35);
  }
  // left of the door: what a house needs
  if (deep) {
    const s = 0.555;
    b.push().t(-2.85, s, -0.5);
    b.use(shiny(), '#c03a28');
    for (let i = 0; i < 3; i++) {
      b.push().t(-1.35 + i * 0.27, 0, -0.16 + (i % 2) * 0.12);
      b.use(shiny(), i === 1 ? '#d8a83c' : '#b8402c');
      b.box(0, 0, 0, 0.2, 0.28, 0.13, { r: 0.015 });
      b.cyl(0.05, 0.28, 0, 0.02, 0.016, 0.05, 8);
      b.tube(
        [
          [-0.06, 0.28, 0],
          [-0.05, 0.33, 0],
          [0.02, 0.33, 0],
        ],
        0.007,
        4,
      );
      b.pop();
    }
    card(b, 'p_oil', -1.1, 0, 0.26);
    for (let i = 0; i < 9; i++) {
      b.use(shiny(), ['#a83a2c', '#e0d2ac', '#2f5a6a'][i % 3]);
      const row = i < 5 ? 0 : i < 8 ? 1 : 2,
        k = row === 0 ? i : row === 1 ? i - 5 : 0;
      b.cyl(-0.42 + k * 0.125 + row * 0.0625, row * 0.15, -0.2, 0.056, 0.056, 0.145, 12);
    }
    card(b, 'p_coffee', -0.22, 0, 0.18);
    // rope in a coil, socks in pairs, jars that children stood in front of
    b.use(mat(null, { rough: 1, key: 'rope' }), '#c8b48a');
    for (let i = 0; i < 4; i++) {
      const p: number[][] = [];
      for (let j = 0; j <= 14; j++) p.push([0.5 + Math.sin((j / 14) * TAU) * 0.16, 0.02 + i * 0.036, -0.12 + Math.cos((j / 14) * TAU) * 0.16]);
      b.tube(p, 0.018, 5, false);
    }
    card(b, 'p_rope', 0.5, 0, 0.24);
    for (let i = 0; i < 4; i++) {
      b.push().t(1.0 + (i % 2) * 0.24, 0, -0.24 + Math.floor(i / 2) * 0.24);
      b.use(shiny(), ['#d86a5a', '#e8c86a', '#7ab08a', '#c8a4c8'][i]);
      b.cyl(0, 0, 0, 0.085, 0.085, 0.16, 12);
      b.use(pane(), '#cfe4dc');
      b.lathe(
        0,
        0,
        0,
        [
          [0.095, 0],
          [0.095, 0.2],
          [0.06, 0.24],
        ],
        12,
      );
      b.use(brass(), '#c8a45a');
      b.cyl(0, 0.24, 0, 0.065, 0.06, 0.03, 12);
      b.pop();
    }
    card(b, 'p_candy', 1.12, 0, 0.34);
    b.pop();
    // right of the door: what a person needs who is leaving
    b.push().t(2.85, s, -0.5);
    dressForm(b, 1.25, 0, -0.08, 0.25, wp('#a8402f'), '#3a2f38');
    card(b, 'p_coat', 0.92, 0, 0.3, 0.1);
    suitcase(b, 0.3, 0, -0.16, 0.06, 0.62, 0.42, '#8a5a34');
    suitcase(b, 0.34, 0.47, -0.16, -0.05, 0.5, 0.34, '#4a5a4a');
    suitcase(b, 0.3, 0.86, -0.15, 0.1, 0.38, 0.27, '#a83a2c');
    card(b, 'p_case', 0.3, 0, 0.26);
    for (const [bx, a] of [
      [-0.42, 0.3],
      [-0.24, 0.1],
    ]) {
      b.push().t(bx, 0, 0.02).ry(a);
      b.use(shiny(), '#2a2a26');
      b.cyl(0, 0.05, 0, 0.055, 0.065, 0.28, 12);
      b.box(0, 0, 0.05, 0.1, 0.085, 0.25, { r: 0.035 });
      b.use(shiny(), '#a83a2c');
      b.cyl(0, 0.31, 0, 0.067, 0.067, 0.025, 12);
      b.pop();
    }
    card(b, 'p_boots', -0.34, 0, 0.32);
    for (let i = 0; i < 3; i++) {
      b.push().t(-0.85 - i * 0.27, 0, -0.12 + (i % 2) * 0.12);
      b.use(wood(), '#7a5030');
      b.cyl(0, 0, 0, 0.07, 0.02, 0.03, 10);
      b.cyl(0, 0.03, 0, 0.012, 0.012, 0.26 + i * 0.08, 6);
      b.use(cloth(), ['#3f5a6a', '#8a3a44', '#c8a45a'][i]);
      b.lathe(
        0,
        0.27 + i * 0.08,
        0,
        [
          [0.001, 0.1],
          [0.075, 0.095],
          [0.09, 0.02],
          [0.15 - i * 0.02, 0.01],
          [0.155 - i * 0.02, 0],
          [0.001, 0],
        ].reverse(),
        16,
      );
      b.pop();
    }
    card(b, 'p_hat', -1.1, 0, 0.26);
    b.pop();
    // the bell over the door. Somebody has tied up its tongue with red wool
    b.push().t(0.42, 2.02, -0.5);
    b.use(brass(), '#c8a45a');
    b.tube(
      [
        [0.12, 0.05, -0.08],
        [0.1, 0.13, -0.02],
        [0, 0.13, 0.03],
        [0, 0.08, 0.03],
      ],
      0.006,
      5,
    );
    b.pop();
    const bp = b.world(0.42, 2.1, -0.47),
      sb = mover(T, bp.x, bp.y, bp.z, (q) => {
        q.use(shiny(), '#d8b050');
        q.lathe(
          0,
          -0.08,
          0,
          [
            [0.05, 0],
            [0.042, 0.015],
            [0.03, 0.055],
            [0.001, 0.08],
          ],
          14,
        );
        q.use(matt(), '#a8322a');
        q.sphere(0, -0.088, 0, 0.032, 0.022, 0.032, 10, 6);
        q.bar(0, -0.1, 0, 0.02, -0.17, 0.004, 0.005, 4);
        q.bar(0, -0.1, 0, -0.018, -0.155, 0, 0.005, 4);
      });
    let ring = 0;
    w.obj.shopbell = { p: b.world(0.42, 1.9, -0.2), shake: () => (ring = 1.6) };
    w.ups.push((dt, t) => {
      if (ring <= 0) return;
      ring = Math.max(0, ring - dt);
      sb.rotation.x = 0.5 * ring * Math.sin(t * 17);
    });
  } else {
    b.push().t(2.85, 0.555, -0.5);
    dressForm(b, 0.9, 0, -0.08, 0.5, null);
    card(b, 'p_last', -0.6, 0, 0.2, 0, 1.6);
    b.pop();
    b.push().t(-2.85, 0.555, -0.5);
    card(b, 'p_last', 0.6, 0, 0.24, 0, 1.6);
    N.crate(b, -0.8, 0, -0.1, 0.1, 0.5, 0.36);
    b.pop();
  }
  w.obj.shopdoor = b.world(0, 1.1, -0.3);
  b.pop();
  // outside: a bench for the men who had an opinion about the dam, and a game of checkers that is black's move
  b.push().t(X0 + 0.42, fl, 8.35);
  X.bench(b, 0, 0, 0, PI / 2);
  b.pop();
  b.push()
    .t(X0 + 0.45, fl + 0.485, 8.35)
    .ry(PI / 2);
  b.use(matt(), '#5a3420');
  b.box(0, 0, 0, 0.36, 0.014, 0.36);
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 8; j++)
      if ((i + j) % 2) {
        b.use(matt(), '#e0cfa0');
        b.box(-0.154 + i * 0.044, 0.014, -0.154 + j * 0.044, 0.042, 0.001, 0.042);
      }
  if (deep) checkers(T, b.M.clone());
  b.pop();
  // a barrel of axe handles, a sled for the winter, apples
  b.push().t(X0 + 0.5, fl, 2.55);
  b.use(wood(), wp('#8a5c38'));
  b.lathe(
    0,
    0,
    0,
    [
      [0.23, 0],
      [0.28, 0.2],
      [0.29, 0.36],
      [0.28, 0.52],
      [0.23, 0.72],
      [0.2, 0.72],
      [0.2, 0.6],
      [0.001, 0.6],
    ],
    16,
  );
  b.use(iron(), '#6a665c');
  for (const h of [0.12, 0.58]) b.cyl(0, h, 0, 0.278, 0.283, 0.035, 16, { cap: false });
  if (deep) {
    b.use(wood(), '#d0a870');
    for (let i = 0; i < 7; i++)
      b.bar(
        0.09 * Math.sin(i * 2.4),
        0.5,
        0.09 * Math.cos(i * 2.4),
        0.2 * Math.sin(i * 2.4),
        1.16 + 0.05 * (i % 3),
        0.2 * Math.cos(i * 2.4),
        0.017,
        6,
      );
    card(b, 'p_axe', 0.26, 0.34, 0.1, PI / 2);
  }
  b.solid(0, 0, 0, 0.5, 0.75, 0.5, { nocam: true });
  b.pop();
  N.crate(b, X0 + 0.5, fl, 1.5, 0.08, 0.62, 0.36);
  if (deep) {
    const r = rng(8);
    b.use(shiny(), '#b8322a');
    for (let i = 0; i < 22; i++) {
      b.col(r() < 0.7 ? '#b8322a' : '#c8903a');
      b.sphere(X0 + 0.5 + r.s() * 0.24, fl + 0.37 + r.r(0, 0.05), 1.5 + r.s() * 0.24, 0.043, 0.04, 0.043, 8, 6);
    }
  }
  b.solid(X0 + 0.5, fl, 1.5, 0.62, 0.42, 0.62, { nocam: true });
  /* the creamery and the barber share a wall, and an argument about the wall */
  b.push()
    .t(X0, fl, 16)
    .ry(PI / 2);
  front(T, 8, 7, 3.95, 2.9, mat('siding'), wp('#e4ddc6'), wp('#4a7484'), [
    { x: 2.5, w: 2.5, back: 'shelvesB', top: 2.5 },
    { x: 0.32, w: 1.3, door: wp('#e4ddc6'), card: deep ? 'open' : 'closed', top: 2.5 },
    { x: -1.75, w: 1.2, door: wp('#8c3a2c'), card: 'chalk', top: 2.5 },
    { x: -3.1, w: 1.3, back: 'shelvesC', top: 2.5, sill: 0.62 },
  ]);
  b.use(paint_(), wp('#8c3a2c'));
  b.box(-2.48, -0.2, 0.016, 2.98, 0.42, 0.03);
  b.box(-2.48, 2.52, 0.022, 2.98, 0.32, 0.05);
  pic(b, 'creamery', 1.5, 3.4, 0.03, 3.6, 0.9);
  pic(b, 'barber', -2.45, 3.36, 0.03, 2.7, 0.56);
  if (deep) {
    // bottles in a wire crate, butter under a glass, a cow somebody has made out of the butter
    b.push().t(2.5, 0.555, -0.45);
    for (let i = 0; i < 6; i++) {
      b.use(shiny(), '#f2eedf');
      b.lathe(
        -0.86 + (i % 3) * 0.13,
        0,
        -0.14 + Math.floor(i / 3) * 0.14,
        [
          [0.001, 0.002],
          [0.05, 0.002],
          [0.05, 0.15],
          [0.025, 0.21],
          [0.03, 0.25],
          [0.001, 0.25],
        ],
        10,
      );
    }
    card(b, 'p_milk', -0.72, 0, 0.26);
    b.push().t(0.35, 0, 0);
    b.use(shiny(), '#e8d9a8');
    b.cyl(0, 0, 0, 0.26, 0.26, 0.03, 18);
    b.use(matt(), '#efd98a');
    b.sphere(0, 0.21, 0, 0.17, 0.09, 0.09, 14, 9);
    b.sphere(0.19, 0.27, 0, 0.07, 0.055, 0.055, 10, 7);
    b.sphere(0.25, 0.25, 0, 0.035, 0.035, 0.04, 8, 6);
    for (const s of [1, -1]) {
      b.bar(0.17, 0.31, s * 0.03, 0.17, 0.36, s * 0.05, 0.009, 5);
      for (const q of [1, -1]) b.cyl(q * 0.11, 0.03, s * 0.05, 0.022, 0.026, 0.14, 7);
    }
    b.bar(-0.16, 0.24, 0, -0.21, 0.12, 0.01, 0.007, 4);
    b.pop();
    card(b, 'p_butter', 0.4, 0, 0.3);
    b.pop();
  }
  const pole = b.world(-1.0, 0, 0.2),
    chairP = b.world(-3.1, 0.62, -0.46);
  b.pop();
  // milk cans, waiting for the truck of the 28th
  for (const [cz, a] of [
    [13.0, 0],
    [13.42, 1],
  ]) {
    b.push()
      .t(X0 + 0.42, fl, cz)
      .ry(a);
    b.use(iron(), wp('#b8bcb4'));
    b.lathe(
      0,
      0,
      0,
      [
        [0.001, 0.01],
        [0.17, 0.01],
        [0.17, 0.42],
        [0.09, 0.55],
        [0.09, 0.62],
        [0.125, 0.66],
        [0.12, 0.7],
        [0.001, 0.72],
      ],
      14,
    );
    b.solid(0, 0, 0, 0.32, 0.7, 0.32, { nocam: true });
    b.pop();
  }
  b.push().t(X0 + 0.4, fl, 19.1);
  X.bench(b, 0, 0, 0, PI / 2);
  b.pop();
  // the pole goes round. Nobody has wound it since 1951
  b.push().t(pole.x, fl, pole.z);
  b.use(brass(), '#c8a45a');
  for (const h of [1.3, 2.16]) b.cyl(0, h, 0, 0.1, 0.1, 0.05, 14);
  b.sphere(0, 2.27, 0, 0.07, 0.07, 0.07, 12, 8);
  b.bar(0, 1.33, 0, -0.2, 1.33, 0, 0.018, 5);
  b.bar(0, 2.18, 0, -0.2, 2.18, 0, 0.018, 5);
  b.pop();
  const p = mover(T, pole.x, fl + 1.35, pole.z, (q) => {
    const n = 24,
      m = 26,
      R = 0.078,
      c = new THREE.Color();
    q.use(shiny(), '#ffffff');
    for (let j = 0; j < m; j++)
      for (let i = 0; i < n; i++) {
        const s = (((i / n) * 3 + j / 6.5) % 3) / 3;
        q.col(c.set(s < 0.3 ? '#b8322a' : s > 0.5 && s < 0.72 ? '#2f4a7a' : '#f2ecdc'));
        const a0 = (i / n) * TAU,
          a1 = ((i + 1) / n) * TAU,
          y0 = (j / m) * 0.82,
          y1 = ((j + 1) / m) * 0.82;
        q.quad(
          [Math.cos(a1) * R, y0, Math.sin(a1) * R],
          [Math.cos(a0) * R, y0, Math.sin(a0) * R],
          [Math.cos(a0) * R, y1, Math.sin(a0) * R],
          [Math.cos(a1) * R, y1, Math.sin(a1) * R],
        );
      }
  });
  if (deep) w.ups.push((dt) => (p.rotation.y -= dt * 0.5));
  // the barber's chair turns a little further whenever you look away from it
  const ch = mover(T, chairP.x, chairP.y, chairP.z, (q) => {
    q.use(shiny(), '#e8e4d4');
    q.cyl(0, 0, 0, 0.2, 0.17, 0.04, 16);
    q.cyl(0, 0.04, 0, 0.05, 0.05, 0.2, 10);
    q.box(0, 0.24, 0.02, 0.42, 0.05, 0.42, { r: 0.02 });
    q.box(0, 0.08, 0.36, 0.3, 0.03, 0.12);
    q.col('#8c2f28');
    q.box(0, 0.29, 0.02, 0.4, 0.08, 0.4, { r: 0.03 });
    q.push().t(0, 0.34, -0.18).rx(-0.14);
    q.box(0, 0, 0, 0.4, 0.5, 0.07, { r: 0.03 });
    q.box(0, 0.53, 0, 0.2, 0.12, 0.06, { r: 0.03 });
    q.pop();
    q.col('#e8e4d4');
    for (const s of [1, -1]) q.box(s * 0.23, 0.42, 0.03, 0.05, 0.035, 0.36, { r: 0.012 });
  });
  ch.scale.setScalar(0.92);
  ch.rotation.y = PI / 2 + 0.6;
  w.obj.barberChair = ch;
  if (deep) {
    let aim = ch.rotation.y;
    w.ups.push((dt) => {
      const q = E.player?.a ? E.player.pos : E.cam.position;
      if (!seen(ch.position)) aim = Math.atan2(q.x - ch.position.x, q.z - ch.position.z);
      ch.rotation.y = damp(ch.rotation.y, aim, 2, dt);
    });
  }
  if (deep) halvorsen(T);
}
const tmp = V();
/** is this place in front of the camera? What nobody looks at may move */
const seen = (p: THREE.Vector3) => {
  const f = E.cam.getWorldDirection(tmp);
  return (p.x - E.cam.position.x) * f.x + (p.z - E.cam.position.z) * f.z > 0.3;
};
export interface Checkers {
  p: THREE.Vector3;
  /** how many times you have moved; after the fourth they have a king, and the board is set up again while you are away */
  n: number;
  /** they have answered since you last looked */
  answered: boolean;
  /** move black's next piece. false while it is not your turn */
  move(): boolean;
}
/** A game that has been black's move since 1951. Make it, look away, and look again */
function checkers(T: Town, M: THREE.Matrix4) {
  const { w } = T,
    start: [number, number, number][] = [
      [1, 0, 0],
      [3, 0, 0],
      [6, 1, 0],
      [2, 3, 0],
      [4, 5, 1],
      [1, 6, 1],
      [3, 6, 1],
      [6, 7, 1],
      [0, 7, 1],
    ],
    // your piece and where it goes; theirs, where it goes, and what it takes
    play: [number, number, number, number, number, number, number][] = [
      [3, 3, 4, 4, 2, 3, 3],
      [1, 4, 1, 4, 1, 2, -1],
      [0, 0, 1, 4, 2, 1, -1],
      [2, 7, 2, 4, 1, 0, -1],
    ],
    g = new THREE.CylinderGeometry(0.0165, 0.0165, 0.008, 12),
    n = start.length + 1;
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3));
  const m = new THREE.InstancedMesh(g, matt(), n),
    now: THREE.Vector3[] = [],
    to: THREE.Vector3[] = [],
    o = new THREE.Object3D(),
    at = (i: number, j: number, h = 0) => V(-0.154 + i * 0.044, 0.019 + h * 0.0085, -0.154 + j * 0.044);
  m.applyMatrix4(M);
  m.frustumCulled = false;
  w.scene.add(m);
  const c = new THREE.Color(),
    set = () => {
      start.forEach(([i, j], k) => to[k].copy(at(i, j)));
      to[n - 1].copy(V(0.215, 0.004, 0.1));
    };
  for (let k = 0; k < n; k++) {
    now.push(V());
    to.push(V());
    m.setColorAt(k, c.set(k < 4 ? '#1c1a18' : '#a8322a'));
  }
  set();
  now.forEach((p, k) => p.copy(to[k]));
  let wait = -1;
  const C: Checkers = {
    p: V(0, 0.1, 0).applyMatrix4(M),
    n: 0,
    answered: false,
    move() {
      if (wait >= 0 || C.n >= play.length) return false;
      const q = play[C.n];
      to[q[0]].copy(at(q[1], q[2]));
      C.answered = false;
      wait = 1;
      C.n++;
      A.sfx('click', { p: C.p, v: 0.5, r: 0.7 });
      return true;
    },
  };
  w.obj.checkers = C;
  let key = '';
  w.ups.push((dt) => {
    if (wait >= 0 && !seen(C.p)) {
      if ((wait -= dt) < 0) {
        if (C.n > play.length) {
          C.n = 0;
          set();
        } else {
          const q = play[C.n - 1];
          to[q[3]].copy(at(q[4], q[5]));
          if (q[6] >= 0) to[q[6]].copy(V(0.215, 0.004, 0.06));
          if (C.n === play.length) to[n - 1].copy(at(q[4], q[5], 1));
        }
        C.answered = true;
        now.forEach((p, k) => p.copy(to[k]));
      }
    }
    let s = '';
    now.forEach((p, k) => {
      p.lerp(to[k], 1 - Math.exp(-6 * dt));
      s += p.x.toFixed(3) + p.z.toFixed(3);
    });
    if (s === key) return;
    key = s;
    now.forEach((p, k) => {
      o.position.copy(p);
      o.updateMatrix();
      m.setMatrixAt(k, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });
  /** put the pieces back, once nobody is looking */
  w.obj.checkersAgain = () => {
    C.n = play.length + 1;
    wait = 1;
  };
}
/** a picture of a lamp behind a window that `X.window_` or `X.house` has drawn, and the bars of the window again in front of it */
export function lampIn(T: Town, k: string, x: number, y: number, z: number, W: number, H: number, gain = 1.4, fall = 0) {
  const { b } = T,
    i = T.panes.add(b, k, x, y, z, W, H, gain, fall);
  b.use(paint_(), T.trim);
  b.box(x, y - 0.018, z + 0.008, W, 0.036, 0.014);
  b.box(x, y - H / 2, z + 0.008, 0.032, H, 0.014);
  return i;
}
/** the picture house, on the east side. One room, two towns: the other one is the Vista, up the hill */
export function lyric(T: Town) {
  const { w, b, v, deep, wp, trim } = T,
    X0 = 8.6,
    Z0 = -16.2,
    fl = 0.14,
    red = wp('#8a2f2c'),
    wall = wp('#b88868');
  // the paving in front
  b.use(mat('stone'), T.stone);
  b.box((X0 + 5.55) / 2, -0.2, Z0, X0 - 5.55 + 0.1, 0.32, 9.4);
  w.phys.box((X0 + 5.55) / 2, Z0, X0 - 5.55, 9.4, -1, 0.12, 0, { nocam: true });
  b.push()
    .t(X0, 0, Z0)
    .ry(-PI / 2);
  const H = 5.4,
    LH = 3.0,
    br = mat('brick');
  b.use(br, wall);
  for (const s of [1, -1]) b.box(s * 3.7, -0.3, -2.3, 2.0, H + 0.3, 4.6);
  b.box(0, LH, -2.3, 5.4, H - LH, 4.6);
  b.box(0, -0.3, -7.4, 9.4, H + 0.3, 5.6);
  for (const s of [1, -1]) b.solid(s * 3.7, -1, -2.3, 2.0, H + 1, 4.6);
  b.solid(0, -1, -7.4, 9.4, H + 1, 5.6);
  b.solid(0, LH, -2.3, 5.4, H - LH, 4.6);
  // the front: plaster, a little grander than the town
  b.use(mat('plaster'), wp('#efe2c4'));
  for (const s of [1, -1]) b.box(s * 3.7, 0, 0.05, 2.0, H - 0.1, 0.1);
  b.box(0, 4.2, 0.05, 5.4, H - 4.3, 0.1);
  b.use(paint_(), red);
  b.box(0, H - 0.12, 0.06, 9.7, 0.2, 0.36);
  b.box(0, H + 0.08, 0.0, 6.4, 0.42, 0.24);
  b.box(0, H + 0.5, 0.0, 3.4, 0.3, 0.24);
  for (const x of [-4.62, -2.78, 2.78, 4.62]) b.box(x, 0, 0.12, 0.2, H - 0.1, 0.1);
  b.use(mat('asphalt'), '#8a8680');
  b.box(0, H, -5.1, 9.2, 0.07, 9.6);
  b.use(br, wall);
  b.box(2.2, H, -7.5, 2.2, 1.0, 1.8);
  b.box(-3, H, -8.8, 0.7, 1.5, 0.7);
  // the name
  b.use(paint_(), wp('#e8dcc0'));
  b.box(0, 4.24, 0.12, 4.4, 1.16, 0.06);
  pic(b, 'lyric', 0, 4.82, 0.158, 4.2, 1.05, deep ? { glow: 0.72 } : {});
  // the marquee
  const mw = 6.2,
    md = 2.2,
    my = 3.05,
    mh = 1.02;
  b.use(paint_(), red);
  b.box(0, my, md / 2, mw, 0.1, md);
  b.box(0, my + mh, md / 2, mw, 0.08, md);
  b.box(0, my + 0.1, md / 2 - 0.03, mw - 0.06, mh - 0.1, md - 0.06);
  pic(b, 'marquee', 0, my + mh / 2 + 0.03, md + 0.012, mw - 0.36, mh - 0.18, deep ? { glow: 0.8 } : {});
  for (const s of [1, -1]) {
    b.push()
      .t((s * mw) / 2, my + mh / 2 + 0.03, md / 2)
      .ry((s * PI) / 2);
    pic(b, 'lyric', 0, 0, 0.012, md - 0.3, 0.46, deep ? { glow: 0.72 } : {});
    b.pop();
    b.use(iron(), '#2a2622');
    b.bar(s * 2.5, my + mh, md - 0.3, s * 2.5, 5.2, 0.1, 0.018, 5);
    b.use(paint_(), red);
  }
  // bulbs all round it. In the deep town they run, slowly, though the power was cut in 1951
  const at: THREE.Vector3[] = [];
  for (let i = 0; i <= 20; i++) for (const h of [my + 0.05, my + mh + 0.03]) at.push(b.world(-mw / 2 + (mw * i) / 20, h, md + 0.03));
  for (let i = 1; i < 8; i++)
    for (const s of [1, -1]) for (const h of [my + 0.05, my + mh + 0.03]) at.push(b.world((s * mw) / 2 + s * 0.02, h, (md * i) / 8));
  for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) at.push(b.world(-2.2 + i * 1.1, my - 0.02, 0.5 + j * 0.62));
  const bm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.034, 8, 6), glow('#ffffff', 1), at.length),
    o = new THREE.Object3D(),
    c = new THREE.Color();
  at.forEach((q, i) => {
    o.position.copy(q);
    o.updateMatrix();
    bm.setMatrixAt(i, o.matrix);
    bm.setColorAt(i, c.set('#5a4a38'));
  });
  bm.frustumCulled = false;
  w.scene.add(bm);
  /** how bright the picture house is, 0 to 1 */
  w.obj.lyricK = deep ? 1 : 0;
  if (deep)
    w.ups.push((_, t) => {
      const near = Math.hypot(E.cam.position.x - X0, E.cam.position.z - Z0) < 60;
      if (!near) return;
      at.forEach((_, i) => {
        const under = i >= at.length - 15,
          k = w.obj.lyricK * (under ? 0.8 : 0.24 + 0.76 * smooth(0.55, 1, 0.5 + 0.5 * Math.sin(i * 0.9 - t * 1.7)));
        bm.setColorAt(i, c.setRGB(0.12 + 5.2 * k, 0.09 + 3.3 * k, 0.06 + 1.5 * k));
      });
      bm.instanceColor!.needsUpdate = true;
    });
  // posters under glass
  for (const [k, x] of [
    ['film1', -3.7],
    ['film2', 3.7],
  ] as [string, number][]) {
    b.use(wood(), wp('#5a2f22'));
    b.box(x, 0.72, 0.1, 1.36, 1.92, 0.07);
    pic(b, k, x, 1.68, 0.142, 1.18, 1.74, deep ? { glow: 0.5 } : {});
    b.use(pane(), '#9ab4c0');
    b.pic(x, 1.68, 0.15, 1.18, 1.74, 0, 0, 1, 1);
  }
  // the way in: a ticket booth in the middle, doors left and right
  b.use(mat('plank'), wp('#8a6a48'));
  b.box(0, -0.2, -2.2, 5.4, 0.2 + fl, 4.4);
  b.solid(0, -1, -2.2, 5.4, 1 + fl, 4.4);
  b.use(paint_(), red);
  b.box(0, 0, -0.75, 1.1, 1.02, 0.9);
  b.box(0, 2.3, -0.75, 1.2, 0.72, 1.0);
  for (const sx of [1, -1]) for (const sz of [1, -1]) b.box(sx * 0.5, 1.02, -0.75 + sz * 0.41, 0.08, 1.3, 0.08);
  b.use(brass(), '#c8a45a');
  b.box(0, 1.02, -0.3, 1.16, 0.04, 0.16);
  b.use(pane(), '#9ab4c0');
  b.pic(0, 1.66, -0.33, 0.92, 1.24, 0, 0, 1, 1);
  pic(b, 'ticket', 0, 2.5, -0.244, 0.96, 0.36);
  b.solid(0, 0, -0.75, 1.1, 2.6, 0.9);
  pic(b, 'ormsby', -0.27, 1.42, -0.318, 0.14, 0.12);
  // somebody has left one ticket on the counter, torn already
  if (deep) flat(b, 'ticket', 0.18, 1.064, -0.3, 0.11, 0.045, 0.5);
  // and the rest of the roll has let itself out
  if (v === 'deep') {
    lift(b, 0.24, 1.07, -0.66, 0.4, 0.034, 1.16, '#e0a93c', 1, 0.1);
    lift(b, 0.2, 1.07, -0.72, 1.3, 0.034, 0.9, '#e0a93c', 4, -0.12);
  }
  for (const s of [1, -1]) {
    b.use(paint_(), red);
    b.box(s * 1.65, 2.32, -1.2, 2.1, LH - 2.32, 0.1);
    for (const x of [0.6, 1.63, 2.66]) b.box(s * x, 0, -1.2, 0.08, 2.4, 0.1);
  }
  const dc = wp('#7a2a26');
  // right hand pair shut, left hand pair on the latch
  for (const x of [1.13, 2.14]) {
    X.door_(b, x, fl, -1.2, dc, { trim: red, glass: true, w: 0.86, h: 2.12 });
    b.solid(x, 0, -1.2, 1.0, 2.4, 0.1);
  }
  X.door_(b, -2.14, fl, -1.2, dc, { trim: red, glass: true, w: 0.86, h: 2.12 });
  b.solid(-2.14, 0, -1.2, 1.0, 2.4, 0.1);
  const dp = b.world(-1.13, fl, -1.2);
  w.obj.lyricD = new N.Door(w, dp.x, dp.y, dp.z, -PI / 2, { w: 0.92, h: 2.12, col: dc, glass: true, dir: -1 });
  if (deep) w.obj.lyricD.snap(1.35);
  b.pop();
  inside(T, X0 + 2.2, Z0, 20, () => {
    const b = T.b;
    b.push()
      .t(X0, 0, Z0)
      .ry(-PI / 2);
    // the lobby
    b.use(mat('panel'), wp('#8a4f38'));
    b.box(0, fl, -4.4, 5.4, LH - fl, 0.1);
    for (const s of [1, -1]) b.box(s * 2.68, fl, -2.8, 0.06, LH - fl, 3.2);
    b.use(mat('plaster'), wp('#e0c8a0'));
    b.box(0, LH - 0.05, -2.8, 5.4, 0.05, 3.2);
    for (let i = 0; i < 2; i++) flat(b, 'runner', -1.13, fl + 0.004, -2.1 - i * 1.5, 1.3, 1.5, 0);
    // the doors to the hall: buttoned leather, a brass bar, and something bright moving behind them
    b.use(matt(), '#5a1f20');
    for (const x of [-1.56, -0.7]) {
      b.box(x, fl, -4.31, 0.82, 2.1, 0.08);
      b.use(brass(), '#c8a45a');
      for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) b.sphere(x - 0.27 + i * 0.18, fl + 0.24 + j * 0.27, -4.268, 0.014, 0.014, 0.008, 6, 4);
      b.box(x, fl + 1.0, -4.24, 0.6, 0.035, 0.03);
      b.use(matt(), '#5a1f20');
    }
    if (v === 'deep') {
      // popcorn, all of it, and it has the ceiling to itself
      const r = rng(50);
      b.use(matt(), '#f2e4b8');
      for (let i = 0; i < 90; i++) {
        const a = i * 2.4,
          q = 0.13 * Math.sqrt(i) * r.r(0.8, 1.15),
          k = r.r(0.009, 0.015);
        b.sphere(0.5 + Math.cos(a) * q * 1.3, LH - 0.05 - k, -2.9 + Math.sin(a) * q, k * 1.2, k, k, 6, 4);
      }
      tide(b, fl + 0.7, -2.65, -4.345, 2.65, -4.345, 0, 1);
      for (const s of [1, -1]) tide(b, fl + 0.7, s * 2.648, -4.34, s * 2.648, -1.26, -s, 0);
      slope(b, fl, 2.64, -4.34, 2.64, -3.75, -1, 0, 0.2, 0.5, 31);
    }
    // the candy counter
    b.push().t(1.5, fl, -3.4);
    b.use(wood(), wp('#7a4a2c'));
    b.box(0, 0, 0, 1.9, 0.3, 0.5);
    b.box(0, 0.3, -0.24, 1.9, 0.54, 0.02);
    for (const sx of [1, -1]) for (const sz of [1, -1]) b.box(sx * 0.93, 0.3, sz * 0.23, 0.04, 0.56, 0.04);
    b.box(0, 0.545, -0.03, 1.84, 0.014, 0.36);
    b.use(brass(), '#c8a45a');
    b.box(0, 0.86, 0, 1.96, 0.03, 0.56);
    b.box(0, 0.3, 0.246, 1.9, 0.022, 0.012);
    // behind the glass: boxes with a lot of colour and not much in them
    const cr = rng(72);
    for (let q = 0; q < 2; q++)
      for (let i = 0; i < 11; i++) {
        if (cr() < 0.12) continue;
        const h = cr.r(0.09, 0.17);
        b.use(matt(), cr.pick(['#c03a28', '#d8a83c', '#2f5a6a', '#e8dcc0', '#7a9a5a', '#d0782f']));
        b.push()
          .t(-0.8 + i * 0.16, 0.3 + q * 0.26, cr.r(-0.1, 0.02))
          .ry(cr.r(-0.12, 0.12));
        b.box(0, 0, 0, 0.115, h, 0.035);
        b.use(matt(), '#f2ead2');
        b.box(0, h * 0.42, 0.018, 0.085, h * 0.3, 0.001);
        b.pop();
      }
    b.use(pane(), '#c8e0dc');
    b.pic(0, 0.58, 0.248, 1.84, 0.52, 0, 0, 1, 1);
    b.use(shiny(), '#d8c8a4');
    b.box(-0.5, 0.89, 0, 0.4, 0.2, 0.3, { r: 0.02 });
    for (let i = 0; i < 6; i++) {
      b.use(matt(), ['#c03a28', '#d8a83c', '#2f5a6a'][i % 3]);
      b.box(0.16 + (i % 3) * 0.14, 0.89 + Math.floor(i / 3) * 0.05, 0.04, 0.12, 0.05, 0.18);
    }
    card(b, 'p_candy', 0.62, 0.89, 0.12);
    w.obj.candy = b.world(0, 0.58, 0);
    b.solid(0, 0, 0, 1.9, 0.95, 0.5, { nocam: true });
    b.pop();
    b.push()
      .t(2.64, 1.72, -2.3)
      .ry(-PI / 2);
    b.use(wood(), wp('#5a2f22'));
    b.box(0, -0.94, 0.0, 1.22, 1.88, 0.04);
    pic(b, 'film3', 0, 0, 0.026, 1.1, 1.65, deep ? { glow: 0.5 } : {});
    b.pop();
    // a folding seat for the usher
    b.push()
      .t(-2.4, fl, -3.3)
      .ry(PI / 2);
    b.use(iron(), '#3a3430');
    for (const s of [1, -1]) b.box(s * 0.25, 0, 0, 0.05, 0.62, 0.36);
    b.use(cloth(), wp('#8a2f2c'));
    b.box(0, 0.4, 0.05, 0.44, 0.08, 0.38, { r: 0.03 });
    b.box(0, 0.46, -0.17, 0.44, 0.46, 0.07, { r: 0.03 });
    b.solid(0, 0, 0, 0.5, 0.7, 0.4, { nocam: true });
    b.pop();
    b.pop();
  });
  if (deep) {
    // light under the doors of the hall, the way a film leaks out: it never holds still, and it makes no sound
    const q = V(X0 + 4.2, fl + 0.02, Z0 - 1.13),
      s = new THREE.Mesh(new THREE.PlaneGeometry(1.66, 0.045), glow('#cfe8ff', 2.4));
    s.position.set(X0 + 4.262, fl + 0.024, Z0 - 1.13);
    s.rotation.y = -PI / 2;
    w.scene.add(s);
    const l = w.light(X0 + 3.6, fl + 0.5, Z0 - 1.13, '#bcd8f0', 4, 4.5, { moths: false, tag: 'film' });
    w.light(X0 + 1.9, 2.5, Z0 - 0.4, '#ffb870', 9, 6.5, { moths: false, tag: 'lyric' });
    w.light(X0 - 1.5, 2.7, Z0, '#ffb464', 12, 7.5, { moths: false, tag: 'lyric' });
    let k = 1,
      to = 1,
      n = 0;
    w.ups.push((dt) => {
      if ((n -= dt) < 0) {
        n = 0.05 + Math.random() * 0.3;
        to = 0.25 + Math.random() * 1.1;
      }
      k = damp(k, to, 14, dt);
      l.i = 5 * k;
      (s.material as THREE.MeshBasicMaterial).color.setRGB(1.9 * k, 2.2 * k, 2.6 * k);
      s.visible = Math.hypot(E.cam.position.x - q.x, E.cam.position.z - q.z) < 16;
    });
  }
  w.zone('lyric', [X0 + 1.2, Z0 - 2.7, X0 + 4.4, Z0 + 2.7], { y0: -1, y1: 3, surf: 'wood', exposure: 1.1 });
  w.mark('lyric', X0 - 1.6, Z0 - 1.13, PI / 2, 0.12).mark('lyricin', X0 + 2.4, Z0 - 1.13, PI / 2, fl);
}
/** a bicycle. It leans on whatever is on its left */
export function bicycle(b: Builder, x: number, y: number, z: number, yaw: number, lean: number, col: string, s = 1, basket = false, steer = 0.35) {
  b.push().t(x, y, z).ry(yaw).rz(lean);
  b.s(s, s, s);
  const R = 0.31,
    wheel = (wz: number, a: number) => {
      b.push().t(0, R, wz).ry(a);
      const p: number[][] = [];
      for (let i = 0; i <= 18; i++) p.push([0, Math.sin((i / 18) * TAU) * R, Math.cos((i / 18) * TAU) * R]);
      b.use(matt(), '#26221e');
      b.tube(p, 0.019, 5, false);
      b.use(shiny(), '#c4c0b4');
      for (let i = 0; i < 6; i++) {
        const q = (i / 6) * PI;
        b.bar(0, Math.sin(q) * R, Math.cos(q) * R, 0, -Math.sin(q) * R, -Math.cos(q) * R, 0.0028, 3);
      }
      b.pop();
    };
  wheel(-0.5, 0);
  wheel(0.5, steer);
  b.use(shiny(), col);
  const st = [0, 0.74, -0.2],
    hd = [0, 0.78, 0.3],
    bb = [0, 0.27, -0.08];
  const br = (a: number[], c: number[], r = 0.015) => b.bar(a[0], a[1], a[2], c[0], c[1], c[2], r, 6);
  br(st, bb);
  br(hd, bb);
  br([0, 0.7, -0.18], [0, 0.72, 0.31]);
  for (const s of [1, -1]) {
    br([s * 0.03, 0.27, -0.08], [s * 0.04, R, -0.5], 0.009);
    br([0, 0.66, -0.18], [s * 0.04, R, -0.5], 0.009);
    br([s * 0.03, 0.66, 0.34], [s * 0.04 + Math.sin(steer) * 0.02, R, 0.5], 0.011);
  }
  b.box(0, 0.6, -0.5, 0.07, 0.012, 0.34);
  b.use(shiny(), '#c4c0b4');
  br(hd, [0, 0.95, 0.26], 0.012);
  b.push().t(0, 0.95, 0.26).ry(steer);
  b.tube(
    [
      [-0.27, 0.02, -0.14],
      [-0.22, 0.04, -0.02],
      [0, 0, 0.02],
      [0.22, 0.04, -0.02],
      [0.27, 0.02, -0.14],
    ],
    0.011,
    5,
  );
  // the bell has had wool put round it
  b.use(matt(), '#a8322a');
  b.sphere(0.13, 0.055, 0, 0.032, 0.026, 0.032, 8, 6);
  if (basket) {
    b.use(matt(), '#b88a50');
    b.box(0, -0.12, 0.16, 0.3, 0.02, 0.22);
    for (const [bx, bz, bw, bd] of [
      [0, 0.27, 0.3, 0.015],
      [0, 0.05, 0.3, 0.015],
      [0.15, 0.16, 0.015, 0.22],
      [-0.15, 0.16, 0.015, 0.22],
    ])
      b.box(bx, -0.12, bz, bw, 0.2, bd);
  }
  b.pop();
  b.use(matt(), '#4a2f20');
  b.sphere(0, 0.8, -0.22, 0.07, 0.03, 0.12, 10, 6);
  b.cyl(0, 0.24, -0.08, 0.05, 0.05, 0.02, 10);
  b.pop();
}
/** what the families were called, and the one thing each of them was known for */
export function families(T: Town) {
  const { w, b, v, deep, wp } = T,
    homes = w.obj.homes as any[],
    at: [number, number, number, number, number][] = HOMES.map((h) => [h[0], h[1], h[2], h[3].fl, h[3].d ?? 7.4]),
    kinds = ['paneA', 'paneC', 'paneB', 'paneD'],
    r = rng(214);
  const names = ['n_virtanen', 'n_aho', 'n_saari', 'n_calloway', 'n_koski'];
  homes.forEach((h, i) => {
    const [x, z, a, fl, D] = at[i],
      W = 8.4;
    b.push().t(x, h.y, z).ry(a);
    // the name beside the door
    sign(b, names[i], h.doorX - 0.86, h.base + 1.55, D / 2 + 0.06, 0.52, 0.13);
    flat(b, 'mat', h.doorX, h.base + 0.004, D / 2 + 0.5, 0.86, 0.43);
    // a slot for the letters, brass, polished once a week
    b.use(brass(), '#c8a45a');
    b.box(h.doorX, h.base + 0.985, D / 2 + 0.052, 0.27, 0.07, 0.012, { r: 0.004 });
    b.use(matt(), '#2a2018');
    b.box(h.doorX, h.base + 1.005, D / 2 + 0.0585, 0.2, 0.03, 0.002);
    if (deep)
      for (let f = 0; f < fl; f++)
        for (let k = 0; k < 3; k++) {
          const px = lerp(-W / 2 + 1.35, W / 2 - 1.35, k / 2),
            yy = h.base + 2.75 * f + 0.85 + 0.7;
          if (f === 0 && Math.abs(px - h.doorX) < 1.3) continue;
          // Eino Koski's window has no lamp in it. There is a ring on the sill where it stood
          if (i === 4 && k === 2) continue;
          lampIn(T, r.pick(kinds), px, yy, D / 2 + 0.078, 0.94, 1.34, 1.4, f || i === 4 ? 0 : 1.4);
        }
    if (deep)
      for (const s of [1, -1])
        for (let f = 0; f < fl; f++)
          if (r() < 0.6 && i !== 4) {
            b.push()
              .t((s * W) / 2, h.base + 2.75 * f + 0.85 + 0.65, D * 0.24)
              .ry((s * PI) / 2);
            lampIn(T, r.pick(kinds), 0, 0, 0.078, 0.84, 1.24, 1.3);
            b.pop();
          }
    b.pop();
  });
  const P = (i: number, lx: number, ly: number, lz: number) => {
    const [x, z, a] = at[i],
      c = Math.cos(a),
      s = Math.sin(a);
    return V(x + lx * c + lz * s, homes[i].y + ly, z - lx * s + lz * c);
  };
  // stones from the sidewalk to every step
  homes.forEach((h, i) => {
    const q = h.step,
      s = Math.sign(at[i][0]);
    walk(T, q.x, q.z, s * 5.9, clamp(q.z + (q.z - at[i][1]) * 0.0, -40, 24), i + 3);
  });
  /* the Virtanens: the gutter that was always going to be mended */
  {
    const D = 7.4;
    b.push().t(at[0][0], homes[0].y, at[0][1]).ry(at[0][2]);
    b.use(iron(), wp('#a8b0a4'));
    const g = (x0: number, y0: number, x1: number, y1: number) => {
      b.push()
        .t((x0 + x1) / 2, (y0 + y1) / 2, D / 2 + 2.32)
        .rz(Math.atan2(y1 - y0, x1 - x0));
      const L = Math.hypot(x1 - x0, y1 - y0);
      b.box(0, 0, 0, L, 0.02, 0.13);
      for (const s of [1, -1]) b.box(0, 0, s * 0.065, L, 0.09, 0.012);
      b.pop();
    };
    g(4.3, 3.02, -1.4, 3.0);
    g(-1.45, 2.98, -4.3, 2.42);
    b.use(matt(), '#c8b48a');
    b.bar(-4.2, 2.45, D / 2 + 2.32, -4.2, 2.95, D / 2 + 2.2, 0.008, 4);
    const bk = b.world(-4.25, 0, D / 2 + 2.34);
    b.pop();
    b.push().t(bk.x, w.phys.height(bk.x, bk.z), bk.z);
    b.use(iron(), wp('#b8bcb0'));
    b.lathe(
      0,
      0,
      0,
      [
        [0.001, 0.012],
        [0.12, 0.012],
        [0.165, 0.3],
        [0.175, 0.3],
        [0.13, 0],
        [0.001, 0],
      ].reverse(),
      16,
    );
    b.pop();
    w.obj.bucket = V(bk.x, w.phys.height(bk.x, bk.z) + 0.3, bk.z);
    if (deep) {
      // it still drips. Down here a drip goes up
      const m = new THREE.InstancedMesh(
          new THREE.SphereGeometry(1, 10, 8),
          mat(null, { rough: 0.03, metal: 0.1, env: 2.6, transparent: true, opacity: 0.5, nodeep: true, key: 'bubble' }),
          7,
        ),
        o = new THREE.Object3D();
      m.frustumCulled = false;
      m.castShadow = false;
      w.scene.add(m);
      w.obj.bubbles = m;
      let said = 0;
      w.ups.push((dt, t) => {
        m.visible = Math.hypot(E.cam.position.x - bk.x, E.cam.position.z - bk.z) < 30;
        said -= dt;
        if (!m.visible) return;
        for (let i = 0; i < 7; i++) {
          const k = (t * 0.17 + (i % 3) / 3) % 1,
            y0 = w.obj.bucket.y;
          if (i < 3) {
            const y = y0 + k * (2.42 - 0.3 + homes[0].y);
            o.position.set(bk.x + 0.03 * Math.sin(t * 5 + i * 2), y, bk.z + 0.03 * Math.cos(t * 4.3 + i));
            o.scale.setScalar(0.032 * smooth(0, 0.08, k) * (1 - smooth(0.97, 1, k)));
            if (k > 0.96 && said < 0 && m.visible) {
              said = 1.4;
              if (Math.hypot(E.cam.position.x - bk.x, E.cam.position.z - bk.z) < 9) A.sfx('drip', { v: 0.25, r: 0.7 });
            }
          } else {
            // the ones that have run along the gutter and go home from its high end
            const q = (t * 0.06 + i / 4) % 1,
              e = P(0, 4.3 + 0.15, 3.05 + q * 11, 3.7 + 2.32);
            o.position.set(e.x + 0.14 * Math.sin(t * 2 + i + q * 9), e.y, e.z + 0.14 * Math.cos(t * 1.7 + i));
            o.scale.setScalar(0.034 * smooth(0, 0.05, q) * (1 + q * 0.6) * (1 - smooth(0.9, 1, q)));
          }
          o.updateMatrix();
          m.setMatrixAt(i, o.matrix);
        }
        m.instanceMatrix.needsUpdate = true;
      });
    }
  }
  /* the Aho sisters: one house, one porch light, two chairs. They have not stopped since they sat down */
  if (deep || v === 'bell') {
    const rk = [0, 1].map((i) => {
      const p = P(1, homes[1].doorX + (i ? 0.95 : -1.45), homes[1].base, 3.7 + 1.05),
        g = mover(T, p.x, p.y, p.z, (q) => rocker(q, i ? '#c8ccb8' : '#8a4a3c', i ? '#5a7a8a' : '#c89a4a'));
      g.rotation.order = 'YXZ';
      g.rotation.y = at[1][2] + (i ? -0.2 : 0.2);
      return g;
    });
    w.obj.rockers = rk;
    if (deep)
      w.ups.push((_, t) => {
        // first one, then the other, the way people talk
        rk.forEach((g, i) => {
          const turn = 0.25 + 0.75 * smooth(-0.3, 0.3, Math.sin(t * 0.33) * (i ? 1 : -1));
          g.rotation.x = 0.13 * turn * Math.sin(t * 1.9 + i);
        });
      });
  }
  // the pram that nobody should look into. There is only knitting in it: it has got as far as the porch
  if (deep) {
    pram(T, -6.35, w.phys.height(-6.35, -8.6), -8.6, 0.5);
    const e = P(1, homes[1].doorX - 0.7, homes[1].base + 0.02, 3.7 + 1.5),
      s = homes[1].step as THREE.Vector3,
      pts: number[][] = [
        [-6.4, 0.78, -8.62],
        [-6.78, 0.72, -8.72],
        [-6.95, 0.3, -8.8],
        [-7.1, 0.035, -8.9],
      ];
    for (let i = 1; i < 9; i++) {
      const k = i / 9;
      pts.push([lerp(-7.1, s.x, k), w.phys.height(-7.5, -9) + 0.035, lerp(-8.9, s.z, k) + 0.34 * Math.sin(k * 8)]);
    }
    pts.push([s.x - 0.9, homes[1].base * 0.5, s.z - 0.05], [e.x + 0.55, homes[1].base + 0.03, e.z], [e.x, homes[1].base + 0.03, e.z]);
    ribbon(b, pts, 0.24);
  }
  /* the Saaris: he said it would float */
  {
    b.push()
      .t(12.6, w.phys.height(12.6, 6.4), 6.4)
      .ry(PI / 2 + 0.05);
    b.use(wood(), wp('#8a7050'));
    for (const z of [-1.2, 1.2]) {
      b.box(0, 0.5, z, 1.3, 0.1, 0.12);
      for (const s of [1, -1]) {
        b.bar(s * 0.5, 0.55, z, s * 0.68, 0, z - 0.25, 0.035, 5);
        b.bar(s * 0.5, 0.55, z, s * 0.68, 0, z + 0.25, 0.035, 5);
      }
    }
    X.boat(b, 0, 0.58, 0, 0, deep ? wp('#e0d2ac') : '#c8b088', 4.2);
    // ribs on the side that never got its boards
    b.use(wood(), '#c8a46c');
    for (let i = 0; i < 6; i++)
      b.tube(
        [
          [0.72, 1.16, -1.3 + i * 0.5],
          [0.8, 0.95, -1.3 + i * 0.5],
          [0.62, 0.7, -1.3 + i * 0.5],
        ],
        0.018,
        5,
      );
    b.push().t(0.0, 1.18, -2.13).ry(PI);
    sign(b, 'told', 0, 0, 0.02, 0.72, 0.18, '#e6dcc0');
    b.pop();
    b.use(matt(), '#c8a46c');
    b.box(1.25, 0, 0.3, 0.2, 0.06, 2.4);
    b.box(1.45, 0, 0.1, 0.2, 0.06, 2.4);
    b.box(1.33, 0.06, 0.2, 0.2, 0.06, 2.4);
    b.use(iron(), '#8a867a');
    b.box(-0.2, 1.22, 0.4, 0.05, 0.04, 0.2);
    b.solid(0, 0, 0, 1.5, 1.2, 4.1, { nocam: true });
    w.obj.toldYou = b.world(0, 1.1, -2);
    b.pop();
  }
  /* the Calloways: a swing for a girl who is not there on weekdays */
  swing(T, -8.5, 4.3, 27.0, 0.75, '#b8432c');
  /* Eino Koski: on the sill there is a ring where a lamp stood */
  {
    const q = P(4, 2.85, homes[4].base + 0.85, 3.7 + 0.05);
    w.obj.koski = q;
    if (deep) flat(b, 'lampring', q.x, q.y + 0.002, q.z, 0.15, 0.15, 0);
  }
}
/** x, z, yaw and what `X.house` wants to know. The Virtanens, the Aho sisters, the Saaris, the Calloways, Eino Koski and his mother */
export const HOMES: [number, number, number, any][] = [
  [14, -29, -PI / 2, { col: '#d8d2b8', fl: 2, porch: 'full', axis: 'z', door: '#7a2f24' }],
  [-13.4, -10.5, PI / 2, { col: '#b4c0a4', fl: 1, porch: 'half', door: '#8a3a4a' }],
  [14.2, 12.5, -PI / 2, { col: '#d0b088', fl: 2, porch: 'half', door: '#2f4a4a' }],
  [-14, 26, PI / 2 + 0.25, { col: '#c0ccd0', fl: 2, porch: 'full', door: '#2f4a6a' }],
  [15.5, 28.5, -PI / 2 - 0.3, { col: '#d8c088', fl: 1, porch: 'stoop', door: '#4a5a34' }],
];
const rocker = (q: Builder, c: string, cush: string) => {
  q.col(c);
  q.box(0, 0.4, 0, 0.46, 0.035, 0.42);
  for (const s of [1, -1]) {
    q.tube(
      [
        [s * 0.21, 0.1, 0.46],
        [s * 0.21, 0.02, 0.2],
        [s * 0.21, 0.02, -0.18],
        [s * 0.21, 0.12, -0.5],
      ],
      0.018,
      5,
    );
    q.bar(s * 0.21, 0.04, 0.17, s * 0.21, 0.62, 0.18, 0.017, 5);
    q.bar(s * 0.21, 0.04, -0.17, s * 0.2, 1.1, -0.3, 0.017, 5);
    q.box(s * 0.22, 0.61, -0.01, 0.06, 0.03, 0.46);
  }
  for (const h of [0.62, 0.78, 0.94, 1.06]) q.box(0, h, -0.2 - (h - 0.4) * 0.15, 0.4, 0.07, 0.02);
  q.col(cush);
  q.box(0, 0.43, 0, 0.42, 0.06, 0.38, { r: 0.025 });
  // needles, with nobody at either end of them
  q.col('#d8d2c0');
  q.bar(-0.06, 0.52, 0.06, 0.1, 0.56, 0.12, 0.004, 4);
  q.bar(0.08, 0.52, 0.04, -0.08, 0.57, 0.12, 0.004, 4);
  q.col(cush === '#5a7a8a' ? '#a8322a' : '#d8a03c');
  q.sphere(0.08, 0.53, -0.04, 0.05, 0.05, 0.05, 10, 7);
};
/** a strip of knitting along some points */
function ribbon(b: Builder, pts: number[][], W: number) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => V(p[0], p[1], p[2]))),
    n = 44;
  for (let i = 0; i < n; i++) {
    const p = c.getPointAt(i / n),
      q = c.getPointAt((i + 1) / n),
      m = p.clone().add(q).multiplyScalar(0.5),
      a = Math.atan2(q.x - p.x, q.z - p.z);
    b.push()
      .t(m.x, m.y, m.z)
      .ry(a)
      .rx(-Math.asin(clamp((q.y - p.y) / p.distanceTo(q), -1, 1)));
    // each piece shows its own few stripes of the wool
    flatPart(b, 'scarf', ((i * 3) % 38) / 40, 0.05, W, p.distanceTo(q) + 0.012);
    b.pop();
  }
}
const flatPart = (b: Builder, k: string, u0: number, du: number, W: number, L: number) => {
  b.use(artFlat(), '#ffffff');
  const u = art0(k),
    a = lerp(u[0], u[2], u0),
    c = lerp(u[0], u[2], u0 + du);
  for (const s of [1, -1]) {
    const p: number[][] = [
      [-W / 2, 0, L / 2],
      [W / 2, 0, L / 2],
      [W / 2, 0, -L / 2],
      [-W / 2, 0, -L / 2],
    ];
    if (s > 0) b.quad(p[0] as any, p[1] as any, p[2] as any, p[3] as any, [a, u[1], a, u[3], c, u[3], c, u[1]]);
    else b.quad(p[3] as any, p[2] as any, p[1] as any, p[0] as any, [c, u[1], c, u[3], a, u[3], a, u[1]]);
  }
};
function pram(T: Town, x: number, y: number, z: number, yaw: number) {
  const { b, w } = T;
  b.push().t(x, y, z).ry(yaw);
  b.use(shiny(), '#2a3a46');
  b.surf(
    18,
    7,
    (u, v) => {
      const a = u * TAU,
        k = lerp(1, 0.62, Math.pow(v, 1.5));
      return [Math.cos(a) * 0.24 * k, 0.86 - 0.34 * Math.sin((v * PI) / 2) + 0.03 * Math.cos(a * 2), Math.sin(a) * 0.44 * k];
    },
    { closed: true },
  );
  b.box(0, 0.52, 0, 0.28, 0.02, 0.5);
  // the hood, half up
  b.use(cloth(), '#2a3a46');
  b.surf(
    12,
    8,
    (u, v) => {
      const a = (u - 0.5) * PI,
        t = v * 1.5;
      return [Math.sin(a) * 0.245, 0.86 + Math.cos(a) * 0.4 * Math.cos(t - 0.55), -0.12 - Math.cos(a) * 0.36 * Math.sin(t) - 0.02];
    },
    { flip: true },
  );
  b.surf(12, 8, (u, v) => {
    const a = (u - 0.5) * PI,
      t = v * 1.5;
    return [Math.sin(a) * 0.235, 0.86 + Math.cos(a) * 0.385 * Math.cos(t - 0.55), -0.12 - Math.cos(a) * 0.345 * Math.sin(t) - 0.02];
  });
  // knitting
  b.use(cloth(), '#a83a2c');
  b.sphere(0, 0.8, 0.04, 0.2, 0.1, 0.34, 16, 8);
  b.use(cloth(), '#d8a03c');
  b.sphere(0.05, 0.87, 0.14, 0.12, 0.06, 0.16, 12, 7);
  b.use(cloth(), '#2f5a6a');
  b.sphere(-0.07, 0.88, 0.02, 0.09, 0.05, 0.12, 12, 7);
  b.use(shiny(), '#c8c4b4');
  b.tube(
    [
      [-0.2, 0.62, -0.34],
      [-0.21, 1.0, -0.62],
      [0.21, 1.0, -0.62],
      [0.2, 0.62, -0.34],
    ],
    0.012,
    6,
  );
  for (const s of [1, -1]) {
    b.tube(
      [
        [s * 0.2, 0.36, -0.42],
        [s * 0.21, 0.44, -0.2],
        [s * 0.21, 0.44, 0.2],
        [s * 0.2, 0.34, 0.42],
      ],
      0.01,
      5,
    );
    b.bar(s * 0.2, 0.44, 0, s * 0.2, 0.62, 0, 0.012, 5);
    spokedSmall(b, s * 0.23, 0.22, -0.3, 0.22);
    spokedSmall(b, s * 0.23, 0.2, 0.32, 0.2);
  }
  b.solid(0, 0, 0, 0.55, 1, 1.0, { nocam: true });
  w.obj.pram = b.world(0, 1.0, 0.05);
  b.pop();
}
const spokedSmall = (b: Builder, x: number, y: number, z: number, r: number) => {
  const p: number[][] = [];
  for (let i = 0; i <= 14; i++) p.push([x, y + Math.sin((i / 14) * TAU) * r, z + Math.cos((i / 14) * TAU) * r]);
  b.use(shiny(), '#c8c4b4');
  b.tube(p, 0.009, 5, false);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * PI;
    b.bar(x, y + Math.sin(a) * r, z + Math.cos(a) * r, x, y - Math.sin(a) * r, z - Math.cos(a) * r, 0.003, 3);
  }
};
/** a board on two ropes. In the deep town it has not quite stopped */
export function swing(T: Town, x: number, top: number, z: number, yaw: number, col: string, amp = 0.1) {
  const { w, deep } = T,
    L = top - 0.46,
    y = w.phys.height(x, z),
    g = mover(T, x, y + top, z, (q) => {
      q.col('#c8b48a');
      for (const s of [1, -1]) q.bar(s * 0.24, 0, 0, s * 0.24, -L, 0, 0.011, 5);
      q.col(col);
      q.box(0, -L - 0.03, 0, 0.62, 0.035, 0.24, { r: 0.008 });
    });
  g.rotation.order = 'YXZ';
  g.rotation.y = yaw;
  (w.obj.swings ||= []).push(g);
  let a = 0,
    push = 0;
  g.userData.push = () => (push = 1);
  if (deep || T.v === 'bell')
    w.ups.push((dt, t) => {
      push = Math.max(0, push - dt * 0.12);
      a = damp(a, amp + 0.42 * push, 1.5, dt);
      g.rotation.x = a * Math.sin(t * Math.sqrt(9.8 / L) * (deep ? 0.62 : 1) + x);
    });
  return g;
}
/** the pump, the board with the dance on it, the names of the streets, and what children left where */
export function things(T: Town) {
  const { w, b, v, deep, wp } = T,
    h = (x: number, z: number) => w.phys.height(x, z);
  /* the mailbox at the corner */
  w.obj.mail = mailbox(w, b, -5.12, 0.1, -32.3, PI / 2, deep ? 3 : 0, wp('#4e6040'));
  w.mark('mailbox', -4.3, -32.3, -PI / 2, 0.1);
  /* street names */
  b.push().t(-5.35, 0.1, -34.4);
  b.use(iron(), '#3a4440');
  b.cyl(0, -0.1, 0, 0.035, 0.03, 2.75, 8);
  b.sphere(0, 2.68, 0, 0.05, 0.05, 0.05, 8, 6);
  for (const [k, a, y] of [
    ['church', PI / 2, 2.44],
    ['lake', 0, 2.2],
  ] as [string, number, number][])
    for (const s of [0, PI]) {
      b.push()
        .t(0, y, 0)
        .ry(a + s);
      pic(b, k, 0.42, 0, 0.012, 0.76, 0.19);
      b.pop();
    }
  b.pop();
  /* the pump */
  {
    const px = -6.62,
      pz = 9.3;
    b.use(mat('concrete'), T.stone);
    b.box(px, -0.1, pz, 0.9, 0.27, 1.7);
    b.push()
      .t(px, 0.17, pz)
      .ry(PI / 2);
    b.use(shiny(), wp('#2f6a54'));
    b.box(0, 0, 0, 0.52, 1.5, 0.42, { r: 0.05 });
    b.box(0, 1.5, 0, 0.4, 0.09, 0.34, { r: 0.03 });
    b.use(shiny(), '#e8dcc0');
    b.box(0, 0, 0, 0.56, 0.1, 0.46);
    for (const s of [0, PI]) {
      b.push().ry(s);
      pic(b, 'pumpface', 0, 1.13, 0.214, 0.36, 0.54);
      b.pop();
    }
    b.use(brass(), '#b8b0a0');
    b.tube(
      [
        [0.27, 0.95, 0],
        [0.33, 0.95, 0.02],
        [0.34, 1.08, 0.04],
      ],
      0.018,
      6,
    );
    b.bar(0.34, 1.05, 0.04, 0.34, 1.22, 0.1, 0.014, 6);
    b.use(matt(), '#1c1a18');
    b.tube(
      [
        [0.27, 0.42, 0],
        [0.42, 0.3, 0.03],
        [0.46, 0.12, 0.05],
        [0.44, 0.34, 0.08],
        [0.36, 0.8, 0.05],
        [0.34, 1.02, 0.04],
      ],
      0.017,
      6,
    );
    // the globe
    b.use(brass(), '#c8a45a');
    b.cyl(0, 1.59, 0, 0.09, 0.07, 0.06, 12);
    b.use(shiny(), '#f4ecd6');
    b.push()
      .t(0, 1.84, 0)
      .rx(PI / 2);
    b.cyl(0, -0.055, 0, 0.21, 0.21, 0.11, 24);
    b.pop();
    for (const s of [0, PI]) {
      b.push().ry(s);
      if (deep) disc(T, 'globe', 0, 1.84, 0.061, 0.2, 1.15);
      else disc(T, 'globe', 0, 1.84, 0.061, 0.2);
      b.pop();
    }
    b.solid(0, 0, 0, 0.55, 1.6, 0.45, { nocam: true });
    b.pop();
    w.obj.pump = V(px + 0.3, 1.25, pz);
    // two cans and a rag folded in four
    b.push().t(px, 0.17, pz - 0.6);
    b.use(shiny(), '#c8a03c');
    b.cyl(0, 0, 0, 0.075, 0.075, 0.2, 12);
    b.use(cloth(), '#a83a2c');
    b.box(0.2, 0, 0.05, 0.18, 0.03, 0.14, { r: 0.01 });
    b.pop();
  }
  /* the noticeboard */
  b.push()
    .t(-6.5, h(-6.5, 19.3), 19.3)
    .ry(PI * 0.74);
  b.use(wood(), wp('#6a4a30'));
  for (const s of [1, -1]) b.box(s * 1.06, -0.2, -0.05, 0.1, 2.35, 0.1);
  b.box(0, 0.86, -0.06, 2.1, 1.3, 0.05);
  b.box(0, 0.78, 0.0, 2.2, 0.05, 0.14);
  b.use(mat('shingle'), T.roof);
  for (const s of [1, -1]) {
    b.push()
      .t(0, 2.28, s * 0.17 - 0.05)
      .rx(s * 0.62);
    b.box(0, 0, 0, 2.6, 0.045, 0.46);
    b.pop();
  }
  pic(b, 'board', 0, 1.51, -0.03, 1.98, 1.19);
  b.solid(0, 0, -0.05, 2.2, 2.2, 0.16, { nocam: true });
  w.obj.board2 = b.world(0, 1.5, 0.1);
  {
    const q = b.world(0, 0, 1.35);
    w.mark('notice', q.x, q.z, PI * 0.74 + PI);
  }
  b.pop();
  /* children: two bicycles, a swing, a game on the sidewalk that is one stone short */
  if (v !== 'flood') {
    bicycle(b, 7.98, h(8, 0.9) + 0.01, 1.0, 0.1, -0.24, wp('#a83a2c'), 0.86, false);
    bicycle(b, 7.6, h(8, 1.2) + 0.01, 1.35, 0.32, -0.26, wp('#4a7a8a'), 0.92, true, -0.3);
    b.solid(7.8, 0, 1.15, 0.5, 0.8, 1.6, { nocam: true });
  }
  flat(b, 'hop', 4.62, 0.105, 4.6, 3.4, 0.85, PI / 2);
  b.use(mat('stone'), '#d8d4c4');
  b.sphere(4.72, 0.115, 5.35, 0.035, 0.016, 0.028, 8, 5);
  {
    const sx = 6.95;
    b.use(iron(), wp('#7a867a'));
    for (const z of [-6.75, -4.35]) for (const s of [1, -1]) b.bar(sx, 2.3, z, sx + s * 0.7, 0, z, 0.032, 6);
    b.bar(sx, 2.3, -6.85, sx, 2.3, -4.25, 0.036, 6);
    for (const z of [-6.75, -4.35]) w.phys.box(sx, z, 1.4, 0.14, -1, 2, 0, { nocam: true });
    swing(T, sx, 2.27, -6.05, PI / 2, wp('#3f6a78'), 0.16);
    swing(T, sx, 2.27, -5.1, PI / 2, wp('#b8432c'), 0.05);
  }
  /* washing. There is no wind, and it has not been told */
  X.laundry(w, 11.2, -22.4, 16.8, -22.9, 5);
  X.laundry(w, -17.4, -5.0, -11.8, -4.4, 12);
  X.laundry(w, 10.6, 20.6, 15.2, 21.4, 21);
}
/** a round picture */
function disc(T: Town, k: string, x: number, y: number, z: number, R: number, gl?: number) {
  const { b } = T,
    u = art0(k),
    cx = (u[0] + u[2]) / 2,
    cy = (u[1] + u[3]) / 2,
    ru = ((u[2] - u[0]) / 2) * 0.94,
    rv = ((u[3] - u[1]) / 2) * 0.94;
  if (gl) b.use(artGlow(), new THREE.Color('#ffffff').multiplyScalar(gl));
  else b.use(artMat());
  const c = b.v(x, y, z, 0, 0, 1, cx, cy),
    p: number[] = [];
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * TAU;
    p.push(b.v(x + Math.sin(a) * R, y + Math.cos(a) * R, z, 0, 0, 1, cx + Math.sin(a) * ru, cy + Math.cos(a) * rv));
  }
  for (let i = 0; i < 24; i++) b.tri(c, p[i + 1], p[i]);
}
/** Somebody still sweeps. Come within eleven metres and it is leaning on the wall beside a neat heap, and has never moved */
export function broom(T: Town) {
  const { w } = T,
    lx = -8.95,
    lz = 3.55,
    y = 0.16,
    g = mover(T, lx, y, lz, (q) => {
      q.col('#c8a46c');
      q.cyl(0, 0.3, 0, 0.013, 0.013, 1.15, 7);
      q.col('#a83a2c');
      q.cyl(0, 0.27, 0, 0.03, 0.022, 0.07, 8);
      q.col('#d8b45c');
      q.surf(
        12,
        4,
        (u, vv) => {
          const a = u * TAU,
            k = 1 - vv;
          return [Math.cos(a) * lerp(0.03, 0.045, k), 0.28 * vv, Math.sin(a) * lerp(0.05, 0.17, k)];
        },
        { closed: true },
      );
      q.col('#8a5a2c');
      for (const h of [0.1, 0.18]) q.box(0, h, 0, 0.09, 0.012, 0.21 - h * 0.3);
    });
  g.rotation.order = 'YXZ';
  w.obj.broom = g;
  // the heap it has made
  T.b.use(mat('leaves'), '#b88a5c');
  T.b.sphere(lx + 0.25, y - 0.01, lz + 0.62, 0.24, 0.09, 0.24, 12, 6);
  let k = 0,
    dir = 1,
    z = lz,
    st = 0;
  w.ups.push((dt) => {
    const p = E.cam.position,
      q = E.player?.a ? E.player.pos : p,
      d = Math.min(Math.hypot(q.x - lx, q.z - lz), Math.hypot(p.x - lx, p.z - lz)),
      busy = d > (k > 0.5 ? 11 : 13);
    k = damp(k, busy ? 1 : 0, busy ? 1.6 : 3.4, dt);
    if (busy) {
      st += dt * 3.1;
      const sw = Math.sin(st);
      z += dir * dt * 0.22;
      if (z > 9.4) dir = -1;
      if (z < 1.2) dir = 1;
      if (Math.sin(st - dt * 3.1) < 0.86 && sw >= 0.86 && d < 40) w.obj.puff?.(-8.25, y, z, 0.5);
      g.position.x = damp(g.position.x, -8.3 + 0.16 * sw, 6, dt);
      g.rotation.z = damp(g.rotation.z, -0.32 - 0.24 * sw, 8, dt);
      g.rotation.x = damp(g.rotation.x, 0.1 * dir, 3, dt);
    } else {
      g.position.x = damp(g.position.x, lx + 0.16, 4, dt);
      z = damp(z, lz, 4, dt);
      g.rotation.z = damp(g.rotation.z, 0.17, 5, dt);
      g.rotation.x = damp(g.rotation.x, 0, 5, dt);
    }
    g.position.z = z;
  });
}
