// Sixteen things out of a museum case, drawn in ink, with the card that belongs to each. They come in pairs: each card is true of its own thing, and is
// believed without a doubt under the other one. The game that mixes them up is labels.ts; a scene can draw one anywhere with `THINGS.churn.draw(g, 0)`.
import { box, brushed, clamp, hatch, ink, ring, rng, snd, thing, CP, INK, PI, TAU, words, type G, type Pts } from './bench';
export interface Thing {
  id: string;
  /** the one it is always mistaken for */
  twin: string;
  /** its own card: the name, and what the History Room has to say about it. At most three lines of 18 letters */
  t: string;
  b: string;
  /** 200 by 200, standing on y = 196. `k` 0..1 is its moment of joy when it is called by its name, and 0 when it stands still */
  draw: (g: G, k: number) => void;
  /** what it says then. `at` is the clock of the game: do this so many seconds from now */
  voice: (at: (secs: number, f: () => void) => void) => void;
}
const WOOD = '#a8713c',
  DARK = '#6b4322',
  IRON = '#3a3d40',
  TIN = '#a3aaa8',
  ENAMEL = '#efe9d8',
  BRASS = '#c79a45',
  COPPER = '#c4713f',
  W = 3;
type O = { w?: number; col?: string; seed?: number; soft?: boolean; inside?: () => void };
const hard = (o: O = {}): O => ({ w: W, soft: false, ...o }),
  soft = (o: O = {}): O => ({ w: W, ...o }),
  /** light from the left, shade on the right: everything here is round */
  round = (g: G, x0: number, x1: number, k = 1) => {
    const c = g.createLinearGradient(x0, 0, x1, 0);
    c.addColorStop(0, `rgba(20,10,4,${0.3 * k})`);
    c.addColorStop(0.22, `rgba(255,246,220,${0.34 * k})`);
    c.addColorStop(0.5, 'rgba(255,246,220,0)');
    c.addColorStop(1, `rgba(16,8,4,${0.52 * k})`);
    g.fillStyle = c;
    g.fillRect(x0 - 20, -20, x1 - x0 + 40, 260);
  },
  staves = (g: G, x0: number, x1: number, y0: number, y1: number, n: number, lean = 0) => {
    g.fillStyle = WOOD;
    g.fillRect(0, 0, 200, 200);
    const r = rng(n * 7);
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        x = x0 + (x1 - x0) * u,
        d = (u - 0.5) * lean;
      g.fillStyle = r() < 0.5 ? 'rgba(255,230,180,.1)' : 'rgba(60,28,8,.12)';
      g.beginPath();
      g.moveTo(x, y0);
      g.lineTo(x + (x1 - x0) / n, y0);
      g.lineTo(x + (x1 - x0) / n + d, y1);
      g.lineTo(x + d, y1);
      g.fill();
      ink(
        g,
        [
          [x, y0],
          [x + d, y1],
        ],
        { w: 1.7, col: 'rgba(50,24,8,.75)', seed: i, taper: 0 },
      );
    }
    for (let i = 0; i < 40; i++) {
      g.fillStyle = `rgba(60,28,8,${r.r(0.05, 0.16)})`;
      g.fillRect(r.r(x0, x1), r.r(y0, y1), 1.2, r.r(8, 30));
    }
  },
  hoop = (g: G, x0: number, x1: number, y: number, col = IRON, h = 8) => {
    const s = 5;
    thing(
      g,
      [
        [x0, y],
        [(x0 + x1) / 2, y + s],
        [x1, y],
        [x1, y + h],
        [(x0 + x1) / 2, y + h + s],
        [x0, y + h],
      ],
      col,
      { w: 1.8, seed: y },
    );
    g.fillStyle = 'rgba(255,250,230,.25)';
    g.fillRect(x0 + (x1 - x0) * 0.16, y + 3, (x1 - x0) * 0.16, h - 2);
  },
  steam = (g: G, x: number, y: number, k: number, n = 3) => {
    if (k <= 0 || k >= 1) return;
    g.save();
    g.globalAlpha = 0.75 * Math.sin(k * PI);
    for (let i = 0; i < n; i++) {
      const X = x + (i - (n - 1) / 2) * 17,
        s = 26 * k;
      ink(
        g,
        [
          [X, y - s],
          [X + 6, y - 11 - s],
          [X - 5, y - 23 - s],
          [X + 4, y - 36 - s],
        ],
        { w: 3.4, col: '#f7efd9', seed: i + 2 },
      );
    }
    g.restore();
  },
  puff = (g: G, x: number, y: number, k: number, col = '#e6d8b8') => {
    if (k <= 0 || k >= 1) return;
    g.save();
    g.globalAlpha = 0.6 * (1 - k);
    g.fillStyle = col;
    const r = rng(8);
    for (let i = 0; i < 9; i++) {
      const a = r() * TAU,
        d = (14 + 40 * r()) * Math.sqrt(k);
      g.beginPath();
      g.arc(x + Math.cos(a) * d * 1.4, y + Math.sin(a) * d - 14 * k, 5 + 11 * k * r(), 0, TAU);
      g.fill();
    }
    g.restore();
  },
  /** short lines round something that made a noise */
  loud = (g: G, x: number, y: number, r0: number, r1: number, k: number, a0 = 0, a1 = TAU, n = 9) => {
    if (k <= 0 || k >= 1) return;
    g.save();
    g.globalAlpha = Math.sin(k * PI);
    for (let i = 0; i < n; i++) {
      const a = a0 + ((a1 - a0) * i) / n,
        d = 1 + 0.25 * k;
      ink(
        g,
        [
          [x + Math.cos(a) * r0 * d, y + Math.sin(a) * r0 * d],
          [x + Math.cos(a) * r1 * d, y + Math.sin(a) * r1 * d],
        ],
        { w: 3.4, col: '#ffe2a0', seed: i },
      );
    }
    g.restore();
  };
const LIST: Thing[] = [
  {
    id: 'churn',
    twin: 'washer',
    t: 'BUTTER CHURN',
    b: 'Up and down for an hour. Then there is butter. Or not.',
    draw: (g, k) => {
      const dy = -30 * Math.abs(Math.sin(k * PI * 3)) * (1 - k * 0.4);
      /* the dasher */
      thing(g, box(95, 6 + dy, 10, 64), '#c08a50', hard({ w: 2.4 }));
      thing(g, ring(100, 8 + dy, 8.5, 6.5, 10), '#c08a50', { w: 2.4 });
      thing(
        g,
        [
          [66, 78],
          [134, 78],
          [140, 130],
          [146, 192],
          [100, 198],
          [54, 192],
          [60, 130],
        ],
        WOOD,
        {
          w: W + 0.4,
          soft: false,
          inside: () => {
            staves(g, 64, 136, 70, 200, 8, 26);
            round(g, 54, 146);
          },
        },
      );
      hoop(g, 63, 137, 92);
      hoop(g, 59, 141, 136);
      hoop(g, 54, 146, 178);
      /* the lid */
      thing(
        g,
        [
          [58, 70],
          [100, 64],
          [142, 70],
          [142, 80],
          [100, 87],
          [58, 80],
        ],
        '#b98148',
        { w: W, inside: () => round(g, 58, 142, 0.7) },
      );
      thing(g, ring(100, 69, 12, 4.4, 12), DARK, { w: 2 });
      if (k > 0) {
        /* something splashes out */
        g.fillStyle = '#fff6dc';
        for (let i = 0; i < 6; i++) {
          const q = (k * 2.2 + i * 0.21) % 1,
            d = (i % 2 ? 1 : -1) * (12 + i * 5) * q;
          g.beginPath();
          g.arc(100 + d, 62 - 46 * q + 62 * q * q, 3.4 * (1 - q * 0.5), 0, TAU);
          g.fill();
        }
      }
    },
    voice: (at) => {
      for (const i of [0, 1, 2]) at(i * 0.3, () => (snd.knock({ v: 0.9, r: 0.62 }), snd.huff({ v: 0.8, len: 0.16, r: 1.4 })));
    },
  },
  {
    id: 'washer',
    twin: 'churn',
    t: 'WASHING MACHINE',
    b: 'Six shirts at a time. Do not leave a child with it.',
    draw: (g, k) => {
      const a = k * TAU * 2.5 * (1 - 0.3 * k) + 0.7;
      /* legs */
      for (const [x, X] of [
        [56, 42],
        [144, 158],
        [100, 100],
      ])
        thing(
          g,
          [
            [x - 7, 146],
            [x + 7, 146],
            [X + 5, 197],
            [X - 5, 197],
          ],
          DARK,
          hard({ w: 2.6 }),
        );
      /* the wringer: two rubber rolls in a frame */
      thing(g, box(118, 22, 8, 66), '#8a5a30', hard({ w: 2.4 }));
      thing(g, box(176, 22, 8, 66), '#8a5a30', hard({ w: 2.4 }));
      for (const y of [30, 45])
        thing(g, box(125, y, 52, 13), '#e9ddc0', {
          w: 2.2,
          soft: false,
          inside: () => hatch(g, 125, y + 7, 52, 8, { gap: 6, ang: 0.02, col: 'rgba(90,60,30,.4)' }),
        });
      thing(g, ring(151, 26, 5, 7, 8), IRON, { w: 2 });
      /* the tub */
      thing(
        g,
        [
          [34, 90],
          [166, 90],
          [154, 158],
          [46, 158],
        ],
        WOOD,
        {
          w: W + 0.4,
          soft: false,
          inside: () => {
            staves(g, 34, 166, 86, 160, 13, -26);
            round(g, 34, 166);
          },
        },
      );
      hoop(g, 36, 164, 100);
      hoop(g, 43, 157, 138);
      thing(
        g,
        [
          [28, 78],
          [172, 78],
          [174, 92],
          [26, 92],
        ],
        '#b98148',
        { w: W, soft: false, inside: () => round(g, 26, 174, 0.6) },
      );
      /* the wheel and the crank */
      g.save();
      g.translate(74, 60);
      g.rotate(a);
      const cog: Pts = [];
      for (let i = 0; i < 28; i++) {
        const q = (i / 28) * TAU,
          R = i % 2 ? 24 : 20;
        cog.push([Math.cos(q) * R, Math.sin(q) * R]);
      }
      thing(g, cog, IRON, hard({ w: 2 }));
      for (let i = 0; i < 4; i++) {
        g.fillStyle = '#8b8f8c';
        g.beginPath();
        g.arc(Math.cos((i * PI) / 2 + 0.6) * 11, Math.sin((i * PI) / 2 + 0.6) * 11, 4, 0, TAU);
        g.fill();
      }
      ink(
        g,
        [
          [0, 0],
          [36, 4],
        ],
        { w: 7, col: INK, taper: 0 },
      );
      ink(
        g,
        [
          [0, 0],
          [36, 4],
        ],
        { w: 4, col: '#6a6e6c', taper: 0 },
      );
      thing(g, ring(37, 4, 7, 7, 9), '#c8502f', { w: 2 });
      g.restore();
      if (k > 0 && k < 1)
        for (let i = 0; i < 7; i++) {
          const q = (k * 1.6 + i * 0.17) % 1;
          g.globalAlpha = 1 - q;
          g.strokeStyle = '#eef6f6';
          g.lineWidth = 1.8;
          g.beginPath();
          g.arc(46 + i * 17 + 6 * Math.sin(q * 9 + i), 80 - 56 * q, 3 + (i % 3) * 2.4, 0, TAU);
          g.stroke();
          g.globalAlpha = 1;
        }
    },
    voice: (at) => {
      for (let i = 0; i < 9; i++) at(i * 0.1, () => snd.tick({ v: 1.1, r: 0.55 + 0.1 * (i % 2) }));
      for (const i of [0, 1]) at(0.1 + i * 0.45, () => snd.slide({ v: 1.3, len: 0.4, r: 0.5 }));
    },
  },
  {
    id: 'pail',
    twin: 'pot',
    t: "MINER'S LUNCH PAIL",
    b: 'Tea below, pasty above. Down the shaft every day.',
    draw: (g, k) => {
      const up = 20 * Math.sin(clamp(k * 1.2) * PI);
      /* the wire it is carried by */
      ink(
        g,
        [
          [50, 104],
          [54, 52],
          [100, 14],
          [146, 52],
          [150, 104],
        ],
        { w: 7.5, taper: 0 },
      );
      ink(
        g,
        [
          [50, 104],
          [54, 52],
          [100, 14],
          [146, 52],
          [150, 104],
        ],
        { w: 3.6, col: '#8f9694', taper: 0 },
      );
      thing(g, box(82, 11, 36, 12), WOOD, hard({ w: 2.4 }));
      steam(g, 100, 74, k);
      const tin = (p: Pts, x0: number, x1: number, s: number) =>
        thing(g, p, TIN, {
          w: W,
          soft: false,
          seed: s,
          inside: () => {
            brushed(g, x0, 40, x1 - x0, 160, { col: '#a9b0ae', seed: s });
            round(g, x0, x1);
          },
        });
      tin(
        [
          [48, 112],
          [152, 112],
          [149, 160],
          [146, 190],
          [100, 197],
          [54, 190],
          [51, 160],
        ],
        48,
        152,
        3,
      );
      tin(
        [
          [54, 86],
          [146, 86],
          [148, 113],
          [100, 119],
          [52, 113],
        ],
        52,
        148,
        5,
      );
      hoop(g, 47, 153, 110, '#7f8886', 5);
      /* the lid, with a cup on it */
      g.save();
      g.translate(0, -up);
      g.rotate(-0.03 * Math.sin(k * 20) * (k > 0 ? 1 : 0));
      tin(
        [
          [54, 88],
          [58, 74],
          [100, 66],
          [142, 74],
          [146, 88],
          [100, 95],
        ],
        54,
        146,
        7,
      );
      tin(
        [
          [82, 70],
          [80, 50],
          [120, 50],
          [118, 70],
          [100, 74],
        ],
        80,
        120,
        9,
      );
      thing(g, ring(100, 50, 20, 4.6, 14), '#59605f', { w: 2 });
      ink(
        g,
        [
          [119, 55],
          [130, 57],
          [127, 67],
          [118, 67],
        ],
        { w: 3.4 },
      );
      g.restore();
      /* his name, scratched with a nail, and a dent */
      words(g, 'J. TERVO', 98, 160, { px: 17, font: CP, wt: 700, col: 'rgba(30,36,36,.75)', align: 'center', rot: -0.03 });
      ink(
        g,
        [
          [124, 172],
          [132, 178],
          [138, 172],
        ],
        { w: 2, col: 'rgba(20,24,24,.7)' },
      );
    },
    voice: (at) => {
      snd.clunk({ v: 0.5, r: 2.4 });
      at(0.5, () => snd.clunk({ v: 0.8, r: 2.1 }));
      at(0.62, () => snd.tick({ v: 1, r: 0.7 }));
    },
  },
  {
    id: 'pot',
    twin: 'pail',
    t: 'CHAMBER POT',
    b: 'Kept under the bed. One does not mention it.',
    draw: (g, k) => {
      const j = k > 0 ? Math.sin(k * 46) * 0.05 * (1 - k) : 0,
        up = 9 * Math.sin(clamp(k) * PI);
      /* its handle */
      ink(
        g,
        [
          [150, 126],
          [180, 122],
          [184, 150],
          [152, 162],
        ],
        { w: 15, taper: 0 },
      );
      ink(
        g,
        [
          [150, 126],
          [180, 122],
          [184, 150],
          [152, 162],
        ],
        { w: 9.5, col: ENAMEL, taper: 0 },
      );
      thing(
        g,
        [
          [40, 114],
          [36, 144],
          [48, 176],
          [72, 193],
          [100, 196],
          [128, 193],
          [152, 176],
          [164, 144],
          [160, 114],
        ],
        ENAMEL,
        {
          w: W + 0.4,
          inside: () => {
            round(g, 36, 164, 0.75);
            /* flowers, to make up for it */
            for (const [x, y, s] of [
              [84, 150, 1],
              [118, 158, 0.8],
              [62, 164, 0.7],
            ]) {
              for (let i = 0; i < 5; i++) {
                const a = (i / 5) * TAU;
                thing(g, ring(x + Math.cos(a) * 8 * s, y + Math.sin(a) * 8 * s, 6 * s, 6 * s, 7), '#4d6fa8', { w: 1 });
              }
              thing(g, ring(x, y, 4 * s, 4 * s, 7), '#e0a83e', { w: 1 });
              ink(
                g,
                [
                  [x + 9 * s, y + 10 * s],
                  [x + 18 * s, y + 16 * s],
                  [x + 26 * s, y + 13 * s],
                ],
                { w: 2.2, col: '#4d7a4c' },
              );
            }
          },
        },
      );
      thing(g, ring(142, 178, 6, 4, 7), '#1c1a1c', { w: 0 });
      thing(g, ring(50, 128, 3.6, 5, 7), '#1c1a1c', { w: 0 });
      /* the rim, blue */
      thing(
        g,
        [
          [32, 108],
          [100, 98],
          [168, 108],
          [168, 116],
          [100, 126],
          [32, 116],
        ],
        '#35568f',
        { w: W },
      );
      g.save();
      g.translate(100, 108 - up);
      g.rotate(j);
      thing(
        g,
        [
          [-60, 2],
          [-46, -20],
          [0, -34],
          [46, -20],
          [60, 2],
          [0, 11],
        ],
        ENAMEL,
        {
          w: W,
          inside: () => {
            g.translate(-100, 0);
            round(g, 40, 160, 0.75);
            g.translate(100, 0);
          },
        },
      );
      thing(g, ring(0, -38, 10, 8, 10), '#35568f', { w: 2.4 });
      g.restore();
    },
    voice: (at) => {
      for (let i = 0; i < 6; i++) at(i * 0.085, () => snd.pluck({ v: 0.8 - i * 0.1, hz: 640 + (i % 2) * 70, len: 0.1 }));
      at(0.7, () => snd.pluck({ v: 0.7, hz: 610, len: 0.5 }));
    },
  },
  {
    id: 'snowshoe',
    twin: 'beater',
    t: 'SNOWSHOE',
    b: 'One of a pair. He came home in a circle.',
    draw: (g, k) => {
      g.save();
      g.translate(100, 196);
      g.rotate(0.05 + (k > 0 ? Math.sin(k * TAU * 2) * 0.14 * (1 - k) : 0));
      g.translate(-100, -196 - (k > 0 ? Math.abs(Math.sin(k * TAU * 2)) * 16 * (1 - k) : 0));
      const rim: Pts = [
        [100, 4],
        [126, 14],
        [141, 50],
        [140, 98],
        [124, 146],
        [107, 176],
        [103, 196],
        [97, 196],
        [93, 176],
        [76, 146],
        [60, 98],
        [59, 50],
        [74, 14],
      ];
      thing(g, rim, 'rgba(230,206,150,.18)', {
        w: 0,
        inside: () => {
          g.strokeStyle = 'rgba(70,38,14,.95)';
          for (const [w, c] of [
            [3, 'rgba(60,32,12,.95)'],
            [1.5, '#d8b274'],
          ] as [number, string][]) {
            g.lineWidth = w;
            g.strokeStyle = c;
            g.beginPath();
            for (let i = -20; i < 40; i++) {
              g.moveTo(40 + i * 9.5, 0);
              g.lineTo(40 + i * 9.5 - 116, 200);
              g.moveTo(40 + i * 9.5 - 116, 0);
              g.lineTo(40 + i * 9.5, 200);
            }
            for (let y = 12; y < 190; y += 13) {
              g.moveTo(40, y);
              g.lineTo(160, y);
            }
            g.stroke();
          }
          /* where the toe goes */
          thing(g, ring(100, 74, 15, 9, 12), '#1f1812', { w: 2.4 });
        },
      });
      for (const [a, b, y] of [
        [60, 140, 50],
        [66, 134, 116],
      ]) {
        thing(g, box(a, y, b - a, 11), WOOD, hard({ w: 2.4 }));
      }
      ink(g, rim, { w: 14, close: true, wob: 0.6 });
      ink(g, rim, { w: 8.4, col: '#c08a50', close: true, wob: 0.6 });
      /* its strap */
      ink(
        g,
        [
          [84, 88],
          [76, 104],
          [100, 112],
          [124, 104],
          [116, 88],
        ],
        { w: 8, col: '#4a2c18' },
      );
      thing(g, box(94, 106, 12, 11), BRASS, hard({ w: 2 }));
      g.restore();
      if (k > 0) puff(g, 100, 192, k * 0.9, '#f4f8fa');
    },
    voice: (at) => {
      for (const i of [0, 1, 2, 3]) at(i * 0.24, () => snd.huff({ v: 1.1 - i * 0.2, len: 0.13, r: 1.9 }));
    },
  },
  {
    id: 'beater',
    twin: 'snowshoe',
    t: 'CARPET BEATER',
    b: 'Every Saturday, hard. Also used on brothers.',
    draw: (g, k) => {
      g.save();
      g.translate(100, 196);
      g.rotate(-0.06 + (k > 0 ? Math.sin(k * TAU * 2.5) * 0.24 * (1 - k) : 0));
      g.translate(-100, -196);
      const cane = (p: Pts, close = false) => {
        ink(g, p, { w: 10.5, close, taper: 0, wob: 0.4 });
        ink(g, p, { w: 6.4, col: '#d0a058', close, taper: 0, wob: 0.4 });
        ink(
          g,
          p.map(([x, y]) => [x - 1.2, y - 1.4]),
          { w: 1.6, col: '#f3dba0', close, taper: 0, wob: 0.3 },
        );
      };
      /* three loops, plaited, and nobody has ever found the end */
      cane(ring(72, 62, 24, 38, 16, -0.42), true);
      cane(ring(128, 62, 24, 38, 16, 0.42), true);
      cane(ring(100, 50, 26, 44, 18), true);
      cane([
        [70, 92],
        [86, 112],
        [98, 128],
        [98, 150],
      ]);
      cane([
        [130, 92],
        [114, 112],
        [102, 128],
        [102, 150],
      ]);
      thing(g, box(92, 128, 16, 68), '#c89850', {
        w: 2.6,
        soft: false,
        inside: () => {
          for (let y = 130; y < 198; y += 6)
            ink(
              g,
              [
                [90, y + 3],
                [110, y],
              ],
              { w: 1.8, col: 'rgba(70,36,10,.8)', seed: y },
            );
          round(g, 92, 108, 0.8);
        },
      });
      thing(g, box(90, 124, 20, 9), '#8c2f24', hard({ w: 2 }));
      g.restore();
      if (k > 0) puff(g, 96, 60, k);
    },
    voice: (at) => {
      for (const i of [0, 1, 2]) at(i * 0.26, () => (snd.slide({ v: 1, len: 0.09, r: 1.6 }), snd.knock({ v: 1.1 - i * 0.2, r: 0.5 })));
    },
  },
  {
    id: 'tongs',
    twin: 'curler',
    t: 'ICE TONGS',
    b: 'Fifty pounds, three flights, twice a week.',
    draw: (g, k) => {
      const o = 0.05 + (k > 0 ? 0.2 * Math.abs(Math.sin(k * PI * 3)) * (1 - k * 0.5) : 0);
      for (const d of [-1, 1]) {
        g.save();
        g.translate(100, 74);
        g.scale(d, 1);
        g.rotate(-o);
        const arm: Pts = [
          [-32, -46],
          [-22, -26],
          [0, 0],
          [34, 30],
          [48, 66],
          [38, 100],
          [12, 116],
        ];
        ink(g, arm, { w: 16, taper: 1, seed: 3 + d });
        ink(g, arm, { w: 10.5, col: IRON, taper: 1, seed: 3 + d });
        ink(
          g,
          arm.map(([x, y]) => [x - 1.6, y - 1.6]),
          { w: 2.2, col: 'rgba(214,220,220,.7)', taper: 2, seed: 4 + d },
        );
        /* a point that has been through a great many kitchens */
        thing(
          g,
          [
            [16, 107],
            [22, 122],
            [-8, 119],
          ],
          '#7d8486',
          hard({ w: 2 }),
        );
        ink(g, ring(-41, -54, 15, 12, 14, 0.7), { w: 13, close: true });
        ink(g, ring(-41, -54, 15, 12, 14, 0.7), { w: 7.5, col: IRON, close: true });
        /* rust */
        g.fillStyle = 'rgba(176,86,34,.55)';
        const r = rng(5 + d);
        for (let i = 0; i < 9; i++) {
          const p = arm[1 + Math.floor(r() * 5)];
          g.beginPath();
          g.arc(p[0] + r.r(-4, 4), p[1] + r.r(-5, 5), r.r(1, 3), 0, TAU);
          g.fill();
        }
        g.restore();
      }
      thing(g, ring(100, 74, 8.5, 8.5, 12), '#7d8486', { w: 2.4 });
      if (k > 0.05) loud(g, 100, 182, 24, 38, clamp(k * 1.4), PI * 0.05, PI * 0.95, 5);
    },
    voice: (at) => {
      for (const i of [0, 1, 2]) at(i * 0.3, () => snd.clunk({ v: 0.8 - i * 0.15, r: 2.7 }));
    },
  },
  {
    id: 'curler',
    twin: 'tongs',
    t: 'CURLING IRON',
    b: 'Try it on paper first. Then on your sister.',
    draw: (g, k) => {
      const o = 0.1 + (k > 0 ? 0.16 * Math.abs(Math.sin(k * PI * 3)) : 0);
      for (const d of [-1, 1]) {
        g.save();
        g.translate(100, 78);
        g.scale(d, 1);
        g.rotate(-o);
        ink(
          g,
          [
            [0, 0],
            [-9, -22],
            [-15, -40],
          ],
          { w: 9, taper: 0 },
        );
        thing(
          g,
          [
            [-12, -30],
            [-22, -32],
            [-30, -56],
            [-28, -72],
            [-18, -70],
            [-12, -52],
          ],
          '#8c2f24',
          {
            w: 2.6,
            inside: () => {
              g.fillStyle = 'rgba(255,200,160,.35)';
              g.fillRect(-26, -70, 4, 36);
            },
          },
        );
        g.restore();
      }
      /* the rod, and the half pipe that closes on it */
      thing(g, box(94, 76, 12, 118), IRON, {
        w: 2.8,
        soft: false,
        inside: () => {
          g.fillStyle = 'rgba(220,226,226,.4)';
          g.fillRect(97, 76, 3, 120);
          const h = g.createLinearGradient(0, 120, 0, 196);
          h.addColorStop(0, 'rgba(255,90,20,0)');
          h.addColorStop(1, `rgba(255,120,40,${0.75 * Math.sin(clamp(k) * PI)})`);
          g.fillStyle = h;
          g.fillRect(90, 110, 24, 90);
        },
      });
      g.save();
      g.translate(106, 82);
      g.rotate(-o * 0.7);
      thing(g, box(0, 0, 8, 104), '#555b5e', hard({ w: 2.4 }));
      g.restore();
      thing(g, ring(100, 78, 9, 9, 12), '#7d8486', { w: 2.4 });
      /* it was not cleaned after the last time */
      const curl: Pts = [];
      for (let i = 0; i <= 44; i++) {
        const q = (i / 44) * TAU * 3.4;
        curl.push([101 + Math.cos(q) * (17 + i * 0.12), 128 + i * 1.15 + Math.sin(q) * 5]);
      }
      curl.push([128, 190], [146, 194], [152, 182]);
      ink(g, curl, { w: 7, taper: 3 });
      ink(g, curl, { w: 4.2, col: '#d8a848', taper: 3 });
      steam(g, 116, 120, k, 2);
    },
    voice: (at) => {
      snd.tick({ v: 1.2, r: 1.2 });
      at(0.12, () => snd.scrape({ v: 1.6, len: 0.75, r: 1.5 }));
      at(0.72, () => snd.tick({ v: 1.2, r: 1 }));
    },
  },
  {
    id: 'banjo',
    twin: 'warmer',
    t: 'BANJO',
    b: 'Played at every wedding until 1922. Never since.',
    draw: (g, k) => {
      const v = k > 0 ? (1 - k) * 1.8 : 0;
      /* the neck */
      thing(
        g,
        [
          [93, 34],
          [107, 34],
          [109, 104],
          [91, 104],
        ],
        DARK,
        hard({ w: 2.6 }),
      );
      for (let i = 0; i < 6; i++) {
        g.fillStyle = '#c9b88a';
        g.fillRect(93, 42 + i * 10.5, 14, 1.8);
      }
      thing(
        g,
        [
          [91, 36],
          [86, 6],
          [94, 1],
          [106, 1],
          [114, 6],
          [109, 36],
        ],
        '#4a2c18',
        { w: 2.6 },
      );
      for (const y of [10, 24]) for (const d of [-1, 1]) thing(g, ring(100 + d * 19, y, 6, 4.4, 8), ENAMEL, { w: 2 });
      /* the drum */
      thing(g, ring(100, 146, 52, 50, 26), '#8a5a30', { w: W + 0.4 });
      thing(g, ring(100, 146, 44, 42.5, 24), '#efe2c0', {
        w: 2.4,
        inside: () => {
          const c = g.createRadialGradient(88, 130, 6, 100, 146, 52);
          c.addColorStop(0, 'rgba(255,255,240,.6)');
          c.addColorStop(0.5, 'rgba(255,255,240,0)');
          c.addColorStop(1, 'rgba(110,66,20,.42)');
          g.fillStyle = c;
          g.fillRect(40, 90, 120, 110);
        },
      });
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * TAU;
        g.save();
        g.translate(100 + Math.cos(a) * 49, 146 + Math.sin(a) * 47.5);
        g.rotate(a);
        g.fillStyle = '#d6d2c0';
        g.fillRect(-4.5, -2, 9, 4);
        g.strokeStyle = INK;
        g.lineWidth = 1.2;
        g.strokeRect(-4.5, -2, 9, 4);
        g.restore();
      }
      thing(
        g,
        [
          [84, 163],
          [116, 163],
          [114, 169],
          [86, 169],
        ],
        WOOD,
        hard({ w: 2 }),
      );
      for (let i = 0; i < 4; i++) {
        const x = 95 + i * 3.4,
          w = v * Math.sin(k * 150 + i);
        g.strokeStyle = 'rgba(40,30,20,.9)';
        g.lineWidth = 1.1;
        g.beginPath();
        g.moveTo(x, 8);
        g.quadraticCurveTo(x + w * 2.4, 90, x + (i - 1.5) * 2, 166);
        g.stroke();
      }
      if (k > 0) loud(g, 100, 146, 60, 76, clamp(k * 1.2), -0.5, PI + 0.5, 9);
    },
    voice: (at) => {
      [392, 494, 587, 784, 587, 494, 392].forEach((hz, i) => at(i * 0.105, () => snd.pluck({ v: 1.1, hz, len: 0.4 })));
    },
  },
  {
    id: 'warmer',
    twin: 'banjo',
    t: 'BED WARMER',
    b: 'Add hot coals. Slide between the sheets.',
    draw: (g, k) => {
      const hot = Math.sin(clamp(k) * PI);
      /* the handle, turned by somebody with time */
      thing(
        g,
        [
          [95, 96],
          [94, 78],
          [91, 70],
          [95, 62],
          [95, 26],
          [91, 18],
          [94, 4],
          [106, 4],
          [109, 18],
          [105, 26],
          [105, 62],
          [109, 70],
          [106, 78],
          [105, 96],
        ],
        DARK,
        { w: 2.8, inside: () => round(g, 91, 109, 0.9) },
      );
      thing(g, ring(100, 2, 0.1, 0.1, 4), null, { w: 0 });
      g.save();
      const j = k > 0 ? Math.sin(k * 40) * 0.02 * (1 - k) : 0;
      g.translate(100, 146);
      g.rotate(j);
      thing(g, ring(0, 0, 53, 49, 26), '#8a4a26', { w: W + 0.4 });
      if (hot > 0) {
        const c = g.createRadialGradient(0, 0, 20, 0, 0, 90);
        c.addColorStop(0, `rgba(255,150,50,${0.5 * hot})`);
        c.addColorStop(1, 'rgba(255,120,30,0)');
        g.fillStyle = c;
        g.fillRect(-92, -92, 184, 184);
      }
      thing(g, ring(0, 0, 47, 43.5, 24), COPPER, {
        w: 2.4,
        inside: () => {
          const c = g.createRadialGradient(-16, -18, 4, 0, 0, 56);
          c.addColorStop(0, 'rgba(255,236,200,.75)');
          c.addColorStop(0.4, 'rgba(255,210,160,.1)');
          c.addColorStop(1, 'rgba(70,20,4,.55)');
          g.fillStyle = c;
          g.fillRect(-60, -60, 120, 120);
        },
      });
      /* a star of holes */
      for (let i = 0; i < 8; i++)
        for (let q = 1; q < 4; q++) {
          const a = (i / 8) * TAU + (q % 2) * 0.12;
          g.fillStyle = hot > 0.05 ? `rgb(${60 + 195 * hot},${26 + 120 * hot},${10 + 30 * hot})` : '#2a120a';
          g.beginPath();
          g.arc(Math.cos(a) * q * 11, Math.sin(a) * q * 10.2, 2.9 - q * 0.3, 0, TAU);
          g.fill();
        }
      g.fillStyle = hot > 0.05 ? '#ffd27a' : '#2a120a';
      g.beginPath();
      g.arc(0, 0, 3.6, 0, TAU);
      g.fill();
      thing(g, box(-9, -58, 18, 14), '#9c5630', hard({ w: 2.4 }));
      g.restore();
    },
    voice: (at) => {
      for (let i = 0; i < 9; i++) at(i * 0.07 + 0.03 * (i % 3), () => snd.tick({ v: 0.7, r: 0.6 + 0.9 * ((i * 37) % 10) * 0.1 }));
      snd.huff({ v: 1.2, len: 0.9, r: 0.7 });
    },
  },
  {
    id: 'jack',
    twin: 'trap',
    t: 'BOOTJACK',
    b: 'Put your heel in. Then pull.',
    draw: (g, k) => {
      const w = k > 0 ? Math.sin(k * 34) * 0.12 * (1 - k) : 0;
      g.save();
      g.translate(100, 196);
      g.rotate(w * 0.4);
      g.translate(-100, -196 - (k > 0 ? 10 * Math.abs(Math.sin(k * PI * 3)) * (1 - k) : 0));
      /* a beetle of cast iron, whose horns take off boots */
      for (const d of [-1, 1]) {
        g.save();
        g.translate(100, 92);
        g.scale(d, 1);
        g.rotate(w);
        const horn: Pts = [
          [8, 6],
          [22, -22],
          [44, -50],
          [40, -80],
          [28, -88],
        ];
        ink(g, horn, { w: 18, taper: 2, seed: 2 });
        ink(g, horn, { w: 11.5, col: '#33363a', taper: 2, seed: 2 });
        ink(
          g,
          horn.map(([x, y]) => [x - 3, y - 1]),
          { w: 2.2, col: 'rgba(220,226,230,.5)', taper: 3 },
        );
        for (const [x, y, a] of [
          [22, 26, -0.2],
          [27, 52, 0.15],
          [22, 78, 0.5],
        ]) {
          ink(
            g,
            [
              [x, y],
              [x + 20, y - 8 + a * 20],
              [x + 28, y + 6 + a * 26],
            ],
            { w: 7.5, col: INK },
          );
          ink(
            g,
            [
              [x, y],
              [x + 20, y - 8 + a * 20],
              [x + 28, y + 6 + a * 26],
            ],
            { w: 3.6, col: '#4a4e52' },
          );
        }
        g.restore();
      }
      const iron = (p: Pts, s: number) =>
        thing(g, p, '#33363a', {
          w: W,
          seed: s,
          inside: () => {
            round(g, 70, 132, 0.8);
            hatch(g, 70, 90, 60, 110, { gap: 8, ang: -0.7, col: 'rgba(0,0,0,.35)' });
          },
        });
      iron(
        [
          [100, 112],
          [124, 124],
          [131, 154],
          [120, 184],
          [100, 196],
          [80, 184],
          [69, 154],
          [76, 124],
        ],
        4,
      );
      iron(ring(100, 100, 19, 17, 14), 6);
      ink(
        g,
        [
          [100, 116],
          [101, 154],
          [100, 192],
        ],
        { w: 2.6, col: 'rgba(0,0,0,.8)' },
      );
      /* what is left of the paint, and two small eyes */
      g.fillStyle = 'rgba(176,58,40,.75)';
      const r = rng(3);
      for (let i = 0; i < 12; i++) {
        g.beginPath();
        g.ellipse(100 + r.r(-22, 22), 150 + r.r(-26, 32), r.r(1.5, 6), r.r(1, 3), r() * 3, 0, TAU);
        g.fill();
      }
      for (const d of [-1, 1]) thing(g, ring(100 + d * 8, 94, 3.4, 3.4, 8), '#e0b04a', { w: 1.6 });
      g.restore();
    },
    voice: (at) => {
      for (const i of [0, 1, 2]) at(i * 0.24, () => snd.clunk({ v: 0.9 - i * 0.2, r: 1.5 }));
    },
  },
  {
    id: 'trap',
    twin: 'jack',
    t: 'MOUSETRAP',
    b: 'Baited with cheese. Look again in the morning.',
    draw: (g, k) => {
      const s = k > 0 ? clamp(k * 14) : 0,
        hop = k > 0 ? 22 * Math.sin(clamp((k - 0.05) * 2.4) * PI) : 0;
      g.save();
      g.translate(0, -hop);
      thing(g, box(54, 60, 92, 136), '#c9985c', {
        w: W + 0.4,
        soft: false,
        inside: () => {
          g.fillStyle = 'rgba(90,46,14,.22)';
          const r = rng(6);
          for (let i = 0; i < 24; i++) g.fillRect(56 + r() * 88, 60 + r() * 60, 1.2, r.r(20, 80));
          round(g, 54, 146, 0.5);
        },
      });
      words(g, 'SUPPER', 100, 188, { px: 15, font: CP, wt: 700, col: '#8c2f24', align: 'center' });
      /* the plate with the cheese */
      thing(g, box(84, 82, 32, 26), '#9aa19e', hard({ w: 2.2 }));
      if (k <= 0 || k > 0.99)
        thing(
          g,
          [
            [88, 104],
            [94, 86],
            [112, 92],
            [113, 105],
          ],
          '#f0c24a',
          {
            w: 2.2,
            soft: false,
            inside: () => ((g.fillStyle = '#b98a1c'), g.beginPath(), g.arc(101, 98, 2.6, 0, TAU), g.arc(108, 101, 1.8, 0, TAU), g.fill()),
          },
        );
      /* the spring, and the bar: down when it waits, over when it has */
      const Y = 132,
        L = 60 * Math.cos(s * PI);
      for (const [w, c] of [
        [8, INK],
        [4.4, '#a8aeb0'],
      ] as [number, string][])
        ink(
          g,
          [
            [64, Y],
            [64, Y + L],
            [136, Y + L],
            [136, Y],
          ],
          { w, col: c, soft: false, taper: 0 },
        );
      for (let i = 0; i < 9; i++) thing(g, ring(68 + i * 8, Y, 4, 8.5, 9, 0.2), '#8b9294', { w: 1.8 });
      ink(
        g,
        [
          [76, 70],
          [80, 150],
        ],
        { w: 3, col: s > 0.5 ? 'rgba(31,24,18,.2)' : INK },
      );
      g.restore();
      loud(g, 100, 100, 70, 90, clamp(k * 1.8), 0, TAU, 12);
    },
    voice: (at) => {
      snd.knock({ v: 1.6, r: 2.3 });
      snd.clunk({ v: 0.7, r: 2.2 });
      at(0.42, () => snd.knock({ v: 0.8, r: 1.3 }));
      at(0.52, () => snd.knock({ v: 0.4, r: 1.4 }));
    },
  },
  {
    id: 'trumpet',
    twin: 'funnel',
    t: 'EAR TRUMPET',
    b: 'Hold it to the better ear. Everybody shout.',
    draw: (g, k) => {
      const s = 1 + (k > 0 ? 0.08 * Math.sin(k * 30) * (1 - k) : 0);
      /* a foot of wood */
      thing(
        g,
        [
          [64, 190],
          [136, 190],
          [142, 197],
          [58, 197],
        ],
        DARK,
        hard({ w: 2.4 }),
      );
      thing(g, box(96, 160, 8, 32), IRON, hard({ w: 2 }));
      g.save();
      g.translate(100, 150);
      g.scale(s, s);
      g.translate(-100, -150);
      thing(
        g,
        [
          [38, 32],
          [48, 28],
          [56, 60],
          [66, 104],
          [84, 134],
          [104, 132],
          [116, 106],
          [118, 74],
          [184, 62],
          [176, 100],
          [152, 142],
          [118, 170],
          [84, 170],
          [58, 142],
          [46, 96],
        ],
        '#26201e',
        {
          w: W + 0.2,
          inside: () => {
            g.strokeStyle = 'rgba(255,240,210,.34)';
            g.lineWidth = 5;
            g.beginPath();
            g.moveTo(46, 40);
            g.bezierCurveTo(56, 90, 66, 150, 98, 152);
            g.stroke();
            /* gold leaves on black lacquer: he was a vain man */
            const r = rng(4);
            for (let i = 0; i < 15; i++) {
              const u = i / 14,
                x = 100 + 62 * u,
                y = 152 - 62 * u * u + r.r(-14, 14);
              g.save();
              g.translate(x, y);
              g.rotate(r() * 6);
              g.fillStyle = '#c9a24e';
              g.beginPath();
              g.ellipse(0, 0, 7, 2.6, 0, 0, TAU);
              g.fill();
              g.restore();
            }
          },
        },
      );
      thing(g, ring(151, 67, 34, 13, 18, -0.17), BRASS, { w: 2.6 });
      thing(g, ring(151, 68, 27, 8.6, 16, -0.17), '#120c0a', { w: 2 });
      thing(g, ring(42, 28, 10, 7, 10, -0.2), ENAMEL, { w: 2.6 });
      g.restore();
      loud(g, 150, 66, 34, 58, clamp(k * 1.3), -PI * 0.92, -PI * 0.08, 6);
    },
    voice: (at) => {
      snd.squeak({ v: 1.5, len: 0.26, r: 0.42 });
      at(0.36, () => snd.squeak({ v: 1.5, len: 0.42, r: 0.56 }));
    },
  },
  {
    id: 'funnel',
    twin: 'trumpet',
    t: 'OIL FUNNEL',
    b: 'Narrow end down. Pour slowly. No, slowly.',
    draw: (g, k) => {
      const tin = (p: Pts, x0: number, x1: number, s: number, so = false) =>
        thing(g, p, TIN, {
          w: W,
          soft: so,
          seed: s,
          inside: () => {
            brushed(g, x0, 30, x1 - x0, 170, { col: '#98a09d', seed: s });
            round(g, x0, x1);
          },
        });
      ink(g, ring(168, 84, 13, 15, 14), { w: 9, close: true });
      ink(g, ring(168, 84, 13, 15, 14), { w: 4.6, col: '#9aa3a0', close: true });
      tin(
        [
          [93, 138],
          [107, 138],
          [104, 192],
          [97, 196],
        ],
        92,
        108,
        3,
      );
      tin(
        [
          [36, 62],
          [164, 62],
          [150, 90],
          [112, 142],
          [88, 142],
          [50, 90],
        ],
        36,
        164,
        5,
      );
      thing(g, ring(100, 60, 66, 15, 22), '#aeb6b3', { w: W });
      thing(g, ring(100, 61, 58, 10.6, 20), '#2a2c2c', {
        w: 2,
        inside: () => {
          g.fillStyle = 'rgba(200,214,210,.3)';
          g.fillRect(40, 62, 120, 12);
        },
      });
      /* fifty years of oil */
      g.fillStyle = 'rgba(40,26,8,.62)';
      for (const [x, h] of [
        [78, 40],
        [92, 62],
        [122, 34],
      ]) {
        g.beginPath();
        g.roundRect(x, 74, 7, h, 4);
        g.fill();
      }
      if (k > 0 && k < 1)
        for (let i = 0; i < 5; i++) {
          /* it says glug */
          const q = (k * 1.7 + i * 0.2) % 1,
            r = 4 + 5 * q + (i % 2) * 2;
          g.globalAlpha = 1 - q * q;
          thing(g, ring(76 + i * 12 + 4 * Math.sin(q * 7 + i), 58 - 46 * q, r, r, 10), 'rgba(224,168,58,.75)', { w: 1.8 });
          g.globalAlpha = 1;
        }
      words(g, 'OIL', 104, 112, { px: 20, font: CP, wt: 700, col: 'rgba(24,20,16,.7)', align: 'center', rot: -0.05 });
    },
    voice: (at) => {
      for (const i of [0, 1, 2, 3]) at(i * 0.2, () => snd.pluck({ v: 1, hz: 300 + i * 52, len: 0.12 }));
    },
  },
  {
    id: 'tureen',
    twin: 'spittoon',
    t: 'SOUP TUREEN',
    b: 'Sundays only. Serves eight. Wipe the rim.',
    draw: (g, k) => {
      const up = 24 * Math.sin(clamp(k * 1.1) * PI);
      for (const d of [-1, 1]) {
        const h: Pts = [
          [100 + d * 58, 116],
          [100 + d * 84, 108],
          [100 + d * 86, 132],
          [100 + d * 60, 142],
        ];
        ink(g, h, { w: 13, taper: 0 });
        ink(g, h, { w: 7.6, col: ENAMEL, taper: 0 });
      }
      thing(
        g,
        [
          [72, 178],
          [128, 178],
          [138, 196],
          [62, 196],
        ],
        ENAMEL,
        { w: W, soft: false, inside: () => round(g, 62, 138, 0.7) },
      );
      thing(
        g,
        [
          [36, 106],
          [40, 140],
          [62, 172],
          [100, 182],
          [138, 172],
          [160, 140],
          [164, 106],
        ],
        ENAMEL,
        {
          w: W + 0.4,
          inside: () => {
            round(g, 36, 164, 0.7);
            /* a wreath */
            for (let i = 0; i < 11; i++) {
              const u = i / 10,
                x = 50 + 100 * u,
                y = 142 + 14 * Math.sin(u * PI);
              thing(g, ring(x, y, 6.5, 3.6, 8, i % 2 ? 0.7 : -0.7), '#5c8a4e', { w: 1 });
              if (i % 3 === 1) thing(g, ring(x + 3, y - 7, 4.4, 4.4, 7), '#b8402f', { w: 1 });
            }
          },
        },
      );
      hoop(g, 34, 166, 101, '#c9a24e', 6);
      steam(g, 100, 92, k);
      g.save();
      g.translate(0, -up);
      thing(
        g,
        [
          [38, 102],
          [54, 74],
          [100, 58],
          [146, 74],
          [162, 102],
          [100, 109],
        ],
        ENAMEL,
        {
          w: W,
          inside: () => {
            round(g, 38, 162, 0.7);
            hoop(g, 46, 154, 84, '#c9a24e', 3);
          },
        },
      );
      /* an artichoke, or a pine cone. The family never agreed */
      thing(g, ring(100, 50, 11, 13, 12), '#6f9a5a', {
        w: 2.4,
        inside: () => hatch(g, 88, 36, 24, 28, { gap: 5, ang: 0.8, col: 'rgba(20,50,20,.8)' }),
      });
      g.restore();
    },
    voice: (at) => {
      snd.pluck({ v: 1, hz: 988, len: 0.3 });
      at(0.62, () => (snd.pluck({ v: 1.1, hz: 880, len: 0.5 }), snd.tick({ v: 1, r: 1.3 })));
    },
  },
  {
    id: 'spittoon',
    twin: 'tureen',
    t: 'SPITTOON',
    b: 'Stand well back. It rings when you hit it.',
    draw: (g, k) => {
      const j = k > 0 ? Math.sin(k * 60) * 0.045 * (1 - k) : 0;
      g.save();
      g.translate(100, 196);
      g.rotate(j);
      g.translate(-100, -196);
      thing(
        g,
        [
          [34, 72],
          [60, 92],
          [78, 108],
          [60, 126],
          [48, 152],
          [56, 184],
          [76, 196],
          [124, 196],
          [144, 184],
          [152, 152],
          [140, 126],
          [122, 108],
          [140, 92],
          [166, 72],
        ],
        BRASS,
        {
          w: W + 0.4,
          inside: () => {
            brushed(g, 30, 60, 140, 140, { col: '#c2963f', seed: 4 });
            round(g, 40, 160, 1.15);
            g.fillStyle = 'rgba(255,250,214,.65)';
            g.beginPath();
            g.ellipse(74, 146, 7, 20, 0.25, 0, TAU);
            g.fill();
            g.fillStyle = 'rgba(60,30,4,.35)';
            g.fillRect(30, 104, 140, 9);
          },
        },
      );
      thing(g, ring(100, 71, 67, 13, 24), '#dcb45c', { w: W });
      thing(g, ring(100, 72, 40, 7, 18), '#22160a', { w: 2.2 });
      /* dents: people do try */
      for (const [x, y] of [
        [118, 164],
        [92, 178],
      ])
        ink(
          g,
          [
            [x - 7, y],
            [x, y + 4],
            [x + 7, y - 1],
          ],
          { w: 2, col: 'rgba(60,30,6,.8)' },
        );
      g.restore();
      loud(g, 100, 60, 58, 76, clamp(k * 1.2), -PI * 0.95, -PI * 0.05, 7);
    },
    voice: (at) => {
      snd.pluck({ v: 1.7, hz: 1174, len: 1.6 });
      snd.pluck({ v: 0.9, hz: 1758, len: 1.2 });
    },
  },
];
/** by id: churn washer pail pot snowshoe beater tongs curler banjo warmer jack trap trumpet funnel tureen spittoon */
export const THINGS: Record<string, Thing> = Object.fromEntries(LIST.map((t) => [t.id, t]));
/** a child's mitten, red, with a white band and a mended thumb. 120 by 150, around 0, 0. `d` = -1 for the other hand */
export function mitten(g: G, d = 1) {
  g.save();
  g.scale(d, 1);
  const wool = '#a8322c',
    knit = (x: number, y: number, w: number, h: number, c: string) => {
      g.strokeStyle = c;
      g.lineWidth = 1.7;
      for (let j = 0; j < h; j += 7.4)
        for (let i = 0; i < w; i += 7.4) {
          g.beginPath();
          g.moveTo(x + i, y + j);
          g.lineTo(x + i + 3.7, y + j + 4.6);
          g.lineTo(x + i + 7.4, y + j);
          g.stroke();
        }
    };
  thing(
    g,
    [
      [28, 14],
      [44, -6],
      [57, -8],
      [60, 4],
      [50, 22],
      [31, 40],
    ],
    wool,
    { w: 3, inside: () => knit(20, -14, 50, 60, 'rgba(60,8,8,.5)') },
  );
  /* somebody has mended the thumb with what there was */
  thing(
    g,
    [
      [45, -5],
      [57, -8],
      [60, 4],
      [51, 9],
    ],
    '#3c5f86',
    { w: 1.6, inside: () => hatch(g, 42, -12, 22, 24, { gap: 4, ang: 0.4, col: 'rgba(240,240,230,.6)' }) },
  );
  thing(
    g,
    [
      [-34, 44],
      [-37, 0],
      [-32, -42],
      [-10, -66],
      [14, -62],
      [30, -38],
      [33, 0],
      [32, 44],
    ],
    wool,
    {
      w: 3.2,
      inside: () => {
        knit(-42, -72, 82, 120, 'rgba(60,8,8,.5)');
        g.fillStyle = '#efe4cc';
        g.fillRect(-42, -22, 84, 17);
        g.fillStyle = wool;
        for (let i = -5; i < 6; i++) {
          g.beginPath();
          g.moveTo(i * 13 - 5, -13.5);
          g.lineTo(i * 13, -19);
          g.lineTo(i * 13 + 5, -13.5);
          g.lineTo(i * 13, -8);
          g.fill();
        }
        const s = g.createLinearGradient(-36, 0, 36, 0);
        s.addColorStop(0, 'rgba(255,220,190,.2)');
        s.addColorStop(0.5, 'rgba(0,0,0,0)');
        s.addColorStop(1, 'rgba(30,0,0,.4)');
        g.fillStyle = s;
        g.fillRect(-44, -74, 92, 130);
      },
    },
  );
  /* the cuff */
  thing(
    g,
    [
      [-36, 42],
      [34, 42],
      [36, 70],
      [-38, 70],
    ],
    '#efe4cc',
    {
      w: 3,
      soft: false,
      inside: () => {
        g.strokeStyle = 'rgba(110,80,50,.55)';
        g.lineWidth = 2;
        for (let i = -36; i < 38; i += 7) (g.beginPath(), g.moveTo(i, 40), g.lineTo(i, 72), g.stroke());
      },
    },
  );
  g.restore();
}
