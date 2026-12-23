// Everything on paper, cardboard and tape in the garage and the loft, on one sheet: one texture, one draw call, five handwritings.
import type { Builder } from '../../gfx/builder';
import { mat } from '../../gfx/materials';
import { age, F as FONT, fit, paint } from '../../kit/signs';
import { rng, TAU } from '../../core/util';
type G = CanvasRenderingContext2D;
type Draw = (g: G, w: number, h: number) => void;
export type Hand = 'june' | 'toby' | 'dez' | 'ray' | 'mom' | 'wren';
const CRAYON = ['#b8402e', '#2f6a8c', '#3f7a48', '#c87a24', '#6a4a8a'];
/** write a line the way that person writes. `x` is the left edge, or the middle with align 'center' */
export function hand(
  g: G,
  who: Hand,
  t: string,
  x: number,
  y: number,
  px: number,
  o: { w?: number; col?: string; align?: 'left' | 'center'; seed?: number } = {},
) {
  const r = rng((o.seed ?? 0) + t.length * 17 + t.charCodeAt(0)),
    mid = o.align === 'center';
  g.save();
  g.textBaseline = 'middle';
  g.textAlign = 'left';
  const face: Record<Hand, [number, string]> = {
    june: [400, FONT.mk],
    toby: [400, FONT.mk],
    dez: [800, FONT.ov],
    ray: [800, FONT.ov],
    mom: [400, FONT.ov],
    wren: [400, FONT.ov],
  };
  const [wt, f] = face[who];
  if (who === 'dez' || who === 'ray') t = t.toUpperCase();
  let s = px;
  const gap = who === 'dez' ? 0.12 : who === 'wren' ? 0.09 : who === 'toby' ? 0.05 : who === 'ray' ? 0.03 : 0;
  const width = () => {
    g.font = `${wt} ${s}px ${f}`;
    return [...t].reduce((a, c) => a + g.measureText(c).width + s * gap, 0);
  };
  while (o.w && width() > o.w && s > 7) s -= 1;
  const W = width();
  g.translate(mid ? x - W / 2 : x, y);
  if (who === 'dez') {
    /* label tape: white letters pressed into plastic */
    g.fillStyle = o.col || '#a83226';
    g.fillRect(-s * 0.5, -s * 0.72, W + s * 0.9, s * 1.36);
    g.fillStyle = 'rgba(255,255,255,.14)';
    g.fillRect(-s * 0.5, -s * 0.72, W + s * 0.9, s * 0.16);
    g.fillStyle = '#f6efe2';
  } else g.fillStyle = o.col || { june: '#22314e', toby: CRAYON[r.i(0, 4)], ray: '#3a342c', mom: '#2b3f78', wren: '#4a4640' }[who];
  if (who === 'mom') g.transform(1, 0, -0.26, 1, 0, 0);
  /* the way they taught it in 1951: upright, round, and every letter waits for the next */
  if (who === 'wren') g.transform(1, 0, 0.08, 1, 0, 0);
  let X = 0;
  for (const c of t) {
    const w = g.measureText(c).width + s * gap;
    g.save();
    g.translate(X + w / 2, who === 'toby' ? r.r(-0.09, 0.09) * s : who === 'ray' ? r.r(-0.03, 0.03) * s : 0);
    if (who === 'toby') {
      g.rotate(r.r(-0.16, 0.16));
      const k = r.r(0.9, 1.14);
      /* some letters are still the wrong way round when he is in a hurry */
      g.scale(/[SNZs]/.test(c) && r() < 0.35 ? -k : k, k);
    }
    g.textAlign = 'center';
    g.fillText(c, 0, 0);
    g.restore();
    X += w;
  }
  g.restore();
  return W;
}
const sheet = (g: G, w: number, h: number, c = '#efe6cf', seed = 1, k = 1) => {
  g.fillStyle = c;
  g.fillRect(0, 0, w, h);
  age(g, w, h, 0.5 * k, seed);
};
/** wrap words */
export function wrap(g: G, t: string, w: number) {
  const out: string[] = [];
  let l = '';
  for (const x of t.split(' ')) {
    if (l && g.measureText(l + ' ' + x).width > w) (out.push(l), (l = ''));
    l = l ? l + ' ' + x : x;
  }
  return l ? [...out, l] : out;
}
const line = (g: G, p: number[][], c: string, w: number, dash: number[] = []) => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.lineCap = g.lineJoin = 'round';
  g.setLineDash(dash);
  g.beginPath();
  p.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
  g.stroke();
  g.setLineDash([]);
};
const dot = (g: G, x: number, y: number, r: number, c: string) => {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
};
export function frog(g: G, x: number, y: number, s: number, c = '#4a8a3c', hat = '') {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.lineWidth = 0.05;
  g.strokeStyle = '#1f3a1c';
  const el = (a: number, b: number, rx: number, ry: number, f = c) => {
    g.fillStyle = f;
    g.beginPath();
    g.ellipse(a, b, rx, ry, 0, 0, TAU);
    g.fill();
    g.stroke();
  };
  el(-0.62, 0.42, 0.3, 0.16);
  el(0.62, 0.42, 0.3, 0.16);
  el(0, 0.12, 0.66, 0.46);
  el(-0.32, -0.38, 0.2, 0.2);
  el(0.32, -0.38, 0.2, 0.2);
  el(-0.32, -0.38, 0.11, 0.12, '#f4efe0');
  el(0.32, -0.38, 0.11, 0.12, '#f4efe0');
  dot(g, -0.3, -0.37, 0.05, '#111');
  dot(g, 0.34, -0.37, 0.05, '#111');
  g.beginPath();
  g.arc(0, 0.0, 0.36, 0.35, Math.PI - 0.35);
  g.stroke();
  if (hat) {
    g.fillStyle = hat;
    g.fillRect(-0.36, -0.68, 0.72, 0.1);
    g.fillRect(-0.24, -1.08, 0.48, 0.42);
  }
  g.restore();
}
// ---------- the things themselves
export const RULES = [
  ['june', '1. Knock.'],
  ['june', '2. Nobody touches the tapes.'],
  ['june', '3. No grown ups.'],
  ['toby', '3a. Mom can.'],
  ['dez', '4. If you find it you name it'],
  ['june', '5. Toby gets ONE vote.'],
  ['dez', '6. The quarter jar is not a bank'],
  ['june', '7. What we hear up here stays up here.'],
  ['toby', '8. NOBODY MOVE IT.'],
] as [Hand, string][];
/** who grew how much: height in metres, when, who wrote it down */
export const GREW: [string, string, number, Hand][] = [
  ['Toby', '1982', 1.06, 'mom'],
  ['Toby', '1983', 1.115, 'mom'],
  ['Toby', 'Sept 84', 1.165, 'mom'],
  ['Toby', '85', 1.215, 'june'],
  ['Toby', '86', 1.265, 'june'],
  ['June', '1982', 1.29, 'mom'],
  ['June', '1983', 1.335, 'mom'],
  ['June', 'Sept 84', 1.385, 'mom'],
  ['June', '85', 1.445, 'june'],
  ['June', '86', 1.5, 'june'],
];
export const JARS = [
  'RAIN, 4 JULY',
  'DIRT (GOOD)',
  'TOOTH',
  'THUNDER. SHUT!',
  'THE LAKE',
  'WASPS, DEAD?',
  'MOOSE HAIR',
  'KEYS TO WHAT',
  'SNOW 1985',
  'BEST ROCKS',
  'SECOND BEST',
];
export const BOXES = ['KITCHEN (L.)', "L.'S BOOKS", 'WINTER COATS', 'LATER', 'XMAS', "DON'T KNOW", 'SEWING', 'WORK SHOES ETC.'];
export const TAPES = [
  'Refrigerator, night',
  'Ice, first',
  'Dad, not talking',
  'Moose, dreaming',
  'Rain on the truck',
  'Screen door x9',
  'Toby, being quiet (blank)',
];
export const PARTS = [
  'bolts, small',
  'bolts, not small',
  'washers',
  'cotter pins',
  'fuses',
  "Ray's mystery parts",
  'springs',
  'off the Olds',
  'keep!',
  'ask Ray',
];
export const TAGS = ['EAST', 'HEAD', 'THIS WAY UP', 'WARM', 'NOT A BANK', 'SPY HOLE', 'KICK HERE', 'D. WHITLOCK', 'OUT', 'BASE'];
/** a place in town (metres, as in src/levels/town.ts) on Dez's map: 0 to 1 from the left, 0 to 1 from the top */
export const onMap = (x: number, z: number): [number, number] => [(x + 105) / 230, (z + 85) / 160];
const P: Record<string, [w: number, h: number, f: Draw]> = {
  rules: [
    560,
    520,
    (g, w, h) => {
      const r = rng(5);
      g.fillStyle = '#6d5a40';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 5; i++) {
        g.fillStyle = `rgba(${r() < 0.5 ? '30,18,8' : '190,160,120'},.12)`;
        g.fillRect((i * w) / 5, 0, w / 5 - 3, h);
        g.fillStyle = 'rgba(20,10,4,.5)';
        g.fillRect((i * w) / 5 + w / 5 - 3, 0, 3, h);
      }
      g.save();
      g.translate(w / 2, h / 2);
      g.rotate(-0.012);
      g.fillStyle = '#ece2c8';
      g.fillRect(-w * 0.45, -h * 0.47, w * 0.9, h * 0.94);
      g.translate(-w * 0.45, -h * 0.47);
      hand(g, 'june', 'RULES', w * 0.45, 40, 54, { align: 'center', col: '#a83226' });
      line(
        g,
        [
          [w * 0.28, 68],
          [w * 0.63, 65],
        ],
        '#a83226',
        4,
      );
      RULES.forEach(([who, t], i) => {
        const y = 100 + i * 45;
        hand(g, who, t, who === 'toby' && i === 3 ? 62 : who === 'dez' ? 34 : 24, y, who === 'dez' ? 21 : who === 'toby' ? 31 : 29, {
          w: w * 0.84,
          col: who === 'dez' ? ['#2f5a8a', '#a83226'][i % 2] : who === 'toby' ? (i === 3 ? '#3f7a48' : '#b8402e') : '#22314e',
          seed: i,
        });
      });
      g.restore();
      for (const [x, y] of [
        [40, 30],
        [w - 40, 24],
        [44, h - 28],
        [w - 42, h - 26],
      ])
        dot(g, x, y, 5, '#b8b4a8');
    },
  ],
  rules2: [
    420,
    128,
    (g, w, h) => {
      sheet(g, w, h, '#f1ead6', 7);
      hand(g, 'june', '3b. Dad, if he brings food.', 16, 32, 30, { w: w - 30 });
      hand(g, 'toby', '3c. AND IF HE KNOCKS', 26, 66, 25, { w: w - 40, col: '#3f7a48' });
      hand(g, 'dez', '9. Wren never has to knock', 22, 103, 19, { col: '#2f5a8a', w: w - 40 });
    },
  ],
  marks: [
    196,
    1212,
    (g, w, h) => {
      /* a board from 0.3 to 1.62 m. It hung in the kitchen once. It came along */
      const r = rng(11);
      g.fillStyle = '#c4a26e';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 70; i++) {
        g.fillStyle = `rgba(${r() < 0.6 ? '90,56,24' : '240,214,160'},${r.r(0.04, 0.14)})`;
        g.fillRect(r() * w, r() * h, r.r(1, 3), r.r(90, 520));
      }
      const Y = (m: number) => h * (1 - (m - 0.3) / 1.32);
      const put = (n: string, d: string, m: number, who: Hand, col?: string, x = 10) => {
        const y = Y(m);
        line(g, [[x > 50 ? 92 : 5, y], [x > 50 ? w - 4 : x < 10 ? 100 : w - 5, y + 1]], col || (who === 'mom' ? '#2b3f78' : '#2a231a'), 3.4); // prettier-ignore
        hand(g, who, `${n} ${d}`, x, y - 13, 22, {
          w: x > 50 ? w - x - 6 : x < 10 ? 90 : w - 22,
          col: col || (who === 'mom' ? '#23356c' : '#1e1a14'),
        });
      };
      hand(g, 'mom', 'If we ever move,', 12, 20, 19, { w: w - 20, col: '#23356c' });
      hand(g, 'mom', 'this comes too.', 12, 41, 19, { w: w - 20, col: '#23356c' });
      /* where two of them have been the same height, one keeps to the left and one to the right */
      const side: Record<string, number> = { 'Toby 86': 104, 'June 1982': 6, 'June 85': 6, 'June 86': 6 };
      GREW.forEach(([n, d, m, who]) => put(n, d, m, who, undefined, side[n + ' ' + d]));
      put('DEZ', 'JUNE 85', 1.47, 'ray', '#4a2a1c', 104);
      put('DEZ', '86', 1.53, 'ray', '#4a2a1c', 104);
      hand(g, 'june', '(hair)', 142, Y(1.53) + 11, 15, { col: '#a83226' });
      put('MOOSE', '', 0.36, 'toby', '#3f7a48');
      put('MOOSE', 'BACK LEGS', 0.52, 'toby', '#3f7a48');
      hand(g, 'toby', "I'M STILL GOING", 14, Y(0.84), 20, { w: w - 26, col: '#b8402e' });
      line(g, [[w / 2, Y(0.89)], [w / 2, Y(1.0)]], '#b8402e', 3.4); // prettier-ignore
      line(g, [[w / 2 - 9, Y(0.975)], [w / 2, Y(1.0)], [w / 2 + 9, Y(0.975)]], '#b8402e', 3.4); // prettier-ignore
    },
  ],
  wrenmark: [
    196,
    92,
    (g, w, h) => {
      /* pinned over the board at 1.42 m: one line with two years on it, and it is the same line */
      sheet(g, w, h, '#f1ead6', 5);
      line(g, [[4, 62], [w - 4, 63]], '#2f6a8c', 3.4); // prettier-ignore
      hand(g, 'wren', 'Wren, 1951', 12, 44, 25, { w: w - 22 });
      hand(g, 'june', 'Wren, 1986', 12, 80, 22, { w: w - 22, col: '#22314e' });
    },
  ],
  map: [
    720,
    500,
    (g, w, h) => {
      /* the real town: same roads, same corners as src/levels/town.ts. See `onMap` */
      sheet(g, w, h, '#ede3c6', 21);
      for (let x = 0; x < w; x += 18)
        line(
          g,
          [
            [x, 0],
            [x, h],
          ],
          'rgba(70,120,140,.2)',
          1,
        );
      for (let y = 0; y < h; y += 18)
        line(
          g,
          [
            [0, y],
            [w, y],
          ],
          'rgba(70,120,140,.2)',
          1,
        );
      const M = (x: number, z: number) => onMap(x, z).map((q, i) => q * (i ? h : w)),
        road = (p: number[][], t: number) => {
          const q = p.map(([x, z]) => M(x, z));
          line(g, q, '#5a4a38', t + 4);
          line(g, q, '#f3ecd6', t);
        };
      /* the lake, and the pier that goes out to look at it */
      const sh = M(0, 53)[1];
      g.fillStyle = 'rgba(70,120,150,.45)';
      g.beginPath();
      g.moveTo(0, h);
      for (let x = 0; x <= w; x += 12) g.lineTo(x, sh + 3 * Math.sin(x * 0.05) + 2 * Math.sin(x * 0.13));
      g.lineTo(w, h);
      g.fill();
      for (let i = 1; i < 4; i++)
        line(
          g,
          Array.from({ length: 61 }, (_, k) => [k * 12, sh + i * 11 + 3 * Math.sin(k * 0.6)]),
          `rgba(50,100,130,${0.4 - i * 0.09})`,
          1.4,
        );
      line(g, [M(12, 50), M(12, 74)], '#6a5238', 6);
      /* the hill, by somebody who has been up it */
      for (let i = 0; i < 9; i++)
        line(
          g,
          Array.from({ length: 15 }, (_, k) => [30 + i * 78 + k * 4, 34 + (i % 3) * 20 - 12 * Math.sin((k / 14) * Math.PI)]),
          'rgba(110,90,60,.55)',
          2,
        );
      road(
        [
          [-66, 40],
          [-66, -84],
        ],
        8,
      );
      road(
        [
          [84, 40],
          [84, -84],
        ],
        8,
      );
      road(
        [
          [-105, 40],
          [126, 40],
        ],
        9,
      );
      road(
        [
          [-66, -12],
          [84, -12],
        ],
        12,
      );
      road(
        [
          [-78, -12],
          [-66, -12],
        ],
        7,
      );
      const r = rng(21);
      const lot = (x: number, z: number, W: number, D: number, c: string) => {
        const [X, Y] = M(x, z);
        g.fillStyle = c;
        g.fillRect(X - W * 1.5, Y - D * 1.5, W * 3, D * 3);
        g.strokeStyle = 'rgba(60,40,20,.55)';
        g.lineWidth = 1.2;
        g.strokeRect(X - W * 1.5, Y - D * 1.5, W * 3, D * 3);
      };
      for (const x of [-54, -44.6, -34.4, -24.2, -7, 18, 34, 44.5, 56]) lot(x, -23, 8, 6, r.pick(['#b8a888', '#a89478', '#c8b48c']));
      for (const x of [-54, -44, -35.4, -26, -16, -5.4, 3.4, 12.6, 22, 31.4, 41, 50.6]) lot(x, -1, 7, 5, r.pick(['#b8a888', '#a89478', '#c8b48c']));
      for (const x of [-84, -48, -30, -12, 7, 26, 45, 64, 102, 121]) lot(x, 26, 6, 5, x === -30 ? '#c8705a' : '#cfc3a4');
      lot(-78, -12, 8, 7, '#a83226');
      /* the ten lamps of Main Street */
      for (let i = 0; i < 10; i++) {
        const [X, Y] = M(-72.6 + i * 15.6, i % 2 ? -7.6 : -16.4);
        dot(g, X, Y, 4.4, '#d99a2a');
      }
      hand(g, 'june', 'MARROW, corrected', w / 2, 22, 27, { align: 'center', col: '#22314e' });
      const L = (t: string, x: number, z: number, c = '#3a342c', s = 14) => {
        const [X, Y] = M(x, z);
        g.font = `600 ${s}px ${FONT.ov}`;
        g.fillStyle = c;
        g.textAlign = 'left';
        g.fillText(t, X, Y);
      };
      L('US', -84, 2, '#a83226', 17);
      L('M.', -33, 35.5, '#a83226', 13);
      L('puddle, 4 days', -62, 9.4, '#2f5a8a');
      L('puddle, 9 days (record)', 4, 13, '#2f5a8a');
      L('dog, fine', -46, -33);
      L('dog, NOT fine', 40, -36, '#a83226');
      L('dog. It is a cat', 58, 18.5);
      for (const [n, x] of [
        ['1', -48],
        ['2', 9],
        ['3', 63],
      ] as [string, number][])
        L('drain ' + n, x, -9.8, '#5a4a7a', 13);
      L('short cut', -103, -60, '#3f7a48');
      L('shorter cut', -103, -54, '#3f7a48');
      L('do not', -103, -48, '#a83226');
      line(g, [M(-88, -46), M(-92, -30), M(-86, -20)], '#3f7a48', 3, [7, 7]);
      L('LAKE. They say 90 feet. Who measured?', -98, 68, '#20465e', 16);
      L('ten lamps. I counted. Toby says eleven', -30, -44, '#8a5a14', 13);
      /* a compass that means it */
      g.save();
      g.translate(w - 40, 62);
      line(
        g,
        [
          [0, 24],
          [0, -24],
        ],
        '#22314e',
        3,
      );
      line(
        g,
        [
          [-8, -13],
          [0, -25],
          [8, -13],
        ],
        '#22314e',
        3,
      );
      g.restore();
      hand(g, 'dez', 'D. WHITLOCK 1986', w - 198, h - 18, 15, { col: '#2f5a8a' });
    },
  ],
  drains: [
    360,
    270,
    (g, w, h) => {
      sheet(g, w, h, '#dfe6e2', 31);
      hand(g, 'june', 'WHAT IS UNDER MAIN STREET', w / 2, 20, 18, { align: 'center', w: w - 20 });
      line(
        g,
        [
          [20, 62],
          [w - 20, 60],
        ],
        '#3a342c',
        3,
      );
      for (const [x, n] of [
        [70, '1'],
        [180, '2'],
        [292, '3'],
      ] as [number, string][]) {
        line(
          g,
          [
            [x, 62],
            [x, 128],
          ],
          '#5a4a7a',
          7,
        );
        hand(g, 'dez', n, x - 5, 48, 13, { col: '#5a4a7a' });
      }
      line(
        g,
        [
          [70, 128],
          [180, 140],
          [292, 158],
          [340, 176],
        ],
        '#5a4a7a',
        11,
      );
      line(
        g,
        [
          [70, 128],
          [180, 140],
          [292, 158],
          [340, 176],
        ],
        '#cfd9d6',
        6,
      );
      g.font = `600 13px ${FONT.ov}`;
      g.fillStyle = '#3a342c';
      g.textAlign = 'left';
      g.fillText('1: leaves. 2: a shoe (not mine).', 24, 196);
      g.fillText('3: you can hear the lake in it', 24, 216);
      g.fillText('    if you lie down.', 24, 234);
      hand(g, 'toby', 'I LAY DOWN', 226, 246, 17, { col: '#b8402e' });
    },
  ],
  dogs: [
    260,
    360,
    (g, w, h) => {
      sheet(g, w, h, '#efe6cf', 41);
      for (let y = 52; y < h; y += 26)
        line(
          g,
          [
            [0, y],
            [w, y],
          ],
          'rgba(60,110,150,.3)',
          1,
        );
      line(
        g,
        [
          [178, 34],
          [178, h],
        ],
        'rgba(180,60,50,.4)',
        1.5,
      );
      hand(g, 'june', 'EVERY DOG', w / 2, 20, 23, { align: 'center' });
      const rows = [
        ['Moose', '10'],
        ['Baron', '4'],
        ["The Hales' dog", '?'],
        ['Biscuit', '9'],
        ["Mrs. Laine's", '7'],
        ['Biscuit (other)', '3'],
        ['Duke. Is a cat', '-'],
        ['Princess', '1'],
        ['dog by the dam', '8'],
      ];
      g.font = `600 17px ${FONT.ov}`;
      g.textAlign = 'left';
      rows.forEach(([a, n], i) => {
        g.fillStyle = '#2f3a44';
        g.fillText(a, 14, 66 + i * 26);
        g.fillText(n, 200, 66 + i * 26);
      });
      hand(g, 'toby', 'MOOSE 11', 120, h - 24, 22, { col: '#3f7a48' });
    },
  ],
  contest: [
    230,
    310,
    (g, w, h) => {
      g.fillStyle = '#e8d9a8';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#1f3f44';
      g.fillRect(0, 0, w, 84);
      g.fillStyle = '#f0dca4';
      fit(g, 'SOUNDS OF', w / 2, 27, w * 0.84, 34, FONT.cap);
      fit(g, 'HOME', w / 2, 61, w * 0.84, 38, FONT.cap);
      g.fillStyle = '#2a231a';
      fit(g, 'A contest for young people', w / 2, 104, w * 0.86, 17, FONT.ov, 700);
      fit(g, 'with a tape recorder', w / 2, 124, w * 0.86, 17, FONT.ov, 700);
      for (let i = 0; i < 46; i++) {
        const a = 26 * Math.abs(Math.sin(i * 0.7) * Math.cos(i * 0.21)) + 3;
        g.fillStyle = '#c8502c';
        g.fillRect(16 + i * 4.3, 172 - a, 2.6, a * 2);
      }
      g.fillStyle = '#2a231a';
      fit(g, 'One tape. Ten sounds.', w / 2, 224, w * 0.86, 16, FONT.ov, 600);
      fit(g, 'In the mail by', w / 2, 248, w * 0.8, 16, FONT.ov, 600);
      fit(g, 'OCTOBER 31', w / 2, 274, w * 0.84, 30, FONT.cap);
      age(g, w, h, 0.5, 51);
    },
  ],
  band: [
    330,
    440,
    (g, w, h) => {
      const q = g.createLinearGradient(0, 0, 0, h);
      q.addColorStop(0, '#16303c');
      q.addColorStop(0.6, '#c8602c');
      q.addColorStop(1, '#f0c060');
      g.fillStyle = q;
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 9; i++)
        line(
          g,
          [
            [0, h * 0.62 + i * i * 2.4],
            [w, h * 0.62 + i * i * 2.4],
          ],
          `rgba(20,40,50,${0.7 - i * 0.05})`,
          3,
        );
      /* a radio mast in a field, and three people looking at it from a long way off */
      line(
        g,
        [
          [w * 0.62, h * 0.62],
          [w * 0.66, h * 0.16],
          [w * 0.7, h * 0.62],
        ],
        '#0e1c22',
        4,
      );
      for (let i = 0; i < 7; i++)
        line(
          g,
          [
            [w * (0.625 + i * 0.005), h * (0.58 - i * 0.06)],
            [w * (0.695 - i * 0.005), h * (0.55 - i * 0.06)],
          ],
          '#0e1c22',
          2,
        );
      dot(g, w * 0.66, h * 0.155, 5, '#f8e8b0');
      for (let i = 1; i < 5; i++) {
        g.strokeStyle = `rgba(248,232,176,${0.5 - i * 0.09})`;
        g.lineWidth = 3;
        g.beginPath();
        g.arc(w * 0.66, h * 0.155, i * 17, 0, TAU);
        g.stroke();
      }
      for (const [x, s] of [
        [0.16, 1],
        [0.24, 0.9],
        [0.31, 1.06],
      ]) {
        g.fillStyle = '#0e1c22';
        g.fillRect(w * x, h * 0.62 - 34 * s, 9 * s, 34 * s);
        dot(g, w * x + 4.5 * s, h * 0.62 - 39 * s, 5.5 * s, '#0e1c22');
      }
      g.fillStyle = '#f8ecc8';
      fit(g, 'Night', w * 0.3, h * 0.11, w * 0.5, 62, FONT.cap);
      fit(g, 'Signals', w * 0.34, h * 0.23, w * 0.58, 62, FONT.cap);
      g.fillStyle = '#16303c';
      fit(g, 'TOO FAR TO TOUR', w / 2, h * 0.93, w * 0.86, 22, FONT.ov, 800);
      age(g, w, h, 0.7, 61);
    },
  ],
  nobody: [
    400,
    270,
    (g, w, h) => {
      sheet(g, w, h, '#efe8d2', 71);
      hand(g, 'june', 'NOBODY', w / 2, 64, 82, { align: 'center', col: '#a83226', w: w * 0.9 });
      hand(g, 'june', 'MOVE IT', w / 2, 146, 82, { align: 'center', col: '#a83226', w: w * 0.9 });
      hand(g, 'june', 'This means until he does it himself.', w / 2, 214, 20, { align: 'center', w: w * 0.88 });
      hand(g, 'dez', 'or you, Dez', w / 2, 245, 13, { align: 'center', col: '#2f5a8a' });
    },
  ],
  donot: [
    200,
    120,
    (g, w, h) => {
      sheet(g, w, h, '#f1ead6', 73);
      hand(g, 'toby', 'NOT YET!!', w / 2, 40, 38, { align: 'center', col: '#b8402e', w: w * 0.9 });
      hand(g, 'toby', '1 MISSING', w / 2, 88, 24, { align: 'center', col: '#2f6a8c', w: w * 0.86 });
    },
  ],
  crossing: [
    280,
    170,
    (g, w, h) => {
      g.fillStyle = '#e0b13c';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#2a231a';
      g.lineWidth = 7;
      g.strokeRect(9, 9, w - 18, h - 18);
      hand(g, 'june', 'CROSSING', w / 2, 58, 48, { align: 'center', col: '#1e1a14', w: w * 0.82 });
      hand(g, 'toby', 'ONE PERSON OR ONE MOOSE', w / 2, 114, 22, { align: 'center', col: '#a83226', w: w * 0.82 });
      age(g, w, h, 0.6, 74);
    },
  ],
  cleaners: [
    330,
    190,
    (g, w, h) => {
      g.fillStyle = '#e8ece8';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#2f5f6a';
      fit(g, 'Ideal Cleaners', w / 2, 58, w * 0.84, 50, FONT.cap);
      fit(g, 'Main Street, Marrow. Your good things, ready when you are.', w / 2, 98, w * 0.86, 15, FONT.ov, 600);
      g.fillStyle = '#f0c8c0';
      g.fillRect(w * 0.27, 118, w * 0.46, 56);
      g.fillStyle = '#3a2420';
      g.font = `400 15px ${FONT.cp}`;
      g.textAlign = 'center';
      g.fillText('MAKI, L.  1 GOWN', w / 2, 138);
      g.fillText('READY FRI OCT 26 84', w / 2, 158);
    },
  ],
  calendar: [
    280,
    430,
    (g, w, h) => {
      sheet(g, w, h, '#f1e9d2', 81);
      const q = g.createLinearGradient(0, 0, 0, 170);
      q.addColorStop(0, '#7fa8b8');
      q.addColorStop(1, '#e8c890');
      g.fillStyle = q;
      g.fillRect(12, 12, w - 24, 156);
      /* the picture for October: one cow, not sure about you */
      g.fillStyle = '#7a8a3c';
      g.fillRect(12, 118, w - 24, 50);
      g.fillStyle = '#efe8da';
      g.fillRect(92, 74, 92, 46);
      g.fillRect(172, 58, 34, 32);
      for (const x of [98, 118, 160, 176]) g.fillRect(x, 116, 9, 28);
      g.fillStyle = '#2c241e';
      g.fillRect(108, 78, 32, 24);
      g.fillRect(156, 92, 22, 20);
      g.fillRect(176, 60, 10, 12);
      dot(g, 196, 70, 2.6, '#1a1410');
      g.fillStyle = '#7a2f24';
      fit(g, 'HOLMQUIST FEED & SEED', w / 2, 186, w * 0.86, 21, FONT.ov, 800);
      fit(g, 'OCTOBER 1986', w / 2, 214, w * 0.8, 26, FONT.cap);
      month(g, 16, 236, w - 32, h - 248, 3, 31);
      /* every night the porch light was on, he makes a stroke. Nobody has asked */
      for (let d = 1; d <= 19; d++) {
        const c = (d - 1 + 3) % 7,
          k = Math.floor((d - 1 + 3) / 7),
          cw = (w - 32) / 7,
          ch = (h - 248 - 16) / 5;
        line(
          g,
          [
            [16 + c * cw + cw * 0.62, 252 + k * ch + ch * 0.76],
            [16 + c * cw + cw * 0.84, 252 + k * ch + ch * 0.4],
          ],
          '#3a5a9a',
          2.4,
        );
      }
    },
  ],
  oldmonth: [
    280,
    200,
    (g, w, h) => {
      sheet(g, w, h, '#e4d8b8', 83, 2);
      g.fillStyle = '#7a2f24';
      fit(g, 'OCTOBER 1984', w / 2, 20, w * 0.8, 24, FONT.cap);
      month(g, 16, 36, w - 32, h - 44, 1, 31);
      hand(g, 'mom', 'Dentist, J.', 146, 92, 11, { w: 60 });
      hand(g, 'mom', 'T. skates!', 190, 122, 11, { w: 60 });
    },
  ],
  numbers: [
    220,
    290,
    (g, w, h) => {
      sheet(g, w, h, '#efe6cf', 85, 1.5);
      hand(g, 'ray', 'If it rings', w / 2, 22, 21, { align: 'center' });
      const l = [
        'A ditch: go.',
        'The lake: go, call me.',
        'Gil: be nice.',
        'The county: no.',
        'Fern: say yes.',
        "Don't know: write it",
        'down. THE NUMBER TOO.',
      ];
      l.forEach((t, i) => hand(g, 'ray', t, 14, 56 + i * 29, 15, { w: w - 28 }));
      hand(g, 'june', 'Eat something. J.', 40, h - 22, 17, { col: '#a83226' });
    },
  ],
  prices: [
    300,
    250,
    (g, w, h) => {
      g.fillStyle = '#26443a';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#e8dcb8';
      g.lineWidth = 3;
      g.strokeRect(8, 8, w - 16, h - 16);
      g.fillStyle = '#e8dcb8';
      fit(g, 'OUT OF', w / 2, 34, w * 0.6, 28, FONT.cap);
      g.textAlign = 'left';
      [
        ['a snowbank', '15'],
        ['a ditch', '20'],
        ["somebody's porch", '30'],
        ['the lake', '60'],
      ].forEach(([a, n], i) => {
        g.font = `700 21px ${FONT.ov}`;
        g.textAlign = 'left';
        g.fillText(a, 28, 74 + i * 33);
        g.textAlign = 'right';
        g.fillText('$' + n, w - 28, 74 + i * 33);
      });
      g.textAlign = 'center';
      fit(g, 'The lake, again: free, but you', w / 2, 204, w * 0.84, 16, FONT.ov, 700);
      fit(g, 'have to tell me how.', w / 2, 224, w * 0.84, 16, FONT.ov, 700);
      age(g, w, h, 1, 87);
    },
  ],
  shop: [
    460,
    130,
    (g, w, h) => {
      g.fillStyle = '#2f5a4a';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#f0e2bc';
      fit(g, 'MAKI TOWING', w / 2, 50, w * 0.88, 62, FONT.cap);
      fit(g, 'We come and get you', w / 2, 102, w * 0.7, 24, FONT.ov, 700);
      age(g, w, h, 1.5, 88);
    },
  ],
  pop: [
    300,
    120,
    (g, w, h) => {
      g.fillStyle = '#b8402e';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#f4e6c8';
      fit(g, 'Loon Pop', w / 2, 52, w * 0.8, 66, FONT.cap);
      fit(g, 'Cold enough', w / 2, 100, w * 0.5, 18, FONT.ov, 700);
      age(g, w, h, 1.2, 89);
    },
  ],
  tires: [
    300,
    110,
    (g, w, h) => {
      g.fillStyle = '#e0b13c';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#1e2a38';
      fit(g, 'NORTH ARROW', w / 2, 42, w * 0.86, 44, FONT.ov, 800);
      fit(g, 'tires that know the way home', w / 2, 84, w * 0.84, 19, FONT.ov, 600);
      age(g, w, h, 2, 90);
    },
  ],
  oil: [
    150,
    150,
    (g, w, h) => {
      g.fillStyle = '#1f3f64';
      g.fillRect(0, 0, w, h);
      dot(g, w / 2, 62, 40, '#e8d8a8');
      g.fillStyle = '#1f3f64';
      fit(g, 'PENN-', w / 2, 52, 66, 21, FONT.ov, 800);
      fit(g, 'INSULA', w / 2, 74, 66, 21, FONT.ov, 800);
      g.fillStyle = '#e8d8a8';
      fit(g, 'MOTOR OIL', w / 2, 124, w * 0.84, 22, FONT.ov, 800);
      age(g, w, h, 1, 91);
    },
  ],
  fuel: [
    300,
    120,
    (g, w, h) => {
      g.fillStyle = '#4a5a5e';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#e6dcc0';
      fit(g, 'MARROW FUEL & ICE', w / 2, 44, w * 0.88, 40, FONT.ov, 800);
      fit(g, 'one or the other', w / 2, 88, w * 0.6, 20, FONT.ov, 600);
      age(g, w, h, 3, 92);
    },
  ],
  photo: [
    240,
    180,
    (g, w, h) => {
      g.fillStyle = '#efe8d8';
      g.fillRect(0, 0, w, h);
      const q = g.createLinearGradient(0, 10, 0, h - 40);
      q.addColorStop(0, '#d8b48a');
      q.addColorStop(1, '#8a6a4a');
      g.fillStyle = q;
      g.fillRect(10, 10, w - 20, h - 44);
      /* the truck on the day it came, and somebody on the hood with her arms up */
      g.fillStyle = '#2f5a4a';
      g.fillRect(40, 84, 130, 36);
      g.fillRect(104, 58, 46, 30);
      g.fillStyle = '#1a1612';
      dot(g, 66, 122, 12, '#1a1612');
      dot(g, 146, 122, 12, '#1a1612');
      line(
        g,
        [
          [44, 84],
          [34, 44],
        ],
        '#3a3028',
        4,
      );
      g.fillStyle = '#f4f0e4';
      g.fillRect(158, 52, 13, 34);
      dot(g, 164, 45, 7, '#c89a78');
      g.fillStyle = '#8a4a24';
      g.fillRect(157, 37, 14, 7);
      line(
        g,
        [
          [158, 58],
          [146, 36],
        ],
        '#c89a78',
        4,
      );
      line(
        g,
        [
          [171, 58],
          [184, 37],
        ],
        '#c89a78',
        4,
      );
      hand(g, 'mom', 'She runs! May 77', w / 2, h - 17, 18, { align: 'center' });
    },
  ],
  peg: [
    640,
    300,
    (g, w, h) => {
      g.fillStyle = '#a8895e';
      g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(30,16,6,.55)';
      for (let x = 8; x < w; x += 14) for (let y = 8; y < h; y += 14) g.fillRect(x, y, 3, 3);
      g.strokeStyle = '#efe6cf';
      g.lineWidth = 3.4;
      const o = (f: () => void) => {
        g.beginPath();
        f();
        g.stroke();
      };
      /* outlines, so that everything comes home */
      const spanner = (x: number, y: number, l: number) =>
        o(() => {
          g.moveTo(x - 5, y);
          g.lineTo(x - 5, y + l);
          g.arc(x, y + l + 9, 11, Math.PI * 1.2, Math.PI * 1.8, true);
          g.lineTo(x + 5, y);
          g.arc(x, y - 9, 11, Math.PI * 0.2, Math.PI * 0.8, true);
        });
      for (let i = 0; i < 7; i++) spanner(36 + i * 34, 48, 60 + i * 11);
      o(() => g.rect(300, 40, 20, 118));
      o(() => g.rect(284, 26, 54, 26));
      o(() => {
        g.arc(410, 96, 46, 0.6, TAU - 0.4);
      });
      o(() => {
        g.moveTo(490, 46);
        g.lineTo(600, 58);
        g.lineTo(600, 70);
        g.lineTo(500, 92);
        g.closePath();
      });
      /* a shape that is not a tool */
      frog(g, 560, 190, 52, 'rgba(0,0,0,0)');
      hand(g, 'ray', "Toby's. Bring back", 474, 250, 15, { col: '#efe6cf' });
      hand(g, 'ray', 'the 9/16', 30, 270, 17, { col: '#efe6cf' });
      age(g, w, h, 1, 93);
    },
  ],
  news: [
    260,
    350,
    (g, w, h) => {
      const r = rng(95);
      sheet(g, w, h, '#dcd3bc', 95);
      g.fillStyle = '#26221c';
      fit(g, 'Marrow Current', w / 2, 24, w * 0.86, 30, FONT.cap);
      line(
        g,
        [
          [12, 42],
          [w - 12, 42],
        ],
        '#26221c',
        2,
      );
      fit(g, "LAKE LOWEST SINCE '51", w / 2, 60, w * 0.88, 24, FONT.ov, 800);
      for (let c = 0; c < 3; c++)
        for (let i = 0; i < 24; i++) {
          if (c === 1 && i < 10) continue;
          g.fillStyle = 'rgba(40,34,26,.55)';
          g.fillRect(14 + c * 80, 82 + i * 11, r.r(50, 72), 3.4);
        }
      g.fillStyle = '#8a8474';
      g.fillRect(94, 80, 74, 100);
    },
  ],
  still: [
    270,
    330,
    (g, w, h) => {
      /* Wren's: a page from Dez's pad, both sides, in pencil. What has not changed */
      sheet(g, w, h, '#f1ead6', 97);
      for (let y = 40; y < h; y += 24)
        line(
          g,
          [
            [0, y],
            [w, y],
          ],
          'rgba(70,120,150,.28)',
          1,
        );
      hand(g, 'wren', 'Still here', 18, 30, 25);
      [
        'the lake',
        'the hill. two houses more',
        "Kivela's third step",
        'pasties',
        'gulls',
        'the smell of the lake at night',
        'Fern. taller',
        'Me',
      ].forEach((t, i) => hand(g, 'wren', t, 18, 73 + i * 24, 18, { w: w - 34, seed: i }));
      line(
        g,
        [
          [16, 254],
          [46, 252],
        ],
        '#4a4640',
        1.6,
      );
      hand(g, 'dez', 'and us', 158, 290, 14, { col: '#2f5a8a' });
    },
  ],
  lift: [
    240,
    110,
    (g, w, h) => {
      sheet(g, w, h, '#efe6cf', 121);
      hand(g, 'toby', 'MOOSE LIFT', w / 2, 36, 38, { align: 'center', w: w - 16, col: '#b8402e' });
      hand(g, 'dez', 'max 1 Moose', w / 2, 82, 19, { align: 'center', col: '#2f5a8a' });
    },
  ],
  keys: [
    420,
    64,
    (g, w, h) => {
      g.fillStyle = '#8a6a44';
      g.fillRect(0, 0, w, h);
      hand(g, 'ray', 'Keys. Not all of them yours', w / 2, h / 2, 26, { align: 'center', w: w - 20, col: '#efe6cf' });
    },
  ],
  frog1: [
    190,
    250,
    (g, w, h) => (
      sheet(g, w, h, '#f1ead6', 101),
      frog(g, w / 2, 110, 66),
      hand(g, 'toby', 'FROG, NORMAL', w / 2, 214, 20, { align: 'center', w: w - 20 })
    ),
  ],
  frog2: [
    190,
    250,
    (g, w, h) => (
      sheet(g, w, h, '#f1ead6', 102),
      frog(g, w / 2, 122, 60, '#4a8a3c', '#2a231a'),
      hand(g, 'toby', 'FROG, AT CHURCH', w / 2, 220, 20, { align: 'center', w: w - 20 })
    ),
  ],
  frog3: [
    190,
    250,
    (g, w, h) => {
      sheet(g, w, h, '#27394a', 103);
      frog(g, w / 2, 130, 50, '#7fb06a');
      dot(g, w / 2, 48, 14, '#f0d890');
      for (let i = 0; i < 9; i++) dot(g, w / 2 + Math.sin(i * 2.1) * 40, 48 + Math.cos(i * 1.7) * 26, 2.4, '#f4ecd0');
      hand(g, 'toby', 'HOME', w / 2, 216, 30, { align: 'center', col: '#f0d890' });
    },
  ],
  sums: [
    150,
    180,
    (g, w, h) => {
      /* the front of Mr. Sums */
      g.fillStyle = '#4a7a8c';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#1a0f0c';
      g.fillRect(18, 58, w - 36, 34);
      g.fillStyle = '#e8dcb8';
      fit(g, 'MR. SUMS', w / 2, 112, w * 0.8, 22, FONT.ov, 800);
      for (let i = 0; i < 12; i++) {
        g.fillStyle = i === 11 ? '#c8502c' : '#e8dcb8';
        g.fillRect(24 + (i % 4) * 27, 126 + Math.floor(i / 4) * 16, 20, 11);
      }
    },
  ],
  shoe: [
    230,
    110,
    (g, w, h) => {
      g.fillStyle = '#e8e4d6';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#3f6a78';
      g.fillRect(0, 0, w, 24);
      g.fillStyle = '#f2ecdc';
      fit(g, 'HOLLIS CLINIC & CHAPEL SHOE CO.', w / 2, 13, w * 0.92, 13, FONT.ov, 800);
      g.fillStyle = '#2a2620';
      fit(g, 'White, 7 1/2', w / 2, 56, w * 0.8, 34, FONT.cp, 700);
      hand(g, 'june', 'TAPES. Ask.', w / 2, 92, 20, { align: 'center', col: '#a83226' });
    },
  ],
};
/** the days, with the first one in the right place */
function month(g: G, x: number, y: number, w: number, h: number, first: number, n: number) {
  const cw = w / 7,
    ch = (h - 16) / 5;
  g.fillStyle = '#5a4a38';
  g.font = `800 11px ${FONT.ov}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  [...'SMTWTFS'].forEach((d, i) => g.fillText(d, x + (i + 0.5) * cw, y + 6));
  for (let d = 1; d <= n; d++) {
    const c = (d - 1 + first) % 7,
      k = Math.floor((d - 1 + first) / 7);
    g.strokeStyle = 'rgba(90,74,56,.4)';
    g.lineWidth = 1;
    g.strokeRect(x + c * cw, y + 16 + k * ch, cw, ch);
    g.fillStyle = c ? '#2a231a' : '#a83226';
    g.font = `800 ${Math.min(13, ch * 0.5)}px ${FONT.ov}`;
    g.fillText(String(d), x + c * cw + cw * 0.28, y + 16 + k * ch + ch * 0.34);
  }
}
/* small things that come in rows */
JARS.forEach(
  (t, i) =>
    (P['jar' + i] = [
      150,
      62,
      (g, w, h) => (
        sheet(g, w, h, ['#f1ead6', '#e8dcb0', '#d8e4e0'][i % 3], 110 + i),
        hand(g, 'toby', t, w / 2, h / 2 + 1, 24, { align: 'center', w: w - 14, seed: i })
      ),
    ]),
);
/* masking tape on what the neighbors brought. Nobody's hand here may look like Linnea's */
['HALE. 350', 'M. KOSKI. EAT', 'LUND', 'the Ahos', "Laine. It's noodles"].forEach(
  (t, i) =>
    (P['dish' + i] = [
      170,
      40,
      (g, w, h) => {
        g.fillStyle = '#e4d6b0';
        g.fillRect(0, 0, w, h);
        hand(g, (['ray', 'dez', 'ray', 'wren', 'june'] as Hand[])[i], t, w / 2, h / 2 + 1, 24, {
          align: 'center',
          w: w - 16,
          col: '#33302c',
          seed: i,
        });
      },
    ]),
);
BOXES.forEach(
  (t, i) =>
    (P['box' + i] = [
      290,
      84,
      (g, w, h) => {
        g.fillStyle = '#a88458';
        g.fillRect(0, 0, w, h);
        hand(g, 'ray', t, w / 2, h / 2, 44, { align: 'center', w: w - 26, col: '#241a12', seed: i });
      },
    ]),
);
PARTS.forEach(
  (t, i) =>
    (P['part' + i] = [
      150,
      40,
      (g, w, h) => (sheet(g, w, h, '#f1ead6', 130 + i, 2), hand(g, 'mom', t, w / 2, h / 2, 24, { align: 'center', w: w - 16 })),
    ]),
);
/** what June still needs for the contest. The first five were done before the story begins; see `CROSSED` in attic.ts */
export const WANTED = [
  'Refrigerator, night',
  'Ice, first',
  'Rain on the truck',
  'Screen door x9',
  'Dad, not talking',
  'Moose, AWAKE',
  'Shore (3)',
  'Dez, thinking',
  'The lamps coming on',
  '',
];
P.want = [
  260,
  330,
  (g, w, h) => {
    sheet(g, w, h, '#f1ead6', 45);
    hand(g, 'june', 'STILL NEED', 20, 30, 28, { w: w - 40, col: '#a83226' });
    WANTED.forEach((t, i) => {
      hand(g, 'june', `${i + 1}.`, 14, 66 + i * 26, 19, { w: 26 });
      if (t) hand(g, 'june', t, 42, 66 + i * 26, 19, { w: w - 60, seed: i });
    });
  },
];
[11, 10, 6, 0].forEach((n) => {
  P['in' + n] = [
    120,
    28,
    (g, w, h) => {
      g.fillStyle = '#efe0b0';
      g.fillRect(0, 0, w, h);
      hand(g, 'june', n ? `${n} days!!` : 'TODAY!!', w / 2, h / 2 + 1, 20, { col: '#a83226', align: 'center' });
    },
  ];
});
/* the crate, a week later. It was one short, and now it is not */
P.count = [
  330,
  150,
  (g, w, h) => {
    sheet(g, w, h, '#e4d4ac', 31);
    hand(g, 'toby', '371. I COUNTED.', w / 2, 42, 34, { align: 'center' });
    hand(g, 'wren', 'So did I. It is 371.', w / 2, 84, 26, { align: 'center' });
    hand(g, 'dez', 'CONFIRMED', w / 2, 122, 22, { align: 'center', col: '#2f5a8a' });
  },
];
/** the board in the garage. It is wiped every morning; what is on it is the day */
const JOBS: Record<string, string[]> = {
  mon: ['Green wagon. Ditch.', 'Boat, Aho H.', 'Boat, Aho L.', 'Kids 5:30'],
  tue: ['Toby'],
  sat: ['Toby', 'Clocks back'],
  week: ['Lanterns', 'Pie', 'Plates (more)'],
  night: ['Up at the house.', 'Honk.'],
};
for (const day in JOBS)
  P['job_' + day] = [
    300,
    216,
    (g, w, h) => {
      const r = rng(day.length * 7 + day.charCodeAt(0)),
        l = JOBS[day];
      g.fillStyle = '#2c3a34';
      g.fillRect(0, 0, w, h);
      /* chalk that has been wiped off with a sleeve: on Tuesday a whole day's work of it */
      for (let i = 0; i < (day === 'tue' ? 26 : 9); i++) {
        g.save();
        g.translate(r.r(0, w), r.r(0, h));
        g.rotate(r.r(-0.5, 0.2));
        g.scale(1, 0.2);
        const c = g.createRadialGradient(0, 0, 4, 0, 0, 80);
        c.addColorStop(0, 'rgba(226,226,212,.13)');
        c.addColorStop(1, 'rgba(226,226,212,0)');
        g.fillStyle = c;
        g.fillRect(-90, -90, 180, 180);
        g.restore();
      }
      const col = '#ecead8';
      if (l[0] === 'Toby') {
        hand(g, 'ray', 'Toby', w / 2, day === 'tue' ? h / 2 : 82, 78, { col, align: 'center' });
        if (day === 'sat') {
          line(g, [[214, 124], [230, 144], [270, 88]], col, 8); // prettier-ignore
          hand(g, 'ray', l[1], w / 2, 178, 27, { col, align: 'center' });
        }
        return;
      }
      l.forEach((t, i) => hand(g, 'ray', t, 22, h / 2 + (i - (l.length - 1) / 2) * 46, 29, { col, w: w - 40 }));
    },
  ];
/* in the corner of a mirror, since the summer of 1984 */
P.hands = [
  150,
  84,
  (g, w, h) => {
    sheet(g, w, h, '#e8dcbc', 41, 2.5);
    hand(g, 'mom', 'Hands, Ray.', w / 2, 34, 23, { align: 'center' });
    hand(g, 'mom', 'L.', 118, 62, 20);
  },
];
P.soap = [
  96,
  78,
  (g, w, h) => {
    g.fillStyle = '#c8902c';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#7a2a20';
    g.fillRect(0, 14, w, 34);
    g.fillStyle = '#f2e6c4';
    fit(g, 'GRAVELINE', w / 2, 32, w - 10, 20, FONT.cap);
    g.fillStyle = '#2a1c12';
    fit(g, 'HAND SOAP. IT BITES.', w / 2, 60, w - 12, 10, FONT.ov, 700);
  },
];
TAGS.forEach(
  (t, i) =>
    (P['tag' + i] = [
      Math.round(26 + t.length * 13.4),
      26,
      (g, w, h) => {
        g.fillStyle = ['#a83226', '#2f5a8a', '#3f6a48', '#1e1a16'][i % 4];
        g.fillRect(0, 0, w, h);
        g.fillStyle = 'rgba(255,255,255,.16)';
        g.fillRect(0, 0, w, 3);
        g.fillStyle = '#f6efe2';
        (g as any).letterSpacing = '2px';
        fit(g, t, w / 2 + 1, h / 2 + 1, w - 8, 17, FONT.ov, 800);
        (g as any).letterSpacing = '0px';
      },
    ]),
);
for (let i = 0; i < 36; i++) {
  const y = i < 2 ? 1951 : 1950 + i;
  P['yr' + i] = [
    72,
    26,
    (g, w, h) => {
      g.fillStyle = '#2f5a8a';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#f6efe2';
      fit(g, String(y), w / 2, h / 2 + 1, w - 14, 18, FONT.ov, 800);
    },
  ];
}
/* lace: a net, and a flower in every second hole */
P.lace = [
  190,
  190,
  (g, w, h) => {
    g.fillStyle = '#e2d6c0';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,253,246,.75)';
    g.lineWidth = 1.3;
    for (let i = -h; i < w + h; i += 9.5) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i + h, h);
      g.moveTo(i, 0);
      g.lineTo(i - h, h);
      g.stroke();
    }
    g.fillStyle = '#fffdf6';
    const dot = (x: number, y: number, r: number) => (g.beginPath(), g.arc(x, y, r, 0, TAU), g.fill());
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 5; i++) {
        const x = 19 + i * 38,
          y = 19 + j * 38;
        if ((i + j) % 2) {
          dot(x, y, 3.4);
          continue;
        }
        for (let k = 0; k < 6; k++) dot(x + 7.6 * Math.sin((k / 6) * TAU), y + 7.6 * Math.cos((k / 6) * TAU), 5.2);
        g.fillStyle = '#d8caae';
        dot(x, y, 2.6);
        g.fillStyle = '#fffdf6';
      }
  },
];
const N = 2048,
  at: Record<string, [number, number, number, number]> = {};
let NH = 2048;
/** where each thing goes on the sheet: tallest first, in rows */
(() => {
  let x = 4,
    y = 4,
    row = 0;
  for (const [k, [w, h]] of Object.entries(P).sort((a, b) => b[1][1] - a[1][1])) {
    if (x + w + 4 > N) ((x = 4), (y += row + 6), (row = 0));
    at[k] = [x, y, w, h];
    x += w + 6;
    row = Math.max(row, h);
  }
  NH = y + row + 6;
})();
export const paperSheet = () =>
  paint('loft-sheet', N, NH, (g) => {
    g.fillStyle = '#cbbd9c';
    g.fillRect(0, 0, N, NH);
    for (const k in P) {
      const [x, y, w, h] = at[k];
      g.save();
      g.beginPath();
      g.rect(x, y, w, h);
      g.clip();
      g.translate(x, y);
      P[k][2](g, w, h);
      g.restore();
    }
  });
export const paperMat = () => mat(null, { map: paperSheet(), rough: 0.88, key: 'loft-sheet' });
/** the four corners of a thing on the sheet: u0, v0, u1, v1 */
export function uv(k: string): [number, number, number, number] {
  const q = at[k];
  if (!q) throw new Error('nothing called ' + k + ' on the loft sheet');
  return [(q[0] + 0.5) / N, 1 - (q[1] + q[3] - 0.5) / NH, (q[0] + q[2] - 0.5) / N, 1 - (q[1] + 0.5) / NH];
}
/** stick a thing from the sheet up, facing +z, `w` metres wide, centred at x, y */
export function stick(b: Builder, k: string, x: number, y: number, z: number, w: number, turn = 0) {
  const q = at[k],
    h = (w * q[3]) / q[2];
  b.use(paperMat());
  if (turn) {
    b.push().t(x, y, z).rz(turn);
    b.pic(0, 0, 0, w, h, ...uv(k));
    b.pop();
  } else b.pic(x, y, z, w, h, ...uv(k));
  return h;
}
