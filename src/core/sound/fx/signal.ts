// Clocks, everything that beeped in 1986, telephones, school, film.
import { hz } from '../syn';
import { run, throat, type Table } from './make';
/** one stroke of an electric bell: a small hammer that cannot stop */
const hammer = (n: number, gap: number, f: (q: number, i: number) => void) => {
  for (let i = 0; i < n; i++) f(i * gap, i);
};
export const SIGNAL: Table = {
  // ---- clocks
  tick: [
    -44,
    0.02,
    (S, d, t, r) => {
      S.knock(d, t, 'wood', 1250 * r, 0.5, { cut: 0.012 });
      S.knock(d, t + 0.011, 'brass', 3000 * r, 0.12, { cut: 0.014 });
    },
  ],
  /* r 0.5 is a tall one in a hall, 2 one on a mantelpiece */
  strike: [
    -27,
    0.35,
    (S, d, t, r) => {
      S.knock(d, t, 'soft', 180 * r, 0.24);
      for (const [m, v, k] of [
        [1, 0.5, 3.4],
        [2.02, 0.34, 2.4],
        [2.76, 0.24, 1.8],
        [4.1, 0.14, 1.1],
        [5.4, 0.1, 0.7],
      ]) {
        S.osc(d, t, 392 * m * r, k, v * 0.5, { a: 0.003 });
        S.osc(d, t, 393.1 * m * r, k, v * 0.3, { a: 0.003 });
      }
    },
    false,
    3.8,
  ],
  /* the door, two notes, the door. He has never been right yet */
  cuckoo: [
    -27,
    0.15,
    (S, d, t, r) => {
      S.knock(d, t, 'wood', 900 * r, 0.4);
      for (const [q, f, l] of [
        [0.14, 698.5, 0.26],
        [0.52, 554.4, 0.4],
      ]) {
        S.osc(d, t + q, f * r, l, 0.24, { a: 0.03, hold: true });
        S.osc(d, t + q, f * 2.01 * r, l, 0.05, { a: 0.03, hold: true });
        S.osc(d, t + q, f * 3 * r, l, 0.02, { a: 0.03, hold: true });
        S.nz(d, t + q, l, 0.12, { f: f * 2 * r, q: 5, a: 0.02 });
      }
      S.nz(d, t + 0.1, 0.9, 0.03, { k: 'pink', f: 700, q: 0.8, a: 0.1 });
      S.knock(d, t + 1.05, 'wood', 820 * r, 0.6);
    },
  ],
  windup: [
    -32,
    0.05,
    (S, d, t, r) => {
      for (let k = 0; k < 4; k++) S.spikes(d, t + k * 0.42, 0.26, 9, (u) => 0.6 + 0.3 * u, { f: (2100 + 130 * k) * r, q: 2.4, ms: 4, even: true });
      for (let k = 0; k < 4; k++) S.knock(d, t + k * 0.42 + 0.28, 'steel', (1400 + 60 * k) * r, 0.2, { cut: 0.02 });
    },
  ],
  /* a real one, with two bells on its head */
  alarm: [
    -22,
    0.1,
    (S, d, t, r) => {
      hammer(26, 0.045, (q, i) => S.knock(d, t + q, 'brass', (i % 2 ? 1950 : 2120) * r, 0.34, { cut: 0.4 }));
      S.nz(d, t, 1.2, 0.05, { f: 900, q: 1, a: 0.01, hold: true });
    },
    false,
    1.9,
  ],
  watch: [
    -36,
    0,
    (S, d, t, r) => {
      for (const q of [0, 0.13]) S.osc(d, t + q, 3950 * r, 0.062, 0.12, { w: 'triangle', a: 0.002, hold: true });
    },
  ],
  /* the battery has been tired for a month */
  smoke: [
    -33,
    0.2,
    (S, d, t, r) => (
      S.osc(d, t, 3080 * r, 0.075, 0.12, { w: 'square', a: 0.002, hold: true }),
      S.osc(d, t, 3140 * r, 0.075, 0.05, { a: 0.002, hold: true })
    ),
  ],
  toy: [
    -30,
    0.02,
    (S, d, t, r, R) => {
      const box = throat(S, d, [
        [1300, 2, 1.4],
        [2700, 3, 0.8],
      ]);
      for (let i = 0; i < 7; i++)
        S.osc(box, t + i * 0.105, hz([69, 76, 72, 81, 74, 79, 84][i] + Math.floor(R() * 3) - 1) * r, 0.085, 0.2, { w: 'square', hold: true });
      S.knock(d, t + 0.8, 'plastic', 1000 * r, 0.3);
    },
  ],
  clockradio: [
    -25,
    0.03,
    (S, d, t, r) => {
      const box = throat(S, d, [
        [1050, 1.6, 1.4],
        [2300, 3, 0.6],
      ]);
      for (let i = 0; i < 4; i++) S.osc(box, t + i * 0.27, 930 * r, 0.15, 0.3, { w: 'square', hold: true, a: 0.003 });
    },
  ],
  tone: [-24, 0.25, (S, d, t, r) => S.osc(d, t, 1000 * r, 1.6, 0.3, { hold: true, a: 0.01 })],
  bleep: [
    -31,
    0.1,
    (S, d, t, r) => {
      S.osc(d, t, hz(81) * r, 0.09, 0.16, { w: 'square', hold: true });
      S.osc(d, t + 0.11, hz(86) * r, 0.14, 0.16, { w: 'square', hold: true });
    },
  ],
  beep: [-31, 0.03, (S, d, t, r) => S.osc(d, t, 1046.5 * r, 0.12, 0.2, { w: 'triangle', hold: true })],
  /* it takes the tape out of your hand, thinks about it, and puts it round the drum */
  vcr: [
    -30,
    0.04,
    (S, d, t, r) => {
      S.nz(d, t, 0.3, 0.16, { k: 'pink', f: 700 * r, q: 1.2, a: 0.08 });
      S.knock(d, t + 0.32, 'plastic', 300 * r, 1);
      S.osc(d, t + 0.4, 190 * r, 0.7, 0.07, { w: 'sawtooth', to: 240 * r, a: 0.05, hold: true });
      S.knock(d, t + 1.12, 'plastic', 380 * r, 0.8);
      S.osc(d, t + 1.15, 500 * r, 1.1, 0.035, { w: 'triangle', to: 1300 * r, a: 0.2, hold: true });
      S.knock(d, t + 1.6, 'steel', 900 * r, 0.16, { cut: 0.04 });
    },
  ],
  tvon: [
    -29,
    0.06,
    (S, d, t, r) => {
      S.knock(d, t, 'plastic', 460 * r, 1);
      S.osc(d, t + 0.05, 60, 0.35, 0.5, { to: 48 });
      S.osc(d, t + 0.05, 240, 0.3, 0.14, { w: 'triangle', to: 190 });
      S.spikes(d, t + 0.1, 0.7, 24, (u) => 0.4 * (1 - u), { f: 5200 * r, q: 1.4, ms: 4 });
      S.osc(d, t + 0.1, 5200 * r, 1, 0.008, { to: 9800, a: 0.3, hold: true });
    },
  ],
  tvoff: [
    -30,
    0.06,
    (S, d, t, r) => {
      S.knock(d, t, 'plastic', 420 * r, 1);
      S.osc(d, t, 7800 * r, 0.6, 0.012, { to: 900 });
      S.spikes(d, t + 0.05, 1.1, 18, (u) => 0.5 * Math.pow(1 - u, 2), { f: 4800 * r, q: 1.4, ms: 4 });
      S.knock(d, t + 0.9, 'plastic', 1500 * r, 0.1);
    },
  ],
  channel: [
    -30,
    0.04,
    (S, d, t, r) => {
      S.knock(d, t, 'plastic', 520 * r, 1);
      S.knock(d, t + 0.02, 'steel', 1300 * r, 0.24, { cut: 0.02 });
      S.nz(d, t + 0.02, 0.2, 0.2, { f: 3000 * r, q: 0.5, a: 0.01, hold: true });
    },
  ],

  // ---- telephones and walkie-talkies
  /* one ring: two seconds of two bells. A.phone() does the waiting in between */
  ring: [
    -21,
    0.2,
    (S, d, t, r) => {
      hammer(40, 0.05, (q, i) => S.knock(d, t + q, 'brass', (i % 2 ? 1180 : 1490) * r, 0.42, { cut: 0.5 }));
      S.knock(d, t, 'hollow', 260 * r, 0.24);
    },
    false,
    3.2,
  ],
  receiver: [
    -32,
    0.03,
    (S, d, t, r) => {
      S.knock(d, t, 'plastic', 430 * r, 0.8);
      S.knock(d, t + 0.05, 'plastic', 900 * r, 0.5);
      S.knock(d, t + 0.055, 'brass', 1180 * r, 0.05, { cut: 0.12 });
      S.nz(d, t + 0.02, 0.22, 0.08, { k: 'pink', f: 900 * r, q: 0.7, a: 0.08 });
    },
  ],
  hangup: [
    -28,
    0.05,
    (S, d, t, r) => {
      S.knock(d, t, 'plastic', 360 * r, 1);
      S.knock(d, t + 0.07, 'plastic', 400 * r, 0.7);
      S.knock(d, t + 0.075, 'brass', 1180 * r, 0.14, { cut: 0.3 });
      S.knock(d, t + 0.072, 'wood', 300 * r, 0.3);
    },
  ],
  /* a whole rotary turn, middle of the dial */
  dial: [
    -32,
    0.03,
    (S, d, t, r) => {
      S.spikes(d, t, 0.3, 16, 0.5, { f: 2500 * r, q: 2, ms: 4, even: true });
      S.knock(d, t + 0.32, 'plastic', 620 * r, 0.6);
      S.spikes(d, t + 0.36, 0.5, 6, 0.9, { f: 1900 * r, q: 2, ms: 6, even: true });
      S.nz(d, t + 0.36, 0.5, 0.06, { k: 'pink', f: 1200 * r, q: 1.6, a: 0.05, hold: true });
      S.knock(d, t + 0.88, 'plastic', 760 * r, 0.4);
    },
  ],
  /* r is the digit, 1 to 10: the finger goes round, the disc comes back and counts */
  pulse: [
    -33,
    0.03,
    (S, d, t, r) => {
      const n = Math.max(1, Math.min(10, Math.round(r))),
        a = 0.09 + n * 0.035;
      S.spikes(d, t, a, 3 + n, 0.5, { f: 2500, q: 2, ms: 4, even: true });
      S.knock(d, t + a, 'plastic', 640, 0.5);
      hammer(n, 0.1, (q) => S.knock(d, t + a + 0.1 + q, 'steel', 1750, 0.34, { cut: 0.012 }));
      S.nz(d, t + a + 0.06, n * 0.1, 0.05, { k: 'pink', f: 1200, q: 1.6, a: 0.03, hold: true });
      S.knock(d, t + a + 0.12 + n * 0.1, 'plastic', 780, 0.4);
    },
  ],
  radio: [
    -34,
    0,
    (S, d, t, r) => {
      S.knock(d, t, 'plastic', 760 * r, 0.6);
      S.nz(d, t + 0.02, 0.12, 0.3, { f: 1900 * r, q: 0.7, a: 0.004, hold: true });
      S.osc(d, t + 0.02, 1500 * r, 0.03, 0.05, { w: 'square' });
    },
  ],
  /* the button is let go, and the air falls in */
  squelch: [
    -32,
    0,
    (S, d, t, r) => {
      S.nz(d, t, 0.21, 0.42, { f: 1500 * r, q: 0.5, a: 0.003, hold: true });
      S.spikes(d, t + 0.2, 0.03, 2, 1, { f: 2300 * r, q: 0.8, ms: 3 });
      S.knock(d, t + 0.02, 'plastic', 900 * r, 0.4);
    },
  ],
  static: [
    -29,
    0,
    (S, d, t, r) => {
      S.nz(d, t, 0.4, 0.4, { f: 2400 * r, q: 0.4, a: 0.01 });
      S.spikes(d, t, 0.4, 12, 0.5, { f: 1700 * r, q: 0.9, ms: 5 });
    },
  ],

  // ---- school and film
  schoolbell: [
    -20,
    0.5,
    (S, d, t, r) => {
      hammer(44, 0.052, (q) => S.knock(d, t + q, 'steel', 640 * r, 0.6, { cut: 0.6 }));
      hammer(22, 0.104, (q) => S.knock(d, t + q, 'brass', 1330 * r, 0.24, { cut: 0.4 }));
      S.osc(d, t, 120, 2.2, 0.05, { w: 'sawtooth', hold: true });
    },
    false,
    3.6,
  ],
  /* turn to the next picture, please */
  filmbeep: [
    -27,
    0.1,
    (S, d, t, r) => {
      const box = throat(S, d, [
        [1000, 1.4, 1.3],
        [2200, 3, 0.4],
      ]);
      S.osc(box, t, 988 * r, 0.42, 0.3, { w: 'triangle', a: 0.008, hold: true, vib: 9, vf: 6 });
      S.nz(box, t, 0.42, 0.04, { k: 'pink', f: 1500, q: 0.6, hold: true });
    },
  ],
  slidein: [
    -32,
    0.05,
    (S, d, t, r) => {
      S.nz(d, t, 0.12, 0.16, { f: 2100 * r, q: 1.6, a: 0.04 });
      S.knock(d, t + 0.13, 'glass', 1150 * r, 0.3, { cut: 0.03 });
      S.knock(d, t + 0.13, 'iron', 540 * r, 0.4, { cut: 0.03 });
    },
  ],
  carousel: [
    -28,
    0.08,
    (S, d, t, r) => {
      S.knock(d, t, 'plastic', 420 * r, 0.9);
      S.knock(d, t + 0.11, 'plastic', 330 * r, 0.7);
      S.knock(d, t + 0.27, 'card', 420 * r, 0.6);
      S.knock(d, t + 0.31, 'plastic', 360 * r, 1);
      S.nz(d, t, 0.8, 0.05, { k: 'pink', f: 600, q: 0.7, a: 0.05, hold: true });
    },
  ],
  screenup: [
    -26,
    0.2,
    (S, d, t, r) => {
      const a = run(13, 0.09, 0.88);
      a.forEach((q, i) => S.knock(d, t + q, 'card', (230 + i * 8) * r, 0.36 + 0.03 * i));
      S.osc(d, t, 160 * r, a[12], 0.08, { w: 'triangle', to: 420 * r, a: 0.1 });
      S.knock(d, t + a[12] + 0.03, 'tin', 360 * r, 0.9);
      S.nz(d, t + a[12] + 0.05, 0.3, 0.2, { k: 'pink', f: 700, q: 0.6 });
    },
  ],
  /* the end of the film goes round and round until somebody comes */
  filmflap: [
    -28,
    0.12,
    (S, d, t, r) => {
      hammer(9, 0.128, (q, i) => {
        S.knock(d, t + q, 'card', (430 + 20 * (i % 3)) * r, 0.9);
        S.nz(d, t + q, 0.03, 0.4, { f: 2600 * r, q: 0.8 });
      });
      S.nz(d, t, 1.15, 0.05, { k: 'pink', f: 900, q: 0.8, a: 0.05, hold: true });
    },
  ],
  arc: [
    -26,
    0.2,
    (S, d, t, r) => {
      S.knock(d, t, 'iron', 700 * r, 0.4, { cut: 0.03 });
      S.spikes(d, t + 0.04, 0.35, 34, (u) => 1.1 * (1 - 0.6 * u), { f: 2300 * r, q: 0.8, ms: 5 });
      S.osc(d, t + 0.04, 120, 1.3, 0.14, { w: 'sawtooth', a: 0.02, hold: true });
      S.nz(d, t + 0.2, 1.2, 0.12, { f: 3300 * r, q: 0.8, a: 0.2, hold: true });
    },
  ],
  splice: [
    -31,
    0.05,
    (S, d, t, r) => {
      S.knock(d, t, 'steel', 900 * r, 0.6, { cut: 0.03 });
      S.knock(d, t, 'ply', 320 * r, 0.7);
      S.spikes(d, t + 0.3, 0.16, 30, 0.6, { f: 3100 * r, q: 1.6, ms: 3.4, even: true });
      S.knock(d, t + 0.56, 'soft', 210 * r, 0.6);
    },
  ],
};
