import * as THREE from 'three';
import { buildCharacter, Built, Look } from './character';
import { Anim, Expr } from './anim';
import { CAST, LOCALS } from './cast';
import { Builder } from '../gfx/builder';
import { mat, glow, patch } from '../gfx/materials';
import { clamp, damp, dampA, wrapA, PI, TAU, lerp } from '../core/util';
import type { World } from '../core/world';
// ---------- things people hold (origin = grip)
const P: Record<string, () => THREE.Object3D> = {
  torch: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.35, metal: 0.7 }), '#b8b4ac');
    b.rx((PI / 2) * 1);
    b.cyl(0, -0.09, 0, 0.017, 0.017, 0.15, 12);
    b.col('#c8402c');
    b.cyl(0, 0.055, 0, 0.017, 0.032, 0.05, 14);
    b.use(glow('#fff2cc', 6));
    b.cyl(0, 0.103, 0, 0.027, 0.027, 0.004, 14);
    return b.build();
  },
  deck: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.42, metal: 0.1 }), '#d9682b');
    b.box(0, -0.11, 0.02, 0.24, 0.16, 0.055, { r: 0.012 });
    b.col('#1d1b19');
    b.box(0, -0.085, 0.049, 0.15, 0.075, 0.008, { r: 0.003 });
    b.col('#e8e0cc');
    b.box(0, -0.075, 0.0535, 0.1, 0.045, 0.004);
    b.col('#2a2826');
    for (const s of [-1, 1]) {
      b.push()
        .t(s * 0.026, -0.052, 0.058)
        .rx(PI / 2);
      b.cyl(0, 0, 0, 0.014, 0.014, 0.004, 12);
      b.pop();
    }
    b.col('#cfc9bb');
    for (let i = 0; i < 5; i++) b.box(-0.05 + i * 0.026, 0.05, 0.03, 0.02, 0.008, 0.022, { r: 0.002 });
    b.use(glow('#ff4433', 2.5));
    b.box(0.095, 0.02, 0.05, 0.012, 0.012, 0.004);
    b.use(mat(null, { rough: 0.6 }), '#1d1b19');
    b.tube(
      [
        [-0.1, 0.04, 0.02],
        [-0.09, 0.1, 0.02],
        [0.09, 0.1, 0.02],
        [0.1, 0.04, 0.02],
      ],
      0.007,
      6,
    );
    return b.build();
  },
  micro: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.4, metal: 0.5 }), '#2a2826');
    b.rx(PI / 2);
    b.cyl(0, -0.05, 0, 0.012, 0.014, 0.12, 10);
    b.use(mat(null, { rough: 0.9 }), '#d9682b');
    b.sphere(0, 0.095, 0, 0.026, 0.032, 0.026, 12, 8);
    return b.build();
  },
  phone: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.35 }), '#c9b98a');
    b.tube(
      [
        [0, -0.09, 0.03],
        [0, -0.075, 0],
        [0, 0.075, 0],
        [0, 0.09, 0.03],
      ],
      0.015,
      8,
    );
    b.push()
      .t(0, 0.09, 0.03)
      .rx(PI / 2);
    b.cyl(0, -0.012, 0, 0.026, 0.03, 0.024, 14);
    b.pop();
    b.push()
      .t(0, -0.09, 0.03)
      .rx(PI / 2);
    b.cyl(0, -0.012, 0, 0.026, 0.03, 0.024, 14);
    b.pop();
    return b.build();
  },
  bell: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.3, metal: 0.85 }), '#c89a42');
    b.lathe(
      0,
      -0.2,
      0,
      [
        [0.058, 0],
        [0.055, 0.01],
        [0.042, 0.035],
        [0.034, 0.075],
        [0.02, 0.1],
        [0.001, 0.105],
      ],
      18,
    );
    b.use(mat('wood'), '#6b3f22');
    b.lathe(
      0,
      -0.1,
      0,
      [
        [0.008, 0],
        [0.013, 0.03],
        [0.011, 0.08],
        [0.015, 0.115],
        [0.001, 0.125],
      ],
      10,
    );
    b.use(mat(null, { rough: 0.4, metal: 0.7 }), '#4a3a24');
    b.sphere(0, -0.195, 0, 0.012);
    return b.build();
  },
  lantern: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.5, metal: 0.6 }), '#4a4034');
    b.tube(
      [
        [-0.06, -0.12, 0],
        [-0.055, -0.01, 0],
        [0.055, -0.01, 0],
        [0.06, -0.12, 0],
      ],
      0.004,
      5,
    );
    b.cyl(0, -0.15, 0, 0.055, 0.03, 0.035, 14);
    b.cyl(0, -0.32, 0, 0.065, 0.065, 0.03, 14);
    for (let i = 0; i < 4; i++) {
      const a = (i * TAU) / 4 + 0.6;
      b.bar(Math.sin(a) * 0.055, -0.29, Math.cos(a) * 0.055, Math.sin(a) * 0.05, -0.15, Math.cos(a) * 0.05, 0.003, 4);
    }
    b.use(glow('#ffb454', 5));
    b.sphere(0, -0.225, 0, 0.026, 0.042, 0.026);
    return b.build();
  },
  loop: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.3, metal: 0.8 }), '#b8b0a0');
    const c: number[][] = [];
    for (let i = 0; i <= 28; i++) {
      const a = (i / 28) * TAU;
      c.push([Math.sin(a) * 0.24, 0.33 + Math.cos(a) * 0.24, 0]);
    }
    b.tube(c, 0.006, 6, false);
    const d = c.map((p) => [p[0] * 0.95, 0.33 + (p[1] - 0.33) * 0.95, 0.012]);
    b.use(mat(null, { rough: 0.5 }), '#c8553d');
    b.tube(d, 0.0035, 5, false);
    b.use(mat('wood'), '#8a6a44');
    b.box(0, -0.1, 0, 0.035, 0.68, 0.022, { r: 0.004 });
    b.box(0, -0.02, 0.03, 0.12, 0.09, 0.045, { r: 0.006 });
    b.use(glow('#f3b562', 2));
    b.box(0, 0.02, 0.054, 0.07, 0.024, 0.002);
    return b.build();
  },
  mic: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.3, metal: 0.8 }), '#a8a49a');
    b.cyl(0, -0.09, 0, 0.012, 0.016, 0.13, 12);
    b.sphere(0, 0.055, 0, 0.026, 0.028, 0.026, 12, 9);
    return b.build();
  },
  key: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.5 }), '#e6e2d4');
    b.box(0, -0.05, 0.02, 0.055, 0.085, 0.003, { r: 0.001 });
    b.col('#22314a');
    b.box(0, 0.015, 0.0225, 0.055, 0.016, 0.001);
    return b.build();
  },
  book: () => {
    const b = new Builder();
    b.use(mat('kraft'), '#5a2f28');
    b.box(0, -0.12, 0.03, 0.2, 0.27, 0.035, { r: 0.004 });
    b.col('#efe6cc');
    b.box(0.004, -0.115, 0.03, 0.19, 0.26, 0.026);
    return b.build();
  },
  fork: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.22, metal: 0.9 }), '#c4c8c8');
    b.tube(
      [
        [0, -0.07, 0],
        [0, 0.03, 0],
      ],
      0.0055,
      8,
    );
    for (const q of [1, -1])
      b.tube(
        [
          [0, 0.03, 0],
          [q * 0.012, 0.042, 0],
          [q * 0.014, 0.06, 0],
          [q * 0.014, 0.17, 0],
        ],
        0.0042,
        6,
      );
    return b.build();
  },
  mug: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.3 }), '#b8412f');
    b.cyl(0, -0.05, 0.03, 0.036, 0.04, 0.09, 14);
    return b.build();
  },
};
const pc = new Map<string, THREE.Object3D>();
export const prop = (n: string) => {
  let o = pc.get(n);
  if (!o) {
    o = P[n]();
    o.traverse((m: any) => {
      if (m.geometry) m.geometry.userData.keep = true;
    });
    pc.set(n, o);
  }
  return o.clone();
};

const builtCache = new Map<string, Built>();
export class Actor {
  B: Built;
  an: Anim;
  root: THREE.Group;
  id: string;
  yaw = 0;
  w!: World;
  speed = 0;
  path: THREE.Vector3[] = [];
  pspeed = 1.4;
  private done: (() => void) | null = null;
  faceT: THREE.Vector3 | number | null = null;
  follow: { a: { root: THREE.Object3D }; d: number; off?: number } | null = null;
  held: Record<string, THREE.Object3D> = {};
  look: Look;
  ground = true;
  vis = true;
  stepSnd: ((run: number, p: THREE.Vector3) => void) | null = null;
  fixedY: number | null = null;
  parentAct: any = null;
  sway = 0;
  r = 0.28;
  private stuck = 0;
  solidCol: any = null;
  constructor(id: string, look?: Look) {
    this.id = id;
    this.look = look || CAST[id] || LOCALS[id];
    if (!this.look) throw new Error('no cast member ' + id);
    const key = look ? '' : id;
    let b = key ? builtCache.get(key) : undefined;
    if (!b) {
      b = buildCharacter(this.look);
      if (key) {
        builtCache.set(key, b);
        b.meshes.forEach((m) => (m.geometry.userData.keep = true));
      }
    }
    this.B = b;
    this.root = b.root;
    this.root.visible = true;
    this.an = new Anim(b);
    this.an.stepCb = (run) => this.stepSnd?.(run, this.root.position);
    for (const k of ['haL', 'haR', 'head', 'chest'] as const) for (const c of [...b.bones[k].children]) if (!(c as any).isBone) b.bones[k].remove(c);
    for (const m of b.meshes) m.visible = true;
  }
  get pos() {
    return this.root.position;
  }
  put(x: number, y: number, z: number, yaw = this.yaw) {
    this.root.position.set(x, y, z);
    this.yaw = yaw;
    this.root.rotation.set(0, yaw, 0);
    this.path = [];
    this.speed = 0;
    this.faceT = null;
    const d = this.done;
    this.done = null;
    d?.();
    return this;
  }
  add(w: World) {
    this.w = w;
    w.scene.add(this.root);
    if (!w.actors.includes(this)) w.actors.push(this);
    return this;
  }
  remove() {
    this.root.removeFromParent();
    if (this.w) this.w.actors = this.w.actors.filter((a) => a !== this);
    const d = this.done;
    this.done = null;
    d?.();
  }
  hold(n: string, hand: 'L' | 'R' = 'R', carry?: any) {
    this.drop(hand);
    if (!n) {
      return null;
    }
    const o = prop(n),
      H = this.look.h;
    o.position.set(0, -0.052 * H, 0.012 * H);
    if (n === 'torch' || n === 'micro') {
      o.rotation.set(1.35, 0, 0);
    } else if (n === 'phone' && carry === 'phone') {
      const e = this.B.dim.ear,
        q = hand === 'L' ? 1 : -1;
      this.an.side = hand;
      o.position.set(q * (e[0] + 0.03 * H), e[1] - 0.04 * H, e[2] + 0.026 * H);
      o.rotation.set(-0.38, q * -1.42, 0, 'YXZ');
      o.scale.setScalar(clamp(H / 1.65, 0.86, 1.05));
      this.B.bones.head.add(o);
      this.held[hand] = o;
      this.an.carry = 'phone';
      return o;
    } else if (n === 'mic') o.rotation.set(-2.6, 0, 0);
    else if (n === 'deck') {
      o.rotation.set(1.1, 0, 0);
      o.position.y -= 0.02;
    } else if (n === 'loop') o.rotation.set(1.9, 0, 0);
    else if (n === 'lantern' || n === 'bell') o.rotation.set(1.4, 0, 0);
    else if (n === 'mug') o.rotation.set(1.3, 0, 0);
    this.B.bones[hand === 'R' ? 'haR' : 'haL'].add(o);
    this.held[hand] = o;
    if (carry !== undefined) this.an.carry = carry;
    return o;
  }
  drop(hand: 'L' | 'R' = 'R') {
    this.held[hand]?.removeFromParent();
    delete this.held[hand];
  }
  empty() {
    this.drop('L');
    this.drop('R');
    this.an.carry = '';
    return this;
  }
  expr(e: Expr) {
    this.an.expr = e;
    return this;
  }
  do(g: string) {
    this.an.play(g);
    return this;
  }
  /** what they are doing with their hands while nothing else is going on: 'sweep', 'read', 'lean'... It pauses while they walk or talk. null: nothing */
  busy(k: string | null) {
    this.an.busy = k === 'stand' ? null : k;
    if (k === 'sit') this.an.mode = 'sit';
    return this;
  }
  lookAt(t: THREE.Vector3 | Actor | null) {
    this.lookTgt = t;
    return this;
  }
  lookTgt: THREE.Vector3 | Actor | null = null;
  face(t: THREE.Vector3 | Actor | number | null) {
    this.faceT = t instanceof Actor ? t.pos : t;
    return this;
  }
  headPos(o = new THREE.Vector3()) {
    return this.B.bones.head.getWorldPosition(o).add(new THREE.Vector3(0, this.B.hh * 0.32, 0));
  }
  walk(to: THREE.Vector3 | THREE.Vector3[], speed = 1.4, nav = true): Promise<void> {
    this.done?.();
    this.done = null;
    this.stuck = 0;
    let p = Array.isArray(to) ? to.map((v) => v.clone()) : [to.clone()];
    if (nav && this.w && !Array.isArray(to)) {
      const q = this.w.phys.path(this.pos, to, 0.26, 12000);
      if (q && q.length > 1) p = q.slice(1);
    }
    this.path = p;
    this.pspeed = speed;
    this.follow = null;
    this.faceT = null;
    return new Promise((r) => (this.done = r));
  }
  finish() {
    if (this.path.length) {
      const e = this.path[this.path.length - 1],
        q = this.path.length > 1 ? this.path[this.path.length - 2] : this.pos;
      this.yaw = Math.atan2(e.x - q.x, e.z - q.z);
      this.root.position.set(e.x, this.ground && this.w ? this.w.phys.ground(e.x, e.z, e.y + 0.6) : e.y, e.z);
      this.path = [];
    }
    this.speed = 0;
    const d = this.done;
    this.done = null;
    d?.();
  }
  update(dt: number, driven = false) {
    const p = this.root.position,
      an = this.an;
    const y0 = this.yaw;
    if (!driven && !this.parentAct) {
      let want = 0;
      if (this.follow && !this.path.length) {
        const T = this.follow.a.root.position,
          d = Math.hypot(T.x - p.x, T.z - p.z);
        if (d > 14 && this.w) {
          const q = this.w.phys.path(p, T, 0.26, 6000);
          if (q && q.length > 2) {
            this.path = q.slice(1, -1);
            this.pspeed = 4;
          }
        } else if (d > this.follow.d + (this.speed > 0.2 ? 0 : 0.7)) {
          const a = Math.atan2(T.x - p.x, T.z - p.z) + (this.follow.off || 0) * clamp(1.5 / d);
          this.yaw = dampA(this.yaw, a, 7, dt);
          want = clamp((d - this.follow.d) * 1.9, 0.8, 5.2);
        } else if (this.speed < 0.3 && !this.faceT) this.yaw = dampA(this.yaw, Math.atan2(T.x - p.x, T.z - p.z), 2, dt);
      }
      if (this.path.length) {
        const T = this.path[0],
          dx = T.x - p.x,
          dz = T.z - p.z,
          d = Math.hypot(dx, dz);
        const last = this.path.length === 1;
        if (d < (last ? 0.12 : 0.35)) {
          this.path.shift();
          if (!this.path.length) {
            this.speed = 0;
            const f = this.done;
            this.done = null;
            f?.();
          }
        } else {
          this.yaw = dampA(this.yaw, Math.atan2(dx, dz), 9, dt);
          want = last ? Math.min(this.pspeed, Math.max(0.6, d * 3)) : this.pspeed;
        }
      }
      this.speed = damp(this.speed, want, 8, dt);
      if (this.speed > 0.02) {
        const ox = p.x,
          oz = p.z;
        p.x += Math.sin(this.yaw) * this.speed * dt;
        p.z += Math.cos(this.yaw) * this.speed * dt;
        if (this.w && this.ground) {
          this.w.phys.resolve(p, this.r, 1.2);
          if (want > 0.3 && Math.hypot(p.x - ox, p.z - oz) < want * dt * 0.25) {
            this.stuck += dt;
            if (this.stuck > 1.2 && this.path.length) {
              const T = this.path[0];
              p.set(T.x, this.w.phys.ground(T.x, T.z, T.y + 0.5), T.z);
              this.stuck = 0;
            }
          } else this.stuck = 0;
        }
      }
      if (this.faceT !== null && !this.path.length) {
        const a = typeof this.faceT === 'number' ? this.faceT : Math.atan2(this.faceT.x - p.x, this.faceT.z - p.z);
        this.yaw = dampA(this.yaw, a, 6, dt);
      }
      if (this.ground && this.w) {
        const g = this.w.phys.ground(p.x, p.z, p.y);
        p.y = Math.abs(g - p.y) > 1.5 ? g : damp(p.y, g, 16, dt);
      }
      an.speed = this.speed;
      an.yawRate = wrapA(this.yaw - y0) / Math.max(dt, 1e-3);
      this.root.rotation.y = this.yaw;
    }
    an.lookW = this.lookTgt ? (this.lookTgt instanceof Actor ? this.lookTgt.headPos(new THREE.Vector3()) : this.lookTgt) : null;
    an.deep = this.w?.env?.deep ? 1 : 0;
    an.update(dt, this.root);
  }
}
/** a BMX. 20-inch wheels, one hockey card in the spokes */
export class Bike {
  g = new THREE.Group();
  f = new THREE.Group();
  wf: THREE.Object3D;
  wr: THREE.Object3D;
  crank: THREE.Object3D;
  yaw = 0;
  v = 0;
  ph = 0;
  lean = 0;
  steer = 0;
  lamp: THREE.Object3D;
  rider: Actor | null = null;
  seat = new THREE.Vector3(0, 0.74, -0.2);
  constructor(c = '#c8402c', o: { rust?: boolean; basket?: boolean } = {}) {
    const M = o.rust ? mat('rust') : mat(null, { rough: 0.3, metal: 0.55 }),
      cc = o.rust ? '#c0a890' : c,
      chr = o.rust ? '#8a7360' : '#c8c4ba',
      b = new Builder();
    b.use(M, cc);
    const BB = [0, 0.29, -0.06],
      HT = [0, 0.66, 0.31],
      HB = [0, 0.56, 0.345],
      ST = [0, 0.6, -0.17],
      RA = [0, 0.255, -0.43];
    b.bar(BB[0], BB[1], BB[2], HB[0], HB[1], HB[2], 0.018, 8);
    b.bar(ST[0], ST[1], ST[2], HT[0], HT[1], HT[2], 0.016, 8);
    b.bar(BB[0], BB[1], BB[2], ST[0], ST[1] + 0.02, ST[2] - 0.008, 0.016, 8);
    b.bar(HB[0], HB[1] - 0.03, HB[2] + 0.01, HT[0], HT[1] + 0.03, HT[2] - 0.01, 0.022, 10);
    for (const s of [1, -1]) {
      b.bar(s * 0.045, RA[1], RA[2], s * 0.015, BB[1], BB[2], 0.009);
      b.bar(s * 0.045, RA[1], RA[2], s * 0.014, ST[1], ST[2], 0.008);
    }
    b.use(M, chr);
    b.bar(0, 0.6, -0.17, 0, 0.71, -0.2, 0.012, 8);
    b.use(mat(null, { rough: 0.7 }), o.rust ? '#3a3a2c' : '#1c1b1a');
    b.surf(
      12,
      8,
      (u, v) => {
        const a = u * TAU,
          z = lerp(-0.13, 0.13, v),
          w = lerp(0.065, 0.022, Math.pow(v, 0.8)) * Math.sin(Math.min(1, 0.3 + v * 3) * PI * 0.5) * (v > 0.97 ? 0.5 : 1);
        return [Math.sin(a) * w, 0.735 + Math.cos(a) * 0.022 + 0.02 * (v - 0.4) ** 2 * 3, -0.2 + z];
      },
      { closed: true, flip: true },
    );
    b.build(this.g);
    const wheel = () => {
      const g = new THREE.Group(),
        q = new Builder();
      q.use(mat(null, { rough: 0.9 }), o.rust ? '#4a4436' : '#171615');
      const t: number[][] = [];
      for (let i = 0; i <= 30; i++) {
        const a = (i / 30) * TAU;
        t.push([0, Math.cos(a) * 0.235, Math.sin(a) * 0.235]);
      }
      q.tube(t, 0.021, 8, false);
      q.use(M, chr);
      q.tube(
        t.map((p) => [0, p[1] * 0.905, p[2] * 0.905]),
        0.009,
        5,
        false,
      );
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * TAU,
          s = i % 2 ? 0.02 : -0.02;
        q.bar(s, 0, 0, 0, Math.cos(a) * 0.212, Math.sin(a) * 0.212, 0.0014, 3);
      }
      q.push().rz(PI / 2);
      q.cyl(0, -0.035, 0, 0.016, 0.016, 0.07, 8);
      q.pop();
      q.use(mat(null, { rough: 0.6 }), o.rust ? '#9a8f70' : '#efe6cc');
      q.box(0.006, 0.07, 0.03, 0.002, 0.09, 0.062);
      q.build(g);
      return g;
    };
    this.wr = wheel();
    this.wr.position.set(0, 0.255, -0.43);
    this.g.add(this.wr);
    this.f.position.set(0, 0.61, 0.33);
    this.g.add(this.f);
    const h = new Builder();
    h.use(M, chr);
    h.t(0, -0.61, -0.33);
    for (const s of [1, -1])
      h.tube(
        [
          [s * 0.045, 0.255, 0.47],
          [s * 0.045, 0.52, 0.375],
          [s * 0.012, 0.56, 0.35],
        ],
        0.011,
        6,
      );
    h.tube(
      [
        [0, 0.66, 0.32],
        [0, 0.72, 0.34],
      ],
      0.013,
      8,
    );
    h.tube(
      [
        [-0.31, 0.9, 0.24],
        [-0.2, 0.92, 0.29],
        [-0.11, 0.73, 0.345],
        [0.11, 0.73, 0.345],
        [0.2, 0.92, 0.29],
        [0.31, 0.9, 0.24],
      ],
      0.0105,
      7,
    );
    h.bar(-0.155, 0.83, 0.32, 0.155, 0.83, 0.32, 0.008);
    h.use(mat(null, { rough: 0.7 }), o.rust ? '#4a4a38' : '#efe2b8');
    h.bar(-0.31, 0.9, 0.24, -0.215, 0.918, 0.283, 0.016, 8);
    h.bar(0.31, 0.9, 0.24, 0.215, 0.918, 0.283, 0.016, 8);
    h.col(o.rust ? '#5a5a44' : c);
    h.box(0, 0.81, 0.32, 0.17, 0.045, 0.04, { r: 0.015 });
    if (o.basket) {
      h.use(mat('wood'), '#a8814e');
      for (let i = 0; i < 4; i++) h.box(0, 0.68 + i * 0.05, 0.5, 0.32, 0.03, 0.22);
    }
    h.use(mat(null, { rough: 0.3, metal: 0.6 }), '#1c1b1a');
    h.push()
      .t(0, 0.76, 0.385)
      .rx(PI / 2);
    h.cyl(0, -0.03, 0, 0.022, 0.036, 0.06, 12);
    h.pop();
    h.build(this.f);
    const lb = new Builder();
    lb.use(glow('#fff0c8', 5));
    lb.push()
      .t(0, 0.15, 0.087)
      .rx(PI / 2);
    lb.cyl(0, 0, 0, 0.031, 0.031, 0.004, 14);
    lb.pop();
    this.lamp = lb.build(this.f);
    this.lamp.visible = false;
    this.wf = wheel();
    this.wf.position.set(0, -0.355, 0.14);
    this.f.add(this.wf);
    const k = new Builder();
    k.use(M, chr);
    k.push().rz(PI / 2);
    k.cyl(0, -0.05, 0, 0.012, 0.012, 0.1, 8);
    k.cyl(0, -0.033, 0, 0.062, 0.062, 0.004, 18);
    k.pop();
    k.bar(0.05, 0, 0, 0.05, 0.13, 0, 0.007);
    k.bar(-0.05, 0, 0, -0.05, -0.13, 0, 0.007);
    k.use(mat(null, { rough: 0.7 }), '#26241f');
    k.box(0.09, 0.122, 0, 0.075, 0.018, 0.075);
    k.box(-0.09, -0.14, 0, 0.075, 0.018, 0.075);
    this.crank = k.build();
    this.crank.position.set(0, 0.29, -0.06);
    this.g.add(this.crank);
    this.g.traverse((m: any) => {
      if (m.isMesh) m.castShadow = true;
    });
  }
  put(x: number, y: number, z: number, yaw: number) {
    this.g.position.set(x, y, z);
    this.yaw = yaw;
    this.g.rotation.set(0, yaw, 0);
    this.v = 0;
    return this;
  }
  lay(side = 1) {
    this.g.rotation.order = 'YXZ';
    this.g.rotation.z = side * 1.36;
    this.g.position.y += 0.06;
    return this;
  }
  mount(a: Actor) {
    this.rider = a;
    a.parentAct = this;
    a.an.mode = 'bike';
    a.an.k = 30;
    a.an.hipDrop = a.B.J.hips.y - (this.seat.y + 0.075);
    return this;
  }
  dismount() {
    const a = this.rider;
    if (!a) return;
    this.rider = null;
    a.parentAct = null;
    a.an.mode = 'loco';
    a.an.k = 11;
    a.an.reach = {};
    a.an.hipDrop = 0;
    a.root.rotation.set(0, a.yaw, 0);
    return a;
  }
  sync(dt: number) {
    const r = 0.255;
    this.wf.rotation.x += (this.v * dt) / r;
    this.wr.rotation.x += (this.v * dt) / r;
    this.ph += this.v * dt * 1.55;
    this.crank.rotation.x = this.ph;
    this.f.rotation.y = this.steer;
    this.g.rotation.order = 'YXZ';
    this.g.rotation.y = this.yaw;
    this.g.rotation.z = this.lean;
    const a = this.rider;
    if (a) {
      this.g.updateMatrixWorld(true);
      const s = this.g.localToWorld(new THREE.Vector3(0, 0, this.seat.z - 0.02));
      a.root.position.copy(s);
      a.yaw = this.yaw;
      a.root.rotation.order = 'YXZ';
      a.root.rotation.set(this.g.rotation.x, this.yaw, this.lean);
      a.an.pedal = this.ph + PI / 2;
      a.an.reach.L = this.f.localToWorld(new THREE.Vector3(0.265, 0.3, -0.07));
      a.an.reach.R = this.f.localToWorld(new THREE.Vector3(-0.265, 0.3, -0.07));
    }
  }
}
