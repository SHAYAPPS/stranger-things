// Everything written, printed and pinned up at Marrow Dam: by the Navy, by the power company, by the night shift, and by one old man.
import { fit, F } from '../../kit/signs';
import { lerp, PI, rng, TAU } from '../../core/util';
import { rule, sheet, write, type Sheet } from '../works/kit';
type G = CanvasRenderingContext2D;
const INK = '#23281f',
  BLUE = '#2a3f7a',
  RED = '#b03424',
  PENCIL = '#4c4a44',
  NAVY = '#23405a',
  CREAM = '#f0e6cc';
/** who has which locker, from the left. The middle one of the last three is his */
export const LOCKERS = ['R. TERVO', 'D. OJA', 'OUT OF ORDER', 'L. PAQUETTE', 'MOPS', 'B. NURMI', 'M. WHITLOCK', 'E. HAKALA', ''];
export const UNITS = ['BETTY', 'DORIS', 'RUTH', 'GLADYS'];
// ---------------------------------------------------------------- the fish
/** Gus the Sturgeon, who explains electricity. He stands on his tail. x, y: middle of him; s: how tall */
export function gus(g: G, x: number, y: number, s: number, o: { wave?: boolean; flip?: boolean; face?: boolean } = {}) {
  g.save();
  g.translate(x, y);
  g.scale((o.flip ? -1 : 1) * (s / 400), s / 400);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  const shape = (f: () => void, c: string, l = 5) => {
    g.beginPath();
    f();
    g.fillStyle = c;
    g.fill();
    if (l) {
      g.strokeStyle = '#1f2a30';
      g.lineWidth = l;
      g.stroke();
    }
  };
  /* tail */
  shape(() => {
    g.moveTo(-14, 150);
    g.quadraticCurveTo(-80, 190, -92, 198);
    g.quadraticCurveTo(-30, 188, 2, 176);
    g.quadraticCurveTo(40, 196, 84, 192);
    g.quadraticCurveTo(50, 170, 18, 146);
  }, '#5a7f8c');
  /* body */
  shape(() => {
    g.moveTo(-22, 160);
    g.bezierCurveTo(-74, 80, -84, -10, -66, -78);
    g.bezierCurveTo(-52, -128, 40, -138, 60, -90);
    g.bezierCurveTo(66, -74, 118, -76, 126, -58);
    g.bezierCurveTo(122, -44, 82, -40, 66, -34);
    g.bezierCurveTo(74, 30, 58, 100, 22, 156);
    g.closePath();
  }, '#6f98a6');
  /* belly */
  shape(
    () => {
      g.moveTo(14, 146);
      g.bezierCurveTo(4, 90, 8, 10, 22, -30);
      g.bezierCurveTo(40, -44, 58, -40, 62, -30);
      g.bezierCurveTo(68, 30, 50, 100, 14, 146);
    },
    '#efe0b8',
    0,
  );
  /* plates down his back, he is very proud of them */
  for (let i = 0; i < 7; i++) {
    const t = i / 6,
      px = lerp(-70, -34, t * t) - 6 * Math.sin(t * PI),
      py = lerp(-52, 132, t);
    shape(
      () => {
        g.moveTo(px + 5, py - 12);
        g.lineTo(px - 13, py);
        g.lineTo(px + 5, py + 12);
      },
      '#8fb4bc',
      3,
    );
  }
  /* face */
  if (o.face !== false) {
    shape(() => g.arc(16, -78, 19, 0, TAU), '#ffffff', 4);
    shape(() => g.arc(22, -76, 9, 0, TAU), '#16181a', 0);
    shape(() => g.arc(25, -80, 3, 0, TAU), '#ffffff', 0);
    g.strokeStyle = '#1f2a30';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(58, -42);
    g.quadraticCurveTo(38, -16, 6, -34);
    g.stroke();
    g.lineWidth = 4;
    for (const q of [0, 1, 2, 3]) {
      g.beginPath();
      g.moveTo(74 + q * 11, -46);
      g.quadraticCurveTo(76 + q * 13, -28, 70 + q * 15, -18);
      g.stroke();
    }
  }
  /* fins for hands */
  shape(() => {
    g.moveTo(-2, 14);
    if (o.wave !== false) {
      g.quadraticCurveTo(70, 8, 104, -14);
      g.quadraticCurveTo(108, 22, 60, 48);
    } else {
      g.quadraticCurveTo(40, 40, 36, 82);
      g.quadraticCurveTo(-2, 74, -14, 44);
    }
    g.closePath();
  }, '#5a7f8c');
  /* the hat. Safety first */
  shape(() => {
    g.moveTo(-72, -96);
    g.bezierCurveTo(-74, -170, 54, -176, 58, -106);
    g.closePath();
  }, '#f0b83a');
  shape(() => {
    g.moveTo(-84, -92);
    g.quadraticCurveTo(-10, -116, 86, -104);
    g.quadraticCurveTo(90, -92, 74, -92);
    g.quadraticCurveTo(-10, -102, -82, -80);
    g.closePath();
  }, '#e0a02a');
  g.fillStyle = '#23405a';
  fit(g, 'GUS', -8, -128, 60, 30, F.ov, 800);
  g.restore();
}
const poster =
  (bg: string, top: string, low: string[], art: (g: G, w: number, h: number) => void) =>
  (g: G, w: number, h: number): void => {
    sheet(g, w, h, bg, top.length, 0.14);
    g.strokeStyle = 'rgba(30,30,20,.7)';
    g.lineWidth = 5;
    g.strokeRect(12, 12, w - 24, h - 24);
    art(g, w, h);
    g.fillStyle = INK;
    fit(g, top, w / 2, 44, w - 60, 34, F.ov, 800);
    write(g, low, w / 2, h - 24 - low.length * 30, 34, 31, w - 50, { f: F.ov, wt: 800, c: RED, al: 'center' });
  };
const typed =
  (l: string[], px = 18, c = '#ece4d0', o: { al?: CanvasTextAlign; head?: boolean; ink?: string } = {}) =>
  (g: G, w: number, h: number) => {
    sheet(g, w, h, c, l[0].length + l.length, 0.1);
    const y0 = h / 2 - ((l.length - 1) * (px + 6)) / 2 + 1;
    write(g, l, o.al === 'left' ? 16 : w / 2, y0, px + 6, px, w - 26, { f: F.cp, wt: 700, c: o.ink || INK, al: o.al || 'center' });
    if (o.head) rule(g, 16, y0 + px * 0.8, w - 32, 'rgba(40,40,30,.6)', 2);
  };
const hand =
  (l: string[], c: string, seed: number, px = 18, ink = INK) =>
  (g: G, w: number, h: number) => {
    sheet(g, w, h, c, seed);
    write(g, l, 12, 10 + px * 0.9, px + 7, px, w - 22, { f: F.mk, c: ink, tilt: 0.02 });
  };
/** an enamel plate over a door */
const plate =
  (t: string, bg = NAVY, fg = CREAM, sub = '') =>
  (g: G, w: number, h: number) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = fg;
    g.lineWidth = 3;
    g.strokeRect(5, 5, w - 10, h - 10);
    g.fillStyle = fg;
    fit(g, t, w / 2, sub ? h * 0.4 : h / 2 + 1, w - 30, h * (sub ? 0.4 : 0.5), F.ov, 800);
    if (sub) fit(g, sub, w / 2, h * 0.75, w - 40, h * 0.2, F.cp, 700);
    for (const x of [12, w - 12]) {
      g.fillStyle = 'rgba(0,0,0,.5)';
      g.beginPath();
      g.arc(x, h / 2, 3, 0, 7);
      g.fill();
    }
  };
/** a photograph: grey, a white edge, people as shapes with faces nobody can quite read */
const photo =
  (f: (g: G, w: number, h: number) => void, tone = '#a89e84') =>
  (g: G, w: number, h: number) => {
    g.fillStyle = '#efe8d6';
    g.fillRect(0, 0, w, h);
    g.save();
    g.beginPath();
    g.rect(9, 9, w - 18, h - 18);
    g.clip();
    g.fillStyle = tone;
    g.fillRect(0, 0, w, h);
    f(g, w, h);
    const q = g.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, w * 0.7);
    q.addColorStop(0, 'rgba(60,40,20,0)');
    q.addColorStop(1, 'rgba(60,40,20,.35)');
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    g.restore();
  };
/** a person in a photograph. x: middle, y: soles, s: how tall */
const figure = (
  g: G,
  x: number,
  y: number,
  s: number,
  o: { skin?: string; top?: string; legs?: string; hair?: string; skirt?: boolean; blur?: number } = {},
) => {
  const w = s * 0.3;
  g.fillStyle = o.legs || '#3a3a3a';
  if (o.skirt) {
    g.beginPath();
    g.moveTo(x - w * 0.3, y - s * 0.52);
    g.lineTo(x + w * 0.3, y - s * 0.52);
    g.lineTo(x + w * 0.55, y - s * 0.2);
    g.lineTo(x - w * 0.55, y - s * 0.2);
    g.fill();
    for (const k of [-1, 1]) g.fillRect(x + k * w * 0.2 - s * 0.022, y - s * 0.2, s * 0.044, s * 0.2);
  } else for (const k of [-1, 1]) g.fillRect(x + k * w * 0.22 - s * 0.045, y - s * 0.46, s * 0.09, s * 0.46);
  g.fillStyle = o.top || '#5a5a56';
  g.beginPath();
  g.moveTo(x - w * 0.36, y - s * 0.45);
  g.lineTo(x - w * 0.52, y - s * 0.79);
  g.quadraticCurveTo(x, y - s * 0.86, x + w * 0.52, y - s * 0.79);
  g.lineTo(x + w * 0.36, y - s * 0.45);
  g.fill();
  g.fillStyle = o.skin || '#d8c8b0';
  g.beginPath();
  g.ellipse(x, y - s * 0.9, s * 0.058, s * 0.075, 0, 0, TAU);
  g.fill();
  g.fillStyle = o.hair || '#3a342c';
  g.beginPath();
  g.ellipse(x, y - s * 0.935, s * 0.064, s * 0.055, 0, PI, TAU);
  g.fill();
};
/** a grid of enamel for the mimic board, with the lake, the dam, and every street that has a lamp */
export const VALLEY = { w: 1180, h: 620 };
export const STREETS: [number, number][] = (() => {
  const l: [number, number][] = [];
  /* Main Street, First to Third, the shore road, and the ones a little out of town */
  for (let i = 0; i < 9; i++) l.push([0.6 + i * 0.026, 0.36 + 0.004 * Math.sin(i * 2)]);
  for (let i = 0; i < 6; i++) l.push([0.62 + i * 0.03, 0.27]);
  for (let i = 0; i < 6; i++) l.push([0.63 + i * 0.03, 0.18]);
  for (let i = 0; i < 5; i++) l.push([0.72, 0.1 + i * 0.075]);
  for (let i = 0; i < 5; i++) l.push([0.86 + i * 0.022, 0.42 + i * 0.05]);
  for (let i = 0; i < 4; i++) l.push([0.57 - i * 0.004, 0.46 + i * 0.05]);
  return l;
})();
/** where nothing is connected, and one lamp shines all the same */
export const NOBODY: [number, number] = [0.335, 0.44];
const valley = (g: G, w: number, h: number) => {
  g.fillStyle = '#2f4a44';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(200,220,200,.06)';
  g.lineWidth = 1;
  for (let x = 0; x < w; x += 40) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, h);
    g.stroke();
  }
  for (let y = 0; y < h; y += 40) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(w, y);
    g.stroke();
  }
  /* the lake */
  g.fillStyle = '#4a7f94';
  g.strokeStyle = '#a8d0d8';
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(w * 0.14, h * 0.62);
  g.bezierCurveTo(w * 0.1, h * 0.3, w * 0.24, h * 0.12, w * 0.38, h * 0.16);
  g.bezierCurveTo(w * 0.52, h * 0.18, w * 0.56, h * 0.34, w * 0.545, h * 0.5);
  g.bezierCurveTo(w * 0.53, h * 0.68, w * 0.44, h * 0.7, w * 0.36, h * 0.78);
  g.bezierCurveTo(w * 0.28, h * 0.82, w * 0.16, h * 0.8, w * 0.14, h * 0.62);
  g.fill();
  g.stroke();
  g.fillStyle = 'rgba(235,245,240,.85)';
  fit(g, 'MIRROR LAKE', w * 0.33, h * 0.27, w * 0.2, 27, F.ov, 800);
  /* the dam, and the river it lets out again */
  g.strokeStyle = '#a8d0d8';
  g.lineWidth = 7;
  g.beginPath();
  g.moveTo(w * 0.24, h * 0.8);
  g.quadraticCurveTo(w * 0.22, h * 0.9, w * 0.3, h);
  g.stroke();
  g.fillStyle = '#e8e0cc';
  g.fillRect(w * 0.17, h * 0.775, w * 0.14, 15);
  g.fillStyle = INK;
  fit(g, 'YOU ARE HERE', w * 0.24, h * 0.787, w * 0.12, 13, F.ov, 800);
  /* wires from here to there */
  g.strokeStyle = '#e8c23a';
  g.lineWidth = 5;
  g.lineJoin = 'round';
  for (const p of [
    [
      [0.31, 0.79],
      [0.58, 0.79],
      [0.58, 0.36],
      [0.84, 0.36],
    ],
    [
      [0.58, 0.27],
      [0.8, 0.27],
    ],
    [
      [0.58, 0.18],
      [0.8, 0.18],
    ],
    [
      [0.72, 0.08],
      [0.72, 0.44],
    ],
    [
      [0.58, 0.36],
      [0.58, 0.18],
    ],
    [
      [0.84, 0.36],
      [0.96, 0.64],
    ],
  ]) {
    g.beginPath();
    p.forEach(([x, y], i) => (i ? g.lineTo(x * w, y * h) : g.moveTo(x * w, y * h)));
    g.stroke();
  }
  /* what hangs on them */
  const tag = (t: string, x: number, y: number, W = 116) => {
    g.fillStyle = '#e8e0cc';
    g.fillRect(x * w - W / 2, y * h - 12, W, 24);
    g.fillStyle = INK;
    fit(g, t, x * w, y * h + 1, W - 10, 15, F.ov, 800);
  };
  tag('MAIN STREET', 0.7, 0.425);
  tag('WMRW', 0.9, 0.2, 70);
  tag('THE FAIRGROUNDS', 0.92, 0.72, 130);
  tag('STREET LAMPS', 0.87, 0.1, 116);
  tag('SCHOOL', 0.64, 0.1, 72);
  tag('SHORE ROAD', 0.5, 0.88, 104);
  g.fillStyle = 'rgba(232,224,204,.9)';
  fit(g, 'MARROW, AND WHAT IT RUNS ON', w * 0.76, h * 0.94, w * 0.4, 26, F.ov, 800);
  /* something has been painted over, long ago. In this light you can still read it */
  g.fillStyle = '#4f8498';
  fit(g, 'OLD MARROW', w * NOBODY[0], h * (NOBODY[1] + 0.1), 120, 18, F.ov, 800);
};
/** the lake, day by day, for thirty-five years. Once a year it is an inch lower for one hour */
const level = (g: G, w: number, h: number) => {
  sheet(g, w, h, '#efe6cc', 77, 0.1);
  const L = 74,
    R = w - 34,
    Y = h * 0.44,
    r = rng(51);
  g.strokeStyle = 'rgba(60,120,110,.3)';
  g.lineWidth = 1;
  for (let y = 26; y < h - 40; y += 14) rule(g, L, y, R - L, 'rgba(60,120,110,.25)', 1);
  const X = (t: number) => lerp(L, R, t / 36);
  for (let i = 0; i <= 35; i++) {
    rule(g, X(i), 22, 0, 'rgba(0,0,0,0)');
    g.beginPath();
    g.moveTo(X(i), 24);
    g.lineTo(X(i), h - 40);
    g.stroke();
    g.fillStyle = INK;
    if (i % 5 === 4 || i === 0 || i === 35) fit(g, String(1951 + i), X(i) + 12, h - 22, 50, 17, F.cp, 700);
  }
  g.strokeStyle = BLUE;
  g.lineWidth = 2.2;
  g.beginPath();
  let y = Y;
  for (let i = 0; i <= 35.75 * 40; i++) {
    const t = i / 40,
      f = t % 1;
    y = Y - 13 * Math.sin(f * TAU - 0.9) + r.r(-1.3, 1.3) + (t < 0.8 ? (0.8 - t) * 90 : 0);
    if (f > 0.79 && f < 0.83 && t < 35.5) y += 44;
    i ? g.lineTo(X(t), y) : g.moveTo(X(t), y);
  }
  g.stroke();
  g.fillStyle = PENCIL;
  write(g, ['one inch.', 'every year.'], X(20.2), Y + 60, 22, 19, 130, { f: F.mk, c: PENCIL });
  write(g, ['one hour.'], X(9.6), Y + 72, 22, 19, 130, { f: F.mk, c: PENCIL });
  g.strokeStyle = PENCIL;
  g.lineWidth = 2;
  g.beginPath();
  g.arc(X(35.78), Y + 20, 17, 0.4, 6.4);
  g.stroke();
  write(g, ['Sun.'], X(35.1), Y + 58, 0, 20, 60, { f: F.mk, c: PENCIL });
  g.save();
  g.translate(26, h / 2 - 10);
  g.rotate(-PI / 2);
  g.fillStyle = INK;
  fit(g, 'LAKE, feet above the sea', 0, 0, h - 70, 16, F.cp, 700);
  g.restore();
};
const plan = (g: G, a: number, h: number) => {
  g.fillStyle = '#1f4468';
  g.fillRect(0, 0, a, h);
  g.strokeStyle = 'rgba(200,225,240,.18)';
  g.lineWidth = 1;
  for (let i = 0; i < 26; i++) {
    g.beginPath();
    g.moveTo((i * a) / 26, 0);
    g.lineTo((i * a) / 26, h);
    g.moveTo(0, (i * h) / 26);
    g.lineTo(a, (i * h) / 26);
    g.stroke();
  }
  g.save();
  g.scale(a / 512, h / 640);
  g.strokeStyle = '#dcecf4';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(170, 130);
  g.bezierCurveTo(160, 300, 120, 380, 90, 430);
  g.lineTo(422, 430);
  g.bezierCurveTo(392, 380, 352, 300, 342, 130);
  g.closePath();
  g.stroke();
  g.strokeRect(150, 90, 212, 38);
  g.setLineDash([8, 7]);
  for (const R of [150, 200, 250]) {
    g.beginPath();
    g.arc(256, 430, R, 0.35, PI - 0.35);
    g.stroke();
  }
  g.setLineDash([]);
  /* one small man beside it, so you know */
  figure(g, 462, 430, 44, { top: '#dcecf4', legs: '#dcecf4', skin: '#dcecf4', hair: '#dcecf4' });
  g.fillStyle = '#dcecf4';
  fit(g, 'Deep Bell', 256, 50, 300, 44, F.cap);
  fit(g, '41 tons. 9 cycles. Sept. 1951', 256, 606, 440, 24, F.ov, 600);
  g.restore();
};
const months = (w: number, h: number, g: G) => {
  /* a page from a calendar with a window on it. It is the only one he has */
  g.fillStyle = '#efe8d6';
  g.fillRect(0, 0, w, h);
  const q = g.createLinearGradient(0, 20, 0, h * 0.7);
  q.addColorStop(0, '#8ab8d0');
  q.addColorStop(0.55, '#e8dcc0');
  q.addColorStop(0.56, '#6a98a8');
  q.addColorStop(1, '#3f6a7a');
  g.fillStyle = q;
  g.fillRect(16, 16, w - 32, h * 0.66);
  g.fillStyle = '#4a6a4a';
  g.beginPath();
  g.moveTo(16, h * 0.4);
  for (let i = 0; i <= 20; i++) g.lineTo(16 + ((w - 32) * i) / 20, h * (0.36 + 0.03 * Math.sin(i * 1.7) + 0.015 * Math.sin(i * 4)));
  g.lineTo(w - 16, h * 0.4);
  g.fill();
  g.strokeStyle = '#f4f0e4';
  g.lineWidth = 12;
  g.strokeRect(20, 20, w - 40, h * 0.66 - 8);
  g.lineWidth = 8;
  g.beginPath();
  g.moveTo(w / 2, 20);
  g.lineTo(w / 2, h * 0.68);
  g.moveTo(20, h * 0.35);
  g.lineTo(w - 20, h * 0.35);
  g.stroke();
  g.fillStyle = INK;
  fit(g, 'June 1954', w / 2, h * 0.79, w * 0.7, 26, F.cap);
  fit(g, 'Two Stump Feed & Seed', w / 2, h * 0.9, w * 0.8, 15, F.ov, 600);
};
const thirteen = (g: G, w: number, h: number) => {
  /* the last class of the old school. Somebody moved */
  g.fillStyle = '#c0b49a';
  g.fillRect(0, h * 0.72, w, h);
  g.fillStyle = '#8a8068';
  g.fillRect(w * 0.14, h * 0.1, w * 0.72, h * 0.64);
  g.fillStyle = '#7a705a';
  for (let y = 0; y < 14; y++) g.fillRect(w * 0.14, h * (0.12 + y * 0.045), w * 0.72, 1.5);
  g.fillStyle = '#3a342a';
  g.fillRect(w * 0.44, h * 0.3, w * 0.12, h * 0.44);
  for (const x of [0.22, 0.68]) g.fillRect(w * x, h * 0.26, w * 0.1, h * 0.2);
  const r = rng(11);
  for (let i = 0; i < 13; i++) {
    const back = i < 6,
      x = back ? w * (0.225 + i * 0.11) : w * (0.155 + (i - 6) * 0.115),
      y = back ? h * 0.8 : h * 0.92,
      s = (back ? 118 : 104) * r.r(0.9, 1.08) * (h / 280);
    if (i === 9) g.filter = 'blur(2.5px)';
    figure(g, x, y, s, {
      top: r.pick(['#6a645a', '#8a8474', '#4a463e', '#a89e88', '#d8ceb8']),
      legs: r.pick(['#3a362e', '#5a5448']),
      hair: r.pick(['#2a2620', '#6a5a40', '#a89468']),
      skirt: i % 2 === 1,
    });
    g.filter = 'none';
  }
};
/** the page of a visitors' or a night book */
const book =
  (l: string[], c: string, seed: number, px = 18, inks: string[] = [BLUE, INK, '#7a3a8a', '#3a6a4a', PENCIL, RED]) =>
  (g: G, w: number, h: number) => {
    sheet(g, w, h, c, seed, 0.1);
    const n = l.length,
      d = (h - 34) / n;
    l.forEach((t, i) => {
      rule(g, 14, 26 + i * d + d * 0.42, w - 28, 'rgba(60,80,140,.25)', 1);
      write(g, [t], 16, 26 + i * d, 0, px, w - 30, { f: F.mk, c: inks[i % inks.length], tilt: 0.01 });
    });
  };
export const DUTY = [
  'NIGHT CREW, WEEK OF OCT. 20',
  '',
  'Mon   Nurmi, Whitlock',
  'Tue   Nurmi, Whitlock',
  'Wed   Whitlock (Nurmi: back)',
  'Thu   Whitlock (Nurmi: still back)',
  'Fri   LANTERN NIGHT. Nurmi says he is fine',
  'Sat   Hakala',
  'Sun   CLOCKS GO BACK. Somebody works it twice',
  '',
  'Navy: Ochoa, Krug. Every night. Sorry.',
];
export const WATCH = [
  '2000  Took over the watch. Nothing.',
  '2100  Nothing.',
  '2130  Heard a noise. It was Ochoa.',
  '2200  Nothing. Ochoa owes me 4 dollars.',
  '2230  The noise again. NOT Ochoa.',
  '2231  It was the coffee machine.',
  '2300  Nothing.',
];
export const COMMENTS = [
  'Very loud. The Ahlgrens, Escanaba.',
  'Can the fish talk? Toby, 7.',
  '   Yes! Press the button! (Staff)',
  'He did not answer my question. Toby, 7.',
  'My house was where the water is. Nice railing.',
  'The bulb went on! I did it! P. Dunn.',
  'What is behind the door marked SHAFT?',
  '   The shaft. (Staff)',
];
export const FRIDGE = ['Whoever ate my pasty: I KNOW. Nurmi', 'No you don’t.', 'It was very good.'];
// ---------------------------------------------------------------- all of it
export const sheets = (): Sheet[] => [
  ['valley', VALLEY.w, VALLEY.h, valley],
  ['level', 1180, 250, level],
  ['plan', 410, 512, plan],
  ['window', 230, 300, (g, w, h) => months(w, h, g)],
  ['class', 400, 280, photo(thirteen, '#b0a68c')],
  [
    'back',
    400,
    280,
    (g, w, h) => {
      sheet(g, w, h, '#b8976a', 12, 0.22);
      g.strokeStyle = 'rgba(70,45,20,.5)';
      g.lineWidth = 2;
      g.strokeRect(16, 16, w - 32, h - 32);
      g.fillStyle = '#4a4038';
      fit(g, '11', w * 0.5, h * 0.52, 90, 54, F.mk);
    },
  ],
  [
    'crew51',
    360,
    220,
    photo((g, w, h) => {
      g.fillStyle = '#cfc6ae';
      g.fillRect(0, 0, w, h * 0.3);
      g.fillStyle = '#857c68';
      g.fillRect(0, h * 0.28, w, h * 0.5);
      for (let i = 0; i < 9; i++)
        figure(g, w * (0.1 + i * 0.1), h * 0.96, h * 0.62, { top: ['#5a5448', '#6a6458', '#4a463c'][i % 3], legs: '#34302a' });
      /* one of them is not looking at the camera */
      g.fillStyle = '#cfc6ae';
      figure(g, w * 0.72, h * 0.97, h * 0.68, { top: '#e0d8c4', legs: '#4a463c', hair: '#6a5a40' });
      g.fillStyle = '#e8e0cc';
      fit(g, 'She holds! Sept. 1951', w * 0.5, h * 0.12, w * 0.7, 19, F.cp, 700);
    }),
  ],
  [
    'mom',
    200,
    150,
    photo((g, w, h) => {
      const q = g.createLinearGradient(0, 0, 0, h);
      q.addColorStop(0, '#8ac0d8');
      q.addColorStop(0.5, '#e0e8d8');
      q.addColorStop(0.52, '#4a8aa0');
      q.addColorStop(1, '#2f6478');
      g.fillStyle = q;
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#c8a878';
      g.fillRect(0, h * 0.84, w, h);
      figure(g, w * 0.42, h * 1.18, h * 1.0, { skin: '#7a4a30', hair: '#1c1410', top: '#e0b03a', legs: '#c8402c', skirt: true });
      figure(g, w * 0.64, h * 1.12, h * 0.74, { skin: '#7a4a30', hair: '#1c1410', top: '#f0ece0', legs: '#2f4a7a' });
    }, '#8ac0d8'),
  ],
  [
    'dez',
    130,
    170,
    photo((g, w, h) => {
      g.fillStyle = '#6a8aa0';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#e8e0cc';
      g.beginPath();
      g.moveTo(w * 0.12, h);
      g.quadraticCurveTo(w * 0.2, h * 0.7, w * 0.5, h * 0.68);
      g.quadraticCurveTo(w * 0.8, h * 0.7, w * 0.88, h);
      g.fill();
      g.fillStyle = '#7a4a30';
      g.beginPath();
      g.ellipse(w * 0.5, h * 0.45, w * 0.19, h * 0.19, 0, 0, TAU);
      g.fill();
      g.fillRect(w * 0.43, h * 0.58, w * 0.14, h * 0.12);
      g.fillStyle = '#1a1210';
      g.beginPath();
      g.ellipse(w * 0.5, h * 0.33, w * 0.22, h * 0.12, 0, PI, TAU);
      g.fill();
      g.strokeStyle = '#1a1210';
      g.lineWidth = 2.5;
      for (const s of [-1, 1]) {
        g.beginPath();
        g.arc(w * (0.5 + s * 0.085), h * 0.44, w * 0.06, 0, TAU);
        g.stroke();
      }
      g.beginPath();
      g.moveTo(w * 0.44, h * 0.545);
      g.quadraticCurveTo(w * 0.5, h * 0.57, w * 0.56, h * 0.545);
      g.stroke();
    }, '#6a8aa0'),
  ],
  [
    'draw',
    300,
    220,
    (g, w, h) => {
      /* by Dez, the week they moved here. Labelled, because otherwise what is the point */
      sheet(g, w, h, '#f6f0e0', 31, 0.06);
      g.lineCap = 'round';
      g.fillStyle = 'rgba(70,130,190,.55)';
      g.fillRect(14, 74, 108, 120);
      g.strokeStyle = '#3a7ab8';
      g.lineWidth = 3;
      for (let i = 0; i < 5; i++) {
        g.beginPath();
        for (let k = 0; k <= 12; k++) g.lineTo(14 + k * 9, 84 + i * 24 + 4 * Math.sin(k * 1.2 + i));
        g.stroke();
      }
      g.fillStyle = '#a8a89c';
      g.beginPath();
      g.moveTo(124, 52);
      g.lineTo(146, 52);
      g.lineTo(166, 196);
      g.lineTo(124, 196);
      g.fill();
      /* his father, leaning against it */
      g.strokeStyle = '#2a2420';
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(214, 92);
      g.lineTo(206, 144);
      g.lineTo(224, 194);
      g.moveTo(206, 144);
      g.lineTo(198, 194);
      g.moveTo(212, 104);
      g.lineTo(156, 96);
      g.moveTo(212, 112);
      g.lineTo(160, 124);
      g.stroke();
      g.fillStyle = '#7a4a30';
      g.beginPath();
      g.arc(215, 76, 16, 0, TAU);
      g.fill();
      g.fillStyle = '#f0b83a';
      g.beginPath();
      g.arc(215, 70, 18, PI, TAU);
      g.fill();
      write(g, ['WATER', '(a lot)'], 34, 40, 20, 18, 86, { f: F.mk, c: '#2f5a9a' });
      write(g, ['MY DAD', '(to scale)'], 232, 112, 20, 18, 62, { f: F.mk, c: RED });
      g.fillStyle = INK;
      fit(g, 'HOW A DAM WORKS', w / 2, 16, w * 0.8, 18, F.mk);
    },
  ],
  [
    'days',
    420,
    210,
    (g, w, h) => {
      g.fillStyle = '#2f6a4a';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = CREAM;
      g.lineWidth = 5;
      g.strokeRect(9, 9, w - 18, h - 18);
      g.fillStyle = CREAM;
      fit(g, 'THIS PLANT HAS WORKED', w / 2, 36, w * 0.8, 25, F.ov, 800);
      fit(g, 'DAYS WITHOUT AN ACCIDENT', w / 2, h - 58, w * 0.84, 25, F.ov, 800);
      fit(g, 'The best before that was 212.', w / 2, h - 28, w * 0.7, 17, F.cp, 700);
      g.fillStyle = '#f4eede';
      g.fillRect(w / 2 - 62, 56, 124, 76);
      g.fillStyle = INK;
      fit(g, '3', w / 2, 95, 100, 70, F.ov, 800);
    },
  ],
  [
    'gus1',
    230,
    320,
    poster('#e8dcb8', 'GUS SAYS', ['LOOK UP!'], (g, w, h) => {
      gus(g, w * 0.44, h * 0.5, 196);
      g.fillStyle = '#6a5a48';
      g.fillRect(w * 0.7, h * 0.2, 34, 22);
      g.strokeStyle = 'rgba(40,30,20,.6)';
      g.lineWidth = 3;
      for (const q of [0, 14, 28]) {
        g.beginPath();
        g.moveTo(w * 0.72 + q, h * 0.13);
        g.lineTo(w * 0.72 + q, h * 0.18);
        g.stroke();
      }
    }),
  ],
  [
    'gus2',
    230,
    320,
    poster('#cfdccc', 'GUS SAYS', ['WET FLOORS', 'ARE FOR FISH'], (g, w, h) => {
      g.save();
      g.translate(w * 0.5, h * 0.48);
      g.rotate(-1.05);
      gus(g, 0, 0, 180);
      g.restore();
      g.strokeStyle = '#4a7f94';
      g.lineWidth = 5;
      for (let i = 0; i < 2; i++) {
        g.beginPath();
        for (let k = 0; k <= 10; k++) g.lineTo(30 + k * 17, h * 0.7 + i * 12 + 4 * Math.sin(k * 1.6 + i));
        g.stroke();
      }
    }),
  ],
  [
    'gus3',
    230,
    320,
    poster('#e8cdb8', 'GUS SAYS', ['TELL SOMEBODY', 'WHERE YOU ARE'], (g, w, h) => {
      gus(g, w * 0.5, h * 0.47, 176, { wave: false });
    }),
  ],
  [
    'cutout',
    420,
    640,
    (g, w, h) => {
      /* put your face through the hole and be a fish */
      g.clearRect(0, 0, w, h);
      g.fillStyle = '#e8dcb8';
      g.beginPath();
      g.moveTo(20, h);
      g.lineTo(20, 150);
      g.quadraticCurveTo(w / 2, -76, w - 20, 150);
      g.lineTo(w - 20, h);
      g.fill();
      g.strokeStyle = '#2f6a4a';
      g.lineWidth = 10;
      g.stroke();
      g.save();
      g.translate(-6, 30);
      gus(g, w * 0.5, h * 0.5, 470, { face: false });
      g.restore();
      g.fillStyle = RED;
      fit(g, 'BE GUS!', w / 2, h - 34, w * 0.7, 46, F.ov, 800);
      g.globalCompositeOperation = 'destination-out';
      g.beginPath();
      g.arc(w * 0.475, 228, 45, 0, TAU);
      g.fill();
      g.globalCompositeOperation = 'source-over';
      g.strokeStyle = '#1f2a30';
      g.lineWidth = 5;
      g.beginPath();
      g.arc(w * 0.475, 228, 46, 0, TAU);
      g.stroke();
    },
  ],
  ...(
    [
      [
        'WATER COMES IN.',
        ['It has been waiting', 'on the other side', 'for quite some time.'],
        (g: G) => {
          g.fillStyle = '#4a8aa0';
          g.fillRect(0, 26, 150, 100);
          g.fillStyle = '#a8a89c';
          g.beginPath();
          g.moveTo(96, 0);
          g.lineTo(116, 0);
          g.lineTo(150, 126);
          g.lineTo(96, 126);
          g.fill();
          g.fillStyle = '#4a8aa0';
          g.fillRect(90, 96, 60, 14);
        },
      ],
      [
        'WATER GOES ROUND.',
        ['So does the wheel.', 'Nobody here does.', 'Please hold the rail.'],
        (g: G) => {
          g.translate(75, 63);
          for (let i = 0; i < 8; i++) {
            g.rotate(TAU / 8);
            g.fillStyle = i % 2 ? '#4a8aa0' : '#3f6a7a';
            g.beginPath();
            g.moveTo(8, 0);
            g.quadraticCurveTo(38, -26, 58, 4);
            g.quadraticCurveTo(34, 4, 8, 12);
            g.fill();
          }
          g.fillStyle = '#d9a82a';
          g.beginPath();
          g.arc(0, 0, 13, 0, TAU);
          g.fill();
        },
      ],
      [
        'WATER GOES HOME.',
        ['A little warmer.', 'It has seen things.'],
        (g: G) => {
          g.strokeStyle = '#4a8aa0';
          g.lineWidth = 13;
          g.beginPath();
          g.moveTo(0, 26);
          g.bezierCurveTo(60, 20, 40, 76, 90, 74);
          g.bezierCurveTo(120, 72, 126, 104, 150, 110);
          g.stroke();
          g.fillStyle = '#4a6a4a';
          for (const [x, y] of [
            [24, 70],
            [40, 92],
            [106, 34],
            [128, 48],
          ]) {
            g.beginPath();
            g.moveTo(x - 11, y + 16);
            g.lineTo(x, y - 18);
            g.lineTo(x + 11, y + 16);
            g.fill();
          }
        },
      ],
      [
        'TOAST.',
        ['This is what it is for.'],
        (g: G) => {
          g.fillStyle = '#a8b0b0';
          g.beginPath();
          g.roundRect(18, 48, 114, 74, 16);
          g.fill();
          for (const x of [34, 80]) {
            g.fillStyle = '#c88a42';
            g.beginPath();
            g.roundRect(x, 6, 38, 56, 9);
            g.fill();
            g.fillStyle = '#e8b868';
            g.beginPath();
            g.roundRect(x + 5, 11, 28, 48, 6);
            g.fill();
          }
          g.fillStyle = '#8a9494';
          g.beginPath();
          g.roundRect(18, 56, 114, 66, 14);
          g.fill();
        },
      ],
    ] as [string, string[], (g: G) => void][]
  ).map(([t, l, art], i): Sheet => [
    'read' + i,
    400,
    190,
    (g, w, h) => {
      g.fillStyle = '#e8e0c8';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#2f6a4a';
      g.fillRect(0, 0, w, 40);
      g.beginPath();
      g.arc(30, 20, 14, 0, TAU);
      g.fillStyle = '#f0b83a';
      g.fill();
      g.fillStyle = INK;
      fit(g, String(i + 1), 30, 21, 20, 20, F.ov, 800);
      g.save();
      g.fillStyle = CREAM;
      fit(g, t, 56, 21, w - 80, 23, F.ov, 800, 'left');
      g.restore();
      write(g, l, 186, 78, 29, 20, w - 200, { f: F.ov, wt: 600, c: INK });
      g.save();
      g.translate(18, 54);
      art(g);
      g.restore();
    },
  ]),
  ['press', 260, 70, plate('PRESS FOR GUS', '#b03424')],
  ['turn', 260, 70, plate('TURN ME', '#b03424', CREAM, 'one child, one bulb')],
  ['valleyx', 330, 60, plate('The Marrow Valley, today', '#2f6a4a')],
  ['comments', 300, 230, book(COMMENTS, '#f2ead4', 61, 17)],
  ['watch', 300, 210, book(WATCH, '#efe6d0', 62, 17, [BLUE])],
  [
    'duty',
    330,
    270,
    (g, w, h) => {
      sheet(g, w, h, '#f0e8d4', 63, 0.1);
      write(g, DUTY, 18, 28, 21, 17, w - 34, { f: F.cp, wt: 700, c: INK });
    },
  ],
  [
    'potluck',
    240,
    230,
    hand(
      ['POTLUCK FRIDAY', '', 'Nurmi: beans', 'Hakala: beans', 'Ochoa: beans', 'Dr. V: (no answer)', 'Whitlock: RIBS.', '   Bless you, Marcus'],
      '#f0e08a',
      64,
      18,
      BLUE,
    ),
  ],
  ['glove', 200, 150, hand(['LOST:', 'one left glove', 'FOUND:', 'one left glove', '(not that one)'], '#d8e4d0', 65, 18)],
  ['boat', 180, 120, hand(['FOR SALE: boat', 'Floats.', '$40. Hakala'], '#ecd8c8', 66, 19, RED)],
  ['swim', 260, 130, typed(['NO SWIMMING', 'IN THE TAILRACE', '', 'Krug.'], 19, '#f4eede', { ink: RED })],
  ['nap', 230, 100, hand(['Nobody is here.', 'Nobody has a pillow.'], '#f0e8d4', 67, 19)],
  ['fn0', 200, 90, hand([FRIDGE[0].slice(0, 23), FRIDGE[0].slice(24)], '#f4eede', 68, 18, RED)],
  ['fn1', 130, 60, hand([FRIDGE[1]], '#f0e08a', 69, 18)],
  ['fn2', 150, 60, hand([FRIDGE[2]], '#d8e4d0', 70, 18, '#7a3a8a')],
  ['coffee', 230, 110, typed(['COFFEE 5c', '', 'The honor system', 'is not working.'], 17, '#f4eede')],
  [
    'score',
    230,
    280,
    (g, w, h) => {
      sheet(g, w, h, '#f4eede', 71, 0.08);
      write(g, ['OCHOA', 'KRUG'], 0, 0, 0, 1, 1);
      g.fillStyle = INK;
      fit(g, 'OCHOA', w * 0.27, 22, 90, 21, F.mk);
      fit(g, 'KRUG', w * 0.75, 22, 90, 21, F.mk);
      rule(g, 12, 38, w - 24, INK, 2.4);
      g.beginPath();
      g.moveTo(w / 2, 12);
      g.lineTo(w / 2, h - 14);
      g.stroke();
      g.strokeStyle = BLUE;
      g.lineWidth = 2.6;
      for (const [x0, n] of [
        [16, 34],
        [w / 2 + 14, 33],
      ])
        for (let i = 0; i < n; i++) {
          const f = Math.floor(i / 5),
            x = x0 + (f % 2) * 46,
            y = 50 + Math.floor(f / 2) * 51;
          g.beginPath();
          if (i % 5 === 4) {
            g.moveTo(x - 4, y + 34);
            g.lineTo(x + 32, y + 6);
          } else {
            g.moveTo(x + (i % 5) * 8, y);
            g.lineTo(x + (i % 5) * 8 + 2, y + 38);
          }
          g.stroke();
        }
    },
  ],
  [
    'dart',
    256,
    256,
    (g, w) => {
      g.fillStyle = '#c0a070';
      g.fillRect(0, 0, w, w);
      const c = ['#2a2620', '#e8dcc0', '#b03424', '#e8dcc0', '#2f6a4a', '#e8dcc0', '#b03424'];
      for (let i = 0; i < 7; i++) {
        g.fillStyle = c[i];
        g.beginPath();
        g.arc(w / 2, w / 2, (w / 2 - 4) * (1 - i * 0.142), 0, TAU);
        g.fill();
      }
      g.fillStyle = CREAM;
      fit(g, 'MON', w / 2, w / 2 + 1, 34, 14, F.ov, 800);
      g.fillStyle = 'rgba(0,0,0,.6)';
      const r = rng(8);
      for (let i = 0; i < 40; i++) {
        g.beginPath();
        g.arc(r() * w, r() * w, 1.6, 0, 7);
        g.fill();
      }
    },
  ],
  ['thirteen', 200, 80, hand(['1310. Leave it', 'where it is.'], '#f0e08a', 72, 18, RED)],
  [
    'spines',
    1180,
    150,
    (g, w, h) => {
      /* thirty-five desk diaries, all the same make */
      const d = w / 35;
      for (let i = 0; i < 35; i++) {
        const x = i * d,
          c = ['#5a2a24', '#4f2620', '#63322a'][i % 3];
        g.fillStyle = c;
        g.fillRect(x, 0, d, h);
        const q = g.createLinearGradient(x, 0, x + d, 0);
        q.addColorStop(0, 'rgba(0,0,0,.45)');
        q.addColorStop(0.3, 'rgba(255,230,200,.16)');
        q.addColorStop(1, 'rgba(0,0,0,.5)');
        g.fillStyle = q;
        g.fillRect(x, 0, d, h);
        g.fillStyle = '#d8b46a';
        g.fillRect(x + 3, 16, d - 6, 3);
        g.fillRect(x + 3, h - 20, d - 6, 3);
        g.save();
        g.translate(x + d / 2, h / 2);
        g.rotate(-PI / 2);
        fit(g, String(1951 + i), 0, 1, 80, 23, F.cap);
        g.restore();
      }
    },
  ],
  [
    'diary',
    300,
    210,
    (g, w, h) => {
      sheet(g, w, h, '#f2ecd8', 73, 0.08);
      g.fillStyle = INK;
      fit(g, 'October 1986', w / 2, 18, 160, 17, F.cap);
      write(
        g,
        ['Mon  Level normal. Soup.', 'Tue  Level normal. Soup.', 'Wed  Level normal. Soup.', 'Thu  ', 'Fri', 'Sat', 'Sun  One hour.'],
        18,
        48,
        23,
        17,
        w - 34,
        { f: F.mk, c: BLUE },
      );
      for (let i = 0; i < 7; i++) rule(g, 14, 58 + i * 23, w - 28, 'rgba(60,80,140,.25)', 1);
    },
  ],
  ['off', 230, 80, typed(['DO NOT SWITCH OFF', 'EVER. C.V.'], 18, '#f4eede', { ink: RED })],
  ['here', 150, 46, plate('HERE', '#2a2a26')],
  ['wash', 190, 46, plate('WASHINGTON', '#2a2a26')],
  ['notnow', 170, 60, hand(['Not now. C.V.'], '#f4eede', 74, 22, BLUE)],
  ['sCrew', 250, 74, plate('CREW')],
  ['sCtl', 250, 74, plate('CONTROL', NAVY, CREAM, 'Whitlock. Knock, he is reading.')],
  ['sVale', 250, 74, plate('Dr. C. VALE', '#b8924a', '#2a2010', 'Acoustics')],
  ['sMess', 250, 74, plate('MESS', NAVY, CREAM, 'It is. Clean it.')],
  ['sVis', 300, 74, plate('VISITORS THIS WAY', '#2f6a4a')],
  ['sHall', 300, 74, plate('TURBINE HALL', '#d9a82a', '#1c1a16', 'take the stairs')],
  ['sMop', 200, 60, plate('MOPS')],
  ['sLift', 420, 74, plate('SHAFT', '#b03424', CREAM, 'Authorized persons only. If you have to ask, no.')],
  ['sPlant', 300, 64, plate('MARROW DAM', NAVY, CREAM, 'U.S. Naval Acoustic Station')],
  [
    'shut',
    300,
    110,
    (g, w, h) => {
      sheet(g, w, h, '#f4eede', 81, 0.12);
      write(g, ['THIS DOOR IS', 'KEPT SHUT.'], w / 2, 26, 27, 24, w - 24, { f: F.cp, wt: 700, c: RED, al: 'center' });
      write(g, ['since when?'], w * 0.62, 90, 0, 20, 110, { f: F.mk, c: BLUE, tilt: 0.1 });
    },
  ],
  [
    'phone',
    200,
    170,
    (g, w, h) => {
      sheet(g, w, h, '#efe6cf', 82, 0.12);
      write(g, ['1  Crest', '2  Hall', '3  Mess', '4  Vale'], 14, 26, 27, 20, w - 24, { f: F.cp, wt: 700, c: INK });
      write(g, ['(never picks up)'], 14, 136, 0, 18, w - 24, { f: F.mk, c: RED, tilt: 0.04 });
    },
  ],
  /* five cards for somebody who is about to lose, and the backs of everybody else's */
  ...(
    [
      ['4', 0],
      ['7', 1],
      ['7', 2],
      ['9', 3],
      ['J', 0],
    ] as [string, number][]
  ).map(([t, k], i): Sheet => [
    'c' + i,
    64,
    98,
    (g, w, h) => {
      g.fillStyle = '#f6f0e0';
      g.fillRect(0, 0, w, h);
      const c = k % 2 ? '#b03424' : '#23211d',
        pip = (x: number, y: number, s: number) => {
          g.save();
          g.translate(x, y);
          g.scale(s, s);
          g.fillStyle = c;
          g.beginPath();
          if (k === 3) {
            g.moveTo(0, -10);
            g.lineTo(8, 0);
            g.lineTo(0, 10);
            g.lineTo(-8, 0);
          } else if (k === 1) {
            g.moveTo(0, 10);
            g.bezierCurveTo(-16, -2, -8, -14, 0, -5);
            g.bezierCurveTo(8, -14, 16, -2, 0, 10);
          } else if (k === 2) {
            for (const [a, b] of [
              [0, -5],
              [-5, 2],
              [5, 2],
            ]) {
              g.moveTo(a + 5, b);
              g.arc(a, b, 5, 0, TAU);
            }
            g.rect(-1.5, 2, 3, 9);
          } else {
            g.moveTo(0, -10);
            g.bezierCurveTo(16, 2, 8, 12, 0, 4);
            g.bezierCurveTo(-8, 12, -16, 2, 0, -10);
            g.rect(-1.5, 3, 3, 8);
          }
          g.fill();
          g.restore();
        };
      g.fillStyle = c;
      fit(g, t, 12, 15, 18, 20, F.cp, 700);
      pip(12, 33, 0.62);
      pip(w / 2, h / 2, 1.5);
      g.fillStyle = c;
      fit(g, t, w - 12, h - 13, 18, 20, F.cp, 700);
    },
  ]),
  [
    'cb',
    64,
    98,
    (g, w, h) => {
      g.fillStyle = '#f6f0e0';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#2f5a7a';
      g.fillRect(5, 5, w - 10, h - 10);
      g.strokeStyle = 'rgba(246,240,224,.7)';
      g.lineWidth = 1.5;
      for (let i = -10; i < 16; i++) {
        g.beginPath();
        g.moveTo(5, i * 10);
        g.lineTo(w - 5, i * 10 + 54);
        g.moveTo(w - 5, i * 10);
        g.lineTo(5, i * 10 + 54);
        g.stroke();
      }
      g.fillStyle = '#f6f0e0';
      g.fillRect(0, 0, w, 5);
      g.fillRect(0, h - 5, w, 5);
    },
  ],
  [
    'soup',
    120,
    70,
    (g, w, h) => {
      g.fillStyle = '#b03424';
      g.fillRect(0, 0, w, h);
      g.fillStyle = CREAM;
      g.fillRect(0, h * 0.24, w, h * 0.5);
      g.fillStyle = INK;
      fit(g, 'PEA SOUP', w / 2, h * 0.42, w * 0.86, 20, F.ov, 800);
      fit(g, 'with peas', w / 2, h * 0.63, w * 0.7, 12, F.cp, 700);
    },
  ],
  [
    'cross',
    150,
    170,
    (g, w, h) => {
      sheet(g, w, h, '#e4dcc8', 83, 0.1);
      const r = rng(6),
        n = 9,
        s = (w - 24) / n;
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          g.fillStyle = r() < 0.2 ? '#23211d' : '#f6f0e0';
          g.fillRect(12 + x * s, 12 + y * s, s - 1, s - 1);
          if (g.fillStyle === '#f6f0e0' && r() < 0.45) {
            g.fillStyle = BLUE;
            fit(g, String.fromCharCode(65 + r.i(0, 25)), 12 + (x + 0.5) * s, 13 + (y + 0.5) * s, s, s * 0.8, F.mk);
          }
        }
      g.fillStyle = PENCIL;
      fit(g, '14 across: “quiet”?', w / 2, h - 16, w - 20, 15, F.mk);
    },
  ],
  ['worst', 230, 80, hand(['Ochoa was here.', 'WHY? Krug'], '#8b887c', 84, 22, '#2a2822')],
  [
    'hallbook',
    300,
    210,
    (g, w, h) => {
      sheet(g, w, h, '#efe6d0', 86, 0.1);
      write(
        g,
        [
          '2200  Betty 60.0',
          '      Doris 60.0',
          '      Ruth 60.0 (whistling)',
          '      Gladys: resting.',
          '2300  The same.',
          '      Went for one coffee.',
        ],
        16,
        28,
        29,
        19,
        w - 28,
        { f: F.mk, c: BLUE, tilt: 0.01 },
      );
      for (let i = 0; i < 6; i++) rule(g, 14, 40 + i * 29, w - 28, 'rgba(60,80,140,.25)', 1);
    },
  ],
  ['wrench', 330, 80, hand(['Whoever has the big one:', 'HOW?'], '#f4eede', 87, 24, RED)],
  ['runner', 330, 110, plate('RUTH, 1951 to 1974', '#b8924a', '#2a2010', 'She has a new one now.')],
  ['asleep', 300, 90, hand(['Resting. DO NOT WAKE.', 'Thank you. The Management'], '#f0e6cc', 88, 23)],
  [
    'medal',
    400,
    400,
    (g, w) => {
      /* set into the floor by people who were sure of themselves */
      const c = w / 2;
      g.clearRect(0, 0, w, w);
      const ring = (r: number, col: string) => {
        g.fillStyle = col;
        g.beginPath();
        g.arc(c, c, r, 0, TAU);
        g.fill();
      };
      ring(198, '#c8a04a');
      ring(188, '#3f5f5a');
      ring(140, '#c8a04a');
      ring(134, '#8a9a8c');
      g.save();
      g.translate(c, c + 4);
      g.rotate(0.5);
      gus(g, 0, 0, 215, { wave: false });
      g.restore();
      g.fillStyle = '#e8d4a0';
      const t = 'MARROW DAM  *  1951  *  THE LIGHT STAYS ON  *  ';
      for (let i = 0; i < t.length; i++) {
        g.save();
        g.translate(c, c);
        g.rotate((i / t.length) * TAU);
        g.fillStyle = '#e8d4a0';
        fit(g, t[i], 0, -164, 30, 30, F.ov, 800);
        g.restore();
      }
    },
  ],
  ['fuse', 210, 60, typed(['SPARE LAMPS. ONE OF EACH.'], 16, '#f4eede')],
  ['lost', 210, 70, hand(['LOST AND FOUND', '(mostly lost)'], '#f0e6cc', 85, 20)],
  [
    'visitor',
    150,
    38,
    (g, w, h) => {
      g.fillStyle = '#ece4cc';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#22201c';
      fit(g, 'VISITOR', w / 2, h * 0.76, w - 18, 27, F.mk, 400, 'center');
    },
  ],
  ['hats', 260, 74, plate('PLEASE WEAR A HAT', '#c8a04a', '#23180e', 'Nothing has ever fallen. It must be the hats.')],
  ['bench', 260, 64, plate('WARM BENCH', '#2f6a4a', CREAM, 'cooling water, 110 degrees')],
  [
    'lake',
    420,
    110,
    (g, w, h) => {
      g.clearRect(0, 0, w, h);
      g.fillStyle = '#e8f0e8';
      fit(g, 'BOTTOM OF THE LAKE', w * 0.5, 30, w * 0.94, 38, F.ov, 800);
      fit(g, 'Breathe normally.  E.H.', w * 0.52, 82, w * 0.7, 26, F.mk);
    },
  ],
  ...UNITS.map((n, i): Sheet => [
    'unit' + i,
    300,
    120,
    (g, w, h) => {
      const q = g.createLinearGradient(0, 0, w, h);
      q.addColorStop(0, '#b8924a');
      q.addColorStop(0.5, '#e4c684');
      q.addColorStop(1, '#a07a34');
      g.fillStyle = q;
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#2a2010';
      fit(g, 'UNIT ' + (i + 1), w / 2, 24, w * 0.6, 22, F.ov, 800);
      fit(g, n, w / 2, 70, w * 0.8, 50, F.ov, 800);
      fit(g, i === 3 ? 'is having a rest' : '9000 kilowatts', w / 2, 104, w * 0.7, 16, F.cp, 700);
    },
  ]),
  ...LOCKERS.map((n, i): Sheet => ['lk' + i, 150, 36, n ? typed([n], 18) : (g, w, h) => sheet(g, w, h, '#ece4d0', 9)]),
  ['tape', 170, 40, hand(['Whitlock'], '#e4d8b4', 75, 24)],
  ['tag', 150, 90, hand(['To Lorraine', 'from Marcus', 'and'], '#f4eede', 76, 19, BLUE)],
  [
    'timecard',
    90,
    190,
    (g, w, h) => {
      sheet(g, w, h, '#e8d8b0', 77, 0.05);
      g.fillStyle = RED;
      g.fillRect(0, 0, w, 20);
      for (let i = 0; i < 12; i++) rule(g, 8, 44 + i * 11.5, w - 16, 'rgba(60,60,60,.4)', 1);
      write(g, ['20:01', '20:00', '20:03'], 14, 50, 11.5, 11, 40, { f: F.cp, wt: 700, c: BLUE });
    },
  ],
  [
    'valecard',
    90,
    190,
    (g, w, h) => {
      sheet(g, w, h, '#d8c088', 78, 0.3);
      g.fillStyle = RED;
      g.fillRect(0, 0, w, 20);
      g.fillStyle = INK;
      fit(g, 'C. VALE', w / 2, 34, w - 14, 15, F.cp, 700);
      write(g, ['IN', '10-25-51', 'OUT'], 12, 62, 24, 14, w - 20, { f: F.cp, wt: 700, c: BLUE });
      rule(g, 12, 134, w - 24, 'rgba(60,60,60,.6)', 1.5);
    },
  ],
  [
    'depth',
    300,
    170,
    (g, w, h) => {
      /* over the lift. The last floor has no name */
      g.fillStyle = '#c8a45a';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#f0e6cc';
      g.beginPath();
      g.arc(w / 2, h - 14, 136, PI, TAU);
      g.fill();
      g.strokeStyle = INK;
      g.lineWidth = 3;
      g.stroke();
      ['ROAD', 'HERE', 'HALL', 'LAKE', ''].forEach((t, i) => {
        const a = PI + (PI * (i + 0.5)) / 5;
        g.save();
        g.translate(w / 2 + Math.cos(a) * 98, h - 14 + Math.sin(a) * 98);
        g.rotate(a + PI / 2);
        g.fillStyle = INK;
        if (t) fit(g, t, 0, 0, 62, 20, F.ov, 800);
        else {
          g.fillStyle = 'rgba(90,70,40,.5)';
          g.fillRect(-24, -9, 48, 18);
        }
        g.restore();
      });
    },
  ],
];

/** how long it took until something answered, every October. It gets shorter */
export const WAITED = Array.from({ length: 35 }, (_, i) => Math.max(1, Math.round(552 * Math.exp(-0.1857 * i) * (1 + 0.05 * Math.sin(i * 7.3)))));
const span = (t: number) => (t >= 60 ? `${Math.floor(t / 60)} min ${t % 60} s` : `${t} s`);
/** the way to the bell */
export const shaftSheets = (): Sheet[] => [
  [
    'answer',
    420,
    210,
    (g, w, h) => {
      g.fillStyle = '#23405a';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = CREAM;
      g.lineWidth = 5;
      g.strokeRect(9, 9, w - 18, h - 18);
      g.fillStyle = CREAM;
      fit(g, 'IT HAS BEEN', w / 2, 36, w * 0.8, 25, F.ov, 800);
      fit(g, 'DAYS SINCE IT ANSWERED', w / 2, h - 58, w * 0.84, 25, F.ov, 800);
      fit(g, 'Before that, 358.', w / 2, h - 28, w * 0.7, 17, F.cp, 700);
      g.fillStyle = '#f4eede';
      g.fillRect(w / 2 - 62, 56, 124, 76);
      g.fillStyle = INK;
      fit(g, '3', w / 2, 95, 100, 70, F.ov, 800);
    },
  ],
  ['felt', 330, 84, plate('FELT SOLES ONLY', '#f0e6cc', '#23281f', 'beyond this line')],
  ['whistle', 260, 74, plate('NO WHISTLING', '#f0e6cc', '#b03424')],
  ['strike', 200, 60, plate('STRIKE', '#1c211c', '#e8dcc0')],
  ['heard', 240, 34, plate('HEARD', '#1c211c', '#e8dcc0')],
  ['once', 150, 58, hand(['ONCE.'], '#e8dcb4', 130, 30, INK)],
  ['forks', 260, 60, typed(['PUT THEM BACK IN ORDER. C.V.'], 16, '#f4eede')],
  ['next', 90, 60, hand(['1986'], 'rgba(0,0,0,0)', 90, 26, PENCIL)],
  [
    'count',
    300,
    210,
    (g, w, h) => {
      sheet(g, w, h, '#f0e6cc', 91, 0.12);
      for (let i = 0; i < 35; i++) {
        const f = Math.floor(i / 5),
          x = 24 + (f % 4) * 66,
          y = 34 + Math.floor(f / 4) * 58;
        g.strokeStyle = BLUE;
        g.lineWidth = 2.6;
        g.beginPath();
        if (i % 5 === 4) {
          g.moveTo(x - 6, y + 34);
          g.lineTo(x + 40, y + 6);
        } else {
          g.moveTo(x + (i % 5) * 10, y);
          g.lineTo(x + (i % 5) * 10 - 2, y + 38);
        }
        g.stroke();
      }
      g.fillStyle = PENCIL;
      fit(g, 'and?', w - 62, h - 30, 70, 24, F.mk);
    },
  ],
  ...WAITED.map((t, i): Sheet => [
    'y' + (1951 + i),
    128,
    72,
    (g, w, h) => {
      const q = g.createLinearGradient(0, 0, w, h);
      q.addColorStop(0, '#a88444');
      q.addColorStop(0.5, '#dcbc7a');
      q.addColorStop(1, '#94702f');
      g.fillStyle = q;
      g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(50,32,10,.55)';
      g.lineWidth = 2;
      g.strokeRect(4, 4, w - 8, h - 8);
      g.fillStyle = '#2f2010';
      for (const x of [10, w - 10]) {
        g.beginPath();
        g.arc(x, h / 2, 2.6, 0, TAU);
        g.fill();
      }
      fit(g, String(1951 + i), w / 2, 28, w * 0.7, 32, F.ov, 800);
      fit(g, span(t), w / 2, 55, w * 0.74, 16, F.cp, 700);
    },
  ]),
];
