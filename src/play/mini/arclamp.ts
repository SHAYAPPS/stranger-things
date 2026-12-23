// JUNE. The carbon arc in the old Lyric's projector: throw the switch, touch the rods, draw them apart, keep them on the marks while they burn away.
// A real light, so the moths come. When they have come, it burns well.
import { E, settings } from '../../core/engine';
import { A, type Loop } from '../../core/audio';
import { smooth, wrapA } from '../../core/util';
import {
  bump,
  Bench,
  arrow,
  box,
  brushed,
  clamp,
  damp,
  glow,
  hatch,
  ink,
  lamplit,
  lerp,
  moth,
  Needle,
  noise2,
  on,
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
  CAP,
  CP,
  INK,
  OV,
  PI,
  RED,
  TAU,
  type G,
  type Pts,
} from './bench';
export type ArcEvent = 'touch' | 'strike' | 'out' | 'stick' | 'free';
/**
 * The lamp itself, without a picture: two rods, a gap, a light. It can go on burning in another game (`Slides({ arc })`) or drive a lamp of the scene:
 * call `step(dt, turn)` every frame, and read `light` (0..1).
 */
export class Arc {
  power = false;
  lit = false;
  /** between the tips: 0 they touch, 1 they are on the marks, above 2.4 the arc breaks */
  gap = 1.9;
  /** 0..1, how hot the tips are. A cold arc breaks sooner */
  hot = 0;
  /** 0..1, what comes out of the lens at this moment */
  light = 0;
  stuck = false;
  strikes = 0;
  outs = 0;
  sticks = 0;
  /** sparks, 1 at the moment of a strike */
  flash = 0;
  t = 0;
  on: ((e: ArcEvent) => void) | null = null;
  private touch = 0;
  private pull = 0;
  constructor(
    /** how fast the rods burn away: 1 needs a touch of the knob every four seconds */
    public burn = 1,
  ) {}
  /** already burning, and on the marks */
  warm() {
    this.power = this.lit = true;
    this.hot = this.light = this.gap = 1;
    return this;
  }
  /** how far it can be drawn before it breaks. It forgives those who have failed twice */
  get reach() {
    return lerp(1.42, 2.55, this.hot) + Math.min(0.6, Math.max(0, this.outs - 1) * 0.2);
  }
  out() {
    if (!this.lit) return;
    this.lit = false;
    this.outs++;
    this.on?.('out');
  }
  /** `turn`: apart is positive, in gaps */
  step(dt: number, turn = 0) {
    this.t += dt;
    if (this.stuck) {
      this.pull += Math.max(0, turn);
      if (this.pull > 0.42) {
        this.stuck = false;
        this.gap = 0.5;
        this.on?.('free');
      }
    } else {
      const was = this.gap;
      this.gap = clamp(this.gap + turn, 0, 3.4);
      if (this.gap <= 0.015) {
        if (was > 0.015) this.on?.('touch');
        if (this.power && !this.lit) {
          this.lit = true;
          this.strikes++;
          this.flash = 1;
          this.on?.('strike');
        }
      }
    }
    if (this.lit) {
      this.gap += this.stuck ? 0 : 0.083 * this.burn * dt * (0.3 + 0.7 * this.hot);
      if (this.gap <= 0.015) {
        this.touch += dt;
        if (this.touch > 1.3 && !this.stuck) {
          this.stuck = true;
          this.sticks++;
          this.pull = 0;
          this.on?.('stick');
        }
      } else if (!this.stuck) this.touch = 0;
      this.hot = clamp(this.hot + dt / 2.8);
      if (this.gap > this.reach) this.out();
    } else this.hot = damp(this.hot, 0, 0.5, dt);
    this.flash = damp(this.flash, 0, 5, dt);
    const g = this.gap,
      w = this.wild,
      /* it flickers; for people who do not want flashes it only breathes */
      fl = 1 - w * (settings.flash ? 0.12 + 0.62 * noise2(this.t * 13, 3) : 0.3 + 0.2 * noise2(this.t * 1.5, 3)),
      q = g < 0.02 ? 0.3 : g < 0.8 ? lerp(0.34, 1, smooth(0.02, 0.72, g)) : lerp(1, 0.46, smooth(1.3, 2.4, g));
    this.light = damp(
      this.light,
      this.lit ? q * lerp(0.42, 1, this.hot) * fl + this.flash * (settings.flash ? 0.5 : 0.1) : 0,
      this.lit ? (settings.flash ? 16 : 5) : 7,
      dt,
    );
  }
  /** 0..1, how restless the flame is: too far apart, or too close */
  get wild() {
    return this.lit ? clamp(0.8 * smooth(1.35, 2.3, this.gap) + 0.55 * smooth(0.55, 0.05, this.gap)) : 0;
  }
  /** where projectionists want it */
  get good() {
    return this.lit && this.gap > 0.66 && this.gap < 1.42 && this.hot > 0.6;
  }
}
/** what you see through the dark glass. `u` is the distance between the marks in pixels */
export function porthole(g: G, a: Arc, x: number, y: number, R: number, o: { u?: number; marks?: boolean; hint?: number } = {}) {
  const u = o.u ?? R * 0.42,
    lx = x - (a.gap * u) / 2,
    rx = x + (a.gap * u) / 2,
    L = a.light,
    t = a.t,
    h = a.hot;
  g.save();
  g.beginPath();
  g.arc(x, y, R, 0, TAU);
  g.clip();
  const b = g.createRadialGradient(x, y, 0, x, y, R);
  b.addColorStop(0, `rgb(${22 + 120 * L},${14 + 96 * L},${30 + 160 * L})`);
  b.addColorStop(0.45, `rgb(${15 + 40 * L},${10 + 22 * L},${24 + 72 * L})`);
  b.addColorStop(1, '#08060d');
  g.fillStyle = b;
  g.fillRect(x - R, y - R, R * 2, R * 2);
  // ---- the rods: the thin one from the left and below, the fat one straight from the right
  const rod = (tip: number, dir: number, w: number, ang: number, cup: boolean) => {
    g.save();
    g.translate(tip, y);
    g.rotate(ang);
    g.scale(dir, 1);
    const pts: Pts = cup
      ? [
          [5, 0],
          [0, -w * 0.42],
          [8, -w / 2],
          [R * 2, -w / 2],
          [R * 2, w / 2],
          [8, w / 2],
          [0, w * 0.42],
        ]
      : [
          [0, -w * 0.12],
          [w * 1.3, -w / 2],
          [R * 2, -w / 2],
          [R * 2, w / 2],
          [w * 1.3, w / 2],
          [0, w * 0.12],
        ];
    const c = g.createLinearGradient(0, -w / 2, 0, w / 2);
    c.addColorStop(0, '#8f5a3c');
    c.addColorStop(0.3, '#c98a5e');
    c.addColorStop(0.55, '#6d3f28');
    c.addColorStop(1, '#2a1712');
    trace(g, pts);
    g.fillStyle = c;
    g.fill();
    /* bare carbon near the end, where the copper has burned off */
    const k = g.createLinearGradient(0, 0, w * 3.2, 0);
    k.addColorStop(0, '#17141a');
    k.addColorStop(0.55, 'rgba(28,22,26,.92)');
    k.addColorStop(1, 'rgba(28,22,26,0)');
    g.fillStyle = k;
    g.fill();
    if (h > 0.01) {
      const n = w * (cup ? 2.1 : 2.8) * (0.4 + 0.6 * h),
        f = g.createLinearGradient(0, 0, n, 0);
      f.addColorStop(0, `rgba(255,${Math.round(200 + 50 * L)},${Math.round(120 + 130 * L)},${Math.min(1, h * 1.3)})`);
      f.addColorStop(0.28, `rgba(255,${Math.round(110 + 70 * L)},40,${0.9 * h})`);
      f.addColorStop(0.62, `rgba(170,34,12,${0.6 * h})`);
      f.addColorStop(1, 'rgba(90,10,4,0)');
      g.fillStyle = f;
      g.fill();
    }
    g.strokeStyle = 'rgba(6,3,6,.85)';
    g.lineWidth = Math.max(1, R * 0.012);
    g.stroke();
    /* light along its edge */
    g.strokeStyle = `rgba(210,200,255,${0.1 + 0.5 * L})`;
    g.lineWidth = Math.max(1, R * 0.012);
    g.beginPath();
    g.moveTo(w * 1.3, -w / 2 + 1.5);
    g.lineTo(R * 1.2, -w / 2 + 1.5);
    g.stroke();
    g.restore();
  };
  rod(lx, -1, R * 0.15, -0.2, false);
  rod(rx, 1, R * 0.22, 0, true);
  // ---- the arc between them
  if (a.lit || a.flash > 0.02) {
    const w = a.wild,
      far = smooth(1.3, 2.4, a.gap),
      near = smooth(0.6, 0.1, a.gap),
      j = (n: number) => (noise2(t * (14 + 10 * w), n) - 0.5) * 2,
      up = u * (0.14 + 0.62 * far) * (1 + 0.5 * w * j(1)),
      mx = (lx + rx) / 2 + j(2) * u * 0.14 * w,
      th = Math.max(R * 0.03, u * lerp(0.17, 0.07, far) * (0.7 + 0.5 * L)),
      V = a.lit ? Math.max(L, 0.62) : L;
    g.globalCompositeOperation = 'lighter';
    /* the tail, which is only hot air and always goes up */
    for (let i = 0; i < 3; i++) {
      const H = R * (0.42 + 0.3 * far + 0.1 * i) * (0.85 + 0.3 * noise2(t * 5, i * 7)) * (0.35 + 0.65 * V),
        sx = mx + (i - 1) * u * 0.12,
        q = g.createLinearGradient(0, y, 0, y - H);
      q.addColorStop(0, `rgba(255,214,150,${0.32 * V})`);
      q.addColorStop(0.5, `rgba(255,140,60,${(0.18 + 0.2 * far) * V})`);
      q.addColorStop(1, 'rgba(255,90,30,0)');
      g.fillStyle = q;
      g.beginPath();
      g.moveTo(sx - th * 1.1, y);
      g.quadraticCurveTo(sx - th * 0.7 + j(i + 4) * 9, y - H * 0.5, sx + j(i + 9) * R * 0.09, y - H);
      g.quadraticCurveTo(sx + th * 0.8 + j(i + 5) * 9, y - H * 0.5, sx + th * 1.1, y);
      g.fill();
    }
    const glow = g.createRadialGradient(mx, y - up * 0.5, 0, mx, y - up * 0.5, R * (0.35 + 0.65 * L));
    glow.addColorStop(0, `rgba(${near > 0.4 ? '255,226,170' : '226,230,255'},${0.62 * L})`);
    glow.addColorStop(0.2, `rgba(${far > 0.4 ? '170,140,255' : '176,178,255'},${0.36 * L})`);
    glow.addColorStop(0.6, `rgba(110,84,230,${0.2 * L})`);
    glow.addColorStop(1, 'rgba(70,40,190,0)');
    g.fillStyle = glow;
    g.fillRect(x - R, y - R, R * 2, R * 2);
    g.lineCap = 'round';
    for (const [k, c, al] of [
      [2.6, far > 0.35 ? '#7a4cff' : '#8f7cff', 0.3],
      [1.5, far > 0.35 ? '#a98cff' : '#cfd0ff', 0.65],
      [0.75, '#ffffff', 1],
    ] as [number, string, number][]) {
      g.strokeStyle = c;
      g.globalAlpha = al * clamp(V * 1.4 + a.flash);
      g.lineWidth = th * k;
      g.beginPath();
      g.moveTo(lx, y);
      g.bezierCurveTo(lx + a.gap * u * 0.2, y - up * 1.3 + j(6) * 5 * w, rx - a.gap * u * 0.2, y - up * 1.3 + j(7) * 5 * w, rx + 2, y - R * 0.01);
      g.stroke();
    }
    g.globalAlpha = 1;
    if (near > 0.2 || a.flash > 0.1) {
      /* it spits */
      const n = Math.round(14 * Math.max(near, a.flash));
      g.strokeStyle = '#ffd79a';
      g.lineWidth = Math.max(1, R * 0.014);
      for (let i = 0; i < n; i++) {
        const q = (t * 2.3 + i * 0.37) % 1,
          an = noise2(i * 5.1, Math.floor(t * 2.3 + i * 0.37)) * TAU * 1.4,
          d = R * (0.1 + 0.7 * q);
        g.globalAlpha = (1 - q) * 0.9;
        g.beginPath();
        g.moveTo(mx + Math.cos(an) * d, y + Math.sin(an) * d + q * q * R * 0.3);
        g.lineTo(mx + Math.cos(an) * (d + R * 0.07), y + Math.sin(an) * (d + R * 0.07) + q * q * R * 0.34);
        g.stroke();
      }
      g.globalAlpha = 1;
    }
    g.globalCompositeOperation = 'source-over';
  }
  // ---- the glass: scratches, and the marks somebody drew on it in 1933
  if (o.marks !== false) {
    for (const s of [-1, 1]) {
      const X = x + (s * u) / 2;
      ink(
        g,
        [
          [X, y - R * 0.44],
          [X + 1, y - R * 0.3],
          [X - 0.5, y - R * 0.15],
        ],
        { w: R * 0.045, col: '#f0452a', seed: 3 + s, taper: 1 },
      );
      ink(
        g,
        [
          [X, y + R * 0.16],
          [X - 1, y + R * 0.3],
          [X + 0.6, y + R * 0.44],
        ],
        { w: R * 0.045, col: '#f0452a', seed: 6 + s, taper: 1 },
      );
    }
  }
  const s = g.createLinearGradient(x - R, y - R, x + R * 0.6, y + R * 0.4);
  s.addColorStop(0, 'rgba(255,240,214,.17)');
  s.addColorStop(0.3, 'rgba(255,240,214,.03)');
  s.addColorStop(0.301, 'rgba(255,240,214,.08)');
  s.addColorStop(0.42, 'rgba(255,240,214,0)');
  g.fillStyle = s;
  g.fillRect(x - R, y - R, R * 2, R * 2);
  g.restore();
}
export interface ArcOpts {
  /** 'strike' lights it from cold; 'keep' it burns already; 'out' pull the rods apart until it breaks */
  mode?: 'strike' | 'keep' | 'out';
  /** how many moths have to come before it is over (each takes about two seconds of good light) */
  moths?: number;
  /** how fast the rods burn away */
  burn?: number;
  /** a lamp of the scene, which goes on burning afterwards */
  arc?: Arc;
  /** cast into the metal, and on the tape over it */
  plate?: string;
  plaster?: string;
  /** on the tape under the glass */
  note?: string;
  /** `out`: somebody tall stands before the screen down there, and turns round */
  usher?: boolean;
  onSwitch?: () => void;
  onStrike?: (n: number) => void;
  onOut?: (n: number) => void;
  /** the shutter is open and the beam goes down */
  onBeam?: () => void;
  /** the n-th moth has come. The first one sits down on the glass */
  onMoth?: (n: number) => void;
  /** a moth flies through the beam: down there it is as big as a house */
  onShadow?: () => void;
  /** `out`: how far the arc has been stretched, 0..1, every step */
  onStretch?: (k: number) => void;
}
export interface ArcOut {
  /** how often the rods were struck */
  tries: number;
  outs: number;
  sticks: number;
  /** 0..1: how much of the time it burned the way it should */
  steady: number;
  moths: number;
  /** flicked the moth off the glass */
  flicked: number;
  secs: number;
}
interface Fly {
  x: number;
  y: number;
  a: number;
  s: number;
  /** where it is going to sit, or null while it flies about */
  to: number[];
  sit: boolean;
  glass: boolean;
  ph: number;
  gone: boolean;
  t: number;
}
type Spot = { x: number; y: number; r: number };
const BURNS = ['The rods burn away all the time. Keep both points on the marks.', 'A moth on the glass? Shoo it away. Gently.'];
export class ArcLamp extends Bench<ArcOut> {
  st: 'off' | 'strike' | 'burn' | 'open' | 'beam' | 'out' | 'dark' = 'off';
  arc: Arc;
  /** the knob */ ang = 0;
  sw = 1;
  /** the shutter */ sh = 0;
  flies: Fly[] = [];
  out_: ArcOut = { tries: 0, outs: 0, sticks: 0, steady: 0, moths: 0, flicked: 0, secs: 0 };
  sim = false;
  private lay: { body: number[]; hole: number[]; knob: Spot; sw: Spot; dial: number[]; snout: Spot; win: number[]; note: number[]; plate: number[] };
  private art!: { back: HTMLCanvasElement; knob: HTMLCanvasElement; win: HTMLCanvasElement };
  private turn = 0;
  private la = 0;
  private on = false;
  private idle = 0;
  private warm = 0;
  private next = 0;
  private lit = 0;
  private all = 0;
  private flick = 0;
  private tick_ = 0;
  private big = -1;
  private bigs = 0;
  private smoke = 0;
  private dark = 0;
  private amps = new Needle(70, 7);
  private hum!: Loop;
  private buzz!: Loop;
  private spit!: Loop;
  constructor(public o: ArcOpts = {}) {
    super();
    const t = this.tall;
    this.arc = o.arc ?? new Arc(o.burn ?? 1);
    if (o.burn) this.arc.burn = o.burn;
    this.lay = t
      ? {
          body: [10, 192, 440, 516],
          hole: [214, 412, 122],
          knob: { x: 336, y: 618, r: 62 },
          sw: { x: 104, y: 606, r: 74 },
          dial: [66, 268, 40],
          snout: { x: 412, y: 412, r: 60 },
          win: [252, 22, 190, 146],
          note: [14, 20, 222, 148],
          plate: [276, 224],
        }
      : {
          body: [28, 44, 640, 520],
          hole: [306, 272, 146],
          knob: { x: 552, y: 440, r: 66 },
          sw: { x: 104, y: 446, r: 84 },
          dial: [94, 172, 50],
          snout: { x: 694, y: 272, r: 74 },
          win: [764, 184, 172, 150],
          note: [706, 22, 236, 140],
          plate: [552, 142],
        };
    if (o.mode === 'keep' || o.mode === 'out') {
      if (!this.arc.lit) this.arc.warm();
      this.sw = 0;
      this.sh = 1;
      this.st = o.mode === 'out' ? 'out' : 'beam';
    } else if (this.arc.power) {
      this.sw = 0;
      this.st = this.arc.lit ? 'burn' : 'strike';
    }
    this.arc.on = (e) => this.event(e);
  }
  // ---- what happens
  start() {
    this.prepare();
    this.hum = this.loop('hum', { v: 0 });
    this.buzz = this.loop('tube', { v: 0 });
    this.spit = this.loop('static', { v: 0 });
    this.keys(
      [
        ['A+D', 'Rods together, apart'],
        ['use', 'Switch'],
      ],
      [
        ['Drag', 'Turn the knob'],
        ['Tap', 'The rest'],
      ],
      [
        ['Left stick', 'Rods together, apart'],
        ['use', 'Switch'],
      ],
      this.o.mode === 'out'
        ? ['Keep pulling them apart. Sooner or later it has to let go.']
        : this.o.mode === 'keep'
          ? BURNS
          : ['The switch first. Then the two rods have to touch.', 'When they spit, pull them apart. A little, not a lot.'],
    );
    if (this.o.mode === 'out') for (let i = 0; i < (this.o.moths ?? 5); i++) this.come(true);
    if (this.o.mode === 'keep') this.next = 1.4;
  }
  stop() {
    this.arc.on = null;
    super.stop();
  }
  auto() {
    this.sim = true;
  }
  private event(e: ArcEvent) {
    const o = this.out_;
    if (e === 'touch') snd.tick({ v: 1, r: 0.7 });
    if (e === 'strike') {
      o.tries++;
      bump(30, 0.7);
      A.sfx('zap', { v: 0.9 });
      snd.thump({ v: 1, r: 1.4 });
      E.shake = Math.max(E.shake, 0.08);
      this.idle = 0;
      this.o.onStrike?.(o.tries);
      if (this.st === 'strike') ((this.st = 'burn'), (this.warm = 0));
    }
    if (e === 'stick') {
      o.sticks++;
      snd.clunk({ v: 0.35, r: 1.6 });
      this.idle = 9;
    }
    if (e === 'free') {
      snd.knock({ v: 0.9, r: 1.7 });
      A.sfx('zap', { v: 0.4, r: 1.3 });
      this.ang += 0.5;
    }
    if (e === 'out') {
      this.smoke = 1;
      on({ v: 1, rev: 0.4 }, (d, t) => A.osc(d, t, 430, 0.95, 0.1, { w: 'sawtooth', to: 38 }));
      snd.pluck({ v: 0.7, hz: 190, len: 0.5 });
      if (this.st === 'out') {
        this.st = 'dark';
        this.dark = 0;
        this.o.onOut?.(1);
        return;
      }
      o.outs++;
      this.o.onOut?.(o.outs);
      if (this.st === 'burn') this.st = 'strike';
      /* no light, no moths */
      for (const f of this.flies) this.leave(f);
      o.moths = 0;
    }
  }
  /** a moth has seen it */
  private come(there = false) {
    const n = this.flies.filter((f) => !f.gone).length,
      [hx, hy, R] = this.lay.hole,
      [bx, by, bw] = this.lay.body,
      r = rng(n * 7 + 3),
      first = n === 0 && !this.flies.some((f) => f.glass),
      a = r.r(-2.7, 0.5),
      to = first
        ? [hx + R * 0.06, hy - R * 0.02]
        : n % 2
          ? [hx + Math.cos(a) * (R + 40), hy + Math.sin(a) * (R + 38)]
          : [bx + bw * r.r(0.25, 0.8), by + r.r(16, 40)],
      f: Fly = {
        x: there ? to[0] : this.W * (0.55 + 0.4 * r()),
        y: there ? to[1] : this.H + 30,
        a: r() * TAU,
        s: first ? 1.9 : r.r(0.85, 1.25),
        to,
        sit: there,
        glass: first && !there,
        ph: r() * 9,
        gone: false,
        t: 0,
      };
    this.flies.push(f);
  }
  private leave(f: Fly) {
    if (f.gone) return;
    f.gone = true;
    f.sit = false;
    f.t = 0;
    f.to = [f.x < this.W / 2 ? -60 : this.W + 60, -80 - 60 * Math.sin(f.ph)];
  }
  private get onGlass() {
    return this.flies.find((f) => f.glass && f.sit && !f.gone);
  }
  private shoo() {
    const f = this.onGlass;
    if (!f) return;
    f.sit = false;
    f.glass = false;
    f.t = 0;
    const [x, y, R] = this.lay.hole;
    f.to = [x - R * 0.82, y - R * 1.02];
    f.s = 1.25;
    this.out_.flicked++;
    this.flick = 1;
    snd.tick({ v: 0.8, r: 0.6 });
    A.sfx('moth', { v: 0.6 });
    this.shade();
  }
  /** one of them flies through the beam */
  private shade() {
    if (this.sh < 0.5 || this.big >= 0 || this.bigs > 1) return;
    this.big = 0;
    this.bigs++;
    A.sfx('moth', { v: 0.5, r: 0.45 });
    this.o.onShadow?.();
  }
  play(dt: number) {
    const i = E.input,
      a = this.arc,
      L = this.lay,
      key = i.hit.has('use'),
      tap = this.click && !i.locked,
      on = (s: { x: number; y: number; r: number }) => key || (tap && Math.hypot(this.cx - s.x, this.cy - s.y) < s.r);
    // ---- the hand on the knob
    let turn = 0;
    if (!this.sim) {
      if (i.locked) turn += this.dx / 190;
      else if (this.held) {
        const kx = this.cx - L.knob.x,
          ky = this.cy - L.knob.y,
          an = Math.atan2(ky, kx),
          near = Math.hypot(kx, ky) < L.knob.r * 1.9 && Math.hypot(kx, ky) > 12;
        if (near && this.on) turn += (wrapA(an - this.la) / TAU) * 1.7;
        else if (!near) turn += this.dx / 190;
        this.on = near;
        this.la = an;
      } else this.on = false;
      turn -= i.wheel * 0.05;
      /* a stick or a key starts gently, for the fine work */
      const m = this.move[0];
      this.turn = Math.abs(m) > 0.15 ? clamp(this.turn + dt * 1.5, 0.28, 1.15) : 0.28;
      turn += m * this.turn * dt;
    } else turn = this.bot_(dt);
    turn = clamp(turn, -0.16, 0.16);
    if (this.st === 'out') turn = this.stretch(turn, dt);
    a.step(dt, this.st === 'off' ? 0 : turn);
    if (this.st === 'off') turn *= 0.35;
    this.ang += turn * 3.4 * (a.stuck ? 0.25 : 1);
    this.tick_ += Math.abs(turn);
    if (this.tick_ > 0.075) {
      this.tick_ = 0;
      snd.tick({ v: 0.32, r: 0.62 + 0.12 * a.gap });
    }
    this.idle = Math.abs(turn) > 0.002 ? Math.min(this.idle, 1.4) : this.idle + dt;
    // ---- the rest of it
    this.sw = damp(this.sw, a.power ? 0 : 1, 22, dt);
    this.sh = damp(this.sh, this.st === 'beam' || this.st === 'out' ? 1 : this.st === 'dark' ? this.sh : 0, 13, dt);
    if (this.st === 'off' && on(L.sw)) this.power();
    else if (this.st === 'burn') {
      this.warm = a.good ? this.warm + dt : Math.max(0, this.warm - dt * 0.5);
      if (this.warm > 1.7) {
        this.st = 'open';
        this.keys(
          [
            ['A+D', 'Keep them on the marks'],
            ['use', 'Shutter'],
          ],
          [['Tap', 'Open the shutter']],
          [
            ['Left stick', 'Keep them on the marks'],
            ['use', 'Shutter'],
          ],
          ['It burns. Now open the shutter, so that the light can get out.'],
        );
      }
    } else if (this.st === 'open') {
      if (!a.lit) this.st = 'strike';
      else if (on(L.snout)) this.shutter();
    } else if (this.st === 'beam') {
      this.all += dt;
      if (a.good) this.lit += dt;
      if (a.good && (this.next -= dt) < 0 && !this.ended) this.another();
      const m = this.onGlass;
      if (m && on({ x: m.x, y: m.y, r: 74 })) this.shoo();
      else if (m && m.t > 7) this.shoo();
    } else if (this.st === 'dark') {
      this.dark += dt;
      if (this.dark > 1.5) this.finish();
    }
    // ---- moths
    this.flick = damp(this.flick, 0, 7, dt);
    this.smoke = Math.max(0, this.smoke - dt * 0.32);
    if (this.big >= 0 && (this.big += dt / 2.6) > 1) this.big = -1;
    for (const f of this.flies) {
      f.t += dt;
      if (f.sit) continue;
      const dx = f.to[0] - f.x,
        dy = f.to[1] - f.y,
        d = Math.hypot(dx, dy),
        /* never straight there */
        w = f.gone ? 40 : Math.min(120, d * 0.8),
        v = f.gone ? 420 : 90 + d * 2.1,
        q = f.t * 7 + f.ph,
        n = Math.max(1, d);
      f.x += ((dx / n) * v + Math.cos(q) * w * 2.4) * dt;
      f.y += ((dy / n) * v + Math.sin(q * 1.3) * w * 2.4) * dt;
      f.a = damp(f.a, Math.sin(q * 0.8) * 0.9, 9, dt);
      if (d < 9 && !f.gone) {
        f.sit = true;
        f.t = 0;
        f.x = f.to[0];
        f.y = f.to[1];
        snd.tick({ v: 0.25, r: 1.5 });
      }
    }
    this.flies = this.flies.filter((f) => !f.gone || f.t < 3);
    this.amps.step(clamp(a.lit ? 0.56 + (1 - a.gap) * 0.3 + a.wild * 0.1 * Math.sin(a.t * 40) + a.flash * 0.6 : a.power ? 0.04 : 0, 0, 1.06), dt);
    // ---- what it sounds like
    const l = a.lit ? 1 : 0,
      far = smooth(1.2, 2.5, a.gap);
    this.hum.vol(a.power && this.st !== 'dark' ? 0.32 : 0, 0.1).rate(1 - 0.06 * l + 0.02 * a.wild);
    this.buzz.vol(l * (0.7 + 0.9 * far) * (0.6 + 0.4 * a.light), 0.05).rate(0.82 + 0.42 * a.gap * (this.st === 'out' ? 0.62 : 1));
    this.spit.vol(l * (0.03 + 0.3 * a.wild), 0.05).rate(0.7 + 0.5 * far);
  }
  private power() {
    this.arc.power = true;
    this.st = 'strike';
    this.idle = 1;
    snd.clunk({ v: 1 });
    snd.thump({ v: 0.8 });
    this.o.onSwitch?.();
  }
  private shutter() {
    this.st = 'beam';
    this.next = 0.9;
    snd.clunk({ v: 0.8, r: 1.4 });
    A.sfx('whoosh', { v: 0.35, r: 1.3 });
    this.keys(
      [
        ['A+D', 'Keep them on the marks'],
        ['use', 'Shoo'],
      ],
      [
        ['Drag', 'Keep them on the marks'],
        ['Tap', 'Shoo'],
      ],
      [
        ['Left stick', 'Keep them on the marks'],
        ['use', 'Shoo'],
      ],
      BURNS,
    );
    this.o.onBeam?.();
  }
  private another() {
    const n = ++this.out_.moths,
      all = this.o.moths ?? 5;
    if (n <= all) {
      this.come();
      this.o.onMoth?.(n);
      if (n === 3) this.shade();
    }
    this.next = n === 1 ? 4.6 : 2.1;
    if (n > all) {
      this.out_.moths = all;
      this.finish();
    }
  }
  /** pulling it apart for good: the arc does not want to go */
  private stretch(turn: number, dt: number) {
    const a = this.arc,
      k = clamp((a.gap - 1) / 1.9);
    a.outs = Math.max(a.outs, 3);
    a.burn = 0;
    this.o.onStretch?.(k);
    /* the moths know first */
    if (this.t > 0.9) this.flies.forEach((f, i) => this.t > 0.9 + i * 0.28 && this.leave(f));
    /* it draws the tips together again when the hand lets go */
    const t = Math.max(0, turn) * lerp(0.62, 0.34, k) - (turn <= 0.0005 ? 0.12 * dt * k : 0);
    if (k > 0.55) E.shake = Math.max(E.shake, 0.03 * k);
    return t;
  }
  private finish() {
    const o = this.out_,
      a = this.arc;
    o.sticks = a.sticks;
    o.steady = +(this.lit / Math.max(0.1, this.all)).toFixed(2);
    o.secs = Math.round(this.t);
    if (this.st === 'beam') this.shade();
    this.win(o, this.st === 'dark' ? 0.2 : 1.3);
  }
  /** the test player's hand */
  private bot_(dt: number) {
    const a = this.arc;
    if (this.st === 'off' && this.t > 0.8) this.power();
    if (this.st === 'open' && this.t % 2 < 0.1) this.shutter();
    if (this.onGlass && this.onGlass.t > 1.6) this.shoo();
    if (this.st === 'out') return 0.9 * dt;
    if (this.st === 'dark' || this.st === 'off') return 0;
    if (!a.lit) return -0.9 * dt;
    return clamp((a.gap < 1.02 ? 1 - a.gap : a.gap > 1.16 ? 1 - a.gap : 0) * 2.4, -0.8, 0.8) * dt;
  }
  // ---- the picture
  private prepare() {
    const L = this.lay,
      [bx, by, bw, bh] = L.body,
      [hx, hy, R] = L.hole,
      t = this.tall;
    const back = this.bake(this.W, this.H, (g) => {
      /* the wall of the booth, and everybody who ever worked here */
      wood(g, this.W, this.H, { col: '#5b4a3a', dark: 'rgba(24,12,6,.34)', light: 'rgba(255,220,170,.07)', boards: t ? 8 : 7, seed: 21, ink: 2 });
      const nm: [string, number, number, number, number][] = t
        ? [['Reino N. 1933', 26, 188, 18, -0.02]]
        : [
            ['Reino N. 1933-51', 716, 378, 18, -0.02],
            ['Reino N. 1952-60', 712, 405, 18, 0.015],
            ['(new town, same Reino)', 708, 432, 16, -0.01],
            ['T. Ruiz 1952 -', 722, 466, 18, 0.03],
            ['ALWAYS hot in here', 712, 498, 17, -0.02],
            ['Tino R. 1986', 770, 528, 18, -0.04],
          ];
      for (const [s, x, y, px, r] of nm)
        (words(g, s, x + 1, y + 1.5, { px, rot: r, col: 'rgba(12,6,4,.8)', font: CP, wt: 700 }),
          words(g, s, x, y, { px, rot: r, col: 'rgba(236,206,158,.72)', font: CP, wt: 700 }));
      // the lamphouse
      shadow(g, bx + bw / 2, by + bh - 4, bw * 0.56, 26, 0.6);
      const [sx, sy, sr] = [L.snout.x, L.snout.y, L.snout.r];
      if (!t)
        thing(
          g,
          [
            [bx + bw - 10, sy - 74],
            [sx - 6, sy - 58],
            [sx + 44, sy - 40],
            [sx + 44, sy + 40],
            [sx - 6, sy + 58],
            [bx + bw - 10, sy + 74],
          ],
          '#2b3531',
          { w: 4, seed: 9, soft: false, inside: () => brushed(g, bx + bw - 12, sy - 80, 80, 160, { col: '#3a4742', up: true, k: 0.8 }) },
        );
      void sr;
      const pts: Pts = [
        [bx + 40, by + bh],
        [bx + 12, by + bh - 7],
        [bx + 1, by + bh - 32],
        [bx, by + bh * 0.5],
        [bx + 4, by + 70],
        [bx + 44, by + 16],
        [bx + bw * 0.5, by],
        [bx + bw - 44, by + 16],
        [bx + bw - 4, by + 70],
        [bx + bw, by + bh * 0.5],
        [bx + bw - 1, by + bh - 32],
        [bx + bw - 12, by + bh - 7],
        [bx + bw - 40, by + bh],
        [bx + bw * 0.5, by + bh + 1],
      ];
      thing(g, pts, '#33433c', {
        w: 5,
        seed: 2,
        inside: () => {
          const c = g.createLinearGradient(bx, by, bx + bw, by + bh);
          c.addColorStop(0, '#5a6f63');
          c.addColorStop(0.4, '#3a4c44');
          c.addColorStop(1, '#1b2623');
          g.fillStyle = c;
          g.fillRect(bx, by, bw, bh);
          /* hammered enamel, chipped where hands have been */
          const r = rng(14);
          for (let i = 0; i < bw * bh * 0.012; i++) {
            const X = bx + r() * bw,
              Y = by + r() * bh,
              q = r.r(1.2, 3.4);
            g.fillStyle = r() < 0.5 ? `rgba(200,230,210,${r.r(0.02, 0.1)})` : `rgba(4,10,8,${r.r(0.04, 0.2)})`;
            g.beginPath();
            g.ellipse(X, Y, q, q * 0.7, r() * 3, 0, TAU);
            g.fill();
          }
          for (const [X, Y, q] of [
            [L.knob.x + 56, L.knob.y + 54, 15],
            [L.sw.x + 60, L.sw.y - 74, 10],
            [bx + 18, by + bh - 60, 12],
            [hx + R + 26, hy + 60, 8],
          ]) {
            thing(g, ring(X, Y, q, q * 0.6, 8, 0.5), '#8b8f88', { w: 1.4, seed: X, col: 'rgba(10,14,12,.8)' });
          }
          hatch(g, bx + bw * 0.72, by + bh * 0.1, bw * 0.3, bh * 0.9, { col: 'rgba(6,12,10,.35)', gap: 9, w: 1.6 });
        },
      });
      /* vents, from which it leaks */
      for (let i = 0; i < 6; i++) {
        const X = bx + bw * (t ? 0.2 : 0.27) + i * (bw * (t ? 0.12 : 0.093));
        thing(g, box(X, by + (t ? 14 : 12) + Math.abs(i - 2.5) * 1.6, bw * 0.066, 9), '#070b0a', { w: 1.6, soft: false, seed: i });
      }
      const rv = (x: number, y: number) => {
        g.fillStyle = '#87968c';
        g.beginPath();
        g.arc(x, y, 5, 0, TAU);
        g.fill();
        g.fillStyle = 'rgba(8,14,12,.6)';
        g.beginPath();
        g.arc(x + 1.4, y + 1.8, 4.4, 0, TAU);
        g.fill();
        g.fillStyle = '#6a7a70';
        g.beginPath();
        g.arc(x, y, 3.9, 0, TAU);
        g.fill();
      };
      for (let i = 0; i < 9; i++) (rv(bx + 16, by + 84 + (i * (bh - 120)) / 8), rv(bx + bw - 16, by + 84 + (i * (bh - 120)) / 8));
      /* the name in brass, and the name of the new house on tape */
      const [px, py] = L.plate,
        pw = t ? 190 : 178,
        ph = t ? 46 : 66;
      thing(g, box(px - pw / 2, py - ph / 2 + 8, pw, ph), '#b08d4a', {
        w: 2.6,
        soft: false,
        inside: () => {
          brushed(g, px - pw / 2, py - ph / 2 + 8, pw, ph, { col: '#b3904c' });
          words(g, this.o.plate ?? 'LYRIC', px - (t ? 26 : 0), py + (t ? 18 : 15), { px: t ? 28 : 36, font: CAP, col: '#3a2a10', align: 'center' });
          if (!t) words(g, 'MARROW, MICH.', px, py + 35, { px: 15, font: OV, wt: 800, col: '#3a2a10', align: 'center' });
        },
      });
      screw(g, px - pw / 2 + 11, py + 8, 5, 0.4);
      screw(g, px + pw / 2 - 11, py + 8, 5, 1.7);
      const pl = this.o.plaster ?? 'VISTA';
      if (pl) {
        const tx = px + pw * (t ? 0.33 : 0.22),
          ty = py - (t ? 4 : 28);
        tape(g, tx, ty, t ? 88 : 104, t ? 29 : 32, -0.13, 4);
        words(g, pl, tx, ty + 8, { px: t ? 20 : 24, rot: -0.13, align: 'center', col: '#2a2018' });
      }
      /* the ring round the glass */
      shadow(g, hx + 5, hy + 10, R + 34, R + 34, 0.6);
      thing(g, ring(hx, hy, R + 24, R + 24, 26), '#8a7038', {
        w: 3.4,
        inside: () => brushed(g, hx - R - 28, hy - R - 28, R * 2 + 56, R * 2 + 56, { col: '#a5864a' }),
      });
      const rg = g.createLinearGradient(hx - R, hy - R, hx + R, hy + R);
      rg.addColorStop(0, 'rgba(255,240,190,.55)');
      rg.addColorStop(0.5, 'rgba(255,240,190,0)');
      rg.addColorStop(1, 'rgba(40,20,0,.55)');
      g.strokeStyle = rg;
      g.lineWidth = 17;
      g.beginPath();
      g.arc(hx, hy, R + 13, 0, TAU);
      g.stroke();
      ink(g, ring(hx, hy, R + 3, R + 3, 26), { w: 3, close: true });
      for (let i = 0; i < 8; i++)
        screw(g, hx + Math.cos(i * (TAU / 8) + 0.39) * (R + 13), hy + Math.sin(i * (TAU / 8) + 0.39) * (R + 13), t ? 5 : 6, i * 1.9);
      const nt = this.o.note ?? 'thru the GLASS, Reino';
      if (nt && !t) {
        const y = hy + R + 62;
        tape(g, hx + 6, y, 250, 30, 0.03, 8, 'rgba(236,224,188,.92)');
        words(g, nt, hx + 6, y + 7, { px: 20, rot: 0.03, align: 'center', col: '#22304c' });
      }
      /* the slate with the knife switch */
      const s = L.sw,
        w = t ? 118 : 128,
        h = t ? 156 : 176;
      thing(g, box(s.x - w / 2, s.y - h / 2, w, h), '#3b4046', {
        w: 3.4,
        soft: false,
        seed: 6,
        inside: () => {
          const r = rng(4);
          for (let i = 0; i < 60; i++) {
            g.fillStyle = `rgba(${r() < 0.5 ? '180,190,200' : '0,0,0'},${r.r(0.02, 0.1)})`;
            g.fillRect(s.x - w / 2 + r() * w, s.y - h / 2 + r() * h, r.r(10, 60), r.r(0.6, 1.6));
          }
        },
      });
      for (const d of [-1, 1]) {
        thing(g, box(s.x + d * 22 - 9, s.y - h * 0.36, 18, 24), '#c97b3e', { w: 2.2, soft: false, seed: 2 });
        thing(g, box(s.x + d * 22 - 9, s.y + h * 0.2, 18, 20), '#c97b3e', { w: 2.2, soft: false, seed: 3 });
      }
      for (const [X, Y] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ])
        screw(g, s.x + X * (w / 2 - 10), s.y + Y * (h / 2 - 10), 5, X + Y);
      /* the plate round the knob: rods together, rods apart */
      const k = L.knob,
        kw = k.r * (t ? 2.62 : 2.9),
        kt = k.r * 1.62,
        kh = k.r * 2.82,
        kp: Pts = [
          [k.x - kw / 2 + 10, k.y - kt],
          [k.x + kw / 2 - 10, k.y - kt],
          [k.x + kw / 2, k.y - kt + 12],
          [k.x + kw / 2, k.y - kt + kh - 12],
          [k.x + kw / 2 - 10, k.y - kt + kh],
          [k.x - kw / 2 + 10, k.y - kt + kh],
          [k.x - kw / 2, k.y - kt + kh - 12],
          [k.x - kw / 2, k.y - kt + 12],
        ];
      shadow(g, k.x + 6, k.y + 10, k.r * 1.6, k.r * 1.6, 0.5);
      thing(g, kp, '#a9aca6', { w: 2.8, soft: false, inside: () => brushed(g, k.x - kw / 2, k.y - kt, kw, kh, { col: '#a6a99f' }) });
      for (const d of [-1, 1]) {
        const x = k.x + d * kw * 0.29,
          y = k.y - kt + k.r * 0.24,
          a = k.r * 0.1,
          e = k.r * 0.42;
        for (const q of [-1, 1]) arrow(g, [x + q * (d < 0 ? e : a), y], [x + q * (d < 0 ? a : e), y], { w: 3.6, col: '#2a241c', head: 8, seed: 3 });
      }
      /* the amps */
      const [dx, dy, dr] = L.dial;
      shadow(g, dx + 3, dy + 6, dr * 1.4, dr * 1.4, 0.5);
      thing(g, ring(dx, dy, dr + 7, dr + 7, 18), '#1d211f', { w: 2.6 });
      g.fillStyle = '#efe6cc';
      g.beginPath();
      g.arc(dx, dy, dr, 0, TAU);
      g.fill();
      g.lineWidth = dr * 0.16;
      for (const [q, e, c] of [
        [0, 0.42, '#23201c'],
        [0.42, 0.7, '#5c8a4e'],
        [0.7, 1, RED],
      ] as [number, number, string][]) {
        g.strokeStyle = c;
        g.beginPath();
        g.arc(dx, dy + dr * 0.3, dr * 0.82, PI * (1.18 + 0.64 * q), PI * (1.18 + 0.64 * e));
        g.stroke();
      }
      words(g, 'AMPS', dx, dy + dr * 0.66, { px: t ? 13 : 15, font: OV, wt: 800, col: INK, align: 'center' });
      // ---- how it is done: three small drawings
      const [nx, ny, nw, nh] = L.note;
      sheet(g, nx, ny, nw, nh, { rot: t ? -0.025 : 0.03, seed: 12, col: '#ecdfbe' }, (p) => {
        const y = nh * 0.42,
          r = (x: number, gap: number) => {
            for (const d of [-1, 1])
              thing(
                p,
                d < 0
                  ? [
                      [x - gap - 18, y - 4],
                      [x - gap - 6, y - 4],
                      [x - gap, y],
                      [x - gap - 6, y + 4],
                      [x - gap - 18, y + 4],
                    ]
                  : box(x + gap, y - 6, 18, 12),
                '#4a3a34',
                { w: 1.8, soft: false, col: '#23345c' },
              );
          },
          st = (x: number, s: number, n: number) => {
            for (let i = 0; i < n; i++) {
              const a = (i / n) * TAU + 0.3;
              ink(
                p,
                [
                  [x + Math.cos(a) * s * 0.55, y + Math.sin(a) * s * 0.55],
                  [x + Math.cos(a) * s, y + Math.sin(a) * s],
                ],
                { w: 2.4, col: '#e0762a', seed: i },
              );
            }
          },
          X = [nw * 0.17, nw * 0.5, nw * 0.83];
        r(X[0], 1);
        st(X[0], 24, 9);
        r(X[1], 7);
        arrow(p, [X[1] - 9, y - 19], [X[1] - 28, y - 19], { head: 8, w: 2.4, col: RED });
        arrow(p, [X[1] + 9, y - 19], [X[1] + 28, y - 19], { head: 8, w: 2.4, col: RED });
        r(X[2], 8);
        st(X[2], 10, 8);
        for (const d of [-8, 8])
          ink(
            p,
            [
              [X[2] + d, y - 26],
              [X[2] + d, y - 12],
            ],
            { w: 3, col: RED },
          );
        ['touch', 'draw', 'KEEP'].forEach((s, i) =>
          words(p, s, X[i], nh * 0.82, { px: t ? 19 : 21, align: 'center', col: i === 2 ? RED : '#23345c' }),
        );
      });
      tape(g, nx + nw * 0.5, ny + 4, 74, 22, -0.05, 3);
      // ---- the little window
      const [wx, wy, ww, wh] = L.win;
      shadow(g, wx + ww / 2 + 4, wy + wh / 2 + 8, ww * 0.7, wh * 0.7, 0.6);
      thing(g, box(wx - 14, wy - 14, ww + 28, wh + 28), '#6e5238', {
        w: 3,
        soft: false,
        seed: 7,
        inside: () => wood(g, this.W, this.H, { col: '#7a5b3c', boards: 1, seed: 8 }),
      });
    });
    const k = L.knob.r,
      knob = this.bake(k * 2.2, k * 2.2, (g) => {
        const c = k * 1.1,
          pts: Pts = [];
        for (let i = 0; i < 72; i++)
          pts.push([c + Math.cos((i / 72) * TAU) * (i % 2 ? k : k * 0.95), c + Math.sin((i / 72) * TAU) * (i % 2 ? k : k * 0.95)]);
        trace(g, pts);
        g.fillStyle = '#8a6a30';
        g.fill();
        g.strokeStyle = INK;
        g.lineWidth = 2.4;
        g.stroke();
        g.save();
        g.beginPath();
        g.arc(c, c, k * 0.84, 0, TAU);
        g.clip();
        /* turned on a lathe: the light goes round with the eye, the scratches with the knob */
        for (let i = 0; i < 26; i++) {
          g.strokeStyle = i % 2 ? 'rgba(255,238,180,.35)' : 'rgba(80,50,10,.28)';
          g.lineWidth = 1.5;
          g.beginPath();
          g.arc(c, c, k * (0.06 + i * 0.031), i, i + 5.2);
          g.stroke();
        }
        g.restore();
        thing(g, box(c - 4, c - k * 0.78, 8, k * 0.5), '#2a1c0c', { w: 1.5, soft: false });
        for (let i = 0; i < 3; i++) {
          const a = i * (TAU / 3) + 0.5;
          thing(g, ring(c + Math.cos(a) * k * 0.46, c + Math.sin(a) * k * 0.46, k * 0.13, k * 0.13, 10), '#5e4720', { w: 1.8 });
        }
        screw(g, c, c, k * 0.13, 0.8);
      });
    const [, , ww, wh] = L.win,
      win = this.bake(ww, wh, (g) => {
        /* rows of heads, and the curtain left and right */
        g.fillStyle = '#0b0708';
        const r = rng(9);
        for (let j = 0; j < 4; j++) {
          const y = wh * (0.72 + j * 0.085),
            s = 5.5 + j * 1.6;
          g.fillStyle = ['#140d0e', '#100a0b', '#0b0708', '#070405'][j];
          g.fillRect(0, y, ww, wh);
          for (let x = -4; x < ww + 8; x += s * 2.7) {
            g.beginPath();
            g.roundRect(x, y - s * 0.9, s * 2.2, s * 2, s * 0.6);
            g.fill();
          }
          void r;
        }
        for (const d of [0, 1]) {
          g.fillStyle = '#2a0f0e';
          g.beginPath();
          g.moveTo(d ? ww : 0, 0);
          g.lineTo(d ? ww * 0.8 : ww * 0.2, 0);
          g.quadraticCurveTo(d ? ww * 0.9 : ww * 0.1, wh * 0.4, d ? ww * 0.87 : ww * 0.13, wh);
          g.lineTo(d ? ww : 0, wh);
          g.fill();
        }
      });
    this.art = { back, knob, win };
  }
  /** what the beam does down there, seen through the little window */
  private window_(g: G) {
    const [x, y, w, h] = this.lay.win,
      l = this.arc.light * this.sh,
      far = smooth(1.3, 2.4, this.arc.gap);
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.fillStyle = '#0c0a0c';
    g.fillRect(x, y, w, h);
    const sx = x + w * 0.2,
      sy = y + h * 0.16,
      sw = w * 0.6,
      sh = h * 0.46;
    g.fillStyle = '#2a2624';
    g.fillRect(sx, sy, sw, sh);
    if (l > 0.01) {
      const c = g.createRadialGradient(x + w / 2, y + h * 0.4, 0, x + w / 2, y + h * 0.4, w * 0.62);
      c.addColorStop(0, `rgba(${lerp(250, 220, far)},${lerp(248, 190, far)},255,${l})`);
      c.addColorStop(0.42, `rgba(${lerp(214, 190, far)},${lerp(222, 150, far)},255,${0.86 * l})`);
      c.addColorStop(1, 'rgba(120,130,220,0)');
      g.fillStyle = c;
      g.fillRect(sx, sy, sw, sh);
      g.globalAlpha = 0.34;
      g.fillRect(x, y, w, h);
      g.globalAlpha = 1;
      if (this.big >= 0) {
        /* as big as a house */
        const q = this.big;
        g.save();
        g.beginPath();
        g.rect(sx, sy, sw, sh);
        g.clip();
        g.globalAlpha = 0.86 * Math.min(1, l * 1.4);
        moth(
          g,
          sx + sw * lerp(-0.35, 1.35, q),
          sy + sh * (0.55 + 0.22 * Math.sin(q * 9)),
          h * 0.019,
          0.5 * Math.sin(q * 7),
          0.45 + 0.55 * Math.abs(Math.sin(this.t * 15)),
          '#1a1418',
        );
        g.restore();
      }
      if (this.o.usher) this.usher(g, sx + sw * 0.62, sy, sh, l);
    }
    g.drawImage(this.art.win, x, y, w, h);
    const s = g.createLinearGradient(x, y, x + w, y + h);
    s.addColorStop(0, 'rgba(255,240,214,.14)');
    s.addColorStop(0.4, 'rgba(255,240,214,0)');
    g.fillStyle = s;
    g.fillRect(x, y, w, h);
    g.restore();
    ink(g, box(x, y, w, h), { w: 3, soft: false, close: true });
  }
  /** very tall, with a light. It turns round */
  private usher(g: G, x: number, y: number, h: number, l: number) {
    const k = smooth(0.4, 2.6, this.t),
      by = y + h * 1.12;
    g.save();
    g.globalAlpha = Math.min(1, l * 1.5);
    g.fillStyle = '#070508';
    g.beginPath();
    g.moveTo(x - h * 0.1, by);
    g.quadraticCurveTo(x - h * 0.09, y + h * 0.4, x - h * 0.035, y + h * 0.26);
    g.lineTo(x + h * 0.035, y + h * 0.26);
    g.quadraticCurveTo(x + h * 0.09, y + h * 0.4, x + h * 0.1, by);
    g.fill();
    g.beginPath();
    g.ellipse(x + h * 0.01 * (1 - k), y + h * 0.18, h * lerp(0.034, 0.05, k), h * 0.075, 0, 0, TAU);
    g.fill();
    g.fillRect(x - h * 0.06, y + h * 0.1, h * 0.12, h * 0.02);
    /* its light: first down along the rows, then up at us */
    const lx = x - h * lerp(0.2, 0.02, k),
      ly = y + h * lerp(0.7, 0.42, k),
      r = h * lerp(0.1, 0.42, k);
    g.globalCompositeOperation = 'lighter';
    const q = g.createRadialGradient(lx, ly, 0, lx, ly, r);
    q.addColorStop(0, 'rgba(255,236,190,1)');
    q.addColorStop(0.2, 'rgba(255,196,110,.7)');
    q.addColorStop(1, 'rgba(255,160,70,0)');
    g.fillStyle = q;
    g.fillRect(lx - r, ly - r, r * 2, r * 2);
    g.restore();
  }
  private blade(g: G) {
    const s = this.lay.sw,
      h = this.tall ? 156 : 176,
      hy = s.y + h * 0.22,
      f = this.sw * 1.95,
      len = h * 0.52,
      ty = hy - Math.cos(f) * len,
      z = 1 + 0.42 * Math.sin(Math.min(f, PI / 2));
    g.save();
    g.shadowColor = 'rgba(0,0,0,.6)';
    g.shadowBlur = 8 + 14 * this.sw;
    g.shadowOffsetX = 5 + 9 * this.sw;
    g.shadowOffsetY = 6 + 8 * this.sw;
    for (const d of [-1, 1]) {
      const pts: Pts = [
        [s.x + d * 22 - 5, hy],
        [s.x + d * 22 + 5, hy],
        [s.x + d * 22 * z + 5 * z, ty],
        [s.x + d * 22 * z - 5 * z, ty],
      ];
      thing(g, pts, '#dd9050', { w: 2, soft: false, seed: 4 });
    }
    const w = 44 * z,
      hh = 24 * z;
    thing(g, box(s.x - w, ty - hh * 0.5, w * 2, hh), '#231a18', { w: 2.6, seed: 5 });
    g.shadowColor = 'transparent';
    g.fillStyle = 'rgba(255,230,200,.2)';
    g.fillRect(s.x - w * 0.86, ty - hh * 0.32, w * 1.72, hh * 0.18);
    g.restore();
    if (this.st === 'off') {
      const a = 0.55 + 0.45 * Math.sin(this.t * 5),
        X = s.x + (this.tall ? 74 : 82);
      g.globalAlpha = a;
      arrow(g, [X, s.y + 46], [X, s.y - 40], { w: 5, col: '#ffe2a8', head: 17 });
      g.globalAlpha = 1;
    }
  }
  show() {
    super.show();
    this.idle = 99;
  }
  /** arrows beside the rods, in chalk, for a hand that waits */
  private hint(g: G) {
    const a = this.arc,
      [x, y, R] = this.lay.hole;
    if (this.st === 'off' || this.st === 'dark') return;
    let d = 0;
    if (this.st === 'out') d = 1;
    else if (!a.lit) d = -1;
    else if (a.stuck || a.gap < 0.62) d = 1;
    else if (a.gap > 1.46) d = -1;
    const wait = this.st === 'out' ? 1.6 : !a.lit || a.stuck ? 1.2 : 2.6;
    if (!d || this.idle < wait) return;
    const p = 0.5 + 0.5 * Math.sin(this.t * 5.5),
      m = 9 * p * d;
    g.save();
    g.globalAlpha = Math.min(1, (this.idle - wait) * 2) * (0.6 + 0.4 * p);
    for (const s of [-1, 1]) {
      const i = x + s * R * 0.42,
        e = x + s * R * 0.8,
        A1 = d > 0 ? i : e,
        B1 = d > 0 ? e : i;
      arrow(g, [A1 + s * m, y + R * 0.5], [B1 + s * m, y + R * 0.5], { w: 6, col: '#ffe9bc', head: 17, seed: 5 + s });
    }
    g.restore();
  }
  private fly(g: G, f: Fly) {
    const open = f.sit ? 0.72 + 0.28 * Math.sin(f.t * 1.3 + f.ph) : 0.35 + 0.65 * Math.abs(Math.sin(f.t * 21 + f.ph));
    g.save();
    if (f.sit) {
      g.shadowColor = 'rgba(0,0,0,.55)';
      g.shadowBlur = 7;
      g.shadowOffsetX = 4;
      g.shadowOffsetY = 6;
    }
    moth(g, f.x, f.y, f.s, f.a, open);
    g.restore();
  }
  paint(g: G) {
    const a = this.arc,
      L = this.lay,
      [hx, hy, R] = L.hole,
      l = a.light,
      t = this.tall;
    g.drawImage(this.art.back, 0, 0, this.W, this.H);
    this.window_(g);
    // ---- the needle
    const [dx, dy, dr] = L.dial,
      n = this.amps.x,
      na = PI * (1.18 + 0.64 * n);
    ink(
      g,
      [
        [dx, dy + dr * 0.3],
        [dx + Math.cos(na) * dr * 0.92, dy + dr * 0.3 + Math.sin(na) * dr * 0.92],
      ],
      { w: 3, col: RED, taper: 0, wob: 0 },
    );
    g.fillStyle = INK;
    g.beginPath();
    g.arc(dx, dy + dr * 0.3, 5, 0, TAU);
    g.fill();
    porthole(g, a, hx, hy, R);
    if (this.smoke > 0) {
      g.save();
      g.beginPath();
      g.arc(hx, hy, R, 0, TAU);
      g.clip();
      for (let i = 0; i < 7; i++) {
        const q = 1 - this.smoke + i * 0.06,
          y = hy - q * R * 0.95,
          r = 8 + q * 34;
        g.fillStyle = `rgba(200,196,206,${0.12 * this.smoke})`;
        g.beginPath();
        g.arc(hx + Math.sin(q * 5 + i) * 15, y, r, 0, TAU);
        g.fill();
      }
      g.restore();
    }
    this.hint(g);
    this.blade(g);
    // ---- the knob
    const k = L.knob;
    g.save();
    g.translate(k.x, k.y);
    g.rotate(this.ang);
    g.drawImage(this.art.knob, -k.r * 1.1, -k.r * 1.1, k.r * 2.2, k.r * 2.2);
    g.restore();
    const sh = g.createLinearGradient(k.x - k.r, k.y - k.r, k.x + k.r, k.y + k.r);
    sh.addColorStop(0, 'rgba(255,246,206,.5)');
    sh.addColorStop(0.45, 'rgba(255,240,190,0)');
    sh.addColorStop(1, 'rgba(30,14,0,.5)');
    g.fillStyle = sh;
    g.beginPath();
    g.arc(k.x, k.y, k.r * 0.97, 0, TAU);
    g.fill();
    this.douser(g);
    // ---- a small lamp on the left, until there is a better one
    lamplit(g, this.W, this.H, t ? 60 : 120, t ? 150 : 60, {
      col: `rgba(255,206,130,${0.26 * (1 - l * 0.7)})`,
      dark: `rgba(3,7,10,${lerp(0.72, 0.4, l)})`,
      r: Math.max(this.W, this.H) * 0.92,
    });
    if (l > 0.01) {
      g.save();
      g.globalCompositeOperation = 'lighter';
      const c = g.createRadialGradient(hx, hy, R * 0.6, hx, hy, R * 3.4);
      c.addColorStop(0, `rgba(190,196,255,${0.34 * l})`);
      c.addColorStop(0.35, `rgba(140,150,240,${0.13 * l})`);
      c.addColorStop(1, 'rgba(90,100,220,0)');
      g.fillStyle = c;
      g.fillRect(0, 0, this.W, this.H);
      /* out of every crack */
      const [bx, by, bw] = L.body;
      for (let i = 0; i < 6; i++) {
        const X = bx + bw * (t ? 0.2 : 0.27) + i * (bw * (t ? 0.12 : 0.093)),
          w = bw * 0.066,
          s = (i - 2.5) * 0.3,
          H = 190,
          y0 = by + (t ? 22 : 20) + Math.abs(i - 2.5) * 1.6;
        for (const [k, al] of [
          [0.35, 0.26],
          [0.75, 0.16],
          [1.25, 0.1],
        ]) {
          const q = g.createLinearGradient(0, y0, 0, y0 - H * (1.35 - k * 0.4));
          q.addColorStop(0, `rgba(214,220,255,${al * l * (0.92 + 0.08 * Math.sin(this.t * 17 + i))})`);
          q.addColorStop(0.3, `rgba(200,206,255,${al * 0.5 * l})`);
          q.addColorStop(1, 'rgba(170,180,255,0)');
          g.fillStyle = q;
          g.beginPath();
          g.moveTo(X + w * (0.5 - k * 0.42), y0);
          g.lineTo(X + w * (0.5 + k * 0.42), y0);
          g.lineTo(X + w * (0.5 + k * 1.1) + s * H, y0 - H);
          g.lineTo(X + w * (0.5 - k * 1.1) + s * H, y0 - H);
          g.fill();
        }
        g.fillStyle = `rgba(236,240,255,${0.75 * l})`;
        g.fillRect(X + 3, y0 - 6, w - 6, 4);
      }
      /* the beam, and what drifts in it */
      if (this.sh > 0.02) {
        const S = L.snout,
          [wx, wy, , wh] = L.win,
          x0 = t ? S.x + 20 : S.x + 44,
          x1 = t ? this.W + 10 : wx,
          v = l * this.sh,
          q = g.createLinearGradient(x0, 0, x1 + 40, 0);
        q.addColorStop(0, `rgba(236,238,255,${0.62 * v})`);
        q.addColorStop(1, `rgba(200,206,255,${0.12 * v})`);
        g.fillStyle = q;
        g.beginPath();
        g.moveTo(x0, S.y - 26);
        g.lineTo(x1, t ? S.y - 42 : wy + wh * 0.2);
        g.lineTo(x1, t ? S.y + 42 : wy + wh * 0.8);
        g.lineTo(x0, S.y + 26);
        g.fill();
        g.fillStyle = '#fff';
        for (let i = 0; i < 12; i++) {
          const q = (this.t * 0.13 + i * 0.283) % 1;
          g.globalAlpha = v * 0.8 * Math.sin(q * PI);
          g.fillRect(lerp(x0, x1, (i * 0.37) % 1), S.y - 26 + 52 * q, 1.8, 1.8);
        }
        g.globalAlpha = 1;
      }
      g.restore();
    }
    for (const f of this.flies) this.fly(g, f);
    /* where a hand should go, if somebody asks */
    if (this.glows > 0) {
      const m = this.st === 'beam' ? this.onGlass : undefined,
        to = this.st === 'off' ? L.sw : this.st === 'open' ? L.snout : m ? m : L.knob;
      if (this.st !== 'dark') glow(g, to.x, to.y, m ? 74 : to === L.knob ? k.r * 1.5 : 105, this.glows);
    }
    if (this.flick > 0.05) {
      /* a finger, for as long as it takes */
      g.save();
      g.globalAlpha = Math.min(1, this.flick * 2);
      g.translate(hx + R * 0.1, hy + R * 0.2 + (1 - this.flick) * 60);
      finger(g, 1);
      g.restore();
    }
    poolOf(g, this.W, this.H, 0.07);
  }
  private douser(g: G) {
    const S = this.lay.snout,
      x = S.x + (this.tall ? 4 : 16),
      y = S.y,
      a = lerp(-1.2, this.tall ? 0.1 : 0.7, this.sh),
      len = this.tall ? 60 : 74,
      hx = x + Math.sin(a) * len * 0.7,
      hy = y - Math.cos(a) * len;
    ink(
      g,
      [
        [x, y],
        [hx, hy],
      ],
      { w: 9, col: '#15100c', taper: 0, wob: 0 },
    );
    ink(
      g,
      [
        [x, y],
        [hx, hy],
      ],
      { w: 5, col: '#8d9189', taper: 0, wob: 0 },
    );
    screw(g, x, y, 8, a);
    thing(g, ring(hx, hy, 13, 13, 12), '#c8502f', { w: 2.6 });
    g.fillStyle = 'rgba(255,230,210,.6)';
    g.beginPath();
    g.arc(hx - 4, hy - 5, 3.4, 0, TAU);
    g.fill();
    if (this.st === 'open') {
      const p = 0.5 + 0.5 * Math.sin(this.t * 6);
      g.strokeStyle = `rgba(255,226,168,${0.35 + 0.6 * p})`;
      g.lineWidth = 4;
      g.beginPath();
      g.arc(hx, hy, 20 + 5 * p, 0, TAU);
      g.stroke();
      arrow(g, [hx + (this.tall ? -6 : 10), hy - 30], [hx + (this.tall ? 10 : 48), hy - (this.tall ? 26 : 12)], {
        w: 4.5,
        bend: -12,
        col: '#ffe2a8',
        head: 14,
      });
    }
  }
}
/** June's finger, with a plaster on the thumb beside it */
export function finger(g: G, s = 1) {
  g.save();
  g.scale(s, s);
  const skin = '#d9a07c';
  thing(
    g,
    [
      [-46, 150],
      [-40, 70],
      [-30, 34],
      [-14, 26],
      [-6, 44],
      [-8, 90],
      [-4, 150],
    ],
    skin,
    { w: 3, seed: 3 },
  );
  thing(
    g,
    [
      [-8, 150],
      [-6, 60],
      [-4, 10],
      [6, -2],
      [17, 8],
      [18, 60],
      [24, 150],
    ],
    skin,
    { w: 3, seed: 5 },
  );
  /* the plaster */
  g.save();
  g.translate(-25, 66);
  g.rotate(0.16);
  thing(g, box(-19, -12, 38, 26), '#e9c9a0', { w: 2, seed: 7, soft: false });
  g.fillStyle = 'rgba(120,70,40,.35)';
  g.fillRect(-8, -9, 16, 20);
  g.restore();
  thing(g, ring(6.5, 9, 6.5, 8, 10), '#f0c6a6', { w: 1.6 });
  g.restore();
}
