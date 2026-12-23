// What the shops on Main Street put in their windows. One small painter for each trade, so that nobody has to read the sign.
//
// A painter stands on the floor of the window: x 0 in the middle, y 0 the floor, z 0 the glass, -z the back wall. `s.W`, `s.H`, `s.D` is how
// much room there is. Everything goes on the shared glow mesh, so a full window costs no draw call and no real light: it is bright when the shop's
// light is on, dim when it is off, and by day as bright as a shop looks from a sunny street.
//
// To add a trade: write a painter, give it a name in `SHOWS`, and use that name as `show` in the shop's front.
import { Color } from 'three';
import type { Builder } from '../gfx/builder';
import type { LightDef } from '../core/world';
import type { Glows } from './glows';
import { cut, fit, F, type Cut } from './signs';
import { PI, rng, TAU, type RNG } from '../core/util';
export interface Stage {
  G: Glows;
  /** the shop's light, or null when it has none now */
  l: LightDef | null;
  b: Builder;
  W: number;
  H: number;
  D: number;
  r: RNG;
  /** how bright it is without the light */
  dim: number;
  /** which day it is: 'mon', 'wed', 'sat' */
  day?: string;
  name: string;
  /** under water everything takes this color */
  hue?: string;
}
type G2 = CanvasRenderingContext2D;
const LIT = 1.12;
const hue = (s: Stage, c: string) => (s.hue ? '#' + new Color(c).multiply(new Color(s.hue)).getHexString() : c);
/** something solid, shaded as if the window's own lamp hung over it */
export const prop = (s: Stage, c: string, f: (b: Builder) => void) =>
  s.G.panel(s.l, s.b, hue(s, c), s.l ? LIT : s.dim, f, { off: s.dim / LIT, bake: true });
/** something flat with a picture on it */
export const flat = (s: Stage, c: Cut, x: number, y: number, z: number, w: number, h = (w * c.h) / c.w, k = 0.92) =>
  s.G.panel(s.l, s.b, hue(s, '#ffffff'), (s.l ? LIT : s.dim) * k, (b) => b.pic(x, y + h / 2, z, w, h), { off: s.dim / LIT, cut: c });
/** the back wall, painted. `g` measures 100 points to the meter */
const wall = (s: Stage, key: string, f: (g: G2, w: number, h: number) => void) => {
  const w = Math.round(s.W * 100),
    h = Math.round(s.H * 100);
  flat(s, cut('show' + key + w, w, h, f), 0, 0, -s.D + 0.02, s.W, s.H, 0.72);
};
/** floor, side walls, and the strip of light over the glass */
const room = (s: Stage, floor: string, side: string) => {
  const { W, H, D } = s;
  prop(s, floor, (b) => b.quad([-W / 2, 0, 0], [W / 2, 0, 0], [W / 2, 0, -D], [-W / 2, 0, -D]));
  prop(s, side, (b) => {
    b.quad([-W / 2, 0, 0], [-W / 2, 0, -D], [-W / 2, H, -D], [-W / 2, H, 0]);
    b.quad([W / 2, 0, -D], [W / 2, 0, 0], [W / 2, H, 0], [W / 2, H, -D]);
  });
  if (s.l) s.G.panel(s.l, s.b, '#fff0cc', 2.2, (b) => b.box(0, H - 0.05, -0.16, W * 0.9, 0.04, 0.07), { off: 0.05 });
};
/** a price, or a thought, on a card. Lines are divided by | ; the first one is the big one */
export const tag = (s: Stage, text: string, x: number, y: number, z: number, w = 0.34, h = 0.24, bg = '#f7efd8', fg = '#8c2f24') => {
  const L = text.split('|'),
    c = cut('tag' + text + bg, Math.round(w * 460), Math.round(h * 460), (g, a, e) => {
      g.fillStyle = bg;
      g.fillRect(0, 0, a, e);
      g.fillStyle = 'rgba(120,80,40,.16)';
      g.fillRect(0, e - 4, a, 4);
      const n = L.length + 0.7;
      L.forEach((t, i) => {
        g.fillStyle = i ? '#3a3228' : fg;
        fit(g, t, a / 2, (e * (i ? i + 1.25 : 0.72)) / n, a * 0.9, (e / n) * (i ? 0.82 : 1.12), F.mk);
      });
    });
  flat(s, c, x, y, z, w, h);
  prop(s, '#6a5038', (b) => b.box(x, y, z - 0.03, w * 0.3, 0.02, 0.05));
};
const box = (b: Builder, x: number, y: number, z: number, w: number, h: number, d: number, yaw = 0) => {
  if (!yaw) return void b.box(x, y, z, w, h, d);
  b.push().t(x, y, z).ry(yaw);
  b.box(0, 0, 0, w, h, d);
  b.pop();
};
/** shelves with things on them, in paint */
const shelves = (
  g: G2,
  w: number,
  h: number,
  o: { wood: string; back: string; rows: number[]; item: (x: number, y: number, r: RNG) => number; seed?: number },
) => {
  g.fillStyle = o.back;
  g.fillRect(0, 0, w, h);
  const r = rng(o.seed ?? 5);
  for (const y of o.rows) {
    g.fillStyle = 'rgba(0,0,0,.22)';
    g.fillRect(0, y + 5, w, 9);
    g.fillStyle = o.wood;
    g.fillRect(0, y, w, 6);
    for (let x = 8; x < w - 12;) x += o.item(x, y, r) + r.r(2, 8);
  }
};
const bottle = (cols: string[]) => (g: G2) => (x: number, y: number, r: RNG) => {
  const a = r.r(8, 16),
    h = r.r(18, 34);
  g.fillStyle = r.pick(cols);
  g.fillRect(x, y - h, a, h);
  g.fillRect(x + a * 0.32, y - h - 6, a * 0.36, 7);
  g.fillStyle = 'rgba(248,238,212,.8)';
  g.fillRect(x + 1, y - h * 0.62, a - 2, h * 0.34);
  return a;
};
const boxes =
  (cols: string[], lo = 14, hi = 34) =>
  (g: G2) =>
  (x: number, y: number, r: RNG) => {
    const a = r.r(lo, hi),
      h = r.r(16, 38);
    g.fillStyle = r.pick(cols);
    g.fillRect(x, y - h, a, h);
    g.fillStyle = 'rgba(255,250,235,.42)';
    g.fillRect(x + 2, y - h * 0.66, a - 4, 5);
    return a;
  };
/** wood panels, for the respectable */
const panelled = (g: G2, w: number, h: number, c: string, d: string) => {
  g.fillStyle = c;
  g.fillRect(0, 0, w, h);
  g.fillStyle = d;
  for (let x = 0; x < w; x += 64) {
    g.fillRect(x, 0, 3, h);
    g.fillRect(x + 12, 18, 42, 2);
    g.fillRect(x + 12, h - 80, 42, 2);
    g.fillRect(x + 12, 18, 2, h - 98);
    g.fillRect(x + 52, 18, 2, h - 98);
  }
  g.fillRect(0, h - 62, w, 4);
};
const photo = (g: G2, x: number, y: number, w: number, h: number, r: RNG, frame = '#3a2a1a') => {
  g.fillStyle = frame;
  g.fillRect(x - 3, y - 3, w + 6, h + 6);
  g.fillStyle = r.pick(['#c9bfa8', '#b7a98c', '#d2c6a8']);
  g.fillRect(x, y, w, h);
  g.fillStyle = 'rgba(60,44,30,.8)';
  const n = r.i(1, 3);
  for (let i = 0; i < n; i++) {
    const cx = x + (w * (i + 0.5)) / n;
    g.beginPath();
    g.arc(cx, y + h * 0.42, h * 0.14, 0, 7);
    g.fill();
    g.fillRect(cx - h * 0.18, y + h * 0.56, h * 0.36, h * 0.44);
  }
};
const FIVE = ['#a83a2c', '#2f5a5a', '#d9a03a', '#e8dcc0', '#4a5a34', '#6a3a4a', '#c8702c'];

/** pasteboard boxes: what a shop has that has not told us yet what it sells */
const dry = (s: Stage) => {
  room(s, '#8a6c4a', '#c9b48c');
  wall(s, 'dry' + s.name, (g, w, h) =>
    shelves(g, w, h, { wood: '#5a3a20', back: '#d9ac6e', rows: [64, 118, 172], item: boxes(FIVE)(g), seed: s.name.length * 7 }),
  );
  for (let i = 0; i < 6; i++) {
    const x = -s.W * 0.4 + (i * s.W * 0.8) / 5,
      z = s.r.r(-0.85, -0.3),
      a = s.r.r(0.16, 0.3);
    prop(s, s.r.pick(FIVE), (b) => box(b, x, 0, z, a, a * s.r.r(0.8, 1.6), a * 0.7, s.r.r(-0.3, 0.3)));
  }
};

/** Lund's Drugs: show globes, a mortar as big as a bucket, and winter coming */
const drugs = (s: Stage) => {
  room(s, '#e6e0cc', '#cfe0d2');
  wall(s, 'drugs', (g, w, h) => {
    shelves(g, w, h, {
      wood: '#6a4a2c',
      back: '#dfe8d4',
      rows: [58, 104, 150],
      item: bottle(['#7a4a22', '#2f6a5a', '#35507a', '#8c3a2c', '#c9c0a8'])(g),
      seed: 12,
    });
    g.fillStyle = '#6a4a2c';
    g.fillRect(0, 164, w, h - 164);
    g.fillStyle = '#8a6440';
    for (let x = 6; x < w - 20; x += 42)
      for (const y of [170, 192]) {
        g.fillRect(x, y, 36, 18);
        g.fillStyle = '#e2c47c';
        g.fillRect(x + 15, y + 7, 6, 4);
        g.fillStyle = '#8a6440';
      }
  });
  const { W } = s;
  /* three show globes */
  ['#c8342c', '#2f9a5a', '#2f6ac0'].forEach((c, i) => {
    const x = -W * 0.36 + i * 0.52;
    prop(s, c, (b) => {
      b.lathe(
        x,
        0.92,
        -0.55,
        [
          [0.03, 0],
          [0.14, 0.1],
          [0.16, 0.2],
          [0.08, 0.33],
          [0.035, 0.42],
          [0.04, 0.5],
        ],
        12,
      );
    });
    prop(s, '#d9b25a', (b) => {
      b.cyl(x, 0.88, -0.55, 0.08, 0.05, 0.05, 10);
      b.lathe(
        x,
        1.41,
        -0.55,
        [
          [0.045, 0],
          [0.05, 0.03],
          [0.012, 0.1],
          [0.001, 0.13],
        ],
        8,
      );
    });
  });
  prop(s, '#7a5230', (b) => {
    b.box(-W * 0.36 + 0.52, 0.8, -0.55, 1.5, 0.08, 0.36);
    for (const k of [-0.66, 0.66]) b.box(-W * 0.36 + 0.52 + k, 0, -0.55, 0.08, 0.8, 0.3);
  });
  /* the mortar */
  prop(s, '#d8a93c', (b) => {
    const x = W * 0.12;
    b.lathe(
      x,
      0,
      -0.55,
      [
        [0.2, 0],
        [0.21, 0.05],
        [0.12, 0.1],
        [0.2, 0.26],
        [0.27, 0.48],
        [0.3, 0.6],
        [0.31, 0.64],
        [0.27, 0.64],
        [0.2, 0.4],
      ],
      16,
    );
    b.bar(x + 0.05, 0.4, -0.5, x + 0.3, 1.0, -0.36, 0.045, 8);
    b.sphere(x + 0.31, 1.03, -0.35, 0.075, 0.075, 0.075, 8, 6);
  });
  /* cough drops, by the wall */
  const cb = cut('coughdrops', 120, 80, (g, w, h) => {
    g.fillStyle = '#7a2430';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#f0dcae';
    fit(g, 'Hargood’s', w / 2, h * 0.36, w * 0.86, 26, F.cap);
    fit(g, 'throat drops', w / 2, h * 0.7, w * 0.8, 17, F.ov, 700);
  });
  for (let r = 0; r < 4; r++)
    for (let i = 0; i < 4 - r; i++) {
      const x = W * 0.33 + (i - (3 - r) / 2) * 0.27,
        y = r * 0.17;
      prop(s, '#7a2430', (b) => b.box(x, y, -0.62, 0.25, 0.165, 0.14));
      flat(s, cb, x, y + 0.002, -0.547, 0.25, 0.162);
    }
  tag(s, 'Winter is coming|Your chest knows', W * 0.33, 0.72, -0.6, 0.62, 0.24);
  tag(s, 'Flu shots Thursday|be brave|bring the kids', -W * 0.4, 0, -0.16, 0.44, 0.34, '#ffffff', '#23583e');
};

/** the Marrow Current: a week of front pages and the machine they come from */
const current = (s: Stage) => {
  room(s, '#4a4038', '#8a7a62');
  wall(s, 'current', (g, w, h) => {
    g.fillStyle = '#a8804e';
    g.fillRect(0, 0, w, h);
    const r = rng(8);
    for (let i = 0; i < 700; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(80,50,20,.16)' : 'rgba(255,230,180,.13)';
      g.fillRect(r() * w, r() * h, 3, 2);
    }
    /* the county, with a pin where something happened */
    g.fillStyle = '#e6dcc0';
    g.fillRect(w - 190, 20, 170, 150);
    g.strokeStyle = '#7a8a8c';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(w - 186, 120);
    g.bezierCurveTo(w - 150, 90, w - 120, 140, w - 80, 100);
    g.bezierCurveTo(w - 60, 80, w - 40, 110, w - 22, 96);
    g.stroke();
    for (let i = 0; i < 16; i++) {
      g.fillStyle = r() < 0.7 ? '#c8342c' : '#2f6ac0';
      g.beginPath();
      g.arc(w - 180 + r() * 150, 30 + r() * 128, 3.4, 0, 7);
      g.fill();
    }
  });
  const heads = [
    ['Council votes on lamps', 'again'],
    ['Pike, 41 inches', '“It looked at me,” says angler'],
    ['Ore dock: fence repaired', 'second time this fall'],
    ['Lantern Night at 35', 'two hundred lanterns, one bell'],
    ['Lake down nine feet', 'old fence posts seen off the pier'],
  ];
  heads.forEach(([a, c], i) => {
    const x = -s.W * 0.42 + i * 0.68;
    if (x > s.W / 2 - 2.2) return;
    flat(s, page(a, c, i), x + 0.1, 0.92 + (i % 2) * 0.05, -s.D + 0.05, 0.56);
  });
  /* the big one, today's, on an easel */
  const [t, u] = headline(s.day);
  flat(s, page(t, u, 9, true), s.W * 0.13, 0.52, -0.5, 0.74);
  prop(s, '#6a4a2c', (b) => {
    b.box(s.W * 0.13, 0.47, -0.5, 0.84, 0.04, 0.09);
    for (const k of [1, -1]) b.bar(s.W * 0.13 + k * 0.32, 0, -0.42, s.W * 0.13 + k * 0.1, 1.72, -0.58, 0.016, 5);
    b.bar(s.W * 0.13, 0, -0.95, s.W * 0.13, 1.6, -0.6, 0.016, 5);
  });
  typewriter(s, -s.W * 0.18, 0, -0.42);
  /* tied bundles */
  for (const [x, y] of [
    [s.W * 0.36, 0],
    [s.W * 0.36, 0.24],
    [s.W * 0.36 + 0.4, 0],
  ]) {
    prop(s, '#dcd4be', (b) => box(b, x, y, -0.55, 0.36, 0.23, 0.46, y ? 0.12 : 0));
    prop(s, '#8a6a3a', (b) => {
      box(b, x, y - 0.002, -0.55, 0.365, 0.236, 0.02, y ? 0.12 : 0);
      box(b, x, y - 0.002, -0.55, 0.02, 0.236, 0.465, y ? 0.12 : 0);
    });
  }
  tag(s, 'Back issues|1889 to last week|ask inside', s.W * 0.36, 0.5, -0.5, 0.42, 0.3);
};
/** the front page for a day. Newspaper box, shop windows and doorsteps all show the same one */
export const headline = (day?: string): [string, string] =>
  day === 'wed'
    ? ['Boy, 9, still missing', 'Whole town out looking. Bring a light']
    : day === 'sat'
      ? ['Found', 'Toby Maki is home. Nobody asks how']
      : day === 'fri'
        ? ['Lantern Night, again', 'Council: “It was an accident. We think”']
        : ['Lake down nine feet', 'Old Marrow’s fence posts seen off the pier'];
export const page = (head: string, sub: string, seed = 1, big = false): Cut =>
  cut('page' + head + (big ? 'B' : ''), big ? 224 : 150, big ? 300 : 200, (g, w, h) => {
    const r = rng(seed * 13 + 3);
    g.fillStyle = '#efe8d2';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#1f1c18';
    fit(g, 'Marrow Current', w / 2, h * 0.075, w * 0.88, h * 0.1, F.cap);
    g.fillRect(w * 0.05, h * 0.135, w * 0.9, 1.5);
    const long = head.length > 15,
      cutAt = long ? head.lastIndexOf(' ', Math.ceil(head.length * 0.62)) : -1;
    if (cutAt > 0) {
      fit(g, head.slice(0, cutAt), w / 2, h * 0.21, w * 0.9, h * 0.11, F.ov, 800);
      fit(g, head.slice(cutAt + 1), w / 2, h * 0.31, w * 0.9, h * 0.11, F.ov, 800);
    } else fit(g, head, w / 2, h * 0.255, w * 0.9, h * 0.19, F.ov, 800);
    fit(g, sub, w / 2, h * 0.4, w * 0.9, h * 0.045, F.ov, 600);
    g.fillStyle = '#a89c82';
    g.fillRect(w * 0.06, h * 0.45, w * 0.5, h * 0.27);
    g.fillStyle = 'rgba(40,34,26,.55)';
    g.beginPath();
    g.moveTo(w * 0.06, h * 0.66);
    g.lineTo(w * 0.24, h * 0.56);
    g.lineTo(w * 0.38, h * 0.62);
    g.lineTo(w * 0.56, h * 0.54);
    g.lineTo(w * 0.56, h * 0.72);
    g.lineTo(w * 0.06, h * 0.72);
    g.fill();
    g.fillStyle = 'rgba(40,36,30,.62)';
    for (let c = 0; c < 3; c++)
      for (let y = c < 2 ? h * 0.76 : h * 0.46; y < h * 0.95; y += h * 0.024) g.fillRect(w * (0.06 + c * 0.31), y, w * 0.26 * r.r(0.6, 1), 1.6);
  });
const typewriter = (s: Stage, x: number, y: number, z: number) => {
  prop(s, '#22282a', (b) => {
    b.push().t(x, y, z).ry(-0.25);
    b.prism(
      [
        [-0.2, 0],
        [0.2, 0],
        [0.2, 0.16],
        [0.02, 0.18],
        [-0.2, 0.07],
      ].map(([a, c]) => [a, c]),
      -0.24,
      0.24,
    );
    b.pop();
  });
  prop(s, '#e8e0cc', (b) => {
    b.push()
      .t(x, y, z)
      .ry(-0.25 - PI / 2);
    for (let i = 0; i < 9; i++)
      for (let j = 0; j < 3; j++) b.cyl(-0.19 + i * 0.046 + j * 0.01, 0.075 + j * 0.028, 0.17 - j * 0.045, 0.016, 0.016, 0.014, 6);
    b.quad([-0.12, 0.2, -0.13], [0.12, 0.2, -0.13], [0.12, 0.5, -0.19], [-0.12, 0.5, -0.19]);
    b.pop();
  });
  prop(s, '#4a5254', (b) => {
    b.push()
      .t(x, y, z)
      .ry(-0.25 - PI / 2);
    b.push()
      .t(0, 0.21, -0.12)
      .rz(PI / 2);
    b.cyl(0, -0.28, 0, 0.032, 0.032, 0.56, 8);
    b.pop();
    b.pop();
  });
};

/** Superior Savings: a toaster for every new account */
const bank = (s: Stage) => {
  room(s, '#6a2a30', '#8a5a34');
  wall(s, 'bank', (g, w, h) => {
    panelled(g, w, h, '#8a5a34', '#5c3a20');
    /* the vault, which everybody can see is shut */
    g.fillStyle = '#7c868a';
    g.beginPath();
    g.arc(w * 0.76, h * 0.46, 82, 0, 7);
    g.fill();
    g.fillStyle = '#a9b2b4';
    g.beginPath();
    g.arc(w * 0.76, h * 0.46, 68, 0, 7);
    g.fill();
    g.strokeStyle = '#59636a';
    g.lineWidth = 6;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + 0.3;
      g.beginPath();
      g.moveTo(w * 0.76, h * 0.46);
      g.lineTo(w * 0.76 + Math.cos(a) * 40, h * 0.46 + Math.sin(a) * 40);
      g.stroke();
    }
    g.beginPath();
    g.arc(w * 0.76, h * 0.46, 40, 0, 7);
    g.stroke();
    g.fillStyle = '#f2e8cc';
    g.fillRect(w * 0.1, 26, 170, 104);
    g.fillStyle = '#23405a';
    fit(g, 'Passbook  5.5 %', w * 0.1 + 85, 48, 150, 22, F.ov, 800);
    fit(g, 'Christmas club  6 %', w * 0.1 + 85, 78, 150, 19, F.ov, 700);
    fit(g, 'Mortgages: come in and sit down', w * 0.1 + 85, 108, 154, 15, F.ov, 600);
  });
  const toaster = (x: number, y: number, z: number) => {
    prop(s, '#d4dcde', (b) => b.box(x, y + 0.02, z, 0.33, 0.21, 0.2, { r: 0.05 }));
    prop(s, '#24282a', (b) => {
      b.box(x, y, z, 0.3, 0.03, 0.18);
      for (const k of [-0.035, 0.035]) b.box(x, y + 0.226, z + k, 0.22, 0.006, 0.026);
      b.box(x + 0.175, y + 0.12, z, 0.03, 0.025, 0.05);
    });
  };
  prop(s, '#8c2f3c', (b) => {
    b.box(-s.W * 0.06, 0, -0.62, 1.7, 0.22, 0.62);
    b.box(-s.W * 0.06, 0.22, -0.66, 1.15, 0.22, 0.44);
    b.box(-s.W * 0.06, 0.44, -0.7, 0.6, 0.22, 0.3);
  });
  for (const x of [-0.62, -0.21, 0.21, 0.62]) toaster(-s.W * 0.06 + x, 0.22, -0.44);
  for (const x of [-0.38, 0.38]) toaster(-s.W * 0.06 + x, 0.44, -0.6);
  toaster(-s.W * 0.06, 0.66, -0.68);
  /* two slices, for the look of it */
  prop(s, '#c98a4a', (b) => {
    for (const k of [-0.035, 0.035]) b.box(-s.W * 0.06, 0.87, -0.68 + k, 0.17, 0.1, 0.02, { r: 0.008 });
  });
  tag(s, 'Open an account|Take a toaster', -s.W * 0.06, 1.12, -0.7, 0.86, 0.34, '#f7efd8', '#23405a');
  /* a row of banks for small change */
  for (let i = 0; i < 4; i++) {
    const x = s.W * 0.26 + i * 0.27,
      k = i === 3 ? 0.7 : 1;
    prop(s, ['#d98a8a', '#d9b0a0', '#c97a80', '#e0a890'][i], (b) => {
      b.sphere(x, 0.12 * k, -0.4, 0.11 * k, 0.09 * k, 0.085 * k, 10, 7);
      b.cyl(x - 0.1 * k, 0.09 * k, -0.37, 0.03, 0.03, 0.05, 6);
      for (const [a, c] of [
        [-0.05, -0.04],
        [0.05, -0.04],
        [-0.05, 0.04],
        [0.05, 0.04],
      ])
        b.cyl(x + a * k, 0, -0.4 + c * k, 0.02, 0.022, 0.06, 5);
    });
  }
  tag(s, 'Limit one|per family|(yes, Eino)', -s.W * 0.42, 0, -0.3, 0.36, 0.3);
};

/** Ideal Cleaners: numbers, shirts, and one dress nobody came back for */
const cleaners = (s: Stage) => {
  room(s, '#c9d2cc', '#8fb4b0');
  wall(s, 'cleaners', (g, w, h) => {
    g.fillStyle = '#a9c8c2';
    g.fillRect(0, 0, w, h);
    const r = rng(31);
    for (const y of [22, 116]) {
      g.fillStyle = '#6a7674';
      g.fillRect(0, y, w, 4);
      for (let x = 6; x < w - 16; x += r.r(11, 19)) {
        g.fillStyle = r.pick(['#e8e4d8', '#c9d2dc', '#5a6a7c', '#8a5a4a', '#3c4440', '#d8c8a0', '#7a8a70']);
        const l = r.r(48, 78);
        g.beginPath();
        g.moveTo(x + 6, y + 4);
        g.lineTo(x + 14, y + 14);
        g.lineTo(x + 14, y + l);
        g.lineTo(x, y + l);
        g.lineTo(x, y + 14);
        g.fill();
        g.fillStyle = '#f4d44a';
        g.fillRect(x + 4, y + 18, 6, 5);
      }
    }
  });
  const { W } = s;
  prop(s, '#8a9492', (b) => {
    b.push()
      .t(0, 1.95, -0.5)
      .rz(PI / 2);
    b.cyl(0, -W * 0.46, 0, 0.018, 0.018, W * 0.92, 6);
    b.pop();
  });
  const n = Math.floor(W / 0.42);
  for (let i = 0; i < n; i++) {
    const x = -W * 0.44 + (i * W * 0.88) / (n - 1),
      dress = i === n - 3,
      c = dress ? '#f6f0e4' : ['#e9e6da', '#a9bccb', '#d8cda8', '#eceae2', '#b8c4a8', '#e0b8a8'][i % 6],
      L = dress ? 1.45 : 0.78;
    prop(s, c, (b) => {
      b.push()
        .t(x, 1.86, -0.5)
        .ry(0.5 + 0.12 * Math.sin(i * 7));
      if (dress)
        b.surf(
          12,
          4,
          (u, v) => {
            const a = u * TAU,
              q = [0.1, 0.13, 0.09, 0.24, 0.36][Math.round(v * 4)],
              y = [-0.05, -0.2, -0.45, -1.0, -L][Math.round(v * 4)];
            return [Math.sin(a) * q * (1 + 0.08 * Math.sin(a * 6) * v), y, Math.cos(a) * q * 0.6];
          },
          { closed: true, flip: true },
        );
      else {
        b.prism(
          [
            [-0.17, -L],
            [0.17, -L],
            [0.17, -0.16],
            [0.05, -0.04],
            [-0.05, -0.04],
            [-0.17, -0.16],
          ],
          -0.03,
          0.03,
        );
        b.prism(
          [
            [0.17, -0.16],
            [0.15, -0.3],
            [0.19, -0.52],
            [0.26, -0.5],
          ],
          -0.022,
          0.022,
        );
        b.prism(
          [
            [-0.17, -0.16],
            [-0.26, -0.5],
            [-0.19, -0.52],
            [-0.15, -0.3],
          ],
          -0.022,
          0.022,
        );
      }
      b.pop();
    });
    prop(s, '#59625f', (b) => b.bar(x, 1.84, -0.5, x, 1.96, -0.5, 0.006, 4));
    const no = String(211 + i * 7);
    flat(
      s,
      cut('claim' + no, 40, 26, (g, w, h) => {
        g.fillStyle = '#f4d44a';
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#2a2a22';
        fit(g, no, w / 2, h / 2 + 1, w * 0.9, 20, F.ov, 800);
      }),
      x + 0.04,
      1.62,
      -0.4,
      0.1,
    );
  }
  tag(s, 'In by nine|out by five', -W * 0.36, 0, -0.25, 0.5, 0.3, '#ffffff', '#2a6a6a');
  tag(s, 'Left over 90 days?|We start to wear it', W * 0.08, 0, -0.25, 0.62, 0.28);
  tag(s, 'No. 288 (dress)|since June 1979|please call', W * 0.36, 0, -0.32, 0.46, 0.32, '#ffffff', '#2a4a6a');
};

/** Dr. Aalto, dentist: the tooth */
const dentist = (s: Stage) => {
  room(s, '#d9d2c0', '#bcd0cc');
  wall(s, 'dentist', (g, w, h) => {
    g.fillStyle = '#c4d6d0';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#a4bcb6';
    g.fillRect(0, h * 0.62, w, h * 0.38);
    g.fillStyle = '#f4efe0';
    g.fillRect(w * 0.56, 16, w * 0.4, 132);
    g.fillStyle = '#2a5a5a';
    fit(g, 'No cavities club', w * 0.76, 32, w * 0.36, 20, F.cap);
    const r = rng(5);
    for (let i = 0; i < 12; i++) {
      const x = w * 0.585 + (i % 6) * w * 0.062,
        y = 50 + Math.floor(i / 6) * 48;
      g.fillStyle = '#fffaf0';
      g.fillRect(x - 2, y - 2, 28, 38);
      g.fillStyle = r.pick(['#8ab0c0', '#c0a88a', '#a0b48a', '#c09a9a']);
      g.fillRect(x, y, 24, 26);
      g.fillStyle = r.pick(['#e8bf9a', '#d9a880', '#f0cdb0']);
      g.beginPath();
      g.arc(x + 12, y + 13, 8, 0, 7);
      g.fill();
      g.strokeStyle = '#fff';
      g.lineWidth = 2.4;
      g.beginPath();
      g.arc(x + 12, y + 14, 4, 0.3, 2.8);
      g.stroke();
    }
  });
  const x = -s.W * 0.16;
  prop(s, '#3f6a68', (b) => b.cyl(x, 0, -0.62, 0.5, 0.46, 0.26, 20));
  prop(s, '#fdfaf0', (b) => {
    b.surf(
      24,
      12,
      (u, v) => {
        const a = u * TAU,
          ry = (v - 0.5) * PI,
          c = Math.cos(ry),
          lump = 1 + 0.1 * Math.cos(a * 4 + PI) * Math.max(0, v - 0.35);
        return [
          x + Math.sin(a) * c * 0.42 * lump,
          1.02 + Math.sin(ry) * 0.36 + 0.06 * Math.cos(a * 4) * Math.max(0, v - 0.6),
          -0.62 + Math.cos(a) * c * 0.36 * lump,
        ];
      },
      { closed: true },
    );
    for (const k of [1, -1]) {
      b.tube(
        [
          [x + k * 0.2, 0.92, -0.62],
          [x + k * 0.26, 0.6, -0.62],
          [x + k * 0.2, 0.25, -0.62],
        ],
        (t) => 0.2 - t * 0.13,
        12,
      );
    }
  });
  /* a brush for it */
  prop(s, '#d9503c', (b) => {
    b.push()
      .t(x + 1.02, 0, -0.72)
      .rz(-0.16)
      .rx(-0.1);
    b.box(0, 0, 0, 0.1, 1.72, 0.05, { r: 0.02 });
    b.pop();
  });
  prop(s, '#f4f4ea', (b) => {
    b.push()
      .t(x + 1.02, 0, -0.72)
      .rz(-0.16)
      .rx(-0.1);
    for (let i = 0; i < 6; i++) b.box(0, 1.28 + i * 0.07, 0.075, 0.085, 0.052, 0.1);
    b.pop();
  });
  tag(s, 'It hurts less|than you think', x - 1.0, 0, -0.3, 0.62, 0.34, '#ffffff', '#2a5a5a');
  /* sugar-free, and everybody knows */
  prop(s, '#e6ecec', (b) =>
    b.lathe(
      s.W * 0.36,
      0,
      -0.36,
      [
        [0.12, 0],
        [0.15, 0.06],
        [0.15, 0.2],
        [0.1, 0.25],
      ],
      14,
    ),
  );
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7,
      q = 0.05 + 0.04 * (i % 3);
    prop(s, ['#c8342c', '#d9a03a', '#2f9a5a', '#7a4a9a'][i % 4], (b) => {
      b.sphere(s.W * 0.36 + Math.cos(a) * q * 1.6, 0.36 + (i % 3) * 0.05, -0.36 + Math.sin(a) * q, 0.036, 0.036, 0.036, 7, 5);
    });
    prop(s, '#f4f4ea', (b) =>
      b.bar(
        s.W * 0.36 + Math.cos(a) * q,
        0.18,
        -0.36 + Math.sin(a) * q * 0.6,
        s.W * 0.36 + Math.cos(a) * q * 1.6,
        0.34 + (i % 3) * 0.05,
        -0.36 + Math.sin(a) * q,
        0.006,
        4,
      ),
    );
  }
  tag(s, 'Sugar free|(sorry)', s.W * 0.36, 0.0, -0.12, 0.3, 0.16);
};

/** Lake Loan: what people could do without, once */
const loan = (s: Stage) => {
  room(s, '#4a3a2c', '#6a5238');
  wall(s, 'loan', (g, w, h) => {
    g.fillStyle = '#7a6040';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#5c4630';
    for (let y = 8; y < h; y += 14) for (let x = 8 + ((y / 14) % 2) * 7; x < w; x += 14) g.fillRect(x, y, 2.4, 2.4);
    const r = rng(17);
    /* watches on a card */
    g.fillStyle = '#23303a';
    g.fillRect(w * 0.73, 22, 128, 92);
    for (let i = 0; i < 15; i++) {
      const x = w * 0.73 + 16 + (i % 5) * 24,
        y = 38 + Math.floor(i / 5) * 28;
      g.fillStyle = r.pick(['#d9b25a', '#cfd6d8']);
      g.fillRect(x - 2.5, y - 11, 5, 22);
      g.beginPath();
      g.arc(x, y, 6.5, 0, 7);
      g.fill();
      g.fillStyle = '#fbf6e6';
      g.beginPath();
      g.arc(x, y, 4.6, 0, 7);
      g.fill();
    }
  });
  const guitar = (x: number, c: string, tilt: number) => {
    prop(s, c, (b) => {
      b.push()
        .t(x, 1.02, -s.D + 0.16)
        .rz(tilt);
      b.prism(
        Array.from({ length: 22 }, (_, i) => {
          const a = (i / 22) * TAU,
            y = Math.sin(a) * 0.27,
            k = 0.19 - 0.05 * Math.exp(-((y - 0.03) ** 2) / 0.006) - (y > 0.08 ? 0.03 : 0);
          return [Math.cos(a) * k, y];
        }),
        -0.045,
        0.045,
      );
      b.pop();
    });
    prop(s, '#2a1c12', (b) => {
      b.push()
        .t(x, 1.02, -s.D + 0.16)
        .rz(tilt);
      b.box(0, 0.1, 0.05, 0.05, 0.72, 0.02);
      b.box(0, 0.8, 0.045, 0.075, 0.14, 0.02);
      b.push()
        .t(0, 0.03, 0.047)
        .rx(PI / 2);
      b.cyl(0, 0, 0, 0.05, 0.05, 0.002, 12);
      b.pop();
      b.box(0, -0.14, 0.05, 0.13, 0.02, 0.012);
      b.pop();
    });
  };
  guitar(-s.W * 0.38, '#b8682c', 0.06);
  guitar(-s.W * 0.38 + 0.62, '#7a2a20', -0.05);
  guitar(-s.W * 0.38 + 1.24, '#d8b070', 0.04);
  /* the accordion that will be played on Friday, if somebody has forty dollars */
  const ax = s.W * 0.06;
  prop(s, '#8c2430', (b) => {
    b.box(ax - 0.27, 0.02, -0.5, 0.14, 0.42, 0.22, { r: 0.02 });
    b.box(ax + 0.27, 0.02, -0.5, 0.14, 0.42, 0.22, { r: 0.02 });
  });
  prop(s, '#2a2422', (b) => {
    for (let i = 0; i < 9; i++) b.box(ax - 0.17 + i * 0.043, 0.04, -0.5, 0.022, 0.38, 0.2 - (i % 2) * 0.03);
  });
  prop(s, '#f4efe0', (b) => {
    for (let i = 0; i < 11; i++) b.box(ax + 0.27, 0.05 + i * 0.034, -0.375, 0.1, 0.027, 0.03);
  });
  tag(s, '$40|or a good story', ax, 0.47, -0.44, 0.34, 0.2);
  /* an outboard on a sawhorse */
  const ox = s.W * 0.32;
  prop(s, '#6a5038', (b) => {
    b.box(ox, 0.52, -0.8, 0.8, 0.09, 0.09);
    for (const k of [1, -1]) b.bar(ox + k * 0.32, 0.55, -0.8, ox + k * 0.4, 0, -0.62, 0.025, 5);
  });
  prop(s, '#2f6a68', (b) => {
    b.box(ox, 0.62, -0.72, 0.24, 0.3, 0.34, { r: 0.05 });
    b.box(ox, 0.1, -0.7, 0.07, 0.55, 0.12);
    b.sphere(ox, 0.08, -0.66, 0.05, 0.05, 0.16, 8, 6);
  });
  tag(s, 'Runs|when it wants to', ox + 0.02, 0.94, -0.6, 0.32, 0.18);
  /* one ring, by itself */
  prop(s, '#3a2440', (b) => {
    b.box(-s.W * 0.06, 0, -0.2, 0.26, 0.09, 0.2, { r: 0.02 });
    b.box(-s.W * 0.06, 0.09, -0.24, 0.2, 0.06, 0.06);
  });
  s.G.panel(
    s.l,
    s.b,
    '#ffe08a',
    s.l ? 2.6 : 1.1,
    (b) => {
      const p: number[][] = [];
      for (let i = 0; i <= 16; i++) p.push([-s.W * 0.06 + Math.cos((i / 16) * TAU) * 0.021, 0.125 + Math.sin((i / 16) * TAU) * 0.021, -0.18]);
      b.tube(p, 0.0045, 5, false);
    },
    { off: 0.2 },
  );
  tag(s, 'Not for sale', -s.W * 0.06, 0, -0.09, 0.2, 0.07);
};

/** Marrow Veterans' Hall */
const vets = (s: Stage) => {
  room(s, '#5a4a38', '#8a7a5c');
  wall(s, 'vets', (g, w, h) => {
    panelled(g, w, h, '#a07a4c', '#6e5030');
    const r = rng(46);
    for (let i = 0; i < 9; i++) photo(g, 20 + i * 62, 22 + (i % 2) * 8, 42, 52, r);
    g.fillStyle = '#1c1a18';
    for (const i of [2, 5, 6]) {
      g.beginPath();
      g.moveTo(20 + i * 62 + 42, 22 + (i % 2) * 8 + 34);
      g.lineTo(20 + i * 62 + 42, 22 + (i % 2) * 8 + 44);
      g.lineTo(20 + i * 62 + 22, 22 + (i % 2) * 8 + 56);
      g.lineTo(20 + i * 62 + 12, 22 + (i % 2) * 8 + 56);
      g.fill();
    }
  });
  const fb = cut('fishfry', 300, 330, (g, w, h) => {
    g.fillStyle = '#23302e';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#a07a4c';
    g.lineWidth = 14;
    g.strokeRect(0, 0, w, h);
    g.fillStyle = '#f6f0dc';
    fit(g, 'Friday', w / 2, 58, w * 0.8, 56, F.mk);
    fit(g, 'Fish fry', w / 2, 112, w * 0.8, 60, F.mk);
    g.fillStyle = '#f4d48a';
    fit(g, 'whitefish  slaw  rye', w / 2, 166, w * 0.8, 28, F.mk);
    fit(g, '$3.50   kids $2', w / 2, 204, w * 0.8, 30, F.mk);
    g.fillStyle = '#e8a0a0';
    fit(g, 'this Friday: outside,', w / 2, 254, w * 0.8, 25, F.mk);
    fit(g, 'by the stage', w / 2, 284, w * 0.8, 25, F.mk);
  });
  flat(s, fb, -s.W * 0.24, 0.32, -0.62, 1.12);
  prop(s, '#6a4a2c', (b) => {
    for (const k of [1, -1]) b.bar(-s.W * 0.24 + k * 0.42, 0, -0.5, -s.W * 0.24 + k * 0.42, 1.5, -0.68, 0.02, 5);
  });
  /* the flag, folded the way it is done */
  prop(s, '#6a4024', (b) =>
    b.prism(
      [
        [s.W * 0.1, 0],
        [s.W * 0.1 + 0.62, 0],
        [s.W * 0.1 + 0.31, 0.33],
      ],
      -0.62,
      -0.5,
    ),
  );
  prop(s, '#22335e', (b) =>
    b.prism(
      [
        [s.W * 0.1 + 0.05, 0.03],
        [s.W * 0.1 + 0.57, 0.03],
        [s.W * 0.1 + 0.31, 0.29],
      ],
      -0.5,
      -0.485,
    ),
  );
  prop(s, '#f4f0e4', (b) => {
    for (const [x, y] of [
      [0.2, 0.08],
      [0.31, 0.08],
      [0.42, 0.08],
      [0.26, 0.15],
      [0.37, 0.15],
      [0.31, 0.22],
    ])
      b.box(s.W * 0.1 + x, y - 0.012, -0.482, 0.024, 0.024, 0.006);
  });
  /* bowling, 1961, and a cup for the longest speech */
  [0, 1, 2].forEach((i) =>
    prop(s, i === 1 ? '#d8b24a' : '#cfd2d0', (b) =>
      b.lathe(
        s.W * 0.33 + i * 0.26,
        0,
        -0.55 + (i % 2) * 0.14,
        [
          [0.075, 0],
          [0.075, 0.07],
          [0.02, 0.1],
          [0.018, 0.19],
          [0.085, 0.27],
          [0.1, 0.4 + i * 0.03],
          [0.09, 0.4 + i * 0.03],
        ],
        12,
      ),
    ),
  );
  tag(s, 'Bingo Tuesday|no shouting', s.W * 0.4, 0, -0.2, 0.44, 0.24, '#ffffff', '#23405a');
};

/** Rose's: buckets, and the end of the season */
const roses = (s: Stage) => {
  room(s, '#7a8a6a', '#c8d0b0');
  wall(s, 'roses', (g, w, h) => {
    g.fillStyle = '#b9c8a0';
    g.fillRect(0, 0, w, h);
    const r = rng(9);
    for (let i = 0; i < 420; i++) {
      g.fillStyle = r.pick(['#4a6a34', '#5c7a3c', '#7a8c4a', '#3c5a30']);
      g.beginPath();
      g.ellipse(r() * w, r() * r() * h, r.r(4, 12), r.r(2, 5), r() * 6, 0, 7);
      g.fill();
    }
    /* ribbon, by the yard */
    for (let i = 0; i < 9; i++) {
      g.fillStyle = r.pick(['#c8342c', '#d9a03a', '#7a4a8a', '#f0e6d8', '#2f6a68']);
      g.fillRect(w * 0.6 + i * 22, 118, 16, 26);
      g.fillStyle = '#efe6cc';
      g.fillRect(w * 0.6 + i * 22 + 5, 114, 6, 34);
    }
  });
  const pot = (x: number, z: number, cols: string[], k = 1, tin = '#9aa4a2') => {
    prop(s, tin, (b) => b.cyl(x, 0, z, 0.13 * k, 0.17 * k, 0.32 * k, 12));
    const n = 9,
      q = rng(Math.round(x * 100) + 400);
    prop(s, '#4a6a34', (b) => b.sphere(x, 0.42 * k, z, 0.2 * k, 0.14 * k, 0.18 * k, 8, 5));
    for (let i = 0; i < n * 2; i++) {
      const a = i * 2.4,
        d = 0.05 + 0.19 * Math.sqrt(i / (n * 2));
      prop(s, q.pick(cols), (b) =>
        b.sphere(x + Math.cos(a) * d * k, (0.6 - d * 0.55 + q.r(-0.02, 0.04)) * k, z + Math.sin(a) * d * k, 0.048 * k, 0.036 * k, 0.048 * k, 6, 4),
      );
    }
  };
  const { W } = s;
  pot(-W * 0.38, -0.42, ['#7a4ab0', '#9a6ac8', '#5a3a98']);
  pot(-W * 0.38 + 0.44, -0.7, ['#b03a5a', '#d86a86'], 1.15);
  pot(-W * 0.38 + 0.9, -0.38, ['#e8a83a', '#d9782a', '#f0c860']);
  pot(W * 0.14, -0.72, ['#f4f0e4', '#e8e0c8'], 1.2, '#3f6a68');
  pot(W * 0.14 + 0.46, -0.42, ['#a8342c', '#c8502c', '#d9782a']);
  /* a wreath of bittersweet */
  prop(s, '#6a4a2c', (b) => {
    const p: number[][] = [];
    for (let i = 0; i <= 20; i++)
      p.push([W * 0.36 + Math.cos((i / 20) * TAU) * 0.24, 1.3 + Math.sin((i / 20) * TAU) * 0.24, -0.62 + 0.03 * Math.sin(i * 3)]);
    b.tube(p, 0.05, 6, false);
  });
  for (let i = 0; i < 26; i++) {
    const a = i * 0.97,
      d = 0.24 + 0.05 * Math.sin(i * 5);
    prop(s, i % 3 ? '#e0622a' : '#c8342c', (b) => b.sphere(W * 0.36 + Math.cos(a) * d, 1.3 + Math.sin(a) * d, -0.57, 0.021, 0.021, 0.021, 5, 4));
  }
  tag(s, 'Mums|2 for $5', -W * 0.12, 0, -0.18, 0.34, 0.22);
  tag(s, 'Asters|the last ones', -W * 0.42, 0, -0.14, 0.34, 0.2, '#ffffff', '#5a3a98');
  tag(s, 'For Friday:|order by Thursday', W * 0.36, 0, -0.3, 0.46, 0.24);
};

/** Bay Bakery: everything at once, under one lamp */
const bakery = (s: Stage) => {
  room(s, '#e6d2a8', '#ecdcb8');
  wall(s, 'bakery', (g, w, h) => {
    g.fillStyle = '#ecd9ae';
    g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (const y of [58, 112]) {
      g.fillStyle = 'rgba(90,50,16,.3)';
      g.fillRect(0, y + 5, w, 8);
      g.fillStyle = '#8a5c30';
      g.fillRect(0, y, w, 6);
      for (let x = 10; x < w - 30;) {
        const a = r.r(26, 44);
        g.fillStyle = r.pick(['#a8622c', '#8a4a22', '#c8843c', '#5a3218']);
        g.beginPath();
        g.ellipse(x + a / 2, y - 9, a / 2, r.r(9, 14), 0, 0, 7);
        g.fill();
        g.strokeStyle = 'rgba(255,230,180,.55)';
        g.lineWidth = 2;
        for (let i = 1; i < 4; i++) {
          g.beginPath();
          g.moveTo(x + (a * i) / 4 - 3, y - 16);
          g.lineTo(x + (a * i) / 4 + 3, y - 8);
          g.stroke();
        }
        x += a + r.r(3, 8);
      }
    }
  });
  const { W } = s;
  const table = (x: number, y: number, z: number, w: number, d: number) =>
    prop(s, '#f4ecd8', (b) => {
      b.box(x, y - 0.03, z, w, 0.03, d);
      b.box(x, 0, z, w - 0.08, y - 0.03, d - 0.08);
    });
  /* pasties, in rows, with their edges pinched */
  table(-W * 0.3, 0.42, -0.62, 1.5, 0.7);
  for (let i = 0; i < 12; i++) {
    const x = -W * 0.3 - 0.58 + (i % 6) * 0.232,
      z = -0.46 - Math.floor(i / 6) * 0.3;
    prop(s, i % 5 ? '#d08a3c' : '#b8702c', (b) => {
      b.sphere(x, 0.44, z, 0.1, 0.055, 0.075, 8, 5);
      for (let k = 0; k < 6; k++) b.sphere(x - 0.085 + k * 0.034, 0.485 + 0.014 * Math.sin((k / 5) * PI), z, 0.017, 0.015, 0.017, 5, 3);
    });
  }
  tag(s, 'Pasties 95¢|with rutabaga|without: also 95¢', -W * 0.3 - 0.36, 0.42, -0.2, 0.42, 0.27);
  /* the cake for Friday: the pier, the lake and one bell */
  table(W * 0.1, 0.34, -0.6, 0.8, 0.7);
  prop(s, '#fbf4e6', (b) => {
    b.cyl(W * 0.1, 0.34, -0.6, 0.31, 0.31, 0.15, 22);
    b.cyl(W * 0.1, 0.49, -0.6, 0.22, 0.22, 0.13, 20);
    b.cyl(W * 0.1, 0.62, -0.6, 0.13, 0.13, 0.12, 16);
  });
  prop(s, '#4a86a8', (b) => {
    b.cyl(W * 0.1, 0.485, -0.6, 0.312, 0.312, 0.012, 22);
    b.cyl(W * 0.1, 0.615, -0.6, 0.222, 0.222, 0.01, 20);
  });
  prop(s, '#d8a93c', (b) =>
    b.lathe(
      W * 0.1,
      0.75,
      -0.6,
      [
        [0.06, 0],
        [0.05, 0.02],
        [0.036, 0.07],
        [0.02, 0.1],
        [0.001, 0.11],
      ],
      10,
    ),
  );
  for (let i = 0; i < 12; i++)
    prop(s, '#f0a03a', (b) => b.sphere(W * 0.1 + Math.cos(i * 0.524) * 0.27, 0.515, -0.6 + Math.sin(i * 0.524) * 0.27, 0.017, 0.02, 0.017, 5, 4));
  tag(s, 'Do not touch|(Friday)', W * 0.1, 0.34, -0.2, 0.32, 0.18);
  /* donuts on a peg tree */
  const dx = W * 0.36;
  prop(s, '#8a5c30', (b) => {
    b.cyl(dx, 0, -0.5, 0.2, 0.2, 0.04, 14);
    b.cyl(dx, 0.04, -0.5, 0.02, 0.02, 0.95, 6);
  });
  for (let i = 0; i < 10; i++) {
    const a = (i % 5) * 1.257 + (i > 4 ? 0.6 : 0),
      y = i > 4 ? 0.42 : 0.78,
      c = ['#6a3a1c', '#e8b8b0', '#d9a860', '#f4ecdc', '#c8843c'][i % 5];
    prop(s, c, (b) => {
      b.push().t(dx, y, -0.5).ry(a);
      const p: number[][] = [];
      for (let k = 0; k <= 10; k++) p.push([Math.cos((k / 10) * TAU) * 0.055, Math.sin((k / 10) * TAU) * 0.055, 0.15]);
      b.tube(p, 0.03, 6, false);
      b.pop();
    });
  }
  tag(s, 'Nisu Saturdays|(gone by nine)', dx, 0, -0.14, 0.42, 0.22);
  /* the lamp that keeps them warm */
  prop(s, '#8c2f24', (b) => {
    b.bar(-W * 0.3, 2.2, -0.62, -W * 0.3, 1.42, -0.62, 0.01, 4);
    b.lathe(
      -W * 0.3,
      1.24,
      -0.62,
      [
        [0.2, 0],
        [0.18, 0.05],
        [0.07, 0.14],
        [0.03, 0.2],
      ],
      14,
    );
  });
  s.G.panel(s.l, s.b, '#ffd28a', s.l ? 5 : 2.4, (b) => b.sphere(-W * 0.3, 1.25, -0.62, 0.06, 0.05, 0.06, 8, 5));
};

/** Marrow Lanes: ten pins, and league night */
const lanes = (s: Stage) => {
  room(s, '#c89a5c', '#33506e');
  wall(s, 'lanes', (g, w, h) => {
    g.fillStyle = '#2a4460';
    g.fillRect(0, 0, w, h);
    /* lanes running away from you */
    for (let i = 0; i < 4; i++) {
      const x = w * (0.12 + i * 0.2);
      g.fillStyle = i % 2 ? '#d8a868' : '#cf9a58';
      g.beginPath();
      g.moveTo(x, h);
      g.lineTo(x + w * 0.16, h);
      g.lineTo(w * 0.46 + i * 12 + 9, h * 0.3);
      g.lineTo(w * 0.46 + i * 12, h * 0.3);
      g.fill();
    }
    g.fillStyle = '#f0e6cc';
    for (let i = 0; i < 4; i++) g.fillRect(w * 0.46 + i * 12 + 1, h * 0.24, 8, 14);
    g.fillStyle = '#f4ead0';
    g.fillRect(w * 0.72, 22, 190, 118);
    g.fillStyle = '#23405e';
    fit(g, 'League nights', w * 0.72 + 95, 42, 170, 24, F.cap);
    g.fillStyle = '#3a3228';
    ['Mon  Ladies of the Lake', 'Tue  Ore Dock Men', 'Wed  Church (all of them)', 'Thu  open, be nice'].forEach((t, i) =>
      fit(g, t, w * 0.72 + 95, 68 + i * 19, 176, 16, F.ov, 700),
    );
  });
  const pin = (x: number, y: number, z: number, k = 1) => {
    prop(s, '#fbf6ea', (b) =>
      b.lathe(
        x,
        y,
        z,
        [
          [0.03, 0],
          [0.055, 0.08],
          [0.06, 0.14],
          [0.03, 0.27],
          [0.028, 0.31],
          [0.036, 0.355],
          [0.001, 0.4],
        ].map(([a, c]) => [a * k, c * k]),
        9,
      ),
    );
    prop(s, '#c8342c', (b) => b.cyl(x, y + 0.262 * k, z, 0.0335 * k, 0.0315 * k, 0.022 * k, 9, { cap: false }));
  };
  const cx = -s.W * 0.1;
  for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) pin(cx + (i - r / 2) * 0.24, 0, -0.32 - r * 0.2);
  prop(s, '#2a3a8a', (b) => b.sphere(cx + 0.1, 0.12, -0.12, 0.12, 0.12, 0.12, 14, 10));
  prop(s, '#0c1020', (b) => {
    for (const [a, c] of [
      [0.07, 0.2],
      [0.11, 0.215],
      [0.1, 0.17],
    ])
      b.sphere(cx + a, c, -0.045 + (0.215 - c) * 0.3, 0.012, 0.012, 0.012, 6, 4);
  });
  /* rental shoes, by size, down to very small */
  for (let i = 0; i < 6; i++) {
    const x = s.W * 0.2 + i * 0.24,
      k = 1.15 - i * 0.09;
    for (const q of [-0.05, 0.05]) {
      prop(s, q < 0 ? '#b03428' : '#2f5a8a', (b) => b.box(x + q, 0.012, -0.42, 0.075 * k, 0.07 * k, 0.24 * k, { r: 0.02 }));
      prop(s, '#e8dcc0', (b) => b.box(x + q, 0, -0.42, 0.08 * k, 0.014, 0.25 * k));
    }
  }
  tag(s, 'Shoes 35¢|leave one of yours', s.W * 0.3, 0.16, -0.62, 0.5, 0.24);
  [0, 1, 2, 3].forEach((i) =>
    prop(s, '#d8b24a', (b) =>
      b.lathe(
        -s.W * 0.42 + i * 0.27,
        0,
        -0.62,
        [
          [0.07, 0],
          [0.07, 0.08 + i * 0.03],
          [0.018, 0.11 + i * 0.03],
          [0.016, 0.2 + i * 0.03],
          [0.07, 0.3 + i * 0.03],
          [0.08, 0.36 + i * 0.03],
        ],
        10,
      ),
    ),
  );
  tag(s, 'Lantern Night|two games for one', -s.W * 0.36, 0, -0.2, 0.52, 0.26, '#ffffff', '#23405e');
};

/** Pine Star, the five and dime: something for everybody, in one very small window */
const pinestar = (s: Stage) => {
  room(s, '#d8c8a4', '#7aa09a');
  wall(s, 'pinestar', (g, w, h) =>
    shelves(g, w, h, { wood: '#e8e0cc', back: '#8fb4ac', rows: [52, 100, 148], item: boxes(FIVE, 7, 15)(g), seed: 21 }),
  );
  const { W } = s;
  /* masks with elastic: a cat, a pumpkin, an owl */
  const mask = (k: string, c: string, d: string) =>
    cut('mask' + k, 110, 110, (g, w) => {
      g.fillStyle = c;
      g.beginPath();
      if (k === 'cat') {
        g.moveTo(16, 8);
        g.lineTo(44, 26);
        g.lineTo(66, 26);
        g.lineTo(94, 8);
        g.lineTo(98, 60);
        g.quadraticCurveTo(55, 118, 12, 60);
      } else g.ellipse(w / 2, 58, 46, 42, 0, 0, 7);
      g.fill();
      g.fillStyle = d;
      for (const e of [-1, 1]) {
        g.beginPath();
        if (k === 'pumpkin') {
          g.moveTo(55 + e * 32, 56);
          g.lineTo(55 + e * 10, 56);
          g.lineTo(55 + e * 20, 36);
        } else g.ellipse(55 + e * 20, 52, k === 'owl' ? 14 : 10, k === 'owl' ? 14 : 7, 0, 0, 7);
        g.fill();
      }
      if (k === 'pumpkin') {
        g.beginPath();
        g.moveTo(26, 72);
        for (let i = 0; i <= 8; i++) g.lineTo(26 + i * 7.2, i % 2 ? 78 : 70);
        g.lineTo(80, 82);
        g.quadraticCurveTo(55, 98, 30, 82);
        g.fill();
      } else {
        g.beginPath();
        g.moveTo(48, 66);
        g.lineTo(62, 66);
        g.lineTo(55, 78);
        g.fill();
      }
    });
  flat(s, mask('cat', '#2a2a30', '#f0d45a'), -W * 0.3, 1.3, -0.7, 0.3);
  flat(s, mask('pumpkin', '#e0782a', '#2a1408'), 0, 1.36, -0.72, 0.32);
  flat(s, mask('owl', '#8a6a48', '#f4ead0'), W * 0.3, 1.28, -0.7, 0.3);
  tag(s, 'Masks 79¢|one size fits one', 0, 1.06, -0.6, 0.5, 0.22);
  /* thread */
  for (let r = 0; r < 4; r++)
    for (let i = 0; i < 5 - r; i++)
      prop(s, ['#c8342c', '#2f6ac0', '#f0c84a', '#2f9a5a', '#7a4a9a', '#f4f0e4'][(i + r * 2) % 6], (b) =>
        b.cyl(-W * 0.26 + (i - (4 - r) / 2) * 0.1, r * 0.11, -0.4, 0.04, 0.04, 0.1, 8),
      );
  /* boots for the moon, or for February */
  for (const q of [0, 0.2]) {
    prop(s, '#c8ccd8', (b) => {
      b.box(W * 0.24 + q, 0.05, -0.42, 0.14, 0.34, 0.18, { r: 0.04 });
      b.box(W * 0.24 + q, 0.05, -0.34, 0.14, 0.13, 0.28, { r: 0.05 });
    });
    prop(s, '#2f5ab0', (b) => {
      b.box(W * 0.24 + q, 0.2, -0.42, 0.147, 0.05, 0.187);
      b.box(W * 0.24 + q, 0, -0.36, 0.15, 0.05, 0.32);
    });
  }
  tag(s, 'Everything|has a price', W * 0.02, 0, -0.16, 0.42, 0.2, '#ffffff', '#2f5a5a');
};
export const SHOWS: Record<string, (s: Stage) => void> = {
  boxes: dry,
  drugs,
  current,
  bank,
  cleaners,
  dentist,
  loan,
  vets,
  roses,
  bakery,
  lanes,
  pinestar,
};
