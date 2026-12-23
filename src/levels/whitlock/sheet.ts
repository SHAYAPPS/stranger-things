// One picture for everything in a place that is printed, painted or written by hand: labels, letters, photographs, calendars.
// However many there are, they share one texture and one material, so they cost one draw call.
import * as THREE from 'three';
import type { Builder } from '../../gfx/builder';
import { mat } from '../../gfx/materials';
import { canvasTex } from '../../gfx/textures';
import { canvas, rng } from '../../core/util';
import { E } from '../../core/engine';
import { current } from '../../kit/current';
import type { Day } from '../../kit/current';
export type G = CanvasRenderingContext2D;
export type Painter = (g: G, w: number, h: number) => void;
const PAD = 5;
export class Sheet {
  m!: THREE.MeshStandardMaterial;
  tex!: THREE.CanvasTexture;
  private items: { n: string; w: number; h: number; f: Painter }[] = [];
  private at = new Map<string, [number, number, number, number]>();
  /** `H` is the most it may need; it ends up as tall as it has to be */
  constructor(
    readonly key: string,
    readonly W: number,
    public H: number,
  ) {}
  add(n: string, w: number, h: number, f: Painter) {
    this.items.push({ n, w, h, f });
    return this;
  }
  /** lay everything out, tallest first, each in the first row that has room for it, and paint it */
  done(rough = 0.85) {
    const rows: { x: number; y: number; h: number }[] = [];
    let end = 0;
    for (const i of this.items.sort((a, b) => b.h - a.h)) {
      let r = rows.find((q) => q.x + i.w + PAD <= this.W);
      if (!r) {
        r = { x: PAD, y: end + PAD, h: i.h };
        rows.push(r);
        end = r.y + i.h + PAD;
      }
      this.at.set(i.n, [r.x, r.y, i.w, i.h]);
      r.x += i.w + PAD * 2;
    }
    if (end > this.H) console.error(`The sheet "${this.key}" needs ${end} and may only have ${this.H}`);
    this.H = Math.ceil(end / 8) * 8;
    const k = E.q.dens < 0.5 ? 0.5 : 1,
      P = Math.ceil(PAD * k),
      [c, g] = canvas(this.W * k, this.H * k),
      /* each picture is painted on a small canvas first: a browser copies the whole sheet each time a sheet is drawn onto itself */
      [own, o] = canvas(8, 8);
    g.imageSmoothingEnabled = false;
    for (const i of this.items) {
      const [X, Y, W, H] = this.at.get(i.n)!.map((v) => Math.round(v * k));
      own.width = W;
      own.height = H;
      o.scale(W / i.w, H / i.h);
      i.f(o, i.w, i.h);
      g.drawImage(own, X, Y);
      /* let the edges run over, or thin lines of the neighbor show from far away */
      g.drawImage(own, 0, 0, W, 1, X, Y - P, W, P);
      g.drawImage(own, 0, H - 1, W, 1, X, Y + H, W, P);
      g.drawImage(own, 0, 0, 1, H, X - P, Y, P, H);
      g.drawImage(own, W - 1, 0, 1, H, X + W, Y, P, H);
      this.at.set(i.n, [X / k, Y / k, W / k, H / k]);
    }
    own.width = own.height = 0;
    this.items = [];
    this.tex = canvasTex(c);
    this.m = mat(null, { map: this.tex, rough, key: 'sheet ' + this.key });
    return this;
  }
  has(n: string) {
    return this.at.has(n);
  }
  uv(n: string): [number, number, number, number] {
    const a = this.at.get(n);
    if (!a) throw new Error(`The sheet "${this.key}" has no "${n}"`);
    return [a[0] / this.W, 1 - (a[1] + a[3]) / this.H, (a[0] + a[2]) / this.W, 1 - a[1] / this.H];
  }
  /** hang it up: facing +z, middle at x, y */
  pic(b: Builder, n: string, x: number, y: number, z: number, w: number, h: number, tint?: any) {
    b.use(this.m, tint);
    b.pic(x, y, z, w, h, ...this.uv(n));
    return this;
  }
  /** lay it down: its top points to -z */
  lie(b: Builder, n: string, x: number, y: number, z: number, w: number, d: number, yaw = 0, tint?: any) {
    const [u0, v0, u1, v1] = this.uv(n);
    b.use(this.m, tint);
    b.push().t(x, y, z).ry(yaw);
    b.quad([-w / 2, 0, d / 2], [w / 2, 0, d / 2], [w / 2, 0, -d / 2], [-w / 2, 0, -d / 2], [u0, v0, u1, v0, u1, v1, u0, v1]);
    b.pop();
    return this;
  }
  /** something flat with a little body: a card, a book, a box of cereal. Its picture is on the +z side; the edges take `col` */
  card(b: Builder, n: string, x: number, y: number, z: number, w: number, h: number, d: number, side: THREE.Material, col: any) {
    b.use(side, col);
    b.box(x, y, z, w, h, d);
    this.pic(b, n, x, y + h / 2, z + d / 2 + 0.0008, w, h);
    return this;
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
// ---------- paper and pens
/** the paper of the day, for a table. Drawn as if it were three times as large: then even its smallest print knows how to stay in its column */
export const frontPage =
  (d: Day): Painter =>
  (g, w, h) => {
    g.save();
    g.scale(1 / 3, 1 / 3);
    current(g, w * 3, h * 3, d);
    g.restore();
  };
/** a sheet of paper with a little life in it */
export function ground(g: G, w: number, h: number, col: string, seed = 1, wear = 1) {
  g.fillStyle = col;
  g.fillRect(0, 0, w, h);
  const r = rng(seed);
  for (let i = 0; i < (w * h * wear) / 420; i++) {
    g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.08)' : 'rgba(60,36,14,.05)';
    g.fillRect(r() * w, r() * h, r.r(1, 7), 1);
  }
  const q = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.hypot(w, h) * 0.55);
  q.addColorStop(0, 'rgba(90,60,20,0)');
  q.addColorStop(1, `rgba(90,60,20,${0.13 * wear})`);
  g.fillStyle = q;
  g.fillRect(0, 0, w, h);
}
type LetterO = {
  col?: string;
  align?: 'left' | 'center' | 'right';
  max?: number;
  seed?: number;
  wt?: number;
  font?: string;
  lean?: number;
  wide?: number;
};
/** letters written one by one by a careful hand: capitals of somebody who learned to letter plans */
export function letters(g: G, t: string, x: number, y: number, px: number, o: LetterO = {}) {
  const r = rng(o.seed ?? t.length * 31 + Math.round(px)),
    X = o.wide ?? 0.86,
    sp = px * 0.075;
  g.save();
  g.font = `${o.wt ?? 600} ${px}px ${o.font || 'Overpass'}`;
  g.textBaseline = 'alphabetic';
  g.textAlign = 'left';
  g.fillStyle = o.col || '#2a241e';
  const W = [...t].map((c) => g.measureText(c).width * X + sp),
    all = W.reduce((a, c) => a + c, 0) - sp,
    k = o.max && all > o.max ? o.max / all : 1;
  g.translate(x, y);
  g.scale(k, k);
  let q = o.align === 'center' ? -all / 2 : o.align === 'right' ? -all : 0;
  [...t].forEach((c, i) => {
    g.save();
    g.translate(q, r.r(-0.03, 0.03) * px);
    g.rotate(r.r(-0.022, 0.022));
    g.transform(X, 0, -(o.lean ?? 0.07), 1, 0, 0);
    g.fillText(c, 0, 0);
    g.restore();
    q += W[i];
  });
  g.restore();
  return all * k;
}
/** a quick hand: one line in one go, a little uphill */
export function scrawl(g: G, t: string, x: number, y: number, px: number, o: LetterO & { up?: number } = {}) {
  g.save();
  g.translate(x, y);
  g.rotate(-(o.up ?? 0.02));
  g.font = `${o.wt ?? 400} ${px}px ${o.font || '"Permanent Marker"'}`;
  g.textAlign = o.align || 'left';
  g.textBaseline = 'alphabetic';
  g.fillStyle = o.col || '#26303c';
  const w = g.measureText(t).width;
  if (o.max && w > o.max) g.scale(o.max / w, o.max / w);
  if (o.lean) g.transform(1, 0, -o.lean, 1, 0, 0);
  g.fillText(t, 0, 0);
  g.restore();
}
/** somebody's joined-up writing: slanted, thin, all the letters leaning on each other */
export const script = (g: G, t: string, x: number, y: number, px: number, o: LetterO & { up?: number } = {}) =>
  scrawl(g, t, x, y, px, { font: '"Courier Prime"', lean: 0.32, up: 0.012, col: '#2c3a5a', ...o });
/** a pen line that is not quite straight */
export function pen(g: G, pts: number[][], w = 2, col = '#3a2a20', seed = 1, wob = 0.7) {
  const r = rng(seed * 97 + pts.length);
  g.strokeStyle = col;
  g.lineWidth = w;
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  pts.forEach((p, i) => {
    if (!i) return g.moveTo(p[0], p[1]);
    const a = pts[i - 1],
      mx = (a[0] + p[0]) / 2 + r.r(-wob, wob),
      my = (a[1] + p[1]) / 2 + r.r(-wob, wob);
    g.quadraticCurveTo(mx, my, p[0], p[1]);
  });
  g.stroke();
}
export const penBox = (g: G, x: number, y: number, w: number, h: number, lw = 2, col = '#3a2a20', seed = 1) =>
  pen(
    g,
    [
      [x, y],
      [x + w, y],
      [x + w, y + h],
      [x, y + h],
      [x, y - 1],
    ],
    lw,
    col,
    seed,
  );
/** a strip of tape across a corner */
export function tape(g: G, x: number, y: number, w: number, h: number, a = 0, col = 'rgba(232,214,160,.72)') {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.fillStyle = col;
  g.fillRect(-w / 2, -h / 2, w, h);
  g.fillStyle = 'rgba(255,255,255,.18)';
  g.fillRect(-w / 2, -h / 2, w, h * 0.3);
  g.restore();
}
/** the ring a cup leaves */
export function ring(g: G, x: number, y: number, r: number, col = 'rgba(96,56,24,.34)') {
  g.strokeStyle = col;
  g.lineWidth = r * 0.11;
  g.beginPath();
  g.arc(x, y, r, 0.35, 6.05);
  g.stroke();
  g.lineWidth = r * 0.05;
  g.beginPath();
  g.arc(x + 1.5, y + 1, r * 0.93, 1, 5);
  g.stroke();
}
