// The church, the bell, the rope, and the clock that says the time it was.
import * as THREE from 'three';
import { E } from '../../core/engine';
import { mat } from '../../gfx/materials';
import { Builder } from '../../gfx/builder';
import * as N from '../../kit/int';
import { A } from '../../core/audio';
import { lerp, PI, rng, smooth, TAU, V } from '../../core/util';
import { type Town, brass, cloth, iron, matt, paint_, shiny, wood } from './common';
import { artGlow, artMat, flat, ink, pic, sign, uv } from './art';
import { inside } from './lindqvist';
import { sill } from './lamps';
import { churchAdrift } from './drowned';
import { rays, thrown, type Win } from './rays';
import { wallPhone } from './home51';
import { ringing } from './ringing';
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
  // two windows to the west, so that the last of the sun finds whoever has the rope
  N.wall(w, -2.2, 33.4, -2.2, 29, H, o([1.75, 2.55].map((u) => ({ u, w: 0.6, k: 'win' as const, y0: 1.4, y1: 2.9 }))));
  N.wall(w, 2.2, 29, 2.2, 33.4, H, o([{ u: 2.2, w: 0.7, k: 'win', y0: 1.4, y1: 2.9 }]));
  N.wall(w, -5, 33.4, 5, 33.4, H, o([{ u: 5, w: 1.8, k: 'arch', y1: 2.6 }]));
  N.wall(w, -5, 48, -5, 33.4, H, o([2.4, 5.6, 8.8, 12].map((u) => ({ u, w: 0.95, k: 'win' as const, y0: 1.1, y1: 3.5 }))));
  N.wall(w, 5, 33.4, 5, 48, H, o([2.6, 5.8, 9, 12.2].map((u) => ({ u, w: 0.95, k: 'win' as const, y0: 1.1, y1: 3.5 }))));
  N.wall(w, 5, 48, -5, 48, H, o([{ u: 5, w: 1.6, k: 'win', y0: 1.8, y1: 4.1 }]));
  // the ceiling, with a trapdoor for the rope. Whoever looks up it can see the bell
  const ring = (at: number, h: number, out: number, hole: number, cz = 31.2) => {
    const k = (out - hole) / 2,
      m = (out + hole) / 4;
    for (const s of [1, -1]) {
      b.box(s * m, at, cz, k, h, out);
      b.box(0, at, cz + s * m, hole, h, k);
    }
  };
  b.use(mat('plank'), wp('#8a6a48'));
  for (const [a, c, d, e] of [
    [-2.1, -0.45, 29.1, 33.3],
    [0.45, 2.1, 29.1, 33.3],
    [-0.45, 0.45, 29.1, 30.6],
    [-0.45, 0.45, 31.6, 33.3],
  ])
    b.box((a + c) / 2, y + H, (d + e) / 2, c - a, 0.08, e - d);
  b.use(sid, sc);
  for (const s of [1, -1]) {
    b.box(s * 2.15, y + H, 31.2, 0.16, 5.2, 4.5);
    b.box(0, y + H, 31.2 + s * 2.15, 4.5, 5.2, 0.16);
  }
  b.use(paint_(), tr);
  for (const sx of [1, -1]) for (const sz of [1, -1]) b.box(sx * 2.2, y, 31.2 + sz * 2.2, 0.2, H + 5.1, 0.2);
  ring(y + H - 0.08, 0.16, 4.62, 4.4);
  ring(y + H + 5.1, 0.2, 5, 1.5);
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
  // two rooms: under the bell one still hears the street, between the pews one hears oneself
  w.zone('tower', [-2.2, 29, 2.2, 33.4], { y0: -1, y1: y + H, surf: 'wood' });
  w.zone('nave', [-5, 33.4, 5, 48], { y0: -1, y1: y + H, surf: 'wood', amb: v === 'deep' ? undefined : 'church' });
  inside(T, 0, 40, 26, (q) => {
    nave(T);
    if (v === 'deep') churchAdrift(T, q, H);
  });
  if (deep) {
    for (const x of [-1, 1]) for (const z of v === 'hour' ? [36, 42.4] : [36, 39.2, 42.4, 45.6]) sill(T, x * 4.84, y + 1.11, z + (x > 0 ? 0 : 0));
    const c = v === 'hour' ? ['#f4e8c4', '#e8deba'] : ['#8ee0ce', '#74ccba'];
    w.light(0, y + 2.6, 31.2, c[0], 9, 7);
    w.light(0, y + 3, 39, c[1], 10, 10);
    // one weak lamp's worth for the front pews
    w.light(0, y + 2.4, 44.2, c[1], v === 'hour' ? 7 : 5, 7.5);
  }
  ringing(T, H);
  if (v === 'bell') lowSun(T);
  // beside the door: who is buried on the hill now, and when the last service was
  b.push()
    .t(-3.6, w.phys.height(-3.6, 28.2), 28.2)
    .ry(PI + 0.18);
  b.use(wood(), wp('#e4dcc4'));
  for (const s of [1, -1]) b.box(s * 0.62, 0, 0, 0.07, 1.55, 0.07);
  b.box(0, 0.7, 0, 1.2, 0.74, 0.03);
  b.box(0, 1.5, 0, 1.44, 0.05, 0.16, { r: 0.012 });
  pic(b, 'service', 0, 1.07, 0.0165, 1.15, 0.69);
  b.pop();
  yard(T);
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
    // it never hangs right in front of the lens (1.1 looks past it down the street)
    rp.visible = Math.hypot(E.cam.position.x, E.cam.position.z - 31.1) > (E.cine ? 0.62 : 0.25);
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
/** A low wall, a gate that is never shut, and grass with rectangles in it. The dead of Old Marrow were the first to move */
function yard(T: Town) {
  const { w, b, v } = T,
    r = rng(1889),
    g = (x: number, z: number) => w.phys.height(x, z),
    c = new THREE.Color(T.stone);
  const wall = (x0: number, z0: number, x1: number, z1: number) => {
    const L = Math.hypot(x1 - x0, z1 - z0),
      a = Math.atan2(x1 - x0, z1 - z0);
    // field stones, laid dry: three rows and a flat one to sit on
    for (let k = 0; k < 4; k++)
      for (let d = k % 2 ? 0 : -0.12; d < L - 0.05;) {
        const l = Math.min(k === 3 ? r.r(0.42, 0.66) : r.r(0.24, 0.5), L - d + 0.02),
          m = (d + l / 2) / L,
          x = lerp(x0, x1, m),
          z = lerp(z0, z1, m);
        b.push()
          .t(x, g(x, z) - 0.06 + k * 0.185, z)
          .ry(a + (k === 3 ? 0 : r.r(-0.04, 0.04)));
        b.use(mat('stone'), c.clone().multiplyScalar(r.r(0.72, 1.06)));
        b.box(0, 0, 0, k === 3 ? 0.46 : 0.36 + r.r(-0.03, 0.05), k === 3 ? 0.085 : 0.2, l - 0.012, { r: 0.022 });
        b.pop();
        d += l;
      }
    w.phys.box((x0 + x1) / 2, (z0 + z1) / 2, 0.42, L, g((x0 + x1) / 2, (z0 + z1) / 2) - 1, g((x0 + x1) / 2, (z0 + z1) / 2) + 0.58, a, {
      nocam: true,
    });
  };
  const Z = 31.5,
    X1 = 9.85;
  wall(2.4, Z, 4.4, Z);
  wall(5.5, Z, X1 + 0.18, Z);
  wall(X1, Z + 0.24, X1, 42);
  for (const x of [4.52, 5.38]) {
    b.use(mat('stone'), T.stone);
    b.box(x, g(x, Z) - 0.1, Z, 0.34, 1.02, 0.4, { r: 0.03 });
    b.box(x, g(x, Z) + 0.92, Z, 0.42, 0.08, 0.48, { r: 0.02 });
  }
  // the gate, open, and grown into the ground there
  b.push()
    .t(5.24, g(5.3, Z + 0.4) + 0.02, Z + 0.06)
    .ry(1.32);
  b.use(iron(), T.wp('#4a4a44'));
  for (let i = 0; i < 6; i++) b.bar(-0.05 - i * 0.13, 0, 0, -0.05 - i * 0.13, 0.86 + 0.08 * Math.sin((i / 5) * PI), 0, 0.009, 5);
  for (const h of [0.14, 0.72]) b.box(-0.375, h, 0, 0.7, 0.03, 0.014);
  b.pop();
  // sixty-one of them; these are the ones by the path
  const col = v === 'bell' || v === 'flood' ? '#7a5a3c' : '#9fb58a';
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 4; j++) {
      const x = 6.35 + i * 1.22 + r.r(-0.05, 0.05),
        z = 33.4 + j * 2.35 + r.r(-0.06, 0.06),
        u = uv('plot');
      b.use(ink(), col);
      b.quad(
        [x - 0.46, g(x - 0.46, z + 0.95) + 0.018, z + 0.95],
        [x + 0.46, g(x + 0.46, z + 0.95) + 0.018, z + 0.95],
        [x + 0.46, g(x + 0.46, z - 0.95) + 0.018, z - 0.95],
        [x - 0.46, g(x - 0.46, z - 0.95) + 0.018, z - 0.95],
        [u[0], u[1], u[2], u[1], u[2], u[3], u[0], u[3]],
      );
      b.use(wood(), T.wp('#d8cdb0'));
      b.box(x, g(x, z - 1.02) - 0.1, z - 1.02, 0.045, 0.42, 0.02);
    }
  w.mark('churchwall', 3.5, Z - 0.04, PI, g(3.5, Z) + 0.578);
}
/** the last sun of 1951: in at the west windows, across the rope, along the pews, and through the glass behind the altar */
function lowSun(T: Town) {
  const { w, y } = T,
    W: Win[] = [
      ...[31.65, 30.85].map((z): Win => ({ p: [-2.1, y + 2.15, z], along: [0, 1], half: [0.29, 0.74], len: 5.2 })),
      ...[45.6, 42.4, 39.2, 36.0].map((z): Win => ({ p: [-4.9, y + 2.3, z], along: [0, 1], half: [0.46, 1.18], len: 9.5 })),
    ],
    R = rays(w, W, '#ffb562', 0.11),
    G = thrown(w, 'altarglass', { x: 0, y: y + 1.8, z: 47.9, w: 1.6, h: 2.3 }, 4.905, 0.55),
    d = w.env.sun!;
  w.ups.push(() => {
    const k = 1 - smooth(0.3, 0.8, w.obj.dusk ?? 0);
    R.aim(d.dir, k);
    G.aim(d.dir, k);
  });
}
/** the window behind the altar. It lights the nave as long as there is anything outside to light it with */
function altarGlass(T: Town) {
  const { w, y, v } = T,
    q = new Builder(),
    u = uv('altarglass');
  q.use(artGlow('altarglass'), '#ffffff');
  for (const s of [1, -1])
    q.quad(
      [0.8 * s, y + 1.8, 47.955 + 0.003 * s],
      [-0.8 * s, y + 1.8, 47.955 + 0.003 * s],
      [-0.8 * s, y + 4.1, 47.955 + 0.003 * s],
      [0.8 * s, y + 4.1, 47.955 + 0.003 * s],
      [s > 0 ? u[0] : u[2], u[1], s > 0 ? u[2] : u[0], u[1], s > 0 ? u[2] : u[0], u[3], s > 0 ? u[0] : u[2], u[3]],
    );
  const m = q.build(w.scene).children[0] as THREE.Mesh,
    mt = (m.material as THREE.MeshBasicMaterial).clone(),
    tint = new THREE.Color(v === 'deep' ? '#7ad8c4' : v === 'flood' ? '#5a7ab0' : v === 'hour' ? '#fff0c8' : '#ffd9a0');
  mt.side = THREE.DoubleSide;
  m.material = mt;
  // it lets no plain light through: what falls on the wall is thrown there, in its own colours
  m.castShadow = true;
  w.ups.push((_, t) => {
    const k =
      v === 'bell'
        ? 1.5 - 1.25 * smooth(0.15, 0.95, w.obj.dusk ?? 0)
        : v === 'hour'
          ? 1.1 + 0.12 * Math.sin(t * 0.7) + 0.5 * Math.min(1, Math.abs(w.obj.bellV || 0) / 2)
          : v === 'deep'
            ? 0.42 + 0.07 * Math.sin(t * 0.5) * Math.sin(t * 0.31)
            : 0.12;
    mt.color.copy(tint).multiplyScalar(k);
  });
}
/** the reed organ: two pedals for the breath, nine stops, and the last page of the waltz. It stands on y = 0 and is played from +z */
function organ(T: Town, b: Builder) {
  const c = T.wp('#6e4228'),
    W = mat('wood', { rough: 0.6 });
  b.use(W, c);
  b.box(0, 0, -0.1, 1.16, 0.72, 0.36);
  for (const s of [1, -1]) {
    b.box(s * 0.56, 0, 0.07, 0.05, 0.8, 0.44, { r: 0.012 });
    b.box(s * 0.56, 0.72, 0.16, 0.055, 0.14, 0.28, { r: 0.02 });
  }
  b.box(0, 0.66, 0.1, 1.08, 0.045, 0.4);
  b.box(0, 0.72, -0.12, 1.16, 0.46, 0.3);
  b.box(0, 1.18, -0.12, 1.24, 0.035, 0.36, { r: 0.012 });
  b.box(0, 1.215, -0.2, 0.9, 0.16, 0.05, { r: 0.02 });
  // the board the music leans on, and a line of small carved holes that nobody has dusted since
  b.box(0, 0.91, 0.045, 0.62, 0.02, 0.05);
  b.push().t(0, 0.93, 0.05).rx(-0.2);
  b.box(0, 0, 0, 0.6, 0.23, 0.012);
  pic(b, 'sheetmusic', 0.02, 0.118, 0.0075, 0.25, 0.21);
  b.pop();
  b.use(matt(), '#1b1410');
  for (let i = 0; i < 9; i++) b.box(-0.4 + i * 0.1, 0.2, 0.0815, 0.052, 0.3, 0.004, { r: 0.002 });
  b.use(mat(null, { rough: 0.35, key: 'oldivory' }), '#efe6cc');
  b.box(0, 0.705, 0.2, 0.98, 0.018, 0.15);
  b.use(matt(), '#2a2018');
  for (let i = 1; i < 28; i++) b.box(-0.49 + i * 0.035, 0.7205, 0.2, 0.0012, 0.003, 0.15);
  b.use(shiny(), '#15110e');
  for (let i = 0; i < 28; i++) if (![2, 6].includes(i % 7)) b.box(-0.49 + (i + 1) * 0.035, 0.722, 0.168, 0.017, 0.013, 0.09);
  for (let i = 0; i < 9; i++) {
    b.use(W, '#3a2214');
    b.push()
      .t(-0.44 + i * 0.11, 0.825, 0.03)
      .rx(PI / 2);
    b.cyl(0, 0, 0, 0.011, 0.011, 0.04, 8);
    b.use(mat(null, { rough: 0.35, key: 'oldivory' }), '#efe6cc');
    b.cyl(0, 0.04, 0, 0.016, 0.016, 0.006, 12);
    b.pop();
  }
  for (const s of [1, -1]) {
    b.use(W, c);
    b.push()
      .t(s * 0.17, 0.05, 0.2)
      .rx(0.42);
    b.box(0, 0, 0, 0.24, 0.02, 0.3);
    b.use(cloth(), '#7a3a30');
    b.box(0, 0.02, 0, 0.2, 0.006, 0.26);
    b.pop();
  }
  b.solid(0, 0, 0, 1.2, 1.2, 0.5, { nocam: true });
}
/** a man's felt hat, brim down */
function hat(b: Builder, x: number, y: number, z: number, yaw: number, c = '#5f5446') {
  b.push().t(x, y, z).ry(yaw).rx(0.05);
  b.use(cloth(), c);
  b.push().s(1, 1, 1.22);
  b.lathe(
    0,
    0,
    0,
    [
      [0.095, 0.004],
      [0.148, 0.004],
      [0.156, 0.012],
      [0.148, 0.018],
      [0.093, 0.014],
      [0.088, 0.07],
      [0.074, 0.108],
      [0.04, 0.114],
      [0.02, 0.098],
      [0.001, 0.094],
    ],
    20,
  );
  b.use(cloth(), new THREE.Color(c).multiplyScalar(0.42));
  b.cyl(0, 0.015, 0, 0.0955, 0.0925, 0.026, 20, { cap: false });
  b.pop();
  b.pop();
}
/** one mitten. The other one is a long story */
function mitten(b: Builder, x: number, y: number, z: number, yaw: number, c = '#d8a23a') {
  b.push().t(x, y, z).ry(yaw);
  b.use(cloth(), c);
  b.sphere(0, 0.018, -0.045, 0.042, 0.017, 0.062, 12, 7);
  b.push().t(0.045, 0.016, -0.02).ry(-0.7);
  b.sphere(0, 0, -0.012, 0.0155, 0.0135, 0.034, 9, 6);
  b.pop();
  b.box(0, 0.003, 0.032, 0.07, 0.028, 0.06, { r: 0.012 });
  b.use(cloth(), '#e8dcc0');
  for (const h of [0.018, 0.044]) b.box(0, 0.0025, h, 0.0715, 0.0295, 0.008, { r: 0.004 });
  b.pop();
}
function nave(T: Town) {
  const { w, b, y, wp, deep, v } = T;
  altarGlass(T);
  // line 7 of Halvorsen’s twelve: a sexton gets called at all hours
  wallPhone(b, [-4.92, y + 1.2, 34.6, PI / 2], wp('#7a4e2c'), true);
  const end = (x: number, z: number) => {
    // the end of a pew, sawn in a curve by somebody who had seen one once
    b.push()
      .t(x, y, z)
      .ry(-PI / 2);
    b.prism(
      [
        [-0.25, 0],
        [0.24, 0],
        [0.25, 0.44],
        [0.2, 0.56],
        [0.06, 0.6],
        [-0.09, 0.68],
        [-0.15, 0.86],
        [-0.17, 1.02],
        [-0.22, 1.05],
        [-0.27, 1.0],
        [-0.26, 0.6],
      ],
      -0.026,
      0.026,
    );
    b.pop();
  };
  for (let i = 0; i < 6; i++)
    for (const s of [1, -1]) {
      const z = 36.2 + i * 1.5;
      b.use(mat('wood'), wp('#8a5a34'));
      b.box(s * 2.75, y + 0.42, z, 3.2, 0.05, 0.4);
      b.box(s * 2.75, y + 0.12, z - 0.2, 3.2, 0.83, 0.035);
      b.box(s * 2.75, y + 0.95, z - 0.2, 3.22, 0.045, 0.085, { r: 0.012 });
      b.box(s * 2.75, y + 0.56, z - 0.25, 3.0, 0.02, 0.1);
      b.box(s * 2.75, y + 0.56, z - 0.295, 3.0, 0.085, 0.014);
      end(s * 1.16, z);
      end(s * 4.34, z);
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
  w.obj.hymns = V(4.6, y + 2.0, 44.05);
  // the book they all signed on the last Sunday, and two candlesticks too heavy to steal
  b.push().t(0, y + 1.17, 46.6);
  b.use(matt(), '#5a2f28');
  b.box(0, 0, 0, 0.52, 0.03, 0.36);
  b.pop();
  flat(b, 'book', 0, y + 1.204, 46.6, 0.5, 0.35, PI);
  for (const s of [1, -1]) {
    b.use(brass(), '#c8a45a');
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
  }
  b.push()
    .t(-3.9, y, 45.0)
    .ry(PI / 2 + 0.35);
  organ(T, b);
  b.pop();
  // hymn books: one on every seat, squared to the edge, thirty-six of them. On the last evening they are tied up by the door
  b.use(matt(), wp('#7a3a34'));
  if (deep)
    for (let i = 0; i < 6; i++) for (const s of [1, -1]) for (const x of [1.7, 2.75, 3.8]) b.box(s * x, y + 0.47, 36.24 + i * 1.5, 0.13, 0.028, 0.18);
  if (v !== 'deep') {
    // left behind on the last Sunday: a hat, and one mitten that is not Wren's
    hat(b, -2.1, y + 0.47, 37.72, 0.7);
    mitten(b, 3.25, y + 0.47, 40.74, 0.5);
  }
}
