// Everything in the two houses that is painted, printed or pencilled: the carpet, the walls, ten films that were never made, thirty-five years of
// programmes and the names of the people who showed them.
import * as THREE from 'three';
import { canvasTex } from '../../gfx/textures';
import { canvas, fbm, lerp, noise2, PI, rng, smooth, TAU } from '../../core/util';
import { age, F, fit, paint } from '../../kit/signs';
type G = CanvasRenderingContext2D;
/** paint in long strokes that follow a line, two or three colours deep, the way a sign painter fills a wall */
function strokes(g: G, n: number, seed: number, f: (r: ReturnType<typeof rng>) => [x: number, y: number, len: number, w: number, tilt: number, c: string]) {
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
/** the valley as it was, painted 1938 for the picture house below. `side` 0 is the left-hand wall, 1 the right-hand one.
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
      return [r() * W, y, r.r(20, 90) * (0.4 + (y - 262) / 160), r.r(2, 6), r.r(-0.08, 0.08), r.pick(['#b8a856', '#8f8a40', '#c79a4a', '#767034', '#d2bd6c'])];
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
      for (const [x, y, s] of T) house(x, y, s, r.pick(['#e8dcc0', '#c9a87c', '#a9b8a8', '#b06a4a', '#d8c48a']), r.pick(['#6a3428', '#4a4a4c', '#5a4030']));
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
void [canvasTex, canvas, F, fit, smooth];
