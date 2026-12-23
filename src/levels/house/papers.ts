// Everything on paper in the Makis' house: one sheet, one draw call. Who wrote it is in how it is written: Ray prints, Linnea has a nurse's pen,
// June uses a marker and labels everything, Toby presses so hard that it comes out on the back.
import { PI, rng, TAU } from '../../core/util';
import { F, fit, missing } from '../../kit/signs';
import { box, crayon, G, ground, hand, pin, print, ring, sheet, Sheet, stroke, tape, typed, view } from '../../kit/paper';
import { calendar, dayBox } from '../../kit/current';
import { mottled } from '../../kit/photo';
/** the night she did not come home was a Thursday, the 25th of October 1984. That was night one */
export const night1 = (d: number) => 706 + d;
/** the calendar from the feed store, as big as it is on the sheet. Ray does not cross the days off, he writes a number into each */
const CW = 360,
  CH = 480;
/** one of Toby's came out on a Saturday, and he drew it where it happened */
const tooth = (g: G, x: number, y: number, s: number) => {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.beginPath();
  g.moveTo(-0.46, -0.36);
  g.bezierCurveTo(-0.3, -0.62, -0.1, -0.4, 0, -0.42);
  g.bezierCurveTo(0.1, -0.4, 0.32, -0.62, 0.46, -0.34);
  g.bezierCurveTo(0.56, 0, 0.36, 0.1, 0.32, 0.5);
  g.bezierCurveTo(0.24, 0.62, 0.16, 0.12, 0, 0.12);
  g.bezierCurveTo(-0.16, 0.12, -0.2, 0.64, -0.3, 0.5);
  g.bezierCurveTo(-0.36, 0.1, -0.56, 0, -0.46, -0.36);
  g.closePath();
  g.fillStyle = '#fffdf4';
  g.fill();
  g.strokeStyle = '#2f5aa0';
  g.lineWidth = 0.085;
  g.lineJoin = 'round';
  g.stroke();
  g.beginPath();
  g.arc(0, -0.16, 0.15, 0.4, PI - 0.4);
  g.stroke();
  for (const k of [-0.14, 0.14]) {
    g.beginPath();
    g.arc(k, -0.22, 0.035, 0, TAU);
    g.stroke();
  }
  g.restore();
};
const counted = (g: G, w: number, h: number, from: number, to: number) => {
  calendar(g, w, h, 'mon', { 24: '' });
  const at = (n: number) => dayBox(n).map((v, i) => v * (i % 2 ? h : w));
  /* what the calendar has crossed off is printed anew: nobody in this house crosses anything off */
  for (let n = 1; n < 20; n++) {
    const [x, y, a, b] = at(n);
    box(g, x, y, a, b, '#f0e8d4');
    box(g, x, y, a, b, 'rgba(35,29,22,.35)', Math.max(0.6, w * 0.0024));
    if (n === 11) {
      tooth(g, x + a * 0.31, y + b * 0.4, b * 0.66);
      continue;
    }
    g.fillStyle = (n + 2) % 7 ? '#231d16' : '#a83a2c';
    g.textBaseline = 'middle';
    fit(g, String(n), x + a * 0.3, y + b * 0.36, a * 0.5, b * 0.52, F.ov, 700);
    g.textBaseline = 'alphabetic';
  }
  for (let n = from; n <= to; n++) {
    const [x, y, a, b] = at(n);
    hand(g, String(night1(n)), x + a * 0.94, y + b * 0.9, b * 0.5, { k: 'pencil', align: 'right', seed: n });
  }
  /* two things that are not his number */
  const [x, y, a, b] = at(24);
  hand(g, 'lanterns!', x + a * 0.97, y + b * 0.34, b * 0.28, { k: 'marker', align: 'right', col: '#c8502f', max: a * 0.54 });
  const [x2, y2, a2, b2] = at(26);
  hand(g, '-1 HR', x2 + a2 * 0.97, y2 + b2 * 0.34, b2 * 0.27, { k: 'caps', align: 'right', max: a2 * 0.5, seed: 4 });
};
/** the family's faces come from photo.ts; until they are developed these places show a mount */
const mount = (g: G, w: number, h: number) => {
  mottled(g, w, h, '#6f8a94');
};
const FAMS = [1980, 1981, 1982, 1983, 1984, 1985, 1986];
/**
 * The eight keys that June learned on, G G# A B C D E G, and the tune: 1 to 8, 0 is a beat held, bars of three. It is the bell ringer's waltz
 * (`elias` in core/songs/marrow.ts), the first eight bars of it. Nobody in the house has ever known whose it is
 */
export const TUNE = [3, 0, 7, 6, 0, 4, 5, 0, 6, 4, 0, 0, 5, 0, 4, 3, 0, 5, 4, 0, 2, 5, 0, 0];
/** the middle, the right one. Linnea never had it: whoever hummed it to her always fell asleep there. Wren wrote it in on the Thursday */
export const MIDDLE = [8, 0, 7, 5, 0, 7, 6, 0, 4, 1, 0, 0, 3, 0, 5, 7, 0, 6, 4, 0, 0, 7, 0, 0];
/** how high each of the eight sits on the staff, in half steps of the lines from the bottom one */
const STAFF = [2, 2, 3, 4, 5, 6, 7, 9];
function staff(g: G, x: number, y: number, w: number, s: number) {
  g.strokeStyle = 'rgba(60,52,44,.75)';
  g.lineWidth = 1;
  for (let i = 0; i < 5; i++) {
    g.beginPath();
    g.moveTo(x, y + i * s);
    g.lineTo(x + w, y + i * s);
    g.stroke();
  }
}
/** a line of the waltz: notes in pencil, and June's numbers under them */
function bars(g: G, t: number[], x: number, y: number, w: number, s: number, col: string, num: string) {
  staff(g, x, y, w, s);
  const n = t.length,
    st = (w - 16) / n;
  g.lineCap = 'round';
  t.forEach((k, i) => {
    const px = x + 12 + i * st;
    if (i % 3 === 0 && i) {
      g.strokeStyle = 'rgba(60,52,44,.75)';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(px - st * 0.45, y);
      g.lineTo(px - st * 0.45, y + s * 4);
      g.stroke();
    }
    if (!k) return;
    const py = y + s * 4 - (STAFF[k - 1] * s) / 2,
      long = t[i + 1] === 0;
    g.save();
    g.translate(px, py);
    g.rotate(-0.35);
    g.beginPath();
    g.ellipse(0, 0, s * 0.62, s * 0.44, 0, 0, TAU);
    g.strokeStyle = g.fillStyle = col;
    g.lineWidth = 1.5;
    if (long) g.stroke();
    else g.fill();
    g.restore();
    g.strokeStyle = col;
    g.lineWidth = 1.3;
    if (k === 2) hand(g, '#', px - s * 0.75, py + s * 0.55, s * 1.7, { k: 'pencil', align: 'right', col });
    g.beginPath();
    const up = STAFF[k - 1] < 5;
    g.moveTo(px + (up ? s * 0.55 : -s * 0.55), py);
    g.lineTo(px + (up ? s * 0.55 : -s * 0.55), py + (up ? -s * 3 : s * 3));
    g.stroke();
    if (num) hand(g, String(k), px, y + s * 7.1, s * 1.5, { k: 'marker', align: 'center', col: num, seed: i + 5 });
  });
  g.strokeStyle = 'rgba(60,52,44,.8)';
  g.beginPath();
  g.moveTo(x + w, y);
  g.lineTo(x + w, y + s * 4);
  g.stroke();
}
function waltz(g: G, w: number, h: number, whole: boolean) {
  ground(g, w, h, '#efe5cb', { seed: 4 });
  hand(g, 'Waltz', w / 2, 24, 19, { k: 'pencil', align: 'center' });
  hand(g, '(room 9, nights)', w - 16, 24, 10, { k: 'pencil', align: 'right' });
  hand(g, 'not so fast, R. is counting', 16, 43, 10.5, { k: 'pencil' });
  bars(g, TUNE.slice(0, 12), 14, 58, w - 28, 6.4, '#4c4a46', '#3f7f86');
  bars(g, TUNE.slice(12), 14, 122, w - 28, 6.4, '#4c4a46', '#3f7f86');
  if (whole) {
    /* a round school hand, thirty-five years older than the paper */
    bars(g, MIDDLE.slice(0, 12), 14, 186, w - 28, 6.4, '#28407a', '#28407a');
    bars(g, MIDDLE.slice(12), 14, 250, w - 28, 6.4, '#28407a', '#28407a');
    hand(g, 'It goes up here. Da always', 20, h - 18, 11, { k: 'pen', col: '#28407a' });
    hand(g, 'said people forget that.', 20, h - 5, 11, { k: 'pen', col: '#28407a' });
  } else {
    staff(g, 14, 186, w - 28, 6.4);
    bars(g, MIDDLE.slice(0, 6), 14, 186, (w - 28) * 0.46, 6.4, '#4c4a46', '#3f7f86');
    hand(g, 'he always falls', w * 0.54, 199, 12, { k: 'pencil' });
    hand(g, 'asleep here', w * 0.56, 213, 12, { k: 'pencil' });
    staff(g, 14, 250, w - 28, 6.4);
    hand(g, '?', w * 0.5, 274, 24, { k: 'pencil', align: 'center' });
  }
}
/** a crayon person: x is the middle, y the ground */
function man(
  g: G,
  x: number,
  y: number,
  h: number,
  top: string,
  leg: string,
  hair: string,
  o: { smile?: number; hat?: string; long?: boolean } = {},
) {
  const r = h * 0.15;
  for (const s of [-1, 1])
    stroke(
      g,
      [
        [x + s * h * 0.06, y - h * 0.4],
        [x + s * h * 0.08, y],
      ],
      h * 0.075,
      leg,
      { seed: x + s },
    );
  crayon(g, x - h * 0.14, y - h * 0.68, h * 0.28, h * 0.34, top, { a: 1.2, lw: h * 0.05, n: 9 });
  for (const s of [-1, 1])
    stroke(
      g,
      [
        [x + s * h * 0.12, y - h * 0.62],
        [x + s * h * 0.27, y - h * 0.45],
      ],
      h * 0.05,
      top,
      { seed: x * 2 + s },
    );
  g.fillStyle = '#efc6a0';
  g.beginPath();
  g.arc(x, y - h * 0.84, r, 0, TAU);
  g.fill();
  g.strokeStyle = '#7a4a30';
  g.lineWidth = 1.2;
  g.stroke();
  crayon(g, x - r * 1.1, y - h * 1.02, r * 2.2, r * (o.long ? 0.9 : 0.75), hair, { a: 0.2, lw: h * 0.045, n: 5 });
  if (o.long) for (const s of [-1, 1]) crayon(g, x + s * r * 1.05 - r * 0.25, y - h * 0.95, r * 0.5, r * 1.9, hair, { a: 1.5, lw: h * 0.04, n: 3 });
  if (o.hat) crayon(g, x - r * 1.05, y - h * 1.04, r * 2.1, r * 0.8, o.hat, { a: 0.1, lw: h * 0.05, n: 5 });
  g.fillStyle = '#241c16';
  for (const s of [-1, 1]) {
    g.beginPath();
    g.arc(x + s * r * 0.38, y - h * 0.86, h * 0.014 + 0.6, 0, TAU);
    g.fill();
  }
  g.strokeStyle = '#a03a28';
  g.lineWidth = 1.5;
  g.beginPath();
  g.arc(x, y - h * 0.83, r * 0.5, 0.35, PI - 0.35);
  g.stroke();
}
const lampPost = (g: G, x: number, y: number, h: number, n: string, on = true) => {
  stroke(
    g,
    [
      [x, y],
      [x + 1, y - h],
      [x + h * 0.18, y - h * 1.08],
    ],
    2.4,
    '#3a3a44',
    { seed: x },
  );
  if (on) crayon(g, x + h * 0.06, y - h * 1.16, h * 0.3, h * 0.24, '#f0b428', { a: 0.4, lw: 3.4, n: 6 });
  hand(g, n, x - 3, y + 13, 11, { k: 'child', align: 'center', col: '#8a2f24' });
};
/** what is stuck to a cassette: a colour, a title in marker, a few lines nobody else can read */
const INLAYS: [string, string, string][] = [
  ['#d9682b', 'Rain, all kinds', 'roof / tent / Moose'],
  ['#3f7f86', 'Doors of Marrow', 'side B: Doors, slower'],
  ['#e8b84a', 'Loons 1-31', '14 is Dez'],
  ['#8a3a44', 'Quiet, vol. 2', 'school, Sunday, 6:10 am'],
  ['#4a5a7a', 'Toby being quiet', '(9 seconds)'],
  ['#5a7a4a', 'The dam', 'nobody else hears it'],
];
/** the sounds on June's map: x, y in shares, colour of the pin, what is on the tape */
const SOUNDS: [number, number, string, string, number][] = [
  [0.09, 0.2, '#c8402c', 'it hums. listen!', 1],
  [0.29, 0.2, '#3f7f86', 'halyard, windy', 1],
  [0.42, 0.34, '#e8b84a', 'pie case, B flat', 1],
  [0.66, 0.17, '#c8402c', 'speaker 31', 1],
  [0.86, 0.32, '#3f7f86', 'gravel, truck, gone', -1],
  [0.28, 0.503, '#d9682b', 'HOME, stair no. 9', 1],
  [0.1, 0.452, '#e8b84a', 'two doors, no talking', 1],
  [0.53, 0.503, '#3f7f86', "Mr. Koski's gate", 1],
  [0.52, 0.76, '#c8402c', 'under the pier', 1],
  [0.24, 0.8, '#e8b84a', 'loon. 5:10. worth it', 1],
  [0.78, 0.76, '#d9682b', 'ice, thinking', 1],
];
function shoreMap(g: G, w: number, h: number) {
  ground(g, w, h, '#ecdfc0', { seed: 9, folds: 2 });
  /* the lake, in the side of a pencil */
  const shore = [0, 0.655, 0.1, 0.63, 0.22, 0.65, 0.35, 0.637, 0.5, 0.655, 0.62, 0.64, 0.75, 0.665, 0.88, 0.64, 1, 0.65],
    P: number[][] = [];
  for (let i = 0; i < shore.length; i += 2) P.push([shore[i] * w, shore[i + 1] * h]);
  crayon(g, 0, h * 0.62, w, h * 0.38, 'rgba(70,120,140,.42)', {
    a: 0.05,
    lw: 9,
    n: 60,
    clip: (q) => {
      q.moveTo(0, h);
      for (const [x, y] of P) q.lineTo(x, y);
      q.lineTo(w, h);
    },
  });
  stroke(g, P, 3, '#2f5a6a', { smooth: true, wob: 2 });
  const road = (p: number[][], k = 5) => {
    const q = p.map(([a, b]) => [a * w, b * h]);
    stroke(g, q, k + 2.4, '#4a3a2c', { smooth: true, wob: 1.4 });
    stroke(g, q, k - 0.6, '#f0e6cc', { smooth: true, wob: 1.4 });
  };
  road([
    [0.02, 0.595],
    [0.25, 0.592],
    [0.5, 0.596],
    [0.82, 0.59],
    [0.99, 0.585],
  ]);
  road([
    [0.16, 0.39],
    [0.4, 0.385],
    [0.62, 0.392],
    [0.84, 0.38],
  ]);
  road(
    [
      [0.9, 0.02],
      [0.86, 0.18],
      [0.83, 0.38],
      [0.82, 0.59],
    ],
    6,
  );
  road([
    [0.3, 0.39],
    [0.302, 0.59],
  ]);
  road([
    [0.56, 0.392],
    [0.565, 0.59],
  ]);
  hand(g, 'Shoreline Road', w * 0.31, h * 0.627, 10.5, { k: 'marker', col: '#4a3a2c' });
  hand(g, 'Main Street', w * 0.66, h * 0.432, 11, { k: 'marker', col: '#4a3a2c' });
  hand(g, 'Old 9', w * 0.912, h * 0.13, 11, { k: 'marker', col: '#4a3a2c' });
  /* houses along the road: ours is coloured in */
  for (let i = 0; i < 10; i++) {
    const x = w * (0.13 + i * 0.075),
      y = h * 0.548,
      ours = i === 2;
    if (ours) crayon(g, x - 8, y - 9, 17, 13, '#6a9a80', { lw: 4, n: 5 });
    stroke(
      g,
      [
        [x - 8, y + 4],
        [x - 8, y - 5],
        [x, y - 13],
        [x + 8, y - 5],
        [x + 8, y + 4],
        [x - 8, y + 4],
      ],
      1.6,
      '#4a3a2c',
      { seed: i },
    );
  }
  /* the dam, the town hall, the drive-in, the pier */
  for (let i = 0; i < 4; i++)
    stroke(
      g,
      [
        [w * 0.02, h * (0.24 + i * 0.045)],
        [w * 0.075, h * (0.24 + i * 0.045)],
      ],
      5,
      '#8a8478',
      { seed: i },
    );
  hand(g, 'DAM', w * 0.02, h * 0.225, 11, { k: 'marker', col: '#4a3a2c' });
  stroke(
    g,
    [
      [w * 0.27, h * 0.35],
      [w * 0.27, h * 0.22],
      [w * 0.31, h * 0.235],
      [w * 0.27, h * 0.255],
    ],
    2,
    '#4a3a2c',
  );
  stroke(
    g,
    [
      [w * 0.64, h * 0.3],
      [w * 0.64, h * 0.2],
      [w * 0.72, h * 0.19],
      [w * 0.72, h * 0.3],
    ],
    2,
    '#4a3a2c',
  );
  for (let i = 0; i < 6; i++)
    stroke(
      g,
      [
        [w * 0.485, h * (0.665 + i * 0.022)],
        [w * 0.515, h * (0.665 + i * 0.022)],
      ],
      3,
      '#7a5a3a',
      { seed: i },
    );
  /* a compass whose north is wherever she was sitting */
  const cx = w * 0.075,
    cy = h * 0.88;
  g.strokeStyle = '#4a3a2c';
  g.lineWidth = 1.4;
  g.beginPath();
  g.arc(cx, cy, 15, 0, TAU);
  g.stroke();
  stroke(
    g,
    [
      [cx, cy + 12],
      [cx, cy - 20],
    ],
    2,
    '#c8402c',
  );
  hand(g, 'Dez says N', cx + 20, cy - 9, 9.5, { k: 'marker', col: '#4a3a2c' });
  hand(g, 'THE SHORE, BY EAR', w * 0.03, h * 0.075, 20, { k: 'marker', col: '#23404a' });
  hand(g, 'J. Maki, Sept. 86. A pin = I have it on tape.', w * 0.03, h * 0.118, 10.5, { k: 'marker', col: '#4a3a2c' });
  /* labels last: masking tape, cut with teeth */
  const r = rng(12);
  for (const [x, y, c, t, s] of SOUNDS) {
    const px = 11.5,
      L = t.length * px * 0.52 + 12,
      X = w * x + (s > 0 ? 9 : -9 - L);
    g.save();
    g.translate(X, h * y - 9);
    g.rotate(r.r(-0.05, 0.05));
    box(g, 0, 0, L, 16, '#efe2b4');
    box(g, 0, 15, L, 1.2, 'rgba(80,60,20,.25)');
    hand(g, t, 6, 12, px, { k: 'marker', col: '#2a2f38', max: L - 10 });
    g.restore();
    pin(g, w * x, h * y, c, 4.6);
  }
}
const RIVAL = ['#7a2f2a', '#2f4a6a', '#c89a2a', '#3f6a4a', '#5a4a6a', '#a8562c'];
/** a hockey card: a number and a pose, no names, so that the real ones can come from somewhere else */
function card(g: G, w: number, h: number, i: number) {
  const c = RIVAL[i % 6];
  box(g, 0, 0, w, h, '#efe8d6');
  box(g, 3, 3, w - 6, h - 6, c);
  box(g, 5, 5, w - 10, h * 0.66, i % 2 ? '#b8ccd4' : '#c8c0a4');
  const x = w / 2 + (i % 3) * 2 - 2,
    y = h * 0.64;
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y - h * 0.16, w * 0.17, h * 0.15, 0, 0, TAU);
  g.fill();
  g.fillStyle = '#e8be98';
  g.beginPath();
  g.arc(x, y - h * 0.39, w * 0.08, 0, TAU);
  g.fill();
  stroke(
    g,
    [
      [x + w * 0.16, y - h * 0.24],
      [x - w * 0.16, y],
      [x - w * 0.28, y],
    ],
    2,
    '#3a2a1c',
    { seed: i, wob: 0.2 },
  );
  print(g, String([14, 7, 31, 22, 9, 4, 18, 13][i % 8]), w * 0.2, h * 0.9, h * 0.2, { wt: 800, col: '#efe8d6', align: 'center' });
  box(g, w * 0.36, h * 0.8, w * 0.5, 2.4, 'rgba(240,232,214,.75)');
  box(g, w * 0.36, h * 0.87, w * 0.34, 1.8, 'rgba(240,232,214,.5)');
}
/** the piece of the door frame that changes: how far down it begins, and how high it is, in points of the 470 that are 1.75 m */
export const HW = [70, 24];
/** the houses on the road that sent something. The Aho sisters live in one house and sent two */
export const DISHES = ['DUNN', 'WHITLOCK', 'H. AHO', 'L. AHO', 'KOSKI', 'LAINE', 'RUIZ', 'HALE', 'PELTIER', 'PELTO'];
export const BULBS = ['NOV 84', 'JAN 85', 'APR 85', 'JUN 85', 'SEP 85', 'DEC 85', 'MAR 86', 'JUN 86', 'SEP 86'];
export const makiPapers = (): Sheet =>
  sheet(
    'maki',
    2048,
    1280,
    (S) => {
      S.add('cal', CW, CH, (g, w, h) => counted(g, w, h, 1, 20));
      /* one cell each for the mornings after that. They are laid over the calendar as the week goes on */
      for (let d = 21; d <= 26; d++) {
        const [x, y, a, b] = dayBox(d).map((v, i) => v * (i % 2 ? CH : CW));
        S.add('n' + night1(d), Math.round(a), Math.round(b), (g) => {
          g.translate(-x, -y);
          counted(g, CW, CH, d, d);
        });
      }
      /* and what is written into the last week of October when there is nothing left to count */
      for (const [d, t, k, col] of [
        [27, 'school', 'pen'],
        [29, 'dentist', 'pen'],
        [31, 'again!', 'marker', '#c8502f'],
      ] as [number, string, 'pen' | 'marker', string?][]) {
        const [x, y, a, b] = dayBox(d).map((v, i) => v * (i % 2 ? CH : CW));
        S.add('w' + d, Math.round(a), Math.round(b), (g) => {
          g.translate(-x, -y);
          counted(g, CW, CH, 1, 0);
          hand(g, t, x + a * 0.95, y + b * 0.86, b * 0.32, { k, align: 'right', col, max: a * 0.86 });
        });
      }
      for (const y of FAMS) S.add('fam' + y, 176, 140, mount);
      S.add('fam86b', 176, 140, mount);
      S.add('wedding', 120, 156, mount);
      S.add('nurse', 96, 126, mount);
      S.add('family', 210, 158, mount);
      S.add('kids', 104, 80, mount);
      S.add('lake', 300, 216, (g, w, h) => {
        view(g, w, h, {
          sky: ['#d8b48a', '#e2c49a', '#e8d4a8'],
          water: ['#8aa89c', '#4a7a7c', '#2f5a5f'],
          sun: [0.3, 0.3, '#fff2d0'],
          what: 'boat',
          seed: 5,
        });
        const r = rng(2);
        for (let i = 0; i < 260; i++) {
          g.fillStyle = `rgba(${r() < 0.5 ? '255,248,226' : '30,50,56'},.05)`;
          g.fillRect(r() * w, r() * h, r.r(6, 26), r.r(1.5, 4));
        }
        hand(g, 'O. Halvorsen 71', w - 8, h - 9, 11, { k: 'pen', align: 'right', col: 'rgba(240,230,205,.8)' });
      });
      // ---- Toby's hand
      S.add('us', 170, 124, (g, w, h) => {
        ground(g, w, h, '#f3ecda');
        crayon(g, 0, h * 0.78, w, h * 0.2, '#6a9a4a', { a: 0.1, lw: 6, n: 7 });
        crayon(g, w * 0.76, h * 0.12, w * 0.17, h * 0.2, '#f0b428', { a: 0.5, lw: 4.5, n: 8 });
        const r = rng(3);
        g.fillStyle = '#5a4a3a';
        for (let i = 0; i < 13; i++) g.fillRect(w * (0.845 + r.r(-0.13, 0.13)), h * (0.22 + r.r(-0.16, 0.16)), 2.6, 2);
        man(g, w * 0.17, h * 0.88, 70, '#a8322a', '#3a4a6a', '#5a3d24', { hat: '#4a5a44' });
        man(g, w * 0.36, h * 0.88, 64, '#e4e6e0', '#e4e6e0', '#7a4a28', { long: true });
        man(g, w * 0.53, h * 0.88, 55, '#2f5a5a', '#4a5a7a', '#7a5230', { long: true });
        man(g, w * 0.67, h * 0.88, 44, '#23583e', '#5a4a3a', '#7a5230', { hat: '#1f6c4c' });
        hand(g, 'US and 13 MOTHS', 8, 15, 13, { k: 'child' });
      });
      S.add('ten', 176, 96, (g, w, h) => {
        ground(g, w, h, '#f0e8d4');
        crayon(g, 0, h * 0.66, w, h * 0.1, '#5a5a60', { a: 0.02, lw: 4, n: 4 });
        for (let i = 0; i < 10; i++) lampPost(g, 12 + i * 16.8, h * 0.68, 34, String(i + 1));
        hand(g, 'MAIN STREET has TEN', 8, 14, 12.5, { k: 'child', max: w - 16 });
      });
      S.add('biscuit', 130, 112, (g, w, h) => {
        ground(g, w, h, '#f3ecda');
        const oval = (x: number, y: number, a: number, b: number) => (q: G) => q.ellipse(x, y, a, b, 0, 0, TAU);
        crayon(g, w * 0.2, h * 0.36, w * 0.6, h * 0.42, '#4f9a44', { clip: oval(w / 2, h * 0.58, w * 0.3, h * 0.2), lw: 5, n: 14 });
        for (const s of [-1, 1]) {
          crayon(g, w * (0.5 + s * 0.17) - 10, h * 0.3, 20, 18, '#4f9a44', { clip: oval(w * (0.5 + s * 0.17), h * 0.38, 9, 9), n: 6 });
          g.fillStyle = '#1c1a14';
          g.beginPath();
          g.arc(w * (0.5 + s * 0.17), h * 0.37, 3.4, 0, TAU);
          g.fill();
          stroke(
            g,
            [
              [w * (0.5 + s * 0.27), h * 0.64],
              [w * (0.5 + s * 0.4), h * 0.72],
              [w * (0.5 + s * 0.3), h * 0.79],
            ],
            5,
            '#4f9a44',
            { seed: s + 3 },
          );
        }
        stroke(
          g,
          [
            [w * 0.36, h * 0.58],
            [w * 0.5, h * 0.66],
            [w * 0.64, h * 0.58],
          ],
          2.4,
          '#1c3a1c',
          { smooth: true },
        );
        hand(g, 'BISCUIT', w / 2, 17, 15, { k: 'child', align: 'center' });
        hand(g, 'he had to go home', w / 2, h - 7, 10, { k: 'child', align: 'center' });
      });
      S.add('moose', 120, 92, (g, w, h) => {
        ground(g, w, h, '#f3ecda');
        crayon(g, w * 0.36, h * 0.5, 26, 12, '#8a5a34', { lw: 4, n: 5 });
        crayon(g, w * 0.56, h * 0.42, 11, 10, '#8a5a34', { lw: 3.6, n: 4 });
        for (const x of [0.38, 0.43, 0.52, 0.56])
          stroke(
            g,
            [
              [w * x, h * 0.62],
              [w * x, h * 0.72],
            ],
            2.4,
            '#8a5a34',
          );
        hand(g, 'MOOSE', w / 2, 17, 15, { k: 'child', align: 'center' });
        hand(g, 'actual size', w / 2, h - 8, 11, { k: 'child', align: 'center' });
      });
      S.add('five', 176, 118, (g, w, h) => {
        /* Saturday: there are five of them now, and one has a bell */
        ground(g, w, h, '#f3ecda');
        crayon(g, 0, h * 0.8, w, h * 0.18, '#3f7f9a', { a: 0.06, lw: 6, n: 7 });
        man(g, w * 0.12, h * 0.9, 66, '#a8322a', '#3a4a6a', '#5a3d24', { hat: '#4a5a44' });
        man(g, w * 0.31, h * 0.9, 60, '#e4e6e0', '#e4e6e0', '#7a4a28', { long: true });
        man(g, w * 0.48, h * 0.9, 52, '#2f5a5a', '#4a5a7a', '#7a5230', { long: true });
        man(g, w * 0.63, h * 0.9, 48, '#27384f', '#27384f', '#3a2a20', { long: true });
        man(g, w * 0.77, h * 0.9, 42, '#23583e', '#5a4a3a', '#7a5230', { hat: '#1f6c4c' });
        crayon(g, w * 0.55, h * 0.42, 9, 9, '#d8a02a', { lw: 3, n: 4 });
        hand(g, 'US (this counts)', 8, 15, 13, { k: 'child' });
      });
      S.add('lamps', 96, 140, (g, w, h) => {
        ground(g, w, h, '#f3f0e2', { lines: 15, margin: 14, seed: 6 });
        hand(g, 'STREET LAMPS', 18, 14, 10.5, { k: 'child', max: 74 });
        ['Tues  10', 'Wed   10', 'Thur  10', 'Fri   10', 'Sat   10', 'Sun   10+1'].forEach((t, i) =>
          hand(g, t, 20, 33 + i * 15, 12, { k: 'child', col: i === 5 ? '#c8402c' : '#2f5aa0', seed: i }),
        );
        for (const q of [112, 116])
          stroke(
            g,
            [
              [20, q],
              [72, q - 1],
            ],
            1.6,
            '#c8402c',
            { seed: q },
          );
        hand(g, 'I counted TWICE', 18, 132, 9.5, { k: 'child', max: 74 });
      });
      S.add('spelling', 124, 168, (g, w, h) => {
        ground(g, w, h, '#f5f1e4', { lines: 13, margin: 22, seed: 8 });
        hand(g, 'Toby M.', 28, 17, 12, { k: 'child' });
        hand(g, 'Oct 17', w - 8, 17, 10, { k: 'child', align: 'right' });
        const W: [string, boolean][] = [
          ['neighbor', true],
          ['lantern', true],
          ['twelve', true],
          ['believe', true],
          ['defanitely', false],
          ['county', true],
          ['quiet', true],
          ['quite', true],
          ['reciept', false],
        ];
        W.forEach(([t, ok], i) => {
          hand(g, `${i + 1}. ${t}`, 28, 38 + i * 13, 11, { k: 'pencil', seed: i * 3 });
          if (!ok)
            stroke(
              g,
              [
                [26, 36 + i * 13],
                [98, 33 + i * 13],
              ],
              1.5,
              '#c8321e',
            );
        });
        hand(g, '18/20', w - 34, 44, 17, { k: 'pen', col: '#c8321e', up: 0.2 });
        hand(g, 'You finished first. It is not a race!', 26, 156, 8.6, { k: 'pen', col: '#c8321e', max: 94 });
        hand(g, "DOESN'T COUNT. PEN BROKE", 26, 165, 7.4, { k: 'child', max: 94 });
      });
      for (let i = 0; i < 8; i++) S.add('card' + i, 46, 64, (g, w, h) => card(g, w, h, i));
      // ---- June's hand
      S.add('map', 640, 452, shoreMap);
      INLAYS.forEach(([c, t, u], i) =>
        S.add('inlay' + i, 108, 68, (g, w, h) => {
          ground(g, w, h, '#f0e8d4', { seed: i + 2 });
          box(g, 0, 0, w, 15, c);
          box(g, 0, h - 5, w, 5, c);
          hand(g, t, 7, 33, 13.5, { k: 'marker', max: w - 14 });
          hand(g, u, 7, 51, 9.5, { k: 'marker', max: w - 14, col: '#5a5a5a' });
          print(g, 'J.M.', w - 7, 11, 8, { col: '#f4eedd', align: 'right' });
        }),
      );
      S.add('contest', 178, 232, (g, w, h) => {
        ground(g, w, h, '#f1ecdc', { folds: 1 });
        box(g, 0, 0, w, 40, '#2f4f6a');
        print(g, 'SOUNDS OF HOME', w / 2, 20, 17, { f: F.cap, wt: 400, col: '#f6ead0', align: 'center', max: w - 20 });
        print(g, 'State of Michigan, ages 10 to 16', w / 2, 33, 8.5, { col: '#c8d4dc', align: 'center', wt: 600 });
        typed(g, ['One cassette, ten minutes.', 'No music. No talking.', 'In the mail by Fri, Oct 31.'], 14, 56, 8.6, { gap: 11 });
        [
          ['Name', 'June Maki', 0],
          ['Age', '12', 0],
          ['Title', '', 0],
        ].forEach(([a, b], i) => {
          const y = 98 + i * 27;
          print(g, a as string, 14, y, 7.5, { wt: 600 });
          box(g, 14, y + 16, w - 28, 0.8, '#6a6256');
          if (b) hand(g, b as string, 40, y + 13, 13, { k: 'marker' });
        });
        hand(g, 'Marrow, Mich.', 40, 157, 10, { k: 'marker', col: '#6a6a6a' });
        hand(g, 'The Shore', 112, 164, 10, { k: 'marker', col: '#6a6a6a' });
        for (const [x, y, L] of [
          [38, 154, 64],
          [110, 161, 48],
        ])
          stroke(
            g,
            [
              [x, y],
              [x + L, y - 3],
            ],
            2,
            '#2a2a2a',
          );
        print(g, 'What does home sound like?', 14, 184, 8.5, { wt: 700 });
        for (let i = 0; i < 3; i++) box(g, 14, 199 + i * 12, w - 28, 0.7, '#8a8272');
        ring(g, w - 30, h - 26, 17);
      });
      S.add('nightsignals', 190, 258, (g, a, h) => {
        box(g, 0, 0, a, h, '#1c2f3c');
        g.lineWidth = 7;
        for (let i = 0; i < 9; i++) {
          g.strokeStyle = ['#ffb454', '#e0762a', '#7fb8ae'][i % 3];
          g.beginPath();
          g.arc(a / 2, h * 0.64, 16 + i * 14, PI, TAU);
          g.stroke();
        }
        print(g, 'Night Signals', a / 2, h * 0.86, 31, { f: F.mk, wt: 400, col: '#f7ecd6', align: 'center', max: a * 0.86 });
      });
      S.add('muskies', 190, 250, (g, a, h) => {
        box(g, 0, 0, a, h, '#e8dcc0');
        box(g, 0, h * 0.62, a, h * 0.38, '#23583e');
        g.strokeStyle = '#c8402c';
        g.lineWidth = 9;
        g.beginPath();
        g.moveTo(a * 0.2, h * 0.2);
        g.lineTo(a * 0.66, h * 0.76);
        g.lineTo(a * 0.86, h * 0.76);
        g.stroke();
        g.fillStyle = '#1c1712';
        g.beginPath();
        g.ellipse(a * 0.32, h * 0.76, 17, 8, 0, 0, 7);
        g.fill();
        print(g, 'Marrow Muskies', a / 2, h * 0.93, 26, { f: F.cap, wt: 400, col: '#e8dcc0', align: 'center', max: a * 0.86 });
        hand(g, 'home games: 3', a * 0.94, h * 0.08, 12, { k: 'marker', align: 'right', col: '#23583e' });
      });
      // ---- Linnea's hand
      S.add('waltz', 236, 330, (g, w, h) => waltz(g, w, h, false));
      S.add('waltz2', 236, 330, (g, w, h) => waltz(g, w, h, true));
      S.add('rota', 236, 158, (g, w, h) => {
        ground(g, w, h, '#eef0e4', { folds: 1 });
        print(g, 'MARROW CLINIC', 12, 17, 12, { wt: 800, col: '#3f6a62' });
        print(g, 'Nights, week of October 22, 1984', 12, 29, 8.5, { wt: 600 });
        const D = ['M 22', 'T 23', 'W 24', 'T 25', 'F 26', 'S 27', 'S 28'],
          N: [string, number[]][] = [
            ['L. Maki', [1, 0, 0, 1, 1, 0, 0]],
            ['R. Salo', [0, 1, 0, 0, 0, 1, 1]],
            ['H. Tervo', [0, 0, 1, 0, 0, 0, 0]],
            ['Dr. on call', [1, 1, 1, 1, 1, 1, 1]],
          ],
          X = 78,
          cw = (w - X - 10) / 7;
        D.forEach((t, i) => print(g, t, X + cw * (i + 0.5), 46, 7.6, { align: 'center', wt: 700 }));
        N.forEach(([t, d], j) => {
          const y = 52 + j * 22;
          box(g, 10, y, w - 20, 22, 'rgba(70,90,84,.5)', 0.8);
          print(g, t, 14, y + 14, 9, { wt: 600, max: X - 18 });
          d.forEach((v, i) => {
            box(g, X + cw * i, y, 0.8, 22, 'rgba(70,90,84,.4)');
            if (v && j < 3) hand(g, 'x', X + cw * (i + 0.5), y + 16, 14, { k: 'pen', align: 'center', seed: i + j });
          });
        });
        hand(g, "Ritva: took your Thu for Toby's tooth. L.", 12, 152, 10, { k: 'pen', max: w - 24 });
      });
      S.add('rota2', 236, 158, (g, w, h) => {
        /* the first one in two years with her name on it */
        ground(g, w, h, '#f2f2e8', { folds: 1, seed: 3 });
        print(g, 'MARROW CLINIC', 12, 17, 12, { wt: 800, col: '#3f6a62' });
        print(g, 'Days, week of November 3, 1986', 12, 29, 8.5, { wt: 600 });
        const D = ['M 3', 'T 4', 'W 5', 'T 6', 'F 7', 'S 8', 'S 9'],
          N: [string, number[]][] = [
            ['R. Salo', [0, 1, 0, 1, 0, 1, 1]],
            ['H. Tervo', [0, 0, 1, 0, 1, 0, 0]],
            ['L. Maki', [1, 0, 1, 0, 1, 0, 0]],
            ['Dr. on call', [1, 1, 1, 1, 1, 1, 1]],
          ],
          X = 78,
          cw = (w - X - 10) / 7;
        D.forEach((t, i) => print(g, t, X + cw * (i + 0.5), 46, 7.6, { align: 'center', wt: 700 }));
        N.forEach(([t, d], j) => {
          const y = 52 + j * 22;
          box(g, 10, y, w - 20, 22, 'rgba(70,90,84,.5)', 0.8);
          print(g, t, 14, y + 14, 9, { wt: 600, max: X - 18 });
          d.forEach((v, i) => {
            box(g, X + cw * i, y, 0.8, 22, 'rgba(70,90,84,.4)');
            if (v && j < 3) hand(g, 'x', X + cw * (i + 0.5), y + 16, 14, { k: 'pen', align: 'center', seed: i + j + 5 });
          });
        });
        hand(g, "Days, like you asked. Same locker. It's still got your tape on it. Ritva", 12, 152, 10, { k: 'pen', max: w - 24 });
      });
      S.add('due', 96, 132, (g, w, h) => {
        ground(g, w, h, '#efe3c0', { seed: 5 });
        print(g, 'MARROW LIBRARY', w / 2, 14, 9, { align: 'center', wt: 800, max: w - 12 });
        box(g, 8, 19, w - 16, 0.8, '#7a5a3a');
        ['MAR 2 1982', 'JAN 14 1983', 'AUG 9 1983', 'NOV 8 1984'].forEach((t, i) =>
          typed(g, [t], 16, 36 + i * 17, 10.5, { col: i === 3 ? '#8c2f24' : '#5a5a7a', bold: i === 3 }),
        );
        for (let i = 1; i < 6; i++) box(g, 8, 25 + i * 17, w - 16, 0.6, 'rgba(90,70,40,.35)');
      });
      S.add('moths', 108, 150, (g, w, h) => {
        box(g, 0, 0, w, h, '#3f5248');
        box(g, 6, 6, w - 12, h - 12, 'rgba(216,190,130,.6)', 1.2);
        g.fillStyle = '#d8be82';
        g.save();
        g.translate(w / 2, h * 0.5);
        for (const s of [-1, 1]) {
          g.beginPath();
          g.moveTo(0, -6);
          g.quadraticCurveTo(s * 30, -26, s * 36, -4);
          g.quadraticCurveTo(s * 24, 12, 0, 6);
          g.fill();
          g.beginPath();
          g.moveTo(0, 2);
          g.quadraticCurveTo(s * 20, 10, s * 15, 24);
          g.quadraticCurveTo(s * 5, 20, 0, 8);
          g.fill();
        }
        g.restore();
        print(g, 'Moths of the', w / 2, 24, 11, { f: F.cap, wt: 400, col: '#d8be82', align: 'center' });
        print(g, 'Northern Lakes', w / 2, 38, 11, { f: F.cap, wt: 400, col: '#d8be82', align: 'center' });
        print(g, 'E. Trembath', w / 2, h - 14, 8.5, { col: '#d8be82', align: 'center' });
      });
      // ---- Ray's hand
      S.add('log', 128, 170, (g, w, h) => {
        ground(g, w, h, '#f2eedd', { lines: 14, seed: 11 });
        for (let i = 0; i < 11; i++) {
          g.strokeStyle = '#8a8a84';
          g.lineWidth = 1.6;
          g.beginPath();
          g.arc(8 + i * 11.4, 3, 4, 0, TAU);
          g.stroke();
        }
        [
          ['Oct 14', 'clear. nothing'],
          ['Oct 15', 'fog. car, 2:10'],
          ['', '(Vic going home)'],
          ['Oct 16', 'clear. loon'],
          ['Oct 17', 'nothing'],
          ['Oct 18', 'rain. new moth'],
          ['Oct 19', 'clear. nothing'],
        ].forEach(([a, b], i) => {
          hand(g, a, 8, 28 + i * 14, 9.4, { k: 'caps', seed: i });
          hand(g, b, 44, 28 + i * 14, 9.4, { k: 'caps', max: 78, seed: i + 9 });
        });
        hand(g, 'call re: drain', 8, 158, 9.4, { k: 'caps' });
      });
      S.add('numbers', 100, 138, (g, w, h) => {
        ground(g, w, h, '#efe2a8', { seed: 13 });
        ['POLICE  0114', 'HERON  0152', 'CLINIC  0170', 'DEZ  0136', 'KOSKI  0147'].forEach((t, i) =>
          hand(g, t, 8, 20 + i * 17, 10.5, { k: 'caps', max: 86, seed: i }),
        );
        hand(g, 'radio lady 0162', 8, 106, 11, { k: 'child', max: 84 });
        hand(g, 'NOT AFTER 8, TOBY', 8, 124, 9, { k: 'caps', max: 84, col: '#8a2f24' });
      });
      DISHES.forEach((t, i) =>
        S.add('dish' + i, 78, 18, (g, w, h) => {
          box(g, 0, 0, w, h, '#efe4b8');
          hand(g, t, w / 2, 13.5, 12, { k: 'marker', align: 'center', max: w - 8, seed: i });
        }),
      );
      BULBS.forEach((t, i) =>
        S.add('bulb' + i, 40, 15, (g, w, h) => {
          box(g, 0, 0, w, h, '#efe4b8');
          hand(g, t, w / 2, 11, 9, { k: 'caps', align: 'center', max: w - 4, seed: i });
        }),
      );
      ['PICKLES 83', 'APPLE 83', 'TOM. 84', 'BLUEB. 84'].forEach((t, i) =>
        S.add('jar' + i, 58, 30, (g, w, h) => {
          ground(g, w, h, '#f4eedc');
          box(g, 2, 2, w - 4, h - 4, 'rgba(160,60,50,.55)', 1);
          hand(g, t, w / 2, 19, 10, { k: 'pen', align: 'center', max: w - 10 });
        }),
      );
      ['RAY', 'LINNEA', 'JUNE', 'TOBY'].forEach((t, i) =>
        S.add('hook' + i, 72, 24, (g, w, h) => {
          box(g, 0, 0, w, h, '#c8a070');
          print(g, t, w / 2, 17, 14, { f: F.cap, wt: 400, col: '#4a2a18', align: 'center', max: w - 10 });
        }),
      );
      /** a strip of the door frame. `more`: 1 on Sunday, when somebody has drawn a W; 2 on the Friday after, when he has done it again */
      const frame = (g: G, w: number, h: number, more = 0) => {
        /* a strip of the door frame, 1.75 m high. Pencil, one line a birthday, and one that is not a birthday */
        ground(g, w, h, '#e8dcc0', { wear: 0.7 });
        const at = (m: number) => h - (m / 1.75) * h,
          M: [number, string, string, string?][] = [
            [0.86, 'T 78', 'caps'],
            [0.95, 'T 80', 'caps'],
            [1.07, 'T 82', 'caps'],
            [1.17, 'T 84', 'caps'],
            [1.215, 'T 85', 'child', '#2f5aa0'],
            [1.24, 'T', 'child', '#2f5aa0'],
            [1.255, 'T', 'child', '#2f5aa0'],
            [1.27, 'T NOW', 'child', '#2f5aa0'],
            [0.98, 'J 78', 'caps'],
            [1.14, 'J 80', 'caps'],
            [1.3, 'J 82', 'caps'],
            [1.385, 'J 84', 'caps'],
            [1.5, 'J 86', 'marker'],
            [1.7, 'LIN', 'caps'],
          ];
        for (const [m, t, k, c] of M) {
          const y = at(m),
            left = t[0] !== 'J';
          stroke(
            g,
            [
              [left ? 1 : 20, y],
              [left ? 18 : 39, y - 0.5],
            ],
            1.1,
            c || '#55524e',
            { seed: m * 100, wob: 0.3 },
          );
          hand(g, t, left ? 2 : 38, y - 2, 7.6, { k: k as 'caps', align: left ? 'left' : 'right', col: c || '#55524e', max: 22 });
        }
        /* she stood on her toes, and he drew it again */
        stroke(
          g,
          [
            [1, at(1.735)],
            [22, at(1.735)],
          ],
          1.1,
          'rgba(85,82,78,.35)',
        );
        for (let i = 0; i < more; i++)
          stroke(
            g,
            [
              [1, at(1.42 + i * 0.0085)],
              [18, at(1.42 + i * 0.0085) - 0.4],
            ],
            1.1,
            '#2f5aa0',
            { seed: 140 + i, wob: 0.3 },
          );
        if (more) hand(g, 'W', 3, at(1.42 + (more - 1) * 0.0085) - 2.4, 8.4, { k: 'child', col: '#2f5aa0', max: 14 });
      };
      S.add('heights', 40, 470, (g, w, h) => frame(g, w, h));
      for (const n of [1, 2])
        S.add('heights' + n, 40, HW[1], (g) => {
          g.translate(0, -HW[0]);
          frame(g, 40, 470, n);
        });
      S.add('hook4', 72, 24, (g, w, h) => {
        /* masking tape, and somebody who has just learned how it is spelled */
        box(g, 0, 0, w, h, '#efe2b4');
        box(g, 0, h - 1.6, w, 1.6, 'rgba(80,60,20,.25)');
        hand(g, 'WREN', w / 2, 18, 17, { k: 'child', col: '#2f5aa0', align: 'center', max: w - 10 });
      });
      S.add('nametape', 116, 62, (g, w, h) => {
        /* cotton tape and marking ink, sewn in with running stitches in 1951. The water has pulled the ink a little */
        box(g, 0, 0, w, h, '#ded6c2');
        for (let i = 0; i < w; i += 2) box(g, i, 0, 0.8, h, 'rgba(120,108,84,.12)');
        for (const [dx, a] of [
          [0.9, 0.16],
          [-0.7, 0.14],
          [0, 1],
        ]) {
          g.globalAlpha = a;
          hand(g, 'W. Calloway', 9 + dx, 25 + dx, 17, { k: 'pen', col: '#23304a', max: w - 16, seed: 4 });
          hand(g, 'Old Marrow School', 9 + dx, 40 + dx, 10.5, { k: 'pen', col: '#23304a', max: w - 18, seed: 5 });
          hand(g, 'Grade Six', 9 + dx, 53 + dx, 10.5, { k: 'pen', col: '#23304a', max: w - 18, seed: 6 });
        }
        g.globalAlpha = 1;
        g.strokeStyle = '#8c2f24';
        g.lineWidth = 1.1;
        g.setLineDash([4, 3]);
        g.strokeRect(3, 3, w - 6, h - 6);
        g.setLineDash([]);
      });
      // ---- what came by mail, what came from the store
      S.add('florida', 176, 116, (g, w, h) => {
        ground(g, w, h, '#f0e9d8');
        box(g, w * 0.56, 8, 0.8, h - 16, '#8a8272');
        box(g, w - 30, 8, 21, 26, '#d8763a');
        box(g, w - 26, 12, 13, 18, '#f4e4b0');
        [
          'Dear Makis,',
          'It is 84 degrees and',
          'nobody here has heard',
          'of a pasty. Is Duane',
          'behaving? Please bring',
          'him in if it snows.',
          'The Halvorsens',
        ].forEach((t, i) => hand(g, t, 9, 20 + i * 14, 10, { k: 'pen', max: w * 0.5, seed: i }));
        ['The Makis', '114 Shoreline Road', 'Marrow, Mich.'].forEach((t, i) =>
          hand(g, t, w * 0.59, 56 + i * 15, 9.4, { k: 'pen', max: w * 0.38, seed: i + 7 }),
        );
      });
      S.add('cereal', 104, 148, (g, w, h) => {
        const q = g.createLinearGradient(0, 0, 0, h);
        q.addColorStop(0, '#e8b83a');
        q.addColorStop(1, '#d8782c');
        g.fillStyle = q;
        g.fillRect(0, 0, w, h);
        print(g, 'LOON', w / 2, 34, 32, { f: F.cap, wt: 400, col: '#f7ecd6', align: 'center' });
        print(g, 'BITS', w / 2, 62, 30, { f: F.cap, wt: 400, col: '#23404a', align: 'center' });
        g.fillStyle = '#1c2428';
        g.beginPath();
        g.ellipse(w * 0.48, 104, 27, 14, 0, 0, TAU);
        g.fill();
        g.beginPath();
        g.ellipse(w * 0.72, 86, 9, 8, 0, 0, TAU);
        g.fill();
        g.beginPath();
        g.moveTo(w * 0.78, 84);
        g.lineTo(w * 0.96, 88);
        g.lineTo(w * 0.78, 91);
        g.fill();
        g.fillStyle = '#c8321e';
        g.beginPath();
        g.arc(w * 0.74, 84, 2.4, 0, TAU);
        g.fill();
        g.fillStyle = '#f0e8d4';
        for (let i = 0; i < 9; i++) g.fillRect(w * (0.28 + (i % 5) * 0.08), 98 + Math.floor(i / 5) * 8, 3, 3);
        print(g, 'Now with less loon', w / 2, h - 10, 9, { col: '#f7ecd6', align: 'center' });
      });
      S.add('bread', 120, 70, (g, w, h) => {
        box(g, 0, 0, w, h, '#efe6d0');
        for (let i = 0; i < 6; i++) box(g, i * 22, 0, 9, h, '#d8892c');
        g.fillStyle = '#efe6d0';
        g.beginPath();
        g.ellipse(w / 2, h / 2, 45, 24, 0, 0, TAU);
        g.fill();
        print(g, "Lou's", w / 2, h / 2 + 1, 19, { f: F.cap, wt: 400, col: '#8a3a24', align: 'center' });
        print(g, 'Limpa', w / 2, h / 2 + 15, 10, { col: '#8a3a24', align: 'center' });
      });
      S.add('heron', 96, 110, (g, w, h) => {
        ground(g, w, h, '#c8a878');
        g.strokeStyle = '#2f4f6a';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(w * 0.42, h * 0.62);
        g.quadraticCurveTo(w * 0.62, h * 0.46, w * 0.5, h * 0.32);
        g.quadraticCurveTo(w * 0.44, h * 0.2, w * 0.6, h * 0.18);
        g.lineTo(w * 0.78, h * 0.22);
        g.stroke();
        for (const x of [0.4, 0.46]) box(g, w * x, h * 0.62, 1.6, h * 0.16, '#2f4f6a');
        print(g, 'Blue Heron', w / 2, h * 0.93, 13, { f: F.cap, wt: 400, col: '#2f4f6a', align: 'center' });
      });
      S.add('missing', 132, 156, (g, w, h) => {
        const c = missing().image as HTMLCanvasElement;
        g.drawImage(c, 0, 0, w, h);
      });
      S.add('n114', 128, 64, (g, a, h) => {
        box(g, 0, 0, a, h, '#23302e');
        print(g, '114', a / 2, h * 0.76, 46, { wt: 800, col: '#e8d8a8', align: 'center' });
      });
      S.add('thermo', 40, 104, (g, w, h) => {
        box(g, 0, 0, w, h, '#c89a62');
        box(g, w / 2 - 2, 10, 4, h - 24, '#f0ead8');
        g.fillStyle = '#c8321e';
        g.beginPath();
        g.arc(w / 2, h - 12, 5, 0, TAU);
        g.fill();
        for (let i = 0; i < 8; i++) {
          box(g, w / 2 + 4, 14 + i * 9, 6, 0.9, '#3a2a1c');
          if (i % 2 === 0) print(g, String(220 - i * 20), 3, 17 + i * 9, 7, { col: '#3a2a1c' });
        }
      });
      S.add('schedule', 128, 86, (g, w, h) => {
        ground(g, w, h, '#e8ead8');
        print(g, 'MARROW CONSOLIDATED  Gr. 7', 8, 13, 8, { wt: 800, max: w - 16, col: '#3a4a6a' });
        for (let i = 0; i < 6; i++) box(g, 8, 20 + i * 10, w - 16, 0.7, 'rgba(60,70,90,.5)');
        for (let i = 0; i < 6; i++) box(g, 8 + (i * (w - 16)) / 5, 20, 0.7, 50, 'rgba(60,70,90,.5)');
        ['Sci', 'Math', 'Band (no)', 'Eng', 'Gym'].forEach((t, i) =>
          hand(g, t, 11 + ((i * 7) % 5) * 22.4, 28 + i * 10, 7.6, { k: 'marker', max: 21 }),
        );
        hand(g, 'locker 212: kick it', 9, 81, 8.6, { k: 'marker' });
      });
      S.add('handles', 132, 96, (g, w, h) => {
        ground(g, w, h, '#e8d8a8', { seed: 31 });
        hand(g, 'CHANNEL 14', 10, 20, 14, { k: 'marker' });
        [
          ['June', 'Needle'],
          ['Dez', 'Statistics'],
          ['Toby', 'Frog Nine'],
        ].forEach(([a, b], i) => {
          hand(g, a, 10, 41 + i * 16, 11.5, { k: 'marker', col: '#3f7f86' });
          hand(g, b, 50, 41 + i * 16, 11.5, { k: 'marker' });
        });
        hand(g, '(he is nine. he insists)', 10, 89, 7.6, { k: 'marker', col: '#6a5a4a', max: w - 18 });
      });
      S.add('diploma', 176, 128, (g, w, h) => {
        ground(g, w, h, '#efe6cc', { seed: 12 });
        box(g, 7, 7, w - 14, h - 14, 'rgba(90,110,120,.55)', 1);
        box(g, 10, 10, w - 20, h - 20, 'rgba(90,110,120,.35)', 0.7);
        print(g, 'COPPER SHORE SCHOOL OF NURSING', w / 2, 26, 8.6, { align: 'center', wt: 800, max: w - 28, col: '#3a4a5a' });
        typed(g, ['has seen, and says so, that'], w / 2 - 58, 41, 6.6, { col: '#4a4a44' });
        hand(g, 'Linnea Ahlgren', w / 2, 64, 17, { k: 'pen', align: 'center', max: w - 36 });
        typed(g, ['may be left alone with the sick,', 'on the 9th of June, 1972'], w / 2 - 66, 80, 6.6, { col: '#4a4a44', gap: 10 });
        hand(g, 'E. Rautio, R.N.', 22, 113, 8, { k: 'pen', col: '#3a4a6a' });
        g.fillStyle = '#b8863a';
        g.beginPath();
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * TAU,
            r = i % 2 ? 11 : 13;
          g.lineTo(w - 31 + Math.cos(a) * r, h - 28 + Math.sin(a) * r);
        }
        g.fill();
        g.strokeStyle = 'rgba(90,50,10,.6)';
        g.lineWidth = 0.8;
        g.beginPath();
        g.arc(w - 31, h - 28, 8, 0, TAU);
        g.stroke();
      });
      S.add('frogname', 84, 40, (g, w, h) => {
        ground(g, w, h, '#f4f0dc', { seed: 3 });
        hand(g, 'BISCUIT', w / 2, 18, 15, { k: 'child', align: 'center', max: w - 8 });
        hand(g, 'BACK IN MAY', w / 2, 33, 9.5, { k: 'child', align: 'center', max: w - 10 });
      });
      S.add('pattern', 128, 104, (g, w, h) => {
        ground(g, w, h, '#e6d3a4', { folds: 2, seed: 8 });
        g.strokeStyle = '#6a4a2a';
        g.lineWidth = 1.2;
        g.setLineDash([5, 4]);
        g.beginPath();
        for (let i = 0; i <= 24; i++) {
          const a = (i / 24) * 1.9 - 0.35,
            r = 74 * (0.84 + 0.2 * Math.cos(a * 2) - 0.1 * Math.sin(a * 5));
          g.lineTo(16 + Math.cos(a) * r, 84 - Math.sin(a) * r * 0.86);
        }
        g.lineTo(16, 84);
        g.closePath();
        g.stroke();
        g.setLineDash([]);
        hand(g, 'moth, left wing', 22, 62, 10.5, { k: 'pen' });
        hand(g, 'Toby, age 7', 22, 76, 10.5, { k: 'pen' });
        hand(g, 'ask him: what color eye?', 10, 98, 8.4, { k: 'pen', max: w - 18 });
      });
      S.add('kept', 92, 62, (g, w, h) => {
        ground(g, w, h, '#f4e9b8', { seed: 14 });
        hand(g, 'TOBY', 9, 18, 15, { k: 'caps' });
        hand(g, '350, 20 min.', 9, 34, 11.5, { k: 'caps', max: 78 });
        hand(g, "IT'S STILL GOOD.", 9, 50, 11.5, { k: 'caps', max: 78 });
      });
      S.add('blank', 24, 24, (g, w, h) => ground(g, w, h, '#efe7d2'));
    },
    0.8,
  );
/** what the photographer is given to look at. See photo.ts */
export { FAMS };
void tape;
