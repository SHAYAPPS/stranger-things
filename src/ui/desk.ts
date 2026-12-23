// What the shoebox is made of, painted once and then left alone: a desk under a lamp, cardboard, tissue paper, a cloth, a tin, cassettes, pencil lines.
// Sizes are in pixels of the glass; whoever calls has scaled the canvas already. Nothing in here moves.
import { canvas, clamp, lerp, noise2, rng, TAU, type RNG } from '../core/util';
import { marker, tape } from './print';
export type G = CanvasRenderingContext2D;
export const INK = '#2b2420',
  PENCIL = 'rgba(70,64,60,.62)',
  BRICK = '#b5482a',
  TEAL = '#3f6e6a';
export const dpr = () => Math.min(2, Math.max(1, devicePixelRatio || 1));
/** a canvas that is `w` by `h` on the glass and as sharp as the glass is */
export function sheet(w: number, h: number, f?: (g: G) => void, k = dpr()): HTMLCanvasElement {
  const [c, g] = canvas(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)));
  c.style.width = w + 'px';
  c.style.height = h + 'px';
  g.scale(c.width / w, c.height / h);
  f?.(g);
  return c;
}
const rr = (g: G, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
};
const poly = (g: G, p: number[][]) => {
  g.beginPath();
  p.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
  g.closePath();
};
const under = (g: G, c: string, blur: number, x: number, y: number, f: () => void) => {
  g.save();
  g.shadowColor = c;
  g.shadowBlur = blur * (g.getTransform().a || 1);
  g.shadowOffsetX = x * (g.getTransform().a || 1);
  g.shadowOffsetY = y * (g.getTransform().a || 1);
  f();
  g.restore();
};

// ---------------------------------------------------------------- light
/** the desk lamp: where it hangs, and how far its light goes */
export interface Lamp {
  x: number;
  y: number;
  r: number;
}
/** how much of the light gets here, 0 to 1 */
export const lightAt = (l: Lamp, x: number, y: number) => {
  const d = Math.hypot(x - l.x, y - l.y) / l.r;
  return clamp(1.08 / (1 + d * d * 1.05));
};
/** which way a shadow falls here, for something `z` high */
export const shade = (l: Lamp, x: number, y: number, z = 6): [number, number] => {
  const dx = x - l.x,
    dy = y - l.y,
    d = Math.hypot(dx, dy) || 1,
    k = z * (0.45 + 0.9 * clamp(d / l.r));
  return [(dx / d) * k, (dy / d) * k];
};
/** lay the lamp's light over a whole painting */
export function lightAll(g: G, l: Lamp, x: number, y: number, w: number, h: number) {
  const R = l.r * 2.3,
    q = g.createRadialGradient(l.x, l.y, 0, l.x, l.y, R),
    n = 14;
  for (let i = 0; i <= n; i++) {
    const k = lightAt(l, l.x + (R * i) / n, l.y);
    q.addColorStop(i / n, `rgb(${lerp(34, 255, k)},${lerp(24, 243, k)},${lerp(26, 220, k)})`);
  }
  g.save();
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = q;
  g.fillRect(x, y, w, h);
  const s = g.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r * 1.1);
  s.addColorStop(0, 'rgba(255,196,120,.34)');
  s.addColorStop(0.5, 'rgba(255,180,100,.13)');
  s.addColorStop(1, 'rgba(255,170,90,0)');
  g.globalCompositeOperation = 'soft-light';
  g.fillStyle = s;
  g.fillRect(x, y, w, h);
  g.restore();
}
/** the same light on one small thing that lies at x, y: darken what is already painted, and nothing around it */
export function lightOn(g: G, l: Lamp, x: number, y: number, w: number, h: number) {
  const k = lightAt(l, x, y);
  g.save();
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = `rgba(30,17,12,${(1 - k) * 0.82})`;
  g.fillRect(-w, -h, w * 3, h * 3);
  g.restore();
}

// ---------------------------------------------------------------- wood, board, paper, cloth
export function wood(g: G, w: number, h: number, seed = 3) {
  const R = rng(seed);
  g.fillStyle = '#7a4d2e';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 12; i++) {
    const y = R() * h,
      t = 40 + R() * 150,
      q = g.createLinearGradient(0, y, 0, y + t),
      c = R() < 0.55 ? '42,20,8' : '196,128,70';
    q.addColorStop(0, `rgba(${c},0)`);
    q.addColorStop(0.5, `rgba(${c},${0.1 + R() * 0.14})`);
    q.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = q;
    g.fillRect(0, y, w, t);
  }
  g.lineCap = 'round';
  for (let y = -70; y < h + 70; y += 2.6) {
    const d = R() < 0.6;
    g.strokeStyle = d ? `rgba(36,17,7,${0.05 + R() * 0.16})` : `rgba(236,172,106,${0.03 + R() * 0.1})`;
    g.lineWidth = 0.5 + R() * 1.6;
    g.beginPath();
    for (let x = -30; x <= w + 40; x += 34) {
      const q = y + 58 * (noise2(x * 0.0016 + 3, y * 0.005 + 9) - 0.5) + 7 * (noise2(x * 0.008, y * 0.06) - 0.5);
      x < -29 ? g.moveTo(x, q) : g.lineTo(x, q);
    }
    g.stroke();
  }
  for (let i = 0; i < (w * h) / 900; i++) {
    g.fillStyle = `rgba(28,12,4,${0.1 + R() * 0.22})`;
    g.fillRect(R() * w, R() * h, 3 + R() * 12, 0.7);
  }
  /* what years of homework do to a desk */
  for (let i = 0; i < 9; i++) {
    const x = R() * w,
      y = R() * h,
      a = R() * TAU,
      L = 20 + R() * 90;
    g.strokeStyle = `rgba(255,214,160,${0.06 + R() * 0.08})`;
    g.lineWidth = 0.8;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a) * L * 0.5 + 6, y + Math.sin(a) * L * 0.5, x + Math.cos(a) * L, y + Math.sin(a) * L);
    g.stroke();
  }
}
/** the ring a glass of milk leaves */
export function ring(g: G, x: number, y: number, r: number, seed = 1) {
  const R = rng(seed);
  for (let i = 0; i < 26; i++) {
    const a = R() * TAU,
      l = 0.3 + R() * 1.1;
    g.strokeStyle = `rgba(255,226,186,${0.03 + R() * 0.07})`;
    g.lineWidth = 0.8 + R() * 2.4;
    g.beginPath();
    g.arc(x, y, r + (R() - 0.5) * 2.4, a, a + l);
    g.stroke();
  }
}
/** fibres and soft stains on whatever is there */
export function fibres(g: G, x: number, y: number, w: number, h: number, seed = 1, k = 1) {
  const R = rng(seed),
    n = Math.min(2600, (w * h) / 170) * k;
  for (let i = 0; i < n; i++) {
    g.fillStyle = R() < 0.55 ? `rgba(92,62,28,${0.04 + R() * 0.09})` : `rgba(255,252,240,${0.05 + R() * 0.13})`;
    const a = R() < 0.7;
    g.fillRect(x + R() * w, y + R() * h, a ? 1 + R() * 5 : 0.9, a ? 0.9 : 1 + R() * 4);
  }
  for (let i = 0; i < 6; i++) {
    const a = x + R() * w,
      b = y + R() * h,
      r = R.r(0.2, 0.55) * Math.max(w, h),
      q = g.createRadialGradient(a, b, 0, a, b, r);
    q.addColorStop(0, R() < 0.6 ? 'rgba(120,80,34,.07)' : 'rgba(255,253,244,.12)');
    q.addColorStop(1, 'rgba(120,80,34,0)');
    g.fillStyle = q;
    g.fillRect(x, y, w, h);
  }
}
/** white tissue paper, crushed and smoothed out again */
export function tissue(g: G, x: number, y: number, w: number, h: number, seed = 5) {
  const R = rng(seed);
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.fillStyle = '#eee5d3';
  g.fillRect(x, y, w, h);
  const n = clamp((w * h) / 5200, 26, 190);
  for (let i = 0; i < n; i++) {
    const cx = x + R() * w,
      cy = y + R() * h,
      a = R() * TAU,
      r = 26 + R() * 90,
      p = [0, 1, 2].map((k) => [cx + Math.cos(a + k * 2.1 + R()) * r, cy + Math.sin(a + k * 2.1 + R()) * r]),
      q = g.createLinearGradient(p[0][0], p[0][1], p[1][0], p[1][1]),
      d = R() < 0.5;
    q.addColorStop(0, d ? 'rgba(120,92,60,.13)' : 'rgba(255,255,250,.4)');
    q.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = q;
    poly(g, p);
    g.fill();
  }
  for (let i = 0; i < n * 0.55; i++) {
    const a = x + R() * w,
      b = y + R() * h,
      t = R() * TAU,
      L = 24 + R() * 120,
      c = a + Math.cos(t) * L,
      d = b + Math.sin(t) * L,
      mx = (a + c) / 2 + (R() - 0.5) * 18,
      my = (b + d) / 2 + (R() - 0.5) * 18;
    for (const [o, s] of [
      [0.7, 'rgba(110,82,52,.2)'],
      [-0.7, 'rgba(255,255,252,.62)'],
    ] as [number, string][]) {
      g.strokeStyle = s;
      g.lineWidth = 0.9;
      g.beginPath();
      g.moveTo(a + o, b + o);
      g.quadraticCurveTo(mx + o, my + o, c + o, d + o);
      g.stroke();
    }
  }
  g.restore();
}
/** the box, standing on the desk: its rim, its walls, tissue paper on the floor, and the end with the label turned towards you */
export function shoebox(g: G, x: number, y: number, w: number, h: number, l: Lamp, o: { face: number; back: number; wall: number; seed?: number }) {
  const { face, back, wall } = o,
    R = rng(o.seed ?? 12),
    x1 = x + w,
    y1 = y + h;
  const [sx, sy] = shade(l, x + w / 2, y + h / 2, 26);
  under(g, 'rgba(8,3,0,.75)', 34, sx, Math.abs(sy) + 10, () => {
    g.fillStyle = '#3a2a1c';
    g.fillRect(x + 4, y + 6, w - 8, h + face - 8);
  });
  /* the end that looks at you */
  if (face) {
    poly(g, [
      [x, y1 - 2],
      [x1, y1 - 2],
      [x1 - 5, y1 + face],
      [x + 5, y1 + face],
    ]);
    const q = g.createLinearGradient(0, y1, 0, y1 + face);
    q.addColorStop(0, '#e2d8c3');
    q.addColorStop(1, '#a99a80');
    g.fillStyle = q;
    g.fill();
    g.save();
    g.clip();
    fibres(g, x, y1, w, face, 4, 0.8);
    /* two thin stripes, printed not quite on top of each other */
    g.fillStyle = 'rgba(63,110,106,.72)';
    g.fillRect(x, y1 + face * 0.7, w, face * 0.07);
    g.fillStyle = 'rgba(181,72,42,.6)';
    g.fillRect(x + 1, y1 + face * 0.8, w, face * 0.045);
    g.restore();
  }
  /* walls */
  const X = x + wall,
    Y = y + back,
    W = w - wall * 2,
    H = h - back - 7;
  g.fillStyle = '#cdbf9f';
  g.fillRect(x, y, w, h);
  const wallOf = (p: number[][], a: string, b: string, v: [number, number, number, number]) => {
    const q = g.createLinearGradient(...v);
    q.addColorStop(0, a);
    q.addColorStop(1, b);
    g.fillStyle = q;
    poly(g, p);
    g.fill();
  };
  wallOf(
    [
      [x + 3, y + 3],
      [x1 - 3, y + 3],
      [X + W, Y],
      [X, Y],
    ],
    '#c7b592',
    '#8d7a59',
    [0, y, 0, Y],
  );
  wallOf(
    [
      [x + 3, y + 3],
      [X, Y],
      [X, Y + H],
      [x + 3, y1 - 3],
    ],
    '#b8a581',
    '#87744f',
    [x, 0, X, 0],
  );
  wallOf(
    [
      [x1 - 3, y + 3],
      [X + W, Y],
      [X + W, Y + H],
      [x1 - 3, y1 - 3],
    ],
    '#a8946f',
    '#77653f',
    [x1, 0, X + W, 0],
  );
  g.fillStyle = '#7a6846';
  g.fillRect(X, Y + H, W, 5);
  tissue(g, X, Y, W, H, o.seed ?? 5);
  /* it is darker down there, most of all along the walls that stand between the floor and the lamp */
  for (const [a, b, c, d, k] of [
    [X, 0, X + 46, 0, 0.36],
    [X + W, 0, X + W - 60, 0, 0.44],
    [0, Y, 0, Y + 54, 0.5],
    [0, Y + H, 0, Y + H - 26, 0.26],
  ]) {
    const q = g.createLinearGradient(a, b, c, d);
    q.addColorStop(0, `rgba(50,30,12,${k})`);
    q.addColorStop(1, 'rgba(50,30,12,0)');
    g.fillStyle = q;
    g.fillRect(X, Y, W, H);
  }
  /* a corner of the tissue has come up over the rim */
  under(g, 'rgba(40,22,8,.4)', 6, 1, 3, () => {
    poly(g, [
      [x1 - wall - 66, y + 7],
      [x1 - wall - 20, y - 7],
      [x1 + 5, y + 16],
      [x1 + 2, y + 62],
      [x1 - wall - 6, y + 54],
      [x1 - wall - 40, y + 34],
    ]);
    g.fillStyle = '#f4ecdc';
    g.fill();
  });
  g.strokeStyle = 'rgba(140,110,76,.35)';
  g.lineWidth = 0.9;
  for (const [a, b, c, d] of [
    [x1 - wall - 20, y - 7, x1 - wall - 6, y + 54],
    [x1 + 5, y + 16, x1 - wall - 40, y + 34],
  ]) {
    g.beginPath();
    g.moveTo(a, b);
    g.lineTo(c, d);
    g.stroke();
  }
  /* the rim: board is grey on the inside and white where it was cut */
  g.lineWidth = 4.5;
  g.strokeStyle = '#efe6d3';
  g.strokeRect(x + 2.2, y + 2.2, w - 4.4, h - 4.4);
  g.lineWidth = 1;
  g.strokeStyle = 'rgba(96,72,42,.5)';
  g.strokeRect(x + 5, y + 5, w - 10, h - 10);
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(96,70,40,${0.15 + R() * 0.25})`;
    const a = R() < 0.5;
    g.fillRect(a ? x + R() * w : R() < 0.5 ? x : x1 - 4, a ? (R() < 0.5 ? y : y1 - 4) : y + R() * h, a ? 2 + R() * 9 : 3, a ? 3 : 2 + R() * 9);
  }
  return { x: X, y: Y, w: W, h: H };
}
/** the label on the end of the box. Nobody in this family has ever owned the shoes */
export function label(g: G, x: number, y: number, w: number, h: number) {
  g.save();
  g.translate(x, y);
  g.rotate(-0.006);
  under(g, 'rgba(40,24,8,.45)', 2, 0, 1, () => {
    g.fillStyle = '#f3ebd8';
    g.fillRect(0, 0, w, h);
  });
  fibres(g, 0, 0, w, h, 9, 0.7);
  g.fillStyle = TEAL;
  g.fillRect(0, 0, w * 0.052, h);
  g.strokeStyle = 'rgba(43,36,32,.65)';
  g.lineWidth = Math.max(0.7, h * 0.03);
  g.strokeRect(w * 0.09, h * 0.12, w * 0.88, h * 0.76);
  for (const k of [0.36, 0.68]) {
    g.beginPath();
    g.moveTo(w * k, h * 0.12);
    g.lineTo(w * k, h * 0.88);
    g.stroke();
  }
  const s = h / 34;
  g.textBaseline = 'alphabetic';
  g.textAlign = 'left';
  g.fillStyle = 'rgba(43,36,32,.72)';
  g.font = `600 ${6.4 * s}px Overpass, sans-serif`;
  g.fillText('STYLE', w * 0.105, h * 0.33);
  g.fillText('COLOR', w * 0.375, h * 0.33);
  g.fillText('SIZE', w * 0.695, h * 0.33);
  g.fillStyle = INK;
  g.font = `700 ${11 * s}px 'Courier Prime', monospace`;
  g.fillText('312-36', w * 0.105, h * 0.75);
  g.font = `700 ${13 * s}px 'Courier Prime', monospace`;
  g.fillText('WHITE', w * 0.39, h * 0.75);
  g.font = `800 ${16 * s}px Overpass, sans-serif`;
  g.fillText('7 1/2', w * 0.7, h * 0.78);
  g.restore();
}
/** the lid, lying on its back: a tray of brown board. What you take out of the box is put down in here */
export function lid(g: G, x: number, y: number, w: number, h: number, l: Lamp, o: { wall?: number; seed?: number } = {}) {
  const t = o.wall ?? 15,
    [sx, sy] = shade(l, x + w / 2, y + h / 2, 12);
  under(g, 'rgba(8,3,0,.7)', 22, sx, sy + 7, () => {
    g.fillStyle = '#efe6d3';
    rr(g, x, y, w, h, 3);
    g.fill();
  });
  const X = x + t,
    Y = y + t + 3,
    W = w - t * 2,
    H = h - t * 2 - 3,
    side = (p: number[][], c: string) => {
      poly(g, p);
      g.fillStyle = c;
      g.fill();
    };
  side(
    [
      [x + 3, y + 3],
      [x + w - 3, y + 3],
      [X + W, Y],
      [X, Y],
    ],
    '#8c7650',
  );
  side(
    [
      [x + 3, y + h - 3],
      [x + w - 3, y + h - 3],
      [X + W, Y + H],
      [X, Y + H],
    ],
    '#d6c39b',
  );
  side(
    [
      [x + 3, y + 3],
      [X, Y],
      [X, Y + H],
      [x + 3, y + h - 3],
    ],
    '#b8a27a',
  );
  side(
    [
      [x + w - 3, y + 3],
      [X + W, Y],
      [X + W, Y + H],
      [x + w - 3, y + h - 3],
    ],
    '#a89169',
  );
  g.fillStyle = '#c3aa7e';
  g.fillRect(X, Y, W, H);
  g.save();
  g.beginPath();
  g.rect(X, Y, W, H);
  g.clip();
  /* corrugations, seen through the paper */
  for (let i = X; i < X + W; i += 6.4) {
    g.fillStyle = 'rgba(92,62,26,.05)';
    g.fillRect(i, Y, 2.4, H);
    g.fillStyle = 'rgba(255,236,196,.05)';
    g.fillRect(i + 3, Y, 1.6, H);
  }
  fibres(g, X, Y, W, H, (o.seed ?? 21) + 2, 1.1);
  for (const [a, b, c, d, k] of [
    [0, Y, 0, Y + 26, 0.34],
    [X, 0, X + 18, 0, 0.16],
    [X + W, 0, X + W - 18, 0, 0.2],
  ]) {
    const q = g.createLinearGradient(a, b, c, d);
    q.addColorStop(0, `rgba(46,26,8,${k})`);
    q.addColorStop(1, 'rgba(46,26,8,0)');
    g.fillStyle = q;
    g.fillRect(X, Y, W, H);
  }
  /* the tabs that hold the corners, glued down in a hurry */
  g.strokeStyle = 'rgba(80,52,20,.3)';
  g.lineWidth = 1;
  for (const [cx, cy, a, b] of [
    [X, Y, 1, 1],
    [X + W, Y, -1, 1],
    [X, Y + H, 1, -1],
    [X + W, Y + H, -1, -1],
  ]) {
    g.beginPath();
    g.moveTo(cx + a * 44, cy);
    g.lineTo(cx + a * 36, cy + b * 24);
    g.lineTo(cx, cy + b * 28);
    g.stroke();
  }
  g.restore();
  g.strokeStyle = 'rgba(255,250,236,.55)';
  g.lineWidth = 1.2;
  rr(g, x + 1, y + 1, w - 2, h - 2, 3);
  g.stroke();
  return { x: X, y: Y, w: W, h: H };
}
/** a linen napkin with a woven check: one pane for every belonging */
export function cloth(g: G, x: number, y: number, cell: number, cols: number, rows: number, hem: number, l: Lamp, seed = 8) {
  const w = cols * cell + hem * 2,
    h = rows * cell + hem * 2,
    R = rng(seed),
    [sx, sy] = shade(l, x + w / 2, y + h / 2, 5),
    wob = (n: number, f: (k: number) => number[]) => Array.from({ length: n }, (_, i) => f(i / n)),
    e = () => (R() - 0.5) * 3.2,
    out = [
      ...wob(12, (k) => [x + w * k, y + e()]),
      ...wob(12, (k) => [x + w + e(), y + h * k]),
      ...wob(12, (k) => [x + w * (1 - k), y + h + e()]),
      ...wob(12, (k) => [x + e(), y + h * (1 - k)]),
    ];
  under(g, 'rgba(40,22,8,.5)', 9, sx, sy + 3, () => {
    g.fillStyle = '#ddd2b8';
    poly(g, out);
    g.fill();
  });
  g.save();
  poly(g, out);
  g.clip();
  for (let i = 0; i < w; i += 2) {
    g.fillStyle = i % 4 ? 'rgba(255,252,240,.13)' : 'rgba(96,78,48,.075)';
    g.fillRect(x + i, y - 4, 1, h + 8);
  }
  for (let i = 0; i < h; i += 2) {
    g.fillStyle = i % 4 ? 'rgba(255,252,240,.12)' : 'rgba(96,78,48,.075)';
    g.fillRect(x - 4, y + i, w + 8, 1);
  }
  fibres(g, x, y, w, h, seed + 1, 0.8);
  /* the check: two threads of blue, one of brick */
  for (let i = 0; i <= cols; i++) {
    const a = x + hem + i * cell;
    g.fillStyle = 'rgba(66,98,108,.34)';
    g.fillRect(a - 2.4, y - 4, 1.8, h + 8);
    g.fillRect(a + 0.8, y - 4, 1.8, h + 8);
  }
  for (let j = 0; j <= rows; j++) {
    const b = y + hem + j * cell;
    g.fillStyle = 'rgba(66,98,108,.34)';
    g.fillRect(x - 4, b - 2.4, w + 8, 1.8);
    g.fillRect(x - 4, b + 0.8, w + 8, 1.8);
  }
  /* it has been folded in four for a long time */
  for (const [a, b, c, d] of [
    [x + w / 2, y, x + w / 2, y + h],
    [x, y + h / 2, x + w, y + h / 2],
  ]) {
    const v = a === c,
      q = v ? g.createLinearGradient(a - 12, 0, a + 12, 0) : g.createLinearGradient(0, b - 12, 0, b + 12);
    q.addColorStop(0, 'rgba(70,48,20,0)');
    q.addColorStop(0.48, 'rgba(70,48,20,.13)');
    q.addColorStop(0.52, 'rgba(255,253,244,.4)');
    q.addColorStop(1, 'rgba(255,253,244,0)');
    g.fillStyle = q;
    v ? g.fillRect(a - 12, b, 24, d - b) : g.fillRect(a, b - 12, c - a, 24);
  }
  for (let i = 0; i < 7; i++) {
    const a = x + R() * w,
      b = y + R() * h,
      t = R() * TAU,
      L = 50 + R() * 120,
      q = g.createLinearGradient(a, b, a + Math.sin(t) * 16, b - Math.cos(t) * 16);
    q.addColorStop(0, 'rgba(70,48,20,0)');
    q.addColorStop(0.5, `rgba(70,48,20,${0.05 + R() * 0.05})`);
    q.addColorStop(1, 'rgba(255,253,244,0)');
    g.fillStyle = q;
    g.save();
    g.translate(a, b);
    g.rotate(t);
    g.fillRect(-L / 2, -16, L, 32);
    g.restore();
  }
  g.restore();
  /* fringe */
  for (let i = 0; i < w; i += 2.6) {
    g.strokeStyle = `rgba(226,214,188,${0.55 + R() * 0.4})`;
    g.lineWidth = 1;
    for (const [b, s] of [
      [y, -1],
      [y + h, 1],
    ]) {
      g.beginPath();
      g.moveTo(x + i, b);
      g.lineTo(x + i + (R() - 0.5) * 3, b + s * (3 + R() * 5));
      g.stroke();
    }
  }
  return { x: x + hem, y: y + hem, w: cols * cell, h: rows * cell };
}
/** a tin that had ginger snaps in it. `open`: without its lid */
export function tin(g: G, x: number, y: number, w: number, h: number, l: Lamp, open: boolean) {
  const [sx, sy] = shade(l, x + w / 2, y + h / 2, 14),
    r = Math.min(20, h * 0.18);
  under(g, 'rgba(30,14,4,.6)', 13, sx, sy + 5, () => {
    g.fillStyle = '#8f3f28';
    rr(g, x, y, w, h, r);
    g.fill();
  });
  if (open) {
    const q = g.createLinearGradient(x, y, x + w, y + h);
    q.addColorStop(0, '#d9c79a');
    q.addColorStop(0.3, '#8f7c50');
    q.addColorStop(0.55, '#e6d8b0');
    q.addColorStop(1, '#7d6a40');
    g.fillStyle = q;
    rr(g, x + 1, y + 1, w - 2, h - 2, r);
    g.fill();
    const i = g.createLinearGradient(0, y, 0, y + h);
    i.addColorStop(0, '#3b2f1d');
    i.addColorStop(1, '#7d6a48');
    g.fillStyle = i;
    rr(g, x + 5, y + 5, w - 10, h - 10, r - 4);
    g.fill();
    return;
  }
  const q = g.createLinearGradient(0, y, 0, y + h);
  q.addColorStop(0, '#c9583a');
  q.addColorStop(1, '#a03f26');
  g.fillStyle = q;
  rr(g, x, y, w, h, r);
  g.fill();
  tinPaint(g, x, y, w, h, r);
}
/** what is printed on it */
function tinPaint(g: G, x: number, y: number, w: number, h: number, r: number) {
  g.strokeStyle = '#e9d3a0';
  g.lineWidth = 1.6;
  rr(g, x + 7, y + 7, w - 14, h - 14, r - 5);
  g.stroke();
  g.lineWidth = 0.7;
  rr(g, x + 10.5, y + 10.5, w - 21, h - 21, r - 8);
  g.stroke();
  g.save();
  g.translate(x + w / 2, y + h / 2);
  g.fillStyle = '#f0dfb4';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `${h * 0.2}px Caprasimo, serif`;
  g.fillText('Ginger', 0, -h * 0.12);
  g.fillText('Snaps', 0, h * 0.09);
  g.font = `600 ${h * 0.07}px Overpass, sans-serif`;
  g.fillText('TWO POUNDS OF THEM', 0, h * 0.27);
  for (const s of [-1, 1]) {
    /* a snap, with a bite out of it on one side */
    g.beginPath();
    g.arc(s * w * 0.34, 0, h * 0.13, 0, TAU);
    g.fillStyle = '#c98a48';
    g.fill();
    g.fillStyle = 'rgba(94,50,16,.5)';
    for (let i = 0; i < 7; i++) {
      g.beginPath();
      g.arc(s * w * 0.34 + Math.cos(i * 2.4) * h * 0.02 * i * 0.8, Math.sin(i * 2.4) * h * 0.02 * i * 0.8, h * 0.012, 0, TAU);
      g.fill();
    }
    if (s > 0) {
      g.fillStyle = '#b54e30';
      for (const [a, b] of [
        [0.43, -0.07],
        [0.45, 0],
      ]) {
        g.beginPath();
        g.arc(a * w, b * h, h * 0.055, 0, TAU);
        g.fill();
      }
    }
  }
  g.restore();
  const s = g.createLinearGradient(x, y, x + w, y + h);
  s.addColorStop(0, 'rgba(255,240,210,.3)');
  s.addColorStop(0.24, 'rgba(255,240,210,0)');
  s.addColorStop(0.62, 'rgba(255,240,210,.1)');
  s.addColorStop(0.7, 'rgba(255,240,210,0)');
  g.fillStyle = s;
  rr(g, x, y, w, h, r);
  g.fill();
}
/** the front edge of the open tin, for whatever stands in it */
export function tinFront(g: G, w: number, h: number) {
  const q = g.createLinearGradient(0, 0, 0, h);
  q.addColorStop(0, '#e6d8b0');
  q.addColorStop(0.08, '#8f7c50');
  q.addColorStop(0.09, '#c9583a');
  q.addColorStop(1, '#8d3720');
  g.fillStyle = q;
  g.beginPath();
  g.roundRect(0, 0, w, h, [4, 4, 14, 14]);
  g.fill();
  g.strokeStyle = 'rgba(233,211,160,.8)';
  g.lineWidth = 1.2;
  g.strokeRect(9, h * 0.24, w - 18, h * 0.56);
  g.fillStyle = '#f0dfb4';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `${h * 0.36}px Caprasimo, serif`;
  g.fillText('Ginger Snaps', w / 2, h * 0.53);
  const s = g.createLinearGradient(0, 0, w, 0);
  s.addColorStop(0, 'rgba(255,240,210,0)');
  s.addColorStop(0.2, 'rgba(255,240,210,.22)');
  s.addColorStop(0.32, 'rgba(255,240,210,0)');
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
}

// ---------------------------------------------------------------- tapes
/** colours a drugstore sells blank tapes in: shell, stripe */
export const SHELLS: [string, string][] = [
  ['#2c2a2a', '#c8502f'],
  ['#e6ddc6', '#3f6e6a'],
  ['#3b4a54', '#e0a03c'],
  ['#d8cdb4', '#8a3a4a'],
  ['#262c30', '#7fb8ae'],
  ['#cfc3a4', '#35516e'],
];
/** June's names are often a name and then a remark: "Dial by Dark." and "Vic talks over the start" */
export function parts(t: string): [name: string, rest: string] {
  for (const r of [/\. (?!\d)/, / \(/, /, /]) {
    const i = t.search(r);
    if (i > 3 && i < 26) return t[i] === ' ' ? [t.slice(0, i), t.slice(i + 1)] : [t.slice(0, i + 1), t.slice(i + 2)];
  }
  return [t, ''];
}
const wide = (g: G, t: string, px: number) => {
  g.font = `${px}px 'Permanent Marker', cursive`;
  return g.measureText(t).width;
};
const one = (g: G, t: string, px: number, w: number) => wide(g, t, px) * 0.8 < w || !t.includes(' ');
/** a remark, squeezed in: one line, or two still smaller ones */
function small(g: G, t: string, x: number, y: number, px: number, w: number, c: string) {
  if (one(g, t, px, w)) return marker(g, t, x, y, px, w, c);
  let i = -1;
  for (let k = t.indexOf(' '); k > 0; k = t.indexOf(' ', k + 1)) if (i < 0 || Math.abs(k - t.length / 2) < Math.abs(i - t.length / 2)) i = k;
  marker(g, t.slice(0, i), x, y - px * 0.42, px * 0.78, w, c);
  return marker(g, t.slice(i + 1), x, y + px * 0.5, px * 0.78, w, c);
}
/** on something narrow: the name as large as it can be, and the remark small behind it */
function title(g: G, t: string, px: number, w: number, c: string) {
  const [a, b] = wide(g, t, px) * 0.85 < w ? [t, ''] : parts(t);
  if (!b) return marker(g, t, 0, 0, px, w, c);
  const x = marker(g, a, 0, 0, px, w * 0.6, c) + px * 0.5;
  return small(g, b, x, px * 0.06, px * 0.7, w - x, c);
}
/** a cassette in its case, standing on edge: this is the back of the paper, with the title */
export function spine(g: G, w: number, h: number, t: string, seed: number) {
  const R = rng(seed),
    [, c] = SHELLS[seed % SHELLS.length];
  g.fillStyle = '#4a4440';
  rr(g, 0, 0, w, h, 2);
  g.fill();
  const q = g.createLinearGradient(0, 0, 0, h);
  q.addColorStop(0, 'rgba(255,255,255,.5)');
  q.addColorStop(0.16, 'rgba(255,255,255,.08)');
  q.addColorStop(0.9, 'rgba(0,0,0,.1)');
  q.addColorStop(1, 'rgba(0,0,0,.5)');
  g.fillStyle = q;
  g.fillRect(0, 0, w, h);
  const m = Math.max(2, h * 0.1);
  g.fillStyle = ['#efe5cc', '#f4eedd', '#e9dfc4'][Math.floor(R() * 3)];
  g.fillRect(m + 1, m, w - m * 2 - 2, h - m * 2);
  fibres(g, m, m, w - m * 2, h - m * 2, seed, 0.6);
  g.fillStyle = c;
  g.fillRect(m + 1, m, h * 0.34, h - m * 2);
  g.fillStyle = 'rgba(40,30,24,.28)';
  g.fillRect(m + 1 + h * 0.34 + 5, h - m - h * 0.13, w - m * 2 - h * 0.34 - 14, 0.8);
  g.save();
  g.translate(m + h * 0.34 + h * 0.34, h * 0.53);
  g.rotate((R() - 0.5) * 0.012);
  g.textBaseline = 'middle';
  g.textAlign = 'left';
  title(g, t, h * 0.5, w - m * 2 - h * 1.05, R() < 0.3 ? '#26396b' : INK);
  g.restore();
  /* the plastic over it */
  g.fillStyle = 'rgba(255,255,255,.13)';
  poly(g, [
    [w * (0.55 + R() * 0.2), 0],
    [w * 0.86, 0],
    [w * 0.8, h],
    [w * (0.48 + R() * 0.2), h],
  ]);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,.4)';
  g.fillRect(1, 0.6, w - 2, 1);
}
/** where the reels are on a cassette, as parts of its width and height; and how big a hub is, of its width */
export const REEL = { l: 0.302, r: 0.698, y: 0.452, hub: 0.118, win: [0.205, 0.32, 0.59, 0.262] };
/** the cassette itself. The reels and what is wound on them lie behind the window; `reel()` draws one of them */
export function cassette(g: G, w: number, h: number, t: string, by: string, seed: number) {
  const [shell, c] = SHELLS[seed % SHELLS.length],
    dark = /^#[2-4]/.test(shell),
    R = rng(seed + 40);
  g.save();
  const hole = new Path2D(),
    [a, b, d, e] = REEL.win;
  hole.rect(0, 0, w, h);
  hole.roundRect(a * w, b * h, d * w, e * h, e * h * 0.5);
  g.clip(hole, 'evenodd');
  g.fillStyle = shell;
  rr(g, 0, 0, w, h, w * 0.03);
  g.fill();
  const q = g.createLinearGradient(0, 0, w * 0.4, h);
  q.addColorStop(0, `rgba(255,255,255,${dark ? 0.17 : 0.35})`);
  q.addColorStop(0.5, 'rgba(255,255,255,0)');
  q.addColorStop(1, 'rgba(0,0,0,.2)');
  g.fillStyle = q;
  rr(g, 0, 0, w, h, w * 0.03);
  g.fill();
  g.lineWidth = w * 0.006;
  g.strokeStyle = dark ? 'rgba(255,255,255,.2)' : 'rgba(90,66,36,.35)';
  rr(g, w * 0.012, h * 0.018, w * 0.976, h * 0.964, w * 0.024);
  g.stroke();
  /* the thick part along the bottom, with its holes */
  g.fillStyle = dark ? 'rgba(255,255,255,.07)' : 'rgba(90,66,36,.13)';
  poly(g, [
    [w * 0.18, h],
    [w * 0.215, h * 0.76],
    [w * 0.785, h * 0.76],
    [w * 0.82, h],
  ]);
  g.fill();
  g.stroke();
  g.fillStyle = 'rgba(10,6,4,.75)';
  for (const [x, y, r] of [
    [0.3, 0.92, 0.014],
    [0.7, 0.92, 0.014],
    [0.42, 0.945, 0.01],
    [0.58, 0.945, 0.01],
  ]) {
    g.beginPath();
    g.arc(x * w, y * h, r * w, 0, TAU);
    g.fill();
  }
  for (const [x, y] of [
    [0.035, 0.055],
    [0.965, 0.055],
    [0.035, 0.945],
    [0.965, 0.945],
    [0.5, 0.84],
  ]) {
    g.fillStyle = dark ? '#8d8880' : '#a89a80';
    g.beginPath();
    g.arc(x * w, y * h, w * 0.0125, 0, TAU);
    g.fill();
    g.strokeStyle = 'rgba(20,12,6,.7)';
    g.lineWidth = w * 0.004;
    const k = R() * 3;
    for (const z of [k, k + Math.PI / 2]) {
      g.beginPath();
      g.moveTo((x + Math.cos(z) * 0.009) * w, y * h + Math.sin(z) * 0.009 * w);
      g.lineTo((x - Math.cos(z) * 0.009) * w, y * h - Math.sin(z) * 0.009 * w);
      g.stroke();
    }
  }
  /* the sticker */
  g.save();
  rr(g, w * 0.075, h * 0.075, w * 0.85, h * 0.62, w * 0.018);
  under(g, 'rgba(0,0,0,.35)', 2, 0, 1, () => {
    g.fillStyle = '#efe5cc';
    g.fill();
  });
  g.clip();
  fibres(g, w * 0.075, h * 0.075, w * 0.85, h * 0.62, seed + 2, 0.8);
  g.fillStyle = c;
  g.fillRect(w * 0.075, h * 0.6, w * 0.85, h * 0.035);
  g.fillRect(w * 0.075, h * 0.65, w * 0.85, h * 0.06);
  g.restore();
  /* above the window there is room for two lines, or for three if the remark is long and she has written it really small */
  const [name, rest] = by || wide(g, t, h * 0.105) * 0.85 < w * 0.66 ? [t, ''] : parts(t),
    three = rest && !one(g, rest, h * 0.066, w * 0.66);
  g.fillStyle = 'rgba(40,30,24,.3)';
  for (const y of three ? [0.186, 0.244, 0.302] : [0.215, 0.3]) g.fillRect(w * 0.2, h * y, w * 0.68, 1);
  g.fillStyle = c;
  g.font = `${h * 0.15}px Caprasimo, serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('A', w * 0.137, h * 0.19);
  g.textAlign = 'left';
  g.save();
  g.translate(w * 0.205, h * (three ? 0.137 : 0.165));
  g.rotate(-0.008);
  marker(g, name, 0, 0, h * (three ? 0.092 : 0.105), w * 0.66);
  if (three) small(g, rest, 0, h * 0.105, h * 0.066, w * 0.66, INK);
  else if (rest) marker(g, rest, 0, h * 0.104, h * 0.08, w * 0.66);
  g.restore();
  if (by) {
    g.font = `400 ${h * 0.062}px 'Courier Prime', monospace`;
    g.fillStyle = 'rgba(43,36,32,.85)';
    const m = g.measureText(by).width;
    if (m > w * 0.66) g.font = `400 ${(h * 0.062 * w * 0.66) / m}px 'Courier Prime', monospace`;
    g.fillText(by, w * 0.205, h * 0.268);
  }
  g.restore();
  g.lineWidth = w * 0.008;
  g.strokeStyle = 'rgba(20,12,8,.55)';
  rr(g, a * w, b * h, d * w, e * h, e * h * 0.5);
  g.stroke();
}
/** what is wound on a reel, seen from above: a disc of brown tape */
export function wound(g: G, d: number) {
  const q = g.createRadialGradient(d / 2, d / 2, 0, d / 2, d / 2, d / 2);
  q.addColorStop(0, '#4a3225');
  q.addColorStop(0.9, '#33211a');
  q.addColorStop(0.97, '#5d4334');
  q.addColorStop(1, '#1f1410');
  g.fillStyle = q;
  g.beginPath();
  g.arc(d / 2, d / 2, d / 2, 0, TAU);
  g.fill();
  g.strokeStyle = 'rgba(255,220,190,.05)';
  g.lineWidth = 0.7;
  for (let r = d * 0.2; r < d / 2; r += 2.3) {
    g.beginPath();
    g.arc(d / 2, d / 2, r, 0, TAU);
    g.stroke();
  }
  const s = (g as any).createConicGradient?.(0.6, d / 2, d / 2);
  if (s) {
    for (const [a, k] of [
      [0, 0],
      [0.06, 0.16],
      [0.13, 0],
      [0.5, 0],
      [0.57, 0.12],
      [0.64, 0],
      [1, 0],
    ])
      s.addColorStop(a, `rgba(255,226,200,${k})`);
    g.fillStyle = s;
    g.fill();
  }
}
/** the white hub with its six teeth */
export function hub(g: G, d: number) {
  const r = d / 2;
  g.translate(r, r);
  g.fillStyle = '#efe8d8';
  g.beginPath();
  g.arc(0, 0, r, 0, TAU);
  g.arc(0, 0, r * 0.66, 0, TAU, true);
  g.fill();
  for (let i = 0; i < 6; i++) {
    g.save();
    g.rotate((i * TAU) / 6);
    g.fillRect(-r * 0.1, -r * 0.72, r * 0.2, r * 0.34);
    g.restore();
  }
  g.strokeStyle = 'rgba(80,60,40,.45)';
  g.lineWidth = Math.max(0.7, r * 0.04);
  g.beginPath();
  g.arc(0, 0, r * 0.98, 0, TAU);
  g.stroke();
  g.fillStyle = 'rgba(181,72,42,.8)';
  g.beginPath();
  g.arc(0, -r * 0.83, r * 0.07, 0, TAU);
  g.fill();
}

// ---------------------------------------------------------------- paper goods
/** an index card: blue lines, a red one on top. `y0` is where the first blue line is, `lh` how far apart they are */
export function indexCard(g: G, w: number, h: number, o: { y0?: number; lh?: number; seed?: number } = {}) {
  const { y0 = 54, lh = 25, seed = 31 } = o;
  g.fillStyle = '#f3ead4';
  g.fillRect(0, 0, w, h);
  fibres(g, 0, 0, w, h, seed, 0.8);
  g.fillStyle = 'rgba(181,72,42,.5)';
  g.fillRect(0, y0 - lh * 0.12, w, 1.2);
  g.fillStyle = 'rgba(72,112,138,.26)';
  for (let y = y0 + lh; y < h - 8; y += lh) g.fillRect(0, y, w, 1);
  const q = g.createLinearGradient(0, 0, w, h);
  q.addColorStop(0, 'rgba(255,255,248,.25)');
  q.addColorStop(1, 'rgba(120,84,36,.13)');
  g.fillStyle = q;
  g.fillRect(0, 0, w, h);
}
/** a small pad with a wire through the top. June's list of people */
export function pad(g: G, w: number, h: number, t: string[], c = '#8f4a3a') {
  g.fillStyle = '#e9dfc8';
  rr(g, 3, 9, w - 4, h - 9, 4);
  g.fill();
  g.fillStyle = c;
  rr(g, 0, 6, w - 3, h - 9, 4);
  g.fill();
  fibres(g, 0, 6, w - 3, h - 9, 6, 1);
  const q = g.createLinearGradient(0, 0, w, h);
  q.addColorStop(0, 'rgba(255,236,206,.24)');
  q.addColorStop(0.5, 'rgba(255,236,206,0)');
  q.addColorStop(1, 'rgba(20,6,0,.28)');
  g.fillStyle = q;
  rr(g, 0, 6, w - 3, h - 9, 4);
  g.fill();
  /* the sticker she writes on */
  g.save();
  g.translate(w * 0.485, h * 0.5);
  g.rotate(-0.03);
  g.fillStyle = '#f2e8cf';
  rr(g, -w * 0.38, -h * 0.17, w * 0.76, h * 0.34, 3);
  g.fill();
  g.strokeStyle = 'rgba(181,72,42,.7)';
  g.lineWidth = 1;
  rr(g, -w * 0.355, -h * 0.15, w * 0.71, h * 0.3, 2);
  g.stroke();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  t.forEach((s, i) => marker(g, s, 0, (i - (t.length - 1) / 2) * h * 0.125 + 1, h * 0.115, w * 0.66));
  g.restore();
  for (let x = w * 0.1; x < w * 0.92; x += Math.max(5.5, w * 0.066)) {
    g.fillStyle = 'rgba(20,10,4,.75)';
    g.beginPath();
    g.arc(x, 13, 1.9, 0, TAU);
    g.fill();
    g.strokeStyle = '#b9b4a8';
    g.lineWidth = 1.7;
    g.beginPath();
    g.ellipse(x, 7, 2.2, 6.2, 0.12, 0.35 * Math.PI, 2.3 * Math.PI);
    g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.7)';
    g.lineWidth = 0.6;
    g.beginPath();
    g.arc(x - 0.8, 4, 2, Math.PI, 1.6 * Math.PI);
    g.stroke();
  }
}
/** a piece of paper with something on it, folded once and opened again */
export function scrap(g: G, w: number, h: number, seed: number, c = '#efe6cf') {
  const R = rng(seed);
  g.fillStyle = c;
  g.fillRect(0, 0, w, h);
  fibres(g, 0, 0, w, h, seed, 0.9);
  const y = h * (0.44 + R() * 0.12);
  g.fillStyle = 'rgba(90,64,30,.16)';
  g.fillRect(0, y, w, 1);
  g.fillStyle = 'rgba(255,255,250,.5)';
  g.fillRect(0, y + 1, w, 1);
  const q = g.createLinearGradient(0, y - h * 0.3, 0, y + h * 0.3);
  q.addColorStop(0, 'rgba(90,64,30,0)');
  q.addColorStop(0.5, 'rgba(90,64,30,.09)');
  q.addColorStop(0.51, 'rgba(255,255,250,.14)');
  q.addColorStop(1, 'rgba(255,255,250,0)');
  g.fillStyle = q;
  g.fillRect(0, 0, w, h);
}
/** a pencil line that has been thought about */
export function pencil(g: G, p: number[][], w = 1.5, c = PENCIL, seed = 1, twice = true) {
  const R = rng(seed);
  g.lineCap = g.lineJoin = 'round';
  g.strokeStyle = c;
  for (let k = 0; k < (twice ? 2 : 1); k++) {
    g.lineWidth = k ? w * 0.6 : w;
    g.beginPath();
    p.forEach((q, i) => {
      const x = q[0] + (R() - 0.5) * 1.6,
        y = q[1] + (R() - 0.5) * 1.6;
      if (!i) g.moveTo(x, y);
      else {
        const o = p[i - 1];
        g.quadraticCurveTo((o[0] + x) / 2 + (R() - 0.5) * 2, (o[1] + y) / 2 + (R() - 0.5) * 2, x, y);
      }
    });
    g.stroke();
  }
}
/** a street lamp the way June draws one: straight, careful, and no moths anywhere */
export function lampSketch(g: G, w: number, h: number, seed = 1) {
  const x = w * 0.5,
    k = h / 100,
    P = (p: number[][], s = seed, lw = 1.3) =>
      pencil(
        g,
        p.map(([a, b]) => [x + a * k, b * k]),
        lw * Math.max(1, k * 0.7),
        PENCIL,
        s,
      );
  P([
    [-1.5, 90],
    [-1.2, 24],
  ]);
  P(
    [
      [1.5, 90],
      [1.2, 24],
    ],
    seed + 1,
  );
  P(
    [
      [-7, 91],
      [7, 91],
      [5, 86],
      [-5, 86],
      [-7, 91],
    ],
    seed + 2,
  );
  P(
    [
      [-6, 24],
      [-8, 12],
      [8, 12],
      [6, 24],
      [-6, 24],
    ],
    seed + 3,
  );
  P(
    [
      [-9, 12],
      [0, 6],
      [9, 12],
    ],
    seed + 4,
  );
  for (let i = 0; i < 9; i++) {
    const a = -0.2 + (i / 8) * (Math.PI + 0.4);
    P(
      [
        [Math.cos(a) * 14, 19 + Math.sin(a) * 13],
        [Math.cos(a) * (20 + (i % 2) * 4), 19 + Math.sin(a) * (19 + (i % 2) * 4)],
      ],
      seed + 5 + i,
      0.9,
    );
  }
}

// ---------------------------------------------------------------- on the desk
/** the lamp from above: green enamel, warm at the seam where the light gets out */
export function shadeOf(g: G, x: number, y: number, r: number) {
  const o = g.createRadialGradient(x, y, r * 0.9, x, y, r * 1.35);
  o.addColorStop(0, 'rgba(255,214,140,.8)');
  o.addColorStop(0.25, 'rgba(255,196,110,.32)');
  o.addColorStop(1, 'rgba(255,180,90,0)');
  g.fillStyle = o;
  g.beginPath();
  g.arc(x, y, r * 1.35, 0, TAU);
  g.fill();
  const q = g.createRadialGradient(x - r * 0.3, y + r * 0.2, r * 0.05, x, y, r);
  q.addColorStop(0, '#3c6d5a');
  q.addColorStop(0.55, '#234638');
  q.addColorStop(0.93, '#14291f');
  q.addColorStop(1, '#0d1b15');
  under(g, 'rgba(0,0,0,.4)', 8, 0, 2, () => {
    g.fillStyle = q;
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
  });
  g.strokeStyle = 'rgba(255,214,150,.75)';
  g.lineWidth = Math.max(1.5, r * 0.018);
  g.beginPath();
  g.arc(x, y, r - 1, 0, TAU);
  g.stroke();
  g.strokeStyle = 'rgba(214,240,226,.3)';
  g.lineWidth = r * 0.05;
  g.lineCap = 'round';
  g.beginPath();
  g.arc(x, y, r * 0.72, 1.9, 2.75);
  g.stroke();
  const k = g.createRadialGradient(x - r * 0.04, y - r * 0.02, 0, x, y, r * 0.2);
  k.addColorStop(0, '#d9c48c');
  k.addColorStop(1, '#6e5a30');
  g.fillStyle = k;
  g.beginPath();
  g.arc(x, y, r * 0.17, 0, TAU);
  g.fill();
}
/** a maple leaf that has been in a heavy book for a year. `s`: from the stem to the tip */
export function leaf(g: G, x: number, y: number, s: number, a: number, l: Lamp, seed = 4) {
  const R = rng(seed),
    half = [[0, -1], [0.09, -0.73], [0.22, -0.79], [0.17, -0.44], [0.4, -0.65], [0.47, -0.53], [0.74, -0.58], [0.67, -0.38], [0.8, -0.27], [0.47, -0.02], [0.52, 0.11], [0.05, 0.09]], // prettier-ignore
    p = [...half, ...half.slice(1).reverse().map(([u, v]) => [-u, v])].map(([u, v]) => [(u + (R() - 0.5) * 0.035) * s * 0.66, (v + (R() - 0.5) * 0.035) * s * 0.66]), // prettier-ignore
    [sx, sy] = shade(l, x, y, 3),
    c = Math.cos(-a),
    d = Math.sin(-a),
    path = () => {
      g.beginPath();
      /* between two tips the edge swings in */
      p.forEach((q, i) => {
        const n = p[(i + 1) % p.length],
          m = [(q[0] + n[0]) / 2, (q[1] + n[1]) / 2];
        if (!i) g.moveTo(q[0], q[1]);
        g.quadraticCurveTo(m[0] * 0.95, m[1] * 0.95 + s * 0.004, n[0], n[1]);
      });
      g.closePath();
    };
  g.save();
  g.translate(x, y);
  g.rotate(a);
  under(g, 'rgba(60,30,8,.6)', 4, sx * c - sy * d, sx * d + sy * c + 1, () => {
    g.fillStyle = '#b8431f';
    path();
    g.fill();
    g.strokeStyle = '#7e2f1a';
    g.lineWidth = s * 0.018;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(s * 0.02, s * 0.2, -s * 0.03, s * 0.33);
    g.stroke();
  });
  g.save();
  path();
  g.clip();
  const q = g.createRadialGradient(0, 0, 0, 0, -s * 0.2, s * 0.62);
  q.addColorStop(0, '#e0a03c');
  q.addColorStop(0.34, '#cf5f26');
  q.addColorStop(0.8, '#a8321c');
  q.addColorStop(1, '#7c2418');
  g.fillStyle = q;
  g.fillRect(-s, -s, s * 2, s * 2);
  for (let i = 0; i < 90; i++) {
    g.fillStyle = R() < 0.5 ? `rgba(84,24,14,${0.05 + R() * 0.2})` : `rgba(240,176,70,${0.04 + R() * 0.16})`;
    g.beginPath();
    g.ellipse((R() - 0.5) * s * 1.1, (R() - 0.62) * s * 0.9, s * (0.006 + R() * 0.03), s * (0.006 + R() * 0.02), R() * 3, 0, TAU);
    g.fill();
  }
  /* veins: one to every tip, and small ones that leave it on both sides */
  g.lineCap = 'round';
  for (const [u, v] of [
    [0, -0.96],
    [0.42, -0.6],
    [-0.42, -0.6],
    [0.72, -0.4],
    [-0.72, -0.4],
    [0.46, 0.05],
    [-0.46, 0.05],
  ]) {
    // prettier-ignore
    const ex = u * s * 0.64,
      ey = v * s * 0.64;
    for (const [o, col, w] of [
      [0.7, 'rgba(70,20,12,.5)', 0.011],
      [0, 'rgba(246,196,110,.75)', 0.009],
    ] as [number, string, number][]) {
      // prettier-ignore
      g.strokeStyle = col;
      g.lineWidth = s * w;
      g.beginPath();
      g.moveTo(o, s * 0.03 + o);
      g.quadraticCurveTo(ex * 0.5 + o, ey * 0.56 + o, ex + o, ey + o);
      g.stroke();
    }
    g.strokeStyle = 'rgba(246,196,110,.34)';
    g.lineWidth = s * 0.004;
    const n = Math.hypot(ex, ey) || 1;
    for (let k = 0.3; k < 0.92; k += 0.16)
      for (const e of [1, -1]) {
        const bx = ex * k,
          by = ey * k,
          t = s * 0.12 * (1 - k * 0.6);
        g.beginPath();
        g.moveTo(bx, by);
        g.lineTo(bx + (ex / n) * t + (-ey / n) * t * e * 0.9, by + (ey / n) * t + (ex / n) * t * e * 0.9);
        g.stroke();
      }
  }
  g.restore();
  g.restore();
}
/** a glass marble with a twist in it. The light goes through and comes out on the other side */
export function marble(g: G, x: number, y: number, r: number, l: Lamp) {
  const [sx, sy] = shade(l, x, y, r * 1.1),
    d = Math.hypot(sx, sy) || 1,
    ux = sx / d,
    uy = sy / d;
  g.save();
  g.translate(x, y);
  const s = g.createRadialGradient(ux * r * 1.25, uy * r * 1.25, r * 0.1, ux * r * 1.2, uy * r * 1.2, r * 1.5);
  s.addColorStop(0, 'rgba(255,226,150,.85)');
  s.addColorStop(0.24, 'rgba(120,150,120,.4)');
  s.addColorStop(0.6, 'rgba(46,26,12,.42)');
  s.addColorStop(1, 'rgba(46,26,12,0)');
  g.fillStyle = s;
  g.fillRect(-r * 4, -r * 4, r * 8, r * 8);
  g.beginPath();
  g.arc(0, 0, r, 0, TAU);
  g.clip();
  const q = g.createRadialGradient(ux * r * 0.5, uy * r * 0.5, 0, 0, 0, r * 1.05);
  q.addColorStop(0, '#d9ead2');
  q.addColorStop(0.55, '#7fb8ae');
  q.addColorStop(1, '#2f5a5e');
  g.fillStyle = q;
  g.fillRect(-r, -r, r * 2, r * 2);
  for (const [c, o] of [
    ['#c8502f', -0.2],
    ['#f0c050', 0.08],
    ['#35516e', 0.34],
  ] as [string, number][]) {
    // prettier-ignore
    g.strokeStyle = c;
    g.lineWidth = r * 0.2;
    g.beginPath();
    g.moveTo(-r, r * (o - 0.5));
    g.bezierCurveTo(-r * 0.2, r * (o + 0.7), r * 0.2, r * (o - 0.9), r, r * (o + 0.4));
    g.stroke();
  }
  g.fillStyle = 'rgba(255,255,248,.92)';
  g.beginPath();
  g.ellipse(-ux * r * 0.5, -uy * r * 0.5, r * 0.2, r * 0.13, Math.atan2(uy, ux) + 1.57, 0, TAU);
  g.fill();
  g.restore();
}
/** a pencil, chewed at the end by somebody who is thinking */
export function stub(g: G, x: number, y: number, L: number, a: number, l: Lamp) {
  const [sx, sy] = shade(l, x, y, 5),
    t = L * 0.062;
  g.save();
  g.translate(x, y);
  g.rotate(a);
  const c = Math.cos(-a),
    s = Math.sin(-a);
  under(g, 'rgba(10,4,0,.7)', 4, sx * c - sy * s, sx * s + sy * c + 2, () => {
    g.fillStyle = '#d8a63c';
    g.fillRect(0, -t / 2, L * 0.8, t);
  });
  g.fillStyle = '#eec25e';
  g.fillRect(0, -t / 2, L * 0.8, t * 0.36);
  g.fillStyle = '#a97a22';
  g.fillRect(0, t * 0.2, L * 0.8, t * 0.3);
  poly(g, [
    [L * 0.8, -t / 2],
    [L * 0.94, -t * 0.13],
    [L * 0.94, t * 0.13],
    [L * 0.8, t / 2],
  ]);
  g.fillStyle = '#e8c998';
  g.fill();
  poly(g, [
    [L * 0.94, -t * 0.13],
    [L, 0],
    [L * 0.94, t * 0.13],
  ]);
  g.fillStyle = '#2b2624';
  g.fill();
  g.fillStyle = '#b9b2a2';
  g.fillRect(-L * 0.055, -t / 2, L * 0.055, t);
  g.fillStyle = '#c67a6a';
  rr(g, -L * 0.11, -t / 2, L * 0.06, t, t * 0.3);
  g.fill();
  g.fillStyle = 'rgba(80,50,10,.5)';
  for (let i = 0; i < 5; i++) {
    g.beginPath();
    g.ellipse(L * (0.03 + i * 0.022), ((i % 2) - 0.5) * t * 0.5, t * 0.12, t * 0.07, 0.6, 0, TAU);
    g.fill();
  }
  g.restore();
}
/** one wing of the moth that lives by this lamp, its root at the left, the middle of its height */
export function wing(g: G, w: number, h: number) {
  g.translate(0, h * 0.42);
  g.fillStyle = '#e8dcc0';
  g.beginPath();
  g.moveTo(0, 0);
  g.bezierCurveTo(w * 0.25, -h * 0.42, w * 0.85, -h * 0.48, w, -h * 0.3);
  g.bezierCurveTo(w * 0.98, h * 0.02, w * 0.6, h * 0.16, 0, h * 0.06);
  g.fill();
  g.fillStyle = '#d8c9a6';
  g.beginPath();
  g.moveTo(0, h * 0.02);
  g.bezierCurveTo(w * 0.4, h * 0.05, w * 0.74, h * 0.2, w * 0.62, h * 0.46);
  g.bezierCurveTo(w * 0.4, h * 0.58, w * 0.12, h * 0.4, 0, h * 0.14);
  g.fill();
  g.strokeStyle = 'rgba(116,88,50,.55)';
  g.lineWidth = Math.max(0.6, w * 0.035);
  g.beginPath();
  g.moveTo(w * 0.62, -h * 0.4);
  g.quadraticCurveTo(w * 0.72, -h * 0.12, w * 0.5, h * 0.07);
  g.stroke();
  g.fillStyle = 'rgba(96,70,38,.7)';
  g.beginPath();
  g.arc(w * 0.56, -h * 0.2, w * 0.06, 0, TAU);
  g.fill();
}
/** the outline of anything that has been painted, as a pencil would go round it */
export function outline(c: HTMLCanvasElement, w: number, h: number, a = 0.62): HTMLCanvasElement {
  const k = dpr();
  return sheet(
    w,
    h,
    (g) => {
      const t = 1.5;
      for (let i = 0; i < 12; i++) g.drawImage(c, Math.cos((i * TAU) / 12) * t, Math.sin((i * TAU) / 12) * t, w, h);
      g.globalCompositeOperation = 'destination-out';
      g.drawImage(c, 0, 0, w, h);
      g.drawImage(c, 0, 0, w, h);
      g.globalCompositeOperation = 'source-in';
      g.fillStyle = `rgba(70,62,56,${a})`;
      g.fillRect(0, 0, w, h);
    },
    k,
  );
}
/** a note on masking tape, for somewhere on the desk */
export const tapeNote = (t: string, h = 30, seed = 3, px = h * 0.6) => {
  const [, m] = canvas(1, 1);
  m.font = `${px}px 'Permanent Marker', cursive`;
  const w = Math.ceil(m.measureText(t).width + h * 1.5);
  return sheet(w + 10, h + 12, (g) => {
    g.translate((w + 10) / 2, (h + 12) / 2);
    tape(g, w, h, rng(seed));
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    marker(g, t, 0, h * 0.05, px, w - h);
  });
};
export type { RNG };
