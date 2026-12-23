// Everything in the police station that somebody printed, typed, or wrote with a marker because nobody was reading the first note.
import { calendar as october } from '../../kit/current';
import { F, fit, missing } from '../../kit/signs';
import { PI, rng, TAU } from '../../core/util';
import { old, person } from '../whitlock/photos';
import { frontPage, ground, letters, pen, ring, scrawl, script, sheet, type G, type Painter } from '../whitlock/sheet';
const INK = '#26201a',
  BLUE = '#2a3c66',
  RED = '#a82c1e';
/** printed lines, one under the other */
const print = (
  g: G,
  t: string[],
  x: number,
  y: number,
  px: number,
  o: { col?: string; font?: string; wt?: number; lead?: number; align?: CanvasTextAlign } = {},
) => {
  g.save();
  g.fillStyle = o.col || INK;
  g.font = `${o.wt ?? 400} ${px}px ${o.font || F.cp}`;
  g.textAlign = o.align || 'left';
  g.textBaseline = 'alphabetic';
  t.forEach((l, i) => g.fillText(l, x, y + i * px * (o.lead ?? 1.32)));
  g.restore();
};
/** a face you have seen behind your own garage */
function raccoon(g: G, x: number, y: number, s: number, side: boolean) {
  const f = (c: string, d: () => void) => {
      g.fillStyle = c;
      g.beginPath();
      d();
      g.fill();
    },
    el = (c: string, a: number, b: number, w: number, h: number, r = 0) => f(c, () => g.ellipse(a, b, w, h, r, 0, TAU));
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  if (!side) {
    el('#4c463e', 0, 104, 78, 44);
    el('#645c50', 0, 92, 62, 40);
    for (const k of [1, -1]) {
      el('#4c463e', k * 46, -48, 21, 25, k * 0.5);
      el('#c9bfa8', k * 46, -46, 11, 15, k * 0.5);
    }
    el('#7a7162', 0, 0, 68, 60);
    f('#d8cfb8', () => {
      g.moveTo(-70, 10);
      g.quadraticCurveTo(-40, -52, 0, -22);
      g.quadraticCurveTo(40, -52, 70, 10);
      g.quadraticCurveTo(40, 52, 0, 58);
      g.quadraticCurveTo(-40, 52, -70, 10);
    });
    /* the mask */
    for (const k of [1, -1])
      f('#26221e', () => {
        g.moveTo(k * 6, -12);
        g.quadraticCurveTo(k * 30, -32, k * 60, 4);
        g.quadraticCurveTo(k * 62, 26, k * 40, 22);
        g.quadraticCurveTo(k * 18, 20, k * 6, 2);
      });
    f('#5c5448', () => {
      g.moveTo(-9, -58);
      g.lineTo(9, -58);
      g.lineTo(5, 14);
      g.lineTo(-5, 14);
    });
    for (const k of [1, -1]) {
      el('#e9e2cc', k * 30, -1, 9, 9.5);
      el('#0f0d0b', k * 29, 0, 6.5, 7.5);
      el('#ffffff', k * 31.5, -3, 2.2, 2.6);
    }
    el('#ece4d0', 0, 34, 24, 17);
    el('#1a1613', 0, 24, 11, 8);
    pen(
      g,
      [
        [-13, 41],
        [-5, 45],
        [0, 40],
        [5, 45],
        [14, 38],
      ],
      2.6,
      '#1a1613',
      3,
      0.3,
    );
    for (const k of [1, -1])
      for (const q of [0, 1, 2])
        pen(
          g,
          [
            [k * 18, 32 + q * 4],
            [k * (58 + q * 3), 24 + q * 12],
          ],
          1.2,
          '#efe8d4',
          4 + q,
          1,
        );
  } else {
    el('#4c463e', -6, 104, 72, 44);
    el('#645c50', -14, 92, 52, 40);
    el('#4c463e', -22, -50, 19, 25, -0.1);
    el('#c9bfa8', -20, -47, 10, 15, -0.1);
    el('#7a7162', -10, 0, 58, 56);
    f('#d8cfb8', () => {
      g.moveTo(-28, -22);
      g.quadraticCurveTo(20, -40, 44, 4);
      g.lineTo(86, 30);
      g.quadraticCurveTo(82, 50, 50, 48);
      g.quadraticCurveTo(0, 62, -34, 34);
    });
    f('#26221e', () => {
      g.moveTo(-34, 14);
      g.quadraticCurveTo(-4, -34, 42, -6);
      g.quadraticCurveTo(52, 10, 40, 16);
      g.quadraticCurveTo(8, 30, -34, 14);
    });
    el('#e9e2cc', 22, 0, 8, 9);
    el('#0f0d0b', 24, 1, 6, 7);
    el('#ffffff', 26, -2, 2, 2.4);
    el('#1a1613', 86, 31, 9, 8);
    pen(
      g,
      [
        [80, 44],
        [58, 47],
        [44, 40],
      ],
      2.6,
      '#1a1613',
      5,
      0.3,
    );
    for (const q of [0, 1, 2])
      pen(
        g,
        [
          [66, 38 + q * 2],
          [40 - q * 4, 56 + q * 8],
        ],
        1.2,
        '#efe8d4',
        9 + q,
        1,
      );
  }
  g.restore();
}
export const bernice: Painter = (g, w, h) => {
  ground(g, w, h, '#ecdfc0', 3, 1);
  g.fillStyle = INK;
  fit(g, 'WANTED', w / 2, h * 0.082, w * 0.84, h * 0.13, F.cap);
  for (const [i, x] of [w * 0.28, w * 0.72].entries()) {
    const y = h * 0.18,
      W = w * 0.4,
      H = h * 0.33;
    g.save();
    g.beginPath();
    g.rect(x - W / 2, y, W, H);
    g.clip();
    g.fillStyle = '#b8b2a0';
    g.fillRect(x - W / 2, y, W, H);
    /* the wall with the feet and inches on it. She is not tall */
    g.strokeStyle = '#8c8676';
    g.lineWidth = 1.5;
    for (let q = 0; q < 6; q++) {
      g.beginPath();
      g.moveTo(x - W / 2, y + H * (0.1 + q * 0.17));
      g.lineTo(x + W / 2, y + H * (0.1 + q * 0.17));
      g.stroke();
      print(g, [String(20 - q * 4) + '"'], x + (i ? -W / 2 + 4 : W / 2 - 24), y + H * (0.1 + q * 0.17) - 3, 11, {
        font: F.ov,
        wt: 700,
        col: '#6a6456',
      });
    }
    raccoon(g, x - (i ? W * 0.06 : 0), y + H * 0.46, W / 205, !!i);
    g.fillStyle = '#1d1a16';
    g.fillRect(x - W * 0.34, y + H * 0.82, W * 0.68, H * 0.16);
    g.fillStyle = '#efe6cf';
    fit(g, 'MARROW 86-031', x, y + H * 0.905, W * 0.6, H * 0.09, F.ov, 700);
    g.restore();
    g.strokeStyle = INK;
    g.lineWidth = 2;
    g.strokeRect(x - W / 2, y, W, H);
  }
  g.fillStyle = INK;
  fit(g, 'BERNICE', w / 2, h * 0.575, w * 0.8, h * 0.085, F.ov, 800);
  print(
    g,
    [
      'GARBAGE, 31 COUNTS. ONE CHERRY PIE.',
      'BREAKING, ENTERING, AND LEAVING AGAIN.',
      'RESISTING A BROOM.',
      '',
      'Height: 12 in.  Weight: more every week.',
      'Last seen: the roof. It is always the roof.',
    ],
    w / 2,
    h * 0.652,
    w * 0.0365,
    { align: 'center', wt: 700, lead: 1.34 },
  );
  g.fillStyle = RED;
  fit(g, 'DO NOT FEED', w / 2, h * 0.905, w * 0.7, h * 0.055, F.ov, 800);
  scrawl(g, 'this means you, Lou', w * 0.3, h * 0.968, w * 0.055, { col: BLUE, up: 0.03 });
};
/** four people have written to whoever drinks this */
const coffee: Painter[] = [
  (g, w, h) => {
    ground(g, w, h, '#f2ead2', 5);
    letters(g, 'THIS COFFEE WAS', w / 2, h * 0.26, h * 0.15, { align: 'center', max: w * 0.88 });
    letters(g, 'MADE ON TUESDAY.', w / 2, h * 0.45, h * 0.15, { align: 'center', max: w * 0.88 });
    letters(g, 'A.V.', w * 0.88, h * 0.62, h * 0.12, { align: 'right' });
    scrawl(g, 'which Tuesday?', w * 0.08, h * 0.88, h * 0.17, { col: BLUE, up: 0.05, max: w * 0.8 });
    ring(g, w * 0.8, h * 0.8, h * 0.17);
  },
  (g, w, h) => {
    ground(g, w, h, '#f4e27a', 6);
    scrawl(g, "It's not broken.", w * 0.07, h * 0.36, h * 0.2, { col: BLUE, up: 0.02, max: w * 0.86 });
    scrawl(g, "It's *resting*.".replace(/\*/g, ''), w * 0.1, h * 0.72, h * 0.24, { col: BLUE, up: 0.03, max: w * 0.8 });
  },
  (g, w, h) => {
    ground(g, w, h, '#f6f2e6', 7);
    g.fillStyle = '#2f5a6a';
    fit(g, 'DR. AALTO', w / 2, h * 0.1, w * 0.72, h * 0.08, F.cap);
    print(g, ['Family Dentistry. Main Street, upstairs'], w / 2, h * 0.18, w * 0.044, { align: 'center', font: F.ov, col: '#2f5a6a' });
    g.fillRect(w * 0.1, h * 0.215, w * 0.8, 1.5);
    script(g, 'Patient:  the whole department', w * 0.09, h * 0.35, w * 0.062, { max: w * 0.84 });
    script(g, 'As your dentist:', w * 0.09, h * 0.52, w * 0.075);
    script(g, 'no.', w * 0.42, h * 0.72, w * 0.15);
    script(g, 'Aalto', w * 0.52, h * 0.92, w * 0.08, { up: 0.08 });
  },
];
export const crossword: Painter = (g, w, h) => {
  ground(g, w, h, '#ece4cc', 11, 0.6);
  print(g, ['MARROW CURRENT', 'Friday Puzzle'], w * 0.06, h * 0.05, w * 0.038, { font: F.ov, wt: 800 });
  const n = 13,
    s = (w * 0.88) / n,
    x0 = w * 0.06,
    y0 = h * 0.115,
    r = rng(1986);
  const black = new Set<number>();
  for (const [a, b] of [
    [0, 4],
    [0, 9],
    [1, 4],
    [1, 9],
    [2, 9],
    [3, 0],
    [3, 1],
    [3, 6],
    [4, 5],
    [4, 11],
    [4, 12],
    [5, 3],
    [5, 8],
    [6, 2],
    [6, 10],
  ]) {
    black.add(a * n + b);
    black.add((n - 1 - a) * n + (n - 1 - b));
  }
  const W: [number, number, string, string?][] = [
    [0, 0, 'BAIT'],
    [0, 5, 'NETS'],
    [0, 10, 'ICE'],
    [1, 0, 'OARS'],
    [1, 5, 'ALSO'],
    [2, 0, 'WAITED'],
    [3, 2, 'KNOT'],
    /* the one he is sure of, and it is wrong. It has the right number of letters */
    [7, 1, 'RACCOON', RED],
    [4, 0, 'PIKE'],
    [5, 4, 'ANTS'],
    [8, 4, 'LURE'],
  ];
  let count = 0;
  for (let i = 0; i < n * n; i++) {
    const c = i % n,
      q = (i / n) | 0;
    g.fillStyle = black.has(i) ? '#1c1814' : '#f6f0dc';
    g.fillRect(x0 + c * s, y0 + q * s, s - 1, s - 1);
    const open = (a: number, b: number) => a >= 0 && a < n && b >= 0 && b < n && !black.has(b * n + a),
      starts = !black.has(i) && ((!open(c - 1, q) && open(c + 1, q)) || (!open(c, q - 1) && open(c, q + 1)));
    if (starts && ++count !== 11) print(g, [String(count)], x0 + c * s + 1.5, y0 + q * s + s * 0.32, s * 0.3, { font: F.ov });
  }
  for (const [q, c, t, col] of W)
    [...t].forEach((ch, i) => {
      if (c + i >= n || black.has(q * n + c + i)) return;
      g.save();
      g.font = `400 ${s * 0.72}px ${F.mk}`;
      g.textAlign = 'center';
      g.fillStyle = col || BLUE;
      g.fillText(ch, x0 + (c + i + 0.5) * s + r.r(-1, 1), y0 + (q + 0.8) * s);
      g.restore();
    });
  g.strokeStyle = RED;
  g.lineWidth = 2.4;
  g.beginPath();
  g.ellipse(x0 + 4.6 * s, y0 + 7.5 * s, s * 4.1, s * 0.74, -0.02, 0.2, TAU + 0.05);
  g.stroke();
  const y = y0 + n * s + h * 0.045;
  print(g, ['ACROSS', '7  Worms, say (4)', '19 He ___ up all', '    night (6)', '31 It comes back', '    every year (7)'], w * 0.06, y, w * 0.034, {
    font: F.ov,
    wt: 600,
    lead: 1.25,
  });
  print(g, ['DOWN', '2  Opposite of', '    lost (5)', '12 Kitchen ___ (5)', '14 "Who goes ___?"', '    (5)'], w * 0.5, y, w * 0.034, {
    font: F.ov,
    wt: 600,
    lead: 1.25,
  });
  ring(g, w * 0.84, h * 0.9, w * 0.1);
};
/** a thing that looks exactly like what they want */
export const bait: Painter = (g, w, h) => {
  g.fillStyle = '#d8b23a';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#24506a';
  g.fillRect(0, 0, w, h * 0.2);
  g.fillStyle = '#f4ead0';
  fit(g, "HOLMGREN'S", w / 2, h * 0.075, w * 0.84, h * 0.09, F.cap);
  fit(g, 'BAIT, LURES & SUNDRY · FALL 1986', w / 2, h * 0.155, w * 0.84, h * 0.036, F.ov, 800);
  const lure = (x: number, y: number, s: number, a: string, c: string, k: number) => {
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    g.fillStyle = a;
    g.beginPath();
    g.moveTo(-50, 0);
    g.bezierCurveTo(-30, -26, 24, -24, 52, -3);
    g.bezierCurveTo(26, 22, -28, 24, -50, 0);
    g.fill();
    g.fillStyle = c;
    for (let i = 0; i < 5; i++) {
      g.beginPath();
      if (k) g.ellipse(-22 + i * 14, 0, 4, 11 - Math.abs(i - 2) * 2, 0.2, 0, TAU);
      else g.arc(-24 + i * 14, i % 2 ? 6 : -6, 4.6, 0, TAU);
      g.fill();
    }
    g.fillStyle = '#f6f0dc';
    g.beginPath();
    g.arc(38, -4, 6, 0, TAU);
    g.fill();
    g.fillStyle = '#111';
    g.beginPath();
    g.arc(39, -4, 3, 0, TAU);
    g.fill();
    g.strokeStyle = '#3a3a3a';
    g.lineWidth = 3;
    for (const q of [-18, 22]) {
      g.beginPath();
      g.moveTo(q, 18);
      g.lineTo(q, 32);
      g.arc(q - 8, 32, 8, 0, PI * 0.95);
      g.stroke();
    }
    g.restore();
  };
  const row = (y: number, n: string, p: string, l: string[], a: string, c: string, k: number) => {
    g.fillStyle = '#f4ead0';
    g.fillRect(w * 0.06, y, w * 0.88, h * 0.21);
    lure(w * 0.24, y + h * 0.09, w / 400, a, c, k);
    print(g, [n], w * 0.44, y + h * 0.05, w * 0.05, { font: F.ov, wt: 800, col: '#24506a' });
    print(g, l, w * 0.44, y + h * 0.094, w * 0.037, { font: F.ov, wt: 500, lead: 1.24 });
    print(g, [p], w * 0.9, y + h * 0.19, w * 0.058, { font: F.ov, wt: 800, align: 'right', col: RED });
  };
  row(h * 0.24, 'THE LITTLE LIAR', '$2.49', ['Glows in deep water.', 'It looks like home to them.', 'They cannot help it.'], '#e8c04a', '#fff3b0', 1);
  row(h * 0.475, 'AUNT PETUNIA', '$1.89', ['Ugly. Works.'], '#a83a54', '#f0b0c0', 0);
  row(h * 0.71, 'SECOND THOUGHTS', '$1.15', ['For the fish that', 'got away in July.'], '#4a7a5a', '#cfe0a8', 1);
  /* somebody has had a pencil in his hand while he read this */
  g.strokeStyle = BLUE;
  g.lineWidth = 3;
  g.beginPath();
  g.ellipse(w * 0.62, h * 0.277, w * 0.24, h * 0.03, -0.03, 0.3, TAU + 0.2);
  g.stroke();
  print(g, ['Marrow, Michigan. We are the store with the fish on it.'], w / 2, h * 0.967, w * 0.031, {
    align: 'center',
    font: F.ov,
    wt: 600,
    col: '#24506a',
  });
};
export const ordinance: Painter = (g, w, h) => {
  ground(g, w, h, '#f0e8d0', 13);
  g.fillStyle = INK;
  fit(g, 'VILLAGE OF MARROW', w / 2, h * 0.08, w * 0.7, h * 0.05, F.ov, 800);
  fit(g, 'ORDINANCE 31', w / 2, h * 0.17, w * 0.8, h * 0.1, F.cap);
  g.fillRect(w * 0.1, h * 0.225, w * 0.8, 2);
  print(
    g,
    ['Lawn furniture left out', 'after October 15 will be', 'arrested.', '', 'It may be collected on', 'May 1. Bail is one pie,', 'any fruit.'],
    w * 0.12,
    h * 0.31,
    w * 0.06,
    { wt: 700 },
  );
  script(g, 'Rhubarb is not a fruit.  A.V.', w * 0.12, h * 0.86, w * 0.054, { max: w * 0.76 });
  scrawl(g, 'yes it is', w * 0.5, h * 0.945, w * 0.075, { col: BLUE });
};
/** the week, square by square. Everything has been looked at except the one place nobody can cross off */
const searchmap =
  (sat: boolean): Painter =>
  (g, w, h) => {
    ground(g, w, h, '#e9e0c0', 17, 0.7);
    /* the lake, which is most of it */
    g.fillStyle = '#a9c0be';
    g.beginPath();
    g.moveTo(0, h);
    g.lineTo(0, h * 0.63);
    for (let i = 0; i <= 24; i++)
      g.lineTo((i / 24) * w, h * (0.6 + 0.045 * Math.sin(i * 0.9) + 0.03 * Math.sin(i * 2.3 + 1) - 0.1 * Math.exp(-(((i - 15) / 3) ** 2))));
    g.lineTo(w, h);
    g.fill();
    g.strokeStyle = 'rgba(60,96,100,.6)';
    g.lineWidth = 2;
    g.stroke();
    /* roads, creek, blocks */
    const line = (p: number[][], c: string, lw: number) =>
      pen(
        g,
        p.map(([x, y]) => [x * w, y * h]),
        lw,
        c,
        p.length,
        0.6,
      );
    line(
      [
        [0, 0.55],
        [0.2, 0.53],
        [0.45, 0.54],
        [0.62, 0.44],
        [0.8, 0.5],
        [1, 0.52],
      ],
      '#8a6a4a',
      5,
    );
    line(
      [
        [0, 0.4],
        [0.5, 0.38],
        [1, 0.36],
      ],
      '#8a6a4a',
      5,
    );
    line(
      [
        [0.32, 0],
        [0.33, 0.4],
        [0.34, 0.54],
      ],
      '#8a6a4a',
      4,
    );
    line(
      [
        [0.72, 0.02],
        [0.7, 0.38],
        [0.64, 0.46],
      ],
      '#8a6a4a',
      4,
    );
    line(
      [
        [0.94, 0],
        [0.88, 0.2],
        [0.9, 0.4],
        [0.86, 0.6],
      ],
      '#6a94a0',
      4,
    );
    g.fillStyle = '#8f8068';
    const r = rng(44);
    for (let i = 0; i < 70; i++) {
      const x = r.r(0.06, 0.82),
        y = r() < 0.5 ? r.r(0.415, 0.5) : r.r(0.27, 0.36);
      g.fillRect(x * w, y * h, 8, 6);
    }
    for (let i = 0; i < 120; i++) {
      const x = r() * w,
        y = r() * h * 0.23;
      g.fillStyle = 'rgba(92,116,72,.5)';
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 5, y + 12);
      g.lineTo(x - 5, y + 12);
      g.fill();
    }
    g.fillStyle = '#4a5a5c';
    g.font = `italic 700 ${h * 0.05}px ${F.cp}`;
    g.textAlign = 'center';
    g.fillText('L A K E   M A R R O W', w * 0.45, h * 0.86);
    print(g, ['to the dam'], w * 0.985, h * 0.33, h * 0.027, { align: 'right', col: '#5a4a3a' });
    /* the squares, a color for every day */
    const nx = 10,
      ny = 8,
      C = ['#2a4a8a', '#a82c1e', '#2f6a3a', '#7a3a7a'];
    g.lineWidth = 1.4;
    g.strokeStyle = 'rgba(40,32,24,.55)';
    for (let i = 1; i < nx; i++) {
      g.beginPath();
      g.moveTo((i * w) / nx, 0);
      g.lineTo((i * w) / nx, h);
      g.stroke();
    }
    for (let i = 1; i < ny; i++) {
      g.beginPath();
      g.moveTo(0, (i * h) / ny);
      g.lineTo(w, (i * h) / ny);
      g.stroke();
    }
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < nx; i++) {
        const d = Math.min(3, Math.floor((Math.hypot(i - 5, (4 - j) * 1.6) + r.r(-0.4, 0.4)) * 0.62)),
          x = (i * w) / nx,
          y = (j * h) / ny,
          W = w / nx,
          H = h / ny;
        pen(
          g,
          [
            [x + W * 0.16, y + H * 0.18],
            [x + W * 0.84, y + H * 0.84],
          ],
          5,
          C[d],
          i + j,
          1.4,
        );
        pen(
          g,
          [
            [x + W * 0.84, y + H * 0.2],
            [x + W * 0.16, y + H * 0.82],
          ],
          5,
          C[d],
          i * 2 + j,
          1.4,
        );
      }
    /* the key */
    g.fillStyle = 'rgba(240,232,208,.92)';
    g.fillRect(w * 0.02, h * 0.77, w * 0.17, h * 0.21);
    ['Mon', 'Tue', 'Wed', 'Thu'].forEach((t, i) => scrawl(g, t, w * 0.035, h * (0.82 + i * 0.045), h * 0.04, { col: C[i], up: 0 }));
    if (sat) {
      g.strokeStyle = RED;
      g.lineWidth = 7;
      g.beginPath();
      g.ellipse(w * 0.62, h * 0.655, w * 0.055, h * 0.06, 0.1, 0.3, TAU + 0.4);
      g.stroke();
      scrawl(g, 'Sat. 6:50. HOME.', w * 0.69, h * 0.69, h * 0.062, { col: RED, up: 0.04, max: w * 0.3 });
    } else scrawl(g, 'boats went twice', w * 0.62, h * 0.75, h * 0.035, { col: '#5a5a5a', up: 0.02 });
  };
/** what hangs on the things in the cell */
export const TAGS: Record<string, string[]> = {
  chairs: ['LAWN CHAIRS (9)', 'Halvorsen', 'Charge: loitering'],
  goose: ['GOOSE, CONCRETE', 'found on Hill Road, facing traffic', 'The raincoat is not hers.'],
  tuba: ['TUBA', 'bus stop, March 1977', 'Nobody has asked.'],
  ski: ['SKI (1), LEFT', 'If found: other ski.', ''],
  dress: ['DRESS, WHITE', 'Quarter Moon, coat hook 4, June 1979', 'Claimed. Not collected.'],
  umbrellas: ['UMBRELLAS (22)', 'handed in:', 'always the day after'],
  grill: ['GRILL', 'Pelto', 'Charge: smoking'],
  mower: ['MOWER', 'Charge: running unattended,', '60 yards'],
  bag: ['Congratulations, Chief.', 'June 1974', 'from the Village Council'],
  meter: ['PARKING METER (THE)', 'retired 1968', 'Lifetime earnings: $1.10'],
};
const tag =
  (t: string[], neat = true): Painter =>
  (g, w, h) => {
    g.fillStyle = '#d8b67c';
    g.fillRect(0, 0, w, h);
    ground(g, w, h, '#dcbb84', t[0].length, 1);
    g.fillStyle = '#8a4a2a';
    g.beginPath();
    g.arc(w * 0.07, h / 2, h * 0.12, 0, TAU);
    g.fill();
    g.fillStyle = '#3a2a1c';
    g.beginPath();
    g.arc(w * 0.07, h / 2, h * 0.055, 0, TAU);
    g.fill();
    letters(g, t[0], w * 0.15, h * 0.31, h * 0.2, { max: w * 0.8, col: neat ? INK : BLUE });
    script(g, t[1], w * 0.15, h * 0.58, h * 0.155, { max: w * 0.8, up: 0 });
    script(g, t[2], w * 0.15, h * 0.83, h * 0.155, { max: w * 0.8, up: 0 });
  };
/** the police log of a small town, in the week it was needed */
export const LOG = [
  'Sun 19  6:15 am  Raccoon.',
  'Mon 20  4:10 pm  Mrs. Kivela reports a car parked in front of her house. It is hers.',
  'Mon 20  5:52 pm  Ray Maki. His boy is not home.',
  'Tue 21  Nobody called about a raccoon.',
  'Wed 22  10:40 pm  W. Pelto, car in ditch. Says a street lamp stepped out in front of him. Breath test: coffee.',
  'Thu 23  9:05 pm  Three calls. New street lamp on Shoreline, who ordered it?',
  'Thu 23  9:20 pm  Called the county. The county did not order it.',
];
export const LOG_SAT = [
  ...LOG.slice(-3),
  'Fri 24  Lantern Night. Everybody indoors by ten. I am not going to write down why.',
  'Sat 25  6:50 am  Home.',
];
const log =
  (l: string[]): Painter =>
  (g, w, h) => {
    ground(g, w, h, '#f1ead4', 21, 0.5);
    g.fillStyle = 'rgba(80,120,160,.35)';
    for (let i = 0; i < 26; i++) g.fillRect(0, h * (0.07 + i * 0.036), w, 1);
    g.fillStyle = 'rgba(180,60,40,.4)';
    g.fillRect(w * 0.24, 0, 1.4, h);
    let y = h * 0.1;
    for (const q of l) {
      const words = q.split(' ');
      let line = '';
      for (const s of [...words, '\n']) {
        if (s === '\n' || (line + s).length > 34) {
          script(g, line, w * 0.05, y, h * 0.03, { up: 0, lean: 0.2 });
          y += h * 0.036;
          line = '        ';
        }
        line += s + ' ';
      }
      y += h * 0.012;
    }
  };
const notice =
  (bg: string, l: [string, number, string?, string?][], o: { hand?: boolean } = {}): Painter =>
  (g, w, h) => {
    ground(g, w, h, bg, l.length * 3, 0.8);
    for (const [t, y, font, col] of l) {
      const big = t.length < 14;
      g.fillStyle = col || INK;
      if (o.hand) scrawl(g, t, w * 0.08, h * y, h * (big ? 0.17 : 0.105), { col: col || BLUE, max: w * 0.84, up: 0.015 });
      else fit(g, t, w / 2, h * y, w * 0.86, h * (big ? 0.17 : 0.085), font || F.ov, 700);
    }
  };
/** an envelope that has been under a lake for a long time. The hand is a child's */
const envelope =
  (k: number): Painter =>
  (g, w, h) => {
    ground(g, w, h, ['#e6dcc0', '#ddd6c0', '#e9ddb8'][k], 30 + k, 1.4);
    g.fillStyle = 'rgba(90,110,96,.12)';
    g.beginPath();
    g.ellipse(w * (0.2 + k * 0.3), h * 0.95, w * 0.5, h * 0.3, 0.1 * k, 0, TAU);
    g.fill();
    const o = { col: ['#3a4468', '#4a4a58', '#5a3a2c'][k], lean: 0.16, up: 0.014 * (k - 1) };
    script(g, 'Ada Virtanen', w * 0.3, h * 0.46, h * 0.155, o);
    script(g, 'The New House', w * 0.32, h * 0.65, h * 0.125, o);
    script(g, 'Up the Hill', w * 0.36, h * 0.82, h * 0.125, o);
  };
const ledger: Painter = (g, w, h) => {
  ground(g, w, h, '#e4e6d2', 40, 0.5);
  g.fillStyle = 'rgba(70,110,100,.4)';
  for (let i = 0; i < 20; i++) {
    g.fillRect(w * 0.03, h * (0.1 + i * 0.044), w * 0.44, 1);
    g.fillRect(w * 0.53, h * (0.1 + i * 0.044), w * 0.44, 1);
  }
  const r = rng(51);
  for (let i = 0; i < 36; i++) {
    const x = i < 18 ? 0.04 : 0.54,
      y = 0.096 + (i % 18) * 0.044;
    print(g, [String(1951 + (i ? i - 1 : 0))], w * x, h * y, h * 0.032, { col: '#26303a' });
    /* a small upright hand: hour, wind, water. There is no name in any of the lines */
    g.fillStyle = '#3a4652';
    let q = w * (x + 0.075);
    const e = w * (x + r.r(0.3, 0.42));
    while (q < e) {
      const L = r.r(6, 22);
      g.fillRect(q, h * y - h * 0.016 + r.r(-0.6, 0.6), L, 1.6);
      if (r() < 0.5) g.fillRect(q + L * 0.4, h * y - h * 0.026, 1.2, h * 0.014);
      q += L + 5;
    }
  }
  /* one line more, in pencil */
  print(g, ['1986'], w * 0.54, h * (0.096 + 18 * 0.044), h * 0.032, { col: '#8a8f94' });
  g.fillStyle = '#9a9fa4';
  g.fillRect(w * 0.615, h * (0.096 + 18 * 0.044) - 5, w * 0.05, 1.4);
  const s = g.createLinearGradient(w * 0.44, 0, w * 0.56, 0);
  s.addColorStop(0, 'rgba(60,50,30,0)');
  s.addColorStop(0.5, 'rgba(60,50,30,.4)');
  s.addColorStop(1, 'rgba(60,50,30,0)');
  g.fillStyle = s;
  g.fillRect(w * 0.44, 0, w * 0.12, h);
};
/** the calendar everybody has. Gil hung it, and Gil writes on it */
const cal =
  (v: 'fri' | 'sat'): Painter =>
  (g, w, h) => {
    october(g, w, h, v, { 24: 'NO CARS' });
    const cw = (w * 0.9) / 7,
      at = (n: number, t: string, col: string) => {
        const i = n + 2;
        scrawl(g, t, w * 0.05 + cw * (i % 7) + 2, h * (0.6 + 0.075 * Math.floor(i / 7) + 0.069), h * 0.021, { col, up: 0.03, max: cw * 0.94 });
      };
    /* every night she was out. She is out a lot */
    for (const n of [2, 5, 9, 13, 14, 17, 20]) at(n, 'Bernice', '#2c4a8a');
    at(15, 'bait $', '#2c4a8a');
    at(25, 'chief: SLEEP', '#a82c1e');
  };
const duty: Painter = (g, w, h) => {
  g.fillStyle = '#2c3a34';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#e8dfc4';
  fit(g, 'ON DUTY', w / 2, h * 0.13, w * 0.6, h * 0.12, F.ov, 800);
  const row = (y: number, a: string, b: string, c: string) => {
    g.fillStyle = '#efe6cc';
    g.fillRect(w * 0.05, h * y, w * 0.52, h * 0.17);
    g.fillStyle = c;
    g.fillRect(w * 0.61, h * y, w * 0.34, h * 0.17);
    g.fillStyle = INK;
    fit(g, a, w * 0.31, h * (y + 0.09), w * 0.46, h * 0.1, F.ov, 800);
    g.fillStyle = '#f4ecd6';
    fit(g, b, w * 0.78, h * (y + 0.09), w * 0.3, h * 0.1, F.ov, 800);
  };
  row(0.26, 'VIRTANEN', 'IN', '#3a6a44');
  row(0.49, 'ARSENAULT', 'IN', '#3a6a44');
  row(0.72, 'BERNICE', 'AT LARGE', '#a83a24');
};
const meterDial: Painter = (g, w, h) => {
  ground(g, w, h, '#e8e2cc', 71, 0.6);
  g.strokeStyle = INK;
  for (let i = 0; i <= 12; i++) {
    const a = PI + (i / 12) * PI,
      q = i % 3 ? 0.8 : 0.72;
    g.lineWidth = i % 3 ? 1.5 : 3;
    g.beginPath();
    g.moveTo(w / 2 + Math.cos(a) * w * 0.42, h * 0.86 + Math.sin(a) * h * 0.72);
    g.lineTo(w / 2 + Math.cos(a) * w * 0.42 * q, h * 0.86 + Math.sin(a) * h * 0.72 * q);
    g.stroke();
  }
  print(g, ['0'], w * 0.2, h * 0.82, h * 0.13, { font: F.ov, wt: 800 });
  print(g, ['60'], w * 0.8, h * 0.82, h * 0.13, { font: F.ov, wt: 800, align: 'right' });
  g.fillStyle = INK;
  fit(g, 'MINUTES', w / 2, h * 0.5, w * 0.4, h * 0.11, F.ov, 800);
};
const roadmap: Painter = (g, w, h) => {
  g.fillStyle = '#d8cba4';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#b8462c';
  g.fillRect(0, 0, w, h * 0.3);
  g.fillStyle = '#f6eed4';
  fit(g, 'ROADS', w / 2, h * 0.12, w * 0.8, h * 0.16, F.cap);
  fit(g, 'OF THE UPPER PENINSULA', w / 2, h * 0.24, w * 0.86, h * 0.05, F.ov, 800);
  const r = rng(12);
  for (let i = 0; i < 9; i++)
    pen(
      g,
      [
        [0, h * r.r(0.35, 1)],
        [w * 0.4, h * r.r(0.35, 1)],
        [w, h * r.r(0.35, 1)],
      ],
      i < 3 ? 3 : 1.4,
      i < 3 ? '#a8402a' : '#7a7260',
      i,
      4,
    );
  g.strokeStyle = BLUE;
  g.lineWidth = 3;
  g.beginPath();
  g.arc(w * 0.62, h * 0.62, w * 0.12, 0.2, TAU);
  g.stroke();
};
const rule: Painter = (g, w, h) => {
  g.fillStyle = '#d8b84a';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#2a2018';
  for (let i = 0; i < 48; i++) g.fillRect((i / 48) * w, 0, 1.5, h * (i % 4 ? 0.35 : 0.6));
  for (let i = 2; i < 12; i += 2) print(g, [String(i)], (i / 12) * w + 3, h * 0.92, h * 0.5, { font: F.ov, wt: 800 });
};
/** two men on the ice with a very small fish. They had it measured */
export const twoMen: Painter = (g, w, h) => {
  const s = g.createLinearGradient(0, 0, 0, h);
  s.addColorStop(0, '#a8bcc8');
  s.addColorStop(0.42, '#e6e4dc');
  s.addColorStop(0.44, '#f2efe6');
  s.addColorStop(1, '#d4dadc');
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#5a6a6a';
  g.beginPath();
  g.moveTo(0, h * 0.43);
  for (let i = 0; i <= 14; i++) g.lineTo((i / 14) * w, h * (0.4 - 0.02 * Math.sin(i * 2.1)));
  g.lineTo(w, h * 0.43);
  g.fill();
  g.fillStyle = '#a83a2c';
  g.fillRect(w * 0.76, h * 0.31, w * 0.17, h * 0.13);
  g.fillStyle = '#e8e4d8';
  g.fillRect(w * 0.74, h * 0.29, w * 0.21, h * 0.025);
  person(g, w, h, {
    x: 0.68,
    y: 0.35,
    s: 0.12,
    skin: '#e0b08c',
    hair: '#a8602c',
    hs: 'crop',
    hat: 'flat',
    hc: '#c8502c',
    top: '#4a6a8a',
    neck: 'collar',
    smile: 1,
    a: 0.07,
  });
  person(g, w, h, {
    x: 0.3,
    y: 0.37,
    s: 0.12,
    skin: '#d9a784',
    hair: '#3b2618',
    hs: 'crop',
    hat: 'flat',
    hc: '#5a4a34',
    top: '#7a4a34',
    neck: 'collar',
    stache: '#3b2618',
    smile: 0.9,
    a: -0.05,
  });
  /* four inches of pride, held up by both of them */
  g.fillStyle = '#d9a784';
  g.beginPath();
  g.arc(w * 0.43, h * 0.76, h * 0.035, 0, TAU);
  g.arc(w * 0.58, h * 0.76, h * 0.035, 0, TAU);
  g.fill();
  g.fillStyle = '#8a9a78';
  g.beginPath();
  g.ellipse(w * 0.505, h * 0.75, w * 0.075, h * 0.018, 0, 0, TAU);
  g.moveTo(w * 0.575, h * 0.75);
  g.lineTo(w * 0.61, h * 0.735);
  g.lineTo(w * 0.61, h * 0.768);
  g.fill();
  old(g, w, h, 'colour', 84);
};
/** what is written on the tags of the bagged things: a year and a place, and no name, because nobody had one */
export const BAGS: Record<string, [string, string]> = {
  rule: ['Oct. 1952', 'on the dock, folded'],
  snare: ['Oct. 1958', 'fence post, north shore'],
  map: ['Oct. 1971', 'on the seat. Engine warm.'],
  boots: ['Oct. 1985', 'side by side'],
};
const bagTag =
  (t: [string, string], gil = false): Painter =>
  (g, w, h) => {
    ground(g, w, h, '#efe6cc', t[0].length, 0.8);
    g.strokeStyle = '#8a2c20';
    g.lineWidth = 3;
    g.strokeRect(4, 4, w - 8, h - 8);
    print(g, ['FOUND'], w * 0.07, h * 0.26, h * 0.17, { font: F.ov, wt: 800, col: '#8a2c20' });
    if (gil) {
      scrawl(g, t[0], w * 0.42, h * 0.28, h * 0.2, { col: BLUE, up: 0 });
      scrawl(g, t[1], w * 0.08, h * 0.66, h * 0.2, { col: BLUE, up: 0.01, max: w * 0.84 });
    } else {
      script(g, t[0], w * 0.42, h * 0.28, h * 0.22, { up: 0, wt: 700 });
      script(g, t[1], w * 0.08, h * 0.68, h * 0.2, { up: 0, wt: 700, max: w * 0.84 });
    }
  };
export const prints = (v: 'fri' | 'sat') =>
  sheet('police ' + v, 2048, 1860, (s) => {
    s.add('bernice', 380, 520, bernice);
    s.add('coffee0', 220, 160, coffee[0]);
    s.add('coffee1', 190, 130, coffee[1]);
    s.add('coffee2', 210, 270, coffee[2]);
    s.add('crossword', 340, 470, crossword);
    s.add('bait', 330, 440, bait);
    s.add('ord', 270, 340, ordinance);
    s.add('map', 560, 420, searchmap(v === 'sat'));
    s.add('missing', 270, 360, (g, w, h) => {
      g.drawImage(missing().image as any, 0, 0, w, h);
      if (v === 'sat') scrawl(g, 'HOME.', w * 0.12, h * 0.66, h * 0.26, { col: RED, up: 0.22, max: w * 0.8 });
    });
    for (const k in TAGS) s.add('t ' + k, 230, 112, tag(TAGS[k], k !== 'bag'));
    for (const k in BAGS) s.add('b ' + k, 200, 92, bagTag(BAGS[k], k === 'boots'));
    s.add('log', 300, 420, log(v === 'sat' ? LOG_SAT : LOG));
    s.add('duty', 380, 240, duty);
    /* once round the chief's lantern. The name is on the side that faces the wall; a little of it comes through the paper */
    s.add('lantern', 560, 210, (g, w, h) => {
      ground(g, w, h, '#f0dfb4', 87, 0.8);
      const name = () => {
        g.font = `400 ${h * 0.24}px ${F.mk}`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('W r e n', 0, 0);
      };
      g.save();
      g.translate(w * 0.75, h * 0.6);
      g.fillStyle = '#5a2a1c';
      name();
      g.restore();
      g.save();
      g.translate(w * 0.25, h * 0.6);
      g.scale(-1, 1);
      g.globalAlpha = 0.11;
      g.fillStyle = '#7a4a2c';
      for (const [x, y] of [
        [0, 0],
        [1.5, 1],
        [-1.5, 1],
        [0, -1.5],
      ]) {
        g.save();
        g.translate(x, y);
        name();
        g.restore();
      }
      g.restore();
    });
    s.add('cal', 330, 440, cal(v));
    s.add('paper', 330, 440, frontPage(v));
    s.add('full', 440, 110, (g, w, h) => {
      ground(g, w, h, '#efe6cc', 80);
      letters(g, 'CELL IS FULL. BEHAVE.', w / 2, h * 0.64, h * 0.4, { align: 'center', max: w * 0.92, wt: 800, col: RED, wide: 0.95 });
    });
    s.add('bell', 230, 90, (g, w, h) => {
      ground(g, w, h, '#f2ead2', 81);
      letters(g, 'RING.', w * 0.08, h * 0.42, h * 0.32);
      letters(g, 'I CAN ALSO SEE YOU.', w * 0.08, h * 0.8, h * 0.24, { max: w * 0.86 });
    });
    s.add('one way', 460, 70, (g, w, h) => {
      ground(g, w, h, '#f2ead2', 82);
      letters(g, 'GIL: IF OUR LIGHT IS ON, THEY CAN SEE YOU.', w / 2, h * 0.64, h * 0.4, { align: 'center', max: w * 0.94 });
    });
    s.add('mirror', 150, 26, (g, w, h) => {
      g.fillStyle = '#1f3a6a';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#f0f0ea';
      fit(g, 'M I R R O R', w / 2, h * 0.54, w * 0.9, h * 0.7, F.ov, 800);
    });
    for (const [k, t] of [
      ['ada', 'A. VIRTANEN'],
      ['old', 'H. NANKERVIS'],
    ])
      s.add('plate ' + k, 280, 60, (g, w, h) => {
        const q = g.createLinearGradient(0, 0, 0, h);
        q.addColorStop(0, '#e0c47a');
        q.addColorStop(0.5, '#b8924a');
        q.addColorStop(1, '#d8b86a');
        g.fillStyle = q;
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#2a2014';
        fit(g, t, w / 2, h * 0.38, w * 0.9, h * 0.44, F.ov, 800);
        fit(g, 'CHIEF OF POLICE', w / 2, h * 0.78, w * 0.7, h * 0.22, F.ov, 700);
      });
    s.add('in', 110, 40, notice('#efe6cc', [['IN', 0.54]]));
    s.add('still in', 110, 40, notice('#efe6cc', [['STILL IN', 0.54]]));
    s.add('lefts', 260, 70, (g, w, h) => {
      ground(g, w, h, '#cfa878', 83);
      scrawl(g, 'MITTENS, LEFT', w * 0.06, h * 0.7, h * 0.5, { col: INK, up: 0, max: w * 0.88 });
    });
    s.add('rights', 260, 70, (g, w, h) => {
      ground(g, w, h, '#cfa878', 84);
      scrawl(g, 'MITTENS, RIGHT', w * 0.06, h * 0.7, h * 0.5, { col: INK, up: 0, max: w * 0.88 });
    });
    s.add('dogs', 160, 100, (g, w, h) => {
      ground(g, w, h, '#f2ead2', 85);
      letters(g, 'FOR DOGS.', w / 2, h * 0.42, h * 0.24, { align: 'center', max: w * 0.86 });
      letters(g, 'NOT GIL.', w / 2, h * 0.78, h * 0.24, { align: 'center', max: w * 0.86 });
    });
    s.add('flyer', 220, 300, (g, w, h) => {
      ground(g, w, h, '#e8a83c', 86);
      g.fillStyle = '#3a2418';
      fit(g, 'LANTERN', w / 2, h * 0.12, w * 0.86, h * 0.13, F.cap);
      fit(g, 'NIGHT', w / 2, h * 0.25, w * 0.6, h * 0.13, F.cap);
      for (let i = 0; i < 5; i++) {
        const x = w * (0.16 + i * 0.17),
          y = h * (0.42 + 0.03 * Math.sin(i * 1.6));
        g.fillStyle = ['#c4581c', '#fff0c0', '#8a2c20', '#fff0c0', '#c4581c'][i];
        g.beginPath();
        g.ellipse(x, y, w * 0.062, h * 0.06, 0, 0, TAU);
        g.fill();
        g.fillStyle = '#3a2418';
        g.fillRect(x - w * 0.02, y - h * 0.066, w * 0.04, 4);
      }
      print(g, ['Friday, October 24', 'Main Street closed', 'from 5:00 to midnight.', '', 'No cars.'], w / 2, h * 0.58, w * 0.074, {
        align: 'center',
        font: F.ov,
        wt: 700,
        col: '#3a2418',
      });
      scrawl(g, 'that means you, Wally', w * 0.08, h * 0.95, w * 0.085, { col: BLUE, max: w * 0.84 });
    });
    s.add('deputy', 220, 160, (g, w, h) => {
      ground(g, w, h, '#eee6d0', 87);
      g.fillStyle = INK;
      fit(g, 'WANTED: 2nd DEPUTY', w / 2, h * 0.17, w * 0.88, h * 0.15, F.ov, 800);
      print(g, ['Must have own boots.', 'Must like Gil.', 'Pay: some.'], w * 0.1, h * 0.42, h * 0.115, { wt: 700 });
      scrawl(g, 'still wanted  1983  1984  1985', w * 0.06, h * 0.93, h * 0.12, { col: RED, max: w * 0.88 });
    });
    s.add(
      'ski1',
      170,
      120,
      notice(
        '#e4ead8',
        [
          ['LOST:', 0.3],
          ['one ski (right).', 0.58],
          ['V. Sorensen', 0.84],
        ],
        { hand: true },
      ),
    );
    s.add(
      'ski2',
      170,
      120,
      notice(
        '#f2ead2',
        [
          ['FOUND:', 0.3],
          ['one ski (left).', 0.58],
          ['Not the same ski.', 0.84],
        ],
        { hand: true },
      ),
    );
    s.add('ten', 220, 150, (g, w, h) => {
      ground(g, w, h, '#f0e8d0', 88);
      letters(g, '10-4   YES', w * 0.08, h * 0.24, h * 0.14);
      letters(g, '10-7   LUNCH', w * 0.08, h * 0.45, h * 0.14);
      letters(g, '10-33  ASK ADA', w * 0.08, h * 0.66, h * 0.14);
      scrawl(g, '10-50  Bernice', w * 0.08, h * 0.89, h * 0.15, { col: BLUE, up: 0 });
    });
    for (let k = 0; k < 3; k++) s.add('env' + k, 230, 132, envelope(k));
    s.add('two men', 180, 236, twoMen);
    s.add('ledger', 440, 290, ledger);
    s.add('meter', 130, 86, meterDial);
    s.add('roads', 170, 260, roadmap);
    s.add('rule', 420, 22, rule);
    ['RACCOON', 'RACCOON, CONT.', 'PARKING (1)', 'BOATS, MISC.', 'COMPLAINTS, COFFEE', 'HALVORSEN'].forEach((t, i) =>
      s.add('f' + i, 150, 44, (g, w, h) => {
        ground(g, w, h, '#f2ead2', 90 + i, 0.4);
        letters(g, t, w / 2, h * 0.68, h * 0.42, { align: 'center', max: w * 0.88 });
      }),
    );
    s.add('row', 110, 40, (g, w, h) => {
      g.fillStyle = '#b8944c';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#2a2014';
      fit(g, 'ROW 9', w / 2, h * 0.54, w * 0.8, h * 0.66, F.ov, 800);
    });
    s.add('lid', 330, 150, (g, w, h) => {
      g.fillStyle = '#2c5a7a';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#f0e2b8';
      fit(g, 'THE EVELYN MAE', w / 2, h * 0.2, w * 0.86, h * 0.2, F.cap);
      fit(g, 'LAKE FREIGHTER · 412 PARTS · AGES 10 AND UP', w / 2, h * 0.4, w * 0.88, h * 0.09, F.ov, 700);
      g.fillStyle = '#8a2c20';
      g.fillRect(w * 0.12, h * 0.6, w * 0.76, h * 0.1);
      g.fillStyle = '#f0e2b8';
      g.fillRect(w * 0.16, h * 0.52, w * 0.1, h * 0.08);
      g.fillRect(w * 0.7, h * 0.5, w * 0.14, h * 0.1);
      scrawl(g, 'G.A. + D.P.', w * 0.52, h * 0.93, h * 0.15, { col: '#f6f0dc', up: 0.02 });
    });
    s.add('carve', 300, 90, (g, w, h) => {
      g.fillStyle = '#8a5a34';
      g.fillRect(0, 0, w, h);
      for (const [t, y, o] of [
        ['G.A. WAS HERE 1968', 0.42, 0],
        ['AND 1969', 0.84, 0.2],
      ] as [string, number, number][]) {
        letters(g, t, w * (0.06 + o), h * y + 2, h * 0.32, { col: '#c08a58', font: F.mk, wt: 400, wide: 0.9, max: w * 0.88 });
        letters(g, t, w * (0.06 + o), h * y, h * 0.32, { col: '#3a2010', font: F.mk, wt: 400, wide: 0.9, max: w * 0.88 });
      }
    });
    s.add('tape', 420, 30, (g, w, h) => {
      g.fillStyle = '#e8c22c';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#17150f';
      fit(g, 'POLICE LINE  DO NOT CROSS  POLICE LINE  DO NOT CROSS', w / 2, h * 0.54, w * 0.98, h * 0.6, F.ov, 800);
    });
    s.add('note', 240, 170, (g, w, h) => {
      /* the blotter on Gil's desk. He has been meaning to ask her something for four years */
      ground(g, w, h, '#b8c4a8', 95, 0.6);
      scrawl(g, 'Nora,', w * 0.08, h * 0.2, h * 0.13, { col: BLUE });
      scrawl(g, 'Dear Nora, I was won', w * 0.12, h * 0.38, h * 0.11, { col: BLUE });
      pen(
        g,
        [
          [w * 0.1, h * 0.35],
          [w * 0.72, h * 0.34],
        ],
        3,
        BLUE,
        2,
        1,
      );
      scrawl(g, 'Nora! Hi! Do you', w * 0.3, h * 0.58, h * 0.11, { col: BLUE });
      pen(
        g,
        [
          [w * 0.28, h * 0.55],
          [w * 0.84, h * 0.54],
        ],
        3,
        BLUE,
        3,
        1,
      );
      scrawl(g, 'eggs, thread, milk', w * 0.1, h * 0.82, h * 0.11, { col: BLUE });
      ring(g, w * 0.78, h * 0.26, h * 0.2);
    });
    s.add('white', 24, 24, (g, w, h) => {
      g.fillStyle = '#fff';
      g.fillRect(0, 0, w, h);
    });
  });
