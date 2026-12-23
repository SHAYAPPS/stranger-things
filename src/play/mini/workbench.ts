// The tool box behind the games in this folder that are played with the hands (stove clock, knot, rope signals, long winch, telephone, locker, scales).
// One way to press, hold, turn and nudge for a mouse, keys, a gamepad and a thumb; a picture that is wide on a desk and tall on an upright phone;
// ink, rope, tape, wood, steel and hands to draw with; a rope that really hangs; small sounds to build from.
import { Mini } from '../../story/mini';
import { E, settings } from '../../core/engine';
import { A } from '../../core/audio';
import { clamp, lerp, noise2, rng, wrapA, PI, TAU } from '../../core/util';
export type G = CanvasRenderingContext2D;
export type P2 = [number, number];
export const CAP = 'Caprasimo,Georgia,serif',
  OV = 'Overpass,sans-serif',
  PM = "'Permanent Marker',cursive",
  CP = "'Courier Prime',monospace";
export const INK = '#1b1410',
  CREAM = '#f7ecd6',
  PAPER = '#efe2c4',
  LAMP = '#ffb454',
  BRICK = '#c8502f',
  TEAL = '#7fb8ae';
/** is the screen taller than it is wide? */
export const upright = () => innerHeight > innerWidth * 1.08;
/** less than this from top to bottom, in pixels, is a phone on its side */
const LOW = 520;

// ---------- input and plumbing
/**
 * A mini-game with the input already sorted out. Write `play(dt)` instead of `step`, and `robot(dt)` to play it the way a person would:
 * the test player runs that same game, only faster (`warp`).
 */
export abstract class Bench<T = void> extends Mini<T> {
  /** drawn for an upright phone */
  tall: boolean;
  /** something was pressed just now: mouse, finger, E, pad A */
  tap = false;
  /** it was a pointer, so `cx, cy` say where */
  ptr = false;
  /** it is being held */
  hold = false;
  /** the other button: R, right mouse, pad X */
  other = false;
  /** keys, left stick or directions, -1..1 (up is +) */
  ax = 0;
  ay = 0;
  /** one step in a direction, repeating while it is held */
  nx = 0;
  ny = 0;
  /** the last thing touched was keys or a pad, not a pointer */
  keys = false;
  /** it was a pointer until this very press of E. A game with a choice to be made shows it first, and takes the next one */
  woke = false;
  /** how much faster than real time the test player plays */
  warp = 6;
  /** something is held for longer than a moment in this game. With "one press instead of holding" in the settings, a press then lasts until the next one */
  protected long = false;
  /** ... and it does at the moment. Set it to false to let go for him */
  protected latch = false;
  private ox = 0;
  private oy = 0;
  private rep = 0;
  private was = '';
  private stick = NaN;
  private scale = 1;
  private at = 0;
  private drones: Drone[] = [];
  /** with the mouse locked, E and the left button look the same to the input: this tells them apart */
  private byE = false;
  private onE = (e: KeyboardEvent) => {
    if (!e.repeat && (e.code === 'KeyE' || e.code === 'Enter')) this.byE = true;
  };
  protected rnd = rng(1986);
  constructor(
    private wide: P2,
    private high: P2,
  ) {
    super(upright() ? high[0] : wide[0], upright() ? high[1] : wide[1]);
    this.tall = upright();
    this.cursor = true;
    this.keys = E.input.dev === 'pad';
    /* Mini goes by the size it was born with: if the phone has been turned since, tell it where that would have been */
    const c = this.cv,
      { W, H } = this,
      to = (f: any) => (e: PointerEvent) => {
        const r = c.getBoundingClientRect(),
          { pointerType, pointerId } = e;
        f.call(c, {
          clientX: r.left + ((e.clientX - r.left) * this.W) / W,
          clientY: r.top + ((e.clientY - r.top) * this.H) / H,
          pointerType,
          pointerId,
        });
      };
    c.onpointerdown = to(c.onpointerdown);
    c.onpointermove = to(c.onpointermove);
    this.fit();
  }
  /** a phone lying on its side has no height to give away: there the picture gets all of it */
  private fit() {
    const s = this.cv.style,
      low = innerHeight < LOW;
    s.width = `min(${this.W}px, 94vw, ${((this.W / this.H) * (low ? 97 : 78)).toFixed(1)}vh)`;
    s.maxHeight = low ? 'none' : '';
    s.marginTop = low ? '-5vh' : '';
  }
  /** the phone was turned in the middle of it: the same game goes on in the other shape */
  private flip() {
    const c = this.cv,
      d = c.width / this.W;
    this.tall = !this.tall;
    [this.W, this.H] = this.tall ? this.high : this.wide;
    c.width = this.W * d;
    c.height = this.H * d;
    this.fit();
    this.g.scale(d, d);
    this.ox = this.cx = this.W / 2;
    this.oy = this.cy = this.H / 2;
    this.held = this.click = this.latch = false;
    this.measure();
    this.laid();
  }
  /** after that: take the other layout, move what has a place in the picture, paint again */
  protected laid() {}
  /** canvas units for n real pixels on this screen */
  u(n: number) {
    return n / this.scale;
  }
  /** a size for letters that never gets smaller than 13 real pixels */
  fs(n: number) {
    return Math.max(n, 13.2 / this.scale);
  }
  /** how far the pointer went round (x, y) since the last step, clockwise, in radians */
  spin(x: number, y: number) {
    if (Math.hypot(this.cx - x, this.cy - y) < 14 || Math.hypot(this.ox - x, this.oy - y) < 14) return 0;
    return wrapA(Math.atan2(this.cy - y, this.cx - x) - Math.atan2(this.oy - y, this.ox - x));
  }
  /** how far the left stick was turned round since the last step, clockwise, in radians */
  twirl() {
    const i = E.input,
      a = i.dev === 'pad' && Math.hypot(i.mx, i.my) > 0.62 ? Math.atan2(-i.my, i.mx) : NaN,
      d = isNaN(a) || isNaN(this.stick) ? 0 : wrapA(a - this.stick);
    this.stick = a;
    return d;
  }
  /** how far the pointer moved since the last step */
  get mvx() {
    return this.cx - this.ox;
  }
  get mvy() {
    return this.cy - this.oy;
  }
  /** is the pointer on this box? A finger gets a wider margin */
  on(x: number, y: number, w: number, h: number, m = 0) {
    const k = m + (E.input.dev === 'touch' ? this.u(9) : 2);
    return this.cx > x - k && this.cx < x + w + k && this.cy > y - k && this.cy < y + h + k;
  }
  near(x: number, y: number, r: number) {
    return Math.hypot(this.cx - x, this.cy - y) < r + (E.input.dev === 'touch' ? this.u(8) : 0);
  }
  /** a sound that goes on until the game is over */
  protected drone(parts: Part[], rev = 0) {
    const d = new Drone(parts, rev);
    this.drones.push(d);
    return d;
  }
  stop() {
    this.drones.forEach((d) => d.stop());
    this.drones = [];
    removeEventListener('keydown', this.onE);
    super.stop();
  }
  /** lie along the bottom edge of the screen, edge to edge, no taller than `vh` of it. Use with `cls = 'low'`. On a very wide screen it keeps to one side */
  protected bleed(vh = 58, side: 'start' | 'center' | 'end' = 'center') {
    const s = this.cv.style;
    s.justifySelf = side;
    s.maxWidth = s.maxHeight = 'none';
    s.marginTop = '';
    s.width = `min(100vw, ${((this.W / this.H) * (innerHeight < LOW ? Math.max(vh, 74) : vh)).toFixed(1)}vh)`;
    s.marginBottom = 'calc(-1 * max(7vh, 60px))';
    s.filter = 'none';
  }
  private measure() {
    const w = this.cv.clientWidth;
    if (w) this.scale = w / this.W;
  }
  start() {
    this.measure();
    this.ox = this.cx;
    this.oy = this.cy;
    addEventListener('keydown', this.onE);
    this.begin();
  }
  /** called once when it opens */
  begin() {}
  private sense(dt: number) {
    const i = E.input,
      d = i.down;
    if ((this.at -= dt) <= 0) {
      this.at = 0.5;
      this.measure();
      if (upright() !== this.tall && !this.ended) this.flip();
    }
    const use = i.hit.has('use'),
      e = this.byE,
      k = this.keys;
    this.byE = false;
    /* the mouse was locked in the middle of a drag: the button is up, but nobody has told the canvas */
    if (i.locked && !i.mouse.down) this.held = false;
    if (Math.abs(this.cx - this.ox) + Math.abs(this.cy - this.oy) > 0.5 || (this.click && !use)) this.keys = false;
    const x = clamp(i.mx + (d.has('right') ? 1 : 0) - (d.has('left') ? 1 : 0), -1, 1),
      y = clamp(i.my + (d.has('up') ? 1 : 0) - (d.has('down') ? 1 : 0), -1, 1);
    if (Math.abs(x) > 0.3 || Math.abs(y) > 0.3 || (use && (e || i.dev === 'pad'))) this.keys = true;
    this.woke = use && this.keys && !k;
    this.ax = x;
    this.ay = y;
    const q = Math.max(Math.abs(x), Math.abs(y)) < 0.45 ? '' : Math.abs(x) >= Math.abs(y) ? (x > 0 ? 'r' : 'l') : y > 0 ? 'u' : 'd';
    this.nx = this.ny = 0;
    if (q !== this.was) {
      this.was = q;
      this.rep = 0.36;
      if (q) this.step1(q);
    } else if (q && (this.rep -= dt) <= 0) {
      this.rep = 0.1;
      this.step1(q);
    }
    this.tap = this.click || use;
    this.ptr = this.tap && !this.keys && (this.click || i.locked);
    this.hold = this.held || d.has('use');
    if (this.long && settings.press) {
      if (this.tap) this.latch = !this.latch;
      this.hold = this.latch;
    }
    this.other = i.hit.has('act') || i.hit.has('alt');
  }
  private step1(q: string) {
    if (q === 'r') this.nx = 1;
    if (q === 'l') this.nx = -1;
    if (q === 'u') this.ny = 1;
    if (q === 'd') this.ny = -1;
  }
  step(dt: number) {
    this.sense(dt);
    const n = this.bot ? this.warp : 1;
    for (let k = 0; k < n; k++) {
      if (this.bot) {
        this.tap = this.ptr = this.hold = this.other = false;
        this.ax = this.ay = this.nx = this.ny = 0;
        if (!this.ended) this.robot(dt);
      }
      this.play(dt);
      if (this.ended && this.bot) break;
    }
    this.ox = this.cx;
    this.oy = this.cy;
  }
  abstract play(dt: number): void;
  /** set `tap`, `hold`, `other`, `ax`... or move things the way a good player would. Called before every step while the test player is at it */
  abstract robot(dt: number): void;
}
/** shake the phone or the gamepad a little */
export function buzz(ms: number, k = 0.6) {
  if (!E.draw || !settings.buzz) return;
  try {
    if (E.input.dev === 'touch' && (navigator as any).userActivation?.hasBeenActive) navigator.vibrate?.(ms);
    if (E.input.dev === 'pad')
      for (const p of navigator.getGamepads?.() || [])
        (p as any)?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: k, weakMagnitude: k * 0.7 })?.catch?.(() => {});
  } catch {
    /* not every browser can */
  }
}

// ---------- sound
/** a MIDI note as hertz. `BELLS` in core/audio.ts are the five notes everything is made of */
export const hz = (n: number) => 440 * Math.pow(2, (n - 69) / 12);
/** build a one-off sound from the blocks in core/sound.ts: `snd((d, t) => A.osc(d, t, 440, 0.2, 0.3))`. Quiet until the browser allows sound */
export function snd(f: (d: AudioNode, t: number) => void, o: { v?: number; rev?: number } = {}) {
  const c = A.c;
  if (!c || c.state !== 'running' || !E.draw) return;
  f(A.node({ v: o.v ?? 1, rev: o.rev ?? 0.06 }), c.currentTime + 0.004);
}
/** something small and hard on something hard: a coin, a hook, a key */
export const clink = (v = 0.4, f = 2400) =>
  snd((d, t) => {
    A.osc(d, t, f, 0.12, 0.2 * v, { w: 'triangle' });
    A.osc(d, t, f * 1.51, 0.08, 0.12 * v);
    A.nz(d, t, 0.012, 0.4 * v, { f: 5200, q: 2 });
  });
/** a sleeve, a glove, a page */
export const rustle = (v = 0.4, f = 1500) => snd((d, t) => A.nz(d, t, 0.12, 0.3 * v, { k: 'pink', f, to: f * 1.4, q: 0.8, a: 0.02 }));
export interface Part {
  /** a note: hertz, and the kind of wave */
  f?: number;
  w?: OscillatorType;
  /** or noise, through a band at `f` */
  n?: 'white' | 'pink' | 'brown';
  q?: number;
  v: number;
  /** wobbles [times a second, how much 0..1] */
  lfo?: [number, number];
}
/** a sound that goes on: a rope under strain, a dial tone, a room at the other end of the line. Starts silent */
export class Drone {
  private g: GainNode | null = null;
  private src: (OscillatorNode | AudioBufferSourceNode)[] = [];
  private fl: { f: BiquadFilterNode; b: number }[] = [];
  private os: { o: OscillatorNode; b: number }[] = [];
  private v = 0;
  constructor(
    private parts: Part[],
    private rev = 0,
  ) {
    this.open();
  }
  private open() {
    const c = A.c;
    if (!c || c.state !== 'running' || this.g) return;
    this.g = A.node({ v: 0, rev: this.rev }) as GainNode;
    for (const p of this.parts) {
      const g = c.createGain();
      g.gain.value = p.v;
      if (p.lfo) {
        const l = c.createOscillator(),
          lg = c.createGain();
        l.frequency.value = p.lfo[0];
        lg.gain.value = p.v * p.lfo[1];
        l.connect(lg);
        lg.connect(g.gain);
        l.start();
        this.src.push(l);
      }
      if (p.n) {
        const s = c.createBufferSource(),
          f = c.createBiquadFilter();
        s.buffer = A.nb[p.n];
        s.loop = true;
        f.type = 'bandpass';
        f.frequency.value = p.f || 800;
        f.Q.value = p.q ?? 0.8;
        s.connect(f);
        f.connect(g);
        s.start(0, Math.random() * 2);
        this.src.push(s);
        this.fl.push({ f, b: p.f || 800 });
      } else {
        const s = c.createOscillator();
        s.type = p.w || 'sine';
        s.frequency.value = p.f || 100;
        s.connect(g);
        s.start();
        this.src.push(s);
        this.os.push({ o: s, b: p.f || 100 });
      }
      g.connect(this.g);
    }
  }
  /** volume, and pitch as a multiple of what it was built with */
  set(v: number, r = 1, k = 0.06) {
    if (!E.draw) v = 0;
    if (!this.g) {
      if (v <= 0) return;
      this.open();
      if (!this.g) return;
    }
    const t = A.c!.currentTime;
    if (Math.abs(v - this.v) > 0.0005) (this.g as GainNode).gain.setTargetAtTime(v, t, k);
    this.v = v;
    for (const o of this.os) o.o.frequency.setTargetAtTime(o.b * r, t, k);
    for (const f of this.fl) f.f.frequency.setTargetAtTime(f.b * r, t, k);
  }
  stop() {
    if (!this.g) return;
    const t = A.c!.currentTime;
    this.g.gain.setTargetAtTime(0, t, 0.08);
    for (const s of this.src) s.stop(t + 0.6);
    this.src = [];
    this.g = null;
    this.parts = [];
  }
}

// ---------- drawing
/** something drawn once and used every frame */
export interface Pic {
  c: HTMLCanvasElement;
  w: number;
  h: number;
}
export function bake(w: number, h: number, f: (g: G) => void): Pic {
  const c = document.createElement('canvas'),
    d = Math.min(2, Math.max(1, devicePixelRatio || 1));
  c.width = Math.ceil(w * d);
  c.height = Math.ceil(h * d);
  const g = c.getContext('2d')!;
  g.scale(d, d);
  f(g);
  return { c, w, h };
}
export const put = (g: G, p: Pic, x: number, y: number) => g.drawImage(p.c, x, y, p.w, p.h);
export const rr = (g: G, x: number, y: number, w: number, h: number, r: number | number[]) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
};
export const line = (g: G, ...p: P2[]) => {
  g.beginPath();
  p.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
};
/** one pull on a rope, as a stroke on a slate (n: how much of it is there already). They lean, so that two pulls are two pulls and not a number */
export function notch(g: G, x: number, y: number, a: number, h: number, n: number, c: string, o: number) {
  if (o <= 0) return;
  g.save();
  g.globalAlpha = o;
  g.translate(x, y);
  g.rotate(0.34 + a);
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
/** a smooth line through points */
export function through(g: G, p: P2[], close = false) {
  const n = p.length;
  g.beginPath();
  g.moveTo(p[0][0], p[0][1]);
  for (let i = 0; i < (close ? n : n - 1); i++) {
    const a = p[close ? (i + n - 1) % n : Math.max(0, i - 1)],
      b = p[i],
      c = p[(i + 1) % n],
      d = p[close ? (i + 2) % n : Math.min(n - 1, i + 2)];
    g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
  }
  if (close) g.closePath();
}
/** lighter (k > 0) or darker (k < 0) */
export function tone(c: string, k: number) {
  const n = parseInt(c.slice(1), 16),
    f = (v: number) => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
export const alpha = (c: string, a: number) => {
  const n = parseInt(c.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
};
export const grad = (g: G, x0: number, y0: number, x1: number, y1: number, ...s: [number, string][]) => {
  const q = g.createLinearGradient(x0, y0, x1, y1);
  for (const [k, c] of s) q.addColorStop(k, c);
  return q;
};
export const glowAt = (g: G, x: number, y: number, r: number, c: string, a: number) => {
  const q = g.createRadialGradient(x, y, 0, x, y, r);
  q.addColorStop(0, alpha(c, a));
  q.addColorStop(0.4, alpha(c, a * 0.36));
  q.addColorStop(1, alpha(c, 0));
  g.fillStyle = q;
  g.fillRect(x - r, y - r, r * 2, r * 2);
};
/** speckles, so that nothing is ever one flat colour */
export function grain(g: G, x: number, y: number, w: number, h: number, n: number, a = 0.06, seed = 3) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    g.fillStyle = r() < 0.5 ? `rgba(255,250,235,${a * r()})` : `rgba(10,6,4,${a * r()})`;
    const s = 0.6 + r() * 1.6;
    g.fillRect(x + r() * w, y + r() * h, s, s);
  }
}
/** brushed metal inside the current path or box */
export function brushed(g: G, x: number, y: number, w: number, h: number, c = '#8f938f', seed = 5) {
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.fillStyle = grad(g, x, y, x, y + h, [0, tone(c, 0.22)], [0.5, c], [1, tone(c, -0.28)]);
  g.fillRect(x, y, w, h);
  const r = rng(seed);
  for (let i = 0; i < h * 1.4; i++) {
    g.fillStyle = r() < 0.5 ? `rgba(255,255,255,${0.09 * r()})` : `rgba(0,0,0,${0.1 * r()})`;
    const l = w * (0.2 + r() * 0.8);
    g.fillRect(x + r() * (w - l), y + r() * h, l, 0.5 + r() * 0.8);
  }
  g.restore();
}
/** boards, seen from above or from the front */
export function boards(
  g: G,
  x: number,
  y: number,
  w: number,
  h: number,
  c: string,
  o: { n?: number; up?: boolean; seed?: number; gap?: string } = {},
) {
  const r = rng(o.seed ?? 7),
    n = o.n ?? 4;
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  if (o.up) {
    g.translate(x, y);
    g.transform(0, 1, 1, 0, 0, 0);
    [w, h] = [h, w];
  } else g.translate(x, y);
  const b = h / n;
  for (let i = 0; i < n; i++) {
    const t = tone(c, (r() - 0.5) * 0.24),
      sh = r() * 90;
    g.fillStyle = t;
    g.fillRect(0, i * b, w, b);
    for (let k = 0; k < b * 0.55; k++) {
      const yy = i * b + r() * b,
        a = 0.03 + r() * 0.12;
      g.strokeStyle = r() < 0.7 ? `rgba(30,14,6,${a})` : `rgba(255,232,196,${a * 0.6})`;
      g.lineWidth = 0.6 + r() * 1.3;
      g.beginPath();
      for (let q = 0; q <= 16; q++) {
        const xx = (q / 16) * w;
        g.lineTo(xx, yy + (noise2(xx * 0.008 + sh, yy * 0.05 + i * 9) - 0.5) * b * 0.5);
      }
      g.stroke();
    }
    if (r() < 0.7) {
      const kx = w * (0.1 + 0.8 * r()),
        ky = i * b + b * (0.3 + 0.4 * r());
      for (let q = 5; q > 0; q--) {
        g.strokeStyle = `rgba(40,18,8,${0.1 + 0.05 * (5 - q)})`;
        g.lineWidth = 1.4;
        g.beginPath();
        g.ellipse(kx, ky, q * 3.4, q * 2, 0, 0, TAU);
        g.stroke();
      }
      g.fillStyle = 'rgba(40,18,8,.55)';
      g.beginPath();
      g.ellipse(kx, ky, 3.4, 2.2, 0, 0, TAU);
      g.fill();
    }
    g.fillStyle = o.gap || 'rgba(14,8,5,.72)';
    if (i) g.fillRect(0, i * b - 1.2, w, 2.4);
    g.fillStyle = 'rgba(255,236,205,.1)';
    g.fillRect(0, i * b + 1.6, w, 1.2);
  }
  g.restore();
}
/** a sheet of paper: a little darker at the edges, with fibres and perhaps a fold */
export function sheet(
  g: G,
  x: number,
  y: number,
  w: number,
  h: number,
  o: { c?: string; seed?: number; fold?: boolean; ruled?: number; r?: number; shadow?: number; torn?: boolean } = {},
) {
  const c = o.c || PAPER,
    r = rng(o.seed ?? 11);
  g.save();
  const edge: P2[] = [];
  if (o.torn) {
    for (let k = 0; k <= 24; k++) edge.push([x + (w * k) / 24, y + r() * 2.5]);
    for (let k = 1; k <= 16; k++) edge.push([x + w - r() * 2.5, y + (h * k) / 16]);
    for (let k = 1; k <= 24; k++) edge.push([x + w - (w * k) / 24, y + h - r() * 5]);
    for (let k = 1; k < 16; k++) edge.push([x + r() * 2.5, y + h - (h * k) / 16]);
  }
  const path = () => {
    if (o.torn) {
      line(g, ...edge);
      g.closePath();
    } else rr(g, x, y, w, h, o.r ?? 2);
  };
  path();
  g.shadowColor = 'rgba(0,0,0,.45)';
  g.shadowBlur = o.shadow ?? 14;
  g.shadowOffsetY = (o.shadow ?? 14) * 0.4;
  g.fillStyle = c;
  g.fill();
  g.shadowColor = 'transparent';
  path();
  g.clip();
  const v = g.createRadialGradient(x + w * 0.45, y + h * 0.4, Math.min(w, h) * 0.2, x + w / 2, y + h / 2, Math.max(w, h) * 0.75);
  v.addColorStop(0, 'rgba(255,252,240,.3)');
  v.addColorStop(1, 'rgba(110,70,26,.2)');
  g.fillStyle = v;
  g.fillRect(x, y, w, h);
  for (let i = 0; i < (w * h) / 260; i++) {
    g.strokeStyle = r() < 0.5 ? `rgba(90,60,30,${0.12 * r()})` : `rgba(255,255,255,${0.2 * r()})`;
    g.lineWidth = 0.7;
    const a = r() * PI,
      l = 2 + r() * 6,
      px = x + r() * w,
      py = y + r() * h;
    g.beginPath();
    g.moveTo(px, py);
    g.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l);
    g.stroke();
  }
  if (o.ruled)
    for (let yy = y + o.ruled * 1.4; yy < y + h - 4; yy += o.ruled) {
      g.strokeStyle = 'rgba(70,110,150,.35)';
      g.lineWidth = 1;
      line(g, [x, yy], [x + w, yy]);
      g.stroke();
    }
  if (o.fold) {
    g.fillStyle = grad(
      g,
      x + w * 0.5 - 7,
      0,
      x + w * 0.5 + 7,
      0,
      [0, 'rgba(0,0,0,0)'],
      [0.5, 'rgba(60,34,10,.22)'],
      [0.52, 'rgba(255,255,255,.3)'],
      [1, 'rgba(255,255,255,0)'],
    );
    g.fillRect(x + w * 0.5 - 7, y, 14, h);
  }
  g.restore();
}
/** a strip of masking tape with torn ends, and something written on it */
export function tape(
  g: G,
  x: number,
  y: number,
  w: number,
  h: number,
  a = 0,
  text = '',
  o: { c?: string; ink?: string; size?: number; font?: string; seed?: number; pad?: number } = {},
) {
  const r = rng(o.seed ?? Math.round(x + y * 3 + w));
  g.save();
  g.translate(x, y);
  g.rotate(a);
  const p: P2[] = [];
  for (let k = 0; k <= 5; k++) p.push([-w / 2 + (r() - 0.5) * 5, -h / 2 + (h * k) / 5]);
  for (let k = 5; k >= 0; k--) p.push([w / 2 + (r() - 0.5) * 5, -h / 2 + (h * k) / 5]);
  line(g, ...p);
  g.closePath();
  g.shadowColor = 'rgba(0,0,0,.35)';
  g.shadowBlur = 5;
  g.shadowOffsetY = 2;
  g.fillStyle = o.c || '#e6d3a0';
  g.fill();
  g.shadowColor = 'transparent';
  g.save();
  g.clip();
  g.fillStyle = grad(g, 0, -h / 2, 0, h / 2, [0, 'rgba(255,255,255,.3)'], [0.5, 'rgba(255,255,255,0)'], [1, 'rgba(80,50,10,.22)']);
  g.fillRect(-w / 2 - 6, -h / 2, w + 12, h);
  for (let i = 0; i < w * 0.3; i++) {
    g.fillStyle = `rgba(120,86,30,${0.12 * r()})`;
    g.fillRect(-w / 2 + r() * w, -h / 2, 0.8, h);
  }
  g.restore();
  if (text) {
    g.fillStyle = o.ink || '#2a2018';
    g.font = `400 ${o.size ?? h * 0.62}px ${o.font || PM}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, 0, h * 0.06, w - (o.pad ?? 8));
    g.textBaseline = 'alphabetic';
  }
  g.restore();
}
export const screwHead = (g: G, x: number, y: number, r = 6, c = '#9a9688') => {
  g.fillStyle = 'rgba(0,0,0,.4)';
  g.beginPath();
  g.arc(x + 1, y + 1.6, r + 0.6, 0, TAU);
  g.fill();
  const q = g.createRadialGradient(x - r * 0.4, y - r * 0.5, r * 0.1, x, y, r);
  q.addColorStop(0, tone(c, 0.5));
  q.addColorStop(1, tone(c, -0.35));
  g.fillStyle = q;
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
  const a = ((x * 7 + y * 3) % 31) / 10;
  g.strokeStyle = 'rgba(20,14,10,.85)';
  g.lineWidth = r * 0.28;
  line(g, [x - Math.cos(a) * r * 0.74, y - Math.sin(a) * r * 0.74], [x + Math.cos(a) * r * 0.74, y + Math.sin(a) * r * 0.74]);
  g.stroke();
};
/** a key as it is drawn everywhere else in the game, or nothing on a phone */
export function keycap(g: G, x: number, y: number, h: number, act: any) {
  const i = E.input;
  if (i.dev === 'touch') return 0;
  const s = i.label(act);
  g.font = `800 ${h * 0.56}px ${OV}`;
  const w = Math.max(h, g.measureText(s).width + h * 0.62);
  rr(g, x, y, w, h, h * 0.26);
  g.fillStyle = CREAM;
  g.fill();
  g.fillStyle = 'rgba(80,56,24,.35)';
  rr(g, x, y + h - h * 0.12, w, h * 0.12, [0, 0, h * 0.26, h * 0.26]);
  g.fill();
  g.fillStyle = '#20140a';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(s, x + w / 2, y + h * 0.52);
  g.textBaseline = 'alphabetic';
  return w;
}

/**
 * The only words most of these games need: a small dark label with the key that does it. (x, y) is the middle. Gives back its box,
 * so that a finger can press the label itself: `if (this.ptr && this.on(...box))`
 */
export function cue(g: G, x: number, y: number, act: any, text: string, s: number, a = 1): [number, number, number, number] {
  const h = s * 1.75,
    kh = s * 1.3;
  g.save();
  g.font = `800 ${kh * 0.56}px ${OV}`;
  const lab = act && E.input.dev !== 'touch' ? E.input.label(act) : '',
    kw = lab ? Math.max(kh, g.measureText(lab).width + kh * 0.62) : 0;
  g.font = `600 ${s}px ${OV}`;
  const tw = text ? g.measureText(text).width : 0,
    w = tw + (kw ? kw + s * (text ? 0.95 : 0.46) : s * 1.1) + (kw && text ? s * 0.25 : 0),
    x0 = x - w / 2,
    y0 = y - h / 2;
  if (a > 0.01) {
    g.globalAlpha *= Math.min(1, a);
    rr(g, x0, y0, w, h, s * 0.62);
    g.fillStyle = 'rgba(8,16,17,.82)';
    g.fill();
    if (kw) keycap(g, x0 + s * 0.23, y - kh / 2, kh, act);
    g.fillStyle = CREAM;
    g.font = `600 ${s}px ${OV}`;
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.fillText(text, x0 + (kw ? kw + s * 0.6 : s * 0.55), y + s * 0.06);
  }
  g.restore();
  return [x0, y0, w, h];
}

// ---------- rope
export interface RopeLook {
  c?: string;
  /** how far apart the strands are, in widths */
  lay?: number;
  /** slides the strands along, so that you see it run */
  run?: number;
  shadow?: boolean;
  wet?: number;
  /** wire instead of rope */
  wire?: boolean;
  /** ends cut off flat, for a rope drawn in pieces */
  flat?: boolean;
}
/** a laid rope along points: outline, body, strands, light on top */
export function ropeAlong(g: G, p: P2[], w: number, o: RopeLook = {}) {
  if (p.length < 2) return;
  const c = o.c || '#b99a63',
    path = () => line(g, ...p);
  g.save();
  g.lineJoin = 'round';
  g.lineCap = o.flat ? 'butt' : 'round';
  if (o.shadow) {
    g.save();
    g.translate(w * 0.22, w * 0.5);
    g.strokeStyle = 'rgba(0,0,0,.28)';
    g.lineWidth = w * 1.1;
    path();
    g.stroke();
    g.restore();
  }
  g.strokeStyle = tone(c, -0.78);
  g.lineWidth = w + Math.max(2, w * 0.17);
  path();
  g.stroke();
  g.strokeStyle = tone(c, -0.12);
  g.lineWidth = w;
  path();
  g.stroke();
  /* strands */
  const lay = w * (o.lay ?? 0.62),
    dark = new Path2D(),
    lite = new Path2D();
  let s = 0,
    nx = (((o.run ?? 0) % lay) + lay) % lay;
  for (let i = 0; i < p.length - 1; i++) {
    const dx = p[i + 1][0] - p[i][0],
      dy = p[i + 1][1] - p[i][1],
      L = Math.hypot(dx, dy);
    if (L < 1e-4) continue;
    const ux = dx / L,
      uy = dy / L;
    while (nx <= s + L) {
      const k = nx - s,
        x = p[i][0] + ux * k,
        y = p[i][1] + uy * k,
        a = w * 0.5,
        b = lay * 0.62;
      dark.moveTo(x - uy * -a - ux * b, y - ux * a - uy * b);
      dark.quadraticCurveTo(x, y, x + uy * -a + ux * b, y + ux * a + uy * b);
      const q = lay * 0.36,
        e = w * 0.3;
      lite.moveTo(x + ux * q + uy * e - ux * b * 0.5, y + uy * q - ux * e - uy * b * 0.5);
      lite.lineTo(x + ux * q + uy * e * 0.1 + ux * b * 0.25, y + uy * q - ux * e * 0.1 + uy * b * 0.25);
      nx += lay;
    }
    s += L;
  }
  g.lineCap = 'butt';
  g.strokeStyle = tone(c, o.wire ? -0.62 : -0.56);
  g.lineWidth = Math.max(1, w * 0.11);
  g.stroke(dark);
  g.lineCap = 'round';
  g.strokeStyle = tone(c, 0.46);
  g.globalAlpha = 0.6 + 0.3 * (o.wet ?? 0);
  g.lineWidth = Math.max(1, w * 0.13);
  g.stroke(lite);
  g.restore();
}
/** a point of a rope that lies over and under itself: `z` says how high the piece after it lies */
export type P3 = [number, number, number];
/** a smooth line through points that are not evenly spaced (it never loops where it should not) */
export function curve(p: P3[], every = 7): P3[] {
  const o: P3[] = [],
    n = p.length;
  if (n < 2) return p;
  const d = (a: P3, b: P3) => Math.max(1e-3, Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1])));
  for (let i = 0; i < n - 1; i++) {
    const p1 = p[i],
      p2 = p[i + 1],
      p0 = p[i - 1] || ([2 * p1[0] - p2[0], 2 * p1[1] - p2[1], 0] as P3),
      p3 = p[i + 2] || ([2 * p2[0] - p1[0], 2 * p2[1] - p1[1], 0] as P3),
      t1 = d(p0, p1),
      t2 = t1 + d(p1, p2),
      t3 = t2 + d(p2, p3),
      m = Math.max(1, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / every));
    for (let q = 0; q < m; q++) {
      const t = lerp(t1, t2, q / m),
        f = (k: 0 | 1) => {
          const a1 = (p0[k] * (t1 - t) + p1[k] * t) / t1,
            a2 = (p1[k] * (t2 - t) + p2[k] * (t - t1)) / (t2 - t1),
            a3 = (p2[k] * (t3 - t) + p3[k] * (t - t2)) / (t3 - t2),
            b1 = (a1 * (t2 - t) + a2 * t) / t2,
            b2 = (a2 * (t3 - t) + a3 * (t - t1)) / (t3 - t1);
          return (b1 * (t2 - t) + b2 * (t - t1)) / (t2 - t1);
        };
      o.push([f(0), f(1), p1[2]]);
    }
  }
  o.push([p[n - 1][0], p[n - 1][1], p[n - 2][2]]);
  return o;
}
/** a rope that goes over and under itself. `between` draws other things (a ring, a post) at their own height */
export function ropeOver(g: G, p: P3[], w: number, o: RopeLook = {}, between: [number, () => void][] = []) {
  const parts: [number, () => void][] = [...between];
  let s = 0;
  for (let i = 0; i < p.length - 1;) {
    let j = i,
      l = 0;
    while (j < p.length - 1 && p[j][2] === p[i][2]) {
      l += Math.hypot(p[j + 1][0] - p[j][0], p[j + 1][1] - p[j][1]);
      j++;
    }
    const a = Math.max(0, i - 1),
      b = Math.min(p.length - 1, j + 1),
      back = i ? Math.hypot(p[i][0] - p[a][0], p[i][1] - p[a][1]) : 0,
      pts = p.slice(a, b + 1).map((q) => [q[0], q[1]] as P2),
      s0 = s - back,
      cut = i > 0 || j < p.length - 1;
    parts.push([p[i][2], () => ropeAlong(g, pts, w, { ...o, flat: cut, run: (o.run ?? 0) - s0 })]);
    s += l;
    i = j;
  }
  parts.sort((a, b) => a[0] - b[0]).forEach((q) => q[1]());
}
/** a hanging rope: points that pull at each other, with weight. Pin the ends, change `len`, kick it */
export class Cord {
  x: Float32Array;
  y: Float32Array;
  private px: Float32Array;
  private py: Float32Array;
  pins = new Map<number, P2>();
  grav = 2100;
  air = 0.992;
  floor = Infinity;
  tight = 18;
  /** how much it wants to be straight, 0..1 */
  stiff = 0;
  private acc = 0;
  constructor(
    public n: number,
    a: P2,
    b: P2,
    public len: number,
  ) {
    this.x = new Float32Array(n);
    this.y = new Float32Array(n);
    this.px = new Float32Array(n);
    this.py = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      this.x[i] = this.px[i] = lerp(a[0], b[0], i / (n - 1));
      this.y[i] = this.py[i] = lerp(a[1], b[1], i / (n - 1));
    }
    this.pins.set(0, a);
    this.pins.set(n - 1, b);
  }
  kick(i: number, vx: number, vy: number) {
    this.px[i] -= vx / 120;
    this.py[i] -= vy / 120;
  }
  step(dt: number) {
    this.acc = Math.min(0.05, this.acc + dt);
    const h = 1 / 120;
    while (this.acc >= h) {
      this.acc -= h;
      this.sub(h);
    }
  }
  private sub(h: number) {
    const { x, y, px, py, n } = this,
      g = this.grav * h * h,
      L = this.len / (n - 1);
    for (let i = 0; i < n; i++) {
      const vx = (x[i] - px[i]) * this.air,
        vy = (y[i] - py[i]) * this.air;
      px[i] = x[i];
      py[i] = y[i];
      x[i] += vx;
      y[i] += vy + g;
    }
    for (let k = 0; k < this.tight; k++) {
      this.pins.forEach((p, i) => {
        x[i] = p[0];
        y[i] = p[1];
      });
      for (let i = 0; i < n - 1; i++) {
        const dx = x[i + 1] - x[i],
          dy = y[i + 1] - y[i],
          d = Math.hypot(dx, dy) || 1e-3,
          e = ((d - L) / d) * 0.5;
        x[i] += dx * e;
        y[i] += dy * e;
        x[i + 1] -= dx * e;
        y[i + 1] -= dy * e;
      }
      if (this.stiff)
        for (let i = 1; i < n - 1; i++) {
          x[i] = lerp(x[i], (x[i - 1] + x[i + 1]) / 2, this.stiff);
          y[i] = lerp(y[i], (y[i - 1] + y[i + 1]) / 2, this.stiff);
        }
      if (this.floor < Infinity)
        for (let i = 0; i < n; i++)
          if (y[i] > this.floor) {
            y[i] = this.floor;
            px[i] = lerp(px[i], x[i], 0.3);
          }
    }
    this.pins.forEach((p, i) => {
      x[i] = p[0];
      y[i] = p[1];
    });
  }
  /** the points, with a sideways shiver of `a` units if you like */
  pts(a = 0, t = 0): P2[] {
    const o: P2[] = [],
      n = this.n;
    for (let i = 0; i < n; i++) o.push([this.x[i], this.y[i] + (a ? a * Math.sin((i / (n - 1)) * PI * 3) * Math.sin(t * 131 + i) : 0)]);
    return o;
  }
  /** where it is at k (0..1), and which way it goes there */
  at(k: number): [number, number, number] {
    const f = clamp(k) * (this.n - 1),
      i = Math.min(this.n - 2, Math.floor(f)),
      q = f - i;
    return [lerp(this.x[i], this.x[i + 1], q), lerp(this.y[i], this.y[i + 1], q), Math.atan2(this.y[i + 1] - this.y[i], this.x[i + 1] - this.x[i])];
  }
}

// ---------- hands
export interface HandLook {
  /** skin or glove */
  c: string;
  glove?: boolean;
  mitten?: boolean;
  /** knitted band at the wrist */
  cuff?: string;
  sleeve?: string;
  /** a second colour in the sleeve: checks, or a stripe */
  check?: string;
  /** 1 = a grown man */
  size?: number;
  nails?: string;
}
/** the hands of the people in this story, in the sleeves they wear (src/actors/cast.ts) */
export const HANDS: Record<string, HandLook> = {
  ray: { c: '#b98a4c', glove: true, cuff: '#6b211c', sleeve: '#a8322a', check: '#1c1817', size: 1 },
  ada: { c: '#dcaa8a', cuff: '#8c7350', sleeve: '#5a4a34', size: 0.88 },
  gil: { c: '#d9a784', cuff: '#a39468', sleeve: '#b9aa86', size: 0.96 },
  june: { c: '#e8b796', cuff: '#c8553d', sleeve: '#2f4a4f', check: '#e9dfc8', size: 0.76 },
  toby: { c: '#c8402c', mitten: true, cuff: '#d9a032', sleeve: '#e9e3d2', size: 0.7 },
  dez: { c: '#7a4a2e', cuff: '#6d602c', sleeve: '#8a7a3a', size: 0.78 },
  vic: { c: '#d99f7c', cuff: '#3b5577', sleeve: '#4e6d93', size: 0.88 },
  wren: { c: '#e6c2ad', cuff: '#1b2838', sleeve: '#27384f', size: 0.7 },
  vale: { c: '#dcb399', cuff: '#d9d8cc', sleeve: '#6b6047', size: 0.92 },
  marcus: { c: '#6b4028', cuff: '#46545f', sleeve: '#5a6a78', size: 1 },
  fern: { c: '#dba98c', cuff: '#f0ece0', sleeve: '#8fb0a8', size: 0.86 },
};
const finger = (g: G, x0: number, y0: number, x1: number, y1: number, w: number, c: string, lw: number) => {
  g.lineCap = 'round';
  g.strokeStyle = tone(c, -0.76);
  g.lineWidth = w + lw * 2;
  line(g, [x0, y0], [x1, y1]);
  g.stroke();
  g.strokeStyle = c;
  g.lineWidth = w;
  line(g, [x0, y0], [x1, y1]);
  g.stroke();
  g.strokeStyle = tone(c, 0.24);
  g.globalAlpha *= 0.55;
  g.lineWidth = w * 0.3;
  const dx = x1 - x0,
    dy = y1 - y0,
    l = Math.hypot(dx, dy) || 1,
    ox = (dy / l) * w * 0.2,
    oy = (-dx / l) * w * 0.2;
  line(g, [x0 + ox, y0 + oy], [x1 + ox, y1 + oy]);
  g.stroke();
  g.globalAlpha /= 0.55;
};
/**
 * A hand closed round a rope or a handle that runs through (x, y) at angle `a`. We look at the back of it, the arm comes from `from`.
 * `open` 0..1 spreads the fingers: he is letting go.
 */
export function grip(g: G, x: number, y: number, a: number, h: HandLook, from: P2, o: { open?: number; left?: boolean } = {}) {
  const k = (h.size ?? 1) * 1,
    op = clamp(o.open ?? 0),
    c = h.c,
    lw = 2.6 / k,
    S = o.left ? -1 : 1;
  /* which side of the bar the arm is on */
  const side = Math.sin(Math.atan2(from[1] - y, from[0] - x) - a) >= 0 ? 1 : -1,
    b = side > 0 ? a : a + PI;
  g.save();
  g.lineJoin = 'round';
  /* the arm */
  const wr: P2 = [x + Math.cos(b + PI / 2) * 74 * k, y + Math.sin(b + PI / 2) * 74 * k],
    dir = Math.atan2(from[1] - wr[1], from[0] - wr[0]),
    len = Math.hypot(from[0] - wr[0], from[1] - wr[1]) + 30;
  g.save();
  g.translate(wr[0], wr[1]);
  g.rotate(dir);
  const s0 = 31 * k,
    s1 = 46 * k,
    sl = h.sleeve || '#4a4034';
  g.beginPath();
  g.moveTo(4 * k, -s0);
  g.bezierCurveTo(len * 0.3, -s0 - 7 * k, len * 0.6, -s1, len, -s1);
  g.lineTo(len, s1);
  g.bezierCurveTo(len * 0.6, s1, len * 0.3, s0 + 7 * k, 4 * k, s0);
  g.closePath();
  g.fillStyle = grad(g, 0, -s1, 0, s1, [0, tone(sl, 0.2)], [0.45, sl], [1, tone(sl, -0.42)]);
  g.fill();
  g.save();
  g.clip();
  if (h.check) {
    g.strokeStyle = alpha(h.check, 0.6);
    g.lineWidth = 9 * k;
    for (let q = 16 * k; q < len; q += 30 * k) {
      line(g, [q, -s1], [q, s1]);
      g.stroke();
    }
    for (const q of [-26, 2, 30]) {
      line(g, [0, q * k], [len, q * k]);
      g.stroke();
    }
  }
  g.strokeStyle = 'rgba(0,0,0,.26)';
  g.lineWidth = 3 * k;
  for (const [q, d] of [
    [22, 9],
    [44, -8],
    [78, 12],
    [118, -9],
  ]) {
    g.beginPath();
    g.moveTo(q * k, -s1 * 0.8);
    g.quadraticCurveTo((q + d) * k, 0, (q - 6) * k, s1 * 0.75);
    g.stroke();
  }
  g.restore();
  g.strokeStyle = tone(sl, -0.75);
  g.lineWidth = lw * k;
  g.stroke();
  if (h.cuff) {
    rr(g, -4 * k, -s0 - 2 * k, 23 * k, s0 * 2 + 4 * k, 7 * k);
    g.fillStyle = grad(g, 0, -s0, 0, s0, [0, tone(h.cuff, 0.2)], [1, tone(h.cuff, -0.4)]);
    g.fill();
    g.strokeStyle = tone(h.cuff, -0.72);
    g.stroke();
    g.lineWidth = 1.4;
    g.globalAlpha = 0.5;
    for (let q = -s0 + 7 * k; q < s0; q += 7.5 * k) {
      line(g, [0, q], [16 * k, q]);
      g.stroke();
    }
    g.globalAlpha = 1;
  }
  g.restore();
  /* the hand */
  g.translate(x, y);
  g.rotate(b);
  g.scale(k * S, k);
  if (h.mitten) {
    const up = -26 - op * 26;
    g.beginPath();
    g.moveTo(-33, 72);
    g.bezierCurveTo(-46, 40, -46, 8, -40, up + 12);
    g.bezierCurveTo(-36, up - 10, 32, up - 14, 40, up + 12);
    g.bezierCurveTo(46, 12, 42, 44, 33, 72);
    g.closePath();
    g.fillStyle = grad(g, 0, up, 0, 72, [0, tone(c, 0.18)], [0.5, c], [1, tone(c, -0.3)]);
    g.fill();
    g.strokeStyle = tone(c, -0.74);
    g.lineWidth = lw * 1.1;
    g.stroke();
    g.save();
    g.clip();
    g.strokeStyle = 'rgba(0,0,0,.16)';
    g.lineWidth = 2;
    for (let q = up - 8; q < 72; q += 8)
      for (let r = -44; r < 44; r += 11) {
        line(g, [r, q], [r + 5, q + 5], [r + 11, q]);
        g.stroke();
      }
    g.restore();
    finger(g, -34, 40, -50 - op * 10, 6 - op * 16, 22, c, lw);
  } else {
    const w = 19.5;
    /* back of the hand */
    g.beginPath();
    g.moveTo(-31, 74);
    g.bezierCurveTo(-42, 52, -44, 30, -40, 10);
    g.lineTo(40, 10);
    g.bezierCurveTo(44, 34, 38, 56, 31, 74);
    g.closePath();
    g.fillStyle = grad(g, -40, 0, 40, 74, [0, tone(c, 0.16)], [0.5, c], [1, tone(c, -0.32)]);
    g.fill();
    g.strokeStyle = tone(c, -0.76);
    g.lineWidth = lw;
    g.stroke();
    /* four fingers over the top */
    const reach = [18, 24, 23, 16];
    for (let i = 0; i < 4; i++) {
      const fx = (i - 1.5) * w * 1.03,
        sp = (i - 1.5) * op * 9;
      finger(g, fx, 13, fx + sp, -reach[i] * (1 + op * 1.15) + 4, w - 2.5, c, lw);
      if (!h.glove) {
        g.strokeStyle = 'rgba(60,20,8,.42)';
        g.lineWidth = 1.5;
        g.beginPath();
        g.arc(fx, 9, 5.4, PI * 1.12, PI * 1.88);
        g.stroke();
      } else {
        g.strokeStyle = tone(c, -0.5);
        g.lineWidth = 1.5;
        g.setLineDash([3, 3]);
        line(g, [fx + 6, 16], [fx + 6 + sp * 0.8, -reach[i] + 10]);
        g.stroke();
        g.setLineDash([]);
      }
    }
    /* and the thumb along it */
    finger(g, -30, 48, -47 - op * 12, 10 - op * 20, w, c, lw);
    if (h.glove) {
      g.strokeStyle = tone(c, -0.5);
      g.lineWidth = 1.8;
      for (const q of [-12, 0, 12]) {
        g.beginPath();
        g.moveTo(q, 24);
        g.quadraticCurveTo(q * 1.15, 40, q * 0.8, 58);
        g.stroke();
      }
    } else {
      g.strokeStyle = 'rgba(60,20,8,.18)';
      g.lineWidth = 2;
      for (const q of [-19, 0, 19]) {
        line(g, [q, 22], [q * 0.7, 50]);
        g.stroke();
      }
    }
  }
  g.restore();
}
/** the side of a fist coming down on something. `k` 0 = in the air, 1 = there; `a` the way the arm goes */
export function fist(g: G, x: number, y: number, a: number, h: HandLook, k = 1, size = 1) {
  const s = size * (h.size ?? 1) * (1 + 0.14 * (1 - k)),
    c = h.c,
    sl = h.sleeve || '#8a7a3a';
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.scale(s, s);
  g.lineJoin = 'round';
  if (k > 0.4) {
    g.strokeStyle = `rgba(255,246,220,${(k - 0.4) * 1.2})`;
    g.lineWidth = 4;
    g.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const b = PI * 0.75 + (i / 6) * PI * 1.1;
      line(g, [Math.cos(b) * 58, Math.sin(b) * 58], [Math.cos(b) * (72 + 14 * (i % 2)), Math.sin(b) * (72 + 14 * (i % 2))]);
      g.stroke();
    }
  }
  line(g, [54, -31], [330, -48], [330, 48], [54, 33]);
  g.closePath();
  g.fillStyle = grad(g, 0, -40, 0, 40, [0, tone(sl, 0.16)], [1, tone(sl, -0.45)]);
  g.fill();
  g.strokeStyle = tone(sl, -0.75);
  g.lineWidth = 3;
  g.stroke();
  rr(g, 46, -34, 22, 70, 7);
  g.fillStyle = h.cuff || '#6d602c';
  g.fill();
  g.stroke();
  /* seen from the side of the little finger */
  through(
    g,
    [
      [52, -29],
      [22, -38],
      [-14, -36],
      [-36, -24],
      [-41, 2],
      [-33, 26],
      [-6, 35],
      [30, 34],
      [52, 30],
    ],
    true,
  );
  g.fillStyle = grad(g, -30, -40, 20, 40, [0, tone(c, 0.2)], [0.5, c], [1, tone(c, -0.35)]);
  g.fill();
  g.strokeStyle = tone(c, -0.76);
  g.lineWidth = 2.8;
  g.stroke();
  g.beginPath();
  g.moveTo(-34, -6);
  g.quadraticCurveTo(-8, -16, 8, -2);
  g.quadraticCurveTo(14, 10, 2, 16);
  g.stroke();
  g.beginPath();
  g.moveTo(-12, -36);
  g.quadraticCurveTo(-6, -26, 4, -22);
  g.stroke();
  g.restore();
}
/** a small brown moth. `f` 0..1 how open the wings are; `a` which way it faces */
export function moth(g: G, x: number, y: number, s: number, f: number, a = 0, c = '#cbb48c') {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.scale(s, s);
  for (const q of [-1, 1]) {
    g.save();
    g.scale(q * (0.25 + 0.75 * f), 1);
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(0.6, -3);
    g.bezierCurveTo(7, -10, 13, -8, 12, -2);
    g.bezierCurveTo(11, 3, 5, 4, 0.6, 2);
    g.closePath();
    g.fill();
    g.fillStyle = tone(c, -0.2);
    g.beginPath();
    g.moveTo(0.6, 0);
    g.bezierCurveTo(6, 1, 9, 5, 7, 8);
    g.bezierCurveTo(4, 10, 1, 7, 0.6, 4);
    g.closePath();
    g.fill();
    g.fillStyle = 'rgba(70,44,18,.6)';
    g.beginPath();
    g.arc(7.4, -4, 1.6, 0, TAU);
    g.fill();
    g.restore();
  }
  g.fillStyle = tone(c, -0.45);
  g.beginPath();
  g.ellipse(0, 1, 1.6, 6, 0, 0, TAU);
  g.fill();
  g.restore();
}
/** water: little drops that fall and are gone */
export class Drops {
  l: { x: number; y: number; vx: number; vy: number; t: number; r: number }[] = [];
  add(x: number, y: number, vx = 0, vy = 0, r = 2.4) {
    if (this.l.length < 90) this.l.push({ x, y, vx, vy, t: 0, r });
  }
  step(dt: number, floor = Infinity) {
    for (const d of this.l) {
      d.vy += 1500 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.t += dt;
      if (d.y > floor) d.t = 9;
    }
    this.l = this.l.filter((d) => d.t < 1.4);
  }
  draw(g: G, c = 'rgba(214,236,232,.8)') {
    g.strokeStyle = c;
    g.lineCap = 'round';
    for (const d of this.l) {
      g.lineWidth = d.r;
      line(g, [d.x, d.y], [d.x - d.vx * 0.012, d.y - d.vy * 0.012]);
      g.stroke();
    }
  }
}
/** a value on a spring: overshoots, rings, settles */
export class Spring {
  v = 0;
  constructor(
    public x: number,
    public k = 120,
    public d = 9,
  ) {}
  to(t: number, dt: number) {
    for (let i = 0, n = Math.max(1, Math.ceil(dt / 0.008)); i < n; i++) {
      const h = dt / n;
      this.v += ((t - this.x) * this.k - this.v * this.d) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
}
/** a finger with a bend in it */
const bent = (g: G, p: P2[], w: number, c: string) => {
  g.lineCap = g.lineJoin = 'round';
  g.strokeStyle = tone(c, -0.76);
  g.lineWidth = w + 5;
  through(g, p);
  g.stroke();
  g.strokeStyle = c;
  g.lineWidth = w;
  through(g, p);
  g.stroke();
  g.strokeStyle = tone(c, 0.26);
  g.globalAlpha = 0.5;
  g.lineWidth = w * 0.26;
  through(
    g,
    p.map((q) => [q[0] - w * 0.16, q[1] - w * 0.2] as P2),
  );
  g.stroke();
  g.globalAlpha = 1;
};
const nail = (g: G, q: P2, b: number, c: string, k: number) => {
  g.save();
  g.translate(q[0], q[1]);
  g.rotate(b + PI);
  g.fillStyle = tone(c, 0.38);
  g.strokeStyle = 'rgba(80,36,20,.5)';
  g.lineWidth = 1.5;
  g.beginPath();
  g.ellipse(2 * k, 0, 8 * k, 9.5 * k, 0, 0, TAU);
  g.fill();
  g.stroke();
  g.restore();
};
/** a sleeve from the wrist to wherever the arm comes from, `d` is its direction */
function sleeveTo(g: G, wr: P2, d: number, from: P2, h: HandLook) {
  const k = h.size ?? 1,
    n = Math.hypot(from[0] - wr[0], from[1] - wr[1]) + 60;
  g.save();
  g.translate(wr[0], wr[1]);
  g.rotate(d);
  const sl = h.sleeve || '#4a4034',
    s0 = 44 * k;
  line(g, [0, -s0], [n, -s0 * 1.4], [n, s0 * 1.4], [0, s0]);
  g.closePath();
  g.fillStyle = grad(g, 0, -s0, 0, s0, [0, tone(sl, 0.14)], [0.5, sl], [1, tone(sl, -0.45)]);
  g.fill();
  if (h.check) {
    g.save();
    g.clip();
    g.globalAlpha = 0.62;
    g.fillStyle = h.check;
    for (let q = 6; q < n; q += 46 * k) g.fillRect(q, -s0 * 1.5, 23 * k, s0 * 3);
    for (const q of [-46, 0, 46]) g.fillRect(0, q * k - 10 * k, n, 21 * k);
    g.restore();
  }
  g.strokeStyle = tone(sl, -0.78);
  g.lineWidth = 3;
  g.stroke();
  g.restore();
}
/**
 * thumb and finger closed on something of radius `r` at (x, y), turned by `a`; the arm comes from `from`. Something flat is held from both sides:
 * draw the hand 'under' it, then the thing, then the finger 'over' it
 */
export function pinch(g: G, x: number, y: number, a: number, r: number, h: HandLook, from: P2, part: 'both' | 'under' | 'over' = 'both') {
  const c = h.c,
    k = h.size ?? 1,
    d = Math.atan2(from[1] - y, from[0] - x),
    pt = (b: number, l: number): P2 => [x + Math.cos(b) * l, y + Math.sin(b) * l],
    palm = pt(d, 168 * k);
  const f = pt(d - 1.28 + a * 0.8, r + 10 * k),
    th = pt(d + 1.5 + a * 0.8, r + 10 * k),
    over = () => {
      bent(g, [pt(d - 0.24, 150 * k), pt(d - 0.62, 104 * k), pt(d - 0.98 + a * 0.3, 70 * k), f], 28 * k, c);
      nail(g, f, d - 1.28 + a * 0.8, c, k);
    };
  if (part === 'over') return over();
  sleeveTo(g, pt(d, 226 * k), d, from, h);
  /* the three fingers that are not needed */
  for (const [o, l, w] of [
    [0.5, 78, 25],
    [0.36, 86, 27],
    [0.2, 92, 28],
  ])
    bent(g, [pt(d + o * 0.62, 176 * k), pt(d + o + 0.1, 122 * k), pt(d + o * 1.5, l * k)], w * k, c);
  /* back of the hand */
  through(
    g,
    [
      pt(d - 0.34, 118 * k),
      pt(d + 0.02, 106 * k),
      pt(d + 0.36, 122 * k),
      pt(d + 0.27, 190 * k),
      pt(d + 0.19, 236 * k),
      pt(d - 0.19, 236 * k),
      pt(d - 0.29, 186 * k),
    ],
    true,
  );
  g.fillStyle = grad(g, palm[0] - 60, palm[1] - 60, palm[0] + 60, palm[1] + 60, [0, tone(c, 0.14)], [0.5, c], [1, tone(c, -0.3)]);
  g.fill();
  g.strokeStyle = tone(c, -0.76);
  g.lineWidth = 2.6;
  g.stroke();
  /* finger over the top, thumb from below */
  if (part === 'both') over();
  bent(g, [pt(d + 0.24, 170 * k), pt(d + 0.62, 108 * k), pt(d + 1.02 + a * 0.3, 74 * k), th], 31 * k, c);
  nail(g, th, d + 1.5 + a * 0.8, c, k);
}
/** one finger, pointing at (x, y) or pressing it (`k` 0..1); the arm comes from `from` */
export function poke(g: G, x: number, y: number, h: HandLook, from: P2, k = 0) {
  const c = h.c,
    s = h.size ?? 1,
    d = Math.atan2(from[1] - y, from[0] - x),
    pt = (b: number, l: number): P2 => [x + Math.cos(b) * l, y + Math.sin(b) * l],
    m = pt(d, 150 * s);
  sleeveTo(g, pt(d + 0.03, 204 * s), d, from, h);
  /* thumb, held back */
  bent(g, [pt(d - 0.3, 186 * s), pt(d - 0.44, 142 * s), pt(d - 0.4, 108 * s)], 29 * s, c);
  through(
    g,
    [
      pt(d - 0.24, 116 * s),
      pt(d + 0.02, 100 * s),
      pt(d + 0.36, 106 * s),
      pt(d + 0.44, 140 * s),
      pt(d + 0.24, 212 * s),
      pt(d - 0.18, 212 * s),
      pt(d - 0.27, 160 * s),
    ],
    true,
  );
  g.fillStyle = grad(g, m[0] - 60, m[1] - 60, m[0] + 60, m[1] + 60, [0, tone(c, 0.14)], [0.5, c], [1, tone(c, -0.3)]);
  g.fill();
  g.strokeStyle = tone(c, -0.76);
  g.lineWidth = 2.6;
  g.stroke();
  /* three fingers folded in */
  for (const [b, l, w] of [
    [0.62, 128, 25],
    [0.46, 112, 27],
    [0.27, 103, 28],
  ])
    bent(g, [pt(d + b * 0.86, (l + 30) * s), pt(d + b, l * s), pt(d + b * 1.24, (l + 12) * s)], w * s, c);
  /* and the one that does the work */
  const tip = pt(d + 0.02, 9 * s);
  bent(g, [pt(d - 0.02, 138 * s), pt(d - 0.1 - k * 0.05, 78 * s), pt(d - 0.08, 42 * s), tip], 28 * s, c);
  nail(g, pt(d + 0.02, 11 * s), d, c, s);
}
/** words broken into lines; gives back where the last one stands. `dry`: only find out how high it gets */
export function wrap(g: G, s: string, x: number, y: number, w: number, lh: number, dry = false) {
  let l = '';
  for (const q of s.split(' ')) {
    if (l && g.measureText(l + ' ' + q).width > w) {
      if (!dry) g.fillText(l, x, y);
      y += lh;
      l = q;
    } else l = l ? l + ' ' + q : q;
  }
  if (!dry) g.fillText(l, x, y);
  return y;
}
