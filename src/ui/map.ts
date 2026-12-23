// The place mat from the Blue Heron. Printed in two inks: the streets, the lake, a heron and a question. Everything else on it is June's:
// pencil, crayon and a marker. A house is there once you have been there, a name once you have talked.
import { canvas, clamp, noise2, rng, TAU } from '../core/util';
import { MAT, onMat, PLACES, type Place } from '../play/places';
import { fibres, PENCIL, pencil, type G } from './desk';
const TEALI = '#2f6a68',
  REDI = '#b5482a';
/** the edge of a paper mat: a row of small bows */
export function scallops(g: G, w: number, h: number, r = 8) {
  const nx = Math.round(w / (r * 2)),
    ny = Math.round(h / (r * 2)),
    a = w / nx / 2,
    b = h / ny / 2;
  g.beginPath();
  g.moveTo(a * 2, b);
  for (let i = 1; i < nx - 1; i++) g.arc((i * 2 + 1) * a, b, a, Math.PI, 0);
  for (let i = 1; i < ny - 1; i++) g.arc(w - a, (i * 2 + 1) * b, b, -Math.PI / 2, Math.PI / 2);
  for (let i = nx - 2; i > 0; i--) g.arc((i * 2 + 1) * a, h - b, a, 0, Math.PI);
  for (let i = ny - 2; i > 0; i--) g.arc(a, (i * 2 + 1) * b, b, Math.PI / 2, -Math.PI / 2);
  g.closePath();
}
const line = (g: G, p: number[][], w: number, c: string, close = false) => {
  g.beginPath();
  p.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
  if (close) g.closePath();
  g.lineWidth = w;
  g.strokeStyle = c;
  g.lineJoin = g.lineCap = 'round';
  g.stroke();
};
/** wax on paper: many strokes one way, with paper showing through */
function crayon(g: G, p: number[][], c: string, seed: number, a = 0.8) {
  const R = rng(seed),
    x0 = Math.min(...p.map((q) => q[0])) - 1,
    x1 = Math.max(...p.map((q) => q[0])) + 1,
    y0 = Math.min(...p.map((q) => q[1])) - 1,
    y1 = Math.max(...p.map((q) => q[1])) + 1,
    H = y1 - y0;
  g.save();
  g.beginPath();
  /* she does not always stay inside the lines */
  p.forEach((q, i) => {
    const x = q[0] + (R() - 0.5) * 1.8,
      y = q[1] + (R() - 0.5) * 1.8;
    i ? g.lineTo(x, y) : g.moveTo(x, y);
  });
  g.closePath();
  g.clip();
  g.globalAlpha = a * 0.42;
  g.fillStyle = c;
  g.fillRect(x0, y0, x1 - x0, H);
  g.strokeStyle = c;
  g.lineCap = 'round';
  for (let x = x0 - H * 0.6; x < x1 + 2; x += 1.25 + R() * 0.9) {
    g.globalAlpha = a * (0.4 + R() * 0.6);
    g.lineWidth = 0.8 + R() * 1.1;
    g.beginPath();
    g.moveTo(x + (R() - 0.5), y1 + 1);
    g.lineTo(x + H * 0.6 + (R() - 0.5) * 2, y0 - 1);
    g.stroke();
  }
  g.restore();
}
type Pt = [number, number];
/** a shape: crayon first, then a pencil goes round it */
const shape = (g: G, p: number[][], c: string | null, seed: number, w = 1.05) => {
  if (c) crayon(g, p, c, seed);
  pencil(g, [...p, p[0]], w, 'rgba(48,40,38,.82)', seed + 1);
};
const mark = (g: G, p: number[][], seed: number, w = 0.9) => pencil(g, p, w, 'rgba(48,40,38,.78)', seed, false);
const box = (x: number, y: number, w: number, h: number): Pt[] => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h],
];
/** every kind of building, standing on 0, 0 */
const DRAW: Record<Place['look'], (g: G, p: Place, s: number) => void> = {
  shop(g, p, s) {
    const R = rng(s),
      w = 27,
      h = 21 + R() * 6;
    shape(g, box(-w / 2, -h, w, h), p.c[0], s);
    /* awning with stripes */
    const y = -h * 0.55;
    shape(
      g,
      [
        [-w / 2, y],
        [w / 2, y],
        [w / 2 + 1.5, y + 6],
        [-w / 2 - 1.5, y + 6],
      ],
      p.c[1],
      s + 3,
    );
    mark(g, [[-w * 0.36, y + 6], [-w * 0.36, -1]], s + 5); // prettier-ignore
    shape(g, box(-w * 0.3, y + 7.5, w * 0.38, 5.5), '#a8c8d0', s + 6, 0.8);
    shape(g, box(w * 0.18, y + 7, w * 0.18, -y - 7), '#7a5a3a', s + 7, 0.8);
    mark(g, [[-w * 0.3, -h + 3.5], [w * 0.3, -h + 3.5]], s + 8); // prettier-ignore
  },
  house(g, p, s) {
    const w = 34,
      h = 17;
    shape(g, box(8, -h - 15, 4, 9), '#a86a4a', s + 9, 0.8);
    shape(g, box(-w / 2, -h, w, h), p.c[0], s);
    shape(
      g,
      [
        [-w / 2 - 3, -h],
        [0, -h - 14],
        [w / 2 + 3, -h],
      ],
      p.c[1],
      s + 2,
    );
    shape(g, box(-4, -11, 7, 11), '#7a4a2a', s + 4, 0.8);
    shape(g, box(-13.5, -11.5, 6, 6), '#f0d890', s + 5, 0.8);
    shape(g, box(7, -11.5, 6, 6), '#f0d890', s + 6, 0.8);
  },
  cinema(g, p, s) {
    shape(g, box(-17, -34, 34, 34), p.c[0], s);
    shape(g, box(-4, -48, 8, 22), p.c[1], s + 1);
    shape(g, box(-20, -17, 40, 6), '#f0e8d0', s + 2);
    for (let i = 0; i < 8; i++) {
      g.fillStyle = '#e0a030';
      g.beginPath();
      g.arc(-17.5 + i * 5, -9.6, 1.1, 0, TAU);
      g.fill();
    }
    shape(g, box(-6, -9, 12, 9), '#6a3a2a', s + 4, 0.8);
  },
  hall(g, p, s) {
    shape(g, box(-20, -24, 40, 24), p.c[0], s);
    shape(
      g,
      [
        [-22, -24],
        [0, -36],
        [22, -24],
      ],
      p.c[1],
      s + 1,
    );
    shape(g, box(-3, -45, 6, 10), '#efe8d8', s + 2, 0.8);
    g.beginPath();
    for (const x of [-13, -4.5, 4.5, 13]) mark(g, [[x, -22], [x, -1]], s + 5 + x, 1.6); // prettier-ignore
    mark(g, [[-24, 0], [24, 0]], s + 12); // prettier-ignore
  },
  church(g, p, s) {
    shape(g, box(-13, -20, 30, 20), p.c[0], s);
    shape(
      g,
      [
        [-14, -20],
        [2, -31],
        [18, -20],
      ],
      p.c[1],
      s + 1,
    );
    shape(g, box(-16, -34, 9, 34), p.c[0], s + 2);
    shape(
      g,
      [
        [-17, -34],
        [-11.5, -54],
        [-6, -34],
      ],
      p.c[1],
      s + 3,
    );
    /* there is a hole where the bell should be */
    g.fillStyle = 'rgba(40,34,32,.75)';
    g.beginPath();
    g.ellipse(-11.5, -28, 2.4, 3.4, 0, 0, TAU);
    g.fill();
    shape(g, box(0, -10, 6, 10), '#6a4a30', s + 4, 0.8);
  },
  station(g, p, s) {
    shape(g, box(-16, -16, 26, 16), p.c[0], s);
    shape(g, box(-17.5, -19, 29, 3.6), p.c[1], s + 1);
    mark(g, [[20, 0], [23.5, -62], [27, 0]], s + 2, 1.1); // prettier-ignore
    for (let i = 1; i < 6; i++) mark(g, [[20 + i * 0.55, -i * 10], [27 - i * 0.55, -i * 10 - 6]], s + 3 + i, 0.8); // prettier-ignore
    g.fillStyle = '#d0402a';
    g.beginPath();
    g.arc(23.5, -63.5, 2, 0, TAU);
    g.fill();
    for (const r of [6, 11, 16]) {
      g.beginPath();
      g.arc(23.5, -63.5, r, -0.75, 0.55);
      g.lineWidth = 0.9;
      g.strokeStyle = 'rgba(181,72,42,.7)';
      g.stroke();
    }
    shape(g, box(-3, -10, 5.5, 10), '#6a4a30', s + 9, 0.8);
  },
  garage(g, p, s) {
    shape(g, box(-18, -18, 36, 18), p.c[0], s);
    shape(
      g,
      [
        [-20, -18],
        [0, -31],
        [20, -18],
      ],
      p.c[1],
      s + 1,
    );
    shape(g, box(-13, -13, 16, 13), '#8a8a84', s + 2, 0.8);
    for (const y of [-4, -8]) mark(g, [[-13, y], [3, y]], s + 4 + y); // prettier-ignore
    shape(g, box(-3, -25, 6, 5), '#f0d050', s + 3, 0.8);
  },
  police(g, p, s) {
    shape(g, box(-17, -18, 34, 18), p.c[0], s);
    shape(g, box(-18.5, -21, 37, 3.6), p.c[1], s + 1);
    shape(g, box(-4, -11, 8, 11), p.c[1], s + 2, 0.8);
    /* a star */
    line(
      g,
      Array.from({ length: 11 }, (_, i) => [
        10 + Math.cos((i * TAU) / 10 - 1.57) * (i % 2 ? 1.8 : 4.2),
        -10 + Math.sin((i * TAU) / 10 - 1.57) * (i % 2 ? 1.8 : 4.2),
      ]),
      1,
      '#b8902a',
    );
  },
  school(g, p, s) {
    shape(g, box(-26, -20, 52, 20), p.c[0], s);
    shape(g, box(-27, -23, 54, 3.4), p.c[1], s + 1);
    for (let i = 0; i < 6; i++) if (i !== 2 && i !== 3) shape(g, box(-23 + i * 8.2, -15, 5, 7), '#d8e4d8', s + 2 + i, 0.8);
    shape(g, box(-5, -11, 10, 11), '#5a4030', s + 9, 0.8);
    mark(g, [[0, -23], [0, -40]], s + 11); // prettier-ignore
    shape(g, box(0, -40, 10, 6), '#b5482a', s + 12, 0.8);
  },
  clinic(g, p, s) {
    shape(g, box(-17, -27, 34, 27), p.c[0], s);
    shape(g, box(-18, -30, 36, 3.4), p.c[1], s + 1);
    line(g, [[-3, -20], [3, -20]], 2.2, '#b5482a'); // prettier-ignore
    line(g, [[0, -23], [0, -17]], 2.2, '#b5482a'); // prettier-ignore
    shape(g, box(8, -22, 5, 5), '#f4dc70', s + 3, 0.8);
    shape(g, box(-4, -10, 8, 10), '#6a8a90', s + 2, 0.8);
  },
  screen(g, p, s) {
    mark(g, [[-13, 0], [-13, -12]], s + 1, 1.3); // prettier-ignore
    mark(g, [[13, 0], [13, -12]], s + 2, 1.3); // prettier-ignore
    shape(g, box(-20, -37, 40, 26), p.c[0], s);
    mark(g, [[-9, -25], [-3, -29], [4, -24], [10, -28]], s + 3); // prettier-ignore
  },
  pier(g, p, s) {
    const w = 9;
    shape(g, box(-w / 2, -16, w, 74), p.c[0], s);
    for (let i = 0; i < 9; i++) mark(g, [[-w / 2, -10 + i * 7.6], [w / 2, -10 + i * 7.6]], s + i, 0.7); // prettier-ignore
    mark(g, [[w / 2, 56], [w / 2 + 12, 40], [w / 2 + 17, 62]], s + 12, 0.8); // prettier-ignore
  },
  band(g, p, s) {
    for (const x of [-12, -4, 4, 12]) mark(g, [[x, 0], [x, -14]], s + x + 20, 1.1); // prettier-ignore
    shape(
      g,
      [
        [-16, -14],
        [0, -26],
        [16, -14],
      ],
      p.c[1],
      s,
    );
    shape(g, box(-15, -3, 30, 4), p.c[0], s + 1, 0.8);
  },
  bench(g, _p, s) {
    shape(g, box(-13, -10, 26, 4), '#b88a5a', s, 0.9);
    shape(g, box(-13, -4, 26, 3), '#b88a5a', s + 1, 0.9);
    mark(g, [[-9, 2], [-9, -10]], s + 2, 1.2); // prettier-ignore
    mark(g, [[9, 2], [9, -10]], s + 3, 1.2); // prettier-ignore
  },
  tower(g, p, s) {
    for (const [a, b] of [[-9, -6], [9, 6], [-3, -2], [3, 2]]) mark(g, [[a, 0], [b, -18]], s + a, 1.1); // prettier-ignore
    shape(
      g,
      [
        [-11, -18],
        [11, -18],
        [11, -31],
        [0, -38],
        [-11, -31],
      ],
      p.c[0],
      s,
    );
    mark(g, [[-11, -31], [11, -31]], s + 5); // prettier-ignore
  },
  plow(g, p, s) {
    shape(g, box(-12, -12, 14, 8), p.c[0], s);
    shape(g, box(2, -15, 8, 11), p.c[0], s + 1);
    shape(
      g,
      [
        [11, -11],
        [17, -13],
        [16, 0],
        [11, -1],
      ],
      '#8a9298',
      s + 2,
    );
    for (const x of [-7, 5]) {
      g.beginPath();
      g.arc(x, -2, 3.3, 0, TAU);
      g.fillStyle = '#4a4440';
      g.fill();
    }
  },
  booth(g, p, s) {
    shape(g, box(-5, -19, 10, 19), p.c[0], s);
    shape(g, box(-6, -22, 12, 3), p.c[1], s + 1, 0.8);
    mark(g, [[0, -17], [0, -1]], s + 2); // prettier-ignore
  },
  boats(g, p, s) {
    for (const [x, y, c] of [
      [-10, 0, p.c[0]],
      [6, 6, p.c[1]],
    ] as [number, number, string][])
      // prettier-ignore
      shape(
        g,
        [
          [x - 9, y - 4],
          [x + 9, y - 4],
          [x + 5, y + 2],
          [x - 6, y + 2],
        ],
        c,
        s + x,
      );
  },
  road(g, _p, s) {
    /* it goes into the water and does not come out */
    mark(g, [[-26, -36], [-8, -16], [2, 6]], s, 1.3); // prettier-ignore
    mark(g, [[-12, -40], [6, -20], [18, 2]], s + 1, 1.3); // prettier-ignore
    g.setLineDash([4, 5]);
    mark(g, [[2, 8], [14, 26], [44, 40]], s + 2, 1.1); // prettier-ignore
    mark(g, [[18, 4], [30, 18], [54, 29]], s + 3, 1.1); // prettier-ignore
    g.setLineDash([]);
    shape(g, box(-34, -30, 10, 7), '#efe4c8', s + 4, 0.8);
    mark(g, [[-29, -23], [-29, -12]], s + 5, 1.2); // prettier-ignore
  },
  under(g, p, s) {
    g.save();
    g.globalAlpha = 0.8;
    for (const [x, y, w] of [
      [-52, 4, 20],
      [-26, 8, 18],
      [26, 7, 20],
      [52, 3, 18],
    ]) {
      // prettier-ignore
      shape(g, box(x - w / 2, y - 10, w, 10), p.c[0], s + x);
      shape(
        g,
        [
          [x - w / 2 - 2, y - 10],
          [x, y - 19],
          [x + w / 2 + 2, y - 10],
        ],
        p.c[1],
        s + x + 3,
      );
    }
    shape(g, box(-4, -14, 9, 22), p.c[0], s + 7);
    shape(
      g,
      [
        [-5, -14],
        [0.5, -36],
        [6, -14],
      ],
      p.c[1],
      s + 8,
    );
    g.restore();
    /* one light */
    g.fillStyle = '#f0c040';
    g.beginPath();
    g.arc(0.5, -8, 2.4, 0, TAU);
    g.fill();
    for (const y of [-42, 16]) {
      g.beginPath();
      for (let i = 0; i <= 40; i++) g.lineTo(-66 + i * 3.4, y + Math.sin(i * 0.9) * 2);
      g.lineWidth = 1.1;
      g.strokeStyle = 'rgba(47,106,104,.75)';
      g.stroke();
    }
  },
  dam(g, p, s) {
    shape(
      g,
      [
        [-34, -24],
        [34, -24],
        [28, 8],
        [-28, 8],
      ],
      p.c[0],
      s,
    );
    for (let i = 0; i < 4; i++) shape(g, box(-26 + i * 14, -18, 8, 12), p.c[1], s + i, 0.8);
    mark(g, [[-38, -26], [38, -26]], s + 7, 1.3); // prettier-ignore
  },
};
/** the printed heron: three strokes and an eye */
export function heron(g: G, x: number, y: number, k: number, c = TEALI) {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  g.fillStyle = c;
  g.beginPath();
  g.moveTo(-2, 40);
  g.bezierCurveTo(-26, 34, -30, 14, -12, 6);
  g.bezierCurveTo(-4, 0, -1, -10, -6, -20);
  g.bezierCurveTo(-10, -32, 2, -42, 10, -36);
  g.lineTo(34, -30);
  g.lineTo(11, -28);
  g.bezierCurveTo(5, -26, 6, -20, 8, -12);
  g.bezierCurveTo(12, 6, 20, 22, -2, 40);
  g.fill();
  line(g, [[-6, 36], [-7, 62], [-13, 64]], 2.6, c); // prettier-ignore
  line(g, [[-1, 38], [4, 50], [-1, 60], [-1, 64]], 2.6, c); // prettier-ignore
  line(g, [[4, -37], [-12, -40]], 2.4, c); // prettier-ignore
  g.fillStyle = '#f3ead4';
  g.beginPath();
  g.arc(9, -32.5, 1.7, 0, TAU);
  g.fill();
  g.restore();
}
/** what the printer has done: two colours, one of them a little off */
function printed(g: G) {
  const { w, h } = MAT,
    R = rng(86);
  g.fillStyle = '#f1e8d2';
  g.fillRect(-4, -4, w + 8, h + 8);
  fibres(g, 0, 0, w, h, 12, 0.9);
  /* the lake: a tint, and lines that follow the shore */
  const shore: number[][] = [];
  for (let x = 0; x <= w; x += 20) {
    const [, y] = onMat(0, 50.5);
    shore.push([x, y + (noise2(x * 0.012, 3) - 0.5) * 16 + (x < 110 ? (110 - x) * 0.35 : 0) + (x > 900 ? (x - 900) * 0.3 : 0)]);
  }
  g.beginPath();
  shore.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
  g.lineTo(w, h);
  g.lineTo(0, h);
  g.closePath();
  g.fillStyle = 'rgba(47,106,104,.17)';
  g.fill();
  g.save();
  g.clip();
  for (let k = 0; k < 13; k++) {
    g.beginPath();
    shore.forEach((q, i) => {
      const y = q[1] + 5 + k * (7 + k * 0.55) + Math.sin(i * 0.8 + k) * 1.2;
      i ? g.lineTo(q[0], y) : g.moveTo(q[0], y);
    });
    g.strokeStyle = `rgba(47,106,104,${0.5 - k * 0.032})`;
    g.lineWidth = 1;
    g.stroke();
  }
  g.restore();
  line(g, shore, 1.8, TEALI);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = 'rgba(47,106,104,.86)';
  g.font = '27px Caprasimo, serif';
  (g as any).letterSpacing = '13px';
  g.fillText('Lake Marrow', 700, 545);
  (g as any).letterSpacing = '0px';
  /* two fish that have seen everything */
  for (const [x, y, k] of [
    [560, 590, 1],
    [860, 588, -1],
  ]) {
    g.save();
    g.translate(x, y);
    g.scale(k, 1);
    g.beginPath();
    g.ellipse(0, 0, 13, 5, 0, 0, TAU);
    g.moveTo(-12, 0);
    g.lineTo(-20, -5);
    g.lineTo(-20, 5);
    g.closePath();
    g.fillStyle = 'rgba(47,106,104,.6)';
    g.fill();
    g.fillStyle = '#f1e8d2';
    g.beginPath();
    g.arc(7, -1.4, 1.2, 0, TAU);
    g.fill();
    g.restore();
  }
  /* the hill: strokes that run down it, and pines */
  for (let i = 0; i < 230; i++) {
    const x = -96 + R() * 228,
      z = -92 + R() * 62,
      up = clamp((x + 60) / 40) * clamp((96 - x) / 30);
    if (R() > up || (x > -16 && x < 30 && R() < 0.8)) continue;
    const [a, b] = onMat(x, z);
    if (R() < 0.5) {
      g.beginPath();
      g.moveTo(a, b - 11);
      g.lineTo(a + 4.6, b);
      g.lineTo(a - 4.6, b);
      g.closePath();
      g.fillStyle = `rgba(47,106,104,${0.24 + R() * 0.2})`;
      g.fill();
    } else line(g, [[a, b], [a + (R() - 0.5) * 3, b + 8 + R() * 6]], 0.8, 'rgba(47,106,104,.34)'); // prettier-ignore
  }
  /* streets */
  const at = (x: number, z: number) => onMat(x, z),
    street = (p: Pt[], wd: number) => {
      line(g, p, wd + 2.6, TEALI);
      line(g, p, wd, '#fbf5e6');
    };
  const M0 = at(-66, -12),
    M1 = at(112, -12),
    y1 = at(0, 40)[1];
  street([[at(-66, 0)[0], 128], [M0[0], M0[1]], [M0[0] - 2, y1]], 11); // prettier-ignore
  street([[at(84, 0)[0], 138], [at(84, 0)[0], y1]], 11); // prettier-ignore
  street([[26, y1 + 8], [90, y1 + 2], [500, y1], [900, y1], [974, y1 - 6]], 15); // prettier-ignore
  street([M0, M1], 19);
  /* over the crossings again, so that no line runs across a street */
  for (const [p, wd] of [
    [
      [
        [at(-66, 0)[0], 134],
        [M0[0], M0[1]],
        [M0[0] - 2, y1],
      ],
      11,
    ],
    [
      [
        [at(84, 0)[0], 144],
        [at(84, 0)[0], y1],
      ],
      11,
    ],
    [
      [
        [34, y1 + 7],
        [90, y1 + 2],
        [500, y1],
        [900, y1],
        [966, y1 - 5.6],
      ],
      15,
    ],
  ] as [Pt[], number][])
    // prettier-ignore
    line(g, p, wd - 0.4, '#fbf5e6');
  g.fillStyle = TEALI;
  g.font = '600 9.5px Overpass, sans-serif';
  (g as any).letterSpacing = '3px';
  g.fillText('MAIN STREET', at(-1, 0)[0], M0[1] + 0.8);
  g.fillText('SHORELINE ROAD', at(-60, 0)[0] + 40, y1 + 1);
  g.fillText('SHORELINE ROAD', at(100, 0)[0], y1 + 1);
  for (const [t, x, z] of [
    ['THIRD ST', -66.2, 14],
    ['SCHOOL ST', 84, 14],
  ] as [string, number, number][]) {
    g.save();
    g.translate(...at(x, z));
    g.rotate(-Math.PI / 2);
    g.font = '600 7.5px Overpass, sans-serif';
    (g as any).letterSpacing = '2px';
    g.fillText(t, 0, 0.6);
    g.restore();
  }
  (g as any).letterSpacing = '0px';
  /* the frame makes room for what a diner has to say */
  g.save();
  g.beginPath();
  g.rect(0, 0, w, h);
  g.rect(184, 0, 632, 60);
  g.clip('evenodd');
  g.lineWidth = 2;
  g.strokeStyle = TEALI;
  g.beginPath();
  g.roundRect(15, 15, w - 30, h - 30, 13);
  g.stroke();
  g.lineWidth = 0.9;
  g.strokeStyle = REDI;
  g.beginPath();
  g.roundRect(20.4, 19.6, w - 40, h - 40, 10);
  g.stroke();
  g.restore();
  g.textAlign = 'center';
  g.font = '33px Caprasimo, serif';
  g.fillStyle = 'rgba(181,72,42,.35)';
  g.fillText('How much of Marrow do you know?', w / 2 + 1.4, 34 + 1);
  g.fillStyle = REDI;
  g.fillText('How much of Marrow do you know?', w / 2, 34);
  g.font = '600 12.5px Overpass, sans-serif';
  g.fillStyle = TEALI;
  g.fillText('Been there? Draw the house. Said hello? Write down the name.', w / 2, 61);
  heron(g, 62, 68, 0.62);
  g.textAlign = 'left';
  g.font = '16px Caprasimo, serif';
  g.fillText('Blue Heron', 88, 56);
  g.font = '600 9px Overpass, sans-serif';
  g.fillText('Main Street. Pie all day.', 88.5, 71);
  g.textAlign = 'right';
  g.font = '600 9px Overpass, sans-serif';
  g.fillText('Not to scale. Neither is the pie.', w - 32, 40);
  g.textAlign = 'left';
}
export interface MapO {
  been: (p: Place) => boolean;
  /** what June has written beside a place */
  names: (p: Place) => string[];
  /** lamps without moths: where, and whether it is the one she is pointing at */
  lamps?: { x: number; z: number; on?: boolean }[];
}
const kept = new Map<number, HTMLCanvasElement>();
/** where a building stands on the mat, and the box around it, in units of the mat */
export function foot(p: Place): { x: number; y: number; w: number; h: number } {
  const [x, y] = onMat(p.x, p.back ? 4 : p.z),
    [w, h] = ({ house: [40, 34], cinema: [42, 48], hall: [48, 46], school: [56, 42], pier: [30, 76], under: [136, 60], dam: [78, 40], station: [48, 66], road: [92, 78] } as any)[p.look] || [32, 32]; // prettier-ignore
  return { x, y, w, h };
}
/** paint the whole mat into g, which has been scaled so that the mat is 1000 by 640. `k`: pixels for each of those */
export function drawMap(g: G, k: number, o: MapO) {
  const { w, h } = MAT,
    key = Math.round(k * 20);
  let c = kept.get(key);
  if (!c) {
    kept.clear();
    const [a, q] = canvas(Math.round(w * k), Math.round(h * k));
    q.scale(a.width / w, a.height / h);
    printed(q);
    kept.set(key, (c = a));
  }
  g.save();
  scallops(g, w, h);
  g.clip();
  g.drawImage(c, 0, 0, w, h);
  g.restore();
  const road = onMat(0, 40)[1],
    main = onMat(0, -12)[1],
    taken: number[][] = [
      [160, 10, 840, 72],
      [30, 26, 240, 110],
      [20, road - 9, w - 20, road + 9],
      [200, main - 11, 850, main + 11],
    ];
  const there = PLACES.filter(o.been);
  for (const p of there) {
    const f = foot(p);
    g.save();
    g.translate(f.x, f.y);
    DRAW[p.look](g, p, p.id.length * 37 + Math.round(Math.abs(p.x) * 7));
    g.restore();
    taken.push(
      p.look === 'pier'
        ? [f.x - 8, f.y - 16, f.x + 22, f.y + 60]
        : [f.x - f.w / 2, f.y - f.h * 0.8, f.x + f.w / 2, f.y + (p.look === 'under' ? 16 : p.look === 'dam' ? 11 : 1)],
    );
  }
  for (const l of o.lamps || []) {
    const [x, y] = onMat(l.x, l.z);
    g.save();
    g.translate(x, y);
    if (l.on) {
      g.beginPath();
      g.arc(0, -7, 15, 0, TAU);
      g.lineWidth = 2;
      g.strokeStyle = REDI;
      g.stroke();
    }
    pencil(g, [[0, 0], [0, -15]], 1.3, PENCIL, 3); // prettier-ignore
    pencil(g, [[-4, -15], [0, -19], [4, -15], [3, -11], [-3, -11], [-4, -15]], 1.1, PENCIL, 4); // prettier-ignore
    pencil(g, [[-3, 1], [3, 1]], 1.2, PENCIL, 5); // prettier-ignore
    g.restore();
  }
  /* names: wherever there is room beside the house */
  g.textBaseline = 'middle';
  g.textAlign = 'center';
  const px = 11;
  g.font = `${px}px 'Permanent Marker', cursive`;
  const hits = (b: number[]) => {
    let s = b[0] < 24 || b[2] > w - 24 || b[1] < 76 || b[3] > h - 22 ? 1e6 : 0;
    for (const t of taken) s += Math.max(0, Math.min(b[2], t[2]) - Math.max(b[0], t[0])) * Math.max(0, Math.min(b[3], t[3]) - Math.max(b[1], t[1]));
    return s;
  };
  for (const p of there) {
    const f = foot(p),
      down = p.back || p.look === 'house' || f.y > 430;
    for (const n of o.names(p)) {
      const tw = g.measureText(n).width + 3,
        cand: number[][] = [];
      for (let r = 0; r < 5; r++) {
        const a = f.y + 8 + r * 11.5,
          b = f.y - f.h * 0.92 - 6 - r * 11.5;
        for (const dx of [0, 9, -9, 20, -20, 32, -32])
          cand.push([f.x + dx, down ? a : b, r * 3 + Math.abs(dx) * 0.12], [f.x + dx, down ? b : a, r * 3 + 7 + Math.abs(dx) * 0.12]);
      }
      for (const s of [1, -1]) cand.push([f.x + s * (f.w / 2 + tw / 2 + 2), f.y - f.h * 0.35, 5]);
      let best = cand[0],
        v = 1e9;
      for (const q of cand) {
        const s = hits([q[0] - tw / 2, q[1] - 5.5, q[0] + tw / 2, q[1] + 5.5]) * 0.6 + q[2];
        if (s < v) {
          v = s;
          best = q;
        }
      }
      const [x, y] = best,
        far = Math.abs(y - f.y) > 24 && (down ? y > f.y : y < f.y - f.h);
      if (far) pencil(g, [[x, y + (y > f.y ? -7 : 7)], [f.x + (x - f.x) * 0.2, y > f.y ? f.y + 3 : f.y - f.h * 0.9]], 0.8, PENCIL, 9, false); // prettier-ignore
      g.save();
      g.translate(x, y);
      g.rotate((((n.length * 7) % 5) - 2) * 0.012);
      g.fillStyle = '#26396b';
      g.fillText(n, 0, 0);
      g.restore();
      taken.push([x - tw / 2, y - 5.5, x + tw / 2, y + 5.5]);
    }
  }
}
