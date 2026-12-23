// Everything written down in the archive: the labels on the thirty-six boxes, the map, the visitors' book, and what people tucked under the model.
import { fit, F } from '../../kit/signs';
import { noise2, rng, TAU } from '../../core/util';
import { pin, rule, sheet, write, type Sheet } from '../works/kit';
type G = CanvasRenderingContext2D;
const INK = '#2a221a',
  BLUE = '#2a3f7a',
  RED = '#a8301c',
  PENCIL = '#5a5650';
/** four: Thursday, ten past four. late: the same evening. after: when they have all come for their things */
export type ArchiveV = 'four' | 'late' | 'after';
/** what is in each box. It is nearly always the same */
export const BOXES: [year: number, what: string][] = [
  [1951, 'nothing'],
  [1951, 'statement, 1'],
  ...Array.from({ length: 34 }, (_, i): [number, string] => {
    const y = 1952 + i;
    return [
      y,
      (
        {
          1953: 'boots, 1 pr. scarf',
          1956: 'shoes, brown',
          1960: 'boots, 1 pr. hat',
          1963: 'shoes. a sign',
          1966: 'skates (?)',
          1968: 'boots, left',
          1971: 'shoes. car radio',
          1974: 'slippers',
          1976: 'boots, 1 pr.',
          1979: 'boots, right',
          1984: 'shoes, white',
          1985: 'boots, 1 pr. lamp',
        } as Record<number, string>
      )[y] || 'boots, 1 pr.',
    ];
  }),
];
/** where the pins are on the map (0..1 from the lower left) and which way the shoes pointed. The road goes into the water at DOWN */
export const DOWN: [number, number] = [0.47, 0.7];
export const PINS = (() => {
  const r = rng(36),
    out: [number, number][] = [];
  while (out.length < 34) {
    const k = r(),
      p: [number, number] = k < 0.62 ? [0.47 + r.r(-0.05, 0.05), r.r(0.74, 0.92)] : [r.r(0.2, 0.8), r.r(0.12, 0.88)],
      e = Math.hypot((p[0] - 0.5) / 0.36, (p[1] - 0.47) / 0.29);
    if (e < 1.04 || p[1] > 0.93) continue;
    if (out.some((q) => Math.hypot((q[0] - p[0]) * 1.5, q[1] - p[1]) < 0.036)) continue;
    out.push(p);
  }
  return out;
})();
const typed =
  (l: string[], px = 19, c = '#ece4d0') =>
  (g: G, w: number, h: number) => {
    sheet(g, w, h, c, l[0].length, 0.1);
    g.strokeStyle = RED;
    g.lineWidth = 2;
    g.strokeRect(4, 4, w - 8, h - 8);
    write(g, l, w / 2, h / 2 - ((l.length - 1) * (px + 5)) / 2 + 2, px + 5, px, w - 22, { f: F.cp, wt: 700, c: INK, al: 'center' });
  };
const hand =
  (l: string[], c: string, seed: number, px = 18, ink = INK) =>
  (g: G, w: number, h: number) => {
    sheet(g, w, h, c, seed);
    write(g, l, 10, 22, px + 6, px, w - 20, { f: F.mk, c: ink, tilt: 0.02 });
  };
const label = (y: number, t: string, i: number) => (g: G, w: number, h: number) => {
  sheet(g, w, h, '#f2ead6', i + 40, 0.12);
  g.fillStyle = '#1c1814';
  fit(g, String(y), w / 2, h * 0.36, w * 0.9, 50, F.ov, 800);
  write(g, [t], w / 2, h * 0.79, 0, 17, w - 12, { f: F.mk, c: i % 5 ? INK : BLUE, al: 'center' });
};
const clip = (head: string[], date: string, seed: number) => (g: G, w: number, h: number) => {
  sheet(g, w, h, '#e4dcc4', seed, 0.3);
  const r = rng(seed);
  write(g, [date], 10, 14, 0, 10, w - 20, { f: F.cp, c: '#5a5040' });
  write(g, head, 10, 36, 23, 22, w - 20, { f: F.cap, c: INK });
  const y = 36 + head.length * 23;
  g.fillStyle = 'rgba(40,34,26,.55)';
  for (let c = 0; c < 2; c++)
    for (let i = 0; i < (h - y - 10) / 7; i++) g.fillRect(10 + c * (w / 2 - 2), y + i * 7, (w / 2 - 16) * (0.72 + 0.28 * r()), 2.6);
};
export const sheets = (v: ArchiveV): Sheet[] => [
  [
    'map',
    900,
    594,
    (g, a, h) => {
      sheet(g, a, h, '#dfcb9e', 12, 0.26);
      g.strokeStyle = 'rgba(110,70,30,.42)';
      g.lineWidth = 1.5;
      for (let k = 0; k < 17; k++) {
        g.beginPath();
        for (let i = 0; i <= 70; i++) {
          const q = (i / 70) * TAU,
            R = 200 + k * 27 + 26 * noise2(Math.cos(q) * 1.6 + k * 0.1, Math.sin(q) * 1.6),
            x = a / 2 + Math.cos(q) * R * 1.44,
            y = h * 0.53 + Math.sin(q) * R * 0.78;
          i ? g.lineTo(x, y) : g.moveTo(x, y);
        }
        g.stroke();
      }
      g.fillStyle = 'rgba(70,130,150,.55)';
      g.beginPath();
      for (let i = 0; i <= 80; i++) {
        const q = (i / 80) * TAU,
          R = 1 + 0.09 * noise2(Math.cos(q) * 2.2 + 5, Math.sin(q) * 2.2);
        g.lineTo(a / 2 + Math.cos(q) * a * 0.35 * R, h * 0.53 + Math.sin(q) * h * 0.28 * R);
      }
      g.fill();
      g.strokeStyle = RED;
      g.lineWidth = 4;
      g.setLineDash([13, 9]);
      g.stroke();
      g.setLineDash([]);
      /* the road, and the town at the end of it */
      const X = (u: number) => u * a,
        Y = (q: number) => (1 - q) * h;
      g.strokeStyle = 'rgba(70,40,20,.8)';
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(X(0.42), 0);
      g.quadraticCurveTo(X(0.5), Y(0.86), X(DOWN[0]), Y(DOWN[1]));
      g.quadraticCurveTo(X(0.46), Y(0.55), X(0.47), Y(0.32));
      g.stroke();
      g.fillStyle = INK;
      for (let i = 0; i < 18; i++) g.fillRect(X(0.47) + (i % 2 ? 15 : -25), Y(0.62) + i * 9.6, 11, 9);
      fit(g, 'Marrow Valley', a * 0.76, 40, 330, 44, F.cap);
      fit(g, 'land to be flooded', a * 0.66, h * 0.52, 240, 26, F.ov, 700);
      fit(g, 'U.S. Navy, 1950', a * 0.86, h * 0.94, 190, 21, F.ov, 600);
      write(g, ['how they were', 'pointing. A.V.'], 26, h - 58, 24, 21, 220, { f: F.mk, c: RED });
      g.strokeStyle = RED;
      g.lineWidth = 2.6;
      if (v !== 'after' || true)
        for (const [px, py] of PINS) {
          const dx = X(DOWN[0]) - X(px),
            dy = Y(DOWN[1]) - Y(py),
            l = Math.hypot(dx, dy) || 1,
            q = Math.min(l * 0.6, 34),
            ex = X(px) + (dx / l) * q,
            ey = Y(py) + (dy / l) * q,
            n = Math.atan2(dy, dx);
          g.beginPath();
          g.moveTo(X(px) + (dx / l) * 7, Y(py) + (dy / l) * 7);
          g.lineTo(ex, ey);
          for (const s of [2.6, -2.6]) {
            g.moveTo(ex, ey);
            g.lineTo(ex + Math.cos(n + s) * 8, ey + Math.sin(n + s) * 8);
          }
          g.stroke();
        }
    },
  ],
  ...BOXES.map(([y, t], i) => ['b' + i, 150, 82, label(y, t, i)] as Sheet),
  [
    'signin',
    300,
    400,
    (g, w, h) => {
      sheet(g, w, h, '#efe8d4', 21);
      g.fillStyle = INK;
      fit(g, 'Please sign in', w / 2, 24, w * 0.8, 24, F.cap);
      write(g, ['When', 'Who', 'What for'], 14, 0, 0, 1, 1);
      [
        ['Oct 81', 'A. Virtanen', 'Boots'],
        ['Oct 82', 'A. Virtanen', 'Boots'],
        ['Oct 83', 'A. Virtanen', 'Same'],
        ['Mar 84', 'E. Kivela', 'Dusting'],
        ['Oct 84', 'A. Virtanen', ''],
        ['Oct 84', 'A. Virtanen', ''],
        ['Oct 84', 'A. Virtanen', ''],
        ['Oct 85', 'A. Virtanen', 'Same'],
        ['Jun 86', 'Toby Maki, 9', 'Washroom?'],
        ['Jun 86', 'E. Kivela', 'Upstairs, dear'],
        ['Oct 86', 'A. Virtanen', v === 'four' ? '' : 'Same'],
        ...(v === 'four' ? [] : [['Oct 86', 'W. Calloway', 'Ada']]),
      ].forEach(([a, b, c], i) => {
        const y = 62 + i * 27;
        rule(g, 12, y + 12, w - 24, 'rgba(40,60,90,.3)', 1);
        const k = b[0] === 'T' ? '#3a6a4a' : b[0] === 'E' ? '#7a3a8a' : b[0] === 'W' ? PENCIL : BLUE;
        write(g, [a], 12, y, 0, 13, 56, { f: F.cp, c: INK });
        write(g, [b], 72, y, 0, 17, 112, { f: F.mk, c: k });
        write(g, [c], 190, y, 0, 16, 98, { f: F.mk, c: k });
      });
    },
  ],
  [
    'rules',
    230,
    300,
    (g, w, h) => {
      sheet(g, w, h, '#f0e8d4', 22);
      g.fillStyle = RED;
      fit(g, 'Downstairs', w / 2, 28, w * 0.8, 28, F.cap);
      write(
        g,
        [
          'No food. No drink.',
          'No smoking.',
          'No moving the bucket.',
          '',
          'Put things back where',
          'you found them, even if',
          'that was the wrong place.',
          '',
          'E. Kivela, Mrs.',
        ],
        w / 2,
        62,
        25,
        17,
        w - 24,
        { f: F.cp, wt: 700, c: INK, al: 'center' },
      );
      pin(g, w / 2, 9);
    },
  ],
  [
    'oct',
    300,
    250,
    (g, w, h) => {
      sheet(g, w, h, '#f4eede', 23, 0.08);
      g.fillStyle = '#23406a';
      g.fillRect(0, 0, w, 44);
      g.fillStyle = '#f4eede';
      fit(g, 'October 1986', w / 2, 23, w * 0.8, 25, F.cap);
      for (let d = 1; d <= 31; d++) {
        const i = d + 2,
          x = 24 + (i % 7) * 42,
          y = 68 + Math.floor(i / 7) * 38;
        g.fillStyle = INK;
        fit(g, String(d), x, y, 30, 17, F.ov, 700);
        g.strokeStyle = RED;
        g.lineWidth = 2.4;
        if (d < 23) {
          g.beginPath();
          g.moveTo(x - 11, y + 10);
          g.lineTo(x + 11, y - 11);
          g.stroke();
        }
        if (d === 26)
          for (const R of [16, 19]) {
            g.beginPath();
            g.arc(x + R - 17, y - 1, R, 0.3 * R, 6 + 0.3 * R);
            g.stroke();
          }
      }
      write(g, ['clocks back'], 88, h - 14, 0, 16, 140, { f: F.mk, c: RED });
    },
  ],
  [
    'pad',
    230,
    300,
    (g, w, h) => {
      sheet(g, w, h, '#f0e08a', 24, 0.1);
      for (let i = 0; i < 11; i++) rule(g, 0, 40 + i * 24, w, 'rgba(60,90,150,.35)', 1);
      write(g, ['Same every year:', '', 'October.', 'A lamp.', 'Boots, side by side.', 'Nobody looked.', '', 'Whose lamp?'], 18, 30, 24, 19, w - 28, {
        f: F.mk,
        c: BLUE,
        tilt: 0.012,
      });
      g.strokeStyle = BLUE;
      g.lineWidth = 2.4;
      for (const q of [0, 5]) {
        g.beginPath();
        g.moveTo(18, 30 + 24 * 7 + 12 + q);
        g.lineTo(130, 30 + 24 * 7 + 10 + q);
        g.stroke();
      }
    },
  ],
  ['news0', 200, 240, clip(['Trapper gone,', 'coffee warm'], 'Marrow Current, Oct 1958', 31)],
  ['news1', 200, 240, clip(['Car found with', 'radio playing'], 'Marrow Current, Oct 1971', 32)],
  ['news2', 200, 200, clip(['Dam is 25!', 'Cake at noon'], 'Marrow Current, Oct 1976', 33)],
  [
    'evac',
    230,
    100,
    (g, w, h) => {
      sheet(g, w, h, '#efe6d0', 25, 0.2);
      g.fillStyle = INK;
      fit(g, 'EVACUATION', w / 2, h * 0.36, w * 0.86, 34, F.ov, 800);
      fit(g, '1951, and after', w / 2, h * 0.76, w * 0.7, 21, F.cp, 700);
    },
  ],
  [
    'plate',
    360,
    64,
    (g, w, h) => {
      const q = g.createLinearGradient(0, 0, w, h);
      q.addColorStop(0, '#b8924a');
      q.addColorStop(0.5, '#e0c078');
      q.addColorStop(1, '#a8823a');
      g.fillStyle = q;
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#2a2010';
      fit(g, 'Old Marrow, 1951', w / 2, 23, w * 0.8, 28, F.cap);
      fit(g, 'one inch to twenty feet', w / 2, 47, w * 0.7, 16, F.ov, 700);
    },
  ],
  ['fix0', 170, 96, hand(['Our outhouse', 'was on the LEFT.', '      T. Aho'], '#f2e6a8', 41, 18)],
  ['fix1', 170, 96, hand(['Where is the dog?', 'There was a dog.'], '#f0e8d4', 42, 18, BLUE)],
  ['fix2', 170, 96, hand(['You got the gutter.', 'How did you know', 'about the gutter?'], '#d8e4d0', 43, 17)],
  ['fix3', 170, 96, hand(['This is very good.', 'I had to go outside.'], '#ecd8c8', 44, 17, '#7a3a8a')],
  ['lab0', 236, 46, typed(['Minutes, 1951 to 1959'], 18)],
  ['lab1', 236, 46, typed(['Water bills'], 20)],
  ['lab2', 236, 46, typed(['Water bills, angry'], 20)],
  ['lab3', 236, 46, typed(['Mittens (one each)'], 20)],
  ['lab4', 236, 46, typed(['Keys to nothing'], 20)],
  ['lab5', 236, 46, typed(['Do we need this?'], 20)],
  ['lab6', 236, 46, typed(['Yes we do. E.K.'], 20)],
  ['lab7', 236, 46, typed(['Parades'], 20)],
  ['dr0', 120, 46, typed(['1951'], 22)],
  ['dr1', 120, 46, typed(['1952-63'], 20)],
  ['dr2', 120, 46, typed(['1964-75'], 20)],
  ['dr3', 120, 46, typed(['1976-'], 20)],
  ['bucket', 130, 96, hand(['Bucket.', 'Do not move.', "It doesn't help."], '#f0e8d4', 45, 16, RED)],
  [
    'state',
    210,
    290,
    (g, w, h) => {
      sheet(g, w, h, '#ece4cc', 46);
      write(g, ['Statement'], w / 2, 18, 0, 15, w - 30, { f: F.cp, wt: 700, c: INK, al: 'center' });
      for (let i = 0; i < 9; i++) rule(g, 14, 48 + i * 25, w - 28, 'rgba(60,80,140,.35)', 1);
      write(
        g,
        [
          'Wren is my best friend.',
          'We were the last ones',
          'to get on the trucks',
          'The Navy man asked me',
          'I said yes.',
          'I said I saw Wren',
          'under the blanket.',
          'Can I go now please.',
        ],
        16,
        42,
        25,
        17,
        w - 30,
        { f: F.mk, c: PENCIL, tilt: 0.03 },
      );
    },
  ],
  [
    'any',
    300,
    130,
    (g, w, h) => {
      g.fillStyle = '#b08a58';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(70,45,20,.25)';
      g.lineWidth = 2;
      for (let x = 0; x < w; x += 7) {
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x, h);
        g.stroke();
      }
      g.fillStyle = '#1c1610';
      fit(g, 'ANYWHERE', w / 2, h / 2 + 4, w * 0.9, 62, F.mk);
    },
  ],
  [
    'dial',
    240,
    90,
    (g, w, h) => {
      g.fillStyle = '#14120e';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#ffc06a';
      g.fillRect(16, 20, w - 32, 26);
      g.fillStyle = '#2a1c08';
      ['55', '70', '90', '110', '131', '160'].forEach((t, i) => fit(g, t, 32 + i * 35, 33, 30, 13, F.ov, 800));
      g.fillStyle = '#c8301c';
      g.fillRect(162, 18, 3, 30);
      for (let i = 0; i < 5; i++) {
        g.fillStyle = '#c8c0a8';
        g.fillRect(50 + i * 29, 58, 23, 18);
      }
    },
  ],
  [
    'film',
    320,
    400,
    (g, a, h) => {
      const r = rng(9);
      g.fillStyle = '#d8e8d8';
      g.fillRect(0, 0, a, h);
      g.fillStyle = '#1c2a22';
      fit(g, 'Marrow Current', a / 2, 34, a * 0.86, 38, F.cap);
      g.fillRect(16, 60, a - 32, 3);
      for (let c = 0; c < 3; c++) for (let i = 0; i < 24; i++) g.fillRect(18 + c * 98, 176 + i * 9, 84 * (0.7 + 0.3 * r()), 3.4);
      g.fillRect(18, 76, 184, 88);
      for (let i = 0; i < 9; i++) g.fillRect(214, 78 + i * 10, 88, 4);
    },
  ],
  ['sw', 260, 40, typed(['Main   Reader   Map   Cage'], 16)],
];
