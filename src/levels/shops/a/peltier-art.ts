// Everything painted for Peltier & Son: twenty dials, the cards, the watches nobody came back for, and what is scratched inside them
import type { Card } from './panels';
import { atlas, card, F, fit, grime, PI, rng, TAU, typed, type Day3, type G2, type Pt } from './parts';

const ROMAN = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
interface Dial {
  bg: string;
  ink: string;
  num: 'roman' | 'arabic' | 'quarters' | 'blocks' | 'dots';
  font?: string;
  wt?: number;
  /** how big the numbers are, as a part of the radius */
  size?: number;
  /** the ring the numbers stand on */
  ring?: string;
  /** the middle */
  mid?: string;
  /** the track of minutes: none, on the outside, or between two lines */
  track?: 0 | 1 | 2;
  name?: string;
  under?: string;
  small?: boolean;
  /** made to be read in the barber's mirror */
  back?: boolean;
  edge?: string;
}
/** one dial, painted right into the corners so that a disc can be cut out of it */
export const face =
  (o: Dial): Pt =>
  (g, w, h) => {
    const R = w / 2,
      r = rng(o.bg.length * 7 + (o.name || '').length * 13 + o.num.length);
    g.fillStyle = o.edge || o.bg;
    g.fillRect(0, 0, w, h);
    g.translate(R, h / 2);
    const disc = (k: number, c: string) => {
      g.fillStyle = c;
      g.beginPath();
      g.arc(0, 0, R * k, 0, TAU);
      g.fill();
    };
    disc(o.edge ? 0.95 : 1.5, o.bg);
    if (o.ring) disc(0.93, o.ring);
    if (o.mid) disc(o.ring ? 0.58 : 0.5, o.mid);
    g.strokeStyle = g.fillStyle = o.ink;
    if (o.track !== 0) {
      g.lineWidth = Math.max(0.8, w * 0.006);
      if (o.track === 2)
        for (const k of [0.94, 0.86]) {
          g.beginPath();
          g.arc(0, 0, R * k, 0, TAU);
          g.stroke();
        }
      for (let i = 0; i < 60; i++) {
        const a = (i / 60) * TAU,
          five = i % 5 === 0;
        g.lineWidth = w * (five ? 0.016 : 0.006);
        g.beginPath();
        g.moveTo(Math.sin(a) * R * (five && o.num === 'blocks' ? 0.72 : 0.86), -Math.cos(a) * R * (five && o.num === 'blocks' ? 0.72 : 0.86));
        g.lineTo(Math.sin(a) * R * 0.94, -Math.cos(a) * R * 0.94);
        g.stroke();
      }
    }
    if (o.num === 'blocks')
      for (let i = 0; i < 12; i++) {
        g.save();
        g.rotate((i / 12) * TAU);
        g.fillRect(-w * 0.021, -R * 0.93, w * 0.042, R * (i % 3 ? 0.22 : 0.3));
        g.restore();
      }
    else if (o.num === 'dots')
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        g.beginPath();
        g.arc(Math.sin(a) * R * 0.74, -Math.cos(a) * R * 0.74, R * (i % 3 ? 0.045 : 0.08), 0, TAU);
        g.fill();
      }
    else
      for (let i = 0; i < 12; i++) {
        if (o.num === 'quarters' && i % 3) {
          const a = (i / 12) * TAU;
          g.lineWidth = w * 0.016;
          g.beginPath();
          g.moveTo(Math.sin(a) * R * 0.64, -Math.cos(a) * R * 0.64);
          g.lineTo(Math.sin(a) * R * 0.8, -Math.cos(a) * R * 0.8);
          g.stroke();
          continue;
        }
        const k = o.back ? (12 - i) % 12 : i,
          s = w * 0.5 * (o.size ?? 0.27),
          a = (i / 12) * TAU,
          q = 0.84 - (o.size ?? 0.27) * 0.55;
        g.save();
        if (o.num === 'roman') {
          g.rotate(a);
          g.translate(0, -R * q);
          fit(g, ROMAN[k], 0, 0, w * 0.17, s, o.font || F.cp, o.wt ?? 700);
        } else {
          g.translate(Math.sin(a) * R * q, -Math.cos(a) * R * q);
          if (o.back) g.scale(-1, 1);
          fit(g, String(k || 12), 0, s * 0.05, w * 0.19, s, o.font || F.ov, o.wt ?? 700);
        }
        g.restore();
      }
    if (o.name) {
      g.save();
      if (o.back) g.scale(-1, 1);
      fit(g, o.name, 0, -R * 0.3, R * 0.8, R * 0.14, F.cap);
      if (o.under) fit(g, o.under, 0, -R * 0.16, R * 0.7, R * 0.085, F.ov, 600);
      g.restore();
    }
    if (o.small) {
      g.lineWidth = w * 0.005;
      g.beginPath();
      g.arc(0, R * 0.36, R * 0.19, 0, TAU);
      g.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        g.fillRect(Math.sin(a) * R * 0.16 - 0.6, R * 0.36 - Math.cos(a) * R * 0.16 - 0.6, 1.3, 1.3);
      }
    }
    /* sixty winters of coal smoke, more of it near the edge */
    const q = g.createRadialGradient(0, 0, R * 0.4, 0, 0, R);
    q.addColorStop(0, 'rgba(80,50,16,0)');
    q.addColorStop(1, 'rgba(70,42,12,.2)');
    g.fillStyle = q;
    g.fillRect(-R, -R, w, h);
    for (let i = 0; i < 7; i++) {
      g.fillStyle = `rgba(90,56,20,${r.r(0.04, 0.12)})`;
      g.beginPath();
      g.arc(r.r(-R, R), r.r(-R, R), r.r(1, 4), 0, TAU);
      g.fill();
    }
  };
/** brass, a ring of numbers, four corners of leaves and a moon that is nearly full */
const tall: Pt = (g, w, h) => {
  const q = g.createLinearGradient(0, 0, w, h);
  q.addColorStop(0, '#d8b466');
  q.addColorStop(0.5, '#b88c3c');
  q.addColorStop(1, '#d0a858');
  g.fillStyle = q;
  g.fillRect(0, 0, w, h);
  const cy = h - w / 2,
    R = w / 2;
  /* the arch: night, a lake, a moon */
  g.save();
  g.beginPath();
  g.arc(R, h - w, w * 0.3, PI, TAU);
  g.closePath();
  g.fillStyle = '#1c2c44';
  g.fill();
  g.clip();
  g.fillStyle = '#f0e2b0';
  g.beginPath();
  g.arc(R + w * 0.08, h - w - w * 0.13, w * 0.075, 0, TAU);
  g.fill();
  g.fillStyle = '#304a5c';
  g.fillRect(0, h - w - w * 0.05, w, w * 0.1);
  g.fillStyle = 'rgba(240,226,176,.6)';
  g.fillRect(R + w * 0.05, h - w - w * 0.035, w * 0.06, 2);
  g.restore();
  /* the corners */
  g.strokeStyle = '#7a5420';
  g.fillStyle = '#8a6228';
  g.lineWidth = w * 0.012;
  for (const [x, y, a] of [
    [0, h - w, 0],
    [w, h - w, 1],
    [w, h, 2],
    [0, h, 3],
  ]) {
    g.save();
    g.translate(x, y);
    g.rotate((a * PI) / 2);
    for (const s of [0, 1]) {
      g.beginPath();
      g.moveTo(w * 0.03, w * 0.03);
      if (s) g.quadraticCurveTo(w * 0.05, w * 0.12, w * 0.02, w * 0.2);
      else g.quadraticCurveTo(w * 0.12, w * 0.05, w * 0.2, w * 0.02);
      g.stroke();
      g.beginPath();
      g.ellipse(w * (s ? 0.05 : 0.13), w * (s ? 0.13 : 0.05), w * 0.035, w * 0.015, s ? 1.2 : 0.35, 0, TAU);
      g.fill();
    }
    g.beginPath();
    g.arc(w * 0.06, w * 0.06, w * 0.026, 0, TAU);
    g.fill();
    g.restore();
  }
  g.save();
  g.translate(0, cy - R);
  g.beginPath();
  g.arc(R, R, R * 0.93, 0, TAU);
  g.clip();
  face({ bg: '#c8a052', ring: '#efe6cc', mid: '#c09648', ink: '#241a10', num: 'roman', size: 0.25, track: 2, small: true })(g, w, w);
  g.restore();
};
/** who is quicker: the owl or you. The eyes are made of something else, they move */
const owl: Pt = (g, w, h) => {
  g.fillStyle = '#6a4424';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#8a5c30';
  for (let y = 0; y < 9; y++)
    for (let x = 0; x < 9; x++) {
      g.beginPath();
      g.arc(((x + (y % 2) / 2) * w) / 8, h * 0.42 + y * h * 0.07, w * 0.075, 0, PI);
      g.fill();
    }
  g.strokeStyle = '#3c2412';
  g.lineWidth = 1.4;
  for (let y = 0; y < 9; y++)
    for (let x = 0; x < 9; x++) {
      g.beginPath();
      g.arc(((x + (y % 2) / 2) * w) / 8, h * 0.42 + y * h * 0.07, w * 0.075, 0, PI);
      g.stroke();
    }
  g.fillStyle = '#d8a04a';
  for (const s of [0.29, 0.71]) {
    g.beginPath();
    g.arc(w * s, h * 0.22, w * 0.21, 0, TAU);
    g.fill();
  }
  g.fillStyle = '#e8772e';
  g.beginPath();
  g.moveTo(w * 0.43, h * 0.27);
  g.lineTo(w * 0.57, h * 0.27);
  g.lineTo(w * 0.5, h * 0.39);
  g.fill();
};
/** under glass in the door of a shelf clock: a bird on one leg in front of a lake, painted from behind */
const pane: Pt = (g, w, h) => {
  const q = g.createLinearGradient(0, 0, 0, h);
  q.addColorStop(0, '#e8b878');
  q.addColorStop(0.55, '#c8886a');
  q.addColorStop(0.56, '#4a6a74');
  q.addColorStop(1, '#2c444c');
  g.fillStyle = q;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = '#20282a';
  g.fillStyle = '#20282a';
  g.lineWidth = w * 0.02;
  g.beginPath();
  g.moveTo(w * 0.3, h * 0.9);
  g.lineTo(w * 0.32, h * 0.6);
  g.stroke();
  g.beginPath();
  g.ellipse(w * 0.35, h * 0.52, w * 0.13, h * 0.09, -0.4, 0, TAU);
  g.fill();
  g.beginPath();
  g.moveTo(w * 0.44, h * 0.48);
  g.quadraticCurveTo(w * 0.56, h * 0.36, w * 0.46, h * 0.24);
  g.lineTo(w * 0.64, h * 0.27);
  g.stroke();
  g.fillStyle = '#d8b050';
  g.fillRect(0, 0, w, h * 0.05);
  g.fillRect(0, h * 0.95, w, h * 0.05);
};
/** 1969: a man, a stool, a boy on it with one eye shut */
const photo: Pt = (g, w, h) => {
  g.fillStyle = '#e8dcc0';
  g.fillRect(0, 0, w, h);
  g.save();
  g.beginPath();
  g.rect(w * 0.06, h * 0.07, w * 0.88, h * 0.74);
  g.clip();
  const q = g.createLinearGradient(0, 0, w, h);
  q.addColorStop(0, '#a08a62');
  q.addColorStop(1, '#5c4a30');
  g.fillStyle = q;
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(40,28,16,.5)';
  for (let i = 0; i < 9; i++) {
    g.beginPath();
    g.arc(w * (0.12 + i * 0.1), h * (0.2 + (i % 3) * 0.05), w * 0.036, 0, TAU);
    g.fill();
  }
  const man = (x: number, y: number, k: number, c: string) => {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(x, y + h * 0.34 * k, w * 0.13 * k, h * 0.26 * k, 0, 0, TAU);
    g.fill();
    g.fillStyle = '#d8b890';
    g.beginPath();
    g.ellipse(x, y, w * 0.056 * k, h * 0.088 * k, 0, 0, TAU);
    g.fill();
  };
  man(w * 0.62, h * 0.33, 1, '#e8e2d0');
  man(w * 0.36, h * 0.47, 0.72, '#4a5a50');
  g.fillStyle = '#2c2016';
  g.fillRect(0, h * 0.72, w, h * 0.1);
  g.fillRect(w * 0.33, h * 0.455, w * 0.035, h * 0.03);
  g.strokeStyle = '#2c2016';
  g.lineWidth = 1.6;
  g.beginPath();
  g.arc(w * 0.62, h * 0.35, w * 0.022, 0.3, PI - 0.3);
  g.stroke();
  g.restore();
  g.fillStyle = '#3a2c1c';
  fit(g, 'Luc’s first. It ran for an hour.', w / 2, h * 0.905, w * 0.86, h * 0.09, F.mk);
};
const letter: Pt = (g, w, h) => {
  g.fillStyle = '#f2ead6';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(120,90,50,.3)';
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(w / 2, h * 0.44);
  g.lineTo(w, 0);
  g.stroke();
  g.fillStyle = '#28406a';
  fit(g, 'L. Peltier', w * 0.2, h * 0.13, w * 0.34, h * 0.09, F.mk);
  fit(g, 'Green Bay, Wis.', w * 0.21, h * 0.24, w * 0.36, h * 0.08, F.mk);
  fit(g, '555-0164', w * 0.17, h * 0.35, w * 0.26, h * 0.075, F.mk);
  fit(g, 'Mr. A. Peltier', w * 0.52, h * 0.53, w * 0.5, h * 0.14, F.mk);
  fit(g, 'Peltier & Son', w * 0.52, h * 0.69, w * 0.5, h * 0.14, F.mk);
  fit(g, 'Main Street, Marrow, Mich.', w * 0.52, h * 0.84, w * 0.58, h * 0.1, F.mk);
  g.fillStyle = '#7a3a34';
  g.fillRect(w * 0.83, h * 0.08, w * 0.12, h * 0.24);
  g.fillStyle = '#f0dcc0';
  g.fillRect(w * 0.845, h * 0.105, w * 0.09, h * 0.19);
  g.strokeStyle = 'rgba(30,24,30,.65)';
  g.lineWidth = 1.5;
  g.beginPath();
  g.arc(w * 0.74, h * 0.2, h * 0.14, 0, TAU);
  g.stroke();
  for (let i = 0; i < 4; i++) {
    g.beginPath();
    g.moveTo(w * 0.8, h * (0.12 + i * 0.05));
    g.bezierCurveTo(w * 0.86, h * (0.1 + i * 0.05), w * 0.9, h * (0.15 + i * 0.05), w * 0.97, h * (0.12 + i * 0.05));
    g.stroke();
  }
  g.fillStyle = 'rgba(30,24,30,.75)';
  fit(g, 'OCT 18', w * 0.74, h * 0.2, h * 0.22, h * 0.08, F.ov, 700);
  grime(g, w, h, 0.4, 5);
};
/** what was in it: a parking lot, and an arrow */
const lot: Pt = (g, w, h) => {
  g.fillStyle = '#f4f0e6';
  g.fillRect(0, 0, w, h);
  g.save();
  g.beginPath();
  g.rect(w * 0.05, h * 0.06, w * 0.9, h * 0.88);
  g.clip();
  g.fillStyle = '#b8c4c8';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#b49a80';
  g.fillRect(w * 0.12, h * 0.16, w * 0.9, h * 0.38);
  g.fillStyle = '#7c6a58';
  g.fillRect(w * 0.12, h * 0.16, w * 0.9, h * 0.03);
  for (let y = 0; y < 2; y++)
    for (let x = 0; x < 9; x++) {
      g.fillStyle = y === 0 && x === 5 ? '#f0d890' : '#4a5a64';
      g.fillRect(w * (0.17 + x * 0.094), h * (0.23 + y * 0.16), w * 0.052, h * 0.095);
    }
  g.fillStyle = '#74726e';
  g.fillRect(0, h * 0.54, w, h * 0.5);
  g.strokeStyle = 'rgba(240,236,220,.75)';
  g.lineWidth = 1;
  for (let i = 0; i < 9; i++) {
    g.beginPath();
    g.moveTo(w * (0.02 + i * 0.13), h * 0.94);
    g.lineTo(w * (0.13 + i * 0.105), h * 0.6);
    g.stroke();
  }
  for (const [x, y, k, c] of [
    [0.2, 0.62, 0.9, '#7a2c24'],
    [0.44, 0.62, 0.9, '#3a5a7a'],
    [0.76, 0.62, 0.9, '#c8bc98'],
    [0.3, 0.8, 1.3, '#4a5a44'],
  ] as [number, number, number, string][]) {
    g.fillStyle = 'rgba(0,0,0,.35)';
    g.fillRect(w * (x - 0.075 * k), h * (y + 0.05 * k), w * 0.15 * k, h * 0.03);
    g.fillStyle = c;
    g.fillRect(w * (x - 0.07 * k), h * (y - 0.005), w * 0.14 * k, h * 0.055 * k);
    g.fillRect(w * (x - 0.04 * k), h * (y - 0.045 * k), w * 0.08 * k, h * 0.05 * k);
  }
  /* he pressed hard */
  g.strokeStyle = g.fillStyle = '#c81c14';
  g.lineWidth = 3;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(w * 0.9, h * 0.08);
  g.quadraticCurveTo(w * 0.8, h * 0.05, w * 0.7, h * 0.2);
  g.stroke();
  g.beginPath();
  g.moveTo(w * 0.675, h * 0.245);
  g.lineTo(w * 0.69, h * 0.15);
  g.lineTo(w * 0.745, h * 0.205);
  g.fill();
  g.restore();
};
/** what he hands you when you ask about Sunday */
export const SUNDAY = [
  'Two o’clock in the morning. Coffee first.',
  'Window. 8.',
  'Cuckoos. 14. Stand back.',
  'Round ones, flat ones, the owl. 30.',
  'Anything with a chime you do not turn back. You stop it, and you wait one hour with it, and you let it go.',
  'Long ones. 6.',
  'Top shelf. 9. Ask somebody.',
  'The corner. Leave it be.',
  'That is ninety-four. It is two o’clock again. Go home.',
];
export const LEDGER = [
  'Oct. 2. The mayor, desk clock. Runs fast. He likes it fast. Left it fast.',
  'Oct. 7. Mrs. Dunn, kitchen. Nothing wrong with it. She wanted somebody to look. No charge.',
  'Oct. 9. Toivo, the shop clock. Runs backward. It is supposed to.',
  'Oct. 14. Drive-in, lobby. Stopped at 9:40. That is when the picture starts, so nobody told me.',
  'Oct. 16. Mine. Top shelf. Stopped. I can hear that it stopped.',
];
/** how he wrote "Sunday" over the list, on Saturday */
const list: Pt = (g, w, h) => {
  g.fillStyle = '#efe6cc';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#2c241c';
  fit(g, 'SUNDAY', w / 2, h * 0.075, w * 0.7, h * 0.09, F.mk);
  const r = rng(94);
  for (let i = 0; i < 94; i++) {
    const x = w * 0.1 + (i % 10) * w * 0.087,
      y = h * 0.15 + Math.floor(i / 10) * h * 0.083;
    g.strokeStyle = '#4a3c2c';
    g.lineWidth = 1.1;
    g.strokeRect(x + r.r(-0.5, 0.5), y + r.r(-0.5, 0.5), w * 0.052, w * 0.052);
  }
  g.strokeStyle = '#a8281c';
  g.lineWidth = 2.2;
  g.beginPath();
  g.arc(w * 0.1 + 3 * w * 0.087 + w * 0.026, h * 0.15 + 9 * h * 0.083 + w * 0.026, w * 0.055, 0, TAU);
  g.stroke();
  g.fillStyle = '#a8281c';
  fit(g, 'leave it', w * 0.62, h * 0.93, w * 0.34, h * 0.06, F.mk);
  grime(g, w, h, 0.6, 9);
};
/** the sentence in the window. The Friday after, it has been done */
export const inWindow =
  (done = false): Pt =>
  (g, w, h) => {
    card(
      done
        ? ['#Done.', '-The next one is in April.', '-That one you give back.']
        : ['-Sunday:', '#Turn back one hour.', '-(I will do mine by hand.)'],
      { bg: '#f2e6c4', pad: 0.14 },
    )(g, w, h);
    g.strokeStyle = '#a8281c';
    g.lineWidth = 5;
    g.strokeRect(10, 10, w - 20, h - 20);
  };
export const WAIT = card(['#Wait.'], { bg: '#efe5c8', pad: 0.24 });

export const peltierArt = () =>
  atlas(
    'peltier',
    1024,
    () => ({
      enamel: [156, 156, face({ bg: '#f2ecda', ink: '#1c1814', num: 'roman', track: 2, name: 'Nordlund', under: 'Old Marrow', small: true })],
      cream: [156, 156, face({ bg: '#ecdfbe', ink: '#2c2012', num: 'roman', size: 0.3, name: 'Sauter & Wirth' })],
      gilt: [156, 156, face({ bg: '#c09a4c', ring: '#ece0c0', mid: '#b48c40', ink: '#2a1c10', num: 'roman', track: 0, size: 0.32 })],
      school: [156, 156, face({ bg: '#efe8d4', ink: '#1a1612', num: 'arabic', size: 0.3, wt: 800, name: 'Tamarack', under: 'No. 4' })],
      station: [156, 156, face({ bg: '#f2eee0', ink: '#15130f', num: 'blocks', name: 'Lake States', under: 'TIME CO.' })],
      black: [156, 156, face({ bg: '#191a18', ink: '#b8d8a0', num: 'arabic', size: 0.3, wt: 700, track: 0, name: 'Reveille', under: 'loud' })],
      alarm: [156, 156, face({ bg: '#f0e6c8', ink: '#24180e', num: 'arabic', size: 0.32, font: F.cap, wt: 400, small: true })],
      sun: [156, 156, face({ bg: '#1f5a58', ink: '#e8c478', num: 'dots', track: 0, name: 'Tahti' })],
      orange: [156, 156, face({ bg: '#d86a28', ink: '#fff4e0', num: 'arabic', size: 0.36, font: F.cap, wt: 400, track: 0 })],
      wood: [156, 156, face({ bg: '#4a2c16', ink: '#eadfc4', num: 'roman', size: 0.34, track: 0, edge: '#3a2210', mid: '#5c381c' })],
      mint: [156, 156, face({ bg: '#e4eedd', ink: '#2c4a40', num: 'quarters', size: 0.4, font: F.ov, name: 'Clipper', under: 'electric' })],
      slate: [156, 156, face({ bg: '#1c1c20', ink: '#d8b460', num: 'roman', size: 0.28, track: 2 })],
      mirror: [156, 156, face({ bg: '#f0ead8', ink: '#1a1612', num: 'arabic', size: 0.32, wt: 800, back: true, name: 'Toivo’s' })],
      gold: [156, 156, face({ bg: '#d8b058', ink: '#3a2410', num: 'quarters', size: 0.3, track: 1, mid: '#e4c274' })],
      tall: [170, 230, tall],
      owl: [120, 170, owl],
      pane: [100, 100, pane],
      window: [400, 250, inWindow()],
      wait: [150, 96, WAIT],
      depot: [250, 110, card(['The depot clock.', '-Out of Old Marrow in ’51, hands off.', '-Nobody told it.'], { bg: '#efe4c4', pad: 0.12 })],
      photo: [230, 180, photo],
      letter: [240, 136, letter],
      list: [220, 280, list],
      noarmand: [130, 90, card(['#NO,', '#ARMAND.'], { bg: '#f4f0e0', fg: '#8c2418' })],
      hours: [170, 110, card(['9 to 5.', '-You will hear it.'], { bg: '#2c3a30', fg: '#ecd9a0', font: F.cap })],
      dont: [250, 170, typed(['WE DO NOT REPAIR:', 'Digital.', 'Sundials.', 'Anything your brother-in-law', 'has already looked at.'], '#efe4c6')],
      cert: [
        220,
        160,
        (g, w, h) => {
          g.fillStyle = '#ecdfba';
          g.fillRect(0, 0, w, h);
          g.strokeStyle = '#8a6a34';
          g.lineWidth = 4;
          g.strokeRect(8, 8, w - 16, h - 16);
          g.fillStyle = '#3a2c1a';
          fit(g, 'Master of the Bench', w / 2, h * 0.27, w * 0.8, h * 0.13, F.cap);
          fit(g, 'Armand J. Peltier', w / 2, h * 0.5, w * 0.7, h * 0.12, F.mk);
          fit(g, 'JUNE 1937', w / 2, h * 0.69, w * 0.4, h * 0.08, F.ov, 700);
          g.fillStyle = '#a03428';
          g.beginPath();
          g.arc(w * 0.82, h * 0.78, h * 0.09, 0, TAU);
          g.fill();
          grime(g, w, h, 1, 4);
        },
      ],
      time: [150, 110, card(['When it rings:', '-Look up.', '-Say it.', '-Teaspoon.'], { bg: '#f0e8d0' })],
      number: [150, 74, card(['Town Hall: 4 min. slow.', '-Wrote Sept. 3, Sept. 17,', '-Oct. 1, Oct. 15.'], { bg: '#dfe6d4', fg: '#28406a' })],
      lot: [150, 110, lot],
      forluc: [120, 60, card(['For Luc.'], { bg: '#e8d29a' })],
      forluc2: [120, 60, card(['For Luc.', '-A good one.'], { bg: '#e8d29a' })],
      forluc3: [120, 60, card(['For Luc.', '-No hurry.'], { bg: '#e8d29a' })],
      ap: [70, 30, card(['A. P.'], { bg: '#c8a050', fg: '#2c1c0c', font: F.cap, pad: 0.2 })],
      lp: [70, 30, card(['L. P.'], { bg: '#c8a050', fg: '#2c1c0c', font: F.cap, pad: 0.2 })],
      luc: [80, 40, card(['Luc'], { bg: '#e6e2d4', fg: '#7a2c24', pad: 0.2 })],
      tag: [90, 40, card(['Paid.'], { bg: '#e8d8a8' })],
      tag2: [90, 40, card(['Runs.'], { bg: '#e8d8a8' })],
      tag3: [90, 40, card(['$14'], { bg: '#f4ecd4', fg: '#a8281c' })],
      tag4: [90, 40, card(['$38.50'], { bg: '#f4ecd4', fg: '#a8281c' })],
      tag5: [90, 40, card(['Not for sale.'], { bg: '#f4ecd4' })],
      strap: [
        120,
        150,
        (g, w, h) => {
          g.fillStyle = '#e8dcb8';
          g.fillRect(0, 0, w, h);
          g.fillStyle = '#7a2c20';
          g.fillRect(0, 0, w, h * 0.16);
          g.fillStyle = '#f4e8c8';
          fit(g, 'STRAPS', w / 2, h * 0.085, w * 0.8, h * 0.11, F.ov, 800);
          for (let i = 0; i < 7; i++) {
            g.fillStyle = ['#3a2214', '#6a4020', '#1c1a18', '#8a5a30', '#4a2c1a', '#2c2c34', '#a87840'][i];
            g.fillRect(w * (0.07 + i * 0.128), h * 0.22, w * 0.075, h * 0.7);
            g.fillStyle = '#c8b888';
            g.fillRect(w * (0.07 + i * 0.128), h * 0.22, w * 0.075, h * 0.05);
          }
        },
      ],
      ledger: [
        200,
        130,
        (g, w, h) => {
          g.fillStyle = '#eee4c8';
          g.fillRect(0, 0, w, h);
          g.fillStyle = 'rgba(70,40,14,.3)';
          g.fillRect(w / 2 - 3, 0, 6, h);
          g.strokeStyle = 'rgba(70,100,130,.4)';
          for (let y = 14; y < h; y += 9) {
            g.beginPath();
            g.moveTo(6, y);
            g.lineTo(w - 6, y);
            g.stroke();
          }
          const r = rng(4);
          g.strokeStyle = '#28303c';
          g.lineWidth = 1.2;
          for (let y = 13; y < h - 12; y += 9)
            for (const s of [8, w / 2 + 8]) {
              if (s > 20 && y > h * 0.45) continue;
              g.beginPath();
              let x = s;
              g.moveTo(x, y);
              while (x < s + r.r(50, 82)) g.lineTo((x += r.r(1.5, 4)), y - r.r(0, 5));
              g.stroke();
            }
        },
      ],
    }),
    0.62,
  );
/** what stands on the glass of the window, in gold leaf */
export const goldLeaf = (g: G2, w: number, h: number) => {
  g.clearRect(0, 0, w, h);
  g.shadowColor = 'rgba(30,14,0,.9)';
  g.shadowBlur = 3;
  g.shadowOffsetX = g.shadowOffsetY = 2;
  g.fillStyle = '#e4bc5c';
  fit(g, 'Est. 1921 in Old Marrow.', w / 2, h * 0.24, w * 0.9, h * 0.27, F.cap);
  fit(g, 'Moved 1951. Lost twelve minutes.', w / 2, h * 0.66, w * 0.96, h * 0.22, F.cap);
};

// ---------- the drawer
/** one watch on green felt with its tag. `kind` 0-6 */
const WATCH =
  (kind: number, tag: string[], o: { h?: number; m?: number; ink?: string } = {}): Pt =>
  (g, w, h) => {
    const q = g.createLinearGradient(0, 0, w, h);
    q.addColorStop(0, '#2f4a38');
    q.addColorStop(1, '#1f3226');
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    const r = rng(kind * 17 + 3);
    for (let i = 0; i < 500; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(220,240,200,.045)' : 'rgba(0,0,0,.09)';
      g.fillRect(r() * w, r() * h, 1.5, 3);
    }
    g.strokeStyle = '#5a3a1c';
    g.lineWidth = 16;
    g.strokeRect(0, 0, w, h);
    const X = w * 0.4,
      Y = h * 0.33,
      R = w * (kind === 6 ? 0.13 : kind === 3 || kind === 5 ? 0.13 : 0.19),
      gold = kind === 0 || kind === 3,
      metal = (a: string, b: string, c: string) => {
        const m = g.createLinearGradient(X - R, Y - R, X + R, Y + R);
        m.addColorStop(0, a);
        m.addColorStop(0.5, b);
        m.addColorStop(1, c);
        return m;
      };
    g.save();
    g.shadowColor = 'rgba(0,0,0,.6)';
    g.shadowBlur = 12;
    g.shadowOffsetY = 6;
    if (kind === 3 || kind === 5 || kind === 6) {
      /* a wrist watch: the strap goes up and down */
      g.fillStyle = kind === 6 ? '#26262a' : kind === 5 ? '#2c1c12' : '#6a4424';
      g.beginPath();
      g.roundRect(X - R * 0.62, Y - R * 2.1, R * 1.24, R * 4.4, 8);
      g.fill();
      g.shadowColor = 'transparent';
      g.fillStyle = 'rgba(0,0,0,.5)';
      for (let i = 0; i < 4; i++) {
        g.beginPath();
        g.arc(X, Y + R * (1.35 + i * 0.2), 2.6, 0, TAU);
        g.fill();
      }
    } else {
      /* a bow, a crown, and a chain that goes nowhere */
      g.strokeStyle = gold ? '#c89a40' : '#a8a8a0';
      g.lineWidth = 7;
      g.beginPath();
      g.arc(X, Y - R * 1.3, R * 0.2, 0, TAU);
      g.stroke();
      g.fillStyle = g.strokeStyle;
      g.fillRect(X - R * 0.1, Y - R * 1.2, R * 0.2, R * 0.25);
      if (kind === 0 || kind === 1) {
        g.lineWidth = 4;
        g.setLineDash([7, 3]);
        g.beginPath();
        g.moveTo(X, Y - R * 1.48);
        g.bezierCurveTo(X + R * 1.6, Y - R * 1.9, X + R * 1.8, Y - R * 0.2, X + R * 2.4, Y + R * 0.15);
        g.stroke();
        g.setLineDash([]);
      }
    }
    if (kind === 6) {
      g.fillStyle = metal('#d8d8d4', '#8c8c88', '#c8c8c4');
      g.beginPath();
      g.roundRect(X - R, Y - R * 0.95, R * 2, R * 1.9, 14);
      g.fill();
      g.shadowColor = 'transparent';
      g.fillStyle = '#20222a';
      g.beginPath();
      g.roundRect(X - R * 0.8, Y - R * 0.72, R * 1.6, R * 1.44, 8);
      g.fill();
      g.fillStyle = '#9aa890';
      g.fillRect(X - R * 0.66, Y - R * 0.4, R * 1.32, R * 0.68);
      g.fillStyle = '#1c2420';
      fit(g, `${o.h}:${String(o.m).padStart(2, '0')}`, X, Y - R * 0.04, R * 1.16, R * 0.62, F.ov, 800);
      g.fillStyle = '#d8d8d0';
      fit(g, 'QUARTZ', X, Y + R * 0.5, R, R * 0.2, F.ov, 700);
    } else {
      g.fillStyle = gold ? metal('#f4d88c', '#a87828', '#e4bc64') : metal('#e8e8e4', '#7c7c78', '#d0d0cc');
      g.beginPath();
      g.arc(X, Y, R, 0, TAU);
      g.fill();
      g.shadowColor = 'transparent';
      g.save();
      g.translate(X - R * 0.86, Y - R * 0.86);
      g.beginPath();
      g.arc(R * 0.86, R * 0.86, R * 0.84, 0, TAU);
      g.clip();
      face({ bg: kind === 5 ? '#24262a' : '#f2ead4', ink: kind === 5 ? '#d8ceb0' : '#1c1814', num: kind % 2 ? 'arabic' : 'roman', small: true })(
        g,
        R * 1.72,
        R * 1.72,
      );
      g.restore();
      const a = (((o.h ?? 10) + (o.m ?? 9) / 60) / 12) * TAU,
        b = ((o.m ?? 9) / 60) * TAU;
      g.strokeStyle = kind === 5 ? '#f0e4c0' : '#1c1814';
      g.lineCap = 'round';
      for (const [k, l, t] of [
        [a, 0.42, 6],
        [b, 0.66, 4],
      ]) {
        g.lineWidth = t;
        g.beginPath();
        g.moveTo(X, Y);
        g.lineTo(X + Math.sin(k) * R * l, Y - Math.cos(k) * R * l);
        g.stroke();
      }
      if (kind === 1) {
        /* somebody dropped it once */
        g.strokeStyle = 'rgba(255,255,255,.8)';
        g.lineWidth = 1.4;
        g.beginPath();
        g.moveTo(X - R * 0.5, Y - R * 0.55);
        g.lineTo(X - R * 0.05, Y - R * 0.1);
        g.lineTo(X + R * 0.6, Y - R * 0.3);
        g.moveTo(X - R * 0.05, Y - R * 0.1);
        g.lineTo(X + R * 0.1, Y + R * 0.7);
        g.stroke();
      }
    }
    g.fillStyle = 'rgba(255,255,255,.16)';
    g.beginPath();
    g.ellipse(X - R * 0.3, Y - R * 0.4, R * 0.42, R * 0.2, -0.7, 0, TAU);
    g.fill();
    g.restore();
    /* the tag, on a string */
    g.save();
    g.strokeStyle = '#e0d4b4';
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(X + R * 0.2, Y + R * 0.95);
    g.quadraticCurveTo(X - w * 0.18, Y + R * 1.7, w * 0.14, h * 0.7);
    g.stroke();
    g.translate(w * 0.53, h * 0.755);
    g.rotate(-0.035 + (kind % 3) * 0.03);
    const W = w * 0.84,
      H = h * 0.38;
    g.shadowColor = 'rgba(0,0,0,.5)';
    g.shadowBlur = 10;
    g.shadowOffsetY = 4;
    g.fillStyle = '#e4cc94';
    g.beginPath();
    g.moveTo(-W / 2 + 26, -H / 2);
    g.lineTo(W / 2, -H / 2);
    g.lineTo(W / 2, H / 2);
    g.lineTo(-W / 2 + 26, H / 2);
    g.lineTo(-W / 2, H / 2 - 30);
    g.lineTo(-W / 2, -H / 2 + 30);
    g.fill();
    g.shadowColor = 'transparent';
    g.fillStyle = '#b89048';
    g.beginPath();
    g.arc(-W / 2 + 20, 0, 11, 0, TAU);
    g.fill();
    g.fillStyle = '#23180e';
    g.beginPath();
    g.arc(-W / 2 + 20, 0, 5, 0, TAU);
    g.fill();
    const n = tag.length,
      lh = (H * 0.86) / n;
    tag.forEach((t, i) => {
      g.fillStyle = i ? o.ink || '#3a2a1a' : '#241a10';
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      let s = Math.min(lh * 0.86, i ? 27 : 32);
      do g.font = `${s}px ${F.mk}`;
      while (g.measureText(t).width > W - 62 && --s > 10);
      g.fillText(t, -W / 2 + 44, -H / 2 + H * 0.07 + lh * (i + 0.5));
    });
    g.restore();
  };
export const DRAWER = (t: [number, number]): Card[] => [
  { art: WATCH(0, ['LaBelle, March ’58', 'New crystal, $1.25', 'Says he’ll be back Friday.'], { h: 5, m: 2 }) },
  { art: WATCH(1, ['Pvt. Rautio, Nov. ’42', 'Overhaul.', 'Wrote to ask, was it done.', 'It was done.'], { h: 7, m: 21 }) },
  { art: WATCH(2, ['No name. On the counter, Aug. ’66', 'Runs.'], { h: 2, m: 48 }) },
  { art: WATCH(3, ['Mr. Oja’s. Strap. Paid.', 'She comes Tuesdays to wind it.', 'It can stay here.'], { h: t[0], m: t[1] }) },
  { art: WATCH(4, ['Boy, about ten, July ’71', 'Dropped in lake. Cried.', 'Dried it out. No charge.', 'Come and get it.'], { h: 10, m: 33 }) },
  { art: WATCH(5, ['Dr. Aalto, the dentist', 'Complaint: ticks.', 'It’s a watch.'], { h: 9, m: 14 }) },
  { art: WATCH(6, ['From Luc. Quartz.', 'Never been wrong.', 'Nothing in it to fix.'], { h: t[0], m: t[1], ink: '#28406a' }) },
];
/** which of them beeps */
export const BEEPS = 6;

// ---------- under the glass
/** who has been in here, and when. Watchmakers scratch it inside the lid, where only the next one looks */
export const SCRATCHED: [string, number, number, number, number][] = [
  ['J. P. 1923', -0.42, -0.5, 0.075, -0.3],
  ['A. P. 3-38', 0.2, -0.62, 0.075, 0.16],
  ['A. P. Nov 51  wet', -0.38, -0.18, 0.07, -0.08],
  ['A. P. 6-60', 0.4, -0.24, 0.07, 0.2],
  ['A. P. & L. 8-69', -0.1, 0.12, 0.09, -0.05],
  ['L. P. 4-74', 0.36, 0.34, 0.08, 0.12],
  ['L. P. 9-79', -0.42, 0.42, 0.08, -0.16],
  ['L. P. 5-85', 0.08, 0.62, 0.075, 0.05],
  ['A. P. 10-86', 0.02, 0.84, 0.058, 0],
];
/** where they stand on the big picture below, for the panel that has to know what somebody looked at */
export const LID: [number, number, number] = [668, 318, 214];
export const scratchedAt = SCRATCHED.map(([, x, y]) => [LID[0] + x * LID[2], LID[1] + y * LID[2] * 0.9] as [number, number]);
/** his cloth, somebody's watch lying open on it, and its lid: 920 x 620, running */
export function movement(): (g: G2, t: number) => void {
  const K = 2,
    X = 262,
    Y = 318,
    R = 206;
  let cache: HTMLCanvasElement | null = null;
  const brass = (g: G2, x: number, y: number, r: number, a: string, b: string) => {
      const q = g.createLinearGradient(x - r, y - r, x + r, y + r);
      q.addColorStop(0, a);
      q.addColorStop(0.45, b);
      q.addColorStop(0.55, a);
      q.addColorStop(1, b);
      return q;
    },
    disc = (g: G2, x: number, y: number, r: number, c: string | CanvasGradient) => {
      g.fillStyle = c;
      g.beginPath();
      g.arc(x, y, r, 0, TAU);
      g.fill();
    },
    screw = (g: G2, x: number, y: number, r: number, a: number) => {
      disc(g, x, y, r * 1.25, 'rgba(50,30,8,.55)');
      disc(g, x, y, r, '#3a5694');
      disc(g, x - r * 0.25, y - r * 0.25, r * 0.6, '#5a7ab8');
      g.strokeStyle = '#141c30';
      g.lineWidth = r * 0.34;
      g.beginPath();
      g.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r);
      g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      g.stroke();
    },
    jewel = (g: G2, x: number, y: number, r: number) => {
      disc(g, x, y, r * 1.7, '#e8c878');
      disc(g, x, y, r, '#b01c3c');
      disc(g, x - r * 0.3, y - r * 0.3, r * 0.35, '#f0a0b0');
      disc(g, x, y, r * 0.26, '#2a0810');
    },
    wheel = (g: G2, x: number, y: number, r: number, n: number, a: number, c = '#d8a848', arms = 4) => {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.fillStyle = c;
      g.beginPath();
      for (let i = 0; i < n; i++) {
        const b = (i / n) * TAU,
          s = TAU / n;
        g.lineTo(Math.cos(b) * r * 0.94, Math.sin(b) * r * 0.94);
        g.lineTo(Math.cos(b + s * 0.25) * r, Math.sin(b + s * 0.25) * r);
        g.lineTo(Math.cos(b + s * 0.55) * r, Math.sin(b + s * 0.55) * r);
        g.lineTo(Math.cos(b + s * 0.8) * r * 0.94, Math.sin(b + s * 0.8) * r * 0.94);
      }
      g.closePath();
      for (let i = 0; i < arms; i++) {
        const b = (i / arms) * TAU + 0.2,
          e = ((i + 1) / arms) * TAU - 0.2;
        g.moveTo(Math.cos(e) * r * 0.78, Math.sin(e) * r * 0.78);
        g.arc(0, 0, r * 0.78, e, b, true);
        g.lineTo(Math.cos((b + e) / 2) * r * 0.24, Math.sin((b + e) / 2) * r * 0.24);
        g.closePath();
      }
      g.fill('evenodd');
      disc(g, 0, 0, r * 0.12, '#8a6424');
      disc(g, 0, 0, r * 0.05, '#e8e4d8');
      g.restore();
    };
  function still(g: G2) {
    const r = rng(19);
    let q: CanvasGradient = g.createLinearGradient(0, 0, 920, 620);
    q.addColorStop(0, '#3f7152');
    q.addColorStop(1, '#284a36');
    g.fillStyle = q;
    g.fillRect(0, 0, 920, 620);
    for (let i = 0; i < 3800; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(220,250,210,.05)' : 'rgba(0,10,0,.1)';
      g.fillRect(r() * 920, r() * 620, 1.4, 4);
    }
    /* the case, seen from the back */
    g.save();
    g.shadowColor = 'rgba(0,0,0,.6)';
    g.shadowBlur = 22;
    g.shadowOffsetY = 9;
    disc(g, X, Y, R * 1.12, brass(g, X, Y, R, '#f0cc7c', '#9a6c20'));
    g.restore();
    disc(g, X, Y, R * 1.035, '#5a3c10');
    disc(g, X, Y, R, brass(g, X, Y, R, '#e8c06a', '#c0903c'));
    /* the plate is brushed in circles, the way it was in 1908 */
    g.save();
    g.beginPath();
    g.arc(X, Y, R, 0, TAU);
    g.clip();
    for (let k = 0; k < 90; k++) {
      g.strokeStyle = `rgba(${r() < 0.5 ? '255,236,180' : '90,56,10'},${r.r(0.03, 0.1)})`;
      g.lineWidth = r.r(0.5, 1.6);
      g.beginPath();
      g.arc(X, Y, r() * R, r() * TAU, r() * TAU + 2.5);
      g.stroke();
    }
    g.restore();
    /* where the wheels run: dark wells */
    disc(g, X + 78, Y + 66, 62, '#4a3210');
    disc(g, X - 74, Y + 92, 78, '#4a3210');
    disc(g, X + 6, Y - 6, 52, '#4a3210');
  }
  function bridges(g: G2) {
    /* two bridges over them, held down by blue screws */
    g.save();
    g.shadowColor = 'rgba(20,10,0,.6)';
    g.shadowBlur = 7;
    g.shadowOffsetY = 3;
    g.fillStyle = brass(g, X - 40, Y - 90, 130, '#f4d488', '#c8963e');
    g.beginPath();
    g.moveTo(X - 178, Y - 34);
    g.bezierCurveTo(X - 178, Y - 160, X - 40, Y - 196, X + 34, Y - 176);
    g.bezierCurveTo(X + 64, Y - 140, X + 10, Y - 92, X - 30, Y - 74);
    g.bezierCurveTo(X - 70, Y - 40, X - 120, Y - 10, X - 178, Y - 34);
    g.fill();
    g.fillStyle = brass(g, X + 40, Y + 60, 100, '#f0cc7c', '#bc8a34');
    g.beginPath();
    g.moveTo(X - 18, Y - 28);
    g.quadraticCurveTo(X + 30, Y - 34, X + 34, Y + 4);
    g.quadraticCurveTo(X + 64, Y + 40, X + 108, Y + 56);
    g.quadraticCurveTo(X + 118, Y + 82, X + 90, Y + 88);
    g.quadraticCurveTo(X + 30, Y + 76, X - 4, Y + 26);
    g.quadraticCurveTo(X - 30, Y + 4, X - 18, Y - 28);
    g.fill();
    g.restore();
    g.fillStyle = 'rgba(70,40,6,.8)';
    g.save();
    g.translate(X - 72, Y - 116);
    g.rotate(-0.42);
    fit(g, 'Nordlund', 0, 0, 120, 25, F.cap);
    fit(g, 'OLD MARROW  No. 309', 2, 21, 118, 11, F.ov, 700);
    g.restore();
    for (const [x, y, k, a] of [
      [-146, -58, 8, 0.6],
      [16, -160, 8, 2.1],
      [-58, -70, 5, 1.2],
      [96, 70, 7, 0.2],
      [-8, -18, 5, 2.6],
      [-176, 60, 6, 1],
      [150, -72, 6, 1.9],
      [30, 178, 7, 0.9],
    ])
      screw(g, X + x, Y + y, k, a);
    for (const [x, y, k] of [
      [6, -6, 6.5],
      [78, 66, 5.5],
      [-112, -92, 7],
    ])
      jewel(g, X + x, Y + y, k);
    /* the regulator, and how he has set it: a hair toward slow */
    g.strokeStyle = '#7a8496';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(X - 74, Y + 92);
    g.lineTo(X - 128, Y + 164);
    g.stroke();
    g.fillStyle = 'rgba(70,40,6,.85)';
    fit(g, 'S', X - 150, Y + 146, 14, 15, F.ov, 800);
    fit(g, 'F', X - 98, Y + 176, 14, 15, F.ov, 800);
  }
  function lid(g: G2) {
    const [x, y, r] = LID,
      q = rng(8);
    g.save();
    g.shadowColor = 'rgba(0,0,0,.6)';
    g.shadowBlur = 20;
    g.shadowOffsetY = 9;
    disc(g, x, y, r * 1.06, brass(g, x, y, r, '#f4d488', '#9a6c20'));
    g.restore();
    disc(g, x, y, r, '#8a6020');
    const m = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    m.addColorStop(0, '#fbe6ae');
    m.addColorStop(0.5, '#e4bc68');
    m.addColorStop(0.9, '#b8862f');
    m.addColorStop(1, '#8a6020');
    disc(g, x, y, r * 0.97, m);
    g.save();
    g.beginPath();
    g.arc(x, y, r * 0.96, 0, TAU);
    g.clip();
    for (let i = 0; i < 120; i++) {
      g.strokeStyle = `rgba(${q() < 0.6 ? '255,244,206' : '96,60,12'},${q.r(0.05, 0.2)})`;
      g.lineWidth = q.r(0.3, 0.9);
      const a = q() * TAU,
        b = x + q.r(-1, 1) * r,
        c = y + q.r(-1, 1) * r,
        l = q.r(8, 60);
      g.beginPath();
      g.moveTo(b, c);
      g.lineTo(b + Math.cos(a) * l, c + Math.sin(a) * l);
      g.stroke();
    }
    g.restore();
    /* the maker's stamp in the middle, and round it everybody who was ever in here */
    g.fillStyle = 'rgba(110,70,14,.55)';
    fit(g, '14K  25 YEARS', x, y - r * 0.055, r * 0.62, r * 0.066, F.ov, 800);
    SCRATCHED.forEach(([t, u, v, s, a], i) => {
      g.save();
      g.translate(x + u * r, y + v * r * 0.9);
      g.rotate(a);
      g.font = `${s * r * 1.12}px ${F.mk}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      /* scratched: a dark line with light on its lower edge */
      const k = i === SCRATCHED.length - 1 ? 0.95 : 0.62 + 0.03 * i;
      g.fillStyle = 'rgba(255,248,216,.85)';
      g.fillText(t, 0.7, 0.8);
      g.fillStyle = `rgba(84,48,6,${k})`;
      g.fillText(t, 0, 0);
      g.restore();
    });
  }
  return (g, t) => {
    if (!cache) {
      cache = document.createElement('canvas');
      cache.width = 920 * K;
      cache.height = 620 * K;
      const c = cache.getContext('2d')!;
      c.scale(K, K);
      still(c);
      lid(c);
    }
    g.drawImage(cache, 0, 0, 920, 620);
    /* five beats a second, and nothing in between */
    const beat = t * 5,
      n = Math.floor(beat) + Math.min(1, (beat % 1) * 4),
      sw = Math.sin((beat * TAU) / 2);
    wheel(g, X + 6, Y - 6, 48, 44, n * 0.018, '#c8963c', 4);
    wheel(g, X + 78, Y + 66, 56, 52, -n * 0.05, '#dcb050', 5);
    wheel(g, X + 128, Y - 14, 30, 15, n * 0.2, '#b8b8b4', 3);
    bridges(g);
    /* the balance: it swings, and the hair in the middle breathes with it */
    g.save();
    g.translate(X - 74, Y + 92);
    g.strokeStyle = '#4a5a84';
    g.lineWidth = 1.2;
    g.beginPath();
    for (let i = 0; i <= 150; i++) {
      const a = (i / 150) * TAU * 5 + sw * 0.9 * (1 - i / 150),
        k = 8 + (i / 150) * (28 + sw * 1.6);
      g.lineTo(Math.cos(a) * k, Math.sin(a) * k);
    }
    g.stroke();
    g.rotate(sw * 2.2);
    g.strokeStyle = '#e8c068';
    g.lineWidth = 8;
    g.beginPath();
    g.arc(0, 0, 62, 0, TAU);
    g.stroke();
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(-60, 0);
    g.lineTo(60, 0);
    g.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU + 0.26;
      disc(g, Math.cos(a) * 68, Math.sin(a) * 68, 4.4, i % 3 ? '#d8d4c8' : '#f0cc7c');
    }
    g.restore();
    /* the cock over it, engraved because nobody would see it */
    g.fillStyle = brass(g, X - 100, Y + 60, 60, '#f4d488', '#c8963e');
    g.beginPath();
    g.moveTo(X - 186, Y + 34);
    g.quadraticCurveTo(X - 150, Y + 26, X - 128, Y + 52);
    g.quadraticCurveTo(X - 96, Y + 72, X - 62, Y + 78);
    g.quadraticCurveTo(X - 54, Y + 100, X - 78, Y + 108);
    g.quadraticCurveTo(X - 126, Y + 106, X - 158, Y + 80);
    g.quadraticCurveTo(X - 188, Y + 66, X - 186, Y + 34);
    g.fill();
    jewel(g, X - 74, Y + 92, 7);
    screw(g, X - 160, Y + 54, 7, 0.5);
  };
}
/** a time as he says it into the telephone: "four-oh-six", "twelve o'clock", "eighteen to twelve" (the last hour before twelve is counted down) */
export function spoken(h: number, m: number) {
  const N = 'twelve one two three four five six seven eight nine ten'.split(' '),
    T = 'ten - twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '),
    Z = ' one two three four five six seven eight nine'.split(' '),
    t = ['', '', 'twenty', 'thirty', 'forty', 'fifty'],
    n = (k: number) => (k < 10 ? Z[k] : k < 20 ? T[k - 10] : t[Math.floor(k / 10)] + (k % 10 ? '-' + Z[k % 10] : '')),
    H = ((h % 12) + 12) % 12;
  if (H === N.length) return !m ? 'an hour to twelve' : m === 49 ? 'nearly ten to twelve' : `${n(60 - m)} to twelve`;
  return !m ? N[H] + ' o’clock' : m === N.length ? `nearly twelve past ${N[H]}` : N[H] + (m < 10 ? '-oh-' : m < 20 ? '-' : ' ') + n(m);
}
export const papers = (d: Day3) => (d === 'sat' ? SUNDAY : LEDGER);
