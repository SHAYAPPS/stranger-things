// Everything flat in the History Room: some twenty typed cards, a photograph with thirteen faces, a map, four mayors with one nose.
import { F, fit } from '../../kit/signs';
import { PI, rng, TAU } from '../../core/util';
import type { World } from '../../core/world';
import { type Draw, Sheet } from '../school/sheet';
import { BOOK, CASES, FACES, WALL } from './cases';
import type { Day } from './plan';
type G = CanvasRenderingContext2D;
const fill = (g: G, w: number, h: number, c: string) => {
  g.fillStyle = c;
  g.fillRect(0, 0, w, h);
};
/** a machine from 1938 with a capital H of its own opinion, and an "e" that has jumped since 1962 */
export function typed(g: G, t: string, x: number, y: number, px: number, o: { align?: 'left' | 'center'; c?: string; seed?: number } = {}) {
  const r = rng((o.seed ?? 1) * 17 + t.length);
  g.save();
  g.font = `700 ${px}px ${F.cp}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = o.c || '#2a241c';
  const d = px * 0.602;
  let X = o.align === 'left' ? x + d / 2 : x - ((t.length - 1) * d) / 2;
  for (const c of t) {
    const e = c === 'e' || c === 'E';
    g.globalAlpha = r.r(0.76, 1);
    g.fillText(c, X + r.r(-0.3, 0.3), y - (e ? px * 0.17 : 0) + r.r(-0.35, 0.35));
    X += d;
  }
  g.restore();
}
/** a file card, a little yellow, with a pinhole */
export const card =
  (t: string[], o: { px?: number; pad?: number; left?: boolean; seed?: number; c?: string } = {}): Draw =>
  (g, w, h) => {
    fill(g, w, h, o.c || '#f0e6cb');
    const r = rng((o.seed ?? 3) * 7 + t.length),
      q = g.createLinearGradient(0, 0, w, h);
    q.addColorStop(0, 'rgba(160,120,60,.16)');
    q.addColorStop(0.4, 'rgba(160,120,60,0)');
    q.addColorStop(1, 'rgba(120,80,40,.2)');
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = 'rgba(90,60,30,.08)';
      g.fillRect(r() * w, r() * h, 1 + r() * 7, 1);
    }
    const n = t.length,
      long = Math.max(...t.map((s) => s.length)),
      px = Math.min(o.px ?? 24, (w * 0.92) / (long * 0.602), (h * 0.84) / (n * 1.22)),
      y0 = h / 2 - ((n - 1) * px * 1.22) / 2;
    t.forEach((s, i) =>
      typed(g, s, o.left ? w * 0.05 : w / 2, y0 + i * px * 1.22, px, { align: o.left ? 'left' : 'center', seed: i + (o.seed ?? 3) }),
    );
  };
/** old photographs: brown, and dark at the edges */
const age = (g: G, w: number, h: number, k = 1) => {
  const q = g.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, w * 0.68);
  q.addColorStop(0, 'rgba(60,40,20,0)');
  q.addColorStop(1, `rgba(50,34,18,${0.5 * k})`);
  g.fillStyle = q;
  g.fillRect(0, 0, w, h);
  const r = rng(w);
  g.strokeStyle = 'rgba(250,240,220,.22)';
  g.lineWidth = 1;
  for (let i = 0; i < 7; i++) {
    const x = r() * w,
      y = r() * h;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + r.r(-30, 30), y + r.r(-14, 14));
    g.stroke();
  }
};
interface Face {
  x: number;
  y: number;
  /** half the height of the head */
  R: number;
  /** `loops`: braids, looped up and tied beside the ears. Nobody but Wren */
  hair: 'loops' | 'bob' | 'crop' | 'cap' | 'part' | 'bow' | 'bun' | 'bald';
  hc: string;
  skin?: string;
  coat: string;
  collar?: string;
  /** width and length of the nose: that is how you know them */
  nose?: [number, number];
  mood?: number;
  old?: boolean;
  sneeze?: boolean;
  beard?: boolean;
}
/** somebody in a photograph, down to the elbows */
function portrait(g: G, f: Face, body = 2.7) {
  const { x, y, R } = f,
    s = f.skin || '#d9c9a9';
  g.save();
  g.lineCap = 'round';
  /* shoulders */
  g.fillStyle = f.coat;
  g.beginPath();
  g.moveTo(x - R * 1.75, y + R * body);
  g.quadraticCurveTo(x - R * 1.8, y + R * 1.35, x - R * 0.6, y + R * 1.1);
  g.lineTo(x + R * 0.6, y + R * 1.1);
  g.quadraticCurveTo(x + R * 1.8, y + R * 1.35, x + R * 1.75, y + R * body);
  g.fill();
  g.fillStyle = s;
  g.fillRect(x - R * 0.26, y + R * 0.7, R * 0.52, R * 0.55);
  if (f.collar) {
    g.fillStyle = f.collar;
    for (const k of [1, -1]) {
      g.beginPath();
      g.moveTo(x, y + R * 1.32);
      g.lineTo(x + k * R * 0.66, y + R * 1.05);
      g.lineTo(x + k * R * 0.52, y + R * 1.62);
      g.fill();
    }
  }
  if (f.hair === 'loops' || f.hair === 'bob' || f.hair === 'bow') {
    g.fillStyle = f.hc;
    g.beginPath();
    g.ellipse(x, y - R * 0.02, R * 0.98, R * (f.hair === 'loops' ? 1.02 : 1.16), 0, 0, TAU);
    g.fill();
  }
  if (f.hair === 'loops')
    for (const k of [1, -1]) {
      const X = x + k * R * 0.98,
        Y = y + R * 0.72;
      /* the braid, down and up again */
      g.strokeStyle = f.hc;
      g.lineWidth = R * 0.24;
      g.beginPath();
      g.ellipse(X, Y, R * 0.17, R * 0.5, -k * 0.14, 0, TAU);
      g.stroke();
      g.strokeStyle = 'rgba(58,38,20,.4)';
      g.lineWidth = R * 0.05;
      for (const q of [1, -1])
        for (let i = 0; i < 4; i++) {
          const Y0 = Y - R * 0.3 + i * R * 0.22;
          g.beginPath();
          g.moveTo(X + q * R * 0.1, Y0 + R * 0.07);
          g.lineTo(X + q * R * 0.26, Y0 - R * 0.05);
          g.stroke();
        }
      /* the bow that holds it */
      g.fillStyle = f.collar || '#5a3630';
      for (const q of [1, -1]) {
        g.beginPath();
        g.ellipse(X + q * R * 0.2, y + R * 0.16, R * 0.23, R * 0.14, q * 0.45, 0, TAU);
        g.fill();
      }
    }
  /* head and ears */
  g.fillStyle = s;
  g.beginPath();
  g.ellipse(x, y, R * 0.8, R, 0, 0, TAU);
  g.fill();
  if (f.hair === 'crop' || f.hair === 'part' || f.hair === 'cap' || f.hair === 'bald')
    for (const k of [1, -1]) {
      g.beginPath();
      g.ellipse(x + k * R * 0.82, y + R * 0.08, R * 0.15, R * 0.24, 0, 0, TAU);
      g.fill();
    }
  const sh = g.createLinearGradient(x - R, 0, x + R, 0);
  sh.addColorStop(0.45, 'rgba(70,45,20,0)');
  sh.addColorStop(1, 'rgba(70,45,20,.38)');
  g.fillStyle = sh;
  g.beginPath();
  g.ellipse(x, y, R * 0.8, R, 0, 0, TAU);
  g.fill();
  /* hair on top */
  g.fillStyle = f.hc;
  if (f.hair === 'cap') {
    g.beginPath();
    g.ellipse(x, y - R * 0.62, R * 0.95, R * 0.46, 0, PI, TAU);
    g.fill();
    g.fillRect(x - R * 0.95, y - R * 0.66, R * 1.9, R * 0.16);
  } else if (f.hair !== 'bald') {
    g.beginPath();
    g.moveTo(x - R * 0.84, y - R * 0.02);
    g.quadraticCurveTo(x - R * 0.92, y - R * 1.1, x, y - R * 1.12);
    g.quadraticCurveTo(x + R * 0.92, y - R * 1.1, x + R * 0.84, y - R * 0.02);
    if (f.hair === 'crop') g.quadraticCurveTo(x + R * 0.5, y - R * 0.72, x, y - R * 0.68);
    else if (f.hair === 'part') g.quadraticCurveTo(x + R * 0.3, y - R * 0.86, x - R * 0.32, y - R * 0.74);
    else g.quadraticCurveTo(x + R * 0.55, y - R * 0.62, x + R * 0.02, y - R * 0.62);
    g.quadraticCurveTo(x - R * 0.6, y - R * 0.6, x - R * 0.84, y - R * 0.02);
    g.fill();
  }
  if (f.hair === 'bow') {
    g.fillStyle = '#efe6d2';
    for (const k of [1, -1]) {
      g.beginPath();
      g.ellipse(x + R * 0.42 + k * R * 0.26, y - R * 1.0, R * 0.27, R * 0.16, k * 0.5, 0, TAU);
      g.fill();
    }
  }
  if (f.hair === 'bun') {
    g.fillStyle = f.hc;
    g.beginPath();
    g.ellipse(x, y - R * 1.22, R * 0.36, R * 0.3, 0, 0, TAU);
    g.fill();
  }
  /* face */
  g.strokeStyle = g.fillStyle = '#3a2a1c';
  g.lineWidth = Math.max(1, R * 0.075);
  for (const k of [1, -1]) {
    if (f.sneeze) {
      g.beginPath();
      g.moveTo(x + k * R * 0.17, y - R * 0.02);
      g.lineTo(x + k * R * 0.46, y - R * 0.1);
      g.stroke();
    } else {
      g.beginPath();
      g.ellipse(x + k * R * 0.32, y - R * 0.04, R * 0.085, R * 0.11, 0, 0, TAU);
      g.fill();
    }
    g.beginPath();
    g.moveTo(x + k * R * 0.18, y - R * (f.sneeze ? 0.4 : 0.28));
    g.quadraticCurveTo(x + k * R * 0.34, y - R * (f.sneeze ? 0.46 : 0.38), x + k * R * 0.5, y - R * (f.sneeze ? 0.3 : 0.27));
    g.stroke();
  }
  const [nw, nl] = f.nose || [0.16, 0.3];
  g.fillStyle = 'rgba(90,58,30,.5)';
  g.beginPath();
  g.moveTo(x + R * 0.02, y - R * 0.02);
  g.quadraticCurveTo(x + R * nw * 1.5, y + R * nl * 0.8, x + R * nw, y + R * nl);
  g.quadraticCurveTo(x, y + R * nl * 1.22, x - R * nw * 0.7, y + R * nl);
  g.fill();
  g.strokeStyle = '#5a3424';
  g.beginPath();
  if (f.sneeze) {
    g.fillStyle = '#4a2a1c';
    g.ellipse(x, y + R * 0.6, R * 0.15, R * 0.19, 0, 0, TAU);
    g.fill();
  } else {
    const m = f.mood ?? 0;
    g.moveTo(x - R * 0.22, y + R * 0.57 - m * R * 0.05);
    g.quadraticCurveTo(x, y + R * 0.57 + m * R * 0.14, x + R * 0.22, y + R * 0.57 - m * R * 0.05);
    g.stroke();
  }
  if (f.old || f.beard) {
    g.strokeStyle = 'rgba(80,54,30,.5)';
    g.lineWidth = R * 0.05;
    for (const k of [1, -1]) {
      g.beginPath();
      g.moveTo(x + k * R * 0.26, y + R * 0.3);
      g.quadraticCurveTo(x + k * R * 0.42, y + R * 0.46, x + k * R * 0.38, y + R * 0.66);
      g.stroke();
    }
  }
  if (f.beard) {
    g.fillStyle = f.hc;
    g.beginPath();
    g.moveTo(x - R * 0.76, y + R * 0.24);
    g.quadraticCurveTo(x - R * 0.5, y + R * 0.46, x, y + R * 0.4);
    g.quadraticCurveTo(x + R * 0.5, y + R * 0.46, x + R * 0.76, y + R * 0.24);
    g.quadraticCurveTo(x + R * 0.6, y + R * 1.3, x, y + R * 1.38);
    g.quadraticCurveTo(x - R * 0.6, y + R * 1.3, x - R * 0.76, y + R * 0.24);
    g.fill();
    g.strokeStyle = s;
    g.lineWidth = R * 0.08;
    g.beginPath();
    g.moveTo(x - R * 0.16, y + R * 0.6);
    g.lineTo(x + R * 0.16, y + R * 0.6);
    g.stroke();
  }
  g.restore();
}
/** October 1951, in front of the old school. Twelve children held still */
const lastClass: Draw = (g, w, h) => {
  const q = g.createLinearGradient(0, 0, 0, h);
  q.addColorStop(0, '#cbbd9f');
  q.addColorStop(0.55, '#b9a988');
  q.addColorStop(1, '#8f7f62');
  g.fillStyle = q;
  g.fillRect(0, 0, w, h);
  /* boards, a door, a window with a paper leaf in it, a bell on a post */
  g.fillStyle = 'rgba(90,70,44,.32)';
  for (let y = 0; y < h * 0.62; y += h * 0.034) g.fillRect(0, y, w, 1.6);
  g.fillStyle = '#5a4832';
  g.fillRect(w * 0.44, h * 0.02, w * 0.13, h * 0.6);
  g.fillStyle = '#ddd0b2';
  g.fillRect(w * 0.13, h * 0.05, w * 0.15, h * 0.24);
  g.fillStyle = '#54452f';
  for (const x of [0.14, 0.21]) for (const y of [0.065, 0.175]) g.fillRect(w * x, h * y, w * 0.06, h * 0.095);
  g.fillStyle = '#b39a68';
  g.beginPath();
  g.ellipse(w * 0.17, h * 0.12, w * 0.012, h * 0.02, 0.5, 0, TAU);
  g.fill();
  g.fillStyle = 'rgba(60,44,26,.35)';
  g.fillRect(0, h * 0.86, w, h * 0.14);
  const R = h * 0.068,
    F_: Omit<Face, 'x' | 'y' | 'R'>[] = [
      /* Ada, and the ribbon */
      { hair: 'bow', hc: '#c4ac7c', coat: '#a89470', collar: '#efe4cc', nose: [0.11, 0.24], mood: 0.9 },
      { hair: 'crop', hc: '#5a3c24', coat: '#4a3f30', nose: [0.27, 0.34], mood: -0.2 },
      { hair: 'part', hc: '#a48c5e', coat: '#6a5a42', collar: '#e8dcc0', nose: [0.13, 0.26], mood: 0.6 },
      { hair: 'cap', hc: '#3a3022', coat: '#5c5038', nose: [0.2, 0.42], mood: 0 },
      { hair: 'bob', hc: '#4a3624', coat: '#8a7654', collar: '#e4d8bc', nose: [0.15, 0.3], mood: 0.3 },
      { hair: 'part', hc: '#2c2018', coat: '#54483a', collar: '#e4d8bc', nose: [0.21, 0.26], mood: 0.9 },
      { hair: 'crop', hc: '#8a6c44', coat: '#7a6a4c', collar: '#e4d8bc', nose: [0.14, 0.24], mood: 0.8 },
      { hair: 'bob', hc: '#b89c68', coat: '#584a36', collar: '#efe4cc', nose: [0.24, 0.27], mood: 0.2 },
      /* honey-brown and wine red, which the camera took for brown and brown */
      { hair: 'loops', hc: '#86683f', coat: '#b9aa88', collar: '#5a3a30', nose: [0.12, 0.25], sneeze: true },
      { hair: 'crop', hc: '#5a4228', coat: '#8c7a58', nose: [0.19, 0.36], mood: -0.5 },
      { hair: 'bob', hc: '#93744a', coat: '#5a4c36', collar: '#e4d8bc', nose: [0.16, 0.28], mood: 0.5 },
      { hair: 'bow', hc: '#4a3624', coat: '#7c6a50', collar: '#efe4cc', nose: [0.13, 0.32], mood: -0.3 },
      { hair: 'crop', hc: '#c4ac7c', coat: '#4c4232', nose: [0.29, 0.3], mood: 0.7 },
    ];
  /* the teacher, a head above the back row */
  portrait(
    g,
    { x: w * 0.865, y: h * 0.235, R: R * 1.08, hair: 'bun', hc: '#6a5236', coat: '#6c5c46', collar: '#efe4cc', nose: [0.17, 0.33], mood: 0.4 },
    6.6,
  );
  F_.forEach((f, i) => {
    const c = FACES[i],
      o = { ...f, x: c.u * w, y: c.v * h, R };
    if (!f.sneeze) return portrait(g, o, i < 6 ? 4.2 : 4.6);
    /* this one is in three places at once */
    for (const [dx, dy, a] of [
      [-R * 0.32, R * 0.02, 0.4],
      [R * 0.28, R * 0.1, 0.34],
      [0, R * 0.05, 0.72],
    ]) {
      g.save();
      g.globalAlpha = a;
      g.translate(dx, dy);
      portrait(g, o, 4.6);
      g.restore();
    }
  });
  /* the slate that says when */
  g.fillStyle = '#2f2a22';
  g.fillRect(w * 0.44, h * 0.83, w * 0.17, h * 0.1);
  g.fillStyle = '#d8ccb0';
  fit(g, 'OCT. 1951', w * 0.525, h * 0.882, w * 0.14, h * 0.055, F.mk);
  age(g, w, h);
  g.strokeStyle = '#efe6d0';
  g.lineWidth = w * 0.02;
  g.strokeRect(0, 0, w, h);
};
/** the valley in 1950, and what the Navy did to it with a blue pencil */
const valley: Draw = (g, w, h) => {
  fill(g, w, h, '#e6d8b4');
  const r = rng(1950),
    P = (u: number) => [w * (0.5 + 0.13 * Math.sin(u * 5.2 + 0.4) + 0.04 * Math.sin(u * 13)), h * u];
  /* how high the ground is */
  g.strokeStyle = 'rgba(150,104,60,.5)';
  g.lineWidth = 1.2;
  for (let k = 1; k < 13; k++)
    for (const s of [1, -1]) {
      g.beginPath();
      for (let i = 0; i <= 40; i++) {
        const u = i / 40,
          [x, y] = P(u),
          d = s * w * (0.05 + k * 0.036 + 0.02 * Math.sin(u * 7 + k * 0.6 + s) + 0.012 * Math.sin(u * 19 + k));
        i ? g.lineTo(x + d, y) : g.moveTo(x + d, y);
      }
      g.stroke();
    }
  /* the blue part */
  g.fillStyle = 'rgba(70,112,150,.34)';
  g.beginPath();
  for (const s of [1, -1])
    for (let i = 0; i <= 40; i++) {
      const u = 0.06 + ((s > 0 ? i : 40 - i) / 40) * 0.8,
        [x, y] = P(u),
        d = s * w * (0.205 + 0.03 * Math.sin(u * 7 + s) + 0.012 * Math.sin(u * 19)) * Math.sqrt(Math.max(0, 1 - Math.pow((u - 0.5) / 0.46, 6)));
      i || s < 0 ? g.lineTo(x + d, y) : g.moveTo(x + d, y);
    }
  g.closePath();
  g.fill();
  g.strokeStyle = 'rgba(50,90,140,.8)';
  g.lineWidth = 2.4;
  g.stroke();
  /* river and roads */
  g.strokeStyle = '#5c86a0';
  g.lineWidth = 5;
  g.beginPath();
  for (let i = 0; i <= 50; i++) {
    const [x, y] = P(i / 50);
    i ? g.lineTo(x, y) : g.moveTo(x, y);
  }
  g.stroke();
  g.strokeStyle = '#8a5a3a';
  g.lineWidth = 2.4;
  for (const [a, b, c, d, e, f] of [
    [0.02, 0.62, 0.36, 0.5, 0.98, 0.44],
    [0.42, 0.1, 0.5, 0.46, 0.4, 0.94],
    [0.62, 0.3, 0.6, 0.5, 0.7, 0.72],
  ]) {
    g.beginPath();
    g.moveTo(w * a, h * b);
    g.quadraticCurveTo(w * c, h * d, w * e, h * f);
    g.stroke();
  }
  /* houses, each with the name of whoever lives there */
  g.fillStyle = '#2c2218';
  const N = [
    'Virtanen',
    'Lindqvist',
    'Koski',
    'Aho',
    'Tregear',
    'Harju',
    'Pascoe',
    'Saari',
    'Moen',
    'Wuori',
    'Jokela',
    'Anttila',
    'Collins',
    'Calloway',
  ];
  for (let i = 0; i < 44; i++) {
    const u = 0.34 + ((i * 0.37) % 1) * 0.32,
      [x, y] = P(u),
      s = i % 2 ? 1 : -1,
      X = x + s * w * (0.03 + ((i * 0.61) % 1) * 0.13),
      Y = y + r.r(-8, 8);
    g.save();
    g.translate(X, Y);
    g.rotate(r.r(-0.3, 0.3));
    g.fillRect(-4, -3, 8, 6);
    g.restore();
    if (i < N.length) fit(g, N[i], X + 8, Y - 6, w * 0.1, h * 0.022, F.cap, 400, 'left');
  }
  const lab = (t: string, u: number, v: number, px: number, c = '#2c2218', f = F.cap) => {
    g.fillStyle = c;
    fit(g, t, w * u, h * v, w * 0.4, h * px, f);
  };
  lab('MARROW', 0.6, 0.41, 0.05);
  lab('church', 0.36, 0.47, 0.024);
  lab('school', 0.44, 0.37, 0.024);
  g.strokeStyle = '#2c2218';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(w * 0.33, h * 0.44);
  g.lineTo(w * 0.33, h * 0.48);
  g.moveTo(w * 0.323, h * 0.452);
  g.lineTo(w * 0.337, h * 0.452);
  g.stroke();
  lab('Two Stump', 0.13, 0.24, 0.032);
  lab('Nine Mile Ridge', 0.85, 0.2, 0.03);
  /* the dam, drawn afterwards with a ruler */
  g.strokeStyle = '#284a78';
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(w * 0.3, h * 0.865);
  g.lineTo(w * 0.62, h * 0.85);
  g.stroke();
  lab('DAM', 0.68, 0.87, 0.03, '#284a78', F.mk);
  lab('proposed level', 0.75, 0.6, 0.026, '#284a78', F.mk);
  g.fillStyle = '#efe4c4';
  g.fillRect(w * 0.03, h * 0.8, w * 0.22, h * 0.15);
  g.strokeStyle = '#2c2218';
  g.lineWidth = 2;
  g.strokeRect(w * 0.03, h * 0.8, w * 0.22, h * 0.15);
  lab('MARROW VALLEY', 0.14, 0.845, 0.03);
  lab('1950', 0.14, 0.905, 0.034);
  /* folds */
  for (const u of [0.25, 0.5, 0.75]) {
    g.fillStyle = 'rgba(110,80,40,.16)';
    g.fillRect(w * u - 1, 0, 3, h);
  }
  g.fillStyle = 'rgba(110,80,40,.16)';
  g.fillRect(0, h * 0.5, w, 3);
  age(g, w, h, 0.6);
};
/** 1957, whatever the card says: look at the car */
const pumpkin: Draw = (g, w, h) => {
  const q = g.createLinearGradient(0, 0, 0, h);
  q.addColorStop(0, '#d2c6ae');
  q.addColorStop(0.6, '#b8a98c');
  q.addColorStop(1, '#84765c');
  g.fillStyle = q;
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#8a7c62';
  g.fillRect(0, h * 0.6, w, h * 0.4);
  /* a car with fins */
  g.fillStyle = '#5c5240';
  g.beginPath();
  g.moveTo(w * 0.02, h * 0.62);
  g.lineTo(w * 0.03, h * 0.44);
  g.lineTo(w * 0.11, h * 0.46);
  g.lineTo(w * 0.18, h * 0.32);
  g.lineTo(w * 0.36, h * 0.31);
  g.lineTo(w * 0.44, h * 0.46);
  g.lineTo(w * 0.62, h * 0.48);
  g.lineTo(w * 0.64, h * 0.62);
  g.fill();
  g.fillStyle = '#cfc4ac';
  g.fillRect(w * 0.04, h * 0.525, w * 0.58, h * 0.018);
  g.fillStyle = '#2e281e';
  for (const x of [0.14, 0.52]) {
    g.beginPath();
    g.ellipse(w * x, h * 0.63, w * 0.045, w * 0.045, 0, 0, TAU);
    g.fill();
  }
  /* the pumpkin, on a door on two trestles */
  g.fillStyle = '#4a3f2e';
  g.fillRect(w * 0.3, h * 0.84, w * 0.56, h * 0.03);
  for (const x of [0.36, 0.78]) g.fillRect(w * x, h * 0.86, w * 0.02, h * 0.12);
  for (let i = -3; i <= 3; i++) {
    g.fillStyle = `rgb(${208 - Math.abs(i) * 22},${190 - Math.abs(i) * 22},${156 - Math.abs(i) * 20})`;
    g.beginPath();
    g.ellipse(w * 0.57 + i * w * 0.058, h * 0.655, w * 0.075, h * 0.19 - Math.abs(i) * h * 0.012, 0, 0, TAU);
    g.fill();
    g.strokeStyle = 'rgba(70,50,26,.4)';
    g.lineWidth = 2;
    g.stroke();
  }
  g.fillStyle = '#4a3f2a';
  g.fillRect(w * 0.555, h * 0.43, w * 0.035, h * 0.06);
  portrait(
    g,
    { x: w * 0.865, y: h * 0.52, R: h * 0.075, hair: 'bun', hc: '#5a4a36', coat: '#6a5c48', collar: '#e8dcc4', nose: [0.2, 0.3], mood: 1 },
    5.4,
  );
  /* second prize */
  g.fillStyle = '#c4b490';
  g.beginPath();
  g.ellipse(w * 0.22, h * 0.8, w * 0.035, h * 0.04, 0, 0, TAU);
  g.fill();
  age(g, w, h);
};
const mayor =
  (i: number): Draw =>
  (g, w, h) => {
    fill(g, w, h, '#6a5a44');
    const hale = i !== 2;
    portrait(
      g,
      {
        x: w / 2,
        y: h * 0.42,
        R: h * 0.2,
        hair: (['part', 'bald', 'crop', 'part'] as const)[i],
        hc: ['#4a3a28', '#5a4a36', '#a08a60', '#3a2e22'][i],
        coat: ['#2e281e', '#3a3226', '#54483a', '#38424a'][i],
        collar: '#e8dec8',
        nose: hale ? [0.33, 0.44] : [0.1, 0.18],
        mood: hale ? 0.1 : -0.9,
        old: true,
        beard: i === 0,
      },
      3,
    );
    age(g, w, h, 1.1);
  };
/** the visitors' book, open. On the right-hand page there is room for one more */
export const book =
  (last: string | null): Draw =>
  (g, w, h) => {
    fill(g, w, h, '#f2ead2');
    g.fillStyle = 'rgba(80,110,150,.28)';
    for (let i = 1; i < 9; i++) g.fillRect(0, (i * h) / 9, w, 1);
    const q = g.createLinearGradient(w * 0.42, 0, w * 0.58, 0);
    q.addColorStop(0, 'rgba(90,60,30,0)');
    q.addColorStop(0.5, 'rgba(90,60,30,.5)');
    q.addColorStop(1, 'rgba(90,60,30,0)');
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    BOOK.forEach(([n], i) => {
      const left = i < 5;
      g.fillStyle = n.startsWith('C. Vale') ? '#1c2430' : ['#2a3a6a', '#3a2a22', '#2a4a3a'][i % 3];
      fit(g, n, w * (left ? 0.05 : 0.55), ((left ? i + 0.8 : i - 4.2) * h) / 6, w * 0.4, h * 0.075, F.mk, 400, 'left');
    });
    if (last) {
      g.fillStyle = '#1f2a4a';
      fit(g, last, w * 0.55, (4.8 * h) / 6, w * 0.4, h * 0.09, F.mk, 400, 'left');
    }
  };
/** the last line is wrong, and somebody has had his hand up about it since 1968 */
export const slate =
  (right = false): Draw =>
  (g, a, h) => {
    fill(g, a, h, '#25302b');
    const r = rng(5);
    for (let i = 0; i < 60; i++) {
      g.fillStyle = 'rgba(210,220,210,.03)';
      g.fillRect(r() * a, r() * h, 60 + r() * 160, 5 + r() * 16);
    }
    g.fillStyle = 'rgba(236,236,220,.88)';
    fit(g, 'October 29, 1951', a * 0.05, h * 0.2, a * 0.45, h * 0.17, F.mk, 400, 'left');
    fit(g, 'Ore. Pine. Fish. School.', a * 0.95, h * 0.2, a * 0.42, h * 0.14, F.mk, 400, 'right');
    fit(g, '7 x 8 =', a * 0.2, h * 0.62, a * 0.5, h * 0.36, F.mk, 400, 'left');
    if (right) {
      g.fillStyle = 'rgba(210,220,210,.16)';
      g.beginPath();
      g.ellipse(a * 0.66, h * 0.62, a * 0.09, h * 0.24, -0.2, 0, TAU);
      g.fill();
      g.fillStyle = 'rgba(248,246,236,.96)';
    }
    fit(g, right ? '56' : '54', a * 0.66, h * 0.62, a * 0.2, h * 0.36, F.mk);
  };
/** what is in the machine: a card with `n` letters of the text on it */
export const typing =
  (t: string[], n = 1e3): Draw =>
  (g, w, h) => {
    fill(g, w, h, '#f0e6cb');
    let k = n;
    const px = Math.min(22, (w * 0.9) / (Math.max(...t.map((s) => s.length)) * 0.602));
    t.forEach((s, i) => {
      if (k > 0) typed(g, s.slice(0, k), w * 0.05, h * 0.2 + i * px * 1.3, px, { align: 'left', seed: i + 4 });
      k -= s.length;
    });
  };
const words =
  (t: string[], o: { bg: string; c: string; f?: string; wt?: number; px?: number }): Draw =>
  (g, w, h) => {
    fill(g, w, h, o.bg);
    g.fillStyle = o.c;
    const px = o.px ?? (h / t.length) * 0.66;
    t.forEach((s, i) => s && fit(g, s, w / 2, h * ((i + 0.5) / t.length), w * 0.9, px, o.f || F.cap, o.wt ?? 800));
  };
/** what they were told, on paper with an anchor on it */
const notice: Draw = (g, w, h) => {
  fill(g, w, h, '#e4d9bc');
  g.fillStyle = '#26221c';
  g.fillRect(w * 0.06, h * 0.05, w * 0.88, 3);
  fit(g, 'NOTICE', w / 2, h * 0.13, w * 0.8, h * 0.11, F.ov, 800);
  fit(g, 'to all persons in the valley', w / 2, h * 0.21, w * 0.84, h * 0.042, F.cp, 700);
  g.fillRect(w * 0.06, h * 0.25, w * 0.88, 2);
  [
    'Be ready on the 29th of October.',
    'Bring what you can carry.',
    'Trucks will leave from the church',
    'at four o’clock and not later.',
    '',
    'Leave your doors unlocked.',
    'Put out your lamps.',
    '',
    'A new house is waiting for you.',
    'It is a very nice house.',
  ].forEach((s, i) => s && fit(g, s, w * 0.08, h * (0.32 + i * 0.052), w * 0.84, h * 0.04, F.cp, 700, 'left'));
  fit(g, 'By order, U.S. Navy', w * 0.92, h * 0.9, w * 0.6, h * 0.045, F.cp, 700, 'right');
  age(g, w, h, 0.7);
};
const sheetOf: Record<string, [number, number, number, boolean?]> = {
  /* width, height, letters, left */
  welcome: [360, 176, 25],
  kitchen: [390, 112, 22],
  shop: [330, 112, 24],
  model: [320, 140, 24],
  lake: [350, 84, 24],
  map: [350, 88, 24],
  photo: [560, 190, 22, true],
  class: [500, 156, 23],
  tap: [400, 80, 21],
  button: [170, 36, 16],
  pumpkin: [330, 124, 22],
  rope: [150, 90, 34],
  mayors: [440, 80, 20],
  archive: [440, 112, 20],
  jar: [170, 64, 21],
  seat: [230, 80, 21],
  chair: [240, 76, 21],
  navy: [290, 100, 21],
  mitten: [340, 100, 21],
  pew: [300, 76, 21],
  duster: [210, 70, 20],
  ham: [260, 70, 20],
  bucket: [190, 40, 20],
  coats: [260, 96, 20],
  mirror: [280, 92, 20],
  switch: [190, 64, 19],
  howard: [120, 34, 20],
  doreen: [120, 34, 20],
  other: [220, 34, 20],
};
export function art(w: World, day: Day) {
  const s = new Sheet(w, 'museum:' + day, 2048, 2048),
    after = day === 'after';
  // ---- cards
  for (const [i, c] of CASES.entries()) s.add('c:' + c.id, 270, 108, card(after ? c.right : c.wrong, { px: 25, seed: i + 2 }));
  for (const [k, [a, h, px, left]] of Object.entries(sheetOf))
    s.add('w:' + k, a, h, card(after && k === 'photo' ? photoNamed('W. Calloway') : WALL[k], { px, left, seed: k.length }));
  // ---- pictures
  s.add('class', 830, 560, lastClass);
  s.add('map', 860, 600, valley);
  s.add('pumpkin', 360, 290, pumpkin);
  for (let i = 0; i < 4; i++) s.add('mayor' + i, 150, 190, mayor(i));
  s.add('notice', 260, 350, notice);
  s.add('book', 400, 250, book(after ? 'W. Calloway' : null));
  s.add('typing', 230, 110, typing(['HOLE PUNCH, 1930s.', 'For']));
  // ---- the painted parts of the glass schoolroom
  s.add('slate', 640, 210, slate(after));
  s.add('sky', 230, 300, (g, a, h) => {
    const q = g.createLinearGradient(0, 0, 0, h);
    q.addColorStop(0, '#8cb4cc');
    q.addColorStop(0.62, '#dfe4d0');
    q.addColorStop(0.63, '#7a8a4a');
    q.addColorStop(1, '#94a058');
    g.fillStyle = q;
    g.fillRect(0, 0, a, h);
    g.fillStyle = '#f0e8d0';
    for (const [x, y, z] of [
      [0.3, 0.2, 0.16],
      [0.42, 0.17, 0.12],
      [0.7, 0.34, 0.14],
    ]) {
      g.beginPath();
      g.ellipse(a * x, h * y, a * z, h * z * 0.4, 0, 0, TAU);
      g.fill();
    }
    /* a cow with five legs */
    g.fillStyle = '#4a3a2c';
    g.fillRect(a * 0.56, h * 0.72, a * 0.2, h * 0.07);
    for (let i = 0; i < 5; i++) g.fillRect(a * (0.57 + i * 0.042), h * 0.78, a * 0.018, h * 0.05);
    g.fillRect(a * 0.75, h * 0.7, a * 0.06, h * 0.05);
    g.fillStyle = '#e8e0cc';
    for (const x of [0.02, 0.5, 0.98]) g.fillRect(a * x - 5, 0, 10, h);
    for (const y of [0.02, 0.5, 0.98]) g.fillRect(0, h * y - 5, a, 10);
  });
  s.add('abc', 200, 150, words(['ALPHABET', 'A  B  C', 'and so on'], { bg: '#ead8a8', c: '#4a2c1c' }));
  /* a department store had these painted in an afternoon */
  for (let i = 0; i < 5; i++)
    s.add('face' + i, 160, 160, (g, a, h) => {
      const S = SKIN[i];
      fill(g, a, h, S);
      g.lineCap = 'round';
      for (const k of [1, -1]) {
        const q = g.createRadialGradient(a * (0.5 + k * 0.23), h * 0.62, 2, a * (0.5 + k * 0.23), h * 0.62, 21);
        q.addColorStop(0, 'rgba(216,104,92,.5)');
        q.addColorStop(1, 'rgba(216,104,92,0)');
        g.fillStyle = q;
        g.fillRect(0, 0, a, h);
        g.fillStyle = '#f6f2e8';
        g.beginPath();
        g.ellipse(a * (0.5 + k * 0.165), h * 0.47, 14, 8.5, 0, 0, TAU);
        g.fill();
        g.fillStyle = ['#3f6a8a', '#4a3424', '#5a7a4a', '#3f6a8a', '#4a3424'][i];
        g.beginPath();
        /* one of them was painted just before five o'clock */
        g.arc(a * (0.5 + k * 0.165 + (i === 2 ? k * 0.032 : 0.01)), h * 0.47, 7, 0, TAU);
        g.fill();
        g.fillStyle = '#14100e';
        g.beginPath();
        g.arc(a * (0.5 + k * 0.165 + (i === 2 ? k * 0.032 : 0.01)), h * 0.47, 3.2, 0, TAU);
        g.fill();
        g.strokeStyle = '#3a2618';
        g.lineWidth = i === 1 ? 4.5 : 3;
        g.beginPath();
        g.moveTo(a * (0.5 + k * 0.07), h * 0.445);
        g.quadraticCurveTo(a * (0.5 + k * 0.17), h * 0.405, a * (0.5 + k * 0.265), h * 0.45);
        g.stroke();
        g.lineWidth = i === 1 ? 2.4 : 3.6;
        g.beginPath();
        /* and one was painted again, at home, from memory */
        const up = i === 2 ? 0.07 : i === 1 ? 0.035 : 0;
        g.moveTo(a * (0.5 + k * 0.07), h * (0.36 - up));
        g.quadraticCurveTo(a * (0.5 + k * 0.17), h * (0.315 - up * 1.3), a * (0.5 + k * 0.27), h * (0.37 - up * 0.6));
        g.stroke();
      }
      g.strokeStyle = 'rgba(150,90,60,.5)';
      g.lineWidth = 2.5;
      g.beginPath();
      g.arc(a * 0.5, h * 0.6, 7, 0.4, PI - 0.4);
      g.stroke();
      g.fillStyle = i === 1 ? '#c02a2c' : '#c06a5c';
      const mw = i === 1 ? 0.085 : 0.07;
      g.beginPath();
      g.moveTo(a * (0.5 - mw), h * 0.735);
      g.quadraticCurveTo(a * 0.46, h * 0.7, a * 0.5, h * 0.718);
      g.quadraticCurveTo(a * 0.54, h * 0.7, a * (0.5 + mw), h * 0.735);
      g.quadraticCurveTo(a * 0.5, h * (i === 3 ? 0.77 : 0.8), a * (0.5 - mw), h * 0.735);
      g.fill();
      if (i === 0) {
        /* a chip out of the nose: plaster */
        g.fillStyle = '#efe9dc';
        g.beginPath();
        g.ellipse(a * 0.505, h * 0.585, 8, 6.5, 0.4, 0, TAU);
        g.fill();
      }
      if (i === 4) {
        /* the shopkeeper: his moustache came later, with a green marker, and somebody was pushed on the left */
        g.strokeStyle = '#2f5a40';
        for (const k of [1, -1])
          for (const [w, d] of [
            [7, 0],
            [5, 0.012],
            [3.5, 0.024],
          ]) {
            g.lineWidth = w;
            g.beginPath();
            g.moveTo(a * (0.5 + k * 0.012), h * (0.662 + d));
            g.bezierCurveTo(a * (0.5 + k * 0.1), h * (0.655 + d), a * (0.5 + k * 0.17), h * (0.73 + d), a * (0.5 + k * 0.27), h * (0.64 + d));
            g.quadraticCurveTo(a * (0.5 + k * 0.315), h * 0.575, a * (0.5 + k * 0.255), h * (k > 0 ? 0.585 : 0.56));
            g.stroke();
          }
      }
    });
  // ---- the shop, and the kitchen
  s.add('tins', 640, 90, (g, a, h) => {
    const T: [string, string, string][] = [
      ['#a83a2a', '#f0e2c0', 'TWO STUMP LARD'],
      ['#2f5a5a', '#f0d890', 'BIRCHBARK TEA'],
      ['#c8953a', '#3a2418', 'KETTLE CORN MUSH'],
      ['#e8dcc0', '#7a2f24', 'MRS. ODD’S SODA'],
      ['#4a6a3a', '#f0e2c0', 'PLAIN PEAS'],
      ['#6a3f5a', '#f0d8c0', 'NO. 9 PLUMS'],
      ['#28384a', '#e0c060', 'HARBOR COCOA'],
      ['#d8b04a', '#5a2f1c', 'SOAP. JUST SOAP.'],
    ];
    T.forEach(([b, c, t], i) => {
      const x = (i * a) / 8,
        q = t.split(' '),
        m = Math.ceil(q.length / 2),
        l = q.length > 2 ? [q.slice(0, m).join(' '), q.slice(m).join(' ')] : q;
      g.fillStyle = b;
      g.fillRect(x, 0, a / 8, h);
      g.fillStyle = c;
      g.fillRect(x, h * 0.1, a / 8, 4);
      g.fillRect(x, h * 0.86, a / 8, 4);
      l.forEach((z, j) => fit(g, z, x + a / 16, h * (0.36 + j * 0.3), (a / 8) * 0.88, 20, F.ov, 800));
    });
  });
  s.add('nickel', 110, 60, words(['5¢'], { bg: '#f0e6cb', c: '#a8302a', f: F.ov, px: 46 }));
  s.add('sack', 160, 120, words(['MARROW', 'MILL', 'FLOUR'], { bg: '#d8c8a4', c: '#54402c' }));
  s.add('oilcloth', 128, 128, (g, a, h) => {
    fill(g, a, h, '#ece2c8');
    g.strokeStyle = 'rgba(170,60,46,.55)';
    g.lineWidth = 5;
    for (let i = 0; i <= 4; i++) {
      g.beginPath();
      g.moveTo((i * a) / 4, 0);
      g.lineTo((i * a) / 4, h);
      g.moveTo(0, (i * h) / 4);
      g.lineTo(a, (i * h) / 4);
      g.stroke();
    }
  });
  s.add('cal51', 150, 190, (g, a, h) => {
    fill(g, a, h, '#efe4c8');
    g.fillStyle = '#4a5a3a';
    g.fillRect(0, 0, a, h * 0.4);
    g.fillStyle = '#f0dca8';
    fit(g, 'With thanks from Holmquist’s', a / 2, h * 0.055, a * 0.92, 11, F.cp, 700);
    fit(g, 'OCTOBER', a / 2, h * 0.18, a * 0.86, 26, F.ov, 800);
    fit(g, '1951', a / 2, h * 0.32, a * 0.6, 22, F.ov, 800);
    /* the first was a Monday */
    for (let d = 1; d <= 31; d++) {
      const x = a * (0.1 + ((d % 7) * 0.8) / 6),
        y = h * (0.48 + Math.floor(d / 7) * 0.105);
      g.fillStyle = '#3a2c20';
      fit(g, String(d), x, y, 18, 13, F.ov, 700);
      if (d === 29) {
        g.strokeStyle = '#a8302a';
        g.lineWidth = 2.5;
        g.beginPath();
        g.arc(x, y - 1, 10, 0, TAU);
        g.stroke();
      }
    }
  });
  s.add('clock', 120, 120, (g, a, h) => {
    fill(g, a, h, '#efe6cc');
    g.fillStyle = '#2a2018';
    for (let i = 1; i <= 12; i++)
      fit(g, String(i), a / 2 + Math.sin((i / 12) * TAU) * a * 0.37, h / 2 - Math.cos((i / 12) * TAU) * h * 0.37, 24, 15, F.cap);
    fit(g, 'Peltier', a / 2, h * 0.34, 40, 9, F.cap);
  });
  s.add('w:touch', 330, 48, words(WALL.touch, { bg: '#f0e6cb', c: '#8a2a20', f: F.ov, px: 25 }));
  s.add('case3', 250, 30, words(['CASE 3. THE HOME'], { bg: '#c9a24e', c: '#3a2608', f: F.ov, px: 20 }));
  s.add('back', 230, 96, words(['BACK IN', 'FIVE MINUTES', '(I am slow)'], { bg: '#e8dcc0', c: '#3a2a4a', f: F.mk, wt: 400 }));
  s.add('iou', 110, 80, (g, a, h) => {
    fill(g, a, h, '#e8dcc0');
    g.fillStyle = '#2f3a5a';
    fit(g, 'I.O.U.', a / 2, h * 0.24, a * 0.8, h * 0.24, F.mk);
    fit(g, 'one licorice whip', a / 2, h * 0.52, a * 0.9, h * 0.19, F.mk);
    fit(g, 'W. Calloway', a * 0.58, h * 0.8, a * 0.7, h * 0.2, F.mk);
  });
  s.add('first', 90, 90, words(['1ST'], { bg: '#2f4a8a', c: '#f0e2b0', f: F.ov, px: 38 }));
  s.add('tervo', 100, 26, (g, a, h) => {
    fill(g, a, h, '#a3aaa8');
    g.fillStyle = 'rgba(30,36,36,.8)';
    fit(g, 'J. TERVO', a / 2, h / 2, a * 0.9, 20, F.cp, 700);
  });
  for (const [k, t] of [
    ['old', 'OLD MARROW'],
    ['new', 'MARROW'],
    ['dam', 'DAM'],
    ['here', 'YOU ARE HERE'],
  ])
    s.add('f:' + k, 150, 30, words([t], { bg: '#f0e6cb', c: '#2a241c', f: F.cp, wt: 700, px: 21 }));
  return s;
}
/** the plaster children, the lady from the dress shop, a mother, a shopkeeper */
export const SKIN = ['#e6bfa0', '#ecc6a8', '#e4bb9c', '#e6c0a2', '#dfb394'];
/** the caption of the photograph with the thirteenth name in it, in the place where she sits */
export const photoNamed = (n: string) =>
  WALL.photo.map((l) => (l.includes('L. Saari') ? l.replace('L. Saari', n + ', L. Saari') : l.replace('(Somebody moved.)', '(She sneezed.)')));
