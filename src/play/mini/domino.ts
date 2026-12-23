// The last dozen dominoes of a very long row. Down gently, hold still, let go. Too close and they touch; too fast and three fall over, and no more than three,
// because somebody who has done this for three weeks puts an eraser after every third one. The push itself, in the room, is in domino-line.ts.
import { Mini } from '../../story/mini';
import { E } from '../../core/engine';
import { canvas, clamp, damp, lerp, rng, smooth, PI, TAU } from '../../core/util';
import { pinchHand, SLEEVE } from './h1-hands';
import { Hand, haze, helpFor, layer, line, oval, room, SKIN, snd, type G, type P2 } from './h1-kit';
export { dominoRun, DominoLine, COURSE, type DominoLike } from './domino-line';
export interface DominoO {
  /** how many to stand (12). With `last` the very last one is among them */
  n?: number;
  /** whose hand it is */
  who?: 'june' | 'toby' | 'dez' | 'wren';
  /** the place marked MINE gets its domino too (Saturday). Otherwise it stays empty (Monday) */
  last?: boolean;
  /** 0 = very forgiving, 1 = as it is meant, 1.5 = a hard table */
  hard?: number;
  /** the seventh is not a domino: he made it himself, and it is a seven */
  seven?: boolean;
  /** the dog dreams once, and his tail thumps the floor */
  thump?: boolean;
  /** placed so many so far, counted from 1 */
  onPlace?: (k: number, left: number) => void;
  /** one touched another, and nothing fell */
  onTouch?: () => void;
  onFall?: (k: number) => void;
  /** too far from its mark: a small finger pushes it there */
  onNudge?: () => void;
  onSeven?: () => void;
  onThump?: () => void;
}
export interface DominoR {
  placed: number;
  /** how many had to be stood up again, how often one touched, how many a small finger had to push to their mark */
  fell: number;
  touched: number;
  nudged: number;
  secs: number;
  /** nothing fell, and hardly anything touched */
  steady: boolean;
}
const T = 0.17,
  W2 = 0.27,
  PITCH = 0.53,
  /** so far beside its mark is still good enough: as much as a domino is thick */
  NEAR = 0.17,
  CRIT = Math.atan(T),
  K = 58;
interface Tile {
  x: number;
  y: number;
  z: number;
  yaw: number;
  th: number;
  om: number;
  c: number;
  a: number;
  b: number;
  seven?: boolean;
  /** seconds since it was let go; -1 = has always stood there */
  age: number;
  /** on its way back into the box, 0 to 1 */
  up: number;
  slide?: number;
  /** which of the marks on the tape it stands for */
  slot: number;
  /** how fast it really turns. One that leans on another has a speed and goes nowhere */
  mv?: number;
}
interface Block {
  x: number;
  y: number;
  k: number;
  gone: number;
  /** the other hand: how high it is, and how far it has let go */
  h: number;
  o: number;
}
const COL: [string, string, string, string][] = [
  ['#2e2926', '#3d3632', '#1f1b19', '#f2e6cc'],
  ['#efe3c6', '#fbf3df', '#cdbd98', '#2c2420'],
  ['#a93a2b', '#c44f3b', '#7d281d', '#f6e8cc'],
  ['#33705c', '#468a72', '#234f41', '#f2e6cc'],
  ['#c58f52', '#dcab70', '#97683a', '#33231a'],
];
// prettier-ignore
const PIP: Record<number, P2[]> = {
  0: [],
  1: [[0.5, 0.5]],
  2: [[0.26, 0.26], [0.74, 0.74]],
  3: [[0.24, 0.24], [0.5, 0.5], [0.76, 0.76]],
  4: [[0.27, 0.27], [0.73, 0.27], [0.27, 0.73], [0.73, 0.73]],
  5: [[0.25, 0.25], [0.75, 0.25], [0.5, 0.5], [0.25, 0.75], [0.75, 0.75]],
  6: [[0.27, 0.22], [0.73, 0.22], [0.27, 0.5], [0.73, 0.5], [0.27, 0.78], [0.73, 0.78]],
  7: [[0.24, 0.2], [0.72, 0.24], [0.27, 0.5], [0.77, 0.52], [0.23, 0.8], [0.7, 0.78], [0.51, 0.36]],
};
type V3 = [number, number, number];
export class Domino extends Mini<DominoR> {
  private r: ReturnType<typeof room>;
  private hand: Hand;
  private tiles: Tile[] = [];
  private stops: Block[] = [];
  private slots: number[] = [];
  private placed = 0;
  private n: number;
  /** the hand with its domino: where, how fast, where to */
  private hx = 0;
  private hy = 3;
  private vx = 0;
  private vy = 0;
  private tx = 0;
  private ty = 2;
  private phase: 'fetch' | 'hold' | 'done' = 'fetch';
  private ph = 0;
  private openK = 0;
  private still = 0;
  private ready = false;
  private start0: { x: number; y: number; px: number; py: number } | null = null;
  private cur!: Tile;
  private touching = false;
  private tail = 0;
  private tailT = -1;
  private quake = 0;
  private fell = 0;
  private touched = 0;
  private nudged = 0;
  private secs = 0;
  private bg: HTMLCanvasElement;
  private box: HTMLCanvasElement;
  private rnd = rng(1986);
  private air = 0;
  private shown7 = false;
  private dust: { x: number; y: number; s: number; p: number }[] = [];
  /* camera */
  private eye: V3;
  private fw!: V3;
  private rt!: V3;
  private upv!: V3;
  private f: number;
  private oy: number;
  constructor(private o: DominoO = {}) {
    const r = room([1060, 690], [620, 940]);
    super(r.W, r.H);
    this.r = r;
    this.cls = 'dimmed';
    this.n = o.n ?? 12;
    this.hand = new Hand(this, 420);
    this.cv.style.cursor = 'none';
    /* on a wide screen the row runs across; on an upright one it comes towards you */
    this.eye = r.up ? [6.7, 4.5, 4.9] : [3.9, 3.0, 6.9];
    const at: V3 = r.up ? [0.75, 0.3, 0] : [0.05, 0.62, 0];
    this.f = r.up ? 980 : 1120;
    this.oy = r.up ? r.H * 0.53 : r.H * 0.585;
    this.look(at);
    /* the row: what stood here before, then the dozen */
    const first = r.up ? -2.55 : -3.0,
      total = 12,
      count = o.last ? this.n - 1 : this.n;
    for (let i = 0; i < total; i++) this.slots.push(first + i * PITCH);
    this.slots.push(first + total * PITCH + 0.02);
    for (let i = 0; i < total - count; i++) this.tiles.push(this.make(this.slots[i], false, i));
    this.placed = 0;
    for (let i = 1; i <= 3; i++) {
      const s = this.slots[i * 3 - 1] + PITCH / 2;
      this.stops.push({ x: s, y: this.tiles.length >= i * 3 ? 0 : 3, k: i - 1, gone: 0, h: 4, o: 0 });
    }
    const [c, g] = canvas(2, 2);
    void g;
    this.bg = c;
    this.box = c;
    for (let i = 0; i < 26; i++) this.dust.push({ x: Math.random(), y: Math.random(), s: Math.random(), p: Math.random() * TAU });
    this.help = helpFor(
      [
        ['Mouse', 'Down, gently'],
        ['', 'Hold still to let go'],
      ],
      [
        ['Stick', 'Down, gently'],
        ['', 'Hold still to let go'],
      ],
      [
        ['Drag', 'Down, gently'],
        ['Lift', 'Let go'],
      ],
    );
  }
  private look(at: V3) {
    const e = this.eye,
      n = (v: V3): V3 => {
        const l = Math.hypot(...v);
        return [v[0] / l, v[1] / l, v[2] / l];
      };
    this.fw = n([at[0] - e[0], at[1] - e[1], at[2] - e[2]]);
    const [a, b, c] = this.fw;
    this.rt = n([-c, 0, a]);
    const q = this.rt;
    this.upv = [q[1] * c - q[2] * b, q[2] * a - q[0] * c, q[0] * b - q[1] * a];
  }
  private p(x: number, y: number, z: number): P2 {
    const a = x - this.eye[0],
      b = y - this.eye[1],
      c = z - this.eye[2],
      d = a * this.fw[0] + b * this.fw[1] + c * this.fw[2],
      k = this.f / Math.max(0.2, d);
    return [
      this.r.W / 2 + k * (a * this.rt[0] + b * this.rt[1] + c * this.rt[2]),
      this.oy - k * (a * this.upv[0] + b * this.upv[1] + c * this.upv[2]),
    ];
  }
  /** where the pointer is in the upright plane of the row */
  private un(px: number, py: number): P2 {
    const u = (px - this.r.W / 2) / this.f,
      v = -(py - this.oy) / this.f,
      d: V3 = [0, 1, 2].map((i) => this.fw[i] + this.rt[i] * u + this.upv[i] * v) as V3,
      t = -this.eye[2] / (Math.abs(d[2]) < 1e-3 ? -1e-3 : d[2]);
    return [this.eye[0] + d[0] * t, this.eye[1] + d[1] * t];
  }
  private make(x: number, seven = false, slot = -1): Tile {
    const r = this.rnd,
      c = r() < 0.52 ? 0 : r.i(1, 4);
    return { x, y: 0, z: 0, yaw: 0, th: 0, om: 0, c: seven ? 5 : c, a: seven ? 7 : r.i(0, 6), b: seven ? 7 : r.i(0, 6), seven, age: -1, up: 0, slot };
  }
  start() {
    this.bg = layer(this.r.W, this.r.H, (g) => this.scenery(g), 1.5);
    this.fetch();
    this.hx = this.tx = this.next() + 1.4;
    this.hy = this.ty = 3.4;
    snd.box(0.7);
  }
  /** the marks that have no domino yet. Nobody says that it has to go in order */
  private free() {
    const out: number[] = [];
    for (let i = 0; i < (this.o.last ? 13 : 12); i++) if (!this.tiles.some((t) => t.slot === i && !t.up)) out.push(i);
    return out;
  }
  /** where the next one goes */
  private next() {
    return this.slots[this.free()[0] ?? 12];
  }
  private count() {
    return this.tiles.filter((t) => !t.up).length;
  }
  private get goal() {
    return this.free().length;
  }
  private fetch() {
    const k = this.count(),
      seven = this.o.seven !== false && k === 6 && !this.shown7 && !this.tiles.some((t) => t.seven) && this.n > 6;
    this.cur = this.make(0, seven);
    this.phase = 'fetch';
    this.ph = 0;
    this.still = 0;
    this.ready = false;
    this.start0 = null;
    this.air = 0;
  }
  /** a sentence for somebody who does not know what to do now */
  hint() {
    if (this.fell > 2) return 'Slower. They can feel the floor.';
    return this.touched ? 'Leave a little more room between them.' : 'Straight down, slowly, and hold still until it stands.';
  }
  /** the next right place, in units of the canvas: x, y and how big it is */
  spot(): [number, number, number] | null {
    return this.phase === 'done' ? null : [...this.p(this.next(), 0, 0), 46];
  }
  private busy() {
    return this.tiles.some((t) => t.up || (t.age >= 0 && (Math.abs(t.th) > 0.02 || (t.mv || 0) > 0.1)));
  }
  step(dt: number) {
    if (this.phase !== 'done') this.secs += dt;
    const h = this.hand,
      i = E.input,
      hard = this.o.hard ?? 1;
    h.step(dt);
    this.ph += dt;
    /* small steps, or fast tiles go through each other */
    const was0 = this.tiles.map((t) => t.th);
    for (let k = 0; k < 4; k++) this.physics(dt / 4);
    this.tiles.forEach((t, j) => (t.mv = Math.abs(t.th - was0[j]) / dt));
    this.collect(dt);
    this.quake = damp(this.quake, 0, 5, dt);
    for (const s of this.stops) {
      const k = this.stops.indexOf(s),
        due = (this.free()[0] ?? 13) >= (k + 1) * 3 && !this.tiles.some((t) => t.up || t.slide !== undefined || Math.abs(t.th) > CRIT);
      if (this.phase === 'done') {
        /* and away with them again, from the last one back */
        s.gone = Math.max(0, s.gone + dt);
        const q = clamp((s.gone - 0.4 - (2 - k) * 0.27) / 0.34),
          c = clamp((s.gone - 0.12 - (2 - k) * 0.27) / 0.28);
        if (q > 0 && s.y === 0) snd.pup();
        s.y = q * q * 3.8;
        s.h = q ? s.y : 3.4 * (1 - c) ** 2;
        s.o = 1 - c;
      } else if (due && s.y > 0) {
        s.h = s.y = Math.max(0, s.y - dt * (1.7 + s.y * 5));
        s.o = 0;
        if (!s.y) snd.pup();
      } else if (!s.y && s.h < 4) {
        s.o = Math.min(1, s.o + dt * 7);
        if (s.o > 0.6) s.h += dt * (1.5 + s.h * 7);
      }
    }
    this.dream(dt);
    if (this.phase === 'done') {
      this.openK = damp(this.openK, 1, 8, dt);
      this.hy = damp(this.hy, 3.6, 3, dt);
      this.hx = damp(this.hx, this.hx + 0.6, 3, dt);
      return;
    }
    if (this.phase === 'fetch') {
      /* up, over to the box, and back with the next one */
      const k = clamp(this.ph / 0.62),
        x1 = this.next() + (this.r.up ? 0.5 : 0.55);
      this.tx = x1;
      this.ty = 2.05;
      if (k < 0.5) {
        this.openK = damp(this.openK, 1, 20, dt);
        this.hy = damp(this.hy, 3.7, 7, dt);
        this.hx = damp(this.hx, x1 + 1.2, 6, dt);
      } else {
        this.openK = 0;
        this.hx = damp(this.hx, x1, 9, dt);
        this.hy = damp(this.hy, this.ty, 9, dt);
      }
      this.vx = this.vy = 0;
      if (k >= 1 && !this.busy()) {
        this.phase = 'hold';
        if (i.locked || h.keys) h.to(...this.p(this.tx, this.ty + 0.8, 0));
        if (this.cur.seven && !this.shown7) {
          this.shown7 = true;
          this.o.onSeven?.();
        }
      }
      return;
    }
    if (this.bot) {
      const x = this.next();
      this.tx = x;
      this.ty = Math.abs(this.hx - x) < 0.03 + 0.03 * hard ? this.ty - dt * 1.6 : 1.6;
      this.ty = Math.max(-0.02, this.ty);
    } else if (h.keys && (i.mx || i.my || this.ready)) {
      this.ready = true;
      const s = this.hy < 0.5 ? 0.75 : 1.5;
      this.tx += i.mx * dt * s;
      this.ty = Math.max(-0.1, this.ty + i.my * dt * s * 1.15);
    } else if (i.dev === 'touch') {
      /* a thumb pulls from wherever it lies, so it never covers the domino */
      if (h.hit) this.start0 = { x: this.tx, y: this.ty, px: h.x, py: h.y };
      if (h.down && this.start0) {
        const a = this.un(this.start0.px, this.start0.py),
          b = this.un(h.x, h.y);
        this.tx = this.start0.x + (b[0] - a[0]);
        this.ty = this.start0.y + (b[1] - a[1]) * 1.05;
      }
    } else {
      const [x, y] = this.un(h.x, h.y);
      if (y - 0.8 > 1.05 || i.locked) this.ready = true;
      if (this.ready) {
        this.tx = x;
        this.ty = y - 0.8;
      }
    }
    this.tx = clamp(this.tx, this.slots[0] - 1.2, this.slots[12] + 1.6);
    this.ty = clamp(this.ty, -0.12, 2.6);
    /* the hand follows, a little late, and it is a hand */
    this.air = this.hy > 0.05 ? this.air + dt : 0;
    const tremble = (0.004 + 0.011 * smooth(1.5, 6, this.air) + this.quake * 0.05) * hard,
      gx = this.tx + Math.sin(this.t * 7.3) * tremble + Math.sin(this.t * 17.1) * tremble * 0.6,
      nx = damp(this.hx, gx, 9, dt),
      ny = damp(this.hy, this.ty, 9, dt);
    this.vx = damp(this.vx, (nx - this.hx) / dt, 24, dt);
    this.vy = damp(this.vy, (ny - this.hy) / dt, 30, dt);
    const was = this.hy;
    this.hx = nx;
    this.hy = Math.max(0, ny);
    this.bump(hard);
    if (this.hy <= 0 && was > 0) {
      /* it arrives */
      const v = Math.abs(this.vy),
        q = smooth(1.5, 4.4, v) * hard;
      snd.set(0.4 + Math.min(1, v / 3));
      if (q > 0.05) {
        this.quake = Math.max(this.quake, q);
        this.cur.om = q * 1.5 * (this.rnd() < 0.5 ? -1 : 1);
        for (const t of this.tiles) {
          const d = Math.abs(t.x - this.hx);
          if (d < 1.7 && t.x < this.hx) t.om -= q * 2.5 * (1 - d / 1.7) * (0.8 + 0.4 * this.rnd());
        }
      }
    }
    const calm = this.hy <= 0 && Math.abs(this.vx) < 0.3;
    this.still = calm ? this.still + dt : 0;
    const go = this.hy <= 0.001 && (this.still > 0.3 || ((h.up || (h.hit && i.dev !== 'touch')) && Math.abs(this.vx) < 1.2));
    if (go) this.letGo(hard);
  }
  /** the one in the hand meets the others */
  private bump(hard: number) {
    let hit = false;
    for (const t of this.tiles) {
      if (t.up || Math.abs(t.th) > 0.5 || this.hy > 0.98) continue;
      const d = this.hx - t.x,
        reach = T * 1.04 + Math.abs(Math.sin(t.th)) * (1 - this.hy * 0.5);
      if (Math.abs(d) >= reach) continue;
      hit = true;
      const s = d >= 0 ? 1 : -1,
        v = Math.max(0, -this.vx * s);
      if (this.vy < -0.8 && Math.abs(d) < T * 0.7 && this.hy > 0.6) {
        /* right on top of it */
        this.hy = 0.98;
        t.om -= s * 0.8 * hard;
      } else this.hx = t.x + s * reach;
      if (!this.touching) {
        t.om -= s * (0.25 + v * 0.62) * hard;
        snd.clack(0.5 + Math.min(0.7, v * 0.4));
        this.touched++;
        this.o.onTouch?.();
      } else t.om -= s * v * 0.09 * hard;
    }
    this.touching = hit;
  }
  private letGo(hard: number) {
    const c = this.cur;
    c.x = this.hx;
    c.y = 0;
    c.th = 0;
    c.om = (c.om || 0) * 0.8 + clamp(this.vx * 0.5, -0.9, 0.9) * hard;
    c.age = 0;
    this.tiles.push(c);
    this.tiles.sort((a, b) => a.x - b.x);
    snd.tick(0.5);
    /* a little beside its mark does not matter. More than that, and a small finger pushes it; and where there is no room at all it comes out again */
    const f = this.free();
    let j = -1;
    for (const i of f) if (j < 0 || Math.abs(this.slots[i] - c.x) < Math.abs(this.slots[j] - c.x)) j = i;
    const e = c.x - this.slots[j];
    if (j < 0 || Math.abs(e) > 1.4 || this.tiles.some((t) => t !== c && !t.up && (t.x - c.x) * (this.slots[j] - t.x) > 0)) {
      c.up = 0.001;
      this.touched++;
      this.o.onTouch?.();
    } else {
      c.slot = j;
      if (Math.abs(e) > NEAR) {
        c.slide = this.slots[j] + e * 0.2;
        this.nudged++;
        this.o.onNudge?.();
      } else if ((j % 3 === 2 && e > 0.07) || (j && j % 3 === 0 && e < -0.07)) c.slide = this.slots[j] + e * 0.3; // the eraser needs a place too
      this.placed++;
      this.o.onPlace?.(this.placed, this.goal);
    }
    const left = this.goal;
    this.wait = 0.35;
    if (left <= 0) this.wait = 0.8;
    this.fetch();
    if (left <= 0) this.ph = -9;
  }
  private wait = 0;
  private physics(dt: number) {
    const L = this.tiles;
    for (const t of L) {
      if (t.age < 0 && !t.om && !t.th) continue;
      if (t.age >= 0) t.age += dt;
      if (t.up) continue;
      const a = Math.abs(t.th),
        s = t.th >= 0 ? 1 : -1;
      if (a > 0 || t.om) {
        const was = t.th;
        t.om += (a > CRIT ? 1 : -1) * s * K * Math.min(0.9, Math.abs(a - CRIT)) * dt * (a > CRIT ? 1.35 : 1);
        t.th += t.om * dt;
        /* it rocks from one foot to the other and loses a little each time */
        if (was * t.th < 0) {
          t.om *= 0.58;
          if (Math.abs(t.om) > 0.25) snd.tick(Math.min(0.5, Math.abs(t.om) * 0.35));
          if (Math.abs(t.om) < 0.09) t.om = t.th = 0;
        }
        if (Math.abs(t.th) > PI / 2) {
          if (Math.abs(t.om) > 1) snd.clack(0.8);
          t.th = (PI / 2) * s;
          t.om = 0;
        }
      }
      if (t.slide !== undefined && !t.om) {
        t.x += clamp(t.slide - t.x, -dt * 1.1, dt * 1.1);
        if (Math.random() < dt * 14) snd.rub(0.5, 900);
        if (Math.abs(t.slide - t.x) < 0.004) t.slide = undefined;
      }
    }
    /* neighbors */
    for (let i = 0; i < L.length - 1; i++) {
      const a = L[i],
        b = L[i + 1],
        d = b.x - a.x;
      if (a.up || b.up) continue;
      if (a.th > 0) {
        const lim = Math.max(0, b.th) + Math.asin(clamp((d * Math.cos(Math.max(0, b.th)) - T) / 1, 0, 1));
        if (a.th > lim) this.meet(a, b, a.th - lim, 1);
      }
      if (b.th < 0) {
        const q = Math.max(0, -a.th),
          lim = q + Math.asin(clamp((d * Math.cos(q) - T) / 1, 0, 1));
        if (-b.th > lim) this.meet(b, a, -b.th - lim, -1);
      }
    }
    /* erasers hold */
    for (const s of this.stops) {
      if (s.y > 0.3 || this.phase === 'done') continue;
      for (const t of L) {
        const d = s.x - t.x,
          lim = Math.max(0, Math.atan((Math.abs(d) - 0.09 - T / 2) / 0.44));
        if (Math.abs(d) < 0.6 && d * t.th > 0 && Math.abs(t.th) > lim) {
          t.th = Math.sign(t.th) * lim;
          if (Math.abs(t.om) > 0.7) snd.pup();
          t.om *= -0.15;
          if (Math.abs(t.om) < 0.3) t.om = 0;
        }
      }
    }
  }
  private meet(a: Tile, b: Tile, pen: number, s: number) {
    const v = (a.om - b.om) * s;
    if (v > 0) {
      const m = (a.om + b.om) / 2;
      a.om = m * 0.82;
      b.om = m * 1.12;
      if (v > 0.5) snd.clack(Math.min(1, 0.3 + v * 0.12));
    }
    a.th -= pen * 0.5 * s;
    b.th += pen * 0.5 * s;
    if (b.age < 0) b.age = 0;
  }
  /** what fell goes back into the box and has to be stood up again */
  private down = 0;
  private lean = 0;
  private collect(dt: number) {
    /* over that edge nothing comes back by itself, not even with an eraser to lean on */
    const f = this.tiles.filter((t) => Math.abs(t.th) > CRIT && !t.up),
      moving = this.tiles.some((t) => !t.up && (t.mv || 0) > 0.12);
    this.down = f.length && !moving ? this.down + dt : 0;
    this.lean = f.length ? this.lean + dt : 0;
    if (this.down > 0.55 || this.lean > 3) {
      this.lean = 0;
      this.fell += f.length;
      this.o.onFall?.(f.length);
      f.forEach((t, i) => (t.up = 0.001 + i * 0.0001));
      this.wait = 0.5;
      this.down = 0;
      snd.box(0.6);
    }
    let gone = false;
    for (const t of this.tiles)
      if (t.up) {
        t.up += dt * 2.1;
        if (t.up > 1) gone = true;
      }
    if (gone) this.tiles = this.tiles.filter((t) => t.up <= 1);
    this.wait -= dt;
    if (this.phase === 'fetch' && this.ph < 0 && this.wait <= 0 && !this.busy()) {
      if (this.goal > 0) this.ph = 0.4;
      else if (this.tiles.every((t) => t.slide === undefined)) {
        this.phase = 'done';
        this.win(
          {
            placed: this.placed,
            fell: this.fell,
            touched: this.touched,
            nudged: this.nudged,
            secs: Math.round(this.secs),
            steady: !this.fell && this.touched < 3,
          },
          2.4,
        );
      }
    }
  }
  /** in his sleep he runs after something */
  private dream(dt: number) {
    if (this.o.thump === false || this.n < 6) return;
    if (this.tailT < 0) {
      if (this.count() >= 9 && this.phase === 'hold') {
        this.tailT = 0;
        this.o.onThump?.();
      } else return;
    }
    const was = this.tailT;
    this.tailT += dt;
    if (this.tailT > 3.4) return;
    this.tail = Math.max(0, Math.sin(this.tailT * 5.6)) * smooth(0, 0.4, this.tailT) * smooth(3.3, 2.7, this.tailT);
    const beat = (t: number) => Math.floor((t * 5.6) / TAU - 0.5);
    if (beat(was) !== beat(this.tailT) && this.tailT < 3) {
      snd.thump(0.9);
      this.quake = Math.max(this.quake, 0.42);
      for (const t of this.tiles) if (!t.up && Math.abs(t.th) < 0.05) t.om += (this.rnd() - 0.5) * 0.7 * clamp(this.o.hard ?? 1, 0, 1.2);
      for (const t of this.tiles) if (t.age < 0) t.age = 0;
    }
  }

  // ---- drawing
  private face(g: G, q: P2[], c: string) {
    g.beginPath();
    q.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.closePath();
    g.fillStyle = c;
    g.fill();
  }
  /** a brick in the world, leaning by th about its foot. Gives back the outline of its broad side */
  private brick(
    g: G,
    x: number,
    y: number,
    z: number,
    yaw: number,
    th: number,
    t: number,
    w: number,
    h: number,
    c: [string, string, string],
    lw: number,
    ink = '#1b120d',
  ) {
    const s = th >= 0 ? 1 : -1,
      cs = Math.cos(th),
      sn = Math.sin(th),
      cy = Math.cos(yaw),
      sy = Math.sin(yaw),
      at = (a: number, b: number, k: number): P2 => {
        const u = (a - (s * t) / 2) * cs + b * sn + (s * t) / 2,
          v = -(a - (s * t) / 2) * sn + b * cs;
        return this.p(x + u * cy + k * sy, y + v, z - u * sy + k * cy);
      },
      H = t / 2,
      sees = (nx: number, ny: number, nz: number, a: number, b: number, k: number) => {
        /* which way does this side look? */
        const ux = nx * cs + ny * sn,
          uy = -nx * sn + ny * cs,
          X = ux * cy + nz * sy,
          Z = -ux * sy + nz * cy,
          px = x + ((a - s * H) * cs + b * sn + s * H) * cy + k * sy,
          py = y - (a - s * H) * sn + b * cs,
          pz = z - ((a - s * H) * cs + b * sn + s * H) * sy + k * cy;
        return (this.eye[0] - px) * X + (this.eye[1] - py) * uy + (this.eye[2] - pz) * Z > 0;
      };
    g.lineJoin = 'round';
    g.lineWidth = lw;
    g.strokeStyle = ink;
    let broad: P2[] | null = null;
    const draw = (q: P2[], col: string) => {
      this.face(g, q, col);
      g.stroke();
    };
    // prettier-ignore
    if (sees(0, 0, 1, 0, h / 2, w)) draw([at(-H, 0, w), at(H, 0, w), at(H, h, w), at(-H, h, w)], c[2]);
    // prettier-ignore
    if (sees(0, 0, -1, 0, h / 2, -w)) draw([at(-H, 0, -w), at(H, 0, -w), at(H, h, -w), at(-H, h, -w)], c[2]);
    // prettier-ignore
    if (sees(0, 1, 0, 0, h, 0)) draw([at(-H, h, -w), at(H, h, -w), at(H, h, w), at(-H, h, w)], c[1]);
    // prettier-ignore
    if (sees(0, -1, 0, 0, 0, 0)) draw([at(-H, 0, -w), at(H, 0, -w), at(H, 0, w), at(-H, 0, w)], c[2]);
    // prettier-ignore
    if (sees(1, 0, 0, H, h / 2, 0)) draw((broad = [at(H, 0, w), at(H, 0, -w), at(H, h, -w), at(H, h, w)]), c[0]);
    else if (sees(-1, 0, 0, -H, h / 2, 0)) draw((broad = [at(-H, 0, -w), at(-H, 0, w), at(-H, h, w), at(-H, h, -w)]), c[0]);
    return broad;
  }
  private tile(g: G, t: Tile, x = t.x, y = t.y, z = t.z, th = t.th) {
    const near = this.p(x, 0.5, z),
      far = this.p(x, 1.5, z),
      size = Math.abs(far[1] - near[1]),
      own = t.seven,
      c = own ? (['#d0ab74', '#e3c592', '#a47e4c', '#23345c'] as const) : COL[t.c],
      q = this.brick(g, x, y, z, t.yaw, th, own ? T * 0.8 : T, W2, 1, [c[0], c[1], c[2]], Math.max(1.2, size * 0.016));
    if (!q) return;
    /* the pips, painted on the broad side */
    g.save();
    const [a, b, , d] = q;
    g.transform(b[0] - a[0], b[1] - a[1], d[0] - a[0], d[1] - a[1], a[0], a[1]);
    g.fillStyle = c[3];
    const r = 0.052;
    g.fillRect(0.1, own ? 0.485 : 0.49, 0.8, own ? 0.03 : 0.02);
    for (const [v, y0] of [
      [t.a, 0.02],
      [t.b, 0.5],
    ])
      for (const [u, w] of PIP[v]) {
        g.beginPath();
        g.ellipse(0.06 + u * 0.88, y0 + w * 0.48, r * 1.85, r, own ? u * 3 : 0, 0, TAU);
        g.fill();
      }
    if (own) {
      /* corrugated cardboard, and a strip of tape so that it does not come apart */
      g.fillStyle = 'rgba(120,80,30,.28)';
      for (let i = 1; i < 12; i++) g.fillRect(i / 12, 0, 0.012, 1);
      g.fillStyle = 'rgba(244,234,205,.75)';
      g.fillRect(0, 0.88, 1, 0.09);
    } else {
      g.fillStyle = 'rgba(255,255,255,.1)';
      g.beginPath();
      g.moveTo(0, 1);
      g.lineTo(0.55, 1);
      g.lineTo(0.12, 0);
      g.lineTo(0, 0);
      g.fill();
    }
    g.restore();
  }
  private shadow(g: G, x: number, z: number, th: number, a: number, yaw = 0, y = 0, w = W2) {
    const L = 0.62 * Math.max(0.35, Math.cos(th)),
      lean = Math.sin(th),
      c = Math.cos(yaw),
      s = Math.sin(yaw),
      o = y * 0.5,
      q = (u: number, k: number) => this.p(x + u * c + k * s + o * 0.9, 0, z - u * s + k * c + o * 0.35);
    g.moveTo(...q(-T / 2, -w));
    g.lineTo(...q(T / 2 + L * 0.9 + lean, -w + L * 0.35));
    g.lineTo(...q(T / 2 + L * 0.9 + lean, w + L * 0.35));
    g.lineTo(...q(T / 2, w));
    g.lineTo(...q(-T / 2, w));
    g.closePath();
    void a;
  }
  /** the floor of the loft, the light from the round window, and three weeks of work going away into the distance */
  private scenery(g: G) {
    const { W, H, up } = this.r,
      r = rng(33);
    const far = this.p(0, 0, -30)[1],
      hz = clamp(far, 40, H * 0.6);
    let q = g.createLinearGradient(0, 0, 0, hz + 60);
    q.addColorStop(0, '#1d1410');
    q.addColorStop(1, '#4a311f');
    g.fillStyle = q;
    g.fillRect(0, 0, W, H);
    /* boards run along the row */
    const cols = ['#96693f', '#8b5f38', '#a07145', '#845931', '#9a6d42'];
    for (let i = 46; i >= -9; i--) {
      const z0 = -i * 0.92,
        z1 = z0 + 0.92,
        P = [this.p(-34, 0, z0), this.p(9, 0, z0), this.p(9, 0, Math.min(z1, 5.2)), this.p(-34, 0, Math.min(z1, 5.2))];
      if (z0 > 4) continue;
      this.face(g, P, cols[(i + 90) % 5]);
      g.strokeStyle = 'rgba(38,20,10,.75)';
      g.lineWidth = z0 > -6 ? 3 : 1.4;
      g.beginPath();
      g.moveTo(...P[0]);
      g.lineTo(...P[1]);
      g.stroke();
      if (z0 < -14) continue;
      for (let k = 0; k < 9; k++) {
        const zz = z0 + 0.08 + r() * 0.76,
          x0 = r.r(-14, 6),
          L = r.r(1.4, 5),
          bend = r.r(-0.07, 0.07);
        // prettier-ignore
        line(g, [this.p(x0, 0, zz), this.p(x0 + L * 0.5, 0, zz + bend), this.p(x0 + L, 0, zz)], r.r(0.7, 1.7), r() < 0.7 ? 'rgba(58,32,16,.34)' : 'rgba(226,178,120,.24)');
      }
      /* the ends of boards, with two nails */
      const e = r.r(-9, 5);
      line(g, [this.p(e, 0, z0), this.p(e, 0, z1)], 2.2, 'rgba(38,20,10,.7)', false);
      for (const s of [-0.12, 0.12]) for (const v of [0.25, 0.7]) this.stain(g, e + s, z0 + v * 0.92, 0.035, 'rgba(30,18,12,.8)');
      if (r() < 0.55) {
        const kx = r.r(-6, 4);
        for (let j = 3; j > 0; j--) this.stain(g, kx, z0 + 0.45, 0.07 * j, `rgba(60,32,14,${0.2 + 0.1 * (3 - j)})`);
      }
    }
    /* the far wall and what the row has already climbed */
    const back = this.p(0, 0, up ? -9.5 : -11)[1];
    q = g.createLinearGradient(0, 0, 0, back + 20);
    q.addColorStop(0, 'rgba(24,15,11,1)');
    q.addColorStop(0.8, 'rgba(42,27,18,.96)');
    q.addColorStop(1, 'rgba(42,27,18,0)');
    g.fillStyle = q;
    g.fillRect(0, 0, W, back + 20);
    /* books, lying flat, each a step further in. Out of focus: they are done */
    const Z = up ? -7.4 : -7.2,
      books = (g: G) => {
        const soft = (x: number, y: number, w: number, h: number, c: string) => {
          g.fillStyle = c;
          g.beginPath();
          // prettier-ignore
          for (const [i, j] of [[0, 0], [w, 0], [w, h], [0, h]]) g.lineTo(...this.p(x + i, y + j, Z));
          g.fill();
        };
        ['#5f3226', '#33504c', '#7a5c2c', '#4d3549', '#6a4630', '#384c3c'].forEach((c, i) => {
          let x = -7.6 + i * 0.62;
          const y = i * 0.42;
          for (let k = 0; k < 2; k++) {
            const w = k ? 4.4 - i * 0.55 : 3.1 + (i % 3) * 0.24;
            soft(x, y + 0.02, w, 0.39, k ? '#4a3a2c' : c);
            /* a title somebody could read from nearer */
            if (!k) {
              for (const u of [0.12, 0.2, w - 0.28, w - 0.2]) soft(x + u, y + 0.03, 0.05, 0.36, 'rgba(232,207,151,.6)');
              soft(x + w * 0.3, y + 0.15, w * (0.3 + 0.1 * (i % 2)), 0.12, 'rgba(232,207,151,.5)');
            }
            soft(x, y + 0.36, w, 0.05, 'rgba(255,220,170,.16)');
            soft(x, y, w, 0.04, 'rgba(12,6,4,.7)');
            x += w + 0.06;
          }
        });
        /* and the row that has climbed them already */
        for (let i = 0; i < 12; i++) {
          const s = Math.min(5, Math.floor(i / 2)),
            x = -7.5 + i * 0.31,
            c = ['#231d1a', '#cdbd98', '#231d1a', '#8a3226', '#231d1a', '#2b5a4a'][(i * 7) % 6];
          soft(x, 0.42 * (s + 1), 0.13, 0.86, c);
          soft(x + 0.13, 0.42 * (s + 1), 0.05, 0.84, 'rgba(0,0,0,.5)');
        }
      };
    haze(g, W, H, 3, books);
    /* the round window lies on the floor */
    g.save();
    g.globalCompositeOperation = 'lighter';
    const lx = up ? -0.6 : -1.2,
      lz = up ? 0.4 : -0.5,
      // prettier-ignore
      ring = (R: number, a0 = 0, a1 = TAU): P2[] => Array.from({ length: 25 }, (_, i) => this.p(lx + Math.cos(a0 + ((a1 - a0) * i) / 24) * R * 1.35, 0, lz + Math.sin(a0 + ((a1 - a0) * i) / 24) * R));
    for (let k = 5; k > 0; k--) {
      g.fillStyle = `rgba(255,186,96,${0.05})`;
      g.beginPath();
      ring(1.9 + k * 0.1).forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
      g.fill();
    }
    for (let j = 0; j < 4; j++) {
      const a = (j * PI) / 2 + 0.06,
        P = [...ring(1.86, a, a + PI / 2 - 0.12), this.p(lx + Math.cos(a + PI / 4) * 0.16, 0, lz + Math.sin(a + PI / 4) * 0.12)];
      g.fillStyle = 'rgba(255,190,104,.24)';
      g.beginPath();
      P.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
      g.closePath();
      g.fill();
    }
    g.restore();
    /* the row that is already there: round the corner and away */
    const old: Tile[] = [];
    let a = 0,
      x = this.slots[0],
      z = 0;
    for (let i = 0; i < 44; i++) {
      a = i < 3 ? 0 : clamp((i - 3) * 0.085, 0, up ? 1.05 : 0.72);
      if (i > 24) a = Math.max(-0.1, a - (i - 24) * 0.12);
      x -= Math.cos(a) * PITCH;
      z -= Math.sin(a) * PITCH;
      const t = this.make(x);
      t.z = z;
      t.yaw = -a;
      old.push(t);
    }
    old.reverse();
    g.fillStyle = 'rgba(26,12,8,.42)';
    g.beginPath();
    for (const t of old) this.shadow(g, t.x, t.z, 0, 1, t.yaw);
    g.fill();
    for (const t of old) this.tile(g, t);
    /* chalk: here, here, here, and the last one is his */
    const from = this.count();
    for (let i = from; i < 13; i++) {
      const s = this.slots[i];
      // prettier-ignore
      if (i < 12) for (const k of [-1, 1]) line(g, [this.p(s, 0, k * 0.42), this.p(s + r.r(-0.02, 0.02), 0, k * 0.66)], 3, 'rgba(250,244,226,.72)');
      else {
        line(g, [this.p(s - 0.24, 0, -0.3), this.p(s + 0.24, 0, 0.3)], 4, 'rgba(255,214,120,.9)');
        line(g, [this.p(s - 0.24, 0, 0.3), this.p(s + 0.24, 0, -0.3)], 4, 'rgba(255,214,120,.9)');
        const o = this.p(s - 0.42, 0, 0.98),
          u = this.p(s + 0.58, 0, 0.98),
          v = this.p(s - 0.42, 0, 0.42);
        g.save();
        g.transform((u[0] - o[0]) / 100, (u[1] - o[1]) / 100, (o[0] - v[0]) / 56, (o[1] - v[1]) / 56, o[0], o[1]);
        g.fillStyle = 'rgba(255,214,120,.9)';
        g.font = "400 40px 'Permanent Marker',cursive";
        g.textBaseline = 'alphabetic';
        g.fillText('MINE', 0, 0);
        g.restore();
      }
    }
    /* darker where you are not looking */
    const v = g.createRadialGradient(W / 2, H * 0.55, Math.min(W, H) * 0.35, W / 2, H * 0.55, Math.max(W, H) * 0.72);
    v.addColorStop(0, 'rgba(10,4,2,0)');
    v.addColorStop(1, 'rgba(10,4,2,.62)');
    g.fillStyle = v;
    g.fillRect(0, 0, W, H);
  }
  private stain(g: G, x: number, z: number, R: number, c: string) {
    g.fillStyle = c;
    g.beginPath();
    for (let i = 0; i < 10; i++) g.lineTo(...this.p(x + Math.cos((i * TAU) / 10) * R * 1.4, 0, z + Math.sin((i * TAU) / 10) * R));
    g.fill();
  }
  draw(g: G) {
    const { W, H, up } = this.r;
    g.save();
    g.beginPath();
    g.roundRect(0, 0, W, H, 14);
    g.clip();
    const q = this.quake * 5;
    g.translate(Math.sin(this.t * 61) * q, Math.sin(this.t * 53) * q);
    g.drawImage(this.bg, 0, 0, W, H);
    const held = this.phase !== 'done' && !(this.phase === 'fetch' && this.openK > 0.2);
    /* shadows first, all in one, so that they do not add up */
    g.fillStyle = 'rgba(26,12,8,.42)';
    g.beginPath();
    for (const t of this.tiles) if (!t.up) this.shadow(g, t.x, 0, t.th, 1);
    g.fill();
    if (held) {
      g.fillStyle = `rgba(26,12,8,${0.5 - 0.16 * clamp(this.hy)})`;
      g.beginPath();
      this.shadow(g, this.hx, 0, 0, 1, 0, this.hy);
      g.fill();
      /* the place right under it */
      g.fillStyle = `rgba(255,226,160,${0.16 + 0.12 * clamp(1 - this.hy)})`;
      g.beginPath();
      // prettier-ignore
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.lineTo(...this.p(this.hx + (a * T) / 2, 0, b * W2));
      g.fill();
    }
    /* back to front */
    type Item = { x: number; f: () => void };
    const L: Item[] = this.tiles.map((t) => ({
      x: t.x,
      f: () => {
        if (!t.up) return this.tile(g, t);
        const k = smooth(0, 1, t.up);
        this.tile(g, t, lerp(t.x, 4.4, k), Math.sin(k * PI) * 1.4, lerp(0, 2.4, k), t.th * (1 - k));
      },
    }));
    for (const s of this.stops) {
      if (s.y > 2.95) continue;
      const c: [string, string, string] =
        s.k === 0 ? ['#e08a92', '#f0a9ae', '#b9626c'] : s.k === 1 ? ['#5f8fa8', '#7fadc4', '#416b80'] : ['#d9b44a', '#ecca6a', '#a98630'];
      L.push({
        x: s.x,
        f: () => {
          const there = s.h < 3.4;
          if (there) this.other(g, s, 'behind');
          this.brick(g, s.x, s.y, 0, 0, 0, 0.18, 0.3, 0.44, c, 2.2);
          if (there) this.other(g, s, 'front');
        },
      });
    }
    if (held) {
      const lean = clamp(this.vx * 0.05, -0.12, 0.12) + (this.hy <= 0 ? 0 : Math.sin(this.t * 3.1) * 0.012);
      L.push({ x: this.hx, f: () => this.fingers(g, lean) });
    }
    L.sort((a, b) => a.x - b.x);
    for (const i of L) i.f();
    if (!held) this.fingers(g, 0, false);
    this.tailDraw(g);
    this.boxDraw(g);
    /* dust in the light */
    g.globalCompositeOperation = 'lighter';
    for (const d of this.dust) {
      const x = ((d.x + this.t * 0.006 * (0.4 + d.s)) % 1) * W,
        y = (((d.y - this.t * 0.004 + 1) % 1) * 0.85 + 0.02 * Math.sin(this.t * 0.5 + d.p)) * H;
      g.fillStyle = `rgba(255,214,150,${0.1 + 0.2 * d.s * (0.6 + 0.4 * Math.sin(this.t + d.p))})`;
      g.beginPath();
      g.arc(x, y, 1 + d.s * 1.8, 0, TAU);
      g.fill();
    }
    g.globalCompositeOperation = 'source-over';
    void up;
    g.restore();
  }
  /** finger and thumb hold it by its narrow sides, from above */
  private fingers(g: G, lean: number, tile = true) {
    const who = this.o.who || 'june',
      a = this.p(this.hx, this.hy + 1, 0),
      b = this.p(this.hx, this.hy, 0),
      s = Math.hypot(a[0] - b[0], a[1] - b[1]) / 205,
      near = this.p(this.hx, this.hy + 0.8, W2),
      back = this.p(this.hx, this.hy + 0.86, -W2),
      rot = this.r.up ? -1.02 : -0.92;
    const at = (p: P2, f: () => void) => {
      g.save();
      g.translate(p[0], p[1]);
      g.rotate(rot + lean);
      g.scale(s, s);
      f();
      g.restore();
    };
    at(back, () => pinchHand(g, 'behind', { s: SKIN[who], open: this.openK }));
    if (tile) this.tile(g, this.cur, this.hx, this.hy, 0, lean * 0.4);
    at([near[0] + 6 * s, near[1] - 4 * s], () =>
      pinchHand(g, 'front', { s: SKIN[who], sleeve: SLEEVE[who], open: this.openK, dirt: who === 'toby' ? 0.8 : 0, len: 1500 }),
    );
  }
  /** the other hand of the same person has the erasers */
  private other(g: G, b: Block, layer: 'behind' | 'front') {
    const who = this.o.who || 'june',
      p = this.p(b.x, b.h + 0.36, 0.15),
      z = this.p(b.x, b.h + 0.36, -0.15),
      q = this.p(b.x, b.h + 1.36, 0),
      s = Math.hypot(p[0] - q[0], p[1] - q[1]) / 215,
      a = this.r.up ? 1.24 : 1.12,
      /* the thumb goes round to the far side, seen from the hand */
      dx = z[0] - p[0] + 5 * s,
      dy = z[1] - p[1],
      far: P2 = [-(dx * Math.cos(a) + dy * Math.sin(a)) / s, (dy * Math.cos(a) - dx * Math.sin(a)) / s];
    g.save();
    g.translate(p[0] - 5 * s, p[1]);
    g.rotate(a);
    g.scale(-s, s);
    pinchHand(g, layer, { s: SKIN[who], sleeve: SLEEVE[who], open: b.o, dirt: who === 'toby' ? 0.8 : 0, len: 900, far });
    g.restore();
  }
  /** the dog sleeps in the corner of the picture. You see the end of him that is awake */
  private tailDraw(g: G) {
    if (this.o.thump === false || this.n < 6) return;
    const { W, H } = this.r,
      ink = '#2a1a10',
      r = rng(12);
    /** a ragged outline: every lock starts on the edge and ends a little further along it */
    const rag = (P: P2[], out: number, c: string) => {
      g.beginPath();
      P.forEach(([x, y], i) => {
        const [a, b] = P[(i + 1) % P.length],
          l = Math.hypot(a - x, b - y) || 1,
          k = out * (0.7 + 0.6 * r());
        if (i) g.lineTo(x, y);
        else g.moveTo(x, y);
        // prettier-ignore
        g.quadraticCurveTo((x + a) / 2 + ((b - y) / l) * k * 0.6, (y + b) / 2 - ((a - x) / l) * k * 0.6, a + ((b - y) / l) * k * 0.55 + (a - x) * 0.18, b - ((a - x) / l) * k * 0.55 + (b - y) * 0.18);
      });
      g.closePath();
      g.fillStyle = c;
      g.fill();
      g.lineWidth = 3;
      g.lineJoin = 'round';
      g.strokeStyle = ink;
      g.stroke();
    };
    const lock = (x: number, y: number, a: number, L: number, c: string) =>
      // prettier-ignore
      line(g, [[x, y], [x + Math.cos(a) * L * 0.5 - Math.sin(a) * 3, y + Math.sin(a) * L * 0.5 + Math.cos(a) * 3], [x + Math.cos(a) * L, y + Math.sin(a) * L]], 2.6, c);
    g.save();
    g.translate(W - 58, H - 8);
    /* a car blanket, put down for him. He is on it, mostly */
    g.save();
    g.beginPath();
    // prettier-ignore
    [[-176, 16], [-132, -36], [-40, -44], [70, -46], [70, 16]].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.shadowColor = 'rgba(20,9,5,.5)';
    g.shadowBlur = 12;
    g.fillStyle = '#6d2f27';
    g.fill();
    g.shadowColor = 'transparent';
    g.save();
    g.clip();
    for (let i = -8; i < 6; i++) {
      const x = i * 46;
      line(g, [[x - 34, 20], [x + 14, -50]], 13, 'rgba(38,66,54,.8)', false); // prettier-ignore
      line(g, [[x - 12, 20], [x + 34, -50]], 2.4, 'rgba(226,210,170,.75)', false); // prettier-ignore
    }
    for (const [y, w, c] of [
      [-34, 7, 'rgba(38,66,54,.7)'],
      [-22, 1.8, 'rgba(226,210,170,.7)'],
      [-8, 10, 'rgba(38,66,54,.7)'],
      [6, 2.4, 'rgba(226,210,170,.7)'],
    ] as [number, number, string][])
      line(g, [[-190, y + 5], [80, y - 3]], w, c, false); // prettier-ignore
    g.restore();
    g.lineWidth = 3;
    g.strokeStyle = ink;
    g.stroke();
    for (let i = 0; i < 9; i++) line(g, [[-176 + i * 5.2, 14 - i * 6], [-190 + i * 5.2, 12 - i * 6 + r.r(-2, 3)]], 2.4, '#d9c79c', false); // prettier-ignore
    g.restore();
    /* the tail. It lies on the floor until he meets somebody */
    g.save();
    g.translate(-66, -22);
    g.rotate(this.tail * 0.42);
    const sp = (t: number): P2 => [-t * 196, -Math.sin(t * 2.6) * 26 + t * 24],
      w = (t: number) => 21 * Math.sin(Math.PI * Math.min(1, 0.32 + t * 0.62)) + 2,
      T: P2[] = [];
    for (let i = 0; i <= 11; i++) T.push([sp(i / 11)[0], sp(i / 11)[1] + w(i / 11)]);
    for (let i = 11; i >= 0; i--) T.push([sp(i / 11)[0], sp(i / 11)[1] - w(i / 11)]);
    rag(T, 9, '#b98a54');
    for (let i = 0; i < 46; i++) {
      const t = 0.04 + r() * 0.9,
        [x, y] = sp(t),
        e = r.r(-0.75, 0.75);
      lock(
        x,
        y + e * w(t),
        PI + e * 0.5 - 0.1,
        r.r(12, 24),
        t > 0.76 ? r.pick(['#f1e4c6', '#dcc79c']) : r.pick(e < -0.2 ? ['#6b4a2c', '#8f6638'] : ['#dcb27a', '#8f6638', '#c99a64']),
      );
    }
    g.restore();
    /* what it is fastened to: a back that goes out of the picture, a haunch, and a foot that has been put away for the night */
    const br = 1 + 0.014 * Math.sin(this.t * 1.55);
    g.scale(1, br);
    // prettier-ignore
    rag([[-70, -6], [-78, -34], [-70, -62], [-52, -86], [-26, -103], [6, -113], [40, -117], [80, -116], [80, 0], [30, 2], [-30, 2]], 9, '#a87a46');
    for (let i = 0; i < 46; i++) {
      const x = r.r(-62, 60),
        top = -112 + Math.max(0, -x - 10) * 0.75 + r.r(4, 34);
      lock(x, top, r.r(2.75, 3.15), r.r(16, 30), r.pick(['#4a3626', '#5a4330', '#3f2d20', '#6b4a2c']));
    }
    // prettier-ignore
    rag([[-46, -4], [8, -22], [58, -20], [70, -6], [62, 5], [-30, 6]], 4, '#e6d9be');
    for (const x of [48, 58]) line(g, [[x, -15], [x + 6, -6], [x + 5, 2]], 2.4, '#8a765a'); // prettier-ignore
    // prettier-ignore
    rag([[-62, -14], [-68, -40], [-54, -68], [-24, -82], [10, -76], [32, -54], [32, -28], [12, -10], [-24, -2]], 7, '#b98a54');
    for (let i = 0; i < 44; i++) {
      const a = r() * TAU,
        q = Math.sqrt(r()) * 0.74,
        x = Math.cos(a) * 48 * q - 18,
        y = Math.sin(a) * 37 * q - 42;
      lock(x, y, 2.5 - (x + 18) * 0.012, r.r(12, 22), r.pick(['#c99a64', '#8a6238', '#dcb27a', '#a87a46']));
    }
    g.restore();
  }
  /** what is left of the dozen, in a box that once had cigars in it */
  private boxDraw(g: G) {
    const left = Math.max(0, this.goal - (this.phase === 'hold' || (this.phase === 'fetch' && this.openK < 0.2) ? 1 : 0)),
      { W, H, up } = this.r,
      s = up ? 0.92 : 1;
    if (this.o.n === 1) return;
    g.save();
    g.translate(up ? 24 : 26, H - (up ? 168 : 150) * s);
    g.scale(s, s);
    const f = (p: P2[], c: string) => {
      this.face(g, p, c);
      g.lineWidth = 3;
      g.strokeStyle = '#20130b';
      g.lineJoin = 'round';
      g.stroke();
    };
    // prettier-ignore
    f([[16, 22], [204, 8], [222, 62], [28, 82]], '#3a2417');
    const r = rng(77);
    for (let i = 0; i < left; i++) {
      const x = 44 + (i % 5) * 32 + r.r(-5, 5),
        y = 50 - Math.floor(i / 5) * 15 + r.r(-5, 5) - (i % 5) * 2,
        c = COL[r() < 0.52 ? 0 : r.i(1, 4)];
      g.save();
      g.translate(x, y);
      g.rotate(r.r(-0.9, 0.9));
      // prettier-ignore
      f([[-24, -11], [22, -13], [24, 9], [-22, 11]], c[0]);
      // prettier-ignore
      f([[-22, 11], [24, 9], [24, 16], [-22, 18]], c[2]);
      g.fillStyle = c[3];
      // prettier-ignore
      for (const [u, v] of [[-14, -4], [-6, 3], [8, -5], [15, 2]]) g.fillRect(u, v, 4, 3.4);
      g.restore();
    }
    // prettier-ignore
    f([[28, 82], [222, 62], [220, 128], [30, 150]], '#a8653a');
    // prettier-ignore
    f([[16, 22], [28, 82], [30, 150], [18, 92]], '#7d4526');
    g.save();
    g.transform(0.995, -0.104, 0.01, 1, 40, 92);
    g.strokeStyle = '#e8cf97';
    g.lineWidth = 2.4;
    g.strokeRect(6, 6, 158, 40);
    g.fillStyle = '#e8cf97';
    g.font = '400 25px Caprasimo,Georgia,serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('Old Harbor', 85, 28);
    g.restore();
    g.restore();
    void W;
  }
}
