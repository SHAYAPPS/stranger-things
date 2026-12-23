// The workbench that the small hands-on games share: how big the picture is, what a hand is doing (mouse, keys, pad or thumb),
// ink, paper and wood, and the noises of small things. The games themselves are one file each.
import type { Vector3 } from 'three';
import { E, settings } from '../../core/engine';
import { A } from '../../core/audio';
import { ui } from '../../ui/ui';
import { Mini } from '../../story/mini';
import { clamp, damp, lerp, noise2, rng, wrapA, PI, TAU } from '../../core/util';
export type G = CanvasRenderingContext2D;
export type Pts = number[][];
type Row = [string, string];
export const CAP = 'Caprasimo,Georgia,serif',
  OV = 'Overpass,sans-serif',
  PM = "'Permanent Marker',cursive",
  CP = "'Courier Prime',monospace";
export const INK = '#1f1812',
  PAPER = '#efe2c4',
  CREAM = '#f7ecd6',
  RED = '#b8351f',
  BLUE = '#23345c',
  LAMP = '#ffb454',
  COPPER = '#e08a4a';
/** standing up like a phone? Then the games use their tall picture */
export const upright = () => innerHeight > innerWidth * 1.02;
/**
 * A hands-on game on a table. It has a wide picture and a tall one (`tall` says which), and fills the screen better than the plain
 * `Mini` does. A game writes `play(dt)` and `paint(g)`; before `play` the hand has been read:
 * `press` = just now, `down` = held, `move` = [x, y] of the stick or the keys, `cx, cy` = where the pointer is, `way` = how far it went,
 * `byKeys` = no pointer in use.
 */
export abstract class Bench<T> extends Mini<T> {
  tall: boolean;
  /** real pixels for one of ours */
  q: number;
  press = false;
  down = false;
  move = [0, 0];
  /** how far the pointer went in this step, pressed or not */
  way = [0, 0];
  byKeys = false;
  cls = 'dimmed';
  private dev = '';
  private last: number[] | null = null;
  private rows: { kb: Row[]; pad: Row[]; touch: Row[] } = { kb: [], pad: [], touch: [] };
  /** for people who cannot keep a key down (`settings.press`): one press is as good as holding it, until the next one */
  latch = false;
  constructor(wide: [number, number] = [960, 600], tall: [number, number] = [460, 720]) {
    super(...(upright() ? tall : wide));
    this.tall = upright();
    const w = Math.min(innerWidth * 0.95, (this.W / this.H) * innerHeight * 0.77, this.W * 1.5),
      q = (this.q = clamp((w / this.W) * (devicePixelRatio || 1), 1, 2.25)),
      c = this.cv;
    c.width = Math.round(this.W * q);
    c.height = Math.round(this.H * q);
    c.style.width = `min(95vw, ${((this.W / this.H) * 77).toFixed(1)}vh, ${Math.round(this.W * 1.5)}px)`;
    c.style.maxHeight = '78vh';
    this.g.setTransform(q, 0, 0, q, 0, 0);
    this.byKeys = E.input.dev === 'pad';
    /* a tap must not come a second time, as a mouse */
    c.addEventListener('pointerdown', (e) => e.pointerType !== 'mouse' && e.preventDefault());
  }
  /**
   * What to press, for each way of playing. The line under the picture follows the hand that is being used.
   * `say`: what helps, one sentence for each press of "Help", in the words of whoever stands there (the bar of the interface, bar.ts)
   */
  protected keys(kb: Row[], touch: Row[], pad: Row[] = kb, say: string[] = []) {
    this.rows = { kb, pad, touch };
    this.say = say;
    this.latch = false;
    this.dev = E.input.dev;
    this.help = this.rows[E.input.dev];
    if (this.cv.isConnected) (ui.mini as any)(this.cv, this.help, this.cls, { hints: say, show: () => this.show() });
  }
  private say: string[] = [];
  run() {
    const r = super.run();
    /* now there is a bar, and it can have the sentences */
    this.keys(this.rows.kb, this.rows.touch, this.rows.pad, this.say);
    return r;
  }
  private litTill = 0;
  /** after the sentences: the next right piece glows for three seconds */
  show() {
    this.litTill = this.t + 3;
  }
  /** 0 to 1: how much it glows. `paint` asks for it, and puts `glow` where a hand should go */
  protected get glows() {
    const d = this.litTill - this.t;
    return d > 0 ? Math.min(1, d * 2) * (0.7 + 0.3 * Math.sin(this.t * 8)) : 0;
  }
  step(dt: number) {
    const i = E.input;
    if (i.dev !== this.dev && !this.held) this.keys(this.rows.kb, this.rows.touch, this.rows.pad, this.say);
    this.press = i.hit.has('use') || (this.click && !i.locked);
    if (i.hit.has('use')) this.latch = settings.press && !this.latch;
    this.down = this.latch || this.held || (i.down.has('use') && !settings.press);
    this.move = [i.mx, i.my];
    const l = i.locked || this.held ? null : this.last;
    this.way = l ? [this.cx - l[0], this.cy - l[1]] : [this.dx, this.dy];
    this.last = [this.cx, this.cy];
    if (Math.abs(this.dx) + Math.abs(this.dy) > 0.6 || (this.click && !i.locked)) this.byKeys = false;
    if (Math.hypot(i.mx, i.my) > 0.3) this.byKeys = true;
    this.play(dt);
  }
  draw(g: G) {
    this.paint(g);
  }
  /** let the stick or the keys push the pointer about */
  protected steer(dt: number, v: number, x0 = 0, y0 = 0, x1 = this.W, y1 = this.H) {
    if (this.byKeys) {
      this.cx += this.move[0] * v * dt;
      this.cy -= this.move[1] * v * dt;
      this.dx += this.move[0] * v * dt;
      this.dy -= this.move[1] * v * dt;
    }
    this.cx = clamp(this.cx, x0, x1);
    this.cy = clamp(this.cy, y0, y1);
  }
  /** a picture that is painted once, in the sharpness of this game */
  protected bake(w: number, h: number, f: (g: G) => void) {
    return bake(w, h, this.q, f);
  }
  abstract play(dt: number): void;
  abstract paint(g: G): void;
}
/** how fast a hand goes round in circles, wherever on the picture it does it: turns, not a place. Feed it every step */
export class Circles {
  private m = [0, 0];
  private a = 0;
  private on = false;
  private s = [0, 0];
  /** turns made in this step: clockwise on the screen is positive */
  feed(dx: number, dy: number, stick: number[] = [0, 0]) {
    let out = 0;
    const L = Math.hypot(stick[0], stick[1]);
    if (L > 0.45) {
      const a = Math.atan2(-stick[1], stick[0]);
      if (this.s[1]) out += this.part(a - this.s[0], 2);
      this.s = [a, 1];
    } else this.s[1] = 0;
    this.m = [this.m[0] * 0.55 + dx, this.m[1] * 0.55 + dy];
    if (Math.hypot(this.m[0], this.m[1]) > 3) {
      const a = Math.atan2(this.m[1], this.m[0]);
      if (this.on) out += this.part(a - this.a, 1.9);
      this.a = a;
      this.on = true;
    } else if (Math.hypot(this.m[0], this.m[1]) < 0.4) this.on = false;
    return out;
  }
  private part(d: number, max: number) {
    const w = wrapA(d);
    return Math.abs(w) < max ? w / TAU : 0;
  }
}
// ---- paint
export function bake(w: number, h: number, q: number, f: (g: G) => void) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w * q));
  c.height = Math.max(1, Math.ceil(h * q));
  const g = c.getContext('2d')!;
  g.scale(q, q);
  f(g);
  return c;
}
/** points along a line: a soft one through all the points, or a straight one from corner to corner */
export function run(pts: Pts, soft = true, close = false, step = 7): Pts {
  const n = pts.length,
    out: Pts = [],
    P = (i: number) => (close ? pts[((i % n) + n) % n] : pts[clamp(i, 0, n - 1)]);
  for (let i = 0; i < (close ? n : n - 1); i++) {
    const a = P(i - 1),
      b = P(i),
      c = P(i + 1),
      d = P(i + 2),
      k = Math.max(1, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
    for (let j = 0; j < k; j++) {
      const t = j / k,
        t2 = t * t,
        t3 = t2 * t,
        f = (m: number) =>
          soft
            ? 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t2 + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t3)
            : lerp(b[m], c[m], t);
      out.push([f(0), f(1)]);
    }
  }
  if (!close) out.push([...pts[n - 1]]);
  return out;
}
/** trace points so that they can be filled or clipped */
export function trace(g: G, p: Pts, close = true) {
  g.beginPath();
  for (const [x, y] of p) g.lineTo(x, y);
  if (close) g.closePath();
}
/** a line from a brush pen: a little thick, a little thin, never quite straight */
export function ink(
  g: G,
  pts: Pts,
  o: { w?: number; col?: string; seed?: number; soft?: boolean; close?: boolean; wob?: number; taper?: number } = {},
) {
  const p = run(pts, o.soft ?? true, !!o.close, 7),
    n = p.length,
    w = (o.w ?? 2.6) / 2,
    s = (o.seed ?? 1) * 13.7,
    wob = o.wob ?? 0.7,
    tp = o.close ? 0 : (o.taper ?? 3),
    l: Pts = [],
    r: Pts = [];
  if (n < 2) return;
  for (let i = 0; i < n; i++) {
    const a = p[o.close ? (i + n - 1) % n : Math.max(0, i - 1)],
      b = p[o.close ? (i + 1) % n : Math.min(n - 1, i + 1)],
      L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
      nx = -(b[1] - a[1]) / L,
      ny = (b[0] - a[0]) / L,
      j = o.close ? Math.min(i, n - i) : i,
      d = (noise2(j * 0.16 + s, s) - 0.5) * 2 * wob,
      e = tp ? clamp(Math.min(i, n - 1 - i) / tp, 0.25, 1) : 1,
      k = w * (0.72 + 0.6 * noise2(j * 0.09 + s, s + 7)) * e;
    l.push([p[i][0] + nx * (d + k), p[i][1] + ny * (d + k)]);
    r.push([p[i][0] + nx * (d - k), p[i][1] + ny * (d - k)]);
  }
  g.fillStyle = o.col || INK;
  g.beginPath();
  for (const q of l) g.lineTo(q[0], q[1]);
  if (o.close) g.closePath();
  if (o.close) {
    r.reverse();
    g.moveTo(r[0][0], r[0][1]);
    for (const q of r) g.lineTo(q[0], q[1]);
    g.closePath();
    g.fill('evenodd');
  } else {
    for (const q of r.reverse()) g.lineTo(q[0], q[1]);
    g.closePath();
    g.fill();
  }
}
/** a painted thing: colour first, then its outline in ink */
export function thing(
  g: G,
  pts: Pts,
  fill: string | CanvasGradient | CanvasPattern | null,
  o: { w?: number; col?: string; seed?: number; soft?: boolean; wob?: number; inside?: () => void } = {},
) {
  const p = run(pts, o.soft ?? true, true, 7);
  if (fill || o.inside) {
    g.save();
    trace(g, p);
    if (fill) {
      g.fillStyle = fill;
      g.fill();
    }
    if (o.inside) {
      g.clip();
      o.inside();
    }
    g.restore();
  }
  if (o.w !== 0) ink(g, pts, { ...o, close: true });
}
export const box = (x: number, y: number, w: number, h: number): Pts => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h],
];
/** round things, as points */
export const ring = (x: number, y: number, rx: number, ry = rx, n = 14, a = 0): Pts =>
  Array.from({ length: n }, (_, i) => {
    const q = (i / n) * TAU;
    return [x + Math.cos(q) * rx * Math.cos(a) - Math.sin(q) * ry * Math.sin(a), y + Math.cos(q) * rx * Math.sin(a) + Math.sin(q) * ry * Math.cos(a)];
  });
/** shading with a pen. Clip first, or use it inside a `thing` */
export function hatch(
  g: G,
  x: number,
  y: number,
  w: number,
  h: number,
  o: { gap?: number; ang?: number; col?: string; w?: number; seed?: number } = {},
) {
  const r = rng(o.seed ?? 3),
    a = o.ang ?? -0.9,
    gap = o.gap ?? 7,
    R = Math.hypot(w, h) / 2;
  g.save();
  g.translate(x + w / 2, y + h / 2);
  g.rotate(a);
  for (let i = -R; i < R; i += gap * r.r(0.7, 1.3)) {
    const j = r.r(0, 0.25) * R;
    ink(
      g,
      [
        [-R + j, i],
        [0, i + r.r(-1.5, 1.5)],
        [R - j * r(), i + r.r(-1, 1)],
      ],
      { w: o.w ?? 1.3, col: o.col ?? 'rgba(31,24,18,.5)', seed: i + 90 },
    );
  }
  g.restore();
}
/** boards with a grain, along x */
export function wood(
  g: G,
  w: number,
  h: number,
  o: { col?: string; dark?: string; light?: string; seed?: number; boards?: number; ink?: number } = {},
) {
  const r = rng(o.seed ?? 5),
    n = o.boards ?? 1,
    bh = h / n,
    dark = o.dark || 'rgba(60,30,8,.2)',
    light = o.light || 'rgba(255,238,200,.16)';
  g.save();
  g.fillStyle = o.col || '#c89a62';
  g.fillRect(0, 0, w, h);
  for (let b = 0; b < n; b++) {
    g.save();
    g.beginPath();
    g.rect(0, b * bh, w, bh);
    g.clip();
    g.fillStyle = r() < 0.5 ? `rgba(255,240,205,${r.r(0, 0.12)})` : `rgba(60,28,6,${r.r(0, 0.12)})`;
    g.fillRect(0, b * bh, w, bh);
    const kx = r.r(0.1, 0.9) * w,
      ky = (b + r.r(0.25, 0.75)) * bh,
      knot = r() < 0.55,
      kr = bh * r.r(0.05, 0.1);
    for (let i = 0; i < bh / 3.4; i++) {
      const y = b * bh + (i + r()) * 3.4;
      g.strokeStyle = r() < 0.68 ? dark : light;
      g.lineWidth = r.r(0.5, 1.7);
      g.beginPath();
      const s = r() * 90;
      for (let x = -4; x <= w + 12; x += 14) {
        const d = knot ? (y > ky ? 1 : -1) * kr * 1.7 * Math.exp(-Math.pow((x - kx) / (kr * 4.2), 2)) * Math.exp(-Math.abs(y - ky) / (kr * 3)) : 0;
        g.lineTo(x, y + d + (noise2(x * 0.011 + s, i * 0.33 + b * 9) - 0.5) * 5);
      }
      g.stroke();
    }
    if (knot) {
      g.fillStyle = 'rgba(70,34,10,.55)';
      g.beginPath();
      g.ellipse(kx, ky, kr * 1.25, kr * 0.8, 0.2, 0, TAU);
      g.fill();
    }
    g.restore();
    if (b && o.ink !== 0)
      ink(
        g,
        [
          [0, b * bh],
          [w / 2, b * bh + r.r(-0.6, 0.6)],
          [w, b * bh],
        ],
        { w: o.ink ?? 2.2, col: 'rgba(34,18,8,.8)', seed: b + 3, taper: 0 },
      );
  }
  g.restore();
}
/** specks and fibres, for paper and card */
export function fibres(g: G, x: number, y: number, w: number, h: number, seed = 2, k = 1) {
  const r = rng(seed),
    n = ((w * h) / 520) * k;
  g.save();
  for (let i = 0; i < n; i++) {
    g.fillStyle = r() < 0.6 ? `rgba(110,72,28,${r.r(0.03, 0.13)})` : `rgba(255,255,255,${r.r(0.05, 0.25)})`;
    g.fillRect(x + r() * w, y + r() * h, r.r(0.8, 9), r.r(0.6, 1.4));
  }
  g.restore();
}
/** a sheet of paper lying on something, with its shadow. What is on it is drawn by `f`, from its top left corner */
export function sheet(
  g: G,
  x: number,
  y: number,
  w: number,
  h: number,
  o: { rot?: number; col?: string; seed?: number; curl?: number; edge?: number; shade?: number } = {},
  f?: (g: G) => void,
) {
  const r = rng(o.seed ?? 4),
    e = o.edge ?? 1.6,
    pts: Pts = [];
  for (const [a, b, c, d] of [
    [0, 0, w, 0],
    [w, 0, w, h],
    [w, h, 0, h],
    [0, h, 0, 0],
  ])
    for (let i = 0; i < 6; i++) pts.push([lerp(a, c, i / 6) + r.r(-e, e) * (i ? 1 : 0.4), lerp(b, d, i / 6) + r.r(-e, e) * (i ? 1 : 0.4)]);
  g.save();
  g.translate(x + w / 2, y + h / 2);
  g.rotate(o.rot ?? 0);
  g.translate(-w / 2, -h / 2);
  g.save();
  g.shadowColor = `rgba(4,8,8,${o.shade ?? 0.55})`;
  g.shadowBlur = 16 * (o.curl ?? 1);
  g.shadowOffsetX = 5;
  g.shadowOffsetY = 9 * (o.curl ?? 1);
  g.fillStyle = o.col || PAPER;
  trace(g, pts);
  g.fill();
  g.restore();
  g.save();
  trace(g, pts);
  g.clip();
  fibres(g, 0, 0, w, h, o.seed ?? 4);
  const l = g.createLinearGradient(0, 0, w, h);
  l.addColorStop(0, 'rgba(255,250,232,.35)');
  l.addColorStop(0.5, 'rgba(255,250,232,0)');
  l.addColorStop(1, 'rgba(80,46,12,.2)');
  g.fillStyle = l;
  g.fillRect(0, 0, w, h);
  f?.(g);
  g.restore();
  g.restore();
}
/** masking tape, torn off by hand */
export function tape(g: G, x: number, y: number, w: number, h = 24, rot = 0, seed = 1, col = 'rgba(226,200,132,.86)') {
  const r = rng(seed),
    pts: Pts = [];
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  for (let i = 0; i <= 4; i++) pts.push([-w / 2 + r.r(-2.6, 2.6), -h / 2 + (i / 4) * h]);
  pts.reverse();
  for (let i = 0; i <= 4; i++) pts.push([w / 2 + r.r(-2.6, 2.6), -h / 2 + (i / 4) * h]);
  g.shadowColor = 'rgba(20,10,0,.35)';
  g.shadowBlur = 4;
  g.shadowOffsetY = 2;
  g.fillStyle = col;
  trace(g, pts);
  g.fill();
  g.shadowColor = 'transparent';
  g.clip();
  for (let i = 0; i < w / 5; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? '255,248,220' : '130,92,30'},${r.r(0.04, 0.16)})`;
    g.fillRect(-w / 2 + r() * w, -h / 2, r.r(0.8, 3), h);
  }
  g.restore();
}
/** brushed metal, filling what is clipped */
export function brushed(g: G, x: number, y: number, w: number, h: number, o: { col?: string; up?: boolean; seed?: number; k?: number } = {}) {
  const r = rng(o.seed ?? 6),
    k = o.k ?? 1;
  g.fillStyle = o.col || '#a9aca6';
  g.fillRect(x, y, w, h);
  const n = (o.up ? w : h) * 1.1;
  for (let i = 0; i < n; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? '255,255,250' : '20,24,26'},${r.r(0.02, 0.1) * k})`;
    if (o.up) g.fillRect(x + r() * w, y + r.r(-0.2, 0.5) * h, r.r(0.5, 1.4), h * r.r(0.3, 1));
    else g.fillRect(x + r.r(-0.2, 0.5) * w, y + r() * h, w * r.r(0.3, 1), r.r(0.5, 1.4));
  }
}
/** a screw with a slot */
export function screw(g: G, x: number, y: number, r = 6, a = 0.6) {
  const m = g.createRadialGradient(x - r * 0.4, y - r * 0.5, r * 0.1, x, y, r);
  m.addColorStop(0, '#efe9d8');
  m.addColorStop(1, '#75705f');
  g.fillStyle = m;
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = Math.max(1, r * 0.24);
  g.stroke();
  g.lineWidth = r * 0.36;
  g.beginPath();
  g.moveTo(x - Math.cos(a) * r * 0.7, y - Math.sin(a) * r * 0.7);
  g.lineTo(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7);
  g.stroke();
}
/** words, broken into lines that fit. Gives back how tall they are */
export function words(
  g: G,
  t: string,
  x: number,
  y: number,
  o: { px?: number; font?: string; wt?: number; col?: string; align?: CanvasTextAlign; max?: number; lh?: number; rot?: number; dry?: boolean } = {},
) {
  const px = o.px ?? 18,
    lh = px * (o.lh ?? 1.22);
  g.save();
  g.translate(x, y);
  if (o.rot) g.rotate(o.rot);
  g.font = `${o.wt ?? 400} ${px}px ${o.font || PM}`;
  g.textAlign = o.align || 'left';
  g.textBaseline = 'alphabetic';
  g.fillStyle = o.col || BLUE;
  const ls = lines(g, t, o.max);
  if (!o.dry) ls.forEach((l, i) => g.fillText(l, 0, i * lh));
  g.restore();
  return ls.length * lh;
}
export function lines(g: G, t: string, max?: number) {
  const out: string[] = [];
  for (const p of t.split('\n')) {
    let l = '';
    for (const w of p.split(' ')) {
      if (l && max && g.measureText(l + ' ' + w).width > max) {
        out.push(l);
        l = w;
      } else l = l ? l + ' ' + w : w;
    }
    out.push(l);
  }
  return out;
}
/** the pool of light the work lies in: everything outside it fades into the room */
export function poolOf(g: G, W: number, H: number, soft = 0.12) {
  const e = Math.min(W, H) * soft;
  g.save();
  g.globalCompositeOperation = 'destination-in';
  const c = bake(W, H, 0.5, (k) => {
    /* only the blurred shadow of the shape is wanted, so the shape itself stands far outside the picture */
    k.shadowColor = '#000';
    k.shadowBlur = e * 0.45;
    k.shadowOffsetX = 4000;
    k.beginPath();
    k.roundRect(e * 0.62 - 8000, e * 0.62, W - e * 1.24, H - e * 1.24, e * 1.5);
    k.fill();
  });
  g.drawImage(c, 0, 0, W, H);
  g.restore();
}
/** lamplight from one side and darkness on the other, over whatever is there */
export function lamplit(g: G, W: number, H: number, x: number, y: number, o: { r?: number; col?: string; dark?: string } = {}) {
  const R = o.r ?? Math.max(W, H) * 0.95,
    l = g.createRadialGradient(x, y, 0, x, y, R);
  l.addColorStop(0, o.col || 'rgba(255,214,140,.34)');
  l.addColorStop(0.45, 'rgba(255,200,120,.06)');
  l.addColorStop(1, o.dark || 'rgba(3,9,12,.62)');
  g.fillStyle = l;
  g.fillRect(0, 0, W, H);
}
/** a soft shadow under something */
export function shadow(g: G, x: number, y: number, rx: number, ry: number, a = 0.45) {
  g.save();
  g.translate(x, y);
  g.scale(1, ry / rx);
  const s = g.createRadialGradient(0, 0, rx * 0.2, 0, 0, rx);
  s.addColorStop(0, `rgba(3,6,8,${a})`);
  s.addColorStop(0.6, `rgba(3,6,8,${a * 0.6})`);
  s.addColorStop(1, 'rgba(3,6,8,0)');
  g.fillStyle = s;
  g.fillRect(-rx, -rx, rx * 2, rx * 2);
  g.restore();
}
/** a hand-drawn arrow, for a note on a plan. `bend` bows it to one side */
export function arrow(g: G, a: number[], b: number[], o: { bend?: number; w?: number; col?: string; head?: number; seed?: number } = {}) {
  const mx = (a[0] + b[0]) / 2,
    my = (a[1] + b[1]) / 2,
    L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
    k = o.bend ?? 0,
    m = [mx - ((b[1] - a[1]) / L) * k, my + ((b[0] - a[0]) / L) * k],
    h = o.head ?? 11,
    q = Math.atan2(b[1] - m[1], b[0] - m[0]) + (k ? Math.sign(k) * -0.12 : 0),
    s = { w: o.w ?? 2.6, col: o.col || BLUE, seed: o.seed ?? 4 };
  ink(g, [a, m, b], s);
  ink(g, [[b[0] - Math.cos(q - 0.55) * h, b[1] - Math.sin(q - 0.55) * h], b, [b[0] - Math.cos(q + 0.55) * h, b[1] - Math.sin(q + 0.55) * h]], {
    ...s,
    soft: false,
    taper: 0,
  });
}
/** a tick in pencil */
export const check = (g: G, x: number, y: number, s = 1, col = RED) =>
  ink(
    g,
    [
      [x - 9 * s, y - 1 * s],
      [x - 3 * s, y + 7 * s],
      [x + 13 * s, y - 13 * s],
    ],
    { w: 4 * s, col, soft: false, taper: 1 },
  );
/** a moth from above, drawn. `open` 0..1 spreads the wings */
export function moth(g: G, x: number, y: number, s = 1, rot = 0, open = 1, col = '#d8c7a0') {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.scale(s, s);
  for (const d of [-1, 1]) {
    g.save();
    g.scale(d * lerp(0.35, 1, open), 1);
    thing(
      g,
      [
        [1, -5],
        [14, -13],
        [23, -8],
        [17, 3],
        [3, 5],
      ],
      col,
      { w: 1.5, col: '#4a3a22', seed: 3 },
    );
    thing(
      g,
      [
        [1, 2],
        [14, 3],
        [16, 11],
        [7, 14],
        [1, 8],
      ],
      '#c4ae80',
      { w: 1.4, col: '#4a3a22', seed: 5 },
    );
    g.fillStyle = '#5a4426';
    g.beginPath();
    g.arc(14, -6, 2.4, 0, TAU);
    g.fill();
    ink(
      g,
      [
        [1, -9],
        [5, -15],
        [9, -17],
      ],
      { w: 1.2, col: '#4a3a22' },
    );
    g.restore();
  }
  thing(g, ring(0, 1, 3, 10, 10), '#8a744c', { w: 1.3, col: '#4a3a22' });
  g.restore();
}
/** a warm spot on a thing: here */
export function glow(g: G, x: number, y: number, r: number, k: number) {
  if (k <= 0) return;
  g.save();
  g.globalCompositeOperation = 'lighter';
  const l = g.createRadialGradient(x, y, 0, x, y, r);
  l.addColorStop(0, `rgba(255,190,96,${(0.6 * k).toFixed(3)})`);
  l.addColorStop(0.45, `rgba(255,160,70,${(0.26 * k).toFixed(3)})`);
  l.addColorStop(1, 'rgba(255,150,60,0)');
  g.fillStyle = l;
  g.fillRect(x - r, y - r, 2 * r, 2 * r);
  g.restore();
}
// ---- the sounds of small things. All of them are silent until the player has touched the page
type Sn = { v?: number; r?: number; rev?: number; p?: Vector3; ref?: number };
/** a noise of your own: `f` gets where it goes, when, how loud and how high. With `p` it comes from a place in the scene */
export const on = (o: Sn, f: (d: AudioNode, t: number, v: number, r: number) => void) => {
  const c = A.c;
  if (c && c.state === 'running') f(A.node({ v: 1, rev: o.rev ?? 0.06, p: o.p, ref: o.ref }), c.currentTime + 0.004, o.v ?? 1, o.r ?? 1);
};
/**
 * Words for a noise that has to be known, for people who cannot hear it: `[the bell in her hand]`. Only with `settings.captions`.
 * For noises take `on` and `snd`: every effect of `A.sfx` brings words of its own, and "glass breaks" is wrong when a wire only glints
 */
export const tell = (t: string, p?: Vector3) => {
  const w = (A as any).words;
  if (w?.tell) w.tell(t, p, true);
  else (ui as any).caption?.(t, p);
};
/** a small knock in the hand, on phones and pads whose `Input` can do it */
export const bump = (ms = 12, k = 0.4) => (E.input as any).buzz?.(ms, Math.min(1, k));
export const snd = {
  /** a wire over a corner, a bead, a small catch */
  tick: (o: Sn = {}) =>
    on(o, (d, t, v, r) => {
      A.nz(d, t, 0.018, 0.16 * v, { f: 2900 * r, q: 2.4 });
      A.osc(d, t, 940 * r, 0.03, 0.05 * v, { w: 'triangle', to: 620 * r });
    }),
  /** wood on wood. The hand feels it too */
  knock(o: Sn = {}) {
    bump(9, 0.35 * (o.v ?? 1));
    on(o, (d, t, v, r) => {
      A.osc(d, t, 210 * r, 0.09, 0.34 * v, { to: 128 * r });
      A.nz(d, t, 0.03, 0.2 * v, { f: 900 * r, q: 1.2 });
    });
  },
  /** something heavy and metal closes. The hand feels it too */
  clunk(o: Sn = {}) {
    bump(16, 0.6 * (o.v ?? 1));
    on({ rev: 0.12, ...o }, (d, t, v, r) => {
      A.osc(d, t, 120 * r, 0.16, 0.5 * v, { to: 62 * r });
      A.nz(d, t, 0.05, 0.3 * v, { f: 1500 * r, q: 0.9 });
      A.osc(d, t + 0.012, 1340 * r, 0.11, 0.05 * v, { w: 'triangle' });
      A.osc(d, t + 0.012, 2117 * r, 0.07, 0.03 * v, { w: 'triangle' });
    });
  },
  /** a blade over enamel, sandpaper, a pencil: `r` higher is finer */
  scrape: (o: Sn & { len?: number } = {}) =>
    on(o, (d, t, v, r) => A.nz(d, t, o.len ?? 0.09, 0.14 * v, { f: 3300 * r, to: 4600 * r, q: 1.3, a: 0.012 })),
  /** one thin wire */
  pluck: (o: Sn & { hz?: number; len?: number } = {}) =>
    on({ rev: 0.2, ...o }, (d, t, v, r) => {
      const f = (o.hz ?? 440) * r,
        l = o.len ?? 0.5;
      A.osc(d, t, f, l, 0.13 * v, { w: 'triangle', a: 0.002 });
      A.osc(d, t, f * 2.01, l * 0.5, 0.05 * v, { a: 0.002 });
      A.osc(d, t, f * 3.03, l * 0.25, 0.03 * v, { a: 0.002 });
      A.nz(d, t, 0.012, 0.05 * v, { f: 4200, q: 1 });
    }),
  /** a sleeve on wet glass */
  squeak: (o: Sn & { len?: number } = {}) =>
    on(o, (d, t, v, r) => {
      const l = o.len ?? 0.12;
      A.osc(d, t, 780 * r, l, 0.05 * v, { w: 'triangle', to: 1180 * r, a: 0.02, vib: 60, vf: 31 });
      A.nz(d, t, l, 0.05 * v, { f: 2600 * r, q: 3, a: 0.02 });
    }),
  /** a card, a slide, a drawer that runs home */
  slide: (o: Sn & { len?: number } = {}) =>
    on(o, (d, t, v, r) => A.nz(d, t, o.len ?? 0.22, 0.2 * v, { k: 'pink', f: 900 * r, to: 2300 * r, q: 0.9, a: 0.05 })),
  /** somebody breathes on a piece of glass */
  huff: (o: Sn & { len?: number } = {}) =>
    on(o, (d, t, v, r) => A.nz(d, t, o.len ?? 0.7, 0.2 * v, { k: 'pink', f: 620 * r, to: 420 * r, q: 0.7, a: 0.16 })),
  /** light on clean metal */
  glint: (o: Sn = {}) =>
    on({ rev: 0.4, ...o }, (d, t, v, r) =>
      [2637, 3520, 5274].forEach((f, i) => A.osc(d, t + i * 0.055, f * r, 0.5 - i * 0.1, (0.055 - i * 0.012) * v, { a: 0.002 })),
    ),
  /** a lot of current begins, or ends */
  thump: (o: Sn = {}) =>
    on({ rev: 0.25, ...o }, (d, t, v, r) => {
      A.osc(d, t, 96 * r, 0.4, 0.42 * v, { to: 36 * r });
      /* the part that a phone can play */
      A.nz(d, t, 0.08, 0.6 * v, { k: 'pink', f: 640 * r, q: 0.7 });
    }),
  /** a tight wire lets go */
  spring: (o: Sn = {}) =>
    on({ rev: 0.4, ...o }, (d, t, v, r) => {
      A.osc(d, t, 262 * r, 0.9, 0.2 * v, { w: 'sawtooth', to: 175 * r, vib: 12, vf: 19 });
      A.osc(d, t, 790 * r, 0.5, 0.07 * v, { to: 520 * r });
      A.nz(d, t, 0.02, 0.2 * v, { f: 2600 * r, q: 1.4 });
    }),
  /** an old wire that is not quite dead */
  crackle: (o: Sn = {}) =>
    on({ rev: 0, ...o }, (d, t, v, r) => {
      for (let i = 0; i < 6; i++)
        A.nz(d, t + i * i * 0.011 + Math.random() * 0.02, 0.008 + 0.018 * Math.random(), 0.7 * v, { f: (1500 + 2200 * Math.random()) * r, q: 1.6 });
    }),
  /** a pencil makes one stroke */
  pencil: (o: Sn = {}) => on(o, (d, t, v, r) => A.nz(d, t, 0.07, 0.09 * v, { f: 2300 * r, to: 3100 * r, q: 1.1, a: 0.01 })),
};
/** a needle that lags, overshoots and settles */
export class Needle {
  x = 0;
  private v = 0;
  constructor(
    public k = 90,
    public d = 9,
  ) {}
  step(to: number, dt: number) {
    const n = Math.max(1, Math.ceil(dt / 0.012)),
      h = dt / n;
    for (let i = 0; i < n; i++) {
      this.v += ((to - this.x) * this.k - this.v * this.d) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
}
export { clamp, damp, lerp, noise2, rng, PI, TAU };
