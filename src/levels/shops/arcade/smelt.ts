// Smelt Run, 1964: the ball, the flippers, the lanterns and the pounds. No pictures and no sound in here, so it can be played ten thousand times
// in the dark to see whether it is fair (which is how the numbers below were found).
// The table lies flat: x to the right, y away from the player, in meters. A ball that is left alone comes back.
type P = [x: number, y: number];
export const LEFT = -0.255,
  RIGHT = 0.205,
  LANE = 0.212,
  EDGE = 0.255,
  TOP = 1.055,
  R = 0.0135;
const ARCH = 0.8,
  MID = (LEFT + RIGHT) / 2;
/** the same place on the other side of the drain */
const flip = ([x, y]: P): P => [2 * MID - x, y];
export interface Seg {
  a: P;
  b: P;
  /** how much of its speed the ball keeps */
  e: number;
  /** 'sling L', 'target 0', 'gate' ... */
  id?: string;
}
export interface Post {
  p: P;
  r: number;
  e: number;
  id?: string;
}
export const FLIPPER = { l: [-0.112, 0.172] as P, r: [0.062, 0.172] as P, len: 0.076, rest: -0.52, up: 0.5, w0: 0.0095, w1: 0.0065 };
export const LANTERNS: P[] = [
  [-0.108, 0.735],
  [0.058, 0.745],
  [-0.025, 0.618],
];
export const LANTERN_R = 0.031;
/** S M E on the left wall, L T on the right one */
export const TARGETS: { a: P; b: P }[] = [
  { a: [-0.2425, 0.452], b: [-0.2425, 0.48] },
  { a: [-0.2425, 0.489], b: [-0.2425, 0.517] },
  { a: [-0.2425, 0.526], b: [-0.2425, 0.554] },
  { a: [0.1925, 0.532], b: [0.1925, 0.504] },
  { a: [0.1925, 0.569], b: [0.1925, 0.541] },
];
export const LANES: P[] = [
  [-0.085, 0.905],
  [-0.025, 0.905],
  [0.035, 0.905],
];
export const RAILS = [-0.115, -0.055, 0.005, 0.065];
export const BUCKET: P = [-0.205, 0.69];
const SLING: P[] = [
  [-0.178, 0.345],
  [-0.178, 0.262],
  [-0.118, 0.226],
];
export const SLINGS: P[][] = [SLING, SLING.map(flip)];
/** the rail between the way back to the flipper and the way into the lake */
export const GUIDE: P[] = [
  [-0.221, 0.34],
  [-0.221, 0.236],
  [-0.12, 0.18],
];
export const GUIDES: P[][] = [GUIDE, GUIDE.map(flip)];
export const arch = (n = 26): P[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = Math.PI - (i / n) * Math.PI;
    return [Math.cos(a) * EDGE, ARCH + Math.sin(a) * EDGE];
  });
const SEGS: Seg[] = (() => {
  const l: Seg[] = [],
    line = (p: P[], e: number, id?: string) => {
      for (let i = 1; i < p.length; i++) l.push({ a: p[i - 1], b: p[i], e, id });
    };
  line(
    [
      [LEFT, 0.11],
      [LEFT, ARCH],
    ],
    0.45,
  );
  line(arch(), 0.35);
  line(
    [
      [EDGE, ARCH],
      [EDGE, 0],
    ],
    0.3,
  );
  line(
    [
      [RIGHT, 0.11],
      [RIGHT, ARCH],
    ],
    0.45,
  );
  line(
    [
      [LANE, 0],
      [LANE, ARCH],
    ],
    0.3,
  );
  for (const f of [(p: P) => p, flip]) {
    line(
      (
        [
          [LEFT, 0.11],
          [-0.13, 0.02],
          [-0.13, -0.05],
        ] as P[]
      ).map(f),
      0.2,
    );
    line(GUIDE.map(f), 0.3);
  }
  SLINGS.forEach(([a, b, c], i) => {
    line([a, b, c], 0.4);
    l.push({ a, b: c, e: 0.5, id: 'sling ' + i });
  });
  TARGETS.forEach((t, i) => l.push({ ...t, e: 0.5, id: 'target ' + i }));
  for (const x of RAILS)
    line(
      [
        [x, 0.888],
        [x, 0.922],
      ],
      0.4,
    );
  l.push({ a: [LANE - 0.004, ARCH + 0.01], b: [EDGE, ARCH + 0.052], e: 0.2, id: 'gate' });
  return l;
})();
const POSTS: Post[] = [
  ...LANTERNS.map((p, i) => ({ p, r: LANTERN_R, e: 0.5, id: 'lantern ' + i })),
  { p: [(RIGHT + LANE) / 2, ARCH], r: 0.0035, e: 0.4 },
  ...SLINGS.flat().map((p) => ({ p, r: 0.005, e: 0.55 })),
  ...GUIDES.map((g) => ({ p: g[0], r: 0.004, e: 0.55 })),
];
export type Ev =
  | 'plunge'
  | 'lantern'
  | 'sling'
  | 'target'
  | 'lane'
  | 'smelt'
  | 'net'
  | 'bucket'
  | 'kick'
  | 'drain'
  | 'flip'
  | 'nudge'
  | 'tilt'
  | 'over'
  | 'again'
  | 'wall'
  | 'replay'
  | 'pound';
export const BALLS = 3;
/** a second one for nothing from here on */
export const REPLAY = 8000;
export class Table {
  x = (LANE + EDGE) / 2;
  y = 0.07;
  vx = 0;
  vy = 0;
  /** where the flippers are (0 rest, 1 up) and what the fingers want */
  k: [number, number] = [0, 0];
  want: [boolean, boolean] = [false, false];
  private w: [number, number] = [0, 0];
  /** waiting for the plunger, rolling, in the bucket, gone, finished */
  st: 'lane' | 'play' | 'bucket' | 'gone' | 'over' = 'lane';
  /** how far the plunger is pulled */
  pull = 0;
  ball = 1;
  lb = 0;
  /** still to be counted up on the reels, one click at a time */
  due = 0;
  letters = [false, false, false, false, false];
  net = [false, false, false];
  /** are the lanterns lit? and how long the smelt will go on running */
  lit = false;
  run = 0;
  runs = 0;
  shake = 0;
  tilted = false;
  again = false;
  private replayed = false;
  private t = 0;
  private still = 0;
  private seen = [0, 0, 0];
  private last = 0;
  time = 0;
  constructor(
    private ev: (e: Ev, i: number) => void = () => {},
    private rnd: () => number = Math.random,
  ) {}
  private add(n: number) {
    if (this.tilted) return;
    n = Math.round((n * (this.run > 0 ? 2 : 1)) / 10) * 10;
    this.lb += n;
    this.due += n;
    if (!this.replayed && this.lb >= REPLAY) {
      this.replayed = true;
      this.again = true;
      this.ev('replay', 0);
    }
  }
  /** let the plunger go */
  launch() {
    if (this.st !== 'lane' || this.y > 0.09 || this.pull < 0.08) return (this.pull = 0);
    this.vy = 0.75 + this.pull * 1.25 + (this.rnd() - 0.5) * 0.06;
    this.ev('plunge', this.pull);
    return (this.pull = 0);
  }
  /** lean on it: -1 left, 1 right, 0 from below. Too much of it and it goes to sleep */
  nudge(d: number) {
    if (this.st === 'over' || this.tilted) return;
    this.shake += 0.42;
    this.ev('nudge', d);
    if (this.st === 'play') {
      this.vx += d * 0.2 + (this.rnd() - 0.5) * 0.03;
      this.vy += d ? 0.07 : 0.24;
    }
    if (this.shake > 1.1) {
      this.tilted = true;
      this.want = [false, false];
      this.ev('tilt', 0);
    }
  }
  private lost() {
    this.st = 'gone';
    this.t = 0;
    this.run = 0;
    this.ev('drain', this.ball);
  }
  private next() {
    if (this.again && !this.tilted) {
      this.again = false;
      this.ev('again', 0);
    } else if (this.ball >= BALLS) {
      this.st = 'over';
      this.ev('over', this.lb);
      return;
    } else this.ball++;
    this.tilted = false;
    this.shake = 0;
    this.st = 'lane';
    this.x = (LANE + EDGE) / 2;
    this.y = 0.07;
    this.vx = this.vy = 0;
    this.still = 0;
  }
  /** a tenth of a second or a sixtieth, it does not matter: inside it goes in very small steps */
  step(dt: number) {
    this.time += dt;
    this.shake = Math.max(0, this.shake - dt * 0.3);
    if (this.run > 0 && this.st === 'play') this.run = Math.max(0, this.run - dt);
    if (this.st === 'over') return;
    if (this.st === 'gone') {
      if ((this.t += dt) > 1.2 && this.due <= 0) this.next();
      this.flippers(dt);
      return;
    }
    if (this.st === 'bucket') {
      if ((this.t += dt) > 1.15) {
        this.st = 'play';
        this.vx = 0.55 + this.rnd() * 0.25;
        this.vy = -0.35 + this.rnd() * 0.2;
        this.x += 0.02;
        this.ev('kick', 0);
      }
      this.flippers(dt);
      return;
    }
    const n = Math.max(1, Math.ceil(dt * 1200)),
      h = dt / n;
    for (let i = 0; i < n && (this.st === 'play' || this.st === 'lane'); i++) this.sub(h);
    /* asleep on a rubber: the table is not quite level */
    if (this.st === 'play' && Math.hypot(this.vx, this.vy) < 0.03) {
      if ((this.still += dt) > 1.2) {
        this.vx += (this.rnd() - 0.5) * 0.5;
        this.vy += 0.3;
        this.still = 0;
      }
    } else this.still = 0;
  }
  private flippers(h: number) {
    for (const i of [0, 1] as const) {
      const to = this.want[i] && !this.tilted ? 1 : 0,
        v = to ? 21 : -13,
        k = Math.min(1, Math.max(0, this.k[i] + v * h));
      if (to && this.k[i] === 0) this.ev('flip', i);
      this.w[i] = (k - this.k[i]) / h;
      this.k[i] = k;
    }
  }
  private hit(nx: number, ny: number, deep: number, e: number, ux = 0, uy = 0) {
    this.x += nx * deep;
    this.y += ny * deep;
    const v = (this.vx - ux) * nx + (this.vy - uy) * ny;
    if (v >= 0) return 0;
    const f = 1 + (-v < 0.06 ? 0 : e);
    this.vx -= f * v * nx;
    this.vy -= f * v * ny;
    return -v;
  }
  private line(a: P, b: P, r: number): [number, number, number] | null {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      k = Math.min(1, Math.max(0, ((this.x - a[0]) * dx + (this.y - a[1]) * dy) / (dx * dx + dy * dy))),
      x = this.x - a[0] - dx * k,
      y = this.y - a[1] - dy * k,
      d = Math.hypot(x, y);
    if (d >= r || d < 1e-6) return null;
    return [x / d, y / d, r - d];
  }
  private sub(h: number) {
    this.flippers(h);
    this.vy -= 0.82 * h;
    const q = 1 - 0.09 * h;
    this.vx *= q;
    this.vy *= q;
    this.x += this.vx * h;
    this.y += this.vy * h;
    if (this.st === 'lane') {
      /* on the plunger */
      if (this.y < 0.07) {
        this.y = 0.07;
        this.vy = Math.max(0, -this.vy * 0.2);
        if (this.vy < 0.05) this.vy = 0;
      }
      if (this.y > ARCH + 0.09 || (this.y > ARCH && this.x < LANE - 0.01)) this.st = 'play';
    }
    const t = this.time;
    for (const s of SEGS) {
      if (s.id === 'gate' && (this.st === 'lane' || this.vy > 0)) continue;
      const c = this.line(s.a, s.b, R);
      if (!c) continue;
      const v = this.hit(c[0], c[1], c[2], s.e);
      if (v > 0.5) this.ev('wall', v);
      if (!s.id || v <= 0) continue;
      const i = +s.id.split(' ')[1];
      if (s.id.startsWith('sling') && v > 0.16) {
        /* only from the front */
        if (c[0] * (i ? -1 : 1) > 0.2) {
          this.vx += c[0] * 0.85;
          this.vy += c[1] * 0.85;
          this.vx += (this.rnd() - 0.5) * 0.2;
          this.add(10);
          this.ev('sling', i);
        }
      } else if (s.id.startsWith('target') && v > 0.06) this.target(i);
    }
    for (const p of POSTS) {
      const x = this.x - p.p[0],
        y = this.y - p.p[1],
        d = Math.hypot(x, y),
        r = p.r + R;
      if (d >= r || d < 1e-6) continue;
      const v = this.hit(x / d, y / d, r - d, p.e);
      if (p.id && v > 0.02) {
        const a = Math.atan2(y, x) + (this.rnd() - 0.5) * 0.25,
          s = 0.95 + this.rnd() * 0.25;
        if (!this.tilted) {
          this.vx = Math.cos(a) * s;
          this.vy = Math.sin(a) * s;
        }
        this.add(this.lit ? 100 : 10);
        this.ev('lantern', +p.id.split(' ')[1]);
      }
    }
    /* the flippers: a round end at the pin, a thinner one at the tip */
    for (const i of [0, 1] as const) {
      const F = FLIPPER,
        p = i ? F.r : F.l,
        a = F.rest + (F.up - F.rest) * this.k[i],
        sx = i ? -1 : 1,
        cx = Math.cos(a) * sx,
        cy = Math.sin(a),
        k = Math.min(1, Math.max(0, ((this.x - p[0]) * cx + (this.y - p[1]) * cy) / F.len)),
        x = this.x - p[0] - cx * F.len * k,
        y = this.y - p[1] - cy * F.len * k,
        d = Math.hypot(x, y),
        r = R + F.w0 + (F.w1 - F.w0) * k;
      if (d >= r || d < 1e-6) continue;
      const w = this.w[i] * (F.up - F.rest) * sx,
        ax = this.x - (x / d) * R - p[0],
        ay = this.y - (y / d) * R - p[1];
      this.hit(x / d, y / d, r - d, 0.42, -w * ay, w * ax);
    }
    /* things to roll over and to fall into */
    if (this.st === 'play') {
      LANES.forEach((p, i) => {
        if (Math.hypot(this.x - p[0], this.y - p[1]) < 0.014 && t - this.seen[i] > 0.6) {
          this.seen[i] = t;
          this.add(50);
          this.net[i] = true;
          this.ev('lane', i);
          if (this.net.every(Boolean)) {
            this.net = [false, false, false];
            this.lit = true;
            this.add(300);
            this.ev('net', 0);
          }
        }
      });
      const bx = this.x - BUCKET[0],
        by = this.y - BUCKET[1];
      if (Math.hypot(bx, by) < 0.013 && Math.hypot(this.vx, this.vy) < 1.15) {
        this.st = 'bucket';
        this.t = 0;
        this.x = BUCKET[0];
        this.y = BUCKET[1];
        this.vx = this.vy = 0;
        this.add(200 + 100 * this.letters.filter(Boolean).length);
        this.ev('bucket', 0);
      }
    }
    const v = Math.hypot(this.vx, this.vy);
    if (v > 3.2) {
      this.vx *= 3.2 / v;
      this.vy *= 3.2 / v;
    }
    if (this.y < -0.03 && this.st === 'play') this.lost();
  }
  private target(i: number) {
    if (this.time - this.last < 0.12) return;
    this.last = this.time;
    this.add(this.letters[i] ? 20 : 100);
    if (!this.tilted) this.letters[i] = true;
    this.ev('target', i);
    if (this.letters.every(Boolean)) {
      this.letters = [false, false, false, false, false];
      this.run = 20;
      this.runs++;
      this.add(500);
      this.ev('smelt', this.runs);
    }
  }
}
/** somebody who is fairly good at it. `skill` 0 to 1 */
export function auto(T: Table, dt: number, skill: number, rnd: () => number) {
  if (T.st === 'lane' && T.y < 0.08 && T.vy === 0) {
    T.pull = Math.min(1, T.pull + dt * 1.1);
    if (T.pull > 0.62 + rnd() * 0.3) T.launch();
    return;
  }
  for (const i of [0, 1] as const) {
    const p = i ? FLIPPER.r : FLIPPER.l,
      sx = i ? -1 : 1,
      along = (T.x - p[0]) * sx,
      near = along > 0.022 + (1 - skill) * rnd() * 0.05 && along < 0.095 && T.y < 0.2 && T.y > 0.09 && T.vy < 0.12;
    if (near && rnd() < 0.18 + skill * 0.5) T.want[i] = true;
    else if (T.k[i] >= 1 && rnd() < 0.25) T.want[i] = false;
  }
}
