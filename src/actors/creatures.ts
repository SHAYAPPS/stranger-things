import * as THREE from 'three';
import { Builder } from '../gfx/builder';
import { mat, glow, patch } from '../gfx/materials';
import { halo, cone } from '../gfx/fx';
import { clamp, damp, dampA, lerp, smooth, wrapA, PI, TAU, rng, noise2 } from '../core/util';
import type { World, LightDef } from '../core/world';
import { LampBody, type Act } from './lamp';
const V3 = THREE.Vector3;
/** THE LAMPLIGHTER. Stands like a street lamp. Is not a street lamp. */
export class Lamplighter {
  root = new THREE.Group();
  pos = this.root.position;
  yaw = 0;
  w: World;
  light: LightDef;
  /** what it looks like and how it moves: lamp.ts */ body: LampBody;
  /** where its light is. `head.getWorldPosition(v)` */ head: THREE.Group;
  /** 0 = lamp-post, 1 = unfolded and hunting */
  open = 0;
  openT = 0;
  hot = 0;
  hotT = 0;
  /* 0 amber, 1 white */ stun = 0;
  speed = 0;
  state: 'post' | 'lure' | 'search' | 'hunt' | 'stun' | 'script' = 'post';
  t = 0;
  path: THREE.Vector3[] = [];
  repath = 0;
  target: THREE.Object3D | null = null;
  heard: THREE.Vector3 | null = null;
  heardT = 0;
  seeT = 0;
  runV = 3.9;
  walkV = 1.5;
  onCatch: (() => void) | null = null;
  onState: ((s: string) => void) | null = null;
  onStep: ((p: THREE.Vector3) => void) | null = null;
  reachK = 0;
  look = new V3();
  bright = 1;
  vis = true;
  patrol: THREE.Vector3[] = [];
  pi = 0;
  sight = 13;
  hidden: () => boolean = () => false;
  private done: (() => void) | null = null;
  safe = false;
  scale = 1;
  constructor(w: World) {
    this.w = w;
    this.body = new LampBody(w, this.root);
    this.light = this.body.light;
    this.head = this.body.head;
    w.scene.add(this.root);
    w.obj.lamp = this;
  }
  put(x: number, z: number, yaw = 0, y?: number) {
    this.pos.set(x, y ?? this.w.phys.ground(x, z, 50), z);
    this.yaw = yaw;
    this.root.rotation.y = yaw;
    this.path = [];
    return this;
  }
  set(s: Lamplighter['state']) {
    if (s === this.state) return this;
    this.state = s;
    this.openT = s === 'post' ? 0 : s === 'lure' ? 0.12 : 1;
    this.hotT = s === 'hunt' ? 1 : s === 'search' ? 0.25 : 0;
    if (s !== 'hunt' && s !== 'search') {
      this.path = [];
    }
    this.onState?.(s);
    return this;
  }
  show(v: boolean) {
    this.vis = v;
    this.root.visible = v;
    this.light.on = v;
    this.body.show(v);
    return this;
  }
  /** good manners: `tip` raises its hat, `bow`, `offer` holds out a hand, `wait` one hand over the other, `peek` bends down to look at `at`, `sit` on a bench
   * whose seat is at `at`, `letgo` opens its hand and steps back, `''` nothing */
  do(a: Act, at: THREE.Vector3 | null = null) {
    this.body.do(a, at);
    return this;
  }
  hear(p: THREE.Vector3, loud = 1) {
    if (this.state === 'script' || this.state === 'stun' || !this.vis) return;
    if (this.pos.distanceTo(p) < 16 * loud) {
      this.heard = p.clone();
      this.heardT = 6;
      if (this.state === 'lure' || this.state === 'post') this.set('search');
      this.repath = 0;
    }
  }
  ring(p: THREE.Vector3, R = 9, t = 3.6) {
    if (this.vis && this.pos.distanceTo(p) < R) {
      this.stun = t;
      this.set('stun');
      return true;
    }
    return false;
  }
  go(to: THREE.Vector3, v = 1.5): Promise<void> {
    this.done?.();
    this.path = (this.w.phys.path(this.pos, to, 0.3, 20000) || [to]).slice(0);
    this.walkV = v;
    this.state = 'script';
    return new Promise((r) => (this.done = r));
  }
  update(dt: number) {
    this.t += dt;
    const p = this.pos;
    let want = 0;
    const T = this.target?.position;
    const hid = this.hidden();
    if (this.state === 'stun') {
      this.stun -= dt;
      if (this.stun <= 0) this.set(T && !this.safe ? 'search' : 'post');
    } else if (this.state === 'script') {
      if (this.path.length) want = this.walkV;
    } else if (T && this.vis && this.state !== 'post') {
      const d = p.distanceTo(T);
      const see = !hid && d < this.sight && (d < 3.2 || this.w.phys.sees(new V3(p.x, p.y + 1.9, p.z), new V3(T.x, T.y + 0.9, T.z)));
      if (see) {
        const to = Math.abs(wrapA(Math.atan2(T.x - p.x, T.z - p.z) - this.yaw));
        this.seeT += dt * (to < 1.1 || d < 4 ? 1 : 0.25) * (d < 6 ? 2 : 1);
      } else this.seeT = Math.max(0, this.seeT - dt * 0.4);
      if (this.seeT > 0.8 && this.state !== 'hunt') this.set('hunt');
      if (this.state === 'hunt' && this.seeT <= 0.01) {
        this.set('search');
        this.heard = T.clone();
        this.heardT = 7;
      }
      this.repath -= dt;
      if (this.repath <= 0) {
        this.repath = this.state === 'hunt' ? 0.35 : 1.2;
        const goal =
          this.state === 'hunt'
            ? T
            : this.heard && this.heardT > 0
              ? this.heard
              : this.patrol.length
                ? this.patrol[this.pi % this.patrol.length]
                : null;
        if (goal) {
          if (this.state === 'hunt' && d < 5 && this.w.phys.sees(new V3(p.x, p.y + 0.6, p.z), new V3(T.x, T.y + 0.6, T.z))) this.path = [T.clone()];
          else {
            const q = this.w.phys.path(p, goal, 0.34, 9000);
            this.path = q ? q.slice(1) : [];
          }
        }
      }
      this.heardT -= dt;
      if (this.state === 'search' && this.patrol.length && (!this.heard || this.heardT <= 0)) {
        const g = this.patrol[this.pi % this.patrol.length];
        if (Math.hypot(g.x - p.x, g.z - p.z) < 1.4) {
          this.pi++;
          this.repath = 0;
        }
      }
      if (this.heard && Math.hypot(this.heard.x - p.x, this.heard.z - p.z) < 1.2 && this.heardT > 1.6) this.heardT = 1.6;
      if (this.heardT <= 0) this.heard = null;
      want = this.state === 'hunt' ? this.runV : this.state === 'search' ? this.walkV : 0;
      if (this.open < 0.6) want = 0;
      if (this.state === 'hunt' && d < 1.15 && !hid && !this.safe) this.onCatch?.();
    }
    if (this.path.length && want) {
      const q = this.path[0],
        dx = q.x - p.x,
        dz = q.z - p.z,
        d = Math.hypot(dx, dz);
      if (d < 0.4) {
        this.path.shift();
        if (!this.path.length) {
          const f = this.done;
          this.done = null;
          f?.();
        }
      } else {
        this.yaw = dampA(this.yaw, Math.atan2(dx, dz), this.state === 'hunt' ? 7 : 3.4, dt);
      }
    } else want = 0;
    this.speed = damp(this.speed, want, 5, dt);
    p.x += Math.sin(this.yaw) * this.speed * dt;
    p.z += Math.cos(this.yaw) * this.speed * dt;
    if (this.state !== 'post') p.y = damp(p.y, this.w.phys.ground(p.x, p.z, p.y + 0.3), 12, dt);
    this.root.rotation.y = this.yaw;
    if (T && this.state === 'hunt') this.look.copy(T).setY(T.y + 1);
    this.pose(dt);
  }
  private pose(dt: number) {
    /* two seconds to unfold, a second and a half to be a lamp again */
    const to = this.openT - this.open;
    this.open += Math.sign(to) * Math.min(Math.abs(to), dt * (to > 0 ? 0.52 : 0.7));
    this.hot = damp(this.hot, this.state === 'stun' ? 0.6 : this.hotT, 4, dt);
    this.body.step(dt, this);
  }
}
/** MOOSE. Four kilos of dog. */
export class Dog {
  root = new THREE.Group();
  pos = this.root.position;
  yaw = 0;
  speed = 0;
  ph = 0;
  t = 0;
  w!: World;
  body = new THREE.Group();
  head = new THREE.Group();
  tail = new THREE.Group();
  legs: THREE.Object3D[][] = [];
  ears: THREE.Object3D[] = [];
  sit = 0;
  sitT = 0;
  bark = 0;
  sniff = 0;
  wag = 1;
  path: THREE.Vector3[] = [];
  pspeed = 2;
  private done: (() => void) | null = null;
  follow: any = null;
  look: Dog = this;
  id = 'moose';
  parentAct: any = null;
  constructor() {
    const fz = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), { rim: 1.6, fuzz: 1.1 }),
      sh = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25 }), { rim: 0.6 }),
      r = rng(17);
    const tuft = (b: Builder, x: number, y: number, z: number, R: number, n: number, c: string[], fl = 0.5) => {
      for (let i = 0; i < n; i++) {
        const a = r() * TAU,
          e = r.r(-0.9, 1),
          q = Math.sqrt(1 - e * e),
          d = [Math.cos(a) * q, e, Math.sin(a) * q];
        b.col(new THREE.Color(r.pick(c)).multiplyScalar(r.r(0.75, 1.15)));
        b.tube(
          [
            [x + d[0] * R * 0.7, y + d[1] * R * 0.7, z + d[2] * R * 0.7],
            [x + d[0] * R * 1.08, y + d[1] * R * 1.02 - R * 0.1, z + d[2] * R * 1.08 - R * fl * 0.3],
            [x + d[0] * R * 1.25, y + d[1] * R * 0.95 - R * 0.42, z + d[2] * R * 1.2 - R * fl],
          ],
          (t) => R * 0.17 * (1 - t * 0.85),
          4,
          false,
        );
      }
    };
    const C1 = ['#b98a54', '#a87a46', '#c99a64'],
      C2 = ['#e6d9be', '#efe6d0'],
      C3 = ['#4a3626', '#5a4330'];
    const b = new Builder();
    b.use(fz, C1[0]);
    b.surf(
      14,
      10,
      (u, v) => {
        const a = u * TAU,
          z = lerp(-0.155, 0.145, v),
          R = 0.07 * Math.pow(Math.sin(clamp(0.08 + v * 0.86) * PI), 0.45);
        return [Math.sin(a) * R * 0.92, Math.cos(a) * R + 0.004 * Math.sin(v * 5), z];
      },
      { closed: true, flip: true },
    );
    tuft(b, 0, 0.012, -0.09, 0.066, 60, [...C1, ...C3]);
    tuft(b, 0, 0.012, 0.0, 0.068, 60, [...C1, ...C3]);
    tuft(b, 0, 0.0, 0.09, 0.072, 70, [...C1, ...C2]);
    b.build(this.body);
    this.body.position.y = 0.205;
    this.root.add(this.body);
    const h = new Builder();
    h.use(fz, C1[0]);
    h.sphere(0, 0.03, 0.03, 0.058, 0.054, 0.06, 14, 10);
    h.col(C2[0]);
    h.surf(
      10,
      6,
      (u, v) => {
        const a = u * TAU,
          R = lerp(0.036, 0.021, v) * (v > 0.98 ? 0.4 : 1);
        return [Math.sin(a) * R, 0.014 + Math.cos(a) * R * 0.85, lerp(0.06, 0.135, v)];
      },
      { closed: true, flip: true },
    );
    tuft(h, 0, 0.045, 0.015, 0.05, 46, C1, 0.3);
    tuft(h, 0, 0.0, 0.092, 0.03, 44, C2, 0.1);
    tuft(h, 0, 0.072, 0.05, 0.02, 14, C2, -0.6);
    h.use(sh, '#0f0c0b');
    h.sphere(0, 0.026, 0.141, 0.013, 0.01, 0.009, 10, 7);
    for (const s of [1, -1]) {
      h.col('#120d0a');
      h.sphere(s * 0.026, 0.047, 0.081, 0.0105, 0.0115, 0.008, 10, 8);
      h.col('#ffffff');
      h.sphere(s * 0.026 + 0.003, 0.051, 0.088, 0.0022, 0.0022, 0.0015, 5, 4);
    }
    h.use(fz, '#b8412f');
    h.push().t(0, -0.022, -0.012).rx(0.9);
    const cl: number[][] = [];
    for (let i = 0; i <= 16; i++) {
      const a = (i / 16) * TAU;
      cl.push([Math.sin(a) * 0.053, 0, Math.cos(a) * 0.053]);
    }
    h.tube(cl, 0.007, 6, false);
    h.pop();
    h.use(sh, '#d8b04a');
    h.sphere(0, -0.052, 0.038, 0.012, 0.013, 0.004, 8, 6);
    h.build(this.head);
    this.head.position.set(0, 0.27, 0.15);
    this.root.add(this.head);
    for (const s of [1, -1]) {
      const e = new Builder();
      e.use(fz, C3[0]);
      e.surf(6, 6, (u, v) => {
        const w = 0.026 * Math.sin(Math.min(1, 0.35 + v * 0.65) * PI) + 0.002,
          fold = v > 0.55 ? (v - 0.55) * 0.06 : 0;
        return [s * (0.006 + (u - 0.5) * w * 1.3), v * 0.055 - fold * 1.6, fold + 0.008 * Math.sin(u * PI)];
      });
      e.surf(
        6,
        6,
        (u, v) => {
          const w = 0.026 * Math.sin(Math.min(1, 0.35 + v * 0.65) * PI) + 0.002,
            fold = v > 0.55 ? (v - 0.55) * 0.06 : 0;
          return [s * (0.006 + (u - 0.5) * w * 1.3), v * 0.055 - fold * 1.6, fold - 0.004];
        },
        { flip: true },
      );
      const g = e.build();
      g.position.set(s * 0.036, 0.07, 0.015);
      g.rotation.set(0.1, s * 0.35, -s * 0.35);
      this.head.add(g);
      this.ears.push(g);
    }
    const tl = new Builder();
    tl.use(fz, C1[1]);
    tl.tube(
      [
        [0, 0, 0],
        [0, 0.05, -0.03],
        [0, 0.1, -0.03],
        [0, 0.135, 0.0],
      ],
      (t) => 0.014 * (1 - 0.6 * t),
      6,
    );
    tuft(tl, 0, 0.075, -0.03, 0.028, 26, [...C1, ...C2], 0.5);
    tl.build(this.tail);
    this.tail.position.set(0, 0.245, -0.145);
    this.root.add(this.tail);
    for (const [x, z] of [
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1],
    ]) {
      const u = new Builder();
      u.use(fz, C1[1]);
      u.tube(
        [
          [0, 0.02, 0],
          [0, -0.09, z > 0 ? 0.004 : -0.012],
        ],
        (t) => lerp(z > 0 ? 0.022 : 0.03, 0.014, t),
        7,
      );
      tuft(u, 0, -0.02, 0, 0.024, 16, C1, 0.1);
      const g = u.build(),
        l = new Builder();
      l.use(fz, C2[0]);
      l.tube(
        [
          [0, 0, 0],
          [0, -0.08, 0.004],
        ],
        0.012,
        6,
      );
      l.sphere(0, -0.086, 0.01, 0.016, 0.011, 0.021, 8, 6);
      tuft(l, 0, -0.05, 0, 0.014, 14, C2, 0.1);
      const k = l.build();
      k.position.set(0, -0.09, z > 0 ? 0.004 : -0.012);
      g.add(k);
      g.position.set(x * 0.043, 0.19, z * 0.1 - 0.01);
      this.root.add(g);
      this.legs.push([g, k]);
    }
    this.root.traverse((m: any) => {
      if (m.isMesh) m.castShadow = true;
    });
  }
  add(w: World) {
    this.w = w;
    w.scene.add(this.root);
    w.actors.push(this);
    return this;
  }
  put(x: number, y: number, z: number, yaw = 0) {
    this.pos.set(x, y, z);
    this.yaw = yaw;
    this.path = [];
    this.speed = 0;
    return this;
  }
  headPos(o = new V3()) {
    return this.head.getWorldPosition(o);
  }
  remove() {
    this.root.removeFromParent();
    this.w.actors = this.w.actors.filter((a) => a !== this);
  }
  walk(to: THREE.Vector3, v = 2.4) {
    this.done?.();
    this.path = (this.w.phys.path(this.pos, to, 0.18, 12000) || [this.pos, to]).slice(1);
    this.pspeed = v;
    return new Promise<void>((r) => (this.done = r));
  }
  finish() {
    const e = this.path[this.path.length - 1];
    if (e) this.pos.copy(e);
    this.path = [];
    const d = this.done;
    this.done = null;
    d?.();
  }
  update(dt: number, driven = false) {
    this.t += dt;
    const p = this.pos;
    if (!driven) {
      let want = 0;
      if (this.follow && !this.path.length) {
        const T = this.follow.a.root.position,
          d = Math.hypot(T.x - p.x, T.z - p.z);
        this.yaw = dampA(this.yaw, Math.atan2(T.x - p.x, T.z - p.z), 6, dt);
        if (d > this.follow.d) want = clamp((d - this.follow.d) * 2, 0.6, 5.5);
      }
      if (this.path.length) {
        const T = this.path[0],
          d = Math.hypot(T.x - p.x, T.z - p.z);
        if (d < 0.25) {
          this.path.shift();
          if (!this.path.length) {
            const f = this.done;
            this.done = null;
            f?.();
          }
        } else {
          this.yaw = dampA(this.yaw, Math.atan2(T.x - p.x, T.z - p.z), 9, dt);
          want = this.pspeed;
        }
      }
      this.speed = damp(this.speed, want, 8, dt);
      p.x += Math.sin(this.yaw) * this.speed * dt;
      p.z += Math.cos(this.yaw) * this.speed * dt;
      this.w.phys.resolve(p, 0.16, 0.4, 0.3);
      p.y = damp(p.y, this.w.phys.ground(p.x, p.z, p.y + 0.2), 16, dt);
    }
    this.root.rotation.y = this.yaw;
    this.sit = damp(this.sit, this.sitT && this.speed < 0.2 ? 1 : 0, 7, dt);
    this.bark = Math.max(0, this.bark - dt * 4);
    this.ph += this.speed * dt * 11;
    const f = this.ph,
      k = clamp(this.speed / 1.5),
      run = smooth(2.4, 4.4, this.speed),
      S = this.sit,
      s = Math.sin;
    this.body.position.y = 0.205 + k * 0.008 * Math.abs(s(f)) + run * 0.02 * s(f) - S * 0.028;
    this.body.rotation.x = -S * 0.62 + run * 0.12 * s(f + 1);
    this.head.position.set(0, 0.27 + S * 0.028 + k * 0.008 * s(f * 2) - this.sniff * 0.16, 0.15 - S * 0.03 + this.sniff * 0.05);
    this.head.rotation.set(
      -0.05 + 0.05 * s(this.t * 1.4) - this.bark * 0.5 + this.sniff * (0.75 + 0.06 * s(this.t * 19)),
      0.12 * s(this.t * 0.6) * (1 - this.sniff),
      0.05 * s(this.t * 0.9),
    );
    this.tail.rotation.set(-0.2 - run * 0.5, 0, 0.55 * this.wag * s(this.t * 13));
    this.tail.position.y = 0.245 - S * 0.09;
    this.legs.forEach(([a, b], i) => {
      const fr = i < 2,
        q = f + (run > 0.5 ? (fr ? 0 : PI * 0.8) + (i % 2) * 0.5 : i === 0 || i === 3 ? 0 : PI);
      a.rotation.x = -0.62 * k * s(q) * (1 + 0.5 * run) + (fr ? S * 0.0 : -S * 1.35);
      b.rotation.x = k * 0.8 * Math.max(0, Math.cos(q)) + (fr ? 0 : S * 1.15);
      a.position.y = 0.19 - (fr ? -S * 0.012 : S * 0.115);
    });
    this.ears.forEach((e, i) => (e.rotation.x = 0.1 + 0.12 * s(f * 1) * k + this.bark * 0.3 + 0.05 * s(this.t * 2 + i)));
  }
}
