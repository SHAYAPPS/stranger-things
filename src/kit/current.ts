// The Marrow Current and the one wall calendar everybody got from the feed store. Every newspaper box, counter, doorstep and kitchen table shows the same
// front page on the same day, and every calendar the same October: ask here, never paint your own.
import { F, fit } from './signs';
import { rng } from '../core/util';
/** the day of the story. `week` is the Friday after, 31 October */
export type Day = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun' | 'week';
export const DAYS: Day[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun', 'week'];
export const DATE: Record<Day, { n: number; long: string }> = {
  mon: { n: 20, long: 'Monday, October 20, 1986' },
  tue: { n: 21, long: 'Tuesday, October 21, 1986' },
  wed: { n: 22, long: 'Wednesday, October 22, 1986' },
  thu: { n: 23, long: 'Thursday, October 23, 1986' },
  fri: { n: 24, long: 'Friday, October 24, 1986' },
  sat: { n: 25, long: 'Saturday, October 25, 1986' },
  sun: { n: 26, long: 'Sunday, October 26, 1986' },
  week: { n: 31, long: 'Friday, October 31, 1986' },
};
export interface Front {
  /** the big one, in capitals or not as it stands */
  head: string;
  sub: string;
  /** smaller items further down: a headline and one line */
  small: [string, string][];
  /** what the photograph shows, for painters who can: 'lake', 'boy' (the bad one of Toby), 'search' (lights on a shore), 'ditch', 'lanterns', 'dark', 'lamp' */
  photo: 'lake' | 'boy' | 'search' | 'ditch' | 'lanterns' | 'dark' | 'lamp';
}
/** there is no paper on Sundays: Saturday's is still on the step */
const FRONTS: Record<Exclude<Day, 'sun'>, Front> = {
  mon: {
    head: 'Lake down nine feet',
    sub: 'Old fence posts seen off the pier. “It’ll come back,” says dam',
    small: [
      ['Clocks go back Sunday', '“It is only an hour,” says Peltier'],
      ['Lantern Night: 214 paper boats', 'Wax still short, says committee'],
    ],
    photo: 'lake',
  },
  tue: {
    head: 'Boy, 9, missing',
    sub: 'Toby Maki did not come home. Bring a flashlight and a thermos',
    small: [
      ['Blue Heron open all night', 'Pay what you like'],
      ['School open, more or less', 'Nobody will be marked late'],
    ],
    photo: 'boy',
  },
  wed: {
    head: 'Still looking',
    sub: 'Meet at the school, seven o’clock. Bring a light, and a friend',
    small: [
      ['Everybody saw a porch light', 'Nobody saw a porch'],
      ['Posters at the drugstore', 'Tape at Kivela Hardware, free'],
    ],
    photo: 'search',
  },
  thu: {
    head: 'Drive-in owner in ditch',
    sub: '“It wasn’t there Monday,” says Pelto of street lamp',
    small: [
      ['County: not one of ours', 'Has not put one up since 1979'],
      ['Day three', 'Everybody who can walk is walking'],
    ],
    photo: 'ditch',
  },
  fri: {
    head: 'Lantern Night will go ahead',
    sub: 'Council votes 5 to 4. “He can see them from wherever he is”',
    small: [
      ['Bring your own candle', 'Bring one for somebody else'],
      ['Diver: “It’s on.”', 'Asks for a different lake'],
    ],
    photo: 'lanterns',
  },
  sat: {
    head: 'Home',
    sub: 'We had to set this one by hand; nobody could see the keys',
    small: [
      ['Lights out on Lantern Night', 'Whole town dark from eight till morning'],
      ['Clocks go back tonight', 'One hour, twice'],
    ],
    photo: 'dark',
  },
  week: {
    head: 'Thirty-six names',
    sub: 'County puts up its first lamp since 1979',
    small: [
      ['Lake coming back up', 'Two inches a day, says dam'],
      ['Clocks all agree', '“For once,” says Peltier'],
    ],
    photo: 'lamp',
  },
};
export const front = (d: Day): Front => FRONTS[d === 'sun' ? 'sat' : d];
/** headline and the line below it */
export const headline = (d?: Day): [string, string] => {
  const f = front(d ?? 'mon');
  return [f.head, f.sub];
};
const PAPER = '#e2dac4',
  INK = '#231d16';
/** the front page at any size (it is meant to be about 3 wide and 4 high). Small ones leave the small things out by themselves */
export function current(
  g: CanvasRenderingContext2D,
  w: number,
  h: number,
  d: Day,
  picture?: (g: CanvasRenderingContext2D, w: number, h: number) => void,
) {
  const f = front(d),
    big = d === 'sat' || d === 'sun',
    fine = w > 200;
  g.save();
  g.fillStyle = PAPER;
  g.fillRect(0, 0, w, h);
  g.fillStyle = INK;
  g.textBaseline = 'middle';
  fit(g, 'Marrow Current', w / 2, h * 0.066, w * 0.86, h * 0.085, F.cap);
  g.fillRect(w * 0.05, h * 0.118, w * 0.9, Math.max(1, h * 0.004));
  if (fine) {
    fit(g, DATE[d === 'sun' ? 'sat' : d].long, w * 0.05, h * 0.138, w * 0.5, h * 0.022, F.ov, 700, 'left');
    fit(g, '25 cents. Obituaries p. 4', w * 0.95, h * 0.138, w * 0.4, h * 0.022, F.ov, 700, 'right');
    g.fillRect(w * 0.05, h * 0.155, w * 0.9, 1);
  }
  /* one line if it is short, two if it is not */
  const words = f.head.split(' ');
  let y = h * 0.175;
  if (f.head.length > 15) {
    let k = 1;
    for (let i = 1; i < words.length; i++)
      if (Math.abs(words.slice(0, i).join(' ').length - f.head.length / 2) < Math.abs(words.slice(0, k).join(' ').length - f.head.length / 2)) k = i;
    fit(g, words.slice(0, k).join(' '), w / 2, y + h * 0.05, w * 0.9, h * 0.095, F.ov, 800);
    fit(g, words.slice(k).join(' '), w / 2, y + h * 0.14, w * 0.9, h * 0.095, F.ov, 800);
    y += h * 0.19;
  } else {
    const s = big ? 0.2 : 0.12;
    fit(g, big ? f.head.toUpperCase() : f.head, w / 2, y + h * s * 0.5, w * 0.9, h * s, F.ov, 800);
    y += h * s;
  }
  if (fine) fit(g, f.sub, w / 2, y + h * 0.022, w * 0.9, h * 0.034, F.ov, 600);
  y += h * (fine ? 0.05 : 0.02);
  /* the photograph on the left, columns nobody reads round it */
  const pw = w * 0.54,
    ph = h * 0.27;
  g.save();
  g.translate(w * 0.05, y);
  g.beginPath();
  g.rect(0, 0, pw, ph);
  g.clip();
  (picture ?? photo(f.photo))(g, pw, ph);
  g.restore();
  const r = rng(77 + DATE[d].n);
  const lines = (x: number, y0: number, cw: number, y1: number) => {
    g.fillStyle = 'rgba(35,29,22,.5)';
    for (let i = y0; i < y1; i += h * 0.0165) g.fillRect(x, i, cw * (r() < 0.18 ? r.r(0.4, 0.8) : 1), Math.max(1, h * 0.006));
  };
  lines(w * 0.63, y, w * 0.145, y + ph);
  lines(w * 0.805, y, w * 0.145, y + ph);
  y += ph + h * 0.025;
  f.small.forEach(([a, b], i) => {
    const x = w * (0.05 + i * 0.46),
      cw = w * 0.44;
    g.fillStyle = INK;
    if (fine) fit(g, a, x, y + h * 0.018, cw, h * 0.036, F.ov, 800, 'left');
    if (fine) fit(g, b, x, y + h * 0.05, cw, h * 0.024, F.ov, 600, 'left');
    lines(x, y + h * (fine ? 0.075 : 0.01), cw * 0.47, h * 0.97);
    lines(x + cw * 0.53, y + h * (fine ? 0.075 : 0.01), cw * 0.47, h * 0.97);
  });
  g.restore();
}
/** halftone pictures, drawn in greys: enough to know them across a room */
const photo = (k: Front['photo']) => (g: CanvasRenderingContext2D, w: number, h: number) => {
  const r = rng(k.length * 97 + k.charCodeAt(0)),
    sky = (a: string, b: string) => {
      const q = g.createLinearGradient(0, 0, 0, h);
      q.addColorStop(0, a);
      q.addColorStop(1, b);
      g.fillStyle = q;
      g.fillRect(0, 0, w, h);
    },
    glow = (x: number, y: number, s: number) => {
      const q = g.createRadialGradient(x, y, 0, x, y, s);
      q.addColorStop(0, 'rgba(240,234,216,.95)');
      q.addColorStop(1, 'rgba(240,234,216,0)');
      g.fillStyle = q;
      g.fillRect(x - s, y - s, s * 2, s * 2);
    };
  if (k === 'lake' || k === 'ditch') sky('#c4bfae', '#8e8876');
  else if (k === 'boy') sky('#b4ae9c', '#a29c8a');
  else sky('#57534a', '#2c2923');
  if (k === 'lake') {
    g.fillStyle = '#6c675a';
    g.fillRect(0, h * 0.42, w, h);
    g.fillStyle = '#a8a290';
    g.beginPath();
    g.moveTo(0, h);
    g.quadraticCurveTo(w * 0.4, h * 0.5, w, h * 0.78);
    g.lineTo(w, h);
    g.fill();
    g.fillStyle = '#38342c';
    for (let i = 0; i < 9; i++) g.fillRect(w * (0.12 + i * 0.09), h * (0.5 + i * 0.022), w * 0.012, h * (0.09 + i * 0.012));
  } else if (k === 'boy') {
    /* half of him is out of the picture. It is not a good one */
    g.fillStyle = '#4c473c';
    g.beginPath();
    g.ellipse(w * 0.66, h * 1.05, w * 0.24, h * 0.42, 0, 0, 7);
    g.fill();
    g.fillStyle = '#d8d2c0';
    g.beginPath();
    g.ellipse(w * 0.64, h * 0.46, h * 0.2, h * 0.25, 0.12, 0, 7);
    g.fill();
    g.fillStyle = '#5c5648';
    g.beginPath();
    g.ellipse(w * 0.65, h * 0.28, h * 0.22, h * 0.14, 0.12, 0, 7);
    g.fill();
    g.fillStyle = '#38342c';
    for (const x of [-0.07, 0.07]) (g.beginPath(), g.arc(w * 0.64 + h * x, h * 0.45, h * 0.018, 0, 7), g.fill());
    g.lineWidth = h * 0.014;
    g.strokeStyle = '#38342c';
    g.beginPath();
    g.arc(w * 0.64, h * 0.52, h * 0.08, 0.2, PI - 0.2);
    g.stroke();
  } else if (k === 'search') {
    g.fillStyle = '#1c1a16';
    g.fillRect(0, h * 0.7, w, h);
    for (let i = 0; i < 11; i++) glow(w * (0.06 + i * 0.088), h * (0.62 + 0.05 * (i % 3)), h * r.r(0.05, 0.11));
  } else if (k === 'ditch') {
    g.fillStyle = '#7a7464';
    g.fillRect(0, h * 0.66, w, h);
    g.save();
    g.translate(w * 0.5, h * 0.66);
    g.rotate(0.24);
    g.fillStyle = '#3c382e';
    g.fillRect(-w * 0.26, -h * 0.12, w * 0.52, h * 0.16);
    g.fillRect(-w * 0.14, -h * 0.26, w * 0.32, h * 0.16);
    g.fillStyle = '#b8b2a0';
    g.fillRect(-w * 0.11, -h * 0.23, w * 0.12, h * 0.1);
    g.fillRect(w * 0.03, -h * 0.23, w * 0.12, h * 0.1);
    g.fillStyle = '#24211a';
    for (const x of [-0.16, 0.16]) (g.beginPath(), g.arc(w * x, h * 0.05, h * 0.07, 0, 7), g.fill());
    g.restore();
  } else if (k === 'lanterns') {
    for (let i = 0; i < 10; i++) glow(w * (0.05 + i * 0.1), h * (0.24 + 0.1 * Math.sin(i * 0.7)), h * 0.12);
    g.fillStyle = '#14120e';
    g.fillRect(0, h * 0.78, w, h);
  } else if (k === 'dark') {
    /* a town with its lights off. Somebody has a candle */
    g.fillStyle = '#191712';
    for (let i = 0; i < 9; i++) {
      const x = (i / 9) * w,
        t = h * r.r(0.42, 0.6);
      g.fillRect(x, t, w / 9 + 1, h);
      g.beginPath();
      g.moveTo(x - 1, t);
      g.lineTo(x + w / 18, t - h * 0.1);
      g.lineTo(x + w / 9 + 1, t);
      g.fill();
    }
    glow(w * 0.58, h * 0.72, h * 0.08);
  } else {
    g.fillStyle = '#14120e';
    g.fillRect(0, h * 0.8, w, h);
    g.fillRect(w * 0.49, h * 0.22, w * 0.02, h * 0.6);
    g.fillRect(w * 0.49, h * 0.22, w * 0.14, h * 0.02);
    glow(w * 0.62, h * 0.28, h * 0.3);
  }
};
const PI = Math.PI;
/**
 * The calendar from Two Stump Feed & Seed: the same October, and the same cow, on every wall in Marrow. `day` crosses off what is over; `ring` puts a
 * pencil ring round some days ({ 24: 'Lantern Night' }); about 3 wide and 4 high
 */
export function calendar(g: CanvasRenderingContext2D, w: number, h: number, day: Day, ring: Record<number, string> = {}) {
  g.save();
  g.fillStyle = '#f0e8d4';
  g.fillRect(0, 0, w, h);
  g.save();
  g.beginPath();
  g.rect(w * 0.05, h * 0.04, w * 0.9, h * 0.38);
  g.clip();
  const q = g.createLinearGradient(0, 0, 0, h * 0.42);
  q.addColorStop(0, '#9fb8c0');
  q.addColorStop(0.6, '#e0cfa4');
  q.addColorStop(0.61, '#8f8240');
  q.addColorStop(1, '#6a5f2a');
  g.fillStyle = q;
  g.fillRect(0, 0, w, h * 0.42);
  /* the October cow. She has been October for eleven years */
  g.translate(w * 0.52, h * 0.27);
  const c = w * 0.0021;
  g.scale(c * 100, c * 100);
  g.fillStyle = '#f4ecdc';
  g.beginPath();
  g.ellipse(0, 0, 0.92, 0.42, 0, 0, 7);
  g.fill();
  for (const x of [-0.66, -0.42, 0.42, 0.66]) g.fillRect(x - 0.06, 0.2, 0.12, 0.62);
  g.beginPath();
  g.ellipse(-1.12, -0.3, 0.34, 0.2, 0.5, 0, 7);
  g.fill();
  g.fillStyle = '#4a2e20';
  for (const [x, y, a, b] of [
    [-0.3, -0.12, 0.3, 0.2],
    [0.42, 0.04, 0.26, 0.24],
    [0.1, 0.24, 0.16, 0.1],
    [-1.08, -0.4, 0.16, 0.1],
  ])
    (g.beginPath(), g.ellipse(x, y, a, b, 0.3, 0, 7), g.fill());
  g.fillStyle = '#e0a090';
  g.beginPath();
  g.ellipse(-1.36, -0.16, 0.13, 0.1, 0.5, 0, 7);
  g.fill();
  g.lineWidth = 0.05;
  g.strokeStyle = '#f4ecdc';
  g.beginPath();
  g.moveTo(0.88, -0.2);
  g.quadraticCurveTo(1.2, 0.1, 1.02, 0.55);
  g.stroke();
  g.restore();
  g.fillStyle = '#8a2e22';
  g.textBaseline = 'middle';
  fit(g, 'Two Stump Feed & Seed', w / 2, h * 0.455, w * 0.82, h * 0.045, F.cap);
  g.fillStyle = INK;
  fit(g, 'October 1986', w / 2, h * 0.51, w * 0.6, h * 0.05, F.ov, 800);
  const cw = (w * 0.9) / 7,
    ch = h * 0.075,
    y0 = h * 0.6;
  'SMTWTFS'.split('').forEach((l, i) => fit(g, l, w * 0.05 + cw * (i + 0.5), h * 0.56, cw * 0.7, h * 0.026, F.ov, 800));
  g.strokeStyle = 'rgba(35,29,22,.35)';
  g.lineWidth = Math.max(0.6, w * 0.0024);
  const today = DATE[day].n;
  for (let n = 1; n <= 31; n++) {
    /* the first was a Wednesday */
    const i = n + 2,
      x = w * 0.05 + cw * (i % 7),
      y = y0 + ch * Math.floor(i / 7);
    g.strokeRect(x, y, cw, ch);
    g.fillStyle = i % 7 === 0 ? '#a83a2c' : INK;
    fit(g, String(n), x + cw * 0.3, y + ch * 0.36, cw * 0.5, ch * 0.52, F.ov, 700);
    if (n < today) {
      g.save();
      g.strokeStyle = 'rgba(40,60,120,.75)';
      g.lineWidth = Math.max(1, w * 0.005);
      g.beginPath();
      g.moveTo(x + cw * 0.12, y + ch * 0.82);
      g.lineTo(x + cw * 0.86, y + ch * 0.16);
      g.stroke();
      g.restore();
    }
    if (ring[n] !== undefined) {
      g.save();
      g.strokeStyle = '#c0392b';
      g.lineWidth = Math.max(1, w * 0.006);
      g.beginPath();
      g.ellipse(x + cw * 0.5, y + ch * 0.5, cw * 0.52, ch * 0.5, -0.1, 0.3, 6.6);
      g.stroke();
      g.fillStyle = '#c0392b';
      if (ring[n]) fit(g, ring[n], x + cw * 0.5, y + ch * 0.8, cw * 1.3, ch * 0.26, F.mk);
      g.restore();
    }
  }
  g.restore();
}
/** where the box of a day is on that calendar, in shares of its width and height: x, y, w, h. For whoever writes something into it */
export const dayBox = (n: number): [number, number, number, number] => [
  0.05 + (0.9 / 7) * ((n + 2) % 7),
  0.6 + 0.075 * Math.floor((n + 2) / 7),
  0.9 / 7,
  0.075,
];
