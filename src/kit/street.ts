// What stands about in a street in 1986: parking meters, the newspaper box, a soda machine that hums, crates, a mailbox, notices on every pole,
// chalk, flags and banners that move. Everything small is painted the same way (one material, colors in the corners) or lies on a shared sheet
// (`signs.ts`), so a street full of it costs next to nothing.
import * as THREE from 'three';
import type { Builder } from '../gfx/builder';
import type { World, LightDef } from '../core/world';
import { mat, patch } from '../gfx/materials';
import { U } from '../gfx/materials';
import { cut, fit, F, age, stick, lay, sheetTex, WHITE, type Cut } from './signs';
import { frontPage } from './displays';
import type { Day } from './current';
import { glowsOf } from './glows';
import { lath, shade, small, timber } from './shade';
import { PI, rng, TAU } from '../core/util';
const paint = () => mat(null, { rough: 0.62, key: 'wpaint' });
const iron = () => mat('metal', { rough: 0.7 });
type G2 = CanvasRenderingContext2D;
export { lath, shade, small };
/** something with a mesh of its own, because it moves: a flap, a rocking horse */
export function part(w: World, x: number, y: number, z: number, yaw: number, f: (b: Builder) => void) {
  const B = w.b.constructor as new () => Builder,
    b = new B(),
    g = new THREE.Group(),
    p = w.b.world(x, y, z),
    e = w.b.M.elements;
  f(b);
  b.build(g);
  g.position.copy(p);
  g.rotation.y = Math.atan2(-e[2], e[0]) + yaw;
  w.scene.add(g);
  return g;
}

// ---------------------------------------------------------------- at the curb
export function meter(b: Builder, x: number, y: number, z: number, yaw: number, o: { sock?: boolean; late?: boolean } = {}) {
  b.push().t(x, y, z).ry(yaw);
  const cast = b.cast;
  // prettier-ignore
  shade(b, [[0, 0, 0, 0.066, 1.08, 0.066], [0, 1.07, 0, 0.15, 0.25, 0.09]]);
  b.cast = false;
  b.use(iron(), '#6e7672');
  b.cyl(0, 0, 0, 0.045, 0.036, 1.08, 7, { cap: false, solid: { nocam: true } });
  b.cyl(0, 0, 0, 0.09, 0.06, 0.05, 8);
  b.use(paint(), '#7d8886');
  b.box(0, 1.06, 0, 0.17, 0.2, 0.12, { r: 0.03 });
  b.sphere(0, 1.27, 0, 0.09, 0.1, 0.062, 8, 5);
  if (o.sock) {
    /* a boot sock, pulled over it cuff first: gray wool, two green bands, heel and toe the color of mustard */
    b.use(mat('fabric', { side: THREE.DoubleSide, rough: 0.95 }), '#a9a699');
    b.lathe(0, 1.04, 0, [[0.118, 0], [0.114, 0.05], [0.108, 0.2], [0.104, 0.31], [0.09, 0.39]], 10); // prettier-ignore
    b.col('#3f6248');
    b.cyl(0, 1.075, 0, 0.12, 0.119, 0.03, 10, { cap: false });
    b.cyl(0, 1.13, 0, 0.118, 0.117, 0.03, 10, { cap: false });
    b.col('#c8962f').sphere(-0.02, 1.42, 0, 0.1, 0.075, 0.085, 9, 6);
    b.col('#a9a699').sphere(0.09, 1.425, 0, 0.115, 0.066, 0.07, 9, 6);
    b.sphere(0.185, 1.385, 0, 0.075, 0.075, 0.066, 8, 6);
    b.col('#c8962f').sphere(0.232, 1.325, 0, 0.052, 0.066, 0.058, 8, 6);
  } else {
    b.col(o.late ? '#c8342c' : '#e9e4d2');
    b.box(0, 1.28, 0.05, 0.1, 0.05, 0.016);
    b.col('#2a2e2e');
    b.box(0.045, 1.15, 0.06, 0.02, 0.035, 0.012);
    b.box(-0.03, 1.12, 0.06, 0.05, 0.014, 0.014);
  }
  b.cast = cast;
  b.pop();
}
/** the newspaper box: today's front page behind the glass */
export function newsbox(w: World, x: number, y: number, z: number, yaw: number, day: Day = 'mon') {
  const b = w.b;
  b.push().t(x, y, z).ry(yaw);
  b.use(paint(), '#2f5a86');
  for (const k of [1, -1]) b.box(k * 0.19, 0, 0, 0.05, 0.42, 0.3);
  b.box(0, 0.4, 0, 0.5, 0.72, 0.4, { r: 0.02 });
  b.box(0, 1.12, -0.08, 0.5, 0.16, 0.24, { r: 0.02 });
  b.col('#15202a');
  b.box(0, 0.62, 0.196, 0.42, 0.46, 0.012);
  b.col('#c9cfd0');
  b.box(0.0, 1.14, 0.046, 0.2, 0.08, 0.012);
  b.box(-0.1, 0.585, 0.21, 0.24, 0.03, 0.03);
  stick(b, frontPage(day), 0, 0.85, 0.205, 0.33, 0.44);
  const t = cut('newsbox', 230, 60, (g, a, e) => {
    g.fillStyle = '#2f5a86';
    g.fillRect(0, 0, a, e);
    g.fillStyle = '#f4e6c8';
    fit(g, 'Marrow Current  25¢', a / 2, e / 2 + 2, a * 0.94, 34, F.cap);
  });
  stick(b, t, 0, 0.5, 0.204, 0.44, 0.115);
  b.solid(0, 0, 0, 0.52, 1.3, 0.42, { nocam: true });
  w.obj.newsbox = b.world(0, 1, 0.1);
  b.pop();
}
/** a soda machine, lit from inside. The brand is ours: Muskeg, a lime soda. It hums; sound follows `w.obj.soda` */
export function soda(w: World, x: number, y: number, z: number, yaw: number, on = true) {
  const b = w.b;
  b.push().t(x, y, z).ry(yaw);
  b.use(paint(), '#c9d0cc');
  b.box(0, 0, 0, 0.92, 1.86, 0.72, { r: 0.03, solid: true });
  b.col('#2a5a44');
  b.box(0, 0.06, 0.35, 0.88, 0.26, 0.03);
  const f = cut('muskeg', 330, 560, (g, a, h) => {
    const q = g.createLinearGradient(0, 0, 0, h);
    q.addColorStop(0, '#f7f4d8');
    q.addColorStop(0.5, '#d9ecae');
    q.addColorStop(1, '#8fc47a');
    g.fillStyle = q;
    g.fillRect(0, 0, a, h);
    /* reeds, standing in it */
    g.strokeStyle = 'rgba(40,96,66,.55)';
    g.lineCap = 'round';
    const r = rng(6);
    for (let i = 0; i < 26; i++) {
      const X = r() * a;
      g.lineWidth = r.r(2, 6);
      g.beginPath();
      g.moveTo(X, h);
      g.quadraticCurveTo(X + r.r(-10, 10), h - r.r(60, 130), X + r.r(-30, 30), h - r.r(120, 230));
      g.stroke();
    }
    g.save();
    g.translate(a / 2, h * 0.3);
    g.rotate(-0.12);
    g.fillStyle = '#1f5a3e';
    fit(g, 'Muskeg', 0, 0, a * 0.86, 110, F.cap);
    g.fillStyle = '#c8502f';
    fit(g, 'lime. mostly.', 0, 62, a * 0.6, 34, F.mk);
    g.restore();
    age(g, a, h, 0.6);
  });
  const l = w.light(0, 1.3, 0.8, '#dff2c0', 6, 4.5, { tag: 'soda', fl: 'tube' });
  l.on = on;
  glowsOf(w).panel(l, b, '#ffffff', 1.15, (q) => q.pic(-0.08, 1.05, 0.364, 0.7, 1.24), { cut: f, off: 0.34 });
  /* buttons, coin slot, the hatch it falls into */
  b.col('#e8ece6');
  for (let i = 0; i < 6; i++) b.box(0.36, 1.52 - i * 0.1, 0.36, 0.11, 0.07, 0.02, { r: 0.008 });
  b.col('#8a9290');
  b.box(0.36, 0.86, 0.36, 0.1, 0.1, 0.015);
  b.col('#101614');
  b.box(0.36, 0.89, 0.37, 0.012, 0.045, 0.012);
  b.box(-0.08, 0.1, 0.362, 0.5, 0.17, 0.02);
  w.obj.soda = b.world(0, 1.1, 0.3);
  b.pop();
  return l;
}
/** for letters. The flap is a part of its own: `w.obj.postbox.flap.rotation.x` from 0 (shut) to 0.9 (open) */
export function postbox(w: World, x: number, y: number, z: number, yaw: number) {
  const b = w.b;
  b.push().t(x, y, z).ry(yaw);
  b.use(paint(), '#23405e');
  for (const k of [1, -1]) for (const q of [1, -1]) b.box(k * 0.2, 0, q * 0.18, 0.05, 0.2, 0.05);
  b.box(0, 0.18, 0, 0.5, 0.72, 0.48, { r: 0.02 });
  const n = 9;
  b.push().ry(PI / 2);
  b.prism(
    Array.from({ length: n + 1 }, (_, i) => [Math.cos((i / n) * PI) * 0.24, 0.9 + Math.sin((i / n) * PI) * 0.24]),
    -0.25,
    0.25,
  );
  b.pop();
  b.col('#0c1218');
  b.box(0, 0.93, 0.15, 0.38, 0.12, 0.16);
  stick(
    b,
    cut('letters', 240, 170, (g, a, h) => {
      g.fillStyle = '#23405e';
      g.fillRect(0, 0, a, h);
      g.fillStyle = '#f0ece0';
      fit(g, 'Letters', a / 2, 48, a * 0.8, 54, F.cap);
      fit(g, 'Mon to Sat  9:15  4:30', a / 2, 96, a * 0.86, 23, F.ov, 700);
      fit(g, 'Reino will be along', a / 2, 134, a * 0.8, 24, F.mk);
    }),
    0,
    0.6,
    0.244,
    0.36,
    0.255,
  );
  const flap = part(w, 0, 0.93, 0.235, 0, (q) => {
    q.use(paint(), '#2f5278');
    q.box(0, 0, 0, 0.4, 0.17, 0.018, { r: 0.006 });
    q.use(iron(), '#c9cfd0');
    q.box(0, 0.12, 0.02, 0.2, 0.022, 0.03);
  });
  b.solid(0, 0, 0, 0.52, 1.15, 0.5, { nocam: true });
  w.obj.postbox = { p: b.world(0, 0.98, 0.3), flap };
  b.pop();
}
/** a horse on a spring: ten cents a ride. `w.obj.horse.g` rocks; the rider's seat is 0.72 m up */
export function springHorse(w: World, x: number, y: number, z: number, yaw: number) {
  const b = w.b;
  b.push().t(x, y, z).ry(yaw);
  b.use(paint(), '#8c2f24');
  b.box(0, 0, 0, 0.55, 0.18, 1.0, { r: 0.03 });
  b.col('#e8dcc0');
  b.box(0.2, 0.18, 0.36, 0.13, 0.5, 0.13, { r: 0.02 });
  stick(
    b,
    cut('horse10', 120, 90, (g, a, h) => {
      g.fillStyle = '#f0d27a';
      g.fillRect(0, 0, a, h);
      g.fillStyle = '#8c2f24';
      fit(g, '10¢', a / 2, 30, a * 0.8, 40, F.cap);
      fit(g, 'his name is Clyde', a / 2, 68, a * 0.9, 18, F.mk);
    }),
    0.2,
    0.55,
    0.427,
    0.12,
    0.09,
  );
  b.use(iron(), '#8a908c');
  const sp: number[][] = [];
  for (let i = 0; i <= 30; i++) sp.push([Math.cos(i * 1.05) * 0.075, 0.18 + i * 0.0085, -0.05 + Math.sin(i * 1.05) * 0.075]);
  b.tube(sp, 0.014, 4, false);
  b.solid(0, 0, 0, 0.6, 1, 1.05, { nocam: true });
  const g = part(w, 0, 0.44, -0.05, 0, (q) => {
    const body = '#d8b27a',
      hair = '#4a2c1a';
    q.use(paint(), body);
    q.push().rx(PI / 2);
    q.lathe(
      0,
      -0.3,
      -0.17,
      [
        [0.001, 0],
        [0.1, 0.02],
        [0.145, 0.12],
        [0.135, 0.3],
        [0.15, 0.46],
        [0.1, 0.58],
        [0.001, 0.6],
      ],
      12,
    );
    q.pop();
    for (const [a, c, s] of [
      [0.09, 0.2, 1],
      [-0.09, 0.2, -0.6],
      [0.09, -0.2, -1],
      [-0.09, -0.2, 0.7],
    ])
      q.tube(
        [
          [a, 0.1, c],
          [a, -0.04, c + 0.05 * s],
          [a, -0.16, c + 0.12 * s],
        ],
        (t) => 0.045 - t * 0.02,
        6,
      );
    q.tube(
      [
        [0, 0.22, 0.2],
        [0, 0.4, 0.32],
        [0, 0.52, 0.38],
      ],
      (t) => 0.1 - t * 0.03,
      8,
    );
    q.tube(
      [
        [0, 0.55, 0.34],
        [0, 0.5, 0.46],
        [0, 0.43, 0.58],
      ],
      (t) => 0.082 - t * 0.03,
      8,
    );
    q.col(hair);
    q.tube(
      [
        [0, 0.62, 0.34],
        [0, 0.52, 0.24],
        [0, 0.36, 0.16],
      ],
      0.035,
      5,
    );
    q.tube(
      [
        [0, 0.2, -0.28],
        [0, 0.18, -0.4],
        [0, 0.02, -0.46],
      ],
      (t) => 0.045 - t * 0.025,
      6,
    );
    for (const s of [1, -1]) q.cyl(s * 0.045, 0.6, 0.36, 0.02, 0.004, 0.07, 5);
    q.col('#1a1412');
    for (const s of [1, -1]) q.sphere(s * 0.07, 0.53, 0.43, 0.014, 0.014, 0.014, 6, 4);
    q.col('#a8342c');
    q.box(0, 0.29, -0.02, 0.24, 0.05, 0.26, { r: 0.02 });
    q.use(iron(), '#9aa09c');
    q.push()
      .t(0, 0.44, 0.3)
      .rz(PI / 2);
    q.cyl(0, -0.17, 0, 0.014, 0.014, 0.34, 6);
    q.pop();
  });
  /* `push(k)` makes it rock; it settles by itself */
  const h = { p: b.world(0, 0.9, 0), g, a: 0, v: 0, push: (k = 1.6) => void (h.v += k) };
  w.obj.horse = h;
  w.ups.push((dt) => {
    if (Math.abs(h.a) + Math.abs(h.v) < 0.002) return;
    h.v += (-52 * h.a - 1.1 * h.v) * dt;
    h.a += h.v * dt;
    g.rotation.x = h.a;
  });
  b.pop();
}
/** a blue collection of bicycles is somebody else's; this is where they lean */
export function bikeRack(b: Builder, x: number, y: number, z: number, yaw: number, n = 5) {
  b.push().t(x, y, z).ry(yaw);
  b.use(iron(), '#7a8a84');
  const W = n * 0.42;
  for (const k of [0.32, 0.78]) b.bar(-W / 2, k, 0, W / 2, k, 0, 0.018, 5);
  for (let i = 0; i <= n; i++) b.bar(-W / 2 + (i * W) / n, 0.02, 0, -W / 2 + (i * W) / n, 0.78, 0, 0.013, 4);
  b.solid(0, 0, 0, W, 0.8, 0.12, { nocam: true });
  b.pop();
}
/** a ten-speed or something with a banana seat, leaning to its left. `down` lies on its side on the grass */
export function bicycle(
  b: Builder,
  x: number,
  y: number,
  z: number,
  yaw: number,
  col = '#c8502f',
  o: { down?: boolean; lean?: number; kid?: boolean } = {},
) {
  b.push().t(x, y, z).ry(yaw);
  if (o.down) b.t(0, 0.06, 0).rz(PI / 2 - 0.12);
  else b.rz(o.lean ?? 0.16);
  const R = o.kid ? 0.25 : 0.32,
    L = o.kid ? 0.46 : 0.54;
  b.use(paint(), '#1c1e1e');
  for (const s of [1, -1]) {
    const p: number[][] = [];
    for (let i = 0; i <= 14; i++) p.push([0, R + Math.cos((i / 14) * TAU) * R, s * L + Math.sin((i / 14) * TAU) * R]);
    b.tube(p, 0.018, 4, false);
    small(b, () => {
      b.use(paint(), '#b8bebc');
      for (let i = 0; i < 6; i++) {
        const c = Math.cos((i * PI) / 6) * R,
          q = Math.sin((i * PI) / 6) * R;
        b.bar(0, R + c, s * L + q, 0, R - c, s * L - q, 0.0035, 3);
      }
    });
    b.use(paint(), '#1c1e1e');
  }
  b.col(col);
  const S = [0, R * 2.35, -L * 0.34],
    H = [0, R * 2.4, L * 0.66],
    P = [0, R * 0.9, -L * 0.1],
    A = [0, R, -L],
    Fw = [0, R, L];
  for (const [p, q] of [
    [S, P],
    [S, H],
    [P, H],
    [A, P],
    [A, S],
    [H, Fw],
  ])
    b.bar(p[0], p[1], p[2], q[0], q[1], q[2], 0.016, 5);
  b.col('#c9cfcd');
  b.bar(0, H[1], H[2], 0, H[1] + 0.16, H[2] - 0.03, 0.012, 5);
  b.tube(
    [
      [-0.25, H[1] + 0.22, H[2] - 0.16],
      [-0.16, H[1] + 0.17, H[2]],
      [0.16, H[1] + 0.17, H[2]],
      [0.25, H[1] + 0.22, H[2] - 0.16],
    ],
    0.011,
    5,
  );
  b.col('#2a2422');
  b.box(0, S[1] + 0.05, S[2] - (o.kid ? 0.1 : 0.02), 0.13, 0.05, o.kid ? 0.42 : 0.24, { r: 0.02 });
  b.pop();
}

// ---------------------------------------------------------------- in front of the shops
/** a slatted crate of apples, squash or empties. `k`: 'apples' | 'squash' | 'corn' | 'empties' */
export function crate(b: Builder, x: number, y: number, z: number, yaw: number, k = 'apples', seed = 1) {
  b.push().t(x, y, z).ry(yaw);
  const cast = b.cast;
  shade(b, [[0, 0.01, 0, 0.53, 0.26, 0.33]]);
  b.cast = false;
  b.use(timber(), '#b8946a');
  for (const s of [1, -1]) for (let i = 0; i < 3; i++) b.box(0, 0.02 + i * 0.09, s * 0.18, 0.56, 0.075, 0.014);
  for (const s of [1, -1]) b.box(s * 0.272, 0, 0, 0.018, 0.29, 0.36);
  b.box(0, 0.12, 0, 0.54, 0.02, 0.34);
  b.use(paint());
  const r = rng(seed * 13 + 1);
  if (k === 'empties')
    for (let i = 0; i < 10; i++) {
      b.col(r() < 0.6 ? '#3f6a44' : '#7a4a22');
      b.lathe(
        -0.21 + (i % 5) * 0.105,
        0.13,
        -0.08 + Math.floor(i / 5) * 0.16,
        [
          [0.033, 0],
          [0.033, 0.13],
          [0.012, 0.19],
          [0.013, 0.24],
        ],
        6,
      );
    }
  else
    for (let i = 0; i < 24; i++) {
      const X = -0.225 + (i % 6) * 0.09 + r.r(-0.01, 0.01),
        Z = -0.13 + Math.floor(i / 6) * 0.087,
        Y = 0.24 + 0.035 * Math.sin(X * 6 + 1.5) + r.r(0, 0.02);
      if (k === 'apples') {
        b.col(r.pick(['#b8302a', '#c8442c', '#a82a2c', '#c9a03a', '#b8302a']));
        b.sphere(X, Y, Z, 0.046, 0.042, 0.046, 6, 3);
      } else if (k === 'squash') {
        if (i % 2) continue;
        b.col(r.pick(['#c88a3a', '#4a6a3a', '#d9a85a']));
        b.sphere(X, Y + 0.01, Z, 0.075, 0.055, 0.06, 7, 4);
      } else {
        b.col('#d9b24a');
        b.push()
          .t(X, Y + 0.02, Z)
          .rx(1.2 + r.r(-0.2, 0.2));
        b.cyl(0, -0.1, 0, 0.022, 0.016, 0.2, 5);
        b.pop();
      }
    }
  b.solid(0, 0, 0, 0.6, 0.4, 0.4, { nocam: true });
  b.cast = cast;
  b.pop();
}
/** a low stand of crates with a hand-lettered price */
export function stand(b: Builder, x: number, y: number, z: number, yaw: number, kinds: string[], text: string) {
  b.push().t(x, y, z).ry(yaw);
  b.use(timber(), '#8a6a48');
  const W = kinds.length * 0.62;
  b.box(0, 0.36, -0.02, W, 0.03, 0.4);
  for (const s of [1, -1]) for (const q of [1, -1]) b.box(s * (W / 2 - 0.06), 0, q * 0.15 - 0.02, 0.05, 0.36, 0.05);
  kinds.forEach((k, i) => crate(b, (i - (kinds.length - 1) / 2) * 0.61, 0.39, 0, 0, k, i + 3));
  price(b, text, 0, 0.92, 0.06, 0.4, 0.24);
  b.use(timber(), '#8a6a48').box(0, 0.6, 0.04, 0.02, 0.24, 0.02);
  b.solid(0, 0, 0, W, 0.8, 0.46, { nocam: true });
  b.pop();
}
/** a card with a price or a remark, lit by the day. Lines are divided by | */
export function price(b: Builder, text: string, x: number, y: number, z: number, w = 0.36, h = 0.22, bg = '#f6ecd2', fg = '#7a2a20') {
  const L = text.split('|'),
    c = cut('price' + text + bg, w * 420, h * 420, (g, a, e) => {
      g.fillStyle = bg;
      g.fillRect(0, 0, a, e);
      const n = L.length + 0.75,
        one = L.length < 2;
      L.forEach((t, i) => {
        g.fillStyle = i ? '#3a3228' : fg;
        fit(g, t, a / 2, one ? e / 2 : (e * (i ? i + 1.12 : 0.7)) / n, a * 0.9, (e / n) * (i ? 0.84 : 1.06), F.mk);
      });
    });
  stick(b, c, x, y, z, w, h);
}
/**
 * The plate on the back of a car from `kit/cars.ts`, white on blue, with the builder where the car stands. Nobody in this state has one in front.
 * `half` is half the length of the car (`parkedCar(...).F`), `high` for a pickup or a wrecker
 */
export function plate(b: Builder, text: string, half: number, high = false) {
  const c = cut('plate' + text, 128, 62, (g, a, e) => {
    g.fillStyle = '#1f4a86';
    g.fillRect(0, 0, a, e);
    g.strokeStyle = '#eef2ee';
    g.lineWidth = 1.6;
    g.strokeRect(2.6, 2.6, a - 5.2, e - 5.2);
    g.fillStyle = '#f2f4ee';
    fit(g, 'MICHIGAN', a / 2, 13, a * 0.6, 13, F.ov, 800);
    fit(g, text, a / 2, 39, a * 0.84, 34, F.ov, 800);
  });
  b.push()
    .t(0, (high ? 0.42 : 0.3) + 0.15, -half - 0.1215)
    .ry(PI);
  stick(b, c, 0, 0, 0, 0.314, 0.149);
  b.pop();
}
/** a sandwich board on the pavement */
export function aboard(b: Builder, x: number, y: number, z: number, yaw: number, text: string, col = '#23302e') {
  b.push().t(x, y, z).ry(yaw);
  const L = text.split('|'),
    c = cut('aboard' + text, 200, 290, (g, w, h) => {
      g.fillStyle = col;
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#a07a4c';
      g.lineWidth = 14;
      g.strokeRect(0, 0, w, h);
      L.forEach((t, i) => {
        g.fillStyle = i ? '#f3ecd8' : '#f4cf7a';
        fit(g, t, w / 2, (h * (i + 0.85)) / (L.length + 0.7), w * 0.78, (h / (L.length + 0.7)) * (i ? 0.62 : 0.86), F.mk);
      });
    });
  for (const s of [1, -1]) {
    b.push();
    if (s < 0) b.ry(PI);
    b.t(0, 0, 0.17).rx(-0.2);
    b.use(timber(), '#7a5a38').box(0, 0.02, -0.02, 0.6, 0.9, 0.025);
    stick(b, c, 0, 0.47, 0.0, 0.56, 0.84);
    b.pop();
  }
  b.solid(0, 0, 0, 0.6, 0.9, 0.45, { nocam: true });
  b.pop();
}
/** a ladder from the ground at (x,z) leaning towards yaw, H high */
export function ladder(b: Builder, x: number, y: number, z: number, yaw: number, H: number, lean = 0.24, col = '#b89a6a') {
  b.push().t(x, y, z).ry(yaw).rx(lean);
  b.use(timber(), col);
  for (const s of [1, -1]) b.box(s * 0.21, 0, 0, 0.045, H, 0.07, { rot: true });
  for (let i = 0; i < Math.floor(H / 0.3); i++) b.box(0, 0.24 + i * 0.3, 0, 0.4, 0.035, 0.035);
  b.pop();
}
/** returnables, ten cents each: brown, green, one of them lying down */
export function bottles(b: Builder, x: number, y: number, z: number, n = 1, seed = 1) {
  const r = rng(seed * 31 + 7);
  b.use(mat(null, { rough: 0.18, metal: 0.1, env: 1.6, key: 'bottle' }));
  for (let i = 0; i < n; i++) {
    b.col(r.pick(['#3f7a4c', '#6a3f1c', '#8fb0a4']));
    b.push()
      .t(x + (i ? r.r(-0.16, 0.16) : 0), y, z + (i ? r.r(-0.16, 0.16) : 0))
      .ry(r() * 6);
    if (i % 3 === 2) b.t(0, 0.034, 0).rx(PI / 2);
    b.lathe(
      0,
      0,
      0,
      [
        [0.03, 0],
        [0.034, 0.01],
        [0.034, 0.13],
        [0.013, 0.19],
        [0.014, 0.235],
      ],
      8,
    );
    b.pop();
  }
}

// ---------------------------------------------------------------- paper
type Note = [key: string, bg: string, f: (g: G2, w: number, h: number) => void];
const lines = (g: G2, w: number, y: number, h: number, l: string[], font = F.mk, col = '#2c2a34', k = 0.84) => {
  g.fillStyle = col;
  l.forEach((t, i) => fit(g, t, w / 2, y + (h * (i + 0.5)) / l.length, w * k, (h / l.length) * 0.86, font, font === F.ov ? 700 : 400));
};
const NOTES: Note[] = [
  [
    'glove',
    '#f4efdc',
    (g, w, h) => {
      lines(g, w, h * 0.04, h * 0.24, ['Found']);
      g.fillStyle = '#7a4a3a';
      g.beginPath();
      g.ellipse(w / 2, h * 0.52, w * 0.17, h * 0.13, 0, 0, 7);
      for (let i = 0; i < 4; i++) g.ellipse(w * (0.38 + i * 0.08), h * 0.38, w * 0.036, h * 0.08, 0, 0, 7);
      g.ellipse(w * 0.27, h * 0.5, w * 0.04, h * 0.08, -0.7, 0, 7);
      g.fill();
      lines(g, w, h * 0.68, h * 0.28, ['one glove, left.', 'It waves.']);
    },
  ],
  ['piano', '#f6e2a0', (g, w, h) => lines(g, w, h * 0.06, h * 0.86, ['Piano', 'free', 'You carry it.', 'Third floor.'])],
  ['polka', '#e8b8a0', (g, w, h) => lines(g, w, h * 0.05, h * 0.9, ['Polka Hour', 'Sundays at 4', 'WMRW 1310', 'request line:', '555-0162'], F.ov)],
  ['tires', '#dfe6e2', (g, w, h) => lines(g, w, h * 0.05, h * 0.9, ['Snow tires', '4 for $60', 'or 3 for $50', 'Maki Towing'])],
  [
    'quilt',
    '#f0ece0',
    (g, w, h) => {
      const r = rng(2);
      for (let i = 0; i < 36; i++) {
        g.fillStyle = r.pick(['#a8342c', '#2f5a7a', '#d9a03a', '#4a6a44']);
        g.fillRect(w * 0.14 + (i % 6) * w * 0.12, h * 0.1 + Math.floor(i / 6) * h * 0.075, w * 0.11, h * 0.066);
      }
      lines(g, w, h * 0.6, h * 0.34, ['Quilt raffle', '50¢ a try'], F.cap, '#7a2a20');
    },
  ],
  ['sauna', '#d8e4c8', (g, w, h) => lines(g, w, h * 0.05, h * 0.9, ['Sauna Saturday', 'at the Ahos’', 'Bring a towel.', 'Bring wood.'])],
  ['bear', '#f4efdc', (g, w, h) => lines(g, w, h * 0.05, h * 0.9, ['To whoever', 'feeds the bear', 'behind the', 'bakery: STOP'])],
  ['choir', '#dcd6ea', (g, w, h) => lines(g, w, h * 0.05, h * 0.9, ['Choir needs', 'one bass.', 'We have', 'nine altos.'], F.cap, '#4a3a6a')],
  ['kittens', '#f6e6b8', (g, w, h) => lines(g, w, h * 0.05, h * 0.9, ['Kittens', 'were 6', 'now 1', '(he bites)'])],
  ['shovel', '#e6ecf0', (g, w, h) => lines(g, w, h * 0.05, h * 0.9, ['Will shovel', 'roofs', 'Not yours, Urho', '555-0177'])],
  ['clocks', '#f0e8d0', (g, w, h) => lines(g, w, h * 0.05, h * 0.9, ['Sunday 2 am', 'Clocks go back', 'one hour.', 'So do you?'], F.ov, '#7a2a20')],
];
const lanternBill = () =>
  cut('bill', 210, 300, (g, w, h) => {
    const q = g.createLinearGradient(0, 0, 0, h);
    q.addColorStop(0, '#23305a');
    q.addColorStop(0.7, '#8a5a6a');
    q.addColorStop(1, '#e8a05a');
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    const r = rng(35);
    for (let i = 0; i < 16; i++) {
      const x = r.r(18, w - 18),
        y = r.r(120, h - 60),
        k = r.r(5, 12);
      const e = g.createRadialGradient(x, y, 0, x, y, k * 2.6);
      e.addColorStop(0, 'rgba(255,214,130,.95)');
      e.addColorStop(1, 'rgba(255,170,80,0)');
      g.fillStyle = e;
      g.fillRect(x - 30, y - 30, 60, 60);
    }
    g.fillStyle = '#fff0cc';
    fit(g, 'Lantern', w / 2, 44, w * 0.86, 48, F.cap);
    fit(g, 'Night', w / 2, 88, w * 0.7, 48, F.cap);
    fit(g, 'Friday, October 24', w / 2, h - 40, w * 0.88, 23, F.ov, 800);
    fit(g, 'Main Street, at dusk', w / 2, h - 17, w * 0.8, 17, F.ov, 700);
  });
/** the cut of one notice. `k` runs through all there are; -1 is the bill for Lantern Night */
export const note = (k: number): Cut => {
  if (k < 0) return lanternBill();
  const [key, bg, f] = NOTES[k % NOTES.length];
  return cut('note' + key, 170, 220, (g, w, h) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    f(g, w, h);
    if (key === 'piano' || key === 'shovel' || key === 'tires') {
      /* a fringe of telephone numbers, some of them gone */
      g.fillStyle = 'rgba(0,0,0,.35)';
      for (let i = 0; i < 9; i++) g.fillRect((i * w) / 9, h * 0.88, 1.5, h * 0.12);
      g.globalCompositeOperation = 'destination-out';
      g.fillStyle = '#000';
      for (const i of [1, 4, 5, 8]) g.fillRect((i * w) / 9, h * 0.89, w / 9, h * 0.12);
      g.globalCompositeOperation = 'source-over';
    }
  });
};
/** papers round a telephone pole or a post of radius r: a few of them, each a little crooked, and the staples of all the others */
export function notices(b: Builder, x: number, y: number, z: number, r: number, seed: number, o: { yaw?: number; bill?: boolean; n?: number } = {}) {
  const q = rng(seed * 19 + 3);
  small(b, () => {
    for (let i = 0; i < (o.n ?? 3); i++) {
      const c = i === 1 && o.bill !== false ? note(-1) : note(seed * 3 + i),
        a = (o.yaw ?? 0) + (i - 1) * 1.75 + q.r(-0.25, 0.25),
        h = 0.36;
      b.push()
        .t(x, y + q.r(1.35, 1.75), z)
        .ry(a);
      b.t(0, 0, r + 0.012).rz(q.r(-0.07, 0.07));
      stick(b, c, 0, 0, 0, (h * c.w) / c.h, h);
      b.pop();
    }
  });
}
/** a cork board under a little roof, two sides */
export function noticeboard(w: World, x: number, y: number, z: number, yaw: number) {
  const b = w.b;
  b.push().t(x, y, z).ry(yaw);
  b.use(timber(), '#5a4632');
  for (const s of [1, -1]) b.box(s * 0.92, 0, 0, 0.1, 2.05, 0.1, { rot: true, solid: { nocam: true } });
  b.box(0, 0.86, 0, 1.76, 1.05, 0.06, { solid: { nocam: true } });
  b.use(mat('shingle'), '#5a4238');
  for (const s of [1, -1]) {
    b.push()
      .t(0, 2.1, s * 0.13)
      .rx(s * 0.6);
    b.box(0, 0, 0, 2.2, 0.05, 0.36);
    b.pop();
  }
  b.use(paint(), '#b08a58').box(0, 0.9, 0, 1.68, 0.97, 0.075);
  small(b, () => {
    for (const s of [0, 1]) {
      b.push().ry(s * PI);
      for (let i = 0; i < 7; i++) {
        const c = i === 3 ? note(-1) : note(i + s * 6);
        stick(
          b,
          c,
          -0.63 + (i % 4) * 0.42 + (i > 3 ? 0.2 : 0),
          i > 3 ? 1.12 : 1.6,
          0.042 + (i % 2) * 0.004,
          i === 3 ? 0.36 : 0.3,
          i === 3 ? 0.48 : 0.38,
        );
      }
      b.pop();
    }
  });
  w.obj.noticeboard = b.world(0, 1.4, 0.1);
  b.pop();
}
/** drawings on the pavement. `k`: 'hopscotch' | 'moth' | 'horse' | 'sun' | 'names' */
export function chalk(b: Builder, k: string, x: number, y: number, z: number, w: number, yaw = 0) {
  const c = cut('chalk' + k, 300, k === 'hopscotch' ? 720 : 300, (g, W, H) => {
    const r = rng(k.length * 5);
    g.lineCap = 'round';
    /* chalk skips over the grain of the stone */
    const ln = (p: number[][], c: string, lw = 7) => {
      for (let pass = 0; pass < 3; pass++) {
        g.strokeStyle = c;
        g.globalAlpha = 0.6;
        g.lineWidth = lw * r.r(0.6, 1);
        g.beginPath();
        p.forEach(([a, d], i) => (i ? g.lineTo(a + r.r(-1.6, 1.6), d + r.r(-1.6, 1.6)) : g.moveTo(a, d)));
        g.stroke();
      }
      g.globalAlpha = 1;
    };
    const ring = (x: number, y: number, R: number, c: string, lw = 7) =>
      ln(
        Array.from({ length: 19 }, (_, i) => [x + Math.cos((i / 18) * TAU) * R, y + Math.sin((i / 18) * TAU) * R]),
        c,
        lw,
      );
    if (k === 'hopscotch') {
      const box = (x: number, y: number, n: string) => {
        ln(
          [
            [x, y],
            [x + 86, y],
            [x + 86, y + 86],
            [x, y + 86],
            [x, y],
          ],
          '#f2f0e6',
        );
        g.fillStyle = '#f0b8c8';
        g.globalAlpha = 0.8;
        fit(g, n, x + 43, y + 46, 60, 56, F.mk);
        g.globalAlpha = 1;
      };
      let y = 620,
        n = 1;
      for (const two of [0, 0, 1, 0, 1, 0]) {
        if (two) {
          box(62, y, String(n++));
          box(150, y, String(n++));
        } else box(106, y, String(n++));
        y -= 90;
      }
      ring(150, 56, 46, '#f2f0e6');
      g.fillStyle = '#a8d0f0';
      fit(g, 'home', 150, 58, 70, 32, F.mk);
    } else if (k === 'moth') {
      for (const s of [1, -1]) {
        ln(
          [
            [150, 120],
            [150 + s * 60, 50],
            [150 + s * 126, 70],
            [150 + s * 110, 140],
            [150, 150],
          ],
          '#f4d48a',
          9,
        );
        ln(
          [
            [150, 150],
            [150 + s * 80, 176],
            [150 + s * 66, 236],
            [150, 196],
          ],
          '#f0b8c8',
          9,
        );
        ln(
          [
            [150, 100],
            [150 + s * 20, 60],
            [150 + s * 40, 48],
          ],
          '#f2f0e6',
          5,
        );
        ring(150 + s * 78, 96, 12, '#a8d0f0', 6);
      }
      ln(
        [
          [150, 96],
          [150, 220],
        ],
        '#f2f0e6',
        14,
      );
    } else if (k === 'horse') {
      g.fillStyle = '#f2f0e6';
      g.globalAlpha = 0.85;
      fit(g, 'No parking', 150, 60, 280, 60, F.mk);
      fit(g, 'horse', 150, 116, 180, 56, F.mk);
      g.globalAlpha = 1;
      ln(
        [
          [60, 250],
          [60, 190],
          [80, 170],
          [180, 170],
          [210, 140],
          [236, 146],
          [232, 170],
          [204, 186],
          [200, 250],
        ],
        '#a8d0f0',
        9,
      );
      ln(
        [
          [88, 250],
          [92, 196],
        ],
        '#a8d0f0',
        9,
      );
      ln(
        [
          [172, 250],
          [170, 196],
        ],
        '#a8d0f0',
        9,
      );
    } else if (k === 'sun') {
      ring(150, 150, 60, '#f4d48a', 10);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        ln(
          [
            [150 + Math.cos(a) * 78, 150 + Math.sin(a) * 78],
            [150 + Math.cos(a) * 118, 150 + Math.sin(a) * 118],
          ],
          '#f4d48a',
          9,
        );
      }
      ln(
        [
          [126, 160],
          [138, 176],
          [162, 176],
          [174, 160],
        ],
        '#f0b8c8',
        7,
      );
      ring(130, 136, 5, '#f0b8c8');
      ring(170, 136, 5, '#f0b8c8');
    } else {
      g.fillStyle = '#f2f0e6';
      g.globalAlpha = 0.85;
      ['Posy was here', 'and here', 'and up to here'].forEach((t, i) => fit(g, t, 150, 70 + i * 74, 270, 50, F.mk));
      g.globalAlpha = 1;
      ln(
        [
          [30, 262],
          [270, 256],
        ],
        '#f0b8c8',
        7,
      );
    }
  });
  b.push().t(x, y, z).ry(yaw);
  lay(b, c, 0, 0.006, 0, w, (w * c.h) / c.w);
  b.pop();
}

// ---------------------------------------------------------------- cloth
/** flags, banners, bunting, moved by the wind in the vertex shader. One mesh for each sheet of pictures they are painted on, which is nearly always one */
export class Cloths {
  private pages = new Map<number, { p: number[]; n: number[]; u: number[]; c: number[]; a: number[]; i: number[] }>();
  constructor(public w: World) {}
  /**
   * a piece of cloth with corners a (bottom left), b (bottom right), c (top right), d (top left), seen from the front.
   * `free(u, v)` says how loose it is at each point: 0 where it is tied
   */
  add(pt: THREE.Vector3[], cu: Cut | null, o: { tint?: string; nu?: number; nv?: number; free: (u: number, v: number) => number; sag?: number }) {
    /* what has no picture goes with the rest: every sheet has a white corner */
    const page = cu ? cu.page : (this.pages.keys().next().value ?? 0);
    let g = this.pages.get(page);
    if (!g) this.pages.set(page, (g = { p: [], n: [], u: [], c: [], a: [], i: [] }));
    const nu = o.nu ?? 8,
      nv = o.nv ?? 4,
      [A, B, C, D] = pt,
      t = new THREE.Color(o.tint || '#ffffff'),
      e1 = new THREE.Vector3().subVectors(B, A),
      e2 = new THREE.Vector3().subVectors(D, A),
      N = new THREE.Vector3().crossVectors(e1, e2).normalize(),
      b0 = g.p.length / 3,
      q = new THREE.Vector3(),
      s = new THREE.Vector3();
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const U1 = i / nu,
          V1 = j / nv;
        q.lerpVectors(A, B, U1);
        s.lerpVectors(D, C, U1);
        q.lerp(s, V1);
        q.y -= (o.sag ?? 0) * 4 * U1 * (1 - U1);
        g.p.push(q.x, q.y, q.z);
        g.n.push(N.x, N.y, N.z);
        g.c.push(t.r, t.g, t.b);
        g.u.push(cu ? cu.u0 + (cu.u1 - cu.u0) * U1 : WHITE[0], cu ? cu.v0 + (cu.v1 - cu.v0) * V1 : WHITE[1]);
        g.a.push(o.free(U1, V1), U1 * 3.1 + V1 * 0.7 + A.x * 0.7);
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const k = b0 + j * (nu + 1) + i;
        g.i.push(k, k + 1, k + nu + 2, k, k + nu + 2, k + nu + 1);
      }
    return this;
  }
  /** a flag on a pole: `at` is the top of the hoist, it flies towards yaw */
  flag(at: THREE.Vector3, yaw: number, L: number, H: number, cu: Cut) {
    const d = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(L),
      lo = at.clone();
    lo.y -= H;
    const e = lo.clone().add(d),
      f = at.clone().add(d);
    e.y -= L * 0.28;
    f.y -= L * 0.28;
    return this.add([lo, e, f, at.clone()], cu, { nu: 12, nv: 4, free: (u) => 0.16 * u * L });
  }
  build() {
    for (const [page, q] of this.pages) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(q.n, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(q.u, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(q.c, 3));
      g.setAttribute('aW', new THREE.Float32BufferAttribute(q.a, 2));
      g.setIndex(q.i);
      const m = new THREE.Mesh(g, clothMat(page));
      m.frustumCulled = false;
      m.receiveShadow = true;
      m.matrixAutoUpdate = false;
      this.w.scene.add(m);
    }
  }
}
const cm = new Map<number, THREE.Material>();
const clothMat = (page: number) => {
  let m = cm.get(page);
  if (m) return m;
  m = new THREE.MeshStandardMaterial({
    map: sheetTex(page),
    roughness: 0.9,
    metalness: 0,
    vertexColors: true,
    side: THREE.DoubleSide,
    alphaTest: 0.4,
  });
  patch(m, {});
  const was = m.onBeforeCompile,
    key = m.customProgramCacheKey;
  m.onBeforeCompile = (s, r) => {
    was.call(m, s, r);
    s.uniforms.uTime = U.uTime;
    s.uniforms.uWind = U.uWind;
    s.vertexShader = ('attribute vec2 aW;\n' + (/uniform float uTime/.test(s.vertexShader) ? '' : 'uniform float uTime;\n') + s.vertexShader).replace(
      '#include <begin_vertex>',
      `vec3 transformed=position;{float t=uTime*2.6,k=aW.x*(.7+.3*sin(uTime*.37+aW.y));
        transformed+=objectNormal*k*(sin(aW.y*2.3-t)+.45*sin(aW.y*4.1-t*1.7));transformed.y+=k*.22*sin(aW.y*1.7-t*.8);}`,
    );
  };
  m.customProgramCacheKey = () => key.call(m) + 'cloth';
  m.name = 'cloth' + page;
  cm.set(page, m);
  return m;
};
/** the flag of the country, as it hangs in every small town: no words needed */
export const oldGlory = () =>
  cut('flag', 266, 140, (g, w, h) => {
    for (let i = 0; i < 13; i++) {
      g.fillStyle = i % 2 ? '#ece6d8' : '#a83238';
      g.fillRect(0, (i * h) / 13, w, h / 13 + 0.6);
    }
    g.fillStyle = '#2c3560';
    g.fillRect(0, 0, w * 0.4, (h * 7) / 13);
    g.fillStyle = '#ece6d8';
    for (let r = 0; r < 9; r++)
      for (let c = 0; c < (r % 2 ? 5 : 6); c++) {
        g.beginPath();
        g.arc(w * 0.4 * ((c + (r % 2 ? 1 : 0.5)) / 6), ((h * 7) / 13) * ((r + 0.7) / 9.4), 1.9, 0, 7);
        g.fill();
      }
  });
/** the town's own flag, sewn by the school: a lake, a pier, a lantern */
export const townFlag = () =>
  cut('townflag', 220, 140, (g, w, h) => {
    g.fillStyle = '#1f3b58';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#2f6a78';
    g.fillRect(0, h * 0.6, w, h * 0.4);
    g.fillStyle = '#e8d8a8';
    g.fillRect(w * 0.1, h * 0.62, w * 0.5, 5);
    for (let i = 0; i < 5; i++) g.fillRect(w * (0.14 + i * 0.1), h * 0.62, 4, h * 0.2);
    g.fillStyle = '#ffcf6a';
    g.beginPath();
    g.arc(w * 0.64, h * 0.38, h * 0.16, 0, 7);
    g.fill();
    g.fillRect(w * 0.625, h * 0.1, 6, h * 0.14);
  });
/** a banner that could be read from the other end of the street */
export const bannerCut = (text: string, sub = '') =>
  cut('banner' + text + sub, 1000, 130, (g, w, h) => {
    g.fillStyle = '#efe4c6';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#c8502f';
    for (let i = 0; i < 40; i++) {
      g.beginPath();
      g.moveTo((i * w) / 40, h);
      g.lineTo(((i + 0.5) * w) / 40, h - 14);
      g.lineTo(((i + 1) * w) / 40, h);
      g.fill();
    }
    g.fillStyle = '#7a2a20';
    fit(g, text, w / 2, sub ? h * 0.38 : h * 0.46, w * 0.9, sub ? 76 : 96, F.cap);
    g.fillStyle = '#23405e';
    if (sub) fit(g, sub, w / 2, h * 0.74, w * 0.8, 28, F.ov, 800);
    for (const x of [70, w - 70]) {
      const q = g.createRadialGradient(x, h * 0.42, 2, x, h * 0.42, 40);
      q.addColorStop(0, '#ffcf6a');
      q.addColorStop(0.5, '#e8903a');
      q.addColorStop(1, 'rgba(232,144,58,0)');
      g.fillStyle = q;
      g.fillRect(x - 44, 0, 88, h - 16);
    }
  });

// ---------------------------------------------------------------- the clock on its post, the blinking light
/** a white dial with dots for numbers. `hm` in hours: 15.5 is half past three */
export const clockFace = (hm: number, rim = '#22302c') =>
  cut('clock' + hm.toFixed(2) + rim, 150, 150, (g, a) => {
    g.fillStyle = rim;
    g.fillRect(0, 0, a, a);
    g.fillStyle = '#fbf4dc';
    g.beginPath();
    g.arc(a / 2, a / 2, a * 0.46, 0, 7);
    g.fill();
    g.fillStyle = '#23302e';
    for (let i = 0; i < 12; i++) {
      const q = (i / 12) * TAU;
      g.beginPath();
      g.arc(a / 2 + Math.sin(q) * a * 0.39, a / 2 - Math.cos(q) * a * 0.39, i % 3 ? 2.4 : 5, 0, 7);
      g.fill();
    }
    g.strokeStyle = '#23302e';
    g.lineCap = 'round';
    for (const [t, l, w] of [
      [(hm % 12) / 12, 0.22, 7],
      [hm % 1, 0.34, 4.5],
    ]) {
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(a / 2, a / 2);
      g.lineTo(a / 2 + Math.sin(t * TAU) * a * l, a / 2 - Math.cos(t * TAU) * a * l);
      g.stroke();
    }
  });
/** a clock with four faces that shows the right time. `hm` like 15.5 for half past three */
export function postClock(w: World, x: number, y: number, z: number, hm: number, on: boolean) {
  const b = w.b,
    G = glowsOf(w);
  b.push().t(x, y, z);
  b.use(iron(), '#22302c');
  b.cyl(0, 0, 0, 0.17, 0.12, 0.5, 10, { solid: { nocam: true } });
  b.cyl(0, 0.5, 0, 0.07, 0.055, 2.4, 9, { cap: false });
  b.box(0, 2.86, 0, 0.7, 0.7, 0.7, { r: 0.05 });
  b.cyl(0, 3.56, 0, 0.36, 0.04, 0.26, 4);
  const face = clockFace(hm);
  const l = w.light(0, 3.2, 0, '#ffe2a8', 0, 3, { tag: 'clock', noPool: true });
  l.on = on;
  for (let i = 0; i < 4; i++) {
    b.push().ry((i * PI) / 2);
    stick(b, face, 0, 3.21, 0.352, 0.62, 0.62);
    if (on) G.panel(l, b, '#ffffff', 1.05, (q) => q.pic(0, 3.21, 0.356, 0.62, 0.62), { cut: face });
    b.pop();
  }
  const p = b.world(0, 3.2, 0);
  b.pop();
  if (on) G.halo(l, p, 2.2, '#ffd890', 0.4);
  return l;
}
/** the only traffic light in town. It has been blinking yellow since the mill closed. Hangs on a wire at (x, z) */
export function blinker(w: World, x: number, y: number, z: number, on: boolean): LightDef {
  const b = w.b,
    G = glowsOf(w);
  b.use(paint(), '#c8962a');
  b.box(x, y, z, 0.3, 0.34, 0.3, { r: 0.03 });
  b.use(iron(), '#2a2e2c');
  b.bar(x, y + 0.34, z, x, y + 0.7, z, 0.014, 5);
  const l = w.light(0, 0, 0, '#ffb02a', 9, 9, { tag: 'blinker', fl: 'pulse', noPool: false });
  l.p.set(x, y - 0.1, z);
  l.on = on;
  for (let i = 0; i < 4; i++) {
    b.push()
      .t(x, y + 0.17, z)
      .ry((i * PI) / 2);
    b.use(iron(), '#2a2e2c');
    b.cyl(0, 0.02, 0.2, 0.12, 0.12, 0.012, 9);
    b.push()
      .t(0, 0, 0.152)
      .rx(PI / 2);
    b.use(paint(), '#5a4212').cyl(0, 0, 0, 0.1, 0.1, 0.01, 14);
    G.panel(l, b, '#ffb02a', 4, (q) => q.cyl(0, 0.004, 0, 0.1, 0.1, 0.01, 14));
    b.pop();
    b.pop();
  }
  G.halo(l, new THREE.Vector3(x, y + 0.17, z), 2.6, '#ffb02a', 0.7);
  return l;
}
/** a bench out of one log, with something cut into it. `text` lines are divided by | */
export function logBench(b: Builder, x: number, y: number, z: number, yaw: number, text = '') {
  b.push().t(x, y, z).ry(yaw);
  b.use(mat('bark'), '#8a7a68');
  for (const s of [1, -1]) {
    b.push()
      .t(s * 0.62, 0.17, 0)
      .rx(PI / 2);
    b.cyl(0, -0.2, 0, 0.17, 0.17, 0.4, 9);
    b.pop();
  }
  b.use(timber(), '#b89468');
  b.box(0, 0.32, 0, 1.8, 0.12, 0.42, { r: 0.03 });
  b.push().t(0, 0.42, -0.2).rx(-0.2);
  b.box(0, 0, 0, 1.7, 0.42, 0.07, { r: 0.02 });
  if (text) {
    const L = text.split('|'),
      c = cut('carved' + text, 420, 100, (g, w, h) => {
        g.fillStyle = 'rgba(58,34,16,.95)';
        L.forEach((t, i) => fit(g, t, w / 2, (h * (i + 0.55)) / L.length, w * 0.94, (h / L.length) * 0.78, F.cp, 700));
      });
    stick(b, c, 0, 0.23, 0.037, 1.5, 0.357);
  }
  b.pop();
  b.solid(0, 0, 0, 1.8, 0.8, 0.5, { nocam: true });
  b.pop();
}
void lay;
