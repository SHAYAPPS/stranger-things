import * as THREE from 'three';
import { canvasTex } from '../gfx/textures';
import { canvas, rng } from '../core/util';
import { glow, mat } from '../gfx/materials';
import type { Builder } from '../gfx/builder';
type Pt = (g: CanvasRenderingContext2D, w: number, h: number) => void;
const cache = new Map<string, THREE.Texture>();
export function paint(key: string, w: number, h: number, f: Pt): THREE.Texture {
  let t = cache.get(key);
  if (t) return t;
  const [c, g] = canvas(w, h);
  f(g, w, h);
  t = canvasTex(c);
  cache.set(key, t);
  return t;
}
export const F = { cap: 'Caprasimo', ov: 'Overpass', mk: '"Permanent Marker"', cp: '"Courier Prime"' };
export function fit(
  g: CanvasRenderingContext2D,
  t: string,
  x: number,
  y: number,
  w: number,
  px: number,
  font: string,
  wt = 400,
  align: CanvasTextAlign = 'center',
) {
  let s = px;
  do {
    g.font = `${wt} ${s}px ${font}`;
    s -= 2;
  } while (g.measureText(t).width > w && s > 8);
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillText(t, x, y);
  return s;
}
export const age = (g: CanvasRenderingContext2D, w: number, h: number, k = 1, seed = 3) => {
  const r = rng(seed);
  for (let i = 0; i < 90 * k; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? '40,24,12' : '255,245,225'},${r.r(0.02, 0.1)})`;
    g.fillRect(r() * w, r() * h, r.r(2, 60), r.r(1, 5));
  }
  const q = g.createLinearGradient(0, 0, 0, h);
  q.addColorStop(0, 'rgba(0,0,0,.06)');
  q.addColorStop(0.8, 'rgba(0,0,0,0)');
  q.addColorStop(1, 'rgba(50,28,10,.28)');
  g.fillStyle = q;
  g.fillRect(0, 0, w, h);
};
/** painted signboard facing +z */
export function board(
  b: Builder,
  x: number,
  y: number,
  z: number,
  w: number,
  hh: number,
  text: string,
  o: {
    bg?: string;
    fg?: string;
    sub?: string;
    font?: string;
    wt?: number;
    lit?: number;
    frame?: string | null;
    age?: number;
    art?: Pt;
    seed?: number;
  } = {},
) {
  const W = 512,
    H = Math.max(48, Math.round((512 * hh) / w));
  const t = paint('bd' + text + (o.sub || '') + (o.bg || '') + (o.fg || '') + (w / hh).toFixed(2), W, H, (g) => {
    g.fillStyle = o.bg || '#1f3b38';
    g.fillRect(0, 0, W, H);
    o.art?.(g, W, H);
    g.fillStyle = o.fg || '#f4e6c8';
    const f = o.font || F.cap;
    if (o.sub) {
      fit(g, text, W / 2, H * 0.4, W * 0.9, H * 0.62, f, o.wt || 400);
      fit(g, o.sub, W / 2, H * 0.8, W * 0.86, H * 0.2, F.ov, 800);
    } else fit(g, text, W / 2, H * 0.54, W * 0.9, H * 0.76, f, o.wt || 400);
    age(g, W, H, o.age ?? 1, o.seed || text.length);
  });
  if (o.frame !== null) {
    b.use(mat('wood', { rough: 0.8 }), o.frame || '#4a3524');
    b.box(x, y - hh / 2 - 0.05, z - 0.05, w + 0.1, hh + 0.1, 0.08);
  }
  b.use(o.lit ? glow('#fff', o.lit, { map: t }) : mat(null, { map: t, rough: 0.75, key: 'sign' + t.uuid }));
  b.pic(x, y, z, w, hh);
  return t;
}
/** glass-tube lettering: unlit colour multiplied by glow; returns material for flicker */
export function neon(text: string, col: string, font = F.mk) {
  const t = paint('neon' + text + col, 512, 160, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#000';
    g.fillRect(0, 0, w, h);
    g.shadowColor = col;
    g.fillStyle = col;
    for (const s of [40, 18, 6]) {
      g.shadowBlur = s;
      fit(g, text, w / 2, h / 2, w * 0.86, h * 0.66, font);
    }
    g.shadowBlur = 0;
    g.fillStyle = '#fff';
    g.globalAlpha = 0.75;
    fit(g, text, w / 2, h / 2, w * 0.86, h * 0.66, font);
    g.globalAlpha = 1;
  });
  return glow('#fff', 2.4, { map: t, add: true });
}
/** green road sign */
export function road(b: Builder, x: number, y: number, z: number, w: number, hh: number, l: string[], bg = '#1d5a40', fg = '#eef3ea') {
  const H = Math.round((512 * hh) / w),
    t = paint('rd' + l.join('|') + bg, 512, H, (g, W, h) => {
      g.fillStyle = bg;
      g.fillRect(0, 0, W, h);
      g.strokeStyle = fg;
      g.lineWidth = 7;
      g.strokeRect(12, 12, W - 24, h - 24);
      g.fillStyle = fg;
      l.forEach((s, i) => fit(g, s, W / 2, (h * (i + 0.5 + 0.06)) / l.length, W * 0.84, (h / l.length) * 0.72, F.ov, 800));
      age(g, W, h, 1.4, l[0].length);
    });
  b.use(mat('metal'), '#8f948f');
  b.box(x, y - hh / 2, z - 0.025, w, hh, 0.02);
  b.use(mat(null, { map: t, rough: 0.5, key: 'rd' + t.uuid }));
  b.pic(x, y, z, w, hh);
}
export const poster = (b: Builder, x: number, y: number, z: number, w: number, h: number, t: THREE.Texture, rough = 0.85) => {
  b.use(mat(null, { map: t, rough, key: 'ps' + t.uuid }));
  b.pic(x, y, z, w, h);
};
export const missing = () =>
  paint('missing', 360, 480, (g, w, h) => {
    g.fillStyle = '#efe6cf';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#1c1712';
    fit(g, 'MISSING', w / 2, 50, w * 0.86, 74, F.ov, 800);
    g.fillStyle = '#b9ad93';
    g.fillRect(60, 92, w - 120, 218);
    g.fillStyle = '#5b4a38';
    g.beginPath();
    g.ellipse(w / 2, 190, 54, 64, 0, 0, 7);
    g.fill();
    g.fillStyle = '#d9b48c';
    g.beginPath();
    g.ellipse(w / 2, 204, 44, 52, 0, 0, 7);
    g.fill();
    g.fillStyle = '#e8e2d2';
    g.fillRect(100, 262, w - 200, 48);
    g.fillStyle = '#23583e';
    g.fillRect(100, 262, w - 200, 12);
    g.fillRect(100, 294, w - 200, 8);
    g.fillStyle = '#5b4a38';
    g.beginPath();
    g.ellipse(w / 2, 158, 52, 26, 0, 0, 7);
    g.fill();
    g.fillStyle = '#2a2018';
    for (const s of [-17, 17]) {
      g.beginPath();
      g.arc(w / 2 + s, 204, 5, 0, 7);
      g.fill();
    }
    g.lineWidth = 3;
    g.strokeStyle = '#2a2018';
    g.beginPath();
    g.arc(w / 2, 220, 14, 0.3, 2.8);
    g.stroke();
    g.fillStyle = '#1c1712';
    fit(g, 'Toby Maki, 9', w / 2, 346, w * 0.84, 40, F.ov, 800);
    fit(g, 'Hockey sweater, no. 14', w / 2, 384, w * 0.84, 25, F.ov, 600);
    fit(g, 'Call Marrow Police  555-0114', w / 2, 424, w * 0.84, 25, F.ov, 600);
    age(g, w, h, 1);
  });
export const lantern = () =>
  paint('lantern', 256, 128, (g, w, h) => {
    const q = g.createLinearGradient(0, 0, 0, h);
    q.addColorStop(0, '#d9782a');
    q.addColorStop(0.45, '#ffd08a');
    q.addColorStop(1, '#c4581c');
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(90,36,10,.35)';
    for (let i = 0; i < 7; i++) g.fillRect(0, (i * h) / 7, w, 2);
  });
export const curtainTex = (c: string, open = 0.32) =>
  paint('cur' + c + open, 128, 128, (g, w, h) => {
    g.fillStyle = '#ffdf9e';
    g.fillRect(0, 0, w, h);
    const q = g.createRadialGradient(w / 2, h * 0.3, 4, w / 2, h * 0.4, w * 0.7);
    q.addColorStop(0, 'rgba(255,250,225,.9)');
    q.addColorStop(1, 'rgba(190,110,40,.55)');
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    g.fillStyle = c;
    for (const s of [0, 1])
      for (let i = 0; i < 6; i++) {
        g.globalAlpha = 0.72 + 0.2 * (i % 2);
        const a = (w * open * i) / 6;
        g.fillRect(s ? w - a - (w * open) / 6 : a, 0, (w * open) / 6 + 0.5, h);
      }
    g.globalAlpha = 0.85;
    g.fillRect(0, 0, w, h * 0.13);
    g.globalAlpha = 1;
  });
