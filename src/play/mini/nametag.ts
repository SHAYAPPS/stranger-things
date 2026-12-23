// Number 12, `forty-lanterns`. His father's locker at the dam: a dial with sixty numbers, and a date he ought to know by heart.
// Turn to the month, back to the day, on to the year, lift the handle. And then it sticks, as they all do, and wants a thump.
import { A } from '../../core/audio';
import { E, settings } from '../../core/engine';
import { clamp, damp, lerp, rng, smooth, PI, TAU } from '../../core/util';
import {
  bake,
  Bench,
  clink,
  rustle,
  brushed,
  buzz,
  CP,
  CREAM,
  cue,
  fist,
  glowAt,
  grad,
  grain,
  HANDS,
  line,
  OV,
  Pic,
  PM,
  put,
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
  pinch,
} from './workbench';
/** Lorraine Whitlock's birthday, until somebody decides on another one: she turns forty in 1986 */
export const MOMS_DAY: [number, number, number] = [10, 9, 46];
export interface TagOut {
  /** wrong combinations before the right one */
  tries: number;
  secs: number;
  /** he put his name on the tag of the present */
  signed: boolean;
}
export interface TagOpts {
  /** month, day, year (0..59). Default: `MOMS_DAY` */
  code?: [number, number, number];
  /** what is typed on the door, and on the two doors beside it */
  name?: string;
  beside?: [string, string];
  /** what he wrote over the three blanks. '' for no note at all */
  note?: string;
  /** whose hands */
  who?: string | HandLook;
  /** the present on the shelf: who it is for, and what stands on the tag before the gap. `null` for no present */
  gift?: { to: string; from: string; name: string } | null;
  /** the first lines on the card */
  card?: [string, string];
  /** he fixed the first, second, third number: which, and is it right */
  onNumber?: (i: number, right: boolean) => void;
  /** the handle did not move: how often by now */
  onWrong?: (n: number) => void;
  /** the numbers were right, and it sticks */
  onJam?: () => void;
  /** he hits the door: 1, 2. It can be heard */
  onThump?: (i: number) => void;
  /** open, and everything in it to be seen */
  onOpen?: () => void;
  onSign?: () => void;
  onCard?: () => void;
}
const WIDE = {
    W: 1000,
    H: 640,
    door: [238, 716],
    c: [446, 388],
    R: 138,
    lever: [646, 392],
    dent: [664, 566],
    plate: [476, 196],
    pad: [866, 300, 226, 330],
    from: [640, 880],
    shelf: 214,
    tag: [600, 128],
    card: [512, 420],
    s: 22,
  },
  TALL = {
    W: 480,
    H: 760,
    door: [22, 458],
    c: [186, 470],
    R: 128,
    lever: [396, 476],
    dent: [408, 672],
    plate: [240, 104],
    pad: [240, 228, 330, 150],
    from: [420, 1010],
    shelf: 232,
    tag: [352, 142],
    card: [270, 460],
    s: 19,
  };
type Phase = 'dial' | 'lift' | 'jam' | 'swing' | 'in' | 'take';
export class NameTag extends Bench<TagOut> {
  cls = 'dimmed';
  L = upright() ? TALL : WIDE;
  code: [number, number, number];
  phase: Phase = 'dial';
  /** where the dial stands, in numbers */
  p = 0;
  nums: number[] = [];
  tries = 0;
  signed = false;
  private pt = 0;
  private dir = 0;
  private first = 1;
  private far = 0;
  private rev = 0;
  private cand: number | null = null;
  private rest = 0;
  private keyT = 0;
  private grabbed = false;
  private vis = 0;
  private lines: { n: number[]; bad: boolean }[] = [];
  private lever = new Spring(0, 300, 14);
  private shove = new Spring(0, 520, 15);
  private hits = 0;
  private hand = 0;
  private open = 0;
  private swing = new Spring(0, 26, 1.7);
  private sign = 0;
  private right = false;
  private dip = 0;
  /** where the dial was a moment ago */
  private stood = 0;
  /** the test player is on his way back from this number */
  private away = -1;
  private dust: { x: number; y: number; vx: number; vy: number; t: number }[] = [];
  private pic!: Pic;
  private doorPic!: Pic;
  private backPic!: Pic;
  private inPic!: Pic;
  private dial!: Pic;
  private h: HandLook;
  constructor(public o: TagOpts = {}) {
    super([WIDE.W, WIDE.H], [TALL.W, TALL.H]);
    this.long = true;
    this.code = (o.code ?? MOMS_DAY).map((n) => ((n % 60) + 60) % 60) as [number, number, number];
    const w = o.who ?? 'dez';
    this.h = typeof w === 'string' ? HANDS[w] || HANDS.dez : w;
    this.warp = 4;
  }
  private get gift() {
    return this.o.gift === undefined ? { to: 'Lorraine', from: 'Marcus and', name: 'Dez' } : this.o.gift;
  }
  begin() {
    this.paint();
  }
  protected laid() {
    this.L = this.tall ? TALL : WIDE;
    this.grabbed = false;
    this.dust = [];
    this.paint();
  }
  /** the number under the mark */
  get n() {
    return ((Math.round(this.p) % 60) + 60) % 60;
  }
  private set(p: Phase) {
    this.phase = p;
    this.pt = 0;
  }
  robot(dt: number) {
    if (this.phase === 'dial') {
      const i = this.nums.length,
        d = i % 2 ? -1 : 1,
        want = this.code[i];
      if (this.away === i) return this.turn(-d * 24 * dt);
      /* somebody else may have begun the wrong way round. Then he lifts it all the same, and starts again */
      if (this.n === want && (this.dir === d || i === 2)) {
        if (this.rest < 0.5) return;
        if (i === 2) this.tap = true;
        else this.away = i;
        return;
      }
      const left = ((((want - this.p) * d) % 60) + 60) % 60;
      this.turn(d * Math.min(left || 1, 30 * dt));
    } else if (this.pt > 0.8) {
      if (this.phase === 'in' && this.gift && !this.signed) this.other = true;
      else this.tap = this.phase !== 'swing' && this.phase !== 'take' && (!this.sign || this.sign >= 1);
    }
  }
  play(dt: number) {
    const L = this.L,
      ph = this.phase;
    this.pt += dt;
    this.vis = damp(this.vis, ph === 'dial' ? 1 : 0, 7, dt);
    this.dip = damp(this.dip, 0, 10, dt);
    if (ph === 'dial') this.dialing(dt);
    this.lever.to(ph === 'lift' ? (this.right ? 1 : this.pt < 0.1 ? 0.34 : 0) : ph === 'jam' || ph === 'swing' ? 1 : 0, dt);
    this.shove.to(ph === 'jam' ? 7 : 0, dt);
    if (ph === 'lift') {
      if (!this.right && this.pt > 0.55) {
        this.set('dial');
        this.rest = 0;
      }
      if (this.right && this.pt > 0.42) {
        this.set('jam');
        this.o.onJam?.();
        snd(
          (d, t) => {
            A.osc(d, t, 180, 0.1, 0.5, { w: 'square', to: 90 });
            A.nz(d, t, 0.12, 0.5, { f: 900, q: 1.6 });
          },
          { rev: 0.35 },
        );
      }
    }
    if (ph === 'jam') {
      this.hand = Math.max(0, this.hand - dt * 3.4);
      if (this.tap && this.pt > 0.35 && this.hand <= 0.1) this.hit();
    }
    if (ph === 'swing') {
      this.hand = Math.max(0, this.hand - dt * 3);
      this.open = Math.min(1, this.open + dt / 1.05);
      if (this.open >= 1) {
        this.set('in');
        this.o.onOpen?.();
      }
    }
    this.swing.to(0, dt);
    if (this.sign > 0 && this.sign < 1) {
      const s = this.sign;
      this.sign = Math.min(1, s + dt / 1.1);
      if (Math.floor(s * 9) !== Math.floor(this.sign * 9)) A.sfx('paper', { v: 0.12, r: 1.5 });
      if (this.sign >= 1) this.o.onSign?.();
    }
    if (ph === 'in') {
      const t = L.tag,
        k = L.card,
        onTag = this.ptr && this.gift && this.on(t[0] - 86, t[1] - 60, 172, 104);
      if ((this.other || onTag) && this.gift && !this.signed) {
        this.signed = true;
        this.sign = 0.001;
      } else if (
        this.pt > 0.5 &&
        this.tap &&
        !onTag &&
        (!this.sign || this.sign >= 1) &&
        (!this.ptr || this.on(k[0] - 90, k[1] - 130, 180, 270, 30) || this.pt > 3)
      ) {
        this.set('take');
        snd(
          (d, t) => {
            A.nz(d, t, 0.05, 0.4, { f: 2200, q: 2 });
            A.osc(d, t + 0.02, 1300, 0.05, 0.12, { w: 'triangle' });
          },
          { rev: 0.2 },
        );
        rustle(0.7);
      }
    }
    if (ph === 'take' && this.pt > 1.7 && !this.ended) {
      this.o.onCard?.();
      this.win({ tries: this.tries, secs: this.t, signed: this.signed }, 0.5);
    }
    for (const q of this.dust) {
      q.t += dt;
      q.vy += 60 * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
    }
    this.dust = this.dust.filter((q) => q.t < 1.4);
  }
  private dialing(dt: number) {
    const L = this.L,
      c = L.c as P2,
      lv = L.lever as P2;
    if (this.ptr) this.grabbed = this.near(c[0], c[1], L.R + 34);
    if (!this.hold) this.grabbed = false;
    if (!this.grabbed) this.latch = false;
    /* a hand on the dial, the stick going round, or left and right */
    if (this.hold && this.grabbed && !this.keys) this.turn((this.spin(c[0], c[1]) / TAU) * 60);
    const tw = this.twirl();
    if (tw) this.turn((tw / TAU) * 60);
    else if (this.nx) {
      this.turn(this.nx);
      this.keyT = 0;
    } else if (Math.abs(this.ax) > 0.45) {
      this.keyT += dt;
      if (this.keyT > 0.36) this.turn(this.ax * lerp(9, 34, smooth(0.3, 1.8, this.keyT)) * dt);
    } else this.keyT = 0;
    const still = Math.abs(this.p - this.stood) < 0.02;
    if (still) {
      this.rest += dt;
      if (!this.grabbed && Math.abs(this.ax) < 0.45) this.p = damp(this.p, Math.round(this.p), 18, dt);
      if (this.rest > 0.22 && this.rev < 4.5 && this.dir) this.cand = Math.round(this.p);
    } else this.rest = 0;
    this.stood = this.p;
    /* the handle */
    const lift = this.tap && (!this.ptr || (this.on(lv[0] - 58, lv[1] - 92, 116, 184) && !this.grabbed));
    if (lift) this.lift();
  }
  /** turn the dial by so many numbers; right is up */
  private turn(d: number) {
    if (!d) return;
    const a = Math.round(this.p),
      s = Math.sign(d);
    d = clamp(d, -6, 6);
    if (!this.dir) {
      this.dir = s;
      this.far = this.p;
      this.rev = 0;
      if (!this.nums.length) this.first = s;
    }
    this.p += d;
    if (s !== this.dir) this.rev += Math.abs(d);
    else if (this.rev > 0) this.rev = Math.max(0, this.rev - Math.abs(d));
    else {
      this.far = this.p;
      this.cand = null;
    }
    /* turned round: he meant the number where he stopped */
    const i = this.nums.length;
    if (i < 2 && s !== this.dir) {
      const c = (((this.cand ?? Math.round(this.far)) % 60) + 60) % 60;
      /* the right one counts from the first click away from it: the ninth comes right after the tenth. A wrong one may only have been too far */
      if (c === this.code[i] ? this.n !== c && this.rev > 0.5 : this.rev > 4.5) {
        this.nums.push(c);
        this.dir = s;
        this.rev = 0;
        this.cand = null;
        this.o.onNumber?.(i, c === this.code[i]);
        A.sfx('type', { v: 0.25, r: 0.7 });
        snd((d, t) => A.nz(d, t, 0.09, 0.22, { f: 3800, q: 1.2, a: 0.02 }));
      }
    }
    const b = Math.round(this.p);
    if (a !== b) this.clack();
  }
  /** every number clicks; the right one a little deeper, and more so the longer he needs */
  private clack() {
    const hot = this.n === this.code[Math.min(2, this.nums.length)],
      k = hot ? clamp(0.3 + this.tries * 0.3) : 0;
    snd((d, t) => {
      A.nz(d, t, 0.012, 0.24, { f: 2700 - 900 * k, q: 3 });
      if (k) A.osc(d, t, 240, 0.07, 0.3 * k, { to: 130 });
    });
    if (k) {
      this.dip = k;
      buzz(14, 0.3 * k);
    }
  }
  private lift() {
    const all = [...this.nums, this.n];
    if (all.length < 3) {
      /* too early: it only rattles, and the wheels behind it fall back */
      this.lever.v += 5;
      clink(0.6, 1500);
      if (this.nums.length) {
        this.lines.push({ n: this.nums, bad: true });
        this.nums = [];
        this.dir = 0;
        this.cand = null;
        rustle(0.3, 2400);
      }
      return;
    }
    this.right = all.every((v, i) => v === this.code[i]);
    this.o.onNumber?.(2, all[2] === this.code[2]);
    this.set('lift');
    if (this.right) {
      this.lines.push({ n: all, bad: false });
      buzz(40, 0.6);
      snd(
        (d, t) => {
          A.nz(d, t, 0.03, 0.6, { f: 1500, q: 2 });
          A.osc(d, t, 260, 0.08, 0.5, { w: 'square', to: 120 });
          A.osc(d, t + 0.05, 92, 0.16, 0.7, { to: 50 });
        },
        { rev: 0.3 },
      );
    } else {
      this.tries++;
      this.lines.push({ n: all, bad: true });
      if (this.lines.length > 3) this.lines.shift();
      this.nums = [];
      this.dir = 0;
      this.cand = null;
      snd(
        (d, t) => {
          for (const q of [0, 0.09, 0.2]) {
            A.nz(d, t + q, 0.03, 0.42, { f: 1900, q: 2.6 });
            A.osc(d, t + q, 310, 0.05, 0.2, { w: 'square', to: 190 });
          }
        },
        { rev: 0.3 },
      );
      this.o.onWrong?.(this.tries);
    }
  }
  /** the heel of the hand, down where the paint is gone */
  private hit() {
    this.hits++;
    this.hand = 1;
    this.shove.v -= 260;
    E.shake = Math.max(E.shake, 0.6);
    buzz(120, 1);
    const [x, y] = this.L.dent;
    for (let i = 0; i < 16; i++)
      this.dust.push({ x: x + this.rnd.r(-40, 40), y: y + this.rnd.r(-30, 20), vx: this.rnd.r(-60, 60), vy: this.rnd.r(-90, 10), t: 0 });
    const last = this.hits > 1;
    snd(
      (d, t) => {
        A.osc(d, t, 98, 0.4, 0.8, { to: 42 });
        A.nz(d, t, 0.16, 0.66, { k: 'pink', f: 620, q: 0.9 });
        for (let i = 0; i < 6; i++) A.nz(d, t + 0.05 + i * 0.055, 0.03, 0.3 / (1 + i * 0.5), { f: 2300 + 300 * (i % 2), q: 4 });
        /* and in the locker next door something falls over, and rolls */
        if (!last) {
          A.osc(d, t + 0.62, 330, 0.09, 0.22, { w: 'triangle', to: 210 });
          for (let i = 0; i < 9; i++) A.nz(d, t + 0.78 + i * (0.06 + i * 0.006), 0.03, 0.12, { f: 1400, q: 5 });
          A.osc(d, t + 1.62, 520, 0.05, 0.12, { w: 'triangle', to: 380 });
        }
      },
      { rev: 0.55 },
    );
    this.o.onThump?.(this.hits);
    if (last) {
      this.set('swing');
      this.swing.v = 7;
      A.sfx('creak', { v: 0.4 });
    } else this.pt = 0;
  }

  // ---------- the picture
  private paint() {
    const L = this.L,
      { W, H } = L,
      [x0, x1] = L.door,
      w = x1 - x0,
      [cx, cy] = L.c,
      R = L.R,
      green = '#6e8474',
      tall = this.tall,
      face = (g: G, x: number, w: number, seed: number) => {
        g.fillStyle = grad(
          g,
          x,
          0,
          x + w,
          0,
          [0, tone(green, -0.3)],
          [0.05, tone(green, 0.16)],
          [0.5, green],
          [0.95, tone(green, -0.16)],
          [1, tone(green, -0.45)],
        );
        g.fillRect(x, 0, w, H);
        g.save();
        g.beginPath();
        g.rect(x, 0, w, H);
        g.clip();
        grain(g, x, 0, w, H, 900, 0.1, seed);
        const r = rng(seed * 3);
        /* what thirty years of boots, brooms and lunch pails do */
        for (let i = 0; i < 34; i++) {
          const px = x + r() * w,
            py = H * (0.45 + 0.55 * Math.sqrt(r())),
            a = r() * PI,
            l = 6 + r() * 42;
          g.strokeStyle = r() < 0.55 ? `rgba(214,224,208,${0.35 * r()})` : `rgba(40,30,22,${0.4 * r()})`;
          g.lineWidth = 0.8 + r() * 1.8;
          line(g, [px, py], [px + Math.cos(a) * l, py + Math.sin(a) * l * 0.4]);
          g.stroke();
        }
        for (let i = 0; i < 9; i++) {
          const px = x + r() * w,
            py = H - r() * 120;
          g.fillStyle = `rgba(122,66,30,${0.25 + 0.4 * r()})`;
          g.beginPath();
          g.ellipse(px, py, 2 + r() * 7, 2 + r() * 5, r() * 3, 0, TAU);
          g.fill();
        }
        g.restore();
      },
      plate = (g: G, x: number, y: number, n: string, k = 1) => {
        rr(g, x - 92 * k, y - 21 * k, 184 * k, 42 * k, 4);
        g.fillStyle = 'rgba(0,0,0,.35)';
        g.fill();
        brushed(g, x - 90 * k, y - 22 * k, 180 * k, 40 * k, '#a7aaa0', 3);
        g.fillStyle = '#efe4c6';
        g.fillRect(x - 80 * k, y - 15 * k, 160 * k, 27 * k);
        g.fillStyle = 'rgba(80,50,10,.18)';
        g.fillRect(x - 80 * k, y + 8 * k, 160 * k, 4 * k);
        g.fillStyle = '#241d16';
        g.font = `700 ${this.fs(20 * k)}px ${CP}`;
        g.textAlign = 'center';
        g.fillText(n, x, y + 5 * k, 150 * k);
      };
    /* the neighbours, and the wall of doors */
    this.pic = bake(W, H, (g) => {
      g.fillStyle = '#0b0e0c';
      g.fillRect(0, 0, W, H);
      const nb = this.o.beside ?? ['B. NURMI', 'E. HAKALA'];
      if (tall) {
        face(g, -300, 312, 3);
        face(g, 468, 312, 4);
      } else {
        face(g, x0 - 12 - w, w, 3);
        face(g, x1 + 12, w, 4);
        plate(g, x0 - 12 - w * 0.36, L.plate[1], nb[0]);
        for (let i = 0; i < 5; i++) {
          rr(g, x0 - 12 - 176, 50 + i * 20, 130, 8, 4);
          g.fillStyle = 'rgba(8,14,10,.8)';
          g.fill();
        }
        /* from the year they voted on turning the clocks. Nurmi has not taken it off */
        g.save();
        g.translate(104, 344);
        g.rotate(-0.09);
        g.scale(this.fs(17) / 17, this.fs(17) / 17);
        rr(g, -66, -34, 132, 68, 7);
        g.fillStyle = '#d9a032';
        g.fill();
        g.strokeStyle = '#8a3a1c';
        g.lineWidth = 5;
        rr(g, -59, -27, 118, 54, 5);
        g.stroke();
        g.fillStyle = '#8a3a1c';
        g.textAlign = 'center';
        g.font = `800 17px ${OV}`;
        g.fillText('Leave the', 0, -4);
        g.fillText('clocks alone', 0, 16);
        g.restore();
      }
    });
    this.doorPic = bake(w, H, (g) => {
      g.translate(-x0, 0);
      face(g, x0, w, 6);
      for (let i = 0; i < (tall ? 3 : 5); i++) {
        const y = tall ? 20 + i * 18 : 44 + i * 21;
        rr(g, (x0 + x1) / 2 - 92, y, 184, 8.5, 4);
        g.fillStyle = 'rgba(8,14,10,.85)';
        g.fill();
        g.fillStyle = 'rgba(230,240,226,.3)';
        g.fillRect((x0 + x1) / 2 - 88, y + 9, 176, 1.6);
      }
      plate(g, L.plate[0], L.plate[1], this.o.name ?? 'M. WHITLOCK', tall ? 0.96 : 1.12);
      /* where it wants to be hit */
      const [dx, dy] = L.dent,
        r = rng(77);
      put(
        g,
        bake(132, 104, (q) => {
          q.fillStyle = grad(
            q,
            0,
            10,
            0,
            96,
            [0, 'rgba(6,14,10,.62)'],
            [0.42, 'rgba(6,14,10,.2)'],
            [0.62, 'rgba(230,240,224,.02)'],
            [1, 'rgba(236,244,230,.34)'],
          );
          q.fillRect(0, 0, 132, 104);
          q.globalCompositeOperation = 'destination-in';
          q.translate(66, 52);
          q.scale(1, 0.76);
          const m = q.createRadialGradient(0, 0, 26, 0, 0, 62);
          m.addColorStop(0, '#000');
          m.addColorStop(0.7, 'rgba(0,0,0,.75)');
          m.addColorStop(1, 'rgba(0,0,0,0)');
          q.fillStyle = m;
          q.fillRect(-70, -70, 140, 140);
        }),
        dx - 66,
        dy - 52,
      );
      /* paint knocked off by the same hand, two years of mornings */
      for (const [x, y, l] of [
        [-16, 2, 15],
        [4, -7, 21],
        [18, 6, 13],
        [-2, 10, 11],
      ]) {
        const o: P2[] = [];
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * TAU,
            d = l * (0.62 + 0.5 * r());
          o.push([dx + x + Math.cos(a) * d, dy + y + Math.sin(a) * d * 0.56]);
        }
        through(g, o, true);
        g.fillStyle = 'rgba(150,157,150,.62)';
        g.fill();
        g.strokeStyle = 'rgba(28,40,32,.4)';
        g.lineWidth = 1.2;
        g.stroke();
      }
      for (let i = 0; i < 9; i++) {
        g.fillStyle = `rgba(112,62,32,${0.3 + 0.3 * r()})`;
        g.beginPath();
        g.ellipse(dx + (r() - 0.5) * 62, dy + (r() - 0.5) * 32, 1.5 + r() * 4, 1 + r() * 2, r() * 3, 0, TAU);
        g.fill();
      }
      /* hinges */
      for (const y of [H * 0.12, H * 0.88]) {
        rr(g, x0 + 3, y - 30, 11, 60, 4);
        g.fillStyle = tone(green, -0.4);
        g.fill();
      }
      /* round the dial */
      g.save();
      g.shadowColor = 'rgba(0,0,0,.6)';
      g.shadowBlur = 16;
      g.shadowOffsetY = 7;
      g.fillStyle = '#777';
      g.beginPath();
      g.arc(cx, cy, R + 20, 0, TAU);
      g.fill();
      g.restore();
      g.fillStyle = grad(g, cx - R, cy - R, cx + R, cy + R, [0, '#e9ebe4'], [0.45, '#8f948c'], [0.55, '#a7aca3'], [1, '#53584f']);
      g.beginPath();
      g.arc(cx, cy, R + 20, 0, TAU);
      g.fill();
      g.fillStyle = '#111512';
      g.beginPath();
      g.arc(cx, cy, R + 3, 0, TAU);
      g.fill();
      /* the pocket of the handle */
      const [lx, ly] = L.lever;
      g.save();
      g.shadowColor = 'rgba(230,240,228,.35)';
      g.shadowBlur = 0;
      g.shadowOffsetY = 2;
      rr(g, lx - 45, ly - 84, 90, 168, 14);
      g.fillStyle = '#151c18';
      g.fill();
      g.restore();
      rr(g, lx - 45, ly - 84, 90, 168, 14);
      g.fillStyle = grad(g, 0, ly - 84, 0, ly + 84, [0, '#0c110e'], [1, '#39463d']);
      g.fill();
      g.strokeStyle = 'rgba(0,0,0,.6)';
      g.lineWidth = 3;
      g.stroke();
      for (const [a, b] of [
        [-60, -98],
        [60, -98],
        [-60, 98],
        [60, 98],
      ])
        screwHead(g, lx + a * 0.62, ly + b, 5.5);
    });
    /* the inside of the door: what his father looks at every night */
    this.backPic = bake(w, H, (g) => {
      g.fillStyle = grad(g, 0, 0, w, 0, [0, tone(green, -0.2)], [0.5, tone(green, -0.42)], [1, tone(green, -0.3)]);
      g.fillRect(0, 0, w, H);
      grain(g, 0, 0, w, H, 700, 0.1, 9);
      g.strokeStyle = 'rgba(0,0,0,.4)';
      g.lineWidth = 6;
      g.strokeRect(14, 14, w - 28, H - 28);
      /* a drawing in crayon */
      const pw = w * 0.74,
        ph = pw * 0.76,
        px = w * 0.13,
        py = H * (tall ? 0.26 : 0.2);
      g.save();
      g.translate(px + pw / 2, py + ph / 2);
      g.rotate(0.035);
      sheet(g, -pw / 2, -ph / 2, pw, ph, { c: '#f1e8d2', seed: 14 });
      crayon(g, pw, ph);
      g.restore();
      tape(g, px + pw * 0.12, py + 2, 70, 24, -0.6, '', { seed: 3 });
      tape(g, px + pw * 0.9, py + 8, 70, 24, 0.7, '', { seed: 4 });
      /* and her */
      const s = tall ? 0.86 : 1;
      g.save();
      g.translate(w * 0.34, H * (tall ? 0.72 : 0.77));
      g.rotate(-0.07);
      g.scale(s, s);
      sheet(g, -58, -70, 116, 140, { c: '#f4efe4', seed: 2 });
      g.fillStyle = grad(g, 0, -58, 0, 34, [0, '#d98a4a'], [1, '#6f3f4c']);
      g.fillRect(-48, -60, 96, 94);
      g.fillStyle = '#2a1712';
      g.beginPath();
      g.ellipse(2, -20, 30, 31, 0, 0, TAU);
      g.fill();
      g.fillStyle = '#8a5838';
      g.beginPath();
      g.ellipse(2, -10, 17, 22, 0, 0, TAU);
      g.fill();
      g.fillRect(-6, 6, 16, 14);
      g.fillStyle = '#e8c25a';
      through(
        g,
        [
          [-38, 34],
          [-24, 16],
          [2, 14],
          [28, 16],
          [42, 34],
        ],
        false,
      );
      g.fill();
      g.strokeStyle = '#2a1712';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(-4, -13, 3, PI * 1.1, PI * 1.9);
      g.stroke();
      g.beginPath();
      g.arc(8, -13, 3, PI * 1.1, PI * 1.9);
      g.stroke();
      g.strokeStyle = '#f7ecd6';
      g.lineWidth = 3;
      g.beginPath();
      g.arc(2, -4, 8, 0.25, PI - 0.25);
      g.stroke();
      g.restore();
    });
    this.inPic = bake(w, H, (g) => {
      g.fillStyle = grad(g, 0, 0, w, 0, [0, '#141a16'], [0.12, '#2c362f'], [0.86, '#27302a'], [1, '#0d110e']);
      g.fillRect(0, 0, w, H);
      g.fillStyle = grad(g, 0, 0, 0, H, [0, 'rgba(0,0,0,.45)'], [0.3, 'rgba(0,0,0,.05)'], [1, 'rgba(0,0,0,.6)']);
      g.fillRect(0, 0, w, H);
      grain(g, 0, 0, w, H, 800, 0.08, 5);
      const y = L.shelf,
        s = tall ? 0.9 : 1;
      /* shelf */
      g.fillStyle = 'rgba(0,0,0,.5)';
      g.fillRect(8, y, w - 16, 36);
      brushed(g, 8, y, w - 16, 14, '#77837a', 4);
      /* his hat */
      const hx = w * 0.235,
        hy = y;
      g.save();
      g.translate(hx, hy);
      g.scale(s, s);
      g.fillStyle = '#d9a032';
      g.beginPath();
      g.moveTo(-74, -6);
      g.bezierCurveTo(-72, -80, -30, -100, 6, -98);
      g.bezierCurveTo(48, -96, 70, -62, 72, -8);
      g.lineTo(92, -4);
      g.quadraticCurveTo(94, 0, 84, 0);
      g.lineTo(-78, 0);
      g.quadraticCurveTo(-86, -3, -74, -6);
      g.fill();
      g.strokeStyle = '#3a2408';
      g.lineWidth = 3;
      g.stroke();
      g.strokeStyle = 'rgba(255,240,190,.7)';
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(-48, -40);
      g.quadraticCurveTo(-34, -78, 2, -84);
      g.stroke();
      g.strokeStyle = 'rgba(80,46,8,.4)';
      g.lineWidth = 3;
      for (const q of [-14, 14]) {
        g.beginPath();
        g.moveTo(q, -96);
        g.quadraticCurveTo(q * 1.6, -50, q * 1.7, -8);
        g.stroke();
      }
      g.restore();
      tape(g, hx + 2, hy - 25 * s, tall ? 104 : 92, tall ? 26 : 23, 0.02, 'Whitlock', { size: this.fs(16.5), seed: 4 });
      /* a thermos */
      if (!tall) {
        const tx = w * 0.5;
        rr(g, tx - 21, y - 122, 42, 122, 6);
        g.fillStyle = grad(g, tx - 21, 0, tx + 21, 0, [0, '#1f4f58'], [0.35, '#4d98a0'], [1, '#123038']);
        g.fill();
        g.strokeStyle = '#0a1a1e';
        g.lineWidth = 2.6;
        g.stroke();
        rr(g, tx - 19, y - 148, 38, 30, [9, 9, 2, 2]);
        g.fillStyle = grad(g, tx - 19, 0, tx + 19, 0, [0, '#8a9088'], [0.35, '#e8ebe2'], [1, '#555b54']);
        g.fill();
        g.stroke();
        g.fillStyle = '#e8d9b0';
        g.fillRect(tx - 21, y - 74, 42, 7);
        g.fillRect(tx - 21, y - 60, 42, 3);
      }
      /* a jacket on a hook */
      const jx = L.card[0] - x0,
        jy = y + 38;
      g.fillStyle = '#9aa09a';
      rr(g, jx - 5, jy, 10, 26, 4);
      g.fill();
      through(
        g,
        [
          [jx - 34, jy + 24],
          [jx, jy + 14],
          [jx + 34, jy + 24],
          [jx + 104, jy + 66],
          [jx + 134, H + 10],
          [jx - 134, H + 10],
          [jx - 104, jy + 66],
        ],
        true,
      );
      g.fillStyle = grad(g, jx - 120, 0, jx + 120, 0, [0, '#222c38'], [0.35, '#46566a'], [0.6, '#34424f'], [1, '#161d26']);
      g.fill();
      g.strokeStyle = '#0a0e12';
      g.lineWidth = 3;
      g.stroke();
      g.strokeStyle = 'rgba(0,0,0,.4)';
      g.lineWidth = 3;
      line(g, [jx, jy + 40], [jx - 2, H]);
      g.stroke();
      for (const q of [-1, 1]) {
        g.beginPath();
        g.moveTo(jx + q * 80, jy + 70);
        g.quadraticCurveTo(jx + q * 70, jy + 160, jx + q * 88, H);
        g.stroke();
      }
      line(g, [jx - 30, jy + 22], [jx, jy + 66], [jx + 30, jy + 22]);
      g.stroke();
    });
    /* the dial itself */
    this.dial = bake(R * 2 + 4, R * 2 + 4, (g) => {
      const c = R + 2;
      g.translate(c, c);
      g.fillStyle = grad(g, -R, -R, R, R, [0, '#333a36'], [0.5, '#171b19'], [1, '#080a09']);
      g.beginPath();
      g.arc(0, 0, R, 0, TAU);
      g.fill();
      g.strokeStyle = 'rgba(255,255,255,.2)';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(0, 0, R - 2, 0, TAU);
      g.stroke();
      for (let i = 0; i < 60; i++) {
        /* turned to the right the numbers go up */
        const a = -(i / 60) * TAU,
          m = i % 5 === 0;
        g.strokeStyle = m ? '#fff8e4' : 'rgba(255,248,228,.72)';
        g.lineWidth = m ? 3.6 : 1.7;
        line(g, [Math.sin(a) * (R - 5), -Math.cos(a) * (R - 5)], [Math.sin(a) * (R - (m ? 20 : 13)), -Math.cos(a) * (R - (m ? 20 : 13))]);
        g.stroke();
        if (m) {
          g.save();
          g.rotate(a);
          g.fillStyle = '#fff8e4';
          g.font = `800 ${this.fs(R * 0.158)}px ${OV}`;
          g.textAlign = 'center';
          g.fillText(String(i), 0, -R + 40);
          g.restore();
        }
      }
      const k = R * 0.42;
      g.save();
      g.shadowColor = 'rgba(0,0,0,.8)';
      g.shadowBlur = 14;
      g.shadowOffsetY = 6;
      g.fillStyle = '#3a403c';
      g.beginPath();
      for (let i = 0; i < 56; i++) {
        const a = (i / 56) * TAU,
          r = i % 2 ? k : k - 4;
        g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      g.fill();
      g.restore();
    });
  }
  private light(g: G) {
    const { W, H } = this.L,
      v = g.createRadialGradient(W * 0.52, H * 0.5, H * 0.24, W * 0.52, H * 0.55, H * 0.95);
    v.addColorStop(0, 'rgba(6,14,16,0)');
    v.addColorStop(1, 'rgba(4,10,14,.78)');
    g.fillStyle = v;
    g.fillRect(0, 0, W, H);
    /* the tube on the ceiling, a little green, and one emergency lamp */
    g.fillStyle = grad(g, 0, 0, 0, H * 0.6, [0, 'rgba(206,236,214,.16)'], [1, 'rgba(206,236,214,0)']);
    g.fillRect(0, 0, W, H);
    glowAt(g, W * 1.02, H * 0.05, W * 0.5, '#ffb454', 0.16);
  }
  draw(g: G) {
    const L = this.L,
      { W, H } = L,
      [x0, x1] = L.door,
      w = x1 - x0,
      [cx, cy] = L.c;
    put(g, this.pic, 0, 0);
    const sh = this.shove.x,
      a = this.open * 1.98;
    if (this.open > 0) this.inside(g);
    if (this.open < 1 || Math.cos(a) < 0) {
      const sx = Math.cos(a);
      g.save();
      g.translate(x0, H * 0.5);
      if (sx > 0) {
        g.transform(sx, 0.1 * Math.sin(a), 0, 1, 0, -H * 0.5);
        if (this.open < 0.02) g.translate(sh * 0.5, 0);
        put(g, this.doorPic, 0, 0);
        g.translate(-x0, 0);
        this.face(g, cx, cy);
      } else {
        /* the other side of it, over the neighbour */
        g.transform(sx, 0.16 * Math.sin(a), 0, 1, 0, -H * 0.5);
        g.save();
        g.translate(w, 0);
        g.scale(-1, 1);
        put(g, this.backPic, 0, 0);
        g.restore();
        g.fillStyle = `rgba(4,8,8,${0.16 + 0.3 * (1 + sx)})`;
        g.fillRect(0, 0, w, H);
      }
      g.restore();
    }
    if (this.open < 0.3 && this.o.note !== '') this.pad(g);
    this.light(g);
    if (this.phase === 'jam' || this.phase === 'swing') this.fist(g);
    for (const q of this.dust) {
      g.fillStyle = `rgba(226,226,206,${0.5 * (1 - q.t / 1.4)})`;
      g.fillRect(q.x, q.y, 2.4, 2.4);
    }
    if (this.phase === 'take') this.taken(g);
    /* what can be done */
    const s = this.fs(L.s),
      p = this.phase;
    if (p === 'dial' && this.nums.length === 2 && this.rest > 0.45)
      cue(g, L.lever[0], L.lever[1] + (this.tall ? 112 : 124), 'use', 'Lift', s, smooth(0.45, 0.8, this.rest));
    if (p === 'dial' && !this.dir && !this.tries && this.t > 1.2)
      cue(
        g,
        cx,
        cy + L.R + 48,
        E.input.dev === 'touch' || !this.keys ? '' : 'left',
        (E.input.dev === 'touch' || !this.keys) && !settings.press ? 'Hold and turn' : 'Turn',
        s,
        smooth(1.2, 1.8, this.t),
      );
    if (p === 'jam' && this.pt > 0.7)
      cue(g, L.dent[0] - (this.tall ? 30 : 10), L.dent[1] - 84, 'use', this.hits ? 'Again' : 'Thump it', s, smooth(0.7, 1.1, this.pt));
    if (p === 'in') {
      if (this.pt > 0.5) cue(g, L.card[0], L.card[1] + 150, 'use', 'Take the card', s, smooth(0.5, 0.9, this.pt));
      if (this.gift && !this.signed && this.pt > 0.9)
        cue(g, L.tag[0] + (this.tall ? -20 : 0), L.tag[1] - (this.tall ? 76 : 84), 'act', 'Sign it', s, smooth(0.9, 1.4, this.pt));
    }
    /* soft edges */
    g.save();
    g.globalCompositeOperation = 'destination-out';
    for (const [xa, ya, xb, yb, x, y, ww, hh] of [
      [0, 0, 40, 0, 0, 0, 40, H],
      [W, 0, W - 40, 0, W - 40, 0, 40, H],
      [0, 0, 0, 30, 0, 0, W, 30],
      [0, H, 0, H - 30, 0, H - 30, W, 30],
    ]) {
      g.fillStyle = grad(g, xa, ya, xb, yb, [0, 'rgba(0,0,0,1)'], [1, 'rgba(0,0,0,0)']);
      g.fillRect(x, y, ww, hh);
    }
    g.restore();
  }
  /** dial, mark and handle: everything on the door that moves */
  private face(g: G, cx: number, cy: number) {
    const L = this.L,
      R = L.R;
    g.save();
    g.translate(cx, cy);
    g.save();
    g.rotate((this.p / 60) * TAU);
    put(g, this.dial, -R - 2, -R - 2);
    g.restore();
    const k = R * 0.42;
    g.fillStyle = grad(g, -k, -k, k, k, [0, '#f3f5ee'], [0.42, '#9aa098'], [0.58, '#7b8179'], [1, '#dfe2da']);
    g.beginPath();
    g.arc(0, 0, k - 7, 0, TAU);
    g.fill();
    g.strokeStyle = 'rgba(0,0,0,.4)';
    g.lineWidth = 2;
    g.stroke();
    g.fillStyle = grad(g, -R, -R, R, R, [0, 'rgba(255,255,255,.2)'], [0.4, 'rgba(255,255,255,.02)'], [0.41, 'rgba(255,255,255,0)']);
    g.beginPath();
    g.arc(0, 0, R, 0, TAU);
    g.arc(0, 0, k, 0, TAU, true);
    g.fill();
    /* the mark. It gives a little when a wheel falls into place */
    const d = this.dip * 6;
    line(g, [-13, -R - 21], [13, -R - 21], [0, -R + 3 + d]);
    g.closePath();
    g.fillStyle = '#c8402c';
    g.fill();
    g.strokeStyle = '#3a0f08';
    g.lineWidth = 2.4;
    g.stroke();
    g.restore();
    /* handle */
    const [lx, ly] = L.lever,
      l = this.lever.x * 46;
    g.save();
    g.shadowColor = 'rgba(0,0,0,.75)';
    g.shadowBlur = 12;
    g.shadowOffsetY = 8;
    rr(g, lx - 29, ly - 12 - l, 58, 74, 11);
    g.fillStyle = '#777';
    g.fill();
    g.restore();
    rr(g, lx - 29, ly - 12 - l, 58, 74, 11);
    g.fillStyle = grad(g, 0, ly - 12 - l, 0, ly + 62 - l, [0, '#dfe3da'], [0.25, '#aab0a7'], [0.75, '#7e857c'], [1, '#474d46']);
    g.fill();
    g.strokeStyle = '#121613';
    g.lineWidth = 2.6;
    g.stroke();
    g.fillStyle = 'rgba(10,14,12,.55)';
    rr(g, lx - 20, ly + 40 - l, 40, 10, 5);
    g.fill();
    if (this.vis > 0.02) {
      const q = this.grabbed || this.rest < 0.25 ? 1 : 0.4,
        o = (1 - this.vis) * 300;
      const b = ((((this.p / 60) * TAU) % 0.9) + 0.9) % 0.9;
      pinch(g, cx + o * 0.4, cy + o, (b - 0.45) * q - 0.2, k + 1 + (1 - q) * 5, { ...this.h, size: (this.h.size ?? 1) * 1.16 }, L.from as P2);
    }
  }
  /** his own handwriting: three blanks */
  private pad(g: G) {
    const [x, y, w, h] = this.L.pad,
      tall = this.tall,
      t = this.t;
    g.save();
    g.translate(x, y);
    g.rotate(tall ? -0.012 : 0.03);
    sheet(g, -w / 2, -h / 2, w, h, { c: '#efe6cc', ruled: tall ? 25 : 30, torn: true, seed: 6 });
    tape(g, 0, -h / 2 + 2, 76, 24, -0.04, '', { seed: 8 });
    g.fillStyle = '#33415a';
    g.textAlign = 'center';
    const s = tall ? 21 : 23;
    g.font = `400 ${s}px ${PM}`;
    g.fillText(this.o.note ?? "Mom's birthday", 0, -h / 2 + (tall ? 33 : 46));
    const cur = this.phase === 'dial' ? { n: [...this.nums, ...(this.dir ? [this.n] : [])], bad: false, live: this.nums.length } : null,
      rows: { n: number[]; bad: boolean; live?: number }[] = [...this.lines, ...(cur ? [cur] : [])],
      show = rows.slice(tall ? -1 : -3),
      gap = w * 0.31,
      num = tall ? 33 : 38;
    show.forEach((r, k) => {
      const yy = tall ? 26 : -34 + k * 62,
        last = r === cur || (!cur && k === show.length - 1);
      for (let i = 0; i < 3; i++) {
        const xx = (i - 1) * gap;
        if (last) {
          g.strokeStyle = 'rgba(51,65,90,.8)';
          g.lineWidth = 2.6;
          line(g, [xx - gap * 0.36, yy + 7], [xx + gap * 0.36, yy + 5]);
          g.stroke();
          g.fillStyle = 'rgba(51,65,90,.85)';
          g.font = `600 ${this.fs(tall ? 15.5 : 16)}px ${OV}`;
          g.fillText(['month', 'day', 'year'][i], xx, yy + (tall ? 26 : 27));
          /* which way round */
          if (cur && i === cur.live) turnArrow(g, xx, yy - num * (tall ? 1.16 : 1.2), tall ? 11 : 13, (i % 2 ? -1 : 1) * this.first, t, '#c8502f');
        }
        const v = r.n[i];
        if (v === undefined) continue;
        g.font = `400 ${num}px ${PM}`;
        g.fillStyle = cur && r === cur && i === cur.live ? 'rgba(51,65,90,.5)' : r.bad ? 'rgba(51,65,90,.42)' : '#33415a';
        g.fillText(String(v), xx, yy);
      }
      if (r.bad) {
        g.strokeStyle = 'rgba(200,80,47,.9)';
        g.lineWidth = 4;
        g.lineCap = 'round';
        line(g, [-gap * 1.4, yy - 14], [-gap * 0.4, yy - 8], [gap * 0.4, yy - 16], [gap * 1.4, yy - 10]);
        g.stroke();
      }
    });
    g.restore();
  }
  private inside(g: G) {
    const L = this.L,
      [x0, x1] = L.door,
      w = x1 - x0;
    put(g, this.inPic, x0, 0);
    /* the present, in brown paper */
    const gf = this.gift,
      [tx, ty] = L.tag,
      k = this.tall ? 0.92 : 1,
      yb = L.shelf;
    if (gf) {
      const bw = 148 * k,
        bh = 96 * k,
        bx = tx - bw / 2 + (this.tall ? 6 : 0),
        by = yb - bh;
      rr(g, bx, by, bw, bh, 3);
      g.fillStyle = grad(g, bx, by, bx + bw, by + bh, [0, '#c79a63'], [0.5, '#ab7f4b'], [1, '#7c5830']);
      g.fill();
      g.strokeStyle = '#2f1d0c';
      g.lineWidth = 2.6;
      g.stroke();
      g.strokeStyle = '#d8502f';
      g.lineWidth = 6;
      line(g, [bx + bw * 0.24, by], [bx + bw * 0.24, by + bh]);
      g.stroke();
      line(g, [bx, by + bh * 0.72], [bx + bw, by + bh * 0.72]);
      g.stroke();
      g.lineWidth = 5;
      for (const q of [-1, 1]) {
        g.beginPath();
        g.ellipse(bx + bw * 0.24 + q * 16, by - 9, 17, 9, q * -0.4, 0, TAU);
        g.stroke();
      }
      const s = this.sign;
      g.save();
      g.translate(tx + (this.tall ? 14 : 12), ty + (this.tall ? 24 : 22));
      g.rotate(-0.05);
      const f = this.fs(this.tall ? 20.6 : 19),
        f2 = this.fs(this.tall ? 17.3 : 16),
        cw = this.tall ? 172 : Math.max(150, f2 * 8.2),
        ch = this.tall ? 82 : 76;
      line(g, [-cw / 2 + 12, -ch / 2], [cw / 2, -ch / 2], [cw / 2, ch / 2], [-cw / 2 + 12, ch / 2], [-cw / 2 - 4, 0]);
      g.closePath();
      g.shadowColor = 'rgba(0,0,0,.5)';
      g.shadowBlur = 9;
      g.shadowOffsetY = 4;
      g.fillStyle = '#f4ead0';
      g.fill();
      g.shadowColor = 'transparent';
      g.strokeStyle = 'rgba(90,60,20,.6)';
      g.lineWidth = 1.6;
      g.stroke();
      g.fillStyle = '#2a2018';
      g.textAlign = 'left';
      g.font = `400 ${f}px ${PM}`;
      g.fillText(gf.to, -cw / 2 + 20, -ch / 2 + f * 1.12);
      g.font = `400 ${f2}px ${PM}`;
      g.fillText(gf.from, -cw / 2 + 20, -ch / 2 + f * 2.15);
      const fx = -cw / 2 + 22 + g.measureText(gf.from).width + 4;
      g.strokeStyle = 'rgba(42,32,24,.5)';
      g.lineWidth = 1.6;
      line(g, [fx, -ch / 2 + f * 2.3], [cw / 2 - 8, -ch / 2 + f * 2.26]);
      g.stroke();
      if (s > 0) {
        g.save();
        g.beginPath();
        g.rect(fx - 2, -ch / 2 + f * 1.1, (cw / 2 - fx + 4) * s, f * 1.6);
        g.clip();
        g.fillStyle = '#33518a';
        g.fillText(gf.name, fx + 3, -ch / 2 + f * 2.14);
        g.restore();
      }
      g.restore();
    }
    if (this.phase !== 'take') {
      const [kx, ky] = L.card;
      g.save();
      g.translate(kx, L.shelf + 58);
      g.rotate(this.swing.x * 0.2);
      this.badge(g, 0, ky - L.shelf - 58, this.hung, true);
      g.restore();
      if (this.phase === 'in') glowAt(g, kx, ky, 170, '#ffe6b0', 0.1 + 0.07 * Math.sin(this.t * 2.4));
    }
    /* the door keeps it dark until it is out of the way */
    g.fillStyle = `rgba(4,7,7,${0.8 * (1 - smooth(0.1, 0.9, this.open))})`;
    g.fillRect(x0, 0, w, L.H);
  }
  /** how large the card hangs there */
  private get hung() {
    return this.tall ? 1.36 : 1;
  }
  /** the card that opens every door in the dam */
  private badge(g: G, x: number, y: number, k: number, strap = false) {
    g.save();
    g.translate(x, y);
    g.scale(k, k);
    g.strokeStyle = '#1f4f58';
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(-3, -78);
    g.quadraticCurveTo(-26, -140, -4, -y / k);
    g.moveTo(3, -78);
    g.quadraticCurveTo(26, -140, 4, -y / k);
    if (strap) g.stroke();
    rr(g, -13, -90, 26, 22, 5);
    g.fillStyle = '#a9afa6';
    g.fill();
    g.strokeStyle = '#23211c';
    g.lineWidth = 2;
    g.stroke();
    g.save();
    g.shadowColor = 'rgba(0,0,0,.6)';
    g.shadowBlur = 16;
    g.shadowOffsetY = 7;
    rr(g, -56, -72, 112, 154, 9);
    g.fillStyle = '#efe7d3';
    g.fill();
    g.restore();
    g.save();
    rr(g, -56, -72, 112, 154, 9);
    g.clip();
    g.fillStyle = '#2f6b72';
    g.fillRect(-56, -72, 112, 33);
    g.fillStyle = CREAM;
    g.textAlign = 'center';
    g.font = `800 15px ${OV}`;
    const c = this.o.card ?? ['Marrow Dam', 'Marcus Whitlock'];
    g.fillText(c[0], 0, -50, 100);
    /* a photograph nobody likes of himself */
    g.fillStyle = '#b9c4b8';
    g.fillRect(-27, -32, 54, 60);
    g.fillStyle = '#5a6a78';
    g.beginPath();
    g.ellipse(0, 34, 26, 18, 0, PI, TAU);
    g.fill();
    g.fillStyle = '#6b4028';
    for (const q of [-1, 1]) {
      g.beginPath();
      g.ellipse(q * 12.6, -3, 2.6, 4, 0, 0, TAU);
      g.fill();
    }
    g.beginPath();
    g.ellipse(0, -4, 12.5, 16, 0, 0, TAU);
    g.fill();
    g.fillStyle = '#1c120d';
    g.beginPath();
    g.ellipse(0, -14, 13.5, 9, 0, PI, TAU);
    g.fill();
    /* he was told not to smile, and nearly managed */
    for (const q of [-1, 1]) {
      g.fillStyle = '#1c120d';
      g.beginPath();
      g.ellipse(q * 5, -5, 1.5, 1.8, 0, 0, TAU);
      g.fill();
      g.fillRect(q * 5 - 3.2, -9.6 + (q > 0 ? -0.8 : 0), 6.4, 1.5);
    }
    g.strokeStyle = 'rgba(28,18,13,.6)';
    g.lineWidth = 1.1;
    g.lineCap = 'round';
    line(g, [-1.6, 0.8], [0, 1.5], [1.6, 0.8]);
    g.stroke();
    g.beginPath();
    g.moveTo(-7.4, 5.6);
    g.quadraticCurveTo(0, 0.6, 7.4, 5.6);
    g.quadraticCurveTo(0, 4.6, -7.4, 5.6);
    g.fill();
    g.beginPath();
    g.moveTo(-4, 7.8);
    g.quadraticCurveTo(1, 9.4, 5, 6.9);
    g.stroke();
    g.fillStyle = '#241d16';
    g.font = `700 13px ${OV}`;
    g.fillText(c[1], 0, 46, 104);
    g.fillStyle = '#23211c';
    g.fillRect(-56, 58, 112, 15);
    g.fillStyle = grad(g, -56, -72, 56, 82, [0, 'rgba(255,255,255,.42)'], [0.34, 'rgba(255,255,255,.06)'], [0.35, 'rgba(255,255,255,0)']);
    g.fillRect(-56, -72, 112, 154);
    g.restore();
    rr(g, -56, -72, 112, 154, 9);
    g.strokeStyle = '#2a231a';
    g.lineWidth = 2.4;
    g.stroke();
    g.restore();
  }
  private taken(g: G) {
    const L = this.L,
      k = smooth(0, 0.6, this.pt),
      [x, y] = L.card;
    g.fillStyle = `rgba(4,8,9,${0.5 * k})`;
    g.fillRect(0, 0, L.W, L.H);
    glowAt(g, L.W / 2, L.H / 2, 320, '#ffb454', 0.2 * k);
    g.save();
    g.translate(lerp(x, L.W / 2, k), lerp(y, L.H * 0.49, k) + 5 * Math.sin(this.t * 2));
    g.rotate(lerp(0, -0.07, k));
    this.badge(g, 0, 0, lerp(this.hung, this.tall ? 1.95 : 2.1, k));
    g.restore();
  }
  /** the side of a fist */
  private fist(g: G) {
    const [x, y] = this.L.dent,
      k = this.phase === 'jam' ? (this.hand > 0 ? smooth(0, 1, this.hand) : 0) : smooth(0, 1, this.hand),
      back = 1 - k,
      px = x + 60 * back + (this.phase === 'swing' ? 240 * (1 - this.hand) : 0),
      py = y + 34 * back + (this.phase === 'swing' ? 260 * (1 - this.hand) : 0);
    if (this.phase === 'swing' && this.hand <= 0) return;
    g.save();
    g.globalAlpha = this.phase === 'jam' ? smooth(0.2, 0.6, this.pt + (this.hits ? 1 : 0)) : 1;
    fist(g, px, py, 0.5, this.h, k, 1.25);
    g.restore();
  }
}
/** a bent arrow that says which way round */
function turnArrow(g: G, x: number, y: number, r: number, d: number, t: number, c: string) {
  g.save();
  g.translate(x, y);
  g.scale(d, 1);
  g.rotate(0.16 * Math.sin(t * 3.4));
  g.strokeStyle = c;
  g.lineWidth = r * 0.36;
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  g.arc(0, 0, r, PI * 0.9, PI * 2.12);
  g.stroke();
  const a = PI * 2.12,
    px = Math.cos(a) * r,
    py = Math.sin(a) * r;
  line(g, [px - r * 0.62, py - r * 0.2], [px, py + r * 0.24], [px + r * 0.5, py - r * 0.44]);
  g.stroke();
  g.restore();
}
/** "My dad works in the dam", by Dez, age 6 */
function crayon(g: G, w: number, h: number) {
  const r = rng(31),
    rub = (c: string, x: number, y: number, ww: number, hh: number, n: number, a: number, lw = 5) => {
      g.strokeStyle = c;
      g.lineWidth = lw;
      g.lineCap = 'round';
      for (let i = 0; i < n; i++) {
        g.globalAlpha = 0.4 + r() * 0.4;
        const yy = y + (i / n) * hh + r() * 3,
          x0 = x + r() * 8,
          x1 = x + ww - r() * 8;
        g.beginPath();
        g.moveTo(x0, yy);
        for (let q = 1; q <= 6; q++) g.lineTo(lerp(x0, x1, q / 6), yy + Math.tan(a) * (q / 6) * ww * 0.2 + (r() - 0.5) * 3);
        g.stroke();
      }
      g.globalAlpha = 1;
    };
  g.save();
  g.translate(-w / 2, -h / 2);
  rub('#3f7fae', w * 0.05, h * 0.4, w * 0.36, h * 0.46, 26, 0.1);
  rub('#8d8f8a', w * 0.42, h * 0.34, w * 0.13, h * 0.54, 32, 0, 6);
  rub('#4f8a4a', w * 0.55, h * 0.8, w * 0.4, h * 0.1, 7, 0.02);
  g.strokeStyle = '#e8b02c';
  g.lineWidth = 6;
  g.beginPath();
  g.arc(w * 0.13, h * 0.17, h * 0.07, 0, TAU);
  g.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    line(
      g,
      [w * 0.13 + Math.cos(a) * h * 0.1, h * 0.17 + Math.sin(a) * h * 0.1],
      [w * 0.13 + Math.cos(a) * h * 0.14, h * 0.17 + Math.sin(a) * h * 0.14],
    );
    g.stroke();
  }
  const man = (x: number, y: number, k: number, hat: string) => {
    g.lineWidth = 6 * k + 1;
    g.strokeStyle = '#5a3420';
    g.beginPath();
    g.arc(x, y, 15 * k, 0, TAU);
    g.stroke();
    g.strokeStyle = '#33518a';
    line(g, [x, y + 16 * k], [x + 1, y + 58 * k]);
    g.stroke();
    line(g, [x - 26 * k, y + 20 * k], [x, y + 32 * k], [x + 28 * k, y + 18 * k]);
    g.stroke();
    line(g, [x - 16 * k, y + 92 * k], [x + 1, y + 58 * k], [x + 18 * k, y + 91 * k]);
    g.stroke();
    if (hat) {
      g.strokeStyle = hat;
      g.lineWidth = 9 * k;
      g.beginPath();
      g.arc(x, y - 7 * k, 15 * k, PI, TAU);
      g.stroke();
      line(g, [x - 23 * k, y - 6 * k], [x + 24 * k, y - 7 * k]);
      g.stroke();
    }
    g.strokeStyle = '#a3301f';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(x, y + 2 * k, 7 * k, 0.2, PI - 0.2);
    g.stroke();
  };
  man(w * 0.69, h * 0.42, h / 290, '#e8b02c');
  man(w * 0.86, h * 0.6, h / 560, '');
  g.fillStyle = '#a3301f';
  g.textAlign = 'center';
  g.save();
  g.translate(w * 0.6, h * 0.17);
  g.rotate(-0.03);
  g.font = `400 ${h * 0.14}px ${PM}`;
  g.fillText('MY DAD', 0, 0);
  g.restore();
  g.fillStyle = '#4a5a72';
  g.font = `400 ${h * 0.1}px ${PM}`;
  g.fillText('Dez, 6', w * 0.76, h * 0.985);
  g.restore();
}
