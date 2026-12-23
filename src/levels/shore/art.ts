// Everything written or painted at the shore, on one sheet. Where nothing is painted the sheet is clear, so that it can lie on a road.
import * as THREE from 'three';
import type { Builder } from '../../gfx/builder';
import { mat } from '../../gfx/materials';
import { age, F, fit, paint } from '../../kit/signs';
import { rng, TAU } from '../../core/util';
type G = CanvasRenderingContext2D;
type Cell = [x: number, y: number, w: number, h: number, f: (g: G, w: number, h: number) => void];
const S = 1024,
  INK = '#231c14';
const tx = (g: G, t: string, x: number, y: number, w: number, px: number, c = INK, f = F.ov, wt = 800, a?: CanvasTextAlign) => {
  g.fillStyle = c;
  fit(g, t, x, y, w, px, f, wt, a);
};
const ground = (g: G, w: number, h: number, c: string, seed = 1, k = 1) => {
  g.fillStyle = c;
  g.fillRect(0, 0, w, h);
  age(g, w, h, k, seed);
};
const seg = (g: G, x0: number, y0: number, x1: number, y1: number, c = INK, l = 2) => {
  g.strokeStyle = c;
  g.lineWidth = l;
  g.beginPath();
  g.moveTo(x0, y0);
  g.lineTo(x1, y1);
  g.stroke();
};
/** a luggage tag with a date and what it is */
const tag = (a: string, b: string) => (g: G, w: number, h: number) => {
  ground(g, w, h, '#e4cf9c', a.length + b.length, 0.5);
  tx(g, a, w / 2, h * 0.3, w * 0.86, 15, '#8a2f22', F.mk, 400);
  tx(g, b, w / 2, h * 0.68, w * 0.88, 18, '#2a2f52', F.mk, 400);
};
/** a date brushed on the road in white, and the line where the water stood that day */
const date = (t: string) => (g: G, w: number, h: number) => {
  const r = rng(t.length * 7 + t.charCodeAt(0));
  g.fillStyle = 'rgba(236,232,216,.92)';
  for (let x = 0; x < w; x += 3) {
    const k = 3.6 + 1.6 * Math.sin(x * 0.05) + r() * 2;
    if (r() > 0.05) g.fillRect(x, h - 12 + 2 * Math.sin(x * 0.021), 3.4, k);
  }
  g.save();
  g.translate(w * 0.5, h * 0.42);
  g.rotate(-0.02);
  tx(g, t, 0, 0, w * 0.8, 38, 'rgba(236,232,216,.94)', F.mk, 400);
  g.restore();
};
export const DATES = ['Aug 2', 'Aug 16', 'Labor Day', 'Sept 15', 'Oct 1', 'Oct 12', 'Oct 19'];
const CELLS: Record<string, Cell> = {
  rules: [
    0,
    0,
    256,
    320,
    (g, w, h) => {
      ground(g, w, h, '#efe2c4', 3, 0.8);
      tx(g, 'Boats', w / 2, 34, w * 0.8, 44, '#a83a2c', F.cap, 400);
      const l = [
        '1. Vests. All of you. The dog.',
        '2. Half a day, $4. All day, $7.',
        '3. What bites, you bail.',
        '4. Back *before* the lamps.',
        '5. If you see one out there,',
        '    you did not. Row home.',
      ];
      l.forEach((t, i) => tx(g, t.replace(/\*/g, ''), 18, 84 + i * 31, w - 34, 21, INK, F.mk, 400, 'left'));
      tx(g, 'W. Lund, Captain', w - 18, h - 40, w * 0.6, 19, '#2a2f52', F.mk, 400, 'right');
      tx(g, '(four rowboats)', w - 18, h - 18, w * 0.6, 15, '#6a5a4a', F.mk, 400, 'right');
    },
  ],
  notice: [
    256,
    0,
    256,
    320,
    (g, w, h) => {
      ground(g, w, h, '#f1ecdc', 5, 0.4);
      g.strokeStyle = INK;
      g.lineWidth = 3;
      g.strokeRect(9, 9, w - 18, h - 18);
      tx(g, 'Notice', w / 2, 38, w * 0.7, 36, INK, F.ov, 800);
      seg(g, 40, 60, w - 40, 60);
      const l = [
        'The level of Marrow Lake has',
        'been lowered nine feet for work',
        'on the gates.',
        '',
        'Keep off the exposed bottom.',
        '',
        'Things found there are to be left',
        'where they are. They are not lost.',
        '',
        'Until the work is done.',
      ];
      l.forEach((t, i) => tx(g, t, 22, 82 + i * 19.5, w - 42, 15.5, INK, F.cp, 400, 'left'));
      tx(g, 'Marrow Dam', w / 2, h - 32, w * 0.6, 17, INK, F.ov, 800);
    },
  ],
  sheet: [
    512,
    0,
    256,
    320,
    (g, w, h) => {
      ground(g, w, h, '#f4efdf', 7, 0.3);
      tx(g, 'Sign in. Sign out.', w / 2, 26, w * 0.86, 26, '#a83a2c', F.ov, 800);
      tx(g, 'We are not losing anybody else today.', w / 2, 47, w * 0.86, 14, INK, F.cp, 400);
      for (let i = 0; i < 15; i++) seg(g, 14, 72 + i * 16.4, w - 14, 72 + i * 16.4, 'rgba(60,80,120,.4)', 1);
      seg(g, w * 0.62, 58, w * 0.62, h - 14, 'rgba(160,50,40,.4)', 1);
      seg(g, w * 0.81, 58, w * 0.81, h - 14, 'rgba(160,50,40,.4)', 1);
      const n = [
        'Fern',
        'Toivo',
        'H. Aho',
        '',
        'L. Aho',
        'W. Pelto',
        'W. Lund',
        'Vera N.',
        'T. Koski',
        'Mrs. Dunn',
        'and Posy (6)',
        'Mr. Ostrander',
        'N. Pascoe',
        'Armand P.',
      ];
      const t = ['5:40', '5:40', '5:45', '', '5:45', '6:10', 'all night', '6:15', '6:15', '6:30', '6:30', '6:40', '6:40', '7:05'];
      n.forEach((q, i) => {
        tx(g, q, 18, 68 + i * 16.4, w * 0.54, 15, ['#2a2f52', '#3a2a22', '#1f3a4a'][i % 3], F.mk, 400, 'left');
        tx(g, t[i], w * 0.64, 68 + i * 16.4, w * 0.16, 13, '#2a2f52', F.mk, 400, 'left');
      });
    },
  ],
  map: [
    768,
    0,
    256,
    192,
    (g, w, h) => {
      ground(g, w, h, '#e9e2c6', 9, 0.4);
      for (let i = 1; i < 6; i++) {
        seg(g, (i * w) / 6, 0, (i * w) / 6, h, 'rgba(90,110,90,.22)', 1);
        seg(g, 0, (i * h) / 6, w, (i * h) / 6, 'rgba(90,110,90,.22)', 1);
      }
      g.fillStyle = '#a9c4cc';
      g.beginPath();
      g.moveTo(40, 66);
      g.bezierCurveTo(92, 40, 128, 62, 176, 48);
      g.bezierCurveTo(226, 40, 240, 80, 224, 118);
      g.bezierCurveTo(206, 158, 150, 146, 112, 158);
      g.bezierCurveTo(66, 170, 28, 140, 24, 108);
      g.bezierCurveTo(22, 88, 30, 72, 40, 66);
      g.fill();
      g.strokeStyle = '#5a7a86';
      g.lineWidth = 1.5;
      g.stroke();
      g.setLineDash([5, 4]);
      seg(g, 122, 54, 130, 150, '#8a5a3a', 2);
      g.setLineDash([]);
      seg(g, 0, 40, 256, 26, '#a83a2c', 3);
      seg(g, 122, 33, 122, 54, '#a83a2c', 3);
      seg(g, 122, 33, 110, 0, '#a83a2c', 2);
      tx(g, 'Marrow Lake', 122, 116, 90, 19, '#3a5a66', F.cap, 400);
      tx(g, 'Shoreline Road', 58, 27, 80, 11, INK, F.ov, 800);
      tx(g, 'Old Co. Rd. 9', 172, 44, 60, 9, INK, F.ov, 800);
      tx(g, 'Dam', 236, 104, 28, 11, INK, F.ov, 800);
      tx(g, 'Marrow', 206, 18, 44, 13, INK, F.ov, 800);
      tx(g, '(Old Marrow)', 134, 88, 60, 10, '#6a7a7e', F.ov, 800);
      tx(g, 'Marrow County. One inch is one mile.', 128, 182, 180, 10, INK, F.cp, 400);
    },
  ],
  price: [
    768,
    192,
    256,
    128,
    (g, w, h) => {
      ground(g, w, h, '#efe2c4', 11, 0.9);
      tx(g, 'Gone to look', w / 2, 34, w * 0.86, 32, '#a83a2c', F.mk, 400);
      tx(g, 'for the boy.', w / 2, 64, w * 0.8, 32, '#a83a2c', F.mk, 400);
      tx(g, 'Coffee is on. Help yourself.', w / 2, 100, w * 0.86, 18, INK, F.mk, 400);
    },
  ],
  hut: [
    0,
    320,
    512,
    128,
    (g, w, h) => {
      ground(g, w, h, '#efe2c4', 13, 0.9);
      g.strokeStyle = '#a83a2c';
      g.lineWidth = 6;
      g.strokeRect(8, 8, w - 16, h - 16);
      tx(g, 'Walt’s Bait', w * 0.5, 50, w * 0.76, 62, '#a83a2c', F.cap, 400);
      tx(g, 'boats  minnows  coffee', w * 0.5, 98, w * 0.76, 25, INK, F.ov, 800);
    },
  ],
  slow: [
    512,
    320,
    256,
    192,
    (g, w, h) => {
      ground(g, w, h, '#c9bd90', 15, 2);
      tx(g, 'Slow', w / 2, 58, w * 0.7, 74, '#2a2a22', F.ov, 800);
      tx(g, 'children', w / 2, 128, w * 0.84, 52, '#2a2a22', F.ov, 800);
      const r = rng(5);
      for (let i = 0; i < 60; i++) {
        g.fillStyle = `rgba(${60 + r() * 40},${66 + r() * 30},${44 + r() * 20},${0.12 + r() * 0.35})`;
        g.beginPath();
        g.ellipse(r() * w, h * (0.55 + 0.5 * r()), 4 + r() * 20, 3 + r() * 12, r() * 3, 0, TAU);
        g.fill();
      }
    },
  ],
  gauge: [
    960,
    320,
    64,
    704,
    (g, w, h) => {
      ground(g, w, h, '#efeadb', 17, 0.6);
      // thirteen feet, a hand's width each. The lake stands at three; it ought to stand at twelve
      for (let i = 0; i <= 13; i++) {
        const y = h - (i * h) / 13.5 - 4;
        g.fillStyle = INK;
        g.fillRect(0, y - 2, w * 0.5, 4);
        for (let k = 1; k < 5; k++) g.fillRect(0, y - 1 - (k * h) / 13.5 / 5, w * 0.22, 2);
        if (i) tx(g, String(i), w * 0.72, y, w * 0.5, 30, INK, F.ov, 800);
      }
      g.fillStyle = '#c23a28';
      g.fillRect(0, h - (12 * h) / 13.5 - 9, w, 10);
    },
  ],
  slate: [
    768,
    320,
    192,
    128,
    (g, w, h) => {
      ground(g, w, h, '#2a302e', 19, 0.5);
      const l = ['6:10   22 ft.  Silt. Road.', '6:45   31 ft.  Road. *Curb.*', '7:20'];
      l.forEach((t, i) => tx(g, t.replace(/\*/g, ''), 14, 28 + i * 34, w - 24, 20, '#dfe4da', F.mk, 400, 'left'));
    },
  ],
  donut: [
    768,
    448,
    192,
    96,
    (g, w, h) => {
      ground(g, w, h, '#f0d8d0', 21, 0.3);
      tx(g, 'Bay Bakery', w / 2, 40, w * 0.8, 34, '#a8485a', F.cap, 400);
      tx(g, 'yesterday’s, half price', w / 2, 74, w * 0.7, 14, '#8a4a50', F.ov, 800);
    },
  ],
  dive: [
    768,
    544,
    96,
    64,
    (g, w, h) => {
      g.fillStyle = '#c2352a';
      g.fillRect(0, 0, w, h);
      g.save();
      g.translate(w / 2, h / 2);
      g.rotate(0.58);
      g.fillStyle = '#f0ebe0';
      g.fillRect(-w, -8, w * 2, 16);
      g.restore();
    },
  ],
  hood: [
    864,
    544,
    96,
    64,
    (g, w, h) => {
      ground(g, w, h, '#f4efdf', 23, 0.4);
      tx(g, 'pins', w / 2, h * 0.36, w * 0.7, 22, '#2a2f52', F.mk, 400);
      tx(g, 'one each', w / 2, h * 0.7, w * 0.8, 17, '#2a2f52', F.mk, 400);
    },
  ],
};
const TAGS: [string, string, string][] = [
  ['teeth', 'Aug 9', 'Teeth, uppers'],
  ['golf', 'Aug 14', 'Golf balls, 31'],
  ['clock', 'Aug 22', 'Clock. Ten to two'],
  ['skate', 'Sept 6', 'One skate'],
  ['trophy', 'Sept 11', 'Bowling, 2nd'],
  ['lamp', 'Sept 28', 'Lamp. Was ON.'],
  ['back', 'Sept 28', 'Put it back.'],
  ['boot', 'Oct 4', 'Left boot. Dry'],
];
TAGS.forEach(([k, a, b], i) => (CELLS['t_' + k] = [512 + (i % 4) * 112, 640 + Math.floor(i / 4) * 64, 112, 60, tag(a, b)]));
DATES.forEach((t, i) => (CELLS['d_' + i] = [(i % 2) * 256, 448 + Math.floor(i / 2) * 64, 256, 62, date(t)]));
CELLS.prints = [
  0,
  720,
  256,
  128,
  (g, w, h) => {
    // a pair of small shoes, left and right, toes up
    for (const s of [0, 1]) {
      g.save();
      g.translate(w * (0.25 + 0.5 * s), h / 2);
      g.scale(s ? 1 : -1, 1);
      g.fillStyle = 'rgba(255,255,255,1)';
      g.beginPath();
      g.moveTo(-14, 6);
      g.bezierCurveTo(-23, -18, -18, -50, 2, -53);
      g.bezierCurveTo(24, -52, 24, -20, 15, 4);
      g.closePath();
      g.fill();
      g.beginPath();
      g.ellipse(0, 35, 14, 17, 0, 0, TAU);
      g.fill();
      g.restore();
    }
  },
];
let sheet: THREE.Texture | null = null;
const art = () =>
  (sheet ||= paint('shoreart', S, S, (g) => {
    g.clearRect(0, 0, S, S);
    for (const k in CELLS) {
      const [x, y, w, h, f] = CELLS[k];
      g.save();
      g.beginPath();
      g.rect(x, y, w, h);
      g.clip();
      g.translate(x, y);
      f(g, w, h);
      g.restore();
    }
  }));
export const uv = (k: string): [number, number, number, number] => {
  const c = CELLS[k];
  if (!c) throw new Error('no picture ' + k);
  const e = 1;
  return [(c[0] + e) / S, 1 - (c[1] + c[3] - e) / S, (c[0] + c[2] - e) / S, 1 - (c[1] + e) / S];
};
export const paper = () => mat(null, { map: art(), rough: 0.8, key: 'shoreart' });
/** the same sheet lying on the ground, clear where nothing is painted */
export const onRoad = () => mat(null, { map: art(), rough: 0.85, decal: true, alphaTest: 0.45, key: 'shoreroad' });
export const wetPrint = () => mat(null, { map: art(), rough: 0.06, decal: true, transparent: true, opacity: 0.62, key: 'shorewet' });
/** hang a picture facing +z, its middle at x, y */
export function pic(b: Builder, k: string, x: number, y: number, z: number, w: number, h: number, tint?: any) {
  b.use(paper(), tint);
  const u = uv(k);
  return b.pic(x, y, z, w, h, u[0], u[1], u[2], u[3]);
}
/** lay a picture on the ground or on a table. Its top points to -z */
export function flat(b: Builder, k: string, x: number, y: number, z: number, w: number, d: number, yaw = 0, m = paper(), tint?: any, half?: 0 | 1) {
  const u = uv(k),
    c = (u[0] + u[2]) / 2,
    a0 = half === 1 ? c : u[0],
    a1 = half === 0 ? c : u[2];
  b.push().t(x, y, z).ry(yaw);
  b.use(m, tint);
  b.quad([-w / 2, 0, d / 2], [w / 2, 0, d / 2], [w / 2, 0, -d / 2], [-w / 2, 0, -d / 2], [a0, u[1], a1, u[1], a1, u[3], a0, u[3]]);
  b.pop();
}
/** a board with an edge that hangs or stands, facing +z */
export function sign(b: Builder, k: string, x: number, y: number, z: number, w: number, h: number, frame = '#5a4c3a') {
  b.use(mat('wood', { rough: 0.85 }), frame);
  b.box(x, y - h / 2 - 0.025, z - 0.04, w + 0.05, h + 0.05, 0.035);
  pic(b, k, x, y, z, w, h);
}
