// A dark classroom, a projector, a cassette that beeps, and a knob: one frame, please. "The Dam and You" (the frames are in strip.ts).
import { Mini } from '../../story/mini';
import { E } from '../../core/engine';
import { A } from '../../core/audio';
import { canvas, clamp, damp, lerp, rng, smooth, PI, TAU } from '../../core/util';
import { slideArt, STRIP, TALL, type Slide } from './strip';
import { sleeve, SLEEVE, type Sleeve } from './h1-hands';
import {
  blob,
  box,
  dot,
  finger,
  flesh,
  FONT,
  helpFor,
  layer,
  line,
  lines,
  oval,
  play,
  room,
  SKIN,
  spread,
  type G,
  type P2,
  type Skin,
} from './h1-kit';
export type { Slide } from './strip';
export { STRIP, slideArt, slideTex, TALL } from './strip';
export interface FilmstripO {
  /** another strip: up to 14 frames, each with its sentence */
  list?: Slide[];
  /** the first and the last frame of the lesson (0 and 13) */
  from?: number;
  to?: number;
  /** false: an ordinary lesson. The tape never slows, and the lamp is a lamp */
  tall?: boolean;
  /** 1 = as it was recorded, about eighty seconds. 1.3 = a slower reader */
  pace?: number;
  /** false: no words under the picture; the scene says them itself (`onLine`) */
  words?: boolean;
  /** whose hand is on the knob (dez) */
  who?: string;
  onLine?: (i: number, text: string) => void;
  onBeep?: (i: number) => void;
  /** a frame has come up. `how` is measured from the beep */
  onFrame?: (i: number, how: 'right' | 'early' | 'late' | 'back' | 'again') => void;
  /** the tape has gone on without the picture; called once for each frame */
  onBehind?: (i: number) => void;
  /** the tape begins to run down */
  onSlow?: () => void;
  /** he is on the screen */
  onTall?: () => void;
  /** you have turned away from him, and there is only a lamp. `back` = you wanted to look again */
  onGone?: (back: boolean) => void;
  onEnd?: () => void;
}
export interface FilmstripR {
  /** turned within a second of the beep, before it, long after it */
  right: number;
  early: number;
  late: number;
  /** did they see him, did they turn back to look, and for how many seconds did he stand there */
  saw: boolean;
  back: boolean;
  looked: number;
  secs: number;
}
interface Kid {
  x: number;
  y: number;
  s: number;
  hair: number;
  ph: number;
  /** 0 = watches the picture, 1 = watches you */
  turn: number;
  c: string;
}
/** a hand around a knob of radius R: finger over it, thumb under it, the arm going off to the right */
export function knobHand(g: G, R: number, o: { s?: Skin; sleeve?: Sleeve; tw?: number; open?: number } = {}) {
  const s = o.s || SKIN.dez,
    t = o.tw || 0,
    e = R + 7 + (o.open || 0) * 15,
    k = R / 62,
    at = (a: number, r: number): P2 => [Math.cos(a) * r, Math.sin(a) * r],
    q = (x: number, y: number): P2 => [x * k, y * k];
  g.save();
  /* what the hand hides from the lamp */
  g.save();
  g.globalAlpha = 0.34;
  g.translate(10 * k, 14 * k);
  blob(g, [q(86, -76), q(190, -80), q(400, 10), q(400, 150), q(190, 140), q(84, 84)]);
  g.fillStyle = '#05080c';
  g.fill();
  g.restore();
  // prettier-ignore
  finger(g, [q(214, 74), q(150, 112), q(104, 104), q(104, 72)], [27, 24, 21, 18].map((x) => x * k), s, { side: 1, w: 3.2, crease: [0.34] });
  // prettier-ignore
  finger(g, [q(214, 34), q(146, 78), q(92, 74), q(90, 40)], [28, 25, 22, 19].map((x) => x * k), s, { side: 1, w: 3.2, crease: [0.34] });
  // prettier-ignore
  flesh(g, [q(150, -70), q(222, -82), q(318, -48), q(392, -10), q(392, 118), q(314, 126), q(238, 128), q(178, 100), q(140, 40), q(130, -16)], s, { w: 3.4, open: [8, 0] });
  // prettier-ignore
  finger(g, [q(196, 58), at(0.86 + t * 0.5, e + 44 * k), at(1.18 + t * 0.85, e + 20 * k), at(1.72 + t, e + 2)], [32, 27, 23, 19].map((x) => x * k), s, { nail: 0.35, side: 1, w: 3.4, crease: [0.6] });
  // prettier-ignore
  finger(g, [q(196, -44), at(-0.88 + t * 0.5, e + 46 * k), at(-1.26 + t * 0.85, e + 18 * k), at(-1.94 + t, e + 1)], [31, 27, 23, 18].map((x) => x * k), s, { nail: -0.3, side: -1, w: 3.4, crease: [0.36, 0.66] });
  blob(g, [q(178, -64), q(236, -66), q(250, -8), q(236, 64), q(186, 70), q(172, 0)]);
  g.fillStyle = s.c;
  g.fill();
  // prettier-ignore
  line(g, [q(176, -72), q(222, -82), q(318, -48)], 3.4, s.ink);
  sleeve(g, q(336, 142), q(336, -72), q(640, -90), q(640, 200), o.sleeve || SLEEVE.dez, 16);
  g.restore();
}
const ink = '#0d1213';
export class Filmstrip extends Mini<FilmstripR> {
  private r: ReturnType<typeof room>;
  private list: Slide[];
  private first: number;
  private last: number;
  /* the knob */
  private goal: number;
  private pos: number;
  private v = 0;
  private pull = 0;
  private grab: { x: number; y: number; t: number } | null = null;
  private stick = 0;
  private open = 0;
  private bump = 0;
  /* the tape */
  private mode: 'lead' | 'say' | 'gap' | 'bell' | 'wait' | 'end' = 'lead';
  private li: number;
  private lt = 0;
  private gap = 0;
  private rate = 1;
  private rateT = 1;
  private reel = 0;
  private beepT = 9;
  private beepK = 1;
  private parts = 0;
  private want: number;
  private beeps: number[] = [];
  private met = new Set<number>();
  private late = 0;
  private told = -1;
  /** him: 0 = not yet, 1 = there, 2 = there is only a lamp */
  private seen = 0;
  private tallT = 0;
  private n = { right: 0, early: 0, late: 0, back: false, saw: false };
  private secs = 0;
  private kids: Kid[] = [];
  private giggle = 0;
  private bg!: HTMLCanvasElement;
  private pics = new Map<string, HTMLCanvasElement>();
  private hair: P2[][] = [];
  private S: { x: number; y: number; w: number; h: number };
  private K: { x: number; y: number; r: number };
  private lens: P2;
  private D: { x: number; y: number; w: number; h: number };
  /** where the words stand: `b` = the lower edge. They grow upwards, over the shoulders of the class, never over a face */
  private T: { x: number; b: number; w: number };
  private motes: { x: number; y: number; s: number; p: number }[] = [];
  private botT = 0;
  constructor(private o: FilmstripO = {}) {
    const r = room([1120, 700], [620, 950]);
    super(r.W, r.H);
    this.r = r;
    this.cls = 'dimmed';
    this.cv.style.cursor = 'grab';
    this.list = o.list?.length ? o.list : STRIP;
    this.first = clamp(o.from ?? 0, 0, this.list.length - 1);
    this.last = clamp(o.to ?? this.list.length - 1, this.first, this.list.length - 1);
    this.goal = this.pos = this.li = this.want = this.first;
    this.met.add(this.first);
    if (o.tall === false || o.list || this.first >= TALL || this.last < TALL) this.seen = 3;
    this.S = r.up ? { x: 16, y: 34, w: 588, h: 441 } : { x: 60, y: 26, w: 656, h: 492 };
    this.K = r.up ? { x: 446, y: 806, r: 74 } : { x: 902, y: 556, r: 64 };
    this.lens = r.up ? [330, 668] : [748, 470];
    this.D = r.up ? { x: 14, y: 742, w: 262, h: 176 } : { x: 26, y: 560, w: 232, h: 128 };
    this.T = r.up ? { x: 22, b: 612, w: 576 } : { x: 272, b: 688, w: 452 };
    const R = rng(7),
      n = r.up ? 6 : 7;
    /* the class, from behind: whoever sits in front of you is always the tallest */
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      this.kids.push({
        x: this.S.x + u * this.S.w + R.r(-14, 14),
        y: this.S.y + this.S.h + (i % 2 ? 34 : 12) + R.r(-6, 6),
        s: (r.up ? 0.86 : 0.92) * (i % 2 ? 1.16 : 0.94) * R.r(0.94, 1.06),
        hair: [0, 2, 1, 4, 3, 5, 0][i],
        ph: R() * 9,
        turn: 0,
        c: ['#10151b', '#0d1217'][i % 2],
      });
    }
    this.kids.sort((a, b) => a.y - b.y);
    for (let i = 0; i < 5; i++) {
      const x = R() * 800,
        y = R() * 600,
        a = R() * TAU;
      // prettier-ignore
      this.hair.push([[x, y], [x + Math.cos(a) * 14, y + Math.sin(a) * 14 + 5], [x + Math.cos(a) * 30, y + Math.sin(a) * 26]]);
    }
    for (let i = 0; i < 44; i++) this.motes.push({ x: R(), y: R(), s: R.r(0.6, 2.2), p: R() * 9 });
    this.help = helpFor(
      [
        ['use', 'Next picture'],
        ['A', 'Back'],
      ],
      [
        ['use', 'Next picture'],
        ['Stick', 'Back'],
      ],
      [
        ['Tap', 'Next picture'],
        ['Drag down', 'Back'],
      ],
    );
  }
  start() {
    this.bg = layer(this.r.W, this.r.H, (g) => this.scenery(g), 1.4);
    this.loop('whir', { v: 0.1 });
    this.loop('static', { v: 0.012 });
    play(0.7, (d, t) => {
      /* somebody presses the key of the recorder */
      A.nz(d, t, 0.02, 0.6, { f: 1700, q: 1.2 });
      A.osc(d, t, 180, 0.07, 0.4, { w: 'triangle', to: 90 });
      A.nz(d, t + 0.09, 0.03, 0.3, { f: 2600, q: 1.4 });
    });
  }
  // ---- the tape
  private long(i: number) {
    const s = this.list[i];
    return (s.secs ?? clamp(1 + s.say.length * 0.056, 2, 6.5)) * 0.94 * (this.o.pace ?? 1);
  }
  private say(i: number) {
    this.mode = 'say';
    this.li = i;
    this.lt = 0;
    this.parts = 0;
    const t = this.list[i].say;
    this.o.onLine?.(i, t);
    if (!this.runsDown(i)) A.say(0.84, t, this.long(i) - 0.3, { radio: true });
  }
  /** is this the sentence in which the tape gets tired? */
  private runsDown = (i: number) => this.seen < 2 && i === TALL - 1;
  /** the tired one is spoken in pieces, each of them lower */
  private drawl(i: number) {
    const [a, ...b] = this.list[i].say.split('. '),
      w = b.join('. ').replace('.', '').split(' '),
      D = this.long(i);
    const P: [number, string, number, number][] = [
      [0, a + '.', 0.84, D * 0.42],
      [0.46, w.slice(0, 5).join(' '), 0.74, 2],
      [0.72, w.slice(5, 7).join(' '), 0.55, 1.9],
      [0.83, w.slice(7, 8).join(' '), 0.4, 1.7],
      [0.92, w.slice(8).join(' '), 0.27, 2.2],
    ];
    const p = P[this.parts];
    if (!p || this.lt < p[0] * D) return;
    this.parts++;
    A.say(p[2], p[1], p[3], { radio: true });
  }
  private beep(k = 1) {
    this.beepT = 0;
    this.beepK = k;
    this.beeps[this.want] ??= this.secs;
    this.o.onBeep?.(this.want);
    play(0.5, (d, t) => {
      const L = 0.3 / k;
      A.osc(d, t, 988 * k, L, 0.32, { a: 0.008, hold: true, to: 988 * k * (k < 1 ? 0.8 : 1) });
      A.osc(d, t, 1976 * k, L, 0.05, { a: 0.008, hold: true });
    });
  }
  private tape(dt: number) {
    const slow = this.rateT < this.rate;
    this.rate = damp(this.rate, this.rateT, slow ? 0.9 : 5, dt);
    const d = dt * this.rate;
    this.reel += d;
    this.beepT += dt;
    if (this.mode === 'lead') {
      if ((this.gap += dt) > 1.1) this.say(this.first);
    } else if (this.mode === 'say') {
      this.lt += d;
      const i = this.li,
        D = this.long(i);
      if (this.runsDown(i)) {
        this.drawl(i);
        if (this.lt > D * 0.44 && this.rateT === 1) {
          this.rateT = 0.36;
          this.o.onSlow?.();
        }
      }
      if (this.lt >= D) {
        this.gap = 0;
        if (i >= this.last) this.mode = 'end';
        else if (this.runsDown(i)) {
          this.mode = 'bell';
          this.parts = 0;
        } else {
          this.want = i + 1;
          this.mode = 'gap';
          this.beep();
        }
      }
    } else if (this.mode === 'bell') {
      /* it was not on the tape last year */
      this.gap += dt;
      const at = [0.4, 1.3, 2.35][this.parts];
      if (at !== undefined && this.gap > at) {
        const k = this.parts++;
        play(0.5, (g, t) => A.bellAt(g, t, 660 - k * 14, 0.5, 4.4, false), { rev: 0.7 });
      }
      if (this.gap > 3.7) {
        this.want = TALL;
        this.mode = 'wait';
        this.gap = 0;
        this.beep(0.42);
      }
    } else if (this.mode === 'wait') {
      /* the tape hardly moves. It waits for you, and so does he */
      this.gap += dt;
      if (this.seen < 2 && this.goal < TALL && this.gap > 4.2) {
        this.gap = 0;
        this.beep(0.42);
      }
      if (this.seen === 1) {
        if (this.tallT > 8) this.go(TALL);
      } else if (this.seen >= 2) {
        this.rateT = 1;
        if (this.goal === TALL ? this.gap > 0.9 : this.gap > 4.5) this.go(TALL);
      }
    } else if (this.mode === 'gap') {
      this.gap += d;
      const there = this.goal >= this.want;
      /* the first one is practice: it goes on until somebody has understood */
      if (this.want === this.first + 1 && !there) {
        if (this.gap > 3) {
          this.gap = 0;
          this.beep();
        }
      } else if (this.gap > (there ? 0.6 : 1.6)) this.say(this.want);
    } else if (this.mode === 'end') {
      this.gap += dt;
      if (this.goal < this.last && this.gap > 2.4) {
        this.gap = 0;
        this.beep();
      }
      if (this.goal === this.last && this.gap > 0.9 && !this.ended) {
        this.o.onEnd?.();
        this.win({ ...this.n, looked: Math.round(this.tallT * 10) / 10, secs: Math.round(this.secs) }, 1.3);
      }
    }
  }
  private go(i: number) {
    this.rateT = 1;
    this.want = i;
    this.say(i);
  }
  // ---- the knob
  private turn(n: number) {
    const g = clamp(this.goal + n, this.first, this.last);
    if (g === this.goal) {
      /* the strip has a beginning and an end */
      this.bump = n;
      play(0.6, (d, t) => A.osc(d, t, 130, 0.07, 0.5, { w: 'triangle', to: 70 }));
      return;
    }
    this.goal = g;
    play(0.85, (d, t) => {
      for (let i = 0; i < 3; i++) A.nz(d, t + i * 0.034, 0.012, 0.32, { f: 3000 - i * 260, q: 1.8 });
      A.osc(d, t + 0.115, 215, 0.06, 0.5, { w: 'triangle', to: 110 });
      A.nz(d, t + 0.115, 0.022, 0.6, { f: 1500, q: 1 });
      A.nz(d, t + 0.02, 0.1, 0.09, { f: 5200, q: 0.7, a: 0.02 });
    });
    if (n < 0) {
      if (this.seen === 1) this.n.back = true;
      this.o.onFrame?.(g, 'back');
      return;
    }
    if (this.met.has(g)) return this.o.onFrame?.(g, 'again');
    this.met.add(g);
    const b = this.beeps[g],
      how = b === undefined ? 'early' : this.secs - b < 1.3 || g === TALL ? 'right' : 'late';
    this.n[how]++;
    this.o.onFrame?.(g, how);
  }
  private knob(dt: number) {
    const i = E.input,
      reach = this.r.up ? 104 : 88;
    if (this.bot) {
      this.botT += dt;
      if (this.goal < this.want && this.botT > 0.45 && this.beepT > 0.35) (this.turn(1), (this.botT = 0));
      else if (this.seen === 1 && this.tallT > 2) (this.turn(-1), (this.botT = -1.2));
    } else {
      const sx = Math.abs(i.mx) > 0.5 ? Math.sign(i.mx) : Math.abs(i.my) > 0.6 ? Math.sign(i.my) : 0;
      if (sx && sx !== this.stick) this.turn(sx);
      this.stick = sx;
      if (i.hit.has('use')) this.turn(1);
      else if (this.click) this.grab = { x: this.cx, y: this.cy, t: this.t };
      if (this.grab) {
        /* it takes a little force, and then it goes by itself */
        const f = (this.grab.y - this.cy + (this.cx - this.grab.x) * 0.8) / reach;
        if (this.held) {
          this.pull = damp(this.pull, clamp(f, -1, 1) + 0.12 * (Math.abs(f) < 0.12 ? 1 : 0), 24, dt);
          if (Math.abs(f) >= 0.9) {
            this.turn(Math.sign(f));
            this.grab.y -= Math.sign(f) * reach * 1.5;
            this.grab.t = -9;
            this.pull = 0;
          }
        } else {
          if (this.t - this.grab.t < 0.4 && Math.abs(f) < 0.25) this.turn(1);
          else if (Math.abs(f) > 0.45) this.turn(Math.sign(f));
          this.grab = null;
        }
      } else this.pull = damp(this.pull, 0, 14, dt);
    }
    const p = this.pull,
      to = this.goal + Math.sign(p) * Math.min(0.4, Math.abs(p) * 0.16 + Math.max(0, Math.abs(p) - 0.55) * 0.55) + this.bump * 0.05;
    this.bump = damp(this.bump, 0, 12, dt);
    for (let k = 0; k < 3; k++) {
      this.v += ((to - this.pos) * 560 - this.v * 33) * (dt / 3);
      this.pos += (this.v * dt) / 3;
    }
    this.open = damp(this.open, Math.abs(this.v) > 0.6 || this.grab ? 0 : 1, 7, dt);
    if (this.seen === 0 && Math.abs(this.pos - TALL) < 0.12) {
      this.seen = 1;
      this.n.saw = true;
      this.gap = 0;
      this.o.onTall?.();
      play(
        0.8,
        (d, t) => {
          A.osc(d, t, 55, 3.6, 0.5, { a: 0.9, to: 49 });
          A.osc(d, t, 82.5, 3.2, 0.16, { a: 1.2, to: 78, vib: 4 });
        },
        { rev: 0.4 },
      );
    }
    if (this.seen === 1) {
      this.tallT += dt;
      if (Math.abs(this.pos - TALL) > 0.55) {
        this.seen = 2;
        this.gap = 0;
        for (const k of [TALL, TALL - 1]) this.pics.delete(this.key(k));
        this.o.onGone?.(this.n.back);
      }
    }
  }
  step(dt: number) {
    if (this.ended) {
      this.pos = this.goal;
      return;
    }
    this.secs += dt;
    this.knob(dt);
    this.tape(dt);
    /* the class notices. One after the other they turn round */
    const miss = this.want - this.goal;
    this.late = miss > 0 && this.beepT > 0.2 ? this.late + dt : Math.max(0, this.late - dt * 4);
    if (this.late > 2.6 && this.told !== this.want) {
      this.told = this.want;
      this.o.onBehind?.(this.want);
      play(0.25, (d, t) => {
        for (let k = 0; k < 5; k++)
          A.nz(d, t + k * 0.12 + Math.random() * 0.05, 0.09, 0.3, { k: 'pink', f: 1900 + Math.random() * 900, q: 0.8, a: 0.03 });
      });
    }
    this.giggle = damp(this.giggle, this.goal > this.want + 1 && this.mode !== 'wait' ? 1 : 0, 3, dt);
    this.kids.forEach((k, i) => {
      const o = ((i * 5) % this.kids.length) / this.kids.length,
        t = this.seen === 1 ? 0 : clamp((this.late - 1.3 - o * 3.4) * 3);
      k.turn = damp(k.turn, t, 9, dt);
    });
  }
  /** a sentence for somebody who does not know what to do now */
  hint() {
    return this.seen === 1 ? 'Turn it back.' : this.want > this.goal ? 'It has beeped. Turn the knob.' : 'Turn the knob when it beeps.';
  }
  /** the next right place, in units of the canvas: x, y and how big it is */
  spot(): [number, number, number] | null {
    return this.ended ? null : [this.K.x, this.K.y, this.K.r + 16];
  }
  // ---- pictures
  private key(i: number) {
    const s = this.seen;
    return i === TALL ? (s < 2 ? 'tall' : s === 2 ? 'gone11' : 'lamp') : i === TALL - 1 && s === 2 ? 'gone10' : 'f' + i;
  }
  private pic(i: number) {
    const k = this.key(i);
    let c = this.pics.get(k);
    if (!c) {
      const s = this.seen,
        o = { tall: i === TALL && s < 2, gone: (i === TALL || i === TALL - 1) && s === 2 };
      /* his place is empty in every later look, and in every earlier picture */
      this.pics.set(k, (c = layer(800, 600, (g) => slideArt(g, 800, 600, i, o, this.list), this.r.up ? 1 : 1.1)));
    }
    return c;
  }
  /** a picture out of focus: made `z` times smaller and put down big again (see `haze`) */
  private blur(g: G, c: HTMLCanvasElement, x: number, y: number, w: number, h: number, z: number) {
    const s = (this.small ??= canvas(Math.ceil(w), Math.ceil(h))[0]),
      q = s.getContext('2d')!,
      a = Math.ceil(w / z),
      b = Math.ceil(h / z);
    q.imageSmoothingQuality = 'high';
    q.drawImage(c, 0, 0, a, b);
    spread(g, s, a, b, x, y, w, h);
  }
  private small?: HTMLCanvasElement;
  private scenery(g: G) {
    const { W, H, up } = this.r,
      { x, y, w, h } = this.S,
      r = rng(3);
    g.fillStyle = '#10151a';
    g.fillRect(0, 0, W, H);
    /* a green board that nobody has wiped, a flag, a paper turkey: all of it in the dark */
    let q = g.createRadialGradient(x + w / 2, y + h * 0.5, w * 0.3, x + w / 2, y + h * 0.5, w * 1.25);
    q.addColorStop(0, 'rgba(255,214,160,.3)');
    q.addColorStop(1, 'rgba(255,214,160,0)');
    g.fillStyle = q;
    g.fillRect(0, 0, W, H);
    if (!up) {
      g.fillStyle = 'rgba(38,66,56,.5)';
      g.fillRect(x + w + 26, 70, W, 250);
      g.strokeStyle = 'rgba(120,84,50,.6)';
      g.lineWidth = 9;
      g.strokeRect(x + w + 26, 70, W, 250);
      g.fillStyle = 'rgba(236,240,226,.42)';
      g.font = `400 27px ${FONT.pen}`;
      g.fillText('Tuesday', x + w + 58, 122);
      g.fillText('No spelling today.', x + w + 58, 166);
      // prettier-ignore
      line(g, [[x + w + 58, 200], [x + w + 170, 192], [x + w + 262, 202]], 3, 'rgba(236,240,226,.2)');
      oval(g, x + w + 190, 262, 90, 24, 'rgba(236,240,226,.06)', -0.1);
      for (let i = 0; i < 5; i++) {
        g.fillStyle = `rgba(${['196,120,60', '170,80,50', '200,160,80'][i % 3]},.26)`;
        g.beginPath();
        g.ellipse(x + w + 60 + i * 66, 30 + (i % 2) * 7, 17, 22, r.r(-0.4, 0.4), 0, TAU);
        g.fill();
      }
    }
    /* the screen: a tube at the top, a black edge, and a hem with a ring in it */
    g.save();
    g.shadowColor = 'rgba(0,0,0,.6)';
    g.shadowBlur = 24;
    g.fillStyle = '#17120e';
    g.fillRect(x - 15, y - 9, w + 30, h + 24);
    g.restore();
    q = g.createLinearGradient(0, y - 22, 0, y - 4);
    q.addColorStop(0, '#5d6a68');
    q.addColorStop(0.4, '#93a09c');
    q.addColorStop(1, '#343d3c');
    box(g, x - 24, y - 22, w + 48, 17, 8);
    g.fillStyle = q;
    g.fill();
  }
  draw(g: G) {
    const { W, H, up } = this.r,
      { x, y, w, h } = this.S,
      s = Math.sin,
      t = this.t;
    g.save();
    box(g, 0, 0, W, H, 14);
    g.clip();
    g.drawImage(this.bg, 0, 0, W, H);
    /* the picture, or two halves of one */
    const p = clamp(this.pos, this.first - 0.2, this.last + 0.2),
      i = Math.floor(p + 1e-4),
      f = p - i,
      bar = 16,
      weave = s(t * 23) * 0.5 + s(t * 7.1) * 0.7,
      lampK = 0.965 + 0.02 * s(t * 51) + 0.015 * s(t * 83);
    g.save();
    box(g, x, y, w, h, 9);
    g.clip();
    g.fillStyle = '#0c0908';
    g.fillRect(x, y, w, h);
    const soft = this.t < 1.2 ? (1.2 - this.t) * 7 + (this.t < 0.7 ? 2 : 0) : 0;
    for (const k of [0, 1]) {
      const n = i + k;
      if (n < this.first || n > this.last || (k && f < 0.004)) continue;
      const X = x - 2 + weave * 0.6,
        Y = y + (k - f) * (h + bar) + weave - 1.5;
      if (soft > 0.3) this.blur(g, this.pic(n), X, Y, w + 4, h + 3, 1 + soft * 1.6);
      else g.drawImage(this.pic(n), X, Y, w + 4, h + 3);
    }
    /* what fifty classes have left on it */
    g.save();
    g.translate(x, y);
    g.scale(w / 800, h / 600);
    for (const c of this.hair) line(g, c, 1.6, 'rgba(20,10,6,.42)');
    const r = rng(Math.floor(t * 14));
    for (let k = 0; k < 5; k++) dot(g, r() * 800, r() * 600, r.r(0.8, 2.6), r() < 0.6 ? 'rgba(20,10,6,.4)' : 'rgba(255,250,230,.5)');
    // prettier-ignore
    if (r() < 0.5) line(g, [[r() * 800, 0], [r() * 800, 600]], 0.8, 'rgba(255,250,230,.12)', false);
    g.restore();
    let q = g.createRadialGradient(x + w * 0.5, y + h * 0.5, h * 0.2, x + w * 0.5, y + h * 0.5, w * 0.66);
    q.addColorStop(0, `rgba(255,236,196,${0.16 * lampK})`);
    q.addColorStop(0.6, 'rgba(60,30,10,.03)');
    q.addColorStop(1, 'rgba(24,10,4,.62)');
    g.fillStyle = q;
    g.fillRect(x, y, w, h);
    g.fillStyle = `rgba(10,6,4,${1 - lampK})`;
    g.fillRect(x, y, w, h);
    g.restore();
    /* the beam, and what floats in it */
    const [bx, by] = this.lens;
    g.save();
    g.globalCompositeOperation = 'lighter';
    q = g.createLinearGradient(bx, by, x + w * 0.5, y + h * 0.4);
    q.addColorStop(0, 'rgba(255,226,170,.26)');
    q.addColorStop(0.35, 'rgba(255,226,170,.06)');
    q.addColorStop(1, 'rgba(255,226,170,0)');
    g.fillStyle = q;
    g.beginPath();
    // prettier-ignore
    const cone: P2[] = up ? [[bx - 9, by], [x, y + h], [x, y], [x + w, y], [x + w, y + h], [bx + 9, by]] : [[bx, by - 9], [x + w, y], [x, y], [x, y + h], [x + w, y + h], [bx, by + 9]];
    for (const [a, b] of cone) g.lineTo(a, b);
    g.closePath();
    g.fill();
    for (const m of this.motes) {
      const k = 0.08 + 0.6 * ((m.x + t * 0.006) % 1),
        a = x + w * (0.15 + 0.7 * ((m.y + 0.02 * s(t * 0.3 + m.p)) % 1)),
        b = y + h * (0.1 + 0.8 * ((m.x * 7.3 + m.y) % 1));
      dot(g, lerp(bx, a, k), lerp(by, b, k) + 4 * s(t * 0.7 + m.p), m.s, `rgba(255,232,190,${0.2 + 0.16 * s(t * 1.3 + m.p)})`);
    }
    g.restore();
    for (const k of this.kids) this.kid(g, k);
    this.words(g);
    this.recorder(g);
    this.projector(g);
    const K = this.K,
      tw = clamp((this.pos - this.goal) * 1.5 + (Math.abs(this.v) > 0.3 ? this.v * 0.02 : 0), -0.75, 0.75);
    g.save();
    g.translate(K.x, K.y);
    knobHand(g, K.r, { s: SKIN[this.o.who || 'dez'], sleeve: SLEEVE[this.o.who || 'dez'], tw, open: this.open });
    g.restore();
    /* the room is dark at its edges */
    q = g.createRadialGradient(W / 2, H * 0.45, Math.min(W, H) * 0.5, W / 2, H * 0.45, Math.max(W, H) * 0.74);
    q.addColorStop(0, 'rgba(4,6,10,0)');
    q.addColorStop(1, 'rgba(4,6,10,.6)');
    g.fillStyle = q;
    g.fillRect(0, 0, W, H);
    g.restore();
  }
  /** somebody in front of you. The picture draws a line of light around him */
  private kid(g: G, k: Kid) {
    const s = Math.sin,
      t = this.t,
      still = this.seen === 1 ? 1 : 0,
      wob = (1 - still) * (2.4 * s(t * 0.7 + k.ph) + 1.6 * s(t * 1.9 + k.ph * 2)),
      gig = this.giggle * 2.6 * s(t * 26 + k.ph * 3),
      T = k.turn;
    g.save();
    g.translate(k.x + wob, k.y + gig + still * 7);
    g.scale(k.s, k.s);
    g.rotate((1 - still) * 0.03 * s(t * 0.5 + k.ph));
    const rim = 'rgba(255,222,170,.36)';
    const shape = (p: P2[], c = k.c) => {
      blob(g, p);
      g.fillStyle = c;
      g.fill();
      g.lineWidth = 2.2;
      g.strokeStyle = rim;
      g.stroke();
    };
    // prettier-ignore
    shape([[-66, 150], [-62, 84], [-34, 62], [0, 56], [34, 62], [62, 84], [66, 150]]);
    g.fillStyle = k.c;
    g.fillRect(-13, 26, 26, 40);
    /* the back of a head: ears, and what grows on it */
    // prettier-ignore
    for (const q of [-1, 1]) shape([[q * 31, 0], [q * 41, -4], [q * 40, 12], [q * 31, 16]]);
    const H = k.hair;
    // prettier-ignore
    if (H === 0) shape([[-33, 8], [-34, -20], [-16, -40], [12, -41], [33, -20], [33, 8], [20, 30], [-20, 30]]);
    if (H === 1) {
      // prettier-ignore
      for (const q of [-1, 1]) shape([[q * 25, 14], [q * 42, 30], [q * 40, 62], [q * 30, 74], [q * 24, 40]]);
      // prettier-ignore
      shape([[-34, 8], [-35, -18], [-18, -39], [15, -39], [35, -18], [34, 8], [18, 30], [-18, 30]]);
    }
    // prettier-ignore
    if (H === 2) shape([[-44, 34], [-47, -8], [-34, -40], [0, -52], [34, -40], [47, -8], [44, 34], [14, 44], [-14, 44]]);
    if (H === 3) {
      // prettier-ignore
      shape([[-33, 8], [-34, -16], [-18, -36], [14, -36], [33, -16], [33, 8], [20, 30], [-20, 30]]);
      /* a cap, which is not allowed */
      // prettier-ignore
      shape([[-37, -10], [-34, -34], [0, -48], [34, -34], [37, -10], [0, -4]], '#161d25');
      dot(g, 0, -48, 4, '#1d2731');
    }
    if (H === 4) {
      // prettier-ignore
      shape([[-33, 8], [-34, -20], [-16, -39], [16, -39], [33, -20], [33, 8], [19, 30], [-19, 30]]);
      // prettier-ignore
      shape([[-10, -26], [-13, 8], [-9, 52], [0, 62], [9, 52], [13, 8], [10, -26]], '#141a21');
      box(g, -9, -14, 18, 7, 3);
      g.fillStyle = 'rgba(200,92,60,.5)';
      g.fill();
    }
    if (H === 5) {
      // prettier-ignore
      shape([[-36, 14], [-40, -16], [-26, -42], [0, -48], [26, -42], [40, -16], [36, 14], [20, 32], [-20, 32]]);
      for (let i = 0; i < 9; i++) {
        const a = -PI + (i / 8) * PI;
        dot(g, Math.cos(a) * 34, -8 + Math.sin(a) * 34, 9, k.c);
      }
    }
    if (T > 0.04) {
      /* and round it comes */
      const w = 27 * T;
      g.save();
      oval(g, (1 - T) * 22, 0, w, 30, '#2a2422');
      g.globalAlpha = smooth(0.35, 0.8, T);
      const c = (1 - T) * 20,
        blink = s(t * 1.7 + k.ph * 4) > 0.97 ? 0.12 : 1;
      for (const q of [-1, 1]) {
        oval(g, c + q * 11 * T, -3, 6 * T, 5.4 * blink, '#efe5cf');
        dot(g, c + q * 11 * T + 1, -2.4, 2.6 * Math.min(1, blink * 2), '#14100e');
        // prettier-ignore
        line(g, [[c + q * 5 * T, -13], [c + q * 17 * T, -14 - (q > 0 ? 3 : 0)]], 2.2, '#0f0c0b', false);
      }
      // prettier-ignore
      line(g, [[c - 6, 14], [c + 6, 13]], 2.4, '#0f0c0b', false);
      g.restore();
    }
    g.restore();
  }
  /** what the tape has said so far of this sentence */
  private words(g: G) {
    if (this.o.words === false || this.mode === 'lead') return;
    const { up, px } = this.r,
      { x, b, w } = this.T,
      z = px(up ? 25 : 23.5),
      s = this.list[this.li].say,
      D = this.long(this.li),
      k = this.mode === 'say' ? clamp(this.lt / (D * 0.84)) : 1;
    g.save();
    g.font = `600 ${z}px ${FONT.ov}`;
    g.textAlign = 'left';
    g.textBaseline = 'alphabetic';
    const L = lines(g, s, w - 34),
      h = L.length * z * 1.26 + 22,
      y = b - h,
      n = Math.ceil(s.length * k + 0.2);
    box(g, x, y, Math.max(...L.map((l) => g.measureText(l).width)) + 34, h, 8);
    g.fillStyle = 'rgba(8,10,14,.74)';
    g.fill();
    let at = 0;
    L.forEach((l, i) => {
      let X = x + 17;
      for (const q of l.split(' ')) {
        /* a word is there when its first letter is */
        const a = clamp((n - at) / 2),
          sag = this.runsDown(this.li) ? Math.max(0, at / s.length - 0.55) * 14 : 0;
        g.globalAlpha = a;
        g.fillStyle = '#f6ead0';
        if (a > 0) g.fillText(q, X + sag * 0.5, y + 11 + z * 0.88 + i * z * 1.26 + sag);
        X += g.measureText(q + ' ').width + sag * 0.5;
        at += q.length + 1;
      }
    });
    g.restore();
  }
  /** a flat black recorder, the property of the school */
  private recorder(g: G) {
    const { x, y, w, h } = this.D,
      b = this.beepT,
      on = smooth(0.42 / this.beepK, 0.3 / this.beepK, b);
    g.save();
    g.translate(x, y);
    /* the sound, drawn for whoever cannot hear it */
    if (b < 1.1) {
      g.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const k = b * 1.5 - i * 0.16;
        if (k <= 0 || k > 1) continue;
        g.globalAlpha = (1 - k) * 0.9;
        g.beginPath();
        g.ellipse(w * 0.84, 22, 16 + k * 62, 16 + k * 62, 0, -PI * 0.92, -PI * 0.08);
        g.lineWidth = 4;
        g.strokeStyle = '#ffb454';
        g.stroke();
      }
      g.globalAlpha = 1;
    }
    g.save();
    g.shadowColor = 'rgba(0,0,0,.6)';
    g.shadowBlur = 16;
    g.shadowOffsetY = 8;
    box(g, 0, 0, w, h, 12);
    const q = g.createLinearGradient(0, 0, 0, h);
    q.addColorStop(0, '#3b4146');
    q.addColorStop(0.2, '#23282c');
    q.addColorStop(1, '#14181b');
    g.fillStyle = q;
    g.fill();
    g.restore();
    g.lineWidth = 2.4;
    g.strokeStyle = '#07090b';
    box(g, 0, 0, w, h, 12);
    g.stroke();
    /* the window: two reels and what is left on them */
    const ww = w * 0.62,
      wh = h * 0.56;
    box(g, 14, 14, ww, wh, 7);
    g.fillStyle = '#0b0e10';
    g.fill();
    g.save();
    g.clip();
    box(g, 22, 20, ww - 16, wh - 12, 6);
    g.fillStyle = '#d9cfb4';
    g.fill();
    g.fillStyle = '#c8502f';
    g.fillRect(22, 20, ww - 16, 7);
    const k = clamp((this.li - this.first) / Math.max(1, this.last - this.first)),
      cy = 14 + wh * 0.62;
    box(g, 14 + ww * 0.2, cy - 15, ww * 0.6, 30, 6);
    g.fillStyle = '#1b1613';
    g.fill();
    for (const [c, R] of [
      [0.32, lerp(21, 9, k)],
      [0.68, lerp(9, 21, k)],
    ]) {
      const X = 14 + ww * c;
      g.save();
      box(g, 14 + ww * 0.2, cy - 15, ww * 0.6, 30, 6);
      g.clip();
      dot(g, X, cy, R + 4, '#4a2f1d');
      g.restore();
      dot(g, X, cy, 9, '#efe6cf');
      for (let i = 0; i < 6; i++) {
        const a = this.reel * 2.6 + (i / 6) * TAU;
        // prettier-ignore
        line(g, [[X + Math.cos(a) * 4, cy + Math.sin(a) * 4], [X + Math.cos(a) * 8, cy + Math.sin(a) * 8]], 2.4, '#1b1613', false);
      }
    }
    g.restore();
    g.fillStyle = 'rgba(255,255,255,.07)';
    g.beginPath();
    g.moveTo(14 + ww * 0.62, 14);
    g.lineTo(14 + ww * 0.84, 14);
    g.lineTo(14 + ww * 0.6, 14 + wh);
    g.lineTo(14 + ww * 0.38, 14 + wh);
    g.fill();
    /* the lamp over the beep */
    dot(g, w * 0.84, 24, 9, '#07090b');
    dot(g, w * 0.84, 24, 6.6, on > 0.02 ? '#ffb454' : '#5a3417');
    if (on > 0.02) {
      const z = g.createRadialGradient(w * 0.84, 24, 2, w * 0.84, 24, 46);
      z.addColorStop(0, `rgba(255,190,100,${0.75 * on})`);
      z.addColorStop(1, 'rgba(255,190,100,0)');
      g.fillStyle = z;
      g.fillRect(w * 0.84 - 50, -26, 100, 100);
    }
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) dot(g, w * 0.74 + i * 11, 48 + j * 9, 2, '#07090b');
    /* keys; one of them is down */
    for (let i = 0; i < 6; i++) {
      const kw = (w - 28) / 6,
        dn = i === 2 ? 5 : 0;
      box(g, 14 + i * kw + 2, h - 33 + dn, kw - 4, 24 - dn, 4);
      g.fillStyle = i === 0 ? '#8c3526' : dn ? '#8b9296' : '#b4babb';
      g.fill();
      g.lineWidth = 1.8;
      g.strokeStyle = '#07090b';
      g.stroke();
    }
    g.restore();
  }
  private body?: HTMLCanvasElement;
  /** the projector as far as it never moves. It is painted once: the wrinkles in its paint are 380 dots */
  private machine(g: G) {
    const { up, W, H } = this.r,
      K = this.K,
      [bx, by] = this.lens,
      s = up ? 1.16 : 1,
      X = K.x - 118 * s,
      Y = K.y - 94 * s,
      w = up ? W - X + 20 : 330,
      h = up ? H - Y + 20 : 260;
    /* lamp house, hot */
    const lx = X + 66 * s,
      ly = Y - 74 * s,
      lw = 176 * s;
    box(g, lx, ly, lw, 90 * s, 14);
    let q = g.createLinearGradient(0, ly, 0, Y);
    q.addColorStop(0, '#5b6e6a');
    q.addColorStop(1, '#38474a');
    g.fillStyle = q;
    g.fill();
    g.lineWidth = 3;
    g.strokeStyle = ink;
    g.stroke();
    for (let i = 0; i < 5; i++) {
      box(g, lx + 24 * s + i * 27 * s, ly + 16 * s, 13 * s, 44 * s, 6);
      g.fillStyle = '#ffce82';
      g.fill();
      g.fillStyle = 'rgba(255,240,206,.8)';
      g.fillRect(lx + 28 * s + i * 27 * s, ly + 22 * s, 4 * s, 30 * s);
    }
    q = g.createRadialGradient(lx + lw / 2, ly + 30, 10, lx + lw / 2, ly + 30, 150 * s);
    q.addColorStop(0, 'rgba(255,190,100,.3)');
    q.addColorStop(1, 'rgba(255,190,100,0)');
    g.fillStyle = q;
    g.fillRect(lx - 100, ly - 130, lw + 200, 300);
    /* the lens looks away from you */
    const a = up ? -2.2 : -2.65;
    g.save();
    g.translate(bx, by);
    g.rotate(a);
    g.fillStyle = '#20282b';
    box(g, -92 * s, -21 * s, 84 * s, 42 * s, 5);
    g.fill();
    g.stroke();
    box(g, -34 * s, -26 * s, 34 * s, 52 * s, 6);
    q = g.createLinearGradient(0, -26, 0, 26);
    q.addColorStop(0, '#8e9997');
    q.addColorStop(0.5, '#4d5958');
    q.addColorStop(1, '#262e30');
    g.fillStyle = q;
    g.fill();
    g.stroke();
    // prettier-ignore
    for (let i = 0; i < 4; i++) line(g, [[(-30 + i * 7) * s, -24 * s], [(-30 + i * 7) * s, 24 * s]], 1.6, 'rgba(10,14,16,.6)', false);
    oval(g, 1, 0, 7, 22 * s, '#fff1cf');
    g.restore();
    /* the body */
    g.save();
    g.shadowColor = 'rgba(0,0,0,.6)';
    g.shadowBlur = 22;
    box(g, X, Y, w, h, 22);
    q = g.createLinearGradient(X, Y, X + w * 0.4, Y + h);
    q.addColorStop(0, '#8aa09a');
    q.addColorStop(0.35, '#66807b');
    q.addColorStop(1, '#3a4c4c');
    g.fillStyle = q;
    g.fill();
    g.restore();
    box(g, X, Y, w, h, 22);
    g.lineWidth = 3.4;
    g.strokeStyle = ink;
    g.stroke();
    g.save();
    g.clip();
    /* wrinkle paint, and the corners it has been carried by */
    const r = rng(9);
    for (let i = 0; i < 380; i++) dot(g, X + r() * w, Y + r() * h, r.r(0.6, 1.7), r() < 0.5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.12)');
    // prettier-ignore
    line(g, [[X + 8, Y + 30], [X + 6, Y + 70]], 5, 'rgba(210,214,206,.4)');
    g.restore();
    /* tape with somebody's writing on it */
    g.save();
    g.translate(X + (up ? 96 : 92) * s, Y + (up ? 216 : 190) * s);
    g.rotate(-0.03);
    box(g, -70 * s, -17 * s, 140 * s, 34 * s, 2);
    g.fillStyle = '#e8dcbc';
    g.fill();
    g.fillStyle = '#2a2d33';
    g.font = `400 ${this.r.px(20)}px ${FONT.pen}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('Room 6', 0, 1);
    g.restore();
  }
  private projector(g: G) {
    const { up, W, H } = this.r,
      K = this.K,
      s = up ? 1.16 : 1,
      Y = K.y - 94 * s;
    g.save();
    g.drawImage((this.body ??= layer(W, H, (q) => this.machine(q), 1.4)), 0, 0, W, H);
    /* the strip goes in at the top */
    const fx = K.x - 96 * s,
      // prettier-ignore
      P: P2[] = [[fx + 12, Y + 6], [fx + 8, Y - 34 * s], [fx + 22 * s, Y - 60 * s], [fx + 34 * s, Y - 40 * s]];
    line(g, P, 25 * s, ink);
    line(g, P, 21 * s, '#6d3d25');
    g.setLineDash([5, 7]);
    g.lineDashOffset = -this.pos * 72;
    // prettier-ignore
    for (const o of [-8, 8]) line(g, P.map(([a, b]): P2 => [a + o * s, b]), 3, '#f1dfb8');
    g.setLineDash([]);
    /* the knob */
    g.save();
    g.translate(K.x, K.y);
    dot(g, 6, 9, K.r + 6, 'rgba(8,12,12,.5)');
    dot(g, 0, 0, K.r + 9, '#2a3636');
    for (let i = 0; i < 4; i++) {
      const c = -PI / 2 + (i * PI) / 2;
      // prettier-ignore
      line(g, [[Math.cos(c) * (K.r + 3), Math.sin(c) * (K.r + 3)], [Math.cos(c) * (K.r + 9), Math.sin(c) * (K.r + 9)]], 3.4, '#e6dcc0', false);
    }
    g.rotate((this.pos - this.first) * (PI / 2) * 0.999);
    g.beginPath();
    for (let i = 0; i < 56; i++) {
      const c = (i / 56) * TAU,
        R = K.r * (i % 2 ? 1 : 0.94);
      g.lineTo(Math.cos(c) * R, Math.sin(c) * R);
    }
    g.closePath();
    g.fillStyle = '#1a1411';
    g.fill();
    g.lineWidth = 3;
    g.strokeStyle = '#060505';
    g.stroke();
    dot(g, 0, 0, K.r * 0.72, '#2e231d');
    dot(g, 0, 0, K.r * 0.66, '#3a2c24');
    box(g, -K.r * 0.075, -K.r * 0.9, K.r * 0.15, K.r * 0.42, 4);
    g.fillStyle = '#f4ead0';
    g.fill();
    g.restore();
    oval(g, K.x - K.r * 0.26, K.y - K.r * 0.3, K.r * 0.26, K.r * 0.12, 'rgba(255,236,206,.2)', -0.7);
    g.restore();
  }
}
