// What the people of folk-a wear, painted. A painter fills the cloth of one body part: on a top the middle is the chest, on a jacket it is the spine.
// Down the canvas is down the body: with the hem at the crotch the belt is at about two thirds.
import { plain, shirt } from '../../actors/cast';
import type { Painter } from '../../actors/character';
import { F, fit } from '../../kit/signs';
type G = CanvasRenderingContext2D;
/** paint one thing and then another over it */
export const over =
  (...l: Painter[]): Painter =>
  (g, w, h, r) =>
    l.forEach((p) => {
      g.save();
      p(g, w, h, r);
      g.restore();
    });
/** corduroy: ridges from top to bottom */
export const cord =
  (c: string, every = 8): Painter =>
  (g, w, h, r) => {
    plain(c, 0.22)(g, w, h, r);
    g.fillStyle = 'rgba(0,0,0,.24)';
    for (let x = 0; x < w; x += every) g.fillRect(x, 0, every * 0.38, h);
    g.fillStyle = 'rgba(255,240,210,.07)';
    for (let x = every * 0.5; x < w; x += every) g.fillRect(x, 0, every * 0.2, h);
  };
/** ribbed wool with two full pockets, and a darker band at the hem. For a jacket */
export const cardigan =
  (c: string, dark: string): Painter =>
  (g, w, h, r) => {
    plain(c, 0.24)(g, w, h, r);
    g.fillStyle = 'rgba(20,20,24,.16)';
    for (let x = 0; x < w; x += 9) g.fillRect(x, 0, 3.4, h);
    g.fillStyle = 'rgba(30,30,32,.4)';
    for (const x of [0.13, 0.87]) g.fillRect(w * (x - 0.055), h * 0.68, w * 0.11, 5);
    g.fillStyle = dark;
    g.fillRect(0, h * 0.945, w, h * 0.055);
  };
/** the V of a vest or a waistcoat, with the shirt and the tie that show in it. `down`: how far the V goes */
const vee = (g: G, w: number, h: number, sh: string, tie: string | null, down: number) => {
  g.fillStyle = sh;
  g.beginPath();
  g.moveTo(w * 0.415, 0);
  g.lineTo(w * 0.5, h * down);
  g.lineTo(w * 0.585, 0);
  g.fill();
  if (!tie) return;
  g.fillStyle = tie;
  g.beginPath();
  g.moveTo(w * 0.487, 0);
  g.lineTo(w * 0.513, 0);
  g.lineTo(w * 0.521, h * down * 0.8);
  g.lineTo(w * 0.5, h * down * 0.99);
  g.lineTo(w * 0.479, h * down * 0.8);
  g.fill();
};
/** a vest somebody has knitted. `row(j)` gives the colours of a row of stitches, repeated along it */
export const vest =
  (c: string, row: (j: number, i: number) => string | null, o: { shirt?: string; tie?: string | null; edge?: string } = {}): Painter =>
  (g, w, h, r) => {
    plain(c, 0.16)(g, w, h, r);
    const s = 13,
      nx = Math.round(w / s / 8) * 8,
      sx = w / nx;
    for (let j = 0; j * s < h; j++)
      for (let i = 0; i < nx; i++) {
        const q = row(j, i);
        g.fillStyle = q || ((i + j) % 2 ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.09)');
        g.fillRect(i * sx + 0.5, j * s, sx - 1, s - 1);
      }
    vee(g, w, h, o.shirt || '#e8e4d8', o.tie ?? null, 0.4);
    g.strokeStyle = o.edge || 'rgba(0,0,0,.4)';
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(w * 0.408, -4);
    g.lineTo(w * 0.5, h * 0.415);
    g.lineTo(w * 0.592, -4);
    g.stroke();
    g.fillStyle = o.edge || 'rgba(0,0,0,.4)';
    g.fillRect(0, h * 0.95, w, h * 0.05);
  };
/** a dark waistcoat with a watch chain across it */
export const waistcoat =
  (c: string, back: string, tie: string): Painter =>
  (g, w, h, r) => {
    plain(back, 0.14)(g, w, h, r);
    g.fillStyle = c;
    g.fillRect(w * 0.25, 0, w * 0.5, h);
    g.fillStyle = 'rgba(255,255,255,.05)';
    for (let x = w * 0.25; x < w * 0.75; x += 14) g.fillRect(x, 0, 1.6, h);
    vee(g, w, h, '#efe9dc', tie, 0.36);
    g.fillStyle = 'rgba(0,0,0,.5)';
    g.fillRect(w * 0.499, h * 0.36, 3, h * 0.64);
    g.fillStyle = '#b8a070';
    for (let i = 0; i < 5; i++) {
      g.beginPath();
      g.arc(w * 0.506, h * (0.42 + i * 0.105), 5.5, 0, 7);
      g.fill();
    }
    g.fillStyle = 'rgba(0,0,0,.45)';
    for (const x of [0.4, 0.6]) g.fillRect(w * (x - 0.032), h * 0.66, w * 0.064, 5);
    g.strokeStyle = '#d8b85a';
    g.lineWidth = 5;
    g.setLineDash([7, 4]);
    g.beginPath();
    g.moveTo(w * 0.4, h * 0.665);
    g.quadraticCurveTo(w * 0.45, h * 0.79, w * 0.503, h * 0.63);
    g.stroke();
    g.setLineDash([]);
  };
/** a shirt sleeve held up by a band above the elbow */
export const garter =
  (c: string, band: string): Painter =>
  (g, w, h, r) => {
    plain(c, 0.16)(g, w, h, r);
    g.fillStyle = band;
    g.fillRect(0, h * 0.35, w, h * 0.055);
    g.fillStyle = 'rgba(255,255,255,.25)';
    g.fillRect(0, h * 0.365, w, 2.5);
  };
/**
 * An apron over something. The hem of the top has to be low (about -0.2): below the belt everything that is not apron is painted in the
 * colour of the trousers, so that it looks as if the apron hung in front of them
 */
export const apron =
  (base: Painter, c: string, legs: string, o: { belt?: number; bib?: number; pocket?: boolean } = {}): Painter =>
  (g, w, h, r) => {
    const belt = o.belt ?? 0.62,
      bib = o.bib ?? 0.24;
    base(g, w, h, r);
    g.fillStyle = legs;
    g.fillRect(0, h * belt, w, h);
    g.fillStyle = c;
    g.fillRect(w * 0.29, h * belt, w * 0.42, h);
    g.beginPath();
    g.moveTo(w * 0.42, h * bib);
    g.lineTo(w * 0.58, h * bib);
    g.lineTo(w * 0.66, h * (belt + 0.01));
    g.lineTo(w * 0.34, h * (belt + 0.01));
    g.fill();
    g.strokeStyle = c;
    g.lineWidth = 15;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(w * (0.5 + s * 0.074), h * (bib + 0.02));
      g.lineTo(w * (0.5 + s * 0.05), -6);
      g.stroke();
    }
    g.fillRect(0, h * (belt - 0.012), w, h * 0.024);
    g.strokeStyle = 'rgba(0,0,0,.28)';
    g.lineWidth = 3;
    g.strokeRect(w * 0.297, h * belt, w * 0.406, h);
    if (o.pocket !== false) {
      g.strokeRect(w * 0.4, h * (belt + 0.07), w * 0.2, h * 0.16);
      g.fillStyle = 'rgba(0,0,0,.2)';
      g.fillRect(w * 0.4, h * (belt + 0.07), w * 0.2, 5);
      g.fillRect(w * 0.4985, h * (belt + 0.07), 3, h * 0.16);
    }
  };
/** a barber's tunic, buttoned along one side */
export const tunic =
  (c: string, line: string): Painter =>
  (g, w, h, r) => {
    plain(c, 0.12)(g, w, h, r);
    g.strokeStyle = line;
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(w * 0.455, 0);
    g.lineTo(w * 0.425, h * 0.12);
    g.lineTo(w * 0.425, h);
    g.stroke();
    g.fillStyle = line;
    for (let i = 0; i < 6; i++) {
      g.beginPath();
      g.arc(w * 0.437, h * (0.16 + i * 0.13), 5.5, 0, 7);
      g.fill();
    }
    g.lineWidth = 3;
    g.strokeRect(w * 0.55, h * 0.27, w * 0.065, h * 0.13);
    for (const x of [0.37, 0.58]) g.strokeRect(w * x, h * 0.66, w * 0.08, h * 0.18);
  };
/** a smock with big pockets: what somebody wears who takes other people's coats all day */
export const smock =
  (c: string, line: string): Painter =>
  (g, w, h, r) => {
    shirt(c, line, false)(g, w, h, r);
    g.strokeStyle = line;
    g.lineWidth = 3.5;
    for (const s of [-1, 1]) {
      g.strokeRect(w * (0.5 + s * 0.115) - w * 0.055, h * 0.6, w * 0.11, h * 0.2);
      g.beginPath();
      g.moveTo(w * (0.5 + s * 0.03), 0);
      g.lineTo(w * (0.5 + s * 0.012), h * 0.2);
      g.stroke();
    }
    g.fillStyle = line;
    g.fillRect(0, h * 0.5, w, 5);
  };
/** a shirt with a yoke in another colour, a first name over the pocket, and where you work across the back */
export const lanes =
  (c: string, c2: string, name: string, back: string): Painter =>
  (g, w, h, r) => {
    shirt(c, '#f4ead0', false)(g, w, h, r);
    g.fillStyle = c2;
    for (const x of [0.2, 0.7]) g.fillRect(w * x, 0, w * 0.1, h);
    g.fillRect(0, 0, w, h * 0.09);
    g.fillStyle = '#f4ead0';
    for (const x of [0.2, 0.296, 0.7, 0.796]) g.fillRect(w * x, 0, 4, h);
    fit(g, name, w * 0.6, h * 0.29, w * 0.1, h * 0.11, F.cap);
    for (const x of [0, w]) fit(g, back, x, h * 0.36, w * 0.36, h * 0.13, F.cap);
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(0, h * 0.965, w, h * 0.035);
  };
/** a T-shirt with one thing on the front */
export const tee =
  (c: string, draw: (g: G, w: number, h: number) => void): Painter =>
  (g, w, h, r) => {
    plain(c, 0.16)(g, w, h, r);
    g.save();
    g.translate(w * 0.5, h * 0.38);
    draw(g, w * 0.13, h * 0.24);
    g.restore();
  };
/** small flowers on something dark, as on every good dress in the county */
export const flowers =
  (c: string, ...on: string[]): Painter =>
  (g, w, h, r) => {
    plain(c, 0.16)(g, w, h, r);
    for (let i = 0; i < (w * h) / 1500; i++) {
      const x = r() * w,
        y = r() * h,
        s = 3.2 + r() * 2.6;
      g.fillStyle = on[(r() * on.length) | 0];
      for (let k = 0; k < 5; k++) {
        g.beginPath();
        g.arc(x + Math.cos(k * 1.257) * s, y + Math.sin(k * 1.257) * s, s * 0.72, 0, 7);
        g.fill();
      }
      g.fillStyle = 'rgba(255,240,190,.9)';
      g.beginPath();
      g.arc(x, y, s * 0.5, 0, 7);
      g.fill();
    }
  };
/** a windbreaker in three colours that nobody would have put next to each other a year earlier */
export const blocks =
  (a: string, b: string, c: string): Painter =>
  (g, w, h, r) => {
    plain(a, 0.12)(g, w, h, r);
    g.fillStyle = b;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(w, 0);
    g.lineTo(w, h * 0.3);
    g.lineTo(w * 0.5, h * 0.5);
    g.lineTo(0, h * 0.3);
    g.fill();
    g.strokeStyle = c;
    g.lineWidth = h * 0.05;
    g.beginPath();
    g.moveTo(0, h * 0.33);
    g.lineTo(w * 0.5, h * 0.53);
    g.lineTo(w, h * 0.33);
    g.stroke();
    g.fillStyle = 'rgba(0,0,0,.3)';
    g.fillRect(0, h * 0.95, w, h * 0.05);
  };
/** a big sweater with a pattern that goes round once and does not meet itself */
export const zigzag =
  (c: string, ...on: string[]): Painter =>
  (g, w, h, r) => {
    plain(c, 0.2)(g, w, h, r);
    on.forEach((q, k) => {
      g.strokeStyle = q;
      g.lineWidth = h * 0.05;
      g.beginPath();
      for (let i = 0; i <= 26; i++) g.lineTo((i / 26) * w, h * (0.26 + k * 0.15 + (i % 2 ? 0.075 : 0)));
      g.stroke();
    });
    g.fillStyle = 'rgba(0,0,0,.07)';
    for (let y = 0; y < h; y += 7) g.fillRect(0, y, w, 2.6);
    g.fillStyle = 'rgba(0,0,0,.2)';
    g.fillRect(0, h * 0.93, w, h * 0.07);
  };
