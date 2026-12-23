import * as THREE from 'three';
import { TAU, PI, clamp, damp, lerp, smooth, wrapA } from '../core/util';
import { known } from './props';
import type { Built, BoneName } from './character';
import { BN } from './character';
import { Limbs, SHAPES, type Side } from './limbs';
import { Body, WORK, wayOf, type Job } from './work';
type P = Partial<Record<BoneName, [number, number, number]>> & { x?: number; y?: number; z?: number };
export type Expr = 'neutral' | 'happy' | 'sad' | 'scared' | 'angry' | 'surprised' | 'worried' | 'smirk' | 'still' | 'asleep';
const EX: Record<Expr, { bi: number; bo: number; lid: number; smile: number; open: number }> = {
  neutral: { bi: 0, bo: 0, lid: 0, smile: 0, open: 0 },
  happy: { bi: 0.1, bo: 0.15, lid: 0.12, smile: 1, open: 0.12 },
  smirk: { bi: -0.1, bo: 0.3, lid: 0.18, smile: 0.55, open: 0 },
  sad: { bi: 0.75, bo: -0.35, lid: 0.28, smile: -0.8, open: 0 },
  worried: { bi: 0.6, bo: 0, lid: 0, smile: -0.4, open: 0 },
  scared: { bi: 0.85, bo: 0.55, lid: -0.35, smile: -0.5, open: 0.3 },
  angry: { bi: -0.9, bo: 0.3, lid: 0.16, smile: -0.5, open: 0 },
  surprised: { bi: 0.8, bo: 0.9, lid: -0.4, smile: 0, open: 0.45 },
  still: { bi: 0, bo: 0, lid: 0.35, smile: -0.1, open: 0 },
  asleep: { bi: 0.12, bo: -0.1, lid: 2.1, smile: 0.12, open: 0.03 },
};
const v1 = new THREE.Vector3();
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
  mode: 'loco' | 'sit' | 'bike' | 'drive' | 'kneel' | 'lie' | 'still' | 'float' | 'crank' | 'curl' | 'doze' = 'loco';
  /** which way a sleeper leans */ lean = 0;
  /** height of the hip joint above the floor when sitting: a chair by default */ seat = 0.52;
  carry: '' | 'torch' | 'deck' | 'phone' | 'mic' | 'lantern' | 'bell' | 'loop' | 'bikepush' = '';
  gesture = '';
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
  blinkT = 2;
  blink = 0;
  face = { bi: 0, bo: 0, lid: 0, smile: 0, open: 0 };
  yawRate = 0;
  eye = [0, 0];
  k = 11;
  hipDrop = 0;
  stepCb: ((s: number) => void) | null = null;
  private lastS = 0;
  constructor(public B: Built) {
    for (const n of BN) this.cur[n] = [0, 0, 0];
    this.limbs = new Limbs(B);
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
    const d = this.B.dim;
    return { x: this.B.J.thL.x + 0.1 * d.th, y: this.seat - 0.015 * this.B.L.h, z: d.th * 0.985 };
  }
  play(g: string) {
    this.gesture = g;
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
      }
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
    this.gestures(p, a);
    this.holding();
    if (this.talk > 0 && this.mode !== 'bike') {
      const q = this.talk;
      a('head', 0.05 * Math.sin(t * 5.3) * q, 0.06 * Math.sin(t * 2.1) * q, 0.03 * Math.sin(t * 3.3) * q);
      if (this.mode === 'loco' && sp < 0.4 && !this.hunch) {
        const w = Math.sin(t * 2.3),
          w2 = Math.sin(t * 1.7 + 1);
        if (this.carry !== 'deck' && this.carry !== 'loop') {
          a('upL', (-0.22 - 0.16 * w) * q, 0.1 * w2 * q, 0.05 * q);
          a('loL', (-0.62 - 0.3 * w2) * q);
        }
        if (!this.carry) {
          a('upR', (-0.14 - 0.12 * w2) * q, 0, -0.04 * q);
          a('loR', (-0.42 - 0.26 * w) * q);
        }
      }
    }
    this.work(dt);
    return p;
  }
  /** can the hands go on with it? */
  private free(J: Job) {
    const g = this.gesture,
      m = this.mode;
    return (
      (m === 'loco' ? this.crouch < 0.3 && !this.deep : m === 'sit' ? J.mode !== 'kneel' : m === J.mode) &&
      !this.carry &&
      !(g && !['nod', 'shake'].includes(g)) &&
      !this.reach.L &&
      !this.reach.R &&
      this.hunch < 0.2 &&
      (J.walk || m !== 'loco' || this.speed < 0.12)
    );
  }
  private work(dt: number) {
    this.age += dt;
    const now = this.job && WORK[this.job.split(':')[0]],
      quick = this.age < 0.3;
    if (this.job !== this.busy && (!now || quick || this.bk < 0.03)) {
      this.job = this.busy && WORK[this.busy.split(':')[0]] ? this.busy : null;
      this.bk = 0;
      this.body = null;
      if (this.job) {
        const b = (this.body = new Body(this)),
          [k, w] = this.job.split(':');
        Object.assign(b, this.probe?.());
        b.kind = w || '';
        b.way = k === 'stand' || k === 'talk' ? w || wayOf(b, this.taken) : k === 'sit' && ['knees', 'lap', 'fore'].includes(w) ? w : '';
        if (k === 'sit' && b.way) b.kind = '';
      } else this.busy = null;
      this.onJob?.();
    }
    const b = this.body;
    if (!b) return;
    const J = WORK[this.job!.split(':')[0]],
      on = this.job === this.busy && this.free(J);
    this.bk = quick && on ? 1 : clamp(this.bk + clamp((on ? 1 : 0) - this.bk, -dt / 0.4, dt / 0.4));
    b.k = smooth(0, 1, this.bk);
    b.sit = this.mode === 'sit' || this.mode === 'doze';
    b.talk = damp(b.talk, this.talk > 0 ? 1 : 0, 6, dt);
    const was = b.walk;
    b.walk = this.mode === 'loco' ? smooth(0.08, 0.7, this.speed) : 0;
    /* they have come to a stop somewhere else */
    if (was > 0 && !b.walk) Object.assign(b, this.probe?.());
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
      /* the arms go on swinging a little while they walk */
      sw = this.mode === 'loco' ? 0.012 * H * Math.sin(this.ph) * smooth(0.3, 2, this.speed) : 0;
    if (c === 'phone') this.earpiece(this.side, free(this.side));
    else if (c === 'torch' && known(this.holds.R)) {
      const fork = this.holds.R === 'fork';
      l.hand('R', (-0.118 + 0.02 * up) * H, (0.54 + 0.19 * up) * H + sw * 0.4, (0.17 + 0.07 * up) * H + sw, {
        on: 'chest',
        h: fork ? [0.1, 1, 0.45] : [0.02, -0.12 + 0.9 * up, 1],
        n: [1, 0, 0],
        el: [-0.35, -1, -0.5],
        w: free('R'),
      });
    } else if (c === 'deck' && known(this.holds.L)) {
      const y = 0.515 * H,
        z = Math.max(d.front(y + 0.03 * H), d.front(y + 0.1 * H)) + 0.075;
      l.hand('L', 0.015 * H, y, z, { on: 'chest', at: 'palm', f: [-1, 0, 0.12], n: [0, 0.94, -0.34], el: [0.5, -1, -0.25], w: free('L') });
      if (up > 0.02 || this.holds.R)
        l.hand('R', (-0.1 + 0.05 * up) * H, (0.56 + 0.25 * up) * H, z + (0.03 + 0.2 * up) * H + sw, {
          on: 'chest',
          h: [0.05, 0.25 - 0.1 * up, 1],
          n: [1, 0.15, 0],
          el: [-0.4, -1, -0.4],
          w: free('R'),
        });
      /* the other hand lies on the keys */ else
        l.hand('R', -0.03 * H, y + 0.165, z - 0.035, {
          on: 'chest',
          at: 'tips',
          f: [0.75, -0.62, -0.1],
          n: [0, -0.45, -0.9],
          hand: 'claw',
          el: [-0.7, -0.7, -0.2],
          w: free('R') * (1 - smooth(0.4, 2.2, this.speed)),
        });
    } else if (c === 'loop' && known(this.holds.R)) {
      l.hand('R', -0.03 * H, (0.63 + 0.1 * up) * H, (0.2 + 0.03 * up) * H, {
        on: 'chest',
        h: [0.06, 1, 0.3],
        n: [1, 0, -0.1],
        el: [-0.6, -1, -0.2],
        w: free('R'),
      });
      if (!this.holds.L)
        l.hand('L', J.haR.x + 0.0105 * hs + 0.017, J.haR.y - 0.046 * hs, J.haR.z - 0.085, {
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
      l.hand('L', 0.4, y, 0.36, { h: [-1, 0, 0.1], f: [0.1, -0.5, 1], r: 0.015, w: free('L') });
      l.hand('R', -0.02, y, 0.38, { h: [1, 0, 0.1], f: [0.1, -0.5, 1], r: 0.015, w: free('R') });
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
  private gestures(p: P, a: (n: BoneName, x?: number, y?: number, z?: number) => void) {
    const g = this.gesture,
      t = this.gt;
    if (!g) return;
    this.gk = smooth(0, 0.25, t) * smooth(LONG[g] ?? 1e3, (LONG[g] ?? 1e3) - 0.35, t);
    const w = (d: number) => smooth(0, 0.25, t) * smooth(d, d - 0.35, t),
      F = FINGERS[g];
    if (F) {
      this.limbs.hands.R.shape = SHAPES[F[0]];
      if (F[1]) this.limbs.hands.L.shape = SHAPES[F[1]];
    }
    let d = 1.4,
      k: number;
    switch (g) {
      case 'nod':
        d = 0.9;
        a('head', 0.24 * Math.sin(clamp(t / d) * PI * 4) * w(d));
        break;
      case 'shake':
        d = 1.1;
        a('head', 0, 0.36 * Math.sin(clamp(t / d) * PI * 5) * w(d));
        break;
      case 'shrug':
        d = 1.3;
        k = w(d);
        a('clL', 0, 0, 0.3 * k);
        a('clR', 0, 0, -0.3 * k);
        a('upL', -0.2 * k, 0, 0.35 * k);
        a('upR', -0.2 * k, 0, -0.35 * k);
        a('loL', -1.0 * k, 0.5 * k);
        a('loR', -1.0 * k, -0.5 * k);
        a('head', 0, 0, 0.12 * k);
        break;
      case 'point':
        d = 2.2;
        k = w(d);
        this.mute(p, 'upR', 'loR', [-1.42 * k, -0.05, -0.12], [-0.12, 0, 0]);
        break;
      case 'wave':
        d = 2;
        k = w(d);
        this.mute(p, 'upR', 'loR', [-0.4 * k, 0, -2.35 * k], [-0.35 * k, 0, 0.45 * k * Math.sin(t * 11)]);
        break;
      case 'reach':
        d = 1.1;
        k = w(d);
        a('spine', 0.18 * k);
        this.mute(p, 'upR', 'loR', [-1.05 * k, 0.1, -0.05], [-0.45 * k, 0, 0]);
        break;
      case 'low':
        d = 1.4;
        k = w(d);
        a('spine', 0.55 * k);
        a('hips', 0.35 * k);
        a('thL', -0.75 * k);
        a('shL', 0.95 * k);
        a('thR', -0.75 * k);
        a('shR', 0.95 * k);
        p.y! -= 0.11 * this.B.L.h * k;
        this.mute(p, 'upR', 'loR', [-0.95 * k, 0.1, 0], [-0.3 * k, 0, 0]);
        break;
      case 'cover':
        d = 3;
        k = w(d);
        this.mute(p, 'upR', 'loR', [-1.35 * k, 0.35, -0.55 * k], [-2.35 * k, 0, 0]);
        this.mute(p, 'upL', 'loL', [-1.35 * k, -0.35, 0.55 * k], [-2.35 * k, 0, 0]);
        a('neck', 0.2 * k);
        a('spine', 0.2 * k);
        break;
      case 'pull':
        d = 1.6;
        k = Math.sin(clamp(t / d) * PI);
        this.mute(p, 'upR', 'loR', [-2.75 + 1.6 * k, 0.1, -0.1], [-0.35 - 1.0 * k, 0, 0]);
        this.mute(p, 'upL', 'loL', [-2.6 + 1.5 * k, -0.1, 0.1], [-0.4 - 1.0 * k, 0, 0]);
        a('spine', 0.35 * k);
        a('hips', 0.2 * k);
        a('thL', -0.5 * k);
        a('thR', -0.5 * k);
        a('shL', 0.8 * k);
        a('shR', 0.8 * k);
        p.y! -= 0.07 * this.B.L.h * k;
        break;
      case 'hug':
        d = 99;
        k = smooth(0, 0.4, t);
        this.mute(p, 'upL', 'loL', [-1.15 * k, 0.1, 0.32 * k], [-0.75 * k, -0.75 * k, 0]);
        this.mute(p, 'upR', 'loR', [-1.15 * k, -0.1, -0.32 * k], [-0.75 * k, 0.75 * k, 0]);
        a('neck', 0.18 * k);
        a('head', 0.1 * k, 0.25 * k);
        break;
      case 'cross':
        d = 99;
        k = smooth(0, 0.4, t);
        this.mute(p, 'upL', 'loL', [-0.55 * k, 0.55 * k, 0.12], [-1.5 * k, 0.6 * k, 0]);
        this.mute(p, 'upR', 'loR', [-0.62 * k, -0.55 * k, -0.12], [-1.45 * k, -0.6 * k, 0]);
        break;
      case 'hips':
        d = 99;
        k = smooth(0, 0.4, t);
        this.mute(p, 'upL', 'loL', [0.25 * k, 0, 0.75 * k], [-1.0 * k, 0, -1.25 * k]);
        this.mute(p, 'upR', 'loR', [0.25 * k, 0, -0.75 * k], [-1.0 * k, 0, 1.25 * k]);
        break;
      case 'chin':
        d = 3.4;
        k = w(d);
        this.mute(p, 'upR', 'loR', [-0.8 * k, 0.45, -0.15], [-2.2 * k, 0, 0]);
        a('neck', 0.12 * k);
        break;
      case 'hold':
        d = 99;
        k = smooth(0, 0.3, t);
        this.mute(p, 'upR', 'loR', [-0.75 * k, -0.15, -0.1], [-0.55 * k, 0, 0]);
        break; // hand out to someone
      case 'flinch':
        d = 1;
        k = w(d);
        a('spine', -0.2 * k);
        a('chest', -0.12 * k);
        this.mute(p, 'upR', 'loR', [-1.1 * k, 0.3, -0.5 * k], [-1.7 * k, 0, 0]);
        this.mute(p, 'upL', 'loL', [-0.7 * k, -0.2, 0.5 * k], [-1.4 * k, 0, 0]);
        break;
      case 'yell':
        d = 1.8;
        k = w(d);
        this.mute(p, 'upR', 'loR', [-1.05 * k, 0.45, -0.45 * k], [-2.05 * k, 0, 0]);
        this.mute(p, 'upL', 'loL', [-1.05 * k, -0.45, 0.45 * k], [-2.05 * k, 0, 0]);
        a('chest', -0.14 * k);
        a('neck', -0.12 * k);
        break;
      case 'type':
        d = 99;
        this.mute(p, 'upL', 'loL', [-0.75, 0.1, 0.08], [-0.85 + 0.06 * Math.sin(this.t * 13), 0, 0]);
        this.mute(p, 'upR', 'loR', [-0.75, -0.1, -0.08], [-0.85 + 0.06 * Math.sin(this.t * 11 + 1), 0, 0]);
        break;
      case 'ring':
        d = 0.9;
        k = w(d);
        this.mute(p, 'upR', 'loR', [-1.35, 0, -0.2], [-0.7 + 0.5 * Math.sin(t * 24) * k, 0, 0]);
        break;
      case 'offer':
        d = 2.6;
        k = w(d);
        this.mute(p, 'upR', 'loR', [-0.95 * k, 0, -0.05], [-0.45 * k, 0, 0]);
        this.mute(p, 'upL', 'loL', [-0.95 * k, 0, 0.05], [-0.45 * k, 0, 0]);
        break;
    }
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
    // look-at: split between chest, neck, head and eyes
    let ly = 0,
      lp = 0,
      on = 0;
    if (this.lookW) {
      root.updateWorldMatrix(true, false);
      v1.copy(this.lookW);
      root.worldToLocal(v1);
      v1.y -= this.B.J.head.y + this.y + this.B.hh * 0.3;
      const yaw = Math.atan2(v1.x, v1.z),
        d = Math.hypot(v1.x, v1.z);
      if (Math.abs(yaw) < 2.2) {
        ly = clamp(yaw, -1.25, 1.25);
        lp = clamp(-Math.atan2(v1.y, d), -0.6, 0.6);
        on = this.lookK;
      }
    } else if (this.gz.k > 0.01) {
      const g = this.gz,
        y = g.y - (this.B.J.head.y + this.y + this.B.hh * 0.3),
        z = g.z - this.z - (1 - Math.cos(cur.hips[0] + cur.spine[0])) * 0.1,
        d = Math.hypot(g.x - this.x, z);
      ly = clamp(Math.atan2(g.x - this.x, z), -1.25, 1.25);
      lp = clamp(-Math.atan2(y, d) * 0.8 - (cur.hips[0] + cur.spine[0] + cur.chest[0]) * 0.7, -0.7, 0.62);
      on = g.k;
    }
    this.eye[0] = damp(this.eye[0], ly * on, 7, dt);
    this.eye[1] = damp(this.eye[1], lp * on, 7, dt);
    const [ey, ep] = this.eye;
    B.chest.rotation.y += ey * 0.14;
    B.neck.rotation.y += ey * 0.3;
    B.neck.rotation.x += ep * 0.3;
    B.head.rotation.y += ey * 0.38;
    B.head.rotation.x += ep * 0.4;
    const sac = Math.floor(this.t * 0.7) * 12.9898,
      sx = Math.sin(sac) * 0.5 * 0.09,
      sy = Math.cos(sac * 1.7) * 0.5 * 0.05;
    for (const e of ['eyeL', 'eyeR'] as const) B[e].rotation.set(clamp(ep * 0.35 + sy, -0.35, 0.35), clamp(ey * 0.3 + sx, -0.5, 0.5), 0);
    // face
    const X = EX[this.expr],
      F = this.face,
      fk = 1 - Math.exp(-9 * dt);
    for (const q in F) (F as any)[q] += ((X as any)[q] - (F as any)[q]) * fk;
    this.blinkT -= dt;
    if (this.blinkT < 0) {
      this.blink = 1;
      this.blinkT = this.expr === 'still' ? 9 : 1.6 + Math.random() * 3.6;
    }
    this.blink = Math.max(0, this.blink - dt * 7.5);
    const bl = Math.sin(Math.min(1, this.blink) * PI),
      hh = this.B.hh;
    const lid = clamp(F.lid * 0.5 - ep * -0.25 + bl * 1.02 + (this.mode === 'lie' && this.expr === 'neutral' ? 1 : 0) + this.shut, -0.3, 1.02);
    B.lidL.rotation.x = lid;
    B.lidR.rotation.x = lid;
    const J = this.B.J;
    for (const [n, s] of [
      ['browL', 1],
      ['browR', -1],
    ] as const) {
      B[n].position.y = J[n].y - J.head.y + (F.bi * 0.4 + F.bo * 0.5) * 0.045 * hh;
      B[n].rotation.z = s * (F.bo - F.bi) * -0.3 * -1;
    }
    const mo = clamp(
      F.open +
        this.chew +
        this.murmur * (0.12 + 0.3 * Math.abs(Math.sin(this.t * 8.3) * Math.sin(this.t * 5.2 + 1))) +
        this.talk * (0.35 + 0.45 * Math.abs(Math.sin(this.t * 9.7) * Math.sin(this.t * 6.1 + 1))) * (0.55 + 0.45 * Math.sin(this.t * 2.3)),
      0,
      1.1,
    );
    B.mU.position.y = J.mU.y - J.head.y + mo * 0.012 * hh;
    B.mD.position.y = J.mD.y - J.head.y - mo * 0.072 * hh;
    B.mD.position.z = J.mD.z - J.head.z - mo * 0.016 * hh;
    for (const [n, s] of [
      ['mL', 1],
      ['mR', -1],
    ] as const) {
      B[n].position.y = J[n].y - J.head.y + F.smile * 0.03 * hh - mo * 0.018 * hh;
      B[n].position.x = J[n].x - J.head.x + s * (F.smile * 0.018 - mo * 0.02) * hh;
      B[n].position.z = J[n].z - J.head.z - Math.max(0, F.smile) * 0.012 * hh;
    }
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
/** how long the gestures take that end by themselves */
const LONG: Record<string, number> = {
  point: 2.2,
  wave: 2,
  reach: 1.1,
  low: 1.4,
  cover: 3,
  pull: 1.6,
  chin: 3.4,
  flinch: 1,
  yell: 1.8,
  ring: 0.9,
  offer: 2.6,
};
/** what the fingers do in a gesture: the right hand, the left hand */
const FINGERS: Record<string, string[]> = {
  point: ['point'],
  wave: ['spread'],
  reach: ['clasp'],
  low: ['clasp'],
  cover: ['flat', 'flat'],
  hug: ['flat', 'flat'],
  offer: ['tray', 'tray'],
  hold: ['tray'],
  yell: ['clasp', 'clasp'],
  shrug: ['spread', 'spread'],
  flinch: ['spread', 'spread'],
  chin: ['pinch'],
  type: ['claw', 'claw'],
  pull: ['fist', 'fist'],
};
/** the joints a pose is made of: not the face, not the fingers */
const BENDS = BN.filter((n) => !/^(eye|lid|brow|m[UDLR]$|ix|iy|gx|gy|tm)/.test(n)),
  ZERO: [number, number, number] = [0, 0, 0];
