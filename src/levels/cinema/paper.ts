// Everything in the two houses that is painted, printed or pencilled: the carpet, the walls, ten films that were never made, thirty-five years of
// programmes and the names of the people who showed them.
import * as THREE from 'three';
import { canvasTex } from '../../gfx/textures';
import { canvas, fbm, lerp, noise2, PI, rng, smooth, TAU } from '../../core/util';
import { age, F, fit, paint } from '../../kit/signs';
type G = CanvasRenderingContext2D;
/** paint in long strokes that follow a line, two or three colours deep, the way a sign painter fills a wall */
function strokes(
  g: G,
  n: number,
  seed: number,
  f: (r: ReturnType<typeof rng>) => [x: number, y: number, len: number, w: number, tilt: number, c: string],
) {
  const r = rng(seed);
  g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const [x, y, l, w, a, c] = f(r);
    g.strokeStyle = c;
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + (l / 2) * Math.cos(a), y + (l / 2) * Math.sin(a) - l * 0.03, x + l * Math.cos(a), y + l * Math.sin(a));
    g.stroke();
  }
}
const poly = (g: G, p: number[][], c?: string | CanvasGradient) => {
  if (c) g.fillStyle = c;
  g.beginPath();
  p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fill();
};
const disc = (g: G, x: number, y: number, r: number, c: string | CanvasGradient, ry = r, rot = 0) => {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, Math.max(0, r), Math.max(0, ry), rot, 0, TAU);
  g.fill();
};
const down = (g: G, x: number, y: number, w: number, h: number, ...c: string[]) => {
  const q = g.createLinearGradient(0, y, 0, y + h);
  c.forEach((k, i) => q.addColorStop(i / (c.length - 1), k));
  g.fillStyle = q;
  g.fillRect(x, y, w, h);
};
// ---------------------------------------------------------------- the carpet
/** ordered from a catalogue by number. Horns, and what comes out of them */
export const carpetTex = () => {
  const t = paint('cincarpet', 512, 512, (g, W, H) => {
    g.fillStyle = '#3d1a33';
    g.fillRect(0, 0, W, H);
    const wrap = (x: number, y: number, f: () => void) => {
      for (const i of [-1, 0, 1])
        for (const j of [-1, 0, 1]) {
          g.save();
          g.translate(x + i * W, y + j * H);
          f();
          g.restore();
        }
    };
    /* rings of noise, spreading */
    for (const [x, y, c] of [
      [128, 150, '#7c2a45'],
      [384, 406, '#7c2a45'],
    ] as const)
      wrap(x, y, () => {
        for (let i = 5; i > 0; i--) {
          g.strokeStyle = i % 2 ? c : '#a8492f';
          g.lineWidth = 9;
          g.beginPath();
          g.arc(60, -30, 26 + i * 25, -1.15, 0.55);
          g.stroke();
        }
      });
    const horn = (a: number, c: string, d: string) => {
      g.rotate(a);
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(-92, 26);
      g.bezierCurveTo(-60, 40, -10, 18, 44, -44);
      g.lineTo(74, 26);
      g.bezierCurveTo(10, 34, -40, 62, -96, 44);
      g.fill();
      g.strokeStyle = c;
      g.lineWidth = 10;
      g.beginPath();
      g.arc(-64, 14, 24, 0.6, 5.2);
      g.stroke();
      g.fillStyle = d;
      g.beginPath();
      g.ellipse(60, -9, 38, 13, 1.16, 0, TAU);
      g.fill();
      g.fillStyle = '#e8c06a';
      for (const k of [-46, -28, -10]) {
        g.beginPath();
        g.arc(k, 16 - k * 0.05, 5.5, 0, TAU);
        g.fill();
      }
    };
    wrap(128, 150, () => horn(-0.35, '#d9822b', '#f0b355'));
    wrap(384, 406, () => horn(-0.35, '#2f8a82', '#7cc2ac'));
    /* what is left over: stars, commas and one very small bird */
    const r = rng(14);
    for (let i = 0; i < 26; i++) {
      const x = r() * W,
        y = r() * H,
        q = r.r(3, 7);
      wrap(x, y, () => {
        g.rotate(r.r(0, 0));
        g.fillStyle = i % 3 ? '#caa053' : '#2f8a82';
        for (let k = 0; k < 4; k++) {
          g.rotate(PI / 4);
          g.fillRect(-q, -1.3, q * 2, 2.6);
        }
      });
    }
    /* wool */
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(255,240,220,.05)' : 'rgba(10,0,10,.10)';
      g.fillRect(r() * W, r() * H, 2, r.r(2, 5));
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};
// ---------------------------------------------------------------- over the stage
/** two loons, neck to neck, and the strings between them */
export const crestTex = () =>
  paint('cincrest', 512, 512, (g) => {
    g.clearRect(0, 0, 512, 512);
    g.translate(256, 262);
    const gold = g.createLinearGradient(0, -230, 0, 220);
    gold.addColorStop(0, '#f3d68e');
    gold.addColorStop(0.55, '#c8963c');
    gold.addColorStop(1, '#8a5f22');
    /* rays */
    for (let i = 0; i < 15; i++) {
      g.save();
      g.rotate(((i - 7) / 7) * 1.45);
      poly(
        g,
        [
          [-9, -120],
          [9, -120],
          [4, i % 2 ? -214 : -238],
          [-4, i % 2 ? -214 : -238],
        ],
        gold,
      );
      g.restore();
    }
    disc(g, 0, 10, 168, '#6f2f28');
    g.strokeStyle = gold;
    g.lineWidth = 12;
    g.beginPath();
    g.arc(0, 10, 166, 0, TAU);
    g.stroke();
    /* strings */
    g.lineWidth = 3.4;
    for (let i = -3; i <= 3; i++) {
      g.beginPath();
      g.moveTo(i * 13, -96 + Math.abs(i) * 5);
      g.lineTo(i * 9, 118);
      g.stroke();
    }
    for (const s of [1, -1]) {
      g.save();
      g.scale(s, 1);
      g.fillStyle = '#1d2426';
      g.strokeStyle = gold;
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(8, 128);
      g.bezierCurveTo(98, 132, 128, 62, 92, 10);
      g.bezierCurveTo(70, -28, 66, -58, 78, -86);
      g.bezierCurveTo(84, -122, 34, -128, 30, -96);
      g.lineTo(4, -88);
      g.lineTo(32, -78);
      g.bezierCurveTo(36, -44, 30, -14, 54, 26);
      g.bezierCurveTo(76, 66, 46, 100, 8, 104);
      g.closePath();
      g.fill();
      g.stroke();
      disc(g, 50, -98, 6.5, '#c23b26');
      disc(g, 50, -98, 2.4, '#120c0a');
      /* the necklace, and the squares on the back */
      g.fillStyle = '#efe6cf';
      for (let i = 0; i < 6; i++) g.fillRect(49 + i * 5, -44 + i * 1.4, 2.6, 15);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) g.fillRect(74 + j * 11 - i * 3, 36 + i * 15, 6, 8);
      g.restore();
    }
    g.fillStyle = gold;
    g.fillRect(-78, 120, 156, 15);
    g.fillRect(-52, 135, 104, 10);
  });
// ---------------------------------------------------------------- the valley
const HILL = (x: number, k: number) => fbm(x * 0.0021 * (1 + k * 0.6) + k * 9.1, k * 3.7, 4);
/** the valley as it was, painted 1933 for the picture house below. `side` 0 is the left-hand wall, 1 the right-hand one.
 *  The one in the Vista was painted over in 1952 with what had become of the valley, and the first picture is coming through */
export const muralTex = (side: 0 | 1, below: boolean) =>
  paint('mural' + side + below, 1024, 452, (g, W, H) => {
    const X = (x: number) => x + side * 1400,
      ry = (x: number) => 292 + 34 * Math.sin(X(x) * 0.0052 + 0.6) + (side ? 40 : -10) * (x / W - 0.5);
    down(g, 0, 0, W, 210, '#7fa3ab', '#c9cdb0', '#ecd09a');
    strokes(g, 520, 11 + side, (r) => {
      const y = r() * 200;
      return [r() * W, y, r.r(40, 150), r.r(3, 9), r.r(-0.05, 0.05), `rgba(${y < 90 ? '156,186,186' : '240,216,168'},${r.r(0.08, 0.3)})`];
    });
    /* hills, back to front, the maples turning */
    const COL = [
      ['#7d9a97', '#8fa99f'],
      ['#8b7f5c', '#a88d57'],
      ['#a8602f', '#c4823a'],
      ['#6f6b34', '#8d8142'],
    ];
    COL.forEach(([a, b], k) => {
      const y = (x: number) => 118 + k * 36 + (0.5 - HILL(X(x), k)) * (110 - k * 14);
      g.fillStyle = a;
      g.beginPath();
      g.moveTo(0, H);
      for (let x = 0; x <= W; x += 8) g.lineTo(x, y(x));
      g.lineTo(W, H);
      g.fill();
      strokes(g, 460, 20 + k + side * 7, (r) => {
        const x = r() * W;
        return [x, y(x) + 6 + r.r(0, 46), r.r(6, 26), r.r(3, 8), r.r(-0.5, 0.5), r() < 0.5 ? a : b];
      });
    });
    /* fields */
    down(g, 0, 262, W, H - 262, '#a39a4c', '#857a38', '#5f5a2c');
    strokes(g, 900, 31 + side, (r) => {
      const y = 262 + r() * 190;
      return [
        r() * W,
        y,
        r.r(20, 90) * (0.4 + (y - 262) / 160),
        r.r(2, 6),
        r.r(-0.08, 0.08),
        r.pick(['#b8a856', '#8f8a40', '#c79a4a', '#767034', '#d2bd6c']),
      ];
    });
    /* the river: it comes in on one wall and goes out on the other, behind the screen */
    g.lineCap = 'butt';
    for (const [w, c] of [
      [50, '#5f6a3a'],
      [42, '#4d7f86'],
      [30, '#6f9fa0'],
      [10, '#a9c9bf'],
    ] as const) {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.beginPath();
      for (let x = -10; x <= W + 10; x += 12) g.lineTo(x, ry(x) + (w < 12 ? -6 : 0));
      g.stroke();
    }
    const house = (x: number, y: number, s: number, wall: string, roof: string) => {
      g.save();
      g.translate(x, y);
      g.scale(s, s);
      g.fillStyle = 'rgba(50,40,20,.35)';
      g.fillRect(-13, 0, 44, 5);
      g.fillStyle = wall;
      g.fillRect(-14, -18, 28, 19);
      g.fillStyle = 'rgba(40,30,20,.28)';
      g.fillRect(4, -18, 10, 19);
      poly(
        g,
        [
          [-17, -17],
          [0, -32],
          [17, -17],
        ],
        roof,
      );
      g.fillStyle = '#4a3a2c';
      g.fillRect(-3, -10, 6, 11);
      g.fillStyle = '#f3d68e';
      g.fillRect(-11, -12, 5, 5);
      g.restore();
    };
    const r = rng(77 + side);
    const steeple = (x: number, y: number, s: number) => {
      g.save();
      g.translate(x, y);
      g.scale(s, s);
      g.fillStyle = '#efe8d6';
      g.fillRect(-18, -34, 36, 36);
      poly(
        g,
        [
          [-21, -33],
          [0, -52],
          [21, -33],
        ],
        '#5a4a44',
      );
      g.fillStyle = '#efe8d6';
      g.fillRect(-9, -74, 18, 40);
      poly(
        g,
        [
          [-11, -73],
          [0, -112],
          [11, -73],
        ],
        '#5a4a44',
      );
      disc(g, 0, -58, 5, '#3a2f2a');
      g.fillStyle = '#3a2f2a';
      g.fillRect(-5, -14, 10, 16);
      g.restore();
    };
    if (!side) {
      /* the town, and everybody could have shown you their own roof */
      const T = [
        [430, 262, 1.0],
        [474, 252, 0.9],
        [520, 268, 1.05],
        [700, 262, 1.0],
        [742, 250, 0.86],
        [784, 270, 1.1],
        [836, 256, 0.92],
        [660, 276, 1.2],
        [560, 250, 0.85],
        [890, 272, 1.05],
      ];
      for (const [x, y, s] of T)
        house(x, y, s, r.pick(['#e8dcc0', '#c9a87c', '#a9b8a8', '#b06a4a', '#d8c48a']), r.pick(['#6a3428', '#4a4a4c', '#5a4030']));
      steeple(606, 268, 1.12);
      /* washing on a line, a road, somebody on it */
      g.strokeStyle = '#d8c08a';
      g.lineWidth = 13;
      g.beginPath();
      g.moveTo(230, H + 10);
      g.quadraticCurveTo(300, 352, 520, 292);
      g.stroke();
      g.lineWidth = 2;
      g.strokeStyle = '#4a3a2c';
      g.beginPath();
      g.moveTo(690, 312);
      g.quadraticCurveTo(740, 322, 790, 310);
      g.stroke();
      ['#efe8d6', '#b06a4a', '#efe8d6', '#7f9aa0', '#d8b45c'].forEach((c, i) => {
        g.fillStyle = c;
        g.fillRect(700 + i * 17, 316, 12, 16 + (i % 2) * 5);
      });
    } else {
      /* down the valley: the mill, a barn, an orchard, and geese on their way */
      house(210, 268, 1.7, '#9a4a34', '#3f3a38');
      house(330, 262, 0.9, '#e8dcc0', '#6a3428');
      house(760, 276, 1.3, '#c9a87c', '#4a4a4c');
      g.strokeStyle = '#4a3a2c';
      g.lineWidth = 3;
      disc(g, 250, 282, 19, '#5a4030');
      disc(g, 250, 282, 14, '#8a9a7a');
      for (let i = 0; i < 6; i++) {
        g.beginPath();
        g.moveTo(250, 282);
        g.lineTo(250 + 18 * Math.cos((i * PI) / 3), 282 + 18 * Math.sin((i * PI) / 3));
        g.stroke();
      }
      for (let i = 0; i < 5; i++)
        for (let j = 0; j < 7; j++) {
          const x = 470 + j * 36 + i * 13,
            y = 338 + i * 21,
            s = 7 + i * 1.8;
          g.fillStyle = '#4a3a24';
          g.fillRect(x - 1, y, 3, s * 1.3);
          disc(g, x, y - s * 0.4, s, '#5f6f30');
          for (let k = 0; k < 4; k++) disc(g, x + r.r(-s, s) * 0.7, y - s * 0.4 + r.r(-s, s) * 0.7, 1.7, '#c23b26');
        }
      g.strokeStyle = '#2f2f2c';
      g.lineWidth = 3.4;
      for (let i = 0; i < 9; i++) {
        const q = i - 4,
          x = 640 + Math.abs(q) * 24 + (q > 0 ? 6 : 0),
          y = 62 + q * 11;
        g.beginPath();
        g.moveTo(x - 9, y - 5);
        g.quadraticCurveTo(x - 3, y - 4, x, y + 2);
        g.quadraticCurveTo(x + 4, y - 5, x + 11, y - 6);
        g.stroke();
      }
    }
    /* trees along the water */
    strokes(g, 210, 61 + side, (q) => {
      const x = q() * W;
      return [x, ry(x) + q.pick([-27, 30]) - q() * 8, q.r(2, 6), q.r(6, 14), 1.5, q.pick(['#4a5a2c', '#6f6b2c', '#b8702c', '#8f4a24'])];
    });
    if (!below) {
      /* 1952: one coat, which is what the county paid for */
      const lake = (x: number) => 206 + 5 * Math.sin(x * 0.013 + side * 2) + 3 * noise2(x * 0.03, 4);
      const q = g.createLinearGradient(0, 200, 0, H);
      q.addColorStop(0, 'rgba(122,164,176,.90)');
      q.addColorStop(0.35, 'rgba(66,118,140,.88)');
      q.addColorStop(1, 'rgba(32,72,98,.94)');
      g.fillStyle = q;
      g.beginPath();
      g.moveTo(0, H);
      for (let x = 0; x <= W; x += 6) g.lineTo(x, lake(x));
      g.lineTo(W, H);
      g.fill();
      /* thin places, where the first painting is coming back: more every winter */
      strokes(g, 420, 91 + side, (p) => {
        const x = p() * W,
          y = lerp(214, H, p());
        return [x, y, p.r(30, 130), p.r(2, 5), p.r(-0.03, 0.03), p.pick(['rgba(176,212,216,.22)', 'rgba(30,72,96,.30)', 'rgba(120,170,184,.20)'])];
      });
      if (!side) {
        g.save();
        g.globalAlpha = 0.5;
        steeple(606, 268, 1.12);
        g.globalAlpha = 0.34;
        for (const [x, y, s] of [
          [520, 268, 1.05],
          [660, 276, 1.2],
          [784, 270, 1.1],
          [474, 252, 0.9],
        ])
          house(x, y, s, '#d8c48a', '#6a3428');
        g.restore();
        /* the crack in the coat over the steeple */
        g.strokeStyle = 'rgba(240,226,190,.5)';
        g.lineWidth = 1.4;
        for (let k = 0; k < 5; k++) {
          let x = 596 + k * 7,
            y = 196 + k * 9;
          g.beginPath();
          g.moveTo(x, y);
          for (let i = 0; i < 7; i++) g.lineTo((x += r.r(-9, 11)), (y += r.r(3, 14)));
          g.stroke();
        }
      } else {
        g.save();
        g.globalAlpha = 0.3;
        house(210, 268, 1.7, '#9a4a34', '#3f3a38');
        g.restore();
      }
      /* and a boat, so that people would like it */
      const bx = side ? 600 : 250,
        by = side ? 262 : 300;
      g.fillStyle = 'rgba(20,50,70,.5)';
      g.fillRect(bx - 34, by + 4, 78, 5);
      poly(
        g,
        [
          [bx - 34, by - 6],
          [bx + 36, by - 6],
          [bx + 24, by + 7],
          [bx - 26, by + 7],
        ],
        '#a03c28',
      );
      poly(
        g,
        [
          [bx + 2, by - 74],
          [bx + 40, by - 11],
          [bx + 2, by - 11],
        ],
        '#f2e8cf',
      );
      poly(
        g,
        [
          [bx - 2, by - 64],
          [bx - 2, by - 11],
          [bx - 28, by - 11],
        ],
        '#e2d2a8',
      );
    }
    /* canvas, varnish, cigarettes */
    const v = rng(5);
    for (let i = 0; i < 5200; i++) {
      g.fillStyle = v() < 0.5 ? 'rgba(255,240,210,.045)' : 'rgba(30,18,6,.06)';
      g.fillRect(v() * W, v() * H, v.r(1, 3), v.r(1, 3));
    }
    g.fillStyle = 'rgba(96,58,16,.13)';
    g.fillRect(0, 0, W, H);
    age(g, W, H, 1.2, 8 + side);
  });
// ---------------------------------------------------------------- the booth
/** somebody's hand, in pencil. Everybody leans another way */
function pencil(g: G, t: string, x: number, y: number, px: number, k: { lean?: number; rot?: number; c?: string; font?: string; wt?: number } = {}) {
  g.save();
  g.translate(x, y);
  g.rotate(k.rot ?? 0);
  g.transform(1, 0, k.lean ?? -0.12, 1, 0, 0);
  g.font = `${k.wt ?? 400} ${px}px ${k.font || F.mk}`;
  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';
  /* a pencil presses a groove into soft wood, and the groove catches the light */
  g.fillStyle = 'rgba(255,226,170,.28)';
  g.fillText(t, 0.8, 1);
  g.fillStyle = k.c || 'rgba(46,38,34,.86)';
  g.fillText(t, 0, 0);
  g.restore();
}
/** what can be read on the wall of names from where you stand: size, line, and how it leans */
const LOUD: [string, number, number][] = [
  ['Reino N. 1933-51', 27, -0.14],
  ['Reino N. 1952-60', 27, -0.14],
  ['(new town, same Reino)', 20, -0.14],
  ['T. Ruiz 1952 -', 34, 0.02],
  ['Rosa R. 1964', 23, -0.24],
  ['ALWAYS hot in here', 21, 0],
  ['Tino R. 1986', 19, 0.1],
  ['Marisol R. HELPED (6)', 24, 0.06],
  ['Mr. Ormsby, manager. One evening. Never again.', 17, -0.2],
  ['E. Calloway 1946, thunder and bells', 18, -0.18],
  ['W. Tunstall, Sept 1952. Most instructive.', 15, -0.3],
  ['J. Beaudry, for the warm, winter 55', 17, 0.05],
  ['Wally Pelto 1949. Going to get my own.', 19, -0.08],
  ['Tina P. (9) saw how', 20, 0.12],
  ['Reel 3 before reel 2. Nobody noticed.', 16, -0.22],
  ['I love Aune', 22, -0.1],
  ['Aune is married. R.N.', 14, -0.14],
  ['Bert T. & a broken toe', 17, 0.04],
  ['Arvid 1939 1940 1941', 18, -0.16],
  ['Lempi A. won a bet', 18, -0.26],
  ['Helmi A. lost it', 18, 0.14],
  ['Gus F. slept here', 19, 0],
  ['nobody touch the big wheel', 16, -0.1],
  ['Swede. Too tall for it.', 20, 0.08],
];
const SOFT =
  'Emil S. 34|Toivo M.|Ed Kivela|Alma K. 1937|O. Laine|Urho|Bessie Trevarrow|Lars|C. Fontaine 48|Ole H.|Martha 41|Eino K.|Sulo P.|Ray M. 1958|J. Penhale|Vieno 36|Mr. Ostrander|Dot B. 63|Anton|Pete O.|Carlo Z.|Lou Z. 1960|H. Halvorsen|Ina|Kaarlo 35|Ned|A. Peltier 54|Fern, once|Ruth & Ruth|S. Dahl|Matt J.|Hannes|Ella 39|Vic S. 69|Taisto|Ivar|Jennie P.|Bill T.|Nels|Rauha 1943|Percy|Tyyne|Alf 47|G. Aalto|Hugo|Impi|Mrs. Niemi|K. Lindq.|Bruno 38|Agnes|Oskar|Lyle K.|Wm. Hale|Senja 40|Curt 71|Frank D.|Selma|Reijo|Della 66|August|Hilja|Jos. Brandt|Clara B. left the light on|Nettie|Knut|Arvo 53|Veikko|M. Ochoa|Edith 1944|Otto (fixed meter)|Sam|Walt L.|Ines R. (4)|Ines R. (17)|Ines R. 1986|D. P. 1983|Gil helped him down'.split(
    '|',
  );
/** a hundred names, more or less. Everybody who has shown a picture in this booth, in either town. They sawed the boards out of the old wall and nailed them to the new one */
export const namesTex = () =>
  paint('cinnamesT', 1024, 512, (g, W, H) => {
    const r = rng(1933);
    /* five boards with nail holes, and the ends of the grain dark where water stood once */
    for (let i = 0; i < 5; i++) {
      const y = (i * H) / 5,
        h = H / 5;
      g.fillStyle = ['#b08a5c', '#a88256', '#b89264', '#a47e50', '#ae8860'][i];
      g.fillRect(0, y, W, h);
      strokes(g, 60, 40 + i, (q) => [
        q() * W,
        y + 4 + q() * (h - 8),
        q.r(80, 420),
        q.r(0.6, 2.2),
        q.r(-0.006, 0.006),
        q() < 0.6 ? 'rgba(90,56,26,.22)' : 'rgba(240,208,150,.2)',
      ]);
      disc(g, r.r(80, W - 80), y + h * r.r(0.3, 0.7), r.r(5, 9), 'rgba(70,40,18,.7)', r.r(3, 6));
      g.fillStyle = 'rgba(34,18,8,.8)';
      g.fillRect(0, y + h - 2.5, W, 2.5);
      for (const x of [16, W - 16]) for (const q of [0.25, 0.75]) disc(g, x, y + h * q, 3.4, 'rgba(26,18,14,.9)');
    }
    /* the loud ones first, each on the first free place it finds, the quiet ones in between */
    const used: number[][] = [];
    const free = (x: number, y: number, w: number, h: number) =>
      !used.some(([a, b, c, d]) => x < a + c + 6 && x + w + 6 > a && y < b + d + 3 && y + h + 3 > b);
    const put = (t: string, px: number, lean: number, font: string, wt: number, c: string) => {
      g.font = `${wt} ${px}px ${font}`;
      const w = g.measureText(t).width;
      for (let k = 0; k < 90; k++) {
        const bd = r.i(0, 4),
          x = r.r(26, W - 26 - w),
          y = (bd * H) / 5 + r.r(px * 0.95, H / 5 - 6);
        if (!free(x, y - px * 0.86, w, px * 1.06)) continue;
        used.push([x, y - px * 0.86, w, px * 1.06]);
        pencil(g, t, x, y, px, { lean, rot: r.r(-0.022, 0.022), font, wt, c });
        return true;
      }
      return false;
    };
    LOUD.forEach(([t, px, l], i) =>
      put(t, px, l, i % 3 === 1 ? F.cp : F.mk, i % 3 === 1 ? 700 : 400, `rgba(${r.i(34, 60)},${r.i(30, 46)},${r.i(30, 46)},.9)`),
    );
    for (const t of SOFT)
      put(
        t,
        r.r(12, 19),
        r.r(-0.34, 0.16),
        r.pick([F.mk, F.cp, F.mk, F.ov]),
        r.pick([400, 700]),
        `rgba(${r.i(40, 74)},${r.i(34, 56)},${r.i(32, 52)},${r.r(0.55, 0.85)})`,
      );
    /* fires: none. One stroke a year */
    pencil(g, 'fires:', 760, H - 14, 15, { lean: 0 });
    for (let i = 0; i < 53; i++) {
      const x = 806 + i * 3.7 + Math.floor(i / 5) * 2;
      g.strokeStyle = 'rgba(46,38,34,.7)';
      g.lineWidth = 1.2;
      g.beginPath();
      if (i % 5 === 4) {
        g.moveTo(x - 16, H - 15);
        g.lineTo(x + 1, H - 24);
      } else {
        g.moveTo(x, H - 13);
        g.lineTo(x + r.r(-0.8, 0.8), H - 26);
      }
      g.stroke();
    }
  });
/** on the inside of the door */
export const RULES = [
  ['1.', 'No smoking.'],
  ['2.', 'No visitors.'],
  ['3.', 'Marisol may visit.'],
  ['4.', 'If it catches fire, shut the little doors first. Then yourself.'],
  ['5.', 'Never look into the lamp. Not even once to see.'],
  ['6.', 'If the picture stops, do not run. They can hear you run.'],
  ['7.', 'Marisol may not thread the machine.'],
];
export const rulesTex = () =>
  paint('cinrulesT', 420, 540, (g, W, H) => {
    g.fillStyle = '#ece0c0';
    g.fillRect(0, 0, W, H);
    g.strokeStyle = '#7a2f28';
    g.lineWidth = 4;
    g.strokeRect(12, 12, W - 24, H - 24);
    g.fillStyle = '#7a2f28';
    fit(g, 'RULES OF THE BOOTH', W / 2, 46, W * 0.82, 34, F.ov, 800);
    let y = 88;
    for (const [n, t] of RULES) {
      g.fillStyle = '#2f2824';
      g.font = `700 20px ${F.cp}`;
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      g.fillText(n, 32, y);
      let a = '';
      for (const w of t.split(' ')) {
        if (g.measureText(a + ' ' + w).width > W - 110) {
          g.fillText(a, 66, y);
          y += 23;
          a = w;
        } else a = a ? a + ' ' + w : w;
      }
      g.fillText(a, 66, y);
      y += 36;
    }
    /* somebody short has answered the last one */
    g.strokeStyle = 'rgba(50,60,110,.85)';
    g.lineWidth = 2.6;
    g.beginPath();
    g.moveTo(196, y - 34);
    g.lineTo(236, y - 37);
    g.stroke();
    pencil(g, 'she did. it was fine', 96, y + 4, 23, { lean: 0.1, rot: -0.03, c: 'rgba(48,62,128,.9)' });
    g.fillStyle = '#2f2824';
    pencil(g, 'T. Ruiz', 262, H - 34, 27, { lean: -0.2, c: '#2a2a3a' });
    age(g, W, H, 1.6, 21);
  });
export const calendarTex = () =>
  paint('cincalT', 384, 576, (g, W, H) => {
    /* October. The picture is of a fish, held by somebody whose head did not fit */
    down(g, 0, 0, W, 236, '#7fb0c0', '#cfe0d4');
    down(g, 0, 128, W, 108, '#3f7480', '#24505e');
    poly(
      g,
      [
        [0, 132],
        [70, 106],
        [150, 126],
        [240, 98],
        [W, 130],
        [W, 136],
        [0, 136],
      ],
      '#4a6a3f',
    );
    poly(
      g,
      [
        [146, 236],
        [156, 118],
        [180, 96],
        [234, 96],
        [258, 118],
        [268, 236],
      ],
      '#b0402c',
    );
    for (let i = 0; i < 7; i++) {
      g.fillStyle = 'rgba(30,20,20,.35)';
      g.fillRect(146, 104 + i * 20, 122, 7);
      g.fillRect(152 + i * 16, 96, 5, 140);
    }
    poly(
      g,
      [
        [190, 96],
        [224, 96],
        [221, 66],
        [193, 66],
      ],
      '#d8a27c',
    );
    disc(g, 207, 44, 25, '#d8a27c', 32);
    g.fillStyle = '#eee4cc';
    g.fillRect(0, 0, W, 30);
    g.fillStyle = '#8a3a24';
    fit(g, 'KIVELA HARDWARE', W / 2, 17, W * 0.8, 20, F.ov, 800);
    g.save();
    g.translate(206, 168);
    g.rotate(-0.06);
    disc(g, 0, 0, 104, '#8fa08c', 27);
    disc(g, 0, 9, 96, '#d8d8c0', 15);
    poly(
      g,
      [
        [-96, 0],
        [-134, -26],
        [-134, 26],
      ],
      '#7f927e',
    );
    disc(g, 76, -5, 4.4, '#181818');
    for (let i = 0; i < 26; i++) disc(g, -70 + i * 5.4, -10 + ((i * 7) % 11), 2.6, '#c8b04a');
    g.restore();
    for (const x of [116, 292]) disc(g, x, 172, 15, '#d8a27c', 19);
    g.fillStyle = '#f2ead6';
    g.fillRect(0, 236, W, H - 236);
    g.fillStyle = '#8a3a24';
    fit(g, 'OCTOBER 1986', W / 2, 262, W * 0.8, 32, F.ov, 800);
    const cw = (W - 24) / 7,
      ch = 50;
    'SMTWTFS'.split('').forEach((d, i) => {
      g.fillStyle = i % 6 ? '#6a5a4a' : '#8a3a24';
      fit(g, d, 12 + cw * (i + 0.5), 290, cw, 15, F.ov, 800);
    });
    for (let d = 1; d <= 31; d++) {
      const k = d + 2,
        x = 12 + (k % 7) * cw,
        y = 302 + Math.floor(k / 7) * ch;
      g.strokeStyle = 'rgba(90,70,50,.4)';
      g.lineWidth = 1;
      g.strokeRect(x, y, cw, ch);
      g.fillStyle = k % 7 ? '#3a302a' : '#8a3a24';
      g.font = `800 17px ${F.ov}`;
      g.textAlign = 'left';
      g.textBaseline = 'top';
      g.fillText(String(d), x + 5, y + 5);
      if (d < 23) {
        g.strokeStyle = 'rgba(40,52,110,.65)';
        g.lineWidth = 2.4;
        g.beginPath();
        g.moveTo(x + 7, y + ch - 8);
        g.lineTo(x + cw - 7, y + 9);
        g.stroke();
      }
    }
    const at = (d: number): [number, number] => [12 + ((d + 2) % 7) * cw, 302 + Math.floor((d + 2) / 7) * ch];
    const [lx, ly] = at(24);
    g.strokeStyle = '#c23b26';
    g.lineWidth = 3.4;
    g.beginPath();
    g.ellipse(lx + cw / 2, ly + ch / 2, cw * 0.56, ch * 0.55, 0.1, 0.4, TAU + 0.7);
    g.stroke();
    pencil(g, 'LANTERN', lx + 1, ly + 41, 11, { c: '#c23b26' });
    for (const [d, t] of [
      [6, 'carbons'],
      [14, 'M. test'],
      [21, 'no show'],
      [26, 'clocks'],
      [31, '1 bulb'],
    ] as const) {
      const [x, y] = at(d);
      pencil(g, t, x + 3, y + 41, 11.5, { c: 'rgba(40,52,110,.95)' });
    }
    age(g, W, H, 1.1, 12);
  });
const strip = (g: G, x: number, y: number, w: number, h: number, t: string, r: ReturnType<typeof rng>) => {
  g.fillStyle = r.pick(['#e8dab2', '#e2d2a4', '#ece2c4', '#dccb9c']);
  g.fillRect(x, y, w, h);
  g.fillStyle = 'rgba(120,80,30,.16)';
  g.fillRect(x, y + h - 5, w, 5);
  g.fillStyle = r.pick(['#241c1a', '#2a2a48', '#4a1c18']);
  g.save();
  g.translate(x + w / 2, y + h / 2 + 2);
  g.rotate(r.r(-0.02, 0.02));
  fit(g, t, 0, 0, w * 0.9, h * 0.78, F.mk);
  g.restore();
};
export const CANS = [
  'PIER NINE 1',
  'PIER NINE 2',
  'PIER NINE 3 loud!',
  'PIER NINE 4',
  'PIER NINE 5 of 5',
  'coming soon (1979)',
  'PETUNIA 1',
  'PETUNIA 2 goat',
  'MOON IS LATE 1',
  'MOON IS LATE 2',
  'leader, short ends',
  'NO SOUND, hum it',
  'SEND BACK 1968',
  'newsreel, sorry',
  'Ines 1st birthday',
  'do not open. bees',
];
/** strips of tape on the edges of film cans: 0 the names of films (2 by 8), 1 the years 1951 to 1986 (2 by 18) */
export const canTex = (k: 0 | 1 = 0) =>
  k
    ? paint('cincanT1', 256, 576, (g, W) => {
        const r = rng(51);
        for (let i = 0; i < 36; i++) strip(g, (i % 2) * (W / 2), Math.floor(i / 2) * 32, W / 2, 32, String(1951 + i), r);
      })
    : paint('cincanT0', 512, 256, (g, W) => {
        const r = rng(52);
        CANS.forEach((t, i) => strip(g, (i % 2) * (W / 2), Math.floor(i / 2) * 32, W / 2, 32, t, r));
      });
/** 0: what is burnt into the lid of the box of slides. 1: the strip of tape under the four switches */
export const labelTex = (k: 0 | 1 = 0) =>
  k
    ? paint('cinlabelT1', 512, 64, (g, W, H) => {
        g.fillStyle = '#e8dab2';
        g.fillRect(0, 0, W, H);
        ['HOUSE', 'AISLES', 'STARS', 'not this one'].forEach((t, i) => {
          g.fillStyle = i === 3 ? '#a82a1c' : '#241c1a';
          fit(g, t, W * (0.125 + i * 0.25), H / 2 + 2, W * 0.225, 38, F.mk);
        });
      })
    : paint('cinlabelT0', 512, 128, (g, W, H) => {
        g.fillStyle = '#e6d8b0';
        g.fillRect(0, 0, W, H);
        g.strokeStyle = '#4a2a18';
        g.lineWidth = 5;
        g.strokeRect(8, 8, W - 16, H - 16);
        g.fillStyle = '#4a2a18';
        fit(g, 'COURTESY SLIDES', W / 2, 48, W * 0.86, 52, F.ov, 800);
        fit(g, 'hold by the edges, like people', W / 2, 95, W * 0.84, 29, F.mk);
      });
