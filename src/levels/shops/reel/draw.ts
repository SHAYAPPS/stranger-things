// The brush box for the film covers: everything is painted on a card of 160 x 240 units, whatever its size in pixels.
import { F } from '../../../kit/signs';
import { rng, TAU } from '../../../core/util';
export type G = CanvasRenderingContext2D;
export const CAP = F.cap,
  OV = F.ov,
  MK = F.mk,
  CP = F.cp;
/** a gradient from top to bottom, or between two points */
export const fade = (g: G, c: string[], x0 = 0, y0 = 0, x1 = 0, y1 = 240) => {
  const q = g.createLinearGradient(x0, y0, x1, y1);
  c.forEach((k, i) => q.addColorStop(i / (c.length - 1), k));
  return q;
};
/** light round a point, fading to nothing */
export const shine = (g: G, x: number, y: number, r: number, c: string, a = 1) => {
  const q = g.createRadialGradient(x, y, 0, x, y, r);
  q.addColorStop(0, c);
  q.addColorStop(1, c.length === 7 ? c + '00' : 'rgba(0,0,0,0)');
  g.save();
  g.globalAlpha *= a;
  g.fillStyle = q;
  g.fillRect(x - r, y - r, r * 2, r * 2);
  g.restore();
};
export const wash = (g: G, c: string | CanvasGradient, x = 0, y = 0, w = 160, h = 240) => {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
};
export const box = (g: G, c: string | CanvasGradient, x: number, y: number, w: number, h: number, r = 0) => {
  g.fillStyle = c;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
};
export const disc = (g: G, c: string | CanvasGradient, x: number, y: number, r: number, q = r) => {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, r, q, 0, 0, TAU);
  g.fill();
};
export const ring = (g: G, c: string, w: number, x: number, y: number, r: number, q = r) => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.beginPath();
  g.ellipse(x, y, r, q, 0, 0, TAU);
  g.stroke();
};
/** a filled shape, as in SVG */
export const cut = (g: G, c: string | CanvasGradient, d: string) => {
  g.fillStyle = c;
  g.fill(new Path2D(d));
};
/** a line, as in SVG */
export const ink = (g: G, c: string, w: number, d: string) => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.stroke(new Path2D(d));
};
/** draw something elsewhere, larger, smaller, turned or the other way round */
export const at = (g: G, x: number, y: number, s: number, f: () => void, rot = 0, flip = false) => {
  g.save();
  g.translate(x, y);
  if (rot) g.rotate(rot);
  g.scale(flip ? -s : s, s);
  f();
  g.restore();
};
export const stars = (g: G, n: number, y1: number, seed = 5, c = '#fff8e0', y0 = 0) => {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    g.globalAlpha = r.r(0.3, 1);
    disc(g, c, r() * 160, y0 + r() * (y1 - y0), r() < 0.1 ? 1.1 : r.r(0.25, 0.7));
  }
  g.globalAlpha = 1;
};
export const rain = (g: G, n: number, c: string, slant = 8, seed = 4, len = 16) => {
  const r = rng(seed);
  g.strokeStyle = c;
  g.lineWidth = 0.7;
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const x = r() * 180 - 10,
      y = r() * 240,
      l = len * r.r(0.6, 1.3);
    g.moveTo(x, y);
    g.lineTo(x - (slant * l) / 16, y + l);
  }
  g.stroke();
};
export const snow = (g: G, n: number, seed = 9, c = '#ffffff', a = 0.9) => {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    g.globalAlpha = r.r(0.3, 1) * a;
    disc(g, c, r() * 160, r() * 240, r.r(0.5, 1.7));
  }
  g.globalAlpha = 1;
};
/** a ridge of hills, dunes, trees or waves, filled to the bottom */
export const ridge = (g: G, c: string | CanvasGradient, y: number, a: number, seed = 3, jag = false, to = 240) => {
  const r = rng(seed);
  g.fillStyle = c;
  g.beginPath();
  g.moveTo(-4, to);
  g.lineTo(-4, y);
  const p = r() * 9;
  for (let x = -4; x <= 164; x += jag ? 3 : 2) g.lineTo(x, y - a * (jag ? r() : 0.5 + 0.5 * Math.sin(x * 0.05 + p) * Math.cos(x * 0.021 + p * 2)));
  g.lineTo(164, to);
  g.closePath();
  g.fill();
};
/** rays from a point */
export const rays = (g: G, c: string, x: number, y: number, n = 16, R = 300) => {
  g.fillStyle = c;
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU,
      b = a + TAU / n / 2;
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R);
    g.lineTo(x + Math.cos(b) * R, y + Math.sin(b) * R);
  }
  g.fill();
};
export interface TitleO {
  x?: number;
  y: number;
  /** each line is made as wide as this, but never larger than `px` */
  w?: number;
  px?: number;
  f?: string;
  c?: string;
  /** a second colour behind, a little lower */
  sh?: string;
  /** an edge round the letters */
  rim?: string;
  wt?: number;
  al?: CanvasTextAlign;
  rot?: number;
  lh?: number;
}
/** the title, one line under the other. Returns where it ends */
export const title = (g: G, lines: string[], o: TitleO) => {
  const { x = 80, w = 142, px = 26, f = CAP, c = '#fff6e0', wt = 400, al = 'center', lh = 0.98 } = o;
  let y = 0;
  g.save();
  g.translate(x, o.y);
  if (o.rot) g.rotate(o.rot);
  for (const t of lines) {
    g.font = `${wt} ${px}px ${f}`;
    const s = Math.min(px, (px * w) / Math.max(1, g.measureText(t).width));
    y += s * lh;
    g.font = `${wt} ${s}px ${f}`;
    g.textAlign = al;
    g.textBaseline = 'alphabetic';
    if (o.rim) {
      g.strokeStyle = o.rim;
      g.lineWidth = s * 0.16;
      g.lineJoin = 'round';
      g.strokeText(t, 0, y);
    }
    if (o.sh) {
      g.fillStyle = o.sh;
      g.fillText(t, s * 0.05, y + s * 0.07);
    }
    g.fillStyle = c;
    g.fillText(t, 0, y);
  }
  g.restore();
  return o.y + y;
};
/** the line under it (`fit` in signs.ts counts in steps of two, which is too coarse on a small card) */
export const small = (g: G, t: string, x: number, y: number, w: number, px: number, c: string, f = OV, wt = 700, al: CanvasTextAlign = 'center') => {
  g.fillStyle = c;
  g.font = `${wt} ${px}px ${f}`;
  const s = Math.min(px, (px * w) / Math.max(1, g.measureText(t).width));
  g.font = `${wt} ${s}px ${f}`;
  g.textAlign = al;
  g.textBaseline = 'middle';
  g.fillText(t, x, y);
};
// ---- people, about 100 units tall, standing on 0,0
export const man = (g: G, x: number, y: number, h: number, c: string, o: { hat?: string | null; lean?: number; arm?: number; coat?: boolean } = {}) =>
  at(
    g,
    x,
    y,
    h / 100,
    () => {
      cut(g, c, 'M-8,0 L-7,-40 L-1,-40 L-1.5,0Z M8,0 L7,-40 L1,-40 L1.5,0Z M-12,0 Q-11,-4 -4,-4 L-1,0Z M12,0 Q11,-4 4,-4 L1,0Z');
      cut(
        g,
        c,
        o.coat === false
          ? 'M-8,-80 Q-13,-78 -13,-68 L-10,-36 L10,-36 L13,-68 Q13,-78 8,-80Z'
          : 'M-8,-80 Q-14,-78 -14,-68 L-13,-24 L13,-24 L14,-68 Q14,-78 8,-80Z',
      );
      cut(g, c, 'M-12,-77 Q-18,-74 -18,-60 L-17,-38 L-12.5,-38 L-11,-66Z');
      const a = o.arm ?? 0;
      at(g, 12, -75, 1, () => cut(g, c, 'M-3,-1 Q5,0 5.5,12 L5,38 L0.5,38 L-2,12Z'), -a);
      cut(g, c, 'M-3.4,-86 L3.4,-86 L4,-78 L-4,-78Z');
      disc(g, c, 0, -89, 6.1, 7.6);
      if (o.hat !== null) {
        const k = o.hat ?? c;
        disc(g, k, 0, -93, 11.5, 2.3);
        cut(g, k, 'M-7,-93 L-6.2,-101 Q-3,-103.5 0,-102 Q3,-103.5 6.2,-101 L7,-93Z');
      }
    },
    o.lean ?? 0,
  );
export const woman = (
  g: G,
  x: number,
  y: number,
  h: number,
  c: string,
  o: { hair?: string; legs?: string; skin?: string; lean?: number; arm?: number; flip?: boolean } = {},
) =>
  at(
    g,
    x,
    y,
    h / 96,
    () => {
      const sk = o.skin ?? c;
      cut(g, o.legs ?? sk, 'M-5,0 L-5.5,-30 L-1,-30 L-2,0Z M5,0 L5.5,-30 L1,-30 L2,0Z M-9,0 Q-7,-3 -2,-3 L-2,0Z M9,0 Q7,-3 2,-3 L2,0Z');
      at(g, -7, -73, 1, () => cut(g, sk, 'M-2,0 L2.4,0 L0.6,30 L-3,30Z'), 0.12);
      at(g, 7, -73, 1, () => cut(g, sk, 'M-2.4,0 L2,0 L3,30 L-0.6,30Z'), -(o.arm ?? 0.12));
      cut(g, c, 'M-7,-76 Q-9,-75 -8,-68 L-5.4,-55 Q-13,-40 -16,-24 Q0,-20 16,-24 Q13,-40 5.4,-55 L8,-68 Q9,-75 7,-76 Q0,-72 -7,-76Z');
      cut(g, sk, 'M-2.6,-82 L2.6,-82 L3.2,-74 L-3.2,-74Z');
      disc(g, sk, 0, -86, 5.6, 7);
      cut(g, o.hair ?? c, 'M-7.6,-78 Q-10,-94 0,-95 Q10,-94 7.6,-78 Q5,-80 5.4,-87 Q0,-92 -5.4,-87 Q-5,-80 -7.6,-78Z');
    },
    o.lean ?? 0,
    o.flip,
  );
/** a rider on a horse, looking left, about 100 wide */
export const horse = (g: G, x: number, y: number, s: number, c: string, rider = true, hat = 0) =>
  at(g, x, y, s, () => {
    cut(
      g,
      c,
      'M-46,-58 L-52,-50 L-49,-46 L-40,-50 L-33,-42 Q-32,-32 -27,-29 L-31,-14 L-30,0 L-26,0 L-25,-13 L-19,-27 L16,-27 L22,-16 L19,0 L23,0 L28,-14 L25,-25 L33,-13 L34,0 L38,0 L38,-14 L31,-31 Q35,-38 32,-45 L40,-36 L43,-20 L45,-37 Q41,-50 30,-50 Q10,-52 -14,-49 Q-24,-51 -34,-62 L-38,-66 L-40,-62Z',
    );
    if (rider) {
      cut(g, c, 'M-8,-48 L-10,-28 L-13,-22 L-7,-21 L-3,-30 L4,-46Z M-7,-50 Q-10,-70 -4,-76 L5,-76 Q10,-70 7,-50Z M-6,-72 L-22,-58 L-20,-55 L-4,-64Z');
      disc(g, c, 0, -82, 5, 6);
      if (hat) {
        cut(g, c, 'M-6,-85 L-5.4,-100 L5.4,-100 L6,-85Z');
        disc(g, c, 0, -85, 10, 1.8);
      } else {
        disc(g, c, 0, -86, 12, 2);
        cut(g, c, 'M-6,-86 L-5,-94 Q0,-91 5,-94 L6,-86Z');
      }
    }
  });
/** a house front: gable, door, windows */
export const house = (g: G, x: number, y: number, s: number, wall: string, roof: string, win: string) =>
  at(g, x, y, s, () => {
    box(g, wall, -22, -30, 44, 30);
    cut(g, roof, 'M-27,-29 L0,-52 L27,-29Z');
    box(g, win, -15, -22, 9, 10);
    box(g, win, 6, -22, 9, 10);
    box(g, roof, -4, -16, 8, 16);
  });
/** the box itself: shine, worn edges, where it was printed */
export const wrap = (g: G, seed: number, y: number, m: number, [bg, fg]: [string, string]) => {
  g.fillStyle = bg;
  g.fillRect(0, 230, 160, 10);
  small(g, String(y), 6, 235.6, 40, 6.6, fg, OV, 800, 'left');
  small(g, `${m} minutes`, 154, 235.6, 60, 6.6, fg, OV, 800, 'right');
  g.fillStyle = fade(g, ['rgba(255,255,255,.16)', 'rgba(255,255,255,0)', 'rgba(255,255,255,0)', 'rgba(255,255,255,.07)'], 0, 0, 160, 200);
  g.fillRect(0, 0, 160, 240);
  const r = rng(seed * 13 + 5);
  g.fillStyle = 'rgba(250,244,230,.34)';
  for (let i = 0; i < 14; i++) {
    const e = r.i(0, 3),
      p = r(),
      l = r.r(1, 7),
      k = r.r(0.2, 0.6);
    if (e === 0) g.fillRect(p * 160, 0, l, k);
    if (e === 1) g.fillRect(p * 160, 240 - k, l, k);
    if (e === 2) g.fillRect(0, p * 240, k, l);
    if (e === 3) g.fillRect(160 - k, p * 240, k, l);
  }
};
