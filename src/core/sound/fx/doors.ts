// Doors and lids, switches and lamps.
import { run, type Table } from './make';
export const DOORS: Table = {
  // ---- doors
  door: [
    -28,
    0.12,
    (S, d, t, r) => {
      S.knock(d, t, 'steel', 1050 * r, 0.3, { cut: 0.02 });
      S.knock(d, t + 0.035, 'wood', 330 * r, 0.5);
      S.rub(
        d,
        t + 0.1,
        [
          [0, 34 * r],
          [0.3, 58 * r],
          [0.62, 40 * r],
        ],
        0.16,
        {
          body: [
            [410 * r, 6, 1],
            [930 * r, 7, 0.7],
            [1900 * r, 6, 0.3],
          ],
        },
      );
      S.nz(d, t + 0.06, 0.6, 0.05, { k: 'pink', f: 420, q: 0.6, a: 0.2 });
    },
  ],
  shut: [
    -26,
    0.2,
    (S, d, t, r) => {
      S.nz(d, t, 0.09, 0.08, { k: 'pink', f: 500, q: 0.6, a: 0.07 });
      S.knock(d, t + 0.08, 'hollow', 125 * r, 0.9);
      S.knock(d, t + 0.082, 'ply', 265 * r, 0.6);
      S.knock(d, t + 0.125, 'steel', 900 * r, 0.24, { cut: 0.03 });
      S.knock(d, t + 0.15, 'wood', 520 * r, 0.12);
    },
  ],
  slam: [
    -20,
    0.7,
    (S, d, t, r) => {
      S.knock(d, t, 'hollow', 92 * r, 1.2);
      S.knock(d, t + 0.004, 'ply', 190 * r, 1);
      S.knock(d, t + 0.01, 'wood', 420 * r, 0.5);
      S.osc(d, t, 96 * r, 0.3, 0.9, { to: 42 });
      S.nz(d, t, 0.16, 0.5, { k: 'pink', f: 700 * r, to: 260, q: 0.5 });
      /* and what hangs on the wall finds out about it */
      S.spikes(d, t + 0.05, 0.5, 13, (u) => 0.5 * (1 - u), { f: 2100 * r, q: 1.4, ms: 7 });
      S.knock(d, t + 0.09, 'steel', 1200 * r, 0.22, { cut: 0.05 });
    },
    true,
  ],
  gate: [
    -27,
    0.35,
    (S, d, t, r) => {
      S.rub(
        d,
        t,
        [
          [0, 120 * r],
          [0.35, 260 * r],
          [0.8, 170 * r],
          [1, 230 * r],
        ],
        0.12,
        {
          body: [
            [760 * r, 9, 1],
            [1540 * r, 10, 0.8],
            [2900 * r, 8, 0.4],
          ],
        },
      );
      S.knock(d, t + 1.08, 'iron', 420 * r, 0.5);
      S.knock(d, t + 1.2, 'iron', 432 * r, 0.22);
      S.spikes(d, t + 1.08, 0.3, 7, 0.25, { f: 2600 * r, q: 2, ms: 9 });
    },
  ],
  creak: [
    -31,
    0.3,
    (S, d, t, r, R) => {
      const a = (24 + R() * 18) * r,
        n = 0.7 + R() * 0.7;
      S.rub(
        d,
        t,
        [
          [0, a],
          [n * 0.3, a * (1.3 + R())],
          [n * 0.7, a * (0.8 + 0.5 * R())],
          [n, a * 1.5],
        ],
        0.2,
        {
          body: [
            [330 * r, 6, 1],
            [780 * r, 8, 0.9],
            [1650 * r, 7, 0.5],
          ],
          jit: 0.16,
        },
      );
    },
  ],
  /* a hand on something made of steel, or of wood: a railing, a post, the lid of a mailbox */
  metal: [
    -31,
    0.12,
    (S, d, t, r) => {
      S.knock(d, t, 'steel', 720 * r, 0.6, { cut: 0.3 });
      S.knock(d, t + 0.004, 'steel', 1690 * r, 0.2, { cut: 0.12 });
      S.knock(d, t, 'soft', 240 * r, 0.24);
    },
  ],
  wood: [
    -31,
    0.1,
    (S, d, t, r) => {
      S.knock(d, t, 'wood', 310 * r, 0.8);
      S.knock(d, t + 0.006, 'wood', 720 * r, 0.22);
      S.knock(d, t, 'soft', 170 * r, 0.3);
    },
  ],
  knock: [
    -26,
    0.15,
    (S, d, t, r, R) => {
      [0, 0.19 + R() * 0.03, 0.41 + R() * 0.03].forEach((q, i) => {
        S.knock(d, t + q, 'hollow', 165 * r, [0.6, 0.75, 0.7][i]);
        S.knock(d, t + q, 'wood', 380 * r, [0.6, 0.75, 0.7][i]);
      });
    },
  ],
  latch: [
    -36,
    0.06,
    (S, d, t, r) => {
      S.knock(d, t, 'steel', 1500 * r, 0.4, { cut: 0.015 });
      S.knock(d, t + 0.05, 'steel', 1180 * r, 0.6, { cut: 0.025 });
      S.knock(d, t + 0.052, 'wood', 560 * r, 0.3);
    },
  ],
  /* somebody tries a door that is locked */
  rattle: [
    -29,
    0.15,
    (S, d, t, r, R) => {
      for (const q of [0, 0.075, 0.15, 0.31, 0.38, 0.47]) {
        S.knock(d, t + q + R() * 0.012, 'ply', 230 * r, 0.5 + 0.4 * R());
        S.knock(d, t + q + 0.006, 'steel', 1000 * r, 0.22, { cut: 0.02 });
      }
    },
  ],
  /* June's: the spring first, then a slap, and another one, and a small one that thinks nobody noticed */
  screendoor: [
    -25,
    0.25,
    (S, d, t, r) => {
      S.rub(
        d,
        t,
        [
          [0, 150 * r],
          [0.22, 340 * r],
          [0.5, 520 * r],
        ],
        0.1,
        {
          body: [
            [1250 * r, 10, 1],
            [2500 * r, 9, 0.8],
            [3700 * r, 8, 0.5],
          ],
          jit: 0.05,
        },
      );
      for (const [q, v] of [
        [0.56, 1],
        [0.75, 0.5],
        [0.88, 0.2],
      ]) {
        S.knock(d, t + q, 'ply', 320 * r, 0.9 * v);
        S.knock(d, t + q, 'wood', 600 * r, 0.5 * v);
        S.nz(d, t + q, 0.16, 0.16 * v, { f: 3800 * r, q: 1.6 });
      }
      S.osc(d, t + 0.56, 640 * r, 0.5, 0.03, { to: 600 * r, vib: 40, vf: 11 });
    },
  ],
  cardoor: [
    -24,
    0.2,
    (S, d, t, r) => {
      S.knock(d, t, 'tin', 260 * r, 0.7);
      S.knock(d, t, 'soft', 78 * r, 1.3);
      S.knock(d, t + 0.025, 'steel', 640 * r, 0.3, { cut: 0.03 });
      S.nz(d, t, 0.12, 0.3, { k: 'pink', f: 420, q: 0.7 });
    },
  ],
  hood: [
    -26,
    0.2,
    (S, d, t, r) => {
      S.rub(
        d,
        t,
        [
          [0, 90 * r],
          [0.3, 150 * r],
        ],
        0.1,
        {
          body: [
            [820 * r, 8, 1],
            [1700 * r, 8, 0.6],
          ],
        },
      );
      S.knock(d, t + 0.36, 'tin', 170 * r, 0.9);
      S.knock(d, t + 0.37, 'iron', 300 * r, 0.3, { cut: 0.08 });
    },
  ],
  fridgedoor: [
    -31,
    0.05,
    (S, d, t, r, R) => {
      S.nz(d, t, 0.07, 0.4, { k: 'pink', f: 340 * r, to: 800, q: 0.9, a: 0.02 });
      S.knock(d, t + 0.05, 'soft', 110 * r, 0.6);
      for (let i = 0; i < 4; i++) S.knock(d, t + 0.09 + R() * 0.22, 'glass', (1900 + R() * 900) * r, 0.06, { cut: 0.05 });
    },
  ],
  ovendoor: [
    -28,
    0.08,
    (S, d, t, r) => {
      S.rub(
        d,
        t,
        [
          [0, 70 * r],
          [0.32, 120 * r],
        ],
        0.12,
        {
          body: [
            [640 * r, 8, 1],
            [1400 * r, 8, 0.7],
          ],
        },
      );
      S.knock(d, t + 0.35, 'tin', 270 * r, 0.8);
      S.knock(d, t + 0.36, 'steel', 1500 * r, 0.2);
      S.knock(d, t + 0.4, 'steel', 1620 * r, 0.1);
    },
  ],
  cupboard: [
    -33,
    0.05,
    (S, d, t, r) => {
      S.knock(d, t, 'plastic', 1000 * r, 0.4);
      S.knock(d, t + 0.02, 'wood', 480 * r, 0.6);
      S.rub(
        d,
        t + 0.05,
        [
          [0, 60 * r],
          [0.2, 90 * r],
        ],
        0.05,
        { body: [[900 * r, 8, 1]] },
      );
    },
  ],
  drawer: [
    -32,
    0.04,
    (S, d, t, r, R) => {
      S.nz(d, t, 0.32, 0.24, { k: 'pink', f: 560 * r, to: 900 * r, q: 0.9, a: 0.05 });
      S.spikes(d, t + 0.03, 0.28, 9, 0.2, { f: 1900 * r, q: 1.6, ms: 6 });
      S.knock(d, t + 0.31, 'wood', 340 * r, 0.6);
      S.knock(d, t + 0.33 + R() * 0.02, 'steel', 2400 * r, 0.06, { cut: 0.03 });
    },
  ],
  drawershut: [
    -31,
    0.04,
    (S, d, t, r) => {
      S.nz(d, t, 0.2, 0.22, { k: 'pink', f: 900 * r, to: 560 * r, q: 0.9, a: 0.04 });
      S.knock(d, t + 0.19, 'hollow', 210 * r, 0.6);
      S.knock(d, t + 0.19, 'wood', 390 * r, 0.8);
    },
  ],
  /* a drawer full of files, on rollers */
  cabinet: [
    -29,
    0.15,
    (S, d, t, r) => {
      S.spikes(d, t, 0.6, 26, (u) => 0.4 * (1 - 0.5 * u), { f: 1500 * r, q: 2.2, ms: 7, even: true });
      S.nz(d, t, 0.6, 0.2, { k: 'pink', f: 420 * r, q: 0.8, a: 0.08 });
      S.knock(d, t + 0.6, 'tin', 260 * r, 0.8);
      S.knock(d, t + 0.61, 'iron', 420 * r, 0.16, { cut: 0.06 });
    },
  ],
  locker: [
    -25,
    0.4,
    (S, d, t, r, R) => {
      S.knock(d, t, 'steel', 900 * r, 0.4, { cut: 0.03 });
      S.knock(d, t + 0.07, 'tin', 380 * r, 1);
      S.knock(d, t + 0.075, 'tin', 250 * r, 0.6);
      for (let i = 0; i < 4; i++) S.knock(d, t + 0.13 + R() * 0.2, 'tin', (420 + R() * 120) * r, 0.12);
    },
  ],
  cell: [
    -23,
    0.9,
    (S, d, t, r) => {
      S.nz(d, t, 0.8, 0.4, { k: 'brown', ty: 'lowpass', f: 420, q: 0.8, a: 0.1, hold: true });
      S.spikes(d, t, 0.8, 34, 0.24, { f: 1100 * r, q: 2, ms: 9, even: true });
      S.knock(d, t + 0.82, 'iron', 230 * r, 1);
      S.knock(d, t + 0.83, 'iron', 390 * r, 0.6);
      S.knock(d, t + 0.95, 'steel', 700 * r, 0.3, { cut: 0.05 });
    },
  ],
  hatch: [
    -24,
    0.6,
    (S, d, t, r) => {
      S.rub(
        d,
        t,
        [
          [0, 55 * r],
          [0.5, 95 * r],
        ],
        0.18,
        {
          body: [
            [360 * r, 9, 1],
            [820 * r, 10, 0.8],
            [1700 * r, 8, 0.4],
          ],
        },
      );
      S.knock(d, t + 0.56, 'iron', 175 * r, 1);
      S.knock(d, t + 0.57, 'iron', 330 * r, 0.4);
    },
  ],
  garage: [
    -24,
    0.35,
    (S, d, t, r) => {
      S.spikes(d, t, 1.35, 60, (u) => 0.35 + 0.3 * u, { f: 1000 * r, q: 1.6, ms: 10, even: true });
      S.nz(d, t, 1.4, 0.5, { k: 'brown', ty: 'lowpass', f: 360 * r, q: 0.8, a: 0.2, hold: true });
      S.knock(d, t + 1.4, 'tin', 130 * r, 1.2);
      S.knock(d, t + 1.41, 'iron', 310 * r, 0.3);
    },
  ],
  lock: [
    -35,
    0.06,
    (S, d, t, r) => {
      S.spikes(d, t, 0.13, 5, 0.6, { f: 3600 * r, q: 2, ms: 5, even: true });
      S.knock(d, t + 0.26, 'steel', 1700 * r, 0.3, { cut: 0.02 });
      S.knock(d, t + 0.3, 'iron', 760 * r, 0.6, { cut: 0.03 });
    },
  ],
  bolt: [
    -30,
    0.12,
    (S, d, t, r) => {
      S.nz(d, t, 0.13, 0.4, { f: 1500 * r, to: 2300 * r, q: 1.6, a: 0.02 });
      S.knock(d, t + 0.13, 'iron', 560 * r, 0.8, { cut: 0.05 });
      S.knock(d, t + 0.135, 'wood', 300 * r, 0.5);
    },
  ],
  beads: [
    -32,
    0.05,
    (S, d, t, r, R) => {
      S.spikes(d, t, 1.1, 70, (u) => 0.5 * Math.pow(1 - u, 1.3), { f: 3300 * r, q: 2.4, ms: 5 });
      for (let i = 0; i < 9; i++) S.knock(d, t + R() * R() * 1.1, 'plastic', (1500 + R() * 1400) * r, 0.2);
    },
  ],
  curtain: [
    -33,
    0.04,
    (S, d, t, r) => {
      S.spikes(d, t, 0.42, 24, 0.4, { f: 4300 * r, q: 3, ms: 9, even: true });
      S.nz(d, t, 0.46, 0.1, { k: 'pink', f: 800, to: 1500, q: 0.6, a: 0.12 });
    },
  ],
  /* it was waiting for that all day */
  blind: [
    -26,
    0.12,
    (S, d, t, r) => {
      const a = run(17, 0.075, 0.86);
      a.forEach((q, i) => S.knock(d, t + q, 'card', (300 + i * 9) * r, 0.35 + 0.03 * i));
      S.nz(d, t, a[16], 0.2, { k: 'pink', f: 500, to: 2200, q: 0.9, a: 0.2 });
      S.knock(d, t + a[16] + 0.02, 'wood', 500 * r, 0.9);
      S.spikes(d, t + a[16] + 0.05, 0.35, 5, 0.5, { f: 1300, q: 1, ms: 8, even: true });
    },
  ],
  lid: [-32, 0.05, (S, d, t, r) => [0, 0.09, 0.15, 0.19].forEach((q, i) => S.knock(d, t + q, 'tin', (640 + i * 14) * r, 0.7 / (1 + i * 1.3)))],
  liftdoor: [
    -29,
    0.25,
    (S, d, t, r) => {
      S.nz(d, t, 0.75, 0.24, { k: 'pink', f: 700 * r, to: 1100 * r, q: 1.2, a: 0.12, hold: true });
      S.spikes(d, t, 0.75, 16, 0.18, { f: 1900 * r, q: 2, ms: 8, even: true });
      S.knock(d, t + 0.77, 'iron', 300 * r, 0.5, { cut: 0.08 });
      S.knock(d, t + 0.79, 'soft', 90, 0.6);
    },
  ],

  // ---- switches and lamps
  switch: [
    -36,
    0.05,
    (S, d, t, r) => {
      S.knock(d, t, 'plastic', 1150 * r, 0.8);
      S.knock(d, t + 0.004, 'steel', 2300 * r, 0.22, { cut: 0.012 });
      S.knock(d, t + 0.012, 'wood', 420 * r, 0.4);
    },
  ],
  button: [
    -37,
    0.02,
    (S, d, t, r) => {
      S.knock(d, t, 'plastic', 720 * r, 0.8);
      S.knock(d, t + 0.075, 'plastic', 980 * r, 0.35);
    },
  ],
  click: [-41, 0, (S, d, t, r) => S.knock(d, t, 'plastic', 1500 * r, 0.7)],
  /* a bulb dies: a ping, a pop, and a little snow inside */
  pop: [
    -28,
    0.25,
    (S, d, t, r) => {
      S.nz(d, t, 0.03, 0.9, { f: 1900 * r, q: 0.6 });
      S.knock(d, t, 'glass', 2300 * r, 0.6);
      S.spikes(d, t + 0.05, 0.6, 14, (u) => 0.3 * (1 - u), { f: 5600 * r, q: 2, ms: 6 });
      S.osc(d, t, 180 * r, 0.08, 0.5, { to: 70 });
    },
  ],
  zap: [
    -26,
    0.2,
    (S, d, t, r) => {
      S.spikes(d, t, 0.42, 38, (u) => 1.1 * (1 - 0.7 * u), { f: 2900 * r, q: 0.8, ms: 4 });
      S.osc(d, t, 118 * r, 0.4, 0.25, { w: 'sawtooth', hold: true });
      S.osc(d, t, 1700 * r, 0.12, 0.12, { w: 'square', to: 380 });
    },
  ],
  powerup: [
    -22,
    0.5,
    (S, d, t, r) => {
      S.knock(d, t, 'iron', 300 * r, 0.7, { cut: 0.1 });
      S.osc(d, t + 0.05, 34 * r, 1.9, 0.5, { w: 'sawtooth', to: 120 * r, a: 0.2, hold: true });
      S.osc(d, t + 0.05, 150 * r, 1.9, 0.16, { w: 'triangle', to: 480 * r, a: 0.4, hold: true });
      S.osc(d, t + 0.05, 600 * r, 1.9, 0.04, { to: 1920 * r, a: 0.6, hold: true });
      S.knock(d, t + 0.9, 'glass', 2100 * r, 0.14);
      S.knock(d, t + 1.25, 'glass', 2500 * r, 0.12);
    },
  ],
  /* everything lets go at once, and takes its time about it */
  powerdown: [
    -21,
    0.6,
    (S, d, t, r) => {
      S.osc(d, t, 120 * r, 1.9, 0.5, { w: 'sawtooth', to: 26, a: 0.01 });
      S.osc(d, t, 720 * r, 1.7, 0.1, { w: 'triangle', to: 90, a: 0.01 });
      S.osc(d, t, 1680 * r, 1.2, 0.03, { to: 210, a: 0.01 });
      S.knock(d, t + 0.02, 'iron', 260 * r, 0.8, { cut: 0.12 });
      S.knock(d, t + 0.7, 'steel', 900 * r, 0.12, { cut: 0.05 });
      S.knock(d, t + 1.5, 'tin', 640 * r, 0.1);
    },
  ],
  pull: [
    -35,
    0.04,
    (S, d, t, r) => {
      S.spikes(d, t, 0.16, 9, 0.6, { f: 4600 * r, q: 2.4, ms: 5, even: true });
      S.knock(d, t + 0.19, 'steel', 1900 * r, 0.7, { cut: 0.014 });
      S.knock(d, t + 0.3, 'steel', 3600 * r, 0.12, { cut: 0.05 });
    },
  ],
  breaker: [
    -25,
    0.3,
    (S, d, t, r) => {
      S.knock(d, t, 'plastic', 380 * r, 1);
      S.knock(d, t + 0.004, 'iron', 290 * r, 0.7, { cut: 0.06 });
      S.osc(d, t + 0.02, 120, 0.24, 0.14, { w: 'sawtooth' });
      S.knock(d, t + 0.05, 'ply', 240 * r, 0.5);
    },
  ],
  relay: [
    -38,
    0.06,
    (S, d, t, r) => {
      S.knock(d, t, 'steel', 2000 * r, 0.5, { cut: 0.012 });
      S.knock(d, t + 0.003, 'plastic', 820 * r, 0.7);
    },
  ],
  bulbin: [
    -35,
    0.04,
    (S, d, t, r, R) => {
      for (let i = 0; i < 5; i++)
        S.rub(
          d,
          t + i * 0.23,
          [
            [0, (640 + 60 * i) * r],
            [0.09, (900 + 90 * i) * r],
          ],
          0.09 + 0.012 * i,
          {
            body: [
              [2100 * r, 7, 1],
              [3600 * r, 7, 0.7],
            ],
            jit: 0.08 * (1 + R()),
          },
        );
      S.knock(d, t + 1.16, 'glass', 2600 * r, 0.12, { cut: 0.05 });
    },
  ],
  /* the wire gets warm */
  bulbping: [
    -38,
    0.1,
    (S, d, t, r) => {
      S.knock(d, t, 'glass', 2950 * r, 0.6);
      S.osc(d, t, 120, 0.5, 0.05, { w: 'triangle', a: 0.08 });
    },
  ],
  /* a street lamp: the relay, the gas makes up its mind, a ping, and then it hums as if it had never been off */
  lampon: [
    -30,
    0.3,
    (S, d, t, r) => {
      S.knock(d, t, 'iron', 620 * r, 0.4, { cut: 0.04 });
      for (const q of [0.12, 0.2, 0.42]) S.nz(d, t + q, 0.06, 0.24, { f: 2600 * r, q: 1 });
      for (const q of [0.12, 0.42]) S.osc(d, t + q, 240, 0.09, 0.14, { w: 'sawtooth' });
      S.knock(d, t + 0.62, 'glass', 1700 * r, 0.5);
      S.osc(d, t + 0.6, 120, 1.6, 0.1, { w: 'sawtooth', a: 0.5, hold: true });
      S.osc(d, t + 0.6, 480, 1.6, 0.05, { a: 0.5, hold: true });
    },
  ],
  lampoff: [
    -32,
    0.3,
    (S, d, t, r) => {
      S.knock(d, t, 'iron', 480 * r, 0.6, { cut: 0.05 });
      S.osc(d, t, 120, 0.4, 0.12, { w: 'sawtooth', to: 82 });
      S.knock(d, t + 0.5, 'glass', 1500 * r, 0.16);
    },
  ],
  /* a tube that does not want to get up */
  tubeon: [
    -32,
    0.2,
    (S, d, t, r) => {
      for (const [q, v] of [
        [0, 0.7],
        [0.17, 0.5],
        [0.52, 0.8],
        [0.61, 0.6],
      ]) {
        S.knock(d, t + q, 'glass', 1450 * r, 0.3 * v, { cut: 0.05 });
        S.osc(d, t + q, 240, 0.06, 0.2 * v, { w: 'sawtooth' });
      }
      S.osc(d, t + 0.63, 120, 1.1, 0.08, { w: 'sawtooth', a: 0.02, hold: true });
      S.nz(d, t + 0.63, 1.1, 0.03, { f: 6000, q: 2, a: 0.02, hold: true });
    },
  ],
  neonon: [
    -31,
    0.12,
    (S, d, t, r) => {
      const h = S.filt(d, 'highpass', 420, 0.7);
      for (const [q, l] of [
        [0, 0.05],
        [0.11, 0.03],
        [0.24, 0.12],
        [0.5, 1.1],
      ]) {
        S.osc(h, t + q, 120 * r, l, 0.3, { w: 'sawtooth', a: 0.003, hold: true });
        S.nz(h, t + q, Math.min(l, 0.2), 0.12, { f: 5200, q: 1.2 });
      }
    },
  ],
  /* and the whine while it gets its breath back */
  flash: [
    -30,
    0.1,
    (S, d, t, r) => {
      S.knock(d, t, 'plastic', 900 * r, 0.8);
      S.nz(d, t, 0.05, 0.7, { k: 'pink', f: 900, q: 0.4 });
      S.osc(d, t + 0.18, 1400 * r, 2.1, 0.028, { to: 6200 * r, a: 0.3, hold: true });
    },
  ],
  keycard: [
    -31,
    0.08,
    (S, d, t, r) => {
      S.nz(d, t, 0.16, 0.24, { f: 2600 * r, to: 4200 * r, q: 1.2, a: 0.04 });
      S.osc(d, t + 0.26, 1318.5 * r, 0.12, 0.12, { w: 'triangle', hold: true });
      S.knock(d, t + 0.44, 'iron', 420 * r, 0.6, { cut: 0.05 });
    },
  ],
  plug: [
    -34,
    0.04,
    (S, d, t, r) => {
      S.knock(d, t, 'plastic', 560 * r, 0.8);
      S.spikes(d, t + 0.02, 0.05, 3, 0.7, { f: 3800, q: 1, ms: 2 });
      S.knock(d, t + 0.05, 'plastic', 460 * r, 0.6);
    },
  ],
  unplug: [
    -34,
    0.04,
    (S, d, t, r) => {
      S.rub(
        d,
        t,
        [
          [0, 90 * r],
          [0.07, 150 * r],
        ],
        0.1,
        { body: [[700 * r, 5, 1]] },
      );
      S.knock(d, t + 0.08, 'plastic', 620 * r, 0.9);
    },
  ],
};
