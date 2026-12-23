// Number 9, `thirty-yards`: the knot that holds a person. The way they teach it on the ice up here: a hole in the ice, up comes a fish,
// round the shanty, back down the hole, and pull. You lead the end of the rope with your own hand; pull too early and it all falls apart.
import { A } from '../../core/audio';
import { E } from '../../core/engine';
import { clamp, damp, lerp, noise2, rng, smooth, PI, TAU } from '../../core/util';
import {
  bake,
  Bench,
  rustle,
  buzz,
  cue,
  curve,
  grad,
  grain,
  HANDS,
  line,
  Pic,
  PM,
  put,
  ropeOver,
  rr,
  screwHead,
  sheet,
  snd,
  Spring,
  tape,
  through,
  tone,
  upright,
  type G,
  type HandLook,
  type P2,
  type P3,
  pinch,
} from './workbench';
export interface KnotOut {
  secs: number;
  /** how often it fell apart because he pulled too early */
  spills: number;
  /** 0..1: how straight the end went where it should */
  neat: number;
}
export interface KnotOpts {
  /** whose hands */
  who?: string | HandLook;
  /** what is written under the five drawings */
  words?: [string, string, string, string, string];
  /** pulls it takes to make it tight */
  pulls?: number;
  /** when it is tight, whoever is at the other end pulls back once. Default true */
  answer?: boolean;
  /** what the coat behind it is made of */
  coat?: string;
  /** a step is done: 0 the hole, 1 through the ring, 2 up, 3 round, 4 down */
  onStep?: (i: number) => void;
  onSpill?: (n: number) => void;
  onPull?: (i: number) => void;
  /** it holds; the pull from the other end comes now */
  onTight?: () => void;
}
const WIDE = { W: 1040, H: 640, k: [640, 246], f: 1.18, card: [40, 34, 232, 572], from: [1060, 780], s: 22 },
  TALL = { W: 480, H: 760, k: [250, 392], f: 1.02, card: [10, 14, 460, 142], from: [560, 960], s: 20 };
/** the first point of the standing rope that belongs to the hole */
const HOLE = 3;
/* the knot, in its own units, the middle of the hole at 0, 0: [x, y, z of the piece after it, x and y when it is tight] */
const LINE: number[][] = [
    [0, -360, 0, 0, -360],
    [0, -240, 0, 0, -240],
    [0, -150, 0, 0, -140],
    [-10, -96, 0, -3, -66],
    [-40, -46, 0, -20, -28],
    [-49, 6, 0, -25, 2],
    [-24, 48, 0, -9, 25],
    [22, 48, 0, 14, 23],
    [50, 10, 0, 27, 2],
    [44, -36, 1, 21, -21],
    [8, -72, 1, 0, -36],
    [-46, -86, 1, -23, -38],
    [-94, -56, 0, -36, -14],
    [-114, 12, 0, -46, 40],
  ],
  LEG: number[][] = [
    [-112, 84, 0, -52, 104],
    [-78, 146, 0, -44, 158],
    [-40, 186, 3, -30, 192],
  ],
  END: number[][] = [
    [0, 208, -2, 0, 208],
    [44, 212, -2, 42, 210],
    [88, 184, 0, 60, 178],
    [112, 128, 0, 56, 124],
    [92, 80, -1, 36, 74],
    [48, 40, -1, 18, 34],
    [18, 2, 2, 11, 2],
    [15, -52, 2, 13, -30],
    [34, -108, 2, 19, -58],
    [28, -158, -1, 14, -80],
    [-4, -174, -1, 0, -87],
    [-38, -152, 2, -16, -76],
    [-40, -104, 2, -17, -54],
    [-24, -58, 2, -12, -32],
    [-14, -12, -1, -8, 0],
    [-10, 40, -1, -6, 34],
    [-12, 96, 0, -12, 74],
    [-6, 150, 0, -18, 126],
  ],
  /* where the hanging end has to go before it is in the ring */
  START: P2[] = [
    [-52, 296],
    [-58, 250],
    [-36, 214],
  ],
  /* the pinched spot that makes the hole goes where the rope will lie */
  TWIST: P2[] = LINE.slice(HOLE).map((q) => [q[0], q[1]] as P2),
  /* the guide point at which a step is done */
  STEPS = [0, START.length + 2.5, START.length + 7.6, START.length + 11.2, START.length + 16.4];
type Phase = 'hole' | 'lead' | 'pull' | 'tight' | 'spill';
export class Knot extends Bench<KnotOut> {
  cls = 'dimmed';
  L = upright() ? TALL : WIDE;
  phase: Phase = 'hole';
  /** how far along the guide the end is, in points */
  prog = 0;
  /** how far the hole is made, 0..1 */
  loop_ = 0;
  spills = 0;
  private pt = 0;
  private step_ = 0;
  private tip: P2 = [0, 0];
  private grab = false;
  private off: P2 = [0, 0];
  private got = 0;
  private tight = new Spring(0, 190, 13);
  private pulls = 0;
  private sum = 0;
  private cnt = 0;
  private idle = 0;
  private rub = 0;
  private jolt = 0;
  private sway = 0;
  private from: P2;
  private pic!: Pic;
  private cardPic!: Pic;
  private ring!: Pic;
  private h: HandLook;
  private guide: P2[];
  constructor(public o: KnotOpts = {}) {
    super([WIDE.W, WIDE.H], [TALL.W, TALL.H]);
    this.long = true;
    const w = o.who ?? 'ada';
    this.h = typeof w === 'string' ? HANDS[w] || HANDS.ada : w;
    this.guide = [...START, ...END.map((q) => [q[0], q[1]] as P2)];
    this.from = [...this.L.from] as P2;
    this.warp = 4;
  }
  begin() {
    this.paint();
    this.tip = this.pos(this.guide, 0);
  }
  protected laid() {
    this.L = this.tall ? TALL : WIDE;
    this.from = [...this.L.from] as P2;
    this.grab = false;
    this.tip = this.pos(this.guide, this.prog);
    this.paint();
  }
  private set(p: Phase) {
    this.phase = p;
    this.pt = 0;
    this.idle = 0;
  }
  /** knot units to the picture */
  private P(q: number[]): P2 {
    const L = this.L;
    return [L.k[0] + q[0] * L.f, L.k[1] + q[1] * L.f];
  }
  private pos(l: P2[], k: number): P2 {
    const i = clamp(Math.floor(k), 0, l.length - 2),
      f = clamp(k - i),
      a = l[i],
      b = l[i + 1],
      p = l[i - 1] || a,
      n = l[i + 2] || b,
      h = (q: 0 | 1) =>
        0.5 * (2 * a[q] + (b[q] - p[q]) * f + (2 * p[q] - 5 * a[q] + 4 * b[q] - n[q]) * f * f + (3 * a[q] - p[q] - 3 * b[q] + n[q]) * f * f * f);
    return this.P([h(0), h(1)]);
  }
  private along(l: P2[], k: number): P2 {
    const a = this.pos(l, Math.max(0, k - 0.12)),
      b = this.pos(l, Math.min(l.length - 1.001, k + 0.12)),
      d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
  }
  /** take a point near the guide along with (x, y); gives back the new place on it and how far off he is */
  private follow(l: P2[], k: number, x: number, y: number): [number, number] {
    const n = l.length - 1;
    let best = k,
      bd = 1e9;
    for (let q = -14; q <= 14; q++) {
      const c = clamp(k + q * 0.06, 0, n),
        p = this.pos(l, c),
        d = Math.hypot(p[0] - x, p[1] - y) + Math.abs(q) * 0.12;
      if (d < bd) ((bd = d), (best = c));
    }
    return [best, bd];
  }
  robot() {
    const l = this.phase === 'hole' ? TWIST : this.guide,
      k = this.phase === 'hole' ? this.loop_ * (TWIST.length - 1) : this.prog;
    if (this.phase === 'hole' || this.phase === 'lead') {
      const d = this.along(l, k);
      this.keys = true;
      this.ax = d[0];
      this.ay = -d[1];
    } else if (this.phase === 'pull' && this.pt > 0.5) this.tap = true;
  }
  play(dt: number) {
    const ph = this.phase,
      hole = ph === 'hole',
      l = hole ? TWIST : this.guide,
      n = l.length - 1;
    this.pt += dt;
    this.jolt = damp(this.jolt, 0, 7, dt);
    this.sway = damp(this.sway, 0, 3, dt);
    this.tight.to(this.pulls / (this.o.pulls ?? 3), dt);
    if (this.o.pulls === 0 && ph === 'pull') this.pulls = 0;
    if (hole || ph === 'lead') {
      let k = hole ? this.loop_ * n : this.prog;
      const k0 = k,
        here = hole ? this.pos(TWIST, k) : this.tip;
      if (this.ptr) {
        /* take it anywhere near: a thumb is wide */
        const near = Math.hypot(this.cx - here[0], this.cy - here[1]);
        if (near < this.u_(78)) {
          this.grab = true;
          this.off = [here[0] - this.cx, here[1] - this.cy];
          rustle(0.4, 1900);
        }
      }
      if (!this.hold && !this.keys) this.grab = false;
      if (!this.grab) this.latch = false;
      if (this.grab && !this.keys) {
        const x0 = here[0],
          y0 = here[1],
          x1 = this.cx + this.off[0],
          y1 = this.cy + this.off[1],
          m = clamp(Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 9), 1, 40);
        for (let i = 1; i <= m; i++) {
          const x = lerp(x0, x1, i / m),
            y = lerp(y0, y1, i / m),
            [q, d] = this.follow(l, k, x, y);
          if (d < 74) k = q;
          this.sum += Math.min(80, d);
          this.cnt++;
        }
        const p = this.pos(l, k),
          e = smooth(90, 20, Math.hypot(p[0] - x1, p[1] - y1));
        this.tip = [lerp(x1, p[0], 0.25 + 0.5 * e), lerp(y1, p[1], 0.25 + 0.5 * e)];
        /* it is on a rope, after all */
        const far = Math.hypot(this.tip[0] - p[0], this.tip[1] - p[1]);
        if (far > 120) this.tip = [lerp(p[0], this.tip[0], 120 / far), lerp(p[1], this.tip[1], 120 / far)];
      } else {
        const v = Math.hypot(this.ax, this.ay);
        if (v > 0.25) {
          const d = this.along(l, k),
            q = (this.ax * d[0] - this.ay * d[1]) / Math.max(1, v);
          this.grab = this.keys = true;
          if (Math.abs(q) > 0.25) k = clamp(k + (q > 0 ? Math.max(0.5, q) : q) * dt * (hole ? 5.2 : 4.6) * Math.min(1, v), 0, n);
        } else if (this.keys) this.grab = false;
        const p = this.pos(l, k),
          g = this.grab ? 16 : 9;
        this.tip = [damp(this.tip[0], p[0], g, dt), damp(this.tip[1], p[1] + (this.grab ? 0 : 7), g, dt)];
      }
      if (hole) {
        if (!this.grab && k < n * 0.86) k = damp(k, 0, 5, dt);
        this.loop_ = k / n;
        if (this.loop_ > 0.93) {
          this.loop_ = 1;
          this.grab = this.keys && this.grab;
          /* and now the end, from down there */
          this.tip = this.P([-50, 470]);
          this.set('lead');
          this.step_ = 1;
          this.done(0);
        }
      } else {
        this.prog = k;
        for (let i = this.step_; i < STEPS.length; i++)
          if (k > STEPS[i]) {
            this.step_ = i + 1;
            this.done(i);
          }
        if ((this.other || (this.tap && this.keys && !this.woke)) && k > START.length + 2) return this.spill();
        if (k > STEPS[4] + 0.2) {
          this.prog = n;
          this.set('pull');
        }
      }
      /* the sound of rope on rope */
      const mv = Math.abs(k - k0);
      this.idle = mv > 0.002 ? 0 : this.idle + dt;
      this.rub += mv;
      if (this.rub > 0.42) {
        this.rub = 0;
        const f = 900 + 500 * this.rnd();
        snd((d, t) => A.nz(d, t, 0.13, 0.13, { k: 'pink', f, to: f * 0.7, q: 1.2, a: 0.03 }));
      }
    } else this.grab = false;
    if (ph === 'pull') {
      this.prog = damp(this.prog, this.guide.length - 1, 8, dt);
      if (this.tap && this.pt > 0.25) {
        this.pulls++;
        this.set('pull');
        this.jolt = 1;
        E.shake = Math.max(E.shake, 0.2);
        buzz(50, 0.6);
        const i = this.pulls,
          last = i >= (this.o.pulls ?? 3);
        snd(
          (d, t) => {
            A.osc(d, t, 150 + 40 * i, 0.22, 0.3, { w: 'sawtooth', to: 90 + 30 * i });
            A.nz(d, t, 0.2, 0.34, { k: 'pink', f: 700 + 200 * i, q: 1.6, a: 0.02 });
            A.osc(d, t + 0.06, 78, 0.16, 0.6, { to: 44 });
          },
          { rev: 0.08 },
        );
        this.o.onPull?.(i);
        if (last) this.set('tight');
      }
    }
    if (ph === 'tight') {
      const w = this.o.answer === false ? 0.5 : 1.25;
      if (this.pt >= w && this.pt - dt < w) {
        this.o.onTight?.();
        if (this.o.answer !== false) {
          /* he has it, thirty yards away */
          this.jolt = 1.6;
          this.sway = 1;
          E.shake = Math.max(E.shake, 0.4);
          buzz(90, 1);
          snd(
            (d, t) => {
              A.osc(d, t, 92, 0.24, 0.9, { to: 44 });
              A.nz(d, t, 0.05, 0.4, { f: 900, q: 1.4 });
              A.osc(d, t + 0.02, 1500, 0.3, 0.05, { to: 1450 });
            },
            { rev: 0.2 },
          );
        }
      }
      if (this.pt > w + 1.1) this.win({ secs: this.t, spills: this.spills, neat: clamp(1.15 - this.sum / Math.max(1, this.cnt) / 42) }, 0.4);
    }
    if (ph === 'spill') {
      this.prog = Math.max(0, this.prog - dt * 26);
      this.tip = this.pos(this.guide, this.prog);
      if (this.prog <= 0) this.loop_ = Math.max(0, this.loop_ - dt * 3.4);
      if (this.loop_ <= 0 && this.pt > 0.9) {
        this.step_ = 0;
        this.set('hole');
      }
    }
    this.got = damp(this.got, this.grab || ph === 'pull' ? 1 : 0.55, 9, dt);
    const [w0, h0] = [this.L.W, this.L.H],
      over = ph === 'lead' && this.prog > STEPS[3] - 0.5 ? 1 : ph === 'lead' && this.prog > STEPS[2] - 1 ? 0.6 : 0;
    this.from[0] = damp(this.from[0], lerp(this.L.from[0], w0 * 1.08, over), 3, dt);
    this.from[1] = damp(this.from[1], lerp(this.L.from[1], h0 * 0.1, over), 3, dt);
  }
  private u_(n: number) {
    return Math.max(n, this.u2(46));
  }
  private u2(n: number) {
    return this.fs(1) * (n / 13.2);
  }
  private done(i: number) {
    snd((d, t) => {
      A.nz(d, t, 0.05, 0.3, { k: 'pink', f: 520, q: 1 });
      A.osc(d, t, 220 + i * 30, 0.06, 0.12, { w: 'triangle', to: 160 });
    });
    buzz(18, 0.3);
    this.o.onStep?.(i);
  }
  /** pulled before it was finished */
  private spill() {
    this.spills++;
    this.set('spill');
    this.jolt = 1;
    snd((d, t) => {
      A.nz(d, t, 0.8, 0.4, { k: 'pink', f: 1400, to: 380, q: 0.9, a: 0.03 });
      for (let i = 0; i < 7; i++) A.osc(d, t + i * 0.09, 210 - i * 14, 0.04, 0.12, { w: 'triangle', to: 120 });
      A.nz(d, t + 0.75, 0.08, 0.3, { k: 'brown', f: 260, q: 0.8 });
    });
    this.o.onSpill?.(this.spills);
  }

  // ---------- the picture
  private paint() {
    const L = this.L,
      { W, H } = L,
      coat = this.o.coat ?? '#4f4230',
      [kx, ky] = L.k,
      ry = ky + 208 * L.f;
    this.pic = bake(W, H, (g) => {
      const r = rng(5);
      g.fillStyle = grad(g, 0, 0, W, 0, [0, tone(coat, -0.62)], [0.3, tone(coat, -0.1)], [0.62, tone(coat, 0.1)], [1, tone(coat, -0.5)]);
      g.fillRect(0, 0, W, H);
      /* weave */
      for (let i = 0; i < 5200; i++) {
        const x = r() * W,
          y = r() * H;
        g.fillStyle = r() < 0.5 ? `rgba(255,236,200,${0.05 * r()})` : `rgba(10,6,2,${0.12 * r()})`;
        g.fillRect(x, y, r() < 0.5 ? 5 : 1, r() < 0.5 ? 1 : 5);
      }
      /* folds that run to the belt */
      for (let i = 0; i < 12; i++) {
        const x = kx + (r() - 0.5) * W * 1.1,
          s = (x - kx) * 0.16;
        g.strokeStyle = `rgba(12,8,4,${0.16 + 0.2 * r()})`;
        g.lineWidth = 5 + r() * 12;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(x + s * 2, ry - 260 * L.f + r() * 120);
        g.quadraticCurveTo(x + s + (r() - 0.5) * 40, ry - 130 * L.f, x, ry - 56 * L.f);
        g.stroke();
        g.strokeStyle = 'rgba(255,230,190,.06)';
        g.lineWidth = 6;
        g.stroke();
      }
      /* zip */
      g.fillStyle = 'rgba(12,8,4,.5)';
      g.fillRect(kx + 150 * L.f, 0, 26, H);
      for (let y = 0; y < H; y += 9) {
        g.fillStyle = '#a89a72';
        g.fillRect(kx + 150 * L.f + (((y / 9) | 0) % 2 ? 6 : 12), y, 9, 5);
      }
      /* belt */
      const by = ry - 66 * L.f,
        bh = 82 * L.f;
      g.save();
      g.shadowColor = 'rgba(0,0,0,.7)';
      g.shadowBlur = 20;
      g.shadowOffsetY = 8;
      g.fillStyle = '#33251a';
      g.fillRect(-20, by, W + 40, bh);
      g.restore();
      g.fillStyle = grad(g, 0, by, 0, by + bh, [0, '#6b4d33'], [0.2, '#4b3423'], [0.85, '#2f2016'], [1, '#1d130c']);
      g.fillRect(0, by, W, bh);
      g.save();
      g.beginPath();
      g.rect(0, by, W, bh);
      g.clip();
      grain(g, 0, by, W, bh, 1500, 0.12, 2);
      for (let i = 0; i < 40; i++) {
        g.strokeStyle = `rgba(10,6,2,${0.3 * r()})`;
        g.lineWidth = 1;
        const x = r() * W,
          y = by + r() * bh;
        line(g, [x, y], [x + 8 + r() * 20, y + (r() - 0.5) * 6]);
        g.stroke();
      }
      g.restore();
      g.strokeStyle = 'rgba(226,190,130,.75)';
      g.lineWidth = 2;
      g.setLineDash([9, 7]);
      for (const q of [9, bh - 9]) {
        line(g, [0, by + q], [W, by + q]);
        g.stroke();
      }
      g.setLineDash([]);
      /* the tab that carries the ring */
      g.save();
      g.shadowColor = 'rgba(0,0,0,.6)';
      g.shadowBlur = 10;
      g.shadowOffsetY = 5;
      rr(g, kx - 33 * L.f, by - 12, 66 * L.f, 60 * L.f, 9);
      g.fillStyle = '#5b402a';
      g.fill();
      g.restore();
      g.strokeStyle = '#1a100a';
      g.lineWidth = 2.6;
      g.stroke();
      for (const [x, y] of [
        [-20, 6],
        [20, 6],
        [-20, 32],
        [20, 32],
      ])
        screwHead(g, kx + x * L.f, by + y * L.f - 4, 5.5, '#b08a4a');
      /* light from the truck, and the lake on the other side */
      g.fillStyle = grad(g, W, 0, W * 0.3, H * 0.6, [0, 'rgba(255,180,84,.36)'], [1, 'rgba(255,180,84,0)']);
      g.fillRect(0, 0, W, H);
      g.fillStyle = grad(g, 0, H, W * 0.5, H * 0.3, [0, 'rgba(8,34,44,.75)'], [1, 'rgba(8,34,44,0)']);
      g.fillRect(0, 0, W, H);
    });
    const R = 46 * L.f;
    this.ring = bake(R * 2 + 26, R * 2 + 26, (g) => {
      g.translate(R + 13, R + 13);
      g.lineWidth = 17 * L.f;
      g.strokeStyle = '#15130f';
      g.beginPath();
      g.arc(0, 0, R, 0, TAU);
      g.stroke();
      g.lineWidth = 12.5 * L.f;
      g.strokeStyle = grad(g, -R, -R, R, R, [0, '#f4f5ee'], [0.35, '#a1a69e'], [0.6, '#6a6f69'], [1, '#c9cdc4']);
      g.stroke();
      g.lineWidth = 2.4;
      g.strokeStyle = 'rgba(255,255,255,.75)';
      g.beginPath();
      g.arc(0, 0, R + 2, PI * 1.05, PI * 1.5);
      g.stroke();
    });
    const [, , cw, ch] = L.card,
      tall = this.tall;
    this.cardPic = bake(cw + 40, ch + 40, (g) => {
      g.translate(20, 20);
      sheet(g, 0, 0, cw, ch, { c: '#ece0c0', ruled: tall ? 0 : 27, torn: true, seed: 12 });
      if (!tall) {
        g.strokeStyle = 'rgba(200,80,60,.4)';
        g.lineWidth = 1.4;
        line(g, [30, 4], [30, ch - 4]);
        g.stroke();
      }
      const words = this.o.words ?? ['a hole in the ice', 'up comes a fish', 'round the shanty', 'back down', 'pull'];
      words.forEach((w, i) => {
        const [x, y] = this.cell(i);
        g.save();
        g.translate(x, y);
        g.scale(tall ? 0.68 : 1, tall ? 0.68 : 1);
        icon(g, i);
        g.restore();
        const s = this.fs(tall ? 15.5 : 17.5);
        g.fillStyle = '#2a2018';
        g.font = `400 ${s}px ${PM}`;
        g.textAlign = 'center';
        if (tall) {
          const q = w.split(' '),
            m = Math.ceil(q.length / 2);
          (q.length > 1 ? [q.slice(0, m).join(' '), q.slice(m).join(' ')] : [w]).forEach((v, k) => g.fillText(v, x, y + 44 + k * s * 1.02, 90));
        } else g.fillText(w, x, y + 56, cw - 20);
      });
      tape(g, cw * 0.5, 2, 90, 26, 0.03, '', { seed: 6 });
    });
  }
  private cell(i: number): P2 {
    const [, , w, h] = this.L.card;
    return this.tall ? [w * (0.1 + 0.2 * i), 56] : [w / 2 + 6, h * (0.1 + 0.193 * i)];
  }
  private path(): P3[] {
    const f = this.L.f,
      [kx, ky] = this.L.k,
      ti = clamp(this.tight.x, 0, 1.12),
      n = this.guide.length - 1,
      k = this.prog,
      j = this.jolt,
      wob = (i: number) => 2.2 * Math.sin(this.t * 1.7 + i * 0.6) * (1 - clamp(ti)) + j * 7 * Math.sin(this.t * 60 + i * 1.3) * (i / 14),
      o: P3[] = [],
      add = (x: number, y: number, z: number) => o.push([kx + x * f, ky + y * f, z]);
    /* the hanging rope, and as much of the hole as is made */
    const at = HOLE + this.loop_ * (LINE.length - 1 - HOLE),
      whole = this.loop_ >= 1;
    LINE.forEach((q, i) => {
      if (!whole && i > at) return;
      const a = i / (LINE.length - 1);
      add(lerp(q[0], q[3], ti) + wob(i) * (i > 1 ? 1 : 0.4), lerp(q[1], q[4], ti) - j * 16 * (1 - a), q[2]);
    });
    if (!whole) {
      /* from the fingers it hangs straight down */
      const p = this.pos(TWIST, this.loop_ * (TWIST.length - 1)),
        x = (p[0] - kx) / f,
        y = (p[1] - ky) / f,
        last = o[o.length - 1];
      last[2] = Math.max(last[2], this.loop_ > 0.55 ? 1 : 0);
      add(x, y, 2);
      add(lerp(x, -30, 0.08) + wob(9), y + 60, 2);
      add(lerp(x, -40, 0.3) + wob(11), y + 170, 2);
      add(lerp(x, -50, 0.5), y + 300, 2);
      add(lerp(x, -56, 0.6), 520, 2);
      return o;
    }
    /* and down to the ring, with less and less rope in the bag */
    const s = clamp(k / n),
      bag = Math.pow(1 - s, 1.3),
      ring = START.length;
    if (ti < 0.02 && s < 0.999) {
      add(lerp(-114, -124, bag), lerp(84, 96, bag), 0);
      add(lerp(-78, -152, bag), lerp(146, 250, bag), 0);
      add(lerp(-60, -118, bag), lerp(168, 390, bag), 0);
      if (bag > 0.1) add(lerp(-56, -72, bag), lerp(176, 372, bag), 0);
      if (k >= ring - 0.6) add(-40, 186, 3);
    } else LEG.forEach((q) => add(lerp(q[0], q[3], ti), lerp(q[1], q[4], ti), q[2]));
    /* the end */
    const t: P2 = [(this.tip[0] - kx) / f, (this.tip[1] - ky) / f];
    if (k < ring) {
      add(t[0], t[1], 0);
      return o;
    }
    const e = k - ring;
    for (let i = 0; i < END.length; i++) {
      const q = END[i];
      if (i > e) break;
      add(lerp(q[0], q[3], ti) + wob(i) * 0.5, lerp(q[1], q[4], ti) + wob(i + 3) * 0.4, q[2]);
    }
    if (this.phase === 'lead' || this.phase === 'spill') {
      const last = o[o.length - 1];
      if (Math.hypot(last[0] - this.tip[0], last[1] - this.tip[1]) > 6) add(t[0], t[1], 0);
    }
    return o;
  }
  draw(g: G) {
    const L = this.L,
      { W, H, f } = L,
      [kx, ky] = L.k,
      ph = this.phase,
      w = 24 * f;
    g.save();
    if (this.sway > 0.02) g.translate(0, -9 * this.sway * Math.sin(this.pt * 18) * this.sway);
    put(g, this.pic, 0, 0);
    /* the rope */
    const p = curve(this.path(), 7),
      R = this.ring.w / 2;
    ropeOver(g, p, w, { c: '#c0a068', shadow: true }, [[1.5, () => put(g, this.ring, kx - R, ky + 208 * f - R + 5)]]);
    /* red tape on the end */
    const n = p.length,
      a = p[n - 1],
      b = p[Math.max(0, n - 4)],
      an = Math.atan2(a[1] - b[1], a[0] - b[0]);
    g.save();
    g.translate(a[0], a[1]);
    g.rotate(an);
    if (ph === 'hole') g.globalAlpha = 0;
    rr(g, -20 * f, -w * 0.56, 27 * f, w * 1.12, 5);
    g.fillStyle = grad(g, 0, -w * 0.5, 0, w * 0.5, [0, '#ea6c4a'], [0.5, '#c8402c'], [1, '#7c2114']);
    g.fill();
    g.strokeStyle = '#2f0c06';
    g.lineWidth = 2.6;
    g.stroke();
    g.restore();
    this.hint(g);
    /* the hand */
    const here = ph === 'hole' ? this.pos(TWIST, this.loop_ * (TWIST.length - 1)) : ph === 'lead' ? this.tip : null,
      touch = E.input.dev === 'touch' && !this.bot;
    if (here && !touch) {
      const o = (1 - this.got) * 70,
        d = Math.atan2(this.from[1] - here[1], this.from[0] - here[0]);
      pinch(g, here[0] + Math.cos(d) * o, here[1] + Math.sin(d) * o, 0, w * 0.5 + 2 + (1 - this.got) * 12, this.h, this.from);
    } else if (here && !this.grab) {
      g.strokeStyle = `rgba(255,236,200,${0.5 + 0.4 * Math.sin(this.t * 4)})`;
      g.lineWidth = 4;
      g.beginPath();
      g.arc(here[0], here[1], 30 + 4 * Math.sin(this.t * 4), 0, TAU);
      g.stroke();
    }
    g.restore();
    /* soft edges */
    g.save();
    g.globalCompositeOperation = 'destination-out';
    for (const [xa, ya, xb, yb, x, y, ww, hh] of [
      [W, 0, W - 50, 0, W - 50, 0, 50, H],
      [0, H, 0, H - 24, 0, H - 24, W, 24],
      ...(this.tall
        ? []
        : [
            [290, 0, 430, 0, 0, 0, 430, H],
            [0, 0, 0, 24, 290, 0, W, 24],
          ]),
    ]) {
      g.fillStyle = grad(g, xa, ya, xb, yb, [0, 'rgba(0,0,0,1)'], [1, 'rgba(0,0,0,0)']);
      g.fillRect(x, y, ww, hh);
    }
    g.restore();
    /* the page out of his notebook */
    const [cx, cy, cw] = L.card,
      cur = ph === 'hole' || ph === 'spill' ? 0 : ph === 'lead' ? clamp(this.step_, 1, 4) : 4;
    g.save();
    g.translate(cx, cy);
    if (!this.tall) g.rotate(-0.018);
    put(g, this.cardPic, -20, -20);
    /* the ring comes after the hole and has no drawing of its own: it is in front of you */
    const show = ph === 'pull' || ph === 'tight' ? 4 : cur <= 1 ? (ph === 'lead' && this.step_ > 1 ? 1 : cur === 1 ? -1 : 0) : cur - 1,
      [ix, iy] = this.cell(Math.max(0, show));
    for (let i = 0; i < 5; i++) {
      const done = i < (ph === 'tight' ? 5 : show < 0 ? 1 : show);
      if (!done) continue;
      const [x, y] = this.cell(i);
      g.strokeStyle = 'rgba(47,107,114,.85)';
      g.lineWidth = 4.5;
      g.lineCap = g.lineJoin = 'round';
      const q = this.tall ? 26 : cw * 0.36,
        z = this.tall ? 0.8 : 1;
      line(g, [x + q - 12 * z, y - 18 * z], [x + q - 4 * z, y - 8 * z], [x + q + 12 * z, y - 32 * z]);
      g.stroke();
    }
    if (show >= 0 && ph !== 'tight') {
      g.strokeStyle = '#c8502f';
      g.lineWidth = 4;
      g.lineCap = 'round';
      g.beginPath();
      const rx = this.tall ? 45 : 101,
        ry = this.tall ? 53 : 59;
      for (let i = 0; i <= 40; i++) {
        const b = -2 + (i / 40) * (TAU + 0.35),
          z = 1 + 0.05 * noise2(i * 0.3, show * 3);
        g.lineTo(ix + Math.cos(b) * rx * z, iy + (this.tall ? 20 : 16) + Math.sin(b) * ry * z + i * 0.08);
      }
      g.stroke();
    }
    g.restore();
    const s = this.fs(L.s);
    if (ph === 'pull') cue(g, kx + (this.tall ? 96 : 190), ky - 130 * f, 'use', 'Pull', s, smooth(0.1, 0.4, this.pt));
  }
  /** a dotted line for the hand to follow, fainter the better it goes */
  private hint(g: G) {
    const ph = this.phase;
    if (ph !== 'hole' && ph !== 'lead') return;
    const l = ph === 'hole' ? TWIST : this.guide,
      k = ph === 'hole' ? this.loop_ * (l.length - 1) : this.prog,
      to = ph === 'hole' ? l.length - 1 : Math.min(l.length - 1, k + 4.2),
      a = lerp(0.72, 1, smooth(0.5, 1.6, this.idle)),
      run = (this.t * 1.1) % 0.42;
    for (let q = k + 0.3 + run; q < to; q += 0.42) {
      const p = this.pos(l, q),
        z = a * smooth(k, k + 0.8, q) * (1 - smooth(to - 1.2, to, q));
      g.fillStyle = `rgba(30,12,4,${0.7 * z})`;
      g.beginPath();
      g.arc(p[0], p[1], 8.4, 0, TAU);
      g.fill();
      g.fillStyle = `rgba(255,214,140,${z})`;
      g.beginPath();
      g.arc(p[0], p[1], 5.6, 0, TAU);
      g.fill();
    }
  }
}
/** the five drawings: ink, two minutes, a man who can draw a fish */
function icon(g: G, i: number) {
  const ink = '#2a2018',
    hole = (y = 20) => {
      g.fillStyle = 'rgba(47,107,114,.75)';
      g.beginPath();
      g.ellipse(0, y, 37, 12, 0, 0, TAU);
      g.fill();
      g.strokeStyle = ink;
      g.lineWidth = 3;
      g.stroke();
      g.lineWidth = 2;
      for (const [a, b, c, d] of [
        [-42, y - 6, -60, y - 12],
        [44, y - 3, 62, y - 9],
        [-30, y + 14, -46, y + 22],
        [32, y + 13, 50, y + 20],
      ]) {
        line(g, [a, b], [c, d]);
        g.stroke();
      }
    },
    fish = (x: number, y: number, a: number, s = 1) => {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.scale(s, s);
      through(
        g,
        [
          [24, 0],
          [8, -10],
          [-12, -6],
          [-20, 0],
          [-12, 6],
          [8, 10],
        ],
        true,
      );
      g.fillStyle = '#d9c48c';
      g.fill();
      g.strokeStyle = ink;
      g.lineWidth = 2.8;
      g.stroke();
      line(g, [-19, 0], [-33, -10], [-29, 1], [-33, 11], [-19, 0]);
      g.stroke();
      g.fillStyle = ink;
      g.beginPath();
      g.arc(14, -3, 2.2, 0, TAU);
      g.fill();
      g.restore();
    },
    shanty = (x: number, y: number) => {
      g.strokeStyle = ink;
      g.lineWidth = 3;
      g.fillStyle = '#e2cfa0';
      line(g, [x - 18, y + 22], [x - 18, y - 8], [x + 1, y - 24], [x + 19, y - 8], [x + 18, y + 22]);
      g.closePath();
      g.fill();
      g.stroke();
      line(g, [x - 23, y - 5], [x + 1, y - 25], [x + 24, y - 5]);
      g.stroke();
      line(g, [x + 11, y - 17], [x + 11, y - 32]);
      g.stroke();
      rr(g, x - 6, y + 4, 11, 18, 1);
      g.stroke();
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x + 11, y - 35);
      g.bezierCurveTo(x + 6, y - 42, x + 18, y - 44, x + 13, y - 51);
      g.stroke();
    },
    arrow = (p: P2[], w = 3.2) => {
      g.strokeStyle = '#c8502f';
      g.lineWidth = w;
      g.lineCap = g.lineJoin = 'round';
      through(g, p);
      g.stroke();
      const a = p[p.length - 1],
        b = p[p.length - 2],
        d = Math.atan2(a[1] - b[1], a[0] - b[0]);
      line(g, [a[0] - Math.cos(d - 0.6) * 11, a[1] - Math.sin(d - 0.6) * 11], a, [a[0] - Math.cos(d + 0.6) * 11, a[1] - Math.sin(d + 0.6) * 11]);
      g.stroke();
    };
  g.lineCap = g.lineJoin = 'round';
  if (i === 0) {
    hole(6);
    arrow([
      [-52, -14],
      [-20, -28],
      [24, -26],
      [50, -10],
    ]);
  }
  if (i === 1) {
    hole(24);
    fish(0, -4, -PI / 2, 1.02);
    g.fillStyle = 'rgba(47,107,114,.8)';
    g.beginPath();
    g.ellipse(0, 25, 13, 5, 0, 0, TAU);
    g.fill();
  }
  if (i === 2) {
    shanty(0, 6);
    fish(38, 22, PI + 0.1, 0.72);
    arrow([
      [30, -14],
      [22, -38],
      [-8, -42],
      [-36, -24],
      [-38, 8],
    ]);
  }
  if (i === 3) {
    hole(24);
    fish(0, 0, PI / 2, 1.02);
    g.fillStyle = 'rgba(47,107,114,.8)';
    g.beginPath();
    g.ellipse(0, 26, 15, 6, 0, 0, TAU);
    g.fill();
  }
  if (i === 4) {
    /* a line, a knot in it, and two arrows */
    g.strokeStyle = ink;
    g.lineWidth = 5;
    line(g, [-56, 6], [56, 6]);
    g.stroke();
    for (const [x, y, r] of [
      [-6, 3, 11],
      [7, 9, 11],
      [1, 5, 14],
    ]) {
      g.lineWidth = 4;
      g.beginPath();
      g.ellipse(x, y, r, r * 0.8, 0.4, 0, TAU);
      g.stroke();
    }
    arrow([
      [-26, -16],
      [-58, -16],
    ]);
    arrow([
      [26, -16],
      [58, -16],
    ]);
  }
}
