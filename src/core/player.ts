import * as THREE from 'three';
import { Actor, Bike } from '../actors/actor';
import type { Dog } from '../actors/creatures';
import type { Truck } from '../actors/truck';
import { E, settings } from './engine';
import { A, type Loop } from './audio';
import { clamp, damp, dampA, lerp, smooth, wrapA, PI } from './util';
const v = new THREE.Vector3(),
  d = new THREE.Vector3(),
  piv = new THREE.Vector3();
/** Whoever the story says you are right now. */
export class Player {
  a: Actor | null = null;
  dog: Dog | null = null;
  bike: Bike | null = null;
  truck: Truck | null = null;
  mode: 'none' | 'foot' | 'bike' | 'dog' | 'truck' = 'none';
  pos = new THREE.Vector3();
  yaw = 0;
  vel = new THREE.Vector3();
  cy = 0;
  cp = 0.12;
  dist = 2.6;
  crouch = false;
  canRun = true;
  canCrouch = true;
  canLight = false;
  light = false;
  slow = 1;
  hidden: { p: THREE.Vector3; yaw: number; low?: boolean } | null = null;
  frozen = false;
  stamina = 1;
  noise = 0;
  side = 1;
  curD = 2.6;
  aiming = 0;
  camLock: THREE.Vector3 | null = null;
  onLight: ((on: boolean) => void) | null = null;
  onStep: ((run: number, p: THREE.Vector3) => void) | null = null;
  maxV = 99;
  lead: { p: THREE.Vector3; r: number } | null = null;
  pathLock: { pts: THREE.Vector3[]; w: number } | null = null;
  ph = 0;
  zoom = 1;
  autoV = 0;
  lookTgt: THREE.Vector3 | null = null;
  blockU: ((p: THREE.Vector3) => void) | null = null;
  hum = 0;
  lookOnly = false;
  private near = 1;
  /** 1 = the level's own camera distance; eases towards a zone's */
  private zd = 1;
  private snd: { k: string; l: Loop; at: number } | null = null;
  private load = 0;
  is(a: Actor) {
    this.release();
    this.a = a;
    this.mode = 'foot';
    this.pos = a.root.position;
    this.yaw = a.yaw;
    this.cy = a.yaw;
    this.cp = 0.1;
    this.vel.set(0, 0, 0);
    this.crouch = false;
    this.hidden = null;
    this.light = false;
    a.path = [];
    a.follow = null;
    a.lookAt(null);
    a.faceT = null;
    a.stepSnd = (r, p) => this.onStep?.(r, p);
    this.slow = 1;
    this.frozen = false;
    this.lookOnly = false;
    this.aiming = 0;
    this.dist = E.world?.env.interior ? 1.95 : 2.65;
    this.curD = this.dist;
    this.zoom = 1;
    this.zd = 1;
    this.maxV = 99;
    this.pathLock = null;
    return this;
  }
  isDog(g: Dog) {
    this.release();
    this.dog = g;
    this.mode = 'dog';
    this.pos = g.pos;
    this.yaw = this.cy = g.yaw;
    this.cp = 0.16;
    this.dist = 1.55;
    this.frozen = false;
    this.slow = 1;
    return this;
  }
  /** what you are riding: an engine that works up through three gears, or the tick of a coasting bike */
  private motor(dt: number) {
    const k = this.mode === 'truck' ? 'engine' : this.mode === 'bike' ? 'freewheel' : '';
    if (this.snd && this.snd.k !== k) this.hushMotor();
    if (!k || !A.c) return;
    const S = (this.snd ??= { k, l: A.loop(k, { v: 0 }), at: 0 });
    const push = !this.frozen && E.input.my > 0 ? 1 : 0;
    this.load = damp(this.load, push, 5, dt);
    if ((S.at -= dt) > 0) return;
    S.at = 0.08;
    if (k === 'engine') {
      const v = Math.abs(this.truck!.v),
        g = Math.min(2, Math.floor(v / 4.5)),
        f = v / 4.5 - g;
      S.l.rate(0.8 + 0.6 * f + 0.12 * g + 0.08 * this.load);
      S.l.vol(0.075 + 0.085 * this.load + 0.05 * clamp(v / 13), 0.12);
    } else {
      const v = Math.abs(this.bike!.v);
      S.l.rate(0.45 + v / 7);
      S.l.vol(0.75 * smooth(0.8, 6, v) * (1 - 0.6 * this.load), 0.12);
    }
  }
  private hushMotor() {
    this.snd?.l.stop(0.35);
    this.snd = null;
  }
  release() {
    this.hushMotor();
    const a = this.a;
    if (a) {
      a.an.crouch = 0;
      a.speed = 0;
      a.an.speed = 0;
    }
    this.a = null;
    this.dog = null;
    if (this.bike) this.bike.v = 0;
    this.bike = null;
    this.truck = null;
    this.mode = 'none';
    this.hidden = null;
    E.pool && (E.pool.torchOn = 0);
  }
  ride(b: Bike) {
    if (!this.a) return;
    this.bike = b;
    b.mount(this.a);
    this.mode = 'bike';
    this.pos = b.g.position;
    this.yaw = this.cy = b.yaw;
    this.dist = 3.6;
    this.cp = 0.14;
    return this;
  }
  drive(t: Truck) {
    this.truck = t;
    this.mode = 'truck';
    this.pos = t.root.position;
    this.cy = this.yaw = t.yaw;
    this.dist = 7.4;
    this.cp = 0.16;
    return this;
  }
  unride() {
    const b = this.bike;
    if (!b) return;
    const a = b.dismount()!;
    this.bike = null;
    this.mode = 'foot';
    this.pos = a.root.position;
    const s = new THREE.Vector3(0.45, 0, -0.1).applyAxisAngle(new THREE.Vector3(0, 1, 0), b.yaw).add(b.g.position);
    a.put(s.x, E.world!.phys.ground(s.x, s.z, s.y + 0.4), s.z, b.yaw);
    this.yaw = b.yaw;
    this.dist = 2.65;
    b.v = 0;
    return b;
  }
  focus() {
    return this.mode === 'none' ? E.cam.position : this.pos;
  }
  hide(h: { p: THREE.Vector3; yaw: number; low?: boolean } | null) {
    if (!this.a) return;
    if (h) {
      this.hidden = h;
      this.a.put(h.p.x, E.world!.phys.ground(h.p.x, h.p.z, h.p.y + 0.4), h.p.z, h.yaw);
      this.pos = this.a.root.position;
      this.yaw = h.yaw;
      this.crouch = true;
      this.vel.set(0, 0, 0);
      if (this.light) this.toggle(false);
    } else {
      this.hidden = null;
      this.crouch = false;
    }
  }
  toggle(on = !this.light) {
    this.light = on;
    this.onLight?.(on);
    if (this.a) {
      if (on) this.a.hold('torch', 'R', 'torch');
      else if (this.a.an.carry === 'torch') {
        this.a.drop('R');
        this.a.an.carry = '';
      }
    }
  }
  update(dt: number) {
    const i = E.input,
      w = E.world!;
    if (this.mode === 'none') return;
    const fz = this.frozen || E.cine;
    if (!fz || this.mode === 'bike' || (this.lookOnly && !E.cine)) {
      this.cy -= i.lx;
      this.cp = clamp(this.cp + i.ly, -0.62, 1.05);
    }
    this.motor(dt);
    if (this.mode === 'bike') return this.upBike(dt, fz);
    if (this.mode === 'truck') return (this.truck!.drive(dt, fz ? 0 : i.my, fz ? 0 : i.mx, w), this.follow(dt, this.truck!.yaw, 1.5));
    if (this.mode === 'dog') return this.upDog(dt, fz);
    const a = this.a!;
    if (a.parentAct) {
      a.update(dt, true);
      return;
    }
    if (E.cine) {
      a.root.visible = true;
      this.vel.set(0, 0, 0);
      a.an.aim = 0;
      a.an.crouch = damp(a.an.crouch, this.crouch ? 1 : 0, 9, dt);
      a.update(dt);
      this.yaw = a.yaw;
      if (Math.abs(wrapA(this.cy - a.yaw)) > 0.02) this.cy = a.yaw;
      this.noise = 0;
      return;
    }
    const deep = w.env.deep;
    if (i.hit.has('crouch') && this.canCrouch && !fz && !this.hidden) this.crouch = !this.crouch;
    if (i.hit.has('light') && this.canLight && !fz && !this.hidden) this.toggle();
    let mx = fz || this.hidden ? 0 : i.mx,
      my = fz || this.hidden ? 0 : i.my;
    if (this.autoV && !fz) {
      my = 1;
      mx *= 0.4;
    }
    const m = Math.hypot(mx, my);
    const run = i.down.has('run') && this.canRun && m > 0.3 && this.stamina > 0 ? 1 : 0;
    if (run && this.crouch) this.crouch = false;
    const kid = a.look.h < 1.56;
    let sp = this.crouch ? 1.15 : lerp(kid ? 2.35 : 2.2, kid ? 4.3 : 4.5, run);
    sp *= (deep ? 0.86 : 1) * this.slow;
    sp = Math.min(sp, this.maxV) * m;
    if (this.aiming > 0.3) sp *= 0.55;
    const ang = this.cy + Math.atan2(-mx, my);
    d.set(Math.sin(ang), 0, Math.cos(ang)).multiplyScalar(m > 0.05 ? sp : 0);
    const ac = deep ? 4.5 : 9;
    this.vel.x = damp(this.vel.x, d.x, ac, dt);
    this.vel.z = damp(this.vel.z, d.z, ac, dt);
    const hv = Math.hypot(this.vel.x, this.vel.z);
    const y0 = this.yaw;
    if (m > 0.05) this.yaw = dampA(this.yaw, this.aiming > 0.3 ? this.cy : ang, 11, dt);
    else if (this.aiming > 0.3) this.yaw = dampA(this.yaw, this.cy, 10, dt);
    const p = this.pos,
      px = p.x,
      pz = p.z;
    const st = Math.max(1, Math.ceil((hv * dt) / 0.12));
    for (let k = 0; k < st; k++) {
      p.x += (this.vel.x * dt) / st;
      p.z += (this.vel.z * dt) / st;
      w.phys.resolve(p, a.r, this.crouch ? 0.9 : a.look.h * 0.95);
    }
    if (this.lead) {
      const q = this.lead,
        L = Math.hypot(p.x - q.p.x, p.z - q.p.z);
      if (L > q.r) {
        p.x = q.p.x + ((p.x - q.p.x) * q.r) / L;
        p.z = q.p.z + ((p.z - q.p.z) * q.r) / L;
      }
    }
    this.blockU?.(p);
    const g = w.phys.ground(p.x, p.z, p.y);
    if (g - p.y > 0.5) {
      p.x = px;
      p.z = pz;
    } else if (p.y - g > 2.2 && !w.noAuto) {
      p.x = px;
      p.z = pz;
      this.vel.set(0, 0, 0);
    } else p.y = damp(p.y, g, g > p.y ? 18 : 12, dt);
    const rv = Math.hypot(p.x - px, p.z - pz) / Math.max(dt, 1e-4);
    a.speed = damp(a.speed, Math.min(rv, hv + 0.2), 14, dt);
    a.yaw = this.yaw;
    a.root.rotation.y = this.yaw;
    a.an.speed = a.speed < 0.05 ? 0 : a.speed;
    a.an.crouch = damp(a.an.crouch, this.crouch ? 1 : 0, 9, dt);
    a.an.yawRate = wrapA(this.yaw - y0) / Math.max(dt, 1e-3);
    a.an.aim = this.aiming;
    a.an.aim += a.an.carry === 'torch' ? clamp(-this.cp * 0.7, -0.2, 0.4) : 0;
    this.noise = a.speed < 0.3 ? 0 : this.crouch ? 0.12 : a.speed > 3.2 ? 1 : 0.42;
    if (this.stamina < 1) this.stamina = Math.min(1, this.stamina + dt * 0.2);
    if (!a.lookTgt) {
      if (this.lookTgt) a.an.lookW = this.lookTgt;
      else {
        v.set(Math.sin(this.cy), -Math.sin(this.cp) * 0.6, Math.cos(this.cy)).multiplyScalar(6);
        a.an.lookW = v.add(p).setY(v.y + a.look.h * 0.95);
        a.an.lookK = 0.6;
      }
    }
    const lt = a.an.lookW;
    a.an.deep = deep ? 1 : 0;
    if (a.lookTgt) a.an.lookW = a.lookTgt instanceof Actor ? a.lookTgt.headPos(new THREE.Vector3()) : (a.lookTgt as any);
    else a.an.lookW = lt;
    a.an.update(dt, a.root);
    const T = E.pool;
    if (this.light && !this.hidden) {
      v.copy(T.torch.target.position).sub(T.torch.position).normalize();
      const hit = w.phys.ray(T.torch.position, v, 7, true);
      this.near = damp(this.near, clamp(hit / 5.5, 0.09, 1), 7, dt);
    }
    T.torchOn = this.light && !this.hidden && !(E.cine && this.a?.an.carry !== 'torch') ? 115 * this.near : 0;
    if (this.light || T.torch.intensity > 0.5) {
      const h = a.held.R;
      if (h) {
        h.updateWorldMatrix(true, false);
        T.torch.position.setFromMatrixPosition(h.matrixWorld);
      } else T.torch.position.set(p.x, p.y + 1, p.z);
      d.set(Math.sin(this.cy) * Math.cos(this.cp * 0.8), -Math.sin(this.cp * 0.8) - 0.02, Math.cos(this.cy) * Math.cos(this.cp * 0.8));
      if (E.cine) d.set(Math.sin(this.yaw), -0.1, Math.cos(this.yaw));
      T.torch.position.addScaledVector(d, 0.12);
      T.torch.target.position.lerp(v.copy(T.torch.position).addScaledVector(d, 8), 1 - Math.exp(-14 * dt));
    }
  }
  private upDog(dt: number, fz: boolean) {
    const g = this.dog!,
      i = E.input,
      w = E.world!;
    const mx = fz ? 0 : i.mx,
      my = fz ? 0 : i.my,
      m = Math.hypot(mx, my),
      run = i.down.has('run');
    const ang = this.cy + Math.atan2(-mx, my),
      sp = m * (run ? 5.2 : 2.6);
    g.speed = damp(g.speed, sp, 7, dt);
    if (m > 0.05) this.yaw = dampA(this.yaw, ang, 9, dt);
    const p = this.pos;
    p.x += Math.sin(this.yaw) * g.speed * dt;
    p.z += Math.cos(this.yaw) * g.speed * dt;
    w.phys.resolve(p, 0.17, 0.4, 0.3);
    this.blockU?.(p);
    p.y = damp(p.y, w.phys.ground(p.x, p.z, p.y + 0.15), 16, dt);
    g.yaw = this.yaw;
    g.update(dt, true);
  }
  private upBike(dt: number, fz: boolean) {
    const b = this.bike!,
      i = E.input,
      w = E.world!;
    const my = fz ? 0 : this.autoV ? Math.max(0.55, i.my) : i.my,
      mx = fz ? 0 : i.mx;
    const top = Math.min(this.maxV, i.down.has('run') ? 8.4 : 5.6);
    b.v = damp(b.v, my > 0 ? my * top : my < 0 ? (b.v > 0.3 ? 0 : -1.2) : b.v * (fz ? 0.2 : 0.86), my > 0 ? 1.25 : my < 0 ? 3.2 : 1.1, dt);
    const st = clamp(-mx, -1, 1);
    b.steer = damp(b.steer, st * lerp(0.62, 0.2, smooth(0, 7, b.v)), 7, dt);
    const dy = (b.v * Math.tan(b.steer)) / 0.9;
    b.yaw += dy * dt;
    b.lean = damp(b.lean, clamp(-dy * b.v * 0.055, -0.42, 0.42), 6, dt);
    const p = b.g.position,
      px = p.x,
      pz = p.z;
    const n = Math.max(1, Math.ceil((Math.abs(b.v) * dt) / 0.15));
    let hit = false;
    for (let k = 0; k < n; k++) {
      p.x += (Math.sin(b.yaw) * b.v * dt) / n;
      p.z += (Math.cos(b.yaw) * b.v * dt) / n;
      if (w.phys.resolve(p, 0.36, 1.2)) hit = true;
    }
    if (hit) {
      const rv = Math.hypot(p.x - px, p.z - pz) / Math.max(dt, 1e-4);
      if (rv < Math.abs(b.v) * 0.7) b.v = damp(b.v, Math.sign(b.v) * rv, 9, dt);
    }
    this.blockU?.(p);
    const g = w.phys.ground(p.x, p.z, p.y + 0.1),
      gf = w.phys.ground(p.x + Math.sin(b.yaw) * 0.5, p.z + Math.cos(b.yaw) * 0.5, p.y + 0.3);
    p.y = damp(p.y, g, 14, dt);
    b.g.rotation.order = 'YXZ';
    b.g.rotation.x = damp(b.g.rotation.x, clamp(-Math.atan2(gf - g, 0.5), -0.4, 0.4), 8, dt);
    b.sync(dt);
    this.yaw = b.yaw;
    const a = this.a!;
    v.set(Math.sin(this.cy), -this.cp * 0.4, Math.cos(this.cy))
      .multiplyScalar(8)
      .add(p);
    a.an.lookW = v.setY(p.y + 1.2);
    a.an.lookK = 0.7;
    if (a.lookTgt) a.an.lookW = a.lookTgt instanceof Actor ? a.lookTgt.headPos(new THREE.Vector3()) : (a.lookTgt as any);
    a.an.update(dt, a.root);
    this.follow(dt, b.yaw, 1.1);
  }
  private follow(dt: number, yaw: number, k: number) {
    if (E.input.lookIdle > 0.7) {
      this.cy = dampA(this.cy, yaw, k * 2.2, dt);
      this.cp = damp(this.cp, this.mode === 'truck' ? 0.2 : 0.15, 1.4, dt);
    }
  }
  camera(dt: number, c: THREE.PerspectiveCamera) {
    const w = E.world;
    if (!w || this.mode === 'none') return;
    const i = E.input,
      ft = this.mode === 'foot',
      p = this.pos,
      a = this.a;
    const h =
      this.mode === 'dog'
        ? 0.32
        : this.mode === 'truck'
          ? 1.9
          : this.mode === 'bike'
            ? 1.2
            : a!.look.h * (this.hidden ? 0.55 : lerp(0.9, 0.62, a!.an.crouch));
    if (ft && i.lookIdle > 1.6 && !i.locked && a!.speed > 0.8 && i.mx * i.mx < 0.7) this.cy = dampA(this.cy, this.yaw, 1.1, dt);
    if (this.mode === 'dog' && i.lookIdle > 1.2 && this.dog!.speed > 0.5) this.cy = dampA(this.cy, this.yaw, 1.3, dt);
    if (this.camLock) {
      const y = Math.atan2(this.camLock.x - p.x, this.camLock.z - p.z);
      this.cy = dampA(this.cy, y, 2.4, dt);
    }
    const cy = Math.cos(this.cp),
      dir = d.set(-Math.sin(this.cy) * cy, Math.sin(this.cp), -Math.cos(this.cy) * cy);
    const inn = w.here ? w.here.interior : w.env.interior;
    this.zd = damp(this.zd, ft && w.here ? (inn ? Math.min(1, 1.95 / this.dist) : Math.max(1, 2.65 / this.dist)) : 1, 3.2, dt);
    const run = a && ft ? smooth(3, 4.4, a.speed) : 0;
    let D = this.dist * this.zd * (w.camDist || 1) * this.zoom * lerp(1, 0.62, this.aiming) * (1 + run * 0.12);
    if (this.hidden) D *= 0.75;
    const sx = ft ? lerp(inn ? 0.3 : 0.38, 0.46, this.aiming) * this.side : 0;
    piv.set(p.x, p.y + h, p.z);
    const rx = -Math.cos(this.cy),
      rz = Math.sin(this.cy);
    if (sx) {
      v.set(rx, 0, rz);
      const f = w.phys.ray(piv, v, Math.abs(sx) + 0.18, true);
      const s = Math.min(Math.abs(sx), Math.max(0, f - 0.18));
      piv.x += rx * s;
      piv.z += rz * s;
    }
    const f = w.phys.ray(piv, dir, D + 0.2, true) - 0.2;
    const T = clamp(f, 0.28, D);
    this.curD = T < this.curD ? damp(this.curD, T, 26, dt) : damp(this.curD, T, 3.4, dt);
    c.position.copy(piv).addScaledVector(dir, this.curD);
    if (ft) {
      c.position.y += smooth(1.5, 0.6, this.curD) * 0.36 * (1 - this.aiming * 0.7);
      a!.root.visible = this.curD > (this.aiming > 0.4 ? 0.34 : 0.6);
    }
    const gy = w.phys.height(c.position.x, c.position.z) + 0.14;
    if (c.position.y < gy && !inn) c.position.y = gy;
    v.copy(piv).addScaledVector(dir, -4);
    E.aim.copy(v);
    c.up.set(0, 1, 0);
    c.lookAt(v);
    const t = E.t;
    c.rotateZ(0.0016 * Math.sin(t * 0.7));
    if (ft && a!.speed > 0.4) {
      this.ph += a!.speed * dt * 2.2;
      c.position.y += 0.006 * a!.speed * 0.4 * Math.sin(this.ph * 2);
    }
    const asp = c.aspect < 1 ? 1.3 : 1;
    const tf =
      (this.mode === 'bike'
        ? 52 + this.bike!.v * 1.6
        : this.mode === 'truck'
          ? 50 + Math.abs(this.truck!.v) * 0.7
          : this.mode === 'dog'
            ? 58 + this.dog!.speed * 1.5
            : inn
              ? 58
              : 51 + run * 5) -
      this.aiming * 9 +
      E.fovAdd;
    c.fov = damp(c.fov, tf * asp, 5, dt);
    E.post.p.focus = 6;
  }
}
