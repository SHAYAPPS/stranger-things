// The front room: a counter with a gate in it, a pew, two desks, the radio, the coffee nobody drinks, and the wall where the pictures were.
import * as THREE from 'three';
import { Builder } from '../../gfx/builder';
import { glow, mat } from '../../gfx/materials';
import { canvasTex } from '../../gfx/textures';
import * as N from '../../kit/int';
import { F } from '../../kit/signs';
import { rainPane } from './rain';
import { canvas, clamp, lerp, PI, rng, TAU, V } from '../../core/util';
import type { World } from '../../core/world';
import { E } from '../../core/engine';
import { at, coat, steam } from '../whitlock/kitchen';
import { barrel } from '../whitlock/lanterns';
import type { Sheet } from '../whitlock/sheet';
export const wood = () => mat('wood', { rough: 0.6 }),
  paint = () => mat(null, { rough: 0.55, key: 'ipaint' }),
  black = () => mat(null, { rough: 0.45, key: 'iblack' }),
  chrome = () => mat(null, { rough: 0.2, metal: 0.95 }),
  china = () => mat(null, { rough: 0.25, key: 'china' }),
  gloss = () => mat(null, { rough: 0.3, key: 'fridge' }),
  fabric = () => mat('fabric', { rough: 1 }),
  steel = () => mat('metal', { rough: 0.8 });
type P4 = [number, number, number, number];
/** paint up to the chest that can be wiped, a line, and nothing above it: segments of wall as [x0, z0, x1, z1], looking left of the way they go */
export function dado(b: Builder, segs: number[][], h: number, col: string, line: string) {
  for (const [x0, z0, x1, z1] of segs) {
    const L = Math.hypot(x1 - x0, z1 - z0);
    b.push()
      .t(x0, 0, z0)
      .ry(Math.atan2(-(z1 - z0), x1 - x0));
    b.use(gloss(), col);
    b.box(L / 2, 0.12, 0.083, L, h - 0.12, 0.006);
    b.use(paint(), line);
    b.box(L / 2, h, 0.084, L, 0.045, 0.012);
    b.pop();
  }
}
/** a brown tag on a string, hanging from x, y, z */
export function tagged(
  b: Builder,
  S: Sheet,
  n: string,
  x: number,
  y: number,
  z: number,
  yaw: number,
  o: { s?: number; roll?: number; drop?: number } = {},
) {
  const s = o.s ?? 0.15,
    d = o.drop ?? 0.07;
  b.push()
    .t(x, y, z)
    .ry(yaw)
    .rz(o.roll ?? 0.1);
  b.use(paint(), '#e8dcc0');
  b.bar(0, 0, 0, -s * 0.36, -d, 0.004, 0.0016, 4);
  S.card(b, n, 0, -d - s * 0.25, 0.004, s, s * 0.487, 0.002, mat('kraft'), '#e0c8a0');
  b.pop();
}
// ---------------------------------------------------------------- the counter
export function counter(w: World, S: Sheet, v: 'fri' | 'sat') {
  const b = w.b,
    Z = 0.55,
    H = 1.06,
    X0 = -3.57,
    X1 = 1.25,
    L = X1 - X0,
    cx = (X0 + X1) / 2;
  b.use(wood(), '#7a4c2c');
  b.box(cx, 0.1, Z, L, H - 0.14, 0.44);
  b.use(black(), '#1c1814');
  b.box(cx, 0, Z - 0.02, L, 0.1, 0.36);
  /* boards on the front, one a different brown since somebody drove a snowmobile into it */
  const n = 34;
  for (let i = 0; i < n; i++) {
    b.use(wood(), i === 21 || i === 22 ? '#a87444' : i % 3 ? '#84522f' : '#7c4d2c');
    b.box(X0 + ((i + 0.5) * L) / n, 0.13, Z + 0.222, L / n - 0.008, H - 0.2, 0.016);
  }
  b.use(wood(), '#5e3a22');
  b.box(cx, H - 0.05, Z, L + 0.02, 0.05, 0.58, { r: 0.014 });
  b.use(chrome(), '#b89048');
  b.bar(X0 + 0.1, 0.17, Z + 0.35, X1 - 0.1, 0.17, Z + 0.35, 0.02, 10);
  for (let i = 0; i < 5; i++) b.bar(lerp(X0 + 0.2, X1 - 0.2, i / 4), 0.17, Z + 0.35, lerp(X0 + 0.2, X1 - 0.2, i / 4), 0.17, Z + 0.2, 0.012, 6);
  b.solid(cx, 0, Z, L, H, 0.5, { nocam: true });
  /* the bell */
  b.use(black(), '#17150f');
  b.cyl(0.72, H, Z + 0.02, 0.055, 0.05, 0.014, 18);
  b.use(chrome(), '#d8d4c8');
  b.lathe(
    0.72,
    H + 0.014,
    Z + 0.02,
    [
      [0.052, 0],
      [0.05, 0.016],
      [0.036, 0.036],
      [0.012, 0.046],
      [0.012, 0.05],
      [0.006, 0.056],
      [0.009, 0.062],
      [0.001, 0.066],
    ],
    18,
  );
  w.obj.bell = V(0.72, H + 0.06, Z);
  b.push()
    .t(0.96, H, Z + 0.04)
    .ry(-0.25)
    .rx(-0.32);
  S.card(b, 'bell', 0, 0, 0, 0.19, 0.075, 0.003, paint(), '#efe6d0');
  b.pop();
  /* a visitors' book, with a pen on a chain long enough to steal */
  at(b, [0.1, H, Z + 0.02, PI + 0.08], () => {
    b.use(mat('kraft'), '#5a3a30');
    b.box(0, 0, 0, 0.44, 0.012, 0.3, { r: 0.004 });
    b.use(paint(), '#efe8d4');
    for (const s of [1, -1]) b.box(s * 0.105, 0.012, 0, 0.2, 0.012, 0.28, { r: 0.004 });
    b.use(black(), '#4a4438');
    for (const s of [1, -1])
      for (let i = 0; i < 7; i++) b.box(s * 0.105 - 0.02, 0.0242, -0.1 + i * 0.028, 0.12 + 0.03 * Math.sin(i * 5 + s), 0.0005, 0.003);
    b.use(chrome(), '#c8a45a');
    b.tube(
      Array.from({ length: 14 }, (_, i) => [0.24 + 0.05 * Math.sin(i * 0.7), 0.004, -0.12 + i * 0.022]),
      0.0025,
      4,
      false,
    );
    b.use(black(), '#1f3a5a');
    b.bar(0.12, 0.03, 0.06, 0.24, 0.028, 0.13, 0.004, 6);
  });
  w.obj.book = V(0.1, H + 0.02, Z);
  /* two boxes of mittens. It is always the right one that goes missing */
  const mitten = (x: number, y: number, z: number, a: number, c: string, k: number) => {
    b.push()
      .t(x, y, z)
      .ry(a)
      .rx(0.25 * k)
      .rz(0.3 * k);
    b.use(fabric(), c);
    b.sphere(0, 0, 0, 0.042, 0.024, 0.06, 9, 6);
    b.sphere(0.042, 0.002, 0.012, 0.018, 0.016, 0.03, 7, 5);
    b.use(fabric(), '#e8dcc0');
    b.box(0, -0.018, 0.062, 0.066, 0.036, 0.03, { r: 0.012 });
    b.pop();
  };
  const r = rng(86),
    cols = ['#a83a2c', '#2f5a7a', '#d8a23a', '#4a7a4a', '#7a3a5a', '#e0d0a8', '#3a3a4a', '#c8602f'];
  for (const [x, k, num] of [
    [-1.0, 'lefts', 17],
    [-0.52, 'rights', 1],
  ] as [number, string, number][]) {
    b.use(mat('kraft'), '#f0dcc0');
    for (const s of [1, -1]) {
      b.box(x + s * 0.17, H, Z - 0.02, 0.01, 0.15, 0.26);
      b.box(x, H, Z - 0.02 + s * 0.13, 0.35, 0.15, 0.01);
    }
    b.use(mat('kraft'), '#8a6a4a');
    b.box(x, H + 0.002, Z - 0.02, 0.33, 0.004, 0.25);
    S.pic(b, k, x, H + 0.075, Z + 0.1165, 0.3, 0.081);
    for (let i = 0; i < num; i++)
      mitten(
        x + (num > 1 ? r.r(-0.115, 0.115) : 0.03),
        H + (num > 1 ? 0.05 + i * 0.0075 : 0.034),
        Z - 0.02 + r.r(-0.07, 0.07),
        r.r(0, 6),
        cols[i % cols.length],
        num > 1 ? r.r(-1, 1) : 0.1,
      );
  }
  w.obj.mittens = V(-0.76, H + 0.12, Z);
  /* biscuits */
  b.use(mat(null, { rough: 0.05, transparent: true, opacity: 0.42, env: 2.4, key: 'tumbler' }), '#c8d8d4');
  b.lathe(
    -1.52,
    H,
    Z + 0.02,
    [
      [0.07, 0],
      [0.078, 0.02],
      [0.078, 0.14],
      [0.06, 0.165],
      [0.06, 0.18],
    ],
    18,
  );
  b.use(gloss(), '#a83a2c');
  b.cyl(-1.52, H + 0.18, Z + 0.02, 0.066, 0.064, 0.025, 18);
  b.sphere(-1.52, H + 0.216, Z + 0.02, 0.016, 0.014, 0.016, 8, 6);
  for (let i = 0; i < 16; i++) {
    b.use(mat('kraft'), i % 3 ? '#c89058' : '#a8703c');
    b.push()
      .t(-1.52 + r.r(-0.035, 0.035), H + 0.012 + i * 0.0068, Z + 0.02 + r.r(-0.035, 0.035))
      .ry(r.r(0, 6))
      .rz(r.r(-0.4, 0.4));
    b.box(0, 0, 0, 0.055, 0.012, 0.018, { r: 0.005 });
    for (const s of [1, -1]) b.sphere(s * 0.028, 0.006, 0, 0.014, 0.008, 0.014, 6, 4);
    b.pop();
  }
  b.push()
    .t(-1.52, H + 0.03, Z + 0.1005)
    .rx(-0.02);
  S.pic(b, 'dogs', 0, 0.045, 0, 0.1, 0.0625);
  b.pop();
  w.obj.biscuits = V(-1.52, H + 0.12, Z);
  /* a stack of posters, on the day they were needed */
  if (v === 'fri') {
    for (let i = 0; i < 9; i++)
      S.lie(
        b,
        'missing',
        -2.35 + r.r(-0.006, 0.006),
        H + 0.002 + i * 0.0018,
        Z + r.r(-0.006, 0.006),
        0.2,
        0.267,
        0.12 + r.r(-0.05, 0.05),
        i < 8 ? '#e0d8c4' : '#ffffff',
      );
    w.obj.posters = V(-2.35, H + 0.03, Z);
  }
  /* today's paper, for whoever has to wait */
  S.lie(b, 'paper', -2.96, H + 0.003, Z + 0.03, 0.29, 0.387, -0.14);
  w.obj.paper = V(-2.96, H + 0.02, Z + 0.03);
  // ---- the other side of the gate: a rail with posts
  b.use(wood(), '#6a4226');
  const rx = [2.12, 3.57];
  b.box((rx[0] + rx[1]) / 2, 0.92, Z, rx[1] - rx[0], 0.05, 0.09, { r: 0.014 });
  b.box((rx[0] + rx[1]) / 2, 0.1, Z, rx[1] - rx[0], 0.05, 0.07);
  b.box(rx[0], 0, Z, 0.09, 1.0, 0.09, { r: 0.012 });
  b.sphere(rx[0], 1.03, Z, 0.05, 0.05, 0.05, 12, 8);
  b.box(X1 + 0.02, 0, Z, 0.07, 1.0, 0.09, { r: 0.012 });
  b.col('#7c4d2c');
  for (let i = 0; i < 9; i++) {
    const x = rx[0] + 0.15 + i * 0.158;
    b.lathe(
      x,
      0.15,
      Z,
      [
        [0.016, 0],
        [0.024, 0.08],
        [0.013, 0.16],
        [0.026, 0.36],
        [0.013, 0.56],
        [0.024, 0.66],
        [0.016, 0.77],
      ],
      8,
    );
  }
  b.solid((rx[0] + rx[1]) / 2, 0, Z, rx[1] - rx[0], 0.98, 0.1, { nocam: true });
  w.obj.gate = gate(w, 1.29, 2.07, Z);
}
/** the little gate. It opens by itself for whoever walks into it, and it has never once shut quietly */
function gate(w: World, x0: number, x1: number, z: number) {
  const b = new Builder(),
    W = x1 - x0;
  b.use(wood(), '#7c4d2c');
  for (const y of [0.24, 0.84]) b.box(W / 2, y, 0, W, 0.07, 0.035);
  for (const x of [0.035, W - 0.035]) b.box(x, 0.24, 0, 0.07, 0.67, 0.037);
  b.col('#8a5a34');
  for (let i = 0; i < 5; i++) b.box(0.13 + (i * (W - 0.26)) / 4, 0.3, 0, 0.09, 0.55, 0.018);
  b.use(chrome(), '#b89048');
  b.box(0.02, 0.36, 0.022, 0.05, 0.05, 0.006);
  b.box(0.02, 0.74, 0.022, 0.05, 0.05, 0.006);
  const g = b.build();
  g.position.set(x0, 0, z);
  g.traverse((o: any) => o.isMesh && (o.matrixAutoUpdate = true));
  w.scene.add(g);
  let a = 0,
    s = 0,
    side = 1;
  w.ups.push((dt) => {
    let push = 0;
    for (const q of [E.player.pos, ...w.actors.map((c: any) => c.pos).filter(Boolean)] as THREE.Vector3[]) {
      const dz = q.z - z;
      if (q.x > x0 - 0.1 && q.x < x1 + 0.1 && Math.abs(dz) < 0.62) {
        if (Math.abs(a) < 0.08) side = dz > 0 ? 1 : -1;
        push = side * lerp(1.5, 0.6, clamp(Math.abs(dz) / 0.62));
      }
    }
    /* somebody's hip on it, or its own two springs */
    s += (push ? (push - a) * 60 - s * 12 : -a * 34 - s * 2.6) * dt;
    a = clamp(a + s * dt, -1.6, 1.6);
    g.rotation.y = a;
  });
  return { g, knock: (k = 1) => (s += 3.4 * k), at: V((x0 + x1) / 2, 0.6, z) };
}
// ---------------------------------------------------------------- where people wait
export function waiting(w: World, S: Sheet) {
  const b = w.b;
  /* row nine of the old church. It was the only pew that would go through the door */
  at(b, [-3.34, 0, 1.72, PI / 2], () => {
    const L = 1.56;
    b.use(wood(), '#6a4428');
    b.box(0, 0.42, 0.02, L, 0.035, 0.4, { r: 0.012 });
    b.push().t(0, 0.44, -0.19).rx(-0.13);
    b.box(0, 0, 0, L, 0.52, 0.028);
    b.box(0, 0.5, 0, L, 0.055, 0.06, { r: 0.02 });
    b.pop();
    b.box(0, 0.12, -0.05, L - 0.06, 0.09, 0.025);
    for (const s of [1, -1]) {
      b.push().t(s * (L / 2), 0, 0);
      b.push().ry(PI / 2);
      b.prism(
        [
          [-0.22, 0],
          [0.27, 0],
          [0.24, 0.1],
          [0.2, 0.12],
          [0.2, 0.4],
          [0.25, 0.46],
          [0.22, 0.62],
          [0.1, 0.62],
          [0.02, 0.7],
          [0.2, 1.0],
          [0.28, 1.06],
          [0.24, 1.1],
          [0.17, 1.08],
          [-0.22, 0.44],
        ]
          .map(([x, y]) => [-x, y])
          .reverse(),
        -0.022,
        0.022,
      );
      b.pop();
      b.pop();
    }
    S.pic(b, 'row', L / 2 - 0.16, 0.92, -0.225 + 0.02, 0.09, 0.033);
    b.solid(0, 0, -0.02, L, 0.95, 0.44, { nocam: true });
  });
  w.obj.pew = V(-3.34, 0.5, 1.72);
  /* what people pin up, and who is wanted */
  at(b, [-3.56, 1.66, 1.62, PI / 2], () => {
    b.use(wood(), '#7a5230');
    for (const s of [1, -1]) {
      b.box(0, s * 0.5 - 0.02, 0, 1.76, 0.04, 0.03);
      b.box(s * 0.87, -0.5, 0, 0.04, 1.0, 0.03);
    }
    b.use(mat('kraft'), '#c89a64');
    b.box(0, -0.48, 0, 1.72, 0.96, 0.012);
    const pin = (n: string, x: number, y: number, W: number, H: number, a: number, c: string) => {
      b.push().t(x, y, 0.0085).rz(a);
      S.card(b, n, 0, -H / 2, 0, W, H, 0.0012, paint(), '#e8dfc8');
      b.use(gloss(), c);
      b.sphere(0, H / 2 - 0.018, 0.006, 0.008, 0.008, 0.008, 8, 6);
      b.pop();
    };
    pin('bernice', -0.26, 0.02, 0.52, 0.711, -0.012, '#a82c1e');
    pin('deputy', 0.24, 0.27, 0.3, 0.218, 0.03, '#2f5a7a');
    pin('ski1', 0.22, 0.02, 0.2, 0.141, -0.05, '#d8a23a');
    pin('ski2', 0.24, -0.16, 0.2, 0.141, 0.04, '#d8a23a');
    pin('ord', -0.7, 0.14, 0.27, 0.34, 0.02, '#3a6a44');
    pin('flyer', 0.64, 0.2, 0.27, 0.368, -0.03, '#a82c1e');
    pin('missing', 0.63, -0.2, 0.27, 0.36, 0.015, '#a82c1e');
  });
  w.obj.bernice = V(-3.52, 1.68, 1.88);
  w.obj.board = V(-3.52, 1.6, 1.3);
  /* the radiator under the window, painted a dozen times */
  at(b, [-0.65, 0, 2.38, PI], () => {
    b.use(gloss(), '#c8ccb8');
    for (let i = 0; i < 17; i++) {
      const x = -0.8 + i * 0.1;
      for (const z of [-0.055, 0, 0.055]) b.box(x, 0.12, z, 0.062, 0.5, 0.036, { r: 0.017 });
      b.box(x, 0.58, 0, 0.07, 0.05, 0.16, { r: 0.022 });
      b.box(x, 0.1, 0, 0.07, 0.05, 0.16, { r: 0.022 });
    }
    for (const s of [1, -1]) b.box(s * 0.78, 0, 0, 0.04, 0.12, 0.12);
    b.bar(-0.98, 0.14, 0, -0.98, 0, 0, 0.014, 8);
    b.bar(-0.84, 0.14, 0, -0.98, 0.14, 0, 0.014, 8);
    b.use(gloss(), '#8a2c20');
    b.cyl(-0.98, 0.17, 0, 0.032, 0.032, 0.02, 10);
    b.solid(0, 0, 0, 1.8, 0.64, 0.2, { nocam: true });
  });
  /* the only parking meter Marrow ever had */
  const M: P4 = [1.62, 0, 2.2, PI + 0.35];
  at(b, M, () => {
    b.use(steel(), '#5a645e');
    b.cyl(0, 0, 0, 0.15, 0.13, 0.05, 18);
    b.cyl(0, 0.05, 0, 0.032, 0.032, 1.0, 12);
    b.use(gloss(), '#6a7a74');
    b.push().t(0, 1.05, 0);
    b.box(0, 0, 0, 0.14, 0.17, 0.1, { r: 0.03 });
    b.pop();
    b.push()
      .t(0, 1.21, -0.045)
      .rx(PI / 2);
    b.cyl(0, 0, 0, 0.095, 0.095, 0.09, 22);
    b.pop();
    b.push().t(0, 1.235, 0.0462);
    S.pic(b, 'meter', 0, 0, 0, 0.13, 0.086);
    b.pop();
    b.use(chrome(), '#b8b4a4');
    b.box(0.045, 1.1, 0.052, 0.012, 0.045, 0.006);
    b.push()
      .t(-0.02, 1.12, 0.05)
      .rx(PI / 2);
    b.cyl(0, 0, 0, 0.026, 0.024, 0.02, 14);
    b.pop();
    b.solid(0, 0, 0, 0.26, 1.2, 0.26, { nocam: true });
  });
  tagged(b, S, 't meter', 1.68, 1.08, 2.115, PI + 0.35, { roll: -0.12, drop: 0.12, s: 0.16 });
  /* its needle, and the little red flag that has been up since 1968 */
  const nb = new Builder();
  nb.use(paint(), '#a82c1e');
  nb.box(0, 0, 0, 0.005, 0.052, 0.002);
  const needle = nb.build();
  nb.use(paint(), '#a82c1e');
  nb.box(0, 0, 0, 0.04, 0.03, 0.002);
  const flag = nb.build(),
    head = new THREE.Group();
  head.position.set(M[0], 0, M[2]);
  head.rotation.y = M[3];
  needle.position.set(0, 1.202, 0.049);
  flag.position.set(0.04, 1.235, 0.0485);
  for (const q of [needle, flag]) q.traverse((o: any) => o.isMesh && (o.matrixAutoUpdate = true));
  head.add(needle, flag);
  w.scene.add(head);
  let left = 0;
  const set = (k: number) => {
    left = clamp(k);
    needle.rotation.z = lerp(PI / 2 - 0.15, -PI / 2 + 0.15, left);
    flag.position.y = left > 0.02 ? 1.195 : 1.232;
    flag.visible = left < 0.02;
  };
  set(0);
  w.ups.push((dt) => {
    if (left > 0) set(left - dt / 42);
  });
  /** put a coin in: the needle goes over, ticks back, and it is a minute that has been paid for */
  w.obj.meter = { p: V(1.62, 1.18, 2.2), pay: () => set(1), left: () => left };
}
// ---------------------------------------------------------------- the pane onto the street
export function shopWindow(w: World, x: number, z: number, W: number, y0: number, y1: number, v: 'fri' | 'sat') {
  const b = w.b,
    [c, g] = canvas(1024, 420);
  /* gold leaf, a black edge, and the arch somebody measured with a dinner plate */
  const word = (t: string, y: number, px: number, bend: number, sp: number) => {
    g.font = `800 ${px}px ${F.ov}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const n = t.length;
    [...t].forEach((ch, i) => {
      const k = (i - (n - 1) / 2) / ((n - 1) / 2 || 1);
      g.save();
      g.translate(512 + k * sp, y + bend * k * k);
      g.rotate((k * bend * 2) / sp);
      g.lineJoin = 'round';
      g.strokeStyle = '#1c1409';
      g.lineWidth = px * 0.12;
      g.strokeText(ch, 0, 0);
      const q = g.createLinearGradient(0, -px / 2, 0, px / 2);
      q.addColorStop(0, '#f4dc94');
      q.addColorStop(0.5, '#c89a3c');
      q.addColorStop(1, '#e8c870');
      g.fillStyle = q;
      g.fillText(ch, 0, 0);
      g.restore();
    });
  };
  word('MARROW', 120, 150, 46, 372);
  word('POLICE', 286, 128, 0, 300);
  g.fillStyle = '#d8b058';
  g.strokeStyle = '#1c1409';
  g.lineWidth = 5;
  g.font = `700 40px ${F.ov}`;
  for (const t of ['PLEASE COME IN. IT IS WARMER.']) {
    g.strokeText(t, 512, 382);
    g.fillText(t, 512, 382);
  }
  const m = mat(null, { map: canvasTex(c), rough: 0.4, metal: 0.35, alphaTest: 0.42, side: THREE.DoubleSide, key: 'police gold' });
  b.use(m);
  b.pic(x, lerp(y0, y1, 0.6), z + 0.02, W * 0.72, W * 0.72 * (420 / 1024));
  /* it is warmer in here, and you can see that on the glass */
  if (v === 'fri') {
    const q = new THREE.Mesh(new THREE.PlaneGeometry(W, y1 - y0), rainPane('#c2ccd0', '#66727a', { a: 0.3, veil: 0.92 })),
      uv = q.geometry.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * W, uv.getY(i) * (y1 - y0));
    q.position.set(x, (y0 + y1) / 2, z + 0.012);
    q.renderOrder = 2;
    w.scene.add(q);
    w.disposables.push({ dispose: () => (q.geometry.dispose(), (q.material as THREE.Material).dispose()) });
  }
  /* a blind that has been let down once, in 1979, for the eclipse */
  b.use(paint(), '#d8d0b8');
  b.box(x, y1 - 0.05, z - 0.1, W - 0.04, 0.05, 0.05);
  const n = v === 'fri' ? 6 : 4;
  for (let i = 0; i < n; i++) {
    b.push()
      .t(x, y1 - 0.085 - i * 0.034, z - 0.1)
      .rx(0.5);
    b.box(0, 0, 0, W - 0.06, 0.002, 0.036);
    b.pop();
  }
  for (const s of [1, -1]) b.box(x + s * W * 0.32, y1 - 0.09 - n * 0.034, z - 0.1, 0.012, n * 0.034 + 0.05, 0.002);
  b.bar(x + W / 2 - 0.12, y1 - 0.06, z - 0.12, x + W / 2 - 0.12, y1 - 0.8, z - 0.12, 0.002, 4);
  return m;
}
// ---------------------------------------------------------------- the deputy
/** a small boat that has not got any further since last October */
function freighter(b: Builder) {
  const L = 0.44;
  b.use(gloss(), '#7a2c22');
  const hull = (y: number, k: number) => {
    const p: number[][] = [];
    for (let i = 0; i <= 12; i++) {
      const u = i / 12,
        q = Math.min(1, Math.pow(Math.min(u * 7, (1 - u) * 11), 0.55)) * k;
      p.push([lerp(-L / 2, L / 2, u), y, 0.034 * q]);
    }
    return p;
  };
  const A = hull(0, 0.82),
    B = hull(0.045, 1);
  for (const s of [1, -1])
    b.surf(
      12,
      1,
      (u, v) => {
        const i = Math.round(u * 12),
          q = v > 0.5 ? B[i] : A[i];
        return [q[0], q[1], q[2] * s];
      },
      { flip: s < 0 },
    );
  b.use(paint(), '#b8926a');
  b.surf(12, 1, (u, v) => {
    const q = B[Math.round(u * 12)];
    return [q[0], q[1] - 0.004, lerp(q[2], -q[2], v)];
  });
  /* hatches */
  b.col('#7a4a34');
  for (let i = 0; i < 9; i++) b.box(-0.115 + i * 0.03, 0.041, 0, 0.022, 0.005, 0.046);
  b.use(paint(), '#ece2c8');
  b.box(-0.165, 0.041, 0, 0.05, 0.026, 0.05, { r: 0.003 });
  b.box(-0.165, 0.067, 0, 0.036, 0.018, 0.044, { r: 0.003 });
  b.box(0.172, 0.041, 0, 0.044, 0.022, 0.044, { r: 0.003 });
  b.use(gloss(), '#2a2620');
  b.cyl(0.176, 0.063, 0, 0.01, 0.009, 0.03, 10);
  b.use(wood(), '#c89a64');
  b.bar(-0.1, 0.044, 0, -0.1, 0.16, 0, 0.0025, 6);
  b.bar(0.12, 0.044, 0, 0.12, 0.15, 0, 0.0025, 6);
}
export function gil(w: World, S: Sheet) {
  const b = w.b,
    D: P4 = [-1.95, 0, -0.98, 0],
    H = 0.76;
  at(b, D, () => {
    /* an oak desk with a drawer that needs a knee */
    b.use(wood(), '#9a6a3c');
    b.box(0, H - 0.04, 0, 1.46, 0.04, 0.74, { r: 0.012 });
    for (const s of [1, -1]) b.box(s * 0.53, 0.04, 0, 0.36, H - 0.08, 0.68);
    b.box(0, 0.2, 0.3, 0.74, 0.5, 0.022);
    b.col('#84582f');
    for (const s of [1, -1])
      for (let i = 0; i < 3; i++) b.box(s * 0.53, 0.08 + i * 0.215, -0.343 - (s > 0 && i === 2 ? 0.05 : 0), 0.31, 0.195, 0.022, { r: 0.006 });
    b.use(chrome(), '#a8905a');
    for (const s of [1, -1])
      for (let i = 0; i < 3; i++) b.box(s * 0.53, 0.17 + i * 0.215, -0.362 - (s > 0 && i === 2 ? 0.05 : 0), 0.08, 0.016, 0.014);
    b.solid(0, 0, 0, 1.46, H, 0.74, { nocam: true });
    /* everything on it looks at his chair, which is behind it */
    b.push().t(0, H, 0).ry(PI);
    S.lie(b, 'note', 0.02, 0.0015, 0.06, 0.52, 0.37);
    S.lie(b, 'crossword', 0.09, 0.0045, 0.1, 0.2, 0.276, -0.14);
    b.use(gloss(), '#d8b23a');
    b.push().t(0.13, 0.009, 0.09).ry(0.6);
    b.bar(-0.09, 0, 0, 0.09, 0, 0, 0.004, 6);
    b.pop();
    b.push().t(-0.32, 0.002, 0.14).ry(0.22);
    S.card(b, 'white', 0, 0, 0, 0.001, 0.001, 0.001, paint(), '#d8b23a');
    b.use(paint(), '#d8c890');
    b.box(0, 0, 0, 0.215, 0.012, 0.285);
    S.lie(b, 'bait', 0, 0.0126, 0, 0.215, 0.285);
    b.pop();
    /* the shipyard */
    b.push().t(0.44, 0, -0.14).ry(0.16);
    b.use(wood(), '#b88a5a');
    for (const s of [1, -1]) b.box(s * 0.11, 0, 0, 0.012, 0.03, 0.09);
    b.push().t(0, 0.024, 0);
    freighter(b);
    b.pop();
    b.pop();
    b.push().t(0.5, 0.0, 0.1).ry(-0.2);
    b.use(mat('kraft'), '#8a7a6a');
    b.box(0, 0, 0, 0.33, 0.028, 0.15);
    S.lie(b, 'lid', 0, 0.0288, 0, 0.33, 0.15);
    b.pop();
    b.use(paint(), '#e8e0cc');
    b.cyl(0.29, 0, -0.27, 0.017, 0.017, 0.035, 12);
    b.use(wood(), '#a8743c');
    for (const y of [0, 0.032]) b.cyl(0.29, y, -0.27, 0.021, 0.021, 0.005, 12);
    b.use(chrome(), '#d0d0c8');
    b.bar(0.3, 0.012, -0.25, 0.27, 0.052, -0.275, 0.0008, 4);
    b.use(paint(), '#efe8d8');
    b.push()
      .t(0.21, 0.012, -0.2)
      .rz(PI / 2)
      .ry(0.4);
    b.cyl(0, -0.05, 0, 0.012, 0.014, 0.09, 10);
    b.pop();
    b.use(gloss(), '#a82c1e');
    b.push()
      .t(0.265, 0.012, -0.2)
      .rz(PI / 2);
    b.cyl(0, 0, 0, 0.006, 0.004, 0.02, 8);
    b.pop();
    /* a mug, half a sandwich, a telephone, and a picture turned a little away */
    b.use(china(), '#3a6a7a');
    b.lathe(
      -0.52,
      0,
      0.1,
      [
        [0.036, 0],
        [0.04, 0.008],
        [0.04, 0.088],
        [0.035, 0.088],
        [0.035, 0.03],
        [0.001, 0.028],
      ],
      16,
    );
    b.tube(
      [
        [-0.482, 0.07, 0.1],
        [-0.455, 0.062, 0.1],
        [-0.455, 0.03, 0.1],
        [-0.481, 0.022, 0.1],
      ],
      0.006,
      6,
    );
    b.use(paint(), '#e8e2d0');
    b.push().t(-0.56, 0.001, -0.16).ry(0.4);
    b.box(0, 0, 0, 0.24, 0.002, 0.2);
    b.use(mat('kraft'), '#c89a5a');
    b.prism(
      [
        [-0.05, -0.045],
        [0.06, -0.045],
        [-0.05, 0.065],
      ].map(([x, y]) => [x, y]),
      0,
      0.001,
    );
    b.box(-0.01, 0.002, 0, 0.1, 0.014, 0.085, { r: 0.004 });
    b.use(fabric(), '#c86a5a');
    b.box(-0.01, 0.016, 0, 0.102, 0.008, 0.087);
    b.use(mat('kraft'), '#c89a5a');
    b.box(-0.01, 0.024, 0, 0.1, 0.014, 0.085, { r: 0.004 });
    b.pop();
    b.pop();
  });
  N.deskphone(w, [-2.5, H, -0.72, 0.4], '#2a2a26');
  /* two men and a very small fish */
  b.push()
    .t(-1.34, H, -0.74)
    .ry(PI - 0.75)
    .rx(-0.16);
  b.use(wood(), '#7a5230');
  b.box(0, 0, 0, 0.15, 0.19, 0.012, { r: 0.003 });
  S.pic(b, 'two men', 0, 0.095, 0.0066, 0.126, 0.166);
  b.pop();
  N.swivel(w, [-1.95, 0, -1.62, 0.25], '#6a4a34');
  w.obj.crossword = V(-2.04, H + 0.02, -1.08);
  w.obj.bait = V(-1.63, H + 0.02, -1.12);
  w.obj.boat = V(-2.39, H + 0.08, -0.84);
  w.obj.twoMen = V(-1.34, H + 0.1, -0.74);
  w.obj.blotter = V(-1.95, H + 0.02, -1.05);
  w.obj.gilDesk = V(-1.95, H + 0.1, -0.98);
}
// ---------------------------------------------------------------- the radio, and the week on a map
export function radioCorner(w: World, S: Sheet) {
  const b = w.b,
    P: P4 = [-3.28, 0, -0.95, PI / 2],
    H = 0.74;
  N.table(w, P, 1.24, 0.56, H, '#8a6440');
  let dial!: THREE.Vector3;
  at(b, P, () => {
    b.push().t(0.12, H, -0.06);
    b.use(steel(), '#6a7268');
    b.box(0, 0, 0, 0.5, 0.21, 0.3, { r: 0.012 });
    b.use(gloss(), '#3a4440');
    b.box(0, 0.012, 0.15, 0.48, 0.186, 0.006);
    /* loudspeaker behind slots, dial, knobs, and a needle that jumps when nobody has said anything */
    b.use(black(), '#141311');
    for (let i = 0; i < 9; i++) b.box(-0.145, 0.034 + i * 0.016, 0.1535, 0.15, 0.007, 0.002);
    b.use(chrome(), '#a8a898');
    for (const [x, y, r] of [
      [0.0, 0.05, 0.017],
      [0.075, 0.05, 0.017],
      [0.15, 0.05, 0.026],
    ]) {
      b.push()
        .t(x, y, 0.153)
        .rx(PI / 2);
      b.cyl(0, 0, 0, r, r * 0.86, 0.018, 16);
      b.pop();
    }
    b.use(black(), '#0f0e0c');
    b.box(0.08, 0.095, 0.152, 0.19, 0.072, 0.004, { r: 0.002 });
    dial = b.world(0.08, 0.13, 0.156);
    b.pop();
    /* a microphone on a gooseneck with a bar to lean on */
    b.push().t(-0.3, H, 0.08).ry(0.15);
    b.use(steel(), '#5a625a');
    b.box(0, 0, 0, 0.12, 0.028, 0.15, { r: 0.01 });
    b.use(gloss(), '#a83a24');
    b.box(0, 0.028, 0.045, 0.08, 0.01, 0.035, { r: 0.004 });
    b.use(chrome(), '#a8a898');
    b.tube(
      [
        [0, 0.03, -0.04],
        [0, 0.12, -0.05],
        [0, 0.19, -0.03],
        [0, 0.225, 0.02],
      ],
      0.008,
      8,
    );
    b.push().t(0, 0.225, 0.02).rx(1.1);
    b.lathe(
      0,
      0,
      0,
      [
        [0.012, 0],
        [0.024, 0.012],
        [0.026, 0.05],
        [0.018, 0.064],
        [0.001, 0.068],
      ],
      14,
    );
    b.pop();
    b.pop();
    /* the log */
    b.push()
      .t(-0.02, H + 0.001, 0.18)
      .ry(-0.06);
    b.use(mat('kraft'), '#3a5a4a');
    b.box(-0.24, 0, 0.0, 0.22, 0.012, 0.3);
    S.lie(b, 'log', -0.24, 0.0128, 0, 0.21, 0.29);
    b.pop();
    b.use(gloss(), '#2a3a6a');
    b.bar(0.02, H + 0.005, 0.12, 0.14, H + 0.005, 0.17, 0.004, 6);
  });
  /* its dial is the last thing to go out at night */
  const q = new Builder();
  q.push()
    .t(dial.x, dial.y, dial.z)
    .ry(PI / 2);
  q.use(glow('#ffb860', 1.5));
  q.box(0, -0.026, 0, 0.17, 0.05, 0.001);
  q.pop();
  const lit = q.build(w.scene);
  w.light(dial.x + 0.25, dial.y + 0.05, dial.z, '#ffb060', 0.9, 1.6, { mesh: lit.children as any, tag: 'radio', pri: 0.6 });
  const nb = new Builder();
  nb.use(glow('#2a1206', 1));
  nb.box(0, 0, 0, 0.002, 0.042, 0.001);
  const needle = nb.build();
  needle.position.set(dial.x + 0.002, dial.y - 0.022, dial.z);
  needle.rotation.y = PI / 2;
  needle.traverse((o: any) => o.isMesh && (o.matrixAutoUpdate = true));
  w.scene.add(needle);
  let kick = 0;
  w.ups.push((dt, t) => {
    kick = Math.max(0, kick - dt * 1.4);
    needle.position.z = dial.z + 0.055 - 0.02 * Math.sin(t * 0.31) * Math.sin(t * 0.17) - 0.1 * kick * (0.6 + 0.4 * Math.sin(t * 31));
  });
  w.obj.radio = { p: V(dial.x, dial.y, dial.z), kick: (k = 1) => (kick = k), mic: V(-3.2, H + 0.2, -0.65) };
  w.obj.log = V(-3.1, H + 0.02, -0.69);
  /* on the wall above it */
  at(b, [-3.565, 1.72, -1.0, PI / 2], () => {
    b.use(wood(), '#6a4a2c');
    b.box(0, -0.395, 0, 1.03, 0.79, 0.014, { r: 0.004 });
    S.pic(b, 'map', 0, 0, 0.0082, 0.99, 0.742);
    b.use(gloss(), '#d8d0b8');
    for (const [x, y] of [
      [-0.47, 0.35],
      [0.47, 0.35],
      [-0.47, -0.35],
      [0.47, -0.35],
    ])
      b.sphere(x, y, 0.012, 0.009, 0.009, 0.009, 8, 6);
    b.push().t(0.66, 0.02, 0.002).rz(-0.03);
    S.card(b, 'ten', 0, -0.075, 0, 0.21, 0.143, 0.0015, paint(), '#efe6d0');
    b.pop();
  });
  w.obj.map = V(-3.54, 1.72, -1.0);
}
// ---------------------------------------------------------------- the coffee machine everybody warns you about
export function coffee(w: World, S: Sheet) {
  const b = w.b,
    x = -0.68,
    z = -2.27,
    H = 1.32;
  N.files(w, [-0.74, 0, z, 0], 2, H, '#6e7a6c');
  for (let i = 0; i < 2; i++)
    for (let k = 0; k < 4; k++) {
      const y = 0.05 + (k * (H - 0.08)) / 4 + (H - 0.08) / 4 - 0.0575;
      S.pic(b, 'f' + ((i * 4 + (3 - k)) % 6), -0.74 + i * 0.47, y, z + 0.3235, 0.13, 0.038);
    }
  b.push().t(x, H, z + 0.02);
  b.use(gloss(), '#c87f2c');
  b.box(0, 0, -0.02, 0.24, 0.035, 0.28, { r: 0.01 });
  b.box(0, 0.035, -0.11, 0.24, 0.26, 0.1, { r: 0.012 });
  b.box(0, 0.255, 0.0, 0.24, 0.1, 0.25, { r: 0.016 });
  b.use(black(), '#1a1612');
  b.cyl(0, 0.035, 0.035, 0.075, 0.075, 0.008, 20);
  b.lathe(
    0,
    0.2,
    0.035,
    [
      [0.03, 0],
      [0.066, 0.055],
    ],
    18,
  );
  b.box(0.085, 0.29, 0.126, 0.03, 0.02, 0.004);
  /* what is in it, and the pot round it */
  b.use(gloss(), '#0c0705');
  b.lathe(
    0,
    0.045,
    0.035,
    [
      [0.001, 0.0],
      [0.06, 0.002],
      [0.068, 0.03],
      [0.062, 0.075],
      [0.001, 0.078],
    ],
    20,
  );
  b.use(mat(null, { rough: 0.05, transparent: true, opacity: 0.42, env: 2.4, key: 'tumbler' }), '#a89880');
  b.lathe(
    0,
    0.043,
    0.035,
    [
      [0.058, 0],
      [0.072, 0.03],
      [0.066, 0.085],
      [0.045, 0.12],
      [0.048, 0.135],
    ],
    20,
  );
  b.use(black(), '#1a1612');
  b.tube(
    [
      [0.046, 0.17, 0.05],
      [0.1, 0.165, 0.075],
      [0.112, 0.12, 0.08],
      [0.075, 0.075, 0.06],
    ],
    0.009,
    7,
  );
  b.pop();
  /* yellow tape, once round and over the pot */
  for (const [y, a, W] of [
    [0.09, 0.12, 0.34],
    [0.215, -0.09, 0.34],
  ]) {
    b.push()
      .t(x, H + y, z + 0.158)
      .rz(a);
    S.pic(b, 'tape', 0, 0, 0, W, 0.026);
    b.pop();
  }
  const l = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.012, 0.003), glow('#ff5a2a', 3));
  l.position.set(x - 0.085, H + 0.3, z + 0.148);
  w.scene.add(l);
  /* four cups that nobody has taken */
  b.use(paint(), '#ece4d0');
  for (let i = 0; i < 4; i++) b.cyl(x + 0.24, H + i * 0.012, z + 0.06, 0.028, 0.037, 0.085, 14);
  for (const [n, dx, y, W, h, a] of [
    ['coffee0', -0.17, 1.98, 0.2, 0.145, 0.03],
    ['coffee1', 0.12, 1.86, 0.17, 0.116, -0.06],
    ['coffee2', 0.4, 1.98, 0.17, 0.219, 0.02],
  ] as [string, number, number, number, number, number][]) {
    b.push()
      .t(x + dx, y, -2.514)
      .rz(a);
    S.card(b, n, 0, -h / 2, 0, W, h, 0.001, paint(), '#efe6d0');
    b.pop();
  }
  steam(w, V(x, H + 0.24, z + 0.06), 6, 0.1, 0.5, 0.12);
  w.obj.coffee = V(x, H + 0.16, z + 0.05);
  w.obj.files = V(-0.27, 0.8, z + 0.3);
}
// ---------------------------------------------------------------- the chief
export function ada(w: World, S: Sheet, v: 'fri' | 'sat') {
  const b = w.b,
    D: P4 = [2.35, 0, -1.12, 0],
    H = 0.75;
  at(b, D, () => {
    b.use(steel(), '#7e8a80');
    b.box(0, H - 0.05, 0, 1.52, 0.05, 0.76, { r: 0.012 });
    for (const s of [1, -1]) b.box(s * 0.54, 0.04, 0, 0.4, H - 0.09, 0.7);
    b.box(0, 0.12, 0.33, 0.7, 0.58, 0.016);
    b.col('#8e9a90');
    for (const s of [1, -1]) for (let i = 0; i < 3; i++) b.box(s * 0.54, 0.08 + i * 0.205, -0.353, 0.35, 0.185, 0.018, { r: 0.006 });
    b.use(chrome(), '#b0b0a4');
    for (const s of [1, -1]) for (let i = 0; i < 3; i++) b.box(s * 0.54, 0.17 + i * 0.205, -0.37, 0.12, 0.014, 0.016);
    b.use(mat(null, { rough: 0.35, key: 'formica' }), '#5a6a5e');
    b.box(0, H, 0, 1.48, 0.004, 0.72);
    b.solid(0, 0, 0, 1.52, H, 0.76, { nocam: true });
    /* the plate has another name on its back. It was a perfectly good plate */
    b.push()
      .t(0.14, H + 0.004, 0.3)
      .ry(0.04);
    b.use(wood(), '#5e3a22');
    b.box(0, 0, 0, 0.3, 0.02, 0.05, { r: 0.004 });
    b.use(chrome(), '#b89048');
    b.box(0, 0.02, 0, 0.27, 0.058, 0.006);
    S.pic(b, 'plate ada', 0, 0.049, 0.0035, 0.264, 0.0565);
    b.push().ry(PI);
    S.pic(b, 'plate old', 0, 0.049, 0.0035, 0.264, 0.0565);
    b.pop();
    b.pop();
    /* two trays */
    for (const [i, n] of ['in', 'still in'].entries()) {
      const y = H + 0.006 + i * 0.09;
      b.use(chrome(), '#8a8a80');
      b.box(-0.58, y, 0.12, 0.26, 0.004, 0.34);
      for (const s of [1, -1]) {
        b.box(-0.58 + s * 0.13, y, 0.12, 0.004, 0.05, 0.34);
        b.bar(-0.58 + s * 0.128, H, 0.28, -0.58 + s * 0.128, y + 0.05, 0.28, 0.003, 5);
        b.bar(-0.58 + s * 0.128, H, -0.04, -0.58 + s * 0.128, y + 0.05, -0.04, 0.003, 5);
      }
      const n0 = i ? 11 : 4;
      const r = rng(4 + i);
      for (let k = 0; k < n0; k++) {
        b.use(paint(), r.pick(['#efe8d4', '#e8dcc0', '#f2ecdc', '#d8d8c8']));
        b.push()
          .t(-0.58 + r.r(-0.008, 0.008), y + 0.005 + k * 0.004, 0.12 + r.r(-0.012, 0.012))
          .ry(r.r(-0.04, 0.04));
        b.box(0, 0, 0, 0.215, 0.003, 0.28);
        b.pop();
      }
      S.pic(b, n, -0.58, y + 0.026, 0.292, 0.1, 0.036);
    }
    /* pencils, all sharp, all the same length */
    b.use(gloss(), '#8a9a8e');
    b.cyl(0.42, H + 0.004, 0.24, 0.036, 0.038, 0.1, 14, { cap: false });
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9;
      b.use(gloss(), '#d8a83a');
      b.bar(
        0.42 + Math.sin(a) * 0.012,
        H + 0.01,
        0.24 + Math.cos(a) * 0.012,
        0.42 + Math.sin(a) * 0.028,
        H + 0.175,
        0.24 + Math.cos(a) * 0.028,
        0.0036,
        6,
      );
    }
  });
  N.deskphone(w, [2.96, H + 0.004, -1.2, -0.3], '#2c3a34');
  w.obj.desk = V(2.35, H, -1.12);
  w.obj.phone = V(2.96, H + 0.08, -1.2);
  w.obj.plate = V(2.49, H + 0.04, -0.82);
  N.swivel(w, [2.35, 0, -1.84, 0], '#4a5a50');
  /* the letters: thirty-five, tied with the string from a cake box */
  const pile = new Builder(),
    r = rng(35);
  for (let i = 0; i < 35; i++) {
    pile
      .push()
      .t(r.r(-0.004, 0.004), i * 0.0034, r.r(-0.004, 0.004))
      .ry(r.r(-0.03, 0.03));
    pile.use(paint(), ['#ddd2b4', '#d4ccb4', '#e0d4b0'][i % 3]);
    pile.box(0, 0, 0, 0.17, 0.0028, 0.098);
    if (i > 32) S.lie(pile, 'env' + (i % 3), 0, 0.0031, 0, 0.17, 0.098);
    pile.pop();
  }
  const string = new Builder();
  string.use(paint(), '#d8d0bc');
  string.box(0, 0.06, 0.0502, 0.003, 0.122, 0.001);
  string.box(0, 0.1208, 0, 0.003, 0.0014, 0.1);
  string.box(0.0862, 0, 0, 0.001, 0.122, 0.003);
  string.box(0, 0.1212, 0, 0.172, 0.0014, 0.003);
  const g = new THREE.Group(),
    knot = string.build(g);
  pile.build(g);
  g.position.set(2.2, H + 0.0045, -1.06);
  g.rotation.y = 0.12;
  g.visible = v === 'sat';
  w.scene.add(g);
  /** the thirty-five letters on her desk, and the string round them */
  w.obj.letters = { g, string: knot, p: V(2.2, H + 0.12, -1.06) };
  if (v === 'sat') {
    /* a knife that opens letters, and a saucer with coins in it */
    b.use(chrome(), '#d0d0c4');
    b.push()
      .t(2.42, H + 0.007, -1.0)
      .ry(0.5);
    b.box(0, 0, 0, 0.15, 0.002, 0.014);
    b.use(wood(), '#4a2c1a');
    b.box(0.1, -0.002, 0, 0.07, 0.007, 0.016, { r: 0.003 });
    b.pop();
    b.use(china(), '#e8e0cc');
    b.lathe(
      2.62,
      H + 0.004,
      -0.92,
      [
        [0.03, 0],
        [0.066, 0.012],
        [0.064, 0.016],
        [0.03, 0.006],
        [0.001, 0.005],
      ],
      18,
    );
    for (let i = 0; i < 15; i++) {
      b.use(chrome(), i % 4 ? '#c8c4b4' : '#b0683c');
      b.push()
        .t(2.62 + r.r(-0.035, 0.035), H + 0.012 + i * 0.0009, -0.92 + r.r(-0.035, 0.035))
        .rx(r.r(-0.15, 0.15))
        .rz(r.r(-0.15, 0.15));
      b.cyl(0, 0, 0, 0.012, 0.012, 0.0016, 12);
      b.pop();
    }
    w.obj.coins = V(2.62, H + 0.02, -0.92);
  }
  // ---- the shelf on the other wall, and what is on it
  at(b, [3.44, 1.36, -1.3, -PI / 2], () => {
    b.use(wood(), '#8a5e38');
    b.box(0, 0, 0, 1.3, 0.03, 0.27, { r: 0.006 });
    for (const s of [1, -1]) {
      b.box(s * 0.52, -0.16, -0.12, 0.03, 0.16, 0.02);
      b.bar(s * 0.52, -0.14, -0.11, s * 0.52, -0.01, 0.08, 0.01, 6);
    }
    /* law, in the order in which it is needed */
    const c = ['#5a2c24', '#5a2c24', '#5a2c24', '#2c4450', '#2c4450', '#7a6a3a', '#3a4a34'];
    let x = 0.62;
    c.forEach((q, i) => {
      const W = 0.038 + (i % 3) * 0.008;
      x -= W;
      b.use(paint(), q);
      b.push()
        .t(x + W / 2, 0.03, -0.01)
        .rz(i === 6 ? 0.16 : 0);
      b.box(0, 0, 0, W - 0.003, 0.24 - (i % 2) * 0.02, 0.17);
      b.use(chrome(), '#c8a45a');
      for (const y of [0.05, 0.19]) b.box(0, y, 0.0855, W - 0.003, 0.004, 0.001);
      b.pop();
    });
    b.use(gloss(), '#e8e4d4');
    b.box(0.17, 0.03, 0, 0.24, 0.13, 0.16, { r: 0.012 });
    b.use(gloss(), '#2f7a4a');
    b.box(0.17, 0.075, 0.0805, 0.052, 0.016, 0.002);
    b.box(0.17, 0.057, 0.0805, 0.016, 0.052, 0.002);
  });
  w.obj.shelf = V(3.44, 1.5, -1.3);
  lantern(w, S, v);
  // ---- where the pictures were
  bare(w, S);
  /* her coat, and a hat she has worn once */
  at(b, [3.53, 1.72, 1.96, -PI / 2], () => {
    b.use(wood(), '#7a5230');
    b.box(0, -0.04, 0, 0.62, 0.08, 0.02, { r: 0.006 });
    b.use(chrome(), '#b89048');
    for (const x of [-0.22, 0, 0.22])
      b.tube(
        [
          [x, 0, 0.01],
          [x, -0.02, 0.05],
          [x, 0.02, 0.07],
        ],
        0.006,
        6,
      );
    at(b, [-0.22, 0.02, 0.0, 0.1], () => coat(b, '#46543c', { L: 1.02, k: 1.04, collar: '#6a5238', btn: '#c8a85a' }));
    b.use(fabric(), '#4a3a2c');
    b.push().t(0.22, 0.03, 0.08).rx(0.9);
    b.lathe(
      0,
      0,
      0,
      [
        [0.16, 0],
        [0.165, 0.006],
        [0.098, 0.014],
        [0.09, 0.09],
        [0.07, 0.108],
        [0.001, 0.112],
      ],
      20,
    );
    b.pop();
  });
  w.obj.coat = V(3.4, 1.3, 1.74);
}
/** the paper lantern she makes every October. It is not finished, and its name looks at the wall */
function lantern(w: World, S: Sheet, v: 'fri' | 'sat') {
  const b = new Builder(),
    [u0, v0, u1, v1] = S.uv('lantern'),
    k = 0.62,
    x = 3.42,
    y = 1.39,
    z = -1.72;
  b.push().t(0, 0, 0);
  /* the paper goes only as far as she has got */
  barrel(b, {
    k,
    paper: () => b.use(S.m, '#ffffff'),
    wood: () => b.use(wood(), '#a87a4a'),
    uv: (u, q) => [lerp(u0, u1, u), lerp(v0, v1, q)],
    v0: 0,
    v1: 0.64,
    seg: 30,
  });
  b.pop();
  const gr = b.build();
  gr.position.set(x, y, z);
  gr.traverse((o: any) => o.isMesh && (o.matrixAutoUpdate = true));
  w.scene.add(gr);
  gr.visible = v === 'fri';
  /* a ring in the dust, for the day after */
  const q = w.b;
  q.use(mat(null, { rough: 0.9, key: 'dust', decal: true }), '#a8906a');
  q.push().t(x, y + 0.0012, z);
  q.surf(22, 1, (u, t) => [Math.sin(u * TAU) * lerp(0.04, 0.075, t), 0, Math.cos(u * TAU) * lerp(0.04, 0.075, t)], {});
  q.pop();
  /** the half-finished lantern on the shelf. On Saturday it is not there: it hangs in the street, where it hangs every year */
  w.obj.lantern = { g: gr, p: V(x, y + 0.12, z) };
}
/** four pale rectangles and a pale fish. She has been chief for twelve years and has never hung a picture over any of them */
function bare(w: World, S: Sheet) {
  const b = w.b,
    pale = '#f0e9cf',
    /* the same plaster, twelve years cleaner */
    clean = mat('plaster', { bump: 0.35 });
  at(b, [3.57, 1.78, 0.42, -PI / 2], () => {
    const nail = (x: number, y: number) => {
      b.use(chrome(), '#7a7468');
      b.push()
        .t(x, y, 0.0)
        .rx(PI / 2);
      b.cyl(0, 0, 0, 0.004, 0.004, 0.024, 6);
      b.pop();
    };
    for (const [x, y, W, H, a] of [
      [-0.98, 0.02, 0.42, 0.32, 0.0],
      [-0.42, 0.1, 0.34, 0.44, 0.012],
      [0.02, -0.12, 0.26, 0.2, -0.01],
      [0.52, 0.14, 0.5, 0.36, 0.0],
    ]) {
      b.use(clean, pale);
      b.push().t(x, y, 0.0815).rz(a);
      b.box(0, -H / 2, 0, W, H, 0.0015);
      b.pop();
      nail(x, y + H / 2 + 0.03);
    }
    /* the pike */
    b.use(clean, pale);
    b.push().t(0.02, 0.26, 0.0815);
    b.prism(
      [
        [-0.34, 0.01],
        [-0.27, -0.022],
        [-0.16, -0.045],
        [0.02, -0.055],
        [0.16, -0.04],
        [0.24, -0.018],
        [0.31, -0.062],
        [0.29, 0],
        [0.32, 0.066],
        [0.24, 0.026],
        [0.16, 0.05],
        [0.13, 0.085],
        [0.06, 0.056],
        [-0.12, 0.05],
        [-0.26, 0.03],
      ],
      0,
      0.0015,
    );
    b.pop();
    nail(-0.12, 0.28);
    nail(0.12, 0.28);
  });
  w.obj.bare = V(3.5, 1.8, 0.4);
  /* one picture did come: twelve years ago, and nobody has taken the paper off */
  at(b, [3.44, 0, 1.18, -PI / 2], () => {
    b.push().rx(-0.13);
    b.use(mat('kraft'), '#d8b48c');
    b.box(0, 0.005, 0, 0.78, 0.6, 0.045, { r: 0.006 });
    b.use(paint(), '#e0d4b8');
    b.box(0, 0.003, 0, 0.008, 0.606, 0.052);
    b.box(0, 0.3, 0, 0.79, 0.008, 0.052);
    b.sphere(0, 0.305, 0.028, 0.02, 0.012, 0.012, 8, 6);
    b.col('#d8c088');
    b.box(-0.3, 0.52, 0.0232, 0.13, 0.03, 0.001);
    b.box(0.27, 0.05, 0.0232, 0.15, 0.03, 0.001);
    b.pop();
  });
  tagged(b, S, 't bag', 3.375, 0.42, 1.18, -PI / 2, { roll: 0.06, s: 0.17, drop: 0.09 });
  w.obj.wrapped = V(3.4, 0.4, 1.18);
}
