// The forty: one paper lantern for every house they flooded, each in the shape of that house. Lorraine Whitlock drew them
// from the old plat map, in ink, and lettered the names. `FORTY` is the list; `Forty` puts them into a level as one mesh in which
// every lantern can be switched on by itself; `Blank` is the one nobody could describe to her.
import * as THREE from 'three';
import { Builder } from '../../gfx/builder';
import { mat } from '../../gfx/materials';
import { canvasTex } from '../../gfx/textures';
import { canvas, clamp, damp, lerp, PI, rng, TAU, V } from '../../core/util';
import type { LightDef, World } from '../../core/world';
import { ground, letters, pen, penBox, sheet, type G } from './sheet';
export interface House {
  /** the family */
  n: string;
  /** floors */
  f: 1 | 2;
  /** its gable looks at the street */
  g?: boolean;
  /** windows across, and which gap has the door in it */
  c: number;
  d: number;
  /** the one thing everybody remembered about it */
  x?: string;
}
const h = (n: string, f: 1 | 2, c: number, d: number, g?: boolean, x?: string): House => ({ n, f, g, c, d, x });
/** in the order of the plat map. The ninth is the one she had no picture of */
export const FORTY: House[] = [
  h('Aho', 2, 3, 1, true, 'chairs'),
  h('Aalto', 1, 3, 1, false, 'books'),
  h('Anttila', 1, 3, 1, false, 'sauna'),
  h('Arsenault', 2, 2, 0, true),
  h('Beaudry', 1, 2, 0, true, 'snowshoes'),
  h('Bertoldi', 2, 3, 2, false, 'vine'),
  h('Brandt', 2, 4, 1, false, 'lit'),
  h('Cadotte', 1, 3, 0, true, 'canoe'),
  h('Calloway', 1, 2, 1, true, 'blank'),
  h('Chenoweth', 2, 2, 1, true),
  h('Dunn', 1, 3, 2, false, 'swing'),
  h('Enstrom', 2, 3, 1, true, 'flag'),
  h('Fontaine', 1, 2, 0, false, 'cat'),
  h('Grgurich', 2, 3, 0, false, 'wash'),
  h('Hale', 2, 4, 2, false, 'columns'),
  h('Halvorsen', 2, 3, 1, true, 'shop'),
  h('Harju', 1, 3, 1, true, 'aerial'),
  h('Heikkinen', 2, 2, 1, true),
  h('Hosking', 1, 3, 0, false, 'anchor'),
  h('Jokela', 2, 3, 2, true, 'ladder'),
  h('Kallio', 1, 2, 1, true),
  h('Kivela', 2, 3, 1, false, 'pumpkin'),
  h('Koski', 1, 3, 1, true, 'lamp'),
  h('Laine', 1, 3, 2, false, 'roses'),
  h('Lindqvist', 2, 3, 1, true, 'dog'),
  h('Loonsfoot', 1, 3, 1, false, 'boat'),
  h('Lund', 2, 2, 0, true, 'fish'),
  h('Maki', 2, 3, 2, true, 'wheel'),
  h('Mattson', 1, 2, 0, true),
  h('Nankervis', 2, 4, 1, false),
  h('Niemi', 1, 3, 1, true, 'bicycle'),
  h('Oja', 1, 2, 1, false),
  h('Peltier', 2, 2, 1, true, 'clock'),
  h('Pelto', 2, 3, 0, false, 'aerial'),
  h('Penhale', 1, 3, 2, true, 'roses'),
  h('Rautio', 1, 2, 0, false, 'sauna'),
  h('Rossetti', 2, 3, 1, true, 'vine'),
  h('Tervo', 1, 3, 1, false, 'ladder'),
  h('Toivonen', 2, 3, 2, true, 'pole'),
  h('Virtanen', 2, 3, 1, false, 'gutter'),
];
/** the forty-first, over the kitchen table: nobody flooded that one. It is the house in Detroit */
const OURS: House = h('Whitlock', 2, 3, 0, true, 'ours');
/** She drew every window lit. In these, and in lot nine, one stays dark when the lamp goes on. Nobody mentions it, and nobody here should */
const KEEPS = ['Aalto', 'Koski'];
/** paper that no light comes through: it looks like the rest until the lamp behind it is on. Read by the shader in `sway` */
const shut = (g: G, x: number, y: number, w: number, h: number) => {
  g.save();
  g.globalCompositeOperation = 'destination-out';
  g.fillStyle = 'rgba(0,0,0,.6)';
  g.fillRect(x, y, w, h);
  g.restore();
};
const INK = '#40291b',
  TINT = ['#ecd7a6', '#e7cd9a', '#f0dfb8', '#e4caa4'];
/** where the wall ends and the roof begins, as a share of the height */
const EAVES = 0.58;
/** one house, seen from the street, drawn with a pen on thin paper. Windows are left almost white, so that they are brightest when it is lit */
export function facade(g: G, W: number, H: House, no: number) {
  const r = rng(no * 131 + 7),
    q = W / 256,
    L = (p: number[][], w = 2.3) =>
      pen(
        g,
        p.map(([x, y]) => [x * q, y * q]),
        w * q,
        INK,
        no + p[0][0],
        0.8 * q,
      ),
    B = (x: number, y: number, w: number, h: number, lw = 2.3) => penBox(g, x * q, y * q, w * q, h * q, lw * q, INK, no + x),
    fill = (c: string, x: number, y: number, w: number, h: number) => {
      g.fillStyle = c;
      g.fillRect(x * q, y * q, w * q, h * q);
    },
    yE = 256 * (1 - EAVES),
    yF = 214;
  ground(g, W, W, TINT[no % 4], no, 0.6);
  g.strokeStyle = 'rgba(84,50,26,.17)';
  g.lineWidth = 1.4 * q;
  const line = (x0: number, y0: number, x1: number, y1: number) => {
    g.beginPath();
    g.moveTo(x0 * q, y0 * q);
    g.lineTo(x1 * q, y1 * q);
    g.stroke();
  };
  if (H.x === 'ours') {
    /* brick, laid line by line, because he asked whether she would */
    fill('rgba(196,92,48,.30)', 0, 0, 256, 214);
    for (let y = 4, i = 0; y < yF; y += 8, i++) {
      line(0, y, 256, y);
      for (let x = i % 2 ? 0 : 9; x < 256; x += 18) line(x, y, x, y + 8);
    }
  } else for (let y = H.g ? 6 : yE; y < yF; y += 7.4) line(0, y, 256, y);
  if (H.g) {
    L(
      [
        [0, yE],
        [128, 3],
        [256, yE],
      ],
      4,
    );
    if (H.f === 1) {
      fill('#fff3cf', 114, 52, 28, 32);
      B(114, 52, 28, 32);
      L([
        [128, 52],
        [128, 84],
      ]);
    } else {
      g.fillStyle = '#fff3cf';
      g.beginPath();
      g.arc(128 * q, 58 * q, 13 * q, 0, TAU);
      g.fill();
      g.strokeStyle = INK;
      g.lineWidth = 2.2 * q;
      g.stroke();
    }
  } else {
    fill('rgba(110,62,34,.36)', 0, 0, 256, yE);
    g.strokeStyle = 'rgba(64,36,20,.42)';
    for (let y = 8, i = 0; y < yE; y += 11, i++) {
      line(0, y, 256, y);
      for (let x = (i % 2) * 9 + r.r(0, 3); x < 256; x += 18) line(x, y, x, y + 11);
    }
    L(
      [
        [0, yE],
        [256, yE],
      ],
      4,
    );
  }
  /* windows and a door */
  const slots = (n: number) => Array.from({ length: n }, (_, i) => 128 + (i - (n - 1) / 2) * (190 / Math.max(n - 0.15, 1.5))),
    fh = (yF - yE) / H.f,
    ww = H.c > 3 ? 30 : 36,
    win = (x: number, y: number, w: number, h: number) => {
      fill('#fff3cf', x - w / 2, y, w, h);
      if (r() < 0.55) {
        g.fillStyle = `rgba(${r.pick(['196,96,52', '70,110,104', '216,160,70'])},.4)`;
        for (const s of [1, -1]) {
          g.beginPath();
          g.moveTo((x + (s * w) / 2) * q, y * q);
          g.lineTo((x + s * w * 0.08) * q, y * q);
          g.lineTo((x + (s * w) / 2) * q, (y + h * 0.8) * q);
          g.fill();
        }
      }
      B(x - w / 2, y, w, h);
      L(
        [
          [x, y],
          [x, y + h],
        ],
        1.6,
      );
      L(
        [
          [x - w / 2, y + h * 0.46],
          [x + w / 2, y + h * 0.46],
        ],
        1.6,
      );
      L(
        [
          [x - w / 2 - 3, y + h + 2],
          [x + w / 2 + 3, y + h + 2],
        ],
        3,
      );
    };
  const S = slots(H.c),
    dw = 27,
    dh = Math.min(74, fh * 0.86),
    dx = S[H.d];
  let keep: number[] | null = null;
  for (let f = 0; f < H.f; f++) {
    const y0 = yE + (H.f - 1 - f) * fh,
      wh = Math.min(48, fh * 0.6);
    S.forEach((x, i) => {
      if (f === 0 && i === H.d) return;
      if (H.x === 'shop' && f === 0) return;
      win(x, y0 + fh * 0.18, ww, wh);
      if (!i && !f && KEEPS.includes(H.n)) keep = [x - ww / 2, y0 + fh * 0.18, ww, wh];
    });
  }
  if (H.x === 'shop') {
    for (const s of [0, 2]) {
      win(S[s], yF - fh * 0.76, 64, fh * 0.56);
      for (let i = 0; i < 4; i++) fill(['#c86a3a', '#7a9a8a', '#d8a848', '#a84a34'][i], S[s] - 26 + i * 14, yF - fh * 0.36, 9, 9);
    }
    fill('#f6e8c4', 72, yE + fh - 9, 112, 15);
    letters(g, 'POST OFFICE', 128 * q, (yE + fh + 3) * q, 11 * q, { align: 'center', col: INK, wt: 800 });
  }
  fill('rgba(150,82,44,.62)', dx - dw / 2, yF - dh, dw, dh);
  fill('#fff3cf', dx - 7, yF - dh + 8, 14, dh * 0.3);
  B(dx - dw / 2, yF - dh, dw, dh, 2.6);
  fill(INK, dx + 7, yF - dh * 0.42, 3, 3);
  L(
    [
      [dx - 22, yF],
      [dx + 22, yF],
    ],
    4,
  );
  extra(g, q, H, { L, B, fill, yE, yF, fh, S, dx, dh, no });
  /* the name runs along the foundation */
  fill('#f3e4bd', 0, yF + 2, 256, 42);
  L(
    [
      [0, yF + 2],
      [256, yF + 2],
    ],
    3,
  );
  letters(g, H.n.toUpperCase(), 128 * q, 246 * q, 31 * q, { align: 'center', col: INK, max: 236 * q, wt: 800, seed: no, lean: 0.03 });
  if (keep) shut(g, keep[0] * q, keep[1] * q, keep[2] * q, keep[3] * q);
}
type Ex = {
  L: (p: number[][], w?: number) => void;
  B: (x: number, y: number, w: number, h: number, lw?: number) => void;
  fill: (c: string, x: number, y: number, w: number, h: number) => void;
  yE: number;
  yF: number;
  fh: number;
  S: number[];
  dx: number;
  dh: number;
  no: number;
};
function extra(g: G, q: number, H: House, o: Ex) {
  const { L, B, fill, yE, yF, fh, S, dx } = o,
    dot = (c: string, x: number, y: number, rr: number, line = 0) => {
      g.fillStyle = c;
      g.beginPath();
      g.arc(x * q, y * q, rr * q, 0, TAU);
      g.fill();
      if (line) {
        g.strokeStyle = INK;
        g.lineWidth = line * q;
        g.stroke();
      }
    },
    side = dx < 128 ? 226 : 30;
  switch (H.x) {
    case 'chairs':
      for (const s of [-1, 1]) {
        L([
          [dx + s * 38 - s * 10, yF],
          [dx + s * 38 - s * 10, yF - 13],
          [dx + s * 38 + s * 8, yF - 13],
          [dx + s * 38 + s * 10, yF - 30],
        ]);
        L([
          [dx + s * 38 + s * 8, yF - 13],
          [dx + s * 38 + s * 8, yF],
        ]);
      }
      break;
    case 'books':
      for (let i = 0; i < 9; i++)
        fill(['#a84a34', '#4a6a64', '#d8a848', '#7a4a5a'][i % 4], S[0] - 16 + i * 3.7, yE + fh * 0.18 + 34 - (i % 3) * 3, 3, 14);
      break;
    case 'sauna':
      B(side - 22, yF - 30, 44, 30);
      L(
        [
          [side - 26, yF - 30],
          [side, yF - 48],
          [side + 26, yF - 30],
        ],
        3,
      );
      fill('#fff3cf', side - 5, yF - 20, 10, 10);
      for (let i = 0; i < 3; i++)
        L(
          [
            [side + 10, yF - 50 - i * 9],
            [side + 14 + (i % 2) * 5, yF - 58 - i * 9],
          ],
          1.6,
        );
      break;
    case 'snowshoes':
      for (const s of [-1, 1]) {
        g.strokeStyle = INK;
        g.lineWidth = 2.2 * q;
        g.beginPath();
        g.ellipse((side + s * 9) * q, (yF - 44) * q, 7 * q, 18 * q, s * 0.3, 0, TAU);
        g.stroke();
        L([
          [side + s * 9 - 6, yF - 44],
          [side + s * 9 + 6, yF - 44],
        ]);
      }
      break;
    case 'vine':
      for (let i = 0; i < 26; i++) {
        const t = i / 25,
          x = dx - 26 + 52 * t,
          y = yF - o.dh - 8 - 14 * Math.sin(t * PI) + (i % 3) * 3;
        dot(i % 4 ? 'rgba(74,104,58,.85)' : 'rgba(110,50,84,.9)', x, y, i % 4 ? 3.6 : 3);
      }
      L([
        [dx - 24, yF],
        [dx - 25, yF - o.dh - 8],
      ]);
      break;
    case 'canoe':
      g.fillStyle = 'rgba(176,96,48,.7)';
      g.beginPath();
      g.moveTo(168 * q, (yF - 14) * q);
      g.quadraticCurveTo(206 * q, (yF + 6) * q, 248 * q, (yF - 16) * q);
      g.quadraticCurveTo(206 * q, (yF - 6) * q, 168 * q, (yF - 14) * q);
      g.fill();
      L([
        [168, yF - 14],
        [186, yF - 5],
        [208, yF - 2],
        [230, yF - 6],
        [248, yF - 16],
      ]);
      break;
    case 'swing':
      L([
        [S[0] - 18, yE + 6],
        [S[0] - 18, yF - 12],
        [S[0] + 18, yF - 12],
        [S[0] + 18, yE + 6],
      ]);
      break;
    case 'flag':
      L(
        [
          [240, yF],
          [240, yE - 46],
        ],
        3,
      );
      fill('rgba(74,110,120,.8)', 212, yE - 44, 27, 17);
      fill('rgba(236,196,92,.9)', 220, yE - 44, 4, 17);
      break;
    case 'cat': {
      const x = S[1],
        y = yE + fh * 0.18 + 47;
      dot(INK, x + 6, y - 7, 7);
      dot(INK, x + 6, y - 17, 5);
      fill(INK, x + 1.5, y - 24, 3, 5);
      fill(INK, x + 7.5, y - 24, 3, 5);
      break;
    }
    case 'wash':
      L([
        [150, yE + 8],
        [200, yE + 15],
        [250, yE + 6],
      ]);
      ['#f6ecd0', '#7a9a9a', '#c86a3a', '#f6ecd0'].forEach((c, i) => {
        fill(c, 158 + i * 22, yE + 12, 14, 18 + (i % 2) * 6);
        B(158 + i * 22, yE + 12, 14, 18 + (i % 2) * 6, 1.4);
      });
      break;
    case 'columns':
      for (const x of [18, 88, 168, 238]) {
        fill('#f6ecd0', x - 5, yE + 4, 10, yF - yE - 4);
        B(x - 5, yE + 4, 10, yF - yE - 4, 2);
      }
      break;
    case 'aerial':
      L([
        [196, yE - 4],
        [196, yE - 74],
      ]);
      for (let i = 0; i < 4; i++)
        L(
          [
            [180 + i * 3, yE - 72 + i * 11],
            [212 - i * 3, yE - 72 + i * 11],
          ],
          1.8,
        );
      break;
    case 'anchor':
      L(
        [
          [side, yF - 44],
          [side, yF - 6],
        ],
        3.4,
      );
      L(
        [
          [side - 15, yF - 18],
          [side - 9, yF - 7],
          [side, yF - 4],
          [side + 9, yF - 7],
          [side + 15, yF - 18],
        ],
        3.4,
      );
      L([
        [side - 9, yF - 36],
        [side + 9, yF - 36],
      ]);
      break;
    case 'ladder':
      for (const s of [0, 17])
        L(
          [
            [side - 14 + s, yF],
            [side - 2 + s, yE - 18],
          ],
          2.6,
        );
      for (let i = 1; i < 9; i++) {
        const t = i / 9;
        L([
          [side - 14 + 12 * t, lerp(yF, yE - 18, t)],
          [side + 3 + 12 * t, lerp(yF, yE - 18, t)],
        ]);
      }
      break;
    case 'pumpkin':
      for (const [x, rr] of [
        [dx + 34, 13],
        [dx + 56, 8],
        [dx - 32, 9],
      ]) {
        dot('rgba(216,112,40,.92)', x, yF - rr + 1, rr, 2);
        L([
          [x, yF - rr * 2 + 1],
          [x + 3, yF - rr * 2 - 4],
        ]);
      }
      break;
    case 'lamp': {
      const x = S[0],
        y = yE + fh * 0.18 + 46;
      dot('#ffffff', x, y - 20, 11);
      fill(INK, x - 6, y - 10, 12, 9);
      L([
        [x - 8, y - 32],
        [x - 5, y - 11],
        [x + 5, y - 11],
        [x + 8, y - 32],
      ]);
      break;
    }
    case 'roses':
      for (const s of [-1, 1])
        for (let i = 0; i < 9; i++)
          dot(i % 3 ? 'rgba(74,104,58,.85)' : 'rgba(190,62,66,.95)', dx + s * (22 + (i % 3) * 7), yF - 5 - i * 3.6, i % 3 ? 5 : 4.4);
      break;
    case 'dog':
      fill(INK, dx + 30, yF - 14, 19, 9);
      dot(INK, dx + 51, yF - 17, 5.4);
      for (const x of [31, 36, 43, 47]) fill(INK, dx + x, yF - 7, 2.6, 8);
      L([
        [dx + 30, yF - 13],
        [dx + 25, yF - 21],
      ]);
      break;
    case 'boat':
      g.fillStyle = 'rgba(74,110,120,.75)';
      g.beginPath();
      g.moveTo(8 * q, (yF - 16) * q);
      g.lineTo(76 * q, (yF - 16) * q);
      g.lineTo(64 * q, yF * q);
      g.lineTo(18 * q, yF * q);
      g.fill();
      L([
        [8, yF - 16],
        [76, yF - 16],
        [64, yF],
        [18, yF],
        [8, yF - 16],
      ]);
      break;
    case 'fish':
      g.fillStyle = 'rgba(74,110,120,.85)';
      g.beginPath();
      g.ellipse(196 * q, (yF - 56) * q, 24 * q, 9 * q, 0, 0, TAU);
      g.fill();
      g.beginPath();
      g.moveTo(216 * q, (yF - 56) * q);
      g.lineTo(232 * q, (yF - 67) * q);
      g.lineTo(232 * q, (yF - 45) * q);
      g.fill();
      dot('#fff3cf', 182, yF - 58, 2);
      break;
    case 'wheel':
      for (const rr of [17, 12, 3]) {
        g.strokeStyle = INK;
        g.lineWidth = 2.6 * q;
        g.beginPath();
        g.arc(34 * q, (yF - 17) * q, rr * q, 0, TAU);
        g.stroke();
      }
      break;
    case 'bicycle':
      for (const x of [30, 62]) {
        g.strokeStyle = INK;
        g.lineWidth = 2.2 * q;
        g.beginPath();
        g.arc(x * q, (yF - 11) * q, 11 * q, 0, TAU);
        g.stroke();
      }
      L([
        [30, yF - 11],
        [40, yF - 28],
        [57, yF - 28],
        [46, yF - 11],
        [40, yF - 28],
      ]);
      L([
        [62, yF - 11],
        [55, yF - 34],
        [49, yF - 34],
      ]);
      break;
    case 'clock':
      dot('#fff9e4', 128, 58, 20, 2.8);
      L([
        [128, 58],
        [128, 46],
      ]);
      L([
        [128, 58],
        [137, 62],
      ]);
      break;
    case 'pole':
      fill('#f6ecd0', side - 6, yF - 58, 12, 44);
      for (let i = 0; i < 4; i++) fill(i % 2 ? 'rgba(74,110,140,.9)' : 'rgba(190,62,50,.9)', side - 6, yF - 56 + i * 11, 12, 5);
      B(side - 6, yF - 58, 12, 44, 2);
      break;
    case 'gutter':
      /* it came down in 1949 and her father was going to see to it */
      L(
        [
          [0, yE + 3],
          [150, yE + 5],
          [212, yE + 20],
          [252, yE + 45],
        ],
        4.4,
      );
      L([
        [252, yE + 45],
        [250, yE + 60],
      ]);
      break;
    case 'ours':
      B(18, yF - fh - 4, 220, 9, 3);
      for (const x of [26, 230]) B(x - 5, yF - fh + 4, 10, fh - 4, 2.4);
      letters(g, '3418', (dx + 24) * q, (yF - o.dh + 13) * q, 12 * q, { col: INK, wt: 800 });
      dot('#fff9e4', dx + 32, yF - o.dh + 24, 5, 1.6);
      break;
  }
}
/** the pictures all lanterns share, and the forty fronts */
const paper = () =>
  sheet('forty', 2048, 1536, (s) => {
    [...FORTY, OURS].forEach((H, i) => H.x !== 'blank' && s.add(H.n, 246, 246, (g, w) => facade(g, w, H, i + 1)));
    for (let k = 0; k < 3; k++)
      s.add('side' + k, 180, 246, (g, w, h) => {
        ground(g, w, h, TINT[k], 60 + k, 0.6);
        g.strokeStyle = 'rgba(84,50,26,.17)';
        for (let y = 5; y < h - 8; y += 7.1) {
          g.beginPath();
          g.moveTo(0, y);
          g.lineTo(w, y);
          g.stroke();
        }
        const y = h * 0.52;
        for (const x of k === 2 ? [w * 0.28, w * 0.72] : [w / 2]) {
          g.fillStyle = '#fff3cf';
          g.fillRect(x - 17, y, 34, 46);
          penBox(g, x - 17, y, 34, 46, 2.3, INK, k);
          pen(
            g,
            [
              [x, y],
              [x, y + 46],
            ],
            1.6,
            INK,
          );
          pen(
            g,
            [
              [x - 17, y + 20],
              [x + 17, y + 20],
            ],
            1.6,
            INK,
          );
        }
        pen(
          g,
          [
            [0, h - 40],
            [w, h - 40],
          ],
          2.6,
          INK,
        );
      });
    s.add('roof', 200, 150, (g, w, h) => roof(g, w, h));
    s.add('under', 130, 130, (g, w) => under(g, w));
    s.add('stick', 16, 16, (g, w) => {
      g.fillStyle = '#5a3c24';
      g.fillRect(0, 0, w, w);
    });
  });
function roof(g: G, w: number, h: number) {
  ground(g, w, h, '#c89a68', 5, 1);
  g.strokeStyle = 'rgba(64,36,20,.5)';
  g.lineWidth = 1.5;
  for (let y = 0, i = 0; y < h; y += 13, i++) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(w, y);
    for (let x = i % 2 ? 0 : 10; x < w; x += 20) {
      g.moveTo(x, y);
      g.lineTo(x, y + 13);
    }
    g.stroke();
  }
}
/** what you see from below: two laths, a socket and a bulb */
function under(g: G, w: number) {
  const q = g.createRadialGradient(w / 2, w / 2, 2, w / 2, w / 2, w * 0.7);
  q.addColorStop(0, '#fffbea');
  q.addColorStop(0.18, '#fff0c4');
  q.addColorStop(0.5, '#e6c690');
  q.addColorStop(1, '#a87a48');
  g.fillStyle = q;
  g.fillRect(0, 0, w, w);
  g.fillStyle = '#4a3020';
  g.fillRect(0, w * 0.46, w, w * 0.08);
  g.fillRect(w * 0.46, 0, w * 0.08, w);
  g.fillStyle = '#fffdf2';
  g.beginPath();
  g.arc(w / 2, w / 2, w * 0.12, 0, TAU);
  g.fill();
}
export interface Spot {
  n: string;
  p: THREE.Vector3;
  yaw: number;
  /** it hangs, and p is where its wire is tied; otherwise it stands on p */
  hang?: boolean;
  /** lamps that are near each other give one real light together */
  group: string;
  s?: number;
}
const WIRE = 0.1;
type Uv = (n: string) => [number, number, number, number];
/** one lantern, standing on y 0, looking at +z. Gives back how high it is. `part` is told how strongly the next faces glow */
function body(b: Builder, m: THREE.Material, uv: Uv, H: House, W: number, no: number, part: (k: number) => void) {
  const D = W * 0.74,
    T = W * 1.08,
    E = T * EAVES,
    e = W * 0.045,
    r = rng(no * 17 + 3),
    face = (n: string, pts: number[][], st: number[][]) => {
      const [u0, v0, u1, v1] = uv(n),
        A = pts.length,
        c = new THREE.Vector3(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1], pts[1][2] - pts[0][2])
          .cross(new THREE.Vector3(pts[2][0] - pts[0][0], pts[2][1] - pts[0][1], pts[2][2] - pts[0][2]))
          .normalize();
      b.use(m);
      const i = pts.map((p, k) => b.v(p[0], p[1], p[2], c.x, c.y, c.z, lerp(u0, u1, st[k][0]), lerp(v0, v1, st[k][1])));
      for (let k = 1; k < A - 1; k++) b.tri(i[0], i[k], i[k + 1]);
    },
    [su, sv] = uv('stick'),
    stick = (x: number, y: number, z: number, w: number, h: number, d: number) => {
      b.use(m);
      const n = b.g.u.length;
      b.box(x, y, z, w, h, d);
      for (let k = n; k < b.g.u.length; k += 2) {
        b.g.u[k] = su + 0.002;
        b.g.u[k + 1] = sv + 0.002;
      }
    },
    x = W / 2,
    z = D / 2,
    side = 'side' + r.i(0, 2);
  part(1);
  for (const s of [1, -1]) {
    /* front and back show the same drawing, so that the name can be read from both sides */
    if (H.g)
      face(
        H.n,
        [
          [-x * s, 0, z * s],
          [x * s, 0, z * s],
          [x * s, E, z * s],
          [0, T, z * s],
          [-x * s, E, z * s],
        ],
        [
          [0, 0],
          [1, 0],
          [1, EAVES],
          [0.5, 1],
          [0, EAVES],
        ],
      );
    else {
      face(
        H.n,
        [
          [-x * s, 0, z * s],
          [x * s, 0, z * s],
          [x * s, E, z * s],
          [-x * s, E, z * s],
        ],
        [
          [0, 0],
          [1, 0],
          [1, EAVES],
          [0, EAVES],
        ],
      );
      part(0.75);
      face(
        H.n,
        [
          [(-x - e) * s, E - e * 0.7, (z + e) * s],
          [(x + e) * s, E - e * 0.7, (z + e) * s],
          [(x + e) * s, T, 0],
          [(-x - e) * s, T, 0],
        ],
        [
          [0, EAVES],
          [1, EAVES],
          [1, 1],
          [0, 1],
        ],
      );
      part(1);
    }
  }
  part(0.85);
  for (const s of [1, -1]) {
    if (H.g) {
      face(
        side,
        [
          [x * s, 0, z * s],
          [x * s, 0, -z * s],
          [x * s, E, -z * s],
          [x * s, E, z * s],
        ],
        [
          [0, 0],
          [1, 0],
          [1, 0.7],
          [0, 0.7],
        ],
      );
      part(0.62);
      face(
        'roof',
        [
          [(x + e) * s, E - e * 1.1, (z + e) * s],
          [(x + e) * s, E - e * 1.1, (-z - e) * s],
          [0, T + 0.002, (-z - e) * s],
          [0, T + 0.002, (z + e) * s],
        ],
        [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ],
      );
      part(0.85);
    } else
      face(
        side,
        [
          [x * s, 0, z * s],
          [x * s, 0, -z * s],
          [x * s, E, -z * s],
          [x * s, T, 0],
          [x * s, E, z * s],
        ],
        [
          [0, 0],
          [1, 0],
          [1, EAVES],
          [0.5, 1],
          [0, EAVES],
        ],
      );
  }
  part(1.9);
  face(
    'under',
    [
      [-x, 0.003, -z],
      [x, 0.003, -z],
      [x, 0.003, z],
      [-x, 0.003, z],
    ],
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
  );
  part(0);
  const t = 0.0045;
  for (const sx of [1, -1]) {
    for (const sz of [1, -1]) stick(sx * x, 0, sz * z, t, E, t);
    stick(sx * x, 0, 0, t, t, D);
  }
  for (const sz of [1, -1]) stick(0, 0, sz * z, W, t, t);
  if (H.g) stick(0, T - 0.001, 0, t * 1.4, t, D + e * 2);
  else stick(0, T - 0.001, 0, W + e * 2, t, t * 1.4);
  /* a chimney, which is where the heat gets out */
  const cx = H.g ? W * 0.2 : W * 0.26,
    cz = H.g ? -D * 0.16 : 0;
  part(0.4);
  stick(cx, H.g ? T * 0.76 : T - 0.012, cz, W * 0.1, H.g ? T * 0.3 : T * 0.13, W * 0.1);
  part(0);
  stick(0, T, 0, 0.0025, 0.022, 0.0025);
  return T;
}
const sway = (m: THREE.MeshStandardMaterial, n: number, key: string) => {
  const lit = { value: new Float32Array(n) },
    base = m.onBeforeCompile;
  m.onBeforeCompile = (s: any, r: any) => {
    base.call(m, s, r);
    s.uniforms.uLit = lit;
    s.vertexShader =
      `attribute vec2 aG;attribute vec4 aHang;varying float vLit;uniform float uLit[${n}];\n` +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
 vLit=aG.y*uLit[int(aG.x+.5)];
 if(aHang.w>0.){float t=uTime,f=aHang.w;vec3 q=transformed-aHang.xyz;float a=.026*sin(t*1.13+f*6.)+.013*sin(t*2.31+f*11.),c=.022*sin(t*.93+f*8.),y=.16*sin(t*.31+f*5.)+.05*sin(t*.83+f*3.);
  q.xz=vec2(q.x*cos(y)+q.z*sin(y),q.z*cos(y)-q.x*sin(y));q.xz-=q.y*vec2(a,c);transformed=aHang.xyz+q;}
`,
      );
    s.fragmentShader =
      'varying float vLit;\n' +
      s.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
 {vec3 c=diffuseColor.rgb;totalEmissiveRadiance+=c*c*vec3(1.2,.72,.33)*vLit*1.05*smoothstep(.5,.92,diffuseColor.a);}`,
      );
  };
  m.customProgramCacheKey = () => 'lantern' + key + n;
  return lit.value;
};
/** all lanterns of a level in one mesh. `on`, `all`, `one after the other`; each keeps its own state */
export class Forty {
  mesh: THREE.Mesh;
  names: string[];
  /** where each one is, by name */
  at: Record<string, THREE.Vector3> = {};
  lights: Record<string, LightDef> = {};
  private lit: Float32Array;
  private want: Float32Array;
  private range: [number, number][] = [];
  private group: string[];
  private keep: Float32Array;
  constructor(
    w: World,
    spots: Spot[],
    /** how strong the real light of each group is when all of it burns */
    power: Record<string, { i: number; r: number; at?: THREE.Vector3; pri?: number }> = {},
  ) {
    const S = paper(),
      m = S.m.clone() as THREE.MeshStandardMaterial;
    m.roughness = 0.9;
    m.onBeforeCompile = S.m.onBeforeCompile;
    this.lit = sway(m, spots.length, 'a');
    this.want = new Float32Array(spots.length);
    this.names = spots.map((s) => s.n);
    this.group = spots.map((s) => s.group);
    const b = new Builder(),
      aG: number[] = [],
      aH: number[] = [],
      all = [...FORTY, OURS],
      r = rng(40);
    let k = 0,
      id = 0,
      from = 0;
    const mark = () => {
      /* everything since the last call glows as it was told */
      const n = b.g.p.length / 3;
      for (; from < n; from++) aG.push(id, k);
    };
    b.use(m);
    spots.forEach((s, i) => {
      const no = all.findIndex((q) => q.n === s.n),
        H = all[no] || OURS,
        W = (s.s ?? 1) * (0.215 + 0.03 * ((no * 7) % 5) * 0.25 + (H.f === 2 ? 0.008 : 0.02)),
        v0 = b.g.p.length / 3;
      id = i;
      const T = W * 1.08,
        y = s.hang ? s.p.y - WIRE * (s.s ?? 1) - T - 0.02 : s.p.y;
      b.push().t(s.p.x, y, s.p.z).ry(s.yaw);
      body(
        b,
        m,
        (n) => S.uv(n),
        H,
        W,
        no + 1,
        (q) => {
          mark();
          k = q;
        },
      );
      b.pop();
      mark();
      if (s.hang) {
        k = 0;
        const [su, sv] = S.uv('stick'),
          n = b.g.u.length;
        b.bar(s.p.x, y + T + 0.018, s.p.z, s.p.x, s.p.y, s.p.z, 0.0016, 3);
        for (let q = n; q < b.g.u.length; q += 2) {
          b.g.u[q] = su + 0.002;
          b.g.u[q + 1] = sv + 0.002;
        }
        mark();
      }
      const v1 = b.g.p.length / 3,
        ph = s.hang ? 0.05 + r() : 0;
      for (let q = v0; q < v1; q++) aH.push(s.p.x, s.p.y, s.p.z, ph);
      this.range.push([v0, v1]);
      this.at[s.n] = V(s.p.x, y + T * 0.45, s.p.z);
    });
    const geo = b.geo(b.g);
    geo.setAttribute('aG', new THREE.Float32BufferAttribute(aG, 2));
    geo.setAttribute('aHang', new THREE.Float32BufferAttribute(aH, 4));
    this.keep = (geo.getAttribute('position').array as Float32Array).slice();
    const mesh = (this.mesh = new THREE.Mesh(geo, m));
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.name = 'the forty';
    w.scene.add(mesh);
    for (const g of Object.keys(power)) {
      const P = power[g],
        q = V(),
        of = spots.filter((s) => s.group === g);
      of.forEach((s) => q.add(this.at[s.n]));
      q.multiplyScalar(1 / Math.max(1, of.length));
      const l = w.light(0, 0, 0, '#ffb465', 0.001, P.r, { tag: 'forty', pri: P.pri ?? 1 });
      l.p.copy(P.at || q);
      l.on = false;
      (l as any).I = P.i;
      this.lights[g] = l;
    }
    w.ups.push((dt) => {
      let any = false;
      for (let i = 0; i < this.lit.length; i++)
        if (this.lit[i] !== this.want[i]) {
          const q = damp(this.lit[i], this.want[i], this.want[i] ? 9 : 14, dt);
          this.lit[i] = Math.abs(q - this.want[i]) < 0.004 ? this.want[i] : q;
          any = true;
        }
      if (any) this.sum();
    });
  }
  private sum() {
    for (const g of Object.keys(this.lights)) {
      let a = 0,
        n = 0;
      this.group.forEach((q, i) => q === g && (n++, (a += this.lit[i])));
      const l = this.lights[g] as any;
      l.on = a > 0.02;
      l.i = Math.max(0.001, l.I * Math.sqrt(a / Math.max(1, n)));
    }
  }
  private id(n: string | number) {
    return typeof n === 'number' ? n : this.names.indexOf(n);
  }
  /** switch one on or off; `now` skips the little time a bulb takes */
  on(n: string | number, on = true, now = false) {
    const i = this.id(n);
    if (i < 0) return this;
    this.want[i] = on ? 1 : 0;
    if (now) this.lit[i] = this.want[i];
    this.sum();
    return this;
  }
  all(on = true, now = false) {
    this.names.forEach((n, i) => n !== OURS.n && this.on(i, on, now));
    return this;
  }
  isOn(n: string | number) {
    return this.want[this.id(n)] > 0;
  }
  get count() {
    let k = 0;
    this.names.forEach((n, i) => (k += n !== OURS.n && this.want[i] > 0 ? 1 : 0));
    return k;
  }
  /** take one away, because somebody has it in their hands, and put it back */
  show(n: string | number, on = true) {
    const [a, c] = this.range[this.id(n)] || [0, 0],
      P = this.mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = a; i < c; i++) P.setY(i, on ? this.keep[i * 3 + 1] : -60);
    P.needsUpdate = true;
    return this;
  }
}
// ---------- the round ones
/** The old kind, as they have hung on Main Street since 1952: a barrel of thin paper on fourteen hoops. Radius by height, in metres */
const HALF = 0.196,
  HOOPS = 14,
  belly = (y: number) => Math.max(0.055, 0.19 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(y) / 0.2, 2.6)), 0.42));
/** its paper laid flat is this many times wider than it is high; the middle of the picture is its front */
export const WRAP = 2.2636;
const OUTLINE = (() => {
  const p: [number, number, number][] = [];
  let l = 0;
  for (let i = 0; i <= 160; i++) {
    const y = lerp(-HALF, HALF, i / 160),
      r = belly(y);
    if (i) l += Math.hypot(r - p[i - 1][0], y - p[i - 1][1]);
    p.push([r, y, l]);
  }
  return (v: number) => {
    const q = clamp(v, 0, 1) * l;
    let i = 1;
    while (i < 160 && p[i][2] < q) i++;
    const t = clamp((q - p[i - 1][2]) / (p[i][2] - p[i - 1][2] || 1), 0, 1);
    return [lerp(p[i - 1][0], p[i][0], t), lerp(p[i - 1][1], p[i][1], t)] as [number, number];
  };
})();
/** a round lantern standing on y 0. `v0..v1` is how much of it has paper on it; the rest is bare hoops */
export function barrel(
  b: Builder,
  o: {
    k?: number;
    paper: () => void;
    wood: () => void;
    uv: (u: number, v: number) => [number, number];
    v0?: number;
    v1?: number;
    seg?: number;
    part?: (k: number) => void;
  },
) {
  const k = o.k ?? 1,
    seg = o.seg ?? 36,
    v0 = o.v0 ?? 0,
    v1 = o.v1 ?? 1,
    rows = HOOPS * 2,
    Y = (y: number) => (y + HALF + 0.012) * k;
  o.paper();
  const id: number[][] = [];
  for (let j = 0; j <= rows; j++) {
    const v = lerp(v0, v1, j / rows),
      [r0, y] = OUTLINE(v),
      /* the paper is sucked in a little between two hoops */
      r = r0 - (j % 2 ? 0.0026 : 0),
      [ra, ya] = OUTLINE(v - 0.01),
      [rb, yb] = OUTLINE(v + 0.01),
      n = Math.hypot(yb - ya, rb - ra) || 1,
      nr = (yb - ya) / n,
      ny = -(rb - ra) / n;
    o.part?.(0.72 + 0.42 * Math.sin(PI * clamp(v * 1.12 - 0.02, 0, 1)));
    id.push(
      Array.from({ length: seg + 1 }, (_, i) => {
        const a = (i / seg - 0.5) * TAU,
          [tu, tv] = o.uv(i / seg, v);
        return b.v(Math.sin(a) * r * k, Y(y), Math.cos(a) * r * k, Math.sin(a) * nr, ny, Math.cos(a) * nr, tu, tv);
      }),
    );
  }
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < seg; i++) {
      b.tri(id[j][i], id[j][i + 1], id[j + 1][i + 1]);
      b.tri(id[j][i], id[j + 1][i + 1], id[j + 1][i]);
    }
  o.part?.(0);
  o.wood();
  const ringAt = (y: number, r: number, h: number, t: number) => {
    b.push().t(0, Y(y), 0);
    b.lathe(
      0,
      0,
      0,
      [
        [r * k, 0],
        [r * k, h * k],
        [(r - t) * k, h * k],
        [(r - t) * k, 0],
        [r * k, 0],
      ],
      seg > 24 ? 24 : 16,
    );
    b.pop();
  };
  ringAt(-HALF - 0.012, 0.06, 0.018, 0.012);
  ringAt(HALF - 0.004, 0.06, 0.018, 0.012);
  /* bare hoops where there is no paper yet */
  for (let i = 1; i < HOOPS; i++) {
    const v = i / HOOPS;
    if (v > v0 - 0.01 && v < v1 + 0.01) continue;
    const [r, y] = OUTLINE(v);
    b.tube(
      Array.from({ length: 25 }, (_, q) => [Math.sin((q / 24) * TAU) * r * k, Y(y), Math.cos((q / 24) * TAU) * r * k]),
      0.0016 * k,
      3,
      false,
    );
  }
  /* a lath across the bottom with the socket on it, and a wire to carry it by */
  b.box(0, Y(-HALF - 0.01), 0, 0.11 * k, 0.006 * k, 0.014 * k);
  b.tube(
    Array.from({ length: 11 }, (_, q) => [Math.cos((q / 10) * PI) * 0.055 * k, Y(HALF + 0.012) + Math.sin((q / 10) * PI) * 0.05 * k, 0]),
    0.0016 * k,
    3,
    false,
  );
  return (HALF * 2 + 0.03) * k;
}
/**
 * Lot nine. She could not draw a house nobody would describe, so it is a plain round one, and it stays blank until somebody paints on
 * it. `paint` takes any picture: a wide one goes all the way round, any other lands on the front. `lit` is how brightly it burns
 */
export class Blank {
  g = new THREE.Group();
  /** what has been painted, laid flat: 1024 wide, WRAP times as wide as high */
  tex: THREE.CanvasTexture;
  /** how high it is */
  T: number;
  painted = false;
  private c: G;
  private lv: Float32Array;
  private want = 0;
  constructor(w: World, at: number[], yaw: number, s = 0.64) {
    const [c, g] = canvas(1024, 512);
    this.c = g;
    this.tex = canvasTex(c);
    const base = () => mat(null, { map: this.tex, rough: 0.9, key: 'blank ' + this.tex.uuid }),
      m = base().clone() as THREE.MeshStandardMaterial;
    m.onBeforeCompile = base().onBeforeCompile;
    this.lv = sway(m, 1, 'b');
    const b = new Builder(),
      aG: number[] = [],
      H = 1024 / WRAP / 512;
    let k = 0;
    const mark = () => {
      const n = b.g.p.length / 3;
      while (aG.length / 2 < n) aG.push(0, k);
    };
    b.use(m);
    let wood = -1;
    this.T = barrel(b, {
      k: s,
      paper: () => b.use(m),
      wood: () => (b.use(m), (wood = b.g.u.length)),
      uv: (u, v) => [u, 1 - H + v * H],
      part: (q) => {
        mark();
        k = q;
      },
    });
    mark();
    for (let i = wood; i < b.g.u.length; i += 2) {
      b.g.u[i] = 0.1;
      b.g.u[i + 1] = 0.05;
    }
    const geo = b.geo(b.g);
    geo.setAttribute('aG', new THREE.Float32BufferAttribute(aG, 2));
    geo.setAttribute('aHang', new THREE.Float32BufferAttribute(new Float32Array((aG.length / 2) * 4), 4));
    const mesh = new THREE.Mesh(geo, m);
    mesh.castShadow = mesh.receiveShadow = true;
    this.g.add(mesh);
    this.g.position.set(at[0], at[1], at[2]);
    this.g.rotation.y = yaw;
    w.scene.add(this.g);
    this.wipe();
    w.ups.push((dt) => {
      if (this.lv[0] !== this.want) this.lv[0] = Math.abs(this.lv[0] - this.want) < 0.004 ? this.want : damp(this.lv[0], this.want, 7, dt);
    });
    w.disposables.push({ dispose: () => (this.tex.dispose(), m.dispose()) });
  }
  private clean() {
    const g = this.c,
      H = 1024 / WRAP;
    ground(g, 1024, 512, '#f1e2bd', 9, 0.3);
    /* the hoops shine through, and there is one seam at the back where the paper meets itself */
    for (let i = 0; i <= HOOPS; i++) {
      g.fillStyle = 'rgba(110,74,40,.26)';
      g.fillRect(0, (i * H) / HOOPS - 1.4, 1024, 2.8);
      g.fillStyle = 'rgba(110,74,40,.07)';
      g.fillRect(0, (i * H) / HOOPS + 1, 1024, 7);
    }
    g.fillStyle = 'rgba(120,84,46,.22)';
    g.fillRect(0, 0, 9, H);
    g.fillStyle = '#6a4629';
    g.fillRect(0, H, 1024, 512 - H);
  }
  /** two windows round the side, in ink: every house has two windows, and that is all anybody would tell her */
  private windows() {
    const g = this.c;
    for (const [i, x] of [214, 748].entries()) {
      g.fillStyle = '#fff3cf';
      g.fillRect(x, 170, 62, 84);
      penBox(g, x, 170, 62, 84, 4, INK, 9 + i);
      pen(g, [[x + 31, 170], [x + 31, 254]], 2.8, INK, i); // prettier-ignore
      pen(g, [[x, 210], [x + 62, 210]], 2.8, INK, 3 + i); // prettier-ignore
      pen(g, [[x - 6, 259], [x + 68, 259]], 5, INK, 5 + i); // prettier-ignore
      if (!i) shut(g, x, 170, 62, 84);
    }
  }
  /** back to clean paper with her pencil on it */
  wipe() {
    this.painted = false;
    this.clean();
    const pc = 'rgba(80,84,96,.5)';
    letters(this.c, 'LOT 9', 512, 392, 25, { align: 'center', col: pc });
    letters(this.c, '?', 512, 268, 96, { align: 'center', col: 'rgba(80,84,96,.3)' });
    this.windows();
    this.tex.needsUpdate = true;
  }
  /** put a picture on it: a canvas, or the canvas of a texture */
  paint(src: CanvasImageSource | THREE.Texture) {
    const i = ((src as any).isTexture ? (src as THREE.Texture).image : src) as any,
      w = i.width,
      h = i.height,
      H = 1024 / WRAP;
    this.clean();
    this.painted = true;
    if (w / h > 1.7) this.c.drawImage(i, 0, 0, 1024, H);
    else {
      const k = Math.min(420 / w, (H * 0.86) / h);
      this.c.drawImage(i, 512 - (w * k) / 2, H / 2 - (h * k) / 2, w * k, h * k);
    }
    this.windows();
    this.tex.needsUpdate = true;
  }
  /** what Dez paints when nobody paints: a bell and a name. Also what the automatic player leaves behind */
  bell(name = 'Calloway') {
    this.clean();
    this.painted = true;
    const g = this.c,
      I = '#7a2a1c',
      X = 512;
    g.save();
    g.translate(X, 30);
    g.scale(0.92, 0.92);
    /* the bell came out larger than he meant it to */
    g.fillStyle = '#d98a1c';
    g.beginPath();
    g.moveTo(-74, 196);
    g.bezierCurveTo(-52, 172, -58, 52, 0, 40);
    g.bezierCurveTo(58, 52, 52, 172, 74, 196);
    g.closePath();
    g.fill();
    pen(
      g,
      [
        [-80, 198],
        [-56, 164],
        [-50, 92],
        [-26, 50],
        [0, 40],
        [26, 50],
        [50, 92],
        [56, 164],
        [80, 198],
        [-80, 198],
      ],
      9,
      I,
      4,
      2,
    );
    g.fillStyle = I;
    g.beginPath();
    g.arc(0, 214, 16, 0, TAU);
    g.arc(0, 32, 10, 0, TAU);
    g.fill();
    for (const s of [1, -1])
      for (const q of [0, 1])
        pen(
          g,
          [
            [s * (102 + q * 36), 80 - q * 16],
            [s * (118 + q * 42), 124],
            [s * (102 + q * 36), 172 + q * 14],
          ],
          8,
          I,
          s + q,
          2,
        );
    g.restore();
    letters(g, name.toUpperCase(), X, 356, 88, { align: 'center', col: I, max: 430, font: '"Permanent Marker"', wt: 400, lean: 0, wide: 1 });
    this.windows();
    this.tex.needsUpdate = true;
  }
  lit(on: boolean | number, now = false) {
    this.want = clamp(+on, 0, 1.6);
    if (now) this.lv[0] = this.want;
    return this;
  }
}
/** points along a rope that hangs a little */
export const rope = (a: number[], b: number[], sag: number, n: number) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    return [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - sag * 4 * t * (1 - t), lerp(a[2], b[2], t)];
  });
/** a clothes line with lanterns pegged to it. Draws rope, pegs and the cable, and gives back the places */
export function line(
  b: Builder,
  a: number[],
  c: number[],
  sag: number,
  names: string[],
  group: string,
  o: { yaw?: number; from?: number; to?: number } = {},
) {
  const at = (t: number) => [lerp(a[0], c[0], t), lerp(a[1], c[1], t) - sag * 4 * t * (1 - t), lerp(a[2], c[2], t)],
    dir = Math.atan2(c[0] - a[0], c[2] - a[2]),
    r = rng(names.length * 7 + a[0]);
  b.use(mat('fabric', { rough: 1 }), '#d8ccb0');
  b.tube(rope(a, c, sag, 14), 0.004, 4, false);
  b.use(mat(null, { rough: 0.45, key: 'iblack' }), '#26382c');
  b.tube(
    Array.from({ length: names.length * 6 + 1 }, (_, i) => {
      const t = i / (names.length * 6),
        p = at(t);
      return [p[0], p[1] - 0.012 - 0.03 * Math.abs(Math.sin(t * names.length * PI)), p[2]];
    }),
    0.0028,
    3,
    false,
  );
  return names.map((n, i): Spot => {
    const t = lerp(o.from ?? 0, o.to ?? 1, (i + 0.5) / names.length),
      p = at(t);
    b.use(mat('wood', { rough: 0.6 }), '#d8b078');
    b.push().t(p[0], p[1], p[2]).ry(dir);
    b.box(0, -0.03, 0, 0.009, 0.05, 0.013);
    b.pop();
    return { n, p: V(p[0], p[1] - 0.012, p[2]), yaw: (o.yaw ?? dir + PI / 2) + r.r(-0.22, 0.22), hang: true, group };
  });
}
