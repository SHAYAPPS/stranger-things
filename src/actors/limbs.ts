// Arms, legs and fingers that go to a place and stay there.
// Every place is in metres from between the feet: x to the left, y up, z forward, and is given for somebody who stands there with the arms down.
// `on` names the bone it moves with; without it the place stays where it is, however the body moves.
import * as THREE from 'three';
import { BN, type BoneName, type Built } from './character';
import { clamp, damp, lerp, PI } from '../core/util';

export type Side = 'L' | 'R';
export interface Reach {
  on?: BoneName;
  /** where the fingers point, where the palm faces, where a handle in the fist points (out on the thumb's side). Two of the three are enough */
  f?: number[];
  n?: number[];
  h?: number[];
  /** what gets there: the middle of what the fist closes round (default), the palm, the tips of the fingers, or the wrist */
  at?: 'grip' | 'palm' | 'tips' | 'wrist';
  /** how thick the thing is */ r?: number;
  /** a shape of the hand, see SHAPES */ hand?: string;
  /** or the seven numbers themselves, for fingers that do something */ fingers?: number[];
  /** where the elbow is, seen from the shoulder */ el?: number[];
  /** how much of it, 0 to 1 */ w?: number;
  /** how quickly the hand follows (16) */ k?: number;
}
/** first joint of the index finger, second; the same for the other three; the thumb: towards the palm, across it, bent */
export const SHAPES: Record<string, number[]> = {
  rest: [0.3, 0.42, 0.42, 0.55, 0.1, 0.1, 0.15],
  flat: [0.03, 0.06, 0.03, 0.06, 0, 0, 0],
  tray: [0.28, 0.4, 0.3, 0.42, -0.25, -0.1, 0.1],
  fist: [1.35, 1.6, 1.4, 1.62, 0.75, 0.75, 0.5],
  pinch: [0.72, 0.85, 1.0, 1.15, 0.5, 0.35, 0.3],
  point: [0.02, 0.08, 1.35, 1.55, 0.7, 0.7, 0.5],
  claw: [0.55, 0.75, 0.6, 0.8, 0.45, 0.25, 0.3],
  clasp: [0.12, 0.22, 0.16, 0.28, 0.62, 0.1, 0.35],
  hook: [0.9, 1.3, 0.95, 1.35, 0.2, 0.2, 0.2],
  thumb: [1.35, 1.6, 1.4, 1.62, -0.55, -0.5, -0.1],
  spread: [-0.08, 0.05, 0.02, 0.1, -0.3, -0.25, 0],
};
/** the hand that closes round something r metres thick */
export const closed = (r: number, hs: number) => {
  const t = clamp((r / hs - 0.006) / 0.03);
  return [
    lerp(1.3, 0.55, t),
    lerp(1.55, 0.72, t),
    lerp(1.36, 0.6, t),
    lerp(1.58, 0.78, t),
    lerp(0.72, 0.3, t),
    lerp(0.7, 0.1, t),
    lerp(0.45, 0.2, t),
  ];
};
interface Hand {
  /** how much the hand is where it should be */ w: number;
  /** asked for in this frame */ ask: number;
  o: Reach | null;
  /** the place and how the hand is turned, both seen from the bone it moves with */ p: THREE.Vector3;
  q: THREE.Quaternion;
  on: BoneName | null;
  turned: boolean;
  P: THREE.Vector3;
  curl: number[];
  /** what the fingers do when there is nothing to reach for */ shape: number[] | null;
}
interface Foot {
  w: number;
  ask: number;
  p: THREE.Vector3;
  yaw: number;
  pitch: number;
  roll: number;
  knee: number;
}
const X = new THREE.Vector3(),
  Y = new THREE.Vector3(),
  Z = new THREE.Vector3(),
  D = new THREE.Vector3(),
  S = new THREE.Vector3(),
  T = new THREE.Vector3(),
  A = new THREE.Vector3(),
  E1 = new THREE.Vector3(),
  EL = new THREE.Vector3(),
  M = new THREE.Matrix4(),
  M2 = new THREE.Matrix4(),
  q0 = new THREE.Quaternion(),
  q1 = new THREE.Quaternion(),
  q2 = new THREE.Quaternion(),
  q3 = new THREE.Quaternion(),
  q4 = new THREE.Quaternion(),
  UPY = new THREE.Vector3(0, 1, 0);
/** a turn from two or three directions; k is 1 for the left hand, -1 for the right */
export function turn(out: THREE.Quaternion, k: number, o: { f?: number[]; n?: number[]; h?: number[] }) {
  if (o.h && o.n) {
    Z.fromArray(o.h).normalize();
    X.fromArray(o.n).multiplyScalar(-k);
    X.addScaledVector(Z, -X.dot(Z)).normalize();
    Y.crossVectors(Z, X);
  } else if (o.h && o.f) {
    Z.fromArray(o.h).normalize();
    Y.fromArray(o.f).negate();
    Y.addScaledVector(Z, -Y.dot(Z)).normalize();
    X.crossVectors(Y, Z);
  } else {
    Y.fromArray(o.f || [0, -1, 0])
      .negate()
      .normalize();
    X.fromArray(o.n || [-k, 0, 0]).multiplyScalar(-k);
    X.addScaledVector(Y, -X.dot(Y)).normalize();
    Z.crossVectors(X, Y);
  }
  return out.setFromRotationMatrix(M.makeBasis(X, Y, Z));
}
export class Limbs {
  private m: THREE.Matrix4[] = BN.map(() => new THREE.Matrix4());
  private at_ = new Int32Array(BN.length);
  private fr = 0;
  private ix = Object.fromEntries(BN.map((n, i) => [n, i])) as Record<BoneName, number>;
  hands: Record<Side, Hand>;
  feet: Record<Side, Foot>;
  /** size of the hand: everything about hands is multiplied by this */ hs: number;
  /** for each limb: how its two bones lie when it hangs down */ private lay: Record<
    string,
    { l1: number; l2: number; b1: THREE.Quaternion; b2: THREE.Quaternion }
  > = {};
  constructor(private B: Built) {
    const hand = (): Hand => ({
        w: 0,
        ask: 0,
        o: null,
        p: new THREE.Vector3(),
        q: new THREE.Quaternion(),
        on: null,
        turned: true,
        P: new THREE.Vector3(),
        curl: [...SHAPES.rest],
        shape: null,
      }),
      foot = (): Foot => ({ w: 0, ask: 0, p: new THREE.Vector3(), yaw: 0, pitch: 0, roll: 0, knee: 0 });
    this.hands = { L: hand(), R: hand() };
    this.feet = { L: foot(), R: foot() };
    this.hs = B.dim.hand;
    const J = B.J;
    for (const [n, a, b, c] of [
      ['aL', 'upL', 'loL', 'haL'],
      ['aR', 'upR', 'loR', 'haR'],
      ['lL', 'thL', 'shL', 'ftL'],
      ['lR', 'thR', 'shR', 'ftR'],
    ] as const) {
      const v1 = new THREE.Vector3().subVectors(J[b], J[a]),
        v2 = new THREE.Vector3().subVectors(J[c], J[b]);
      this.lay[n] = {
        l1: v1.length(),
        l2: v2.length(),
        b1: this.frame(new THREE.Quaternion(), v1).invert(),
        b2: this.frame(new THREE.Quaternion(), v2).invert(),
      };
    }
  }
  /** the turn of a bone that points along e, with the x axis as close to x as it can be */
  private frame(q: THREE.Quaternion, e: THREE.Vector3, x?: THREE.Vector3) {
    Y.copy(e).normalize().negate();
    if (x) X.copy(x);
    else X.set(1, 0, 0);
    X.addScaledVector(Y, -X.dot(Y)).normalize();
    Z.crossVectors(X, Y);
    return q.setFromRotationMatrix(M.makeBasis(X, Y, Z));
  }
  /** a new picture: everything about where the bones are is worked out again when it is asked for */
  next() {
    this.fr++;
    for (const s of ['L', 'R'] as const) {
      this.hands[s].ask = 0;
      this.hands[s].o = null;
      this.hands[s].shape = null;
      this.feet[s].ask = 0;
    }
  }
  /** where a bone is now, seen from between the feet */
  at(n: BoneName): THREE.Matrix4 {
    const i = this.ix[n],
      m = this.m[i];
    if (this.at_[i] === this.fr) return m;
    this.at_[i] = this.fr;
    const b = this.B.bones[n],
      p = b.parent as any;
    b.updateMatrix();
    return p?.isBone ? m.multiplyMatrices(this.at(p.name), b.matrix) : m.copy(b.matrix);
  }
  /** the back and the head have been moved */
  posed() {
    this.fr++;
  }
  private stale(...n: BoneName[]) {
    for (const k of n) this.at_[this.ix[k]] = -1;
  }
  /** a place on somebody who stands with the arms down, now that the bone has moved */
  place(on: BoneName | null | undefined, p: THREE.Vector3) {
    if (!on) return p;
    return p.sub(this.B.J[on]).applyMatrix4(this.at(on));
  }
  /** send a hand somewhere, for this picture. Asked for again every time, or it goes back to what the arm does by itself */
  hand(s: Side, x: number, y: number, z: number, o: Reach = {}) {
    const h = this.hands[s],
      k = s === 'L' ? 1 : -1,
      fresh = h.w < 0.02,
      on = o.on || null,
      dt = this.dt;
    h.ask = o.w ?? 1;
    h.o = o;
    /* it moves with another bone from now on: keep it where it is, and let it go from there */
    if (h.on !== on && !fresh) {
      this.place(h.on, h.p);
      if (h.on) h.q.premultiply(q0.setFromRotationMatrix(M2.extractRotation(this.at(h.on))));
      if (on) {
        h.p.applyMatrix4(M2.copy(this.at(on)).invert()).add(this.B.J[on]);
        h.q.premultiply(q0.setFromRotationMatrix(M2.extractRotation(this.at(on))).invert());
      }
    }
    h.on = on;
    const f = fresh ? 1 : 1 - Math.exp(-(o.k ?? 16) * dt);
    h.p.lerp(T.set(x, y, z), f);
    h.turned = !!(o.f || o.n || o.h);
    if (h.turned) {
      turn(q1, k, o);
      f === 1 ? h.q.copy(q1) : h.q.slerp(q1, f);
    }
  }
  /** put a foot somewhere: the place under the ankle, how far it is turned out, and how far the heel is up */
  foot(s: Side, x: number, y: number, z: number, o: { yaw?: number; pitch?: number; roll?: number; w?: number; knee?: number; k?: number } = {}) {
    const f = this.feet[s],
      q = f.w < 0.02 ? 1 : 1 - Math.exp(-(o.k ?? 12) * this.dt);
    f.ask = o.w ?? 1;
    f.p.lerp(T.set(x, y, z), q);
    f.yaw = lerp(f.yaw, o.yaw ?? 0, q);
    f.pitch = lerp(f.pitch, o.pitch ?? 0, q);
    f.roll = lerp(f.roll, o.roll ?? 0, q);
    f.knee = lerp(f.knee, o.knee ?? 0, q);
  }
  dt = 0.016;
  /** two bones that end at T. `pole` says where the joint in the middle goes, `sg` which way it bends */
  private limb(
    n: string,
    a: BoneName,
    b: BoneName,
    c: BoneName,
    T: THREE.Vector3,
    pole: THREE.Vector3,
    sg: number,
    w: number,
    end: THREE.Quaternion | null,
  ) {
    const B = this.B.bones,
      { l1, l2, b1, b2 } = this.lay[n];
    S.setFromMatrixPosition(this.at(a));
    D.subVectors(T, S);
    const d = clamp(D.length(), Math.abs(l1 - l2) * 1.05 + 0.01, (l1 + l2) * 0.9992);
    D.normalize();
    A.crossVectors(D, pole);
    if (A.lengthSq() < 1e-6) A.set(1, 0, 0);
    A.normalize();
    E1.copy(D).applyAxisAngle(A, Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)));
    EL.copy(S).addScaledVector(E1, l1);
    A.multiplyScalar(sg);
    this.frame(q1, E1, A).multiply(b1);
    D.multiplyScalar(d).add(S).sub(EL);
    this.frame(q2, D, A).multiply(b2);
    /* the forearm takes half of the turn of the hand */
    if (end && w > 0) {
      q3.copy(q2).invert().multiply(end);
      let t = 2 * Math.atan2(q3.y, q3.w);
      if (t > PI) t -= 2 * PI;
      else if (t < -PI) t += 2 * PI;
      q2.multiply(q3.setFromAxisAngle(UPY, clamp(t, -2, 2) * 0.55));
    }
    const p = B[a].parent as THREE.Bone;
    q0.setFromRotationMatrix(M2.extractRotation(this.at(p.name as BoneName))).invert();
    q4.copy(q1).invert().multiply(q2);
    q0.multiply(q1);
    if (end) q3.copy(q2).invert().multiply(end);
    if (w > 0.998) {
      B[a].quaternion.copy(q0);
      B[b].quaternion.copy(q4);
      if (end) B[c].quaternion.copy(q3);
    } else {
      B[a].quaternion.slerp(q0, w);
      B[b].quaternion.slerp(q4, w);
      if (end) B[c].quaternion.slerp(q3, w);
    }
    this.stale(a, b, c);
  }
  /** arms and hands: call it when the back, the neck and the shoulders are where they should be */
  solveArms(dt: number, hold: Record<Side, number[] | null>) {
    const order: Side[] = this.hands.R.o?.on === 'haL' ? ['L', 'R'] : ['R', 'L'];
    for (const s of order) {
      const h = this.hands[s],
        k = s === 'L' ? 1 : -1,
        o = h.o;
      h.w = damp(h.w, h.ask, h.ask > h.w ? 9 : 7, dt);
      if (Math.abs(h.w - h.ask) < 0.004) h.w = h.ask;
      if (h.w > 0.004) {
        const hs = this.hs,
          at = o?.at || 'grip',
          r = o?.r ?? 0.012,
          P = this.place(h.on, h.P.copy(h.p));
        let turned: THREE.Quaternion | null = null;
        if (h.turned) {
          turned = q4.copy(h.q);
          if (h.on) turned.premultiply(q0.setFromRotationMatrix(M2.extractRotation(this.at(h.on))));
          turned = END.copy(turned);
          if (at === 'grip') T.set(-k * (0.0105 * hs + r), -0.046 * hs, 0.002 * hs);
          else if (at === 'palm') T.set(-k * 0.0115 * hs, -0.036 * hs, 0);
          else if (at === 'tips') T.set(-k * 0.008 * hs, -0.084 * hs, 0.008 * hs);
          else T.set(0, 0, 0);
          P.sub(T.applyQuaternion(turned));
        }
        const el = o?.el;
        EP.set(el ? el[0] : k * 0.5, el ? el[1] : -1, el ? el[2] : -0.45);
        if (!h.turned && at !== 'wrist') {
          /* no matter how the hand is turned: the hand goes on where the forearm points */
          S.setFromMatrixPosition(this.at(`up${s}`));
          D.subVectors(P, S);
          const l = D.length();
          if (l > 0.05) P.addScaledVector(D, -Math.min(0.045 * hs, l * 0.3) / l);
        }
        this.limb(`a${s}`, `up${s}`, `lo${s}`, `ha${s}`, P, EP, 1, h.w, turned);
        if (!turned) this.B.bones[`ha${s}`].quaternion.slerp(q0.identity(), h.w);
      }
      /* the fingers: round what they hold, or what they were told, or at rest */
      const to = o?.fingers ? o.fingers : o?.hand ? SHAPES[o.hand] : o?.r !== undefined ? closed(o.r, this.hs) : (hold[s] ?? h.shape ?? SHAPES.rest),
        f = 1 - Math.exp(-(o?.fingers ? 30 : 13) * dt),
        c = h.curl,
        bones = this.B.bones;
      for (let i = 0; i < 7; i++) c[i] += (to[i] - c[i]) * f;
      bones[`ix${s}`].rotation.set(0, 0, -k * c[0]);
      bones[`iy${s}`].rotation.set(0, 0, -k * c[1]);
      bones[`gx${s}`].rotation.set(0, 0, -k * c[2]);
      bones[`gy${s}`].rotation.set(0, 0, -k * c[3]);
      bones[`tm${s}`].rotation.set(c[5] * 0.9, -k * c[4] * 0.9, -k * (c[4] * 0.55 + c[6] * 0.6), 'YXZ');
    }
  }
  /** legs: call it when the hips are where they should be */
  solveLegs(dt: number) {
    for (const s of ['L', 'R'] as const) {
      const f = this.feet[s],
        k = s === 'L' ? 1 : -1;
      f.w = damp(f.w, f.ask, 12, dt);
      if (Math.abs(f.w - f.ask) < 0.004) f.w = f.ask;
      if (f.w < 0.004) continue;
      END.setFromAxisAngle(UPY, f.yaw);
      q0.setFromAxisAngle(X.set(1, 0, 0), f.pitch);
      END.multiply(q0);
      if (f.roll) END.multiply(q0.setFromAxisAngle(X.set(0, 0, 1), f.roll));
      /* the heel comes up round the ball of the foot, the toes come up round the heel */
      const an = this.B.dim.foot,
        ball = this.B.L.h * (f.pitch > 0 ? 0.066 : -0.028);
      T.set(0, an, -ball).applyQuaternion(END);
      const P = FT.set(f.p.x + T.x + Math.sin(f.yaw) * ball, f.p.y + T.y, f.p.z + T.z + Math.cos(f.yaw) * ball);
      EP.set(Math.sin(f.yaw) + k * (0.06 + f.knee), 0.05, Math.cos(f.yaw));
      this.limb(`l${s}`, `th${s}`, `sh${s}`, `ft${s}`, P, EP, -1, f.w, END);
    }
  }
}
const END = new THREE.Quaternion(),
  EP = new THREE.Vector3(),
  FT = new THREE.Vector3();
