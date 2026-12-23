// Small printed and painted things of the foyer: one sheet for all the labels, a photograph, a board of prices, a page of algebra and the street
// behind the glass.
import { mat } from '../../gfx/materials';
import type { Builder } from '../../gfx/builder';
import { lerp, PI, rng, TAU } from '../../core/util';
import { age, F, fit, paint } from '../../kit/signs';
type G = CanvasRenderingContext2D;
const poly = (g: G, p: number[][], c: string | CanvasGradient) => {
  g.fillStyle = c;
  g.beginPath();
  p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fill();
};
const disc = (g: G, x: number, y: number, r: number, c: string, ry = r, rot = 0) => {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, r, ry, rot, 0, TAU);
  g.fill();
};
const line = (g: G, p: number[][], c: string, w: number) => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.stroke();
};
const fall = (g: G, w: number, y0: number, y1: number, ...c: string[]) => {
  const q = g.createLinearGradient(0, y0, 0, y1);
  c.forEach((k, i) => q.addColorStop(i / (c.length - 1), k));
  g.fillStyle = q;
  g.fillRect(0, y0, w, y1 - y0 + 1);
};
/** a plate with a word on it */
const plate =
  (t: string, bg: string, fg: string, font = F.cap, wt = 400, rim = true, k = 0.66) =>
  (g: G, w: number, h: number) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    if (rim) {
      g.strokeStyle = fg;
      g.lineWidth = 3;
      g.strokeRect(6, 6, w - 12, h - 12);
    }
    g.fillStyle = fg;
    fit(g, t, w / 2, h * 0.54, w * 0.86, h * k, font, wt);
  };
/** a box of sweets: name, two colours, and something that ought to make you want them */
const sweets = (name: string, sub: string, bg: string, fg: string, art: (g: G, w: number, h: number) => void) => (g: G, w: number, h: number) => {
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  art(g, w, h);
  g.fillStyle = fg;
  fit(g, name, w * 0.5, h * 0.36, w * 0.9, h * 0.42, F.cap);
  fit(g, sub, w * 0.5, h * 0.82, w * 0.86, h * 0.17, F.ov, 800);
};
const paperStrip = (a: string, b: string) => (g: G, w: number, h: number) => {
  g.fillStyle = '#efe2b8';
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(150,90,30,.16)';
  g.fillRect(0, 0, w, 6);
  g.fillRect(0, h - 6, w, 6);
  g.fillStyle = '#a3271f';
  fit(g, a, w / 2, b ? h * 0.36 : h * 0.54, w * 0.9, b ? h * 0.52 : h * 0.62, F.ov, 800);
  if (b) {
    g.fillStyle = '#2a2420';
    fit(g, b, w / 2, h * 0.76, w * 0.9, h * 0.32, F.ov, 700);
  }
};
const SHEET = {
  popcorn: [380, 74, plate('POPCORN', '#efe2c2', '#a3271f', F.cap, 400, false, 0.92)],
  tickets: [380, 100, plate('TICKETS', '#1f3f3a', '#f0d99a', F.cap, 400, true, 0.7)],
  next: [250, 74, plate('NEXT', '#4a2c1c', '#f0d99a')],
  late: [320, 92, paperStrip('LANTERN NIGHT', 'Friday, after the boats')],
  nov2: [320, 92, paperStrip('COMING NOV. 2', '')],
  nosale: [
    220,
    92,
    (g, w, h) => {
      g.fillStyle = '#1c1a18';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#f2ead2';
      g.fillRect(16, 12, 116, h - 24);
      g.fillRect(142, 12, 62, h - 24);
      g.fillStyle = '#1c1a18';
      fit(g, 'NO SALE', 74, h * 0.53, 100, 40, F.ov, 800);
      fit(g, '00', 173, h * 0.53, 50, 48, F.ov, 800);
    },
  ],
  taps: [
    300,
    76,
    (g, w, h) => {
      ['ORANGE', 'GRAPE', 'BROWN'].forEach((t, i) => {
        g.fillStyle = ['#e07a2c', '#6a3f7a', '#5a3a26'][i];
        g.fillRect((i * w) / 3, 0, w / 3, h);
        g.fillStyle = '#fff4d8';
        fit(g, t, ((i + 0.5) * w) / 3, h * 0.53, w * 0.28, 36, F.ov, 800);
      });
    },
  ],
  cold: [
    160,
    96,
    (g, w, h) => {
      g.fillStyle = '#3f6f86';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#eef4ee';
      fit(g, 'COLD', w / 2, h * 0.5, w * 0.8, 62, F.ov, 800);
      /* on a strip of tape */
      g.save();
      g.translate(w * 0.5, h * 0.84);
      g.rotate(-0.04);
      g.fillStyle = '#e8dab2';
      g.fillRect(-52, -12, 104, 24);
      g.fillStyle = '#2a2420';
      fit(g, 'in January', 0, 1, 96, 21, F.mk);
      g.restore();
    },
  ],
  booth: [
    300,
    130,
    (g, w, h) => {
      g.fillStyle = '#6f2a26';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#f0d99a';
      g.lineWidth = 3;
      g.strokeRect(7, 7, w - 14, h - 14);
      g.fillStyle = '#f0d99a';
      fit(g, 'BOOTH', w / 2, h * 0.36, w * 0.8, 58, F.cap);
      fit(g, 'He can hear you from up there', w / 2, h * 0.74, w * 0.84, 22, F.ov, 700);
    },
  ],
  office: [
    250,
    120,
    (g, w, h) => {
      g.clearRect(0, 0, w, h);
      g.fillStyle = '#2a1c10';
      fit(g, 'OFFICE', w / 2, h * 0.3, w * 0.9, 50, F.ov, 800);
      fit(g, 'I. Ruiz', w / 2, h * 0.64, w * 0.7, 30, F.ov, 600);
      fit(g, 'also tickets, also mop', w / 2, h * 0.88, w * 0.9, 21, F.mk);
    },
  ],
  n36: [
    64,
    76,
    (g, w, h) => {
      g.clearRect(0, 0, w, h);
      disc(g, w / 2, h * 0.56, 29, '#d8ac4e');
      disc(g, w / 2, h * 0.56, 25, '#b88a34');
      g.fillStyle = '#2a1c0c';
      fit(g, '36', w / 2, h * 0.58, 44, 34, F.ov, 800);
      disc(g, w / 2, 9, 6, '#d8ac4e');
      disc(g, w / 2, 9, 3, '#3a2a14');
    },
  ],
  bag: [
    150,
    200,
    (g, w, h) => {
      g.fillStyle = '#f2e8d0';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#b8352a';
      for (let i = 0; i < 5; i++) g.fillRect(i * 32 + 4, 0, 15, h);
      disc(g, w / 2, h * 0.52, 52, '#f2e8d0', 40);
      g.fillStyle = '#b8352a';
      fit(g, 'The', w / 2, h * 0.42, 60, 22, F.cap);
      fit(g, 'Vista', w / 2, h * 0.56, 88, 38, F.cap);
    },
  ],
  glove: [
    260,
    360,
    (g, w, h) => {
      g.fillStyle = '#4a2c1c';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#e4d8b8';
      g.fillRect(14, 14, w - 28, h - 28);
      /* one glove, left. Red wool, darned at the thumb */
      g.save();
      g.translate(w / 2 + 6, 150);
      g.rotate(0.06);
      const c = '#a8322c';
      line(
        g,
        [
          [-26, -10],
          [-36, -78],
        ],
        c,
        21,
      );
      line(
        g,
        [
          [-6, -14],
          [-9, -94],
        ],
        c,
        21,
      );
      line(
        g,
        [
          [14, -12],
          [18, -88],
        ],
        c,
        21,
      );
      line(
        g,
        [
          [32, -2],
          [43, -66],
        ],
        c,
        19,
      );
      line(
        g,
        [
          [-30, 34],
          [-70, -4],
        ],
        c,
        23,
      );
      poly(
        g,
        [
          [-40, -14],
          [42, -14],
          [40, 52],
          [-34, 56],
        ],
        c,
      );
      poly(
        g,
        [
          [-36, 52],
          [40, 48],
          [42, 92],
          [-36, 94],
        ],
        '#8a2620',
      );
      for (let i = 0; i < 9; i++)
        line(
          g,
          [
            [-32 + i * 8.6, 56],
            [-33 + i * 8.8, 90],
          ],
          'rgba(255,200,180,.25)',
          2.4,
        );
      for (let y = -86; y < 52; y += 6)
        line(
          g,
          [
            [-44, y],
            [46, y + 2],
          ],
          'rgba(40,0,0,.12)',
          1.6,
        );
      for (let i = 0; i < 5; i++)
        line(
          g,
          [
            [-68 + i * 6, -2 + i * 4],
            [-58 + i * 5, -12 + i * 6],
          ],
          '#e8d8a8',
          2.2,
        );
      g.restore();
      g.fillStyle = '#2a2420';
      fit(g, 'FOUND: one glove, left.', w / 2, 278, w * 0.78, 21, F.cp, 700);
      fit(g, 'The Lyric, March 1936.', w / 2, 302, w * 0.78, 19, F.cp, 700);
      fit(g, 'We are still holding it.', w / 2, 326, w * 0.78, 19, F.cp, 700);
    },
  ],
  c1: [
    170,
    84,
    sweets('Loon Drops', 'you will hear about it', '#23405a', '#f2ead2', (g, w, h) => {
      for (let i = 0; i < 9; i++) disc(g, (i * 41) % w, h * (0.2 + ((i * 7) % 6) / 9), 7, i % 2 ? '#3a5f7f' : '#c23b26');
    }),
  ],
  c2: [
    170,
    84,
    sweets('Slow Toffee', 'lasts both features', '#d9a032', '#5a2a14', (g, w, h) => {
      g.strokeStyle = '#c28a1c';
      g.lineWidth = 11;
      for (let i = 0; i < 5; i++) {
        g.beginPath();
        g.moveTo(0, i * 22);
        g.quadraticCurveTo(w / 2, i * 22 + 26, w, i * 22 - 8);
        g.stroke();
      }
      void h;
    }),
  ],
  c3: [
    170,
    84,
    sweets('Peppermint Planks', 'saw your own', '#efe6d4', '#2f6a52', (g, w, h) => {
      for (let i = -2; i < 9; i++)
        poly(
          g,
          [
            [i * 26, h],
            [i * 26 + 12, h],
            [i * 26 + 40, 0],
            [i * 26 + 28, 0],
          ],
          '#d9e4d4',
        );
      void w;
    }),
  ],
  c4: [
    170,
    84,
    sweets('Fog Chews', 'flavor to be announced', '#8f9a9c', '#22303a', (g, w) => {
      for (let i = 0; i < 8; i++) disc(g, (i * 37) % w, 20 + ((i * 23) % 50), 22, 'rgba(230,236,232,.28)', 12);
    }),
  ],
  c5: [
    170,
    84,
    sweets('Raisins, Plain', 'we tried to warn you', '#5a2f4a', '#f0d9a0', (g, w, h) => {
      for (let i = 0; i < 16; i++) disc(g, (i * 53) % w, (i * 31) % h, 4.5, '#3a1a30', 3);
    }),
  ],
  c6: [
    170,
    84,
    sweets('Tin Buttons', 'candy. not buttons.', '#c2452c', '#fff0d0', (g, w, h) => {
      for (let i = 0; i < 7; i++) {
        const x = 14 + i * 24,
          y = i % 2 ? 16 : h - 18;
        disc(g, x, y, 9, '#e8b84a');
        disc(g, x - 2.6, y, 1.6, '#7a2a18');
        disc(g, x + 2.6, y, 1.6, '#7a2a18');
      }
      void w;
    }),
  ],
  c7: [
    170,
    84,
    sweets('Salt Herring', 'for the Finnish', '#1c1c20', '#f2ead2', (g, w, h) => {
      for (const y of [18, h - 14]) {
        disc(g, w * 0.5, y, 40, '#3a4a5a', 7);
        poly(
          g,
          [
            [w * 0.5 + 34, y],
            [w * 0.5 + 54, y - 9],
            [w * 0.5 + 54, y + 9],
          ],
          '#3a4a5a',
        );
      }
    }),
  ],
  c8: [
    170,
    84,
    sweets('Marrow Mints', 'since the move', '#2f6a5e', '#f2e2b0', (g, w, h) => {
      disc(g, w / 2, h / 2, 58, '#3a7f70', 34);
    }),
  ],
} satisfies Record<string, [number, number, (g: G, w: number, h: number) => void]>;
export type Piece = keyof typeof SHEET;
const S = 1024,
  where = new Map<Piece, [number, number, number, number]>();
/* rows, the tallest first */
{
  let x = 0,
    y = 0,
    h = 0;
  for (const [n, [w, hh]] of (Object.entries(SHEET) as [Piece, (typeof SHEET)[Piece]][]).sort((a, b) => b[1][1] - a[1][1])) {
    if (x + w + 4 > S) {
      x = 0;
      y += h + 4;
      h = 0;
    }
    where.set(n, [x + 2, y + 2, w, hh]);
    x += w + 4;
    h = Math.max(h, hh);
  }
}
export const foyerAtlas = () =>
  paint('cinfoyer', S, S, (g) => {
    g.clearRect(0, 0, S, S);
    for (const [n, [x, y, w, h]] of where) {
      g.save();
      g.translate(x, y);
      g.beginPath();
      g.rect(0, 0, w, h);
      g.clip();
      SHEET[n][2](g, w, h);
      g.restore();
    }
  });
/** one piece of that sheet, facing +z, w wide */
export function piece(b: Builder, n: Piece, x: number, y: number, z: number, w: number) {
  const [px, py, pw, ph] = where.get(n)!;
  b.use(mat(null, { map: foyerAtlas(), rough: 0.7, alphaTest: 0.4, key: 'cinfoyer' }));
  b.pic(x, y, z, w, (w * ph) / pw, px / S, 1 - (py + ph) / S, (px + pw) / S, 1 - py / S);
}
/** black felt, white letters, and never enough of them */
export const pricesTex = () =>
  paint('cinpricesT', 640, 250, (g, W, H) => {
    g.fillStyle = '#17181a';
    g.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 6) {
      g.fillStyle = 'rgba(255,255,255,.035)';
      g.fillRect(0, y, W, 2);
    }
    const row = (t: string, p: string, y: number, miss: number[] = []) => {
      g.font = `800 34px ${F.ov}`;
      g.textBaseline = 'middle';
      g.textAlign = 'left';
      let x = 34;
      [...t].forEach((c, i) => {
        const w = g.measureText(c).width + 5;
        g.fillStyle = '#f2efe2';
        /* a letter that fell off leaves two little holes */
        if (miss.includes(i)) {
          g.fillStyle = 'rgba(255,255,255,.2)';
          g.fillRect(x + w / 2 - 2, y - 7, 3, 3);
          g.fillRect(x + w / 2 - 2, y + 7, 3, 3);
        } else g.fillText(c, x, y + Math.sin(i * 7 + y) * 1.6);
        x += w;
      });
      g.textAlign = 'right';
      g.fillStyle = '#f0c25a';
      g.fillText(p, W - 34, y);
    };
    row('POPCORN', '.50  .75', 38);
    row('BUTTER', 'IT IS', 80);
    row('SODA', '.50', 122);
    row('CANDY', '.35', 164, [3]);
    row('QUIET', 'FREE', 208);
    age(g, W, H, 0.4, 5);
  });
/** an exercise book, open where she stopped */
export const algebraTex = () =>
  paint('cinalgebraT', 768, 530, (g, W, H) => {
    g.fillStyle = '#f2eedd';
    g.fillRect(0, 0, W, H);
    for (let y = 54; y < H; y += 25) {
      g.fillStyle = 'rgba(80,120,180,.32)';
      g.fillRect(0, y, W, 1.4);
    }
    g.fillStyle = 'rgba(200,60,60,.35)';
    g.fillRect(52, 0, 1.6, H);
    g.fillRect(W / 2 + 40, 0, 1.6, H);
    const q = g.createLinearGradient(W / 2 - 34, 0, W / 2 + 34, 0);
    q.addColorStop(0, 'rgba(60,40,20,0)');
    q.addColorStop(0.5, 'rgba(60,40,20,.34)');
    q.addColorStop(1, 'rgba(60,40,20,0)');
    g.fillStyle = q;
    g.fillRect(W / 2 - 34, 0, 68, H);
    const say = (t: string, x: number, y: number, px = 22, c = '#23305a', r = 0) => {
      g.save();
      g.translate(x, y);
      g.rotate(r);
      g.font = `400 ${px}px ${F.mk}`;
      g.fillStyle = c;
      g.textAlign = 'left';
      g.textBaseline = 'alphabetic';
      g.fillText(t, 0, 0);
      g.restore();
    };
    say('M. Ruiz   Algebra   p. 114', 62, 44, 21);
    say('4. A train leaves Detroit', 62, 92, 21);
    say('at nine o’clock.', 62, 117, 21);
    say('x = when does it get here', 62, 154, 21);
    say('x = 10', 62, 190);
    line(
      g,
      [
        [58, 184],
        [134, 180],
      ],
      '#23305a',
      3,
    );
    say('x = 2:30', 160, 190);
    line(
      g,
      [
        [156, 184],
        [258, 180],
      ],
      '#23305a',
      3,
    );
    say('x = there is no station', 62, 226, 22);
    /* and a train, which is good */
    g.save();
    g.translate(84, 300);
    for (let i = 0; i < 4; i++) {
      line(
        g,
        [
          [i * 58, 0],
          [i * 58 + 50, 0],
          [i * 58 + 50, 30],
          [i * 58, 30],
          [i * 58, 0],
        ],
        '#23305a',
        2.6,
      );
      for (const k of [12, 38]) {
        g.beginPath();
        g.arc(i * 58 + k, 36, 6, 0, TAU);
        g.strokeStyle = '#23305a';
        g.stroke();
      }
    }
    line(
      g,
      [
        [210, 0],
        [210, -16],
        [220, -16],
        [220, 0],
      ],
      '#23305a',
      2.6,
    );
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.arc(208 - i * 26, -30 - i * 7, 8 + i * 4, 0, TAU);
      g.stroke();
    }
    g.restore();
    line(
      g,
      [
        [70, 344],
        [350, 344],
      ],
      '#23305a',
      2.6,
    );
    say('(It is late.)', 200, 384, 20, '#8a3a24', -0.04);
    /* the other page is the seating plan of last night */
    const x0 = W / 2 + 62,
      r = rng(7);
    say('Wednesday', x0, 44, 21);
    const taken = [17, 18, 40, 53, 54, 71, 90];
    for (let i = 0; i < 96; i++) {
      const c = i % 12,
        x = x0 + c * 21 + (c > 2 ? 12 : 0) + (c > 8 ? 12 : 0),
        y = 72 + Math.floor(i / 12) * 25;
      line(
        g,
        [
          [x, y],
          [x + 14, y + r.s() * 1.4],
          [x + 14, y + 14],
          [x, y + 14],
          [x, y],
        ],
        '#23305a',
        1.7,
      );
      if (taken.includes(i))
        poly(
          g,
          [
            [x + 1, y + 1],
            [x + 13, y + 1],
            [x + 13, y + 13],
            [x + 1, y + 13],
          ],
          '#23305a',
        );
    }
    say('96 - 89 = 7', x0, 302, 25);
    say('one asleep. he paid', x0, 334, 21);
    say('for the whole thing.', x0, 359, 21);
    say('7 x 2.50 = 17.50', x0, 396, 21);
    say('electricity = 19', x0, 422, 21);
    say('=> we need x more people', x0, 462, 21, '#8a3a24');
    say('or one who is x hungry', x0, 488, 21, '#8a3a24');
    age(g, W, H, 0.5, 9);
  });
/** the last Sunday but one in October 1951. Whoever wanted to sit in the new house carried their own two seats up to it */
export const upTheHillTex = () =>
  paint('cinhillT', 640, 484, (g, W, H) => {
    const S0 = '#e4d2ac',
      D = '#3a2a1c';
    fall(g, W, 0, 210, '#cbb48a', '#e8dab8');
    /* the hill goes up to the right. Below it the old town stands with nothing in its windows */
    poly(
      g,
      [
        [0, 214],
        [120, 196],
        [260, 220],
        [420, 204],
        [W, 180],
        [W, H],
        [0, H],
      ],
      '#a88c62',
    );
    const r = rng(1951);
    for (let i = 0; i < 9; i++) {
      const x = 14 + i * 27,
        y = 232 + (i % 3) * 9,
        w = r.r(17, 25),
        h = r.r(13, 20);
      poly(
        g,
        [
          [x, y],
          [x, y - h],
          [x + w / 2, y - h - 10],
          [x + w, y - h],
          [x + w, y],
        ],
        ['#7a6242', '#8a7250', '#6a5438'][i % 3],
      );
      g.fillStyle = '#2f2216';
      g.fillRect(x + 4, y - h + 4, 4, 5);
      g.fillRect(x + w - 9, y - h + 4, 4, 5);
    }
    /* a church without a bell, a picture house without letters */
    poly(
      g,
      [
        [166, 236],
        [166, 186],
        [173, 168],
        [180, 186],
        [180, 236],
      ],
      '#7a6242',
    );
    poly(
      g,
      [
        [196, 246],
        [196, 204],
        [246, 204],
        [246, 246],
      ],
      '#5f4a30',
    );
    g.fillStyle = '#cbb48a';
    g.fillRect(200, 214, 42, 7);
    g.fillStyle = '#8f7450';
    g.beginPath();
    g.moveTo(W, 128);
    g.quadraticCurveTo(430, 190, 300, 300);
    g.quadraticCurveTo(180, 390, 0, 430);
    g.lineTo(0, H);
    g.lineTo(W, H);
    g.fill();
    for (let i = 0; i < 420; i++) {
      const x = r() * W,
        y = lerp(300, H, r());
      line(
        g,
        [
          [x, y],
          [x + r.s() * 3, y - r.r(4, 11)],
        ],
        `rgba(${r() < 0.5 ? '60,42,24' : '216,190,140'},.35)`,
        1.3,
      );
    }
    /* the road, and on it everybody, one behind the other, each with a chair for a hat */
    const at = (t: number): [number, number, number] => {
      const x = lerp(40, 610, t),
        y = lerp(452, 158, Math.pow(t, 1.05)) - 26 * Math.sin(t * PI);
      return [x, y, lerp(1.28, 0.36, t)];
    };
    for (let i = 0; i < 26; i++) {
      const a = at(i / 25),
        b = at((i + 1) / 25);
      line(
        g,
        [
          [a[0] - 14 * a[2], a[1] + 4],
          [b[0] - 14 * b[2], b[1] + 4],
        ],
        'rgba(230,212,170,.5)',
        24 * a[2],
      );
    }
    const who = (x: number, y: number, k: number, i: number) => {
      g.save();
      g.translate(x, y);
      g.scale(k, k);
      const kid = i === 4 || i === 9 || i === 14,
        q = kid ? 0.68 : 1,
        c = ['#3a2c20', '#5a4430', '#2f2620', '#6a5238'][i % 4];
      g.scale(q, q);
      const st = i % 2 ? 7 : -5;
      line(
        g,
        [
          [0, -34],
          [st, 0],
        ],
        D,
        7,
      );
      line(
        g,
        [
          [1, -34],
          [-st + 2, 0],
        ],
        D,
        7,
      );
      if (i % 3 === 1)
        poly(
          g,
          [
            [-13, -20],
            [13, -20],
            [9, -62],
            [-9, -62],
          ],
          c,
        );
      else
        poly(
          g,
          [
            [-10, -30],
            [11, -30],
            [11, -64],
            [-10, -64],
          ],
          c,
        );
      disc(g, 1, -72, 7, S0, 8);
      /* two seats joined at the arm, upside down on the head; the small ones carry the cushion */
      if (kid) {
        g.fillStyle = '#5a2f24';
        g.fillRect(-15, -92, 32, 11);
        line(
          g,
          [
            [-9, -58],
            [-12, -82],
          ],
          c,
          5,
        );
        line(
          g,
          [
            [10, -58],
            [14, -82],
          ],
          c,
          5,
        );
      } else {
        g.save();
        g.rotate(-0.05 + 0.03 * (i % 3));
        poly(
          g,
          [
            [-26, -82],
            [28, -82],
            [28, -90],
            [-26, -90],
          ],
          '#4a2c20',
        );
        for (const s of [-26, 0, 24]) {
          line(
            g,
            [
              [s, -86],
              [s - 4, -112],
            ],
            '#2a1c14',
            3.4,
          );
          line(
            g,
            [
              [s, -112],
              [s + 9, -112],
            ],
            '#2a1c14',
            3,
          );
        }
        poly(
          g,
          [
            [-28, -82],
            [-20, -60],
            [-14, -60],
            [-20, -82],
          ],
          '#5a3626',
        );
        g.restore();
        line(
          g,
          [
            [-9, -60],
            [-17, -84],
          ],
          c,
          5.5,
        );
        line(
          g,
          [
            [10, -60],
            [18, -84],
          ],
          c,
          5.5,
        );
      }
      g.restore();
    };
    for (let i = 17; i >= 0; i--) {
      const [x, y, k] = at(i / 17 + (i % 2) * 0.008);
      who(x, y, k, i);
    }
    /* and one who stands still beside the road with a bell rope over his arm, looking the other way */
    g.save();
    g.translate(330, 408);
    line(
      g,
      [
        [0, -46],
        [-3, 0],
      ],
      D,
      8,
    );
    line(
      g,
      [
        [4, -46],
        [8, 0],
      ],
      D,
      8,
    );
    poly(
      g,
      [
        [-12, -40],
        [16, -40],
        [13, -86],
        [-9, -86],
      ],
      '#4a3a2a',
    );
    disc(g, 2, -96, 9, S0, 10);
    disc(g, 2, -103, 12, '#2a1e16', 4);
    g.strokeStyle = '#c8b080';
    g.lineWidth = 3;
    g.beginPath();
    g.ellipse(18, -44, 7, 14, 0.1, 0, TAU);
    g.stroke();
    g.restore();
    /* white border, white ink */
    g.strokeStyle = '#efe6cf';
    g.lineWidth = 22;
    g.strokeRect(0, 0, W, H);
    g.save();
    g.translate(W / 2, H - 32);
    g.fillStyle = '#f7f0dc';
    g.shadowColor = '#2a1c10';
    g.shadowBlur = 5;
    fit(g, 'October 28, 1951.  Bring your own seat.', 0, 0, W * 0.8, 27, F.mk);
    g.restore();
    const v = g.createRadialGradient(W / 2, H / 2, 160, W / 2, H / 2, 430);
    v.addColorStop(0, 'rgba(60,36,14,0)');
    v.addColorStop(1, 'rgba(50,28,8,.5)');
    g.fillStyle = v;
    g.fillRect(0, 0, W, H);
    age(g, W, H, 1.4, 14);
  });
/** what the street looks like through two panes of glass: small on purpose, so that it is never sharp */
export const streetTex = (deep: boolean) =>
  paint('cinstreet' + deep, 384, 96, (g, W, H) => {
    if (deep) {
      fall(g, W, 0, 62, '#061c20', '#0d333a', '#145057');
      fall(g, W, 62, H, '#1c4a4a', '#0e2a2c');
      const r = rng(36);
      for (let i = 0; i < 8; i++) {
        const x = 8 + i * 48,
          h = r.r(22, 38);
        poly(
          g,
          [
            [x, 64],
            [x, 64 - h],
            [x + 18, 54 - h],
            [x + 36, 64 - h],
            [x + 36, 64],
          ],
          '#0a2226',
        );
        /* in every window there is a lamp */
        for (const [a, c] of [
          [9, 0.9],
          [24, i % 3 ? 0.55 : 0.95],
        ]) {
          g.fillStyle = `rgba(255,206,128,${c})`;
          g.fillRect(x + a, 64 - h + 9, 6, 8);
          g.fillStyle = `rgba(255,190,110,${c * 0.22})`;
          g.fillRect(x + a - 5, 64 - h + 4, 16, 18);
        }
      }
      g.fillStyle = '#0a1c20';
      g.fillRect(150, 14, 2.4, 52);
      disc(g, 151, 14, 4, '#fff2cc');
      for (const [q, a] of [
        [26, 0.1],
        [14, 0.2],
        [8, 0.3],
      ])
        disc(g, 151, 14, q, `rgba(255,214,140,${a})`);
      return;
    }
    /* Thursday, a quarter past four, and it has just stopped raining */
    fall(g, W, 0, 60, '#c4ccd0', '#dbd8cc', '#e4d8bc');
    const S: [number, number, string, string, string][] = [
      [0, 76, '#7a3f34', '#8a6a2c', 'HOBBY'],
      [78, 86, '#6a5a50', '#2c4a7a', 'Second Reel'],
      [168, 84, '#8a7a68', '#7a2c28', 'BARBER'],
      [256, 74, '#5a4a48', '#3a5a4a', 'LANES'],
      [334, 50, '#7f6a54', '#6a4a3a', ''],
    ];
    for (const [x, w, c, sg, t] of S) {
      g.fillStyle = c;
      g.fillRect(x, 8 + ((x * 7) % 9), w, 62);
      g.fillStyle = 'rgba(30,28,34,.6)';
      for (let i = 0; i < 3; i++) g.fillRect(x + 8 + (i * (w - 12)) / 3, 15 + ((x * 7) % 9), 10, 13);
      g.fillStyle = sg;
      g.fillRect(x + 3, 37, w - 6, 10);
      g.fillStyle = '#efe4c8';
      if (t) fit(g, t, x + w / 2, 42.5, w - 14, 9, F.ov, 800);
      g.fillStyle = '#e8c078';
      g.fillRect(x + 5, 49, w * 0.55, 18);
      g.fillStyle = '#5a4430';
      g.fillRect(x + w * 0.68, 49, 13, 21);
    }
    fall(g, W, 69, 75, '#9a968c', '#8a867c');
    fall(g, W, 75, H, '#5a5c60', '#7f8488');
    /* puddles keep a copy of the sky */
    for (const [x, y, w] of [
      [60, 88, 40],
      [210, 84, 52],
      [320, 91, 34],
    ])
      disc(g, x, y, w, 'rgba(216,220,220,.6)', 3);
    /* somebody has parked a wagon */
    g.fillStyle = '#6f4a2c';
    g.fillRect(196, 63, 70, 12);
    poly(
      g,
      [
        [204, 63],
        [210, 53],
        [250, 53],
        [262, 63],
      ],
      '#6f4a2c',
    );
    poly(
      g,
      [
        [208, 62],
        [213, 55],
        [228, 55],
        [228, 62],
      ],
      '#aebcc0',
    );
    poly(
      g,
      [
        [231, 62],
        [231, 55],
        [248, 55],
        [256, 62],
      ],
      '#aebcc0',
    );
    disc(g, 210, 76, 5.4, '#1c1c1e');
    disc(g, 252, 76, 5.4, '#1c1c1e');
  });
