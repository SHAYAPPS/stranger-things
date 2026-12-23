// The photographs on the Whitlocks' walls: four generations, painted by hand on a canvas and then aged the way real ones age.
// A picture is a function of its size, so that it fits on the shared sheet (sheet.ts). Who is on them is written in docs/handbook/homes.md
import { C, clamp, PI, rng, TAU } from '../../core/util';
import { ground, letters, pen, penBox, scrawl, type G, type Painter } from './sheet';
const sh = (c: any, k: number) => '#' + C(c).multiplyScalar(k).getHexString();
export interface Sitter {
  /** middle of the face and half its height, as shares of the picture's height (x of its width) */
  x: number;
  y: number;
  s: number;
  skin: string;
  hair?: string;
  hs?: 'crop' | 'bald' | 'waves' | 'bun' | 'afro' | 'puffs' | 'braids' | 'scarf' | 'none' | 'baby';
  hat?: 'bowler' | 'cloche' | 'sailor' | 'flat' | 'church';
  hc?: string;
  top: string;
  neck?: 'tie' | 'lace' | 'round' | 'collar' | 'bow' | 'sailor' | 'vee' | 'pearls' | 'gown';
  nc?: string;
  /** size of the glasses, 1 = they fit */
  gl?: number;
  gc?: string;
  /** 0 = the photographer said still, 1 = laughing */
  smile?: number;
  stache?: string;
  /** shoulders */
  w?: number;
  fem?: boolean;
  /** leaning */
  a?: number;
  shut?: boolean;
  howl?: boolean;
}
export function person(g: G, W: number, H: number, p: Sitter) {
  const u = p.s * H,
    hair = p.hair || '#1c1512',
    k = u,
    L = (...pts: number[][]) => {
      g.beginPath();
      pts.forEach(([x, y], i) => (i ? g.lineTo(x * k, y * k) : g.moveTo(x * k, y * k)));
    },
    E = (x: number, y: number, rx: number, ry: number, c: string, a = 0, st = 0, en = TAU) => {
      g.fillStyle = c;
      g.beginPath();
      g.ellipse(x * k, y * k, rx * k, ry * k, a, st, en);
      g.fill();
    };
  g.save();
  g.translate(p.x * W, p.y * H);
  g.rotate(p.a || 0);
  const bw = p.w ?? (p.fem ? 1.62 : 1.95),
    deep = 12;
  /* what is behind the head */
  if (p.hs === 'afro') E(0, -0.32, 1.28, 1.22, hair);
  if (p.hs === 'waves') E(0, 0.02, 0.98, 1.16, hair);
  if (p.hs === 'puffs') for (const s of [1, -1]) E(s * 0.82, -0.72, 0.46, 0.46, hair);
  if (p.hs === 'bun') E(0.1, -1.1, 0.42, 0.36, hair);
  if (p.hs === 'braids')
    for (const s of [1, -1]) {
      for (let i = 0; i < 6; i++) E(s * (0.84 + i * 0.03), 0.1 + i * 0.27, 0.14, 0.17, sh(hair, 1 + (i % 2) * 0.5));
      E(s * 1.01, 1.78, 0.2, 0.13, p.nc || '#c8503a');
    }
  /* shoulders and chest, lit from the left */
  const bg = g.createLinearGradient(-bw * k, 0, bw * k, 0);
  bg.addColorStop(0, sh(p.top, 0.94));
  bg.addColorStop(0.34, sh(p.top, 1.14));
  bg.addColorStop(1, sh(p.top, 0.5));
  g.fillStyle = bg;
  g.beginPath();
  g.moveTo(-bw * 1.08 * k, deep * k);
  g.bezierCurveTo(-bw * 1.1 * k, 2.6 * k, -bw * k, 1.72 * k, -0.5 * k, 1.36 * k);
  g.lineTo(0.5 * k, 1.36 * k);
  g.bezierCurveTo(bw * k, 1.72 * k, bw * 1.1 * k, 2.6 * k, bw * 1.08 * k, deep * k);
  g.fill();
  g.strokeStyle = sh(p.top, 0.42);
  g.lineWidth = 0.045 * k;
  for (const s of [1, -1]) {
    g.beginPath();
    g.moveTo(s * bw * 0.72 * k, 2.3 * k);
    g.quadraticCurveTo(s * bw * 0.68 * k, 3.4 * k, s * bw * 0.74 * k, 6 * k);
    g.stroke();
  }
  /* neck */
  g.fillStyle = sh(p.skin, 0.62);
  L([-0.36, 0.5], [0.36, 0.5], [0.42, 1.5], [0, 1.75], [-0.42, 1.5]);
  g.fill();
  const nc = p.nc || '#efe8da';
  switch (p.neck) {
    case 'tie':
      g.fillStyle = '#efe8da';
      L([-0.44, 1.32], [0, 1.72], [0.44, 1.32], [0.62, 1.5], [0.3, 2.5], [-0.3, 2.5], [-0.62, 1.5]);
      g.fill();
      g.fillStyle = nc;
      L([-0.14, 1.66], [0.14, 1.66], [0.1, 1.9], [0.2, 3.1], [-0.2, 3.1], [-0.1, 1.9]);
      g.fill();
      g.fillStyle = sh(p.top, 0.78);
      for (const s of [1, -1]) {
        L([s * 0.6, 1.42], [s * 0.9, 1.9], [s * 0.5, 2.2], [s * 0.18, 3.6], [s * 0.28, 2.4]);
        g.fill();
      }
      break;
    case 'collar':
      g.fillStyle = sh(p.top, 1.3);
      for (const s of [1, -1]) {
        L([s * 0.42, 1.26], [s * 0.72, 1.56], [s * 0.3, 2.05], [0, 1.7]);
        g.fill();
      }
      break;
    case 'lace':
      g.fillStyle = nc;
      L([-0.4, 1.16], [0.4, 1.16], [0.66, 1.62], [0, 2.3], [-0.66, 1.62]);
      g.fill();
      E(0, 1.62, 0.1, 0.12, '#7a5a3a');
      break;
    case 'round':
      E(0, 1.5, 0.56, 0.24, p.skin);
      break;
    case 'gown':
      E(0, 1.62, 0.8, 0.46, p.skin);
      E(0, 1.42, 0.36, 0.3, sh(p.skin, 0.72));
      break;
    case 'pearls':
      E(0, 1.5, 0.6, 0.3, p.skin);
      for (let i = -5; i <= 5; i++) E(i * 0.1, 1.68 - Math.abs(i) * Math.abs(i) * 0.012, 0.062, 0.062, '#f4eede');
      break;
    case 'bow':
      g.fillStyle = nc;
      for (const s of [1, -1]) {
        L([0, 1.6], [s * 0.46, 1.36], [s * 0.46, 1.86]);
        g.fill();
      }
      E(0, 1.6, 0.11, 0.11, sh(nc, 0.8));
      break;
    case 'vee':
      g.fillStyle = p.skin;
      L([-0.4, 1.3], [0.4, 1.3], [0, 2.1]);
      g.fill();
      break;
    case 'sailor':
      g.fillStyle = sh(p.top, 1.05);
      L([-0.6, 1.3], [0, 2.1], [0.6, 1.3], [1.1, 1.8], [0, 2.9], [-1.1, 1.8]);
      g.fill();
      g.fillStyle = '#1c2430';
      L([-0.12, 2.1], [0.12, 2.1], [0.2, 3.2], [-0.2, 3.2]);
      g.fill();
      g.strokeStyle = '#2c3a50';
      g.lineWidth = 0.05 * k;
      L([-0.94, 1.74], [0, 2.68], [0.94, 1.74]);
      g.stroke();
      break;
  }
  /* ears, then the face */
  if (p.hs !== 'waves') for (const s of [1, -1]) E(s * 0.75, 0.04, 0.11, 0.2, sh(p.skin, s < 0 ? 0.92 : 0.6));
  const f = g.createRadialGradient(-0.26 * k, -0.34 * k, 0.1 * k, 0, 0.05 * k, 1.12 * k);
  f.addColorStop(0, sh(p.skin, 1.42));
  f.addColorStop(0.42, sh(p.skin, 1.08));
  f.addColorStop(1, sh(p.skin, 0.5));
  g.fillStyle = f;
  g.beginPath();
  g.moveTo(0, -k);
  g.bezierCurveTo(0.6 * k, -k, 0.8 * k, -0.45 * k, 0.75 * k, 0.05 * k);
  g.bezierCurveTo(0.72 * k, 0.5 * k, 0.45 * k, k, 0, k);
  g.bezierCurveTo(-0.45 * k, k, -0.72 * k, 0.5 * k, -0.75 * k, 0.05 * k);
  g.bezierCurveTo(-0.8 * k, -0.45 * k, -0.6 * k, -k, 0, -k);
  g.fill();
  const dark = sh(p.skin, 0.34),
    sm = p.smile ?? 0.35;
  for (const s of [1, -1]) {
    E(s * 0.31, 0, 0.21, 0.13, sh(p.skin, 0.7));
    if (p.shut || p.howl) {
      g.strokeStyle = dark;
      g.lineWidth = 0.05 * k;
      g.beginPath();
      g.arc(s * 0.31 * k, (p.howl ? 0.03 : -0.03) * k, 0.14 * k, p.howl ? PI * 1.1 : 0.2, p.howl ? PI * 1.9 : PI - 0.2);
      g.stroke();
    } else {
      E(s * 0.31, 0, 0.14, 0.078 * (1 - sm * 0.25), '#e6dccd');
      E(s * 0.31 + 0.01, 0, 0.072, 0.074, '#1a100b');
      E(s * 0.31 - 0.015, -0.025, 0.02, 0.02, '#ffffff');
      g.strokeStyle = dark;
      g.lineWidth = 0.036 * k;
      g.beginPath();
      g.ellipse(s * 0.31 * k, 0.012 * k, 0.16 * k, 0.1 * k, 0, PI * 1.08, PI * 1.92);
      g.stroke();
    }
    g.strokeStyle = hair;
    g.lineWidth = (p.fem ? 0.045 : 0.075) * k;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(s * 0.15 * k, (-0.2 - (p.howl ? 0.06 : 0)) * k);
    g.quadraticCurveTo(s * 0.34 * k, (-0.3 - sm * 0.04) * k, s * 0.5 * k, -0.19 * k);
    g.stroke();
  }
  /* nose */
  g.fillStyle = 'rgba(30,14,6,.28)';
  L([0.03, -0.05], [0.13, 0.32], [0.02, 0.36]);
  g.fill();
  E(0, 0.33, 0.155, 0.075, sh(p.skin, 0.86));
  for (const s of [1, -1]) E(s * 0.075, 0.37, 0.036, 0.024, dark);
  g.strokeStyle = 'rgba(255,236,214,.22)';
  g.lineWidth = 0.06 * k;
  L([-0.02, -0.05], [-0.02, 0.27]);
  g.stroke();
  /* mouth */
  const lip = sh(C(p.skin).lerp(C('#7a2c28'), 0.42), 0.82);
  if (p.howl) {
    E(0, 0.6, 0.27, 0.24, '#3a1410');
    E(0, 0.72, 0.17, 0.09, '#a85a50');
  } else {
    const y = 0.6,
      c = 0.07 * sm;
    g.fillStyle = lip;
    g.beginPath();
    g.moveTo(-0.27 * k, (y - c) * k);
    g.quadraticCurveTo(-0.08 * k, (y - 0.08 + c * 0.4) * k, 0, (y - 0.045 + c * 0.4) * k);
    g.quadraticCurveTo(0.08 * k, (y - 0.08 + c * 0.4) * k, 0.27 * k, (y - c) * k);
    g.quadraticCurveTo(0, (y + 0.17 + c * 1.8) * k, -0.27 * k, (y - c) * k);
    g.fill();
    if (sm > 0.55) {
      g.fillStyle = '#f0e8dc';
      g.beginPath();
      g.moveTo(-0.21 * k, (y - c * 0.5) * k);
      g.quadraticCurveTo(0, (y + 0.02 + c) * k, 0.21 * k, (y - c * 0.5) * k);
      g.quadraticCurveTo(0, (y + 0.1 + c * 1.7) * k, -0.21 * k, (y - c * 0.5) * k);
      g.fill();
    } else {
      g.strokeStyle = dark;
      g.lineWidth = 0.028 * k;
      g.beginPath();
      g.moveTo(-0.25 * k, (y - c) * k);
      g.quadraticCurveTo(0, (y + 0.03 + c * 1.6) * k, 0.25 * k, (y - c) * k);
      g.stroke();
    }
  }
  if (sm > 0.5)
    for (const s of [1, -1]) {
      g.strokeStyle = 'rgba(30,14,6,.3)';
      g.lineWidth = 0.03 * k;
      g.beginPath();
      g.arc(s * 0.2 * k, 0.5 * k, 0.24 * k, s > 0 ? -0.5 : PI - 0.6, s > 0 ? 0.6 : PI + 0.5);
      g.stroke();
    }
  if (p.stache) {
    g.strokeStyle = p.stache;
    g.lineWidth = 0.085 * k;
    g.beginPath();
    g.moveTo(-0.21 * k, 0.51 * k);
    g.quadraticCurveTo(0, 0.42 * k, 0.21 * k, 0.51 * k);
    g.stroke();
  }
  /* hair in front */
  g.fillStyle = hair;
  const line = (y: number, e: number, top: number) => {
    g.beginPath();
    g.moveTo(-0.79 * k, e * k);
    g.bezierCurveTo(-0.92 * k, -0.7 * k, -0.6 * k, top * k, 0, top * k);
    g.bezierCurveTo(0.6 * k, top * k, 0.92 * k, -0.7 * k, 0.79 * k, e * k);
    g.bezierCurveTo(0.7 * k, -0.4 * k, 0.56 * k, y * k, 0, y * k);
    g.bezierCurveTo(-0.56 * k, y * k, -0.7 * k, -0.4 * k, -0.79 * k, e * k);
    g.fill();
  };
  if (p.hs === 'crop' || p.hs === 'bun' || p.hs === 'puffs' || p.hs === 'braids') line(p.hs === 'crop' ? -0.6 : -0.64, -0.08, -1.12);
  if (p.hs === 'afro') line(-0.56, 0.05, -1.3);
  if (p.hs === 'baby') {
    g.globalAlpha = 0.55;
    line(-0.78, -0.42, -1.05);
    g.globalAlpha = 1;
  }
  if (p.hs === 'waves') {
    g.beginPath();
    g.moveTo(-0.3 * k, -0.98 * k);
    g.bezierCurveTo(0.7 * k, -1.24 * k, 1.05 * k, -0.4 * k, 0.86 * k, 0.4 * k);
    g.bezierCurveTo(0.78 * k, -0.3 * k, 0.4 * k, -0.62 * k, -0.3 * k, -0.7 * k);
    g.bezierCurveTo(-0.66 * k, -0.5 * k, -0.76 * k, -0.1 * k, -0.86 * k, 0.4 * k);
    g.bezierCurveTo(-1.06 * k, -0.5 * k, -0.7 * k, -1.02 * k, -0.3 * k, -0.98 * k);
    g.fill();
    g.strokeStyle = 'rgba(255,230,200,.2)';
    g.lineWidth = 0.05 * k;
    for (const q of [0, 0.14]) {
      g.beginPath();
      g.moveTo((-0.16 + q) * k, (-0.9 + q * 0.4) * k);
      g.bezierCurveTo(0.5 * k, (-1.02 + q) * k, 0.8 * k, (-0.6 + q) * k, (0.86 - q * 0.4) * k, 0);
      g.stroke();
    }
  }
  if (p.hs === 'scarf') {
    g.fillStyle = p.hc || '#c8783a';
    line(-0.52, -0.04, -1.2);
    E(-0.72, -0.16, 0.17, 0.13, sh(p.hc || '#c8783a', 0.8));
  }
  const hc = p.hc || '#2c2a2a';
  switch (p.hat) {
    case 'bowler':
      E(0, -0.98, 0.72, 0.62, hc, 0, PI, TAU);
      E(0, -0.92, 1.06, 0.13, sh(hc, 1.3));
      E(0, -1.0, 0.73, 0.09, sh(hc, 0.6));
      break;
    case 'flat':
      E(-0.05, -0.92, 0.92, 0.4, hc);
      E(0, -0.66, 0.7, 0.13, sh(hc, 0.6));
      break;
    case 'cloche':
      E(0, -0.56, 0.86, 0.72, hc, 0, PI, TAU);
      E(0, -0.54, 0.9, 0.2, sh(hc, 0.75));
      E(0.56, -0.66, 0.17, 0.17, '#e8d8c0');
      break;
    case 'church':
      E(0, -0.94, 0.66, 0.5, hc, -0.12, PI, TAU);
      E(0.04, -0.86, 1.3, 0.2, sh(hc, 1.2), -0.12);
      for (let i = 0; i < 5; i++) E(0.42 + (i % 3) * 0.13, -1.05 - (i % 2) * 0.13, 0.1, 0.1, ['#f0dcd0', '#e0b0a0', '#f8f0e4'][i % 3]);
      break;
    case 'sailor':
      g.fillStyle = '#f2eee4';
      L([-0.7, -0.74], [-0.78, -1.14], [0.78, -1.14], [0.7, -0.74]);
      g.fill();
      E(0, -1.14, 0.78, 0.13, '#ffffff');
      E(0, -0.72, 0.72, 0.1, '#d8d4c8');
      break;
  }
  if (p.gl) {
    const q = p.gl;
    g.strokeStyle = p.gc || '#2a1e18';
    g.lineWidth = 0.055 * q * k;
    for (const s of [1, -1]) {
      g.fillStyle = 'rgba(230,240,240,.16)';
      g.beginPath();
      (g as any).roundRect((s * 0.32 - 0.23 * q) * k, (0.02 - 0.19 * q) * k, 0.46 * q * k, 0.4 * q * k, 0.13 * q * k);
      g.fill();
      g.stroke();
    }
    L([-0.32 + 0.23 * q, 0], [0.32 - 0.23 * q, 0]);
    g.stroke();
  }
  g.restore();
}
// ---------- what light, chemistry and forty years on a wall do to a picture
type Kind = 'sepia' | 'bw' | 'colour' | 'faded' | 'school';
export function old(g: G, W: number, H: number, k: Kind, seed: number, edge = 0.05) {
  const over = (m: GlobalCompositeOperation, c: string) => {
      g.globalCompositeOperation = m;
      g.fillStyle = c;
      g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'source-over';
    },
    r = rng(seed);
  if (k === 'sepia' || k === 'bw') over('saturation', '#808080');
  if (k === 'sepia') {
    over('color', '#9a6c3c');
    over('soft-light', 'rgba(255,226,180,.4)');
    over('lighten', '#3a281a');
  } else if (k === 'bw') {
    over('color', '#8a7c6c');
    over('lighten', '#262220');
  } else if (k === 'colour') {
    over('soft-light', 'rgba(255,176,96,.42)');
    over('lighten', '#2e1c1c');
  } else if (k === 'faded') {
    over('soft-light', 'rgba(255,150,110,.5)');
    over('lighten', '#4a2e2a');
    over('multiply', 'rgba(255,238,206,1)');
  } else over('soft-light', 'rgba(255,210,150,.25)');
  for (let i = 0; i < (W * H) / 26; i++) {
    g.fillStyle = r() < 0.5 ? 'rgba(255,248,236,.05)' : 'rgba(20,10,4,.06)';
    g.fillRect(r() * W, r() * H, 1.5, 1.5);
  }
  const v = g.createRadialGradient(W / 2, H * 0.46, Math.min(W, H) * 0.34, W / 2, H / 2, Math.hypot(W, H) * 0.56);
  v.addColorStop(0, 'rgba(20,10,4,0)');
  v.addColorStop(1, `rgba(20,10,4,${k === 'school' ? 0.14 : 0.34})`);
  g.fillStyle = v;
  g.fillRect(0, 0, W, H);
  if (k === 'sepia')
    for (let i = 0; i < 5; i++) {
      g.strokeStyle = `rgba(250,236,210,${r.r(0.1, 0.28)})`;
      g.lineWidth = r.r(0.5, 1.4);
      g.beginPath();
      const x = r() * W,
        y = r() * H;
      g.moveTo(x, y);
      g.lineTo(x + r.r(-30, 30), y + r.r(-50, 50));
      g.stroke();
    }
  if (edge) {
    const e = edge * Math.min(W, H);
    g.strokeStyle = k === 'sepia' ? '#d8c4a0' : '#efe8d8';
    g.lineWidth = e * 2;
    g.strokeRect(0, 0, W, H);
  }
}
const drape = (g: G, W: number, H: number, a: string, b: string) => {
  const q = g.createLinearGradient(0, 0, W, H);
  q.addColorStop(0, a);
  q.addColorStop(1, b);
  g.fillStyle = q;
  g.fillRect(0, 0, W, H);
};
const VIOLA = '#80543a',
  EZRA = '#5c3a28',
  IDA = '#966444',
  OTIS = '#573624',
  LOR = '#8e5a3a',
  MARC = '#6a4129',
  DEZ = '#7a4a2e';
/** Ezra and Viola Prentiss, Detroit, 1916. He is seated because he was taller and the photographer charged by the plate */
const p1916: Painter = (g, W, H) => {
  drape(g, W, H, '#8a7a66', '#3e342a');
  g.fillStyle = 'rgba(40,28,18,.5)';
  for (let i = 0; i < 6; i++) g.fillRect(W * (0.02 + i * 0.045), 0, W * 0.018, H);
  g.fillStyle = '#4a3424';
  g.fillRect(0, H * 0.86, W, H);
  person(g, W, H, { x: 0.63, y: 0.3, s: 0.082, skin: VIOLA, fem: true, hs: 'bun', top: '#d8ccb8', neck: 'lace', smile: 0.15, w: 1.55 });
  g.fillStyle = '#2c2018';
  g.beginPath();
  (g as any).roundRect(W * 0.16, H * 0.52, W * 0.44, H * 0.5, 12);
  g.fill();
  person(g, W, H, { x: 0.37, y: 0.42, s: 0.088, skin: EZRA, hs: 'crop', top: '#2a2624', neck: 'tie', nc: '#3a3430', stache: '#1a1210', smile: 0.1 });
  /* her hand on his shoulder, his hat on his knee */
  g.fillStyle = sh(VIOLA, 0.9);
  g.beginPath();
  g.ellipse(W * 0.505, H * 0.565, W * 0.034, H * 0.016, 0.3, 0, TAU);
  g.fill();
  g.fillStyle = '#191512';
  g.beginPath();
  g.ellipse(W * 0.44, H * 0.83, W * 0.13, H * 0.03, 0, 0, TAU);
  g.ellipse(W * 0.44, H * 0.8, W * 0.075, H * 0.045, 0, 0, TAU);
  g.fill();
  old(g, W, H, 'sepia', 16, 0);
  /* the oval card it sits in */
  g.save();
  g.beginPath();
  g.rect(0, 0, W, H);
  g.ellipse(W / 2, H * 0.47, W * 0.42, H * 0.42, 0, 0, TAU, true);
  g.clip();
  ground(g, W, H, '#8a7458', 6, 1);
  g.restore();
  g.strokeStyle = '#d8c08a';
  g.lineWidth = 2;
  g.beginPath();
  g.ellipse(W / 2, H * 0.47, W * 0.42, H * 0.42, 0, 0, TAU);
  g.stroke();
};
/** Otis Whitlock on his first day at the foundry, 1941 */
const p1941: Painter = (g, W, H) => {
  drape(g, W, H, '#c0bcb4', '#8c8880');
  g.fillStyle = '#5a5650';
  g.fillRect(0, H * 0.2, W, H * 0.44);
  g.fillStyle = '#403c38';
  for (let i = 0; i < 5; i++) g.fillRect(W * (0.06 + i * 0.2), H * 0.28, W * 0.11, H * 0.22);
  g.fillRect(W * 0.76, 0, W * 0.09, H * 0.3);
  g.fillStyle = '#8e8a82';
  g.fillRect(0, H * 0.72, W, H);
  person(g, W, H, { x: 0.47, y: 0.33, s: 0.09, skin: OTIS, hs: 'crop', hat: 'flat', hc: '#4a4640', top: '#5a5e62', neck: 'collar', smile: 0.62 });
  g.fillStyle = '#24211e';
  g.beginPath();
  (g as any).roundRect(W * 0.66, H * 0.76, W * 0.2, H * 0.13, 5);
  g.fill();
  g.fillStyle = OTIS;
  g.fillRect(W * 0.72, H * 0.73, W * 0.08, H * 0.04);
  old(g, W, H, 'bw', 41);
};
/** Ida Prentiss in the door of her shop on Hastings Street, 1948; the child on the step is Lorraine */
const p1948: Painter = (g, W, H) => {
  drape(g, W, H, '#8a8680', '#6a665e');
  g.strokeStyle = 'rgba(30,26,22,.4)';
  g.lineWidth = 1;
  for (let y = 0; y < H * 0.2; y += 6) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(W, y);
    g.stroke();
  }
  g.fillStyle = '#24201c';
  g.fillRect(W * 0.04, H * 0.13, W * 0.92, H * 0.15);
  letters(g, 'PRENTISS ALTERATIONS', W / 2, H * 0.245, H * 0.1, { align: 'center', col: '#f0e8d4', wt: 800, max: W * 0.84, lean: 0 });
  /* the window: two dress forms and a card */
  g.fillStyle = '#3a3630';
  g.fillRect(W * 0.06, H * 0.32, W * 0.5, H * 0.46);
  for (const [x, c] of [
    [0.17, '#d8d0c0'],
    [0.33, '#8a7468'],
  ] as [number, string][]) {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(W * (x - 0.04), H * 0.42);
    g.bezierCurveTo(W * (x - 0.05), H * 0.52, W * (x - 0.02), H * 0.55, W * (x - 0.07), H * 0.76);
    g.lineTo(W * (x + 0.07), H * 0.76);
    g.bezierCurveTo(W * (x + 0.02), H * 0.55, W * (x + 0.05), H * 0.52, W * (x + 0.04), H * 0.42);
    g.fill();
  }
  g.fillStyle = '#efe8d8';
  g.fillRect(W * 0.43, H * 0.5, W * 0.1, H * 0.13);
  letters(g, 'WHILE', W * 0.48, H * 0.555, H * 0.035, { align: 'center', wt: 800 });
  letters(g, 'U WAIT', W * 0.48, H * 0.6, H * 0.035, { align: 'center', wt: 800 });
  g.strokeStyle = '#d8d0c0';
  g.lineWidth = 3;
  g.strokeRect(W * 0.06, H * 0.32, W * 0.5, H * 0.46);
  g.fillStyle = '#1c1814';
  g.fillRect(W * 0.62, H * 0.32, W * 0.28, H * 0.56);
  g.fillStyle = '#a8a298';
  g.fillRect(0, H * 0.86, W, H);
  g.fillStyle = '#c4beb2';
  g.fillRect(W * 0.58, H * 0.82, W * 0.36, H * 0.06);
  person(g, W, H, { x: 0.76, y: 0.42, s: 0.055, skin: IDA, fem: true, hs: 'waves', top: '#6a6460', neck: 'collar', smile: 0.45, w: 1.5 });
  /* a tape measure round her neck */
  g.strokeStyle = '#f0e8d0';
  g.lineWidth = 2.6;
  g.beginPath();
  g.moveTo(W * 0.735, H * 0.7);
  g.quadraticCurveTo(W * 0.715, H * 0.52, W * 0.745, H * 0.49);
  g.moveTo(W * 0.775, H * 0.49);
  g.quadraticCurveTo(W * 0.805, H * 0.54, W * 0.79, H * 0.76);
  g.stroke();
  person(g, W, H, { x: 0.655, y: 0.71, s: 0.036, skin: LOR, fem: true, hs: 'puffs', top: '#e8e0d0', neck: 'round', smile: 0.05, w: 1.3 });
  old(g, W, H, 'bw', 48);
};
/** the picture with the date on its back */
export const pBaby: Painter = (g, W, H) => {
  drape(g, W, H, '#b8b0a4', '#6e665c');
  g.fillStyle = '#e8e2d6';
  g.beginPath();
  g.ellipse(W * 0.5, H * 0.92, W * 0.62, H * 0.4, 0, 0, TAU);
  g.fill();
  g.strokeStyle = 'rgba(90,80,68,.4)';
  g.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    g.beginPath();
    g.moveTo(W * (0.28 + i * 0.055), H * 0.62);
    g.quadraticCurveTo(W * (0.16 + i * 0.085), H * 0.8, W * (0.1 + i * 0.1), H);
    g.stroke();
  }
  /* two fists */
  for (const [x, y] of [
    [0.24, 0.57],
    [0.79, 0.52],
  ]) {
    g.fillStyle = LOR;
    g.beginPath();
    g.arc(W * x, H * y, H * 0.045, 0, TAU);
    g.fill();
  }
  person(g, W, H, { x: 0.51, y: 0.39, s: 0.175, skin: LOR, hs: 'baby', top: '#f2ece0', neck: 'bow', nc: '#f8f4ea', howl: true, w: 1.3 });
  old(g, W, H, 'bw', 46);
};
/** Lorraine and her sisters on the stoop, Easter 1955. She is the one who will not look at the camera */
const p1955: Painter = (g, W, H) => {
  drape(g, W, H, '#7a5a4a', '#5a4034');
  g.strokeStyle = 'rgba(30,14,8,.35)';
  g.lineWidth = 1;
  for (let y = 0; y < H; y += 7) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(W, y);
    g.stroke();
  }
  g.fillStyle = '#b8aca0';
  for (let i = 0; i < 3; i++) g.fillRect(0, H * (0.78 + i * 0.08), W, H * 0.06);
  person(g, W, H, {
    x: 0.22,
    y: 0.42,
    s: 0.1,
    skin: '#87573a',
    fem: true,
    hs: 'waves',
    hat: 'church',
    hc: '#e8c8b8',
    top: '#e8b8a8',
    neck: 'pearls',
    smile: 0.7,
  });
  person(g, W, H, {
    x: 0.52,
    y: 0.36,
    s: 0.103,
    skin: IDA,
    fem: true,
    hs: 'waves',
    hat: 'church',
    hc: '#a8c0b8',
    top: '#9ab8b0',
    neck: 'collar',
    smile: 0.6,
  });
  person(g, W, H, {
    x: 0.8,
    y: 0.55,
    s: 0.086,
    skin: LOR,
    fem: true,
    hs: 'braids',
    nc: '#e8c84a',
    top: '#f0e4c0',
    neck: 'round',
    smile: 0,
    a: 0.14,
    w: 1.4,
  });
  old(g, W, H, 'faded', 55);
};
/** the drawing office, 1964: eleven men and her */
const p1964: Painter = (g, W, H) => {
  drape(g, W, H, '#a8b0a8', '#7a8278');
  g.fillStyle = '#e8ecdc';
  g.fillRect(W * 0.06, H * 0.05, W * 0.36, H * 0.3);
  g.strokeStyle = '#7a8070';
  g.lineWidth = 3;
  for (let i = 1; i < 4; i++) {
    g.beginPath();
    g.moveTo(W * (0.06 + i * 0.09), H * 0.05);
    g.lineTo(W * (0.06 + i * 0.09), H * 0.35);
    g.stroke();
  }
  for (let i = 0; i < 4; i++) {
    const x = 0.55 + i * 0.13;
    g.fillStyle = '#e4dccc';
    g.fillRect(W * (x - 0.04), H * 0.27, W * 0.09, H * 0.13);
    g.fillStyle = '#c89a7a';
    g.beginPath();
    g.arc(W * x, H * 0.225, H * 0.028, 0, TAU);
    g.fill();
    g.fillStyle = '#4a3a2c';
    g.beginPath();
    g.arc(W * x, H * 0.212, H * 0.028, PI, TAU);
    g.fill();
  }
  person(g, W, H, { x: 0.42, y: 0.4, s: 0.098, skin: LOR, fem: true, hs: 'waves', top: '#d8903a', neck: 'collar', smile: 0.3, a: 0.05 });
  /* the board, and what is on it */
  g.save();
  g.translate(W * 0.5, H * 0.8);
  g.rotate(-0.06);
  g.fillStyle = '#8a6a44';
  g.fillRect(-W * 0.6, -H * 0.03, W * 1.2, H * 0.4);
  g.fillStyle = '#f4f0e0';
  g.fillRect(-W * 0.36, 0, W * 0.78, H * 0.3);
  penBox(g, -W * 0.28, H * 0.05, W * 0.5, H * 0.14, 1.6, '#3a4a5a', 3);
  for (let i = 0; i < 6; i++) penBox(g, -W * 0.25 + i * W * 0.08, H * 0.075, W * 0.05, H * 0.05, 1.2, '#3a4a5a', i);
  g.fillStyle = '#c8a860';
  g.fillRect(-W * 0.5, H * 0.21, W, H * 0.022);
  g.restore();
  g.fillStyle = LOR;
  g.beginPath();
  g.ellipse(W * 0.67, H * 0.83, W * 0.045, H * 0.022, -0.5, 0, TAU);
  g.fill();
  old(g, W, H, 'colour', 64);
};
/** Electrician's Mate Whitlock, 1967 */
const pNavy: Painter = (g, W, H) => {
  drape(g, W, H, '#8ab0c0', '#c8d8d4');
  g.fillStyle = '#5a7a88';
  g.fillRect(0, H * 0.62, W, H);
  g.fillStyle = '#7a8488';
  g.beginPath();
  g.moveTo(W * 0.5, H * 0.62);
  g.lineTo(W, H * 0.62);
  g.lineTo(W, H * 0.42);
  g.lineTo(W * 0.7, H * 0.44);
  g.lineTo(W * 0.62, H * 0.52);
  g.lineTo(W * 0.48, H * 0.54);
  g.fill();
  g.fillRect(W * 0.8, H * 0.2, W * 0.025, H * 0.25);
  person(g, W, H, { x: 0.44, y: 0.36, s: 0.115, skin: MARC, hs: 'crop', hat: 'sailor', top: '#f0ece2', neck: 'sailor', smile: 0.85 });
  old(g, W, H, 'colour', 67);
};
/** city hall, June 1970. It rained, and she had made the dress */
const pWed: Painter = (g, W, H) => {
  drape(g, W, H, '#b8b4a8', '#8a867c');
  g.fillStyle = '#d8d2c4';
  for (const x of [0.02, 0.4, 0.82]) g.fillRect(W * x, 0, W * 0.13, H * 0.8);
  g.fillStyle = '#a8a294';
  for (let i = 0; i < 4; i++) g.fillRect(0, H * (0.8 + i * 0.05), W, H * 0.038);
  person(g, W, H, {
    x: 0.36,
    y: 0.33,
    s: 0.092,
    skin: MARC,
    hs: 'afro',
    top: '#2f4a6a',
    neck: 'tie',
    nc: '#e8b84a',
    stache: '#17100c',
    smile: 1,
    a: 0.06,
  });
  person(g, W, H, { x: 0.63, y: 0.39, s: 0.087, skin: LOR, fem: true, hs: 'afro', top: '#f8f2e4', neck: 'gown', smile: 1, a: -0.1, shut: true });
  for (const [x, y] of [
    [0.52, 0.72],
    [0.56, 0.7],
    [0.5, 0.75],
    [0.55, 0.76],
    [0.59, 0.74],
  ]) {
    g.fillStyle = ['#e8c84a', '#f4f0e4', '#d8783a'][Math.round(x * 100) % 3];
    g.beginPath();
    g.arc(W * x, H * y, H * 0.02, 0, TAU);
    g.fill();
  }
  const r = rng(70);
  g.fillStyle = 'rgba(255,255,255,.9)';
  for (let i = 0; i < 60; i++) {
    g.save();
    g.translate(r() * W, r() * H * 0.75);
    g.rotate(r() * PI);
    g.fillRect(0, 0, 3.4, 1.2);
    g.restore();
  }
  old(g, W, H, 'faded', 70);
};
/** Desmond, eleven months, with the one thing he would not give back */
const pDez1: Painter = (g, W, H) => {
  g.fillStyle = '#f4f0e6';
  g.fillRect(0, 0, W, H);
  const a = W * 0.07,
    q = W - a * 2;
  g.save();
  g.beginPath();
  g.rect(a, a, q, q * 0.98);
  g.clip();
  g.translate(a, a);
  drape(g, q, q, '#a87a3a', '#6a4a2a');
  g.fillStyle = '#c86a2a';
  g.fillRect(0, q * 0.7, q, q);
  person(g, q, q, { x: 0.47, y: 0.42, s: 0.2, skin: DEZ, hs: 'baby', top: '#e8d8a0', neck: 'round', smile: 1, w: 1.35 });
  g.strokeStyle = '#d8dce0';
  g.lineWidth = q * 0.022;
  g.beginPath();
  g.moveTo(q * 0.77, q * 0.75);
  g.lineTo(q * 0.89, q * 0.42);
  g.stroke();
  g.strokeStyle = '#d8a02a';
  g.lineWidth = q * 0.06;
  g.beginPath();
  g.moveTo(q * 0.73, q * 0.87);
  g.lineTo(q * 0.77, q * 0.75);
  g.stroke();
  g.fillStyle = DEZ;
  g.beginPath();
  g.arc(q * 0.75, q * 0.83, q * 0.07, 0, TAU);
  g.fill();
  old(g, q, q, 'faded', 74, 0);
  g.restore();
  scrawl(g, "won't give it back", W / 2, H * 0.94, H * 0.075, { align: 'center', col: '#2c3a5a', up: 0.01 });
};
/** everybody, 1979. The camera had a ten-second timer. Marcus needed eleven */
const p1979: Painter = (g, W, H) => {
  drape(g, W, H, '#8a6a42', '#5a4028');
  g.fillStyle = '#d8b878';
  g.fillRect(W * 0.06, 0, W * 0.2, H * 0.32);
  const row: Sitter[] = [
    { x: 0.13, y: 0.42, s: 0.075, skin: OTIS, hs: 'crop', hair: '#a8a29a', top: '#5a6a58', neck: 'collar', gl: 1, smile: 0.7 },
    { x: 0.27, y: 0.45, s: 0.072, skin: IDA, fem: true, hs: 'bun', hair: '#c8c2b8', top: '#8a3a4a', neck: 'pearls', gl: 1, smile: 0.5 },
    { x: 0.41, y: 0.4, s: 0.072, skin: '#87573a', fem: true, hs: 'afro', top: '#c8a03a', neck: 'vee', smile: 0.9 },
    { x: 0.55, y: 0.44, s: 0.07, skin: LOR, fem: true, hs: 'afro', top: '#2f7a74', neck: 'vee', smile: 1 },
    { x: 0.68, y: 0.5, s: 0.056, skin: DEZ, hs: 'afro', top: '#c8502f', neck: 'round', gl: 1.15, smile: 0.9 },
  ];
  row.forEach((p) => person(g, W, H, p));
  g.fillStyle = '#efe6d4';
  g.fillRect(0, H * 0.72, W, H);
  const r = rng(79);
  for (let i = 0; i < 9; i++) {
    g.fillStyle = r.pick(['#b8502f', '#d8a84a', '#6a8a5a', '#8a4a34', '#f8f4ea']);
    g.beginPath();
    g.ellipse(W * (0.07 + i * 0.105), H * r.r(0.79, 0.9), W * 0.045, H * 0.035, 0, 0, TAU);
    g.fill();
  }
  /* the blur is Dad */
  g.save();
  for (let i = 0; i < 9; i++) {
    g.globalAlpha = 0.17;
    person(g, W, H, {
      x: 0.83 + i * 0.017,
      y: 0.33 + i * 0.006,
      s: 0.076,
      skin: MARC,
      hs: 'afro',
      top: '#e0d8c8',
      neck: 'collar',
      smile: 1,
      a: -0.3,
    });
  }
  g.restore();
  old(g, W, H, 'faded', 79);
};
/** May 1986. The mattress came off at Saginaw */
const pCar: Painter = (g, W, H) => {
  drape(g, W, H, '#b8d0dc', '#dce4dc');
  g.fillStyle = '#9a5a44';
  g.fillRect(0, H * 0.06, W * 0.36, H * 0.6);
  g.fillStyle = '#e8e0cc';
  for (const [x, y] of [
    [0.05, 0.14],
    [0.21, 0.14],
    [0.05, 0.38],
  ])
    g.fillRect(W * x, H * y, W * 0.1, H * 0.15);
  g.fillStyle = '#8c9a6a';
  g.fillRect(0, H * 0.64, W, H * 0.1);
  g.fillStyle = '#8a8a88';
  g.fillRect(0, H * 0.72, W, H);
  /* a station wagon under a hill of belongings */
  g.fillStyle = '#7a5a34';
  g.beginPath();
  (g as any).roundRect(W * 0.34, H * 0.52, W * 0.62, H * 0.24, 9);
  g.fill();
  g.fillStyle = '#5a7a68';
  g.fillRect(W * 0.34, H * 0.52, W * 0.62, H * 0.07);
  g.beginPath();
  g.moveTo(W * 0.42, H * 0.52);
  g.lineTo(W * 0.48, H * 0.36);
  g.lineTo(W * 0.92, H * 0.36);
  g.lineTo(W * 0.95, H * 0.52);
  g.fill();
  g.fillStyle = '#2c3a40';
  g.fillRect(W * 0.5, H * 0.39, W * 0.17, H * 0.12);
  g.fillRect(W * 0.7, H * 0.39, W * 0.2, H * 0.12);
  g.fillStyle = '#1c1a18';
  for (const x of [0.46, 0.84]) {
    g.beginPath();
    g.arc(W * x, H * 0.76, H * 0.075, 0, TAU);
    g.fill();
  }
  g.save();
  g.translate(W * 0.7, H * 0.26);
  g.rotate(-0.06);
  g.fillStyle = '#d8d0e0';
  g.fillRect(-W * 0.24, 0, W * 0.5, H * 0.09);
  g.fillStyle = '#c8a070';
  g.fillRect(-W * 0.17, -H * 0.13, W * 0.16, H * 0.13);
  g.fillRect(W * 0.02, -H * 0.1, W * 0.18, H * 0.1);
  g.strokeStyle = '#3a6a4a';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(0, -H * 0.1);
  g.lineTo(-W * 0.015, -H * 0.22);
  g.stroke();
  g.fillStyle = '#4a8a54';
  for (let i = 0; i < 5; i++) {
    g.beginPath();
    g.ellipse(-W * 0.015 + (i - 2) * 8, -H * 0.22 + Math.abs(i - 2) * 6, 11, 5, (i - 2) * 0.5, 0, TAU);
    g.fill();
  }
  g.restore();
  person(g, W, H, { x: 0.17, y: 0.44, s: 0.078, skin: LOR, fem: true, hs: 'scarf', hc: '#d8843a', top: '#3a7a78', neck: 'vee', smile: 0.45 });
  person(g, W, H, { x: 0.31, y: 0.55, s: 0.07, skin: DEZ, hs: 'afro', top: '#c89a3a', neck: 'round', gl: 1.25, smile: 0, w: 1.6 });
  old(g, W, H, 'colour', 86);
};
/** one school photograph a year. The glasses win */
const school =
  (n: number): Painter =>
  (g, W, H) => {
    drape(
      g,
      W,
      H,
      ['#5a8a9a', '#6a9ab0', '#8a7a9a', '#5a7a6a', '#a8845a', '#5a7ab0'][n],
      ['#2f5a6a', '#3a6a84', '#5a4a6a', '#3a5a4a', '#7a5a34', '#3a4a7a'][n],
    );
    person(g, W, H, {
      x: 0.5,
      y: 0.46 - n * 0.008,
      s: 0.185 + n * 0.008,
      skin: DEZ,
      hs: 'afro',
      hair: '#1d1512',
      top: ['#c8502f', '#e8d8a8', '#3a6a5a', '#b8983a', '#5a4a7a', '#3a5a7a'][n],
      neck: n % 2 ? 'collar' : 'round',
      gl: 0.78 + n * 0.14,
      gc: ['#3a5a8a', '#6a3a2a', '#2a2a2a', '#7a4a2a', '#2a2420', '#5a3a24'][n],
      smile: [1, 0.9, 0.2, 0.6, 0, 0.35][n],
      shut: n === 2,
      a: [0, 0.04, -0.06, 0, 0.02, 0][n],
      w: 1.7,
    });
    old(g, W, H, 'school', 80 + n, 0.04);
  };
export const YEARS = [1980, 1981, 1982, 1983, 1984, 1985];
/** "Hastings St., east side, 1958. From memory." One side of one street, drawn on tracing linen with a drafting pen */
const hastings: Painter = (g, W, H) => {
  ground(g, W, H, '#ece2c8', 58, 1);
  const I = '#2f3a4a',
    r = rng(58),
    y0 = H * 0.84,
    B: [string, number, number, string?][] = [
      ['PRENTISS ALTERATIONS', 0.13, 0.56, 'girl'],
      ['BARBER', 0.065, 0.44, 'pole'],
      ['DR. HOLLIS  DENTIST UPSTAIRS', 0.12, 0.62],
      ['SHOES REPAIRED', 0.08, 0.46],
      ['HOTEL', 0.11, 0.72, 'sign'],
      ['MODEL LAUNDRY', 0.1, 0.5],
      ['RADIOS  RECORDS', 0.095, 0.48, 'horn'],
      ['GROCERY', 0.09, 0.44, 'crates'],
      ['DRUGS', 0.09, 0.58],
      ['OPEN LATE', 0.07, 0.42],
    ];
  let x = W * 0.025;
  B.forEach(([t, bw, bh, ex], i) => {
    const w = bw * W,
      h = bh * H,
      top = y0 - h;
    g.fillStyle = ['rgba(176,92,60,.16)', 'rgba(90,120,120,.16)', 'rgba(200,150,80,.18)', 'rgba(120,96,110,.14)'][i % 4];
    g.fillRect(x, top, w, h);
    penBox(g, x, top, w, h, 1.7, I, i);
    pen(
      g,
      [
        [x - 2, top - 5],
        [x + w + 2, top - 5],
      ],
      2.6,
      I,
      i,
    );
    const fl = Math.max(1, Math.round((h - H * 0.24) / (H * 0.15))),
      n = Math.max(2, Math.round(w / 32));
    for (let f = 0; f < fl; f++)
      for (let k = 0; k < n; k++) {
        const a = x + ((k + 0.5) * w) / n - 6,
          c = top + 9 + f * H * 0.15;
        g.fillStyle = r() < 0.3 ? 'rgba(228,170,80,.5)' : 'rgba(255,255,255,.3)';
        g.fillRect(a, c, 12, 19);
        penBox(g, a, c, 12, 19, 1.2, I, k + f);
        pen(
          g,
          [
            [a, c + 9],
            [a + 12, c + 9],
          ],
          1,
          I,
        );
        if (ex === 'girl' && !f && k === 1) {
          g.fillStyle = I;
          g.beginPath();
          g.arc(a + 6, c + 13, 3.2, 0, TAU);
          g.arc(a + 3, c + 10, 1.8, 0, TAU);
          g.arc(a + 9, c + 10, 1.8, 0, TAU);
          g.fill();
        }
      }
    const sy = y0 - H * 0.235;
    g.fillStyle = 'rgba(47,58,74,.12)';
    g.fillRect(x + 3, sy, w - 6, H * 0.065);
    penBox(g, x + 3, sy, w - 6, H * 0.065, 1.2, I, i + 3);
    letters(g, t, x + w / 2, sy + H * 0.05, H * 0.05, { align: 'center', col: I, max: w - 14, wt: 800, seed: i });
    penBox(g, x + 6, y0 - H * 0.15, w * 0.56, H * 0.13, 1.2, I, i + 5);
    penBox(g, x + w * 0.7, y0 - H * 0.155, w * 0.18, H * 0.155, 1.4, I, i + 8);
    if (ex === 'pole')
      for (let k = 0; k < 4; k++) {
        g.fillStyle = k % 2 ? '#b8503a' : '#efe6d4';
        g.fillRect(x + w - 6, y0 - H * 0.16 + k * 7, 5, 7);
      }
    if (ex === 'sign') {
      g.fillStyle = 'rgba(184,80,58,.7)';
      g.fillRect(x + w - 3, top + 14, 13, h * 0.44);
      [...'HOTEL'].forEach((c, k) => letters(g, c, x + w + 3.5, top + 28 + k * (h * 0.085), H * 0.055, { align: 'center', col: '#f4ecd8', wt: 800 }));
    }
    if (ex === 'crates') for (let k = 0; k < 4; k++) penBox(g, x + 8 + k * 14, y0 - 9, 12, 9, 1.1, I, k);
    x += w + W * 0.0045;
  });
  pen(
    g,
    [
      [W * 0.01, y0],
      [W * 0.99, y0],
    ],
    2.4,
    I,
    9,
  );
  pen(
    g,
    [
      [W * 0.01, y0 + 7],
      [W * 0.99, y0 + 6],
    ],
    1.1,
    I,
    10,
  );
  letters(g, 'HASTINGS ST., EAST SIDE, 1958.', W * 0.03, H * 0.955, H * 0.062, { col: I });
  letters(g, 'FROM MEMORY.   L.W.', W * 0.97, H * 0.955, H * 0.062, { col: I, align: 'right' });
  g.fillStyle = 'rgba(255,255,255,0)';
};
/** name, width and height in pixels, painter */
export const PHOTOS: [string, number, number, Painter][] = [
  ['ph 1916', 216, 288, p1916],
  ['ph 1941', 180, 230, p1941],
  ['ph 1948', 330, 246, p1948],
  ['ph baby', 184, 230, pBaby],
  ['ph 1955', 300, 212, p1955],
  ['ph 1964', 210, 270, p1964],
  ['ph navy', 184, 240, pNavy],
  ['ph wed', 224, 288, pWed],
  ['ph dez', 180, 212, pDez1],
  ['ph 1979', 340, 214, p1979],
  ['ph car', 300, 204, pCar],
  ...YEARS.map((y, i): [string, number, number, Painter] => ['ph s' + y, 128, 168, school(i)]),
  ['hastings', 1120, 300, hastings],
];
void clamp;
