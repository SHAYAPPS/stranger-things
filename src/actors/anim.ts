import * as THREE from 'three';
import { TAU, PI, clamp, damp, lerp, smooth, wrapA } from '../core/util';
import { known } from './props';
import type { Built, BoneName, Look } from './character';
import { BN } from './character';
import { FaceRig, type Expr } from './face';
import { GESTURES, habitsOf } from './gestures';
import { Limbs, SHAPES, type Reach, type Side } from './limbs';
import { Body, bump, SIDES, WORK, wayOf, type Job } from './work';
type P = Partial<Record<BoneName, [number, number, number]>> & { x?: number; y?: number; z?: number };
export type { Expr } from './face';
const v1 = new THREE.Vector3(),
  v2 = new THREE.Vector3();
/** small movements on top of whatever somebody is doing, and how long they take */
const STIR = { nod: 0.42, yes: 0.85, shake: 0.95, tilt: 1.4, lean: 0.9, up: 0.5, handL: 0.75, handR: 0.75, sag: 1.6 };
export type Stir = keyof typeof STIR;
/** how somebody is when they talk and when they wait: `manner` in their look. What is left out follows from age and seed */
export interface Manner {
  /** how much the hands say, how much the head: 1 is lively */ hands: number;
  head: number;
  /** the hand they talk with, or both */ side: Side | 'both';
  /** what they do when nobody says anything for a while (see gestures.ts) */ habit: string[];
  /** how they stand when they stand still (the ways of 'stand' in work.ts). '' : like the animation has it */ stance: string;
}
const mannerOf = (L: Look): Manner => {
  const s = L.seed ?? 7,
    age = L.age ?? 35,
    v = Math.abs(Math.sin(s * 12.9898) * 43758.5453) % 1;
  return {
    hands: age > 60 ? 0.35 + 0.3 * v : 0.35 + 0.65 * v,
    head: 0.7 + 0.5 * ((v * 7) % 1),
    side: v < 0.5 ? 'R' : v < 0.75 ? 'L' : 'both',
    habit: habitsOf(age, s, { glasses: L.glasses, hat: L.hat, scarf: L.scarf }),
    stance: 'loose',
    ...L.manner,
  };
};
/** Procedural animation: every pose is a function, blended by damping joint angles. */
export class Anim {
  cur: Record<string, [number, number, number]> = {};
  ph = Math.random() * TAU;
  t = Math.random() * 100;
  /** how far the hips are from where they are when somebody stands up straight */ x = 0;
  y = 0;
  z = 0;
  /** arms, legs and fingers that go to a place */ limbs: Limbs;
  /** a number of their own, 0 to 1: no two people do anything at the same moment */ seed = Math.random();
  // drive
  speed = 0;
  crouch = 0;
  deep = 0;
  mode: 'loco' | 'sit' | 'bike' | 'drive' | 'kneel' | 'lie' | 'still' | 'float' | 'crank' | 'curl' | 'doze' | 'held' = 'loco';
  /** somebody they hold (see pair.ts) */ pair: { pose(an: Anim, b: Body): void; hand(an: Anim): Side } | null = null;
  /** which way a sleeper leans */ lean = 0;
  /** height of the hip joint above the floor when sitting: a chair by default */ seat = 0.52;
  carry: '' | 'torch' | 'deck' | 'phone' | 'mic' | 'lantern' | 'bell' | 'loop' | 'bikepush' = '';
  gesture = '';
  /** what the gesture is for: a place in the world */ goal: THREE.Vector3 | null = null;
  readonly manner: Manner;
  /** stands the way they stand (`manner.stance`) when they have nothing to do */ calm = true;
  /** hands a gesture has taken, and hands that something in them keeps where they are */ readonly claim: Record<Side, boolean> = {
    L: false,
    R: false,
  };
  readonly kept: Record<Side, boolean> = { L: false, R: false };
  private stirs: { k: Stir; a: number; d: number; t: number }[] = [];
  private top = { nod: 0, turn: 0, tilt: 0, lean: 0 };
  /** how far each hand has come up, to say something */ readonly lift = { L: 0, R: 0 };
  /** the body as the gestures see it */ private gb: Body | null = null;
  /** half of what somebody else feels, on the face of whoever listens */ echo: [Expr, number] | null = null;
  /** a long job for the hands and the back (see work.ts): 'sweep', 'carry:pie'. It pauses while they walk, talk or make a gesture */
  busy: string | null = null;
  /** the job they are at now; it lags behind `busy`, because one has to be put away before the next begins */ job: string | null = null;
  body: Body | null = null;
  private bk = 0;
  private age = 0;
  /** things have to be fetched or put away: told whenever `job` changes */ onJob: (() => void) | null = null;
  /** how the fingers close round what is in each hand */ grips: Record<Side, number[] | null> = { L: null, R: null };
  /** what is in each hand, by name */ holds: Record<Side, string> = { L: '', R: '' };
  /** whoever they are talking to in a job: where the head is, and the clock both go by */
  mate: { x: number; y: number; z: number; pair: number; time: number; first: boolean } | null = null;
  /** ways to stand that are taken by people near by */ taken: string[] = [];
  /** what is round them: a counter in front, a wall behind. Asked when a job begins */ probe: (() => Partial<Body>) | null = null;
  /** the mouth, when nobody hears anything: chewing, and words too far away to be heard */ chew = 0;
  murmur = 0;
  /** what the mouth of whoever speaks does at this moment: how open 0 to 1, how wide -1 to 1 */ lips: [number, number] | null = null;
  /** somebody is close, and they have seen it */ near = 0;
  /** where somebody is whom they watch from a distance, seen from between the feet */ eyeOn: { x: number; y: number; z: number } | null = null;
  /** 1: the eyes are shut, whatever the face does */ shut = 0;
  private gz = { x: 0, y: 0, z: 0, k: 0 };
  private P: P = {};
  gt = 0;
  talk = 0;
  lookW: THREE.Vector3 | null = null;
  lookK = 1;
  expr: Expr = 'neutral';
  hunch = 0;
  pedal = 0;
  steer = 0;
  aim = 0;
  breathe = 1;
  tired = 0;
  /** the hand that has the telephone */ side: 'L' | 'R' = 'R';
  reach: Partial<Record<'L' | 'R', THREE.Vector3>> = {};
  /** seconds to the next blink */ blinkT = 1 + Math.random() * 4;
  /** brows, eyes, lids, mouth */ face: FaceRig;
  yawRate = 0;
  k = 11;
  hipDrop = 0;
  stepCb: ((s: number) => void) | null = null;
  private lastS = 0;
  constructor(public B: Built) {
    for (const n of BN) this.cur[n] = [0, 0, 0];
    this.limbs = new Limbs(B);
    this.face = new FaceRig(B);
    this.manner = mannerOf(B.L);
  }
  /** a nod, a tilt of the head, a hand that comes up: over in a moment, on top of everything else. `a` how much, `d` how long, `wait` seconds before it begins */
  stir(k: Stir, a = 1, d = STIR[k], wait = 0) {
    if (this.stirs.length > 9) this.stirs.shift();
    this.stirs.push({ k, a, d, t: -wait });
  }
  private stirring(dt: number) {
    const T = this.top,
      l = this.lift;
    T.nod = T.turn = T.tilt = T.lean = l.L = l.R = 0;
    if (!this.stirs.length) return;
    for (const m of this.stirs) {
      m.t += dt;
      if (m.t < 0) continue;
      const u = m.t / m.d,
        soft = Math.sin(PI * Math.min(1, u));
      if (u >= 1) continue;
      if (m.k === 'nod') T.nod += m.a * 0.13 * Math.sin(PI * Math.pow(u, 0.62));
      else if (m.k === 'yes') T.nod += m.a * 0.2 * (0.5 - 0.5 * Math.cos(4 * PI * Math.pow(u, 0.85))) * (1.15 - 0.6 * u);
      else if (m.k === 'shake') T.turn += m.a * 0.27 * Math.sin(5 * PI * u) * (1 - 0.55 * u) * Math.min(1, soft * 2);
      else if (m.k === 'tilt') T.tilt += m.a * 0.13 * bump(u, 0, 0.24, 0.62, 1);
      else if (m.k === 'lean') T.lean += m.a * 0.085 * bump(u, 0, 0.3, 0.5, 1);
      else if (m.k === 'up') T.nod -= m.a * 0.1 * soft;
      else if (m.k === 'sag') T.lean += m.a * 0.06 * soft;
      else {
        const s = m.k === 'handL' ? 'L' : 'R';
        l[s] = Math.max(l[s], m.a * bump(u, 0, 0.26, 0.48, 1));
      }
    }
    this.stirs = this.stirs.filter((m) => m.t < m.d);
  }
  rnd() {
    return Math.random();
  }
  /** bend a joint a little more, for this picture */
  add(n: BoneName, x = 0, y = 0, z = 0) {
    const c = this.P[n];
    if (c) {
      c[0] += x;
      c[1] += y;
      c[2] += z;
    } else this.P[n] = [x, y, z];
  }
  move(x: number, y: number, z: number) {
    const p = this.P;
    p.x! += x;
    p.y! += y;
    p.z! += z;
  }
  /** where the eyes go when there is nobody to look at, seen from between the feet */
  gaze(x: number, y: number, z: number, k: number) {
    const g = this.gz;
    if (k >= g.k) Object.assign(g, { x, y, z, k });
  }
  /** where the knees of somebody who sits are: x for the left one */
  knees() {
    const d = this.B.dim,
      a = this.rise();
    return { x: this.B.J.thL.x + 0.1 * d.th, y: this.seat - 0.015 * this.B.L.h + d.th * Math.sin(a), z: d.th * 0.985 * Math.cos(a) };
  }
  /** how far the knees of somebody who sits are above the hips, as an angle: the lower the seat, the higher the knees. 0 for feet that do not reach the floor */
  private rise() {
    const d = this.B.dim;
    return Math.asin(clamp((d.sh + d.foot - this.seat + this.floor) / d.th, 0, 0.86));
  }
  /** the floor in front of a seat, seen from the feet: lower than 0 at the edge of a pier */ floor = 0;
  /** `at`: what they point at, reach for, hold it out to */
  play(g: string, at: THREE.Vector3 | null = null) {
    /* these two are over before anybody notices them: they do not end what the hands are doing */
    if (g === 'nod') return this.stir('yes');
    if (g === 'shake') return this.stir('shake');
    this.gesture = g;
    this.goal = at;
    this.gt = 0;
  }
  private target(dt: number): P {
    const p: P = (this.P = {}),
      H = this.B.L.h,
      a = (n: BoneName, x = 0, y = 0, z = 0) => this.add(n, x, y, z);
    const t = this.t,
      sp = this.speed,
      kid = H < 1.56;
    p.x = p.y = p.z = 0;
    const br = Math.sin(t * (1.5 + this.tired * 3)) * (0.012 + this.tired * 0.03) * this.breathe;
    a('chest', -br * 1.4);
    a('spine', br * 0.4);
    a('clL', 0, 0, br * 1.2);
    a('clR', 0, 0, -br * 1.2);
    if (this.mode === 'loco') {
      const leg = this.B.dim.th + this.B.dim.sh,
        run = smooth(leg * 2.4, leg * 4.2, sp),
        wk = smooth(0.05, 0.6, sp),
        cr = this.crouch;
      const A = lerp(0.42, 0.82, run) * lerp(0.55, 1, smooth(0.3, leg * 1.9, sp)) * wk;
      const stride = Math.max(0.35, 4 * leg * Math.sin(Math.max(A, 0.18)) * lerp(0.95, 1.28, run));
      this.ph += (sp / stride) * TAU * dt;
      const f = this.ph,
        s = Math.sin(f),
        c = Math.cos(f);
      const nowS = Math.floor((f + PI * 0.45) / PI);
      if (nowS !== this.lastS) {
        this.lastS = nowS;
        if (sp > 0.3) this.stepCb?.(run);
      }
      for (const [k, sg] of [
        ['L', 1],
        ['R', -1],
      ] as const) {
        const ss = s * sg,
          cc = c * sg,
          sw = Math.max(0, cc);
        a(`th${k}`, -A * ss * 1.0 - run * 0.16 - 0.12 * sw * wk, 0, sg * 0.012);
        a(`sh${k}`, wk * (lerp(0.1, 0.24, run) + lerp(0.95, 1.55, run) * Math.pow(sw, 1.5)) + (ss > 0 ? 0.0 : 0.12 * -ss * wk));
        a(`ft${k}`, wk * (-0.22 * Math.max(0, ss) * sw + 0.42 * Math.max(0, -ss) * (0.4 + 0.6 * sw) - 0.1 * sw));
        a(`up${k}`, A * ss * lerp(0.75, 1.0, run) + run * 0.15, 0, sg * lerp(0.1, 0.16, run));
        a(`lo${k}`, -lerp(0.18, 1.45, run) - wk * 0.16 * Math.max(0, -ss));
        a(`ha${k}`, 0, 0, 0);
      }
      p.y = wk * H * (lerp(0.007, 0.02, run) * Math.cos(2 * f) - lerp(0.012, 0.03, run));
      a('hips', run * 0.07 + sp * 0.006, -0.1 * s * wk, 0.035 * c * wk);
      a('spine', run * 0.12, 0.09 * s * wk, -0.03 * c * wk);
      a('chest', run * 0.06, 0.12 * s * wk);
      a('neck', -run * 0.1, -0.05 * s * wk);
      a('head', -run * 0.12, -0.06 * s * wk);
      a('hips', 0, 0, clamp(-this.yawRate * 0.05 * wk, -0.16, 0.16));
      if (cr > 0.01) {
        p.y! -= cr * 0.2 * H;
        for (const [k] of [['L'], ['R']] as const) {
          a(`th${k}`, -1.05 * cr);
          a(`sh${k}`, 1.6 * cr);
          a(`ft${k}`, -0.5 * cr);
          a(`up${k}`, 0.1 * cr);
          a(`lo${k}`, -0.7 * cr);
        }
        a('hips', 0.34 * cr);
        a('spine', 0.26 * cr);
        a('chest', 0.12 * cr);
        a('neck', -0.32 * cr);
        a('head', -0.28 * cr);
      }
      const id = 1 - wk;
      if (id > 0.01) {
        const w = Math.sin(t * 0.43),
          w2 = Math.sin(t * 0.31 + 2);
        a('hips', 0, 0.05 * w2 * id, 0.028 * w * id);
        a('spine', 0, -0.03 * w2 * id, -0.03 * w * id);
        a('chest', 0, 0.02 * w * id);
        a('thL', -0.01, 0.05, 0.05 * id - 0.02 * w * id);
        a('thR', -0.05 * id, -0.08, -0.045 * id - 0.02 * w * id);
        a('shR', 0.09 * id);
        a('upL', 0.03, 0, 0.05 * id);
        a('upR', -0.02, 0, -0.05 * id);
        a('loL', -0.06 * id);
        a('loR', -0.09 * id);
      }
      if (this.deep > 0) {
        const d = this.deep;
        a('upL', 0, 0, 0.16 * d + 0.06 * Math.sin(t * 0.8) * d);
        a('upR', 0, 0, -0.16 * d - 0.06 * Math.sin(t * 0.8 + 1) * d);
        p.y! += d * 0.012 * Math.sin(t * 0.9);
      }
    } else if (this.mode === 'sit' || this.mode === 'drive') {
      p.y = this.mode === 'drive' ? -this.hipDrop : this.seat - this.B.J.hips.y;
      a('thL', -1.5, 0.1, 0.08);
      a('thR', -1.5, -0.1, -0.08);
      a('shL', 1.35);
      a('shR', 1.4);
      a('hips', -0.06);
      a('spine', 0.1);
      a('upL', -0.42, 0, 0.1);
      a('upR', -0.42, 0, -0.1);
      a('loL', -0.75);
      a('loR', -0.75);
      if (this.mode === 'drive') {
        a('upL', -0.55);
        a('upR', -0.55);
      } else this.sitting();
    } else if (this.mode === 'doze') {
      const w = Math.sin(t * 0.9) * 0.012,
        q = this.lean;
      p.y = this.seat - this.B.J.hips.y;
      a('thL', -1.42, 0.16, 0.05);
      a('thR', -1.38, -0.1, -0.05);
      a('shL', 1.2);
      a('shR', 1.3);
      a('hips', -0.22, 0, 0.05 * q);
      a('spine', 0.14 + w, 0, 0.1 * q);
      a('chest', 0.12 + w, 0, 0.1 * q);
      a('neck', 0.2, 0, 0.2 * q);
      a('head', 0.24 - w, 0.12 * q, 0.26 * q);
      a('upL', -0.32, 0.22, 0.02);
      a('upR', -0.3, -0.24, -0.02);
      a('loL', -0.95, 0.25);
      a('loR', -0.9, -0.3);
      this.sitting();
    } else if (this.mode === 'kneel') {
      p.y = -this.B.dim.sh * 0.98;
      a('thL', -1.5);
      a('shL', 1.5);
      a('thR', 0.02);
      a('shR', 1.52);
      a('ftR', 0.6);
      a('hips', 0.08);
      a('spine', 0.22);
      a('chest', 0.1);
      a('upL', -0.5, 0, 0.05);
      a('loL', -0.6);
      a('upR', -0.4, 0, -0.05);
      a('loR', -0.9);
      a('neck', 0.1);
    } else if (this.mode === 'curl') {
      p.y = 0.13 - this.B.J.hips.y;
      a('thL', -2.05, 0.05, 0.05);
      a('thR', -2.0, -0.05, -0.05);
      a('shL', 2.25);
      a('shR', 2.2);
      a('hips', -0.12);
      a('spine', 0.4);
      a('chest', 0.3);
      a('neck', 0.25);
      a('head', 0.2);
      a('upL', -1.05, 0.35, 0.1);
      a('upR', -1.05, -0.35, -0.1);
      a('loL', -1.35);
      a('loR', -1.35);
    } else if (this.mode === 'lie') {
      p.y = 0.12 - this.B.J.hips.y;
      a('hips', -PI / 2);
      a('upL', 0.1, 0, 0.3);
      a('upR', -0.6, 0, -0.2);
      a('loR', -1.2);
      a('thL', -0.1);
      a('thR', -0.3);
      a('shR', 0.5);
      a('neck', 0.25);
    } else if (this.mode === 'still') {
      const w = Math.sin(t * 0.55),
        w2 = Math.sin(t * 0.37 + 1);
      p.y = 0.004 * w;
      a('upL', 0.05, 0, 0.13 + 0.05 * w);
      a('upR', 0.03, 0, -0.13 - 0.05 * w2);
      a('loL', -0.28);
      a('loR', -0.24);
      a('head', 0.1, 0.06 * w2, 0.05 * w);
      a('neck', 0.1);
      a('spine', 0.04, 0, 0.02 * w);
      a('thL', 0, 0, 0.03);
      a('thR', 0, 0, -0.03);
    } else if (this.mode === 'float') {
      const w = Math.sin(t * 0.8);
      p.y = 0.25 * H + 0.03 * w;
      a('hips', 0.25);
      a('thL', 0.2 + 0.1 * w);
      a('thR', -0.15);
      a('shL', 0.5);
      a('shR', 0.7);
      a('ftL', 0.6);
      a('ftR', 0.6);
      a('upL', -0.5, 0, 0.9 + 0.1 * w);
      a('upR', -0.4, 0, -0.9 - 0.1 * w);
      a('loL', -0.4);
      a('loR', -0.4);
      a('neck', -0.2);
      a('head', -0.15);
    } else if (this.mode === 'bike') {
      const f = this.pedal;
      p.y = -this.hipDrop;
      a('hips', 0.42);
      a('spine', 0.28);
      a('chest', 0.08);
      a('neck', -0.34);
      a('head', -0.26);
      a('hips', 0, 0, 0.03 * Math.sin(f));
      for (const [k, sg] of [
        ['L', 1],
        ['R', -1],
      ] as const) {
        const s = Math.sin(f) * sg,
          c = Math.cos(f) * sg;
        a(`th${k}`, -1.62 - 0.34 * c, 0, sg * 0.03);
        a(`sh${k}`, 1.55 + 0.38 * c + 0.1 * s);
        a(`ft${k}`, 0.05 + 0.15 * s);
      }
    } else if (this.mode === 'held') {
      /* on somebody's arm: the legs hang on both sides of them, and swing a little */
      const w = 0.05 * Math.sin(t * 1.9);
      a('thL', -1.12 + w, 0.1, 0.42);
      a('thR', -1.08 - w, -0.1, -0.42);
      a('shL', 1.25 - w);
      a('shR', 1.2 + w);
      a('ftL', 0.45);
      a('ftR', 0.45);
      a('hips', 0.1);
      a('spine', 0.08);
      a('chest', 0.06);
    } else if (this.mode === 'crank') {
      a('spine', 0.25);
      a('hips', 0.1);
      a('thL', -0.35);
      a('shL', 0.3);
      a('thR', 0.25);
      a('shR', 0.2);
    }
    this.carrying(p, a);
    if (this.hunch > 0) {
      const h = this.hunch;
      a('spine', 0.16 * h);
      a('chest', 0.14 * h);
      a('neck', 0.05 * h);
      a('head', -0.1 * h);
      a('clL', 0, 0, 0.16 * h);
      a('clR', 0, 0, -0.16 * h);
      if (!this.carry) {
        a('upL', -0.35 * h, 0.4 * h, 0);
        a('upR', -0.35 * h, -0.4 * h, 0);
        a('loL', -1.05 * h);
        a('loR', -1.05 * h);
      }
    }
    this.took.L = this.took.R = 0;
    this.claim.L = this.claim.R = false;
    this.gestures(p, a, dt);
    this.holding();
    if (this.mode !== 'bike' && (this.talk > 0 || this.lift.L + this.lift.R > 0)) {
      /* the head is never quite still while somebody talks, and the hands come up on the words that matter (`stir`) */
      const q = this.talk * this.manner.head;
      a('head', 0.012 * Math.sin(t * 3.1) * q, 0.03 * Math.sin(t * 1.3) * q, 0.022 * Math.sin(t * 1.9) * q);
      a('spine', 0.02 * Math.sin(t * 0.9) * q, 0.03 * Math.sin(t * 0.7) * q);
      if ((this.mode === 'loco' && sp < 0.8 && !this.hunch) || this.mode === 'still' || this.mode === 'sit')
        for (const [k, sg] of SIDES) {
          if (this.holds[k] || (this.carry && this.kept[k]) || this.reach[k]) continue;
          const l = this.lift[k],
            m = this.manner.side,
            r = this.mode !== 'sit' && (m === 'both' || m === k) ? this.talk * Math.min(1, this.manner.hands * 1.4) : 0;
          a(`up${k}`, -0.1 * r - 0.5 * l, sg * 0.16 * l, sg * (0.03 * r + 0.13 * l));
          a(`lo${k}`, -0.34 * r - 1.0 * l, sg * 0.55 * l, 0);
          if (l > 0.22) this.limbs.hands[k].shape = SHAPES.tray;
        }
    }
    this.work(dt);
    return p;
  }
  /** the feet of somebody who sits stand on the floor, if they get that far */
  private sitting() {
    const d = this.B.dim,
      H = this.B.L.h,
      r = this.rise(),
      short = this.seat - this.floor - d.sh - d.foot;
    if (short > 0.06) return;
    const z = d.th * Math.cos(r) + 0.02 * H;
    for (const [s, k] of SIDES)
      this.limbs.foot(s, k * this.B.J.ftL.x * 1.25, this.floor, z + (s === 'L' ? 0.02 : -0.035) * H * (this.seed > 0.5 ? 1 : -1), {
        yaw: k * 0.16,
        /* a little too high: they reach the floor with the toes */
        pitch: clamp(short / 0.09) * 0.45,
      });
  }
  /** can the hands go on with it? */
  private free(J: Job) {
    const g = this.gesture,
      m = this.mode;
    return (
      (m === 'loco' ? this.crouch < 0.3 && !this.deep : m === 'sit' ? J.mode !== 'kneel' : m === J.mode) &&
      (J.calm || (!this.carry && !g && !this.reach.L && !this.reach.R)) &&
      (this.busy || m === (J.mode ?? 'loco')) &&
      this.hunch < 0.2 &&
      (J.walk || m !== 'loco' || this.speed < 0.12)
    );
  }
  private work(dt: number) {
    this.age += dt;
    const now = this.job && WORK[this.job.split(':')[0]],
      quick = this.age < 0.3,
      /* whoever has nothing to do stands the way they stand */
      m = this.mode,
      want = this.busy ?? (!this.calm ? null : m === 'loco' ? this.manner.stance && 'stand:' + this.manner.stance : m === 'sit' ? 'sit' : null);
    if (this.job !== want && (!now || quick || this.bk < 0.03)) {
      this.job = want && WORK[want.split(':')[0]] ? want : null;
      this.bk = 0;
      this.body = null;
      if (this.job) {
        const b = (this.body = new Body(this)),
          [k, w] = this.job.split(':');
        Object.assign(b, this.probe?.());
        this.floor = b.floor;
        b.kind = w || '';
        b.way = k === 'stand' || k === 'talk' ? w || wayOf(b, this.taken) : k === 'sit' && ['knees', 'lap', 'fore'].includes(w) ? w : '';
        if (k === 'sit' && b.way) b.kind = '';
        b.auto = !this.busy;
      } else this.busy = null;
      this.onJob?.();
    }
    const b = this.body;
    if (!b) return;
    const J = WORK[this.job!.split(':')[0]],
      on = this.job === want && this.free(J);
    this.bk = quick && on ? 1 : clamp(this.bk + clamp((on ? 1 : 0) - this.bk, -dt / 0.4, dt / 0.4));
    b.k = smooth(0, 1, this.bk);
    b.sit = this.mode === 'sit' || this.mode === 'doze';
    b.talk = damp(b.talk, this.talk > 0 ? 1 : 0, 6, dt);
    const was = b.walk;
    b.walk = this.mode === 'loco' ? smooth(0.08, 0.7, this.speed) : 0;
    /* they have come to a stop somewhere else */
    if (was > 0 && !b.walk && !b.auto) Object.assign(b, this.probe?.());
    b.near = this.near;
    b.tick(dt, J, on && this.talk <= 0 && b.walk < 0.2);
    if (b.k > 0) J.pose(b);
  }
  /** how much of each arm a gesture has taken */ private took = { L: 0, R: 0 };
  /** what the arms do with something somebody else made, at the height those were made for */
  private carrying(p: P, a: (n: BoneName, x?: number, y?: number, z?: number) => void) {
    const c = this.carry,
      own = known(this.holds.R) || known(this.holds.L);
    if (c === 'phone') {
      const q = this.side === 'L' ? -1 : 1;
      this.mute(p, `up${this.side}` as BoneName, `lo${this.side}` as BoneName, [-0.75, 0.55 * q, -0.32 * q], [-2.32, 0.1 * q, 0]);
      a('head', 0.02, 0, -0.07 * q);
    } else if (c === 'mic') this.mute(p, 'upR', 'loR', [-0.62, 0.45, -0.18], [-2.0, 0.1, 0]);
    else if (c === 'lantern' || c === 'bell') this.mute(p, 'upR', 'loR', [-0.72 - this.aim * 0.7, 0, -0.14], [-0.95 + this.aim * 0.4, 0, 0]);
    else if (own) return;
    else if (c === 'torch') {
      a('haR', 0.1);
      this.mute(p, 'upR', 'loR', [-0.62 - this.aim, 0.05, -0.1], [-0.92 + this.aim * 0.4, 0.1, 0]);
    } else if (c === 'deck') {
      this.mute(p, 'upL', 'loL', [-0.38, 0.35, 0.12], [-1.25, 0.2, 0]);
      this.mute(p, 'upR', 'loR', [-0.72 - 0.75 * this.aim, -0.1, -0.08], [-1.0 + 0.72 * this.aim, 0.1, 0]);
    } else if (c === 'loop') {
      this.mute(p, 'upR', 'loR', [-0.85, 0.12, -0.06], [-1.15, 0.2, 0]);
      this.mute(p, 'upL', 'loL', [-0.85, -0.12, 0.06], [-1.15, -0.2, 0]);
    }
  }
  /** the things that everybody in the story carries: the hands go where the thing wants them */
  private holding() {
    const c = this.carry,
      l = this.limbs,
      H = this.B.L.h,
      hs = l.hs,
      d = this.B.dim,
      J = this.B.J,
      up = this.aim,
      free = (s: Side) => 1 - this.took[s],
      put = (s: Side, ...o: [number, number, number, Reach]) => {
        this.kept[s] = true;
        if (!this.claim[s]) l.hand(s, ...o);
      },
      /* the arms go on swinging a little while they walk */
      sw = this.mode === 'loco' ? 0.012 * H * Math.sin(this.ph) * smooth(0.3, 2, this.speed) : 0;
    this.kept.L = this.kept.R = false;
    if (this.B.L.blanket && !c)
      /* the blanket is held together from inside */
      for (const [s, k] of SIDES)
        if (!this.holds[s] && !this.reach[s])
          put(s, k * 0.026 * H, (s === 'L' ? 0.672 : 0.655) * H, (0.125 + (this.B.L.belly || 0) * 0.6) * H + (s === 'L' ? 0.012 : 0), {
            on: 'chest',
            at: 'palm',
            f: [-k * 0.8, 0.45, 0.1],
            n: [-k * 0.35, 0, -1],
            el: [-k * 0.15, -1, -0.06],
            hand: 'fist',
            w: free(s),
          });
    if (c === 'phone') {
      this.kept[this.side] = true;
      if (!this.claim[this.side]) this.earpiece(this.side, free(this.side));
    } else if (c === 'torch' && known(this.holds.R)) {
      const fork = this.holds.R === 'fork';
      put('R', (-0.118 + 0.02 * up) * H, (0.54 + 0.19 * up) * H + sw * 0.4, (0.17 + 0.07 * up) * H + sw, {
        on: 'chest',
        h: fork ? [0.1, 1, 0.45] : [0.02, -0.12 + 0.9 * up, 1],
        n: [1, 0, 0],
        el: [-0.35, -1, -0.5],
        w: free('R'),
      });
    } else if (c === 'deck' && known(this.holds.L)) {
      const y = 0.515 * H,
        z = Math.max(d.front(y + 0.03 * H), d.front(y + 0.1 * H)) + 0.075;
      put('L', 0.015 * H, y, z, { on: 'chest', at: 'palm', f: [-1, 0, 0.12], n: [0, 0.94, -0.34], el: [0.5, -1, -0.25], w: free('L') });
      if (up > 0.02 || this.holds.R)
        put('R', (-0.1 + 0.05 * up) * H, (0.56 + 0.25 * up) * H, z + (0.03 + 0.2 * up) * H + sw, {
          on: 'chest',
          h: [0.05, 0.25 - 0.1 * up, 1],
          n: [1, 0.15, 0],
          el: [-0.4, -1, -0.4],
          w: free('R'),
        });
      /* the other hand lies on the keys */ else
        put('R', -0.03 * H, y + 0.165, z - 0.035, {
          on: 'chest',
          at: 'tips',
          f: [0.75, -0.62, -0.1],
          n: [0, -0.45, -0.9],
          hand: 'claw',
          el: [-0.7, -0.7, -0.2],
          w: free('R') * (1 - smooth(0.4, 2.2, this.speed)),
        });
    } else if (c === 'loop' && known(this.holds.R)) {
      put('R', -0.03 * H, (0.63 + 0.1 * up) * H, (0.2 + 0.03 * up) * H, {
        on: 'chest',
        h: [0.06, 1, 0.3],
        n: [1, 0, -0.1],
        el: [-0.6, -1, -0.2],
        w: free('R'),
      });
      if (!this.holds.L)
        put('L', J.haR.x + 0.0105 * hs + 0.017, J.haR.y - 0.046 * hs, J.haR.z - 0.085, {
          on: 'haR',
          h: [0, 0, 1],
          n: [-1, 0, 0],
          r: 0.017,
          el: [0.6, -1, -0.2],
          w: free('L'),
        });
    } else if (c === 'bikepush') {
      /* one hand on each end of the bar, the bicycle on the left */
      const y = Math.min(0.56 * H, 0.9);
      put('L', 0.4, y, 0.36, { h: [-1, 0, 0.1], f: [0.1, -0.5, 1], r: 0.015, w: free('L') });
      put('R', -0.02, y, 0.38, { h: [1, 0, 0.1], f: [0.1, -0.5, 1], r: 0.015, w: free('R') });
    }
  }
  /** a hand holds a receiver to the ear */
  earpiece(s: Side, w = 1) {
    const q = s === 'L' ? -1 : 1,
      e = this.B.dim.ear,
      h = this.B.J.head,
      H = this.B.L.h;
    this.limbs.hand(s, h.x - q * (e[0] + 0.03 * H), h.y + e[1] - 0.04 * H, h.z + e[2] + 0.026 * H, {
      on: 'head',
      h: [0, 0.93, -0.36],
      n: [q, 0, -0.25],
      r: 0.0155,
      el: [-q * 0.75, -1, 0.35],
      w,
    });
  }
  private mute(p: P, u: BoneName, l: BoneName, U: [number, number, number], L: [number, number, number]) {
    this.took[u[2] as Side] = this.gk;
    const o = p[u] || [0, 0, 0];
    p[u] = [U[0] + o[0] * 0.12, U[1], U[2]];
    p[l] = [...L];
  }
  private gk = 0;
  private gestures(p: P, a: (n: BoneName, x?: number, y?: number, z?: number) => void, dt: number) {
    const g = this.gesture,
      t = this.gt,
      G = GESTURES[g];
    if (!g) return;
    if (!G) {
      /* the two that shake something somebody else has put into the hand */
      const d = g === 'ring' ? 0.9 : 99;
      this.gk = smooth(0, 0.25, t) * smooth(d, d - 0.35, t);
      if (g === 'ring') this.mute(p, 'upR', 'loR', [-1.35, 0, -0.2], [-0.7 + 0.5 * Math.sin(t * 24) * this.gk, 0, 0]);
      else if (g === 'type') {
        this.limbs.hands.L.shape = this.limbs.hands.R.shape = SHAPES.claw;
        this.mute(p, 'upL', 'loL', [-0.75, 0.1, 0.08], [-0.85 + 0.06 * Math.sin(this.t * 13), 0, 0]);
        this.mute(p, 'upR', 'loR', [-0.75, -0.1, -0.08], [-0.85 + 0.06 * Math.sin(this.t * 11 + 1), 0, 0]);
      }
      if (t > d || (g !== 'ring' && g !== 'type')) this.gesture = '';
      return;
    }
    const b = (this.gb ??= new Body(this)),
      d = G.d ?? 1e9,
      end = d - (G.out ?? 0.35),
      H = this.holds,
      at =
        this.goal ??
        (g === 'point' && this.lookW && this.lookW.distanceTo(v2.setFromMatrixPosition(this.B.root.matrixWorld)) > 1.4 ? this.lookW : null);
    b.short = true;
    b.goal = null;
    if (at) {
      this.B.root.updateWorldMatrix(true, false);
      const q = this.B.root.worldToLocal(v2.copy(at));
      b.goal = [q.x, q.y, q.z];
    }
    if (t <= dt * 1.5 || b.kind !== g) {
      b.kind = g;
      const x = b.goal?.[0] ?? 0,
        full = G.full && !!H.L !== !!H.R;
      b.side = this.pair
        ? this.pair.hand(this)
        : full
          ? H.L
            ? 'L'
            : 'R'
          : H.R && !H.L
            ? 'L'
            : !H.L && !H.R && x > 0.14 && G.hands === 'one' && b.goal![2] < 1.7 * x
              ? 'L'
              : 'R';
    }
    b.T = b.t = t;
    b.dt = dt;
    b.k = this.gk = smooth(0, G.in ?? 0.25, t) * (1 - smooth(end, d, t));
    b.sit = this.mode === 'sit' || this.mode === 'doze';
    for (const s of ['L', 'R'] as const) {
      b.free[s] = G.hands !== 'none' && (G.hands === 'both' || s === b.side) && (!!G.full || !H[s]) && !this.reach[s] && t < end;
      if (b.free[s]) this.claim[s] = true;
    }
    G.pose(b, t);
    if (t > d) this.gesture = '';
  }
  update(dt: number, root: THREE.Object3D) {
    this.t += dt;
    this.gt += dt;
    const L = this.limbs;
    L.dt = dt;
    L.next();
    this.chew = this.murmur = this.shut = 0;
    this.gz.k = 0;
    this.stirring(dt);
    const tg = this.target(dt),
      B = this.B.bones,
      k = 1 - Math.exp(-this.k * dt),
      fast = 1 - Math.exp(-22 * dt);
    const loco = this.mode === 'loco' || this.mode === 'bike' ? fast : k;
    /* whoever has only just come into the world is there already */
    const born = this.age < 0.25;
    this.x = born ? tg.x || 0 : lerp(this.x, tg.x || 0, k);
    this.y = born ? tg.y || 0 : lerp(this.y, tg.y || 0, loco);
    this.z = born ? tg.z || 0 : lerp(this.z, tg.z || 0, k);
    const cur = this.cur;
    for (const n of BENDS) {
      const c = cur[n],
        q = tg[n] || ZERO,
        kk = n[0] === 't' || n[0] === 's' || n[0] === 'f' || n === 'hips' ? loco : k;
      c[0] += (q[0] - c[0]) * kk;
      c[1] += (q[1] - c[1]) * kk;
      c[2] += (q[2] - c[2]) * kk;
      B[n].rotation.set(c[0], c[1], c[2]);
    }
    B.hips.position.set(this.x, this.B.J.hips.y + this.y, this.B.J.hips.z + this.z);
    const T = this.top;
    B.neck.rotation.x += T.nod * 0.35;
    B.head.rotation.x += T.nod * 0.65;
    B.neck.rotation.y += T.turn * 0.4;
    B.head.rotation.y += T.turn * 0.6;
    B.head.rotation.z += T.tilt * 0.75;
    B.neck.rotation.z += T.tilt * 0.35;
    B.spine.rotation.x += T.lean * 0.6;
    B.chest.rotation.x += T.lean * 0.4;
    // what they look at, and the face
    let to: THREE.Vector3 | null = null,
      on = 0;
    if (this.lookW) {
      root.updateWorldMatrix(true, false);
      to = root.worldToLocal(v1.copy(this.lookW));
      on = this.lookK;
    } else if (this.gz.k > 0.01) {
      to = v1.set(this.gz.x, this.gz.y, this.gz.z);
      on = this.gz.k;
    }
    this.face.look(to, on, dt, this, born);
    this.face.tick(dt, this, born);
    // arms and legs that go somewhere, last
    for (const s of ['L', 'R'] as const) {
      const T = this.reach[s];
      if (!T) continue;
      root.updateWorldMatrix(true, false);
      root.worldToLocal(v1.copy(T));
      L.hand(s, v1.x, v1.y, v1.z, { hand: 'hook', k: 14 });
    }
    L.posed();
    L.solveArms(dt, this.grips);
    L.solveLegs(dt);
  }
}
/** the joints a pose is made of: not the face, not the fingers */
const BENDS = BN.filter((n) => !/^(eye|lid|ll|ck|jaw|brow|m[UDLR]$|ix|iy|gx|gy|tm)/.test(n)),
  ZERO: [number, number, number] = [0, 0, 0];
