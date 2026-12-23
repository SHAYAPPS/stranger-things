// What hands do all day: the long jobs behind `actor.busy('sweep')`. One entry per job, laid over the way somebody stands or sits.
// A job is a function that is asked for every picture: where are the hands now, where do they look. `b.t` is the time spent working: it stands
// still during the small breaks, and while somebody walks, talks or makes a gesture. Places are in metres from between the feet (see limbs.ts).
import type * as THREE from 'three';
import type { Anim } from './anim';
import type { BoneName } from './character';
import type { Reach, Side } from './limbs';
import { clamp, lerp, PI, smooth } from '../core/util';

export interface Job {
  /** what it needs: a name for it here, the thing (props.ts), and where it is: in a hand, on a bone, or 'root' for something the job moves itself */
  things?: Record<string, [thing: string, where: Side | BoneName | 'root']>;
  /** sits or kneels by itself */ mode?: 'sit' | 'doze';
  /** goes on while they walk: what is in the hands stays there */ walk?: boolean;
  /** seconds between two small breaks, and how long one is (0: none) */ rest?: [number, number, number];
  pose(b: Body): void;
}
const S: [Side, number][] = [
  ['L', 1],
  ['R', -1],
];
/** up at a, down again at d, with soft edges */
const bump = (x: number, a: number, b: number, c: number, d: number) => smooth(a, b, x) * (1 - smooth(c, d, x));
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
    this.an.limbs.hand(s, x, y, z, { ...o, w: (o.w ?? 1) * this.k });
  }
  foot(s: Side, x: number, y: number, z: number, o: { yaw?: number; pitch?: number; roll?: number; w?: number; knee?: number; k?: number } = {}) {
    this.an.limbs.foot(s, x, y, z, { ...o, w: (o.w ?? 1) * this.k });
  }
  /** move the hips: to the left, up, forward */
  hips(x: number, y: number, z: number) {
    this.an.move(x * this.k, y * this.k, z * this.k);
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
function fold(b: Body, w = 1) {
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

export const WORK: Record<string, Job> = {
  stand: {
    walk: false,
    rest: [0, 0, 0],
    pose(b) {
      (WAYS[b.way] || WAYS.loose)(b);
      if (b.way !== 'fidget') b.wander();
    },
  },
  lean: {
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
    rest: [0, 0, 0],
    pose(b) {
      const H = b.H,
        K = b.an.knees(),
        beside = b.kind !== '',
        n = Math.floor(b.T / (19 + 9 * b.s) + b.s * 6) % 3,
        way = b.way || (b.old > 0.4 ? ['knees', 'lap', 'knees'][n] : b.kid ? 'knees' : ['knees', 'fore', 'lap'][n]);
      if (way === 'fore' && !beside) {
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
      b.a('head', 0, 0, 0.04 * Math.sin(b.T * 0.31));
      b.wander(1, 7, 0.2);
    },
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
