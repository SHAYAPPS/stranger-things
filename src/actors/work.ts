// What hands do all day: the long jobs behind `actor.busy('sweep')`. One entry per job, laid over the way somebody stands or sits.
// A job is a function that is asked for every picture: where are the hands now, where do they look. `b.t` is the time spent working: it stands
// still during the small breaks, and while somebody walks, talks or makes a gesture. Places are in metres from between the feet (see limbs.ts).
import * as THREE from 'three';
import type { Anim } from './anim';
import type { BoneName } from './character';
import type { Reach, Side } from './limbs';
import { known } from './props';
import { clamp, damp, lerp, PI, smooth } from '../core/util';

type Things = Record<string, [thing: string, where: Side | BoneName | 'root']>;
export interface Job {
  /** what it needs: a name for it here, the thing (props.ts), and where it is: in a hand, on a bone, or 'root' for something the job moves itself.
   * What stands behind the colon in 'carry:pie' takes the place of the first of them, unless `things` is a function and decides for itself */
  things?: Things | ((b: Body) => Things);
  /** sits or kneels by itself */ mode?: 'sit' | 'doze' | 'kneel';
  /** goes on while they walk: what is in the hands stays there */ walk?: boolean;
  /** a way to stand or sit: a gesture takes the arms and leaves the rest as it is */ calm?: boolean;
  /** seconds between two small breaks, and how long one is (0: none) */ rest?: [number, number, number];
  pose(b: Body): void;
}
type V3 = [number, number, number];
const v = new THREE.Vector3(),
  between = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
/** both sides: [name, 1 for the left and -1 for the right] */
export const SIDES: [Side, number][] = [
  ['L', 1],
  ['R', -1],
];
const S = SIDES;
/** up at a, down again at d, with soft edges */
export const bump = (x: number, a: number, b: number, c: number, d: number) => smooth(a, b, x) * (1 - smooth(c, d, x));
const cyc = (t: number, T: number) => (((t / T) % 1) + 1) % 1;

/** somebody at work: what the jobs see of them, and what they can ask of them */
export class Body {
  /** time spent working, and time since they began */ t = 0;
  T = 0;
  dt = 0.016;
  /** how much of the job can be seen */ k = 0;
  /** 1 in the middle of a small break */ rest = 0;
  /** they talk; they walk; they sit */ talk = 0;
  walk = 0;
  sit = false;
  /** somebody is close and they have noticed: 0 to 1 */ near = 0;
  /** the height of what is in front of them (a counter, a table), and how far away its edge is. 0: there is nothing */ top = 0;
  edge = 0;
  /** how far it is to a wall or a car: behind them, on the left, on the right, in front (9: far) */ wall = { back: 9, left: 9, right: 9, front: 9 };
  /** the same wall at the height of the shoulders: a car is low */ high = { back: 9, left: 9, right: 9, front: 9 };
  /** the floor in front of somebody who sits, seen from their feet: below 0 at the edge of a pier */ floor = 0;
  /** which of the ways of doing it is theirs */ way = '';
  /** what comes after the colon: 'carry:pie' */ kind = '';
  things: Record<string, THREE.Object3D> = {};
  private pause = -1;
  private until = -1;
  H: number;
  J: Anim['B']['J'];
  /** a number of their own, 0 to 1 */ s: number;
  old: number;
  kid: boolean;
  /** how quickly they do things */ v: number;
  constructor(public an: Anim) {
    const L = an.B.L;
    this.H = L.h;
    this.J = an.B.J;
    this.s = an.seed;
    const age = L.age ?? 35;
    this.old = smooth(52, 80, age);
    this.kid = age < 13;
    this.v = (0.9 + 0.2 * this.s) * (1 - 0.22 * this.old) * (this.kid ? 1.15 : 1);
    this.t = this.s * 7;
  }
  get d() {
    return this.an.B.dim;
  }
  /** once per picture, before the job */
  tick(dt: number, job: Job, on: boolean) {
    this.dt = dt;
    this.T += dt;
    const r = job.rest ?? [8, 14, 2.6];
    if (r[2]) {
      if (this.T <= dt) this.pause = r[0] * (0.25 + 0.75 * this.s);
      this.pause -= dt;
      if (this.pause < 0) {
        this.until = r[2] * (0.7 + 0.6 * this.s);
        this.pause = lerp(r[0], r[1], this.an.rnd()) + this.until;
      }
      this.until -= dt;
      const want = this.until > 0 || this.near > 0.5 ? 1 : 0;
      this.rest += (want - this.rest) * (1 - Math.exp(-4.5 * dt));
    } else this.rest = 0;
    if (on) this.t += dt * this.v * (1 - smooth(0.15, 0.7, this.rest));
  }
  /** bend a joint, on top of how they stand */
  a(n: BoneName, x = 0, y = 0, z = 0) {
    this.an.add(n, x * this.k, y * this.k, z * this.k);
  }
  hand(s: Side, x: number, y: number, z: number, o: Reach = {}) {
    const an = this.an;
    if (this.short ? !this.can(s) : an.claim[s] || (this.auto && (an.holds[s] || an.carry || an.reach[s]))) return;
    an.limbs.hand(s, x, y, z, {
      ...o,
      w: (o.w ?? 1) * (this.short ? (an.kept[s] ? 1 : this.k) : this.k * this.arms * (1 - clamp(an.lift[s] * 1.7))),
    });
  }
  /** nobody has told them: this is how they stand when they have nothing to do */ auto = false;
  /** this is a gesture, not a job (see gestures.ts): it takes the hands away from whatever they are doing */ short = false;
  /** the hand a gesture with one hand uses */ side: Side = 'R';
  /** where it goes: the place given with `actor.do('point', at)` */ goal: V3 | null = null;
  /** hands that have something in them stay out of it */ free: Record<Side, boolean> = { L: true, R: true };
  /** how much of the arms a job may have: people who talk with their hands take them out of the pockets */ arms = 1;
  can(s: Side) {
    return this.free[s];
  }
  foot(s: Side, x: number, y: number, z: number, o: { yaw?: number; pitch?: number; roll?: number; w?: number; knee?: number; k?: number } = {}) {
    this.an.limbs.foot(s, x, y, z, { ...o, w: (o.w ?? 1) * this.k });
  }
  /** move the hips: to the left, up, forward */
  hips(x: number, y: number, z: number) {
    this.an.move(x * this.k, y * this.k, z * this.k);
  }
  /** a place that moves with a bone, as it is now: seen from between the feet like all the others */
  at(on: BoneName, x: number, y: number, z: number): V3 {
    this.an.limbs.place(on, v.set(x, y, z));
    return [v.x, v.y, v.z];
  }
  /** just in front of the lips */
  get lips(): V3 {
    const m = this.d.mouth;
    return this.at('head', m[0], m[1], m[2] + 0.012);
  }
  /** there is something in front of them to put things on */
  get table() {
    return this.top > 0.4 && this.top < 1.25;
  }
  /** put one of their things somewhere: a place like those for the hands */
  lay(n: string, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, s = 1) {
    const o = this.things[n];
    if (!o) return;
    o.position.set(x, y, z);
    const on = o.userData.on;
    if (on !== 'root' && this.J[on as BoneName]) o.position.sub(this.J[on as BoneName]);
    o.rotation.set(rx, ry, rz);
    o.scale.setScalar(s);
  }
  /** stands there like anybody else, or one step closer to the table */
  ground(n = 0.75) {
    if (this.sit) return;
    if (this.table) this.hips(0, 0, this.closer(0.02));
    else weight(this, n);
  }
  /** where they look when there is nobody to look at */
  look(x: number, y: number, z: number, k = 1) {
    this.an.gaze(x, y, z, k * this.k);
  }
  /** open the mouth: 0 to 1 */
  mouth(v: number) {
    this.an.chew = Math.max(this.an.chew, v * this.k);
  }
  /** let the eyes go where they like: down the street, at the sky, at their shoes */
  wander(k = 1, far = 6, down = 0) {
    const T = 2.6 + 2.2 * this.s,
      i = Math.floor(this.T / T + this.s * 9),
      r = (n: number) => {
        const x = Math.sin(i * 12.9898 + n * 78.233 + this.s * 37) * 43758.5453;
        return x - Math.floor(x);
      },
      yaw = (r(1) - 0.5) * 2.2,
      up = (r(2) - 0.62) * 1.6 - down;
    this.look(Math.sin(yaw) * far, this.H * 0.93 + up, Math.cos(yaw) * far, k * (r(3) > 0.25 ? 1 : 0.35));
  }
  /** both feet on the ground: how far apart, how far one is in front of the other, how far the toes point outwards */
  stand(apart = 1.12, ahead = 0, out = 0.2) {
    for (const [s, k] of S) this.foot(s, k * this.J.ftL.x * apart, 0, k * ahead * 0.5 + this.dz, { yaw: k * out });
  }
  private dz = 0;
  /** one step up to the counter or the table in front of them, so that the hands reach it. How far that is; the feet are already there */
  closer(gap = 0.03, apart = 1.18) {
    const y = Math.min(this.top, this.J.hips.y + 0.08 * this.H),
      d = this.sit ? 0 : clamp(this.edge - this.d.front(y) - gap, -0.1, 0.4);
    this.dz = d * this.k;
    this.stand(apart, 0.03 * this.H, 0.18);
    return d;
  }
}

// ---------- ways to stand
/** the weight on one leg for a while, then on the other */
function weight(b: Body, n = 1) {
  const q = Math.sin(b.T * (0.36 + 0.12 * b.s) + b.s * 9),
    w = clamp(q * 2.6, -1, 1) * n,
    H = b.H;
  b.hips(0.021 * H * w, -0.006 * H * Math.abs(w), 0);
  b.a('hips', 0, -0.05 * w, 0.055 * w);
  b.a('spine', 0, 0.03 * w, -0.05 * w);
  b.a('chest', 0, 0.02 * w, -0.03 * w);
  b.a('neck', 0, 0, 0.022 * w);
  b.stand(1.18, 0.02 * H * (b.s - 0.5), 0.2 + 0.1 * b.s);
  return w;
}
const pocket = (b: Body, s: Side, k: number, w = 1) => {
  const y = b.J.thL.y + 0.02 * b.H;
  b.hand(s, k * (b.d.wide(y) * 0.84 - 0.004 * b.H), y, b.d.front(y) * 0.52 - 0.004 * b.H, {
    on: 'hips',
    at: 'wrist',
    f: [-k * 0.42, -1, -0.12],
    n: [-k * 0.7, 0, -0.7],
    el: [k * 0.72, -0.35, -0.8],
    hand: 'flat',
    w,
  });
};
const WAYS: Record<string, (b: Body) => void> = {
  loose(b) {
    weight(b);
  },
  pockets(b) {
    weight(b);
    for (const [s, k] of S) pocket(b, s, k);
    b.a('clL', 0, 0, 0.05);
    b.a('clR', 0, 0, -0.05);
  },
  /** hands in the back pockets, chest out */
  back(b) {
    weight(b);
    const y = b.J.thL.y + 0.02 * b.H;
    for (const [s, k] of S)
      b.hand(s, k * 0.052 * b.H, y, -b.d.back(y) * 0.98, {
        on: 'hips',
        at: 'wrist',
        f: [-k * 0.12, -1, 0.14],
        n: [0, 0, 1],
        el: [k * 0.75, -0.1, -0.9],
        hand: 'flat',
      });
    b.a('chest', -0.05);
    b.a('clL', 0, 0.12);
    b.a('clR', 0, -0.12);
  },
  folded(b) {
    weight(b);
    fold(b);
  },
  /** one hand on the hip */
  hip(b) {
    const w = weight(b),
      y = b.J.hips.y + 0.045 * b.H,
      s: Side = b.s > 0.5 ? 'L' : 'R',
      k = s === 'L' ? 1 : -1;
    b.hand(s, k * (b.d.wide(y) + 0.004), y, 0.012 * b.H, {
      on: 'hips',
      at: 'palm',
      f: [-k * 0.15, -0.42, 0.9],
      n: [-k, 0, -0.1],
      el: [k, 0.05, -0.28],
      hand: 'clasp',
    });
    b.a('hips', 0, 0, 0.02 * w);
  },
  /** hands behind the back, the way old men wait */
  behind(b) {
    weight(b, 0.7);
    const y = b.J.hips.y + 0.03 * b.H,
      z = -b.d.back(y) - 0.012 * b.H;
    b.hand('R', 0.012 * b.H, y, z - 0.012 * b.H, {
      on: 'hips',
      at: 'palm',
      f: [0.85, -0.5, 0],
      n: [0, 0, 1],
      el: [-0.8, -0.4, -0.55],
      hand: 'clasp',
    });
    b.hand('L', -0.02 * b.H, y - 0.008 * b.H, z + 0.004 * b.H, {
      on: 'hips',
      at: 'palm',
      f: [-0.8, -0.6, 0],
      n: [0, 0, -1],
      el: [0.8, -0.4, -0.55],
      hand: 'rest',
    });
    b.a('spine', 0.05 * b.old);
  },
  /** one hand holds the other in front */
  front(b) {
    weight(b);
    const y = b.J.hips.y + 0.0 * b.H,
      z = b.d.front(y) + 0.022 * b.H;
    b.hand('R', 0.004 * b.H, y, z, { on: 'hips', at: 'palm', f: [0.75, -0.65, 0.05], n: [0.1, 0, -1], el: [-0.8, -0.6, -0.4], hand: 'rest' });
    b.hand('L', 0.0, y + 0.006 * b.H, z + 0.014 * b.H, {
      on: 'hips',
      at: 'palm',
      f: [-0.75, -0.65, 0.05],
      n: [-0.1, 0, -1],
      el: [0.8, -0.6, -0.4],
      hand: 'clasp',
    });
  },
  /** children are never still for more than three seconds */
  fidget(b) {
    const H = b.H,
      n = Math.floor(b.T / 2.7 + b.s * 5),
      q = cyc(b.T / 2.7 + b.s * 5, 1),
      m = (((n * 7 + Math.floor(b.s * 11)) % 5) + 5) % 5,
      e = bump(q, 0, 0.12, 0.85, 1),
      t = b.T;
    b.stand(1.1, 0, 0.12);
    if (m === 0) {
      /* swings from side to side, the arms fly along */
      const w = Math.sin(t * 5.2) * e;
      b.a('hips', 0, 0.12 * w);
      b.a('spine', 0, 0.22 * w);
      b.a('chest', 0, 0.3 * w);
      b.a('neck', 0, -0.4 * w);
      for (const [s, k] of S) b.a(`up${s}`, -0.16 * w * k, 0, k * 0.24 * e);
    } else if (m === 1) {
      /* up on the toes and down again */
      const u = Math.max(0, Math.sin(t * 6)) * e;
      b.hips(0, 0.03 * H * u, 0.012 * H * u);
      for (const [s, k] of S) b.foot(s, k * b.J.ftL.x * 1.1, 0, 0, { pitch: 0.75 * u, yaw: k * 0.12, k: 30 });
      for (const [s, k] of S)
        b.hand(s, k * 0.02 * H, b.J.hips.y + 0.02 * H, -b.d.back(b.J.hips.y) - 0.016 * H, {
          on: 'hips',
          at: 'palm',
          f: [-k * 0.7, -0.7, 0],
          n: [0, 0, k],
          el: [k * 0.8, -0.5, -0.5],
          w: e,
        });
    } else if (m === 2) {
      /* one foot draws on the ground */
      const u = Math.sin(t * 4.4) * e;
      b.hips(0.024 * H * e, 0, 0);
      b.a('hips', 0, 0, 0.06 * e);
      b.a('spine', 0, 0, -0.06 * e);
      b.foot('R', -b.J.ftL.x * 1.3 + 0.03 * H * u, 0.0, 0.07 * H * e + 0.02 * H * Math.cos(t * 4.4) * e, {
        pitch: 0.45 * e,
        yaw: -0.3 + 0.2 * u,
        k: 20,
      });
      b.look(-0.1, 0, 0.35, e);
      for (const [s, k] of S) pocket(b, s, k, e);
    } else if (m === 3) {
      /* one foot rubs the other leg */
      const u = Math.sin(t * 7) * e;
      b.hips(-0.03 * H * e, 0, 0);
      b.a('hips', 0, 0, -0.07 * e);
      b.a('chest', 0, 0, 0.06 * e);
      b.foot('L', b.J.ftL.x * 0.3 * e + b.J.ftL.x * (1 - e), (0.13 + 0.025 * u) * H * e, -0.075 * H * e, { pitch: 1.1 * e, yaw: 0.35, k: 20 });
      b.a('upL', 0.05, 0, 0.35 * e);
      b.a('upR', 0, 0, -0.3 * e);
    } else {
      /* pulls at a sleeve */
      b.hand('L', 0.03 * H, 0.6 * H, b.d.front(0.6 * H) + 0.05 * H, { on: 'chest', f: [-0.9, 0.1, 0.3], n: [0, 0.2, -1], w: e, hand: 'claw' });
      b.hand('R', 0.045 * H, 0.585 * H + 0.008 * H * Math.sin(t * 6), b.d.front(0.6 * H) + 0.065 * H, {
        on: 'chest',
        f: [0.9, 0.2, 0],
        n: [0.1, 0, -1],
        w: e,
        hand: 'pinch',
      });
      b.look(0, 0.6 * H, 0.3, e * 0.8);
    }
    b.a('head', 0, 0, 0.09 * Math.sin(t * 0.9 + b.s * 5));
    b.wander(m === 2 || m === 4 ? 0 : 1, 5, 0.2);
  },
};
/** arms folded */
export function fold(b: Body, w = 1) {
  const H = b.H,
    y = b.J.chest.y + 0.018 * H,
    z = b.d.front(y);
  b.hand('R', 0.082 * H, y + 0.03 * H, z * 0.72 + 0.03 * H, {
    on: 'chest',
    at: 'palm',
    f: [0.9, 0.42, -0.25],
    n: [-0.25, 0, -1],
    el: [-0.9, -1, 0.1],
    hand: 'clasp',
    w,
  });
  b.hand('L', -0.078 * H, y - 0.01 * H, z * 0.7 + 0.014 * H, {
    on: 'chest',
    at: 'palm',
    f: [-0.95, 0.05, -0.3],
    n: [0.2, 0, -1],
    el: [0.9, -1, 0.05],
    hand: 'flat',
    w,
  });
  b.a('clL', 0, -0.06);
  b.a('clR', 0, 0.06);
}
/** hold on to each other: which side of a talk it is now. Two people who talk share a clock */
export const turnOf = (pair: number, time: number) => {
  const T = 3.4 + pair * 1.6,
    n = Math.floor(time / T + pair * 7),
    x = Math.sin(n * 91.7 + pair * 311) * 1000;
  return { a: x - Math.floor(x) > 0.5, q: cyc(time / T + pair * 7, 1) };
};

const GRAVE = new Set<string>(['sad', 'scared', 'worried', 'tears', 'surprised', 'tender', 'asleep']);

export const WORK: Record<string, Job> = {
  stand: {
    calm: true,
    rest: [0, 0, 0],
    pose(b) {
      /* nobody cries with the hands in the pockets */
      const open = b.auto && GRAVE.has(b.an.expr) ? 0 : 1 - b.talk * smooth(0.4, 0.6, b.an.manner.hands);
      b.arms = b.T < 0.3 ? open : damp(b.arms, open, 4, b.dt);
      (WAYS[b.auto && open < 0.5 && b.way === 'fidget' ? 'loose' : b.way] || WAYS.loose)(b);
      if (!b.auto && b.way !== 'fidget') b.wander();
    },
  },
  lean: {
    calm: true,
    rest: [0, 0, 0],
    pose(b) {
      const H = b.H,
        W = b.wall,
        hy = b.J.hips.y,
        ft = b.J.ftL.x,
        side = Math.min(W.left, W.right);
      if (W.back < 0.75 && W.back <= side) {
        /* the back against a wall, or the seat of the trousers against a fender */
        const low = b.high.back > W.back + 0.35,
          wall = -W.back,
          z = wall + b.d.back(hy) - 0.012;
        b.hips(0, -0.045 * H, z);
        if (low) {
          b.a('hips', 0.06);
          b.a('spine', 0.06);
          b.a('chest', 0.04);
        } else {
          /* the shoulders touch it too */
          const u = clamp((b.high.back - W.back) / (0.27 * H), -0.2, 0.2) + (b.d.back(hy) - b.d.back(b.J.chest.y + 0.05 * H)) / (0.24 * H);
          b.a('hips', -0.1 - u * 0.5);
          b.a('spine', 0.05);
          b.a('neck', 0.07);
        }
        const front = z + 0.17 * H;
        b.foot('L', ft * 0.9, 0, front, { yaw: 0.16 });
        if (b.s > 0.45 || low) b.foot('R', ft * 0.55, 0, front + 0.02 * H, { yaw: 0.12, pitch: 0.1, knee: -0.15 });
        /* the sole of one foot flat against the wall */ else b.foot('R', -ft, 0.2 * H, wall - 0.066 * H, { yaw: -0.05, pitch: 1.5 });
        if (low && b.s < 0.5) {
          /* hands on the edge */
          const y = Math.min(hy + 0.01 * H, b.J.haL.y + 0.1 * H);
          for (const [s, k] of S)
            b.hand(s, k * 0.15 * H, y, wall + 0.02 * H, {
              at: 'palm',
              f: [k * 0.25, -0.35, -1],
              n: [0, -1, 0.15],
              el: [k * 0.8, 0.1, -0.6],
              hand: 'clasp',
            });
        } else if (b.s > 0.75) for (const [s, k] of S) pocket(b, s, k);
        else fold(b);
      } else if (side < 0.75) {
        /* one shoulder against it, the far foot crossed over */
        const k = W.left < W.right ? 1 : -1,
          near: Side = k > 0 ? 'L' : 'R',
          far: Side = k > 0 ? 'R' : 'L',
          u = clamp((side - b.J.upL.x - 0.045 * H) / (0.75 * H), -0.05, 0.28);
        b.hips(k * u * 0.45 * H, -0.012 * H, 0);
        b.a('hips', 0, 0, -k * u * 0.85);
        b.a('spine', 0, 0, -k * u * 0.25);
        b.a('neck', 0, 0, k * u * 0.7);
        b.a('head', 0, 0, k * u * 0.45);
        b.foot(near, -k * ft * 0.1, 0, 0, { yaw: k * 0.1 });
        b.foot(far, k * ft * 0.9, 0, 0.055 * H, { yaw: k * 0.25, pitch: 0.75, knee: k * 0.3 });
        if (b.s > 0.5) fold(b);
        else for (const [s, q] of S) pocket(b, s, q);
      } else if (b.top > 0.5) {
        /* over a counter, on the forearms */
        const y = b.top,
          z = b.edge + 0.1,
          low = clamp((0.76 * H - y - 0.13 * H) / (0.2 * H), 0, 1.3),
          dz = b.closer(0.1 * H * low, 1.3);
        b.hips(0, -0.02 * H * low, dz - 0.1 * H * low);
        b.a('hips', 0.42 * low);
        b.a('spine', 0.3 * low);
        b.a('chest', 0.08);
        b.a('neck', -0.4 * low);
        b.a('head', -0.25 * low);
        b.hand('L', 0.03 * H, y + 0.02 * H, z + 0.06 * H, { at: 'palm', f: [-0.85, 0.05, 0.5], n: [0, -1, 0], el: [1, -0.5, 0.1], hand: 'clasp' });
        b.hand('R', -0.015 * H, y + 0.045 * H, z + 0.07 * H, {
          at: 'palm',
          f: [0.85, 0.02, 0.45],
          n: [0, -1, 0],
          el: [-1, -0.5, 0.1],
          hand: 'clasp',
        });
      } else return WORK.stand.pose(b);
      b.wander(1, 8);
    },
  },
  sweep: {
    things: { broom: ['broom', 'R'] },
    walk: true,
    rest: [9.6, 9.8, 3.2],
    pose(b) {
      const H = b.H,
        m = clamp(H / 1.72, 0.6, 1.06),
        /* children have a small one */
        L = 1.205 * m,
        u = cyc(b.t, 1.6),
        /* the stroke is slow and heavy, the way back is quick and in the air */
        p = u < 0.62 ? smooth(0, 0.62, u) : 1 - smooth(0.62, 1, u),
        up = u < 0.62 ? 0 : Math.sin(((u - 0.62) / 0.38) * PI),
        still = Math.max(b.rest, b.talk),
        x = lerp(-0.34, 0.3, p) * m,
        C = [lerp(x, -0.17 * m, still), 0.012 + 0.05 * up * (1 - still), lerp((0.62 - 0.14 * Math.abs(x)) * m, 0.24, still)],
        T = [lerp(-0.035 * H + x * 0.2, -0.1 * H, still), 0.63 * H, lerp(0.2 * H, 0.17 * H, still)];
      if (b.walk > 0.02) {
        /* carried upright beside them, the bristles just off the ground */
        C[0] = lerp(C[0], -0.17, b.walk);
        C[1] = lerp(C[1], 0.05, b.walk);
        C[2] = lerp(C[2], -0.3, b.walk);
        T[0] = lerp(T[0], -0.125 * H, b.walk);
        T[2] = lerp(T[2], 0.13 * H, b.walk);
      }
      const d = [T[0] - C[0], T[1] - C[1], T[2] - C[2]],
        l = Math.hypot(d[0], d[1], d[2]),
        h = d.map((v) => v / l),
        at = h.map((v, i) => C[i] + v * L);
      b.hand('R', at[0], at[1], at[2], { h, n: [1, 0, 0.35], r: 0.0125, el: [-1, -0.55, -0.35], k: 22 });
      b.things.broom?.scale.setScalar(m);
      const g = 0.4 * m,
        both = 1 - Math.max(b.walk, b.talk * 0.9);
      b.hand('L', at[0] - h[0] * g, at[1] - h[1] * g, at[2] - h[2] * g, { h, n: [-1, 0, 0.25], r: 0.0125, el: [0.9, -0.8, -0.2], w: both, k: 22 });
      const e = (1 - still) * (1 - b.walk);
      b.stand(1.35, 0.1 * H * e, 0.24);
      b.hips(-0.012 * H * e + 0.02 * H * (p - 0.5) * e, -0.02 * H * e, 0);
      b.a('hips', 0.1 * e, 0.16 * (p - 0.5) * e);
      b.a('spine', 0.14 * e, 0.2 * (p - 0.5) * e);
      b.a('chest', 0.08 * e, 0.22 * (p - 0.5) * e);
      b.a('neck', 0.05 * e, -0.2 * (p - 0.5) * e);
      if (still < 0.5) b.look(C[0], 0, C[2] + 0.1);
      else b.wander(1, 12);
    },
  },
  wipe: {
    things: { rag: ['rag', 'root'], glass: ['glass', 'L'] },
    rest: [7, 11, 2.8],
    pose(b) {
      const H = b.H,
        t = b.t * 3.9,
        c = Math.cos(t),
        s = Math.sin(t),
        slow = Math.sin(b.t * 0.42),
        rag = b.things.rag,
        glass = b.things.glass,
        counter = b.top > 0.45 && b.top < 1.25,
        pane = !counter && b.high.front < 0.85;
      if (glass) glass.visible = !counter && !pane;
      if (!counter && !b.sit) weight(b, 0.6);
      if (counter) {
        const r = b.rest,
          y = b.top + 0.004,
          x = (-0.075 + 0.075 * slow) * H + c * 0.052 * H,
          z = b.edge + 0.15 + s * 0.045 * H,
          over = clamp((0.62 * H - y) / (0.2 * H), 0, 1);
        b.hips(0, 0, b.closer(0.05));
        b.hand('R', x, y + 0.012 + 0.0, z, { at: 'palm', f: [0.25, -0.12, 1], n: [0, -1, -0.05], el: [-1, -0.2, -0.3], hand: 'clasp', k: 20 });
        rag?.position.set(x, y, z + 0.01);
        rag?.rotation.set(0, b.t * 0.35, 0);
        b.hand('L', 0.13 * H, y + 0.008, b.edge + 0.07, {
          at: 'palm',
          f: [-0.35, -0.1, 1],
          n: [0, -1, 0],
          el: [1, 0, -0.35],
          hand: 'flat',
          w: 1 - r * 0.6,
        });
        b.a('hips', 0.12 * over, 0.05 * c);
        b.a('spine', 0.2 * over, 0.06 * c);
        b.a('chest', 0.1 * over, 0.07 * c);
        if (r < 0.5) b.look(x, y, z);
        else b.wander(1, 7);
      } else if (pane) {
        /* a pane of glass. In a break the hand comes down, and the cloth with it */
        const r = b.rest,
          y = lerp(0.86 * H + s * 0.075 * H + slow * 0.06 * H, 0.6 * H, r),
          x = lerp(-0.09 * H + c * 0.085 * H + slow * 0.08 * H, -0.13 * H, r),
          z = lerp(b.high.front - 0.018, 0.17 * H, r),
          u = 1 - r;
        b.hand('R', x, y, z, { at: 'palm', f: [0.12, u + 0.1, 0.05 + r], n: [0.5 * r, -r, 1 - 0.7 * r], el: [-0.8, -1, -0.1], hand: 'flat', k: 20 });
        rag?.position.set(x, y - 0.012 * r, z + 0.012 * u);
        rag?.rotation.set((-PI / 2) * u, 0, 0);
        b.a('clR', 0, 0, -0.18 * u);
        b.a('chest', 0, 0.08 * c * u);
        b.look(x * 0.4, 0.84 * H, z + 0.2);
      } else {
        /* a glass: round and round, then up to the light */
        const r = b.rest,
          gx = 0.028 * H,
          gy = lerp(0.635, 0.885, r) * H,
          gz = lerp(0.18, 0.2, r) * H,
          h = [0.12, 1, lerp(0.32, -0.12, r)];
        b.hand('L', gx + 0.03 * H * r, gy, gz, { h, n: [-1, 0, 0.1], r: 0.033, el: [0.9, -1, -0.1] });
        const a = b.t * 5.2;
        b.hand('R', gx - 0.038 - 0.012 * Math.cos(a), gy + 0.045 + 0.02 * Math.sin(a), gz + 0.012 + 0.018 * Math.sin(a * 0.5), {
          at: 'tips',
          f: [0.75, -0.1, 0.55],
          n: [0.55, 0, -0.75],
          el: [-0.9, -1, -0.1],
          hand: 'claw',
          w: 1 - r * 0.9,
        });
        if (rag) {
          rag.position.set(gx - 0.03, lerp(gy + 0.04, 0.46 * H, r), gz + 0.01);
          rag.rotation.set(0.5, a * 0.25, -1.15);
          rag.scale.setScalar(0.62);
        }
        b.a('neck', 0.12 * (1 - r));
        b.look(gx, gy + 0.05, gz, 1);
      }
    },
  },
  write: {
    things: { pad: ['pad', 'L'], pencil: ['pencil', 'R'] },
    rest: [6, 10, 2.4],
    pose(b) {
      const H = b.H,
        table = b.top > 0.4 && b.top < 1.2,
        y = table ? b.top + 0.004 : 0.63 * H,
        z = table ? b.edge + 0.12 : 0.195 * H,
        /* across the page in little steps, back to the start, one line down */
        u = cyc(b.t, 2.3),
        line = cyc(Math.floor(b.t / 2.3), 6),
        go = u < 0.82 ? u / 0.82 : 1 - (u - 0.82) / 0.18,
        jit = u < 0.82 ? Math.sin(b.t * 23) * 0.0035 : 0.008,
        r = b.rest;
      if (table && !b.sit) b.hips(0, 0, b.closer(0.02));
      else if (!b.sit) weight(b, 0.8);
      const tilt = table ? 0 : 0.42,
        ny = Math.cos(tilt),
        nz = -Math.sin(tilt);
      b.hand('L', 0.042 * H, y, z, {
        at: 'palm',
        f: [-0.75, table ? 0 : 0.25, 0.65],
        n: [0, ny, nz],
        el: [0.9, -0.9, -0.1],
        on: table ? undefined : 'chest',
        w: table ? 0.98 : 1,
      });
      const px = 0.03 * H * 0.5 + lerp(0.03, -0.03, go),
        pz = (0.5 - line) * 0.085 + 0.012;
      b.hand('R', px - 0.012 * H, y + 0.036 + jit + pz * Math.sin(tilt) + 0.09 * H * r, z + pz * ny - 0.012 * H + 0.05 * H * r, {
        at: 'tips',
        f: [0.45, -0.72, 0.5],
        n: [0.7, -0.15, -0.65],
        el: [-1, -0.7, -0.15],
        on: table ? undefined : 'chest',
        hand: 'pinch',
      });
      b.a('neck', 0.14 * (1 - r));
      if (table) b.a('spine', 0.16);
      if (r < 0.5) b.look(0, y, z + 0.02);
      else b.look(-0.9, 0.93 * H + 0.5, 2.2);
    },
  },
  tinker: {
    things: { gadget: ['gadget', 'L'], driver: ['driver', 'R'] },
    rest: [7, 12, 2.6],
    pose(b) {
      const H = b.H,
        table = b.top > 0.4 && b.top < 1.2,
        r = b.rest,
        t = b.t,
        y = lerp(table ? Math.max(b.top + 0.1, 0.5 * H) : 0.625 * H, 0.85 * H, r),
        z = lerp(table ? b.edge + 0.1 : 0.185 * H, 0.2 * H, r),
        x = 0.022 * H;
      if (table && !b.sit) b.hips(0, 0, b.closer(0.02));
      else if (!b.sit) weight(b, 0.7);
      b.hand('L', x, y, z, { h: [0.1, 1, 0.12], n: [-1, 0, 0.35 + 0.3 * Math.sin(t * 0.7) * (1 - r)], r: 0.03, el: [0.9, -0.95, -0.05] });
      /* a quarter turn, let go, a quarter turn */
      const q = cyc(t, 0.9),
        w = q < 0.55 ? smooth(0, 0.55, q) : 1 - smooth(0.55, 1, q),
        far = bump(cyc(t, 7.3), 0.7, 0.76, 0.86, 0.94);
      b.hand('R', x - 0.052 * H - 0.05 * H * far - 0.03 * H * r, y + 0.02 * H - 0.02 * H * far - 0.12 * H * r, z + 0.012 * H + 0.02 * H * far, {
        h: [0.92, 0.1, 0.1],
        n: [0.1, Math.cos(w * 1.1) * -0.9, -Math.sin(w * 1.1 + 0.3)],
        r: 0.013,
        el: [-0.95, -0.85, 0],
      });
      b.a('spine', 0.08 * (1 - r));
      b.a('neck', 0.18 * (1 - r));
      b.look(x, y, z + 0.02);
    },
  },
  talk: {
    rest: [0, 0, 0],
    pose(b) {
      const H = b.H,
        t = b.T,
        M = b.an.mate,
        /* who has the word now. Nobody there: they mostly listen to the street */
        my = M ? turnOf(M.pair, M.time).a === M.first : false,
        q = M ? turnOf(M.pair, M.time).q : 0.5,
        on = M && my ? bump(q, 0, 0.08, 0.86, 1) : 0;
      if (b.sit) WORK.sit.pose(b);
      else (WAYS[b.way] || WAYS.loose)(b);
      if (!M) return b.wander();
      b.look(M.x, M.y, M.z);
      b.an.murmur = on;
      if (my) {
        /* one hand helps, now and then both */
        const e = on * (0.55 + 0.45 * Math.sin(t * 0.8 + b.s * 7)),
          w = Math.sin(t * 2.9 + b.s * 5),
          s: Side = b.s > 0.35 ? 'R' : 'L',
          k = s === 'L' ? 1 : -1;
        b.hand(s, k * (0.1 + 0.03 * w) * H, (0.6 + 0.035 * Math.sin(t * 3.7)) * H, (0.17 + 0.02 * w) * H, {
          on: 'chest',
          f: [-k * 0.35, 0.15, 0.95],
          n: [-k * 0.5, 0.85, 0.1],
          hand: 'rest',
          w: smooth(0.25, 0.7, e),
        });
        b.a('head', 0.05 * Math.sin(t * 4.6) * on, 0.04 * w * on, 0.03 * Math.sin(t * 2.2) * on);
        b.a('chest', 0.03 * w * on);
      } else {
        /* nods, tips the head, says yes with the eyebrows */
        const n = bump(q, 0.3, 0.36, 0.5, 0.58) + bump(q, 0.74, 0.8, 0.9, 0.96);
        b.a('head', 0.11 * Math.sin(t * 8.5) * n, 0, 0.07 * (b.s - 0.5) * 2);
      }
    },
  },
  sit: {
    mode: 'sit',
    calm: true,
    rest: [0, 0, 0],
    pose(b) {
      const H = b.H,
        K = b.an.knees(),
        beside = b.kind !== '',
        n = Math.floor(b.T / (19 + 9 * b.s) + b.s * 6) % 3,
        way = b.way || (b.old > 0.4 || b.auto ? ['knees', 'lap', 'knees'][n] : b.kid ? 'knees' : ['knees', 'fore', 'lap'][n]);
      if (K.y > b.an.seat + 0.09 * H && !beside) {
        /* on the ground, or nearly: the arms round the knees */
        b.a('hips', 0.1);
        b.a('spine', 0.18);
        b.a('chest', 0.1);
        b.a('neck', -0.16);
        for (const [s, k] of S)
          b.hand(s, k * 0.012 * H, K.y - (s === 'L' ? 0.055 : 0.075) * H, K.z + (s === 'L' ? 0.052 : 0.07) * H, {
            at: 'palm',
            f: [-k, -0.1, 0.05],
            n: [0, 0.1, -1],
            el: [k, -0.6, -0.1],
            hand: 'clasp',
          });
      } else if (way === 'fore' && !beside) {
        /* elbows on the knees, hands together between them */
        b.a('hips', 0.22);
        b.a('spine', 0.26);
        b.a('chest', 0.12);
        b.a('neck', -0.28);
        b.a('head', -0.12);
        b.hand('L', 0.016 * H, K.y + 0.045 * H, K.z + 0.05 * H, {
          at: 'palm',
          f: [-0.6, -0.55, 0.55],
          n: [-0.4, 0, -1],
          el: [1, -1, 0.4],
          hand: 'clasp',
        });
        b.hand('R', -0.01 * H, K.y + 0.03 * H, K.z + 0.055 * H, {
          at: 'palm',
          f: [0.6, -0.6, 0.5],
          n: [0.4, 0, -1],
          el: [-1, -1, 0.4],
          hand: 'clasp',
        });
      } else if (way === 'lap') {
        const z = Math.max(K.z - 0.12 * H, b.d.front(b.J.hips.y + 0.03 * H) + 0.035 * H);
        b.hand('L', 0.012 * H, K.y + 0.048 * H, z, { at: 'palm', f: [-0.85, -0.15, 0.4], n: [0, -1, 0], el: [1, -0.6, -0.4], hand: 'clasp' });
        b.hand('R', -0.012 * H, K.y + 0.033 * H, z + 0.01 * H, {
          at: 'palm',
          f: [0.85, -0.15, 0.4],
          n: [0, 1, 0],
          el: [-1, -0.6, -0.4],
          hand: 'rest',
        });
      } else
        for (const [s, k] of S) {
          if (beside && s === 'L') {
            /* one hand on the lid of whatever stands beside them */
            b.hand(s, 0.2 * H, b.an.seat + 0.13, 0.06 * H, { at: 'palm', f: [0.25, -0.1, 1], n: [0, -1, 0], el: [1, -0.2, -0.6], hand: 'clasp' });
            continue;
          }
          b.hand(s, k * (Math.abs(K.x) + 0.004 * H), K.y + 0.034 * H, K.z - (0.05 + 0.02 * b.s) * H, {
            at: 'palm',
            f: [-k * 0.18, -0.12, 1],
            n: [0, -1, 0.05],
            el: [k * 0.9, -0.5, -0.5],
            hand: 'clasp',
          });
        }
      if (b.auto) return;
      b.a('head', 0, 0, 0.04 * Math.sin(b.T * 0.31));
      b.wander(1, 7, 0.2);
    },
  },
  read: {
    /** a newspaper; `read:book`, `read:letter` */
    things: (b) => (b.kind === 'book' ? { book: ['novel', 'L'] } : b.kind === 'letter' ? { letter: ['letter', 'R'] } : { paper: ['paper', 'R'] }),
    rest: [11, 18, 2.4],
    pose(b) {
      const H = b.H,
        r = b.rest,
        t = b.t;
      if (!b.sit) weight(b, 0.7);
      if (b.things.book) {
        const q = cyc(t, 9),
          leaf = smooth(0.86, 0.93, q) * (1 - smooth(0.96, 1, q)),
          y = (0.625 - 0.06 * r) * H,
          z = 0.185 * H;
        b.hand('L', 0.008, y, z, { on: 'chest', at: 'palm', f: [-0.95, 0, 0.3], n: [0, 0.78, -0.62], el: [0.8, -1, -0.1], hand: 'tray' });
        /* a finger under the right page, which it turns now and then */
        b.hand('R', lerp(-0.098, 0.07, leaf), y + 0.045 + 0.05 * Math.sin(leaf * PI), z + 0.012 - 0.02 * leaf, {
          on: 'chest',
          at: 'tips',
          f: [0.75, -0.1, 0.65],
          n: [0.2, 0.5, -0.8],
          el: [-0.9, -0.9, -0.1],
          hand: 'pinch',
        });
        b.a('neck', 0.12 * (1 - r));
        if (r < 0.5) b.look(lerp(0.09, -0.09, cyc(t, 1.9)), y + b.an.y, z);
        else b.wander(1, 9);
      } else if (b.things.letter) {
        const y = (0.67 - 0.09 * r) * H;
        b.hand('R', -0.035 * H, y, 0.19 * H, { on: 'chest', h: [0.3, 1, -0.35], n: [1, 0, 0.2], el: [-0.8, -1, -0.1], hand: 'pinch' });
        if (!b.sit) pocket(b, 'L', 1);
        else {
          const K = b.an.knees();
          b.hand('L', K.x, K.y + 0.034 * H, K.z - 0.06 * H, {
            at: 'palm',
            f: [-0.18, -0.12, 1],
            n: [0, -1, 0],
            el: [0.9, -0.5, -0.5],
            hand: 'clasp',
          });
        }
        b.a('neck', 0.08);
        if (r < 0.5) b.look(lerp(0.05, -0.09, cyc(t, 2.1)), y + b.an.y + 0.08, 0.19 * H);
        else b.wander(1, 9);
      } else {
        /* both edges of a newspaper. Every ten seconds the hands meet and a page goes over */
        const q = cyc(t, 11),
          leaf = smooth(0.84, 0.9, q) * (1 - smooth(0.93, 1, q)),
          w = 0.29 - 0.22 * leaf,
          y = (0.67 - 0.1 * r + 0.012 * leaf) * H,
          z = (0.205 + 0.03 * leaf) * H;
        for (const [s, k] of S) b.hand(s, k * w, y, z, { on: 'chest', h: [0, 1, -0.32], n: [-k, 0, 0.15], el: [k * 0.9, -1, -0.35], hand: 'pinch' });
        b.things.paper?.scale.set(w / 0.29, 1, 1);
        b.a('neck', 0.06);
        if (r < 0.5) b.look(lerp(0.2, -0.2, cyc(t, 2.4)), y + b.an.y - 0.02 - 0.12 * cyc(t, 11), z);
        else b.wander(1, 9);
      }
    },
  },
  eat: {
    /** from a plate with a fork; `eat:sandwich`, `eat:pasty` */
    things: (b): Things =>
      b.kind === 'sandwich' || b.kind === 'pasty' ? { food: [b.kind, 'R'] } : { plate: ['plate', 'root'], fork: ['tablefork', 'R'] },
    rest: [15, 24, 3.2],
    pose(b) {
      const H = b.H,
        r = b.rest,
        T = 6.4,
        q = cyc(b.t, T),
        up = bump(q, 0.08, 0.26, 0.36, 0.52),
        chew = smooth(0.36, 0.42, q) * (1 - smooth(0.9, 1, q)) + (1 - smooth(0.02, 0.08, q)) * 0.5,
        M = b.lips;
      b.ground();
      b.mouth(bump(q, 0.16, 0.25, 0.29, 0.36) * 0.75 + chew * (0.1 + 0.11 * Math.sin(b.t * 10.5)) * (1 - 0.5 * r));
      if (b.things.food) {
        const rest = b.table ? ([-0.05 * H, b.top + 0.07, b.edge + 0.1] as V3) : b.at('chest', -0.06 * H, 0.62 * H, 0.17 * H),
          at = between(rest, [M[0] - 0.045, M[1] - 0.035, M[2] + 0.05], up);
        b.hand('R', at[0], at[1], at[2], { h: [0.35, 1, 0.25 - 0.5 * up], n: [1, 0, -0.2 - 0.3 * up], el: [-0.75, -1, 0], hand: 'claw' });
        if (!b.sit && !b.table) pocket(b, 'L', 1);
        b.a('neck', 0.1 * up);
        if (up > 0.3 || r < 0.2) b.look(at[0], at[1], at[2], 0.7);
        else b.wander(1, 8);
        return;
      }
      const P = b.table ? ([0, b.top + 0.003, b.edge + 0.13] as V3) : b.at('chest', 0.03 * H, 0.605 * H, 0.215 * H),
        /* the fork goes down into the pie and comes round into the mouth */
        dig = bump(q, 0.6, 0.7, 0.82, 0.95),
        h: V3 = between([0.42, -0.42 - 0.3 * dig, 0.62], [0.52, 0.12, -0.85], smooth(0.2, 0.85, up)),
        l = Math.hypot(...h),
        tip = between([P[0] - 0.02 + 0.02 * dig, P[1] + 0.045 - 0.02 * dig, P[2] - 0.01], [M[0], M[1], M[2] - 0.012], up),
        g: V3 = [tip[0] - (h[0] / l) * 0.13, tip[1] - (h[1] / l) * 0.13 + 0.05 * Math.sin(up * PI), tip[2] - (h[2] / l) * 0.13];
      b.hand('R', g[0], g[1] - 0.02 * r, g[2], { h, n: [0.6 + 0.2 * up, -0.55 + 0.5 * up, -0.35], el: [-0.9, -0.75, 0], hand: 'pinch', k: 18 });
      b.lay('plate', P[0], P[1], P[2]);
      if (b.table)
        b.hand('L', 0.135 * H, b.top + 0.012, b.edge + 0.08, { at: 'palm', f: [-0.6, -0.1, 0.8], n: [0, -1, 0], el: [1, -0.3, -0.3], hand: 'clasp' });
      else b.hand('L', P[0] + 0.035, P[1] - 0.012, P[2] - 0.01, { at: 'palm', f: [-0.7, 0, 0.75], n: [0, 1, 0], el: [0.7, -1, -0.1], hand: 'tray' });
      b.a('spine', (b.table ? 0.16 : 0.03) + 0.05 * up);
      b.a('neck', 0.1);
      if (r < 0.5 && (q < 0.5 || q > 0.56)) b.look(P[0], P[1], P[2], 0.8);
      else b.wander(1, 6);
    },
  },
  drink: {
    /** coffee; `drink:cup`, `drink:glass`, `drink:thermos` */
    things: { mug: ['mug', 'R'] },
    rest: [0, 0, 0],
    pose(b) {
      const H = b.H,
        T = 8.6 + 2 * b.s,
        q = cyc(b.t, T),
        sip = bump(q, 0.06, 0.17, 0.27, 0.4) * (1 - b.near * 0.6),
        tip = bump(q, 0.13, 0.19, 0.25, 0.32),
        M = b.lips,
        thick = 0.037;
      b.ground();
      const low: V3 = b.table ? [-0.06 * H, b.top + 0.056, b.edge + 0.1] : b.at('chest', -0.012 * H - thick, 0.6 * H, 0.165 * H),
        at = between(low, [M[0] - 0.012, M[1] - 0.026, M[2] + 0.052], sip);
      b.hand('R', at[0], at[1], at[2], { h: [0, 1, -0.05 - 0.65 * tip], n: [1, 0, 0.25 - 0.5 * sip], r: thick, el: [-0.85, -1, 0.05], k: 18 });
      b.mouth(tip * 0.16);
      if (b.table)
        b.hand('L', 0.09 * H, b.top + 0.012, b.edge + 0.07, { at: 'palm', f: [-0.7, -0.1, 0.7], n: [0, -1, 0], el: [1, -0.3, -0.3], hand: 'clasp' });
      /* the other hand round it, because it is warm */ else {
        const J = b.J.haR,
          hs = b.an.limbs.hs;
        b.hand('L', J.x + 0.0105 * hs + thick, J.y - 0.046 * hs, J.z + 0.012, {
          on: 'haR',
          h: [0, 0, 1],
          n: [-1, 0.1, 0],
          r: thick,
          el: [0.85, -1, 0.05],
          w: 1 - sip,
        });
      }
      b.a('head', -0.13 * tip);
      if (sip > 0.4) b.look(at[0], at[1] - 0.03, at[2] + 0.1, 0.6);
      else b.wander(1, 9);
    },
  },
  type: {
    rest: [9, 15, 3.4],
    pose(b) {
      const H = b.H,
        t = b.t,
        top = b.table ? b.top : 0.72,
        z = (b.table ? b.edge : 0.24) + 0.15,
        r = b.rest,
        q = cyc(t, 6.2),
        ret = smooth(0.86, 0.9, q) * (1 - smooth(0.97, 1, q)),
        push = smooth(0.9, 0.955, q);
      if (!b.sit) b.ground();
      for (const [s, k] of S) {
        /* no two strokes at the same distance: words, and the gaps between them */
        const n = Math.floor(t * 6.5 + (k > 0 ? 0 : 0.5)),
          f = (t * 6.5 + (k > 0 ? 0 : 0.5)) % 1,
          x = Math.sin(n * 91.3 + k * 17.7 + b.s * 40) * 437.5,
          on = Math.sin(n * 0.9 + k) > -0.72 ? Math.max(0, 1 - f * 2.6) : 0,
          j = x - Math.floor(x),
          e = on * (1 - r) * (1 - (k > 0 ? ret : 0)),
          fi = [0.55, 0.62, 0.55, 0.62, 0.25, 0.1, 0.2];
        if (j > 0.45) {
          fi[0] += 0.34 * e;
          fi[1] += 0.25 * e;
        } else {
          fi[2] += 0.34 * e;
          fi[3] += 0.25 * e;
        }
        let at: V3 = [k * 0.062 * H + (j - 0.5) * 0.045, top + 0.075 - 0.011 * e, z - 0.02 + 0.03 * (j - 0.4)];
        if (k > 0) at = between(at, [0.17 * H - 0.17 * H * push, top + 0.16, z + 0.05], ret);
        at = between(at, [k * 0.1 * H, top + 0.02, z - 0.07], smooth(0.2, 0.9, r));
        b.hand(s, at[0], at[1], at[2], { at: 'tips', f: [-k * 0.12, -0.22, 1], n: [0, -1, -0.15], el: [k * 0.75, -0.8, -0.5], fingers: fi, k: 24 });
      }
      b.a('hips', 0.05);
      b.a('spine', 0.1 * (1 - r));
      b.a('neck', 0.1);
      /* the paper stands up behind the keys */
      if (r < 0.6) b.look(lerp(0.1, -0.1, q / 0.88), top + (q > 0.5 && q < 0.6 ? 0.02 : 0.2), z + 0.17);
      else b.wander(1, 7);
    },
  },
  knit: {
    mode: 'sit',
    things: { cloth: ['needles', 'L'], needle: ['needle', 'R'], yarn: ['yarn', 'root'] },
    rest: [12, 19, 2.6],
    pose(b) {
      const H = b.H,
        t = b.t * 8.4,
        r = b.rest,
        c = Math.cos(t) * (1 - r),
        s = Math.sin(t) * (1 - r),
        /* now and then she needs more wool */
        pull = bump(cyc(b.t, 9.5), 0.8, 0.86, 0.9, 0.98),
        y = 0.59 * H,
        z = Math.max(0.155 * H, b.d.front(0.58 * H) + 0.07 * H);
      if (!b.sit) weight(b, 0.6);
      b.hand('L', 0.052 * H, y + 0.004 * s, z, {
        on: 'chest',
        h: [-0.78, 0.5, 0.42],
        n: [-0.42, -0.85, 0.1],
        el: [0.9, -1, -0.2],
        hand: 'pinch',
        k: 26,
      });
      b.hand('R', -0.052 * H + 0.011 * c - 0.09 * H * pull, y + 0.006 + 0.01 * s + 0.05 * H * pull, z + 0.008 * c, {
        on: 'chest',
        h: [0.78 + 0.08 * c, 0.5 + 0.16 * s, 0.3 + 0.1 * c],
        n: [0.42, -0.85, 0.1],
        el: [-0.9, -1, -0.2],
        hand: 'pinch',
        k: 26,
      });
      const wool: V3 = b.sit ? [0.215 * H, b.an.seat + 0.02, 0.07 * H] : [0.3 * H, 0.045, 0.24];
      b.lay('yarn', wool[0] + 0.01 * pull, wool[1], wool[2], b.t * 0.05, pull * 0.6, 0);
      /* she does not have to look. She looks at the street */
      if (cyc(b.T, 11 + 4 * b.s) < 0.34) b.look(0, y + b.an.y, z);
      else b.wander(1, 9, 0.1);
    },
  },
  phone: {
    things: { phone: ['phone', 'head'] },
    rest: [0, 0, 0],
    pose(b) {
      const H = b.H,
        T = turnOf(b.s, b.T),
        on = T.a ? bump(T.q, 0, 0.08, 0.86, 1) : 0;
      if (!b.sit) weight(b, 0.9);
      b.an.earpiece('R', b.k);
      b.an.murmur = on;
      /* the free arm holds the other one up */
      const n = Math.floor(b.T / (7 + 4 * b.s) + b.s * 5) % 3;
      if (n === 1 && !b.sit) pocket(b, 'L', 1);
      else if (n === 2)
        b.hand('L', (0.09 + 0.02 * Math.sin(b.T * 2.7) * on) * H, (0.61 + 0.02 * Math.sin(b.T * 3.6) * on) * H, 0.17 * H, {
          on: 'chest',
          f: [-0.3, 0.2, 0.95],
          n: [-0.4, 0.9, 0.1],
          hand: 'rest',
        });
      else
        b.hand('L', -0.075 * H, 0.655 * H, b.d.front(0.65 * H) + 0.028 * H, {
          on: 'chest',
          at: 'palm',
          f: [-1, 0.12, -0.1],
          n: [0, 0.2, -1],
          el: [0.9, -1, 0.05],
          hand: 'clasp',
        });
      if (T.a) b.a('head', 0.05 * Math.sin(b.T * 4.4) * on, 0.05 * Math.sin(b.T * 1.9), 0);
      else b.a('head', 0.1 * Math.sin(b.T * 8) * bump(T.q, 0.4, 0.45, 0.55, 0.62));
      b.wander(1, 4, 0.5);
    },
  },
  carry: {
    /** a box; also pie, bag, bucket, shoebox, crate, tray */
    things: (b): Things =>
      b.kind === 'bucket' ? { load: ['bucket', 'R'] } : b.kind === 'tray' ? { load: ['tray', 'root'] } : { load: [b.kind || 'box', 'chest'] },
    walk: true,
    rest: [0, 0, 0],
    pose(b) {
      const H = b.H,
        k = b.kind || 'box',
        w = b.walk;
      if (!b.sit && w < 0.5) weight(b, 0.5);
      if (k === 'bucket') {
        /* one arm is long, the other one flies out, the back pulls the other way */
        b.hand('R', -b.d.wide(b.J.haR.y) - 0.085, b.J.haR.y + 0.012 * H, 0.015 * H, {
          on: 'chest',
          h: [0, 0.1, 1],
          n: [1, 0, 0],
          r: 0.009,
          el: [-1, -0.2, -0.4],
        });
        b.a('spine', 0, 0, -0.1);
        b.a('chest', 0, 0, -0.07);
        b.a('neck', 0, 0, 0.12);
        b.a('upL', 0, 0, 0.42 + 0.1 * w);
        b.a('loL', -0.25);
        b.wander(1 - w, 9);
        return;
      }
      if (k === 'tray') {
        const p = b.at('chest', -0.13 * H, 0.86 * H, 0.09 * H);
        b.hand('R', p[0], p[1], p[2], { at: 'palm', f: [-0.35, 0, -1], n: [0, 1, 0], el: [-0.9, -1, 0.2], hand: 'spread' });
        b.lay('load', p[0], p[1] + 0.004, p[2]);
        if (w < 0.5) pocket(b, 'L', 1);
        b.wander(1 - w, 6);
        return;
      }
      if (k === 'bag') {
        /* in the crook of one arm, the other hand on top */
        const y = 0.5 * H,
          z = b.d.front(0.6 * H) + 0.075;
        b.lay('load', 0.045 * H, y, z, -0.06, 0.15, -0.05);
        b.hand('L', -0.02 * H, y + 0.06, z + 0.09, {
          on: 'chest',
          at: 'palm',
          f: [-1, 0.05, 0.05],
          n: [0, 0.1, -1],
          el: [1, -1, 0.1],
          hand: 'clasp',
        });
        b.hand('R', -0.075 * H, y + 0.14 * H, z + 0.06, {
          on: 'chest',
          at: 'palm',
          f: [0.7, 0.45, 0.5],
          n: [0.75, 0, -0.6],
          el: [-0.9, -1, 0],
          hand: 'clasp',
          w: 1 - 0.8 * w,
        });
        b.a('spine', -0.05);
        b.wander(1 - w, 9);
        return;
      }
      const flat = k === 'pie',
        half = flat ? 0.132 : k === 'shoebox' ? 0.167 : k === 'crate' ? 0.2 : 0.198,
        deep = flat ? 0.14 : k === 'shoebox' ? 0.1 : 0.145,
        y = (flat ? 0.575 : 0.5) * H,
        z = Math.max(b.d.front(y), b.d.front(y + 0.1 * H)) + deep + (flat ? 0.05 : 0.008);
      b.lay('load', 0, y, z, flat ? 0 : -0.05);
      for (const [s, q] of S)
        b.hand(s, q * (flat ? 0.1 : half - 0.01), y - 0.004, z + (flat ? 0.0 : 0.02), {
          on: 'chest',
          at: 'palm',
          f: flat ? [-q * 0.3, 0, 1] : [-q * 0.75, 0.05, 0.65],
          n: [0, 1, 0],
          el: [q * 0.8, -1, -0.3],
          hand: 'tray',
        });
      b.a('spine', flat ? 0 : -0.07);
      b.a('chest', flat ? 0 : -0.04);
      b.a('neck', 0.06);
      if (flat) b.look(0, y, z + 0.3, 0.6);
      else b.wander(1 - w, 9);
    },
  },
  fold: {
    things: { shirt: ['shirt', 'root'] },
    rest: [13, 20, 2.4],
    pose(b) {
      const H = b.H,
        q = cyc(b.t, 6.6),
        top = b.table ? b.top : 0.86,
        edge = b.table ? b.edge : 0.24,
        /* up, look at it, once across, once down, onto the pile, take the next */
        up = smooth(0, 0.14, q) * (1 - smooth(0.62, 0.76, q)),
        across = smooth(0.26, 0.4, q),
        down = smooth(0.44, 0.58, q),
        away = smooth(0.84, 0.92, q) * (1 - smooth(0.97, 1, q)),
        hw = lerp(0.225, 0.075, across),
        y = lerp(top + 0.09, 0.79 * H + (b.sit ? b.an.y : 0), up),
        z = lerp(edge + 0.17, 0.215 * H, up);
      b.ground();
      const shirt = b.things.shirt;
      if (shirt) {
        shirt.position.set(0, y - 0.012 - 0.05 * (1 - up), z);
        /* flat when it lies down */
        shirt.rotation.set(-(1 - up) * 1.45, 0, 0);
        shirt.scale.set((lerp(1, 0.36, across) * hw) / lerp(0.225, 0.075, across), lerp(1, 0.46, down), 1 + 0.5 * across);
        shirt.visible = away < 0.5;
      }
      for (const [s, k] of S)
        b.hand(s, k * (hw + 0.1 * away), y + 0.02 * away, z + 0.012, {
          h: [-k * 0.2, 0.7 * up, -0.5 - 0.5 * (1 - up)],
          f: [-k * 0.3, -0.55, 0.75],
          el: [k, -0.8, -0.25],
          hand: up > 0.4 ? 'pinch' : 'flat',
          k: 14,
        });
      b.a('neck', 0.08);
      b.a('spine', 0.1 * (1 - up));
      if (b.rest < 0.5) b.look(0, y - 0.15 * up, z + 0.02, 0.8);
      else b.wander(1, 8);
    },
  },
  pour: {
    /** goes round with the pot; at a counter the cup stands on it */
    things: { pot: ['pot', 'R'], cup: ['mug', 'root'] },
    rest: [0, 0, 0],
    pose(b) {
      const H = b.H,
        q = cyc(b.t, 7.4),
        on = bump(q, 0.1, 0.24, 0.46, 0.56) * (1 - b.near * 0.7),
        tip = bump(q, 0.2, 0.27, 0.42, 0.49) * (1 - b.near),
        T = b.table;
      b.ground();
      const cup: V3 = T ? [0.01 * H, b.top + 0.05, b.edge + 0.15] : b.at('chest', 0.055 * H, 0.565 * H, 0.2 * H),
        rest: V3 = T ? [-0.12 * H, b.top + 0.115, b.edge + 0.08] : b.at('chest', -0.12 * H, 0.57 * H, 0.17 * H),
        at = between(rest, [cup[0] - 0.115, cup[1] + 0.155 + 0.03 * tip, cup[2] - 0.02], on);
      /* the spout is out in front of the fist: the arm turns, not the wrist */
      b.hand('R', at[0], at[1], at[2], {
        h: [0.62 * tip, 1 - 0.35 * tip, 0],
        f: [0.95 * on + 0.1, 0, 1 - on * 0.85],
        r: 0.014,
        el: [-1, -0.35 - 0.5 * (1 - on), -0.1],
      });
      b.lay('cup', cup[0], cup[1], cup[2], 0, 2.2, 0);
      if (T) b.hand('L', 0.13 * H, b.top + 0.01, b.edge + 0.06, { at: 'palm', f: [-0.4, -0.1, 1], n: [0, -1, 0], el: [1, 0, -0.35], hand: 'clasp' });
      else b.hand('L', cup[0] + 0.036, cup[1], cup[2] + 0.005, { h: [0, 1, 0], n: [-1, 0, 0.1], r: 0.036, el: [0.85, -1, 0] });
      b.a('clR', 0, 0, -0.14 * on);
      if (on > 0.3) b.look(cup[0], cup[1], cup[2], 0.9);
      else b.wander(1, 6);
    },
  },
  watch: {
    rest: [0, 0, 0],
    pose(b) {
      if (b.sit) WORK.sit.pose(b);
      else (WAYS[b.way] || WAYS.behind)(b);
      const e = b.an.eyeOn;
      /* the head comes round slowly, a little later than whatever it follows */
      if (e) b.look(e.x, e.y, e.z, 1);
      else {
        const a = 0.75 * Math.sin(b.T * 0.23 + b.s * 9) + 0.25 * Math.sin(b.T * 0.61 + b.s * 4);
        b.look(Math.sin(a) * 9, b.H * 0.92, Math.cos(a) * 9, 0.9);
      }
      b.a('neck', 0.05 * Math.sin(b.T * 0.4));
    },
  },
  warm: {
    rest: [0, 0, 0],
    pose(b) {
      const H = b.H,
        n = cyc(b.t, 9 + 3 * b.s),
        rub = bump(n, 0.55, 0.6, 0.78, 0.84),
        stamp = bump(n, 0.86, 0.88, 0.96, 0.98),
        t = b.t,
        z = 0.215 * H,
        y = (b.sit ? 0.6 : 0.565) * H;
      if (!b.sit) {
        weight(b, 0.6 * (1 - stamp));
        for (const [s, k] of S) b.foot(s, k * b.J.ftL.x * 1.15, Math.max(0, Math.sin(t * 9) * k) * 0.05 * stamp, 0, { yaw: k * 0.18, k: 26 });
      }
      for (const [s, k] of S) {
        const m = k * 0.011 * Math.sin(t * 15) * rub;
        b.hand(s, k * lerp(0.075, 0.009, rub) * H, y + 0.004 * H * Math.sin(t * 1.7 + k) + 0.03 * H * rub, z + m - 0.05 * H * rub, {
          on: 'chest',
          at: 'palm',
          f: [-k * 0.12 * (1 - rub), 0.15 + 0.35 * rub, 1],
          n: [-k * rub, -(1 - rub) - 0.05, 0.25 * (1 - rub)],
          el: [k * 0.8, -1, -0.2],
          hand: rub > 0.4 ? 'flat' : 'spread',
          k: 22,
        });
      }
      b.a('spine', 0.05);
      b.a('clL', 0, 0, 0.09);
      b.a('clR', 0, 0, -0.09);
      if (cyc(b.T, 13 + 5 * b.s) < 0.55) b.look(0, 0.5, 0.7, 0.9);
      else b.wander(1, 6);
    },
  },
  chalk: {
    mode: 'kneel',
    things: { chalk: ['chalk', 'R'] },
    rest: [7, 11, 3.2],
    pose(b) {
      const H = b.H,
        r = b.rest,
        t = b.t,
        /* round shapes, then a long line */
        a = t * 3.1,
        far = 0.5 + 0.5 * Math.sin(t * 0.37),
        x = (-0.06 + 0.1 * Math.sin(t * 0.29)) * H + 0.05 * H * Math.cos(a),
        z = (0.27 + 0.07 * far) * H + 0.045 * H * Math.sin(a);
      b.a('hips', 0.52 * (1 - r) - 0.05);
      b.a('spine', 0.5 * (1 - r));
      b.a('chest', 0.26 * (1 - r));
      b.a('neck', -0.28 * (1 - r));
      b.hand('R', lerp(x, -0.12 * H, r), lerp(0.028, 0.3 * H, r), lerp(z, 0.16 * H, r), {
        at: 'tips',
        f: [0.25, -0.8, 0.5],
        n: [0.55, -0.25, -0.6],
        el: [-1, 0, -0.3],
        hand: 'pinch',
        k: 24,
      });
      /* the other hand holds them up. In the break it wipes a nose */
      b.hand('L', lerp(0.14 * H, 0.07 * H, r), lerp(0.012, 0.34 * H, r), lerp(0.2 * H, 0.17 * H, r), {
        at: 'palm',
        f: [0.2, -0.05, 1],
        n: [0, -1, 0],
        el: [1, 0.1, -0.3],
        hand: r > 0.5 ? 'rest' : 'spread',
      });
      if (r < 0.5) b.look(x, 0, z, 0.9);
      else {
        b.look(0, 0, 0.42 * H, 1);
        b.a('head', 0, 0, 0.22 * Math.sin(b.s * 9) * r);
      }
    },
  },
  paddle: {
    things: { paddle: ['paddle', 'R'] },
    walk: true,
    rest: [0, 0, 0],
    pose(b) {
      const H = b.H,
        q = cyc(b.t, 15),
        up = bump(q, 0.02, 0.07, 0.42, 0.48) * (1 - b.walk * 0.4),
        shake = up * 0.04 * Math.sin(b.t * 7) * bump(q, 0.07, 0.08, 0.13, 0.17);
      b.stand(1.35, 0, 0.3);
      b.hand('R', lerp(-0.15, -0.17, up) * H, lerp(0.485, 0.86, up) * H, lerp(0.03, 0.12, up) * H, {
        on: 'chest',
        h: [shake - 0.05, lerp(-0.9, 1, smooth(0.15, 0.7, up)), lerp(0.35, 0.06, up)],
        f: [0.1, lerp(-0.2, 0.2, up), 1],
        r: 0.014,
        el: [-0.8, -1, -0.3],
      });
      /* the other hand holds back a whole street */
      b.hand('L', lerp(0.17, 0.28, up) * H, lerp(0.47, 0.8, up) * H, lerp(0.02, 0.17, up) * H, {
        at: 'palm',
        f: [0.15, 1, 0],
        n: [0.45, 0, 1],
        el: [0.7, -1, -0.2],
        hand: 'flat',
        w: smooth(0.1, 0.6, up),
      });
      b.a('chest', -0.05 * up);
      b.a('neck', 0, 0.45 * Math.sin(b.t * 0.9) * up);
      if (up < 0.4) b.wander(1, 12);
    },
  },
  pole: {
    /** a long pole with a cup at the end, for letters and lamps out of reach */
    things: { pole: ['pole', 'R'] },
    rest: [10, 15, 3],
    pose(b) {
      const H = b.H,
        r = b.rest,
        t = b.t,
        tip: V3 = [0.12 * Math.sin(t * 0.7) + 0.03 * Math.sin(t * 3.1), 1, lerp(0.34 + 0.05 * Math.sin(t * 0.43), 0.06, r)],
        l = Math.hypot(...tip),
        h = tip.map((x) => x / l),
        y = lerp(0.62 + 0.03 * Math.sin(t * 1.3), 0.52, r) * H,
        x0 = lerp(-0.045, -0.13, r) * H,
        z0 = lerp(0.17, 0.15, r) * H,
        up = 0.235 * H;
      b.stand(1.3, 0.16 * H, 0.2);
      b.hand('R', x0, y, z0, { h, n: [1, 0, 0.15], r: 0.0155, el: [-0.9, -0.9, -0.2] });
      b.hand('L', x0 + h[0] * up, y + h[1] * up, z0 + h[2] * up, { h, n: [-1, 0, 0.1], r: 0.0155, el: [0.9, -0.8, 0], w: 1 - r * 0.9 });
      b.a('hips', -0.05 * (1 - r));
      b.a('spine', -0.08 * (1 - r));
      b.a('neck', -0.22 * (1 - r));
      b.a('head', -0.1 * (1 - r));
      if (r < 0.5) b.look(h[0] * 3, y + 2.4, z0 + 1, 1);
      else b.wander(1, 9);
    },
  },
  ladder: {
    /** up on a stepladder with a bulb; `ladder:hold` stands below and holds on to it */
    things: (b): Things => (b.kind === 'hold' ? {} : { tool: [b.kind && known(b.kind) ? b.kind : 'bulb', 'R'], steps: ['ladder', 'root'] }),
    rest: [9, 14, 2.8],
    pose(b) {
      const H = b.H,
        t = b.t,
        r = b.rest;
      if (b.kind === 'hold') {
        const z = Math.min(b.top ? 0.4 : 0.36, 0.45);
        for (const [s, k] of S) b.hand(s, k * 0.212, 0.72 * H, z, { h: [0, 1, 0.15], n: [-k, 0, 0.3], r: 0.02, el: [k, -0.8, -0.2] });
        b.stand(1.3, 0.1 * H, 0.15);
        b.a('neck', -0.2);
        if (r < 0.5) b.look(0.1 * Math.sin(b.T * 0.5), 3, 0.7, 1);
        else b.wander(1, 7);
        return;
      }
      /* on the fourth step */
      const n = b.kid ? 3 : 4,
        y = n * 0.26 + 0.012,
        L = 0.4,
        rung = L - 0.42 + 0.39 * ((n * 0.26) / 2.3),
        z = rung - 0.02,
        low = 0.018 * H * Math.sin(b.T * 0.6);
      b.lay('steps', 0, 0, L);
      b.hips(low, y - 0.012 * H, z - 0.05);
      for (const [s, k] of S) b.foot(s, k * b.J.ftL.x * 1.05, y, z - 0.03 * H, { yaw: k * 0.08, k: 40 });
      const u = cyc(t, 1.15),
        w = u < 0.6 ? smooth(0, 0.6, u) : 1 - smooth(0.6, 1, u),
        hx = -0.05 * H,
        hy = y + 1.12 * H,
        hz = z + 0.13 * H;
      b.hand('R', hx, lerp(hy, y + 0.7 * H, r), lerp(hz, z + 0.15 * H, r), {
        h: [0.05, 1, 0.1],
        n: [Math.cos(w * 1.4), 0, -Math.sin(w * 1.4)],
        el: [-1, -0.25, 0.2],
        hand: 'claw',
      });
      b.hand('L', 0.13, Math.min(2.285, y + 0.86 * H), L - 0.03, {
        at: 'palm',
        f: [-0.3, -0.25, 1],
        n: [-0.2, -1, 0],
        el: [0.9, -0.6, -0.2],
        hand: 'clasp',
      });
      b.a('spine', -0.05);
      b.a('neck', -0.3 * (1 - r));
      if (r < 0.5) b.look(hx, hy, hz + 0.02, 1);
      else b.wander(1, 9, 1);
    },
  },
  doze: {
    mode: 'doze',
    rest: [0, 0, 0],
    pose(b) {
      /* the chin sinks, a jerk, a look round to see who saw it, and down again */
      const T = 17 + 9 * b.s,
        q = cyc(b.t + b.s * T, T),
        jerk = q < 0.02 ? 1 - q / 0.02 : 0,
        up = q < 0.17 ? 1 - smooth(0.11, 0.17, q) : 0,
        sink = q > 0.17 ? 1 - Math.exp(-(q - 0.17) * 9) : 0,
        H = b.H,
        K = b.an.knees();
      b.a('neck', -0.2 * up + 0.06 * sink - 0.25 * jerk, 0, -0.2 * b.an.lean * up);
      b.a('head', -0.24 * up + 0.12 * sink - 0.2 * jerk + 0.015 * Math.sin(b.T * 1.6) * sink, 0, -0.26 * b.an.lean * up);
      b.a('chest', -0.1 * up);
      b.a('clL', 0, 0, 0.12 * jerk);
      b.a('clR', 0, 0, -0.12 * jerk);
      b.hand('L', 0.014 * H, K.y + 0.052 * H, b.d.front(b.J.hips.y + 0.04 * H) + 0.05 * H, {
        at: 'palm',
        f: [-0.85, -0.15, 0.3],
        n: [0, -0.7, -0.7],
        el: [1, -0.6, -0.4],
        hand: 'clasp',
        w: 1 - 0.6 * jerk,
      });
      b.hand('R', -0.014 * H, K.y + 0.036 * H, b.d.front(b.J.hips.y + 0.04 * H) + 0.055 * H, {
        at: 'palm',
        f: [0.85, -0.15, 0.3],
        n: [0, -0.7, -0.7],
        el: [-1, -0.6, -0.4],
        hand: 'rest',
        w: 1 - 0.6 * jerk,
      });
      b.an.shut = clamp(1.05 - 1.4 * up) * b.k;
      b.mouth(0.12 * sink);
      if (up > 0.3) b.look(Math.sin((q - 0.08) * 60) * 4, H * 0.85, 3, up);
    },
  },
  wave: {
    rest: [0, 0, 0],
    pose(b) {
      const H = b.H,
        T = 7 + 3 * b.s,
        q = cyc(b.t, T),
        on = Math.max(bump(q, 0, 0.05, 0.3, 0.37), b.near),
        t = b.T;
      if (!b.sit) {
        weight(b);
        if (b.kid) {
          const j = Math.abs(Math.sin(t * 7)) * on;
          b.hips(0, 0.02 * H * j, 0);
          for (const [s, k] of S) b.foot(s, k * b.J.ftL.x * 1.1, 0, 0, { pitch: 0.55 * j, yaw: k * 0.1, k: 30 });
        }
      }
      const w = Math.sin(t * 10.5) * on;
      b.hand('R', (-0.19 + 0.035 * w) * H, (0.99 + (b.kid ? 0.07 : 0)) * H, 0.07 * H, {
        on: 'chest',
        at: 'palm',
        f: [0.38 * w - 0.1, 1, 0],
        n: [0.1, 0, 1],
        el: [-1, -0.5, -0.1],
        hand: 'spread',
        w: on,
        k: 26,
      });
      b.a('clR', 0, 0, -0.16 * on);
      b.a('chest', 0, 0, 0.05 * on);
      const e = b.an.eyeOn;
      if (e && on > 0.2) b.look(e.x, e.y, e.z, 1);
      else b.wander(1, 9);
    },
  },
  push: {
    /** walks beside a bicycle, or stands there and holds it. The bicycle is on the right */
    walk: true,
    rest: [0, 0, 0],
    pose(b) {
      const H = b.H,
        x = -0.4,
        z = 0.12;
      if (b.walk < 0.3) weight(b, 0.5);
      b.hand('L', x + 0.262, 0.925, z + 0.258, { h: [1, 0.05, -0.4], n: [0, -1, -0.2], r: 0.016, el: [0.7, -0.8, -0.3] });
      b.hand('R', x + 0.01, 0.775, z - 0.17, { at: 'palm', f: [-0.35, -0.15, 1], n: [0, -1, 0], el: [-0.7, -0.4, -0.7], hand: 'clasp' });
      b.a('spine', 0.05, -0.12);
      b.a('chest', 0.03, -0.1);
      b.a('neck', 0, 0.12);
      b.wander(1 - b.walk, 9);
      void H;
    },
  },
  accordion: {
    things: { keys: ['keys', 'chest'], buttons: ['buttons', 'chest'], bellows: ['bellows', 'chest'] },
    rest: [0, 0, 0],
    pose(b) {
      const H = b.H,
        t = b.t,
        /* three in a bar, a breath of the bellows for every two bars */
        bar = 1.32,
        q = cyc(t, bar * 4),
        u = 0.5 - 0.5 * Math.cos(q * PI * 2),
        open = lerp(0.07, 0.3, u),
        beat = cyc(t, bar / 3),
        hit = Math.max(0, 1 - beat * 3),
        s = Math.sin(q * PI * 2),
        m = clamp(H / 1.72, 0.75, 1.05),
        y = 0.655 * H,
        z = Math.max(b.d.front(y), b.d.front(y - 0.1 * H)) + 0.1 * m,
        x0 = -0.03 * H;
      if (!b.sit) weight(b, 0.6);
      b.lay('keys', x0, y, z, 0, 0, -0.03, m);
      b.lay('buttons', x0 + open, y - 0.12 * open, z, 0, -0.1 * u, -0.28 * u, m);
      b.lay('bellows', x0, y, z, 0, 0, -0.14 * u, m);
      const be = b.things.bellows;
      if (be) be.scale.set(open / Math.cos(0.14 * u), m, m);
      const f = [0.4, 0.45, 0.45, 0.5, 0.35, 0.1, 0.2],
        n = Math.floor(t / (bar / 3));
      f[n % 2 ? 0 : 2] += 0.4 * hit;
      b.hand('R', x0 - 0.135 * m, y + (0.02 + 0.03 * Math.sin(n * 2.4)) * m, z + 0.035, {
        on: 'chest',
        at: 'tips',
        f: [0.85, 0.12, -0.35],
        n: [0.3, 0, -1],
        el: [-1, -0.6, -0.1],
        fingers: f,
        k: 20,
      });
      b.hand('L', x0 + open + 0.1 * m, y - 0.12 * open - 0.02, z, {
        on: 'chest',
        at: 'palm',
        f: [-0.05 - 0.28 * u, 0.25, 1],
        n: [-1, 0, 0],
        el: [1, -0.7, -0.1],
        hand: 'claw',
        k: 24,
      });
      b.a('hips', 0, 0.05 * s, 0.03 * s);
      b.a('spine', 0, 0, -0.05 * s);
      b.a('chest', 0, 0.05 * s, -0.04 * s);
      b.a('head', 0.05 * hit, 0.12 * s, 0.12 * Math.sin(q * PI * 2 + 0.7));
      /* one foot keeps time */
      if (b.sit) b.a('ftR', -0.28 * (n % 3 === 0 ? hit : hit * 0.4));
      else b.foot('R', -b.J.ftL.x * 1.25, 0, 0.05 * H, { yaw: -0.3, pitch: -0.24 * (n % 3 === 0 ? hit : hit * 0.4), k: 30 });
      b.wander(0.8, 7);
    },
  },
  poster: {
    /** a wall in front: one hand holds the paper, the other one staples the corners. In the break they step back and look at it */
    things: { poster: ['poster', 'root'], tool: ['stapler', 'R'] },
    rest: [9, 13, 3],
    pose(b) {
      const H = b.H,
        r = b.rest,
        w = Math.min(b.high.front, 0.62),
        q = cyc(b.t, 8.4) * 4,
        n = Math.floor(q),
        u = q - n,
        c = [
          [1, 1],
          [-1, 1],
          [1, -1],
          [-1, -1],
        ][n % 4],
        y = 0.88 * H,
        z = w - 0.012,
        hit = bump(u, 0.45, 0.5, 0.52, 0.62);
      weight(b, 0.4);
      b.lay('poster', 0, y + 0.135, z - 0.006, 0, PI);
      b.hand('L', lerp(0.03 - c[0] * 0.03, 0.15 * H, r), lerp(y - c[1] * 0.07, 0.5 * H, r), lerp(z - 0.004, 0.12 * H, r), {
        at: 'palm',
        f: [-0.2, 1, 0.05],
        n: [0, 0, 1],
        el: [0.9, -1, -0.1],
        hand: 'flat',
        w: 1 - r,
      });
      b.hand('R', lerp(c[0] * 0.085 - 0.01, -0.12 * H, r), lerp(y + c[1] * 0.125, 0.6 * H, r), lerp(z - 0.05 + 0.014 * hit, 0.17 * H, r), {
        h: [0.2, 1, 0.1],
        f: [0.35, 0.2, 1],
        r: 0.018,
        el: [-1, -0.7, -0.1],
        k: 15,
      });
      b.a('head', 0, 0, 0.16 * r * Math.sin(b.s * 8));
      b.look(c[0] * 0.05 * (1 - r), y + c[1] * 0.08 * (1 - r), z, 0.9);
    },
  },
  /** at a cabinet with a stick and two buttons: the whole body steers */
  play: {
    rest: [16, 26, 2],
    pose(b) {
      const H = b.H,
        t = b.t,
        top = b.table ? b.top : 0.6 * H,
        z = (b.table ? b.edge : 0.2 * H) + 0.1,
        n = Math.floor(t * 2.3 + b.s * 40),
        x = Math.sin(n * 77.7) * 913.1,
        a = (x - Math.floor(x)) * PI * 2,
        mash = Math.max(0, Math.sin(t * (17 + 6 * Math.sin(t * 0.7)))),
        sway = Math.sin(t * 1.9) * 0.6 + Math.sin(t * 3.3 + 1) * 0.4;
      b.stand(1.35, 0.1 * H, 0.2);
      b.hips(0.014 * H * sway, -0.012 * H, b.table && !b.sit ? b.closer(0.05, 1.35) : 0);
      b.a('hips', 0.06, 0, 0.05 * sway);
      b.a('spine', 0.08, 0, 0.04 * sway);
      b.a('chest', 0.04, 0, 0.05 * sway);
      b.a('head', 0, 0, 0.06 * sway);
      b.hand('L', 0.085 * H + 0.011 * Math.cos(a), top + 0.075, z + 0.011 * Math.sin(a), {
        h: [0.05 * Math.cos(a), 1, 0.05 * Math.sin(a)],
        n: [-1, 0, 0.3],
        r: 0.014,
        el: [0.9, -0.8, -0.3],
        k: 26,
      });
      b.hand('R', -0.085 * H, top + 0.035 - 0.008 * mash, z, {
        at: 'tips',
        f: [0.1, -0.3, 1],
        n: [0, -1, -0.2],
        el: [-0.9, -0.6, -0.3],
        fingers: [0.35 + 0.3 * mash, 0.5, 0.35 + 0.3 * (1 - mash), 0.5, 0.2, 0.1, 0.2],
        k: 26,
      });
      if (b.rest < 0.5) b.look(0, top + 0.42, z + 0.35, 1);
      else b.wander(1, 5);
      b.mouth(0.12 * smooth(0.6, 1, Math.sin(t * 0.5)));
    },
  },
  fish: {
    things: { rod: ['rod', 'R'] },
    rest: [0, 0, 0],
    pose(b) {
      const H = b.H,
        t = b.t,
        bite = bump(cyc(t, 16 + 6 * b.s), 0.9, 0.915, 0.93, 0.97),
        up = 0.42 + 0.06 * Math.sin(t * 0.5) + 0.35 * bite;
      if (!b.sit) weight(b, 0.7);
      b.hand('R', -0.075 * H, (0.585 + 0.02 * bite) * H, 0.18 * H, {
        on: 'chest',
        h: [0.06, up, 1],
        n: [1, 0.1, 0],
        r: 0.0125,
        el: [-0.8, -1, -0.3],
      });
      const h = [0.06, up, 1],
        l = Math.hypot(...h),
        g = 0.12;
      b.hand('L', -0.075 * H + (h[0] / l) * g, 0.585 * H + (h[1] / l) * g, 0.18 * H + (h[2] / l) * g, {
        on: 'chest',
        h: [0.06, up, 1],
        n: [-0.8, 0.6, 0],
        r: 0.0125,
        el: [0.8, -1, 0],
        w: b.sit || bite > 0.1 || Math.floor(t / 9) % 2 ? 1 : 0,
      });
      if (bite > 0.2) b.look(0, 0, 3, 1);
      else if (Math.floor(t / 5) % 3) b.look(0.3 * Math.sin(t * 0.2), 0, 4, 0.8);
      else b.wander(1, 9);
    },
  },
};
WORK.rake = {
  ...WORK.sweep,
  things: { rake: ['rake', 'R'] },
  /** long pulls towards the feet */
  pose(b) {
    const H = b.H,
      m = clamp(H / 1.72, 0.6, 1.06),
      L = 1.545 * m,
      u = cyc(b.t, 2.3),
      p = u < 0.58 ? smooth(0, 0.58, u) : 1 - smooth(0.58, 1, u),
      up = u < 0.58 ? 0 : Math.sin(((u - 0.58) / 0.42) * PI),
      still = Math.max(b.rest, b.talk),
      e = (1 - still) * (1 - b.walk),
      go = Math.max(still, b.walk),
      /* the hands go from low in front to high beside the ribs; where the tines are follows from the length of the handle */
      at: V3 = between([-0.09 * H, lerp(0.57, 0.68, p) * H, lerp(0.25, 0.05, p) * H], [-0.13 * H, 0.86 * H, 0.17 * H], go),
      low = lerp(0.03 + 0.14 * up, 0.04 + 0.08 * b.walk, go),
      side = lerp(lerp(0.03, -0.04, p) * m, -0.06, go),
      out = Math.sqrt(Math.max(0.01, L * L - (at[1] - low) ** 2 - side * side)) * lerp(1, 0.12, go),
      C: V3 = [at[0] + side, low, at[2] + out],
      d = at.map((x, i) => x - C[i]),
      l = Math.hypot(...(d as V3)),
      h = d.map((x) => x / l);
    b.things.rake?.scale.setScalar(m);
    /* the hand is not at the end of the handle but wherever it is on the way to it */
    b.hand('R', at[0], at[1], at[2], { h, n: [1, 0, 0.3], r: 0.0135, el: [-1, -0.5, -0.4], k: 22 });
    const g = 0.44 * m;
    b.hand('L', at[0] - h[0] * g, at[1] - h[1] * g, at[2] - h[2] * g, {
      h,
      n: [-1, 0, 0.2],
      r: 0.0135,
      el: [0.9, -0.8, -0.1],
      w: 1 - Math.max(b.walk, b.talk * 0.9),
      k: 22,
    });
    b.stand(1.35, 0.2 * H * e, 0.24);
    b.hips(0, -0.022 * H * e, lerp(0.03, -0.035, p) * H * e);
    b.a('hips', lerp(0.2, 0.02, p) * e);
    b.a('spine', lerp(0.22, 0.0, p) * e, -0.08 * e);
    b.a('chest', 0.06 * e);
    if (still < 0.5) b.look(C[0], 0, C[2]);
    else b.wander(1, 12);
  },
};
/** which way somebody stands when nobody says so */
export function wayOf(b: Body, taken: string[] = []) {
  const L = b.an.B.L,
    all = b.kid
      ? ['fidget']
      : b.old > 0.45
        ? ['behind', 'front', 'hip', 'folded']
        : (L.fem ?? 0) > 0.5
          ? ['folded', 'hip', 'front', 'loose']
          : ['pockets', 'folded', 'back', 'hip', 'loose'],
    free = all.filter((w) => !taken.includes(w)),
    l = free.length ? free : all;
  return l[Math.floor(b.s * 997) % l.length];
}
