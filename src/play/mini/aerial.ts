// DEZ. A loop antenna out of a coat hanger, a crate and forty turns of wire: wind it, scrape the enamel off, find the turn that sings.
import { E, settings } from '../../core/engine';
import { A } from '../../core/audio';
import { hz } from '../../core/sound';
import * as B from './bench';
import {
  Bench,
  Circles,
  G,
  Pts,
  bake,
  box,
  clamp,
  damp,
  glow,
  ink,
  lerp,
  rng,
  sheet,
  snd,
  tell,
  thing,
  words,
  INK,
  BLUE,
  RED,
  PI,
  TAU,
  PM,
  CAP,
  CP,
} from './bench';
export interface AerialOut {
  /** the turn that sang */
  turn: number;
  /** 0..1, how evenly the wire lies: slow and steady is neat */
  neat: number;
  /** how often the wire jumped off because it went too fast */
  slips: number;
  secs: number;
  /** what the hanger picked up on the way */
  heard: string[];
}
export interface AerialOpts {
  turns?: number;
  /** the turn that sings, counted from the left */
  sing?: number;
  /** stencilled on the crate, and printed on the coat hanger's paper */
  crate?: string;
  hanger?: string;
  /** the plan on the table */
  title?: string;
  /** other people on the air: at which turn, and what they say */
  stations?: [number, string][];
  /** the wires play back what was played on them, with nobody near. On unless switched off */
  echo?: boolean;
  /** after every turn, once for each number */
  onTurn?: (n: number) => void;
  onSlip?: (times: number) => void;
  /** all the ends are bare */
  onBare?: () => void;
  onEcho?: () => void;
  onHear?: (said: string) => void;
  onSing?: (turn: number) => void;
}
type Stage = 'wind' | 'lay' | 'bare' | 'echo' | 'clip' | 'tune' | 'done';
const ENAMEL = '#6a2416',
  SHINE = '#ffc58a',
  EDGE = 'rgba(30,18,10,.95)';
export class Aerial extends Bench<AerialOut> {
  st: Stage = 'wind';
  private at = 0;
  private turns: number;
  private sing: number;
  // the crate: length, side, and how we look at it
  private L: number;
  private S: number;
  private eye = { x: 0, y: 0, s: 1, yaw: 0.5, tilt: 0.42 };
  private eyes: { wind: any; bench: any };
  private phi = 0.2;
  /** turns a second */
  private w = 0;
  private vin = 0;
  private strain = 0;
  private corner = -1;
  /** where along the crate the wire went over each corner */
  private wx: number[] = [];
  private rough: number[] = [];
  private told = 0;
  private loose = { t: 9, x: 0 };
  private spool = 0;
  private circ = new Circles();
  slips = 0;
  // the scraping
  private bare: number[][] = [];
  private part = 1;
  private u = [0.5, 0.5, 0.5];
  private lastU = -1;
  private knife = { x: 0, y: 0, a: 0, k: 0, f: 1 };
  private flakes: { x: number; y: number; vx: number; vy: number; a: number; g: number }[] = [];
  private vib: number[];
  private phase = 0;
  private nextTick = 0;
  // the tuning
  private hook = 3;
  private want = 3;
  private hv = 0;
  private lean = 0;
  private near = 0;
  private on = 0;
  private held2 = 0;
  heard: string[] = [];
  private said = { t: 9, s: '' };
  private hiss: any;
  private tone: any;
  private sim = false;
  private r = rng(40);
  private art: Record<string, HTMLCanvasElement> = {};
  private lay: any;
  constructor(public o: AerialOpts = {}) {
    super([960, 600], [460, 720]);
    this.turns = o.turns ?? 40;
    this.sing = clamp(o.sing ?? 35, 2, this.turns - 1);
    const t = this.tall;
    this.L = t ? 264 : 356;
    this.S = t ? 146 : 190;
    this.eyes = t
      ? { wind: { x: 226, y: 438, s: 1, yaw: 0.5, tilt: 0.42 }, bench: { x: 226, y: 480, s: 1.34, yaw: 0.1, tilt: 0.98 } }
      : { wind: { x: 338, y: 286, s: 1, yaw: 0.5, tilt: 0.42 }, bench: { x: 338, y: 312, s: 1.33, yaw: 0.12, tilt: 0.98 } };
    Object.assign(this.eye, this.eyes.wind);
    this.lay = t
      ? { sheet: [18, 14, 424, 238], spool: [376, 656], can: [62, 574], knife: [180, 668], hanger: [366, 302] }
      : { sheet: [668, 34, 262, 492], spool: [560, 498], can: [112, 456], knife: [320, 522], hanger: [150, 116] };
    this.vib = Array(this.turns).fill(0);
    this.bare = [Array(12).fill(0), Array(this.turns).fill(0), Array(12).fill(0)];
    this.help = [];
    this.tell();
    this.prepare();
  }
  private tell() {
    const pad = (s: string): [string, string][] => [['Left stick', s]];
    const hold = settings.press ? 'Or press once' : 'Or just hold';
    if (this.st === 'wind')
      this.keys(
        [
          ['Mouse', 'Round and round'],
          ['use', hold],
        ],
        [
          ['Drag', 'Round and round'],
          ['Hold', 'Works too'],
        ],
        [
          ['Left stick', 'Round and round'],
          ['use', hold],
        ],
        [`Round and round, ${this.turns} times. Don't race it, or the wire jumps off.`],
      );
    else if (this.st === 'bare')
      this.keys(
        [
          ['Mouse', 'Scrape'],
          ['A+D', 'Back and forth'],
        ],
        [['Rub', 'Scrape']],
        pad('Scrape'),
        ['The varnish has to come off. All the way across the top, and at both loose ends.'],
      );
    else if (this.st === 'tune')
      this.keys(
        [
          ['Mouse', 'Slide the hanger'],
          ['A+D', 'Wire by wire'],
        ],
        [['Drag', 'Slide the hanger']],
        pad('Slide the hanger'),
        ['One wire at a time. When it starts to glow, stay right there.'],
      );
    else this.keys([], []);
  }
  start() {
    this.hiss = this.loop('static', { v: 0 });
    snd.knock({ v: 0.8 });
    snd.knock({ v: 0.5, r: 1.3 });
  }
  stop() {
    this.tone?.stop(0.5);
    super.stop();
  }
  private go(s: Stage) {
    this.st = s;
    this.at = 0;
    this.tell();
  }
  get wound() {
    return Math.min(this.turns, Math.floor(this.wx.length / 4));
  }
  // ---- the crate as a solid thing: x along the stick, y up, z towards us
  private pt(x: number, y: number, z: number) {
    const e = this.eye,
      sy = Math.sin(e.yaw),
      cy = Math.cos(e.yaw),
      st = Math.sin(e.tilt),
      ct = Math.cos(e.tilt);
    return [e.x + e.s * (x * cy + z * sy), e.y + e.s * (-y * ct + (z * cy - x * sy) * st)];
  }
  private ang(k: number) {
    return PI / 4 + (k * PI) / 2 - this.phi;
  }
  private cor(k: number) {
    const R = this.S * Math.SQRT1_2,
      a = this.ang(k);
    return [R * Math.cos(a), R * Math.sin(a)];
  }
  /** where the wire comes from, in the picture of the crate's end */
  private get feed() {
    return [-this.S * 0.62, this.S * 1.5];
  }
  private xOf(n: number) {
    const m = this.L * 0.075;
    return lerp(-this.L / 2 + m, this.L / 2 - m, clamp(n / this.turns));
  }
  play(dt: number) {
    this.at += dt;
    this.phase += dt * 60;
    this.loose.t += dt;
    this.said.t += dt;
    for (let i = 0; i < this.vib.length; i++) this.vib[i] = damp(this.vib[i], 0, 3.2, dt);
    for (const f of this.flakes) {
      if (f.g > 0) {
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.vy += 420 * dt;
        f.g -= dt;
      }
    }
    const e = this.eye,
      to = this.st === 'wind' ? this.eyes.wind : this.eyes.bench;
    for (const k of ['x', 'y', 's', 'yaw', 'tilt'] as const) e[k] = damp(e[k], to[k], 5, dt);
    (this as any)['$' + this.st]?.(dt);
  }
  $wind(dt: number) {
    let turn = Math.abs(this.circ.feed(this.way[0], this.way[1], this.move)) / Math.max(dt, 1e-3),
      hold = this.down;
    if (this.sim) {
      turn = 2.35;
      hold = false;
    }
    this.vin = damp(this.vin, turn, 7, dt);
    if (this.vin > 0.25) this.w = damp(this.w, Math.min(4.4, this.vin), 6, dt);
    else if (hold) this.w = Math.min(4.4, this.w + dt * (this.w < 1.4 ? 2.2 : 0.95));
    else this.w = damp(this.w, 0, 1.5, dt);
    const max = 3.05;
    this.strain = clamp(this.strain + (this.w > max ? (this.w - max) * 1.7 + 0.15 : -1.3) * dt);
    this.phi += this.w * TAU * dt;
    this.spool += this.w * dt * 4;
    this.over();
    if (this.strain >= 1) {
      const n = Math.min(this.wound, 2 + Math.floor(this.r() * 1.6));
      this.wx.length = Math.max(0, this.wx.length - n * 4);
      this.rough.length = this.wx.length;
      this.loose = { t: 0, x: this.xOf(this.wound) };
      this.strain = 0;
      this.w = 0.15;
      this.vin = 0;
      this.slips++;
      snd.spring({ v: 1, r: 1.3 });
      tell('the wire springs off');
      this.o.onSlip?.(this.slips);
    }
    if (this.wound >= this.turns) {
      this.go('lay');
      snd.knock({ v: 0.7 });
    }
  }
  /** the wire goes over the next corner */
  private over() {
    const [fy, fz] = this.feed;
    let b = 0,
      m = -9;
    for (let k = 0; k < 4; k++) {
      const [y, z] = this.cor(k),
        a = Math.atan2(y - fy, fz - z);
      if (a > m) {
        m = a;
        b = k;
      }
    }
    if (this.corner < 0) this.corner = b;
    if (b === this.corner) return;
    this.corner = b;
    if (this.st !== 'wind') return;
    const n = this.wx.length / 4,
      rough = clamp((this.w - 2.35) / 1.1) * 0.95 + 0.05,
      gap = (this.L * 0.85) / this.turns;
    /* the first corner fixes which side of the crate is wound first */
    if (!this.wx.length && b !== 0) return;
    this.wx.push(this.xOf(n) + (this.r() - 0.5) * gap * rough * 1.5);
    this.rough.push(rough);
    snd.tick({ v: 0.5 + 0.3 * this.r(), r: 0.72 + this.w * 0.11 + (b % 2) * 0.05 });
    if (this.wx.length % 4 === 0) {
      snd.pencil({ v: 0.5, r: 0.8 + this.r() * 0.3 });
      while (this.told < this.wound) {
        this.told++;
        this.o.onTurn?.(this.told);
      }
    }
  }
  $lay(dt: number) {
    /* the crate rocks onto a flat side, and the stick is pulled out */
    const flat = Math.ceil((this.phi - 0.35) / (PI / 2)) * (PI / 2);
    const was = Math.abs(flat - this.phi) > 0.02;
    this.phi = damp(this.phi, flat, 7, dt);
    if (was && Math.abs(flat - this.phi) <= 0.02) snd.knock({ v: 1, r: 0.8 });
    if (this.at > 1.15) {
      this.phi = flat;
      this.go('bare');
    }
  }
  /** the three places that have to be bare: the first end, a strip over all the turns, the last end */
  private line(k: number): Pts {
    const h = this.S / 2;
    if (k === 1) return [this.pt(this.xOf(0.5), h, 0), this.pt(this.xOf(this.turns - 0.5), h, 0)];
    const s = k ? 1 : -1,
      p = this.pt(this.xOf(k ? this.turns : 0), -h, h),
      a = this.tall ? 14 : 22,
      l = this.tall ? 66 : 92;
    return k
      ? [
          [p[0] + a * 0.3 - l * 0.72, p[1] + 34],
          [p[0] + a * 0.3 + l * 0.28, p[1] + 44],
        ]
      : [
          [p[0] - s * 0 - l * 0.3, p[1] + 40],
          [p[0] + l * 0.7, p[1] + 34],
        ];
  }
  private clean(k: number) {
    return this.bare[k].reduce((a, b) => a + Math.min(1, b), 0) / this.bare[k].length;
  }
  $bare(dt: number) {
    const touch = E.input.dev === 'touch',
      K = this.knife;
    let k = this.part,
      u = 0;
    if (this.sim || this.byKeys) {
      if (this.clean(k) > 0.93) {
        k = this.part = [0, 1, 2].find((i) => this.clean(i) <= 0.93) ?? k;
        this.lastU = -1;
      }
      this.u[k] = this.sim
        ? 0.5 + 0.56 * Math.sin(this.at * (k === 1 ? 5.2 : 9))
        : clamp(this.u[k] + this.move[0] * dt * (k === 1 ? 2.3 : 3.2), -0.04, 1.04);
      u = this.u[k];
      const [a, b] = this.line(k);
      this.cx = lerp(a[0], b[0], u);
      this.cy = lerp(a[1], b[1], u);
      if (touch) ((this.cx += 34), (this.cy += 46));
    }
    const X = this.cx - (touch ? 34 : 0),
      Y = this.cy - (touch ? 46 : 0);
    let best = 1e9,
      at = [X, Y];
    for (let i = 0; i < 3; i++) {
      if ((this.sim || this.byKeys) && i !== k) continue;
      const [a, b] = this.line(i),
        dx = b[0] - a[0],
        dy = b[1] - a[1],
        q = ((X - a[0]) * dx + (Y - a[1]) * dy) / (dx * dx + dy * dy),
        c = clamp(q, -0.03, 1.03),
        d = Math.hypot(X - a[0] - dx * c, Y - a[1] - dy * c);
      if (d < best) {
        best = d;
        k = i;
        u = c;
        at = [a[0] + dx * c, a[1] + dy * c];
      }
    }
    const by = best < (i2(k) ? 62 : 48) && (!touch || this.held || this.sim);
    if (k !== this.part) {
      this.part = k;
      this.lastU = -1;
    }
    K.k = damp(K.k, by ? 1 : 0, 18, dt);
    const px = lerp(X, at[0], K.k),
      py = lerp(Y, at[1], K.k);
    /* on a narrow picture it turns over at the right end of the wire, or its handle would be cut off */
    const over = this.tall && K.y > 560 && K.x > this.W - 135;
    K.f = damp(K.f, over ? -1 : 1, 13, dt);
    K.a = damp(K.a, clamp((px - K.x) * 0.012, -0.22, 0.22) - (this.tall ? (over ? 0.2 : 0.46) * smoothstep((K.y - 540) / 110) : 0), 9, dt);
    K.x = px;
    K.y = py;
    if (by) {
      if (this.lastU >= 0) this.rub(k, this.lastU, u, at);
      this.lastU = u;
    } else this.lastU = -1;
    if ([0, 1, 2].every((i) => this.clean(i) > 0.93)) {
      this.bare = this.bare.map((l) => l.map(() => 1.2));
      snd.glint();
      this.o.onBare?.();
      this.go(this.o.echo === false ? 'clip' : 'echo');
    }
    function i2(i: number) {
      return i === 1;
    }
  }
  private rub(k: number, a: number, b: number, p: number[]) {
    const l = this.bare[k],
      n = l.length,
      i0 = Math.min(a, b) * n,
      i1 = Math.max(a, b) * n;
    for (let i = Math.max(0, Math.ceil(i0 - 0.5)); i < Math.min(n, i1 + 0.5); i++) {
      if (i + 0.5 < i0 || i + 0.5 >= i1) continue;
      const was = l[i];
      l[i] += k === 1 ? 0.36 : 0.3;
      if (k === 1) {
        this.vib[i] = Math.max(this.vib[i], 0.35 + 0.5 * Math.min(1, l[i]));
        if (this.t > this.nextTick) {
          this.nextTick = this.t + 0.011;
          snd.pluck({ hz: this.note(i), v: 0.1 + 0.34 * Math.min(1, l[i]), len: 0.1 + 0.4 * Math.min(1, l[i]) });
          if (was < 1) snd.scrape({ v: 0.4, len: 0.03, r: 1.1 });
        }
      } else if (this.t > this.nextTick) {
        this.nextTick = this.t + 0.045;
        snd.scrape({ v: 1, r: 0.8 + 0.5 * Math.min(1, l[i]), len: 0.07 });
      }
      if (was < 1 && this.flakes.length < 130 && this.r() < 0.6)
        this.flakes.push({
          x: p[0],
          y: p[1],
          vx: (b > a ? 1 : -1) * this.r.r(10, 120) + this.r.r(-30, 30),
          vy: this.r.r(-90, 10),
          a: this.r() * 6,
          g: this.r.r(0.18, 0.42),
        });
    }
  }
  /** every wire has a note, two octaves from the first to the last */
  private note(i: number) {
    return hz(52 + (i / this.turns) * 24);
  }
  $echo(dt: number) {
    /* nobody touches it, and it plays, from the other end */
    const t0 = 1.0,
      d = 2.3,
      a = clamp((this.at - dt - t0) / d),
      b = clamp((this.at - t0) / d);
    if (this.at >= t0 && this.at - dt < t0) {
      tell('the wires play the same notes, from the other end');
      this.o.onEcho?.();
    }
    const n = this.turns;
    for (let i = Math.floor(a * n); i < Math.floor(b * n); i++) {
      const j = n - 1 - i;
      this.vib[j] = 1;
      snd.pluck({ hz: this.note(j), v: 0.2, len: 1.1, rev: 0.7 });
    }
    if (this.at > t0 + d + 0.9) this.go('clip');
  }
  $clip() {
    if (this.at > 0.62 && !this.hv) {
      this.hv = 0.001;
      snd.clunk({ v: 0.5, r: 1.7 });
      for (let i = 0; i < 7; i++) this.vib[i] = 1;
    }
    if (this.at > 0.95) {
      this.cx = this.pt(this.xOf(this.hook), 0, 0)[0];
      this.tone = this.voice();
      this.go('tune');
    }
  }
  /** what a coil sounds like when it has found something */
  private voice() {
    const c = A.c;
    if (!c || c.state !== 'running') return null;
    const g = A.node({ v: 1, rev: 0.5 }) as GainNode,
      os: OscillatorNode[] = [];
    g.gain.value = 0;
    for (const [m, v] of [
      [1, 1],
      [2.003, 0.5],
      [3.01, 0.32],
      [4.98, 0.12],
    ]) {
      const s = c.createOscillator(),
        k = c.createGain();
      s.frequency.value = hz(76) * m * 0.5;
      k.gain.value = v;
      s.connect(k);
      k.connect(g);
      s.start();
      os.push(s);
    }
    return {
      vol: (v: number) => g.gain.setTargetAtTime(v, c.currentTime, 0.06),
      stop: (t = 0.4) => {
        g.gain.setTargetAtTime(0, c.currentTime, t);
        for (const s of os) s.stop(c.currentTime + t * 6);
      },
    };
  }
  private get stations() {
    return (
      this.o.stations ?? [
        [8, '...and one left skate, size nine. No calls after supper...'],
        [17, '...so that was a polka. And this is also a polka...'],
        [26, '...whitefish, forty cents a pound. Without heads, forty-five...'],
      ]
    );
  }
  $tune(dt: number) {
    const n = this.turns,
      [a, b] = this.line(1),
      was = this.hook;
    if (this.sim) this.want = Math.min(this.sing, this.want + dt * 9);
    else if (this.byKeys || E.input.wheel) this.want = clamp(this.want + this.move[0] * dt * 8.5 + E.input.wheel, 1, n);
    else if (this.held || E.input.dev !== 'touch') this.want = clamp(((this.cx - a[0]) / (b[0] - a[0])) * n + 0.5, 1, n);
    /* the hook catches on every wire, and lets go with a jerk */
    const gap = this.want - this.hook;
    if (Math.abs(gap) > 0.62) this.hook += Math.sign(gap) * Math.min(Math.abs(gap), Math.max(1, Math.abs(gap) * dt * 16));
    this.hook = clamp(this.hook, 1, n);
    if (Math.floor(this.hook) !== Math.floor(was)) {
      const i = clamp(Math.round(this.hook) - 1, 0, n - 1);
      this.vib[i] = Math.max(this.vib[i], 0.5);
      if (this.t > this.nextTick) {
        this.nextTick = this.t + 0.02;
        snd.tick({ v: 0.7, r: 1.3 });
        snd.pluck({ hz: this.note(i), v: 0.12, len: 0.16 });
      }
    }
    this.hv = damp(this.hv, (this.hook - was) / Math.max(dt, 1e-3), 10, dt);
    this.lean = damp(this.lean, clamp(this.hv * -0.012, -0.3, 0.3), 9, dt);
    const d = Math.abs(this.hook - this.sing);
    this.near = Math.exp(-Math.pow(d / 6, 2));
    this.on = damp(this.on, d < 0.8 ? 1 : 0, d < 0.8 ? 7 : 14, dt);
    for (let i = 0; i < n; i++) {
      const q = Math.exp(-Math.pow((i + 1 - this.sing) / 2.4, 2)) * (0.35 * this.near + 0.85 * this.on) + 0.5 * this.on;
      this.vib[i] = Math.max(this.vib[i], Math.min(1, q));
    }
    this.hiss.vol(0.05 * (1 - this.on) * (1 - 0.5 * this.near) + 0.004, 0.08);
    this.tone?.vol(0.012 * this.near + 0.085 * this.on);
    const st = this.stations.find(([k, s]) => Math.abs(this.hook - k) < 1.2 && !this.heard.includes(s));
    if (st) {
      this.heard.push(st[1]);
      this.said = { t: 0, s: st[1] };
      A.say(126 + this.heard.length * 17, st[1], 2.6, { radio: true });
      this.o.onHear?.(st[1]);
    }
    if (d < 0.8) this.held2 += dt;
    else this.held2 = Math.max(0, this.held2 - dt * 2);
    if (this.held2 > 1.05) {
      this.hook = this.sing;
      this.on = 1;
      snd.slide({ v: 0.9, len: 0.3 });
      snd.knock({ v: 0.4, r: 1.6 });
      this.hiss.vol(0, 0.2);
      this.tone?.vol(0.07);
      this.o.onSing?.(this.sing);
      this.go('done');
      const neat = 1 - this.rough.reduce((q, v) => q + v, 0) / Math.max(1, this.rough.length);
      this.win({ turn: this.sing, neat: Math.round(neat * 100) / 100, slips: this.slips, secs: Math.round(this.t), heard: this.heard }, 1.9);
    }
  }
  $done(dt: number) {
    this.on = 1;
    for (let i = 0; i < this.turns; i++) this.vib[i] = Math.max(this.vib[i], 0.55 + 0.45 * Math.exp(-Math.pow((i + 1 - this.sing) / 6, 2)));
    this.lean = damp(this.lean, 0, 9, dt);
  }
  auto() {
    this.bot = 1;
    this.sim = true;
  }
  // ---- the picture
  private prepare() {
    const { L, S, q } = this,
      r = rng(8);
    /* four sides of the crate, each with something else printed on it */
    const side = (k: number) =>
      bake(L, S, q, (g) => {
        g.fillStyle = '#1a110a';
        g.fillRect(0, 0, L, S);
        const n = 3,
          h = (S - 2 * 7) / n;
        for (let i = 0; i < n; i++) {
          g.save();
          g.translate(0, i * (h + 7));
          g.beginPath();
          g.rect(0, 0, L, h);
          g.clip();
          B.wood(g, L, h, { col: ['#d8b27a', '#cfa568', '#dab680'][(i + k) % 3], seed: k * 7 + i + 2 });
          const sh = g.createLinearGradient(0, h - 6, 0, h);
          sh.addColorStop(0, 'rgba(50,24,6,0)');
          sh.addColorStop(1, 'rgba(50,24,6,.42)');
          g.fillStyle = sh;
          g.fillRect(0, h - 6, L, 6);
          for (const x of [13, L - 13])
            for (const y of [h * 0.28, h * 0.72]) {
              g.fillStyle = '#4a3a2c';
              g.beginPath();
              g.arc(x + r.r(-2, 2), y, 2.3, 0, TAU);
              g.fill();
            }
          g.restore();
        }
        g.save();
        g.translate(L / 2, S / 2);
        g.fillStyle = 'rgba(74,34,16,.74)';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        if (k === 3) {
          g.font = `400 ${S * 0.23}px ${CAP}`;
          g.fillText(this.o.crate ?? 'SOUND BARN', 0, -S * 0.02);
          g.font = `400 ${S * 0.1}px ${CP}`;
          g.fillText('MARROW, MICH.', 0, S * 0.32);
        } else if (k === 0) {
          g.font = `400 ${S * 0.17}px ${CAP}`;
          g.fillText('THIS SIDE UP', 0, 0);
          for (const x of [-1, 1]) {
            g.beginPath();
            for (const [a, b] of [
              [0, -26],
              [15, -6],
              [6, -6],
              [6, 24],
              [-6, 24],
              [-6, -6],
              [-15, -6],
            ])
              g.lineTo(x * L * 0.4 + (a * S) / 190, (b * S) / 190);
            g.fill();
          }
        } else if (k === 1) {
          g.rotate(-0.05);
          sheet(g, -S * 0.42, -S * 0.2, S * 0.84, S * 0.36, { col: '#e9d9a8', seed: 9, shade: 0.3 }, (p) =>
            words(p, 'POLKAS', S * 0.42, S * 0.25, { px: S * 0.2, col: RED, align: 'center' }),
          );
        }
        g.restore();
      });
    for (let k = 0; k < 4; k++) this.art['s' + k] = side(k);
    this.art.end = bake(S, S, q, (g) => {
      B.wood(g, S, S, { col: '#c4965a', seed: 31, boards: 2 });
      words(g, '45s, A to H', S * 0.5, S * 0.26, { px: S * 0.13, col: 'rgba(30,20,14,.85)', align: 'center', rot: -0.03 });
      ink(
        g,
        [
          [S * 0.16, S * 0.23],
          [S * 0.82, S * 0.21],
        ],
        { w: 3, col: 'rgba(30,20,14,.8)' },
      );
      g.fillStyle = '#140c06';
      g.beginPath();
      g.arc(S / 2, S / 2, S * 0.085, 0, TAU);
      g.fill();
      for (const [x, y] of [
        [0.08, 0.08],
        [0.92, 0.08],
        [0.08, 0.92],
        [0.92, 0.92],
      ]) {
        g.fillStyle = '#5b4a3a';
        g.beginPath();
        g.arc(x * S, y * S, 2.8, 0, TAU);
        g.fill();
      }
    });
    this.art.bg = this.bake(this.W, this.H, (g) => this.bench(g));
    this.art.knife = bake(210, 150, q, (g) => {
      g.translate(20, 20);
      /* the edge touches at 0, 0; the handle lies down and to the right */
      g.save();
      g.rotate(0.5);
      const blade: Pts = [
        [-16, -3],
        [-6, 7],
        [74, 13],
        [78, -11],
        [30, -14],
        [2, -11],
      ];
      thing(g, blade, null, {
        w: 2.4,
        inside: () => {
          B.brushed(g, -20, -16, 110, 34, { col: '#c4c8c4', seed: 3 });
          g.fillStyle = 'rgba(255,255,255,.5)';
          g.fillRect(-20, 5, 110, 4);
        },
      });
      thing(
        g,
        [
          [74, -13],
          [96, -16],
          [168, -10],
          [172, 4],
          [160, 16],
          [92, 17],
          [73, 14],
        ],
        '#8c2f24',
        {
          w: 2.8,
          inside: () => {
            B.hatch(g, 74, 2, 100, 18, { gap: 5, ang: 0.1, col: 'rgba(40,8,4,.5)' });
            g.fillStyle = 'rgba(255,190,150,.35)';
            g.fillRect(80, -11, 86, 4);
          },
        },
      );
      B.screw(g, 84, 1, 4, 0.4);
      B.screw(g, 162, 2, 3.4, 1.4);
      g.restore();
    });
    this.art.hanger = bake(230, 190, q, (g) => {
      /* upside down: the hook touches the wires at 115, 176 */
      g.translate(115, 176);
      const wire = (p: Pts, w = 5.5) => {
        ink(g, p, { w: w + 3, col: INK, taper: 0, wob: 0.3 });
        ink(g, p, { w, col: '#b9beba', taper: 0, wob: 0.3 });
        ink(
          g,
          p.map(([x, y]) => [x - 1, y - 1.2]),
          { w: 1.5, col: '#f4f6f0', taper: 0, wob: 0.2 },
        );
      };
      wire([
        [-17, -30],
        [-15, -10],
        [0, -1],
        [15, -11],
        [16, -28],
        [4, -46],
        [0, -66],
      ]);
      const tri: Pts = [
        [0, -66],
        [-58, -96],
        [-102, -122],
        [-104, -134],
        [-94, -139],
        [0, -139],
        [94, -139],
        [104, -134],
        [102, -122],
        [58, -96],
        [0, -66],
      ];
      wire(tri);
      /* the paper of the dry cleaner's, upside down like the rest of it */
      thing(
        g,
        [
          [0, -72],
          [-90, -120],
          [-97, -146],
          [-98, -173],
          [98, -173],
          [97, -146],
          [90, -120],
        ],
        '#ece3cd',
        { w: 2.2, soft: false, inside: () => B.fibres(g, -100, -176, 200, 110, 3, 1.4) },
      );
      g.save();
      g.translate(0, -130);
      g.rotate(PI);
      words(g, this.o.hanger ?? 'IDEAL CLEANERS', 0, 0, { px: 18, font: CAP, col: '#2c5a5e', align: 'center' });
      words(g, 'We have seen worse.', 0, 24, { px: 15.5, font: CP, wt: 700, col: '#2c5a5e', align: 'center' });
      g.restore();
    });
  }
  /** the table, the plan, the tin that holds up the stick */
  private bench(g: G) {
    const { W, H, tall } = this;
    B.wood(g, W, H, { col: '#5a4630', dark: 'rgba(20,10,4,.3)', light: 'rgba(255,220,160,.07)', boards: tall ? 6 : 4, seed: 12 });
    /* a desk mat with a history */
    const m = tall ? [10, 214, 440, 496] : [26, 34, 626, 540];
    thing(g, box(m[0], m[1], m[2], m[3]), '#2f4b43', {
      soft: false,
      w: 3,
      wob: 1,
      inside: () => {
        B.fibres(g, m[0], m[1], m[2], m[3], 21, 1.2);
        g.strokeStyle = 'rgba(12,24,20,.5)';
        g.lineWidth = 5;
        g.beginPath();
        g.ellipse(m[0] + m[2] * 0.86, m[1] + m[3] * 0.13, 34, 34, 0, 0.4, TAU);
        g.stroke();
        const r = rng(3);
        for (let i = 0; i < 26; i++) {
          const x = m[0] + r() * m[2],
            y = m[1] + r() * m[3],
            a = r.r(-0.5, 0.5);
          ink(
            g,
            [
              [x, y],
              [x + Math.cos(a) * r.r(14, 60), y + Math.sin(a) * r.r(14, 60)],
            ],
            { w: 1.1, col: `rgba(${r() < 0.5 ? '10,22,18' : '160,190,170'},.28)`, seed: i },
          );
        }
      },
    });
    B.lamplit(g, W, H, W * 0.32, H * (tall ? 0.42 : 0.2), { dark: 'rgba(3,9,12,.58)' });
    const [x, y, w, h] = this.lay.sheet;
    sheet(g, x, y, w, h, { rot: tall ? -0.008 : 0.016, seed: 6 }, (p) => this.plan(p, w, h));
    B.tape(g, x + w * 0.16, y + 5, 74, 24, -0.2, 3);
    B.tape(g, x + w * 0.88, y + 7, 70, 24, 0.24, 5);
    B.poolOf(g, W, H, 0.07);
  }
  /** Dez draws his plans so that anybody could build it. Where the three small pictures are: */
  private get steps() {
    return this.tall
      ? [
          { x: 74, y: 98, tx: 74, ty: 154, al: 'center' as const },
          { x: 212, y: 98, tx: 212, ty: 154, al: 'center' as const },
          { x: 350, y: 98, tx: 350, ty: 154, al: 'center' as const },
        ]
      : [
          { x: 66, y: 146, tx: 124, ty: 140, al: 'left' as const },
          { x: 66, y: 248, tx: 124, ty: 242, al: 'left' as const },
          { x: 66, y: 350, tx: 124, ty: 344, al: 'left' as const },
        ];
  }
  private plan(g: G, w: number, h: number) {
    const t = this.tall,
      ti = this.o.title ?? 'SIXTY-CENT ANTENNA';
    g.save();
    g.strokeStyle = 'rgba(80,130,150,.2)';
    g.lineWidth = 1;
    g.beginPath();
    for (let i = 14; i < w; i += 14) (g.moveTo(i, 0), g.lineTo(i, h));
    for (let i = 14; i < h; i += 14) (g.moveTo(0, i), g.lineTo(w, i));
    g.stroke();
    g.restore();
    const th = words(g, ti, t ? w / 2 : 22, t ? 42 : 46, { px: t ? 25 : 27, max: t ? w - 30 : w - 34, align: t ? 'center' : 'left', lh: 1.05 });
    ink(
      g,
      t
        ? [
            [w / 2 - 132, 51],
            [w / 2 + 134, 49],
          ]
        : [
            [22, 30 + th],
            [150, 28 + th],
          ],
      { w: 2.6, col: BLUE },
    );
    const S = this.steps,
      cap = [`${this.turns} turns`, 'scrape it', 'where does\nit sing?'];
    S.forEach((s, i) => {
      g.save();
      g.translate(s.x, s.y);
      if (i === 0) {
        /* a crate, and which way to go */
        ink(g, box(-22, -12, 34, 26), { w: 2.2, col: BLUE, soft: false, close: true });
        ink(
          g,
          [
            [-22, -12],
            [-10, -23],
            [24, -23],
            [12, -12],
          ],
          { w: 2.2, col: BLUE, soft: false, taper: 0 },
        );
        ink(
          g,
          [
            [24, -23],
            [24, 3],
            [12, 14],
          ],
          { w: 2.2, col: BLUE, soft: false, taper: 0 },
        );
        for (let j = 0; j < 5; j++)
          ink(
            g,
            [
              [-17 + j * 6, 14],
              [-17 + j * 6, -12],
              [-6 + j * 6, -23],
            ],
            { w: 1.5, col: RED, soft: false, seed: j },
          );
        B.arrow(g, [-30, 22], [34, 14], { bend: 17, w: 2.4, col: RED });
      } else if (i === 1) {
        for (let j = 0; j < 7; j++)
          ink(
            g,
            [
              [-28 + j * 7, 16],
              [-22 + j * 7, -14],
            ],
            { w: 2, col: RED, seed: j },
          );
        ink(
          g,
          [
            [-30, 4],
            [6, -2],
            [2, -8],
            [-24, -3],
            [-30, 4],
          ],
          { w: 2.2, col: BLUE, soft: false },
        );
        ink(
          g,
          [
            [6, -2],
            [38, -8],
            [37, -15],
            [2, -8],
          ],
          { w: 2.2, col: BLUE, soft: false },
        );
        B.arrow(g, [-18, 27], [22, 25], { w: 2, col: BLUE, head: 8 });
        B.arrow(g, [22, 25], [-18, 27], { w: 2, col: BLUE, head: 8 });
      } else {
        for (let j = 0; j < 9; j++)
          ink(
            g,
            [
              [-28 + j * 7, 22],
              [-28 + j * 7, 4],
            ],
            { w: 2, col: RED, seed: j },
          );
        ink(
          g,
          [
            [-6, -4],
            [-4, 4],
            [3, 6],
            [9, 1],
            [6, -8],
            [2, -14],
            [-30, -24],
            [36, -25],
            [2, -14],
          ],
          { w: 2.2, col: BLUE, soft: false },
        );
        for (const d of [-1, 1])
          ink(
            g,
            [
              [2 + d * 17, -4],
              [2 + d * 22, 3],
              [2 + d * 17, 10],
            ],
            { w: 1.8, col: BLUE },
          );
      }
      g.restore();
      words(g, cap[i], s.tx, s.ty, { px: 19, align: s.al, lh: 1.05 });
    });
  }
  /** strokes in fives, each in its place */
  private tally(g: G) {
    const [x, y, w, h] = this.lay.sheet,
      t = this.tall,
      n = this.wound,
      per = t ? 48 : 58,
      col = t ? 8 : 4,
      x0 = x + (t ? 22 : 24),
      y0 = y + h - (t ? 38 : 88),
      s = t ? 22 : 27;
    for (let i = 0; i < n; i++) {
      const k = Math.floor(i / 5),
        j = i % 5,
        gx = x0 + (k % col) * per,
        gy = y0 + Math.floor(k / col) * 38,
        o = ((i * 37) % 7) - 3;
      ink(
        g,
        j < 4
          ? [
              [gx + j * (s / 3.4) + o * 0.3, gy],
              [gx + j * (s / 3.4) - o * 0.3, gy + s],
            ]
          : [
              [gx - 6, gy + s - 3 + o * 0.4],
              [gx + s + 3, gy + 4 + o * 0.4],
            ],
        { w: 2.4, col: '#3a3f4c', seed: i, taper: 2 },
      );
    }
    void w;
  }
  paint(g: G) {
    const { W, H, st, tall } = this;
    g.drawImage(this.art.bg, 0, 0, W, H);
    this.tally(g);
    /* which picture on the plan is meant now */
    const S = this.steps,
      [sx, sy] = this.lay.sheet,
      cur = st === 'wind' ? 0 : st === 'lay' || st === 'bare' || st === 'echo' ? 1 : 2;
    S.forEach((s, i) => {
      if (i < cur || st === 'done') B.check(g, sx + s.x + 30, sy + s.y + 14, 1);
      else if (i === cur) {
        g.save();
        g.globalAlpha = 0.55 + 0.25 * Math.sin(this.t * 3);
        ink(g, B.ring(sx + s.x, sy + s.y, tall ? 58 : 50, 40, 12, -0.1), { w: 3, col: RED, close: true, wob: 2 });
        g.restore();
      }
    });
    const [spx, spy] = this.lay.spool;
    this.shade(g);
    if (st === 'wind' || (st === 'lay' && this.at < 0.8)) this.stick(g, false);
    this.crate(g);
    if (st === 'wind' || (st === 'lay' && this.at < 0.8)) this.stick(g, true);
    if (st === 'wind') this.line0(g);
    if (st === 'wind' || st === 'lay') this.reel(g, spx, spy, st === 'lay' ? 1 - smoothstep(this.at / 0.6) : 1);
    if (this.loose.t < 0.8) this.curl(g);
    if (st !== 'wind') this.ends(g);
    for (const f of this.flakes) {
      g.save();
      g.translate(f.x, f.y);
      g.rotate(f.a + (f.g > 0 ? f.g * 20 : 0));
      g.fillStyle = ENAMEL;
      g.fillRect(-3.5, -1, 7, 2);
      g.fillStyle = 'rgba(255,170,120,.6)';
      g.fillRect(-3.5, -1, 7, 0.8);
      g.restore();
    }
    if (st === 'wind') {
      if (this.wound < 3 || this.glows > 0) this.round(g, Math.max(this.glows, 1 - this.wx.length / 14));
      this.idle(g, 'knife', this.lay.knife, tall ? 0.72 : 0.9, tall ? -0.36 : -0.62);
      this.idle(g, 'hanger', this.lay.hanger, tall ? 0.6 : 0.92, tall ? 0.2 : -0.2);
    } else if (st === 'bare') this.blade(g);
    else if (st !== 'lay' && st !== 'echo') this.hang(g);
    else if (st === 'lay') this.idle(g, 'hanger', this.lay.hanger, tall ? 0.6 : 0.92, tall ? 0.2 : -0.2, 1 - this.at);
    const k = this.glows;
    if (k > 0 && st === 'bare') {
      const i = [1, 0, 2].find((i) => this.clean(i) <= 0.93),
        l = i !== undefined ? this.line(i) : null;
      if (l)
        for (const u of i === 1 ? [0.05, 0.28, 0.5, 0.72, 0.95] : [0.5])
          glow(g, lerp(l[0][0], l[1][0], u), lerp(l[0][1], l[1][1], u), i === 1 ? 72 : 58, k * 0.8);
    }
    if (k > 0 && st === 'tune') {
      const p = this.pt(this.xOf(this.sing - 0.5), this.S / 2, 0);
      glow(g, p[0], p[1], 84, k * 1.6);
    }
    if (this.said.t < 4.2 && this.said.s) this.caption(g);
  }
  private idle(g: G, k: string, [x, y]: number[], s: number, a: number, al = 1) {
    if (al <= 0) return;
    const c = this.art[k],
      w = c.width / this.q,
      h = c.height / this.q;
    g.save();
    g.globalAlpha = al;
    g.translate(x, y);
    g.rotate(a);
    g.scale(s, s);
    g.shadowColor = 'rgba(2,6,6,.6)';
    g.shadowBlur = 10 * this.q;
    g.shadowOffsetX = 5 * this.q;
    g.shadowOffsetY = 8 * this.q;
    g.drawImage(c, -w / 2, -h / 2, w, h);
    g.restore();
  }
  private shade(g: G) {
    const e = this.eye,
      p = this.pt(0, -this.S * 0.72, 0);
    B.shadow(g, p[0] + 14, p[1] + 14, this.L * 0.68 * e.s, this.S * 0.62 * e.s, 0.62);
  }
  private crate(g: G) {
    const { L, S, eye: e } = this,
      st = Math.sin(e.tilt),
      ct = Math.cos(e.tilt),
      ex = [e.s * Math.cos(e.yaw), -e.s * Math.sin(e.yaw) * st],
      lit = (y: number, z: number, x = 0) => clamp(y * 0.78 + z * 0.42 - x * 0.35, 0, 1);
    for (let k = 0; k < 4; k++) {
      const a = this.ang(k) + PI / 4,
        ny = Math.cos(a),
        nz = Math.sin(a);
      if (ny * st + nz * Math.cos(e.yaw) * ct <= 0.004) continue;
      const [y0, z0] = this.cor(k),
        [y1, z1] = this.cor(k + 1),
        o = this.pt(-L / 2, y0, z0),
        p = this.pt(-L / 2, y1, z1);
      g.save();
      g.transform(ex[0], ex[1], (p[0] - o[0]) / S, (p[1] - o[1]) / S, o[0], o[1]);
      g.drawImage(this.art['s' + k], 0, 0, L, S);
      this.wires(g, k, ny > 0.98 && this.st !== 'wind');
      g.fillStyle = `rgba(16,8,4,${(0.62 * (1 - lit(ny, nz))).toFixed(3)})`;
      g.fillRect(0, 0, L, S);
      g.restore();
      const q = this.pt(L / 2, y0, z0),
        q2 = this.pt(L / 2, y1, z1);
      g.strokeStyle = EDGE;
      g.lineWidth = 2.6;
      g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(o[0], o[1]);
      g.lineTo(q[0], q[1]);
      g.lineTo(q2[0], q2[1]);
      g.lineTo(p[0], p[1]);
      g.closePath();
      g.stroke();
    }
    if (Math.sin(e.yaw) > 0.01) {
      const c = [0, 1, 2, 3].map((k) => this.pt(-L / 2, ...(this.cor(k) as [number, number])));
      g.save();
      g.transform((c[1][0] - c[0][0]) / S, (c[1][1] - c[0][1]) / S, (c[3][0] - c[0][0]) / S, (c[3][1] - c[0][1]) / S, c[0][0], c[0][1]);
      g.drawImage(this.art.end, 0, 0, S, S);
      g.fillStyle = 'rgba(16,8,4,.3)';
      g.fillRect(0, 0, S, S);
      g.restore();
      g.strokeStyle = EDGE;
      g.lineWidth = 3;
      B.trace(g, c);
      g.stroke();
    }
  }
  /** the turns on one side of the crate. The top one shows how they tremble, and where they are bare */
  private wires(g: G, k: number, top: boolean) {
    const { L, S, wx: px } = this,
      n = px.length;
    if (!top) {
      for (const [w, c, d] of [
        [3.6, 'rgba(26,8,4,.55)', 1.2],
        [2.7, ENAMEL, 0],
        [0.9, '#c8704a', -0.6],
      ] as [number, string, number][]) {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.beginPath();
        for (let m = k; m < n; m += 4) {
          const x = px[m] + L / 2 + d;
          g.moveTo(x, 0);
          g.lineTo((px[m + 1] ?? px[m] + 1) + L / 2 + d, S);
        }
        g.stroke();
      }
      return;
    }
    const lines = Math.min(this.turns, Math.ceil((n - k) / 4)),
      ph = this.phase;
    for (let i = 0; i < lines; i++) {
      const m = k + i * 4,
        x = px[m] + L / 2,
        x2 = (px[m + 1] ?? px[m] + 1) + L / 2,
        a = this.vib[i] * 2.5,
        s = Math.sin(ph * 0.9 + i * 1.9);
      const go = (w: number, c: string, off: number, y0 = 0, y1 = S) => {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.beginPath();
        const at = (y: number) => lerp(x, x2, y / S) + off * Math.sin((y / S) * PI);
        g.moveTo(at(y0), y0);
        g.quadraticCurveTo(at((y0 + y1) / 2) + (off * (y1 - y0)) / S / 3, (y0 + y1) / 2, at(y1), y1);
        g.stroke();
      };
      if (a > 0.25) {
        g.globalAlpha = 0.5;
        go(2.6, ENAMEL, a);
        go(2.6, ENAMEL, -a);
        g.globalAlpha = 1;
      }
      go(3.4, 'rgba(26,8,4,.5)', a * s + 1);
      go(2.7, ENAMEL, a * s);
      go(0.8, '#c8704a', a * s - 0.6);
      const b = Math.min(1, this.bare[1][i]),
        gl = this.st === 'echo' ? this.vib[i] * 0.8 : this.on * Math.exp(-Math.pow((i + 1 - this.sing) / 5, 2));
      if (b > 0.02) {
        g.globalAlpha = b;
        go(2.9, '#f09a5a', a * s, S * 0.4, S * 0.6);
        go(1.1, SHINE, a * s - 0.5, S * 0.41, S * 0.59);
        g.globalAlpha = 1;
      }
      if (gl > 0.05) {
        g.globalAlpha = gl;
        go(2.6, '#ffd9a0', a * s);
        g.globalAlpha = 1;
      }
    }
  }
  /** the broom handle the crate turns on, and the tin under it */
  private stick(g: G, front: boolean) {
    const out = this.st === 'lay' ? this.at * this.at * 900 : 0,
      L = this.L,
      a = this.pt((front ? -L / 2 : L / 2 - 4) - out, 0, 0),
      b = this.pt((front ? -L / 2 - (this.tall ? 74 : 104) : L / 2 + 60) - out, 0, 0),
      w = this.S * 0.115;
    if (front) {
      const [cx, cy] = this.lay.can,
        h = cy - b[1] + 4,
        cw = this.tall ? 36 : 46;
      g.save();
      g.globalAlpha = this.st === 'lay' ? clamp(1 - this.at * 1.6) : 1;
      B.shadow(g, b[0] + 26, cy + 8, cw * 1.6, 22, 0.6);
      const x = b[0] + 20;
      thing(
        g,
        [
          [x - cw, b[1] + 8],
          [x + cw, b[1] + 8],
          ...Array.from({ length: 9 }, (_, i) => [x + Math.cos((i / 8) * PI) * cw, b[1] + h + Math.sin((i / 8) * PI) * 11]),
        ],
        '#a9aca0',
        {
          soft: false,
          w: 2.6,
          inside: () => {
            if (!this.art.can)
              this.art.can = bake(cw * 2, h + 12, this.q, (c) => {
                B.brushed(c, 0, 0, cw * 2, h + 12, { col: '#a7aca4', up: true });
                c.fillStyle = '#c8502f';
                c.fillRect(0, 26, cw * 2, h - 46);
                c.fillStyle = '#efe2c4';
                c.fillRect(0, 34, cw * 2, h - 62);
                words(c, 'BOLTS', cw, h * 0.5 + 6, { px: cw * 0.44, font: CAP, col: '#5a2214', align: 'center' });
                words(c, '(mostly)', cw, h * 0.5 + 6 + cw * 0.5, { px: Math.max(13, cw * 0.36), col: BLUE, align: 'center' });
                const s = c.createLinearGradient(0, 0, cw * 2, 0);
                s.addColorStop(0, 'rgba(255,244,214,.4)');
                s.addColorStop(0.3, 'rgba(0,0,0,0)');
                s.addColorStop(1, 'rgba(8,10,12,.62)');
                c.fillStyle = s;
                c.fillRect(0, 0, cw * 2, h + 12);
              });
            g.drawImage(this.art.can, x - cw, b[1] + 8, cw * 2, h + 12);
          },
        },
      );
      thing(g, B.ring(x, b[1] + 8, cw, 11, 12), '#3a3d38', { w: 2.4 });
      void cx;
      g.restore();
    }
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      l = Math.hypot(dx, dy),
      nx = (-dy / l) * (w / 2),
      ny = (dx / l) * (w / 2);
    const gr = g.createLinearGradient(a[0] + nx, a[1] + ny, a[0] - nx, a[1] - ny);
    gr.addColorStop(front ? 1 : 0, '#f0cf94');
    gr.addColorStop(front ? 0 : 1, '#8a5a2c');
    g.fillStyle = gr;
    g.strokeStyle = EDGE;
    g.lineWidth = 2.4;
    B.trace(g, [
      [a[0] + nx, a[1] + ny],
      [b[0] + nx, b[1] + ny],
      [b[0] - nx, b[1] - ny],
      [a[0] - nx, a[1] - ny],
    ]);
    g.fill();
    g.stroke();
    if (front) {
      g.fillStyle = '#d9b070';
      g.beginPath();
      g.ellipse(b[0], b[1], w * 0.3, w * 0.52, 0.28, 0, TAU);
      g.fill();
      g.stroke();
      const t = this.phi;
      g.strokeStyle = 'rgba(90,50,20,.9)';
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(b[0] - Math.cos(t) * w * 0.2, b[1] + Math.sin(t) * w * 0.4);
      g.lineTo(b[0] + Math.cos(t) * w * 0.2, b[1] - Math.sin(t) * w * 0.4);
      g.stroke();
    }
  }
  /** from the spool to the crate, tight or trembling */
  private line0(g: G) {
    const n = this.wx.length,
      x = n ? this.wx[n - 1] : this.xOf(0),
      [y, z] = this.cor(this.corner < 0 ? 0 : this.corner),
      a = this.pt(x, y, z),
      [sx, sy] = this.lay.spool,
      s = this.strain,
      sag = lerp(26, 2, clamp(this.w / 1.4)) + s * 9 * Math.sin(this.phase * 1.7),
      m = [(a[0] + sx) / 2 + s * 5 * Math.sin(this.phase * 2.3), (a[1] + sy) / 2 + sag];
    for (const [w, c, d] of [
      [4.4, 'rgba(20,8,4,.55)', 2],
      [2.8, s > 0.3 ? '#a8402a' : ENAMEL, 0],
      [0.9, '#e08a5a', -0.7],
    ] as [number, string, number][]) {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(a[0], a[1] + d);
      g.quadraticCurveTo(m[0], m[1] + d, sx - 6, sy - 30 + d);
      g.stroke();
    }
  }
  private reel(g: G, x: number, y: number, al: number) {
    const s = this.tall ? 0.82 : 1;
    g.save();
    g.globalAlpha = al;
    B.shadow(g, x + 10, y + 22, 74 * s, 34 * s, 0.6);
    g.translate(x, y);
    g.scale(s, s);
    const el = (cy: number, rx: number, ry: number, f: string | CanvasGradient, w = 2.5) => {
      g.fillStyle = f;
      g.strokeStyle = EDGE;
      g.lineWidth = w;
      g.beginPath();
      g.ellipse(0, cy, rx, ry, 0, 0, TAU);
      g.fill();
      g.stroke();
    };
    el(18, 58, 27, '#a8763e');
    const c = g.createLinearGradient(-44, 0, 44, 0);
    c.addColorStop(0, '#8a3a22');
    c.addColorStop(0.35, '#d07a4a');
    c.addColorStop(1, '#4a180c');
    const full = 1 - 0.42 * (this.wx.length / (4 * this.turns)),
      R = 24 + 22 * full;
    g.fillStyle = c;
    g.strokeStyle = EDGE;
    g.beginPath();
    g.moveTo(-R, -26);
    g.lineTo(-R, 14);
    g.ellipse(0, 14, R, R * 0.46, 0, PI, 0, true);
    g.lineTo(R, -26);
    g.closePath();
    g.fill();
    g.stroke();
    g.strokeStyle = 'rgba(40,10,4,.45)';
    g.lineWidth = 1;
    for (let i = 0; i < 9; i++) {
      g.beginPath();
      g.ellipse(0, -18 + i * 3.8, R, R * 0.46, 0, 0.1, PI - 0.1);
      g.stroke();
    }
    el(-28, 58, 27, '#c99a5c');
    g.save();
    g.translate(0, -28);
    g.scale(1, 0.465);
    g.rotate(this.spool);
    g.fillStyle = '#efe2c4';
    g.beginPath();
    g.arc(0, 0, 41, 0, TAU);
    g.fill();
    g.strokeStyle = '#8c2f24';
    g.lineWidth = 3;
    g.stroke();
    g.fillStyle = '#8c2f24';
    g.textAlign = 'center';
    g.font = `400 13.5px ${CAP}`;
    g.fillText('KIVELA', 0, -15);
    g.font = `700 13px ${CP}`;
    g.fillText('60 cts', 0, 27);
    g.fillStyle = '#160d06';
    g.beginPath();
    g.arc(0, 0, 10, 0, TAU);
    g.fill();
    g.restore();
    g.restore();
  }
  /** what the wire does when it has had enough */
  private curl(g: G) {
    const t = this.loose.t / 0.8,
      p = this.pt(this.loose.x, this.S * 0.5, 0);
    g.save();
    g.globalAlpha = 1 - t * t;
    g.strokeStyle = '#a8402a';
    g.lineWidth = 2.6;
    g.beginPath();
    for (let i = 0; i <= 90; i++) {
      const a = (i / 90) * TAU * 3.2 + t * 5,
        R = (18 + 74 * t) * (0.7 + 0.3 * Math.sin(i * 0.19 + t * 9)),
        x = p[0] + (i / 90 - 0.3) * 120 * t + Math.cos(a) * R,
        y = p[1] - 60 * Math.sin(t * PI) * 1.3 + Math.sin(a) * R * 0.72;
      if (i) g.lineTo(x, y);
      else g.moveTo(x, y);
    }
    g.stroke();
    g.restore();
  }
  /** the two loose ends on the table in front of the crate */
  private ends(g: G) {
    const k = clamp(this.st === 'lay' ? (this.at - 0.55) * 2.4 : 1),
      h = this.S / 2;
    if (k <= 0) return;
    g.save();
    g.globalAlpha = k;
    for (const i of [0, 2]) {
      const [a, b] = this.line(i),
        s = i ? 1 : -1,
        p = this.pt(this.xOf(i ? this.turns : 0), h * 0.2, h),
        q = this.pt(this.xOf(i ? this.turns : 0), -h, h),
        near = i ? b : a,
        far = i ? a : b,
        c = [near[0] + s * (this.tall ? 18 : 34), near[1] - 8];
      const path = (d: number) => {
        g.beginPath();
        g.moveTo(p[0] + d * 0.3, p[1]);
        g.lineTo(q[0] + d * 0.3, q[1] - 2);
        g.bezierCurveTo(q[0] + s * 10, q[1] + 16 + d, c[0], c[1] + d, near[0], near[1] + d);
        g.lineTo(far[0], far[1] + d);
      };
      for (const [w, col, d] of [
        [7, 'rgba(6,10,8,.5)', 4],
        [5.4, '#3a120a', 0],
        [4, ENAMEL, 0],
        [1.2, '#c8704a', -1],
      ] as [number, string, number][]) {
        g.strokeStyle = col;
        g.lineWidth = w;
        g.lineCap = 'round';
        path(d);
        g.stroke();
      }
      const l = this.bare[i];
      l.forEach((v, j) => {
        const c0 = Math.min(1, v);
        if (c0 < 0.02) return;
        const x0 = lerp(a[0], b[0], j / l.length),
          y0 = lerp(a[1], b[1], j / l.length),
          x1 = lerp(a[0], b[0], (j + 1) / l.length),
          y1 = lerp(a[1], b[1], (j + 1) / l.length);
        g.globalAlpha = c0 * k;
        g.lineCap = 'butt';
        for (const [w, col, d] of [
          [4.4, '#f09a5a', 0],
          [1.6, SHINE, -1],
        ] as [number, string, number][]) {
          g.strokeStyle = col;
          g.lineWidth = w;
          g.beginPath();
          g.moveTo(x0 - 0.5, y0 + d);
          g.lineTo(x1 + 0.5, y1 + d);
          g.stroke();
        }
        g.globalAlpha = k;
      });
    }
    /* a place that still has to be done is ringed, quietly */
    if (this.st === 'bare')
      for (let i = 0; i < 3; i++) {
        const c = this.clean(i);
        if (c > 0.93) continue;
        const [a, b] = this.line(i);
        g.save();
        g.globalAlpha = (0.38 + 0.2 * Math.sin(this.t * 4 + i)) * (1 - c * 0.6);
        g.strokeStyle = '#ffd9a0';
        g.lineWidth = 2;
        g.setLineDash([7, 7]);
        g.lineDashOffset = -this.t * 12;
        g.beginPath();
        const A0 = Math.atan2(b[1] - a[1], b[0] - a[0]),
          m = i === 1 ? this.S * 0.13 * this.eye.s : 15;
        g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
        g.rotate(A0);
        g.roundRect(-Math.hypot(b[0] - a[0], b[1] - a[1]) / 2 - 9, -m, Math.hypot(b[0] - a[0], b[1] - a[1]) + 18, m * 2, m);
        g.stroke();
        g.restore();
      }
    g.restore();
  }
  private blade(g: G) {
    const K = this.knife,
      s = this.tall ? 0.8 : 1;
    if (E.input.dev === 'touch' && !this.held && !this.sim && !this.byKeys) return this.idle(g, 'knife', [this.W * 0.5, this.H * 0.94], 0.72, -0.4);
    g.save();
    g.translate(K.x, K.y - (1 - K.k) * 10);
    const f = Math.abs(K.f) < 0.15 ? 0.15 : K.f;
    g.rotate(K.a * Math.sign(f));
    g.scale(s * f, s);
    g.shadowColor = 'rgba(2,6,6,.55)';
    g.shadowBlur = (6 + 8 * (1 - K.k)) * this.q;
    g.shadowOffsetY = (5 + 12 * (1 - K.k)) * this.q;
    g.drawImage(this.art.knife, -20, -20, 210, 150);
    g.restore();
  }
  private hang(g: G) {
    const k = this.st === 'clip' ? clamp(this.at / 0.62) : 1,
      e = 1 - Math.pow(1 - k, 3),
      p = this.pt(this.xOf(this.hook - 0.5), this.S / 2, 0),
      s = this.tall ? 0.86 : 1,
      from = this.lay.hanger;
    if (this.on > 0.03) {
      /* it sings: a warm place on the wires, and rings going out from it */
      g.save();
      g.globalCompositeOperation = 'lighter';
      const R = this.S * 0.95,
        l = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], R);
      l.addColorStop(0, `rgba(255,190,110,${0.55 * this.on})`);
      l.addColorStop(0.4, `rgba(255,160,80,${0.2 * this.on})`);
      l.addColorStop(1, 'rgba(255,150,70,0)');
      g.fillStyle = l;
      g.fillRect(p[0] - R, p[1] - R, R * 2, R * 2);
      g.restore();
      g.strokeStyle = '#ffe2b0';
      for (let i = 0; i < 4; i++) {
        const q = (this.t * 0.9 + i / 4) % 1;
        g.globalAlpha = this.on * (1 - q) * 0.7;
        g.lineWidth = 2.6 * (1 - q) + 0.6;
        g.beginPath();
        g.ellipse(p[0], p[1], 20 + q * R * 1.1, (20 + q * R * 1.1) * 0.8, 0, 0, TAU);
        g.stroke();
      }
      g.globalAlpha = 1;
    }
    g.save();
    g.translate(lerp(from[0], p[0], e), lerp(from[1] + 80, p[1], e) - Math.sin(e * PI) * 50);
    g.rotate(lerp(-0.4, 0, e) + this.lean + 0.05 * Math.sin(this.t * 1.3) * (this.st === 'tune' ? 1 : 0));
    g.scale(s, s);
    g.shadowColor = 'rgba(2,6,6,.5)';
    g.shadowBlur = 9 * this.q;
    g.shadowOffsetX = 9 * this.q;
    g.shadowOffsetY = 14 * this.q;
    g.drawImage(this.art.hanger, -115, -176, 230, 190);
    g.restore();
    if (this.st === 'done') {
      const w = clamp(this.at / 0.22);
      B.tape(g, p[0], p[1] - 9, 66 * w + 6, 26, -0.14, 6);
      const [x, y, sw, sh] = this.lay.sheet;
      g.save();
      g.globalAlpha = clamp((this.at - 0.2) * 4);
      const tx = this.tall ? x + 196 : x + sw - 62,
        ty = this.tall ? y + 192 : y + 306;
      words(g, String(this.sing), tx, ty, { px: this.tall ? 32 : 40, col: RED, align: 'center', rot: -0.08 });
      ink(g, B.ring(tx, ty - (this.tall ? 11 : 14), this.tall ? 31 : 36, this.tall ? 21 : 27, 12, -0.2), { w: 3.4, col: RED, close: true, wob: 2.4 });
      void sh;
      g.restore();
    }
  }
  /** circles in chalk, for a hand that does not know yet what to do */
  private round(g: G, k: number) {
    const c = this.pt(0, 0, 0),
      R = this.S * (this.tall ? 1.12 : 1.04),
      a = this.t * 1.8;
    g.save();
    g.globalAlpha = clamp(k) * 0.85;
    g.strokeStyle = '#fff1d2';
    g.lineWidth = 4;
    g.lineCap = 'round';
    g.beginPath();
    g.arc(c[0], c[1], R, -a, -a + 1.9, false);
    g.stroke();
    const t = -a;
    g.beginPath();
    g.moveTo(c[0] + Math.cos(t + 0.2) * (R + 13), c[1] + Math.sin(t + 0.2) * (R + 13));
    g.lineTo(c[0] + Math.cos(t) * R, c[1] + Math.sin(t) * R);
    g.lineTo(c[0] + Math.cos(t + 0.2) * (R - 13), c[1] + Math.sin(t + 0.2) * (R - 13));
    g.stroke();
    g.restore();
  }
  /** what somebody a long way off is saying, on a strip of paper */
  private caption(g: G) {
    const t = this.said.t,
      a = clamp(t * 5) * clamp((4.2 - t) * 2),
      px = this.tall ? 18 : 19,
      max = this.tall ? 390 : 560;
    g.save();
    g.font = `400 ${px}px ${CP}`;
    const ls = B.lines(g, this.said.s, max - 34),
      w = Math.max(...ls.map((l) => g.measureText(l).width)) + 34,
      h = ls.length * px * 1.22 + 20,
      x = this.tall ? 230 - w / 2 : 336 - w / 2,
      y = this.H - h - (this.tall ? 24 : 30);
    g.globalAlpha = a;
    sheet(g, x, y + (1 - clamp(t * 5)) * 12, w, h, { col: '#e6e0c8', rot: -0.008, seed: 14 }, (p) =>
      words(p, this.said.s, 17, px + 8, { px, font: CP, col: '#2a2620', max: max - 34 }),
    );
    g.restore();
  }
}
const smoothstep = (t: number) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
