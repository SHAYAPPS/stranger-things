// The loft as numbers: how big it is, where the domino line runs, where things stand. Everything else here is built from this.
// x: right of the round window is negative (you look at it from inside), z: the window end is positive, y: metres above the garage floor.
export type LoftV = 'mon' | 'tue' | 'sat' | 'week' | 'night';
/** top of the loft floor */
export const F = 3.1;
/** half the inside width and half the inside length, both floors */
export const X = 4.8,
  Z = 4.4;
/** underside of the roof boards above the loft floor: in the middle, and at the low side walls */
export const RIDGE = 3.55,
  KNEE = 0.75,
  SLOPE = (RIDGE - KNEE) / X;
export const roofAt = (x: number) => RIDGE - SLOPE * Math.abs(x);
/** the way up, in the loft floor */
export const HOLE = { x0: 0.15, x1: 1.05, z0: -3.25, z1: -1.95 };
/** the rafters stand at these z */
export const RAFTERS = Array.from({ length: 10 }, (_, i) => -4.4 + i * 0.9667);
/** the round window: x, height above the loft floor, radius */
export const ROUND = { x: 0, y: 1.6, r: 0.5 };
/** the hatch over the yard, in the back wall */
export const HATCH = { x: 0.6, y0: 0.45, y1: 1.6, w: 1.0 };

/** what a stretch of the domino line stands on */
export type On = 'floor' | 'books' | 'sofa' | 'corner' | 'skis' | 'drum' | 'stick' | 'cases' | 'shelf';
export interface Leg {
  on: On;
  /** where it goes: x, height above the loft floor, z */
  p: [number, number, number][];
  /** climbs or drops in this many level treads, instead of a slope */
  steps?: number;
}
const arc = (cx: number, cz: number, r: number, a0: number, a1: number, y: number, n = 10) =>
  Array.from({ length: n + 1 }, (_, i): [number, number, number] => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [cx + Math.sin(a) * r, y, cz + Math.cos(a) * r];
  });
const P = Math.PI;
/** height of the line on the sofa and the skis */
export const HIGH = 0.99;
/** height of the shelf where the bell hangs */
export const SHELF = 0.45;
/** the lamp the line goes round */
export const LAMP = { x: 2.0, z: 1.25, r: 0.55 };
/** The line, from the piece June pushes to the piece in Toby's pocket. The hands-on game draws the same one */
export const LINE: Leg[] = [
  { on: 'floor', p: [[-1.2, 0, 3.75], [-2.83, 0, 3.75], ...arc(-2.83, 3.35, 0.4, 0, -P / 2, 0)] },
  {
    on: 'books',
    p: [
      [-3.23, 0, 3.35],
      [-3.23, HIGH, 1.15],
    ],
    steps: 22,
  },
  {
    on: 'sofa',
    p: [
      [-3.23, HIGH, 1.15],
      [-3.23, HIGH, -0.95],
    ],
  },
  { on: 'corner', p: arc(-2.88, -0.95, 0.35, -P / 2, -P, HIGH) },
  {
    on: 'skis',
    p: [
      [-2.88, HIGH, -1.3],
      [-1.25, HIGH, -1.3],
    ],
  },
  { on: 'drum', p: arc(-1.25, -0.9, 0.4, P, P / 2, HIGH) },
  {
    on: 'stick',
    p: [
      [-0.85, HIGH, -0.9],
      [-0.85, 0.09, 0.3],
    ],
    steps: 12,
  },
  {
    on: 'floor',
    p: [
      ...arc(-0.45, 0.3, 0.4, -P / 2, 0, 0),
      [LAMP.x, 0, 0.7],
      ...arc(LAMP.x, LAMP.z, LAMP.r, P, 0, 0, 18).slice(1),
      ...arc(2.0, 2.1, 0.3, P, 1.5 * P, 0).slice(1),
      [1.7, 0, 2.95],
    ],
  },
  {
    on: 'cases',
    p: [
      [1.7, 0, 2.95],
      [1.7, SHELF, 3.85],
    ],
    steps: 9,
  },
  { on: 'shelf', p: [...arc(1.4, 3.85, 0.3, P / 2, 0, SHELF), [0.92, SHELF, 4.15]] },
];
/** one domino: how tall, wide and thick (cut from lath, so they are big ones), and how far apart they stand */
export const PIECE = { h: 0.085, w: 0.042, d: 0.013, gap: 0.05 };
export interface Stand {
  x: number;
  y: number;
  z: number;
  /** the way it falls */
  yaw: number;
  on: On;
  /** how much higher the next one stands */
  up: number;
}
/** where every piece of a line stands. Heights are above the loft floor */
export function lay(line: Leg[] = LINE, gap = PIECE.gap): Stand[] {
  const out: Stand[] = [];
  let rest = 0;
  for (const l of line) {
    const L = l.p.slice(1).map((b, i) => Math.hypot(b[0] - l.p[i][0], b[2] - l.p[i][2])),
      T = L.reduce((a, b) => a + b, 0);
    const at = (s: number) => {
      let i = 0;
      while (i < L.length - 1 && s > L[i]) s -= L[i++];
      const a = l.p[i],
        b = l.p[i + 1],
        k = Math.min(1, s / (L[i] || 1));
      return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, z: a[2] + (b[2] - a[2]) * k, yaw: Math.atan2(b[0] - a[0], b[2] - a[2]) };
    };
    if (l.steps) {
      /* the same number on every tread, so that none of them hangs over an edge */
      const tread = T / l.steps,
        n = Math.max(1, Math.round(tread / gap)),
        y0 = l.p[0][1],
        y1 = l.p[l.p.length - 1][1];
      for (let k = 0; k < l.steps; k++)
        for (let i = 0; i < n; i++) out.push({ ...at((k + (i + 0.5) / n) * tread), y: y0 + ((y1 - y0) * (k + 1)) / l.steps, on: l.on, up: 0 });
      rest = gap / 2;
      continue;
    }
    let s = rest;
    for (; s < T - 1e-6; s += gap) out.push({ ...at(s), on: l.on, up: 0 });
    rest = s - T;
  }
  out.forEach((q, i) => (q.up = out[i + 1] ? out[i + 1].y - q.y : 0));
  return out;
}
