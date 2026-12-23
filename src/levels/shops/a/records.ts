// The records in Sound Barn. Every band, title and sleeve is made up. A sleeve is painted from one line of data: a picture, three colours, a sticker.
import { PI, rng, TAU } from '../../../core/util';
import { F, fit, type G2, type Pt } from './parts';
export interface Rec {
  by: string;
  title: string;
  year: number;
  /** which picture */
  art: keyof typeof ART;
  /** background, second, third colour */
  c: [string, string, string];
  price: string;
  /** what the owner thinks, on the sticker or on the card behind it */
  says: string;
}
type Draw = (g: G2, s: number, c: [string, string, string], r: ReturnType<typeof rng>) => void;
const circle = (g: G2, x: number, y: number, r: number, c: string) => {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
};
const poly = (g: G2, c: string, p: number[]) => {
  g.fillStyle = c;
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.closePath();
  g.fill();
};
/** pictures on a square of side s */
const ART = {
  sun: (g, s, c) => {
    circle(g, s * 0.5, s * 0.52, s * 0.27, c[1]);
    for (let i = 0; i < 7; i++) {
      g.fillStyle = c[0];
      g.fillRect(0, s * (0.52 + i * 0.045), s, s * (0.006 + i * 0.004));
    }
    g.fillStyle = c[2];
    g.fillRect(0, s * 0.79, s, s * 0.21);
  },
  waves: (g, s, c) => {
    for (let k = 0; k < 7; k++) {
      g.fillStyle = k % 2 ? c[1] : c[2];
      g.beginPath();
      g.moveTo(0, s);
      for (let x = 0; x <= s; x += s / 40) g.lineTo(x, s * (0.42 + k * 0.085) + Math.sin(x / (s * 0.07) + k * 1.7) * s * 0.022);
      g.lineTo(s, s);
      g.fill();
    }
  },
  face: (g, s, c) => {
    /* somebody looking away */
    g.fillStyle = c[1];
    g.beginPath();
    g.ellipse(s * 0.5, s * 0.47, s * 0.17, s * 0.22, 0.12, 0, TAU);
    g.fill();
    g.beginPath();
    g.ellipse(s * 0.5, s * 1.0, s * 0.36, s * 0.27, 0, 0, TAU);
    g.fill();
    g.fillStyle = c[2];
    g.beginPath();
    g.ellipse(s * 0.44, s * 0.4, s * 0.19, s * 0.2, -0.3, PI * 0.78, PI * 2.05);
    g.fill();
    g.fillRect(s * 0.24, s * 0.42, s * 0.1, s * 0.34);
  },
  lines: (g, s, c, r) => {
    for (let i = 0; i < 15; i++) {
      g.fillStyle = i % 3 ? c[1] : c[2];
      g.fillRect(s * (0.05 + i * 0.061), s * (0.3 + 0.26 * Math.abs(Math.sin(i * 0.9 + r()))), s * 0.036, s);
    }
  },
  boat: (g, s, c) => {
    g.fillStyle = c[2];
    g.fillRect(0, s * 0.66, s, s * 0.34);
    poly(g, c[1], [s * 0.4, s * 0.655, s * 0.6, s * 0.655, s * 0.565, s * 0.71, s * 0.43, s * 0.71]);
    g.fillRect(s * 0.488, s * 0.5, s * 0.012, s * 0.16);
    circle(g, s * 0.73, s * 0.3, s * 0.045, c[1]);
  },
  tractor: (g, s, c) => {
    circle(g, s * 0.34, s * 0.68, s * 0.15, c[2]);
    circle(g, s * 0.34, s * 0.68, s * 0.08, c[0]);
    circle(g, s * 0.72, s * 0.74, s * 0.09, c[2]);
    circle(g, s * 0.72, s * 0.74, s * 0.045, c[0]);
    g.fillStyle = c[1];
    g.fillRect(s * 0.36, s * 0.5, s * 0.42, s * 0.16);
    g.fillRect(s * 0.3, s * 0.36, s * 0.2, s * 0.02);
    g.fillRect(s * 0.32, s * 0.36, s * 0.02, s * 0.2);
    g.fillRect(s * 0.47, s * 0.36, s * 0.02, s * 0.2);
    g.fillRect(s * 0.68, s * 0.38, s * 0.025, s * 0.13);
  },
  house: (g, s, c) => {
    g.fillStyle = c[2];
    g.fillRect(0, s * 0.76, s, s * 0.24);
    poly(g, c[1], [s * 0.3, s * 0.78, s * 0.3, s * 0.52, s * 0.5, s * 0.36, s * 0.7, s * 0.52, s * 0.7, s * 0.78]);
    g.fillStyle = c[0];
    g.fillRect(s * 0.38, s * 0.56, s * 0.08, s * 0.09);
    g.fillStyle = '#ffd98a';
    g.fillRect(s * 0.54, s * 0.56, s * 0.08, s * 0.09);
  },
  road: (g, s, c) => {
    poly(g, c[2], [s * 0.46, s * 0.46, s * 0.54, s * 0.46, s * 1.02, s, -s * 0.02, s]);
    for (let i = 0; i < 6; i++)
      poly(g, c[1], [
        s * 0.496,
        s * (0.5 + i * i * 0.017),
        s * 0.504,
        s * (0.5 + i * i * 0.017),
        s * (0.506 + i * 0.003),
        s * (0.52 + i * i * 0.021),
        s * (0.494 - i * 0.003),
        s * (0.52 + i * i * 0.021),
      ]);
  },
  bell: (g, s, c) => {
    g.fillStyle = c[1];
    g.beginPath();
    g.moveTo(s * 0.28, s * 0.76);
    g.quadraticCurveTo(s * 0.36, s * 0.7, s * 0.37, s * 0.52);
    g.quadraticCurveTo(s * 0.38, s * 0.33, s * 0.5, s * 0.32);
    g.quadraticCurveTo(s * 0.62, s * 0.33, s * 0.63, s * 0.52);
    g.quadraticCurveTo(s * 0.64, s * 0.7, s * 0.72, s * 0.76);
    g.fill();
    circle(g, s * 0.5, s * 0.79, s * 0.045, c[2]);
  },
  saw: (g, s, c) => {
    const p: number[] = [s * 0.1, s * 0.52];
    for (let i = 0; i <= 26; i++) p.push(s * (0.1 + i * 0.026), s * (i % 2 ? 0.71 : 0.67) - i * s * 0.002);
    p.push(s * 0.78, s * 0.45);
    poly(g, c[1], p);
    g.fillStyle = c[2];
    g.beginPath();
    g.ellipse(s * 0.83, s * 0.55, s * 0.09, s * 0.11, 0.2, 0, TAU);
    g.fill();
    circle(g, s * 0.83, s * 0.55, s * 0.045, c[0]);
  },
  grid: (g, s, c, r) => {
    for (let i = 0; i < 25; i++) {
      g.fillStyle = r() < 0.5 ? c[1] : r() < 0.5 ? c[2] : 'rgba(255,255,255,.12)';
      g.fillRect(s * (0.13 + (i % 5) * 0.152), s * (0.3 + Math.floor(i / 5) * 0.125), s * 0.13, s * 0.105);
    }
  },
  pines: (g, s, c, r) => {
    circle(g, s * 0.68, s * 0.34, s * 0.1, c[1]);
    for (let i = 0; i < 13; i++) {
      const x = s * (i / 12),
        h = s * r.r(0.22, 0.42);
      for (let k = 0; k < 4; k++)
        poly(g, c[2], [
          x - s * 0.02 * (k + 1.4),
          s * 0.86 - h + (h * (k + 1.6)) / 5,
          x,
          s * 0.86 - h + (h * k) / 5,
          x + s * 0.02 * (k + 1.4),
          s * 0.86 - h + (h * (k + 1.6)) / 5,
        ]);
    }
    g.fillStyle = c[2];
    g.fillRect(0, s * 0.8, s, s * 0.2);
  },
  hand: (g, s, c) => {
    g.fillStyle = c[1];
    g.beginPath();
    g.roundRect(s * 0.36, s * 0.52, s * 0.27, s * 0.3, s * 0.07);
    g.fill();
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.roundRect(s * (0.36 + i * 0.07), s * [0.35, 0.3, 0.32, 0.39][i], s * 0.056, s * 0.3, s * 0.028);
      g.fill();
    }
    g.save();
    g.translate(s * 0.37, s * 0.68);
    g.rotate(-0.8);
    g.beginPath();
    g.roundRect(-s * 0.03, -s * 0.19, s * 0.06, s * 0.22, s * 0.03);
    g.fill();
    g.restore();
    g.fillStyle = c[2];
    g.fillRect(s * 0.34, s * 0.82, s * 0.31, s * 0.18);
  },
  type: (g, s, c) => {
    g.fillStyle = c[1];
    g.fillRect(s * 0.08, s * 0.28, s * 0.84, s * 0.025);
    g.fillRect(s * 0.08, s * 0.86, s * 0.84, s * 0.025);
  },
  tube: (g, s, c) => {
    g.strokeStyle = c[1];
    g.lineWidth = s * 0.03;
    g.beginPath();
    for (let i = 0; i < 130; i++) {
      const a = i * 0.16,
        q = s * (0.03 + i * 0.0021);
      g.lineTo(s * 0.5 + Math.cos(a) * q, s * 0.58 + Math.sin(a) * q * 0.72);
    }
    g.stroke();
    circle(g, s * 0.5, s * 0.58, s * 0.03, c[2]);
  },
  fish: (g, s, c) => {
    g.fillStyle = c[1];
    g.beginPath();
    g.ellipse(s * 0.47, s * 0.57, s * 0.29, s * 0.13, 0, 0, TAU);
    g.fill();
    poly(g, c[1], [s * 0.7, s * 0.57, s * 0.9, s * 0.44, s * 0.87, s * 0.57, s * 0.9, s * 0.7]);
    circle(g, s * 0.28, s * 0.54, s * 0.022, c[0]);
    g.strokeStyle = c[2];
    g.lineWidth = s * 0.012;
    for (let i = 0; i < 5; i++) {
      g.beginPath();
      g.arc(s * (0.34 + i * 0.07), s * 0.57, s * 0.07, -0.9, 0.9);
      g.stroke();
    }
  },
  people: (g, s, c, r) => {
    for (let i = 0; i < 4; i++) {
      const x = s * (0.2 + i * 0.2),
        h = s * r.r(0.4, 0.5);
      circle(g, x, s * 0.88 - h, s * 0.055, c[1]);
      g.fillStyle = i % 2 ? c[2] : c[1];
      g.beginPath();
      g.roundRect(x - s * 0.075, s * 0.95 - h, s * 0.15, h, s * 0.05);
      g.fill();
    }
  },
  phone: (g, s, c) => {
    g.fillStyle = c[1];
    g.beginPath();
    g.roundRect(s * 0.29, s * 0.52, s * 0.42, s * 0.26, s * 0.06);
    g.fill();
    g.beginPath();
    g.roundRect(s * 0.23, s * 0.41, s * 0.54, s * 0.09, s * 0.045);
    g.fill();
    circle(g, s * 0.5, s * 0.65, s * 0.09, c[2]);
    for (let i = 0; i < 9; i++) circle(g, s * 0.5 + Math.cos(i * 0.6 - 1) * s * 0.063, s * 0.65 + Math.sin(i * 0.6 - 1) * s * 0.063, s * 0.013, c[1]);
  },
} satisfies Record<string, Draw>;
const R = (by: string, title: string, year: number, art: Rec['art'], c: Rec['c'], price: string, says: string): Rec => ({
  by,
  title,
  year,
  art,
  c,
  price,
  says,
});
export const RECORDS: Rec[] = [
  R('The Tall Herring', 'Nobody Rows Alone', 1978, 'boat', ['#1f3a4a', '#e8dcc0', '#2f6a78'], '$4', 'Side two. Always side two.'),
  R('Cassandra Voight', 'I Told You', 1977, 'face', ['#c8482c', '#2a1a1c', '#e8b85a'], '$5', 'She did, too.'),
  R('Motel Ice', 'Vacancy', 1983, 'lines', ['#141824', '#e85a8a', '#48c8d8'], '$6', 'Drums by a machine. Feelings by a different machine.'),
  R(
    'Birch & Daughters',
    'Kindling',
    1974,
    'pines',
    ['#d8a860', '#f4e4b8', '#4a3a24'],
    '$4',
    'Played it at my cousin’s wedding. They’re still married.',
  ),
  R('The Quiet Plumbers', 'Under the Sink', 1981, 'tube', ['#e8e0cc', '#2f6a5a', '#c8482c'], '$3', 'Eleven songs. One of them is on purpose.'),
  R('Hank Ollila', 'My Truck, My Wife, My Truck', 1968, 'road', ['#e8b050', '#f8ecc8', '#5a4030'], '$2', 'In that order.'),
  R('Fog Delay', 'All Flights', 1984, 'grid', ['#2a3440', '#8ab8c8', '#d8e4e8'], '$6', 'Good for snow. Bad for driving in it.'),
  R(
    'Sister Agatha’s Handbells',
    'Loud',
    1969,
    'bell',
    ['#3a2c5a', '#e8c050', '#f4e8cc'],
    '$1',
    'Nobody has ever brought this one back. Nobody has dared.',
  ),
  R('The Snow Tires', 'Rotate', 1980, 'tube', ['#c8d4d8', '#1c1c20', '#c8482c'], '$4', 'The bass player still owes me a bass.'),
  R(
    'Norma Bly',
    'Songs for Washing Up',
    1964,
    'hand',
    ['#e8a8a0', '#f8f0e0', '#5aa0a8'],
    '$3',
    'My mother’s copy. Not for sale. Fine, three dollars.',
  ),
  R('HEX KEY', 'Some Assembly', 1983, 'type', ['#101010', '#c8281c', '#e8e0d0'], '$5', 'Play at night, once, with the windows up.'),
  R(
    'Lower Locks Municipal Band',
    'Marches for a Short Street',
    1958,
    'people',
    ['#8c2f24', '#f0dcb0', '#d9a032'],
    '$1',
    'They have to turn round a lot.',
  ),
  R(
    'Orson Pell',
    'Live from the Loading Dock',
    1976,
    'house',
    ['#4a4438', '#c8b48c', '#2c2820'],
    '$4',
    'You can hear the truck back up in the third verse. It’s in key.',
  ),
  R('The Answering Machines', 'Nobody Home', 1985, 'phone', ['#f0e4c8', '#c8482c', '#2a2a30'], '$6', 'Wait for the tone. The tone is the hit.'),
  R('Nine-Finger Nilo', 'Accordion After the Accident', 1962, 'face', ['#d8c08c', '#5a3424', '#1c1c1c'], '$1', 'Better, honestly.'),
  R(
    'The Tin Umbrellas',
    'It’s Only Weather',
    1967,
    'waves',
    ['#6a8aa0', '#e8e4d8', '#3a5a78'],
    '$4',
    'It rains for nine minutes and then there’s a song.',
  ),
  R('Deer Crossing', 'Look Both Ways', 1985, 'road', ['#e8a82c', '#1c1c1c', '#3a3a34'], '$5', 'From here. Nearly. From Lower Locks.'),
  R('Baby Teeth', 'Under the Pillow', 1984, 'type', ['#e870a0', '#f8f4e8', '#48b8c8'], '$5', 'My niece has worn out two of these.'),
  R('Prof. Lindqvist', 'Test Tones for the Home, Vol. 4', 1973, 'grid', ['#e8e4d8', '#c8482c', '#2f6a78'], '$2', 'The dog leaves at 14,000.'),
  R('The Unsalted Sisters', 'Butter Side Up', 1972, 'people', ['#e8c868', '#a8482c', '#f8ecd0'], '$3', 'They are not sisters. They are salted.'),
  R('Big Lake', 'Small Boat', 1979, 'boat', ['#c8d8d8', '#8c2f24', '#4a7a8a'], '$4', 'Also available the other way round.'),
  R('Tiny Okkonen', 'The Big One', 1961, 'fish', ['#2f5a6a', '#d8c890', '#8c2f24'], '$2', 'Four sides about one fish.'),
  R('The Second Shift', 'Lunch at Midnight', 1970, 'house', ['#1c2438', '#5a6a8a', '#0e1420'], '$4', 'For people who drive home when it gets light.'),
  R('Rev. Al Nyquist', 'Sermons at 78, Played at 33', 1966, 'type', ['#2c3a2c', '#d8c890', '#e8e0cc'], '$1', 'He gets there in the end.'),
  R('Stereo Tractor', 'Left Field / Right Field', 1974, 'tractor', ['#8ab058', '#c8382c', '#2c2820'], '$4', 'Sit in the middle. It comes past.'),
  R('Ursula Frame', 'Both Hands', 1960, 'hand', ['#f0e8d8', '#2c2830', '#c8a050'], '$5', 'If you only buy one. I mean it.'),
  R('Blind Curve', 'Sound Horn', 1982, 'road', ['#3a2c4a', '#e8d048', '#1c1828'], '$3', 'Traded in four times by the same man.'),
  R(
    'The Ore Dock Chorus',
    'Sixteen Men, One Microphone',
    1955,
    'people',
    ['#5a4a3a', '#d8c8a8', '#8c5a3a'],
    '$2',
    'Fifteen of them wanted to stand in front.',
  ),
  R('Cold Storage', 'Best Before', 1986, 'lines', ['#d8e0e0', '#2a6a88', '#e8583a'], '$7', 'New. Three weeks old and I already know all of it.'),
  R('Dolly Ransom’s Saw', 'Teeth', 1971, 'saw', ['#a8b8a0', '#e8e4dc', '#7a4a2a'], '$2', 'You think you won’t cry at a saw.'),
  R('Various Loons', 'Dawn, Mostly', 1975, 'sun', ['#e89858', '#f8dca0', '#2c4a5a'], '$2', 'Filed under Vocal.'),
  R(
    'The Late Fees',
    'Due Back Thursday',
    1985,
    'type',
    ['#2a5a8a', '#f0e0b0', '#e85a3a'],
    '$5',
    'Tina across the way hates this one. I play it Thursdays.',
  ),
  R('Polka Kings of County Road 9', 'Again!', 1965, 'sun', ['#c8281c', '#f0d050', '#f8f0dc'], '10¢', 'Take it. Please. Take two.'),
  R('Lena Quist', 'Sweater Weather Waltz', 1963, 'waves', ['#e8d4c0', '#c87a8a', '#7a4a6a'], '$3', 'Every June bride for ten years. Ask around.'),
  R('Warm Front', 'Forty Percent Chance', 1982, 'grid', ['#c86a3a', '#f0c060', '#5a2c3a'], '$4', 'Of what, they never say.'),
  R(
    'The Porch Committee',
    'Minutes of the Last Meeting',
    1976,
    'house',
    ['#6a7a4a', '#f0e8cc', '#3a4428'],
    '$3',
    'Forty-one minutes, as it happens.',
  ),
];
/** paint one: `st` puts the owner's sticker on it */
export const cover =
  (x: Rec, st = true): Pt =>
  (g, w) => {
    const s = w,
      r = rng(x.title.length * 31 + x.by.length),
      dark = lum(x.c[0]) < 0.42;
    g.fillStyle = x.c[0];
    g.fillRect(0, 0, s, s);
    g.save();
    (ART[x.art] as Draw)(g, s, x.c, r);
    g.restore();
    const ink = dark ? '#f8f0dc' : '#1c1816',
      font = [F.cap, F.ov, F.cp, F.ov][(x.title.length + x.year) % 4],
      big = x.art === 'type';
    g.fillStyle = ink;
    fit(g, x.by, s / 2, s * 0.1, s * 0.86, s * 0.1, font, 800);
    if (big) {
      const q = x.title.split(' '),
        l = q.length > 2 ? [q.slice(0, Math.ceil(q.length / 2)).join(' '), q.slice(Math.ceil(q.length / 2)).join(' ')] : q;
      g.fillStyle = x.c[2];
      l.forEach((t, i) => fit(g, t, s / 2, s * (0.6 + (i - (l.length - 1) / 2) * 0.24), s * 0.84, s * 0.26, font, 800));
    } else fit(g, x.title, s / 2, s * 0.215, s * 0.8, s * 0.075, font, 600);
    /* the ring that a record leaves on its sleeve, and corners */
    g.strokeStyle = dark ? 'rgba(255,250,235,.10)' : 'rgba(60,30,10,.10)';
    g.lineWidth = s * 0.012;
    g.beginPath();
    g.arc(s * 0.505, s * 0.5, s * 0.455, 0, TAU);
    g.stroke();
    for (let i = 0; i < 9; i++) {
      g.fillStyle = `rgba(${dark ? '235,225,205' : '70,45,25'},${r.r(0.04, 0.12)})`;
      g.fillRect(r() * s, r() < 0.5 ? 0 : s * 0.985, r.r(2, s * 0.12), s * 0.015);
    }
    if (st) {
      g.save();
      g.translate(s * 0.845, s * 0.9);
      g.rotate(-0.12);
      circle(g, 0, 0, s * 0.085, '#f8e27a');
      g.fillStyle = '#8c1c14';
      fit(g, x.price, 0, s * 0.004, s * 0.14, s * 0.082, F.mk);
      g.restore();
    }
  };
const lum = (c: string) => {
  const n = parseInt(c.slice(1), 16);
  return (0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255)) / 255;
};
