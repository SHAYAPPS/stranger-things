// Ten pins, one ball, and what happens between them. The pins are small stiff bodies with five spheres along the middle and a flat foot,
// which is enough for them to wobble, to lean on each other and to go round on the floor like a dropped lid.
import * as THREE from 'three';
import { Builder } from '../../gfx/builder';
import { clamp, damp, lerp, rng, V } from '../../core/util';
import type { World } from '../../core/world';
import { A as S } from '../../core/audio';
import { snd } from '../whitlock/look';
import { ball as drawBall, RACK } from './back';
import { Pins, R, railPath, railY, SPOTS } from './hall';
import { Kyle } from './kyle';
import { FOUL, HEAD, LANE, LX, PIT, PX } from './oil';
const MP = 1.55,
  MB = 7.4,
  COM = 0.147,
  IT = 1 / 0.0185,
  IA = 1 / 0.0026,
  /** along the pin, from its middle: how far, how thick */
  BELLY: [number, number][] = [
    [-0.115, 0.032],
    [-0.062, 0.052],
    [-0.022, 0.063],
    [0.07, 0.04],
    [0.188, 0.036],
  ],
  FOOT = [
    [0.021, 0.021],
    [-0.021, 0.021],
    [0.021, -0.021],
    [-0.021, -0.021],
  ],
  GUT = LANE / 2,
  WALLX = LANE / 2 + 0.23;
interface Pin {
  p: THREE.Vector3;
  v: THREE.Vector3;
  q: THREE.Quaternion;
  w: THREE.Vector3;
  a: THREE.Vector3;
  /** has been touched */
  on: boolean;
  /** has been taken away */
  out: boolean;
  still: number;
}
const T1 = V(0, 0, 0),
  T2 = V(0, 0, 0),
  T3 = V(0, 0, 0),
  T4 = V(0, 0, 0),
  T5 = V(0, 0, 0),
  N1 = V(0, 0, 0),
  Q1 = new THREE.Quaternion(),
  UP = V(0, 1, 0);
/** wood on wood */
export const tok = (p: THREE.Vector3, v = 0.5, f = 1) =>
  snd(
    p,
    (g, t) => {
      S.osc(g, t, 1180 * f, 0.05, 0.5 * v, { w: 'triangle', a: 0.001 });
      S.osc(g, t, 1980 * f, 0.03, 0.22 * v, { w: 'sine', a: 0.001 });
      S.nz(g, t, 0.035, 0.5 * v, { ty: 'bandpass', f: 2600 * f, q: 1.2 });
    },
    { v: 0.75, rev: 0.4, ref: 5 },
  );
/** one lane that can be played on */
export class Alley {
  pins: Pin[] = [];
  ball: THREE.Object3D;
  b = { p: V(0, 0, 0), v: V(0, 0, 0), gut: 0, on: false, home: -1, pull: 0 };
  /** `ready`: throw. `rolling`: wait. `down`: everything lies still, count. `busy`: Kyle is at work */
  phase: 'ready' | 'rolling' | 'down' | 'busy' = 'ready';
  /** how many the last ball knocked over */
  hit = 0;
  /** things that make a noise get to make it only so often */
  private noise = 0;
  private late = 0;
  private x0: number;
  /** the rail it comes home on: two lanes share one */
  private rx: number;
  private job: ((now: boolean) => boolean) | null = null;
  private jt = 0;
  private rackT = -1;
  private before = 10;
  private r = rng(4);
  private spin = new THREE.Quaternion();
  constructor(
    w: World,
    private view: Pins,
    public kyle: Kyle,
    /** 0 is lane one */
    public l = 3,
  ) {
    this.x0 = LX[l];
    this.rx = PX[l >> 1];
    for (let i = 0; i < 10; i++)
      this.pins.push({ p: V(0, 0, 0), v: V(0, 0, 0), q: new THREE.Quaternion(), w: V(0, 0, 0), a: V(0, 1, 0), on: false, out: false, still: 0 });
    this.stand();
    const q = new Builder();
    q.cast = false;
    drawBall(q, 0, 0, 0, 2);
    this.ball = q.build(w.scene);
    this.ball.traverse((o) => (o.matrixAutoUpdate = true));
    this.home();
    w.ups.push((dt) => this.tick(Math.min(dt, 0.05)));
  }
  /** all ten, where they belong, at once */
  stand() {
    this.pins.forEach((_, i) => this.put(i));
    this.before = 10;
  }
  private put(i: number) {
    const p = this.pins[i];
    p.p.set(this.x0 + SPOTS[i][0], COM, HEAD + SPOTS[i][1]);
    p.v.set(0, 0, 0);
    p.w.set(0, 0, 0);
    p.q.identity();
    p.a.set(0, 1, 0);
    p.on = p.out = false;
    p.still = 0;
    this.draw(i);
  }
  private draw(i: number) {
    const p = this.pins[i];
    if (p.out) return this.view.hide(this.l, i);
    this.view.set(this.l, i, T1.set(0, -COM, 0).applyQuaternion(p.q).add(p.p), p.q);
  }
  /** the ball, waiting in the dish at the end of the rail */
  home() {
    this.b.on = false;
    this.b.home = -1;
    this.b.v.set(0, 0, 0);
    this.b.p.copy(this.nest);
    this.place();
  }
  /** its place in the dish: the two lanes that share one keep to their own sides */
  private get nest() {
    return T1.set(this.rx + (this.l % 2 ? 0.115 : -0.115), RACK.y + 0.045, RACK.z0 + (this.l % 2 ? 0.2 : 0.34));
  }
  /** where a hand would take it from */
  get at() {
    return this.b.p;
  }
  place() {
    this.ball.position.copy(this.b.p);
    this.ball.quaternion.copy(this.spin);
  }
  isUp(i: number) {
    const p = this.pins[i];
    return !p.out && p.a.y > 0.93 && p.p.y > COM - 0.02 && p.p.z > PIT - 0.1;
  }
  get up() {
    return this.pins.filter((_, i) => this.isUp(i)).length;
  }
  /** let go of it. x: where on the lane (metres from its middle), aim: to the right is positive (radians), k: 0..1 how hard, hook: a little sideways, -1..1 */
  roll(x: number, aim: number, k: number, hook = 0, from?: THREE.Vector3) {
    if (this.phase !== 'ready') return false;
    const v = lerp(5.2, 8.6, clamp(k)),
      b = this.b;
    this.before = this.up;
    if (from) b.p.copy(from);
    else b.p.set(this.x0 + x, R, FOUL + 0.25);
    b.v.set(Math.sin(aim) * v, 0, -Math.cos(aim) * v);
    b.gut = 0;
    b.on = true;
    b.home = -1;
    /* number four pulls left. They know */
    b.pull = (this.l === 3 ? -0.135 : 0) + hook * 0.5;
    this.phase = 'rolling';
    this.late = 0;
    this.noise = 0;
    this.hit = 0;
    const secs = (FOUL - PIT) / v;
    snd(
      V(this.x0, 0.1, -3),
      (g, t) => {
        S.nz(g, t + 0.05, secs, 0.34, { ty: 'lowpass', f: 260, to: 150, a: 0.12, hold: true });
        S.nz(g, t + 0.05, secs, 0.1, { ty: 'bandpass', f: 620, to: 380, q: 2, a: 0.12, hold: true });
      },
      { v: 0.8, rev: 0.35, ref: 4 },
    );
    if (!from) this.land(0.6);
    return true;
  }
  /** fourteen pounds, and a floor of maple */
  private land(v: number) {
    if (this.noise > 90) return;
    snd(
      this.b.p,
      (g, t) => {
        S.nz(g, t, 0.1, 0.35 + 0.6 * v, { ty: 'lowpass', f: 210 + 160 * v, a: 0.004 });
        S.osc(g, t, 78, 0.16, 0.3 + 0.5 * v, { w: 'sine', a: 0.002, to: 48 });
        S.osc(g, t, 236, 0.05, 0.2 * v, { w: 'triangle', a: 0.001, to: 180 });
      },
      { v: 0.8, rev: 0.35, ref: 3 },
    );
  }
  /** Kyle clears away what has fallen, and with `all` sets ten new ones. The ball comes back by itself */
  clear(all: boolean) {
    if (this.phase === 'rolling') return;
    this.phase = 'busy';
    const K = this.kyle,
      todo: (() => void)[] = [];
    const grab = (i: number) => {
      const p = this.pins[i];
      K.to = this.x0 + clamp((p.p.x - this.x0) * 0.7, -0.4, 0.4);
      K.hand = V(p.p.x, Math.max(0.12, p.p.y) + 0.06, clamp(p.p.z, PIT - 0.3, HEAD + 0.3));
      p.out = true;
      this.draw(i);
      tok(p.p, 0.22, 0.8 + this.r() * 0.3);
    };
    this.pins.forEach((p, i) => {
      if (!p.out && (all || !this.isUp(i))) todo.push(() => grab(i));
    });
    if (!all)
      /* the ones that were only pushed are put back on their feet where they stand */
      this.pins.forEach((p, i) => {
        if (!p.out && this.isUp(i))
          todo.push(() => {
            p.q.identity();
            p.a.set(0, 1, 0);
            p.v.set(0, 0, 0);
            p.w.set(0, 0, 0);
            p.on = false;
            p.p.y = COM;
            this.draw(i);
          });
      });
    if (all)
      for (const i of [6, 7, 8, 9, 3, 4, 5, 1, 2, 0])
        todo.push(() => {
          this.put(i);
          const p = this.pins[i];
          K.to = this.x0 + SPOTS[i][0] * 0.7;
          K.hand = V(p.p.x, 0.4, p.p.z);
          tok(p.p, 0.34, 0.92 + 0.04 * (i % 3));
        });
    let n = 0,
      next = 0.36,
      here = false;
    this.jt = 0;
    this.b.home = 0;
    this.job = (now) => {
      if (!here) {
        /* one boy, six lanes: he comes when he comes */
        this.jt = 0;
        if (!now && K.who && K.who !== this) return false;
        K.who = this;
        K.mode = 'down';
        K.to = this.x0 - 0.1;
        if (now) K.x = K.to;
        if (Math.abs(K.x - K.to) > 0.5) return false;
        here = true;
      }
      if (this.jt > next) {
        if (n < todo.length) {
          todo[n++]();
          next += all && n > todo.length - 10 ? 0.105 : 0.085;
        } else {
          if (K.who === this) K.rest();
          return this.jt > next + 0.25 && this.b.home < 0;
        }
      }
      return false;
    };
  }
  /** do not make anybody wait: everything that is still going on is over */
  hurry() {
    if (this.phase === 'rolling') {
      for (let i = 0; i < 400 && this.phase === 'rolling'; i++) this.tick(0.03, true);
    }
    if (this.phase === 'busy') {
      for (let i = 0; i < 400 && this.phase === 'busy'; i++) this.tick(0.05, true);
    }
  }
  private tick(dt: number, quiet = false) {
    const b = this.b,
      K = this.kyle;
    this.noise = Math.max(0, this.noise - dt * 9);
    if (quiet) this.noise = 99;
    if (this.phase === 'rolling') {
      if (!K.who && Math.abs(K.x - this.x0) < 1.9) K.mode = b.p.z < -7.5 || this.late > 0 ? 'up' : 'sit';
      const n = Math.max(1, Math.ceil(dt / 0.0042));
      for (let i = 0; i < n; i++) this.step(dt / n);
      this.pins.forEach((p, i) => p.on && this.draw(i));
      this.place();
      if (b.p.z < PIT - 0.2 || b.v.lengthSq() < 0.04) this.late += dt;
      if (this.late > 0.5) {
        const calm = this.pins.every((p) => !p.on || p.out || p.still > 0.3 || p.p.z < PIT - 0.1);
        if (calm || this.late > 2.3) {
          this.hit = this.before - this.up;
          this.phase = 'down';
          if (!K.who) K.mode = 'sit';
        }
      }
    } else if (this.phase === 'busy') {
      this.jt += dt;
      this.comeBack(dt);
      if (this.job?.(quiet)) {
        this.job = null;
        this.phase = 'ready';
      }
    }
  }
  /** back along the rail, up the little hill, into the dish */
  private comeBack(dt: number) {
    const b = this.b;
    if (b.home < 0) return;
    b.home += dt;
    const wait = 0.7;
    if (b.home < wait) return;
    const P = railPath(this.rx),
      z0 = P[0].z,
      z1 = P[P.length - 1].z,
      /* it is not in a hurry, and slows down on the hill */
      t = b.home - wait,
      z = z0 + 5.4 * t - Math.max(0, t - 2.4) * 1.2;
    if (this.rackT < 0) {
      this.rackT = 0;
      snd(
        V(this.rx, 0.5, -7),
        (g, q) => {
          S.nz(g, q, 3.0, 0.2, { ty: 'lowpass', f: 340, to: 420, a: 0.3, hold: true });
          for (let i = 0; i < 9; i++) S.nz(g, q + 0.3 * i, 0.03, 0.12, { ty: 'bandpass', f: 900, q: 4 });
        },
        { v: 0.7, rev: 0.3, ref: 3 },
      );
    }
    if (z >= z1) {
      /* over the top and down into the dish, where it knocks against the others */
      if (this.rackT === 0) {
        this.rackT = b.home;
        snd(b.p, (g, q) => {
          S.osc(g, q + 0.2, 170, 0.12, 0.6, { w: 'triangle', a: 0.002, to: 120 });
          S.nz(g, q + 0.2, 0.05, 0.4, { ty: 'bandpass', f: 1300, q: 2 });
        });
      }
      const k = clamp((b.home - this.rackT) / 0.3),
        x = b.p.x,
        zz = b.p.z;
      b.p.lerp(this.nest, 1 - Math.exp(-(4 + 14 * k) * dt));
      this.turn(b.p.x - x, b.p.z - zz);
      this.place();
      if (k >= 1) {
        this.rackT = -1;
        this.home();
      }
      return;
    }
    const y = railY(z) + 0.0095 + Math.sqrt(R * R - 0.055 * 0.055);
    this.turn(0, z - b.p.z);
    b.p.set(this.rx, y, z);
    this.place();
  }
  private turn(dx: number, dz: number) {
    const d = Math.hypot(dx, dz);
    if (d < 1e-5) return;
    this.spin.premultiply(Q1.setFromAxisAngle(T5.set(dz / d, 0, -dx / d), Math.min(d / R, 2)));
  }
  private step(dt: number) {
    const b = this.b;
    if (b.on) {
      const z0 = b.p.z,
        x0 = b.p.x;
      if (b.p.z < FOUL - 3) b.v.x += b.pull * dt * (b.gut ? 0 : 1);
      b.v.multiplyScalar(1 - 0.035 * dt);
      b.p.addScaledVector(b.v, dt);
      const off = b.p.x - this.x0;
      if (!b.gut && b.p.z > PIT && b.p.y > R + 1e-4) {
        /* out of a hand, and on to the floor */
        b.v.y -= 9.81 * dt;
        if (b.p.y + b.v.y * dt <= R) {
          this.land(clamp(-b.v.y / 3));
          b.p.y = R;
          b.v.y = 0;
        }
      }
      if (!b.gut && Math.abs(off) > GUT - 0.02 && b.p.z > PIT) {
        b.gut = Math.sign(off);
        b.v.x = 0;
        this.knock(b.p, 0.6, 0.35);
      }
      if (b.gut) {
        b.p.x = damp(b.p.x, this.x0 + b.gut * (GUT + 0.115), 14, dt);
        b.p.y = damp(b.p.y, b.p.z > PIT ? R - 0.075 : R - 0.25, 12, dt);
      } else if (b.p.z < PIT) b.p.y = damp(b.p.y, R - 0.25, 9, dt);
      if (b.p.z < PIT - 0.52) {
        if (b.v.z < -1) this.knock(b.p, 0.9, 0.2);
        b.p.z = PIT - 0.52;
        b.v.multiplyScalar(0.05);
      }
      this.turn(b.p.x - x0, b.p.z - z0);
    }
    // ---- ball on pins
    for (const p of this.pins) {
      if (p.out) continue;
      if (b.on && !b.gut && p.p.distanceToSquared(b.p) < 0.14) {
        let best = 0,
          bi = -1;
        for (let i = 0; i < BELLY.length; i++) {
          T1.copy(p.a).multiplyScalar(BELLY[i][0]).add(p.p);
          const d = R + BELLY[i][1] - T1.distanceTo(b.p);
          if (d > best) ((best = d), (bi = i));
        }
        if (bi >= 0) {
          T1.copy(p.a).multiplyScalar(BELLY[bi][0]);
          N1.copy(T1).add(p.p).sub(b.p).normalize();
          T2.copy(T1).addScaledVector(N1, -BELLY[bi][1]);
          /* how fast they come together there */
          T3.crossVectors(p.w, T2).add(p.v).sub(b.v);
          const vn = T3.dot(N1);
          p.p.addScaledVector(N1, best * 0.9);
          if (vn < 0) {
            const j = (-1.62 * vn) / (1 / MB + 1 / MP + this.give(p, T2, N1));
            this.push(p, T2, N1, j);
            b.v.addScaledVector(N1, -j / MB);
            b.v.y = 0;
            if (b.v.z > -0.8) b.v.z = -0.8;
            this.knock(p.p, clamp(-vn / 6), 0.9 + 0.25 * this.r());
          }
          p.on = true;
          p.still = 0;
        }
      }
    }
    // ---- pins on pins
    for (let i = 0; i < 10; i++) {
      const p = this.pins[i];
      if (p.out) continue;
      for (let k = i + 1; k < 10; k++) {
        const o = this.pins[k];
        if (o.out || (!p.on && !o.on) || p.p.distanceToSquared(o.p) > 0.15) continue;
        let best = 0,
          A = -1,
          B = -1;
        for (let x = 0; x < 5; x++) {
          T1.copy(p.a).multiplyScalar(BELLY[x][0]).add(p.p);
          for (let y = 0; y < 5; y++) {
            T2.copy(o.a).multiplyScalar(BELLY[y][0]).add(o.p);
            const d = BELLY[x][1] + BELLY[y][1] - T1.distanceTo(T2);
            if (d > best) ((best = d), (A = x), (B = y));
          }
        }
        if (A < 0) continue;
        T1.copy(p.a).multiplyScalar(BELLY[A][0]);
        T2.copy(o.a).multiplyScalar(BELLY[B][0]);
        N1.copy(T2).add(o.p).sub(p.p).sub(T1).normalize();
        T1.addScaledVector(N1, BELLY[A][1]);
        T2.addScaledVector(N1, -BELLY[B][1]);
        T3.crossVectors(o.w, T2).add(o.v);
        T4.crossVectors(p.w, T1).add(p.v);
        const vn = T3.sub(T4).dot(N1);
        p.p.addScaledVector(N1, -best * 0.45);
        o.p.addScaledVector(N1, best * 0.45);
        if (vn < 0) {
          const j = (-1.72 * vn) / (2 / MP + this.give(p, T1, N1) + this.give(o, T2, N1));
          this.push(o, T2, N1, j);
          this.push(p, T1, N1, -j);
          this.knock(p.p, clamp(-vn / 5), 1 + 0.35 * this.r());
        }
        if (vn < -0.02 || best > 0.002) {
          p.on = o.on = true;
          p.still = o.still = 0;
        }
      }
    }
    // ---- pins on the floor, and on the boards at the side
    for (const p of this.pins) {
      if (!p.on || p.out) continue;
      p.v.y -= 9.81 * dt;
      p.p.addScaledVector(p.v, dt);
      const wl = p.w.length();
      if (wl > 1e-4) {
        if (wl > 45) p.w.multiplyScalar(45 / wl);
        p.q.premultiply(Q1.setFromAxisAngle(T1.copy(p.w).normalize(), Math.min(wl, 45) * dt)).normalize();
      }
      p.a.copy(UP).applyQuaternion(p.q);
      for (let n = 0; n < 2; n++) {
        for (const [d, r] of BELLY) this.floor(p, T1.copy(p.a).multiplyScalar(d), r);
        for (const [x, z] of FOOT) this.floor(p, T1.set(x, -COM, z).applyQuaternion(p.q), 0);
      }
      for (const [d, r] of BELLY) {
        T1.copy(p.a).multiplyScalar(d);
        const x = T1.x + p.p.x - this.x0,
          z = T1.z + p.p.z,
          over = Math.abs(x) + r - WALLX;
        if (over > 0) {
          N1.set(-Math.sign(x), 0, 0);
          this.bump(p, T2.copy(T1).addScaledVector(N1, -r), 0.4);
          p.p.x -= Math.sign(x) * over;
        }
        if (z - r < PIT - 0.62) {
          N1.set(0, 0, 1);
          this.bump(p, T2.copy(T1).addScaledVector(N1, -r), 0.05);
          p.p.z += PIT - 0.62 - (z - r);
          p.v.multiplyScalar(0.9);
        }
        if (z > HEAD + 0.85) p.v.z -= 6 * dt;
      }
      /* once they lie down they do not roll about for ever: nobody wants to wait for a pin */
      const lie = p.a.y < 0.5 ? 1 : 0;
      p.v.multiplyScalar(1 - (0.12 + 1.5 * lie) * dt);
      p.w.multiplyScalar(1 - (0.5 + 2.2 * lie) * dt);
      const slow = p.v.lengthSq() < 0.006 && p.w.lengthSq() < 0.16;
      p.still = slow ? p.still + dt : 0;
      if (p.still > 0.5) p.on = false;
    }
  }
  /** how much a pin gives way when it is pushed at r along n, over and above its weight */
  private give(p: Pin, r: THREE.Vector3, n: THREE.Vector3) {
    const c = G1.crossVectors(r, n);
    this.inv(p, c);
    return G2.crossVectors(c, r).dot(n);
  }
  private inv(p: Pin, c: THREE.Vector3) {
    const k = c.dot(p.a);
    return c.multiplyScalar(IT).addScaledVector(p.a, (IA - IT) * k);
  }
  private push(p: Pin, r: THREE.Vector3, n: THREE.Vector3, j: number) {
    p.v.addScaledVector(n, j / MP);
    p.w.add(this.inv(p, G1.crossVectors(r, n)).multiplyScalar(j));
  }
  private bump(p: Pin, r: THREE.Vector3, e: number) {
    const vn = G3.crossVectors(p.w, r).add(p.v).dot(N1);
    if (vn < 0) {
      const j = (-(1 + e) * vn) / (1 / MP + this.give(p, r, N1));
      this.push(p, r, N1, j);
      if (vn < -1) this.knock(p.p, clamp(-vn / 6) * 0.6, 0.6);
    }
  }
  private floor(p: Pin, o: THREE.Vector3, r: number) {
    const x = o.x + p.p.x - this.x0,
      z = o.z + p.p.z,
      F = z < PIT ? -0.25 : Math.abs(x) > GUT ? -0.085 : 0,
      pen = F + r - (o.y + p.p.y);
    if (pen <= 0 || pen > 0.22) return;
    o.y -= r;
    G3.crossVectors(p.w, o).add(p.v);
    const vn = G3.y;
    if (pen > 0.0006) p.p.y += (pen - 0.0006) * 0.3;
    if (vn >= 0) return;
    N1.copy(UP);
    const j = (-(vn < -0.6 ? 1.32 : 1) * vn) / (1 / MP + this.give(p, o, N1));
    this.push(p, o, N1, j);
    if (vn < -0.9) this.knock(p.p, clamp(-vn / 5) * 0.7, 0.7 + this.r() * 0.2);
    /* maple is slippery, but not as slippery as all that */
    G3.crossVectors(p.w, o).add(p.v);
    G3.y = 0;
    const vt = G3.length();
    if (vt > 1e-4) {
      N1.copy(G3).multiplyScalar(-1 / vt);
      this.push(p, o, N1, Math.min(0.24 * j, vt / (1 / MP + this.give(p, o, N1))));
    }
  }
  private knock(p: THREE.Vector3, v: number, f: number) {
    if (v < 0.05 || this.noise > 5) return;
    this.noise += 1;
    if (f < 0.5)
      snd(
        p,
        (g, t) => {
          S.osc(g, t, 92, 0.2, v, { w: 'sine', a: 0.002, to: 54 });
          S.nz(g, t, 0.12, v * 0.7, { ty: 'lowpass', f: 480 });
        },
        { v: 0.9, rev: 0.4, ref: 5 },
      );
    else tok(p, v, f);
  }
}
const G1 = V(0, 0, 0),
  G2 = V(0, 0, 0),
  G3 = V(0, 0, 0);
/** the way the sheet is kept: ten frames, two balls each, and extra ones at the end for people who deserve them */
export class Sheet10 {
  /** pins of every ball, in order */
  rolls: number[] = [];
  /** the balls of every frame that has begun */
  get parts() {
    const out: number[][] = [],
      r = this.rolls;
    for (let i = 0; i < r.length && out.length < 10;) {
      const n = out.length === 9 ? 3 : r[i] === 10 ? 1 : 2;
      out.push(r.slice(i, i + n));
      i += n;
    }
    return out;
  }
  private ready(f: number[], i: number) {
    return i < 9 ? f[0] === 10 || f.length === 2 : f.length === 3 || (f.length === 2 && f[0] + f[1] < 10);
  }
  /** how many frames are finished */
  get frames() {
    return this.parts.filter((f, i) => this.ready(f, i)).length;
  }
  get over() {
    return this.frames === 10;
  }
  /** do all ten have to stand for the next ball? */
  get clean() {
    const p = this.parts,
      f = p[p.length - 1];
    if (!f || this.ready(f, p.length - 1)) return true;
    if (p.length < 10) return false;
    return f[f.length - 1] === 10 || f[0] + (f[1] ?? 0) === 10;
  }
  /** what is written in the little boxes */
  get marks() {
    const t = (n: number) => (n === 10 ? 'X' : n ? String(n) : '-');
    return this.parts.map((f, i) => {
      if (i < 9) return f[0] === 10 ? ['', 'X'] : f.length < 2 ? [t(f[0])] : [t(f[0]), f[0] + f[1] === 10 ? '/' : t(f[1])];
      const o: string[] = [];
      let up = 10;
      for (const n of f) {
        o.push(up < 10 && n === up ? '/' : t(n));
        up = up === n ? 10 : up - n;
      }
      return o;
    });
  }
  /** what is written below them: so far, or null as long as it depends on what comes */
  get sums(): (number | null)[] {
    const r = this.rolls,
      out: (number | null)[] = [];
    let i = 0,
      s = 0;
    this.parts.forEach((f, n) => {
      const need = n === 9 ? (this.ready(f, 9) ? f.length : 9) : f[0] === 10 || f[0] + (f[1] ?? -99) === 10 ? 3 : 2;
      if (i + need > r.length) out.push(null);
      else out.push((s += r.slice(i, i + need).reduce((a, b) => a + b, 0)));
      i += f.length;
    });
    return out;
  }
  /** counting everything that can be counted */
  get total() {
    let s = 0,
      i = 0;
    const r = this.rolls;
    this.parts.forEach((f, n) => {
      s += f.reduce((a, b) => a + b, 0);
      if (n < 9 && f[0] === 10) s += (r[i + 1] || 0) + (r[i + 2] || 0);
      else if (n < 9 && f[0] + (f[1] ?? 0) === 10) s += r[i + 2] || 0;
      i += f.length;
    });
    return s;
  }
  /** as it is written on the wall: one string for each frame */
  get rows() {
    return this.marks.map((m) => m.filter(Boolean).join(' '));
  }
}
