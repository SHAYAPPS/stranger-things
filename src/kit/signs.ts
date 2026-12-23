import * as THREE from 'three';
import { canvasTex, drawingSize } from '../gfx/textures';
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
/**
 * Shared sheets. A sign, a notice or a picture for a shop window gets a place on a big sheet that all of them share, so a
 * street full of paper is one texture, one material and one draw call for each piece of the map.
 *
 *     const c = cut('fish-fry', 220, 300, (g, w, h) => {...});   // painted once, kept for the rest of the game
 *     stick(b, c, x, y, z, 0.44, 0.6);                           // an upright picture facing +z
 *
 * What is not painted stays see-through, so a cut can have any outline.
 */
export interface Cut {
  /** which sheet it is on */
  page: number;
  u0: number;
  v0: number;
  u1: number;
  v1: number;
  w: number;
  h: number;
}
const SHEET = 2048,
  PAD = 5;
interface Sheet {
  c: HTMLCanvasElement;
  g: CanvasRenderingContext2D;
  t: THREE.Texture;
  rows: { y: number; h: number; x: number }[];
  y: number;
}
const sheets: Sheet[] = [],
  cuts = new Map<string, Cut>();
const sheet = () => {
  const k = drawingSize(),
    [c, g] = canvas(SHEET * k, SHEET * k);
  g.scale(k, k);
  /* a white corner, for everything on a glowing mesh that has no picture */
  g.fillStyle = '#fff';
  g.fillRect(0, 0, 24, 24);
  const s: Sheet = { c, g, t: canvasTex(c), rows: [], y: 26 };
  s.t.name = 'sheet' + sheets.length;
  sheets.push(s);
  return s;
};
/** the texture of a sheet */
export const sheetTex = (page: number) => (sheets[page] || sheet()).t;
export const sheetCount = () => sheets.length;
/** where a plain white spot is on every sheet */
export const WHITE = [12 / SHEET, 1 - 12 / SHEET];
export function cut(key: string, w: number, h: number, f: Pt): Cut {
  const had = cuts.get(key);
  if (had) return had;
  w = Math.min(SHEET - 2 * PAD, Math.max(2, Math.round(w)));
  h = Math.min(SHEET - 40, Math.max(2, Math.round(h)));
  const W = w + 2 * PAD,
    H = h + 2 * PAD;
  let page = -1,
    row: Sheet['rows'][0] | undefined;
  for (let i = 0; i < sheets.length && !row; i++) {
    row = sheets[i].rows.filter((q) => q.h >= H && q.h <= H * 1.3 + 8 && q.x + W <= SHEET).sort((a, b) => a.h - b.h)[0];
    if (!row && sheets[i].y + H <= SHEET) {
      row = { y: sheets[i].y, h: H, x: 0 };
      sheets[i].rows.push(row);
      sheets[i].y += H;
    }
    if (row) page = i;
  }
  if (!row) {
    const s = sheet();
    page = sheets.length - 1;
    row = { y: s.y, h: H, x: 0 };
    s.rows.push(row);
    s.y += H;
  }
  const s = sheets[page],
    x = row.x + PAD,
    y = row.y + PAD,
    g = s.g;
  row.x += W;
  /* painted on a canvas of its own: a browser copies a whole sheet each time the sheet is drawn onto itself */
  const [own, o] = canvas(w, h);
  f(o, w, h);
  g.drawImage(own, x, y);
  /* the edge runs on for a few points, so that the smaller copies used far away do not mix with the neighbors */
  g.imageSmoothingEnabled = false;
  for (const [sx, dx, dw] of [
    [0, x - PAD, PAD],
    [-1, x, w],
    [w - 1, x + w, PAD],
  ])
    for (const [sy, dy, dh] of [
      [0, y - PAD, PAD],
      [-1, y, h],
      [h - 1, y + h, PAD],
    ])
      if (sx >= 0 || sy >= 0) g.drawImage(own, Math.max(0, sx), Math.max(0, sy), sx < 0 ? w : 1, sy < 0 ? h : 1, dx, dy, dw, dh);
  g.imageSmoothingEnabled = true;
  own.width = own.height = 0;
  s.t.needsUpdate = true;
  const c: Cut = { page, u0: x / SHEET, v0: 1 - (y + h) / SHEET, u1: (x + w) / SHEET, v1: 1 - y / SHEET, w, h };
  cuts.set(key, c);
  return c;
}
/** a picture that was painted with `paint` gets a place on a sheet */
export const cutOf = (t: THREE.Texture) => {
  const im = t.image as HTMLCanvasElement;
  return cut('tx' + t.uuid, im.width, im.height, (g, w, h) => g.drawImage(im, 0, 0, w, h));
};
/** paper, paint and enamel: everything on a sheet that is lit like the rest of the world */
export const sheetMat = (page: number) => mat(null, { map: sheetTex(page), rough: 0.76, alphaTest: 0.4, key: 'sheet' + page });
const shine = new Map<string, THREE.Material>();
/** the same for a sign with a lamp inside. One material for each sheet and strength */
export const sheetGlow = (page: number, i: number) => {
  const k = page + '/' + i;
  let m = shine.get(k);
  if (!m) shine.set(k, (m = glow('#fff', i, { map: sheetTex(page), alphaTest: 0.4 })));
  return m;
};
/** an upright picture facing +z, centred at x, y */
export const stick = (b: Builder, c: Cut, x: number, y: number, z: number, w: number, h: number, tint?: any) =>
  b.use(sheetMat(c.page), tint).pic(x, y, z, w, h, c.u0, c.v0, c.u1, c.v1);
/** a picture lying on the ground, its top towards -z */
export const lay = (b: Builder, c: Cut, x: number, y: number, z: number, w: number, d: number, tint?: any) =>
  b
    .use(sheetMat(c.page), tint)
    .quad(
      [x - w / 2, y, z + d / 2],
      [x + w / 2, y, z + d / 2],
      [x + w / 2, y, z - d / 2],
      [x - w / 2, y, z - d / 2],
      [c.u0, c.v0, c.u1, c.v0, c.u1, c.v1, c.u0, c.v1],
    );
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
    /** tells two boards with the same words apart */
    key?: string;
  } = {},
) {
  /* long signs get more points: a word a meter high has to be sharp from across the street */
  const W = Math.min(1024, Math.max(320, Math.round((w * 128) / 32) * 32)),
    H = Math.max(40, Math.round((W * hh) / w));
  const t = cut('bd' + text + (o.sub || '') + (o.bg || '') + (o.fg || '') + (o.key || '') + (w / hh).toFixed(2) + W, W, H, (g) => {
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
  b.use(o.lit ? sheetGlow(t.page, o.lit) : sheetMat(t.page));
  b.pic(x, y, z, w, hh, t.u0, t.v0, t.u1, t.v1);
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
    t = cut('rd' + l.join('|') + bg + H, 512, H, (g, W, h) => {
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
  stick(b, t, x, y, z, w, hh);
}
/** `rough` below 0.6 is for glossy things: those keep a material of their own */
export const poster = (b: Builder, x: number, y: number, z: number, w: number, h: number, t: THREE.Texture | Cut, rough = 0.85) => {
  if (!('page' in t) && rough < 0.6) b.use(mat(null, { map: t, rough, key: 'ps' + t.uuid })).pic(x, y, z, w, h);
  else stick(b, 'page' in t ? t : cutOf(t), x, y, z, w, h);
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

/** glass-tube lettering on a sheet: the light of it (black where it is dark), and the grey tubes you see by day */
export function neonCut(text: string, col: string, font = F.mk) {
  const light = cut('neon' + text + col, 512, 160, (g, w, h) => {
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
    }),
    tube = cut('tube' + text + font, 256, 80, (g, w, h) => {
      g.fillStyle = '#c4c2ba';
      fit(g, text, w / 2, h / 2, w * 0.86, h * 0.66, font);
    });
  return { light, tube };
}
/** what a lit window shows from the street: somebody lives there. `c` is the color of the curtains */
export const windowCut = (kind: string, c: string): Cut =>
  cut('win' + kind + c, 144, 200, (g, w, h) => {
    const tv = kind === 'tv',
      q = g.createRadialGradient(w * 0.5, h * 0.34, 6, w * 0.5, h * 0.42, w * 0.95);
    if (tv) {
      q.addColorStop(0, '#cfdcff');
      q.addColorStop(0.5, '#7f95cf');
      q.addColorStop(1, '#3c4a7c');
    } else {
      q.addColorStop(0, '#fff3cf');
      q.addColorStop(0.45, '#ffd58c');
      q.addColorStop(1, '#c47a34');
    }
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    const dark = tv ? 'rgba(20,26,52,.85)' : 'rgba(78,38,14,.86)',
      mid = tv ? 'rgba(40,50,90,.6)' : 'rgba(150,84,34,.55)';
    const box = (x: number, y: number, a: number, b: number, k = dark) => {
      g.fillStyle = k;
      g.fillRect(x, y, a, b);
    };
    /* a picture on the far wall, more or less straight */
    if (kind !== 'kitchen' && kind !== 'stairs') {
      box(w * 0.58, h * 0.2, w * 0.2, h * 0.13, mid);
      box(w * 0.61, h * 0.22, w * 0.14, h * 0.09, 'rgba(255,240,205,.35)');
    }
    if (kind === 'lamp') {
      g.fillStyle = '#fffbe6';
      g.beginPath();
      g.moveTo(w * 0.28, h * 0.58);
      g.lineTo(w * 0.36, h * 0.4);
      g.lineTo(w * 0.52, h * 0.4);
      g.lineTo(w * 0.6, h * 0.58);
      g.fill();
      box(w * 0.425, h * 0.58, w * 0.03, h * 0.28);
      box(w * 0.2, h * 0.86, w * 0.5, h * 0.14);
    } else if (kind === 'cat') {
      g.fillStyle = dark;
      g.beginPath();
      g.ellipse(w * 0.62, h * 0.88, w * 0.13, h * 0.13, 0, 0, 7);
      g.ellipse(w * 0.6, h * 0.71, w * 0.075, h * 0.05, 0, 0, 7);
      g.fill();
      for (const k of [-1, 1]) {
        g.beginPath();
        g.moveTo(w * (0.6 + k * 0.07), h * 0.7);
        g.lineTo(w * (0.6 + k * 0.065), h * 0.625);
        g.lineTo(w * (0.6 + k * 0.015), h * 0.67);
        g.fill();
      }
      g.lineWidth = 5;
      g.strokeStyle = dark;
      g.beginPath();
      g.moveTo(w * 0.72, h * 0.95);
      g.quadraticCurveTo(w * 0.88, h * 0.9, w * 0.84, h * 0.76);
      g.stroke();
    } else if (kind === 'plant') {
      for (const x of [0.3, 0.52, 0.74]) {
        box(w * (x - 0.05), h * 0.87, w * 0.1, h * 0.13);
        g.strokeStyle = tv ? dark : 'rgba(64,70,24,.9)';
        g.lineWidth = 3;
        for (let i = -3; i <= 3; i++) {
          g.beginPath();
          g.moveTo(w * x, h * 0.88);
          g.quadraticCurveTo(w * (x + i * 0.03), h * 0.74, w * (x + i * 0.055), h * (0.72 + Math.abs(i) * 0.03));
          g.stroke();
        }
      }
    } else if (kind === 'stairs') {
      for (let i = 0; i < 6; i++) box(w * (0.2 + i * 0.12), h * (0.9 - i * 0.09), w * 0.13, h * (0.1 + i * 0.09), i % 2 ? dark : mid);
      g.strokeStyle = dark;
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(w * 0.2, h * 0.66);
      g.lineTo(w * 0.92, h * 0.12);
      g.stroke();
    } else if (kind === 'kitchen') {
      box(w * 0.12, h * 0.16, w * 0.34, h * 0.2, mid);
      box(w * 0.56, h * 0.16, w * 0.32, h * 0.2, mid);
      box(w * 0.05, h * 0.72, w * 0.9, h * 0.28);
      g.fillStyle = dark;
      g.beginPath();
      g.ellipse(w * 0.66, h * 0.66, w * 0.1, h * 0.05, 0, 0, 7);
      g.fill();
      g.fillStyle = '#fffbe6';
      g.beginPath();
      g.arc(w * 0.5, h * 0.12, w * 0.09, 0, 3.15);
      g.fill();
    } else if (kind === 'bats') {
      /* cut out at the kitchen table, taped to the glass */
      g.fillStyle = 'rgba(24,14,10,.92)';
      for (const [x, y, k] of [
        [0.3, 0.3, 1],
        [0.62, 0.44, 0.8],
        [0.4, 0.62, 0.7],
      ]) {
        g.beginPath();
        g.moveTo(w * x, h * y);
        for (const e of [1, -1]) {
          g.moveTo(w * x, h * (y - 0.012));
          g.quadraticCurveTo(w * (x + e * 0.08 * k), h * (y - 0.07 * k), w * (x + e * 0.17 * k), h * (y - 0.02));
          g.quadraticCurveTo(w * (x + e * 0.12 * k), h * (y - 0.005), w * (x + e * 0.1 * k), h * (y + 0.03 * k));
          g.quadraticCurveTo(w * (x + e * 0.05 * k), h * y, w * x, h * (y + 0.04 * k));
        }
        g.fill();
      }
      g.fillStyle = '#d2691e';
      g.beginPath();
      g.ellipse(w * 0.68, h * 0.86, w * 0.13, h * 0.08, 0, 0, 7);
      g.fill();
    } else if (tv) {
      g.fillStyle = dark;
      g.beginPath();
      g.ellipse(w * 0.4, h * 0.76, w * 0.1, h * 0.07, 0, 0, 7);
      g.fill();
      box(w * 0.2, h * 0.82, w * 0.44, h * 0.18);
    }
    /* curtains, and a valance across the top */
    const open = 0.26;
    g.fillStyle = c;
    for (const s of [0, 1])
      for (let i = 0; i < 6; i++) {
        g.globalAlpha = (tv ? 0.5 : 0.74) + 0.2 * (i % 2);
        const a = (w * open * i) / 6;
        g.fillRect(s ? w - a - (w * open) / 6 : a, 0, (w * open) / 6 + 0.5, h);
      }
    g.globalAlpha = 0.86;
    g.fillRect(0, 0, w, h * 0.1);
    g.globalAlpha = 1;
  });
