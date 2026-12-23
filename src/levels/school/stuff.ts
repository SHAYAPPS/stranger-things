// The furniture of a school that was new in 1952. Origin on the floor, facing +z, all of it made with whatever builder it is given.
import * as THREE from 'three';
import { Builder } from '../../gfx/builder';
import type { World } from '../../core/world';
import { glow, mat } from '../../gfx/materials';
import { damp, lerp, PI, rng, TAU } from '../../core/util';
export const pnt = () => mat(null, { rough: 0.55, key: 'ipaint' }),
  blk = () => mat(null, { rough: 0.45, key: 'iblack' }),
  chr = () => mat(null, { rough: 0.2, metal: 0.95 }),
  wd = () => mat('wood', { rough: 0.6 }),
  cloth = () => mat('fabric', { rough: 1 }),
  china = () => mat(null, { rough: 0.22, env: 1.2, key: 'china' }),
  clear = () => mat(null, { rough: 0.03, transparent: true, opacity: 0.13, env: 2.6, key: 'vitrine' });
/** the light in a fluorescent tube: one for the whole building, so that it costs one draw call */
export const tubeGlow = (() => {
  let m: THREE.Material | null = null;
  return () => (m ??= glow('#e4f4e8', 2.6));
})();
/** something at a place, turned */
export const at = (b: Builder, x: number, y: number, z: number, yaw: number, f: (b: Builder) => void) => {
  b.push().t(x, y, z).ry(yaw);
  f(b);
  b.pop();
};
/** one-piece desk: steel tube, plywood, a shelf for books. The child sits at the origin and looks along +z. Seat .42, top .7 */
export function desk(b: Builder, seed = 1, o: { frame?: string; top?: string; books?: boolean } = {}) {
  const r = rng(seed * 17 + 3),
    c = o.top || ['#d8a868', '#cf9c5c', '#dcb074'][seed % 3];
  b.use(wd(), c);
  b.box(0, 0.405, 0, 0.38, 0.022, 0.37, { r: 0.01 });
  b.push().t(0, 0.6, -0.2).rx(-0.12);
  b.box(0, 0, 0, 0.36, 0.2, 0.014, { r: 0.006 });
  b.pop();
  b.push().t(0, 0.69, 0.43).rx(0.07);
  b.box(0, 0, 0, 0.6, 0.022, 0.42, { r: 0.01 });
  b.pop();
  b.use(pnt(), o.frame || '#7d8a80');
  for (const s of [1, -1]) {
    b.tube(
      [
        [s * 0.17, 0.015, -0.24],
        [s * 0.17, 0.4, -0.17],
        [s * 0.17, 0.8, -0.215],
      ],
      0.011,
      5,
      false,
    );
    b.tube(
      [
        [s * 0.17, 0.4, -0.16],
        [s * 0.17, 0.4, 0.13],
        [s * 0.19, 0.03, 0.2],
      ],
      0.011,
      5,
      false,
    );
    b.tube(
      [
        [s * 0.19, 0.02, 0.18],
        [s * 0.2, 0.02, 0.56],
        [s * 0.2, 0.68, 0.5],
      ],
      0.011,
      5,
      false,
    );
  }
  b.box(0, 0.56, 0.42, 0.46, 0.012, 0.32);
  b.box(0, 0.56, 0.575, 0.46, 0.1, 0.01);
  if (o.books !== false)
    for (let i = 0, y = 0.572; i < 1 + (seed % 3); i++) {
      const h = r.r(0.016, 0.034);
      b.col(['#7a3a2a', '#2f5a5a', '#c8a03a', '#4a5a7a', '#8a7a5a'][r.i(0, 4)]);
      b.box(r.r(-0.08, 0.1), y, 0.4, 0.17, h, 0.23);
      y += h;
    }
}
/** small plywood chair for a nine-year-old: seat .36 */
export function smallChair(b: Builder, col = '#c8894a') {
  b.use(pnt(), '#8a9288');
  for (const s of [1, -1]) {
    b.tube(
      [
        [s * 0.15, 0.01, -0.19],
        [s * 0.145, 0.34, -0.14],
        [s * 0.15, 0.64, -0.185],
      ],
      0.0095,
      5,
      false,
    );
    b.tube(
      [
        [s * 0.145, 0.34, -0.14],
        [s * 0.145, 0.345, 0.12],
        [s * 0.155, 0.01, 0.17],
      ],
      0.0095,
      5,
      false,
    );
  }
  b.use(wd(), col);
  b.box(0, 0.345, 0, 0.33, 0.018, 0.32, { r: 0.008 });
  b.push().t(0, 0.49, -0.168).rx(-0.14);
  b.box(0, 0, 0, 0.32, 0.15, 0.012, { r: 0.005 });
  b.pop();
}
/** a table for two of them: 1.15 wide, .57 high */
export function twoTable(b: Builder, col = '#d0a468', W = 1.15, D = 0.5, H = 0.57) {
  b.use(wd(), col);
  b.box(0, H - 0.025, 0, W, 0.025, D, { r: 0.01 });
  b.use(pnt(), '#8a9288');
  b.box(0, H - 0.11, 0, W - 0.08, 0.012, D - 0.08);
  for (const s of [1, -1])
    for (const q of [1, -1]) b.bar(s * (W / 2 - 0.06), 0, q * (D / 2 - 0.05), s * (W / 2 - 0.08), H - 0.03, q * (D / 2 - 0.07), 0.012, 6);
}
/** steel desk for a grown-up, 1.4 wide. The person sits at -z */
export function bigDesk(b: Builder, o: { W?: number; col?: string; top?: string } = {}) {
  const W = o.W ?? 1.4,
    D = 0.72,
    c = o.col || '#7d8a80';
  b.use(pnt(), c);
  for (const s of [1, -1]) {
    b.box(s * (W / 2 - 0.22), 0.08, 0, 0.42, 0.62, D - 0.06, { r: 0.01 });
    for (let i = 0; i < 3; i++) {
      b.col(new THREE.Color(c).multiplyScalar(1.09));
      b.box(s * (W / 2 - 0.22), 0.1 + i * 0.2, -D / 2 + 0.024, 0.38, 0.185, 0.014, { r: 0.006 });
    }
    b.col(c);
    for (const z of [1, -1]) b.box(s * (W / 2 - 0.22), 0, z * (D / 2 - 0.08), 0.36, 0.08, 0.05);
  }
  b.box(0, 0.3, D / 2 - 0.05, W - 0.8, 0.4, 0.016);
  b.use(chr(), '#b8b4a8');
  for (const s of [1, -1]) for (let i = 0; i < 3; i++) b.box(s * (W / 2 - 0.22), 0.2 + i * 0.2, -D / 2 + 0.006, 0.12, 0.016, 0.02);
  b.use(wd(), o.top || '#a87a48');
  b.box(0, 0.7, 0, W, 0.032, D, { r: 0.012 });
  b.solid(0, 0, 0, W, 0.74, D, { nocam: true });
}
/** plain wooden chair for grown-ups, seat .45 */
export function woodChair(b: Builder, col = '#9a6a3c', solid = true) {
  b.use(wd(), col);
  for (const s of [1, -1]) {
    b.bar(s * 0.19, 0, 0.19, s * 0.17, 0.44, 0.17, 0.016, 6);
    b.bar(s * 0.2, 0, -0.21, s * 0.17, 0.44, -0.18, 0.016, 6);
    b.bar(s * 0.17, 0.44, -0.18, s * 0.18, 0.9, -0.26, 0.015, 6);
  }
  b.box(0, 0.425, 0, 0.42, 0.03, 0.42, { r: 0.012 });
  b.push().t(0, 0.66, -0.225).rx(-0.17);
  b.box(0, 0, 0, 0.38, 0.22, 0.018, { r: 0.008 });
  b.pop();
  /* it ends under the knees: whoever sits on it finds the table in front of them, not their own chair */
  if (solid) b.solid(0, 0, -0.08, 0.4, 0.9, 0.4, { nocam: true });
}
/** a run of tall lockers against a wall at -z. `n` of them, .3 wide, 1.72 high. `open`: which ones stand open and how far */
export function lockers(
  b: Builder,
  n: number,
  o: {
    c?: string[];
    /** these stand open, by so much */ open?: Record<number, number>;
    number?: (i: number, x: number) => void;
    /** these are real cupboards without a door: hang a LockerDoor in front, and put something in */ hollow?: number[];
  } = {},
) {
  const W = 0.3,
    H = 1.56,
    c = o.c || LOCKER,
    box = (i0: number, i1: number) => i1 > i0 && b.box(((i0 + i1 - 1) * W) / 2, 0.12, 0.17, (i1 - i0) * W, H + 0.04, 0.34);
  b.use(pnt(), '#2f3a38');
  b.box(((n - 1) * W) / 2, 0, 0.18, n * W, 0.12, 0.34);
  b.col('#4a625c');
  let from = 0;
  for (const i of [...(o.hollow || [])].sort((p, q) => p - q)) {
    box(from, i);
    from = i + 1;
    const x = i * W;
    b.col('#5a726c');
    b.box(x, 0.12, 0.012, W, H + 0.04, 0.02);
    for (const s of [1, -1]) b.box(x + s * (W / 2 - 0.004), 0.12, 0.17, 0.008, H + 0.04, 0.34);
    for (const y of [0.12, 1.24, H + 0.14]) b.box(x, y, 0.17, W, 0.02, 0.32);
    b.col('#4a625c');
  }
  box(from, n);
  b.push()
    .t(((n - 1) * W) / 2, H + 0.16, 0.18)
    .rx(0.32);
  b.box(0, 0, 0, n * W, 0.02, 0.42);
  b.pop();
  for (let i = 0; i < n; i++) {
    if (o.hollow?.includes(i)) continue;
    const x = i * W,
      k = o.open?.[i];
    if (k) {
      b.use(pnt(), '#1c2422');
      b.box(x, 0.15, 0.342, W - 0.03, H - 0.02, 0.004);
    }
    b.push().t(x - W / 2 + 0.008, 0, 0.342);
    if (k) b.ry(-k);
    b.push().t(W / 2 - 0.008, 0, 0);
    b.use(pnt(), c[(i * 7) % c.length]);
    b.box(0, 0.135, 0.009, W - 0.014, H, 0.02, { r: 0.005 });
    b.use(blk(), '#141a18');
    for (const y of [1.44, 1.475, 1.51, 0.26, 0.295, 0.33]) b.pic(0, y, 0.0205, 0.13, 0.011);
    b.use(chr(), '#c0beb0');
    b.box(W * 0.3, 0.86, 0.022, 0.03, 0.13, 0.014, { r: 0.004 });
    b.sphere(W * 0.3, 0.83, 0.034, 0.018, 0.018, 0.012, 8, 5);
    b.pop();
    b.pop();
    if (!k) o.number?.(i, x);
  }
}
const LOCKER = ['#5f7f76', '#5a7a72', '#648479'];
/** a locker door that opens. Hinge on the left, x and z are the middle of the locker and the face of the row, which looks to +z */
export class LockerDoor {
  g = new THREE.Group();
  a = 0;
  t = 0;
  constructor(w: World, i: number, x: number, z: number, paint?: (b: Builder) => void) {
    const W = 0.3,
      b = new Builder();
    b.push().t(W / 2 - 0.008, 0, 0);
    b.use(pnt(), LOCKER[(i * 7) % LOCKER.length]);
    b.box(0, 0.135, 0.009, W - 0.014, 1.56, 0.02, { r: 0.005 });
    b.col('#141a18');
    for (const y of [1.44, 1.475, 1.51, 0.26, 0.295, 0.33]) b.pic(0, y, 0.0205, 0.13, 0.011);
    b.col('#c0beb0');
    b.box(W * 0.3, 0.86, 0.022, 0.03, 0.13, 0.014, { r: 0.004 });
    b.sphere(W * 0.3, 0.83, 0.034, 0.018, 0.018, 0.012, 8, 5);
    paint?.(b);
    b.pop();
    const m = b.build();
    m.traverse((q: any) => {
      q.matrixAutoUpdate = true;
      if (q.isMesh) q.castShadow = false;
    });
    this.g.add(m);
    this.g.position.set(x - W / 2 + 0.008, 0, z);
    w.scene.add(this.g);
    w.ups.push((dt) => {
      if (Math.abs(this.a - this.t) < 1e-4) return;
      this.a = damp(this.a, this.t, this.t ? 7 : 11, dt);
      this.g.rotation.y = -this.a;
    });
  }
  open(k = 1.75) {
    this.t = k;
    return this;
  }
  close() {
    this.t = 0;
    return this;
  }
}
/** a coat on a hook. The hook is at the origin, the wall behind it at -z */
export function coat(b: Builder, c: string, o: { L?: number; W?: number; seed?: number; hood?: string } = {}) {
  const L = o.L ?? 0.62,
    W = o.W ?? 0.19,
    r = rng((o.seed ?? 1) * 13 + 5),
    ph = r() * 6,
    lean = r.r(-0.03, 0.03);
  b.use(cloth(), c);
  const f = (u: number, v: number) => {
    const a = u * TAU,
      w = W * (0.34 + 0.66 * Math.pow(Math.min(1, v * 2.2), 0.6)) * (1 + 0.07 * Math.sin(a * 5 + ph) * v),
      d = lerp(0.045, 0.105, Math.min(1, v * 1.6)) * (1 + 0.16 * Math.sin(a * 4 + ph * 2) * v);
    return [Math.sin(a) * w + lean * v, -v * L, 0.1 + Math.cos(a) * d - 0.02 * v];
  };
  b.surf(16, 6, f, { closed: true, flip: true, us: 1.4, vs: 1.2, shade: (u, v) => 0.86 + 0.14 * Math.cos(u * TAU * 4 + ph) - 0.12 * v });
  for (const s of [1, -1])
    b.tube(
      [
        [s * W * 0.6, -0.1, 0.1],
        [s * W * 1.12, -0.24, 0.11],
        [s * W * 1.16 + lean, -L * 0.82, 0.12 + r.r(-0.02, 0.03)],
      ],
      (t) => 0.048 - t * 0.008,
      7,
    );
  if (o.hood) {
    b.col(o.hood);
    b.sphere(0, -0.03, 0.12, 0.1, 0.07, 0.06, 9, 6);
  }
}
/** a pair of wet boots, side by side */
export function boots(b: Builder, c: string, s = 1) {
  b.use(mat(null, { rough: 0.35, key: 'rubber' }), c);
  for (const q of [1, -1]) {
    b.cyl(q * 0.055, 0.02, -0.02, 0.042 * s, 0.05 * s, 0.19 * s, 9);
    b.box(q * 0.055, 0, 0.03, 0.085, 0.07, 0.22 * s, { r: 0.03 });
    b.box(q * 0.055, 0, 0.03, 0.09, 0.018, 0.23 * s, { r: 0.006 });
  }
}
/** one mitten lying down, thumb to the side */
export function mitten(b: Builder, c: string, cuff: string, s = 1) {
  b.use(cloth(), c);
  b.push().s(s);
  b.sphere(0, 0.018, 0.02, 0.045, 0.02, 0.07, 9, 6);
  b.sphere(0.05, 0.016, -0.005, 0.02, 0.016, 0.036, 7, 5);
  b.col(cuff);
  b.box(0, 0.002, -0.075, 0.075, 0.03, 0.06, { r: 0.012 });
  b.pop();
}
/** a cast-iron radiator, n ribs of 6 cm, middle at the origin */
export function radiator(b: Builder, n: number, H = 0.66, c = '#a8a498') {
  b.use(pnt(), c);
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 0.062;
    for (const z of [-0.05, 0.05]) b.cyl(x, 0.09, z, 0.021, 0.021, H - 0.13, 7, { cap: false });
    b.box(x, H - 0.06, 0, 0.05, 0.06, 0.17, { r: 0.022 });
    b.box(x, 0.06, 0, 0.05, 0.05, 0.17, { r: 0.02 });
    if (i === 0 || i === n - 1) for (const z of [-0.05, 0.05]) b.box(x, 0, z, 0.035, 0.08, 0.035);
  }
  const L = (n * 0.062) / 2;
  b.bar(L, 0.12, 0, L + 0.09, 0.12, 0, 0.014, 6);
  b.bar(L + 0.09, 0.12, 0, L + 0.09, 0, 0, 0.014, 6);
  b.use(blk(), '#2a2622');
  b.cyl(L + 0.09, 0.15, 0, 0.026, 0.026, 0.02, 10);
  b.solid(0, 0, 0, n * 0.062, H, 0.2, { nocam: true });
}
/** a long lamp with two tubes under the ceiling, along x. Returns nothing: the light itself is the level's business */
export function tubeLamp(b: Builder, L = 1.2, on: THREE.Material | null = tubeGlow()) {
  b.use(pnt(), '#d8d8ce');
  b.box(0, -0.05, 0, L + 0.08, 0.05, 0.24);
  b.box(0, -0.075, 0, L + 0.08, 0.026, 0.07);
  b.use(on || pnt(), on ? '#ffffff' : '#c8ccc4');
  for (const s of [1, -1]) {
    b.push()
      .t(-L / 2, -0.092, s * 0.07)
      .rz(-PI / 2);
    b.cyl(0, 0, 0, 0.017, 0.017, L, 7, { cap: false });
    b.pop();
  }
}
/** a loudspeaker in a wooden box, high on the wall */
export function speaker(b: Builder) {
  b.use(wd(), '#9a6a3c');
  b.box(0, 0, 0.08, 0.34, 0.3, 0.16, { r: 0.01 });
  b.use(cloth(), '#8a7a5a');
  b.pic(0, 0.15, 0.1615, 0.27, 0.23);
}
/** a prize: a cup, a figure on a stand, a plate */
export function prize(b: Builder, k: number, s = 1, dull = 0) {
  const gold = mat(null, { rough: 0.24, metal: 0.9, key: 'prize' }),
    c = dull ? '#8a7448' : k % 2 ? '#d8b45a' : '#c8c4b4';
  b.push().s(s);
  b.use(wd(), '#4a2c18');
  b.box(0, 0, 0, 0.11, 0.045, 0.11, { r: 0.006 });
  b.box(0, 0.045, 0, 0.08, 0.02, 0.08);
  b.use(gold, c);
  if (k % 3 === 2) {
    b.push()
      .t(0, 0.17, 0)
      .rx(PI / 2 - 0.2);
    b.cyl(0, 0, 0, 0.095, 0.095, 0.01, 20);
    b.pop();
  } else {
    const H = k % 3 ? 0.26 : 0.19;
    b.lathe(
      0,
      0.065,
      0,
      [
        [0.03, 0],
        [0.012, 0.02],
        [0.012, H * 0.36],
        [0.036, H * 0.44],
        [0.058, H * 0.7],
        [0.064, H],
        [0.058, H],
        [0.03, H * 0.52],
      ],
      14,
    );
    for (const q of [1, -1])
      b.tube(
        [
          [q * 0.056, 0.065 + H * 0.92, 0],
          [q * 0.1, 0.065 + H * 0.84, 0],
          [q * 0.088, 0.065 + H * 0.6, 0],
          [q * 0.045, 0.065 + H * 0.54, 0],
        ],
        0.0055,
        5,
      );
  }
  b.pop();
}
/** papers in a heap, never quite square */
export function heap(b: Builder, n: number, c = '#efe8d4', seed = 1, W = 0.21, D = 0.28) {
  const r = rng(seed * 7 + 1);
  b.use(pnt(), c);
  for (let i = 0; i < n; i++) {
    b.push()
      .t(r.r(-0.008, 0.008), i * 0.012, r.r(-0.008, 0.008))
      .ry(r.r(-0.07, 0.07));
    b.col(new THREE.Color(c).multiplyScalar(0.9 + 0.1 * (i % 2)));
    b.box(0, 0, 0, W, 0.011, D);
    b.pop();
  }
}
/** a cheap bicycle for a rack: wheels, frame, bars, seat. Leans on its stand. Front to +z */
export function rackBike(b: Builder, c: string, o: { basket?: boolean; s?: number; flag?: string } = {}) {
  const s = o.s ?? 1,
    R = 0.25 * s,
    z0 = -0.46 * s,
    z1 = 0.46 * s,
    tire = blk();
  b.push().rz(0.09);
  b.use(tire, '#1c1a18');
  for (const z of [z0, z1]) {
    const p: number[][] = [];
    for (let i = 0; i <= 18; i++) p.push([0, R + 0.02 + Math.cos((i / 18) * TAU) * R, z + Math.sin((i / 18) * TAU) * R]);
    b.tube(p, 0.019, 5, false);
  }
  b.use(chr(), '#b8b8b0');
  for (const z of [z0, z1])
    for (let i = 0; i < 4; i++)
      b.bar(
        0,
        R + 0.02 - Math.cos((i * PI) / 4) * R,
        z - Math.sin((i * PI) / 4) * R,
        0,
        R + 0.02 + Math.cos((i * PI) / 4) * R,
        z + Math.sin((i * PI) / 4) * R,
        0.0025,
        3,
      );
  b.bar(-0.27, 0.92 * s, 0.3 * s, 0.27, 0.92 * s, 0.3 * s, 0.011, 6);
  b.bar(0, 0.72 * s, 0.34 * s, 0, 0.92 * s, 0.3 * s, 0.012, 6);
  b.use(pnt(), c);
  const H = [0, 0.7 * s, 0.34 * s],
    S = [0, 0.66 * s, -0.2 * s],
    P = [0, 0.28 * s, -0.08 * s],
    q = (a: number[], d: number[], r = 0.015) => b.bar(a[0], a[1], a[2], d[0], d[1], d[2], r * s, 6);
  q(H, S);
  q(H, P, 0.018);
  q(S, P);
  for (const x of [0.035, -0.035]) {
    b.bar(x, R + 0.02, z0, x * 0.4, P[1], P[2], 0.009, 5);
    b.bar(x, R + 0.02, z0, x * 0.4, S[1] - 0.02, S[2], 0.008, 5);
    b.bar(x, R + 0.02, z1, x * 0.6, H[1], H[2], 0.011, 5);
  }
  b.use(blk(), '#221e1a');
  b.sphere(0, 0.76 * s, -0.24 * s, 0.075, 0.035, 0.13, 10, 6);
  for (const x of [0.27, -0.27]) b.bar(x, 0.92 * s, 0.3 * s, x * 1.0, 0.915 * s, 0.2 * s, 0.017, 6);
  if (o.basket) {
    b.use(wd(), '#d8c8a0');
    b.box(0, 0.68 * s, 0.5 * s, 0.32, 0.2, 0.2);
  }
  if (o.flag) {
    b.use(cloth(), o.flag);
    for (const x of [0.29, -0.29]) for (let i = 0; i < 4; i++) b.bar(x, 0.9 * s, 0.2 * s, x + (i - 1.5) * 0.03, 0.74 * s, 0.17 * s, 0.003, 3);
  }
  b.pop();
}
/** a wall clock without hands on the wall at -z: the sheet has the face, this has the rim and the hands */
export function hands(b: Builder, h: number, m: number, R = 0.15) {
  b.use(blk(), '#1a1714');
  b.push().t(0, 0, 0.034);
  b.push().rz(-((h % 12) + m / 60) * (TAU / 12));
  b.box(0, -0.012, 0, 0.014, R * 0.56, 0.004);
  b.pop();
  b.push().rz(-(m / 60) * TAU);
  b.box(0, -0.018, 0.005, 0.009, R * 0.84, 0.004);
  b.pop();
  b.pop();
  b.use(pnt(), '#3a342c');
  b.push().rx(PI / 2);
  b.cyl(0, 0, 0, R + 0.014, R + 0.014, 0.024, 26, { cap: false });
  b.pop();
  b.tube(
    Array.from({ length: 27 }, (_, i) => [Math.sin((i / 26) * TAU) * (R + 0.008), Math.cos((i / 26) * TAU) * (R + 0.008), 0.028]),
    0.011,
    6,
    false,
  );
}
/** a potted plant that somebody has given up on, a little */
export function plant(b: Builder, seed = 1, H = 0.4, c = '#5a7a44', pot = '#a8603c') {
  const r = rng(seed * 29);
  b.use(mat(null, { rough: 0.9, key: 'clay' }), pot);
  b.lathe(
    0,
    0,
    0,
    [
      [0.06, 0],
      [0.085, 0.12],
      [0.095, 0.12],
      [0.095, 0.15],
      [0.08, 0.15],
      [0.078, 0.13],
    ],
    12,
  );
  b.col('#2a1e14');
  b.cyl(0, 0.125, 0, 0.078, 0.078, 0.004, 12);
  b.use(mat(null, { rough: 0.7, side: THREE.DoubleSide, key: 'leafy' }), c);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + r(),
      L = H * r.r(0.55, 1),
      w = 0.022 + r() * 0.012,
      k = r.r(0.5, 1.1);
    b.push().t(0, 0.13, 0).ry(a);
    b.surf(2, 5, (u, v) => [(u - 0.5) * 2 * w * Math.sin(Math.min(1, v * 1.15 + 0.12) * PI), Math.sin(v * 1.9 * k) * L * 0.72, v * L * 0.62 * k], {
      shade: (_u, v) => 0.7 + 0.4 * v,
    });
    b.pop();
  }
}
/** a row of books standing on a shelf from x0 to x1, one of them leaning */
export function row(b: Builder, x0: number, x1: number, y: number, z: number, seed = 1, o: { h?: number; d?: number; dull?: number } = {}) {
  const r = rng(seed * 101 + 7),
    C = ['#7a3a2a', '#2f4f5a', '#b8923e', '#46603f', '#5a3f56', '#a85a34', '#8a8068', '#2a3440', '#c0b494'];
  b.use(mat(null, { rough: 0.85, key: 'bookcloth' }));
  let x = x0;
  while (x < x1 - 0.02) {
    const t = r.r(0.016, 0.042),
      h = (o.h ?? 0.25) * r.r(0.72, 1),
      c = new THREE.Color(r.pick(C)).multiplyScalar(r.r(0.75, 1.1)),
      lean = r() < 0.07 ? 0.22 : 0;
    b.col(c);
    b.push()
      .t(x + t / 2 + lean * 0.12, y, z)
      .rz(lean ? 0.2 : 0);
    b.box(0, 0, 0, t - 0.0015, h, (o.d ?? 0.18) * r.r(0.85, 1));
    b.pop();
    x += t + lean * 0.35;
  }
}
