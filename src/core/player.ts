import * as THREE from 'three';
import { Actor, Bike } from '../actors/actor';
import type { Dog } from '../actors/creatures';
import type { Truck } from '../actors/truck';
import { E, settings } from './engine';
import { A, type Loop } from './audio';
import { clamp, damp, dampA, lerp, smooth, wrapA, PI } from './util';
const v = new THREE.Vector3(),
  d = new THREE.Vector3(),
  piv = new THREE.Vector3(),
  try_ = new THREE.Vector3(),
  whisk = new THREE.Vector3(),
  still_ = new THREE.PerspectiveCamera();
/** ground that swallows a bicycle's speed */
const SOFT = /grass|leaves|gravel|sand|silt|mud/;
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
  /** outdoors, with nobody after you: people do not stroll 100 metres of street, they jog. The director says when */
  jog = false;
  /** what happens to the wheels, of a bike or of the truck: 'bump' 'fall' 'skid' 'unskid' 'kerb' 'jump' 'land', and how hard, 0 to 1. src/play/bike.ts makes it heard */
  onWheels: ((what: string, k: number) => void) | null = null;
  /** somebody sits on the handlebars: 1 */
  heavy = 0;
  /** the way the road goes from here, for a bike that is left to itself */
  guide: ((p: THREE.Vector3) => number | null) | null = null;
  /** the back wheel is locked */
  skid = 0;
  /** until the feet are on the pedals again after a fall */
  stun = 0;
  /** how long both wheels have been off the ground */
  air = 0;
  private wob = 0;
  private bumpT = 0;
  private slip = 0;
  private vy = 0;
  private gy = 0;
  private fallS = 1;
  /** metres walked and radians looked round by hand, ever. What a lesson waits for */
  walked = 0;
  turned = 0;
  /** somebody sits and looks: the camera stands here, breathes a little, and only turns its head */
  rest: { p: THREE.Vector3; look: THREE.Vector3; fov?: number } | null = null;
  private restK = 0;
  private restWas: { p: THREE.Vector3; look: THREE.Vector3; fov?: number } | null = null;
  private restY = 0;
  private restP = 0;
  /** a turn that has been made and is not seen yet: the body follows the yaw */
  private lag = 0;
  /** pushing and getting nowhere, and how far the shoulder is turned because of that */
  private push = 0;
  private slim = 0;
  /** the camera's own idea of how high you stand: steps do not shake it */
  private py = NaN;
  private wide = 0;
  /** the last picture of a cut, and how much of it is still there */
  private cutPic: { p: THREE.Vector3; q: THREE.Quaternion; f: number; k: number } | null = null;
  private wasCut = false;
  private pic: { p: THREE.Vector3; q: THREE.Quaternion; f: number } | null = null;
  private near = 1;
  /** how much the view is following the walker right now */
  private swing = 0;
  /** how far the view leans over the shoulder of somebody who sits at a table */
  private lean = 0;
  /** 1 = the level's own camera distance; eases towards a zone's */
  private zd = 1;
  private snd: { k: string; l: Loop; at: number } | null = null;
  private load = 0;
  /** whatever a scene has asked of the player is over with it: nobody walks slowly, stands still or is led in the next one */
  fresh() {
    this.frozen = this.lookOnly = false;
    this.slow = this.zoom = 1;
    this.maxV = 99;
    this.autoV = this.aiming = this.heavy = 0;
    this.camLock = this.rest = null;
    this.lead = this.pathLock = this.blockU = this.guide = this.onLight = null;
  }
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
    this.lag = this.push = this.slim = 0;
    this.py = NaN;
    this.rest = this.restWas = null;
    this.restK = this.swing = this.lean = 0;
    return this;
  }
  /** turn by so much at once, without the body jumping round */
  twist(d: number) {
    this.yaw += d;
    this.lag = wrapA(this.lag - d);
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
  private upTruck(dt: number, fz: boolean) {
    const T = this.truck!,
      i = E.input,
      v = Math.abs(T.v);
    T.drive(dt, fz ? 0 : i.my, fz ? 0 : i.mx, E.world!);
    this.bumpT = Math.max(0, this.bumpT - dt);
    /* no brake takes that much at once: it was a post, or a curb, or somebody's wagon */
    if (v > 1.2 && v - Math.abs(T.v) > 9.5 * dt + 0.05 * v && !this.bumpT) {
      this.bumpT = 0.6;
      this.onWheels?.('bump', clamp(v / 10));
    }
    this.follow(dt, T.yaw, 1.5);
  }
  /** how far to the side of the head the view goes past it */
  private shoulder(inn: boolean) {
    return lerp(inn ? 0.3 : 0.38, 0.46, Math.max(this.aiming, this.lean)) * this.side;
  }
  /** from a chair: have this in the middle of the picture, and yourself on the left of it */
  over(t: THREE.Vector3) {
    const p = this.pos,
      l = Math.max(0.8, Math.hypot(t.x - p.x, t.z - p.z));
    this.cy = Math.atan2(t.x - p.x, t.z - p.z) + Math.asin((0.46 * this.side * Math.min(1, E.cam.aspect * 1.1)) / l);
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
    this.heavy = this.autoV = 0;
    this.guide = null;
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
    this.gy = b.g.position.y;
    this.vy = this.air = this.skid = this.slip = this.stun = this.wob = 0;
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
    /* on whichever side there is room */
    const ph = E.world!.phys,
      at = (x: number) => new THREE.Vector3(x, 0, -0.1).applyAxisAngle(new THREE.Vector3(0, 1, 0), b.yaw).add(b.g.position),
      l = at(0.5),
      r = at(-0.5),
      s = ph.resolve(l.clone(), a.r, 1.2) && !ph.resolve(r.clone(), a.r, 1.2) ? r : l;
    ph.resolve(s, a.r, 1.2);
    a.put(s.x, ph.ground(s.x, s.z, s.y + 0.4), s.z, b.yaw);
    this.heavy = this.autoV = this.skid = this.stun = 0;
    this.guide = null;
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
    /* arrows turn the head whenever they are not needed for anything else. If the legs are not free, all the keys do */
    i.arrows = this.lookOnly && !E.cine ? 'all' : !fz && (this.mode === 'foot' || this.mode === 'dog') ? 'turn' : 'steer';
    if (!fz || this.mode === 'bike' || (this.lookOnly && !E.cine)) {
      this.cy -= i.lx;
      this.cp = clamp(this.cp + i.ly, -0.62, 1.05);
      this.turned += Math.abs(i.lx) + Math.abs(i.ly);
    }
    if (E.cine && E.shot) this.wasCut = true;
    this.motor(dt);
    if (this.mode === 'bike') return this.upBike(dt, fz);
    if (this.mode === 'truck') return this.upTruck(dt, fz);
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
    const kid = a.look.h < 1.56,
      easy = this.jog && this.slow === 1 ? 3.4 : kid ? 2.35 : 2.2;
    let sp = this.crouch ? 1.15 : lerp(easy, kid ? 4.3 : 4.5, run);
    sp *= (deep ? 0.86 : 1) * this.slow;
    sp = Math.min(sp, this.maxV) * m;
    if (this.aiming > 0.3) sp *= 0.55;
    const ang = this.cy + Math.atan2(-mx, my);
    d.set(Math.sin(ang), 0, Math.cos(ang)).multiplyScalar(m > 0.05 ? sp : 0);
    /* people stop sooner than they get going */
    const ac = deep ? 4.5 : m > 0.05 ? 9 : 14;
    this.vel.x = damp(this.vel.x, d.x, ac, dt);
    this.vel.z = damp(this.vel.z, d.z, ac, dt);
    const hv = Math.hypot(this.vel.x, this.vel.z);
    const y0 = this.yaw;
    if (m > 0.05) this.yaw = dampA(this.yaw, this.aiming > 0.3 ? this.cy : ang, 11, dt);
    else if (this.aiming > 0.3) this.yaw = dampA(this.yaw, this.cy, 10, dt);
    const p = this.pos,
      px = p.x,
      pz = p.z;
    const st = Math.max(1, Math.ceil((hv * dt) / 0.12)),
      tall = this.crouch ? 0.9 : a.look.h * 0.95,
      low = lerp(a.r, 0.15, this.slim);
    for (let k = 0; k < st; k++) {
      p.x += (this.vel.x * dt) / st;
      p.z += (this.vel.z * dt) / st;
      w.phys.resolve(p, a.r, tall, undefined, low);
    }
    this.squeeze(dt, m, hv, Math.hypot(p.x - px, p.z - pz) / Math.max(dt, 1e-4), ang, tall);
    if (this.lead) {
      const q = this.lead,
        L = Math.hypot(p.x - q.p.x, p.z - q.p.z);
      if (L > q.r) {
        p.x = q.p.x + ((p.x - q.p.x) * q.r) / L;
        p.z = q.p.z + ((p.z - q.p.z) * q.r) / L;
      }
    }
    this.blockU?.(p);
    if (this.edge(px, pz)) this.vel.multiplyScalar(0.8);
    const g = w.phys.ground(p.x, p.z, p.y);
    if (g - p.y > 0.5) {
      p.x = px;
      p.z = pz;
    } else p.y = damp(p.y, g, g > p.y ? 18 : 12, dt);
    const rv = Math.hypot(p.x - px, p.z - pz) / Math.max(dt, 1e-4);
    if (rv < 9) this.walked += rv * dt;
    a.speed = damp(a.speed, Math.min(rv, hv + 0.2), 14, dt);
    a.yaw = this.yaw;
    this.lag = damp(this.lag, 0, 12, dt);
    a.root.rotation.y = this.yaw + this.lag;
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
  /** nobody walks off anything higher than they are: along the edge, or not at all. Where they were a moment ago is px, pz */
  private edge(px: number, pz: number) {
    const p = this.pos,
      w = E.world!,
      deep = (x: number, z: number) => p.y - w.phys.ground(x, z, p.y + 0.15) > 1.3;
    if (w.noAuto || !deep(p.x, p.z)) return false;
    if (!deep(p.x, pz)) p.z = pz;
    else if (!deep(px, p.z)) p.x = px;
    else {
      p.x = px;
      p.z = pz;
    }
    return true;
  }
  /** getting past a chair, and round the edge of a door that was missed by a hand's breadth: when you push and get nowhere, and there is a way */
  private squeeze(dt: number, m: number, want: number, got: number, ang: number, tall: number) {
    const ph = E.world!.phys,
      r = this.a!.r,
      p = this.pos,
      fx = Math.sin(ang),
      fz = Math.cos(ang),
      free = (x: number, z: number, low: number) => {
        try_.set(x, p.y, z);
        ph.resolve(try_, r, tall, undefined, low);
        return Math.hypot(try_.x - x, try_.z - z) < 0.015;
      },
      /* all of the way: a banister is thin, and there is nothing to squeeze through on the other side of it */
      way = (o: number) => {
        for (const k of [0, 0.15, 0.32, 0.5]) if (!free(p.x + fz * o + fx * k, p.z - fx * o + fz * k, 0.15)) return false;
        return true;
      };
    this.push = m > 0.4 && want > 0.4 && got < want * 0.4 ? this.push + dt : Math.max(0, this.push - dt * 2);
    if (this.push > 0.1)
      for (const o of [0, 0.2, -0.2, 0.36, -0.36])
        if (way(o)) {
          this.slim = Math.min(1, this.slim + dt * 5);
          this.vel.x += Math.sign(o) * fz * dt * 14;
          this.vel.z -= Math.sign(o) * fx * dt * 14;
          return;
        }
    if (this.slim > 0 && free(p.x, p.z, r)) this.slim = Math.max(0, this.slim - dt * 4);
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
    const p = this.pos,
      px = p.x,
      pz = p.z;
    p.x += Math.sin(this.yaw) * g.speed * dt;
    p.z += Math.cos(this.yaw) * g.speed * dt;
    w.phys.resolve(p, 0.17, 0.4, 0.3);
    this.blockU?.(p);
    if (this.edge(px, pz)) g.speed *= 0.8;
    p.y = damp(p.y, w.phys.ground(p.x, p.z, p.y + 0.15), 16, dt);
    g.yaw = this.yaw;
    g.update(dt, true);
  }
  private upBike(dt: number, fz: boolean) {
    const b = this.bike!,
      i = E.input,
      w = E.world!,
      p = b.g.position,
      sp = Math.abs(b.v);
    this.stun = Math.max(0, this.stun - dt);
    this.wob = Math.max(0, this.wob - dt * 1.7);
    this.bumpT = Math.max(0, this.bumpT - dt);
    /* it can pedal by itself (autoV), in a cut as well, and find the road by itself (guide) for as long as nobody steers */
    const out = this.frozen || this.stun > 0,
      hand = !out && !fz,
      /* whoever pulls the brake means it */
      my = out ? 0 : this.autoV && !(hand && i.my < -0.2) ? Math.max(this.autoV, hand ? i.my : 0) : hand ? i.my : 0,
      road = out ? null : this.guide?.(p),
      mx = hand && Math.abs(i.mx) > 0.1 ? i.mx : road != null ? clamp(-wrapA(road - b.yaw) * 1.7, -0.7, 0.7) : 0,
      soft = SOFT.test(w.foot(p));
    const top = Math.min(this.maxV, (i.down.has('run') ? 8.4 : 5.6) * (soft ? 0.8 : 1) * (1 - 0.12 * this.heavy));
    /* pedalling backwards is the brake. From some speed on the back wheel locks, and where the bike looks is no longer where it goes */
    const back = my < -0.3 && b.v > 0.3;
    if (!this.air) {
      if (back && !this.skid && b.v > 4.8) {
        this.skid = 1;
        this.onWheels?.('skid', clamp(b.v / 8.4));
      } else if (this.skid && (!back || b.v < 0.9)) {
        this.skid = 0;
        this.onWheels?.('unskid', 0);
      }
      if (back) b.v = Math.max(0, b.v - (this.skid ? 5.2 : 6.5) * dt);
      else
        b.v = damp(
          b.v,
          /* both brakes on: nobody goes anywhere now */
          !this.maxV ? 0 : my > 0 ? my * top : my < 0 ? -1.2 : b.v * (hand ? 0.86 : 0.2),
          !this.maxV ? 3 : my > 0 ? (b.v > top + 0.2 ? 0.7 : 1.25 * (1 - 0.25 * this.heavy)) : 1.1,
          dt,
        );
    }
    const st = clamp(-mx, -1, 1);
    b.steer = damp(b.steer, st * lerp(0.62, 0.2, smooth(0, 7, b.v)) * (1 - 0.3 * this.heavy), 7, dt);
    let dy = this.air ? 0 : (b.v * Math.tan(b.steer)) / 0.9;
    this.slip = damp(this.slip, this.skid * st * 0.9, this.skid ? 4 : 7, dt);
    if (this.skid) dy = st * 1.75;
    b.yaw += dy * dt;
    const t = E.t,
      shaky = this.wob * 0.15 * Math.sin(t * 15);
    /* down on one side, a moment to swear, and up again */
    const down = this.stun > 0 ? smooth(1.75, 1.45, this.stun) * smooth(0, 0.55, this.stun) * 1.05 * this.fallS : 0;
    b.lean = damp(b.lean, down || clamp(-dy * b.v * 0.055, -0.42, 0.42) + shaky + (sp < 0.2 && !my ? 0.09 : 0), down ? 9 : 6, dt);
    const px = p.x,
      pz = p.z,
      go = b.yaw - this.slip;
    const n = Math.max(1, Math.ceil((sp * dt) / 0.15));
    let hit = false;
    for (let k = 0; k < n; k++) {
      p.x += (Math.sin(go) * b.v * dt) / n;
      p.z += (Math.cos(go) * b.v * dt) / n;
      if (w.phys.resolve(p, 0.36, 1.2)) hit = true;
    }
    const rv = Math.hypot(p.x - px, p.z - pz) / Math.max(dt, 1e-4);
    if (hit && sp > 0.3) {
      const lost = 1 - rv / sp;
      if (sp > 4.4 && lost > 0.5 && !out) {
        /* straight into it */
        this.stun = 1.9;
        this.fallS = b.steer < 0 ? -1 : 1;
        this.skid = this.slip = 0;
        this.onWheels?.('fall', clamp(sp / 8.4));
        b.v = -0.7;
      } else if (sp > 2.2 && lost > 0.06 && !this.bumpT) {
        this.bumpT = 0.5;
        this.wob = 1;
        this.onWheels?.('bump', clamp(sp / 8.4));
        b.v = Math.sign(b.v) * Math.max(0, Math.min(rv, sp * 0.7));
      } else if (lost > 0.3) b.v = damp(b.v, Math.sign(b.v) * rv, 9, dt);
    }
    this.blockU?.(p);
    if (!this.air && this.edge(px, pz)) {
      if (!this.bumpT) {
        this.bumpT = 0.5;
        this.wob = 1;
        this.onWheels?.('bump', clamp(sp / 8.4));
      }
      b.v *= 0.5;
    }
    const g = w.phys.ground(p.x, p.z, p.y + 0.1),
      gf = w.phys.ground(p.x + Math.sin(b.yaw) * 0.5, p.z + Math.cos(b.yaw) * 0.5, p.y + 0.3);
    if (this.air) {
      this.air += dt;
      this.vy -= 9.8 * dt;
      p.y += this.vy * dt;
      if (p.y <= g) {
        p.y = g;
        this.air = 0;
        this.wob = Math.max(this.wob, clamp(-this.vy / 6));
        this.onWheels?.('land', clamp(-this.vy / 6));
      }
    } else {
      const up = (g - this.gy) / Math.max(dt, 1e-4);
      if (p.y - g > 0.12 && this.vy > 0.7) {
        this.air = dt;
        this.vy = Math.min(this.vy, 4.2);
        this.onWheels?.('jump', clamp(this.vy / 4.2));
      } else {
        if (Math.abs(g - this.gy) > 0.05 && Math.abs(up) > 3 && sp > 1.5) this.onWheels?.('kerb', clamp(sp / 8.4));
        else if (Math.abs(up) < 6) this.vy = damp(this.vy, up, 20, dt);
        p.y = Math.max(damp(p.y, g, 16, dt), g - 0.07);
      }
    }
    this.gy = g;
    b.g.rotation.order = 'YXZ';
    const pitch = this.air ? clamp(-Math.atan2(this.vy, Math.max(3, sp)) * 0.7, -0.5, 0.4) : clamp(-Math.atan2(gf - g, 0.5), -0.4, 0.4);
    b.g.rotation.x = damp(b.g.rotation.x, pitch, this.air ? 5 : 8, dt);
    const v0 = b.v;
    if (this.skid) b.v = 0; /* the wheels stand still */
    b.sync(dt);
    b.v = v0;
    if (sp > 0.3 && sp < 12) this.walked += sp * dt;
    this.yaw = b.yaw;
    const a = this.a!;
    v.set(Math.sin(this.cy), -this.cp * 0.4, Math.cos(this.cy))
      .multiplyScalar(8)
      .add(p);
    a.an.lookW = v.setY(p.y + 1.2);
    a.an.lookK = 0.7;
    if (a.lookTgt) a.an.lookW = a.lookTgt instanceof Actor ? a.lookTgt.headPos(new THREE.Vector3()) : (a.lookTgt as any);
    a.an.update(dt, a.root);
    this.follow(dt, go, 1.1);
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
    if (this.wasCut) this.pic = { p: c.position.clone(), q: c.quaternion.clone(), f: c.fov };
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
            : a!.an.mode === 'sit'
              ? a!.an.seat + a!.look.h * 0.47
              : a!.look.h * (this.hidden ? 0.55 : lerp(0.9, 0.62, a!.an.crouch));
    /* whoever has no hand free for looking round gets it done for them: walk on, leave the mouse alone, and the view swings round behind you. Not when you
       step aside or walk backwards, or it would never stop turning */
    const steer =
      ft && settings.follow && i.lookIdle > 1.4 && !this.aiming && !this.camLock && a!.speed > 0.8 && i.my > 0.3 ? smooth(1.4, 2.4, i.lookIdle) : 0;
    this.swing = damp(this.swing, steer, 4, dt);
    if (this.swing > 0.01) this.cy = dampA(this.cy, this.yaw, 1.1 * this.swing, dt);
    if (this.mode === 'dog' && i.lookIdle > 1.2 && this.dog!.speed > 0.5) this.cy = dampA(this.cy, this.yaw, 1.3, dt);
    if (this.camLock) {
      const y = Math.atan2(this.camLock.x - p.x, this.camLock.z - p.z);
      this.cy = dampA(this.cy, y, 2.4, dt);
    }
    const cy = Math.cos(this.cp),
      dir = d.set(-Math.sin(this.cy) * cy, Math.sin(this.cp), -Math.cos(this.cy) * cy);
    const inn = w.here ? w.here.interior : w.env.interior;
    this.zd = damp(this.zd, ft && w.here ? (inn ? Math.min(1, 1.95 / this.dist) : Math.max(1, 2.65 / this.dist)) : 1, 3.2, dt);
    const run = a && ft ? smooth(3.6, 4.4, a.speed) : 0;
    let D = this.dist * this.zd * (w.camDist || 1) * this.zoom * lerp(1, 0.62, this.aiming) * (1 + run * 0.12);
    if (this.hidden) D *= 0.75;
    /* at a table it leans in, over the shoulder: the others are what there is to look at */
    this.lean = damp(this.lean, ft && a!.an.mode === 'sit' && !this.rest ? 1 : 0, 5, dt);
    /* a tall and narrow picture has no room beside anybody: nearer to the head, and further back */
    const thin = c.aspect < 1;
    D *= lerp(1, (inn ? 0.8 : 0.6) * (thin ? 1.35 : 1), this.lean);
    const sx = ft ? this.shoulder(inn) * (thin ? lerp(1, c.aspect * 1.1, Math.max(this.aiming, this.lean)) : 1) : 0;
    this.py = Math.abs(this.py - p.y) < 0.9 ? damp(this.py, p.y, this.mode === 'truck' ? 30 : 9, dt) : p.y;
    piv.set(p.x, this.py + h, p.z);
    const rx = -Math.cos(this.cy),
      rz = Math.sin(this.cy);
    if (sx) {
      v.set(rx, 0, rz);
      const f = w.phys.ray(piv, v, Math.abs(sx) + 0.18, true);
      const s = Math.min(Math.abs(sx), Math.max(0, f - 0.18));
      piv.x += rx * s;
      piv.z += rz * s;
    }
    /* one ray says how far back the camera may be, and that is final. Four more beside it see a corner coming, and it eases in before it has to jump */
    const hard = clamp(w.phys.ray(piv, dir, D + 0.2, true) - 0.2, 0.28, D);
    let T = hard;
    for (let k = 0; k < 4; k++) {
      const u = k & 1 ? 1 : -1;
      whisk.set(piv.x + (k < 2 ? rx * u * 0.16 : 0), piv.y + (k < 2 ? 0 : u * 0.12), piv.z + (k < 2 ? rz * u * 0.16 : 0));
      const l = w.phys.ray(whisk, dir, D + 0.15, true);
      /* it starts inside something: the wall beside us, which is no news */
      if (l > 0.05) T = Math.min(T, Math.max(0.28, l - 0.15));
    }
    this.wide = T < this.curD - 0.02 ? 0 : this.wide + dt;
    if (T < this.curD) this.curD = damp(this.curD, T, 13, dt);
    else if (this.wide > 0.2) this.curD = damp(this.curD, T, 3.2, dt);
    this.curD = Math.min(this.curD, hard);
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
    if (ft && a!.speed > 0.4) {
      this.ph += a!.speed * dt * 2.2;
      c.position.y += 0.0012 * Math.min(3, a!.speed) * settings.shake * Math.sin(this.ph * 2);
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
      this.aiming * 9 -
      this.lean * 6 +
      E.fovAdd;
    const o = this.back(c, piv);
    c.fov = damp(o ? o.f : c.fov, tf * asp, 5, dt);
    this.quiet(c, dt);
    if (o) {
      o.k = Math.min(1, o.k + dt / 0.9);
      const k = smooth(0, 1, o.k);
      o.f = c.fov;
      c.position.lerpVectors(o.p, c.position, k);
      c.quaternion.slerpQuaternions(o.q, c.quaternion, k);
      if (o.k >= 1) this.cutPic = null;
    }
    E.post.p.focus = 6;
  }
  /** the wide picture of somebody who has sat down. It comes slowly and goes slowly, and looking round turns the head, not the world */
  private quiet(c: THREE.PerspectiveCamera, dt: number) {
    const i = E.input;
    if (this.rest) {
      if (!this.restWas) this.restY = this.restP = 0;
      this.restWas = this.rest;
    }
    this.restK = clamp(this.restK + (this.rest ? dt / 1.8 : -dt / 1.1));
    const r = this.restWas;
    if (!r) return;
    if (!this.restK) return void (this.restWas = null);
    this.restY = damp(clamp(this.restY - i.lx, -0.6, 0.6), 0, i.lookIdle > 3 ? 0.4 : 0, dt);
    this.restP = damp(clamp(this.restP + i.ly * 0.7, -0.25, 0.3), 0, i.lookIdle > 3 ? 0.4 : 0, dt);
    const k = smooth(0, 1, this.restK),
      t = E.t * settings.sway,
      w = still_;
    w.position.copy(r.p);
    w.position.x += 0.02 * Math.sin(t * 0.31);
    w.position.y += 0.014 * Math.sin(t * 0.47 + 1);
    w.lookAt(r.look);
    w.rotateOnWorldAxis(c.up, this.restY);
    w.rotateX(-this.restP);
    c.position.lerp(w.position, k);
    c.quaternion.slerp(w.quaternion, k);
    c.fov = lerp(c.fov, (r.fov ?? 48) * (c.aspect < 1 ? 1.3 : 1), k);
    if (this.a) this.a.root.visible = true;
  }
  /** a cut hands over: when its last picture is close by, the camera glides from there to its own place instead of jumping. `c` still holds that picture */
  private back(c: THREE.PerspectiveCamera, head: THREE.Vector3) {
    if (E.cine) return (this.cutPic = null);
    if (!this.wasCut) return this.cutPic;
    this.wasCut = false;
    const g = this.pic;
    this.cutPic = null;
    if (!g || E.ff > 4) return null;
    const l = g.p.distanceTo(c.position),
      turn = 2 * Math.acos(Math.min(1, Math.abs(g.q.dot(c.quaternion))));
    if (l > 4.5 || turn > 1.3) return null;
    /* not through a wall, and not through the back of somebody's head */
    v.copy(c.position).sub(g.p);
    if (l > 0.05 && E.world!.phys.ray(g.p, v.divideScalar(l), l, true) < l - 0.05) return null;
    const t = clamp(d.copy(head).sub(g.p).dot(v), 0, l);
    if (d.copy(g.p).addScaledVector(v, t).distanceTo(head) < 0.5) return null;
    return (this.cutPic = { p: g.p.clone(), q: g.q.clone(), f: g.f, k: 0 });
  }
}
