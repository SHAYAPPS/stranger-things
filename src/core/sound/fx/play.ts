// Games, and everything on wheels.
import { hz, OWN_NOTE } from '../syn';
import { run, throat, type Table } from './make';
export const PLAY: Table = {
  // ---- games
  domino: [
    -36,
    0.04,
    (S, d, t, r) => {
      S.knock(d, t, 'plastic', 1250 * r, 0.8);
      S.knock(d, t + 0.002, 'stone', 900 * r, 0.5);
      S.knock(d, t + 0.004, 'wood', 420 * r, 0.3);
    },
  ],
  tumble: [
    -29,
    0.06,
    (S, d, t, r) => {
      const a = run(26, 0.058, 0.965);
      S.spikes(d, t, a[25] + 0.02, 26, (u) => 0.7 + 0.2 * u, { f: 2300 * r, q: 2, ms: 5, even: true, when: (u) => Math.pow(u, 0.86) });
      a.forEach((q, i) => i % 2 || S.knock(d, t + q, 'plastic', (1150 + (i % 5) * 40) * r, 0.5));
      S.knock(d, t + a[25] + 0.03, 'wood', 420 * r, 0.6);
    },
  ],
  marble: [
    -33,
    0.05,
    (S, d, t, r) => {
      S.nz(d, t, 0.5, 0.14, { f: 1100 * r, to: 700 * r, q: 2, a: 0.03 });
      S.spikes(d, t, 0.5, 18, 0.16, { f: 2300 * r, q: 2, ms: 4 });
      S.knock(d, t + 0.52, 'glass', 2700 * r, 0.5, { cut: 0.04 });
      S.knock(d, t + 0.52, 'stone', 1100 * r, 0.5);
    },
  ],
  marbles: [
    -28,
    0.06,
    (S, d, t, r, R) => {
      for (let i = 0; i < 16; i++)
        S.knock(d, t + Math.pow(R(), 1.5) * 1.1, i % 3 ? 'stone' : 'glass', (i % 3 ? 1300 : 2500) * (0.8 + 0.5 * R()) * r, 0.2 + 0.4 * R(), {
          cut: 0.03,
        });
      S.nz(d, t + 0.05, 1.2, 0.08, { f: 900 * r, q: 1.4, a: 0.1 });
    },
  ],
  dice: [
    -31,
    0.05,
    (S, d, t, r, R) => {
      run(6, 0.13, 0.76).forEach((q, i) => {
        S.knock(d, t + q, 'plastic', (1050 + 300 * R()) * r, 0.8 / (1 + 0.3 * i));
        S.knock(d, t + q, 'wood', 360 * r, 0.4 / (1 + 0.3 * i));
      });
    },
  ],
  /* round the neck of the bottle, and it takes its time to say yes */
  hoop: [
    -29,
    0.08,
    (S, d, t, r) =>
      run(16, 0.19, 0.83).forEach((q, i) => S.knock(d, t + q, i % 2 ? 'wood' : 'glass', (i % 2 ? 620 : 1180) * r, 0.5 * (1 - i / 20), { cut: 0.05 })),
  ],
  /* ten of them, on a Thursday */
  pins: [
    -21,
    0.5,
    (S, d, t, r, R) => {
      S.nz(d, t, 0.2, 0.6, { k: 'pink', f: 900 * r, q: 0.5 });
      S.knock(d, t, 'hollow', 150 * r, 0.9);
      for (let i = 0; i < 17; i++) S.knock(d, t + 0.005 + Math.pow(R(), 2) * 0.95, 'wood', (560 + 420 * R()) * r, 0.4 + 0.5 * R());
      S.nz(d, t + 0.3, 0.9, 0.2, { k: 'brown', ty: 'lowpass', f: 360, q: 0.6, a: 0.2 });
    },
  ],
  onepin: [
    -27,
    0.45,
    (S, d, t, r) => {
      S.knock(d, t, 'wood', 700 * r, 0.9);
      S.knock(d, t + 0.19, 'wood', 640 * r, 0.4);
      S.knock(d, t + 0.3, 'wood', 655 * r, 0.24);
    },
  ],
  gutter: [
    -26,
    0.4,
    (S, d, t, r) => {
      S.knock(d, t, 'hollow', 120 * r, 1);
      S.nz(d, t + 0.05, 1.1, 0.7, { k: 'brown', ty: 'lowpass', f: 420 * r, q: 0.9, a: 0.05, hold: true });
      S.spikes(d, t + 0.05, 1.1, 22, 0.24, { f: 760 * r, q: 1.4, ms: 12, even: true });
    },
  ],
  balldown: [
    -25,
    0.35,
    (S, d, t, r) => {
      S.knock(d, t, 'hollow', 108 * r, 1.1);
      S.knock(d, t, 'wood', 260 * r, 0.6);
      S.nz(d, t + 0.05, 0.8, 0.5, { k: 'brown', ty: 'lowpass', f: 300 * r, q: 0.8, a: 0.2 });
    },
  ],
  bumper: [
    -28,
    0.06,
    (S, d, t, r) => {
      S.knock(d, t, 'ply', 260 * r, 0.9);
      S.knock(d, t + 0.006, 'brass', 1180 * r, 0.4, { cut: 0.2 });
      S.osc(d, t, 220 * r, 0.05, 0.3, { to: 90 });
    },
  ],
  flip: [
    -31,
    0.04,
    (S, d, t, r) => {
      S.knock(d, t, 'ply', 230 * r, 0.9);
      S.knock(d, t + 0.003, 'plastic', 760 * r, 0.6);
      S.knock(d, t + 0.09, 'plastic', 520 * r, 0.3);
    },
  ],
  plunger: [
    -29,
    0.05,
    (S, d, t, r) => {
      S.rub(
        d,
        t,
        [
          [0, 190 * r],
          [0.3, 110 * r],
        ],
        0.1,
        {
          body: [
            [900 * r, 7, 1],
            [1900 * r, 7, 0.6],
          ],
        },
      );
      S.knock(d, t + 0.42, 'iron', 480 * r, 0.8, { cut: 0.05 });
      S.osc(d, t + 0.42, 170 * r, 0.24, 0.2, { w: 'triangle', to: 260 * r, vib: 90, vf: 33 });
      S.nz(d, t + 0.45, 0.4, 0.14, { f: 1500 * r, q: 1.6, a: 0.02 });
    },
  ],
  tilt: [
    -25,
    0.06,
    (S, d, t, r) => {
      S.knock(d, t, 'ply', 160 * r, 1);
      S.osc(d, t + 0.03, 98 * r, 0.75, 0.24, { w: 'sawtooth', hold: true, a: 0.005 });
      S.osc(d, t + 0.03, 104 * r, 0.75, 0.2, { w: 'square', hold: true, a: 0.005 });
      S.osc(d, t + 0.85, 300 * r, 0.6, 0.1, { w: 'triangle', to: 70 });
    },
  ],
  claw: [
    -28,
    0.05,
    (S, d, t, r) => {
      S.osc(d, t, 138 * r, 0.9, 0.1, { w: 'sawtooth', to: 120 * r, a: 0.04, hold: true });
      S.spikes(d, t, 0.9, 22, 0.4, { f: 1700 * r, q: 2, ms: 6, even: true });
      S.knock(d, t + 0.93, 'steel', 720 * r, 0.6, { cut: 0.12 });
      S.knock(d, t + 0.97, 'plastic', 420 * r, 0.4);
      S.spikes(d, t + 1, 0.2, 7, 0.5, { f: 2100, q: 0.8, ms: 8 });
    },
  ],
  slush: [
    -27,
    0.04,
    (S, d, t, r) => {
      S.knock(d, t, 'plastic', 460 * r, 0.7);
      S.spikes(d, t + 0.05, 0.95, 75, 0.8, { f: 2100 * r, to: 1400 * r, q: 0.8, ms: 9 });
      S.nz(d, t + 0.05, 0.95, 0.24, { k: 'pink', f: 620 * r, q: 1, a: 0.08, hold: true });
      S.bub(d, t + 1.03, 260 * r, 0.3, 0.12);
      S.knock(d, t + 1.1, 'plastic', 560 * r, 0.4);
    },
  ],
  pops: [
    -28,
    0.05,
    (S, d, t, r, R) => {
      for (let i = 0; i < 13; i++) {
        const q = t + R() * 1.2;
        S.knock(d, q, 'card', (360 + 260 * R()) * r, 0.5 + 0.5 * R());
        if (i % 2) S.knock(d, q + 0.03, 'tin', (600 + 300 * R()) * r, 0.2);
      }
    },
  ],
  puck: [
    -31,
    0.06,
    (S, d, t, r) => {
      S.nz(d, t, 0.5, 0.2, { f: 1300 * r, to: 800 * r, q: 1.4, a: 0.02 });
      S.knock(d, t + 0.48, 'plastic', 560 * r, 1);
      S.knock(d, t + 0.483, 'wood', 380 * r, 0.6);
    },
  ],
  /* a horse on a spring, long after the last one who rode it */
  boing: [
    -28,
    0.12,
    (S, d, t, r) => {
      S.osc(d, t, 122 * r, 1.4, 0.4, { w: 'triangle', to: 104 * r, vib: 240, vf: 5.5 });
      S.osc(d, t, 488 * r, 0.9, 0.1, { w: 'triangle', to: 420 * r, vib: 240, vf: 5.5 });
      S.knock(d, t, 'iron', 340 * r, 0.3, { cut: 0.12 });
      S.rub(
        d,
        t + 0.1,
        [
          [0, 60 * r],
          [0.3, 110 * r],
          [0.7, 60 * r],
        ],
        0.08,
        { body: [[900 * r, 8, 1]] },
      );
    },
  ],
  choo: [
    -29,
    0.06,
    (S, d, t, r) => {
      for (const [q, l] of [
        [0, 0.17],
        [0.27, 0.46],
      ])
        for (const f of [622, 740, 932]) {
          S.osc(d, t + q, f * 0.97 * r, l, 0.08, { w: 'triangle', a: 0.02, hold: true, path: [[0.05, f * r]] });
        }
      S.nz(d, t, 0.75, 0.06, { f: 2600 * r, q: 0.8, a: 0.02, hold: true });
      for (const q of [0.95, 1.13, 1.31]) S.nz(d, t + q, 0.11, 0.3, { k: 'pink', f: 900 * r, q: 0.8, a: 0.01 });
    },
  ],
  balloon: [
    -30,
    0.04,
    (S, d, t, r) =>
      S.rub(
        d,
        t,
        [
          [0, 270 * r],
          [0.16, 520 * r],
          [0.3, 380 * r],
          [0.55, 760 * r],
        ],
        0.16,
        {
          body: [
            [900 * r, 4, 1],
            [1900 * r, 5, 0.8],
          ],
          jit: 0.12,
          dip: 0.36,
        },
      ),
  ],
  throw: [-34, 0.02, (S, d, t, r) => S.nz(d, t, 0.24, 0.3, { k: 'pink', f: 620 * r, to: 1800 * r, q: 1.2, a: 0.12 })],
  catch: [
    -31,
    0.03,
    (S, d, t, r) => {
      S.knock(d, t, 'soft', 170 * r, 0.8);
      S.knock(d, t, 'card', 380 * r, 0.7);
    },
  ],
  whoop: [
    -28,
    0.06,
    (S, d, t, r) => {
      S.osc(d, t, 420 * r, 0.42, 0.2, { to: 1500 * r, a: 0.03, hold: true, vib: 14, vf: 9 });
      S.osc(d, t, 840 * r, 0.42, 0.04, { to: 3000 * r, a: 0.03, hold: true });
    },
  ],
  chatter: [
    -31,
    0.04,
    (S, d, t, r) => {
      S.spikes(d, t, 1.2, 28, 0.9, { f: 1500 * r, q: 2, ms: 6, even: true });
      for (let i = 0; i < 14; i++) S.knock(d, t + i * 0.086, 'plastic', (680 + (i % 2) * 90) * r, 0.5);
    },
  ],

  // ---- wheels
  horn: [
    -18,
    0.4,
    (S, d, t, r) => {
      const h = throat(
        S,
        d,
        [
          [620, 1.4, 1],
          [1500, 1.6, 0.8],
          [2700, 2, 0.4],
        ],
        0.3,
      );
      S.osc(h, t, 349 * r, 0.9, 0.2, { w: 'sawtooth', hold: true, a: 0.02 });
      S.osc(h, t, 441 * r, 0.9, 0.2, { w: 'sawtooth', hold: true, a: 0.02 });
    },
  ],
  /* it says no four times, and then it says yes */
  start: [
    -24,
    0.15,
    (S, d, t, r) => {
      S.knock(d, t, 'steel', 1100 * r, 0.16, { cut: 0.03 });
      for (let i = 0; i < 6; i++) {
        S.nz(d, t + 0.05 + i * 0.135, 0.12, 0.5, { k: 'pink', f: 360 * r, to: 260 * r, q: 1.4, a: 0.02 });
        S.osc(d, t + 0.05 + i * 0.135, 230 * r, 0.12, 0.14, { w: 'sawtooth', to: 190 * r, a: 0.02 });
      }
      S.osc(d, t + 0.86, 38 * r, 0.9, 0.5, { w: 'sawtooth', to: 62 * r, a: 0.03 });
      S.nz(d, t + 0.86, 0.8, 0.6, { k: 'pink', f: 420 * r, q: 0.7, a: 0.04 });
    },
  ],
  crash: [
    -16,
    0.6,
    (S, d, t, r, R) => {
      S.nz(d, t, 0.5, 1.2, { k: 'pink', f: 900 * r, to: 320, q: 0.4 });
      S.knock(d, t, 'tin', 150 * r, 1.4);
      S.knock(d, t + 0.02, 'iron', 210 * r, 0.8);
      S.osc(d, t, 92 * r, 0.5, 1, { to: 30 });
      for (let i = 0; i < 9; i++)
        S.knock(d, t + 0.05 + R() * 0.9, i % 2 ? 'glass' : 'tin', (i % 2 ? 1700 + 1500 * R() : 340 + 400 * R()) * r, 0.5 * (1 - R() * 0.6), {
          cut: 0.12,
        });
      S.nz(d, t + 0.4, 1.3, 0.24, { ty: 'highpass', f: 2600, q: 0.6, a: 0.2 });
    },
    true,
  ],
  /* the bell on a bicycle: each of them has a note, see `who` in A.sfx */
  /* one spoke, by hand: the card bends, holds, and lets go. Once you have heard it you know it in the dark */
  flap: [
    -29,
    0.08,
    (S, d, t, r) => {
      S.rub(
        d,
        t,
        [
          [0, 46 * r],
          [0.14, 70 * r],
          [0.24, 38 * r],
        ],
        0.12,
        { body: [[640, 5, 1]], a: 0.05 },
      );
      S.knock(d, t + 0.26, 'card', 400 * r, 0.9);
      S.nz(d, t + 0.26, 0.014, 0.5, { f: 2900 * r, q: 1.1 });
      S.knock(d, t + 0.272, 'card', 520 * r, 0.3);
      S.knock(d, t + 0.3, 'wood', 640 * r, 0.12);
    },
  ],
  bikebell: [
    -26,
    0.12,
    (S, d, t, r) => {
      const f = hz(OWN_NOTE.june + 24) * r;
      for (const s of [0, 0.24]) for (let i = 0; i < 4; i++) S.knock(d, t + s + i * 0.034, 'brass', f, 0.4 - 0.05 * i);
      S.spikes(d, t, 0.42, 14, 0.2, { f: 2600, q: 2, ms: 4, even: true });
    },
  ],
  brake: [
    -29,
    0.1,
    (S, d, t, r) => {
      S.rub(
        d,
        t,
        [
          [0, 640 * r],
          [0.12, 900 * r],
          [0.42, 700 * r],
        ],
        0.08,
        {
          body: [
            [1900 * r, 6, 1],
            [3100 * r, 7, 0.7],
          ],
          jit: 0.05,
        },
      );
      S.nz(d, t, 0.4, 0.12, { f: 1700 * r, to: 900 * r, q: 0.8, a: 0.05 });
    },
  ],
  kickstand: [
    -32,
    0.06,
    (S, d, t, r) => {
      S.osc(d, t, 300 * r, 0.09, 0.12, { w: 'triangle', to: 420 * r, vib: 90, vf: 40 });
      S.knock(d, t + 0.08, 'steel', 880 * r, 0.7, { cut: 0.07 });
      S.knock(d, t + 0.17, 'stone', 700 * r, 0.4);
    },
  ],
  /* and the wheel goes on for a while, all by itself */
  bikefall: [
    -25,
    0.15,
    (S, d, t, r, R) => {
      for (const [q, m, f, v] of [
        [0, 'iron', 300, 0.7],
        [0.03, 'tin', 420, 0.7],
        [0.09, 'steel', 900, 0.4],
        [0.2, 'iron', 340, 0.4],
        [0.27, 'steel', 1200, 0.2],
      ] as [number, any, number, number][])
        S.knock(d, t + q, m, f * r, v, { cut: 0.2 });
      S.knock(d, t + 0.05, 'brass', hz(OWN_NOTE.june + 24) * r, 0.2);
      S.knock(d, t, 'soft', 95, 0.6);
      run(24, 0.05, 1.07).forEach((q) => S.knock(d, t + 0.35 + q, 'steel', (2700 + 200 * R()) * r, 0.1, { cut: 0.012 }));
    },
  ],
  skid: [
    -26,
    0.12,
    (S, d, t, r) => {
      S.nz(d, t, 0.6, 0.6, { k: 'pink', f: 1100 * r, to: 600 * r, q: 0.7, a: 0.03 });
      S.spikes(d, t + 0.02, 0.7, 55, (u) => 0.9 * (1 - u), { f: 2300 * r, q: 0.9, ms: 7 });
    },
  ],
  kerb: [
    -28,
    0.08,
    (S, d, t, r, R) => {
      for (const q of [0, 0.12]) {
        S.knock(d, t + q, 'soft', 105 * r, 1);
        S.knock(d, t + q, 'card', 300 * r, 0.4);
        for (let i = 0; i < 4; i++) S.knock(d, t + q + 0.01 + R() * 0.09, 'steel', (1300 + 1200 * R()) * r, 0.14, { cut: 0.04 });
      }
    },
  ],
  /* a hose across the forecourt: two wheels, two bells */
  gasbell: [
    -23,
    0.3,
    (S, d, t, r) => {
      for (const q of [0, 0.16]) {
        S.knock(d, t + q, 'brass', 1046 * r, 0.7);
        S.knock(d, t + q, 'iron', 700 * r, 0.12, { cut: 0.05 });
      }
    },
  ],
  carpass: [
    -26,
    0.2,
    (S, d, t, r) => {
      const g = S.gain(d, 0.02);
      g.gain.setValueAtTime(0.02, t);
      g.gain.exponentialRampToValueAtTime(1, t + 1.7);
      g.gain.exponentialRampToValueAtTime(0.015, t + 4);
      S.nz(g, t, 4, 0.6, {
        k: 'pink',
        f: 900 * r,
        q: 0.5,
        a: 0.02,
        hold: true,
        path: [
          [1.4, 1500 * r],
          [2.1, 700 * r],
          [4, 420 * r],
        ],
      });
      S.nz(g, t, 4, 0.7, { k: 'brown', ty: 'lowpass', f: 260 * r, q: 0.7, a: 0.02, hold: true });
      S.osc(g, t, 92 * r, 4, 0.2, {
        w: 'sawtooth',
        a: 0.02,
        hold: true,
        path: [
          [1.4, 92 * r],
          [2.1, 80 * r],
          [4, 78 * r],
        ],
      });
    },
  ],
  ping: [
    -40,
    0.08,
    (S, d, t, r) => {
      S.knock(d, t, 'tin', 1650 * r, 0.5);
      S.knock(d, t, 'steel', 2200 * r, 0.12, { cut: 0.06 });
    },
  ],
  bus: [
    -24,
    0.3,
    (S, d, t, r) => {
      S.rub(
        d,
        t,
        [
          [0, 1100 * r],
          [0.7, 700 * r],
        ],
        0.04,
        { body: [[2300 * r, 6, 1]], jit: 0.04 },
      );
      S.nz(d, t, 0.9, 0.5, { k: 'brown', ty: 'lowpass', f: 300, q: 0.7, a: 0.05 });
      S.nz(d, t + 0.8, 0.7, 0.5, { ty: 'highpass', f: 2000 * r, q: 0.6, a: 0.008 });
      S.knock(d, t + 1.6, 'tin', 260 * r, 0.6);
      S.nz(d, t + 1.45, 0.3, 0.24, { k: 'pink', f: 900, q: 0.9, a: 0.06 });
      S.knock(d, t + 1.85, 'soft', 110, 0.8);
    },
  ],
  /* far off, on the other side of the lake. Two long, one short, one long */
  train: [
    -26,
    0.9,
    (S, d, t, r) => {
      const far = S.filt(d, 'lowpass', 1500, 0.5);
      for (const [q, l] of [
        [0, 1.5],
        [1.8, 1.4],
        [3.5, 0.4],
        [4.1, 2.2],
      ])
        for (const f of [277, 330, 415, 494])
          S.osc(far, t + q, f * 0.96 * r, l, 0.1, {
            w: 'sawtooth',
            a: 0.12,
            hold: true,
            path: [
              [0.16, f * r],
              [l, f * 0.985 * r],
            ],
          });
      S.nz(d, t, 6.6, 0.3, { k: 'brown', ty: 'lowpass', f: 380, q: 0.6, a: 1.4, hold: true });
    },
    false,
    7,
  ],
  foghorn: [
    -22,
    0.9,
    (S, d, t, r) => {
      const h = throat(
        S,
        d,
        [
          [196, 2, 1],
          [420, 2.4, 0.9],
          [980, 3, 0.4],
        ],
        0.5,
      );
      S.osc(h, t, 98 * r, 2.4, 0.4, { w: 'sawtooth', a: 0.16, hold: true });
      S.osc(h, t, 98.7 * r, 2.4, 0.3, { w: 'sawtooth', a: 0.16, hold: true });
      S.osc(h, t + 2.36, 73.4 * r, 0.8, 0.5, { w: 'sawtooth', a: 0.04, hold: true });
    },
    false,
    3.6,
  ],
  /* the siren on the fire house. Every day at noon, and once when it was not */
  noon: [
    -22,
    0.9,
    (S, d, t, r) => {
      const h = throat(
        S,
        d,
        [
          [500, 1.4, 1],
          [1250, 1.8, 0.7],
        ],
        0.3,
      );
      for (const k of [1, 1.5])
        S.osc(h, t, 110 * k * r, 9.4, 0.2, {
          w: 'sawtooth',
          a: 0.8,
          hold: true,
          path: [
            [3, 430 * k * r],
            [5, 440 * k * r],
            [9.4, 120 * k * r],
          ],
        });
      S.nz(d, t, 9, 0.06, { f: 900, q: 0.8, a: 2, hold: true });
    },
    false,
    9.6,
  ],
};
