// Shared by hockeycard, domino, pins, filmstrip and poster: one hand for mouse, finger, keys and stick; paper, ink, tape and fingers; small sounds.
import type * as THREE from 'three';
import { E } from '../../core/engine';
import { A } from '../../core/audio';
import type { Mini } from '../../story/mini';
import { canvas, clamp, damp, lerp, rng, PI, TAU } from '../../core/util';
export type G = CanvasRenderingContext2D;
export type P2 = [number, number];
export const FONT = {
  cap: 'Caprasimo,Georgia,serif',
  ov: 'Overpass,sans-serif',
  pen: "'Permanent Marker',cursive",
  type: "'Courier Prime',monospace",
};
export const INK = '#2a2217',
  BLUE = '#26396b',
  CREAM = '#f4ead0',
  RED = '#b23a24';

// ---- room and hands
/** a canvas that suits the window: wide, or tall on an upright phone. `px(n)` is a letter size that never gets smaller than 13 px on the glass */
export function room(wide: P2, tall: P2) {
  const up = innerHeight > innerWidth * 1.1,
    [W, H] = up ? tall : wide,
    k = Math.min(W, innerWidth * 0.94, (W / H) * innerHeight * 0.78) / W;
  return { W, H, up, k, px: (n: number) => Math.max(n, 13.3 / k) };
}
/** one hand for everything: where it is, whether it holds on. Keys and stick move it too, slowly at first, so that small steps are possible */
export class Hand {
  x: number;
  y: number;
  down = false;
  hit = false;
  up = false;
  /** moved by keys or stick, not by mouse or finger */
  keys = false;
  private v = 0;
  constructor(
    private m: Mini<any>,
    public speed = 640,
  ) {
    this.x = m.W / 2;
    this.y = m.H / 2;
  }
  step(dt: number) {
    const i = E.input,
      m = this.m,
      k = Math.hypot(i.mx, i.my);
    if (m.dx || m.dy) this.keys = false;
    if (k > 0.05) {
      this.keys = true;
      this.v = damp(this.v, this.speed * k, 4, dt);
      m.cx = clamp(m.cx + (i.mx / k) * this.v * dt, 0, m.W);
      m.cy = clamp(m.cy - (i.my / k) * this.v * dt, 0, m.H);
    } else this.v = this.speed * 0.2;
    const was = this.down;
    this.hit = m.click || i.hit.has('use');
    this.down = this.hit || m.held || i.down.has('use');
    this.up = was && !this.down;
    this.x = m.cx;
    this.y = m.cy;
  }
  to(x: number, y: number) {
    this.x = this.m.cx = x;
    this.y = this.m.cy = y;
  }
  /** for the test player: glide somewhere and say when it is there */
  glide(x: number, y: number, v: number, dt: number) {
    const dx = x - this.x,
      dy = y - this.y,
      d = Math.hypot(dx, dy),
      s = Math.min(d, v * dt);
    if (d > 0.01) this.to(this.x + (dx / d) * s, this.y + (dy / d) * s);
    return d < 2;
  }
}
/** help lines: [for keys and mouse], [for pad], [for a thumb] */
export const helpFor = (keys: [string, string][], pad: [string, string][], touch: [string, string][]) =>
  E.input.dev === 'touch' ? touch : E.input.dev === 'pad' ? pad : keys;
export const press = (a: Parameters<typeof E.input.hit.has>[0]) => E.input.hit.has(a);

// ---- drawing
/** an off-screen drawing, sharper than its size */
export function layer(w: number, h: number, f: (g: G, w: number, h: number) => void, k = Math.min(2, Math.max(1.5, devicePixelRatio || 1))) {
  const [c, g] = canvas(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)));
  g.scale(c.width / w, c.height / h);
  f(g, w, h);
  return c;
}
let mid: HTMLCanvasElement | undefined;
/** put the first a × b points of a small sheet down big: by way of a sheet twice as fine, which rounds off the squares */
export function spread(g: G, c: HTMLCanvasElement, a: number, b: number, x: number, y: number, w: number, h: number) {
  const m = (mid ??= canvas(8, 8)[0]);
  if (m.width < a * 2 || m.height < b * 2) {
    m.width = Math.max(m.width, a * 2);
    m.height = Math.max(m.height, b * 2);
  }
  const q = m.getContext('2d')!;
  q.clearRect(0, 0, m.width, m.height);
  q.drawImage(c, 0, 0, a, b, 0, 0, a * 2, b * 2);
  g.save();
  g.imageSmoothingQuality = 'high';
  g.drawImage(m, 0, 0, a * 2, b * 2, x, y, w, h);
  g.restore();
}
/** something out of focus: drawn `px` times smaller and put down big. (`filter` would do it too, but Safari has none, and thirty blurred strokes are a long blink on a phone) */
export function haze(g: G, w: number, h: number, px: number, f: (g: G, w: number, h: number) => void) {
  const c = layer(w, h, f, 1 / px);
  spread(g, c, c.width, c.height, 0, 0, w, h);
}
export const box = (g: G, x: number, y: number, w: number, h: number, r = 0) => {
  g.beginPath();
  if (r) g.roundRect(x, y, w, h, r);
  else g.rect(x, y, w, h);
};
/** add a smooth line through points to the path */
export function spline(g: G, p: P2[], closed = false, move = true) {
  const n = p.length,
    at = (i: number) => (closed ? p[(i + n) % n] : p[clamp(i, 0, n - 1)]);
  if (move) g.moveTo(p[0][0], p[0][1]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i - 1),
      b = at(i),
      c = at(i + 1),
      d = at(i + 2);
    g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
  }
  if (closed) g.closePath();
}
/** a closed soft shape */
export const blob = (g: G, p: P2[]) => {
  g.beginPath();
  spline(g, p, true);
};
export const line = (g: G, p: P2[], w = 3, c = INK, smoothly = true) => {
  g.beginPath();
  if (smoothly) spline(g, p);
  else p.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
  g.lineWidth = w;
  g.strokeStyle = c;
  g.lineCap = g.lineJoin = 'round';
  g.stroke();
};
/** a line drawn by a hand: never quite straight, a little thicker where it slows down */
export function pen(g: G, a: P2, b: P2, w = 2.4, c = INK, seed = 1, wob = 1) {
  const r = rng(seed * 7919 + Math.round(a[0] * 3 + b[1] * 5)),
    L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
    n = Math.max(2, Math.round(L / 38)),
    nx = -(b[1] - a[1]) / L,
    ny = (b[0] - a[0]) / L,
    p: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const k = i / n,
      o = i && i < n ? (r() - 0.5) * 2.4 * wob : 0;
    p.push([lerp(a[0], b[0], k) + nx * o, lerp(a[1], b[1], k) + ny * o]);
  }
  line(g, p, w, c);
}
export const dot = (g: G, x: number, y: number, r: number, c: string) => {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, Math.max(0, r), 0, TAU);
  g.fill();
};
export const oval = (g: G, x: number, y: number, rx: number, ry: number, c: string, rot = 0) => {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, TAU);
  g.fill();
};
/** break a text into lines no wider than w (the font must be set) */
export function lines(g: G, t: string, w: number) {
  const out: string[] = [];
  for (const p of t.split('\n')) {
    let l = '';
    for (const q of p.split(' ')) {
      const n = l ? l + ' ' + q : q;
      if (l && g.measureText(n).width > w) {
        out.push(l);
        l = q;
      } else l = n;
    }
    out.push(l);
  }
  return out;
}
/** write a paragraph; gives back where it ended */
export function para(g: G, t: string, x: number, y: number, w: number, lh: number, al: CanvasTextAlign = 'left') {
  g.textAlign = al;
  g.textBaseline = 'alphabetic';
  for (const l of lines(g, t, w)) {
    g.fillText(l, x, y);
    y += lh;
  }
  return y;
}
/** one line that shrinks until it fits */
export function word(g: G, t: string, x: number, y: number, w: number, px: number, font: string, wt = 400, al: CanvasTextAlign = 'center') {
  let s = px;
  g.font = `${wt} ${s}px ${font}`;
  const m = g.measureText(t).width;
  if (m > w) g.font = `${wt} ${(s = (s * w) / m)}px ${font}`;
  g.textAlign = al;
  g.textBaseline = 'middle';
  g.fillText(t, x, y);
  return s;
}
/** paper: a sheet with fibres and soft stains. Draw it once into a `layer` */
export function paper(g: G, x: number, y: number, w: number, h: number, seed = 1, c = '#efe2c4', k = 1) {
  const r = rng(seed);
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
  for (let i = 0; i < 5; i++) {
    const a = x + r() * w,
      b = y + r() * h,
      R = r.r(0.2, 0.6) * Math.max(w, h),
      q = g.createRadialGradient(a, b, 0, a, b, R),
      d = r() < 0.5;
    q.addColorStop(0, d ? `rgba(120,80,30,${0.09 * k})` : `rgba(255,252,238,${0.2 * k})`);
    q.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = q;
    g.fillRect(x, y, w, h);
  }
  const n = Math.min(900, (w * h) / 700) * k;
  for (let i = 0; i < n; i++) {
    g.strokeStyle = r() < 0.6 ? 'rgba(96,66,30,.11)' : 'rgba(255,255,248,.22)';
    g.lineWidth = r.r(0.4, 1.1);
    const a = x + r() * w,
      b = y + r() * h,
      t = r() * TAU,
      L = r.r(2, 11);
    g.beginPath();
    g.moveTo(a, b);
    g.quadraticCurveTo(a + Math.cos(t) * L, b + Math.sin(t) * L, a + Math.cos(t + 0.7) * L * 1.6, b + Math.sin(t + 0.7) * L * 1.6);
    g.stroke();
  }
  g.restore();
}
const dots = new Map<string, HTMLCanvasElement>();
/** the dots of cheap printing over whatever is there */
export function halftone(g: G, x: number, y: number, w: number, h: number, step = 5, a = 0.1, c = '20,10,30', rot = 0.35) {
  const key = c + step;
  let t = dots.get(key);
  if (!t) {
    const s = Math.max(4, Math.round(step * 4));
    const [cv, q] = canvas(s, s);
    q.fillStyle = `rgb(${c})`;
    q.beginPath();
    q.arc(s / 2, s / 2, s * 0.3, 0, TAU);
    q.fill();
    dots.set(key, (t = cv));
  }
  const p = g.createPattern(t, 'repeat')!;
  p.setTransform(new DOMMatrix().rotate((rot * 180) / PI).scale(step / t.width));
  g.save();
  g.globalAlpha *= a;
  g.fillStyle = p;
  g.fillRect(x, y, w, h);
  g.restore();
}
/** a strip of clear tape gone a little yellow, centred on x,y, its ends torn or bitten */
export function tape(
  g: G,
  x: number,
  y: number,
  len: number,
  w: number,
  rot: number,
  seed = 1,
  o: { cloth?: boolean; a?: number; peel?: number } = {},
) {
  const r = rng(seed * 131 + 7),
    n = 7;
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  const L = len / 2,
    H = w / 2,
    e = (s: number) => Array.from({ length: n + 1 }, (_, i): P2 => [s * (L - (i % 2 ? r.r(1, w * 0.13) : r.r(0, w * 0.04))), -H + (w * i) / n]);
  const a = e(-1),
    b = e(1).reverse();
  const path = () => {
    g.beginPath();
    [...a, ...b].forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
    g.closePath();
  };
  g.shadowColor = 'rgba(30,16,4,.35)';
  g.shadowBlur = 5;
  g.shadowOffsetY = 2;
  path();
  g.fillStyle = o.cloth ? '#ece4d2' : `rgba(236,214,150,${o.a ?? 0.62})`;
  g.fill();
  g.shadowColor = 'transparent';
  g.clip();
  if (o.cloth) {
    g.strokeStyle = 'rgba(90,70,40,.13)';
    g.lineWidth = 1;
    // prettier-ignore
    for (let i = -L; i < L; i += 4) line(g, [[i, -H], [i + 0.5, H]], 1, 'rgba(90,70,40,.12)', false);
    // prettier-ignore
    for (let i = -H; i < H; i += 4) line(g, [[-L, i], [L, i]], 1, 'rgba(90,70,40,.12)', false);
  } else {
    const q = g.createLinearGradient(0, -H, 0, H);
    q.addColorStop(0, 'rgba(255,255,255,.42)');
    q.addColorStop(0.18, 'rgba(255,255,255,.05)');
    q.addColorStop(0.8, 'rgba(120,80,20,.04)');
    q.addColorStop(1, 'rgba(120,80,20,.26)');
    g.fillStyle = q;
    g.fillRect(-L, -H, len, w);
    for (let i = 0; i < 4; i++) {
      const X = r.r(-L, L);
      line(
        g,
        [
          [X, -H],
          [X + r.r(-9, 9), H],
        ],
        r.r(0.6, 2),
        'rgba(255,255,255,.3)',
        false,
      );
    }
  }
  g.restore();
}

// ---- fingers. Everybody's hands are the same shape with another skin; a nail, a crease, a plaster make them somebody's
export interface Skin {
  c: string;
  sh: string;
  hi: string;
  ink: string;
  nail: string;
}
export const SKIN: Record<string, Skin> = {
  toby: { c: '#eab693', sh: '#c98665', hi: '#f7d2b4', ink: '#5a2f20', nail: '#f3cdb6' },
  june: { c: '#e4b08d', sh: '#c07f5e', hi: '#f3ccae', ink: '#55301f', nail: '#f0c8b2' },
  dez: { c: '#7d4c30', sh: '#56301d', hi: '#9c6644', ink: '#2a140b', nail: '#c59a80' },
  wren: { c: '#e4bfa9', sh: '#b98872', hi: '#f4d8c6', ink: '#4f3127', nail: '#eccfc2' },
  ada: { c: '#d8a382', sh: '#ab7252', hi: '#ecc3a5', ink: '#4c2b1c', nail: '#e6c0a8' },
};
/** a finger: a line of points from the root to the tip, a radius for each. `nail` = which way it looks (-1..1 across the finger; undefined = none) */
export function finger(g: G, p: P2[], r: number[], s: Skin, o: { nail?: number; crease?: number[]; dirt?: number; side?: number; w?: number } = {}) {
  const N = 9 * (p.length - 1),
    q: { x: number; y: number; r: number; a: number }[] = [];
  const at = (i: number) => p[clamp(i, 0, p.length - 1)];
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * (p.length - 1),
      j = Math.min(p.length - 2, Math.floor(t)),
      k = t - j,
      a = at(j - 1),
      b = at(j),
      c = at(j + 1),
      d = at(j + 2),
      f = (m: 0 | 1) =>
        0.5 * (2 * b[m] + (c[m] - a[m]) * k + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * k * k + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * k * k * k);
    q.push({ x: f(0), y: f(1), r: lerp(r[j], r[j + 1], k * k * (3 - 2 * k)), a: 0 });
  }
  q.forEach((v, i) => {
    const a = q[Math.max(0, i - 1)],
      b = q[Math.min(N, i + 1)];
    v.a = Math.atan2(b.y - a.y, b.x - a.x);
  });
  const e = q[N],
    side = (v: (typeof q)[0], s: number, k = 1): P2 => [v.x - Math.sin(v.a) * v.r * s * k, v.y + Math.cos(v.a) * v.r * s * k];
  const path = (close: boolean) => {
    g.beginPath();
    q.forEach((v, i) => (i ? g.lineTo(...side(v, -1)) : g.moveTo(...side(v, -1))));
    g.arc(e.x, e.y, e.r, e.a - PI / 2, e.a + PI / 2);
    for (let i = N; i >= 0; i--) g.lineTo(...side(q[i], 1));
    if (close) g.closePath();
  };
  g.save();
  g.lineJoin = g.lineCap = 'round';
  path(true);
  g.fillStyle = s.c;
  g.fill();
  g.save();
  g.clip();
  const z = o.side ?? 1;
  g.globalAlpha = 0.55;
  line(
    g,
    q.map((v) => side(v, z, 0.86)),
    e.r * 0.72,
    s.sh,
    false,
  );
  g.globalAlpha = 0.5;
  line(
    g,
    q.slice(2).map((v) => side(v, -z, 0.45)),
    e.r * 0.42,
    s.hi,
    false,
  );
  g.globalAlpha = 1;
  if (o.nail !== undefined) {
    const u = o.nail,
      c = Math.cos(e.a),
      n = Math.sin(e.a),
      ox = e.x + c * e.r * 0.28 - n * e.r * u * 0.62,
      oy = e.y + n * e.r * 0.28 + c * e.r * u * 0.62;
    g.save();
    g.translate(ox, oy);
    g.rotate(e.a);
    g.beginPath();
    g.ellipse(0, 0, e.r * 0.56, e.r * 0.56 * (1 - Math.abs(u) * 0.55), 0, 0, TAU);
    g.fillStyle = s.nail;
    g.fill();
    g.lineWidth = Math.max(1, e.r * 0.07);
    g.strokeStyle = s.sh;
    g.stroke();
    /* what is under it */
    g.beginPath();
    g.ellipse(0, 0, e.r * 0.56, e.r * 0.56 * (1 - Math.abs(u) * 0.55), 0, -1.0, 1.0);
    g.lineWidth = Math.max(1, e.r * (o.dirt ? 0.15 : 0.08));
    g.strokeStyle = o.dirt ? `rgba(58,42,24,${o.dirt})` : 'rgba(255,248,238,.8)';
    g.stroke();
    g.restore();
  }
  for (const k of o.crease || []) {
    const v = q[Math.round(clamp(k) * N)];
    for (const d of [-0.12, 0.12]) {
      const a = side(v, -0.62),
        b = side(v, 0.62),
        m: P2 = [v.x + Math.cos(v.a) * v.r * (0.16 + d), v.y + Math.sin(v.a) * v.r * (0.16 + d)];
      g.globalAlpha = 0.42;
      // prettier-ignore
      line(g, [[lerp(a[0], v.x, 0.35), lerp(a[1], v.y, 0.35)], m, [lerp(b[0], v.x, 0.35), lerp(b[1], v.y, 0.35)]], Math.max(1, v.r * 0.07), s.ink);
      g.globalAlpha = 1;
    }
  }
  g.restore();
  path(false);
  g.lineWidth = o.w ?? Math.max(2, e.r * 0.13);
  g.strokeStyle = s.ink;
  g.stroke();
  g.restore();
}
/** a palm, a wrist, a forearm: a soft closed shape with the ink left off where `open` says (from point a to point b) */
export function flesh(g: G, p: P2[], s: Skin, o: { open?: [number, number]; w?: number; shade?: P2[] } = {}) {
  g.save();
  blob(g, p);
  g.fillStyle = s.c;
  g.fill();
  if (o.shade) {
    g.save();
    g.clip();
    blob(g, o.shade);
    g.globalAlpha = 0.5;
    g.fillStyle = s.sh;
    g.fill();
    g.restore();
  }
  if (o.open) {
    const n = p.length,
      q: P2[] = [];
    for (let i = o.open[1]; i <= o.open[0] + n; i++) q.push(p[i % n]);
    line(g, q, o.w ?? 3, s.ink);
  } else {
    blob(g, p);
    g.lineWidth = o.w ?? 3;
    g.strokeStyle = s.ink;
    g.stroke();
  }
  g.restore();
}
/** a sticking plaster with its little holes */
export function plaster(g: G, x: number, y: number, len: number, w: number, rot: number, c = '#d9a876') {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  box(g, -len / 2, -w / 2, len, w, w * 0.42);
  g.fillStyle = c;
  g.fill();
  g.lineWidth = 1.6;
  g.strokeStyle = 'rgba(90,50,20,.5)';
  g.stroke();
  box(g, -w * 0.55, -w / 2, w * 1.1, w, 2);
  g.fillStyle = 'rgba(255,240,215,.4)';
  g.fill();
  for (let i = -1; i < 2; i++) for (const j of [-1, 1]) dot(g, i * w * 0.27, j * w * 0.2, w * 0.05, 'rgba(90,50,20,.55)');
  g.restore();
}

// ---- small sounds. Each touch has one; none of them are loud
type Snd = (d: any, t: number) => void;
/** play something made of `A.osc` and `A.nz`; with a place, it comes from there */
export const play = (v: number, f: Snd, o: { p?: THREE.Vector3; rev?: number; ref?: number } = {}) => {
  if (!A.c || A.c.state !== 'running' || E.ff > 1) return;
  f(A.node({ v, rev: o.rev ?? 0.06, p: o.p, ref: o.ref }), A.c.currentTime + 0.002);
};
const R = Math.random;
export const snd = {
  /** the corner of a card let go by a thumb */
  flick: (v = 1) =>
    play(v, (d, t) => {
      A.nz(d, t, 0.018, 0.5, { f: 2600 + R() * 500, q: 1.6 });
      A.osc(d, t, 420 + R() * 60, 0.05, 0.2, { w: 'triangle', to: 210 });
      A.nz(d, t + 0.022, 0.03, 0.2, { f: 5200, q: 0.8 });
    }),
  /** card over card */
  slide: (v = 1) => play(v, (d, t) => A.nz(d, t, 0.13, 0.22, { f: 2400, to: 4800, q: 0.7, a: 0.04 })),
  /** thick paper turned over */
  turn: (v = 1) =>
    play(v, (d, t) => {
      A.nz(d, t, 0.11, 0.2, { f: 1700, to: 3600, q: 0.6, a: 0.05 });
      A.nz(d, t + 0.12, 0.016, 0.4, { f: 2300, q: 1.6 });
      A.osc(d, t + 0.12, 300, 0.035, 0.14, { w: 'triangle', to: 170 });
    }),
  /** something flat that sticks and then lets go */
  snap: (v = 1) =>
    play(v, (d, t) => {
      A.nz(d, t, 0.02, 0.8, { f: 3100, q: 1.1 });
      A.osc(d, t, 700, 0.06, 0.3, { w: 'triangle', to: 240 });
      A.nz(d, t + 0.03, 0.07, 0.16, { f: 4600, q: 0.6 });
    }),
  /** old gum, or a roof tile */
  crunch: (v = 1) =>
    play(v, (d, t) => {
      for (let i = 0; i < 6; i++) {
        const u = t + i * 0.024 + R() * 0.012 + (i > 3 ? 0.13 : 0);
        A.nz(d, u, 0.022, 0.5 - i * 0.05, { f: 1500 + R() * 1900, q: 1.8 });
        A.osc(d, u, 180 + R() * 80, 0.03, 0.2, { w: 'triangle' });
      }
    }),
  rub: (v = 1, f = 1500) => play(v, (d, t) => A.nz(d, t, 0.09, 0.14, { f: f * (0.85 + R() * 0.3), q: 0.7, a: 0.03 })),
  /** a domino put down on boards */
  set: (v = 1, p?: THREE.Vector3) =>
    play(
      v,
      (d, t) => {
        A.osc(d, t, 310 + R() * 30, 0.07, 0.42, { w: 'triangle', to: 175 });
        A.osc(d, t, 122, 0.1, 0.3, { to: 80 });
        A.nz(d, t, 0.012, 0.5, { f: 1900, q: 1.2 });
      },
      { p },
    ),
  /** domino against domino */
  clack: (v = 1, p?: THREE.Vector3, k = 1) =>
    play(
      v,
      (d, t) => {
        const f = (1450 + R() * 420) * k;
        A.osc(d, t, f, 0.032, 0.26, { w: 'triangle', to: f * 0.72 });
        A.osc(d, t, f * 2.32, 0.014, 0.1);
        A.nz(d, t, 0.009, 0.5, { f: 3600 * k, q: 1.1 });
      },
      { p, rev: 0.1 },
    ),
  /** it rocks from one foot to the other */
  tick: (v = 1, p?: THREE.Vector3) =>
    play(
      v,
      (d, t) => {
        A.osc(d, t, 520 + R() * 120, 0.022, 0.3, { w: 'triangle', to: 330 });
        A.nz(d, t, 0.007, 0.4, { f: 2500, q: 1.4 });
      },
      { p },
    ),
  /** rubber on wood */
  pup: (v = 1) =>
    play(v, (d, t) => {
      A.osc(d, t, 190, 0.06, 0.4, { to: 95 });
      A.nz(d, t, 0.03, 0.16, { f: 700, q: 0.8 });
    }),
  /** a hand among dominoes in a wooden box */
  box: (v = 1) =>
    play(v, (d, t) => {
      for (let i = 0; i < 7; i++) {
        const u = t + i * 0.034 + R() * 0.03,
          f = 900 + R() * 1300;
        A.osc(d, u, f, 0.03, 0.12 + R() * 0.1, { w: 'triangle', to: f * 0.6 });
        A.nz(d, u, 0.012, 0.22, { f: 2200 + R() * 1500, q: 1.2 });
      }
      A.nz(d, t, 0.22, 0.07, { k: 'brown', f: 600, q: 0.5, a: 0.05 });
    }),
  /** a dog's tail on floorboards, in his sleep */
  thump: (v = 1, p?: THREE.Vector3) =>
    play(
      v,
      (d, t) => {
        A.osc(d, t, 105, 0.16, 0.75, { to: 46 });
        A.osc(d, t, 240, 0.05, 0.14, { w: 'triangle', to: 120 });
        A.nz(d, t, 0.06, 0.3, { k: 'brown', f: 420, q: 0.6 });
      },
      { p, rev: 0.12 },
    ),
};
