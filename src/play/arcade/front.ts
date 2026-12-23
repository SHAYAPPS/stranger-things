// The cabinet as you see it when you stand at it: the lit sign, the printed board round the glass, the card nobody reads, the stick and the buttons.
// Painted once for the size of the window; only the stick, the buttons, the quarters and whoever leans on it move.
import { clamp, dice, lerp, type Cart } from './game';
type G = CanvasRenderingContext2D;
const TAU = Math.PI * 2,
  CAP = 'Caprasimo, Georgia, serif',
  OV = 'Overpass, sans-serif',
  PM = "'Permanent Marker', cursive";
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Layout {
  w: number;
  h: number;
  /** 'desk': a window. 'tall': a telephone held upright. 'flat': a telephone on its side */
  kind: 'desk' | 'tall' | 'flat';
  tube: Box;
  sign: Box;
  board: Box;
  panel: Box;
  card: Box | null;
  stick: { x: number; y: number; r: number };
  buttons: { x: number; y: number; r: number }[];
  /** where the quarters lie */
  ledge: { x: number; y: number; r: number };
}
export function layout(w: number, h: number, c: Cart, touch: boolean): Layout {
  const q = c.W / c.H,
    n = c.button2 ? 2 : 1;
  if (w < h * 0.82) {
    const sh = h * 0.075,
      room = h * (q < 1 ? 0.6 : 0.5),
      tw = Math.min(w * 0.95, room * q),
      th = tw / q,
      ty = sh + h * 0.024,
      by = ty + th + h * 0.022,
      tallCard = q > 1,
      ch = tallCard ? Math.min(h * 0.13, 118) : 0,
      py = by + (tallCard ? ch + h * 0.02 : 0),
      ph = h - py,
      r = Math.min(w * 0.13, ph * 0.2);
    return {
      w,
      h,
      kind: 'tall',
      tube: { x: (w - tw) / 2, y: ty, w: tw, h: th },
      sign: { x: 0, y: 0, w, h: sh },
      board: { x: 0, y: sh, w, h: py - sh },
      panel: { x: 0, y: py, w, h: ph },
      card: tallCard ? { x: w * 0.05, y: by, w: w * 0.9, h: ch } : null,
      stick: { x: w * 0.25, y: py + ph * 0.46, r: r * 0.62 },
      buttons:
        n > 1
          ? [
              { x: w * 0.62, y: py + ph * 0.5, r: r * 0.72 },
              { x: w * 0.85, y: py + ph * 0.38, r: r * 0.72 },
            ]
          : [{ x: w * 0.75, y: py + ph * 0.44, r: r * 0.95 }],
      ledge: { x: w * 0.5, y: py + ph * 0.06, r: 9 },
    };
  }
  if (h < 520 && (touch || h < 440)) {
    const th = Math.min(h * 0.93, (w * 0.6) / q),
      tw = th * q,
      side = (w - tw) / 2,
      r = Math.min(side * 0.26, h * 0.13);
    return {
      w,
      h,
      kind: 'flat',
      tube: { x: side, y: (h - th) / 2, w: tw, h: th },
      sign: { x: 0, y: 0, w: 0, h: 0 },
      board: { x: side - h * 0.03, y: 0, w: tw + h * 0.06, h },
      panel: { x: 0, y: 0, w, h },
      card: null,
      stick: { x: side * 0.5, y: h * 0.64, r: r * 0.7 },
      buttons:
        n > 1
          ? [
              { x: w - side * 0.7, y: h * 0.72, r: r * 0.7 },
              { x: w - side * 0.3, y: h * 0.56, r: r * 0.7 },
            ]
          : [{ x: w - side * 0.5, y: h * 0.62, r: r * 0.95 }],
      ledge: { x: w - side * 0.5, y: h * 0.16, r: 8 },
    };
  }
  const up = q < 1,
    k = Math.min(1, w / (h * (up ? 1.05 : 1.12))),
    H = h * k,
    th = H * (up ? 0.64 : 0.56),
    tw = th * q,
    cx = w / 2,
    sh = H * 0.1,
    bw = tw + H * (up ? 0.44 : 0.24),
    ty = sh + H * 0.026,
    ch = up ? 0 : H * 0.088,
    py = ty + th + H * 0.03 + ch,
    pw = bw + H * 0.1;
  return {
    w,
    h,
    kind: 'desk',
    tube: { x: cx - tw / 2, y: ty, w: tw, h: th },
    sign: { x: cx - bw / 2, y: 0, w: bw, h: sh },
    board: { x: cx - bw / 2, y: sh, w: bw, h: py - sh },
    panel: { x: cx - pw / 2, y: py, w: pw, h: h - py },
    card: up
      ? { x: cx - bw / 2 + H * 0.024, y: ty + th * 0.12, w: H * 0.17, h: th * 0.66 }
      : { x: cx - tw / 2, y: ty + th + H * 0.018, w: tw, h: ch },
    stick: { x: cx - pw * 0.25, y: py + (h - py) * 0.4, r: H * 0.03 },
    buttons:
      n > 1
        ? [
            { x: cx + pw * 0.16, y: py + (h - py) * 0.46, r: H * 0.029 },
            { x: cx + pw * 0.29, y: py + (h - py) * 0.4, r: H * 0.029 },
          ]
        : [{ x: cx + pw * 0.22, y: py + (h - py) * 0.43, r: H * 0.033 }],
    ledge: { x: cx + bw * 0.31, y: py - H * 0.004, r: H * 0.012 },
  };
}
// ---- paint
interface Coat {
  /** the wood, the edge, the printed board, the panel and its stripe, the cap of the button, the ball of the stick */
  wood: string;
  edge: string;
  board: string;
  panel: string;
  stripe: string;
  cap: string;
  cap2: string;
  ball: string;
  /** what the glass throws on everything */
  glow: string;
  sign: (g: G, w: number, h: number) => void;
  /** one side of the board, from top to bottom; `s` is -1 for the left one */
  side: (g: G, x: number, y: number, w: number, h: number, s: number) => void;
}
const grad = (g: G, x: number, y: number, u: number, v: number, l: (string | number)[]) => {
  const q = g.createLinearGradient(x, y, u, v);
  for (let i = 0; i < l.length; i += 2) q.addColorStop(l[i] as number, l[i + 1] as string);
  return q;
};
const round = (g: G, x: number, y: number, r: number, l: (string | number)[], r0 = 0) => {
  const q = g.createRadialGradient(x, y, r0, x, y, r);
  for (let i = 0; i < l.length; i += 2) q.addColorStop(l[i] as number, l[i + 1] as string);
  return q;
};
const disc = (g: G, x: number, y: number, r: number, c: string | CanvasGradient, ry = r) => {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, Math.max(0, r), Math.max(0, ry), 0, 0, TAU);
  g.fill();
};
const path = (g: G, p: number[], c?: string | CanvasGradient) => {
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) i ? g.lineTo(p[i], p[i + 1]) : g.moveTo(p[0], p[1]);
  g.closePath();
  if (c) ((g.fillStyle = c), g.fill());
};
/** words as wide as they are allowed to be */
const words = (g: G, t: string, x: number, y: number, w: number, px: number, font: string, weight: number | string = 400) => {
  g.font = `${weight} ${px}px ${font}`;
  const m = g.measureText(t).width;
  if (m > w) g.font = `${weight} ${(px * w) / m}px ${font}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(t, x, y);
  return Math.min(1, w / m);
};
/** a moth the way it is printed on things: two wings, two more, a body */
export function moth(g: G, x: number, y: number, r: number, a: number, c: string, c2: string) {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.fillStyle = c;
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(0, -r * 0.1);
    g.bezierCurveTo(s * r * 0.3, -r * 0.9, s * r * 1.15, -r * 0.85, s * r * 1.05, -r * 0.45);
    g.bezierCurveTo(s * r * 0.95, 0, s * r * 0.4, r * 0.15, 0, r * 0.16);
    g.fill();
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(s * r * 0.6, 0, s * r * 0.8, r * 0.4, s * r * 0.45, r * 0.72);
    g.bezierCurveTo(s * r * 0.2, r * 0.7, s * r * 0.05, r * 0.4, 0, r * 0.2);
    g.fill();
  }
  g.fillStyle = c2;
  g.beginPath();
  g.ellipse(0, r * 0.08, r * 0.12, r * 0.46, 0, 0, TAU);
  g.fill();
  for (const s of [-1, 1]) {
    g.beginPath();
    g.arc(s * r * 0.62, -r * 0.42, r * 0.12, 0, TAU);
    g.fill();
  }
  g.restore();
}
const bulb = (g: G, x: number, y: number, r: number, on = true) => {
  if (on) disc(g, x, y, r * 3.4, round(g, x, y, r * 3.4, [0, 'rgba(255,214,110,.75)', 1, 'rgba(255,190,70,0)']));
  g.fillStyle = on ? '#fff3c8' : '#8a8a78';
  g.beginPath();
  g.arc(x, y, r, Math.PI * 0.72, Math.PI * 2.28);
  g.lineTo(x + r * 0.42, y + r * 1.25);
  g.lineTo(x - r * 0.42, y + r * 1.25);
  g.fill();
  g.fillStyle = '#5a4a3a';
  g.fillRect(x - r * 0.42, y + r * 1.25, r * 0.84, r * 0.6);
  g.strokeStyle = '#d07a20';
  g.lineWidth = r * 0.1;
  g.beginPath();
  g.moveTo(x - r * 0.22, y + r * 1.1);
  g.lineTo(x - r * 0.3, y + r * 0.1);
  g.lineTo(x - r * 0.1, y - r * 0.2);
  g.lineTo(x + r * 0.1, y + r * 0.1);
  g.lineTo(x + r * 0.3, y - r * 0.2);
  g.lineTo(x + r * 0.22, y + r * 1.1);
  g.stroke();
};
const loon = (g: G, x: number, y: number, r: number, s = 1) => {
  g.save();
  g.translate(x, y);
  g.scale(s, 1);
  g.fillStyle = '#0a1016';
  g.beginPath();
  g.moveTo(-r * 1.5, 0);
  g.bezierCurveTo(-r * 1.2, -r * 0.75, r * 0.1, -r * 0.8, r * 0.6, -r * 0.35);
  g.bezierCurveTo(r * 0.45, -r * 0.9, r * 0.5, -r * 1.3, r * 0.9, -r * 1.36);
  g.bezierCurveTo(r * 1.2, -r * 1.38, r * 1.3, -r * 1.2, r * 1.3, -r * 1.1);
  g.lineTo(r * 1.95, -r * 0.92);
  g.lineTo(r * 1.25, -r * 0.86);
  g.bezierCurveTo(r * 1.1, -r * 0.5, r * 1.1, -r * 0.2, r * 0.9, 0);
  g.closePath();
  g.fill();
  g.fillStyle = '#f2f6f2';
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 3; j++) g.fillRect(-r * 0.95 + i * r * 0.27 + (j & 1) * r * 0.12, -r * 0.44 + j * r * 0.15, r * 0.13, r * 0.07);
  for (let i = 0; i < 4; i++) g.fillRect(r * 0.62 + i * r * 0.1, -r * 0.78, r * 0.05, r * 0.2);
  g.beginPath();
  g.moveTo(r * 0.95, -r * 0.4);
  g.bezierCurveTo(r * 1.0, -r * 0.2, r * 0.9, -r * 0.05, r * 0.7, 0);
  g.lineTo(-r * 0.2, 0);
  g.bezierCurveTo(r * 0.4, -r * 0.08, r * 0.75, -r * 0.15, r * 0.95, -r * 0.4);
  g.fill();
  disc(g, r * 1.02, -r * 1.12, r * 0.07, '#d2322a');
  g.restore();
};
/** six little shadows, cut out */
const things: ((g: G, r: number) => void)[] = [
  (g, r) => {
    /* a cat */
    g.beginPath();
    g.ellipse(0, r * 0.35, r * 0.42, r * 0.55, 0, 0, TAU);
    g.fill();
    g.beginPath();
    g.arc(0, -r * 0.35, r * 0.32, 0, TAU);
    g.fill();
    path(g, [-r * 0.32, -r * 0.4, -r * 0.3, -r * 0.85, -r * 0.04, -r * 0.6]);
    g.fill();
    path(g, [r * 0.32, -r * 0.4, r * 0.3, -r * 0.85, r * 0.04, -r * 0.6]);
    g.fill();
    g.lineWidth = r * 0.16;
    g.beginPath();
    g.arc(r * 0.45, r * 0.55, r * 0.35, 0.4, 3.6);
    g.stroke();
  },
  (g, r) => {
    /* an umbrella */
    g.beginPath();
    g.arc(0, -r * 0.05, r * 0.85, Math.PI, TAU);
    for (let i = 0; i < 4; i++) g.arc(r * 0.64 - i * r * 0.425, -r * 0.05, r * 0.212, 0, Math.PI, true);
    g.fill();
    g.lineWidth = r * 0.12;
    g.beginPath();
    g.moveTo(0, -r * 0.9);
    g.lineTo(0, r * 0.75);
    g.arc(-r * 0.18, r * 0.75, r * 0.18, 0, Math.PI);
    g.stroke();
  },
  (g, r) => {
    /* antlers on a wall */
    g.lineWidth = r * 0.17;
    g.lineCap = 'round';
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * r * 0.1, r * 0.3);
      g.quadraticCurveTo(s * r * 0.75, r * 0.15, s * r * 0.75, -r * 0.8);
      g.moveTo(s * r * 0.45, r * 0.1);
      g.lineTo(s * r * 0.35, -r * 0.55);
      g.moveTo(s * r * 0.7, -r * 0.1);
      g.lineTo(s * r * 1.0, -r * 0.4);
      g.stroke();
    }
    g.beginPath();
    g.ellipse(0, r * 0.45, r * 0.24, r * 0.42, 0, 0, TAU);
    g.fill();
  },
  (g, r) => {
    /* a kettle */
    g.beginPath();
    g.ellipse(0, r * 0.3, r * 0.6, r * 0.5, 0, 0, TAU);
    g.fill();
    path(g, [r * 0.4, r * 0.3, r * 1.0, -r * 0.2, r * 0.85, -r * 0.28, r * 0.35, -r * 0.02]);
    g.fill();
    g.lineWidth = r * 0.13;
    g.beginPath();
    g.arc(0, -r * 0.15, r * 0.5, Math.PI * 1.05, Math.PI * 1.95);
    g.stroke();
    disc(g, 0, -r * 0.22, r * 0.12, g.fillStyle as string);
  },
];
const COATS: Record<string, Coat> = {
  mothrun: {
    wood: '#141d30',
    edge: '#d8953a',
    board: '#0a1222',
    panel: '#182642',
    stripe: '#e9a83f',
    cap: '#f4c04a',
    cap2: '#f4c04a',
    ball: '#c8432c',
    glow: '#ffc96a',
    sign(g, w, h) {
      g.fillStyle = grad(g, 0, 0, 0, h, [0, '#102347', 0.7, '#1f4070', 1, '#2c5a86']);
      g.fillRect(0, 0, w, h);
      const x = w * 0.5,
        r = h * 0.2;
      path(
        g,
        [x - h * 0.2, h * 0.3, x + h * 0.2, h * 0.3, x + h * 1.9, h, x - h * 1.9, h],
        round(g, x, h * 0.3, h * 1.7, [0, 'rgba(255,214,120,.95)', 1, 'rgba(255,190,80,.12)']),
      );
      for (let i = 0; i < 9; i++) {
        const y = h * 0.92,
          u = w * (0.03 + i * 0.118);
        path(g, [u, y, u, y - h * 0.2, u + h * 0.16, y - h * 0.36, u + h * 0.32, y - h * 0.2, u + h * 0.32, y], '#0a1730');
        g.fillStyle = i % 3 ? '#ffce62' : '#0f2344';
        g.fillRect(u + h * 0.1, y - h * 0.15, h * 0.09, h * 0.09);
      }
      bulb(g, x, h * 0.32, r * 0.95);
      for (const [t, u, a] of [
        ['Moth', 0.255, -0.03],
        ['Run', 0.755, 0.03],
      ] as const) {
        g.save();
        g.translate(w * u, h * 0.5);
        g.rotate(a);
        g.fillStyle = '#7a2c12';
        words(g, t, h * 0.05, h * 0.07, w * 0.4, h * 0.82, CAP);
        g.fillStyle = grad(g, 0, -h * 0.4, 0, h * 0.4, [0, '#fff6d8', 0.55, '#ffd873', 1, '#f09a35']);
        words(g, t, 0, 0, w * 0.4, h * 0.82, CAP);
        g.restore();
      }
      const d = dice(5);
      for (let i = 0; i < 11; i++) {
        const a = d.r(0, TAU),
          q = d.r(0.35, 0.95) * h;
        moth(g, x + Math.cos(a) * q * 1.3, h * 0.36 + Math.sin(a) * q * 0.36, d.r(0.045, 0.09) * h, a + 1.57, '#fff2cf', '#8a5a2a');
      }
    },
    side(g, x, y, w, h, s) {
      const d = dice(s < 0 ? 11 : 23);
      if (s > 0) bulb(g, x + w * 0.5, y + h * 0.12, w * 0.15);
      for (let i = 0; i < 17; i++) {
        const k = i / 17,
          u = x + w * (0.5 + 0.34 * Math.sin(i * 2.4 + s)),
          v = y + h * (0.24 + k * 0.72);
        moth(g, u, v, w * lerp(0.07, 0.2, k) * d.r(0.8, 1.2), d.r(-0.6, 0.6), ['#c9924a', '#e9c98a', '#8a6238'][i % 3], '#2a1c14');
      }
    },
  },
  loonlake: {
    wood: '#0e2a33',
    edge: '#cfe0da',
    board: '#081b26',
    panel: '#0f3a48',
    stripe: '#7cc4c8',
    cap: '#e8efe8',
    cap2: '#e8efe8',
    ball: '#101418',
    glow: '#7ad2d8',
    sign(g, w, h) {
      g.fillStyle = grad(g, 0, 0, 0, h, [0, '#f3c98a', 0.45, '#e08a5a', 0.54, '#8a4a52', 0.55, '#2b6b78', 1, '#0a2c3a']);
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#1d3a3c';
      for (let i = 0; i < 60; i++) {
        const u = (i / 60) * w,
          q = h * (0.06 + 0.1 * Math.abs(Math.sin(i * 1.7)));
        path(g, [u - h * 0.05, h * 0.55, u, h * 0.55 - q, u + h * 0.05, h * 0.55]);
        g.fill();
      }
      g.strokeStyle = 'rgba(240,250,245,.5)';
      g.lineWidth = Math.max(1, h * 0.014);
      for (let i = 0; i < 5; i++) {
        g.beginPath();
        g.ellipse(w * 0.5, h * 0.66, h * (0.5 + i * 0.4), h * (0.06 + i * 0.055), 0, 0, TAU);
        g.stroke();
      }
      loon(g, w * 0.5, h * 0.66, h * 0.3);
      for (const [t, u] of [
        ['Loon', 0.24],
        ['Dive', 0.77],
      ] as const) {
        g.fillStyle = 'rgba(4,20,30,.75)';
        words(g, t, w * u + h * 0.03, h * 0.42, w * 0.4, h * 0.74, CAP);
        g.fillStyle = '#fbfdf6';
        words(g, t, w * u, h * 0.38, w * 0.4, h * 0.74, CAP);
        /* and once more, upside down, in the water */
        g.save();
        g.beginPath();
        g.rect(0, h * 0.7, w, h * 0.3);
        g.clip();
        g.translate(w * u, h * 1.03);
        g.scale(1, -0.55);
        g.fillStyle = 'rgba(210,240,240,.3)';
        words(g, t, 0, 0, w * 0.4, h * 0.74, CAP);
        g.restore();
      }
    },
    side(g, x, y, w, h, s) {
      /* the back of a loon, much too close */
      g.fillStyle = '#d6e6e2';
      const n = 11;
      for (let j = 0; j < n; j++)
        for (let i = 0; i < 4; i++) {
          const k = j / n,
            r = w * lerp(0.03, 0.085, k),
            u = x + w * (0.16 + i * 0.22 + (j & 1) * 0.1),
            v = y + h * (0.04 + k * 0.9);
          g.globalAlpha = 0.25 + 0.6 * k;
          g.beginPath();
          g.roundRect(u - r, v - r * 0.55, r * 2, r * 1.1, r * 0.3);
          g.fill();
        }
      g.globalAlpha = 1;
      if (s > 0)
        for (let i = 0; i < 6; i++)
          disc(g, x + w * (0.5 + 0.2 * Math.sin(i * 1.9)), y + h * (0.9 - i * 0.15), w * (0.03 + 0.012 * i), 'rgba(160,220,225,.45)');
    },
  },
  nightmail: {
    wood: '#22305a',
    edge: '#c93a36',
    board: '#101a38',
    panel: '#24376a',
    stripe: '#f6f1e2',
    cap: '#d8403c',
    cap2: '#d8403c',
    ball: '#f0a040',
    glow: '#a9c0f0',
    sign(g, w, h) {
      /* the front of an envelope */
      g.fillStyle = '#f5ecd6';
      g.fillRect(0, 0, w, h);
      const n = Math.round(w / (h * 0.2));
      for (let i = 0; i < n; i++)
        for (const v of [0, h * 0.91]) {
          const u = (i / n) * w,
            q = w / n;
          path(g, [u, v, u + q * 0.5, v, u + q * 0.3, v + h * 0.09, u - q * 0.2, v + h * 0.09], i & 1 ? '#c93a36' : '#33508c');
        }
      g.fillStyle = '#1f2c50';
      g.save();
      g.translate(w * 0.42, h * 0.53);
      g.rotate(-0.025);
      words(g, 'Rural Route', 0, 0, w * 0.6, h * 0.66, PM);
      g.restore();
      /* the stamp: somebody at a window */
      const x = w * 0.885,
        y = h * 0.5,
        r = h * 0.33;
      g.fillStyle = '#fff';
      g.fillRect(x - r, y - r * 1.06, r * 2, r * 2.12);
      g.fillStyle = '#24376a';
      g.fillRect(x - r * 0.86, y - r * 0.92, r * 1.72, r * 1.84);
      g.fillStyle = '#ffdf8e';
      g.fillRect(x - r * 0.5, y - r * 0.6, r, r * 1.1);
      g.save();
      g.translate(x, y + r * 0.05);
      g.fillStyle = g.strokeStyle = '#24376a';
      things[0](g, r * 0.44);
      g.restore();
      g.fillStyle = '#fff';
      words(g, '1 QUARTER', x, y + r * 0.76, r * 1.5, r * 0.26, OV, 800);
      /* the postmark */
      g.strokeStyle = 'rgba(40,30,50,.72)';
      g.lineWidth = Math.max(1, h * 0.018);
      for (const q of [0.33, 0.25]) {
        g.beginPath();
        g.arc(w * 0.775, h * 0.5, h * q, 0, TAU);
        g.stroke();
      }
      for (let i = 0; i < 4; i++) {
        g.beginPath();
        for (let j = 0; j <= 20; j++) g.lineTo(w * 0.775 + h * 0.33 + (j / 20) * h * 0.9, h * (0.36 + i * 0.09) + Math.sin(j * 0.9) * h * 0.018);
        g.stroke();
      }
      g.fillStyle = 'rgba(40,30,50,.8)';
      words(g, 'JAN 9', w * 0.775, h * 0.46, h * 0.42, h * 0.13, OV, 800);
      words(g, '5 AM', w * 0.775, h * 0.59, h * 0.4, h * 0.11, OV, 800);
    },
    side(g, x, y, w, h, s) {
      for (let i = 0; i < 4; i++) {
        const v = y + h * (0.04 + i * 0.245),
          u = x + w * 0.2,
          q = w * 0.6,
          t = (i + (s > 0 ? 2 : 0)) % 4,
          on = (i + (s > 0 ? 1 : 0)) % 3 !== 2;
        g.fillStyle = on ? '#ffe2a0' : '#1b294f';
        g.fillRect(u, v, q, q);
        g.save();
        g.translate(u + q / 2, v + q * 0.52);
        g.fillStyle = g.strokeStyle = on ? '#4a2c1c' : '#101a38';
        things[t](g, q * 0.36);
        g.restore();
        g.strokeStyle = on ? '#f6f7ff' : '#33467c';
        g.lineWidth = w * 0.035;
        g.strokeRect(u, v, q, q);
        g.lineWidth = w * 0.018;
        g.beginPath();
        g.moveTo(u + q / 2, v);
        g.lineTo(u + q / 2, v + q);
        g.stroke();
      }
    },
  },
  sawmill: {
    wood: '#5a2c22',
    edge: '#f0b24a',
    board: '#26161a',
    panel: '#7a3a26',
    stripe: '#f0b24a',
    cap: '#c8402e',
    cap2: '#3f8a4c',
    ball: '#f4cf8e',
    glow: '#ffb060',
    sign(g, w, h) {
      g.fillStyle = grad(g, 0, 0, 0, h, [0, '#c8402e', 0.5, '#ec8a34', 1, '#f8c45c']);
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#3a1a20';
      for (let i = 0; i < 46; i++) {
        const u = (i / 45) * w,
          q = h * (0.24 + 0.2 * Math.abs(Math.sin(i * 2.3)));
        path(g, [u - h * 0.13, h, u, h - q, u + h * 0.13, h]);
        g.fill();
      }
      /* letters of new wood, and a saw through all of them: what is under the blade has slipped a little */
      const y = h * 0.66,
        half = (top: boolean) => {
          g.save();
          g.beginPath();
          top ? g.rect(0, 0, w, y) : g.rect(0, y, w, h - y);
          g.clip();
          const x = w * 0.5 + (top ? 0 : h * 0.09);
          for (const [dx, dy] of [
            [-0.05, 0],
            [0.05, 0],
            [0, -0.045],
            [0, 0.05],
            [0.07, 0.07],
          ]) {
            g.fillStyle = '#3a1210';
            words(g, 'SAW MILL', x + h * dx, h * (0.56 + dy), w * 0.84, h * 0.92, OV, 900);
          }
          g.fillStyle = grad(g, 0, h * 0.2, 0, h * 0.9, [0, '#fffaf0', 0.6, '#ffe9bc', 1, '#f3c47c']);
          words(g, 'SAW MILL', x, h * 0.56, w * 0.84, h * 0.92, OV, 900);
          g.restore();
        };
      half(true);
      half(false);
      g.fillStyle = grad(g, 0, y - h * 0.06, 0, y + h * 0.07, [0, '#ffffff', 0.4, '#c4c8cc', 1, '#7c8086']);
      g.beginPath();
      g.moveTo(w * 0.03, y - h * 0.055);
      g.lineTo(w * 0.97, y - h * 0.055);
      const n = 64;
      for (let i = n; i >= 0; i--) g.lineTo(w * (0.03 + (0.94 * i) / n), y + (i & 1 ? h * 0.085 : h * 0.02));
      g.closePath();
      g.fill();
      for (const u of [0.026, 0.974]) {
        g.fillStyle = '#6a3a1e';
        g.beginPath();
        g.roundRect(w * u - h * 0.05, y - h * 0.32, h * 0.1, h * 0.52, h * 0.04);
        g.fill();
      }
    },
    side(g, x, y, w, h, s) {
      const cx = s < 0 ? x : x + w;
      g.save();
      g.beginPath();
      g.rect(x, y, w, h);
      g.clip();
      for (let i = 13; i > 0; i--) {
        disc(g, cx, y + h * 0.52, w * 0.09 * i, i === 13 ? '#5a2c1e' : i & 1 ? '#d89a58' : '#eec080', w * 0.17 * i);
      }
      g.strokeStyle = '#a0623a';
      g.lineWidth = Math.max(1, w * 0.012);
      for (let i = 0; i < 4; i++) {
        g.beginPath();
        g.moveTo(cx, y + h * 0.52);
        g.lineTo(cx - s * w, y + h * (0.2 + i * 0.22));
        g.stroke();
      }
      g.restore();
    },
  },
  rustbelt: {
    wood: '#3a1d1a',
    edge: '#d9803a',
    board: '#1d1116',
    panel: '#54271e',
    stripe: '#f2b659',
    cap: '#e8d05c',
    cap2: '#e8d05c',
    ball: '#263248',
    glow: '#ff9a4a',
    sign(g, w, h) {
      g.fillStyle = grad(g, 0, 0, 0, h, [0, '#3b1f24', 0.35, '#8a3c26', 0.7, '#dc8238', 1, '#f6c46a']);
      g.fillRect(0, 0, w, h);
      disc(g, w * 0.5, h * 0.72, h * 0.5, '#fff0cc');
      g.fillStyle = '#5a281e';
      g.beginPath();
      g.moveTo(0, h);
      for (let i = 0; i <= 40; i++) g.lineTo((i / 40) * w, h * (0.74 - 0.08 * Math.sin(i * 0.5) - 0.05 * Math.sin(i * 1.3)));
      g.lineTo(w, h);
      g.fill();
      for (const u of [0.46, 0.485, 0.51, 0.535]) {
        g.fillStyle = '#3b1f24';
        g.fillRect(w * u, h * 0.26, w * 0.011, h * 0.5);
        for (let i = 0; i < 5; i++) disc(g, w * (u + 0.004 - i * 0.008), h * (0.2 - i * 0.045), h * (0.035 + i * 0.012), 'rgba(80,60,60,.55)');
      }
      /* a letter in every car */
      const l = 'RUST BELT',
        q = (w * 0.98) / l.length;
      g.fillStyle = '#1d1116';
      g.fillRect(0, h * 0.95, w, h * 0.05);
      [...l].forEach((c, i) => {
        const x = w * 0.01 + q * (i + 0.5);
        if (c === ' ') return;
        path(g, [x - q * 0.46, h * 0.6, x + q * 0.46, h * 0.6, x + q * 0.36, h * 0.84, x - q * 0.36, h * 0.84], '#263248');
        g.fillStyle = '#9db8c0';
        g.fillRect(x - q * 0.47, h * 0.585, q * 0.94, h * 0.03);
        for (const s of [-1, 1]) disc(g, x + s * q * 0.24, h * 0.89, h * 0.065, '#141015');
        g.fillStyle = '#2a1014';
        words(g, c, x + h * 0.03, h * 0.47, q * 0.9, h * 0.68, OV, 900);
        g.fillStyle = grad(g, 0, h * 0.08, 0, h * 0.76, [0, '#ffe6a8', 0.6, '#ee9440', 1, '#c65a24']);
        words(g, c, x, h * 0.44, q * 0.9, h * 0.68, OV, 900);
      });
    },
    side(g, x, y, w, h, s) {
      /* a track that goes away */
      const top = x + w * (0.5 + s * 0.1),
        P = (k: number, u: number) => [lerp(top, x + w * 0.5, k) + u * w * lerp(0.05, 0.42, k * k), y + h * (0.05 + 0.93 * k)];
      for (let i = 0; i < 22; i++) {
        const k = (i / 22) ** 1.6,
          [a, v] = P(k, -1.25),
          [b] = P(k, 1.25);
        g.fillStyle = '#6e3326';
        g.fillRect(a, v, b - a, Math.max(1.5, h * 0.014 * (0.3 + k)));
      }
      for (const u of [-1, 1]) {
        g.strokeStyle = '#b8c8cc';
        g.lineWidth = Math.max(1.2, w * 0.03);
        g.beginPath();
        for (let i = 0; i <= 20; i++) g.lineTo(...(P(i / 20, u) as [number, number]));
        g.stroke();
      }
      disc(g, top, y + h * 0.05, w * 0.1, round(g, top, y + h * 0.05, w * 0.1, [0, '#fff6d8', 0.4, '#ffd36a', 1, 'rgba(255,160,60,0)']));
    },
  },
  muskiepatrol: {
    wood: '#1c3a34',
    edge: '#e0b050',
    board: '#0d1b21',
    panel: '#22474a',
    stripe: '#f0c070',
    cap: '#3f74cc',
    cap2: '#3f74cc',
    ball: '#d8703c',
    glow: '#86c0a8',
    sign(g, w, h) {
      g.fillStyle = grad(g, 0, 0, 0, h, [0, '#5a2c40', 0.3, '#c8603c', 0.5, '#f4c070', 0.51, '#2f7068', 1, '#0d2a34']);
      g.fillRect(0, 0, w, h);
      /* one fish, as long as the sign */
      const y = (u: number) => h * (0.6 + 0.04 * Math.sin(u * 5)),
        k = (u: number) => h * 0.27 * (u < 0.2 ? 0.2 + 0.8 * Math.sin((u / 0.2) * 1.57) : u < 0.7 ? 1 : lerp(1, 0.26, (u - 0.7) / 0.22));
      g.fillStyle = grad(g, 0, h * 0.3, 0, h * 0.9, [0, '#3c5c2c', 0.6, '#88a044', 1, '#dfe2a8']);
      g.beginPath();
      for (let i = 0; i <= 46; i++) g.lineTo(w * (0.03 + 0.9 * (i / 50)), y(i / 50) - k(i / 50));
      g.lineTo(w * 0.975, h * 0.3);
      g.lineTo(w * 0.95, h * 0.6);
      g.lineTo(w * 0.975, h * 0.92);
      for (let i = 46; i >= 0; i--) g.lineTo(w * (0.03 + 0.9 * (i / 50)), y(i / 50) + k(i / 50));
      g.fill();
      disc(g, w * 0.125, h * 0.5, h * 0.05, '#ffe9a0');
      disc(g, w * 0.125, h * 0.5, h * 0.026, '#101010');
      g.fillStyle = '#0c1a20';
      words(g, 'Muskie Patrol', w * 0.53 + h * 0.035, h * 0.55, w * 0.74, h * 0.8, CAP);
      g.fillStyle = '#fff6dc';
      words(g, 'Muskie Patrol', w * 0.53, h * 0.51, w * 0.74, h * 0.8, CAP);
      disc(
        g,
        w * 0.93,
        h * 0.16,
        h * 0.34,
        round(g, w * 0.93, h * 0.16, h * 0.34, [0, 'rgba(120,170,255,.95)', 0.3, 'rgba(70,120,240,.7)', 1, 'rgba(60,110,240,0)']),
      );
    },
    side(g, x, y, w, h, s) {
      /* a ruler, for whoever does not believe it */
      const u = s < 0 ? x + w * 0.1 : x + w * 0.62;
      g.fillStyle = '#e8c884';
      g.fillRect(u, y, w * 0.28, h);
      g.fillStyle = '#3a2a1a';
      for (let i = 0; i < 48; i++) {
        const v = y + (i / 48) * h,
          big = i % 4 === 0;
        g.fillRect(s < 0 ? u + w * (big ? 0.1 : 0.17) : u, v, w * (big ? 0.18 : 0.11), Math.max(1, h * 0.0022));
        if (big && i) {
          g.font = `800 ${w * 0.085}px ${OV}`;
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(String(i), s < 0 ? u + w * 0.05 : u + w * 0.235, v);
        }
      }
      const cx = s < 0 ? x + w * 0.68 : x + w * 0.3;
      g.fillStyle = grad(g, cx - w * 0.16, 0, cx + w * 0.16, 0, [0, '#3c5c2c', 0.7, '#88a044', 1, '#dfe2a8']);
      g.beginPath();
      for (let i = 0; i <= 40; i++) {
        const q = i / 40;
        g.lineTo(
          cx - w * 0.17 * (q < 0.2 ? 0.2 + 0.8 * Math.sin((q / 0.2) * 1.57) : q < 0.7 ? 1 : lerp(1, 0.2, (q - 0.7) / 0.3)),
          y + h * (0.03 + q * 0.86),
        );
      }
      g.lineTo(cx - w * 0.2, y + h * 0.98);
      g.lineTo(cx + w * 0.2, y + h * 0.98);
      for (let i = 40; i >= 0; i--) {
        const q = i / 40;
        g.lineTo(
          cx + w * 0.17 * (q < 0.2 ? 0.2 + 0.8 * Math.sin((q / 0.2) * 1.57) : q < 0.7 ? 1 : lerp(1, 0.2, (q - 0.7) / 0.3)),
          y + h * (0.03 + q * 0.86),
        );
      }
      g.fill();
      disc(g, cx - w * 0.06, y + h * 0.14, w * 0.03, '#ffe9a0');
      disc(g, cx - w * 0.06, y + h * 0.14, w * 0.015, '#101010');
    },
  },
  coppercage: {
    wood: '#38221f',
    edge: '#58b894',
    board: '#171015',
    panel: '#4c2c22',
    stripe: '#d8783a',
    cap: '#58b894',
    cap2: '#58b894',
    ball: '#e8a050',
    glow: '#f0ac60',
    sign(g, w, h) {
      g.fillStyle = grad(g, 0, 0, 0, h, [0, '#4a332c', 1, '#241a1e']);
      g.fillRect(0, 0, w, h);
      const d = dice(18);
      for (let i = 0; i < 70; i++) disc(g, d.r(0, w), d.r(0, h), h * d.r(0.02, 0.09), d.pick(['#5a4036', '#33252a', '#6a4c3c']), h * d.r(0.02, 0.05));
      for (const [y, c, l] of [
        [0.86, '#2f7a66', 0.11],
        [0.84, '#58b894', 0.05],
        [0.14, '#8a4a28', 0.09],
        [0.13, '#e08a48', 0.04],
      ] as const) {
        g.strokeStyle = c;
        g.lineWidth = h * l;
        g.beginPath();
        for (let i = 0; i <= 60; i++) g.lineTo((i / 60) * w, h * (y + 0.05 * Math.sin(i * 0.7) + 0.03 * Math.sin(i * 1.9)));
        g.stroke();
      }
      const x = w * 0.565;
      g.fillStyle = '#0c080c';
      g.fillRect(x - h * 0.36, 0, h * 0.72, h);
      disc(g, x, h * 0.6, h * 0.5, round(g, x, h * 0.62, h * 0.5, [0, 'rgba(255,200,110,.8)', 1, 'rgba(255,170,70,0)']));
      g.fillStyle = '#b8b4b0';
      g.fillRect(x - h * 0.01, 0, h * 0.02, h * 0.24);
      path(g, [x - h * 0.27, h * 0.32, x, h * 0.18, x + h * 0.27, h * 0.32], '#8a8690');
      g.fillRect(x - h * 0.27, h * 0.86, h * 0.54, h * 0.05);
      disc(g, x, h * 0.6, h * 0.07, '#fff6d8');
      g.fillStyle = '#c8c4c0';
      for (let i = 0; i <= 6; i++) g.fillRect(x - h * 0.27 + i * h * 0.087, h * 0.32, h * 0.016, h * 0.55);
      for (const [t, u, m, c] of [
        ['Copper', 0.26, 0.42, [0, '#ffe0b0', 0.5, '#f09850', 1, '#b85a28']],
        ['Cage', 0.82, 0.28, [0, '#d8fff0', 0.5, '#68c8a4', 1, '#2f7a66']],
      ] as const) {
        g.fillStyle = '#120a0e';
        words(g, t, w * u + h * 0.035, h * 0.56, w * m, h * 0.84, CAP);
        g.fillStyle = grad(g, 0, h * 0.14, 0, h * 0.86, c as any);
        words(g, t, w * u, h * 0.52, w * m, h * 0.84, CAP);
      }
    },
    side(g, x, y, w, h, s) {
      const cx = x + w * 0.5,
        v = y + h * (s < 0 ? 0.62 : 0.3);
      g.fillStyle = '#0a0709';
      g.fillRect(cx - w * 0.3, y, w * 0.6, h);
      g.fillStyle = '#6a4a36';
      for (let i = 0; i < 14; i++) g.fillRect(cx - w * 0.36, y + (i / 14) * h, w * 0.72, h * 0.012);
      g.fillStyle = '#8c8a88';
      g.fillRect(cx - w * 0.012, y, w * 0.024, v - y);
      disc(g, cx, v + w * 0.3, w * 0.5, round(g, cx, v + w * 0.3, w * 0.5, [0, 'rgba(255,200,110,.6)', 1, 'rgba(255,170,70,0)']));
      path(g, [cx - w * 0.24, v + w * 0.1, cx, v - w * 0.04, cx + w * 0.24, v + w * 0.1], '#8a8690');
      g.fillRect(cx - w * 0.24, v + w * 0.58, w * 0.48, w * 0.05);
      disc(g, cx, v + w * 0.36, w * 0.05, '#fff6d8');
      for (let i = 0; i <= 5; i++) g.fillRect(cx - w * 0.24 + i * w * 0.093, v + w * 0.1, w * 0.014, w * 0.5);
    },
  },
  starpike: {
    wood: '#1b1c2a',
    edge: '#6a6c80',
    board: '#0c0d18',
    panel: '#20223a',
    stripe: '#5a60a0',
    cap: '#9a9ab0',
    cap2: '#9a9ab0',
    ball: '#3a3c50',
    glow: '#8a94d8',
    sign(g, w, h) {
      g.fillStyle = grad(g, 0, 0, 0, h, [0, '#101428', 1, '#28346a']);
      g.fillRect(0, 0, w, h);
      const d = dice(9);
      for (let i = 0; i < 70; i++) disc(g, d.r(0, w), d.r(0, h), h * d.r(0.006, 0.02), '#8f9ad0');
      /* a pike, long and in no hurry */
      g.fillStyle = '#4a5aa0';
      g.beginPath();
      g.moveTo(w * 0.93, h * 0.5);
      g.bezierCurveTo(w * 0.8, h * 0.28, w * 0.4, h * 0.3, w * 0.16, h * 0.46);
      g.lineTo(w * 0.07, h * 0.28);
      g.lineTo(w * 0.1, h * 0.52);
      g.lineTo(w * 0.07, h * 0.76);
      g.lineTo(w * 0.16, h * 0.58);
      g.bezierCurveTo(w * 0.4, h * 0.74, w * 0.8, h * 0.72, w * 0.93, h * 0.54);
      g.closePath();
      g.fill();
      disc(g, w * 0.855, h * 0.46, h * 0.045, '#dfe6ff');
      g.save();
      g.transform(1, 0, -0.18, 1, h * 0.09, 0);
      g.fillStyle = '#0a0c1a';
      words(g, 'Star Pike', w * 0.5 + h * 0.04, h * 0.57, w * 0.66, h * 0.78, CAP);
      g.fillStyle = '#c3cbf0';
      words(g, 'Star Pike', w * 0.5, h * 0.53, w * 0.66, h * 0.78, CAP);
      g.restore();
    },
    side(g, x, y, w, h, s) {
      const d = dice(s < 0 ? 3 : 4);
      for (let i = 0; i < 40; i++) disc(g, x + w * d.r(0.05, 0.95), y + h * d.r(0, 1), w * d.r(0.004, 0.016), 'rgba(150,165,225,.7)');
      g.strokeStyle = 'rgba(110,125,190,.5)';
      g.lineWidth = Math.max(1, w * 0.014);
      for (let i = 0; i < 9; i++) {
        g.beginPath();
        g.ellipse(x + w * 0.5, y + h * (0.1 + i * 0.1), w * (0.12 + 0.04 * i), h * 0.012, 0, 0, TAU);
        g.stroke();
      }
    },
  },
};
export const coat = (id: string) => COATS[id] ?? COATS.starpike;
/** the lit sign of a machine, for whoever builds a cabinet out in the room: any size, about five times as wide as it is high */
export const sign = (id: string, g: G, w: number, h: number) => coat(id).sign(g, w, h);
const pics = new Map<string, HTMLCanvasElement>();
/** fine dust and scratches, so that nothing looks like plastic that has never been touched */
function dust(): HTMLCanvasElement {
  let c = pics.get('dust');
  if (!c) {
    c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d')!,
      d = dice(77),
      im = g.createImageData(256, 256);
    for (let i = 0; i < 65536; i++) {
      const v = d();
      im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v > 0.5 ? 255 : 0;
      im.data[i * 4 + 3] = Math.abs(v - 0.5) * 34;
    }
    g.putImageData(im, 0, 0);
    g.strokeStyle = 'rgba(255,255,255,.07)';
    for (let i = 0; i < 26; i++) {
      const x = d.r(0, 256),
        y = d.r(0, 256),
        a = d.r(0, 6.3),
        l = d.r(6, 40);
      g.lineWidth = d.r(0.4, 1);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      g.stroke();
    }
    pics.set('dust', c);
  }
  return c;
}
const screw = (g: G, x: number, y: number, r: number) => {
  disc(g, x, y + r * 0.2, r * 1.15, 'rgba(0,0,0,.5)');
  disc(g, x, y, r, round(g, x - r * 0.3, y - r * 0.4, r * 1.5, [0, '#d8d6cc', 1, '#5a584e']));
  g.strokeStyle = '#2c2a24';
  g.lineWidth = r * 0.28;
  const a = (x * 7 + y * 3) % 3;
  g.beginPath();
  g.moveTo(x - Math.cos(a) * r * 0.7, y - Math.sin(a) * r * 0.7);
  g.lineTo(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7);
  g.stroke();
};
/** everything that stands still. `d`: device pixels for a CSS pixel. `dead`: nobody has paid for the bulb behind the sign */
export function paintFront(g: G, L: Layout, c: Cart, d: number, dead = false) {
  const K = coat(c.id),
    { w, h, tube: T, sign: S, board: B, panel: P } = L;
  g.setTransform(d, 0, 0, d, 0, 0);
  g.clearRect(0, 0, w, h);
  /* the room goes back */
  g.fillStyle = round(g, w / 2, h * 0.45, Math.hypot(w, h) * 0.6, [0, 'rgba(5,5,12,.35)', 1, 'rgba(3,3,8,.86)']);
  g.fillRect(0, 0, w, h);
  const grain = () => {
      const q = g.createPattern(dust(), 'repeat')!;
      g.fillStyle = q;
    },
    x0 = Math.min(S.w ? S.x : B.x, B.x) - (L.kind === 'desk' ? h * 0.022 : 0),
    x1 = w - x0;
  // the wooden sides, a little wider at the bottom because it is nearer
  if (L.kind === 'desk') {
    const e = (P.w - (x1 - x0)) / 2 + h * 0.02,
      e0 = h * 0.012;
    path(g, [x0 - e0, 0, x1 + e0, 0, x1 + e, h, x0 - e, h], grad(g, x0, 0, x1, 0, [0, '#000', 0.02, K.wood, 0.98, K.wood, 1, '#000']));
    grain();
    path(g, [x0 - e0, 0, x1 + e0, 0, x1 + e, h, x0 - e, h]);
    g.fill();
    for (const s of [-1, 1]) {
      const a = s < 0 ? x0 - e0 : x1 + e0,
        b = s < 0 ? x0 - e : x1 + e,
        t = h * 0.011 * s;
      path(
        g,
        [a, 0, a + t, 0, b + t, h, b, h],
        grad(g, Math.min(a, a + t), 0, Math.max(a, a + t), 0, [0, '#1a120c', 0.35, K.edge, 0.6, '#fff', 0.7, K.edge, 1, '#1a120c']),
      );
    }
  } else {
    g.fillStyle = K.wood;
    g.fillRect(0, 0, w, h);
    grain();
    g.fillRect(0, 0, w, h);
  }
  // the printed board round the glass
  g.save();
  g.beginPath();
  g.rect(B.x, B.y, B.w, B.h);
  g.clip();
  g.fillStyle = K.board;
  g.fillRect(B.x, B.y, B.w, B.h);
  const mg = T.x - B.x;
  if (L.kind === 'desk' && mg > 30) {
    const m = mg * 0.86,
      o = mg * 0.05;
    if (L.card && L.card.w < T.w) {
      K.side(g, T.x + T.w + o + mg * 0.06, B.y + h * 0.02, m, B.h - h * 0.05, 1);
      g.save();
      g.globalAlpha = 0.6;
      K.side(g, B.x + o, B.y + h * 0.02, m, B.h - h * 0.05, -1);
      g.restore();
    } else {
      K.side(g, B.x + o, B.y + h * 0.03, m, B.h - h * 0.06, -1);
      K.side(g, T.x + T.w + o, B.y + h * 0.03, m, B.h - h * 0.06, 1);
    }
  }
  grain();
  g.fillRect(B.x, B.y, B.w, B.h);
  // the light of the glass on it, and the light of the sign
  g.globalCompositeOperation = 'lighter';
  g.fillStyle = round(g, T.x + T.w / 2, T.y + T.h / 2, Math.hypot(T.w, T.h) * 0.72, [0.6, K.glow + '3a', 1, K.glow + '00']);
  g.fillRect(B.x, B.y, B.w, B.h);
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = grad(g, 0, B.y, 0, B.y + h * 0.1, [0, 'rgba(0,0,0,.75)', 1, 'rgba(0,0,0,0)']);
  g.fillRect(B.x, B.y, B.w, h * 0.1);
  g.restore();
  // the hole the tube looks out of
  const r = Math.min(T.w, T.h) * 0.045,
    f = L.kind === 'flat' ? h * 0.02 : h * 0.016;
  g.fillStyle = '#050506';
  g.beginPath();
  g.roundRect(T.x - f, T.y - f, T.w + f * 2, T.h + f * 2, r + f);
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,.10)';
  g.lineWidth = Math.max(1, h * 0.0016);
  g.stroke();
  g.strokeStyle = K.glow + '55';
  g.lineWidth = Math.max(1, h * 0.002);
  g.beginPath();
  g.roundRect(T.x - f * 0.35, T.y - f * 0.35, T.w + f * 0.7, T.h + f * 0.7, r + f * 0.35);
  g.stroke();
  // the card
  if (L.card) card(g, L.card, c, L.kind);
  // the panel
  if (L.kind !== 'flat') panel(g, L, K);
  else {
    for (const s of [-1, 1]) {
      const x = s < 0 ? 0 : B.x + B.w,
        q = B.x;
      g.save();
      g.beginPath();
      g.rect(x, 0, q, h);
      g.clip();
      g.fillStyle = grad(g, x, 0, x + q, 0, [0, K.panel, 1, K.wood]);
      g.fillRect(x, 0, q, h);
      g.globalAlpha = 0.35;
      K.side(g, x + q * 0.1, h * 0.04, q * 0.8, h * 0.9, s);
      g.restore();
      grain();
      g.fillRect(x, 0, q, h);
    }
    for (const b of [L.stick, ...L.buttons]) disc(g, b.x, b.y, b.r * 2.3, 'rgba(8,8,14,.6)');
  }
  if (c.shut === 'stick') {
    /* two strips of tape over the hole. It says what is known */
    const q = L.stick;
    g.save();
    g.translate(q.x, q.y + q.r * 0.8);
    for (const a of [0.5, -0.42]) {
      g.save();
      g.rotate(a);
      g.fillStyle = 'rgba(214,190,130,.92)';
      g.fillRect(-q.r * 2.1, -q.r * 0.36, q.r * 4.2, q.r * 0.72);
      g.restore();
    }
    g.fillStyle = '#4a2c1a';
    g.rotate(-0.06);
    words(g, 'ask Curtis', 0, 0, q.r * 3, q.r * 0.8, PM);
    g.restore();
  }
  // the sign on top
  if (S.w) {
    let q = pics.get('sign' + c.id);
    const W = Math.round(S.w * d),
      H = Math.round(S.h * d);
    if (!q || q.width !== W || q.height !== H) {
      q = document.createElement('canvas');
      q.width = W;
      q.height = H;
      K.sign(q.getContext('2d')!, W, H);
      pics.set('sign' + c.id, q);
    }
    g.drawImage(q, S.x, S.y, S.w, S.h);
    if (dead) {
      g.fillStyle = 'rgba(4,4,10,.72)';
      g.fillRect(S.x, S.y, S.w, S.h);
    } else {
      /* two tubes behind it: one is older */
      g.globalCompositeOperation = 'lighter';
      for (const [u, v] of [
        [0.27, 0.2],
        [0.74, 0.15],
      ])
        ((g.fillStyle = round(g, S.x + S.w * u, S.y + S.h * 0.5, S.w * 0.3, [0, `rgba(255,240,210,${v})`, 1, 'rgba(255,240,210,0)'])),
          g.fillRect(S.x, S.y, S.w, S.h));
      g.globalCompositeOperation = 'source-over';
    }
    g.fillStyle = grad(g, 0, S.y, 0, S.y + S.h, [0, 'rgba(0,0,0,.45)', 0.16, 'rgba(0,0,0,0)', 0.86, 'rgba(0,0,0,0)', 1, 'rgba(0,0,0,.4)']);
    g.fillRect(S.x, S.y, S.w, S.h);
    const t = Math.max(3, h * 0.009);
    g.fillStyle = grad(g, 0, S.h - t * 0.4, 0, S.h + t, [0, '#e8e6de', 0.4, '#8c8a82', 1, '#2c2a26']);
    g.fillRect(S.x, S.h - t * 0.4, S.w, t * 1.4);
    for (const u of [0.02, 0.98]) screw(g, S.x + S.w * u, S.h + t * 0.3, t * 0.5);
  }
}
function card(g: G, C: Box, c: Cart, kind: Layout['kind']) {
  const wide = C.w > C.h * 2,
    old = '#f1e8cf';
  g.save();
  g.fillStyle = 'rgba(0,0,0,.45)';
  g.fillRect(C.x + 2, C.y + 3, C.w, C.h);
  g.fillStyle = grad(g, C.x, C.y, C.x + C.w, C.y + C.h, [0, old, 1, '#dccfae']);
  g.fillRect(C.x, C.y, C.w, C.h);
  /* sellotape, long since brown */
  g.fillStyle = 'rgba(190,150,80,.45)';
  const t = Math.min(C.w, C.h) * 0.2;
  g.fillRect(C.x + C.w / 2 - t, C.y - t * 0.3, t * 2, t * 0.62);
  g.fillStyle = '#2a2018';
  g.textBaseline = 'alphabetic';
  g.textAlign = 'left';
  let px = wide ? Math.min(C.h * 0.17, C.w * 0.045) : Math.min(C.w * 0.098, 15);
  /* every rule in rows of its own. On a wide card there are two columns, and no rule is cut in half */
  const lay = () => {
    const w = (wide ? C.w / 2 : C.w) - px * 1.7,
      gap = px * (wide ? 0.22 : 0.62);
    g.font = `600 ${px}px ${OV}`;
    const rules = c.card.map((line) => {
        const rows = [''];
        for (const q of line.split(' ')) {
          const r = rows[rows.length - 1];
          if (r && g.measureText(r + ' ' + q).width > w) rows.push(q);
          else rows[rows.length - 1] = r ? r + ' ' + q : q;
        }
        return rows;
      }),
      high = (l: string[][]) => l.reduce((a, r) => a + r.length * px * 1.2 + gap, 0),
      both = (n: number) => Math.max(high(rules.slice(0, n)), high(rules.slice(n)));
    let cut = rules.length;
    if (wide) for (let n = rules.length - 1; n > 0; n--) if (both(n) < both(cut)) cut = n;
    return { rules, gap, cut, tall: both(cut) };
  };
  let text = lay();
  while (wide && px > 7 && text.tall > C.h - px * 1.4) {
    px *= 0.96;
    text = lay();
  }
  const m = px * 0.9,
    top = C.y + (wide ? (C.h - text.tall) / 2 + px * 0.95 : m + px * 1.1);
  let x = C.x + m,
    y = top;
  if (!wide) {
    g.font = `400 ${px * 1.25}px ${CAP}`;
    g.fillText(c.name, x, y);
    y += px * 1.75;
  }
  g.font = `600 ${px}px ${OV}`;
  text.rules.forEach((rows, i) => {
    if (i === text.cut) ((x = C.x + C.w / 2 + m * 0.5), (y = top));
    for (const r of rows) {
      g.fillText(r, x, y);
      y += px * 1.2;
    }
    y += text.gap;
  });
  if (!wide && y < C.y + C.h - px * 2.4) {
    g.fillStyle = '#a8402c';
    g.font = `400 ${px * 1.05}px ${PM}`;
    g.save();
    g.translate(C.x + m, C.y + C.h - px * 0.9);
    g.rotate(-0.04);
    g.fillText('1 play = 1 quarter', 0, 0);
    g.restore();
  }
  if (kind === 'desk') {
    /* somebody has put a cup on it */
    g.strokeStyle = 'rgba(130,80,30,.22)';
    g.lineWidth = px * 0.25;
    g.beginPath();
    g.arc(C.x + C.w * 0.86, C.y + C.h * (wide ? 0.6 : 0.82), px * 1.7, 0.4, 5.6);
    g.stroke();
  }
  g.restore();
}
function panel(g: G, L: Layout, K: Coat) {
  const { panel: P, board: B, h, w } = L,
    desk = L.kind === 'desk',
    a = desk ? B.x : 0,
    b = desk ? B.x + B.w : w,
    x0 = P.x,
    x1 = P.x + P.w,
    shape = [a, P.y, b, P.y, x1, h, x0, h];
  g.save();
  path(g, shape, grad(g, 0, P.y, 0, h, [0, '#0a0a10', 0.06, K.panel, 0.8, K.panel, 1, '#0a0a10']));
  g.clip();
  /* stripes that run towards you */
  const m = w / 2;
  for (const [u, t] of [
    [-0.42, 0.035],
    [-0.36, 0.014],
    [0.36, 0.014],
    [0.42, 0.035],
  ]) {
    const p = m + (b - a) * u,
      q = m + (x1 - x0) * u * 1.12,
      k = (b - a) * t;
    path(g, [p - k / 2, P.y, p + k / 2, P.y, q + k * 0.7, h, q - k * 0.7, h], K.stripe);
  }
  g.fillStyle = grad(g, 0, P.y, 0, h, [0, 'rgba(0,0,0,.6)', 0.18, 'rgba(0,0,0,0)', 0.7, 'rgba(0,0,0,0)', 1, 'rgba(0,0,0,.72)']);
  g.fillRect(x0, P.y, P.w, P.h);
  /* what the glass throws down here */
  g.globalCompositeOperation = 'lighter';
  g.fillStyle = round(g, m, P.y - P.h * 0.2, P.w * 0.5, [0, K.glow + '55', 1, K.glow + '00']);
  g.fillRect(x0, P.y, P.w, P.h);
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = g.createPattern(dust(), 'repeat')!;
  g.fillRect(x0, P.y, P.w, P.h);
  /* thousands of hands */
  for (const q of [L.stick, ...L.buttons]) {
    const R = q.r * 3.6;
    g.save();
    g.translate(q.x, q.y + q.r * 0.6);
    g.scale(1, 0.62);
    disc(g, 0, 0, R, round(g, 0, 0, R, [0, 'rgba(230,225,215,.20)', 0.6, 'rgba(230,225,215,.10)', 1, 'rgba(230,225,215,0)']));
    g.restore();
  }
  g.restore();
  for (const u of [0.05, 0.95])
    for (const v of [0.1, desk ? 0.62 : 0.94]) screw(g, lerp(lerp(a, x0, v), lerp(b, x1, v), u), P.y + P.h * v, Math.max(3, h * 0.005));
  /* the plate under the stick */
  const s = L.stick;
  g.save();
  g.translate(s.x, s.y + s.r * 0.9);
  g.scale(1, 0.58);
  disc(g, 0, s.r * 0.12, s.r * 1.75, 'rgba(0,0,0,.45)');
  disc(g, 0, 0, s.r * 1.66, round(g, -s.r * 0.5, -s.r * 0.7, s.r * 2.6, [0, '#c4c6c4', 0.6, '#6c6e70', 1, '#3a3c40']));
  disc(g, 0, 0, s.r * 0.8, '#0c0c10');
  g.restore();
  g.fillStyle = 'rgba(255,255,255,.32)';
  if (desk) {
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    g.font = `800 ${h * 0.0125}px ${OV}`;
    for (const [i, q] of L.buttons.entries()) g.fillText(i ? '2' : L.buttons.length > 1 ? '1' : '', q.x, q.y - q.r * 1.55);
  }
}
/** the stick: `x`, `y` from -1 to 1 */
export function paintStick(g: G, s: Layout['stick'], id: string, x: number, y: number) {
  const K = coat(id),
    r = s.r,
    bx = s.x + x * r * 0.85,
    by = s.y - r * 1.0 + y * r * 0.5;
  g.save();
  g.lineCap = 'round';
  g.strokeStyle = 'rgba(0,0,0,.35)';
  g.lineWidth = r * 0.9;
  g.beginPath();
  g.moveTo(s.x + r * 0.2, s.y + r * 1.05);
  g.lineTo(bx + r * 1.0, by + r * 1.6);
  g.stroke();
  g.lineWidth = r * 0.36;
  g.strokeStyle = grad(g, s.x - r * 0.2, 0, s.x + r * 0.2, 0, [0, '#4c4e52', 0.45, '#eceeee', 1, '#54565a']);
  g.beginPath();
  g.moveTo(s.x, s.y + r * 0.86);
  g.lineTo(bx, by + r * 0.4);
  g.stroke();
  disc(g, s.x, s.y + r * 0.86, r * 0.5, '#17171c', r * 0.28);
  disc(
    g,
    bx,
    by,
    r * 0.82,
    round(g, bx - r * 0.28, by - r * 0.34, r * 1.25, [0, '#fff', 0.16, tint(K.ball, 0.35), 0.55, K.ball, 1, tint(K.ball, -0.6)]),
  );
  g.restore();
}
/** a button, `k` is how far down it is (0 to 1) */
export function paintButton(g: G, b: Layout['buttons'][0], id: string, k: number, second = false) {
  const K = coat(id),
    c = second ? K.cap2 : K.cap,
    r = b.r;
  g.save();
  g.translate(b.x, b.y);
  g.scale(1, 0.72);
  disc(g, 0, r * 0.34, r * 1.36, 'rgba(0,0,0,.4)');
  disc(g, 0, 0, r * 1.26, tint(c, -0.62));
  disc(g, 0, -r * 0.05, r * 1.2, round(g, -r * 0.4, -r * 0.6, r * 2, [0, tint(c, 0.15), 1, tint(c, -0.5)]));
  disc(g, 0, 0, r * 0.98, '#08080a');
  const y = -r * 0.34 * (1 - k * 0.92);
  disc(g, 0, y + r * 0.2 * (1 - k), r * 0.9, tint(c, -0.45));
  disc(g, 0, y, r * 0.9, round(g, -r * 0.25, y - r * 0.35, r * 1.3, [0, tint(c, 0.5), 0.45, c, 1, tint(c, -0.3)]));
  disc(g, 0, y + r * 0.08, r * 0.6, round(g, 0, y + r * 0.3, r * 0.7, [0, tint(c, 0.25), 1, tint(c, -0.12)]));
  g.restore();
}
/** lighter (k > 0) or darker (k < 0) */
export function tint(c: string, k: number) {
  const v = parseInt(c.slice(1), 16),
    f = (n: number) => Math.round(k > 0 ? lerp(n, 255, k) : n * (1 + k));
  return `rgb(${f((v >> 16) & 255)},${f((v >> 8) & 255)},${f(v & 255)})`;
}
/** a quarter of the house: Curtis has put nail polish on it, so that he gets it back out of the box. `a`: how far round it has turned */
export function quarter(g: G, x: number, y: number, r: number, a = 0, red = true) {
  const q = Math.abs(Math.cos(a));
  g.save();
  g.translate(x, y);
  g.scale(Math.max(0.12, q), 1);
  disc(g, 0, 0, r, round(g, -r * 0.3, -r * 0.4, r * 1.6, [0, '#f2f2ee', 0.6, '#a8aaa8', 1, '#5c5e60']));
  g.strokeStyle = 'rgba(60,60,60,.6)';
  g.lineWidth = r * 0.12;
  g.beginPath();
  g.arc(0, 0, r * 0.82, 0, TAU);
  g.stroke();
  if (red) disc(g, 0, -r * 0.05, r * 0.52, 'rgba(200,34,44,.88)');
  g.restore();
}
/** the next one is his: a quarter somebody has put at the edge of the glass, years ago */
export function promised(g: G, L: Layout) {
  const T = L.tube,
    r = Math.max(7, L.h * 0.0165);
  quarter(g, T.x + T.w * 0.12, T.y + T.h - r * 0.55, r, 0, false);
}
/** Toby leans on things. `x`, `y`: where his elbow is; `r`: about as thick as the arm. `k`: how much of it is in your way (0 to 1). `point`: he means it */
export function elbow(g: G, x: number, y: number, r: number, k: number, t: number, point: number) {
  const wob = Math.sin(t * 2.1) * r * 0.05,
    hx = x - r * lerp(3.5, 4.2, k) + wob,
    hy = y - r * lerp(0.5, 2.0, k) - point * r * 1.6,
    ex = x + r * 0.5,
    ey = y + r * 0.42,
    a = Math.atan2(hy - ey, hx - ex);
  /* the sleeve: far too long, his father's team, his father's size. It comes up from below the picture, turns at the elbow and ends where the hand begins */
  const wx = lerp(ex, hx, 0.8),
    wy = lerp(ey, hy, 0.8),
    sx = ex + r * 5.2,
    sy = ey + r * 11,
    kx = ex + r * 1.5,
    ky = ey + r * 0.2,
    N = 34,
    P: number[][] = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N,
      v = 1 - u,
      dx = 2 * v * (kx - sx) + 2 * u * (wx - kx),
      dy = 2 * v * (ky - sy) + 2 * u * (wy - ky),
      l = Math.hypot(dx, dy);
    /* centre, normal, half as thick as it is there */
    P.push([
      v * v * sx + 2 * u * v * kx + u * u * wx,
      v * v * sy + 2 * u * v * ky + u * u * wy,
      -dy / l,
      dx / l,
      r * (lerp(1.75, 0.6, u ** 0.8) + 0.22 * Math.exp(-(((u - 0.56) / 0.09) ** 2))),
    ]);
  }
  const band = (o: number, q: number, i0 = 0, i1 = N) => {
      g.beginPath();
      for (let i = i0; i <= i1; i++) {
        const [cx, cy, nx, ny, w] = P[i];
        g.lineTo(cx + nx * w * o, cy + ny * w * o);
      }
      for (let i = i1; i >= i0; i--) {
        const [cx, cy, nx, ny, w] = P[i];
        g.lineTo(cx + nx * w * q, cy + ny * w * q);
      }
      g.closePath();
    },
    across = (i: number, o = -1, q = 1) => {
      const j = Math.min(N - 1, Math.floor(i)),
        f = i - j,
        m = P[j].map((n, c) => lerp(n, P[j + 1][c], f));
      g.beginPath();
      g.moveTo(m[0] + m[2] * m[4] * o, m[1] + m[3] * m[4] * o);
      g.lineTo(m[0] + m[2] * m[4] * q, m[1] + m[3] * m[4] * q);
      g.stroke();
    };
  g.save();
  g.shadowColor = 'rgba(0,0,0,.5)';
  g.shadowBlur = r * 0.5;
  g.shadowOffsetY = r * 0.3;
  g.fillStyle = '#e9e3d2';
  band(-1, 1);
  g.fill();
  g.shadowColor = 'transparent';
  for (const [u, v, c] of [
    [24, 26.4, '#1f5c46'],
    [26.9, 28, '#d9a032'],
    [28.5, 30.9, '#1f5c46'],
  ] as const) {
    g.strokeStyle = c;
    g.lineCap = 'butt';
    for (let i = u; i <= v; i += 0.2) {
      g.lineWidth = r * 0.09;
      across(i);
    }
  }
  /* wool, in little rows */
  g.strokeStyle = 'rgba(70,55,40,.15)';
  g.lineWidth = r * 0.035;
  for (let i = 0.4; i < N; i += 0.8) across(i);
  /* light from the glass on the side that lies towards it */
  const lit = [
    [-1, -0.72, 'rgba(20,10,20,.34)'],
    [-0.72, -0.42, 'rgba(20,10,20,.2)'],
    [-0.42, -0.14, 'rgba(20,10,20,.09)'],
    [0.35, 0.68, 'rgba(255,244,216,.12)'],
    [0.68, 1, 'rgba(255,244,216,.24)'],
  ] as const;
  for (const [o, q, c] of lit) {
    g.fillStyle = c;
    band(o, q);
    g.fill();
  }
  /* it creases where he bends it */
  g.strokeStyle = 'rgba(60,40,40,.3)';
  g.lineWidth = r * 0.07;
  g.lineCap = 'round';
  for (const [i, o, q] of [
    [16.6, 0.3, 0.92],
    [18.4, 0.42, 0.95],
    [20, 0.36, 0.9],
  ] as const)
    across(i, o, q);
  g.restore();
  /* the hand */
  const skin = '#ecbd9c',
    dark = '#b97f62';
  g.save();
  g.translate(lerp(ex, hx, 0.83), lerp(ey, hy, 0.83));
  g.rotate(a);
  g.fillStyle = grad(g, 0, -r * 0.5, 0, r * 0.6, [0, '#f6cfb0', 1, dark]);
  g.beginPath();
  g.ellipse(r * 0.42, 0, r * 0.62, r * 0.46, 0, 0, TAU);
  g.fill();
  const F = (dx: number, dy: number, l: number, w: number, q: number) => {
    g.save();
    g.translate(dx * r, dy * r);
    g.rotate(q);
    g.fillStyle = grad(g, 0, -w * r, 0, w * r, [0, skin, 1, dark]);
    g.beginPath();
    g.roundRect(0, -w * r * 0.5, l * r, w * r, w * r * 0.5);
    g.fill();
    g.restore();
  };
  const c = 1 - point;
  F(0.78, -0.24, 0.66 + point * 0.34, 0.25, -0.04);
  F(0.82, 0.0, lerp(0.34, 0.7, c), 0.25, 0.05);
  F(0.76, 0.2, lerp(0.3, 0.62, c), 0.23, 0.12);
  F(0.6, 0.36, lerp(0.24, 0.46, c), 0.2, 0.2);
  F(0.3, -0.42, 0.5, 0.22, -0.5 - point * 0.3);
  g.restore();
}
/** how much of a picture a quarter still has to go: for the drop from the ledge into the slot */
export const fall = (k: number) => clamp(k * k * (3 - 2 * k));
