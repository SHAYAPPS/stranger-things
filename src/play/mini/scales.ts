// Number 13, `twenty-two-cents`. Thirty-five letters in the same hand, one for every October, and not a stamp on any of them.
// The first two go slowly: weigh, lick, stick, thump. Then a tongue runs dry and somebody helps. Then it is a kind of music. The last one is slow again.
import { A, BELLS } from '../../core/audio';
import { E } from '../../core/engine';
import { clamp, damp, lerp, rng, smooth, PI, TAU } from '../../core/util';
import {
  bake,
  Bench,
  boards,
  buzz,
  clink,
  CP,
  cue,
  fist,
  glowAt,
  grad,
  grain,
  HANDS,
  hz,
  line,
  OV,
  Pic,
  PM,
  put,
  rr,
  rustle,
  sheet,
  snd,
  Spring,
  through,
  tone,
  upright,
  type G,
  type HandLook,
  type P2,
  pinch,
} from './workbench';
export interface ScalesOut {
  secs: number;
  /** stamps that went on straight, and the others */
  straight: number;
  crooked: number;
  /** how many of them the dog licked */
  dog: number;
  /** what the chief paid with once she had no change left */
  things: string[];
}
export interface ScalesOpts {
  /** how many letters, and the year on the first one */
  count?: number;
  from?: number;
  /** who they are for, and where she lives */
  to?: [string, string];
  /** Toby's hand, and the one that pays */
  who?: string | HandLook;
  payer?: string | HandLook;
  /** the dog helps. false: somebody puts a wet sponge on the desk */
  dog?: boolean;
  /** which letter is so thick that it takes two stamps (-1 for none) */
  heavy?: number;
  /** she has taken a letter. Give back a promise and the next one waits: time to open the first and read it out */
  onLetter?: (i: number, year: number) => void | Promise<unknown>;
  /** the needle goes past one ounce */
  onHeavy?: (i: number, year: number) => void;
  onDry?: () => void;
  onDog?: () => void;
  /** she pays; the first time it is not money */
  onPay?: (i: number, thing: string) => void;
  onShort?: () => void;
  /** the last letter is on the desk */
  onLast?: () => void;
}
const WIDE = {
    W: 1120,
    H: 640,
    e: [560, 436],
    ew: 336,
    eh: 200,
    pile: [120, 452],
    scale: [296, 188],
    sheet: [664, 40],
    cell: [36, 42],
    out: [1000, 250],
    heap: [984, 486],
    heapR: [118, 116],
    mouth: [470, 640],
    from: [800, 860],
    s: 22,
    k: 1,
  },
  TALL = {
    W: 480,
    H: 760,
    e: [236, 438],
    ew: 288,
    eh: 172,
    pile: [64, 668],
    scale: [146, 214],
    sheet: [238, 30],
    cell: [31, 36],
    out: [470, 250],
    heap: [372, 652],
    heapR: [92, 72],
    mouth: [196, 760],
    from: [420, 960],
    s: 20,
    k: 0.86,
  };
/** what a chief of police finds in her drawers when the change has run out */
const DRAWER =
  'money,money,money,money,cents,iou,mint,button,iou,whistle,clips,token,marble,iou,key,lure,mint,badge,pencil,iou,button,gum,marble,token,iou,mint,clips,battery,iou,button,lure,mint,marble,iou'.split(
    ',',
  );
type Step = 'bring' | 'weigh' | 'over' | 'tear' | 'lick' | 'pth' | 'dog' | 'aim' | 'fist' | 'pay' | 'slide' | 'wait' | 'end';
interface Stuck {
  x: number;
  y: number;
  a: number;
  wet?: number;
}
export class Scales extends Bench<ScalesOut> {
  cls = 'dimmed';
  L = upright() ? TALL : WIDE;
  i = 0;
  st: Step = 'bring';
  count: number;
  straight = 0;
  crooked = 0;
  dogged = 0;
  things: string[] = [];
  private pt = 0;
  private used = 0;
  private on_: Stuck[] = [];
  private need = 1;
  private needle = new Spring(0, 60, 4.2);
  private spot: P2 = [0, 0];
  private aim: P2 = [0, 0];
  private hand: P2 = [0, 0];
  private env: P2 = [0, 0];
  private envA = 0;
  /** lying on the plate, seen from the side: 1 */
  private flat = 0;
  private lick = 0;
  private helper = false;
  private snout = 0;
  private dogLick = 0;
  private punch = 0;
  private ada = 0;
  private fly: { s: Stuck[]; year: number; t: number; a: number }[] = [];
  private stack: { s: Stuck[]; year: number; a: number; x: number; y: number }[] = [];
  private heap: { k: string; x: number; y: number; a: number; t: number }[] = [];
  private hold_ = false;
  private kick = 0;
  private knows = 0;
  private beat = 0;
  private wetSpot: { x: number; y: number; r: number }[] = [];
  private desk!: Pic;
  private blank!: Pic;
  private stampP!: Pic;
  private pan!: Pic;
  private h: HandLook;
  private ah: HandLook;
  constructor(public o: ScalesOpts = {}) {
    super([WIDE.W, WIDE.H], [TALL.W, TALL.H]);
    const f = (w: string | HandLook | undefined, d: HandLook) => (typeof w === 'string' ? HANDS[w] || d : w || d);
    this.h = f(o.who, { c: '#ecbd9c', cuff: '#d9a032', sleeve: '#e9e3d2', size: 0.72 });
    this.ah = f(o.payer, { ...HANDS.ada, size: 0.86 });
    this.count = o.count ?? 35;
    const L = this.L;
    this.spot = [L.e[0] + L.ew / 2 - 44 * L.k, L.e[1] - L.eh / 2 + 46 * L.k];
    this.aim = [...this.spot] as P2;
    this.hand = [...L.mouth] as P2;
    this.env = [...L.pile] as P2;
    this.warp = 5;
  }
  private get year() {
    return (this.o.from ?? 1951) + this.i;
  }
  private get heavy() {
    return this.o.heavy ?? 9;
  }
  /** by hand from beginning to end: the first two, and the last */
  private get slow() {
    return this.i < 2 || this.i === this.count - 1;
  }
  begin() {
    this.paint();
    this.next(true);
  }
  protected laid() {
    const a = this.L,
      b = (this.L = this.tall ? TALL : WIDE),
      kx = b.ew / a.ew,
      ky = b.eh / a.eh,
      on = (p: P2): P2 => [b.e[0] + (p[0] - a.e[0]) * kx, b.e[1] + (p[1] - a.e[1]) * ky];
    for (const l of [this.on_, ...this.fly.map((f) => f.s), ...this.stack.map((q) => q.s)]) for (const q of l) ((q.x *= kx), (q.y *= ky));
    for (const h of this.heap) {
      h.x = b.heap[0] + ((h.x - a.heap[0]) / a.heapR[0]) * b.heapR[0];
      h.y = b.heap[1] + ((h.y - a.heap[1]) / a.heapR[1]) * b.heapR[1];
    }
    this.spot = on(this.spot);
    this.aim = on(this.aim);
    if (this.st !== 'wait') this.env = on(this.env);
    this.hand = [b.mouth[0], b.mouth[1] - 104 * b.k];
    this.wetSpot = [];
    this.hold_ = false;
    this.paint();
  }
  private set(s: Step) {
    this.st = s;
    this.pt = 0;
  }
  private next(first = false) {
    if (!first) this.i++;
    this.flat = 0;
    if (this.i >= this.count) return this.set('end');
    this.on_ = [];
    this.need = this.i === this.heavy ? 2 : 1;
    this.env = [...this.L.pile] as P2;
    this.envA = -0.12;
    if (this.i === this.count - 1 && this.count > 6) {
      this.helper = false;
      this.o.onLast?.();
    }
    rustle(0.5);
    if (this.i > 5 && !this.slow && this.need < 2) this.set('slide');
    else this.set('bring');
  }
  robot(dt: number) {
    const s = this.st;
    this.beat += dt;
    if (
      (s === 'lick' && this.pt > 0.35) ||
      (s === 'dog' && this.pt > 0.9) ||
      (s === 'aim' && this.pt > 0.4) ||
      (s === 'fist' && this.pt > 0.2 && !this.punch)
    )
      this.tap = true;
    if (s === 'slide' && this.pt > this.pace * 1.02 && this.beat > 0.34) {
      this.tap = true;
      this.beat = 0;
    }
  }
  /** how long a letter takes to come over, less and less */
  private get pace() {
    return lerp(0.56, 0.25, smooth(0, 1, (this.i - 6) / Math.max(1, this.count - 9)));
  }
  play(dt: number) {
    const L = this.L,
      s = this.st,
      e = L.e as P2,
      go = (a: P2, b: P2, k: number): P2 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k) - Math.sin(clamp(k) * PI) * 26];
    this.pt += dt;
    this.kick = damp(this.kick, 0, 14, dt);
    this.lick = Math.max(0, this.lick - dt / 0.5);
    this.dogLick = Math.max(0, this.dogLick - dt / (s === 'slide' ? 0.26 : 0.62));
    this.punch = Math.max(0, this.punch - dt * 5);
    this.snout = damp(this.snout, this.helper ? 1 : 0, 6, dt);
    this.needle.to(s === 'weigh' ? (this.need > 1 ? 1.62 : 0.56) : 0, dt);
    if (s === 'bring') {
      const to = this.slow || this.need > 1 ? (L.scale as P2) : e,
        T = this.i < 6 && !this.slow ? 0.34 : 0.55,
        k = smooth(0, T, this.pt);
      this.env = go(L.pile as P2, to === e ? e : this.plate, k);
      this.envA = lerp(-0.12, 0, k);
      if (to !== e) this.flat = smooth(0.35, 0.95, k);
      if (this.pt > T) {
        if (to === e) this.set('tear');
        else {
          clink(0.3, 900);
          this.set('weigh');
        }
      }
    }
    if (s === 'weigh') {
      this.env = this.plate;
      if (this.need > 1 && this.pt > 0.42 && this.pt - dt <= 0.42) {
        this.o.onHeavy?.(this.i, this.year);
        snd((d, t) => A.osc(d, t, 340, 0.3, 0.14, { w: 'triangle', to: 220 }));
      }
      if (this.pt > (this.i ? 0.85 : 1.25) + (this.need > 1 ? 0.7 : 0)) this.set('over');
    }
    if (s === 'over') {
      const k = smooth(0, 0.42, this.pt);
      this.env = go(this.plate, e, k);
      this.flat = 1 - smooth(0.05, 0.6, k);
      if (this.pt > 0.42) this.set('tear');
    }
    if (s === 'tear') {
      const c = this.cellAt(this.used),
        a = smooth(0, 0.22, this.pt),
        b = smooth(0.32, 0.62, this.pt),
        m = L.mouth as P2;
      this.hand = [lerp(lerp(m[0] + 80, c[0], a), m[0], b), lerp(lerp(m[1] + 40, c[1], a), m[1] - 104 * L.k, b)];
      if (this.pt > 0.24 && this.pt - dt <= 0.24) {
        this.used++;
        snd((d, t) => {
          for (let i = 0; i < 8; i++) A.nz(d, t + i * 0.013, 0.01, 0.2, { f: 3000 + i * 150, q: 3 });
        });
      }
      if (this.pt > 0.64) this.set('lick');
    }
    if (s === 'lick') {
      this.hand = [L.mouth[0], L.mouth[1] - 104 * L.k + 3 * Math.sin(this.t * 3)];
      if (this.tap && this.pt > 0.12) {
        const dry = this.i === 5 && this.count > 8;
        this.lick = 1;
        this.knows++;
        this.slurp(dry ? 2 : 0);
        if (dry) {
          this.o.onDry?.();
          this.set('pth');
        } else this.set('aim');
      }
    }
    if (s === 'pth') {
      /* nothing left. And then a nose comes over the edge of the desk */
      if (this.pt > 0.7) this.helper = true;
      if (this.pt > 0.75 && this.pt - dt <= 0.75) (rustle(0.4, 700), this.o.dog === false ? clink(0.4, 700) : A.sfx('sniff', { v: 0.5, r: 1.4 }));
      if (this.pt > 1.3) this.set('dog');
    }
    if (s === 'dog') {
      const n = this.nose;
      this.hand = [damp(this.hand[0], n[0] + 74 * L.k, 8, dt), damp(this.hand[1], n[1] - 34 * L.k, 8, dt)];
      if (this.tap && this.pt > 0.3) {
        this.dogLick = 1;
        this.dogged++;
        this.slurp(1);
        this.o.onDog?.();
        for (let i = 0; i < 5; i++) this.wetSpot.push({ x: n[0] + this.rnd.r(10, 120), y: n[1] + this.rnd.r(-50, 40), r: this.rnd.r(3, 9) });
        this.set('aim');
      }
    }
    if (s === 'aim') {
      /* over the corner of the letter: with the pointer wherever you like, otherwise it hovers near where it should */
      const k = smooth(0.12, 0.5, this.pt),
        w: P2 = [this.spot[0] + 5 * Math.sin(this.t * 2.1), this.spot[1] + 4 * Math.sin(this.t * 2.9)];
      if (!this.keys && !this.bot && (Math.abs(this.mvx) + Math.abs(this.mvy) > 0.4 || this.hold_)) {
        this.hold_ = true;
        this.aim = [clamp(this.cx, e[0] - L.ew / 2, e[0] + L.ew / 2), clamp(this.cy, e[1] - L.eh / 2, e[1] + L.eh / 2)];
      } else if (Math.hypot(this.ax, this.ay) > 0.25) this.aim = [this.aim[0] + this.ax * 260 * dt, this.aim[1] - this.ay * 260 * dt];
      const to: P2 = this.hold_ || Math.hypot(this.aim[0] - this.spot[0], this.aim[1] - this.spot[1]) > 1 ? [this.aim[0], this.aim[1]] : w;
      this.hand = [damp(this.hand[0], to[0], 6 + 12 * k, dt), damp(this.hand[1], to[1], 6 + 12 * k, dt)];
      if (this.tap && this.pt > 0.16) {
        if (this.ptr)
          this.hand = [clamp(this.cx, e[0] - L.ew / 2 + 4, e[0] + L.ew / 2 - 4), clamp(this.cy, e[1] - L.eh / 2 + 4, e[1] + L.eh / 2 - 4)];
        this.paste(this.hand[0] - this.env[0], this.hand[1] - this.env[1], this.dogged === 1 && this.i === 5);
        this.knows++;
        if (this.slow) this.set('fist');
        else this.thump();
      }
    }
    if (s === 'fist') {
      if (this.tap && this.pt > 0.14 && !this.punch) {
        this.knows++;
        this.thump();
      }
    }
    if (s === 'slide') {
      /* the conveyor: June pushes, Moose licks, you thump */
      const T = this.pace,
        k = 1 - Math.pow(1 - clamp(this.pt / T), 2.4);
      this.env = [lerp(L.pile[0], e[0], k), lerp(L.pile[1], e[1], k)];
      this.envA = lerp(-0.16, 0, k);
      if (this.pt > 0.04 && this.pt - dt <= 0.04) {
        this.used++;
        this.dogLick = 1;
        if (this.o.dog !== false) this.dogged++;
        this.slurp(3);
      }
      const n = this.nose,
        q = smooth(0.1, 0.8, this.pt / T);
      this.hand = [lerp(n[0] + 74 * L.k, this.spot[0], q), lerp(n[1] - 34 * L.k, this.spot[1], q) - Math.sin(q * PI) * 40];
      if (this.tap && this.pt > Math.min(0.12, T * 0.4)) {
        this.paste(this.spot[0] - this.env[0], this.spot[1] - this.env[1]);
        this.knows++;
        this.thump();
      }
    }
    if (s === 'pay') {
      const quick = this.i > 5 && !this.slow;
      this.ada = Math.min(1, this.ada + dt * (quick ? 6 : 2.6));
      if (this.pt > (quick ? 0.06 : 0.5)) this.taken();
    } else if (s !== 'end') this.ada = Math.max(0, this.ada - dt * 4);
    if (s === 'end' && this.pt > 1.6)
      this.win({ secs: this.t, straight: this.straight, crooked: this.crooked, dog: this.dogged, things: this.things }, 0.5);
    for (const f of this.fly) f.t += dt / 0.34;
    for (const f of this.fly) if (f.t >= 1) this.stack.push({ s: f.s, year: f.year, a: f.a, x: this.rnd.r(-9, 9), y: this.rnd.r(-7, 7) });
    this.fly = this.fly.filter((f) => f.t < 1);
    if (this.stack.length > 7) this.stack.shift();
    for (const h of this.heap) h.t += dt;
    for (const q of this.on_) if (q.wet && q.wet < 15) q.wet += dt * 9;
  }
  /** where a letter lies when it is being weighed */
  private get plate(): P2 {
    const [x, y] = this.L.scale;
    return [x, y - (108 - this.needle.x * 11) * this.L.k];
  }
  private get nose(): P2 {
    const L = this.L;
    return [L.mouth[0] - 150 * L.k, L.H - 46 * L.k + (1 - this.snout) * 190];
  }
  private cellAt(n: number): P2 {
    const [x, y] = this.L.sheet,
      [w, h] = this.L.cell;
    n = Math.min(34, n);
    return [x + (n % 7) * w + w / 2, y + Math.floor(n / 7) * h + h / 2];
  }
  private slurp(k: number) {
    if (k === 2)
      snd((d, t) => {
        /* pth */
        A.nz(d, t, 0.16, 0.34, { f: 3600, q: 0.9, a: 0.02 });
        A.nz(d, t + 0.2, 0.1, 0.24, { f: 3000, q: 0.9, a: 0.02 });
      });
    else {
      const v = k === 3 ? 0.4 : 1,
        l = k === 1 ? 0.42 : 0.2;
      snd((d, t) => {
        A.nz(d, t, l, 0.3 * v, { f: 700, to: 2300, q: 2.6, a: 0.03 });
        A.osc(d, t, 190, l, 0.09 * v, { to: 420 });
        A.nz(d, t + l, 0.03, 0.24 * v, { f: 2600, q: 2 });
      });
    }
  }
  private paste(x: number, y: number, wet = false) {
    const L = this.L,
      dx = x - (this.spot[0] - L.e[0]),
      dy = y - (this.spot[1] - L.e[1]),
      off = Math.hypot(dx, dy),
      a = clamp(dx * 0.0042 + (this.rnd() - 0.5) * 0.07 + (wet ? 0.12 : 0), -0.6, 0.6);
    this.on_.push({ x: clamp(x, -L.ew / 2 + 6, L.ew / 2 - 6), y: clamp(y, -L.eh / 2 + 6, L.eh / 2 - 6), a, wet: wet ? 0.01 : 0 });
    if (off < 26 * L.k && Math.abs(a) < 0.17) this.straight++;
    else this.crooked++;
    rustle(0.25, 2600);
  }
  private thump() {
    const i = this.i,
      n = i % 5,
      last = i === this.count - 1,
      v = lerp(0.8, 1, i / this.count);
    this.punch = 1;
    this.kick = 1;
    E.shake = Math.max(E.shake, 0.12);
    buzz(26, 0.5);
    snd(
      (d, t) => {
        A.osc(d, t, 116, 0.12, 0.8 * v, { to: 52 });
        A.nz(d, t, 0.05, 0.45 * v, { k: 'pink', f: 900, q: 0.8 });
        /* five notes, seven times over */
        if (this.on_.length >= this.need) A.bellAt(d, t + 0.01, hz(BELLS[n] - 12), (last ? 0.22 : 0.1) * v, last ? 5 : 1.9);
        if (n === 4 && !last) A.bellAt(d, t + 0.01, hz(BELLS[n] - 24), 0.06, 2.4);
      },
      { rev: last ? 0.7 : 0.24 },
    );
    if (this.on_.length < this.need) {
      /* one ounce more, one stamp more */
      this.set('tear');
      if (this.helper) {
        this.used++;
        this.set('dog');
      }
      this.aim = [...this.spot] as P2;
      this.spot = [this.spot[0] - 44 * this.L.k, this.spot[1] + 3];
      this.aim = [...this.spot] as P2;
      return;
    }
    this.set('pay');
  }
  /** she takes it, and puts something down for it */
  private taken() {
    const L = this.L,
      i = this.i,
      last = i === this.count - 1,
      k = last ? 'money' : DRAWER[i % DRAWER.length],
      drop = (n: string) => {
        const r = Math.sqrt(this.rnd()),
          a = this.rnd() * TAU;
        this.heap.push({
          k: n,
          x: L.heap[0] + Math.cos(a) * r * L.heapR[0],
          y: L.heap[1] + Math.sin(a) * r * L.heapR[1],
          a: this.rnd() * TAU,
          t: -this.rnd() * 0.12,
        });
      };
    if (last) {
      this.stack.push({ s: this.on_, year: this.year, a: 0, x: 0, y: 0 });
      this.stack = this.stack.slice(-7);
    } else this.fly.push({ s: this.on_, year: this.year, t: 0, a: this.rnd.r(-0.24, 0.24) });
    if (k === 'money') (i % 2 && !last ? ['nickel', 'nickel', 'dime', 'cent', 'cent'] : ['dime', 'dime', 'cent', 'cent']).forEach(drop);
    else if (k === 'cents') for (let q = 0; q < 14; q++) drop('cent');
    else {
      drop(k);
      if (!this.things.includes(k)) this.things.push(k);
      if (this.things.length === 1 && k === 'iou') this.o.onShort?.();
    }
    if (k === 'money' || k === 'cents')
      for (let q = 0; q < 4; q++) snd((d, t) => A.osc(d, t + q * 0.05 + this.rnd() * 0.03, 2300 + this.rnd() * 1400, 0.1, 0.07, { w: 'triangle' }));
    else if (k === 'iou') rustle(0.4, 2400);
    else clink(0.35, 1300 + this.rnd() * 1300);
    this.spot = [L.e[0] + L.ew / 2 - 44 * L.k, L.e[1] - L.eh / 2 + 46 * L.k];
    this.aim = [...this.spot] as P2;
    this.on_ = [];
    this.hold_ = false;
    this.env = [-999, -999];
    this.set('wait');
    this.o.onPay?.(i, k);
    const p = this.o.onLetter?.(i, this.year) as any,
      on = () => !this.ended && this.st === 'wait' && this.next();
    if (p?.then && !this.bot) p.then(on, on);
    else on();
  }

  // ---------- the picture
  private paint() {
    const L = this.L,
      { W, H, ew, eh } = L,
      tall = this.tall;
    this.desk = bake(W, H, (g) => {
      boards(g, 0, 0, W, H, '#7d5532', { n: tall ? 8 : 6, seed: 5 });
      /* the blotter */
      const bx = tall ? 26 : 236,
        by = tall ? 292 : 270,
        bw = tall ? W - 52 : 640,
        bh = tall ? 270 : 356;
      g.save();
      g.shadowColor = 'rgba(0,0,0,.5)';
      g.shadowBlur = 16;
      g.shadowOffsetY = 6;
      rr(g, bx, by, bw, bh, 8);
      g.fillStyle = '#2f5a4a';
      g.fill();
      g.restore();
      grain(g, bx, by, bw, bh, 1600, 0.09, 4);
      g.fillStyle = '#4a2f1c';
      for (const [x, y, a] of [
        [bx, by, 0],
        [bx + bw, by, PI / 2],
        [bx + bw, by + bh, PI],
        [bx, by + bh, -PI / 2],
      ]) {
        g.save();
        g.translate(x, y);
        g.rotate(a);
        line(g, [-3, -3], [58, -3], [-3, 58]);
        g.closePath();
        g.fill();
        g.restore();
      }
      /* where a mug has stood for eleven years */
      const mx = tall ? 60 : 250,
        my = tall ? 330 : 590;
      for (let i = 0; i < 3; i++) {
        g.strokeStyle = `rgba(40,18,6,${0.24 - i * 0.05})`;
        g.lineWidth = 5 - i;
        g.beginPath();
        g.arc(mx + i * 9, my - i * 7, 34, i, i + 4.6);
        g.stroke();
      }
      const v = g.createRadialGradient(W * 0.5, H * 0.45, H * 0.3, W * 0.5, H * 0.5, W * (tall ? 1.1 : 0.72));
      v.addColorStop(0, 'rgba(255,226,170,.16)');
      v.addColorStop(0.5, 'rgba(20,10,4,.08)');
      v.addColorStop(1, 'rgba(10,6,4,.66)');
      g.fillStyle = v;
      g.fillRect(0, 0, W, H);
    });
    this.blank = bake(ew + 30, eh + 30, (g) => {
      g.translate(15, 15);
      sheet(g, 0, 0, ew, eh, { c: '#ece1c6', seed: 8, shadow: 11 });
      g.strokeStyle = 'rgba(110,80,40,.28)';
      g.lineWidth = 1.6;
      line(g, [0, eh], [ew * 0.5, eh * 0.52], [ew, eh]);
      g.stroke();
      /* the water has been at it */
      g.fillStyle = grad(g, 0, eh * 0.6, 0, eh, [0, 'rgba(90,120,110,0)'], [1, 'rgba(90,120,110,.24)']);
      g.fillRect(0, eh * 0.6, ew, eh * 0.4);
    });
    const [cw, ch] = L.cell;
    this.stampP = bake(cw + 4, ch + 4, (g) => {
      g.translate(2, 2);
      stampFace(g, cw, ch);
    });
    this.pan = bake(230 * L.k, 210 * L.k, (g) => {
      g.scale(L.k, L.k);
      scaleBody(g, this.fs(17) / L.k, this.fs(14) / L.k, this.tall ? 'oz.' : 'ounces');
    });
  }
  private letter(g: G, x: number, y: number, a: number, year: number, s: Stuck[], thick = false, k = 1, flat = 0) {
    const { ew, eh } = this.L,
      r = rng(year);
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.scale(k, k);
    if (flat > 0.01) {
      /* the edge of it, and then the top, all pushed together */
      const u = lerp(1, 0.17, flat),
        d = (thick ? 15 : 4) * flat;
      rr(g, -ew / 2, eh * 0.5 * u - 3, ew, d + 3, 2);
      g.fillStyle = tone('#d8caa6', -0.22);
      g.fill();
      g.strokeStyle = 'rgba(60,40,16,.5)';
      g.lineWidth = 1;
      for (let i = 3; i < d; i += 4) {
        line(g, [-ew / 2 + 2, eh * 0.5 * u + i], [ew / 2 - 2, eh * 0.5 * u + i]);
        g.stroke();
      }
      g.scale(1, u);
    }
    if (thick)
      for (let i = 3; i > 0; i--) {
        g.fillStyle = tone('#d8caa6', -0.1 * i);
        g.fillRect(-ew / 2 + 1, -eh / 2 + i * 3.4, ew - 2, eh);
      }
    put(g, this.blank, -ew / 2 - 15, -eh / 2 - 15);
    g.fillStyle = '#33415a';
    g.textAlign = 'left';
    const q = ew / 336,
      f = Math.max(15.5 * q, this.fs(15.5 * q));
    g.font = `400 ${f}px ${PM}`;
    g.fillText('Oct. ' + year, -ew / 2 + 14, -eh / 2 + 25);
    g.save();
    g.rotate((r() - 0.5) * 0.05);
    g.textAlign = 'center';
    const to = this.o.to ?? ['Ada', 'the new house'];
    g.font = `400 ${50 * q}px ${PM}`;
    g.fillText(to[0], -18 * q + r() * 10, 28 * q);
    g.font = `400 ${22 * q}px ${PM}`;
    g.fillText(to[1], -10 * q + r() * 10, 62 * q);
    g.restore();
    for (const t of s) {
      const [cw, ch] = this.L.cell;
      g.save();
      g.translate(t.x, t.y + (t.wet ? Math.min(15, t.wet) : 0));
      g.rotate(t.a);
      g.scale(1.22, 1.22);
      if (t.wet) {
        g.fillStyle = 'rgba(70,90,80,.3)';
        rr(g, -cw / 2 - 5, -ch / 2 - 16, cw + 10, ch + 18, 9);
        g.fill();
      }
      g.shadowColor = 'rgba(0,0,0,.3)';
      g.shadowBlur = 3;
      g.shadowOffsetY = 1;
      put(g, this.stampP, -cw / 2 - 2, -ch / 2 - 2);
      g.restore();
    }
    g.restore();
  }
  draw(g: G) {
    const L = this.L,
      { W, H } = L,
      s = this.st,
      e = L.e as P2,
      kk = L.k;
    g.save();
    if (this.kick > 0.02) g.translate(0, this.kick * 3);
    put(g, this.desk, 0, 0);
    /* the sheet */
    const [sx, sy] = L.sheet,
      [cw, ch] = L.cell;
    g.fillStyle = 'rgba(0,0,0,.34)';
    g.fillRect(sx + 4, sy + 7, cw * 7, ch * 5);
    g.fillStyle = '#f3ead3';
    for (let i = 0; i < 35; i++) {
      const [x, y] = this.cellAt(i);
      if (i >= this.used) put(g, this.stampP, x - cw / 2 - 2, y - ch / 2 - 2);
    }
    /* scale */
    g.save();
    g.translate(L.scale[0], L.scale[1]);
    put(g, this.pan, -115 * kk, -104 * kk);
    this.dial(g);
    g.restore();
    /* the pile */
    const left = this.count - this.i - 1;
    for (let i = Math.min(9, Math.ceil(left / 3)); i >= 0; i--) {
      if (left <= 0) break;
      const r = rng(i + 3);
      this.letter(
        g,
        L.pile[0] + (r() - 0.5) * 16,
        L.pile[1] - (Math.min(9, Math.ceil(left / 3)) - i) * 5 + 20,
        -0.12 + (r() - 0.5) * 0.14,
        this.year + 1,
        [],
        false,
        this.tall ? 0.44 : 0.66,
      );
      if (i > 4) i = 4;
    }
    /* what she has, what she paid */
    this.stack.forEach((q, i) => this.letter(g, L.out[0] + q.x, L.out[1] - i * 3 + q.y, q.a * 0.6 + 0.1, q.year, q.s, false, this.tall ? 0.46 : 0.6));
    for (const q of this.heap) {
      if (q.t < 0) continue;
      const u = smooth(0, 0.2, q.t);
      g.save();
      g.translate(q.x + (1 - u) * 60, q.y - (1 - u) * 90);
      g.rotate(q.a + (1 - u) * 2);
      g.scale(kk * 1.06, kk * 1.06);
      thing(g, q.k, this.fs(15));
      g.restore();
    }
    for (const w of this.wetSpot) {
      g.fillStyle = 'rgba(214,236,228,.3)';
      g.beginPath();
      g.ellipse(w.x, w.y, w.r, w.r * 0.7, 0, 0, TAU);
      g.fill();
    }
    /* the letter in hand */
    if (this.env[0] > -900)
      this.letter(g, this.env[0], this.env[1], this.envA, this.year, this.on_, this.need > 1, lerp(1, 0.8, this.flat), this.flat);
    for (const f of this.fly) {
      const k = smooth(0, 1, f.t);
      this.letter(g, lerp(e[0], L.out[0], k), lerp(e[1], L.out[1], k), f.a * k, f.year, f.s, false, lerp(1, this.tall ? 0.46 : 0.6, k));
    }
    /* her hand, from the other side of the desk */
    if (this.ada > 0.02 && (this.slow || this.i < 6)) {
      const k = smooth(0, 1, this.ada),
        tx = e[0] + L.ew * 0.4,
        ty = e[1] - L.eh * 0.46;
      pinch(g, lerp(W * 0.9, tx, k), lerp(-160, ty, k), 0.2, 15, this.ah, [W * 0.92, -260]);
    }
    if (this.snout > 0.01 || this.helper) (this.o.dog === false ? sponge : muzzle)(g, this.nose, kk, this.dogLick, this.t);
    /* tongue */
    if (this.lick > 0 || s === 'lick' || s === 'pth') {
      const m = L.mouth,
        k = this.lick > 0 ? Math.sin(clamp(1 - this.lick) * PI) : 0.12 + 0.05 * Math.sin(this.t * 3);
      tongue(g, m[0], H + 6, (28 + 92 * k) * kk, 44 * kk, s === 'pth' ? '#c9908a' : '#d9606a');
    }
    /* his fingers with the stamp */
    const has = s === 'lick' || s === 'aim' || s === 'pth' || s === 'dog' || s === 'slide' || (s === 'tear' && this.pt > 0.24);
    if (has || s === 'tear') {
      const [x, y] = this.hand,
        mine = E.input.dev !== 'touch' || this.bot,
        at: P2 = has ? [x + cw * 0.42, y + ch * 0.4] : [x + cw * 0.3, y + ch * 0.3];
      if (mine) pinch(g, ...at, -0.3, has ? 1 : 6, this.h, L.from as P2, 'under');
      if (has) {
        g.save();
        g.translate(x, y);
        g.rotate(s === 'aim' ? 0.04 * Math.sin(this.t * 2) : -0.05);
        g.scale(1.22, 1.22);
        g.shadowColor = 'rgba(0,0,0,.45)';
        g.shadowBlur = 8;
        g.shadowOffsetY = 7;
        put(g, this.stampP, -cw / 2 - 2, -ch / 2 - 2);
        g.restore();
      }
      if (mine) pinch(g, ...at, -0.3, has ? 1 : 6, this.h, L.from as P2, 'over');
    }
    if (s === 'fist' || this.punch > 0) {
      const last = this.on_[this.on_.length - 1] || this.fly[this.fly.length - 1]?.s.at(-1) || { x: this.spot[0] - e[0], y: this.spot[1] - e[1] },
        k = this.punch > 0 ? smooth(0, 0.7, this.punch) : 0;
      fist(g, e[0] + last.x + 8 + 46 * (1 - k), e[1] + last.y + 6 + 44 * (1 - k), 0.75, this.h, k, 1.3);
    }
    /* noon, through blinds */
    g.globalCompositeOperation = 'soft-light';
    for (let i = 0; i < 7; i++) {
      g.fillStyle = 'rgba(255,236,190,.34)';
      g.save();
      g.translate(W * 0.1 + i * W * 0.15, -40);
      g.rotate(0.42);
      g.fillRect(0, 0, W * 0.07, H * 1.5);
      g.restore();
    }
    g.globalCompositeOperation = 'source-over';
    glowAt(g, W * 0.5, H * 0.35, W * 0.5, '#ffd9a0', 0.08);
    g.restore();
    /* words, once */
    const f = this.fs(L.s),
      a = smooth(0.25, 0.6, this.pt);
    if (this.i < 1 || (this.i === this.count - 1 && this.pt > 4)) {
      if (s === 'lick') cue(g, L.mouth[0] + 150 * kk, H - 66 * kk, 'use', 'Lick', f, a);
      if (s === 'aim') cue(g, e[0] - 30 * kk, e[1] - L.eh / 2 - 34, 'use', 'Stick', f, a);
      if (s === 'fist') cue(g, e[0] - 30 * kk, e[1] - L.eh / 2 - 34, 'use', 'Thump', f, a);
    } else if (s === 'dog') cue(g, this.nose[0] + 20 * kk, this.nose[1] - 150 * kk, 'use', this.o.dog === false ? 'Use the sponge' : 'Let him', f, a);
    else if (s === 'slide' && (this.i < 8 || this.pt > 2.4))
      cue(g, e[0] - 30 * kk, e[1] - L.eh / 2 - 34, 'use', 'Thump', f, smooth(0.1, 0.3, this.pt));
    else if ((s === 'aim' || s === 'lick') && this.pt > 3)
      cue(g, e[0] - 30 * kk, e[1] - L.eh / 2 - 34, 'use', s === 'aim' ? 'Stick' : 'Lick', f, smooth(3, 3.5, this.pt));
    /* soft edges */
    g.save();
    g.globalCompositeOperation = 'destination-out';
    for (const [xa, ya, xb, yb, x, y, ww, hh] of [
      [0, 0, 44, 0, 0, 0, 44, H],
      [W, 0, W - 44, 0, W - 44, 0, 44, H],
      [0, 0, 0, 24, 0, 0, W, 24],
      [0, H, 0, H - 14, 0, H - 14, W, 14],
    ]) {
      g.fillStyle = grad(g, xa, ya, xb, yb, [0, 'rgba(0,0,0,1)'], [1, 'rgba(0,0,0,0)']);
      g.fillRect(x, y, ww, hh);
    }
    g.restore();
  }
  /** the needle and the plate of the letter scale */
  private dial(g: G) {
    const k = this.L.k,
      v = this.needle.x,
      a = -2.62 + clamp(v, -0.1, 2.3) * 0.62;
    g.save();
    g.scale(k, k);
    g.translate(0, 30);
    g.strokeStyle = 'rgba(0,0,0,.35)';
    g.lineWidth = 4;
    line(g, [2, 4], [2 + Math.cos(a) * 76, 4 + Math.sin(a) * 76]);
    g.stroke();
    g.strokeStyle = '#a3261a';
    g.lineWidth = 3.4;
    line(g, [-Math.cos(a) * 16, -Math.sin(a) * 16], [Math.cos(a) * 78, Math.sin(a) * 78]);
    g.stroke();
    g.fillStyle = '#c8a24a';
    g.beginPath();
    g.arc(0, 0, 8, 0, TAU);
    g.fill();
    g.strokeStyle = '#3a2408';
    g.lineWidth = 2;
    g.stroke();
    /* plate, pressed down by what lies on it */
    const y = -122 + v * 11;
    g.fillStyle = grad(g, -80, 0, 80, 0, [0, '#8a6a24'], [0.4, '#f2d88a'], [1, '#7a5a1c']);
    rr(g, -82, y, 164, 11, 5);
    g.fill();
    g.strokeStyle = '#33200a';
    g.lineWidth = 2.4;
    g.stroke();
    g.fillStyle = '#a5843a';
    g.fillRect(-5, y + 11, 10, -93 - y - 11);
    g.restore();
  }
}
/** a loon, and what it costs */
function stampFace(g: G, w: number, h: number) {
  g.fillStyle = '#f3ead3';
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(80,56,24,.3)';
  for (let x = 3; x < w; x += 5) {
    g.beginPath();
    g.arc(x, 0, 1.5, 0, TAU);
    g.arc(x, h, 1.5, 0, TAU);
    g.fill();
  }
  for (let y = 3; y < h; y += 5) {
    g.beginPath();
    g.arc(0, y, 1.5, 0, TAU);
    g.arc(w, y, 1.5, 0, TAU);
    g.fill();
  }
  const m = 4;
  g.fillStyle = grad(g, 0, m, 0, h - m, [0, '#e08a4a'], [0.45, '#e8c07a'], [0.5, '#2f6b72'], [1, '#1c464f']);
  g.fillRect(m, m, w - m * 2, h - m * 2);
  g.fillStyle = '#16211f';
  g.save();
  g.translate(w * 0.5, h * 0.55);
  g.scale(w / 36, w / 36);
  through(
    g,
    [
      [-11, 3],
      [-7, -2],
      [2, -2],
      [5, -8],
      [9, -9],
      [14, -7],
      [9, -5],
      [8, 1],
      [5, 5],
      [-6, 6],
    ],
    true,
  );
  g.fill();
  g.fillStyle = '#f3ead3';
  g.fillRect(5, -3, 3.4, 1.4);
  for (const x of [-6, -3, 0]) g.fillRect(x, 0, 1.6, 1.6);
  g.restore();
  g.fillStyle = '#fff6e0';
  g.font = `800 ${h * 0.27}px ${OV}`;
  g.textAlign = 'left';
  g.fillText('22', m + 2, h - m - 2.5);
  g.strokeStyle = 'rgba(40,24,8,.35)';
  g.lineWidth = 0.8;
  g.strokeRect(m, m, w - m * 2, h - m * 2);
}
/** the brass letter scale, without needle and plate. The middle is at 115, 104 */
function scaleBody(g: G, num: number, word: number, oz: string) {
  const x = 115,
    y = 134;
  g.save();
  g.shadowColor = 'rgba(0,0,0,.55)';
  g.shadowBlur = 14;
  g.shadowOffsetY = 7;
  rr(g, x - 74, y + 34, 148, 26, 9);
  g.fillStyle = '#6d4a14';
  g.fill();
  g.restore();
  g.fillStyle = grad(g, x - 74, 0, x + 74, 0, [0, '#7a5a1c'], [0.35, '#e8c86e'], [0.6, '#b08a38'], [1, '#5f4412']);
  rr(g, x - 74, y + 32, 148, 24, 9);
  g.fill();
  g.strokeStyle = '#33200a';
  g.lineWidth = 2.6;
  g.stroke();
  /* the fan with the ounces on it */
  g.beginPath();
  g.moveTo(x, y);
  g.arc(x, y, 94, PI * 1.12, PI * 1.88);
  g.closePath();
  g.fillStyle = '#f0e4c4';
  g.fill();
  g.stroke();
  for (let i = 0; i <= 8; i++) {
    const a = -2.62 + (i / 4) * 0.62,
      m = i % 4 === 0;
    g.strokeStyle = i === 4 ? '#a3261a' : '#2a2018';
    g.lineWidth = m ? 3 : 1.6;
    line(g, [x + Math.cos(a) * 92, y + Math.sin(a) * 92], [x + Math.cos(a) * (m ? 76 : 83), y + Math.sin(a) * (m ? 76 : 83)]);
    g.stroke();
    if (m) {
      g.fillStyle = i === 4 ? '#a3261a' : '#2a2018';
      g.font = `800 ${num}px ${OV}`;
      g.textAlign = 'center';
      g.fillText(String(i / 4), x + Math.cos(a) * 60, y + Math.sin(a) * 60 + num * 0.35);
    }
  }
  g.fillStyle = 'rgba(42,32,24,.75)';
  g.font = `700 ${word}px ${CP}`;
  g.textAlign = 'center';
  g.fillText(oz, x + 34, y - 22);
  g.fillStyle = grad(g, x - 12, 0, x + 12, 0, [0, '#8a6a24'], [0.4, '#f2d88a'], [1, '#7a5a1c']);
  g.fillRect(x - 9, y + 4, 18, 32);
}
function tongue(g: G, x: number, y: number, h: number, w: number, c: string) {
  g.save();
  g.translate(x, y);
  g.beginPath();
  g.moveTo(-w / 2, 0);
  g.bezierCurveTo(-w * 0.56, -h * 0.6, -w * 0.4, -h, 0, -h);
  g.bezierCurveTo(w * 0.4, -h, w * 0.56, -h * 0.6, w / 2, 0);
  g.closePath();
  g.fillStyle = grad(g, 0, -h, 0, 0, [0, tone(c, 0.16)], [1, tone(c, -0.3)]);
  g.fill();
  g.strokeStyle = tone(c, -0.72);
  g.lineWidth = 3;
  g.stroke();
  g.strokeStyle = tone(c, -0.3);
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(0, -4);
  g.quadraticCurveTo(-3, -h * 0.5, 0, -h * 0.78);
  g.stroke();
  g.fillStyle = 'rgba(255,255,255,.35)';
  g.beginPath();
  g.ellipse(-w * 0.18, -h * 0.76, w * 0.12, h * 0.09, -0.4, 0, TAU);
  g.fill();
  g.restore();
}
/** Moose, as much of him as gets over the edge of a desk */
function muzzle(g: G, p: P2, k: number, lick: number, t: number) {
  const C = ['#b98a54', '#e6d9be', '#4a3626'];
  g.save();
  g.translate(p[0], p[1]);
  g.scale(k, k);
  g.rotate(0.1 + 0.03 * Math.sin(t * 2.4));
  /* ears */
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(s * 34, 6);
    g.quadraticCurveTo(s * 92, -34, s * 98, 40);
    g.quadraticCurveTo(s * 86, 84, s * 48, 66);
    g.closePath();
    g.fillStyle = C[2];
    g.fill();
    g.strokeStyle = '#1c120a';
    g.lineWidth = 3;
    g.stroke();
  }
  /* head */
  through(
    g,
    [
      [-62, 70],
      [-60, 10],
      [-34, -30],
      [0, -40],
      [34, -30],
      [60, 10],
      [62, 70],
    ],
    true,
  );
  g.fillStyle = grad(g, 0, -40, 0, 80, [0, tone(C[0], 0.12)], [1, tone(C[0], -0.2)]);
  g.fill();
  g.strokeStyle = '#1c120a';
  g.lineWidth = 3;
  g.stroke();
  /* the white down the middle */
  through(
    g,
    [
      [-9, -38],
      [9, -38],
      [15, 0],
      [36, 24],
      [30, 66],
      [-30, 66],
      [-36, 24],
      [-15, 0],
    ],
    true,
  );
  g.fillStyle = C[1];
  g.fill();
  g.strokeStyle = 'rgba(70,46,20,.35)';
  g.lineWidth = 1.6;
  for (let i = 0; i < 9; i++) {
    const x = -30 + i * 7.5;
    line(g, [x, 34 + (i % 3) * 4], [x * 1.2, 48 + (i % 2) * 5]);
    g.stroke();
  }
  /* tongue: enormous */
  if (lick > 0) {
    const q = Math.sin(clamp(1 - lick) * PI);
    g.save();
    g.translate(12, 40);
    g.rotate(0.95);
    tongue(g, 0, 4, 30 + 96 * q, 46, '#e0707c');
    g.restore();
  } else tongue(g, 14, 72, 34, 26, '#e0707c');
  /* eyes, that say: me? */
  for (const s of [-1, 1]) {
    g.fillStyle = '#1a100a';
    g.beginPath();
    g.ellipse(s * 28, -4, 8, 9.5, 0, 0, TAU);
    g.fill();
    g.fillStyle = '#fff';
    g.beginPath();
    g.arc(s * 28 + 3, -8, 2.8, 0, TAU);
    g.fill();
    g.strokeStyle = C[2];
    g.lineWidth = 3;
    g.beginPath();
    g.arc(s * 28, -8, 13, PI * 1.2, PI * 1.8);
    g.stroke();
  }
  /* nose */
  through(
    g,
    [
      [-17, 18],
      [0, 12],
      [17, 18],
      [10, 32],
      [0, 36],
      [-10, 32],
    ],
    true,
  );
  g.fillStyle = '#16100c';
  g.fill();
  g.fillStyle = 'rgba(255,255,255,.5)';
  g.beginPath();
  g.ellipse(-6, 18, 5, 2.6, -0.2, 0, TAU);
  g.fill();
  g.restore();
}
/** for anybody who does not want a dog on the desk */
function sponge(g: G, p: P2, k: number, lick: number) {
  g.save();
  g.translate(p[0] + 50 * k, p[1] - 34 * k);
  g.scale(k, k);
  g.fillStyle = 'rgba(0,0,0,.3)';
  g.beginPath();
  g.ellipse(4, 12, 74, 46, 0, 0, TAU);
  g.fill();
  g.fillStyle = grad(g, -70, -40, 70, 40, [0, '#f7f3e6'], [1, '#b9b29c']);
  g.beginPath();
  g.ellipse(0, 0, 72, 46, 0, 0, TAU);
  g.fill();
  g.strokeStyle = '#4f6f8a';
  g.lineWidth = 4;
  g.stroke();
  const r = rng(4),
    q = 6 * Math.sin(clamp(1 - lick) * PI);
  rr(g, -38, -26 + q, 76, 46 - q, 9);
  g.fillStyle = '#e0b84c';
  g.fill();
  g.strokeStyle = '#6a4a10';
  g.lineWidth = 2.6;
  g.stroke();
  for (let i = 0; i < 26; i++) {
    g.fillStyle = 'rgba(90,60,10,.5)';
    g.beginPath();
    g.arc(-32 + r() * 64, -20 + q + r() * (34 - q), 1 + r() * 2.6, 0, TAU);
    g.fill();
  }
  g.restore();
}
/** what lies on the desk in the end */
function thing(g: G, k: string, f: number) {
  const ink = '#2a1c10',
    coin = (r: number, c: string, t = '') => {
      g.fillStyle = 'rgba(0,0,0,.35)';
      g.beginPath();
      g.arc(2, 3, r, 0, TAU);
      g.fill();
      g.fillStyle = grad(g, -r, -r, r, r, [0, tone(c, 0.45)], [0.5, c], [1, tone(c, -0.35)]);
      g.beginPath();
      g.arc(0, 0, r, 0, TAU);
      g.fill();
      g.strokeStyle = tone(c, -0.6);
      g.lineWidth = 1.6;
      g.stroke();
      g.beginPath();
      g.arc(0, 0, r - 3, 0, TAU);
      g.globalAlpha = 0.4;
      g.stroke();
      g.globalAlpha = 1;
      if (t) {
        g.fillStyle = tone(c, -0.55);
        g.font = `800 ${r}px ${OV}`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(t, 0, 1);
        g.textBaseline = 'alphabetic';
      }
    };
  g.lineCap = g.lineJoin = 'round';
  switch (k) {
    case 'dime':
      return coin(11.5, '#c2c6c0', '10');
    case 'nickel':
      return coin(14, '#b4b6ae', '5');
    case 'cent':
      return coin(12.5, '#b9683a', '1');
    case 'token':
      coin(15, '#c8a24a');
      g.fillStyle = '#4a3420';
      g.beginPath();
      g.arc(0, 0, 4.6, 0, TAU);
      return g.fill();
    case 'button':
      coin(12, '#c8a24a');
      g.fillStyle = ink;
      for (const [x, y] of [
        [-3, -3],
        [3, -3],
        [-3, 3],
        [3, 3],
      ])
        g.fillRect(x - 1.3, y - 1.3, 2.6, 2.6);
      return;
    case 'iou':
      g.rotate(-0.0);
      sheet(g, -44, -24, 88, 48, { c: '#f3e9a8', shadow: 6, seed: 4 });
      g.fillStyle = '#33518a';
      g.textAlign = 'center';
      g.font = `400 ${f}px ${PM}`;
      g.fillText('I owe you', 0, -4, 80);
      return g.fillText('22\u00a2 A.V.', 0, 15, 80);
    case 'mint':
      coin(13, '#f1ece0');
      g.strokeStyle = '#c23c2c';
      g.lineWidth = 4;
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU;
        g.beginPath();
        g.moveTo(Math.cos(a) * 3, Math.sin(a) * 3);
        g.quadraticCurveTo(Math.cos(a + 0.5) * 8, Math.sin(a + 0.5) * 8, Math.cos(a + 0.7) * 12, Math.sin(a + 0.7) * 12);
        g.stroke();
      }
      g.fillStyle = 'rgba(230,240,240,.5)';
      for (const s of [-1, 1]) {
        line(g, [s * 13, 0], [s * 27, -9], [s * 25, 9]);
        g.closePath();
        g.fill();
      }
      return;
    case 'whistle':
      g.fillStyle = grad(g, 0, -14, 0, 14, [0, '#eef0ea'], [1, '#6f746e']);
      g.beginPath();
      g.arc(-7, 2, 13, 0, TAU);
      g.rect(-7, -11, 33, 12);
      g.fill();
      g.strokeStyle = ink;
      g.lineWidth = 2;
      g.beginPath();
      g.arc(-7, 2, 13, 0.1, PI * 1.5);
      g.lineTo(26, -11);
      g.lineTo(26, 1);
      g.lineTo(6, 1);
      g.stroke();
      g.fillStyle = ink;
      return g.fillRect(3, -10, 6, 4);
    case 'clips':
      g.strokeStyle = '#8f968f';
      g.lineWidth = 2.6;
      for (let i = 0; i < 4; i++) {
        g.save();
        g.translate(i * 16 - 24, (i % 2) * 7);
        g.rotate(0.5 * (i % 2 ? 1 : -1));
        rr(g, -11, -4.5, 22, 9, 4.5);
        g.stroke();
        rr(g, -7, -2, 14, 4.6, 2.3);
        g.stroke();
        g.restore();
      }
      return;
    case 'marble': {
      const q = g.createRadialGradient(-4, -4, 1, 0, 0, 12);
      q.addColorStop(0, '#fff');
      q.addColorStop(0.3, '#7fc8bc');
      q.addColorStop(1, '#1c464f');
      g.fillStyle = q;
      g.beginPath();
      g.arc(0, 0, 11, 0, TAU);
      g.fill();
      g.strokeStyle = '#ffb454';
      g.lineWidth = 3;
      g.beginPath();
      g.arc(3, 3, 6, 2.6, 5);
      return g.stroke();
    }
    case 'key':
      g.strokeStyle = '#b08a38';
      g.lineWidth = 5;
      g.beginPath();
      g.arc(-15, 0, 8.5, 0, TAU);
      g.stroke();
      line(g, [-6, 0], [24, 0], [24, 8]);
      g.stroke();
      line(g, [15, 0], [15, 6]);
      return g.stroke();
    case 'lure':
      through(
        g,
        [
          [-22, 0],
          [-6, -8],
          [14, -5],
          [23, 0],
          [14, 5],
          [-6, 8],
        ],
        true,
      );
      g.fillStyle = grad(g, -20, 0, 22, 0, [0, '#d8402c'], [0.45, '#d8402c'], [0.46, '#f2e6c0'], [1, '#f2e6c0']);
      g.fill();
      g.strokeStyle = ink;
      g.lineWidth = 1.8;
      g.stroke();
      g.fillStyle = ink;
      g.beginPath();
      g.arc(-13, -1, 2.4, 0, TAU);
      g.fill();
      g.strokeStyle = '#7d847c';
      g.lineWidth = 2;
      for (const x of [-2, 20]) {
        g.beginPath();
        g.moveTo(x, 6);
        g.arc(x + 4, 13, 5, PI, 0.2, true);
        g.stroke();
      }
      return;
    case 'badge':
      g.fillStyle = grad(g, -18, -18, 18, 18, [0, '#f4f5ee'], [0.5, '#a9aea6'], [1, '#6a6f69']);
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU - PI / 2,
          r = i % 2 ? 9.5 : 22;
        g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      g.closePath();
      g.fill();
      g.strokeStyle = ink;
      g.lineWidth = 1.8;
      return g.stroke();
    case 'pencil':
      g.fillStyle = '#e0a030';
      g.fillRect(-26, -4.5, 40, 9);
      g.fillStyle = '#c8705c';
      g.fillRect(-33, -4.5, 7, 9);
      g.fillStyle = '#e8d0a0';
      line(g, [14, -4.5], [26, 0], [14, 4.5]);
      g.closePath();
      g.fill();
      g.fillStyle = ink;
      line(g, [21, -2], [26, 0], [21, 2]);
      g.closePath();
      return g.fill();
    case 'gum':
      rr(g, -24, -7, 48, 14, 2);
      g.fillStyle = '#d8dcd6';
      g.fill();
      g.fillStyle = '#c8502f';
      g.fillRect(-14, -7, 28, 14);
      g.strokeStyle = ink;
      g.lineWidth = 1.4;
      return g.stroke();
    case 'battery':
      rr(g, -23, -9, 44, 18, 3);
      g.fillStyle = grad(g, 0, -9, 0, 9, [0, '#e0a030'], [1, '#6a4410']);
      g.fill();
      g.fillStyle = '#23211c';
      g.fillRect(-23, -9, 26, 18);
      g.fillStyle = '#c9cdc4';
      return g.fillRect(21, -4, 5, 8);
  }
}
