// Films that were never made. Each has a painted picture, a title and a line, and somebody in Marrow who has seen it four times.
import { mat } from '../../gfx/materials';
import type { Builder } from '../../gfx/builder';
import { lerp, PI, rng, TAU } from '../../core/util';
import { age, F, fit, paint } from '../../kit/signs';
type G = CanvasRenderingContext2D;
export interface Film {
  id: string;
  title: string;
  line: string;
  /** the year on the back of the poster */
  y: number;
  /** for somebody who stops to look */
  say: string;
}
/** in the order they hang */
export const FILMS: Film[] = [
  { id: 'tenant', title: 'The Tenant of Pier Nine', line: 'He always paid the rent. In fish.', y: 1954, say: 'The landlady wins. I cried anyway.' },
  {
    id: 'supper',
    title: 'Keep His Supper Warm',
    line: 'He was on the moon for nine days. She had a casserole.',
    y: 1955,
    say: 'You never see the moon. It is all in the kitchen.',
  },
  {
    id: 'geese',
    title: 'Forty Geese by Friday',
    line: 'Nobody had ever driven geese that far. The geese had views.',
    y: 1948,
    say: 'Thirty-nine geese are listed in the credits. That is the sad part.',
  },
  {
    id: 'piano',
    title: 'A Piano on the Ice',
    line: 'They had until Thursday.',
    y: 1947,
    say: 'They filmed it on a real lake. That is the only copy of that piano.',
  },
  {
    id: 'moon',
    title: 'The Moon Is Late',
    line: 'On Tuesday it did not come up. On Wednesday they sent Harold.',
    y: 1951,
    say: 'First film ever shown in this house. People still say "send Harold".',
  },
  {
    id: 'sheriff',
    title: 'Nobody Told the Sheriff',
    line: 'The town moved on a Tuesday.',
    y: 1950,
    say: 'It got the biggest laugh in Marrow of any film, and then it got very quiet.',
  },
  {
    id: 'petunia',
    title: 'Dive, Petunia!',
    line: 'Thirty men, one periscope, and somebody aboard is eating the maps.',
    y: 1957,
    say: 'Petunia is the goat. The submarine is called Harriet.',
  },
  {
    id: 'tea',
    title: 'Nine to Tea',
    line: 'She baked for ten. Somebody will not be having seconds.',
    y: 1939,
    say: 'It was the vicar. It is always worth watching the vicar.',
  },
  {
    id: 'step',
    title: 'Step Lively, Mrs. Ostrander',
    line: 'Her knees said no. Her shoes said otherwise.',
    y: 1959,
    say: 'She was seventy-one and did her own stairs.',
  },
  {
    id: 'rain',
    title: 'Rain by Supper',
    line: 'He forecast the weather. She hung out the wash.',
    y: 1963,
    say: 'He is wrong eleven times. Then he is right once, at the end, and it pours.',
  },
  { id: 'fourteen', title: 'The Boy Who Came In', line: 'Introducing T. Maki', y: 1986, say: 'The paint is still wet. Everything is still wet.' },
  {
    id: 'hats',
    title: 'Kindly Remove Your Hats',
    line: 'The lady behind you has paid too.',
    y: 1936,
    say: 'Mrs. Nyholm made him put that up. She was the lady.',
  },
];
const W = 340,
  H = 510;
const poly = (g: G, p: number[][], c: string | CanvasGradient) => {
  g.fillStyle = c;
  g.beginPath();
  p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fill();
};
const disc = (g: G, x: number, y: number, r: number, c: string | CanvasGradient, ry = r, rot = 0) => {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, r, ry, rot, 0, TAU);
  g.fill();
};
const line = (g: G, p: number[][], c: string, w: number, close = false) => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  if (close) g.closePath();
  g.stroke();
};
const fall = (g: G, y0: number, y1: number, ...c: string[]) => {
  const q = g.createLinearGradient(0, y0, 0, y1);
  c.forEach((k, i) => q.addColorStop(i / (c.length - 1), k));
  g.fillStyle = q;
  g.fillRect(0, y0, W, y1 - y0 + 1);
};
const glowAt = (g: G, x: number, y: number, r: number, c: string, k = 1) => {
  const q = g.createRadialGradient(x, y, 0, x, y, r);
  q.addColorStop(0, `rgba(${c},${k})`);
  q.addColorStop(0.4, `rgba(${c},${k * 0.35})`);
  q.addColorStop(1, `rgba(${c},0)`);
  g.fillStyle = q;
  g.fillRect(x - r, y - r, r * 2, r * 2);
};
/** a word on a bow */
function bow(g: G, t: string, x: number, y: number, r: number, px: number, font: string, wt = 400, sp = 1) {
  g.font = `${wt} ${px}px ${font}`;
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  const ws = [...t].map((c) => g.measureText(c).width * sp),
    L = ws.reduce((a, b) => a + b, 0),
    s = Math.sign(r),
    R = Math.abs(r);
  let a = -L / 2 / R;
  [...t].forEach((c, i) => {
    a += ws[i] / 2 / R;
    g.save();
    g.translate(x + Math.sin(a) * R, y + s * (R - Math.cos(a) * R));
    g.rotate(a * s);
    g.fillText(c, 0, 0);
    g.restore();
    a += ws[i] / 2 / R;
  });
}
const small = (g: G, t: string, y: number, c: string, px = 15, w = 0.9, font = F.ov, wt = 600) => {
  g.fillStyle = c;
  fit(g, t, W / 2, y, W * w, px, font, wt);
};
/** the line under a title, in two rows if it has to be */
function under(g: G, t: string, y: number, c: string, px = 16.5) {
  g.font = `600 ${px}px ${F.ov}`;
  g.fillStyle = c;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const w = t.split(' ');
  let a = '',
    rows: string[] = [];
  for (const q of w) {
    if (g.measureText(a + ' ' + q).width > W * 0.88) {
      rows.push(a);
      a = q;
    } else a = a ? a + ' ' + q : q;
  }
  rows.push(a);
  if (rows.length === 2 && g.measureText(rows[1]).width < W * 0.3) {
    /* no word alone */
    const all = t.split(' '),
      n = Math.ceil(all.length * 0.55);
    rows = [all.slice(0, n).join(' '), all.slice(n).join(' ')];
  }
  rows.forEach((r, i) => g.fillText(r, W / 2, y + i * px * 1.22));
}
const goose = (g: G, x: number, y: number, s: number, c: string, d = '#1f1a18', look = 0) => {
  g.save();
  g.translate(x, y);
  g.scale(s, Math.abs(s));
  line(
    g,
    [
      [-4, 16],
      [-5, 27],
      [-10, 28],
    ],
    '#c8641f',
    2.6,
  );
  line(
    g,
    [
      [5, 16],
      [5, 27],
      [0, 28],
    ],
    '#c8641f',
    2.6,
  );
  g.fillStyle = c;
  g.beginPath();
  g.moveTo(-24, 4);
  g.bezierCurveTo(-16, 22, 14, 24, 20, 8);
  g.bezierCurveTo(24, -8, 14, -10, 13, -32);
  g.lineTo(6, -32);
  g.bezierCurveTo(6, -12, 2, -8, -8, -7);
  g.bezierCurveTo(-16, -6, -20, -2, -28, -4);
  g.fill();
  if (look) {
    /* this one looks at you */
    disc(g, 9.5, -36, 8.5, c, 9);
    poly(
      g,
      [
        [5, -34],
        [14, -34],
        [9.5, -24],
      ],
      '#d9782a',
    );
    disc(g, 6.2, -38, 1.7, d);
    disc(g, 12.8, -38, 1.7, d);
    line(
      g,
      [
        [3.4, -42.5],
        [8, -40.6],
      ],
      d,
      1.7,
    );
    line(
      g,
      [
        [15.6, -42.5],
        [11, -40.6],
      ],
      d,
      1.7,
    );
  } else {
    disc(g, 10, -36, 7, c, 6.4);
    poly(
      g,
      [
        [15, -39],
        [26, -34],
        [15, -32],
      ],
      '#d9782a',
    );
    disc(g, 12, -38, 1.5, d);
  }
  g.restore();
};
const ART: Record<string, (g: G) => void> = {
  tenant(g) {
    fall(g, 0, H, '#0e2230', '#1c4450', '#2f6a66', '#12292e');
    disc(g, 262, 76, 32, '#e8dca8');
    disc(g, 252, 70, 32, '#143040');
    /* rain on the water, a pier that goes a long way out */
    const r = rng(9);
    for (let i = 0; i < 90; i++)
      line(
        g,
        [
          [r() * W, 250 + r() * 260],
          [r() * W, 0],
        ]
          .slice(0, 1)
          .concat([[0, 0]])
          .slice(0, 1),
        '#000',
        0.1,
      );
    for (let y = 258; y < H; y += 9)
      line(
        g,
        [
          [r.r(-20, 120), y],
          [r.r(180, 360), y + r.r(-1, 1)],
        ],
        `rgba(150,200,190,${r.r(0.05, 0.2)})`,
        r.r(1, 3),
      );
    poly(
      g,
      [
        [148, 250],
        [176, 250],
        [330, H],
        [60, H],
      ],
      '#2a1f1a',
    );
    for (let i = 0; i < 15; i++) {
      const t = Math.pow(i / 15, 1.8),
        y = lerp(252, H, t);
      line(
        g,
        [
          [lerp(148, 60, t), y],
          [lerp(176, 330, t), y],
        ],
        '#5c4636',
        1 + t * 6,
      );
    }
    for (const s of [0, 1])
      for (let i = 0; i < 6; i++) {
        const t = Math.pow((i + 0.4) / 6, 1.7),
          x = s ? lerp(178, 334, t) : lerp(146, 56, t),
          y = lerp(250, H, t);
        g.fillStyle = '#1a1210';
        g.fillRect(x - 2 - t * 5, y - 12 - t * 46, 4 + t * 10, 24 + t * 90);
      }
    /* the house on the end, with a nine on the door. One window, and what fills it */
    poly(
      g,
      [
        [86, 126],
        [240, 126],
        [240, 256],
        [86, 256],
      ],
      '#241a18',
    );
    poly(
      g,
      [
        [72, 132],
        [160, 70],
        [256, 132],
      ],
      '#120d0e',
    );
    g.fillStyle = '#f2c24e';
    g.fillRect(103, 146, 66, 62);
    disc(g, 136, 178, 31, '#dfe8c8', 28);
    disc(g, 136, 180, 17, '#3f7a4a');
    disc(g, 136, 180, 8, '#0c0c0a', 14);
    disc(g, 130, 172, 4, '#fff');
    line(
      g,
      [
        [136, 146],
        [136, 150],
      ],
      '#241a18',
      4,
    );
    line(
      g,
      [
        [103, 177],
        [106, 177],
      ],
      '#241a18',
      4,
    );
    g.fillStyle = '#5a2f24';
    g.fillRect(186, 164, 36, 92);
    g.fillStyle = '#e8dca8';
    fit(g, '9', 204, 188, 30, 26, F.cap);
    /* a hand with rings on it, and what is put into it on the first of the month */
    g.fillStyle = '#d8a27c';
    g.beginPath();
    g.moveTo(W, 356);
    g.bezierCurveTo(290, 352, 262, 346, 214, 362);
    g.bezierCurveTo(204, 370, 214, 380, 240, 376);
    g.bezierCurveTo(264, 384, 290, 396, W, 404);
    g.fill();
    line(
      g,
      [
        [214, 366],
        [190, 372],
      ],
      '#d8a27c',
      11,
    );
    line(
      g,
      [
        [222, 374],
        [196, 384],
      ],
      '#d8a27c',
      11,
    );
    line(
      g,
      [
        [236, 379],
        [212, 393],
      ],
      '#d8a27c',
      10,
    );
    disc(g, 208, 368, 5, '#e8c14a');
    disc(g, 214, 379, 5, '#c2402c');
    poly(
      g,
      [
        [W, 346],
        [296, 348],
        [296, 402],
        [W, 414],
      ],
      '#7a2f4a',
    );
    g.save();
    g.translate(186, 326);
    g.rotate(0.95);
    disc(g, 0, 0, 34, '#a9bcb4', 13);
    poly(
      g,
      [
        [-30, 0],
        [-50, -14],
        [-50, 14],
      ],
      '#a9bcb4',
    );
    disc(g, 21, -3, 3.4, '#111');
    line(
      g,
      [
        [10, -9],
        [7, 0],
        [10, 9],
      ],
      '#6f8a84',
      2,
    );
    g.restore();
    g.fillStyle = '#efe3b4';
    g.save();
    g.shadowColor = '#0a1418';
    g.shadowOffsetX = 3;
    g.shadowOffsetY = 3;
    fit(g, 'THE TENANT', 162, 436, 300, 44, F.cap);
    fit(g, 'OF PIER NINE', 162, 470, 300, 40, F.cap);
    g.restore();
    small(g, 'He always paid the rent. In fish.', 496, '#f2c24e', 16);
    small(g, 'NOBODY WILL BE SEATED WITHOUT RUBBER BOOTS', 16, '#8fb4ac', 10.5, 0.92, F.ov, 800);
  },
  supper(g) {
    fall(g, 0, 330, '#101c3a', '#22386a', '#3a5a8a');
    const r = rng(4);
    for (let i = 0; i < 70; i++) disc(g, r() * W, r() * 250, r.r(0.6, 1.8), `rgba(255,245,220,${r.r(0.3, 1)})`);
    disc(g, 222, 100, 66, '#f0e6c0');
    for (const [x, y, q] of [
      [200, 84, 13],
      [246, 120, 17],
      [230, 66, 8],
      [190, 122, 9],
    ])
      disc(g, x, y, q, '#d8caa0');
    /* somebody up there, waving */
    disc(g, 262, 66, 6, '#fff');
    line(
      g,
      [
        [262, 72],
        [259, 82],
      ],
      '#fff',
      6,
    );
    line(
      g,
      [
        [262, 74],
        [272, 64],
      ],
      '#fff',
      2.6,
    );
    line(
      g,
      [
        [258, 82],
        [255, 92],
      ],
      '#fff',
      3,
    );
    line(
      g,
      [
        [261, 83],
        [264, 91],
      ],
      '#fff',
      3,
    );
    /* the kitchen, seen from the stove */
    g.fillStyle = '#d9772c';
    g.fillRect(0, 0, 26, 330);
    g.fillRect(314, 0, 26, 330);
    g.fillRect(0, 0, W, 20);
    g.fillStyle = '#f0d9a0';
    for (const x of [26, 306]) g.fillRect(x, 20, 8, 304);
    g.fillRect(26, 20, 288, 8);
    g.fillRect(166, 20, 7, 304);
    g.fillRect(20, 300, 300, 14);
    for (const s of [0, 1])
      for (let i = 0; i < 5; i++) {
        g.fillStyle = i % 2 ? '#c8402c' : '#e8dcc0';
        g.beginPath();
        const x = s ? 306 - i * 13 : 34 + i * 13;
        g.moveTo(x, 28);
        g.lineTo(x + (s ? -13 : 13), 28);
        g.lineTo(x + (s ? 2 : -2), 130 - i * 14);
        g.lineTo(x, 130);
        g.fill();
      }
    fall(g, 314, H, '#e08a34', '#b8561f');
    /* the dish. Its steam knows where it is going */
    g.save();
    g.globalAlpha = 0.55;
    for (const [q, w] of [
      [0, 20],
      [1, 14],
      [2, 9],
    ]) {
      g.strokeStyle = '#fff6dc';
      g.lineWidth = w;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(150 + q * 18, 330);
      g.bezierCurveTo(90 + q * 20, 270, 214, 246, 160 + q * 10, 196);
      g.bezierCurveTo(140, 160, 176, 146, 194 + q * 5, 132);
      g.stroke();
    }
    g.restore();
    disc(g, 170, 352, 92, '#8a3018', 20);
    poly(
      g,
      [
        [84, 344],
        [256, 344],
        [240, 392],
        [100, 392],
      ],
      '#c8402c',
    );
    disc(g, 170, 343, 86, '#e8dcc0', 16);
    disc(g, 170, 343, 78, '#d8a04a', 12);
    for (let i = 0; i < 26; i++) disc(g, 170 + r.r(-66, 66), 343 + r.r(-7, 7), r.r(2, 6), r.pick(['#b8702c', '#f0c86a', '#7a4a20']), 2.6);
    line(
      g,
      [
        [84, 356],
        [66, 354],
        [68, 368],
        [90, 370],
      ],
      '#8a3018',
      7,
    );
    line(
      g,
      [
        [256, 356],
        [274, 354],
        [272, 368],
        [250, 370],
      ],
      '#8a3018',
      7,
    );
    g.fillStyle = '#fff2cc';
    fit(g, 'Keep His', 170, 418, 300, 42, F.mk);
    g.fillStyle = '#23180f';
    fit(g, 'Supper Warm', 170, 453, 310, 44, F.mk);
    under(g, 'He was on the moon for nine days. She had a casserole.', 480, '#fff2cc', 14.5);
  },
  geese(g) {
    fall(g, 0, H, '#f0b93a', '#f6d77a', '#e89a3a');
    disc(g, 170, 210, 118, '#fbeeb8');
    poly(
      g,
      [
        [0, 286],
        [90, 262],
        [190, 280],
        [280, 258],
        [W, 276],
        [W, H],
        [0, H],
      ],
      '#8a7a34',
    );
    poly(
      g,
      [
        [0, 336],
        [120, 304],
        [W, 330],
        [W, H],
        [0, H],
      ],
      '#5f6428',
    );
    /* the whole forty, along the sky and round the hill */
    const r = rng(40);
    for (let i = 0; i < 17; i++) goose(g, 22 + i * 19, 252 + 9 * Math.sin(i * 0.9), 0.34, '#f4efe0');
    for (let i = 0; i < 10; i++) goose(g, 300 - i * 31, 306 + 6 * Math.sin(i), -0.62, i % 4 === 2 ? '#d8d0b8' : '#fffaf0');
    for (let i = 0; i < 4; i++) goose(g, 44 + i * 54, 366 + (i % 2) * 6, 1.05, '#fffaf0');
    goose(g, 268, 372, 2.05, '#fffdf6', '#1f1a18', 1);
    /* the man in charge */
    g.save();
    g.translate(56, 232);
    line(
      g,
      [
        [0, 0],
        [-3, 20],
      ],
      '#2a2018',
      4.4,
    );
    line(
      g,
      [
        [2, 0],
        [7, 20],
      ],
      '#2a2018',
      4.4,
    );
    line(
      g,
      [
        [1, -20],
        [1, 0],
      ],
      '#7a2f24',
      10,
    );
    disc(g, 1, -30, 5.5, '#d8a27c');
    poly(
      g,
      [
        [-9, -33],
        [11, -33],
        [6, -42],
        [-4, -42],
      ],
      '#2a2018',
    );
    line(
      g,
      [
        [4, -17],
        [16, -26],
      ],
      '#7a2f24',
      4,
    );
    line(
      g,
      [
        [13, -46],
        [18, 14],
      ],
      '#4a3420',
      2,
    );
    g.restore();
    g.fillStyle = '#7a2f24';
    fit(g, 'FORTY GEESE', 170, 48, 312, 60, F.cap);
    g.fillStyle = '#2f3a24';
    fit(g, 'BY FRIDAY', 170, 96, 230, 46, F.cap);
    g.fillStyle = '#3a3f1c';
    g.fillRect(0, 432, W, 78);
    under(g, 'Nobody had ever driven geese that far. The geese had views.', 456, '#f6e4a8', 16);
    small(g, 'WITH CORABELLE FINCH · OTIS VANDERMOLEN · AND THE GEESE', 498, '#c8b45a', 9.5, 0.94, F.ov, 800);
    void r;
  },
  piano(g) {
    fall(g, 0, 300, '#d8a6a4', '#f0cdb4', '#f7e6cc');
    fall(g, 236, H, '#cfe2e4', '#a9cad2', '#6f9fb0');
    disc(g, 104, 212, 42, '#f2734a');
    g.save();
    g.beginPath();
    g.rect(0, 236, W, 300);
    g.clip();
    glowAt(g, 104, 250, 150, '242,115,74', 0.5);
    g.restore();
    line(
      g,
      [
        [0, 236],
        [W, 236],
      ],
      '#7f9aa0',
      2,
    );
    for (let i = 0; i < 9; i++)
      poly(
        g,
        [
          [210 + i * 15, 236],
          [217 + i * 15, 206 - (i % 3) * 7],
          [224 + i * 15, 236],
        ],
        '#5f7f86',
      );
    /* cracks, and they start where the wheels are */
    const r = rng(8);
    for (let i = 0; i < 13; i++) {
      let x = 190,
        y = 366,
        a = -0.2 + (i / 13) * TAU;
      const p = [[x, y]];
      for (let k = 0; k < 9; k++) {
        a += r.r(-0.35, 0.35);
        x += Math.cos(a) * r.r(14, 30);
        y += Math.sin(a) * r.r(6, 15);
        p.push([x, y]);
      }
      line(g, p, 'rgba(40,80,96,.75)', i % 3 ? 1.2 : 2.4);
      line(
        g,
        p.map(([q, v]) => [q + 1.5, v + 1.5]),
        'rgba(255,255,255,.6)',
        1,
      );
    }
    /* an upright, going somewhere */
    g.save();
    g.translate(188, 296);
    g.rotate(-0.035);
    g.fillStyle = 'rgba(30,60,76,.35)';
    g.fillRect(-70, 70, 150, 9);
    g.fillStyle = '#1c1416';
    g.fillRect(-62, -54, 124, 122);
    g.fillRect(-70, 4, 140, 17);
    g.fillRect(-66, -62, 132, 10);
    g.fillStyle = '#efe6d0';
    g.fillRect(-64, 1, 128, 6);
    g.fillStyle = '#1c1416';
    for (let i = 0; i < 20; i++) if (i % 7 !== 2 && i % 7 !== 6) g.fillRect(-61 + i * 6.3, 1, 3, 3.6);
    g.fillStyle = '#3a2a2a';
    g.fillRect(-52, -44, 48, 36);
    g.fillRect(6, -44, 48, 36);
    disc(g, -54, 71, 6, '#8a6a3a');
    disc(g, 54, 71, 6, '#8a6a3a');
    line(
      g,
      [
        [-22, -62],
        [-22, -84],
      ],
      '#8a6a3a',
      3,
    );
    disc(g, -22, -88, 4, '#f6d98a', 7);
    glowAt(g, -22, -88, 26, '255,220,130', 0.8);
    g.restore();
    /* one plays, one pushes. They are not speaking */
    line(
      g,
      [
        [136, 330],
        [130, 366],
      ],
      '#24405a',
      9,
    );
    line(
      g,
      [
        [140, 330],
        [148, 366],
      ],
      '#24405a',
      9,
    );
    line(
      g,
      [
        [138, 296],
        [138, 330],
      ],
      '#a83a2a',
      19,
    );
    disc(g, 139, 278, 9, '#d8a27c');
    poly(
      g,
      [
        [126, 276],
        [153, 276],
        [148, 264],
        [130, 264],
      ],
      '#24405a',
    );
    line(
      g,
      [
        [142, 302],
        [158, 304],
      ],
      '#a83a2a',
      6,
    );
    line(
      g,
      [
        [272, 330],
        [286, 366],
      ],
      '#3a2f28',
      9,
    );
    line(
      g,
      [
        [272, 330],
        [298, 356],
      ],
      '#3a2f28',
      9,
    );
    line(
      g,
      [
        [286, 300],
        [272, 330],
      ],
      '#3f6a4a',
      18,
    );
    disc(g, 288, 282, 9, '#c8926c');
    disc(g, 289, 275, 9, '#3f6a4a', 5);
    line(
      g,
      [
        [282, 304],
        [256, 306],
      ],
      '#3f6a4a',
      6,
    );
    g.fillStyle = '#7a2438';
    fit(g, 'A PIANO', 170, 46, 270, 62, F.cap);
    fit(g, 'on the ICE', 170, 100, 270, 50, F.cap);
    g.fillStyle = '#143040';
    fit(g, 'They had until Thursday.', 170, 462, 300, 27, F.ov, 800);
    small(g, 'MUSIC PLAYED ON THE ACTUAL PIANO UP TO REEL FOUR', 494, '#143040', 10, 0.94, F.ov, 800);
  },
  moon(g) {
    fall(g, 0, H, '#130f26', '#241a40', '#4a2f5a', '#7a4a5e');
    /* an empty place in the sky, with a card in it */
    g.setLineDash([7, 8]);
    g.strokeStyle = '#e8dc7a';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(222, 142, 62, 0, TAU);
    g.stroke();
    g.setLineDash([]);
    const r = rng(12);
    for (let i = 0; i < 80; i++) {
      const x = r() * W,
        y = r() * 280;
      if (Math.hypot(x - 222, y - 142) < 70) continue;
      disc(g, x, y, r.r(0.6, 1.7), '#f0e8c8');
    }
    g.save();
    g.translate(222, 142);
    g.rotate(-0.1);
    g.fillStyle = '#efe6cf';
    g.fillRect(-38, -17, 76, 34);
    g.fillStyle = '#2a2038';
    fit(g, 'BACK SOON', 0, 1, 66, 15, F.cp, 700);
    line(
      g,
      [
        [0, -17],
        [0, -62],
      ],
      '#efe6cf',
      1,
    );
    g.restore();
    /* a hill, a town that stands about in its coat, and Harold */
    g.fillStyle = '#0d0a18';
    g.beginPath();
    g.moveTo(0, 410);
    g.quadraticCurveTo(130, 262, W, 336);
    g.lineTo(W, H);
    g.lineTo(0, H);
    g.fill();
    g.save();
    g.translate(150, 312);
    g.strokeStyle = '#c8b45a';
    g.lineWidth = 3;
    g.save();
    g.rotate(-0.5);
    line(
      g,
      [
        [-64, -30],
        [62, -30],
      ],
      '#d8c46a',
      3.4,
    );
    line(
      g,
      [
        [-64, -18],
        [62, -18],
      ],
      '#d8c46a',
      3.4,
    );
    for (let i = 0; i < 10; i++)
      line(
        g,
        [
          [-58 + i * 13, -30],
          [-58 + i * 13, -18],
        ],
        '#d8c46a',
        2.4,
      );
    g.restore();
    line(
      g,
      [
        [2, 0],
        [-7, 25],
      ],
      '#e8dcc0',
      5,
    );
    line(
      g,
      [
        [4, 0],
        [14, 22],
      ],
      '#e8dcc0',
      5,
    );
    line(
      g,
      [
        [2, -24],
        [3, 0],
      ],
      '#c2502c',
      13,
    );
    disc(g, 3, -37, 7.5, '#e8b890');
    disc(g, 3, -43, 9, '#3a2a4a', 4.5);
    line(
      g,
      [
        [8, -18],
        [22, -6],
      ],
      '#c2502c',
      5,
    );
    line(
      g,
      [
        [22, -6],
        [22, 4],
      ],
      '#f0e08a',
      1.6,
    );
    g.fillStyle = '#fff2a8';
    g.fillRect(17, 3, 10, 13);
    glowAt(g, 22, 9, 46, '255,236,140', 0.75);
    g.restore();
    for (let i = 0; i < 9; i++) {
      const x = 20 + i * 24 + r.r(-3, 3),
        y = 402 - i * 5 + r.r(-2, 4);
      disc(g, x, y - 12, 4.4, '#5a4468');
      line(
        g,
        [
          [x, y - 6],
          [x, y + 6],
        ],
        '#5a4468',
        9,
      );
    }
    g.fillStyle = '#f0e07a';
    bow(g, 'THE MOON', 170, 62, 420, 54, F.cap);
    g.fillStyle = '#f7ecd0';
    fit(g, 'IS LATE', 96, 104, 150, 44, F.cap);
    under(g, 'On Tuesday it did not come up. On Wednesday they sent Harold.', 456, '#f0e07a', 16.5);
    small(g, 'IN NATURAL DARKNESS', 497, '#a88ab0', 11, 0.9, F.ov, 800);
  },
  sheriff(g) {
    fall(g, 0, H, '#e8a24a', '#f2c878', '#f7dfa8', '#c8783a');
    disc(g, 60, 128, 30, '#fff2c8');
    /* the town, leaving. It has taken its church */
    poly(
      g,
      [
        [0, 262],
        [W, 246],
        [W, H],
        [0, H],
      ],
      '#b0642c',
    );
    const r = rng(3);
    const HSE = ['#e8dcc0', '#a94a34', '#8fa391', '#d8b45c', '#c9a87c'];
    for (let i = 0; i < 6; i++) {
      const x = 330 - i * 47 - i * i * 0.6,
        y = 236 - i * 3,
        s = 1.12 - i * 0.12;
      g.save();
      g.translate(x, y);
      g.scale(s, s);
      g.fillStyle = 'rgba(255,240,200,.55)';
      for (let k = 0; k < 7; k++) disc(g, 28 + k * 7, 18 + r.r(-4, 3), r.r(4, 10), 'rgba(250,228,176,.55)');
      g.fillStyle = HSE[i % 5];
      g.fillRect(-17, -16, 34, 24);
      if (i === 2) {
        g.fillRect(-6, -44, 12, 30);
        poly(
          g,
          [
            [-8, -43],
            [0, -64],
            [8, -43],
          ],
          '#4a3024',
        );
      }
      poly(
        g,
        [
          [-21, -15],
          [0, -32],
          [21, -15],
        ],
        '#5a2f24',
      );
      g.fillStyle = '#4a3024';
      g.fillRect(-4, -8, 8, 16);
      g.fillRect(-21, 8, 44, 5);
      for (const q of [-13, 12]) {
        disc(g, q, 17, 7, '#3a241c');
        disc(g, q, 17, 3, '#c89a5a');
      }
      g.restore();
    }
    /* one porch, no house. One chair. One sheriff */
    g.fillStyle = 'rgba(70,30,14,.4)';
    g.fillRect(64, 412, 250, 10);
    g.fillStyle = '#7a4a2c';
    g.fillRect(76, 392, 214, 20);
    for (let i = 0; i < 8; i++)
      line(
        g,
        [
          [76 + i * 27, 392],
          [76 + i * 27, 412],
        ],
        '#5a321c',
        2,
      );
    for (const x of [84, 278]) {
      g.fillStyle = '#e8d4a4';
      g.fillRect(x, 258, 9, 134);
    }
    poly(
      g,
      [
        [66, 260],
        [300, 260],
        [284, 232],
        [82, 232],
      ],
      '#5a2f24',
    );
    g.fillStyle = '#e8d4a4';
    g.fillRect(140, 238, 88, 20);
    g.fillStyle = '#5a2f24';
    fit(g, 'JAIL', 184, 249, 70, 17, F.cap);
    g.save();
    g.translate(178, 388);
    g.rotate(-0.26);
    line(
      g,
      [
        [-22, 0],
        [-20, -72],
      ],
      '#3a2018',
      5,
    );
    line(
      g,
      [
        [-20, -34],
        [22, -30],
      ],
      '#3a2018',
      6,
    );
    line(
      g,
      [
        [22, -30],
        [24, 4],
      ],
      '#3a2018',
      5,
    );
    line(
      g,
      [
        [-11, -78],
        [-2, -36],
      ],
      '#3f5a6a',
      27,
    );
    line(
      g,
      [
        [0, -36],
        [42, -46],
      ],
      '#4a3a30',
      15,
    );
    line(
      g,
      [
        [42, -46],
        [66, -20],
      ],
      '#4a3a30',
      13,
    );
    poly(
      g,
      [
        [60, -24],
        [70, -30],
        [84, -12],
        [66, -10],
      ],
      '#2a1812',
    );
    disc(g, -12, -98, 12, '#d8a27c', 13);
    poly(
      g,
      [
        [-38, -98],
        [18, -92],
        [14, -86],
        [-34, -92],
      ],
      '#e8d4a4',
    );
    poly(
      g,
      [
        [-26, -96],
        [6, -93],
        [2, -112],
        [-22, -114],
      ],
      '#e8d4a4',
    );
    line(
      g,
      [
        [-6, -66],
        [14, -50],
      ],
      '#3f5a6a',
      9,
    );
    for (let i = 0; i < 5; i++) {
      g.save();
      g.rotate((i / 5) * TAU);
      g.restore();
    }
    const st: number[][] = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU - PI / 2,
        q = i % 2 ? 3 : 8;
      st.push([-2 + Math.cos(a) * q, -70 + Math.sin(a) * q]);
    }
    poly(g, st, '#f2d060');
    g.restore();
    g.fillStyle = '#5a1f18';
    fit(g, 'z', 206, 254 - 0, 20, 22, F.cap);
    fit(g, 'NOBODY TOLD', 170, 48, 300, 50, F.cap);
    fit(g, 'THE SHERIFF', 170, 94, 300, 50, F.cap);
    g.fillStyle = '#fff2c8';
    fit(g, 'The town moved on a Tuesday.', 170, 452, 306, 24, F.ov, 800);
    small(g, 'WITH TWO HUNDRED WAGONS AND HAM BOTTOMLEY AS THE SHERIFF', 490, '#5a1f18', 10, 0.94, F.ov, 800);
  },
  petunia(g) {
    fall(g, 0, H, '#bfe0d0', '#5fb0a4', '#1f6a72', '#0d3a4c');
    /* round, like looking through the thing */
    disc(g, 170, 236, 150, '#0a2028');
    disc(g, 170, 236, 141, '#2f7f86');
    g.save();
    g.beginPath();
    g.arc(170, 236, 141, 0, TAU);
    g.clip();
    fall(g, 94, 250, '#e8f0d8', '#a8d8c8');
    fall(g, 236, 380, '#2f7f86', '#164a5a');
    for (let i = 0; i < 9; i++)
      line(
        g,
        [
          [30 + i * 8, 250 + i * 14],
          [310 - i * 9, 251 + i * 14],
        ],
        'rgba(220,245,230,.35)',
        2,
      );
    /* the goat. It has a cap, and an opinion, and the coast of somewhere */
    g.fillStyle = '#f6f0e0';
    g.beginPath();
    g.moveTo(110, 390);
    g.bezierCurveTo(104, 300, 118, 280, 126, 222);
    g.bezierCurveTo(132, 178, 208, 178, 214, 222);
    g.bezierCurveTo(222, 280, 236, 300, 230, 390);
    g.fill();
    poly(
      g,
      [
        [126, 214],
        [70, 196],
        [62, 214],
        [124, 234],
      ],
      '#e8dcc4',
    );
    poly(
      g,
      [
        [214, 214],
        [270, 196],
        [278, 214],
        [216, 234],
      ],
      '#e8dcc4',
    );
    poly(
      g,
      [
        [78, 201],
        [68, 212],
        [118, 224],
      ],
      '#d8a090',
    );
    poly(
      g,
      [
        [262, 201],
        [272, 212],
        [222, 224],
      ],
      '#d8a090',
    );
    disc(g, 170, 292, 41, '#fffaf0', 33);
    disc(g, 157, 287, 4.4, '#c87a6a', 6.5);
    disc(g, 183, 287, 4.4, '#c87a6a', 6.5);
    for (const s of [-1, 1]) {
      disc(g, 170 + s * 28, 238, 13, '#e8c04a', 11);
      g.fillStyle = '#161210';
      g.fillRect(170 + s * 28 - 8, 235.5, 16, 5);
      line(
        g,
        [
          [170 + s * 14, 222],
          [170 + s * 44, 218 + s * 3],
        ],
        '#8a7a64',
        4,
      );
    }
    poly(
      g,
      [
        [144, 312],
        [196, 312],
        [262, 330],
        [250, 384],
        [208, 352],
        [176, 376],
        [150, 346],
        [104, 362],
        [118, 326],
      ],
      '#efe0b0',
    );
    line(
      g,
      [
        [126, 340],
        [156, 332],
        [180, 356],
        [214, 336],
        [244, 356],
      ],
      '#c2402c',
      2.4,
    );
    for (const [x, y] of [
      [140, 330],
      [204, 326],
      [236, 340],
    ])
      line(
        g,
        [
          [x - 6, y - 3],
          [x + 6, y + 4],
        ],
        '#5f8a94',
        2,
      );
    line(
      g,
      [
        [142, 311],
        [198, 311],
      ],
      '#5a3a34',
      4,
    );
    line(
      g,
      [
        [170, 326],
        [166, 356],
      ],
      '#fffaf0',
      7,
    );
    poly(
      g,
      [
        [112, 176],
        [228, 176],
        [220, 196],
        [120, 196],
      ],
      '#22323c',
    );
    disc(g, 170, 164, 62, '#fffdf4', 23);
    g.fillStyle = '#f2d060';
    fit(g, 'HARRIET', 170, 187, 86, 14, F.ov, 800);
    for (const s of [-1, 1]) {
      g.strokeStyle = '#c8b48a';
      g.lineWidth = 9;
      g.beginPath();
      g.arc(170 + s * 58, 158, 30, s > 0 ? -2.4 : PI - 0.9 + PI * 0.0 - 0.0, s > 0 ? -0.4 : PI + 2.4 - PI * 0.0 - 0.0);
      g.stroke();
    }
    g.strokeStyle = 'rgba(10,32,40,.55)';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(170, 92);
    g.lineTo(170, 380);
    g.moveTo(28, 236);
    g.lineTo(312, 236);
    for (let i = -6; i <= 6; i++) {
      g.moveTo(170 + i * 20, 230);
      g.lineTo(170 + i * 20, 242);
    }
    g.stroke();
    g.restore();
    g.fillStyle = '#c8301f';
    g.save();
    g.translate(170, 46);
    g.rotate(-0.045);
    fit(g, 'DIVE, PETUNIA!', 0, 0, 322, 62, F.cap);
    g.restore();
    under(g, 'Thirty men, one periscope, and somebody aboard is eating the maps.', 422, '#fff2d0', 17);
    small(g, 'NO GOAT WAS GIVEN ANYTHING IT DID NOT ASK FOR', 494, '#8fc8c0', 10, 0.94, F.ov, 800);
  },
  tea(g) {
    g.fillStyle = '#8fbfa8';
    g.fillRect(0, 0, W, H);
    for (let i = -10; i < 24; i++)
      line(
        g,
        [
          [i * 24, 0],
          [i * 24 + 260, H],
        ],
        '#82b39c',
        9,
      );
    /* a table from above. Ten chairs, and one of them has gone over */
    const cx = 170,
      cy = 262;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU + 0.31,
        x = cx + Math.cos(a) * 146,
        y = cy + Math.sin(a) * 146;
      g.save();
      if (i === 1) {
        g.translate(x + 20, y + 30);
        g.rotate(a + 1.9);
      } else {
        g.translate(x, y);
        g.rotate(a);
      }
      g.fillStyle = 'rgba(20,40,34,.35)';
      g.fillRect(-12, -14, 30, 34);
      g.fillStyle = '#4a2430';
      g.fillRect(-15, -17, 28, 34);
      g.fillRect(11, -19, 7, 38);
      g.restore();
    }
    disc(g, cx + 5, cy + 8, 128, 'rgba(20,40,34,.4)');
    disc(g, cx, cy, 126, '#fbeff0');
    for (let i = 0; i < 40; i++) disc(g, cx + Math.cos((i / 40) * TAU) * 125, cy + Math.sin((i / 40) * TAU) * 125, 9.5, '#fbeff0');
    for (let i = 0; i < 40; i++) disc(g, cx + Math.cos((i / 40) * TAU) * 125, cy + Math.sin((i / 40) * TAU) * 125, 3, '#8fbfa8');
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU + 0.31,
        x = cx + Math.cos(a) * 92,
        y = cy + Math.sin(a) * 92;
      disc(g, x, y, 21, '#f2c0c8');
      disc(g, x, y, 14, '#fff8f4');
      if (i === 1) {
        /* green, and it should not be */
        g.fillStyle = '#6a8f2c';
        g.beginPath();
        g.ellipse(x + 8, y + 20, 26, 12, 0.7, 0, TAU);
        g.ellipse(x + 26, y + 34, 10, 7, 0.3, 0, TAU);
        g.fill();
        g.save();
        g.translate(x + 4, y + 4);
        g.rotate(0.9);
        g.fillStyle = '#e88a9a';
        g.fillRect(-9, -8, 20, 16);
        disc(g, 11, 0, 5, '#fff8f4', 8);
        g.restore();
      } else {
        disc(g, x + Math.cos(a + 1.6) * 3, y + Math.sin(a + 1.6) * 3, 9.5, '#e88a9a');
        disc(g, x + Math.cos(a + 1.6) * 3, y + Math.sin(a + 1.6) * 3, 7, '#8a4a24');
      }
    }
    disc(g, cx, cy, 52, '#e8d8dc');
    disc(g, cx, cy, 46, '#7a3f2c');
    disc(g, cx, cy, 45, '#fff8f4');
    g.fillStyle = '#7a3f2c';
    g.beginPath();
    g.moveTo(cx, cy);
    g.arc(cx, cy, 46, 0.12, 0.72);
    g.fill();
    for (let i = 0; i < 10; i++) disc(g, cx + Math.cos((i / 10) * TAU + 1) * 33, cy + Math.sin((i / 10) * TAU + 1) * 33, 5, '#c8203a');
    /* a glove, a knife */
    g.save();
    g.translate(232, 330);
    g.rotate(0.7);
    poly(
      g,
      [
        [-84, -4],
        [-10, -8],
        [-10, 7],
        [-74, 5],
      ],
      '#d8dedc',
    );
    g.fillStyle = '#1f1218';
    g.fillRect(-12, -9, 34, 18);
    line(
      g,
      [
        [4, -10],
        [4, 11],
      ],
      '#fff8f4',
      11,
    );
    line(
      g,
      [
        [15, -10],
        [15, 12],
      ],
      '#fff8f4',
      11,
    );
    line(
      g,
      [
        [25, -8],
        [25, 11],
      ],
      '#fff8f4',
      10,
    );
    line(
      g,
      [
        [24, 0],
        [150, 8],
      ],
      '#fff8f4',
      30,
    );
    line(
      g,
      [
        [70, 3],
        [160, 9],
      ],
      '#1f1218',
      42,
    );
    g.restore();
    g.fillStyle = '#4a1024';
    g.fillRect(0, 0, W, 86);
    g.fillStyle = '#fbeff0';
    fit(g, 'NINE to TEA', 170, 46, 306, 62, F.cap);
    g.fillStyle = '#4a1024';
    g.fillRect(0, 436, W, 74);
    under(g, 'She baked for ten. Somebody will not be having seconds.', 460, '#f2c0c8', 17);
  },
  step(g) {
    fall(g, 0, H, '#f2784a', '#f7a06a', '#f9c89a');
    /* rays from the shoes */
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * TAU;
      poly(
        g,
        [
          [150, 292],
          [150 + Math.cos(a) * 560, 292 + Math.sin(a) * 560],
          [150 + Math.cos(a + 0.14) * 560, 292 + Math.sin(a + 0.14) * 560],
        ],
        'rgba(255,240,200,.28)',
      );
    }
    /* a street she does not need */
    const r = rng(71);
    for (let i = 0; i < 8; i++) {
      const x = -6 + i * 46,
        h = r.r(28, 50);
      g.fillStyle = ['#7a3a5a', '#4a4a7a', '#3f6a6a'][i % 3];
      g.fillRect(x, 424 - h, 38, h);
      poly(
        g,
        [
          [x - 4, 425 - h],
          [x + 19, 404 - h],
          [x + 42, 425 - h],
        ],
        '#3a2038',
      );
      g.fillStyle = '#ffe08a';
      g.fillRect(x + 7, 434 - h, 8, 9);
      g.fillRect(x + 23, 434 - h, 8, 9);
      disc(g, x + 27, 436 - h, 2.6, '#3a2038');
    }
    /* Mrs. Ostrander, from the hem down and from the hat up; in between there was no time */
    g.fillStyle = '#3f3a7a';
    g.beginPath();
    g.moveTo(96, 190);
    g.bezierCurveTo(60, 214, 34, 246, 30, 262);
    g.bezierCurveTo(90, 238, 110, 262, 150, 246);
    g.bezierCurveTo(200, 262, 240, 232, 300, 244);
    g.bezierCurveTo(280, 214, 230, 196, 204, 190);
    g.fill();
    for (const [x, y] of [
      [84, 226],
      [130, 214],
      [176, 234],
      [226, 218],
      [260, 234],
      [112, 242],
      [200, 206],
    ]) {
      disc(g, x, y, 5, '#f7e0b0');
      disc(g, x, y, 2, '#f2784a');
    }
    line(
      g,
      [
        [104, 250],
        [70, 306],
        [106, 342],
      ],
      '#e8b48a',
      24,
    );
    line(
      g,
      [
        [206, 248],
        [252, 286],
        [302, 268],
      ],
      '#e8b48a',
      24,
    );
    /* stockings that have had enough, and the shoes */
    line(
      g,
      [
        [80, 318],
        [106, 342],
      ],
      '#c8906a',
      27,
    );
    line(
      g,
      [
        [270, 282],
        [302, 268],
      ],
      '#c8906a',
      27,
    );
    poly(
      g,
      [
        [92, 340],
        [118, 326],
        [150, 356],
        [146, 370],
        [116, 366],
      ],
      '#2a1a24',
    );
    g.fillRect(96, 352, 13, 14);
    poly(
      g,
      [
        [294, 254],
        [316, 270],
        [336, 238],
        [326, 228],
        [306, 240],
      ],
      '#2a1a24',
    );
    line(
      g,
      [
        [104, 338],
        [124, 346],
      ],
      '#f7e0b0',
      3,
    );
    line(
      g,
      [
        [303, 256],
        [318, 246],
      ],
      '#f7e0b0',
      3,
    );
    poly(
      g,
      [
        [98, 192],
        [110, 132],
        [192, 132],
        [204, 192],
      ],
      '#3f3a7a',
    );
    line(
      g,
      [
        [112, 144],
        [54, 116],
        [44, 78],
      ],
      '#3f3a7a',
      18,
    );
    line(
      g,
      [
        [190, 144],
        [252, 128],
        [284, 160],
      ],
      '#3f3a7a',
      18,
    );
    disc(g, 43, 70, 9, '#e8b48a');
    /* a handbag, which stays on the arm whatever happens */
    line(
      g,
      [
        [272, 152],
        [282, 184],
        [300, 168],
      ],
      '#2a1a24',
      3,
    );
    g.save();
    g.translate(292, 192);
    g.rotate(-0.4);
    g.fillStyle = '#2a1a24';
    g.fillRect(-19, -8, 38, 26);
    g.fillStyle = '#f2d060';
    g.fillRect(-4, -11, 8, 6);
    g.restore();
    disc(g, 151, 104, 24, '#f0c09a', 27);
    disc(g, 151, 84, 29, '#e8e4dc', 17);
    disc(g, 126, 96, 9, '#e8e4dc', 13);
    disc(g, 176, 96, 9, '#e8e4dc', 13);
    line(
      g,
      [
        [141, 104],
        [146, 101],
      ],
      '#3a2038',
      2.6,
    );
    line(
      g,
      [
        [157, 101],
        [162, 104],
      ],
      '#3a2038',
      2.6,
    );
    g.fillStyle = '#a02838';
    g.beginPath();
    g.arc(151, 111, 10, 0.1, PI - 0.1);
    g.fill();
    for (const s of [-1, 1]) disc(g, 151 + s * 15, 111, 5, 'rgba(230,90,80,.5)');
    disc(g, 158, 68, 24, '#c8301f', 7, -0.2);
    line(
      g,
      [
        [172, 62],
        [186, 42],
      ],
      '#3f6a6a',
      4,
    );
    for (let i = 0; i < 46; i++) {
      g.save();
      g.translate(r() * W, r() * 400);
      g.rotate(r() * 6);
      g.fillStyle = r.pick(['#fff2d0', '#3f6a6a', '#c8301f', '#f2d060']);
      g.fillRect(-3, -1.5, 6, 3);
      g.restore();
    }
    g.fillStyle = '#3a2038';
    g.fillRect(0, 418, W, 92);
    g.fillStyle = '#fff2d0';
    fit(g, 'STEP LIVELY,', 170, 440, 250, 30, F.cap);
    g.fillStyle = '#f2d060';
    fit(g, 'Mrs. Ostrander', 170, 468, 300, 34, F.cap);
    small(g, 'Her knees said no. Her shoes said otherwise.', 494, '#f7c89a', 15);
  },
  rain(g) {
    fall(g, 0, H, '#4a7f9f', '#8fbccb', '#e8e0b8', '#a8b46a');
    const cloud = (x: number, y: number, s: number, c: string) => {
      for (const [a, b, q] of [
        [-34, 4, 20],
        [-12, -9, 27],
        [16, -5, 24],
        [38, 6, 17],
        [0, 8, 24],
      ])
        disc(g, x + a * s, y + b * s, q * s, c);
    };
    cloud(262, 108, 1.5, '#55707e');
    cloud(240, 96, 1.25, '#6f8a96');
    cloud(60, 60, 0.9, '#f4f0e0');
    poly(
      g,
      [
        [0, 392],
        [170, 362],
        [W, 386],
        [W, H],
        [0, H],
      ],
      '#6f8a3c',
    );
    /* line, pegs, wash; and behind the biggest sheet two people who think nobody sees them */
    line(
      g,
      [
        [14, 196],
        [14, 400],
      ],
      '#6a4a30',
      8,
    );
    line(
      g,
      [
        [326, 186],
        [326, 396],
      ],
      '#6a4a30',
      8,
    );
    line(
      g,
      [
        [14, 200],
        [120, 214],
        [220, 212],
        [326, 190],
      ],
      '#3a2f28',
      2,
    );
    g.fillStyle = '#fffaf0';
    g.beginPath();
    g.moveTo(74, 208);
    g.bezierCurveTo(120, 214, 180, 216, 244, 208);
    g.bezierCurveTo(262, 260, 236, 300, 254, 352);
    g.bezierCurveTo(200, 338, 150, 366, 84, 350);
    g.bezierCurveTo(66, 300, 92, 260, 74, 208);
    g.fill();
    g.save();
    g.globalAlpha = 0.34;
    disc(g, 140, 262, 15, '#3a4a5a', 17);
    disc(g, 182, 266, 14, '#7a3a4a', 16);
    poly(
      g,
      [
        [120, 352],
        [124, 286],
        [156, 286],
        [162, 352],
      ],
      '#3a4a5a',
    );
    poly(
      g,
      [
        [164, 350],
        [170, 290],
        [198, 290],
        [212, 348],
      ],
      '#7a3a4a',
    );
    disc(g, 140, 248, 20, '#3a4a5a', 5);
    line(
      g,
      [
        [152, 268],
        [172, 270],
      ],
      '#5a4452',
      10,
    );
    g.restore();
    for (let i = 0; i < 5; i++)
      line(
        g,
        [
          [96 + i * 36, 216],
          [98 + i * 36 + (i % 2) * 6, 340],
        ],
        'rgba(120,150,170,.25)',
        5,
      );
    for (const [x, c, h] of [
      [36, '#c8402c', 52],
      [286, '#e8b43c', 60],
    ] as const) {
      poly(
        g,
        [
          [x - 16, 204],
          [x + 16, 206],
          [x + 20, 204 + h],
          [x - 12, 200 + h],
        ],
        c,
      );
      poly(
        g,
        [
          [x - 16, 204],
          [x - 28, 222],
          [x - 18, 230],
          [x - 12, 220],
        ],
        c,
      );
      poly(
        g,
        [
          [x + 16, 206],
          [x + 30, 222],
          [x + 20, 230],
          [x + 14, 220],
        ],
        c,
      );
    }
    for (const x of [78, 160, 240, 24, 50, 274, 300]) {
      g.fillStyle = '#d8b48a';
      g.fillRect(x - 2, 198 + (x > 60 && x < 260 ? 9 : 2), 4, 14);
    }
    /* feet do not lie */
    line(
      g,
      [
        [132, 352],
        [132, 378],
      ],
      '#2a3440',
      9,
    );
    line(
      g,
      [
        [150, 352],
        [152, 380],
      ],
      '#2a3440',
      9,
    );
    line(
      g,
      [
        [182, 350],
        [180, 380],
      ],
      '#e8b48a',
      6,
    );
    line(
      g,
      [
        [196, 350],
        [186, 378],
      ],
      '#e8b48a',
      6,
    );
    poly(
      g,
      [
        [174, 378],
        [194, 376],
        [190, 386],
        [170, 386],
      ],
      '#c8402c',
    );
    /* a basket, an umbrella nobody has opened yet */
    poly(
      g,
      [
        [250, 372],
        [308, 372],
        [300, 402],
        [258, 402],
      ],
      '#b8803c',
    );
    disc(g, 279, 372, 29, '#fffaf0', 8);
    line(
      g,
      [
        [66, 398],
        [94, 344],
      ],
      '#22222a',
      7,
    );
    line(
      g,
      [
        [94, 344],
        [100, 334],
        [108, 338],
      ],
      '#6a4a30',
      4,
    );
    /* the first drops, under the dark one */
    for (let i = 0; i < 9; i++)
      line(
        g,
        [
          [216 + i * 14, 148 + (i % 3) * 13],
          [213 + i * 14, 160 + (i % 3) * 13],
        ],
        '#dff0f4',
        2.6,
      );
    g.fillStyle = '#fff8dc';
    g.save();
    g.shadowColor = '#2a4a5e';
    g.shadowOffsetX = g.shadowOffsetY = 3;
    fit(g, 'Rain by', 116, 128, 200, 52, F.mk);
    fit(g, 'Supper', 126, 172, 200, 56, F.mk);
    g.restore();
    g.fillStyle = '#2f4a24';
    g.fillRect(0, 430, W, 80);
    under(g, 'He forecast the weather. She hung out the wash.', 456, '#fff2c0', 18);
  },
  fourteen(g) {
    /* the one that hangs below, in the frame that says NEXT */
    fall(g, 0, H, '#0a1a22', '#123038', '#1d4a4c', '#0a1a1e');
    glowAt(g, 170, 176, 210, '255,206,134', 0.95);
    /* a porch, small and a long way off, and nothing flying round the lamp */
    g.fillStyle = '#1a2a2a';
    g.fillRect(140, 158, 60, 44);
    poly(
      g,
      [
        [132, 160],
        [170, 132],
        [208, 160],
      ],
      '#0e1a1c',
    );
    g.fillStyle = '#3a6866';
    g.fillRect(162, 172, 16, 30);
    disc(g, 184, 174, 5, '#fff6d8');
    glowAt(g, 184, 174, 60, '255,240,212', 1);
    poly(
      g,
      [
        [162, 202],
        [180, 202],
        [292, H],
        [48, H],
      ],
      '#20383a',
    );
    for (let i = 0; i < 40; i++) disc(g, (i * 97) % W, (i * 57) % 420, 1.1, 'rgba(180,220,200,.35)');
    /* seen from behind, and the number on the back is easy to read */
    g.save();
    g.translate(170, 316);
    g.fillStyle = 'rgba(0,10,12,.6)';
    poly(
      g,
      [
        [-26, 92],
        [26, 92],
        [70, 180],
        [-50, 180],
      ],
      'rgba(0,8,10,.55)',
    );
    line(
      g,
      [
        [-14, 44],
        [-18, 92],
      ],
      '#2a3a52',
      20,
    );
    line(
      g,
      [
        [14, 44],
        [16, 92],
      ],
      '#2a3a52',
      20,
    );
    disc(g, -20, 96, 13, '#c23b26', 7);
    disc(g, 18, 96, 13, '#c23b26', 7);
    poly(
      g,
      [
        [-44, -26],
        [44, -26],
        [50, 52],
        [-50, 52],
      ],
      '#e4ddca',
    );
    line(
      g,
      [
        [-42, -16],
        [-60, 34],
      ],
      '#e4ddca',
      21,
    );
    line(
      g,
      [
        [42, -16],
        [60, 34],
      ],
      '#e4ddca',
      21,
    );
    g.fillStyle = '#23583e';
    g.fillRect(-49, 30, 98, 11);
    line(
      g,
      [
        [-55, 18],
        [-59, 30],
      ],
      '#23583e',
      21,
    );
    line(
      g,
      [
        [55, 18],
        [59, 30],
      ],
      '#23583e',
      21,
    );
    disc(g, 0, -50, 25, '#d8a27c', 27);
    disc(g, 0, -56, 28, '#5a3a22', 28);
    g.fillStyle = '#23583e';
    fit(g, '14', 0, 4, 66, 54, F.ov, 800);
    g.restore();
    g.fillStyle = '#f2e2b0';
    fit(g, 'THE BOY', 170, 40, 290, 52, F.cap);
    fit(g, 'WHO CAME IN', 170, 84, 300, 42, F.cap);
    g.fillStyle = '#f2e2b0';
    fit(g, 'Introducing T. MAKI', 170, 464, 300, 27, F.ov, 800);
    small(g, 'as Himself', 491, '#b8d0c0', 17);
  },
  hats(g) {
    g.fillStyle = '#efe4c8';
    g.fillRect(0, 0, W, H);
    g.strokeStyle = '#7a2f28';
    g.lineWidth = 5;
    g.strokeRect(14, 14, W - 28, H - 28);
    g.lineWidth = 1.6;
    g.strokeRect(22, 22, W - 44, H - 44);
    g.fillStyle = '#7a2f28';
    fit(g, 'KINDLY', 170, 66, 240, 46, F.cap);
    fit(g, 'REMOVE YOUR', 170, 106, 270, 36, F.cap);
    fit(g, 'HATS', 170, 160, 250, 74, F.cap);
    /* somebody's best one, with a loon on it, and all that can be seen past it */
    g.fillStyle = '#1c2a34';
    g.fillRect(48, 206, 244, 170);
    g.fillStyle = '#f7ecc8';
    g.fillRect(74, 222, 192, 120);
    disc(g, 170, 400, 60, '#2a1f1c', 74);
    disc(g, 170, 322, 112, '#7a2f4a', 24);
    disc(g, 170, 302, 60, '#8f3a58', 36);
    g.fillStyle = '#22282c';
    g.beginPath();
    g.moveTo(130, 296);
    g.bezierCurveTo(150, 316, 206, 312, 216, 284);
    g.bezierCurveTo(204, 284, 196, 276, 200, 250);
    g.bezierCurveTo(200, 232, 178, 232, 178, 248);
    g.lineTo(158, 252);
    g.lineTo(180, 258);
    g.bezierCurveTo(184, 276, 160, 284, 130, 296);
    g.fill();
    disc(g, 188, 244, 2.6, '#c8301f');
    for (const [x, y, c] of [
      [108, 306, '#e8b43c'],
      [232, 308, '#e8b43c'],
      [120, 292, '#c8402c'],
      [222, 294, '#5f8a5a'],
    ] as const)
      for (let i = 0; i < 5; i++) disc(g, x + Math.cos(i * 1.26) * 7, y + Math.sin(i * 1.26) * 7, 5, c);
    g.fillStyle = '#efe4c8';
    g.fillRect(28, 376, W - 56, 100);
    under(g, 'The lady behind you has paid too.', 418, '#3a2a24', 21);
    small(g, 'THE MANAGEMENT', 476, '#7a2f28', 12, 0.5, F.ov, 800);
  },
};
export const posterAtlas = () =>
  paint('cinposters', 2048, 1024, (g) => {
    FILMS.forEach((f, i) => {
      const x = (i % 6) * 341,
        y = Math.floor(i / 6) * 512;
      g.save();
      g.translate(x, y);
      g.beginPath();
      g.rect(0, 0, W, H);
      g.clip();
      ART[f.id](g);
      /* folded in eight to go through the post */
      g.globalAlpha = 1;
      for (const [a, b, c, d] of [
        [W / 2, 0, W / 2, H],
        [0, H / 4, W, H / 4],
        [0, H / 2, W, H / 2],
        [0, (H * 3) / 4, W, (H * 3) / 4],
      ]) {
        line(
          g,
          [
            [a, b],
            [c, d],
          ],
          'rgba(255,250,235,.16)',
          1.6,
        );
        line(
          g,
          [
            [a + 1.5, b + 1.5],
            [c + 1.5, d + 1.5],
          ],
          'rgba(20,10,0,.14)',
          1.4,
        );
      }
      age(g, W, H, 0.7, i + 3);
      g.restore();
    });
  });
/** one of them, upright, facing +z */
export function film(b: Builder, id: string, x: number, y: number, z: number, h = 1, lit = false) {
  const i = FILMS.findIndex((f) => f.id === id),
    u = ((i % 6) * 341) / 2048,
    v = 1 - (Math.floor(i / 6) * 512) / 1024;
  const t = posterAtlas();
  b.use(
    lit
      ? mat(null, { map: t, rough: 0.8, emissive: '#ffe6c0', ei: 0.42, emissiveMap: t, key: 'cinposterslit' })
      : mat(null, { map: t, rough: 0.8, key: 'cinposters' }),
  );
  b.pic(x, y, z, (h * W) / H, h, u + 0.0008, v - H / 1024 + 0.001, u + W / 2048 - 0.0008, v - 0.001);
}
// ---------------------------------------------------------------- one a year
export interface Programme {
  y: number;
  t: string;
  /** how many of the 96 seats somebody sat in */
  n: number;
}
const T: string[] = [
  'The Moon Is Late',
  'Nobody Told the Sheriff',
  'A Piano on the Ice',
  'Keep His Supper Warm',
  'Nine to Tea',
  'Dive, Petunia!',
  "The Ambassador's Canoe",
  'Step Lively, Mrs. Ostrander',
  'Three Weeks of Fog',
  'Forty Geese by Friday',
  'My Brother the Weathervane',
  'Rain by Supper',
  "The Understudy's Horse",
  'Goodnight, Captain Moss',
  'The Loudest Quilt in the County',
  'A Widow and Her Submarine',
  "Don't Wake the Baker",
  'The Moon Is on Time',
  'The Fog Inspector',
  'Miss Pell Declines',
  'The Last Ferry but One',
  "Cousin Edna's Avalanche",
  'Handsome Is Harold',
  'The Man Who Folded Maps',
  'Two Hundred Candles',
  'A Ladder to Nowhere Much',
  'The Soup Commission',
  'A Moose Is Not a Husband',
  "The Night Janitor's Waltz",
  'Dive Again, Petunia!',
  'Grandmother Takes the Motorcycle',
  'Mildred and the Comet',
  'Home by Eight',
  'Bring a Blanket',
  'The Tenant of Pier Nine',
];
/** Lantern Night at the Vista, every year since it was built. It has always been sold out, and there has always been one empty seat */
export const PROGRAMMES: Programme[] = T.map((t, i) => ({ y: 1952 + i, t, n: 95 }));
export const programmeAtlas = () =>
  paint('cinprogs', 1024, 1024, (g) => {
    const r = rng(35);
    for (let i = 0; i < 36; i++) {
      const w = 170,
        h = 170,
        x = (i % 6) * w,
        y = Math.floor(i / 6) * h,
        p = PROGRAMMES[i];
      g.save();
      g.translate(x, y);
      g.beginPath();
      g.rect(0, 0, w, h);
      g.clip();
      const paper = p ? r.pick(['#efe4c8', '#e8d8b0', '#e4dcc8', '#dfe0c8', '#efdcc0']) : '#a89a80',
        ink = p ? ['#7a2f28', '#24424a', '#3a4a24', '#4a2a4a', '#5a3a1c'][i % 5] : '#7a6a54';
      g.fillStyle = paper;
      g.fillRect(0, 0, w, h);
      g.strokeStyle = ink;
      g.lineWidth = i % 3 === 1 ? 5 : 2.4;
      g.strokeRect(7, 7, w - 14, h - 14);
      if (p) {
        g.fillStyle = ink;
        fit(g, 'LANTERN NIGHT', w / 2, 22, 130, 13, F.ov, 800);
        fit(g, String(p.y), w / 2, 46, 120, 30, F.cap);
        /* the title, broken where it wants to be */
        const q = p.t.split(' ');
        const rows: string[] = [];
        g.font = `800 17px ${F.ov}`;
        let a = '';
        for (const k of q) {
          if (a && g.measureText(a + ' ' + k).width > 140) {
            rows.push(a);
            a = k;
          } else a = a ? a + ' ' + k : k;
        }
        rows.push(a);
        rows.forEach((s, k) => fit(g, s, w / 2, 84 + (k - (rows.length - 1) / 2) * 18, 146, 17, i % 2 ? F.cap : F.ov, i % 2 ? 400 : 800));
        g.fillStyle = ink;
        g.fillRect(24, 116, w - 48, 1.6);
        /* and in pencil, every year in the same hand or the next one's */
        g.fillStyle = 'rgba(50,46,44,.9)';
        g.save();
        g.translate(w / 2, 136);
        g.rotate(r.r(-0.03, 0.03));
        fit(g, i < 34 ? 'sold 96  in 95' : 'sold 96', 0, 0, 130, 16, F.mk);
        g.restore();
      }
      g.fillStyle = 'rgba(80,50,20,.10)';
      g.fillRect(0, 0, w, h);
      g.restore();
    }
  });
