// The shop windows on Main Street, seen from the pavement: what stands in them, who is behind the glass, and the one small thing that happens there.
// Each is painted in a space of 1000 by 700 that is laid over the pane so that it fills it; the floor of the window is at y = 640.
import { A } from '../../core/audio';
import { canvas, clamp, damp, lerp, rng, smooth, PI, TAU } from '../../core/util';
import type { Sleeve } from './h1-hands';
import { blob, box, dot, FONT, line, oval, play, type G, type P2, type Skin } from './h1-kit';
/** what a window knows about the poster in front of it */
export interface Mood {
  t: number;
  dt: number;
  /** strips that hold */
  k: number;
  /** seconds since its small thing began; -1 = not yet */
  on: number;
  /** the paper is on the glass: its middle, its width and height in the space of the window. null while it is in the air */
  paper: { x: number; y: number; w: number; h: number } | null;
  /** the pointer, in the same space */
  hand: P2;
  /** the space that is really to be seen: on an upright phone only the middle of the window */
  x0: number;
  x1: number;
  /** a private drawer for each window */
  v: Record<string, number>;
}
export interface Shop {
  sign: string;
  line: string;
  /** the letters on the glass */
  ink: string;
  /** whose finger shows the place */
  skin: Skin;
  sleeve: Sleeve;
  /** where they want it: fractions of the pane. null: there is nobody who could say so */
  where: P2 | null;
  paint(g: G): void;
  live?(g: G, m: Mood): void;
  /** after how many strips the small thing begins (2), and how long it takes. 'end': when the last strip is on */
  when?: number | 'end';
  /** sounds that belong to it, once a frame */
  hear?(m: Mood): void;
  /** the pane trembles: how far, in pixels */
  shake?(m: Mood): number;
}
const INK = '#17120f';
const FERN: Skin = { c: '#dba98c', sh: '#b57f63', hi: '#eec4a8', ink: '#4c2b20', nail: '#c65a52' },
  OLD: Skin = { c: '#e0b79d', sh: '#b98a70', hi: '#f0d2bd', ink: '#52352a', nail: '#eccdb8' },
  TAN: Skin = { c: '#c88f6a', sh: '#9b6646', hi: '#deac88', ink: '#45281a', nail: '#dcb394' };
// ---- a few strokes that all of them use
const R = (g: G, x: number, y: number, w: number, h: number, c: string, r = 0, ink = 2.6) => {
  box(g, x, y, w, h, r);
  g.fillStyle = c;
  g.fill();
  if (ink) {
    g.lineWidth = ink;
    g.strokeStyle = INK;
    g.stroke();
  }
};
const S = (g: G, p: P2[], c: string, ink = 2.6) => {
  blob(g, p);
  g.fillStyle = c;
  g.fill();
  if (ink) {
    g.lineWidth = ink;
    g.strokeStyle = INK;
    g.stroke();
  }
};
/** straight edges */
const Q = (g: G, p: P2[], c: string, ink = 2.6) => {
  g.beginPath();
  p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fillStyle = c;
  g.fill();
  if (ink) {
    g.lineWidth = ink;
    g.lineJoin = 'round';
    g.strokeStyle = INK;
    g.stroke();
  }
};
const light = (g: G, x: number, y: number, r: number, c: string, a: number) => {
  const q = g.createRadialGradient(x, y, 0, x, y, r);
  q.addColorStop(0, `rgba(${c},${a})`);
  q.addColorStop(0.4, `rgba(${c},${a * 0.36})`);
  q.addColorStop(1, `rgba(${c},0)`);
  g.fillStyle = q;
  g.fillRect(x - r, y - r, r * 2, r * 2);
};
/** the shop behind it all: a wall that gets darker, boards to stand on, lamps */
function shop(g: G, wall: string, dado: string, lamps: [number, number, string][]) {
  g.fillStyle = wall;
  g.fillRect(-300, -100, 1600, 900);
  g.fillStyle = dado;
  g.fillRect(-300, 420, 1600, 400);
  const q = g.createLinearGradient(0, 0, 0, 640);
  q.addColorStop(0, 'rgba(8,8,12,.72)');
  q.addColorStop(0.5, 'rgba(8,8,12,.2)');
  q.addColorStop(1, 'rgba(8,8,12,.42)');
  g.fillStyle = q;
  g.fillRect(-300, -100, 1600, 900);
  for (const [x, y, c] of lamps) {
    line(g, [[x, -100], [x, y]], 3, '#14110f', false); // prettier-ignore
    Q(g, [[x - 14, y], [x + 14, y], [x + 46, y + 40], [x - 46, y + 40]], c); // prettier-ignore
    oval(g, x, y + 42, 26, 8, '#ffe9b8');
    light(g, x, y + 60, 300, '255,196,110', 0.5);
  }
}
/** the floor of the window, where the goods stand */
function boards(g: G, c: string, back = 598) {
  Q(g, [[-300, back], [1300, back], [1300, 800], [-300, 800]], c, 0); // prettier-ignore
  // prettier-ignore
  line(g, [[-300, back], [1300, back]], 3, INK, false);
  for (let i = -4; i < 26; i++) line(g, [[500 + (i - 10) * 62, back], [500 + (i - 10) * 86, 800]], 1.6, 'rgba(10,8,6,.4)', false); // prettier-ignore
  const q = g.createLinearGradient(0, back, 0, back + 70);
  q.addColorStop(0, 'rgba(0,0,0,.5)');
  q.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = q;
  g.fillRect(-300, back, 1600, 70);
}
const under = (g: G, x: number, y: number, w: number) => oval(g, x, y, w, w * 0.14, 'rgba(0,0,0,.4)');
/** a face that has come too close to the other side of the glass */
function face(
  g: G,
  x: number,
  y: number,
  k: number,
  o: { skin: Skin; hair: (g: G) => void; over?: (g: G) => void; wear?: (g: G) => void; mouth: number; look: P2; blink?: number },
) {
  const s = o.skin;
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  o.hair(g);
  Q(g, [[-31, 60], [-36, 136], [36, 136], [31, 60]], s.sh, 3.4); // prettier-ignore
  o.wear?.(g);
  S(g, [[-58, -50], [-66, 0], [-56, 48], [-26, 84], [0, 92], [26, 84], [56, 48], [66, 0], [58, -50], [0, -78]], s.c, 3.6); // prettier-ignore
  for (const q of [-1, 1]) {
    oval(g, q * 25, -4, 13, 9 * (1 - (o.blink ?? 0)) + 0.6, '#fbf4e6');
    if ((o.blink ?? 0) < 0.6) dot(g, q * 25 + o.look[0] * 6, -4 + o.look[1] * 4, 5.4, '#3a2a1c');
    line(g, [[q * 25 - 15, -8], [q * 25, -14], [q * 25 + 15, -8]], 3.4, INK); // prettier-ignore
    line(g, [[q * 14, -28], [q * 26, -34], [q * 42, -27]], 4.6, s.ink); // prettier-ignore
  }
  line(g, [[-2, 6], [-9, 26], [2, 31], [11, 27]], 3, s.ink); // prettier-ignore
  const m = o.mouth;
  if (m > 0.08) {
    oval(g, 0, 54, 17 - m * 5, 2 + 9 * m, '#4c1f1a');
    g.lineWidth = 3;
    g.strokeStyle = '#9c463c';
    g.stroke();
  } else line(g, [[-19, 53], [-6, 56], [8, 55], [19, 51]], 4.4, '#9c463c'); // prettier-ignore
  o.over?.(g);
  g.restore();
}
/** round, square, tall, a bird house: `p` = where its pendulum is */
function clock(g: G, x: number, y: number, r: number, kind: number, h: number, c: string) {
  const T = TAU;
  if (kind === 1) S(g, [[x - r * 1.1, y + r * 1.7], [x - r * 1.25, y], [x - r * 0.8, y - r * 1.2], [x, y - r * 1.75], [x + r * 0.8, y - r * 1.2], [x + r * 1.25, y], [x + r * 1.1, y + r * 1.7]], c); // prettier-ignore
  if (kind === 2) R(g, x - r * 1.3, y - r * 1.35, r * 2.6, r * 4.4, c, 6);
  if (kind === 3) {
    Q(g, [[x - r * 1.5, y - r * 0.7], [x, y - r * 2], [x + r * 1.5, y - r * 0.7], [x + r * 1.2, y - r * 0.6], [x + r * 1.2, y + r * 1.3], [x - r * 1.2, y + r * 1.3], [x - r * 1.2, y - r * 0.6]], c); // prettier-ignore
    R(g, x - r * 0.3, y - r * 1.36, r * 0.6, r * 0.42, '#2a1d14', 2, 2);
  }
  if (kind === 0) dot(g, x, y, r * 1.16, c);
  dot(g, x, y, r, '#efe4c6');
  g.lineWidth = Math.max(2, r * 0.08);
  g.strokeStyle = INK;
  g.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * T;
    line(g, [[x + Math.sin(a) * r * 0.76, y - Math.cos(a) * r * 0.76], [x + Math.sin(a) * r * 0.9, y - Math.cos(a) * r * 0.9]], i % 3 ? 1.4 : 3, INK, false); // prettier-ignore
  }
  const hh = (h / 12) * T,
    mm = (h % 1) * T;
  line(g, [[x, y], [x + Math.sin(hh) * r * 0.5, y - Math.cos(hh) * r * 0.5]], Math.max(3, r * 0.1), INK, false); // prettier-ignore
  line(g, [[x, y], [x + Math.sin(mm) * r * 0.74, y - Math.cos(mm) * r * 0.74]], Math.max(2, r * 0.06), INK, false); // prettier-ignore
  dot(g, x, y, r * 0.08, INK);
}
const CLOCKS: [number, number, number, number, number, string][] = [
  [96, 150, 40, 0, 3.72, '#7a4a28'],
  [214, 210, 30, 3, 3.74, '#5c3a24'],
  [330, 120, 34, 1, 3.73, '#6b3f22'],
  [150, 330, 46, 2, 3.73, '#4f2f1c'],
  [470, 96, 28, 0, 3.75, '#a8822f'],
  [590, 150, 36, 3, 3.72, '#6b4426'],
  [716, 116, 44, 1, 3.73, '#58351f'],
  [846, 170, 32, 0, 3.74, '#2f5a58'],
  [930, 110, 26, 0, 8.18, '#8c3526'],
  [806, 330, 42, 2, 3.73, '#6b3f22'],
  [280, 350, 30, 0, 3.71, '#8a6a3a'],
  [676, 310, 28, 3, 3.73, '#4a2d1a'],
  [930, 340, 32, 1, 3.74, '#7a4a28'],
];
let fog: [HTMLCanvasElement, G] | null = null;
/** breath on cold glass, 1600 by 700 from -300, 150. A sleeve goes round in it `wipe` (0 to 1) of the way; `gone` = how far it has closed again */
function mist(x: number, y: number, wipe: number, gone: number, on: number) {
  const [c, g] = (fog ??= canvas(480, 210)),
    k = 0.3;
  g.globalCompositeOperation = 'source-over';
  g.clearRect(0, 0, 480, 210);
  const q = g.createLinearGradient(0, 18, 0, 153);
  q.addColorStop(0, 'rgba(226,234,230,0)');
  q.addColorStop(0.4, 'rgba(226,234,230,.34)');
  q.addColorStop(1, 'rgba(226,234,230,.56)');
  g.fillStyle = q;
  g.fillRect(0, 0, 480, 210);
  if (wipe <= 0 || gone >= 1) return c;
  g.globalCompositeOperation = 'destination-out';
  /* twice round, from the middle outwards: her elbow, her cuff, a few drops that she has pushed along */
  const n = Math.ceil(26 * wipe);
  for (let i = 0; i < n; i++) {
    const a = i * 0.49 + 0.6,
      R = 22 + i * 2.5,
      X = (x + 300 + Math.cos(a) * R * 0.94) * k,
      Y = (y - 150 + Math.sin(a) * R * 1.12) * k,
      z = (58 + 6 * Math.sin(i * 2.3)) * k,
      d = g.createRadialGradient(X, Y, z * 0.3, X, Y, z),
      o = 0.62 * (1 - gone);
    d.addColorStop(0, `rgba(0,0,0,${o})`);
    d.addColorStop(0.72, `rgba(0,0,0,${o * 0.7})`);
    d.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = d;
    g.fillRect(X - z, Y - z, z * 2, z * 2);
  }
  if (wipe >= 1) {
    const r = rng(6);
    g.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const X = (x + 300 + r.r(-90, 90)) * k,
        L = r.r(24, 90) * k * clamp((on - 0.9) * 0.45 - i * 0.12);
      g.strokeStyle = `rgba(0,0,0,${0.5 * (1 - gone)})`;
      g.lineWidth = 1.3;
      g.beginPath();
      g.moveTo(X, (y - 150 + 96) * k);
      g.lineTo(X + 0.6, (y - 150 + 96) * k + L);
      g.stroke();
    }
  }
  return c;
}
/** a small street, as a camera sees it: two children, a white sheet of paper, and what stands behind them */
function camera(g: G, w: number, h: number, t: number, tall: number) {
  const s = Math.sin;
  g.fillStyle = '#9fb2ba';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#6d7b82';
  g.fillRect(0, h * 0.42, w, h * 0.34);
  g.fillStyle = '#4c575d';
  for (let i = 0; i < 6; i++) g.fillRect(w * (0.02 + i * 0.17), h * (0.3 + (i % 2) * 0.05), w * 0.145, h * 0.4);
  g.fillStyle = '#8b979c';
  g.fillRect(0, h * 0.7, w, h * 0.3);
  /* the one that belongs there, away down the street */
  line(g, [[w * 0.9, h * 0.72], [w * 0.9, h * 0.24], [w * 0.84, h * 0.2]], 2, '#232a2e', false); // prettier-ignore
  if (tall > 0) {
    /* it is nearer than anything else, and it is bending down */
    g.globalAlpha = tall;
    const b = 0.03 * s(t * 0.9);
    line(g, [[w * 0.46, h * 1.05], [w * 0.455, h * 0.3], [w * 0.47, h * 0.02], [w * (0.53 + b), -h * 0.03], [w * (0.575 + b), h * 0.07]], 6, '#14191c'); // prettier-ignore
    Q(g, [[w * (0.545 + b), h * 0.07], [w * (0.605 + b), h * 0.07], [w * (0.645 + b), h * 0.17], [w * (0.505 + b), h * 0.17]], '#14191c', 0); // prettier-ignore
    oval(g, w * (0.575 + b), h * 0.175, w * 0.05, h * 0.018, '#fff');
    g.globalAlpha = 1;
  }
  /* June, Dez, and the back of a poster */
  const kid = (x: number, y: number, k: number, hair: number) => {
    g.fillStyle = hair ? '#4a5257' : '#39454a';
    g.beginPath();
    g.ellipse(x, y + 66 * k, 34 * k, 44 * k, 0, 0, TAU);
    g.fill();
    dot(g, x, y, (hair ? 26 : 20) * k, '#1d2326');
    oval(g, x, y + 4 * k, 13 * k, 15 * k, hair ? '#5d6467' : '#b9c2c4');
  };
  kid(w * 0.36, h * 0.52 + s(t * 1.3), h / 170, 0);
  kid(w * 0.66, h * 0.5 + s(t * 1.1 + 2), h / 170, 1);
  g.fillStyle = '#f4f6f4';
  g.save();
  g.translate(w * 0.36, h * 0.86);
  g.rotate(0.03);
  g.fillRect(-w * 0.09, -h * 0.13, w * 0.18, h * 0.3);
  g.restore();
}
/** what the machines of the Quarter Moon glow in: for paint, and for light */
const GLOW: [string, string][] = [
  ['#ffd05a', '255,208,90'],
  ['#58c8ff', '88,200,255'],
  ['#ff8a5a', '255,138,90'],
  ['#8fe0a0', '143,224,160'],
  ['#e08fd8', '224,143,216'],
];
/** one of them, from the front, without its picture */
function cabinet(g: G, x: number, i: number) {
  const [c, l] = GLOW[i % 5];
  Q(g, [[x - 66, 580], [x - 66, 214], [x - 58, 168], [x + 58, 168], [x + 66, 214], [x + 66, 580]], ['#6a2f3c', '#2a4468', '#3a2f5a', '#6a4422', '#2a5a4e'][i % 5], 3.4); // prettier-ignore
  Q(g, [[x - 66, 420], [x - 66, 580], [x + 66, 580], [x + 66, 470]], 'rgba(0,0,0,.25)', 0); // prettier-ignore
  R(g, x - 55, 176, 110, 34, c, 4);
  /* no names from here, only a sign each */
  g.save();
  g.translate(x, 193);
  if (i % 5 === 0) (dot(g, 0, 0, 12, '#22305a'), dot(g, 6, -3, 10, c));
  if (i % 5 === 1) for (const q of [-1, 0, 1]) line(g, [[-30, q * 7], [-15, q * 7 - 4], [0, q * 7], [15, q * 7 - 4], [30, q * 7]], 3, '#1c3a5a'); // prettier-ignore
  if (i % 5 === 2) for (const q of [-26, 0, 26]) line(g, [[q - 7, 6], [q, -9], [q + 7, 6], [q - 9, -3], [q + 9, -3], [q - 7, 6]], 2.6, '#5a2412', false); // prettier-ignore
  if (i % 5 === 3) for (let q = 0; q < 5; q++) R(g, -30 + q * 13, 8 - q * 5, 11, 4 + q * 5, '#1f4a30', 0, 0);
  if (i % 5 === 4) for (const q of [4, 9, 14]) (g.beginPath(), g.arc(0, 0, q, 0, TAU), (g.lineWidth = 2.4), (g.strokeStyle = '#4a1f46'), g.stroke());
  g.restore();
  Q(g, [[x - 56, 220], [x + 56, 220], [x + 52, 344], [x - 52, 344]], '#0a0a12', 2.6); // prettier-ignore
  Q(g, [[x - 60, 352], [x + 60, 352], [x + 70, 388], [x - 70, 388]], '#23202c', 2.6); // prettier-ignore
  line(g, [[x - 30, 372], [x - 30, 350]], 4, '#0c0b10', false); // prettier-ignore
  dot(g, x - 30, 347, 7, '#c8352c');
  for (let q = 0; q < 3; q++) oval(g, x + 8 + q * 17, 370 - (q % 2) * 5, 6, 4.4, ['#ffd05a', '#c8352c', '#e8e4da'][q]);
  R(g, x - 25, 432, 50, 78, '#17151d', 3, 2.4);
  for (const q of [-10, 10]) (R(g, x + q - 4, 444, 8, 16, '#3a1410', 1, 1.4), R(g, x + q - 1, 447, 2, 10, '#ff7a4a', 0, 0));
  light(g, x, 290, 210, l, 0.34);
}
/** what it shows when nobody plays, in pixels as big as thumbs */
function attract(g: G, x: number, i: number, t: number) {
  const P = 6,
    px = (a: number, b: number, w: number, h: number, c: string) => {
      g.fillStyle = c;
      g.fillRect(x - 45 + Math.round(a) * P, 228 + Math.round(b) * P, w * P, h * P);
    },
    k = Math.floor(t * 7);
  g.save();
  g.beginPath();
  g.rect(x - 46, 226, 92, 112);
  g.clip();
  px(0, 0, 16, 19, ['#141a3c', '#0c2c48', '#0c0c1c', '#142018', '#241030'][i % 5]);
  if (i % 5 === 0) {
    const a = (k / 2) % 22;
    for (const [q, w] of [[0, 2], [1, 3], [2, 2], [3, 3], [4, 2]]) px(a - 5 + (q === 2 ? 0 : 1) - (q % 4 ? 1 : 0), 3 + q, w, 1, '#ffe28a'); // prettier-ignore
    for (let q = 0; q < 6; q++) for (let r = 0; r < 4; r++) px(q * 3 - (((k >> 1) % 3) + r) + 2, 13 + r, 1 + r * 2, 1, '#1f6a50');
    px(0, 17, 16, 2, '#1f6a50');
  } else if (i % 5 === 1) {
    for (let r = 0; r < 3; r++) for (let q = -1; q < 5; q++) px(q * 4 + ((k >> r) % 4), 10 + r * 3, 2, 1, '#58c8ff');
    const b = Math.sin(t * 2) > 0 ? 0 : 1;
    px(6, 6 + b, 1, 3, '#fff4d2');
    px(7, 6 + b, 2, 2, '#ffd05a');
    px(4, 9 + b, 7, 1, '#ff8a5a');
  } else if (i % 5 === 2) {
    for (let q = 0; q < 9; q++) px((q * 7 + (q % 3 ? k : k >> 1)) % 17, (q * 5) % 18, 1, 1, q % 3 ? '#e8e4da' : '#6a6a9a');
    const a = 17 - (k % 30);
    px(a, 9, 5, 2, '#ff8a5a');
    px(a + 1, 8, 3, 4, '#ff8a5a');
    px(a + 5 + (k % 2), 8, 1, 4, '#ff8a5a');
    px(a + 1, 9, 1, 1, '#0c0c1c');
  } else if (i % 5 === 3) {
    for (let q = 0; q < 5; q++) px(q * 3, 16 - q * 3, 4, 1, '#8fe0a0');
    const f = (t * 1.1) % 5;
    px(Math.floor(f) * 3 + 1 + (f % 1) * 3, 14 - Math.floor(f) * 3 - Math.sin((f % 1) * PI) * 3.4, 2, 2, '#ffd05a');
  } else {
    for (let q = 0; q < 4; q++) {
      const R0 = (k * 0.5 + q * 3) % 12;
      for (let a = 0; a < 12; a++) px(7 + Math.cos((a / 12) * TAU) * R0, 9 + Math.sin((a / 12) * TAU) * R0, 1, 1, ['#e08fd8', '#8f5ad8'][q % 2]);
    }
  }
  g.fillStyle = 'rgba(0,0,0,.2)';
  for (let y = 228; y < 338; y += 6) g.fillRect(x - 46, y, 92, 2);
  g.restore();
}
/** a coin that lies, or turns: `a` 0 = flat on the wood, 1 = on its edge */
function coin(g: G, x: number, y: number, turn: number, a: number, rot = 0) {
  const w = 16.5 * lerp(1, Math.max(0.09, Math.abs(Math.cos(turn))), a),
    h = lerp(4.6, 16.5, a);
  g.save();
  g.translate(x, y - h);
  g.rotate(rot);
  oval(g, 0, 2.4 * (1 - a) + 0.6, w + 1.4, h + 1.4, INK);
  oval(g, 0, 2.2 * (1 - a), w, h, '#8d918c');
  oval(g, 0, 0, w, h, '#ccd0ca');
  oval(g, -w * 0.18, -h * 0.16, w * 0.5, h * 0.42, 'rgba(255,255,255,.4)');
  g.restore();
}
/** does what it says once, when the small thing has gone on for `at` seconds */
const once = (m: Mood, k: string, at: number, f: () => void) => {
  if (m.on < at || m.v[k]) return;
  m.v[k] = 1;
  f();
};
/** a hundred feet of maple, seen from the street: lane `i` of four at depth `k` (0 = here, 1 = the pins): middle, half width, height */
const lane = (i: number, k: number): [number, number, number] => {
  const q = 1 - (1 - k) ** 2.2;
  return [lerp(470 + i * 160, 652 + i * 58, q), lerp(66, 21, q), lerp(580, 318, q)];
};
const pin = (g: G, x: number, y: number, k: number, a = 0) => {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.scale(k, k);
  S(g, [[-5, 0], [-8, -11], [-4, -23], [-5, -31], [0, -35], [5, -31], [4, -23], [8, -11], [5, 0]], '#fbf6ea', 2.2); // prettier-ignore
  line(g, [[-4, -24], [4, -24]], 2.6, '#c8342c', false); // prettier-ignore
  g.restore();
};
const ball = (g: G, x: number, y: number, r: number, c: string, turn: number, word = '') => {
  under(g, x, y + r - 2, r * 0.8);
  dot(g, x, y, r, INK);
  dot(g, x, y, r - 2.6, c);
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  for (const [a, b] of [[-6, -17], [6, -17], [0, -7]]) dot(g, a * (r / 34), b * (r / 34), 3.4 * (r / 34), '#0c0a0a'); // prettier-ignore
  if (word) {
    g.fillStyle = '#f4ead0';
    g.font = `400 26px ${FONT.cap}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(word, 0, 13);
  }
  g.restore();
  oval(g, x - r * 0.34, y - r * 0.42, r * 0.26, r * 0.16, 'rgba(255,255,255,.5)', -0.6);
};
/** clothes on a hanger, waiting for somebody. The hook is at 0, 0. How long each is, for the plastic over it */
// prettier-ignore
const WEAR: [number, (g: G) => void][] = [
  [174, (g) => {
    Q(g, [[-14, 25], [14, 25], [44, 40], [58, 122], [41, 126], [34, 76], [37, 168], [-37, 168], [-34, 76], [-41, 126], [-58, 122], [-44, 40]], '#f0ece0');
    Q(g, [[-14, 25], [0, 44], [14, 25], [9, 21], [-9, 21]], '#fbf8ef', 2);
    line(g, [[0, 44], [0, 166]], 2, 'rgba(60,50,40,.6)', false);
  }],
  [170, (g) => (Q(g, [[-25, 40], [25, 40], [27, 166], [-27, 166]], '#4c5364'), line(g, [[0, 42], [0, 164]], 2, 'rgba(0,0,0,.45)', false))],
  [214, (g) => {
    Q(g, [[-13, 25], [13, 25], [33, 38], [27, 94], [58, 206], [-58, 206], [-27, 94], [-33, 38]], '#7a9fc0');
    for (let i = 0; i < 13; i++) dot(g, -34 + ((i * 29) % 70), 112 + ((i * 17) % 84), 3.4, '#f2ead6');
    line(g, [[-26, 95], [26, 95]], 6, '#f2ead6', false);
  }],
  [186, (g) => {
    Q(g, [[-14, 25], [14, 25], [47, 40], [61, 128], [43, 132], [37, 82], [42, 178], [-42, 178], [-37, 82], [-43, 132], [-61, 128], [-47, 40]], '#5a5f4a');
    line(g, [[0, 30], [0, 176]], 2.4, INK, false);
    for (let i = 0; i < 4; i++) dot(g, 9, 66 + i * 27, 3.6, '#d9b45e');
  }],
  [262, (g) => {
    Q(g, [[-13, 25], [13, 25], [27, 37], [21, 96], [72, 246], [40, 254], [0, 250], [-40, 254], [-72, 246], [-21, 96], [-27, 37]], '#f7f3ea');
    for (const q of [-2, -1, 1, 2]) line(g, [[q * 8, 100], [q * 17, 170], [q * 28, 246]], 2, 'rgba(120,110,96,.4)');
    Q(g, [[-22, 92], [22, 92], [22, 102], [-22, 102]], '#e4dcc8', 2);
  }],
  [158, (g) => {
    Q(g, [[-14, 25], [14, 25], [46, 42], [57, 122], [41, 126], [36, 80], [38, 150], [-38, 150], [-36, 80], [-41, 126], [-57, 122], [-46, 42]], '#b8862f');
    Q(g, [[-14, 25], [0, 74], [14, 25]], '#7a5a1c', 2);
    for (let i = 0; i < 3; i++) dot(g, 0, 88 + i * 22, 4, '#3a2a10');
  }],
];
const hanger = (g: G) => {
  line(g, [[0, 0], [5, 6], [0, 12], [0, 20]], 3, '#c9ccc6'); // prettier-ignore
  line(g, [[-40, 40], [0, 20], [40, 40]], 4, '#c9ccc6', false); // prettier-ignore
};
export const SHOPS: Record<string, Shop> = {
  heron: {
    sign: 'The Blue Heron',
    line: 'pie   pasties   all day',
    ink: '#f0c566',
    skin: FERN,
    sleeve: { c: '#8fb0a8', ink: '#24332f' },
    where: [0.41, 0.41],
    paint(g) {
      shop(g, '#2f6260', '#234846', [[190, 96, '#c8502f'], [520, 96, '#c8502f'], [850, 96, '#c8502f']]); // prettier-ignore
      /* mugs on hooks, each with a name */
      for (let i = 0; i < 15; i++) {
        if (i === 9) continue;
        R(g, 300 + (i % 8) * 46, 190 + Math.floor(i / 8) * 46, 24, 24, ['#e9dfc8', '#c8553d', '#7fb8ae'][i % 3], 4, 2);
      }
      /* the case with the pies in it has a lamp of its own */
      R(g, 706, 236, 210, 190, '#40302a', 8);
      light(g, 811, 300, 190, '255,214,140', 0.8);
      for (let i = 0; i < 3; i++) {
        R(g, 716, 286 + i * 46, 190, 5, '#d9c9a0', 0, 0);
        for (let j = 0; j < 3; j++) S(g, [[724 + j * 62, 284 + i * 46], [738 + j * 62, 270 + i * 46], [768 + j * 62, 270 + i * 46], [780 + j * 62, 284 + i * 46]], ['#c98a45', '#a8462f', '#d9b05e'][(i + j) % 3], 1.8); // prettier-ignore
      }
      R(g, -200, 424, 1400, 24, '#d9b274', 4);
      R(g, -200, 448, 1400, 110, '#8c3a2c', 0);
      for (let i = 0; i < 4; i++) R(g, -200, 460 + i * 22, 1400, 5, '#c9c4b4', 0, 0);
      for (let i = 0; i < 9; i++) {
        const x = 40 + i * 118;
        R(g, x - 6, 520, 12, 90, '#c3c2b8', 0, 2);
        S(g, [[x - 42, 510], [x, 498], [x + 42, 510], [x + 38, 526], [x, 532], [x - 38, 526]], '#b8412f'); // prettier-ignore
      }
      boards(g, '#5a3a24');
      /* one whole pie under glass, so that nobody has to wonder */
      under(g, 742, 668, 120);
      R(g, 732, 610, 22, 50, '#cfd6d2', 4);
      S(g, [[630, 604], [742, 594], [854, 604], [742, 618]], '#dfe6e0'); // prettier-ignore
      S(g, [[650, 598], [668, 560], [742, 544], [816, 560], [834, 598], [742, 606]], '#cf9148'); // prettier-ignore
      for (let i = 0; i < 6; i++) line(g, [[676 + i * 26, 562], [668 + i * 30, 590]], 4, '#8f5a26', false); // prettier-ignore
      g.lineWidth = 4;
      g.strokeStyle = 'rgba(230,246,240,.7)';
      g.beginPath();
      g.arc(742, 602, 112, PI, TAU);
      g.stroke();
      R(g, 160, 560, 120, 90, '#efe4c6', 3);
      g.fillStyle = '#8c2f1c';
      g.font = `400 26px ${FONT.cap}`;
      g.textAlign = 'center';
      g.fillText('Today', 220, 594);
      g.font = `400 21px ${FONT.pen}`;
      g.fillStyle = '#2a2217';
      g.fillText('blueberry', 220, 626);
    },
    live(g, m) {
      const v = m.v,
        s = Math.sin;
      /* it is warm in there: the lower half of the pane is misted, and she wipes a hole in it with her sleeve */
      const wipe = m.on < 0 ? 0 : smooth(0, 0.9, m.on),
        gone = m.on > 6 ? smooth(6, 9, m.on) : 0,
        fx = clamp((m.paper ? m.paper.x + m.paper.w * 0.5 : 600) + 118, m.x0 + 92, m.x1 - 92),
        fy = 356;
      if (m.on > 0.5 && m.on < 6.2) {
        const near = smooth(0.5, 1.5, m.on) * (1 - smooth(5.3, 6.1, m.on)),
          t = m.on,
          mouth = t > 3.3 && t < 4.5 ? Math.max(0, s((t - 3.3) * 2.6)) * 0.55 : 0;
        g.save();
        g.globalAlpha = near;
        face(g, fx, fy + (1 - near) * 40, 0.98, {
          skin: FERN,
          mouth,
          /* at you; at the back of the paper; at you */
          look: t > 1.8 && t < 3 ? [-0.9, 0.3] : t > 4.7 ? [0.2, 0.9] : [0, 0.1],
          blink: Math.abs(t - 3.1) < 0.08 || t > 4.9 ? 1 : 0,
          hair: (g) => {
            S(g, [[-74, 10], [-80, -46], [-44, -90], [0, -100], [44, -90], [80, -46], [74, 10], [0, 40]], '#8c3a24', 3.4); // prettier-ignore
            S(g, [[-30, -92], [-34, -126], [0, -142], [34, -126], [30, -92]], '#a8472e', 3.4); // prettier-ignore
          },
          wear: (g) => {
            S(g, [[-196, 420], [-190, 210], [-150, 148], [-70, 122], [-34, 118], [0, 150], [34, 118], [70, 122], [150, 148], [190, 210], [196, 420]], '#8fb0a8', 3.4); // prettier-ignore
            for (const q of [-1, 1]) {
              Q(g, [[q * 33, 104], [q * 78, 124], [q * 60, 160], [q * 4, 152]], '#f4ead0', 3); // prettier-ignore
              line(g, [[q * 104, 134], [q * 92, 200], [q * 88, 300]], 30, INK); // prettier-ignore
              line(g, [[q * 104, 134], [q * 92, 200], [q * 88, 300]], 24, '#f4ead0'); // prettier-ignore
            }
            Q(g, [[-104, 232], [104, 232], [120, 420], [-120, 420]], '#f4ead0', 3); // prettier-ignore
            line(g, [[64, 214], [70, 262]], 7, '#d9a02c', false); // prettier-ignore
          },
          over: (g) => {
            for (const q of [-1, 1]) {
              S(g, [[q * 6, -12], [q * 26, -20], [q * 52, -24], [q * 46, 8], [q * 24, 14], [q * 9, 8]], 'rgba(220,240,238,.18)', 4); // prettier-ignore
              line(g, [[q * 60, -26], [q * 46, -20]], 5, '#8c2f4a'); // prettier-ignore
            }
            line(g, [[-7, -8], [0, -11], [7, -8]], 4, '#8c2f4a'); // prettier-ignore
          },
        });
        g.restore();
      }
      /* the mist, with her window in it */
      g.drawImage(mist(fx, fy + 12, wipe, gone, m.on), -300, 150, 1600, 700);
      const r = rng(8);
      for (let i = 0; i < 12; i++) {
        const x = r() * 1000,
          y = 420 + r() * 200 + ((m.t * r.r(2, 7)) % 60);
        line(g, [[x, y - r.r(30, 90)], [x + 2, y]], 2.4, 'rgba(30,60,58,.22)'); // prettier-ignore
        dot(g, x + 2, y, 3.4, 'rgba(240,250,246,.5)');
      }
      if (m.on > 0 && !v.w) {
        v.w = 1;
        play(0.4, (d, t) => {
          for (let i = 0; i < 4; i++) A.osc(d, t + i * 0.2, 640 + i * 60, 0.15, 0.1, { to: i % 2 ? 520 : 880, a: 0.03 });
        });
      }
    },
  },
  soundbarn: {
    sign: 'Sound Barn',
    line: 'records   tapes   opinions',
    ink: '#f3e2b8',
    skin: TAN,
    sleeve: { c: '#2f6f78', stripes: ['#f0c84a', '#e85a4a', '#f0c84a'], ink: '#10282c' },
    where: [0.56, 0.4],
    paint(g) {
      shop(g, '#6a3b2a', '#4a2a20', [[260, 70, '#2f6a64'], [760, 70, '#2f6a64']]); // prettier-ignore
      const r = rng(21),
        C = ['#c8502f', '#e0a83c', '#2f6a64', '#d8c9a0', '#33506e', '#8c3a5a', '#1d1a18', '#6f8f4e'];
      /* sleeves pegged on strings. Every one is a band that nobody has heard of */
      for (let j = 0; j < 3; j++) {
        line(g, [[-300, 120 + j * 108], [500, 132 + j * 108], [1300, 118 + j * 108]], 2, '#1a1310'); // prettier-ignore
        for (let i = 0; i < 12; i++) {
          const x = -40 + i * 96 + r.r(-6, 6),
            y = 132 + j * 108,
            c = C[Math.floor(r() * 8)],
            d = C[Math.floor(r() * 8)],
            k = Math.floor(r() * 5);
          g.save();
          g.translate(x, y);
          g.rotate(r.r(-0.05, 0.05));
          R(g, 0, 0, 80, 80, c, 0, 2.4);
          if (k === 0) dot(g, 40, 40, 24, d);
          if (k === 1) for (let q = 0; q < 4; q++) R(g, 8 + q * 17, 10, 8, 60, d, 0, 0);
          if (k === 2) Q(g, [[10, 70], [40, 14], [70, 70]], d, 0); // prettier-ignore
          if (k === 3) line(g, [[6, 46], [24, 30], [40, 52], [58, 28], [76, 44]], 6, d); // prettier-ignore
          if (k === 4) (dot(g, 28, 34, 13, d), dot(g, 54, 34, 13, d), R(g, 14, 56, 52, 8, d, 4, 0));
          R(g, 36, -10, 7, 16, '#d9b274', 1, 1.6);
          g.restore();
        }
      }
      R(g, -200, 470, 1400, 140, '#3a2219');
      for (let i = 0; i < 12; i++) for (let j = 0; j < 9; j++) R(g, -190 + i * 116 + j * 11, 456 - (j % 3) * 3, 9, 62, C[(i * 3 + j) % 8], 0, 1.4);
      boards(g, '#3f2a20');
      for (const x of [118, 700]) {
        under(g, x + 82, 664, 110);
        R(g, x, 420, 164, 238, '#2a1c14', 6, 3.4);
        R(g, x + 9, 429, 146, 220, '#1a1410', 4, 0);
        dot(g, x + 82, 474, 26, '#3b352f');
        dot(g, x + 82, 474, 10, '#8b8478');
      }
      for (let i = 0; i < 4; i++) R(g, 330 + i * 74, 604 + (i % 2) * 6, 62, 40, ['#e9dfc8', '#c8553d', '#e9dfc8', '#d9a032'][i], 4, 2.4);
    },
    live(g, m) {
      const v = m.v,
        b = v.b ?? 9,
        k = Math.exp(-b * 9) * (v.vol ?? 1);
      for (const x of [118, 700]) {
        const q = 56 + 6 * k;
        dot(g, x + 82, 572, q + 8, '#0f0c0a');
        dot(g, x + 82, 572, q, '#4a423a');
        dot(g, x + 82, 572, q * 0.74, '#332d27');
        dot(g, x + 82, 572 - k * 3, 20 + 3 * k, '#a89f8c');
        if (k > 0.05) for (const s of [-1, 1]) line(g, [[x + 82 + s * (74 + 8 * k), 540], [x + 82 + s * (82 + 8 * k), 572], [x + 82 + s * (74 + 8 * k), 604]], 4 * k + 1, `rgba(255,214,140,${0.8 * k})`); // prettier-ignore
      }
    },
    /* he has turned it off. He has seen what it is */
    when: 2,
    hear(m) {
      const v = m.v;
      v.b = (v.b ?? 9) + m.dt;
      v.next = (v.next ?? 0.4) - m.dt;
      v.vol = damp(v.vol ?? 1, m.on < 0 ? 1 : 0, 7, m.dt);
      if (v.next <= 0) {
        v.n = ((v.n ?? 0) + 1) % 8;
        v.next = [0.5, 0.25, 0.25, 0.5, 0.375, 0.125, 0.5, 0.5][v.n];
        if (v.vol < 0.05) return;
        v.b = 0;
        /* through a pane of glass there is only the bass */
        play(0.55 * v.vol, (d, t) => {
          A.osc(d, t, [55, 55, 65, 49, 55, 73, 65, 49][v.n], 0.24, 0.7, { to: 44, a: 0.006 });
          A.nz(d, t, 0.03, 0.12, { k: 'brown', f: 300, q: 0.5 });
          A.nz(d, t, 0.09, 0.05, { f: 210, q: 5 });
        });
      }
      if (m.on >= 0 && !v.off) {
        v.off = 1;
        play(0.5, (d, t) => A.osc(d, t, 95, 0.7, 0.5, { to: 24 }));
      }
    },
    shake: (m) => 2.4 * Math.exp(-(m.v.b ?? 9) * 11) * (m.v.vol ?? 1),
  },
  hardware: {
    sign: "Kivela's",
    line: 'everything on earth, and washers',
    ink: '#f0dfb4',
    skin: OLD,
    sleeve: { c: '#5f7f8a', stripes: ['#38505a', '#c8d0c4', '#38505a'], ink: '#1c2a30' },
    where: [0.52, 0.42],
    paint(g) {
      shop(g, '#5b4228', '#3f2d1b', []);
      const r = rng(5);
      /* small drawers up to the ceiling, and on each of them one of what is in it */
      for (let j = 0; j < 8; j++)
        for (let i = 0; i < 20; i++) {
          const x = -60 + i * 58,
            y = 40 + j * 50;
          R(g, x, y, 54, 46, ['#8a6236', '#7d5830', '#94693c'][Math.floor(r() * 3)], 2, 2);
          const k = Math.floor(r() * 6),
            X = x + 27,
            Y = y + 17;
          if (k === 0) (dot(g, X, Y, 8, '#c9c4b4'), dot(g, X, Y, 3.4, '#5a4024'));
          if (k === 1) line(g, [[X - 11, Y + 5], [X + 11, Y - 5]], 3.6, '#c9c4b4', false); // prettier-ignore
          if (k === 2) R(g, X - 6, Y - 8, 12, 16, '#b8862f', 2, 1.4);
          if (k === 3) line(g, [[X - 9, Y + 6], [X - 9, Y - 6], [X + 2, Y - 9], [X + 9, Y]], 3.6, '#aeb4b0'); // prettier-ignore
          if (k === 4) (dot(g, X, Y - 2, 7, '#fff0c4'), R(g, X - 3, Y + 4, 6, 6, '#a59c88', 0, 0));
          if (k === 5) line(g, [[X, Y - 9], [X, Y + 8]], 5, '#b8412f', false); // prettier-ignore
          dot(g, x + 27, y + 38, 3, '#d9b45e');
        }
      const q = g.createLinearGradient(0, 0, 0, 600);
      q.addColorStop(0, 'rgba(8,6,4,.6)');
      q.addColorStop(0.6, 'rgba(8,6,4,.2)');
      q.addColorStop(1, 'rgba(8,6,4,.5)');
      g.fillStyle = q;
      g.fillRect(-300, -100, 1600, 720);
      /* bulbs, all of them on: how else would you know */
      for (let i = 0; i < 9; i++) {
        const x = 70 + i * 108,
          y = 70 + (i % 3) * 18;
        line(g, [[x, -100], [x, y - 14]], 2.4, '#14110f', false); // prettier-ignore
        R(g, x - 7, y - 18, 14, 14, '#b89a5a', 2, 2);
        light(g, x, y + 10, 130, '255,206,120', 0.62);
        dot(g, x, y + 10, 16, '#fff4d2');
      }
      boards(g, '#5a4026');
      for (let i = 0; i < 3; i++) {
        const x = 90 + i * 84 - (i === 2 ? 40 : 0),
          y = i === 2 ? 528 : 588;
        under(g, x, y + 62, 46);
        R(g, x - 38, y - 6, 76, 66, ['#c9c4b4', '#cdc7b6', '#c4bfae'][i], 6);
        R(g, x - 38, y + 12, 76, 30, ['#c8502f', '#2f6a64', '#d9a032'][i], 0, 0);
      }
      for (let i = 0; i < 4; i++) {
        g.lineWidth = 11;
        g.strokeStyle = i % 2 ? '#c9a86a' : '#b8975a';
        g.beginPath();
        g.ellipse(326, 640 - i * 10, 48, 17, 0, 0, TAU);
        g.stroke();
      }
      /* a shop scale. What is on it weighs nine pounds and six ounces */
      under(g, 780, 668, 130);
      R(g, 700, 600, 170, 58, '#2f4f4a', 12, 3.4);
      dot(g, 785, 626, 24, '#efe4c6');
      g.stroke();
      line(g, [[785, 626], [798, 612]], 3, '#b8412f', false); // prettier-ignore
      S(g, [[676, 590], [785, 584], [896, 590], [880, 602], [785, 606], [690, 602]], '#cfd0c6'); // prettier-ignore
    },
    live(g, m) {
      const v = m.v,
        s = Math.sin,
        up = m.on < 0 ? 0 : smooth(0, 0.35, m.on) * (1 - smooth(7, 7.8, m.on)),
        br = s(m.t * 1.5) * 2;
      g.save();
      g.translate(780, 590);
      const c = '#c98a4a',
        d = '#9c5f2c';
      /* the tail has its own opinion */
      const a = s(m.t * 0.9) * 16 + (up ? s(m.t * 9) * 12 : 0);
      line(g, [[-84, -14], [-120, -24], [-134 + a * 0.4, -60], [-118 + a, -86]], 24, INK); // prettier-ignore
      line(g, [[-84, -14], [-120, -24], [-134 + a * 0.4, -60], [-118 + a, -86]], 18, d); // prettier-ignore
      S(g, [[-96, 0], [-104, -44 - br], [-60, -84 - br], [6, -86 - br], [60, -60], [82, -20], [70, 0]], c, 3.4); // prettier-ignore
      for (let i = 0; i < 4; i++) line(g, [[-70 + i * 28, -80 - br], [-64 + i * 28, -58]], 7, d); // prettier-ignore
      g.translate(58, -52 - up * 22);
      g.rotate(-0.08 * up);
      S(g, [[-46, 20], [-50, -16], [-44, -52], [-26, -34], [16, -36], [34, -54], [42, -18], [38, 20], [-4, 36]], c, 3.4); // prettier-ignore
      for (const q of [-1, 0, 1]) line(g, [[-4 + q * 11, -34], [-4 + q * 9, -20]], 5, d); // prettier-ignore
      for (const q of [-1, 1]) {
        const x = -4 + q * 19;
        if (up > 0.4) {
          oval(g, x, -5, 9, 9, '#d8c95a');
          const lx = clamp((m.hand[0] - 830) * 0.02, -4, 4),
            ly = clamp((m.hand[1] - 500) * 0.02, -4, 4);
          oval(g, x + lx, -5 + ly, 3.4, 7, INK);
        } else line(g, [[x - 8, -5], [x, -1], [x + 8, -5]], 3, INK); // prettier-ignore
        for (const j of [0, 1]) line(g, [[-4 + q * 14, 12 + j * 5], [-4 + q * 46, 8 + j * 9]], 1.6, '#efe4c6'); // prettier-ignore
      }
      Q(g, [[-9, 6], [1, 6], [-4, 12]], '#7a3a30', 1.6); // prettier-ignore
      g.restore();
      if (m.on >= 0) {
        /* a paw comes flat against the glass, wherever your hand is, and stays a little behind it */
        const [hx, hy] = m.hand;
        v.x = damp(v.x ?? 830, clamp(hx + 6, m.x0 + 40, m.x1 - 40), 5, m.dt);
        v.y = damp(v.y ?? 560, clamp(hy + 16, 230, 600), 5, m.dt);
        const pat = Math.max(0, s(m.on * 7.4)) ** 3,
          f = 1 - 0.1 * pat;
        if (up > 0.02) {
          g.save();
          g.globalAlpha = up;
          line(g, [[830, 580], [lerp(830, v.x, 0.5), lerp(580, v.y, 0.4)], [v.x, v.y + 14]], 46, INK); // prettier-ignore
          line(g, [[830, 580], [lerp(830, v.x, 0.5), lerp(580, v.y, 0.4)], [v.x, v.y + 14]], 39, c); // prettier-ignore
          g.translate(v.x, v.y);
          g.scale(f, f);
          S(g, [[-32, 16], [-36, -12], [-20, -32], [0, -36], [20, -32], [36, -12], [32, 16], [0, 30]], '#e2ae74', 3.4); // prettier-ignore
          S(g, [[-15, 12], [-12, -2], [0, -7], [12, -2], [15, 12], [0, 17]], '#8a4f48', 2); // prettier-ignore
          for (const [x, y] of [[-22, -10], [-8, -21], [8, -21], [22, -10]] as P2[]) oval(g, x, y, 6, 7.4, '#8a4f48'); // prettier-ignore
          g.restore();
        }
        const n = Math.floor((m.on * 7.4) / TAU + 0.75);
        if (n !== v.n && up > 0.5) {
          v.n = n;
          play(0.5, (q, t) => {
            A.osc(q, t, 210, 0.05, 0.4, { to: 120 });
            A.nz(q, t, 0.03, 0.2, { k: 'pink', f: 500, q: 0.7 });
          });
        }
      }
    },
    shake: (m) => (m.on > 0.4 && m.on < 7 ? 0.8 * Math.max(0, Math.sin(m.on * 7.4)) ** 6 : 0),
  },
  peltier: {
    sign: 'Peltier & Son',
    line: 'clocks and watches, mended',
    ink: '#e8c66a',
    skin: OLD,
    sleeve: { c: '#efe8d6', ink: '#3b342a' },
    where: [0.47, 0.45],
    paint(g) {
      shop(g, '#2c4a4c', '#22383a', []);
      light(g, 500, 220, 520, '255,206,130', 0.34);
      boards(g, '#4a2d1c');
      /* on Sunday they will all have to be done by hand */
      under(g, 215, 664, 90);
      Q(g, [[130, 556], [300, 550], [306, 656], [126, 660]], '#efe4c6'); // prettier-ignore
      g.save();
      g.translate(216, 604);
      g.rotate(-0.03);
      g.fillStyle = '#2a2217';
      g.textAlign = 'center';
      g.font = `400 30px ${FONT.cap}`;
      g.fillText('Sunday', 0, -14);
      g.font = `600 19px ${FONT.ov}`;
      g.fillText('turn back one hour', 0, 14);
      g.restore();
      for (let i = 0; i < 5; i++) {
        const x = 610 + i * 66;
        under(g, x, 660, 28);
        S(g, [[x - 24, 654], [x - 16, 626], [x + 16, 626], [x + 24, 654]], '#5c2f2a'); // prettier-ignore
        dot(g, x, 614, 17, '#d9b45e');
        g.stroke();
        dot(g, x, 614, 12, '#f6eed8');
        line(g, [[x, 614], [x + 3, 605]], 2, INK, false); // prettier-ignore
      }
    },
    live(g, m) {
      const u = m.t * PI,
        on = m.on;
      CLOCKS.forEach(([x, y, r, k, h, c], i) => {
        if (k === 1 || k === 3) {
          /* nearly together. Afterwards, for a while, quite together */
          const ph = on > 0 ? (i * 0.4) * Math.exp(-on * 0.8) : i * 0.4, // prettier-ignore
            a = 0.32 * Math.sin(u + ph),
            L = r * (k === 1 ? 2.9 : 2.7);
          line(g, [[x, y + r], [x + Math.sin(a) * L, y + r + Math.cos(a) * L]], 3, '#b8963f', false); // prettier-ignore
          dot(g, x + Math.sin(a) * L, y + r + Math.cos(a) * L, r * 0.26, '#d9b45e');
          g.lineWidth = 2;
          g.strokeStyle = INK;
          g.stroke();
        }
        clock(g, x, y, r, k, h + m.t / 3600, c);
        if (k === 2) {
          const a = 0.2 * Math.sin(u + (on > 0 ? i * 0.4 * Math.exp(-on * 0.8) : i * 0.4));
          R(g, x - r * 0.95, y + r * 1.2, r * 1.9, r * 1.65, '#1a120c', 3, 2);
          dot(g, x + Math.sin(a) * r * 1.7, y + r * 2.2, r * 0.26, '#d9b45e');
        }
        if (k === 3 && on > 0.3) {
          /* and out they come */
          const w = on * 1.6 - i * 0.05,
            o = clamp(Math.sin(clamp((w % 1) * 1.25) * PI) * 1.6) * (w < 4 ? 1 : 0),
            yy = y - r * 1.16 + r * 0.1;
          if (o > 0.02) {
            oval(g, x, yy + o * r * 0.16, r * 0.26 * (0.6 + 0.5 * o), r * 0.24 * (0.6 + 0.5 * o), '#d96a4a');
            Q(g, [[x - 4, yy + r * 0.2], [x + 4, yy + r * 0.2], [x, yy + r * (0.3 + 0.16 * o)]], '#e8c04a', 1.4); // prettier-ignore
          }
        }
      });
    },
    when: 'end',
    hear(m) {
      const v = m.v,
        q = Math.floor(m.t * 1);
      if (q !== v.q) {
        v.q = q;
        play(0.18, (d, t) => {
          for (let i = 0; i < 5; i++) A.nz(d, t + i * 0.021, 0.008, 0.5, { f: 2300 + i * 420, q: 3 });
        });
      }
      if (m.on < 0) return;
      const n = Math.floor(m.on * 1.6);
      if (n !== v.n && n < 4) {
        v.n = n;
        const f = [784, 659, 587, 392][n];
        play(0.5, (d, t) => {
          for (let i = 0; i < 5; i++) A.bellAt(d, t + [0, 0.035, 0.05, 0.09, 0.16][i], f * [1, 0.5, 2, 1.335, 0.75][i], 0.16, 1.6, false);
        });
      }
    },
    shake: (m) => (m.on < 0 || m.on > 3.4 ? 0 : 1.1 * Math.exp(-((m.on * 1.6) % 1) * 5)),
  },
  reel: {
    sign: 'Second Reel',
    line: 'films for an evening',
    ink: '#ffd9a0',
    skin: TAN,
    sleeve: { c: '#e8e0d0', stripes: ['#c23a5a', '#c23a5a', '#c23a5a'], ink: '#4a3038' },
    where: [0.38, 0.4],
    paint(g) {
      shop(g, '#33304a', '#252238', [[180, 60, '#d9a032'], [840, 60, '#d9a032']]); // prettier-ignore
      const r = rng(31),
        C = ['#c8502f', '#e0a83c', '#2f6a64', '#d8c9a0', '#4a6a8e', '#8c3a5a', '#1d1a18'];
      for (let j = 0; j < 4; j++) {
        R(g, -200, 196 + j * 88, 1400, 9, '#7a5a34', 0, 2);
        for (let i = 0; i < 30; i++) {
          const x = -80 + i * 40,
            c = C[Math.floor(r() * 7)];
          R(g, x, 124 + j * 88, 34, 71, c, 1, 2);
          R(g, x + 4, 130 + j * 88, 26, 12, C[Math.floor(r() * 7)], 0, 0);
          dot(g, x + 17, 164 + j * 88, 8, C[Math.floor(r() * 7)]);
        }
      }
      boards(g, '#3a2a3a');
      /* a diver made of cardboard. He has had this job since June */
      g.save();
      g.translate(-262, 0);
      under(g, 380, 664, 110);
      S(g, [[300, 660], [316, 470], [290, 380], [330, 300], [430, 300], [470, 380], [444, 470], [460, 660]], '#c9823a', 3.6); // prettier-ignore
      dot(g, 380, 236, 82, '#d9a94a');
      g.lineWidth = 4;
      g.strokeStyle = INK;
      g.stroke();
      dot(g, 380, 240, 50, '#2f4a56');
      g.stroke();
      for (let i = 0; i < 8; i++) dot(g, 380 + Math.cos((i * TAU) / 8) * 66, 240 + Math.sin((i * TAU) / 8) * 66, 5, '#8a5a24');
      for (const q of [-1, 1]) dot(g, 380 + q * 17, 232, 5, '#e9dfc8');
      line(g, [[364, 256], [380, 264], [398, 254]], 4, '#e9dfc8'); // prettier-ignore
      R(g, 330, 318, 100, 60, '#8a4f24', 12, 3);
      g.restore();
      /* a camera that looks at the street, and a television that shows it: see yourself, free */
      line(g, [[600, 660], [632, 540], [664, 660]], 6, '#14110f', false); // prettier-ignore
      line(g, [[632, 540], [634, 664]], 6, '#14110f', false); // prettier-ignore
      R(g, 590, 486, 94, 52, '#24282c', 6, 3);
      dot(g, 616, 512, 20, '#0c0f12');
      g.stroke();
      dot(g, 616, 512, 11, '#3b4c58');
      dot(g, 671, 497, 5, '#ff4a2c');
      R(g, 700, 432, 250, 200, '#5a3a22', 14, 4);
      R(g, 716, 448, 184, 150, '#0e1214', 18, 3);
      for (let i = 0; i < 2; i++) (dot(g, 924, 472 + i * 34, 11, '#c9c2ae'), g.stroke());
      for (let i = 0; i < 5; i++) line(g, [[912, 540 + i * 10], [938, 540 + i * 10]], 3, '#2a1a10', false); // prettier-ignore
      R(g, 740, 606, 130, 20, '#efe4c6', 2, 1.6);
      g.fillStyle = '#8c2f1c';
      g.font = `800 15px ${FONT.ov}`;
      g.textAlign = 'center';
      g.fillText('IT IS YOU', 805, 621);
    },
    live(g, m) {
      const on = m.on,
        tall = on < 0 ? 0 : on < 0.5 ? 0 : on < 3.4 ? 1 : 0,
        snow = (on > 0.32 && on < 0.5) || (on > 3.4 && on < 3.72);
      g.save();
      box(g, 720, 452, 176, 142, 16);
      g.clip();
      g.translate(720, 452);
      camera(g, 176, 142, m.t, tall);
      g.fillStyle = 'rgba(120,170,220,.22)';
      g.fillRect(0, 0, 176, 142);
      const r = rng(Math.floor(m.t * 24));
      for (let i = 0; i < 142; i += 4) {
        g.fillStyle = `rgba(8,14,20,${0.16 + 0.08 * r()})`;
        g.fillRect(0, i, 176, 1.8);
      }
      const y = ((m.t * 40) % 190) - 24;
      g.fillStyle = 'rgba(255,255,255,.12)';
      g.fillRect(0, y, 176, 22);
      if (snow)
        for (let i = 0; i < 500; i++) {
          g.fillStyle = r() < 0.5 ? '#0d1114' : '#dfe8ea';
          g.fillRect(r() * 176, r() * 142, r.r(2, 11), 2);
        }
      g.restore();
      light(g, 808, 520, 230, '150,190,220', 0.24 + 0.05 * Math.sin(m.t * 31));
    },
    when: 3,
    hear(m) {
      const v = m.v,
        n = m.on > 0.32 && m.on < 3.72 ? 1 : 0;
      if (n !== (v.n ?? 0)) {
        v.n = n;
        play(0.3, (d, t) => A.nz(d, t, 0.18, 0.4, { f: 2600, q: 0.4 }));
      }
      if (n && !v.h) {
        v.h = 1;
        play(0.35, (d, t) => A.osc(d, t, 60, 3, 0.4, { a: 0.4, to: 57 }));
      }
    },
  },
  hobby: {
    sign: 'The Hobby Horse',
    line: 'toys   kits   repairs',
    ink: '#f6d28a',
    skin: OLD,
    sleeve: { c: '#dfe6e8', ink: '#39434a' },
    where: [0.61, 0.39],
    paint(g) {
      shop(g, '#3d6a7a', '#7a4a2c', [[300, 50, '#c8502f'], [700, 50, '#c8502f']]); // prettier-ignore
      /* kites */
      for (const [x, y, a, c, d] of [
        [150, 170, 0.3, '#c8502f', '#f0c566'],
        [850, 150, -0.35, '#2f6a64', '#efe4c6'],
        [560, 90, 0.1, '#8c3a5a', '#e0a83c'],
      ] as [number, number, number, string, string][]) {
        g.save();
        g.translate(x, y);
        g.rotate(a);
        Q(g, [[0, -74], [48, -14], [0, 78], [-48, -14]], c); // prettier-ignore
        Q(g, [[0, -74], [48, -14], [0, -14]], d, 0); // prettier-ignore
        Q(g, [[0, 78], [-48, -14], [0, -14]], d, 0); // prettier-ignore
        line(g, [[0, 78], [18, 110], [-8, 140], [12, 172]], 3, '#efe4c6'); // prettier-ignore
        g.restore();
      }
      R(g, -200, 330, 1400, 10, '#7a5630', 0);
      R(g, -200, 440, 1400, 10, '#7a5630', 0);
      const r = rng(12);
      for (let i = 0; i < 13; i++) {
        const x = 10 + i * 82,
          k = i % 4;
        if (k === 0) {
          Q(g, [[x, 312], [x + 62, 312], [x + 52, 329], [x + 10, 329]], '#8c3526'); // prettier-ignore
          line(g, [[x + 30, 312], [x + 30, 262]], 3, INK, false); // prettier-ignore
          Q(g, [[x + 34, 266], [x + 58, 306], [x + 34, 306]], '#efe4c6', 2); // prettier-ignore
        } else if (k === 1) (R(g, x, 270, 56, 58, ['#c8502f', '#e0a83c', '#2f6a64'][i % 3], 2), dot(g, x + 28, 300, 14, '#efe4c6'));
        else if (k === 2) (dot(g, x + 28, 306, 22, '#a8703f'), g.stroke(), dot(g, x + 28, 276, 15, '#a8703f'), g.stroke(), dot(g, x + 16, 264, 6, '#a8703f'), dot(g, x + 40, 264, 6, '#a8703f'));
        else (R(g, x + 6, 262, 44, 66, 'rgba(210,232,228,.5)', 8), [...Array(14)].forEach(() => dot(g, x + 14 + r() * 28, 284 + r() * 38, 5, ['#c8502f', '#33506e', '#e0a83c', '#6f8f4e'][Math.floor(r() * 4)]))); // prettier-ignore
        R(g, x, 372 + (i % 3) * 8, 60, 68 - (i % 3) * 8, ['#d8c9a0', '#8c3a5a', '#33506e', '#6f8f4e'][(i * 7) % 4], 2);
      }
      boards(g, '#5a7a4a', 560);
      /* hills made of paper, a church, and the track */
      S(g, [[-60, 640], [40, 560], [170, 536], [300, 590], [360, 640]], '#6f8f4e'); // prettier-ignore
      S(g, [[660, 640], [760, 560], [880, 530], [1000, 570], [1060, 640]], '#7d9a54'); // prettier-ignore
      R(g, 846, 500, 34, 46, '#efe4c6', 0, 2);
      Q(g, [[842, 500], [863, 452], [884, 500]], '#8c3526', 2); // prettier-ignore
      for (let i = 0; i < 60; i++) R(g, -100 + i * 21, 652, 7, 14, '#4a2f1c', 0, 0);
      line(g, [[-300, 655], [1300, 655]], 3.4, '#c9c4b4', false); // prettier-ignore
      line(g, [[-300, 663], [1300, 663]], 3.4, '#c9c4b4', false); // prettier-ignore
    },
    /* it goes in behind the poster, and does not come out again before you have put on another strip */
    when: 1,
    live(g, m) {
      const v = m.v,
        L = m.x0 - 330,
        W = m.x1 - m.x0 + 700,
        P = m.paper,
        mid = P ? P.x + 105 : 0;
      v.x ??= -1;
      const at = L + (((v.x % W) + W) % W);
      let go = 1;
      if (m.on >= 0 && !v.free) {
        /* the middle of the train behind the middle of the paper */
        if (P && at < mid + 6 && at > mid - 90) go = clamp((mid - at) / 60);
        if (go < 0.03) {
          v.wait = (v.wait ?? 0) + m.dt;
          v.k ??= m.k;
          if (m.k > v.k) {
            v.free = 1;
            play(0.4, (d, t) => {
              for (const q of [0, 0.22]) for (const f of [880, 1108, 1318]) A.osc(d, t + q, f, q ? 0.36 : 0.14, 0.1, { a: 0.02, hold: true, vib: 5 });
            });
          }
        }
      }
      v.s = damp(v.s ?? 1, go, 6, m.dt);
      v.x += m.dt * 118 * v.s;
      const y = 652;
      for (let i = 0; i < 4; i++) {
        const x = at - i * 84,
          b = Math.sin(m.t * 14 + i) * 0.8 * v.s;
        g.save();
        g.translate(x, y + b);
        if (!i) {
          R(g, -34, -36, 52, 26, '#8c3526', 8);
          R(g, -36, -58, 26, 46, '#c8502f', 2);
          R(g, -30, -52, 14, 14, '#ffe2a0', 1, 1.8);
          R(g, 4, -52, 9, 18, INK, 0, 0);
          Q(g, [[18, -12], [32, 0], [18, 0]], '#c9c4b4', 2); // prettier-ignore
        } else {
          R(g, -34, -34, 68, 28, ['#2f6a64', '#e0a83c', '#33506e'][i - 1], 3);
          for (let q = 0; q < 3; q++) R(g, -26 + q * 20, -28, 13, 11, '#ffe2a0', 1, 1.4);
        }
        for (const q of [-20, 20]) (dot(g, q, -2, 9, '#2a2420'), dot(g, q, -2, 3.4, '#d9b45e'));
        g.restore();
      }
      /* wool, for smoke */
      for (let i = 0; i < 4; i++) {
        const q = (m.t * 0.8 * (0.3 + v.s) + i / 4) % 1;
        dot(g, at + 8 - q * 70 * v.s, y - 58 - q * 34, 6 + q * 12, `rgba(240,236,224,${0.7 * (1 - q)})`);
      }
    },
    hear(m) {
      const v = m.v;
      v.r = (v.r ?? 0) + m.dt * (v.s ?? 1) * 3.2;
      const n = Math.floor(v.r);
      if (n !== v.n) {
        v.n = n;
        play(0.16, (d, t) => {
          for (const q of [0, 0.07]) A.nz(d, t + q, 0.018, 0.6, { f: 1500, q: 2 });
        });
      }
    },
  },
  barber: {
    sign: "Toivo's",
    line: 'haircuts   news   one fish',
    ink: '#f2ead6',
    skin: OLD,
    sleeve: { c: '#f2f0ea', ink: '#39423f' },
    where: [0.62, 0.42],
    paint(g) {
      shop(g, '#7a9a90', '#4a625c', [[500, 40, '#e9dfc8']]); // prettier-ignore
      /* a mirror opposite a mirror: the shop goes on for ever */
      for (let i = 0; i < 6; i++) {
        const k = 0.72 ** i;
        g.save();
        g.translate(300, 236);
        g.scale(k, k);
        g.translate(-300 + i * 6, -236);
        R(g, 60, 70, 480, 330, i % 2 ? '#8fb0a4' : '#a4c0b2', 10, 5);
        R(g, 74, 84, 452, 302, `rgba(20,40,40,${0.05 + i * 0.07})`, 6, 0);
        for (let q = 0; q < 6; q++) R(g, 92 + q * 34, 346, 20, 40, ['#4a90b0', '#c8502f', '#d9b45e'][q % 3], 5, 2.4);
        g.restore();
      }
      /* a fish with a story */
      S(g, [[640, 150], [700, 116], [790, 122], [838, 150], [876, 126], [870, 178], [836, 160], [780, 184], [700, 180]], '#6a8a5a', 3); // prettier-ignore
      dot(g, 676, 146, 5, '#efe4c6');
      R(g, 640, 196, 230, 12, '#7a4a28', 3, 2);
      boards(g, '#3f4a46');
      for (let i = 0; i < 4; i++) {
        const x = 700 + i * 52;
        R(g, x - 15, 590, 30, 60, ['#4a90b0', '#7fc0c8', '#c8502f', '#d9b45e'][i], 6);
        R(g, x - 7, 574, 14, 18, '#efe4c6', 2, 2);
      }
      /* the chair */
      R(g, 236, 560, 128, 24, '#c9c4b4', 4);
      R(g, 286, 584, 28, 90, '#aeb4b0', 0);
      S(g, [[206, 570], [214, 420], [250, 392], [350, 392], [386, 420], [394, 570]], '#8c2f2a', 3.4); // prettier-ignore
    },
    live(g, m) {
      const s = Math.sin,
        on = m.on,
        up = on < 0 ? 0 : smooth(0.6, 1.3, on) * (1 - smooth(4.6, 5.4, on)),
        look: P2 = [clamp((m.hand[0] - 300) / 300, -1, 1), clamp((m.hand[1] - 380) / 300, -1, 1)];
      /* a man in a striped sheet. He cannot say anything just now */
      g.save();
      g.translate(300, 0);
      S(g, [[-104, 640], [-92, 480], [-44, 424], [44, 424], [92, 480], [104, 640]], '#efeade', 3.4); // prettier-ignore
      for (let i = -3; i < 4; i++) line(g, [[i * 13, 432], [i * 29, 634]], 6, '#7f9db4', false); // prettier-ignore
      if (up > 0.02) {
        /* a hand comes out from under it, and it is only a small wave */
        g.save();
        g.translate(96, 520 - up * 60);
        g.rotate(0.24 * s(on * 6) * up);
        line(g, [[-14, 50], [0, 10], [4, -20]], 34, INK); // prettier-ignore
        line(g, [[-14, 50], [0, 10], [4, -20]], 28, OLD.c); // prettier-ignore
        for (let i = 0; i < 4; i++) {
          line(g, [[-8 + i * 9, -28], [-16 + i * 14, -64 + Math.abs(i - 1.5) * 6]], 13, INK); // prettier-ignore
          line(g, [[-8 + i * 9, -28], [-16 + i * 14, -64 + Math.abs(i - 1.5) * 6]], 9, OLD.c); // prettier-ignore
        }
        g.restore();
      }
      face(g, 0, 356, 0.72, {
        skin: TAN,
        mouth: 0,
        look: on < 0 ? [0, 0] : look,
        /* until something moves in front of the window he is asleep */
        blink: on < 0 ? 1 : Math.abs((on % 3.1) - 2.8) < 0.07 ? 1 : 0,
        wear: (g) => S(g, [[-58, 104], [-30, 92], [30, 92], [58, 104], [52, 128], [0, 140], [-52, 128]], '#f6f3ea', 3), // prettier-ignore
        hair: (g) => S(g, [[-66, 0], [-70, -52], [-30, -88], [30, -88], [70, -52], [66, 0], [0, -20]], '#6b5a48', 3), // prettier-ignore
        over: (g) => {
          // prettier-ignore
          S(g, [[-60, 26], [-70, 54], [-52, 88], [-20, 108], [16, 112], [50, 94], [70, 58], [62, 26], [30, 36], [0, 30], [-30, 36]], '#fbf8ef', 3);
          line(g, [[-22, 62], [0, 66], [22, 60]], 4, '#9c463c'); // prettier-ignore
          for (const [x, y, r] of [[-40, 60, 9], [34, 76, 11], [-12, 92, 8], [46, 50, 7]]) (dot(g, x, y, r, '#fff'), (g.lineWidth = 1.6), (g.strokeStyle = 'rgba(80,90,96,.4)'), g.stroke()); // prettier-ignore
        },
      });
      g.restore();
      /* the pole turns, and nobody has ever seen it arrive */
      const X = clamp(m.x0 + 22, 40, 400);
      g.save();
      R(g, X - 17, 60, 34, 250, '#f4efe2', 8, 3.4);
      box(g, X - 15, 76, 30, 218, 4);
      g.clip();
      for (let i = -2; i < 12; i++) {
        const y = 60 + ((i * 44 + m.t * 34) % 440);
        Q(g, [[X - 18, y + 22], [X + 18, y], [X + 18, y + 14], [X - 18, y + 36]], i % 2 ? '#b8412f' : '#33506e', 0); // prettier-ignore
      }
      g.restore();
    },
    when: 1,
  },
  bakery: {
    sign: 'Bay Bakery',
    line: 'since the old town   still warm',
    ink: '#f7dfa6',
    skin: OLD,
    sleeve: { c: '#f2ecdc', ink: '#4a4234' },
    where: [0.44, 0.38],
    paint(g) {
      shop(g, '#a8703f', '#6a4426', [[250, 60, '#efe4c6'], [750, 60, '#efe4c6']]); // prettier-ignore
      /* the oven at the back */
      R(g, 610, 190, 320, 240, '#7a3a28', 8, 4);
      for (let j = 0; j < 6; j++)
        for (let i = 0; i < 6; i++) R(g, 614 + i * 54 - (j % 2) * 20, 196 + j * 39, 50, 35, ['#8c4530', '#9a5038', '#7f3d2a'][(i + j) % 3], 2, 1.4);
      Q(g, [[690, 420], [690, 320], [730, 280], [810, 280], [850, 320], [850, 420]], '#1a0d08', 4); // prettier-ignore
      light(g, 770, 380, 210, '255,140,50', 0.9);
      R(g, -200, 236, 700, 9, '#d9b274', 0, 2);
      R(g, -200, 350, 700, 9, '#d9b274', 0, 2);
      for (let i = 0; i < 7; i++) {
        const x = 34 + i * 72;
        S(g, [[x - 34, 234], [x - 32, 206], [x, 192], [x + 32, 206], [x + 34, 234]], ['#c98a45', '#b8742f', '#d9a05a'][i % 3], 2.6); // prettier-ignore
        S(g, [[x - 26, 348], [x - 24, 288], [x, 274], [x + 24, 288], [x + 26, 348]], ['#d9a05a', '#a8622c', '#c98a45'][i % 3], 2.6); // prettier-ignore
        for (let q = 0; q < 3; q++) line(g, [[x - 14, 292 + q * 16], [x + 14, 286 + q * 16]], 4, '#7a4420'); // prettier-ignore
      }
      R(g, -200, 440, 1400, 30, '#efe4c6', 4);
      boards(g, '#efe4c6', 566);
      /* what is left at this time of the day */
      const loaf = (x: number, y: number, k: number, c: string) => {
        under(g, x, y + 8, 74 * k);
        S(g, [[x - 72 * k, y], [x - 64 * k, y - 38 * k], [x, y - 54 * k], [x + 64 * k, y - 38 * k], [x + 72 * k, y], [x, y + 9 * k]], c, 3.2); // prettier-ignore
        for (let i = -1; i < 2; i++) line(g, [[x + i * 32 * k - 9, y - 40 * k], [x + i * 32 * k + 11, y - 16 * k]], 6 * k, '#f2d49a'); // prettier-ignore
      };
      loaf(150, 640, 1.1, '#b8742f');
      loaf(860, 650, 1.2, '#c98a45');
      for (let i = 0; i < 5; i++) S(g, [[320 + i * 62, 652], [328 + i * 62, 626], [350 + i * 62, 620], [372 + i * 62, 628], [376 + i * 62, 652]], i % 2 ? '#d9a05a' : '#c98a45'); // prettier-ignore
    },
    live(g, m) {
      const on = m.on,
        s = Math.sin;
      if (on < 0) return;
      /* two hands in flour put down a tray: they have just come out */
      const k = smooth(0, 0.8, on),
        w = clamp((m.x0 + m.x1) / 2 + (m.x1 - m.x0) * 0.24, 420, 780),
        y = lerp(760, 628, k),
        back = smooth(1.1, 1.9, on);
      R(g, w - 108, y - 6, 216, 16, '#5a5a56', 3);
      for (let i = 0; i < 6; i++) S(g, [[w - 100 + i * 34, y - 4], [w - 98 + i * 34, y - 30], [w - 84 + i * 34, y - 38], [w - 70 + i * 34, y - 30], [w - 68 + i * 34, y - 4]], i % 2 ? '#e0a458' : '#d3923f'); // prettier-ignore
      if (back < 1)
        for (const q of [-1, 1]) {
          g.save();
          g.translate(w + q * 112, y + back * 120);
          line(g, [[q * 60, 70], [q * 24, 14], [0, 2]], 36, INK); // prettier-ignore
          line(g, [[q * 60, 70], [q * 24, 14], [0, 2]], 30, '#f0d9c6'); // prettier-ignore
          for (let i = 0; i < 4; i++) line(g, [[0, -4 + i * 6], [-q * 22, -8 + i * 6]], 9, '#f4e6d6'); // prettier-ignore
          g.restore();
        }
      /* and the glass goes white over them */
      const f = smooth(1, 3.2, on) * (1 - smooth(9, 14, on));
      for (let i = 0; i < 7; i++) {
        const q = (m.t * 0.22 + i / 7) % 1;
        light(g, w - 90 + i * 30 + 16 * s(m.t + i * 2), y - 40 - q * 170, 44 + q * 60, '250,246,236', 0.3 * k * (1 - q));
      }
      light(g, w, 520, 210, '244,244,236', 0.5 * f);
    },
    when: 2,
  },
  arcade: {
    sign: 'Quarter Moon',
    line: 'arcade   snacks   no running',
    ink: '#ffd05a',
    skin: { c: '#b98562', sh: '#8c5f42', hi: '#d2a17e', ink: '#3b2216', nail: '#d6a78a' },
    sleeve: { c: '#22305a', ink: '#0c1226' },
    where: [0.4, 0.4],
    paint(g) {
      shop(g, '#2a2350', '#17132c', []);
      for (let i = 0; i < 7; i++) cabinet(g, -40 + i * 176, i);
      /* a quarter of a moon, in glass tube, on two chains */
      for (const q of [-14, 18]) line(g, [[200 + q, -100], [200 + q, 112]], 2.4, '#0e0b18', false); // prettier-ignore
      light(g, 200, 140, 210, '255,190,80', 0.55);
      g.save();
      g.translate(200, 146);
      g.shadowColor = '#ffb53a';
      g.shadowBlur = 30;
      g.lineWidth = 8;
      g.strokeStyle = '#ffe9a8';
      g.lineJoin = 'round';
      g.beginPath();
      g.arc(0, 0, 40, 0.9, 4.6);
      g.quadraticCurveTo(-28, -6, 25, 31);
      g.closePath();
      g.stroke();
      g.stroke();
      g.restore();
      boards(g, '#32264a');
    },
    live(g, m) {
      for (let i = 0; i < 7; i++) attract(g, -40 + i * 176, i, m.t + i * 1.7);
      /* what the machines took today, ten in a pile, until somebody bumps the shelf */
      const on = m.on,
        L = m.x0 + 46,
        n = Math.round(clamp((m.x1 - m.x0) * 0.4, 130, 420) / 42),
        X = L + (n - 1) * 42,
        Y = 656,
        lean = on < 0 ? 0 : smooth(0, 0.34, on);
      for (let i = 0; i < n; i++) {
        const x = L + i * 42,
          last = i === n - 1,
          N = last && on > 0.34 ? 3 : 10;
        under(g, x + 4, Y + 1, 21);
        for (let j = 0; j < N; j++) coin(g, x + (j % 3) * 0.8 + (last ? lean * j * j * 0.42 : 0), Y - j * 5.4, 0, 0, last ? lean * 0.02 * j : 0);
      }
      if (on <= 0.34) return;
      const u = on - 0.34,
        s = Math.sin;
      for (let j = 0; j < 7; j++) {
        const q = u - j * 0.045;
        if (q < 0) continue;
        const x1 = Math.min(X + 58 + ((j * 53) % 170), m.x1 - 26),
          y1 = Y + ((j * 7) % 13) - 3;
        if (j === 6) {
          /* one runs away on its edge */
          const x = X + 30 + 250 * u;
          if (x < m.x1 + 30) coin(g, x, Y - 4 - Math.abs(s(clamp(u * 2.4) * PI)) * 24, 0.35, 1, u * 7);
        } else if (j === 3) {
          /* and one turns, and turns, and cannot make up its mind */
          const k = clamp(q / 6.2),
            phase = 5 * q + 0.62 * q * q * q * 0.36,
            a = (1 - k ** 1.5) * (k < 1 ? 1 : 0),
            x = lerp(X + 40, Math.min(X + 118, m.x1 - 40), clamp(q * 1.6)) + 9 * s(q * 1.1) * (1 - k);
          coin(g, x, Y + 4, phase, a, 0.2 * s(phase) * a * k);
        } else {
          const k = clamp(q / (0.42 + j * 0.05));
          coin(g, lerp(X + 20, x1, k), lerp(Y - 54 + j * 5, y1, k * k) - s(k * PI) * 34, q * 15, k < 1 ? 0.8 : 0);
        }
      }
    },
    hear(m) {
      const v = m.v,
        clink = (a: number, f = 1) =>
          play(a, (d, t) => {
            for (const [q, l] of [[4100, 0.12], [6350, 0.07], [9200, 0.04]]) A.osc(d, t, q * f, l, 0.16, { w: 'sine' }); // prettier-ignore
            A.nz(d, t, 0.01, 0.3, { f: 5200 * f, q: 1 });
          });
      if (m.on < 0) return;
      const n = Math.floor(clamp((m.on - 0.4) / 0.09, 0, 8));
      if (n !== (v.n ?? 0)) {
        v.n = n;
        clink(0.5 - n * 0.03, 0.85 + ((n * 37) % 10) * 0.03);
      }
      const q = m.on - 0.34 - 3 * 0.045;
      if (q > 0.6 && q < 6.2) {
        const h = Math.floor((5 * q + 0.2232 * q * q * q) / PI);
        if (h !== v.h) {
          v.h = h;
          clink(0.2 * (1 - q / 7), 0.62 + 0.05 * (h % 2));
        }
      }
      once(m, 'flat', 6.68, () => clink(0.3, 0.5));
    },
  },
  lanes: {
    sign: 'Marrow Lanes',
    line: 'bowling   socks please',
    ink: '#ffcf7a',
    skin: { c: '#b98a66', sh: '#8f6346', hi: '#d3a783', ink: '#3f2619', nail: '#c9505a' },
    sleeve: { c: '#8a2f3a', stripes: ['#e0a83a', '#e0a83a', '#e0a83a'], ink: '#2c0f14' },
    where: [0.4, 0.39],
    paint(g) {
      shop(g, '#33506e', '#23405e', [[190, 40, '#e0a83a'], [420, 40, '#e0a83a']]); // prettier-ignore
      /* shoes that a hundred people have had on */
      R(g, 30, 160, 320, 268, '#6a4630', 4, 4);
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 5; i++) {
          const x = 38 + i * 62,
            y = 168 + j * 65;
          R(g, x, y, 56, 58, '#2a1a12', 2, 1.6);
          if ((i * 3 + j * 5) % 7 === 2) continue;
          for (const q of [-1, 1]) {
            const c = (i + j) % 2 ? '#b8412f' : '#33506e';
            S(g, [[x + 28 + q * 12 - 9, y + 54], [x + 28 + q * 12 - 10, y + 34], [x + 28 + q * 12, y + 26], [x + 28 + q * 12 + 10, y + 34], [x + 28 + q * 12 + 9, y + 54]], q > 0 ? c : '#efe4c6', 1.8); // prettier-ignore
            line(g, [[x + 28 + q * 12, y + 29], [x + 28 + q * 12, y + 46]], 3, q > 0 ? '#efe4c6' : c, false); // prettier-ignore
          }
        }
      Q(g, [[-60, 452], [372, 452], [388, 478], [-60, 478]], '#a8703f'); // prettier-ignore
      Q(g, [[-60, 478], [380, 478], [380, 640], [-60, 640]], '#7a4a2c'); // prettier-ignore
      /* four of the six, running away from you */
      Q(g, [[392, 582], [628, 318], [860, 318], [1130, 582]], '#241a16', 0); // prettier-ignore
      for (let i = 0; i < 4; i++) {
        const [a, w, y] = lane(i, 0),
          [b, z, h] = lane(i, 1);
        Q(g, [[a - w, y], [b - z, h], [b + z, h], [a + w, y]], i % 2 ? '#d8a868' : '#cf9a58', 2); // prettier-ignore
        for (const q of [-0.5, 0, 0.5]) line(g, [[a + w * q, y], [b + z * q, h]], 1.2, 'rgba(90,50,20,.35)', false); // prettier-ignore
        const e = g.createLinearGradient(0, 318, 0, 500);
        e.addColorStop(0, 'rgba(255,240,206,.5)');
        e.addColorStop(1, 'rgba(255,240,206,0)');
        g.fillStyle = e;
        g.beginPath();
        g.moveTo(b - z * 0.6, h);
        g.lineTo(b + z * 0.6, h);
        g.lineTo(lerp(b, a, 0.5) + 12, 470);
        g.lineTo(lerp(b, a, 0.5) - 12, 470);
        g.fill();
      }
      /* the end of the hall: a lake, somebody's idea of one */
      R(g, 604, 176, 280, 100, '#33587c', 2, 3);
      g.save();
      box(g, 606, 178, 276, 96);
      g.clip();
      dot(g, 838, 204, 13, '#f0dfb4');
      Q(g, [[600, 246], [652, 214], [700, 236], [760, 202], [820, 232], [890, 214], [890, 280], [600, 280]], '#2f6a5a', 0); // prettier-ignore
      R(g, 600, 246, 290, 40, '#7fb8ae', 0, 0);
      for (let i = 0; i < 5; i++) line(g, [[612 + i * 54, 256 + (i % 2) * 8], [646 + i * 54, 256 + (i % 2) * 8]], 2, '#cfe4dc', false); // prettier-ignore
      g.restore();
      R(g, 604, 276, 280, 42, '#15110f', 0, 0);
      light(g, 744, 300, 230, '255,236,196', 0.5);
      boards(g, '#4a2f1f', 604);
    },
    /* lane three */
    when: 1,
    live(g, m) {
      const on = m.on,
        s = Math.sin,
        T = 1.75;
      for (let i = 0; i < 4; i++) {
        const [x, w, y] = lane(i, 1);
        let j = 0;
        for (let r = 3; r >= 0; r--)
          for (let c = 0; c <= r; c++, j++) {
            const X = x + ((c - r / 2) * w * 1.7) / 3.6,
              Y = y + 2 + (3 - r) * 2.4;
            if (i !== 2 || on < T) {
              pin(g, X, Y, 0.72);
              continue;
            }
            const u = on - T;
            if (j === 3) {
              /* it wobbles. It stands. It thinks about it */
              const a = 0.42 * Math.exp(-u * 0.8) * s(u * 8.5),
                f = smooth(5.2, 5.7, u);
              if (u < 7) pin(g, X + f * 6, Y, 0.72, lerp(a, 1.5, f * f));
            } else if (u < 0.75)
              pin(g, X + (((j * 37) % 21) - 10) * u * 4.6, Y - (18 + ((j * 53) % 30)) * u * 2.6 + 130 * u * u, 0.72, (((j * 29) % 17) - 8) * u * 1.1);
          }
      }
      if (on >= 0 && on < T) {
        const k = 1 - (1 - on / T) ** 1.25,
          [x, , y] = lane(2, k),
          r = lerp(24, 7.5, 1 - (1 - k) ** 2.2);
        ball(g, x + 14 * s(k * 2.6) * (1 - k), y - r, r, '#8c2f3a', on * 11);
      }
      /* and here is the rack where they come back: they roll in from the right, and the last one has a name on it */
      const y = 646,
        r = 34,
        end = m.x0 + 18,
        rest = end + 7 * r + 6,
        go = 5.4;
      R(g, end - 12, y + r - 9, m.x1 + 60 - end, 14, '#2a2420', 4, 3);
      R(g, end - 12, y - 14, 14, 62, '#2a2420', 3, 3);
      const D = m.x1 + 60 - rest,
        hit = go + 1.35,
        k = clamp((on - go) / 1.35),
        kick = on > hit ? Math.exp(-(on - hit) * 5) * Math.abs(s((on - hit) * 9)) * 12 : 0;
      ['#2a4468', '#1f1c20', '#a8622c'].forEach((c, i) => ball(g, end + r + 2 + i * 2 * r + (i === 2 ? kick * 0.3 : 0), y, r, c, [0.7, -1.1, 2.2][i])); // prettier-ignore
      if (on > go) {
        const x = rest + D * (1 - k) + kick,
          /* heavier on one side: it rocks until her name is the right way up */
          turn = (1 - k) * (D / r) + (k < 1 ? 0 : 0.5 * Math.exp(-(on - hit) * 1.3) * s((on - hit) * 5));
        ball(g, x, y, r, '#8c2f3a', turn, 'DOT');
      }
    },
    hear(m) {
      const roll = (sec: number, a: number) =>
          play(a, (d, t) => {
            A.nz(d, t, sec, 0.5, { k: 'pink', f: 150, to: 230, q: 0.8, a: 0.2 });
            A.osc(d, t, 58, sec, 0.22, { w: 'triangle', to: 66 });
          }),
        clack = (a: number, f = 1) =>
          play(a, (d, t) => {
            A.osc(d, t, 520 * f, 0.07, 0.5, { w: 'triangle', to: 300 * f });
            A.nz(d, t, 0.02, 0.5, { f: 1500 * f, q: 1.4 });
          });
      once(m, 'a', 0, () => roll(1.8, 0.4));
      once(m, 'b', 1.75, () => {
        for (let i = 0; i < 9; i++)
          play(0.42, (d, t) => {
            const q = i * 0.03 + Math.random() * 0.06;
            A.osc(d, t + q, 760 + Math.random() * 620, 0.1, 0.34, { w: 'triangle', to: 420 });
            A.nz(d, t + q, 0.03, 0.4, { f: 2100 + Math.random() * 900, q: 1.2 });
          });
      });
      /* the last one */
      once(m, 'c', 1.75 + 5.65, () => clack(0.4, 1.7));
      once(m, 'd', 5.4, () => roll(1.4, 0.6));
      once(m, 'e', 6.75, () => (clack(0.7), clack(0.4, 0.8)));
    },
    shake: (m) => (m.on > 5.4 && m.on < 6.75 ? 0.5 : m.on > 6.75 && m.on < 6.95 ? 1.6 : 0),
  },
  cleaners: {
    sign: 'Ideal Cleaners',
    line: 'we keep it till you come',
    ink: '#f2ead6',
    skin: { c: '#e8bd9e', sh: '#bf9074', hi: '#f6d8c0', ink: '#52352a', nail: '#efcdb8' },
    sleeve: { c: '#a9cdbd', stripes: ['#5f8a7a'], ink: '#2c4038' },
    where: [0.58, 0.4],
    paint(g) {
      shop(g, '#7fa59c', '#4a7a74', []);
      /* parcels in brown paper, and a string round each */
      for (let j = 0; j < 2; j++) {
        R(g, -200, 364 + j * 84, 700, 9, '#5a4030', 0, 2);
        for (let i = 0; i < 9; i++) {
          const h = 40 + ((i * 7 + j * 5) % 4) * 7,
            x = -160 + i * 72;
          R(g, x, 364 + j * 84 - h, 62, h, i % 3 ? '#b88f5a' : '#c9a270', 2, 2.4);
          line(g, [[x + 22, 364 + j * 84 - h], [x + 22, 364 + j * 84]], 2, '#f2ead6', false); // prettier-ignore
          line(g, [[x, 364 + j * 84 - h * 0.5], [x + 62, 364 + j * 84 - h * 0.5]], 2, '#f2ead6', false); // prettier-ignore
        }
      }
      /* the counter, and a bell on it that nobody has to ring today */
      Q(g, [[-60, 486], [1160, 486], [1160, 508], [-60, 508]], '#efe8d6'); // prettier-ignore
      Q(g, [[-60, 508], [1160, 508], [1160, 616], [-60, 616]], '#5f938c'); // prettier-ignore
      S(g, [[396, 484], [402, 464], [422, 457], [442, 464], [448, 484]], '#d9b45e', 2.6); // prettier-ignore
      dot(g, 422, 454, 5, '#8a6a2a');
      boards(g, '#4a7a74', 602);
      under(g, 150, 676, 106);
      Q(g, [[52, 578], [246, 572], [250, 666], [48, 670]], '#efe4c6'); // prettier-ignore
      g.save();
      g.translate(149, 621);
      g.rotate(-0.02);
      g.fillStyle = '#2a2217';
      g.textAlign = 'center';
      g.font = `400 27px ${FONT.cap}`;
      g.fillText('Steam trouble', 0, -7, 180);
      g.font = `600 24px ${FONT.ov}`;
      g.fillText('open Thursday', 0, 24, 180);
      g.restore();
    },
    when: 2,
    live(g, m) {
      const on = m.on,
        v = m.v,
        s = Math.sin,
        W = 1290,
        n = 10;
      /* the rail goes round by itself: that is the trouble with the steam */
      const go = on < 0 ? 0 : smooth(0.1, 0.9, on) * (1 - smooth(6.2, 6.5, on));
      v.x = (v.x ?? 0) + m.dt * 118 * go;
      v.a = damp(v.a ?? 0, go * 0.09, 3, m.dt);
      if (on > 6.35) v.stop = (v.stop ?? 0) + m.dt;
      const jerk = v.stop ? -0.34 * Math.exp(-v.stop * 1.1) * s(v.stop * 6.2 + 0.2) : 0;
      R(g, -200, 106, 1400, 11, '#8a9490', 5, 2.6);
      for (let i = 0; i < n; i++) {
        const x = ((((i * W) / n + v.x) % W) + W) % W - 130; // prettier-ignore
        if (x < m.x0 - 110 || x > m.x1 + 110) continue;
        const [L, wear] = WEAR[(i * 5 + 1) % 6];
        g.save();
        g.translate(x, 114);
        g.scale(0.92, 0.92);
        g.rotate(v.a + 0.016 * s(m.t * 1.3 + i) + jerk * (0.7 + ((i * 7) % 5) * 0.1) + go * 0.03 * s(m.t * 9 + i * 2));
        hanger(g);
        wear(g);
        /* under plastic */
        const w = L > 200 ? 78 : 64;
        Q(g, [[-15, 18], [15, 18], [60, 42], [w, L + 8], [-w, L + 8], [-60, 42]], 'rgba(232,244,244,.2)', 1.2); // prettier-ignore
        line(g, [[-50, 58], [-w * 0.82, L - 8]], 4, 'rgba(255,255,255,.4)', false); // prettier-ignore
        g.restore();
      }
      /* one hangs in front, pressed, on a hook of its own. It does not move at all */
      const x = clamp(m.x1 - 118, 690, 880),
        c = '#b8322a',
        d = '#8e231e';
      line(g, [[x, -100], [x, 170]], 3, '#5a5f5c', false); // prettier-ignore
      light(g, x, 330, 250, '255,214,150', 0.3);
      g.save();
      g.translate(x, 170);
      g.scale(1.32, 1.32);
      hanger(g);
      for (const q of [-1, 1]) Q(g, [[q * 30, 30], [q * 46, 40], [q * 63, 138], [q * 45, 143], [q * 34, 84]], c, 2.8); // prettier-ignore
      Q(g, [[-16, 24], [16, 24], [44, 38], [38, 78], [42, 112], [57, 240], [28, 247], [-28, 247], [-57, 240], [-42, 112], [-38, 78], [-44, 38]], c, 2.8); // prettier-ignore
      Q(g, [[2, 60], [30, 52], [36, 80], [40, 112], [55, 239], [28, 245], [2, 245]], 'rgba(90,10,10,.22)', 0); // prettier-ignore
      Q(g, [[-16, 24], [0, 62], [-25, 72], [-34, 36]], d, 2.4); // prettier-ignore
      Q(g, [[16, 24], [0, 62], [25, 72], [34, 36]], d, 2.4); // prettier-ignore
      line(g, [[0, 62], [0, 246]], 2.4, INK, false); // prettier-ignore
      for (let i = 0; i < 4; i++) (dot(g, 10, 88 + i * 30, 5.4, '#2a1210'), dot(g, 9, 87 + i * 30, 1.8, '#8a6a5a'));
      for (const q of [-1, 1]) Q(g, [[q * 18, 166], [q * 42, 162], [q * 43, 172], [q * 19, 176]], d, 2.2); // prettier-ignore
      line(g, [[-54, 140], [-52, 160]], 1.6, '#efe4c6', false); // prettier-ignore
      g.translate(-56, 172);
      g.rotate(-0.06);
      R(g, -42, -12, 84, 30, '#efe4c6', 3, 2.2);
      g.fillStyle = '#2a2217';
      g.font = `700 20px ${FONT.type}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('No. 413', 0, 4);
      g.restore();
    },
    hear(m) {
      const v = m.v;
      once(m, 'hum', 0.1, () =>
        play(0.3, (d, t) => {
          A.nz(d, t, 0.05, 0.5, { f: 900, q: 1 });
          A.osc(d, t + 0.04, 118, 6.3, 0.12, { w: 'triangle', a: 0.5, hold: true });
          A.nz(d, t + 0.04, 6.3, 0.07, { k: 'pink', f: 420, q: 0.8, a: 0.6 });
        }),
      );
      const n = Math.floor((v.x ?? 0) / 63);
      if (n !== (v.n ?? 0)) {
        v.n = n;
        play(0.16, (d, t) => {
          A.osc(d, t, 2300 + (n % 3) * 240, 0.05, 0.2, { w: 'triangle' });
          A.nz(d, t, 0.012, 0.4, { f: 3400, q: 2 });
        });
      }
      once(m, 'halt', 6.4, () =>
        play(0.5, (d, t) => {
          A.osc(d, t, 160, 0.12, 0.4, { to: 70 });
          for (let i = 0; i < 6; i++) A.nz(d, t + 0.02 + i * 0.05 + i * i * 0.012, 0.014, 0.3 - i * 0.03, { f: 3000 + i * 160, q: 2 });
        }),
      );
    },
    shake: (m) => (m.on > 6.35 && m.on < 6.6 ? 1.2 : 0),
  },
  /** any other shop: nobody is in. `new Poster({ at: 'out', sign: 'Drugstore', line: 'since 1909' })` */
  out: {
    sign: '',
    line: '',
    ink: '#ffe2a8',
    skin: OLD,
    sleeve: { c: '#dfe6e8', ink: '#39434a' },
    where: null,
    paint(g) {
      shop(g, '#6a7466', '#454f48', []);
      /* a blind, let down in a hurry: one side is lower */
      for (let i = 0; i < 9; i++) Q(g, [[-300, 60 + i * 15], [1300, 72 + i * 15 + i * 2.4], [1300, 84 + i * 15 + i * 2.4], [-300, 70 + i * 15]], i % 2 ? '#cfc6ac' : '#c2b89c', 1.4); // prettier-ignore
      for (const x of [130, 520, 910]) line(g, [[x, 40], [x, 204 + x * 0.03]], 2.4, '#8a8068', false); // prettier-ignore
      line(g, [[966, 40], [970, 330]], 2.4, '#8a8068'); // prettier-ignore
      dot(g, 970, 338, 7, '#8a8068');
      /* where the coat was */
      R(g, 700, 262, 250, 14, '#5a4030', 3, 2.4);
      for (let i = 0; i < 4; i++) (line(g, [[730 + i * 62, 272], [730 + i * 62, 290], [742 + i * 62, 296]], 4, '#2a2420'), dot(g, 730 + i * 62, 269, 4, '#d9b45e')); // prettier-ignore
      for (const [x, y, l] of [
        [788, 292, 104],
        [808, 290, 78],
      ]) {
        Q(g, [[x - 11, y], [x + 11, y], [x + 13, y + l], [x - 12, y + l]], '#a8553a', 2.2); // prettier-ignore
        for (let i = 0; i < 3; i++) line(g, [[x - 11, y + l - 34 + i * 10], [x + 12, y + l - 34 + i * 10]], 3, '#e4d3a8', false); // prettier-ignore
        for (let i = 0; i < 5; i++) line(g, [[x - 10 + i * 5.4, y + l], [x - 11 + i * 5.8, y + l + 11]], 1.8, '#a8553a', false); // prettier-ignore
      }
      /* a counter, a stool pushed back, a mug that is still hot, a flashlight's empty hook */
      Q(g, [[-60, 470], [1160, 470], [1160, 494], [-60, 494]], '#8a6040'); // prettier-ignore
      Q(g, [[-60, 494], [1160, 494], [1160, 612], [-60, 612]], '#5f4632'); // prettier-ignore
      for (let i = 0; i < 9; i++) line(g, [[-40 + i * 140, 496], [-40 + i * 140, 610]], 2, 'rgba(20,10,6,.5)', false); // prettier-ignore
      R(g, 590, 432, 34, 38, '#efe4c6', 5);
      line(g, [[624, 440], [638, 446], [624, 460]], 4, '#efe4c6'); // prettier-ignore
      R(g, 400, 402, 110, 68, '#4a5a58', 6);
      R(g, 414, 380, 82, 30, '#39474a', 4);
      R(g, 422, 387, 66, 16, '#c9d8c4', 2, 1.6);
      for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) dot(g, 417 + i * 15, 424 + j * 15, 5, '#e4dcc8');
      boards(g, '#4a3a2c', 602);
      g.save();
      g.translate(858, 560);
      g.rotate(0.16);
      R(g, -46, -10, 92, 18, '#8c3526', 8);
      for (const q of [-1, 1]) line(g, [[q * 34, 8], [q * 46, 112]], 7, '#3a2a20', false); // prettier-ignore
      line(g, [[-40, 62], [40, 62]], 5, '#3a2a20', false); // prettier-ignore
      g.restore();
    },
    when: 1,
    live(g, m) {
      const on = m.on,
        s = Math.sin,
        small = m.x1 - m.x0 < 640;
      /* somebody was here a minute ago */
      for (let i = 0; i < 3; i++) {
        const q = (m.t * 0.33 + i / 3) % 1;
        line(g, [[602 + i * 5, 426 - q * 46], [597 + i * 5 + 7 * s(m.t * 2 + i), 412 - q * 46], [604 + i * 5, 396 - q * 50]], 3.4, `rgba(244,240,228,${0.5 * s(q * PI)})`); // prettier-ignore
      }
      /* the card in the window says one thing until the wind turns it round */
      const u = Math.max(0, on),
        a = on < 0 ? 0.05 * s(m.t * 1.1) : PI * (1 - Math.exp(-u * 1.05) * Math.cos(u * 3.3) * (1 - smooth(6, 9, u))),
        X = small ? m.x0 + 92 : 158,
        Y = small ? 590 : 330,
        c = Math.cos(a),
        w = small ? 128 : 196,
        h = small ? 78 : 118;
      dot(g, X, Y - h * 0.5 - 62, 12, 'rgba(220,230,226,.55)');
      dot(g, X, Y - h * 0.5 - 62, 5, '#5a6460');
      line(g, [[X, Y - h * 0.5 - 60], [X - w * 0.36 * c, Y - h * 0.5]], 2, '#e4dcc8', false); // prettier-ignore
      line(g, [[X, Y - h * 0.5 - 60], [X + w * 0.36 * c, Y - h * 0.5]], 2, '#e4dcc8', false); // prettier-ignore
      g.save();
      g.translate(X, Y);
      g.scale(Math.max(0.03, Math.abs(c)), 1);
      R(g, -w / 2, -h / 2, w, h, c > 0 ? '#8c3526' : '#c9b48a', 5, 3);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      if (c > 0) {
        box(g, -w / 2 + 8, -h / 2 + 8, w - 16, h - 16, 3);
        g.lineWidth = 2.4;
        g.strokeStyle = '#f6e3ba';
        g.stroke();
        g.fillStyle = '#f6e3ba';
        g.font = `400 ${h * 0.44}px ${FONT.cap}`;
        g.fillText('Open', 0, 2);
      } else {
        g.fillStyle = '#2a2217';
        g.font = `400 ${h * 0.27}px ${FONT.pen}`;
        g.fillText('Out looking.', 0, -h * 0.17, w - 18);
        g.fillText('Come in.', 0, h * 0.2, w - 18);
      }
      g.restore();
    },
    /* each time it swings through, an edge of it knocks on the glass */
    hear(m) {
      if (m.on < 0 || m.on > 5) return;
      const a = 1 - Math.exp(-m.on * 1.05) * Math.cos(m.on * 3.3),
        n = Math.round(a * 1.5);
      if (n !== m.v.n) {
        m.v.n = n;
        play(0.34 * Math.exp(-m.on * 0.5), (d, t) => {
          A.nz(d, t, 0.02, 0.5, { f: 1900, q: 1.6 });
          A.osc(d, t, 410, 0.05, 0.25, { w: 'triangle', to: 330 });
        });
      }
    },
  },
};
