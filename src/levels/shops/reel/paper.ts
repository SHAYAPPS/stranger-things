// Everything printed, painted or written by hand in Second Reel, on one sheet, and the picture of the shop that hangs in the window
// for whoever is too far away to see inside.
import { card, sheet, type Cell, type G } from '../common-b';
import { F, fit } from '../../../kit/signs';
import { rng, TAU } from '../../../core/util';
import { FILMS, onShelf, SHELVES, type ShelfId } from './films';
import { cover, SPINE } from './covers';
const IDS = FILMS.map((f) => f.id);
/** so many films stand side by side in one of the four pictures of their backs */
export const SPINES = 21;
const spines =
  (seed: number) =>
  (g: G, w: number, h: number): void => {
    const r = rng(seed * 97 + 11),
      n = SPINES,
      k = w / n;
    g.fillStyle = '#17120f';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) {
      const f = FILMS[r.i(0, FILMS.length - 10)],
        [bg, fg] = SPINE[f.id] ?? ['#444', '#fff'],
        top = r() < 0.16 ? h * 0.05 : r.r(0, h * 0.02);
      if (r() < 0.05) continue;
      g.save();
      g.translate(i * k, top);
      g.fillStyle = bg;
      g.fillRect(0.6, 0, k - 1.2, h);
      g.fillStyle = 'rgba(255,255,255,.16)';
      g.fillRect(0.6, 0, k * 0.16, h);
      g.fillStyle = 'rgba(0,0,0,.25)';
      g.fillRect(k * 0.86, 0, k * 0.1, h);
      g.translate(k / 2, h * 0.5);
      g.rotate(Math.PI / 2);
      g.fillStyle = fg;
      fit(g, f.t, -h * 0.04, 0.5, h * 0.76, k * 0.66, i % 3 ? F.cap : F.ov, i % 3 ? 400 : 800);
      g.restore();
      g.fillStyle = i % 4 === 1 ? '#f2d25a' : '#e8e2d0';
      g.fillRect(i * k + 1.6, h * 0.86, k - 3.2, h * 0.08);
    }
  };
const strip = (t: string, bg: string, fg: string) => card(t, { bg, fg, k: 0.94, rim: 'rgba(60,40,20,.35)' });
const SIGN: Record<ShelfId, [string, string]> = {
  kiss: ['#f3c6c4', '#9a2432'],
  leave: ['#c9d3dc', '#2f4560'],
  far: ['#ecc98a', '#7a3a14'],
  bed: ['#2a2530', '#d8f0d0'],
  space: ['#2b3d74', '#ffe08a'],
  car: ['#ffe27a', '#1f5a8a'],
  loud: ['#e8502a', '#fff4d8'],
  true: ['#dfe6dc', '#24443a'],
  rain: ['#d8d8d4', '#2a2a2e'],
  suomi: ['#f4f1e6', '#1f4a8a'],
};
const popcorn = (g: G, w: number, h: number) => {
  g.fillStyle = '#b5261c';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) {
    g.fillStyle = 'rgba(255,220,120,.9)';
    g.beginPath();
    g.arc(6 + (i * (w - 12)) / 25, 5, 2.2, 0, TAU);
    g.arc(6 + (i * (w - 12)) / 25, h - 5, 2.2, 0, TAU);
    g.fill();
  }
  g.fillStyle = '#ffe9a8';
  fit(g, 'Popcorn', w / 2, h * 0.54, w * 0.8, h * 0.72, F.cap);
};
const spiral = (g: G, w: number, h: number) => {
  g.fillStyle = '#d8762e';
  g.fillRect(0, 0, w, h);
  g.translate(w / 2, h / 2);
  g.lineCap = 'round';
  for (const [c, l] of [
    ['#7a3614', w * 0.075],
    ['#f2b46a', w * 0.02],
  ] as [string, number][]) {
    g.strokeStyle = c;
    g.lineWidth = l;
    g.beginPath();
    for (let a = 0; a < TAU * 3.1; a += 0.1) {
      const q = (a / (TAU * 3.1)) * w * 0.47;
      a ? g.lineTo(Math.cos(a) * q, Math.sin(a) * q) : g.moveTo(0, 0);
    }
    g.stroke();
  }
};
/** a girl on the hood of a car, in front of a very large screen */
const photo = (g: G, w: number, h: number) => {
  g.fillStyle = '#efe8d4';
  g.fillRect(0, 0, w, h);
  const k = w / 120;
  g.scale(k, k);
  g.fillStyle = '#4a463e';
  g.fillRect(6, 6, 108, h / k - 12);
  const q = g.createLinearGradient(0, 6, 0, 70);
  q.addColorStop(0, '#6a665c');
  q.addColorStop(1, '#a8a292');
  g.fillStyle = q;
  g.fillRect(6, 6, 108, 56);
  g.fillStyle = '#ece8da';
  g.fillRect(26, 14, 68, 32);
  g.fillStyle = '#2f2c27';
  g.fillRect(24, 46, 4, 14);
  g.fillRect(92, 46, 4, 14);
  g.fillRect(6, 58, 108, 24);
  g.fillStyle = '#8a8474';
  g.beginPath();
  g.roundRect(34, 58, 58, 12, 5);
  g.fill();
  g.fillStyle = '#c8c2b0';
  g.beginPath();
  g.roundRect(44, 49, 40, 11, 4);
  g.fill();
  g.fillStyle = '#d8b898';
  g.beginPath();
  g.arc(50, 45, 3.4, 0, TAU);
  g.fill();
  g.fillStyle = '#2a2620';
  g.fillRect(46.6, 41, 7, 3);
  g.fillStyle = '#e8e2d4';
  g.fillRect(47.4, 48, 5.4, 9);
};
/** what is on the back of her signs: she has written them on his */
const lahti = (a: string, b: string) => (g: G, w: number, h: number) => {
  g.fillStyle = '#6a4a34';
  g.fillRect(0, 0, w, h);
  const r = rng(a.length);
  for (let i = 0; i < 40; i++) {
    g.fillStyle = r() < 0.5 ? 'rgba(255,240,210,.05)' : 'rgba(0,0,0,.09)';
    g.fillRect(r() * w, r() * h, w * r.r(0.02, 0.1), 1);
  }
  g.strokeStyle = '#d8c090';
  g.lineWidth = 1.4;
  g.strokeRect(4, 4, w - 8, h - 8);
  g.fillStyle = '#ecd8a8';
  fit(g, a, w / 2, h * 0.38, w * 0.86, h * 0.44, F.cap);
  fit(g, b, w / 2, h * 0.76, w * 0.8, h * 0.24, F.ov, 600);
};
const poster = (w: number, h: number, id: string): Cell => ['big ' + id, w, h, cover(id)];
export const paper = () =>
  sheet('reel', 1424, 2048, () => [
    ...IDS.map((id): Cell => [id, 112, 168, cover(id)]),
    ...(Object.keys(SHELVES) as ShelfId[]).map((k): Cell => ['sign ' + k, 300, 54, strip(SHELVES[k], ...SIGN[k])]),
    ...[0, 1, 2, 3].map((i): Cell => ['spines' + i, 378, 99, spines(i)]),
    poster(216, 324, 'moose'),
    poster(216, 324, 'countess'),
    poster(216, 324, 'earl'),
    /* over the shelves on the right, one for each; and on the counter's front */
    ...['robot', 'truck', 'waving', 'squint', 'row', 'canoe', 'silo'].map((id) => poster(148, 222, id)),
    ['back car', 300, 54, lahti('Rubber boots', 'Sold in pairs. Do not ask again.')],
    ['back true', 300, 54, lahti('Men’s 13 and up', 'Ask for Mr. Lahti. He will need a minute.')],
    ['popcorn', 200, 48, popcorn],
    ['spiral', 128, 128, spiral],
    ['photo', 128, 88, photo],
    ['pelto', 200, 30, card('PELTO’S DRIVE-IN', { bg: '#b5261c', fg: '#ffe9a8', font: F.ov, wt: 800 })],
    ['tina', 180, 270, cover(PICK.mon)],
    ['tag', 100, 140, loanTag(false)],
    ['photoback', 136, 96, card(['1961. Tina, 6.', 'Car fourteen.'], { bg: '#a8855a', fg: '#4a3220', k: 0.62, rim: '#8a6a44' })],
    ['never', 96, 60, card(['Never rewound', '25¢'], { bg: '#f4f1e6', fg: '#b3261e' })],
    ['same', 300, 56, strip('The same ones again', '#e8dfc8', '#4a3a2a')],
    ['can', 130, 104, card(['Old Marrow, Oct. ’51', '2 of 2', 'DUE THURSDAY'], { bg: '#ead9a4', fg: '#24202a', k: 0.8 })],
    [
      'due',
      130,
      170,
      card(['Due back', 'Duluth, Maki', 'Gulls, Brandt', 'Mayor, Hale', 'Gulls, Brandt'], { ruled: true, align: 'left', k: 0.66, head: '#8c2f24' }),
    ],
    ['cards', 120, 48, card('MEMBERS', { bg: '#e8dcb8', fg: '#8c2f24', font: F.ov, wt: 800, rim: '#8c2f24' })],
    [
      'rules',
      170,
      120,
      card(['$2.00 a night', 'Three if you tell me how it ends', 'Never rewound  25¢', 'Loved it  tell me'], {
        align: 'left',
        bg: '#f6ecc8',
        fg: '#3a2a1c',
        k: 0.74,
      }),
    ],
    ['open', 190, 84, card(['Open noon to nine', 'Ten if it’s good'], { bg: '#f4ead0', fg: '#1f3b38' })],
    ['today', 230, 96, card(['Two for one', 'on Mondays'], { bg: '#ffe27a', fg: '#8c2f24', tape: true })],
    ['door', 230, 96, card(['Videos. Popcorn.', 'A few shoes.'], { bg: '#f4ead0', fg: '#1f3b38' })],
    ['shoes', 120, 60, card(['SHOES $2', 'mostly left'], { bg: '#c9a878', fg: '#2a1c12' })],
    ['rewind', 200, 68, card(['Please rewind.', 'He has a bad arm.'], { bg: '#fffaf0', fg: '#b3261e', tape: true })],
    [
      'lyric',
      150,
      74,
      card(['LYRIC THEATRE', 'Newsreel. One reel.', 'Due back Nov. 3, 1951'], { bg: '#e2d3a4', fg: '#24202a', font: F.cp, wt: 700, k: 0.7 }),
    ],
    ['returns', 150, 44, card('Returns', { bg: '#c8a24a', fg: '#2a1c0e', font: F.cap })],
    ['pick', 160, 60, card(['Tina’s pick', 'every week'], { bg: '#f6ecc8', fg: '#b3261e' })],
    ['flag', 90, 40, card('2.00', { bg: '#1a1f1c', fg: '#ffcf6a', font: F.ov, wt: 800 })],
    ['beads', 230, 50, card('Finnish. Please knock.', { bg: '#f4f1e6', fg: '#1f4a8a' })],
    ['out', 60, 28, card('OUT', { bg: '#e8742a', fg: '#fff6e0', font: F.ov, wt: 800 })],
    ['week', 260, 84, card(['Not this week.', 'T. P.'], { bg: '#f4f1e6', fg: '#2a2a3a' })],
    ['size', 150, 60, card(['Lahti’s Shoes', 'since 1938'], { bg: '#5a4a3a', fg: '#d8c49a', font: F.cap })],
    ['case', 100, 30, card('REWOUND', { bg: '#f4f1e6', fg: '#b3261e', font: F.ov, wt: 800 })],
  ]);
/** what the counter says: changes with the day */
export const TODAY: Record<'mon' | 'wed' | 'sat', string[]> = {
  mon: ['Two for one', 'on Mondays'],
  wed: ['No late fees', 'till Toby Maki is home'],
  sat: ['Late fees are back.', 'So is Toby.'],
};
/** Tina's pick, by day */
export const PICK: Record<'mon' | 'wed' | 'sat', string> = { mon: 'fence', wed: 'line', sat: 'comet' };
/** the tag on the popcorn machine. For a long time nobody has filled in the last line */
export const loanTag =
  (done: boolean) =>
  (g: G, w: number, h: number): void => {
    g.fillStyle = '#d9b77a';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#7a5a34';
    g.beginPath();
    g.arc(w / 2, h * 0.09, w * 0.05, 0, TAU);
    g.fill();
    g.fillStyle = '#b5261c';
    fit(g, 'PELTO’S DRIVE-IN', w / 2, h * 0.24, w * 0.86, h * 0.1, F.ov, 800);
    g.fillStyle = '#3a2a1c';
    fit(g, 'On loan to', w / 2, h * 0.38, w * 0.7, h * 0.09, F.cp);
    fit(g, 'T. Pelto', w / 2, h * 0.52, w * 0.8, h * 0.15, F.mk);
    fit(g, 'Until', w / 2, h * 0.67, w * 0.7, h * 0.09, F.cp);
    g.fillRect(w * 0.12, h * 0.9, w * 0.76, 1.2);
    if (done) {
      g.fillStyle = '#24406a';
      fit(g, 'she’s done with it. W.', w / 2, h * 0.82, w * 0.84, h * 0.13, F.mk);
    }
  };
/** the shop as one sees it from across the street */
export const view = (g: G, w: number, h: number, lit: boolean) => {
  const q = g.createLinearGradient(0, 0, 0, h);
  q.addColorStop(0, lit ? '#fff0cf' : '#cdbb96');
  q.addColorStop(0.45, '#8a6a52');
  q.addColorStop(1, '#2c2228');
  g.fillStyle = q;
  g.fillRect(0, 0, w, h);
  /* the front of the shop runs from the left edge (as you look in) to the right; shelves, then shelves behind them */
  const put = (id: string, x: number, y: number, s: number) => {
    g.save();
    g.translate(x, y);
    g.beginPath();
    g.rect(0, 0, s, s * 1.5);
    g.clip();
    cover(id)(g, s, s * 1.5);
    g.restore();
  };
  const rows: ShelfId[] = ['rain', 'true', 'bed', 'space', 'loud', 'far', 'car', 'kiss'];
  g.fillStyle = 'rgba(40,26,20,.6)';
  g.fillRect(w * 0.04, h * 0.2, w * 0.74, h * 0.5);
  let n = 0;
  for (let y = 0; y < 3; y++)
    for (let x = 0; x < 26; x++) {
      const l = onShelf(rows[(x / 4 + y * 3) | 0] ?? 'car');
      put(l[n++ % l.length].id, w * 0.05 + x * w * 0.028, h * (0.23 + y * 0.155), w * 0.024);
    }
  for (let i = 0; i < 4; i++) {
    g.fillStyle = '#4a3428';
    g.fillRect(w * 0.04, h * (0.215 + i * 0.155) - 2, w * 0.74, 3);
  }
  /* the window itself */
  g.fillStyle = '#6a4a34';
  g.fillRect(0, h * 0.86, w, h * 0.14);
  put('moose', w * 0.1, h * 0.36, w * 0.115);
  put('row', w * 0.27, h * 0.56, w * 0.066);
  put('countess', w * 0.345, h * 0.56, w * 0.066);
  put('earl', w * 0.55, h * 0.5, w * 0.08);
  put('goose', w * 0.65, h * 0.6, w * 0.055);
  /* popcorn by the door */
  g.fillStyle = '#b5261c';
  g.fillRect(w * 0.93, h * 0.34, w * 0.07, h * 0.5);
  g.fillStyle = lit ? '#ffe9a0' : '#d8b468';
  g.fillRect(w * 0.937, h * 0.42, w * 0.06, h * 0.24);
};
