// The animals of Marrow that people know by name, and some that nobody knows by name: one small mesh each, a few hundred triangles, a skeleton of their own.
//   Herring, the barber's cat, who sleeps wherever the sun is and allows one stroke   (class Cat)
//   Admiral, the gray dog of the Veterans' Hall, three legs, who walks with you as far as he feels like   (class Hound)
//   a porcupine, who lives under a step and does not care   (class Porcupine)
//   gulls, who mind their own business until somebody runs   (class Gulls: a whole flock is one draw call)
// Where they are on which day is in src/play/folk/pets.ts. Everything is modeled at its real size, standing at the origin and facing +z.
import * as THREE from 'three';
import type { World } from '../core/world';
import { A } from '../core/audio';
import { Builder } from '../gfx/builder';
import { patch } from '../gfx/materials';
import { clamp, damp, dampA, lerp, PI, rng, smooth, TAU, V, wrapA } from '../core/util';
type V3 = THREE.Vector3;
/** which bones a point hangs on: one of them, or two and how much of the second */
type Hang = string | ((x: number, y: number, z: number) => [a: string, b: string, k: number]);
type Paint = (x: number, y: number, z: number, c: THREE.Color) => void;
let coat: THREE.Material | null = null;
/** all of them share one furry material and get their colors from the vertices */
const fur = () => (coat ??= patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), { rim: 1.3, fuzz: 0.8 }));
// ---------- a model: what is drawn, and which bone it hangs on
class Model {
  b = new Builder();
  names: string[] = [];
  up: number[] = [];
  at: V3[] = [];
  private si: number[] = [];
  private sw: number[] = [];
  geo!: THREE.BufferGeometry;
  constructor() {
    this.b.use(fur());
  }
  bone(n: string, up: string | null, x: number, y: number, z: number) {
    this.names.push(n);
    this.up.push(up ? this.names.indexOf(up) : -1);
    this.at.push(V(x, y, z));
    return this;
  }
  /** everything drawn in f hangs on these bones. `paint` changes the color of single points */
  part(h: Hang, f: (b: Builder) => void, paint?: Paint) {
    const n0 = this.b.g.p.length / 3;
    f(this.b);
    const g = this.b.g,
      c = new THREE.Color();
    for (let i = n0; i < g.p.length / 3; i++) {
      const x = g.p[i * 3],
        y = g.p[i * 3 + 1],
        z = g.p[i * 3 + 2],
        [a, b, k] = typeof h === 'string' ? ([h, h, 0] as const) : h(x, y, z);
      this.si.push(this.names.indexOf(a), this.names.indexOf(b), 0, 0);
      this.sw.push(1 - k, k, 0, 0);
      if (paint) {
        c.setRGB(g.c[i * 3], g.c[i * 3 + 1], g.c[i * 3 + 2]);
        paint(x, y, z, c);
        g.c.splice(i * 3, 3, c.r, c.g, c.b);
      }
    }
    return this;
  }
  done() {
    this.geo = this.b.geo(this.b.g);
    this.geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4));
    this.geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4));
    /* built once, used in every level */
    this.geo.userData.keep = true;
    this.b = null as any;
    return this;
  }
}
/** somewhere between two bones, by a number that runs along the body: [[-0.1, 'hips'], [0.02, 'spine'], ...] */
const along =
  (keys: [number, string][], f: (x: number, y: number, z: number) => number = (_, __, z) => z): Hang =>
  (x, y, z) => {
    const q = f(x, y, z);
    if (q <= keys[0][0]) return [keys[0][1], keys[0][1], 0];
    for (let i = 1; i < keys.length; i++)
      if (q <= keys[i][0]) return [keys[i - 1][1], keys[i][1], smooth(0, 1, (q - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]))];
    const e = keys[keys.length - 1][1];
    return [e, e, 0];
  };
/** a body from tail to throat: rings of [z, y, half width, half height], each of them across the way the body goes there */
const hull = (b: Builder, rings: number[][], seg: number) => {
  const N = rings.length - 1;
  return b.surf(
    seg,
    N,
    (u, v) => {
      const i = Math.round(v * N),
        [z, y, rx, ry] = rings[i],
        p = rings[Math.max(0, i - 1)],
        q = rings[Math.min(N, i + 1)],
        L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1,
        a = u * TAU,
        c = Math.cos(a) * ry;
      return [Math.sin(a) * rx, y + (c * (q[0] - p[0])) / L, z - (c * (q[1] - p[1])) / L];
    },
    { closed: true, flip: true },
  );
};
/** the same line of points with n + 1 points, and rounder */
const fine = (pts: number[][], n: number) => {
  const N = pts.length - 1,
    out: number[][] = [];
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * N,
      k = Math.min(N - 1, Math.floor(t)),
      f = t - k,
      [a, b, c, d] = [pts[Math.max(0, k - 1)], pts[k], pts[k + 1], pts[Math.min(N, k + 2)]];
    out.push(
      b.map(
        (_, j) =>
          0.5 * (2 * b[j] + (c[j] - a[j]) * f + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * f * f + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * f * f * f),
      ),
    );
  }
  return out;
};
/** a tuft: a thin three-sided spike from a towards d, dark at the root if you say so */
const spike = (b: Builder, x: number, y: number, z: number, dx: number, dy: number, dz: number, r: number, root: any, tip: any) => {
  const T = V(dx, dy, dz),
    L = T.length() || 1,
    N = V(Math.abs(dy) < 0.9 * L ? 0 : 1, Math.abs(dy) < 0.9 * L ? 1 : 0, 0)
      .cross(T)
      .normalize(),
    B = T.clone().normalize().cross(N);
  const at: number[] = [];
  b.col(root);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU,
      nx = N.x * Math.cos(a) + B.x * Math.sin(a),
      ny = N.y * Math.cos(a) + B.y * Math.sin(a),
      nz = N.z * Math.cos(a) + B.z * Math.sin(a);
    at.push(b.v(x + nx * r, y + ny * r, z + nz * r, nx + dx / L, ny + dy / L, nz + dz / L, 0, 0));
  }
  b.col(tip);
  const e = b.v(x + dx, y + dy, z + dz, dx / L, dy / L, dz / L, 0, 0);
  for (let i = 0; i < 3; i++) b.tri(at[i], at[(i + 1) % 3], e);
};
const MODELS = new Map<string, Model>();
const model = (k: string, f: () => Model) => MODELS.get(k) || (MODELS.set(k, f()), MODELS.get(k)!);

// ---------- what all of them can do: stand somewhere, go somewhere, follow somebody, be taken away
export class Animal {
  root = new THREE.Group();
  pos = this.root.position;
  yaw = 0;
  speed = 0;
  t = 0;
  /** how far along they are in their step */
  ph = 0;
  w!: World;
  B: Record<string, THREE.Bone> = {};
  mesh: THREE.SkinnedMesh;
  path: V3[] = [];
  pspeed = 1;
  follow: { a: { pos: V3 }; d: number } | null = null;
  parentAct: any = null;
  /** how wide they are for walls, and how high a step they take */
  r = 0.1;
  /** they stand on the ground by themselves. Off for a cat on a counter */
  ground = true;
  turn = 7;
  protected rest: V3[];
  protected names: string[];
  private done: (() => void) | null = null;
  constructor(
    public id: string,
    m: Model,
    mid: number[],
    r: number,
  ) {
    this.names = m.names;
    const bones = m.names.map((n) => (this.B[n] = new THREE.Bone()));
    this.rest = m.at.map((p, i) => (m.up[i] < 0 ? p.clone() : p.clone().sub(m.at[m.up[i]])));
    m.names.forEach((n, i) => {
      bones[i].name = n;
      bones[i].position.copy(this.rest[i]);
      if (m.up[i] >= 0) bones[m.up[i]].add(bones[i]);
    });
    this.mesh = new THREE.SkinnedMesh(m.geo, fur());
    this.mesh.add(bones[0]);
    this.root.add(this.mesh);
    this.root.updateMatrixWorld(true);
    this.mesh.bind(new THREE.Skeleton(bones));
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.boundingSphere = new THREE.Sphere(V(...(mid as [number, number, number])), r);
    this.t = (Math.abs(id.charCodeAt(0) * 7.3 + id.length) % 9) + 1;
  }
  add(w: World) {
    this.w = w;
    w.scene.add(this.root);
    w.actors.push(this);
    w.disposables.push(this.mesh.skeleton);
    return this;
  }
  put(x: number, y: number, z: number, yaw = 0) {
    this.pos.set(x, y, z);
    this.yaw = this.root.rotation.y = yaw;
    this.path = [];
    this.speed = 0;
    this.end();
    return this;
  }
  remove() {
    this.end();
    this.root.removeFromParent();
    this.w.actors = this.w.actors.filter((a) => a !== this);
  }
  headPos(o = V()) {
    return (this.B.head || this.root).getWorldPosition(o);
  }
  private end() {
    const d = this.done;
    this.done = null;
    d?.();
  }
  /** goes somewhere and is there when the promise is kept. nav: round corners */
  walk(to: V3 | V3[], v = 0.8, nav = true): Promise<void> {
    this.end();
    this.path = Array.isArray(to)
      ? to.map((p) => p.clone())
      : nav
        ? (this.w.phys.path(this.pos, to, this.r + 0.04, 9000) || [this.pos, to.clone()]).slice(1)
        : [to.clone()];
    this.pspeed = v;
    return new Promise((r) => (this.done = r));
  }
  finish() {
    const e = this.path[this.path.length - 1];
    if (e) this.pos.copy(e);
    this.path = [];
    this.end();
  }
  update(dt: number, _driven = false) {
    this.t += dt;
    const p = this.pos;
    let want = 0;
    if (this.path.length) {
      const T = this.path[0],
        d = Math.hypot(T.x - p.x, T.z - p.z);
      if (d < 0.06 + this.speed * 0.09) {
        this.path.shift();
        if (!this.path.length) this.end();
      } else {
        const to = Math.atan2(T.x - p.x, T.z - p.z);
        this.yaw = dampA(this.yaw, to, this.turn, dt);
        /* they turn first and then go */
        want = this.pspeed * (Math.abs(wrapA(to - this.yaw)) > 1.1 ? 0.15 : 1);
      }
    } else if (this.follow) {
      const T = this.follow.a.pos,
        d = Math.hypot(T.x - p.x, T.z - p.z);
      if (d > this.follow.d) {
        this.yaw = dampA(this.yaw, Math.atan2(T.x - p.x, T.z - p.z), this.turn * 0.7, dt);
        want = clamp((d - this.follow.d) * 1.6, 0.5, this.pspeed);
      }
    }
    this.speed = damp(this.speed, want, 7, dt);
    if (this.speed > 0.01) {
      p.x += Math.sin(this.yaw) * this.speed * dt;
      p.z += Math.cos(this.yaw) * this.speed * dt;
      if (this.ground) this.w.phys.resolve(p, this.r, 0.35, 0.25);
    }
    if (this.ground) p.y = damp(p.y, this.w.phys.ground(p.x, p.z, p.y + 0.25), 16, dt);
    this.root.rotation.y = this.yaw;
    if (this.root.visible) this.pose(dt);
  }
  /** set the bones. Called once a frame while they can be seen */
  protected pose(_dt: number) {}
  /** a bone turns by this much from where it rests. x nods, y shakes, z tilts */
  protected set(n: string, x: number, y = 0, z = 0) {
    this.B[n].rotation.set(x, y, z);
  }
}
/** one way to hold yourself. Lengths in metres in the animal's own space, angles in radians */
interface Pose {
  /** where the hips are, and how the whole body turns there: over its shoulder (yaw) and onto its side (roll) */
  at: number[];
  yaw?: number;
  roll?: number;
  /** nod of hips, spine, chest, neck, head */
  nod: number[];
  /** front foot and hind foot on the left. The right ones are the mirror image unless they are given too */
  f: number[];
  h: number[];
  fR?: number[];
  hR?: number[];
  /** the angle of the hind foot: 0.4 standing on the toes, 1.5 flat on the ground */
  heel: number;
  /** the tail, joint by joint: up or down, and round */
  tail: number[];
  wrap: number[];
}
const M1 = new THREE.Matrix4(),
  T1 = V(),
  NONE: number[] = [];
/** an animal that holds several poses at once, a bit of each, and whose feet stand where they should */
class Quad<K extends string> extends Animal {
  /** how much of each pose there is right now */
  v = {} as Record<K, number>;
  now: K;
  /** everything of the pose they are in at this moment */
  protected m = {
    at: [0, 0, 0],
    yaw: 0,
    roll: 0,
    nod: [0, 0, 0, 0, 0],
    f: [0, 0, 0],
    h: [0, 0, 0],
    fR: [0, 0, 0],
    hR: [0, 0, 0],
    heel: 0,
    tail: [0, 0, 0, 0],
    wrap: [0, 0, 0, 0],
  };
  lookAt: V3 | null = null;
  protected hy = 0;
  protected hx = 0;
  constructor(
    id: string,
    m: Model,
    private poses: Record<K, Pose>,
    first: K,
    mid: number[],
    r: number,
  ) {
    super(id, m, mid, r);
    this.now = first;
    for (const k in poses) this.v[k] = k === first ? 1 : 0;
    this.B.hips.rotation.order = 'YZX';
    for (const n in this.B) if (/^[fh]1/.test(n)) this.B[n].rotation.order = 'ZXY';
  }
  /** hold yourself like this from now on. `now`: at once, behind a fade */
  be(p: K, now = false) {
    this.now = p;
    if (now) {
      for (const k in this.v) this.v[k] = k === p ? 1 : 0;
      /* and drawn like that before anybody has moved a muscle */
      this.pose(0);
    }
    return this;
  }
  /** a bit further towards the pose they want: fills this.m */
  protected blend(dt: number, rate: number) {
    const m = this.m;
    let n = 0;
    for (const k in this.v) n += this.v[k] = damp(this.v[k], k === this.now ? 1 : 0, rate, dt);
    const mix = (o: number[], f: (p: Pose) => number[], x = 1) => {
      for (let i = 0; i < o.length; i++) {
        let q = 0;
        for (const k in this.v) q += this.v[k] * (f(this.poses[k])[i] ?? 0) * (i ? 1 : x);
        o[i] = q / n;
      }
    };
    m.yaw = m.roll = m.heel = 0;
    for (const k in this.v) {
      const p = this.poses[k],
        w = this.v[k] / n;
      m.yaw += (p.yaw || 0) * w;
      m.roll += (p.roll || 0) * w;
      m.heel += p.heel * w;
    }
    mix(m.at, (p) => p.at);
    mix(m.nod, (p) => p.nod);
    mix(m.f, (p) => p.f);
    mix(m.h, (p) => p.h);
    for (let i = 0; i < 3; i++) {
      let a = 0,
        b = 0;
      for (const k in this.v) {
        const p = this.poses[k],
          w = this.v[k] / n;
        a += w * (p.fR ? p.fR[i] : p.f[i] * (i ? 1 : -1));
        b += w * (p.hR ? p.hR[i] : p.h[i] * (i ? 1 : -1));
      }
      m.fR[i] = a;
      m.hR[i] = b;
    }
    mix(m.tail, (p) => p.tail || NONE);
    mix(m.wrap, (p) => p.wrap || NONE);
    return m;
  }
  /** where they turn their head, in their own space: this.hy, this.hx. `high`: how high their eyes are */
  protected eyes(dt: number, high: number, wy: number, wx: number, max = 1.3) {
    if (this.lookAt) {
      const p = this.pos,
        dx = this.lookAt.x - p.x,
        dz = this.lookAt.z - p.z;
      wy = clamp(wrapA(Math.atan2(dx, dz) - this.yaw), -max, max);
      wx = clamp(-Math.atan2(this.lookAt.y - p.y - high, Math.hypot(dx, dz)), -0.75, 0.5);
    }
    this.hy = damp(this.hy, wy, 3.6, dt);
    this.hx = damp(this.hx, wx, 3.6, dt);
  }
  /** a foot in the middle of a walk: [forward, up]. The part of the step on the ground is exactly as fast as the ground */
  protected step(ph: number, S: number, duty: number, lift: number) {
    const p = ((ph % 1) + 1) % 1;
    if (p < duty) return [S * (0.5 - p / duty), 0];
    const k = (p - duty) / (1 - duty);
    return [S * (-0.5 + smooth(0, 1, k)), lift * Math.sin(k * PI)];
  }
  /**
   * A leg that reaches `to`, a place in the animal's own space. `n`: its bones from the top down, the last one is the paw, which stays level.
   * bend: 1 the knee goes forward, -1 the elbow goes back. heel: the angle of the third bone of a hind leg
   */
  protected leg(up: string, n: string[], x: number, y: number, z: number, bend: number, heel = 0, flat = 1) {
    const B = this.B,
      a = B[n[0]],
      at = (k: string) => this.rest[this.names.indexOf(k)];
    /* the bone it hangs on, in the animal's own space */
    const u = B[up];
    u.updateMatrix();
    M1.copy(u.matrix);
    for (let p = u.parent as any; p.isBone; p = p.parent) {
      p.updateMatrix();
      M1.premultiply(p.matrix);
    }
    const e = M1.elements,
      tilt = Math.atan2(-e[9], e[10]);
    T1.set(x, y, z).applyMatrix4(M1.invert()).sub(at(n[0]));
    const side = clamp(Math.atan2(T1.x, -T1.y), -1.25, 1.25);
    let dy = -T1.x * Math.sin(side) + T1.y * Math.cos(side),
      dz = T1.z;
    const s1 = at(n[1]),
      s2 = at(n[2]),
      l1 = Math.hypot(s1.y, s1.z),
      l2 = Math.hypot(s2.y, s2.z),
      ang = (v: V3) => Math.atan2(v.z, -v.y);
    const h = heel + tilt;
    if (n.length > 3) {
      const l3 = Math.hypot(at(n[3]).y, at(n[3]).z);
      dy += l3 * Math.cos(h);
      dz -= l3 * Math.sin(h);
    }
    const D = Math.hypot(dy, dz) || 1e-4,
      L = clamp(D, Math.abs(l1 - l2) + 1e-3, (l1 + l2) * 0.999),
      t1 = Math.atan2(dz, -dy) + bend * Math.acos(clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1)),
      t2 = Math.atan2((dz * L) / D - l1 * Math.sin(t1), -((dy * L) / D + l1 * Math.cos(t1)));
    const r1 = ang(s1) - t1,
      r2 = ang(s2) - t2;
    a.rotation.set(r1, 0, side);
    B[n[1]].rotation.set(wrapA(r2 - r1), 0, 0);
    let last = r2;
    if (n.length > 3) {
      last = ang(at(n[3])) - h;
      B[n[2]].rotation.set(wrapA(last - r2), 0, 0);
    }
    B[n[n.length - 1]].rotation.set(wrapA(-tilt - last) * flat, 0, 0);
  }
}

// ---------- HERRING
/* a herring's back and a herring's belly: the same coat he wears in the hardware store */
const GRAY = '#8a8c8e',
  SLATE = '#4a4c52',
  MILK = '#eae7e0';
const SIDES = [
  ['L', 1],
  ['R', -1],
] as const;
const catModel = () =>
  model('cat', () => {
    const m = new Model();
    m.bone('hips', null, 0, 0.2, -0.13)
      .bone('spine', 'hips', 0, 0.205, -0.03)
      .bone('chest', 'spine', 0, 0.205, 0.075)
      .bone('neck', 'chest', 0, 0.232, 0.145)
      .bone('head', 'neck', 0, 0.282, 0.198)
      .bone('jaw', 'head', 0, 0.268, 0.215)
      .bone('lids', 'head', 0, 0.294, 0.226);
    for (const [n, s] of SIDES)
      m.bone('ear' + n, 'head', s * 0.026, 0.318, 0.194)
        .bone('f1' + n, 'chest', s * 0.034, 0.165, 0.095)
        .bone('f2' + n, 'f1' + n, s * 0.035, 0.085, 0.088)
        .bone('f3' + n, 'f2' + n, s * 0.034, 0.02, 0.094)
        .bone('h1' + n, 'hips', s * 0.036, 0.185, -0.12)
        .bone('h2' + n, 'h1' + n, s * 0.042, 0.105, -0.085)
        .bone('h3' + n, 'h2' + n, s * 0.042, 0.062, -0.148)
        .bone('h4' + n, 'h3' + n, s * 0.041, 0.018, -0.128);
    m.bone('t1', 'hips', 0, 0.226, -0.195).bone('t2', 't1', 0, 0.232, -0.265).bone('t3', 't2', 0, 0.228, -0.335).bone('t4', 't3', 0, 0.226, -0.4);
    const S = new THREE.Color(SLATE),
      W = new THREE.Color(MILK),
      /* the stripes sit on the rings: one dark, one light */
      Z0 = -0.212,
      DZ = 0.0184,
      band = (q: number) => Math.pow(Math.cos((q * PI) / 2), 2);
    const tabby: Paint = (x, y, z, c) => {
      const up = clamp((y - 0.18) / 0.07);
      c.lerp(S, 0.86 * band((z - Z0) / DZ) * clamp(up * 1.6 + 0.12));
      c.lerp(S, 0.45 * clamp((0.022 - Math.abs(x)) / 0.02) * up);
      c.lerp(W, clamp(clamp((0.166 - y) / 0.02) + clamp((z - 0.105) / 0.03) * clamp((0.232 - y) / 0.03)));
    };
    const base = [
        [-0.212, 0.224, 0.008, 0.008],
        [-0.198, 0.22, 0.041, 0.043],
        [-0.15, 0.208, 0.058, 0.064],
        [-0.09, 0.2, 0.06, 0.064],
        [-0.03, 0.198, 0.061, 0.063],
        [0.03, 0.2, 0.057, 0.062],
        [0.09, 0.205, 0.053, 0.062],
        [0.13, 0.222, 0.048, 0.054],
        [0.16, 0.246, 0.04, 0.043],
        [0.178, 0.264, 0.033, 0.034],
        [0.193, 0.282, 0.021, 0.021],
      ],
      rings: number[][] = [];
    for (let i = 0; i <= 22; i++) {
      const z = Z0 + i * DZ,
        k = clamp(
          base.findIndex((q) => q[0] >= z - 1e-6),
          1,
          base.length - 1,
        ),
        t = clamp((z - base[k - 1][0]) / (base[k][0] - base[k - 1][0]));
      rings.push(base[k].map((q, j) => (j ? lerp(base[k - 1][j], q, t) : z)));
    }
    m.part(
      along([
        [-0.115, 'hips'],
        [-0.025, 'spine'],
        [0.075, 'chest'],
        [0.165, 'neck'],
        [0.2, 'head'],
      ]),
      (b) => hull(b.col(GRAY), rings, 12),
      tabby,
    );
    /* head: broad, with cheeks */
    m.part(
      'head',
      (b) => {
        b.col(GRAY).sphere(0, 0.286, 0.2, 0.0475, 0.041, 0.044, 14, 9);
        for (const s of [1, -1]) b.sphere(s * 0.024, 0.274, 0.213, 0.023, 0.02, 0.022, 8, 6);
      },
      (x, y, z, c) => {
        c.lerp(
          S,
          0.8 * clamp((y - 0.298) / 0.015) * Math.pow(0.5 + 0.5 * Math.cos(x * 400), 2) +
            0.6 * clamp((Math.abs(x) - 0.03) / 0.012) * Math.pow(0.5 + 0.5 * Math.sin(y * 420), 2),
        );
        if (z > 0.212) c.lerp(W, clamp((0.287 - y) / 0.008) * 0.95);
        if (y < 0.262) c.copy(W);
      },
    );
    m.part('head', (b) => {
      b.col(MILK);
      for (const s of [1, -1]) b.sphere(s * 0.0105, 0.272, 0.2375, 0.0145, 0.0105, 0.012, 8, 5);
      b.col('#c88a84').sphere(0, 0.2815, 0.2485, 0.0058, 0.0042, 0.0035, 6, 4);
      /* eyes, green as a bottle */
      for (const s of [1, -1]) {
        b.col('#a9b04a').sphere(s * 0.0185, 0.2965, 0.2335, 0.0098, 0.0092, 0.0065, 8, 6);
        b.col('#0c0d0b').sphere(s * 0.0192, 0.2967, 0.2378, 0.0036, 0.0074, 0.0035, 6, 4);
      }
      /* whiskers: he is proud of them */
      b.col('#f4f2ec');
      for (const s of [1, -1])
        for (const k of [0, 1, 2])
          b.quad(
            [s * 0.018, 0.2735 - k * 0.003, 0.2445],
            [s * 0.018, 0.2725 - k * 0.003, 0.2445],
            [s * 0.066, 0.277 - k * 0.009, 0.232],
            [s * 0.066, 0.2775 - k * 0.009, 0.232],
          ).quad(
            [s * 0.018, 0.2725 - k * 0.003, 0.2445],
            [s * 0.018, 0.2735 - k * 0.003, 0.2445],
            [s * 0.066, 0.2775 - k * 0.009, 0.232],
            [s * 0.066, 0.277 - k * 0.009, 0.232],
          );
    });
    m.part('jaw', (b) => b.col(MILK).sphere(0, 0.2625, 0.2275, 0.0145, 0.006, 0.013, 7, 4));
    /* the lids close from above: over the eye when the bone stands straight, up under the brow when it is turned back */
    m.part('lids', (b) => {
      for (const s of [1, -1]) {
        b.col('#7c7e81').sphere(s * 0.0187, 0.2965, 0.2335, 0.0116, 0.0108, 0.0088, 8, 6);
        b.col('#232326').tube(
          [
            [s * 0.0095, 0.2955, 0.2422],
            [s * 0.0185, 0.2915, 0.2434],
            [s * 0.0275, 0.2952, 0.2388],
          ],
          0.0011,
          3,
          false,
        );
      }
    });
    for (const [n, s] of SIDES) {
      m.part('ear' + n, (b) => {
        b.push()
          .t(s * 0.029, 0.315, 0.195)
          .rz(-s * 0.36)
          .rx(-0.1);
        b.col(SLATE).lathe(
          0,
          0,
          0,
          [
            [0.021, -0.006],
            [0.0145, 0.016],
            [0.001, 0.034],
          ],
          6,
        );
        b.col('#b98f88').quad([-0.01, 0.0, 0.0185], [0.01, 0.0, 0.0185], [0.0006, 0.0245, 0.0098], [-0.0006, 0.0245, 0.0098]);
        b.pop();
      });
      const socks: Paint = (x, y, z, c) => {
        c.lerp(S, 0.7 * Math.pow(0.5 + 0.5 * Math.sin(y * 215 + 1), 2) * clamp((y - 0.05) / 0.02));
        c.lerp(W, clamp((0.056 - y) / 0.012));
      };
      m.part(
        along(
          [
            [-0.12, 'f1' + n],
            [-0.055, 'f2' + n],
          ],
          (_, y) => -y,
        ),
        (b) =>
          b.col(GRAY).tube(
            fine(
              [
                [s * 0.03, 0.2, 0.092],
                [s * 0.035, 0.15, 0.094],
                [s * 0.035, 0.088, 0.088],
                [s * 0.034, 0.03, 0.094],
                [s * 0.034, 0.014, 0.096],
              ],
              10,
            ),
            (t) => lerp(0.026, 0.0118, Math.min(1, t * 1.5)),
            6,
            false,
          ),
        socks,
      );
      m.part('f3' + n, (b) => b.col(MILK).sphere(s * 0.034, 0.0115, 0.104, 0.0148, 0.0115, 0.021, 8, 5));
      m.part(
        along(
          [
            [-0.15, 'h1' + n],
            [-0.1, 'h2' + n],
            [-0.05, 'h3' + n],
          ],
          (_, y) => -y,
        ),
        (b) =>
          b.col(GRAY).tube(
            fine(
              [
                [s * 0.026, 0.215, -0.135],
                [s * 0.038, 0.165, -0.125],
                [s * 0.042, 0.108, -0.09],
                [s * 0.042, 0.064, -0.145],
                [s * 0.041, 0.018, -0.13],
              ],
              12,
            ),
            (t) => (t < 0.34 ? 0.039 : lerp(0.035, 0.0118, clamp((t - 0.34) * 2.8))),
            7,
            false,
          ),
        socks,
      );
      m.part('h4' + n, (b) => b.col(MILK).sphere(s * 0.041, 0.0115, -0.114, 0.0148, 0.0115, 0.024, 8, 5));
    }
    m.part(
      along(
        [
          [0.2, 't1'],
          [0.265, 't2'],
          [0.335, 't3'],
          [0.4, 't4'],
        ],
        (_, __, z) => -z,
      ),
      (b) =>
        b.col(GRAY).tube(
          [...Array(15)].map((_, i) => [0, 0.226 + 0.006 * Math.sin(i * 0.4), -0.19 - i * 0.0183]),
          (t) => 0.0165 * (1 - 0.35 * t),
          7,
        ),
      (x, y, z, c) => c.lerp(S, z < -0.41 ? 1 : 0.85 * band((z + 0.19) / 0.0183)),
    );
    return m.done();
  });
export type CatPose = 'curl' | 'loaf' | 'sit' | 'stand' | 'stretch';
const CAT: Record<CatPose, Pose> = {
  stand: {
    at: [0, 0.2, -0.13],
    nod: [0, 0, 0, 0, 0],
    f: [0.032, 0.02, 0.094],
    h: [0.038, 0.018, -0.128],
    heel: 0.43,
    tail: [0.3, 0.05, 0.12, 0.25],
    wrap: [],
  },
  /* everything folded away under him, like a loaf that is watching you */
  loaf: {
    at: [0, 0.07, -0.1],
    nod: [0.02, 0, 0, -0.12, 0.12],
    f: [0.018, 0.034, 0.135],
    h: [0.056, 0.018, -0.005],
    heel: 1.5,
    tail: [-0.12, 0, 0, 0],
    wrap: [-0.75, -0.75, -0.75, -0.6],
  },
  sit: {
    at: [0, 0.07, -0.09],
    nod: [-0.76, 0.24, 0.16, 0.14, 0.22],
    f: [0.026, 0.02, 0.112],
    h: [0.058, 0.018, 0.035],
    heel: 1.45,
    tail: [0.62, 0.1, 0, 0],
    wrap: [-0.65, -0.8, -0.85, -0.8],
  },
  /* a ring: on his side, his back outside, his nose where his tail ends */
  curl: {
    at: [-0.085, 0.064, -0.06],
    yaw: -0.3,
    roll: 1.47,
    nod: [0, 0.92, 1.05, 0.98, 0.42],
    f: [0.02, 0.05, 0.03],
    fR: [0.01, 0.016, 0.03],
    h: [0.05, 0.045, -0.05],
    hR: [0.045, 0.016, -0.055],
    heel: 0.9,
    tail: [-0.62, -0.86, -0.92, -0.86],
    wrap: [],
  },
  stretch: {
    at: [0, 0.21, -0.15],
    nod: [0.44, -0.06, -0.24, -0.36, 0.1],
    f: [0.034, 0.02, 0.185],
    h: [0.038, 0.018, -0.15],
    heel: 0.35,
    tail: [0.75, 0.15, 0.15, 0.2],
    wrap: [],
  },
};
/** Herring. `be('curl')` is asleep. He has walked away from better people than you */
export class Cat extends Quad<CatPose> {
  /** 0 shut, 1 wide open. `be` sets it */
  open = 1;
  private lid = 1;
  private flick = [0, 0];
  private nap = 0;
  constructor(id = 'herring') {
    super(id, catModel(), CAT, 'stand', [0, 0.16, -0.05], 0.5);
    this.r = 0.09;
  }
  be(p: CatPose, now = false) {
    super.be(p, now);
    this.open = p === 'curl' ? 0 : 1;
    if (now) this.lid = this.open;
    return this;
  }
  /** he heard that */
  ear() {
    this.flick[Math.random() < 0.5 ? 0 : 1] = 1;
  }
  protected pose(dt: number) {
    const go = clamp(this.speed / 0.4);
    if (go > 0.2 && this.path.length) this.now = 'stand';
    const m = this.blend(dt, this.now === 'stretch' ? 4.5 : 3.4),
      C = this.v.curl,
      O = this.v.loaf,
      S = this.v.sit,
      s = Math.sin,
      t = this.t,
      br = s(t * lerp(2.4, 1.5, C)),
      up = 1 - C;
    const stride = 0.13 + 0.09 * clamp(this.speed / 0.8),
      duty = 0.64;
    this.ph += (dt * this.speed * duty) / stride;
    const f = this.ph,
      w = f * TAU;
    this.B.hips.position.set(m.at[0], m.at[1] + go * 0.003 * s(w * 2), m.at[2]);
    this.set('hips', m.nod[0], m.yaw + go * 0.05 * s(w), m.roll + go * 0.05 * s(w + 1));
    this.set('spine', m.nod[1] + 0.014 * br * up, -go * 0.05 * s(w));
    this.set('chest', m.nod[2], -go * 0.05 * s(w), -go * 0.06 * s(w + 1));
    this.B.chest.scale.setScalar(1 + 0.012 * br);
    this.B.spine.scale.set(1 + 0.05 * O + 0.022 * br * C, 1 + 0.02 * br * (C + O * 0.7), 1);
    /* the head looks where he looks, and is steady while the rest walks */
    this.eyes(dt, 0.28, 0.22 * s(t * 0.31), 0.04 * s(t * 0.5));
    this.set('neck', m.nod[3] + this.hx * 0.4 * up, this.hy * 0.45 * up, 0);
    this.set('head', m.nod[4] + this.hx * 0.6 * up, this.hy * 0.55 * up, -0.62 * m.roll + 0.03 * s(t * 0.7) * up);
    /* open eyes close by themselves now and then, slowly, which is a compliment */
    this.nap -= dt;
    if (this.nap < -9 - 5 * s(t)) this.nap = 1.3;
    this.lid = damp(this.lid, this.open * (this.nap > 0 ? 0.12 : 1) * (O > 0.5 ? 0.62 : 1), this.nap > 0 ? 4 : 7, dt);
    this.set('lids', -1.75 * this.lid);
    this.B.lids.scale.setScalar(1 - 0.18 * this.lid);
    for (const [i, [n, e]] of SIDES.entries()) {
      this.flick[i] = Math.max(0, this.flick[i] - dt * 2.6);
      if (Math.random() < dt * 0.05) this.flick[i] = 1;
      this.set('ear' + n, 0.1 * C, e * (0.1 * s(t * 0.4 + i) + 0.6 * this.flick[i] * Math.abs(s(this.flick[i] * 14))), 0);
      /* a walk in four beats: hind foot, front foot of the same side, and then the other two */
      const a = this.step(f + i * 0.5, stride, duty, 0.03),
        b = this.step(f + i * 0.5 + 0.25, stride, duty, 0.024),
        F = i ? m.fR : m.f,
        H = i ? m.hR : m.h;
      this.leg('chest', ['f1' + n, 'f2' + n, 'f3' + n], F[0], F[1] + go * a[1], F[2] + go * a[0], -1, 0, up);
      this.leg('hips', ['h1' + n, 'h2' + n, 'h3' + n, 'h4' + n], H[0], H[1] + go * b[1], H[2] + go * b[0], 1, m.heel + go * 0.5 * (b[1] / 0.024), up);
    }
    /* the tail says what he thinks */
    const lash = 0.2 * s(t * 1.1) + 0.07 * s(t * 2.7);
    for (let i = 0; i < 4; i++)
      this.set(
        't' + (i + 1),
        m.tail[i] + go * (i ? (i === 3 ? -0.5 : 0.08) : 0.42),
        m.wrap[i] + lash * ((i + 1) / 4) * up * (0.5 + 0.5 * go) * (S + O > 0.5 ? 0.6 : 1),
      );
  }
}

// ---------- ADMIRAL
const HAIR = ['#8d8a84', '#77746f', '#a3a099'];
const houndModel = () =>
  model('hound', () => {
    const m = new Model(),
      r = rng(51);
    m.bone('hips', null, 0, 0.5, -0.2)
      .bone('spine', 'hips', 0, 0.51, -0.05)
      .bone('chest', 'spine', 0, 0.5, 0.12)
      .bone('neck', 'chest', 0, 0.56, 0.23)
      .bone('head', 'neck', 0, 0.68, 0.315)
      .bone('jaw', 'head', 0, 0.645, 0.345)
      .bone('lids', 'head', 0, 0.698, 0.368)
      .bone('tail', 'hips', 0, 0.575, -0.29)
      .bone('tail2', 'tail', 0, 0.68, -0.33)
      .bone('f1', 'chest', -0.07, 0.4, 0.15)
      .bone('f2', 'f1', -0.07, 0.22, 0.135)
      .bone('f3', 'f2', -0.064, 0.045, 0.145)
      .bone('stump', 'chest', 0.08, 0.42, 0.14);
    for (const [n, s] of SIDES)
      m.bone('ear' + n, 'head', s * 0.045, 0.745, 0.3)
        .bone('h1' + n, 'hips', s * 0.075, 0.45, -0.2)
        .bone('h2' + n, 'h1' + n, s * 0.08, 0.27, -0.15)
        .bone('h3' + n, 'h2' + n, s * 0.08, 0.15, -0.27)
        .bone('h4' + n, 'h3' + n, s * 0.079, 0.035, -0.23);
    const DARK = new THREE.Color('#33312f'),
      PALE = new THREE.Color('#d6d0c4'),
      OLD = new THREE.Color('#ece8df');
    /* gray with black tips, a pale belly and pale breeches: the coat of the north */
    const coat: Paint = (x, y, z, c) => {
      const up = clamp((y - 0.47) / 0.1);
      c.lerp(DARK, 0.62 * up * (0.62 + 0.38 * Math.sin(z * 60 + x * 40)));
      c.lerp(PALE, clamp((0.42 - y) / 0.05) * 0.9);
      /* the light stripe behind the shoulder */
      c.lerp(PALE, 0.55 * Math.exp(-Math.pow((z - 0.055) / 0.02, 2)) * clamp((y - 0.42) / 0.05) * (1 - up * 0.6));
      /* and a pale bib */
      c.lerp(PALE, clamp((z - 0.2) / 0.05) * clamp((0.56 - y + (z - 0.2) * 0.9) / 0.05) * 0.8);
    };
    m.part(
      along([
        [-0.17, 'hips'],
        [-0.04, 'spine'],
        [0.12, 'chest'],
        [0.25, 'neck'],
        [0.3, 'head'],
      ]),
      (b) => {
        hull(
          b.col(HAIR[0]),
          fine(
            [
              [-0.33, 0.53, 0.01, 0.01],
              [-0.31, 0.515, 0.07, 0.08],
              [-0.24, 0.5, 0.108, 0.118],
              [-0.13, 0.49, 0.112, 0.116],
              [-0.02, 0.482, 0.116, 0.122],
              [0.08, 0.48, 0.12, 0.136],
              [0.155, 0.505, 0.117, 0.13],
              [0.21, 0.56, 0.105, 0.112],
              [0.256, 0.62, 0.092, 0.098],
              [0.3, 0.672, 0.074, 0.078],
            ],
            16,
          ).map((q) => q.map((v, i) => (i > 1 ? Math.max(0.008, v) : v))),
          14,
        );
        /* the ruff: the coat of somebody who has stood in the wind for a living */
        for (let i = 0; i < 46; i++) {
          const a = r() * TAU,
            k = r.r(0, 1),
            z = lerp(0.1, 0.262, k),
            y = lerp(0.488, 0.625, k),
            R = lerp(0.12, 0.094, k),
            x = Math.sin(a) * R,
            h = Math.cos(a) * R;
          spike(b, x * 0.9, y + h * 0.86, z - h * 0.35, x * 0.4, h * 0.26 - 0.04, -0.06, 0.024, HAIR[(i * 7) % 3], h > 0 ? '#4a4744' : '#c9c3b7');
        }
      },
      coat,
    );
    m.part(
      'head',
      (b) => {
        b.col(HAIR[0]).sphere(0, 0.695, 0.318, 0.076, 0.066, 0.076, 12, 8);
        hull(
          b,
          [
            [0.35, 0.676, 0.052, 0.045],
            [0.4, 0.665, 0.037, 0.034],
            [0.452, 0.66, 0.027, 0.026],
            [0.466, 0.66, 0.012, 0.012],
          ],
          10,
        );
      },
      (x, y, z, c) => {
        c.lerp(DARK, 0.65 * clamp((y - 0.705) / 0.04) * clamp((0.36 - z) / 0.05));
        /* he has gone white round the mouth */
        c.lerp(OLD, clamp(clamp((z - 0.365) / 0.03) * 0.92 + clamp((0.668 - y) / 0.02) * 0.6));
      },
    );
    m.part('head', (b) => {
      b.col('#171412').sphere(0, 0.672, 0.468, 0.0135, 0.0105, 0.009, 8, 5);
      for (const s of [1, -1]) {
        b.col('#2a1c10').sphere(s * 0.034, 0.7, 0.38, 0.0105, 0.0105, 0.007, 8, 5);
        b.col('#ffffff').sphere(s * 0.036, 0.704, 0.3855, 0.0022, 0.0022, 0.0015, 4, 3);
        /* white eyebrows. He looks as if he had heard that one before */
        b.col('#ece8df').sphere(s * 0.034, 0.7185, 0.376, 0.0125, 0.0048, 0.006, 6, 4);
      }
    });
    m.part('lids', (b) => {
      for (const s of [1, -1]) b.col('#6e6a65').sphere(s * 0.034, 0.7, 0.38, 0.0122, 0.0122, 0.0085, 7, 5);
    });
    m.part('jaw', (b) => {
      b.col('#ddd8cd').sphere(0, 0.638, 0.405, 0.024, 0.011, 0.045, 8, 5);
      b.col('#c4736b').box(0, 0.6405, 0.415, 0.026, 0.007, 0.055, { r: 0.003 });
    });
    for (const [n, s] of SIDES) {
      m.part('ear' + n, (b) => {
        b.push()
          .t(s * 0.046, 0.738, 0.305)
          .rz(-s * 0.16)
          .rx(0.1);
        b.col('#3a3735').lathe(
          0,
          0,
          0,
          [
            [0.031, -0.012],
            [0.026, 0.035],
            [0.002, 0.082],
          ],
          6,
        );
        b.col('#8d7a72').quad([-0.015, 0.0, 0.0285], [0.015, 0.0, 0.0285], [0.001, 0.056, 0.0145], [-0.001, 0.056, 0.0145]);
        b.pop();
      });
      const breeches: Paint = (x, y, z, c) => c.lerp(PALE, clamp((0.33 - y) / 0.1) * 0.85);
      m.part(
        along(
          [
            [-0.42, 'h1' + n],
            [-0.27, 'h2' + n],
            [-0.13, 'h3' + n],
          ],
          (_, y) => -y,
        ),
        (b) => {
          b.col(HAIR[1]).tube(
            fine(
              [
                [s * 0.05, 0.53, -0.21],
                [s * 0.072, 0.43, -0.215],
                [s * 0.08, 0.285, -0.155],
                [s * 0.08, 0.16, -0.262],
                [s * 0.079, 0.035, -0.236],
              ],
              12,
            ),
            (t) => (t < 0.3 ? 0.08 : lerp(0.07, 0.023, clamp((t - 0.3) * 2.5))),
            8,
            false,
          );
          for (let i = 0; i < 6; i++) spike(b, s * 0.07, 0.48 - i * 0.035, -0.268 + i * 0.008, s * 0.012, -0.03, -0.06, 0.022, '#b7b0a4', '#e2dccf');
        },
        breeches,
      );
      m.part('h4' + n, (b) => b.col('#d6d0c4').sphere(s * 0.079, 0.02, -0.21, 0.027, 0.02, 0.042, 8, 5));
    }
    /* the one in front carries him. The other he left in 1980, under a truck, and he has forgiven the truck */
    m.part(
      along(
        [
          [-0.3, 'f1'],
          [-0.17, 'f2'],
        ],
        (_, y) => -y,
      ),
      (b) =>
        b.col(HAIR[1]).tube(
          fine(
            [
              [-0.06, 0.47, 0.145],
              [-0.072, 0.36, 0.15],
              [-0.07, 0.22, 0.135],
              [-0.064, 0.035, 0.145],
            ],
            9,
          ),
          (t) => lerp(0.064, 0.027, Math.min(1, t * 1.5)),
          8,
          false,
        ),
      (x, y, z, c) => c.lerp(PALE, clamp((0.36 - y) / 0.1) * 0.9),
    );
    m.part('f3', (b) => b.col('#d6d0c4').sphere(-0.064, 0.022, 0.16, 0.03, 0.022, 0.042, 8, 5));
    m.part('stump', (b) => b.col(HAIR[0]).sphere(0.066, 0.44, 0.14, 0.052, 0.068, 0.054, 9, 6), coat);
    /* a curl of a tail, over the back */
    m.part(
      along(
        [
          [0.575, 'tail'],
          [0.7, 'tail2'],
        ],
        (_, y, z) => y + clamp(z + 0.3) * 0.9,
      ),
      (b) => {
        const pts = fine(
          [0, 1, 2, 3, 4, 5, 6].map((i) => {
            const a = -2.2 + i * 0.72;
            return [0.006 * i, 0.672 + Math.sin(a) * 0.082 * (1 - i * 0.05) + (i === 0 ? -0.03 : 0), -0.262 + Math.cos(a) * -0.082 * (1 - i * 0.05)];
          }),
          11,
        );
        b.col(HAIR[1]).tube(pts, (t) => 0.036 + 0.022 * Math.sin(t * PI) - t * 0.014, 8);
        for (let i = 0; i < 20; i++) {
          const p = pts[1 + (i % 10)];
          spike(
            b,
            p[0] + r.r(-0.025, 0.025),
            p[1],
            p[2],
            r.r(-0.03, 0.03),
            (p[1] - 0.672) * 0.6 + 0.01,
            (p[2] + 0.262) * 0.6,
            0.02,
            HAIR[i % 3],
            '#d8d2c6',
          );
        }
      },
      (x, y, z, c) => c.lerp(PALE, clamp((-0.255 - z) / 0.06) * 0.6),
    );
    /* a strap of navy webbing and a brass tag */
    m.part('neck', (b) => {
      b.push().t(0, 0.606, 0.247).rx(0.66);
      const c: number[][] = [];
      for (let i = 0; i <= 14; i++) c.push([Math.sin((i / 14) * TAU) * 0.1, 0, Math.cos((i / 14) * TAU) * 0.106]);
      b.col('#23304e').tube(c, 0.0125, 5, false);
      b.col('#c9a24a').sphere(0, -0.022, 0.118, 0.017, 0.019, 0.005, 8, 5);
      b.pop();
    });
    return m.done();
  });
export type HoundPose = 'lie' | 'sit' | 'stand';
const HOUND: Record<HoundPose, Pose> = {
  /* standing still he puts his foot under the middle of himself */
  stand: { at: [0, 0.5, -0.2], nod: [0, 0, 0, 0, 0], f: [-0.04, 0.045, 0.145], h: [0.079, 0.035, -0.23], heel: 0.33, tail: [], wrap: [] },
  sit: {
    at: [0, 0.185, -0.16],
    nod: [-1.02, 0.26, 0.34, 0.18, 0.24],
    f: [-0.034, 0.045, 0.035],
    h: [0.11, 0.035, 0.06],
    heel: 1.35,
    tail: [],
    wrap: [],
  },
  lie: {
    at: [0.02, 0.142, -0.2],
    roll: 0.12,
    nod: [0, -0.04, 0.02, 0.06, 0],
    f: [-0.075, 0.042, 0.48],
    h: [0.15, 0.035, 0.0],
    hR: [-0.14, 0.035, 0.02],
    heel: 1.45,
    tail: [],
    wrap: [],
  },
};
/** Admiral. An old dog with a good opinion of people and three legs, which he does not discuss */
export class Hound extends Quad<HoundPose> {
  wag = 0.4;
  /** nose down */
  sniff = false;
  /** lying down: 0 his chin is on his paw and he is as good as asleep, 1 he is listening */
  up = 1;
  private sn = 0;
  private upV = 1;
  private lid = 1;
  private pant = 0;
  constructor(id = 'admiral') {
    super(id, houndModel(), HOUND, 'stand', [0, 0.42, -0.02], 0.72);
    this.r = 0.2;
    this.turn = 4.5;
  }
  bark() {
    A.sfx('bark', { p: this.headPos(), r: 0.62, v: 0.7 });
    this.pant = 1;
  }
  protected pose(dt: number) {
    const go = clamp(this.speed / 0.7);
    if (go > 0.15 && (this.path.length || this.follow)) this.now = 'stand';
    const m = this.blend(dt, 3),
      D = this.v.lie,
      S = this.v.sit,
      s = Math.sin,
      t = this.t,
      B = this.B;
    /* three legs: the front one lands alone, and the whole dog goes over it like a rocking chair */
    const stride = 0.24 + 0.2 * clamp(this.speed / 1.6),
      duty = 0.46;
    this.ph += (dt * this.speed * duty) / stride;
    const f = this.ph,
      w = f * TAU,
      hop = s(w - 1.4),
      n = (this.sn = damp(this.sn, this.sniff ? 1 : 0, 4, dt));
    B.hips.position.set(m.at[0], m.at[1] + go * 0.016 * s(w + 1.4), m.at[2]);
    this.set('hips', m.nod[0] + go * 0.07 * s(w + 0.6), m.yaw, m.roll + go * 0.03 * s(w));
    this.set('spine', m.nod[1] - go * 0.06 * s(w + 0.6));
    /* standing still he leans over to the leg he has */
    this.set('chest', m.nod[2] + n * 0.1 - go * 0.05 * hop, 0, -0.06 * (1 - D) - go * 0.02);
    B.chest.scale.setScalar(1 + 0.012 * s(t * (this.speed > 0.3 ? 5 : 2)));
    this.eyes(dt, lerp(0.68, 0.34, D), 0.3 * s(t * 0.27) * (1 - n), 0.03 * s(t * 0.6));
    this.upV = damp(this.upV, D > 0.4 ? this.up : 1, 3, dt);
    const low = (1 - this.upV) * D,
      aw = 1 - low;
    this.set('neck', m.nod[3] + low * 0.86 + n * 1.05 + go * 0.12 * hop + this.hx * 0.4 * aw, this.hy * 0.5 * aw, 0);
    this.set(
      'head',
      m.nod[4] - low * 0.72 + n * (0.12 + 0.05 * s(t * 17)) - go * 0.06 * hop + this.hx * 0.6 * aw,
      this.hy * 0.5 * (1 - low * 0.7),
      0.06 * s(t * 0.8),
    );
    this.pant = damp(this.pant, this.speed > 0.4 ? 0.6 : 0.12, 0.7, dt);
    this.set('jaw', this.pant * (0.24 + 0.1 * s(t * 11)) * aw);
    this.lid = damp(this.lid, low > 0.6 ? 0.1 + 0.3 * smooth(0.6, 0.9, s(t * 0.4)) : s(t * 1.7) > 0.985 ? 0 : 1, 8, dt);
    this.set('lids', -1.7 * this.lid);
    B.lids.scale.setScalar(1 - 0.2 * this.lid);
    const a = this.step(f, stride, duty, 0.075);
    this.leg('chest', ['f1', 'f2', 'f3'], m.f[0], m.f[1] + go * a[1], m.f[2] + go * a[0] - n * 0.03, -1);
    this.set('stump', 0.18 * go * s(w + 1) + 0.03 * s(t * 1.2));
    for (const [i, [k, e]] of SIDES.entries()) {
      const b = this.step(f + 0.44 + i * 0.09, stride, duty + 0.06, 0.06),
        H = i ? m.hR : m.h;
      this.leg('hips', ['h1' + k, 'h2' + k, 'h3' + k, 'h4' + k], H[0], H[1] + go * b[1], H[2] + go * b[0], 1, m.heel + go * 0.5 * (b[1] / 0.06));
      this.set('ear' + k, 0.05 + 0.1 * s(t * 0.9 + i * 2) + go * 0.1 * hop, e * (0.2 * this.hy + 0.1), low * e * -0.2);
    }
    const wg = this.wag * (1 - low * 0.8);
    this.set('tail', D * 0.24 + S * 0.72, 0, 0.26 * wg * s(t * 9));
    this.set('tail2', 0, 0, 0.32 * wg * s(t * 9 - 0.7));
  }
}

// ---------- THE PORCUPINE
const quillModel = () =>
  model('porcupine', () => {
    const m = new Model(),
      r = rng(9);
    m.bone('body', null, 0, 0.13, -0.03)
      .bone('head', 'body', 0, 0.105, 0.16)
      .bone('quills', 'body', 0, 0.1, -0.05)
      .bone('tail', 'body', 0, 0.085, -0.25);
    for (const [n, s, z] of [
      ['fL', 1, 0.09],
      ['fR', -1, 0.09],
      ['hL', 1, -0.14],
      ['hR', -1, -0.14],
    ] as const)
      m.bone(n, 'body', s * 0.075, 0.075, z);
    const D = '#2a211b';
    m.part(
      along([
        [0.09, 'body'],
        [0.17, 'head'],
      ]),
      (b) =>
        hull(
          b.col(D),
          [
            [-0.27, 0.1, 0.01, 0.01],
            [-0.25, 0.105, 0.07, 0.055],
            [-0.17, 0.13, 0.118, 0.096],
            [-0.06, 0.145, 0.126, 0.112],
            [0.04, 0.138, 0.105, 0.098],
            [0.12, 0.118, 0.072, 0.066],
            [0.18, 0.1, 0.046, 0.042],
            [0.225, 0.088, 0.027, 0.024],
            [0.238, 0.086, 0.009, 0.009],
          ],
          11,
        ),
      (x, y, z, c) => {
        if (z > 0.2) c.set('#4a3a2e');
      },
    );
    m.part('head', (b) => {
      b.col('#120e0c').sphere(0, 0.094, 0.238, 0.0115, 0.009, 0.006, 7, 4);
      for (const s of [1, -1]) {
        b.col('#0b0908').sphere(s * 0.027, 0.112, 0.2, 0.0075, 0.0078, 0.0055, 7, 5);
        b.col('#f4efe4').sphere(s * 0.0295, 0.1155, 0.2035, 0.0019, 0.0019, 0.0013, 4, 3);
        b.col('#3a2c22').sphere(s * 0.037, 0.128, 0.165, 0.013, 0.013, 0.007, 7, 4);
      }
      /* two front teeth, orange, like his kind has them */
      b.col('#d9913c').box(0, 0.066, 0.226, 0.011, 0.012, 0.004);
      for (let i = 0; i < 15; i++) {
        const a = r.r(-1.3, 1.3);
        spike(
          b,
          Math.sin(a) * 0.045,
          0.1 + Math.cos(a) * 0.05,
          r.r(0.1, 0.165),
          Math.sin(a) * 0.03,
          Math.cos(a) * 0.045,
          -0.045,
          0.006,
          D,
          '#b9a582',
        );
      }
    });
    /* pale quills with dark tips and long guard hairs, all combed backward */
    m.part('quills', (b) => {
      for (let i = 0; i < 190; i++) {
        const v = r.r(0, 1),
          a = r.r(-1.75, 1.75),
          z = lerp(0.1, -0.245, v),
          k = Math.sin(clamp(0.18 + v * 0.74) * PI),
          R = 0.05 + 0.075 * k,
          L = r.r(0.055, 0.1) * (0.6 + 0.6 * k),
          x = Math.sin(a) * R * 1.05,
          y = 0.115 + Math.cos(a) * R * 0.95,
          up = Math.cos(a) * 0.75 + 0.15;
        spike(
          b,
          x,
          y,
          z,
          Math.sin(a) * L * 0.62,
          up * L * 0.75,
          -L * r.r(0.5, 0.95),
          0.0062,
          i % 4 ? '#2c231c' : '#8f7f62',
          i % 3 ? '#e6d9b8' : '#54432f',
        );
      }
    });
    m.part('tail', (b) => {
      b.col(D).sphere(0, 0.075, -0.3, 0.047, 0.032, 0.075, 8, 5);
      for (let i = 0; i < 16; i++) {
        const a = r.r(-1.6, 1.6);
        spike(
          b,
          Math.sin(a) * 0.04,
          0.08 + Math.cos(a) * 0.026,
          r.r(-0.35, -0.25),
          Math.sin(a) * 0.03,
          Math.cos(a) * 0.03,
          -0.05,
          0.005,
          D,
          '#e6d9b8',
        );
      }
    });
    for (const [n, s, z] of [
      ['fL', 1, 0.09],
      ['fR', -1, 0.09],
      ['hL', 1, -0.14],
      ['hR', -1, -0.14],
    ] as const)
      m.part(n, (b) => {
        b.col('#231b16').tube(
          [
            [s * 0.07, 0.09, z],
            [s * 0.082, 0.018, z + 0.008],
          ],
          (t) => lerp(0.034, 0.022, t),
          6,
          false,
        );
        b.sphere(s * 0.083, 0.014, z + 0.02, 0.022, 0.014, 0.034, 7, 4);
      });
    return m.done();
  });
/** He is not in a hurry, and he has never had a reason to be */
export class Porcupine extends Animal {
  /** 0 at peace, 1 every quill up */
  up = 0;
  private upV = 0;
  /** he eats: a crust, a bark, the handle of somebody's shovel */
  eat = 0;
  private eatV = 0;
  constructor(id = 'porcupine') {
    super(id, quillModel(), [0, 0.13, -0.05], 0.42);
    this.r = 0.13;
    this.turn = 3;
    this.mesh.castShadow = false;
  }
  protected pose(dt: number) {
    const go = clamp(this.speed / 0.3),
      s = Math.sin,
      t = this.t;
    this.ph += dt * this.speed * 26;
    const f = this.ph;
    this.upV = damp(this.upV, this.up, 5, dt);
    this.eatV = damp(this.eatV, this.eat, 4, dt);
    const U = this.upV;
    /* he rolls from side to side like a boat that is late */
    this.B.body.position.set(0, 0.13 + go * 0.006 * Math.abs(s(f)), -0.03);
    this.set('body', this.eatV * -0.12 + U * 0.16, go * 0.07 * s(f + 0.5), go * 0.13 * s(f));
    this.set('quills', 0, 0, go * 0.05 * s(f - 0.8));
    this.B.quills.scale.set(1 + 0.2 * U, 1 + 0.34 * U + 0.01 * s(t * 2), 1 + 0.06 * U);
    this.set('head', 0.12 * s(t * 0.7) + this.eatV * (0.28 + 0.07 * s(t * 15)) + U * 0.5, 0.25 * s(t * 0.43) * (1 - U) - go * 0.08 * s(f), 0);
    this.set('tail', -U * 0.5, 0.25 * U * s(t * 13) - go * 0.18 * s(f), 0);
    for (const [i, n] of ['fL', 'hR', 'fR', 'hL'].entries()) this.set(n, -0.55 * go * s(f + (i < 2 ? 0 : PI)) - (n[0] === 'f' ? this.eatV * 0.8 : 0));
  }
}

// ---------- GULLS
const gullGeo = () =>
  model('gull', () => {
    const m = new Model(),
      W = '#eceae4',
      G = '#8f969c',
      K = '#23252a';
    /* `side` 0: the body. 1 and -1: a wing. 2: what is only there while they stand: legs, and wings folded on the back */
    m.bone('0', null, 0, 0, 0).bone('1', null, 0, 0, 0).bone('-1', null, 0, 0, 0).bone('2', null, 0, 0, 0);
    m.part(
      '0',
      (b) => {
        hull(
          b.col(W),
          [
            [-0.225, 0.262, 0.03, 0.006],
            [-0.15, 0.252, 0.038, 0.026],
            [-0.06, 0.24, 0.066, 0.062],
            [0.04, 0.242, 0.068, 0.07],
            [0.105, 0.268, 0.046, 0.054],
            [0.13, 0.305, 0.034, 0.036],
          ],
          8,
        );
        b.sphere(0, 0.332, 0.138, 0.034, 0.032, 0.04, 8, 6);
        b.col('#d9a93a').push().t(0, 0.327, 0.172).rx(1.68).cyl(0, 0, 0, 0.0105, 0.004, 0.044, 5).pop();
        for (const s of [1, -1]) b.col('#14120f').sphere(s * 0.0275, 0.34, 0.152, 0.0052, 0.0052, 0.0052, 5, 4);
      },
      (x, y, z, c) => {
        if (z < -0.19) c.set(W);
      },
    );
    for (const s of [1, -1] as const)
      m.part(
        String(s),
        (b) => {
          const a = [s * 0.03, 0.285, 0.075],
            c = [s * 0.32, 0.3, 0.1],
            d = [s * 0.66, 0.285, -0.035],
            e = [s * 0.31, 0.29, -0.055],
            f = [s * 0.03, 0.275, -0.1];
          b.col(G);
          for (const k of [1, -1]) {
            /* above and below */
            const q = (A: number[], B: number[], C: number[], D: number[]) => (s * k > 0 ? b.quad(A, B, C, D) : b.quad(D, C, B, A));
            if (k < 0) b.col(W);
            q(a, f, e, c);
            q(c, e, d, d);
          }
        },
        (x, y, z, c) => {
          if (Math.abs(x) > 0.5) c.set(K);
        },
      );
    m.part(
      '2',
      (b) => {
        for (const s of [1, -1]) {
          b.col(G);
          hull(
            b.push().t(s * 0.034, 0, 0),
            [
              [-0.255, 0.268, 0.002, 0.004],
              [-0.16, 0.27, 0.022, 0.024],
              [-0.04, 0.262, 0.038, 0.05],
              [0.05, 0.262, 0.036, 0.05],
              [0.09, 0.265, 0.008, 0.02],
            ],
            6,
          );
          b.pop();
          b.col('#d3a27c').bar(s * 0.026, 0.19, -0.012, s * 0.028, 0.004, 0.002, 0.0048, 4);
          b.quad(
            [s * 0.028 - 0.018, 0.004, 0.032],
            [s * 0.028 + 0.018, 0.004, 0.032],
            [s * 0.028 + 0.004, 0.006, -0.006],
            [s * 0.028 - 0.004, 0.006, -0.006],
          );
        }
      },
      (x, y, z, c) => {
        if (z < -0.2) c.set(K);
      },
    );
    /* he is not a heron */
    for (let i = 1; i < m.b.g.p.length; i += 3)
      m.b.g.p[i] = Math.max(0.0035 * (i % 2), m.b.g.p[i] - (m.b.g.p[i] > 0.08 ? 0.055 : (m.b.g.p[i] / 0.08) * 0.055));
    m.done();
    /* a flock has no skeletons: the shader moves the wings. Which part a point belongs to is all it needs to know */
    const si = m.geo.attributes.skinIndex,
      part = new Float32Array(si.count);
    for (let i = 0; i < si.count; i++) part[i] = [0, 1, -1, 2][si.getX(i)];
    m.geo.deleteAttribute('skinIndex').deleteAttribute('skinWeight');
    m.geo.setAttribute('part', new THREE.BufferAttribute(part, 1));
    return m;
  }).geo;
/** aG: how far the wings are out, their angle, how much of the head is tucked away, nothing */
const WINGS = `attribute float part;attribute vec4 aG;
vec3 gull(vec3 p){float o=aG.x;if(part>1.5){p*=1.-step(.5,o);}
 else if(abs(part)>.5){float s=sign(part),x=abs(p.x)-.03;float a=aG.y*(1.+.5*smoothstep(.25,.5,x)*sign(aG.y));x*=o;
  p=vec3(s*(.03+x*cos(a)),p.y+x*sin(a)-.05*x*o,p.z-(1.-o)*x*.6);p*=step(.02,o);if(o<.02)p=vec3(0.,.19,0.);}
 else if(p.y>.235&&p.z>.09){p.z-=aG.z*.05;p.y-=aG.z*.035;}
 return p;}
`;
const wings = (m: THREE.Material) => {
  const was = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    was.call(m, s, r);
    s.vertexShader = WINGS + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed=gull(transformed);');
  };
  const key = m.customProgramCacheKey?.() ?? '';
  m.customProgramCacheKey = () => key + 'gull';
  return m;
};
let feathers: THREE.Material | null = null,
  shade: THREE.Material | null = null;
type GullIs = 'stand' | 'walk' | 'up' | 'glide' | 'down';
interface Gull {
  p: V3;
  v: V3;
  yaw: number;
  is: GullIs;
  t: number;
  /** its own number, 0 to 1 */
  k: number;
  open: number;
  flap: number;
  bank: number;
  tuck: number;
  /** where it is going, and the places it knows */
  to: V3;
  home: number;
  turn: number;
}
/**
 * A flock. `perches`: places they stand on (a railing, a lamp, the ground), with room for one each. They walk about where there is ground,
 * lift when somebody runs or rides at them, go round once over the water and come down again somewhere else.
 */
export class Gulls {
  mesh: THREE.InstancedMesh;
  all: Gull[] = [];
  /** the middle of the circle they fly */
  over: V3;
  private g: THREE.InstancedBufferAttribute;
  private M = new THREE.Matrix4();
  private Q = new THREE.Quaternion();
  private Eu = new THREE.Euler(0, 0, 0, 'YXZ');
  private one = V(1, 1, 1);
  private cry = 3;
  constructor(
    readonly w: World,
    readonly perches: { p: V3; walk?: number }[],
    n: number,
    o: { over?: V3; seed?: number } = {},
  ) {
    const r = rng(o.seed ?? 14);
    feathers ??= wings(patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), { rim: 1 }));
    shade ??= wings(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }));
    /* the points are shared by every flock, the numbers of each bird are not */
    const base = gullGeo(),
      geo = new THREE.BufferGeometry();
    for (const k in base.attributes) geo.setAttribute(k, base.attributes[k]);
    geo.setIndex(base.index);
    geo.setAttribute('aG', (this.g = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)));
    this.g.setUsage(THREE.DynamicDrawUsage);
    this.mesh = new THREE.InstancedMesh(geo, feathers, n);
    this.mesh.customDepthMaterial = shade;
    this.mesh.castShadow = true;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    const c = V();
    perches.forEach((q) => c.addScaledVector(q.p, 1 / perches.length));
    this.over = o.over || c.clone().add(V(0, 9, 14));
    const free = perches.map((_, i) => i);
    for (let i = 0; i < n; i++) {
      const h = free.splice(Math.floor(r() * free.length), 1)[0] ?? 0,
        p = perches[h].p.clone();
      this.all.push({
        p,
        v: V(),
        yaw: r() * TAU,
        is: 'stand',
        t: r() * 6,
        k: r(),
        open: 0,
        flap: 0,
        bank: 0,
        tuck: r() < 0.4 ? 1 : 0,
        to: p.clone(),
        home: h,
        turn: 0,
      });
    }
    w.scene.add(this.mesh);
    w.disposables.push(this.mesh);
    w.ups.push((dt) => this.step(dt));
    this.step(0);
  }
  /** everybody up, for whatever reason */
  lift(from?: V3, r = Infinity) {
    let n = 0;
    for (const g of this.all)
      if (g.is === 'stand' || g.is === 'walk') {
        const d = from ? Math.hypot(g.p.x - from.x, g.p.z - from.z) : 0;
        if (d > r) continue;
        /* the nearest first */
        g.is = 'up';
        g.t = -(0.04 + d * 0.06 + g.k * 0.16);
        n++;
      }
    if (n > 1) {
      const p = this.all[0].p;
      A.sfx('gull', { p, v: 0.55, r: 0.94 + Math.random() * 0.12, rev: 0.3 });
      A.sfx('whoosh', { p, v: 0.1, r: 1.7 });
    }
    return n;
  }
  /** who frightens them: whoever comes near, and from much farther away if they run */
  private scare: { pos: V3; speed: number }[] = [];
  watch(...a: { pos: V3; speed: number }[]) {
    this.scare = a;
    return this;
  }
  private step(dt: number) {
    if (!this.mesh.parent || !this.mesh.visible) return;
    const s = Math.sin;
    for (const a of this.scare) {
      const v = a.speed || 0,
        R = v > 3 ? 5.5 : v > 1.5 ? 2.1 : 1.1;
      for (const g of this.all)
        if ((g.is === 'stand' || g.is === 'walk') && Math.abs(g.p.y - a.pos.y) < 3 && Math.hypot(g.p.x - a.pos.x, g.p.z - a.pos.z) < R) {
          /* one goes: the others nearby go too. At a walk only the one you nearly step on */
          this.lift(a.pos, v > 1.5 ? 11 : 1.8);
          break;
        }
    }
    if ((this.cry -= dt) < 0) {
      this.cry = 9 + Math.random() * 16;
      const g = this.all[Math.floor(Math.random() * this.all.length)];
      A.sfx('gull', { p: g.p, v: 0.28, r: 0.9 + g.k * 0.25, rev: 0.35 });
    }
    this.all.forEach((g, i) => {
      g.t += dt;
      const P = this.perches[g.home];
      if (g.is === 'stand') {
        g.open = damp(g.open, 0, 9, dt);
        if (g.t > 3 + g.k * 9) {
          g.t = 0;
          g.k = (g.k * 7.13 + 0.31) % 1;
          g.tuck = g.k < 0.35 ? 1 : 0;
          if (P.walk && g.k > 0.4) {
            const a = g.k * 40;
            g.to.set(P.p.x + s(a) * P.walk * g.k, P.p.y, P.p.z + Math.cos(a) * P.walk * g.k);
            g.is = 'walk';
          } else g.turn = (g.k - 0.5) * 2;
        }
        g.yaw += g.turn * dt * Math.max(0, 0.8 - g.t);
      } else if (g.is === 'walk') {
        const dx = g.to.x - g.p.x,
          dz = g.to.z - g.p.z,
          d = Math.hypot(dx, dz);
        g.yaw = dampA(g.yaw, Math.atan2(dx, dz), 5, dt);
        if (d < 0.08 || g.t > 6) {
          g.is = 'stand';
          g.t = 0;
          g.turn = 0;
        } else {
          g.p.x += s(g.yaw) * 0.32 * dt;
          g.p.z += Math.cos(g.yaw) * 0.32 * dt;
          g.tuck = 0.5 + 0.5 * s(g.t * 13);
        }
      } else if (g.t > 0) {
        g.tuck = damp(g.tuck, 0, 6, dt);
        g.open = damp(g.open, 1, 8, dt);
        const a = g.t * 0.42 + g.k * 1.4 + i * 0.37,
          R = 9 + 5 * g.k;
        if (g.is === 'up' && g.t > 1.7) g.is = 'glide';
        if (g.is === 'glide' && g.t > 9 + g.k * 9) {
          const used = new Set(this.all.filter((q) => q !== g).map((q) => q.home)),
            free = this.perches
              .map((_, n) => n)
              .filter((n) => !used.has(n) && this.scare.every((q) => Math.hypot(q.pos.x - this.perches[n].p.x, q.pos.z - this.perches[n].p.z) > 9));
          if (free.length) {
            g.home = free[Math.floor(g.k * free.length)];
            g.to.copy(this.perches[g.home].p);
            g.is = 'down';
          } else g.t = 6;
        }
        const T = V();
        if (g.is === 'down') T.copy(g.to).setY(g.to.y + Math.min(3.5, Math.hypot(g.to.x - g.p.x, g.to.z - g.p.z) * 0.32));
        else T.set(this.over.x + s(a) * R, this.over.y + 2.2 * s(a * 0.7 + g.k * 5) + 2 * g.k, this.over.z + Math.cos(a) * R * 0.7);
        const D = T.sub(g.p),
          L = D.length() || 1,
          v = g.is === 'up' ? lerp(2.2, 6, clamp(g.t / 1.4)) : g.is === 'down' ? clamp(L * 1.15, 0.7, 6) : 5.6;
        D.multiplyScalar(v / L);
        if (g.is === 'up') D.y = Math.max(D.y, 2.6 - g.t);
        const y0 = Math.atan2(g.v.x, g.v.z);
        g.v.lerp(D, 1 - Math.exp(-(g.is === 'up' ? 3.4 : 1.5) * dt));
        g.p.addScaledVector(g.v, dt);
        const y1 = Math.atan2(g.v.x, g.v.z),
          h = Math.hypot(g.v.x, g.v.z);
        if (h > 0.25) g.yaw = dampA(g.yaw, y1, 7, dt);
        g.bank = damp(g.bank, clamp((-wrapA(y1 - y0) / Math.max(dt, 1e-3)) * 0.55, -0.8, 0.8), 3, dt);
        /* they work on the way up and on the way down, and rest in between */
        const hard = g.is === 'up' ? 1 : g.is === 'down' ? smooth(4, 1.4, L) : 0.5 * smooth(0.1, 0.9, s(g.t * 0.9 + g.k * 9));
        g.flap = lerp(0.14 + 0.05 * s(g.t * 1.3), 0.12 + 0.86 * s(g.t * (15 + 3 * g.k)), hard);
        if (g.is === 'down' && L < 0.16) {
          g.p.copy(g.to);
          g.v.set(0, 0, 0);
          g.is = 'stand';
          g.t = 0;
          g.turn = 0;
          g.bank = 0;
        }
      }
      const air = g.is !== 'stand' && g.is !== 'walk' && g.t > 0;
      this.Eu.set(air ? clamp(-g.v.y * 0.09, -0.5, 0.4) : 0, g.yaw, air ? g.bank : 0);
      this.M.compose(g.p, this.Q.setFromEuler(this.Eu), this.one);
      this.mesh.setMatrixAt(i, this.M);
      this.g.setXYZW(i, g.open, g.flap, g.tuck, 0);
    });
    this.mesh.instanceMatrix.needsUpdate = this.g.needsUpdate = true;
  }
}
