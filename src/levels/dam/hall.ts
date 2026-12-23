// The visitors' gallery, which is cheerful, and the hall below it, which is not trying to be anything.
import * as THREE from 'three';
import { mat } from '../../gfx/materials';
import { Builder } from '../../gfx/builder';
import * as N from '../../kit/int';
import { paint } from '../../kit/signs';
import { lerp, PI, rng, TAU, V } from '../../core/util';
import { aluM, chromeM, clothM, darkM, floorLight, jars, metalM, mover, paintM, paneM, part, softM, wheel, woodM } from '../works/kit';
import * as Q from '../works/props';
import { hat } from './rooms';
import { boardM, conM, hide, portholes, raw, type Ctx } from './shared';
const H = 3,
  Y = -4;
// ---------------------------------------------------------------- "The Dam and You"
export function gallery(C: Ctx) {
  const { w, b, O, leds, dials, paper } = C;
  /* the long window */
  b.use(paintM(), '#3f6a58');
  b.box(0, 0, 5.98, 16.8, 0.95, 0.12);
  b.col('#2f5244');
  b.box(0, 0, 5.9, 16.8, 0.14, 0.05);
  b.use(paintM(), '#c9c3a2');
  b.box(0, 2.55, 5.98, 16.8, 0.45, 0.12);
  b.use(metalM(), '#4a5e54');
  for (let i = 0; i <= 8; i++) b.box(-8.4 + i * 2.1, 0.93, 5.98, 0.07, 1.66, 0.1);
  b.box(0, 0.95, 5.95, 16.8, 0.05, 0.2, { r: 0.01 });
  b.box(0, 2.5, 5.96, 16.8, 0.06, 0.14, { r: 0.01 });
  b.cast = false;
  b.use(mat(null, { rough: 0.05, transparent: true, opacity: 0.07, env: 1.6, key: 'ctlglass' }), '#b8d0c8');
  b.pic(0, 1.76, 5.985, 16.8, 1.58);
  b.cast = true;
  w.phys.box(0, 5.98, 16.8, 0.12, 0, 3, 0, { nocam: false });
  b.use(chromeM(), '#c8a458');
  b.bar(-8.2, 1.02, 5.72, 8.2, 1.02, 5.72, 0.019, 8);
  for (let i = 0; i < 9; i++) b.bar(-8 + i * 2, 1.02, 5.72, -8 + i * 2, 0.96, 5.92, 0.011, 5);
  /* a green band round the room, so that it is a different place */
  b.use(paintM(), '#3f6a58');
  for (const [x0, x1] of [
    [-8.32, -7.08],
    [-4.92, 4.92],
    [7.08, 8.32],
  ]) {
    b.box((x0 + x1) / 2, 0.13, 1.486, x1 - x0, 0.8, 0.012);
    b.col('#c8a04a');
    b.box((x0 + x1) / 2, 0.93, 1.487, x1 - x0, 0.03, 0.015);
    b.col('#3f6a58');
  }
  for (const s of [1, -1]) {
    b.box(s * 8.314, 0.13, 4.35, 0.012, 0.8, 3.2);
    b.box(s * 8.314, 0.13, 1.58, 0.012, 0.8, 0.2);
  }
  /* four things worth knowing, on the way from the first door to the second */
  [-5.6, -3.45, 2.75, 5.35].forEach((x, i) => {
    b.push().t(x, 0, 5.52).ry(PI);
    b.use(metalM(), '#4a5e54');
    for (const s of [1, -1]) b.bar(s * 0.28, 0, 0, s * 0.28, 0.92, -0.02, 0.018, 7);
    b.push().t(0, 0.98, 0.02).rx(-0.78);
    b.use(woodM(), '#6a4a2c');
    b.box(0, -0.2, -0.012, 0.86, 0.42, 0.024, { r: 0.006 });
    paper.pic(b, 'read' + i, 0, 0.01, 0.0135, 0.8);
    b.pop();
    b.pop();
    w.phys.box(x, 5.52, 0.7, 0.16, 0, 1.1, 0, { nocam: true });
  });
  O.boards = [-5.6, -3.45, 2.75, 5.35].map((x) => V(x, 1.05, 5.35));
  model(C);
  /* ---- a fish with a hole where the face goes */
  const cut = mat(null, { map: paper.t, alphaTest: 0.5, rough: 0.85, side: THREE.DoubleSide, key: 'cutout' }),
    gx = -7.25,
    gz = 3.5,
    gy = 2.55;
  b.push().t(gx, 0, gz).ry(gy);
  paper.pic(b, 'cutout', 0, 0.875, 0, 1.15, { m: cut });
  paper.pic(b, 'cutout', 0, 0.875, -0.018, 1.15, { m: cut, tint: '#6a5236' });
  b.use(woodM(), '#8a6a44');
  b.bar(-0.38, 1.15, -0.03, -0.42, 0, -0.42, 0.016, 5);
  b.bar(0.38, 1.15, -0.03, 0.42, 0, -0.42, 0.016, 5);
  b.box(-0.05, 0, -0.32, 0.36, 0.22, 0.22);
  const eye = b.world(-0.029, 1.13, -0.07);
  b.solid(0, 0, 0, 1.05, 1.0, 0.06, { nocam: true });
  b.pop();
  O.gus = V(gx, 1.2, gz);
  hide(w, -7.7, 4.1, gy, true, 'behind', { eye, turn: 0.8, shift: 0.05 });
  /* ---- one child, one bulb */
  b.push().t(4.05, 0, 5.1).ry(PI);
  b.use(woodM(), '#3f6a58');
  b.box(0, 0, 0, 0.62, 0.86, 0.46, { r: 0.012, solid: { nocam: true } });
  b.use(woodM(), '#6a4a2c');
  b.box(0, 0.86, 0, 0.68, 0.035, 0.52, { r: 0.01 });
  b.use(darkM(), '#23211d');
  b.cyl(-0.18, 0.895, -0.05, 0.075, 0.07, 0.05, 16);
  b.use(paneM(), '#d8e8e8');
  b.sphere(-0.18, 1.03, -0.05, 0.075, 0.09, 0.075, 14, 9);
  dials.round(b, 0.13, 1.02, -0.09, 0.1, 41, { red: 0.82, d: 0.04 });
  b.use(darkM(), '#23211d');
  b.box(0.13, 0.895, -0.11, 0.24, 0.24, 0.04, { r: 0.01 });
  paper.pic(b, 'turn', 0, 0.62, 0.2365, 0.42);
  b.use(chromeM(), '#b8b4a4');
  b.push()
    .t(0.35, 0.6, 0.02)
    .rz(-PI / 2);
  b.cyl(0, -0.04, 0, 0.03, 0.03, 0.06, 10);
  b.pop();
  const cp = b.world(0.4, 0.6, 0.02),
    bp = b.world(-0.18, 1.03, -0.05);
  b.pop();
  const crank = part(w, cp.x, cp.y, cp.z, (q) => {
    q.use(chromeM(), '#b8b4a4');
    q.bar(0, 0, 0, 0, 0.16, 0, 0.011, 6);
    q.use(woodM(), '#a83a2c');
    q.push()
      .t(0, 0.16, 0)
      .rz(PI / 2);
    q.cyl(0, 0, 0, 0.018, 0.018, 0.1, 10);
    q.pop();
  });
  const bulb = part(w, bp.x, bp.y, bp.z, (q) => {
    q.use(new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd890').multiplyScalar(4) }));
    q.sphere(0, -0.01, 0, 0.03, 0.036, 0.03, 10, 8);
  });
  /** `push(x)` gives it a turn; it runs down by itself. `v` is how fast it turns, 0..1 */
  O.crank = {
    v: 0,
    push(x = 0.35) {
      O.crank.v = Math.min(1, O.crank.v + x);
    },
    p: V(3.95, 0.9, 4.75),
    light: w.light(bp.x, bp.y + 0.1, bp.z - 0.2, '#ffd890', 5, 3.5, { tag: 'crank', mesh: bulb.children[0].children[0] as THREE.Mesh }),
  };
  O.crank.light.on = false;
  w.ups.push((dt) => {
    const c = O.crank;
    c.v = Math.max(0, c.v - dt * 0.22);
    crank.rotation.x += dt * c.v * 11;
    c.light.i = 5 * c.v * c.v;
    c.light.on = c.v > 0.12;
    dials.set(41, c.v * 0.86, c.v * 0.04);
  });
  /* ---- look, but only for ten cents */
  b.push().t(-1.95, 0, 5.35);
  b.use(metalM(), '#4a5e54');
  b.cyl(0, 0, 0, 0.17, 0.12, 0.05, 16);
  b.cyl(0, 0.05, 0, 0.045, 0.04, 1.0, 12);
  b.box(0, 0.86, -0.04, 0.14, 0.2, 0.12, { r: 0.02 });
  b.use(darkM(), '#141311');
  b.box(0, 1.0, -0.102, 0.03, 0.004, 0.004);
  b.push().t(0, 1.17, 0).ry(-0.9).rx(-0.16);
  b.use(metalM(), '#8a9a90');
  b.box(0, -0.07, 0, 0.27, 0.15, 0.24, { r: 0.05 });
  for (const s of [1, -1]) {
    b.push()
      .t(s * 0.07, 0, -0.18)
      .rx(PI / 2);
    b.use(darkM(), '#1c1a18');
    b.cyl(0, 0, 0, 0.034, 0.04, 0.09, 12);
    b.cyl(0, 0.28, 0, 0.055, 0.06, 0.06, 14);
    b.use(chromeM(), '#5a7a8a');
    b.cyl(0, 0.342, 0, 0.05, 0.05, 0.002, 14);
    b.pop();
  }
  b.pop();
  b.solid(0, 0, 0, 0.3, 1.2, 0.3, { nocam: true });
  b.pop();
  O.glasses = V(-1.95, 1.2, 5.15);
  /* ---- a bench over the two pipes, the best seat in the building in January */
  for (const [x, e, c] of [
    [0.3, -2.1, '#4f7a72'],
    [0.8, 2.9, '#8a5236'],
  ] as [number, number, string][]) {
    b.use(metalM(), c);
    b.tube(
      [
        [x, 0.27, 1.5],
        [x, 0.27, 1.72],
        [x + Math.sign(e) * 0.1, 0.27, 1.8],
        [x + Math.sign(e) * 0.3, 0.27, 1.82],
        [e, 0.27, 1.82],
        [e + Math.sign(e) * 0.12, 0.2, 1.82],
        [e + Math.sign(e) * 0.14, -0.05, 1.82],
      ],
      0.18,
      12,
      false,
    );
  }
  b.use(woodM(), '#a87a4a');
  for (let i = 0; i < 5; i++) b.box(0.4, 0.485, 1.6 + i * 0.095, 4.7, 0.028, 0.078, { r: 0.006 });
  b.use(metalM(), '#3f4a44');
  for (const x of [-1.85, -0.5, 0.55, 1.4, 2.65]) {
    b.box(x, 0, 1.6, 0.04, 0.485, 0.03);
    b.box(x, 0, 2.02, 0.04, 0.485, 0.03);
  }
  w.phys.box(0.4, 1.8, 4.75, 0.52, 0, 0.51, 0, { nocam: true });
  b.push().t(0.4, 0.74, 1.4875);
  paper.pic(b, 'bench', 0, 0, 0.008, 0.52);
  b.pop();
  O.bench = V(0.4, 0.55, 1.85);
  /* on the wall: how it began, who it is for */
  b.push().t(-3.95, 1.72, 1.482);
  b.use(woodM(), '#4a3020');
  b.box(-0.05, -0.36, 0.006, 1.1, 0.7, 0.02);
  paper.pic(b, 'crew51', -0.05, 0, 0.0175, 1.04);
  paper.pic(b, 'gus1', 1.02, 0.02, 0.006, 0.52, { curl: 0.01 });
  b.pop();
  O.crew51 = V(-4.0, 1.7, 1.6);
  /* say something nice */
  b.push().t(3.55, 0, 1.74);
  b.use(woodM(), '#6a4a2c');
  b.box(0, 0, 0, 0.42, 0.9, 0.3, { r: 0.008, solid: { nocam: true } });
  b.push().t(0, 0.98, 0.02).rx(0.4);
  b.box(0, -0.02, 0, 0.54, 0.03, 0.42, { r: 0.008 });
  b.use(darkM(), '#3f2a1c');
  b.box(0, 0.01, 0, 0.42, 0.012, 0.32);
  paper.flat(b, 'comments', 0, 0.0232, 0, 0, 0.39);
  b.use(darkM(), '#1c1a18');
  b.bar(0.24, 0.018, -0.04, 0.22, 0.018, 0.1, 0.005, 5);
  b.pop();
  Q.sag(b, [0.24, 1.02, -0.05], [0.2, 0.86, 0.155], 0.1, 0.002, '#8a8a80');
  b.pop();
  O.comments = V(3.55, 1.05, 1.85);
  /* chairs for a class that comes on Thursday, and the machine that shows them the picture */
  b.push().t(7.4, 0, 3.35).ry(-2.35);
  b.use(metalM(), '#4a5e54');
  b.box(0, 0, 0, 0.95, 0.96, 0.42, { r: 0.01, solid: { nocam: true } });
  b.col('#3f5248');
  for (const s of [1, -1]) b.box(s * 0.235, 0.12, 0.212, 0.44, 0.76, 0.01);
  b.use(darkM(), '#6a5a48');
  b.box(-0.1, 0.96, 0, 0.44, 0.2, 0.26, { r: 0.02 });
  b.use(chromeM(), '#8a8a7c');
  b.push()
    .t(-0.32, 1.06, 0)
    .rz(PI / 2);
  b.cyl(0, 0, 0, 0.045, 0.05, 0.13, 14);
  b.pop();
  b.use(darkM(), '#23211d');
  for (let i = 0; i < 5; i++) b.box(-0.1, 0.99 + i * 0.03, 0.131, 0.34, 0.01, 0.002);
  b.use(paintM(), '#e4dcc8');
  b.cyl(0.32, 0.96, 0.02, 0.05, 0.05, 0.16, 12);
  b.pop();
  O.projector = V(7.3, 1.1, 3.2);
  hide(w, 7.7, 4.1, PI + 0.8, true, 'behind', { eye: V(7.72, 1.0, 3.86) });
  for (let i = 0; i < 7; i++) {
    b.push()
      .t(8.18 - i * 0.05, 0, 4.9 - i * 0.02)
      .ry(-PI / 2)
      .rx(-0.1);
    b.use(metalM(), i % 2 ? '#8a5236' : '#4a6a5c');
    b.box(0, 0.02, 0, 0.36, 0.72, 0.018, { r: 0.006 });
    b.pop();
  }
  w.phys.box(8.02, 4.85, 0.42, 0.5, 0, 0.75, 0, { nocam: true });
  /* where his voice comes from */
  b.use(paintM(), '#c9c3a2');
  b.box(0, 2.62, 5.89, 0.5, 0.26, 0.08, { r: 0.012 });
  b.use(darkM(), '#23211d');
  for (let i = 0; i < 7; i++) b.box(0, 2.655 + i * 0.03, 5.848, 0.4, 0.01, 0.003);
  O.speaker = V(0, 2.7, 5.8);
  /* hats for people who were promised a hat */
  b.use(woodM(), '#6a4a2c');
  b.box(4.32, 1.62, 1.496, 0.98, 0.1, 0.022, { r: 0.004 });
  for (const x of [4.0, 4.32, 4.64]) b.bar(x, 1.67, 1.505, x, 1.69, 1.6, 0.009, 6);
  paper.pic(b, 'hats', 4.32, 1.9, 1.489, 0.5);
  const visitors = (q: Builder, c: string) => {
    q.push().rx(1.38);
    hat(q, 0, 0, 0, 0, c);
    q.push().t(0, 0.079, 0.1335).rx(-0.62);
    paper.pic(q, 'visitor', 0, 0, 0, 0.086);
    q.pop();
    q.pop();
  };
  b.at(4.0, 1.6, 1.515, 0, () => visitors(b, '#e8e2d0'));
  b.at(4.32, 1.6, 1.515, 0, () => visitors(b, '#c8602f'));
  /* the third one is by itself: on Thursday somebody else has it on */
  O.hardhat = part(w, 4.64, 1.6, 1.515, (q) => visitors(q, '#f0c020'));
  O.hardhatAt = V(4.5, 1.6, 1.7);
  Q.wallSwitch(b, -4.7, 1.25, 1.49, true);
  O.galLamps = jars(
    w,
    [
      [-5.6, H, 3.5],
      [0, H, 3.7],
      [5.6, H, 3.5],
    ],
    { c: '#ffdca0', i: 5.5, r: 5.6, tag: 'gal', floor: 0, size: 3, bright: 0.13, k: 2.4 },
  );
  leds.set(6, 0.3);
  leds.set(7, 0);
}
/** Marrow at one to six hundred, with felt for grass. Under a clear box, because of Toby */
function model({ w, b, O, leds, paper }: Ctx) {
  const X = 0,
    Z = 5.02,
    T = 0.76;
  b.push().t(X, 0, Z).ry(PI);
  /* table with a cloth down to the floor: there is room for one behind it */
  b.use(woodM(), '#6a4a2c');
  b.box(0, T - 0.05, 0, 2.3, 0.05, 1.12, { r: 0.012 });
  for (const s of [1, -1]) for (const q of [1, -1]) b.box(s * 1.05, 0, q * 0.48, 0.07, T - 0.05, 0.07);
  b.use(mat('curtain', { rough: 1, side: THREE.DoubleSide }), '#3f6a58');
  for (const [ax, az, bx, bz] of [
    [-1.1, 0.505, 1.1, 0.505],
    [1.1, 0.505, 1.1, -0.505],
    [-1.1, -0.505, -1.1, 0.505],
  ])
    b.surf(
      Math.round(Math.hypot(bx - ax, bz - az) * 22),
      2,
      (u, v) => {
        const k = 0.022 * Math.sin(u * Math.hypot(bx - ax, bz - az) * 44) * (1 - v * 0.6),
          nx = Math.abs(bz - az) > 0.1 ? Math.sign(ax) : 0,
          nz = nx ? 0 : 1;
        /* a hand's width short, so that whoever lies under there can see feet */
        return [lerp(ax, bx, u) + nx * k, 0.15 + v * (T - 0.19), lerp(az, bz, u) + nz * k];
      },
      { us: 2, vs: 1 },
    );
  b.solid(0, 0, 0, 2.3, 1.12, 1.12, { nocam: true });
  /* the ground */
  const lake = (x: number, z: number) => {
      const a = Math.hypot((x - 0.42) / 0.5, (z + 0.06) / 0.33);
      return Math.max(0, 1 - a);
    },
    h = (x: number, z: number) => {
      const e = Math.max(Math.abs(x) / 1.08, Math.abs(z) / 0.5),
        m = 0.07 * Math.max(0, Math.sin(x * 5.1 + 1.3) * Math.cos(z * 6.3) + 0.35) * (Math.abs(x + 0.45) < 0.42 ? 0.15 : 1);
      return lerp(0.028 + m - Math.min(0.06, lake(x, z) * 0.35), 0.03, Math.pow(e, 9));
    };
  b.use(clothM(), '#6f9550');
  b.surf(
    44,
    20,
    (u, v) => {
      const x = lerp(-1.08, 1.08, u),
        z = lerp(0.5, -0.5, v);
      return [x, T + h(x, z), z];
    },
    { us: 16, vs: 8 },
  );
  b.use(mat(null, { rough: 0.16, metal: 0.05, key: 'toywater' }), '#2f6a8a');
  b.push()
    .t(0.42, T + 0.026, -0.06)
    .s(0.52, 1, 0.345);
  b.cyl(0, 0, 0, 1, 1, 0.001, 36, { cap: true });
  b.pop();
  /* the wall that made up its mind */
  b.use(paintM(), '#e8e4d8');
  b.surf(
    14,
    3,
    (u, v) => {
      const a = lerp(-0.6, 0.6, u),
        x = 0.86 + 0.05 * Math.cos(a * 2.2),
        z = -0.06 + a * 0.34,
        q = v < 0.4 ? [0.05, 0] : v < 0.7 ? [0.0, 0.09] : v < 0.99 ? [-0.02, 0.09] : [-0.02, 0];
      return [x + q[0], T + 0.02 + q[1], z];
    },
    { flip: false },
  );
  b.box(0.94, T + 0.02, 0.0, 0.08, 0.05, 0.14);
  /* the new town: every street has its own lamp */
  const r = rng(52),
    col = ['#e8d8b0', '#b8d0c8', '#e8b89a', '#d8c87a', '#c8d8e0', '#e4dcd0'];
  const house = (x: number, z: number, yaw: number, s: number, c: string) => {
    b.push()
      .t(x, T + h(x, z), z)
      .ry(yaw);
    b.use(paintM(), c);
    b.box(0, 0, 0, s, s * 0.62, s * 0.74);
    b.use(paintM(), r.pick(['#a83a2c', '#4a5a50', '#6a4a34']));
    b.push().t(0, s * 0.62, 0);
    b.prism(
      [
        [-s * 0.58, 0],
        [s * 0.58, 0],
        [0, s * 0.42],
      ],
      -s * 0.42,
      s * 0.42,
    );
    b.pop();
    b.pop();
  };
  b.use(paintM(), '#4a4a44');
  for (const z of [-0.22, 0.02, 0.26]) b.box(-0.55, T + 0.028, z, 0.86, 0.004, 0.035);
  b.box(-0.55, T + 0.0285, 0.02, 0.035, 0.004, 0.52);
  for (let i = 0; i < 6; i++)
    for (const z of [-0.29, -0.15, 0.09, 0.19, 0.33]) {
      if (r() < 0.22 || Math.abs(-0.93 + i * 0.15 + 0.55) < 0.05) continue;
      house(-0.93 + i * 0.15 + r.r(-0.012, 0.012), z, r.r(-0.08, 0.08), r.r(0.062, 0.082), r.pick(col));
    }
  /* a church, and a water tower with a fish on it */
  house(-0.17, 0.1, PI / 2, 0.1, '#f0ece0');
  b.use(paintM(), '#f0ece0');
  b.box(-0.17, T + 0.03, 0.17, 0.035, 0.13, 0.035);
  b.use(paintM(), '#4a5a50');
  b.cyl(-0.17, T + 0.16, 0.17, 0.028, 0.0, 0.07, 6);
  b.use(paintM(), '#d8e0dc');
  for (let i = 0; i < 4; i++) b.bar(-1.0 + Math.sin(i * 1.57) * 0.03, T + 0.03, -0.36 + Math.cos(i * 1.57) * 0.03, -1.0, T + 0.17, -0.36, 0.003, 4);
  b.sphere(-1.0, T + 0.2, -0.36, 0.045, 0.036, 0.045, 12, 8);
  for (let i = 0; i < 46; i++) {
    const x = r.r(-1.04, 1.04),
      z = r.r(-0.46, 0.46);
    if (lake(x, z) > 0 || (x < -0.08 && x > -1.02 && Math.abs(z) < 0.4) || x > 0.8) continue;
    const y = T + h(x, z) - 0.004,
      s = r.r(0.8, 1.25);
    if (r() < 0.55) {
      /* firs, in two tiers */
      b.use(softM(), r.pick(['#2f5232', '#3a5f3a', '#2c4a34']));
      b.cyl(x, y + 0.008 * s, z, 0.02 * s, 0.006 * s, 0.03 * s, 7);
      b.cyl(x, y + 0.028 * s, z, 0.015 * s, 0.0008, 0.034 * s, 7);
    } else {
      b.use(woodM(), '#5a4632');
      b.cyl(x, y, z, 0.0032, 0.0026, 0.026 * s, 5, { cap: false });
      b.use(softM(), r.pick(['#c8702c', '#d8a03a', '#a8482c', '#b88a38']));
      b.sphere(x, y + 0.038 * s, z, 0.016 * s, 0.019 * s, 0.016 * s, 7, 5);
      b.sphere(x + 0.009 * s, y + 0.03 * s, z + 0.005 * s, 0.011 * s, 0.012 * s, 0.011 * s, 6, 4);
    }
  }
  const lamp = (x: number, z: number, g: number, k = 2.6) => {
    b.use(darkM(), '#23211d');
    b.box(x, T + 0.03, z, 0.004, 0.075, 0.004);
    b.push().t(x, T + 0.108, z);
    leds.put(b, 0, 0, 0.004, 0.013, 0.013, '#ffc870', k, { g, d: 0.009 });
    b.pop();
  };
  for (let i = 0; i < 7; i++) for (const z of [-0.196, 0.044, 0.284]) lamp(-0.94 + i * 0.13, z, 6);
  /* one more. It is not on the plan, and it is not on the land */
  b.push()
    .t(0.36, T + 0.0285, -0.02)
    .rx(-PI / 2);
  leds.put(b, 0, 0, 0, 0.02, 0.02, '#ffd890', 3.2, { g: 7, d: 0.001 });
  leds.put(b, 0, 0, 0, 0.055, 0.055, '#6fb0a8', 0.55, { g: 7, d: 0.0006 });
  b.pop();
  O.lakeLamp = b.world(0.36, T + 0.05, -0.02);
  /* a box over it */
  b.cast = false;
  b.use(paneM(), '#c8dcdc');
  b.box(0, T + 0.02, 0, 2.2, 0.34, 1.02);
  b.cast = true;
  b.use(aluM(), '#b8b4a4');
  for (const s of [1, -1]) {
    b.box(0, T, s * 0.515, 2.24, 0.035, 0.018);
    b.box(s * 1.11, T, 0, 0.018, 0.035, 1.04);
    for (const q of [1, -1]) b.box(s * 1.105, T, q * 0.51, 0.014, 0.37, 0.014);
  }
  /* the button that everybody has pressed */
  b.push().t(0, T - 0.09, 0.59);
  b.use(metalM(), '#c8a04a');
  b.box(0, -0.06, 0, 0.62, 0.12, 0.04, { r: 0.01 });
  paper.pic(b, 'press', 0.09, 0, 0.0215, 0.4);
  b.use(darkM(), '#a82c1c');
  b.push()
    .t(-0.23, 0, 0.018)
    .rx(PI / 2);
  b.cyl(0, 0, 0, 0.036, 0.032, 0.026, 18);
  b.pop();
  b.pop();
  O.button = b.world(-0.23, T - 0.05, 0.68);
  O.model = b.world(0, T + 0.1, 0.5);
  b.pop();
  hide(w, 0, 4.16, PI, true, 'under', { eye: V(0, 0.12, 4.86) });
}
// ---------------------------------------------------------------- four ladies and nobody to talk to
export function hall(C: Ctx) {
  const { w, b, O, leds, dials, paper, plan } = C,
    form = boardM(),
    K = conM(),
    tile = mat('tile');
  N.floor(w, -17, 6, 17, 27.2, Y, mat('lino'), '#86907c');
  /* ---- the shell */
  const wall = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, col = raw('#9ca498', 2), m = form) => {
    b.use(m, col);
    b.box((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, { solid: true });
  };
  for (const s of [1, -1]) {
    const B = (a: number, e: number, y0: number, y1: number) => wall(Math.min(s * a, s * e), y0, 6.02, Math.max(s * a, s * e), y1, 6.22);
    B(8.4, 9.9, Y, 9.6);
    B(9.9, 11.1, -1.7, 9.6);
    B(11.1, 15.5, Y, 9.6);
    B(15.5, 16.7, -1.7, 9.6);
    B(16.7, 17.2, Y, 9.6);
    wall(s > 0 ? 17 : -17.3, Y, 6.02, s > 0 ? 17.3 : -17, 9.6, 27.4);
  }
  wall(-8.4, Y, 6.05, 8.4, -0.02, 6.22);
  wall(-8.4, 3, 6.05, 8.4, 9.6, 6.22);
  wall(-17.2, Y, 27.2, -2.2, 9.6, 27.45);
  wall(2.2, Y, 27.2, 17.2, 9.6, 27.45);
  wall(-2.2, 0.2, 27.2, 2.2, 9.6, 27.45);
  b.use(form, raw('#7c847c', 2.4));
  b.box(0, 9.6, 16.6, 34.6, 0.3, 21.4);
  /* tiles as high as a hose reaches */
  b.use(tile, '#5f8474');
  b.box(0, Y, 6.235, 16.8, 2.3, 0.03);
  b.box(-9.6, Y, 27.185, 14.8, 2.3, 0.03);
  b.box(9.6, Y, 27.185, 14.8, 2.3, 0.03);
  for (const s of [1, -1]) {
    b.box(s * 16.985, Y, 16.6, 0.03, 2.3, 20.8);
    b.box(s * 9.15, Y, 6.235, 1.5, 2.3, 0.03);
    b.box(s * 13.3, Y, 6.235, 4.4, 2.3, 0.03);
  }
  b.use(paintM(), '#2f4a40');
  b.box(-9.6, Y + 2.3, 27.18, 14.8, 0.07, 0.05);
  b.box(9.6, Y + 2.3, 27.18, 14.8, 0.07, 0.05);
  for (const s of [1, -1]) b.box(s * 16.98, Y + 2.3, 16.6, 0.05, 0.07, 20.8);
  /* pilasters, and a beam over each */
  b.use(K, raw('#a4aa9c', 1.7));
  for (const x of [-16.6, -11.3, -5.9, 5.9, 11.3, 16.6]) {
    b.box(x, Y, 27.0, 0.7, 13.6, 0.45);
    b.box(x, 8.9, 16.6, 0.45, 0.7, 21);
  }
  /* windows as tall as a house. It is night out there, with a flood lamp in it */
  const pane = paint('damglass', 256, 640, (g, W, h) => {
      /* wired glass, never washed: the night above, the haze of a lamp below, firs in between */
      const q = g.createLinearGradient(0, 0, 0, h);
      q.addColorStop(0, '#26343c');
      q.addColorStop(0.55, '#3c4c52');
      q.addColorStop(0.8, '#66716a');
      q.addColorStop(1, '#8a8a72');
      g.fillStyle = q;
      g.fillRect(0, 0, W, h);
      const r = rng(8);
      g.fillStyle = 'rgba(16,26,28,.62)';
      for (let i = 0; i < 15; i++) {
        const x = r() * W,
          t = h * r.r(0.42, 0.66),
          s = r.r(16, 30);
        g.beginPath();
        g.moveTo(x, t);
        g.lineTo(x + s, h);
        g.lineTo(x - s, h);
        g.fill();
      }
      const l = g.createRadialGradient(W * 0.7, h * 0.93, 4, W * 0.7, h * 0.93, W * 0.9);
      l.addColorStop(0, 'rgba(255,226,170,.75)');
      l.addColorStop(0.25, 'rgba(240,206,150,.28)');
      l.addColorStop(1, 'rgba(240,206,150,0)');
      g.fillStyle = l;
      g.fillRect(0, 0, W, h);
      const X = 8,
        Y = 20,
        a = W / X,
        c = h / Y;
      for (let y = 0; y < Y; y++)
        for (let x = 0; x < X; x++) {
          const k = r();
          g.fillStyle = k < 0.03 ? '#4a4234' : `rgba(${k < 0.5 ? '210,216,196' : '8,16,20'},${r() * 0.12})`;
          g.fillRect(x * a, y * c, a, c);
        }
      g.fillStyle = '#12181a';
      for (let y = 0; y <= Y; y++) g.fillRect(0, y * c - (y % 5 ? 1 : 3), W, y % 5 ? 2 : 6);
      for (let x = 0; x <= X; x++) g.fillRect(x * a - (x % 4 ? 1 : 2.5), 0, x % 4 ? 2 : 5, h);
    }),
    glass = new Builder();
  O.nightGlass = new THREE.MeshBasicMaterial({ map: pane, color: new THREE.Color(0.5, 0.54, 0.56) });
  glass.use(O.nightGlass);
  for (const x of [-13.95, -8.6, 8.6, 13.95]) {
    glass.push().t(x, 3.2, 27.19).ry(PI);
    glass.pic(0, 0, 0, 3.0, 7.6);
    glass.pop();
    b.use(metalM(), '#3a4a44');
    for (const s of [1, -1]) b.box(x + s * 1.53, -0.62, 27.15, 0.09, 7.7, 0.12);
    for (const y of [-0.68, 7.0]) b.box(x, y, 27.15, 3.15, 0.09, 0.14);
  }
  glass.build(w.scene);
  /* ---- the ladies */
  b.use(paintM(), '#c8a03a');
  const units = [-12, -4, 4, 12],
    G = '#4a7a6a';
  units.forEach((x, i) => {
    const open = i === 3;
    b.push().t(x, Y, 15.5);
    b.use(paintM(), '#c8a03a');
    b.lathe(
      0,
      0.004,
      0,
      [
        [3.55, 0],
        [3.45, 0.001],
      ],
      48,
    );
    b.use(metalM(), G);
    b.cyl(0, 0, 0, 3.05, 3.05, 0.22, 44, { cap: false });
    b.lathe(
      0,
      0.22,
      0,
      [
        [3.05, 0],
        [2.86, 0.05],
      ],
      44,
    );
    b.cyl(0, 0.27, 0, 2.86, 2.78, 2.83, 44, { cap: !open });
    b.col('#3a6456');
    for (let k = 0; k < 16; k++) {
      const a = ((k + 0.5) / 16) * TAU;
      b.push().ry(a);
      b.box(0, 0.3, 2.86, 0.2, 2.6, 0.22, { r: 0.02 });
      b.pop();
    }
    for (const y of [0.9, 2.35]) b.cyl(0, y, 0, 2.89, 2.88, 0.09, 44, { cap: false });
    /* the yellow ring she wears */
    b.use(metalM(), '#c8982a');
    if (!open) b.cyl(0, 3.1, 0, 2.94, 2.94, 0.13, 44);
    else {
      b.cyl(0, 3.1, 0, 2.94, 2.94, 0.13, 44, { cap: false });
      b.lathe(
        0,
        3.23,
        0,
        [
          [2.94, 0],
          [2.42, 0.001],
        ],
        44,
      );
      /* what is inside a lady of thirty-five */
      b.use(mat('metal', { rough: 0.8, side: THREE.DoubleSide }), '#3a4a44');
      b.cyl(0, 0.3, 0, 2.42, 2.42, 2.93, 44, { cap: false });
      b.use(metalM(), '#2c3230');
      b.cyl(0, 0.3, 0, 2.4, 2.4, 1.6, 32);
      b.use(chromeM(), '#b06a3a');
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * TAU;
        b.push().ry(a);
        b.box(0, 1.9, 1.95, 0.32, 0.62, 0.34, { r: 0.04 });
        b.pop();
      }
      b.use(metalM(), '#5a645c');
      b.cyl(0, 1.9, 0, 1.2, 1.15, 0.7, 28);
      b.use(chromeM(), '#c8c4b8');
      b.cyl(0, 2.6, 0, 0.34, 0.34, 0.9, 18);
    }
    if (!open) lid(b, 3.23, G);
    w.phys.cyl(x, 15.5, 3.08, Y, Y + 3.2);
    /* her name, and two gauges that say she is well */
    b.push().ry(PI);
    b.push().t(0, 2.72, 2.86).rx(-0.03);
    b.use(chromeM(), '#c8a458');
    b.box(0, -0.24, -0.02, 1.16, 0.47, 0.04, { r: 0.01 });
    paper.pic(b, 'unit' + i, 0, 0, 0.0215, 1.1);
    b.pop();
    b.push().t(1.15, 0, 3.55).ry(-0.2);
    b.use(metalM(), '#4a5e54');
    b.box(0, 0, 0, 0.12, 0.95, 0.12);
    b.push().t(0, 1.1, 0.02).rx(-0.45);
    b.box(0, -0.17, 0, 0.62, 0.34, 0.12, { r: 0.012 });
    for (const s of [0, 1]) {
      const ch = 32 + i * 2 + s;
      dials.round(b, -0.15 + s * 0.3, 0.01, 0.062, 0.11, ch, { dark: true, red: s ? 0.82 : undefined, d: 0.02 });
      dials.set(ch, open ? 0 : 0.5 + 0.13 * s + 0.03 * i, open ? 0 : 0.02);
    }
    leds.put(b, 0, 0.125, 0.062, 0.03, 0.03, open ? '#ff4a2a' : '#5aff8a', 2.4, { g: 5, d: 0.01 });
    b.pop();
    b.solid(0, 0, 0, 0.4, 1.1, 0.3, { nocam: true });
    b.pop();
    b.pop();
    b.pop();
  });
  /* windows at the height of your eyes. The shaft turns three times a second and seems to stand still. Hers goes backwards */
  O.eyes = portholes(w, [
    [-12, Y + 1.5, 12.62, PI, 0.33, 0],
    [-4, Y + 1.5, 12.62, PI, 0.33, 0.42],
    [4, Y + 1.5, 12.62, PI, 0.33, -0.6],
    [-12, Y + 1.5, 18.38, 0, 0.33, 0],
    [-4, Y + 1.5, 18.38, 0, 0.33, 0.42],
    [4, Y + 1.5, 18.38, 0, 0.33, -0.6],
  ]);
  floorLight(
    w,
    [-12, -4, 4].flatMap((x) => [
      [x, Y + 0.004, 11.75, 2.3, 1.7],
      [x, Y + 0.004, 19.25, 2.3, 1.7],
    ]),
    '#ff9a4a',
    0.2,
  );
  w.light(-4, Y + 1.5, 11.9, '#ff9a4a', 5, 5, { tag: 'eyes' });
  w.light(4, Y + 1.5, 11.9, '#ff9a4a', 5, 5, { tag: 'eyes' });
  /* ---- Gladys is having a rest. Her lid hangs on the crane */
  O.lid = part(
    w,
    12,
    1.5,
    15.5,
    (q) => {
      lid(q, 0, G);
      q.use(metalM(), '#2c3230');
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU + 0.4;
        q.bar(Math.sin(a) * 1.7, 0.8, Math.cos(a) * 1.7, 0, 3.6, 0, 0.022, 5);
      }
      q.use(metalM(), '#c8982a');
      q.box(0, 3.6, 0, 0.34, 0.5, 0.3, { r: 0.05 });
      q.use(metalM(), '#2c3230');
      for (const s of [1, -1]) q.bar(s * 0.09, 4.1, 0, s * 0.09, 6.2, 0, 0.014, 5);
    },
    true,
  );
  w.ups.push((_d, t) => {
    O.lid.rotation.set(0.006 * Math.sin(t * 0.7), 0.05 * Math.sin(t * 0.23), 0.006 * Math.cos(t * 0.61));
  });
  b.push().t(12, Y, 15.5);
  b.use(paintM(), '#c8402c');
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + 0.13;
    if (Math.abs(Math.sin(a / 2)) > 0.985) continue;
    b.use(metalM(), '#8a8a80');
    b.cyl(Math.sin(a) * 3.9, 0, Math.cos(a) * 3.9, 0.13, 0.11, 0.04, 10);
    b.cyl(Math.sin(a) * 3.9, 0.04, Math.cos(a) * 3.9, 0.017, 0.017, 0.9, 6);
    b.use(paintM(), i % 2 ? '#e8e0cc' : '#b8402c');
    const e = ((i + 1) / 12) * TAU + 0.13;
    Q.sag(b, [Math.sin(a) * 3.9, 0.9, Math.cos(a) * 3.9], [Math.sin(e) * 3.9, 0.9, Math.cos(e) * 3.9], 0.12, 0.012, i % 2 ? '#e8e0cc' : '#b8402c', 5);
  }
  b.pop();
  b.push()
    .t(11.0, Y + 1.0, 11.62)
    .ry(PI);
  paper.pic(b, 'asleep', 0, 0, 0, 0.56, { rz: 0.04 });
  b.pop();
  b.use(woodM(), '#c89a5a');
  for (const s of [1, -1]) b.bar(9.35 + 0.0, Y, 13.4 + s * 0.22, 10.15, Y + 3.7, 14.1 + s * 0.22, 0.024, 6);
  for (let i = 0; i < 11; i++) {
    const t = 0.07 + i * 0.085;
    b.bar(lerp(9.35, 10.15, t), Y + 3.7 * t, lerp(13.4, 14.1, t) - 0.22, lerp(9.35, 10.15, t), Y + 3.7 * t, lerp(13.4, 14.1, t) + 0.22, 0.015, 5);
  }
  w.light(12, 0.35, 15.5, '#ffcf8a', 26, 6, { tag: 'hall', pri: 1.2 });
  /* ---- the crane, and somebody's knitting */
  b.use(metalM(), '#c8982a');
  for (const z of [6.5, 26.6]) b.box(0, 6.3, z, 34, 0.5, 0.34);
  for (const x of [11.1, 12.9]) b.box(x, 6.85, 16.55, 0.5, 0.9, 20.4);
  b.box(12, 7.75, 15.5, 2.7, 0.7, 1.7, { r: 0.05 });
  b.use(darkM(), '#23211d');
  for (let i = 0; i < 10; i++) b.box(11.1 - 0.253, 7.0 + (i % 2) * 0.28, 7.4 + i * 1.95, 0.006, 0.22, 0.7);
  b.use(metalM(), '#8a9a90');
  const cx = 10.0,
    cy = 3.3,
    cz = 9.3;
  for (const sx of [1, -1]) for (const sz of [1, -1]) b.box(cx + sx * 0.66, cy, cz + sz * 0.7, 0.06, 3.6, 0.06);
  b.box(cx, cy - 0.06, cz, 1.4, 0.08, 1.48);
  b.box(cx, cy + 1.95, cz, 1.4, 0.08, 1.48);
  b.box(cx, 6.8, cz, 2.4, 0.1, 1.48);
  b.use(metalM(), '#5a7a6c');
  for (const s of [1, -1]) {
    b.box(cx + s * 0.68, cy, cz, 0.03, 0.85, 1.42);
    b.box(cx, cy, cz + s * 0.72, 1.36, 0.85, 0.03);
  }
  b.cast = false;
  b.use(paneM(), '#c8d8d8');
  for (const s of [1, -1]) {
    b.box(cx + s * 0.68, cy + 0.85, cz, 0.01, 1.1, 1.36);
    b.box(cx, cy + 0.85, cz + s * 0.72, 1.3, 1.1, 0.01);
  }
  b.cast = true;
  /* half a sweater over the sill, needles still in it. It has a fish on it */
  b.push()
    .t(cx - 0.71, cy + 0.62, cz - 0.1)
    .ry(-PI / 2);
  b.use(clothM(), '#c8503a');
  b.surf(8, 5, (u, v) => [(u - 0.5) * 0.52, 0.28 - v * 0.56, 0.02 + 0.03 * Math.sin(v * 3) + 0.01 * Math.sin(u * 12)], { flip: true, us: 1, vs: 1 });
  b.use(clothM(), '#e8dcb8');
  b.push().t(0.02, 0.0, 0.055);
  b.sphere(0, 0, 0, 0.1, 0.05, 0.012, 10, 6);
  b.prism(
    [
      [0.08, 0],
      [0.16, 0.05],
      [0.16, -0.05],
    ],
    -0.004,
    0.01,
  );
  b.pop();
  b.use(chromeM(), '#c8c4b8');
  for (const s of [1, -1]) b.bar(-0.2 * s, 0.3, 0.05, 0.16 * s, 0.36, 0.06, 0.006, 5);
  b.pop();
  b.use(clothM(), '#c8503a');
  b.sphere(cx - 0.45, cy + 0.95, cz + 0.5, 0.09, 0.08, 0.09, 12, 8);
  b.use(woodM(), '#6a4a2c');
  b.box(cx - 0.45, cy + 0.84, cz + 0.45, 0.4, 0.03, 0.4);
  O.knitting = V(cx - 0.71, cy + 0.62, cz - 0.1);
  const cab = new Builder();
  cab.use(new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd08a').multiplyScalar(3) }));
  cab.sphere(cx, cy + 1.8, cz, 0.07, 0.07, 0.07, 12, 8);
  w.light(cx - 0.15, cy + 1.6, cz, '#ffd08a', 9, 5, { tag: 'hall', mesh: cab.build(w.scene).children as THREE.Mesh[], pri: 1.1 });
  /* ---- the desk of the man who went for one coffee */
  b.push().t(-8, Y, 7.45);
  b.use(woodM(), '#6a4a2c');
  b.box(0, 0.74, 0, 1.7, 0.045, 0.8, { r: 0.01 });
  for (const s of [1, -1]) b.box(s * 0.6, 0, 0, 0.42, 0.74, 0.7);
  b.solid(0, 0, 0, 1.7, 0.78, 0.8, { nocam: true });
  paper.flat(b, 'hallbook', -0.1, 0.788, 0.08, PI + 0.06, 0.36);
  Q.thermos(b, 0.55, 0.785, -0.12, '#3f5a6a');
  b.pop();
  O.hallLog = V(-8.1, Y + 0.85, 7.6);
  O.hallDesk = N.lamp(w, [-8.55, Y + 0.785, 7.35, 0.6], 'desk', { i: 3, r: 5, shade: '#2f5a4a', tag: 'hall', c: '#ffd08a' });
  N.deskphone(w, [-7.72, Y + 0.785, 7.3, 0.4], '#23211e');
  N.swivel(w, [-7.9, Y, 8.35, PI + 0.7], '#3f4a3c');
  hide(w, 0, 0, 0, true, 'under', { p: V(-8.3, Y, 8.82), eye: V(-8.05, Y + 0.3, 7.5) });
  /* ear protectors, an oil can with a very long nose */
  b.use(darkM(), '#a83a2c');
  b.push().t(-8.85, Y + 1.5, 6.28);
  const ep: number[][] = [];
  for (let i = 0; i <= 8; i++) ep.push([Math.cos((i / 8) * PI) * 0.08, Math.sin((i / 8) * PI) * 0.09, 0]);
  b.tube(ep, 0.007, 5);
  for (const s of [1, -1]) b.sphere(s * 0.082, -0.02, 0, 0.026, 0.045, 0.035, 10, 7);
  b.pop();
  /* ---- the wall of wrenches */
  b.push().t(-13.9, Y, 26.9).ry(PI);
  b.use(woodM(), '#8a7a58');
  b.box(0, 0.95, 0.02, 3.6, 2.2, 0.04);
  const sizes = [0.22, 0.3, 0.42, 0.58, 0.78, 1.02, 1.32, 1.7];
  sizes.forEach((L, i) => {
    const x = -1.62 + i * 0.4 + i * i * 0.013,
      y = 1.95 - L / 2,
      k = L * 0.11;
    const shape = (z: number, t: number) => {
      b.push().t(x, y, z);
      b.box(0, L * 0.12, 0, k, L * 0.76, t, { r: 0.004 });
      for (const [yy, s] of [
        [L * 0.08, -1],
        [L * 0.92, 1],
      ])
        for (const q of [1, -1]) {
          b.push()
            .t(q * k * 0.72, yy + s * k * 0.3, 0)
            .rz(-q * s * 0.35);
          b.box(0, -k * 0.7, 0, k * 0.55, k * 1.5, t, { r: 0.004 });
          b.pop();
        }
      b.pop();
    };
    b.use(paintM(), '#e8dcc0');
    b.push();
    shape(0.041, 0.002);
    b.pop();
    if (i !== 7) {
      b.use(chromeM(), '#8a8c84');
      shape(0.06, 0.02);
    }
  });
  b.push().t(1.36, 2.02, 0.05);
  paper.pic(b, 'wrench', 0.0, 0.0, 0.002, 0.52, { rz: 0.05 });
  b.pop();
  b.use(woodM(), '#7a5a38');
  b.box(0, 0.78, 0.45, 3.4, 0.08, 0.8, { r: 0.012 });
  for (const s of [-1.5, 0, 1.5]) b.box(s, 0, 0.45, 0.12, 0.78, 0.6);
  b.solid(0, 0, 0.45, 3.4, 0.86, 0.8, { nocam: true });
  b.use(metalM(), '#4a6a78');
  b.box(-1.2, 0.86, 0.55, 0.2, 0.14, 0.26, { r: 0.02 });
  b.box(-1.2, 1.0, 0.55, 0.24, 0.05, 0.16, { r: 0.01 });
  b.pop();
  O.wrenches = V(-14.4, Y + 1.6, 26.4);
  /* ---- Ruth's old wheel */
  b.push().t(14.5, Y, 24.4).ry(-2.5);
  b.use(K, '#8a8d82');
  b.box(0, 0, 0, 1.5, 0.35, 0.9, { solid: true });
  b.push().t(0, 1.9, 0);
  b.use(chromeM(), '#a87a3a');
  b.push().rx(PI / 2);
  b.cyl(0, -0.32, 0, 0.36, 0.42, 0.64, 24);
  b.sphere(0, 0.32, 0, 0.36, 0.3, 0.36, 20, 8);
  b.pop();
  for (let i = 0; i < 5; i++) {
    b.push().rz((i / 5) * TAU + 0.3);
    for (const f of [false, true])
      b.surf(
        8,
        8,
        (u, v) => {
          const r = 0.34 + v * 1.12,
            W = 0.42 * Math.sin(PI * (0.18 + 0.72 * v)) + 0.1,
            a = (u - 0.5) * 2 * W,
            tw = 0.95 - 0.45 * v;
          return [a * Math.cos(tw), r + 0.12 * a * a * (v > 0.5 ? -1 : 0), a * Math.sin(tw) + (f ? -0.02 : 0.02) + 0.05 * Math.sin(u * PI)];
        },
        { flip: f },
      );
    b.pop();
  }
  b.pop();
  b.solid(0, 0.35, 0, 2.4, 2.9, 0.5, { nocam: true });
  paper.pic(b, 'runner', 0, 0.18, 0.4525, 0.72);
  b.pop();
  O.runner = V(14.2, Y + 0.6, 24.0);
  hide(w, 0, 0, -2.5, false, 'behind', { p: V(15.4, Y, 25.5), eye: V(15.2, Y + 1.15, 25.2) });
  /* ---- the thing that keeps them all in step: two brass balls with no patience */
  b.push().t(0, Y, 12.3).ry(PI);
  b.use(metalM(), '#4a5e54');
  b.box(0, 0, 0, 1.15, 1.02, 0.75, { r: 0.02, solid: true });
  b.col('#3f5248');
  for (const s of [1, -1]) b.box(s * 0.28, 0.1, 0.38, 0.5, 0.82, 0.012);
  b.use(chromeM(), '#c8a458');
  b.cyl(0, 1.02, 0, 0.36, 0.34, 0.035, 28);
  b.cast = false;
  b.use(paneM(), '#d8e8e8');
  b.lathe(
    0,
    1.05,
    0,
    [
      [0.33, 0],
      [0.33, 0.4],
      [0.26, 0.54],
      [0.12, 0.61],
      [0.001, 0.63],
    ],
    28,
  );
  b.cast = true;
  dials.round(b, -0.36, 1.2, 0.3, 0.09, 39, { d: 0.02 });
  dials.round(b, 0.36, 1.2, 0.3, 0.09, 38, { d: 0.02 });
  b.use(metalM(), '#4a5e54');
  for (const s of [1, -1]) b.box(s * 0.36, 1.02, 0.3, 0.03, 0.12, 0.02);
  b.pop();
  const gov = part(w, 0, Y + 1.06, 12.3, (q) => {
    q.use(chromeM(), '#c8a458');
    q.cyl(0, 0, 0, 0.018, 0.018, 0.5, 8);
    q.cyl(0, 0.44, 0, 0.04, 0.03, 0.05, 12);
    for (const s of [1, -1]) {
      q.bar(0, 0.46, 0, s * 0.17, 0.25, 0, 0.007, 5);
      q.bar(0, 0.1, 0, s * 0.17, 0.25, 0, 0.007, 5);
      q.sphere(s * 0.19, 0.23, 0, 0.055, 0.055, 0.055, 14, 10);
    }
    q.cyl(0, 0.07, 0, 0.05, 0.05, 0.06, 12);
  });
  O.governor = gov;
  w.ups.push((dt) => (gov.rotation.y += dt * 9.4));
  w.light(0, Y + 1.9, 11.7, '#ffe0a8', 6, 4, { tag: 'hall' });
  hide(w, 0, 0, PI, false, 'behind', { p: V(0, Y, 13.5), eye: V(0.72, Y + 1.12, 13.0) });
  /* ---- chests and crates, with places behind them */
  for (const [x, z, a, c, W, h] of [
    [-8.4, 22.3, 0.1, '#a8602c', 1.5, 1.0],
    [-7.2, 22.5, -0.2, '#8a8a60', 0.8, 0.8],
    [3.6, 21.6, 0.3, '#5a7a8a', 1.3, 0.9],
    [-15.9, 9.2, PI / 2, '#5f7466', 1.9, 1.7],
  ] as [number, number, number, string, number, number][]) {
    b.push().t(x, Y, z).ry(a);
    b.use(h > 1.5 ? metalM() : woodM(), c);
    b.box(0, 0, 0, W, h, 0.75, { r: 0.012, solid: { nocam: h < 1.5 } });
    b.use(metalM(), '#3f4a44');
    for (const s of [1, -1]) b.box(s * W * 0.36, 0, 0, 0.06, h + 0.012, 0.765);
    b.pop();
  }
  hide(w, 0, 0, PI, true, 'behind', { p: V(-8.2, Y, 23.3), eye: V(-7.7, Y + 0.95, 22.95) });
  hide(w, 0, 0, PI, true, 'behind', { p: V(3.9, Y, 22.6), eye: V(4.3, Y + 0.85, 22.3) });
  hat(b, -8.1, Y + 1.0, 22.2, 0.7, '#e8c23a');
  /* ---- the way the big things came in. It is locked; two people are standing outside */
  const sl = part(w, 0, 0.25, 27.12, (q) => {
    q.use(metalM(), '#8a8f84');
    for (let i = 0; i < 17; i++) q.box(0, -0.25 * (i + 1) + 0.004, 0, 4.3, 0.24, 0.05, { r: 0.02 });
    q.use(paintM(), '#c8a03a');
    q.box(0, -4.25, 0.03, 4.3, 0.1, 0.02);
  });
  const lc = w.phys.box(0, 27.2, 4.4, 0.3, Y, 0.2);
  O.loading = mover(w, (k) => (sl.scale.y = 1 - 0.93 * k), { v: 1.1, col: lc });
  b.use(metalM(), '#3f4a44');
  b.box(0, 0.15, 27.0, 4.9, 0.55, 0.5, { r: 0.05 });
  for (const s of [1, -1]) b.box(s * 2.28, Y, 27.05, 0.2, 4.2, 0.3);
  b.push().t(0, 1.0, 27.17).ry(PI);
  b.use(darkM(), '#23211d');
  b.box(0, -0.06, 0.02, 0.5, 0.13, 0.04);
  leds.put(b, 0, 0.005, 0.042, 0.42, 0.06, '#ff5a3a', 1.6, { g: 5 });
  b.pop();
  const out = new Builder();
  out.use(new THREE.MeshBasicMaterial({ color: '#0c1a24' }));
  out.push().t(0, -1.5, 29.5).ry(PI);
  out.pic(0, 0, 0, 12, 7);
  out.pop();
  out.build(w.scene);
  b.use(K, '#6a6d66');
  b.box(0, Y - 0.3, 28.4, 6, 0.3, 2.3);
  /* the fish in the floor */
  paper.flat(b, 'medal', 0, Y + 0.004, 9.3, PI, 2.7);
  /* two pipes along the front, big enough to be a street */
  b.use(metalM(), '#4f7a72');
  b.tube(
    [
      [-17, Y + 3.45, 6.75],
      [17, Y + 3.45, 6.75],
    ],
    0.3,
    14,
    false,
  );
  b.use(metalM(), '#3f6660');
  for (let i = 0; i < 8; i++)
    b.push()
      .t(-15 + i * 4.3, Y + 3.45, 6.75)
      .rz(PI / 2)
      .cyl(0, -0.05, 0, 0.37, 0.37, 0.1, 16)
      .pop();
  wheel(b, -2.2, Y + 1.7, 6.6, 0.26, '#b03424', 6);
  b.use(metalM(), '#4f7a72');
  b.cyl(-2.2, Y, 6.42, 0.1, 0.1, 3.2, 12, { cap: false });
  wheel(b, 2.6, Y + 1.7, 6.6, 0.26, '#d9a82a', 6);
  b.use(metalM(), '#4f7a72');
  b.cyl(2.6, Y, 6.42, 0.1, 0.1, 3.2, 12, { cap: false });
  /* ---- high lamps. Two of six are on: it is night, and somebody pays for this */
  const big = (l: number[][], on: boolean) => {
    const q = new Builder(),
      o: any[] = [];
    q.use(new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffdca0').multiplyScalar(on ? 5 : 0.02) }));
    for (const [x, z] of l) {
      b.use(metalM(), '#3f5248');
      b.cyl(x, 5.9, z, 0.012, 0.012, 3.0, 5);
      b.lathe(
        x,
        5.4,
        z,
        [
          [0.46, 0],
          [0.42, 0.12],
          [0.16, 0.36],
          [0.1, 0.52],
        ],
        20,
      );
      b.use(paintM(), '#e4e0d0');
      b.lathe(
        x,
        5.39,
        z,
        [
          [0.14, 0.34],
          [0.4, 0.11],
          [0.455, 0],
        ],
        20,
      );
      q.sphere(x, 5.52, z, 0.11, 0.13, 0.11, 12, 8);
      if (on) o.push(w.light(x, 5.1, z, '#ffdca0', 105, 17, { tag: 'hall', pri: 1.9 }));
    }
    const m = q.build(w.scene).children as THREE.Mesh[];
    if (on) o[0].mesh = m;
    return o;
  };
  O.hallLamps = big(
    [
      [-8, 10.2],
      [4.5, 10.2],
      [-3, 21.8],
    ],
    true,
  );
  big(
    [
      [-14.5, 21.8],
      [12, 10.2],
      [9, 21.8],
    ],
    false,
  );
  O.hallLamps[0].decal = floorLight(
    w,
    [
      [-8, Y, 10.2, 8.5],
      [4.5, Y, 10.2, 8.5],
      [-3, Y, 21.8, 8.5],
    ],
    '#ffdca0',
    0.26,
  );
  plan
    .key('gal', [-9.5, 9.0, 9.0], [2, Y, 16.5], '#ffd8a0', 560, 0.98, 36, { l: O.hallLamps[0] })
    .key('hall', [-9.5, 9.0, 9.0], [2, Y, 16.5], '#ffd8a0', 560, 0.98, 36, { l: O.hallLamps[0] });
}
/** the hat of a turbine: y is where it sits */
function lid(b: Builder, y: number, col: string) {
  b.use(metalM(), '#6a8a7c');
  b.cyl(0, y, 0, 2.36, 2.3, 0.1, 40);
  b.use(metalM(), col);
  b.lathe(
    0,
    y + 0.1,
    0,
    [
      [2.2, 0],
      [2.1, 0.5],
      [1.75, 0.82],
      [0.95, 0.92],
    ],
    40,
  );
  b.use(metalM(), '#3a6456');
  for (let k = 0; k < 10; k++) {
    b.push().ry((k / 10) * TAU);
    b.box(0, y + 0.1, 2.06, 0.12, 0.62, 0.26, { r: 0.02 });
    b.pop();
  }
  b.use(metalM(), '#c8982a');
  b.cyl(0, y + 1.0, 0, 0.96, 0.96, 0.08, 28);
  b.use(metalM(), '#6a8a7c');
  b.cyl(0, y + 1.08, 0, 0.72, 0.64, 0.75, 26);
  b.use(chromeM(), '#c8c4b8');
  b.cyl(0, y + 1.83, 0, 0.3, 0.3, 0.12, 18);
  b.sphere(0, y + 1.95, 0, 0.3, 0.12, 0.3, 18, 6);
}
