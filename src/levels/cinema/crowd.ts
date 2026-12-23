// The house below is full. Thirty-four people sit in it in the order they came, the first year in the front row and the last one at the back, and
// every seat between them is taken: they have put coats and hats on those, for the rest of the town.
//
// All of them are one skinned mesh with one texture, twelve bones each, and their bones are worked out here. That makes a full house one draw call.
import * as THREE from 'three';
import { Builder } from '../../gfx/builder';
import { mat, patch, U } from '../../gfx/materials';
import { canvasTex } from '../../gfx/textures';
import { canvas, clamp, damp, lerp, PI, rng, smooth, TAU, wrapA } from '../../core/util';
import type { World } from '../../core/world';
import { FOG_PARS } from '../../gfx/materials';
import { lean } from './beam';
import { lastOf, type Show } from './film';
import { HALL, LENS, PER_ROW, PICTURE, SEATS, slope, type House } from './plan';
type Hair = 'short' | 'bald' | 'long' | 'bob' | 'bun' | 'curl' | 'afro' | 'wave' | 'slick';
type HatK = '' | 'felt' | 'flat' | 'knit' | 'bill' | 'scarf' | 'flaps' | 'ranger' | 'bucket' | 'hard' | 'side' | 'cap' | 'small';
type Top = 'coat' | 'jacket' | 'dress' | 'parka' | 'vest';
type Cloth = 'wool' | 'plaid' | 'knit' | 'plain' | 'cord' | 'stripe' | 'paint' | 'quilt';
export interface Who {
  y: number;
  f: boolean;
  age: number;
  h: number;
  w: number;
  skin: string;
  hair: Hair;
  hc: string;
  hat: HatK;
  tc: string;
  top: Top;
  c: string;
  cl: Cloth;
  scarf?: string;
  /** a roll neck */
  roll?: string;
  /** `st#...` is only a moustache */
  beard?: string;
  specs?: boolean;
  /** sleeves of another colour: `bare` from the elbow down, `none` all the way up */
  arms?: string;
  apron?: string;
  tie?: string;
  gloves?: string;
  /** round the head, and it stays there */
  band?: string;
  /** a number pinned to the front */
  no?: string;
}
const tone = (c: string, k: number) => {
  const q = new THREE.Color(c);
  q.multiplyScalar(k);
  return '#' + q.getHexString();
};
const W_ = (
  y: number,
  sex: 'm' | 'f',
  age: number,
  h: number,
  w: number,
  skin: string,
  hair: Hair,
  hc: string,
  hat: HatK,
  tc: string,
  top: Top,
  c: string,
  cl: Cloth,
  o: Partial<Who> = {},
): Who => ({ y, f: sex === 'f', age, h, w, skin: tone(skin, 0.86), hair, hc, hat, tc, top, c, cl, ...o });
/** Who came, and what they had on: the same people as in the drowned street (src/levels/oldtown/thirtysix.ts) and in src/play/finds/thirtysix.ts, seen from
 * a little further away. The shoes are in film.ts: they are the same shoes */
export const WHO: Who[] = [
  W_(1951, 'm', 41, 1.82, 1, '#e0b494', 'short', '#3a2a20', '', '', 'vest', '#4a4238', 'wool', { arms: '#d8d2c0', beard: 'st#3a2a20' }),
  W_(1952, 'm', 29, 1.8, 0.95, '#e8b796', 'slick', '#8a5c30', 'felt', '#8a7450', 'jacket', '#8a7446', 'cord'),
  W_(1953, 'm', 66, 1.71, 1.12, '#dcaa8a', 'bald', '#d8d4ca', 'flat', '#5a5040', 'jacket', '#4a5a70', 'plain', { beard: '#d8d4ca' }),
  W_(1954, 'f', 52, 1.6, 1.22, '#e6c2ad', 'bun', '#8a857a', 'scarf', '#c8503a', 'dress', '#7a94a4', 'plain', { arms: 'bare', apron: '#ece6d6' }),
  W_(1955, 'm', 38, 1.86, 1.05, '#dcaa8a', 'short', '#5a3d24', 'hard', '#c8b070', 'jacket', '#5a4a34', 'plain'),
  W_(1956, 'f', 51, 1.63, 0.95, '#e6c2ad', 'bun', '#6a5a4c', 'small', '#3f4450', 'coat', '#4a4a4c', 'wool', { specs: true }),
  W_(1957, 'f', 27, 1.64, 0.9, '#e8b796', 'bun', '#7a3a20', '', '', 'jacket', '#4a7a5a', 'knit', { specs: true }),
  W_(1958, 'm', 54, 1.76, 1.16, '#c98f68', 'long', '#3a2a20', 'flaps', '#7a5a3c', 'jacket', '#a83a2c', 'plaid', { beard: '#4a3628' }),
  W_(1959, 'm', 45, 1.74, 1.08, '#e8b796', 'short', '#5a3d24', 'bill', '#8a7a4c', 'jacket', '#8a7a4c', 'plain', { beard: 'st#5a3d24' }),
  W_(1960, 'f', 31, 1.68, 0.92, '#dcaa8a', 'bob', '#c79f5c', '', '', 'coat', '#b8a47c', 'wool', { scarf: '#a83a3c' }),
  W_(1961, 'm', 58, 1.73, 1.15, '#e6c2ad', 'short', '#d8d4ca', 'flat', '#6a7a84', 'vest', '#b8b4a4', 'plain', {
    arms: 'bare',
    apron: '#a8885a',
    specs: true,
  }),
  W_(1962, 'f', 24, 1.62, 0.9, '#ecbd9c', 'bob', '#a8602c', 'cap', '#f4eee4', 'dress', '#e0a0a4', 'plain', { arms: 'bare', apron: '#f4eee4' }),
  W_(1963, 'f', 20, 1.67, 0.88, '#e8b796', 'long', '#2a1e18', '', '', 'jacket', '#8a6a44', 'plain', { roll: '#c8a03c' }),
  W_(1964, 'm', 33, 1.84, 1, '#c98f68', 'short', '#1d1512', 'ranger', '#8a7a54', 'jacket', '#5a6044', 'plain', { tie: '#3a3a28' }),
  W_(1965, 'f', 44, 1.63, 0.95, '#e6c2ad', 'bob', '#8a5c30', 'bucket', '#c8bc94', 'jacket', '#7a8a5a', 'plain'),
  W_(1966, 'm', 50, 1.68, 1.18, '#d6a07c', 'slick', '#1d1512', 'felt', '#2a2622', 'vest', '#7a2a34', 'plain', {
    arms: '#efe8dc',
    beard: 'st#1d1512',
    tie: '#1c1a18',
  }),
  W_(1967, 'm', 22, 1.82, 0.95, '#7a4a2e', 'short', '#15100e', 'side', '#565c3e', 'jacket', '#565c3e', 'plain'),
  W_(1968, 'f', 63, 1.57, 1.18, '#ecbd9c', 'bun', '#d8d4ca', 'scarf', '#d8b04c', 'coat', '#6a5a7a', 'wool'),
  W_(1969, 'm', 35, 1.75, 1, '#e8b796', 'slick', '#5a3d24', '', '', 'jacket', '#4a6a84', 'plain', { specs: true }),
  W_(1970, 'f', 29, 1.7, 0.92, '#dcaa8a', 'long', '#c79f5c', '', '', 'jacket', '#c8502f', 'stripe', { band: '#3f6a78' }),
  W_(1971, 'f', 44, 1.66, 1, '#e8b796', 'bob', '#6a3a24', 'small', '#c89a3c', 'jacket', '#c89a3c', 'plaid', { gloves: '#efe4d0' }),
  W_(1972, 'm', 57, 1.79, 1.2, '#dcaa8a', 'short', '#8a857a', 'bill', '#e0d6b8', 'jacket', '#a8582c', 'cord'),
  W_(1973, 'f', 26, 1.65, 0.9, '#e8b796', 'wave', '#8a5c30', '', '', 'jacket', '#d8a03c', 'stripe', { roll: '#7a4a2e', specs: true }),
  W_(1974, 'm', 48, 1.77, 1.12, '#c98f68', 'short', '#2a1e18', 'hard', '#e8b83c', 'vest', '#e06a28', 'plain', {
    arms: '#6a7a6a',
    beard: 'st#2a1e18',
  }),
  W_(1975, 'f', 31, 1.6, 0.9, '#e0b48c', 'bob', '#15100e', '', '', 'jacket', '#a89464', 'plain', { scarf: '#c8503a' }),
  W_(1976, 'm', 40, 1.81, 1.05, '#a8704a', 'long', '#15100e', '', '', 'jacket', '#e8e2d2', 'paint', { beard: '#15100e' }),
  W_(1977, 'f', 52, 1.64, 1.12, '#ecbd9c', 'curl', '#c8a460', '', '', 'jacket', '#a83a4c', 'plain', { scarf: '#f4eee4' }),
  W_(1978, 'm', 28, 1.79, 0.86, '#dcaa8a', 'long', '#8a5c30', '', '', 'vest', '#e8c040', 'plain', {
    arms: 'none',
    beard: 'st#8a5c30',
    band: '#e8c040',
    no: '214',
  }),
  W_(1979, 'f', 66, 1.55, 1, '#e6c2ad', 'bun', '#e0dcd2', '', '', 'coat', '#8a94a8', 'wool', { specs: true }),
  W_(1980, 'f', 37, 1.67, 0.95, '#e8b796', 'bob', '#5a3d24', '', '', 'jacket', '#34506e', 'wool', { specs: true }),
  W_(1981, 'm', 43, 1.83, 1.2, '#dcaa8a', 'long', '#a8602c', 'bill', '#a83a2c', 'jacket', '#4a6488', 'plain', { beard: '#a8602c' }),
  W_(1982, 'm', 55, 1.72, 1.05, '#e6c2ad', 'short', '#b8b4aa', 'knit', '#3a4458', 'parka', '#6a7450', 'plain', { beard: '#b8b4aa', specs: true }),
  W_(1983, 'f', 30, 1.72, 0.9, '#7a4a2e', 'afro', '#15100e', '', '', 'dress', '#c4ccd4', 'plain', { arms: 'none', scarf: '#5a3a5a' }),
  W_(1984, 'f', 34, 1.7, 0.95, '#e2b496', 'wave', '#7a4a28', '', '', 'coat', '#7a3f4c', 'wool', { scarf: '#d9a032' }),
  W_(1985, 'm', 26, 1.78, 0.95, '#e8b796', 'wave', '#c79f5c', '', '', 'parka', '#c8382c', 'quilt'),
];
/** seats 14 and 15, counted from the left of the front row: the second and third in row B */
export const TWO = [13, 14];
/** which row each year sits in: 1951 in front, 1985 at the back, and where in the row. Seats in between are kept */
const PLACE: number[] = (() => {
  const per = [5, 4, 5, 4, 5, 4, 4, 4],
    at = [
      [1, 4, 6, 8, 10],
      [2, 5, 7, 11],
      [0, 3, 5, 8, 10],
      [1, 4, 7, 9],
      [2, 3, 6, 8, 11],
      [0, 4, 6, 10],
      [2, 5, 7, 9],
      [1, 3, 8, 11],
    ],
    o: number[] = [];
  per.forEach((n, r) => {
    for (let i = 0; i < n; i++) o.push(r * PER_ROW + at[r][i]);
  });
  /* Ruth Ann Pell (1962) and Francis Deschenes (1964) sit together, on 14 and 15: one pie, two forks. Up there he only ever brought her one carnation, on
     Fridays. Miss Aalto let them have her seat and took one further back, where she can see who is talking */
  o[5] = o[11];
  o[11] = TWO[0];
  o[13] = TWO[1];
  return o;
})();
/** nobody has put a coat on these: the small place in the middle of row E, two by the aisle that have a rope, one in the front row, and three that just stayed empty */
export const FREE = {
  yours: 4 * PER_ROW + 5,
  loon: 2 * PER_ROW + 11,
  kept: [6 * PER_ROW + 2 - 2, 6 * PER_ROW + 1],
  none: [0, 7 * PER_ROW + 6, 5 * PER_ROW + 7, 3 * PER_ROW + 11],
};
// ---------------------------------------------------------------- the texture: thirty-five faces and eight cloths
const CELL = 128,
  COLS = 8,
  AW = CELL * COLS,
  AH = CELL * 8;
function face(g: CanvasRenderingContext2D, p: Who, S: number) {
  const r = rng(p.y),
    k = p.age;
  g.fillStyle = p.skin;
  g.fillRect(0, 0, S, S);
  const X = (u: number) => u * S,
    Y = (v: number) => (1 - v) * S;
  const e = (x: number, y: number, a: number, b: number, c: string, rot = 0) => {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(X(x), Y(y), X(a), X(b), rot, 0, TAU);
    g.fill();
  };
  /* cheeks, sockets, under the nose, under the chin */
  g.globalAlpha = 0.16;
  for (const s of [1, -1]) {
    e(0.5 + s * 0.2, 0.36, 0.1, 0.07, '#b4513c');
    e(0.5 + s * 0.155, 0.53, 0.1, 0.065, tone(p.skin, 0.5));
  }
  e(0.5, 0.345, 0.07, 0.03, tone(p.skin, 0.4));
  g.globalAlpha = 0.5;
  e(0.5, 0.05, 0.4, 0.1, tone(p.skin, 0.5));
  g.globalAlpha = 1;
  /* a nose is a shadow on one side */
  g.fillStyle = tone(p.skin, 0.78);
  g.beginPath();
  g.moveTo(X(0.52), Y(0.54));
  g.lineTo(X(0.56), Y(0.38));
  g.lineTo(X(0.5), Y(0.37));
  g.fill();
  /* eyes: wide open. They have been watching for a long time */
  for (const s of [1, -1]) {
    const x = 0.5 + s * 0.15,
      y = 0.52;
    e(x, y, 0.062, 0.034, '#e4e0d2');
    e(x, y, 0.028, 0.03, r.pick(['#3a4a50', '#3c2c1c', '#4a5a3c']));
    e(x, y, 0.014, 0.015, '#0c0a08');
    g.strokeStyle = tone(p.skin, 0.36);
    g.lineWidth = p.f ? 3.4 : 2.4;
    g.beginPath();
    g.ellipse(X(x), Y(y), X(0.066), X(0.04), 0, PI * 1.08, PI * 1.92);
    g.stroke();
    g.strokeStyle = tone(p.hc, p.age > 55 ? 0.8 : 0.7);
    g.lineWidth = p.f ? 3 : 5;
    g.beginPath();
    g.moveTo(X(x - s * 0.07), Y(y + 0.075));
    g.quadraticCurveTo(X(x), Y(y + 0.115), X(x + s * 0.075), Y(y + 0.07));
    g.stroke();
    if (k > 45) {
      g.strokeStyle = tone(p.skin, 0.7);
      g.lineWidth = 1.6;
      g.beginPath();
      g.arc(X(x), Y(y - 0.03), X(0.06), 0.3, PI - 0.3);
      g.moveTo(X(x + s * 0.09), Y(y + 0.01));
      g.lineTo(X(x + s * 0.135), Y(y + 0.035));
      g.moveTo(X(x + s * 0.09), Y(y - 0.01));
      g.lineTo(X(x + s * 0.135), Y(y - 0.025));
      g.stroke();
    }
  }
  if (k > 45) {
    g.strokeStyle = tone(p.skin, 0.72);
    g.lineWidth = 1.6;
    for (const s of [1, -1]) {
      g.beginPath();
      g.moveTo(X(0.5 + s * 0.06), Y(0.36));
      g.quadraticCurveTo(X(0.5 + s * 0.13), Y(0.31), X(0.5 + s * 0.12), Y(0.22));
      g.stroke();
    }
    g.beginPath();
    for (const y of [0.7, 0.75]) {
      g.moveTo(X(0.36), Y(y));
      g.quadraticCurveTo(X(0.5), Y(y + 0.02), X(0.64), Y(y));
    }
    g.stroke();
  }
  /* mouths a little open, like anybody's at the pictures */
  e(0.5, 0.235, 0.062, 0.022, p.f ? '#9a3a34' : tone(p.skin, 0.62));
  e(0.5, 0.232, 0.04, 0.009, '#2a1210');
  if (p.beard) {
    const st = p.beard.startsWith('st'),
      c = p.beard.replace('st', '');
    const h = (n: number, f: () => [number, number]) => {
      for (let i = 0; i < n; i++) {
        const [x, y] = f();
        g.strokeStyle = tone(c, r.r(0.7, 1.15));
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(X(x), Y(y));
        g.lineTo(X(x + r.r(-0.012, 0.012)), Y(y - r.r(0.02, 0.05)));
        g.stroke();
      }
    };
    h(120, () => [0.5 + r.r(-0.11, 0.11), 0.305 - Math.abs(r.r(-0.02, 0.02))]);
    if (!st)
      h(620, () => {
        const a = r.r(-1, 1);
        return [0.5 + a * 0.36, 0.24 - (1 - a * a) * r.r(0.02, 0.2) + Math.abs(a) * 0.16 - (Math.abs(a) < 0.18 ? 0.03 : 0)];
      });
  }
  if (p.f && k < 60) {
    g.globalAlpha = 0.14;
    for (const s of [1, -1]) e(0.5 + s * 0.2, 0.37, 0.07, 0.045, '#c8503c');
    g.globalAlpha = 1;
  }
}
/** the first free cell after the faces */
const NO = 3;
const CLOTH: Cloth[] = ['wool', 'plaid', 'knit', 'plain', 'cord', 'stripe', 'paint', 'quilt'];
function atlas() {
  const [c, g] = canvas(AW, AH);
  WHO.forEach((p, i) => {
    g.save();
    g.beginPath();
    g.rect((i % COLS) * CELL, Math.floor(i / COLS) * CELL, CELL, CELL);
    g.clip();
    g.translate((i % COLS) * CELL, Math.floor(i / COLS) * CELL);
    face(g, p, CELL);
    g.restore();
  });
  /* cloth: light grey, the vertices bring the colour. Two cells high would be nicer; nobody down there has complained */
  const r = rng(6);
  CLOTH.forEach((k, i) => {
    g.save();
    g.beginPath();
    g.rect(i * CELL, 5 * CELL, CELL, CELL * 2);
    g.clip();
    g.translate(i * CELL, 5 * CELL);
    const W = CELL,
      H = CELL * 2;
    g.fillStyle = '#d4d4d4';
    g.fillRect(0, 0, W, H);
    if (k === 'plaid') {
      for (let q = 0; q < 8; q++) {
        g.fillStyle = 'rgba(0,0,0,.42)';
        g.fillRect(q * 32, 0, 15, H);
        g.fillRect(0, q * 32, W, 15);
        g.fillStyle = 'rgba(255,255,255,.5)';
        g.fillRect(q * 32 + 22, 0, 3, H);
        g.fillRect(0, q * 32 + 22, W, 3);
      }
    } else if (k === 'knit') {
      for (let y = 0; y < H; y += 8)
        for (let x = 0; x < W; x += 8) {
          g.strokeStyle = 'rgba(0,0,0,.30)';
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + 4, y + 6);
          g.lineTo(x + 8, y);
          g.stroke();
        }
    } else if (k === 'cord') {
      for (let x = 0; x < W; x += 6) {
        g.fillStyle = 'rgba(0,0,0,.28)';
        g.fillRect(x, 0, 2, H);
      }
    } else if (k === 'stripe') {
      for (let y = 0; y < H; y += 32) {
        g.fillStyle = 'rgba(0,0,0,.45)';
        g.fillRect(0, y, W, 9);
        g.fillStyle = 'rgba(255,255,255,.7)';
        g.fillRect(0, y + 14, W, 6);
      }
    } else if (k === 'quilt') {
      for (let y = 0; y < H; y += 32) {
        const q = g.createLinearGradient(0, y, 0, y + 32);
        q.addColorStop(0, 'rgba(0,0,0,.5)');
        q.addColorStop(0.35, 'rgba(255,255,255,.35)');
        q.addColorStop(1, 'rgba(0,0,0,.3)');
        g.fillStyle = q;
        g.fillRect(0, y, W, 32);
      }
    } else if (k === 'paint') {
      /* nine years of other people's signs */
      for (let q = 0; q < 70; q++) {
        g.fillStyle = r.pick(['#c8503a', '#3f6a78', '#d8a03c', '#2a2622', '#5a8a5a']);
        g.beginPath();
        g.ellipse(r() * W, r() * H, r.r(1.5, 7), r.r(1.5, 5), r() * 3, 0, TAU);
        g.fill();
      }
    }
    for (let q = 0; q < 1500; q++) {
      g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.10)' : 'rgba(255,255,255,.12)';
      g.fillRect(r() * W, r() * H, k === 'wool' ? 3 : 1.6, 1.6);
    }
    g.restore();
  });
  /* numbers that are pinned to somebody, in the cells that are left */
  WHO.filter((p) => p.no).forEach((p, i) => {
    g.fillStyle = '#efeade';
    g.fillRect((NO + i) * CELL, 4 * CELL, CELL, CELL);
    g.fillStyle = '#1c1a18';
    g.font = '800 58px Overpass';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(p.no!, (NO + i + 0.5) * CELL, 4.53 * CELL);
    for (const [x, y] of [
      [0.07, 0.1],
      [0.93, 0.1],
      [0.07, 0.9],
      [0.93, 0.9],
    ]) {
      g.beginPath();
      g.arc((NO + i + x) * CELL, (4 + y) * CELL, 3, 0, TAU);
      g.fill();
    }
  });
  /* the last row: plain white, for whatever is only a colour */
  g.fillStyle = '#ffffff';
  g.fillRect(0, 7 * CELL, AW, CELL);
  return canvasTex(c);
}
// ---------------------------------------------------------------- the bodies
const HIP = 0,
  CHEST = 1,
  HEAD = 2,
  HAT = 3,
  ARM = 4, // upper left, lower left, upper right, lower right
  LEG = 8; // the same
export const BONES = 12;
/** where the joints are on somebody 1.72 m tall who stands with their arms down */
const J: number[][] = [
  [0, 0.92, 0],
  [0, 1.12, -0.005],
  [0, 1.475, 0.005],
  [0, 1.655, 0.0],
  [0.185, 1.395, -0.01],
  [0.215, 1.115, -0.01],
  [-0.185, 1.395, -0.01],
  [-0.215, 1.115, -0.01],
  [0.092, 0.9, 0],
  [0.1, 0.485, 0.005],
  [-0.092, 0.9, 0],
  [-0.1, 0.485, 0.005],
];
const L_ARM = 0.28,
  L_FORE = 0.265,
  L_THIGH = 0.415,
  L_SHIN = 0.4;
type Wt = [bone: number, weight: number][];
interface Ring {
  c: number[];
  rx: number;
  rz: number;
  w: Wt | ((a: number) => Wt);
  col?: THREE.Color | ((a: number) => THREE.Color);
  /** 2 is round, more is square */
  n?: number;
}
class Mesher {
  p: number[] = [];
  nr: number[] = [];
  uv: number[] = [];
  col: number[] = [];
  si: number[] = [];
  sw: number[] = [];
  ix: number[] = [];
  base = 0;
  c = new THREE.Color(1, 1, 1);
  /** cell of the atlas: x, y, w, h in 0..1 */
  cell = [0, 0, 1, 1];
  /** fewer corners */
  lean = lean();
  v(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number, w: Wt, c = this.c) {
    const l = Math.hypot(nx, ny, nz) || 1,
      q = this.cell;
    this.p.push(x, y, z);
    this.nr.push(nx / l, ny / l, nz / l);
    this.uv.push(q[0] + clamp(u) * q[2], 1 - (q[1] + (1 - clamp(v)) * q[3]));
    this.col.push(c.r, c.g, c.b);
    let s = 0;
    for (const e of w) s += e[1];
    for (let i = 0; i < 4; i++) {
      this.si.push(this.base + (w[i]?.[0] ?? 0));
      this.sw.push((w[i]?.[1] ?? 0) / (s || 1));
    }
    return this.p.length / 3 - 1;
  }
  plain(c: any) {
    this.c.set(c);
    this.cell = [0.02, 7.2 / 8, 0.9, 0.6 / 8];
  }
  cloth(k: Cloth, c: any) {
    this.c.set(c);
    this.cell = [(CLOTH.indexOf(k) + 0.03) / COLS, 5.05 / 8, 0.94 / COLS, 1.9 / 8];
  }
  /** normals from the faces, for everything since vertex v0 and index i0. `wrap`: rings that close after so many steps */
  smooth(v0: number, i0: number, wrap = 0) {
    const P = this.p,
      N = this.nr,
      n = this.p.length / 3;
    for (let i = v0 * 3; i < n * 3; i++) N[i] = 0;
    for (let i = i0; i < this.ix.length; i += 3) {
      const [a, b, c] = [this.ix[i] * 3, this.ix[i + 1] * 3, this.ix[i + 2] * 3],
        x1 = P[b] - P[a],
        y1 = P[b + 1] - P[a + 1],
        z1 = P[b + 2] - P[a + 2],
        x2 = P[c] - P[a],
        y2 = P[c + 1] - P[a + 1],
        z2 = P[c + 2] - P[a + 2],
        x = y1 * z2 - z1 * y2,
        y = z1 * x2 - x1 * z2,
        z = x1 * y2 - y1 * x2;
      for (const q of [a, b, c]) {
        N[q] += x;
        N[q + 1] += y;
        N[q + 2] += z;
      }
    }
    if (wrap)
      for (let j = v0; j + wrap < n; j += wrap + 1)
        for (let k = 0; k < 3; k++) N[j * 3 + k] = N[(j + wrap) * 3 + k] = N[j * 3 + k] + N[(j + wrap) * 3 + k];
    for (let i = v0; i < n; i++) {
      const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1;
      for (let k = 0; k < 3; k++) N[i * 3 + k] /= l;
    }
  }
  /** a flat piece, front towards you, counter-clockwise */
  flat(pts: number[][], w: Wt) {
    const st = this.p.length / 3;
    for (const [x, y, z] of pts) this.v(x, y, z, 0, 0.15, 1, 0.5 + x * 2, 0.5, w);
    for (let i = 1; i < pts.length - 1; i++) this.ix.push(st, st + i, st + i + 1);
  }
  /** a tube through rings, open at both ends unless told otherwise */
  loft(rings: Ring[], seg: number, o: { cap0?: boolean; cap1?: boolean; us?: number; v0?: number; v1?: number; a0?: number; arc?: number } = {}) {
    if (this.lean) seg = Math.max(5, Math.round(seg * 0.68));
    const st: number[] = [],
      arc = o.arc ?? TAU,
      a0 = o.a0 ?? 0,
      n = rings.length;
    rings.forEach((R, j) => {
      const P = rings[Math.max(0, j - 1)],
        N = rings[Math.min(n - 1, j + 1)],
        dy = P.c[1] - N.c[1] || 1e-3,
        dr = (N.rx + N.rz - P.rx - P.rz) / 2;
      st.push(this.p.length / 3);
      for (let i = 0; i <= seg; i++) {
        const a = a0 + (i / seg) * arc,
          s = Math.sin(a),
          c = Math.cos(a),
          e = R.n ? 2 / R.n : 1,
          sx = Math.sign(s) * Math.pow(Math.abs(s), e),
          sz = Math.sign(c) * Math.pow(Math.abs(c), e);
        this.v(
          R.c[0] + sx * R.rx,
          R.c[1],
          R.c[2] + sz * R.rz,
          s / R.rx,
          (dr / Math.abs(dy) / ((R.rx + R.rz) / 2)) * (dy > 0 ? 1 : -1) * 1,
          c / R.rz,
          ((i / seg) * (o.us ?? 1)) % 1.0001,
          lerp(o.v1 ?? 1, o.v0 ?? 0, j / (n - 1)),
          typeof R.w === 'function' ? R.w(a) : R.w,
          typeof R.col === 'function' ? R.col(a > PI ? a - TAU : a) : R.col,
        );
      }
    });
    const down = rings[0].c[1] > rings[n - 1].c[1],
      i0 = this.ix.length;
    for (let j = 0; j < n - 1; j++)
      for (let i = 0; i < seg; i++) {
        const a = st[j] + i,
          b = a + 1,
          c = st[j + 1] + i,
          d = c + 1;
        if (down) this.ix.push(a, c, b, b, c, d);
        else this.ix.push(a, b, c, b, d, c);
      }
    this.smooth(st[0], i0, arc > TAU - 0.01 ? seg : 0);
    for (const [on, j, up] of [
      [o.cap0, 0, down],
      [o.cap1, n - 1, !down],
    ] as const) {
      if (!on) continue;
      const R = rings[j],
        w = typeof R.w === 'function' ? R.w(0) : R.w,
        cc = typeof R.col === 'function' ? R.col(PI) : R.col,
        m = this.v(R.c[0], R.c[1], R.c[2], 0, up ? 1 : -1, 0, 0.5, 0.5, w, cc),
        f = this.p.length / 3;
      for (let i = 0; i <= seg; i++) {
        const q = st[j] + i;
        this.v(this.p[q * 3], this.p[q * 3 + 1], this.p[q * 3 + 2], 0, up ? 1 : -1, 0, 0.5, 0.5, w, cc);
      }
      for (let i = 0; i < seg; i++) up ? this.ix.push(m, f + i, f + i + 1) : this.ix.push(m, f + i + 1, f + i);
    }
  }
}
const LAMB = (c: string, k: number) => new THREE.Color(c).multiplyScalar(k);
function body(m: Mesher, p: Who, i: number) {
  const last = lastOf(p.y),
    f = p.f,
    W = p.w,
    long = p.top === 'coat' || p.top === 'dress',
    light = p.top === 'vest' || p.top === 'dress',
    puff = p.top === 'parka' ? 1.13 : 1,
    legc = last.leg,
    thin = !!last.hem || last.s === 'heel' || last.s === 'slipper' ? f : false;
  /* ---- legs and shoes */
  for (const s of [0, 1]) {
    const sx = s ? -1 : 1,
      U_ = LEG + s * 2,
      Lw = U_ + 1,
      r0 = (thin ? 0.068 : 0.088) * (0.5 + 0.5 * W),
      r1 = thin ? 0.05 : 0.066,
      r2 = thin ? 0.032 : 0.058;
    thin ? m.plain(legc) : m.cloth('plain', legc);
    const X = (k: number) => sx * lerp(0.092, 0.1, k);
    m.loft(
      [
        {
          c: [X(0), 0.9, 0],
          rx: r0,
          rz: r0 * 1.12,
          w: [
            [HIP, 1],
            [U_, 1],
          ],
        },
        { c: [X(0.4), 0.72, 0.005], rx: r0 * 0.94, rz: r0 * 1.02, w: [[U_, 1]] },
        {
          c: [X(0.9), 0.54, 0.008],
          rx: r1 * 1.08,
          rz: r1 * 1.12,
          w: [
            [U_, 1],
            [Lw, 0.12],
          ],
        },
        {
          c: [X(1), 0.485, 0.012],
          rx: r1 * 1.02,
          rz: r1 * 1.1,
          w: [
            [U_, 1],
            [Lw, 1],
          ],
        },
        {
          c: [X(1), 0.43, 0.004],
          rx: r1,
          rz: r1 * 1.04,
          w: [
            [U_, 0.12],
            [Lw, 1],
          ],
        },
        { c: [X(1), 0.26, -0.008], rx: lerp(r1, r2, 0.4) * (thin ? 1.08 : 1), rz: lerp(r1, r2, 0.4) * 1.05, w: [[Lw, 1]] },
        { c: [X(1), 0.1, 0], rx: r2, rz: r2 * 1.12, w: [[Lw, 1]] },
      ],
      7,
    );
    /* shoes: the ones in the film */
    const tall = last.s === 'rubber' ? 0.34 : last.s === 'western' ? 0.28 : last.s === 'boot' ? 0.19 : 0.095,
      heel = last.s === 'heel' ? 0.035 : 0;
    m.plain(last.c);
    m.loft(
      [
        { c: [sx * 0.1, tall, 0.0], rx: tall > 0.12 ? r2 * 1.12 : 0.038, rz: tall > 0.12 ? r2 * 1.2 : 0.05, w: [[Lw, 1]] },
        { c: [sx * 0.1, 0.085, 0.008], rx: 0.042, rz: 0.062, w: [[Lw, 1]] },
        { c: [sx * 0.103, 0.05 + heel * 0.3, 0.05], rx: 0.046, rz: 0.115, w: [[Lw, 1]], n: 2.6 },
        { c: [sx * 0.103, 0, 0.055], rx: 0.048, rz: 0.128, w: [[Lw, 1]], n: 2.8, col: LAMB(last.c, 0.45) },
      ],
      8,
      { cap1: true },
    );
  }
  /* ---- the coat. Its skirt goes with the legs, so that somebody who sits has a lap */
  m.cloth(p.cl, p.c);
  const lap =
    (t: number) =>
    (a: number): Wt => {
      const q = smooth(-0.6, 0.6, Math.sin(a));
      return [
        [HIP, 1 - t],
        [LEG, t * q],
        [LEG + 2, t * (1 - q)],
      ];
    };
  const hipR = (f ? 0.17 : 0.158) * W * puff,
    waR = (f ? 0.135 : 0.152) * W * puff,
    chR = (f ? 0.158 : 0.18) * lerp(1, W, 0.7) * puff,
    D = (f ? 0.118 : 0.122) * lerp(1, W, 0.8) * puff,
    belly = Math.max(0, W - 1) * 0.12;
  /* an apron is a coat with a white front */
  const front = (w: number, k = 1) => {
      if (!p.apron) return k === 1 ? undefined : LAMB(p.c, k);
      const A = LAMB(p.apron, k),
        B = LAMB(p.c, k);
      return (a: number) => (Math.abs(a) < w ? A : B);
    },
    low = front(1.3);
  const skirt: Ring[] = long
    ? [
        { c: [0, 0.8, 0.005], rx: hipR * 1.04, rz: D * 1.24, w: lap(0.55), n: 2.3, col: low },
        { c: [0, 0.66, 0.01], rx: hipR * 1.08, rz: D * 1.32, w: lap(0.92), n: 2.3, col: low },
        { c: [0, 0.5, 0.012], rx: hipR * 1.12, rz: D * 1.4, w: lap(1), n: 2.3, col: front(1.3, 0.8) },
      ]
    : [{ c: [0, 0.82, 0.004], rx: hipR * 1.03, rz: D * 1.18, w: lap(0.3), n: 2.4, col: front(1.3, 0.8) }];
  m.loft(
    [
      {
        c: [0, 1.475, -0.012],
        rx: 0.062,
        rz: 0.062,
        w: [
          [CHEST, 1],
          [HEAD, 0.35],
        ],
        col: LAMB(p.c, 0.72),
      },
      { c: [0, 1.452, -0.012], rx: 0.105, rz: 0.075, w: [[CHEST, 1]] },
      { c: [0, 1.415, -0.012], rx: chR * 1.03, rz: D * 0.78, w: [[CHEST, 1]], n: 2.2 },
      { c: [0, 1.33, -0.005], rx: chR * 1.06, rz: D * 0.98, w: [[CHEST, 1]], n: 2.4 },
      { c: [0, 1.22, f ? 0.012 : 0.002], rx: chR * 0.98, rz: D * (f ? 1.14 : 1.05), w: [[CHEST, 1]], n: 2.4, col: front(0.62) },
      {
        c: [0, 1.06, 0.004 + belly * 0.5],
        rx: waR,
        rz: D * (1 + belly * 2),
        w: [
          [CHEST, 0.6],
          [HIP, 0.4],
        ],
        n: 2.3,
        col: front(0.9),
      },
      { c: [0, 0.92, 0.004 + belly * 0.3], rx: hipR, rz: D * 1.12, w: [[HIP, 1]], n: 2.3, col: low },
      ...skirt,
    ],
    12,
    { us: 1, cap1: !long },
  );
  /* a skirt under a jacket, or the edge of one under a coat. The film shows it too: you look down on it */
  if (f && last.hem && !(long && last.hem === p.c) && p.top !== 'dress') {
    const h = last.hem,
      wide = p.y === 1977 ? 1.35 : 1.06;
    m.cloth('plain', h);
    m.loft(
      long
        ? [
            { c: [0, 0.54, 0.012], rx: hipR * 1.06, rz: D * 1.3, w: lap(1), n: 2.3 },
            { c: [0, 0.4, 0.014], rx: hipR * 1.1, rz: D * 1.34, w: lap(1), n: 2.3, col: LAMB(h, 0.8) },
          ]
        : [
            { c: [0, 0.94, 0.004], rx: hipR * 0.97, rz: D * 1.08, w: [[HIP, 1]], n: 2.3 },
            { c: [0, 0.8, 0.005], rx: hipR * 1.0 * wide, rz: D * 1.16 * wide, w: lap(0.55), n: 2.3 },
            { c: [0, 0.66, 0.01], rx: hipR * 1.02 * wide, rz: D * 1.24 * wide, w: lap(0.92), n: 2.3 },
            { c: [0, 0.46, 0.012], rx: hipR * 1.06 * wide, rz: D * 1.3 * wide, w: lap(1), n: 2.3, col: LAMB(h, 0.8) },
          ],
      12,
    );
  }
  /* scarf or fur go right round; everybody else has a shirt, lapels and buttons */
  const zf = (y: number) => {
    const R = [
      [1.475, 0.05],
      [1.452, 0.063],
      [1.415, D * 0.78 - 0.012],
      [1.33, D * 0.98 - 0.005],
      [1.22, D * (f ? 1.14 : 1.05) + (f ? 0.012 : 0.002)],
      [1.06, D * (1 + belly * 2) + 0.004 + belly * 0.5],
      [0.92, D * 1.12 + 0.004],
    ];
    for (let q = 0; q < R.length - 1; q++)
      if (y <= R[q][0] && y >= R[q + 1][0]) return lerp(R[q][1], R[q + 1][1], (R[q][0] - y) / (R[q][0] - R[q + 1][0]));
    return R[R.length - 1][1];
  };
  const Cw: Wt = [[CHEST, 1]],
    neck = p.scarf || p.roll || p.top === 'parka';
  if (!neck) {
    const sh =
        p.arms && p.arms[0] === '#'
          ? p.arms
          : p.arms === 'none'
            ? p.skin
            : p.top === 'dress'
              ? '#efe9da'
              : p.f
                ? tone(p.c, 1.7)
                : p.y < 1968 || p.age > 50
                  ? '#d8d0bc'
                  : tone(p.hc, 1.9),
      vy = p.top === 'dress' ? 1.4 : p.f ? 1.36 : light ? 1.24 : 1.27;
    m.plain(sh);
    m.flat(
      [
        [0, vy, zf(vy) + 0.004],
        [0.05, 1.45, zf(1.45) + 0.012],
        [0.03, 1.49, 0.056],
        [-0.03, 1.49, 0.056],
        [-0.05, 1.45, zf(1.45) + 0.012],
      ],
      Cw,
    );
    if (p.tie) {
      m.plain(p.tie);
      m.flat(
        [
          [0, vy, zf(vy) + 0.008],
          [0.013, vy + 0.04, zf(vy + 0.04) + 0.01],
          [0.009, 1.462, 0.07],
          [-0.009, 1.462, 0.07],
          [-0.013, vy + 0.04, zf(vy + 0.04) + 0.01],
        ],
        Cw,
      );
    }
    if (light) {
      /* two small flaps of a shirt */
      m.plain(tone(sh, 0.92));
      if (p.arms !== 'none')
        for (const s of [1, -1]) {
          const L = [
            [s * 0.006, 1.432, zf(1.432) + 0.016],
            [s * 0.052, 1.43, zf(1.43) + 0.012],
            [s * 0.06, 1.482, 0.034],
            [s * 0.03, 1.488, 0.064],
          ];
          m.flat(s > 0 ? L : L.reverse(), Cw);
        }
    } else {
      m.cloth(p.cl, tone(p.c, 0.78));
      for (const s of [1, -1]) {
        const L = [
          [s * 0.004, vy - 0.02, zf(vy - 0.02) + 0.007],
          [s * 0.088, vy + 0.085, zf(vy + 0.085) + 0.004],
          [s * 0.075, 1.425, zf(1.425) + 0.014],
          [s * 0.062, 1.488, 0.03],
          [s * 0.042, 1.485, 0.062],
          [s * 0.05, 1.45, zf(1.45) + 0.016],
        ];
        m.flat(s > 0 ? L : L.reverse(), Cw);
      }
    }
    /* round the back of the neck */
    m.loft(
      [
        {
          c: [0, 1.505, -0.006],
          rx: 0.064,
          rz: 0.066,
          w: [
            [CHEST, 1],
            [HEAD, 0.3],
          ],
        },
        { c: [0, 1.45, -0.012], rx: 0.084, rz: 0.078, w: [[CHEST, 1]] },
      ],
      8,
      { a0: PI * 0.42, arc: PI * 1.16 },
    );
  } else {
    if (p.scarf || p.roll) m.cloth('knit', (p.scarf || p.roll)!);
    else m.cloth('wool', '#a08c68');
    m.loft(
      [
        {
          c: [0, 1.522, 0.002],
          rx: 0.066,
          rz: 0.07,
          w: [
            [CHEST, 1],
            [HEAD, 0.5],
          ],
        },
        {
          c: [0, 1.5, 0.002],
          rx: 0.08,
          rz: 0.086,
          w: [
            [CHEST, 1],
            [HEAD, 0.25],
          ],
        },
        { c: [0, 1.452, 0.002], rx: 0.092, rz: 0.092, w: [[CHEST, 1]] },
        { c: [0, 1.428, 0.0], rx: 0.07, rz: 0.076, w: [[CHEST, 1]] },
      ],
      9,
    );
    if (p.scarf)
      m.flat(
        [
          [0.0, 1.2, zf(1.2) + 0.008],
          [0.05, 1.2, zf(1.2) + 0.006],
          [0.055, 1.46, 0.088],
          [0.01, 1.46, 0.094],
        ],
        Cw,
      );
  }
  if (p.no) {
    /* the race he was in */
    const v0 = m.p.length / 3,
      z = zf(1.2) + 0.008;
    m.c.set('#ffffff');
    m.cell = [NO / COLS, 4 / 8, 1 / COLS, 1 / 8];
    for (const [x, y, u, v] of [
      [-0.085, 1.12, 0, 0],
      [0.085, 1.12, 1, 0],
      [0.085, 1.27, 1, 1],
      [-0.085, 1.27, 0, 1],
    ])
      m.v(x, y, z, 0, 0, 1, 0.02 + u * 0.96, 0.02 + v * 0.96, Cw);
    m.ix.push(v0, v0 + 1, v0 + 2, v0, v0 + 2, v0 + 3);
  }
  if (p.cl !== 'knit' && p.cl !== 'stripe' && !p.apron && p.arms !== 'none') {
    m.plain(tone(p.c, 0.3));
    for (const y of [1.21, 1.11, 1.01]) {
      const z = zf(y) + 0.006,
        w: Wt =
          y > 1.1
            ? Cw
            : [
                [CHEST, 0.5],
                [HIP, 0.5],
              ];
      m.flat(
        [
          [-0.006, y - 0.007, z],
          [0.007, y - 0.007, z],
          [0.007, y + 0.007, z],
          [-0.006, y + 0.007, z],
        ],
        w,
      );
      m.flat(
        [
          [0.0135, y - 0.05, z - 0.003],
          [0.0165, y - 0.05, z - 0.003],
          [0.0165, y + 0.05, z - 0.003],
          [0.0135, y + 0.05, z - 0.003],
        ],
        w,
      );
    }
  }
  /* ---- arms */
  for (const s of [0, 1]) {
    const sx = s ? -1 : 1,
      A = ARM + s * 2,
      B = A + 1,
      R = (f ? 0.047 : 0.055) * lerp(1, W, 0.5) * puff,
      /* sleeves: all the way, to the elbow, or none */
      bare = p.arms === 'bare',
      none = p.arms === 'none',
      own = p.arms && p.arms[0] === '#' ? p.arms : null,
      sc = none ? p.skin : own || (p.top === 'vest' ? '#d8d2c0' : p.c),
      S1 = [[A, 1]] as Wt;
    none ? m.plain(p.skin) : own || p.top === 'vest' ? m.cloth('plain', sc) : m.cloth(p.cl, sc);
    const top: Ring[] = [
        {
          c: [sx * 0.12, 1.428, -0.012],
          rx: R * 0.7,
          rz: R * 0.9,
          w: [
            [CHEST, 1],
            [A, 0.4],
          ],
          col: none ? new THREE.Color(p.c) : undefined,
        },
        {
          c: [sx * 0.182, 1.405, -0.012],
          rx: R * 1.04,
          rz: R * 1.1,
          w: [
            [A, 1],
            [CHEST, 0.8],
          ],
        },
        { c: [sx * 0.198, 1.31, -0.012], rx: R, rz: R * 1.1, w: S1 },
      ],
      rest = (k: number): Ring[] => [
        {
          c: [sx * 0.21, 1.17, -0.012],
          rx: R * 0.92 * k,
          rz: R * k,
          w: [
            [A, 1],
            [B, 0.1],
          ],
        },
        {
          c: [sx * 0.215, 1.115, -0.014],
          rx: R * 0.92 * k,
          rz: R * k,
          w: [
            [A, 1],
            [B, 1],
          ],
        },
        {
          c: [sx * 0.217, 1.06, -0.012],
          rx: R * 0.9 * k,
          rz: R * 0.95 * k,
          w: [
            [A, 0.1],
            [B, 1],
          ],
        },
        { c: [sx * 0.22, 0.87, -0.008], rx: R * 0.78 * k, rz: R * 0.82 * k, w: [[B, 1]], col: bare || none ? undefined : LAMB(sc, 0.72) },
      ];
    if (bare) {
      m.loft([...top, { c: [sx * 0.206, 1.205, -0.012], rx: R * 1.08, rz: R * 1.16, w: S1, col: LAMB(sc, 0.8) }], 7);
      m.plain(p.skin);
      m.loft([{ c: [sx * 0.204, 1.23, -0.012], rx: R * 0.84, rz: R * 0.9, w: S1 }, ...rest(0.84)], 7);
    } else m.loft([...top, ...rest(none ? 0.86 : 1)], 7);
    m.plain(p.gloves || p.skin);
    m.loft(
      [
        { c: [sx * 0.22, 0.885, -0.008], rx: 0.026, rz: 0.03, w: [[B, 1]] },
        { c: [sx * 0.219, 0.83, 0.0], rx: 0.022, rz: 0.042, w: [[B, 1]], n: 2.6 },
        { c: [sx * 0.213, 0.775, 0.008], rx: 0.02, rz: 0.038, w: [[B, 1]], n: 2.6 },
        { c: [sx * 0.206, 0.735, 0.012], rx: 0.013, rz: 0.024, w: [[B, 1]] },
      ],
      6,
      { cap1: true },
    );
  }
  /* ---- head: an egg with a chin, and the face printed on the front of it */
  const w: Wt = [[HEAD, 1]];
  m.plain(p.skin);
  m.loft(
    [
      { c: [0, 1.56, 0.0], rx: 0.05, rz: 0.054, w: [[HEAD, 1]] },
      {
        c: [0, 1.46, -0.004],
        rx: 0.056,
        rz: 0.06,
        w: [
          [HEAD, 0.4],
          [CHEST, 0.6],
        ],
      },
    ],
    7,
  );
  m.cell = [((i % COLS) + 0.02) / COLS, (Math.floor(i / COLS) + 0.02) / 8, 0.96 / COLS, 0.96 / 8];
  m.c.set('#ffffff');
  const NU = 12,
    NV = 9,
    st = m.p.length / 3,
    hw = 0.077 * (f ? 0.96 : 1),
    jaw = f ? 0.66 : 0.78;
  const at = (u: number, v: number): number[] => {
    /* u around from the back of the neck, v from the chin up */
    const a = (u - 0.5) * TAU,
      b = (v - 0.5) * PI,
      cb = Math.cos(b),
      low = smooth(0.52, 0.05, v),
      s = Math.sin(a),
      c = Math.cos(a);
    let x = s * cb * hw * lerp(1, jaw + 0.18 * (1 - low), low),
      z = c * cb * (c > 0 ? 0.092 : 0.1) + 0.008;
    if (c > 0) z += low * 0.012 * c;
    /* nose, brow */
    const q = Math.exp(-((a / 0.17) ** 2)) * Math.exp(-(((v - 0.44) / 0.075) ** 2));
    z += q * 0.022;
    x *= 1 + 0.03 * Math.exp(-(((v - 0.46) / 0.1) ** 2));
    return [x, 1.62 + Math.sin(b) * 0.122, z];
  };
  for (let j = 0; j <= NV; j++)
    for (let k = 0; k <= NU; k++) {
      const u = k / NU,
        v = j / NV,
        q = at(u, v),
        a = (u - 0.5) * TAU,
        b = (v - 0.5) * PI,
        fu = 0.5 + Math.sin(clamp(a, -PI / 2, PI / 2)) * 0.47,
        fv = Math.abs(a) > PI / 2 ? 0.85 : v;
      m.v(q[0], q[1], q[2], Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b), fu, fv, w);
    }
  const hi = m.ix.length;
  for (let j = 0; j < NV; j++)
    for (let k = 0; k < NU; k++) {
      const a = st + j * (NU + 1) + k,
        c = a + NU + 1;
      m.ix.push(a, a + 1, c, a + 1, c + 1, c);
    }
  m.smooth(st, hi, NU);
  m.plain(tone(p.skin, 0.92));
  for (const s of [1, -1])
    m.loft(
      [
        { c: [s * 0.079, 1.645, -0.004], rx: 0.01, rz: 0.012, w },
        { c: [s * 0.085, 1.625, -0.008], rx: 0.013, rz: 0.021, w },
        { c: [s * 0.078, 1.59, 0.002], rx: 0.007, rz: 0.01, w },
      ],
      5,
      { cap0: true },
    );
  hair(m, p, w);
  if (p.specs) {
    m.plain('#1c1a18');
    for (const s of [1, -1]) {
      const c0 = m.p.length / 3;
      for (let k = 0; k <= 10; k++) {
        const a = (k / 10) * TAU;
        for (const R of [0.024, 0.0205]) m.v(s * 0.031 + Math.cos(a) * R, 1.628 + Math.sin(a) * R * 0.86, 0.106, 0, 0, 1, 0.5, 0.5, w);
      }
      for (let k = 0; k < 10; k++) m.ix.push(c0 + k * 2, c0 + k * 2 + 2, c0 + k * 2 + 1, c0 + k * 2 + 1, c0 + k * 2 + 2, c0 + k * 2 + 3);
    }
  }
  if (p.band) {
    m.cloth('knit', p.band);
    m.loft(
      [
        { c: [0, 1.7, 0.004], rx: 0.084, rz: 0.102, w },
        { c: [0, 1.69, 0.004], rx: 0.09, rz: 0.108, w },
        { c: [0, 1.668, 0.004], rx: 0.091, rz: 0.11, w },
        { c: [0, 1.658, 0.004], rx: 0.085, rz: 0.103, w },
      ],
      14,
    );
  }
  if (p.hat) hat(m, p);
}
function hair(m: Mesher, p: Who, w: Wt) {
  const k = p.hair,
    r = rng(p.y + 5),
    NU = 14,
    NV = 6,
    /* how far down it goes: at the front, over the ears, at the back; how thick */
    S: Record<Hair, [number, number, number, number]> = {
      short: [0.76, 0.52, 0.3, 0.009],
      slick: [0.79, 0.5, 0.28, 0.012],
      bald: [1.3, 0.52, 0.32, 0.008],
      wave: [0.72, 0.36, 0.14, 0.02],
      long: [0.8, 0.02, -0.45, 0.014],
      bob: [0.7, 0.1, 0.08, 0.024],
      bun: [0.78, 0.5, 0.24, 0.011],
      curl: [0.72, 0.28, 0.1, 0.034],
      afro: [0.74, 0.36, 0.2, 0.062],
    },
    [fr, si, ba, th] = S[k];
  m.plain(p.hc);
  const st = m.p.length / 3,
    lum = new THREE.Color(p.hc);
  for (let j = 0; j <= NV; j++)
    for (let i = 0; i <= NU; i++) {
      const a = (i / NU - 0.5) * TAU,
        c = Math.cos(a),
        /* the lower edge, all the way round */
        L = c > 0 ? lerp(si, fr, smooth(0.35, 0.72, c)) : lerp(si, ba, smooth(0, 0.8, -c)),
        t = j / NV,
        v = lerp(L, 1, t),
        b = (Math.max(v, 0.08) - 0.5) * PI,
        cb = Math.cos(b),
        /* thin at the edge, thicker above, and curls are bumpy */
        e = th * (0.35 + 0.65 * smooth(0, 0.3, t)) * (k === 'curl' || k === 'afro' ? 0.8 + 0.4 * r() : 1),
        x = Math.sin(a) * (cb * 0.0775 + e),
        z = c * (cb * (c > 0 ? 0.092 : 0.101) + e) + 0.007,
        y = 1.62 + Math.sin(b) * 0.1235 + e * smooth(0.5, 1, t) + Math.min(0, v - 0.08) * 0.36;
      const q = 0.82 + 0.3 * r() * (0.4 + t);
      m.v(x, y, z, Math.sin(a) * cb, Math.sin(b) + 0.2, c * cb, 0.5, 0.5, w, new THREE.Color(lum.r * q, lum.g * q, lum.b * q));
    }
  for (let j = 0; j < NV; j++)
    for (let i = 0; i < NU; i++) {
      const a = st + j * (NU + 1) + i,
        c = a + NU + 1;
      m.ix.push(a, a + 1, c, a + 1, c + 1, c);
    }
  if (k === 'bun')
    m.loft(
      [
        { c: [0, 1.71, -0.1], rx: 0.012, rz: 0.012, w },
        { c: [0, 1.695, -0.112], rx: 0.036, rz: 0.03, w },
        { c: [0, 1.665, -0.115], rx: 0.04, rz: 0.034, w },
        { c: [0, 1.64, -0.104], rx: 0.02, rz: 0.02, w },
      ],
      8,
    );
}
/** hats are made round their own bone, which sits where the head ends */
function hat(m: Mesher, p: Who) {
  const w: Wt = [[HAT, 1]],
    Y = J[HAT][1],
    c = p.tc,
    R = (y: number, rx: number, rz: number, z = 0, col?: THREE.Color): Ring => ({ c: [0, Y + y, z], rx, rz, w, col });
  m.cloth(p.hat === 'knit' ? 'knit' : p.hat === 'hard' || p.hat === 'cap' || p.hat === 'side' ? 'plain' : 'wool', c);
  const band = LAMB(c, 0.35);
  switch (p.hat) {
    case 'felt':
    case 'ranger': {
      const we = p.hat === 'ranger',
        b = we ? 0.186 : 0.138,
        h = we ? 0.135 : 0.108;
      m.loft(
        [
          R(h - 0.02, 0.02, 0.07, 0),
          R(h, 0.045, 0.086, 0),
          R(h - 0.012, 0.071, 0.098, 0),
          R(0.045, 0.086, 0.106, 0),
          R(0.03, 0.088, 0.108, 0, band),
          R(0.0, 0.089, 0.109, 0, band),
        ],
        14,
        { cap0: true },
      );
      const st = m.p.length / 3;
      for (let j = 0; j <= 2; j++)
        for (let i = 0; i <= 18; i++) {
          const a = (i / 18) * TAU,
            t = j / 2,
            x = Math.sin(a) * lerp(0.088, b * 1.02, t),
            z = Math.cos(a) * lerp(0.108, b * 1.16, t),
            y = 0.004 + (we ? 0.004 * t : (Math.cos(a) > 0 ? -0.014 : 0.016) * Math.abs(Math.cos(a)) * t);
          m.v(x, Y + y, z, -Math.sin(a) * 0.3, 1, -Math.cos(a) * 0.3, 0.3, t, w);
        }
      const n = m.p.length / 3;
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 18; i++) {
          const q = st + j * 19 + i;
          m.ix.push(q, q + 19, q + 1, q + 1, q + 19, q + 20);
        }
      /* and from below */
      for (let q = st; q < n; q++) m.v(m.p[q * 3], m.p[q * 3 + 1] - 0.004, m.p[q * 3 + 2], 0, -1, 0, 0.3, 0.4, w, LAMB(c, 0.6));
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 18; i++) {
          const q = n + j * 19 + i;
          m.ix.push(q, q + 1, q + 19, q + 1, q + 20, q + 19);
        }
      break;
    }
    case 'flat':
      m.loft(
        [
          R(0.062, 0.03, 0.05, 0.01),
          R(0.058, 0.078, 0.1, 0.012),
          R(0.03, 0.1, 0.13, 0.012),
          R(0.005, 0.092, 0.122, 0.01),
          R(-0.012, 0.084, 0.106, 0),
        ],
        14,
        { cap0: true },
      );
      m.loft([R(0.008, 0.07, 0.045, 0.1), R(-0.01, 0.075, 0.06, 0.112)], 10, { cap0: true, cap1: true });
      break;
    case 'bill':
      m.loft([R(0.078, 0.02, 0.025, 0), R(0.066, 0.056, 0.066, 0), R(0.03, 0.082, 0.098, 0), R(-0.008, 0.086, 0.105, 0)], 12, { cap0: true });
      m.loft([R(0.0, 0.066, 0.075, 0.115), R(-0.012, 0.068, 0.08, 0.118)], 12, { cap0: true, cap1: true });
      break;
    case 'knit':
      m.loft(
        [
          R(0.125, 0.012, 0.012),
          R(0.118, 0.022, 0.022),
          R(0.094, 0.024, 0.024),
          R(0.082, 0.04, 0.045),
          R(0.05, 0.08, 0.095),
          R(0.0, 0.089, 0.108),
          R(-0.004, 0.096, 0.115),
          R(-0.042, 0.096, 0.115),
          R(-0.045, 0.086, 0.105),
        ],
        12,
        { cap0: true },
      );
      break;
    case 'flaps':
      m.loft([R(0.08, 0.04, 0.05), R(0.066, 0.075, 0.09), R(0.02, 0.09, 0.11), R(-0.02, 0.09, 0.112)], 12, { cap0: true });
      m.cloth('wool', LAMB('#c8b48a', 1));
      m.loft([R(0.05, 0.05, 0.02, 0.1), R(-0.005, 0.06, 0.02, 0.112)], 8, { cap0: true });
      for (const s of [1, -1]) {
        m.loft(
          [
            { c: [s * 0.09, Y - 0.005, -0.01], rx: 0.012, rz: 0.055, w },
            { c: [s * 0.094, Y - 0.07, 0], rx: 0.014, rz: 0.045, w },
            { c: [s * 0.086, Y - 0.12, 0.005], rx: 0.01, rz: 0.024, w },
          ],
          6,
          { cap0: true, cap1: true },
        );
      }
      break;
    case 'bucket':
      m.loft(
        [
          R(0.078, 0.02, 0.024),
          R(0.074, 0.064, 0.078),
          R(0.02, 0.088, 0.108),
          R(0.012, 0.09, 0.11, 0, band),
          R(-0.022, 0.128, 0.152, 0.004),
          R(-0.026, 0.126, 0.15, 0.004, LAMB(c, 0.6)),
          R(0.0, 0.086, 0.106, 0, LAMB(c, 0.4)),
        ],
        16,
        { cap0: true },
      );
      break;
    case 'hard':
      m.loft(
        [
          R(0.096, 0.02, 0.026),
          R(0.088, 0.054, 0.068),
          R(0.062, 0.082, 0.102),
          R(0.02, 0.096, 0.119),
          R(-0.004, 0.099, 0.123),
          R(-0.008, 0.112, 0.146, 0.012),
          R(-0.014, 0.111, 0.144, 0.012, LAMB(c, 0.6)),
          R(-0.006, 0.09, 0.112, 0, LAMB(c, 0.4)),
        ],
        16,
        { cap0: true },
      );
      /* the ridge over the top */
      m.loft([R(0.106, 0.008, 0.062), R(0.098, 0.014, 0.078), R(0.06, 0.016, 0.106)], 8, { cap0: true });
      break;
    case 'side':
      /* folded flat, and a little to the right, as they are taught */
      m.loft(
        [
          { c: [-0.016, Y + 0.088, 0.0], rx: 0.006, rz: 0.098, w },
          { c: [-0.012, Y + 0.066, 0.0], rx: 0.036, rz: 0.114, w },
          { c: [-0.004, Y + 0.022, 0.0], rx: 0.074, rz: 0.116, w },
          { c: [0, Y - 0.002, 0], rx: 0.086, rz: 0.11, w },
          { c: [0, Y - 0.003, 0], rx: 0.09, rz: 0.114, w, col: LAMB(c, 0.7) },
          { c: [-0.004, Y + 0.03, 0], rx: 0.08, rz: 0.12, w, col: LAMB(c, 0.7) },
        ],
        14,
        { cap0: true },
      );
      break;
    case 'cap':
      /* starched, and only the front half of a hat */
      m.loft([R(0.07, 0.078, 0.094, 0.012), R(0.03, 0.088, 0.108, 0.006), R(0.008, 0.09, 0.11, 0)], 10, { a0: -1.25, arc: 2.5 });
      break;
    case 'small':
      m.loft([R(0.06, 0.05, 0.05, -0.02), R(0.05, 0.078, 0.082, -0.02), R(0.012, 0.086, 0.094, -0.018), R(0.0, 0.084, 0.092, -0.016)], 12, {
        cap0: true,
      });
      m.plain('#d8c0a0');
      m.loft(
        [
          { c: [0.07, Y + 0.075, -0.05], rx: 0.004, rz: 0.012, w },
          { c: [0.075, Y + 0.02, -0.02], rx: 0.004, rz: 0.018, w },
        ],
        5,
        { cap0: true },
      );
      break;
    case 'scarf':
      m.loft(
        [
          R(0.078, 0.03, 0.04, -0.01),
          R(0.06, 0.066, 0.08, -0.01),
          R(0.0, 0.1, 0.115, -0.008),
          R(-0.08, 0.098, 0.108, -0.02),
          R(-0.15, 0.07, 0.08, -0.012),
          R(-0.17, 0.05, 0.06, 0),
        ],
        12,
        { cap0: true, a0: 0.62, arc: TAU - 1.24 },
      );
      m.loft([R(-0.158, 0.02, 0.014, 0.085), R(-0.172, 0.03, 0.018, 0.09), R(-0.2, 0.024, 0.01, 0.09)], 6, { cap0: true, cap1: true });
      break;
  }
}
// ---------------------------------------------------------------- how they move
const v3 = () => new THREE.Vector3();
interface Pose {
  /** hips: where, how far the body leans back, and where it faces */
  h: THREE.Vector3;
  lean: number;
  /** hands and feet, seen from the hips' own frame but in metres from the floor under them */
  hl: THREE.Vector3;
  hr: THREE.Vector3;
  fl: THREE.Vector3;
  fr: THREE.Vector3;
}
export interface Soul {
  i: number;
  who: Who;
  seat: number;
  /** where they stand or sit, and where that faces */
  p: THREE.Vector3;
  yaw: number;
  /** 0 sits, 1 stands */
  up: number;
  goUp: number;
  /** head: away from straight ahead, and up */
  hy: number;
  hp: number;
  /** 0 on the head, 1 in the lap */
  off: number;
  goOff: number;
  /** a way to walk, and how fast they walk it */
  way: THREE.Vector3[];
  yawTo: number;
  sp: number;
  ph: number;
  /** what they are looking at. null: the picture */
  look: THREE.Vector3 | null;
  gone: boolean;
  wait: number;
  arm: number;
  side: number;
  done: (() => void) | null;
  /** sideways, out of somebody's way, and half turned so that there is more room */
  dx: number;
  dz: number;
  tw: number;
  /** what the hands and the back are doing besides, eased */
  a: Act;
}
/** small things people do in their seats. All of it is added to how they sit */
export interface Act {
  /** to the side, from the hips: + is their left */
  roll: number;
  /** forward (+) or sunk into the seat (-) */
  dip: number;
  /** the head, up or down on top of that */
  nod: number;
  /** a hand: 0 where it was, 1 all the way at `at` */
  hand: number;
  at: 0 | 1 | 2;
  /** sideways in the seat, metres */
  slide: number;
  /** feet off the floor */
  feet: number;
}
const REST: Act = { roll: 0, dip: 0, nod: 0, hand: 0, at: 0, slide: 0, feet: 0 },
  MOUTH = 0,
  AIR = 1,
  KNEE = 2;
/** what an audience does when it has read something. The words are those of the box of slides */
export type Does =
  | 'hats'
  | 'leave'
  | 'hush'
  | 'sit'
  | 'count'
  | 'chew'
  | 'cry'
  | 'drop'
  | 'lean'
  | 'feet'
  | 'part'
  | 'look'
  | 'saucer'
  | 'walk'
  | 'turn'
  | 'close'
  | 'left'
  | 'down'
  | 'sigh'
  | 'tip'
  | 'talk';
const SIT = (o: Soul): Pose => {
  const k = o.who.h / 1.72,
    a = o.arm;
  return {
    h: new THREE.Vector3(0, 0.555 + (k - 1) * 0.1, 0.155),
    lean: -0.17,
    hl: a & 1 ? new THREE.Vector3(0.265, 0.7, 0.33) : new THREE.Vector3(0.085, 0.68, 0.4),
    hr: a & 2 ? new THREE.Vector3(-0.265, 0.7, 0.33) : new THREE.Vector3(-0.085, 0.68, 0.42),
    fl: new THREE.Vector3(0.115, 0, 0.6),
    fr: new THREE.Vector3(-0.115, 0, 0.62 - (a & 4 ? 0.1 : 0)),
  };
};
const STAND = (o: Soul): Pose => {
  const k = o.who.h / 1.72;
  return {
    h: new THREE.Vector3(0, 0.905 * k, 0.4),
    lean: 0.015,
    hl: new THREE.Vector3(0.24, 0.78 * k, 0.46),
    hr: new THREE.Vector3(-0.24, 0.78 * k, 0.46),
    fl: new THREE.Vector3(0.1, 0, 0.41),
    fr: new THREE.Vector3(-0.1, 0, 0.41),
  };
};
const X = v3(),
  Y = v3(),
  Z = v3(),
  A_ = v3(),
  B_ = v3(),
  D_ = v3(),
  E_ = v3(),
  P_ = v3(),
  T_ = v3(),
  O_ = v3();
export interface MindO {
  /** whom they might notice */
  who: () => THREE.Vector3;
  /** 0..1, how much they have noticed: 1 is all of them */
  on?: (k: number) => void;
  /** they have all seen him */
  seen: () => void;
  /** seconds in plain sight until then */
  secs?: number;
}
export class Crowd {
  souls: Soul[] = [];
  mesh: THREE.SkinnedMesh;
  eyes: THREE.SkinnedMesh;
  /** how much they have noticed somebody, 0..1 */
  known = 0;
  /** folds and lets down seats, if there are any */
  fold: ((seat: number, up: boolean) => void) | null = null;
  /** a hat in a lap, an elbow on a rest, a seat that bangs: somebody may want to hear it */
  onDo: ((what: 'rise' | 'sit' | 'hat' | 'turn', at: THREE.Vector3) => void) | null = null;
  /** whom each of them would talk to */
  pal: Soul[];
  /** what they are doing because the screen says so, and for how long already */
  does: Does | null = null;
  private q = 0;
  private stood = false;
  /** people make room for these */
  shy: (() => THREE.Vector3 | null)[] = [];
  private m: Float32Array;
  private sk: THREE.Skeleton;
  private mindO: MindO | null = null;
  private lastP = v3();
  private lastT = 0;
  private hatsM: THREE.InstancedMesh | null = null;
  private kept: { seat: number; tilt: number; off: number; on?: number[]; to?: number[]; s?: number }[] = [];
  private keptGo = 0;
  private r = rng(1951);
  constructor(
    public w: World,
    public h: House,
    public show: Show,
    skip: number[] = [],
  ) {
    const g = new Mesher(),
      e = new Mesher();
    WHO.forEach((p, i) => {
      g.base = e.base = i * BONES;
      body(g, p, i);
      const W: Wt = [[HEAD, 1]];
      for (const s of [1, -1]) {
        const x = s * 0.0305,
          y = 1.6265,
          a = p.specs ? 0.02 : 0.0082,
          b = p.specs ? 0.0172 : 0.0058,
          z = p.specs ? 0.1075 : 0.1005,
          st = e.p.length / 3;
        e.cell = [0, 0, 1, 1];
        e.v(x, y, z + 0.001, 0, 0, 1, 0.5, 0.5, W);
        for (let k = 0; k <= 10; k++) {
          const t = (k / 10) * TAU,
            c = Math.cos(t),
            q = Math.sin(t);
          /* what a mirror shows is the other way round */
          e.v(x + c * a, y + q * b, z - (p.specs ? 0 : 0.0022 * c * s + 0.001), 0, 0, 1, 0.5 + c * 0.5, 0.5 + q * 0.5, W);
        }
        for (let k = 0; k < 10; k++) e.ix.push(st, st + 1 + k, st + 2 + k);
      }
      const seat = PLACE[i],
        s = SEATS[seat],
        r = rng(p.y * 3);
      this.souls.push({
        i,
        who: p,
        seat,
        p: new THREE.Vector3(h.o.x + s.x, h.o.y + s.y, h.o.z + s.z),
        yaw: 0,
        up: 0,
        goUp: 0,
        hy: 0,
        hp: 0,
        off: 0,
        goOff: 0,
        way: [],
        yawTo: 0,
        sp: 0,
        ph: r() * 9,
        look: null,
        gone: skip.includes(p.y),
        wait: 0,
        arm: r.i(0, 7),
        side: r.s(),
        done: null,
        dx: 0,
        dz: 0,
        tw: 0,
        a: { ...REST },
      });
    });
    /* everybody has a neighbour: the nearest one, and better to the side than behind */
    this.pal = this.souls.map((s) => {
      let n = s,
        d = 99;
      for (const o of this.souls) {
        const q = Math.hypot(o.p.x - s.p.x, (o.p.z - s.p.z) * 1.7);
        if (o !== s && !o.gone && q < d) ((d = q), (n = o));
      }
      return n;
    });
    const geo = (q: Mesher) => {
      const b = new THREE.BufferGeometry();
      b.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3));
      b.setAttribute('normal', new THREE.Float32BufferAttribute(q.nr, 3));
      b.setAttribute('uv', new THREE.Float32BufferAttribute(q.uv, 2));
      b.setAttribute('color', new THREE.Float32BufferAttribute(q.col, 3));
      b.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(q.si, 4));
      b.setAttribute('skinWeight', new THREE.Float32BufferAttribute(q.sw, 4));
      b.setIndex(q.ix);
      return b;
    };
    const bones = Array.from({ length: WHO.length * BONES }, () => new THREE.Bone());
    const sk = (this.sk = new THREE.Skeleton(
      bones,
      bones.map(() => new THREE.Matrix4()),
    ));
    sk.computeBoneTexture();
    sk.update = () => {};
    this.m = sk.boneMatrices as Float32Array;
    const M = patch(new THREE.MeshStandardMaterial({ map: atlas(), vertexColors: true, roughness: 0.92, metalness: 0, side: THREE.DoubleSide }), {
      rim: 0.6,
    });
    this.mesh = new THREE.SkinnedMesh(geo(g), M);
    const em = new THREE.ShaderMaterial({
      uniforms: { ...U, tF: { value: show.tex }, uK: { value: 0 } } as any,
      vertexShader: `#include <common>\n#include <skinning_pars_vertex>\nvarying vec2 vU;varying vec3 vWP,vN;void main(){vU=uv;
       #include <skinbase_vertex>
       vec3 transformed=position;
       #include <skinning_vertex>
       mat4 sm=bindMatrixInverse*(skinWeight.x*boneMatX+skinWeight.y*boneMatY+skinWeight.z*boneMatZ+skinWeight.w*boneMatW)*bindMatrix;vN=mat3(sm)*normal;
       vec4 w=modelMatrix*vec4(transformed,1.);vWP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `varying vec2 vU;varying vec3 vWP,vN;uniform sampler2D tF;uniform float uK;${FOG_PARS}
       void main(){vec3 v=normalize(cameraPosition-vWP);float f=smoothstep(.15,.75,dot(normalize(vN),v));vec3 c=texture2D(tF,vU).rgb;gl_FragColor=vec4(fogApply(c*uK*f+vec3(.012,.016,.016),vWP),1.);}`,
    });
    this.eyes = new THREE.SkinnedMesh(geo(e), em);
    const G = new THREE.Group();
    for (const q of [this.mesh, this.eyes]) {
      q.bind(sk, new THREE.Matrix4());
      q.boundingSphere = new THREE.Sphere(new THREE.Vector3(h.o.x, h.o.y + 1, h.o.z + 6.4), 10.5);
      q.frustumCulled = true;
      G.add(q);
    }
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.eyes.castShadow = false;
    this.g = G;
    this.keep(G);
    for (const o of this.souls) this.pose(o, 0);
    sk.boneTexture!.needsUpdate = true;
    w.disposables.push({ dispose: () => sk.dispose() });
  }
  g: THREE.Group;
  /** seats that somebody is minding for somebody: a coat over the back, a hat on top */
  private keep(G: THREE.Group) {
    const used = new Set([...PLACE, FREE.yours, FREE.loon, ...FREE.kept, ...FREE.none]),
      r = rng(88),
      b = new Builder(),
      f = mat('fabric', { rough: 1 });
    const COL = ['#4a4c52', '#6a5a44', '#3a4a5c', '#7a3a2f', '#5c6a4a', '#8a7448', '#4c3a2e', '#7a6a6a', '#2f3a44', '#9a8a62', '#5a4c5a', '#6e4a34'];
    const hats: { s: number; c: THREE.Color; k: number; y: number }[] = [];
    SEATS.forEach((s) => {
      if (used.has(s.i)) return;
      const c = r.pick(COL),
        long = r() < 0.6;
      b.push().t(this.h.o.x + s.x, this.h.o.y + s.y, this.h.o.z + s.z);
      b.use(f, c);
      /* shoulders of a coat hung over the back of a seat, falling down behind and lying down in front */
      const w0 = r.r(0.2, 0.235),
        dr = r.r(-0.03, 0.03),
        hb = long ? 0.2 : 0.42;
      b.surf(
        10,
        9,
        (u, v) => {
          const a = u * 2 - 1,
            t = v * 2.6,
            /* along: from the hem behind, over the top, to the seat in front */
            y =
              t < 1.2
                ? lerp(hb, 0.975, smooth(0, 1.2, t))
                : t < 1.5
                  ? 0.975 + 0.03 * Math.sin(((t - 1.2) / 0.3) * PI)
                  : lerp(0.975, 0.5, (t - 1.5) / 1.1),
            q = clamp((y - 0.36) / 0.6),
            behind = -0.062 - q * 0.115,
            front = 0.034 - q * 0.115 + Math.sin(Math.min(1, q * 1.15) * PI) * 0.055 * (1 - 0.8 * Math.pow(Math.abs(a), 3)),
            z = t < 1.2 ? behind - 0.02 * (1 - t / 1.2) : t < 1.5 ? lerp(behind, front, (t - 1.2) / 0.3) : front,
            x = a * (w0 + 0.03 * (t < 1.2 ? 1 - t / 1.2 : 0)) + dr * (1 - y),
            drop = 0.05 * Math.pow(Math.abs(a), 3) * smooth(0.6, 1.2, y + 0.2);
          return [x, y - drop + 0.008 * Math.sin(a * 9 + s.i), z - 0.012 * Math.cos(a * 11 + s.i * 2)];
        },
        { flip: true, us: 0.8, vs: 1.4, shade: (u, v) => (0.72 + 0.28 * Math.cos((u - 0.5) * 14 + s.i)) * (v < 0.05 || v > 0.96 ? 0.6 : 1) },
      );
      /* one sleeve hangs into the row */
      const sd = r.s();
      b.tube(
        [
          [sd * (w0 - 0.02), 0.95, -0.12],
          [sd * (w0 + 0.03), 0.8, -0.2],
          [sd * (w0 + 0.035), 0.6, -0.225],
          [sd * (w0 + 0.02), 0.44, -0.215],
        ],
        (t) => 0.045 - 0.008 * t,
        6,
      );
      if (r() < 0.2) {
        b.use(f, r.pick(['#c8a03a', '#b84a34', '#d8d0bc', '#3f7a70']));
        b.tube(
          [
            [-0.1, 0.8, 0.02],
            [-0.09, 0.98, -0.06],
            [0, 1.005, -0.13],
            [0.09, 0.97, -0.07],
            [0.1, 0.72, 0.03],
          ],
          0.026,
          6,
        );
      }
      b.pop();
      if (r() < 0.86) hats.push({ s: s.i, c: new THREE.Color(r.pick(COL)).multiplyScalar(r.r(0.7, 1.2)), k: r.r(0.95, 1.08), y: r.r(-0.3, 0.3) });
    });
    const st = b.build(G);
    st.traverse((q: any) => {
      if (!q.isMesh) return;
      q.castShadow = !lean();
      q.material.side = THREE.FrontSide;
    });
    /* the hats lie on top, and do what the screen says like everybody else's */
    const q = new Mesher();
    q.base = 0;
    hat(q, { ...WHO[1], tc: '#ffffff', hat: 'felt' });
    const hg = new THREE.BufferGeometry();
    hg.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3));
    hg.setAttribute('normal', new THREE.Float32BufferAttribute(q.nr, 3));
    hg.setAttribute('uv', new THREE.Float32BufferAttribute(q.uv, 2));
    hg.setAttribute('color', new THREE.Float32BufferAttribute(q.col, 3));
    hg.setIndex(q.ix);
    hg.translate(0, -J[HAT][1], 0);
    const hm = (this.hatsM = new THREE.InstancedMesh(hg, mat(null, { rough: 0.95, side: THREE.DoubleSide, key: 'cinhat' }), hats.length + 1));
    hats.forEach((o, i) => {
      hm.setColorAt(i, o.c);
      this.kept.push({ seat: o.s, tilt: o.y, off: 0 });
    });
    /* and one on somebody small at the end of row C. It is a size too big */
    hm.setColorAt(hats.length, new THREE.Color('#6a5638'));
    this.kept.push({ seat: FREE.loon, tilt: 0.16, off: 0, on: [0, 0.825, 0.395], to: [0, 0.995, -0.105], s: 0.86 });
    hm.castShadow = !q.lean;
    hm.receiveShadow = true;
    G.add(hm);
    this.hang(0, true);
    hm.computeBoundingSphere();
  }
  /** hats on the kept seats: off is into the seat */
  private hang(dt: number, all = false) {
    const m = new THREE.Matrix4(),
      e = new THREE.Euler(),
      q = new THREE.Quaternion(),
      p = v3(),
      s = new THREE.Vector3(1, 1, 1);
    let any = all;
    this.kept.forEach((k, i) => {
      const d = this.keptGo - k.off;
      if (!d && !all) return;
      any = true;
      k.off = Math.abs(d) < 0.002 ? this.keptGo : k.off + Math.sign(d) * Math.min(Math.abs(d), dt * (0.7 + 0.3 * ((i * 7) % 5)));
      const a = SEATS[k.seat],
        o = smooth(0, 1, k.off),
        lift = Math.sin(o * PI) * 0.16;
      const A = k.on || [0, 1.0, -0.105],
        B = k.to || [0, 0.505, 0.24];
      s.setScalar(k.s ?? 1);
      p.set(this.h.o.x + a.x + lerp(A[0], B[0], o), this.h.o.y + a.y + lerp(A[1], B[1], o) + lift, this.h.o.z + a.z + lerp(A[2], B[2], o));
      e.set(lerp(0.12, 0, o) + lift * 1.4, k.tilt, lerp(k.tilt * 0.25, 0, o));
      m.compose(p, q.setFromEuler(e), s);
      this.hatsM!.setMatrixAt(i, m);
    });
    if (any) this.hatsM!.instanceMatrix.needsUpdate = true;
  }
  of(y: number) {
    return this.souls.find((s) => s.who.y === y)!;
  }
  /** take somebody out of the crowd, for a scene that needs them as a real person. Gives you their place */
  clear(y: number) {
    const o = this.of(y),
      s = SEATS[o.seat];
    o.gone = true;
    this.fold?.(o.seat, true);
    return { p: o.p.clone(), yaw: o.yaw, seat: s, who: o.who };
  }
  /** and put them back */
  back(y: number) {
    this.of(y).gone = false;
    this.fold?.(this.of(y).seat, false);
  }
  /** heads turn to a point, those within r metres of it, one after the other. null: back to the picture */
  look(p: THREE.Vector3 | (() => THREE.Vector3) | null, o: { r?: number; only?: (s: Soul) => boolean } = {}) {
    const q = typeof p === 'function' ? p() : p;
    for (const s of this.souls) {
      if (q && s.p.distanceTo(q) > (o.r ?? 99)) continue;
      if (o.only && !o.only(s)) continue;
      s.look = q;
    }
  }
  /** PLEASE REMOVE YOUR HATS. Resolves when the last one is off (or on again) */
  hats(off = true) {
    this.keptGo = off ? 1 : 0;
    let n = 0;
    return new Promise<void>((res) => {
      for (const s of this.souls) {
        if (s.gone) continue;
        n++;
        s.wait = this.r.r(0.2, 2.2) + (s.who.age > 55 ? 0.6 : 0);
        s.goOff = off ? 1 : 0;
        s.done = () => {
          if (!--n) res();
        };
      }
      if (!n) res();
    });
  }
  /** all of them get up and fill the aisles. Resolves when the last one stands where they are going to stand */
  rise() {
    const L: THREE.Vector3[][] = [[], []],
      o = this.h.o;
    /* two files in each aisle, nobody exactly behind anybody, with a gap down the middle for somebody small; the rest at the back and down in front */
    for (const s of [1, -1])
      for (let k = 0; k < 18; k++) {
        const z = 2.75 + Math.floor(k / 2) * 0.98 + (k % 2) * 0.47,
          x = s * HALL.aisle + (k % 2 ? 1 : -1) * 0.45;
        L[s > 0 ? 0 : 1].push(new THREE.Vector3(o.x + x, o.y + slope(z), o.z + z));
      }
    const all = this.souls.filter((s) => !s.gone);
    let n = all.length;
    return new Promise<void>((res) => {
      if (!n) return res();
      for (const side of [0, 1]) {
        const mine = all.filter((s) => (SEATS[s.seat].way < 0 ? 0 : 1) === side);
        /* those near the doors go first and stand furthest back */
        mine.sort((a, b) => SEATS[b.seat].row - SEATS[a.seat].row || Math.abs(SEATS[b.seat].x) - Math.abs(SEATS[a.seat].x));
        mine.forEach((s, k) => {
          const q = SEATS[s.seat],
            to = L[side][Math.min(k, 17)],
            gz = o.z + q.z + 0.6,
            ax = o.x + (side ? -1 : 1) * HALL.aisle;
          s.wait = 0.4 + this.r.r(0, 1.6) + k * 0.16;
          s.goUp = 1;
          s.look = null;
          s.way = [
            ...(s.up ? [new THREE.Vector3(ax, 0, s.p.z)] : [new THREE.Vector3(o.x + q.x, 0, gz), new THREE.Vector3(ax, 0, gz)]),
            new THREE.Vector3(ax, 0, to.z),
            to,
          ];
          /* they stand in a queue: towards the doors, most of them */
          s.yawTo = this.r() < 0.86 ? PI + this.r.r(-0.3, 0.3) : this.r.r(-1, 1);
          s.done = () => {
            if (!--n) res();
          };
        });
      }
    });
  }
  /** back to their seats */
  sit() {
    const all = this.souls.filter((s) => !s.gone && (s.up > 0 || s.way.length)),
      o = this.h.o;
    let n = all.length;
    return new Promise<void>((res) => {
      if (!n) return res();
      /* last out, first in */
      all.sort((a, b) => SEATS[a.seat].row - SEATS[b.seat].row);
      all.forEach((s, k) => {
        const q = SEATS[s.seat],
          gz = o.z + q.z + 0.6,
          ax = o.x + (q.way < 0 ? 1 : -1) * HALL.aisle;
        s.wait = this.r.r(0, 1) + k * 0.06;
        s.way = [new THREE.Vector3(ax, 0, s.p.z), new THREE.Vector3(ax, 0, gz), new THREE.Vector3(o.x + q.x, 0, gz)];
        s.goUp = 0;
        s.yawTo = 0;
        s.done = () => {
          if (!--n) res();
        };
      });
    });
  }
  /** They do what the screen says. Resolves when they have done it; most things take them two or three seconds, getting up takes them longer. null: back to watching */
  obey(what: Does | null): Promise<void> {
    if (this.does) this.look(null);
    this.does = what;
    this.q = 0;
    if (!what) return Promise.resolve();
    if (what === 'hats') return this.hats(true);
    if (what === 'leave' || what === 'walk') {
      this.stood = true;
      return this.rise();
    }
    if (what === 'sit' && this.stood) {
      this.stood = false;
      return this.sit();
    }
    if (what === 'tip') return this.hats(true).then(() => (this.does === 'tip' ? this.hats(false) : undefined));
    if (what === 'cry') {
      /* So may a crying husband. He has been waiting for somebody to say so since 1953 */
      const s = this.of(1953),
        q = SEATS[s.seat],
        o = this.h.o;
      if (!s.gone && !s.up) {
        const ax = o.x + (q.way < 0 ? 1 : -1) * HALL.aisle,
          gz = o.z + q.z + 0.6;
        s.wait = 1.1;
        s.goUp = 1;
        s.way = [
          new THREE.Vector3(o.x + q.x, 0, gz),
          new THREE.Vector3(ax, 0, gz),
          new THREE.Vector3(ax, 0, o.z + 1.1),
          new THREE.Vector3(ax * 1 + (q.way < 0 ? 1 : -1) * 1.3, 0, o.z + 0.75),
        ];
        s.yawTo = PI / 2;
        this.stood = true;
      }
    }
    return new Promise((res) => this.until.push([what === 'count' ? 4.6 : 3, res]));
  }
  private until: [number, () => void][] = [];
  /** one body, q seconds after it has read the slide */
  private act(s: Soul): Partial<Act> {
    const q = this.q - (0.25 + ((s.i * 7) % 11) * 0.085);
    if (!this.does || q < 0) return {};
    const pal = this.pal[s.i],
      to = Math.sign(pal.p.x - s.p.x || 1),
      yours = SEATS[FREE.yours],
      dx = this.h.o.x + yours.x - s.p.x,
      dz = this.h.o.z + yours.z - s.p.z,
      near = Math.hypot(dx, dz);
    switch (this.does) {
      case 'hush':
        return near < 2.6 && q < 4 ? { hand: q > 0.5 ? 1 : 0, at: MOUTH, dip: 0.1 } : { dip: -0.05 };
      case 'chew': {
        const m = Math.sin(q * 5.2 + s.i * 2.1);
        return q < 5 ? { hand: m > 0 ? 1 : 0.3, at: MOUTH, nod: -0.05 + 0.04 * Math.sin(q * 11 + s.i) } : {};
      }
      case 'drop':
        return q < 1.6 ? { hand: 1, at: KNEE, nod: -0.5 } : {};
      case 'lean':
        return q < 4 ? { roll: to * 0.2, slide: to * 0.05, hand: s.i % 3 ? 0 : 1, at: MOUTH } : {};
      case 'feet':
        return q < 3.4 ? { feet: 1, nod: -0.55 } : {};
      case 'down':
        return q < 1 ? { nod: -0.4, feet: q < 0.35 ? 0.6 : 0 } : {};
      case 'part':
        return SEATS[s.seat].row === 7 ? { slide: -to * 0.1, roll: -to * 0.1, dip: 0.12 } : {};
      case 'look':
        return q < 4 ? { nod: -0.5, dip: 0.2, roll: 0.12 * Math.sin(q * 1.6 + s.i), hand: s.who.y === 1977 && q > 2 ? 1 : 0, at: AIR } : {};
      case 'saucer':
        return { hand: 1, at: AIR };
      case 'close':
        return { roll: -clamp(s.p.x - this.h.o.x, -1, 1) * 0.17, slide: -clamp(s.p.x - this.h.o.x, -1, 1) * 0.07 };
      case 'sigh':
        return q < 0.8 ? { dip: 0.06, nod: 0.08 } : { dip: -0.12, nod: -0.16 };
      case 'talk':
        return {
          roll: to * 0.1 + 0.03 * Math.sin(q * 1.9 + s.i * 3),
          slide: to * 0.04,
          nod: 0.05 * Math.sin(q * 5.3 + s.i * 2),
          hand: Math.sin(q * 0.9 + s.i * 2.3) > 0.45 ? 0.55 : 0,
          at: AIR,
        };
    }
    return {};
  }
  /** where they look while they do it */
  private gaze() {
    const d = this.does,
      q = this.q,
      o = this.h.o,
      once = (t: number) => q >= t && q - this.dt_ < t;
    if (!d) return;
    const eye = (s: { x: number; y: number; z: number }, h = 1.1) => new THREE.Vector3(o.x + s.x, o.y + s.y + h, o.z + s.z);
    const yours = eye(SEATS[FREE.yours], 0.95);
    if (d === 'hush' && once(0.6)) this.look(yours, { r: 2.9 });
    /* We have had one left over since Tuesday */
    if (d === 'count') {
      if (once(0.4)) for (const s of this.souls) s.look = this.pal[s.i].p.clone().setY(s.p.y + 0.9);
      if (once(1.7))
        for (const s of this.souls) s.look = new THREE.Vector3(2 * s.p.x - this.pal[s.i].p.x, s.p.y + 0.8, 2 * s.p.z - this.pal[s.i].p.z + 0.2);
      if (once(3.2)) this.look(yours);
    }
    if (d === 'cry' && q > 1.4) this.look(this.of(1953).p, { only: (s) => s.who.y !== 1953 });
    if (d === 'cry' && q > 8) ((this.does = null), this.look(null));
    if ((d === 'lean' || d === 'talk') && once(0.3))
      for (const s of this.souls) s.look = this.pal[s.i].p.clone().add(new THREE.Vector3(0, 1.1, 0.12));
    if (d === 'lean' && once(4.4)) this.look(null);
    if (d === 'part' && once(1.2)) this.look(eye(SEATS[7 * PER_ROW + 5]), { only: (s) => SEATS[s.seat].row < 7 });
    if (d === 'part' && once(4)) this.look(null);
    if (d === 'turn' && once(0.4)) this.look(new THREE.Vector3(o.x + LENS.x, o.y + LENS.y, o.z + LENS.z));
    if (d === 'left' && once(0.3)) this.look(new THREE.Vector3(o.x + 3.35, o.y - 0.1, o.z + 11.5));
  }
  private dt_ = 0;
  /** in the light they notice who moves. Give null to stop minding */
  mind(o: MindO | null) {
    this.mindO = o;
    this.known = 0;
    if (!o) this.look(null);
  }
  private minding(dt: number, t: number) {
    const o = this.mindO;
    if (!o) return;
    const p = o.who(),
      v = this.lastT ? p.distanceTo(this.lastP) / Math.max(dt, 1e-3) : 0,
      lit = this.show.lum * this.show.on > 0.12;
    this.lastP.copy(p);
    this.lastT = t;
    let near = 0;
    for (const s of this.souls) if (!s.gone) near += clamp(1.25 - s.p.distanceTo(p) / 5);
    const was = this.known;
    if (lit && v > 0.35 && near > 0.2)
      this.known = Math.min(1, this.known + (dt / (o.secs ?? 1.5)) * clamp(0.5 + near * 0.25, 0.5, 1.3) * clamp(v / 1.6, 0.6, 1.6));
    else this.known = Math.max(0, this.known - dt * (lit ? 0.12 : 0.5));
    if (this.known !== was) {
      o.on?.(this.known);
      const R = this.known < 0.12 ? 0 : 1.5 + this.known * 13;
      for (const s of this.souls) {
        const d = s.p.distanceTo(p);
        if (d < R) {
          if (!s.look) this.onDo?.('turn', s.p);
          s.look = p;
        } else if (s.look && this.known < 0.1) s.look = null;
      }
    }
    if (this.known >= 1 && was < 1) o.seen();
  }
  tick(dt: number, t: number, seen = true) {
    this.minding(dt, t);
    this.q += dt;
    this.dt_ = dt;
    this.gaze();
    for (let i = this.until.length - 1; i >= 0; i--) if ((this.until[i][0] -= dt) <= 0) this.until.splice(i, 1)[0][1]();
    const all = this.shy.map((f) => f()).filter((p) => !!p) as THREE.Vector3[];
    for (const s of this.souls) {
      if (s.wait > 0) s.wait -= dt;
      else this.go(s, dt);
      if (s.up > 0.5 && !s.way.length) {
        /* room for whoever comes along */
        let x = 0,
          z = 0;
        for (const p of all) {
          const dx = s.p.x - p.x,
            dz = s.p.z - p.z,
            d = Math.hypot(dx, dz);
          if (d < 0.75) {
            x += (Math.sign(dx || s.side) * (0.75 - d)) / 0.75;
            z += ((dz / (d || 1)) * (0.75 - d)) / 0.75;
          }
        }
        s.dx = damp(s.dx, clamp(x, -1, 1) * 0.17, 5, dt);
        s.dz = damp(s.dz, clamp(z, -1, 1) * 0.12, 5, dt);
        s.tw = damp(s.tw, Math.abs(x) > 0.1 ? s.side * 1.1 + Math.sign(s.side || 1) * 0.35 : 0, 4, dt);
      } else {
        s.dx = damp(s.dx, 0, 4, dt);
        s.dz = damp(s.dz, 0, 4, dt);
        s.tw = damp(s.tw, 0, 4, dt);
      }
      const a = this.act(s);
      s.a.at = a.at ?? s.a.at;
      for (const k of ['roll', 'dip', 'nod', 'hand', 'slide', 'feet'] as const) s.a[k] = damp(s.a[k], a[k] ?? 0, k === 'hand' ? 5 : 3.6, dt);
    }
    if (this.keptGo !== 0 || this.kept[0]?.off) this.hang(dt);
    if (!seen) return;
    for (const s of this.souls) this.pose(s, t, dt);
    (this.eyes.material as any).uniforms.uK.value = this.show.on * 0.85;
    this.sk.boneTexture!.needsUpdate = true;
  }
  private go(s: Soul, dt: number) {
    /* hats first, then legs */
    if (s.off !== s.goOff) {
      if (s.off === (s.goOff ? 0 : 1) && s.who.hat) this.onDo?.('hat', s.p);
      s.off = s.goOff > s.off ? Math.min(1, s.off + dt / 1.7) : Math.max(0, s.off - dt / 1.7);
      if (s.off === s.goOff && s.up === s.goUp && !s.way.length) this.end(s);
      return;
    }
    if (s.goUp > s.up) {
      if (!s.up) {
        this.onDo?.('rise', s.p);
        this.fold?.(s.seat, true);
      }
      s.up = Math.min(1, s.up + dt / 1.25);
      return;
    }
    if (s.way.length) {
      const q = s.way[0],
        dx = q.x - s.p.x,
        dz = q.z - s.p.z,
        d = Math.hypot(dx, dz),
        v = 0.86;
      s.sp = damp(s.sp, v, 3, dt);
      if (d < 0.05 + s.sp * dt) {
        s.p.x = q.x;
        s.p.z = q.z;
        s.way.shift();
        if (!s.way.length && s.goUp) this.end(s);
      } else {
        s.p.x += (dx / d) * s.sp * dt;
        s.p.z += (dz / d) * s.sp * dt;
        /* along a row people go sideways */
        const inRow = Math.abs(Math.abs(s.p.x - this.h.o.x) - HALL.aisle) > 0.5,
          a = Math.atan2(dx, dz);
        s.yaw += wrapA((inRow && Math.abs(dz) < 0.3 ? a * 0.45 : a) - s.yaw) * (1 - Math.exp(-4 * dt));
      }
      s.p.y = this.h.o.y + slope(s.p.z - this.h.o.z);
      return;
    }
    s.sp = damp(s.sp, 0, 6, dt);
    s.yaw += wrapA(s.yawTo - s.yaw) * (1 - Math.exp(-3 * dt));
    if (s.goUp < s.up && Math.abs(wrapA(s.yaw)) < 0.12) {
      const q = SEATS[s.seat];
      if (s.up === 1) {
        this.onDo?.('sit', s.p);
        this.fold?.(s.seat, false);
      }
      s.up = Math.max(0, s.up - dt / 1.4);
      if (!s.up) {
        s.yaw = 0;
        s.p.set(this.h.o.x + q.x, this.h.o.y + q.y, this.h.o.z + q.z);
        this.end(s);
      }
    }
  }
  private end(s: Soul) {
    const f = s.done;
    s.done = null;
    f?.();
  }
  /** one bone: which way its own axes point, where its joint is, and where that joint was when it was made */
  private put(o: Soul, b: number, k: number, x: THREE.Vector3, y: THREE.Vector3, z: THREE.Vector3, p: THREE.Vector3) {
    const m = this.m,
      i = (o.i * BONES + b) * 16,
      j = J[b];
    m[i] = x.x * k;
    m[i + 1] = x.y * k;
    m[i + 2] = x.z * k;
    m[i + 3] = 0;
    m[i + 4] = y.x * k;
    m[i + 5] = y.y * k;
    m[i + 6] = y.z * k;
    m[i + 7] = 0;
    m[i + 8] = z.x * k;
    m[i + 9] = z.y * k;
    m[i + 10] = z.z * k;
    m[i + 11] = 0;
    m[i + 12] = p.x - (x.x * j[0] + y.x * j[1] + z.x * j[2]) * k;
    m[i + 13] = p.y - (x.y * j[0] + y.y * j[1] + z.y * j[2]) * k;
    m[i + 14] = p.z - (x.z * j[0] + y.z * j[1] + z.z * j[2]) * k;
    m[i + 15] = 1;
  }
  /** two bones from a to b, bent towards `pole` */
  private limb(o: Soul, b: number, k: number, a: THREE.Vector3, to: THREE.Vector3, l1: number, l2: number, pole: THREE.Vector3, back: number) {
    D_.subVectors(to, a);
    const d = clamp(D_.length(), 0.08, (l1 + l2) * 0.998);
    D_.normalize();
    const e = (l1 * l1 - l2 * l2 + d * d) / (2 * d),
      h = Math.sqrt(Math.max(0, l1 * l1 - e * e));
    P_.copy(pole).addScaledVector(D_, -pole.dot(D_)).normalize();
    E_.copy(a).addScaledVector(D_, e).addScaledVector(P_, h);
    T_.copy(a).addScaledVector(D_, d);
    Y.subVectors(a, E_).normalize();
    Z.copy(P_)
      .multiplyScalar(back)
      .addScaledVector(Y, -P_.dot(Y) * back)
      .normalize();
    X.crossVectors(Y, Z);
    this.put(o, b, k, X, Y, Z, a);
    Y.subVectors(E_, T_).normalize();
    Z.copy(P_)
      .multiplyScalar(back)
      .addScaledVector(Y, -P_.dot(Y) * back)
      .normalize();
    X.crossVectors(Y, Z);
    this.put(o, b + 1, k, X, Y, Z, E_);
  }
  private pose(o: Soul, t: number, dt = 0) {
    if (o.gone) {
      this.m.fill(0, o.i * BONES * 16, (o.i + 1) * BONES * 16);
      return;
    }
    const k = o.who.h / 1.72,
      a = SIT(o),
      b = STAND(o),
      u = smooth(0, 1, o.up),
      yw = o.yaw + o.tw,
      cy = Math.cos(yw),
      sy = Math.sin(yw),
      q_ = o.a;
    /* water: everybody sways with the same slow wave, a little later the further back they sit */
    const wv = this.h.deep ? Math.sin(t * 0.62 - o.p.z * 0.35 + o.p.x * 0.12) : 0,
      wx = wv * 0.02 * (0.5 + u),
      push = Math.sin(u * PI);
    /* while they walk they are not where their seat is */
    const st = o.up >= 1 ? 1 : 0;
    const from = (v: THREE.Vector3, q: THREE.Vector3) => {
      const x = v.x,
        z = v.z - (st ? 0.4 : 0);
      return q.set(o.p.x + o.dx + x * cy + z * sy, o.p.y + v.y, o.p.z + o.dz - x * sy + z * cy);
    };
    const mix = (p: THREE.Vector3, q: THREE.Vector3) => p.lerp(q, u);
    const hip = mix(a.h, b.h);
    hip.z += push * 0.05;
    hip.x += q_.slide;
    const lean = lerp(a.lean, b.lean, u) + push * 0.52 + q_.dip;
    /* walking */
    const sp = o.up >= 1 ? o.sp : 0;
    o.ph += dt * sp * 4.4;
    const wk = clamp(sp / 0.8),
      s1 = Math.sin(o.ph),
      c1 = Math.cos(o.ph);
    hip.y -= wk * 0.02 * (1 + Math.cos(o.ph * 2)) * 0.5;
    /* the body's own axes */
    const rx = lean + wk * 0.05,
      crx = Math.cos(rx),
      srx = Math.sin(rx);
    const side = wx + wk * 0.025 * s1 - q_.roll;
    const bx = new THREE.Vector3(cy, side, -sy).normalize(),
      by = new THREE.Vector3(sy * srx + side * -cy, crx, cy * srx + side * sy).normalize(),
      bz = new THREE.Vector3().crossVectors(bx, by).normalize();
    bx.crossVectors(by, bz).normalize();
    const H = from(hip, new THREE.Vector3());
    this.put(o, HIP, k, bx, by, bz, H);
    /* chest: turns with the head when that is not enough */
    let ty: number, tp: number;
    const hx = H.x + by.x * 0.7 * k,
      hh = H.y + by.y * 0.7 * k,
      hz = H.z + by.z * 0.7 * k;
    {
      const c = this.h.o;
      const L = o.look || O_.set(c.x + PICTURE.x + o.side * 0.5, c.y + PICTURE.y + PICTURE.h * 0.48, c.z + HALL.screenZ);
      const free = !o.look && o.up > 0.6;
      if (free) {
        ty = 0.14 * Math.sin(t * 0.21 + o.ph + o.i);
        tp = 0.03;
      } else {
        const dx = L.x - hx,
          dy = L.y - hh,
          dz = L.z - hz;
        ty = clamp(wrapA(Math.atan2(dx, dz) - yw), -2.1, 2.1);
        tp = clamp(Math.atan2(dy, Math.hypot(dx, dz)), -0.75, 0.5);
      }
      const v = o.look ? 1.5 + ((o.i * 7) % 5) * 0.22 : 1.1;
      o.hy = dt ? damp(o.hy, ty, v, dt) : ty;
      o.hp = dt ? damp(o.hp, tp, v, dt) : tp;
    }
    const cyw = clamp(o.hy, -2.1, 2.1) * (Math.abs(o.hy) > 0.9 ? 0.34 : 0.34 * smooth(0.2, 0.9, Math.abs(o.hy)));
    const rot = (x0: THREE.Vector3, z0: THREE.Vector3, q: number, x1: THREE.Vector3, z1: THREE.Vector3) => {
      const c = Math.cos(q),
        s = Math.sin(q);
      x1.copy(x0).multiplyScalar(c).addScaledVector(z0, -s);
      z1.copy(z0).multiplyScalar(c).addScaledVector(x0, s);
    };
    const cx = new THREE.Vector3(),
      cz = new THREE.Vector3();
    rot(bx, bz, cyw, cx, cz);
    const C = new THREE.Vector3().copy(H).addScaledVector(by, 0.2 * k);
    this.put(o, CHEST, k, cx, by, cz, C);
    /* head: upright, whatever the back of the seat says */
    const ya = yw + o.hy,
      pi = o.hp + q_.nod + wv * 0.015 - (o.off > 0 && o.off < 1 ? Math.sin(o.off * PI) * 0.18 : 0);
    const nz = new THREE.Vector3(Math.sin(ya) * Math.cos(pi), Math.sin(pi), Math.cos(ya) * Math.cos(pi)),
      nx = new THREE.Vector3(Math.cos(ya), 0.035 * o.side + wx - q_.roll * 0.7, -Math.sin(ya)).normalize(),
      ny = new THREE.Vector3().crossVectors(nz, nx).normalize();
    nx.crossVectors(ny, nz);
    const N = new THREE.Vector3()
      .copy(C)
      .addScaledVector(by, 0.355 * k)
      .addScaledVector(cz, 0.01 * k);
    this.put(o, HEAD, k, nx, ny, nz, N);
    /* ---- hands */
    const S = (s: number, q: THREE.Vector3) =>
      q
        .copy(C)
        .addScaledVector(by, 0.275 * k)
        .addScaledVector(cx, s * 0.185 * k)
        .addScaledVector(cz, -0.01 * k);
    const hl = from(mix(a.hl, b.hl), new THREE.Vector3()),
      hr = from(mix(a.hr, b.hr), new THREE.Vector3());
    if (wk) {
      hl.addScaledVector(bz, -s1 * 0.16 * wk);
      hr.addScaledVector(bz, s1 * 0.16 * wk);
      hl.y += wk * 0.03;
      hr.y += wk * 0.03;
    }
    if (q_.hand > 0.01) {
      const to = A_.copy(N);
      if (q_.at === MOUTH)
        to.addScaledVector(nz, 0.125 * k)
          .addScaledVector(ny, 0.045 * k)
          .addScaledVector(nx, -0.015);
      else if (q_.at === AIR)
        to.addScaledVector(bz, 0.17)
          .addScaledVector(by, 0.2 * k)
          .addScaledVector(bx, -0.27);
      else
        to.addScaledVector(bz, 0.42)
          .addScaledVector(by, -0.36 * k)
          .addScaledVector(bx, -0.16);
      hr.lerp(to, smooth(0, 1, q_.hand));
    }
    const top = new THREE.Vector3().copy(N).addScaledVector(ny, 0.18 * k);
    /* ---- the hat: up with one hand, down into the lap */
    const f = o.off;
    let HX = nx,
      HY = ny,
      HZ = nz;
    const hatP = new THREE.Vector3().copy(top);
    if (f > 0) {
      const lap = from(new THREE.Vector3(0, lerp(0.7, 0.86 * k, u), lerp(0.36, 0.62, u)), new THREE.Vector3()),
        g1 = smooth(0, 0.34, f),
        g2 = smooth(0.34, 0.92, f);
      if (o.who.hat) {
        hatP.lerp(lap, g2);
        hatP.addScaledVector(bz, Math.sin(g2 * PI) * 0.16);
        hatP.y += Math.sin(g2 * PI) * 0.03;
        /* it lies in the lap with the crown up */
        HX = new THREE.Vector3().copy(nx).lerp(bx, g2).normalize();
        HY = new THREE.Vector3()
          .copy(ny)
          .lerp(new THREE.Vector3(bz.x * 0.35, 0.94, bz.z * 0.35), g2)
          .normalize();
        HZ = new THREE.Vector3().crossVectors(HX, HY).normalize();
        HX = new THREE.Vector3().crossVectors(HY, HZ).normalize();
        const br = A_.copy(hatP).addScaledVector(HX, -0.1).addScaledVector(HZ, 0.05);
        hr.lerp(br, g1);
        const bl = B_.copy(hatP).addScaledVector(HX, 0.1).addScaledVector(HZ, 0.04);
        hl.lerp(bl, smooth(0.6, 1, f));
      } else {
        /* no hat: one hand goes up to make sure */
        const br = A_.copy(top).addScaledVector(nx, -0.03).addScaledVector(ny, 0.02);
        hr.lerp(br, smooth(0, 0.35, f) * (1 - smooth(0.62, 1, f)));
      }
    }
    this.put(o, HAT, k, HX, HY, HZ, hatP);
    const sh = new THREE.Vector3(),
      pole = new THREE.Vector3();
    pole.copy(cz).multiplyScalar(-1).addScaledVector(cx, 0.34).addScaledVector(by, -0.6);
    this.limb(o, ARM, k, S(1, sh), hl, L_ARM * k, L_FORE * k + 0.05, pole, -1);
    pole.copy(cz).multiplyScalar(-1).addScaledVector(cx, -0.34).addScaledVector(by, -0.6);
    this.limb(o, ARM + 2, k, S(-1, sh), hr, L_ARM * k, L_FORE * k + 0.05, pole, -1);
    /* ---- feet. The bone ends where the sole is */
    const fl = from(mix(a.fl, b.fl), new THREE.Vector3()),
      fr = from(mix(a.fr, b.fr), new THREE.Vector3());
    if (wk) {
      fl.addScaledVector(bz, s1 * 0.2 * wk);
      fr.addScaledVector(bz, -s1 * 0.2 * wk);
      fl.y += Math.max(0, c1) * 0.085 * wk;
      fr.y += Math.max(0, -c1) * 0.085 * wk;
    }
    if (q_.feet > 0.01) {
      fl.y += 0.2 * q_.feet;
      fr.y += 0.2 * q_.feet;
      fl.addScaledVector(bz, 0.14 * q_.feet);
      fr.addScaledVector(bz, 0.14 * q_.feet);
    }
    const hj = (s: number, q: THREE.Vector3) =>
      q
        .copy(H)
        .addScaledVector(bx, s * 0.092 * k)
        .addScaledVector(by, -0.02 * k);
    fl.y += 0.012;
    fr.y += 0.012;
    pole
      .copy(bz)
      .addScaledVector(bx, 0.08)
      .setY(0.35 * (1 - u));
    this.limb(o, LEG, k, hj(1, sh), fl, L_THIGH * k, (L_SHIN + 0.085) * k, pole, 1);
    pole
      .copy(bz)
      .addScaledVector(bx, -0.08)
      .setY(0.35 * (1 - u));
    this.limb(o, LEG + 2, k, hj(-1, sh), fr, L_THIGH * k, (L_SHIN + 0.085) * k, pole, 1);
  }
}
