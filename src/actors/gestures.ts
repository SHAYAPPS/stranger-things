// Short things: what `actor.do('point')` does, and the small habits people have while nobody says anything ('glasses', 'neck', 'scuff').
// Written like the jobs in work.ts: a function that is asked for every picture. `t` is how long it has been going on, `b.k` how much of it there is
// just now. Places are in metres from between the feet; x is counted outwards here, so that everything works with either hand (see `put`).
import type { Reach, Side } from './limbs';
import { bump, fold, SIDES, type Body } from './work';
import { clamp, lerp, smooth } from '../core/util';

export interface Gesture {
  /** seconds. Without it they go on until somebody tells them something else */ d?: number;
  /** how long it takes to get there, and back */ in?: number;
  out?: number;
  /** which hands it needs: 'one' takes the right one, or the left one if there is something in the right */ hands?: 'one' | 'both' | 'none';
  /** goes on with whatever is in the hand */ full?: boolean;
  /** a habit: something people do while they wait */ idle?: boolean;
  pose(b: Body, t: number): void;
}
/** send a hand somewhere. Everything that has an x is counted outwards: the same numbers for the left hand and for the right */
const put = (b: Body, s: Side, x: number, y: number, z: number, o: Reach = {}) => {
  if (!b.can(s)) return;
  const q = s === 'L' ? 1 : -1,
    m = (v?: number[]) => v && [v[0] * q, v[1], v[2]];
  b.hand(s, x * q, y, z, { ...o, f: m(o.f), n: m(o.n), h: m(o.h), el: m(o.el) });
};
/** places on a face, seen from between the feet: move with it (`on: 'head'`) */
const spots = (b: Body) => {
  const J = b.J,
    hh = b.an.B.hh,
    m = b.d.mouth;
  return { eye: J.eyeL.y, eyeX: J.eyeL.x, front: J.eyeL.z + 0.012 * b.H, mouth: m[1], lips: m[2], top: J.head.y + 0.72 * hh, hh };
};
/** bend down or lean over to something at y, z; the feet stay where they are */
const down = (b: Body, y: number, z: number) => {
  const H = b.H,
    q = clamp((0.56 * H - y) / (0.5 * H)),
    far = clamp((Math.hypot(z, Math.max(0, 0.78 * H - y - 0.28 * H * q)) - 0.3 * H) / (0.35 * H));
  if (b.sit) {
    b.a('hips', 0.25 * far + 0.2 * q);
    b.a('spine', 0.3 * far + 0.4 * q);
    return;
  }
  b.hips(0, -0.25 * H * q, -0.035 * H * q);
  b.a('hips', 0.42 * q + 0.14 * far);
  b.a('spine', 0.42 * q + 0.2 * far);
  b.a('chest', 0.1 * q + 0.08 * far);
  b.a('neck', -0.25 * q);
  if (q > 0.12) b.stand(1.25, 0.1 * H * q, 0.2);
};
const wob = (t: number, f: number) => Math.sin(t * f);

/** two people: what their hands do is worked out between them (pair.ts) */
const both = (hands: Gesture['hands'], out = 0.4): Gesture => ({ in: 0.5, out, hands, full: true, pose: (b) => b.an.pair?.pose(b.an, b) });
export const GESTURES: Record<string, Gesture> = {
  hug: both('both'),
  arm: both('one'),
  hands: both('one'),
  carry: both('both'),
  shrug: {
    d: 1.4,
    in: 0.2,
    hands: 'both',
    pose(b) {
      const H = b.H;
      for (const [s, q] of SIDES) {
        put(b, s, 0.19 * H, 0.6 * H, 0.13 * H, {
          on: 'chest',
          at: 'palm',
          f: [0.75, 0.12, 0.6],
          n: [0.1, 1, 0.1],
          el: [0.35, -1, -0.35],
          hand: 'tray',
        });
        b.a(`cl${s}`, 0, 0, q * 0.32);
      }
      b.a('neck', 0.06);
      b.a('head', -0.02, 0, 0.13);
    },
  },
  /** at `at`, or at whatever they are looking at */
  point: {
    d: 2.2,
    hands: 'one',
    full: false,
    pose(b, t) {
      const H = b.H,
        q = b.side === 'L' ? 1 : -1,
        S = b.J[`up${b.side}`],
        g = b.goal ?? [q * 0.12 * H, 0.78 * H, 3],
        d = [g[0] - S.x, g[1] - S.y, g[2] - S.z],
        yaw = clamp(Math.atan2(d[0], d[2]) * q, -0.9, 1.75),
        flat = Math.hypot(d[0], d[2]),
        pitch = clamp(Math.atan2(d[1], flat), -0.9, 1.1),
        dir = [Math.sin(yaw), Math.tan(pitch), Math.cos(yaw)],
        l = Math.hypot(dir[0], dir[1], dir[2]),
        L = Math.min((b.d.up + b.d.lo) * 0.985 + 0.075 * b.d.hand, Math.hypot(flat, d[1]) - 0.02),
        /* the arm is thrown out, and comes to rest a little lower */
        v = 1 + 0.03 * wob(t, 9) * Math.exp(-t * 5);
      put(b, b.side, S.x * q + (dir[0] / l) * L * v, S.y + (dir[1] / l) * L * v, S.z + (dir[2] / l) * L * v, {
        at: 'tips',
        f: dir,
        n: [-0.35, -1, 0],
        el: [0.5, -1, -0.2],
        hand: 'point',
        k: 20,
      });
      b.a('spine', 0, clamp(yaw, -0.6, 1) * q * 0.14);
      b.a('chest', 0, clamp(yaw, -0.6, 1) * q * 0.14);
      b.a(`cl${b.side}`, 0, 0, q * 0.1);
    },
  },
  wave: {
    d: 2,
    hands: 'one',
    full: false,
    pose(b, t) {
      const H = b.H,
        q = b.side === 'L' ? 1 : -1,
        w = wob(t, 10.5) * smooth(0.15, 0.4, t);
      put(b, b.side, (0.175 + 0.04 * w) * H, 0.94 * H, 0.09 * H, {
        at: 'palm',
        f: [0.1 + 0.55 * w, 1, 0.05],
        n: [0.1, 0, 1],
        el: [0.85, -1, -0.1],
        hand: 'spread',
        k: 30,
      });
      b.a(`cl${b.side}`, 0, 0, q * 0.22);
      b.a('spine', 0, 0, -q * 0.05);
      b.a('head', 0, 0, q * 0.05);
    },
  },
  /** take, touch, open: at `at`, or straight in front */
  reach: {
    d: 1.1,
    hands: 'one',
    full: false,
    pose(b) {
      const H = b.H,
        q = b.side === 'L' ? 1 : -1,
        g = b.goal ? [b.goal[0] * q, b.goal[1], b.goal[2]] : [0.05 * H, 0.7 * H, 0.37 * H];
      down(b, g[1], Math.hypot(g[0], g[2]));
      b.a('chest', 0, -q * 0.12);
      put(b, b.side, g[0], g[1], g[2], { at: 'palm', f: [-0.05, 0.12, 1], n: [-1, -0.2, 0], el: [0.55, -1, -0.3], hand: 'clasp' });
    },
  },
  /** something on the ground */
  low: {
    d: 1.4,
    hands: 'one',
    full: false,
    pose(b) {
      const H = b.H,
        q = b.side === 'L' ? 1 : -1,
        g = b.goal ? [b.goal[0] * q, b.goal[1], b.goal[2]] : [0.05 * H, 0.09 * H, 0.27 * H];
      down(b, g[1], Math.hypot(g[0], g[2]));
      put(b, b.side, g[0], g[1], g[2], { at: 'palm', f: [-0.1, -0.75, 0.65], n: [-0.8, -0.4, -0.2], el: [0.7, -0.4, -0.4], hand: 'clasp' });
      const o: Side = b.side === 'L' ? 'R' : 'L';
      /* the other hand on the knee */
      if (!b.sit)
        put(b, o, b.J.thL.x + 0.015 * H, b.J.shL.y + 0.05 * H, 0.06 * H, {
          on: `sh${o}`,
          at: 'palm',
          f: [-0.35, -0.7, 0.6],
          n: [-0.1, -0.5, -1],
          el: [1, 0.1, 0],
          hand: 'clasp',
        });
    },
  },
  /** hands over the ears, head between the shoulders */
  cover: {
    d: 3,
    in: 0.16,
    hands: 'both',
    pose(b, t) {
      const e = b.d.ear,
        h = b.J.head;
      for (const [s, q] of SIDES) {
        put(b, s, e[0] + 0.006, h.y + e[1], h.z + e[2], {
          on: 'head',
          at: 'palm',
          f: [-0.12, 0.85, -0.5],
          n: [-1, 0, 0],
          el: [0.9, -0.55, 0.55],
          hand: 'flat',
        });
        b.a(`cl${s}`, 0, 0, q * 0.26);
      }
      b.a('spine', 0.24);
      b.a('neck', 0.24, 0.02 * wob(t, 15));
      b.hips(0, -0.03 * b.H, 0);
    },
  },
  /** a lever, a rope, a crank: down with both hands and all their weight */
  pull: {
    d: 1.6,
    in: 0.22,
    hands: 'both',
    full: true,
    pose(b, t) {
      const H = b.H,
        u = smooth(0.35, 1.15, t),
        g = b.goal,
        z = g ? clamp(g[2], 0.12 * H, 0.34 * H) : 0.2 * H,
        y = lerp(g ? g[1] : 1.02 * H, 0.6 * H, u),
        x = g ? g[0] : 0;
      for (const [s, q] of SIDES)
        put(b, s, q * x + 0.045 * H, y + (s === 'R' ? 0.05 * H : 0), z, { h: [1, 0, 0], n: [0, 0, 1], r: 0.014, el: [0.6, -0.6, -0.5], k: 26 });
      b.a('hips', 0.2 * u);
      b.a('spine', 0.26 * u - 0.1 * (1 - u));
      b.hips(0, -0.075 * H * u + 0.012 * H * (1 - u), -0.03 * H * u);
      b.stand(1.2, 0.1 * H, 0.2);
    },
  },
  /** arms folded */
  cross: {
    in: 0.4,
    hands: 'both',
    pose(b) {
      fold(b);
      b.a('chest', -0.03);
    },
  },
  hips: {
    in: 0.4,
    hands: 'both',
    pose(b) {
      const y = b.J.hips.y + 0.045 * b.H;
      for (const [s] of SIDES)
        put(b, s, b.d.wide(y) + 0.004, y, 0.012 * b.H, {
          on: 'hips',
          at: 'palm',
          f: [-0.15, -0.42, 0.9],
          n: [-1, 0, -0.1],
          el: [1, 0.05, -0.28],
          hand: 'clasp',
        });
      b.a('chest', -0.05);
    },
  },
  /** thinks: knuckles under the chin, the other arm holds the elbow */
  chin: {
    d: 3.4,
    in: 0.4,
    hands: 'both',
    pose(b, t) {
      const H = b.H,
        f = spots(b),
        q = b.side === 'L' ? 1 : -1,
        o: Side = b.side === 'L' ? 'R' : 'L',
        y = b.J.chest.y + 0.006 * H;
      put(b, b.side, 0.012 * H, f.mouth - 0.16 * f.hh, f.lips - 0.06 * f.hh, {
        on: 'head',
        at: 'tips',
        f: [-0.35, 0.72, -0.4],
        n: [-0.35, 0.1, -1],
        el: [0.35, -1, 0.1],
        hand: 'pinch',
      });
      put(b, o, -0.075 * H, y, b.d.front(y) * 0.75 + 0.028 * H, {
        on: 'chest',
        at: 'palm',
        f: [-1, 0.1, 0.05],
        n: [0, 0.75, -0.6],
        el: [0.8, -1, 0.1],
        hand: 'clasp',
      });
      b.a('neck', 0.08);
      b.a('head', 0.02 * wob(t, 2.2), q * 0.06, q * 0.07);
    },
  },
  /** hands somebody something, or holds out a hand to take it */
  hold: {
    in: 0.3,
    hands: 'one',
    full: true,
    pose(b) {
      const H = b.H,
        q = b.side === 'L' ? 1 : -1,
        g = b.goal ? [b.goal[0] * q, b.goal[1], b.goal[2]] : [0.045 * H, 0.63 * H, 0.31 * H],
        full = !!b.an.holds[b.side];
      put(
        b,
        b.side,
        g[0],
        g[1],
        g[2],
        full
          ? { h: [0, 0.9, 0.35], n: [-1, 0, 0], el: [0.5, -1, -0.2] }
          : { at: 'palm', f: [-0.1, 0.05, 1], n: [0, 1, -0.05], el: [0.5, -1, -0.2], hand: 'tray' },
      );
      b.a('spine', 0.05);
    },
  },
  flinch: {
    d: 1,
    in: 0.09,
    out: 0.5,
    hands: 'both',
    pose(b, t) {
      const H = b.H,
        e = Math.exp(-t * 2.2);
      for (const [s, q] of SIDES) {
        put(b, s, 0.075 * H, (0.79 + (s === 'R' ? 0.04 : 0)) * H, 0.17 * H, {
          on: 'chest',
          at: 'palm',
          f: [-0.2, 1, 0.12],
          n: [-0.15, 0, 1],
          el: [0.8, -1, 0],
          hand: 'spread',
          k: 30,
        });
        b.a(`cl${s}`, 0, 0, q * 0.25);
      }
      b.a('hips', -0.1 * e);
      b.a('spine', -0.16 * e - 0.04);
      b.a('neck', 0.1);
      b.hips(0, -0.04 * H, -0.05 * H * e);
      b.stand(1.15, 0.12 * H, 0.2);
    },
  },
  yell: {
    d: 1.8,
    hands: 'both',
    pose(b) {
      const f = spots(b);
      for (const [s] of SIDES)
        put(b, s, 0.24 * f.hh, f.mouth - 0.02 * f.hh, f.lips + 0.03 * f.hh, {
          on: 'head',
          at: 'palm',
          f: [-0.08, 0.5, 0.85],
          n: [-1, 0, -0.1],
          el: [0.85, -0.8, 0.1],
          hand: 'clasp',
        });
      b.a('chest', -0.13);
      b.a('neck', -0.1);
      b.a('head', -0.05);
    },
  },
  /** both hands open: here, take it */
  offer: {
    d: 2.6,
    in: 0.35,
    hands: 'both',
    full: true,
    pose(b) {
      const H = b.H;
      for (const [s] of SIDES)
        if (b.an.holds[s]) put(b, s, 0.04 * H, 0.645 * H, 0.27 * H, { h: [0, 0.95, 0.3], n: [-1, 0, 0], el: [0.5, -1, -0.2] });
        else put(b, s, 0.036 * H, 0.63 * H, 0.28 * H, { at: 'palm', f: [-0.25, 0.06, 1], n: [-0.2, 1, 0], el: [0.5, -1, -0.2], hand: 'tray' });
      b.a('spine', 0.07);
    },
  },
  // ---------- newer ones
  /** a finger on the lips */
  hush: {
    d: 1.9,
    hands: 'one',
    full: false,
    pose(b) {
      const f = spots(b);
      put(b, b.side, 0.004, f.mouth + 0.05 * f.hh, f.lips + 0.05 * f.hh, {
        on: 'head',
        at: 'tips',
        f: [-0.12, 1, -0.06],
        n: [-0.8, 0, -0.6],
        el: [0.5, -1, 0.05],
        hand: 'point',
      });
      b.a('neck', 0.05);
    },
  },
  /** come here */
  beckon: {
    d: 1.7,
    hands: 'one',
    full: false,
    pose(b, t) {
      const H = b.H,
        u = 0.5 + 0.5 * wob(t, 10);
      put(b, b.side, 0.09 * H, (0.72 + 0.015 * u) * H, (0.27 - 0.03 * u) * H, {
        at: 'palm',
        f: [-0.1, 0.55 + 0.35 * u, 1 - 0.6 * u],
        n: [0, 1 - 0.3 * u, -0.7 * u - 0.1],
        el: [0.6, -1, -0.2],
        fingers: [0.15 + 0.9 * u, 0.2 + 1.1 * u, 0.2 + 0.95 * u, 0.25 + 1.1 * u, 0.1, 0.1, 0.2],
        k: 26,
      });
      b.a('head', -0.06 * u);
    },
  },
  /** a hand on the heart */
  heart: {
    d: 2.6,
    in: 0.35,
    hands: 'one',
    full: false,
    pose(b) {
      const H = b.H,
        y = b.J.chest.y + 0.055 * H;
      put(b, b.side, -0.02 * H, y, b.d.front(y) + 0.004, {
        on: 'chest',
        at: 'palm',
        f: [-0.9, 0.42, 0],
        n: [0, 0, -1],
        el: [0.8, -1, 0.15],
        hand: 'clasp',
      });
      b.a('head', 0.05, 0, 0.05);
    },
  },
  thumb: {
    d: 1.7,
    hands: 'one',
    full: false,
    pose(b) {
      const H = b.H;
      put(b, b.side, 0.07 * H, 0.68 * H, 0.27 * H, { at: 'palm', f: [-0.5, 0, 0.85], n: [-0.85, 0, -0.5], el: [0.5, -1, -0.2], hand: 'thumb' });
      b.a('head', -0.05, 0, 0.05);
    },
  },
  clap: {
    d: 2.4,
    in: 0.2,
    hands: 'both',
    pose(b, t) {
      const H = b.H,
        u = Math.abs(wob(t, 13));
      for (const [s, q] of SIDES)
        put(b, s, 0.004 * H + 0.055 * H * u, 0.68 * H + q * 0.012 * H, 0.22 * H, {
          on: 'chest',
          at: 'palm',
          f: [0.1, 0.75, 0.6],
          n: [-1, 0, 0],
          el: [0.7, -1, -0.1],
          hand: 'flat',
          k: 40,
        });
    },
  },
  /** both fists up, and off the ground */
  cheer: {
    d: 1.9,
    in: 0.18,
    hands: 'both',
    full: true,
    pose(b, t) {
      const H = b.H,
        hop = Math.max(0, wob(t, 8.5)) * (1 - smooth(1.1, 1.5, t));
      for (const [s, q] of SIDES) {
        put(b, s, 0.15 * H, (1.03 + 0.03 * hop) * H, 0.05 * H, {
          at: 'palm',
          f: [-0.1, 1, 0],
          n: [-0.3, 0, 1],
          el: [1, -0.3, 0],
          hand: 'fist',
          k: 26,
        });
        b.a(`cl${s}`, 0, 0, q * 0.3);
      }
      b.hips(0, 0.05 * H * hop * (b.old > 0.4 ? 0.15 : 1), 0);
      b.a('chest', -0.1);
      b.a('head', -0.1);
    },
  },
  sigh: {
    d: 2,
    in: 0.1,
    out: 0.7,
    hands: 'none',
    pose(b, t) {
      const u = bump(t, 0, 0.6, 0.8, 1.25),
        d = smooth(0.8, 1.3, t);
      for (const [s, q] of SIDES) b.a(`cl${s}`, 0, 0, q * (0.2 * u - 0.09 * d));
      b.a('chest', -0.1 * u + 0.1 * d);
      b.a('spine', 0.06 * d);
      b.a('head', -0.08 * u + 0.12 * d);
      b.mouth(0.12 * bump(t, 0.7, 0.9, 1.2, 1.7));
    },
  },
  /** the palm on the forehead: how could anybody */
  palm: {
    d: 2.3,
    hands: 'one',
    full: false,
    pose(b) {
      const f = spots(b);
      put(b, b.side, 0.02 * f.hh, f.eye + 0.17 * f.hh, f.front - 0.02 * f.hh, {
        on: 'head',
        at: 'palm',
        f: [-0.45, 0.85, -0.2],
        n: [0, -0.15, -1],
        el: [0.6, -1, 0.3],
        hand: 'flat',
      });
      b.a('neck', 0.2);
      b.a('head', 0.14);
    },
  },
  /** palms together: please */
  plead: {
    d: 2.8,
    in: 0.35,
    hands: 'both',
    pose(b, t) {
      const H = b.H;
      for (const [s] of SIDES)
        put(b, s, 0.004, (0.7 + 0.008 * wob(t, 7)) * H, 0.16 * H, {
          on: 'chest',
          at: 'palm',
          f: [0, 0.9, 0.3],
          n: [-1, 0, 0],
          el: [0.8, -1, -0.1],
          hand: 'flat',
        });
      b.a('spine', 0.06);
      b.a('head', 0.03, 0, 0.07);
      b.hips(0, -0.02 * H, 0);
      b.stand(1.05, 0, 0.12);
    },
  },
  bow: {
    d: 2,
    in: 0.45,
    out: 0.6,
    hands: 'one',
    pose(b) {
      const H = b.H,
        y = b.J.spine.y + 0.03 * H;
      put(b, b.side, -0.02 * H, y, b.d.front(y) + 0.006, {
        on: 'spine',
        at: 'palm',
        f: [-1, -0.1, 0],
        n: [0, 0, -1],
        el: [0.9, -0.8, 0],
        hand: 'flat',
      });
      b.a('hips', 0.5);
      b.a('spine', 0.16);
      b.a('neck', 0.12);
      b.hips(0, -0.01 * H, -0.06 * H);
      b.stand(0.9, 0, 0.25);
    },
  },
  /** looks far away, a hand over the eyes */
  shade: {
    d: 3.2,
    in: 0.3,
    hands: 'one',
    full: false,
    pose(b, t) {
      const f = spots(b);
      put(b, b.side, 0.16 * f.hh, f.eye + 0.2 * f.hh, f.front + 0.02 * f.hh, {
        on: 'head',
        at: 'tips',
        f: [-0.95, 0.1, 0.25],
        n: [0, -1, 0.1],
        el: [0.95, -0.7, 0.2],
        hand: 'flat',
      });
      b.a('spine', 0.05, 0.12 * wob(t, 1.3));
      b.a('neck', -0.02, 0.1 * wob(t, 1.3));
    },
  },
  /** a hand behind the ear: what was that? */
  listen: {
    d: 2.8,
    in: 0.25,
    hands: 'one',
    full: false,
    pose(b) {
      const e = b.d.ear,
        h = b.J.head,
        q = b.side === 'L' ? 1 : -1;
      put(b, b.side, e[0] + 0.02, h.y + e[1] - 0.004 * b.H, h.z + e[2] - 0.018 * b.H, {
        on: 'head',
        at: 'palm',
        f: [0.12, 0.9, 0.3],
        n: [-0.45, 0, 0.9],
        el: [0.9, -0.8, 0],
        hand: 'tray',
      });
      b.a('head', 0.02, q * 0.25, q * -0.1);
      b.a('spine', 0.05);
    },
  },
  /** out of breath: hands on the knees */
  pant: {
    d: 3.6,
    in: 0.4,
    out: 0.6,
    hands: 'both',
    pose(b, t) {
      const H = b.H,
        u = wob(t, 7.5);
      b.hips(0, -0.07 * H, -0.05 * H);
      b.a('hips', 0.55);
      b.a('spine', 0.32 + 0.03 * u);
      b.a('chest', 0.1 - 0.05 * u);
      b.a('neck', -0.35);
      b.a('head', -0.2 + 0.02 * u);
      b.stand(1.5, 0.03 * H, 0.28);
      for (const [s, q] of SIDES) {
        put(b, s, b.J.shL.x + 0.02 * H, b.J.shL.y + 0.055 * H, 0.055 * H, {
          on: `th${s}`,
          at: 'palm',
          f: [-0.3, -0.85, 0.35],
          n: [-0.15, -0.3, -1],
          el: [1, 0.1, -0.2],
          hand: 'clasp',
        });
        b.a(`cl${s}`, 0, 0, q * (0.12 + 0.06 * u));
      }
      b.mouth(0.1 + 0.05 * u);
    },
  },
  /** wipes the eyes with the back of a hand */
  tear: {
    d: 1.9,
    in: 0.3,
    hands: 'one',
    pose(b, t) {
      const f = spots(b),
        u = smooth(0.4, 1.4, t);
      put(b, b.side, lerp(-0.12, 0.3, u) * f.hh, f.eye - 0.1 * f.hh, f.front + 0.03 * f.hh - 0.05 * f.hh * u, {
        on: 'head',
        at: 'wrist',
        f: [-0.9, 0.5, 0.05],
        n: [0.1, -0.25, 1],
        el: [0.8, -1, 0.1],
        hand: 'fist',
      });
      b.a('neck', 0.12);
      b.an.shut = Math.max(b.an.shut, bump(t, 0.35, 0.5, 1.1, 1.35));
    },
  },
  /** rubs the arms, shoulders up: cold, or afraid */
  shiver: {
    d: 3,
    in: 0.35,
    hands: 'both',
    pose(b, t) {
      const H = b.H,
        y = b.J.chest.y + 0.03 * H,
        z = b.d.front(y) * 0.45;
      for (const [s, q] of SIDES) {
        put(b, s, -0.108 * H, y + (0.02 + 0.022 * wob(t, 9) * q) * H, z + (s === 'R' ? 0.03 : 0.012) * H, {
          on: 'chest',
          at: 'palm',
          f: [-0.75, 0.2, -0.62],
          n: [0.45, 0, -0.9],
          el: [0.75, -1, 0.35],
          hand: 'clasp',
          k: 26,
        });
        b.a(`cl${s}`, 0, 0, q * 0.24);
      }
      b.a('spine', 0.12, 0.012 * wob(t, 31));
      b.a('head', 0.05, 0.015 * wob(t, 37));
    },
  },
  /** counts on the fingers of the other hand */
  count: {
    d: 3,
    in: 0.3,
    hands: 'both',
    pose(b, t) {
      const H = b.H,
        n = Math.min(3, Math.floor(t / 0.75)),
        u = (t / 0.75) % 1,
        tap = bump(u, 0, 0.25, 0.4, 0.8),
        o: Side = b.side === 'L' ? 'R' : 'L';
      put(b, o, 0.02 * H, 0.675 * H, 0.21 * H, {
        on: 'chest',
        at: 'palm',
        f: [-0.5, 0.75, 0.3],
        n: [0.2, 0.2, -1],
        el: [0.7, -1, -0.1],
        fingers: [n > 0 ? 0.1 : 1.2, n > 0 ? 0.1 : 1.4, n > 1 ? 0.15 : 1.25, n > 1 ? 0.15 : 1.4, n > 2 ? -0.2 : 0.7, 0.2, 0.2],
      });
      put(b, b.side, 0.005 * H, (0.715 - 0.006 * tap) * H, (0.205 - 0.02 * n * 0.3) * H, {
        on: 'chest',
        at: 'tips',
        f: [-0.8, 0.25, 0.1],
        n: [0, -0.6, -0.8],
        el: [0.8, -0.8, -0.1],
        hand: 'point',
        k: 26,
      });
      b.a('neck', 0.1);
      b.look(0, 0.7 * H, 0.21 * H, 0.7);
    },
  },
  // ---------- habits
  /** pushes the glasses up */
  glasses: {
    d: 1.5,
    in: 0.32,
    idle: true,
    hands: 'one',
    full: false,
    pose(b, t) {
      const f = spots(b),
        u = bump(t, 0.45, 0.62, 0.75, 1);
      put(b, b.side, 0.004, f.eye - 0.02 * f.hh + 0.03 * f.hh * u, f.front + 0.14 * f.hh - 0.03 * f.hh * u, {
        on: 'head',
        at: 'tips',
        f: [-0.3, 0.7, -0.6],
        n: [-0.1, -0.6, -0.75],
        el: [0.75, -1, 0.1],
        hand: 'point',
      });
      b.a('neck', 0.05);
      b.a('head', -0.05 * u);
    },
  },
  /** rubs the back of the neck */
  neck: {
    d: 3.1,
    in: 0.4,
    out: 0.5,
    idle: true,
    hands: 'one',
    full: false,
    pose(b, t) {
      const H = b.H,
        q = b.side === 'L' ? 1 : -1,
        n = b.J.neck;
      put(b, b.side, (0.012 + 0.012 * wob(t, 6.5)) * H, n.y + 0.045 * H, n.z - 0.05 * H, {
        on: 'neck',
        at: 'palm',
        f: [-0.9, 0.2, -0.25],
        n: [0, -0.1, 1],
        el: [1, 0.5, 0.25],
        hand: 'clasp',
        k: 24,
      });
      b.a(`cl${b.side}`, 0, 0, q * 0.2);
      b.a('neck', 0.2, 0, -q * 0.1);
      b.a('head', 0.05, 0.06 * wob(t, 2.1), -q * 0.07);
    },
  },
  /** both hands on what hangs round the neck; a few beats of a song nobody else hears */
  phones: {
    d: 3.4,
    in: 0.35,
    idle: true,
    hands: 'both',
    full: false,
    pose(b, t) {
      const H = b.H,
        n = b.J.neck,
        u = Math.max(0, wob(t, 8.2)) * bump(t, 0.7, 0.9, 2.6, 3);
      for (const [s] of SIDES)
        put(b, s, 0.064 * H, n.y + 0.012 * H, n.z + 0.05 * H, {
          on: 'chest',
          at: 'palm',
          f: [-0.55, 0.72, -0.35],
          n: [-0.55, 0, -0.85],
          el: [0.75, -1, 0.05],
          hand: 'clasp',
        });
      b.a('head', 0.09 * u, 0, 0.05);
      b.a('neck', 0.04 * u);
    },
  },
  /** up on the toes, down again, up on the toes */
  bounce: {
    d: 2.3,
    in: 0.12,
    idle: true,
    hands: 'none',
    pose(b, t) {
      const H = b.H,
        u = Math.max(0, wob(t, 9.2)) * bump(t, 0, 0.1, 1.9, 2.2);
      b.hips(0, 0.026 * H * u, 0.01 * H * u);
      for (const [s, k] of SIDES) {
        b.foot(s, k * b.J.ftL.x * 1.1, 0, 0, { pitch: 0.7 * u, yaw: k * 0.12, k: 34 });
        b.a(`up${s}`, 0.12 * u, 0, k * 0.2 * u);
        b.a(`cl${s}`, 0, 0, k * 0.1 * u);
      }
    },
  },
  /** twists a strand of hair round a finger */
  strand: {
    d: 3.6,
    in: 0.45,
    out: 0.5,
    idle: true,
    hands: 'one',
    full: false,
    pose(b, t) {
      const f = spots(b),
        q = b.side === 'L' ? 1 : -1,
        a = t * 6;
      put(
        b,
        b.side,
        (0.47 + 0.035 * Math.cos(a)) * f.hh,
        f.mouth + (0.02 + 0.03 * Math.sin(a) - 0.12 * smooth(0.6, 3, t)) * f.hh,
        f.lips - 0.12 * f.hh,
        { on: 'head', at: 'tips', f: [-0.55, 0.6, -0.35], n: [-0.6, 0, -0.75], el: [0.7, -1, 0], hand: 'pinch', k: 28 },
      );
      b.a('head', 0.03, 0, q * 0.12);
      b.a('neck', 0.02);
    },
  },
  /** straightens one cuff, then the other */
  cuffs: {
    d: 3.3,
    in: 0.35,
    idle: true,
    hands: 'both',
    full: false,
    pose(b, t) {
      const H = b.H,
        first = t < 1.6,
        u = first ? t : t - 1.6,
        tug = bump(u, 0.55, 0.75, 0.85, 1.05) + bump(u, 1.05, 1.2, 1.25, 1.45) * 0.6,
        a: Side = first ? 'L' : 'R',
        c: Side = first ? 'R' : 'L',
        x = 0.045 * H,
        y = 0.63 * H,
        z = 0.19 * H;
      put(b, a, x, y, z, { on: 'chest', at: 'wrist', f: [-0.75, 0.2, 0.55], n: [0, -1, 0], el: [0.9, -0.9, -0.2], hand: 'rest' });
      put(b, c, -x - 0.01 * H + 0.014 * H * tug * -1, y + 0.012 * H, z + 0.012 * H, {
        on: 'chest',
        at: 'tips',
        f: [-0.85, -0.1, 0.25],
        n: [0, -0.75, -0.6],
        el: [0.9, -0.9, -0.1],
        hand: 'pinch',
      });
      b.a('neck', 0.12);
      b.look(first ? x : -x, y, z, 0.8);
    },
  },
  /** holds on to a braid */
  braid: {
    d: 3.6,
    in: 0.45,
    out: 0.5,
    idle: true,
    hands: 'one',
    full: false,
    pose(b, t) {
      const H = b.H,
        y = 0.735 * H - 0.03 * H * smooth(0.8, 2.6, t),
        k = b.side === 'L' ? 1 : -1;
      if (b.an.B.L.hair.s === 'loops') {
        /* they hang beside the ear: one finger through the loop, and a little pull */
        const f = spots(b);
        put(b, b.side, k * 0.47 * f.hh, f.mouth - (0.22 + 0.03 * Math.sin(t * 2.6)) * f.hh, f.lips - 0.4 * f.hh, {
          on: 'head',
          at: 'tips',
          f: [-0.4, 0.8, -0.2],
          n: [-0.7, 0, -0.7],
          el: [0.7, -1, 0.1],
          hand: 'pinch',
          k: 28,
        });
        b.a('head', 0.05, 0, -k * 0.05);
        return;
      }
      put(b, b.side, 0.055 * H, y, b.d.front(y) + 0.022 * H, { on: 'chest', h: [0.1, 1, 0.05], n: [-0.5, 0, -0.85], r: 0.016, el: [0.7, -1, 0] });
      b.a('head', 0.07, 0, 0.03);
    },
  },
  watch: {
    d: 2.2,
    in: 0.35,
    idle: true,
    hands: 'both',
    full: false,
    pose(b) {
      const H = b.H;
      put(b, 'L', -0.005 * H, 0.665 * H, 0.2 * H, {
        on: 'chest',
        at: 'wrist',
        f: [-0.95, 0.12, 0.25],
        n: [0, -0.85, 0.5],
        el: [0.9, -0.85, -0.1],
        hand: 'fist',
      });
      put(b, 'R', -0.035 * H, 0.675 * H, 0.215 * H, {
        on: 'chest',
        at: 'tips',
        f: [-0.8, 0.1, 0.2],
        n: [0, -0.8, -0.5],
        el: [0.9, -0.9, -0.1],
        hand: 'pinch',
      });
      b.a('neck', 0.14);
      b.look(0.02 * H, 0.67 * H, 0.21 * H, 1);
    },
  },
  /** lifts the cap by its peak and puts it back */
  cap: {
    d: 1.9,
    in: 0.4,
    idle: true,
    hands: 'one',
    full: false,
    pose(b, t) {
      const f = spots(b),
        u = bump(t, 0.5, 0.75, 0.95, 1.2);
      put(b, b.side, 0.06 * f.hh, f.eye + (0.27 + 0.05 * u) * f.hh, f.front + 0.27 * f.hh, {
        on: 'head',
        at: 'tips',
        f: [-0.35, 0.35, -0.85],
        n: [0, -1, -0.3],
        el: [0.7, -1, 0.2],
        hand: 'clasp',
      });
      b.a('neck', 0.05 - 0.1 * u);
    },
  },
  /** pulls a scarf tighter, or a collar */
  scarf: {
    d: 1.8,
    in: 0.35,
    idle: true,
    hands: 'both',
    full: false,
    pose(b, t) {
      const H = b.H,
        n = b.J.neck,
        u = bump(t, 0.5, 0.7, 0.9, 1.15);
      for (const [s, q] of SIDES) {
        put(b, s, (0.036 + 0.022 * u) * H, n.y - 0.012 * H, n.z + (0.082 - 0.01 * u) * H, {
          on: 'chest',
          at: 'tips',
          f: [-0.5, 0.7, -0.4],
          n: [-0.5, -0.1, -0.85],
          el: [0.8, -1, 0.05],
          hand: 'pinch',
        });
        b.a(`cl${s}`, 0, 0, q * 0.12);
      }
      b.a('neck', 0.05);
    },
  },
  /** the back of a hand under the nose */
  sniff: {
    d: 1.2,
    in: 0.25,
    idle: true,
    hands: 'one',
    pose(b, t) {
      const f = spots(b),
        u = smooth(0.35, 0.9, t);
      put(b, b.side, lerp(-0.16, 0.14, u) * f.hh, lerp(f.eye, f.mouth, 0.62), f.lips + 0.07 * f.hh, {
        on: 'head',
        at: 'wrist',
        f: [-0.95, 0.25, 0.1],
        n: [0, -0.6, 0.8],
        el: [0.95, -0.7, 0.1],
        hand: 'fist',
        k: 26,
      });
      b.a('head', -0.04);
    },
  },
  scratch: {
    d: 2.1,
    in: 0.35,
    idle: true,
    hands: 'one',
    full: false,
    pose(b, t) {
      const f = spots(b),
        q = b.side === 'L' ? 1 : -1;
      put(b, b.side, 0.45 * f.hh, f.eye + (0.2 + 0.03 * wob(t, 17)) * f.hh, b.J.head.z - 0.1 * f.hh, {
        on: 'head',
        at: 'tips',
        f: [-0.65, 0.65, -0.3],
        n: [-0.85, -0.3, 0],
        el: [1, -0.35, 0.1],
        hand: 'claw',
        k: 30,
      });
      b.a('head', 0.04, 0, -q * 0.1);
    },
  },
  /** where are the keys? */
  pat: {
    d: 2.6,
    in: 0.3,
    idle: true,
    hands: 'both',
    full: false,
    pose(b, t) {
      const H = b.H,
        back = t > 1.3,
        y = back ? b.J.thL.y + 0.02 * H : b.J.hips.y - 0.02 * H,
        p = Math.abs(wob(t, 11));
      for (const [s] of SIDES)
        put(b, s, back ? 0.055 * H : b.d.wide(y) * 0.8, y, back ? -b.d.back(y) - 0.02 * H * p : b.d.front(y) * 0.6 + 0.022 * H * p, {
          on: 'hips',
          at: 'palm',
          f: [-0.2, -1, 0],
          n: [back ? 0 : -0.6, 0, back ? 1 : -0.8],
          el: [0.8, -0.3, -0.7],
          hand: 'flat',
          k: 26,
        });
      b.a('neck', 0.14);
      b.look(0, 0.5 * H, 0.25 * H, 0.7);
    },
  },
  /** a back that has been standing for too long */
  stretch: {
    d: 3,
    in: 0.5,
    out: 0.6,
    idle: true,
    hands: 'both',
    full: false,
    pose(b, t) {
      const H = b.H,
        y = b.J.hips.y + 0.07 * H,
        u = bump(t, 0.5, 1.2, 1.9, 2.5);
      for (const [s, q] of SIDES) {
        put(b, s, 0.05 * H, y, -b.d.back(y), { on: 'spine', at: 'palm', f: [-0.35, -0.9, 0], n: [0, 0, 1], el: [0.9, -0.1, -0.8], hand: 'clasp' });
        b.a(`cl${s}`, 0, q * 0.1 * u);
      }
      b.a('spine', -0.14 * u);
      b.a('chest', -0.12 * u);
      b.a('neck', -0.1 * u);
      b.hips(0, 0, 0.03 * H * u);
      b.stand(1.15, 0, 0.2);
      b.an.shut = Math.max(b.an.shut, u);
    },
  },
  /** heels, toes, heels, toes */
  heels: {
    d: 3.4,
    in: 0.3,
    idle: true,
    hands: 'none',
    pose(b, t) {
      const H = b.H,
        u = wob(t, 3.7) * bump(t, 0, 0.4, 2.8, 3.3);
      b.hips(0, 0.006 * H * Math.abs(u), 0.026 * H * u);
      for (const [s, k] of SIDES) b.foot(s, k * b.J.ftL.x * 1.1, 0, 0, { pitch: u > 0 ? 0.3 * u : 0.34 * u, yaw: k * 0.2, k: 24 });
      b.a('hips', -0.05 * u);
      b.a('neck', 0.04 * u);
    },
  },
  /** draws on the ground with one toe */
  scuff: {
    d: 2.9,
    in: 0.35,
    idle: true,
    hands: 'none',
    pose(b, t) {
      const H = b.H,
        u = wob(t, 4.4);
      b.hips(0.022 * H, 0, 0);
      b.a('hips', 0, 0, 0.05);
      b.a('spine', 0, 0, -0.05);
      b.foot('L', b.J.ftL.x * 1.05, 0, 0, { yaw: 0.2 });
      b.foot('R', -b.J.ftL.x * 1.3 + 0.03 * H * u, 0, 0.075 * H + 0.02 * H * Math.cos(t * 4.4), { pitch: 0.4, yaw: -0.28 + 0.2 * u, k: 20 });
      b.a('neck', 0.1);
      b.look(-0.1, 0, 0.35, 0.9);
    },
  },
  /** taps a foot */
  tap: {
    d: 2.6,
    in: 0.2,
    idle: true,
    hands: 'none',
    pose(b, t) {
      b.foot('L', b.J.ftL.x * 1.05, 0, -0.01 * b.H, { yaw: 0.18 });
      b.foot('R', -b.J.ftL.x * 1.2, 0, 0.05 * b.H, { pitch: -0.34 * Math.max(0, wob(t, 11)), yaw: -0.3, k: 34 });
      b.hips(0.015 * b.H, 0, 0);
    },
  },
  /** breathes into the hands and rubs them: it is October */
  warm: {
    d: 3.3,
    in: 0.4,
    idle: true,
    hands: 'both',
    full: false,
    pose(b, t) {
      const H = b.H,
        f = spots(b),
        up = 1 - smooth(1.5, 1.9, t),
        r = wob(t, 13) * (1 - up);
      for (const [s, q] of SIDES) {
        put(b, s, 0.006 * H, lerp(0.68 * H, f.mouth - 0.1 * f.hh, up) + q * 0.011 * H * r, lerp(0.19 * H, f.lips + 0.12 * f.hh, up), {
          at: 'palm',
          f: [-0.1, lerp(0.35, 0.9, up), lerp(0.9, 0.15, up)],
          n: [-1, 0, -0.1],
          el: [0.8, -1, 0],
          hand: 'clasp',
          k: 26,
        });
        b.a(`cl${s}`, 0, 0, q * 0.16);
      }
      b.a('neck', 0.14 * up);
      b.mouth(0.16 * up * bump(t, 0.4, 0.6, 1.2, 1.5));
    },
  },
  yawn: {
    d: 3.4,
    in: 0.4,
    out: 0.5,
    idle: true,
    hands: 'one',
    full: false,
    pose(b, t) {
      const f = spots(b),
        u = bump(t, 0.4, 1.1, 1.9, 2.7);
      put(b, b.side, 0.02 * f.hh, f.mouth + 0.02 * f.hh, f.lips + 0.12 * f.hh, {
        on: 'head',
        at: 'palm',
        f: [-0.7, 0.65, -0.05],
        n: [0.1, 0, -1],
        el: [0.7, -1, 0.1],
        hand: 'clasp',
        w: smooth(0.6, 1.1, t),
      });
      b.a('neck', -0.1 * u);
      b.a('chest', -0.07 * u);
      b.mouth(1.5 * u);
      b.an.shut = Math.max(b.an.shut, smooth(0.7, 1, u) * 0.95);
    },
  },
  /** thumbs under the straps of a knapsack */
  straps: {
    d: 5.5,
    in: 0.5,
    out: 0.5,
    idle: true,
    hands: 'both',
    full: false,
    pose(b) {
      const H = b.H,
        y = 0.7 * H;
      for (const [s] of SIDES)
        put(b, s, 0.07 * H, y, b.d.front(y) + 0.012 * H, {
          on: 'chest',
          h: [0.35, 0.6, -0.7],
          n: [-0.55, 0, -0.85],
          r: 0.012,
          el: [0.9, -0.9, -0.2],
        });
      b.a('chest', -0.03);
    },
  },
};
/** what strangers do while they wait: one for each half of a town */
export const HABITS = Object.keys(GESTURES).filter((k) => GESTURES[k].idle);
/** which of them somebody has who has not been told: from age and seed */
export const habitsOf = (age: number, seed: number, o: { glasses?: any; hat?: any; scarf?: any }) => {
  const l =
    age < 14 ? ['bounce', 'scuff', 'sniff'] : age > 58 ? ['stretch', 'watch', 'warm'] : ['heels', 'scratch', 'warm', 'pat', 'neck', 'tap', 'watch'];
  if (o.glasses) return ['glasses', l[seed % l.length]];
  if (o.hat && seed % 2) return ['cap', l[seed % l.length]];
  return [l[seed % l.length], l[(seed * 7 + 3) % l.length]];
};
