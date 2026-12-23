// "The Dam and You", 1952. A filmstrip for the fifth and sixth grades: fourteen painted frames and what the tape says to them.
// Everything is drawn at 800 by 600: `slideArt(g, w, h, i)` for a drawing, `slideTex(i)` for a screen in a room.
import * as THREE from 'three';
import { canvasTex } from '../../gfx/textures';
import { canvas, clamp, lerp, rng, PI, TAU } from '../../core/util';
import { blob, box, dot, FONT, halftone, line, oval, spline, type G, type P2 } from './h1-kit';
export interface Slide {
  /** what the tape says while it is on */
  say: string;
  /** seconds from the first word to the beep. Without it, as long as it takes to read */
  secs?: number;
  art: (g: G, o: Look) => void;
}
/** how a frame looks this time: with the visitor, or after he has been there */
export interface Look {
  tall?: boolean;
  gone?: boolean;
}
const C = {
  cream: '#f3e4c0',
  white: '#fbf3dd',
  coral: '#dd5f3d',
  brick: '#b8432c',
  mustard: '#e6a738',
  gold: '#f0c45c',
  olive: '#7f8c3f',
  moss: '#55692f',
  leaf: '#9fae55',
  sky: '#a7cdc3',
  pale: '#cfe2d2',
  teal: '#2f817b',
  deep: '#1c5157',
  navy: '#1e2d45',
  night: '#24375a',
  brown: '#7b4a2b',
  tan: '#cf9a62',
  pink: '#efb39a',
  grey: '#b9b8a4',
  ink: '#22242e',
};
const W = 800,
  H = 600;
/** flat colour from a wide brush: solid, a little dry at its ends */
const fill = (g: G, c: string | CanvasGradient) => {
  g.fillStyle = c;
  g.fill();
};
const poly = (g: G, p: P2[], c: string) => {
  g.beginPath();
  p.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
  g.closePath();
  fill(g, c);
};
const soft = (g: G, p: P2[], c: string) => {
  blob(g, p);
  fill(g, c);
};
/** ground: a line across the picture, and everything under it */
const land = (g: G, p: P2[], c: string) => {
  g.beginPath();
  spline(g, p);
  g.lineTo(W + 20, H + 20);
  g.lineTo(-20, H + 20);
  g.closePath();
  fill(g, c);
};
const back = (g: G, a: string, b = a) => {
  const q = g.createLinearGradient(0, 0, 0, H);
  q.addColorStop(0, a);
  q.addColorStop(1, b);
  g.fillStyle = q;
  g.fillRect(0, 0, W, H);
};
/** strokes of a nearly dry brush */
function dry(g: G, x: number, y: number, w: number, h: number, c: string, n: number, seed: number, rot = 0) {
  const r = rng(seed);
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  for (let i = 0; i < n; i++) {
    const a = r() * w,
      b = r() * h,
      L = r.r(0.1, 0.4) * w;
    // prettier-ignore
    line(g, [[a, b], [a + L, b + r.r(-2, 2)]], r.r(0.8, 3), c, false);
  }
  g.restore();
}
const text = (g: G, s: string, x: number, y: number, px: number, c: string, f = `400 ${px}px ${FONT.cap}`, rot = 0) => {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.font = f.replace('PX', px + 'px');
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = c;
  g.fillText(s, 0, 0);
  g.restore();
};
/** a star with four long points, as everything had in 1952 */
const spark = (g: G, x: number, y: number, r: number, c: string, rot = 0) => {
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = rot + (i * PI) / 4,
      q = i % 2 ? r * 0.17 : i % 4 ? r * 0.62 : r;
    g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  g.closePath();
  fill(g, c);
};
const sun = (g: G, x: number, y: number, r: number, c: string, rays = 0, rc = c) => {
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * TAU,
      w = 0.07;
    // prettier-ignore
    poly(g, [[x + Math.cos(a - w) * r * 1.2, y + Math.sin(a - w) * r * 1.2], [x + Math.cos(a - w * 2.2) * 900, y + Math.sin(a - w * 2.2) * 900], [x + Math.cos(a + w * 2.2) * 900, y + Math.sin(a + w * 2.2) * 900], [x + Math.cos(a + w) * r * 1.2, y + Math.sin(a + w) * r * 1.2]], rc);
  }
  dot(g, x, y, r, c);
};
const tree = (g: G, x: number, y: number, s: number, c = C.moss, round = false) => {
  // prettier-ignore
  line(g, [[x, y], [x, y - 40 * s]], 6 * s, C.brown, false);
  if (round) {
    // prettier-ignore
    soft(g, [[x - 26 * s, y - 52 * s], [x - 14 * s, y - 84 * s], [x + 16 * s, y - 86 * s], [x + 28 * s, y - 54 * s], [x + 2 * s, y - 32 * s]], c);
    return;
  }
  // prettier-ignore
  for (let i = 0; i < 3; i++) poly(g, [[x - (30 - i * 7) * s, y - (22 + i * 24) * s], [x, y - (66 + i * 24) * s], [x + (30 - i * 7) * s, y - (22 + i * 24) * s]], c);
  // prettier-ignore
  line(g, [[x + 3 * s, y - 26 * s], [x + 12 * s, y - 34 * s]], 2.4 * s, 'rgba(255,240,200,.35)', false);
};
/** a house as a child would like it. `lit` = somebody is home */
function house(
  g: G,
  x: number,
  y: number,
  s: number,
  wall: string,
  roof: string,
  o: { lit?: boolean; tall?: number; door?: string; porch?: boolean } = {},
) {
  const w = 84 * s,
    h = 58 * s * (o.tall ?? 1),
    win = o.lit ? C.gold : C.deep;
  // prettier-ignore
  poly(g, [[x - w / 2, y], [x - w / 2, y - h], [x + w / 2, y - h], [x + w / 2, y]], wall);
  // prettier-ignore
  poly(g, [[x + w * 0.24, y], [x + w * 0.24, y - h], [x + w / 2, y - h], [x + w / 2, y]], 'rgba(40,20,20,.13)');
  g.fillStyle = C.brick;
  g.fillRect(x + w * 0.2, y - h - 40 * s, 11 * s, 26 * s);
  // prettier-ignore
  poly(g, [[x - w * 0.6, y - h + 2], [x, y - h - 40 * s], [x + w * 0.6, y - h + 2]], roof);
  g.fillStyle = o.door || C.cream;
  g.fillRect(x - 8 * s, y - 32 * s, 16 * s, 32 * s);
  dot(g, x + 4 * s, y - 15 * s, 1.8 * s, C.ink);
  for (const q of [-1, 1]) {
    g.fillStyle = C.white;
    g.fillRect(x + q * w * 0.31 - 10 * s, y - h * 0.72, 20 * s, 22 * s);
    g.fillStyle = win;
    g.fillRect(x + q * w * 0.31 - 8 * s, y - h * 0.72 + 2 * s, 16 * s, 18 * s);
    // prettier-ignore
    line(g, [[x + q * w * 0.31, y - h * 0.72 + 2 * s], [x + q * w * 0.31, y - h * 0.72 + 20 * s]], 1.6 * s, C.white, false);
  }
  if (o.porch) dot(g, x + 13 * s, y - 34 * s, 3.4 * s, C.gold);
}
interface Who {
  kid?: boolean;
  skin?: string;
  hair?: 'crop' | 'bob' | 'braids' | 'bun' | 'none';
  hc?: string;
  top: string;
  /** a skirt, or trousers of this colour */
  skirt?: string;
  legs?: string;
  hat?: string;
  tie?: string;
  ribbon?: string;
  /** hands, from the shoulders, in parts of the height. [left in the picture, right] */
  l?: P2;
  r?: P2;
  /** where he looks: -1..1 across, -1..1 up and down */
  look?: P2;
  mouth?: 'smile' | 'line' | 'open';
}
/** people as they were painted then: a coat, a circle, two dots, and nothing wrong with any of them */
function person(g: G, x: number, y: number, h: number, o: Who) {
  const k = o.kid,
    R = h * (k ? 0.155 : 0.1),
    hip = y - h * (k ? 0.32 : 0.44),
    sh = y - h * (k ? 0.63 : 0.76),
    sw = h * (k ? 0.13 : 0.125),
    hy = y - h + R,
    skin = o.skin || '#f0bd96',
    [lx, ly] = o.look || [0, 0],
    limb = h * (k ? 0.055 : 0.045);
  /* legs */
  for (const s of [-1, 1]) {
    // prettier-ignore
    line(g, [[x + s * h * 0.05, hip], [x + s * h * 0.055, y - h * 0.02]], o.skirt ? limb * 0.8 : limb * 1.35, o.skirt ? skin : o.legs || C.navy, false);
    oval(g, x + s * h * 0.055 + s * h * 0.018, y - h * 0.008, h * 0.05, h * 0.024, C.ink);
  }
  const arm = (s: -1 | 1, to: P2) => {
    const a: P2 = [x + s * sw * 0.82, sh + h * 0.045],
      b: P2 = [a[0] + to[0] * h, a[1] + to[1] * h],
      m: P2 = [(a[0] + b[0]) / 2 + s * h * 0.045, (a[1] + b[1]) / 2 + h * 0.018];
    line(g, [a, m, b], limb, o.top);
    dot(g, b[0], b[1], limb * 0.72, skin);
  };
  const L = o.l || [-0.05, 0.26],
    Q = o.r || [0.05, 0.26];
  /* an arm that hangs is behind the coat, one that does something is in front */
  if (L[1] > 0.12) arm(-1, L);
  if (Q[1] > 0.12) arm(1, Q);
  g.beginPath();
  g.moveTo(x - sw, sh + h * 0.03);
  g.quadraticCurveTo(x - sw, sh, x - sw * 0.6, sh);
  g.lineTo(x + sw * 0.6, sh);
  g.quadraticCurveTo(x + sw, sh, x + sw, sh + h * 0.03);
  const hw = o.skirt ? h * (k ? 0.18 : 0.17) : sw * 0.95,
    hb = o.skirt ? hip + h * 0.1 : hip + h * 0.05;
  g.lineTo(x + hw, hb);
  g.lineTo(x - hw, hb);
  g.closePath();
  fill(g, o.top);
  // prettier-ignore
  if (o.skirt) poly(g, [[x - lerp(sw, hw, 0.52), lerp(sh, hb, 0.55)], [x + lerp(sw, hw, 0.52), lerp(sh, hb, 0.55)], [x + hw, hb], [x - hw, hb]], o.skirt);
  if (o.tie) {
    // prettier-ignore
    poly(g, [[x - h * 0.032, sh], [x + h * 0.032, sh], [x, sh + h * 0.09]], C.white);
    // prettier-ignore
    poly(g, [[x - h * 0.011, sh], [x + h * 0.011, sh], [x + h * 0.016, sh + h * 0.12], [x, sh + h * 0.14], [x - h * 0.016, sh + h * 0.12]], o.tie);
  }
  if (L[1] <= 0.12) arm(-1, L);
  if (Q[1] <= 0.12) arm(1, Q);
  /* head */
  g.fillStyle = skin;
  g.fillRect(x - R * 0.3, hy + R * 0.7, R * 0.6, sh - hy - R * 0.6);
  const hc = o.hc || C.brown,
    st = o.hair || 'crop';
  // prettier-ignore
  if (st === 'bob') soft(g, [[x - R * 1.16, hy + R * 0.86], [x - R * 1.2, hy - R * 0.4], [x, hy - R * 1.22], [x + R * 1.2, hy - R * 0.4], [x + R * 1.16, hy + R * 0.86]], hc);
  if (st === 'braids')
    for (const s of [-1, 1]) {
      // prettier-ignore
      line(g, [[x + s * R * 0.92, hy + R * 0.2], [x + s * R * 1.16, hy + R * 1.1], [x + s * R * 1.02, hy + R * 2]], R * 0.36, hc);
      dot(g, x + s * R * 1.04, hy + R * 1.86, R * 0.24, o.ribbon || C.coral);
    }
  if (st === 'bun') dot(g, x, hy - R * 1.2, R * 0.46, hc);
  oval(g, x, hy, R * 0.94, R, skin);
  for (const s of [-1, 1]) dot(g, x + s * R * 0.94, hy + R * 0.12, R * 0.19, skin);
  if (st !== 'none') {
    g.save();
    g.beginPath();
    g.ellipse(x, hy, R * 1.04, R * 1.08, 0, PI * 1.02, TAU - PI * 0.02);
    g.quadraticCurveTo(x + R * 0.6, hy - R * 0.5, x + R * 0.1, hy - R * (st === 'crop' ? 0.62 : 0.44));
    g.quadraticCurveTo(x - R * 0.6, hy - R * 0.36, x - R * 1.03, hy - R * 0.03);
    g.closePath();
    fill(g, hc);
    g.restore();
  }
  if (o.hat) {
    oval(g, x, hy - R * 0.62, R * 1.55, R * 0.26, o.hat);
    // prettier-ignore
    poly(g, [[x - R * 0.92, hy - R * 0.62], [x - R * 0.76, hy - R * 1.5], [x + R * 0.76, hy - R * 1.5], [x + R * 0.92, hy - R * 0.62]], o.hat);
    g.fillStyle = 'rgba(20,16,20,.5)';
    g.fillRect(x - R * 0.9, hy - R * 0.92, R * 1.8, R * 0.24);
  }
  const ex = lx * R * 0.3,
    ey = ly * R * 0.26;
  for (const s of [-1, 1]) {
    oval(g, x + s * R * 0.35 + ex, hy + R * 0.04 + ey, R * 0.085, R * 0.13, C.ink);
    dot(g, x + s * R * 0.54 + ex * 0.6, hy + R * 0.4 + ey * 0.6, R * 0.17, 'rgba(222,96,66,.42)');
  }
  const my = hy + R * 0.42 + ey * 0.8,
    mx = x + ex;
  if (o.mouth === 'open') oval(g, mx, my + R * 0.06, R * 0.2, R * 0.17, C.brick);
  else if (o.mouth === 'line')
    line(
      g,
      [
        [mx - R * 0.2, my],
        [mx + R * 0.2, my],
      ],
      R * 0.08,
      C.ink,
      false,
    );
  else
    line(
      g,
      [
        [mx - R * 0.3, my - R * 0.06],
        [mx, my + R * 0.13],
        [mx + R * 0.3, my - R * 0.06],
      ],
      R * 0.08,
      C.ink,
    );
}
const cow = (g: G, x: number, y: number, s: number) => {
  // prettier-ignore
  for (const q of [-22, -13, 14, 23]) line(g, [[x + q * s, y - 16 * s], [x + q * s, y]], 5 * s, C.white, false);
  box(g, x - 28 * s, y - 38 * s, 56 * s, 25 * s, 9 * s);
  fill(g, C.white);
  oval(g, x - 9 * s, y - 29 * s, 10 * s, 7 * s, C.brown);
  oval(g, x + 17 * s, y - 24 * s, 7 * s, 6 * s, C.brown);
  box(g, x - 46 * s, y - 48 * s, 20 * s, 18 * s, 6 * s);
  fill(g, C.white);
  oval(g, x - 43 * s, y - 34 * s, 7 * s, 5 * s, C.pink);
  dot(g, x - 37 * s, y - 43 * s, 1.8 * s, C.ink);
  // prettier-ignore
  line(g, [[x - 45 * s, y - 49 * s], [x - 49 * s, y - 55 * s]], 2.6 * s, C.tan, false);
  // prettier-ignore
  line(g, [[x + 28 * s, y - 34 * s], [x + 36 * s, y - 24 * s], [x + 34 * s, y - 12 * s]], 2.6 * s, C.white);
};
/** old Marrow. `plan` = what the engineers saw when they looked at it */
function valley(g: G, plan: boolean) {
  back(g, '#f2dca6', '#f4e6c4');
  sun(g, 640, 116, 48, C.coral);
  // prettier-ignore
  land(g, [[-20, 250], [130, 170], [300, 236], [470, 160], [650, 236], [820, 180]], '#b9c07a');
  // prettier-ignore
  land(g, [[-20, 330], [150, 262], [330, 318], [520, 268], [820, 340]], C.leaf);
  // prettier-ignore
  for (const [x, y, s] of [[60, 300, 0.7], [108, 290, 0.9], [700, 312, 0.9], [748, 322, 0.7], [560, 276, 0.6], [238, 296, 0.6]]) tree(g, x, y, s);
  // prettier-ignore
  land(g, [[-20, 420], [200, 386], [470, 402], [820, 372]], C.olive);
  /* the river that is about to have ideas */
  g.beginPath();
  // prettier-ignore
  spline(g, [[-20, 520], [160, 476], [330, 520], [520, 556], [820, 500]]);
  g.lineTo(820, 556);
  // prettier-ignore
  spline(g, [[820, 556], [530, 606], [330, 566], [170, 526], [-20, 572]]);
  g.closePath();
  fill(g, C.teal);
  dry(g, 40, 500, 700, 44, 'rgba(255,248,220,.3)', 16, 5);
  /* church, school, eight houses and somebody's cow */
  house(g, 120, 440, 1.05, C.cream, C.coral, { porch: true });
  house(g, 226, 424, 0.9, C.mustard, C.brown);
  // prettier-ignore
  poly(g, [[318, 420], [318, 346], [402, 346], [402, 420]], C.white);
  // prettier-ignore
  poly(g, [[304, 348], [360, 304], [416, 348]], C.deep);
  // prettier-ignore
  poly(g, [[342, 330], [342, 262], [378, 262], [378, 330]], C.white);
  // prettier-ignore
  poly(g, [[336, 264], [360, 196], [384, 264]], C.deep);
  box(g, 350, 380, 20, 40, 10);
  fill(g, C.brick);
  house(g, 478, 432, 1.12, C.coral, C.brick, { tall: 1.15 });
  // prettier-ignore
  poly(g, [[466, 326], [466, 306], [490, 306], [490, 326]], C.cream);
  dot(g, 478, 318, 6, C.mustard);
  house(g, 590, 440, 0.95, C.sky, C.navy, { porch: true });
  house(g, 696, 428, 1.05, C.cream, C.moss);
  cow(g, 636, 492, 0.9);
  person(g, 300, 486, 74, { top: C.brick, skirt: C.navy, hair: 'bun', hc: '#5a3622', r: [0.2, -0.2] });
  person(g, 334, 490, 50, { kid: true, top: C.mustard, legs: C.brown, l: [-0.2, -0.18] });
  if (!plan) {
    /* birds, because it was that kind of town */
    // prettier-ignore
    for (const [x, y] of [[200, 110], [240, 92], [272, 118]]) line(g, [[x - 12, y - 6], [x, y], [x + 12, y - 6]], 3, C.navy);
    return;
  }
  g.save();
  g.globalAlpha = 0.6;
  // prettier-ignore
  land(g, [[-20, 240], [200, 234], [420, 244], [620, 234], [820, 240]], '#3f97a0');
  g.restore();
  g.setLineDash([22, 15]);
  // prettier-ignore
  line(g, [[-20, 240], [200, 234], [420, 244], [620, 234], [820, 240]], 7, C.white);
  g.setLineDash([]);
  text(g, 'WATER', 186, 196, 46, C.navy, `800 PX ${FONT.ov}`, -0.02);
  /* a man on a hill with a stick. He has never been down there */
  // prettier-ignore
  land(g, [[560, 640], [600, 470], [700, 398], [820, 384]], C.brown);
  person(g, 716, 410, 176, { top: C.grey, legs: C.grey, hat: C.tan, tie: C.coral, hair: 'crop', l: [-0.24, -0.06], look: [-0.7, 0.4] });
  // prettier-ignore
  line(g, [[664, 278], [508, 330]], 5, C.white, false);
  dot(g, 508, 330, 7, C.coral);
}
/** the new street, with everybody in it who should be */
function lamp(g: G, x: number, y: number, s: number, late: boolean, moths: boolean) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  const cone = (c: string | CanvasGradient) => {
    g.beginPath();
    g.moveTo(-74, -306);
    g.lineTo(-22, -306);
    g.lineTo(66, 26);
    g.lineTo(-168, 26);
    g.closePath();
    fill(g, c);
  };
  cone(late ? '#4d5a78' : '#a88a68');
  const q = g.createLinearGradient(0, -310, 0, 40);
  q.addColorStop(0, 'rgba(255,214,120,.75)');
  q.addColorStop(1, 'rgba(255,214,120,.12)');
  cone(q);
  oval(g, -51, 26, 117, 20, 'rgba(255,220,130,.5)');
  // prettier-ignore
  line(g, [[0, 0], [0, -280], [-8, -324], [-48, -332]], 9, C.ink);
  // prettier-ignore
  poly(g, [[-88, -306], [-62, -336], [-36, -336], [-10, -306]], C.deep);
  oval(g, -49, -304, 26, 8, '#fff0b8');
  // prettier-ignore
  poly(g, [[-14, 0], [-10, -26], [10, -26], [14, 0]], C.ink);
  // prettier-ignore
  if (moths) for (const [mx, my, a] of [[-96, -270, 0.5], [-20, -258, -0.4], [-62, -236, 0.1], [-110, -318, 1], [14, -322, -0.8], [-40, -276, 2.6]]) {
    g.save();
    g.translate(mx, my);
    g.rotate(a);
    // prettier-ignore
    for (const k of [-1, 1]) poly(g, [[0, 3], [k * 13, -8], [k * 11, 6], [k * 3, 7]], C.white);
    oval(g, 0, 2, 2, 6, C.brown);
    g.restore();
  }
  g.restore();
}
function street(g: G, late: boolean, o: Look) {
  back(g, late ? '#22335a' : '#3a4f78', late ? '#3d4f74' : '#d98a5c');
  const r = rng(4);
  for (let i = 0; i < 26; i++) spark(g, r() * W, r() * 230, r.r(3, 8), 'rgba(255,240,200,.8)');
  if (late) {
    dot(g, 128, 96, 34, C.cream);
    dot(g, 144, 88, 32, '#22335a');
  }
  // prettier-ignore
  land(g, [[-20, 330], [300, 316], [820, 330]], late ? '#24433f' : '#3f6450');
  const wall = late ? ['#8c8f86', '#a08a5c', '#93604e'] : [C.cream, C.mustard, C.coral],
    roof = late ? '#1b2436' : C.navy;
  house(g, 90, 420, 1.5, wall[0], roof, { lit: true, porch: true });
  house(g, 268, 414, 1.4, wall[1], roof, { lit: true, porch: true });
  house(g, 690, 420, 1.55, wall[2], roof, { lit: true, porch: true });
  /* street and sidewalk */
  // prettier-ignore
  poly(g, [[-10, 420], [810, 420], [810, 610], [-10, 610]], late ? '#34445e' : '#6d6f76');
  // prettier-ignore
  poly(g, [[-10, 420], [810, 420], [810, 456], [-10, 456]], late ? '#5b6780' : '#b9ab94');
  // prettier-ignore
  for (let i = 0; i < 6; i++) poly(g, [[40 + i * 140, 522], [108 + i * 140, 522], [100 + i * 140, 534], [32 + i * 140, 534]], late ? '#8e94a0' : C.cream);
  /* one more, down at the corner. Real ones always have moths */
  lamp(g, 762, 452, 0.42, late, true);
  const X = 520,
    G0 = 470;
  /* it is only a lamp. But look what has gone from it, once he has been */
  if (!o.tall) lamp(g, X, G0, 1, late, !o.gone);
  else visitor(g, X, G0);
  /* a family out for the evening air */
  const at = o.tall,
    up: P2 | undefined = at ? [0.95, -1] : undefined;
  person(g, 178, 506, 208, { top: C.navy, legs: C.grey, tie: C.mustard, hat: C.tan, l: [-0.18, -0.2], look: up });
  // prettier-ignore
  person(g, 262, 508, 190, { top: C.coral, skirt: C.brick, hair: 'bob', hc: '#5a3622', l: [-0.12, 0.2], r: o.gone ? [0.15, 0.14] : at ? [0.16, -0.18] : [0.15, 0.14], look: up });
  person(g, 112, 510, 124, { kid: true, top: C.mustard, legs: C.brown, hc: '#8a5c30', l: [-0.22, -0.2], look: up });
  // prettier-ignore
  if (!o.gone) person(g, at ? 398 : 318, at ? 512 : 512, 104, { kid: true, top: C.white, skirt: C.teal, hair: 'bob', hc: '#d8a24a', l: at ? [-0.2, -0.16] : [-0.13, -0.05], r: at ? [0.17, -0.12] : [0.22, -0.2], look: at ? [0.9, -1] : undefined });
  /* and the dog, who has an opinion */
  const D = o.gone ? 338 : 58,
    face = o.gone || at ? 1 : -1;
  g.save();
  g.translate(D, 520);
  g.scale(face * 1.1, 1.1);
  // prettier-ignore
  line(g, [[-14, -10], [-14, 0]], 5, C.white, false);
  // prettier-ignore
  line(g, [[12, -10], [12, 0]], 5, C.white, false);
  box(g, -20, -26, 38, 18, 8);
  fill(g, C.white);
  oval(g, -4, -20, 9, 6, C.brown);
  dot(g, 22, -31, 9.5, C.white);
  // prettier-ignore
  poly(g, [[14, -38], [20, -40], [14, -26]], C.brown);
  oval(g, 30, -28, 6, 4, C.white);
  dot(g, 35, -29, 2.4, C.ink);
  dot(g, 24, -33, 1.6, C.ink);
  // prettier-ignore
  line(g, [[-20, -22], [-29, -33]], 4, C.white, false);
  g.restore();
}
/** he is painted as cheerfully as everybody else */
function visitor(g: G, x: number, y: number) {
  const hx = x - 74,
    hy = 176;
  /* the light comes from him, and it does not reach the ground */
  const q = g.createRadialGradient(hx, hy + 12, 6, hx, hy + 30, 190);
  q.addColorStop(0, 'rgba(255,224,140,.75)');
  q.addColorStop(1, 'rgba(255,224,140,0)');
  g.fillStyle = q;
  g.fillRect(hx - 200, hy - 160, 400, 400);
  /* legs like two posts */
  // prettier-ignore
  line(g, [[x - 14, 300], [x - 24, 388], [x - 12, y + 2]], 9, C.ink);
  // prettier-ignore
  line(g, [[x + 12, 300], [x + 8, 390], [x + 24, y + 4]], 9, C.ink);
  oval(g, x - 18, y + 3, 17, 5, C.ink);
  oval(g, x + 20, y + 5, 17, 5, C.ink);
  /* a long coat in strips */
  const r = rng(6);
  for (let i = 0; i < 9; i++) {
    const a = x - 40 + i * 10,
      L = r.r(150, 196);
    // prettier-ignore
    poly(g, [[x - 20 + i * 5, 168], [x - 13 + i * 5, 168], [a + 11, 168 + L], [a + 5, 168 + L + r.r(4, 16)], [a - 3, 168 + L - 3]], i % 2 ? '#1a2032' : '#29324a');
  }
  // prettier-ignore
  soft(g, [[x - 26, 186], [x - 20, 158], [x + 6, 146], [x + 28, 162], [x + 30, 190], [x + 2, 206]], '#1a2032');
  /* a neck that has thought about it, and a shade for a hat */
  // prettier-ignore
  line(g, [[x + 4, 164], [x - 4, 122], [x - 40, 112], [hx, hy - 26]], 8, C.ink);
  // prettier-ignore
  poly(g, [[hx - 40, hy], [hx - 14, hy - 32], [hx + 13, hy - 32], [hx + 38, hy]], C.deep);
  oval(g, hx - 1, hy + 2, 28, 10, '#fff0b8');
  /* one arm waves back. The other is already holding somebody's hand */
  // prettier-ignore
  line(g, [[x + 24, 178], [x + 72, 232], [x + 84, 150], [x + 96, 104]], 7, C.ink);
  // prettier-ignore
  for (let i = 0; i < 4; i++) line(g, [[x + 96, 104], [x + 88 + i * 10, 78 - (i % 3) * 7], [x + 84 + i * 15, 52 - (i === 1 || i === 2 ? 12 : 0)]], 3.6, C.ink);
  // prettier-ignore
  line(g, [[x - 22, 182], [x - 52, 266], [x - 58, 350], [x - 88, 414]], 7, C.ink);
  // prettier-ignore
  for (let i = 0; i < 4; i++) line(g, [[x - 88, 414], [x - 98 + i * 7, 430], [x - 106 + i * 6, 444 + (i % 2) * 5]], 3.4, C.ink);
}
const wave = (g: G, y: number, a: number, w: number, c: string, ph = 0) => {
  const p: P2[] = [];
  for (let i = 0; i <= 16; i++) p.push([-20 + i * 53, y + Math.sin(i * 1.3 + ph) * a]);
  line(g, p, w, c);
};
/** the dam itself: a curved wall, and a road along the top of it */
function wall(g: G, x: number, y: number, w: number, h: number) {
  g.beginPath();
  g.moveTo(x - w / 2, y);
  g.quadraticCurveTo(x, y + h * 0.17, x + w / 2, y);
  g.lineTo(x + w * 0.33, y + h);
  g.quadraticCurveTo(x, y + h * 1.12, x - w * 0.33, y + h);
  g.closePath();
  fill(g, C.white);
  g.save();
  g.clip();
  const q = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
  q.addColorStop(0, 'rgba(47,129,123,.45)');
  q.addColorStop(0.42, 'rgba(47,129,123,0)');
  q.addColorStop(1, 'rgba(30,45,69,.3)');
  g.fillStyle = q;
  g.fillRect(x - w / 2, y, w, h * 1.3);
  for (let i = 1; i < 7; i++) {
    g.beginPath();
    g.moveTo(x - w / 2, y + (h * i) / 7);
    g.quadraticCurveTo(x, y + (h * i) / 7 + h * 0.16, x + w / 2, y + (h * i) / 7);
    g.lineWidth = 2;
    g.strokeStyle = 'rgba(30,45,69,.2)';
    g.stroke();
  }
  g.restore();
  g.beginPath();
  g.moveTo(x - w / 2 - 14, y - 3);
  g.quadraticCurveTo(x, y + h * 0.16, x + w / 2 + 14, y - 3);
  g.lineWidth = 13;
  g.strokeStyle = C.mustard;
  g.stroke();
  /* two sluices, wide open */
  for (const s of [-1, 1]) {
    // prettier-ignore
    poly(g, [[x + s * w * 0.1 - 13, y + h * 0.7], [x + s * w * 0.1 + 13, y + h * 0.7], [x + s * w * 0.1 + 25, y + h * 1.2], [x + s * w * 0.1 - 25, y + h * 1.2]], C.pale);
    g.fillStyle = C.navy;
    g.fillRect(x + s * w * 0.1 - 15, y + h * 0.63, 30, h * 0.09);
  }
}
const num = (g: G, n: number, x: number, y: number, r = 19) => {
  dot(g, x, y, r, C.navy);
  text(g, String(n), x, y + 1, r * 1.35, C.white, `800 PX ${FONT.ov}`);
};
export const STRIP: Slide[] = [
  {
    say: 'Hello, boys and girls. When you hear this sound, turn the knob.',
    secs: 4.2,
    art(g) {
      back(g, C.coral, '#d3532f');
      const r = rng(2);
      for (let i = 0; i < 15; i++) spark(g, r() * W, r() * H, r.r(8, 30), i % 3 ? 'rgba(255,240,200,.35)' : C.mustard, r() * 0.4);
      // prettier-ignore
      land(g, [[-20, 486], [260, 470], [540, 494], [820, 474]], C.deep);
      wave(g, 520, 9, 7, C.teal);
      wave(g, 556, 9, 7, C.sky, 1.7);
      // prettier-ignore
      soft(g, [[70, 190], [150, 74], [400, 48], [650, 70], [738, 200], [668, 346], [400, 384], [128, 350]], C.white);
      // prettier-ignore
      soft(g, [[90, 192], [164, 92], [400, 66], [640, 90], [716, 200], [650, 328], [400, 362], [148, 334]], C.cream);
      text(g, 'The Dam', 400, 146, 92, C.navy, `400 PX ${FONT.cap}`, -0.03);
      text(g, 'and You', 410, 240, 92, C.coral, `400 PX ${FONT.cap}`, -0.03);
      text(g, 'A filmstrip for grades five and six', 400, 318, 25, C.deep, `800 PX ${FONT.ov}`);
      person(g, 118, 540, 210, { kid: true, top: C.mustard, legs: C.navy, hc: C.brown, r: [0.26, -0.22], look: [0.7, -0.6], mouth: 'open' });
      person(g, 690, 544, 196, { kid: true, top: C.white, skirt: C.teal, hair: 'braids', hc: '#5a3622', l: [-0.26, -0.2], look: [-0.7, -0.6] });
      text(g, 'Water and Power Board, 1952', 400, 574, 21, C.cream, `600 PX ${FONT.ov}`);
    },
  },
  {
    say: 'Very good. Somebody in this room has a gift for knobs.',
    secs: 3.6,
    art(g) {
      back(g, C.sky, '#8fbfb4');
      dry(g, 0, 60, 760, 480, 'rgba(255,255,240,.3)', 40, 3);
      /* the knob, as big as it feels */
      const x = 372,
        y = 312;
      dot(g, x + 10, y + 14, 158, 'rgba(28,81,87,.4)');
      g.beginPath();
      for (let i = 0; i < 48; i++) {
        const a = (i / 48) * TAU,
          R = i % 2 ? 158 : 146;
        g.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R);
      }
      fill(g, C.navy);
      dot(g, x, y, 112, C.deep);
      dot(g, x, y, 100, C.teal);
      g.save();
      g.translate(x, y);
      g.rotate(-0.6);
      box(g, -13, -92, 26, 60, 12);
      fill(g, C.white);
      g.restore();
      /* once, and to the right */
      const A = (a: number, R: number): P2 => [x + Math.cos(a) * R, y + Math.sin(a) * R];
      line(
        g,
        Array.from({ length: 12 }, (_, i) => A(-2.5 + i * 0.165, 206)),
        24,
        C.coral,
      );
      poly(g, [A(-0.46, 206), A(-0.72, 246), A(-0.74, 168)], C.coral);
      text(g, 'ONCE', 120, 84, 54, C.navy, `400 PX ${FONT.cap}`, -0.08);
      /* the hand of a good listener */
      // prettier-ignore
      line(g, [[840, 560], [700, 474], [586, 404]], 104, C.mustard);
      // prettier-ignore
      line(g, [[652, 446], [668, 420]], 108, C.white, false);
      // prettier-ignore
      soft(g, [[640, 420], [560, 352], [496, 330], [478, 368], [520, 440], [590, 486]], '#f0bd96');
      // prettier-ignore
      line(g, [[560, 392], [516, 332], [496, 266]], 38, '#f0bd96');
      // prettier-ignore
      line(g, [[588, 460], [510, 452], [470, 408]], 36, '#f0bd96');
      // prettier-ignore
      line(g, [[606, 398], [560, 330], [540, 268]], 34, '#e6ae86');
      dot(g, 494, 262, 8, '#fbdcc4');
      dot(g, 468, 404, 8, '#fbdcc4');
      /* the sound, for those who sat too far back */
      // prettier-ignore
      line(g, [[676, 96], [664, 134], [742, 134], [730, 96]], 1, C.mustard);
      // prettier-ignore
      soft(g, [[668, 138], [680, 88], [703, 74], [726, 88], [738, 138]], C.mustard);
      dot(g, 703, 146, 10, C.brown);
      // prettier-ignore
      for (const [a, b] of [[-1, 646], [1, 760]]) for (let i = 0; i < 2; i++) line(g, [[b + a * i * 16, 92 - i * 6], [b + a * (10 + i * 16), 112], [b + a * i * 16, 132 + i * 6]], 6, C.coral);
    },
  },
  { say: 'This is Marrow. Everyone agreed it was a very nice town.', secs: 4.6, art: (g) => valley(g, false) },
  { say: 'Everyone agreed it was in the way.', secs: 3.6, art: (g) => valley(g, true) },
  {
    say: 'Water turns a wheel. The wheel makes electricity. Electricity makes toast.',
    secs: 5.4,
    art(g) {
      back(g, C.mustard, '#dd9a2c');
      // prettier-ignore
      soft(g, [[36, 120], [200, 40], [560, 56], [764, 130], [770, 420], [600, 556], [180, 550], [30, 420]], C.cream);
      /* 1 */
      g.save();
      box(g, 62, 210, 170, 150, 20);
      g.clip();
      g.fillStyle = C.sky;
      g.fillRect(40, 200, 220, 170);
      for (let i = 0; i < 4; i++) wave(g, 256 + i * 32, 10, 13, i % 2 ? C.teal : C.deep, i * 1.4);
      g.restore();
      /* 2 */
      const wx = 336,
        wy = 292;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + 0.2;
        // prettier-ignore
        line(g, [[wx, wy], [wx + Math.cos(a) * 72, wy + Math.sin(a) * 72]], 9, C.brown, false);
        const b = a + 0.2;
        // prettier-ignore
        line(g, [[wx + Math.cos(a) * 66, wy + Math.sin(a) * 66], [wx + Math.cos(b) * 88, wy + Math.sin(b) * 88]], 15, C.coral, false);
      }
      g.beginPath();
      g.arc(wx, wy, 60, 0, TAU);
      g.lineWidth = 10;
      g.strokeStyle = C.brown;
      g.stroke();
      dot(g, wx, wy, 17, C.navy);
      /* 3: along a wire, with a bird that knows nothing about it */
      for (const x of [462, 588]) {
        // prettier-ignore
        line(g, [[x, 388], [x, 186]], 10, C.brown, false);
        // prettier-ignore
        line(g, [[x - 34, 204], [x + 34, 204]], 8, C.brown, false);
      }
      // prettier-ignore
      for (const d of [-26, 26]) line(g, [[424, 214 + d * 0.3], [462 + d, 198], [525 + d, 226], [588 + d, 198], [648, 262]], 3.4, C.navy);
      // prettier-ignore
      soft(g, [[508, 214], [520, 196], [540, 198], [552, 208], [532, 220]], C.teal);
      dot(g, 516, 199, 8, C.teal);
      // prettier-ignore
      poly(g, [[502, 199], [509, 196], [509, 202]], C.mustard);
      // prettier-ignore
      for (const [x, y] of [[492, 176], [560, 172], [630, 218]]) spark(g, x, y, 17, C.coral, 0.3);
      /* 4 */
      for (const [x, y, a] of [
        [656, 246, -0.14],
        [698, 232, 0.12],
      ]) {
        g.save();
        g.translate(x, y);
        g.rotate(a);
        box(g, -26, -40, 52, 74, 15);
        fill(g, C.brown);
        box(g, -20, -34, 40, 62, 11);
        fill(g, C.tan);
        g.restore();
      }
      box(g, 612, 280, 136, 92, 24);
      fill(g, C.grey);
      box(g, 612, 280, 136, 40, 20);
      fill(g, C.white);
      g.fillStyle = C.navy;
      g.fillRect(630, 284, 100, 7);
      box(g, 604, 366, 152, 12, 6);
      fill(g, C.navy);
      // prettier-ignore
      line(g, [[756, 332], [774, 332]], 8, C.navy, false);
      [140, 336, 526, 680].forEach((x, i) => num(g, i + 1, x, 424, 23));
      // prettier-ignore
      for (const x of [214, 420, 594]) poly(g, [[x + 2, 410], [x + 30, 424], [x + 2, 438]], C.coral);
      // prettier-ignore
      for (const [x, w] of [[196, 26], [394, 34], [574, 26]]) line(g, [[x - w / 2, 424], [x + w / 2, 424]], 7, C.coral, false);
      text(g, 'And there you are.', 400, 500, 38, C.navy);
      text(g, 'How it works', 400, 108, 46, C.coral, `400 PX ${FONT.cap}`, -0.02);
    },
  },
  {
    say: 'A dam is a wall that has made up its mind.',
    secs: 3.8,
    art(g) {
      back(g, '#f3dca0', '#efc56a');
      sun(g, 400, 196, 74, C.coral, 18, 'rgba(255,246,214,.55)');
      // prettier-ignore
      land(g, [[-20, 210], [90, 190], [200, 260], [260, 420], [300, 620]], C.moss);
      // prettier-ignore
      poly(g, [[-20, 210], [100, 190], [196, 262], [262, 430], [300, 620], [-20, 620]], C.moss);
      // prettier-ignore
      poly(g, [[820, 196], [704, 184], [606, 262], [540, 430], [500, 620], [820, 620]], C.olive);
      wall(g, 400, 226, 520, 262);
      // prettier-ignore
      poly(g, [[180, 620], [250, 536], [560, 536], [640, 620]], C.teal);
      wave(g, 566, 6, 5, 'rgba(255,248,220,.6)');
      // prettier-ignore
      for (const [x, y, s] of [[40, 260, 1], [90, 300, 1.2], [150, 350, 1.1], [60, 380, 1.4], [730, 270, 1.1], [680, 320, 1.2], [760, 370, 1.4], [640, 420, 1.1], [180, 460, 1.3]]) tree(g, x, y, s, x < 400 ? '#40542a' : C.moss);
      /* an engineer, for size */
      person(g, 330, 246, 40, { top: C.navy, legs: C.navy, hat: C.tan, r: [0.24, -0.16] });
      person(g, 470, 247, 40, { top: C.brick, legs: C.brown, hat: C.brown, l: [-0.1, 0.2] });
      // prettier-ignore
      line(g, [[342, 206], [360, 190]], 2.4, C.white, false);
    },
  },
  {
    say: 'Every family was asked. Every family said yes, or moved.',
    secs: 4.6,
    art(g) {
      back(g, C.pale, C.sky);
      // prettier-ignore
      land(g, [[-20, 486], [400, 470], [820, 488]], C.leaf);
      /* a porch with a light, and a pile of boxes that is already packed */
      // prettier-ignore
      poly(g, [[372, 500], [372, 40], [820, 40], [820, 500]], C.cream);
      // prettier-ignore
      for (let i = 0; i < 12; i++) line(g, [[372, 66 + i * 38], [820, 66 + i * 38]], 2, 'rgba(123,74,43,.22)', false);
      // prettier-ignore
      poly(g, [[330, 96], [820, 60], [820, 22], [330, 58]], C.brick);
      // prettier-ignore
      line(g, [[352, 92], [352, 500]], 13, C.white, false);
      g.fillStyle = C.brown;
      g.fillRect(478, 168, 176, 330);
      g.fillStyle = '#3a2a26';
      g.fillRect(490, 180, 152, 318);
      // prettier-ignore
      line(g, [[694, 176], [694, 156]], 5, C.ink, false);
      dot(g, 694, 190, 16, C.gold);
      // prettier-ignore
      for (const [x, y, w, h, c] of [[692, 440, 96, 60, C.tan], [706, 384, 76, 56, '#bd8650'], [664, 470, 40, 30, C.mustard]] as [number, number, number, number, string][]) {
        g.fillStyle = c;
        g.fillRect(x, y, w, h);
        // prettier-ignore
        line(g, [[x + w / 2, y], [x + w / 2, y + h]], 4, C.cream, false);
      }
      text(g, 'GOOD CHINA', 740, 474, 13, C.brown, `800 PX ${FONT.ov}`);
      person(g, 612, 498, 300, { top: C.brown, legs: C.navy, hc: '#3f2d20', l: [-0.02, 0.24], r: [0.02, 0.24], look: [-0.7, 0] });
      person(g, 524, 500, 274, { top: C.teal, skirt: C.deep, hair: 'bun', hc: '#5a3622', l: [0.06, 0.18], look: [-0.7, 0] });
      person(g, 452, 502, 168, { kid: true, top: C.white, skirt: C.coral, hair: 'bob', hc: '#5a3622', r: [0.14, -0.06], look: [-0.7, -0.4] });
      /* he has a pencil behind each ear */
      // prettier-ignore
      person(g, 214, 512, 352, { top: C.grey, legs: C.grey, tie: C.coral, hat: C.tan, r: [0.19, 0.06], l: [-0.06, 0.2], look: [0.8, 0], mouth: 'open' });
      g.save();
      g.translate(312, 278);
      g.rotate(0.16);
      g.fillStyle = C.brown;
      g.fillRect(-34, -46, 68, 92);
      g.fillStyle = C.white;
      g.fillRect(-28, -36, 56, 76);
      for (let i = 0; i < 5; i++) {
        // prettier-ignore
        line(g, [[-2, -24 + i * 14], [22, -24 + i * 14]], 3, C.navy, false);
        // prettier-ignore
        line(g, [[-22, -26 + i * 14], [-17, -20 + i * 14], [-9, -31 + i * 14]], 3.4, C.coral, false);
      }
      g.restore();
    },
  },
  {
    say: 'Everybody was counted, and nobody was left out.',
    secs: 4.6,
    art(g) {
      back(g, C.gold, C.mustard);
      // prettier-ignore
      soft(g, [[-30, 120], [200, 60], [600, 70], [830, 130], [830, 470], [-30, 470]], C.cream);
      // prettier-ignore
      land(g, [[-20, 470], [400, 462], [820, 470]], C.olive);
      text(g, 'All present', 430, 104, 52, C.navy, `400 PX ${FONT.cap}`, -0.015);
      person(g, 84, 548, 320, { top: C.navy, legs: C.navy, tie: C.mustard, hc: '#3a2a20', r: [0.2, 0.02], look: [0.8, 0.2] });
      g.save();
      g.translate(172, 350);
      g.rotate(-0.1);
      g.fillStyle = C.brown;
      g.fillRect(-24, -34, 48, 68);
      g.fillStyle = C.white;
      g.fillRect(-19, -27, 38, 56);
      // prettier-ignore
      for (let i = 0; i < 5; i++) line(g, [[-13, -18 + i * 10], [13, -18 + i * 10]], 2.4, C.navy, false);
      g.restore();
      /* ten of them. The brush went on for a little longer than the list */
      const K: Who[] = [
        { top: C.coral, legs: C.navy, hc: '#8a5c30' },
        { top: C.teal, skirt: C.deep, hair: 'bob', hc: '#5a3622' },
        { top: C.white, legs: C.brown, hc: '#d8a24a' },
        { top: C.brick, skirt: C.brick, hair: 'braids', hc: '#d8a24a', ribbon: C.navy },
        { top: C.mustard, legs: C.navy, hc: '#2c2420', skin: '#c08a62' },
        { top: C.sky, skirt: C.white, hair: 'bob', hc: '#b0552c' },
        { top: C.moss, legs: C.brown, hc: '#5a3622' },
        { top: C.pink, skirt: C.coral, hair: 'bun', hc: '#5a3622' },
        { top: C.deep, legs: C.grey, hc: '#b0552c' },
        { top: C.white, skirt: C.navy, hair: 'braids', hc: '#5a3622', ribbon: C.teal },
      ];
      const hs = [150, 164, 142, 158, 170, 146, 162, 150, 168, 152];
      K.forEach((k, i) => {
        const x = 224 + i * 55,
          y = 528 + (i % 2) * 14,
          h = hs[i];
        person(g, x, y, h, { ...k, kid: true, l: i % 3 === 1 ? [-0.14, -0.2] : undefined });
        num(g, i + 1, x, y - h - 26, 17);
      });
      person(g, 790, 536, 166, { kid: true, top: '#6d7683', skirt: '#59626f', hair: 'braids', hc: '#2a1e18', ribbon: '#9c2f2c', mouth: 'line' });
    },
  },
  {
    say: 'The water came up slowly, so as not to upset anyone.',
    secs: 4.4,
    art(g) {
      back(g, C.pale, '#e9dcb4');
      dot(g, 660, 110, 40, C.gold);
      // prettier-ignore
      for (const [x, y, s] of [[150, 96, 1], [420, 70, 1.2]]) soft(g, [[x - 60 * s, y + 14], [x - 30 * s, y - 16 * s], [x + 14 * s, y - 20 * s], [x + 62 * s, y + 8], [x + 30 * s, y + 22], [x - 30 * s, y + 24]], C.white);
      // prettier-ignore
      land(g, [[-20, 260], [200, 220], [480, 262], [820, 214]], C.leaf);
      house(g, 150, 442, 1.9, C.cream, C.coral, { door: C.teal });
      house(g, 640, 450, 2, C.mustard, C.brown, { door: C.brick });
      // prettier-ignore
      poly(g, [[360, 440], [360, 236], [448, 236], [448, 440]], C.white);
      // prettier-ignore
      poly(g, [[346, 240], [404, 116], [462, 240]], C.deep);
      dot(g, 404, 276, 15, C.navy);
      /* the lake arrives */
      g.save();
      g.globalAlpha = 0.86;
      // prettier-ignore
      land(g, [[-20, 396], [180, 390], [420, 400], [620, 390], [820, 398]], '#5fb0ad');
      g.restore();
      // prettier-ignore
      land(g, [[-20, 470], [220, 462], [500, 474], [820, 460]], C.teal);
      wave(g, 400, 4, 6, C.white);
      wave(g, 508, 7, 5, 'rgba(255,248,220,.4)', 2);
      wave(g, 556, 7, 5, 'rgba(255,248,220,.3)', 4);
      /* a duck who has never had it so good */
      // prettier-ignore
      soft(g, [[272, 398], [252, 380], [282, 372], [316, 372], [336, 384], [312, 402]], C.white);
      dot(g, 330, 362, 13, C.moss);
      // prettier-ignore
      poly(g, [[341, 360], [360, 364], [341, 369]], C.mustard);
      dot(g, 334, 359, 2.2, C.ink);
      /* a boat with a lamp, a clock and the cat */
      // prettier-ignore
      soft(g, [[452, 420], [480, 414], [584, 414], [612, 420], [590, 452], [474, 452]], C.brick);
      box(g, 476, 366, 32, 50, 4);
      fill(g, C.brown);
      dot(g, 492, 382, 10, C.white);
      // prettier-ignore
      line(g, [[492, 382], [492, 375]], 2, C.ink, false);
      // prettier-ignore
      soft(g, [[534, 416], [532, 388], [546, 376], [562, 388], [564, 416]], C.ink);
      dot(g, 547, 370, 12, C.ink);
      // prettier-ignore
      poly(g, [[536, 364], [538, 350], [546, 360]], C.ink);
      // prettier-ignore
      poly(g, [[550, 360], [557, 350], [559, 364]], C.ink);
      dot(g, 543, 369, 2, C.gold);
      dot(g, 552, 369, 2, C.gold);
      // prettier-ignore
      line(g, [[564, 412], [580, 404], [578, 388]], 5, C.ink);
      /* and somebody at the window */
      // prettier-ignore
      soft(g, [[150, 540], [176, 524], [204, 540], [176, 556]], C.coral);
      // prettier-ignore
      poly(g, [[202, 540], [222, 526], [222, 554]], C.coral);
      dot(g, 164, 537, 3, C.ink);
    },
  },
  {
    say: 'This is the new Marrow. It is just like the old one, only dry.',
    secs: 4.8,
    art(g) {
      back(g, C.sky, '#e8dfb8');
      sun(g, 640, 116, 48, C.gold, 14, 'rgba(255,250,220,.3)');
      // prettier-ignore
      land(g, [[-20, 300], [180, 240], [420, 268], [660, 230], [820, 262]], C.leaf);
      /* the same seven roofs with a ruler */
      const P: [string, string][] = [
        [C.cream, C.coral],
        [C.mustard, C.coral],
        [C.sky, C.coral],
      ];
      for (let i = 0; i < 6; i++) house(g, 82 + i * 127, 372, 1.05, P[i % 3][0], P[i % 3][1], { porch: true });
      // prettier-ignore
      poly(g, [[-10, 372], [810, 372], [810, 404], [-10, 404]], '#8d8b80');
      g.fillStyle = C.cream;
      for (let i = 0; i < 10; i++) g.fillRect(20 + i * 84, 386, 40, 5);
      // prettier-ignore
      land(g, [[-20, 404], [820, 404]], C.olive);
      /* a water tower, so that nobody misses it */
      // prettier-ignore
      line(g, [[340, 250], [352, 160]], 6, C.navy, false);
      // prettier-ignore
      line(g, [[412, 250], [400, 160]], 6, C.navy, false);
      box(g, 336, 100, 80, 66, 26);
      fill(g, C.white);
      // prettier-ignore
      poly(g, [[334, 114], [376, 82], [418, 114]], C.coral);
      text(g, 'MARROW', 376, 140, 16, C.navy, `800 PX ${FONT.ov}`);
      cow(g, 636, 476, 1.05);
      person(g, 284, 500, 150, { top: C.brick, skirt: C.navy, hair: 'bun', hc: '#5a3622', r: [0.2, -0.2] });
      person(g, 346, 504, 100, { kid: true, top: C.mustard, legs: C.brown, l: [-0.2, -0.18] });
      /* the lake keeps to its place */
      // prettier-ignore
      land(g, [[-20, 540], [240, 528], [520, 546], [820, 530]], C.teal);
      wave(g, 566, 5, 5, 'rgba(255,248,220,.5)');
      box(g, 78, 470, 118, 40, 5);
      fill(g, C.white);
      // prettier-ignore
      line(g, [[96, 510], [96, 548]], 6, C.brown, false);
      // prettier-ignore
      line(g, [[178, 510], [178, 546]], 6, C.brown, false);
      text(g, 'LAKE', 137, 491, 25, C.navy, `800 PX ${FONT.ov}`);
    },
  },
  { say: 'Every street has its own street lamp. Nobody will ever be in the dark again.', secs: 5.6, art: (g, o) => street(g, false, o) },
  { say: 'When a light is on, somebody is home. That is how you can tell.', secs: 4.8, art: (g, o) => street(g, true, o) },
  {
    say: 'And what can you do to help? Nothing. It has all been thought of.',
    secs: 4.8,
    art(g) {
      back(g, '#efc98a', C.cream);
      wall(g, 250, 150, 440, 200);
      // prettier-ignore
      poly(g, [[-20, 160], [40, 150], [96, 260], [130, 400], [-20, 400]], C.moss);
      // prettier-ignore
      poly(g, [[820, 140], [470, 146], [404, 262], [372, 400], [820, 400]], C.olive);
      // prettier-ignore
      land(g, [[-20, 392], [300, 380], [560, 392], [820, 376]], C.leaf);
      person(g, 500, 548, 372, { top: C.grey, legs: C.grey, tie: C.coral, hat: C.tan, l: [-0.21, 0.1], r: [0.02, 0.27], look: [-0.6, 0.6] });
      /* he only wanted to carry some of it */
      person(g, 356, 556, 204, { kid: true, top: C.coral, legs: C.navy, hc: '#8a5c30', l: [-0.12, 0.17], look: [0.6, -0.7], mouth: 'line' });
      g.save();
      g.translate(286, 470);
      // prettier-ignore
      poly(g, [[-28, -20], [28, -20], [20, 34], [-20, 34]], C.teal);
      oval(g, 0, -20, 28, 8, C.sky);
      // prettier-ignore
      line(g, [[-26, -22], [0, -50], [26, -22]], 4, C.navy);
      g.restore();
      person(g, 660, 552, 190, {
        kid: true,
        top: C.white,
        skirt: C.mustard,
        hair: 'bob',
        hc: '#5a3622',
        l: [0.06, 0.16],
        r: [-0.06, 0.16],
        look: [-0.7, -0.3],
      });
      text(g, 'Thank you!', 604, 96, 56, C.coral, `400 PX ${FONT.cap}`, -0.05);
    },
  },
  {
    say: 'The end. Whoever is nearest the light switch, please.',
    secs: 3.8,
    art(g) {
      back(g, '#e88a4e', C.gold);
      sun(g, 400, 330, 96, C.cream, 16, 'rgba(255,246,214,.28)');
      // prettier-ignore
      land(g, [[-20, 330], [140, 262], [300, 330], [400, 342], [520, 326], [680, 250], [820, 320]], C.deep);
      // prettier-ignore
      land(g, [[-20, 352], [820, 352]], C.teal);
      // prettier-ignore
      for (let i = 0; i < 9; i++) line(g, [[400 - 90 + i * 7, 372 + i * 20], [400 + 90 - i * 7, 372 + i * 20]], 7, 'rgba(251,243,221,.65)', false);
      // prettier-ignore
      for (const [x, y, s] of [[60, 340, 1], [104, 344, 0.8], [724, 340, 1], [770, 344, 0.8]]) tree(g, x, y, s, C.navy);
      text(g, 'The End', 406, 186, 130, C.navy, `400 PX ${FONT.cap}`, -0.04);
      text(g, 'The End', 400, 180, 130, C.white, `400 PX ${FONT.cap}`, -0.04);
      // prettier-ignore
      soft(g, [[236, 470], [262, 464], [352, 464], [378, 470], [358, 494], [256, 494]], C.brick);
      person(g, 306, 480, 76, { kid: true, top: C.mustard, legs: C.brown, r: [0.2, -0.2] });
      text(g, 'Please roll me up again.', 400, 566, 25, C.cream, `800 PX ${FONT.ov}`);
    },
  },
];
/** the number of the frame in which somebody stands where a lamp was */
export const TALL = 11;
/** draw frame i (0 to 13). It has been in a drawer since 1952: its blues have gone first */
export function slideArt(g: G, w: number, h: number, i: number, o: Look = {}, list = STRIP) {
  const s = list[clamp(i, 0, list.length - 1)];
  g.save();
  g.beginPath();
  g.rect(0, 0, w, h);
  g.clip();
  g.scale(w / W, h / H);
  s.art(g, o);
  /* the grain of the paint, and what the lamp has done to the dye */
  const r = rng(i * 31 + 7);
  for (let k = 0; k < 260; k++) {
    g.fillStyle = r() < 0.5 ? 'rgba(255,250,225,.09)' : 'rgba(60,24,14,.075)';
    g.fillRect(r() * W, r() * H, r.r(2, 26), r.r(1, 3));
  }
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = '#ffe2cc';
  g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = 'rgba(214,92,62,.06)';
  g.fillRect(0, 0, W, H);
  halftone(g, 0, 0, W, H, 4, 0.05, '60,20,20');
  g.restore();
}
/** frame i as a texture, 800 by 600 */
export function slideTex(i: number, o: Look = {}): THREE.CanvasTexture {
  const [c, g] = canvas(W, H);
  slideArt(g, W, H, i, o);
  return canvasTex(c);
}
