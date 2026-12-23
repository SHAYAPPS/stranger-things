// Everything in Kivela's Hardware that has words or a picture on it, on one sheet, and what is in the drawers
import { rng, TAU } from '../../../core/util';
import { calendar, DATE, type Day } from '../../../kit/current';
import { atlas, card, F, fit, grime, typed, type Day3, type G2, type Pt } from './parts';
/** the wall: 27 across, 12 up, which makes 324 */
export const COLS = 27,
  ROWS = 12;
export interface Drawer {
  /** what it says on the front, and so in the prompt */
  t: string;
  /** what is in it: the number of a thing (see THINGS in hardware.ts), or a word that means something special */
  in: number | string;
  /** the card inside, when it says more than the front */
  card?: string[];
  c: number;
  r: number;
}
const D = (t: string, inn: number | string, card?: string[]) => ({ t, in: inn, card });
const LIST = [
  D('Screws, left-handed', 0),
  D('Hooks without eyes', 1),
  D('Eyes without hooks', 11, ['They’ve met.', '-It didn’t work out.']),
  D('Hinges, squeaky', 2),
  D('Hinges, formerly squeaky', 2),
  D('Springs. Open slowly', 'springs'),
  D('Nails, straightened', 9, ['Dad, 1951 to 1968', '-One at a time.']),
  D('Washers. Not those', 5),
  D('A smaller drawer', 'smaller'),
  D('Dez, put it back', 'dez'),
  D('String, too short', 'string'),
  D('Lamp burners', 'burner', ['90¢', '-Since we opened.']),
  D('Knobs. Nobody’s', 3),
  D('Marbles', 'marbles', ['Found in here,', 'one at a time', '-since 1952']),
  D('Mousetraps', 'mouse', ['Retired']),
  D('Empty', 'empty', ['Told you.']),
  D('Keys to something', 7),
  D('Wing nuts', 13, ['My cousins', '-A. K.']),
  D('Spare hands, clock', 'hands', ['See Peltier', '-He won’t ask.']),
  D('Rubber bands', 'ball', ['One a day', '-since the paper started']),
  D('Fuses, blown', 'fuses', ['You never know.', '-I know.']),
  D('Casters, 1 of 4', 14),
  D('Buttons', 'buttons', ['People lose them', 'at the counter.', '-I think it’s the prices.']),
  D('Nobody knows', 'what', ['If you know,', 'don’t tell Arvo.', '-He likes wondering. Ma']),
  D('Nuts for bolts we never had', 10),
  D('Rakes, teeth only', 'teeth'),
  D('Chain, by the link', 8),
  D('For people who read every label', 'candy', ['Take one.', '-One.']),
  D('Bells. Shh', 'bells'),
  D('The one you need', 'empty', ['Sold it this morning.']),
  D('Pencils', 'pencils', ['Take one.', 'Bring it back.', '-You won’t.']),
  D('Cup hooks', 1),
  D('Brackets, nearly square', 4),
  D('Latches', 20),
  D('Bolts', 10),
  D('Bolts, the other kind', 10),
];
/** the one that has been stuck since 1979 */
export const STUCK = { c: 15, r: 3 };
/** spread over the part of the wall that arms reach */
export const DRAWERS: Drawer[] = (() => {
  const r = rng(17),
    out: Drawer[] = [],
    order = LIST.map((_, i) => i);
  /* the good ones do not all hang together */
  for (let i = order.length - 1; i > 0; i--) {
    const k = r.i(0, i);
    [order[i], order[k]] = [order[k], order[i]];
  }
  const taken = new Set([STUCK.c + '.' + STUCK.r]);
  order.forEach((k, i) => {
    const c = Math.min(COLS - 1, Math.floor((i * (COLS - 2)) / (order.length - 1)) + 1);
    let row = [2, 4, 1, 5, 3][i % 5];
    while (taken.has(c + '.' + row)) row = (row % 5) + 1;
    taken.add(c + '.' + row);
    out.push({ ...LIST[k], c, r: row });
  });
  return out;
})();

/** white, according to Arvo */
export const CHIPS: [string, string][] = [
  ['White', '#f4f0e6'],
  ['Old white', '#ece4d0'],
  ['Older white', '#e0d4b8'],
  ['Kitchen', '#e8d08c'],
  ['Kitchen, after', '#d8b868'],
  ['Butter, left out', '#f0d890'],
  ['Barn', '#8c2f24'],
  ['Barn, cheaper', '#a8543c'],
  ['Rust (saves time)', '#a0522c'],
  ['Pasty', '#c89858'],
  ['Deck', '#8a6a48'],
  ['Mud, wet', '#5a4634'],
  ['Spruce', '#2f4a3a'],
  ['Spruce, far', '#5a7a6c'],
  ['Pea soup, Thursday', '#8a9a4c'],
  ['Lake, June', '#4a86a0'],
  ['Lake, November', '#4a5a64'],
  ['Ice', '#d0e0e4'],
  ['Sunday suit', '#26303c'],
  ['Aunt', '#c8a0b4'],
  ['Hunter (be seen)', '#f07020'],
];
const chips: Pt = (g, w, h) => {
  g.fillStyle = '#f2ead6';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#8c2f24';
  fit(g, 'Upper Coat', w * 0.5, h * 0.065, w * 0.6, h * 0.09, F.cap);
  g.fillStyle = '#2a211a';
  fit(g, 'House paints. Dry by Tuesday.', w * 0.5, h * 0.128, w * 0.6, h * 0.036, F.ov, 700);
  CHIPS.forEach(([n, c], i) => {
    const x = w * (0.035 + 0.3233 * (i % 3)),
      y = h * (0.165 + 0.118 * Math.floor(i / 3));
    g.fillStyle = c;
    g.fillRect(x, y, w * 0.285, h * 0.074);
    g.fillStyle = 'rgba(255,255,255,.14)';
    g.fillRect(x, y, w * 0.285, h * 0.012);
    g.fillStyle = '#2a211a';
    fit(g, n, x + w * 0.1425, y + h * 0.094, w * 0.28, h * 0.034, F.ov, 700);
  });
  /* somebody has made up their mind, more than once */
  g.strokeStyle = 'rgba(40,60,140,.75)';
  g.lineWidth = 3;
  for (const i of [1, 2, 0]) {
    g.beginPath();
    g.ellipse(w * (0.035 + 0.3233 * i + 0.1425), h * 0.215, w * 0.155, h * 0.062, 0.03, 0, TAU);
    g.stroke();
    if (i) {
      g.beginPath();
      g.moveTo(w * (0.05 + 0.3233 * i), h * 0.18);
      g.lineTo(w * (0.29 + 0.3233 * i), h * 0.25);
      g.stroke();
    }
  }
  grime(g, w, h, 0.6, 21);
};
/** October 1975, from the same feed store, with the same cow: the days fall just as they do in 1986. Why buy a new one? */
export const cal =
  (d: Day): Pt =>
  (g, w, h) => {
    const H = h * 0.885;
    calendar(g, w, H, d, { 24: 'Lantern Night' });
    g.fillStyle = '#f0e8d4';
    g.fillRect(w * 0.12, H * 0.482, w * 0.76, H * 0.056);
    g.fillStyle = '#231d16';
    g.textBaseline = 'middle';
    fit(g, 'October', w * 0.4, H * 0.51, w * 0.34, H * 0.05, F.ov, 800);
    fit(g, '1975', w * 0.67, H * 0.51, w * 0.2, H * 0.05, F.ov, 800);
    g.strokeStyle = '#a8281c';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(w * 0.57, H * 0.522);
    g.lineTo(w * 0.77, H * 0.498);
    g.stroke();
    /* what he has written under it, on the back of a receipt */
    g.fillStyle = '#e6dcc0';
    g.fillRect(0, H, w, h - H);
    g.fillStyle = '#26408a';
    fit(g, 'Same days as this year.', w / 2, H + (h - H) * 0.32, w * 0.86, h * 0.042, F.mk);
    fit(g, 'I checked. Leave it. A.', w / 2, H + (h - H) * 0.74, w * 0.86, h * 0.042, F.mk);
    /* twenty years of paint shaker */
    g.fillStyle = 'rgba(150,104,40,.2)';
    g.fillRect(0, 0, w, h);
    grime(g, w, h, 1.1, 75);
  };
/** the store in Old Marrow, with the same wall of drawers. He has his father's ears */
const photo: Pt = (g, w, h) => {
  g.fillStyle = '#e8dfc8';
  g.fillRect(0, 0, w, h);
  g.save();
  g.beginPath();
  g.rect(w * 0.06, h * 0.07, w * 0.88, h * 0.74);
  g.clip();
  g.fillStyle = '#6a5c48';
  g.fillRect(0, 0, w, h);
  const r = rng(38);
  for (let y = 0; y < 9; y++)
    for (let x = 0; x < 17; x++) {
      g.fillStyle = `hsl(34 ${18 + r() * 8}% ${36 + r() * 14}%)`;
      g.fillRect(w * (0.075 + x * 0.051), h * (0.09 + y * 0.066), w * 0.046, h * 0.057);
      g.fillStyle = 'rgba(30,22,14,.75)';
      g.fillRect(w * (0.095 + x * 0.051), h * (0.112 + y * 0.066), w * 0.008, h * 0.016);
    }
  g.fillStyle = '#3a3024';
  g.fillRect(0, h * 0.62, w, h * 0.3);
  /* a man, a boy on a box, and somebody who came in for a nail */
  const man = (x: number, k: number, apron: boolean) => {
    g.fillStyle = '#241c14';
    g.beginPath();
    g.ellipse(w * x, h * 0.66, w * 0.062 * k, h * 0.2 * k, 0, 0, TAU);
    g.fill();
    if (apron) {
      g.fillStyle = '#c8bca4';
      g.fillRect(w * (x - 0.03 * k), h * (0.66 - 0.09 * k), w * 0.06 * k, h * 0.3);
    }
    const y = 0.66 - 0.245 * k;
    g.fillStyle = '#cdbb9c';
    g.beginPath();
    g.ellipse(w * x, h * y, w * 0.026 * k, h * 0.052 * k, 0, 0, TAU);
    g.ellipse(w * (x - 0.03 * k), h * y, w * 0.009, h * 0.02 * k, -0.4, 0, TAU);
    g.ellipse(w * (x + 0.03 * k), h * y, w * 0.009, h * 0.02 * k, 0.4, 0, TAU);
    g.fill();
    g.fillStyle = '#2c2218';
    g.beginPath();
    g.ellipse(w * x, h * (y - 0.036 * k), w * 0.027 * k, h * 0.026 * k, 0, Math.PI, TAU);
    g.fill();
    for (const s of [-1, 1]) g.fillRect(w * (x + s * 0.01 * k) - 1, h * (y - 0.004), 3, 3);
  };
  man(0.42, 1, true);
  man(0.56, 0.62, true);
  man(0.79, 0.94, false);
  g.fillStyle = '#5a4a34';
  g.fillRect(0, h * 0.72, w, h * 0.12);
  g.restore();
  g.fillStyle = '#3a2c1c';
  fit(g, 'Old Marrow, 1938. Same drawers.', w / 2, h * 0.87, w * 0.84, h * 0.07, F.mk);
  fit(g, 'Same ears.', w / 2, h * 0.945, w * 0.4, h * 0.055, F.mk);
  grime(g, w, h, 1, 38);
};
const enamel =
  (bg: string, fg: string, l: string[], font = F.cap): Pt =>
  (g, w, h) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = fg;
    g.lineWidth = h * 0.03;
    g.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h - h * 0.1);
    g.fillStyle = fg;
    l.forEach((t, i) => fit(g, t, w / 2, h * (0.12 + (0.76 * (i + 0.5)) / l.length), w * 0.86, (h * 0.66) / l.length, font, 800));
    /* chipped at the corners, where the screws are */
    g.fillStyle = '#3a2a20';
    for (const [x, y] of [
      [0.03, 0.07],
      [0.97, 0.08],
      [0.965, 0.93],
    ]) {
      g.beginPath();
      g.ellipse(w * x, h * y, h * 0.05, h * 0.035, 0.4, 0, TAU);
      g.fill();
    }
    grime(g, w, h, 0.7, l[0].length);
  };
const chalk = (l: string[], bg = '#26302c'): Pt => {
  const f = card(l, { bg, fg: '#ece6d4' });
  return (g, w, h) => (f(g, w, h), void 0);
};
/** how much cat */
export const slate = (d: Day3): Pt =>
  chalk(
    d === 'mon'
      ? ['#Herring', '14 lb 2 oz', '-Not for sale']
      : d === 'wed'
        ? ['#Herring', '0 lb 1 oz', '-That’s just the hair']
        : ['#Herring', '14 lb 6 oz', '-Out celebrating'],
  );
/** forty pumpkins, he wrote */
export const pumpkinCard = (d: Day3): Pt =>
  card(
    d === 'mon'
      ? ['#PUMPKINS', '10¢ each', '-Two for a nickel. I’m not proud.']
      : d === 'wed'
        ? ['#PUMPKINS', 'Take one.', 'Take a few.']
        : ['#PUMPKINS', 'Thank you.', '-There’s more in the back.'],
    { bg: '#f0e4c0', fg: '#a8381c', tape: true },
  );
/** the fifteenth of November */
export const daysLeft = (d: Day): Pt => {
  const n = 46 - DATE[d].n;
  return (g, w, h) => {
    for (const s of [0, 1]) {
      g.fillStyle = '#f0e8d0';
      g.fillRect(w * (0.02 + 0.5 * s), h * 0.03, w * 0.46, h * 0.94);
      g.fillStyle = '#1c1814';
      fit(g, String(n)[s], w * (0.25 + 0.5 * s), h * 0.53, w * 0.4, h * 0.82, F.ov, 900);
      g.fillStyle = '#3a2a20';
      g.beginPath();
      g.arc(w * (0.25 + 0.5 * s), h * 0.085, h * 0.028, 0, TAU);
      g.fill();
    }
  };
};
/** whoever rode the ladder from one end to the other in less, and when */
export const record = (who = 'A. K.', sec = 2.9, year = 1961): Pt => chalk([`${who}  ${sec.toFixed(1)} sec`, `-${year}`], '#5a4630');
const can =
  (bg: string, fg: string, a: string, b: string): Pt =>
  (g, w, h) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.fillStyle = fg;
    g.fillRect(0, h * 0.08, w, h * 0.05);
    g.fillRect(0, h * 0.87, w, h * 0.05);
    fit(g, a, w / 2, h * 0.38, w * 0.8, h * 0.3, F.cap);
    fit(g, b, w / 2, h * 0.68, w * 0.74, h * 0.16, F.ov, 800);
  };
const small =
  (seed: number): Pt =>
  (g, w, h) => {
    const r = rng(seed);
    g.fillStyle = r.pick(['#ece0c4', '#e0d2b0', '#d8c8a0', '#f0e8d4', '#c8b890']);
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(60,40,24,.6)';
    g.lineWidth = 1.5;
    g.strokeRect(1, 1, w - 2, h - 2);
    g.fillStyle = '#2a211a';
    const t = r.pick(['No. 8', '¼ × 2', '3/16', 'brass', 'No. 10', 'odd', '½ in.', 'steel', 'zinc', '2 in.', 'No. 6', 'misc.']);
    fit(g, t, w / 2, h * 0.52, w * 0.86, h * 0.7, r() < 0.5 ? F.mk : F.cp, 700);
  };
const board: Pt = (g, w, h) => {
  g.fillStyle = '#3a2418';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 64; i++) {
    g.fillStyle = (i + Math.floor(i / 8)) % 2 ? '#2a1c16' : '#c8443a';
    g.fillRect(w * (0.05 + (i % 8) * 0.1125), h * (0.05 + Math.floor(i / 8) * 0.1125), w * 0.1125, h * 0.1125);
  }
  grime(g, w, h, 1, 64);
};
/** the shapes of the tools on the board behind them. One of them has been out since spring */
const antler: Pt = (g, w, h) => {
  g.fillStyle = '#f07020';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#1c1410';
  fit(g, 'DAYS', w / 2, h * 0.12, w * 0.6, h * 0.14, F.ov, 900);
  fit(g, 'to deer season', w / 2, h * 0.87, w * 0.84, h * 0.13, F.cap);
  g.strokeStyle = '#1c1410';
  g.lineCap = 'round';
  for (const s of [-1, 1]) {
    g.lineWidth = h * 0.022;
    g.beginPath();
    g.moveTo(w * (0.5 + s * 0.36), h * 0.74);
    g.quadraticCurveTo(w * (0.5 + s * 0.46), h * 0.5, w * (0.5 + s * 0.4), h * 0.22);
    g.stroke();
    g.lineWidth = h * 0.016;
    for (const [a, b] of [
      [0.6, 0.31],
      [0.46, 0.32],
      [0.33, 0.33],
    ]) {
      g.beginPath();
      g.moveTo(w * (0.5 + s * 0.425), h * a);
      g.lineTo(w * (0.5 + s * b), h * (a - 0.1));
      g.stroke();
    }
  }
  grime(g, w, h, 0.5, 15);
};
/** the side of a cardboard box: what the factory printed, and what Arvo thought about it */
const CARTONS: [print: string, note: string][] = [
  ['DOORKNOBS', 'left'],
  ['MISC.', 'heavy'],
  ['MISC.', 'heavier'],
  ['STOVE BOLTS', 'some have nuts'],
  ['LAMP WICK', 'last box. Ever?'],
  ['HINGES', 'they know'],
  ['ICE CREEPERS', 'pairs, mostly'],
  ['CORKS', 'count again'],
];
const carton =
  ([print, note]: [string, string], i: number): Pt =>
  (g, w, h) => {
    g.fillStyle = ['#b8986a', '#a8885a', '#c0a070'][i % 3];
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(236,216,170,.5)';
    g.fillRect(w * 0.44, 0, w * 0.12, h * 0.2);
    g.fillStyle = '#4a2c18';
    fit(g, print, w * 0.5, h * 0.42, w * 0.86, h * 0.3, F.ov, 700);
    g.fillRect(w * 0.07, h * 0.62, w * 0.86, 2);
    g.fillStyle = '#26408a';
    fit(g, note, w * 0.5, h * 0.79, w * 0.8, h * 0.22, F.mk);
    grime(g, w, h, 0.7, i + 3);
  };
export const hardwareArt = () =>
  atlas('hardware', 2048, () => {
    const o: Record<string, [number, number, Pt]> = {
      chips: [620, 720, chips],
      cal: [270, 408, cal('mon')],
      photo: [400, 280, photo],
      board: [256, 256, board],
      deer: [320, 300, antler],
      days: [190, 130, daysLeft('mon')],
      pump: [330, 220, pumpkinCard('mon')],
      slate: [250, 170, slate('mon')],
      record: [270, 90, record()],
      plate: [
        420,
        96,
        (g, w, h) => (
          (g.fillStyle = '#b08a48'),
          g.fillRect(0, 0, w, h),
          (g.fillStyle = '#2c1e0c'),
          fit(g, '324 drawers. 323 of them open.', w / 2, h * 0.34, w * 0.9, h * 0.34, F.cap),
          fit(g, 'Moved up the hill in 1952, full. Nothing spilled. (One spring.)', w / 2, h * 0.72, w * 0.92, h * 0.22, F.ov, 700)
        ),
      ],
      stuck: [150, 74, card(['STUCK', '-Will fix. ’79'], { bg: '#f0e4c0', fg: '#a8281c' })],
      label: [260, 74, card([''], {})],
      inside: [360, 210, card([''], {})],
      bell: [230, 150, card(['Ring once.', '#ONCE._'], { bg: '#f4ecd4', fg: '#a8281c' })],
      ding: [260, 120, card(['Bell’s broke.', 'Please say “ding.”'], { bg: '#f0e4c0' })],
      bulbs: [380, 110, enamel('#1c3a5a', '#f4ecd4', ['LIGHT BULBS'])],
      bulbp: [250, 100, card(['79¢. Colored, 89¢.', '-Clear: ask.'], { bg: '#f4ecd4' })],
      all: [190, 110, card(['ALL of them', '-Ask first. (Don’t ask.)'], { bg: '#f4ecd4', fg: '#26408a' })],
      test: [250, 100, card(['Test yours here.', '-Look away. Everybody looks.'], { bg: '#f0e4c0' })],
      shovel: [250, 150, card(['SNOW SHOVELS', '#You will._'], { bg: '#e8f0f0', fg: '#26408a' })],
      keep: [230, 120, card(['#NOT FOR SALE', '-That’s Friday. H. K.'], { bg: '#f4ecd4', fg: '#a8281c' })],
      under: [260, 170, card(['I saw that.', '-Put it back the way it was.', '-H. K.'], { bg: '#f4ecd4', fg: '#26408a' })],
      forgot: [230, 120, card(['FORGOT', '-Is one of these you?'], { bg: '#f4ecd4' })],
      door: [230, 130, card(['Door sticks.', 'Lean on it.', '-Will plane it. ’79'], { bg: '#f4ecd4', tape: true })],
      back: [250, 130, card(['LUMBER', 'Mind your head.', '-Mind mine.'], { bg: '#e8d8b0' })],
      keys: [250, 130, enamel('#c89028', '#1c1410', ['KEYS CUT 35¢', 'We don’t ask.'], F.ov)],
      shaker: [250, 110, card(['PAINT SHAKER', '-Hold on to something.'], { bg: '#f4ecd4', fg: '#26408a' })],
      wire: [220, 110, card(['Wire 4¢ a foot', '-My foot. It’s a 12.'], { bg: '#f0e4c0' })],
      rope: [220, 110, card(['Rope by the yard', '-or by mistake'], { bg: '#f0e4c0' })],
      canoe: [250, 120, card(['SOLD, 1971', '-Not picked up'], { bg: '#e0c890', fg: '#a8281c' })],
      move: [230, 100, card(['Arvo’s move', '-since April'], { bg: '#f4ecd4' })],
      vest: [230, 120, card(['VESTS $4', '-So you come back.'], { bg: '#f4ecd4', fg: '#a8381c' })],
      yard: [300, 60, card(['one yard, more or less'], { bg: '#c89858', fg: '#2a1c10' })],
      gil: [150, 70, card(['Gil has it'], { bg: '#f4ecd4', fg: '#26408a' })],
      gil2: [150, 70, card(['Gil has it still'], { bg: '#f4ecd4', fg: '#a8281c' })],
      order: [230, 270, typed(['ORDER No. 118', '', 'pumpkins', 'QTY  40', '', 'shipped: 400', '', 'Have a great fall!'])],
      n6: [120, 70, card(['6d 39¢'], { bg: '#f0e4c0' })],
      n8: [120, 70, card(['8d 39¢'], { bg: '#f0e4c0' })],
      n16: [120, 70, card(['16d 41¢'], { bg: '#f0e4c0' })],
      nup: [150, 70, card(['bent, 5¢'], { bg: '#f0e4c0' })],
      can0: [230, 120, can('#e8e0cc', '#8c2f24', 'Upper Coat', 'EXTERIOR')],
      can1: [230, 120, can('#2f4a5a', '#f0e4c0', 'Upper Coat', 'INTERIOR')],
      can2: [230, 120, can('#d8a030', '#2a1c10', 'Good Enough', 'FLOOR & PORCH')],
      can3: [230, 120, can('#3a5a40', '#f0e4c0', 'Old Boat', 'SPAR VARNISH')],
      tin0: [150, 90, can('#1c1c20', '#e8c050', 'Kettle Black', 'STOVE POLISH')],
      tin1: [150, 90, can('#c84020', '#f8ecd0', 'Stay There', 'WOOD GLUE')],
      tin2: [150, 90, can('#e8e4d4', '#2a4a8a', 'Mouse Regret', 'SIX TRAPS')],
      tin3: [150, 90, can('#4a6a8a', '#f4f0e0', 'Not Today', 'RUST REMOVER')],
      grey: [90, 60, (g, w, h) => ((g.fillStyle = '#d8ccb0'), g.fillRect(0, 0, w, h))],
    };
    for (let i = 0; i < 12; i++) o['l' + i] = [88, 40, small(i + 1)];
    CARTONS.forEach((t, i) => (o['box' + i] = [168, 100, carton(t, i)]));
    return o;
  });

// ---------- the coffee tin
const paperBg = (g: G2, w: number, h: number) => {
  g.fillStyle = '#c8a878';
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(90,60,30,.16)';
  for (let i = 0; i < 26; i++) g.fillRect(0, (h * i) / 26, w, 1.5);
  g.fillStyle = 'rgba(40,20,8,.28)';
  g.beginPath();
  g.ellipse(w / 2, h * 0.78, w * 0.34, h * 0.05, 0, 0, TAU);
  g.fill();
};
/** one thing, a tag on a string, and what Arvo wrote on it */
const lost =
  (tag: string, f: (g: G2, w: number, h: number) => void): Pt =>
  (g, w, h) => {
    paperBg(g, w, h);
    g.save();
    g.lineJoin = g.lineCap = 'round';
    f(g, w, h);
    g.restore();
    g.save();
    g.translate(w * 0.5, h * 0.9);
    g.rotate(-0.02);
    g.fillStyle = '#f0e8d0';
    g.fillRect(-w * 0.43, -h * 0.065, w * 0.86, h * 0.13);
    g.fillStyle = '#2a211a';
    fit(g, tag, 0, 0, w * 0.8, h * 0.075, F.mk);
    g.restore();
  };
/** things people have left on the counter since 1952, with the tag that goes with them */
export const FORGOTTEN: { art: Pt; under: string }[] = [
  {
    under: 'He came back twice. For nails.',
    art: lost('Hat. Mr. Ostrander. 1974', (g, w, h) => {
      g.fillStyle = '#4a4438';
      g.beginPath();
      g.ellipse(w * 0.5, h * 0.62, w * 0.36, h * 0.07, 0, 0, TAU);
      g.fill();
      g.beginPath();
      g.moveTo(w * 0.3, h * 0.6);
      g.quadraticCurveTo(w * 0.3, h * 0.24, w * 0.42, h * 0.26);
      g.quadraticCurveTo(w * 0.5, h * 0.32, w * 0.58, h * 0.26);
      g.quadraticCurveTo(w * 0.7, h * 0.24, w * 0.7, h * 0.6);
      g.fill();
      g.fillStyle = '#1c1812';
      g.fillRect(w * 0.3, h * 0.53, w * 0.4, h * 0.065);
    }),
  },
  {
    under: 'The other one is at Lempi’s. They won’t swap.',
    art: lost('Mitten, left. Helmi', (g, w, h) => {
      g.fillStyle = '#a83a2c';
      g.beginPath();
      g.moveTo(w * 0.36, h * 0.72);
      g.quadraticCurveTo(w * 0.28, h * 0.2, w * 0.5, h * 0.18);
      g.quadraticCurveTo(w * 0.7, h * 0.2, w * 0.63, h * 0.72);
      g.fill();
      g.beginPath();
      g.ellipse(w * 0.71, h * 0.46, w * 0.055, h * 0.13, 0.5, 0, TAU);
      g.fill();
      g.strokeStyle = '#f0e0c0';
      g.lineWidth = 6;
      for (let k = 0; k < 3; k++) {
        g.beginPath();
        for (let i = 0; i < 9; i++) g.lineTo(w * (0.35 + i * 0.036), h * (0.36 + k * 0.1 + (i % 2) * 0.035));
        g.stroke();
      }
      g.fillStyle = '#7a2418';
      g.fillRect(w * 0.345, h * 0.66, w * 0.3, h * 0.08);
    }),
  },
  {
    under: 'Nobody has asked. Somebody must be chewing on one side.',
    art: lost('Teeth. Upper', (g, w, h) => {
      g.strokeStyle = '#d88078';
      g.lineWidth = h * 0.13;
      g.beginPath();
      g.arc(w * 0.5, h * 0.62, w * 0.23, Math.PI * 1.02, Math.PI * 1.98);
      g.stroke();
      g.fillStyle = '#f4eedc';
      for (let i = 0; i < 10; i++) {
        const a = Math.PI * (1.05 + (i * 0.9) / 9);
        g.save();
        g.translate(w * 0.5 + Math.cos(a) * w * 0.185, h * 0.62 + Math.sin(a) * w * 0.185);
        g.rotate(a + Math.PI / 2);
        g.beginPath();
        g.roundRect(-w * 0.027, -h * 0.02, w * 0.054, h * 0.085, 6);
        g.fill();
        g.restore();
      }
    }),
  },
  {
    under: 'Twelve-fifty. He said keep the change. It was all change.',
    art: lost('Checkbook. The Mayor', (g, w, h) => {
      g.save();
      g.translate(w * 0.5, h * 0.48);
      g.rotate(-0.08);
      g.fillStyle = '#2f4a3a';
      g.fillRect(-w * 0.33, -h * 0.17, w * 0.66, h * 0.34);
      g.fillStyle = '#e8f0dc';
      g.fillRect(-w * 0.3, -h * 0.13, w * 0.6, h * 0.26);
      g.fillStyle = '#26408a';
      fit(g, 'Pay to: more pasties', 0, -h * 0.05, w * 0.5, h * 0.05, F.mk);
      fit(g, '(don’t tell Fern)', 0, h * 0.04, w * 0.4, h * 0.045, F.mk);
      g.restore();
    }),
  },
  {
    under: 'He has been in. He looked at it and said it wasn’t his.',
    art: lost('Shopping list. Ray', (g, w, h) => {
      g.save();
      g.translate(w * 0.5, h * 0.45);
      g.rotate(0.05);
      g.fillStyle = '#f0ecd8';
      g.fillRect(-w * 0.2, -h * 0.29, w * 0.4, h * 0.58);
      g.fillStyle = '#2a211a';
      ['milk', 'bulb (clear)', 'fuse', 'talk to June', 'fuse'].forEach((t, i) =>
        fit(g, t, -w * 0.01, h * (-0.215 + i * 0.105), w * 0.33, h * 0.058, F.mk),
      );
      g.fillRect(-w * 0.1, -h * 0.218, w * 0.19, 4);
      g.fillRect(-w * 0.16, -h * 0.113, w * 0.3, 4);
      g.fillRect(-w * 0.1, -h * 0.008, w * 0.19, 4);
      g.fillRect(-w * 0.1, h * 0.202, w * 0.19, 4);
      g.restore();
    }),
  },
  {
    under: 'I wound it once. It went off at four in the morning. Never again.',
    art: lost('Egg timer. Fern has a new one', (g, w, h) => {
      g.fillStyle = '#e8dcc0';
      g.beginPath();
      g.ellipse(w * 0.5, h * 0.46, w * 0.19, h * 0.25, 0, 0, TAU);
      g.fill();
      g.fillStyle = '#c8b898';
      g.fillRect(w * 0.31, h * 0.45, w * 0.38, h * 0.02);
      g.fillStyle = '#a8281c';
      for (let i = 0; i < 9; i++) g.fillRect(w * (0.34 + i * 0.038), h * 0.485, 4, h * (i % 3 ? 0.02 : 0.04));
    }),
  },
  {
    under: 'It doesn’t fit anything in town. We tried. It took a summer.',
    art: lost('Key', (g, w, h) => {
      g.strokeStyle = '#c89838';
      g.lineWidth = h * 0.05;
      g.beginPath();
      g.arc(w * 0.32, h * 0.46, w * 0.085, 0, TAU);
      g.stroke();
      g.beginPath();
      g.moveTo(w * 0.41, h * 0.46);
      g.lineTo(w * 0.74, h * 0.46);
      g.moveTo(w * 0.72, h * 0.46);
      g.lineTo(w * 0.72, h * 0.56);
      g.moveTo(w * 0.64, h * 0.46);
      g.lineTo(w * 0.64, h * 0.53);
      g.stroke();
    }),
  },
];
