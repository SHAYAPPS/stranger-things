// Number 11. A telephone you dial with your own finger: the black one on a desk, with a dial that has to come all the way back round, the one on the
// kitchen wall with buttons, and the one in the street that wants two dimes. This file is only the thing itself and the line behind it.
// Who picks up at the other end is in exchange.ts, and `phone(s)` in ../phone.ts puts the two together.
import { A } from '../../core/audio';
import { E } from '../../core/engine';
import { clamp, damp, lerp, rng, smooth, wrapA, PI, TAU } from '../../core/util';
import {
  alpha,
  bake,
  Bench,
  boards,
  brushed,
  buzz,
  CAP,
  clink,
  CP,
  CREAM,
  cue,
  Drone,
  glowAt,
  grad,
  grain,
  HANDS,
  line,
  moth,
  OV,
  Pic,
  PM,
  poke,
  put,
  rr,
  rustle,
  screwHead,
  sheet,
  snd,
  Spring,
  through,
  tone,
  upright,
  wrap,
  type G,
  type HandLook,
  type P2,
} from './workbench';
export type PhoneKind = 'desk' | 'wall' | 'booth';
/** what the line does with a number: it rings so often and somebody picks up, or it is busy, or it rings for ever */
export type LineWill = number | 'busy' | 'none';
export interface TelOut {
  /** seven digits, '0' for the operator, '1' for long distance, a year ('1955'), 'idle' when the receiver was off the hook for too long, or null: he left */
  number: string | null;
  /** it was ringing, and somebody has picked it up */
  answered: boolean;
  /** dimes that are left */
  dimes: number;
  /** whatever lay in the coin return has been taken */
  flap: boolean;
}
export interface TelOpts {
  kind?: PhoneKind;
  /** its colour. The box that takes dimes is always black */
  col?: string;
  /** the box that takes dimes hangs indoors: wood behind it, and no moths */
  inside?: boolean;
  who?: string | HandLook;
  /** the number written on it */
  own?: string;
  /** the page beside it: name and last four digits */
  page?: [string, string][];
  /** pencilled in behind names on that page: { '0129': 'Dad' } */
  pencil?: Record<string, string>;
  /** a slip of paper, or a page out of a notebook, with a number on it */
  note?: { text: string; number: string } | null;
  /** a strip of label tape stuck on the one on the wall */
  tag?: string;
  line?: (number: string) => LineWill;
  /** the receiver is off the hook already: a call has just ended */
  up?: boolean;
  /** it is ringing when you get there */
  ringing?: boolean;
  /** dimes in the pocket (booth). A call costs two */
  dimes?: number;
  /** numbers dialled before, crossed out on the pad */
  pad?: string[];
  /** there is something in the coin return */
  flap?: boolean;
  /** nobody leaves yet */
  stay?: boolean;
  /** what the test player dials. '' and he hangs up and goes */
  bot?: string;
  onHook?: (up: boolean) => void;
  onDigit?: (d: string, so_far: string) => void;
  onCoins?: (left: number) => void;
}
interface Lay {
  W: number;
  H: number;
  /** middle and size of the dial */
  dial: [number, number, number];
  body: [number, number, number, number];
  /** the receiver on its hook: middle, length, turned by; and off it */
  hsD: [number, number, number, number];
  hsV: [number, number, number, number];
  off: [number, number, number, number];
  offV: [number, number, number, number];
  kp: P2;
  key: [number, number, number];
  slot: P2;
  ret: [number, number, number, number];
  win: [number, number, number, number];
  page: [number, number, number, number];
  pad: [number, number, number, number];
  note: [number, number, number, number];
  from: P2;
  s: number;
}
/** bakelite */
const BLACK = '#1c1917';
const WIDE: Lay = {
  W: 1120,
  H: 640,
  dial: [384, 404, 152],
  body: [112, 24, 540, 596],
  hsD: [384, 122, 470, 0],
  hsV: [196, 306, 440, -PI / 2],
  off: [-22, 74, -1.92, 1.35],
  offV: [-32, 141, -1.92, 1.35],
  kp: [326, 212],
  key: [84, 64, 14],
  slot: [566, 122],
  ret: [510, 528, 102, 66],
  win: [322, 96, 166, 58],
  page: [670, 22, 434, 474],
  pad: [712, 512, 182, 112],
  note: [910, 506, 182, 120],
  from: [860, 940],
  s: 22,
};
const TALL: Lay = {
  W: 480,
  H: 800,
  dial: [240, 560, 170],
  body: [8, 184, 464, 612],
  hsD: [240, 250, 440, 0],
  hsV: [66, 474, 440, -PI / 2],
  off: [-34, 46, -1.9, 1.2],
  offV: [-9, 261, -1.77, 1.2],
  kp: [136, 356],
  key: [96, 78, 13],
  slot: [424, 250],
  ret: [356, 718, 100, 60],
  win: [136, 212, 210, 60],
  page: [10, 8, 460, 784],
  pad: [12, 12, 150, 156],
  note: [168, 12, 150, 156],
  from: [470, 1060],
  s: 21,
};
const LETTERS = ['', 'ABC', 'DEF', 'GHI', 'JKL', 'MNO', 'PRS', 'TUV', 'WXY', 'OPER'],
  KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'],
  ROW = [697, 770, 852, 941],
  COL = [1209, 1336, 1477],
  STEP = PI / 6,
  /** where the little steel stop is */
  STOP = 0.61;
type Ph = 'down' | 'up' | 'link' | 'coins' | 'ring' | 'busy' | 'out_';
export class Telephone extends Bench<TelOut> {
  cls = 'dimmed';
  L: Lay = upright() ? TALL : WIDE;
  kind: PhoneKind;
  ph: Ph = 'down';
  digits = '';
  dimes: number;
  /** what is to be heard on the line, for people who cannot hear it */
  heard = '';
  private pt = 0;
  private late = 0;
  private paid = false;
  private rings = 0;
  private will: LineWill = 'none';
  private number = '';
  private lift = new Spring(0, 90, 15);
  private queue: string[] = [];
  private gap = 0;
  private sel = 5;
  private selK = 4;
  /** the dial: how far it is turned, and what is moving it */
  private turn = 0;
  private mode: 'rest' | 'drag' | 'auto' | 'back' = 'rest';
  private gd = 1;
  private pull = 0;
  private lastA = 0;
  private moved = 0;
  private pulse = 0;
  private tick_ = 0;
  private press: number[] = Array(12).fill(0);
  private finger: P2;
  private poked = 0;
  private open = 0;
  private opened = false;
  private taken = false;
  private flapK = 0;
  private coinsK = 1;
  private back = 0;
  private wrote: string;
  private ringK = 0;
  private boxes: Record<string, [number, number, number, number] | undefined> = {};
  private pic!: Pic;
  private wheel!: Pic;
  private pageP!: Pic;
  private sTone!: Drone;
  private sRing!: Drone;
  private sBusy!: Drone;
  private sLine!: Drone;
  private sSpin!: Drone;
  private h: HandLook;
  private pages: [string, string][];
  constructor(public o: TelOpts = {}) {
    super([WIDE.W, WIDE.H], [TALL.W, TALL.H]);
    this.kind = o.kind || 'wall';
    this.h = typeof o.who === 'string' ? HANDS[o.who] || HANDS.june : o.who || HANDS.june;
    if (this.h.mitten) this.h = { ...this.h, mitten: false, c: '#ecbd9c' };
    this.dimes = o.dimes ?? 99;
    this.pages = o.page || [];
    this.wrote = o.note ? last4(o.note.number) : '';
    this.finger = [this.L.W * 0.62, this.L.H * 0.86];
    if (o.up) {
      this.ph = 'up';
      this.lift.x = 1;
    }
    this.warp = 5;
  }
  private get free() {
    return this.kind !== 'booth' || this.paid;
  }
  begin() {
    this.paint();
    this.sTone = this.drone([
      { f: 350, v: 0.5 },
      { f: 440, v: 0.5 },
    ]);
    this.sRing = this.drone([
      { f: 440, v: 0.5 },
      { f: 480, v: 0.5 },
    ]);
    this.sBusy = this.drone([
      { f: 480, v: 0.5 },
      { f: 620, v: 0.5 },
    ]);
    this.sLine = this.drone([
      { n: 'pink', f: 1100, q: 0.5, v: 0.6 },
      { f: 60, v: 0.12 },
    ]);
    this.sSpin = this.drone([
      { n: 'white', f: 2100, q: 1.6, v: 0.5 },
      { f: 122, w: 'triangle', v: 0.25 },
    ]);
    addEventListener('keydown', this.type_);
    if (this.o.up) this.fresh();
  }
  protected laid() {
    this.L = this.tall ? TALL : WIDE;
    this.finger = [this.L.W * 0.62, this.L.H * 0.86];
    this.boxes = {};
    this.reading = false;
    if (this.mode === 'drag') this.mode = 'auto';
    this.paint();
  }
  stop() {
    removeEventListener('keydown', this.type_);
    super.stop();
  }
  /** the number keys of a real keyboard */
  private type_ = (e: KeyboardEvent) => {
    if (E.paused || e.repeat || this.ended) return;
    const m = /^(?:Digit|Numpad)(\d)$/.exec(e.code);
    if (m) {
      e.preventDefault();
      this.keys = true;
      if (this.queue.length < 7) this.queue.push(m[1]);
    } else if (e.code === 'Backspace') {
      e.preventDefault();
      this.flash();
    }
  };
  private set(p: Ph) {
    this.ph = p;
    this.pt = 0;
  }
  /** it starts to ring, if the receiver is on the hook */
  ring() {
    if (this.ph !== 'down' || this.ended) return false;
    this.o.ringing = true;
    this.tick_ = 0;
    this.pt = 0;
    return true;
  }
  /** a clean line: the tone */
  private fresh() {
    this.digits = '';
    this.late = 0;
    this.queue = [];
    this.set('up');
  }
  private pick() {
    this.o.onHook?.(true);
    snd((d, t) => {
      A.nz(d, t, 0.04, 0.5, { f: 1500, q: 1 });
      A.osc(d, t, 210, 0.06, 0.4, { to: 120 });
      A.nz(d, t + 0.09, 0.03, 0.3, { f: 2600, q: 2 });
    });
    buzz(12);
    if (this.o.ringing) {
      this.o.ringing = false;
      this.lift.v = 6;
      this.set('out_');
      this.number = 'in';
      return;
    }
    this.fresh();
  }
  private hang() {
    this.o.onHook?.(false);
    snd((d, t) => {
      A.osc(d, t, 150, 0.09, 0.7, { to: 74 });
      A.nz(d, t, 0.05, 0.6, { f: 900, q: 0.8 });
      A.osc(d, t + 0.02, 1730, 0.3, 0.05);
    });
    buzz(18);
    this.refund();
    this.digits = '';
    this.queue = [];
    this.heard = '';
    this.set('down');
  }
  /** nobody has talked, so the box gives back what it got */
  private refund() {
    if (!this.paid) return;
    this.paid = false;
    if (this.dimes < 90) this.dimes += 2;
    this.back = 1;
    for (let i = 0; i < 2; i++)
      snd(
        (d, t) => (
          A.osc(d, t + 0.18 + i * 0.13, 2500 - i * 300, 0.16, 0.12, { w: 'triangle' }),
          A.nz(d, t + 0.18 + i * 0.13, 0.03, 0.3, { f: 3000, q: 2 })
        ),
      );
  }
  /** a quick push on the hook, and it starts again */
  private flash() {
    if (this.ph === 'down' || this.ph === 'out_') return;
    clink(0.35, 900);
    clink(0.2, 1300);
    this.refund();
    this.fresh();
  }
  private pay() {
    if (this.dimes < 2) return;
    this.dimes -= 2;
    this.paid = true;
    this.coinsK = 0;
    this.o.onCoins?.(this.dimes);
    /* a dime rings twice */
    for (let i = 0; i < 2; i++)
      snd((d, t) => {
        const q = t + i * 0.34;
        A.nz(d, q, 0.03, 0.4, { f: 4200, q: 3 });
        A.nz(d, q + 0.1, 0.05, 0.2, { f: 1700, q: 1 });
        for (const w of [0.14, 0.25]) {
          A.osc(d, q + w, 1568, 0.5, 0.16);
          A.osc(d, q + w, 1568 * 2.7, 0.2, 0.05);
        }
      });
    if (this.ph === 'coins') this.set('link');
  }
  private digit(d: string) {
    if (this.ph !== 'up') return;
    this.digits += d;
    this.late = 0;
    this.o.onDigit?.(d, this.digits);
    /* a one in front is long distance. If what follows is a number of ours, it was only not needed */
    const all = this.digits,
      far = all[0] === '1',
      n = far ? all.slice(1) : all;
    let done = '';
    if (isYear(all)) done = all;
    else if (all === '911') done = '5550114';
    else if (all === '411') done = '0';
    else if (n[0] === '5') done = n.length === 7 ? n : '';
    else if (far && n[0] !== '0') done = n.length === 3 ? '1' : '';
    else if (n.length === 4) done = '555' + n;
    if (done) this.dialled(done);
  }
  private dialled(n: string) {
    this.number = n;
    this.will = this.o.line?.(n) ?? 'none';
    this.set('link');
  }
  robot() {
    const b = this.o.bot,
      p = this.ph;
    if (this.o.ringing) {
      this.tap = this.pt > 0.6;
      return;
    }
    if (p === 'down' && this.pt > 0.4) b ? (this.tap = true) : (this.other = true);
    if (p === 'up' && this.pt > 0.4) {
      if (!b) this.other = true;
      else if (!this.free && this.dimes > 1 && b !== '0') this.tap = true;
      else if (!this.queue.length && !this.digits && this.mode === 'rest') this.queue = [...(b === '0' ? '0' : last4(b))];
    }
    if (p === 'coins') this.tap = true;
    /* nobody there, or not enough in his pocket: he hangs up and goes */
    if (
      (p === 'busy' && this.pt > 1.5) ||
      (p === 'ring' && this.will === 'none' && this.pt > 6) ||
      (p === 'coins' && this.dimes < 2 && this.pt > 1)
    ) {
      this.o.bot = '';
      this.other = true;
    }
  }
  play(dt: number) {
    const L = this.L,
      p = this.ph,
      box = (k: string) => !!this.boxes[k] && this.ptr && this.on(...this.boxes[k]!);
    this.pt += dt;
    this.lift.to(p === 'down' ? 0 : 1, dt);
    this.poked = Math.max(0, this.poked - dt * 6);
    this.flapK = damp(this.flapK, this.opened && this.pt < 1.4 ? 1 : 0, 9, dt);
    this.coinsK = Math.min(1, this.coinsK + dt * 1.3);
    this.back = Math.max(0, this.back - dt * 0.4);
    for (let i = 0; i < 12; i++) this.press[i] = Math.max(0, this.press[i] - dt * 6);
    this.open = damp(this.open, this.reading ? 1 : 0, 12, dt);
    this.sound(dt);
    /* the page: a number that is touched is copied out */
    if (this.reading) {
      if (this.tap || this.other) {
        const i = this.ptr ? this.rowAt(this.cx, this.cy) : -1;
        if (i >= 0) this.copy(this.pages[i][1]);
        this.reading = false;
        rustle(0.5, 2000);
      }
      return;
    }
    if (this.tall && this.pages.length && this.ptr && this.on(326, 12, 142, 156)) {
      this.reading = true;
      rustle(0.6, 1800);
      return;
    }
    if (!this.tall && this.ptr && this.pages.length && this.on(...L.page)) {
      const i = this.rowAt(this.cx, this.cy);
      if (i >= 0) {
        this.copy(this.pages[i][1]);
        rustle(0.3, 2600);
      }
      return;
    }
    if (p === 'down') {
      if (this.o.ringing) {
        if (this.tap) this.pick();
        else if (this.other && !this.o.stay) this.leave();
        return;
      }
      if (this.kind === 'booth' && !this.taken && !this.opened && (E.input.hit.has('alt') || (this.ptr && this.on(...L.ret)))) return this.poke_();
      if ((this.other || box('leave')) && this.pt > 0.25) {
        if (!this.o.stay) this.leave();
        return;
      }
      if (this.tap || this.queue.length) {
        const q = this.queue;
        this.pick();
        this.queue = q;
      }
      return;
    }
    if (p === 'out_') {
      if (this.pt > 0.55)
        this.win({ number: this.number === 'in' ? null : this.number, answered: this.number === 'in', dimes: this.dimes, flap: this.taken }, 0);
      return;
    }
    if (this.pt > 0.2 && (this.other || box('hang'))) return this.hang();
    if (p === 'coins') {
      if ((this.tap && (!this.ptr || box('coins') || this.on(L.slot[0] - 46, L.slot[1] - 46, 92, 92))) || this.paid) this.pay();
      return;
    }
    if (p === 'up') this.dialing(dt);
    if (p === 'link') {
      this.heard = '';
      if (this.pt > 0.7) {
        if (!this.free && this.number.length > 1 && this.number !== '5550114') {
          this.set('coins');
          return;
        }
        this.rings = 0;
        this.ringK = 0;
        this.set(this.will === 'busy' ? 'busy' : 'ring');
      }
    }
    if (p === 'ring') {
      this.ringK += dt;
      if (this.ringK > 2.7) {
        this.ringK = 0;
        this.rings++;
      }
      if (typeof this.will === 'number' && this.rings >= this.will && this.ringK > (this.will ? 0.55 : 1.3)) {
        snd((d, t) => {
          A.nz(d, t, 0.03, 0.5, { f: 1900, q: 1.4 });
          A.osc(d, t, 260, 0.05, 0.3, { to: 170 });
        });
        this.set('out_');
        this.pt = 0.3;
      }
    }
  }
  private reading = false;
  private leave() {
    if (this.pt < 0.25 && !this.bot) return;
    this.win({ number: null, answered: false, dimes: this.dimes, flap: this.taken }, 0);
  }
  /** a finger in the coin return */
  private poke_() {
    this.opened = true;
    this.pt = 0;
    snd((d, t) => {
      A.osc(d, t, 640, 0.18, 0.1, { w: 'sawtooth', to: 900 });
      A.nz(d, t + 0.16, 0.04, 0.4, { f: 1300, q: 1 });
    });
    if (this.o.flap) {
      this.taken = true;
      if (this.dimes < 90) this.dimes++;
      clink(0.8, 2300);
      buzz(20);
    }
  }
  private copy(n: string) {
    this.wrote = n;
  }
  /** where a name stands on the page: [x, y, w, h]. In two columns on a desk, in one on a phone */
  private row(i: number): [number, number, number, number] {
    const [, , w, h] = this.L.page,
      n = this.tall ? 1 : 2,
      rows = Math.max(1, Math.ceil(this.pages.length / n)),
      rh = (h - this.head - 14) / rows,
      cw = (w - 34 - (n - 1) * 18) / n;
    return [17 + Math.floor(i / rows) * (cw + 18), this.head + rh * (i % rows), cw, rh];
  }
  private rowAt(x: number, y: number) {
    const [px, py] = this.L.page;
    return this.pages.findIndex((_, i) => {
      const [a, b, w, h] = this.row(i);
      return x > px + a - 9 && x < px + a + w + 9 && y >= py + b && y < py + b + h;
    });
  }
  private get head() {
    return this.tall ? 86 : 56 + this.fs(14);
  }
  private dialing(dt: number) {
    const L = this.L;
    /* the exchange is patient as long as a finger is on its way to the next hole */
    if (this.mode !== 'rest' || this.queue.length) this.late = 0;
    else if (this.nx || this.ny || Math.hypot(this.mvx, this.mvy) > 2) this.late = Math.min(this.late, 1.2);
    else this.late += dt;
    /* two dimes first */
    if (!this.free && this.dimes > 1 && !this.digits) {
      const slot = this.ptr && (this.on(L.slot[0] - 46, L.slot[1] - 46, 92, 92) || (this.boxes.coins && this.on(...this.boxes.coins)));
      if (slot || (this.tap && !this.ptr)) return this.pay();
    }
    if ((this.digits === '0' || this.digits === '1') && this.late > 3) return this.dialled(this.digits);
    if (this.digits && this.late > 9) {
      /* half a number */
      this.refund();
      this.fresh();
      this.pt = -0.8;
      return;
    }
    if (!this.digits && this.pt > 24 && this.mode === 'rest') {
      this.number = 'idle';
      return this.set('out_');
    }
    if (this.kind === 'desk') this.round(dt);
    else this.buttons(dt);
  }

  /** which of n places the pointer is closest to */
  private nearest(n: number, at: (i: number) => P2) {
    let best = 0,
      far = 1e9;
    for (let i = 0; i < n; i++) {
      const p = at(i),
        d = Math.hypot(this.cx - p[0], this.cy - p[1]);
      if (d < far) ((far = d), (best = i));
    }
    return best;
  }

  // ---------- the dial
  /** where the hole of a digit is when the dial is at rest. 1 is the first one above the stop, 10 the last one below it */
  private hole(d: number, turned = 0): P2 {
    const [x, y, r] = this.L.dial,
      a = STOP - STEP * (d + 1) + turned;
    return [x + Math.cos(a) * r * 0.715, y + Math.sin(a) * r * 0.715];
  }
  private round(dt: number) {
    const [x, y, r] = this.L.dial,
      full = STEP * (this.gd + 1);
    if (this.mode === 'rest') {
      this.gap -= dt;
      const i = E.input;
      if (i.dev === 'pad' && Math.hypot(i.mx, i.my) > 0.62) {
        const a = Math.atan2(-i.my, i.mx);
        let m = 9;
        for (let d = 1; d <= 10; d++) {
          const q = Math.abs(wrapA(STOP - STEP * (d + 1) - a));
          if (q < m) ((m = q), (this.sel = d));
        }
      } else if (this.nx || this.ny) {
        const at = this.hole(this.sel),
          f = (d: number) => {
            const q = this.hole(((d + 9) % 10) + 1);
            return (q[0] - at[0]) * this.nx - (q[1] - at[1]) * this.ny;
          },
          up = f(this.sel + 1),
          dn = f(this.sel - 1);
        this.sel = ((this.sel + (up > dn ? 1 : -1) + 9) % 10) + 1;
        clink(0.08, 1500);
      }
      if (this.queue.length && this.gap <= 0) {
        this.grab(+this.queue.shift()! || 10, 'auto');
        return;
      }
      if (this.tap && this.ptr) {
        /* a thumb covers two: it means the nearer one */
        const d = this.nearest(10, (i) => this.hole(i + 1)) + 1,
          q = this.hole(d);
        if (this.near(q[0], q[1], r * 0.215)) {
          this.grab(d, 'drag');
          this.lastA = Math.atan2(this.cy - y, this.cx - x);
          return;
        }
      } else if (this.tap && !this.woke) this.grab(this.sel, 'auto');
      return;
    }
    this.pull += dt;
    if (this.mode === 'drag') {
      const a = Math.atan2(this.cy - y, this.cx - x),
        d = wrapA(a - this.lastA),
        was = this.turn;
      this.lastA = a;
      this.turn = clamp(this.turn + d, 0, full);
      this.moved += Math.abs(d);
      this.wind(was, full);
      if (!this.hold) {
        if (this.pull < 0.28 && this.moved < 0.2) this.mode = 'auto';
        else this.let_(full);
      }
    } else if (this.mode === 'auto') {
      const was = this.turn;
      /* the finger has to get there first */
      if (this.pull > 0.13) this.turn = Math.min(full, this.turn + dt * (this.queue.length ? 11 : 8.2));
      this.wind(was, full);
      if (this.turn >= full) this.let_(full);
    } else {
      /* the governor: always the same speed, whatever you do */
      const was = this.turn;
      this.turn = Math.max(0, this.turn - dt * STEP * 10.5);
      const k = Math.ceil(this.turn / STEP - 0.4);
      if (k < Math.ceil(was / STEP - 0.4) && this.pulse > 0) {
        this.pulse--;
        snd((d, t) => {
          A.nz(d, t, 0.012, 0.72, { f: 2300, q: 2 });
          A.osc(d, t, 420, 0.015, 0.25);
        });
      }
      if (this.turn <= 0) {
        this.mode = 'rest';
        this.gap = 0.05;
        snd((d, t) => A.nz(d, t, 0.02, 0.58, { f: 1500, q: 1.5 }));
        if (this.gd > 0) this.digit(String(this.gd % 10));
      }
    }
  }
  private grab(d: number, m: 'drag' | 'auto') {
    this.gd = d;
    this.sel = d;
    this.mode = m;
    this.pull = this.moved = this.turn = 0;
    snd((q, t) => A.nz(q, t, 0.015, 0.34, { f: 1900, q: 2 }));
  }
  private wind(was: number, full: number) {
    if (Math.floor(this.turn / 0.19) !== Math.floor(was / 0.19)) snd((d, t) => A.nz(d, t, 0.008, 0.34, { f: 3300, q: 3 }));
    if (this.turn >= full && was < full) {
      /* the stop */
      snd((d, t) => {
        A.osc(d, t, 900, 0.03, 0.34, { w: 'triangle' });
        A.nz(d, t, 0.02, 0.78, { f: 2600, q: 2 });
      });
      buzz(10, 0.4);
    }
  }
  /** let go. Not far enough round is another number, as it was on the real ones */
  private let_(full: number) {
    if (this.turn < full - 0.3) this.gd = Math.max(0, Math.round(this.turn / STEP - 1));
    this.pulse = this.gd;
    this.mode = 'back';
  }

  // ---------- the buttons
  private keyAt(i: number): [number, number, number, number] {
    const [x, y] = this.L.kp,
      [w, h, q] = this.L.key;
    return [x + (i % 3) * (w + q), y + Math.floor(i / 3) * (h + q), w, h];
  }
  private buttons(dt: number) {
    this.gap -= dt;
    if (this.nx) this.selK = Math.floor(this.selK / 3) * 3 + (((this.selK % 3) + this.nx + 3) % 3);
    if (this.ny) this.selK = (this.selK - this.ny * 3 + 12) % 12;
    if (this.nx || this.ny) clink(0.08, 1500);
    if (this.queue.length && this.gap <= 0) {
      this.down_(KEYS.indexOf(this.queue.shift()!));
      return;
    }
    if (this.tap && this.ptr) {
      const i = this.nearest(12, (n) => {
        const [a, b, w, h] = this.keyAt(n);
        return [a + w / 2, b + h / 2];
      });
      if (this.on(...this.keyAt(i))) this.down_(i);
    } else if (this.tap && !this.woke) this.down_(this.selK);
  }
  private down_(i: number) {
    this.press[i] = 1;
    this.selK = i;
    this.gap = 0.17;
    this.poked = 1;
    buzz(8, 0.3);
    snd(
      (d, t) => {
        A.osc(d, t, ROW[Math.floor(i / 3)], 0.17, 0.11);
        A.osc(d, t, COL[i % 3], 0.17, 0.11);
        A.nz(d, t, 0.012, 0.25, { f: 1600, q: 1 });
      },
      { rev: 0 },
    );
    if (KEYS[i] >= '0' && KEYS[i] <= '9') this.digit(KEYS[i]);
  }

  // ---------- the line
  private sound(dt: number) {
    const p = this.ph,
      tone_ = p === 'up' && !this.digits && this.mode === 'rest' && this.pt > 0.25 && (this.free || this.dimes < 2 || this.kind !== 'booth'),
      ring = p === 'ring' && this.ringK < 1.2,
      busy = p === 'busy' && this.pt % 1 < 0.5;
    this.sTone.set(tone_ ? 0.065 : 0, 1, 0.01);
    this.sRing.set(ring ? 0.078 : 0, 1, 0.015);
    this.sBusy.set(busy ? 0.075 : 0, 1, 0.01);
    this.sLine.set(p === 'down' ? 0 : 0.012);
    this.sSpin.set(this.mode === 'back' ? 0.14 : 0, 1, 0.03);
    this.heard = tone_
      ? 'dial tone'
      : p === 'ring'
        ? ring
          ? 'ringing'
          : ''
        : p === 'busy'
          ? busy
            ? 'busy'
            : ''
          : p === 'coins'
            ? 'Twenty cents, please.'
            : '';
    if (this.o.ringing && p === 'down') {
      const was = this.tick_;
      this.tick_ = (this.tick_ + dt) % 3;
      if (this.tick_ < was || (was === 0 && this.tick_ > 0)) {
        snd(
          (d, t) => {
            for (let i = 0; i < 22; i++) {
              const f = i % 2 ? 1560 : 1320;
              A.osc(d, t + i * 0.052, f, 0.12, 0.15, { w: 'triangle' });
              A.osc(d, t + i * 0.052, f * 2.74, 0.05, 0.05);
            }
          },
          { rev: 0.2 },
        );
        buzz(400, 0.4);
      }
    }
  }

  // ---------- the picture
  private paint() {
    const L = this.L,
      { W, H } = L,
      k = this.kind,
      tall = this.tall;
    this.pic = bake(W, H, (g) => {
      if (k === 'desk') this.desk(g);
      else {
        if (k !== 'booth') this.kitchen(g);
        else if (this.o.inside) {
          boards(g, 0, 0, W, H, '#7a4a2c', { n: tall ? 7 : 12, up: true, seed: 31 });
          g.fillStyle = 'rgba(18,8,2,.42)';
          g.fillRect(0, 0, W, H);
        } else this.street(g);
        this.box(g);
      }
      /* light from one side, and the corners in the dark */
      const cold = k === 'booth' && !this.o.inside;
      glowAt(g, cold ? W * 0.3 : W * 0.72, -20, W * 0.8, cold ? '#dff0e4' : '#ffcf8a', 0.16);
      const v = g.createRadialGradient(W * 0.42, H * 0.5, H * 0.36, W * 0.45, H * 0.5, W * (tall ? 1.2 : 0.78));
      v.addColorStop(0, 'rgba(8,8,8,0)');
      v.addColorStop(1, 'rgba(6,6,8,.72)');
      g.fillStyle = v;
      g.fillRect(0, 0, W, H);
    });
    const r = L.dial[2];
    this.wheel = bake(r * 2 + 8, r * 2 + 8, (g) => {
      g.translate(r + 4, r + 4);
      g.beginPath();
      g.arc(0, 0, r, 0, TAU);
      for (let d = 1; d <= 10; d++) {
        const a = STOP - STEP * (d + 1);
        g.moveTo(Math.cos(a) * r * 0.715 + r * 0.178, Math.sin(a) * r * 0.715);
        g.arc(Math.cos(a) * r * 0.715, Math.sin(a) * r * 0.715, r * 0.178, 0, TAU, true);
      }
      g.save();
      g.clip();
      const q = g.createConicGradient(0.4, 0, 0);
      for (let i = 0; i <= 8; i++) q.addColorStop(i / 8, i % 2 ? '#8d918c' : '#dfe2da');
      g.fillStyle = q;
      g.fillRect(-r, -r, r * 2, r * 2);
      const n = rng(4);
      for (let i = 0; i < 150; i++) {
        g.strokeStyle = n() < 0.5 ? `rgba(255,255,255,${0.16 * n()})` : `rgba(0,0,0,${0.14 * n()})`;
        g.lineWidth = 0.8;
        g.beginPath();
        const a = n() * TAU;
        g.arc(0, 0, r * (0.3 + 0.7 * n()), a, a + 0.6 + n());
        g.stroke();
      }
      g.restore();
      for (let d = 1; d <= 10; d++) {
        const a = STOP - STEP * (d + 1);
        g.strokeStyle = 'rgba(20,18,16,.85)';
        g.lineWidth = 2.6;
        g.beginPath();
        g.arc(Math.cos(a) * r * 0.715, Math.sin(a) * r * 0.715, r * 0.178, 0, TAU);
        g.stroke();
        g.strokeStyle = 'rgba(255,255,255,.6)';
        g.lineWidth = 1.6;
        g.beginPath();
        g.arc(Math.cos(a) * r * 0.715, Math.sin(a) * r * 0.715, r * 0.192, 0.4, 2.4);
        g.stroke();
      }
      g.strokeStyle = 'rgba(16,14,12,.9)';
      g.lineWidth = 3;
      g.beginPath();
      g.arc(0, 0, r, 0, TAU);
      g.stroke();
      /* the card in the middle */
      g.fillStyle = '#efe2c4';
      g.beginPath();
      g.arc(0, 0, r * 0.37, 0, TAU);
      g.fill();
      g.strokeStyle = '#2a2420';
      g.lineWidth = 4;
      g.stroke();
      g.fillStyle = '#2a2420';
      g.textAlign = 'center';
      g.font = `400 ${this.fs(15)}px ${CAP}`;
      g.fillText('Marrow', 0, -5);
      g.font = `700 ${this.fs(14)}px ${CP}`;
      g.fillText(this.o.own ? dash(this.o.own).slice(4) : '555-', 0, 15);
      g.fillStyle = 'rgba(255,255,255,.35)';
      g.beginPath();
      g.ellipse(-r * 0.12, -r * 0.2, r * 0.17, r * 0.07, -0.6, 0, TAU);
      g.fill();
    });
    this.pageP = bake(L.page[2] + 40, L.page[3] + 30, (g) => {
      g.translate(20, 14);
      this.page(g, L.page[2], L.page[3]);
    });
  }
  private get shell() {
    return this.kind === 'booth' ? BLACK : this.o.col || (this.kind === 'wall' ? '#d8c49a' : BLACK);
  }
  /** the one with the dial. Black, as a rule */
  private desk(g: G) {
    const c = this.shell,
      sh = c === BLACK ? ['#4a4440', '#26211e', '#151110', '#0b0908'] : [tone(c, 0.24), tone(c, -0.06), tone(c, -0.4), tone(c, -0.62)],
      { W, H } = this.L,
      [x, y, r] = this.L.dial,
      s = r / 152,
      p = (a: number, b: number): P2 => [x + a * s, y + b * s];
    boards(g, 0, 0, W, H, '#6b4526', { n: this.tall ? 8 : 6, seed: 12 });
    g.fillStyle = 'rgba(18,8,2,.4)';
    g.fillRect(0, 0, W, H);
    glowAt(g, W * 0.75, H * 0.1, W * 0.6, '#ffb454', 0.3);
    const shape = () => {
      g.beginPath();
      g.moveTo(...p(-262, 214));
      g.quadraticCurveTo(...p(-304, 214), ...p(-294, 172));
      g.bezierCurveTo(...p(-262, 30), ...p(-206, -74), ...p(-164, -206));
      g.quadraticCurveTo(...p(-154, -234), ...p(-126, -234));
      g.lineTo(...p(126, -234));
      g.quadraticCurveTo(...p(154, -234), ...p(164, -206));
      g.bezierCurveTo(...p(206, -74), ...p(262, 30), ...p(294, 172));
      g.quadraticCurveTo(...p(304, 214), ...p(262, 214));
      g.closePath();
    };
    g.save();
    g.shadowColor = 'rgba(0,0,0,.75)';
    g.shadowBlur = 40;
    g.shadowOffsetY = 16;
    shape();
    g.fillStyle = sh[2];
    g.fill();
    g.restore();
    shape();
    g.fillStyle = grad(g, x - 200 * s, y - 230 * s, x + 190 * s, y + 210 * s, [0, sh[0]], [0.24, sh[1]], [0.6, sh[2]], [1, sh[3]]);
    g.fill();
    g.save();
    g.clip();
    /* a long shine down each shoulder */
    g.strokeStyle = 'rgba(255,226,180,.3)';
    g.lineWidth = 9 * s;
    g.beginPath();
    g.moveTo(...p(150, -196));
    g.bezierCurveTo(...p(192, -70), ...p(248, 34), ...p(280, 170));
    g.stroke();
    g.strokeStyle = 'rgba(190,220,230,.16)';
    g.lineWidth = 14 * s;
    g.beginPath();
    g.moveTo(...p(-146, -196));
    g.bezierCurveTo(...p(-188, -70), ...p(-244, 34), ...p(-276, 170));
    g.stroke();
    g.restore();
    g.strokeStyle = '#070504';
    g.lineWidth = 4;
    shape();
    g.stroke();
    /* the four horns of the cradle */
    for (const q of [-1, 1]) {
      g.beginPath();
      g.moveTo(...p(q * 96, -226));
      g.lineTo(...p(q * 104, -296));
      g.quadraticCurveTo(...p(q * 122, -312), ...p(q * 138, -292));
      g.lineTo(...p(q * 146, -222));
      g.closePath();
      g.fillStyle = grad(g, x, y - 300 * s, x, y - 220 * s, [0, sh[0]], [1, sh[2]]);
      g.fill();
      g.stroke();
    }
    /* what the wheel turns over: numbers that stay where they are */
    g.fillStyle = '#0a0807';
    g.beginPath();
    g.arc(x, y + 4, r + 15 * s, 0, TAU);
    g.fill();
    g.fillStyle = '#ece0c2';
    g.beginPath();
    g.arc(x, y, r + 5 * s, 0, TAU);
    g.fill();
    g.textAlign = 'center';
    /* on a small screen there is no room for the letters, only for the numbers */
    const bare = this.fs(12) > 19 * s;
    for (let d = 1; d <= 10; d++) {
      const q = this.hole(d);
      g.fillStyle = bare && d === 10 ? '#a3261a' : '#1d1815';
      g.font = `800 ${(bare ? 31 : 25) * s}px ${OV}`;
      g.fillText(String(d % 10), q[0], q[1] + (bare ? 11 : LETTERS[d - 1] ? 17 : 9) * s);
      if (bare || !LETTERS[d - 1]) continue;
      g.fillStyle = d === 10 ? '#a3261a' : '#6a5a48';
      g.font = `700 ${this.fs(12)}px ${OV}`;
      g.fillText(LETTERS[d - 1], q[0], q[1] - 5 * s, r * 0.32);
    }
  }
  private kitchen(g: G) {
    const { W, H } = this.L,
      c = '#7f8f78';
    g.fillStyle = c;
    g.fillRect(0, 0, W, H);
    for (let x = 0; x < W; x += 46) {
      g.fillStyle = 'rgba(244,232,200,.16)';
      g.fillRect(x, 0, 23, H);
      g.fillStyle = 'rgba(60,40,20,.16)';
      g.fillRect(x + 23, 0, 1.4, H);
    }
    const r = rng(9);
    for (let y = 26, j = 0; y < H; y += 62, j++)
      for (let x = (j % 2) * 46 + 11; x < W; x += 92) {
        g.save();
        g.translate(x, y);
        g.rotate((r() - 0.5) * 0.4);
        g.fillStyle = 'rgba(196,92,62,.5)';
        for (let i = 0; i < 5; i++) {
          g.beginPath();
          g.ellipse(Math.cos(i * 1.257) * 6, Math.sin(i * 1.257) * 6, 4.6, 3, i * 1.257, 0, TAU);
          g.fill();
        }
        g.fillStyle = 'rgba(240,206,120,.8)';
        g.beginPath();
        g.arc(0, 0, 2.6, 0, TAU);
        g.fill();
        g.restore();
      }
    grain(g, 0, 0, W, H, 2600, 0.08, 6);
    g.fillStyle = 'rgba(20,14,8,.34)';
    g.fillRect(0, 0, W, H);
  }
  private street(g: G) {
    const { W, H } = this.L,
      r = rng(33);
    g.fillStyle = grad(g, 0, 0, 0, H, [0, '#0b1420'], [0.55, '#152536'], [0.56, '#0d1416'], [1, '#080c0e']);
    g.fillRect(0, 0, W, H);
    /* the lamps down the road, out of focus */
    for (let i = 0; i < 26; i++) {
      const x = r() * W,
        y = H * (0.2 + 0.5 * r()),
        q = 8 + r() * 30;
      g.fillStyle = alpha(['#ffb454', '#e8893a', '#ffd9a0', '#7fb8ae', '#c8502f'][Math.floor(r() * 5)], 0.09 + 0.12 * r());
      g.beginPath();
      g.arc(x, y, q, 0, TAU);
      g.fill();
    }
    /* the glass has had a hard life */
    for (let i = 0; i < 46; i++) {
      g.strokeStyle = `rgba(220,240,240,${0.05 + 0.08 * r()})`;
      g.lineWidth = 0.8 + r();
      const x = r() * W,
        y = r() * H,
        a = r() * PI;
      line(g, [x, y], [x + Math.cos(a) * 40 * r(), y + Math.sin(a) * 40 * r()]);
      g.stroke();
    }
    for (const x of this.tall ? [W - 7] : [70, 694]) {
      g.fillStyle = grad(g, x - 11, 0, x + 11, 0, [0, '#3e4644'], [0.4, '#8d9994'], [1, '#2c3230']);
      g.fillRect(x - 11, 0, 22, H);
    }
  }
  /** the one on the wall, and the one in the street */
  private box(g: G) {
    const L = this.L,
      [x, y, w, h] = L.body,
      booth = this.kind === 'booth',
      c = booth ? '#1b1e1f' : this.o.col || '#d8c49a',
      dark = tone(c, -0.72);
    g.save();
    g.shadowColor = 'rgba(0,0,0,.7)';
    g.shadowBlur = 34;
    g.shadowOffsetX = 8;
    g.shadowOffsetY = 14;
    rr(g, x, y, w, h, booth ? 12 : 40);
    g.fillStyle = c;
    g.fill();
    g.restore();
    rr(g, x, y, w, h, booth ? 12 : 40);
    g.fillStyle = grad(g, x, y, x + w * 0.7, y + h, [0, tone(c, booth ? 0.16 : 0.34)], [0.35, c], [1, tone(c, booth ? -0.5 : -0.3)]);
    g.fill();
    g.strokeStyle = dark;
    g.lineWidth = 4;
    g.stroke();
    rr(g, x + 9, y + 9, w - 18, h - 18, booth ? 7 : 32);
    g.strokeStyle = 'rgba(255,255,255,.22)';
    g.lineWidth = 2;
    g.stroke();
    const [hx, hy, hl] = L.hsV,
      px = hx + 62;
    if (booth) {
      brushed(g, px, y + 18, x + w - px - 18, h - 36, '#8f9691', 8);
      g.strokeStyle = 'rgba(0,0,0,.7)';
      g.lineWidth = 2.4;
      g.strokeRect(px, y + 18, x + w - px - 18, h - 36);
      for (const [a, b] of [
        [px + 15, y + 33],
        [x + w - 33, y + 33],
        [px + 15, y + h - 33],
        [x + w - 33, y + h - 33],
      ])
        screwHead(g, a, b, 7, '#a9aea8');
    }
    /* where the receiver lies, and the hook it hangs on */
    rr(g, hx - 50, hy - hl / 2 - 10, 100, hl + 20, 46);
    g.fillStyle = grad(g, hx - 50, 0, hx + 50, 0, [0, tone(c, -0.6)], [0.5, tone(c, -0.36)], [1, tone(c, -0.12)]);
    g.fill();
    g.strokeStyle = dark;
    g.lineWidth = 2.4;
    g.stroke();
    g.fillStyle = booth ? '#c8ccc6' : tone(c, 0.2);
    for (const q of [-1, 1]) {
      rr(g, hx + q * 32 - 9, hy - hl / 2 + 74, 18, 40, 7);
      g.fill();
      g.stroke();
    }
    /* the window with the number */
    const [wx, wy, ww, wh] = L.win;
    g.fillStyle = '#efe2c4';
    rr(g, wx, wy, ww, wh, 5);
    g.fill();
    g.strokeStyle = booth ? '#3a3f3e' : dark;
    g.lineWidth = 3;
    g.stroke();
    g.fillStyle = '#2a2420';
    g.textAlign = 'center';
    if (booth) {
      g.font = `800 ${this.fs(this.tall ? 21 : 18)}px ${OV}`;
      g.fillText('Local calls 20¢', wx + ww / 2, wy + wh * 0.43, ww - 12);
      g.font = `600 ${this.fs(14)}px ${OV}`;
      g.fillText('Operator, police: free', wx + ww / 2, wy + wh * 0.82, ww - 12);
      /* the plate over it, as on the box outside */
      const by = y + 26,
        bh = wy - by - 10;
      if (bh > 20) {
        rr(g, wx, by, x + w - 40 - wx, bh, 4);
        g.fillStyle = '#23405a';
        g.fill();
        g.fillStyle = '#f2ead6';
        g.font = `800 ${bh * 0.62}px ${OV}`;
        g.fillText('Telephone', wx + (x + w - 40 - wx) / 2, by + bh * 0.73);
      }
      /* the slot */
      const [sx, sy] = L.slot;
      g.fillStyle = grad(g, 0, sy - 34, 0, sy + 34, [0, '#e0e4de'], [1, '#6b726d']);
      rr(g, sx - 30, sy - (this.tall ? 30 : 24), 60, this.tall ? 66 : 58, 8);
      g.fill();
      g.strokeStyle = '#22282a';
      g.lineWidth = 2.6;
      g.stroke();
      g.fillStyle = '#0a0c0c';
      rr(g, sx - 4, sy - (this.tall ? 20 : 16), 8, 30, 3);
      g.fill();
      g.fillStyle = '#22282a';
      g.font = `800 ${this.fs(14)}px ${OV}`;
      g.fillText('10¢', sx, sy + 31);
      /* what people do while it rings */
      g.save();
      g.translate(px + 30, y + h - 64);
      g.rotate(-0.05);
      g.strokeStyle = g.fillStyle = 'rgba(24,28,28,.72)';
      g.textAlign = 'left';
      g.font = `400 ${this.fs(17)}px ${PM}`;
      if (!this.tall) {
        g.fillText('Connie + Kyle', 0, 0);
        g.lineWidth = 2;
        line(g, [-4, -5], [112, -9]);
        g.stroke();
      }
      g.fillText('0151 ??', 8, 24);
      g.restore();
      /* and what comes back */
      const [rx, ry, rw, rh] = L.ret;
      rr(g, rx - 8, ry - 8, rw + 16, rh + 16, 10);
      g.fillStyle = '#5d6561';
      g.fill();
      g.strokeStyle = '#22282a';
      g.stroke();
      rr(g, rx, ry, rw, rh, 6);
      g.fillStyle = '#070909';
      g.fill();
    } else {
      g.font = `700 ${this.fs(this.tall ? 26 : 21)}px ${CP}`;
      g.fillText(dash(this.o.own || '5550142'), wx + ww / 2, wy + wh * 0.64, ww - 14);
      if (this.o.tag !== '') {
        /* label tape: somebody has just got the machine for it */
        const t = this.o.tag || 'GARAGE 0129',
          ty = this.tall ? wy + wh + 40 : wy + wh / 2,
          tx = this.tall ? wx + ww / 2 : wx + ww + 74;
        g.save();
        g.translate(tx, ty);
        g.rotate(-0.045);
        g.font = `800 ${this.fs(16)}px ${OV}`;
        const lw = Math.min(this.tall ? 230 : 142, g.measureText(t).width + 22);
        g.fillStyle = 'rgba(0,0,0,.35)';
        g.fillRect(-lw / 2 + 2, -13, lw, 30);
        g.fillStyle = grad(g, 0, -15, 0, 15, [0, '#c8402c'], [1, '#8f2418']);
        g.fillRect(-lw / 2, -15, lw, 29);
        g.fillStyle = '#fbe9dc';
        g.shadowColor = 'rgba(255,255,255,.6)';
        g.shadowBlur = 3;
        g.fillText(t, 0, 5, lw - 14);
        g.restore();
      }
    }
    /* the bed of the keys */
    const [kx, ky] = L.kp,
      [kw, kh, q] = L.key;
    rr(g, kx - 13, ky - 13, kw * 3 + q * 2 + 26, kh * 4 + q * 3 + 26, 14);
    g.fillStyle = booth ? '#2a2f30' : tone(c, -0.62);
    g.fill();
    g.strokeStyle = dark;
    g.lineWidth = 3;
    g.stroke();
    grain(g, x, y, w, h, 700, 0.08, 3);
  }
  /** the page out of the book */
  private page(g: G, w: number, h: number) {
    if (!this.pages.length) return;
    const top = this.head,
      f = Math.min(this.row(0)[3] * 0.82, this.fs(this.tall ? 25 : 17));
    sheet(g, 0, 0, w, h, { c: '#e9dcae', seed: 21, shadow: 16 });
    g.fillStyle = '#2c241c';
    g.textAlign = 'left';
    g.font = `400 ${this.tall ? 34 : 27}px ${CAP}`;
    g.fillText('Marrow', 18, this.tall ? 40 : 32);
    g.textAlign = 'right';
    g.font = `700 ${this.fs(this.tall ? 18 : 15)}px ${CP}`;
    g.fillText('1986', w - 18, this.tall ? 38 : 30);
    g.textAlign = 'left';
    g.font = `600 ${this.fs(this.tall ? 17 : 14)}px ${OV}`;
    g.fillText('All 555. In town the last four will do.', 18, this.tall ? 66 : top - 17, w - 36);
    g.fillStyle = 'rgba(44,36,28,.75)';
    g.fillRect(18, top - 7, w - 36, 2);
    this.pages.forEach(([n, d], i) => {
      const [x0, y0, cw, rh] = this.row(i),
        x1 = x0 + cw,
        y = y0 + rh * 0.72;
      g.fillStyle = '#2c241c';
      g.font = `700 ${f * 1.02}px ${CP}`;
      g.textAlign = 'right';
      g.fillText(last4(d), x1, y);
      const b = x1 - 6 - g.measureText(last4(d)).width,
        p = this.o.pencil?.[last4(d)];
      g.font = `600 ${f}px ${OV}`;
      g.textAlign = 'left';
      const nw = Math.min(g.measureText(n).width, b - 4 - x0),
        a = x0 + 6 + nw;
      g.fillText(n, x0, y, nw);
      g.fillStyle = 'rgba(44,36,28,.4)';
      for (let q = a; q < b; q += 6) g.fillRect(q, y - 2, 1.8, 1.8);
      g.font = `400 ${f * 0.98}px ${PM}`;
      const pw = p ? g.measureText(p).width + (this.tall ? 10 : 2) : 0;
      /* pencilled in, if there is room for it */
      if (p && pw < b - a + 14) {
        g.save();
        g.translate((a + b) / 2 + (this.tall ? 18 : 0), y);
        g.rotate(-0.04);
        g.fillStyle = '#e9dcae';
        g.fillRect(-pw / 2, -f * 0.8, pw, f);
        g.fillStyle = '#3f5a8a';
        g.textAlign = 'center';
        g.fillText(p, 0, 0);
        g.restore();
      }
    });
  }
  /** the receiver. Drawn lying, ear on the right */
  private handset(g: G, x: number, y: number, len: number, a: number, k: number) {
    const booth = this.kind === 'booth',
      c = this.shell,
      ink = tone(c, -0.78),
      h = len / 2;
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.scale(k, k);
    const p: P2[] = [
      [-h, -8],
      [-h + 14, -37],
      [-h + 58, -43],
      [-h + 108, -28],
      [0, -23],
      [h - 108, -28],
      [h - 58, -43],
      [h - 14, -37],
      [h, -8],
      [h - 6, 24],
      [h - 48, 38],
      [h - 104, 26],
      [0, 21],
      [-h + 104, 26],
      [-h + 48, 38],
      [-h + 6, 24],
    ];
    g.shadowColor = 'rgba(0,0,0,.6)';
    g.shadowBlur = 18;
    g.shadowOffsetY = 9;
    through(g, p, true);
    g.fillStyle = grad(g, 0, -42, 0, 40, [0, tone(c, 0.3)], [0.3, c], [1, tone(c, -0.5)]);
    g.fill();
    g.shadowColor = 'transparent';
    g.strokeStyle = ink;
    g.lineWidth = 3.4;
    g.stroke();
    /* the caps that screw off */
    for (const q of [-1, 1]) {
      g.strokeStyle = ink;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(q * (h - 92), -34);
      g.quadraticCurveTo(q * (h - 84), 0, q * (h - 92), 30);
      g.stroke();
    }
    g.strokeStyle = 'rgba(255,240,215,.42)';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(-h + 34, -29);
    g.quadraticCurveTo(-h + 82, -32, -h + 128, -17);
    g.quadraticCurveTo(0, -12, h - 128, -17);
    g.quadraticCurveTo(h - 82, -32, h - 34, -29);
    g.stroke();
    if (booth) {
      g.fillStyle = '#9aa19c';
      rr(g, -h - 16, -12, 24, 24, 4);
      g.fill();
      g.stroke();
    }
    g.restore();
  }
  /** a coiled cord, or a steel one */
  private cord(g: G, a: P2, b: P2) {
    const steel = this.kind === 'booth',
      c = steel ? '#a7aeaa' : this.shell,
      dx = b[0] - a[0],
      dy = b[1] - a[1],
      d = Math.hypot(dx, dy) || 1,
      sag = clamp(190 - d * 0.28, 26, 160),
      at = (k: number): P2 => [a[0] + dx * k, a[1] + dy * k + Math.sin(k * PI) * sag],
      p: P2[] = [];
    if (steel) for (let i = 0; i <= 40; i++) p.push(at(i / 40));
    else {
      const n = 30;
      for (let i = 0; i <= n * 9; i++) {
        const k = i / (n * 9),
          q = at(k),
          w = k * n * TAU;
        p.push([q[0] + Math.cos(w) * 10, q[1] + Math.sin(w) * 10]);
      }
    }
    g.lineJoin = g.lineCap = 'round';
    g.strokeStyle = 'rgba(0,0,0,.35)';
    g.lineWidth = steel ? 17 : 6;
    g.save();
    g.translate(3, 7);
    line(g, ...p);
    g.stroke();
    g.restore();
    g.strokeStyle = tone(c, -0.75);
    g.lineWidth = steel ? 17 : 7.5;
    line(g, ...p);
    g.stroke();
    g.strokeStyle = steel ? c : c === BLACK ? '#3a3430' : tone(c, -0.08);
    g.lineWidth = steel ? 12 : 4;
    g.stroke();
    if (steel) {
      g.strokeStyle = 'rgba(20,26,26,.55)';
      g.lineWidth = 12;
      g.lineCap = 'butt';
      g.setLineDash([2.4, 5]);
      g.stroke();
      g.setLineDash([]);
    }
  }
  draw(g: G) {
    const L = this.L,
      { W, H } = L,
      p = this.ph,
      desk = this.kind === 'desk',
      up = this.lift.x,
      f = this.fs(L.s),
      shake = this.o.ringing && p === 'down' && this.tick_ < 1.2 ? Math.sin(this.t * 90) * 2.4 : 0,
      touch = E.input.dev === 'touch' && !this.bot;
    this.boxes = {};
    put(g, this.pic, 0, 0);
    /* a real lamp has real moths */
    if (this.kind === 'booth' && !this.o.inside)
      for (let i = 0; i < 3; i++) {
        const a = this.t * (1.1 + i * 0.37) + i * 2.1;
        moth(
          g,
          W * (this.tall ? 0.72 : 0.3) + Math.cos(a) * (70 + i * 30) + Math.sin(a * 2.7) * 18,
          26 + Math.sin(a * 1.4) * 34 + 20 * i,
          0.62 + i * 0.1,
          Math.abs(Math.sin(this.t * 21 + i)),
          a,
          '#efe2c4',
        );
      }
    if (desk) this.drawDial(g);
    else this.drawKeys(g);
    if (this.kind === 'booth') this.drawCoins(g);
    /* receiver and cord */
    const on = desk ? L.hsD : L.hsV,
      off = desk ? L.off : L.offV,
      k = clamp(up, 0, 1.2),
      x = lerp(on[0], off[0], k) + shake,
      y = lerp(on[1], off[1], k) - Math.sin(clamp(k) * PI) * 40 - Math.abs(shake),
      a = lerp(on[3], off[2], k),
      z = lerp(this.tall && !desk ? 0.9 : 1, off[3], k),
      from: P2 = desk ? [L.dial[0] - (L.dial[2] / 152) * 236, L.dial[1] + (L.dial[2] / 152) * 196] : [L.hsV[0] - 6, L.body[1] + L.body[3] - 14],
      me = (on[2] / 2 - 6) * z,
      to: P2 = [x - Math.cos(a) * me, y - Math.sin(a) * me];
    this.cord(g, from, to);
    this.handset(g, x, y, on[2], a, z);
    if (this.heard && p !== 'down') this.drawHeard(g, f);
    /* paper */
    if (!this.tall) {
      if (this.pages.length) put(g, this.pageP, L.page[0] - 20, L.page[1] - 14);
      if (this.pages.length && !touch) {
        const i = this.on(...L.page) && !this.keys ? this.rowAt(this.cx, this.cy) : -1;
        if (i >= 0) this.mark(g, i);
      }
    } else if (this.pages.length) this.booklet(g);
    this.drawPad(g);
    if (this.o.note) this.drawNote(g);
    /* the finger */
    if (!touch && p !== 'down' && p !== 'out_' && !this.reading) this.drawFinger(g);
    /* words */
    const s = f,
      less = (k: number) => this.fs(L.s * k),
      a1 = smooth(0.2, 0.6, this.pt);
    if (p === 'down') {
      const q = desk ? [L.hsD[0], L.hsD[1]] : [L.hsV[0] + (this.tall ? 40 : 10), L.hsV[1]];
      this.boxes.pick = cue(g, q[0], q[1], 'use', this.o.ringing ? 'Answer' : 'Pick up', s, a1);
      if (!this.o.stay)
        this.boxes.leave = cue(g, this.tall ? 66 : 82, H - 34, 'act', this.o.ringing ? 'Let it ring' : 'Leave', less(0.86), a1 * 0.86);
      if (this.kind === 'booth' && !this.opened && !this.o.ringing)
        cue(g, L.ret[0] + L.ret[2] / 2 - (this.tall ? 12 : 0), L.ret[1] + L.ret[3] / 2, 'alt', this.tall ? '' : 'Coin return', less(0.8), a1 * 0.8);
    } else if (p !== 'out_') {
      const long = (p === 'busy' && this.pt > 1) || (p === 'ring' && this.rings > 4);
      this.boxes.hang = cue(g, this.tall ? 78 : 92, H - 34, 'act', 'Hang up', less(long ? 1 : 0.86), a1 * (long ? 1 : 0.8));
      if (((p === 'up' && !this.digits) || p === 'coins') && this.kind === 'booth' && !this.paid)
        this.boxes.coins =
          this.dimes > 1
            ? cue(g, L.slot[0] - (this.tall ? 52 : 6), L.slot[1] + (this.tall ? 70 : 62), 'use', 'Two dimes', s, a1)
            : cue(
                g,
                L.slot[0] - (this.tall ? 60 : 20),
                L.slot[1] + (this.tall ? 70 : 62),
                '',
                this.dimes ? 'One dime. It wants two.' : 'No dimes',
                less(0.9),
                a1,
              );
    }
    /* soft edges */
    g.save();
    g.globalCompositeOperation = 'destination-out';
    for (const [xa, ya, xb, yb, x0, y0, ww, hh] of [
      [0, 0, 40, 0, 0, 0, 40, H],
      [W, 0, W - (this.tall ? 10 : 24), 0, W - 24, 0, 24, H],
      [0, 0, 0, 14, 0, 0, W, 14],
      [0, H, 0, H - 14, 0, H - 14, W, 14],
    ]) {
      if (this.tall && x0 === 0 && ww === 40) continue;
      g.fillStyle = grad(g, xa, ya, xb, yb, [0, 'rgba(0,0,0,1)'], [1, 'rgba(0,0,0,0)']);
      g.fillRect(x0, y0, ww, hh);
    }
    g.restore();
    if (this.open > 0.01) {
      g.fillStyle = `rgba(6,8,8,${0.7 * this.open})`;
      g.fillRect(0, 0, W, H);
      g.save();
      g.translate(L.page[0] - 20 + (1 - this.open) * 300, L.page[1] - 14 - (1 - this.open) * 300);
      g.rotate((1 - this.open) * 0.3);
      g.globalAlpha = this.open;
      put(g, this.pageP, 0, 0);
      g.restore();
    }
  }
  /** a pencil ring round a name */
  private mark(g: G, i: number) {
    const [x, y] = this.L.page,
      [a, b, w, h] = this.row(i);
    g.fillStyle = 'rgba(200,80,47,.16)';
    g.fillRect(x + a - 7, y + b + 1, w + 14, h - 2);
  }
  private drawHeard(g: G, f: number) {
    const x = this.tall ? 92 : 150,
      y = this.tall ? (this.kind === 'desk' ? 212 : 196) : 47;
    g.save();
    g.font = `600 ${this.fs(this.L.s * 0.82)}px ${OV}`;
    const w = g.measureText(this.heard).width;
    /* the little waves are on the dark too: some telephones are as pale as they are */
    rr(g, x - 42, y - f * 0.8, w + 56, f * 1.5, 9);
    g.fillStyle = 'rgba(8,16,17,.72)';
    g.fill();
    g.fillStyle = CREAM;
    g.textAlign = 'left';
    g.fillText(this.heard, x, y + f * 0.2);
    g.strokeStyle = 'rgba(247,236,214,.75)';
    g.lineWidth = 2.4;
    for (let i = 0; i < 3; i++) {
      g.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(this.t * 7 - i * 0.8));
      g.beginPath();
      g.arc(x - 34, y - 1, 6 + i * 7, -0.7, 0.7);
      g.stroke();
    }
    g.restore();
  }
  private drawDial(g: G) {
    const [x, y, r] = this.L.dial,
      s = r / 152;
    g.save();
    g.translate(x, y);
    g.save();
    g.shadowColor = 'rgba(0,0,0,.55)';
    g.shadowBlur = 8;
    g.shadowOffsetY = 4;
    g.rotate(this.turn);
    g.drawImage(this.wheel.c, -this.wheel.w / 2, -this.wheel.h / 2, this.wheel.w, this.wheel.h);
    g.restore();
    /* light that does not turn with it */
    g.globalCompositeOperation = 'soft-light';
    const q = g.createLinearGradient(-r, -r, r, r);
    q.addColorStop(0, 'rgba(255,255,255,.55)');
    q.addColorStop(0.45, 'rgba(255,255,255,0)');
    q.addColorStop(1, 'rgba(0,0,0,.55)');
    g.fillStyle = q;
    g.beginPath();
    g.arc(0, 0, r, 0, TAU);
    g.fill();
    g.globalCompositeOperation = 'source-over';
    /* the stop */
    g.rotate(STOP);
    g.fillStyle = '#e4e7df';
    g.strokeStyle = '#1a1614';
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(r + 14 * s, -8 * s);
    g.lineTo(r * 0.78, -7 * s);
    g.quadraticCurveTo(r * 0.6, -4 * s, r * 0.58, 9 * s);
    g.quadraticCurveTo(r * 0.72, 7 * s, r + 14 * s, 9 * s);
    g.closePath();
    g.fill();
    g.stroke();
    g.restore();
    if ((this.keys || this.bot) && this.mode === 'rest' && this.ph === 'up') {
      const h = this.hole(this.sel);
      g.strokeStyle = '#ffb454';
      g.lineWidth = 4;
      g.beginPath();
      g.arc(h[0], h[1], r * 0.2, 0, TAU);
      g.stroke();
    }
  }
  private drawKeys(g: G) {
    const booth = this.kind === 'booth';
    KEYS.forEach((n, i) => {
      const [x, y, w, h] = this.keyAt(i),
        d = clamp(this.press[i] * 1.6),
        c = booth ? '#b9beb8' : '#efe6d0',
        yy = y + d * 5;
      rr(g, x + 1, y + 5, w - 2, h + 2, 11);
      g.fillStyle = 'rgba(0,0,0,.6)';
      g.fill();
      rr(g, x, yy, w, h, 10);
      g.fillStyle = grad(g, x, yy, x, yy + h, [0, tone(c, 0.34 - d * 0.3)], [0.5, tone(c, -d * 0.12)], [1, tone(c, -0.24 - d * 0.1)]);
      g.fill();
      g.strokeStyle = 'rgba(16,14,12,.86)';
      g.lineWidth = 2;
      g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.55)';
      g.lineWidth = 1.6;
      line(g, [x + 11, yy + 3.5], [x + w - 11, yy + 3.5]);
      g.stroke();
      g.fillStyle = '#1d1a18';
      g.textAlign = 'center';
      const l = LETTERS[i === 10 ? 9 : i] || '';
      g.font = `800 ${h * 0.47}px ${OV}`;
      if (n === '*' || n === '#' || !l) {
        g.font = `800 ${h * (n === '*' ? 0.7 : 0.5)}px ${OV}`;
        g.fillText(n, x + w / 2, yy + h * (n === '*' ? 0.82 : 0.66));
      } else {
        g.fillText(n, x + w / 2, yy + h * 0.52);
        g.fillStyle = 'rgba(29,26,24,.72)';
        g.font = `700 ${this.fs(12.5)}px ${OV}`;
        g.fillText(l, x + w / 2, yy + h * 0.86, w - 12);
      }
      if ((this.keys || this.bot) && i === this.selK && this.ph === 'up') {
        g.strokeStyle = '#ffb454';
        g.lineWidth = 4;
        rr(g, x - 4, yy - 4, w + 8, h + 8, 13);
        g.stroke();
      }
    });
  }
  private drawCoins(g: G) {
    const L = this.L,
      [rx, ry, rw, rh] = L.ret,
      dime = (x: number, y: number, sx = 1, a = 0) => {
        g.save();
        g.translate(x, y);
        g.rotate(a);
        g.scale(sx, 1);
        const q = g.createLinearGradient(-11, -11, 11, 11);
        q.addColorStop(0, '#f2f4ee');
        q.addColorStop(0.5, '#b9beb8');
        q.addColorStop(1, '#7c827d');
        g.fillStyle = q;
        g.beginPath();
        g.arc(0, 0, 13, 0, TAU);
        g.fill();
        g.strokeStyle = '#33393a';
        g.lineWidth = 1.6;
        g.stroke();
        g.restore();
      };
    /* in the return, and the little steel door over it */
    if (this.back > 0.02) {
      dime(rx + rw * 0.36, ry + rh - 15);
      dime(rx + rw * 0.58, ry + rh - 17, 1, 1);
    }
    if (this.o.flap && !this.taken && this.flapK > 0.05) dime(rx + rw * 0.5, ry + rh - 15);
    g.save();
    g.translate(rx, ry);
    const o = this.flapK;
    g.fillStyle = grad(g, 0, 0, 0, rh, [0, '#d2d6cf'], [1, '#6d7470']);
    rr(g, 2, 2, rw - 4, (rh - 4) * (1 - 0.82 * o), 5);
    g.fill();
    g.strokeStyle = '#1c2222';
    g.lineWidth = 2;
    g.stroke();
    if (o < 0.5) {
      g.fillStyle = 'rgba(20,26,26,.4)';
      rr(g, rw * 0.3, rh * 0.6, rw * 0.4, rh * 0.24, 6);
      g.fill();
    }
    g.restore();
    /* on their way in */
    if (this.coinsK < 1)
      for (let i = 0; i < 2; i++) {
        const k = smooth(i * 0.42, i * 0.42 + 0.42, this.coinsK);
        if (k > 0 && k < 1)
          dime(lerp(L.slot[0] + 110, L.slot[0], k), lerp(L.slot[1] + 80, L.slot[1] - 4, k) - Math.sin(k * PI) * 30, lerp(1, 0.22, k), 0);
      }
    /* what is left of them, on top of the box */
    if (this.dimes < 90)
      for (let i = 0; i < Math.min(12, this.dimes); i++) dime(L.win[0] + L.win[2] + 24 + (i % 2) * 7, L.win[1] + L.win[3] - 6 - i * 4.4);
  }
  private drawPad(g: G) {
    const [x, y, w, h] = this.L.pad,
      old = (this.o.pad || []).slice(-3),
      n = this.digits || (this.ph === 'down' || this.ph === 'up' ? '' : this.number === '0' ? '0' : last4(this.number)),
      /* alone on the page, or under the ones before it */
      alone = !old.length && (!this.wrote || !!this.o.note),
      f = alone ? 41 : this.tall ? 34 : 32;
    g.save();
    g.translate(x + w / 2, y + h / 2);
    g.rotate(-0.03);
    sheet(g, -w / 2, -h / 2, w, h, { c: '#f3e9a8', seed: 5, shadow: 10, ruled: this.tall ? 26 : 24 });
    g.fillStyle = 'rgba(160,60,40,.75)';
    g.fillRect(-w / 2, -h / 2, w, 9);
    g.fillStyle = 'rgba(70,74,84,.62)';
    g.textAlign = 'left';
    g.font = `400 ${this.fs(16)}px ${PM}`;
    old.forEach((q, i) => {
      const yy = -h / 2 + 32 + i * (this.tall ? 24 : 20);
      const t = q === '0' ? 'Oper.' : last4(q);
      g.fillText(t, -w / 2 + 14, yy);
      g.strokeStyle = 'rgba(70,74,84,.62)';
      g.lineWidth = 1.8;
      line(g, [-w / 2 + 10, yy - 4], [-w / 2 + 18 + g.measureText(t).width, yy - 7]);
      g.stroke();
    });
    /* the one that is being dialled */
    g.fillStyle = '#33405c';
    g.font = `400 ${f}px ${PM}`;
    g.textAlign = alone ? 'center' : 'right';
    g.fillText(inked(n), alone ? 0 : w / 2 - 14, alone ? h * 0.2 : h / 2 - 16, w - 24);
    g.textAlign = 'right';
    if (this.wrote && !this.o.note) {
      g.fillStyle = 'rgba(90,94,104,.9)';
      g.font = `400 ${this.fs(21)}px ${PM}`;
      g.fillText(this.wrote, w / 2 - 14, -h / 2 + 40);
      g.strokeStyle = 'rgba(200,80,47,.8)';
      g.lineWidth = 2.4;
      const q = g.measureText(this.wrote).width;
      g.beginPath();
      g.ellipse(w / 2 - 14 - q / 2, -h / 2 + 33, q / 2 + 11, 17, -0.05, 0.3, TAU + 0.1);
      g.stroke();
    }
    g.restore();
  }
  private drawNote(g: G) {
    const n = this.o.note!,
      [x, y, w, h] = this.L.note;
    g.save();
    g.translate(x + w / 2, y + h / 2);
    g.rotate(0.05);
    sheet(g, -w / 2, -h / 2, w, h, { c: '#ece2cc', seed: 14, shadow: 11, ruled: 21, torn: true });
    g.fillStyle = '#4a4a58';
    g.textAlign = 'center';
    g.font = `400 ${this.fs(16)}px ${PM}`;
    wrap(g, n.text, 0, -h / 2 + (this.tall ? 38 : 32), w - 20, this.fs(20));
    g.font = `400 ${this.tall ? 29 : 30}px ${PM}`;
    g.fillStyle = '#2f3a5c';
    g.fillText(dash(n.number), 0, h / 2 - 20, w - 18);
    g.restore();
  }
  /** upright, the book is shut until you touch it */
  private booklet(g: G) {
    g.save();
    g.translate(398, 90);
    g.rotate(0.04);
    g.fillStyle = 'rgba(0,0,0,.4)';
    rr(g, -62, -70, 132, 152, 4);
    g.fill();
    g.fillStyle = '#e9dcae';
    rr(g, -60, -74, 128, 150, 3);
    g.fill();
    g.fillStyle = grad(g, -66, -76, 66, 76, [0, '#3f6a78'], [1, '#234550']);
    rr(g, -66, -76, 128, 150, 4);
    g.fill();
    g.strokeStyle = '#12262c';
    g.lineWidth = 2.6;
    g.stroke();
    g.fillStyle = '#f2ead6';
    g.textAlign = 'center';
    g.font = `400 29px ${CAP}`;
    g.fillText('Marrow', -2, -24);
    g.font = `700 ${this.fs(18)}px ${OV}`;
    g.fillText('Who is who', -2, 8);
    g.font = `700 ${this.fs(18)}px ${CP}`;
    g.fillText('1986', -2, 52);
    g.restore();
  }
  private drawFinger(g: G) {
    const L = this.L,
      desk = this.kind === 'desk';
    let to: P2 = [L.W * (this.tall ? 0.8 : 0.58), L.H * 0.93],
      k = this.poked;
    if (desk && this.mode !== 'rest' && this.mode !== 'back') {
      to = this.hole(this.gd || 1, this.turn);
      k = 1;
    } else if (this.keys || this.bot) {
      if (desk) to = this.hole(this.sel);
      else {
        const q = this.keyAt(this.selK);
        to = [q[0] + q[2] * 0.56, q[1] + q[3] * 0.62 + (1 - this.poked) * 10];
      }
    } else to = [this.cx, this.cy];
    if (this.ph !== 'up') to = [L.W * (this.tall ? 0.86 : 0.6), L.H * 0.98];
    const q =
      desk && this.mode === 'auto' ? 0.55 : this.ptr || (desk && this.mode === 'drag') || (!this.keys && !this.bot && this.ph === 'up') ? 0.75 : 0.28;
    this.finger = [lerp(this.finger[0], to[0], q), lerp(this.finger[1], to[1], q)];
    poke(g, this.finger[0], this.finger[1], { ...this.h, size: (this.h.size ?? 1) * (this.tall ? 0.86 : 0.8) }, L.from, k);
  }
}
/** the last four digits of a number */
export const last4 = (n: string) => n.replace(/\D/g, '').slice(-4);
/** four figures that are no number in Marrow, but a year in which somebody saw a light: 1951 to 1986 */
export const isYear = (n: string) => /^\d{4}$/.test(n) && +n >= 1951 && +n <= 1986;
/** as far as it has been dialled: 1-555-01, or 195 on the way to a year */
const inked = (n: string) => {
  const far = n[0] === '1' && n.length > 1 && !/^19([5-8]\d?)?$/.test(n);
  return (far ? '1-' : '') + (far ? n.slice(1) : n).replace(/^(5\d\d)(\d+)$/, '$1-$2');
};
/** 5550136, or only 0136, as it is written: 555-0136 */
export const dash = (n: string) => {
  const d = n.replace(/\D/g, '');
  return d.length < 4 || isYear(d) ? d : d.length === 4 ? '555-' + d : d.slice(0, 3) + '-' + d.slice(3);
};
