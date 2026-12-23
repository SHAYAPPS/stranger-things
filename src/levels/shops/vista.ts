// The Vista on Main Street. 1952, built round the seats, the clock and the projector of a house that is under the lake. Ines Ruiz runs it, and she
// is one E short. The front costs next to nothing: everything that shines is on the street's shared meshes (`glows.ts`), everything painted on its
// sheets. In the evening one pair of doors opens, and behind them is the foyer (`../cinema/foyer.ts`).
import * as THREE from 'three';
import type { LightDef, World } from '../../core/world';
import type { Col } from '../../core/phys';
import type { Dir } from '../../story/director';
import { A } from '../../core/audio';
import { E } from '../../core/engine';
import { damp, PI, rng, TAU, V } from '../../core/util';
import { Builder } from '../../gfx/builder';
import { mat } from '../../gfx/materials';
import { glowsOf } from '../../kit/glows';
import { age, cut, F, fit, lay, sheetGlow, stick } from '../../kit/signs';
import { FO, face, foyer, kiosk, leaf, type Foyer } from '../cinema/foyer';
import { foyerLife } from '../cinema/life';
import { filmCut } from '../cinema/posters';
import { touching, type By } from '../cinema/touch';
import { FRONT, type Lot, type When } from './shell';
type G2 = CanvasRenderingContext2D;
/** the front of the foyer, and where the foyer stands (it is built the other way round) */
const Z = -1,
  ZF = Z - 0.06 + FO.z0,
  /** half of the way in, between the two piers */ GAP = 4.2,
  TOP = 9.7;
const paintM = () => mat(null, { rough: 0.62, key: 'wpaint' }),
  enamel = () => mat(null, { rough: 0.32, key: 'cinenamel' }),
  brass = () => mat(null, { rough: 0.3, metal: 0.85, key: 'cinbrass' }),
  tile = () => mat('tile', { rough: 0.5 });
const TEAL = '#2c6258',
  OX = '#7a2a20',
  CREAM = '#ecdfbe';
export interface Vista {
  id: 'vista';
  W: number;
  D: number;
  /** can somebody walk in? */
  open: boolean;
  /** the lamp in the sign over the doors. Everything that moves there follows it */
  light: LightDef;
  /** the running bulbs. Somebody may unscrew one, and then none of them burns */
  chase: { on: boolean };
  /** the frame with nobody in it: TONIGHT IN PERSON. Middle, and the way it looks */
  star: { p: THREE.Vector3; yaw: number; w: number; h: number };
  /** behind the doors, when it is open */
  foyer?: Foyer;
  room?: ReturnType<World['room']>;
  doors?: { open(k?: number): void; close(): void };
}
// ---------------------------------------------------------------- what is painted
/** black letters off a shelf, set by hand from a ladder, in the wind */
function row(g: G2, t: string, x: number, y: number, px: number, o: { fg?: string; red?: number[]; seed?: number; max?: number } = {}) {
  const r = rng(o.seed ?? t.length);
  g.textBaseline = 'middle';
  g.textAlign = 'center';
  const size = (p: number) => {
    g.font = `800 ${p}px ${F.ov}`;
    return [...t].map((c) => (c === ' ' ? p * 0.34 : g.measureText(c === '3' ? 'E' : c).width + p * 0.07));
  };
  let ws = size(px);
  const all = () => ws.reduce((a, b) => a + b, 0);
  while (o.max && all() > o.max) ws = size((px -= 1));
  let X = x - all() / 2;
  [...t].forEach((c, i) => {
    g.save();
    g.translate(X + ws[i] / 2, y + px * 0.05 + r.s() * px * 0.025);
    g.rotate(r.s() * 0.022);
    g.fillStyle = o.red?.includes(i) ? '#a3271f' : o.fg || '#1a1614';
    if (c === '3') g.scale(-1, 1);
    g.fillText(c, 0, 0);
    g.restore();
    X += ws[i];
  });
}
/** milk glass with tracks across it. The tubes behind it are not all the same age */
function milk(g: G2, w: number, h: number, seed = 5) {
  const r = rng(seed);
  g.fillStyle = '#f4ead0';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 4; i++) {
    const y = h * (0.14 + i * 0.24),
      q = g.createLinearGradient(0, y - h * 0.13, 0, y + h * 0.13);
    q.addColorStop(0, 'rgba(255,255,250,0)');
    q.addColorStop(0.5, `rgba(255,255,250,${r.r(0.35, 0.8)})`);
    q.addColorStop(1, 'rgba(255,255,250,0)');
    g.fillStyle = q;
    g.fillRect(0, y - h * 0.13, w, h * 0.26);
  }
  for (const y of [0.035, 0.52, 0.965]) {
    g.fillStyle = '#8a8272';
    g.fillRect(0, h * y - 1.5, w, 3);
    g.fillStyle = 'rgba(255,255,255,.7)';
    g.fillRect(0, h * y - 3, w, 1.5);
  }
  for (let x = 1; x < w / (h * 1.9); x++) {
    g.fillStyle = 'rgba(70,60,40,.5)';
    g.fillRect(x * h * 1.9, 0, 2, h);
  }
}
const FRONT_SIGN = () =>
  cut('vista front', 1500, 192, (g, w, h) => {
    milk(g, w, h);
    row(g, 'LANTERN NIGHT', w / 2, h * 0.28, 92, { red: [8], seed: 24, max: w * 0.94 });
    /* one E short since the day somebody dropped it down the grating. A three, turned round, does the work */
    row(g, 'LATE SHOW THE T3NANT OF PIER NINE', w / 2, h * 0.755, 72, { seed: 9, max: w * 0.96 });
  });
const SIDE_SIGN = (a: string, b: string) =>
  cut('vista side' + a, 392, 192, (g, w, h) => {
    milk(g, w, h, a.length);
    row(g, a, w / 2, h * 0.28, 68, { seed: a.length + 2, max: w * 0.9 });
    row(g, b, w / 2, h * 0.755, 68, { seed: b.length + 5, max: w * 0.9 });
  });
/** one letter of the big sign: enamel by day, glass tube by night */
const LETTER = (c: string) =>
  cut('vista letter' + c, 150, 150, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.lineJoin = 'round';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `400 132px ${F.cap}`;
    g.lineWidth = 12;
    g.strokeStyle = '#2a100c';
    g.strokeText(c, w / 2, h * 0.54);
    g.fillStyle = CREAM;
    g.fillText(c, w / 2, h * 0.54);
    g.lineWidth = 3;
    g.strokeStyle = 'rgba(190,120,70,.8)';
    g.save();
    g.translate(w / 2, h * 0.54);
    g.scale(0.86, 0.86);
    g.strokeText(c, 0, 0);
    g.restore();
  });
const TUBE = (c: string) =>
  cut('vista tube' + c, 190, 190, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.lineJoin = 'round';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `400 132px ${F.cap}`;
    g.shadowColor = '#ff8a3a';
    g.strokeStyle = '#ff9a4a';
    for (const [b, lw] of [
      [40, 7],
      [16, 6],
    ]) {
      g.shadowBlur = b;
      g.lineWidth = lw;
      g.strokeText(c, w / 2, h * 0.532);
    }
    g.shadowBlur = 0;
    g.lineWidth = 3;
    g.strokeStyle = '#fff0d8';
    g.strokeText(c, w / 2, h * 0.532);
  });
const HEAD = (t: string) =>
  cut('vista head' + t, 40 + t.length * 15, 34, (g, w, h) => {
    g.fillStyle = '#c8a24e';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#2a1a0e';
    fit(g, t, w / 2, h * 0.56, w * 0.9, 22, F.ov, 800);
    age(g, w, h, 0.3, t.length);
  });
const COOL = () =>
  cut('vista cool', 1024, 46, (g, w, h) => {
    /* the banner of last summer, and of the summer before. Nobody has ever been up there with the ladder on a dry day */
    g.fillStyle = '#4f8fa0';
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(w, 0);
    const r = rng(12);
    for (let x = w; x > 0; x -= 18) {
      g.lineTo(x, h * 0.72);
      g.lineTo(x - 9, h * r.r(0.82, 1));
    }
    g.lineTo(0, h * 0.72);
    g.fill();
    g.fillStyle = '#e9f2ee';
    const s = 'COOL INSIDE';
    for (const x of [0.2, 0.5, 0.8]) fit(g, s, w * x, h * 0.4, w * 0.24, 32, F.ov, 800);
    g.fillStyle = '#f6e6a8';
    fit(g, '(still)', w * 0.645, h * 0.44, 90, 24, F.mk);
  });
const STONE = () =>
  cut('vista stone', 300, 110, (g, w, h) => {
    g.fillStyle = '#c9bfa8';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#8f866e';
    g.lineWidth = 4;
    g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = '#6a6250';
    fit(g, '1933 · 1952', w / 2, h * 0.36, w * 0.8, 44, F.cap);
    fit(g, 'SAME SEATS', w / 2, h * 0.74, w * 0.66, 24, F.ov, 800);
    age(g, w, h, 1, 33);
  });
/** glass bricks. Lit from behind, there is somebody on the stairs, with a can of film under each arm */
const BRICKS = (lit: boolean) =>
  cut('vista bricks' + lit, 130, 330, (g, w, h) => {
    const n = 6,
      m = 15,
      a = w / n,
      b = h / m;
    if (lit) {
      const q = g.createLinearGradient(0, 0, 0, h);
      q.addColorStop(0, '#ffe9b8');
      q.addColorStop(1, '#d8a868');
      g.fillStyle = q;
    } else g.fillStyle = '#5f7672';
    g.fillRect(0, 0, w, h);
    if (lit) {
      g.save();
      g.filter = 'blur(3px)';
      g.fillStyle = 'rgba(70,40,20,.75)';
      /* the stairs go up to the right */
      g.beginPath();
      g.moveTo(-10, 300);
      g.lineTo(140, 196);
      g.lineTo(140, 340);
      g.lineTo(-10, 340);
      g.fill();
      g.translate(62, 178);
      g.beginPath();
      g.ellipse(4, -58, 11, 13, 0, 0, TAU);
      g.fill();
      g.fillRect(-10, -48, 26, 60);
      g.beginPath();
      g.moveTo(-9, 8);
      g.lineTo(-16, 74);
      g.lineTo(-4, 74);
      g.lineTo(4, 22);
      g.lineTo(20, 50);
      g.lineTo(30, 46);
      g.lineTo(16, 6);
      g.fill();
      for (const x of [-20, 24]) {
        g.beginPath();
        g.ellipse(x, 4, 15, 15, 0, 0, TAU);
        g.fill();
      }
      g.restore();
    }
    for (let j = 0; j < m; j++)
      for (let i = 0; i < n; i++) {
        const x = i * a,
          y = j * b,
          q = g.createLinearGradient(x, y, x + a, y + b);
        q.addColorStop(0, 'rgba(255,255,245,.42)');
        q.addColorStop(0.4, 'rgba(255,255,245,0)');
        q.addColorStop(1, 'rgba(20,30,30,.3)');
        g.fillStyle = q;
        g.fillRect(x, y, a, b);
        g.strokeStyle = lit ? 'rgba(90,60,30,.75)' : 'rgba(30,40,40,.8)';
        g.lineWidth = 2;
        g.strokeRect(x, y, a, b);
        g.strokeStyle = 'rgba(255,255,250,.24)';
        g.lineWidth = 1.2;
        g.strokeRect(x + a * 0.22, y + b * 0.2, a * 0.56, b * 0.58);
      }
  });
/** chips of marble, and a star in brass. It is worn where one stands to pay */
const FLOOR = () =>
  cut('vista floor', 860, 250, (g, w, h) => {
    const r = rng(52);
    g.fillStyle = '#d4c6a6';
    g.fillRect(0, 0, w, h);
    const star = (x: number, y: number, R: number, k = 0.42) => {
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const q = i % 2 ? R * k : R,
          t = -PI / 2 + (i * PI) / 5;
        g.lineTo(x + Math.cos(t) * q, y + Math.sin(t) * q);
      }
      g.closePath();
    };
    g.fillStyle = '#2f5f58';
    g.fillRect(0, 0, w, 22);
    g.fillRect(0, h - 22, w, 22);
    g.fillStyle = '#a24432';
    star(w / 2, h * 0.52, 88);
    g.fill();
    g.strokeStyle = '#b8903c';
    g.lineWidth = 4;
    g.stroke();
    g.strokeRect(2, 22, w - 4, h - 44);
    for (let i = 0; i < 5200; i++) {
      g.fillStyle = r.pick(['#f2ead6', '#8f8468', '#b9a47e', '#5f6a60', '#e8d9b4', '#a88a6a']);
      g.globalAlpha = r.r(0.25, 0.8);
      g.fillRect(r() * w, r() * h, r.r(1, 3.4), r.r(1, 3));
    }
    g.globalAlpha = 1;
    g.fillStyle = '#b8903c';
    fit(g, 'THE', w * 0.17, h * 0.4, 70, 28, F.cap);
    fit(g, 'VISTA', w * 0.17, h * 0.6, 170, 54, F.cap);
    fit(g, '19', w * 0.79, h * 0.52, 80, 60, F.cap);
    fit(g, '52', w * 0.88, h * 0.52, 80, 60, F.cap);
    /* thirty-four years of shoes */
    for (const [x, y, R] of [
      [w / 2, h * 0.12, 120],
      [w * 0.17, h * 0.1, 130],
      [w * 0.83, h * 0.1, 130],
    ]) {
      const q = g.createRadialGradient(x, y, 0, x, y, R);
      q.addColorStop(0, 'rgba(70,58,40,.34)');
      q.addColorStop(1, 'rgba(70,58,40,0)');
      g.fillStyle = q;
      g.fillRect(0, 0, w, h);
    }
  });
/** what one sees through the doors as long as nobody is near: the counter on the right, a lamp like a drum, curtains, frames */
const CARD = () =>
  cut('vista card', 960, 286, (g, w, h) => {
    const Q = (x: number, y: number, a: number, b: number, c: string) => {
      g.fillStyle = c;
      g.fillRect(x, y, a, b);
    };
    const q = g.createLinearGradient(0, 0, 0, h);
    q.addColorStop(0, '#d8b888');
    q.addColorStop(0.55, '#b98a62');
    q.addColorStop(1, '#6a3a28');
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    Q(0, h * 0.63, w, h * 0.2, '#6e4128');
    Q(0, h * 0.63, w, 4, '#e0cfa4');
    const c = g.createLinearGradient(0, h * 0.82, 0, h);
    c.addColorStop(0, '#6a2420');
    c.addColorStop(1, '#8f3a2c');
    g.fillStyle = c;
    g.fillRect(0, h * 0.82, w, h);
    for (const x of [250, 710]) {
      Q(x - 78, h * 0.22, 156, h * 0.62, '#e4d2a4');
      Q(x - 70, h * 0.25, 140, h * 0.6, '#1c0f0c');
      for (let i = 0; i < 7; i++) {
        Q(x - 70 + i * 6, h * 0.25, 4, h * 0.6, i % 2 ? '#6a201c' : '#8a2f28');
        Q(x + 28 + i * 6, h * 0.25, 4, h * 0.6, i % 2 ? '#6a201c' : '#8a2f28');
      }
    }
    for (const [x, a] of [
      [480, '#2f5f7a'],
      [394, '#c88a3a'],
      [566, '#5a6a3a'],
      [100, '#a8402c'],
      [860, '#3a4a7a'],
    ] as const) {
      Q(x - 33, h * 0.27, 66, 96, '#c8a24e');
      Q(x - 28, h * 0.27 + 5, 56, 86, a);
      Q(x - 20, h * 0.27 + 62, 40, 7, '#f2e6c4');
      Q(x - 24, h * 0.27 - 9, 48, 4, '#fff2c8');
    }
    /* the machine on the counter */
    Q(800, h * 0.6, 160, h * 0.34, '#9a3a2c');
    Q(796, h * 0.585, 164, 8, '#5a3420');
    Q(822, h * 0.36, 66, 66, '#a3271f');
    const p = g.createRadialGradient(855, h * 0.5, 0, 855, h * 0.5, 60);
    p.addColorStop(0, '#fff2c0');
    p.addColorStop(1, 'rgba(255,190,90,0)');
    g.fillStyle = p;
    g.fillRect(790, h * 0.28, 130, 130);
    Q(828, h * 0.42, 54, 44, '#ffdf98');
    const d = g.createRadialGradient(480, 14, 0, 480, 14, 300);
    d.addColorStop(0, 'rgba(255,244,210,1)');
    d.addColorStop(0.14, 'rgba(255,226,166,.55)');
    d.addColorStop(1, 'rgba(255,200,120,0)');
    g.fillStyle = d;
    g.fillRect(0, 0, w, h);
  });
/**
 * An usher sawn out of a door in 1948. The sign painter had never seen one, so he painted his brother-in-law in a good coat. He came up the hill with
 * the seats, and he has never let anybody under his hand pay full price
 */
const USHER = () =>
  cut('vista usher', 330, 560, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const P = (c: string, ...p: number[][]) => {
        g.fillStyle = c;
        g.beginPath();
        p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
        g.closePath();
        g.fill();
      },
      O = (x: number, y: number, a: number, b: number, c: string, r = 0) => {
        g.fillStyle = c;
        g.beginPath();
        g.ellipse(x, y, a, b, r, 0, TAU);
        g.fill();
      };
    /* the board he was sawn from shows round the edge */
    const W = '#caa878',
      COAT = '#bf8a2c',
      SHADE = '#9c6c1e',
      DARK = '#4a2f1e';
    P(W, [52, 96], [168, 96], [176, 160], [322, 172], [326, 214], [186, 222], [186, 400], [172, 552], [42, 552], [36, 400], [26, 300], [30, 150]);
    O(110, 62, 52, 60, W);
    /* trousers that were somebody else's, and his own boots */
    P('#5a5648', [62, 380], [162, 380], [158, 506], [122, 506], [114, 410], [104, 506], [64, 506]);
    P('#2e2118', [60, 500], [106, 500], [106, 542], [42, 542], [44, 526]);
    P('#2e2118', [120, 500], [160, 500], [174, 526], [176, 542], [120, 542]);
    P('#6a5038', [42, 536], [106, 536], [106, 542], [42, 542]);
    P('#6a5038', [120, 536], [176, 536], [176, 542], [120, 542]);
    /* the good coat: down to the knee, and a size too large */
    P(COAT, [54, 128], [92, 108], [130, 108], [168, 128], [178, 180], [180, 392], [46, 392], [48, 180]);
    P(SHADE, [112, 150], [116, 150], [118, 392], [114, 392]);
    P(SHADE, [46, 380], [180, 380], [180, 392], [46, 392]);
    /* the arm. It is held as level as a shelf */
    P(COAT, [156, 124], [186, 172], [286, 180], [286, 206], [166, 208]);
    P(SHADE, [52, 132], [34, 160], [32, 262], [54, 262], [62, 180]);
    P(DARK, [272, 177], [288, 178], [288, 207], [272, 207]);
    P('#f2ead6', [288, 182], [318, 188], [320, 200], [304, 205], [288, 205]);
    O(44, 272, 13, 14, '#f2ead6');
    /* his flashlight, which is on */
    P('#8a8f92', [38, 270], [50, 270], [54, 318], [34, 318]);
    P('#ffe9a0', [32, 318], [56, 318], [60, 328], [28, 328]);
    for (let i = 0; i < 5; i++) {
      O(127, 172 + i * 42, 5.5, 5.5, DARK);
      O(125.6, 170.6 + i * 42, 1.8, 1.8, '#8a6448');
    }
    /* a ticket in the breast pocket: his own */
    P('#f2dfae', [146, 160], [162, 157], [164, 176], [148, 178]);
    P(SHADE, [142, 172], [168, 170], [168, 174], [142, 176]);
    P('#f2ead6', [92, 106], [130, 106], [112, 150]);
    P(DARK, [82, 110], [96, 104], [114, 152], [106, 156]);
    P(DARK, [140, 110], [126, 104], [112, 152], [120, 156]);
    P('#3f5f52', [96, 112], [110, 118], [96, 126]);
    P('#3f5f52', [126, 112], [112, 118], [126, 126]);
    O(111, 118.5, 3.4, 3.8, '#2f4a40');
    /* somebody's brother-in-law: ears, and hair that was wet when he sat for it */
    O(74, 66, 9, 14, '#d99c72', 0.25);
    O(148, 66, 9, 14, '#d99c72', -0.25);
    O(111, 66, 32, 42, '#e6b48a');
    P('#3a2a1e', [80, 58], [78, 38], [90, 20], [111, 15], [132, 20], [144, 38], [142, 58], [136, 40], [112, 30], [86, 40]);
    P('#e6b48a', [110, 15], [112, 15], [112.6, 32], [109.6, 32]);
    g.strokeStyle = '#2a1a14';
    g.lineWidth = 3;
    g.lineCap = 'round';
    for (const x of [98, 125]) {
      O(x, 62, 3, 4.2, '#20181a');
      g.beginPath();
      g.moveTo(x - 7, 52 + (x > 110 ? -2 : 0));
      g.lineTo(x + 7, 52 + (x > 110 ? 0 : -2));
      g.stroke();
    }
    P('#cf9468', [108, 60], [114, 60], [119, 78], [104, 78]);
    /* there is a smile under there, he always said */
    P('#4a3322', [111, 80], [128, 84], [140, 96], [126, 93], [111, 90], [96, 93], [82, 96], [94, 84]);
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(104, 98);
    g.lineTo(119, 97);
    g.stroke();
    /* pencil on the sleeve, a line for everybody who has reached it */
    const r = rng(48);
    g.strokeStyle = 'rgba(245,235,215,.62)';
    g.lineWidth = 1.2;
    for (let i = 0; i < 17; i++) {
      const x = 184 + i * 5.4;
      g.beginPath();
      g.moveTo(x, 200 + r.s());
      g.lineTo(x + 3, 200 + r.s());
      g.moveTo(x, 194 + r.s());
      g.lineTo(x + r.r(1, 4), 194 + r.s());
      g.stroke();
    }
    g.save();
    g.fillStyle = '#f2e8cc';
    g.fillRect(212, 214, 96, 62);
    g.fillStyle = '#5a4a34';
    g.fillRect(224, 206, 1.6, 10);
    g.fillRect(296, 206, 1.6, 10);
    g.fillStyle = '#6a3418';
    fit(g, 'UNDER THIS', 260, 227, 84, 14, F.ov, 800);
    fit(g, 'HAND', 260, 242, 84, 14, F.ov, 800);
    fit(g, '$1.25', 260, 262, 70, 22, F.cap);
    g.restore();
    g.globalCompositeOperation = 'source-atop';
    age(g, w, h, 1.6, 48);
  });
const NOTE = (key: string, l: string[], w = 230, h = 150, hand = false) =>
  cut('vista note' + key, w, h, (g) => {
    g.fillStyle = hand ? '#efe3c0' : '#f6efdc';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#a3271f';
    g.lineWidth = 3;
    if (!hand) g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = hand ? '#23305a' : '#2a1a16';
    l.forEach((t, i) =>
      fit(g, t, w / 2, (h * (i + 0.62)) / (l.length + 0.24), w * 0.84, i || hand ? 23 : 30, hand || i ? F.mk : F.ov, i || hand ? 400 : 800),
    );
    age(g, w, h, 0.4, key.length);
  });
const CARDS: Record<When, string[]> = {
  day: ['OPEN AT SIX', 'Until then:', 'algebra.'],
  dusk: ['ONE EACH', 'Sit where you like.', 'Not the two with the rope.'],
  night: ['ONE EACH', 'Sit where you like.', 'Not the two with the rope.'],
  fest: ['SOLD OUT', 'One of you never comes.', 'You could tell us.'],
  late: ['LATE SHOW', 'Close the door as if', 'somebody was asleep.'],
  final: ['OPEN AT SIX', 'Until then:', 'algebra.'],
};
// ---------------------------------------------------------------- the house itself
export function vista(w: World, l: Lot, v: When): Vista {
  const b = w.b,
    G = glowsOf(w),
    asleep = v === 'final',
    shines = v !== 'day',
    on = shines && !asleep,
    open = v === 'dusk' || v === 'night' || v === 'fest' || v === 'late';
  b.push().t(l.x, 0.14, FRONT[l.side]);
  if (l.side < 0) b.ry(PI);
  const e = b.M.elements,
    yaw = Math.atan2(-e[2], e[0]),
    at = (x: number, y: number, z: number) => b.world(x, y, z),
    mark = (n: string, x: number, z: number, k: number) => {
      const p = at(x, 0.012, z);
      w.mark(n, p.x, p.z, k + yaw, p.y);
    };
  // ---- brick
  const brick = mat('brick'),
    bc = '#d8a890',
    block = (x: number, y0: number, z: number, W: number, y1: number, D: number, solid = true) => {
      b.box(x, y0, z, W, y1 - y0, D);
      if (solid) b.solid(x, y0 - 0.7, z, W, y1 - y0 + 2, D);
    };
  b.use(brick, bc);
  block(0, -0.3, -10.05, 22, TOP, 5.9);
  block(0, 3, -4.05, 22, TOP, 6.1, false);
  b.solid(0, 3, -4.05, 22, TOP - 1, 6.1);
  block(8, -0.3, -4.05, 6, 3, 6.1);
  block(-8.7, -0.3, -4.05, 4.6, 3, 6.1);
  block(-5.7, -0.3, -4.83, 1.4, 3, 4.54);
  for (const s of [1, -1]) block(s * 7.6, -0.3, -0.5, 6.8, TOP, 1);
  b.box(0, 4.2, -0.5, 2 * GAP, TOP - 4.2, 1);
  b.solid(0, 3.1, -0.5, 2 * GAP, 9, 1);
  /* ---- a cornice, and in the middle it steps up behind the big sign */
  b.use(mat('stone'), '#c9bfa8');
  for (const s of [1, -1]) b.box(s * 6.75, TOP, -0.4, 8.7, 0.4, 1.4);
  b.use(mat('plaster', { rough: 0.95 }), '#e6d7b4');
  b.box(0, 4.3, -0.42, 4.8, 6.5, 1.0, { r: 0.02 });
  b.box(0, 10.7, -0.42, 3.5, 0.5, 0.96, { r: 0.02 });
  b.box(0, 11.1, -0.42, 2.2, 0.5, 0.92, { r: 0.02 });
  for (const s of [1, -1]) {
    b.box(s * 1.55, 4.3, 0.12, 0.16, 6.3, 0.14, { r: 0.03 });
    b.box(s * 2.05, 4.3, 0.12, 0.16, 5.8, 0.14, { r: 0.03 });
  }
  /* ---- stairs behind glass brick on one side; on the other the same window, and behind it a cupboard with the winter coats of 1961 */
  for (const s of [1, -1]) {
    const x = s * 7.3,
      c = BRICKS(false);
    b.use(mat('stone'), '#c9bfa8');
    b.box(x, 4.45, 0.03, 1.95, 0.12, 0.2);
    for (const q of [1, -1]) b.box(x + q * 0.9, 4.57, 0.0, 0.14, 4.0, 0.12);
    b.box(x, 8.57, 0.03, 1.95, 0.14, 0.2);
    stick(b, c, x, 6.57, 0.02, 1.66, 4.0, '#a8bab4');
  }
  stick(b, STONE(), 9.75, 8.6, 0.012, 1.7, 0.62);
  // ---- below: glazed tile, a floor with a star in it
  b.use(tile(), TEAL);
  for (const s of [1, -1]) {
    b.box(s * 7.6, 0, 0, 6.8, 3, 0.012);
    b.box(s * GAP, 0, -0.5, 0.012, 3.06, 1);
  }
  b.use(enamel(), CREAM);
  for (const s of [1, -1]) {
    b.box(s * 7.6, 3, 0.02, 6.8, 0.09, 0.09, { r: 0.02 });
    b.box(s * 7.6, 0, 0.02, 6.8, 0.16, 0.05, { r: 0.01 });
  }
  lay(b, FLOOR(), 0, 0.008, -0.33, 2 * GAP, 1.35 * 1.02);
  b.solid(0, -1, -0.5, 2 * GAP, 1.006, 1);
  face(
    b,
    -GAP,
    Z,
    GAP,
    Z,
    0,
    3.06,
    [
      [GAP - FO.door, FO.dw, 0, FO.dh],
      [GAP, 1.9, 0.98, 2.08],
      [GAP + FO.door, FO.dw, 0, FO.dh],
    ],
    { low: TEAL, lowM: tile(), split: 0.98, up: CREAM, upM: paintM(), trim: '#e2d3a8', foot: '#2a1a14', t: 0.06 },
  );
  b.use(paintM(), '#e2d3a8');
  for (const s of [1, -1]) for (const q of [1, -1]) b.box(s * FO.door + q * (FO.dw / 2 + 0.02), 0, Z - 0.05, 0.05, FO.dh, 0.14);
  // ---- the lamps. Those with the tag `shop` are the ones the last night wakes up: the sign, the light under it, the posters
  const li = w.light(0, 5.0, 3.0, '#ffb070', 24, 15, { tag: 'shop', on, moths: shines, noPool: !shines }),
    under = w.light(0, 2.75, 1.3, '#ffd090', 24, 9.5, { tag: 'shop', on, noPool: !shines }),
    wall = w.light(0, 2.4, 0.6, '#ffd8a0', 0, 1, { tag: 'shop', on, noPool: true }),
    chase = [0, 1, 2].map(() => w.light(0, 3, 2, '#ffd28a', 0, 1, { tag: 'vista.chase', on: false, noPool: true })),
    neon = [0, 1, 2, 3, 4].map(() => w.light(0, 8, 1, '#ff9a4a', 0, 1, { tag: 'vista.neon', on: false, noPool: true })),
    booth = w.light(-3.3, 7.6, 0.2, '#dfe8ff', 0, 1, { tag: 'vista.port', on, fl: 'tv', noPool: true });
  if (shines) G.bulbs.set(li, at(3.4, 3.35, 2.75));
  // ---- the sign over the doors
  b.use(enamel(), OX);
  b.box(0, 3.1, 1.0, 9.4, 1.35, 2.4, { r: 0.05 });
  b.use(enamel(), CREAM);
  for (const y of [3.08, 4.38]) {
    b.box(0, y, 2.2, 9.5, 0.09, 0.1, { r: 0.02 });
    for (const s of [1, -1]) b.box(s * 4.7, y, 1.0, 0.1, 0.09, 2.46, { r: 0.02 });
  }
  b.box(0, 3.06, 0.6, 9.3, 0.05, 3.2);
  const signs: [number, number, number, number, number, ReturnType<typeof FRONT_SIGN>][] = [
    [0, 3.78, 2.215, 0, 9.2, FRONT_SIGN()],
    [4.712, 3.78, 1.0, PI / 2, 2.3, SIDE_SIGN('SORRY ABOUT', 'THE HEAT')],
    [-4.712, 3.78, 1.0, -PI / 2, 2.3, SIDE_SIGN('NOW', 'HEATED')],
  ];
  for (const [x, y, z, k, W, c] of signs) {
    b.push().t(x, y, z).ry(k);
    stick(b, c, 0, 0, 0, W, 1.16, shines ? '#b0a48c' : '#ffffff');
    if (shines) G.panel(li, b, '#fff0d4', 1.25, (q) => q.pic(0, 0, 0.004, W, 1.16), { cut: c });
    b.pop();
  }
  b.push().t(0, 2.86, 2.262);
  stick(b, COOL(), 0, 0, 0, 9.4, 0.42);
  b.pop();
  /* bulbs run round it, and up both sides of the way in. They are wired one behind the other, all of them, by somebody who was saving wire */
  const run: number[][] = [];
  for (let i = 0; i < 34; i++) for (const y of [3.125, 4.425]) run.push([-4.62 + (i * 9.24) / 33, y, 2.27]);
  for (const s of [1, -1]) {
    for (let i = 0; i < 8; i++) for (const y of [3.125, 4.425]) run.push([s * 4.77, y, 1.98 - i * 0.28]);
    for (let i = 0; i < 9; i++) run.push([s * (GAP + 0.13), 0.42 + i * 0.3, 0.045]);
  }
  b.use(brass(), '#a8803c');
  for (const s of [1, -1]) b.box(s * (GAP + 0.13), 0.24, 0.012, 0.14, 2.76, 0.05, { r: 0.015 });
  b.use(mat(null, { rough: 0.25, key: 'vistabulb' }), '#d8cdb0');
  const cast = b.cast;
  b.cast = false;
  for (const p of run) b.sphere(p[0], p[1], p[2], 0.034, 0.034, 0.034, 6, 4);
  if (shines) run.forEach((p, i) => G.panel(chase[i % 3], b, '#ffcf84', 6.5, (q) => q.sphere(p[0], p[1], p[2], 0.037, 0.037, 0.037, 6, 4)));
  /* and the ceiling of it, over the heads of people who are deciding */
  for (let i = 0; i < 10; i++)
    for (const z of [-0.35, 0.5, 1.35]) {
      const x = -4.05 + i * 0.9;
      b.use(brass(), '#a8803c').cyl(x, 3.035, z, 0.05, 0.05, 0.03, 8);
      b.use(mat(null, { rough: 0.25, key: 'vistabulb' }), '#d8cdb0').sphere(x, 3.0, z, 0.036, 0.036, 0.036, 6, 4);
      if (shines) G.panel(under, b, '#ffcf84', 5, (q) => q.sphere(x, 3.0, z, 0.04, 0.04, 0.04, 6, 4));
    }
  b.cast = cast;
  if (shines) G.pool(under, at(0, 0.02, 1.2), 9.5, '#ffb866', 0.26);
  // ---- the big one: a wedge with its edge to the street, so that it can be read from the lake and from the hill
  const word = 'VISTA',
    th = Math.atan2(1.2, 1.1),
    fw = Math.hypot(1.2, 1.1),
    cell = 1.14,
    y0 = 4.72;
  for (const s of [1, -1]) {
    b.push()
      .t(s * 0.55, 0, 0.66)
      .ry(s * th);
    b.use(enamel(), OX);
    b.box(0, 4.45, -0.03, fw, 6.2, 0.06);
    b.box(-s * 0.18, 10.65, -0.03, fw - 0.36, 0.34, 0.06);
    b.box(-s * 0.36, 10.99, -0.03, fw - 0.72, 0.3, 0.06);
    b.use(enamel(), CREAM);
    b.box(0, 4.5, 0.01, fw - 0.02, 0.07, 0.05);
    b.box(0, 10.56, 0.01, fw - 0.02, 0.07, 0.05);
    b.box(s * (fw / 2 - 0.05), 4.5, 0.01, 0.07, 6.1, 0.05);
    [...word].forEach((c, i) => {
      const y = y0 + (4 - i) * cell + cell / 2;
      stick(b, LETTER(c), -s * 0.04, y, 0.012, 1.14, 1.14);
      if (shines) G.panel(neon[i], b, '#ffffff', 1.7, (q) => q.pic(-s * 0.04, y + 0.008, 0.045, 1.444, 1.444), { cut: TUBE(c), add: true });
    });
    /* a line of green glass up the outer edge */
    b.use(mat(null, { rough: 0.2, key: 'vistabulb' }), '#a8c8b8').cyl(s * (fw / 2 - 0.05), 4.6, 0.06, 0.02, 0.02, 5.9, 6);
    if (shines) G.panel(li, b, '#5ff0c0', 2.6, (q) => q.cyl(s * (fw / 2 - 0.05), 4.6, 0.06, 0.024, 0.024, 5.9, 6));
    b.pop();
  }
  b.use(brass(), '#c8a24e').cyl(0, 4.45, 1.27, 0.05, 0.05, 6.85, 8);
  /* on top a star that was never paid for */
  const star = (q: Builder, R: number, z0: number, z1: number) =>
    q.prism(
      Array.from({ length: 10 }, (_, i) => {
        const k = i % 2 ? R * 0.42 : R,
          t = PI / 2 + (i * PI) / 5;
        return [Math.cos(t) * k, Math.sin(t) * k] as [number, number];
      }),
      z0,
      z1,
    );
  b.push().t(0, 11.95, 1.0);
  b.use(enamel(), '#d8a83c');
  star(b, 0.62, -0.07, 0.07);
  if (shines) {
    G.panel(li, b, '#ffc860', 1.5, (q) => star(q, 0.5, -0.085, 0.085), { off: 0.12 });
    G.halo(li, at(0, 11.95, 1.0), 2.6, '#ffb45a', 0.32);
  }
  b.pop();
  /* a round window high up. When there is a picture on, it cannot keep still */
  b.push()
    .t(-3.3, 7.6, 0.0)
    .rx(PI / 2);
  b.use(brass(), '#c8a24e').cyl(0, 0, 0, 0.4, 0.4, 0.07, 22);
  b.use(mat(null, { rough: 0.1, env: 1.6, key: 'vistaglass' }), '#141c20').cyl(0, 0.045, 0, 0.31, 0.31, 0.03, 22);
  if (shines) G.panel(booth, b, '#cfdcf4', 1.5, (q) => q.cyl(0, 0.05, 0, 0.3, 0.3, 0.03, 22));
  b.pop();
  if (shines) G.panel(wall, b, '#ffd9a0', 0.8, (q) => q.pic(-7.3, 6.57, 0.026, 1.66, 4.0), { cut: BRICKS(true) });
  // ---- the frames
  const frame = (x: number, id: string | null, head: string, h = 1.24, y = 1.56, ww = (h * 340) / 510) => {
    b.use(brass(), '#b8903c');
    for (const s of [1, -1]) {
      b.box(x + s * (ww / 2 + 0.035), y - h / 2 - 0.07, 0.03, 0.07, h + 0.14, 0.06, { r: 0.012 });
      b.box(x, y + s * (h / 2 + 0.035) - 0.035, 0.03, ww, 0.07, 0.06, { r: 0.012 });
    }
    if (head) b.box(x, y + h / 2 + 0.08, 0.05, ww * 0.94, 0.16, 0.06, { r: 0.015 });
    const c = HEAD(head || ' '),
      cw = Math.min(ww * 0.86, (0.1 * c.w) / c.h);
    if (head) stick(b, c, x, y + h / 2 + 0.16, 0.084, cw, (cw * c.h) / c.w);
    if (id) {
      const p = filmCut(id);
      stick(b, p, x, y, 0.013, ww, h, shines ? '#d8d0c0' : '#ffffff');
      if (shines) G.panel(wall, b, '#ffe6c0', 0.78, (q) => q.pic(x, y, 0.017, ww, h), { cut: p });
    } else {
      b.use(mat('kraft', { rough: 1 }), '#6f5c42').pic(x, y, 0.009, ww, h);
    }
    if (shines) G.panel(wall, b, '#ffdca0', 2.4, (q) => q.box(x, y + h / 2 + 0.066, 0.072, ww * 0.8, 0.012, 0.03));
  };
  frame(-6.55, 'tenant', 'NOW');
  frame(-8.15, 'supper', 'NEXT');
  frame(-9.75, 'moon', 'IF IT COMES');
  frame(6.75, 'rain', 'BY REQUEST');
  frame(8.35, 'step', 'AGAIN');
  /* and this one is for people. There was a man in it who played two trumpets, in 1961 */
  const ST = { x: 4.8, y: 1.42, w: 0.56, h: 0.78 };
  frame(ST.x, null, '', ST.h, ST.y, ST.w);
  {
    const c = HEAD('TONIGHT IN PERSON');
    b.use(brass(), '#b8903c').box(ST.x, ST.y + ST.h / 2 + 0.08, 0.05, 0.9, 0.16, 0.05, { r: 0.015 });
    stick(b, c, ST.x, ST.y + ST.h / 2 + 0.16, 0.085, 0.84, (0.84 * c.h) / c.w);
  }
  // ---- what stands about
  b.push().t(-5.3, 0.012, 0.34).ry(0.14);
  stick(b, USHER(), 0.1, 1.12, 0, 1.32, 2.24);
  b.use(mat('plank'), '#8a6a44');
  b.box(-0.12, 0, -0.16, 0.34, 0.06, 0.34);
  b.push().t(-0.12, 0.04, -0.3).rx(0.22);
  b.box(0, 0, 0, 0.06, 1.5, 0.03);
  b.pop();
  b.solid(-0.12, 0, -0.05, 0.4, 2, 0.4, { nocam: true });
  b.pop();
  /* her box of letters, and the pole with the hook. It is not worth carrying them in */
  b.push().t(-10.3, 0.012, 0.36).ry(-0.2);
  b.use(mat('plank'), '#9a7a50');
  b.box(0, 0, 0, 0.62, 0.04, 0.4);
  for (const s of [1, -1]) {
    b.box(s * 0.3, 0, 0, 0.03, 0.34, 0.4);
    b.box(0, 0, s * 0.19, 0.6, 0.34, 0.025);
  }
  stick(b, NOTE('letters', ['LETTERS', 'too many J'], 200, 90), 0, 0.17, 0.206, 0.44, 0.2);
  b.use(enamel(), '#1c1816');
  const r = rng(26);
  for (let i = 0; i < 9; i++) {
    b.push()
      .t(-0.24 + i * 0.06, 0.12, r.s() * 0.06)
      .ry(1.4 + r.s() * 0.2)
      .rz(r.s() * 0.12);
    /* they are all of them J */
    b.box(0.03, 0, 0, 0.05, 0.33, 0.006);
    b.box(-0.04, 0.0, 0, 0.12, 0.05, 0.006);
    b.box(-0.09, 0.0, 0, 0.045, 0.12, 0.006);
    b.pop();
  }
  b.solid(0, 0, 0, 0.62, 0.34, 0.4, { nocam: true });
  b.pop();
  b.use(mat('wood', { rough: 0.7 }), '#b8904c').bar(-10.72, 0.02, 0.42, -10.62, 3.5, 0.05, 0.016, 6);
  b.use(brass(), '#c8a24e').tube(
    [
      [-10.62, 3.5, 0.05],
      [-10.617, 3.62, 0.05],
      [-10.6, 3.66, 0.09],
      [-10.6, 3.62, 0.13],
    ],
    0.009,
    5,
  );
  // ---- the box office is there in every weather
  b.push().t(0, 0, ZF).ry(PI);
  kiosk(w, b, { tag: asleep ? 'shop' : 'vista.tickets', on: !asleep });
  b.pop();
  b.use(mat(null, { rough: 0.05, transparent: true, opacity: 0.14, env: 2.2, key: 'cinglass' }));
  b.cast = false;
  b.pic(0, 1.53, Z - 0.02, 1.86, 1.08);
  b.cast = cast;
  b.use(brass(), '#c8a24e');
  b.box(0, 0.93, Z + 0.12, 1.98, 0.05, 0.3, { r: 0.015 });
  b.push()
    .t(0, 1.52, Z)
    .rx(PI / 2);
  b.lathe(
    0,
    0,
    0,
    [
      [0.09, -0.02],
      [0.09, 0.02],
      [0.075, 0.03],
      [0.0, 0.03],
    ],
    18,
  );
  b.pop();
  b.box(0, 0.985, Z + 0.0, 0.34, 0.09, 0.03, { r: 0.01 });
  stick(b, NOTE('card' + CARDS[v].join(), CARDS[v], 250, 160), -0.6, 1.3, Z - 0.005, 0.46, 0.3);
  // ---- the doors, and what is behind them
  const X: Vista = { id: 'vista', W: 22, D: 13, open, light: li, chase: { on: true }, star: { p: at(ST.x, ST.y, 0.02), yaw, w: ST.w, h: ST.h } };
  w.obj.vista = X;
  const other = NOTE('other', ['OTHER DOOR →'], 260, 70);
  const shut = (s: number) => {
    b.push().t(0, 0, ZF).ry(PI);
    for (const q of [1, -1]) leaf(b, s * FO.door + q * FO.dw * 0.25, FO.z0 - 0.03);
    b.pop();
    b.solid(-s * FO.door, 0, Z - 0.03, FO.dw, FO.dh, 0.08, { nocam: true });
  };
  /* one pair has been stuck since the frost of '79 */
  shut(1);
  stick(b, other, -FO.door, 1.52, Z + 0.03, 0.62, 0.17);
  if (!open) {
    shut(-1);
    /* a floor, a ceiling and a painted foyer behind the box office: it is dark in there, but it is not nothing */
    b.use(tile(), '#a89878').quad([-FO.X, 0.004, Z], [FO.X, 0.004, Z], [FO.X, 0.004, -3.4], [-FO.X, 0.004, -3.4]);
    b.use(mat('plaster', { rough: 0.95 }), '#8f8468');
    b.quad([-FO.X, FO.H, -3.4], [FO.X, FO.H, -3.4], [FO.X, FO.H, Z], [-FO.X, FO.H, Z]);
    for (const s of [1, -1]) b.box(s * (FO.X + 0.02), 0, (Z - 3.4) / 2, 0.04, FO.H, 3.4 + Z);
    const c = CARD();
    stick(b, c, 0, FO.H / 2, -3.38, 2 * FO.X, FO.H, v === 'day' ? '#5f5a58' : '#4a4440');
    if (shines) G.panel(wall, b, '#ffffff', 0.85, (q) => q.pic(0, FO.H / 2, -3.37, 2 * FO.X, FO.H), { cut: c });
    b.solid(0, 0, -3.5, 2 * FO.X, FO.H, 0.2);
  } else inside(w, X, at, yaw);
  /* a little life in it: V, I, S, T, A, all of them, twice off, and again; and the bulbs run */
  if (shines) {
    let t = 1.2,
      step = 0,
      c = 0;
    w.ups.push((dt, T) => {
      const calm = E.pool?.steady;
      t += dt;
      const k = t % 9.5;
      neon.forEach((n, i) => {
        const lit = calm || (k > 0.5 * i && k < 7.6) || (k > 7.85 && k < 8.1) || (k > 8.35 && k < 8.6);
        /* the I has a cold */
        n.on = li.on && lit && !(i === 1 && !calm && Math.sin(T * 1.7) + Math.sin(T * 3.9) > 1.72);
      });
      c -= dt;
      if (c <= 0) {
        c = 0.3;
        step = (step + 1) % 3;
      }
      chase.forEach((n, i) => (n.on = li.on && X.chase.on && (calm || i !== step)));
      booth.on = li.on;
    });
  }
  mark('vista.entry', FO.door, 0.75, PI);
  mark('vista.queue', 0, 0.1, PI);
  mark('vista.window', -0.1, -(FO.z0 + 0.76) + ZF, 0);
  mark('vista.usher', -4.95, 1.35, PI);
  mark('vista.star', ST.x, 0.95, PI);
  mark('vista.letters', -10.2, 1.15, PI);
  mark('vista.bulb', -4.33, 0.75, PI);
  b.pop();
  return X;
}
/** the foyer, two doors that open for whoever walks up to them, and a painted view of it for the far side of the street */
function inside(w: World, X: Vista, at: (x: number, y: number, z: number) => THREE.Vector3, yaw: number) {
  const b = w.b,
    g = new THREE.Group();
  const R = w.room(0, -3.2, 9.5, (q) => {
    const keep = w.b,
      was = w.marks['vista.door'];
    w.b = q;
    q.push().t(0, 0, ZF).ry(PI);
    X.foyer = foyer(w, q, { id: 'vista', g, town: true, lit: true });
    q.pop();
    w.b = keep;
    /* turned round, its second door is the one that opens */
    w.marks['vista.in'] = w.marks['vista.door2'];
    delete w.marks['vista.door2'];
    if (was) w.marks['vista.door'] = was;
  });
  R.g.add(g);
  X.room = R;
  /* the floor must hold even when nobody draws it */
  b.solid(0, -1, Z - 3.2, 2 * FO.X, 1.006, 6.4);
  b.solid(-5.6, -1, -1.75, 1.6, 1.006, 1.4);
  const c = CARD(),
    alt = new THREE.Group(),
    k = new Builder();
  k.use(sheetGlow(c.page, 0.85)).pic(0, 0, 0, 2 * FO.X, FO.H, c.u0, c.v0, c.u1, c.v1);
  k.build(alt);
  alt.position.copy(at(0, FO.H / 2, -3.3));
  alt.rotation.y = yaw;
  w.scene.add(alt);
  R.alt = alt;
  alt.visible = false;
  /* the doors */
  const leaves = [1, -1].map((q) => {
    const k = new Builder(),
      n = new THREE.Group();
    leaf(k, -q * FO.dw * 0.25, 0);
    k.build(n);
    n.position.copy(at(FO.door + (q * FO.dw) / 2, 0, Z - 0.03));
    n.rotation.y = yaw;
    n.traverse((o) => {
      o.castShadow = false;
      if ((o as THREE.Mesh).isMesh) o.matrixAutoUpdate = true;
    });
    w.scene.add(n);
    return { n, q };
  });
  const mid = at(FO.door, 0, Z - 0.03),
    col = w.phys.box(mid.x, mid.z, FO.dw, 0.08, mid.y, mid.y + FO.dh, yaw, { nocam: true }) as Col;
  let a = 0,
    want = 0,
    held = false;
  X.doors = {
    open: (k = 1.35) => {
      held = true;
      want = k;
    },
    close: () => {
      held = false;
      want = 0;
    },
  };
  w.ups.push((dt) => {
    if (!held) {
      const r = want ? 2 : 1.5,
        near = (p: THREE.Vector3) => Math.hypot(p.x - mid.x, p.z - mid.z) < r && Math.abs(p.y - mid.y) < 1.4;
      const go = X.open && ((E.player.mode !== 'none' && near(E.player.pos)) || w.actors.some((q) => q.pos && q.speed > 0.2 && near(q.pos)));
      if (go !== !!want) {
        want = go ? 1.35 : 0;
        A.sfx(go ? 'door' : 'shut', { p: mid, v: 0.4 });
      }
    }
    col.off = !!want;
    if (Math.abs(a - want) < 0.001 && a === want) return;
    a = Math.abs(a - want) < 0.002 ? want : damp(a, want, 5, dt);
    for (const { n, q } of leaves) n.rotation.y = yaw + q * a;
  });
  const p = at(-FO.X - 1.4, 0, Z),
    q = at(FO.X, 0, ZF);
  w.zone('vista', [Math.min(p.x, q.x), Math.min(p.z, q.z), Math.max(p.x, q.x), Math.max(p.z, q.z)], {
    interior: true,
    amb: 'cinema',
    surf: 'carpet',
    exposure: 1.05,
  });
}
// ---------------------------------------------------------------- what can be touched
/** the front of the Vista, and its foyer when the doors are open. Call it once after `s.level('town', …)`; gives back a function that takes it all away */
export function vistaLife(s: Dir, o: { skip?: string[] } = {}) {
  const X = s.w.obj.vista as Vista | undefined;
  if (!X?.star) return () => {};
  const T = touching(s, 'vis-', o.skip),
    { say, put, clear } = T,
    m = s.w.marks,
    near = (n: string, y: number, k = 0.6) => {
      const [x, y0, z, a] = m[n];
      return V(x + Math.sin(a) * k, y0 + y, z + Math.cos(a) * k);
    };
  if (m['vista.usher']) {
    put('usher', near('vista.usher', 1.3, 0.8), 'Stand under his hand', async () => {
      await s.doc({
        kind: 'hand',
        title: 'On his sleeve, in pencil',
        body: [
          'R. Maki, 1958. *On a box. Does not count.*',
          'T. Pelto, 1965.',
          'Marisol, 1981. *Mamá still charges me half.*',
          'June M., 1985.',
          'Dez W., May 1986. *Measured twice.*',
          'Toby M. *not yet*',
          'Toby M. *not yet*',
          'Toby M. *not yet but I have new shoes*',
        ],
      });
      await say(USHERS);
    });
    put('letters', near('vista.letters', 0.6, 0.7), 'Look for an E', async () => {
      A.sfx('case', { p: near('vista.letters', 0.4, 0.7), v: 0.5 });
      await say(LETTERS);
    });
    put('star', X.star.p.clone(), 'Look at the frame', () => say(PERSON));
  }
  if (X.light.on && m['vista.bulb'])
    put('bulb', near('vista.bulb', 1.35, 0.7), 'One of them is loose', async () => {
      A.sfx('squeak', { p: near('vista.bulb', 1.35, 0.7), v: 0.4 });
      await s.wait(0.35);
      X.chase.on = !X.chase.on;
      A.sfx(X.chase.on ? 'relay' : 'click', { p: near('vista.bulb', 1.35, 0.7), v: 0.6 });
      await s.wait(0.7);
      await say(X.chase.on ? BACK : BULB);
    });
  const off = X.foyer ? foyerLife(s, X.foyer, T, true) : null;
  return () => {
    off?.();
    clear();
  };
}
const USHERS: By = {
  june: ['He used to have to look *up*.', 'His hand is exactly as high as he said it was.'],
  toby: ["Under! I'm still *under*. I'm a bargain.", 'If I jump I touch it. Jumping does not count.'],
  dez: ['Four feet eight inches. I have checked him against a ruler. He is right.', 'I miss being cheap.'],
  ray: ['...There was never any box.', 'It was a small box.'],
};
const LETTERS: By = {
  june: ['Nine Js. Nobody has ever needed nine Js.', 'J. J. J. That one is a fork.'],
  toby: ["You can turn a three around. That's what *I* did in kindergarten."],
  dez: ['E is the most common letter in the language. She has four. You need five to say *seven people*.'],
  ray: ['She is always one short. She has never said short of what.'],
};
const PERSON: By = {
  june: ['Nobody has been here in person since a man with two trumpets.'],
  toby: ['I could do that. What do they have to *do*?', 'I could be in person.'],
  dez: ['1961. Both at once. The second trumpet was mostly for show.'],
  ray: ['...'],
};
const BULB: By = {
  june: ["That wasn't me.", 'Okay, that was me.'],
  toby: ["It's all *one* bulb!", 'I turned off a *building*.'],
  dez: ['Series circuit. One goes out, they all go out. That is a terrible design.', 'It is also this town.'],
  ray: ['Tomás wired that. To save on wire.'],
};
const BACK: By = { june: ['Nobody saw anything.'], toby: ['I fixed it.'], dez: ['And there is your proof.'], ray: ['There.'] };
