// Two people who touch: a hug, an arm round somebody's shoulders, hand in hand, a child asleep on somebody's shoulder.
// There is one of these for the two of them. It brings them together, and each of them asks it for every picture where their hands, back and head go,
// measured on the other one as they are standing just then. A gesture carries it (gestures.ts), so it ends like any other: `do('')`, or another gesture.
import * as THREE from 'three';
import type { Actor } from './actor';
import type { Anim } from './anim';
import type { BoneName } from './character';
import type { Side } from './limbs';
import { SIDES, type Body } from './work';
import { clamp, dampA, lerp, smooth } from '../core/util';

export type Touch = 'hug' | 'arm' | 'hands' | 'carry';
export const TOUCH: readonly string[] = ['hug', 'arm', 'hands', 'carry'];
const v = new THREE.Vector3(),
  u = new THREE.Vector3(),
  m = new THREE.Matrix4(),
  ca = new THREE.Vector3(),
  cb = new THREE.Vector3();
/** how much lower somebody is than when they stand */
const low = (a: Actor) => {
  const an = a.an,
    B = a.B;
  return an.mode === 'kneel' ? B.dim.sh * 0.98 : an.mode === 'sit' || an.mode === 'doze' ? B.J.hips.y - an.seat : 0;
};
const shoulder = (a: Actor) => a.root.position.y + a.B.J.upL.y - low(a);
/** they stay where they are: the other one comes to them */
const fixed = (a: Actor) => a.an.mode !== 'loco' || !!a.parentAct || !!a.bike,
  /** sits on the ground: whoever hugs them kneels down beside them, because in front there are the knees */
  ground = (a: Actor) => a.an.mode === 'sit' && a.an.seat < 0.36,
  /** how easily they move: somebody on their knees shuffles closer to somebody who sits */
  mob = (a: Actor) => (a.parentAct || a.bike ? 0 : a.an.mode === 'loco' ? 1 : a.an.mode === 'kneel' ? 0.35 : 0);

export class Pair {
  t = 0;
  /** how fast each of them has to move their feet to get there */ private pace = [0, 0];
  private knelt: Actor | null = null;
  /** a has b on the left: 1, on the right: -1 */ private s = 1;
  /** which side of somebody who sits on the ground the other one is on: 1 is their left */ private flank = 1;
  private done = false;
  constructor(
    readonly kind: Touch,
    readonly a: Actor,
    readonly b: Actor,
  ) {
    a.pair?.end();
    b.pair?.end();
    a.pair = b.pair = this;
    a.an.pair = b.an.pair = this;
    for (const x of [a, b]) {
      if (x.an.gesture !== kind) x.an.play(kind);
      x.faceT = null;
      if (kind !== 'hands' && !x.path.length) x.follow = null;
    }
    const l = (b.pos.x - a.pos.x) * Math.cos(a.yaw) - (b.pos.z - a.pos.z) * Math.sin(a.yaw);
    this.s = l >= 0 ? 1 : -1;
    if (kind === 'hug') {
      /* nobody hugs a child from above */
      const d = shoulder(a) - shoulder(b),
        big = d > 0 ? a : b;
      this.flank = ground(a) ? this.s : (a.pos.x - b.pos.x) * Math.cos(b.yaw) - (a.pos.z - b.pos.z) * Math.sin(b.yaw) >= 0 ? 1 : -1;
      if (Math.abs(d) > 0.36 && !fixed(big)) {
        big.an.mode = 'kneel';
        this.knelt = big;
      }
    }
    if (kind === 'carry') {
      b.an.mode = 'held';
      b.parentAct = a;
      b.path = [];
      b.follow = null;
    }
  }
  /** let go of each other */
  end() {
    if (this.done) return;
    this.done = true;
    if (this.knelt?.an.mode === 'kneel') this.knelt.an.mode = 'loco';
    for (const x of [this.a, this.b]) {
      if (x.pair === this) x.pair = x.an.pair = null;
      if (x.an.gesture === this.kind) x.an.play('');
    }
    if (this.kind === 'carry') {
      const { a, b } = this;
      b.parentAct = null;
      b.an.mode = 'loco';
      b.put(a.pos.x + Math.sin(a.yaw) * 0.42, a.pos.y, a.pos.z + Math.cos(a.yaw) * 0.42, a.yaw);
    }
  }
  private lead: Actor | null = null;
  /** once per picture, before the first of the two moves */
  step(dt: number, by: Actor) {
    const { a, b, kind } = this;
    if ((this.lead ??= by) !== by) return;
    this.t += dt;
    /* gone, or told to do something else */
    const off = (x: Actor, y: Actor) =>
      !x.root.parent ||
      !x.root.visible ||
      x.an.gesture !== kind ||
      (kind === 'hug' && (x.path.length > 0 || !!x.follow || (x.faceT !== null && x.faceT !== y.pos)));
    if (off(a, b) || off(b, a) || a.pos.distanceTo(b.pos) > 3.5 || (this.knelt && this.knelt.an.mode !== 'kneel')) return this.end();
    this.pace[0] = this.pace[1] = 0;
    if (kind === 'carry') return this.lift();
    if (kind === 'hug') this.close(dt);
    else this.beside(dt);
  }
  /** which hand they need for it */
  hand(an: Anim): Side {
    return (an === this.a.an ? this.s : -this.s) > 0 ? 'L' : 'R';
  }
  /** they do not look at anybody while it lasts */
  blind(x: Actor) {
    return this.kind === 'hug' || (this.kind === 'carry' && x === this.b);
  }
  /** what the feet have to do */
  feet(x: Actor) {
    return this.pace[x === this.a ? 0 : 1];
  }
  private move(x: Actor, dx: number, dz: number, dt: number) {
    const i = x === this.a ? 0 : 1,
      l = Math.hypot(dx, dz),
      k = l > 1.7 * dt ? (1.7 * dt) / l : 1;
    x.root.position.x += dx * k;
    x.root.position.z += dz * k;
    this.pace[i] = Math.max(this.pace[i], (l * k) / Math.max(dt, 1e-3));
  }
  private turn(x: Actor, yaw: number, dt: number) {
    if (!mob(x)) return;
    x.yaw = dampA(x.yaw, yaw, 8, dt);
    x.root.rotation.y = x.yaw;
  }
  // ---------- a hug: chest to chest, whatever their backs are doing
  private close(dt: number) {
    const { a, b } = this,
      ma = mob(a),
      mb = mob(b),
      fa = ma < 0.5 && a !== this.knelt,
      fb = mb < 0.5 && b !== this.knelt;
    let fx = b.pos.x - a.pos.x,
      fz = b.pos.z - a.pos.z;
    const l = Math.hypot(fx, fz);
    if (l < 0.02) {
      fx = Math.sin(a.yaw);
      fz = Math.cos(a.yaw);
    } else {
      fx /= l;
      fz /= l;
    }
    /* somebody who sits is hugged from the front */
    if (fa !== fb) {
      const x = fa ? a : b,
        k = fa ? 1 : -1,
        q = clamp(this.t * 2),
        y = x.yaw + (ground(x) ? this.flank * 1.25 : 0);
      fx = lerp(fx, Math.sin(y) * k, q);
      fz = lerp(fz, Math.cos(y) * k, q);
      const m = Math.hypot(fx, fz) || 1;
      fx /= m;
      fz /= m;
    }
    a.B.bones.chest.getWorldPosition(ca);
    b.B.bones.chest.getWorldPosition(cb);
    /* how thick they are where they touch: a belly counts */
    const lo = Math.min(shoulder(a), shoulder(b));
    let want = 0;
    for (const h of [0.08, 0.2, 0.32]) {
      const f = (x: Actor) => {
        const y = lo - h * 1.2 + low(x) - x.root.position.y;
        return y > x.B.J.hips.y ? x.B.dim.front(y) : 0.05;
      };
      want = Math.max(want, (f(a) + f(b)) * (h > 0.25 ? 0.9 : 1));
    }
    want -= 0.045;
    const gap = (cb.x - ca.x) * fx + (cb.z - ca.z) * fz,
      side = (cb.x - ca.x) * fz - (cb.z - ca.z) * fx,
      /* each of them a little to their own left, so that the heads pass */
      e = (gap - want) * (1 - Math.exp(-9 * dt)),
      m = (side + 0.075) * (1 - Math.exp(-7 * dt)),
      ka = ma ? ma / (ma + mb) : 0,
      kb = mb ? 1 - ka : 0,
      sway = 0.05 * Math.sin(this.t * 1.05) * smooth(0.8, 2, this.t);
    this.move(a, (fx * e + fz * m) * ka, (fz * e - fx * m) * ka, dt);
    this.move(b, -(fx * e + fz * m) * kb, -(fz * e - fx * m) * kb, dt);
    if (Math.abs(gap - want) < 0.06) this.pace[0] = this.pace[1] = 0;
    const yaw = Math.atan2(fx, fz) + sway;
    this.turn(a, yaw, dt);
    this.turn(b, yaw + Math.PI, dt);
  }
  // ---------- side by side
  private beside(dt: number) {
    const { a, b, s, kind } = this,
      still = fixed(b),
      /* whoever leads stays, the other one comes. Somebody who sits makes the other one come */
      x = still ? a : b,
      o = still ? b : a,
      k = still ? -s : s,
      D = a.B.dim.wide(a.B.J.chest.y) + b.B.dim.wide(b.B.J.chest.y) + (kind === 'hands' ? 0.13 : 0.005),
      c = Math.cos(o.yaw),
      q = Math.sin(o.yaw),
      dx = o.pos.x + c * k * D - x.pos.x,
      dz = o.pos.z - q * k * D - x.pos.z,
      far = Math.hypot(dx, dz);
    if (fixed(x) || x.path.length) return;
    if (far > 3) x.root.position.set(x.pos.x + dx, x.pos.y, x.pos.z + dz);
    else {
      const e = 1 - Math.exp(-(6 + o.speed * 3) * dt),
        l = Math.min(1, ((o.speed + 1.7) * dt) / Math.max(1e-4, far * e));
      x.root.position.x += dx * e * l;
      x.root.position.z += dz * e * l;
      x.w?.phys.resolve(x.root.position, x.r, 1.2);
      if (far > 0.05 || o.speed > 0.1) this.pace[x === a ? 0 : 1] = Math.max(o.speed, (far * e * l) / Math.max(dt, 1e-3));
    }
    x.yaw = dampA(x.yaw, o.yaw + (o.speed > 0.3 || kind === 'hands' ? 0 : -k * 0.14), 8, dt);
    x.root.rotation.y = x.yaw;
  }
  // ---------- a child on the arm
  private lift() {
    const { a, b } = this,
      J = a.B.J,
      Q = b.B.J,
      D = a.B.dim.front(J.chest.y) + b.B.dim.front(Q.chest.y) - 0.03,
      c = Math.cos(a.yaw),
      s = Math.sin(a.yaw),
      k = 0.055;
    a.B.bones.chest.getWorldPosition(ca);
    const y = ca.y + (J.upL.y - J.chest.y) + 0.035 - Q.head.y;
    b.root.position.set(ca.x + s * D + c * k, y, ca.z + c * D - s * k);
    b.yaw = a.yaw + Math.PI;
    b.root.rotation.y = b.yaw;
  }
  // ---------- what each of them does
  /** a point of the other one, measured on their body as it was made, seen from between my feet */
  private on(you: Actor, me: Actor, bone: BoneName, x: number, y: number, z: number) {
    v.set(x, y, z).sub(you.B.J[bone]).applyMatrix4(you.B.bones[bone].matrixWorld);
    return me.root.worldToLocal(v);
  }
  pose(an: Anim, b: Body) {
    const me = an === this.a.an ? this.a : this.b,
      you = me === this.a ? this.b : this.a;
    you.B.bones.chest.updateWorldMatrix(true, false);
    me.root.updateWorldMatrix(true, false);
    if (this.kind === 'hug') this.hug(me, you, b);
    else if (this.kind === 'arm') me === this.a ? this.arm(me, you, b) : this.under(me, you, b);
    else if (this.kind === 'hands') this.hands(me, you, b, me === this.a ? this.s : -this.s);
    else if (me === this.a) this.hold(me, you, b);
    else this.asleep(me, you, b);
  }
  /** where my shoulder is, measured on the other one's body as it was made */
  private from(me: Actor, you: Actor, s: Side) {
    me.B.bones[`up${s}`].getWorldPosition(u);
    return u.applyMatrix4(m.copy(you.B.bones.chest.matrixWorld).invert()).add(you.B.J.chest);
  }
  /** how far my hand gets */
  private long(me: Actor) {
    const d = me.B.dim;
    return (d.up + d.lo) * 0.965 + 0.045 * d.hand;
  }
  /** round the other one's middle at this height: along the outside of them, as far as the arm goes and no further than `want` (1 is the middle of the back). k: 1 for my left arm */
  private round(me: Actor, you: Actor, b: Body, s: Side, k: number, y: number, want: number, pat = 0) {
    const d = you.B.dim,
      S = this.from(me, you, s),
      wide = d.wide(y) + 0.008,
      deep = d.back(y) + 0.006,
      side = Math.hypot(S.x + k * wide, S.z, (S.y - y) * 0.6);
    let left = this.long(me) - side,
      th = 0.5;
    /* from the side towards the back */
    for (let x = wide, z = 0; th < want && left > 0; th += 0.04) {
      const nx = wide * Math.sin((th + 0.04) * Math.PI),
        nz = -deep * Math.cos((th + 0.04) * Math.PI);
      left -= Math.hypot(nx - x, nz - z);
      x = nx;
      z = nz;
    }
    const a = th * Math.PI,
      sn = Math.sin(a),
      cs = -Math.cos(a),
      p = this.on(you, me, y > you.B.J.chest.y - 0.02 ? 'chest' : 'spine', -k * (wide + pat) * sn, y, -(deep + pat) * cs),
      l = Math.hypot(sn / wide, cs / deep) || 1;
    b.hand(s, p.x, p.y, p.z, {
      at: 'palm',
      f: [-k * Math.max(0.25, cs), 0.16, Math.max(0.1, sn)],
      n: [(-k * (sn / wide)) / l, 0, -cs / deep / l],
      el: [k, -0.75, 0],
      hand: 'spread',
      k: 9,
    });
  }
  /** over the other one's shoulder, and down their back as far as the arm goes. `x`: how far from the neck */
  private over(me: Actor, you: Actor, b: Body, s: Side, k: number, x: number, far = 0.13, pat = 0) {
    const Y = you.B,
      h = Y.L.h,
      S = this.from(me, you, s),
      top = Y.J.upL.y,
      cx = -k * x * h,
      cy = top + (x < 0.06 ? 0.062 : 0.05) * h,
      up = Math.hypot(S.x - cx, S.y - cy, S.z),
      dn = clamp((this.long(me) - up) / h, 0.015, far),
      t = clamp(dn / 0.05),
      y = lerp(cy, top - (dn - 0.05) * h, t),
      /* the hand comes nearer to the middle the further down it gets */
      p = this.on(you, me, 'chest', cx * lerp(1, 0.5, t), y, lerp(-0.01 * h, -Y.dim.back(Math.min(y, top)) - 0.005 - pat, Math.sqrt(t)));
    b.hand(s, p.x, p.y, p.z, {
      at: 'palm',
      f: [-k * 0.5, lerp(-0.1, -0.7, t), lerp(1, 0.12, t)],
      n: [0, lerp(-1, -0.12, t), lerp(-0.15, -1, t)],
      el: [k * 0.8, lerp(0.35, 0.05, clamp(S.y - cy + 0.5)), 0.1],
      hand: 'spread',
      k: 9,
    });
  }
  private hug(me: Actor, you: Actor, b: Body) {
    const d = shoulder(me) - shoulder(you),
      q = clamp(d / 0.4),
      u = clamp(-d / 0.4),
      t = this.t,
      soft = smooth(0.35, 0.9, t);
    b.a('hips', 0.03 + 0.1 * q);
    b.a('spine', 0.07 + 0.2 * q - 0.05 * u);
    b.a('chest', 0.06 + 0.12 * q - 0.04 * u);
    if (ground(me)) {
      b.a('hips', 0, this.flank * 0.12);
      b.a('spine', 0, this.flank * 0.38);
      b.a('chest', 0, this.flank * 0.36);
    } else if (ground(you) && me.an.mode === 'kneel') {
      /* on both knees */
      b.a('thL', 1.52);
      b.a('hips', 0.12);
    }
    /* the head goes past the other one on my left. A small one lays a cheek on the chest, a tall one the chin on the hair */
    b.a('neck', (0.03 + 0.14 * q - 0.04 * u) * soft, 0.28 * u * soft, -(0.17 + 0.05 * q - 0.06 * u) * soft);
    b.a('head', (0.05 + 0.1 * q - 0.06 * u) * soft, (0.62 * u - 0.1 * (1 - u)) * soft, -(0.2 - 0.02 * q - 0.04 * u) * soft);
    for (const [s, k] of SIDES) {
      b.a(`cl${s}`, 0, k * 0.14, k * (0.1 + 0.12 * u));
      /* a small one holds on to the neck of somebody who has come down to them, and to the belt of somebody who has not */
      const small = me.look.h < you.look.h * 0.86,
        over = q > 0.24 || (u <= 0.24 && (s === 'R' || small)),
        h = you.B.L.h,
        /* it is the bigger one who pats, twice, and then only holds on */
        pat = !small && me.look.h > you.look.h * 1.16 && s === 'L' && t > 1.6 && t < 2.9 ? 0.035 * Math.max(0, Math.sin((t - 1.6) * 9.6)) : 0;
      if (over) this.over(me, you, b, s, k, small ? 0.045 : 0.07, small ? 0.1 : s === 'L' ? 0.16 : 0.12, pat);
      else {
        const Y = you.B.J,
          y = clamp(shoulder(me) - 0.075 * b.H - you.root.position.y + low(you), Y.hips.y + 0.05 * h, Y.upL.y - 0.1 * h);
        this.round(me, you, b, s, k, y + (s === 'L' ? 0.02 : -0.015) * h, 0.94, pat);
      }
    }
    /* for a while they do not look at anything */
    const e = 0.7 + b.s * 0.5;
    b.an.shut = smooth(e, e + 0.35, t) * (1 - smooth(e + 3.4 + b.s, e + 4 + b.s, t));
  }
  /** one arm round the other one's shoulders */
  private arm(me: Actor, you: Actor, b: Body) {
    const k = this.s,
      s: Side = k > 0 ? 'L' : 'R',
      Y = you.B,
      h = Y.L.h,
      d = shoulder(me) - shoulder(you);
    if (d < -0.12) {
      /* that is higher than I reach: round the waist */
      const y = clamp(shoulder(me) - 0.09 * b.H - you.root.position.y + low(you), Y.J.hips.y, Y.J.upL.y - 0.1 * h),
        p = this.on(you, me, 'spine', k * Y.dim.wide(y) * 0.8, y, -Y.dim.back(y) * 0.45);
      b.hand(s, p.x, p.y, p.z, { at: 'palm', f: [k * 0.4, 0.05, 1], n: [-k, 0, 0.35], el: [k * 0.3, -0.7, -1], hand: 'rest', k: 9 });
    } else {
      /* on the far shoulder: on top of it for somebody of my size, on the arm below it for somebody small */
      const g = clamp((d - 0.05) / 0.2),
        p = this.on(you, me, 'chest', k * (Y.J.upL.x + lerp(0.006, 0.034, g) * h), Y.J.upL.y + lerp(0.034, -0.045, g) * h, lerp(0.01, -0.004, g) * h);
      b.hand(s, p.x, p.y, p.z, {
        at: 'palm',
        f: [k * lerp(0.4, 0.05, g), -0.8, 0.5],
        n: [-k * lerp(0.35, 1, g), -lerp(1, 0.1, g), -0.1],
        el: [k * 0.15, -0.9, -1],
        hand: 'rest',
        k: 9,
      });
      b.a(`cl${s}`, 0, -k * 0.1, k * 0.1);
      b.a('spine', 0.1 * clamp(d / 0.4), 0, -k * 0.05);
    }
    b.a('chest', 0, 0, -k * 0.05);
    b.a('head', 0.03, k * 0.06, -k * 0.13);
  }
  /** and what the other one does: leans in */
  private under(me: Actor, you: Actor, b: Body) {
    const k = -this.s,
      s: Side = k > 0 ? 'L' : 'R',
      d = shoulder(you) - shoulder(me);
    b.a('chest', 0, 0, -k * 0.05);
    b.a('neck', 0.02, 0, -k * 0.1 * clamp(0.5 + d * 3));
    b.a('head', 0.04, 0, -k * 0.17 * clamp(0.5 + d * 3));
    if (b.sit || me.an.speed > 0.2) return;
    /* the arm between them goes round the other one's back */
    const Y = you.B.J;
    this.round(me, you, b, s, k, clamp(shoulder(me) - 0.11 * b.H - you.root.position.y + low(you), Y.hips.y, Y.upL.y - 0.12 * you.B.L.h), 0.85);
  }
  /** hand in hand: somewhere between them, lower than the big one's elbow and higher than the small one's hip */
  private hands(me: Actor, you: Actor, b: Body, k: number) {
    const s: Side = k > 0 ? 'L' : 'R',
      rest = (x: Actor) => x.root.position.y + x.B.J.haL.y - low(x) - 0.03,
      hi = Math.max(rest(me), rest(you)),
      lo = Math.min(rest(me), rest(you)),
      q = shoulder(me) >= shoulder(you),
      sp = Math.min(1, me.an.speed / 1.4),
      swing = 0.075 * sp * Math.sin(this.a.an.ph),
      /* halfway between the two, a little in front */
      x = me.B.dim.wide(me.B.J.chest.y) + 0.065,
      y = lerp(lo, hi, 0.55) + 0.015 - me.root.position.y;
    b.hand(s, k * (x + (q ? -0.012 : 0.012)), y, 0.055 + swing, {
      at: 'palm',
      f: q ? [k * 0.12, -0.95, 0.3] : [k * 0.25, -0.35, 0.9],
      n: q ? [k * 0.55, 0.1, -0.82] : [k * 0.55, 0.1, 0.4],
      el: [k * 0.4, -0.7, -0.8],
      hand: 'clasp',
      k: 14,
    });
  }
  /** carries: one arm under them, the other hand on their back */
  private hold(me: Actor, you: Actor, b: Body) {
    const Y = you.B,
      h = Y.L.h;
    b.a('hips', -0.03);
    b.a('spine', -0.05);
    b.a('chest', -0.04);
    b.a('neck', 0.04, 0, 0.09);
    b.a('head', 0.03, 0.08, 0.1);
    const p = this.on(you, me, 'hips', 0.02 * h, Y.J.hips.y - 0.045 * h, -Y.dim.back(Y.J.hips.y) * 0.75);
    b.hand('R', p.x, p.y, p.z, { at: 'palm', f: [1, 0.05, 0.1], n: [0, 0.9, -0.45], el: [-0.9, -0.8, -0.1], hand: 'tray', k: 12 });
    const y = Y.J.upL.y - 0.1 * h + 0.004 * Math.sin(this.t * 1.7),
      o = this.on(you, me, 'chest', -0.02 * h, y, -Y.dim.back(y) - 0.004);
    b.hand('L', o.x, o.y, o.z, { at: 'palm', f: [-0.9, 0.35, 0], n: [0, 0, -1], el: [1, -0.6, 0.2], hand: 'spread', k: 12 });
  }
  /** is carried: the arms hang over the shoulders, the head lies on one of them */
  private asleep(me: Actor, you: Actor, b: Body) {
    const br = 0.012 * Math.sin(this.t * 1.5);
    b.a('chest', 0.05 + br);
    b.a('neck', 0.12, 0.2, 0.2);
    b.a('head', 0.14, 0.5, 0.26);
    for (const [s, k] of SIDES) {
      this.over(me, you, b, s, k, 0.075, 0.09);
      b.a(`cl${s}`, 0, k * 0.1, k * 0.22);
    }
    b.an.shut = 1;
  }
}
/** who is meant when a scene only says `do('hug')`: whoever they look at, or whoever stands closest in front of them */
export function partner(me: Actor, all: readonly unknown[], far = 2.4): Actor | null {
  const t = me.lookTgt as unknown as Actor | null;
  let best = 1e9,
    who: Actor | null = null;
  for (const x of all as Actor[]) {
    if (x === me || !(x as any).isActor || !x.root.visible || !x.root.parent) continue;
    const dx = x.pos.x - me.pos.x,
      dz = x.pos.z - me.pos.z,
      d = Math.hypot(dx, dz);
    if (d > far || Math.abs(x.pos.y - me.pos.y) > 1.2) continue;
    const f = d < 0.05 ? 1 : (dx * Math.sin(me.yaw) + dz * Math.cos(me.yaw)) / d,
      m = d - (x === t ? 1.5 : 0) - 0.5 * f + (x.pair || TOUCH.includes(x.an.gesture) ? -1 : 0);
    if (m < best) {
      best = m;
      who = x;
    }
  }
  return who;
}
