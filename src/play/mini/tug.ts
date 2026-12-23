// Number 9, second half: talking through a rope. One pull is stop, two is more rope, three is home, and four is a fish.
// Pull with your own hand, and whoever holds the other end does it; then they pull, and you feel how often, and give it back.
import { A } from '../../core/audio';
import { E } from '../../core/engine';
import { clamp, damp, lerp, smooth, PI, TAU } from '../../core/util';
import {
  bake,
  Bench,
  buzz,
  Cord,
  cue,
  curve,
  Drops,
  glowAt,
  grad,
  grip,
  HANDS,
  LAMP,
  line,
  Pic,
  PM,
  put,
  ropeAlong,
  rr,
  sheet,
  snd,
  Spring,
  through,
  upright,
  type G,
  type HandLook,
  type P2,
  type P3,
} from './workbench';
export interface TugRound {
  /** send this many pulls */
  send?: number;
  /** they pull this often; give the same back */
  feel?: number;
  /** send anything you like, or nothing */
  any?: boolean;
  /** when it begins: the moment for somebody to explain it */
  start?: () => void;
}
export interface TugOut {
  secs: number;
  /** everything he sent, in order */
  sent: number[];
  wrong: number;
  /** he tried four */
  fish: boolean;
}
export interface TugOpts {
  rounds?: TugRound[];
  who?: string | HandLook;
  /** 'below' is the bottom of the lake: slow, green, and quiet */
  place?: 'shore' | 'below';
  /** what is written beside 1, 2 and 3 */
  code?: [string, string, string];
  /** he has already found out about the fish */
  fish?: boolean;
  /** a message went out: how many pulls, and was it the one that was wanted */
  onSent?: (n: number, right: boolean) => void;
  /** theirs has arrived */
  onFeel?: (n: number) => void;
  onWrong?: (n: number, want: number) => void;
  onFish?: () => void;
  onRound?: (i: number) => void;
}
const WIDE = {
    W: 1180,
    H: 424,
    a: [262, 292],
    b: [452, 242],
    far: [1250, 18],
    page: 0.55,
    pw: 212,
    ph: 186,
    own: [330, 132],
    their: [1046, 74],
    s: 23,
    from: [120, 572],
    k: 1,
  },
  TALL = {
    W: 480,
    H: 520,
    a: [74, 400],
    b: [186, 352],
    far: [530, 24],
    page: 0.5,
    pw: 176,
    ph: 178,
    own: [70, 236],
    their: [318, 60],
    s: 20,
    from: [-60, 690],
    k: 0.84,
  };
type Phase = 'rest' | 'send' | 'do' | 'theirs' | 'echo' | 'any' | 'end';
export class Tug extends Bench<TugOut> {
  cls = 'low';
  L = upright() ? TALL : WIDE;
  phase: Phase = 'rest';
  i = -1;
  sent: number[] = [];
  wrong = 0;
  fish: boolean;
  private rounds: TugRound[];
  private pt = 0;
  private n = 0;
  private gap = 0;
  private want = 0;
  private does = 0;
  private cord!: Cord;
  private back = new Spring(0, 210, 17);
  private haul = new Spring(0, 40, 9);
  private slack = 30;
  private paid = 0;
  private flow = 0;
  private farK = 0;
  private marks: { x: number; y: number; a: number; t: number; me: boolean }[] = [];
  private due: { t: number; f: () => void }[] = [];
  private sway = new Spring(0, 34, 2.4);
  private scrib = 0;
  private idle = 0;
  private motes: { x: number; y: number; s: number; v: number }[] = [];
  private drops = new Drops();
  private pageP!: Pic;
  private h: HandLook;
  private pulled = 0;
  constructor(public o: TugOpts = {}) {
    super([WIDE.W, WIDE.H], [TALL.W, TALL.H]);
    const w = o.who ?? 'ada';
    this.h = typeof w === 'string' ? HANDS[w] || HANDS.ada : w;
    this.rounds = o.rounds ?? [{ send: 1 }, { send: 2 }, { send: 3 }, { feel: 1 }, { feel: 3 }, { any: true }];
    this.fish = !!o.fish;
    this.rig();
    this.warp = 4;
  }
  begin() {
    this.paint();
    this.next();
  }
  /** the rope from hand to hand, and what floats in the water */
  private rig() {
    const L = this.L;
    this.bleed(this.tall ? 58 : 57);
    this.cord = new Cord(22, L.b as P2, L.far as P2, 900);
    this.cord.air = this.below ? 0.965 : 0.99;
    this.cord.grav = this.below ? 900 : 2000;
    this.motes = [];
    for (let i = 0; i < 46; i++) this.motes.push({ x: this.rnd() * L.W, y: this.rnd() * L.H, s: 1 + this.rnd() * 2.6, v: 6 + this.rnd() * 14 });
  }
  protected laid() {
    this.L = this.tall ? TALL : WIDE;
    this.marks = [];
    this.rig();
    this.paint();
  }
  private get below() {
    return this.o.place === 'below';
  }
  private set(p: Phase) {
    this.phase = p;
    this.pt = 0;
    this.n = 0;
    this.gap = 0;
    this.idle = 0;
  }
  private after(t: number, f: () => void) {
    this.due.push({ t, f });
  }
  private next() {
    this.i++;
    const r = this.rounds[this.i];
    if (!r) {
      this.set('end');
      return;
    }
    this.o.onRound?.(this.i);
    r.start?.();
    this.want = r.send ?? r.feel ?? 0;
    if (r.feel) this.theirs(r.feel, 0.9);
    else this.set(r.any ? 'any' : 'send');
  }
  /** pulls from the other end */
  private theirs(n: number, wait: number, sloppy = false) {
    this.set('theirs');
    for (let i = 0; i < n; i++)
      this.after(wait + i * (sloppy ? 0.24 + 0.13 * (i % 2) : 0.56), () => {
        this.farK = 1;
        this.cord.kick(this.cord.n - 3, 500, -900);
        this.after(this.below ? 0.2 : 0.11, () => {
          this.haul.v += sloppy ? 380 : 620;
          this.sway.v += 7;
          this.thunk(sloppy ? 0.5 : 1);
          this.mark(false);
        });
      });
    if (!sloppy) this.after(wait + n * 0.56 + 0.25, () => (this.o.onFeel?.(n), this.set('echo')));
  }
  private mark(me: boolean) {
    const l = this.marks.filter((m) => m.me === me && m.t < 2.2),
      p = me ? this.L.own : this.L.their;
    this.marks.push({ x: p[0] + l.length * 34 * this.L.k, y: p[1], a: (this.rnd() - 0.5) * 0.24 + 0.1, t: 0, me });
  }
  private thunk(v: number) {
    buzz(70, 0.8 * v);
    E.shake = Math.max(E.shake, 0.18 * v);
    const w = this.below;
    snd(
      (d, t) => {
        A.osc(d, t, w ? 74 : 104, 0.2, 0.8 * v, { to: 44 });
        A.nz(d, t, 0.06, (w ? 0.2 : 0.42) * v, { f: w ? 420 : 860, q: 1.2 });
        A.osc(d, t + 0.01, w ? 160 : 230, 0.12, 0.1 * v, { w: 'sawtooth', to: 140 });
      },
      { rev: w ? 0.5 : 0.16 },
    );
  }
  /** one pull of your own */
  private pull() {
    this.n++;
    this.pulled++;
    this.gap = 0;
    this.back.v += 900;
    this.sway.v -= 5;
    const c = this.cord;
    for (let q = 1; q < 6; q++) c.kick(q, -420 * (1 - q / 7), 260 * (1 - q / 7));
    buzz(24, 0.4);
    this.mark(true);
    const w = this.below;
    snd(
      (d, t) => {
        A.nz(d, t, 0.11, 0.34, { k: 'pink', f: w ? 380 : 900, to: w ? 260 : 600, q: 1.1, a: 0.015 });
        A.osc(d, t + 0.03, w ? 90 : 128, 0.1, 0.4, { to: 60 });
      },
      { rev: w ? 0.4 : 0.08 },
    );
    for (let i = 0; i < 4; i++)
      this.drops.add(lerp(this.L.b[0], this.L.far[0], this.rnd() * 0.5), this.L.b[1] - 30, this.rnd.r(-60, 60), this.rnd.r(-120, 0));
  }
  robot() {
    const p = this.phase;
    if (p === 'send' || p === 'echo' || p === 'any') {
      const w = p === 'any' ? 4 : this.want;
      if (this.pt > 0.5 && this.n < w && (this.n === 0 || this.gap > 0.34)) this.tap = true;
    }
  }
  play(dt: number) {
    const L = this.L,
      p = this.phase;
    this.pt += dt;
    for (const d of this.due) d.t -= dt;
    const now = this.due.filter((d) => d.t <= 0);
    this.due = this.due.filter((d) => d.t > 0);
    for (const d of now) d.f();
    if (p === 'send' || p === 'echo' || p === 'any') {
      this.gap += dt;
      if (this.tap && (this.n === 0 || this.gap > 0.13)) {
        /* what is left of the last message goes, so that you can count this one */
        if (!this.n) this.marks = this.marks.filter((m) => !m.me);
        this.pull();
      }
      if (this.n && this.gap > 0.95) this.send(this.n);
      else if (!this.n) {
        this.idle += dt;
        if (p === 'any' && this.pt > 8) this.next();
      }
    }
    if (p === 'do') {
      const w = this.does;
      if (w === 3) this.haul.to(this.pt < 1.5 ? 120 * L.k : 0, dt * 0.4);
      this.flow = damp(this.flow, w === 2 ? (this.pt < 1.3 ? 240 : 0) : w === 3 ? (this.pt < 1.5 ? -170 : 0) : 0, 7, dt);
      this.slack = damp(this.slack, w === 2 ? 104 : w === 3 ? 4 : 14, 4, dt);
      if (this.pt > (w === 1 ? 1 : 1.9)) this.next();
    } else {
      this.flow = damp(this.flow, p === 'send' && this.want === 1 ? 46 : 0, 3, dt);
      if (p !== 'theirs') this.slack = damp(this.slack, 34, 1.4, dt);
      else this.slack = damp(this.slack, 14, 5, dt);
    }
    if (p === 'end' && this.pt > 0.5) this.win({ secs: this.t, sent: this.sent, wrong: this.wrong, fish: this.fish }, 0.6);
    this.scrib = Math.min(1, this.scrib + (this.fish ? dt / 0.9 : 0));
    this.back.to(0, dt);
    this.haul.to(0, dt);
    this.sway.to(0, dt);
    this.farK = damp(this.farK, 0, 7, dt);
    this.paid += (this.flow - this.haul.v * 0.02) * dt;
    for (const m of this.marks) m.t += dt;
    this.marks = this.marks.filter((m) => m.t < 3.2);
    if (!E.draw) return;
    const [bx, by] = this.handAt(1),
      c = this.cord,
      f: P2 = [L.far[0] + 46 * this.farK, L.far[1] - 26 * this.farK];
    c.pins.set(0, [bx, by]);
    c.pins.set(c.n - 1, f);
    c.len = damp(
      c.len,
      Math.hypot(f[0] - bx, f[1] - by) + (this.slack * (this.tall ? 0.36 : 0.62) + 3) * (1 - 0.8 * clamp(this.farK + this.back.x / 90)),
      20,
      dt,
    );
    c.step(dt);
    this.drops.step(dt, L.H + 20);
  }
  private handAt(i: number): P2 {
    const p = i ? this.L.b : this.L.a,
      d = this.haul.x - this.back.x * 1.5;
    return [p[0] + d * 0.86, p[1] - d * 0.36 + 3 * Math.sin(this.t * 1.6 + i)];
  }
  private send(n: number) {
    const p = this.phase,
      ok = p === 'any' || n === this.want;
    this.sent.push(n);
    this.o.onSent?.(n, ok);
    if (n >= 4 && (p === 'any' || n !== this.want)) {
      /* somebody down there is laughing */
      this.fish = true;
      this.o.onFish?.();
      A.sfx('paper', { v: 0.2 });
      this.theirs(4, 0.55, true);
      this.after(2.9, () => (p === 'any' ? this.next() : p === 'echo' ? this.theirs(this.want, 0.5) : this.set('send')));
      return;
    }
    if (p === 'echo') {
      if (ok) {
        snd((d, t) => A.osc(d, t, 330, 0.12, 0.1, { w: 'triangle', to: 440 }));
        this.does = 1;
        this.set('do');
      } else {
        this.wrong++;
        this.o.onWrong?.(n, this.want);
        this.theirs(this.want, 0.7);
      }
      return;
    }
    /* whatever it was, they do it */
    this.does = Math.min(3, n);
    if (!ok) {
      this.wrong++;
      this.o.onWrong?.(n, this.want);
      this.i--;
    }
    this.set('do');
    const w = this.below;
    if (n === 1) this.after(0.12, () => (this.thunk(0.6), (this.farK = 0.5)));
    if (n === 2)
      snd(
        (d, t) => {
          A.nz(d, t + 0.1, 1.3, 0.26, { k: 'pink', f: w ? 500 : 1300, q: 0.8, a: 0.12 });
          for (let i = 0; i < 9; i++) A.osc(d, t + 0.15 + i * 0.13, 170, 0.03, 0.07, { w: 'triangle', to: 120 });
        },
        { rev: 0.15 },
      );
    if (n === 3)
      this.after(0.15, () => {
        this.thunk(0.9);
        E.shake = Math.max(E.shake, 0.4);
        snd(
          (d, t) => {
            /* boots through gravel, or through sixty years of silt */
            A.nz(d, t, 1.3, 0.4, { k: w ? 'brown' : 'white', f: w ? 200 : 1500, q: 0.7, a: 0.05 });
            for (let i = 0; i < (w ? 0 : 12); i++) A.nz(d, t + this.rnd() * 1.2, 0.03, 0.24, { f: 1800 + this.rnd() * 1800, q: 3 });
            A.osc(d, t, 120, 1, 0.14, { w: 'sawtooth', to: 150 });
          },
          { rev: 0.2 },
        );
      });
  }

  // ---------- the picture
  private paint() {
    const { pw, ph } = this.L,
      slate = this.below,
      code = this.o.code ?? ['stop', 'more rope', 'home'];
    this.pageP = bake(pw + 40, ph + 40, (g) => {
      g.translate(20, 20);
      if (slate) {
        g.save();
        g.shadowColor = 'rgba(0,0,0,.5)';
        g.shadowBlur = 14;
        g.shadowOffsetY = 6;
        rr(g, 0, 0, pw, ph, 9);
        g.fillStyle = '#7a5a36';
        g.fill();
        g.restore();
        g.strokeStyle = '#2a1a0c';
        g.lineWidth = 2.4;
        g.stroke();
        rr(g, 10, 10, pw - 20, ph - 20, 3);
        g.fillStyle = grad(g, 0, 0, pw, ph, [0, '#39433f'], [0.5, '#262e2c'], [1, '#1a201f']);
        g.fill();
        for (let i = 0; i < 9; i++) {
          g.fillStyle = 'rgba(220,235,230,.045)';
          g.beginPath();
          g.ellipse(30 + ((i * 61) % (pw - 60)), 30 + ((i * 47) % (ph - 60)), 40, 14, i, 0, TAU);
          g.fill();
        }
      } else sheet(g, 0, 0, pw, ph, { c: '#ece0c0', ruled: ph / 4.9, torn: true, seed: 21 });
      const s = this.fs(this.L.s + 2);
      code.forEach((w, i) => {
        const y = ph * (0.2 + 0.22 * i);
        g.fillStyle = slate ? '#e8efe6' : '#2a2018';
        g.textAlign = 'left';
        g.font = `400 ${s * 1.16}px ${PM}`;
        g.fillText(String(i + 1), pw * 0.12, y);
        g.font = `400 ${s}px ${PM}`;
        g.fillText(w, pw * 0.29, y, pw * 0.66);
      });
      g.font = `400 ${s * 1.16}px ${PM}`;
      g.fillStyle = slate ? 'rgba(232,239,230,.6)' : 'rgba(42,32,24,.6)';
      g.fillText('4', pw * 0.12, ph * 0.875);
    });
  }
  draw(g: G) {
    const L = this.L,
      { W, H } = L,
      c = this.cord,
      a = this.handAt(0),
      b = this.handAt(1),
      p = c.pts((this.farK + clamp(this.back.x / 60)) * 5, this.t),
      w = 17 * L.k,
      below = this.below,
      col = below ? '#9fa283' : '#bd9d66';
    /* the rope, from the belt behind us out to where nobody can see it */
    const tail: P2[] = [];
    for (let i = 0; i <= 16; i++) {
      const q = i / 16,
        x = lerp(-30, a[0], q),
        y = lerp(H + 30, a[1], q) + Math.sin(q * PI) * 34;
      tail.push([x, y]);
    }
    for (let i = 1; i <= 8; i++) tail.push([lerp(a[0], b[0], i / 8), lerp(a[1], b[1], i / 8) + Math.sin((i / 8) * PI) * 5]);
    ropeAlong(g, [...tail, ...even(p).slice(1)], w, { c: col, run: -this.paid, wet: below ? 0.2 : 0.7 });
    /* it goes into the dark */
    g.save();
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = grad(g, W * 0.4, 0, W, 0, [0, 'rgba(8,20,30,0)'], [1, 'rgba(8,20,30,.7)']);
    g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = grad(g, W, 0, W - (this.tall ? 90 : 220), 0, [0, 'rgba(0,0,0,1)'], [1, 'rgba(0,0,0,0)']);
    g.fillRect(W - 220, 0, 220, H);
    g.restore();
    this.page(g);
    const fr = L.from as P2,
      look = { ...this.h, size: (this.h.size ?? 1) * L.k * 1.12 };
    grip(g, a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0]), look, [fr[0] - 60, fr[1]], {});
    grip(g, b[0], b[1], Math.atan2(p[2][1] - b[1], p[2][0] - b[0]) * 0.6 - 0.1, look, [fr[0] + (this.tall ? 230 : 310), fr[1] + 40], {});
    this.drops.draw(g);
    /* light */
    g.save();
    g.globalCompositeOperation = 'source-atop';
    if (below) {
      g.fillStyle = grad(g, 0, H, W, 0, [0, 'rgba(6,30,34,.36)'], [1, 'rgba(14,78,84,.46)']);
      g.fillRect(0, 0, W, H);
      glowAt(g, this.L.b[0], this.L.b[1] - 90, W * 0.4, LAMP, 0.26);
    } else {
      g.fillStyle = grad(g, 0, H, W, 0, [0, 'rgba(12,14,26,.34)'], [0.5, 'rgba(12,14,26,.08)'], [1, 'rgba(8,20,30,.2)']);
      g.fillRect(0, 0, W, H);
      glowAt(g, W * 0.1, H * 0.2, W * 0.5, LAMP, 0.2);
    }
    g.restore();
    if (below)
      for (const m of this.motes) {
        const x = (m.x + this.t * m.v) % W,
          y = m.y + 9 * Math.sin(this.t * 0.6 + m.x);
        g.fillStyle = `rgba(200,236,224,${0.1 + 0.1 * m.s})`;
        g.beginPath();
        g.arc(x, y, m.s, 0, TAU);
        g.fill();
      }
    /* strokes for pulls: yours over your hands, theirs out along the rope */
    const ph = this.phase;
    if (ph === 'echo' && this.idle > 1.6)
      for (let i = 0; i < this.want; i++)
        this.stroke(g, L.own[0] + i * 34 * L.k, L.own[1], 0.1, 1, 'rgba(255,243,214,.3)', smooth(1.6, 2.2, this.idle));
    for (const m of this.marks) this.stroke(g, m.x, m.y, m.a, Math.min(1, m.t * 9), m.me ? '#fff3d6' : '#9fe0d2', 1 - smooth(2.3, 3.2, m.t));
    const s = this.fs(L.s);
    if ((ph === 'send' || ph === 'any') && this.pt > 0.5 && !this.n && (this.pulled < 1 || this.idle > 5))
      cue(g, L.own[0] + 70, L.own[1] - 6, 'use', 'Pull', s, smooth(0.5, 0.9, this.pt));
    if (ph === 'echo' && this.idle > 1.6 && !this.n) cue(g, L.own[0] + 70, L.own[1] + 56 * L.k, 'use', 'Pull back', s, smooth(1.6, 2.2, this.idle));
  }
  private stroke(g: G, x: number, y: number, a: number, n: number, c: string, o: number) {
    if (o <= 0) return;
    const h = 25 * this.L.k;
    g.save();
    g.globalAlpha = o;
    g.translate(x, y);
    g.rotate(a);
    g.lineCap = 'round';
    g.lineWidth = 11;
    g.strokeStyle = 'rgba(0,0,0,.5)';
    line(g, [0, -h], [2, -h + h * 2 * n]);
    g.stroke();
    g.strokeStyle = c;
    g.lineWidth = 6.5;
    g.stroke();
    g.restore();
  }
  /** the code, on a page that hangs from the rope by a clothes-peg */
  private page(g: G) {
    const L = this.L,
      q = this.cord.at(L.page),
      { pw, ph } = L,
      cur = this.phase === 'send' ? this.want : this.phase === 'any' ? 4 : this.phase === 'do' ? this.does : 0;
    g.save();
    g.translate(Math.min(q[0], L.W - pw / 2 - 10), q[1]);
    g.rotate(clamp(this.sway.x * 0.05, -0.3, 0.3) + 0.03 * Math.sin(this.t * 1.1));
    put(g, this.pageP, -pw / 2 - 20, -8);
    g.translate(-pw / 2, 12);
    if (cur) {
      const y = ph * (0.2 + 0.22 * (cur - 1)) - 9;
      g.strokeStyle = this.below ? '#ffb454' : '#c8502f';
      g.lineWidth = 4;
      g.lineCap = 'round';
      g.beginPath();
      for (let i = 0; i <= 34; i++) {
        const b = -2.2 + (i / 34) * (TAU + 0.4) * smooth(0, 0.35, this.pt + (this.phase === 'do' ? 1 : 0));
        g.lineTo(pw * 0.5 + Math.cos(b) * pw * 0.46, y + Math.sin(b) * ph * 0.115 + i * 0.1);
      }
      g.stroke();
    }
    /* and what somebody small has added */
    if (this.scrib > 0) {
      g.save();
      g.translate(pw * 0.56, ph * 0.84);
      g.beginPath();
      g.rect(-pw * 0.32, -24, pw * 0.7 * this.scrib, 48);
      g.clip();
      g.strokeStyle = this.below ? '#ffd48a' : '#33518a';
      g.lineWidth = 3.4;
      g.lineCap = g.lineJoin = 'round';
      const k = L.k;
      through(
        g,
        [
          [34 * k, 0],
          [12 * k, -13 * k],
          [-16 * k, -7 * k],
          [-26 * k, 1],
          [-15 * k, 9 * k],
          [12 * k, 12 * k],
        ],
        true,
      );
      g.stroke();
      line(g, [-25 * k, 0], [-43 * k, -12 * k], [-38 * k, 2], [-44 * k, 12 * k], [-25 * k, 0]);
      g.stroke();
      g.beginPath();
      g.arc(20 * k, -4 * k, 2.4, 0, TAU);
      g.stroke();
      g.beginPath();
      g.arc(27 * k, 1 * k, 5 * k, 0.4, 1.9);
      g.stroke();
      g.restore();
    }
    g.restore();
    /* the peg */
    g.save();
    g.translate(q[0], q[1]);
    g.rotate(clamp(this.sway.x * 0.05, -0.3, 0.3));
    for (const d of [-1, 1]) {
      rr(g, d * 5 - 4.5, -26 * L.k, 9, 46 * L.k, 2.5);
      g.fillStyle = grad(g, -9, 0, 9, 0, [0, '#e2c08a'], [1, '#a77c46']);
      g.fill();
      g.strokeStyle = '#3a240e';
      g.lineWidth = 1.8;
      g.stroke();
    }
    g.strokeStyle = '#8f948c';
    g.lineWidth = 3;
    line(g, [-11, -4], [11, -4]);
    g.stroke();
    g.restore();
  }
}
/** a rope has no corners: the points of the cord, evened out and with more of them between */
function even(p: P2[]): P2[] {
  let q = p;
  for (let k = 0; k < 3; k++)
    q = q.map((a, i) => (i && i < q.length - 1 ? [(q[i - 1][0] + 2 * a[0] + q[i + 1][0]) / 4, (q[i - 1][1] + 2 * a[1] + q[i + 1][1]) / 4] : a));
  return curve(
    q.map(([x, y]): P3 => [x, y, 0]),
    12,
  ).map(([x, y]): P2 => [x, y]);
}
