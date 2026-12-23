// What the picture houses show. Every picture is drawn in code, frame by frame, on one small canvas: `film(g, id, t, o)`.
// The canvas is the one film in the one projector, so both houses, the drive-in and any wall you like can show it at the same moment.
//
// The lost and the last thing they saw: first their own feet, walking (the picture is dark: go), then a light (it is bright: stand still).
import * as THREE from 'three';
import { canvas, clamp, lerp, PI, rng, smooth, TAU } from '../../core/util';
import { canvasTex } from '../../gfx/textures';
import { F, fit } from '../../kit/signs';
export const FW = 512,
  FH = 384;
type G = CanvasRenderingContext2D;
export type Drawn = (g: G, t: number, o: any) => void;
const bits = new Map<string, HTMLCanvasElement>();
/** something drawn once and used in every frame */
const once = (k: string, w: number, h: number, f: (g: G, w: number, h: number) => void) => {
  let c = bits.get(k);
  if (!c) {
    const [q, g] = canvas(w, h);
    f(g, w, h);
    bits.set(k, (c = q));
  }
  return c;
};
const flat = (g: G, c: string) => {
  g.fillStyle = c;
  g.fillRect(0, 0, FW, FH);
};
const down = (g: G, y0: number, y1: number, a: string, b: string) => {
  const q = g.createLinearGradient(0, y0, 0, y1);
  q.addColorStop(0, a);
  q.addColorStop(1, b);
  g.fillStyle = q;
  g.fillRect(0, y0, FW, y1 - y0);
};
const FALL = [0, 0.06, 0.14, 0.25, 0.4, 0.58, 0.78, 1].map((a) => [a, a === 1 ? 0 : Math.exp(-a * 4.6) - 0.01]);
const blob = (g: G, x: number, y: number, r: number, c: string, k = 1) => {
  const q = g.createRadialGradient(x, y, 0, x, y, r);
  for (const [a, b] of FALL) q.addColorStop(a, `rgba(${c},${k * b})`);
  g.fillStyle = q;
  g.fillRect(x - r, y - r, r * 2, r * 2);
};
const path = (g: G, p: number[][], close = true) => {
  g.beginPath();
  p.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
  if (close) g.closePath();
};
const WARM = '255,206,134',
  HOT = '255,240,212';
// ------------------------------------------------------------------ the last thing each of them saw
export interface Last {
  y: number;
  /** shoes, their two colours, and what the leg above them wears */
  s: 'boot' | 'rubber' | 'oxford' | 'heel' | 'slipper' | 'nurse' | 'sneaker' | 'moccasin' | 'bare' | 'western';
  c: string;
  /** laces, lining, stitching, paint on the toe. Somebody barefoot carries their boots: this is their colour */
  c2?: string;
  leg: string;
  hem?: string;
  on: 'road' | 'leaves' | 'planks' | 'shore' | 'grass' | 'gravel';
  /** whose light it was */
  l: 'porch' | 'lantern' | 'window' | 'street' | 'barn' | 'phone' | 'dock' | 'motel' | 'tent';
}
const L = (y: number, s: Last['s'], c: string, leg: string, on: Last['on'], l: Last['l'], c2?: string, hem?: string): Last => ({
    y,
    s,
    c,
    leg,
    on,
    l,
    c2,
    hem,
  }),
  STOCKING = '#b89a80';
/** One for each October. Shoes are how you can tell the years apart, and they are the shoes of the people in `src/play/finds/thirtysix.ts` */
export const LAST: Last[] = [
  L(1951, 'boot', '#2a1c14', '#3f382e', 'road', 'lantern'),
  L(1952, 'bare', '#d8a888', '#8c7a50', 'shore', 'lantern', '#5a3418'),
  L(1953, 'boot', '#3a2a1c', '#4a5a70', 'planks', 'window'),
  L(1954, 'oxford', '#2a1c14', STOCKING, 'road', 'porch', undefined, '#ece6d6'),
  L(1955, 'boot', '#4a2c1c', '#3c4c60', 'gravel', 'phone'),
  L(1956, 'oxford', '#3a3430', STOCKING, 'leaves', 'street', undefined, '#4a4a4c'),
  L(1957, 'oxford', '#6a4a34', STOCKING, 'road', 'window', undefined, '#8a7454'),
  L(1958, 'moccasin', '#5a3a20', '#4a4438', 'shore', 'window', '#d8c49a'),
  L(1959, 'rubber', '#4a4a34', '#5a5a3c', 'shore', 'dock'),
  L(1960, 'heel', '#4a3a34', STOCKING, 'leaves', 'window', undefined, '#5a4a3c'),
  L(1961, 'boot', '#4a3424', '#5a5044', 'planks', 'dock'),
  L(1962, 'oxford', '#efe8dc', STOCKING, 'road', 'porch', '#d8d0c0', '#e0a0a4'),
  L(1963, 'boot', '#5a3a24', '#3c5478', 'road', 'motel'),
  L(1964, 'boot', '#3a2618', '#6a6a4c', 'gravel', 'window'),
  L(1965, 'boot', '#5a3a24', '#8a7a5c', 'grass', 'barn', '#8a7a5a'),
  L(1966, 'oxford', '#1c1a18', '#2a2622', 'road', 'street'),
  L(1967, 'boot', '#1c1614', '#565c3e', 'road', 'porch'),
  L(1968, 'boot', '#3a2a22', STOCKING, 'leaves', 'barn', undefined, '#4a4450'),
  L(1969, 'oxford', '#3a2c20', '#4a6a84', 'road', 'window'),
  L(1970, 'boot', '#6a4428', '#8a7a54', 'road', 'tent', '#c8502f'),
  L(1971, 'heel', '#6a3a24', STOCKING, 'road', 'porch', undefined, '#c89a3c'),
  L(1972, 'boot', '#4a2c1c', '#3c4c60', 'gravel', 'motel'),
  L(1973, 'boot', '#7a4a2e', '#4a6488', 'leaves', 'porch'),
  L(1974, 'boot', '#6a4428', '#5a5448', 'gravel', 'street'),
  L(1975, 'boot', '#6a4428', '#6a6450', 'shore', 'lantern', '#c8502f'),
  L(1976, 'sneaker', '#8a7a5c', '#d8d0bc', 'grass', 'street', '#c8503a'),
  L(1977, 'western', '#f0eadc', STOCKING, 'planks', 'barn', '#c8a03a', '#a83a4c'),
  L(1978, 'sneaker', '#e8e2d2', '#c89a7a', 'road', 'street', '#e8c040'),
  L(1979, 'slipper', '#c88a94', STOCKING, 'grass', 'porch', '#f0dce0', '#d8b8c0'),
  L(1980, 'oxford', '#4a2c1c', '#a8946c', 'road', 'porch'),
  L(1981, 'western', '#6a3a20', '#34445c', 'gravel', 'motel', '#c89a5a'),
  L(1982, 'boot', '#3a2a1c', '#5a5044', 'shore', 'dock'),
  L(1983, 'heel', '#c4ccd4', '#7a4a2e', 'road', 'porch', undefined, '#c4ccd4'),
  L(1984, 'nurse', '#f0ece2', '#e8ecec', 'road', 'porch', '#cfc9ba', '#7a3f4c'),
  L(1985, 'bare', '#d8a888', '#4a6488', 'shore', 'tent', '#8a3a2c'),
];
export const lastOf = (y: number) => LAST.find((l) => l.y === y) || LAST[0];
// ------------------------------------------------------------------ feet
/* you are looking down at your own shoes: eye height, tilt, zoom, and where a spot on the ground lands in the picture */
const EH = 1.5,
  ST = 0.883,
  CT = 0.469,
  FO = 900,
  CY = -14;
const spot = (x: number, z: number, y = 0): [number, number, number] => {
  const d = (EH - y) * ST + z * CT,
    u = -(EH - y) * CT + z * ST;
  return [256 + (FO * x) / d, CY - (FO * u) / d, FO / d];
};
const GW = 512,
  GHT = 1024,
  /** metres that one ground picture is wide and long */
  GM = 1.7;
const ground = (k: Last['on']) =>
  once('gr' + k, GW, GHT, (g, w, h) => {
    const r = rng(k.length * 77 + k.charCodeAt(0));
    const wrap = (f: (dy: number) => void) => {
      for (const d of [-h, 0, h]) f(d);
    };
    const base = { road: '#2c3437', leaves: '#23292a', planks: '#1a2022', shore: '#2c3638', grass: '#1c2624', gravel: '#323a3a' }[k];
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    if (k === 'planks') {
      const n = 18;
      for (let i = 0; i < n; i++) {
        const y = (i * h) / n,
          v = r.r(0.75, 1.15);
        g.fillStyle = `rgb(${62 * v},${74 * v},${76 * v})`;
        g.fillRect(0, y + 2, w, h / n - 7);
        for (let q = 0; q < 26; q++) {
          g.fillStyle = r() < 0.5 ? 'rgba(10,16,18,.3)' : 'rgba(190,210,205,.10)';
          g.fillRect(r() * w, y + 3 + r() * (h / n - 12), r.r(30, 220), 1.4);
        }
        g.fillStyle = 'rgba(8,12,14,.8)';
        for (const x of [70, 440]) g.fillRect(x + r.r(-6, 6), y + h / n / 2 - 2, 5, 5);
      }
      return;
    }
    const n = { road: 5200, leaves: 700, shore: 520, grass: 5200, gravel: 2600 }[k];
    for (let i = 0; i < n; i++) {
      const x = r() * w,
        y = r() * h,
        v = r();
      if (k === 'road') {
        g.fillStyle = v < 0.5 ? 'rgba(8,12,13,.4)' : 'rgba(180,200,200,.16)';
        g.fillRect(x, y, r.r(1, 3), r.r(1, 3));
      } else if (k === 'grass') {
        g.strokeStyle = v < 0.45 ? 'rgba(8,14,14,.55)' : `rgba(${120 + v * 60},${150 + v * 40},${140 + v * 40},.24)`;
        g.lineWidth = 1.4;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + r.r(-9, 9), y - r.r(8, 26));
        g.stroke();
      } else if (k === 'leaves')
        wrap((d) => {
          g.save();
          g.translate(x, y + d);
          g.rotate(v * 9);
          const c = 46 + v * 76;
          g.fillStyle = `rgba(${c * 1.18},${c},${c * 0.84},.85)`;
          g.beginPath();
          g.ellipse(0, 0, 15 + v * 13, 8 + v * 5, 0, 0, TAU);
          g.fill();
          g.strokeStyle = 'rgba(8,12,12,.5)';
          g.beginPath();
          g.moveTo(-18, 0);
          g.lineTo(18, 0);
          g.stroke();
          g.restore();
        });
      else {
        const R = k === 'shore' ? r.r(9, 34) : r.r(3, 9),
          c = 40 + v * 70;
        wrap((d) => {
          g.fillStyle = 'rgba(6,10,11,.6)';
          g.beginPath();
          g.ellipse(x + 2, y + d + 4, R, R * 0.72, v * 3, 0, TAU);
          g.fill();
          g.fillStyle = `rgb(${c},${c * 1.1},${c * 1.1})`;
          g.beginPath();
          g.ellipse(x, y + d, R, R * 0.7, v * 3, 0, TAU);
          g.fill();
          g.fillStyle = 'rgba(200,220,216,.10)';
          g.beginPath();
          g.ellipse(x - R * 0.2, y + d - R * 0.22, R * 0.5, R * 0.3, v * 3, 0, TAU);
          g.fill();
        });
      }
    }
    if (k === 'road') {
      g.fillStyle = 'rgba(170,186,180,.34)';
      for (let i = 0; i < 2; i++) g.fillRect(w * 0.14, i * 512 + 60, 15, 300);
      g.strokeStyle = 'rgba(6,10,12,.7)';
      g.lineWidth = 3;
      g.beginPath();
      let x = 330;
      for (let y = 0; y <= h; y += 24) {
        x += r.r(-14, 14) + (330 - x) * 0.1;
        y ? g.lineTo(x, y) : g.moveTo(330, 0);
      }
      g.stroke();
    }
  });
/** a shoe seen from above, toe up; one unit is its length */
const shoe = (g: G, a0: Last, left: boolean) => {
  /* 1983: the other one is in the mud somewhere, and she has not noticed */
  const a: Last = a0.y === 1983 && !left ? { ...a0, s: 'bare', c: a0.leg } : a0,
    m = left ? -1 : 1,
    k = a.s,
    wide = k === 'heel' ? 0.145 : k === 'rubber' || k === 'boot' ? 0.21 : k === 'bare' ? 0.18 : 0.185;
  g.save();
  g.scale(m, 1);
  const last = (gr: number) => {
    const w = wide + gr,
      toe = k === 'heel' || k === 'western' ? 0.045 : 0.12;
    g.beginPath();
    g.moveTo(0.01, -0.54 - gr);
    g.bezierCurveTo(toe + 0.02 + gr, -0.55 - gr, w + 0.03, -0.4, w, -0.18);
    g.bezierCurveTo(w - 0.02, 0.02, w * 0.72, 0.16, w * 0.74, 0.32);
    g.bezierCurveTo(w * 0.74, 0.46 + gr, -w * 0.72, 0.46 + gr, -w * 0.74, 0.32);
    g.bezierCurveTo(-w * 0.72, 0.12, -w * 0.96, 0.02, -w * 0.98, -0.2);
    g.bezierCurveTo(-w, -0.42, -toe - gr, -0.55 - gr, 0.01, -0.54 - gr);
    g.closePath();
  };
  /* sole */
  last(0.022);
  g.fillStyle = k === 'sneaker' || k === 'nurse' ? '#c4c8c0' : k === 'bare' ? 'rgba(0,0,0,0)' : '#0c0f10';
  g.fill();
  last(0);
  const q = g.createLinearGradient(-wide, -0.5, wide, 0.4);
  q.addColorStop(0, tone(a.c, 1.28));
  q.addColorStop(0.55, tone(a.c, 0.92));
  q.addColorStop(1, tone(a.c, 0.5));
  g.fillStyle = q;
  g.fill();
  g.save();
  last(0);
  g.clip();
  const c2 = a.c2 || '#1a1613';
  if (k === 'sneaker') {
    g.fillStyle = '#d8d8cc';
    g.fillRect(-0.3, -0.6, 0.6, 0.15);
    g.fillStyle = tone(c2, 1);
    if (a.y === 1976) {
      /* he painted signs, and here he shows it */
      const r = rng(left ? 5 : 9);
      for (let i = 0; i < 17; i++) {
        g.fillStyle = tone(r.pick([c2, '#3f6a78', '#d8a03c', '#efe6d0']), 1.15);
        g.beginPath();
        g.ellipse(r.r(-0.16, 0.16), r.r(-0.5, 0.3), r.r(0.006, 0.03), r.r(0.006, 0.024), r() * 3, 0, TAU);
        g.fill();
      }
    } else for (const y of [-0.02, 0.06]) g.fillRect(0.09, y, 0.2, 0.035);
  }
  if (k === 'oxford' || k === 'boot') {
    g.fillStyle = tone(k === 'oxford' && a.c2 ? a.c2 : a.c, 0.72);
    g.fillRect(-0.3, -0.6, 0.6, 0.2);
    if (k === 'oxford' && a.c2) g.fillRect(-0.3, 0.12, 0.6, 0.4);
  }
  if (k === 'slipper') {
    g.strokeStyle = tone(c2, 1);
    g.lineWidth = 0.018;
    for (let i = -4; i < 5; i++) {
      g.beginPath();
      g.moveTo(-0.3, i * 0.09 - 0.2);
      g.lineTo(0.3, i * 0.09 - 0.2);
      g.moveTo(i * 0.06, -0.6);
      g.lineTo(i * 0.06, 0.1);
      g.stroke();
    }
  }
  if (k === 'moccasin') {
    g.strokeStyle = tone(c2, 1);
    g.lineWidth = 0.022;
    g.setLineDash([0.03, 0.026]);
    g.beginPath();
    g.ellipse(0, -0.2, 0.1, 0.22, 0, PI, TAU);
    g.stroke();
    g.setLineDash([]);
  }
  if (k === 'western') {
    g.strokeStyle = tone(c2, 1);
    g.lineWidth = 0.014;
    for (const d of [0.05, 0.09, 0.13]) {
      g.beginPath();
      g.moveTo(-d, 0);
      g.quadraticCurveTo(0, -0.5 - d, d, 0);
      g.stroke();
    }
  }
  if (k === 'bare') {
    g.strokeStyle = 'rgba(60,30,20,.45)';
    g.lineWidth = 0.012;
    for (const x of [-0.045, 0.02, 0.07, 0.11]) {
      g.beginPath();
      g.moveTo(x, -0.56);
      g.lineTo(x * 0.9, -0.43);
      g.stroke();
    }
    g.fillStyle = 'rgba(255,236,226,.5)';
    for (const [x, y, w] of [
      [-0.085, -0.5, 0.032],
      [-0.012, -0.515, 0.02],
      [0.045, -0.5, 0.018],
      [0.09, -0.475, 0.015],
      [0.13, -0.445, 0.013],
    ]) {
      g.beginPath();
      g.ellipse(x, y, w, w * 0.8, 0, 0, TAU);
      g.fill();
    }
  }
  g.restore();
  /* the opening, and the laces over the tongue */
  const throat = k === 'heel' ? [0, 0.0, 0.1, 0.34] : k === 'bare' ? null : [0, 0.17, 0.105, 0.2];
  if (throat) {
    g.fillStyle = k === 'heel' ? tone(a.leg, 0.95) : '#0c0e0f';
    g.beginPath();
    g.ellipse(throat[0], throat[1], throat[2], throat[3], 0, 0, TAU);
    g.fill();
  }
  if (k === 'boot' || k === 'oxford' || k === 'nurse' || k === 'sneaker') {
    g.fillStyle = tone(a.c, 0.6);
    g.fillRect(-0.05, -0.3, 0.1, 0.36);
    g.strokeStyle = k === 'boot' ? tone(c2, 1.1) : k === 'oxford' ? '#0f0c0a' : '#f4f2e8';
    g.lineWidth = 0.024;
    /* 1962: one lace has come undone. She was carrying four plates */
    const undone = a.y === 1962 && !left;
    if (undone) {
      g.beginPath();
      g.moveTo(-0.05, -0.02);
      g.bezierCurveTo(-0.22, 0.02, -0.3, -0.16, -0.36, 0.02);
      g.moveTo(0.05, -0.02);
      g.bezierCurveTo(0.2, 0.06, 0.24, -0.1, 0.33, -0.03);
      g.stroke();
    }
    for (let i = 0; i < (undone ? 2 : 4); i++) {
      const y = -0.27 + i * 0.085;
      g.beginPath();
      g.moveTo(-0.085, y);
      g.lineTo(0.085, y + 0.045);
      g.moveTo(0.085, y);
      g.lineTo(-0.085, y + 0.045);
      g.stroke();
    }
  }
  g.restore();
};
const tallOf = (a: Last) => a.s === 'rubber' || (a.s === 'western' && !!a.hem);
const tone = (c: string, k: number) => {
  /* old stock: colours have gone, mostly */
  const n = parseInt(c.slice(1), 16),
    r = n >> 16,
    g = (n >> 8) & 255,
    b = n & 255,
    l = r * 0.3 + g * 0.6 + b * 0.1;
  const q = (v: number, t: number) => Math.round(clamp(lerp(l * t, v, 0.42) * k * 0.78, 0, 255));
  return `rgb(${q(r, 0.92)},${q(g, 1.03)},${q(b, 1.05)})`;
};
/** your own feet, walking. o.y = the year; o.d = how long this shot is; o.wet = seconds at the end in which there is water */
const feet: Drawn = (g, t, o) => {
  const a: Last = o.last || lastOf(o.y || 1952),
    d = o.d ?? 6,
    pr = clamp(t / d),
    step = 1.08,
    v = o.v ?? 0.62,
    wet = smooth(d - (o.wet ?? 1.5), d - 0.3, t),
    s = t * v,
    G0 = ground(a.on);
  flat(g, '#0a1012');
  /* the ground goes by underneath */
  const N = 30;
  for (let i = 0; i < N; i++) {
    const y0 = (i * FH) / N,
      y1 = ((i + 1) * FH) / N,
      zOf = (sy: number) => {
        const q = (CY - sy) / FO;
        return (EH * (q * ST + CT)) / (ST - q * CT);
      },
      za = zOf(y0),
      zb = zOf(y1),
      dm = EH * ST + ((za + zb) / 2) * CT,
      wm = (FW * dm) / FO;
    let v0 = (((s + za) / (GM * 2)) % 1) * GHT;
    const hh = Math.max(1, ((za - zb) / (GM * 2)) * GHT);
    v0 = GHT - v0;
    const sx = ((GM - wm) / 2 / GM) * GW,
      sw = (wm / GM) * GW;
    let sy = v0 % GHT;
    if (sy + hh > GHT) sy -= GHT;
    g.drawImage(G0, sx, Math.max(0, sy), sw, hh, 0, y0, FW, y1 - y0 + 1);
  }
  if (wet > 0) {
    /* and at the end of every one of them there is water */
    const e = lerp(-30, FH + 60, wet);
    const q = g.createLinearGradient(0, e - 90, 0, e);
    q.addColorStop(0, 'rgba(10,26,34,.94)');
    q.addColorStop(1, 'rgba(14,34,42,.0)');
    g.fillStyle = 'rgba(10,26,34,.94)';
    if (e > 90) g.fillRect(0, 0, FW, e - 90);
    g.fillStyle = q;
    g.fillRect(0, e - 90, FW, 90);
    g.strokeStyle = 'rgba(210,226,220,.34)';
    g.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      const y = e - 50 - i * 46;
      if (y < -10) break;
      g.beginPath();
      for (let x = 0; x <= FW; x += 32) g.lineTo(x, y + 6 * Math.sin(x * 0.02 + i * 2 + t * 2.2));
      g.stroke();
    }
  }
  /* feet */
  const ph = (s / step) % 1;
  const foot = (left: boolean) => {
    const p = (ph + (left ? 0 : 0.5)) % 1,
      down_ = 0.62,
      stance = p < down_;
    const z = stance ? lerp(0.6, -0.08, p / down_) : lerp(-0.08, 0.6, smooth(0, 1, (p - down_) / (1 - down_))),
      up = stance ? 0 : Math.sin(((p - down_) / (1 - down_)) * PI) * 0.12,
      x = (left ? -1 : 1) * 0.095;
    return { z, up, x, left, p };
  };
  const fs = [foot(true), foot(false)].sort((p, q) => q.z - p.z);
  for (const f of fs) {
    const [sx, sy, k] = spot(f.x, f.z, f.up),
      [gx, gy] = spot(f.x, f.z, 0),
      len = 0.285 * k;
    g.fillStyle = `rgba(2,5,6,${0.5 - f.up * 2.4})`;
    g.beginPath();
    g.ellipse(gx + 6, gy + 10, 0.075 * k * (1 + f.up * 2), len * 0.46, 0, 0, TAU);
    g.fill();
    if (wet > 0.5 && f.up < 0.03) {
      g.strokeStyle = 'rgba(214,232,226,.5)';
      g.lineWidth = 2;
      for (let i = 1; i < 4; i++) {
        g.beginPath();
        g.ellipse(gx, gy, (0.07 + i * 0.05 + 0.03 * Math.sin(t * 6)) * k, (0.12 + i * 0.05) * k, 0, 0, TAU);
        g.stroke();
      }
    }
    g.save();
    g.translate(sx, sy);
    g.rotate((f.left ? -1 : 1) * 0.09);
    g.scale(len, len * 0.86);
    shoe(g, a, f.left);
    g.restore();
    /* and the leg that comes down to it from under your own coat */
    const thin = (a.s === 'heel' || !!a.hem || a.y === 1978) && !tallOf(a),
      tall = tallOf(a),
      lc = tall ? a.c : a.leg,
      A = spot(f.x, f.z - 0.075, f.up + 0.1),
      K = spot(f.x * 0.95, f.z * 0.55 - 0.05, 0.5 + f.up * 0.5),
      H = spot(f.x * 0.9, -0.06, 0.86),
      ra = (thin ? 0.034 : tall ? 0.058 : 0.062) * A[2],
      rk = (thin ? 0.05 : 0.074) * K[2],
      rh = 0.08 * H[2];
    const q = g.createLinearGradient(K[0] - rk, 0, K[0] + rk, 0);
    q.addColorStop(0, tone(lc, 0.72));
    q.addColorStop(0.4, tone(lc, 1.12));
    q.addColorStop(1, tone(lc, 0.36));
    g.fillStyle = q;
    g.beginPath();
    g.moveTo(A[0] - ra, A[1]);
    g.quadraticCurveTo(K[0] - rk, K[1], H[0] - rh, H[1]);
    g.lineTo(H[0] + rh, H[1]);
    g.quadraticCurveTo(K[0] + rk, K[1], A[0] + ra, A[1]);
    g.fill();
    if (!thin) {
      /* the end of a trouser leg, or the top of a boot, from above */
      g.fillStyle = tone(lc, 0.95);
      g.beginPath();
      g.ellipse(A[0], A[1], ra, ra * 0.5, 0, 0, TAU);
      g.fill();
      g.strokeStyle = 'rgba(4,7,8,.5)';
      g.lineWidth = 3;
      g.beginPath();
      g.ellipse(A[0], A[1] + 2, ra, ra * 0.5, 0, PI, TAU);
      g.stroke();
    }
  }
  if (a.s === 'bare' && a.c2) {
    /* they have taken their boots off, so that they do not get wet, and carry them by the laces */
    const w1 = Math.sin(ph * TAU + 0.6);
    for (const [q, dx, rot] of [
      [0, 0, 0.5],
      [1, 58, 0.95],
    ]) {
      const x = 62 + dx + w1 * 7 * (q ? 1.3 : 1),
        y = 316 - dx * 0.22 + Math.cos(ph * TAU * 2) * 3;
      g.strokeStyle = tone('#d8ccb0', 0.9);
      g.lineWidth = 2.6;
      g.beginPath();
      g.moveTo(30, FH + 10);
      g.quadraticCurveTo(x - 26, y + 40, x, y + 10);
      g.stroke();
      g.fillStyle = 'rgba(2,5,6,.4)';
      g.beginPath();
      g.ellipse(x + 12, y + 16, 38, 74, rot, 0, TAU);
      g.fill();
      g.save();
      g.translate(x, y);
      g.rotate(rot + w1 * 0.07);
      g.scale(150, 132);
      shoe(g, { ...a, s: 'boot', c: a.c2, c2: '#d8ccb0' }, !q);
      g.restore();
    }
  }
  if (a.hem) {
    /* your coat, and the way it swings */
    const sw = Math.sin(ph * TAU),
      e = spot(0, 0.2, 0.52)[1] + 8 * Math.abs(sw);
    g.beginPath();
    g.moveTo(-30, FH + 40);
    g.bezierCurveTo(40, e + 70, 130, e + 8 - sw * 14, 256, e);
    g.bezierCurveTo(382, e + 8 + sw * 14, 472, e + 70, FW + 30, FH + 40);
    const q = g.createLinearGradient(0, e, 0, FH + 30);
    q.addColorStop(0, tone(a.hem, 1.25));
    q.addColorStop(0.16, tone(a.hem, 0.95));
    q.addColorStop(1, tone(a.hem, 0.45));
    g.fillStyle = q;
    g.fill();
    g.strokeStyle = 'rgba(4,6,8,.34)';
    g.lineWidth = 7;
    for (const x of [90, 176, 250, 330, 420]) {
      g.beginPath();
      g.moveTo(x, e + 20 + Math.abs(x - 256) * 0.26);
      g.quadraticCurveTo(x + sw * 16, FH - 30, 256 + (x - 256) * 1.24, FH + 30);
      g.stroke();
    }
  }
  /* it is not dark ahead */
  const k = (o.glow ?? 0.55) * (0.25 + 0.75 * pr * pr);
  g.globalCompositeOperation = 'lighter';
  const q = g.createRadialGradient(256, -170, 60, 256, -170, 470);
  q.addColorStop(0, `rgba(${WARM},${k})`);
  q.addColorStop(0.6, `rgba(${WARM},${k * 0.28})`);
  q.addColorStop(1, `rgba(${WARM},0)`);
  g.fillStyle = q;
  g.fillRect(0, 0, FW, FH);
  g.globalCompositeOperation = 'source-over';
  const vg = g.createRadialGradient(256, 200, 150, 256, 200, 360);
  vg.addColorStop(0, 'rgba(4,8,10,0)');
  vg.addColorStop(1, 'rgba(4,8,10,.85)');
  g.fillStyle = vg;
  g.fillRect(0, 0, FW, FH);
};
// ------------------------------------------------------------------ lights
const night = (g: G, hz: number, r0 = 0, a = '#0d171d', b = '#31474d') => {
  down(g, 0, hz, a, b);
  const s = once('stars', FW, 220, (q, w, h) => {
    const r = rng(12);
    for (let i = 0; i < 130; i++) {
      q.fillStyle = `rgba(220,232,230,${r.r(0.1, 0.6)})`;
      q.fillRect(r() * w, r() * h, 1.6, 1.6);
    }
  });
  g.drawImage(s, r0 % 20, 0);
};
const trees = (seed: number) =>
  once('tr' + seed, 1024, 200, (g, w, h) => {
    const r = rng(seed);
    g.fillStyle = '#0a1214';
    g.fillRect(0, h - 26, w, 26);
    for (let i = 0; i < 90; i++) {
      const x = r() * w,
        H = r.r(50, 170),
        W = H * r.r(0.16, 0.24);
      g.fillStyle = r() < 0.5 ? '#0a1214' : '#0e181a';
      for (let k = 0; k < 6; k++) {
        const y = h - 10 - (H * k) / 6.4,
          q = W * (1 - k / 6.6);
        path(g, [
          [x - q, y],
          [x + q, y],
          [x, y - H / 3.4],
        ]);
        g.fill();
      }
    }
  });
/* what the light hangs on. drawn round (0,0) = the lamp itself, one unit = a metre */
const holders: Record<Last['l'], (g: G, k: number) => void> = {
  porch: (g) => {
    g.fillStyle = '#4d5f5a';
    g.fillRect(-2.6, -1.4, 5.2, 3.9);
    g.strokeStyle = 'rgba(12,20,20,.5)';
    g.lineWidth = 0.03;
    for (let i = 0; i < 17; i++) {
      g.beginPath();
      g.moveTo(-2.6, -1.3 + i * 0.22);
      g.lineTo(2.6, -1.3 + i * 0.22);
      g.stroke();
    }
    g.fillStyle = '#18242a';
    path(g, [
      [-3.1, -1.25],
      [3.1, -1.25],
      [2.7, -2],
      [-2.7, -2],
    ]);
    g.fill();
    g.fillStyle = '#c4c8b8';
    g.fillRect(-1.32, -0.42, 1.1, 2.35);
    g.fillStyle = '#3a6866';
    g.fillRect(-1.22, -0.32, 0.9, 2.25);
    g.fillStyle = '#2c5452';
    for (const y of [0.0, 0.95]) for (const x of [-1.12, -0.72]) g.fillRect(x, y, 0.3, 0.75);
    g.fillStyle = '#d8c89a';
    g.beginPath();
    g.arc(-0.42, 0.85, 0.045, 0, TAU);
    g.fill();
    /* the lamp hangs to the right of the door, the number is on the left: as at home */
    g.fillStyle = '#23302e';
    g.fillRect(-1.86, 0.13, 0.36, 0.2);
    g.fillStyle = '#e8d8a8';
    g.font = '800 .17px Overpass';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('114', -1.68, 0.24);
    g.textBaseline = 'alphabetic';
    g.fillStyle = '#d4d2c2';
    for (const x of [-2.35, -1.62, 0.12, 2.35]) g.fillRect(x - 0.05, -1.25, 0.1, 3.2);
    for (const [x, w] of [
      [-2.35, 0.73],
      [0.12, 2.23],
    ]) {
      g.fillRect(x, 1.18, w, 0.06);
      g.fillRect(x, 1.8, w, 0.05);
      for (let i = 1; i < w / 0.15; i++) g.fillRect(x + i * 0.15, 1.2, 0.035, 0.62);
    }
    g.fillStyle = '#2c3a3a';
    g.fillRect(-2.9, 1.93, 5.8, 0.16);
    g.fillStyle = '#7d8478';
    for (let i = 0; i < 3; i++) g.fillRect(-1.5 - i * 0.05, 2.0 + i * 0.16, 1.5 + i * 0.1, 0.08);
  },
  lantern: (g) => {
    g.fillStyle = '#0b1315';
    g.fillRect(-0.55, -0.7, 0.12, 3.1);
    g.fillRect(-0.55, -0.7, 0.62, 0.08);
    g.strokeStyle = '#0b1315';
    g.lineWidth = 0.03;
    g.beginPath();
    g.arc(0, -0.28, 0.18, PI, TAU);
    g.stroke();
    g.fillRect(-0.13, -0.25, 0.26, 0.08);
    g.fillRect(-0.15, 0.17, 0.3, 0.1);
    g.fillRect(-0.13, -0.2, 0.02, 0.4);
    g.fillRect(0.11, -0.2, 0.02, 0.4);
  },
  window: (g) => {
    g.fillStyle = '#121c1d';
    g.fillRect(-2.6, -1.1, 5.4, 3.3);
    g.strokeStyle = 'rgba(70,90,88,.4)';
    g.lineWidth = 0.04;
    for (let i = 0; i < 9; i++) {
      g.beginPath();
      g.moveTo(-2.6, -0.9 + i * 0.36);
      g.lineTo(2.8, -0.9 + i * 0.36);
      g.stroke();
    }
    g.fillStyle = '#0a1012';
    path(g, [
      [-3, -1.05],
      [3.2, -1.05],
      [0.2, -2.6],
    ]);
    g.fill();
    g.fillRect(1.9, -2.7, 0.4, 1.2);
    g.fillStyle = '#e8b86a';
    g.fillRect(-0.55, -0.5, 1.1, 1.0);
    g.fillStyle = '#0a1012';
    g.fillRect(-0.03, -0.5, 0.06, 1);
    g.fillRect(-0.55, -0.04, 1.1, 0.06);
  },
  street: (g) => {
    g.fillStyle = '#0b1315';
    g.fillRect(-0.98, -0.32, 0.12, 4.2);
    g.fillRect(-0.98, -0.32, 0.9, 0.08);
    path(g, [
      [-0.34, -0.02],
      [0.34, -0.02],
      [0.12, -0.26],
      [-0.12, -0.26],
    ]);
    g.fill();
  },
  barn: (g) => {
    g.fillStyle = '#152021';
    path(g, [
      [-3, 2.4],
      [3, 2.4],
      [3, -0.9],
      [1.9, -2.2],
      [0, -2.9],
      [-1.9, -2.2],
      [-3, -0.9],
    ]);
    g.fill();
    g.strokeStyle = '#5e706c';
    g.lineWidth = 0.07;
    g.strokeRect(-1.15, 0.3, 2.3, 2.1);
    g.beginPath();
    g.moveTo(-1.15, 0.3);
    g.lineTo(0, 2.4);
    g.lineTo(0, 0.3);
    g.lineTo(-1.15, 2.4);
    g.moveTo(1.15, 0.3);
    g.lineTo(0, 2.4);
    g.moveTo(0, 0.3);
    g.lineTo(1.15, 2.4);
    g.stroke();
    g.fillStyle = '#0a1012';
    g.fillRect(-0.3, -0.26, 0.6, 0.09);
  },
  phone: (g) => {
    g.fillStyle = 'rgba(232,206,150,.34)';
    g.fillRect(-0.5, -0.1, 1, 2.2);
    g.fillStyle = '#0c1416';
    for (const x of [-0.55, 0.47]) g.fillRect(x, -0.35, 0.08, 2.6);
    g.fillRect(-0.6, -0.42, 1.2, 0.2);
    g.fillRect(-0.55, 1.35, 1.1, 0.06);
    g.fillRect(-0.12, 0.42, 0.3, 0.5);
    g.strokeStyle = '#0c1416';
    g.lineWidth = 0.03;
    g.beginPath();
    g.moveTo(0.02, 0.9);
    g.quadraticCurveTo(0.34, 1.7, 0.1, 1.72);
    g.stroke();
  },
  dock: (g) => {
    g.fillStyle = '#0c1517';
    path(g, [
      [-3.4, 2.2],
      [3.4, 2.2],
      [0.9, 1.0],
      [-0.9, 1.0],
    ]);
    g.fill();
    g.fillRect(-0.06, -0.1, 0.12, 1.4);
    g.fillRect(-0.95, 0.4, 0.1, 0.9);
    g.fillRect(0.85, 0.4, 0.1, 0.9);
    g.fillRect(-0.15, -0.28, 0.3, 0.07);
  },
  motel: (g) => {
    g.fillStyle = '#1a2626';
    g.fillRect(-4, -0.9, 8, 3.1);
    g.fillStyle = '#0b1214';
    g.fillRect(-4.4, -1.15, 8.8, 0.3);
    for (const x of [-3.2, 1.9]) {
      g.fillStyle = '#0e1718';
      g.fillRect(x, 0, 1.3, 1);
    }
    g.fillStyle = '#5c3b34';
    g.fillRect(0.25, -0.1, 0.95, 2.2);
    g.fillStyle = '#d8d0b0';
    g.font = '800 .34px Overpass';
    g.textAlign = 'center';
    g.fillText('6', 0.72, 0.42);
  },
  tent: (g) => {
    const q = g.createRadialGradient(0, 0, 0.1, 0, 0.3, 1.9);
    q.addColorStop(0, '#ffd490');
    q.addColorStop(1, '#4a3a26');
    g.fillStyle = q;
    path(g, [
      [-1.9, 1.5],
      [1.9, 1.5],
      [0, -1.2],
    ]);
    g.fill();
    g.strokeStyle = '#0c1416';
    g.lineWidth = 0.05;
    g.beginPath();
    g.moveTo(0, -1.35);
    g.lineTo(0, 1.5);
    g.moveTo(0, -1.2);
    g.lineTo(-2.9, 1.6);
    g.moveTo(0, -1.2);
    g.lineTo(2.9, 1.6);
    g.stroke();
  },
};
/** the light itself, and you are walking to it. o.y = the year, o.d = seconds, o.near = how close it gets (1) */
const light: Drawn = (g, t, o) => {
  const a: Last = o.last || lastOf(o.y || 1952),
    d = o.d ?? 5,
    p = clamp(t / d),
    e = p * p,
    bob = Math.sin(t * 3.6) * 3.4,
    sw = Math.sin(t * 1.8) * 5,
    hz = 214 + bob,
    m = lerp(40, 150, e * (o.near ?? 1)),
    x = 256 + sw * 0.6,
    y = hz - lerp(62, 84, e);
  night(g, hz, a.y % 20, '#1c323c', '#5b7f86');
  g.drawImage(trees(a.y % 7), (a.y * 37) % 400, 0, 624, 200, 0, hz - 78 - e * 26, FW, 104 + e * 26);
  if (a.l === 'dock') {
    down(g, hz, FH, '#1c3038', '#0a1418');
    g.fillStyle = `rgba(${WARM},.5)`;
    for (let i = 0; i < 16; i++) {
      const w = lerp(8, 58, i / 16) * (0.6 + 0.4 * Math.sin(t * 4 + i * 1.7));
      g.fillRect(x - w / 2, hz + 8 + i * 10, w, 3);
    }
  } else {
    down(g, hz, FH, '#17211f', '#0b1212');
    path(g, [
      [x - 10, hz],
      [x + 10, hz],
      [FW * 0.92, FH],
      [FW * 0.08, FH],
    ]);
    g.fillStyle = '#26312f';
    g.fill();
  }
  g.save();
  g.translate(x, y);
  g.scale(m, m);
  holders[a.l](g, m);
  g.restore();
  /* there is something behind it. there always was */
  if (p > 0.93 && o.tall !== false) {
    g.fillStyle = 'rgba(4,8,9,.55)';
    const w = m * 0.2;
    path(g, [
      [x - w * 0.5, y],
      [x + w * 0.5, y],
      [x + w * 1.5, FH],
      [x - w * 1.5, FH],
    ]);
    g.fill();
  }
  g.globalCompositeOperation = 'lighter';
  g.fillStyle = `rgba(${WARM},${0.05 + 0.22 * p})`;
  g.fillRect(0, 0, FW, FH);
  blob(g, x, y, lerp(520, 800, e), WARM, 1);
  blob(g, x, y, lerp(150, 280, e), HOT, 1);
  if (p > 0.5) {
    g.fillStyle = `rgba(${HOT},${smooth(0.5, 1, p) * 0.55})`;
    g.fillRect(0, 0, FW, FH);
  }
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.arc(x, y, m * 0.13 + e * 6, 0, TAU);
  g.fill();
};
// ------------------------------------------------------------------ a car, parked very neatly
const plateNo = 'NRS 034';
const carBack = (g: G, o: { lamps: number; stop: number; rev: number; open: number }) => {
  /* the back of a small station wagon, a metre a unit, wheels on y = 0 */
  g.fillStyle = 'rgba(2,5,6,.55)';
  g.beginPath();
  g.ellipse(0, 0.02, 1.05, 0.12, 0, 0, TAU);
  g.fill();
  g.fillStyle = '#0a0d0e';
  for (const x of [-0.72, 0.5]) g.fillRect(x, -0.34, 0.22, 0.36);
  const q = g.createLinearGradient(0, -1.4, 0, -0.2);
  q.addColorStop(0, '#4d6168');
  q.addColorStop(0.5, '#6f858a');
  q.addColorStop(1, '#2c3a3e');
  g.fillStyle = q;
  g.beginPath();
  g.moveTo(-0.86, -0.28);
  g.lineTo(-0.88, -0.82);
  g.quadraticCurveTo(-0.84, -0.95, -0.74, -1.0);
  g.lineTo(-0.62, -1.38);
  g.quadraticCurveTo(-0.58, -1.46, -0.48, -1.46);
  g.lineTo(0.48, -1.46);
  g.quadraticCurveTo(0.58, -1.46, 0.62, -1.38);
  g.lineTo(0.74, -1.0);
  g.quadraticCurveTo(0.84, -0.95, 0.88, -0.82);
  g.lineTo(0.86, -0.28);
  g.closePath();
  g.fill();
  g.fillStyle = o.lamps > 0.1 ? '#26343a' : '#141d20';
  path(g, [
    [-0.6, -1.0],
    [0.6, -1.0],
    [0.5, -1.38],
    [-0.5, -1.38],
  ]);
  g.fill();
  if (o.open > 0) {
    /* the little lamp inside, while the door is open */
    g.fillStyle = `rgba(${WARM},${0.55 * o.open})`;
    g.fill();
  }
  g.fillStyle = '#aab6b2';
  g.fillRect(-0.88, -0.42, 1.76, 0.1);
  g.fillStyle = '#e8e6d6';
  g.fillRect(-0.24, -0.72, 0.48, 0.18);
  g.fillStyle = '#23302f';
  g.font = '800 .13px Overpass';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(plateNo, 0, -0.625);
  for (const s of [-1, 1]) {
    const v = 60 + 90 * o.lamps + 105 * o.stop;
    g.fillStyle = `rgb(${v * 1.0},${v * 0.42},${v * 0.36})`;
    g.fillRect(s * 0.74 - 0.12, -0.78, 0.24, 0.2);
    if (o.rev > 0) {
      g.fillStyle = `rgba(245,248,240,${o.rev})`;
      g.fillRect(s * 0.74 - 0.12, -0.56, 0.24, 0.08);
    }
  }
};
/** 1984. She parks it as if somebody were going to look. o.d = 17 seconds, and its beats are in here */
const car: Drawn = (g, t) => {
  const hz = 176;
  night(g, hz);
  g.drawImage(trees(3), 60, 0, 700, 200, 0, hz - 62, FW, 84);
  down(g, hz, FH, '#2a444c', '#12232a');
  /* the lake, and the light that is standing on it */
  const on = smooth(7.6, 9.2, t),
    lx = 352,
    ly = 142,
    k = 11.5;
  g.fillStyle = 'rgba(190,210,206,.16)';
  for (let i = 0; i < 26; i++) g.fillRect((i * 83 + Math.sin(t + i) * 8) % FW, hz + 5 + ((i * 31) % 88), 30 + (i % 5) * 9, 1.6);
  if (on > 0) {
    g.save();
    g.globalAlpha = on;
    g.translate(lx, ly);
    g.scale(k, k);
    holders.porch(g, k);
    g.restore();
    g.globalAlpha = 1;
    g.fillStyle = `rgba(${WARM},${0.5 * on})`;
    for (let i = 0; i < 13; i++) {
      const w = lerp(9, 34, i / 13) * (0.6 + 0.4 * Math.sin(t * 3 + i * 1.9));
      g.fillRect(lx - w / 2, hz + 5 + i * 7, w, 2.4);
    }
    g.globalCompositeOperation = 'lighter';
    blob(g, lx, ly, 120, WARM, 0.9 * on);
    blob(g, lx, ly, 26, HOT, on);
    g.globalCompositeOperation = 'source-over';
  }
  /* the end of the road: two white posts */
  path(g, [
    [70, FH],
    [470, FH],
    [330, 262],
    [170, 262],
  ]);
  g.fillStyle = '#39474a';
  g.fill();
  g.fillStyle = '#1c2a2c';
  g.fillRect(0, 258, 172, 8);
  g.fillRect(330, 258, 190, 8);
  for (const x of [150, 350]) {
    g.fillStyle = '#d4dad2';
    g.fillRect(x - 6, 226, 12, 46);
    g.fillStyle = '#2a3436';
    g.fillRect(x - 6, 236, 12, 8);
  }
  /* in, a little crooked; back; straight; there */
  const keys = [
    [0, -170, 420, 2.4, 0.3],
    [2.0, 205, 306, 1.0, 0.16],
    [2.7, 214, 300, 0.96, 0.15],
    [3.9, 232, 322, 1.1, 0.05],
    [4.6, 238, 324, 1.12, 0.0],
    [5.9, 250, 298, 0.98, 0],
    [99, 250, 298, 0.98, 0],
  ];
  let i = 0;
  while (t > keys[i + 1][0]) i++;
  const A = keys[i],
    B = keys[i + 1],
    q = smooth(0, 1, (t - A[0]) / (B[0] - A[0])),
    cx = lerp(A[1], B[1], q),
    cy = lerp(A[2], B[2], q),
    cs = lerp(A[3], B[3], q) * 74,
    rot = lerp(A[4], B[4], q);
  const lamps = t < 6.9 ? 1 : 0,
    stop = (t > 1.7 && t < 2.8) || (t > 3.7 && t < 4.7) || (t > 5.6 && t < 6.5) ? 1 : 0,
    rev = t > 2.7 && t < 4.4 ? 1 : 0,
    door = t > 7.6 && t < 9.6 ? 1 : 0;
  if (lamps) {
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = 'rgba(226,232,214,.20)';
    path(g, [
      [cx - cs * 0.8, cy - cs * 0.5],
      [cx + cs * 0.8, cy - cs * 0.5],
      [cx + cs * 2.2 + rot * 300, hz + 6],
      [cx - cs * 2.2 + rot * 300, hz + 6],
    ]);
    g.fill();
    blob(g, cx + rot * 240, hz + 20, 190, '226,234,216', 0.55);
    g.globalCompositeOperation = 'source-over';
  }
  /* herself. She looks at how it stands, tries the door, and goes. She is not in a hurry */
  const her = (x: number, y: number, h: number, back: boolean) => {
    const s = h / 1.7,
      st = Math.sin(t * 7.4);
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    g.fillStyle = 'rgba(2,5,6,.5)';
    g.beginPath();
    g.ellipse(0, 0, 0.3, 0.06, 0, 0, TAU);
    g.fill();
    g.fillStyle = '#c8c2b2';
    g.fillRect(-0.11, -0.42, 0.08, 0.42 - (back ? Math.max(0, st) * 0.06 : 0));
    g.fillRect(0.03, -0.42, 0.08, 0.42 - (back ? Math.max(0, -st) * 0.06 : 0));
    g.fillStyle = '#f2f0e6';
    g.fillRect(-0.13, -0.07, 0.11, 0.07);
    g.fillRect(0.03, -0.07, 0.11, 0.07);
    const cq = g.createLinearGradient(-0.25, 0, 0.25, 0);
    cq.addColorStop(0, '#4a2c36');
    cq.addColorStop(1, on > 0.5 ? '#9a5f60' : '#5f3a46');
    g.fillStyle = cq;
    path(g, [
      [-0.2, -1.36],
      [0.2, -1.36],
      [0.27, -0.4],
      [-0.27, -0.4],
    ]);
    g.fill();
    g.fillStyle = '#c89a3a';
    g.fillRect(-0.13, -1.42, 0.26, 0.09);
    g.fillStyle = '#5a3a26';
    g.beginPath();
    g.ellipse(0, -1.55, 0.13, 0.16, 0, 0, TAU);
    g.fill();
    g.fillRect(-0.14, -1.56, 0.28, 0.2);
    g.restore();
  };
  g.save();
  g.translate(cx, cy);
  g.rotate(rot * 0.12);
  g.transform(1, rot * 0.18, 0, 1, 0, 0);
  g.scale(cs, cs);
  carBack(g, { lamps, stop, rev, open: door });
  g.restore();
  if (t > 8 && t < 11.4) her(lerp(170, 164, smooth(9.8, 11, t)), 308, 128, false);
  else if (t >= 11.4) {
    const p = smooth(11.4, 17, t);
    her(lerp(166, lx - 8, p), lerp(308, hz + 12, Math.pow(p, 0.62)), lerp(128, 22, Math.pow(p, 0.55)), true);
  }
  if (stop) {
    g.globalCompositeOperation = 'lighter';
    for (const s of [-1, 1]) blob(g, cx + s * cs * 0.74, cy - cs * 0.68, 66, '220,90,70', 0.5);
    g.globalCompositeOperation = 'source-over';
  }
};
/** a porch just like theirs: you are nine, it is yours, and it cannot be there */
const porch: Drawn = (g, t, o) => {
  const d = o.d ?? 6,
    p = clamp(t / d),
    m = lerp(62, 128, p * p),
    bob = Math.sin(t * 3.4) * 2.5;
  down(g, 0, FH, '#0c161b', '#22363d');
  g.save();
  g.translate(300 + (1 - p) * 10, 128 + bob);
  g.scale(m, m);
  holders.porch(g, m);
  /* a stick, two pairs of small boots, and the mat */
  g.strokeStyle = '#c8a062';
  g.lineWidth = 0.055;
  g.beginPath();
  g.moveTo(-1.42, 0.5);
  g.lineTo(-1.5, 1.86);
  g.lineTo(-1.76, 1.9);
  g.stroke();
  g.fillStyle = '#2f5a4a';
  g.fillRect(-0.12, 1.62, 0.13, 0.3);
  g.fillRect(-0.12, 1.82, 0.24, 0.1);
  g.fillStyle = '#8a7a5a';
  g.fillRect(-1.25, 1.95, 1.0, 0.07);
  g.restore();
  g.globalCompositeOperation = 'lighter';
  blob(g, 300 + (1 - p) * 10, 128 + bob, lerp(260, 620, p), WARM, 0.9);
  blob(g, 300 + (1 - p) * 10, 128 + bob, lerp(60, 170, p), HOT, 1);
  if (p > 0.7) {
    g.fillStyle = `rgba(${HOT},${smooth(0.7, 1, p) * 0.7})`;
    g.fillRect(0, 0, FW, FH);
  }
  g.globalCompositeOperation = 'source-over';
};
// ------------------------------------------------------------------ how a film begins
const fish = (g: G, x: number, y: number, s: number) => {
  g.beginPath();
  g.ellipse(x, y, s, s * 0.46, 0, 0, TAU);
  g.fill();
  path(g, [
    [x - s * 0.8, y],
    [x - s * 1.45, y - s * 0.45],
    [x - s * 1.45, y + s * 0.45],
  ]);
  g.fill();
};
/** five fish, four geese, three potatoes, two mittens and a moth: Marisol drew it when she was six, and it has been in front of every film since */
const leader: Drawn = (g, t) => {
  flat(g, '#d8d2b8');
  const n = clamp(5 - Math.floor(t), 1, 5),
    f = t % 1,
    c = '#2a2620';
  g.strokeStyle = 'rgba(42,38,32,.28)';
  g.lineWidth = 3;
  for (const r of [118, 158]) {
    g.beginPath();
    g.arc(256, 192, r, 0, TAU);
    g.stroke();
  }
  g.fillStyle = 'rgba(42,38,32,.17)';
  g.beginPath();
  g.moveTo(256, 192);
  g.arc(256, 192, 330, -PI / 2, -PI / 2 + f * TAU);
  g.fill();
  g.fillStyle = c;
  fit(g, String(n), 256, 176, 200, 150, F.mk);
  g.fillStyle = { 5: '#3a6a70', 4: '#8a8478', 3: '#9a6a34', 2: '#a8402c', 1: '#5a4a2c' }[n]!;
  for (let i = 0; i < n; i++) {
    const x = 256 + (i - (n - 1) / 2) * 58,
      y = 296 + (i % 2) * 8;
    if (n === 5) fish(g, x, y, 19);
    else if (n === 4) {
      g.beginPath();
      g.ellipse(x, y + 4, 20, 12, 0, 0, TAU);
      g.fill();
      g.fillRect(x + 11, y - 24, 6, 28);
      g.beginPath();
      g.ellipse(x + 17, y - 25, 9, 6, 0, 0, TAU);
      g.fill();
    } else if (n === 3) {
      g.beginPath();
      g.ellipse(x, y, 23, 17, 0.5, 0, TAU);
      g.fill();
    } else if (n === 2) {
      g.beginPath();
      g.roundRect(x - 14, y - 26, 28, 44, 13);
      g.fill();
      g.beginPath();
      g.ellipse(x + (i ? -17 : 17), y, 7, 14, i ? 0.6 : -0.6, 0, TAU);
      g.fill();
    } else moth(g, x, y, 34, 0.9, '#5a4a2c', 1);
  }
};
/** the lake keeps its own count, scratched into the film with a nail. o.n = how far it has got, o.half = the next one is being started */
const count: Drawn = (g, t, o) => {
  down(g, 0, FH, '#1a2a2f', '#0e191d');
  const n = Math.min(o.n ?? 36, Math.floor(t / (o.each ?? 0.16)) + 1),
    r = rng(36);
  g.lineCap = 'round';
  const stroke = (x0: number, y0: number, x1: number, y1: number, k = 1) => {
    g.strokeStyle = 'rgba(236,244,236,.92)';
    g.lineWidth = 4.4;
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(lerp(x0, x1, k), lerp(y0, y1, k));
    g.stroke();
    g.strokeStyle = 'rgba(160,220,214,.25)';
    g.lineWidth = 10;
    g.stroke();
  };
  const place = (i: number) => {
    const q = Math.floor(i / 5),
      c = q % 4,
      l = Math.floor(q / 4);
    return [70 + c * 102 + (i % 5) * 15, 112 + l * 94];
  };
  for (let i = 0; i < n; i++) {
    const [x, y] = place(i),
      j = r.r(-3, 3),
      w = r.r(-4, 4);
    if (i % 5 === 4) stroke(x - 70, y + 42 + j, x - 2, y + 8 + w);
    else stroke(x + j, y, x + w, y + 54);
  }
  if (o.half && n >= (o.n ?? 36)) {
    const [x, y] = place(n),
      k = clamp((t - n * (o.each ?? 0.16) - 0.8) / 1.6);
    if (k > 0) stroke(x, y + 22, x + 2, y + 54, k * 0.6);
  }
  g.lineCap = 'butt';
};
// ------------------------------------------------------------------ Old Marrow, 1951, in colour
const person = (
  g: G,
  x: number,
  y: number,
  h: number,
  c: { coat: string; hat?: string; skirt?: boolean; hair?: string; skin?: string },
  up = 0,
  st = 0,
) => {
  const s = h / 1.7;
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.fillStyle = 'rgba(40,30,16,.28)';
  g.beginPath();
  g.ellipse(0.25, 0.01, 0.42, 0.06, 0, 0, TAU);
  g.fill();
  g.fillStyle = c.skirt ? '#c8a68a' : '#4a4438';
  g.fillRect(-0.12, -0.75, 0.1, 0.75 - Math.max(0, st) * 0.09);
  g.fillRect(0.02, -0.75, 0.1, 0.75 - Math.max(0, -st) * 0.09);
  g.fillStyle = c.coat;
  path(g, [
    [-0.2, -1.4],
    [0.2, -1.4],
    [c.skirt ? 0.3 : 0.23, c.skirt ? -0.45 : -0.66],
    [c.skirt ? -0.3 : -0.23, c.skirt ? -0.45 : -0.66],
  ]);
  g.fill();
  g.strokeStyle = c.coat;
  g.lineWidth = 0.13;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(-0.19, -1.32);
  g.lineTo(-0.28, -0.82);
  g.stroke();
  const w = Math.sin(st * 3) * 0.14 * up,
    hx = lerp(0.28, 0.42 + w, up),
    hy = lerp(-0.82, -1.88, up);
  g.beginPath();
  g.moveTo(0.19, -1.32);
  g.lineTo(lerp(0.26, 0.42, up), lerp(-1.05, -1.4, up));
  g.lineTo(hx, hy);
  g.stroke();
  g.fillStyle = c.skin || '#e6b896';
  g.beginPath();
  g.arc(hx, hy - 0.04, 0.07, 0, TAU);
  g.fill();
  g.beginPath();
  g.ellipse(0, -1.56, 0.125, 0.155, 0, 0, TAU);
  g.fill();
  g.fillStyle = c.hair || '#4a3020';
  g.beginPath();
  g.ellipse(0, -1.62, 0.14, 0.12, 0, PI, TAU);
  g.fill();
  if (c.hat) {
    g.fillStyle = c.hat;
    g.fillRect(-0.21, -1.68, 0.42, 0.04);
    g.fillRect(-0.12, -1.82, 0.24, 0.15);
  }
  g.fillStyle = '#2a1c14';
  g.fillRect(-0.055, -1.57, 0.026, 0.026);
  g.fillRect(0.03, -1.57, 0.026, 0.026);
  g.lineCap = 'butt';
  g.restore();
};
const hills = (g: G, y: number) => {
  down(g, 0, y, '#a8c4c8', '#ecdcb4');
  for (const [c, h, f, k] of [
    ['#9aa88a', 74, 0.011, 1],
    ['#a8743a', 52, 0.017, 3],
    ['#7f6a34', 34, 0.026, 5],
  ] as [string, number, number, number][]) {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(0, y);
    for (let x = 0; x <= FW; x += 16) g.lineTo(x, y - h * (0.6 + 0.4 * Math.sin(x * f + k)));
    g.lineTo(FW, y);
    g.fill();
  }
};
const houseAt = (g: G, x: number, y: number, s: number, c: string, roof: string) => {
  g.fillStyle = c;
  g.fillRect(x, y - 58 * s, 84 * s, 58 * s);
  g.fillStyle = roof;
  path(g, [
    [x - 8 * s, y - 56 * s],
    [x + 92 * s, y - 56 * s],
    [x + 42 * s, y - 100 * s],
  ]);
  g.fill();
  g.fillStyle = '#4a4438';
  g.fillRect(x + 36 * s, y - 30 * s, 14 * s, 30 * s);
  g.fillStyle = '#e8dcae';
  g.fillRect(x + 10 * s, y - 40 * s, 14 * s, 16 * s);
  g.fillRect(x + 60 * s, y - 40 * s, 14 * s, 16 * s);
};
const kirk = (g: G, x: number, y: number, s: number) => {
  g.fillStyle = '#efe8d6';
  g.fillRect(x - 40 * s, y - 70 * s, 80 * s, 70 * s);
  g.fillRect(x - 15 * s, y - 132 * s, 30 * s, 80 * s);
  g.fillStyle = '#5a5648';
  path(g, [
    [x - 46 * s, y - 68 * s],
    [x + 46 * s, y - 68 * s],
    [x, y - 98 * s],
  ]);
  g.fill();
  path(g, [
    [x - 19 * s, y - 130 * s],
    [x + 19 * s, y - 130 * s],
    [x, y - 182 * s],
  ]);
  g.fill();
  g.fillStyle = '#3a3628';
  g.fillRect(x - 7 * s, y - 122 * s, 14 * s, 18 * s);
  g.fillRect(x - 11 * s, y - 34 * s, 22 * s, 34 * s);
};
/** Somebody's camera, September 1951. Two reels: `half: 'a'` stops as the man at the church door begins to lift his hand;
 *  `half: 'b'` begins with the hand already in the air. Without `half` you see both, and what it was he was waving at. */
const HOME_A = 17;
export const HOME = 34;
const home: Drawn = (g, t0, o) => {
  const t = o.half === 'b' ? HOME_A + (t0 % (HOME - HOME_A)) : o.half === 'a' ? t0 % HOME_A : t0 % HOME;
  if (t < 5.5) {
    /* the street, from the back of something slow */
    const p = t / 5.5,
      y = 260;
    hills(g, y - 40);
    down(g, y - 40, FH, '#b8a878', '#8a7a52');
    kirk(g, 262 - p * 26, y - 22, 0.62 + p * 0.1);
    houseAt(g, 40 - p * 60, y + 2, 1.2 + p * 0.2, '#d8c49a', '#7a4a34');
    houseAt(g, 368 + p * 54, y + 2, 1.2 + p * 0.2, '#a8b8a4', '#5a4a3c');
    path(g, [
      [240, y - 24],
      [284, y - 24],
      [470, FH],
      [30, FH],
    ]);
    g.fillStyle = '#cbb88c';
    g.fill();
    person(g, 150 - p * 40, 330, 118, { coat: '#6a7a8a', skirt: true, hat: '#8c3a2c' }, smooth(1, 1.6, t), t * 3);
    person(g, 112 - p * 40, 334, 74, { coat: '#c89a3a', hair: '#c79f5c' }, smooth(1.4, 1.9, t), t * 4);
    person(g, 390 + p * 40, 322, 122, { coat: '#5c4a3a', hat: '#4a4036' }, smooth(2.2, 2.8, t), t * 2.4);
  } else if (t < 11) {
    /* everybody is carrying something */
    const q = t - 5.5,
      y = 286;
    hills(g, 196);
    down(g, 196, FH, '#b0a070', '#8a7a4e');
    houseAt(g, 330, 236, 1.5, '#c8b088', '#6a4434');
    for (let i = 0; i < 6; i++) {
      const x = -70 + q * 64 + i * 88 - (i % 2) * 16,
        c = ['#6a7a5a', '#8c4a3a', '#4a5a6a', '#a8844a', '#5c4a5a', '#4a4a3c'][i];
      person(
        g,
        x,
        y + (i % 2) * 16,
        i === 3 ? 82 : 122,
        { coat: c, hat: i % 3 === 0 ? '#4a4036' : undefined, skirt: i % 3 === 1 },
        0,
        Math.sin(q * 6 + i) * 1.2,
      );
      /* two picture house seats, carried by the arms: every family took its own */
      if (i < 5 && i !== 3) {
        g.save();
        g.translate(x + 2, y - 120 + (i % 2) * 16);
        g.fillStyle = '#7a2430';
        g.fillRect(-26, -34, 24, 32);
        g.fillRect(2, -34, 24, 32);
        g.fillStyle = '#5a1a24';
        g.fillRect(-27, -4, 54, 9);
        g.fillStyle = '#3a2a1c';
        for (const v of [-29, -2, 25]) g.fillRect(v, -20, 4, 32);
        g.restore();
      } else if (i === 3) {
        g.fillStyle = '#c8a86a';
        g.beginPath();
        g.ellipse(x, y - 90, 15, 11, 0, 0, TAU);
        g.fill();
      }
    }
  } else if (t < 23) {
    /* the church door. He has seen the camera */
    const y = 306,
      up = smooth(15.9, 17.1, t),
      z = 1.75;
    down(g, 0, y, '#9cbcc4', '#e4d8b4');
    g.fillStyle = '#efe8d6';
    g.fillRect(70, 0, 372, y);
    g.strokeStyle = 'rgba(120,110,90,.28)';
    g.lineWidth = 2;
    for (let i = 0; i < 20; i++) {
      g.beginPath();
      g.moveTo(70, i * 16);
      g.lineTo(442, i * 16);
      g.stroke();
    }
    g.fillStyle = '#3a3226';
    g.fillRect(196, 96, 120, y - 96);
    g.beginPath();
    g.ellipse(256, 98, 60, 44, 0, PI, TAU);
    g.fill();
    down(g, y, FH, '#a8986a', '#7a6a44');
    g.fillStyle = '#b8ac90';
    g.fillRect(160, y - 4, 192, 16);
    g.strokeStyle = '#c8b888';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(288, 60);
    g.quadraticCurveTo(292, 190, 286 + Math.sin(t * 1.4) * 5, 262);
    g.stroke();
    person(g, 252, y + 4, 128 * z * 0.92, { coat: '#54506a', hat: '#3f3a34' }, up, t > 17.1 ? t * 2.3 : 0);
    if (t > 19.4) {
      /* and here is who it was for */
      const p = smooth(19.4, 21.6, t);
      person(g, lerp(500, 318, p), y + 34, 132, { coat: '#3f6a7a', skirt: true, hair: '#2a1e18' }, p, t * (p < 1 ? 8 : 2.6));
    }
  } else if (t < 28.5) {
    /* the whole valley, turning slowly, with a town in it */
    const p = (t - 23) / 5.5;
    g.save();
    g.translate(-p * 60, 0);
    g.scale(1.14, 1);
    hills(g, 190);
    down(g, 190, FH, '#a08c50', '#6f6a3a');
    g.strokeStyle = '#9ac0c4';
    g.lineWidth = 13;
    g.beginPath();
    g.moveTo(-20, 226);
    g.bezierCurveTo(140, 200, 250, 300, 560, 252);
    g.stroke();
    const r = rng(9);
    for (let i = 0; i < 15; i++)
      houseAt(g, 40 + r() * 400, 238 + r() * 74, 0.3 + r() * 0.12, r.pick(['#d8c49a', '#a8b8a4', '#c89a7a', '#efe8d6']), '#6a4a38');
    kirk(g, 268, 262, 0.42);
    g.restore();
  } else {
    /* she turns round, and round, and the picture runs out while she is still turning */
    const q = t - 28.5,
      y = 316;
    hills(g, 206);
    down(g, 206, FH, '#b8a26a', '#8a7a48');
    const turn = Math.cos(q * 4.6);
    g.save();
    g.translate(256, y);
    g.scale(Math.max(0.3, Math.abs(turn)), 1);
    person(g, 0, 0, 176, { coat: '#3f6a7a', skirt: true, hair: '#2a1e18' }, 0.55, q * 3);
    g.restore();
    if (q > 4.4) {
      g.fillStyle = `rgba(255,252,240,${smooth(4.4, 5.3, q)})`;
      g.fillRect(0, 0, FW, FH);
    }
  }
  /* the colours of a film that has been in a drawer since */
  g.fillStyle = 'rgba(214,140,60,.17)';
  g.fillRect(0, 0, FW, FH);
};
// ------------------------------------------------------------------ slides
/** a courtesy slide: painted card, one line, perhaps a second one. For the full box see the slide game in src/play/mini/ */
export function slide(text: string, sub = '', o: { bg?: string; fg?: string; art?: (g: G, w: number, h: number) => void; hand?: boolean } = {}) {
  const [c, g] = canvas(FW, FH),
    fg = o.fg || '#f6ecd0';
  if (o.hand) {
    /* clear glass and a grease pencil */
    flat(g, '#fff4da');
    g.fillStyle = 'rgba(210,190,150,.35)';
    for (let i = 0; i < 40; i++) g.fillRect((i * 97) % FW, (i * 53) % FH, 2, 2);
    g.save();
    g.translate(256, 196);
    g.rotate(-0.045);
    g.fillStyle = o.fg || '#7a1f1a';
    const l = text.split('\n');
    l.forEach((s, i) => fit(g, s, 0, (i - (l.length - 1) / 2) * 112, 440, 104, F.mk));
    g.restore();
    return c;
  }
  flat(g, o.bg || '#1f4a50');
  o.art?.(g, FW, FH);
  g.strokeStyle = fg;
  g.lineWidth = 3;
  g.strokeRect(22, 22, FW - 44, FH - 44);
  g.lineWidth = 1.5;
  g.strokeRect(30, 30, FW - 60, FH - 60);
  g.fillStyle = fg;
  const l = text.split('\n'),
    y0 = sub ? 172 : 194;
  l.forEach((s, i) => fit(g, s, 256, y0 + (i - (l.length - 1) / 2) * 62, 410, 56, F.cap));
  if (sub) fit(g, sub, 256, 290, 380, 27, F.ov, 700);
  return c;
}
/** put a picture in the way the holder shows it when the slide went in wrong */
export const upsideDown = (p: HTMLCanvasElement) => {
  const [c, g] = canvas(FW, FH);
  g.translate(FW, FH);
  g.scale(-1, -1);
  g.drawImage(p, 0, 0, FW, FH);
  return c;
};
// ------------------------------------------------------------------ what gets between the lamp and the lens
const wing = (c: string) =>
  once('wing' + c, 160, 220, (g, w, h) => {
    /* the root is at the left edge, a third of the way down */
    const f = (x: number, y: number) => [x * w, y * h];
    const shape = (pts: number[][]) => {
      g.beginPath();
      const p = pts.map(([x, y]) => f(x, y));
      g.moveTo(p[0][0], p[0][1]);
      for (let i = 1; i < p.length; i += 3) g.bezierCurveTo(p[i][0], p[i][1], p[i + 1][0], p[i + 1][1], p[i + 2][0], p[i + 2][1]);
      g.closePath();
    };
    const hind = [
        [0, 0.42],
        [0.5, 0.4],
        [0.82, 0.62],
        [0.62, 0.86],
        [0.4, 1.0],
        [0.08, 0.86],
        [0, 0.6],
      ],
      fore = [
        [0, 0.3],
        [0.3, 0.02],
        [0.8, 0.0],
        [0.98, 0.1],
        [1.0, 0.3],
        [0.7, 0.56],
        [0, 0.52],
      ];
    for (const [p, k] of [
      [hind, 0.62],
      [fore, 0.8],
    ] as [number[][], number][]) {
      shape(p);
      g.save();
      g.clip();
      g.globalAlpha = k;
      g.fillStyle = c;
      g.fillRect(0, 0, w, h);
      g.globalAlpha = 0.5;
      g.strokeStyle = 'rgba(20,10,4,.8)';
      g.lineWidth = 2;
      for (let i = 0; i < 8; i++) {
        g.beginPath();
        g.moveTo(0, h * 0.42);
        g.lineTo(w * 1.1, h * (i * 0.15 - 0.06));
        g.stroke();
      }
      g.lineWidth = 9;
      g.globalAlpha = 0.55;
      shape(p);
      g.stroke();
      g.restore();
    }
    g.fillStyle = 'rgba(16,8,4,.85)';
    g.beginPath();
    g.arc(w * 0.6, h * 0.25, 15, 0, TAU);
    g.fill();
    g.fillStyle = 'rgba(255,220,160,.8)';
    g.beginPath();
    g.arc(w * 0.6, h * 0.25, 6, 0, TAU);
    g.fill();
  });
function moth(g: G, x: number, y: number, s: number, open: number, c = '#3a2412', a = 1, rot = 0) {
  const W = wing(c);
  g.save();
  g.globalAlpha *= a;
  g.translate(x, y);
  g.rotate(rot);
  g.scale(s / 100, s / 100);
  for (const m of [1, -1]) {
    g.save();
    g.scale(m * Math.max(0.08, open), 1);
    g.drawImage(W, 2, -74);
    g.restore();
  }
  g.fillStyle = 'rgba(14,8,4,.94)';
  g.beginPath();
  g.ellipse(0, 8, 9, 40, 0, 0, TAU);
  g.fill();
  g.beginPath();
  g.arc(0, -36, 9, 0, TAU);
  g.fill();
  g.strokeStyle = 'rgba(14,8,4,.9)';
  g.lineWidth = 2.4;
  for (const m of [1, -1]) {
    g.beginPath();
    g.moveTo(m * 3, -42);
    g.quadraticCurveTo(m * 14, -70, m * 34, -78);
    g.stroke();
  }
  g.restore();
}
/**
 * Somebody's hand in the gate, as big as a house. It has a plaster on the thumb. `pat`: it comes down to where the head of a small boy is, if there is one
 * standing in the middle of the stage, and goes over his hair
 */
const hand = (g: G, k: number, t: number, pat = 0) => {
  const p = smooth(0, 1, pat),
    x = lerp(760, 430, smooth(0, 1, k)) + p * Math.sin(t * 1.5) * 20,
    y = 214 + Math.sin(t * 2.1) * 4 * (1 - p) + p * (30 + Math.cos(t * 3) * 3.5),
    sh = Math.sin(t * 9) * 1.6 * (1 - 0.6 * p);
  g.save();
  g.translate(x + sh, y);
  g.rotate(-0.06 - 0.05 * p);
  g.lineCap = g.lineJoin = 'round';
  /* fingers point to the left; each a bent line */
  const fingers = [
    [[-20, -92], [-140, -128], [-236, -118], 47],
    [[-28, -40], [-168, -62], [-282, -50], 50],
    [[-26, 14], [-160, 14], [-268, 22], 48],
    [[-14, 66], [-122, 84], [-206, 88], 42],
  ] as [number[], number[], number[], number][];
  const thumb = [
    [40, -128],
    [-52, -192],
    [-138, -184],
  ];
  const all = (grow: number, st: string) => {
    g.strokeStyle = g.fillStyle = st;
    for (const [a, b, c, w] of fingers) {
      g.lineWidth = w + grow;
      g.beginPath();
      g.moveTo(a[0], a[1]);
      g.quadraticCurveTo(b[0], b[1], c[0], c[1]);
      g.stroke();
    }
    g.lineWidth = 58 + grow;
    g.beginPath();
    g.moveTo(thumb[0][0], thumb[0][1]);
    g.quadraticCurveTo(thumb[1][0], thumb[1][1], thumb[2][0], thumb[2][1]);
    g.stroke();
    g.beginPath();
    g.roundRect(-70 - grow / 2, -146 - grow / 2, 200 + grow, 262 + grow, 74);
    g.fill();
    g.fillRect(90, -96 - grow / 2, 330, 180 + grow);
  };
  all(26, 'rgba(150,44,20,.20)');
  all(12, 'rgba(96,26,14,.55)');
  all(0, '#190b07');
  /* the light comes through the edges of it */
  g.globalCompositeOperation = 'lighter';
  all(-22, 'rgba(26,8,4,.6)');
  g.globalCompositeOperation = 'source-over';
  /* plaster */
  g.save();
  g.translate(-84, -186);
  g.rotate(0.16);
  g.fillStyle = '#c08e62';
  g.beginPath();
  g.roundRect(-26, -33, 52, 66, 8);
  g.fill();
  g.fillStyle = '#d9ab7c';
  g.fillRect(-15, -31, 30, 62);
  g.fillStyle = 'rgba(70,34,14,.6)';
  for (let i = 0; i < 3; i++) for (let j = 0; j < 6; j++) g.fillRect(-10 + i * 9, -25 + j * 10, 2.6, 2.6);
  g.restore();
  g.restore();
};
/* a row of people sitting in front of the picture. hats: how far each has come off, 0..1 */
const HATS = ['felt', 'none', 'knit', 'feather', 'felt', 'flaps', 'scarf', 'none', 'hard', 'knit', 'feather'] as const;
const heads = (g: G, k: number, hats: number, t: number) => {
  const n = HATS.length;
  g.fillStyle = g.strokeStyle = 'rgba(5,9,10,.94)';
  for (let i = 0; i < n; i++) {
    const x = 26 + (i * (FW - 40)) / (n - 1) + Math.sin(i * 7) * 7,
      h = hats * n * 0.62 - i * 0.62,
      off = clamp(h),
      s = 1 + 0.12 * Math.sin(i * 3.1),
      y = FH + 34 - k * (66 + 9 * Math.sin(i * 5.3)) + Math.sin(t * 0.8 + i) * 1.2;
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    g.beginPath();
    g.ellipse(0, 0, 21, 26, 0, 0, TAU);
    g.fill();
    g.beginPath();
    g.roundRect(-46, 22, 92, 90, 28);
    g.fill();
    if (off > 0.02 && i % 3) {
      /* what was under it */
      g.beginPath();
      g.ellipse(-3, -18, 14, 10 + 4 * Math.sin(i), 0.3, 0, TAU);
      g.fill();
    }
    g.translate(off * 14, off < 1 ? -off * 62 + off * off * 170 : 400);
    g.rotate(off * 0.5);
    const H = HATS[i];
    if (H === 'felt' || H === 'feather') {
      g.beginPath();
      g.ellipse(0, -14, 38, 7, 0, 0, TAU);
      g.fill();
      g.beginPath();
      g.moveTo(-23, -14);
      g.quadraticCurveTo(-24, -44, -9, -41);
      g.quadraticCurveTo(0, -36, 9, -41);
      g.quadraticCurveTo(24, -44, 23, -14);
      g.fill();
      if (H === 'feather') {
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(16, -18);
        g.quadraticCurveTo(22, -54, 45, -66);
        g.stroke();
      }
    } else if (H === 'knit') {
      g.beginPath();
      g.ellipse(0, -10, 25, 24, 0, PI, TAU);
      g.fill();
      g.beginPath();
      g.arc(0, -39, 9, 0, TAU);
      g.fill();
    } else if (H === 'flaps') {
      g.beginPath();
      g.ellipse(0, -10, 26, 21, 0, PI, TAU);
      g.fill();
      g.fillRect(-29, -14, 9, 32);
      g.fillRect(20, -14, 9, 32);
    } else if (H === 'hard') {
      g.beginPath();
      g.ellipse(0, -8, 27, 25, 0, PI, TAU);
      g.fill();
      g.fillRect(-34, -11, 68, 5);
    } else if (H === 'scarf') {
      g.beginPath();
      g.ellipse(0, -3, 25, 28, 0, PI * 0.9, TAU * 1.05);
      g.fill();
    }
    g.restore();
  }
};
// ------------------------------------------------------------------ The Tenant of Pier Nine (1950), last reel
/* He has gills, he pays in fish, and she has been knocking since reel two. Our print stops before this; the reel has been lying in the wrong booth */
const KNOCKS = [0.9, 1.25, 1.6, 4.1, 4.45, 7.0];
const rap = (t: number) => KNOCKS.reduce((a, k) => a + (t >= k && t < k + 0.18 ? Math.sin((t - k) * 58) * (1 - (t - k) / 0.18) : 0), 0);
/** a hand with something between the fingers. Wrist at 0,0, fingers to the right; one unit is a pixel; grip 0..1 */
const webbed = (g: G, grip: number, a: string, b: string, c: string) => {
  const tip = (i: number): [number, number, number, number] => {
    const y = -27 + i * 17,
      L = [58, 68, 65, 50][i];
    return [40 + L * 0.5, y - 4 + grip * 5, 40 + L * (1 - 0.42 * grip), y - (1 - grip) * (6 - i * 5) + grip * 24];
  };
  /* what is between them */
  g.fillStyle = c;
  g.beginPath();
  g.moveTo(30, -30);
  for (let i = 0; i < 4; i++) {
    const q = tip(i),
      n = i < 3 ? tip(i + 1) : null;
    g.lineTo(q[2] - 6, q[3]);
    if (n) g.quadraticCurveTo((q[0] + n[0]) / 2 + 9, (q[1] + n[1]) / 2, n[2] - 6, n[3]);
  }
  g.lineTo(30, 30);
  g.fill();
  g.lineCap = g.lineJoin = 'round';
  for (const [w, col, o] of [
    [18, a, 1.5],
    [13, b, -1.5],
  ] as const) {
    g.strokeStyle = col;
    g.lineWidth = w;
    for (let i = 0; i < 4; i++) {
      const q = tip(i);
      g.beginPath();
      g.moveTo(32, -22 + i * 14 + o);
      g.quadraticCurveTo(q[0], q[1] + o, q[2], q[3] + o);
      g.stroke();
    }
    g.beginPath();
    g.moveTo(10, 24 + o);
    g.quadraticCurveTo(34, 46 + o, 54 - grip * 6, 40 - grip * 14 + o);
    g.stroke();
  }
  const q = g.createLinearGradient(0, -36, 0, 34);
  q.addColorStop(0, b);
  q.addColorStop(1, a);
  g.fillStyle = q;
  g.beginPath();
  g.moveTo(-26, -20);
  g.bezierCurveTo(0, -36, 30, -38, 44, -28);
  g.lineTo(46, 28);
  g.bezierCurveTo(20, 40, -4, 34, -26, 22);
  g.fill();
  /* scales, but only a few, and he is shy about them */
  g.strokeStyle = 'rgba(8,16,18,.34)';
  g.lineWidth = 1.6;
  for (let r = 0; r < 3; r++)
    for (let i = 0; i < 3 - (r % 2); i++) {
      g.beginPath();
      g.arc(-6 + r * 11, -14 + i * 13 + (r % 2) * 6, 7, -1.1, 1.1);
      g.stroke();
    }
};
const tenant: Drawn = (g, t) => {
  if (t < 9.4) {
    /* ---- inside, and dark. The other side of a door */
    const j = rap(t) * 2.6,
      turn = smooth(7.7, 8.9, t);
    flat(g, '#090f11');
    g.save();
    g.translate(j, 0);
    for (let i = 0; i < 6; i++) {
      const x = 54 + i * 82,
        q = g.createLinearGradient(x, 0, x + 80, 0);
      q.addColorStop(0, '#182628');
      q.addColorStop(0.5, '#243638');
      q.addColorStop(1, '#121c1e');
      g.fillStyle = q;
      g.fillRect(x, 0, 79, FH - 24);
    }
    const r = rng(9);
    for (let i = 0; i < 90; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(4,8,9,.35)' : 'rgba(150,178,172,.07)';
      g.fillRect(56 + r() * 480, r() * 330, 1.6, r.r(20, 130));
    }
    g.fillStyle = '#1b292b';
    g.fillRect(54, 58, 500, 40);
    /* the light under it, and two shoes in the light */
    const sh = 312 + (t > 3.4 ? 10 * smooth(3.4, 3.9, t) : 0) - 6 * smooth(6.2, 6.8, t);
    g.fillStyle = `rgba(${HOT},.95)`;
    g.fillRect(54, FH - 24, 500, 5);
    g.fillStyle = '#0a1012';
    for (const x of [sh - 34, sh + 14]) g.fillRect(x, FH - 25, 25, 7);
    g.globalCompositeOperation = 'lighter';
    const q = g.createLinearGradient(0, FH - 110, 0, FH);
    q.addColorStop(0, `rgba(${WARM},0)`);
    q.addColorStop(1, `rgba(${WARM},.42)`);
    g.fillStyle = q;
    g.fillRect(0, FH - 110, FW, 110);
    g.globalCompositeOperation = 'source-over';
    /* the plate, the keyhole, the handle */
    g.fillStyle = '#5c6e6a';
    g.beginPath();
    g.roundRect(384, 150, 34, 122, 8);
    g.fill();
    g.fillStyle = '#0a0f10';
    g.fillRect(398, 236, 6, 18);
    g.beginPath();
    g.arc(401, 234, 7, 0, TAU);
    g.fill();
    g.fillStyle = `rgba(${HOT},.95)`;
    g.fillRect(399.5, 236, 3, 15);
    g.beginPath();
    g.arc(401, 234, 4.6, 0, TAU);
    g.fill();
    blob(g, 401, 238, 46, WARM, 0.5);
    g.save();
    g.translate(401, 188);
    g.rotate(-0.55 * turn);
    g.fillStyle = '#93a59f';
    g.beginPath();
    g.roundRect(-104, -11, 112, 20, 10);
    g.fill();
    g.fillStyle = 'rgba(8,14,15,.5)';
    g.fillRect(-98, 3, 98, 4);
    g.restore();
    g.fillStyle = '#7c8d88';
    g.beginPath();
    g.arc(401, 188, 15, 0, TAU);
    g.fill();
    g.restore();
    /* and a hand that would like to */
    if (t > 1.9) {
      const k = [
        [1.9, -110, 420],
        [3.7, 118, 268],
        [4.1, 124, 262],
        [4.5, 88, 292],
        [5.4, 96, 286],
        [6.7, 262, 206],
        [7.7, 266, 200],
        [8.9, 276, 238],
        [99, 276, 238],
      ];
      let i = 0;
      while (t > k[i + 1][0]) i++;
      const e = smooth(0, 1, (t - k[i][0]) / (k[i + 1][0] - k[i][0])),
        x = lerp(k[i][1], k[i + 1][1], e),
        y = lerp(k[i][2], k[i + 1][2], e) + 1.4 * Math.sin(t * 9) * (t < 6.6 ? 1 : 0),
        grip = smooth(6.3, 6.9, t),
        rot = lerp(-0.34, -0.05, smooth(5.4, 6.6, t)) + 0.2 * turn;
      g.fillStyle = 'rgba(2,5,6,.5)';
      g.beginPath();
      g.ellipse(x + 34, y + 34, 66, 40, rot, 0, TAU);
      g.fill();
      g.save();
      g.translate(x, y);
      g.rotate(rot);
      webbed(g, grip, '#3a5450', '#7f9c92', 'rgba(150,186,170,.42)');
      /* a pullover that somebody knitted for a man with ordinary arms */
      const kq = g.createLinearGradient(0, -50, 0, 50);
      kq.addColorStop(0, '#4a5a5c');
      kq.addColorStop(1, '#141d1f');
      g.fillStyle = kq;
      path(g, [
        [-14, -32],
        [-14, 34],
        [-460, 150],
        [-460, 10],
      ]);
      g.fill();
      g.fillStyle = '#58696a';
      g.fillRect(-32, -36, 20, 73);
      g.strokeStyle = 'rgba(6,12,13,.45)';
      g.lineWidth = 2;
      for (let q2 = 0; q2 < 9; q2++) {
        g.beginPath();
        g.moveTo(-32, -32 + q2 * 8);
        g.lineTo(-12, -32 + q2 * 8);
        g.stroke();
      }
      g.restore();
      for (const d of [3.1, 4.9, 6.1, 7.4]) {
        const f = t - d;
        if (f < 0 || f > 0.9) continue;
        g.fillStyle = 'rgba(214,236,228,.8)';
        g.beginPath();
        g.ellipse(x - 16, y + 38 + f * f * 420, 3, 5 + f * 6, 0, 0, TAU);
        g.fill();
      }
    }
    const vg = g.createRadialGradient(300, 230, 120, 280, 220, 380);
    vg.addColorStop(0, 'rgba(4,8,10,0)');
    vg.addColorStop(1, 'rgba(4,8,10,.8)');
    g.fillStyle = vg;
    g.fillRect(0, 0, FW, FH);
    return;
  }
  /* ---- the same door, from the middle of the room */
  const u = t - 9.4,
    a = lerp(0, 1.92, smooth(0.25, 2.6, u)),
    op = smooth(0.4, 2.4, u),
    X0 = 214,
    X1 = 338,
    Y0 = 66,
    Y1 = 312,
    lamp = [300, 206];
  flat(g, '#0b1214');
  for (let i = 0; i < 11; i++) {
    g.fillStyle = i % 2 ? '#111b1d' : '#0e1719';
    g.fillRect(0, i * 29, FW, 28);
  }
  g.fillStyle = '#080d0f';
  g.fillRect(0, Y1, FW, FH - Y1);
  /* outside: rain, water, a pier with one lamp at its end */
  g.save();
  g.beginPath();
  g.rect(X0, Y0, X1 - X0, Y1 - Y0);
  g.clip();
  down(g, Y0, 214, '#27424c', '#54727a');
  down(g, 214, Y1, '#22383f', '#16262b');
  path(g, [
    [262, 214],
    [274, 214],
    [350, Y1],
    [196, Y1],
  ]);
  g.fillStyle = '#2f3c3c';
  g.fill();
  g.strokeStyle = 'rgba(210,230,226,.28)';
  g.lineWidth = 1.3;
  for (let i = 0; i < 46; i++) {
    const x = X0 + ((i * 47 + t * 90) % 130),
      y = Y0 + ((i * 83 + t * 620) % 250);
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x - 4, y + 17);
    g.stroke();
  }
  /* she has her fist up. She has had it up since reel two */
  const fist = 1 - smooth(3.3, 4.5, u),
    give = smooth(5.4, 6.7, u),
    tilt = 0.09 * smooth(3.2, 4.4, u),
    cx = 276;
  g.save();
  g.translate(cx, Y1);
  g.fillStyle = '#1a2224';
  for (const x of [-20, 6]) g.fillRect(x, -30, 14, 30);
  const cq = g.createLinearGradient(-46, 0, 46, 0);
  cq.addColorStop(0, '#6a7466');
  cq.addColorStop(0.65, '#d8cfa4');
  cq.addColorStop(1, '#8f8a6c');
  g.fillStyle = cq;
  path(g, [
    [-26, -150],
    [26, -150],
    [42, -24],
    [-42, -24],
  ]);
  g.fill();
  g.strokeStyle = 'rgba(30,34,26,.5)';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(1, -146);
  g.lineTo(3, -26);
  g.stroke();
  g.fillStyle = 'rgba(30,34,26,.6)';
  for (const y of [-126, -100, -74]) g.fillRect(-1, y, 5, 5);
  g.lineCap = 'round';
  /* the arm with the lamp */
  g.strokeStyle = '#c4bb92';
  g.lineWidth = 15;
  g.beginPath();
  g.moveTo(24, -138);
  g.quadraticCurveTo(44, -116, lamp[0] - cx + 4, lamp[1] - Y1 - 16);
  g.stroke();
  /* and the one that knocks, and after that the one she holds out */
  const hx = lerp(lerp(-34, -30, fist), -62, give),
    hy = lerp(lerp(-78, -168, fist), -104, give);
  g.beginPath();
  g.moveTo(-22, -138);
  g.quadraticCurveTo(-50, lerp(-108, -122, fist), hx, hy);
  g.stroke();
  g.fillStyle = '#e2c4a4';
  g.beginPath();
  g.arc(hx, hy, 8.5, 0, TAU);
  g.fill();
  g.translate(0, -150);
  g.rotate(tilt);
  /* face, hair, and a rain hat that has given up */
  g.fillStyle = '#5a4030';
  g.beginPath();
  g.ellipse(0, -24, 24, 27, 0, 0, TAU);
  g.fill();
  g.fillStyle = '#e6c8a8';
  g.beginPath();
  g.ellipse(1, -22, 18, 22, 0, 0, TAU);
  g.fill();
  g.fillStyle = '#2a2420';
  const bl = u % 3.1 > 2.96 ? 0.3 : 3;
  for (const x of [-7, 8]) {
    g.beginPath();
    g.ellipse(x, -24, 2.4, bl, 0, 0, TAU);
    g.fill();
  }
  g.strokeStyle = '#8a3a30';
  g.lineWidth = 2.4;
  g.beginPath();
  const sm = smooth(3.6, 5, u);
  g.moveTo(-6, -12 - sm);
  g.quadraticCurveTo(1, -11 + sm * 6, 8, -12 - sm);
  g.stroke();
  g.fillStyle = '#c8bf96';
  g.beginPath();
  g.ellipse(0, -38, 34, 9, 0, 0, TAU);
  g.fill();
  g.beginPath();
  g.ellipse(0, -44, 21, 15, 0, PI, TAU);
  g.fill();
  g.restore();
  /* the lamp */
  g.fillStyle = '#20292a';
  g.fillRect(lamp[0] - 9, lamp[1] - 14, 18, 5);
  g.fillRect(lamp[0] - 11, lamp[1] + 14, 22, 6);
  g.strokeStyle = '#20292a';
  g.lineWidth = 2;
  g.beginPath();
  g.arc(lamp[0], lamp[1] - 13, 10, PI, TAU);
  g.stroke();
  g.fillStyle = '#fffbe8';
  g.beginPath();
  g.ellipse(lamp[0], lamp[1] + 1, 8, 12, 0, 0, TAU);
  g.fill();
  g.restore();
  /* the leaf of the door comes in, towards us */
  {
    const w = X1 - X0,
      x = X0 + Math.cos(a) * w,
      e = Math.sin(a) * 30;
    g.fillStyle = a < PI / 2 ? '#1e2d2f' : '#263739';
    path(g, [
      [X0, Y0],
      [x, Y0 - e],
      [x, Y1 + e * 1.5],
      [X0, Y1],
    ]);
    g.fill();
    g.strokeStyle = 'rgba(6,10,11,.6)';
    g.lineWidth = 2;
    for (let i = 1; i < 4; i++) {
      const k = i / 4,
        xx = lerp(X0, x, k);
      g.beginPath();
      g.moveTo(xx, Y0 - e * k);
      g.lineTo(xx, Y1 + e * 1.5 * k);
      g.stroke();
    }
  }
  g.strokeStyle = '#1a2628';
  g.lineWidth = 9;
  g.beginPath();
  g.moveTo(X0 - 4, Y1);
  g.lineTo(X0 - 4, Y0 - 4);
  g.lineTo(X1 + 4, Y0 - 4);
  g.lineTo(X1 + 4, Y1);
  g.stroke();
  /* the light goes further into the room than she does */
  g.globalCompositeOperation = 'lighter';
  const fl = g.createLinearGradient(0, Y1, 0, FH);
  fl.addColorStop(0, `rgba(${WARM},${0.7 * op})`);
  fl.addColorStop(1, `rgba(${WARM},${0.22 * op})`);
  g.fillStyle = fl;
  path(g, [
    [lerp(X1, X0, op), Y1],
    [X1, Y1],
    [500, FH],
    [lerp(500, 96, op), FH],
  ]);
  g.fill();
  blob(g, lamp[0], lamp[1], 300, WARM, 0.85 * op);
  blob(g, lamp[0], lamp[1], 90, HOT, 0.8 * op);
  g.globalCompositeOperation = 'source-over';
  /* him: his back, his good pullover, and three small lines on the side of his neck */
  const lift = Math.sin(u * 1.6) * 1.5;
  g.fillStyle = '#070b0c';
  g.beginPath();
  g.moveTo(-10, FH);
  g.bezierCurveTo(0, 262 + lift, 60, 262 + lift, 92, 250 + lift);
  g.lineTo(92, 226 + lift);
  g.bezierCurveTo(68, 214 + lift, 64, 160 + lift, 112, 154 + lift);
  g.bezierCurveTo(160, 156 + lift, 156, 212 + lift, 138, 226 + lift);
  g.lineTo(140, 250 + lift);
  g.bezierCurveTo(176, 262 + lift, 210, 280 + lift, 214, FH);
  g.fill();
  g.strokeStyle = `rgba(${HOT},${0.75 * op})`;
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(140, 250 + lift);
  g.bezierCurveTo(176, 262 + lift, 208, 280 + lift, 213, FH);
  g.moveTo(150, 178 + lift);
  g.bezierCurveTo(156, 196 + lift, 150, 214 + lift, 139, 226 + lift);
  g.stroke();
  g.lineWidth = 2.2;
  const br = 1.5 * Math.max(0, Math.sin(u * 2.2));
  for (let i = 0; i < 3; i++) {
    g.beginPath();
    g.arc(118 + i * 7, 236 + lift, 9 + br, -0.9, 0.7);
    g.stroke();
  }
  /* his hand, which is the bravest thing in the picture */
  const out = smooth(4.7, 6.7, u);
  if (out > 0) {
    g.save();
    g.translate(lerp(150, 172, out), lerp(FH + 40, 222, out));
    g.rotate(lerp(-0.9, -0.24, out));
    g.scale(0.5, 0.5);
    webbed(g, smooth(6.7, 7.3, u) * 0.6, '#1a2827', '#8fa898', `rgba(${WARM},.4)`);
    g.fillStyle = '#0a1011';
    path(g, [
      [-14, -30],
      [-14, 32],
      [-150, 170],
      [-190, 70],
    ]);
    g.fill();
    g.restore();
  }
  /* and that is the end of it */
  const white = smooth(7.0, 8.5, u);
  if (white > 0) {
    g.fillStyle = `rgba(255,244,218,${white})`;
    g.fillRect(0, 0, FW, FH);
    const k = smooth(8.1, 8.8, u);
    if (k > 0) {
      g.globalAlpha = k;
      g.fillStyle = '#4a3626';
      fit(g, 'The End', FW / 2, 176, 300, 78, F.cap);
      g.globalAlpha = smooth(9, 9.5, u);
      fit(g, '(rent paid in full)', FW / 2, 250, 260, 25, F.ov, 600);
      g.globalAlpha = 1;
    }
  }
};
// ------------------------------------------------------------------ the list
export const PICTURES: Record<string, Drawn> = {
  dark: (g) => flat(g, '#020304'),
  white: (g) => flat(g, '#fff6e2'),
  feet,
  light,
  car,
  porch,
  leader,
  count,
  home,
  tenant,
};
/** draw one frame of a picture: which one, and how many seconds it has been running */
export function film(g: G, id: string, t: number, o: any = {}) {
  (PICTURES[id] || PICTURES.dark)(g, t, o);
}
export interface Shot {
  id: string;
  /** seconds. A picture shown by itself goes on for as long as you like */
  d?: number;
  [k: string]: any;
}
/** the evening's programme: for each of these years a pair of feet (dark: go) and a light (bright: stand still) */
export const reelOf = (years: number[], go = 5.2, stay = 4.2): Shot[] =>
  years.flatMap((y) => [
    { id: 'feet', d: go, y },
    { id: 'light', d: stay, y },
  ]);
/** 1984: she parks the car, and this is what she saw */
export const NEATLY: Shot[] = [
  { id: 'car', d: 17 },
  { id: 'feet', d: 5, y: 1984 },
  { id: 'porch', d: 6 },
];
/** the reel that has been missing since 1951: twenty seconds, a hand, a door, a light */
export const LAST_REEL: Shot[] = [{ id: 'tenant', d: 20 }];
// ------------------------------------------------------------------ the show
const grain = (i: number) =>
  once('grain' + i, 256, 192, (g, w, h) => {
    const r = rng(500 + i),
      d = g.createImageData(w, h);
    for (let k = 0; k < d.data.length; k += 4) {
      const v = r() < 0.5 ? 0 : 255;
      d.data[k] = d.data[k + 1] = d.data[k + 2] = v;
      d.data[k + 3] = r() * 34;
    }
    g.putImageData(d, 0, 0);
  });
/** One film, one lamp. Whatever is in it is on every screen that shows it. */
export class Show {
  c: HTMLCanvasElement;
  g: G;
  tex: THREE.CanvasTexture;
  /** the same picture, tiny and soft: for the light in the room and the colours in the beam */
  lo: HTMLCanvasElement;
  loTex: THREE.CanvasTexture;
  private lg: G;
  private back: HTMLCanvasElement;
  private bg: G;
  id = 'dark';
  o: any = {};
  /** seconds the present picture has been on */
  t = 0;
  /** how bright the picture is on average, 0 (black) to 1 (white) */
  lum = 0;
  /** its average colour */
  col = new THREE.Color(1, 1, 1);
  /** how much of the lamp gets through: 0 = nothing in either house, 1 = all of it */
  on = 1;
  private want = 1;
  /** things that get between the lamp and the lens. 0..1 each, eased */
  over = { moths: 0, hand: 0, pat: 0, heads: 0, hats: 0 };
  private cur = { moths: 0, hand: 0, pat: 0, heads: 0, hats: 0 };
  /** a picture somebody has put in, instead of a drawn one */
  still: HTMLCanvasElement | HTMLImageElement | null = null;
  private slip = 0;
  private put = 0;
  private list: Shot[] = [];
  private at = 0;
  private loop = false;
  private done: (() => void) | null = null;
  private acc = 1;
  private n = 0;
  /** called whenever a new picture begins */
  onShot: ((s: Shot) => void) | null = null;
  /** old film: scratches, grain, weave. Slides are steadier */
  wear = 1;
  constructor() {
    const mk = (w: number, h: number) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      return [c, c.getContext('2d', { willReadFrequently: true })!] as [HTMLCanvasElement, G];
    };
    [this.c, this.g] = mk(FW, FH);
    [this.back, this.bg] = mk(FW, FH);
    [this.lo, this.lg] = mk(32, 24);
    this.tex = canvasTex(this.c) as THREE.CanvasTexture;
    this.loTex = canvasTex(this.lo) as THREE.CanvasTexture;
    for (const t of [this.tex, this.loTex]) {
      t.generateMipmaps = false;
      t.minFilter = t.magFilter = THREE.LinearFilter;
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    }
  }
  /** show a drawn picture from its beginning */
  film(id: string, o: any = {}) {
    this.list = [];
    this.set({ id, ...o });
    return this;
  }
  /** put any picture into both beams: a slide, a page, whatever has been drawn on a canvas. null takes it out again and leaves the bare lamp */
  cast(p: HTMLCanvasElement | HTMLImageElement | null) {
    this.list = [];
    this.id = p ? 'slide' : 'white';
    this.still = p;
    this.t = 0;
    this.put = p ? 0 : 1;
    this.acc = 1;
    this.wear = 0.25;
    this.onShot?.({ id: this.id });
    return this;
  }
  /** a programme: one picture after another. Resolves when it is through (never, if it loops) */
  run(list: Shot[], o: { loop?: boolean } = {}): Promise<void> {
    this.done?.();
    return new Promise((res) => {
      this.list = list;
      this.at = 0;
      this.loop = !!o.loop;
      this.done = res;
      if (list.length) this.set(list[0]);
      else res();
    });
  }
  private set(s: Shot) {
    this.id = s.id;
    this.o = s;
    this.t = 0;
    this.still = null;
    this.put = 1;
    this.wear = 1;
    this.acc = 1;
    this.onShot?.(s);
  }
  /** the picture jumps: for a moment two halves of two frames and the black between them */
  jump(k = 1) {
    this.slip = k;
    return this;
  }
  /** the lamp behind it. Fades unless you say how fast */
  lamp(on: number) {
    this.want = on;
    return this;
  }
  get bright() {
    return this.lum * this.on > 0.13;
  }
  /** seconds until the present picture is over; Infinity when nothing is scheduled */
  get left() {
    return this.list.length ? (this.list[this.at].d ?? Infinity) - this.t : Infinity;
  }
  up(dt: number) {
    this.t += dt;
    this.on += (this.want - this.on) * (1 - Math.exp(-dt * 7));
    if (Math.abs(this.want - this.on) < 0.004) this.on = this.want;
    this.slip = Math.max(0, this.slip - dt * 1.5);
    this.put = Math.min(1, this.put + dt * 2.6);
    for (const k of ['moths', 'hand', 'pat', 'heads', 'hats'] as const) {
      const d = this.over[k] - this.cur[k],
        v = k === 'hats' ? 0.34 : k === 'pat' ? 0.8 : 1.5;
      this.cur[k] += clamp(d, -v * dt, v * dt);
    }
    if (this.left <= 0) {
      const over = -this.left;
      if (++this.at >= this.list.length) {
        if (this.loop) this.at = 0;
        else {
          this.list = [];
          this.set({ id: 'dark' });
          const d = this.done;
          this.done = null;
          d?.();
          return;
        }
      }
      this.set(this.list[this.at]);
      this.t = over;
    }
    if (this.on <= 0) return;
    /* a projector is not in a hurry: about fourteen pictures a second, and a slide only when something moves in front of it */
    const c = this.cur,
      moving = !this.still || this.put < 1 || this.slip > 0 || c.moths > 0 || c.hand > 0 || (c.heads > 0 && c.hats !== this.over.hats);
    this.acc += dt;
    if (this.acc < (moving ? 1 / 14 : 0.5)) return;
    this.acc = 0;
    this.draw();
  }
  /** make the picture now, whether it is time or not */
  draw() {
    const { g, bg } = this,
      n = ++this.n,
      r = rng(n * 17 + 3),
      w = this.wear,
      c = this.cur;
    if (this.still) {
      flat(bg, '#040506');
      /* it slides in from the side in its frame */
      const p = smooth(0, 1, this.put);
      bg.drawImage(this.still, 0, 0, this.still.width, this.still.height, lerp(FW + 40, 0, p), 0, FW, FH);
    } else film(bg, this.id, this.t, this.o);
    g.globalAlpha = 1;
    flat(g, '#020304');
    const jx = (r() - 0.5) * 2.4 * w,
      jy = (r() - 0.5) * 2 * w;
    if (this.slip > 0) {
      const y = Math.round((this.slip * 3.3 * FH) % (FH + 26));
      g.drawImage(this.back, jx * 3, y);
      g.drawImage(this.back, jx * 3, y - FH - 26);
    } else g.drawImage(this.back, jx, jy);
    if (w > 0) {
      g.globalAlpha = 0.55 * w + 0.15;
      const q = grain(n % 5);
      for (const x of [0, 256]) for (const y of [0, 192]) g.drawImage(q, x, y);
      g.globalAlpha = 1;
      if (r() < 0.75 * w)
        for (let i = 0; i < 2; i++) {
          const x = (Math.sin(Math.floor(n / 9) * 3.7 + i * 2) * 0.5 + 0.5) * FW;
          g.fillStyle = `rgba(235,244,238,${r.r(0.05, 0.24)})`;
          g.fillRect(x, 0, r.r(0.8, 1.8), FH);
        }
      for (let i = 0; i < 4 * w; i++) {
        g.fillStyle = r() < 0.6 ? 'rgba(8,10,10,.7)' : 'rgba(240,246,236,.6)';
        g.beginPath();
        g.arc(r() * FW, r() * FH, r.r(0.6, 2.6), 0, TAU);
        g.fill();
      }
      /* the shutter breathes */
      g.fillStyle = `rgba(2,3,4,${r() * 0.1 * w})`;
      g.fillRect(0, 0, FW, FH);
    }
    if (c.heads > 0.01) heads(g, c.heads, c.hats, this.t);
    if (c.moths > 0.01) {
      const t = this.n / 14,
        k = c.moths;
      moth(
        g,
        256 + 90 * Math.sin(t * 0.5),
        214 + 46 * Math.sin(t * 0.83),
        250 * (0.4 + 0.6 * k),
        0.36 + 0.62 * Math.abs(Math.sin(t * 8.4)),
        '#4a2c14',
        0.9 * k,
        Math.sin(t * 0.7) * 0.7,
      );
      if (k > 0.5) {
        const a = (k - 0.5) * 2;
        moth(
          g,
          90 + 30 * Math.sin(t * 0.9 + 2),
          100 + 40 * Math.cos(t * 0.7),
          120,
          0.3 + 0.7 * Math.abs(Math.sin(t * 11 + 1)),
          '#5a3a1c',
          0.8 * a,
          1.2 + Math.sin(t) * 0.4,
        );
        moth(
          g,
          420 + 40 * Math.sin(t * 0.6 + 4),
          300 + 30 * Math.sin(t * 1.1),
          150,
          0.3 + 0.7 * Math.abs(Math.sin(t * 9.7 + 3)),
          '#3f2612',
          0.8 * a,
          -0.8 + Math.cos(t * 0.8) * 0.5,
        );
      }
    }
    if (c.hand > 0.01) hand(g, c.hand, this.n / 14, c.pat);
    /* the gate: round corners, and the hair in the lower left that has been there since before anybody */
    g.drawImage(gate(), 0, 0);
    this.tex.needsUpdate = true;
    const l = this.lg;
    l.imageSmoothingQuality = 'medium';
    l.drawImage(this.c, 0, 0, FW, FH, 0, 0, 32, 24);
    this.loTex.needsUpdate = true;
    const d = l.getImageData(0, 0, 32, 24).data;
    let R = 0,
      G_ = 0,
      B = 0;
    for (let i = 0; i < d.length; i += 4) {
      R += lin[d[i]];
      G_ += lin[d[i + 1]];
      B += lin[d[i + 2]];
    }
    const m = d.length / 4,
      v = (0.25 * R + 0.65 * G_ + 0.1 * B) / m;
    this.lum = v;
    const s = Math.max(R, G_, B, 1e-3);
    this.col.setRGB(R / s, G_ / s, B / s);
  }
  dispose() {
    this.tex.dispose();
    this.loTex.dispose();
  }
}
const lin = Array.from({ length: 256 }, (_, i) => Math.pow(i / 255, 2.2));
const gate = () =>
  once('gate', FW, FH, (g) => {
    g.fillStyle = '#010202';
    g.beginPath();
    g.rect(0, 0, FW, FH);
    g.roundRect(5, 5, FW - 10, FH - 10, 20);
    g.fill('evenodd');
    g.strokeStyle = 'rgba(1,2,2,.5)';
    g.lineWidth = 5;
    g.beginPath();
    g.roundRect(6, 6, FW - 12, FH - 12, 20);
    g.stroke();
    g.strokeStyle = 'rgba(6,5,4,.92)';
    g.lineWidth = 2.2;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(3, 336);
    g.bezierCurveTo(44, 326, 62, 352, 46, 362);
    g.bezierCurveTo(30, 372, 24, 350, 52, 342);
    g.stroke();
  });
