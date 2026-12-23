// Shops, paper, tapes and records, tools.
import { run, type Table } from './make';
export const SHOP: Table = {
  // ---- shops
  coin: [-31, 0.1, (S, d, t, r) => run(5, 0.17, 0.66).forEach((q, i) => S.knock(d, t + q, 'coin', (4300 + 60 * i) * r, 0.7 / (1 + i * 0.7)))],
  /* a bell on a spring: it has more to say than one ring */
  shopbell: [
    -25,
    0.25,
    (S, d, t, r, R) => {
      run(6, 0.13, 1.08).forEach((q, i) => {
        S.knock(d, t + q, 'brass', (i % 2 ? 1980 : 2093) * r, 0.5 / (1 + i * 0.4) + 0.05 * R());
        S.knock(d, t + q + 0.05, 'brass', 2480 * r, 0.16 / (1 + i * 0.4));
      });
    },
    false,
    4,
  ],
  /* the lever, the bell, and all the change jumps */
  till: [
    -25,
    0.12,
    (S, d, t, r, R) => {
      S.knock(d, t, 'iron', 460 * r, 0.6, { cut: 0.05 });
      S.knock(d, t + 0.05, 'plastic', 420 * r, 0.6);
      S.knock(d, t + 0.1, 'brass', 1870 * r, 0.6);
      S.nz(d, t + 0.13, 0.2, 0.3, { k: 'pink', f: 640 * r, to: 1100 * r, q: 1, a: 0.03 });
      S.knock(d, t + 0.33, 'ply', 210 * r, 0.8);
      for (let i = 0; i < 7; i++) S.knock(d, t + 0.33 + R() * 0.14, 'coin', (3400 + 1500 * R()) * r, 0.14, { cut: 0.05 });
    },
  ],
  tillshut: [
    -29,
    0.1,
    (S, d, t, r, R) => {
      S.nz(d, t, 0.16, 0.24, { k: 'pink', f: 1000 * r, to: 600 * r, q: 1, a: 0.03 });
      S.knock(d, t + 0.16, 'tin', 270 * r, 0.8);
      S.knock(d, t + 0.165, 'iron', 420 * r, 0.3, { cut: 0.05 });
      for (let i = 0; i < 5; i++) S.knock(d, t + 0.17 + R() * 0.12, 'coin', (3500 + 1400 * R()) * r, 0.12, { cut: 0.05 });
    },
  ],
  coins: [
    -29,
    0.06,
    (S, d, t, r, R) => {
      for (let i = 0; i < 12; i++) S.knock(d, t + Math.pow(R(), 1.6) * 0.6, 'coin', (3300 + 2000 * R()) * r, 0.14 + 0.3 * R(), { cut: 0.08 });
    },
  ],
  /* down the slot, round the corner, and it is gone */
  coinslot: [
    -31,
    0.06,
    (S, d, t, r) => {
      S.knock(d, t, 'coin', 4300 * r, 0.5, { cut: 0.05 });
      run(7, 0.085, 0.84).forEach((q, i) => S.knock(d, t + 0.1 + q, i % 2 ? 'tin' : 'coin', (i % 2 ? 900 : 3700) * r, 0.3, { cut: 0.03 }));
      S.knock(d, t + 0.52, 'plastic', 420 * r, 0.7);
      S.knock(d, t + 0.53, 'tin', 420 * r, 0.4);
    },
  ],
  coinback: [
    -28,
    0.08,
    (S, d, t, r) => {
      S.knock(d, t, 'plastic', 520 * r, 0.6);
      S.knock(d, t + 0.16, 'coin', 4000 * r, 0.5, { cut: 0.06 });
      S.knock(d, t + 0.21, 'tin', 640 * r, 0.7);
      S.knock(d, t + 0.27, 'coin', 4250 * r, 0.4);
      S.knock(d, t + 0.36, 'coin', 4100 * r, 0.2);
    },
  ],
  ding: [
    -28,
    0.2,
    (S, d, t, r) => {
      S.knock(d, t, 'plastic', 640 * r, 0.3);
      S.knock(d, t + 0.006, 'brass', 2140 * r, 0.7);
    },
  ],
  bag: [
    -30,
    0.02,
    (S, d, t, r) => {
      S.spikes(d, t, 0.8, 46, (u) => 0.8 * Math.sin(Math.PI * Math.min(1, u * 1.3)), { f: 2300 * r, q: 0.8, ms: 8 });
      S.nz(d, t, 0.7, 0.06, { f: 3400, q: 0.6, a: 0.2 });
    },
  ],
  keys: [
    -33,
    0.05,
    (S, d, t, r, R) => {
      for (let i = 0; i < 9; i++) S.knock(d, t + R() * 0.45, i % 3 ? 'steel' : 'brass', (2700 + 1700 * R()) * r, 0.14 + 0.2 * R(), { cut: 0.05 });
    },
  ],
  /* round and round and round and out */
  gumball: [
    -28,
    0.05,
    (S, d, t, r) => {
      S.spikes(d, t, 0.4, 7, 0.9, { f: 1900 * r, q: 2, ms: 6, even: true });
      run(15, 0.1, 0.9).forEach((q, i) => S.knock(d, t + 0.5 + q, 'plastic', (760 + 18 * i) * r, 0.24 + 0.02 * i));
      S.knock(d, t + 1.36, 'steel', 1500 * r, 0.4, { cut: 0.04 });
      S.knock(d, t + 1.38, 'plastic', 640 * r, 0.6);
    },
  ],
  scales: [
    -33,
    0.05,
    (S, d, t, r) => {
      S.knock(d, t, 'tin', 520 * r, 0.6);
      S.rub(
        d,
        t + 0.02,
        [
          [0, 180 * r],
          [0.14, 120 * r],
          [0.3, 170 * r],
          [0.46, 130 * r],
        ],
        0.05,
        {
          body: [
            [1100 * r, 9, 1],
            [2200 * r, 9, 0.6],
          ],
        },
      );
      S.knock(d, t + 0.1, 'steel', 1100 * r, 0.12);
    },
  ],
  stamp: [
    -30,
    0.05,
    (S, d, t, r) => {
      S.knock(d, t, 'soft', 260 * r, 0.4);
      S.knock(d, t + 0.26, 'ply', 240 * r, 0.9);
      S.knock(d, t + 0.262, 'card', 300 * r, 0.9);
      S.nz(d, t + 0.36, 0.05, 0.1, { f: 1900, q: 1, a: 0.02 });
    },
  ],
  pricegun: [
    -31,
    0.04,
    (S, d, t, r) => {
      S.spikes(d, t, 0.08, 4, 0.6, { f: 2600 * r, q: 2, ms: 4, even: true });
      S.knock(d, t + 0.09, 'plastic', 620 * r, 1);
      S.knock(d, t + 0.17, 'plastic', 860 * r, 0.5);
      S.knock(d, t + 0.18, 'steel', 1900 * r, 0.12, { cut: 0.03 });
    },
  ],
  /* a wheel of order slips, a rack of paperbacks: it slows down and thinks about one more */
  spin: [
    -30,
    0.06,
    (S, d, t, r) =>
      run(17, 0.04, 1.12).forEach((q, i) =>
        S.knock(d, t + q, i % 2 ? 'plastic' : 'steel', (i % 2 ? 1300 : 1750) * r, 0.5 * (1 - i / 22), { cut: 0.015 }),
      ),
  ],
  snip: [
    -33,
    0.03,
    (S, d, t, r) => {
      S.nz(d, t, 0.08, 0.24, { f: 5200 * r, to: 6800 * r, q: 2, a: 0.03 });
      S.knock(d, t + 0.085, 'steel', 2500 * r, 0.6, { cut: 0.03 });
      S.nz(d, t + 0.09, 0.02, 0.3, { f: 3000, q: 0.8 });
    },
  ],

  // ---- paper and writing
  paper: [
    -33,
    0.02,
    (S, d, t, r) => {
      S.spikes(d, t, 0.32, 17, 0.6, { f: 3100 * r, q: 0.8, ms: 7 });
      S.nz(d, t, 0.3, 0.11, { f: 3800 * r, q: 0.6, a: 0.07 });
    },
  ],
  type: [
    -35,
    0.04,
    (S, d, t, r, R) => {
      S.knock(d, t, 'plastic', 840 * r, 0.5);
      S.knock(d, t + 0.02, 'iron', (980 + 120 * R()) * r, 0.5, { cut: 0.015 });
      S.knock(d, t + 0.022, 'card', 420 * r, 0.7);
      S.knock(d, t + 0.09, 'plastic', 620 * r, 0.16);
    },
  ],
  page: [
    -34,
    0.02,
    (S, d, t, r) => {
      S.nz(d, t, 0.3, 0.26, { f: 1500 * r, to: 3400 * r, q: 0.8, a: 0.13 });
      S.spikes(d, t + 0.05, 0.26, 7, 0.5, { f: 2700 * r, q: 0.9, ms: 6 });
      S.knock(d, t + 0.31, 'card', 300 * r, 0.2);
    },
  ],
  crumple: [
    -29,
    0.03,
    (S, d, t, r) => {
      S.spikes(d, t, 0.9, 62, (u) => 0.9 * (1 - 0.4 * u), { f: 2300 * r, q: 0.7, ms: 7 });
      S.nz(d, t, 0.8, 0.1, { f: 3000 * r, q: 0.5, a: 0.1 });
    },
  ],
  tear: [
    -29,
    0.03,
    (S, d, t, r) =>
      S.spikes(d, t, 0.5, 105, (u) => 0.5 + 0.4 * u, { f: 1900 * r, to: 3900 * r, q: 0.8, ms: 4, even: true, when: (u) => Math.pow(u, 0.75) }),
  ],
  fold: [
    -35,
    0.01,
    (S, d, t, r) => {
      S.spikes(d, t, 0.2, 9, 0.6, { f: 2600 * r, q: 0.8, ms: 6 });
      S.nz(d, t + 0.24, 0.26, 0.24, { f: 2900 * r, to: 4600 * r, q: 1.3, a: 0.05 });
    },
  ],
  envelope: [
    -34,
    0.02,
    (S, d, t, r) => {
      S.nz(d, t, 0.22, 0.2, { f: 2100 * r, to: 3200 * r, q: 0.8, a: 0.09 });
      S.knock(d, t + 0.2, 'card', 360 * r, 0.5);
      S.spikes(d, t + 0.24, 0.2, 9, 0.5, { f: 3000 * r, q: 0.9, ms: 6 });
    },
  ],
  mailbox: [
    -29,
    0.08,
    (S, d, t, r) => {
      S.rub(
        d,
        t,
        [
          [0, 230 * r],
          [0.18, 390 * r],
        ],
        0.1,
        {
          body: [
            [1250 * r, 9, 1],
            [2500 * r, 9, 0.7],
          ],
        },
      );
      S.knock(d, t + 0.24, 'tin', 420 * r, 0.8);
      S.knock(d, t + 0.32, 'tin', 440 * r, 0.3);
    },
  ],
  /* the one that was stuck, and then all the others */
  letters: [
    -27,
    0.04,
    (S, d, t, r, R) => {
      S.knock(d, t, 'tin', 400 * r, 0.6);
      S.spikes(d, t + 0.05, 1.2, 60, (u) => 0.8 * Math.sin(Math.PI * Math.min(1, 0.15 + u)), { f: 2200 * r, q: 0.7, ms: 9 });
      for (let i = 0; i < 11; i++) S.knock(d, t + 0.12 + 1.1 * R(), 'card', (260 + 180 * R()) * r, 0.3 + 0.4 * R());
    },
  ],
  pin: [
    -40,
    0.01,
    (S, d, t, r) => {
      S.spikes(d, t, 0.05, 4, 0.8, { f: 2100 * r, q: 0.8, ms: 4, even: true });
      S.knock(d, t + 0.055, 'soft', 360 * r, 0.6);
      S.knock(d, t + 0.057, 'ply', 420 * r, 0.3);
    },
  ],
  staple: [
    -32,
    0.03,
    (S, d, t, r) => {
      S.knock(d, t, 'plastic', 480 * r, 0.7);
      S.knock(d, t + 0.05, 'steel', 1500 * r, 0.6, { cut: 0.014 });
      S.spikes(d, t + 0.05, 0.04, 4, 0.8, { f: 2800, q: 0.8, ms: 4 });
      S.knock(d, t + 0.13, 'plastic', 640 * r, 0.3);
    },
  ],
  tapestrip: [
    -29,
    0.03,
    (S, d, t, r) => {
      S.spikes(d, t, 0.42, 95, (u) => 0.6 + 0.3 * u, { f: 2500 * r, to: 3700 * r, q: 1.6, ms: 3.4, even: true });
      S.spikes(d, t + 0.52, 0.04, 3, 1.2, { f: 2700 * r, q: 0.8, ms: 4 });
    },
  ],
  write: [
    -38,
    0.01,
    (S, d, t, r, R) => {
      let q = 0;
      for (let i = 0; i < 7; i++) {
        const l = 0.05 + 0.09 * R();
        S.nz(d, t + q, l, 0.26, { f: (2600 + 1500 * R()) * r, to: (2600 + 1500 * R()) * r, q: 1.2, a: l * 0.4 });
        if (R() < 0.5) S.knock(d, t + q, 'wood', 1100 * r, 0.12);
        q += l + 0.03 + 0.05 * R();
      }
    },
  ],
  rub: [
    -35,
    0.01,
    (S, d, t, r) => {
      for (let i = 0; i < 6; i++) S.nz(d, t + i * 0.12, 0.11, 0.26, { k: 'pink', f: (i % 2 ? 900 : 1150) * r, q: 1.1, a: 0.04 });
    },
  ],
  marker: [
    -34,
    0.02,
    (S, d, t, r, R) => {
      for (const q of [0, 0.22, 0.38, 0.66]) {
        const l = 0.1 + 0.08 * R();
        S.nz(d, t + q, l, 0.16, { f: 2100 * r, q: 0.9, a: 0.03 });
        S.rub(
          d,
          t + q,
          [
            [0, (780 + 300 * R()) * r],
            [l, (1000 + 400 * R()) * r],
          ],
          0.05,
          {
            body: [
              [1900 * r, 8, 1],
              [3000 * r, 8, 0.6],
            ],
          },
        );
      }
    },
  ],
  crayon: [
    -37,
    0.01,
    (S, d, t, r) => {
      for (let i = 0; i < 7; i++) S.nz(d, t + i * 0.1, 0.095, 0.3, { k: 'pink', f: (i % 2 ? 1500 : 1900) * r, q: 0.8, a: 0.03 });
    },
  ],
  chalk: [
    -32,
    0.12,
    (S, d, t, r, R) => {
      for (const q of [0, 0.21, 0.36, 0.62]) {
        const l = 0.07 + 0.1 * R();
        S.knock(d, t + q, 'stone', 1150 * r, 0.7);
        S.nz(d, t + q + 0.008, l, 0.24, { f: (2500 + 700 * R()) * r, q: 1.6, a: 0.01, hold: true });
      }
      if (R() < 0.3)
        S.rub(
          d,
          t + 0.64,
          [
            [0, 1500 * r],
            [0.1, 1900 * r],
          ],
          0.03,
          { body: [[3100, 9, 1]] },
        );
    },
  ],
  chalktap: [
    -35,
    0.15,
    (S, d, t, r) => {
      S.knock(d, t, 'stone', 1300 * r, 0.9);
      S.knock(d, t + 0.001, 'ply', 380 * r, 0.3);
    },
  ],
  wipe: [
    -35,
    0.02,
    (S, d, t, r) => {
      S.nz(d, t, 0.42, 0.3, { k: 'pink', f: 700 * r, to: 1300 * r, q: 0.7, a: 0.16 });
      S.nz(d, t + 0.44, 0.4, 0.26, { k: 'pink', f: 1200 * r, to: 650 * r, q: 0.7, a: 0.14 });
    },
  ],
  cards: [
    -30,
    0.03,
    (S, d, t, r) => {
      S.spikes(d, t, 0.42, 26, 0.7, { f: 2100 * r, q: 1.1, ms: 4, even: true, when: (u) => Math.pow(u, 0.6) });
      S.spikes(d, t + 0.6, 0.46, 30, (u) => 0.3 + 0.6 * u, { f: 1700 * r, to: 2900 * r, q: 1.1, ms: 4, even: true, when: (u) => Math.pow(u, 0.7) });
      S.knock(d, t + 1.12, 'card', 330 * r, 0.7);
      S.knock(d, t + 1.24, 'card', 350 * r, 0.5);
    },
  ],
  cardflip: [
    -36,
    0.02,
    (S, d, t, r) => {
      S.nz(d, t, 0.07, 0.16, { f: 2600 * r, q: 0.8, a: 0.03 });
      S.knock(d, t + 0.07, 'card', 430 * r, 0.8);
    },
  ],
  pack: [
    -30,
    0.02,
    (S, d, t, r) => {
      S.spikes(d, t, 0.3, 34, 0.7, { f: 3700 * r, q: 0.9, ms: 5 });
      S.spikes(d, t + 0.34, 0.4, 30, 0.6, { f: 3000 * r, q: 0.8, ms: 7 });
      S.knock(d, t + 0.8, 'card', 380 * r, 0.4);
    },
  ],
  lick: [
    -40,
    0,
    (S, d, t, r) => {
      S.nz(d, t, 0.22, 0.24, { k: 'pink', f: 1500 * r, to: 2500 * r, q: 1.4, a: 0.06 });
      S.bub(d, t + 0.2, 700 * r, 0.1, 0.04);
    },
  ],
  map: [
    -29,
    0.03,
    (S, d, t, r) => {
      for (const [q, v] of [
        [0, 1],
        [0.34, 0.8],
        [0.6, 0.6],
      ]) {
        S.nz(d, t + q, 0.3, 0.3 * v, { k: 'pink', f: 700 * r, to: 1700 * r, q: 0.6, a: 0.09 });
        S.spikes(d, t + q, 0.26, 11, 0.8 * v, { f: 1900 * r, q: 0.8, ms: 9 });
      }
    },
  ],
  sharpener: [
    -31,
    0.04,
    (S, d, t, r) => {
      for (let i = 0; i < 4; i++) {
        S.spikes(d, t + i * 0.3, 0.28, 17, 0.6, { f: (1500 + 90 * i) * r, q: 1.6, ms: 7, even: true });
        S.nz(d, t + i * 0.3, 0.28, 0.16, { k: 'pink', f: 900 * r, q: 1, a: 0.1 });
      }
      S.knock(d, t + 1.24, 'plastic', 700 * r, 0.4);
    },
  ],

  // ---- tapes and records
  tape: [
    -29,
    0.03,
    (S, d, t, r) => {
      S.nz(d, t, 0.13, 0.16, { k: 'pink', f: 1100 * r, q: 1.2, a: 0.04 });
      S.knock(d, t + 0.13, 'plastic', 660 * r, 0.7);
      S.knock(d, t + 0.3, 'plastic', 440 * r, 1);
      S.knock(d, t + 0.305, 'steel', 1400 * r, 0.16, { cut: 0.03 });
    },
  ],
  tapeout: [
    -29,
    0.03,
    (S, d, t, r) => {
      S.knock(d, t, 'steel', 1050 * r, 0.4, { cut: 0.03 });
      S.knock(d, t + 0.02, 'plastic', 500 * r, 0.9);
      S.osc(d, t + 0.03, 190 * r, 0.12, 0.1, { w: 'triangle', to: 270 * r, vib: 70, vf: 28 });
      S.nz(d, t + 0.16, 0.14, 0.16, { k: 'pink', f: 1300 * r, q: 1.2, a: 0.04 });
    },
  ],
  play: [
    -32,
    0.03,
    (S, d, t, r) => {
      S.knock(d, t, 'plastic', 410 * r, 1);
      S.knock(d, t + 0.012, 'steel', 1150 * r, 0.24, { cut: 0.02 });
      S.osc(d, t + 0.04, 96 * r, 0.3, 0.06, { w: 'triangle', to: 118 * r, a: 0.05 });
      S.nz(d, t + 0.05, 0.35, 0.03, { f: 3400, q: 0.6, a: 0.12 });
    },
  ],
  stop: [
    -31,
    0.03,
    (S, d, t, r) => {
      S.knock(d, t, 'plastic', 480 * r, 0.9);
      S.knock(d, t + 0.045, 'plastic', 700 * r, 0.7);
      S.knock(d, t + 0.047, 'steel', 1600 * r, 0.16, { cut: 0.02 });
    },
  ],
  /* two keys at once, one finger each: she has practiced that */
  rec: [
    -31,
    0.03,
    (S, d, t, r) => {
      S.knock(d, t, 'plastic', 400 * r, 1);
      S.knock(d, t + 0.022, 'plastic', 440 * r, 0.9);
      S.knock(d, t + 0.03, 'steel', 1100 * r, 0.24, { cut: 0.02 });
      S.nz(d, t + 0.08, 0.5, 0.035, { ty: 'highpass', f: 2800, q: 0.5, a: 0.2 });
      S.osc(d, t + 0.05, 104 * r, 0.4, 0.05, { w: 'triangle', a: 0.08 });
    },
  ],
  case: [
    -34,
    0.03,
    (S, d, t, r) => {
      S.rub(
        d,
        t,
        [
          [0, 260 * r],
          [0.09, 420 * r],
        ],
        0.05,
        {
          body: [
            [1700 * r, 7, 1],
            [2900 * r, 7, 0.7],
          ],
        },
      );
      S.knock(d, t + 0.1, 'plastic', 1150 * r, 0.7);
      S.knock(d, t + 0.13, 'plastic', 900 * r, 0.6);
    },
  ],
  /* the only repair everybody can do */
  pencil: [
    -36,
    0.02,
    (S, d, t, r, R) => {
      let q = 0;
      for (let i = 0; i < 13; i++) {
        S.knock(d, t + q, 'plastic', (1500 + 120 * (i % 2)) * r, 0.4 + 0.2 * R());
        q += 0.075 + 0.05 * R();
      }
      S.nz(d, t, 1.3, 0.04, { f: 2300, q: 1, a: 0.1, hold: true });
    },
  ],
  tapeeaten: [
    -27,
    0.05,
    (S, d, t, r) => {
      S.osc(d, t, 520 * r, 1.1, 0.12, { w: 'triangle', to: 150 * r, vib: 160, vf: 8, hold: true });
      S.osc(d, t, 780 * r, 1, 0.06, { w: 'triangle', to: 210 * r, vib: 200, vf: 11 });
      S.spikes(d, t + 0.4, 0.9, 50, 0.6, { f: 2500 * r, q: 0.8, ms: 7 });
      S.rub(
        d,
        t + 0.7,
        [
          [0, 210 * r],
          [0.35, 90 * r],
        ],
        0.1,
        {
          body: [
            [900 * r, 6, 1],
            [1900 * r, 6, 0.6],
          ],
        },
      );
      S.knock(d, t + 1.35, 'plastic', 420 * r, 0.9);
    },
  ],
  needle: [
    -31,
    0.03,
    (S, d, t, r) => {
      S.knock(d, t, 'soft', 105 * r, 0.6);
      S.spikes(d, t + 0.01, 0.07, 5, 1, { f: 1700 * r, q: 0.7, ms: 7 });
      S.spikes(d, t + 0.1, 1.2, 15, (u) => 0.4 * (1 - 0.6 * u), { f: 2900, q: 1, ms: 3 });
      S.nz(d, t + 0.05, 1.2, 0.03, { k: 'pink', ty: 'highpass', f: 900, q: 0.5, a: 0.2 });
    },
  ],
  needleup: [
    -33,
    0.03,
    (S, d, t, r) => {
      S.nz(d, t, 0.06, 0.24, { f: 1500 * r, to: 3000 * r, q: 1.1, a: 0.01 });
      S.knock(d, t + 0.4, 'plastic', 700 * r, 0.4);
    },
  ],
  sleeve: [
    -33,
    0.02,
    (S, d, t, r) => {
      S.nz(d, t, 0.45, 0.24, { k: 'pink', f: 900 * r, to: 1900 * r, q: 0.7, a: 0.16 });
      S.knock(d, t + 0.46, 'card', 240 * r, 0.6);
    },
  ],

  // ---- tools and machines
  winch: [
    -32,
    0.1,
    (S, d, t, r) => {
      S.knock(d, t, 'iron', 820 * r, 0.7, { cut: 0.03 });
      S.knock(d, t + 0.004, 'steel', 1500 * r, 0.3, { cut: 0.02 });
    },
  ],
  crank: [
    -28,
    0.12,
    (S, d, t, r) => {
      for (let i = 0; i < 9; i++) S.knock(d, t + i * 0.115, 'iron', (640 + (i % 3) * 30) * r, 0.5, { cut: 0.03 });
      S.rub(
        d,
        t,
        [
          [0, 64 * r],
          [0.5, 90 * r],
          [1.05, 60 * r],
        ],
        0.1,
        {
          body: [
            [600 * r, 7, 1],
            [1300 * r, 7, 0.6],
          ],
        },
      );
    },
  ],
  hammer: [
    -24,
    0.25,
    (S, d, t, r) => {
      S.knock(d, t, 'steel', 1350 * r, 0.7, { cut: 0.09 });
      S.knock(d, t, 'ply', 200 * r, 0.9);
      S.knock(d, t + 0.001, 'wood', 430 * r, 0.5);
    },
  ],
  saw: [
    -27,
    0.12,
    (S, d, t, r) => {
      for (const [q, f] of [
        [0, 1500],
        [0.42, 1150],
      ]) {
        S.spikes(d, t + q, 0.36, 40, (u) => 0.9 * Math.sin(Math.PI * u), { f: f * r, q: 1.2, ms: 6, even: true });
        S.nz(d, t + q, 0.36, 0.2, { k: 'pink', f: f * 0.6 * r, q: 0.9, a: 0.12 });
      }
    },
  ],
  ratchet: [
    -31,
    0.08,
    (S, d, t, r) => {
      for (let i = 0; i < 8; i++) S.knock(d, t + i * 0.042, 'steel', (1900 + 30 * i) * r, 0.5, { cut: 0.014 });
    },
  ],
  solder: [
    -36,
    0.02,
    (S, d, t, r) => {
      S.nz(d, t, 0.8, 0.14, { ty: 'highpass', f: 3800 * r, q: 0.6, a: 0.05 });
      S.spikes(d, t, 0.7, 20, (u) => 0.5 * (1 - u), { f: 4300 * r, q: 1, ms: 4 });
      S.knock(d, t + 0.9, 'steel', 2300 * r, 0.12, { cut: 0.03 });
    },
  ],
  wire: [
    -33,
    0.05,
    (S, d, t, r) => {
      S.knock(d, t, 'steel', 1900 * r, 0.7, { cut: 0.02 });
      S.osc(d, t + 0.004, 310 * r, 0.5, 0.08, { w: 'triangle', to: 280 * r, vib: 40, vf: 17 });
      S.osc(d, t + 0.004, 1270 * r, 0.3, 0.05, { to: 1180 * r });
    },
  ],
  /* enamel coming off a sign, and it does not want to */
  scrape: [
    -26,
    0.15,
    (S, d, t, r) => {
      S.rub(
        d,
        t,
        [
          [0, 210 * r],
          [0.3, 380 * r],
          [0.7, 300 * r],
        ],
        0.14,
        {
          body: [
            [1250 * r, 9, 1],
            [2350 * r, 10, 0.8],
            [3900 * r, 9, 0.5],
          ],
          jit: 0.24,
        },
      );
      S.nz(d, t, 0.7, 0.2, { f: 2900 * r, q: 0.9, a: 0.1, hold: true });
    },
  ],
  hiss: [
    -30,
    0.06,
    (S, d, t, r) => {
      S.knock(d, t, 'plastic', 900 * r, 0.4);
      S.nz(d, t + 0.01, 0.5, 0.36, { ty: 'highpass', f: 2700 * r, q: 0.6, a: 0.012, hold: true });
      S.nz(d, t + 0.01, 0.5, 0.2, { f: 1500 * r, q: 0.8, a: 0.02, hold: true });
    },
  ],
  valve: [
    -27,
    0.4,
    (S, d, t, r) => {
      S.rub(
        d,
        t,
        [
          [0, 70 * r],
          [0.4, 140 * r],
          [0.8, 90 * r],
        ],
        0.2,
        {
          body: [
            [480 * r, 10, 1],
            [1080 * r, 11, 0.9],
            [2300 * r, 9, 0.5],
          ],
          jit: 0.2,
        },
      );
      S.nz(d, t + 0.5, 1.2, 0.16, { ty: 'highpass', f: 2300, q: 0.6, a: 0.3 });
      S.knock(d, t + 0.84, 'iron', 400 * r, 0.36, { cut: 0.1 });
    },
  ],
  /* one of these clicks is a different click */
  tumbler: [
    -39,
    0.05,
    (S, d, t, r, R) => {
      const w = 5 + Math.floor(R() * 4);
      for (let i = 0; i < 11; i++) S.knock(d, t + i * 0.13, 'steel', (2300 + 60 * R()) * r, i === w ? 0.24 : 0.5, { cut: 0.01 });
      S.knock(d, t + w * 0.13, 'iron', 900 * r, 0.6, { cut: 0.025 });
    },
  ],
  lever: [
    -26,
    0.25,
    (S, d, t, r) => {
      S.rub(
        d,
        t,
        [
          [0, 60 * r],
          [0.26, 100 * r],
        ],
        0.14,
        {
          body: [
            [520 * r, 8, 1],
            [1250 * r, 8, 0.7],
          ],
        },
      );
      S.knock(d, t + 0.28, 'iron', 320 * r, 0.9, { cut: 0.12 });
      S.knock(d, t + 0.285, 'soft', 88 * r, 0.8);
      S.knock(d, t + 0.36, 'steel', 900 * r, 0.2, { cut: 0.05 });
    },
  ],
  adding: [
    -28,
    0.06,
    (S, d, t, r, R) => {
      for (const q of [0, 0.13, 0.24]) S.knock(d, t + q, 'plastic', (640 + 90 * R()) * r, 0.7);
      S.spikes(d, t + 0.42, 0.26, 11, 0.9, { f: 1500 * r, q: 1.6, ms: 7, even: true });
      S.knock(d, t + 0.42, 'iron', 420 * r, 0.5, { cut: 0.05 });
      S.knock(d, t + 0.7, 'iron', 360 * r, 0.7, { cut: 0.05 });
      S.knock(d, t + 0.71, 'card', 320 * r, 0.6);
    },
  ],
  carriage: [
    -28,
    0.08,
    (S, d, t, r) => {
      S.spikes(d, t, 0.42, 34, 0.7, { f: 2100 * r, q: 2, ms: 4, even: true });
      S.nz(d, t, 0.42, 0.16, { k: 'pink', f: 900 * r, q: 1, a: 0.06 });
      S.knock(d, t + 0.43, 'iron', 560 * r, 0.9, { cut: 0.05 });
      S.knock(d, t + 0.435, 'ply', 230 * r, 0.5);
    },
  ],
  typebell: [-31, 0.12, (S, d, t, r) => S.knock(d, t, 'brass', 2480 * r, 0.5)],
  /* a cable that would rather not */
  strain: [
    -25,
    0.4,
    (S, d, t, r) => {
      S.rub(
        d,
        t,
        [
          [0, 23 * r],
          [0.8, 44 * r],
          [1.5, 31 * r],
          [1.9, 60 * r],
        ],
        0.26,
        {
          body: [
            [250 * r, 8, 1],
            [610 * r, 9, 0.9],
            [1500 * r, 8, 0.4],
          ],
          jit: 0.24,
          dip: 0.34,
        },
      );
      S.osc(d, t, 92 * r, 1.9, 0.2, { w: 'triangle', to: 128 * r, a: 0.5, vib: 12, vf: 7 });
      S.knock(d, t + 1.5, 'iron', 700 * r, 0.24, { cut: 0.1 });
    },
  ],
  trip: [
    -24,
    0.25,
    (S, d, t, r) => {
      S.osc(d, t, 98 * r, 0.9, 0.5, { w: 'sawtooth', to: 78 * r, vib: 60, vf: 13 });
      S.osc(d, t, 410 * r, 0.6, 0.12, { w: 'triangle', to: 350 * r, vib: 50, vf: 13 });
      S.knock(d, t, 'steel', 820 * r, 0.3);
      S.knock(d, t + 0.05, 'soft', 88, 1);
      S.nz(d, t + 0.05, 0.3, 0.24, { k: 'pink', f: 640, q: 0.6, a: 0.02 });
    },
  ],
  chain: [
    -29,
    0.12,
    (S, d, t, r, R) => {
      for (let i = 0; i < 10; i++) S.knock(d, t + 0.62 * R(), 'steel', (1350 + 1100 * R()) * r, 0.2 + 0.3 * R(), { cut: 0.05 });
      S.spikes(d, t, 0.6, 24, 0.24, { f: 3200 * r, q: 1.6, ms: 5 });
    },
  ],
  clank: [
    -26,
    0.35,
    (S, d, t, r) => {
      S.knock(d, t, 'iron', 360 * r, 0.9);
      S.knock(d, t + 0.004, 'steel', 820 * r, 0.24, { cut: 0.1 });
    },
  ],
  clunk: [
    -28,
    0.12,
    (S, d, t, r) => {
      S.knock(d, t, 'iron', 230 * r, 0.8, { cut: 0.05 });
      S.knock(d, t, 'ply', 165 * r, 0.8);
    },
  ],
  buzz: [
    -29,
    0.05,
    (S, d, t, r) => {
      S.osc(d, t, 120 * r, 0.55, 0.2, { w: 'sawtooth', hold: true, a: 0.006 });
      S.osc(d, t, 240 * r, 0.55, 0.1, { w: 'square', hold: true, a: 0.006 });
      S.nz(d, t, 0.55, 0.07, { f: 2600 * r, q: 0.9, hold: true });
    },
  ],
  squeak: [
    -31,
    0.08,
    (S, d, t, r, R) =>
      S.rub(
        d,
        t,
        [
          [0, (330 + 100 * R()) * r],
          [0.1, (620 + 160 * R()) * r],
          [0.24, (460 + 100 * R()) * r],
        ],
        0.12,
        {
          body: [
            [1250 * r, 8, 1],
            [2500 * r, 8, 0.8],
            [3700 * r, 7, 0.4],
          ],
          jit: 0.05,
        },
      ),
  ],
};
