// Everything on paper. A sheet is one picture that holds all the letters, drawings, labels and photographs of a place, so however many there are they cost
// one draw call. `papers()` at the bottom is a ready-made sheet of things that lie about anywhere: take those first.
import * as THREE from 'three';
import type { Builder } from '../gfx/builder';
import { mat } from '../gfx/materials';
import { canvasTex } from '../gfx/textures';
import { canvas, PI, rng, TAU } from '../core/util';
import { E } from '../core/engine';
import { F } from './signs';
export type G = CanvasRenderingContext2D;
export type Painter = (g: G, w: number, h: number) => void;
const PAD = 4;
export class Sheet {
  m!: THREE.MeshStandardMaterial;
  tex!: THREE.CanvasTexture;
  private items: { n: string; w: number; h: number; f: Painter }[] = [];
  private at = new Map<string, [number, number, number, number]>();
  private g!: G;
  private k = 1;
  constructor(
    readonly key: string,
    readonly W: number,
    readonly H: number,
  ) {}
  /** a place of w by h points for a picture called n */
  add(n: string, w: number, h: number, f: Painter) {
    this.items.push({ n, w, h, f });
    return this;
  }
  /** lay everything out, tallest first, and paint it */
  done(rough = 0.85) {
    this.k = E.q?.dens < 0.5 ? 0.5 : 1;
    const [c, g] = canvas(this.W * this.k, this.H * this.k);
    this.g = g;
    g.scale(this.k, this.k);
    let x = PAD,
      y = PAD,
      row = 0;
    for (const i of this.items.sort((a, b) => b.h - a.h)) {
      if (x + i.w + PAD > this.W) {
        x = PAD;
        y += row + PAD * 2;
        row = 0;
      }
      if (y + i.h + PAD > this.H) {
        console.error(`The sheet "${this.key}" has no room for "${i.n}"`);
        continue;
      }
      row = Math.max(row, i.h);
      this.at.set(i.n, [x, y, i.w, i.h]);
      this.paint(i.n, i.f);
      x += i.w + PAD * 2;
    }
    this.items = [];
    this.tex = canvasTex(c);
    this.m = mat(null, { map: this.tex, rough, key: 'paper ' + this.key });
    return this;
  }
  private paint(n: string, f: Painter) {
    const [x, y, w, h] = this.at.get(n)!,
      g = this.g,
      k = this.k,
      c = g.canvas;
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.translate(x, y);
    f(g, w, h);
    g.restore();
    /* the edges run over a little, or thin lines of the neighbor show from far away */
    const [X, Y, A, B] = [x * k, y * k, w * k, h * k];
    g.drawImage(c, X, Y, A, 1, x, y - PAD, w, PAD);
    g.drawImage(c, X, Y + B - 1, A, 1, x, y + h, w, PAD);
    g.drawImage(c, X, Y, 1, B, x - PAD, y, PAD, h);
    g.drawImage(c, X + A - 1, Y, 1, B, x + w, y, PAD, h);
  }
  /** paint something new in a place that is already taken: a photograph that has just been developed, one more night on the calendar */
  redraw(n: string, f: Painter, now = true) {
    if (!this.at.has(n)) return;
    this.paint(n, f);
    if (now) this.tex.needsUpdate = true;
  }
  has = (n: string) => this.at.has(n);
  /** how wide it is for its height */
  ratio = (n: string) => {
    const a = this.at.get(n);
    return a ? a[2] / a[3] : 1;
  };
  uv(n: string): [number, number, number, number] {
    const a = this.at.get(n);
    if (!a) throw new Error(`The sheet "${this.key}" has no "${n}"`);
    return [a[0] / this.W, 1 - (a[1] + a[3]) / this.H, (a[0] + a[2]) / this.W, 1 - a[1] / this.H];
  }
  /** hang it up: facing +z, its middle at x, y. Without h it keeps its shape */
  pic(b: Builder, n: string, x: number, y: number, z: number, w: number, h = w / this.ratio(n), tint?: any) {
    const c = b.cast;
    b.cast = false;
    b.use(this.m, tint);
    b.pic(x, y, z, w, h, ...this.uv(n));
    b.cast = c;
    return this;
  }
  /** lay it down with its top towards -z */
  lie(b: Builder, n: string, x: number, y: number, z: number, w: number, yaw = 0, d = w / this.ratio(n), tint?: any) {
    const [u0, v0, u1, v1] = this.uv(n),
      c = b.cast;
    b.cast = false;
    b.use(this.m, tint);
    b.push().t(x, y, z).ry(yaw);
    b.quad([-w / 2, 0, d / 2], [w / 2, 0, d / 2], [w / 2, 0, -d / 2], [-w / 2, 0, -d / 2], [u0, v0, u1, v0, u1, v1, u0, v1]);
    b.pop();
    b.cast = c;
    return this;
  }
  /** something flat with a little body: a box of cereal, a book, a frame. The picture is on the +z side; the rest takes `side` and `col` */
  card(b: Builder, n: string, x: number, y: number, z: number, w: number, h: number, d: number, side: THREE.Material, col: any) {
    b.use(side, col);
    b.box(x, y, z, w, h, d);
    return this.pic(b, n, x, y + h / 2, z + d / 2 + 0.0008, w, h);
  }
}
const made = new Map<string, Sheet>();
/** the sheet of a place: painted the first time it is asked for, kept after that */
export function sheet(key: string, W: number, H: number, fill: (s: Sheet) => void, rough?: number) {
  let s = made.get(key);
  if (!s) {
    s = new Sheet(key, W, H);
    fill(s);
    s.done(rough);
    made.set(key, s);
  }
  return s;
}
// ---------- paper
/** a sheet of paper with a little life in it. `lines` ruled, `folds` as a letter is folded */
export function ground(
  g: G,
  w: number,
  h: number,
  col = '#f1e9d6',
  o: { seed?: number; lines?: number; folds?: number; wear?: number; margin?: number } = {},
) {
  g.fillStyle = col;
  g.fillRect(0, 0, w, h);
  const r = rng(o.seed ?? w + h),
    k = o.wear ?? 1;
  for (let i = 0; i < (w * h * k) / 400; i++) {
    g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.09)' : 'rgba(60,36,14,.05)';
    g.fillRect(r() * w, r() * h, r.r(1, 7), 1);
  }
  if (o.lines) {
    g.fillStyle = 'rgba(80,120,170,.34)';
    for (let y = o.lines * 2; y < h - 4; y += o.lines) g.fillRect(0, y, w, 1);
  }
  if (o.margin) {
    g.fillStyle = 'rgba(190,60,50,.4)';
    g.fillRect(o.margin, 0, 1.2, h);
  }
  for (let i = 1; i <= (o.folds || 0); i++) {
    const y = (h * i) / (o.folds! + 1);
    g.fillStyle = 'rgba(60,40,20,.13)';
    g.fillRect(0, y, w, 1.5);
    g.fillStyle = 'rgba(255,255,255,.25)';
    g.fillRect(0, y + 1.5, w, 1.5);
  }
  const q = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.hypot(w, h) * 0.55);
  q.addColorStop(0, 'rgba(90,60,20,0)');
  q.addColorStop(1, `rgba(90,60,20,${0.13 * k})`);
  g.fillStyle = q;
  g.fillRect(0, 0, w, h);
}
export interface HandO {
  col?: string;
  align?: 'left' | 'center' | 'right';
  max?: number;
  /** marker | pencil | pen | caps | child: how it was written */
  k?: 'marker' | 'pencil' | 'pen' | 'caps' | 'child';
  up?: number;
  seed?: number;
}
const HANDS = {
  marker: { f: F.mk, wt: 400, lean: 0, wide: 0.94, wob: 0.02, col: '#26303c' },
  pencil: { f: F.ov, wt: 400, lean: 0.3, wide: 0.82, wob: 0.022, col: '#55524e' },
  pen: { f: F.ov, wt: 400, lean: 0.36, wide: 0.86, wob: 0.026, col: '#2a3f78' },
  caps: { f: F.ov, wt: 600, lean: 0.05, wide: 0.9, wob: 0.035, col: '#2c3246' },
  child: { f: F.mk, wt: 400, lean: -0.06, wide: 1.04, wob: 0.09, col: '#2f5aa0' },
} as const;
/** a line written by hand, letter by letter, so that no two are quite alike */
export function hand(g: G, t: string, x: number, y: number, px: number, o: HandO = {}) {
  const K = HANDS[o.k || 'pen'],
    r = rng(o.seed ?? t.length * 31 + Math.round(px * 3 + x + y)),
    s = o.k === 'caps' ? t.toUpperCase() : t;
  g.save();
  g.font = `${K.wt} ${px}px ${K.f}`;
  g.textBaseline = 'alphabetic';
  g.textAlign = 'left';
  g.fillStyle = o.col || K.col;
  const W = [...s].map((c) => g.measureText(c).width * K.wide + px * (c === ' ' ? 0.05 : 0.02)),
    all = W.reduce((a, c) => a + c, 0),
    k = o.max && all > o.max ? o.max / all : 1;
  g.translate(x, y);
  g.rotate(-(o.up ?? 0.008));
  g.scale(k, k);
  let q = o.align === 'center' ? -all / 2 : o.align === 'right' ? -all : 0;
  [...s].forEach((c, i) => {
    g.save();
    g.translate(q, r.r(-1, 1) * K.wob * px);
    g.rotate(r.r(-1, 1) * K.wob);
    const z = 1 + r.r(-1, 1) * K.wob * 1.2;
    g.transform(K.wide * z, 0, -K.lean, z, 0, 0);
    g.fillText(c, 0, 0);
    g.restore();
    q += W[i];
  });
  g.restore();
  return all * k;
}
/** a typewriter: every letter a little too dark or too light. Returns the y of the next line */
export function typed(g: G, lines: string[], x: number, y: number, px = 11, o: { col?: string; gap?: number; bold?: boolean } = {}) {
  const r = rng(lines.length * 7 + px);
  g.save();
  g.font = `${o.bold ? 700 : 400} ${px}px ${F.cp}`;
  g.textBaseline = 'alphabetic';
  g.textAlign = 'left';
  g.fillStyle = o.col || '#26221e';
  for (const l of lines) {
    let q = x;
    for (const c of l) {
      g.globalAlpha = r.r(0.72, 1);
      g.fillText(c, q, y + r.r(-0.35, 0.35));
      q += px * 0.6;
    }
    y += o.gap ?? px * 1.35;
  }
  g.restore();
  return y;
}
/** print: one line, made to fit */
export function print(
  g: G,
  t: string,
  x: number,
  y: number,
  px: number,
  o: { f?: string; wt?: number; col?: string; align?: CanvasTextAlign; max?: number } = {},
) {
  g.save();
  g.font = `${o.wt ?? 700} ${px}px ${o.f || F.ov}`;
  g.fillStyle = o.col || '#26221e';
  g.textAlign = o.align || 'left';
  g.textBaseline = 'alphabetic';
  const w = g.measureText(t).width,
    k = o.max && w > o.max ? o.max / w : 1;
  g.translate(x, y);
  g.scale(k, 1);
  g.fillText(t, 0, 0);
  g.restore();
}
/** a pen, crayon or pencil line through points, not quite straight */
export function stroke(g: G, pts: number[][], w = 2, col = '#3a2a20', o: { seed?: number; wob?: number; smooth?: boolean; alpha?: number } = {}) {
  const r = rng((o.seed ?? 1) * 97 + pts.length),
    e = o.wob ?? 0.7;
  g.save();
  g.globalAlpha = o.alpha ?? 1;
  g.strokeStyle = col;
  g.lineWidth = w;
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  if (o.smooth)
    for (let i = 1; i < pts.length - 1; i++) {
      const p = pts[i],
        q = pts[i + 1];
      g.quadraticCurveTo(
        p[0] + r.r(-e, e),
        p[1] + r.r(-e, e),
        i < pts.length - 2 ? (p[0] + q[0]) / 2 : q[0],
        i < pts.length - 2 ? (p[1] + q[1]) / 2 : q[1],
      );
    }
  else
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1],
        p = pts[i];
      g.quadraticCurveTo((a[0] + p[0]) / 2 + r.r(-e, e), (a[1] + p[1]) / 2 + r.r(-e, e), p[0], p[1]);
    }
  g.stroke();
  g.restore();
}
/** wax crayon: fill a shape with strokes that do not quite cover it */
export function crayon(
  g: G,
  x: number,
  y: number,
  w: number,
  h: number,
  col: string,
  o: { a?: number; n?: number; lw?: number; seed?: number; clip?: (g: G) => void } = {},
) {
  const r = rng(o.seed ?? w * h),
    n = o.n ?? Math.round((w + h) / 5);
  g.save();
  if (o.clip) {
    g.beginPath();
    o.clip(g);
    g.clip();
  }
  g.translate(x + w / 2, y + h / 2);
  g.rotate(o.a ?? 0.7);
  g.strokeStyle = col;
  g.lineCap = 'round';
  const L = Math.hypot(w, h) / 2,
    a = o.a ?? 0.7,
    c = Math.cos(a),
    z = Math.sin(a);
  for (let i = 0; i <= n; i++) {
    const q = -L + (2 * L * i) / n,
      lw = (o.lw ?? 4) * r.r(0.7, 1.25);
    /* without a shape to stay in, a stroke begins and ends about where the rectangle does */
    let s0 = -L,
      s1 = L;
    if (!o.clip)
      for (const [d, m, e] of [
        [c, -q * z, w / 2],
        [z, q * c, h / 2],
      ]) {
        if (Math.abs(d) < 1e-4) {
          if (Math.abs(m) > e) s1 = s0 - 1;
          continue;
        }
        const a0 = (-e - m) / d,
          a1 = (e - m) / d;
        s0 = Math.max(s0, Math.min(a0, a1));
        s1 = Math.min(s1, Math.max(a0, a1));
      }
    const j = [r.r(-0.3, 0.9), r.r(-0.9, 0.3), r.r(-3, 3), r.r(-3, 3), r.r(-3, 3)];
    g.lineWidth = lw;
    g.globalAlpha = r.r(0.55, 0.95);
    if (s1 <= s0) continue;
    if (!o.clip) ((s0 += j[0] * lw), (s1 += j[1] * lw));
    g.beginPath();
    g.moveTo(s0, q + j[2]);
    g.quadraticCurveTo((s0 + s1) / 2, q + j[3], s1, q + j[4]);
    g.stroke();
  }
  g.restore();
}
/** a strip of tape */
export function tape(g: G, x: number, y: number, w = 34, h = 13, a = 0, col = 'rgba(232,214,160,.72)') {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.fillStyle = col;
  g.fillRect(-w / 2, -h / 2, w, h);
  g.fillStyle = 'rgba(255,255,255,.2)';
  g.fillRect(-w / 2, -h / 2, w, h * 0.3);
  g.restore();
}
export function pin(g: G, x: number, y: number, col = '#c8402c', r = 5) {
  g.fillStyle = 'rgba(30,18,8,.3)';
  g.beginPath();
  g.ellipse(x + r * 0.6, y + r * 0.8, r, r * 0.7, 0.4, 0, TAU);
  g.fill();
  g.fillStyle = col;
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,.6)';
  g.beginPath();
  g.arc(x - r * 0.3, y - r * 0.35, r * 0.3, 0, TAU);
  g.fill();
}
/** the ring a cup leaves */
export function ring(g: G, x: number, y: number, r: number, col = 'rgba(96,56,24,.3)') {
  g.strokeStyle = col;
  g.lineWidth = r * 0.11;
  g.beginPath();
  g.arc(x, y, r, 0.35, 6.05);
  g.stroke();
}
export const box = (g: G, x: number, y: number, w: number, h: number, col: string, lw = 0) => {
  if (lw) {
    g.strokeStyle = col;
    g.lineWidth = lw;
    g.strokeRect(x, y, w, h);
  } else {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
  }
};
// ---------- a month
export interface MonthO {
  y: number;
  /** 1 = January */
  m: number;
  name?: string;
  /** what the business that gave it away wants you to remember */
  foot?: string;
  /** text for a day, small, below its number */
  note?: (d: number) => string | undefined;
  noteCol?: string;
  ring?: number[];
  /** the picture on top; gets the height it may use */
  art?: Painter;
  col?: string;
  /** what is counted: up to this day the numbers are struck through */
  crossed?: number;
}
const MONTHS = 'January February March April May June July August September October November December'.split(' ');
/** where a day's box is on a calendar painted by `month`, in shares of its width and height: x, y, w, h */
export function dayBox(o: { y: number; m: number; art?: unknown }, d: number): [number, number, number, number] {
  const first = new Date(Date.UTC(o.y, o.m - 1, 1)).getUTCDay(),
    n = first + d - 1,
    top = o.art ? 0.47 : 0.16,
    rows = Math.ceil((first + new Date(Date.UTC(o.y, o.m, 0)).getUTCDate()) / 7),
    H = 0.94 - top;
  return [0.04 + ((n % 7) * 0.92) / 7, top + (Math.floor(n / 7) * H) / rows, 0.92 / 7, H / rows];
}
/** a page of a wall calendar. All of it is right: the first of October 1986 was a Wednesday */
export function month(g: G, w: number, h: number, o: MonthO) {
  ground(g, w, h, '#f4eedd', { wear: 0.6 });
  if (o.art) {
    g.save();
    g.beginPath();
    g.rect(w * 0.04, h * 0.03, w * 0.92, h * 0.325);
    g.clip();
    g.translate(w * 0.04, h * 0.03);
    o.art(g, w * 0.92, h * 0.325);
    g.restore();
  }
  const top = o.art ? 0.36 : 0.02,
    c = o.col || '#8c2f24';
  print(g, o.name || `${MONTHS[o.m - 1]} ${o.y}`, w / 2, h * (top + 0.055), h * 0.052, { f: F.cap, wt: 400, col: c, align: 'center', max: w * 0.9 });
  const days = new Date(Date.UTC(o.y, o.m, 0)).getUTCDate();
  for (let i = 0; i < 7; i++) {
    const [x, y, ww] = dayBox(o, 1),
      q = 0.04 + (i * 0.92) / 7;
    void x;
    print(g, 'SMTWTFS'[i], (q + ww / 2) * w, (y - 0.012) * h, h * 0.022, { align: 'center', col: i ? '#5a5248' : c });
  }
  for (let d = 1; d <= days; d++) {
    const [x, y, ww, hh] = dayBox(o, d).map((v, i) => v * (i % 2 ? h : w)),
      sun = (new Date(Date.UTC(o.y, o.m - 1, d)).getUTCDay() || 7) === 7;
    box(g, x, y, ww, hh, 'rgba(90,76,56,.5)', 1);
    print(g, String(d), x + ww * 0.1, y + hh * 0.36, hh * 0.34, { wt: 800, col: sun ? c : '#3a342c' });
    const t = o.note?.(d);
    if (t) hand(g, t, x + ww * 0.52, y + hh * 0.86, hh * 0.38, { k: 'pencil', align: 'center', max: ww * 0.92, col: o.noteCol });
    if (o.crossed && d <= o.crossed)
      stroke(
        g,
        [
          [x + ww * 0.1, y + hh * 0.9],
          [x + ww * 0.9, y + hh * 0.1],
        ],
        1.4,
        'rgba(60,60,80,.7)',
        { seed: d },
      );
    if (o.ring?.includes(d)) {
      g.strokeStyle = '#c8321e';
      g.lineWidth = Math.max(1.5, w * 0.007);
      g.beginPath();
      g.ellipse(x + ww / 2, y + hh / 2, ww * 0.56, hh * 0.52, 0.1, 0.2, TAU + 0.5);
      g.stroke();
    }
  }
  if (o.foot) print(g, o.foot, w / 2, h * 0.978, h * 0.026, { align: 'center', col: c, max: w * 0.9 });
  box(g, w * 0.46, h * 0.006, w * 0.08, h * 0.012, 'rgba(60,40,20,.5)');
}
// ---------- papers that lie about anywhere
/** small views for calendars, postcards and tins: a lake, hills behind it, a sun or a moon */
export function view(
  g: G,
  w: number,
  h: number,
  o: { sky?: string[]; sun?: [number, number, string]; water?: string[]; seed?: number; what?: 'boat' | 'light' | 'birch' | 'none' } = {},
) {
  const r = rng(o.seed ?? 3),
    s = o.sky || ['#5a86a4', '#d8c8a4', '#f0b47a'],
    q = g.createLinearGradient(0, 0, 0, h * 0.58);
  s.forEach((c, i) => q.addColorStop(i / (s.length - 1), c));
  g.fillStyle = q;
  g.fillRect(0, 0, w, h);
  const [sx, sy, sc] = o.sun || [0.7, 0.4, '#fff0c0'];
  g.fillStyle = sc;
  g.beginPath();
  g.arc(w * sx, h * sy, h * 0.055, 0, TAU);
  g.fill();
  for (const [y, c, a] of [
    [0.5, '#7a8a98', 0.05],
    [0.55, '#4a6268', 0.045],
  ] as [number, string, number][]) {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(0, h * 0.62);
    for (let i = 0; i <= 24; i++) g.lineTo((w * i) / 24, h * (y - a * (Math.sin(i * 0.5 + y * 40) + 0.6 * Math.sin(i * 1.3 + 2))));
    g.lineTo(w, h * 0.62);
    g.fill();
  }
  const wq = g.createLinearGradient(0, h * 0.58, 0, h);
  (o.water || ['#c8a07a', '#3f6a78', '#22444f']).forEach((c, i, a) => wq.addColorStop(i / (a.length - 1), c));
  g.fillStyle = wq;
  g.fillRect(0, h * 0.58, w, h * 0.42);
  for (let i = 0; i < 46; i++) {
    const y = h * (0.6 + 0.38 * r()),
      near = Math.abs(r() - 0.5) < 0.24;
    g.fillStyle = near ? sc : 'rgba(255,255,255,.16)';
    g.globalAlpha = near ? 0.5 : 1;
    const L = r.r(4, 18);
    g.fillRect(near ? w * sx - L / 2 + r.r(-12, 12) : r() * w, y, L, 1.4);
  }
  g.globalAlpha = 1;
  if (o.what === 'boat') {
    g.fillStyle = '#7a2f24';
    g.beginPath();
    g.moveTo(w * 0.28, h * 0.7);
    g.lineTo(w * 0.46, h * 0.7);
    g.lineTo(w * 0.43, h * 0.76);
    g.lineTo(w * 0.31, h * 0.76);
    g.fill();
    g.fillStyle = '#f2ead6';
    g.fillRect(w * 0.33, h * 0.6, w * 0.07, h * 0.1);
  }
  if (o.what === 'light') {
    g.fillStyle = '#f2ead6';
    g.beginPath();
    g.moveTo(w * 0.24, h * 0.66);
    g.lineTo(w * 0.265, h * 0.34);
    g.lineTo(w * 0.305, h * 0.34);
    g.lineTo(w * 0.33, h * 0.66);
    g.fill();
    g.fillStyle = '#b8402c';
    g.fillRect(w * 0.258, h * 0.28, w * 0.054, h * 0.06);
    g.fillRect(w * 0.253, h * 0.46, w * 0.066, h * 0.07);
  }
  if (o.what === 'birch')
    for (const x of [0.1, 0.17, 0.88]) {
      g.fillStyle = '#efe8d8';
      g.fillRect(w * x, 0, w * 0.018, h);
      g.fillStyle = '#3a342c';
      for (let i = 0; i < 7; i++) g.fillRect(w * x, h * r(), w * 0.012, 1.5);
      g.fillStyle = '#d8963a';
      for (let i = 0; i < 40; i++) g.fillRect(w * (x + r.r(-0.08, 0.1)), h * r() * 0.5, 3, 3);
    }
}
/** the ready-made sheet. Names: letter, note, envelope, bill, form, list, recipe, card, bulletin, receipt, postcard, news, map, crayon1, crayon2, crayon3, seed, coupon */
export const papers = () =>
  sheet('kit', 1024, 1024, (S) => {
    S.add('letter', 200, 260, (g, w, h) => {
      ground(g, w, h, '#efe6d2', { folds: 2 });
      hand(g, 'Dear all,', 22, 36, 15, { k: 'pen' });
      const T = [
        'We had frost on Tuesday and the',
        'tomatoes are in the bathtub.',
        'Arne fixed the pump himself, so',
        'somebody is coming on Friday to',
        'fix the pump.',
        'Tell the children there are still',
        'eleven kittens. Tell them twice.',
        'It is quiet here. It is nice, but',
        'you can have too much of it.',
        'Love, and wear a hat,',
      ];
      T.forEach((t, i) => hand(g, t, 22, 60 + i * 17.5, 12.5, { k: 'pen', seed: i + 3 }));
      hand(g, 'Aunt Tyyne', 104, 246, 15, { k: 'pen' });
    });
    S.add('note', 110, 110, (g, w, h) => {
      ground(g, w, h, '#f0dc84');
      hand(g, 'Back at six.', 12, 34, 15, { k: 'caps', max: 88 });
      hand(g, 'Soup is in', 12, 58, 14, { k: 'caps', max: 88 });
      hand(g, 'the red pot.', 12, 78, 14, { k: 'caps', max: 88 });
    });
    S.add('envelope', 180, 100, (g, w, h) => {
      ground(g, w, h, '#eadfc6');
      box(g, w - 38, 9, 28, 34, '#5a86a4');
      box(g, w - 34, 13, 20, 26, '#e8d8a8');
      g.strokeStyle = 'rgba(40,30,30,.45)';
      g.lineWidth = 1.5;
      for (let i = 0; i < 4; i++) {
        g.beginPath();
        g.moveTo(w - 92, 16 + i * 6);
        for (let j = 0; j < 9; j++) g.lineTo(w - 92 + j * 7, 16 + i * 6 + (j % 2) * 3);
        g.stroke();
      }
      hand(g, 'Occupant', 58, 58, 14, { k: 'pen' });
      hand(g, 'Shoreline Road', 58, 74, 12, { k: 'pen' });
      hand(g, 'Marrow, Michigan', 58, 89, 12, { k: 'pen' });
    });
    S.add('bill', 150, 200, (g, w, h) => {
      ground(g, w, h, '#e4ead8', { folds: 1 });
      box(g, 0, 0, w, 30, '#3f6a5a');
      print(g, 'Marrow Light & Power', 10, 20, 12, { f: F.cap, wt: 400, col: '#f2ead6', max: w - 20 });
      typed(g, ['METER   114-S', 'FROM    SEP 18', 'TO      OCT 17', '', 'USED    412 KWH', 'DUE     $31.08'], 12, 52, 9.5);
      box(g, 12, 140, w - 24, 1, '#5a6a5a');
      print(g, 'Thank you for paying', 12, 158, 10, { wt: 600 });
      print(g, 'before the 10th.', 12, 171, 10, { wt: 600 });
      hand(g, 'paid', 96, 190, 18, { k: 'marker', col: '#b8402c', up: 0.2 });
    });
    S.add('form', 200, 260, (g, w, h) => {
      ground(g, w, h, '#eee8da');
      print(g, 'REQUEST FOR A FORM', 16, 30, 14, { wt: 800, max: w - 32 });
      print(g, 'Form 1-A. In three copies. Press hard.', 16, 45, 8.5, { wt: 400 });
      const L = ['Name', 'Street', 'Name of form requested', 'Reason', 'Reason for the reason', 'Signature'];
      L.forEach((t, i) => {
        const y = 62 + i * 31;
        box(g, 16, y, w - 32, 26, 'rgba(60,50,40,.55)', 1);
        print(g, t, 20, y + 8, 6.5, { wt: 600 });
      });
      box(g, 16, 250, w - 32, 1, '#6a5a48');
    });
    S.add('list', 90, 180, (g, w, h) => {
      ground(g, w, h, '#f4eede', { lines: 15, seed: 2 });
      ['eggs', 'lard', 'rutabaga', 'coffee', 'COFFEE', '60 W, clear', 'something', 'green'].forEach((t, i) =>
        hand(g, t, 12, 27 + i * 18, 13, { k: 'pencil', max: 70 }),
      );
      stroke(
        g,
        [
          [10, 24],
          [48, 21],
        ],
        1.4,
        '#55524e',
      );
      stroke(
        g,
        [
          [10, 42],
          [44, 39],
        ],
        1.4,
        '#55524e',
      );
    });
    S.add('recipe', 170, 104, (g, w, h) => {
      ground(g, w, h, '#f2ead4', { lines: 12, seed: 6 });
      box(g, 0, 21, w, 1.5, '#c8402c');
      hand(g, 'Pasties. For ten.', 10, 17, 13, { k: 'pen' });
      ['3 c flour, 1 c lard, salt', '1 1/2 lb beef, potatoes, rutabaga', 'onion. More rutabaga than', 'you think.   400, one hour.'].forEach((t, i) =>
        hand(g, t, 10, 37 + i * 14.5, 10.5, { k: 'pen', max: w - 18 }),
      );
      ring(g, w - 24, h - 14, 20);
    });
    S.add('card', 130, 78, (g, w, h) => {
      ground(g, w, h, '#f0e8d4');
      print(g, 'Kivela Hardware', w / 2, 32, 15, { f: F.cap, wt: 400, align: 'center', max: w - 16 });
      print(g, 'If we do not have it, you do not need it', w / 2, 50, 7.5, { wt: 600, align: 'center', max: w - 16 });
      print(g, 'Main Street, Marrow', w / 2, 64, 7.5, { wt: 400, align: 'center' });
    });
    S.add('bulletin', 150, 200, (g, w, h) => {
      ground(g, w, h, '#e8e0ee');
      print(g, 'St. Brendan', w / 2, 32, 18, { f: F.cap, wt: 400, align: 'center', col: '#4a3a6a' });
      print(g, 'by the Lake', w / 2, 47, 11, { wt: 600, align: 'center', col: '#4a3a6a' });
      [
        'Sunday, October 19',
        '',
        'Hymns 212, 40, 7',
        'Coffee after, downstairs',
        '',
        'The furnace fund stands',
        'at $211. The furnace',
        'stands at 48 degrees.',
      ].forEach((t, i) => print(g, t, w / 2, 74 + i * 14, 9.5, { wt: 400, align: 'center', max: w - 16 }));
    });
    S.add('receipt', 64, 170, (g, w, h) => {
      ground(g, w, h, '#f4f0e6', { wear: 0.4 });
      typed(
        g,
        [
          'MARROW',
          'GROCERY',
          '--------',
          'COFFEE 249',
          'LARD    89',
          'EGGS    76',
          'BULB    79',
          'GUM     25',
          '--------',
          'TOTAL  518',
          '',
          'THANKS',
        ],
        5,
        16,
        8.4,
        { gap: 12.5 },
      );
    });
    S.add('postcard', 180, 118, (g, w, h) => {
      ground(g, w, h, '#f4eede');
      g.save();
      g.beginPath();
      g.rect(6, 6, w - 12, h - 12);
      g.clip();
      view(g, w, h, { what: 'light', seed: 4 });
      g.restore();
      print(g, 'Greetings from the Big Bridge', w / 2, h - 14, 13, { f: F.cap, wt: 400, col: '#fff6e0', align: 'center', max: w - 24 });
    });
    S.add('news', 230, 300, (g, w, h) => {
      ground(g, w, h, '#ded6c2', { folds: 1, wear: 1.4 });
      print(g, 'Marrow Current', w / 2, 30, 25, { f: F.cap, wt: 400, align: 'center', max: w - 24 });
      box(g, 12, 38, w - 24, 1.5, '#2a241c');
      print(g, 'Monday, October 20, 1986        25 cents', w / 2, 50, 8.5, { wt: 600, align: 'center', max: w - 24 });
      box(g, 12, 55, w - 24, 1, '#2a241c');
      print(g, 'Lantern Night: 214 Paper Boats', w / 2, 78, 17, { wt: 800, align: 'center', max: w - 24 });
      print(g, 'Wax still short, says committee', w / 2, 93, 10.5, { wt: 600, align: 'center', max: w - 24 });
      const r = rng(8);
      g.fillStyle = 'rgba(40,34,26,.55)';
      for (let c = 0; c < 3; c++)
        for (let i = 0; i < 44; i++) {
          if (c === 1 && i < 20) continue;
          g.fillRect(12 + c * 70, 104 + i * 4.3, (i % 9 === 8 ? r.r(20, 50) : 64) - r.r(0, 3), 1.7);
        }
      box(g, 82, 103, 64, 82, '#8a8272');
      g.save();
      g.beginPath();
      g.rect(83, 104, 62, 80);
      g.clip();
      g.translate(83, 104);
      view(g, 62, 80, { sky: ['#a8a294', '#c4beae', '#d8d2c2'], water: ['#b0a898', '#7a7466', '#58524a'], sun: [0.6, 0.4, '#eee8da'], what: 'boat' });
      g.restore();
    });
    S.add('map', 260, 180, (g, w, h) => {
      ground(g, w, h, '#ece2c4', { folds: 1 });
      box(g, 0, h * 0.62, w, h * 0.38, '#a8c4c8');
      stroke(
        g,
        [
          [0, h * 0.62],
          [w * 0.3, h * 0.58],
          [w * 0.6, h * 0.64],
          [w, h * 0.6],
        ],
        3,
        '#5a7a84',
        { smooth: true },
      );
      for (const [a, b, c, d, l] of [
        [0, 0.5, 1, 0.52, 4],
        [0.15, 0.3, 0.9, 0.32, 3],
        [0.62, 0, 0.58, 0.52, 3],
        [0.32, 0.3, 0.33, 0.5, 2],
        [0.46, 0.3, 0.47, 0.5, 2],
      ])
        stroke(
          g,
          [
            [a * w, b * h],
            [c * w, d * h],
          ],
          l,
          '#b87a4a',
        );
      print(g, 'MARROW', w * 0.4, h * 0.2, 17, { wt: 800, align: 'center', col: '#5a4a34' });
      print(g, 'pop. 2,913', w * 0.4, h * 0.27, 8, { wt: 600, align: 'center', col: '#5a4a34' });
      print(g, 'Lake Superior', w * 0.6, h * 0.84, 14, { f: F.cap, wt: 400, align: 'center', col: '#3f6a78' });
    });
    S.add('crayon1', 180, 130, (g, w, h) => {
      ground(g, w, h, '#f4f0e2');
      crayon(g, 0, 88, w, 42, '#4a8a4a', { a: 0.05, n: 12 });
      crayon(g, 34, 48, 56, 46, '#c8502f', { a: 1.2, clip: (q) => q.rect(34, 50, 54, 44) });
      stroke(
        g,
        [
          [26, 52],
          [60, 20],
          [98, 52],
        ],
        4.5,
        '#5a3a22',
        { seed: 4 },
      );
      box(g, 54, 70, 13, 24, '#3a2a1c');
      crayon(g, 122, 8, 36, 36, '#f0b83a', { clip: (q) => q.arc(140, 26, 16, 0, TAU) });
      for (let i = 0; i < 9; i++)
        stroke(
          g,
          [
            [140 + Math.sin(i * 0.7) * 20, 26 + Math.cos(i * 0.7) * 20],
            [140 + Math.sin(i * 0.7) * 29, 26 + Math.cos(i * 0.7) * 29],
          ],
          2.5,
          '#f0b83a',
          { seed: i },
        );
      for (const [x, c, s] of [
        [112, '#3f6a9a', 1],
        [130, '#c84a7a', 0.9],
        [146, '#4a8a4a', 0.6],
      ] as [number, string, number][]) {
        stroke(
          g,
          [
            [x, 104 - 26 * s],
            [x, 104],
          ],
          6 * s,
          c,
        );
        stroke(
          g,
          [
            [x, 104],
            [x - 5, 116],
          ],
          2.5,
          c,
        );
        stroke(
          g,
          [
            [x, 104],
            [x + 5, 116],
          ],
          2.5,
          c,
        );
        g.fillStyle = '#e8b890';
        g.beginPath();
        g.arc(x, 104 - 32 * s, 6 * s, 0, TAU);
        g.fill();
      }
    });
    S.add('crayon2', 150, 170, (g, w, h) => {
      ground(g, w, h, '#f0ead8');
      crayon(g, 34, 60, 84, 66, '#4a8a4a', { clip: (q) => q.ellipse(75, 96, 40, 30, 0, 0, TAU) });
      for (const s of [1, -1]) {
        crayon(g, 75 + s * 22 - 12, 50, 24, 24, '#4a8a4a', { clip: (q) => q.arc(75 + s * 22, 64, 12, 0, TAU) });
        g.fillStyle = '#1c1a16';
        g.beginPath();
        g.arc(75 + s * 22, 63, 5, 0, TAU);
        g.fill();
        stroke(
          g,
          [
            [75 + s * 32, 114],
            [75 + s * 56, 132],
            [75 + s * 40, 138],
          ],
          5,
          '#3a7a3a',
          { seed: s + 3 },
        );
      }
      stroke(
        g,
        [
          [52, 100],
          [75, 112],
          [98, 100],
        ],
        3,
        '#7a2f24',
        { smooth: true },
      );
      hand(g, 'THE FROG', w / 2, 26, 19, { k: 'child', align: 'center', max: w - 20 });
      hand(g, '(actual size)', w / 2, 160, 12, { k: 'child', align: 'center', max: w - 20 });
    });
    S.add('crayon3', 170, 130, (g, w, h) => {
      ground(g, w, h, '#2a3450', { wear: 0.4 });
      crayon(g, 0, 90, w, 40, '#3f6a8a', { a: 0.04, n: 10 });
      stroke(
        g,
        [
          [24, 92],
          [58, 106],
          [104, 106],
          [134, 90],
        ],
        7,
        '#c8a060',
        { smooth: true },
      );
      stroke(
        g,
        [
          [78, 104],
          [78, 34],
        ],
        4,
        '#c8a060',
      );
      crayon(g, 80, 36, 44, 58, '#f2ead6', { clip: (q) => (q.moveTo(82, 38), q.lineTo(122, 88), q.lineTo(82, 90)) });
      for (let i = 0; i < 14; i++) {
        g.fillStyle = '#f4e8a8';
        g.fillRect((i * 47) % w, (i * 23) % 70, 3, 3);
      }
    });
    S.add('seed', 100, 150, (g, w, h) => {
      ground(g, w, h, '#f0e6cc');
      print(g, 'RUTABAGA', w / 2, 24, 16, { f: F.cap, wt: 400, align: 'center', col: '#4a6a34', max: w - 12 });
      g.fillStyle = '#c8a45a';
      g.beginPath();
      g.arc(w / 2, 92, 28, 0, TAU);
      g.fill();
      g.fillStyle = '#7a4a6a';
      g.beginPath();
      g.arc(w / 2, 92, 28, PI, TAU);
      g.fill();
      for (let i = -2; i < 3; i++)
        stroke(
          g,
          [
            [w / 2 + i * 4, 66],
            [w / 2 + i * 14, 36],
          ],
          4,
          '#5a8a44',
          { seed: i + 5 },
        );
      print(g, 'It keeps.', w / 2, 140, 10, { wt: 600, align: 'center' });
    });
    S.add('coupon', 120, 60, (g, w, h) => {
      ground(g, w, h, '#f4eede');
      g.setLineDash([5, 4]);
      box(g, 3, 3, w - 6, h - 6, '#5a5248', 1.2);
      g.setLineDash([]);
      print(g, '10 cents off', w / 2, 28, 15, { wt: 800, align: 'center', col: '#b8402c', max: w - 14 });
      print(g, 'your second coffee at the Heron', w / 2, 44, 7.5, { wt: 600, align: 'center', max: w - 12 });
    });
  });
