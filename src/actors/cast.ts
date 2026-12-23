import type { Look, Painter } from './character';
import { TAU, rng } from '../core/util';
// ---------- garment painters: g is clipped to a w*h cylindrical unwrap, u=.5 is the front
const shade = (g: CanvasRenderingContext2D, w: number, h: number, a = 0.18) => {
  for (let i = 0; i < 26; i++) {
    const x = (i * 97) % w,
      y = (i * 61) % h;
    const r = g.createRadialGradient(x, y, 0, x, y, w * 0.12);
    r.addColorStop(0, `rgba(0,0,0,${a * 0.35})`);
    r.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, w, h);
  }
  const v = g.createLinearGradient(0, 0, 0, h);
  v.addColorStop(0, 'rgba(255,255,255,.06)');
  v.addColorStop(1, `rgba(0,0,0,${a})`);
  g.fillStyle = v;
  g.fillRect(0, 0, w, h);
};
export const plain =
  (c: string, a = 0.18): Painter =>
  (g, w, h) => {
    g.fillStyle = c;
    g.fillRect(0, 0, w, h);
    shade(g, w, h, a);
  };
export const stripes =
  (c: string, c2: string, n = 7, k = 0.4): Painter =>
  (g, w, h) => {
    g.fillStyle = c;
    g.fillRect(0, 0, w, h);
    g.fillStyle = c2;
    for (let i = 0; i < n; i++) g.fillRect(0, ((i + 0.3) * h) / n, w, (h / n) * k);
    shade(g, w, h);
  };
export const denim =
  (c: string): Painter =>
  (g, w, h, r) => {
    g.fillStyle = c;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,20,.07)';
      g.fillRect(r() * w, r() * h, 1.6, 9);
    }
    const f = g.createRadialGradient(w / 2, h * 0.42, 5, w / 2, h * 0.42, w * 0.22);
    f.addColorStop(0, 'rgba(220,230,245,.24)');
    f.addColorStop(1, 'rgba(220,230,245,0)');
    g.fillStyle = f;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(200,140,60,.5)';
    g.lineWidth = 2;
    g.setLineDash([6, 4]);
    for (const x of [0.25, 0.75]) {
      g.beginPath();
      g.moveTo(w * x, 0);
      g.lineTo(w * x, h);
      g.stroke();
    }
    g.setLineDash([]);
    g.fillStyle = 'rgba(10,14,30,.35)';
    g.fillRect(0, h * 0.965, w, h * 0.035);
    shade(g, w, h, 0.14);
  };
export const plaid =
  (c: string, a: string, b: string, n = 9, m = 6): Painter =>
  (g, w, h) => {
    g.fillStyle = c;
    g.fillRect(0, 0, w, h);
    const sx = w / n,
      sy = h / m;
    g.globalAlpha = 0.62;
    g.fillStyle = a;
    for (let i = 0; i < n; i++) g.fillRect(i * sx, 0, sx * 0.5, h);
    for (let j = 0; j < m; j++) g.fillRect(0, j * sy, w, sy * 0.5);
    g.globalAlpha = 0.75;
    g.fillStyle = b;
    for (let i = 0; i < n; i++) g.fillRect((i + 0.73) * sx, 0, sx * 0.05, h);
    for (let j = 0; j < m; j++) g.fillRect(0, (j + 0.73) * sy, w, sy * 0.05);
    g.globalAlpha = 1;
    shade(g, w, h, 0.12);
  };
/** nordic yoke knit: snowflake bands computed on a stitch grid */
export const knit =
  (base: string, a: string, b: string, sleeve = false): Painter =>
  (g, w, h) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    const s = sleeve ? 6.4 : 6.2,
      nx = Math.floor(w / s / 16) * 16,
      sx = w / nx,
      sy = s * 0.95,
      ny = Math.floor(h / sy);
    const st = (i: number, j: number, c: string) => {
      g.fillStyle = c;
      g.fillRect(i * sx + 0.4, j * sy, sx - 0.8, sy - 0.7);
    };
    const T = [
      '...a...a...a...a',
      '..aaa.aaa.aaa.aa',
      '...a...a...a...a',
      '................',
      'b.......b.......',
      '.b.....b.b.....b',
      '..b...b...b...b.',
      '...b.b..a..b.b..',
      '....b..aaa..b...',
      '...b.b..a..b.b..',
      '..b...b...b...b.',
      '.b.....b.b.....b',
      'b.......b.......',
      '................',
      '...a...a...a...a',
      '..aaa.aaa.aaa.aa',
      '...a...a...a...a',
      '................',
      '.b.b.b.b.b.b.b.b',
      'b.b.b.b.b.b.b.b.',
      '................',
    ];
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const row = j - (sleeve ? 2 : 3);
        let ch = '.';
        if (row >= 0 && row < T.length) ch = T[row][i % 16];
        else if (row >= T.length && (row - T.length) % 7 === 3 && i % 8 === (((row / 7) | 0) % 2) * 4) ch = 'b';
        if (ch !== '.') st(i, j, ch === 'a' ? a : b);
        else {
          g.fillStyle = (i + j) % 2 ? 'rgba(255,255,255,.045)' : 'rgba(0,0,0,.07)';
          g.fillRect(i * sx, j * sy, sx * 0.5, sy);
        }
      }
    g.fillStyle = 'rgba(0,0,0,.18)';
    for (let i = 0; i < nx * 1.5; i++) g.fillRect((i * w) / (nx * 1.5), h * (sleeve ? 0.92 : 0.93), w / nx / 3.2, h * 0.08);
    shade(g, w, h, 0.12);
  };
/** hockey sweater: yoke, hem bands, front crest, back number */
export const jersey =
  (c: string, a: string, b: string, num: string): Painter =>
  (g, w, h) => {
    g.fillStyle = c;
    g.fillRect(0, 0, w, h);
    g.fillStyle = a;
    g.fillRect(0, 0, w, h * 0.2);
    g.fillStyle = b;
    g.fillRect(0, h * 0.2, w, h * 0.028);
    for (const [y, k, q] of [
      [0.76, 0.03, b],
      [0.79, 0.09, a],
      [0.88, 0.03, b],
    ] as any) {
      g.fillStyle = q;
      g.fillRect(0, h * y, w, h * k);
    }
    g.save();
    g.translate(w / 2, h * 0.5);
    g.fillStyle = b;
    g.beginPath();
    g.arc(0, 0, w * 0.082, 0, TAU);
    g.fill();
    g.fillStyle = a;
    g.beginPath();
    g.arc(0, 0, w * 0.072, 0, TAU);
    g.fill();
    g.fillStyle = b;
    g.font = `bold ${w * 0.085}px Georgia`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('M', 0, w * 0.006);
    g.restore();
    g.fillStyle = a;
    g.strokeStyle = b;
    g.lineWidth = 5;
    g.font = `900 ${h * 0.42}px Arial Black, Arial`;
    g.textBaseline = 'middle';
    for (const x of [0, w]) {
      g.textAlign = 'center';
      g.strokeText(num, x, h * 0.5);
      g.fillText(num, x, h * 0.5);
    }
    shade(g, w, h, 0.12);
  };
export const jerseySl =
  (c: string, a: string, b: string): Painter =>
  (g, w, h) => {
    g.fillStyle = c;
    g.fillRect(0, 0, w, h);
    g.fillStyle = a;
    g.fillRect(0, 0, w, h * 0.12);
    for (const [y, k, q] of [
      [0.55, 0.04, b],
      [0.59, 0.12, a],
      [0.71, 0.04, b],
    ] as any) {
      g.fillStyle = q;
      g.fillRect(0, h * y, w, h * k);
    }
    shade(g, w, h, 0.12);
  };
const shirtFront =
  (c: string, btn: string, pocket: boolean): Painter =>
  (g, w, h) => {
    g.fillStyle = c;
    g.fillRect(0, 0, w, h);
    shade(g, w, h, 0.14);
    g.fillStyle = 'rgba(0,0,0,.2)';
    g.fillRect(w * 0.488, 0, 2.5, h);
    g.fillRect(w * 0.511, 0, 2.5, h);
    g.fillStyle = btn;
    for (let i = 0; i < 7; i++) {
      g.beginPath();
      g.arc(w / 2, h * (0.06 + i * 0.14), 5, 0, TAU);
      g.fill();
    }
    if (pocket) {
      g.strokeStyle = 'rgba(0,0,0,.3)';
      g.lineWidth = 2.5;
      for (const x of [0.405, 0.545]) g.strokeRect(w * x, h * 0.26, w * 0.055, h * 0.15);
    }
  };
export const shirt = (c: string, btn = '#eee', pocket = true): Painter => front(shirtFront(c, btn, pocket), cuffed(c, 'rgba(0,0,0,.22)', 0.14));
/** cloth with something in front: the sleeves get the second one */
export const front = (p: Painter, sleeve: Painter): Painter => Object.assign(p, { sleeve });
/** a sleeve with a cuff */
const cuffed =
  (c: string, d = 'rgba(0,0,0,.3)', soft = 0.18): Painter =>
  (g, w, h, r) => {
    plain(c, soft)(g, w, h, r);
    g.fillStyle = d;
    g.fillRect(0, h * 0.9, w, 3);
    g.fillRect(w * 0.74, h * 0.9, 3, h * 0.1);
  };
export const workJacket = (c: string, d: string): Painter => front(workFront(c, d), cuffed(c, d));
const workFront =
  (c: string, d: string): Painter =>
  (g, w, h) => {
    g.fillStyle = c;
    g.fillRect(0, 0, w, h);
    shade(g, w, h, 0.2);
    g.strokeStyle = d;
    g.lineWidth = 3;
    for (const x of [0.17, 0.83]) {
      g.strokeRect(w * (x - 0.05), h * 0.66, w * 0.1, h * 0.22);
      g.beginPath();
      g.moveTo(w * (x - 0.05), h * 0.71);
      g.lineTo(w * (x + 0.05), h * 0.71);
      g.stroke();
    }
    g.beginPath();
    g.moveTo(0, h * 0.22);
    g.lineTo(w, h * 0.22);
    g.stroke();
    g.fillStyle = d;
    g.fillRect(0, h * 0.955, w, h * 0.045);
  };
const denimJ: Painter = front(
  (g, w, h, r) => {
    denim('#4e6d93')(g, w, h, r);
    g.strokeStyle = 'rgba(30,45,75,.65)';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(0, h * 0.27);
    g.lineTo(w, h * 0.27);
    g.stroke();
    const pins = ['#e4572e', '#f2c14e', '#efefe9', '#5fb49c', '#d64161'];
    [0.14, 0.17, 0.155, 0.85, 0.865].forEach((x, i) => {
      g.fillStyle = pins[i];
      g.beginPath();
      g.arc(w * x, h * (0.36 + (i % 3) * 0.075), 11, 0, TAU);
      g.fill();
      g.fillStyle = 'rgba(0,0,0,.55)';
      g.fillRect(w * x - 5, h * (0.36 + (i % 3) * 0.075) - 1.5, 10, 3);
    });
    g.fillStyle = 'rgba(30,45,75,.5)';
    g.fillRect(0, h * 0.95, w, h * 0.05);
  },
  cuffed('#4e6d93', 'rgba(30,45,75,.6)', 0.2),
);
const wool =
  (c: string): Painter =>
  (g, w, h) => {
    g.fillStyle = c;
    g.fillRect(0, 0, w, h);
    shade(g, w, h, 0.2);
    for (let i = 0; i < 1500; i++) {
      g.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.08)';
      g.fillRect((i * 71.7) % w, (i * 39.1) % h, 3, 2);
    }
  };
/** oatmeal tweed with a wine-red edge and big wooden buttons: Wren's coat, and nobody else's */
const tweed = (g: CanvasRenderingContext2D, w: number, h: number, k: number, edge = true) => {
  g.fillStyle = '#bda988';
  g.fillRect(0, 0, w, h);
  shade(g, w, h, k);
  const flecks = ['rgba(92,66,40,.30)', 'rgba(255,246,222,.34)', 'rgba(110,42,51,.26)', 'rgba(66,74,62,.24)'];
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = flecks[i % 4];
    g.fillRect((i * 71.7) % w, (i * 39.1 + (i % 7) * 13) % h, 2 + (i % 3), 2);
  }
  if (!edge) return;
  g.fillStyle = '#6e2a33';
  g.fillRect(w * 0.53, 0, 5, h);
  g.fillStyle = 'rgba(0,0,0,.22)';
  g.fillRect(w * 0.53 + 5, 0, 3, h);
};
const woodButton = (g: CanvasRenderingContext2D, x: number, y: number, r: number) => {
  g.fillStyle = 'rgba(0,0,0,.25)';
  g.beginPath();
  g.arc(x + 1.5, y + 2.5, r, 0, TAU);
  g.fill();
  g.fillStyle = '#5b3a22';
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
  g.strokeStyle = '#8a6238';
  g.lineWidth = 2;
  g.beginPath();
  g.arc(x, y, r * 0.66, 0, TAU);
  g.stroke();
  g.fillStyle = '#d9c49c';
  g.fillRect(x - 3.5, y - 1, 2.5, 2.5);
  g.fillRect(x + 1.5, y - 1, 2.5, 2.5);
};
const coatW: Painter = front(
  (g, w, h) => {
    tweed(g, w, h, 0.18);
    for (let i = 0; i < 3; i++) woodButton(g, w * 0.5, h * (0.18 + i * 0.27), 13);
  },
  (g, w, h) => {
    tweed(g, w, h, 0.18, false);
    g.fillStyle = '#6e2a33';
    g.fillRect(0, h * 0.95, w, h * 0.05);
  },
);
const skirtCoat: Painter = (g, w, h) => {
  tweed(g, w, h, 0.2);
  woodButton(g, w * 0.5, h * 0.2, 11);
};
const cardigan: Painter = front(
  (g, w, h) => {
    g.fillStyle = '#6b6047';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < w; i += 10) {
      g.fillStyle = 'rgba(0,0,0,.14)';
      g.fillRect(i, 0, 4, h);
    }
    shade(g, w, h, 0.16);
    g.fillStyle = '#4a4231';
    g.fillRect(0, h * 0.94, w, h * 0.06);
  },
  (g, w, h) => {
    g.fillStyle = '#6b6047';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < w; i += 14) {
      g.fillStyle = 'rgba(0,0,0,.14)';
      g.fillRect(i, 0, 5, h);
    }
    shade(g, w, h, 0.16);
    g.fillStyle = 'rgba(40,34,20,.4)';
    g.fillRect(0, h * 0.93, w, h * 0.07);
  },
);

export const CAST: Record<string, Look> = {
  june: {
    name: 'June',
    age: 12,
    h: 1.5,
    skin: '#e8b796',
    eye: '#5d7a5a',
    lips: '#c07465',
    freckles: true,
    build: 0.96,
    fem: 0.25,
    seed: 11,
    face: {
      jaw: 0.93,
      chin: 0.15,
      cheek: 0.75,
      nose: 0.92,
      noseW: 0.9,
      noseL: -0.5,
      tip: 0.85,
      bridge: 0.15,
      eyeR: 1.02,
      eyeX: 0,
      eyeY: 0,
      tilt: 0.05,
      hood: 0,
      bag: 0,
      mouth: 1.08,
      mouthY: 0,
      upLip: 0.95,
      loLip: 1.05,
      ear: 1,
      earOut: 0.2,
      browT: 1.12,
      browY: -0.002,
      browA: -0.07,
      browL: 1.05,
      freckles: 0.9,
      tired: 0.1,
      ruddy: 0.35,
    },
    manner: { hands: 0.55, head: 1, side: 'R', habit: ['phones', 'warm', 'scuff'], stance: 'loose' },
    rest: { bi: -0.1, bo: 0.05, up: [0.24, 0.02] },
    hair: { s: 'bob', c: '#7a5230', c2: '#a87a48' },
    top: {
      p: knit('#2f4a4f', '#e9dfc8', '#c8553d'),
      sp: knit('#2f4a4f', '#e9dfc8', '#c8553d', true),
      fit: 0.7,
      collar: 'roll',
      collarC: '#2f4a4f',
      hem: -0.02,
    },
    pants: { p: denim('#3c5478'), fit: 0.4 },
    shoes: { c: '#b8412f', sole: '#ece6d8' },
    phones: 'neck',
  },
  toby: {
    name: 'Toby',
    age: 9,
    h: 1.27,
    skin: '#ecbd9c',
    eye: '#4f6d86',
    lips: '#c67a6a',
    build: 0.98,
    seed: 5,
    face: {
      jaw: 1.07,
      chin: -0.5,
      cheek: 1.3,
      nose: 0.72,
      noseW: 0.95,
      noseL: -1,
      tip: 1,
      bridge: 0,
      eyeX: 0.006,
      eyeY: 0,
      tilt: -0.04,
      hood: -0.03,
      bag: 0,
      mouth: 1.06,
      mouthY: 0,
      upLip: 0.8,
      loLip: 0.85,
      ear: 1.16,
      earOut: 0.8,
      browT: 0.85,
      browY: 0.012,
      browA: 0.1,
      browL: 0.92,
      freckles: 0.75,
      tired: 0,
      ruddy: 0.55,
      gap: [2, 0],
    },
    manner: { hands: 1, head: 1.35, side: 'both', habit: ['bounce', 'sniff', 'scuff'], stance: 'fidget' },
    rest: { bi: 0.22, bo: 0.2, up: 0.25, lid: -0.14 },
    eyeR: 1.06,
    freckles: true,
    hair: { s: 'mop', c: '#8a5c30', c2: '#b07f47' },
    hat: { s: 'beanie', c: '#1f5c46', c2: '#e8e0cc' },
    top: {
      p: jersey('#e9e3d2', '#1f5c46', '#d9a032', '14'),
      sp: jerseySl('#e9e3d2', '#1f5c46', '#d9a032'),
      fit: 1.5,
      hem: -0.42,
      flare: 0.02,
      collar: 'crew',
      collarC: '#1f5c46',
    },
    pants: { p: plain('#5b4c3a'), fit: 0.5 },
    shoes: { c: '#34506e', sole: '#e8e0d0' },
  },
  dez: {
    name: 'Dez',
    age: 12,
    h: 1.53,
    skin: '#7a4a2e',
    blush: '#8c4a30',
    eye: '#3a2416',
    lips: '#8a4a3c',
    brow: '#17100c',
    build: 0.94,
    seed: 9,
    face: {
      jaw: 0.96,
      chin: 0.2,
      cheek: 0.55,
      nose: 1.02,
      noseW: 1.36,
      noseL: -0.15,
      tip: 0.1,
      bridge: 0,
      eyeR: 1.02,
      eyeX: 0.004,
      eyeY: 0,
      tilt: 0.04,
      hood: 0,
      bag: 0,
      mouth: 1.14,
      mouthY: 0,
      upLip: 1.45,
      loLip: 1.4,
      ear: 1,
      earOut: 0.25,
      browT: 1.2,
      browY: 0.008,
      browA: 0,
      browL: 1.1,
      tired: 0.05,
      ruddy: 0.1,
      freckles: 0,
    },
    manner: { hands: 0.95, head: 0.9, side: 'R', habit: ['glasses', 'glasses', 'count'], stance: 'hip' },
    rest: { bi: [0.2, -0.05], bo: [0.4, 0], up: [0, 0.12], low: 0.12 },
    hair: { s: 'afro', c: '#1d1512' },
    glasses: { c: '#7a5a24', round: false },
    top: { p: stripes('#e6d7b0', '#b3472c', 6, 0.36), fit: 0.3, collar: 'crew', collarC: '#b3472c' },
    jacket: { p: workJacket('#8a7a3a', '#5c5025'), fit: 0.45, open: 0.42, collar: 'stand', collarC: '#6d602c', edge: '#6d602c', hem: -0.02 },
    pants: { p: plain('#4c4438'), fit: 0.35 },
    shoes: { c: '#e8e2d2', sole: '#c9c2b0' },
    pack: '#3f5d3a',
  },
  wren: {
    name: 'Wren',
    age: 12,
    h: 1.42,
    skin: '#e6c2ad',
    eye: '#7c8a92',
    eyeR: 1.05,
    lips: '#b06f68',
    build: 0.9,
    fem: 0.25,
    seed: 21,
    face: {
      jaw: 0.85,
      chin: 0.25,
      cheek: 0.3,
      bone: 0.3,
      nose: 0.88,
      noseW: 0.78,
      noseL: 0.15,
      tip: 0.25,
      bridge: 0.35,
      eyeR: 1.12,
      eyeX: 0.002,
      eyeY: 0,
      tilt: 0.03,
      hood: 0,
      bag: 0,
      mouth: 0.86,
      mouthY: 0.004,
      upLip: 0.9,
      loLip: 0.95,
      ear: 0.95,
      earOut: 0.1,
      browT: 0.62,
      browY: 0.006,
      browA: 0.1,
      browL: 0.95,
      tired: 1,
      ruddy: 0,
      freckles: 0,
    },
    manner: { hands: 0.2, head: 0.6, side: 'R', habit: ['braid', 'shiver'], stance: 'front' },
    rest: { bi: 0.3, bo: -0.05, up: -0.1 },
    hair: { s: 'loops', c: '#73553a', c2: '#a07c52' },
    ribbon: '#6e2a33',
    top: { p: coatW, fit: 0.55, collar: 'shirt', collarC: '#6e2a33', hem: 0.05 },
    skirt: { p: skirtCoat, len: 0.2, flare: 0.045 },
    pants: { p: plain('#5f5146', 0.1), fit: 0.0 },
    shoes: { c: '#3a2418', sole: '#1f1611', t: 'shoe' },
    whistle: true,
  },
  ada: {
    name: 'Ada',
    age: 46,
    h: 1.69,
    skin: '#dcaa8a',
    eye: '#5a7d94',
    lips: '#a8705e',
    build: 1.06,
    fem: 0.8,
    hip: 1.08,
    seed: 31,
    face: {
      jaw: 1.08,
      chin: 0.5,
      cheek: 0.15,
      bone: 0.85,
      ridge: 0.75,
      nose: 1.08,
      noseW: 0.98,
      noseL: 0.45,
      tip: -0.2,
      bridge: 0.8,
      bump: 0.35,
      eyeR: 0.96,
      eyeX: 0,
      eyeY: 0,
      tilt: 0.05,
      hood: 0.12,
      bag: 0.4,
      mouth: 1.1,
      mouthY: 0,
      upLip: 0.66,
      loLip: 0.8,
      ear: 1.02,
      earOut: 0.15,
      browT: 1,
      browY: -0.004,
      browA: -0.05,
      browL: 1,
      lines: 0.36,
      tired: 0.35,
      ruddy: 0.4,
      freckles: 0,
    },
    manner: { hands: 0.4, head: 0.75, side: 'R', habit: ['watch', 'stretch'], stance: 'behind' },
    rest: { bi: -0.2, bo: 0, up: [-0.14, 0.06], press: 0.22 },
    hair: { s: 'bun', c: '#a89a80', c2: '#d6ccb4' },
    brow: '#8a7f6c',
    top: { p: shirt('#b9aa86', '#6b5a3a'), fit: 0.35, collar: 'shirt', collarC: '#b9aa86', hem: 0.05 },
    tie: '#2c2f2a',
    jacket: { p: workJacket('#5a4a34', '#3a2f20'), fit: 0.7, open: 0.4, collar: 'fur', collarC: '#8c7350', edge: '#4a3c28', hem: -0.0 },
    pants: { p: plain('#3b3a34'), fit: 0.35 },
    shoes: { c: '#241c16', sole: '#15110d', t: 'boot' },
    badge: true,
  },
  vic: {
    name: 'Vic',
    age: 17,
    h: 1.67,
    skin: '#d99f7c',
    eye: '#6b4a2c',
    lips: '#a83f4c',
    build: 0.92,
    fem: 0.75,
    seed: 41,
    face: {
      jaw: 0.92,
      chin: 0.15,
      cheek: 0.25,
      bone: 0.8,
      ridge: 0.25,
      nose: 0.92,
      noseW: 0.9,
      noseL: 0,
      tip: 0.4,
      bridge: 0.45,
      bump: 0,
      eyeR: 1.1,
      eyeX: 0.002,
      eyeY: 0,
      tilt: 0.11,
      hood: 0.15,
      bag: 0,
      mouth: 1.02,
      mouthY: 0,
      upLip: 1.3,
      loLip: 1.3,
      ear: 0.95,
      earOut: 0.1,
      browT: 0.8,
      browY: 0.014,
      browA: -0.12,
      browL: 1.18,
      lines: 0,
      tired: 0.25,
      ruddy: 0,
      freckles: 0,
      shadow: '#6a4a7c',
      liner: 1,
      mole: [0.125, -0.215],
    },
    manner: { hands: 0.7, head: 0.8, side: 'L', habit: ['strand', 'yawn', 'tap'], stance: 'folded' },
    rest: { lid: 0.2, bi: -0.05, bo: [0.3, 0.15], up: [0.02, 0.22] },
    hair: { s: 'big', c: '#3a1f1a', c2: '#e6b84f' },
    brow: '#2a1613',
    top: { p: stripes('#efe8da', '#22242c', 9, 0.42), fit: 0.2, collar: 'crew', collarC: '#22242c' },
    jacket: { p: denimJ, fit: 0.65, open: 0.6, collar: 'flat', collarC: '#4e6d93', edge: '#3b5577', hem: 0.08 },
    pants: { p: plain('#26252c'), fit: 0.12 },
    shoes: { c: '#6d1f24', sole: '#1b1514', t: 'boot' },
    phones: 'neck',
  },
  ray: {
    name: 'Ray',
    age: 39,
    h: 1.83,
    skin: '#d6a07c',
    eye: '#5c6b4a',
    lips: '#a8665a',
    build: 1.12,
    belly: 0.018,
    sh: 1.08,
    seed: 51,
    face: {
      jaw: 1.12,
      chin: 0.4,
      cheek: 0.3,
      bone: 0.35,
      ridge: 1.15,
      nose: 1.18,
      noseW: 1.18,
      noseL: 0.35,
      tip: -0.1,
      bridge: 0.65,
      bump: 0.9,
      eyeR: 0.94,
      eyeX: -0.004,
      eyeY: 0,
      tilt: -0.1,
      hood: 0.1,
      bag: 0.7,
      mouth: 1.05,
      mouthY: 0,
      upLip: 0.7,
      loLip: 0.85,
      ear: 1.1,
      earOut: 0.25,
      browT: 1.5,
      browY: -0.008,
      browA: 0.08,
      browL: 1.12,
      lines: 0.42,
      tired: 0.8,
      ruddy: 0.65,
      freckles: 0,
    },
    manner: { hands: 0.3, head: 0.7, side: 'R', habit: ['neck', 'neck', 'pat'], stance: 'pockets' },
    rest: { bi: 0.25, bo: -0.15, up: 0.08, lid: 0.1 },
    hair: { s: 'short', c: '#5a3d24' },
    beard: '#5a3a22',
    hat: { s: 'cap', c: '#2f4636', c2: '#d8cfb8' },
    top: { p: plain('#8c8577'), fit: 0.4, collar: 'crew', collarC: '#6f6a5e' },
    jacket: {
      p: plaid('#a8322a', '#1c1817', '#1c1817', 9, 6),
      sp: plaid('#a8322a', '#1c1817', '#1c1817', 5, 5),
      fit: 0.7,
      open: 0.5,
      collar: 'flat',
      collarC: '#6b211c',
      edge: '#5a1b17',
      hem: -0.09,
    },
    pants: { p: plain('#5a5040'), fit: 0.55 },
    shoes: { c: '#6b4a2a', sole: '#2a2018', t: 'boot' },
  },
  vale: {
    name: 'Vale',
    age: 68,
    h: 1.78,
    skin: '#dcb399',
    blush: '#c88f7a',
    eye: '#8aa0a8',
    lips: '#a8786c',
    build: 0.92,
    seed: 61,
    face: {
      jaw: 0.86,
      chin: 0.35,
      cheek: -0.3,
      bone: 1,
      ridge: 0.9,
      nose: 1.28,
      noseW: 0.86,
      noseL: 1,
      tip: -0.9,
      bridge: 1,
      bump: 0,
      eyeR: 0.92,
      eyeX: -0.008,
      eyeY: 0,
      tilt: -0.04,
      hood: 0.18,
      bag: 0.55,
      mouth: 0.95,
      mouthY: -0.006,
      upLip: 0.4,
      loLip: 0.55,
      ear: 1.3,
      earOut: 0.4,
      browT: 1.3,
      browY: 0,
      browA: 0,
      browL: 1.05,
      lines: 1,
      tired: 0.6,
      ruddy: 0,
      freckles: 0,
    },
    manner: { hands: 0.85, head: 0.8, side: 'both', habit: ['cuffs', 'watch'], stance: 'behind' },
    rest: { bi: 0.05, bo: 0.2, up: -0.14, press: 0.4, lid: 0.1 },
    nose: 1.15,
    hair: { s: 'bald', c: '#d8d4ca' },
    brow: '#d0cabd',
    browT: 1.35,
    glasses: { c: '#b9a878', round: true },
    top: { p: shirt('#d9d8cc', '#fff', false), fit: 0.25, collar: 'shirt', collarC: '#e2e1d6', hem: 0.05 },
    tie: '#5c2f34',
    jacket: { p: cardigan, fit: 0.45, open: 0.62, collar: 'none', edge: '#4a4231', hem: -0.03 },
    pants: { p: plain('#48463f'), fit: 0.4 },
    shoes: { c: '#2a1c14', sole: '#17110d', t: 'shoe' },
  },
  gil: {
    name: 'Gil',
    age: 29,
    h: 1.8,
    skin: '#d9a784',
    eye: '#4a3a28',
    lips: '#a8675a',
    build: 1.0,
    seed: 71,
    face: {
      jaw: 1.06,
      chin: -0.55,
      cheek: 1,
      bone: 0,
      ridge: 0.5,
      nose: 0.95,
      noseW: 1.15,
      noseL: -0.2,
      tip: 0.45,
      bridge: 0.2,
      bump: 0,
      eyeR: 0.9,
      eyeX: -0.012,
      eyeY: 0,
      tilt: -0.02,
      hood: 0,
      bag: 0.15,
      mouth: 0.94,
      mouthY: 0,
      upLip: 0.7,
      loLip: 0.95,
      ear: 1.16,
      earOut: 0.8,
      browT: 1,
      browY: 0.01,
      browA: 0.18,
      browL: 0.9,
      lines: 0,
      stubble: 0.35,
      tired: 0.15,
      ruddy: 0.55,
      freckles: 0,
    },
    manner: { hands: 1, head: 1.1, side: 'both', habit: ['cap', 'heels'], stance: 'hip' },
    rest: { bi: 0.4, bo: 0.05, up: 0.12 },
    hair: { s: 'short', c: '#3b2618' },
    stache: '#3b2618',
    hat: { s: 'patrol', c: '#5a4a34', c2: '#5a4a34' },
    top: { p: shirt('#b9aa86', '#6b5a3a'), fit: 0.35, collar: 'shirt', collarC: '#b9aa86', hem: 0.05 },
    tie: '#2c2f2a',
    pants: { p: plain('#3b3a34'), fit: 0.35 },
    shoes: { c: '#241c16', sole: '#15110d', t: 'boot' },
    badge: true,
  },
  linnea: {
    name: 'Linnea',
    age: 34,
    h: 1.7,
    skin: '#e2b496',
    eye: '#5d7a5a',
    lips: '#b0675c',
    build: 0.98,
    fem: 0.85,
    seed: 81,
    face: {
      jaw: 0.94,
      chin: 0.15,
      cheek: 0.45,
      bone: 0.35,
      ridge: 0.3,
      nose: 0.96,
      noseW: 0.9,
      noseL: -0.2,
      tip: 0.75,
      bridge: 0.3,
      bump: 0,
      eyeR: 1.05,
      eyeX: 0,
      eyeY: 0,
      tilt: 0.05,
      hood: 0.03,
      bag: 0.05,
      mouth: 1.1,
      mouthY: 0,
      upLip: 1,
      loLip: 1.1,
      ear: 0.98,
      earOut: 0.15,
      browT: 0.88,
      browY: 0.004,
      browA: -0.05,
      browL: 1.05,
      lines: 0.1,
      tired: 0.2,
      ruddy: 0.2,
      freckles: 0.3,
    },
    manner: { hands: 0.75, head: 1, side: 'L', habit: ['scarf', 'warm'], stance: 'loose' },
    rest: { bi: 0.05, bo: 0.1, up: [0.32, 0.2], low: 0.2 },
    hair: { s: 'wave', c: '#7a4a28', c2: '#a8713c' },
    top: { p: shirt('#dfe6e4', '#9ab', true), fit: 0.35, collar: 'shirt', collarC: '#e8eeec', hem: 0.05 },
    skirt: { p: plain('#dfe6e4'), len: 0.2, flare: 0.05 },
    jacket: { p: plain('#7a3f4c'), fit: 0.7, open: 0.55, collar: 'flat', collarC: '#8a4a58', hem: -0.3 },
    pants: { p: plain('#d8d4c8', 0.08), fit: 0 },
    scarf: '#d9a032',
    shoes: { c: '#e6e2d8', sole: '#cfc9ba', t: 'shoe' },
  },
  adakid: {
    name: 'Ada',
    age: 11,
    h: 1.44,
    skin: '#ecc3a4',
    eye: '#5a7d94',
    lips: '#c07568',
    build: 0.98,
    fem: 0.25,
    seed: 91,
    face: {
      jaw: 1,
      chin: 0.3,
      cheek: 0.7,
      bone: 0.1,
      nose: 0.97,
      noseW: 0.92,
      noseL: 0,
      tip: 0.1,
      bridge: 0.5,
      bump: 0.15,
      eyeR: 1,
      eyeX: 0,
      eyeY: 0,
      tilt: 0.05,
      hood: 0,
      bag: 0,
      mouth: 1.08,
      mouthY: 0,
      upLip: 0.75,
      loLip: 0.88,
      ear: 1.02,
      earOut: 0.2,
      browT: 0.95,
      browY: -0.004,
      browA: -0.05,
      browL: 1,
      freckles: 0.4,
      tired: 0,
      ruddy: 0.4,
    },
    manner: { hands: 0.45, head: 0.85, side: 'R', habit: ['heels', 'sniff'], stance: 'behind' },
    rest: { bi: -0.18, bo: 0.1, up: [-0.05, 0.14] },
    freckles: true,
    hair: { s: 'bobr', c: '#c79f5c', c2: '#e2c27e' },
    brow: '#9a7a44',
    ribbon: '#2f6b6a',
    top: { p: coatK(), fit: 0.6, collar: 'shirt', collarC: '#efe6d2', hem: 0.05 },
    skirt: { p: plain('#9c3b2c'), len: 0.17, flare: 0.05 },
    pants: { p: plain('#cfc6b2', 0.1), fit: 0 },
    shoes: { c: '#4a2c1c', sole: '#1f1611', t: 'boot' },
  },
  fern: {
    name: 'Fern',
    age: 58,
    h: 1.62,
    skin: '#dba98c',
    eye: '#6b5a3a',
    lips: '#b34a4a',
    build: 1.18,
    fem: 0.9,
    belly: 0.02,
    hip: 1.12,
    seed: 101,
    face: {
      jaw: 1.02,
      chin: 0,
      cheek: 0.75,
      bone: 0.2,
      ridge: 0.3,
      nose: 0.92,
      noseW: 1,
      noseL: -0.2,
      tip: 0.5,
      bridge: 0.25,
      bump: 0,
      eyeR: 1.05,
      eyeX: 0,
      eyeY: 0,
      tilt: 0.1,
      hood: 0.06,
      bag: 0.3,
      mouth: 1.22,
      mouthY: 0,
      upLip: 1.05,
      loLip: 1.15,
      ear: 1,
      earOut: 0.1,
      browT: 0.62,
      browY: 0.016,
      browA: -0.08,
      browL: 1.12,
      lines: 0.42,
      tired: 0.2,
      ruddy: 0.45,
      freckles: 0,
      shadow: '#6f9a9c',
      liner: 0.6,
    },
    manner: { hands: 1, head: 1.15, side: 'both', habit: ['glasses', 'tap'], stance: 'hip' },
    rest: { bi: 0.05, bo: 0.3, up: 0.36, low: 0.25 },
    hair: { s: 'bun', c: '#a8472e', c2: '#c4643f' },
    glasses: { c: '#8c2f4a', round: false },
    top: { p: shirt('#8fb0a8', '#fff'), fit: 0.4, collar: 'shirt', collarC: '#f0ece0', hem: 0.05 },
    skirt: { p: plain('#ece4d2'), len: 0.22, flare: 0.05 },
    pants: { p: plain('#c8a890', 0.05), fit: 0 },
    shoes: { c: '#e8e2d2', t: 'shoe' },
    scarf: '#d9a032',
  },
  guard: {
    name: 'Petty Officer',
    age: 26,
    h: 1.8,
    skin: '#d6a583',
    eye: '#4a5a68',
    build: 1.02,
    seed: 111,
    face: {
      jaw: 1.1,
      chin: 0.6,
      cheek: 0.2,
      bone: 0.4,
      nose: 1,
      noseL: 0.1,
      tip: 0,
      eyeR: 0.94,
      hood: 0.06,
      mouth: 0.98,
      upLip: 0.75,
      loLip: 0.85,
      browT: 1.2,
      browA: -0.06,
      stubble: 0.45,
      lines: 0,
      tired: 0.4,
    },
    manner: { hands: 0.3, head: 0.6, side: 'R', habit: ['yawn', 'heels', 'warm'], stance: 'back' },
    rest: { bi: -0.15, up: -0.12, lid: 0.12 },
    hair: { s: 'short', c: '#6b4a2a' },
    hat: { s: 'cap', c: '#22314a', c2: '#22314a' },
    top: { p: shirt('#8ea4b8', '#dde'), fit: 0.35, collar: 'shirt', collarC: '#8ea4b8', hem: 0.05 },
    jacket: { p: workJacket('#22314a', '#141d2e'), fit: 0.6, open: 0.32, collar: 'stand', collarC: '#1b283d', hem: -0.02 },
    pants: { p: plain('#22314a'), fit: 0.4 },
    shoes: { c: '#15120f', sole: '#0c0a08', t: 'boot' },
  },
};
function coatK(): Painter {
  return front((g, w, h, r) => {
    wool('#9c3b2c')(g, w, h, r);
    g.fillStyle = 'rgba(0,0,0,.28)';
    g.fillRect(w * 0.52, 0, 3, h);
    for (let i = 0; i < 4; i++) {
      g.fillStyle = '#e8d8a8';
      g.beginPath();
      g.arc(w * 0.505, h * (0.14 + i * 0.2), 10, 0, TAU);
      g.fill();
    }
  }, wool('#9c3b2c'));
}

/** townsfolk: seeded, era-aware. era 50..86 dresses the Stills by the decade that took them. */
const FOLK = new Map<string, Look>();
/** a stranger: always the same one for the same number */
export function folk(seed: number, era = 86, lod = 0.62): Look {
  const k = `${seed} ${era} ${lod}`;
  let L = FOLK.get(k);
  if (!L) FOLK.set(k, (L = stranger(seed, era, lod)));
  return L;
}
function stranger(seed: number, era: number, lod: number): Look {
  const r = rng(seed * 7919 + 13),
    kid = era === 86 && r() < 0.16,
    fem = r() < 0.5,
    age = kid ? r.i(7, 13) : r.i(20, 70),
    old = age > 55;
  const skins = ['#e8b796', '#dcaa8a', '#e6c2ad', '#c98f68', '#a8704a', '#7a4a2e', '#d6a07c', '#ecbd9c'],
    cl: Record<string, string[]> = {
      '86': ['#c8553d', '#2f5d62', '#d9a032', '#5e4b8b', '#7a8b5a', '#b8b0a0', '#37506e', '#8c2f4a', '#e0d6c0', '#3f3a34'],
      '50': ['#6b6250', '#7c7466', '#4a5560', '#5c4a3a', '#8a8470'],
      '70': ['#8a6a34', '#a8602c', '#5f6b3a', '#7a4a2e', '#c9a35c'],
    };
  const pal = era >= 80 ? cl['86'] : era >= 65 ? cl['70'] : cl['50'];
  const c = r.pick(pal),
    c2 = r.pick(pal),
    jc = r.pick(pal),
    hairC = old ? r.pick(['#b8b4aa', '#d8d4ca', '#8a857a']) : r.pick(['#2a1e18', '#5a3d24', '#8a5c30', '#c79f5c', '#1d1512', '#7a3a20']);
  const pats: Painter[] = [plain(c), stripes(c, c2, r.i(5, 9)), plaid(c, c2, '#e8e0cc', r.i(6, 10), 6), shirt(c)];
  const skirt = fem && (era < 65 || r() < 0.3);
  return groomed(seed, era, {
    age,
    lod,
    seed,
    h: kid ? r.r(1.2, 1.5) : fem ? r.r(1.56, 1.72) : r.r(1.7, 1.9),
    skin: r.pick(skins),
    eye: r.pick(['#5a4632', '#5d7a5a', '#4f6d86', '#3a2416']),
    build: r.r(0.9, 1.22),
    belly: kid ? 0 : r() * (old ? 0.05 : 0.025),
    fem: fem ? (kid ? 0.2 : 0.8) : 0,
    lips: fem && !kid ? '#b34a4a' : '#b5695c',
    nose: r.r(0.85, 1.2),
    hair: {
      s: fem
        ? r.pick(era >= 80 ? ['bob', 'big', 'pony', 'bun'] : ['bobr', 'bun', 'bob'])
        : old && r() < 0.5
          ? 'bald'
          : r.pick(['short', 'side', 'mop']),
      c: hairC,
    },
    beard: !fem && !kid && r() < 0.22 ? hairC : undefined,
    stache: !fem && !kid && r() < 0.25 ? hairC : undefined,
    glasses: r() < 0.25 ? { c: '#3a3028', round: r() < 0.5 } : undefined,
    hat: r() < 0.3 ? { s: era < 65 ? 'cap' : r.pick(['beanie', 'cap']), c: r.pick(pal), c2: r.pick(pal) } : undefined,
    top: { p: r.pick(pats), fit: r.r(0.2, 0.7), collar: r.pick(['crew', 'shirt', 'roll']), collarC: c2 },
    jacket:
      r() < 0.75
        ? {
            p: r() < 0.4 ? workJacket(jc, 'rgba(0,0,0,.4)') : r() < 0.5 ? plaid(jc, '#1c1817', c2) : plain(jc),
            sp: plain(jc),
            fit: r.r(0.4, 0.9),
            open: r.r(0.3, 0.6),
            collar: r.pick(['flat', 'fur', 'hood', 'stand']),
            collarC: r.pick(pal),
            hem: r.r(-0.3, 0.02),
          }
        : undefined,
    scarf: r() < 0.35 ? r.pick(pal) : undefined,
    skirt: skirt ? { p: plain(c2), len: r.r(0.16, 0.24), flare: 0.05 } : undefined,
    pants: {
      p: skirt ? plain('#b89a80', 0.06) : r() < 0.6 && era > 65 ? denim('#3c5478') : plain(r.pick(['#4c4438', '#3b3a34', '#5a5040'])),
      fit: skirt ? 0 : 0.4,
    },
    shoes: { c: r.pick(['#2a1c14', '#4a2c1c', '#e8e2d2', '#34506e']), t: r.pick(['shoe', 'boot', 'sneaker']) },
  });
}
/** hair and hats that go with the rest of somebody. It has dice of its own, so that a stranger keeps everything else */
function groomed(seed: number, era: number, L: Look): Look {
  const q = rng(seed * 131 + 7),
    kid = L.age < 14,
    fem = (L.fem ?? 0) > 0.1,
    old = L.age > 58,
    dark = ['#a8704a', '#7a4a2e'].includes(L.skin),
    h = L.hair;
  if (dark) {
    h.c = old ? q.pick(['#8a857a', '#6e6a62']) : q.pick(['#1d1512', '#241a15', '#2a1e18']);
    if (h.s !== 'bald') h.s = kid && fem ? 'bunches' : fem ? q.pick(['curly', 'afro', 'bun', 'curly']) : q.pick(['fade', 'fade', 'afro', 'crop']);
  } else if (kid) h.s = fem ? q.pick(['bunches', 'pony', 'bob', 'braids']) : q.pick(['mop', 'mop', 'crop', 'curly']);
  else if (era >= 80 && q() < (fem ? 0.3 : 0.12)) h.s = h.s === 'bald' ? 'bald' : 'curly';
  if (L.beard && L.stache) L.stache = undefined;
  if (kid) L.ribbon = q.pick(['#c8553d', '#e8b43a', '#2f5d62', '#8c2f4a']);
  /* nobody wore a baseball cap to work in 1951 */
  if (L.hat && era < 65)
    L.hat = fem
      ? undefined
      : { s: q.pick(['felt', 'flat', 'flat']), c: q.pick(['#4a4438', '#3a3a34', '#5c4a3a']), c2: q.pick(['#2a2620', '#3a342a', '#6b5a48']) };
  return L;
}
/** people who only live in one episode */
export const LOCALS: Record<string, Look> = {
  posy: {
    ...folk(5003),
    name: 'Posy',
    age: 6,
    h: 1.1,
    lod: 0.8,
    skin: '#c98f68',
    build: 1,
    belly: 0,
    fem: 0.2,
    eyeR: 1.1,
    seed: 5003,
    hair: { s: 'pony', c: '#2a1e18' },
    beard: undefined,
    stache: undefined,
    glasses: undefined,
    hat: { s: 'beanie', c: '#e8b43a', c2: '#c8502f' },
    scarf: '#5e8b8b',
    jacket: { p: plain('#c8502f'), sp: plain('#c8502f'), fit: 0.95, open: 0.12, collar: 'hood', collarC: '#e0d6c0', hem: -0.02 } as any,
    skirt: undefined,
    pants: { p: denim('#3c5478'), fit: 0.4 },
    shoes: { c: '#e8b43a', t: 'boot' },
  } as any,
  dunn: {
    ...folk(5011),
    name: 'Mrs. Dunn',
    age: 34,
    h: 1.66,
    lod: 0.7,
    skin: '#c98f68',
    fem: 0.8,
    belly: 0,
    build: 1,
    seed: 5011,
    hair: { s: 'pony', c: '#2a1e18' },
    beard: undefined,
    stache: undefined,
    glasses: undefined,
    hat: undefined,
  } as any,
  koski: {
    ...folk(5020),
    name: 'Mr. Koski',
    age: 74,
    h: 1.7,
    lod: 0.7,
    skin: '#dcaa8a',
    fem: 0,
    build: 1.08,
    belly: 0.03,
    seed: 5020,
    hair: { s: 'side', c: '#d8d4ca' },
    beard: undefined,
    stache: '#d8d4ca',
    glasses: { c: '#3a3028', round: false },
    skirt: undefined,
    hat: { s: 'flat', c: '#4a4438', c2: '#3a342a' },
  } as any,
};
/** subtitle colours */
/** `who`: what a stranger needs to know about them. The subtitles say it with the name in the first two scenes they speak in: "Fern, from the diner" */
export const VOICE: Record<string, { n: string; c: string; p: number; who?: string }> = {
  june: { n: 'June', c: '#8fd0c4', p: 1.25 },
  toby: { n: 'Toby', c: '#f0c25a', p: 1.5, who: 'her brother' },
  dez: { n: 'Dez', c: '#d9c46a', p: 1.12, who: 'best friend' },
  wren: { n: 'Wren', c: '#a9bfe0', p: 1.32 },
  ada: { n: 'Ada', c: '#d8b27a', p: 0.86, who: 'chief of police' },
  vic: { n: 'Vic', c: '#f08a9a', p: 1.02, who: 'on the radio' },
  ray: { n: 'Ray', c: '#e07a5f', p: 0.6, who: 'their dad' },
  vale: { n: 'Dr. Vale', c: '#c9c3b2', p: 0.68, who: 'from the dam' },
  gil: { n: 'Gil', c: '#b8a888', p: 0.72, who: 'the deputy' },
  linnea: { n: 'Mom', c: '#f3e3b8', p: 1.0 },
  adakid: { n: 'Ada', c: '#e8c27a', p: 1.35 },
  fern: { n: 'Fern', c: '#b9d8c8', p: 0.95, who: 'from the diner' },
  guard: { n: 'Guard', c: '#9fb0c4', p: 0.7 },
  radio: { n: 'Radio', c: '#f3b562', p: 0.9 },
  moose: { n: 'Moose', c: '#e8d8b8', p: 1.6 },
  crowd: { n: '', c: '#cfc8ba', p: 0.9 },
  posy: { n: 'Posy', c: '#f4b6c2', p: 1.72 },
  dunn: { n: 'Mrs. Dunn', c: '#c9b8a0', p: 1.08, who: 'from next door' },
  koski: { n: 'Mr. Koski', c: '#b9c4b0', p: 0.64, who: 'down the road' },
  marcus: { n: 'Dad', c: '#e0b48a', p: 0.64 },
  mayor: { n: 'The mayor', c: '#d8c49a', p: 0.7 },
  elias: { n: 'Dad', c: '#c4b48c', p: 0.62 },
};
