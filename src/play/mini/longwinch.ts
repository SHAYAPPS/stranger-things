// Number 10, `on-the-rope`. Three minutes at the winch of the wrecker, by hand: wind while the rope hangs, hold when it goes hard.
// One pull is stop, two is more rope, three is home. Halfway somebody asks him to let go, and from then on the prompt says so too.
import { A, BELLS } from '../../core/audio';
import { E, settings } from '../../core/engine';
import { clamp, damp, lerp, noise2, rng, smooth, PI, TAU } from '../../core/util';
import type { Dir } from '../../story/director';
import {
  bake,
  Bench,
  brushed,
  buzz,
  clink,
  CAP,
  Cord,
  CREAM,
  Drone,
  Drops,
  glowAt,
  grad,
  grain,
  grip,
  HANDS,
  hz,
  keycap,
  LAMP,
  line,
  moth,
  OV,
  P2,
  Pic,
  PM,
  put,
  ropeAlong,
  rr,
  screwHead,
  snd,
  tape,
  tone,
  upright,
  type G,
  type HandLook,
} from './workbench';
export interface WinchOut {
  /** how long it took, in seconds */
  secs: number;
  /** how often he let go when he was asked to */
  lets: number;
  /** how often a tooth jumped because he wound while the rope was hard */
  slips: number;
  /** how he stopped: he opened his hands himself, or they had to come open by themselves */
  end: 'opened' | 'held';
}
export interface WinchOn {
  /** pulls from below: how many, and whether it was them or something else (it does not know the code) */
  tug?: (n: number, it: boolean) => void;
  /** the rope is caught, and free again */
  snag?: () => void;
  free?: () => void;
  /** he gave them the rope they asked for */
  gave?: () => void;
  /** just before halfway everything goes quiet */
  hush?: () => void;
  /** time for the voice to say its next line: 0, 1, 2... The first one comes the moment he takes the slack out */
  voice?: (i: number) => void;
  /** something down there leans on the rope */
  haul?: (i: number) => void;
  /** he let go, for the 1st, 2nd, 3rd time (from the 3rd on his hands will not open), and caught it again */
  let?: (i: number) => void;
  caught?: (i: number) => void;
  /** a tooth jumped */
  slip?: (i: number) => void;
  /** a tape mark came in: feet still out */
  mark?: (feet: number) => void;
  /** another pair of hands is on the rope: 1, 2... */
  hands?: (i: number) => void;
  /** everybody is out of the water; the prompt is still there, and now it is right */
  home?: () => void;
  /** his hands are open */
  end?: (how: 'opened' | 'held') => void;
}
export interface WinchOpts {
  /** feet of rope still out when it starts */
  len?: number;
  /** about how long it takes somebody who does it well, in seconds */
  secs?: number;
  /** 0.6 gentle, 1 as meant, 1.4 a fight */
  hard?: number;
  /** what the prompts say */
  give?: string;
  letGo?: string;
  /** what is written on the tape beside 1, 2 and 3 */
  code?: [string, string, string];
  /** whose hands wind, and who comes to help (names from HANDS, or looks) */
  who?: string;
  helpers?: (string | HandLook)[];
  /** how far in (0..1) the voice starts, and the others come */
  voiceAt?: number;
  handsAt?: number;
  /** false: ends when the rope is in, without the last "Let go" */
  release?: boolean;
  on?: WinchOn;
  /** anything else, at a point of the way: [[0.3, f], ...] */
  at?: [number, () => void][];
}
type Mode = 'walk' | 'stop' | 'two' | 'snag' | 'loose' | 'cold' | 'haul' | 'free' | 'home' | 'open';
const WIDE = {
    W: 1280,
    H: 430,
    C: [985, 196],
    R: 112,
    arm: 146,
    tip: [238, 122],
    deck: 332,
    tail: 178,
    sh: [1345, 470],
    lk: 0.71,
    lf: [812, 560],
    rope: 17,
    k: 1,
    tal: [724, 60],
  },
  TALL = {
    W: 480,
    H: 590,
    C: [322, 366],
    R: 86,
    arm: 106,
    tip: [64, 128],
    deck: 474,
    tail: -20,
    sh: [620, 484],
    lk: 0.55,
    lf: [-70, 610],
    rope: 14,
    k: 0.8,
    tal: [196, 134],
  };
export class LongWinch extends Bench<WinchOut> {
  cls = 'low';
  L = upright() ? TALL : WIDE;
  len: number;
  /** feet of rope beyond the end of the boom, and how far away they are along it */
  left: number;
  D: number;
  w = 0;
  T = 0.15;
  bad = 0;
  ph = 0.6;
  mode: Mode = 'walk';
  mt = 0;
  /** the voice has spoken; the prompt says "Let go" */
  asked = false;
  lets = 0;
  slips = 0;
  private haulN = 0;
  private voiceN = 0;
  private v0: number;
  private done = new Set<number>();
  private plan: [number, () => void][];
  private marks: number[] = [];
  private jolts: { t: number; it: boolean; f?: () => void }[] = [];
  private tally: { x: number; y: number; a: number; t: number; it: boolean }[] = [];
  private jerk = 0;
  private cord!: Cord;
  private drops = new Drops();
  private strain!: Drone;
  private whirr!: Drone;
  private cold!: Drone;
  private hum!: Drone;
  private creak = 0;
  private frost = 0;
  private heat = 0;
  private dark = 0;
  private shiver = 0;
  private openR = 0;
  private openL = 0;
  private hands: { h: HandLook; k: number; f: P2; t: number }[] = [];
  private handT = 0;
  private promptT = 0;
  private wound = 0;
  private fibres: { x: number; a: number; l: number }[] = [];
  private smoke: { x: number; y: number; t: number; r: number }[] = [];
  private breath = 2;
  private puff: { x: number; y: number; t: number; r: number }[] = [];
  private drip = 0;
  private hatch = 0;
  private still = 0;
  private end: 'opened' | 'held' = 'opened';
  private back!: Pic;
  private front!: Pic;
  private flange!: Pic;
  private gear!: Pic;
  private crank!: Pic;
  constructor(public o: WinchOpts = {}) {
    super([WIDE.W, WIDE.H], [TALL.W, TALL.H]);
    this.long = true;
    this.len = o.len ?? 600;
    this.left = this.len + 5;
    this.D = this.len;
    this.v0 = this.len / ((o.secs ?? 175) * 0.9);
    for (let m = Math.floor((this.len - 1) / 50) * 50; m > 0; m -= 50) this.marks.push(m);
    const half = o.voiceAt ?? 0.5,
      help = o.handsAt ?? 0.79,
      f = (k: number) => lerp(half, 1, k),
      e = (k: number) => k * half * 2;
    this.plan = [
      [e(0.11), () => this.go('snag')],
      [e(0.215), () => (this.tug(1), this.go('stop'))],
      [e(0.325), () => (this.tug(2), this.go('two'))],
      [half - 0.045, () => (this.o.on?.hush?.(), (this.hatch = 1))],
      [half, () => this.loose()],
      [f(0.17), () => this.speak()],
      [f(0.25), () => this.pullBack()],
      [f(0.4), () => this.tug(4, true)],
      [f(0.47), () => this.speak()],
      [help, () => (this.handT = 0.01)],
      [f(0.7), () => (this.speak(), this.pullBack())],
      [f(0.86), () => this.speak()],
      ...(o.at || []),
    ];
    this.rig();
  }
  private rig() {
    const L = this.L;
    this.bleed(this.tall ? 58 : 60, 'end');
    this.cord = new Cord(26, this.S, [L.C[0], L.C[1] - 60], 700);
    this.cord.floor = L.deck - 9;
  }
  protected laid() {
    this.L = this.tall ? TALL : WIDE;
    this.tally = [];
    this.puff = [];
    this.drops = new Drops();
    this.hands.forEach((h, i) => Object.assign(h, this.placeFor(i)));
    this.rig();
    this.paint();
  }
  /** where the next pair of hands takes hold: how far along the rope, and where the arm comes from */
  private placeFor(i: number): { k: number; f: P2 } {
    const L = this.L,
      k = (this.tall ? [0.41, 0.29, 0.17, 0.05] : [0.55, 0.41, 0.28, 0.15])[i] ?? 0.1;
    return { k, f: this.tall ? [-110 - i * 24, 540 - i * 46] : [(L.C[0] - L.tip[0]) * k + L.tip[0] + (i % 2 ? -60 : 50), 640] };
  }
  /** where the rope leaves the wheel at the end of the boom */
  private get S(): P2 {
    const L = this.L;
    return [L.tip[0] + 4, L.tip[1] - 25 * L.k + this.T * 7];
  }
  private get slack() {
    return this.left - this.D;
  }
  /** 0 at the start, 1 when they are here */
  get k() {
    return clamp(1 - this.D / this.len);
  }
  private get coil() {
    return this.L.R * lerp(0.4, 0.86, 1 - clamp(this.left / (this.len + 5)));
  }
  begin() {
    this.strain = this.drone(
      [
        { f: 74, w: 'sawtooth', v: 0.05, lfo: [7.3, 0.4] },
        { n: 'pink', f: 640, q: 7, v: 0.5, lfo: [11, 0.6] },
        { f: 196, v: 0.09, lfo: [5.1, 0.5] },
      ],
      0.15,
    );
    this.whirr = this.drone([
      { n: 'white', f: 1900, q: 2.4, v: 0.3, lfo: [31, 0.8] },
      { f: 120, w: 'sawtooth', v: 0.05 },
    ]);
    this.cold = this.drone(
      [
        { f: 146.8, v: 0.06, lfo: [0.31, 0.7] },
        { f: 155.6, v: 0.045, lfo: [0.23, 0.8] },
        { n: 'pink', f: 2600, q: 9, v: 0.16, lfo: [0.4, 0.9] },
      ],
      0.6,
    );
    this.hum = this.drone([
      { n: 'brown', f: 120, q: 0.7, v: 0.5 },
      { f: 58, w: 'triangle', v: 0.1 },
    ]);
    this.paint();
    this.tug(3, false, 0.9);
  }
  private go(m: Mode) {
    this.mode = m;
    this.mt = 0;
    if (m === 'snag') {
      this.o.on?.snag?.();
      this.knock(0.9);
    }
  }
  /** n pulls come up the rope. Whoever feels them says so after the last one */
  private tug(n: number, it = false, wait = 0) {
    for (let i = 0; i < n; i++)
      this.jolts.push({ t: wait + i * (it ? 0.31 + 0.12 * (i % 2) : 0.46), it, f: i === n - 1 ? () => this.o.on?.tug?.(n, it) : undefined });
  }
  private speak() {
    this.o.on?.voice?.(this.voiceN++);
    this.dark = 1;
  }
  private loose() {
    this.go('loose');
    this.D -= 17;
  }
  private pullBack() {
    this.go('haul');
    this.o.on?.haul?.(this.haulN++);
  }
  private knock(v = 1) {
    this.jerk = Math.max(this.jerk, v);
    E.shake = Math.max(E.shake, 0.25 * v);
    buzz(60, 0.7 * v);
    snd(
      (d, t) => {
        A.osc(d, t, 96, 0.2, 0.7 * v, { to: 46 });
        A.nz(d, t, 0.05, 0.5 * v, { f: 780, q: 1.2 });
        A.osc(d, t + 0.01, 210, 0.14, 0.1 * v, { w: 'sawtooth', to: 150 });
      },
      { rev: 0.18 },
    );
  }
  /** one tooth of the ratchet. Alone it is a clack; twenty in a second are a purr that people can talk over */
  private tooth() {
    const T = this.T,
      v = lerp(0.95, 0.27, clamp(this.w / 7));
    snd((d, t) => {
      A.nz(d, t, 0.02, 0.34 * v, { f: 2500 - 700 * T, q: 2.4 });
      A.osc(d, t, 640 - 220 * T, 0.035, 0.16 * v, { w: 'square', to: 380 });
      A.osc(d, t, 150, 0.05, 0.22 * v, { to: 90 });
    });
    if (T > 0.5) buzz(12, 0.3);
  }
  /** the other key: rope for them, or his hands */
  private press() {
    if (this.mode === 'home') return this.last('opened');
    if (this.mode === 'free' || this.mode === 'open') return;
    if (!this.asked) {
      /* there is a heap of it on the deck already */
      if (this.mode === 'loose' || (this.slack > 34 && this.mode !== 'two')) {
        this.shiver = 0.15;
        clink(0.5, 640);
        return;
      }
      this.left += 13;
      this.shiver = 0.3;
      snd((d, t) => {
        for (let i = 0; i < 9; i++) A.nz(d, t + i * 0.032, 0.02, 0.24, { f: 1700 + 60 * i, q: 2 });
        A.nz(d, t, 0.34, 0.22, { k: 'pink', f: 900, q: 0.8, a: 0.03 });
      });
      buzz(80, 0.3);
      if (this.mode === 'two') {
        this.D += 6;
        this.o.on?.gave?.();
        this.go('stop');
        this.mt = 3.1;
      }
      return;
    }
    if (this.promptT < 0.6) return;
    this.lets++;
    this.o.on?.let?.(this.lets);
    this.go('free');
    this.promptT = 0;
    if (this.lets < 3)
      snd(
        (d, t) => {
          A.osc(d, t, 330, 0.06, 0.4, { w: 'square', to: 160 });
          A.nz(d, t, 0.05, 0.6, { f: 1500, q: 1.4 });
        },
        { rev: 0.2 },
      );
    else snd((d, t) => A.nz(d, t, 0.3, 0.2, { k: 'pink', f: 420, q: 2.4, a: 0.08 }));
  }
  private last(how: 'opened' | 'held') {
    if (this.mode === 'open') return;
    this.end = how;
    this.go('open');
    this.o.on?.end?.(how);
    snd(
      (d, t) => {
        A.nz(d, t, 0.4, 0.2, { k: 'pink', f: 380, q: 1.6, a: 0.12 });
        A.osc(d, t + 0.5, hz(BELLS[0] - 12), 2.6, 0.12, { w: 'triangle', a: 0.02 });
      },
      { rev: 0.5 },
    );
  }
  robot() {
    const m = this.mode;
    this.hold = this.slack > 1.5 && this.T < 0.55 && m !== 'stop' && m !== 'snag' && m !== 'haul';
    if (m === 'two' && this.mt > 0.7) this.other = true;
    if (m === 'home' && this.mt > 1.4) this.other = true;
  }
  play(dt: number) {
    const L = this.L,
      o = this.o,
      hard = o.hard ?? (settings.story ? 0.65 : 1),
      m = this.mode;
    this.mt += dt;
    if (this.asked || m === 'home') this.promptT += dt;
    /* what is pressed */
    const pr = this.promptBox();
    let wind = this.hold;
    if (this.ptr && pr && this.on(pr[0], pr[1], pr[2], pr[3])) {
      this.other = true;
      wind = this.latch = false;
      this.hatch = 2;
    }
    if (!this.hold && this.hatch === 2) this.hatch = 0;
    if (this.hatch === 2) wind = false;
    if (this.other) this.press();
    if (m === 'free' || m === 'home' || m === 'open' || this.ended) wind = false;
    /* how fast they walk: never quite steady */
    const gait = noise2(this.t * 0.42 * (this.bot ? this.warp : 1) + 3, 1.7),
      help = this.hands.length,
      pace = this.v0 * (1 + 0.16 * help) * clamp(1 + (gait - 0.5) * 2.7 * hard, 0.12, 2) * (this.slack < 6 ? 1.12 : 0.8);
    if (m === 'walk') this.D -= pace * dt;
    if (m === 'walk' && this.slack < 0) this.D -= this.T * 2 * dt;
    if (m === 'haul') this.D += (this.T < 0.72 ? 2.4 : 0.1) * dt;
    /* the winch */
    const top = this.v0 * (2.1 + 0.3 * help),
      want = wind ? top * (1 - 0.8 * clamp(this.T)) : 0;
    this.w = damp(this.w, want, wind ? 6 : 26, dt);
    if (m === 'free' && this.lets < 3) {
      const cut = this.lets === 1 ? 1.15 : 0.6;
      if (this.mt < cut) {
        this.w = damp(this.w, -58, 5, dt);
        /* never back past halfway */
        const room = this.len * (1 - (o.voiceAt ?? 0.5)) - this.D;
        if (room > 0) this.D += Math.min(room, Math.abs(Math.min(0, this.w)) * dt * 0.92);
      } else {
        this.w = 0;
        this.caught();
      }
    } else if (m === 'free' && this.mt > 1.5) this.caught();
    const p0 = this.ph;
    this.left = Math.max(this.k > 0.995 ? 0 : 1, this.left - this.w * dt);
    this.ph += ((this.w * dt) / 3.1) * TAU;
    if (this.w > 0 && Math.floor((this.ph / TAU) * 9) !== Math.floor((p0 / TAU) * 9)) this.tooth();
    if (wind) this.wound += dt;
    /* how hard it is */
    const pullT = this.jerk * 0.5,
      base = m === 'loose' ? 0.02 : 0.1 + 0.04 * Math.sin(this.t * 1.7),
      hardT = clamp(base + clamp(-this.slack) * 0.24 + clamp(-this.slack - 1, 0, 9) * 0.2 + pullT, 0, wind ? 1.2 : 0.8);
    this.T = damp(this.T, hardT, hardT > this.T ? 11 : 6, dt);
    if (this.slack < -3.4) this.left = this.D - 3.4;
    this.jerk = Math.max(0, this.jerk - dt * 5);
    if (this.T > 0.84 && wind) {
      this.bad += dt;
      E.shake = Math.max(E.shake, 0.22);
      if (this.bad > 0.95 / Math.sqrt(hard)) this.slip();
    } else this.bad = Math.max(0, this.bad - dt * 1.6);
    /* things that happen */
    if (m === 'stop' && this.mt > 4.6) {
      this.tug(3);
      this.go('walk');
    }
    if (m === 'two') {
      if (this.mt > 7 && this.mt < 7 + dt * 1.5) this.tug(2);
      if (this.mt > 13) this.go('walk');
    }
    if (m === 'snag') {
      if (wind && this.T > 0.5) this.mt = Math.max(0.2, this.mt - dt * 2);
      if (this.mt > 2.8) {
        this.D -= 15;
        this.go('walk');
        this.knock(0.7);
        this.shiver = 0.6;
        snd((d, t) => A.osc(d, t, 190, 0.9, 0.24, { w: 'sawtooth', to: 118 }), { rev: 0.4 });
        o.on?.free?.();
      }
    }
    if (m === 'loose' && this.slack < 2.5) {
      this.go('cold');
      this.jerk = 0.8;
      this.speak();
    }
    if (m === 'cold') {
      if (this.mt > 1.6 && !this.asked) {
        this.asked = true;
        this.promptT = 0;
        snd((d, t) => A.osc(d, t, 660, 0.09, 0.12, { w: 'triangle' }));
      }
      if (this.mt > 6.4) {
        this.tug(3);
        this.go('walk');
      }
    }
    if (m === 'haul' && this.mt > 5.4) {
      this.D -= 8;
      this.go('walk');
      this.shiver = 0.4;
    }
    if (m === 'home') {
      if (o.release === false) this.last('held');
      else if (this.mt > 14) this.last('held');
    }
    if (m === 'open') {
      this.openR = Math.min(1, this.openR + dt * (this.end === 'held' ? 0.5 : 0.9));
      this.openL = Math.min(1, this.openL + dt * 0.75);
      if (this.mt > 4.4) this.win({ secs: this.t, lets: this.lets, slips: this.slips, end: this.end }, 0.1);
    } else if (m === 'free') {
      const q = this.lets < 3 ? 1 : 0.34 * Math.sin(clamp(this.mt / 1.5) * PI);
      this.openR = damp(this.openR, q, 22, dt);
      this.openL = damp(this.openL, q, 22, dt);
    } else {
      this.openR = damp(this.openR, 0, 14, dt);
      this.openL = damp(this.openL, wind ? 0.12 : 0, 12, dt);
    }
    if (m === 'walk' || m === 'loose')
      this.plan.forEach(([k, f], i) => {
        if (this.done.has(i) || this.mode !== m || this.k < k) return;
        this.done.add(i);
        f();
      });
    if ((m === 'walk' || m === 'stop') && this.D < 5 && this.left < 9) {
      this.D = 0;
      this.go('home');
      this.promptT = 0;
      o.on?.home?.();
      this.knock(0.8);
    }
    while (this.marks.length && this.left < this.marks[0]) {
      const f = this.marks.shift()!;
      o.on?.mark?.(f);
      snd((d, t) => {
        A.nz(d, t, 0.05, 0.12, { f: 3400, q: 0.8, a: 0.01 });
        A.osc(d, t, 520, 0.06, 0.06, { w: 'triangle' });
      });
    }
    /* more hands */
    if (this.handT > 0 && m !== 'home' && m !== 'open') {
      this.handT -= dt;
      const l = o.helpers ?? ['gil', 'vic', 'dez', 'toby'];
      if (this.handT <= 0 && this.hands.length < l.length) {
        const i = this.hands.length,
          h = l[i];
        this.hands.push({ h: typeof h === 'string' ? HANDS[h] || HANDS.gil : h, ...this.placeFor(i), t: 0 });
        this.handT = 2.3;
        this.shiver = 0.3;
        buzz(40, 0.4);
        snd((d, t) => {
          A.nz(d, t, 0.07, 0.3, { k: 'pink', f: 500, q: 1 });
          A.osc(d, t, 120, 0.09, 0.3, { to: 70 });
        });
        o.on?.hands?.(i + 1);
      }
    }
    for (const h of this.hands) h.t = Math.min(1, h.t + dt * 3);
    /* pulls on their way up */
    for (const j of this.jolts) {
      j.t -= dt;
      if (j.t <= 0) {
        this.knock(j.it ? 0.55 : 0.85);
        j.f?.();
        const i = this.tally.length ? this.tally.filter((q) => q.t < 1.2).length : 0,
          at = L.tal;
        this.tally.push({ x: at[0] + i * 34 * L.k, y: at[1], a: (this.rnd() - 0.5) * 0.24, t: 0, it: j.it });
        for (let q = 1; q < 9; q++) this.cord.kick(q, -230 * L.k * L.k, -520 * L.k * L.k * (1 - q / 10));
        for (let q = 0; q < 5; q++) this.drops.add(this.S[0] + this.rnd.r(-40, 200), this.S[1] + 6, this.rnd.r(-60, 60), this.rnd.r(-160, 0));
      }
    }
    this.jolts = this.jolts.filter((j) => j.t > 0);
    for (const q of this.tally) q.t += dt;
    this.tally = this.tally.filter((q) => q.t < 3.4);
    this.feel(dt, wind);
  }
  private caught() {
    this.go('walk');
    this.knock(0.8);
    this.shiver = 1;
    this.promptT = 0;
    if (this.lets < 3) {
      this.T = 0.75;
      E.shake = 0.9;
      buzz(260, 1);
      for (let i = 0; i < 9; i++) this.smoke.push({ x: this.rnd.r(-20, 20), y: this.rnd.r(-10, 10), t: -i * 0.05, r: this.rnd.r(8, 18) });
      snd(
        (d, t) => {
          A.nz(d, t, 0.24, 0.4, { k: 'pink', f: 1500, to: 500, q: 1.4 });
          A.osc(d, t, 82, 0.4, 0.62, { to: 34 });
          A.osc(d, t + 0.04, 246, 0.5, 0.2, { w: 'sawtooth', to: 140 });
        },
        { rev: 0.25 },
      );
      /* it was not the rope that wanted that */
      this.tug(3, false, 0.75);
    }
    this.o.on?.caught?.(this.lets);
  }
  private slip() {
    this.latch = false;
    this.bad = 0;
    this.slips++;
    this.left += 12;
    this.w = -10;
    this.T = 0.2;
    this.shiver = 1;
    E.shake = 0.9;
    buzz(180, 0.9);
    this.fibres.push({ x: this.rnd.r(0.08, 0.9), a: this.rnd.r(-1, 1), l: this.rnd.r(16, 34) });
    A.sfx('twang', { v: 0.7 });
    snd((d, t) => {
      for (let i = 0; i < 6; i++) A.nz(d, t + i * 0.045, 0.02, 0.5, { f: 1900 - i * 120, q: 2 });
      A.osc(d, t, 300, 0.1, 0.4, { w: 'square', to: 110 });
    });
    this.o.on?.slip?.(this.slips);
  }
  /** everything that is only there to be seen and heard */
  private feel(dt: number, wind: boolean) {
    const L = this.L,
      T = this.T,
      S = this.S,
      c = this.cord,
      free = this.mode === 'free' && this.lets < 3,
      quiet = this.k > (this.o.voiceAt ?? 0.5) - 0.045 && !this.hands.length && this.mode !== 'home' && this.mode !== 'open';
    this.dark = damp(this.dark, quiet ? 0.62 : 0, quiet ? 0.5 : 0.8, dt);
    this.frost = damp(this.frost, this.asked && this.mode !== 'open' ? clamp(this.voiceN * 0.2) * (this.hands.length ? 0.35 : 1) : 0, 0.5, dt);
    this.heat = damp(this.heat, this.hands.length ? 1 : 0, 0.9, dt);
    this.still = damp(this.still, this.mode === 'open' ? 1 : 0, 1, dt);
    this.shiver = Math.max(0, this.shiver - dt * 1.6);
    if (!E.draw) return;
    this.strain.set(this.ended ? 0 : 0.38 * smooth(0.36, 0.95, T) + 0.35 * this.shiver, 0.8 + 0.62 * T);
    this.whirr.set(free ? 0.75 * clamp(-this.w / 40) : 0, 0.6 + clamp(-this.w / 58) * 0.9, 0.04);
    this.cold.set(quiet && this.asked ? 0.32 : 0, 1, 0.8);
    this.hum.set(wind ? 0.3 : 0.05, 0.85 + 0.4 * clamp(this.w / 9), 0.1);
    if (T > 0.6 && (this.creak -= dt) < 0) {
      this.creak = this.rnd.r(0.12, 0.6);
      const f = this.rnd.r(120, 260);
      snd((d, t) => A.osc(d, t, f, this.rnd.r(0.06, 0.2), 0.09 * T, { w: 'sawtooth', to: f * this.rnd.r(0.8, 1.3) }), { rev: 0.2 });
    }
    /* the rope hangs in proportion to the slack */
    const e: P2 = [L.C[0] + 6, L.C[1] - this.coil],
      dist = Math.hypot(e[0] - S[0], e[1] - S[1]),
      s = this.mode === 'open' ? 30 : Math.max(0, this.slack);
    c.pins.set(0, S);
    c.pins.set(c.n - 1, e);
    c.len = damp(c.len, dist + (3 + Math.min(s, 34) * 5.2) * L.k - T * 9 - this.jerk * 16, 16, dt);
    c.step(dt);
    if ((this.drip -= dt) < 0) {
      this.drip = this.rnd.r(0.12, 0.7) / (1 + (wind ? 2.5 : 0));
      const p = c.at(this.rnd.r(0, 0.5));
      this.drops.add(p[0], p[1] + 8, 0, 0, this.rnd.r(1.4, 2.8));
    }
    this.drops.step(dt, L.deck + 6);
    if ((this.breath -= dt) < 0) {
      this.breath = wind ? 1.5 : 2.6;
      for (let i = 0; i < 8; i++)
        this.puff.push({
          x: L.W + 20 + this.rnd.r(-10, 16),
          y: (this.tall ? 170 : 92) + this.rnd.r(-12, 12),
          t: -i * 0.07,
          r: this.rnd.r(16, 34) * L.k,
        });
    }
    for (const q of this.smoke) q.t += dt;
    for (const q of this.puff) q.t += dt;
    this.smoke = this.smoke.filter((q) => q.t < 1.5);
    this.puff = this.puff.filter((q) => q.t < 2);
  }
  /** where the prompt stands: [x, y, w, h] */
  private promptBox(): [number, number, number, number] | null {
    const on = this.mode === 'two' || ((this.asked || this.mode === 'home') && this.mode !== 'open' && this.mode !== 'free');
    if (!on) return null;
    const h = this.tall ? 64 : 62,
      s = this.asked || this.mode === 'home' ? (this.o.letGo ?? 'Let go') : (this.o.give ?? 'Give rope'),
      w = s.length * h * 0.31 + h * 1.6;
    return this.tall ? [(this.W - w) / 2 + 62, 22, w, h] : [600 - w / 2, 12, w, h];
  }

  // ---------- the picture
  private paint() {
    const L = this.L,
      { W, H } = L,
      k = L.k,
      green = '#2f5a4a',
      [cx, cy] = L.C;
    this.back = bake(W, H, (g) => {
      /* the boom */
      const bx = cx - L.R * 1.62,
        by = L.deck + 4,
        [tx, ty] = L.tip,
        a = Math.atan2(ty - by, tx - bx),
        n = Math.hypot(tx - bx, ty - by),
        w0 = 27 * k,
        w1 = 15 * k;
      g.save();
      g.translate(bx, by);
      g.rotate(a);
      line(g, [-30, -w0], [n + 12, -w1], [n + 12, w1], [-30, w0]);
      g.closePath();
      g.fillStyle = grad(g, 0, -w0, 0, w0, [0, tone(green, -0.42)], [0.55, tone(green, 0.04)], [0.8, tone(green, 0.26)], [1, tone(green, -0.2)]);
      g.fill();
      g.strokeStyle = '#0c1613';
      g.lineWidth = 3.4;
      g.stroke();
      g.save();
      g.clip();
      grain(g, -30, -w0, n + 50, w0 * 2, 700, 0.16);
      const r = rng(4);
      for (let i = 0; i < 26; i++) {
        g.fillStyle = `rgba(96,52,26,${0.2 + 0.4 * r()})`;
        g.beginPath();
        g.ellipse(r() * n, (r() - 0.5) * w0 * 2, 2 + r() * 9, 1 + r() * 3, r(), 0, TAU);
        g.fill();
      }
      g.restore();
      g.strokeStyle = '#e0a030';
      g.lineWidth = 2;
      line(g, [0, -w0 * 0.62], [n - 14, -w1 * 0.55]);
      g.stroke();
      /* lettering, upside up although the boom points the other way */
      g.save();
      g.translate(n * (this.tall ? 0.46 : 0.5), w0 * 0.08);
      g.rotate(PI);
      g.fillStyle = '#f3e4bd';
      g.font = `400 ${26 * k}px ${CAP}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.globalAlpha = 0.86;
      g.fillText('Maki Towing', 0, 0);
      g.restore();
      for (const q of [0.12, 0.86]) screwHead(g, n * q, 0, 5 * k);
      g.restore();
      /* deck: tread plate on top, painted front */
      const x0 = L.tail;
      g.fillStyle = '#0f1513';
      g.fillRect(x0, L.deck, W - x0, H - L.deck);
      brushed(g, x0, L.deck, W - x0, 20 * k, '#5d6660', 9);
      g.fillStyle = 'rgba(20,24,22,.5)';
      for (let i = 0; i < (W - x0) / 17; i++) {
        g.save();
        g.translate(x0 + 8 + i * 17, L.deck + 6 + (i % 2) * 7);
        g.rotate(i % 2 ? 0.35 : -0.35);
        g.fillRect(-6, -1.3, 12, 2.6);
        g.restore();
      }
      g.strokeStyle = 'rgba(232,240,230,.45)';
      g.lineWidth = 1.6;
      line(g, [x0, L.deck], [W, L.deck]);
      g.stroke();
      /* the frame the drum sits in */
      line(g, [cx - 26 * k, cy - 20], [cx + 26 * k, cy - 20], [cx + L.R * 0.98, L.deck + 2], [cx - L.R * 0.98, L.deck + 2]);
      g.closePath();
      g.fillStyle = grad(g, cx - L.R, 0, cx + L.R, 0, [0, tone(green, -0.5)], [0.6, tone(green, -0.12)], [1, tone(green, -0.44)]);
      g.fill();
      g.strokeStyle = '#0a120f';
      g.lineWidth = 3.4;
      g.stroke();
      for (const q of [-0.7, 0.7]) screwHead(g, cx + L.R * q, L.deck - 12 * k, 6.5 * k);
    });
    this.front = bake(W, H, (g) => {
      const x0 = L.tail,
        y = L.deck + 20 * k;
      g.fillStyle = grad(g, 0, y, 0, H, [0, tone(green, -0.12)], [0.3, tone(green, -0.34)], [1, tone(green, -0.7)]);
      g.fillRect(x0, y, W - x0, H - y);
      grain(g, x0, y, W - x0, H - y, 1500, 0.12, 8);
      g.fillStyle = 'rgba(0,0,0,.45)';
      g.fillRect(x0, y, W - x0, 3);
      g.strokeStyle = '#e0a030';
      g.globalAlpha = 0.8;
      g.lineWidth = 2.4;
      line(g, [x0 + 10, y + 12 * k], [W, y + 12 * k]);
      g.stroke();
      g.globalAlpha = 1;
      if (!this.tall)
        for (const q of [x0 + 26]) {
          rr(g, q - 10, y + 24, 20, 30, 4);
          g.fillStyle = '#6d1a12';
          g.fill();
          g.fillStyle = 'rgba(255,150,120,.4)';
          g.fillRect(q - 7, y + 27, 5, 24);
        }
      const code = this.o.code ?? ['stop', 'rope', 'home'];
      code.forEach((c, i) => {
        if (this.tall) tape(g, 172 + i * 116, y + 34, 108, 32, (i - 1) * 0.014, `${i + 1}  ${c}`, { size: 20, seed: i + 3 });
        else
          tape(g, x0 + 120 + i * 150, y + (this.fs(16) > 20 ? 28 : 34), 136, 33, [-0.02, 0.013, -0.01][i], `${i + 1}  ${c}`, {
            size: 23,
            seed: i + 3,
          });
      });
    });
    const R = L.R;
    this.flange = bake(R * 2 + 8, R * 2 + 8, (g) => {
      const c = R + 4;
      g.translate(c, c);
      g.beginPath();
      g.arc(0, 0, R, 0, TAU);
      for (let i = 0; i < 5; i++) {
        const a0 = (i / 5) * TAU + 0.2,
          a1 = ((i + 1) / 5) * TAU - 0.2,
          r0 = R * 0.34,
          r1 = R * 0.8;
        g.moveTo(Math.cos(a1) * r1, Math.sin(a1) * r1);
        g.arc(0, 0, r1, a1, a0, true);
        g.lineTo(Math.cos(a0 + 0.14) * r0, Math.sin(a0 + 0.14) * r0);
        g.arc(0, 0, r0, a0 + 0.14, a1 - 0.14);
        g.closePath();
      }
      g.fillStyle = grad(g, -R, -R, R, R, [0, '#f0bd55'], [0.5, '#c98a28'], [1, '#7a4c12']);
      g.fill('evenodd');
      g.strokeStyle = '#2a1a08';
      g.lineWidth = 2.6;
      g.stroke();
      g.save();
      g.clip('evenodd');
      const r = rng(12);
      for (let i = 0; i < 150; i++) {
        g.fillStyle = r() < 0.6 ? `rgba(60,34,14,${0.5 * r()})` : `rgba(255,236,180,${0.4 * r()})`;
        const a = r() * TAU,
          d = R * (0.3 + 0.7 * r());
        g.beginPath();
        g.ellipse(Math.cos(a) * d, Math.sin(a) * d, 1 + r() * 5, 0.8 + r() * 2, a + PI / 2, 0, TAU);
        g.fill();
      }
      g.restore();
      g.strokeStyle = 'rgba(255,240,200,.5)';
      g.lineWidth = 1.6;
      g.beginPath();
      g.arc(0, 0, R - 3, PI * 1.05, PI * 1.6);
      g.stroke();
      for (let i = 0; i < 5; i++) screwHead(g, Math.cos((i / 5) * TAU) * R * 0.89, Math.sin((i / 5) * TAU) * R * 0.89, 4.6 * k);
    });
    const q = R * 0.36;
    this.gear = bake(q * 2 + 6, q * 2 + 6, (g) => {
      g.translate(q + 3, q + 3);
      g.beginPath();
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * TAU;
        g.lineTo(Math.cos(a) * q, Math.sin(a) * q);
        g.lineTo(Math.cos(a + 0.05) * q * 0.8, Math.sin(a + 0.05) * q * 0.8);
      }
      g.closePath();
      g.fillStyle = grad(g, -q, -q, q, q, [0, '#c9cdc6'], [0.5, '#80867f'], [1, '#3f4541']);
      g.fill();
      g.strokeStyle = '#14100c';
      g.lineWidth = 2.2;
      g.stroke();
      g.strokeStyle = 'rgba(0,0,0,.3)';
      for (const s of [0.66, 0.5]) {
        g.beginPath();
        g.arc(0, 0, q * s, 0, TAU);
        g.stroke();
      }
    });
    const m = L.arm;
    this.crank = bake(m + 60, 60, (g) => {
      const y = 30;
      g.beginPath();
      g.moveTo(24, y - 19 * k);
      g.bezierCurveTo(m * 0.3, y - 17 * k, m * 0.7, y - 11 * k, 24 + m, y - 13 * k);
      g.arc(24 + m, y, 13 * k, -PI / 2, PI / 2);
      g.bezierCurveTo(m * 0.7, y + 11 * k, m * 0.3, y + 17 * k, 24, y + 19 * k);
      g.arc(24, y, 19 * k, PI / 2, PI * 1.5);
      g.closePath();
      g.fillStyle = grad(g, 0, y - 18 * k, 0, y + 18 * k, [0, '#d3d6cf'], [0.35, '#8b918a'], [1, '#3c423e']);
      g.fill();
      g.strokeStyle = '#120e0a';
      g.lineWidth = 3;
      g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.4)';
      g.lineWidth = 1.6;
      line(g, [40, y - 12 * k], [m * 0.9, y - 7 * k]);
      g.stroke();
      screwHead(g, 24, y, 11 * k, '#a8aca4');
    });
  }
  draw(g: G) {
    const L = this.L,
      { H } = L,
      kk = L.k,
      [cx, cy] = L.C,
      S = this.S,
      T = this.T,
      t = this.t,
      run = -this.left * 80 * kk,
      wet = 0.6;
    g.save();
    put(g, this.back, 0, 0);
    /* the rope that goes down into the dark */
    const sw = 6 * Math.sin(t * 0.9) * (1 - T),
      dn: P2[] = [];
    for (let i = 0; i <= 14; i++) {
      const q = i / 14,
        ex = this.tall ? -30 : -40,
        ey = H - (this.tall ? 170 : 40);
      dn.push(
        q < 0.18
          ? [L.tip[0] - 25 * kk * Math.sin((q / 0.18) * (PI / 2)) + 4, L.tip[1] + T * 7 - 25 * kk * Math.cos((q / 0.18) * (PI / 2))]
          : [
              lerp(L.tip[0] - 25 * kk + 4, ex, (q - 0.18) / 0.82) + (sw - 26 * (1 - T)) * Math.sin(((q - 0.18) / 0.82) * PI),
              lerp(L.tip[1] + T * 7, ey, (q - 0.18) / 0.82) + T * 2.4 * Math.sin(t * 130 + i),
            ],
      );
    }
    ropeAlong(g, dn, L.rope, { run: -run, wet });
    /* the wheel it runs over */
    const whx = L.tip[0] + 4,
      why = L.tip[1] + T * 7,
      wr = 19 * kk;
    g.fillStyle = '#15201c';
    g.beginPath();
    g.arc(whx, why, 28 * kk, 0, TAU);
    g.fill();
    g.save();
    g.translate(whx, why);
    g.rotate((-this.left * 80) / 25);
    g.fillStyle = '#7d847c';
    g.beginPath();
    g.arc(0, 0, wr, 0, TAU);
    g.fill();
    g.strokeStyle = '#1a1712';
    g.lineWidth = 2.4;
    g.stroke();
    for (let i = 0; i < 3; i++) {
      g.rotate(TAU / 3);
      g.fillStyle = '#2a2f2b';
      g.beginPath();
      g.arc(wr * 0.52, 0, wr * 0.22, 0, TAU);
      g.fill();
    }
    g.restore();
    /* rope on the drum */
    const rc = this.coil;
    g.fillStyle = '#3b2c18';
    g.beginPath();
    g.arc(cx, cy, rc + 2, 0, TAU);
    g.fill();
    g.save();
    g.translate(cx, cy);
    g.rotate(this.ph);
    g.lineWidth = 9.5 * kk;
    for (let r = rc - 4 * kk, i = 0; r > 22 * kk; r -= 10.5 * kk, i++) {
      g.strokeStyle = i % 2 ? '#9b7f4e' : '#ab8d58';
      g.setLineDash([]);
      g.beginPath();
      g.arc(0, 0, r, 0, TAU);
      g.stroke();
      g.strokeStyle = 'rgba(40,24,8,.6)';
      g.setLineDash([2.4, 7]);
      g.beginPath();
      g.arc(0, 0, r, i, TAU + i);
      g.stroke();
    }
    g.setLineDash([]);
    g.restore();
    /* the rope */
    const amp = (T > 0.45 ? (T - 0.45) * 7 : 0) + this.shiver * 5,
      p = this.cord.pts(amp, t);
    g.save();
    g.globalAlpha = 0.3;
    g.strokeStyle = '#000';
    g.lineWidth = L.rope * 0.8;
    g.lineCap = 'round';
    line(g, [S[0] + 60, L.deck + 9], [L.C[0] - L.R, L.deck + 9]);
    if (T < 0.4 && !this.tall) g.stroke();
    g.restore();
    ropeAlong(g, p, L.rope, { run, wet });
    this.trim(g, p);
    /* drum front */
    g.save();
    g.translate(cx, cy);
    g.rotate(this.ph);
    put(g, this.flange, -this.flange.w / 2, -this.flange.h / 2);
    put(g, this.gear, -this.gear.w / 2, -this.gear.h / 2);
    g.restore();
    /* the pawl that keeps what he has won */
    const free = this.mode === 'free' && this.lets < 3,
      step = ((this.ph / TAU) * 18) % 1,
      lift = free ? 0.5 : 0.16 * Math.abs(step),
      gr = L.R * 0.36;
    g.save();
    g.translate(cx - gr * 1.7, cy - gr * 1.25);
    g.rotate(0.72 - lift);
    g.fillStyle = grad(g, 0, -8, 0, 8, [0, '#e8ebe2'], [1, '#5b625d']);
    g.beginPath();
    g.moveTo(-6, -9 * kk);
    g.lineTo(gr * 1.02, -5 * kk);
    g.lineTo(gr * 1.14, 7 * kk);
    g.lineTo(-6, 9 * kk);
    g.closePath();
    g.fill();
    g.strokeStyle = '#120e0a';
    g.lineWidth = 2.4;
    g.stroke();
    screwHead(g, 0, 0, 8 * kk, '#c23c22');
    g.restore();
    put(g, this.front, 0, 0);
    this.ladder(g);
    /* who is holding it */
    const jy = this.jerk * 5;
    for (const h of this.hands) {
      const a = this.cord.at(h.k),
        q = 1 - Math.pow(1 - h.t, 3),
        o = this.mode === 'open' ? this.openL : 0;
      grip(
        g,
        a[0],
        a[1] - jy + (1 - q) * 260 + o * 26,
        a[2],
        this.tall ? { ...h.h, size: (h.h.size ?? 1) * 0.72 } : h.h,
        [h.f[0], h.f[1] + (1 - q) * 200],
        { open: Math.max(1 - q, o) },
      );
    }
    const lh = this.cord.at(L.lk),
      li = this.openL,
      who = HANDS[this.o.who ?? 'ray'] || HANDS.ray,
      hs = (h: HandLook) => ({ ...h, size: (h.size ?? 1) * (this.tall ? 0.84 : 1.02) });
    grip(g, lh[0], lh[1] - jy * 1.2 + li * 34 * (this.mode === 'open' ? 1 : 0.7), lh[2], hs(who), L.lf as P2, { open: li });
    /* the crank, and the hand on it */
    const ca = this.ph,
      hx = cx + Math.cos(ca) * L.arm,
      hy = cy + Math.sin(ca) * L.arm;
    g.save();
    g.translate(cx, cy);
    g.rotate(ca);
    put(g, this.crank, -24, -30);
    g.restore();
    const ox = this.openR,
      off = this.mode === 'open' || free ? ox * 56 * kk : ox * 6,
      px = hx + off * 0.8,
      py = hy + off * 0.7,
      fr = L.sh as P2,
      ha = Math.atan2(fr[1] - py, fr[0] - px) - PI / 2;
    g.save();
    g.translate(hx, hy);
    g.rotate(ha);
    rr(g, -44 * kk, -12 * kk, 88 * kk, 24 * kk, 10 * kk);
    g.fillStyle = grad(g, 0, -12, 0, 12, [0, '#b9793f'], [0.5, '#8a5226'], [1, '#4c2a10']);
    g.fill();
    g.strokeStyle = '#1c0f06';
    g.lineWidth = 2.6;
    g.stroke();
    g.strokeStyle = 'rgba(255,220,170,.35)';
    g.lineWidth = 2;
    line(g, [-36 * kk, -6 * kk], [36 * kk, -6 * kk]);
    g.stroke();
    g.restore();
    grip(g, px, py, ha, hs(who), fr, { open: ox });
    /* his breath, and what the rope did to the gloves */
    for (const q of this.puff) {
      if (q.t < 0) continue;
      const a = smooth(0, 0.3, q.t) * (1 - q.t / 2);
      g.save();
      g.translate(q.x - (1 - Math.exp(-q.t * 1.6)) * 170 * kk, q.y - q.t * 16 + 5 * Math.sin(q.t * 3 + q.x));
      g.scale(1.9, 0.75);
      glowAt(g, 0, 0, q.r * (1.1 + q.t * 1.8), '#dfe6e2', 0.06 * a);
      g.restore();
    }
    for (const q of this.smoke) {
      if (q.t < 0) continue;
      glowAt(g, lh[0] + q.x, lh[1] + q.y - q.t * 70, q.r * (1 + q.t * 2.4), '#e8ece6', 0.2 * (1 - q.t / 1.5));
    }
    this.drops.draw(g);
    this.light(g);
    g.restore();
    this.over(g, p);
  }
  /** tape marks, loose fibres, frost, the knot */
  private trim(g: G, p: P2[]) {
    const kk = this.L.k,
      span = 9.4,
      lab = (f: number, txt: string, red = false) => {
        if (f < -0.01 || f > 1) return;
        const q = this.cord.at(f);
        g.save();
        g.translate(q[0], q[1]);
        g.rotate(q[2]);
        g.fillStyle = red ? '#c8502f' : '#ead9a6';
        rr(g, -10 * kk, -11 * kk, 20 * kk, 22 * kk, 3);
        g.fill();
        g.strokeStyle = '#33200e';
        g.lineWidth = 2;
        g.stroke();
        g.rotate(-q[2] + 0.12 * Math.sin(this.t * 5 + f * 9) + this.w * 0.03);
        if (txt) {
          const s = this.fs(24 * kk + 2),
            w = s * 2.1,
            h = s * 1.35;
          tape(g, 0, 14 * kk + h / 2, w, h, 0, txt, { size: s, seed: 5 });
        }
        g.restore();
      };
    const f0 = Math.ceil(this.left / 50) * 50;
    for (const m of [f0, f0 + 50]) if (m < this.len) lab((m - this.left) / span, String(m));
    /* the end that somebody tied by hand comes in last */
    if (this.left < 14 || this.mode === 'home' || this.mode === 'open') {
      const q = this.cord.at(clamp((9 - this.left) / 30, 0.02, 0.3));
      g.save();
      g.translate(q[0], q[1]);
      g.rotate(q[2]);
      for (const [x, y, a, r] of [
        [-8, 0, 1.2, 15],
        [8, -2, -0.9, 15],
        [0, 3, 0.2, 17],
      ]) {
        const ring: P2[] = [];
        for (let i = 0; i <= 12; i++) {
          const b = (i / 12) * TAU;
          ring.push([
            x * kk + Math.cos(b) * r * 1.15 * kk * Math.cos(a) - Math.sin(b) * r * 0.6 * kk * Math.sin(a),
            y * kk + Math.cos(b) * r * 1.15 * kk * Math.sin(a) + Math.sin(b) * r * 0.6 * kk * Math.cos(a),
          ]);
        }
        ropeAlong(g, ring, this.L.rope * 0.92, { wet: 0.8 });
      }
      ropeAlong(
        g,
        [
          [14 * kk, 6 * kk],
          [26 * kk, 22 * kk],
          [30 * kk, 40 * kk],
        ],
        this.L.rope * 0.9,
      );
      g.fillStyle = '#c8402c';
      rr(g, 23 * kk, 36 * kk, 15 * kk, 15 * kk, 3);
      g.fill();
      g.restore();
    }
    g.lineCap = 'round';
    for (const f of this.fibres) {
      const q = this.cord.at(f.x);
      g.strokeStyle = '#d9c08a';
      g.lineWidth = 2;
      for (let i = -1; i < 2; i++) {
        g.beginPath();
        g.moveTo(q[0] + i * 3, q[1]);
        g.quadraticCurveTo(q[0] + f.a * 8 + i * 9, q[1] - f.l * 0.7, q[0] + f.a * 18 + i * 12, q[1] - f.l * (0.6 + 0.2 * Math.sin(this.t * 3 + i)));
        g.stroke();
      }
    }
    if (this.frost > 0.03) {
      const r = rng(21),
        n = this.tall ? 90 : 190;
      for (let i = 0; i < n; i++) {
        const u = r(),
          v = r(),
          s = r();
        if (u > this.frost) continue;
        const q = this.cord.at(u);
        g.globalAlpha = 0.85 * smooth(0, 0.2, this.frost - u);
        g.fillStyle = s < 0.3 ? '#ffffff' : '#cfeeea';
        const y = (v - 0.72) * this.L.rope;
        g.beginPath();
        g.arc(q[0] - Math.sin(q[2]) * y, q[1] + Math.cos(q[2]) * y, 0.8 + s * 2.1, 0, TAU);
        g.fill();
      }
      g.globalAlpha = 1;
    }
  }
  /** the feet, written along the edge of the deck and crossed off as they come in */
  private ladder(g: G) {
    const L = this.L,
      s = this.fs(this.tall ? 17 : 16.5),
      n = Math.ceil(this.len / 50),
      x0 = this.tall ? 128 : L.tail + 66,
      x1 = this.tall ? L.W - 26 : 712,
      y = L.H - (this.tall ? 20 : s > 20 ? 7 : 11),
      cur = Math.ceil(this.left / 50) * 50;
    g.textAlign = 'center';
    g.font = `400 ${s}px ${PM}`;
    for (let i = 0; i < n; i++) {
      const v = this.len - i * 50,
        x = lerp(x0, x1, n > 1 ? i / (n - 1) : 0),
        past = this.left < v - 0.5,
        now = v === cur || (!i && this.left >= this.len);
      if ((this.tall || s > 20) && n > 7 && i % 2) continue;
      g.fillStyle = past ? 'rgba(240,226,190,.32)' : now ? '#fff2cf' : 'rgba(240,226,190,.74)';
      g.fillText(String(v), x, y);
      if (past) {
        g.strokeStyle = 'rgba(200,80,47,.85)';
        g.lineWidth = 3;
        g.lineCap = 'round';
        line(g, [x - s * 0.8, y - s * 0.12 + (i % 2) * 3], [x + s * 0.8, y - s * 0.5 - (i % 3) * 2]);
        g.stroke();
      }
    }
  }
  /** one light over everything: amber from the truck, green from below, white when the cars come */
  private light(g: G) {
    const { W, H } = this.L,
      d = this.dark,
      fl = 0.94 + 0.06 * Math.sin(this.t * 9.3) * Math.sin(this.t * 3.1);
    const m = 1 - 0.8 * this.heat;
    g.save();
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = grad(
      g,
      0,
      H,
      W,
      0,
      [0, `rgba(8,26,30,${(0.5 + 0.2 * d) * m})`],
      [0.4, `rgba(12,14,26,${(0.3 + 0.36 * d) * m})`],
      [1, `rgba(40,16,4,${(0.04 + 0.4 * d) * m})`],
    );
    g.fillRect(0, 0, W, H);
    glowAt(g, W * 0.94, H * 0.06, W * 0.62, LAMP, 0.3 * fl * (1 - 0.8 * d));
    /* what is down there gets nearer */
    glowAt(g, 0, H * 0.92, W * (0.34 + 0.2 * d), '#5fd6c0', (0.14 + 0.4 * d) * m);
    if (this.heat > 0.01) glowAt(g, W * 1.02, H * 0.1, W * 0.9, '#ffe9bd', 0.3 * this.heat);
    g.restore();
    /* no hard edges against the lake */
    g.save();
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = grad(g, 0, 0, this.tall ? 26 : 70, 0, [0, 'rgba(0,0,0,1)'], [1, 'rgba(0,0,0,0)']);
    g.fillRect(0, 0, 70, H);
    g.restore();
  }
  /** what is only there for you: chalk, prompts, a moth */
  private over(g: G, _p: P2[]) {
    const L = this.L,
      t = this.t;
    /* moths, as long as the light is a real one */
    const ma = 1 - smooth(0.1, 0.4, this.dark);
    for (let i = 0; i < 3; i++) {
      const a = t * (0.9 + i * 0.23) + i * 2.1,
        x = L.W - (this.tall ? 70 : 170) + Math.cos(a) * (60 + i * 26) + Math.sin(a * 2.7) * 18,
        y = 46 + Math.sin(a * 1.3) * (26 + i * 8);
      g.globalAlpha = ma * 0.9;
      if (ma > 0.02 && this.still < 0.02) moth(g, x, y, 0.95 * L.k + 0.1, Math.abs(Math.sin(t * 21 + i)), a);
    }
    g.globalAlpha = 1;
    /* and one that comes to sit on his glove when it is over */
    if (this.still > 0.05) {
      const q = this.cord.at(L.lk),
        k = smooth(0.05, 0.75, this.still),
        x = lerp(L.W, q[0] - 6, k) + (1 - k) * 60 * Math.sin(t * 5),
        y = lerp(-20, q[1] + 74 * L.k, k) + (1 - k) * 30 * Math.cos(t * 7);
      glowAt(g, x + 5 * k, y + 8, 26, '#1a0e04', 0.55 * k);
      moth(g, x, y, 1.75 * L.k, k > 0.98 ? 0.72 + 0.28 * Math.sin(t * 2.6) : Math.abs(Math.sin(t * 19)), 0.3, '#f6ead0');
    }
    /* one stroke for every pull */
    for (const q of this.tally) {
      const a = Math.min(1, q.t * 14) * (1 - smooth(2.3, 3.4, q.t));
      g.save();
      g.globalAlpha = a;
      g.translate(q.x, q.y);
      g.rotate(q.a + 0.12);
      g.strokeStyle = 'rgba(0,0,0,.55)';
      g.lineCap = 'round';
      g.lineWidth = 11;
      const h = this.tall ? 21 : 26,
        n = Math.min(1, q.t * 9);
      line(g, [0, -h], [2, -h + h * 2 * n]);
      g.stroke();
      g.strokeStyle = q.it ? '#8fe0d0' : '#fff3d6';
      g.lineWidth = 6.5;
      g.stroke();
      g.restore();
    }
    /* the prompt. The same words in the same place, first kind, then not */
    const b = this.promptBox();
    if (b) {
      const [x, y, w, h] = b,
        let_ = this.asked || this.mode === 'home',
        a = let_ ? smooth(0, 1.1, this.promptT) : smooth(0, 0.3, this.mt),
        s = let_ ? (this.o.letGo ?? 'Let go') : (this.o.give ?? 'Give rope'),
        br = 0.5 + 0.5 * Math.sin(t * 2.1);
      g.save();
      g.globalAlpha = a;
      if (let_) glowAt(g, x + w / 2, y + h / 2, w * 0.75, LAMP, 0.16 + 0.12 * br);
      g.shadowColor = 'rgba(0,0,0,.5)';
      g.shadowBlur = 16;
      rr(g, x, y, w, h, 17);
      g.fillStyle = 'rgba(8,16,17,.82)';
      g.fill();
      g.shadowColor = 'transparent';
      const kw = keycap(g, x + 13, y + 12, h - 25, 'act');
      g.fillStyle = CREAM;
      g.font = `600 ${h * 0.52}px ${OV}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(s, x + (kw ? 14 + kw : 0) + (w - (kw ? 14 + kw : 0)) / 2, y + h * 0.55);
      g.textBaseline = 'alphabetic';
      g.restore();
    }
    /* how it works, until he has done it */
    const need = clamp(1.6 - this.wound) * (this.asked ? 0 : 1) * smooth(1.2, 1.8, t);
    if (need > 0) {
      const s = this.fs(this.tall ? 20 : 24),
        x = this.tall ? 300 : 1000,
        y = this.tall ? 60 : 400,
        txt = settings.press ? 'Press to wind' : 'Hold to wind';
      g.save();
      g.globalAlpha = Math.min(1, need);
      g.font = `600 ${s}px ${OV}`;
      const tw = g.measureText(txt).width;
      rr(g, x - 16, y - s * 1.15, tw + s * 2.4 + 28, s * 1.8, 13);
      g.fillStyle = 'rgba(8,16,17,.78)';
      g.fill();
      const kw = keycap(g, x - 6, y - s * 0.95, s * 1.35, 'use');
      g.fillStyle = CREAM;
      g.font = `600 ${s}px ${OV}`;
      g.textAlign = 'left';
      g.fillText(txt, x + (kw ? kw + 6 : 2), y + s * 0.05);
      g.restore();
    }
  }
}
/**
 * The scene as it is meant, with everything that is said at the winch. The lines are only here so that it can be played;
 * give `on` to replace any of them, or `quiet: true` for none.
 */
export async function longWinch(s: Dir, o: WinchOpts & { quiet?: boolean } = {}): Promise<WinchOut> {
  const q = <K extends keyof WinchOn>(k: K, f: NonNullable<WinchOn[K]>) => o.on?.[k] ?? (o.quiet ? undefined : f),
    say = (...l: [string, string, any?][]) =>
      s.bg(
        (async () => {
          for (const [i, t, x] of l) await s.say(i, t, x || {});
        })(),
      ),
    her = (t: string, x = {}): [string, string, any] => ['linnea', t, { name: 'On the rope', radio: false, ...x }];
  let home = false;
  return s.mini(
    new LongWinch({
      ...o,
      on: {
        ...o.on,
        tug: q('tug', (n, it) => {
          if (it) say(['ray', "Four. *Four's a fish.*", { e: 'worried' }]);
          else if (n === 3 && !home) say(['ray', "Three. That's home. Here we go."]);
          else if (n === 1) say(['ray', "One. That's stop. I'm stopped."]);
          else if (n === 2) say(['ray', 'Two. More rope. Coming.']);
          if (n === 3) home = true;
        }),
        snag: q('snag', () => say(['ray', "Caught on something. Don't force it."])),
        free: q('free', () => say(['ray', 'There you go.'])),
        voice: q('voice', (i) =>
          say(
            ...(([
              [her("Ray? You're hurting me. Let go, honey.", { after: 1.6 }), ['ray', '...Lin?', { whisper: true, e: 'scared' }]],
              [her("It's only rope. You can put it down.")],
              [
                ['ray', 'Tell me about the toaster, Lin.', { after: 1 }],
                her('There was a fire. It was very small.', { after: 1.6 }),
                ['ray', 'You never *once* got through that without laughing.', { sad: true }],
              ],
              [her('Your hands are cold. Open them.')],
              [her("You can turn the light off now. I'm not coming up.", { after: 1.4 }), ['ray', 'I know.', { sad: true, after: 0.8 }]],
            ][i] || []) as [string, string, any][]),
          ),
        ),
        let: q('let', (i) => say(i < 3 ? her('There.') : ['ray', "They won't open.", { whisper: true }])),
        caught: q('caught', (i) => {
          if (i < 3) say(['ray', i > 1 ? "I've got you. I've *got* you." : "No. No! I've got you.", { e: 'scared' }]);
        }),
        slip: q('slip', (i) => say(['ray', ['Easy, Ray. Easy.', 'Let *them* do the walking.', 'Hold it. Just hold it.'][(i - 1) % 3]])),
        hands: q('hands', (i) => i === 1 && say(['gil', 'Where do you want us?', {}], ['ray', 'On the rope. Anywhere on the rope.'])),
        home: q('home', () => say(['ada', "That's all of us, Ray.", { after: 0.7 }], ['ada', 'You can let go now.', { sad: true }])),
      },
    }),
  );
}
