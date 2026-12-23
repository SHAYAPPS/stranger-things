// The church, the bell, the rope, and the clock that says the time it was.
import * as THREE from 'three';
import { mat, glow } from '../../gfx/materials';
import { Builder } from '../../gfx/builder';
import { halo } from '../../gfx/fx';
import * as N from '../../kit/int';
import { A } from '../../core/audio';
import { PI, TAU, V } from '../../core/util';
import { type Town, brass, cloth, iron, matt, paint_, wood } from './common';
import { artMat, flat, pic, sign, uv } from './art';
import { inside } from './lindqvist';
import { sill } from './lamps';
export function church(T: Town) {
  const { w, b, v, deep, y, wp, trim: tr } = T,
    H = 4.7,
    sid = mat('siding'),
    pl = mat('plaster'),
    sc = deep ? '#dfe2d2' : '#f0ead8',
    st = T.stone,
    o = (ops: N.Op[] = [], q: any = {}) => ({ y, in_: pl, ic: wp('#d8d2c0'), out: sid, oc: sc, trim: tr, ops, ...q });
  b.use(mat('stone'), st);
  b.box(0, -1, 31.2, 4.5, y + 0.99, 4.5);
  b.box(0, -1, 40.7, 10.1, y + 0.99, 14.7);
  b.use(mat('plank'), wp('#9a7850'));
  b.box(0, y - 0.02, 31.2, 4.3, 0.02, 4.3);
  b.box(0, y - 0.02, 40.7, 9.9, 0.02, 14.5);
  w.phys.box(0, 31.2, 4.4, 4.4, -1, y);
  w.phys.box(0, 40.7, 10, 14.6, -1, y);
  b.use(mat('stone'), st);
  for (let i = 0; i < 2; i++) b.box(0, -0.2, 28.7 - i * 0.35, 3, y + 0.02 - i * 0.16 + 0.18, 0.7);
  w.phys.ramp(0, 28.3, 3, 1.1, 0, y, PI);
  // tower room
  N.wall(w, -2.2, 29, 2.2, 29, H, o([{ u: 2.2, w: 1.7, k: 'arch', y1: 2.6 }]));
  N.wall(w, -2.2, 33.4, -2.2, 29, H, o([{ u: 2.2, w: 0.7, k: 'win', y0: 1.4, y1: 2.9 }]));
  N.wall(w, 2.2, 29, 2.2, 33.4, H, o([{ u: 2.2, w: 0.7, k: 'win', y0: 1.4, y1: 2.9 }]));
  N.wall(w, -5, 33.4, 5, 33.4, H, o([{ u: 5, w: 1.8, k: 'arch', y1: 2.6 }]));
  N.wall(w, -5, 48, -5, 33.4, H, o([2.4, 5.6, 8.8, 12].map((u) => ({ u, w: 0.95, k: 'win' as const, y0: 1.1, y1: 3.5 }))));
  N.wall(w, 5, 33.4, 5, 48, H, o([2.6, 5.8, 9, 12.2].map((u) => ({ u, w: 0.95, k: 'win' as const, y0: 1.1, y1: 3.5 }))));
  N.wall(w, 5, 48, -5, 48, H, o([{ u: 5, w: 1.6, k: 'win', y0: 1.8, y1: 4.1 }]));
  // plank ceiling in the tower with the rope hole, open belfry above
  b.use(mat('plank'), wp('#8a6a48'));
  for (const [a, c, d, e] of [
    [-2.1, -0.35, 29.1, 33.3],
    [0.35, 2.1, 29.1, 33.3],
    [-0.35, 0.35, 29.1, 30.7],
    [-0.35, 0.35, 31.5, 33.3],
  ])
    b.box((a + c) / 2, y + H, (d + e) / 2, c - a, 0.08, e - d);
  b.use(sid, sc);
  for (const s of [1, -1]) {
    b.box(s * 2.15, y + H, 31.2, 0.16, 5.2, 4.5);
    b.box(0, y + H, 31.2 + s * 2.15, 4.5, 5.2, 0.16);
  }
  b.use(paint_(), tr);
  for (const sx of [1, -1]) for (const sz of [1, -1]) b.box(sx * 2.2, y, 31.2 + sz * 2.2, 0.2, H + 5.1, 0.2);
  b.box(0, y + H - 0.08, 31.2, 4.62, 0.16, 4.62);
  b.box(0, y + H + 5.1, 31.2, 5, 0.2, 5);
  for (const sx of [1, -1]) for (const sz of [1, -1]) b.box(sx * 1.95, y + H + 5.3, 31.2 + sz * 1.95, 0.5, 3.2, 0.5);
  for (let i = 0; i < 6; i++) {
    const h = y + H + 5.4 + i * 0.16;
    b.box(0, h, 29.2, 3.6, 0.04, 0.16);
    b.box(0, h, 33.2, 3.6, 0.04, 0.16);
    b.box(-2.0, h, 31.2, 0.16, 0.04, 3.6);
    b.box(2.0, h, 31.2, 0.16, 0.04, 3.6);
  }
  b.box(0, y + H + 8.5, 31.2, 5, 0.24, 5);
  b.use(mat('shingle'), T.roof);
  b.push()
    .t(0, y + H + 8.7, 31.2)
    .ry(PI / 4);
  b.cyl(0, 0, 0, 3.4, 0.05, 6.4, 4);
  b.pop();
  b.use(brass(), '#c8a85a');
  b.bar(0, y + H + 15, 31.2, 0, y + H + 16.2, 31.2, 0.04, 6);
  b.sphere(0, y + H + 16.2, 31.2, 0.12, 0.12, 0.12, 10, 8);
  w.phys.box(0, 31.2, 4.6, 4.6, y + H, y + H + 9);
  bell(T, H);
  clock(T, H);
  // the nave's roof
  b.use(mat('shingle'), T.roof);
  b.push().t(0, y + H, 40.7);
  b.prism(
    [
      [-5.5, 0],
      [5.5, 0],
      [0, 4.2],
    ],
    -7.4,
    7.4,
  );
  b.pop();
  b.use(mat('plank'), wp('#8a6a48'));
  b.box(0, y + H - 0.02, 40.7, 10, 0.06, 14.6);
  w.phys.box(0, 40.7, 10, 14.6, y + H, y + H + 1);
  for (let i = 0; i < 6; i++) for (const s of [1, -1]) w.phys.box(s * 2.75, 36.2 + i * 1.5, 3.25, 0.5, y, y + 0.9, 0, { nocam: true });
  w.phys.box(0, 46.6, 7, 2.4, 0, y + 0.22);
  inside(T, 0, 40, 26, () => nave(T));
  if (deep) {
    for (const x of [-1, 1]) for (const z of v === 'hour' ? [36, 42.4] : [36, 39.2, 42.4, 45.6]) sill(T, x * 4.84, y + 1.11, z + (x > 0 ? 0 : 0));
    const c = v === 'hour' ? ['#f4e8c4', '#e8deba'] : ['#8ee0ce', '#74ccba'];
    w.light(0, y + 2.6, 31.2, c[0], 9, 7);
    w.light(0, y + 3, 39, c[1], 10, 10);
  } else if (v === 'bell') {
    w.light(-1.5, y + 1.3, 32.2, '#ffb070', 7, 7, { fl: 'fire' });
    b.use(mat(null, { rough: 0.4, metal: 0.6 }), '#3a3a34');
    b.box(-1.7, y, 32.4, 0.4, 0.7, 0.4);
    const lb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), glow('#ffb060', 7));
    lb.position.set(-1.7, y + 0.86, 32.4);
    w.scene.add(lb);
    const h = halo('#ffb060', 0.9, 0.7);
    h.position.copy(lb.position);
    w.scene.add(h);
  }
  // beside the door: who is buried on the hill now, and when the last service was
  b.push()
    .t(-3.6, w.phys.height(-3.6, 28.2), 28.2)
    .ry(PI + 0.18);
  b.use(wood(), wp('#e4dcc4'));
  for (const s of [1, -1]) b.box(s * 0.62, 0, 0, 0.07, 1.55, 0.07);
  b.pop();
  w.mark('tower', 0, 30.3, 0, y)
    .mark('rope', 0, 30.62, 0, y)
    .mark('ropeside', 1.1, 31.3, -PI / 2, y)
    .mark('ropeback', 0, 31.75, PI, y)
    .mark('churchdoor', 0, 27.4, 0, 0)
    .mark('nave', 0, 34.6, 0, y)
    .mark('pew', 0, 38.4, 0, y)
    .mark('altar', 0, 45.1, PI, y);
}
function bell(T: Town, H: number) {
  const { w, y, deep } = T,
    g = new THREE.Group();
  g.position.set(0, y + H + 8.0, 31.2);
  const bb = new Builder();
  bb.use(mat(null, { rough: 0.35, metal: 0.85, env: 1.2 }), deep ? '#9a9a6a' : '#b08a4a');
  bb.lathe(
    0,
    -1.62,
    0,
    [
      [0.78, 0],
      [0.74, 0.06],
      [0.6, 0.22],
      [0.5, 0.55],
      [0.45, 0.95],
      [0.36, 1.2],
      [0.14, 1.32],
      [0.001, 1.34],
    ],
    32,
  );
  bb.use(mat('wood'), '#5a4028');
  bb.box(0, -0.3, 0, 1.6, 0.24, 0.24);
  bb.use(mat('metal'), '#3a3a36');
  bb.bar(0, -0.5, 0, 0, -1.6, 0, 0.03, 6);
  bb.sphere(0, -1.62, 0, 0.12, 0.14, 0.12, 10, 8);
  bb.build(g);
  g.traverse((m: any) => (m.castShadow = true));
  w.scene.add(g);
  w.obj.bell = g;
  w.obj.bellA = 0;
  w.obj.bellV = 0;
  w.obj.bellDrive = false;
  const rp = new THREE.Group();
  rp.position.set(0, 0, 31.1);
  const rb = new Builder(),
    rc = deep ? '#b8b08a' : '#c8b48a';
  rb.use(mat(null, { rough: 1, key: 'rope' }), rc);
  rb.cyl(0, y + 0.75, 0, 0.022, 0.018, H + 6, 8, { cap: false });
  rb.sphere(0, y + 0.74, 0, 0.045, 0.06, 0.045, 10, 8);
  rb.use(mat('fabric'), deep ? '#a04438' : '#a83a2c');
  rb.cyl(0, y + 1.1, 0, 0.032, 0.032, 0.5, 10);
  rb.build(rp);
  w.scene.add(rp);
  w.obj.rope = rp;
  w.obj.ropeP = V(0, y + 1.35, 31.1);
  w.ups.push((dt) => {
    if (!w.obj.bellDrive) {
      w.obj.bellV += (-7.5 * Math.sin(w.obj.bellA) - 0.22 * w.obj.bellV) * dt;
      w.obj.bellA += w.obj.bellV * dt;
    }
    g.rotation.x = w.obj.bellA;
    rp.position.y = -0.34 * Math.max(0, -w.obj.bellA) * 1.6 + 0.3 * Math.max(0, w.obj.bellA);
  });
}
export interface Clock {
  /** hours and minutes, at once */
  set(h: number, m: number): void;
  /** how fast it goes: 1 is a real clock, 60 a minute a second, 0 stands still, below 0 goes back */
  rate: number;
  /** minutes since midnight */
  at: number;
  /** called when the hour hand passes a whole hour */
  onHour: ((h: number) => void) | null;
}
/** On the north face of the tower, over the street. It says the time it was. */
function clock(T: Town, H: number) {
  const { w, b, v, y } = T,
    cy = y + H + 3.35,
    z = 28.955,
    R = 1.05;
  b.push().t(0, cy, z).ry(PI);
  b.use(wood(), T.wp('#4a3a2a'));
  b.push().rx(PI / 2);
  b.cyl(0, -0.02, 0, R + 0.1, R + 0.06, 0.09, 32);
  b.pop();
  const u = uv('dial'),
    ux = (u[0] + u[2]) / 2,
    uy = (u[1] + u[3]) / 2,
    ur = ((u[2] - u[0]) / 2) * 0.985,
    vr = ((u[3] - u[1]) / 2) * 0.985;
  b.use(artMat());
  const c0 = b.v(0, 0, 0.075, 0, 0, 1, ux, uy),
    ring: number[] = [];
  for (let i = 0; i <= 32; i++) {
    const a = (i / 32) * TAU;
    ring.push(b.v(Math.sin(a) * R, Math.cos(a) * R, 0.075, 0, 0, 1, ux + Math.sin(a) * ur, uy + Math.cos(a) * vr));
  }
  for (let i = 0; i < 32; i++) b.tri(c0, ring[i + 1], ring[i]);
  b.use(brass(), '#a88a4a');
  b.sphere(0, 0, 0.12, 0.05, 0.05, 0.03, 10, 6);
  b.pop();
  const hand = (L: number, W: number, dz: number) => {
      const g = new THREE.Group(),
        q = new Builder();
      q.use(matt(), '#1c1712');
      q.prism(
        [
          [-W * 0.5, -L * 0.16],
          [W * 0.5, -L * 0.16],
          [W, L * 0.62],
          [0, L],
          [-W, L * 0.62],
        ],
        0,
        0.016,
      );
      q.build(g);
      g.position.set(0, cy, z - 0.088 - dz);
      g.rotation.y = PI;
      w.scene.add(g);
      return g;
    },
    hh = hand(0.55, 0.055, 0),
    mh = hand(0.86, 0.036, 0.022),
    C: Clock = {
      at: v === 'bell' ? 17 * 60 + 10 : v === 'flood' ? 23 * 60 + 38 : v === 'deep' ? 23 * 60 + 45 : 90,
      rate: v === 'bell' ? 20 : v === 'flood' ? 1 : v === 'hour' ? 9 : 0,
      onHour: null,
      set(h, m) {
        C.at = h * 60 + m;
      },
    };
  let back = 0;
  w.obj.clock = C;
  w.ups.push((dt, t) => {
    const was = Math.floor(C.at / 60);
    if (back > 0) {
      // the hour that happens twice: at two the hands run back to one
      back -= dt;
      C.at = Math.max(60, C.at - dt * 44);
      if (C.at <= 60) back = 0;
    } else C.at += (dt * C.rate) / 60;
    if (v === 'hour' && C.rate > 0 && was === 1 && C.at >= 120) back = 3;
    if (v === 'bell' && C.at > 17 * 60 + 52) C.at = 17 * 60 + 52;
    if (Math.floor(C.at / 60) !== was) C.onHour?.(Math.floor(C.at / 60));
    // stopped is not the same as still: the minute hand trembles, as if it would like to
    const tr = C.rate === 0 ? 0.006 * Math.max(0, Math.sin(t * 6.2)) * (Math.sin(t * 0.7) > 0 ? 1 : 0.2) : 0;
    mh.rotation.z = -(((C.at % 60) / 60) * TAU + tr);
    hh.rotation.z = -(((C.at / 60) % 12) / 12) * TAU;
  });
}
function nave(T: Town) {
  const { w, b, y, wp, deep, v } = T;
  for (let i = 0; i < 6; i++)
    for (const s of [1, -1]) {
      const z = 36.2 + i * 1.5;
      b.use(mat('wood'), wp('#8a5a34'));
      b.box(s * 2.75, y + 0.42, z, 3.2, 0.05, 0.4);
      b.box(s * 2.75, y, z - 0.2, 3.2, 0.95, 0.05);
      b.box(s * 2.75, y + 0.95, z - 0.2, 3.26, 0.05, 0.1);
      b.box(s * 1.17, y, z - 0.02, 0.06, 0.8, 0.5);
      b.box(s * 4.33, y, z - 0.02, 0.06, 0.8, 0.5);
    }
  b.use(mat('plank'), wp('#8a6a48'));
  b.box(0, y, 46.6, 7, 0.22, 2.4);
  N.table(w, [0, y + 0.22, 46.6, 0], 2, 0.8, 0.95, wp('#8a5a34'));
  for (let i = 0; i < 6; i++) flat(b, 'runner', 0, y + 0.004, 34.6 + i * 1.9, 1.02, 1.9, 0);
  b.push()
    .t(4.9, y + 2.3, 44.05)
    .ry(-PI / 2);
  sign(b, 'hymns', 0, 0, 0.012, 0.44, 0.66);
  b.pop();
  // the book they all signed on the last Sunday, and two candlesticks too heavy to steal
  b.push().t(0, y + 1.17, 46.6);
  b.use(matt(), '#5a2f28');
  b.box(0, 0, 0, 0.52, 0.03, 0.36);
  b.pop();
  flat(b, 'book', 0, y + 1.204, 46.6, 0.5, 0.35, PI);
  b.use(brass(), '#c8a45a');
  for (const s of [1, -1]) {
    b.lathe(
      s * 0.72,
      y + 1.17,
      46.6,
      [
        [0.075, 0],
        [0.07, 0.02],
        [0.016, 0.05],
        [0.014, 0.24],
        [0.04, 0.27],
        [0.03, 0.28],
      ],
      10,
    );
    b.use(matt(), '#efe8d2');
    b.cyl(s * 0.72, y + 1.44, 46.6, 0.016, 0.016, 0.16, 8);
    b.use(brass(), '#c8a45a');
  }
  if (deep) {
    // hymn books: one on every seat, squared to the edge, thirty-six of them
    b.use(matt(), wp('#7a3a34'));
    for (let i = 0; i < 6; i++) for (const s of [1, -1]) for (const x of [1.7, 2.75, 3.8]) b.box(s * x, y + 0.47, 36.24 + i * 1.5, 0.13, 0.028, 0.18);
    // the harmonium, and the chair for whoever plays
    b.push()
      .t(-3.9, y, 45.0)
      .ry(PI / 2 + 0.35);
    b.use(wood(), wp('#6a3e26'));
    b.box(0, 0, 0, 1.1, 0.92, 0.46);
    b.box(0, 0.92, -0.12, 1.1, 0.3, 0.2);
    b.use(matt(), '#efe6d0');
    b.box(0, 0.925, 0.12, 0.92, 0.014, 0.16);
    pic(b, 'sheetmusic', 0, 1.3, -0.02, 0.28, 0.23);
    b.solid(0, 0, 0, 1.1, 1.1, 0.5, { nocam: true });
    b.pop();
  } else if (v === 'bell') {
    b.use(cloth(), '#7a5a44');
    b.box(-3.2, y, 34.6, 0.5, 0.5, 0.4, { r: 0.1 });
  }
  b.use(iron(), '#888');
}
