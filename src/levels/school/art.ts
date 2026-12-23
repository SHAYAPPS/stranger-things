// Everything in the school that is printed, painted, typed, chalked or drawn by a child, all on one sheet.
import { F, age, fit } from '../../kit/signs';
import { rng, TAU, PI, type RNG } from '../../core/util';
import type { World } from '../../core/world';
import { Sheet, type Draw } from './sheet';
import { FOUR } from './pupils';
type G = CanvasRenderingContext2D;
export type Day = 'tue' | 'mon';
/** lines of text under each other */
export function lines(
  g: G,
  t: string[],
  x: number,
  y: number,
  w: number,
  px: number,
  o: { font?: string; wt?: number; lh?: number; align?: CanvasTextAlign; c?: string } = {},
) {
  if (o.c) g.fillStyle = o.c;
  t.forEach((s, i) => s && fit(g, s, x, y + i * px * (o.lh ?? 1.25), w, px, o.font || F.ov, o.wt ?? 600, o.align || 'center'));
}
const fill = (g: G, w: number, h: number, c: string) => {
  g.fillStyle = c;
  g.fillRect(0, 0, w, h);
};
/** paper with a fibre to it, and a strip of tape at the top if it hangs */
const paper = (g: G, w: number, h: number, c = '#f0e9d6', tape = true, seed = 1) => {
  fill(g, w, h, c);
  const r = rng(seed * 31 + w);
  for (let i = 0; i < (w * h) / 900; i++) {
    g.fillStyle = r() < 0.5 ? 'rgba(90,70,40,.05)' : 'rgba(255,255,255,.12)';
    g.fillRect(r() * w, r() * h, 2 + r() * 8, 1);
  }
  if (tape) {
    g.fillStyle = 'rgba(222,206,150,.75)';
    g.fillRect(w / 2 - w * 0.09, 0, w * 0.18, Math.max(7, h * 0.05));
  }
};
/** crayon: a line that is never quite where it should be */
const crayon = (g: G, r: RNG, c: string, lw: number, pts: number[][], close = false) => {
  g.strokeStyle = c;
  g.lineWidth = lw;
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  pts.forEach((p, i) => (i ? g.lineTo(p[0] + r.r(-1, 1) * lw * 0.3, p[1] + r.r(-1, 1) * lw * 0.3) : g.moveTo(p[0], p[1])));
  if (close) g.closePath();
  g.stroke();
};
const scrub = (g: G, r: RNG, c: string, x: number, y: number, w: number, h: number, lw = 5) => {
  g.strokeStyle = c;
  g.lineWidth = lw;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(x, y);
  for (let k = 0; k < h; k += lw * 0.8) {
    g.lineTo(x + w + r.r(-2, 2), y + k);
    g.lineTo(x + r.r(-2, 2), y + k + lw * 0.4);
  }
  g.stroke();
};
/** a street with lamps, the way a child draws one. `bare`: which lamp has no moths */
function street(g: G, w: number, h: number, seed: number, n: number, bare: number, title: string, who: string) {
  const r = rng(seed);
  paper(g, w, h, '#f4eedd', true, seed);
  scrub(g, r, 'rgba(120,130,140,.65)', 8, h * 0.8, w - 16, h * 0.13, 6);
  const hs = Math.max(3, Math.round(n * 0.55)),
    col = ['#c8503a', '#e0a83a', '#4a7a9a', '#5a8a5a', '#8a5a8a', '#c87a3a'];
  for (let i = 0; i < hs; i++) {
    const x = 18 + (i * (w - 36)) / hs,
      W = ((w - 36) / hs) * 0.72,
      H = h * r.r(0.2, 0.3),
      y = h * 0.79;
    scrub(g, r, col[(i + seed) % 6], x, y - H, W, H, 5);
    crayon(g, r, '#3a3028', 3, [
      [x - 4, y - H],
      [x + W / 2, y - H - h * 0.11],
      [x + W + 4, y - H],
    ]);
    g.fillStyle = '#f8e08a';
    g.fillRect(x + W * 0.3, y - H * 0.7, W * 0.3, H * 0.3);
  }
  for (let i = 0; i < n; i++) {
    const x = 14 + ((i + 0.6) * (w - 28)) / n,
      y0 = h * 0.86,
      y1 = h * 0.34 + (i % 2) * 6;
    crayon(g, r, '#4a4038', 3.2, [
      [x, y0],
      [x + r.r(-1.5, 1.5), y1],
      [x + 9, y1 - 7],
    ]);
    g.fillStyle = i === bare ? '#ffd24a' : '#f2c14e';
    g.beginPath();
    g.arc(x + 11, y1 - 3, i === bare ? 8 : 6.5, 0, TAU);
    g.fill();
    if (i !== bare) {
      g.fillStyle = '#6a5a48';
      for (let k = 0; k < 6; k++) g.fillRect(x + 11 + r.r(-15, 15), y1 - 3 + r.r(-14, 13), 2.6, 2.2);
    }
  }
  g.fillStyle = '#2f3a5a';
  fit(g, title, w / 2, h * 0.12, w * 0.7, h * 0.13, F.mk, 400);
  fit(g, who, w * 0.985, h * 0.955, w * 0.4, h * 0.062, F.mk, 400, 'right');
}
/** something else a child drew */
const draws: ((g: G, w: number, h: number, r: RNG) => void)[] = [
  (g, w, h, r) => {
    scrub(g, r, '#7aa8c8', 6, h * 0.62, w - 12, h * 0.3, 6);
    crayon(g, r, '#7a4a2a', 6, [
      [w * 0.2, h * 0.56],
      [w * 0.3, h * 0.68],
      [w * 0.7, h * 0.68],
      [w * 0.8, h * 0.56],
      [w * 0.2, h * 0.56],
    ]);
    crayon(g, r, '#2a2a2a', 3, [
      [w * 0.5, h * 0.55],
      [w * 0.62, h * 0.3],
      [w * 0.86, h * 0.5],
      [w * 0.86, h * 0.8],
    ]);
    g.fillStyle = '#2f3a5a';
    fit(g, 'MY GRAMPA FISHING', w / 2, h * 0.13, w * 0.86, h * 0.13, F.mk);
  },
  (g, w, h, r) => {
    for (const [x, y, q] of [
      [0.5, 0.58, 0.26],
      [0.5, 0.36, 0.17],
    ]) {
      g.fillStyle = '#7a5a3a';
      g.beginPath();
      g.arc(w * x, h * y, h * q, 0, TAU);
      g.fill();
    }
    g.fillStyle = '#1a1410';
    for (const s of [-1, 1]) {
      g.beginPath();
      g.arc(w * 0.5 + s * h * 0.07, h * 0.33, 5, 0, TAU);
      g.fill();
    }
    crayon(g, r, '#e8e0cc', 4, [
      [w * 0.46, h * 0.44],
      [w * 0.54, h * 0.44],
    ]);
    g.fillStyle = '#2f3a5a';
    fit(g, 'GORDON IS 7 (OR 9)', w / 2, h * 0.93, w * 0.86, h * 0.12, F.mk);
  },
  (g, w, h, r) => {
    scrub(g, r, '#9a9a98', w * 0.06, h * 0.3, w * 0.88, h * 0.34, 7);
    scrub(g, r, '#4a88b8', w * 0.06, h * 0.68, w * 0.88, h * 0.16, 6);
    g.fillStyle = '#2f3a5a';
    fit(g, 'THE DAM. it is behind us', w / 2, h * 0.14, w * 0.9, h * 0.13, F.mk);
  },
  (g, w, h, r) => {
    scrub(g, r, '#e8ecf0', 0, 0, w, h, 9);
    for (let i = 0; i < 60; i++) {
      g.fillStyle = '#7a92aa';
      g.fillRect(r() * w, r() * h * 0.8, 4, 4);
    }
    g.fillStyle = '#c8402c';
    g.fillRect(w * 0.4, h * 0.6, w * 0.2, h * 0.14);
    g.fillStyle = '#2f3a5a';
    fit(g, 'OUR CAR (it is under there)', w / 2, h * 0.9, w * 0.9, h * 0.12, F.mk);
  },
  (g, w, h, r) => {
    for (let i = 0; i < 5; i++) {
      const x = w * (0.14 + i * 0.18),
        y = h * 0.8,
        q = h * (0.42 - (i % 3) * 0.07);
      crayon(g, r, ['#c8503a', '#4a7a9a', '#5a8a5a', '#d8a03a', '#8a5a8a'][i], 5, [
        [x, y],
        [x, y - q],
        [x - 12, y - q * 0.6],
        [x, y - q * 0.8],
        [x + 12, y - q * 0.6],
      ]);
      g.fillStyle = '#e8b890';
      g.beginPath();
      g.arc(x, y - q - 10, 10, 0, TAU);
      g.fill();
    }
    g.fillStyle = '#2f3a5a';
    fit(g, 'MY FAMILY. dad is at work', w / 2, h * 0.11, w * 0.9, h * 0.11, F.mk);
  },
];
/** chalk on a board */
const chalk = (g: G, w: number, h: number, seed: number) => {
  fill(g, w, h, '#2c4a3c');
  const r = rng(seed);
  for (let i = 0; i < 26; i++) {
    const x = r() * w,
      y = r() * h,
      q = g.createRadialGradient(x, y, 4, x, y, r.r(60, 190));
    q.addColorStop(0, 'rgba(220,230,215,.075)');
    q.addColorStop(1, 'rgba(220,230,215,0)');
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
  }
  g.strokeStyle = 'rgba(225,232,220,.05)';
  for (let i = 0; i < 14; i++) {
    g.lineWidth = r.r(14, 40);
    g.beginPath();
    g.moveTo(r() * w, r() * h);
    g.quadraticCurveTo(r() * w, r() * h, r() * w, r() * h);
    g.stroke();
  }
  g.fillStyle = 'rgba(240,240,228,.9)';
};
/** a leaf cut out of coloured paper with scissors that do not open all the way */
const leaf = (g: G, w: number, h: number, c: string, name: string, kind: number, seed: number) => {
  g.clearRect(0, 0, w, h);
  const r = rng(seed),
    n = [9, 7, 13][kind],
    cx = w / 2,
    cy = h * 0.46;
  g.fillStyle = c;
  g.beginPath();
  for (let i = 0; i <= n * 2; i++) {
    const a = -PI / 2 + ((i / (n * 2)) * 1.72 - 0.86) * PI * 1.0 + 0,
      o = i % 2 ? 0.46 + 0.1 * kind : 0.97 - r() * 0.12,
      x = cx + Math.cos(a) * w * 0.47 * o,
      y = cy + Math.sin(a) * h * 0.44 * o + h * 0.02;
    i ? g.lineTo(x, y) : g.moveTo(x, y);
  }
  g.lineTo(cx + 5, cy + h * 0.3);
  g.lineTo(cx + 5, h * 0.98);
  g.lineTo(cx - 5, h * 0.98);
  g.lineTo(cx - 5, cy + h * 0.3);
  g.closePath();
  g.fill();
  g.strokeStyle = 'rgba(60,30,10,.35)';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(cx, h * 0.95);
  g.lineTo(cx, h * 0.12);
  for (const s of [-1, 1]) {
    g.moveTo(cx, h * 0.6);
    g.lineTo(cx + s * w * 0.3, h * 0.36);
  }
  g.stroke();
  if (name) {
    g.fillStyle = 'rgba(40,24,12,.85)';
    fit(g, name, cx, h * 0.53, w * 0.6, h * 0.17, F.mk);
  }
};
const LEAF = ['#c8502c', '#e0982c', '#b83a2c', '#d8b83a', '#a8682c', '#8a9a3a'];
const door = (t: string, s = '', o: { bg?: string; fg?: string } = {}): Draw => {
  return (g, w, h) => {
    fill(g, w, h, o.bg || '#2a2622');
    g.strokeStyle = 'rgba(240,230,205,.5)';
    g.lineWidth = 3;
    g.strokeRect(7, 7, w - 14, h - 14);
    g.fillStyle = o.fg || '#f0e6cc';
    fit(g, t, w / 2, h * (s ? 0.37 : 0.54), w * 0.84, h * (s ? 0.36 : 0.5), F.ov, 800);
    if (s) fit(g, s, w / 2, h * 0.72, w * 0.84, h * 0.2, F.ov, 600);
    age(g, w, h, 0.4, t.length);
  };
};
/** brown photograph of a group of people */
const group = (g: G, w: number, h: number, seed: number, rows: number, per: number, o: { ball?: string; cap?: string } = {}) => {
  const r = rng(seed),
    q = g.createLinearGradient(0, 0, 0, h);
  q.addColorStop(0, '#b8ab92');
  q.addColorStop(1, '#8a7c66');
  g.fillStyle = q;
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#9d9078';
  g.fillRect(0, 0, w, h * 0.55);
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < per; i++) {
      const x = ((i + 0.5 + (j % 2) * 0.12) * w) / per,
        y = h * (0.34 + (j * 0.5) / rows),
        R = Math.min(w / per, h / rows) * 0.21;
      g.fillStyle = ['#3a342a', '#5a5040', '#e0d6be', '#4a4436'][r.i(0, 3)];
      g.beginPath();
      g.ellipse(x, y + R * 2.6, R * 1.6, R * 2, 0, 0, TAU);
      g.fill();
      g.fillStyle = '#d8c8a8';
      g.beginPath();
      g.ellipse(x, y, R * 0.82, R, 0, 0, TAU);
      g.fill();
      g.fillStyle = r.pick(['#2a241c', '#5a4a34', '#8a7a5a']);
      g.beginPath();
      g.ellipse(x, y - R * 0.55, R * 0.88, R * 0.62, 0, PI, TAU);
      g.fill();
    }
  if (o.cap) {
    g.fillStyle = '#efe6d0';
    g.fillRect(0, h * 0.89, w, h * 0.11);
    g.fillStyle = '#3a3024';
    fit(g, o.cap, w / 2, h * 0.947, w * 0.94, h * 0.075, F.cp, 700);
  }
};
/** the month on the wall. Everything before today is crossed off */
const month = (g: G, w: number, h: number, today: number) => {
  paper(g, w, h, '#f2ead4', false);
  g.fillStyle = '#7a3a24';
  g.fillRect(0, 0, w, h * 0.36);
  g.fillStyle = '#e8c878';
  g.beginPath();
  g.ellipse(w * 0.5, h * 0.24, w * 0.34, h * 0.07, 0, 0, TAU);
  g.fill();
  g.fillStyle = '#4a2416';
  g.fillRect(w * 0.44, h * 0.09, w * 0.12, h * 0.14);
  g.fillStyle = '#f4e6c0';
  fit(g, 'TWO STUMP FEED & SEED', w / 2, h * 0.06, w * 0.9, h * 0.055, F.ov, 800);
  g.fillStyle = '#2a2018';
  fit(g, 'OCTOBER 1986', w / 2, h * 0.415, w * 0.8, h * 0.065, F.ov, 800);
  for (let d = 1; d <= 31; d++) {
    const c = (d + 2) % 7,
      l = Math.floor((d + 2) / 7),
      x = w * (0.09 + c * 0.137),
      y = h * (0.52 + l * 0.095);
    g.fillStyle = c === 0 ? '#a83a2a' : '#2a2018';
    fit(g, String(d), x, y, w * 0.12, h * 0.055, F.ov, 600);
    if (d < today) {
      g.strokeStyle = 'rgba(40,60,130,.7)';
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(x - w * 0.045, y - h * 0.03);
      g.lineTo(x + w * 0.045, y + h * 0.03);
      g.stroke();
    }
    if (d === 24) {
      g.strokeStyle = '#d8702c';
      g.lineWidth = 3;
      g.beginPath();
      g.ellipse(x, y, w * 0.062, h * 0.042, 0, 0, TAU);
      g.stroke();
    }
  }
};
/** how many children are in the building. Mrs. Ollila changes the cards herself */
export const COUNT = { all: 211, tue: 209, mon: 212 };
export const countCards =
  (n: number): Draw =>
  (g, w, h) => {
    fill(g, w, h, '#24443c');
    g.strokeStyle = '#d8c896';
    g.lineWidth = 5;
    g.strokeRect(9, 9, w - 18, h - 18);
    g.fillStyle = '#efe6c8';
    fit(g, 'CHILDREN IN THE BUILDING', w / 2, h * 0.17, w * 0.86, h * 0.11, F.ov, 800);
    fit(g, 'today', w / 2, h * 0.3, w * 0.5, h * 0.11, F.cap);
    String(n)
      .padStart(3, ' ')
      .split('')
      .forEach((c, i) => {
        const x = w * (0.26 + i * 0.24);
        g.fillStyle = '#f2ead6';
        g.fillRect(x - w * 0.095, h * 0.41, w * 0.19, h * 0.46);
        g.fillStyle = 'rgba(0,0,0,.25)';
        g.fillRect(x - w * 0.095, h * 0.635, w * 0.19, 3);
        g.fillStyle = '#8a7a5a';
        g.beginPath();
        g.arc(x, h * 0.435, 5, 0, TAU);
        g.fill();
        g.fillStyle = '#2a1e16';
        fit(g, c, x, h * 0.665, w * 0.17, h * 0.4, F.ov, 800);
      });
  };
/** the names of the trays on the counter, left to right */
export const TRAYS = ['PRESENT', 'NOT PRESENT', 'LATE', 'LATE, WITH A REASON', 'MILK MONEY'] as const;
export function art(w: World, day: Day) {
  const s = new Sheet(w, 'school:' + day, 2048, 2560),
    mon = day === 'mon',
    say = (id: string, W: number, H: number, bg: string, t: string[], px: number, o: any = {}) =>
      s.add(id, W, H, (g, a, h) => {
        paper(g, a, h, bg, o.tape ?? true, id.length);
        lines(g, t, o.align === 'left' ? a * 0.07 : a / 2, o.y ?? h * 0.2, a * 0.88, px, { c: '#2a2018', ...o });
      });
  // ---- big ones first
  s.add('bb6', 1024, 205, (g, a, h) => {
    chalk(g, a, h, 3);
    if (mon) {
      fit(g, 'Monday, October 27', a * 0.02, h * 0.15, a * 0.4, 26, F.mk, 400, 'left');
      fit(g, 'If you forgot to change your clock,', a * 0.06, h * 0.44, a * 0.6, 40, F.mk, 400, 'left');
      fit(g, 'you are early. Hi.', a * 0.06, h * 0.68, a * 0.6, 40, F.mk, 400, 'left');
      fit(g, 'Pages 41 to 44.', a * 0.98, h * 0.7, a * 0.26, 28, F.mk, 400, 'right');
      fit(g, 'All of us.', a * 0.98, h * 0.88, a * 0.26, 28, F.mk, 400, 'right');
    } else {
      /* the middle is behind the screen */
      fit(g, 'Tuesday, October 21', a * 0.02, h * 0.14, a * 0.27, 22, F.mk, 400, 'left');
      ['Be nice to each', 'other today.', 'That is the whole', 'assignment.'].forEach((t, i) =>
        fit(g, t, a * 0.02, h * (0.36 + i * 0.165), a * 0.28, 34, F.mk, 400, 'left'),
      );
      ['FILMSTRIP', 'Lights: Dean', 'Knob: Desmond', 'Snoring: nobody'].forEach((t, i) =>
        fit(g, t, a * 0.71, h * (0.24 + i * 0.18), a * 0.27, i ? 25 : 32, F.mk, 400, 'left'),
      );
    }
  });
  s.add('bb4', 1024, 300, (g, a, h) => {
    chalk(g, a, h, 8);
    fit(g, mon ? 'Monday' : 'Tuesday', a * 0.03, h * 0.13, a * 0.3, 36, F.mk, 400, 'left');
    if (mon) {
      fit(g, 'Today we have a lot of questions', a * 0.04, h * 0.38, a * 0.58, 40, F.mk, 400, 'left');
      fit(g, 'and one each.', a * 0.04, h * 0.57, a * 0.5, 40, F.mk, 400, 'left');
      fit(g, '20 + 0 = 20', a * 0.96, h * 0.5, a * 0.3, 54, F.mk, 400, 'right');
    } else {
      fit(g, '20 - 1 =', a * 0.96, h * 0.42, a * 0.3, 54, F.mk, 400, 'right');
      g.fillStyle = 'rgba(120,150,130,.34)';
      g.beginPath();
      g.ellipse(a * 0.87, h * 0.43, a * 0.12, h * 0.15, -0.05, 0, TAU);
      g.fill();
      g.fillStyle = 'rgba(240,240,228,.9)';
      fit(g, 'We are making leaves this morning.', a * 0.04, h * 0.38, a * 0.56, 40, F.mk, 400, 'left');
      fit(g, 'As many as you like.', a * 0.04, h * 0.57, a * 0.5, 40, F.mk, 400, 'left');
    }
    fit(g, 'Weather: fog, then lake', a * 0.03, h * 0.9, a * 0.4, 26, F.mk, 400, 'left');
  });
  s.add('pep', 1024, 176, (g, a, h) => {
    paper(g, a, h, '#efe4c4', false, 7);
    g.fillStyle = '#1f5c46';
    g.fillRect(0, 0, a, 12);
    g.fillRect(0, h - 12, a, 12);
    g.fillStyle = '#b83a2a';
    fit(g, 'PEP BAND', a * 0.21, h * 0.5, a * 0.34, 108, F.cap);
    g.fillStyle = '#1f3a34';
    fit(g, 'LANTERN NIGHT  Friday 7:00', a * 0.69, h * 0.35, a * 0.56, 50, F.ov, 800);
    fit(g, 'All four songs. The tuba is back.', a * 0.69, h * 0.7, a * 0.56, 40, F.mk);
  });
  s.add('abc', 1024, 60, (g, a, h) => {
    fill(g, a, h, '#1f3d34');
    g.strokeStyle = 'rgba(240,230,200,.35)';
    g.beginPath();
    g.moveTo(0, h * 0.5);
    g.lineTo(a, h * 0.5);
    g.stroke();
    g.fillStyle = '#f0e8d0';
    'AaBbCcDdEeFfGgHhIiJjKkLlMmNnOoPpQqRrSsTtUuVvWwXxYyZz'.match(/../g)!.forEach((c, i) => {
      g.font = 'italic 400 33px Georgia';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(c, ((i + 0.5) * a) / 26, h * 0.52);
    });
  });
  s.add('nums', 1024, 52, (g, a, h) => {
    fill(g, a, h, '#f0e6cc');
    for (let i = 1; i <= 36; i++) {
      const x = ((i - 0.5) * a) / 36;
      g.fillStyle = ['#c8503a', '#d8982c', '#4a7a9a', '#5a8a5a'][i % 4];
      g.beginPath();
      g.arc(x, h * 0.8, 4, 0, TAU);
      g.fill();
      g.fillStyle = '#2a2018';
      fit(g, String(i), x, h * 0.4, a / 38, 24, F.ov, 800);
    }
  });
  // ---- the building
  s.add('plaque', 420, 240, (g, a, h) => {
    const q = g.createLinearGradient(0, 0, a, h);
    q.addColorStop(0, '#8a6a30');
    q.addColorStop(0.45, '#c8a45a');
    q.addColorStop(1, '#7a5a28');
    g.fillStyle = q;
    g.fillRect(0, 0, a, h);
    g.strokeStyle = 'rgba(50,30,8,.6)';
    g.lineWidth = 4;
    g.strokeRect(10, 10, a - 20, h - 20);
    lines(
      g,
      ['GIVEN TO THE CHILDREN OF MARROW', 'BY THE UNITED STATES NAVY', 'SEPTEMBER 1952', 'IN PLACE OF ANOTHER'],
      a / 2,
      h * 0.24,
      a * 0.84,
      27,
      { wt: 800, lh: 1.55, c: '#38240c' },
    );
  });
  s.add('sign', 480, 230, (g, a, h) => {
    fill(g, a, h, '#1a1c1a');
    g.fillStyle = 'rgba(255,255,255,.05)';
    for (let i = 0; i < 4; i++) g.fillRect(12, 64 + i * 38, a - 24, 2);
    lines(
      g,
      mon ? ['MARROW CONSOLIDATED SCHOOL', 'TOBY IS HERE'] : ['MARROW CONSOLIDATED SCHOOL', 'GO PORCUPINES', 'LANTERN NI HT  FRI 7'],
      a / 2,
      40,
      a * 0.9,
      34,
      { wt: 800, lh: mon ? 2.4 : 1.95, c: '#efe9d8' },
    );
  });
  s.add('bus', 420, 60, (g, a, h) => {
    fill(g, a, h, '#d89a26');
    g.fillStyle = '#1c1812';
    fit(g, 'MARROW CONSOLIDATED SCHOOL', a / 2, h * 0.54, a * 0.95, 34, F.ov, 800);
  });
  s.add('front', 700, 46, (g, a, h) => {
    g.clearRect(0, 0, a, h);
    g.fillStyle = '#3a2a20';
    fit(g, 'MARROW CONSOLIDATED SCHOOL', a / 2, h * 0.56, a * 0.98, 46, F.ov, 800);
  });
  s.add('d-six', 220, 96, door('GRADE SIX', 'Mr. Tervo'));
  s.add('d-four', 220, 96, door('GRADE FOUR', 'Miss Lund'));
  s.add('d-music', 220, 96, door('MUSIC', 'Come in. We can hear you anyway.'));
  s.add('d-teach', 220, 96, door('TEACHERS', 'Knock. Then wait. Then knock.'));
  s.add('d-office', 220, 96, door('OFFICE'));
  s.add('d-gym', 300, 60, door('GYMNASIUM'));
  s.add('d-broom', 220, 96, door('MR. UUSITALO', 'also brooms'));
  s.add('d-up', 300, 84, door('GRADES 7 TO 12', 'You must be this tall'));
  s.add('d-out', 180, 60, door('STAFF ONLY', '', { bg: '#7a2f24' }));
  s.add('exit', 120, 48, (g, a, h) => {
    fill(g, a, h, '#a82f24');
    g.fillStyle = '#fff4e0';
    fit(g, 'EXIT', a / 2, h * 0.55, a * 0.8, 38, F.ov, 800);
  });
  s.add('ranta', 256, 256, (g, a, h) => {
    fill(g, a, h, '#b8c4bc');
    const r = rng(5);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.12)' : 'rgba(60,80,76,.1)';
      g.beginPath();
      g.arc(r() * a, r() * h, r.r(1, 5), 0, TAU);
      g.fill();
    }
    lines(g, ['A. RANTA', 'Principal'], a / 2, h * 0.42, a * 0.8, 42, { wt: 800, c: '#20241f' });
  });
  s.add('clock', 200, 200, (g, a) => {
    fill(g, a, a, '#efe8d4');
    g.fillStyle = '#1f1a14';
    for (let i = 0; i < 60; i++) {
      const q = (i / 60) * TAU,
        l = i % 5 ? 4 : 11;
      g.save();
      g.translate(a / 2 + Math.sin(q) * 92, a / 2 - Math.cos(q) * 92);
      g.rotate(q);
      g.fillRect(-1.5, 0, 3, l);
      g.restore();
      if (i % 5 === 0) fit(g, String(i / 5 || 12), a / 2 + Math.sin(q) * 68, a / 2 - Math.cos(q) * 68, 34, 26, F.ov, 800);
    }
    fit(g, 'S. P. C.', a / 2, a * 0.68, 60, 12, F.ov, 600);
  });
  // ---- the corridor
  say('fount', 230, 130, '#f0ead8', ['WATER IS FINE', 'Tested Sept. 3.', ''], 32, { wt: 800, y: 38 });
  s.redo('fount', (g, a, h) => {
    paper(g, a, h, '#f0ead8');
    lines(g, ['WATER IS FINE.', 'Tested Sept. 3.'], a / 2, 34, a * 0.88, 30, { wt: 800, c: '#2a2018' });
    g.fillStyle = '#3a4a8a';
    fit(g, 'then YOU drink it', a * 0.55, h * 0.8, a * 0.76, 25, F.mk);
  });
  say('percy', 250, 100, '#f2ead6', ['PERCY', "Please don't say he looks moth-eaten.", 'He knows.'], 21, { font: F.cp, wt: 700, y: 24 });
  say('cup61', 240, 56, '#f2ead6', ['REGIONAL CHAMPIONS 1961', 'in overtime'], 19, { font: F.cp, wt: 700, y: 18, lh: 1.15 });
  say('band79', 240, 56, '#f2ead6', ['PEP BAND, SECOND PLACE 1979', 'of two'], 19, { font: F.cp, wt: 700, y: 18, lh: 1.15 });
  say('cup87', 240, 56, '#f2ead6', ['1987', 'reserved'], 19, { font: F.cp, wt: 700, y: 18, lh: 1.15 });
  s.add('team', 300, 200, (g, a, h) => group(g, a, h, 61, 2, 6, { cap: 'PORCUPINES 1961: B. Hale (capt.), R. Maki, T. Koski' }));
  s.add('first', 340, 210, (g, a, h) => group(g, a, h, 52, 4, 11, { cap: 'FIRST DAY IN THE NEW BUILDING, 1952. NOBODY SMILE.' }));
  s.add('pennant', 300, 120, (g, a, h) => {
    g.clearRect(0, 0, a, h);
    g.fillStyle = '#1f5c46';
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(a, h / 2);
    g.lineTo(0, h);
    g.fill();
    g.fillStyle = '#e8d8a8';
    g.fillRect(0, 0, 12, h);
    fit(g, 'PORCUPINES', a * 0.4, h * 0.53, a * 0.62, 42, F.ov, 800);
  });
  s.add('menu', 230, 300, (g, a, h) => {
    paper(g, a, h, '#dfe8d8');
    g.fillStyle = '#5a3a8a';
    fit(g, 'LUNCH', a / 2, 34, a * 0.8, 38, F.ov, 800);
    lines(
      g,
      [
        'Mon.  Pasty',
        'Tue.  Pasty, sliced',
        'Wed.  Fish (ask)',
        "Thu.  Cook's surprise",
        '(it is pasty)',
        'Fri.  Bring your own.',
        'Cook has a lantern to make',
      ],
      a * 0.07,
      84,
      a * 0.88,
      23,
      { font: F.cp, wt: 700, align: 'left', c: '#5a3a8a' },
    );
  });
  say('fire', 230, 170, '#f0e6cc', ['IN CASE OF FIRE', 'WALK.', 'IN CASE OF FLOOD', 'WALK UP.'], 27, { wt: 800, y: 32, lh: 1.32, c: '#a82f24' });
  say('mitts', 260, 110, '#e8c878', ['MITTENS. One each.', 'If you ever find two alike', 'tell the office AT ONCE.'], 25, {
    font: F.mk,
    wt: 400,
    y: 26,
  });
  s.add('leafs', 380, 90, (g, a, h) => {
    paper(g, a, h, '#efe4c8', false);
    g.fillStyle = '#7a3a1c';
    fit(g, 'THIS FALL I SAW', a / 2, h * 0.54, a * 0.9, 52, F.cap);
  });
  const seen = ['a loon', 'my breath', '3 deer', 'the bottom', 'a big truck', 'nothing yet'];
  for (let i = 0; i < 6; i++) s.add('leaf' + i, 150, 150, (g, a, h) => leaf(g, a, h, LEAF[i], seen[i], i % 3, i + 3));
  for (let i = 0; i < 4; i++) s.add('plain' + i, 110, 110, (g, a, h) => leaf(g, a, h, LEAF[(i * 2 + 1) % 6], '', i % 3, i + 20));
  /* names on strips of masking tape over the coat hooks */
  for (const p of FOUR)
    s.add('n:' + p.id, 120, 30, (g, a, h) => {
      paper(g, a, h, '#e4d7ae', false, p.roll.length);
      g.fillStyle = '#28282e';
      fit(g, p.first.toUpperCase() + ' ' + p.roll[0], a / 2, h * 0.56, a * 0.9, 25, F.mk);
    });
  for (let i = 1; i <= 37; i++)
    s.add('l' + i, 40, 24, (g, a, h) => {
      fill(g, a, h, '#c9c4b0');
      g.fillStyle = '#1c1a16';
      fit(g, String(i), a / 2, h * 0.56, a * 0.8, 20, F.ov, 800);
    });
  s.add('l36x', 130, 60, (g, a, h) => {
    paper(g, a, h, '#efe6d0');
    lines(g, ['36: DOES NOT OPEN.', 'Never did.'], a / 2, 24, a * 0.9, 15, { font: F.cp, wt: 700, c: '#2a2018' });
  });
  s.add('note36', 150, 120, (g, a, h) => {
    paper(g, a, h, '#f0e4c4');
    lines(g, ['Took you', 'long enough.'], a / 2, 34, a * 0.88, 27, { font: F.mk, wt: 400, c: '#2a3a6a', lh: 1.15 });
    lines(g, ['CLASS OF 1961'], a / 2, 100, a * 0.8, 15, { font: F.cp, wt: 700, c: '#5a4030' });
  });
  s.add('dezlock', 150, 110, (g, a, h) => {
    paper(g, a, h, '#f0d048', false);
    g.fillStyle = '#1c1812';
    fit(g, 'CAUTION', a / 2, h * 0.24, a * 0.86, 34, F.ov, 800);
    lines(g, ['CONTENTS IN ORDER.', 'Do not improve.'], a / 2, h * 0.56, a * 0.88, 17, { font: F.cp, wt: 700 });
  });
  // ---- the sixth grade
  s.add('lakes', 420, 300, (g, a, h) => {
    fill(g, a, h, '#d8d0a8');
    const r = rng(8);
    g.fillStyle = '#7aa4b8';
    for (const [x, y, rx, ry, q] of [
      [0.42, 0.24, 0.3, 0.1, -0.1],
      [0.32, 0.62, 0.075, 0.27, 0.12],
      [0.62, 0.52, 0.1, 0.2, -0.5],
      [0.79, 0.78, 0.14, 0.05, -0.35],
      [0.93, 0.62, 0.1, 0.045, -0.1],
    ]) {
      g.beginPath();
      g.ellipse(a * x, h * y, a * rx, h * ry, q, 0, TAU);
      g.fill();
    }
    g.strokeStyle = 'rgba(120,60,40,.5)';
    g.lineWidth = 1.5;
    for (let i = 0; i < 16; i++) {
      g.beginPath();
      g.moveTo(r() * a, r() * h);
      g.lineTo(r() * a, r() * h);
      g.stroke();
    }
    g.fillStyle = '#3a2a1c';
    fit(g, 'THE GREAT LAKES', a / 2, h * 0.06, a * 0.6, 24, F.ov, 800);
    g.fillStyle = '#2a3a9a';
    g.beginPath();
    g.arc(a * 0.36, h * 0.385, 3.5, 0, TAU);
    g.fill();
    fit(g, 'US', a * 0.4, h * 0.41, 40, 17, F.mk);
    g.strokeStyle = '#3a2a1c';
    g.lineWidth = 5;
    g.strokeRect(2, 2, a - 4, h - 4);
  });
  s.add('globe', 512, 256, (g, a, h) => {
    fill(g, a, h, '#6f9fb4');
    const r = rng(12);
    const land = (x: number, y: number, rx: number, ry: number, c: string) => {
      g.fillStyle = c;
      g.beginPath();
      for (let i = 0; i <= 22; i++) {
        const q = (i / 22) * TAU,
          k = 0.72 + 0.36 * r();
        g.lineTo(x + Math.cos(q) * rx * k, y + Math.sin(q) * ry * k);
      }
      g.fill();
    };
    land(120, 78, 58, 40, '#d8b878');
    land(160, 158, 30, 52, '#b8c078');
    land(286, 130, 38, 54, '#d89a6a');
    land(292, 66, 38, 24, '#c8a8b8');
    land(382, 72, 74, 42, '#d8c890');
    land(436, 176, 32, 20, '#c88a6a');
    fill(g, a, 0, '#eee');
    g.fillStyle = '#f0ece0';
    g.fillRect(0, 0, a, 14);
    g.fillRect(0, h - 20, a, 20);
    g.strokeStyle = 'rgba(40,50,70,.2)';
    for (let i = 0; i < 12; i++) {
      g.beginPath();
      g.moveTo((i * a) / 12, 0);
      g.lineTo((i * a) / 12, h);
      g.stroke();
    }
    g.fillStyle = '#1a2a9a';
    g.beginPath();
    g.arc(124, 70, 4, 0, TAU);
    g.fill();
    fit(g, 'MARROW', 124, 84, 70, 15, F.mk);
    g.strokeStyle = '#1a2a9a';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(150, 52);
    g.lineTo(129, 66);
    g.stroke();
    if (mon) {
      g.beginPath();
      g.arc(133, 74, 3, 0, TAU);
      g.stroke();
      fit(g, 'and MARROW', 136, 98, 80, 13, F.mk);
    }
  });
  s.add('can', 170, 170, (g, a, h) => {
    fill(g, a, h, '#8f948c');
    g.fillStyle = '#efe6d0';
    g.fillRect(a * 0.12, h * 0.24, a * 0.76, h * 0.52);
    lines(g, ['THE DAM AND YOU', 'one filmstrip, one tape', 'U.S. NAVY 1952', 'Please rewind.'], a / 2, h * 0.34, a * 0.7, 16, {
      font: F.cp,
      wt: 700,
      c: '#2a2018',
      lh: 1.3,
    });
  });
  const reports: [string, string[], string][] = [
    ['THE LOON', ['The loon is a bird that', 'sounds like it knows', 'something. It does not.'], 'Ruth U.'],
    ['COPPER', ['They dug it up until', 'there was none. Then', 'they went home.'], 'Pete S.'],
    ['MY TOWN', ['It was built in 1952.', 'Before that it was', 'somewhere else.'], 'Jill H.'],
    ['SNOW', ['There will be some.'], 'Dean W.'],
  ];
  reports.forEach(([t, l, n], i) =>
    s.add('rep' + i, 200, 200, (g, a, h) => {
      paper(g, a, h, ['#f4efe0', '#e8f0ea', '#f4e8e0', '#f0f0e8'][i], true, i);
      g.fillStyle = ['#a83a2a', '#2a5a8a', '#3a6a3a', '#5a3a7a'][i];
      fit(g, t, a / 2, 36, a * 0.84, 32, F.mk);
      lines(g, l, a * 0.08, 76, a * 0.86, 19, { font: F.mk, wt: 400, align: 'left', c: '#2a2a3a', lh: 1.4 });
      g.fillStyle = '#6a5a4a';
      fit(g, n, a * 0.93, h - 18, a * 0.6, 16, F.mk, 400, 'right');
    }),
  );
  s.add('fish', 230, 150, (g, a, h) => {
    paper(g, a, h, '#dfe6ea');
    lines(g, ['SHOULD WE GET A FISH?', 'YES  IIII IIII IIII II', 'NO   I  (Carl)', 'Carl, why?'], a / 2, 28, a * 0.88, 24, {
      font: F.mk,
      wt: 400,
      c: '#2a3a5a',
    });
  });
  s.add('cal', 200, 280, (g, a, h) => month(g, a, h, mon ? 27 : 21));
  // ---- the fourth grade
  s.add('street', 420, 290, (g, a, h) => {
    street(g, a, h, 14, 11, 7, 'MY STREET', 'Toby M.');
    g.fillStyle = '#c8302c';
    if (mon) fit(g, "11. I'm sorry, Toby.", a * 0.03, h * 0.955, a * 0.52, 24, F.mk, 400, 'left');
    else fit(g, '10! But lovely.', a * 0.03, h * 0.955, a * 0.42, 24, F.mk, 400, 'left');
  });
  s.add('street1', 230, 160, (g, a, h) => street(g, a, h, 31, 5, -1, 'MY STREET', 'Missy K.'));
  s.add('street2', 230, 160, (g, a, h) => street(g, a, h, 47, 3, -1, 'MY STREET', 'Brian'));
  s.add('street3', 230, 160, (g, a, h) => street(g, a, h, 58, 7, -1, 'OUR STREET', 'Grace V.'));
  draws.forEach((f, i) =>
    s.add('draw' + i, 210, 150, (g, a, h) => {
      paper(g, a, h, ['#f4eedd', '#eef0e4', '#f4ece4', '#e8eef0', '#f4eedd'][i], true, i + 9);
      f(g, a, h, rng(i + 5));
    }),
  );
  s.add('jobs', 320, 380, (g, a, h) => {
    paper(g, a, h, '#e8d8a8', false);
    g.fillStyle = '#7a3a2a';
    fit(g, 'JOBS THIS WEEK', a / 2, 34, a * 0.86, 38, F.cap);
    const J = [
      ['Line leader', 'MISSY'],
      ['Lights', 'DALE'],
      ['Chalk', 'RACHEL'],
      ['Windows', 'TODD'],
      ['Milk', 'PAUL & AMY'],
      ['GORDON', 'TOBY'],
      ['Weather', 'KRISTI'],
    ];
    J.forEach(([j, n], i) => {
      const y = 82 + i * 42;
      g.fillStyle = '#c8a868';
      g.fillRect(a * 0.05, y - 15, a * 0.9, 34);
      g.fillStyle = '#3a2418';
      fit(g, j, a * 0.08, y + 2, a * 0.4, 23, F.ov, 800, 'left');
      g.fillStyle = '#f6f0de';
      g.fillRect(a * 0.51, y - 13, a * 0.41, 28);
      g.fillStyle = '#2a3a6a';
      fit(g, n, a * 0.715, y + 2, a * 0.38, 23, F.mk);
    });
  });
  s.add('gordon', 230, 110, (g, a, h) => {
    paper(g, a, h, '#f6efdc');
    lines(g, ['GORDON', 'Class hamster since 1979.', 'Please do not ask.'], a / 2, 30, a * 0.88, 23, { font: F.mk, wt: 400, c: '#4a2a1a' });
  });
  const log = (right: string[]) => (g: CanvasRenderingContext2D, a: number, h: number) => {
    paper(g, a, h, '#f4f0e0', false);
    g.fillStyle = 'rgba(80,120,170,.3)';
    for (let i = 1; i < 9; i++) g.fillRect(0, i * 23 + 6, a, 1);
    g.fillStyle = 'rgba(0,0,0,.2)';
    g.fillRect(a / 2 - 1, 0, 2, h);
    lines(g, ['Thu. ate. slept', 'Fri. slept', 'Fri. (later) ran!!', 'Mon. 9 seeds. he', 'looked at me. TOBY'], 10, 26, a * 0.44, 18, {
      font: F.mk,
      wt: 400,
      align: 'left',
      c: '#2a3a7a',
      lh: 1.28,
    });
    lines(g, right, a * 0.54, 26, a * 0.43, 18, { font: F.mk, wt: 400, align: 'left', c: '#2a3a7a', lh: 1.28 });
  };
  s.add('log', 300, 200, log(mon ? ['Tue. fed by a man', '(Dez)', 'Wed. Grace', 'Thu. everybody', 'Mon. ME AGAIN'] : ['Tue.']));
  s.logFed = log(['Tue. fed by a man', '(Dez)']);
  s.add('rules', 220, 250, (g, a, h) => {
    paper(g, a, h, '#dfe8e4');
    g.fillStyle = '#1f5c46';
    fit(g, 'WE AGREED', a / 2, 34, a * 0.86, 34, F.cap);
    lines(
      g,
      ['1. One at a time.', '2. Say sorry and mean it.', '3. If it bites', 'it is not a pet.', '4. Everybody has', 'a chair.'],
      a * 0.07,
      78,
      a * 0.88,
      24,
      { font: F.mk, wt: 400, align: 'left', c: '#2a2a3a', lh: 1.2 },
    );
  });
  s.add('bday', 512, 96, (g, a, h) => {
    paper(g, a, h, '#f0e4d0', false);
    ['SEP', 'OCT', 'NOV', 'DEC', 'JAN', 'FEB'].forEach((m, i) => {
      const x = (i * a) / 6 + 5;
      g.fillStyle = ['#c8503a', '#d8982c', '#5a8a5a', '#4a7a9a', '#8a5a8a', '#c87a9a'][i];
      g.fillRect(x, 16, a / 6 - 10, 54);
      g.fillStyle = '#2a2018';
      for (const q of [0.25, 0.75]) {
        g.beginPath();
        g.arc(x + (a / 6 - 10) * q, 76, 9, 0, TAU);
        g.fill();
      }
      g.fillStyle = '#fdf6e4';
      fit(g, m, x + a / 12 - 5, 30, a / 7, 20, F.ov, 800);
      fit(g, ['Dale', 'Heidi', 'Paul, Amy', 'Joey', 'Gina', 'Toby'][i], x + a / 12 - 5, 53, a / 7, 17, F.mk);
    });
  });
  s.add('mail', 200, 110, (g, a, h) => {
    paper(g, a, h, '#f4d0d0', false);
    lines(g, ['FOR TOBY', mon ? '(open now)' : '(when he is back)'], a / 2, 38, a * 0.86, 36, { font: F.mk, wt: 400, c: '#a82f3a' });
  });
  // ---- the office
  s.add('today', 330, 220, countCards(COUNT[day]));
  TRAYS.forEach((t, i) => s.add('tray' + i, 220, 40, door(t, '', { bg: '#e8dcb8', fg: '#2a2018' })));
  s.add('slip', 170, 110, (g, a, h) => {
    paper(g, a, h, '#dce8d0', false);
    lines(g, ['ATTENDANCE', 'Grade ____', 'Absent ____'], a * 0.08, 24, a * 0.8, 18, { font: F.cp, wt: 700, align: 'left', c: '#2a2a22', lh: 1.6 });
  });
  s.add('bells', 220, 280, (g, a, h) => {
    paper(g, a, h, '#f2ead6');
    g.fillStyle = '#7a2f24';
    fit(g, 'THE BELLS', a / 2, 34, a * 0.8, 34, F.ov, 800);
    lines(
      g,
      ['8:50  First bell', '8:55  Second bell', '9:00  The real one', '10:20  Recess', '10:35  Recess is over', '12:00  Pasty', '3:10  Go home'],
      a * 0.06,
      78,
      a * 0.9,
      21,
      { font: F.cp, wt: 700, align: 'left', c: '#2a2018', lh: 1.32 },
    );
  });
  s.add('pass', 200, 70, (g, a, h) => {
    paper(g, a, h, '#d8b070', false);
    lines(g, ['HALL PASS'], a / 2, h * 0.36, a * 0.9, 34, { font: F.ov, wt: 800, c: '#3a1f10' });
    lines(g, ['Do not ring it.'], a / 2, h * 0.76, a * 0.9, 20, { font: F.mk, wt: 400, c: '#3a1f10' });
  });
  s.add('cert', 260, 190, (g, a, h) => {
    paper(g, a, h, '#f4ecd4', false);
    g.strokeStyle = '#a8803a';
    g.lineWidth = 6;
    g.strokeRect(9, 9, a - 18, h - 18);
    lines(g, ['PERFECT ATTENDANCE', 'awarded to', 'Mrs. I. OLLILA', 'by Mrs. I. Ollila', '1952 to now'], a / 2, 42, a * 0.8, 23, {
      font: F.cp,
      wt: 700,
      c: '#3a2a18',
    });
  });
  s.add('pa', 230, 150, (g, a, h) => {
    paper(g, a, h, '#f6f0e0', false);
    lines(
      g,
      mon
        ? ['MORNING', 'Pasty at noon. Band at 3.', 'Toby Maki is back.', 'So is everybody.']
        : ['MORNING', 'Lunch is pasty, sliced.', 'Nobody walks home', 'alone today. Nobody.'],
      a / 2,
      30,
      a * 0.88,
      23,
      { font: F.cp, wt: 700, c: '#2a2018' },
    );
  });
  s.add('trouble', 230, 90, (g, a, h) => {
    fill(g, a, h, '#6b4a2c');
    g.strokeStyle = 'rgba(30,16,6,.75)';
    g.lineWidth = 2.5;
    g.fillStyle = 'rgba(30,16,6,.75)';
    lines(g, ['R. MAKI 57  R. MAKI 58', 'R. MAKI 58  A.V. 53', 'j. maki 84 (sorry)'], a / 2, 20, a * 0.94, 22, { font: F.mk, wt: 400, lh: 1.2 });
  });
  s.add('keys', 150, 40, door('KEYS', '', { bg: '#4a5a54' }));
  /* one green blank in the corner, for small lids and labels */
  s.add('blank', 40, 40, (g, a, h) => paper(g, a, h, '#efe8d4', false));
  if (s.used > 1) console.warn('school sheet is', s.used.toFixed(2), 'full');
  return s;
}
