// A shop window, a sheet of paper, a roll of tape. Hold it flat, bite off a strip, stick it on, four times: straight or not. It stays the way you leave it.
import { Mini } from '../../story/mini';
import { E } from '../../core/engine';
import { A } from '../../core/audio';
import type { Loop } from '../../core/sound';
import { clamp, damp, lerp, rng, smooth, PI, TAU } from '../../core/util';
import { ASPECT, drawPoster, grip, stick, type PosterState, type Strip } from './h1-poster';
import { bentSleeve, palmHand, pinchHand, SLEEVE } from './h1-hands';
import { SHOPS, type Mood, type Shop } from './h1-windows';
import { blob, box, dot, finger, FONT, Hand, helpFor, layer, line, oval, play, room, SKIN, snd, tape, type G, type P2 } from './h1-kit';
export { drawPoster, hangPoster, posterArt, posterMesh, posterTex, somePoster } from './h1-poster';
export type { PosterState, Strip } from './h1-poster';
export { SHOPS } from './h1-windows';
export interface PosterO {
  /**
   * whose window: heron, soundbarn, hardware, peltier, reel, hobby, barber, bakery, arcade, lanes or cleaners. Each has its own things behind the glass, its own finger
   * that shows the place, and one small thing that happens in it once. Any other word: a shop with nobody in it (give it a `sign`)
   */
  at?: string;
  /** other gold letters on the glass, and the small line under them */
  sign?: string;
  line?: string;
  /** whose hands hold it (june), and who has the roll (dez) */
  who?: string;
  mate?: string;
  /** strips it takes (4) */
  strips?: number;
  /** how many of them are torn off already and wait on the friend's hand: for the fourth and the fifth window, when they have got quick */
  torn?: number;
  /** 0 = still air, 1 = an afternoon by the lake, 2 = it wants to be a kite */
  wind?: number;
  /** another place than the owner's own, in fractions of the pane. false: nobody minds, nobody knocks */
  where?: P2 | false;
  /** false: nothing happens behind the glass */
  thing?: boolean;
  /** another picture than ours, width : height = 0.76 */
  art?: (g: G, w: number, h: number) => void;
  /** it is flat against the glass. `near` = where they wanted it; `tilt` in degrees */
  onPlace?: (near: boolean, tilt: number) => void;
  /** strip number k is on. `holds` from 0 to 1 */
  onTape?: (k: number, holds: number) => void;
  /** a strip that came to nothing: 'long' = it has stuck to itself, 'short' = only a crumb, 'glass' or 'paper' = it holds one of the two */
  onWaste?: (why: 'long' | 'short' | 'glass' | 'paper') => void;
  /** the wind has turned it */
  onGust?: (tilt: number) => void;
  /** the hand let go, and it slid */
  onSlip?: () => void;
  /** the small thing behind the glass begins */
  onThing?: () => void;
  onDone?: (st: PosterState) => void;
}
const HH = 0.5 / ASPECT;
/** how long a sleeve has to be to leave the picture from anywhere */
const LONG = 2300;
/** the corners, in the order in which a sensible person would do them */
const ORDER: P2[] = [
  [-1, -1],
  [1, -1],
  [-1, 1],
  [1, 1],
];
export class Poster extends Mini<PosterState> {
  private r: ReturnType<typeof room>;
  private hand: Hand;
  private shop: Shop;
  /** the pane, and how the shop is laid over it */
  private P: { x: number; y: number; w: number; h: number };
  private view: { k: number; x: number; y: number };
  private mood: Mood;
  /** width of the paper; size of the hands */
  private pw: number;
  private hs: number;
  private st: 'air' | 'slap' | 'roll' | 'pull' | 'bite' | 'strip' | 'rub' | 'ball' | 'off' | 'slip' | 'look' = 'air';
  private k = 0;
  private secs = 0;
  private z = 1.07;
  /* the paper */
  private x: number;
  private y: number;
  private tx: number;
  private ty: number;
  private a = 0.03;
  private va = 0;
  private vx = 0;
  private lift = 1;
  private curl = [0.1, 0.12, 0.1, 0.12];
  private grab: { x: number; y: number; px: number; py: number; t: number } | null = null;
  private ask: P2 | null;
  private asked = false;
  /** how it hung when it was pressed flat. The wind can only do so much to it */
  private a0 = 0;
  /* the tape */
  private strips: Strip[] = [];
  private junk: { x: number; y: number; a: number; len: number }[] = [];
  private wasted = 0;
  private more = 0;
  private torn: number;
  private len = 0;
  private sx = 0;
  private sy = 0;
  private sa = 0;
  private spun = 0;
  private grain = 0;
  private from: P2 = [0, 0];
  private lump: { x: number; y: number; v: number; a: number; s: number } | null = null;
  private rubbed: { x: number; y: number; a: number; len: number } | null = null;
  /* the hands */
  private T: P2;
  private rx: number;
  private ry: number;
  private palm = 0;
  private pinch = 1;
  private mate = 0;
  private idle = 0;
  /* the wind */
  private gust = 0;
  private gustT: number;
  private gustL = 0;
  private gustS = 1;
  private turned = 0;
  private windL: Loop | null = null;
  /* the finger on the other side */
  private knock = 0;
  private drawn = 0;
  private tok = 0;
  private taps = 0;
  private leaves = 0;
  private frame!: HTMLCanvasElement;
  private inside!: HTMLCanvasElement;
  private street!: HTMLCanvasElement;
  private gold!: HTMLCanvasElement;
  private rnd: ReturnType<typeof rng>;
  constructor(private o: PosterO = {}) {
    const r = room([1120, 700], [620, 950]);
    super(r.W, r.H);
    this.r = r;
    this.cls = 'dimmed';
    this.cv.style.cursor = 'none';
    this.hand = new Hand(this, r.up ? 620 : 760);
    const shop = SHOPS[o.at || 'heron'] || SHOPS.out;
    this.shop = o.sign === undefined && o.line === undefined ? shop : { ...shop, sign: o.sign ?? shop.sign, line: o.line ?? shop.line };
    const P = (this.P = r.up ? { x: 0, y: 0, w: 620, h: 858 } : { x: 62, y: 0, w: 1058, h: 644 }),
      k = Math.max(P.w / 1000, P.h / 700);
    this.pw = r.up ? 398 : 306;
    this.hs = r.up ? 0.74 : 0.6;
    this.view = { k, x: P.x + P.w / 2 - 500 * k, y: P.y + P.h - 700 * k };
    this.T = r.up ? [512, 752] : [958, 520];
    const w = o.where === false ? null : o.where || this.shop.where;
    this.ask = w && (r.up ? [310 + (w[0] - 0.5) * 130, 408 + (w[1] - 0.42) * 160] : [P.x + w[0] * P.w, P.y + w[1] * P.h]);
    this.x = this.tx = r.up ? 300 : 470;
    this.y = this.ty = r.up ? 560 : 470;
    this.rx = this.x + this.pw / 2;
    this.ry = this.y - (this.pw * HH) / 1;
    this.torn = o.torn ?? 0;
    this.rnd = rng((o.at || 'heron').length * 31 + this.torn * 7 + 3);
    this.gustT = 5 / Math.max(0.3, o.wind ?? 1);
    this.mood = { t: 0, dt: 0, k: 0, on: -1, paper: null, hand: [500, 500], x0: (P.x - this.view.x) / k, x1: (P.x + P.w - this.view.x) / k, v: {} };
    const words: [string, string][] = [
      ['use', 'Put it there'],
      ['use', 'Hold on: pull off some tape'],
    ];
    this.help = helpFor(words, words, [
      ['Drag', 'Put it there'],
      ['Hold on', 'Pull off some tape'],
    ]);
  }
  start() {
    const { P, view } = this,
      { W, H } = this.r;
    this.frame = layer(W, H, (g) => this.woodwork(g), 1.2);
    this.inside = layer(P.w, P.h, (g) => {
      g.translate(view.x - P.x, view.y - P.y);
      g.scale(view.k, view.k);
      this.shop.paint(g);
    });
    this.street = layer(P.w + 60, P.h + 30, (g, w, h) => this.reflection(g, w, h), 1);
    this.gold = layer(P.w, 190, (g) => this.letters(g));
    this.windL = this.loop('wind', { v: 0.1 });
    this.hand.to(...this.seen(this.x, this.y));
    snd.turn(0.8);
  }
  // ---- what is where
  /** the picture is drawn a little too near, and steps back at the end */
  private pt(x: number, y: number): P2 {
    const { W, H } = this.r;
    return [(x - W / 2) / this.z + W / 2, (y - H / 2) / this.z + H / 2];
  }
  private seen(x: number, y: number): P2 {
    const { W, H } = this.r;
    return [(x - W / 2) * this.z + W / 2, (y - H / 2) * this.z + H / 2];
  }
  private toShop(x: number, y: number): P2 {
    return [(x - this.view.x) / this.view.k, (y - this.view.y) / this.view.k];
  }
  /** a place on the glass, in the frame of the paper, in widths of it */
  private on(x: number, y: number): P2 {
    const c = Math.cos(this.a),
      s = Math.sin(this.a),
      a = (x - this.x) / this.pw,
      b = (y - this.y) / this.pw;
    return [a * c + b * s, b * c - a * s];
  }
  private at(u: number, v: number): P2 {
    const c = Math.cos(this.a),
      s = Math.sin(this.a);
    return [this.x + (u * c - v * s) * this.pw, this.y + (u * s + v * c) * this.pw];
  }
  private get need() {
    return (this.o.strips ?? 4) + this.more;
  }
  private good() {
    return this.strips.filter((t) => t.holds > 0.15).length;
  }
  /** the corner that needs it most */
  private free(): P2 {
    const g = grip(this.strips),
      h = [g[0], g[1], g[3], g[2]],
      i = h.findIndex((v) => v < 0.35),
      [a, b] = ORDER[i < 0 ? h.indexOf(Math.min(...h)) : i];
    /* a little inside, so that half of the strip has paper under it */
    return [a * 0.44, b * (HH - 0.06)];
  }
  private go(s: Poster['st']) {
    this.st = s;
    this.k = 0;
    this.idle = 0;
  }
  private state(): PosterState {
    const { P } = this,
      g = grip(this.strips),
      r = (v: number, n = 1000) => Math.round(v * n) / n,
      tilt = r((this.a * 180) / PI, 10);
    return {
      x: r((this.x - P.x) / P.w),
      y: r((this.y - P.y) / P.h),
      tilt,
      strips: this.strips.map((t) => ({ x: r(t.x), y: r(t.y), a: r(t.a, 10), len: r(t.len), holds: r(t.holds, 100) })),
      loose: [0, 1, 2, 3].filter((i) => g[i] < 0.35),
      wasted: this.wasted,
      straight: Math.abs(tilt) < 1.5,
      asked: this.asked,
      secs: Math.round(this.secs),
    };
  }
  /** a sentence for somebody who does not know what to do now */
  hint() {
    if (this.st === 'air') return this.ask ? 'Hold it where the finger showed you, and press.' : 'Press it flat when it hangs straight.';
    if (this.st === 'strip') return 'Half of it on the paper, half of it on the glass.';
    return 'Hold on until the strip is as long as a finger. Then let go.';
  }
  /** the next right place, in units of the canvas: x, y and how big it is */
  spot(): [number, number, number] | null {
    if (this.st === 'air') return this.ask ? [...this.seen(...this.ask), this.pw * 0.4] : null;
    if (this.st === 'strip') return [...this.seen(...this.at(...this.free())), 40];
    return this.st === 'roll' ? [...this.seen(...this.T), 60] : null;
  }

  // ---- a sheet, a hand, a roll
  step(dt: number) {
    const h = this.hand,
      m = this.mood,
      busy = this.st === 'strip' || this.st === 'rub',
      w = this.shop.when ?? 2;
    this.k += dt;
    this.idle += dt;
    if (this.st !== 'look') this.secs += dt;
    h.step(dt);
    if (this.bot) this.robot(dt);
    this.wind(dt);
    this.finger(dt);
    m.t = this.t;
    m.dt = dt;
    m.k = this.good();
    m.hand = busy ? this.toShop(this.sx, this.sy) : this.toShop(this.rx, this.ry);
    m.paper = this.st === 'air' ? null : { x: this.toShop(this.x, 0)[0], y: this.toShop(0, this.y)[1], w: this.pw / this.view.k, h: (this.pw / ASPECT) / this.view.k }; // prettier-ignore
    if (m.on >= 0) m.on += dt;
    else if (this.o.thing !== false && this.st !== 'air' && (w === 'end' ? this.st === 'look' : m.k >= Math.min(w, this.need - 1))) {
      m.on = 0;
      this.o.onThing?.();
    }
    this.shop.hear?.(m);
    if (this.st === 'air') this.carry(dt, h);
    else if (this.st === 'slap') this.k > 0.3 && this.placed();
    else if (this.st === 'roll') this.wait(dt, h);
    else if (this.st === 'pull') this.pull(dt, h);
    else if (this.st === 'bite') this.bite();
    else if (this.st === 'strip') this.bring(dt, h);
    else if (this.st === 'rub') this.rub();
    else if (this.st === 'ball') this.shakeOff(dt);
    else if (this.st === 'off') this.k > 0.5 && this.holds();
    else if (this.st === 'slip') this.slip(dt);
    else if (this.k > (w === 'end' ? 3.3 : 2.1)) this.win(this.state(), 0.05);
    const s = this.st,
      flat = s !== 'air' && s !== 'off' && s !== 'look' && !(s === 'slip' && this.k < 0.4);
    this.lift = damp(this.lift, s === 'air' ? 1 : 0, 26, dt);
    this.z = damp(this.z, s === 'look' ? 1 : 1.07, 3.2, dt);
    this.pinch = damp(this.pinch, s === 'air' ? 1 : 0, 15, dt);
    this.palm = damp(this.palm, flat && this.pinch < 0.3 ? 1 : 0, flat ? 19 : 9, dt);
    this.mate = damp(this.mate, s === 'air' ? 0.35 : s === 'off' || s === 'look' ? 0 : 1, 7, dt);
    if (this.lump) {
      this.lump.v += 1900 * dt;
      this.lump.y += this.lump.v * dt;
      this.lump.a += 9 * dt;
      if (this.lump.y > this.r.H + 80) this.lump = null;
    }
    if (s !== 'air') {
      const q = grip(this.strips);
      for (let i = 0; i < 4; i++) {
        const flap = 0.5 + 0.5 * Math.sin(this.t * (17 + i * 2.3) + i * 2),
          c = (1 - q[i]) * (0.16 + (s === 'look' ? 0.16 : 0) + this.gust * (0.2 + 0.34 * flap));
        this.curl[i] = damp(this.curl[i], c, 15, dt);
      }
    }
  }
  /** it hangs from two hands. The lower edge always comes late, and then it comes too far */
  private carry(dt: number, h: Hand) {
    const { P, pw } = this,
      ph = pw / ASPECT,
      touch = E.input.dev === 'touch' && !this.bot;
    let go = h.hit && this.k > 0.4;
    if (touch) {
      if (h.hit) this.grab = { x: this.tx, y: this.ty, px: h.x, py: h.y, t: this.t };
      const q = this.grab;
      if (q && h.down) {
        this.tx = q.x + (h.x - q.px) / this.z;
        this.ty = q.y + (h.y - q.py) / this.z;
      }
      go = h.up && !!q && this.k > 0.4;
    } else [this.tx, this.ty] = this.pt(h.x, h.y);
    this.tx = clamp(this.tx, P.x + pw * 0.46, P.x + P.w - pw * 0.46);
    this.ty = clamp(this.ty, P.y + ph * 0.5 + 12, P.y + P.h - ph * 0.42);
    const was = this.x,
      s = Math.sin,
      t = this.t;
    this.x = damp(this.x, this.tx, 9, dt);
    this.y = damp(this.y, this.ty, 9, dt);
    this.vx = damp(this.vx, (this.x - was) / dt, 14, dt);
    const to = clamp(this.vx * 0.00042, -0.2, 0.2) + 0.05 * s(t * 1.35) + 0.026 * s(t * 2.9 + 1) + this.gust * 0.09 * s(t * 5.1);
    this.va += ((to - this.a) * 62 - this.va * 5.5) * dt;
    this.a = clamp(this.a + this.va * dt, -0.32, 0.32);
    for (let i = 0; i < 4; i++) this.curl[i] = (i > 1 ? 0.12 : 0.02) + (0.03 + 0.1 * this.gust) * (1 + s(t * (3 + this.gust * 12) + i * 2));
    const c = this.at(0.49, -HH + 0.02);
    this.rx = c[0];
    this.ry = c[1];
    if (Math.abs(this.va) > 0.5 && Math.random() < dt * 5) snd.rub(0.35, 2600);
    if (go) {
      this.go('slap');
      play(0.9, (d, u) => {
        A.nz(d, u, 0.03, 0.7, { f: 1700, q: 0.7 });
        A.nz(d, u + 0.05, 0.12, 0.3, { k: 'pink', f: 700, to: 300, q: 0.6 });
        A.osc(d, u + 0.06, 168, 0.26, 0.5, { to: 142 });
        A.osc(d, u + 0.06, 1210, 0.12, 0.05);
      });
    }
  }
  private placed() {
    const q = this.ask;
    this.a0 = this.a;
    this.asked = !q || Math.hypot(this.x - q[0], this.y - q[1]) < this.pw * 0.36;
    this.taps = this.asked ? 2 : 5;
    this.tok = 0;
    this.leaves = this.asked ? 1.1 : 2.6;
    this.o.onPlace?.(this.asked, Math.round((this.a * 1800) / PI) / 10);
    this.next();
  }
  /** the next strip: from the roll, or from the back of somebody's hand */
  private next() {
    if (this.good() >= this.need || this.strips.length > 13) return this.go('off');
    if (this.torn > 0) {
      this.torn--;
      this.len = this.pw * this.rnd.r(0.29, 0.37);
      this.from = [this.T[0] + 30, this.T[1] + 40];
      this.take();
      snd.flick(0.7);
    } else this.go('roll');
  }
  private wait(dt: number, h: Hand) {
    /* somebody who does not know it yet sees how the end of the tape gives a little */
    const w = this.idle > 2.6 ? Math.max(0, Math.sin((this.idle - 2.6) * 4)) * (this.idle % 3.2 < 1.7 ? 1 : 0) : 0;
    this.len = damp(this.len, 16 + w * 26, 14, dt);
    this.toRoll(dt, 13);
    if ((h.hit || (h.down && this.k > 0.45)) && this.k > 0.14) {
      this.go('pull');
      this.grain = 0;
    }
  }
  /** where the tape leaves the roll, and which way it is pulled */
  private get lip(): P2 {
    return [this.T[0] - 40 * this.hs * 1.5, this.T[1] + 34 * this.hs * 1.5];
  }
  private toRoll(dt: number, v: number) {
    const [x, y] = this.lip;
    this.rx = damp(this.rx, x - this.len * 0.83, v, dt);
    this.ry = damp(this.ry, y + this.len * 0.55, v, dt);
  }
  private pull(dt: number, h: Hand) {
    const { pw } = this;
    if (h.down) {
      /* it never comes evenly */
      const v = pw * (0.5 + 0.34 * Math.abs(Math.sin(this.t * 19))) * (this.len > pw * 0.5 ? 0.8 : 1);
      this.len += v * dt;
      this.spun += (v * dt) / 44;
      if ((this.grain -= dt) <= 0) {
        this.grain = 0.05;
        const f = 1900 + 900 * Math.random() + (this.len / pw) * 900;
        play(0.6, (d, t) => {
          A.nz(d, t, 0.055, 0.42, { f, q: 1.9, a: 0.006 });
          A.nz(d, t + 0.02, 0.03, 0.25, { f: f * 2.1, q: 1.4 });
        });
      }
      if (this.len > pw * 0.84) this.waste('long');
    } else if (this.len < pw * 0.12) this.waste('short');
    else if (this.len > pw * 0.62) this.waste('long');
    else {
      this.from = [this.rx, this.ry];
      this.go('bite');
    }
    this.toRoll(dt, 24);
  }
  /** down to her teeth, and back */
  private bite() {
    const { W, H, up } = this.r,
      k = this.k,
      q = k < 0.17 ? smooth(0, 0.17, k) : 1 - smooth(0.25, 0.5, k),
      m: P2 = [W * (up ? 0.52 : 0.55), H + 26],
      to = k < 0.21 ? this.from : this.strip0();
    this.rx = lerp(to[0], m[0], q);
    this.ry = lerp(to[1], m[1], q);
    if (k > 0.18 && this.grain < 5) {
      this.grain = 9;
      play(0.9, (d, t) => {
        A.nz(d, t, 0.012, 0.9, { f: 2700, q: 1.3 });
        A.osc(d, t, 620, 0.03, 0.3, { w: 'triangle', to: 260 });
        A.nz(d, t + 0.035, 0.05, 0.35, { f: 4300, q: 1 });
      });
    }
    if (k > 0.5) this.take();
  }
  /** where the strip waits when no mouse is moving it */
  private strip0(): P2 {
    const [u, v] = this.free(),
      [x, y] = this.at(u, v),
      { W, H } = this.r;
    if (!this.hand.keys && E.input.dev !== 'touch' && !this.bot) return this.pt(this.hand.x, this.hand.y);
    return [clamp(x + (u < 0 ? -1 : 1) * 54, 60, W - 60), clamp(y + (v < 0 ? -26 : 40), 50, H - 60)];
  }
  private take() {
    this.go('strip');
    [this.sx, this.sy] = this.strip0();
    if (this.hand.keys || this.bot) this.hand.to(...this.seen(this.sx, this.sy));
    this.sa = this.lean();
    this.grab = null;
  }
  /** how a hand would turn it here: across the corner, or across the edge */
  private lean() {
    const [u, v] = this.on(this.sx, this.sy),
      du = Math.abs(u) - 0.5,
      dv = Math.abs(v) - HH,
      s = u * v > 0 ? -1 : 1,
      c = smooth(0.36, 0.15, Math.hypot(du, dv)),
      e = du > dv ? 0 : (s * PI) / 2;
    return this.a + lerp(e, (s * PI) / 4, c);
  }
  private bring(dt: number, h: Hand) {
    const touch = E.input.dev === 'touch' && !this.bot,
      s = Math.sin,
      t = this.t;
    let [x, y] = this.pt(h.x, h.y),
      go = h.hit && this.k > 0.12;
    if (touch) {
      if (h.hit) this.grab = { x, y, px: 0, py: 0, t };
      const q = this.grab;
      if (q && (h.down || h.up)) y -= 82 * smooth(0.12, 0.4, t - q.t);
      else [x, y] = this.strip0();
      go = h.up && !!q;
      if (go) ((this.sx = x), (this.sy = y));
    }
    const vx = x - this.sx;
    this.sx = damp(this.sx, x, 26, dt);
    this.sy = damp(this.sy, y, 26, dt);
    const to = this.lean() + 0.075 * s(t * 2.1) + 0.04 * s(t * 4.7 + 1) + this.gust * 0.16 * s(t * 11) + clamp(vx * 0.004, -0.3, 0.3);
    this.sa += Math.atan2(Math.sin(2 * (to - this.sa)), Math.cos(2 * (to - this.sa))) * 0.5 * (1 - Math.exp(-13 * dt));
    [this.rx, this.ry] = this.end();
    if (go) this.put();
  }
  /** the end of the strip that she has hold of */
  private end(): P2 {
    const c = Math.cos(this.sa) * this.len * 0.45,
      s = Math.sin(this.sa) * this.len * 0.45,
      f = c + s * 1.4 > 0 ? 1 : -1;
    return [this.sx + c * f, this.sy + s * f];
  }
  private put() {
    const { pw } = this,
      L = this.len / pw,
      [u, v] = this.on(this.sx, this.sy),
      a = this.sa - this.a,
      n = 15;
    let f = 0;
    for (let i = 0; i < n; i++) {
      const q = (i / (n - 1) - 0.5) * L * 0.96;
      if (Math.abs(u + Math.cos(a) * q) < 0.5 && Math.abs(v + Math.sin(a) * q) < HH) f += 1 / n;
    }
    this.rubbed = { x: this.sx, y: this.sy, a: this.sa, len: this.len };
    this.go('rub');
    play(0.8, (d, t) => {
      A.nz(d, t, 0.02, 0.5, { f: 1500, q: 0.9 });
      A.osc(d, t + 0.005, 172, 0.12, 0.35, { to: 140 });
    });
    if (f < 0.1) {
      this.junk.push(this.rubbed);
      this.wasted++;
      this.o.onWaste?.('glass');
      return;
    }
    const holds = f > 0.93 ? 0 : clamp((Math.min(f, 1 - f) - 0.03) / 0.24) * clamp(L / 0.26, 0.4, 1),
      w = Math.atan2(Math.sin(2 * a), Math.cos(2 * a)) / 2;
    this.strips.push({ x: u, y: v, a: (w * 180) / PI, len: L, holds });
    if (holds > 0.15) this.o.onTape?.(this.good(), holds);
    else {
      this.wasted++;
      this.o.onWaste?.('paper');
    }
  }
  /** a thumb goes along it, there and back */
  private rub() {
    const q = this.rubbed!,
      k = clamp(this.k / 0.4),
      u = Math.sin(k * PI * 1.5) * 0.46 * q.len;
    this.rx = q.x + Math.cos(q.a) * u;
    this.ry = q.y + Math.sin(q.a) * u;
    if (this.k < 0.36 && Math.random() < 0.4)
      play(0.25, (d, t) => A.osc(d, t, 900 + 500 * k + Math.random() * 200, 0.045, 0.12, { to: 1500 + 300 * k, a: 0.01 }));
    if (this.k > 0.42) this.next();
  }
  private waste(why: 'long' | 'short') {
    this.from = [this.rx, this.ry];
    this.wasted++;
    this.go('ball');
    play(0.7, (d, t) => {
      if (why === 'short') A.nz(d, t, 0.012, 0.9, { f: 2700, q: 1.3 });
      for (let i = 0; i < (why === 'long' ? 9 : 2); i++) A.nz(d, t + 0.04 + i * 0.045 * (0.6 + Math.random()), 0.025, 0.5, { f: 2400 + Math.random() * 2600, q: 1.3 });
    }); // prettier-ignore
    this.o.onWaste?.(why);
  }
  /** and it will not come off the fingers either */
  private shakeOff(dt: number) {
    const s = clamp(this.len / this.pw / 0.6, 0.25, 1),
      T = s > 0.5 ? 0.95 : 0.4,
      j = this.k > 0.3 ? Math.sin(this.k * 38) * 22 * s : 0;
    this.rx = damp(this.rx, this.from[0] - 20 + j, 20, dt);
    this.ry = damp(this.ry, this.from[1] + 10 + Math.abs(j) * 0.5, 20, dt);
    if (this.k > T) {
      this.lump = { x: this.rx, y: this.ry, v: -160, a: 0, s };
      this.len = 10;
      this.next();
    }
  }
  /** the hand is gone. Now it is only tape */
  private holds() {
    const up = this.strips.filter((t) => t.y < 0.05).reduce((a, t) => a + t.holds, 0),
      all = this.strips.reduce((a, t) => a + t.holds, 0);
    if ((all < 1.1 || up < 0.3) && this.more < 3 && this.need > 1) {
      this.go('slip');
      this.turned = this.a;
      play(0.8, (d, t) => {
        A.nz(d, t, 0.3, 0.4, { f: 1300, to: 2600, q: 0.7, a: 0.05 });
        A.nz(d, t + 0.4, 0.04, 0.7, { f: 1500, q: 0.7 });
        A.osc(d, t + 0.42, 165, 0.24, 0.5, { to: 140 });
      });
      return;
    }
    const st = this.state();
    this.o.onDone?.(st);
    this.go('look');
  }
  private slip(dt: number) {
    if (this.k < 0.4) {
      const v = 260 * this.k;
      this.y = Math.min(this.y + v * dt * 2, this.P.y + this.P.h - (this.pw / ASPECT) * 0.42);
      this.a = clamp(this.a + (this.turned >= 0 ? 1 : -1) * 0.42 * dt, -0.32, 0.32);
    } else if (this.k > 0.75) {
      this.more++;
      this.o.onSlip?.();
      this.next();
    }
  }
  private wind(dt: number) {
    const w = this.o.wind ?? 1,
      n = this.good(),
      free = this.st !== 'air' && this.st !== 'look' && this.st !== 'off' && n < 2;
    if (w <= 0) return;
    if ((this.gustT -= dt) <= 0) {
      this.gustL = this.rnd.r(1, 1.7);
      this.gustT = this.gustL + this.rnd.r(3.2, 5.6) / w;
      this.gustS = this.rnd() < 0.5 ? -1 : 1;
      this.turned = this.a;
      play(0.45 * w, (d, t) => A.nz(d, t, 1.5, 0.22, { k: 'pink', f: 420, to: 900, q: 0.5, a: 0.5 }));
    }
    const was = this.gustL;
    this.gustL = Math.max(0, was - dt);
    this.gust = damp(this.gust, was > 0 ? w : 0, was > 0 ? 4 : 2, dt);
    this.windL?.vol(0.08 + 0.16 * this.gust, 0.2);
    if (this.gust > 0.35 && Math.random() < dt * 9 * this.gust)
      play(0.3, (d, t) => A.nz(d, t, 0.035, 0.4, { f: 1500 + Math.random() * 1400, q: 0.8, a: 0.004 }));
    if (free && this.gust > 0.2) {
      /* one hand is not much against a lake. One strip helps, two are enough */
      const g = this.gustS * this.gust * (n ? 0.009 : 0.03) * (1 + 0.8 * Math.sin(this.t * 13)) * dt,
        d = clamp(this.a + g, this.a0 - 0.12, this.a0 + 0.12) - this.a;
      if (n) {
        const p = this.strips.find((t) => t.holds > 0.15)!,
          [x, y] = this.at(p.x, p.y);
        this.a += d;
        const [x2, y2] = this.at(p.x, p.y);
        this.x += x - x2;
        this.y += y - y2;
      } else this.a += d;
    }
    if (was > 0 && !this.gustL && Math.abs(this.a - this.turned) > 0.012 && this.st !== 'air') this.o.onGust?.(Math.round((this.a * 1800) / PI) / 10);
  }
  /** she says where, in the only way there is through a pane of glass */
  private finger(dt: number) {
    if (!this.ask) return;
    this.knock += dt;
    if (this.st === 'air') {
      if (this.knock > 1) this.drawn = Math.min(1, this.drawn + dt / 2.3);
      if (this.drawn < 1 && this.knock > 1 && Math.random() < dt * 8)
        play(0.16, (d, t) => A.osc(d, t, 760 + Math.random() * 300, 0.07, 0.12, { to: 1100, a: 0.02 }));
      this.tok -= dt;
      if (this.tok <= 0 && (this.knock < 1 ? this.knock > 0.62 : this.drawn >= 1)) {
        this.tok = this.knock < 1 ? 0.17 : this.taps++ % 3 === 2 ? 2.6 : 0.2;
        this.tap();
      }
      return;
    }
    this.leaves -= dt;
    if (this.taps > 0 && this.st !== 'slap' && (this.tok -= dt) <= 0) {
      this.taps--;
      this.tok = 0.19;
      this.tap();
    }
  }
  private tapT = 9;
  private tap() {
    this.tapT = 0;
    play(0.55, (d, t) => {
      A.osc(d, t, 1240, 0.035, 0.32, { to: 1020 });
      A.osc(d, t, 330, 0.05, 0.3, { w: 'triangle', to: 250 });
      A.nz(d, t, 0.01, 0.4, { f: 2300, q: 1.6 });
    });
  }
  /** the test player does what anybody would do, at the speed of anybody */
  private robot(dt: number) {
    const h = this.hand;
    h.hit = h.down = h.up = false;
    if (this.st === 'air') {
      const q = this.ask || [this.r.W * 0.45, this.r.H * 0.42];
      if (this.k < 1) return;
      if (h.glide(...this.seen(q[0], q[1]), 420, dt) && ((Math.abs(this.a) < 0.022 && Math.abs(this.va) < 0.14 && this.k > 3) || this.k > 9))
        h.hit = true;
    } else if (this.st === 'roll') h.hit = h.down = this.k > 0.4;
    else if (this.st === 'pull') h.down = this.len < this.pw * 0.36;
    else if (this.st === 'strip') {
      const [x, y] = this.at(...this.free());
      if (h.glide(...this.seen(x, y), 300, dt) && this.k > 0.55 && Math.hypot(this.sx - x, this.sy - y) < 9) h.hit = true;
    }
  }

  // ---- pictures
  private woodwork(g: G) {
    const { W, H, up } = this.r,
      { P } = this,
      r = rng(17),
      wood = (x: number, y: number, w: number, h: number, a: string, b: string, down: boolean) => {
        const q = down ? g.createLinearGradient(x, 0, x + w, 0) : g.createLinearGradient(0, y, 0, y + h);
        q.addColorStop(0, a);
        q.addColorStop(1, b);
        g.fillStyle = q;
        g.fillRect(x, y, w, h);
      };
    if (!up) {
      wood(0, 0, P.x, H, '#7e3a2a', '#a5503a', true);
      wood(P.x - 13, 0, 13, H, '#5a281d', '#3c1a13', true);
      g.fillStyle = 'rgba(255,220,180,.2)';
      g.fillRect(P.x - 16, 0, 3, H);
    }
    const y = P.y + P.h;
    wood(0, y, W, 13, '#38180f', '#5c2a1c', false);
    wood(0, y + 13, W, H - y, '#b96048', '#7a3827', false);
    g.fillStyle = 'rgba(255,224,190,.3)';
    g.fillRect(0, y + 13, W, 3);
    /* six coats of paint, and where they have come off */
    for (let i = 0; i < 70; i++) {
      const low = up || r() < 0.55,
        a = low ? r() * W : r() * (P.x - 16),
        b = low ? y + 18 + r() * (H - y - 18) : r() * H,
        s = r.r(2, 7);
      blob(g, [
        [a - s, b],
        [a, b - s * 0.7],
        [a + s * 1.4, b + s * 0.2],
        [a + s * 0.3, b + s * 0.8],
      ]);
      g.fillStyle = ['#d9c9a4', '#5f7a6c', '#e8dcc0'][Math.floor(r() * 3)];
      g.fill();
      g.lineWidth = 1;
      g.strokeStyle = 'rgba(40,16,8,.5)';
      g.stroke();
    }
    /* a leaf that has come to look */
    g.save();
    g.translate(up ? 74 : 208, y + 24);
    g.rotate(0.5);
    blob(g, [
      [-24, 0],
      [-6, -13],
      [16, -8],
      [26, 2],
      [10, 10],
      [-10, 11],
    ]);
    g.fillStyle = '#d98a34';
    g.fill();
    line(g, [[-34, 3], [0, 0], [24, 2]], 2, '#7a4418'); // prettier-ignore
    g.restore();
  }
  /** the other side of the street, the sky over it, and two children */
  private reflection(g: G, w: number, h: number) {
    const r = rng(41);
    let q = g.createLinearGradient(0, 0, 0, h * 0.6);
    q.addColorStop(0, '#93a9b3');
    q.addColorStop(0.5, '#cfd2c4');
    q.addColorStop(1, '#f2dcb4');
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) {
      g.globalAlpha = 0.4;
      oval(g, r() * w, h * r.r(0.04, 0.32), w * r.r(0.1, 0.26), h * r.r(0.008, 0.026), i % 2 ? '#fff3dc' : '#8fa3ab', r.r(-0.05, 0.02));
    }
    g.globalAlpha = 1;
    let x = -20;
    for (let i = 0; x < w; i++) {
      const b = w * r.r(0.13, 0.24),
        t = h * r.r(0.24, 0.36);
      g.fillStyle = ['#3d3630', '#4a3a30', '#33352f', '#443c38'][i % 4];
      g.fillRect(x, t, b, h * 0.7 - t);
      g.fillRect(x - 5, t - 7, b + 10, 11);
      if (i % 3 === 1) g.fillRect(x + b * 0.2, t - 34, 18, 34);
      g.fillStyle = 'rgba(214,206,182,.42)';
      for (let j = 0; j < 3; j++) g.fillRect(x + b * (0.14 + j * 0.28), t + 26, b * 0.16, h * 0.085);
      g.fillStyle = 'rgba(255,216,150,.36)';
      g.fillRect(x + b * 0.1, h * 0.535, b * 0.8, h * 0.1);
      x += b + 3;
    }
    q = g.createLinearGradient(0, h * 0.66, 0, h);
    q.addColorStop(0, '#5a5852');
    q.addColorStop(1, '#2f2e2c');
    g.fillStyle = q;
    g.fillRect(0, h * 0.66, w, h * 0.34);
    g.fillStyle = 'rgba(230,214,180,.28)';
    g.fillRect(0, h * 0.655, w, 5);
    /* a wire, and a lamp that is asleep */
    line(g, [[0, h * 0.13], [w * 0.4, h * 0.17], [w, h * 0.1]], 2, '#262b2d'); // prettier-ignore
    const lx = w * 0.9;
    line(g, [[lx, h * 0.7], [lx, h * 0.15]], 6, '#22282a', false); // prettier-ignore
    line(g, [[lx, h * 0.16], [lx - 12, h * 0.115], [lx - 46, h * 0.105]], 5, '#22282a'); // prettier-ignore
    oval(g, lx - 58, h * 0.112, 20, 6, '#22282a');
    /* a truck that belongs to nobody in particular */
    const cx = w * 0.13,
      cy = h * 0.69;
    blob(g, [
      [cx - 116, cy],
      [cx - 110, cy - 34],
      [cx - 30, cy - 40],
      [cx - 14, cy - 74],
      [cx + 46, cy - 74],
      [cx + 62, cy - 38],
      [cx + 112, cy - 30],
      [cx + 116, cy],
    ]);
    g.fillStyle = '#6d4630';
    g.fill();
    for (const s of [-70, 70]) dot(g, cx + s, cy + 2, 17, '#15130f');
    /* June, who is standing where you are. In her shadow you can see into the shop */
    const kid = (X: number, Y: number, k: number, f: () => void) => {
      g.save();
      g.translate(X, Y);
      g.scale(k, k);
      f();
      g.restore();
    };
    kid(w * 0.47, h * 0.45, h / 640, () => {
      blob(g, [
        [-26, 40],
        [-60, 58],
        [-92, 90],
        [-108, 200],
        [-112, 420],
        [112, 420],
        [108, 200],
        [92, 90],
        [60, 58],
        [26, 40],
      ]);
      g.fillStyle = '#0d1516';
      g.fill();
      blob(g, [
        [-46, 26],
        [-52, -14],
        [-36, -48],
        [0, -58],
        [36, -48],
        [52, -14],
        [46, 26],
        [30, 36],
        [-30, 36],
      ]);
      g.fillStyle = '#120c08';
      g.fill();
      oval(g, 0, -2, 28, 35, '#2b1e18');
      line(g, [[-34, 58], [0, 66], [34, 58]], 7, '#30343a'); // prettier-ignore
    });
    kid(w * 0.755, h * 0.46, h / 640, () => {
      blob(g, [
        [-26, 40],
        [-66, 60],
        [-96, 96],
        [-104, 210],
        [-104, 420],
        [112, 420],
        [108, 200],
        [94, 92],
        [62, 58],
        [26, 40],
      ]);
      g.fillStyle = '#16140b';
      g.fill();
      for (let i = 0; i < 16; i++) dot(g, Math.cos((i / 16) * TAU) * 40, -22 + Math.sin((i / 16) * TAU) * 36, 19, '#0b0807');
      oval(g, 0, -4, 27, 34, '#170f0b');
      /* his glasses always find a bit of sky */
      for (const s of [-1, 1]) {
        g.lineWidth = 3;
        g.strokeStyle = '#3c301a';
        g.strokeRect(s * 13 - 10, -14, 20, 15);
        g.fillStyle = 'rgba(200,212,210,.55)';
        g.fillRect(s * 13 - 7, -12, 9, 5);
      }
    });
  }
  /** what is written on the glass, in gold leaf. It stands out of the way of the paper */
  private letters(g: G) {
    const { P, shop } = this,
      { W, up, px } = this.r,
      /* the picture is a little too near while they work: what is left of it on both sides of the paper */
      x0 = Math.max(P.x, W / 2 - W / 2.14) - P.x + 14,
      x1 = W / 2 + W / 2.14 - P.x - 14,
      at = this.ask ? this.ask[0] - P.x : P.w * 0.38,
      half = this.pw * 0.56,
      left = at - half - x0,
      right = x1 - at - half,
      X = up ? P.w / 2 : right > left ? x1 - right / 2 : x0 + left / 2,
      M = up ? 520 : Math.min(430, Math.max(left, right));
    g.textBaseline = 'alphabetic';
    let z = up ? 62 : 64;
    g.font = `400 ${z}px ${FONT.cap}`;
    const L = g.measureText(shop.sign).width;
    if (L > M) z = (z * M) / L;
    g.font = `400 ${z}px ${FONT.cap}`;
    const R = up ? 1300 : 980;
    let u = -g.measureText(shop.sign).width / 2;
    const G2 = g.createLinearGradient(0, -z * 0.7, 0, 4);
    G2.addColorStop(0, '#fff3cf');
    G2.addColorStop(0.45, shop.ink);
    G2.addColorStop(1, '#a87a2c');
    for (const c of shop.sign) {
      const w = g.measureText(c).width,
        a = (u + w / 2) / R;
      g.save();
      g.translate(X, (up ? 78 : 92) + R);
      g.rotate(a);
      g.translate(-w / 2, -R);
      g.lineJoin = 'round';
      g.lineWidth = 7;
      g.strokeStyle = 'rgba(18,12,8,.72)';
      g.strokeText(c, 0, 0);
      g.fillStyle = G2;
      g.fillText(c, 0, 0);
      g.restore();
      u += w;
    }
    let s = px(17);
    g.font = `600 ${s}px ${FONT.ov}`;
    if (!up) s = Math.min(s, (s * M) / g.measureText(shop.line).width);
    g.font = `600 ${s}px ${FONT.ov}`;
    g.textAlign = 'center';
    g.lineWidth = 5;
    g.strokeStyle = 'rgba(18,12,8,.7)';
    g.lineJoin = 'round';
    g.strokeText(shop.line, X, (up ? 78 : 92) + s * 1.9);
    g.fillStyle = '#f7e6bd';
    g.fillText(shop.line, X, (up ? 78 : 92) + s * 1.9);
  }
  draw(g: G) {
    const { W, H, up } = this.r,
      { P, view, z, hs, pw, st } = this,
      m = this.mood,
      s = Math.sin,
      t = this.t,
      sh = this.shop.shake?.(m) ?? 0,
      jx = sh * s(t * 190),
      jy = sh * s(t * 163 + 1),
      out = st === 'look' || st === 'off' ? smooth(0, 0.7, st === 'off' ? this.k * 0.6 : 0.3 + this.k) : 0;
    g.save();
    box(g, 0, 0, W, H, 14);
    g.clip();
    g.fillStyle = '#120d0a';
    g.fillRect(0, 0, W, H);
    g.translate(W / 2, H / 2);
    g.scale(z, z);
    g.translate(-W / 2, -H / 2);
    /* the window */
    g.save();
    g.beginPath();
    g.rect(P.x, P.y - 40, P.w + 60, P.h + 40);
    g.clip();
    g.drawImage(this.inside, P.x + jx, P.y + jy, P.w, P.h);
    g.save();
    g.translate(view.x + jx, view.y + jy);
    g.scale(view.k, view.k);
    this.shop.live?.(g, m);
    g.restore();
    g.fillStyle = 'rgba(8,14,20,.16)';
    g.fillRect(P.x, P.y - 40, P.w + 60, P.h + 40);
    this.wanted(g);
    g.globalCompositeOperation = 'screen';
    g.globalAlpha = 0.46;
    g.drawImage(this.street, P.x - 30 + 5 * s(t * 0.5) + jx * 1.6, P.y - 14 + 3 * s(t * 0.7 + 1) + jy * 1.6, P.w + 60, P.h + 30);
    /* the long stripes of light that say: glass */
    g.globalAlpha = 0.07;
    g.fillStyle = '#fff';
    const o = 6 * s(t * 0.4);
    for (const [a, b] of [
      [0.08, 0.1],
      [0.2, 0.03],
      [0.72, 0.13],
    ]) {
      g.beginPath();
      g.moveTo(P.x + P.w * a + o + 190, P.y - 40);
      g.lineTo(P.x + P.w * (a + b) + o + 190, P.y - 40);
      g.lineTo(P.x + P.w * (a + b) + o - 80, P.y + P.h);
      g.lineTo(P.x + P.w * a + o - 80, P.y + P.h);
      g.fill();
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    g.drawImage(this.gold, P.x + jx, P.y + jy, P.w, 190);
    g.restore();
    g.drawImage(this.frame, 0, 0, W, H);
    /* strips that hold nothing but glass */
    for (const j of this.junk) tape(g, j.x + jx, j.y + jy, j.len, pw * 0.088, j.a, Math.round(j.x), { a: 0.5 });
    const me = this.o.who || 'june',
      him = this.o.mate || 'dez',
      skin = SKIN[me] || SKIN.june,
      S = SLEEVE[me] || SLEEVE.june,
      pose = (x: number, y: number, rot: number, k: number, f: () => void, flip = 1) => {
        g.save();
        g.translate(x, y);
        g.rotate(rot);
        g.scale(k * flip, k);
        f();
        g.restore();
      },
      L = this.at(-0.49, -HH + 0.02),
      q = 1 - this.pinch,
      air = this.pinch > 0.02,
      /* her elbows are out of the picture, below. An arm always points at its own */
      ER: P2 = [W + (up ? 150 : 260), H + 230],
      EL: P2 = [-(up ? 150 : 260), H + 230],
      arm = (x: number, y: number) => clamp(Math.atan2(ER[1] - y, ER[0] - x) - 0.07, 0.2, 1.25),
      lx = lerp(L[0], EL[0], q * 0.9),
      ly = lerp(L[1], EL[1], q * 0.9),
      la = clamp(Math.atan2(EL[1] - ly, EL[0] - lx) - PI + 0.07, -1.25, -0.2);
    /* two hands at the upper corners */
    if (air) {
      pose(lx, ly, la, hs, () => pinchHand(g, 'behind', { s: skin, open: q }), -1);
      if (st === 'air') pose(this.rx, this.ry, arm(this.rx, this.ry), hs, () => pinchHand(g, 'behind', { s: skin }));
    }
    g.save();
    g.translate(this.x + jx * 1.3, this.y + jy * 1.3);
    g.rotate(this.a);
    const big = 1 + 0.035 * this.lift;
    g.scale(big, big);
    drawPoster(g, { strips: this.strips }, pw, { curl: this.curl, lift: this.lift, art: this.o.art });
    if (st === 'air' || this.gust > 0.05) this.ripple(g);
    g.restore();
    if (air) pose(lx, ly, la, hs, () => pinchHand(g, 'front', { s: skin, sleeve: S, open: q, len: LONG }), -1);
    /* the friend with the roll */
    if (this.mate > 0.01) {
      const [x, y] = this.T,
        b = 3 * s(t * 1.1);
      pose(x + (1 - this.mate) * 330, y + (1 - this.mate) * 120 + b, -0.1, hs * 1.12, () => {
        const d = { s: SKIN[him] || SKIN.dez, sleeve: SLEEVE[him] || SLEEVE.dez };
        g.save();
        g.translate(34, 2);
        pinchHand(g, 'behind', d);
        g.restore();
        this.reel(g);
        g.save();
        g.translate(34, 2);
        pinchHand(g, 'front', d);
        /* the ones that are torn already */
        for (let i = 0; i < this.torn; i++) tape(g, 236 + i * 40, 26 + s(t * 2 + i) * 3, 128, 40, 1.5 + 0.05 * s(t * 1.7 + i * 2), i + 5, { a: 0.6 });
        g.restore();
      });
    }
    /* the palm that holds it */
    if (this.palm > 0.01) {
      const c = this.at(-0.08, 0.5),
        k = 1 - this.palm;
      pose(c[0] - k * 420 + jx, c[1] + k * 560 + jy, this.a * 0.6 + 0.12 - k * 0.3, hs * (1 + k * 0.12), () =>
        palmHand(g, { s: skin, sleeve: S, press: 1 - k + this.gust * 0.35, len: 1500 }),
      );
    }
    /* the tape, and the hand that has it */
    if (st === 'air') pose(this.rx, this.ry, arm(this.rx, this.ry), hs, () => pinchHand(g, 'front', { s: skin, sleeve: S, len: LONG }));
    else {
      const rub = st === 'rub',
        x = lerp(this.rx, ER[0], out),
        y = lerp(this.ry, ER[1], out),
        rot = arm(this.rx, this.ry);
      if (!rub) pose(x, y, rot, hs, () => pinchHand(g, 'behind', { s: skin }));
      const w = pw * 0.088;
      if (st === 'strip') tape(g, this.sx, this.sy, this.len, w, this.sa, Math.round(this.len), { a: 0.6 });
      else if ((st === 'roll' || st === 'pull') && this.len > 3) {
        const [a, b] = this.lip,
          D = Math.hypot(x - a, y - b),
          sag = clamp(this.len / pw - 0.5) * 70 * (1 + 0.3 * s(t * 24));
        if (sag < 2) tape(g, (a + x) / 2, (b + y) / 2, D + 8, w, Math.atan2(y - b, x - a), 4, { a: 0.6 });
        else {
          /* too much of it. It begins to look for itself */
          for (const [lw, c] of [
            [w, 'rgba(236,214,150,.55)'],
            [w * 0.4, 'rgba(255,250,226,.35)'],
          ] as [number, string][]) {
            g.lineCap = 'butt';
            g.beginPath();
            g.moveTo(a, b);
            g.bezierCurveTo(a - 30, b + sag * 1.6, x + 50, y + sag * 1.9, x, y);
            g.lineWidth = lw;
            g.strokeStyle = c;
            g.stroke();
          }
        }
      } else if (st === 'bite') {
        const k = this.k < 0.2 ? 0 : 1,
          [a, b] = this.lip;
        if (!k) tape(g, (a + x) / 2, (b + y) / 2, Math.hypot(x - a, y - b), w, Math.atan2(y - b, x - a), 4, { a: 0.6 });
        else tape(g, x - Math.cos(0.5) * this.len * 0.45, y - Math.sin(0.5) * this.len * 0.45, this.len, w, 0.5, Math.round(this.len), { a: 0.6 });
      } else if (st === 'ball') this.crumple(g, x - 4, y + 4, clamp(this.len / pw / 0.6, 0.3, 1), this.k * 9);
      pose(x, y, rot, hs, () => pinchHand(g, 'front', { s: skin, sleeve: S, open: rub ? 0.15 : 0, len: LONG }));
    }
    if (this.lump) this.crumple(g, this.lump.x, this.lump.y, this.lump.s, this.lump.a);
    g.restore();
    const v = g.createRadialGradient(W / 2, H * 0.46, Math.min(W, H) * 0.42, W / 2, H * 0.46, Math.max(W, H) * 0.72);
    v.addColorStop(0, 'rgba(8,6,10,0)');
    v.addColorStop(1, 'rgba(8,6,10,.5)');
    g.fillStyle = v;
    g.fillRect(0, 0, W, H);
  }
  /** light and shade on a sheet that will not keep still */
  private ripple(g: G) {
    const w = this.pw,
      h = w / ASPECT,
      k = this.lift * 0.6 + this.gust * 0.5,
      t = this.t * (2 + this.gust * 5);
    g.save();
    g.beginPath();
    g.rect(-w / 2, -h / 2, w, h);
    g.clip();
    const q = g.createLinearGradient(0, -h / 2, w * 0.24, h / 2);
    for (let i = 0; i <= 8; i++) {
      const u = i / 8,
        v = Math.sin(u * 7 - t) * u * k;
      q.addColorStop(u, v > 0 ? `rgba(255,255,250,${0.3 * v})` : `rgba(40,30,18,${-0.3 * v})`);
    }
    g.fillStyle = q;
    g.fillRect(-w / 2, -h / 2, w, h);
    g.restore();
  }
  /** a roll of clear tape on a ring of cardboard, gone yellow at the edge */
  private reel(g: G) {
    g.save();
    g.rotate(-0.1);
    g.shadowColor = 'rgba(0,0,0,.45)';
    g.shadowBlur = 12;
    g.shadowOffsetY = 7;
    dot(g, 6, 5, 62, '#a8803a');
    g.shadowColor = 'transparent';
    dot(g, 0, 0, 62, '#dcbf7a');
    g.lineWidth = 3.4;
    g.strokeStyle = '#4a3212';
    g.stroke();
    for (let i = 0; i < 6; i++) {
      g.beginPath();
      g.arc(0, 0, 58 - i * 4, 0, TAU);
      g.lineWidth = 1.2;
      g.strokeStyle = i % 2 ? 'rgba(120,84,30,.4)' : 'rgba(255,248,220,.5)';
      g.stroke();
    }
    dot(g, 0, 0, 36, '#b08a5a');
    g.lineWidth = 3;
    g.strokeStyle = '#4a3212';
    g.stroke();
    dot(g, 0, 0, 28, '#2b2018');
    g.stroke();
    const a = -this.spun;
    for (let i = 0; i < 3; i++) {
      const c = a + (i / 3) * TAU;
      line(g, [[Math.cos(c) * 29, Math.sin(c) * 29], [Math.cos(c) * 35, Math.sin(c) * 35]], 3, '#6d4f2c', false); // prettier-ignore
    }
    g.beginPath();
    g.arc(0, 0, 49, -2.5, -1.4);
    g.lineWidth = 7;
    g.strokeStyle = 'rgba(255,255,240,.5)';
    g.stroke();
    g.restore();
  }
  private crumple(g: G, x: number, y: number, k: number, a: number) {
    const r = rng(9),
      p: P2[] = [];
    for (let i = 0; i < 9; i++) {
      const c = (i / 9) * TAU + a * 0.2,
        d = 21 * k * r.r(0.7, 1.25);
      p.push([x + Math.cos(c) * d, y + Math.sin(c) * d]);
    }
    blob(g, p);
    g.fillStyle = 'rgba(226,202,136,.85)';
    g.fill();
    g.lineWidth = 1.6;
    g.strokeStyle = 'rgba(110,80,30,.7)';
    g.stroke();
    for (let i = 0; i < 5; i++) line(g, [p[i], [x + r.r(-6, 6) * k, y + r.r(-6, 6) * k], p[(i + 4) % 9]], 1.4, i % 2 ? 'rgba(255,255,240,.8)' : 'rgba(120,86,34,.5)', false); // prettier-ignore
  }
  /** what a fingertip leaves on glass, and the fingertip */
  private wanted(g: G) {
    if (!this.ask) return;
    const [ax, ay] = this.ask,
      w = this.pw * 0.53,
      h = w / ASPECT,
      c: P2[] = [
        [ax + w, ay - h],
        [ax - w, ay - h * 1.02],
        [ax - w * 1.02, ay + h],
        [ax + w * 1.01, ay + h * 0.99],
      ],
      along = (k: number): P2 => {
        const p = clamp(k, 0, 0.9999) * 4,
          i = Math.floor(p),
          f = p - i,
          e = f * f * (3 - 2 * f);
        return [lerp(c[i][0], c[(i + 1) % 4][0], e) + 3 * Math.sin(p * 9), lerp(c[i][1], c[(i + 1) % 4][1], e) + 3 * Math.sin(p * 7 + 1)];
      },
      n = Math.floor(this.drawn * 60);
    if (n > 1) {
      const p = Array.from({ length: n + 1 }, (_, i) => along(i / 60));
      line(g, p, 13, 'rgba(236,240,232,.3)');
      line(g, p, 5, 'rgba(255,255,250,.34)');
    }
    const gone = this.st === 'air' || this.st === 'slap' ? 0 : smooth(0, -0.7, this.leaves),
      come = smooth(0.35, 0.8, this.knock) * (1 - gone);
    this.tapT += E.dt;
    if (come <= 0.01) return;
    const s = this.shop.skin,
      { P } = this,
      { up } = this.r,
      k = this.hs * 1.15,
      hit = Math.exp(-this.tapT * 16),
      /* she leans in from the side, over her own goods: a shoulder that stays where it is, and an elbow that finds its place */
      S0: P2 = up ? [P.w + 160, P.h * 0.82] : [P.x + P.w + 150, P.y + P.h * 0.7],
      [x0, y0] = this.drawn >= 1 && this.st !== 'air' && !this.asked ? [ax, ay] : along(this.drawn),
      x = lerp(S0[0] + 120, x0, come),
      y = lerp(S0[1] - 40, y0, come) + (this.drawn >= 1 ? 6 : 0) - hit * 3,
      dx = S0[0] - x,
      dy = S0[1] - y,
      D = Math.max(1, Math.hypot(dx, dy)),
      far = Math.max(1, D / (1500 * k)),
      fore = 1000 * k * far,
      over = 560 * k * far,
      turn = Math.atan2(dy, dx) + Math.acos(clamp((fore * fore + D * D - over * over) / (2 * fore * D), -1, 1)) - 1.044;
    g.save();
    g.translate(x, y);
    g.rotate(turn);
    g.scale(k, k);
    /* the hand is a little away from the glass, and in the shade; only the fingertip touches */
    const c0 = Math.cos(turn) / k,
      s0 = Math.sin(turn) / k;
    bentSleeve(g, [196, 330], [320, 262], [503 * far, 865 * far], [dx * c0 + dy * s0, dy * c0 - dx * s0], 104, this.shop.sleeve);
    for (const [a, b, d] of [
      [120, 196, 0],
      [164, 176, 1],
      [204, 158, 2],
    ])
      finger(g, [[230 + d * 12, 290 - d * 14], [a + 26, b + 10], [a - 6, b - 26 + d * 4], [a + 22, b - 40]], [34, 30, 27, 23], s, { side: 1, w: 3.4 }); // prettier-ignore
    finger(g, [[214, 300], [120, 170], [58, 84], [6, 8]], [42, 34, 29, 23], s, { side: 1, w: 3.6, crease: [0.46, 0.74] }); // prettier-ignore
    g.globalAlpha = 0.5 + 0.5 * hit;
    oval(g, 0, 0, 20 + hit * 3, 23 + hit * 3, s.hi, -0.6);
    g.globalAlpha = 0.5;
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      g.ellipse(0, 2, 5 + i * 5, 6 + i * 6, -0.6, 3.4, 6.1);
      g.lineWidth = 1.8;
      g.strokeStyle = s.sh;
      g.stroke();
    }
    g.restore();
    if (hit > 0.05) {
      g.globalAlpha = hit;
      for (let i = 0; i < 5; i++) {
        const a = -PI * 0.95 + i * 0.42;
        line(g, [[x + Math.cos(a) * 34, y + Math.sin(a) * 34], [x + Math.cos(a) * 52, y + Math.sin(a) * 52]], 4, '#fff6df', false); // prettier-ignore
      }
      g.globalAlpha = 1;
    }
  }
}
