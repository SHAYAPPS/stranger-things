// Water and kitchens, hands and cloth, small jobs.
import { hz } from '../syn';
import { run, type Table } from './make';
/** a quarter tone flat, all five of them: it has been like that since the wedding */
const KETTLE = [69, 76, 74, 71, 72].map((n) => hz(n + 23.5));
export const HOUSE: Table = {
  // ---- water
  splash: [
    -25,
    0.25,
    (S, d, t, r, R) => {
      S.nz(d, t, 0.5, 0.7, { k: 'pink', f: 1500 * r, to: 520 * r, q: 0.5, a: 0.008 });
      S.nz(d, t + 0.03, 0.8, 0.22, { f: 3400 * r, to: 1500 * r, q: 0.6, a: 0.04 });
      S.knock(d, t, 'soft', 105 * r, 0.8);
      for (let i = 0; i < 8; i++) S.bub(d, t + 0.08 + R() * 0.7, (260 + 700 * R()) * r, 0.14 * R() + 0.04, 0.07);
    },
  ],
  drip: [
    -38,
    0.6,
    (S, d, t, r, R) => {
      const f = (880 + R() * 640) * r;
      S.nz(d, t, 0.008, 0.3, { f: 5200, q: 0.8 });
      S.bub(d, t + 0.006, f, 0.3, 0.07);
      S.bub(d, t + 0.09, f * 0.62, 0.1, 0.06);
    },
  ],
  bubble: [
    -34,
    0.2,
    (S, d, t, r, R) => {
      for (const q of run(6, 0.11, 0.86)) S.bub(d, t + q, (240 + 300 * R()) * r, 0.16, 0.1);
    },
  ],
  plop: [
    -30,
    0.25,
    (S, d, t, r) => {
      S.nz(d, t, 0.03, 0.3, { k: 'pink', f: 1100 * r, q: 0.7 });
      S.bub(d, t + 0.012, 310 * r, 0.6, 0.13);
      S.bub(d, t + 0.13, 560 * r, 0.14, 0.08);
    },
  ],
  tap: [
    -31,
    0.05,
    (S, d, t, r) => {
      S.rub(
        d,
        t,
        [
          [0, 460 * r],
          [0.12, 620 * r],
        ],
        0.05,
        {
          body: [
            [1500 * r, 8, 1],
            [2600 * r, 8, 0.7],
          ],
        },
      );
      S.nz(d, t + 0.1, 1.3, 0.3, { f: 2100 * r, q: 0.5, a: 0.12, hold: true });
      S.nz(d, t + 0.12, 1.25, 0.24, { k: 'pink', f: 560 * r, q: 1, a: 0.1, hold: true });
    },
  ],
  /* it says how full it is: the note climbs */
  pour: [
    -30,
    0.05,
    (S, d, t, r, R) => {
      S.nz(d, t, 1.7, 0.16, { k: 'pink', f: 520 * r, to: 1300 * r, q: 1.6, a: 0.08, hold: true });
      for (let i = 0; i < 15; i++) {
        const u = (i + R()) / 15;
        S.bub(d, t + 0.08 + u * 1.55, (330 + 620 * u + 120 * R()) * r, 0.2, 0.06);
      }
    },
  ],
  sip: [
    -35,
    0.02,
    (S, d, t, r) => {
      S.nz(d, t, 0.32, 0.22, { f: 1500 * r, to: 3300 * r, q: 1.6, a: 0.12 });
      S.spikes(d, t + 0.05, 0.25, 12, 0.3, { f: 1900 * r, q: 1.4, ms: 6 });
      S.bub(d, t + 0.52, 190 * r, 0.24, 0.08);
      S.nz(d, t + 0.75, 0.35, 0.07, { k: 'pink', f: 1100 * r, q: 0.8, a: 0.1 });
    },
  ],
  flush: [
    -26,
    0.35,
    (S, d, t, r, R) => {
      S.knock(d, t, 'plastic', 460 * r, 0.6);
      S.nz(d, t + 0.05, 2.1, 0.8, { k: 'pink', f: 900 * r, to: 330 * r, q: 0.5, a: 0.12, hold: true });
      S.nz(d, t + 0.05, 1.7, 0.2, { f: 2600 * r, to: 1300 * r, q: 0.7, a: 0.1 });
      for (const q of run(9, 0.16, 0.88)) S.bub(d, t + 1.75 + q, (150 + 90 * R()) * r, 0.4, 0.11);
      S.nz(d, t + 2.2, 1.5, 0.05, { ty: 'highpass', f: 3600, q: 0.5, a: 0.4 });
    },
  ],
  // ---- the table
  /* something breaks, and goes on breaking for a moment */
  glass: [
    -20,
    0.3,
    (S, d, t, r, R) => {
      S.nz(d, t, 0.09, 0.9, { ty: 'highpass', f: 2600 * r, q: 0.6 });
      S.knock(d, t, 'glass', 1300 * r, 0.8, { cut: 0.05 });
      for (let i = 0; i < 15; i++) {
        const u = Math.pow(R(), 1.7);
        S.knock(d, t + 0.01 + u * 0.9, 'glass', (1500 + 3300 * R()) * r, 0.5 * (1 - u) + 0.06, { cut: 0.03 + 0.09 * R() });
      }
    },
  ],
  /* a clean note has got into it: one crack that runs all the way round, and then it is two pieces */
  glasscrack: [
    -19,
    0.25,
    (S, d, t, r, R) => {
      S.knock(d, t, 'glass', 2300 * r, 1, { cut: 0.05 });
      S.nz(d, t, 0.02, 0.8, { ty: 'highpass', f: 3800 * r, q: 0.7 });
      for (let i = 0; i < 9; i++) S.knock(d, t + 0.02 + 0.13 * Math.pow(R(), 1.4), 'glass', (2600 + 3000 * R()) * r, 0.3 * R(), { cut: 0.02 });
      S.knock(d, t + 0.3, 'glass', 1500 * r, 0.6, { cut: 0.07 });
      S.knock(d, t + 0.36, 'glass', 1900 * r, 0.5, { cut: 0.09 });
      S.knock(d, t + 0.44, 'glass', 1720 * r, 0.24, { cut: 0.09 });
    },
  ],
  cup: [
    -36,
    0.05,
    (S, d, t, r) => {
      S.knock(d, t, 'china', 1500 * r, 0.8);
      S.knock(d, t, 'wood', 360 * r, 0.3);
      S.knock(d, t + 0.045, 'china', 1560 * r, 0.24);
    },
  ],
  plate: [
    -33,
    0.05,
    (S, d, t, r) => {
      S.knock(d, t, 'china', 980 * r, 0.8);
      S.knock(d, t + 0.05, 'china', 1010 * r, 0.4);
      S.knock(d, t + 0.09, 'china', 1000 * r, 0.2);
      S.nz(d, t + 0.02, 0.14, 0.06, { f: 2600 * r, q: 1.4, a: 0.04 });
    },
  ],
  cutlery: [
    -33,
    0.05,
    (S, d, t, r, R) => {
      for (const q of [0, 0.07, 0.11, 0.24, 0.29]) S.knock(d, t + q, 'steel', (1700 + 900 * R()) * r, 0.4, { cut: 0.05 });
      S.knock(d, t + 0.12, 'china', 1300 * r, 0.3);
    },
  ],
  /* round and round, although the sugar went long ago */
  spoon: [
    -35,
    0.04,
    (S, d, t, r) => {
      for (let i = 0; i < 7; i++) {
        S.knock(d, t + i * 0.21, 'china', (2250 + (i % 2) * 260) * r, i % 2 ? 0.3 : 0.5);
        S.nz(d, t + i * 0.21, 0.15, 0.04, { f: 1500 * r, q: 1.4, a: 0.05 });
      }
      S.knock(d, t + 1.62, 'china', 1900 * r, 0.6);
      S.knock(d, t + 1.72, 'china', 1920 * r, 0.45);
    },
  ],
  salt: [
    -41,
    0,
    (S, d, t, r) => {
      for (const q of [0, 0.17, 0.34]) S.spikes(d, t + q, 0.11, 12, 0.5, { f: 5600 * r, q: 1.2, ms: 4 });
    },
  ],
  /* a fork goes through the crust */
  crust: [
    -37,
    0,
    (S, d, t, r) => {
      S.spikes(d, t, 0.34, 17, (u) => 0.9 * (1 - 0.6 * u), { f: 2300 * r, q: 1, ms: 5 });
      S.knock(d, t + 0.05, 'card', 340 * r, 0.4);
      S.knock(d, t + 0.36, 'china', 1250 * r, 0.24);
    },
  ],
  bottle: [
    -32,
    0.06,
    (S, d, t, r) => {
      S.knock(d, t, 'glass', 980 * r, 0.6, { cut: 0.12 });
      S.knock(d, t, 'wood', 330 * r, 0.4);
    },
  ],
  bottles: [
    -27,
    0.08,
    (S, d, t, r, R) => {
      S.knock(d, t, 'wood', 250 * r, 0.8);
      for (let i = 0; i < 11; i++) S.knock(d, t + 0.01 + R() * 0.42, 'glass', (820 + 620 * R()) * r, 0.14 + 0.3 * R(), { cut: 0.09 });
    },
  ],
  cap: [
    -32,
    0.05,
    (S, d, t, r) => {
      S.knock(d, t, 'tin', 1300 * r, 0.6);
      S.nz(d, t + 0.01, 0.4, 0.3, { ty: 'highpass', f: 4200 * r, q: 0.6, a: 0.004 });
      run(5, 0.2, 0.62).forEach((q, i) => S.knock(d, t + 0.36 + q, 'coin', 3900 * r, 0.3 / (1 + i)));
    },
  ],
  ice: [
    -34,
    0.05,
    (S, d, t, r, R) => {
      for (const q of [0, 0.09, 0.15, 0.4, 0.47]) S.knock(d, t + q, 'glass', (2100 + 900 * R()) * r, 0.4, { cut: 0.05 });
      S.bub(d, t + 0.2, 620 * r, 0.12);
    },
  ],
  clink: [
    -31,
    0.08,
    (S, d, t, r) => {
      S.knock(d, t, 'glass', 1390 * r, 0.6);
      S.knock(d, t + 0.006, 'glass', 1540 * r, 0.45);
    },
  ],
  toaster: [
    -29,
    0.05,
    (S, d, t, r) => {
      S.knock(d, t, 'iron', 700 * r, 0.6, { cut: 0.04 });
      S.osc(d, t + 0.01, 210 * r, 0.22, 0.24, { w: 'sawtooth', to: 330 * r, vib: 90, vf: 31 });
      S.knock(d, t + 0.1, 'tin', 560 * r, 0.7);
      S.knock(d, t + 0.15, 'card', 380 * r, 0.6);
      S.spikes(d, t + 0.13, 0.25, 6, 0.4, { f: 2600, q: 1, ms: 5 });
    },
  ],
  pan: [
    -30,
    0.06,
    (S, d, t, r) => {
      S.knock(d, t, 'iron', 520 * r, 0.6, { cut: 0.18 });
      S.knock(d, t + 0.05, 'iron', 530 * r, 0.24, { cut: 0.12 });
      S.nz(d, t + 0.14, 1, 0.14, { ty: 'highpass', f: 2800, q: 0.5, a: 0.06 });
      S.spikes(d, t + 0.16, 0.95, 30, (u) => 0.5 * (1 - u), { f: 3600, q: 1, ms: 4 });
    },
  ],
  /* it sings. Five notes, and nobody in the kitchen likes to say which */
  kettle: [
    -25,
    0.12,
    (S, d, t, r) => {
      const at = [0.35, 1.1, 1.46, 2.18, 2.54],
        len = [0.82, 0.42, 0.78, 0.42, 1.7];
      S.nz(d, t, 4.3, 0.09, { f: 2900 * r, q: 1.6, a: 0.5, hold: true });
      KETTLE.forEach((f, i) => {
        const p = i ? KETTLE[i - 1] : f * 0.8;
        S.osc(d, t + at[i], p * r, len[i], 0.16, {
          a: 0.05,
          hold: true,
          vib: 9,
          vf: 7,
          path: [
            [0.09, f * r],
            [len[i], f * r * (i === 4 ? 0.9 : 1)],
          ],
        });
        S.osc(d, t + at[i], p * 2 * r, len[i], 0.03, { a: 0.06, hold: true, path: [[0.09, f * 2 * r]] });
        S.nz(d, t + at[i], len[i], 0.18, { f: f * r, q: 26, a: 0.07, hold: true });
      });
    },
  ],

  // ---- hands, cloth
  pickup: [
    -34,
    0.06,
    (S, d, t, r) => {
      S.nz(d, t, 0.13, 0.24, { k: 'pink', f: 900 * r, to: 2300 * r, q: 0.8, a: 0.03 });
      S.knock(d, t + 0.09, 'wood', 640 * r, 0.24);
    },
  ],
  zip: [
    -31,
    0.02,
    (S, d, t, r) => {
      S.spikes(d, t, 0.4, 74, (u) => 0.3 + 0.5 * u, { f: 1800 * r, to: 4300 * r, q: 2.4, ms: 2.4, even: true, when: (u) => Math.pow(u, 0.8) });
      S.knock(d, t + 0.41, 'steel', 2600 * r, 0.24, { cut: 0.02 });
    },
  ],
  cloth: [
    -36,
    0,
    (S, d, t, r) => {
      S.nz(d, t, 0.26, 0.22, { k: 'pink', f: 700 * r, to: 1500 * r, q: 0.6, a: 0.08 });
      S.nz(d, t + 0.2, 0.3, 0.14, { k: 'pink', f: 1300 * r, to: 600 * r, q: 0.6, a: 0.1 });
    },
  ],
  snap: [
    -37,
    0.02,
    (S, d, t, r) => {
      S.knock(d, t, 'steel', 2100 * r, 0.6, { cut: 0.01 });
      S.knock(d, t + 0.002, 'soft', 240 * r, 0.5);
    },
  ],
  bagdown: [
    -29,
    0.05,
    (S, d, t, r, R) => {
      S.knock(d, t, 'soft', 80 * r, 1);
      S.nz(d, t, 0.24, 0.3, { k: 'pink', f: 520 * r, q: 0.6, a: 0.01 });
      for (let i = 0; i < 3; i++) S.knock(d, t + 0.03 + R() * 0.12, 'steel', (2200 + 900 * R()) * r, 0.08, { cut: 0.03 });
      S.knock(d, t + 0.06, 'card', 300 * r, 0.4);
    },
  ],
  match: [
    -30,
    0.05,
    (S, d, t, r) => {
      S.spikes(d, t, 0.14, 40, 0.8, { f: 3400 * r, q: 1, ms: 3, even: true });
      S.nz(d, t + 0.11, 0.55, 0.4, { k: 'pink', f: 700 * r, to: 2600 * r, q: 0.6, a: 0.06 });
      S.spikes(d, t + 0.3, 0.6, 7, 0.2, { f: 2600, q: 1.4, ms: 4 });
    },
  ],
  lighter: [
    -32,
    0.04,
    (S, d, t, r) => {
      S.knock(d, t, 'steel', 1750 * r, 0.4, { cut: 0.05 });
      for (const q of [0.16, 0.42]) S.spikes(d, t + q, 0.05, 7, 0.9, { f: 4300 * r, q: 1.3, ms: 3, even: true });
      S.nz(d, t + 0.46, 0.4, 0.24, { k: 'pink', f: 520, q: 0.7, a: 0.03 });
    },
  ],
  puff: [
    -34,
    0.02,
    (S, d, t, r) => {
      S.nz(d, t, 0.2, 0.4, { k: 'pink', f: 1150 * r, to: 560 * r, q: 0.7, a: 0.03 });
      S.nz(d, t + 0.13, 0.3, 0.05, { f: 3000, q: 0.8, a: 0.05 });
    },
  ],
  lantern: [
    -31,
    0.06,
    (S, d, t, r) => {
      S.rub(
        d,
        t,
        [
          [0, 210 * r],
          [0.16, 300 * r],
        ],
        0.07,
        {
          body: [
            [1300 * r, 8, 1],
            [2500 * r, 8, 0.7],
          ],
        },
      );
      S.knock(d, t + 0.2, 'glass', 1450 * r, 0.3, { cut: 0.08 });
      S.knock(d, t + 0.2, 'tin', 620 * r, 0.4);
      S.nz(d, t + 0.36, 0.5, 0.36, { k: 'pink', f: 380, to: 900, q: 0.7, a: 0.05 });
    },
  ],
  sweep: [
    -33,
    0.05,
    (S, d, t, r) => {
      S.nz(d, t, 0.46, 0.24, { f: 1700 * r, to: 3000 * r, q: 0.6, a: 0.16 });
      S.spikes(d, t + 0.05, 0.36, 20, 0.3, { f: 2700 * r, q: 1, ms: 5 });
    },
  ],
  rope: [
    -32,
    0.1,
    (S, d, t, r) =>
      S.rub(
        d,
        t,
        [
          [0, 19 * r],
          [0.4, 33 * r],
          [0.9, 24 * r],
          [1.3, 40 * r],
        ],
        0.24,
        {
          body: [
            [300 * r, 5, 1],
            [690 * r, 6, 0.7],
            [1500 * r, 5, 0.3],
          ],
          jit: 0.24,
          dip: 0.4,
        },
      ),
  ],
  knot: [
    -32,
    0.04,
    (S, d, t, r) => {
      S.nz(d, t, 0.16, 0.2, { k: 'pink', f: 900 * r, to: 2100 * r, q: 0.8, a: 0.06 });
      S.rub(
        d,
        t + 0.12,
        [
          [0, 110 * r],
          [0.22, 270 * r],
        ],
        0.16,
        {
          body: [
            [640 * r, 5, 1],
            [1500 * r, 6, 0.7],
          ],
          jit: 0.2,
        },
      );
      S.knock(d, t + 0.35, 'soft', 190 * r, 0.5);
    },
  ],
  chair: [
    -28,
    0.12,
    (S, d, t, r) => {
      S.rub(
        d,
        t,
        [
          [0, 74 * r],
          [0.12, 128 * r],
          [0.36, 92 * r],
        ],
        0.26,
        {
          body: [
            [300 * r, 5, 1],
            [760 * r, 6, 0.8],
            [1500 * r, 6, 0.4],
          ],
          jit: 0.2,
          dip: 0.34,
        },
      );
      S.knock(d, t + 0.38, 'wood', 330 * r, 0.5);
      S.knock(d, t + 0.42, 'wood', 350 * r, 0.24);
    },
  ],
  sit: [
    -33,
    0.03,
    (S, d, t, r) => {
      S.nz(d, t, 0.3, 0.24, { k: 'pink', f: 620 * r, q: 0.6, a: 0.07 });
      S.knock(d, t + 0.12, 'soft', 92 * r, 0.6);
      S.rub(
        d,
        t + 0.16,
        [
          [0, 40 * r],
          [0.24, 64 * r],
        ],
        0.12,
        {
          body: [
            [430 * r, 6, 1],
            [1000 * r, 6, 0.6],
          ],
        },
      );
    },
  ],
  springs: [
    -31,
    0.04,
    (S, d, t, r, R) => {
      for (const q of [0, 0.2, 0.47]) {
        S.rub(
          d,
          t + q,
          [
            [0, (260 + 90 * R()) * r],
            [0.16, (380 + 90 * R()) * r],
          ],
          0.09,
          {
            body: [
              [1300 * r, 10, 1],
              [2300 * r, 10, 0.8],
            ],
          },
        );
        S.knock(d, t + q + 0.03, 'steel', (1500 + 700 * R()) * r, 0.09, { cut: 0.12 });
      }
      S.knock(d, t + 0.02, 'soft', 84 * r, 0.6);
    },
  ],
  crate: [
    -28,
    0.12,
    (S, d, t, r) => {
      S.knock(d, t, 'ply', 200 * r, 0.9);
      S.knock(d, t + 0.02, 'wood', 340 * r, 0.6);
      S.knock(d, t + 0.09, 'ply', 215 * r, 0.4);
      S.nz(d, t + 0.05, 0.16, 0.1, { k: 'pink', f: 900 * r, q: 1, a: 0.03 });
    },
  ],
  ladder: [
    -29,
    0.12,
    (S, d, t, r, R) => {
      for (const q of [0, 0.31, 0.6]) {
        S.knock(d, t + q, 'wood', (300 + 40 * R()) * r, 0.7);
        S.knock(d, t + q + 0.05, 'ply', 260 * r, 0.24);
      }
      S.rub(
        d,
        t + 0.36,
        [
          [0, 46 * r],
          [0.2, 70 * r],
        ],
        0.1,
        { body: [[540 * r, 7, 1]] },
      );
    },
  ],
  pat: [
    -34,
    0.02,
    (S, d, t, r) => {
      for (const q of [0, 0.24, 0.45]) S.knock(d, t + q, 'soft', 190 * r, 0.7);
      S.nz(d, t, 0.5, 0.05, { k: 'pink', f: 1100, q: 0.6, a: 0.1 });
    },
  ],
};
