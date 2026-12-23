// Halvorsen's, from the inside: dry goods on the left, the post office on the right, the same man behind both counters.
// 214 pigeonholes, one for everybody. What a family has put on the lake since then has been sorted into them, with the years in pencil.
// Four chairs round a cold stove, a high stool before the telephone exchange, and all of them are waiting. In `hour` the stove is lit.
import * as THREE from 'three';
import { glow, mat } from '../../gfx/materials';
import { halo } from '../../gfx/fx';
import { Builder } from '../../gfx/builder';
import * as X from '../../kit/ext';
import * as N from '../../kit/int';
import { E } from '../../core/engine';
import { A } from '../../core/audio';
import { damp, lerp, PI, rng, smooth, TAU, V } from '../../core/util';
import { F } from '../../kit/signs';
import { type Cell, dot, fill, type G, hand, INK, line, paper, pic, SHOP, tx, uv, artMat } from './art';
import { thing } from './carts';
import { brass, cloth, iron, matt, paint_, shiny, type Town, wood } from './common';
import { loose, slope, tide } from './drowned';
import { chart, exchange, plate, TAKEN } from './exchange';
import { wallClock } from './home51';
import { inside } from './lindqvist';
import { besom, pail } from './ringing';
import { mover } from './street';
/** the shop's own place: 0,0,0 is its doorstep, +x is to your right as you come in, and -z is further in */
export const SHOPAT = { x: -9.4, y: 0.16, z: 5.4 };
const home = (b: Builder) =>
  b
    .push()
    .t(SHOPAT.x, SHOPAT.y, SHOPAT.z)
    .ry(PI / 2);
const at = (x: number, y: number, z: number) => V(SHOPAT.x + z, SHOPAT.y + y, SHOPAT.z - x);
const H = 3.08,
  COLS = 18,
  ROWS = 12,
  CW = 0.17,
  CH = 0.128,
  Y0 = 0.86,
  CASE = -3.55;
/** the first hole with a year on it */
const FIRST = 7 * COLS;
const PENCIL = 'rgba(52,50,62,.92)',
  RED = '#a8322a';

// ---------- what is written in here: sheet three, 1024 by 1024. Free: x 640 to 824, y 856 to 1024, and x 512 to 640, y 952 to 1024
const notice =
  (ls: [t: string, px: number, c?: string, f?: string][], bg = '#ece2c6', seed = 3): Cell[4] =>
  (g, w, h) => {
    paper(g, w, h, bg, seed);
    const all = ls.reduce((a, l) => a + l[1] * 1.22, 0);
    let y = (h - all) / 2;
    for (const [t, px, c, f] of ls) {
      tx(g, t, w / 2, y + px * 0.66, w * 0.88, px, f || F.ov, f ? 400 : 800, c || INK);
      y += px * 1.22;
    }
  };
const scribble = (g: G, x: number, y: number, w: number, n: number, lh: number, c: string, seed: number) => {
  const r = rng(seed);
  g.strokeStyle = c;
  g.lineWidth = 1.6;
  for (let i = 0; i < n; i++) {
    g.beginPath();
    let a = x;
    g.moveTo(a, y + i * lh);
    const e = x + w * (i === n - 1 ? 0.45 : r.r(0.82, 1));
    while (a < e) {
      a += r.r(3, 6);
      g.lineTo(a, y + i * lh + r.r(-lh * 0.2, lh * 0.2));
      if (r() < 0.16) g.moveTo((a += 5), y + i * lh);
    }
    g.stroke();
  }
};
/** the front of an envelope. Whoever wrote it did not know what comes after the name */
const envelope =
  (name: string, f: string, c: string, px: number, ring = 1): Cell[4] =>
  (g, w, h) => {
    paper(g, w, h, '#efe6ce', name.length + 2);
    g.strokeStyle = 'rgba(90,60,30,.3)';
    g.lineWidth = 2;
    g.strokeRect(1, 1, w - 2, h - 2);
    // where the candle stood
    g.strokeStyle = 'rgba(178,120,52,.4)';
    g.lineWidth = 3;
    g.beginPath();
    g.ellipse(w * 0.8, h * 0.3, 11 * ring, 9 * ring, 0.3, 0.4, TAU);
    g.stroke();
    if (name) tx(g, name, w * 0.46, h * 0.56, w * 0.78, px, f, 400, c);
  };
const FORWARD: [string, string][] = [
  ['Lindqvist', 'up the hill'],
  ['Virtanen', 'up the hill'],
  ['Aho, H.', 'up the hill'],
  ['Aho, L.', 'same. Not next door'],
  ['Saari', 'by water'],
  ['Miss Aalto', 'with the school'],
  ['Koski', 'up the hill'],
  ['Calloway', 'here'],
];
Object.assign(SHOP, {
  // one label for each hole. The number that nobody will find is the one that has come off
  holes: [
    0,
    0,
    COLS * 56,
    ROWS * 36,
    (g, w, h) => {
      const r = rng(214);
      fill(g, w, h, '#5a3a22');
      for (let i = 0; i < COLS * ROWS; i++) {
        const x = (i % COLS) * 56,
          y = Math.floor(i / COLS) * 36,
          k = i - FIRST,
          n = i + 1;
        g.save();
        g.beginPath();
        g.rect(x, y, 56, 36);
        g.clip();
        g.translate(x, y);
        if (n === 11) {
          dot(g, 28, 18, 3, 3, '#2a1a0e');
          g.restore();
          continue;
        }
        fill(g, 56, 36, i % 7 === 3 ? '#e2d4ae' : '#ebdfbe');
        g.fillStyle = 'rgba(90,60,30,.16)';
        g.fillRect(0, 30, 56, 6);
        if (k >= 0 && k < 34) {
          // a strip of paper over the number, and somebody's pencil
          fill(g, 56, 36, '#f6f1df');
          tx(g, '' + (1952 + k), 28 + r.r(-1.5, 1.5), 19 + r.r(-1.5, 1.5), 50, 25, F.mk, 400, PENCIL);
        } else tx(g, '' + n, 28, 20, 48, 25, F.ov, 800, '#3a2a1a');
        g.restore();
      }
    },
  ],
  postoffice: [
    0,
    432,
    640,
    96,
    (g, w, h) => {
      fill(g, w, h, '#27453a');
      g.strokeStyle = '#d8b45c';
      g.lineWidth = 4;
      g.strokeRect(8, 8, w - 16, h - 16);
      tx(g, 'POST OFFICE', w / 2, h * 0.42, w * 0.8, 46, F.cap, 400, '#e6c87c');
      tx(g, 'Mr. Halvorsen, Postmaster', w / 2, h * 0.76, w * 0.6, 17, F.ov, 700, '#e6c87c');
    },
  ],
  lines: [824, 432, 200, 452, (g, w, h) => chart(g, w, h)],
  plates: [
    0,
    528,
    384,
    160,
    (g) => {
      for (let i = 0; i < 12; i++) {
        g.save();
        g.translate((i % 3) * 128, Math.floor(i / 3) * 40);
        plate(g, i, 128, 40);
        g.restore();
      }
    },
  ],
  forward: [
    384,
    528,
    256,
    352,
    (g, w, h) => {
      paper(g, w, h, '#efe6cc', 8);
      tx(g, 'Where are you going?', w / 2, 26, w * 0.88, 24, F.cap, 400, '#2f4a3a');
      tx(g, 'PLEASE WRITE CLEARLY', w / 2, 47, w * 0.7, 11, F.ov, 800, '#6a5a44');
      line(g, w * 0.44, 58, w * 0.44, h - 12, 'rgba(120,80,50,.4)', 1.5);
      const inks = ['#2a2f52', '#3a2a22', '#2a4a3a', '#2a4a3a', '#2a2f52', '#5a2a3a', '#33302c', '#2a2f52'];
      FORWARD.forEach(([a, c], i) => {
        const y = 74 + i * 20;
        line(g, 10, y + 11, w - 10, y + 11, 'rgba(90,70,120,.22)', 1);
        tx(g, a, 14, y, w * 0.38, 14, F.mk, 400, inks[i], 'left');
        tx(g, c, w * 0.47, y, w * 0.5, 14, F.mk, 400, inks[i], 'left');
      });
      // and then somebody has gone on, a year to a line
      for (let i = 0; i < 34; i++) {
        const x = 14 + Math.floor(i / 17) * 0,
          y = 238 + i * 3.1;
        if (i < 6) {
          tx(g, '' + (1952 + i), x, 238 + i * 12, 60, 10.5, F.mk, 400, PENCIL, 'left');
          tx(g, 'here', w * 0.47, 238 + i * 12, 60, 10.5, F.mk, 400, PENCIL, 'left');
        } else if (i > 11) {
          g.fillStyle = 'rgba(52,50,62,.6)';
          g.fillRect(x, y + 2, 26, 1.3);
          g.fillRect(w * 0.47, y + 2, 20, 1.3);
        }
      }
    },
  ],
  nails: [640, 432, 184, 92, notice([['FOR NAILS', 24], ['ask at the other counter', 16]], '#ece2c6', 5)], // prettier-ignore
  stamps: [640, 524, 184, 92, notice([['FOR STAMPS', 24], ['ask at the other counter', 16]], '#e9dcba', 6)], // prettier-ignore
  account: [0, 688, 384, 92, notice([['CLOSED', 36, RED], ['on account of the lake', 26]], '#f0e8d0', 7)], // prettier-ignore
  env0: [0, 780, 96, 64, envelope('Linnea', F.cp, '#26263a', 27, 0)],
  env1: [96, 780, 96, 64, envelope('E. Koski', F.mk, '#2a2f52', 20)],
  env2: [192, 780, 96, 64, envelope('', F.mk, '#5a2a3a', 24)],
  env3: [288, 780, 96, 64, envelope('To Peggy', F.cp, '#33302c', 20)],
  // on the lake one boat for everybody, and something in it for one
  toby: [
    640,
    616,
    184,
    240,
    (g, w, h) => {
      paper(g, w, h, '#f4eedc', 4);
      for (let y = 34; y < h; y += 18) line(g, 0, y, w, y, 'rgba(80,120,180,.28)', 1.2);
      line(g, 26, 0, 26, h, 'rgba(200,80,80,.4)', 1.4);
      tx(g, 'Dear Mom,', 32, 24, 120, 19, F.mk, 400, '#2f5a8a', 'left');
      for (let i = 0; i < 6; i++) {
        tx(g, i + 1 + '.', 10, 48 + i * 27, 18, 15, F.mk, 400, '#2f5a8a', 'left');
        scribble(g, 34, 47 + i * 27, 132, i % 3 ? 2 : 1, 12, '#2f5a8a', 30 + i);
      }
      tx(g, 'Toby', 124, h - 24, 60, 20, F.mk, 400, '#2f5a8a', 'left');
      // folds: it has been a boat
      for (const [x0, y0, x1, y1] of [
        [0, h / 2, w, h / 2],
        [w / 2, 0, w / 2, h],
        [0, h * 0.2, w * 0.5, h * 0.66],
        [w, h * 0.2, w * 0.5, h * 0.66],
      ])
        line(g, x0, y0, x1, y1, 'rgba(90,70,50,.22)', 2);
      dot(g, w * 0.5, h * 0.62, 17, 15, 'rgba(188,130,60,.28)');
    },
  ],
  // what people owe. On the last page he has drawn a line and forgiven the lot
  slate: [
    0,
    844,
    384,
    180,
    (g, w, h) => {
      paper(g, w, h, '#eee4c8', 12);
      line(g, w / 2, 0, w / 2, h, 'rgba(70,40,20,.45)', 5);
      for (let y = 26; y < h; y += 15) line(g, 6, y, w - 6, y, 'rgba(80,110,150,.25)', 1);
      hand(
        g,
        ['Lindqvist  2.40', 'Saari, nails  .18', 'Aho, H.  1.05', 'Aho, L.  1.05', 'Virtanen, rope', 'Calloway, wicks  .36'],
        14,
        20,
        160,
        14,
        24,
        '#2a2f52',
      );
      for (let i = 0; i < 6; i++) line(g, 12, 20 + i * 24, 176, 18 + i * 24, 'rgba(160,50,40,.6)', 2.4);
      tx(g, 'Paid.', w * 0.62, 54, 90, 30, F.mk, 400, '#2a2f52', 'left');
      tx(g, 'All of it. O.H.', w * 0.62, 86, 130, 17, F.mk, 400, '#2a2f52', 'left');
    },
  ],
  sack: [
    384,
    880,
    256,
    72,
    (g, w, h) => {
      fill(g, w, h, '#c9b68c');
      for (let i = 0; i < 40; i++) line(g, 0, i * 2, w, i * 2, 'rgba(90,70,40,.1)', 1);
      tx(g, 'UP THE HILL', w / 2, h / 2, w * 0.86, 40, F.ov, 900, 'rgba(38,34,40,.82)');
    },
  ],
  unsure: [384, 952, 128, 40, notice([['not sure', 24, PENCIL, F.mk]], '#f6f1df', 9)],
  weigh: [
    824,
    884,
    140,
    140,
    (g, w) => {
      fill(g, w, w, '#efe8d4');
      g.strokeStyle = '#33302c';
      g.lineWidth = 3;
      g.beginPath();
      g.arc(w / 2, w / 2, w * 0.46, 0, TAU);
      g.stroke();
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * TAU - PI / 2,
          l = i % 5 ? 0.41 : 0.37;
        line(
          g,
          w / 2 + Math.cos(a) * w * 0.45,
          w / 2 + Math.sin(a) * w * 0.45,
          w / 2 + Math.cos(a) * w * l,
          w / 2 + Math.sin(a) * w * l,
          '#33302c',
          1.6,
        );
      }
      tx(g, 'HONEST', w / 2, w * 0.68, w * 0.5, 15, F.ov, 800, '#33302c');
      // three ounces
      const a = -PI / 2 + TAU * 0.0375;
      line(g, w / 2 - Math.cos(a) * 10, w / 2 - Math.sin(a) * 10, w / 2 + Math.cos(a) * w * 0.4, w / 2 + Math.sin(a) * w * 0.4, RED, 3.4);
      dot(g, w / 2, w / 2, 5, 5, '#33302c');
    },
  ],
} satisfies Record<string, Cell>);

// ---------- small things
/** part of a picture: `n` equal pieces across and `m` down, this is piece i */
const piece = (b: Builder, k: string, n: number, m: number, i: number, x: number, y: number, z: number, w: number, h: number) => {
  const u = uv(k),
    a = (i % n) / n,
    c = Math.floor(i / n) / m,
    U = (v: number) => lerp(u[0], u[2], v),
    W = (v: number) => lerp(u[3], u[1], v);
  b.use(artMat(k));
  b.pic(x, y, z, w, h, U(a), W(c + 1 / m), U(a + 1 / n), W(c));
};
/** a picture on something that is not flat: `f` says where 0..1, 0..1 of it is, from its lower left corner */
const bent = (b: Builder, k: string, n: number, f: (u: number, v: number) => number[]) => {
  const u = uv(k),
    U = (a: number) => lerp(u[0], u[2], a);
  b.use(artMat(k));
  for (let i = 0; i < n; i++) {
    const p = i / n,
      q = (i + 1) / n;
    b.quad(f(p, 0), f(q, 0), f(q, 1), f(p, 1), [U(p), u[1], U(q), u[1], U(q), u[3], U(p), u[3]]);
  }
};
/** a folded paper boat, bow to +z, for one sheet of writing paper */
function boat(b: Builder, x: number, y: number, z: number, yaw: number, c: string, s = 1) {
  b.push().t(x, y, z).ry(yaw).s(s);
  b.use(mat(null, { rough: 0.95, side: THREE.DoubleSide, key: 'paperboat' }), c);
  const q = (a: number[], d: number[], e: number[]) => b.quad(a, d, e, e);
  for (const k of [1, -1]) {
    q([0, 0.05, 0.1], [k * 0.034, 0.045, 0], [0, 0, 0]);
    q([0, 0.05, -0.1], [k * 0.034, 0.045, 0], [0, 0, 0]);
    q([k * 0.012, 0.03, 0.045], [k * 0.012, 0.03, -0.045], [0, 0.092, 0]);
  }
  b.pop();
}
/** a hat that has gone up as far as it goes. Its ribbon would rather not */
function hat(b: Builder, x: number, y: number, z: number, R: number, c: string, rb: string, seed: number, up: boolean) {
  b.push()
    .t(x, y, z)
    .ry(seed * 2.1)
    .rz(0.09 * Math.sin(seed * 3));
  b.use(cloth(), c);
  const top = 0.12;
  b.lathe(
    0,
    -top,
    0,
    [
      [0.001, 0.004],
      [0.085, 0.004],
      [R, -0.012],
      [R + 0.004, -0.002],
      [0.095, 0.016],
      [0.09, 0.07],
      [0.075, 0.112],
      [0.001, 0.12],
    ],
    22,
  );
  b.use(matt(), rb);
  b.cyl(0, -top + 0.014, 0, 0.0965, 0.0945, 0.026, 20);
  if (up)
    for (const k of [0, 1]) {
      b.use(loose(), rb);
      b.surf(1, 9, (u, v) => [
        (u - 0.5) * 0.022 + 0.05 * k * v,
        -top + 0.02 - 0.46 * v * (1 - 0.2 * k),
        -0.1 - 0.05 * Math.sin(v * 4 + seed + k) - 0.03 * v,
      ]);
    }
  b.pop();
}
/** what is on a shelf of W metres, from one end to the other: tins, packets, bottles. In the deep town there are gaps where something light stood */
function goods(b: Builder, W: number, hMax: number, seed: number, gaps: number) {
  const r = rng(seed * 71),
    C = ['#a83a2c', '#2f5a5a', '#d9a03a', '#4a5a34', '#6a3a4a', '#c8702c', '#d8ccb0', '#2f4a6a'];
  for (let x = -W / 2 + 0.05; x < W / 2 - 0.1;) {
    const k = r(),
      c = r.pick(C),
      n = r.i(2, 5);
    if (r() < gaps) {
      x += r.r(0.12, 0.34);
      continue;
    }
    if (k < 0.42) {
      const R = r.r(0.036, 0.052),
        h = r.r(0.1, 0.15);
      for (let i = 0; i < n && x < W / 2 - 0.1; i++, x += R * 2 + 0.008)
        for (let j = 0; j < (h * 2 < hMax && r() < 0.6 ? 2 : 1); j++) {
          b.use(shiny(), c);
          b.cyl(x + R, j * h, 0.02, R, R, h - 0.003, 9);
          b.use(shiny(), '#e8dcc0');
          b.cyl(x + R, j * h + h * 0.3, 0.02, R + 0.0012, R + 0.0012, h * 0.34, 9);
        }
    } else if (k < 0.78) {
      const w = r.r(0.07, 0.13),
        h = Math.min(hMax, r.r(0.16, 0.27));
      for (let i = 0; i < n && x < W / 2 - 0.1; i++, x += w + 0.006) {
        b.use(matt(), c);
        b.box(x + w / 2, 0, 0.01, w, h, 0.13);
        b.use(matt(), '#ece0c4');
        b.box(x + w / 2, h * 0.5, 0.0755, w * 0.74, h * 0.26, 0.002);
      }
    } else {
      for (let i = 0; i < n && x < W / 2 - 0.1; i++, x += 0.085) {
        b.use(shiny(), ['#6a4a2a', '#4a6a5a', '#7a8a8a'][r.i(0, 2)]);
        b.cyl(x + 0.036, 0, 0.02, 0.034, 0.034, 0.15, 9);
        b.cyl(x + 0.036, 0.15, 0.02, 0.034, 0.012, 0.04, 9);
        b.cyl(x + 0.036, 0.19, 0.02, 0.012, 0.012, 0.04, 7);
      }
    }
    x += r.r(0.015, 0.07);
  }
}
const barrel = (b: Builder, x: number, z: number, R: number, h: number, c: string) => {
  b.use(wood(), c);
  b.lathe(
    x,
    0,
    z,
    [
      [R * 0.86, 0],
      [R * 0.98, h * 0.28],
      [R, h * 0.5],
      [R * 0.98, h * 0.72],
      [R * 0.86, h],
      [R * 0.78, h],
      [R * 0.76, h * 0.72],
      [0.001, h * 0.7],
    ],
    18,
  );
  b.use(iron(), '#4a4640');
  for (const k of [0.1, 0.32, 0.7, 0.9]) {
    const q = R * (1.012 - 0.6 * (k - 0.5) ** 2 * 0.95);
    b.cyl(x, h * k - 0.014, z, q, q, 0.028, 18);
  }
};
/** cloth from a bolt: in the deep town it stands up out of it like smoke, and goes on along the ceiling */
function smoke(b: Builder, x: number, y: number, z: number, W: number, c: string, seed: number) {
  const up = H - 0.13 - y,
    over = 0.9 + 0.35 * Math.sin(seed * 2.3),
    R = 0.36,
    L = up - R + (PI / 2) * R + over;
  b.use(loose(), c);
  b.surf(7, 26, (u, v) => {
    const s = v * L,
      a = Math.max(0, Math.min(1, (s - (up - R)) / ((PI / 2) * R))),
      flatS = Math.max(0, s - (up - R) - (PI / 2) * R),
      wob = 0.1 * v * Math.sin(v * 5.4 + seed) + 0.035 * Math.sin(v * 13 + seed * 2 + u * 2.2),
      h = Math.min(s, up - R) + R * Math.sin((a * PI) / 2),
      f = R * (1 - Math.cos((a * PI) / 2)) + flatS;
    return [
      x + (u - 0.5) * W * (1 - 0.25 * smooth(0, 0.5, v)) + 0.12 * v * Math.sin(v * 3.1 + seed * 1.7),
      y + h + (a > 0.98 ? -0.03 * (1 + Math.sin(flatS * 6 + seed + u * 2)) : 0),
      z + f + wob * (1 - a) + 0.02 * Math.sin(u * 17 + v * 5),
    ];
  });
}
/** a stove with a belly, feet, a door and a long pipe */
function stove(b: Builder, x: number, z: number, hot: boolean) {
  b.push().t(x, 0, z);
  b.use(iron(), '#2f2d2a');
  b.lathe(
    0,
    0.16,
    0,
    [
      [0.001, 0],
      [0.23, 0],
      [0.25, 0.05],
      [0.21, 0.1],
      [0.27, 0.24],
      [0.3, 0.4],
      [0.27, 0.56],
      [0.2, 0.68],
      [0.24, 0.72],
      [0.25, 0.76],
      [0.2, 0.79],
      [0.001, 0.8],
    ],
    24,
  );
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + 0.4;
    b.bar(Math.sin(a) * 0.19, 0.2, Math.cos(a) * 0.19, Math.sin(a) * 0.27, 0, Math.cos(a) * 0.27, 0.022, 6);
  }
  b.cyl(0.04, 0.94, -0.06, 0.075, 0.075, H - 0.94, 14);
  b.cyl(0.04, 1.62, -0.06, 0.084, 0.084, 0.05, 14);
  b.cyl(0.04, H - 0.05, -0.06, 0.13, 0.13, 0.03, 16);
  b.box(0, 0.46, 0.285, 0.2, 0.2, 0.03, { r: 0.02 });
  b.use(iron(), '#8a8478');
  b.bar(-0.04, 0.56, 0.31, 0.05, 0.56, 0.33, 0.009, 5);
  b.use(mat(null, { rough: 0.9, key: 'oldmatt' }), '#6a5a48');
  b.box(0, 0, 0, 1.0, 0.022, 1.0);
  if (hot) {
    b.use(glow('#ff7a2a', 2.6), '#ffffff');
    for (let i = 0; i < 4; i++) b.box(-0.06 + i * 0.04, 0.49, 0.3015, 0.014, 0.075, 0.002);
  }
  // the coffee pot
  b.use(shiny(), '#3f6a78');
  b.push().t(-0.06, 0.95, 0.09);
  b.lathe(
    0,
    0,
    0,
    [
      [0.001, 0],
      [0.085, 0],
      [0.075, 0.1],
      [0.05, 0.17],
      [0.052, 0.18],
      [0.02, 0.2],
      [0.001, 0.215],
    ],
    16,
  );
  b.bar(-0.05, 0.06, 0.03, -0.13, 0.15, 0.07, 0.012, 6);
  b.tube(
    [
      [0.055, 0.15, -0.02],
      [0.11, 0.14, -0.045],
      [0.11, 0.07, -0.045],
      [0.075, 0.04, -0.03],
    ],
    0.007,
    5,
  );
  b.pop();
  b.solid(0, 0, 0, 0.62, 1.2, 0.62, { nocam: true });
  b.pop();
}
/** the till. Its bell has had wool put round it, like all the others */
function till(b: Builder) {
  b.use(brass(), '#b88a48');
  b.box(0, 0, 0, 0.44, 0.13, 0.42, { r: 0.012 });
  b.prism(
    [
      [-0.2, 0.13],
      [0.2, 0.13],
      [0.2, 0.3],
      [0.05, 0.42],
      [-0.06, 0.42],
      [-0.2, 0.18],
    ],
    -0.2,
    0.2,
  );
  b.use(shiny(), '#efe6d0');
  for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) b.cyl(-0.17 + r * 0.05, 0.205 + r * 0.048, -0.14 + i * 0.056, 0.014, 0.014, 0.014, 8);
  b.use(shiny(), '#1a1a18');
  b.box(0.0, 0.42, 0, 0.1, 0.11, 0.36);
  b.use(matt(), '#e8dcc0');
  for (const i of [-1, 0, 1]) b.box(-0.052, 0.44, i * 0.1, 0.002, 0.07, 0.07);
  b.use(brass(), '#d8b050');
  b.sphere(0.12, 0.45, 0.1, 0.034, 0.03, 0.034, 12, 7);
  b.use(matt(), RED);
  b.sphere(0.12, 0.45, 0.1, 0.037, 0.018, 0.037, 12, 5);
  b.bar(0.12, 0.45, 0.13, 0.14, 0.37, 0.15, 0.005, 4);
  b.use(wood(), '#6a4428');
  b.cyl(0.2, 0.16, 0.24, 0.012, 0.012, 0.12, 6);
}
function scale(b: Builder, snail: boolean) {
  b.use(paint_(), '#3f5a4a');
  b.box(0, 0, 0, 0.3, 0.05, 0.24, { r: 0.02 });
  b.cyl(0, 0.05, 0, 0.035, 0.025, 0.24, 12);
  b.push().t(0, 0.17, 0);
  b.use(paint_(), '#3f5a4a');
  b.push().rx(PI / 2);
  b.cyl(0, -0.03, 0, 0.1, 0.1, 0.06, 22);
  b.pop();
  pic(b, 'weigh', 0, 0, 0.032, 0.17, 0.17);
  b.push().ry(PI);
  pic(b, 'weigh', 0, 0, 0.032, 0.17, 0.17);
  b.pop();
  b.pop();
  b.use(brass(), '#c8a45a');
  b.lathe(
    0,
    0.29,
    0,
    [
      [0.001, 0],
      [0.09, 0.004],
      [0.15, 0.03],
      [0.145, 0.034],
      [0.088, 0.01],
      [0.001, 0.007],
    ],
    20,
  );
  if (!snail) return;
  b.use(shiny(), '#c8a878');
  b.push().t(0.02, 0.33, 0.01).ry(0.7);
  b.tube(
    Array.from({ length: 26 }, (_, i) => {
      const a = i * 0.55,
        R = 0.034 * (1 - i / 29);
      return [0.006 * (i / 26) * (i % 2 ? 1 : 1), R * Math.sin(a) + 0.012, R * Math.cos(a)];
    }),
    (t) => 0.0155 * (1 - 0.82 * t),
    7,
  );
  b.use(shiny(), '#8a7a62');
  b.sphere(0, -0.024, 0.01, 0.012, 0.009, 0.05, 9, 5);
  for (const s of [1, -1]) b.bar(s * 0.004, -0.018, 0.05, s * 0.012, 0.006, 0.068, 0.0022, 4);
  b.pop();
}

// ---------- the room
/** only where somebody can go in: `deep` and `hour`. `front` in street.ts builds the walls, the windows and the door */
export function halvorsen(T: Town) {
  const { w, v } = T;
  const r = inside(T, SHOPAT.x - 4.4, SHOPAT.z, 15, (b) => {
    home(b);
    shell(T, b);
    dry(T, b);
    post(T, b);
    back(T, b);
    middle(T, b);
    b.pop();
  });
  // the only daylight comes in by the door, and nothing stands there
  r.g.traverse((o) => (o.castShadow = false));
  board(T);
  // “open”, it says, and it is
  w.obj.storeD.snap(1.72);
  const d = v === 'deep',
    p = at(1.12, 2.36, -7.62),
    bulb = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 9), glow('#ffc070', 7)),
    h = halo('#ffb260', 1.1, 0.7);
  bulb.position.copy(p);
  h.position.copy(p);
  w.scene.add(bulb, h);
  w.light(p.x + 0.25, p.y - 0.05, p.z, d ? '#ffb464' : '#ffd090', d ? 9 : 10, 6.5, { mesh: bulb, halo: h, moths: false, tag: 'store' });
  // the light that everybody has. It leans toward the letters
  const q = at(2.2, 2.25, -3.3);
  w.light(q.x, q.y, q.z, d ? '#8ad8c4' : '#f8e6ba', d ? 12 : 13, 8.5);
  w.zone('store', [SHOPAT.x - 8.3, SHOPAT.z - 4.8, SHOPAT.x - 0.85, SHOPAT.z + 4.8], { y0: -1, y1: SHOPAT.y + H, surf: 'wood', exposure: 1.12 });
  // yaw as in the shop: 0 looks out of the door
  const m = (n: string, x: number, z: number, yaw: number) => {
    const a = at(x, 0, z);
    w.mark(n, a.x, a.z, yaw + PI / 2, SHOPAT.y);
  };
  m('storefront', 0, 0.7, PI);
  m('store', 0, -1.7, PI);
  m('pigeonholes', 3.5, CASE + 0.9, PI / 2);
  m('exchange', 1.3, -7.05, PI);
  m('counter', -2.4, -3.4, -PI / 2);
  // the stool that goes with the exchange, and four that were company
  const seat = (n: number, x: number, z: number, yaw: number, h: number, what: string) => {
    m('chair' + n, x + 0.42 * Math.sin(yaw), z + 0.42 * Math.cos(yaw), yaw);
    w.obj.chairs.push({ p: at(x, 0, z), yaw: yaw + PI / 2, what, h });
  };
  seat(8, 0.62, -7.0, 0.35, 0.62, 'operator’s stool');
  SEATS.forEach(([x, z, a], i) => seat(9 + i, x, z, a, 0.46, 'chair by the stove'));
  w.obj.store = {
    letters: at(4.3, hole(FIRST + 32)[1], CASE + hole(FIRST + 32)[0]),
    forward: at(4.6, 1.5, -6.0),
    stove: at(-0.95, 0.9, -4.1),
    scale: at(-3.2, 1.25, -3.05),
    hats: at(3.1, 2.7, -6.9),
  };
}
const SEATS: [x: number, z: number, yaw: number][] = [
  [-1.98, -3.72, 1.9],
  [-1.6, -5.05, 0.6],
  [-0.1, -4.95, -0.78],
  [-0.28, -3.12, -2.55],
];
function shell(T: Town, b: Builder) {
  const { wp, v } = T,
    z0 = -0.62,
    z1 = -8.3,
    zc = (z0 + z1) / 2,
    D = z0 - z1,
    pl = mat('damp', { bump: 0.3 }),
    pk = mat('plank'),
    wall = wp('#cfc9ac'),
    dado = wp('#5f7f6c');
  b.use(pk, wp('#a07e56'));
  b.box(0, -0.03, zc, 9.62, 0.03, D);
  b.solid(0, -1, zc, 9.62, 1, D, { nocam: true });
  b.use(pk, wp('#d2ccb4'));
  b.box(0, H, (z1 - 0.95) / 2, 9.62, 0.02, 7.36);
  // the backs of the show windows
  for (const s of [1, -1]) {
    b.use(pl, wall);
    b.box(s * 2.78, 0, -0.975, 4.06, H, 0.05);
    b.use(pk, dado);
    b.box(s * 2.78, 0, -1.005, 4.06, 0.98, 0.02);
    b.use(paint_(), T.trim);
    b.box(s * 2.78, 0.98, -1.01, 4.06, 0.05, 0.035);
  }
  for (const s of [1, -1]) {
    b.use(pl, wall);
    b.box(s * 4.79, 0, zc - 0.17, 0.03, H, 7.36);
    b.use(pk, dado);
    b.box(s * 4.77, 0, zc - 0.17, 0.02, 0.98, 7.36);
  }
  b.use(pl, wall);
  b.box(0, 0, -8.285, 9.6, H, 0.03);
  b.use(pk, dado);
  b.box(0, 0, -8.26, 9.6, 0.98, 0.02);
  b.use(paint_(), T.trim);
  b.box(0, 0.98, -8.25, 9.6, 0.05, 0.035);
  // the back room, where the rest of it is
  X.door_(b, -0.62, 0, -8.235, wp('#6a4a34'), { trim: T.trim, w: 0.84, h: 2.04 });
  pic(b, 'account', -0.62, 1.52, -8.175, 0.5, 0.12);
  if (v !== 'deep') return;
  tide(b, 1.62, 4.77, -1.05, 4.77, -2.0, -1, 0, 0.3);
  tide(b, 1.62, 4.77, -5.2, 4.77, -8.2, -1, 0, 0.3);
  tide(b, 1.62, 4.7, -8.268, -4.7, -8.268, 0, 1, 0.3);
  slope(b, 0, 4.76, -5.3, 4.76, -8.2, -1, 0, 0.2, 0.6, 3);
  slope(b, 0, 4.7, -8.25, 1.8, -8.25, 0, 1, 0.24, 0.7, 5);
  slope(b, 0, -1.2, -1.02, -4.7, -1.02, 0, -1, 0.2, 0.55, 8);
}
/** left: shelves to the ceiling, a counter, and a table with bolts of cloth at the far end */
function dry(T: Town, b: Builder) {
  const { wp, v } = T,
    d = v === 'deep',
    W = 5.6;
  b.push()
    .t(-4.76, 0, -4.05)
    .ry(PI / 2);
  b.use(wood(), wp('#8a5c34'));
  b.box(0, 0, 0.02, W, 2.72, 0.02);
  for (let i = 0; i <= 4; i++) b.box(-W / 2 + (W * i) / 4, 0, 0.18, 0.035, 2.72, 0.34);
  const ys = [0.62, 1.04, 1.44, 1.84, 2.24];
  for (const y of ys) b.box(0, y - 0.03, 0.18, W, 0.03, 0.35);
  b.box(0, 2.69, 0.19, W + 0.1, 0.05, 0.4);
  // bins for flour, sugar, beans, and whatever number four is
  for (let i = 0; i < 8; i++) {
    b.use(wood(), wp(i % 2 ? '#94663c' : '#8a5c34'));
    b.box(-W / 2 + (W * (i + 0.5)) / 8, 0.05, 0.2, W / 8 - 0.03, 0.52, 0.36, { r: 0.012 });
    b.use(brass(), '#c8a45a');
    b.box(-W / 2 + (W * (i + 0.5)) / 8, 0.44, 0.385, 0.1, 0.018, 0.016);
  }
  ys.forEach((y, j) =>
    [0, 1, 2, 3].forEach((i) => {
      b.push().t(-W / 2 + (W * (i + 0.5)) / 4, y, 0.17);
      goods(b, W / 4 - 0.05, 0.3, 3 + j * 4 + i, d ? 0.24 : 0.05);
      b.pop();
    }),
  );
  b.solid(0, 0, 0.18, W, 2.7, 0.38);
  b.pop();
  // the counter
  b.push()
    .t(-3.2, 0, -3.55)
    .ry(PI / 2);
  b.use(mat('plank'), wp('#4f7060'));
  b.box(0, 0, 0, 3.7, 0.92, 0.58);
  b.use(wood(), wp('#9a6a3e'));
  b.box(0, 0.92, 0, 3.8, 0.045, 0.7, { r: 0.012 });
  b.use(mat('plank'), wp('#63877a'));
  for (let i = 0; i < 5; i++) b.box(-1.48 + i * 0.74, 0.12, 0.293, 0.62, 0.68, 0.012);
  b.use(brass(), '#a8864a');
  b.bar(-1.8, 0.2, 0.42, 1.8, 0.2, 0.42, 0.018, 8);
  for (let i = 0; i < 4; i++) b.bar(-1.65 + i * 1.1, 0.2, 0.42, -1.65 + i * 1.1, 0.2, 0.28, 0.012, 6);
  b.solid(0, 0, 0, 3.8, 0.97, 0.68, { nocam: true });
  b.push()
    .t(-1.35, 0.965, -0.02)
    .ry(PI / 2);
  till(b);
  b.pop();
  b.push().t(-0.5, 0.965, 0);
  scale(b, d);
  b.pop();
  pic(b, 'stamps', -0.98, 1.075, 0.2, 0.26, 0.13);
  b.use(wood(), '#6a4428');
  b.box(-0.98, 0.965, 0.19, 0.27, 0.05, 0.015);
  // brown paper on a roll, and string
  b.use(iron(), '#3a3834');
  for (const s of [1, -1]) b.box(0.45 + s * 0.27, 0.965, -0.06, 0.02, 0.24, 0.12);
  b.use(matt(), '#b08a58');
  b.push()
    .t(0.45 - 0.25, 1.09, -0.06)
    .rz(-PI / 2);
  b.cyl(0, 0, 0, 0.09, 0.09, 0.5, 18);
  b.pop();
  b.box(0.45, 0.966, 0.1, 0.48, 0.002, 0.24);
  b.use(matt(), '#d8c8a0');
  b.lathe(0.86, 0.965, -0.08, [[0.03, 0], [0.05, 0.02], [0.045, 0.1], [0.015, 0.13], [0.001, 0.13]], 12); // prettier-ignore
  // jars of penny candy
  for (let i = 0; i < 4; i++) {
    b.push().t(1.12 + (i % 2) * 0.24, 0.965, -0.12 + Math.floor(i / 2) * 0.25);
    b.use(shiny(), ['#d86a5a', '#e8c86a', '#7ab08a', '#c8a4c8'][i]);
    b.cyl(0, 0.005, 0, 0.082, 0.082, d ? 0.09 + 0.03 * i : 0.17, 12);
    b.use(mat(null, { rough: 0.06, transparent: true, opacity: 0.3, env: 1.6, key: 'candyglass' }), '#dcece4');
    b.lathe(0, 0, 0, [[0.095, 0], [0.095, 0.2], [0.06, 0.24]], 14); // prettier-ignore
    b.use(brass(), '#c8a45a');
    b.cyl(0, 0.24, 0, 0.066, 0.06, 0.03, 12);
    b.pop();
  }
  // what people owe him
  b.push().t(0.02, 0.968, 0.06).ry(0.14);
  bent(b, 'slate', 12, (a, c) => [(a - 0.5) * 0.46, 0.014 * Math.abs(Math.sin(a * PI * 2)) + 0.004, (0.5 - c) * 0.24]);
  b.pop();
  b.pop();
  // cloth
  b.push().t(-3.05, 0, -7.72);
  b.use(wood(), wp('#8a5c34'));
  b.box(0, 0.74, 0, 2.5, 0.045, 0.74, { r: 0.01 });
  for (const sx of [1, -1]) for (const sz of [1, -1]) b.cyl(sx * 1.16, 0, sz * 0.3, 0.03, 0.038, 0.75, 9);
  b.box(0, 0.2, 0, 2.3, 0.025, 0.6);
  b.solid(0, 0, 0, 2.5, 0.8, 0.74, { nocam: true });
  const bolts: [string, number][] = [
    ['#a8402f', 0.62],
    ['#d8c8a4', 0.56],
    ['#3f5a6a', 0.66],
    ['#c8a45a', 0.58],
    ['#7a9a8a', 0.6],
    ['#8a4a5a', 0.55],
  ];
  bolts.forEach(([c, h], i) => {
    const x = -1.0 + i * 0.4;
    b.use(cloth(), c);
    b.push()
      .t(x, 0.785, -0.12)
      .rx(-0.12)
      .ry(0.06 * Math.sin(i * 3));
    b.box(0, 0, 0, 0.25, h, 0.095, { r: 0.035 });
    b.use(wood(), '#c8a878');
    b.box(0, h, 0, 0.17, 0.012, 0.02);
    b.pop();
    if (d) smoke(b, x, 0.785 + h * 0.5, -0.05, 0.24 + 0.04 * (i % 2), c, i * 1.9 + 1);
    else {
      b.use(cloth(), c);
      b.surf(4, 6, (a, k) => [x + (a - 0.5) * 0.24, 0.8 + (h - 0.02) * (1 - k) ** 1.5 * 0.9, -0.05 + 0.3 * k + 0.01 * Math.sin(a * 9)], {
        flip: true,
      });
    }
  });
  for (let i = 0; i < 4; i++) {
    b.use(cloth(), ['#c8b48a', '#5a6a4a', '#b8785a', '#8a94a0'][i]);
    b.box(-0.8 + i * 0.54, 0.225, 0, 0.46, 0.09, 0.4, { r: 0.03 });
    b.box(-0.78 + i * 0.54, 0.315, 0.01, 0.44, 0.08, 0.38, { r: 0.03 });
  }
  b.pop();
  // against the front wall: what is sold by weight
  for (const [x, z, s] of [
    [-3.9, -1.42, 1],
    [-3.35, -1.36, 0.92],
    [-3.62, -1.75, 0.96],
  ]) {
    b.use(cloth(), '#cfc0a0');
    b.sphere(x, 0.24 * s, z, 0.24 * s, 0.27 * s, 0.2 * s, 14, 9);
    b.lathe(x, 0.44 * s, z, [[0.09, 0], [0.035, 0.05], [0.07, 0.11], [0.05, 0.12]], 10); // prettier-ignore
  }
  b.solid(-3.62, 0, -1.5, 1.0, 0.6, 0.7, { nocam: true });
  barrel(b, -2.45, -1.42, 0.24, 0.5, wp('#9a6e42'));
  b.use(iron(), '#6a665c');
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4,
      R = 0.15 * Math.sqrt((i % 13) / 13);
    b.bar(-2.45 + Math.cos(a) * R, 0.352 + (i % 3) * 0.004, -1.42 + Math.sin(a) * R, -2.45 + Math.cos(a) * R + 0.05 * Math.cos(i * 5), 0.36, -1.42 + Math.sin(a) * R + 0.05 * Math.sin(i * 5), 0.003, 3); // prettier-ignore
  }
  b.solid(-2.45, 0, -1.42, 0.46, 0.5, 0.46, { nocam: true });
}
/** right: 214 holes, a desk with a pen on a string, and a list */
function post(T: Town, b: Builder) {
  const { wp, v } = T,
    d = v === 'deep',
    W = COLS * CW,
    dep = 0.27,
    dk = wp('#6a4226');
  b.push()
    .t(4.76, 0, CASE)
    .ry(-PI / 2);
  // drawers, for forms
  b.use(wood(), dk);
  b.box(0, 0, 0.21, W + 0.12, Y0 - 0.05, 0.42);
  b.box(0, Y0 - 0.05, 0.22, W + 0.2, 0.04, 0.47, { r: 0.01 });
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 3; j++) {
      b.use(wood(), wp(j % 2 ? '#7a4e2e' : '#744a2a'));
      b.box(-W / 2 + (W * (i + 0.5)) / 6, 0.08 + j * 0.24, 0.425, W / 6 - 0.03, 0.21, 0.014, { r: 0.006 });
      b.use(brass(), '#c8a45a');
      b.sphere(-W / 2 + (W * (i + 0.5)) / 6, 0.185 + j * 0.24, 0.442, 0.013, 0.013, 0.011, 8, 5);
    }
  b.solid(0, 0, 0.21, W + 0.2, 2.5, 0.44);
  // the case
  b.use(wood(), wp('#4a2e1a'));
  b.box(0, Y0, 0.012, W, ROWS * CH, 0.014);
  b.use(wood(), wp('#7a4e2c'));
  for (let i = 0; i <= COLS; i++) {
    const last = i === COLS - 1;
    b.box(-W / 2 + i * CW, Y0 + (last ? CH : 0), dep / 2 + 0.01, 0.011, ROWS * CH - (last ? CH : 0), dep);
  }
  for (let j = 0; j <= ROWS; j++) b.box(0, Y0 + j * CH - 0.006, dep / 2 + 0.01, W, 0.012, dep);
  b.use(wood(), dk);
  for (const s of [1, -1]) b.box(s * (W / 2 + 0.035), Y0 - 0.01, 0.15, 0.06, ROWS * CH + 0.06, 0.31);
  b.box(0, Y0 + ROWS * CH + 0.006, 0.155, W + 0.2, 0.07, 0.33);
  // the lips, with a label under every hole
  const face = dep + 0.02;
  b.use(wood(), wp('#8a5a34'));
  for (let j = 0; j < ROWS; j++) b.box(0, Y0 + j * CH - 0.016, face - 0.004, W, 0.032, 0.008);
  for (let i = 0; i < COLS * ROWS - 2; i++) {
    const [x, y] = hole(i);
    piece(b, 'holes', COLS, ROWS, i, x, y - CH / 2, face + 0.0012, 0.05, 0.03);
  }
  pic(b, 'unsure', W / 2 - CW, Y0, face + 0.0014, 0.12, 0.03);
  mail(b, d);
  pic(b, 'postoffice', 0, 2.72, 0.05, 2.7, 0.405);
  b.use(wood(), dk);
  b.box(0, 2.49, 0.02, 2.8, 0.46, 0.028);
  b.pop();
  // where one writes
  b.push()
    .t(4.76, 0, -6.0)
    .ry(-PI / 2);
  b.use(wood(), dk);
  b.box(0, 1.0, 0.2, 0.92, 0.035, 0.4);
  for (const s of [1, -1]) b.bar(s * 0.38, 1.0, 0.36, s * 0.38, 0.66, 0.03, 0.014, 6);
  b.use(shiny(), '#1c2030');
  b.cyl(0.3, 1.035, 0.1, 0.03, 0.026, 0.045, 12);
  b.use(matt(), '#7a2a24');
  b.bar(0.06, 1.045, 0.27, 0.2, 1.05, 0.2, 0.005, 6);
  b.use(matt(), '#d8c8a0');
  b.tube([[0.2, 1.05, 0.2], [0.33, 1.037, 0.24], [0.42, 1.04, 0.12], [0.43, 1.3, 0.01]], 0.0022, 4); // prettier-ignore
  pic(b, 'forward', 0, 1.56, 0.03, 0.46, 0.632);
  b.use(wood(), '#8a5c34');
  b.box(0, 1.225, 0.012, 0.5, 0.67, 0.018);
  pic(b, 'nails', 0.6, 1.42, 0.022, 0.26, 0.13);
  b.solid(0, 0.6, 0.2, 0.92, 0.45, 0.4, { nocam: true });
  b.pop();
  // the bag for the last truck. It is still full of nothing
  b.push().t(3.95, 0, -1.5).ry(-0.5);
  b.use(cloth(), '#c9b68c');
  const h = d ? 0.5 : 0.86;
  b.lathe(0, 0, 0, [[0.001, 0], [0.27, 0], [0.31, h * 0.2], [0.29, h * 0.7], [0.2, h * 0.92], [0.075, h], [0.12, h + 0.1], [0.09, h + 0.12]], 18); // prettier-ignore
  b.use(matt(), '#7a5a3a');
  b.cyl(0, h - 0.012, 0, 0.083, 0.083, 0.03, 12);
  bent(b, 'sack', 10, (a, k) => {
    const q = (a - 0.5) * 1.5,
      R = 0.314;
    return [Math.sin(q) * R, h * (0.36 + 0.24 * k), Math.cos(q) * R];
  });
  b.solid(0, 0, 0, 0.56, h, 0.56, { nocam: true });
  b.pop();
}
/** the middle of hole i, seen from the front of the case: x to the right */
const hole = (i: number): [number, number] => [(-COLS / 2 + 0.5 + (i % COLS)) * CW, Y0 + (ROWS - 0.5 - Math.floor(i / COLS)) * CH];
/** what lies in them. Boats that somebody has unfolded, read and folded up again, letters without a stamp, and nothing at all in 1963 */
function mail(b: Builder, d: boolean) {
  const r = rng(1951),
    PAPER = ['#f2ead4', '#e9dfc4', '#dfe6e2', '#f4e6d0', '#e6dcc8'],
    env = (i: number, k: string, dx: number, z: number, lean: number) => {
      const [x, y] = hole(i);
      b.push()
        .t(x + dx, y - CH / 2 + 0.008, z)
        .ry(0.12 * lean)
        .rx(-0.2);
      b.use(matt(), '#e9dfc4');
      b.box(0, 0, -0.003, 0.112, 0.075, 0.003);
      pic(b, k, 0, 0.0375, 0, 0.112, 0.075);
      b.pop();
    },
    ship = (i: number, dx: number, z: number, yaw: number) => {
      const [x, y] = hole(i);
      boat(b, x + dx, y - CH / 2 + 0.007, z, yaw, r.pick(PAPER), 0.98);
    };
  for (let k = 0; k < 34; k++) {
    const i = FIRST + k,
      year = 1952 + k;
    // nobody knew who to write to
    if (year === 1963 || year === 1984) continue;
    const n = Math.max(1, Math.round(3.4 - k * 0.07 + r.r(-1, 1)));
    for (let j = 0; j < n; j++) {
      if (r() < 0.62) ship(i, r.r(-0.035, 0.035), 0.2 - j * 0.07, r.r(-0.35, 0.35));
      else env(i, year === 1953 ? 'env1' : year === 1965 ? 'env3' : 'env2', r.r(-0.02, 0.02), 0.2 - j * 0.05, r.r(-1, 1));
    }
  }
  // 1984: one that has been opened, one that has only a name on it, and a boat
  const m = FIRST + 32,
    [x, y] = hole(m);
  b.push()
    .t(x - 0.034, y - CH / 2 + 0.006, 0.252)
    .ry(-0.12)
    .rx(-0.12);
  pic(b, 'toby', 0, 0.056, 0, 0.082, 0.108);
  b.pop();
  env(m, 'env0', 0.02, 0.15, 0.4);
  ship(m, 0.052, 0.215, 0.2);
  // the big one at the end is for whoever nobody was sure about
  for (let j = 0; j < 9; j++)
    boat(b, W2 - 0.29 + (j % 5) * 0.066, Y0 + 0.007 + Math.floor(j / 5) * 0.045, 0.2 - (j % 2) * 0.05, r.r(-0.5, 0.5), r.pick(PAPER), 0.95);
  if (!d) {
    // the day's post, for people who will not call for it
    for (let j = 0; j < 40; j++) {
      const i = r.i(0, 213);
      if (i >= FIRST && i < FIRST + 34) continue;
      env(i, 'env2', r.r(-0.015, 0.015), 0.19, r.r(-1, 1));
    }
  } else
    for (let j = 0; j < 16; j++) {
      const i = r.i(0, 213);
      if (i >= FIRST && i < FIRST + 34) continue;
      ship(i, r.r(-0.03, 0.03), 0.17, r.r(-0.6, 0.6));
    }
}
const W2 = (COLS * CW) / 2;
/** the back wall: a clock, the exchange, the map that goes with it, and where the hats were */
function back(T: Town, b: Builder) {
  const { wp, v } = T,
    d = v === 'deep';
  wallClock(b, [0.18, 1.62, -8.26, 0]);
  b.push().t(1.12, 0, -8.25);
  b.use(wood(), wp('#7a4a28'));
  b.box(0, 0, 0.2, 1.12, 0.8, 0.4, { r: 0.012 });
  b.box(0, 0.8, 0.125, 1.12, 0.88, 0.25);
  b.box(0, 1.68, 0.14, 1.22, 0.05, 0.31, { r: 0.012 });
  b.box(0, 1.73, 0.1, 0.9, 0.04, 0.2);
  // the shelf the cords stand in
  b.box(0, 0.8, 0.34, 1.12, 0.035, 0.34, { r: 0.01 });
  b.use(wood(), wp('#8a5a34'));
  for (const s of [1, -1]) b.box(s * 0.27, 0.12, 0.402, 0.46, 0.56, 0.012, { r: 0.01 });
  b.use(mat(null, { rough: 0.4, key: 'iblack' }), '#1c1a17');
  b.box(0, 0.96, 0.252, 1.02, 0.64, 0.008);
  for (let i = 0; i < 12; i++) {
    const [x, y] = jack(i);
    // behind the shutter
    b.use(matt(), '#0c0a08');
    b.box(x, y + 0.055, 0.258, 0.082, 0.062, 0.004);
    b.push()
      .t(x, y, 0.256)
      .rx(PI / 2);
    b.use(brass(), '#c8a45a');
    b.cyl(0, 0, 0, 0.019, 0.017, 0.012, 14);
    b.use(matt(), '#0a0806');
    b.cyl(0, 0.011, 0, 0.0085, 0.0085, 0.003, 10);
    b.pop();
    piece(b, 'plates', 3, 4, i, x, y - 0.045, 0.2585, 0.142, 0.036);
  }
  // cords, and the one that has been in its hole since 1955
  for (let i = 0; i < 5; i++) {
    const c = ['#5f7a4a', '#c8a45a', RED, '#3f5a6a', '#8a7a6a'][i],
      x = -0.36 + i * 0.13;
    b.use(matt(), c);
    b.cyl(x, 0.835, 0.36, 0.0125, 0.0125, 0.05, 9);
    b.use(brass(), '#d8b468');
    b.cyl(x, 0.885, 0.36, 0.0045, 0.0045, 0.032, 7);
    b.sphere(x, 0.919, 0.36, 0.0055, 0.0055, 0.0055, 7, 5);
  }
  const [tx0, ty0] = jack(TAKEN);
  b.use(matt(), '#6a6252');
  b.push()
    .t(tx0, ty0, 0.262)
    .rx(PI / 2);
  b.cyl(0, 0, 0, 0.0115, 0.0115, 0.05, 9);
  b.pop();
  b.tube([[tx0, ty0, 0.31], [tx0 + 0.02, ty0 - 0.03, 0.37], [tx0 + 0.05, ty0 - 0.2, 0.36], [0.4, 0.86, 0.39], [0.42, 0.835, 0.44]], 0.006, 6); // prettier-ignore
  b.tube([[0.42, 0.8, 0.46], [0.43, 0.6, 0.45], [0.45, 0.25, 0.44], [0.6, 0.012, 0.5], [0.72, 0.01, 0.7], [0.74, 0.01, 1.1]], 0.006, 6); // prettier-ignore
  // the headset on its hook
  b.push().t(-0.6, 1.36, 0.16);
  b.use(brass(), '#c8a45a');
  b.bar(0.04, 0.03, 0, -0.03, 0.03, 0, 0.006, 5);
  b.use(iron(), '#8a867a');
  b.tube(Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * PI; return [-0.03, 0.03 - 0.085 + 0.085 * Math.sin(a), 0.075 * Math.cos(a)]; }), 0.005, 5); // prettier-ignore
  b.use(mat(null, { rough: 0.4, key: 'iblack' }), '#1c1a17');
  for (const s of [1, -1]) {
    b.push()
      .t(-0.03, -0.07, s * 0.075)
      .rx((s * PI) / 2);
    b.cyl(0, -0.012, 0, 0.032, 0.03, 0.026, 14);
    b.pop();
  }
  b.pop();
  // the lamp over it
  b.use(brass(), '#b8924a');
  b.tube([[0, 1.76, 0.08], [0, 2.1, 0.06], [0, 2.42, 0.16], [0, 2.5, 0.36], [0, 2.46, 0.52]], 0.01, 7); // prettier-ignore
  b.use(shiny(), '#2f5a4a');
  b.lathe(0, 2.36, 0.62, [[0.15, 0], [0.13, 0.03], [0.05, 0.09], [0.03, 0.13], [0.001, 0.135]], 20); // prettier-ignore
  b.bar(0, 2.46, 0.52, 0, 2.48, 0.62, 0.01, 6);
  b.solid(0, 0, 0.2, 1.14, 1.75, 0.42);
  b.pop();
  // the map
  pic(b, 'lines', 2.16, 1.56, -8.225, 0.5, 1.13);
  b.use(wood(), wp('#6a4428'));
  b.box(2.16, 0.97, -8.25, 0.56, 1.19, 0.03);
  // the hat tree
  b.push().t(4.25, 0, -7.7);
  b.use(wood(), wp('#6a4024'));
  b.cyl(0, 0, 0, 0.02, 0.026, 1.8, 10);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU;
    b.bar(0, 0.2, 0, Math.sin(a) * 0.26, 0, Math.cos(a) * 0.26, 0.016, 6);
  }
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4,
      y = 1.76 - Math.floor(i / 3) * 0.24;
    b.bar(0, y - 0.08, 0, Math.sin(a) * 0.17, y, Math.cos(a) * 0.17, 0.009, 5);
  }
  b.solid(0, 0, 0, 0.4, 1.7, 0.4, { nocam: true });
  b.pop();
  const HATS: [R: number, c: string, rb: string, x: number, z: number][] = [
    [0.2, '#d8bc84', '#a8402f', 3.9, -7.35],
    [0.165, '#3a3442', '#c8a45a', 3.25, -7.72],
    [0.22, '#e0cc9c', '#3f5a6a', 3.3, -6.85],
    [0.17, '#7a3a34', '#e0d0a8', 4.3, -6.55],
    [0.19, '#dcc48c', '#4a6a4a', 2.62, -6.3],
    [0.16, '#4a5a4a', '#d8b46a', 3.72, -5.95],
    [0.21, '#d4b478', '#7a3a4a', 2.2, -7.25],
    [0.175, '#5a4636', '#a8402f', 1.75, -5.7],
  ];
  HATS.forEach(([R, c, rb, x, z], i) => {
    if (d) return hat(b, x, H - 0.004, z, R, c, rb, i + 1, true);
    const a = i * 2.4,
      y = 1.76 - Math.floor(i / 3) * 0.24;
    hat(b, 4.25 + Math.sin(a) * 0.18, y + 0.09, -7.7 + Math.cos(a) * 0.18, R * 0.9, c, rb, i + 1, false);
  });
}
/** where the hole for a plug is on the face of the exchange, from its middle */
const jack = (i: number): [number, number] => [((i % 6) - 2.5) * 0.162, 1.4 - Math.floor(i / 6) * 0.29];
/** the shutters tremble, the crank goes round when a line rings */
function board(T: Town) {
  const { w } = T,
    x = exchange(w, at(1.12, 1.3, -7.95)),
    m = new THREE.InstancedMesh(new THREE.BoxGeometry(0.078, 0.058, 0.004).translate(0, 0.029, 0), mat(null, { rough: 0.3, metal: 0.9 }), 12),
    o = new THREE.Object3D(),
    c = new THREE.Color('#d8b050');
  const base = at(1.12, 0, -8.25);
  const set = (t: number) => {
    for (let i = 0; i < 12; i++) {
      const [jx, jy] = jack(i),
        k = x.near[i];
      o.position.set(base.x + 0.2645, base.y + jy + 0.057, base.z - jx);
      o.rotation.set(0, PI / 2, 0);
      o.rotateX(0.05 + 0.13 * k * Math.abs(Math.sin(t * 43 + i * 2)));
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, c);
    }
    m.instanceMatrix.needsUpdate = true;
  };
  // the material wants a colour for every corner
  m.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Array(m.geometry.attributes.position.count * 3).fill(1), 3));
  set(0);
  w.scene.add(m);
  const p = at(1.12 + 0.56, 0.62, -8.02),
    cr = mover(T, p.x, p.y, p.z, (b) => {
      b.use(brass(), '#c8a45a');
      b.bar(0, 0, 0, 0, 0, -0.05, 0.012, 8);
      b.bar(0, 0, -0.045, 0, 0.11, -0.045, 0.009, 7);
      b.use(wood(), '#5a3a22');
      b.bar(0, 0.11, -0.045, 0, 0.11, -0.115, 0.016, 9);
    });
  let a = 0.6,
    rat = 0,
    tick = 0;
  w.ups.push((dt, t) => {
    const e = E.cam.position;
    if (Math.hypot(e.x - p.x, e.z - p.z) > 12) return;
    if (x.on >= 0 && x.t < 0.9) a += dt * 9;
    cr.rotation.z = a;
    set(t);
    // when one of them trembles hard enough it can be heard
    let k = 0;
    for (let i = 0; i < 12; i++) if (i !== TAKEN && i !== x.on) k = Math.max(k, x.near[i]);
    rat = damp(rat, k, 3, dt);
    tick -= dt;
    if (rat > 0.25 && tick <= 0) {
      tick = 0.09 + 0.12 * Math.random();
      A.sfx('button', { p: x.p, v: 0.04 + 0.12 * rat, r: 1.9 + 0.5 * Math.random() });
    }
  });
}
/** a stove, four chairs, and what has gone up from here */
function middle(T: Town, b: Builder) {
  const { wp, v } = T,
    d = v === 'deep',
    c = ['#8a5a34', '#6a4a30', '#9a6a3e', '#5f4a3a'];
  stove(b, -0.95, -4.1, !d);
  SEATS.forEach(([x, z, a], i) => {
    thing(b, 'chair', x, 0, z, a, 0, wp(c[i]));
    b.push().t(x, 0, z).ry(a);
    b.solid(0, 0, 0, 0.4, 0.9, 0.4, { nocam: true });
    if (i === 1) {
      // somebody has kept this one warm
      b.use(cloth(), '#7a3a34');
      b.box(0, 0.476, 0, 0.36, 0.045, 0.34, { r: 0.02 });
    }
    b.pop();
  });
  // the stool
  b.push().t(0.62, 0, -7.0).ry(0.35);
  b.use(wood(), wp('#7a4e2c'));
  b.cyl(0, 0.6, 0, 0.165, 0.175, 0.035, 20);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + PI / 4;
    b.bar(Math.sin(a) * 0.11, 0.6, Math.cos(a) * 0.11, Math.sin(a) * 0.2, 0, Math.cos(a) * 0.2, 0.014, 7);
  }
  b.use(iron(), '#6a665c');
  b.tube(
    Array.from({ length: 17 }, (_, i) => [0.168 * Math.sin((i / 16) * TAU), 0.24, 0.168 * Math.cos((i / 16) * TAU)]),
    0.007,
    5,
    false,
  );
  b.solid(0, 0, 0, 0.36, 0.62, 0.36, { nocam: true });
  b.pop();
  // the barrel by the door
  barrel(b, 1.75, -1.4, 0.27, 0.68, wp('#8a6238'));
  b.solid(1.75, 0, -1.4, 0.5, 0.7, 0.5, { nocam: true });
  const r = rng(77);
  if (d) {
    // everything with a handle has gone up, and lies under the ceiling with its feet together
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + 0.2,
        cx = 0.35 + 0.05 * Math.sin(i * 5),
        cz = -2.75 + 0.05 * Math.cos(i * 7);
      b.push()
        .t(cx + Math.sin(a) * 1.62, H - 0.062 - (i % 2) * 0.012, cz + Math.cos(a) * 1.5)
        .ry(a + PI + r.r(-0.07, 0.07))
        .rx(PI / 2);
      if (i % 3 === 2) {
        b.use(wood(), '#c8a46c');
        b.bar(0, 0, 0, 0, 0.84, 0.02, 0.016, 7);
        b.sphere(0, 0.86, 0.02, 0.02, 0.03, 0.02, 8, 6);
      } else besom(b, 1.3);
      b.pop();
    }
    // baskets, as they were stacked, more or less
    [
      [-1.9, -1.75, 0.4, '#a8402f'],
      [-2.45, -2.15, 1.3, '#d8c8a4'],
      [-1.98, -2.36, 2.2, '#3f5a6a'],
    ].forEach(([x, z, a, c], i) => thing(b, 'basket', x as number, H - 0.29 - 0.03 * i, z as number, a as number, 0.07 * (i - 1), c as string));
  } else {
    for (let i = 0; i < 4; i++) {
      b.push()
        .t(1.75 + 0.12 * Math.sin(i * 1.7), 0.42 + 1.32, -1.4 + 0.12 * Math.cos(i * 1.7))
        .ry(i * 1.9)
        .rx(PI + 0.09);
      besom(b, 1.32);
      b.pop();
    }
    b.push().t(2.4, 0.263, -1.38).ry(0.4);
    pail(b);
    b.pop();
  }
}
/** the middle of the mouth of hole i, 0 to 213, in the world. Out of it is +z */
export const letterbox = (i: number) => {
  const [x, y] = hole(i);
  return at(4.76 - 0.29, y, CASE + x);
};
/** the middle of all of them */
export const letterboxes = () => at(4.76 - 0.29, Y0 + (ROWS / 2) * CH, CASE);
