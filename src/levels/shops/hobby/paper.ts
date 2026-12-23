// Everything painted or written in The Hobby Horse: box tops, masks, the fronts of the little street, and the stickers of a man
// who tests what he sells.
import { F, fit } from '../../../kit/signs';
import { PI, rng, TAU } from '../../../core/util';
import { card, sheet, tag, type Cell, type Day, type G, type Pt } from '../common-b';
import { KITS, lid } from './kits';
// ---- the street in the middle of the shop: what each front is called and looks like, west to east
export interface Front {
  id: string;
  /** middle of the front and its width, in metres of the real street */
  x: number;
  w: number;
  name: string;
  bg: string;
  wall: string;
  aw?: string;
  /** floors */
  fl?: number;
}
export const NORTH: Front[] = [
  { id: 'drugs', x: -54, w: 9, name: 'Lund’s Drugs', bg: '#2f5a4a', wall: '#c8b49c', aw: '#2f5a4a' },
  { id: 'hardware', x: -44.6, w: 9, name: 'Kivela’s', bg: '#8c2f24', wall: '#b8744a' },
  { id: 'heron', x: -34.4, w: 10.4, name: 'Blue Heron', bg: '#2a5a7a', wall: '#e4dcc8', fl: 1 },
  { id: 'peltier', x: -24.2, w: 9, name: 'Peltier', bg: '#2a2622', wall: '#a8644a' },
  { id: 'vista', x: -7, w: 13, name: 'VISTA', bg: '#7a1f2a', wall: '#d8c8a8', fl: 3 },
  { id: 'current', x: 18, w: 9, name: 'Marrow Current', bg: '#1c1f22', wall: '#c8b49c' },
  { id: 'arcade', x: 34, w: 11.6, name: 'Quarter Moon', bg: '#2a2444', wall: '#7a5a6a' },
  { id: 'pinestar', x: 44.5, w: 9, name: 'Pine Star', bg: '#1f4a34', wall: '#d8b88a', aw: '#c8a24a' },
  { id: 'hall', x: 56, w: 11, name: 'Town Hall', bg: '#4a5a5a', wall: '#d8d0bc', fl: 3 },
];
export const SOUTH: Front[] = [
  { id: 'bank', x: -54, w: 9, name: 'Superior Savings', bg: '#3c4a54', wall: '#c8c4b8' },
  { id: 'roses', x: -44, w: 7, name: 'Rose’s', bg: '#7a3a5a', wall: '#d8a88a', aw: '#d87a9a' },
  { id: 'soundbarn', x: -35.4, w: 8, name: 'Sound Barn', bg: '#b5502a', wall: '#a86a4a' },
  { id: 'cleaners', x: -26, w: 8, name: 'Ideal Cleaners', bg: '#4a7a7a', wall: '#d8c8a8', aw: '#4a7a7a' },
  { id: 'lanes', x: -16, w: 11, name: 'Lanes', bg: '#24406a', wall: '#c8a884', fl: 1 },
  { id: 'barber', x: -5.4, w: 7, name: 'Toivo’s', bg: '#efe2c4', wall: '#a8644a' },
  { id: 'reel', x: 3.4, w: 8.6, name: 'Lahti’s Shoes', bg: '#5a4a3a', wall: '#e0c8a8' },
  { id: 'hobby', x: 12.6, w: 8.6, name: 'The Hobby Horse', bg: '#8c2f24', wall: '#b8744a', aw: '#e8b84a' },
  { id: 'bakery', x: 22, w: 8.6, name: 'Bakery', bg: '#c89a5a', wall: '#e4d4b0', aw: '#e8dcc0' },
  { id: 'dentist', x: 31.4, w: 8.6, name: 'Dr. Aalto', bg: '#5a6a5c', wall: '#c8b89c' },
  { id: 'loan', x: 41, w: 8.6, name: 'Lake Loan', bg: '#4a3a2c', wall: '#a8785a' },
  { id: 'vets', x: 50.6, w: 8.6, name: 'Veterans’ Hall', bg: '#23405a', wall: '#d8d0bc', fl: 1 },
];
/** one front, painted with a very small brush by somebody who has walked past it every day since 1938 */
export const front =
  (q: Front): Pt =>
  (g, w, h) => {
    const r = rng(q.x * 7 + 300),
      fl = q.fl ?? 2;
    g.fillStyle = q.wall;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) {
      g.fillStyle = `rgba(${r() < 0.5 ? '60,30,16' : '255,240,220'},${r.r(0.04, 0.12)})`;
      g.fillRect(r() * w, r() * h, w * 0.07, h * 0.014);
    }
    const G0 = h * (fl === 1 ? 0.46 : fl === 3 ? 0.68 : 0.58);
    /* windows upstairs */
    for (let f = 0; f < fl - 1; f++)
      for (let i = 0; i < 4; i++) {
        const x = w * (0.13 + i * 0.21),
          y = h * 0.1 + (f * (G0 - h * 0.16)) / (fl - 1);
        g.fillStyle = '#f2ead6';
        g.fillRect(x - 1.4, y - 1.4, w * 0.11 + 2.8, h * 0.17 * (fl === 3 ? 0.72 : 1) + 2.8);
        g.fillStyle = r() < 0.3 ? '#d8c48a' : '#3a4a54';
        g.fillRect(x, y, w * 0.11, h * 0.17 * (fl === 3 ? 0.72 : 1));
      }
    /* the shop */
    g.fillStyle = q.bg;
    g.fillRect(w * 0.03, G0, w * 0.94, h - G0);
    g.fillStyle = q.id === 'arcade' ? '#6a4a9a' : '#7f979a';
    g.fillRect(w * 0.1, G0 + (h - G0) * 0.42, w * 0.5, (h - G0) * 0.42);
    g.fillStyle = 'rgba(255,255,255,.3)';
    g.fillRect(w * 0.14, G0 + (h - G0) * 0.42, w * 0.05, (h - G0) * 0.42);
    g.fillStyle = '#2a2420';
    g.fillRect(w * 0.7, G0 + (h - G0) * 0.38, w * 0.16, (h - G0) * 0.62);
    if (q.aw)
      for (let i = 0; i < 8; i++) {
        g.fillStyle = i % 2 ? q.aw : '#f0e6d0';
        g.fillRect(w * (0.06 + i * 0.11), G0 + (h - G0) * 0.3, w * 0.11, (h - G0) * 0.14);
      }
    g.fillStyle = q.bg === '#efe2c4' ? '#8c2f24' : '#f4e8cc';
    fit(
      g,
      q.name,
      w / 2,
      G0 + (h - G0) * 0.17,
      w * 0.86,
      (h - G0) * 0.26,
      q.id === 'vista' || q.id === 'barber' ? F.ov : F.cap,
      q.id === 'vista' ? 800 : 400,
    );
    if (q.id === 'hall') {
      g.fillStyle = '#f4eeda';
      g.beginPath();
      g.arc(w / 2, h * 0.12, h * 0.08, 0, TAU);
      g.fill();
      g.strokeStyle = '#2a2420';
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(w / 2, h * 0.12);
      g.lineTo(w / 2, h * 0.065);
      g.moveTo(w / 2, h * 0.12);
      g.lineTo(w / 2 + h * 0.035, h * 0.14);
      g.stroke();
    }
    if (q.id === 'hobby') {
      /* in its window, on a table, a street. One needed a very small brush */
      g.fillStyle = '#e8d8b0';
      g.fillRect(w * 0.2, G0 + (h - G0) * 0.7, w * 0.26, 1.6);
      for (let i = 0; i < 7; i++) {
        g.fillStyle = ['#a8322a', '#e8dcc0', '#3a5a6a', '#c8a24a'][i % 4];
        g.fillRect(w * (0.21 + i * 0.034), G0 + (h - G0) * 0.63, 1.6, 2.4);
      }
    }
  };
const road: Pt = (g, w, h) => {
  const r = rng(3);
  g.fillStyle = '#5a5a58';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 500; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? '20,20,24' : '170,166,156'},${r.r(0.05, 0.16)})`;
    g.fillRect(r() * w, r() * h, r.r(1, 14), r.r(1, 3));
  }
  g.fillStyle = '#b8b0a0';
  g.fillRect(0, 0, w, h * 0.22);
  g.fillRect(0, h * 0.78, w, h * 0.22);
  g.fillStyle = 'rgba(70,64,56,.5)';
  for (let i = 0; i < 90; i++) {
    g.fillRect((i / 90) * w, 0, 1, h * 0.22);
    g.fillRect((i / 90) * w, h * 0.78, 1, h * 0.22);
  }
  g.fillStyle = '#d8b84a';
  for (let i = 0; i < 44; i++) g.fillRect((i / 44) * w + 3, h * 0.49, w / 76, h * 0.02);
  g.fillStyle = '#e8e4d8';
  for (const x of [0.27, 0.62]) for (let i = 0; i < 6; i++) g.fillRect(x * w, h * (0.25 + i * 0.09), w * 0.018, h * 0.045);
  for (let i = 0; i < 70; i++) {
    g.fillStyle = r.pick(['#c8762a', '#a8522a', '#d8a83a']);
    g.fillRect(r() * w, r() < 0.5 ? h * r.r(0, 0.26) : h * r.r(0.74, 1), 2.4, 1.6);
  }
};
// ---- faces for Friday
const masks: Record<string, Pt> = {
  loon(g, w, h) {
    g.fillStyle = '#17191c';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#eef0ea';
    for (let i = 0; i < 22; i++) g.fillRect(((i * 37) % 100) * 0.01 * w, h * (0.72 + ((i * 13) % 26) * 0.01), 3, 3);
    g.fillRect(0, h * 0.6, w, h * 0.05);
    for (const s of [-1, 1]) {
      g.fillStyle = '#c8281e';
      g.beginPath();
      g.arc(w * (0.5 + s * 0.2), h * 0.36, w * 0.09, 0, TAU);
      g.fill();
      g.fillStyle = '#0a0a0c';
      g.beginPath();
      g.arc(w * (0.5 + s * 0.2), h * 0.36, w * 0.045, 0, TAU);
      g.fill();
    }
    g.fillStyle = '#0a0a0a';
    g.beginPath();
    g.moveTo(w * 0.42, h * 0.42);
    g.lineTo(w * 0.5, h * 0.62);
    g.lineTo(w * 0.58, h * 0.42);
    g.fill();
  },
  cat(g, w, h) {
    g.fillStyle = '#d88a3a';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#8a4a1a';
    g.lineWidth = w * 0.04;
    for (let i = 0; i < 5; i++) {
      g.beginPath();
      g.moveTo(w * (0.34 + i * 0.08), 0);
      g.lineTo(w * (0.42 + i * 0.04), h * 0.2);
      g.stroke();
    }
    for (const s of [-1, 1]) {
      g.fillStyle = '#f0f4c0';
      g.beginPath();
      g.ellipse(w * (0.5 + s * 0.2), h * 0.4, w * 0.11, h * 0.08, s * -0.3, 0, TAU);
      g.fill();
      g.fillStyle = '#10140c';
      g.fillRect(w * (0.5 + s * 0.2) - 2, h * 0.34, 4, h * 0.12);
      g.strokeStyle = '#fff6e0';
      g.lineWidth = 1.4;
      for (let i = -1; i < 2; i++) {
        g.beginPath();
        g.moveTo(w * (0.5 + s * 0.12), h * (0.64 + i * 0.02));
        g.lineTo(w * (0.5 + s * 0.46), h * (0.62 + i * 0.06));
        g.stroke();
      }
    }
    g.fillStyle = '#f8ecd8';
    g.beginPath();
    g.ellipse(w * 0.5, h * 0.68, w * 0.18, h * 0.1, 0, 0, TAU);
    g.fill();
    g.fillStyle = '#b8584a';
    g.beginPath();
    g.moveTo(w * 0.44, h * 0.58);
    g.lineTo(w * 0.56, h * 0.58);
    g.lineTo(w * 0.5, h * 0.64);
    g.fill();
  },
  moon(g, w, h) {
    const q = g.createRadialGradient(w * 0.4, h * 0.4, 2, w * 0.5, h * 0.5, w * 0.7);
    q.addColorStop(0, '#fff2c0');
    q.addColorStop(1, '#d8b04a');
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(160,120,40,.35)';
    for (const [x, y, k] of [
      [0.2, 0.2, 0.08],
      [0.78, 0.26, 0.06],
      [0.72, 0.76, 0.1],
      [0.26, 0.8, 0.06],
    ]) {
      g.beginPath();
      g.arc(w * x, h * y, w * k, 0, TAU);
      g.fill();
    }
    g.strokeStyle = '#5a3a14';
    g.lineWidth = w * 0.03;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.arc(w * (0.5 + s * 0.2), h * 0.42, w * 0.09, 0.2, PI - 0.2);
      g.stroke();
    }
    g.beginPath();
    g.arc(w * 0.5, h * 0.6, w * 0.16, 0.3, PI - 0.3);
    g.stroke();
  },
  bear(g, w, h) {
    g.fillStyle = '#5a3a24';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#a87a4a';
    g.beginPath();
    g.ellipse(w * 0.5, h * 0.66, w * 0.24, h * 0.18, 0, 0, TAU);
    g.fill();
    g.fillStyle = '#1a120c';
    g.beginPath();
    g.ellipse(w * 0.5, h * 0.57, w * 0.1, h * 0.06, 0, 0, TAU);
    g.fill();
    g.strokeStyle = '#1a120c';
    g.lineWidth = w * 0.025;
    g.beginPath();
    g.moveTo(w * 0.5, h * 0.6);
    g.lineTo(w * 0.5, h * 0.7);
    g.arc(w * 0.42, h * 0.7, w * 0.08, 0, PI * 0.8);
    g.moveTo(w * 0.5, h * 0.7);
    g.arc(w * 0.58, h * 0.7, w * 0.08, PI, PI * 0.2, true);
    g.stroke();
    for (const s of [-1, 1]) {
      g.fillStyle = '#1a120c';
      g.beginPath();
      g.arc(w * (0.5 + s * 0.2), h * 0.38, w * 0.055, 0, TAU);
      g.fill();
      g.fillStyle = '#fff';
      g.fillRect(w * (0.5 + s * 0.2) + 1, h * 0.36, 2.4, 2.4);
    }
  },
  fish(g, w, h) {
    g.fillStyle = '#4a7a5a';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(20,50,34,.5)';
    g.lineWidth = 1.6;
    for (let y = 0; y < 9; y++)
      for (let x = 0; x < 8; x++) {
        g.beginPath();
        g.arc(w * (x / 7 + (y % 2) * 0.07), h * (y / 8), w * 0.08, 0.1, PI - 0.1);
        g.stroke();
      }
    g.fillStyle = '#e8e0b8';
    g.beginPath();
    g.ellipse(w * 0.5, h * 0.72, w * 0.32, h * 0.14, 0, 0, TAU);
    g.fill();
    g.fillStyle = '#7a2a2a';
    g.beginPath();
    g.ellipse(w * 0.5, h * 0.72, w * 0.2, h * 0.08, 0, 0, TAU);
    g.fill();
    for (const s of [-1, 1]) {
      g.fillStyle = '#f2e48a';
      g.beginPath();
      g.arc(w * (0.5 + s * 0.27), h * 0.36, w * 0.11, 0, TAU);
      g.fill();
      g.fillStyle = '#101010';
      g.beginPath();
      g.arc(w * (0.5 + s * 0.27), h * 0.36, w * 0.055, 0, TAU);
      g.fill();
    }
  },
};
// ---- puzzles and games: one can see from the box what the evening will be like
const puzzle =
  (name: string, n: string, f: Pt): Pt =>
  (g, w, h) => {
    f(g, w, h * 0.78);
    g.strokeStyle = 'rgba(20,20,24,.16)';
    g.lineWidth = 0.8;
    for (let i = 1; i < 12; i++) {
      g.beginPath();
      for (let k = 0; k <= 20; k++) g.lineTo((i / 12) * w + Math.sin(k * 1.9 + i) * w * 0.012, (k / 20) * h * 0.78);
      g.stroke();
    }
    for (let i = 1; i < 8; i++) {
      g.beginPath();
      for (let k = 0; k <= 28; k++) g.lineTo((k / 28) * w, (i / 8) * h * 0.78 + Math.sin(k * 1.7 + i) * h * 0.014);
      g.stroke();
    }
    g.fillStyle = '#24406a';
    g.fillRect(0, h * 0.78, w, h * 0.22);
    g.fillStyle = '#f6ecd0';
    fit(g, name, w * 0.05, h * 0.89, w * 0.5, h * 0.15, F.cap, 400, 'left');
    fit(g, n + ' pieces', w * 0.95, h * 0.89, w * 0.34, h * 0.09, F.ov, 700, 'right');
  };
const wash =
  (a: string, b: string): Pt =>
  (g, w, h) => {
    const q = g.createLinearGradient(0, 0, w * 0.3, h);
    q.addColorStop(0, a);
    q.addColorStop(1, b);
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
  };
const PUZZLES: [string, string, string, Pt][] = [
  ['fog', 'Fog', '1,000', wash('#c4c8c4', '#d4d6d0')],
  [
    'gravel',
    'Gravel',
    '2,000',
    (g, w, h) => {
      const r = rng(5);
      for (let i = 0; i < 900; i++) {
        const k = 90 + r() * 110;
        g.fillStyle = `rgb(${k | 0},${(k * 0.96) | 0},${(k * 0.9) | 0})`;
        g.beginPath();
        g.ellipse(r() * w, r() * h, r.r(2, 6), r.r(2, 4), r() * 3, 0, TAU);
        g.fill();
      }
    },
  ],
  [
    'cow',
    'Cow, From Close By',
    '750',
    (g, w, h) => {
      g.fillStyle = '#f0ece0';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#1c1a1a';
      for (const [x, y, a, b] of [
        [0.2, 0.3, 0.28, 0.4],
        [0.78, 0.7, 0.36, 0.34],
        [0.66, 0.1, 0.16, 0.2],
      ]) {
        g.beginPath();
        g.ellipse(w * x, h * y, w * a, h * b, 0.4, 0, TAU);
        g.fill();
      }
    },
  ],
  [
    'feb',
    'February',
    '1,500',
    (g, w, h) => {
      wash('#e8ecee', '#f8f8f4')(g, w, h);
      g.strokeStyle = '#5a5048';
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(w * 0.8, h * 0.5);
      g.lineTo(w * 0.8, h * 0.3);
      g.lineTo(w * 0.76, h * 0.2);
      g.moveTo(w * 0.8, h * 0.34);
      g.lineTo(w * 0.84, h * 0.24);
      g.stroke();
    },
  ],
];
const game =
  (name: string, sub: string, bg: string, fg: string, art: (g: G, w: number, h: number) => void): Pt =>
  (g, w, h) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    art(g, w, h);
    g.fillStyle = fg;
    fit(g, name, w / 2, h * 0.24, w * 0.9, h * 0.32, F.cap);
    fit(g, sub, w / 2, h * 0.92, w * 0.88, h * 0.11, F.ov, 700);
  };
const GAMES: [string, Pt][] = [
  [
    'plow',
    game('Plow!', 'Ages 6 and up. Before 5 a.m.', '#24406a', '#f8f2de', (g, w, h) => {
      g.fillStyle = '#e8eef2';
      g.fillRect(0, h * 0.66, w, h * 0.34);
      g.fillStyle = '#e8842a';
      g.fillRect(w * 0.42, h * 0.5, w * 0.3, h * 0.18);
      g.fillRect(w * 0.6, h * 0.4, w * 0.12, h * 0.12);
      g.fillStyle = '#c8a24a';
      g.beginPath();
      g.moveTo(w * 0.42, h * 0.46);
      g.quadraticCurveTo(w * 0.3, h * 0.6, w * 0.36, h * 0.74);
      g.lineTo(w * 0.42, h * 0.72);
      g.fill();
    }),
  ],
  [
    'quiet',
    game('Quiet', 'The game parents buy', '#e4dcc4', '#3a4a3a', (g, w, h) => {
      g.fillStyle = '#c4bca4';
      g.beginPath();
      g.arc(w / 2, h * 0.6, h * 0.17, 0, TAU);
      g.fill();
    }),
  ],
  [
    'turn',
    game('Wait Your Turn', 'For one player', '#a8322a', '#ffe9b0', (g, w, h) => {
      g.fillStyle = '#7a1f1c';
      g.fillRect(w * 0.3, h * 0.44, w * 0.4, h * 0.36);
      g.fillStyle = '#ffe9b0';
      g.beginPath();
      g.arc(w * 0.5, h * 0.62, h * 0.07, 0, TAU);
      g.fill();
    }),
  ],
  [
    'potluck',
    game('Potluck', 'Nine players bring potato salad', '#3a6a4a', '#fbe8b8', (g, w, h) => {
      for (let i = 0; i < 9; i++) {
        g.fillStyle = '#e8dcc0';
        g.beginPath();
        g.ellipse(w * (0.18 + (i % 5) * 0.16), h * (0.52 + ((i / 5) | 0) * 0.2), w * 0.065, h * 0.075, 0, 0, TAU);
        g.fill();
        g.fillStyle = '#f2d878';
        g.beginPath();
        g.ellipse(w * (0.18 + (i % 5) * 0.16), h * (0.5 + ((i / 5) | 0) * 0.2), w * 0.045, h * 0.05, 0, 0, TAU);
        g.fill();
      }
    }),
  ],
  [
    'gas',
    game('Nine Miles to Gas', '2 to 6 players. One gets out and walks', '#d8a03a', '#2a2018', (g, w, h) => {
      g.fillStyle = '#4a4a48';
      g.beginPath();
      g.moveTo(w * 0.2, h * 0.84);
      g.lineTo(w * 0.8, h * 0.84);
      g.lineTo(w * 0.54, h * 0.44);
      g.lineTo(w * 0.5, h * 0.44);
      g.fill();
      g.fillStyle = '#8a2a22';
      g.fillRect(w * 0.44, h * 0.62, w * 0.12, h * 0.11);
    }),
  ],
  [
    'grandpa',
    game('Grandpa Decides', 'No appeal', '#4a3a5a', '#f4e4c4', (g, w, h) => {
      g.fillStyle = '#8a6a4a';
      g.fillRect(w * 0.36, h * 0.44, w * 0.28, h * 0.38);
      g.fillStyle = '#d8b090';
      g.beginPath();
      g.arc(w * 0.5, h * 0.53, h * 0.08, 0, TAU);
      g.fill();
    }),
  ],
];
/** the wrapper of a pack of cards, 1986-87 */
const pack: Pt = (g, w, h) => {
  g.fillStyle = '#1f5b52';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#e0a63a';
  for (let i = 0; i < 5; i++) {
    g.beginPath();
    g.moveTo(w * (i * 0.26 - 0.3), h);
    g.lineTo(w * (i * 0.26 - 0.18), h);
    g.lineTo(w * (i * 0.26 + 0.18), h * 0.7);
    g.lineTo(w * (i * 0.26 + 0.06), h * 0.7);
    g.fill();
  }
  g.save();
  g.translate(w / 2, h * 0.42);
  g.rotate(-0.12);
  g.fillStyle = '#2b2420';
  g.beginPath();
  g.ellipse(0, 0, w * 0.44, h * 0.18, 0, 0, TAU);
  g.fill();
  g.fillStyle = '#f3e7cb';
  fit(g, 'HOCKEY', 0, -h * 0.03, w * 0.72, h * 0.15, F.cap);
  fit(g, '10 CARDS  1 GUM', 0, h * 0.085, w * 0.66, h * 0.06, F.ov, 800);
  g.restore();
  g.fillStyle = 'rgba(255,255,255,.35)';
  g.fillRect(w * 0.12, 0, w * 0.05, h);
  g.fillStyle = 'rgba(0,0,0,.2)';
  for (let i = 0; i < 9; i++) g.fillRect((i / 9) * w, 0, w * 0.05, h * 0.07);
};
/** TESTED, and with what result */
const tested =
  (t: string): Pt =>
  (g, w, h) => {
    g.fillStyle = '#ffe27a';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#a8322a';
    g.fillRect(0, 0, w, h * 0.36);
    g.fillStyle = '#fff6dc';
    fit(g, 'TESTED', w / 2, h * 0.2, w * 0.8, h * 0.25, F.ov, 800);
    g.fillStyle = '#24406a';
    fit(g, t, w / 2, h * 0.68, w * 0.9, h * 0.42, F.mk);
  };
export const TESTED: Record<string, string> = {
  yoyo: 'Comes back',
  kite: 'Took my hat',
  sled: 'Church hill. 9 sec.',
  glue: 'Still attached',
  top: '4 min 12 sec',
  rope: '14',
  glider: 'Once',
  marbles: 'Round',
  frog: 'Stops',
  puzzle: '999',
  horn: 'Neighbors wrote',
  mask: 'Scared the mailman',
  walkie: 'Heard myself',
  jack: 'I don’t trust it',
};
export const LANTERN: Record<Day, string[]> = {
  mon: ['Lantern kits 75¢', 'For Friday. Mind the candle.'],
  wed: ['Lantern kits', 'Take one. He’ll need the light.'],
  sat: ['Lanterns, half off', 'Nobody has burned anything down.'],
};
export const DOOR: Record<Day, string[]> = {
  mon: ['Snow saucers are in.', 'Snow is not.'],
  wed: ['Closed at three today.', 'I’m out looking too.'],
  sat: ['The train is better.', 'Come and see.'],
};
export const paper = () =>
  sheet('hobby', 1424, 2048, () => {
    const L: Cell[] = [];
    for (const k of KITS) L.push(['kit ' + k.id, 216, 144, lid(k)]);
    for (const q of [...NORTH, ...SOUTH]) L.push(['lot ' + q.id, 104, 96, front(q)]);
    L.push(['road', 1200, 120, road]);
    for (const [id, f] of Object.entries(masks)) L.push(['mask ' + id, 100, 116, f]);
    for (const [id, n, k, f] of PUZZLES) L.push(['puzzle ' + id, 132, 100, puzzle(n, k, f)]);
    for (const [id, f] of GAMES) L.push(['game ' + id, 150, 100, f]);
    for (const [id, t] of Object.entries(TESTED)) L.push(['tested ' + id, 84, 48, tested(t)]);
    for (const [i, t] of ['cat’s eyes', 'milkies', 'steelies', 'oxbloods', 'clays', 'swirls', 'chipped', 'found'].entries())
      L.push(['jar ' + i, 72, 24, card(t, { bg: '#f8f2de', fg: '#24406a' })]);
    L.push(
      ['pack', 66, 88, pack],
      ['hockey', 190, 56, card(['Hockey cards 35¢', 'The gum is from last year.'], { bg: '#1f5b52', fg: '#f6e8c0', head: '#ffd86a' })],
      ['lantern', 230, 84, card(LANTERN.mon, { bg: '#ffe9b0', fg: '#8c2f24', tape: true })],
      ['door', 230, 90, card(DOOR.mon, { bg: '#f4f1e6', fg: '#24406a', tape: true })],
      ['gliders', 200, 84, card(['Balsa gliders 39¢', 'Good for one throw.'], { bg: '#f4e4b8', fg: '#2f4a3a' })],
      ['train', 300, 52, card('Please do not help the train.', { bg: '#f4f1e6', fg: '#b3261e' })],
      ['grade', 150, 60, card(['Mt. Salmela', 'Elev. 31 in.'], { bg: '#2f4a3a', fg: '#f0e6c8', font: F.cap })],
      ['five', 170, 72, card(['I close at five.', 'It’s always five somewhere past four.'], { bg: '#f4f1e6', fg: '#24406a' })],
      ['masks', 150, 50, card('Faces $1.25', { bg: '#e8742a', fg: '#fff6e0', font: F.cap })],
      ['walkie', 170, 96, walkies('mon')],
      ['guess', 150, 100, card(['Guess how many.', 'Win the jar.', 'Since 1974.'], { bg: '#f8f2de', fg: '#7a2a20' })],
      ['keep', 110, 56, card(['This step', 'is taken.'], { bg: '#f4f1e6', fg: '#24406a', tape: true })],
      ['horse', 220, 70, card(['The horse is not for sale.', 'You may push.'], { bg: '#f4e4b8', fg: '#7a2a20' })],
      ['saucer', 150, 56, card('Snow saucers $4', { bg: '#dfe8ec', fg: '#24406a' })],
      ['ore', 60, 20, card('ORE', { bg: '#6a2a20', fg: '#f0e0c0', font: F.ov, wt: 800 })],
      ['engine', 76, 22, card('M. & N. No. 6', { bg: '#1c1c1e', fg: '#e0c070', font: F.ov, wt: 800 })],
      [
        'club',
        170,
        220,
        card(['Model Night', 'First Thursday.', 'Bring glue.', 'Open a window.', 'We mean it.'], { bg: '#dfe8dc', fg: '#2a2a3a', head: '#b3261e' }),
      ],
      ['price1', 60, 34, tag('89¢')],
      ['price2', 60, 34, tag('$2.50')],
      ['price3', 60, 34, tag('$12')],
      ['mice', 170, 34, card('Mice have the right of way.', { bg: '#2f4a3a', fg: '#f0e6c8', font: F.cap })],
      ['ghost', 180, 150, ghost],
      ['throttle', 150, 60, card(['0   1   2   3', 'Not 3.'], { bg: '#1c1c1e', fg: '#f0e6c8', font: F.ov, wt: 700 })],
      ['cups', 70, 34, card('COFFEE', { bg: '#f8f2de', fg: '#2a2a2a' })],
      ['cups2', 70, 34, card('NOT COFFEE', { bg: '#f8f2de', fg: '#b3261e' })],
      ['drawers', 260, 200, cabinet],
    );
    return L;
  });
/** what is left of an advertisement on the side of the bank, which used to be a grocer's */
const ghost: Pt = (g, w, h) => {
  const r = rng(1902);
  g.fillStyle = '#c0bcb0';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#7a8a86';
  g.fillRect(w * 0.08, h * 0.1, w * 0.84, h * 0.64);
  g.fillStyle = '#e8e2d0';
  fit(g, 'PUT', w / 2, h * 0.22, w * 0.6, h * 0.15, F.ov, 800);
  fit(g, 'SOMETHING BY.', w / 2, h * 0.4, w * 0.74, h * 0.16, F.ov, 800);
  fit(g, 'Winter comes.', w / 2, h * 0.6, w * 0.7, h * 0.17, F.cap);
  /* and the rows of brick show through all of it */
  g.fillStyle = 'rgba(90,84,74,.28)';
  for (let y = 0; y < h; y += 5) g.fillRect(0, y, w, 0.8);
  for (let i = 0; i < 240; i++) {
    g.fillStyle = r() < 0.6 ? 'rgba(192,188,176,.75)' : 'rgba(80,70,60,.25)';
    g.fillRect(r() * w, r() * h, r.r(1, 9), r.r(1, 3));
  }
};
/** four walkie-talkies in a set, until he has thought about it */
export const walkies = (d: Day) =>
  card(d === 'sat' ? ['Walkie-talkies', 'Set of three.', 'It always was.'] : ['Walkie-talkies', 'Set of four. One is out.', 'He’s good for it.'], {
    bg: '#ead9a4',
    fg: '#24202a',
    head: '#b3261e',
  });
/** the front of the little chest of drawers behind the counter */
export const DRAWERS = [
  'Wheels',
  'Wheels, wrong',
  'Eyes',
  'Noses',
  'Good springs',
  'Bad springs',
  'Keys',
  'What keys open',
  'Snow',
  'Grass',
  'Lake',
  'Smoke',
  'Very small doors',
  'Left mittens',
  'Bells',
  'Toby M.',
  'Whistles',
  'Teeth',
  'Don’t',
  'Peppermints',
];
function cabinet(g: G, w: number, h: number) {
  g.fillStyle = '#6a4426';
  g.fillRect(0, 0, w, h);
  DRAWERS.forEach((t, i) => {
    const x = ((i % 4) * w) / 4 + 2,
      y = (((i / 4) | 0) * h) / 5 + 2,
      a = w / 4 - 4,
      b = h / 5 - 4;
    g.fillStyle = i % 3 ? '#a8743e' : '#9c6a38';
    g.fillRect(x, y, a, b);
    g.fillStyle = '#f2e8cc';
    g.fillRect(x + a * 0.14, y + b * 0.14, a * 0.72, b * 0.36);
    g.fillStyle = '#2a2a3a';
    fit(g, t, x + a / 2, y + b * 0.33, a * 0.68, b * 0.28, F.mk);
    g.fillStyle = '#d8b868';
    g.beginPath();
    g.arc(x + a / 2, y + b * 0.75, b * 0.1, 0, TAU);
    g.fill();
  });
}
/** the shop as one sees it from across the street */
export const view = (g: G, w: number, h: number, lit: boolean) => {
  const q = g.createLinearGradient(0, 0, 0, h),
    r = rng(12);
  q.addColorStop(0, lit ? '#e8c890' : '#8a7a60');
  q.addColorStop(0.55, lit ? '#d8a860' : '#7a6448');
  q.addColorStop(1, lit ? '#5a7a5a' : '#3f5240');
  g.fillStyle = q;
  g.fillRect(0, 0, w, h);
  /* kits on the right, kites on the left, a counter at the back, and something running along under the ceiling */
  for (let s = 0; s < 4; s++)
    for (let i = 0; i < 9; i++) {
      g.fillStyle = r.pick(['#4a6a7a', '#b8a878', '#a8522a', '#3a4a5a', '#d8c090']);
      g.fillRect(w * (0.56 + i * 0.048), h * (0.26 + s * 0.15), w * 0.043, h * 0.11);
    }
  for (let i = 0; i < 5; i++) {
    const x = w * (0.08 + i * 0.085),
      y = h * (0.3 + (i % 2) * 0.16);
    g.fillStyle = ['#c8322a', '#e8b84a', '#2f6a8a', '#e8742a', '#3a6a4a'][i];
    g.beginPath();
    g.moveTo(x, y - h * 0.13);
    g.lineTo(x + w * 0.032, y);
    g.lineTo(x, y + h * 0.17);
    g.lineTo(x - w * 0.032, y);
    g.fill();
  }
  g.fillStyle = '#5a3a24';
  g.fillRect(w * 0.3, h * 0.62, w * 0.24, h * 0.2);
  g.fillStyle = '#3a2618';
  g.fillRect(0, h * 0.13, w, h * 0.018);
  g.fillStyle = '#1c1c1e';
  g.fillRect(w * 0.2, h * 0.07, w * 0.05, h * 0.06);
  for (let i = 0; i < 5; i++) {
    g.fillStyle = i === 4 ? '#b5261c' : '#7a3a28';
    g.fillRect(w * (0.255 + i * 0.036), h * 0.085, w * 0.032, h * 0.045);
  }
  g.fillStyle = lit ? 'rgba(255,240,200,.9)' : 'rgba(240,236,220,.5)';
  for (const x of [0.28, 0.66]) g.fillRect(w * x, h * 0.03, w * 0.14, h * 0.02);
};
