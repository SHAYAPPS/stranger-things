// JUNE. The box of courtesy slides from the old Lyric: choose one, breathe on it, wipe it with a sleeve, turn it over twice (it goes in upside down and
// backwards), push it into the light, and see what they do. There is one clean glass in the box too, and a grease pencil.
import { E, settings } from '../../core/engine';
import type { Loop } from '../../core/audio';
import { smooth } from '../../core/util';
import {
  Bench,
  arrow,
  bake,
  box,
  brushed,
  clamp,
  damp,
  fibres,
  glow,
  hatch,
  ink,
  lamplit,
  lerp,
  noise2,
  poolOf,
  ring,
  rng,
  screw,
  shadow,
  sheet,
  snd,
  tape,
  thing,
  trace,
  wood,
  words,
  CP,
  INK,
  OV,
  PI,
  RED,
  TAU,
  type G,
  type Pts,
} from './bench';
import { INNER, SLIDES, dirtArt, slideArt, slidePicture, type Does, type Slide } from './courtesy';
import { House } from './house';
import { porthole, type Arc } from './arclamp';
import { strokes, type Stroke } from './strokes';
export interface SlidesOpts {
  /** the slide that has to be shown (any one of them). Others may be shown first: the audience obeys, and the box is open again. Without it, one slide is enough */
  need?: string | string[];
  /** which slides are in the box, by id. All twenty if left out */
  only?: string[];
  /** what June writes on the clean glass, '/' for a new line; '' lets the player draw; `false` leaves the glass out of the box */
  blank?: string | false;
  /** the slide that stands up first */
  start?: string;
  /** slides that are clean already. The game adds to it, so keep it for the next time */
  clean?: Set<string>;
  /** who is watching: 'full' the Lyric in 1951, 'seats' the empty Vista, whose seats obey */
  house?: 'full' | 'seats';
  /** a boy in the second row, who waves when he reads something written by hand */
  boy?: boolean;
  /** a lamp that burns down meanwhile, and has to be looked after */
  arc?: Arc;
  /** what somebody drew on a slide with a finger, long ago: words, or nothing for a game of tic-tac-toe. It shows when you breathe on it */
  ghost?: string | false;
  /** how long an audience is watched, in seconds. 5.4 if you do not say */
  look?: number;
  onPick?: (id: string) => void;
  onGhost?: () => void;
  /** her hand crosses the light: on the screen it is as big as a house */
  onHand?: () => void;
  /** it is on the screen. `right`: the right way round. The canvas is 512 by 384, for the screen of the scene. A promise is waited for */
  onShow?: (id: string, right: boolean, picture: HTMLCanvasElement) => void | Promise<unknown>;
  onDoes?: (what: Does) => void;
}
export interface SlidesOut {
  /** the last slide, or 'blank' */
  id: string;
  /** what was written on the clean glass */
  text: string;
  /** 0..1, how clean it was */
  clean: number;
  /** it was shown the wrong way round at least once: on its head, or as in a mirror */
  upside: boolean;
  mirrored: boolean;
  /** how often the carrier was pushed */
  tries: number;
  /** all slides that were shown, in order */
  shown: string[];
  secs: number;
}
const N = 40,
  M = 30,
  TEAL = '#2f4a4f',
  SKIN = '#d9a07c',
  BRICK = '#c8553d';
/** the state of one piece of glass: how dirty, how foggy, and what a finger wrote on it */
class Glass {
  cd = new Float32Array(N * M).fill(1);
  cf = new Float32Array(N * M);
  dirt: HTMLCanvasElement;
  fog: HTMLCanvasElement;
  private d: G;
  private f: G;
  private ev = 0;
  k = 0;
  mark = 0;
  seen = false;
  constructor(
    seed: number,
    dirty: boolean,
    public ghost: Pts[] | null,
  ) {
    this.dirt = bake(400, 300, 1.6, (g) => dirty && dirtArt(g, seed));
    this.d = this.dirt.getContext('2d')!;
    this.fog = bake(400, 300, 0.8, () => {});
    this.f = this.fog.getContext('2d')!;
    if (!dirty) this.cd.fill(0);
    this.mark = ghost ? 1 : 0;
    this.count();
  }
  private each(x: number, y: number, r: number, f: (i: number, k: number) => void) {
    for (let j = Math.max(0, Math.floor((y - r) / 10)); j <= Math.min(M - 1, (y + r) / 10); j++)
      for (let i = Math.max(0, Math.floor((x - r) / 10)); i <= Math.min(N - 1, (x + r) / 10); i++) {
        const d = Math.hypot(i * 10 + 5 - x, j * 10 + 5 - y) / r;
        if (d < 1) f(j * N + i, 1 - d * d);
      }
  }
  /** `r` grows while the breath lasts */
  breathe(x: number, y: number, r: number, dt: number) {
    const a = 1 - Math.exp(-dt * 3.4);
    this.each(x, y, r, (i, k) => (this.cf[i] = Math.min(1, this.cf[i] + a * k * 1.25)));
    const g = this.f,
      c = g.createRadialGradient(x, y, 0, x, y, r);
    c.addColorStop(0, `rgba(222,234,234,${a})`);
    c.addColorStop(0.62, `rgba(222,234,234,${a * 0.72})`);
    c.addColorStop(1, 'rgba(222,234,234,0)');
    g.fillStyle = c;
    g.fillRect(x - r, y - r, r * 2, r * 2);
    /* where a finger has been, it does not settle */
    if (this.ghost && this.mark > 0.1) {
      g.save();
      g.globalCompositeOperation = 'destination-out';
      g.beginPath();
      g.arc(x, y, r * 0.96, 0, TAU);
      g.clip();
      g.globalAlpha = clamp(a * 2.4) * this.mark;
      g.lineCap = g.lineJoin = 'round';
      g.lineWidth = 11;
      for (const p of this.ghost) {
        trace(g, p, false);
        g.stroke();
      }
      g.restore();
      if (r > 95) this.seen = true;
    }
  }
  /** a sleeve goes from one place to another. Gives back how wet it was, 0..1 */
  wipe(x0: number, y0: number, x1: number, y1: number) {
    const L = Math.hypot(x1 - x0, y1 - y0),
      n = Math.max(1, Math.ceil(L / 14)),
      R = 42;
    let wet = 0;
    for (let s = 1; s <= n; s++) {
      const x = lerp(x0, x1, s / n),
        y = lerp(y0, y1, s / n);
      let w = 0,
        c = 0;
      this.each(x, y, R, (i, k) => {
        w += this.cf[i];
        c++;
        this.cd[i] = Math.max(0, this.cd[i] - k * (this.cf[i] > 0.12 ? 0.75 : 0.045));
        this.cf[i] = Math.max(0, this.cf[i] - k * 0.8);
      });
      w = c ? w / c : 0;
      wet = Math.max(wet, w);
      for (const [g, a] of [
        [this.d, w > 0.1 ? 0.62 : 0.05],
        [this.f, 0.75],
      ] as [G, number][]) {
        g.save();
        g.globalCompositeOperation = 'destination-out';
        const q = g.createRadialGradient(x, y, R * 0.35, x, y, R);
        q.addColorStop(0, `rgba(0,0,0,${a})`);
        q.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = q;
        g.fillRect(x - R, y - R, R * 2, R * 2);
        g.restore();
      }
      this.mark = Math.max(0, this.mark - 0.012);
    }
    this.count();
    return wet;
  }
  step(dt: number) {
    this.ev += dt;
    if (this.ev < 0.25) return;
    this.ev = 0;
    for (let i = 0; i < this.cf.length; i++) this.cf[i] *= 0.965;
    const g = this.f;
    g.save();
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = 'rgba(0,0,0,.035)';
    g.fillRect(0, 0, 400, 300);
    g.restore();
  }
  /** what is left does not matter: the corners are always dirty */
  private count() {
    let s = 0,
      n = 0;
    for (let j = 3; j < M - 3; j++)
      for (let i = 3; i < N - 3; i++) {
        s += this.cd[j * N + i];
        n++;
      }
    this.k = 1 - s / n;
  }
  finish() {
    this.cd.fill(0);
    this.k = 1;
  }
}
type St = 'box' | 'clean' | 'write' | 'turn' | 'drop' | 'push' | 'show' | 'wrong' | 'home';
interface Look {
  /** the slide in front of the bulb, on the bench, and in the hand at the projector: x, y, scale */
  held: number[];
  near: number[];
  hand: number[];
  bulb: number[];
  /** the box: left, right, top of the slides, top of the wood */
  box: number[];
  /** the window, and the window when we look through it */
  win: number[];
  big: number[];
  /** the light: x, y, width, height of an opening, distance of the two */
  gate: number[];
  house: number[];
  note: number[];
  port: number[];
  portA: number[];
}
const WIDE: Look = {
    held: [480, 206, 1],
    near: [470, 300, 1.42],
    hand: [160, 226, 0.68],
    bulb: [480, 40],
    box: [52, 908, 412, 540],
    win: [330, 16, 604, 334],
    big: [66, 14, 828, 540],
    gate: [632, 478, 200, 150, 262],
    house: [478, 372, 474, 228],
    note: [800, 392, 138, 96],
    port: [866, 542, 44],
    portA: [836, 150, 64],
  },
  TALL: Look = {
    held: [230, 226, 1.06],
    near: [230, 330, 1.1],
    hand: [136, 420, 0.6],
    bulb: [230, 34],
    box: [14, 446, 512, 650],
    win: [12, 12, 436, 296],
    big: [6, 60, 448, 520],
    gate: [318, 616, 160, 120, 204],
    house: [200, 526, 260, 194],
    note: [310, 336, 134, 96],
    port: [398, 478, 40],
    portA: [58, 442, 40],
  };
const rnd = rng(77);
export class Slides extends Bench<SlidesOut> {
  st: St = 'box';
  at = 0;
  cls = 'dimmed';
  /** the pictures in the box; null is the clean glass */
  readonly list: (Slide | null)[];
  cur = 0;
  /** 0 at the box, 1 at the projector */
  cam = 0;
  flipX = false;
  flipY = false;
  /** 0..1, how far the carrier has been pushed */
  car = 0;
  house: House;
  tries = 0;
  shown: string[] = [];
  private L: Look;
  private art = new Map<string, HTMLCanvasElement>();
  private pic: Record<string, HTMLCanvasElement> = {};
  private glass = new Map<string, Glass>();
  private lift: number[];
  private rise = 0;
  private pose = { x: 0, y: 0, s: 1 };
  private ax = 0;
  private ay = 0;
  private rep = 0;
  private cuff = { x: 0, y: 0, k: 0, still: 0, br: 0, sq: 0 };
  private line: Stroke[] = [];
  private len: number[] = [];
  private total = 0;
  private wrote = 0;
  private free: Pts[] = [];
  private pen = [200, 150];
  private carTo = 0;
  private carV = 0;
  private zoom = 0;
  /** the look goes down from the screen to the people */
  private dip = 0;
  private hand = 0;
  private onScreen: HTMLCanvasElement | null = null;
  private seated = false;
  private wait: { done: boolean } | null = null;
  private bad = { up: false, mir: false };
  private trimT = 0;
  private strike = 0;
  private hum: Loop | null = null;
  private crowd: Loop | null = null;
  private sim = 0;
  private simT = 0;
  private press0: { x: number; y: number; t: number; far: boolean } | null = null;
  private idle = 0;
  constructor(public o: SlidesOpts = {}) {
    super([960, 600], [460, 720]);
    this.L = this.tall ? TALL : WIDE;
    this.list = SLIDES.filter((s) => !o.only || o.only.includes(s.id));
    if (o.blank !== false) this.list.push(null);
    this.lift = this.list.map(() => 0);
    this.cur = Math.max(
      0,
      this.list.findIndex((s) => s?.id === o.start),
    );
    this.house = new House(o.house !== 'seats', !!o.boy);
    const [x, y, s] = this.L.held;
    this.pose = { x, y: y + 60, s };
    this.help0();
  }
  // ---- what to press
  private help0() {
    const breathe = settings.press ? 'Breathe on it' : 'Hold to breathe on it',
      draw = settings.press ? 'Pencil down, pencil up' : 'Hold and draw';
    const arc: [string, string][] = this.o.arc ? [['alt', 'Rods together']] : [],
      arcT: [string, string][] = this.o.arc ? [['Tap the lamp', 'Rods together']] : [],
      arcP: [string, string][] = this.o.arc ? [['alt', 'Rods together']] : [];
    if (this.st === 'box')
      this.keys(
        [['A+D', 'Look through the box'], ['use', 'Take it'], ...arc],
        [['Slide', 'Look through the box'], ['Tap', 'Take it'], ...arcT],
        [['Left stick', 'Look through the box'], ['use', 'Take it'], ...arcP],
        [this.wish()],
      );
    else if (this.st === 'clean')
      this.keys(
        [['use', breathe], ['Mouse', 'Wipe'], ['act', 'Good enough'], ...arc],
        [[settings.press ? 'Tap' : 'Hold still', 'Breathe on it'], ['Rub', 'Wipe'], ...arcT],
        [['use', breathe], ['Left stick', 'Wipe'], ['act', 'Good enough'], ...arcP],
        ['Breathe on it. Then the sleeve, before it dries.'],
      );
    else if (this.st === 'write')
      this.keys(
        this.text === '' ? [['use', draw], ['act', 'Done'], ...arc] : [['Mouse', 'Write'], ...arc],
        this.text === '' ? [['Drag', 'Draw'], ...arcT] : [['Rub', 'Write'], ...arcT],
        this.text === '' ? [settings.press ? ['use', draw] : ['use+Left stick', draw], ['act', 'Done'], ...arcP] : [['Left stick', 'Write'], ...arcP],
        [this.text === '' ? "Hold the pencil down and draw. It's only wax." : 'Rub back and forth. The words come by themselves.'],
      );
    else if (this.st === 'turn')
      this.keys(
        [['A+D', 'Turn over'], ['W+S', 'Upside down'], ['use', 'Drop it in'], ...arc],
        [['Swipe the slide', 'Turn it'], ['Tap the slot', 'Drop it in'], ...arcT],
        [['Left stick', 'Turn it'], ['use', 'Drop it in'], ...arcP],
        ['The lens turns everything around. So it goes in back to front, and on its head.'],
      );
    else if (this.st === 'push')
      this.keys([['use', 'Push'], ...arc], [['Tap or drag', 'Push'], ...arcT], [['use', 'Push'], ...arcP], ['All the way in, until it clicks.']);
    else if (this.st === 'wrong')
      this.keys(
        [['use', 'Pull it back'], ...arc],
        [['Tap', 'Pull it back'], ...arcT],
        [['use', 'Pull it back'], ...arcP],
        ['Out with it, turn it over, and try again.'],
      );
    else this.keys(arc, arcT, arcP);
  }
  /** what she would say in front of the box: which one it has to be, in the words that are on it */
  private wish() {
    const n = this.o.need,
      id = typeof n === 'string' ? n : n?.[0],
      s = this.list.find((q) => q && q.id === id);
    if (id === 'blank') return "There is a clean one in the box. It doesn't say anything yet.";
    return s ? `You want the one that says "${s.a.replace(/\//g, ' ')}".` : 'Any of them will do. Look through them. Some were never funny.';
  }
  show() {
    super.show();
    this.idle = 99;
  }
  private to(st: St) {
    this.st = st;
    this.at = 0;
    this.idle = 0;
    this.press0 = null;
    this.help0();
  }
  /** what goes on the clean glass */
  private get text() {
    return this.o.blank === false ? '' : (this.o.blank ?? 'KEEP/TALKING');
  }
  get slide() {
    return this.list[this.cur];
  }
  get id() {
    return this.slide?.id ?? 'blank';
  }
  private of(i = this.cur) {
    const s = this.list[i],
      id = s?.id ?? 'blank';
    let q = this.glass.get(id);
    if (!q) {
      const g = this.o.ghost,
        first = ![...this.glass.values()].some((v) => v.ghost) && s;
      let mark: Pts[] | null = null;
      if (first && g !== false) {
        mark = g
          ? strokes(g, 200, 118, 62, { w: 300, seed: 5 }).list.map((l) => l.p)
          : /* a game of tic-tac-toe, against himself. He is losing */
            [
              ...[-24, 24].map(
                (d) =>
                  [
                    [200 + d, 78],
                    [200 + d + 3, 222],
                  ] as Pts,
              ),
              ...[-24, 24].map(
                (d) =>
                  [
                    [126, 150 + d],
                    [274, 150 + d - 3],
                  ] as Pts,
              ),
              ...(
                [
                  [-48, -48],
                  [0, 0],
                ] as Pts
              ).flatMap(([x, y]) => [
                [
                  [186 + x, 136 + y],
                  [214 + x, 164 + y],
                ] as Pts,
                [
                  [214 + x, 135 + y],
                  [187 + x, 165 + y],
                ] as Pts,
              ]),
              ...(
                [
                  [48, -48],
                  [48, 0],
                ] as Pts
              ).map(([x, y]) => [...ring(200 + x, 150 + y, 14, 15, 12), [214 + x, 151 + y]]),
            ];
      }
      this.glass.set(id, (q = new Glass(i + 3, !!s && !this.o.clean?.has(id), mark)));
    }
    return q;
  }
  start() {
    this.hum = this.loop('whir', { v: 0 });
    if (this.o.house !== 'seats') this.crowd = this.loop('crowd', { v: 0 });
  }
  // ---- the lamp next door
  private lamp(dt: number) {
    const a = this.o.arc;
    if (!a) return;
    const p = this.portAt(),
      hit = this.click && !E.input.locked && Math.hypot(this.cx - p[0], this.cy - p[1]) < p[2] * 1.35;
    if (hit) this.click = this.press = false;
    if (hit || E.input.hit.has('alt') || (this.bot && a.gap > 1.3)) {
      if (a.lit) this.trimT = 0.14;
      else this.strike = 0.01;
      snd.tick({ v: 0.8, r: 0.7 });
    }
    let turn = 0;
    if (this.trimT > 0) {
      const d = Math.min(dt, this.trimT);
      this.trimT -= d;
      turn = (-0.3 * d) / 0.14;
      if (a.gap + turn < 0.45) turn = 0;
    }
    if (this.strike > 0) {
      this.strike += dt;
      const to = this.strike < 0.35 ? 0 : 1;
      turn = clamp(to - a.gap, -7 * dt, 4 * dt);
      if (this.strike > 0.8) this.strike = 0;
      if (a.lit && !this.ended && this.strike > 0.34 && this.strike < 0.4) snd.scrape({ v: 1.2, len: 0.2, r: 0.5 });
    }
    a.step(dt, turn);
  }
  private portAt() {
    const p = this.L.port,
      q = this.L.portA,
      W = this.W;
    return this.cam > 0.5 ? [p[0] + (1 - this.cam) * W, p[1], p[2]] : [q[0] - this.cam * W, q[1], q[2]];
  }
  /** how bright the lamp is */
  private get lum() {
    const a = this.o.arc;
    return a ? clamp(a.light) : 0.95 + 0.05 * Math.sin(this.t * 23) * noise2(this.t * 3, 1);
  }
  // ---- every step
  play(dt: number) {
    this.at += dt;
    this.idle += dt;
    this.lamp(dt);
    if (this.bot) this.robot(dt);
    const L = this.L,
      far = this.st === 'box' || this.st === 'clean' || this.st === 'write' || (this.st === 'home' && this.at > 0.9) ? 0 : 1;
    this.cam = damp(this.cam, far, 5.5, dt);
    if (Math.abs(this.cam - far) < 0.002) this.cam = far;
    this.zoom = damp(this.zoom, this.st === 'show' || this.st === 'wrong' ? 1 : 0, 4.2, dt);
    this.dip = damp(this.dip, (this.st === 'show' && this.at > 1.95) || (this.st === 'wrong' && this.at > 0.7) ? 1 : 0, 3.2, dt);
    this.hand = Math.max(0, this.hand - dt / 1.5);
    this.lift.forEach((v, i) => (this.lift[i] = damp(v, i === this.cur ? 1 : 0, 14, dt)));
    this.rise = damp(this.rise, 1, 11, dt);
    this.ax = damp(this.ax, this.flipX ? PI : 0, 10, dt);
    this.ay = damp(this.ay, this.flipY ? PI : 0, 10, dt);
    this.hum?.vol(0.05 + 0.1 * this.cam * (this.o.arc ? this.o.arc.light : 1), 0.2);
    this.crowd?.vol(0.03 * this.cam + 0.05 * this.zoom, 0.3);
    this.house.step(dt);
    /* the hand, and the slide in it */
    const g = this.goal();
    const v = this.st === 'drop' ? 15 : 8;
    this.pose.x = damp(this.pose.x, g[0], v, dt);
    this.pose.y = damp(this.pose.y, g[1], v, dt);
    this.pose.s = damp(this.pose.s, g[2], v, dt);
    if (this.st === 'box') this.browse(dt);
    else if (this.st === 'clean') this.rub(dt);
    else if (this.st === 'write') this.write(dt);
    else if (this.st === 'turn') this.turning();
    else if (this.st === 'drop') {
      if (this.at > 0.34) {
        this.seated = true;
        snd.knock({ v: 0.7, r: 1.9 });
        snd.tick({ v: 1, r: 0.8 });
        this.to('push');
      }
    } else if (this.st === 'push') this.pushing(dt);
    else if (this.st === 'show') this.showing();
    else if (this.st === 'wrong') {
      if (this.at > 1.1 && (this.press || this.move[0] < -0.5 || this.dx < -14 || this.at > 5)) {
        this.house.read(null);
        this.pull();
        this.to('turn');
      }
    } else if (this.st === 'home') {
      if (this.at > 0.35 && this.seated) this.unseat();
      if (this.at > 1.5) {
        this.flipX = this.flipY = false;
        this.to('box');
      }
    }
    /* the carrier runs on its rail, and stops with a clunk */
    if (this.st !== 'push' || this.carTo === 1) {
      const was = this.car;
      this.carV = lerp(this.carV, (this.carTo - this.car) * 9, 1 - Math.exp(-dt * 16));
      this.car = clamp(this.car + clamp(this.carV, -4, 4) * dt);
      if (Math.abs(this.car - this.carTo) < 0.012 && was !== this.carTo) {
        this.car = this.carTo;
        this.carV = 0;
        if (Math.abs(was - this.carTo) > 1e-4) snd.clunk({ v: 0.75, r: this.carTo ? 1.1 : 0.95 });
        if (this.carTo === 1 && this.st === 'push') this.arrive();
      }
      if (this.carTo === 0 && this.car < 0.1 && this.seated && this.st === 'turn') this.unseat();
    }
  }
  private goal() {
    const L = this.L;
    if (this.st === 'box') return [L.held[0], L.held[1] + (1 - this.rise) * 34, L.held[2]];
    if (this.st === 'clean' || this.st === 'write') return L.near;
    if (this.st === 'home') return this.at < 0.9 ? L.hand : [L.held[0], this.H + 200, L.held[2]];
    if (this.seated || this.st === 'drop') return [this.gateX(), L.gate[1], L.gate[2] / 366];
    return L.hand;
  }
  /** where the left opening is */
  private gateX() {
    const g = this.L.gate;
    return g[0] - g[4] * (1 - this.car);
  }
  private unseat() {
    this.seated = false;
    this.pose = { x: this.gateX(), y: this.L.gate[1], s: this.L.gate[2] / 366 };
    snd.tick({ v: 0.8, r: 1.1 });
  }
  private pull() {
    this.carTo = 0;
    snd.slide({ v: 1, len: 0.35, r: 0.8 });
  }
  // ---- at the box
  private browse(dt: number) {
    const n = this.list.length,
      [x0, x1, y0] = this.L.box,
      was = this.cur,
      m = this.move[0];
    if (Math.abs(m) > 0.45) {
      if (this.rep <= 0) {
        this.cur = clamp(this.cur + Math.sign(m), 0, n - 1);
        this.rep = this.rep === 0 ? 0.32 : 0.115;
        if (this.rep < 0.2) this.rep = 0.115;
      }
      this.rep -= dt;
      if (this.rep === 0) this.rep = -1e-6;
    } else this.rep = 0;
    const over = this.cy > y0 - (this.tall ? 26 : 40) && !this.byKeys,
      drag = !E.input.locked && E.input.dev === 'touch' && this.held;
    if (over && !this.bot && (Math.abs(this.dx) > 0.01 || this.click || drag || (E.input.dev !== 'touch' && this.lastX !== this.cx)))
      this.cur = clamp(Math.floor(((this.cx - x0) / (x1 - x0)) * n), 0, n - 1);
    this.lastX = this.cx;
    if (this.cur !== was) {
      this.idle = 0;
      this.rise = 0.35;
      snd.tick({ v: 0.5, r: 0.8 + 0.4 * (this.cur / n) });
      snd.pluck({ v: 0.12, hz: 2300 + (this.cur % 5) * 160, len: 0.07 });
      return;
    }
    const [hx, hy, hs] = this.L.held,
      onIt = Math.abs(this.cx - hx) < 200 * hs && Math.abs(this.cy - hy) < 150 * hs,
      click = this.click && !E.input.locked && (onIt || (over && E.input.dev !== 'touch'));
    if ((E.input.hit.has('use') || click) && this.at > 0.25) this.take();
  }
  private lastX = -1;
  private take() {
    const id = this.id;
    snd.slide({ v: 0.8, len: 0.16, r: 1.3 });
    snd.pluck({ v: 0.3, hz: 2600, len: 0.12 });
    this.flipX = this.flipY = false;
    this.ax = this.ay = 0;
    this.o.onPick?.(id);
    const q = this.of();
    this.cuff = { x: 330, y: 250, k: 0, still: 0, br: 0, sq: 0 };
    if (!this.slide) {
      if (!this.line.length && this.text) {
        const n = this.text.split('/').length;
        const s = strokes(this.text, 200, 150 - (n > 1 ? 92 : 40), n > 1 ? 82 : 74, { w: 316, seed: 12, lh: 1.42 });
        const dy = 150 - (s.list.reduce((a, l) => a + l.p.reduce((b, p) => b + p[1], 0) / l.p.length, 0) / s.list.length || 0);
        this.line = s.list.map((l) => ({ i: l.i, p: l.p.map(([x, y]) => [x, y + dy]) }));
        this.len = this.line.map((l) => l.p.reduce((a, p, i) => (i ? a + Math.hypot(p[0] - l.p[i - 1][0], p[1] - l.p[i - 1][1]) : 0), 0) + 26);
        this.total = this.len.reduce((a, b) => a + b, 0);
      }
      this.to(this.total && this.wrote >= this.total ? 'turn' : 'write');
    } else this.to(q.k > 0.86 ? 'turn' : 'clean');
  }
  // ---- breath and sleeve
  /** the pointer, on the slide */
  private local() {
    const p = this.pose;
    return [(this.cx - p.x) / p.s + 200, (this.cy - p.y) / p.s + 150];
  }
  private rub(dt: number) {
    const q = this.of(),
      c = this.cuff,
      p = this.pose,
      skip = E.input.hit.has('act') || this.tag();
    this.steer(dt, 620, p.x - 205 * p.s, p.y - 155 * p.s, p.x + 205 * p.s, p.y + 155 * p.s);
    q.step(dt);
    if (this.at < 0.18) return;
    const [x, y] = this.local(),
      d = Math.hypot(x - c.x, y - c.y);
    c.still = d > 1.6 ? 0 : c.still + dt;
    if (settings.press && this.click) this.latch = true;
    const breath = this.bot ? this.simT < 0.62 : this.down && (E.input.down.has('use') || c.still > 0.09);
    if (breath) {
      if (c.br === 0) snd.huff({ v: 1.3, len: 0.9 });
      c.br += dt;
      /* one press is one breath */
      if (c.br > 1.1) ((c.br = 0), (this.latch = false));
      const was = q.seen;
      q.breathe(x, y, 46 + 120 * smooth(0, 0.7, c.br), dt);
      if (q.seen && !was) this.o.onGhost?.();
      this.idle = 0;
    } else c.br = 0;
    c.k = damp(c.k, breath ? 0 : 1, 10, dt);
    if (d > 0.5 && !breath) {
      const wet = q.wipe(c.x, c.y, x, y);
      c.sq -= d;
      if (c.sq < 0 && d > 4) {
        c.sq = 70 + 60 * rnd();
        if (wet > 0.16) snd.squeak({ v: 0.9, r: 0.8 + 0.5 * rnd(), len: 0.1 });
        else snd.slide({ v: 0.25, len: 0.08, r: 0.7 });
      }
      if (d > 3) this.idle = 0;
    }
    c.x = x;
    c.y = y;
    if (q.k > 0.86 || skip) {
      if (q.k > 0.86) {
        q.finish();
        this.o.clean?.add(this.id);
        snd.pluck({ v: 0.5, hz: 1568, len: 0.5 });
        snd.pluck({ v: 0.35, hz: 2349, len: 0.6, r: 1.001 });
      }
      this.to('turn');
    }
  }
  /** the arrow at the edge: enough, on to the light */
  private tagAt() {
    return this.tall ? [398, 566] : [886, 300];
  }
  private tag() {
    const [x, y] = this.tagAt();
    if (!this.click || E.input.locked || this.at < 0.5 || Math.abs(this.cx - x) > 54 || Math.abs(this.cy - y) > 40) return false;
    this.click = false;
    return true;
  }
  // ---- the grease pencil
  private write(dt: number) {
    const p = this.pose;
    if (this.at < 0.3) return;
    const enough = this.text === '' && (E.input.hit.has('act') || this.tag()),
      [x, y] = this.local();
    if (this.text === '') {
      this.steer(dt, 330, p.x - 190 * p.s, p.y - 140 * p.s, p.x + 190 * p.s, p.y + 140 * p.s);
      const on = this.down && x > 18 && x < 382 && y > 18 && y < 282;
      if (on) {
        if (!this.free.length || this.pen[2]) this.free.push([[x, y]]);
        const l = this.free[this.free.length - 1],
          e = l[l.length - 1];
        if (Math.hypot(e[0] - x, e[1] - y) > 3) {
          l.push([x, y]);
          this.cuff.sq -= 1;
          if (this.cuff.sq < 0) ((this.cuff.sq = 9), snd.pencil({ v: 1.2, r: 0.7 }));
        }
      }
      this.pen = [x, y, on ? 0 : 1];
      if (this.bot && this.at > 0.5) {
        this.free = [ring(200, 150, 60, 60, 24), ring(180, 135, 4, 4, 8), ring(222, 135, 4, 4, 8)];
        this.to('turn');
      } else if (this.free.length && enough) this.to('turn');
      return;
    }
    /* the hand moves, and the letters come */
    const moved =
        Math.hypot(this.dx, this.dy) + (E.input.dev !== 'touch' && !E.input.locked ? Math.hypot(x - this.pen0[0], y - this.pen0[1]) * p.s : 0),
      keys = Math.hypot(this.move[0], this.move[1]) > 0.35 || E.input.down.has('use') || this.latch;
    this.pen0 = [x, y];
    const was = this.wrote,
      v = Math.min(980 * dt, moved * 1.15) + (keys || this.bot ? 470 * dt : 0);
    this.wrote = Math.min(this.total, this.wrote + v);
    if (v > 0.5) this.idle = 0;
    /* one noise for each stroke of the pencil */
    let a = 0;
    for (const l of this.len) {
      if (was <= a && this.wrote > a) snd.pencil({ v: 1.5, r: 0.55 + 0.25 * rnd() });
      a += l;
    }
    if (this.wrote >= this.total) {
      this.pen0 = [0, 0];
      this.cuff.sq += dt;
      if (this.cuff.sq > 0.45) this.to('turn');
    } else this.cuff.sq = 0;
  }
  private pen0 = [0, 0];
  /** where the point of the pencil is, and how much of each stroke is there */
  private tip(): number[] {
    let a = this.wrote;
    for (let i = 0; i < this.line.length; i++) {
      const l = this.line[i].p,
        n = this.len[i] - 26;
      if (a <= n || i === this.line.length - 1) {
        for (let k = 1; k < l.length; k++) {
          const d = Math.hypot(l[k][0] - l[k - 1][0], l[k][1] - l[k - 1][1]);
          if (a <= d) return [lerp(l[k - 1][0], l[k][0], a / d), lerp(l[k - 1][1], l[k][1], a / d), 1];
          a -= d;
        }
        return [...l[l.length - 1], 1];
      }
      a -= n;
      if (a < 26) {
        const e = l[l.length - 1],
          b = this.line[i + 1].p[0];
        return [lerp(e[0], b[0], a / 26), lerp(e[1], b[1], a / 26) - 12 * Math.sin((a / 26) * PI), 0];
      }
      a -= 26;
    }
    return [200, 150, 0];
  }
  /** wax on glass */
  private wax(g: G, all = false) {
    const draw = (p: Pts, i: number) => {
      ink(g, p, { w: 9.5, col: '#1a1718', seed: i + 2, soft: this.text === '', wob: 1.1, taper: 1 });
      /* it does not take everywhere */
      const r = rng(i + 9);
      g.fillStyle = 'rgba(222,236,230,.5)';
      for (let k = 1; k < p.length; k++)
        for (let j = 0; j < 5; j++) {
          const t = r();
          g.fillRect(lerp(p[k - 1][0], p[k][0], t) + r.r(-4, 4), lerp(p[k - 1][1], p[k][1], t) + r.r(-4, 4), r.r(0.8, 2.2), r.r(0.8, 1.8));
        }
    };
    if (this.text === '') {
      this.free.forEach((p, i) => p.length > 1 && draw(p, i));
      return;
    }
    let a = all ? this.total : this.wrote;
    this.line.forEach((l, i) => {
      if (a <= 0) return;
      const pts: Pts = [l.p[0]];
      let b = a;
      for (let k = 1; k < l.p.length && b > 0; k++) {
        const d = Math.hypot(l.p[k][0] - l.p[k - 1][0], l.p[k][1] - l.p[k - 1][1]),
          t = Math.min(1, b / d);
        pts.push([lerp(l.p[k - 1][0], l.p[k][0], t), lerp(l.p[k - 1][1], l.p[k][1], t)]);
        b -= d;
      }
      a -= this.len[i];
      if (pts.length > 1) draw(pts, i);
    });
  }
  // ---- at the projector
  private turning() {
    if (this.at < 0.45) return;
    const i = E.input,
      [hx, hy, hs] = this.L.hand,
      [gx, gy, gw, gh, gd] = this.L.gate,
      onIt = Math.abs(this.cx - hx) < 215 * hs && Math.abs(this.cy - hy) < 170 * hs,
      onSlot = this.cx > gx - gd - gw * 0.7 && this.cx < gx + gw * 0.7 && Math.abs(this.cy - gy) < gh * 0.75;
    let fx = 0,
      fy = 0;
    const m = this.move;
    if (this.rep > 0) this.rep = Math.hypot(m[0], m[1]) < 0.35 ? 0 : this.rep;
    else if (Math.abs(m[0]) > 0.55 && Math.abs(m[0]) > Math.abs(m[1])) fx = this.rep = 1;
    else if (Math.abs(m[1]) > 0.55) fy = this.rep = 1;
    if (!i.locked) {
      if (this.click && onIt) this.press0 = { x: this.cx, y: this.cy, t: this.at, far: false };
      const p = this.press0;
      if (p) {
        const X = this.cx - p.x,
          Y = this.cy - p.y;
        if (!p.far && Math.hypot(X, Y) > 38) {
          p.far = true;
          if (Math.abs(X) > Math.abs(Y)) fx = 1;
          else fy = 1;
        }
        if (!this.held) {
          /* a plain click turns it on: over, upside down, over, back */
          if (!p.far) {
            if (this.flipX === this.flipY) fx = 1;
            else fy = 1;
          }
          this.press0 = null;
        }
      }
      if (this.click && !onIt) {
        const [a, b] = this.arrows();
        if (Math.hypot(this.cx - a[0], this.cy - a[1]) < 34) fx = 1;
        else if (Math.hypot(this.cx - b[0], this.cy - b[1]) < 34) fy = 1;
        else if (onSlot) return this.dropIt();
      }
    }
    if (this.bot && this.simT > 0.35 && (!this.flipX || !this.flipY)) {
      this.simT = 0;
      if (!this.flipX) fx = 1;
      else fy = 1;
    }
    if (fx || fy) {
      if (fx) this.flipX = !this.flipX;
      if (fy) this.flipY = !this.flipY;
      this.idle = 0;
      snd.slide({ v: 0.6, len: 0.12, r: 1.5 });
      snd.pluck({ v: 0.16, hz: 2500, len: 0.06 });
      return;
    }
    if (i.hit.has('use') || (this.bot && this.flipX && this.flipY && this.simT > 0.4)) this.dropIt();
  }
  /** where the two chalk arrows are, over and beside the slide in her hand */
  private arrows() {
    const [x, y, s] = this.L.hand;
    return [
      [x + 8, y - 150 * s - 24],
      [x + 200 * s + 26, y],
    ];
  }
  private dropIt() {
    snd.slide({ v: 0.5, len: 0.14, r: 1.1 });
    this.to('drop');
  }
  private pushing(dt: number) {
    if (this.carTo === 1) return;
    const [gx, gy, gw, gh, gd] = this.L.gate;
    if (this.click && !E.input.locked && Math.abs(this.cy - gy) < gh) this.press0 = { x: this.cx, y: this.cy, t: this.at, far: false };
    const p = this.press0;
    let go = E.input.hit.has('use') || this.move[0] > 0.55 || (!!this.bot && this.simT > 0.3);
    if (p) {
      const d = this.cx - p.x;
      if (Math.abs(d) > 10) p.far = true;
      if (p.far) {
        const c = clamp(d / gd);
        if (Math.abs(c - this.car) > 0.03) snd.slide({ v: 0.25, len: 0.08, r: 0.7 });
        this.car = damp(this.car, c, 30, dt);
        if (this.car > 0.12 && this.hand <= 0) this.wave();
      }
      if (!this.held) {
        go = !p.far || this.car > 0.3;
        if (!go) this.car = 0;
        this.press0 = null;
      }
      void gx;
      void gw;
    }
    if (go) {
      this.carTo = 1;
      this.tries++;
      if (this.hand <= 0) this.wave();
      snd.slide({ v: 1.1, len: 0.4, r: 0.8 });
    }
    this.picture();
  }
  /** her hand is in the light */
  private wave() {
    this.hand = 1;
    this.house.duck = 1;
    this.o.onHand?.();
  }
  /** what gets through */
  private picture() {
    const sx = this.flipX ? 1 : -1,
      sy = this.flipY ? 1 : -1,
      key = this.id + sx + sy;
    if (!this.pic[key]) {
      const q = this.of();
      this.pic = {
        [key]: slidePicture(this.slide, { sx, sy, dirt: q.k < 0.86 ? q.dirt : null, over: this.slide ? null : (g) => this.wax(g, true) }),
      };
    }
    this.onScreen = this.pic[key];
  }
  private arrive() {
    const sx = this.flipX ? 1 : -1,
      sy = this.flipY ? 1 : -1,
      ok = sx > 0 && sy > 0,
      d: Does = this.slide?.does ?? 'talk';
    this.picture();
    this.house.read(d, sx, sy);
    /* somebody has to read it first */
    this.house.q = ok ? -0.9 : -0.3;
    if (sy < 0) this.bad.up = true;
    if (sx * sy < 0) this.bad.mir = true;
    if (ok) {
      this.shown.push(this.id);
      this.o.onDoes?.(d);
    }
    const p = this.o.onShow?.(this.id, ok, this.onScreen!);
    this.wait = p ? { done: false } : null;
    if (p) {
      const w = this.wait!;
      p.then(() => (w.done = true));
    }
    this.to(ok ? 'show' : 'wrong');
  }
  private showing() {
    const n = this.o.need,
      ok = !n || (typeof n === 'string' ? n === this.id : n.includes(this.id)),
      full = this.at > (this.o.look ?? 5.4) && (!this.wait || this.wait.done || this.at > 25);
    if (!full && !(this.at > 2.8 && this.press && !this.wait)) return;
    if (ok) {
      this.win(
        {
          id: this.id,
          text: this.slide ? '' : this.text.replace(/\//g, ' '),
          clean: Math.round(this.of().k * 100) / 100,
          upside: this.bad.up,
          mirrored: this.bad.mir,
          tries: this.tries,
          shown: this.shown,
          secs: Math.round(this.t),
        },
        0.35,
      );
    } else {
      this.house.read(null);
      this.pull();
      this.to('home');
    }
  }
  /** the test player */
  private robot(dt: number) {
    this.simT += dt;
    if (this.st === 'box') {
      const n = this.o.need,
        id = typeof n === 'string' ? n : n?.[0],
        i = id ? this.list.findIndex((s) => (s?.id ?? 'blank') === id) : clamp(3, 0, this.list.length - 1);
      if (this.simT > 0.1 && this.at > 0.4) {
        this.simT = 0;
        const d = Math.sign(Math.max(0, i) - this.cur);
        if (d) {
          this.cur += d;
          this.rise = 0.35;
        } else this.take();
      }
    } else if (this.st === 'clean') {
      /* breathe on a place, then rub over it in a wave */
      const p = this.pose,
        k = this.sim % 4,
        X = 110 + (k % 2) * 180,
        Y = 85 + (k > 1 ? 130 : 0);
      let x = X,
        y = Y;
      if (this.simT > 0.62) {
        const u = (this.simT - 0.62) / 0.8;
        x = X + Math.cos(u * 21) * 105 * (1 - 0.1 * u);
        y = Y - 85 + 170 * u;
        if (u >= 1) {
          this.simT = 0;
          this.sim++;
        }
      }
      this.cx = p.x + (x - 200) * p.s;
      this.cy = p.y + (y - 150) * p.s;
    } else if (this.st === 'wrong') this.press = this.at > 1.2;
  }
  // ---- how it looks
  private card(i = this.cur) {
    const s = this.list[i],
      id = s?.id ?? 'blank';
    let c = this.art.get(id);
    if (!c) {
      if (this.art.size > 7) this.art.delete(this.art.keys().next().value!);
      /* one number is missing from the box: it is out in this game */
      c = bake(400, 300, this.q * (this.tall ? 1.1 : 1.35), (g) => slideArt(g, s, { n: i < 10 ? i + 1 : i + 2 }));
      this.art.set(id, c);
    }
    return c;
  }
  private bg: Record<string, HTMLCanvasElement> = {};
  paint(g: G) {
    const { W, H, L } = this,
      z = smooth(0, 1, this.zoom);
    this.bg.a ??= this.bake(W, H, (k) => this.bench(k));
    this.bg.b ??= this.bake(W, H, (k) => this.booth(k));
    if (this.cam < 1) {
      g.save();
      g.translate(-this.cam * W, 0);
      g.drawImage(this.bg.a, 0, 0, W, H);
      this.boxes(g);
      g.restore();
    }
    if (this.cam > 0) {
      g.save();
      g.translate((1 - this.cam) * W, 0);
      g.drawImage(this.bg.b, 0, 0, W, H);
      this.lantern(g);
      g.restore();
    }
    if (this.o.arc) this.eye(g);
    /* the slide in her hand */
    const show = this.st !== 'box' || this.rise > 0,
      p = this.pose;
    if (show && !this.seated) {
      g.save();
      g.translate(p.x, p.y);
      g.scale(p.s, p.s);
      if (this.st === 'box') g.globalAlpha = clamp(this.rise * 1.3);
      const small = this.st === 'drop' || this.st === 'box' || this.st === 'home';
      if (!small) this.leftHand(g, false);
      this.slab(g, 1);
      if (!small) this.leftHand(g, true);
      g.restore();
    }
    if (this.st === 'clean') this.sleeve(g);
    if (this.st === 'write') this.pencil(g);
    if ((this.st === 'clean' && this.at > 1.5) || (this.st === 'write' && this.text === '' && this.free.length)) this.tagPaint(g);
    if (this.st === 'turn') this.chalk(g);
    for (const [x, y, r, q = 1] of this.glows > 0 ? this.aims() : []) glow(g, x, y, r, this.glows * q);
    if (this.cam > 0.02) {
      /* the window, near or far */
      if (z > 0) {
        g.fillStyle = `rgba(4,3,4,${0.66 * z})`;
        g.fillRect(0, 0, W, H);
      }
      const a = L.win,
        b = L.big,
        r = a.map((v, i) => lerp(v, b[i], z));
      g.save();
      g.translate((1 - this.cam) * W, 0);
      this.window(g, r[0], r[1], r[2], r[3], z);
      g.restore();
    }
    this.bg.pool ??= this.bake(W, H, (k) => {
      k.fillStyle = '#000';
      k.fillRect(0, 0, W, H);
      poolOf(k, W, H, 0.09);
    });
    g.save();
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(this.bg.pool, 0, 0, W, H);
    g.restore();
  }
  /** the piece of glass itself, with everything that is on it */
  private slab(g: G, light: number) {
    const q = this.of(),
      cx = Math.cos(this.ax),
      cy = Math.cos(this.ay),
      sh = this.st === 'box' ? 0 : 0.5;
    if (sh) shadow(g, 14, 176, 230, 40, sh);
    g.save();
    /* it is turned over like a page, and head over heels like a card */
    g.scale(Math.abs(cx) < 0.03 ? 0.03 : cx, Math.abs(cy) < 0.03 ? 0.03 : cy);
    g.translate(-200, -150);
    g.drawImage(this.card(), 0, 0, 400, 300);
    const [x, y, w, h] = INNER;
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    if (this.slide) {
      /* the bulb shines through it */
      const c = g.createRadialGradient(200, 60, 0, 200, 90, 260);
      c.addColorStop(0, `rgba(255,214,140,${0.3 * light})`);
      c.addColorStop(1, 'rgba(255,190,100,0)');
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = c;
      g.fillRect(x, y, w, h);
      g.globalCompositeOperation = 'source-over';
      if (q.k < 1) g.drawImage(q.dirt, 0, 0, 400, 300);
    } else this.wax(g);
    if (this.st === 'clean') g.drawImage(q.fog, 0, 0, 400, 300);
    /* a gleam goes across when it moves */
    const u = ((this.t * 0.11 + this.ax * 0.16 + this.ay * 0.2) % 1) * 760 - 180,
      s = g.createLinearGradient(u, 0, u + 120, 60);
    s.addColorStop(0, 'rgba(255,255,255,0)');
    s.addColorStop(0.5, `rgba(255,255,250,${q.k > 0.86 ? 0.16 : 0.05})`);
    s.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = s;
    g.fillRect(x, y, w, h);
    g.restore();
    g.restore();
  }
  // ---- June's hands
  private knit(g: G, pts: Pts, x: number, y: number, a: number, w: number) {
    thing(g, pts, TEAL, {
      w: 3.2,
      seed: 4,
      inside: () => {
        g.save();
        g.translate(x, y);
        g.rotate(a);
        /* a ribbed cuff, then two stripes, then the rest of the sweater */
        g.strokeStyle = 'rgba(8,18,20,.5)';
        g.lineWidth = 2.4;
        for (let i = -w; i < w; i += 9) {
          g.beginPath();
          g.moveTo(0, i);
          g.lineTo(46, i + 1);
          g.stroke();
        }
        g.fillStyle = '#e8d9b4';
        g.fillRect(62, -w * 1.3, 17, w * 2.6);
        g.fillStyle = BRICK;
        g.fillRect(84, -w * 1.3, 12, w * 2.6);
        g.strokeStyle = 'rgba(8,18,20,.28)';
        g.lineWidth = 1.6;
        for (let i = 56; i < 260; i += 11)
          for (let k = -w; k < w; k += 13) {
            g.beginPath();
            g.moveTo(i, k);
            g.lineTo(i + 5, k + 5);
            g.lineTo(i + 10, k);
            g.stroke();
          }
        g.restore();
      },
    });
  }
  /** the hand that holds it: the thumb in front, with its plaster, and the rest behind */
  private leftHand(g: G, front: boolean) {
    const a = 2.28;
    g.save();
    g.translate(-181, 131);
    if (!front) {
      g.rotate(a);
      this.knit(
        g,
        [
          [176, -62],
          [320, -92],
          [470, -110],
          [470, 96],
          [320, 86],
          [182, 66],
          [170, 0],
        ],
        178,
        2,
        0.02,
        78,
      );
      thing(
        g,
        [
          [60, -34],
          [110, -62],
          [186, -52],
          [196, 4],
          [184, 54],
          [116, 58],
          [70, 40],
          [30, 30],
        ],
        SKIN,
        { w: 3, seed: 8, inside: () => hatch(g, 60, 30, 140, 44, { gap: 9, ang: 0.4, w: 1.1, col: 'rgba(110,52,30,.24)' }) },
      );
      g.restore();
      return;
    }
    g.rotate(a);
    thing(
      g,
      [
        [-22, -2],
        [-16, -17],
        [2, -22],
        [28, -20],
        [54, -22],
        [92, -32],
        [118, -30],
        [112, 14],
        [88, 26],
        [54, 22],
        [26, 20],
        [0, 21],
        [-17, 14],
      ],
      SKIN,
      { w: 3, seed: 5, inside: () => hatch(g, -10, 14, 130, 14, { gap: 8, ang: 0.35, w: 1.1, col: 'rgba(110,52,30,.26)' }) },
    );
    thing(g, ring(-4, -1, 14, 12, 12), '#f3cdb0', { w: 1.8 });
    /* the plaster */
    g.save();
    g.translate(42, 0);
    g.rotate(0.12);
    thing(g, box(-15, -26, 30, 52), '#ecd0a8', { w: 2.2, seed: 7, soft: false });
    g.fillStyle = 'rgba(140,84,50,.4)';
    g.fillRect(-9, -12, 18, 22);
    g.fillStyle = 'rgba(90,50,30,.5)';
    for (const y of [-20, 18]) for (const x of [-7, 0, 7]) (g.beginPath(), g.arc(x, y, 1.5, 0, TAU), g.fill());
    g.restore();
    g.restore();
  }
  /** the other sleeve, pulled over her fist */
  private sleeve(g: G) {
    const c = this.cuff,
      p = this.pose,
      x = p.x + (c.x - 200) * p.s,
      y = p.y + (c.y - 150) * p.s,
      s = this.tall ? 0.72 : 0.92,
      up = 1 - c.k;
    g.save();
    g.translate(x + up * 46, y + up * 40);
    g.scale(s, s);
    shadow(g, 14, 20, 80, 46, 0.35 * c.k);
    this.knit(
      g,
      [
        [-52, -6],
        [-44, -36],
        [-12, -46],
        [28, -40],
        [74, -8],
        [170, 70],
        [420, 262],
        [700, 470],
        [620, 640],
        [330, 400],
        [92, 172],
        [12, 74],
        [-14, 48],
        [-42, 30],
      ],
      -34,
      -18,
      0.78,
      64,
    );
    for (let i = 0; i < 3; i++) thing(g, ring(-34 + i * 17, 30 + i * 13, 11, 13, 9, 0.7), SKIN, { w: 2.2, seed: i });
    g.restore();
    /* the breath, as cartoonists draw it */
    if (c.br > 0.02) {
      const k = clamp(c.br * 2.4);
      g.save();
      g.globalAlpha = 0.55 * (1 - clamp((c.br - 0.7) * 3));
      for (let i = 0; i < 3; i++) {
        const a = -0.6 + i * 0.6;
        ink(
          g,
          [
            [x + Math.sin(a) * 34, y + 96 - 30 * k],
            [x + Math.sin(a) * 52 + 8, y + 74 - 38 * k],
            [x + Math.sin(a) * 74, y + 58 - 44 * k],
          ],
          { w: 4, col: '#eef4f2', seed: i + 2 },
        );
      }
      g.restore();
    }
  }
  private pencil(g: G) {
    const p = this.pose,
      t = this.text === '' ? this.pen : this.tip(),
      s = this.tall ? 0.82 : 0.96;
    g.save();
    g.translate(p.x + (t[0] - 200) * p.s, p.y + (t[1] - 150) * p.s - (t[2] === (this.text === '' ? 1 : 0) ? 5 : 0));
    g.scale(s, s);
    shadow(g, 70, 40, 90, 50, 0.32);
    /* the pencil: black wax, in red paper that one peels with a thread */
    g.save();
    g.rotate(-0.92);
    thing(
      g,
      [
        [0, 0],
        [9, -6],
        [24, -8],
        [24, 8],
        [9, 6],
      ],
      '#1a1718',
      { w: 1.6, soft: false },
    );
    thing(g, box(24, -10, 166, 20), '#b8351f', {
      w: 2.4,
      soft: false,
      inside: () => {
        g.fillStyle = 'rgba(255,220,190,.35)';
        g.fillRect(24, -8, 166, 4);
        for (let i = 0; i < 3; i++) {
          g.fillStyle = i % 2 ? '#e8d9b4' : '#8c2416';
          g.fillRect(28 + i * 6, -10, 4, 20);
        }
        words(g, 'CHINA MARKER  BLACK', 62, 5, { px: 13, font: OV, wt: 800, col: '#f3dfc0' });
      },
    });
    g.restore();
    this.knit(
      g,
      [
        [150, 40],
        [208, 34],
        [420, 200],
        [700, 420],
        [620, 600],
        [330, 340],
        [128, 124],
      ],
      146,
      74,
      0.7,
      62,
    );
    const skin = (q: Pts, seed: number) =>
      thing(g, q, SKIN, { w: 3, seed, inside: () => hatch(g, 60, 40, 130, 80, { gap: 10, ang: 0.8, w: 1.1, col: 'rgba(110,52,30,.22)' }) });
    skin(
      [
        [62, -20],
        [100, -46],
        [146, -30],
        [190, 20],
        [178, 78],
        [132, 104],
        [84, 74],
        [56, 40],
        [44, 14],
      ],
      6,
    );
    for (let i = 0; i < 2; i++)
      ink(
        g,
        [
          [66 + i * 18, 30 + i * 24],
          [96 + i * 18, 34 + i * 20],
          [120 + i * 14, 24 + i * 16],
        ],
        { w: 2.6, seed: i },
      );
    /* finger and thumb */
    skin(
      [
        [30, -52],
        [42, -64],
        [78, -62],
        [122, -44],
        [118, -14],
        [84, -30],
        [48, -40],
        [34, -40],
      ],
      9,
    );
    skin(
      [
        [22, -24],
        [32, -38],
        [62, -30],
        [96, 0],
        [80, 26],
        [50, 4],
        [28, -10],
      ],
      3,
    );
    thing(g, ring(38, -23, 9, 7, 9, 0.5), '#f3cdb0', { w: 1.6 });
    g.restore();
  }
  private tagPaint(g: G) {
    const [x, y] = this.tagAt(),
      k = clamp((this.at - 1.5) * 2);
    g.save();
    g.globalAlpha = k;
    sheet(g, x - 46, y - 30, 92, 60, { rot: 0.05, seed: 21, col: '#e9dab4' }, (p) => {
      arrow(p, [12, 34], [74, 30], { w: 5, col: RED, head: 17, bend: -8, seed: 2 });
    });
    g.restore();
  }
  /** where a hand should go next: x, y, size, how bright */
  private aims(): number[][] {
    const { L, W, pose: p } = this,
      off = (1 - this.cam) * W,
      [gx, gy, , , gd] = L.gate;
    if (this.st === 'clean' || (this.st === 'write' && !this.free.length)) return [[p.x, p.y, 210 * p.s, 0.45]];
    if (this.st === 'write') return [[...this.tagAt(), 80]];
    if (this.st === 'turn') {
      const [a, b] = this.arrows();
      if (this.flipX && this.flipY) return [[off + gx - gd, gy, 120]];
      return [[a, this.flipX] as const, [b, this.flipY] as const].filter((q) => !q[1]).map(([q]) => [off + q[0], q[1], 80]);
    }
    if (this.st === 'push') return [[off + gx - gd, gy, 120]];
    return this.st === 'wrong' ? [[off + gx, gy, 120]] : [];
  }
  /** two arrows in chalk: over like a page, and head over heels */
  private chalk(g: G) {
    const [a, b] = this.arrows(),
      k = clamp((this.at - 0.35) * 2.5),
      on = 0.62 + 0.3 * Math.sin(this.t * 3.4) * (this.idle > 2.5 ? 1 : 0),
      off = (1 - this.cam) * this.W,
      col = '#ffe9c4';
    g.save();
    g.translate(off, 0);
    g.globalAlpha = k * on * (this.flipX ? 0.45 : 1);
    arrow(g, [a[0] - 42, a[1] + 8], [a[0] + 42, a[1] + 8], { bend: -20, w: 5, col, head: 15, seed: 3 });
    g.globalAlpha = k * on * (this.flipY ? 0.45 : 1);
    arrow(g, [b[0] - 8, b[1] - 40], [b[0] - 8, b[1] + 40], { bend: -20, w: 5, col, head: 15, seed: 5 });
    /* and the way in */
    if (this.flipX && this.flipY) {
      g.globalAlpha = k * (0.7 + 0.3 * Math.sin(this.t * 5));
      const [gx, gy, , gh, gd] = this.L.gate,
        [x, y, s] = this.L.hand;
      arrow(g, [x + 20, y + 150 * s + 12], [gx - gd, gy - gh * 0.28], { bend: this.tall ? 6 : 26, w: 5, col, head: 17, seed: 8 });
    }
    g.restore();
  }
  // ---- the bench with the box
  private bench(g: G) {
    const { W, H, tall, L } = this,
      [x0, x1, y0, y1] = L.box;
    /* the wall of the booth: boards, painted green once */
    wood(g, W, H, { col: '#3c4a40', dark: 'rgba(8,16,12,.35)', light: 'rgba(220,240,210,.05)', boards: tall ? 7 : 6, seed: 31 });
    const can = (x: number, y: number, r: number, t: string, col: string, u: string) => {
      shadow(g, x + 8, y + 12, r * 1.15, r * 1.1, 0.5);
      thing(g, ring(x, y, r, r, 22), col, {
        w: 3,
        inside: () => {
          brushed(g, x - r, y - r, r * 2, r * 2, { col, seed: Math.round(r + x) });
          g.strokeStyle = 'rgba(10,10,10,.4)';
          for (const k of [0.86, 0.3]) ((g.lineWidth = 2.4), g.beginPath(), g.arc(x, y, r * k, 0, TAU), g.stroke());
        },
      });
      tape(g, x, y - 2, r * 1.5, 30, -0.06, Math.round(x), 'rgba(236,224,188,.95)');
      words(g, t, x, y + 5, { px: 18, align: 'center', col: '#2a2620', rot: -0.06 });
      if (u) words(g, u, x, y + 32, { px: 15, font: CP, wt: 700, align: 'center', col: '#efe2c4', rot: -0.03 });
    };
    if (!tall) {
      can(116, 116, 84, 'REEL 4', '#8a8f88', 'not reel 5');
      can(166, 288, 76, 'SPLICES', '#7d8078', '(most of it)');
      if (!this.o.arc) can(836, 150, 88, 'TRAILERS', '#8f938a', 'too loud');
      sheet(g, 742, 262, 176, 118, { rot: 0.04, seed: 8, col: '#e9dab4' }, (p) => {
        words(p, 'THUMB on the\nRED DOT.', 14, 32, { px: 19, col: '#22304c' });
        words(p, 'Then all will\nbe well.  R.N.', 14, 80, { px: 17, col: RED });
      });
      tape(g, 832, 262, 66, 24, 0.08, 5);
    } else {
      can(48, 56, 56, 'REEL 4', '#8a8f88', '');
      can(420, 60, 60, 'SPLICES', '#7d8078', '');
    }
    lamplit(g, W, H, L.bulb[0], L.bulb[1] + 60, { r: tall ? 620 : 720, col: 'rgba(255,206,120,.62)', dark: 'rgba(4,7,6,.78)' });
    /* the bulb on its cord */
    const [bx, by] = L.bulb;
    ink(
      g,
      [
        [bx + 5, -10],
        [bx - 1, by * 0.5],
        [bx, by],
      ],
      { w: 4, taper: 0 },
    );
    const gl = g.createRadialGradient(bx, by + 24, 0, bx, by + 24, 150);
    gl.addColorStop(0, 'rgba(255,240,200,.95)');
    gl.addColorStop(0.2, 'rgba(255,214,140,.5)');
    gl.addColorStop(1, 'rgba(255,190,100,0)');
    g.fillStyle = gl;
    g.fillRect(bx - 150, by - 126, 300, 300);
    /* the box: its back and its inside */
    thing(
      g,
      [
        [x0 - 26, y1 - 66],
        [x1 + 26, y1 - 66],
        [x1 + 30, H + 8],
        [x0 - 30, H + 8],
      ],
      '#2a1a0e',
      { w: 3.4, soft: false },
    );
    void y0;
  }
  private spine(i: number) {
    const [x0, x1, y0, y1] = this.L.box,
      w = (x1 - x0) / this.list.length,
      h = y1 - y0 + 60,
      key = 's' + i;
    return (this.bg[key] ??= this.bake(w, h, (g) => {
      const s = this.list[i],
        b = w - 3;
      thing(
        g,
        [
          [1.5, 9],
          [b, 3],
          [b, h + 6],
          [1.5, h + 6],
        ],
        '#17130f',
        { w: 1.8, soft: false, col: '#0a0806' },
      );
      g.save();
      g.beginPath();
      g.rect(3, 6, b - 4, h);
      g.clip();
      /* a slip of paper with its name, and a little of its color */
      const c = s?.col ?? ['#b8ccc4', '#8aa49a'];
      g.fillStyle = c[0];
      g.fillRect(3, 10, b - 5, 10);
      g.fillStyle = s ? '#e6d8b2' : '#f4efe0';
      g.fillRect(3, 21, b - 5, h);
      fibres(g, 3, 21, b - 5, h, i + 2, 1.6);
      g.translate(b / 2 + 0.5, y1 - y0 - 15);
      g.rotate(-PI / 2);
      const t = s ? NAMES[s.id] : 'BLANK',
        px = this.tall ? 17 : 19;
      g.font = `700 ${px}px ${CP}`;
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      g.fillStyle = s ? '#2a2620' : RED;
      const m = g.measureText(t).width,
        room = y1 - y0 - 40;
      if (m > room) g.scale(room / m, 1);
      g.fillText(t, 0, 1);
      g.restore();
      /* it stands in the shadow of the next one */
      const sh = g.createLinearGradient(0, 0, b, 0);
      sh.addColorStop(0, 'rgba(0,0,0,.5)');
      sh.addColorStop(0.3, 'rgba(0,0,0,0)');
      g.fillStyle = sh;
      g.fillRect(1, 8, b, h);
    }));
  }
  private boxes(g: G) {
    const { W, H, L, tall } = this,
      [x0, x1, y0, y1] = L.box,
      n = this.list.length,
      w = (x1 - x0) / n,
      shown = this.glows,
      late = (shown > 0 || this.t > 45) && this.st === 'box' && this.o.need,
      need = late ? this.list.findIndex((s) => (s?.id ?? 'blank') === (typeof this.o.need === 'string' ? this.o.need : this.o.need![0])) : -1;
    for (let i = 0; i < n; i++) {
      const up = this.lift[i],
        gone = i === this.cur && this.st !== 'box' && this.st !== 'home',
        /* the one that is wanted: it rattles now and then, or stands out if somebody has asked */
        j = i !== need ? 0 : shown > 0 ? 16 * Math.min(1, shown * 1.4) : 5 * Math.max(0, Math.sin(this.t * 24)) * (this.t % 2.6 < 0.5 ? 1 : 0),
        lean = Math.sin(i * 2.3) * 1.6;
      if (gone) continue;
      g.drawImage(this.spine(i), x0 + i * w, y0 + lean - (tall ? 40 : 44) * up - j, w, y1 - y0 + 60);
      if (up > 0.05) {
        g.save();
        g.globalAlpha = up * 0.5;
        g.fillStyle = '#ffd27a';
        g.globalCompositeOperation = 'soft-light';
        g.fillRect(x0 + i * w, y0 + lean - (tall ? 40 : 44) * up, w - 3, y1 - y0 + 40);
        g.restore();
      }
      if (i === need)
        for (const q of [0.1, 0.45, 0.8]) glow(g, x0 + (i + 0.5) * w, y0 + lean - (tall ? 40 : 44) * up - j + (y1 - y0) * q, w * 2.4, shown * 1.3);
    }
    /* the front of the box */
    this.bg.front ??= this.bake(W, H - y1 + 12, (k) => {
      thing(k, box(x0 - 30, 6, x1 - x0 + 60, H - y1 + 20), '#8a5c30', {
        w: 3.6,
        soft: false,
        inside: () => {
          k.save();
          k.translate(x0 - 30, 6);
          wood(k, x1 - x0 + 60, H - y1 + 20, { col: '#8a5c30', dark: 'rgba(40,16,4,.4)', light: 'rgba(255,220,160,.14)', seed: 9 });
          k.restore();
          const s = k.createLinearGradient(0, 6, 0, 60);
          s.addColorStop(0, 'rgba(255,226,160,.35)');
          s.addColorStop(0.2, 'rgba(255,226,160,0)');
          s.addColorStop(1, 'rgba(20,8,0,.45)');
          k.fillStyle = s;
          k.fillRect(0, 0, W, H);
        },
      });
      /* a brass holder with a card */
      const cw = tall ? 268 : 330,
        cx = W / 2;
      thing(k, box(cx - cw / 2, 14, cw, tall ? 46 : 40), '#c9a24e', {
        w: 2.6,
        soft: false,
        inside: () => brushed(k, cx - cw / 2, 14, cw, 50, { col: '#c4a052' }),
      });
      k.fillStyle = '#efe2c4';
      k.fillRect(cx - cw / 2 + 12, 19, cw - 24, tall ? 36 : 30);
      words(k, 'COURTESY. Do not drop.', cx, tall ? 42 : 39.5, {
        px: tall ? 17.5 : 17.5,
        font: CP,
        wt: 700,
        col: '#3a2a18',
        align: 'center',
        max: 400,
      });
      for (const d of [-1, 1]) screw(k, cx + d * (cw / 2 - 6), tall ? 37 : 34, 3.6, d);
    });
    g.drawImage(this.bg.front, 0, y1 - 12, W, H - y1 + 12);
    /* who you are pointing at, if you have a pointer */
    if (this.st === 'box' && this.idle > 5) {
      g.save();
      g.globalAlpha = 0.45 + 0.35 * Math.sin(this.t * 4);
      const X = x0 + (this.cur + 0.5) * w,
        Y = y0 - 62;
      for (const d of [-1, 1]) arrow(g, [X + d * 30, Y], [X + d * 74, Y], { w: 5, col: '#ffe9c4', head: 14, seed: 2 });
      g.restore();
    }
  }
  // ---- the projector
  private booth(g: G) {
    const { W, H, tall, L } = this,
      [hx, hy, hw, hh] = L.house;
    wood(g, W, H, { col: '#3a463e', dark: 'rgba(8,16,12,.35)', light: 'rgba(220,240,210,.05)', boards: tall ? 7 : 6, seed: 44 });
    /* names on the wall */
    if (!tall) {
      words(g, 'REMEMBER:', 28, 420, { px: 20, col: '#cbb98a', rot: -0.03 });
      words(g, 'they are looking\nat YOU', 28, 446, { px: 19, col: '#cbb98a', rot: -0.03 });
    }
    lamplit(g, W, H, L.gate[0], L.gate[1], { r: tall ? 560 : 760, col: 'rgba(226,214,255,.4)', dark: 'rgba(5,6,8,.72)' });
    /* the lamphouse */
    shadow(g, hx + hw * 0.4, hy + hh * 0.7, hw * 0.75, hh * 0.8, 0.6);
    thing(
      g,
      [
        [hx, hy + 26],
        [hx + 26, hy],
        [W + 10, hy],
        [W + 10, H + 10],
        [hx, H + 10],
      ],
      '#23282a',
      {
        w: 4,
        soft: false,
        inside: () => {
          g.fillStyle = 'rgba(255,255,255,.035)';
          const r = rng(5);
          for (let i = 0; i < 900; i++) g.fillRect(hx + r() * (hw + 20), hy + r() * (hh + 20), r.r(1, 3), r.r(1, 2));
          const s = g.createLinearGradient(0, hy, 0, H);
          s.addColorStop(0, 'rgba(230,226,255,.2)');
          s.addColorStop(0.16, 'rgba(230,226,255,0)');
          s.addColorStop(1, 'rgba(0,0,0,.4)');
          g.fillStyle = s;
          g.fillRect(hx, hy, hw + 20, hh + 20);
        },
      },
    );
    for (let i = 0; i < (tall ? 5 : 8); i++) screw(g, hx + 40 + i * (tall ? 52 : 62), hy + 12, 4, i * 1.3);
    /* two rails of brass */
    const [gx, gy, , gh] = L.gate;
    for (const d of [-1, 1]) {
      const y = gy + d * (gh / 2 + 25);
      thing(g, box(-10, y - 6, W + 20, 12), '#b8924a', { w: 2.4, soft: false, inside: () => brushed(g, -10, y - 6, W + 20, 12, { col: '#c09a50' }) });
    }
    void gx;
  }
  private lantern(g: G) {
    const { L, tall, W, H } = this,
      [gx, gy, gw, gh, gd] = L.gate,
      lum = this.lum,
      x = gx + (this.car - 1) * gd,
      bw = gd + gw + 74,
      bh = gh + 38;
    /* the light behind everything */
    const c = g.createRadialGradient(gx, gy, 0, gx, gy, gw * 1.1);
    c.addColorStop(0, `rgba(250,246,255,${lum})`);
    c.addColorStop(0.5, `rgba(214,204,255,${0.6 * lum})`);
    c.addColorStop(1, 'rgba(120,100,220,0)');
    g.fillStyle = c;
    g.fillRect(gx - gw * 1.1, gy - gw * 1.1, gw * 2.2, gw * 2.2);
    /* the carrier: mahogany, two openings */
    this.bg.car ??= this.bake(bw, bh, (k) => {
      thing(
        k,
        [
          [2, 8],
          [8, 2],
          [bw - 8, 2],
          [bw - 2, 8],
          [bw - 2, bh - 8],
          [bw - 8, bh - 2],
          [8, bh - 2],
          [2, bh - 8],
        ],
        '#7a3420',
        {
          w: 3.4,
          soft: false,
          inside: () => {
            wood(k, bw, bh, { col: '#7e3a22', dark: 'rgba(40,8,2,.45)', light: 'rgba(255,190,140,.16)', seed: 15 });
            const s = k.createLinearGradient(0, 0, 0, bh);
            s.addColorStop(0, 'rgba(255,220,180,.35)');
            s.addColorStop(0.12, 'rgba(255,220,180,0)');
            s.addColorStop(1, 'rgba(20,4,0,.4)');
            k.fillStyle = s;
            k.fillRect(0, 0, bw, bh);
          },
        },
      );
      for (const i of [0, 1]) {
        const X = 37 + i * gd;
        k.save();
        k.globalCompositeOperation = 'destination-out';
        k.fillRect(X, 19, gw, gh);
        k.restore();
        ink(k, box(X - 3, 16, gw + 6, gh + 6), { w: 4.5, col: '#c9a24e', soft: false, close: true, wob: 0.3 });
        ink(k, box(X, 19, gw, gh), { w: 2, soft: false, close: true, wob: 0.3 });
        /* the other red dot */
        k.fillStyle = '#d8341f';
        k.beginPath();
        k.arc(X + gw + 1, 18, tall ? 8 : 9.5, 0, TAU);
        k.fill();
        k.strokeStyle = 'rgba(0,0,0,.6)';
        k.lineWidth = 1.6;
        k.stroke();
      }
      words(k, 'THIS WAY  >', 37 + gw + (gd - gw) / 2, bh / 2, { px: 13, font: OV, wt: 800, align: 'center', col: '#e8c890', rot: PI / 2, max: 300 });
      for (const X of [16, bw - 16]) for (const Y of [16, bh - 16]) screw(k, X, Y, 4.4, X + Y);
    });
    const left = x - gw / 2 - 37,
      top = gy - bh / 2;
    /* through the left opening one sees the wall */
    g.save();
    g.beginPath();
    g.rect(left + 37, top + 19, gw, gh);
    g.clip();
    g.fillStyle = `rgba(6,6,8,${0.75 * (1 - this.car)})`;
    g.fillRect(left, top, bw, bh);
    g.restore();
    if (this.seated) {
      g.save();
      g.beginPath();
      g.rect(left + 37, top + 19, gw, gh);
      g.clip();
      g.translate(x, gy);
      g.scale(gw / 366, gh / 266);
      this.slab(g, 0);
      if (this.car > 0.1) {
        /* light goes through it */
        g.globalCompositeOperation = 'overlay';
        const o = g.createRadialGradient(gd * (1 - this.car) * (366 / gw), 0, 0, gd * (1 - this.car) * (366 / gw), 0, 260);
        o.addColorStop(0, `rgba(255,252,240,${0.95 * lum})`);
        o.addColorStop(1, 'rgba(180,160,255,0)');
        g.fillStyle = o;
        g.fillRect(-200, -150, 400, 300);
      }
      g.restore();
    }
    shadow(g, left + bw / 2, top + bh + 6, bw * 0.5, 16, 0.5);
    g.drawImage(this.bg.car, left, top, bw, bh);
    /* a handle to push it by */
    g.fillStyle = '#5a4a24';
    g.fillRect(left - 16, gy - 5, 20, 10);
    thing(g, ring(left - 22, gy, tall ? 11 : 14, tall ? 11 : 14, 12), '#d0aa58', { w: 2.6 });
    /* what Reino wrote */
    const [nx, ny, nw, nh] = L.note;
    this.bg.note ??= this.bake(nw + 30, nh + 30, (k) =>
      sheet(k, 10, 10, nw, nh, { rot: -0.04, seed: 13, col: '#e9dab4' }, (p) => {
        ink(p, box(16, 14, 44, 32), { w: 2.8, col: '#22304c', soft: false, close: true });
        ink(p, box(nw - 60, 14, 44, 32), { w: 2.8, col: '#22304c', soft: false, close: true });
        for (const X of [58, nw - 18]) (p.beginPath(), (p.fillStyle = '#d8341f'), p.arc(X, 16, 6.5, 0, TAU), p.fill());
        arrow(p, [64, 30], [nw - 66, 30], { w: 2.8, head: 8, col: '#22304c' });
        words(p, 'DOT to DOT', nw / 2, 74, { px: 21, align: 'center', col: RED });
      }),
    );
    g.drawImage(this.bg.note, nx - 10, ny - 10, nw + 30, nh + 30);
    /* push here */
    if (this.st === 'push' && this.carTo === 0 && this.at > 0.4) {
      g.save();
      g.globalAlpha = 0.6 + 0.35 * Math.sin(this.t * 5);
      const y = gy + bh / 2 + (tall ? 20 : 24);
      arrow(g, [left + 20, y], [left + gd * 0.8, y], { w: 6, col: '#ffe9c4', head: 18, seed: 3 });
      g.restore();
    }
    void W;
    void H;
  }
  /** the round window of the lamp, next to whatever she is doing */
  private eye(g: G) {
    const a = this.o.arc!,
      [x, y, R] = this.portAt(),
      far = a.lit ? smooth(1.25, 1.75, a.gap) : 1;
    shadow(g, x + 5, y + 9, R * 1.3, R * 1.3, 0.5);
    thing(g, ring(x, y, R * 1.17, R * 1.17, 20), '#c49a4e', { w: 2.8 });
    porthole(g, a, x, y, R, { u: R * 0.5 });
    ink(g, ring(x, y, R, R, 20), { w: 2.6, close: true });
    if (far > 0.05) {
      /* it wants something */
      g.save();
      g.globalAlpha = far * (0.65 + 0.35 * Math.sin(this.t * 9));
      ink(g, ring(x, y, R * 1.32, R * 1.32, 20), { w: 5, col: '#ff5a34', close: true, wob: 1.6 });
      for (const d of [-1, 1])
        arrow(g, [x + d * R * 1.05, y + R * 0.62], [x + d * R * 0.32, y + R * 0.62], { w: 4.5, col: '#ffe9c4', head: 11, seed: 3 });
      g.restore();
    }
  }
  // ---- through the window
  private window(g: G, x: number, y: number, w: number, h: number, z: number) {
    const f = lerp(this.tall ? 8 : 12, 14, z),
      lum = this.lum,
      sw = Math.min(w * 0.9, h * (this.tall ? 0.6 : 0.62) * (4 / 3)),
      sh = sw * 0.75,
      sx = x + (w - sw) / 2,
      sy = y + h * 0.055;
    shadow(g, x + w / 2 + 6, y + h / 2 + 14, w * 0.62, h * 0.66, 0.5);
    g.save();
    g.beginPath();
    g.roundRect(x, y, w, h, 16);
    g.clip();
    /* closer to the people, who are what this is about */
    const dp = 1 + (this.tall ? 0.1 : 0.52) * smooth(0, 1, this.dip);
    g.translate(x + w / 2, y + h);
    g.scale(dp, dp);
    g.translate(-x - w / 2, -y - h);
    /* what comes back from the screen */
    const on = clamp((this.car < 0.75 ? 1 - this.car * 0.6 : 0.78) * lum),
      b = g.createLinearGradient(0, y, 0, y + h);
    b.addColorStop(0, '#120809');
    b.addColorStop(1, '#1c0d0f');
    g.fillStyle = b;
    g.fillRect(x, y, w, h);
    /* the curtain, gathered on both sides */
    for (const d of [-1, 1])
      for (let i = 0; i < 9; i++) {
        const cw = (w - sw) / 2 / 6.5,
          X = d < 0 ? x + i * cw : x + w - (i + 1) * cw,
          q = g.createLinearGradient(X, 0, X + cw, 0),
          l = 0.25 + 0.75 * on;
        q.addColorStop(0, `rgb(${46 * l},${11 * l},${16 * l})`);
        q.addColorStop(0.45, `rgb(${128 * l},${30 * l},${36 * l})`);
        q.addColorStop(1, `rgb(${34 * l},${8 * l},${12 * l})`);
        if (i > 6) continue;
        g.fillStyle = q;
        g.fillRect(X, y, cw + 1, h);
      }
    g.fillStyle = `rgba(150,40,44,${0.25 + 0.4 * on})`;
    g.fillRect(x, y, w, h * 0.035);
    /* the light that falls from it into the house */
    const s = g.createRadialGradient(x + w / 2, sy + sh * 0.6, 0, x + w / 2, sy + sh * 0.6, w * 0.62);
    s.addColorStop(0, `rgba(226,226,255,${0.2 * on})`);
    s.addColorStop(1, 'rgba(180,180,255,0)');
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = s;
    g.fillRect(x, y, w, h);
    g.globalCompositeOperation = 'source-over';
    /* the screen */
    g.fillStyle = '#060507';
    g.fillRect(sx - 7, sy - 7, sw + 14, sh + 14);
    this.screen(g, sx, sy, sw, sh, lum);
    this.house.paint(g, x, y, w, h, on);
    /* the beam over their heads, and the dust in it */
    g.globalCompositeOperation = 'lighter';
    const bx = x + w * 0.5,
      by = y + h * 1.02,
      m = g.createLinearGradient(0, by, 0, sy + sh * 0.5);
    m.addColorStop(0, `rgba(236,232,255,${0.2 * on})`);
    m.addColorStop(0.45, `rgba(236,232,255,${0.06 * on})`);
    m.addColorStop(1, 'rgba(236,232,255,0)');
    g.fillStyle = m;
    g.beginPath();
    g.moveTo(bx - 5, by);
    g.lineTo(sx, sy);
    g.lineTo(sx + sw, sy);
    g.lineTo(bx + 5, by);
    g.fill();
    for (let i = 0; i < 24; i++) {
      const q = (i * 0.137 + this.t * (0.012 + 0.006 * (i % 4))) % 1,
        X = lerp(bx, sx + sw * ((i * 0.381) % 1), q),
        Y = lerp(by, sy + sh * 0.3, q);
      g.fillStyle = `rgba(255,248,230,${0.5 * on * Math.sin(q * PI) * (0.5 + 0.5 * Math.sin(this.t * 3 + i * 2))})`;
      g.fillRect(X, Y, 1.6, 1.6);
    }
    g.globalCompositeOperation = 'source-over';
    g.setTransform(this.q, 0, 0, this.q, 0, 0);
    g.translate((1 - this.cam) * this.W, 0);
    /* old glass */
    const gl = g.createLinearGradient(x, y, x + w * 0.7, y + h);
    gl.addColorStop(0, 'rgba(210,230,230,.1)');
    gl.addColorStop(0.24, 'rgba(210,230,230,.02)');
    gl.addColorStop(0.241, 'rgba(210,230,230,.055)');
    gl.addColorStop(0.36, 'rgba(210,230,230,0)');
    g.fillStyle = gl;
    g.fillRect(x, y, w, h);
    g.restore();
    /* its frame */
    g.save();
    g.lineWidth = f;
    g.strokeStyle = '#4c5650';
    g.beginPath();
    g.roundRect(x, y, w, h, 16);
    g.stroke();
    g.lineWidth = 2.6;
    g.strokeStyle = INK;
    for (const d of [-f / 2, f / 2]) (g.beginPath(), g.roundRect(x - d, y - d, w + 2 * d, h + 2 * d, 16 + d), g.stroke());
    g.restore();
    for (const [a, c] of [
      [0.02, 0],
      [0.98, 0],
      [0.02, 1],
      [0.98, 1],
    ])
      screw(g, x + w * a, y + h * c, 4, a * 9 + c);
  }
  private screen(g: G, x: number, y: number, w: number, h: number, lum: number) {
    const u = 1.31,
      off = this.car * u,
      k = clamp(lum);
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.fillStyle = '#0b0a0d';
    g.fillRect(x, y, w, h);
    g.globalAlpha = k;
    /* the carrier goes to the right, so everything here goes to the left */
    if (off < 1) {
      g.fillStyle = '#f3eee2';
      g.fillRect(x - off * w, y, w, h);
    }
    if (this.onScreen && off > u - 1 && this.car > 0) g.drawImage(this.onScreen, x + (u - off) * w, y, w, h);
    g.globalAlpha = 1;
    /* as big as a house */
    if (this.hand > 0) {
      const q = smooth(0, 0.3, 1 - this.hand) * smooth(0, 0.3, this.hand);
      g.save();
      g.translate(x + w * 0.1 * (1 - q), y - h * 1.05 * (1 - q));
      g.scale(w / 210, h / 158);
      this.shade(g);
      g.restore();
    }
    const v = g.createRadialGradient(x + w / 2, y + h / 2, h * 0.3, x + w / 2, y + h / 2, w * 0.72);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(10,6,16,.42)');
    g.fillStyle = v;
    g.fillRect(x, y, w, h);
    g.restore();
  }
  /** her hand between the lamp and the lens, on a screen of 210 by 158: it comes down from the top, and there is a plaster on the thumb */
  private shade(g: G) {
    g.fillStyle = '#150d0c';
    const f = (x: number, y: number, a: number, l: number, w: number) => {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.beginPath();
      g.moveTo(-w * 0.55, -30);
      g.quadraticCurveTo(-w * 0.42, l * 0.3, -w * 0.5, l * 0.52);
      g.quadraticCurveTo(-w * 0.42, l * 0.7, -w * 0.43, l * 0.82);
      g.quadraticCurveTo(-w * 0.36, l, 0, l);
      g.quadraticCurveTo(w * 0.36, l, w * 0.43, l * 0.82);
      g.quadraticCurveTo(w * 0.42, l * 0.7, w * 0.5, l * 0.52);
      g.quadraticCurveTo(w * 0.42, l * 0.3, w * 0.55, -30);
      g.fill();
      g.restore();
    };
    g.beginPath();
    g.moveTo(96, -170);
    g.lineTo(88, -30);
    g.quadraticCurveTo(66, 20, 88, 56);
    g.quadraticCurveTo(140, 84, 190, 46);
    g.quadraticCurveTo(206, 10, 186, -40);
    g.lineTo(184, -170);
    g.fill();
    f(104, 48, 0.2, 74, 27);
    f(130, 54, 0.05, 84, 28);
    f(156, 48, -0.1, 76, 27);
    f(181, 34, -0.3, 58, 24);
    f(84, 14, 0.86, 92, 34);
    g.save();
    g.translate(84, 14);
    g.rotate(0.86);
    /* light comes through it a little, as through all plasters */
    g.fillStyle = '#7d5638';
    g.fillRect(-18, 36, 36, 25);
    g.fillStyle = '#4d3222';
    g.fillRect(-8, 36, 16, 25);
    g.fillStyle = '#150d0c';
    for (const y of [40, 48, 56]) for (const x of [-14, 13]) g.fillRect(x, y, 2, 2);
    g.restore();
  }
}
/** what is written on the edge of each */
const NAMES: Record<string, string> = {
  hats: 'HATS',
  intermission: 'INTERM.',
  quiet: 'TALKING',
  seats: 'SEATS',
  children: 'CHILDREN',
  popcorn: 'POPCORN',
  crying: 'CRYING',
  villain: 'VILLAIN',
  before: 'SPOILERS',
  boots: 'MUD',
  backrow: 'BACK ROW',
  glove: 'GLOVE',
  dishes: 'DISHES',
  fire: 'FIRE',
  broken: 'BROKEN',
  heat: 'HEATING',
  organ: 'ORGAN',
  feet: 'FEET',
  newsreel: 'NEWSREEL',
  thanks: 'LAST ONE',
};
