// What moves by itself: three cars, because there are only so many cars in town, the bus, gulls far away, a curtain in an upstairs window.
// People and animals are not in here (`play/folk`).
//
//     const life = w.obj.life as Life;
//     life.hush();          // whoever is on the road drives out of the picture, nobody comes after them
//     life.hush(false);     // and here they are again
//     life.bus();           // it comes now
//
// They stop for anybody who is on the road or waits at the crossing, for each other, and at corners. During a cut scene there is no traffic at all.
import * as THREE from 'three';
import { Builder } from '../../gfx/builder';
import { glow, mat, U, FOG_PARS } from '../../gfx/materials';
import { carBody, type CarKind } from '../../kit/cars';
import { cut, fit, F, stick } from '../../kit/signs';
import { A } from '../../core/audio';
import { E } from '../../core/engine';
import type { Loop } from '../../core/sound';
import type { Col } from '../../core/phys';
import type { Town } from './plan';
import { clamp, damp, lerp, PI, rng, smooth, TAU, V } from '../../core/util';
export interface Life {
  /** is anybody driving about? By day yes, at any other hour only when a scene asks for it */
  traffic: boolean;
  hush(on?: boolean): void;
  /** the bus, once a day. It waits at the third bench, whether somebody is sitting there or not */
  bus(): void;
  /** the next car, now */
  car(): void;
  /** where they are: for a camera that wants to follow one */
  cars: Car[];
}

// ---------------------------------------------------------------- roads
/** a way through town, sampled every half meter */
interface Way {
  p: { x: number; z: number; yaw: number; v: number }[];
  /** where the bus waits, in samples */
  stop?: number;
}
const STEP = 0.5,
  FAST = 8.6;
const way = (c: number[][], r = 5.5): Way => {
  /* corners become quarter circles */
  const q: number[][] = [c[0]];
  for (let i = 1; i < c.length - 1; i++) {
    const [a, b, d] = [c[i - 1], c[i], c[i + 1]],
      l0 = Math.hypot(b[0] - a[0], b[1] - a[1]),
      l1 = Math.hypot(d[0] - b[0], d[1] - b[1]),
      u = [(b[0] - a[0]) / l0, (b[1] - a[1]) / l0],
      w = [(d[0] - b[0]) / l1, (d[1] - b[1]) / l1],
      bend = Math.abs(u[0] * w[1] - u[1] * w[0]),
      k = Math.min(c[i][2] ?? r, l0 * 0.48, l1 * 0.48) * (bend < 0.7 ? 0.8 : 1);
    for (let j = 0; j <= 10; j++) {
      const t = j / 10,
        A0 = [b[0] - u[0] * k, b[1] - u[1] * k],
        B0 = [b[0] + w[0] * k, b[1] + w[1] * k];
      q.push([0, 1].map((n) => (1 - t) * (1 - t) * A0[n] + 2 * t * (1 - t) * b[n] + t * t * B0[n]));
    }
  }
  q.push(c[c.length - 1]);
  const p: Way['p'] = [];
  let left = 0;
  for (let i = 0; i < q.length - 1; i++) {
    const [ax, az] = q[i],
      [bx, bz] = q[i + 1],
      L = Math.hypot(bx - ax, bz - az);
    if (L < 1e-6) continue;
    for (let s = left; s < L; s += STEP) p.push({ x: lerp(ax, bx, s / L), z: lerp(az, bz, s / L), yaw: Math.atan2(bx - ax, bz - az), v: FAST });
    left = (left - L) % STEP;
    if (left < 0) left += STEP;
  }
  /* slower in a bend, and in time for it */
  for (let i = 2; i < p.length - 2; i++) {
    let d = p[i + 2].yaw - p[i - 2].yaw;
    d = Math.abs(Math.atan2(Math.sin(d), Math.cos(d)));
    p[i].v = clamp(FAST * (1 - d * 1.9), 3.1, FAST);
  }
  for (let i = p.length - 2; i >= 0; i--) p[i].v = Math.min(p[i].v, Math.sqrt(p[i + 1].v ** 2 + 2 * 2.4 * STEP));
  return { p };
};
/* in on Shoreline Road, up Third Street, along Main, down School Street, and out: and the same the other way round */
const WAYS = [
  way([[168, 38.3], [-64.5, 38.3], [-64.5, -10.75], [82.5, -10.75], [82.5, 41.7], [168, 41.7]]), // prettier-ignore
  way([[-138, 41.7], [85.6, 41.7], [85.6, -13.25], [-67.6, -13.25], [-67.6, 38.3], [-138, 38.3]]), // prettier-ignore
];
const BUS = way([
  ...[[-138, 41.7], [85.6, 41.7, 7], [85.6, -13.1, 7], [44.6, -13.1, 5], [38.4, -15.0, 5], [22.4, -15.0, 5], [17.4, -13.2, 5], [-67.6, -13.2, 7], [-67.6, 38.3, 7], [-138, 38.3]], // prettier-ignore
]);
BUS.stop = BUS.p.findIndex((q, i) => q.z < -14.9 && q.x < 27.6 && i > 200);

// ---------------------------------------------------------------- bodies
/** Everything on a car in one mesh: whatever material it asks for, it gets the same one in its own color */
class Shell extends Builder {
  use(_m: any, c: any = '#fff') {
    return super.use(mat(null, { rough: 0.4, metal: 0.12, env: 1.3, key: 'shell' }), c);
  }
}
export class Car {
  g = new THREE.Group();
  /** along its way, in meters */
  s = 0;
  v = 0;
  way: Way | null = null;
  col: Col;
  hold = 0;
  private wait = 0;
  private stopped = false;
  private tail: THREE.MeshBasicMaterial;
  private sound: Loop | null = null;
  p = new THREE.Vector3();
  constructor(
    private T: Town,
    public L: number,
    public W: number,
    body: (b: Builder) => void,
    lamps: (b: Builder, tail: boolean) => void,
    public wheels: number[][],
    public wr: number,
    signs?: (b: Builder) => void,
  ) {
    const { w } = T,
      b = new Shell();
    body(b);
    b.build(this.g);
    if (signs) {
      const q = new Builder();
      q.cast = false;
      signs(q);
      q.build(this.g);
    }
    const lit = !T.sun || T.day === 'wed',
      hl = new Builder();
    hl.use(lit ? glow('#ffe9c0', 5) : mat(null, { rough: 0.15, env: 1.8, key: 'lens' }), lit ? '#fff' : '#d0d6d4');
    lamps(hl, false);
    hl.build(this.g);
    this.tail = glow('#ff2a18', 0.4) as THREE.MeshBasicMaterial;
    const tl = new Builder();
    tl.use(this.tail);
    lamps(tl, true);
    tl.build(this.g);
    this.g.visible = false;
    this.g.name = 'car';
    w.scene.add(this.g);
    w.disposables.push(this.tail, { dispose: () => this.sound?.stop() });
    this.col = { k: 0, x: 0, z: 0, hw: W / 2 + 0.05, hd: L / 2 + 0.1, c: 1, s: 0, y0: 0, y1: 1.9, off: true, nocam: true };
    w.phys.dyn.push(this.col);
  }
  get on() {
    return !!this.way;
  }
  start(way: Way) {
    this.way = way;
    this.s = 0;
    this.v = 6;
    this.stopped = false;
    this.g.visible = true;
    this.col.off = false;
    this.place();
  }
  gone() {
    this.way = null;
    this.g.visible = false;
    this.col.off = true;
    this.sound?.stop(0.4);
    this.sound = null;
  }
  private at(m: number) {
    const p = this.way!.p,
      i = clamp(m / STEP, 0, p.length - 1.001),
      a = p[Math.floor(i)],
      b = p[Math.floor(i) + 1],
      t = i % 1;
    return [lerp(a.x, b.x, t), lerp(a.z, b.z, t)] as const;
  }
  place() {
    /* front and back wheels each follow the way: it turns like a car, not like a coin */
    const f = this.at(this.s + this.L * 0.3),
      r = this.at(this.s - this.L * 0.3),
      yaw = Math.atan2(f[0] - r[0], f[1] - r[1]),
      x = (f[0] + r[0]) / 2,
      z = (f[1] + r[1]) / 2;
    this.p.set(x, 0.03, z);
    this.g.position.copy(this.p);
    if (this.s > this.L) this.g.rotation.y = yaw;
    else this.g.rotation.y = this.way!.p[0].yaw;
    this.col.x = x;
    this.col.z = z;
    this.col.c = Math.cos(this.g.rotation.y);
    this.col.s = Math.sin(this.g.rotation.y);
  }
  /** how far ahead something is in the way, in meters */
  private ahead(P: THREE.Vector3[]) {
    const p = this.way!.p,
      i0 = Math.floor((this.s + this.L * 0.5 - 0.4) / STEP);
    for (let i = i0; i < Math.min(p.length, i0 + 30); i++) {
      const q = p[i],
        r = this.W / 2 + 0.62;
      for (const a of P) if (Math.abs(a.y) < 1.6 && (a.x - q.x) ** 2 + (a.z - q.z) ** 2 < r * r) return Math.max(0, (i - i0) * STEP - 0.4);
    }
    return 1e9;
  }
  update(dt: number, P: THREE.Vector3[], others: Car[]) {
    if (!this.way) return;
    const p = this.way.p,
      i = clamp(Math.floor((this.s + this.L * 0.35) / STEP), 0, p.length - 1);
    let want = p[i].v;
    const brake = (d: number) => (want = Math.min(want, Math.sqrt(Math.max(0, 2 * 3.4 * (d - 1.7)))));
    const near = this.ahead(P);
    if (near < 16) brake(near);
    /* a car in front, on the same street */
    for (const o of others) {
      if (o === this || !o.on) continue;
      const dx = o.p.x - this.p.x,
        dz = o.p.z - this.p.z,
        f = dx * Math.sin(this.g.rotation.y) + dz * Math.cos(this.g.rotation.y),
        s = Math.abs(dx * Math.cos(this.g.rotation.y) - dz * Math.sin(this.g.rotation.y));
      if (f > 0 && f < 24 && s < 1.7) brake(f - (this.L + o.L) / 2);
    }
    /* the bus stop */
    if (this.way.stop && !this.stopped) {
      const d = this.way.stop * STEP - this.s;
      if (d < 26 && d > -1) {
        brake(Math.max(0, d + 1.7));
        if (d < 0.35 || (d < 1.2 && this.v < 0.1)) {
          this.stopped = true;
          this.hold = 9;
        }
      }
    }
    if (this.hold > 0) {
      this.hold -= dt;
      want = 0;
    }
    /* anybody closer than this and it stands still, whatever else is true */
    const hard = near < 1.5;
    this.v = hard ? 0 : want < this.v ? Math.max(want, this.v - 7.5 * dt) : Math.min(want, this.v + 1.9 * dt);
    this.s += this.v * dt;
    this.wait = this.v < 0.1 && near < 16 && this.hold <= 0 ? this.wait + dt : 0;
    if (this.wait > 6) {
      this.wait = -14;
      A.sfx('horn', { p: this.p, v: 0.16, r: 1.15 });
    }
    this.tail.color
      .set('#ff2a18')
      .multiplyScalar(damp(this.tail.color.r, want < this.v - 0.2 || this.v < 0.1 ? 3.6 : this.T.sun ? 0.35 : 1.3, 12, dt));
    if (this.s > p.length * STEP - this.L * 0.6) return this.gone();
    this.place();
    /* its engine, when it is near enough to hear */
    const d = this.p.distanceTo(E.cam.position);
    if (d < 42 && !this.sound) this.sound = A.loop('engine', { p: this.p.clone(), v: 0 });
    if (this.sound) {
      this.sound.at(this.p).rate(0.62 + this.v * 0.055);
      this.sound.vol(0.16 * smooth(42, 8, d) * (0.5 + this.v * 0.07), 0.2);
      if (d > 46) {
        this.sound.stop(0.5);
        this.sound = null;
      }
    }
  }
}
function sedan(T: Town, kind: CarKind, color: string) {
  let k!: ReturnType<typeof carBody>;
  const q = new Shell();
  k = carBody(q, kind, color);
  const c: Car = new Car(
    T,
    k.L,
    k.W,
    (b) => {
      carBody(b, kind, color);
      /* somebody is driving: a hat, two hands on the wheel */
      b.use(null, '#2c2a2c').sphere(0.38, k.bh + 0.16, 0.12, 0.19, 0.22, 0.14, 8, 6);
      b.use(null, '#8a6a54').sphere(0.38, k.bh + 0.4, 0.14, 0.09, 0.12, 0.1, 8, 6);
      b.use(null, kind === 'pickup' ? '#a8402c' : '#4a4438').sphere(0.38, k.bh + 0.47, 0.13, 0.105, 0.06, 0.115, 8, 5);
      /* its plate, on the back only, white on blue */
      const y = kind === 'pickup' ? 0.42 : 0.3;
      b.use(null, '#1f4a86').box(0, y + 0.078, -k.F - 0.12, 0.314, 0.144, 0.004);
      b.col('#f2f4ee').box(0, y + 0.195, -k.F - 0.1215, 0.15, 0.012, 0.004);
      for (let i = 0; i < 6; i++) b.box((i - 2.5) * 0.04 + (i > 2 ? 0.012 : -0.012), y + 0.1, -k.F - 0.1215, 0.022, 0.066, 0.004);
    },
    (b, tail) => {
      for (const s of [1, -1])
        if (tail) b.box(s * k.W * 0.38, k.bh - 0.315, -k.F - 0.012, 0.3, 0.13, 0.02);
        else b.box(s * k.W * 0.375, k.bh - 0.31, k.F + 0.02, 0.22, 0.14, 0.02);
    },
    k.wheels,
    k.wheels[0][1],
  );
  return c;
}
/** Route 1. There is no route 2 */
function coach(T: Town) {
  const L = 8.4,
    W = 2.34,
    h = 2.78,
    f = L / 2;
  return new Car(
    T,
    L,
    W,
    (b) => {
      const cream = '#e2d6b4',
        green = '#2f5a4c',
        glass = '#141c20',
        chrome = '#b8b8b0';
      b.use(null, green).box(0, 0.42, 0, W, 0.78, L, { r: 0.12 });
      b.use(null, cream).box(0, 1.14, 0, W - 0.02, 1.5, L - 0.06, { r: 0.22 });
      b.use(null, '#c8bc98').box(0, 2.56, -0.2, W - 0.5, 0.2, L - 1.4, { r: 0.08 });
      /* one long row of windows on each side, posts between them */
      b.use(null, glass);
      for (const s of [1, -1]) for (let i = 0; i < 6; i++) b.box(s * (W / 2 - 0.012), 1.42, f - 1.75 - i * 1.12, 0.03, 0.78, 1.0, { r: 0.02 });
      for (const s of [1, -1]) b.box(s * 0.56, 1.34, f - 0.02, 1.02, 0.86, 0.04, { r: 0.03 });
      b.box(0, 1.5, -f + 0.02, 1.7, 0.6, 0.04, { r: 0.03 });
      /* the door is on the right, and folds */
      b.box(-(W / 2 - 0.005), 0.5, f - 0.95, 0.03, 1.8, 0.8, { r: 0.02 });
      b.use(null, chrome);
      b.box(-(W / 2 + 0.008), 0.5, f - 0.95, 0.03, 1.8, 0.05);
      for (const s of [1, -1]) b.box(s * (W / 2 + 0.004), 1.13, 0, 0.02, 0.05, L - 0.4);
      b.box(0, 0.42, f + 0.05, W - 0.1, 0.2, 0.12, { r: 0.05 });
      b.box(0, 0.42, -f - 0.05, W - 0.1, 0.2, 0.12, { r: 0.05 });
      for (const s of [1, -1]) b.box(s * (W / 2 + 0.16), 1.6, f - 0.1, 0.12, 0.34, 0.05, { r: 0.02 });
      b.use(null, '#141210');
      for (const s of [1, -1]) for (const z of [f - 1.9, -f + 2.0]) b.box(s * (W / 2 - 0.13), 0.36, z, 0.3, 0.72, 1.16, { r: 0.1 });
      for (let i = 0; i < 5; i++) b.box(0, 0.72 + i * 0.07, f + 0.012, 1.1, 0.025, 0.02);
      /* whoever drives has not turned his head since 1968 */
      b.use(null, '#34383c').sphere(0.6, 1.62, f - 0.75, 0.22, 0.3, 0.16, 8, 6);
      b.use(null, '#a8806a').sphere(0.6, 1.98, f - 0.72, 0.1, 0.13, 0.11, 8, 6);
      b.use(null, '#23282c').sphere(0.6, 2.06, f - 0.71, 0.13, 0.05, 0.14, 8, 5);
    },
    (b, tail) => {
      for (const s of [1, -1])
        if (tail) b.box(s * (W / 2 - 0.3), 0.8, -f - 0.012, 0.2, 0.2, 0.02);
        else b.cyl(s * (W / 2 - 0.34), 0.74, f + 0.012, 0.11, 0.11, 0.02, 10);
      if (!tail) for (const s of [1, -1]) b.box(s * (W / 2 - 0.34), 0.72, f + 0.02, 0.24, 0.22, 0.02, { r: 0.008 });
    },
    [
      [W / 2 - 0.16, 0.46, f - 1.9],
      [-(W / 2 - 0.16), 0.46, f - 1.9],
      [W / 2 - 0.16, 0.46, -f + 2.0],
      [-(W / 2 - 0.16), 0.46, -f + 2.0],
    ],
    0.46,
    (b) => {
      const roll = cut('busroute', 300, 52, (g, a, q) => {
          g.fillStyle = '#14181a';
          g.fillRect(0, 0, a, q);
          g.fillStyle = '#f2e2a8';
          fit(g, '1  Harbor & Hill', a / 2, q / 2 + 2, a * 0.9, 34, F.ov, 800);
        }),
        side = cut('busside', 420, 54, (g, a, q) => {
          g.fillStyle = '#2f5a4c';
          g.fillRect(0, 0, a, q);
          g.fillStyle = '#f0e6c8';
          fit(g, 'Marrow Transit · the whole of it', a / 2, q / 2 + 2, a * 0.92, 32, F.cap);
        });
      stick(b, roll, 0, 2.36, f + 0.012, 1.5, 0.26);
      for (const s of [1, -1]) {
        b.push()
          .t(s * (W / 2 + 0.012), 0.86, -0.9)
          .ry((s * PI) / 2);
        stick(b, side, 0, 0, 0, 3.4, 0.42);
        b.pop();
      }
    },
  );
}

// ---------------------------------------------------------------- wheels: one draw for all of them
function wheels(T: Town, cars: Car[]) {
  const b = new Shell(),
    r = 1;
  b.push().rz(-PI / 2);
  b.use(null, '#141312').lathe(0, 0, 0, [[r * 0.6, -0.28], [r * 0.92, -0.28], [r, -0.18], [r, 0.18], [r * 0.92, 0.28], [r * 0.6, 0.28]], 18); // prettier-ignore
  b.use(null, '#a8a49a').lathe(0, 0, 0, [[r * 0.62, 0.22], [r * 0.5, 0.16], [r * 0.3, 0.28], [0.001, 0.3]], 10); // prettier-ignore
  /* a hub cap with one bolt missing shows that it turns */
  b.use(null, '#4a463e').box(0, 0.27, 0.36, 0.1, 0.05, 0.1);
  b.pop();
  const q = b.build().children[0] as THREE.Mesh,
    n = cars.reduce((s, c) => s + c.wheels.length, 0),
    im = new THREE.InstancedMesh(q.geometry, q.material as THREE.Material, n),
    o = new THREE.Object3D(),
    zero = new THREE.Matrix4().makeScale(0, 0, 0);
  im.frustumCulled = false;
  im.visible = false;
  o.rotation.order = 'YXZ';
  T.w.scene.add(im);
  return () => {
    let i = 0;
    im.visible = cars.some((c) => c.on);
    if (!im.visible) return;
    for (const c of cars)
      for (const w of c.wheels) {
        if (!c.on) im.setMatrixAt(i, zero);
        else {
          const a = c.g.rotation.y;
          o.position.set(c.p.x + w[0] * Math.cos(a) + w[2] * Math.sin(a), c.p.y + w[1], c.p.z - w[0] * Math.sin(a) + w[2] * Math.cos(a));
          o.rotation.set((c.s / c.wr) * (w[0] < 0 ? -1 : 1), w[0] < 0 ? a + PI : a, 0);
          o.scale.set(c.wr * 0.42, c.wr, c.wr);
          o.updateMatrix();
          im.setMatrixAt(i, o.matrix);
        }
        i++;
      }
    im.instanceMatrix.needsUpdate = true;
  };
}

// ---------------------------------------------------------------- gulls
/** far out over the harbor, round and round, each with its own opinion about the wind. One draw */
export function gulls(T: Town, at: number[][], n = 9) {
  const g = new THREE.InstancedBufferGeometry(),
    N = at.length * n,
    c = new Float32Array(N * 4),
    k = new Float32Array(N * 3),
    r = rng(31);
  /* two wings of two parts each, a body, a tail: x is along the wing, w says how far out */
  const P = [
      [0, 0, 0.34],
      [0, 0, -0.42],
      [0.42, 0, 0.16],
      [0.4, 0, -0.12],
      [0.98, 0, -0.14],
      [-0.42, 0, 0.16],
      [-0.4, 0, -0.12],
      [-0.98, 0, -0.14],
    ],
    I = [0, 1, 2, 2, 1, 3, 2, 3, 4, 0, 5, 1, 5, 6, 1, 5, 7, 6];
  g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3));
  g.setIndex(I);
  at.forEach((p, i) => {
    for (let j = 0; j < n; j++) {
      c.set([p[0], p[1] + r.r(-2, 4), p[2], (p[3] ?? 12) * r.r(0.5, 1.3)], (i * n + j) * 4);
      k.set([r() * TAU, r.r(0.7, 1.25) * (r() < 0.25 ? -1 : 1), r()], (i * n + j) * 3);
    }
  });
  g.setAttribute('aC', new THREE.InstancedBufferAttribute(c, 4));
  g.setAttribute('aK', new THREE.InstancedBufferAttribute(k, 3));
  g.instanceCount = N;
  const m = new THREE.ShaderMaterial({
    uniforms: {
      ...U,
      uC: { value: new THREE.Color(T.sun ? '#f2f2ee' : '#c8a8a8') },
      uD: { value: new THREE.Color(T.sun ? '#7c8890' : '#5a5068') },
    } as any,
    side: THREE.DoubleSide,
    vertexShader: `attribute vec4 aC;attribute vec3 aK;uniform float uTime;varying vec3 vWP;varying float vS;
     void main(){float t=uTime*.22*aK.y+aK.x,R=aC.w*(1.+.25*sin(t*1.7+aK.z*9.));
      vec3 o=aC.xyz+vec3(cos(t)*R,sin(t*.7+aK.z*6.)*2.2,sin(t)*R*.8),d=normalize(vec3(-sin(t),0.,cos(t)*.8))*sign(aK.y);
      float g=smoothstep(.1,.7,sin(uTime*.4*(.6+aK.z)+aK.x*3.)),w=abs(position.x);
      vec3 p=position;p.y+=sin(uTime*(7.+aK.z*2.)+aK.x*5.)*w*w*.5*g+w*.16-.22*w*w*(1.-g);
      vec3 s=vec3(d.z,0.,-d.x),u=normalize(vec3(0.,1.,0.)+s*sign(aK.y)*-.45);s=normalize(cross(u,d));
      vS=.5+.5*w;p*=1.15;vec3 q=o+s*p.x+u*p.y+d*p.z;vWP=q;gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}`,
    fragmentShader: `varying vec3 vWP;varying float vS;uniform vec3 uC,uD;${FOG_PARS}void main(){gl_FragColor=vec4(fogApply(gl_FrontFacing?mix(uC,uD,vS*.5):mix(uD,uC,.4),vWP),1.);}`,
  });
  const me = new THREE.Mesh(g, m);
  me.frustumCulled = false;
  T.w.scene.add(me);
  return me;
}

// ---------------------------------------------------------------- a curtain
/** Somebody upstairs. Walk by and it moves; look, and it does not */
function curtains(T: Town) {
  const { w } = T,
    at = (w.obj.curtains || []) as { p: THREE.Vector3; yaw: number; W: number; H: number }[];
  if (!at.length) return () => {};
  const N = 10,
    p: number[] = [],
    u: number[] = [],
    ix: number[] = [];
  for (let j = 0; j <= 1; j++)
    for (let i = 0; i <= N; i++) {
      p.push(i / N, j - 0.5, 0.012 * Math.sin(i * 2.6));
      u.push(i / N, j);
      if (!j && i < N) ix.push(i, i + 1, i + N + 1, i + 1, i + N + 2, i + N + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  /* two halves for each window; only the left one ever moves */
  const im = new THREE.InstancedMesh(g, mat('curtain', { side: THREE.DoubleSide, rough: 0.95 }), at.length * 2),
    o = new THREE.Object3D(),
    st = at.map(() => ({ k: 0, t: 0, rest: 0 })),
    f = new THREE.Vector3();
  im.castShadow = false;
  at.forEach((_, i) => {
    im.setColorAt(i * 2, new THREE.Color('#d8ccb0'));
    im.setColorAt(i * 2 + 1, new THREE.Color('#d8ccb0'));
  });
  const put = (i: number) => {
    const { p, yaw, W, H } = at[i],
      c = Math.cos(yaw),
      s = Math.sin(yaw);
    for (const q of [0, 1]) {
      const wide = W * (q ? 0.44 : lerp(0.52, 0.2, st[i].k)),
        x = q ? W * 0.5 - wide : -W * 0.5;
      o.position.set(p.x + x * c, p.y, p.z - x * s);
      o.rotation.set(0, yaw, 0);
      o.scale.set(wide, H, 1.4);
      o.updateMatrix();
      im.setMatrixAt(i * 2 + q, o.matrix);
    }
    im.instanceMatrix.needsUpdate = true;
  };
  at.forEach((_, i) => put(i));
  im.computeBoundingSphere();
  w.scene.add(im);
  return (dt: number, quiet: boolean) =>
    at.forEach((a, i) => {
      const s = st[i],
        me = E.player.pos,
        d = Math.hypot(me.x - a.p.x, me.z - a.p.z);
      s.rest -= dt;
      s.t -= dt;
      if (s.rest <= 0 && !quiet && d < 17 && (me.x - a.p.x) * Math.sin(a.yaw) + (me.z - a.p.z) * Math.cos(a.yaw) > 2) {
        s.t = 4.5;
        s.rest = 26;
      }
      if (s.t > 0) {
        E.cam.getWorldDirection(f);
        const q = a.p.clone().sub(E.cam.position).normalize();
        if (s.t < 3.8 && f.dot(q) > 0.985) s.t = 0;
      }
      const k = damp(s.k, s.t > 0 ? 1 : 0, s.t > 0 ? 3 : 7, dt);
      if (Math.abs(k - s.k) > 0.0004) {
        s.k = k;
        put(i);
      }
    });
}

// ----------------------------------------------------------------
export function life(T: Town) {
  const { w, v, day, sun } = T,
    r = rng(1974);
  if (sun || v === 'dusk') gulls(T, sun ? [[-14, 13, 76, 15], [64, 17, 104, 20], [-92, 21, 118, 26]] : [[-60, 18, 130, 24], [-30, 11, 92, 14]]); // prettier-ignore
  const peek = curtains(T);
  /* on Lantern Night the street is closed, and late at night nobody is on it */
  const drives = sun || v === 'dusk';
  if (!drives) {
    w.obj.life = { traffic: false, hush() {}, bus() {}, car() {}, cars: [] } satisfies Life;
    w.ups.push((dt) => peek(dt, E.cine));
    return;
  }
  const cars = [sedan(T, 'wagon', '#7a8a5a'), sedan(T, 'pickup', '#a88a4a'), sedan(T, 'sedan', '#4a6478')],
    bus = coach(T),
    all = [...cars, bus],
    roll = wheels(T, all),
    P: THREE.Vector3[] = [];
  /* more on a Saturday; in the rain only who has to */
  const gap = day === 'sat' ? [9, 24] : day === 'mon' ? [14, 34] : [22, 50];
  let next = 5,
    /* the bus, when somebody has been here for a minute */
    once = r.r(50, 80),
    called = 0,
    look = 0,
    cut = false;
  const send = (c: Car, way: Way) => {
    const p = way.p[0];
    /* nobody appears where you can see it happen */
    if (Math.hypot(E.cam.position.x - p.x, E.cam.position.z - p.z) < 44) return false;
    c.start(way);
    return true;
  };
  const one = () => {
    const free = cars.filter((c) => !c.on);
    if (!free.length) return;
    const c = r.pick(free),
      k = r() < 0.5 ? 0 : 1;
    if (!send(c, WAYS[k])) send(c, WAYS[1 - k]);
  };
  const me: Life = {
    traffic: sun,
    cars: all,
    hush(on = true) {
      me.traffic = !on;
      if (!on) next = 4;
    },
    bus() {
      if (!bus.on && !send(bus, BUS)) called = 1;
    },
    car: one,
  };
  w.obj.life = me;
  w.ups.push((dt) => {
    /* a cut scene has the street to itself */
    if (E.cine !== cut) {
      cut = E.cine;
      if (cut) for (const c of all) if (c.on) c.gone();
    }
    peek(dt, cut);
    if (cut || w.here?.interior) return roll();
    if (me.traffic) {
      next -= dt;
      if (next <= 0) {
        next = r.r(gap[0], gap[1]);
        one();
      }
      if (once > 0 && (once -= dt) <= 0) me.bus();
    }
    if (called && !bus.on && send(bus, BUS)) called = 0;
    /* who is on the road */
    if ((look -= dt) <= 0) {
      look = 0.12;
      P.length = 0;
      P.push(E.player.pos);
      for (const a of w.actors) if (a.root?.visible !== false && a.pos) P.push(a.pos);
      /* somebody waiting at the crossing counts as somebody on it */
      const n = P.length;
      for (let i = 0; i < n; i++) {
        const p = P[i];
        if (Math.abs(p.z + 12) < 1.8 && Math.abs(p.x - 84) < 4.8) P.push(V(82.6, p.y, p.z), V(85.6, p.y, p.z));
        else if (Math.abs(p.x - 77.6) < 1.5 && Math.abs(p.z + 12) < 5.4) P.push(V(p.x, p.y, -10.75), V(p.x, p.y, -13.25));
      }
    }
    for (const c of all) c.update(dt, P, all);
    roll();
  });
}
