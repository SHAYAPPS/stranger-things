// Somebody else's house. The Lindqvists left on a Tuesday and took the mailbox and the dog.
// The lake has put everything back, and it has been keeping the beds made for thirty-five years.
import * as THREE from 'three';
import { mat, glow } from '../../gfx/materials';
import { Builder } from '../../gfx/builder';
import { halo } from '../../gfx/fx';
import * as X from '../../kit/ext';
import * as N from '../../kit/int';
import { E } from '../../core/engine';
import { lerp, PI, rng, TAU, V } from '../../core/util';
import { type Town, brass, cloth, iron, matt, paint_, shiny, wood } from './common';
import { flat, pic, sign } from './art';
import { thing } from './carts';
import { cageStand, fringe, hung, hutch, kettle, kitchenTable, lawyer, marble, place, radio, ragRug, range, settee, sink, wallClock } from './home51';
import { lindAdrift } from './drowned';
import { coat } from './ringing';
/** the upstairs floor, the height of its rooms, and where the stairs go through */
export const UP = 3.17;
const RH = 2.6,
  HOLE = { x0: -16.6, x1: -12.95, z0: -28.05, z1: -27.05 };
export interface Chair {
  /** the middle of the seat, on the floor */
  p: THREE.Vector3;
  yaw: number;
  what: string;
}
/** draw what f builds only when somebody is within r metres */
export function inside(T: Town, x: number, z: number, r: number, f: (b: Builder) => void) {
  const { w } = T,
    k = w.b;
  return w.room(x, z, r, (b) => {
    w.b = T.b = b;
    try {
      f(b);
    } finally {
      w.b = T.b = k;
    }
  });
}
export function lindqvist(T: Town) {
  const { w, b, v, deep, y, H, wp, trim: tr } = T,
    kept = deep,
    fl = mat('floral'),
    st = mat('stripes'),
    sid = mat('siding'),
    pk = mat('plank'),
    pl = mat('damp', { bump: 0.3 }),
    sc = wp('#d0c8aa'),
    roof = T.roof,
    cur = kept ? '#c8a078' : undefined;
  const win = (u: number, ww = 1.15, c = cur): N.Op => ({ u, w: ww, k: 'win', y0: 0.86, y1: 2.12, cur: c });
  const up = (u: number, ww = 1.1, y0 = 0.62, y1 = 2.0, c = cur): N.Op => ({ u, w: ww, k: 'win', y0, y1, cur: c });
  const o = (a: THREE.Material, ac: string, ops: N.Op[] = []) => ({ y, in_: a, ic: wp(ac), out: sid, oc: sc, trim: tr, ops });
  const o2 = (a: THREE.Material, ac: string, ops: N.Op[] = []) => ({ y: UP, in_: a, ic: wp(ac), out: sid, oc: sc, trim: tr, ops });
  b.use(mat('stone'), T.stone);
  b.box(-13, -1, -26, 9.1, y + 0.99, 9.1);
  b.use(pk, wp('#a8845c'));
  b.box(-13, y - 0.02, -26, 8.9, 0.02, 8.9);
  w.phys.box(-13, -26, 9, 9, -1, y);
  // downstairs
  N.wall(w, -8.5, -30.5, -8.5, -21.5, H, o(fl, '#e0d4b4', [win(1.8), { u: 4.5, w: 0.96, k: 'door' }, win(7.2)]));
  N.wall(w, -17.5, -21.5, -17.5, -30.5, H, o(fl, '#e0d4b4', [win(2.2), { u: 4.5, w: 0.9, k: 'door' }]));
  N.wall(w, -17.5, -30.5, -8.5, -30.5, H, o(fl, '#e0d4b4', [win(3), win(6.6)]));
  N.wall(w, -8.5, -21.5, -17.5, -21.5, H, o(st, '#d8c89c', [win(2.6), win(6.2)]));
  N.wall(w, -17.5, -27, -8.5, -27, H, {
    y,
    in_: st,
    ic: wp('#d0c090'),
    out: fl,
    oc: wp('#e0d4b4'),
    trim: tr,
    ops: [{ u: 5.8, w: 1.5, k: 'arch', y1: 2.15 }],
  });
  N.wall(w, -8.5, -25, -17.5, -25, H, {
    y,
    in_: st,
    ic: wp('#d0c090'),
    out: st,
    oc: wp('#d8c89c'),
    trim: tr,
    ops: [{ u: 4.2, w: 1.3, k: 'arch', y1: 2.15 }],
  });
  // the floor between, with a hole in it for the stairs
  for (const [x0, x1, z0, z1] of [
    [-17.5, HOLE.x0, HOLE.z0, HOLE.z1],
    [HOLE.x1, -8.5, HOLE.z0, HOLE.z1],
    [-17.5, -8.5, -30.5, HOLE.z0],
    [-17.5, -8.5, HOLE.z1, -21.5],
  ]) {
    const cx = (x0 + x1) / 2,
      cz = (z0 + z1) / 2;
    b.use(pl, wp('#dcd6c4'));
    b.box(cx, y + H, cz, x1 - x0, 0.06, z1 - z0);
    b.use(pk, wp('#a07c56'));
    b.box(cx, y + H + 0.06, cz, x1 - x0, UP - y - H - 0.06, z1 - z0);
    w.phys.box(cx, cz, x1 - x0, z1 - z0, y + H, UP);
  }
  stairs(T);
  // upstairs: each room has its own paper
  const lp = '#d8d0ae',
    kp = '#b4c8c4',
    bp = '#dfe4d6';
  N.wall(w, -8.5, -30.5, -8.5, -27, RH, o2(st, kp, [up(2.1)]));
  N.wall(w, -8.5, -27, -8.5, -25, RH, o2(fl, lp, [up(1, 1.5, 0.5, 2.05, undefined)]));
  N.wall(w, -8.5, -25, -8.5, -21.5, RH, o2(fl, lp, [up(1.4)]));
  N.wall(w, -17.5, -30.5, -12.9, -30.5, RH, o2(pl, bp, [up(1.9, 0.8, 1.0, 2.0, undefined)]));
  N.wall(w, -12.9, -30.5, -8.5, -30.5, RH, o2(st, kp, [up(1.7, 0.9)]));
  N.wall(w, -17.5, -21.5, -17.5, -25, RH, o2(fl, lp));
  N.wall(w, -17.5, -25, -17.5, -28.1, RH, o2(fl, lp, [up(1.0, 0.9)]));
  N.wall(w, -17.5, -28.1, -17.5, -30.5, RH, o2(pl, bp));
  N.wall(w, -8.5, -21.5, -17.5, -21.5, RH, o2(fl, lp, [up(2.6), up(6.2)]));
  const part = (x0: number, z0: number, x1: number, z1: number, a: THREE.Material, ac: string, c: THREE.Material, cc: string, ops: N.Op[] = []) =>
    N.wall(w, x0, z0, x1, z1, RH, { y: UP, in_: a, ic: wp(ac), out: c, oc: wp(cc), trim: tr, ops });
  part(-12.9, -27, -8.5, -27, fl, lp, st, kp, [{ u: 0.9, w: 0.86, k: 'door' }]);
  part(-12.9, -30.5, -12.9, -28.1, pl, bp, st, kp);
  part(-12.9, -28.1, -12.9, -27, fl, lp, st, kp);
  part(-17.5, -28.1, -12.9, -28.1, fl, lp, pl, bp, [{ u: 0.5, w: 0.76, k: 'door' }]);
  part(-8.5, -25, -17.5, -25, fl, lp, fl, lp, [{ u: 5.1, w: 0.88, k: 'door' }]);
  b.use(pl, wp('#dcd6c4'));
  b.box(-13, UP + RH, -26, 9, 0.08, 9);
  w.phys.box(-13, -26, 9, 9, UP + RH, UP + RH + 0.3);
  outside(T, sc, roof);
  // the porch
  b.use(pk, wp('#8f8676'));
  b.box(-7.4, y - 0.1, -26, 2.1, 0.09, 9);
  w.phys.box(-7.4, -26, 2.1, 9, -1, y - 0.01);
  w.phys.ramp(-5.85, -26, 1.6, 1.0, 0, y - 0.01, PI / 2);
  b.use(pk, wp('#8a8070'));
  for (let i = 0; i < 2; i++) b.box(-6.2 + i * 0.32, y - 0.2 - i * 0.13, -26, 0.34, 0.05, 1.7);
  b.use(paint_(), tr);
  for (const z of [-30.3, -27.4, -24.6, -21.7]) {
    b.box(-6.45, y, z, 0.13, 2.45, 0.13);
    b.box(-6.45, y + 2.3, z, 0.22, 0.08, 0.22);
  }
  for (const [a, c] of [
    [-30.3, -27.4],
    [-24.6, -21.7],
  ]) {
    b.box(-6.45, y + 0.8, (a + c) / 2, 0.08, 0.06, c - a);
    for (let z = a + 0.2; z < c; z += 0.18) b.box(-6.45, y + 0.06, z, 0.035, 0.75, 0.035);
    w.phys.box(-6.45, (a + c) / 2, 0.12, c - a, -1, y + 0.9, 0, { nocam: true });
  }
  b.box(-7.4, y + 2.45, -26, 2.3, 0.15, 9.2);
  b.box(-6.3, y - 0.36, -26, 0.05, 0.26, 9);
  b.use(mat('shingle'), roof);
  b.push()
    .t(-7.35, y + 2.82, -26)
    .ry(PI / 2)
    .rx(0.2);
  b.box(0, -0.05, 0, 9.5, 0.09, 2.6);
  b.pop();
  w.obj.lindD = new N.Door(w, -8.5, y, -26, PI / 2, { w: 0.94, col: wp('#5a3a2c'), dir: 1 });
  w.obj.lindD.g.rotation.y = -PI / 2;
  if (v === 'deep') w.obj.lindD.snap(0.5);
  w.obj.back = new N.Door(w, -17.5, y, -26, -PI / 2, { w: 0.86, col: wp('#6a7a68'), dir: 1 }).snap(2.4);
  {
    const lx = -8.28,
      ly = y + 1.95,
      lz = -25.2;
    b.use(mat(null, { rough: 0.35, side: THREE.DoubleSide, key: 'enamel' }), '#2f4a48');
    b.lathe(
      lx + 0.06,
      ly + 0.08,
      lz,
      [
        [0.12, -0.01],
        [0.105, 0.03],
        [0.04, 0.1],
        [0.02, 0.13],
      ],
      16,
    );
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 9), glow('#ffc070', 9));
    bulb.position.set(lx + 0.06, ly + 0.03, lz);
    w.scene.add(bulb);
    const h = halo('#ffb260', 1.8, 0.8);
    h.position.copy(bulb.position);
    w.scene.add(h);
    const l = w.light(lx + 0.4, ly - 0.05, lz, '#ffb060', 26, 12, { mesh: bulb, halo: h, tag: 'lind', pri: 2 });
    l.on = false;
    w.obj.lind = l;
    w.obj.lindP = bulb.position.clone();
  }
  phone(T);
  if (v !== 'bell') inside(T, -13, -26, 19, () => downstairs(T));
  if (kept) {
    inside(T, -13, -26, 17, () => upstairs(T));
    yard(T);
  } else bare(T);
  if (deep) {
    // what the light does in here depends on the floor you are on, so that nothing shines through the boards
    const L0 =
        v === 'deep'
          ? [
              w.light(-12.6, y + 1.7, -23, '#6cc8b6', 7, 7),
              w.light(-13.6, y + 1.8, -28.8, '#6cc8b6', 7, 7),
              w.light(-12, y + 1.9, -26, '#86d4c2', 5, 5),
            ]
          : [
              w.light(-12.6, y + 1.7, -23, '#d8dcc0', 6, 7),
              w.light(-13.6, y + 1.8, -28.8, '#d8dcc0', 6, 7),
              w.light(-12, y + 1.9, -26, '#e8e4c4', 5, 5),
            ],
      c = v === 'deep' ? '#9ce4d2' : '#f0ead0',
      L1 = [
        w.light(-9.3, UP + 1.6, -26, c, 7, 6),
        w.light(-10.5, UP + 1.9, -28.9, c, 6, 5.5),
        w.light(-15, UP + 1.9, -29.3, c, 6, 5),
        w.light(-14.8, UP + 2.0, -26.2, c, 4, 5),
      ];
    w.ups.push(() => {
      if (E.world !== w) return;
      const h = E.cine ? E.cam.position.y : (E.player?.pos.y ?? 0);
      for (const l of L0) l.on = h < 2.7;
      for (const l of L1) l.on = h > 1.7;
    });
  }
  w.hide(-16.6, -30.0, 0, true);
  w.hide(-15.9, -22.8, PI / 2, true);
  w.zone('downstairs', [-17.5, -30.5, -8.5, -21.5], { y0: -1, y1: UP - 0.25, surf: 'wood', exposure: 1.12 });
  w.zone('upstairs', [-17.5, -30.5, -8.5, -21.5], { y0: UP - 0.25, y1: 6.4, surf: 'wood', exposure: 1.12 });
  w.mark('lindporch', -7.3, -26, -PI / 2, y)
    .mark('lindhall', -10.0, -26, -PI / 2, y)
    .mark('phone', -13.5, -26.1, PI, y)
    .mark('parlour', -12.4, -27.9, PI, y)
    .mark('lindkit', -13.4, -24.2, 0, y)
    .mark('lindback', -16.7, -26, -PI / 2, y)
    .mark('lindout', -18.8, -26, -PI / 2)
    .mark('stairfoot', -12.4, -27.55, -PI / 2, y)
    .mark('stairtop', -17, -27.5, 0, UP)
    .mark('landing', -14.6, -26, PI / 2, UP)
    .mark('window', -9.05, -26.0, PI / 2, UP)
    .mark('kids', -11.9, -28, PI / 2, UP)
    .mark('kidswindow', -9.1, -28.4, PI / 2, UP)
    .mark('bath', -16.2, -28.9, PI / 2, UP)
    .mark('mirror', -13.9, -28.75, PI / 2, UP)
    .mark('locked', -13.6, -25.5, 0, UP);
  w.phys.ramp(-18.0, -26, 1.2, 0.9, 0, y, PI / 2);
}
/** fourteen steps up along the parlour wall, a rail, a cupboard underneath */
function stairs(T: Town) {
  const { w, b, y, wp, trim } = T,
    n = 14,
    L = HOLE.x1 - HOLE.x0,
    run = L / n,
    rise = (UP - y) / n,
    zc = (HOLE.z0 + HOLE.z1) / 2,
    W = 0.94;
  for (let i = 0; i < n; i++) {
    const x = HOLE.x1 - (i + 0.5) * run,
      h = y + (i + 1) * rise;
    b.use(mat('plank'), wp('#94704c'));
    if (i < n - 1) b.box(x - 0.012, h - 0.035, zc, run + 0.035, 0.035, W);
    b.use(paint_(), trim);
    b.box(HOLE.x1 - i * run - 0.01, h - rise, zc, 0.02, rise - 0.03, W);
  }
  // the runner, worn in the middle
  b.use(cloth(), wp('#8a3a34'));
  for (let i = 0; i < n - 1; i++) {
    const x = HOLE.x1 - (i + 0.5) * run,
      h = y + (i + 1) * rise;
    b.box(x - 0.012, h, zc, run + 0.03, 0.008, 0.54);
    b.box(HOLE.x1 - i * run + 0.004, h - rise, zc, 0.008, rise, 0.54);
  }
  // closed side towards the parlour, with a door for brooms
  b.push().t(0, 0, HOLE.z0);
  b.use(mat('board'), wp('#e0d8bc'));
  b.prism(
    [
      [HOLE.x0 - 0.86, y],
      [HOLE.x1 + 0.03, y],
      [HOLE.x1 + 0.03, y + rise * 0.9],
      [HOLE.x0, UP - 0.12],
      [HOLE.x0 - 0.86, UP - 0.12],
    ],
    -0.05,
    0,
  );
  b.use(paint_(), trim);
  b.bar(HOLE.x1 + 0.04, y + rise + 0.02, -0.03, HOLE.x0, UP + 0.02, -0.03, 0.035, 5);
  b.use(wood(), wp('#7a5434'));
  b.box(-16.2, y + 0.02, -0.065, 0.66, 1.6, 0.03);
  b.use(brass(), '#c8a45a');
  b.sphere(-15.95, y + 0.85, -0.1, 0.025, 0.025, 0.025, 8, 6);
  // rail and sticks
  b.use(paint_(), trim);
  for (let i = 0; i < n - 3; i++) {
    const x = HOLE.x1 - (i + 0.5) * run,
      h = y + (i + 1) * rise;
    b.box(x, h, -0.02, 0.03, 0.82, 0.03);
  }
  b.use(wood(), wp('#7a4c2c'));
  const e = n - 3;
  b.bar(HOLE.x1 + 0.06, y + rise * 0.5 + 0.88, -0.02, HOLE.x1 - e * run, y + (e + 0.4) * rise + 0.84, -0.02, 0.03, 7);
  b.box(HOLE.x1 + 0.08, y, -0.02, 0.11, 1.12, 0.11);
  b.sphere(HOLE.x1 + 0.08, y + 1.18, -0.02, 0.075, 0.075, 0.075, 12, 8);
  b.pop();
  w.phys.ramp((HOLE.x0 + HOLE.x1) / 2, zc, W, L, y, UP, -PI / 2);
  for (let i = 0; i < 9; i++) {
    const x1 = HOLE.x1 - (L * i) / 9,
      x0 = HOLE.x1 - (L * (i + 1)) / 9,
      t = y + ((UP - y) * i) / 9;
    if (t - y > 0.3) w.phys.box((x0 + x1) / 2, zc, x1 - x0, W, y, t - 0.05, 0, { nocam: false });
    w.phys.box((x0 + x1) / 2, HOLE.z0 - 0.03, x1 - x0, 0.06, y, Math.min(t + 1.15, UP), 0, { nocam: true });
  }
  w.phys.box(HOLE.x0 - 0.43, zc, 0.86, 1, y, y + 2.6);
  // the balustrade on the landing, and one post you can hold on to
  b.use(paint_(), trim);
  for (let x = HOLE.x0 + 0.14; x < HOLE.x1 - 0.05; x += 0.15) b.box(x, UP, HOLE.z1 + 0.03, 0.032, 0.86, 0.032);
  b.box((HOLE.x0 + HOLE.x1) / 2, UP - 0.13, HOLE.z1 + 0.012, L, 0.14, 0.03);
  b.box((HOLE.x0 + HOLE.x1) / 2, UP - 0.13, HOLE.z0 - 0.0, L, 0.14, 0.03);
  b.use(wood(), wp('#7a4c2c'));
  b.box((HOLE.x0 + HOLE.x1) / 2, UP + 0.86, HOLE.z1 + 0.03, L, 0.05, 0.075, { r: 0.015 });
  b.box(HOLE.x0 + 0.03, UP, HOLE.z1 + 0.03, 0.1, 1.05, 0.1);
  b.sphere(HOLE.x0 + 0.03, UP + 1.1, HOLE.z1 + 0.03, 0.07, 0.07, 0.07, 12, 8);
  w.phys.box((HOLE.x0 + HOLE.x1) / 2, HOLE.z1 + 0.03, L, 0.08, UP, UP + 0.95, 0, { nocam: true });
}
function outside(T: Town, sc: string, roof: string) {
  const { b, w, y, H, trim: tr } = T,
    sid = mat('siding');
  b.use(paint_(), tr);
  for (const [h, t, k] of [
    [y + H - 0.02, 0.18, 9.18],
    [UP + RH - 0.05, 0.2, 9.2],
  ]) {
    for (const s of [1, -1]) {
      b.box(-13, h, -26 + s * 4.53, k, t, 0.08);
      b.box(-13 + s * 4.53, h, -26, 0.08, t, k);
    }
  }
  for (const sx of [1, -1]) for (const sz of [1, -1]) b.box(-13 + sx * 4.53, y, -26 + sz * 4.53, 0.16, UP + RH - y, 0.16);
  const base = UP + RH + 0.08,
    rise = 3.1,
    an = Math.atan2(rise, 4.55),
    sl = Math.hypot(rise, 4.55) + 0.62;
  b.push()
    .t(-13, base, -26)
    .ry(PI / 2);
  b.use(sid, sc);
  b.prism(
    [
      [-4.55, 0],
      [4.55, 0],
      [0, rise],
    ],
    -4.5,
    4.5,
  );
  b.use(mat('shingle'), roof);
  for (const s of [1, -1]) {
    b.push()
      .t(s * (4.55 / 2 + 0.25), rise / 2 - 0.13, 0)
      .rz(-s * an);
    b.box(0, 0, 0, sl, 0.1, 10.1);
    b.pop();
  }
  b.use(paint_(), tr);
  for (const e of [1, -1])
    for (const s of [1, -1]) {
      b.push()
        .t(s * (4.55 / 2 + 0.25), rise / 2 - 0.2, e * 5.06)
        .rz(-s * an);
      b.box(0, -0.06, 0, sl, 0.18, 0.05);
      b.pop();
    }
  // the attic window, over the street
  b.push().t(0, 0.75, 4.53);
  X.window_(b, null, 0, 0, 0, 0.72, 0.86, { trim: tr, dark: '#0a1012' });
  b.pop();
  b.pop();
  b.use(mat('brick'), T.wp('#d8b8a0'));
  b.box(-15.2, base - 0.1, -28.4, 0.8, 3.6, 0.7);
  b.use(mat('concrete'), '#b8b4a8');
  b.box(-15.2, base + 3.5, -28.4, 0.94, 0.1, 0.84);
}
/** the crank telephone in the hall. It was the only one on the street, so everybody knows this wall */
function phone(T: Town) {
  const { w, b, y, wp } = T;
  b.push().t(-13.6, y + 1.2, -26.9);
  b.use(mat('wood', { rough: 0.5 }), wp('#8a5a30'));
  b.box(0, 0, 0.07, 0.24, 0.52, 0.14, { r: 0.012 });
  b.prism(
    [
      [-0.13, 0],
      [0.13, 0],
      [0.13, 0.03],
      [-0.13, 0.03],
    ],
    0.02,
    0.24,
  );
  b.use(brass(), '#c8a85a');
  for (const s of [1, -1]) b.sphere(s * 0.055, 0.47, 0.155, 0.036, 0.036, 0.022, 12, 8);
  b.use(mat(null, { rough: 0.5, key: 'iblack' }), '#1a1a18');
  b.push()
    .t(0, 0.27, 0.14)
    .rx(PI / 2 + 0.2);
  b.cyl(0, 0, 0, 0.018, 0.018, 0.1, 10);
  b.cyl(0, 0.1, 0, 0.022, 0.045, 0.05, 16);
  b.pop();
  b.cyl(-0.16, 0.2, 0.08, 0.034, 0.02, 0.14, 12);
  b.use(brass(), '#a8a49a');
  b.bar(0.12, 0.2, 0.08, 0.19, 0.2, 0.08, 0.008, 6);
  b.pop();
  w.obj.phone = V(-13.6, y + 1.42, -26.7);
  const c = new THREE.Group();
  c.position.set(-13.41, y + 1.4, -26.82);
  const cb = new Builder();
  cb.use(brass(), '#a8a49a');
  cb.bar(0, 0, 0, 0, 0.09, 0, 0.008, 6);
  cb.use(mat('wood'), '#5a3a20');
  cb.bar(0, 0.09, 0, 0.05, 0.09, 0, 0.014, 8);
  cb.build(c);
  w.scene.add(c);
  w.obj.crank = c;
}
/** an empty house: paler paper where the pictures were, a nail, a broom that was not worth taking */
function bare(T: Town) {
  const { b, y } = T;
  b.use(matt(), '#e8dcc0');
  for (const [x, z, a, s] of [
    [-11.0, -26.91, 0, 0.5],
    [-14.6, -30.41, 0, 0.9],
    [-10.4, -30.41, 0, 0.6],
  ]) {
    b.push()
      .t(x, y + 1.3, z)
      .ry(a);
    b.box(0, 0, 0, s, s * 0.8, 0.004);
    b.pop();
  }
  b.use(wood(), '#a8845c');
  b.bar(-9.0, y + 0.04, -30.0, -8.75, y + 1.45, -30.25, 0.014, 6);
}
function downstairs(T: Town) {
  const { b, y, wp, deep, v } = T,
    hour = v === 'hour',
    ch = wp('#a8784a');
  settee(b, [-15.34, y, -29.9, 0], 1.9, wp('#7d3f3c'), { frame: wp('#4e2f1c'), lace: v !== 'deep' });
  settee(b, [-10.2, y, -28.4, -PI / 2 - 0.3], 0.98, wp('#4f6a58'), { frame: wp('#4e2f1c'), lace: v !== 'deep' });
  ragRug(b, -12.7, y, -28.55, 2.7, 1.7, 0, 2);
  marble(b, [-12.4, y, -28.9, 0]);
  lawyer(b, [-17.24, y, -28.8, PI / 2], 1.4, 4, wp('#6a4428'));
  radio(b, [-12.7, y, -30.2, 0], wp('#6e4228'));
  fringe(b, [-8.98, y, -29.85, 0.4], wp('#c8885a'), v === 'deep' ? 1 : 0);
  cageStand(b, [-9.1, y, -27.55 + 0.28, PI / 2]);
  // the kitchen
  kitchenTable(b, [-12.6, y, -23.2, 0], 1.5, 0.9, ch, wp('#b8483a'));
  for (const [dx, dz, a, stays] of [
    [0.4, -0.7, 0, 1],
    [-0.4, -0.7, 0, 0],
    [-0.4, 0.7, PI, 0],
    [0.4, 0.7, PI, 0],
  ]) {
    if (v === 'deep' && !stays) continue;
    thing(b, 'chair', -12.6 + dx, y, -23.2 + dz, a, 0, ch);
    b.solid(-12.6 + dx, y, -23.2 + dz, 0.42, 0.9, 0.42, { nocam: true });
  }
  sink(b, [-15.6, y, -21.9, PI], 2.6, wp('#c8c4a8'));
  range(b, [-17.05, y, -23.6, PI / 2], { open: v === 'deep', pipe: T.H - 1.39 });
  kettle(b, -17.12, y + 0.912, -23.42, -0.6);
  hutch(b, [-16.4, y, -25.3, PI], 0.9, wp('#7a5030'));
  wallClock(b, [-8.58, y + 1.5, -22.15, -PI / 2]);
  hung(b, 'family', [-11.0, y + 1.6, -26.92, 0], 0.4, 0.5);
  // the family's coats, by size
  b.use(wood(), wp('#7a5030'));
  b.box(-10.1, y + 1.62, -25.085, 1.5, 0.1, 0.02, { r: 0.005 });
  for (const [x, k, c] of [
    [-10.62, 1, '#4a4a44'],
    [-10.22, 0.92, '#7a4a4a'],
    [-9.86, 0.66, '#3f5a6a'],
    [-9.56, 0.56, '#a85a3c'],
  ] as [number, number, string][]) {
    b.push()
      .t(x, y + 1.67, -25.095)
      .ry(PI);
    b.use(wood(), wp('#7a5030'));
    b.bar(0, 0, 0, 0, 0.02, 0.07, 0.009, 6);
    b.t(0, 0, 0.05).s(k * 0.86, k, k * 0.9);
    coat(b, wp(c), v === 'deep' ? 1 : 0);
    b.pop();
  }
  if (!deep) return;
  if (v === 'deep') lindAdrift(T, b);
  hung(b, 'sampler', [-13.42, y + 1.56, -30.42, 0], 0.32, 0.4);
  hung(b, 'family', [-16.72, y + 1.62, -30.42, 0], 0.26, 0.33);
  hung(b, 'drawA', [-16.24, y + 1.56, -30.42, 0], 0.3, 0.2);
  // the pencil marks beside them: two children, a line a year, until there is no more
  b.use(matt(), '#4a4a58');
  for (let i = 0; i < 9; i++) {
    const h = y + 1.03 + i * 0.056;
    b.box(-15.72, h, -30.417, i % 2 ? 0.12 : 0.17, 0.005, 0.003);
    if (i < 7) b.box(-15.46, h - 0.07, -30.417, i % 2 ? 0.1 : 0.14, 0.005, 0.003);
  }
  if (hour) {
    // supper, thirty-five years late: four plates, and nobody has to sit
    for (const [dx, dz, a] of [
      [0.38, -0.27, PI],
      [-0.38, -0.27, PI],
      [-0.38, 0.27, 0],
      [0.38, 0.27, 0],
    ])
      place(b, -12.6 + dx, y + 0.752, -23.2 + dz, a);
  }
  // a pie nobody has cut, because nobody has said which day it is for
  b.push().t(hour ? -12.6 : -12.45, y + 0.752, hour ? -23.2 : -23.32);
  b.use(shiny(), '#b8bcb0');
  b.lathe(
    0,
    0,
    0,
    [
      [0.001, 0.006],
      [0.12, 0.006],
      [0.165, 0.045],
      [0.175, 0.045],
      [0.13, 0],
      [0.001, 0],
    ].reverse(),
    20,
  );
  b.use(matt(), '#c8904c');
  b.sphere(0, 0.036, 0, 0.158, 0.05, 0.158, 20, 8);
  b.col('#8a5a2c');
  for (let i = 0; i < 5; i++) b.box(Math.sin(i * 1.257) * 0.07, 0.078, Math.cos(i * 1.257) * 0.07, 0.01, 0.006, 0.05);
  b.pop();
  b.push()
    .t(-8.6, y + 1.5, -24.5)
    .ry(-PI / 2);
  pic(b, 'calendar', 0, 0, 0.012, 0.3, 0.375);
  b.pop();
}
/** what was behind the house: a full bowl, a clothes line, a kennel with nobody in it */
function yard(T: Town) {
  const { w, b, wp } = T,
    g = (x: number, z: number) => w.phys.height(x, z);
  b.push().t(-18.45, g(-18.45, -27.35), -27.35);
  b.use(shiny(), '#b84a34');
  b.lathe(
    0,
    0,
    0,
    [
      [0.14, 0],
      [0.12, 0.075],
      [0.1, 0.075],
      [0.09, 0.02],
      [0.001, 0.02],
    ],
    16,
  );
  b.use(matt(), '#7a5434');
  b.sphere(0, 0.055, 0, 0.09, 0.035, 0.09, 12, 6);
  b.pop();
  b.push().t(-19.4, g(-19.4, -29.0), -29.0).ry(1.1);
  b.use(mat('board'), wp('#a8543c'));
  b.box(0, 0, -0.45, 0.9, 0.7, 0.06);
  for (const s of [1, -1]) {
    b.box(s * 0.45, 0, 0, 0.06, 0.7, 0.94);
    b.box(s * 0.31, 0, 0.45, 0.22, 0.7, 0.06);
  }
  b.prism(
    [
      [-0.48, 0.7],
      [0.48, 0.7],
      [0, 1.12],
    ],
    -0.47,
    -0.42,
  );
  b.prism(
    [
      [-0.48, 0.7],
      [0.48, 0.7],
      [0, 1.12],
    ],
    0.42,
    0.47,
  );
  b.use(mat('shingle'), T.roof);
  for (const s of [1, -1]) {
    b.push()
      .t(s * 0.27, 0.92, 0)
      .rz(-s * 0.72);
    b.box(0, 0, 0, 0.76, 0.05, 1.14);
    b.pop();
  }
  b.solid(0, 0, 0, 1, 1.1, 1, { nocam: true });
  b.pop();
  X.laundry(w, -22.6, -23.2, -19.0, -22.9, 3);
  X.laundry(w, -24.4, -29.6, -20.6, -30.2, 8);
  // on the porch: a rocking chair. It was not theirs
  thing(b, 'rocker', -7.35, T.y, -29.1, PI / 2 + 0.15, 0, wp('#8a6040'));
  w.obj.porchChair = V(-7.35, T.y, -29.1);
  flat(b, 'mat', -7.75, T.y + 0.004, -26, 0.95, 0.5, PI / 2);
  b.push()
    .t(-8.4, T.y + 1.62, -27.0)
    .ry(PI / 2);
  sign(b, 'n_lindqvist', 0, 0, 0.012, 0.42, 0.105);
  b.pop();
}
/* ------------------------------------------------------------------ upstairs */
function upstairs(T: Town) {
  const { w, b, wp } = T,
    U = UP,
    chairs: Chair[] = (w.obj.chairs = []),
    // the mark is where one can stand: `f` metres in front of a chair that is too deep to stand in
    seat = (x: number, h: number, z: number, yaw: number, what: string, f = 0) => {
      chairs.push({ p: V(x, h, z), yaw, what });
      w.mark('chair' + chairs.length, x + f * Math.sin(yaw), z + f * Math.cos(yaw), yaw, h);
    };
  const frame = (k: string, x: number, h: number, z: number, yaw: number, W: number, Hh: number, c = '#5a3a22') => {
    b.push().t(x, h, z).ry(yaw);
    b.use(wood(), c);
    b.box(0, -Hh / 2 - 0.03, 0.004, W + 0.06, Hh + 0.06, 0.022);
    pic(b, k, 0, 0, 0.0165, W, Hh);
    b.pop();
  };
  /* the landing */
  for (let i = 0; i < 3; i++) flat(b, 'runner', -15.1 + i * 1.72, U + 0.004, -25.98, 0.92, 1.72, PI / 2);
  // the most comfortable place in Old Marrow: a chair, a cushion, a window, a whole street to look at
  settee(b, [-9.98, U, -26.36, PI / 2 + 0.06], 0.98, wp('#a8563c'), { frame: wp('#4e2f1c'), lace: false });
  b.push()
    .t(-9.98, U, -26.36)
    .ry(PI / 2 + 0.06);
  b.use(mat('stripes'), wp('#d8c08a'));
  b.push().t(0.0, 0.5, -0.1).rx(-0.42);
  b.box(0, 0, 0, 0.44, 0.4, 0.13, { r: 0.06 });
  b.pop();
  b.use(cloth(), wp('#5a7a70'));
  b.surf(
    8,
    10,
    (u, v) => {
      const x = lerp(0.24, 0.62, u),
        k = v * 1.35;
      return [
        x,
        k < 0.36 ? 0.64 + 0.012 * Math.sin(u * 14) - (u > 0.75 ? (u - 0.75) * 0.5 : 0) : 0.64 - (k - 0.36) * 0.42 - (u > 0.75 ? (u - 0.75) * 0.5 : 0),
        0.05 + Math.min(k, 0.4) * 0.92 + 0.02 * Math.sin(u * 9),
      ];
    },
    { us: 1, vs: 1 },
  );
  b.pop();
  seat(-9.98, U, -26.36, PI / 2, 'armchair', 0.55);
  // a footstool, already at the right distance
  b.push().t(-9.2, U, -26.42).ry(0.1);
  b.use(cloth(), wp('#a8563c'));
  b.box(0, 0.2, 0, 0.4, 0.13, 0.42, { r: 0.05 });
  b.use(wood(), wp('#6a4428'));
  for (const sx of [1, -1]) for (const sz of [1, -1]) b.cyl(sx * 0.14, 0, sz * 0.15, 0.016, 0.022, 0.21, 7);
  b.solid(0, 0, 0, 0.4, 0.33, 0.42, { nocam: true });
  b.pop();
  // on the sill: a lamp (no moths), a cup that is still warm, a book open at the same page
  b.use(paint_(), T.trim);
  b.box(-8.66, U + 0.42, -26, 0.26, 0.04, 1.62);
  const lamp = N.lamp(w, [-8.66, U + 0.46, -26.62, 0], 'table', {
    i: 9,
    r: 5.5,
    c: '#ffb464',
    shade: '#e8c88a',
    moths: false,
    tag: 'chairlamp',
    pri: 1.6,
  });
  w.obj.chairLamp = lamp;
  b.push().t(-8.64, U + 0.46, -26.2);
  b.use(shiny(), '#e8e2d0');
  b.lathe(
    0,
    0,
    0,
    [
      [0.001, 0.008],
      [0.07, 0.014],
      [0.075, 0.018],
      [0.05, 0.002],
      [0.001, 0],
    ].reverse(),
    16,
  );
  b.lathe(
    0,
    0.012,
    0,
    [
      [0.03, 0],
      [0.042, 0.06],
      [0.038, 0.06],
      [0.027, 0.008],
    ],
    14,
  );
  b.use(matt(), '#5a3420');
  b.cyl(0, 0.05, 0, 0.036, 0.036, 0.012, 12);
  b.pop();
  flat(b, 'book', -8.66, U + 0.472, -25.72, 0.3, 0.22, PI / 2 + 0.2);
  b.use(matt(), '#7a3a30');
  b.push()
    .t(-8.66, U + 0.46, -25.72)
    .ry(PI / 2 + 0.2);
  b.box(0, 0, 0, 0.32, 0.01, 0.24);
  b.pop();
  // along the wall: pictures of people who are fine, they moved up the hill
  frame('sampler', -11.3, U + 1.52, -25.085, PI, 0.36, 0.45);
  frame('family', -12.2, U + 1.5, -25.085, PI, 0.34, 0.42);
  frame('drawB', -15.0, U + 1.36, -25.085, PI, 0.36, 0.24, '#c8a45a');
  // a hall chair with a hat on it. It is always somebody's
  thing(b, 'chair', -14.75, U, -25.4, PI, 0, wp('#6a4830'));
  b.solid(-14.75, U, -25.4, 0.42, 0.9, 0.42, { nocam: true });
  b.push().t(-14.75, U + 0.48, -25.42);
  b.use(cloth(), '#6a6458');
  b.lathe(
    0,
    0,
    0,
    [
      [0.001, 0.13],
      [0.07, 0.135],
      [0.095, 0.1],
      [0.1, 0.02],
      [0.17, 0.012],
      [0.175, 0.004],
      [0.001, 0],
    ].reverse(),
    20,
  );
  b.use(matt(), '#2a2420');
  b.lathe(
    0,
    0.018,
    0,
    [
      [0.102, 0],
      [0.099, 0.03],
    ],
    20,
  );
  b.pop();
  seat(-14.75, U, -25.4, PI, 'hall chair');
  // the room that is locked. There is a light under the door, until you try it
  const pd = new N.Door(w, -13.6, U, -25, PI, { w: 0.86, col: wp('#8a6444'), dir: 1 });
  w.obj.lockedD = pd;
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.02), glow('#ffb060', 3.2));
  strip.position.set(-13.6, U + 0.012, -25.032);
  strip.rotation.y = PI;
  const sh = halo('#ffa850', 0.9, 0.5);
  sh.position.set(-13.6, U + 0.03, -25.12);
  sh.scale.set(1.3, 0.34, 1);
  w.scene.add(strip, sh);
  const sl = w.light(-13.6, U + 0.16, -25.4, '#ffa850', 1.6, 2.2, { mesh: strip, halo: sh, moths: false, tag: 'underdoor' });
  w.obj.underdoor = sl;
  /* the children's room */
  const bedAt = (x: number, q: string, name: string) => {
    N.bed(w, [x, U, -29.36, 0], { W: 0.86, c: '#d8d0bc', c2: '#e8e2d0', frame: wp('#8a6040'), tidy: true });
    b.push().t(x, U, -29.36);
    flat(b, q, 0, 0.545, 0.34, 0.94, 1.26);
    // over the side of the bed the quilt hangs down a hand's width
    for (const s of [1, -1]) {
      b.push()
        .t(s * 0.485, 0.45, 0.34)
        .ry((s * PI) / 2);
      pic(b, q, 0, 0, 0, 1.26, 0.2);
      b.pop();
    }
    pic(b, name, 0, 0.8, -0.965, 0.36, 0.09);
    if (name === 'n_inga') {
      // and one of them has been turned down, on the side of the lamp, for somebody who came late
      b.use(cloth(), '#f4efe2');
      b.quad([-0.475, 0.55, -0.295], [-0.475, 0.55, 0.28], [-0.02, 0.55, -0.295], [-0.02, 0.55, -0.295]);
      b.use(cloth(), '#d9c7a4');
      b.quad([-0.02, 0.566, -0.295], [-0.475, 0.566, 0.28], [0.085, 0.556, 0.148], [0.085, 0.556, 0.148]);
      b.bar(-0.02, 0.556, -0.295, -0.475, 0.556, 0.28, 0.011, 7);
    }
    // pyjamas, folded, the arms crossed over the front
    b.use(mat('stripes'), name === 'n_arne' ? '#a8c0d8' : '#e0b8b0');
    b.box(0, 0.6, -0.6, 0.3, 0.035, 0.24, { r: 0.012 });
    b.pop();
  };
  bedAt(-12.28, 'quiltA', 'n_arne');
  bedAt(-9.95, 'quiltB', 'n_inga');
  N.table(w, [-11.12, U, -30.12, 0], 0.62, 0.44, 0.6, wp('#a8784a'));
  // on it: today's boat, half folded
  b.push().t(-11.12, U + 0.602, -30.1);
  b.use(matt(), '#e8e2cc');
  b.box(-0.08, 0, 0.02, 0.2, 0.002, 0.28);
  b.prism(
    [
      [-0.1, 0],
      [0.1, 0],
      [0, 0.07],
    ],
    -0.004,
    0.004,
  );
  b.use(brass(), '#a8a49a');
  b.pop();
  // the toys that stay down stay in the chest
  b.push().t(-8.93, U, -27.34).ry(PI);
  b.use(wood(), wp('#5a7a7a'));
  b.box(0, 0, 0, 0.7, 0.42, 0.4);
  b.push().t(0, 0.42, -0.19).rx(-0.9);
  b.box(0, 0, 0.21, 0.7, 0.03, 0.42);
  b.pop();
  b.use(matt(), '#c84a34');
  b.sphere(-0.2, 0.42, 0, 0.1, 0.1, 0.1, 12, 8);
  b.col('#d8a83c');
  b.box(0.1, 0.36, 0.02, 0.22, 0.16, 0.14);
  b.solid(0, 0, 0, 0.7, 0.5, 0.4, { nocam: true });
  b.pop();
  // a folding lawn chair of the sixties, with webbing. The house has begun to collect chairs
  const LX = -9.0,
    LZ = -29.2;
  b.push()
    .t(LX, U, LZ)
    .ry(PI / 2 + 0.5);
  b.use(mat(null, { rough: 0.25, metal: 0.9 }), '#c8ccc8');
  for (const s of [1, -1]) {
    b.tube(
      [
        [s * 0.27, 0.02, 0.26],
        [s * 0.27, 0.4, -0.16],
        [s * 0.27, 0.95, -0.34],
      ],
      0.012,
      6,
    );
    b.tube(
      [
        [s * 0.24, 0.02, -0.3],
        [s * 0.24, 0.42, 0.24],
      ],
      0.012,
      6,
    );
    b.bar(s * 0.27, 0.6, -0.24, s * 0.27, 0.6, 0.2, 0.014, 6);
  }
  b.use(matt(), '#5a9a7a');
  for (let i = 0; i < 5; i++) b.box(-0.2 + i * 0.1, 0.4, 0.02, 0.07, 0.008, 0.46);
  b.col('#e8e4d0');
  for (let i = 0; i < 4; i++) b.box(0, 0.408, -0.14 + i * 0.11, 0.5, 0.006, 0.07);
  b.push().t(0, 0.42, -0.2).rx(-0.32);
  b.col('#5a9a7a');
  for (let i = 0; i < 5; i++) b.box(-0.2 + i * 0.1, 0, 0, 0.07, 0.52, 0.008);
  b.col('#e8e4d0');
  for (let i = 0; i < 4; i++) b.box(0, 0.04 + i * 0.13, 0.006, 0.5, 0.07, 0.006);
  b.pop();
  b.solid(0, 0, 0, 0.5, 0.8, 0.5, { nocam: true });
  b.pop();
  seat(LX, U, LZ, PI / 2 + 0.5, 'lawn chair');
  boats(T);
  // beside the door: whose turn it is
  b.push()
    .t(-12.82, U + 1.3, -28.5)
    .ry(PI / 2)
    .rz(0.03);
  pic(b, 'list', 0, 0, 0.012, 0.36, 0.24);
  b.use(brass(), '#c8a45a');
  b.sphere(0, 0.1, 0.014, 0.008, 0.008, 0.006, 6, 4);
  b.pop();
  w.obj.list = V(-12.7, U + 1.25, -28.5);
  frame('drawA', -8.59, U + 1.5, -29.85, -PI / 2, 0.36, 0.24, '#c8a45a');
  frame('drawB', -8.59, U + 1.72, -30.2, -PI / 2, 0.3, 0.2, '#c8a45a');
  /* the bathroom: the only dry thing in a drowned house is the bath */
  bath(T, seat);
  // downstairs has its own
  seat(-10.2, T.y, -28.4, -PI / 2 - 0.3, 'parlour chair');
  seat(-12.2, T.y, -23.9, 0, 'kitchen chair');
  seat(-7.35, T.y, -29.1, PI / 2 + 0.15, 'porch rocker');
}
/** One paper boat for every year, folded by nobody. They float, so they are at the ceiling, and each is tied to the foot of a bed. */
function boats(T: Town) {
  const { w } = T,
    n = 35,
    g = new THREE.BufferGeometry(),
    // a folded newspaper boat: hull, and the little tent in the middle
    P = [
      [-0.12, 0.05, 0],
      [0, 0.0, 0.035],
      [0.12, 0.05, 0],
      [0, 0.0, -0.035],
      [-0.045, 0.035, 0.012],
      [0.045, 0.035, 0.012],
      [0, 0.1, 0],
      [-0.045, 0.035, -0.012],
      [0.045, 0.035, -0.012],
      [0, 0.05, 0.05],
      [0, 0.05, -0.05],
    ],
    F = [
      [0, 1, 9],
      [9, 1, 2],
      [0, 10, 3],
      [10, 2, 3],
      [0, 3, 1],
      [1, 3, 2],
      [4, 5, 6],
      [8, 7, 6],
    ],
    pos: number[] = [];
  for (const f of F) for (const i of f) pos.push(...P[i]);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0), 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(pos.length).fill(1), 3));
  g.computeVertexNormals();
  const m = new THREE.InstancedMesh(g, mat(null, { rough: 0.95, side: THREE.DoubleSide, key: 'paperboat' }), n),
    r = rng(35),
    o = new THREE.Object3D(),
    c = new THREE.Color(),
    at: [number, number, number, number, THREE.Vector3][] = [],
    lines = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) {
    const x = -12.55 + (i % 7) * 0.58 + r.r(-0.12, 0.12),
      z = -30.05 + Math.floor(i / 7) * 0.62 + r.r(-0.12, 0.12),
      foot = V((i % 7 < 4 ? -12.28 : -9.95) + r.r(-0.36, 0.36), UP + 0.56, -28.34);
    at.push([x, UP + RH - 0.1, z, r() * TAU, foot]);
    m.setColorAt(i, c.set(r.pick(['#efe8d4', '#e6dcc0', '#dcd8cc', '#e8d8b0'])).multiplyScalar(lerp(0.86, 1.06, i / n)));
  }
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.BufferAttribute(lines, 3).setUsage(THREE.DynamicDrawUsage));
  const ls = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: '#9fb8ac', transparent: true, opacity: 0.4 })),
    G = new THREE.Group();
  m.frustumCulled = ls.frustumCulled = false;
  G.add(m, ls);
  w.scene.add(G);
  let hit = 0;
  /** the boats all swing round to look at the window */
  w.obj.boatsTurn = () => (hit = 1);
  let turn = 0;
  w.ups.push((dt, t) => {
    const p = E.cam.position;
    G.visible = Math.hypot(p.x + 11, p.z + 28.6) < 9;
    if (!G.visible) return;
    turn += (hit - turn) * Math.min(1, dt * 1.4);
    at.forEach(([x, y, z, a, f], i) => {
      const bob = 0.022 * Math.sin(t * 0.8 + i * 1.7);
      o.position.set(x + 0.03 * Math.sin(t * 0.33 + i), y + bob, z + 0.03 * Math.cos(t * 0.29 + i * 2));
      o.rotation.set(0.12 * Math.sin(t * 0.7 + i), lerp(a + 0.3 * Math.sin(t * 0.2 + i), 0, turn), 0.1 * Math.cos(t * 0.6 + i));
      o.scale.setScalar(0.95);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      lines.set([o.position.x, o.position.y, o.position.z, f.x, f.y, f.z], i * 6);
    });
    m.instanceMatrix.needsUpdate = true;
    lg.attributes.position.needsUpdate = true;
  });
}
function bath(T: Town, seat: (x: number, h: number, z: number, yaw: number, what: string) => void) {
  const { w, b, wp } = T,
    U = UP,
    cx = -14.05,
    cz = -29.9,
    ov = (a: number, k: number, L = 0.78, D = 0.37) => {
      const c = Math.cos(a),
        s = Math.sin(a),
        e = 0.72;
      return [Math.sign(c) * Math.pow(Math.abs(c), e) * L * k, Math.sign(s) * Math.pow(Math.abs(s), e) * D * k];
    };
  // tiles, small and white, laid by Mr. Lindqvist, who was a carpenter
  b.use(shiny(), '#dfe6dc');
  b.box(-15.2, U + 0.001, -29.3, 4.4, 0.012, 2.2);
  b.use(matt(), '#7c928c');
  for (let i = 1; i < 15; i++) b.box(-17.4 + i * 0.3, U + 0.0135, -29.3, 0.008, 0.001, 2.2);
  for (let i = 1; i < 8; i++) b.box(-15.2, U + 0.0135, -30.4 + i * 0.3, 4.4, 0.001, 0.008);
  b.push().t(cx, U, cz);
  b.use(mat(null, { rough: 0.2, env: 1.2, side: THREE.DoubleSide, key: 'tubenamel' }), '#eef0e4');
  b.surf(
    28,
    8,
    (u, v) => {
      const k = lerp(1, 0.62, Math.pow(v, 1.6)),
        [x, z] = ov(u * TAU, k);
      return [x, 0.62 - 0.46 * Math.sin((v * PI) / 2) + 0.05 * Math.pow(Math.max(0, x / 0.78), 4) * (1 - v), z];
    },
    { closed: true },
  );
  b.surf(
    28,
    1,
    (u, v) => {
      const [x, z] = ov(u * TAU, 0.62 * (1 - v) + 0.001);
      return [x, 0.16, z];
    },
    { closed: true },
  );
  const rim: number[][] = [];
  for (let i = 0; i <= 28; i++) {
    const [x, z] = ov((i / 28) * TAU, 1.0);
    rim.push([x, 0.62 + 0.05 * Math.pow(Math.max(0, x / 0.78), 4), z]);
  }
  b.tube(rim, 0.026, 7, false);
  b.use(brass(), '#c8a45a');
  for (const sx of [1, -1])
    for (const sz of [1, -1]) {
      b.sphere(sx * 0.5, 0.05, sz * 0.24, 0.045, 0.05, 0.05, 8, 6);
      b.bar(sx * 0.5, 0.06, sz * 0.24, sx * 0.46, 0.2, sz * 0.2, 0.022, 6);
    }
  // taps at the far end
  b.tube(
    [
      [-0.86, 0, 0],
      [-0.86, 0.74, 0],
      [-0.8, 0.8, 0],
      [-0.7, 0.78, 0],
      [-0.68, 0.72, 0],
    ],
    0.016,
    7,
  );
  for (const s of [1, -1]) {
    b.bar(-0.86, 0.7, 0, -0.86, 0.7, s * 0.1, 0.013, 6);
    b.sphere(-0.86, 0.72, s * 0.12, 0.024, 0.03, 0.024, 8, 6);
  }
  b.solid(0, 0, 0, 1.62, 0.66, 0.8, { nocam: true });
  b.pop();
  // the water in the tub has a surface of its own, and it does not move
  const wa = new THREE.Shape();
  for (let i = 0; i <= 28; i++) {
    const [x, z] = ov((i / 28) * TAU, 0.95);
    i ? wa.lineTo(x, z) : wa.moveTo(x, z);
  }
  const wm = new THREE.Mesh(
    new THREE.ShapeGeometry(wa),
    mat(null, {
      rough: 0.02,
      metal: 0.1,
      env: 3,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      vc: false,
      color: '#d8fff2',
      nodeep: true,
      key: 'tubwater',
    }),
  );
  wm.rotation.x = -PI / 2;
  wm.position.set(cx, U + 0.52, cz);
  wm.renderOrder = 3;
  w.scene.add(wm);
  w.obj.tub = V(cx, U + 0.56, cz + 0.2);
  w.ups.push(() => (wm.visible = E.cam.position.y > 2 && Math.hypot(E.cam.position.x - cx, E.cam.position.z - cz) < 12));
  // the duck did what ducks do
  const dk = new THREE.Group(),
    q = new Builder();
  q.use(shiny(), '#e8b83c');
  q.sphere(0, 0, 0, 0.075, 0.052, 0.095, 14, 9);
  q.sphere(0, -0.062, 0.062, 0.046, 0.046, 0.046, 12, 8);
  q.sphere(0, -0.01, -0.1, 0.03, 0.02, 0.04, 8, 6);
  q.col('#d8622c');
  q.sphere(0, -0.062, 0.112, 0.022, 0.009, 0.022, 8, 5);
  q.col('#1a1614');
  for (const s of [1, -1]) q.sphere(s * 0.034, -0.052, 0.086, 0.007, 0.007, 0.007, 6, 4);
  q.build(dk);
  dk.position.set(cx + 0.1, U + RH - 0.055, cz + 0.08);
  w.scene.add(dk);
  w.obj.duck = dk;
  const str = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 1, 4, 1, true), matt());
  str.geometry.translate(0, 0.5, 0);
  w.scene.add(str);
  const from = V(cx - 0.68, U + 0.72, cz);
  let shy = 0;
  /** a tug on the string: the duck comes down as far as your hand, and goes home */
  w.obj.duckTug = () => (shy = 3.4);
  w.ups.push((dt, t) => {
    dk.visible = str.visible = Math.hypot(E.cam.position.x - cx, E.cam.position.z - cz) < 11;
    if (!dk.visible) return;
    shy = Math.max(0, shy - dt);
    const k = shy > 0 ? Math.sin((1 - shy / 3.4) * PI) : 0;
    dk.position.set(
      cx + 0.1 + 0.05 * Math.sin(t * 0.3),
      U + RH - 0.055 - 0.95 * k + 0.004 * Math.sin(t * 1.3),
      cz + 0.08 + 0.04 * Math.cos(t * 0.23) + 0.3 * k,
    );
    dk.rotation.set(0.05 * Math.sin(t * 0.9), 1.2 + t * 0.12, 0.05 * Math.cos(t * 0.7));
    const d = dk.position.clone().sub(from),
      L = d.length();
    str.position.copy(from);
    str.scale.set(1, L, 1);
    str.quaternion.setFromUnitVectors(V(0, 1, 0), d.divideScalar(L));
  });
  // the basin, and over it a mirror that is thirty-five years behind
  b.push()
    .t(-13.02, U, -28.74)
    .ry(-PI / 2);
  b.use(shiny(), '#eef0e4');
  b.box(0, 0.7, 0.2, 0.52, 0.14, 0.4, { r: 0.05 });
  b.cyl(0, 0, 0.16, 0.09, 0.07, 0.72, 12);
  b.use(matt(), '#9ab0a8');
  b.sphere(0, 0.845, 0.21, 0.19, 0.02, 0.13, 14, 6);
  b.use(brass(), '#c8a45a');
  for (const s of [1, -1]) b.cyl(s * 0.13, 0.84, 0.06, 0.016, 0.014, 0.07, 8);
  b.use(wood(), wp('#8a6040'));
  b.box(0, 1.08, 0.02, 0.6, 0.72, 0.03);
  pic(b, 'mirror', 0, 1.44, 0.04, 0.52, 0.62, { glow: 0.72 });
  // four toothbrushes
  b.use(shiny(), '#dfe6e0');
  b.cyl(0.2, 0.84, 0.12, 0.028, 0.032, 0.09, 12);
  ['#c84a34', '#3f7a9a', '#d8a83c', '#5a8a5a'].forEach((c, i) => {
    b.use(matt(), c);
    b.bar(
      0.2 + 0.012 * Math.sin(i * 1.6),
      0.86,
      0.12 + 0.012 * Math.cos(i * 1.6),
      0.2 + 0.035 * Math.sin(i * 1.6),
      1.02,
      0.12 + 0.035 * Math.cos(i * 1.6),
      0.004,
      4,
    );
  });
  b.solid(0, 0, 0.18, 0.5, 0.86, 0.4, { nocam: true });
  b.pop();
  w.obj.mirror = V(-13.1, U + 1.44, -28.74);
  // a towel, folded in three, and the other thing a bathroom has
  b.push().t(-14.0, U, -28.42);
  b.use(brass(), '#c8a45a');
  b.bar(-0.36, 1.05, 0.16, 0.36, 1.05, 0.16, 0.01, 6);
  b.use(cloth(), wp('#d8e0d4'));
  b.box(0, 0.55, 0.145, 0.5, 0.52, 0.03, { r: 0.012 });
  b.use(cloth(), wp('#b85a44'));
  b.box(0, 0.62, 0.142, 0.505, 0.05, 0.034);
  b.pop();
  b.push().t(-17.02, U, -30.12);
  b.use(shiny(), '#eef0e4');
  b.cyl(0, 0, 0.06, 0.13, 0.1, 0.36, 14);
  b.box(0, 0.34, 0.08, 0.38, 0.06, 0.46, { r: 0.05 });
  b.use(wood(), wp('#7a4c2c'));
  b.box(0, 0.4, 0.08, 0.4, 0.03, 0.48, { r: 0.05 });
  b.box(0, 1.7, -0.14, 0.52, 0.32, 0.22);
  b.use(brass(), '#a88a4a');
  b.bar(0, 0.4, -0.2, 0, 1.7, -0.16, 0.016, 6);
  b.bar(0.2, 1.74, -0.02, 0.2, 1.16, -0.02, 0.004, 4);
  b.solid(0, 0, 0, 0.4, 0.44, 0.6, { nocam: true });
  b.pop();
  // where somebody sits to wash somebody's hair
  b.push().t(-15.2, U, -29.25);
  b.use(paint_(), wp('#c8d4c4'));
  b.cyl(0, 0.44, 0, 0.17, 0.17, 0.035, 18);
  for (let i = 0; i < 3; i++)
    b.bar(0.09 * Math.sin(i * 2.1), 0.44, 0.09 * Math.cos(i * 2.1), 0.17 * Math.sin(i * 2.1), 0, 0.17 * Math.cos(i * 2.1), 0.015, 6);
  b.solid(0, 0, 0, 0.34, 0.46, 0.34, { nocam: true });
  b.pop();
  seat(-15.2, U, -29.25, PI / 2 - 0.5, 'bath stool');
  b.use(iron(), '#999');
}
