// Letters made of strokes, the way a hand makes them: for games in which somebody really writes. `write()` turns words into pen strokes,
// `ink()` draws them with a pencil, a pen, a brush or a grease pencil. Capitals are 10 high, small letters 6.3, the line is at 0, y goes up.
import { clamp, rng } from '../../core/util';
type G = CanvasRenderingContext2D;
/** x,y pairs; ^ after a point makes it a corner, everything else is a curve; | lifts the pen */
const GLYPHS: Record<string, string> = {
  A: '0,0^ 3.2,10^ 6.4,0^|1.2,3.5^ 5.2,3.6^',
  B: '0,10^ 0,0^|0,10^ 3.2,9.9 5,8.6 4.7,6.4 3,5.4 0.1,5.3^|2.6,5.4^ 5,4.6 5.8,2.6 4.6,0.6 2.4,0 0,0^',
  C: '6,8.3 4.9,9.7 3.2,10 1.2,8.8 0.1,6.2 0.2,3.4 1.3,1 3.3,0 5.1,0.4 6.2,1.8',
  D: '0,10^ 0,0^|0,10^ 2.8,9.8 5.4,8 6.2,5 5.3,1.9 2.7,0.1 0,0^',
  E: '5.3,10^ 0.1,10^ 0,0^ 5.5,0^|0.1,5.2^ 4.3,5.3^',
  F: '5.4,10^ 0.1,10^ 0,0^|0.1,5.1^ 4.2,5.2^',
  G: '6,8.4 4.8,9.7 3.2,10 1.2,8.9 0.1,6.2 0.2,3.4 1.3,1 3.3,0 5.4,0.7 6.2,2.4 6.2,4.4^ 3.7,4.4^',
  H: '0,10^ 0,0^|6,10^ 6,0^|0,5.1^ 6,5.3^',
  I: '0.6,10^ 0.6,0^',
  J: '4.2,10^ 4.2,3 3.4,0.6 1.8,0 0.4,1 0,2.6',
  K: '0,10^ 0,0^|5.5,10^ 0.1,4.2^|1.9,6^ 5.9,0^',
  L: '0,10^ 0,0^ 5.2,0^',
  M: '0,0^ 0.6,10^ 3.9,3.2^ 7.1,10^ 7.8,0^',
  N: '0,0^ 0,10^ 6,0^ 6,10^',
  O: '3.3,10 1.1,8.8 0,5.2 1,1.3 3.2,0 5.5,1.2 6.5,4.9 5.5,8.6 3.3,10',
  P: '0,10^ 0,0^|0,10^ 3.2,9.9 5.5,8.7 5.5,6.2 3.4,4.8 0.1,4.6^',
  Q: '3.3,10 1.1,8.8 0,5.2 1,1.3 3.2,0 5.5,1.2 6.5,4.9 5.5,8.6 3.3,10|3.9,2.5^ 6.9,-0.9^',
  R: '0,10^ 0,0^|0,10^ 3.2,9.9 5.4,8.8 5.3,6.4 3.3,5.1 0.1,5^|2.7,5.1^ 6,0^',
  S: '5.5,8.6 4.4,9.8 2.7,10 0.9,9 0.6,7.3 1.9,5.8 4.1,4.8 5.6,3.2 5.3,1.2 3.6,0.1 1.6,0.1 0,1.6',
  T: '0,10^ 6.4,10^|3.2,10^ 3.2,0^',
  U: '0,10^ 0,3.2 1,0.7 3,0 5,0.7 6,3.2 6,10^',
  V: '0,10^ 3.2,0^ 6.3,10^',
  W: '0,10^ 2.2,0^ 4.5,7.4^ 6.9,0^ 9,10^',
  X: '0,10^ 5.8,0^|5.8,10^ 0,0^',
  Y: '0,10^ 3,5^ 6,10^|3,5^ 3,0^',
  Z: '0.2,10^ 5.8,10^ 0,0^ 6,0^',
  a: '4.6,4.7 3.3,6.3 1.5,6.1 0.2,4.2 0.3,1.6 1.6,0 3.4,0.6 4.6,2.8|4.7,6.3^ 4.7,1.2 5.5,0.1',
  b: '0,10.4^ 0,0^|0.1,3.6 1.4,6 3.3,6.2 4.7,4.4 4.6,1.7 3.2,0 1.3,0.3 0.1,1.9',
  c: '4.5,5 3.3,6.3 1.6,6.1 0.3,4.5 0.2,2 1.4,0.2 3.1,0.1 4.6,1.4',
  d: '4.6,4.7 3.2,6.3 1.4,6.1 0.2,4.2 0.3,1.6 1.6,0 3.4,0.6 4.6,2.8|4.7,10.4^ 4.7,0^',
  e: '0.3,3.3^ 4.7,3.5^ 4.3,5.4 2.8,6.4 1.1,5.6 0.2,3.6 0.5,1.3 2,0 3.8,0.2 4.8,1.4',
  f: '3.7,9.4 2.6,10.4 1.5,9.6 1.2,7.6 1.2,0^|0,6.1^ 3.1,6.2^',
  g: '4.6,4.7 3.2,6.3 1.4,6.1 0.2,4.2 0.3,1.8 1.6,0.2 3.4,0.8 4.6,2.9|4.7,6.2^ 4.7,-1.2 3.7,-3.1 1.8,-3.3 0.5,-2.2',
  h: '0,10.4^ 0,0^|0.1,3.9 1.4,6 3,6.2 4.2,4.8 4.3,0^',
  i: '0.4,6.2^ 0.4,0^|0.4,8.5^ 0.5,8.3^',
  j: '1.8,6.2^ 1.8,-1.6 1,-3.1 -0.2,-2.9|1.8,8.5^ 1.9,8.3^',
  k: '0,10.4^ 0,0^|3.9,6.2^ 0.1,2.4^|1.5,3.8^ 4.3,0^',
  l: '0.4,10.4^ 0.4,1.1 1.2,0',
  m: '0,6.2^ 0,0^|0.1,4 1.3,6.1 2.7,6 3.4,4.7 3.4,0^|3.5,4 4.8,6.1 6.2,6 6.9,4.7 6.9,0^',
  n: '0,6.2^ 0,0^|0.1,3.9 1.4,6 3,6.2 4.2,4.8 4.3,0^',
  o: '2.6,6.4 0.8,5.4 0.1,3.1 0.8,0.9 2.5,0 4.3,1 4.9,3.3 4.3,5.4 2.6,6.4',
  p: '0,6.2^ 0,-3.4^|0.1,3.9 1.4,6.1 3.3,6.2 4.7,4.4 4.6,1.7 3.2,0 1.3,0.4 0.1,2',
  q: '4.6,4.7 3.2,6.3 1.4,6.1 0.2,4.2 0.3,1.6 1.6,0 3.4,0.6 4.6,2.8|4.7,6.2^ 4.7,-3.4^',
  r: '0,6.2^ 0,0^|0.1,3.6 1.1,5.6 2.4,6.3 3.4,5.8',
  s: '3.9,5.2 2.8,6.3 1.2,6.1 0.4,4.9 1.2,3.7 2.9,2.9 4.1,1.8 3.6,0.4 1.9,0 0.1,1',
  t: '1.4,9^ 1.4,1.6 2.3,0.1 3.6,0.6|0,6.2^ 3.3,6.3^',
  u: '0,6.2^ 0.1,1.7 1.2,0 2.9,0.3 4.2,2.2|4.3,6.2^ 4.3,0^',
  v: '0,6.2^ 2.2,0^ 4.4,6.2^',
  w: '0,6.2^ 1.7,0^ 3.4,4.7^ 5.1,0^ 6.8,6.2^',
  x: '0,6.2^ 4.2,0^|4.2,6.2^ 0,0^',
  y: '0,6.2^ 2.3,0.3^|4.5,6.2^ 2.2,0 0.9,-2.8 -0.2,-3.3',
  z: '0.1,6.2^ 4.1,6.2^ 0,0^ 4.3,0^',
  0: '2.9,9.5 0.9,8.1 0,4.7 0.9,1.3 2.9,0 4.9,1.3 5.7,4.7 4.9,8.1 2.9,9.5',
  1: '0,7.6^ 1.8,9.5^ 1.8,0^',
  2: '0.2,7.3 1.1,9.1 3,9.5 4.8,8.3 4.7,6.2 2.9,3.6 0,0^ 5.2,0^',
  3: '0.3,8.6 2.4,9.6 4.5,8.6 4.4,6.4 2.2,5.1^ 4.6,4.4 5.2,2.2 3.6,0.2 1.5,0 0,1.4',
  4: '3.9,0^ 3.9,9.5^ 0,2.9^ 5.7,2.9^',
  5: '4.8,9.5^ 0.8,9.5^ 0.5,5.3^ 2.4,5.9 4.7,4.9 5.2,2.6 3.8,0.4 1.7,0 0,1.2',
  6: '4.4,9.2 2.3,8.2 0.6,5.6 0.1,2.7 1.3,0.4 3.3,0 4.9,1.4 5,3.6 3.5,5.2 1.6,4.9 0.2,3.1',
  7: '0,9.5^ 5.3,9.5^ 1.8,0^',
  8: '2.7,5.1 0.8,6.3 0.6,8.2 2.6,9.6 4.7,8.3 4.4,6.3 2.7,5.1 0.7,3.8 0.1,1.8 1.5,0.1 3.8,0.1 5.3,1.8 4.7,3.8 2.7,5.1',
  9: '4.8,6.6 3.6,4.6 1.6,4.3 0.2,5.9 0.5,8.1 2.3,9.6 4.2,8.7 4.9,6.5 4.5,3.4 3.1,0^',
  '.': '0.3,0.3^ 0.5,0.1^',
  ',': '0.7,0.6 0.8,-0.4 0,-1.7',
  "'": '0.5,10^ 0.2,7.9^',
  '"': '0.3,10^ 0.2,8^|1.8,10^ 1.7,8^',
  '-': '0,4^ 2.8,4.1^',
  '&': '6,0^ 1.6,6.8 1.3,8.8 2.7,10 4,8.8 3.4,7 1.1,4.6 0.1,2.5 1,0.5 2.9,0 4.9,1.4 6,4',
  '?': '0,8.2 1.1,9.7 3,9.9 4.3,8.4 3.7,6.3 2.2,4.6 2.1,2.9^|2.1,0.4^ 2.3,0.2^',
  '!': '0.5,10^ 0.5,2.8^|0.5,0.4^ 0.7,0.2^',
  ':': '0.4,5.3^ 0.5,5.1^|0.4,0.5^ 0.5,0.3^',
  '/': '0,-0.6^ 3.8,10.4^',
  '(': '2,10.8 0.4,8 0,4.6 0.5,1.2 2,-1.4',
  ')': '0,10.8 1.6,8 2,4.6 1.5,1.2 0,-1.4',
  '#': '1.6,9.4^ 0.9,0^|4.2,9.4^ 3.5,0^|0,6.4^ 5.2,6.4^|-0.2,3^ 5,3^',
  '+': '0,4^ 5,4^|2.5,6.5^ 2.5,1.5^',
};
/** one stroke of the pen: x, y, x, y... */
export type Stroke = number[];
type Glyph = { s: Stroke[]; x0: number; x1: number };
const done = new Map<string, Glyph>();
/** even steps along a stroke given as corner and curve points */
function smoothen(src: string): Stroke {
  const p = src
      .trim()
      .split(/\s+/)
      .map((q) => {
        const c = q.endsWith('^'),
          [x, y] = (c ? q.slice(0, -1) : q).split(',').map(Number);
        return { x, y, c };
      }),
    n = p.length,
    out: number[] = [p[0].x, p[0].y];
  const slope = (i: number) => {
    const a = p[i - 1],
      b = p[i + 1];
    /* closed loops keep turning where they meet */
    if (!a || !b) {
      if (n > 4 && Math.hypot(p[0].x - p[n - 1].x, p[0].y - p[n - 1].y) < 0.01) return [(p[1].x - p[n - 2].x) / 2, (p[1].y - p[n - 2].y) / 2];
      return null;
    }
    return p[i].c ? null : [(b.x - a.x) / 2, (b.y - a.y) / 2];
  };
  for (let i = 0; i < n - 1; i++) {
    const a = p[i],
      b = p[i + 1],
      dx = b.x - a.x,
      dy = b.y - a.y;
    let m0 = slope(i),
      m1 = slope(i + 1);
    const straight = !m0 && !m1;
    m0 ??= m1 ? [1.5 * dx - 0.5 * m1[0], 1.5 * dy - 0.5 * m1[1]] : [dx, dy];
    m1 ??= [1.5 * dx - 0.5 * m0[0], 1.5 * dy - 0.5 * m0[1]];
    const k = Math.max(1, Math.round(Math.hypot(dx, dy) / (straight ? 0.9 : 0.45)));
    for (let j = 1; j <= k; j++) {
      const t = j / k,
        t2 = t * t,
        t3 = t2 * t,
        h0 = 2 * t3 - 3 * t2 + 1,
        h1 = t3 - 2 * t2 + t,
        h2 = -2 * t3 + 3 * t2,
        h3 = t3 - t2;
      out.push(h0 * a.x + h1 * m0[0] + h2 * b.x + h3 * m1[0], h0 * a.y + h1 * m0[1] + h2 * b.y + h3 * m1[1]);
    }
  }
  return out;
}
function glyph(c: string): Glyph | null {
  let g = done.get(c);
  if (g) return g;
  const src = GLYPHS[c] ?? GLYPHS[c.toUpperCase()];
  if (!src) return null;
  const s = src.split('|').map(smoothen);
  let x0 = 1e9,
    x1 = -1e9;
  for (const q of s)
    for (let i = 0; i < q.length; i += 2) {
      x0 = Math.min(x0, q[i]);
      x1 = Math.max(x1, q[i]);
    }
  g = { s, x0, x1 };
  done.set(c, g);
  return g;
}
/** a drawing in the same notation as the letters, `size` high, standing on y = 0 and going down like a canvas */
export const shape = (src: string, size = 40): Stroke[] => src.split('|').map((q) => smoothen(q).map((n, i) => (n * size * (i % 2 ? -1 : 1)) / 10));
export interface Written {
  /** in the order in which a hand would make them */
  strokes: Stroke[];
  /** how long each stroke is */
  lens: number[];
  w: number;
  h: number;
  /** the whole way of the pen on the paper */
  len: number;
}
/**
 * Words as pen strokes. `size` is the height of a capital; the result starts at x = 0, stands on y = 0 and goes DOWN with y, as canvases do.
 * `wild` 0 is a school-book hand, 1 is somebody in a hurry. The same seed writes the same hand
 */
export function write(text: string, o: { size?: number; slant?: number; wild?: number; seed?: number; gap?: number } = {}): Written {
  const k = (o.size ?? 40) / 10,
    sl = o.slant ?? 0.06,
    wild = o.wild ?? 0.35,
    r = rng((o.seed ?? 1) * 7919 + text.length * 31),
    strokes: Stroke[] = [],
    lens: number[] = [];
  let x = 0,
    len = 0;
  [...text].forEach((c) => {
    if (c === ' ') {
      x += 4.2;
      return;
    }
    const g = glyph(c);
    if (!g) return;
    const s = 1 + (r() - 0.5) * 0.16 * wild,
      up = (r() - 0.5) * 0.9 * wild,
      rot = (r() - 0.5) * 0.09 * wild,
      ph = r() * 9;
    for (const q of g.s) {
      const t: number[] = [],
        was = len;
      for (let i = 0; i < q.length; i += 2) {
        const gx = (q[i] - g.x0) * s,
          gy = q[i + 1] * s,
          wx = Math.sin(gy * 0.9 + ph) * 0.16 * wild,
          wy = Math.sin(gx * 0.8 + ph * 2) * 0.16 * wild,
          px = (x + gx + gy * (sl + rot) + wx) * k,
          py = -(gy + up + wy) * k;
        if (i) len += Math.hypot(px - t[t.length - 2], py - t[t.length - 1]);
        t.push(px, py);
      }
      strokes.push(t);
      lens.push(len - was);
    }
    x += (g.x1 - g.x0) * s + (o.gap ?? 2) * (1 + (r() - 0.5) * 0.3 * wild);
  });
  return { strokes, lens, w: Math.max(0, x - (o.gap ?? 2)) * k, h: 10 * k, len };
}
/** x, y and direction at `d` along a stroke, for a hand that follows it */
export function along(s: Stroke, d: number) {
  let l = 0;
  for (let i = 2; i < s.length; i += 2) {
    const dx = s[i] - s[i - 2],
      dy = s[i + 1] - s[i - 1],
      q = Math.hypot(dx, dy) || 1e-6;
    if (l + q >= d || i === s.length - 2) {
      const t = clamp((d - l) / q);
      return { x: s[i - 2] + dx * t, y: s[i - 1] + dy * t, a: Math.atan2(dy, dx) };
    }
    l += q;
  }
  return { x: s[0], y: s[1], a: 0 };
}
export const length = (s: Stroke) => {
  let l = 0;
  for (let i = 2; i < s.length; i += 2) l += Math.hypot(s[i] - s[i - 2], s[i + 1] - s[i - 1]);
  return l;
};
export type Tool = 'pencil' | 'pen' | 'grease' | 'brush';
/**
 * Draw strokes at x, y. `w` is how thick the tool is, `upto` how much of the way (in the same units) has been written so far.
 * Pencil and grease pencil are grainy, a pen swells a little, a brush is thick in the middle of a stroke and thin where it lifts
 */
export function ink(
  g: G,
  l: Stroke[],
  x: number,
  y: number,
  o: { w?: number; col?: string; tool?: Tool; upto?: number; seed?: number; alpha?: number } = {},
) {
  const w = o.w ?? 3,
    tool = o.tool ?? 'pen',
    r = rng((o.seed ?? 5) * 131 + 7);
  let left = o.upto ?? 1e9;
  g.save();
  g.translate(x, y);
  g.strokeStyle = g.fillStyle = o.col ?? '#1d1a16';
  g.lineCap = g.lineJoin = 'round';
  const A = o.alpha ?? 1;
  for (const s of l) {
    if (left <= 0) break;
    const L = length(s);
    let d = 0;
    if (tool === 'pencil' || tool === 'grease') {
      /* one soft body and a few loose lines beside it: wax and graphite skip over the paper */
      g.globalAlpha = A * (tool === 'grease' ? 0.92 : 0.5);
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(s[0], s[1]);
      for (let i = 2; i < s.length && d < left; i += 2) {
        d += Math.hypot(s[i] - s[i - 2], s[i + 1] - s[i - 1]);
        const p = d > left ? along(s, left) : { x: s[i], y: s[i + 1] };
        g.lineTo(p.x, p.y);
      }
      g.stroke();
      const n = tool === 'grease' ? 5 : 3;
      for (let j = 0; j < n; j++) {
        const ox = (r() - 0.5) * w * (tool === 'grease' ? 1.05 : 0.8),
          oy = (r() - 0.5) * w * (tool === 'grease' ? 1.05 : 0.8);
        g.globalAlpha = A * r.r(0.25, 0.6);
        g.lineWidth = w * r.r(0.12, 0.3);
        g.setLineDash([w * r.r(0.6, 2.4), w * r.r(0.1, 0.7)]);
        g.beginPath();
        d = 0;
        g.moveTo(s[0] + ox, s[1] + oy);
        for (let i = 2; i < s.length && d < left; i += 2) {
          d += Math.hypot(s[i] - s[i - 2], s[i + 1] - s[i - 1]);
          if (d < left) g.lineTo(s[i] + ox, s[i + 1] + oy);
        }
        g.stroke();
      }
      g.setLineDash([]);
    } else {
      g.globalAlpha = A;
      for (let i = 2; i < s.length && d < left; i += 2) {
        const q = Math.hypot(s[i] - s[i - 2], s[i + 1] - s[i - 1]),
          k = d / (L || 1),
          p = d + q > left ? along(s, left) : { x: s[i], y: s[i + 1] };
        g.lineWidth =
          tool === 'brush'
            ? w * (0.55 + 0.6 * Math.sin(Math.PI * clamp(0.12 + k * 0.8)) * (0.85 + 0.15 * Math.sin(d * 0.3)))
            : w * (0.8 + 0.28 * Math.sin(k * 5 + 1));
        g.beginPath();
        g.moveTo(s[i - 2], s[i - 1]);
        g.lineTo(p.x, p.y);
        g.stroke();
        d += q;
      }
    }
    left -= L;
  }
  g.restore();
}
