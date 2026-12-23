// The effects. One line says how loud a thing should be and how much room answers, the function under it makes the sound.
import type { Node_, Syn } from './syn';
import { BELLS, hz } from './syn';
/** makes one sound: into d, at the time t; r is its pitch or its size, R a random number from 0 to 1 */
export type Make = (S: Syn, d: Node_, t: number, r: number, R: () => number) => void;
/** [how loud its loudest 0.4 seconds are, LUFS, at v 1; how much of it goes into the room; the recipe; everything else steps back for it] */
export type Fx = [lv: number, rev: number, f: Make, big?: boolean];
export const FX: Record<string, Fx> = {
  click: [
    -40,
    0,
    (S, d, t, r, R) => {
      S.nz(d, t, 0.02, 0.5, { f: 3200 * r, q: 2 });
      S.osc(d, t, 900 * r, 0.02, 0.15, { w: 'square' });
    },
  ],
  ui: [
    -32,
    0,
    (S, d, t, r, R) => {
      S.osc(d, t, 660 * r, 0.09, 0.12, { w: 'triangle' });
    },
  ],
  uiok: [
    -28,
    0.2,
    (S, d, t, r, R) => {
      S.osc(d, t, hz(69), 0.5, 0.12, { w: 'triangle' });
      S.osc(d, t + 0.07, hz(76), 0.7, 0.12, { w: 'triangle' });
    },
  ],
  button: [
    -34,
    0.02,
    (S, d, t, r, R) => {
      S.nz(d, t, 0.03, 0.6, { f: 1700, q: 1.4 });
      S.osc(d, t, 190, 0.05, 0.4, { to: 90 });
      S.nz(d, t + 0.07, 0.02, 0.25, { f: 2600, q: 2 });
    },
  ],
  switch: [
    -36,
    0.05,
    (S, d, t, r, R) => {
      S.nz(d, t, 0.018, 0.9, { f: 2400, q: 1.2 });
      S.osc(d, t, 320, 0.03, 0.4, { to: 140, w: 'triangle' });
    },
  ],
  pickup: [
    -32,
    0.1,
    (S, d, t, r, R) => {
      S.nz(d, t, 0.09, 0.2, { f: 1200, to: 2600, q: 0.8 });
      S.osc(d, t + 0.02, 520, 0.12, 0.08, { w: 'triangle', to: 780 });
    },
  ],
  paper: [
    -32,
    0.03,
    (S, d, t, r, R) => {
      for (let i = 0; i < 5; i++) S.nz(d, t + i * 0.05 + R() * 0.03, 0.06 + R() * 0.07, 0.16 + R() * 0.12, { f: 3000 + R() * 3500, q: 0.6, a: 0.01 });
    },
  ],
  type: [
    -37,
    0.05,
    (S, d, t, r, R) => {
      S.nz(d, t, 0.025, 0.55, { f: 2300 + R() * 900, q: 1.5 });
      S.osc(d, t, 240, 0.03, 0.2);
    },
  ],
  door: [
    -27,
    0.2,
    (S, d, t, r, R) => {
      S.nz(d, t, 0.03, 0.4, { f: 1500, q: 2 });
      let q = 230 + R() * 60;
      for (let i = 0; i < 7; i++) {
        S.osc(d, t + 0.09 + i * 0.075, q, 0.08, 0.05 + R() * 0.05, { w: 'sawtooth', to: q * (1.04 + R() * 0.1) });
        q *= 1.03;
      }
    },
  ],
  shut: [
    -26,
    0.25,
    (S, d, t, r, R) => {
      S.osc(d, t, 120, 0.22, 0.9, { to: 48 });
      S.nz(d, t, 0.09, 0.6, { f: 500, q: 0.6 });
      S.nz(d, t + 0.03, 0.03, 0.4, { f: 2100, q: 2 });
    },
  ],
  slam: [
    -20,
    0.7,
    (S, d, t, r, R) => {
      S.osc(d, t, 95, 0.5, 1.1, { to: 32 });
      S.nz(d, t, 0.2, 0.9, { f: 380, q: 0.5 });
      for (const f of [213, 341, 587, 911]) S.osc(d, t, f, 0.9, 0.09);
    },
    true,
  ],
  gate: [
    -26,
    0.35,
    (S, d, t, r, R) => {
      for (let i = 0; i < 9; i++) S.osc(d, t + i * 0.07, 700 + i * 22 + R() * 60, 0.12, 0.05, { w: 'sawtooth' });
      S.osc(d, t + 0.66, 310, 0.5, 0.2);
    },
  ],
  knock: [
    -24,
    0.2,
    (S, d, t, r, R) => {
      for (let i = 0; i < 3; i++) {
        S.osc(d, t + i * 0.24, 170, 0.09, 0.8, { to: 90 });
        S.nz(d, t + i * 0.24, 0.04, 0.4, { f: 900, q: 1 });
      }
    },
  ],
  creak: [
    -30,
    0.4,
    (S, d, t, r, R) => {
      let q = 150 + R() * 90;
      for (let i = 0; i < 12; i++) {
        S.osc(d, t + i * 0.06, q, 0.07, 0.03 + R() * 0.05, { w: 'sawtooth', to: q * 1.06 });
        q *= 0.97 + R() * 0.07;
      }
    },
  ],
  ring: [
    -20,
    0.2,
    (S, d, t, r, R) => {
      for (let k = 0; k < 2; k++)
        for (let i = 0; i < 14; i++) {
          S.osc(d, t + k * 0 + i * 0.058, i % 2 ? 1340 : 1080, 0.09, 0.16);
          S.osc(d, t + i * 0.058, (i % 2 ? 1340 : 1080) * 2.76, 0.05, 0.05);
        }
    },
  ],
  crank: [
    -28,
    0.2,
    (S, d, t, r, R) => {
      for (let i = 0; i < 6; i++) {
        S.osc(d, t + i * 0.09, 1250 + (i % 2) * 210, 0.14, 0.09);
        S.nz(d, t + i * 0.09, 0.03, 0.2, { f: 1800, q: 1 });
      }
    },
  ],
  dial: [
    -32,
    0.04,
    (S, d, t, r, R) => {
      for (let i = 0; i < 9; i++) S.nz(d, t + i * 0.055, 0.014, 0.3, { f: 2100, q: 2 });
    },
  ],
  glass: [
    -20,
    0.45,
    (S, d, t, r, R) => {
      S.nz(d, t, 0.12, 0.8, { ty: 'highpass', f: 3500 });
      for (let i = 0; i < 16; i++) S.osc(d, t + R() * R() * 0.7, 2200 + R() * 5200, 0.12 + R() * 0.3, 0.06 + R() * 0.07);
    },
  ],
  pop: [
    -24,
    0.4,
    (S, d, t, r, R) => {
      S.nz(d, t, 0.06, 1, { ty: 'highpass', f: 1800 });
      S.osc(d, t, 420, 0.1, 0.5, { to: 60 });
      for (let i = 0; i < 8; i++) S.osc(d, t + 0.02 + R() * 0.25, 3000 + R() * 4500, 0.15, 0.05);
    },
  ],
  splash: [
    -24,
    0.4,
    (S, d, t, r, R) => {
      S.nz(d, t, 0.7, 0.8, { k: 'pink', f: 900, to: 2600, q: 0.5, a: 0.02 });
      for (let i = 0; i < 9; i++) S.osc(d, t + 0.1 + R() * 0.6, 400 + R() * 700, 0.07, 0.09, { to: 900 + R() * 900 });
    },
  ],
  drip: [
    -36,
    0.6,
    (S, d, t, r, R) => {
      const f = 600 + R() * 900;
      S.osc(d, t, f, 0.06, 0.2, { to: f * 2.1 });
    },
  ],
  bubble: [
    -32,
    0.3,
    (S, d, t, r, R) => {
      for (let i = 0; i < 6; i++) S.osc(d, t + i * 0.05 + R() * 0.06, 180 + R() * 240, 0.09, 0.1, { to: 420 + R() * 500 });
    },
  ],
  whoosh: [
    -27,
    0.3,
    (S, d, t, r, R) => {
      S.nz(d, t, 0.7, 0.6, { k: 'pink', f: 260, to: 1500, q: 0.9, a: 0.3 });
    },
  ],
  rumble: [
    -21,
    0.5,
    (S, d, t, r, R) => {
      S.nz(d, t, 3.4, 1.3, { k: 'brown', ty: 'lowpass', f: 130, a: 0.6 });
      S.osc(d, t, 36, 3.2, 0.7, { a: 0.5, to: 27 });
    },
  ],
  boom: [
    -17,
    0.8,
    (S, d, t, r, R) => {
      S.osc(d, t, 82, 1.7, 1.2, { to: 24 });
      S.nz(d, t, 0.5, 0.9, { k: 'brown', ty: 'lowpass', f: 420 });
      /* what a small loudspeaker can say of it */
      S.nz(d, t, 0.34, 0.5, { k: 'pink', f: 640, to: 300, q: 0.7 });
      S.osc(d, t, 330, 0.5, 0.22, { to: 120, w: 'triangle' });
    },
    true,
  ],
  thud: [
    -24,
    0.2,
    (S, d, t, r, R) => {
      S.osc(d, t, 110, 0.2, 0.8, { to: 45 });
      S.nz(d, t, 0.06, 0.3, { f: 400, q: 0.6 });
      S.knock(d, t, 'hollow', 190 * r, 0.3);
    },
  ],
  bell: [
    -15,
    0.9,
    (S, d, t, r, R) => {
      /* A, the home note of the score; at r 0.5, the church bell, an A an octave above the deep one */
      S.bellAt(d, t, 220 * r, 0.75, 7.5);
    },
    true,
  ],
  deepbell: [
    -16,
    1,
    (S, d, t, r, R) => {
      /* the same A, two octaves down. Most of what you hear of it are its upper partials: a small speaker has nothing below 150 Hz */
      for (const [m, a, k] of [
        [1, 0.7, 1],
        [2, 0.62, 0.72],
        [2.38, 0.24, 0.5],
        [3, 0.22, 0.42],
        [4, 0.66, 0.42],
        [5.02, 0.24, 0.26],
        [6.04, 0.3, 0.22],
        [8.1, 0.2, 0.15],
        [10.9, 0.09, 0.08],
      ])
        for (const [q, b] of [
          [1, 0.3],
          [1.0016, 0.2],
        ])
          S.osc(d, t, 55 * r * m * q, 11 * k, a * b, { a: m < 3 ? 0.012 : 0.004 });
      S.nz(d, t, 0.09, 0.3, { f: 420 * r, q: 0.8 });
    },
    true,
  ],
  handbell: [
    -19,
    0.45,
    (S, d, t, r, R) => {
      S.bellAt(d, t, 1180 * r, 0.42, 2.6, false);
      S.bellAt(d, t + 0.13, 1180 * r, 0.3, 2.2, false);
    },
  ],
  chime: [
    -24,
    0.6,
    (S, d, t, r, R) => {
      S.bellAt(d, t, hz(81) * r, 0.24, 2.4, false);
    },
  ],
  hum5: [
    -22,
    0.35,
    (S, d, t, r, R) => {
      BELLS.forEach((m, i) => {
        S.osc(d, t + [0, 0.72, 1.08, 1.8, 2.16][i], hz(m), [0.75, 0.4, 0.75, 0.4, 1.5][i], 0.14, {
          w: 'triangle',
          a: 0.07,
          hold: true,
          vib: 14,
          vf: 5.2,
        });
      });
    },
  ],
  tone: [
    -22,
    0.25,
    (S, d, t, r, R) => {
      S.osc(d, t, 1000, 1.6, 0.3, { hold: true, a: 0.01 });
    },
  ],
  moth: [
    -40,
    0.02,
    (S, d, t, r, R) => {
      for (let i = 0; i < 11; i++) S.nz(d, t + i * 0.034, 0.024, 0.1 * R(), { f: 900 + R() * 500, q: 1.2 });
    },
  ],
  heart: [
    -24,
    0,
    (S, d, t, r, R) => {
      S.osc(d, t, 62, 0.16, 0.8, { to: 38 });
      S.osc(d, t + 0.17, 54, 0.18, 0.55, { to: 34 });
    },
  ],
  breath: [
    -32,
    0.05,
    (S, d, t, r, R) => {
      S.nz(d, t, 0.5, 0.12, { k: 'pink', f: 1500 * r, q: 0.7, a: 0.2 });
      S.nz(d, t + 0.55, 0.6, 0.09, { k: 'pink', f: 1000 * r, q: 0.7, a: 0.2 });
    },
  ],
  lampstep: [
    -24,
    0.45,
    (S, d, t, r, R) => {
      S.osc(d, t, 84, 0.22, 0.75, { to: 40 });
      S.nz(d, t, 0.05, 0.3, { f: 620, q: 1.5 });
      S.osc(d, t + 0.02, 430 + R() * 80, 0.12, 0.07, { w: 'sawtooth', to: 250 });
      S.nz(d, t + 0.04, 0.16, 0.1, { f: 2600, q: 0.6 });
    },
  ],
  lampwake: [
    -19,
    0.9,
    (S, d, t, r, R) => {
      for (const f of [110, 116.5, 165, 174.6, 233]) S.osc(d, t, f, 3, 0.12, { w: 'sawtooth', a: 0.9, to: f * 1.06, vib: 30, vf: 6 });
      for (let i = 0; i < 9; i++) S.osc(d, t + i * 0.13 + R() * 0.06, 300 + R() * 700, 0.2, 0.09, { w: 'sawtooth', to: 200 + R() * 300 });
    },
  ],
  lamphunt: [
    -16,
    0.9,
    (S, d, t, r, R) => {
      for (const f of [440, 466, 622, 659, 880, 932]) S.osc(d, t, f, 1.9, 0.09, { w: 'sawtooth', a: 0.02, to: f * 1.5, vib: 60, vf: 9 });
      S.osc(d, t, 58, 1.6, 1, { to: 34 });
      S.nz(d, t, 1.4, 0.4, { f: 2400, to: 700, q: 2 });
    },
    true,
  ],
  lampstun: [
    -18,
    0.8,
    (S, d, t, r, R) => {
      for (let i = 0; i < 14; i++) S.osc(d, t + i * 0.05, 900 + R() * 1900, 0.13, 0.08, { w: 'square', to: 200 + R() * 400 });
      S.osc(d, t, 240, 1.4, 0.35, { w: 'sawtooth', to: 60 });
    },
  ],
  sting: [
    -16,
    0.9,
    (S, d, t, r, R) => {
      for (const f of [73.4, 77.8, 110, 155.6, 164.8]) S.osc(d, t, f, 2.6, 0.2, { w: 'sawtooth', a: 0.01 });
      S.osc(d, t, 48, 2, 1, { to: 28 });
      S.nz(d, t, 0.4, 0.5, { f: 1600, q: 0.5 });
    },
    true,
  ],
  reveal: [
    -24,
    0.9,
    (S, d, t, r, R) => {
      BELLS.forEach((m, i) => S.bellAt(d, t + i * 0.21, hz(m + 12), 0.12, 3, false));
    },
  ],
  winch: [
    -32,
    0.1,
    (S, d, t, r, R) => {
      S.nz(d, t, 0.02, 0.5, { f: 1600, q: 2 });
      S.osc(d, t, 420, 0.03, 0.2, { w: 'square' });
    },
  ],
  twang: [
    -22,
    0.7,
    (S, d, t, r, R) => {
      S.osc(d, t, 196, 1.4, 0.4, { w: 'sawtooth', to: 131 });
      S.osc(d, t, 590, 0.8, 0.12, { to: 390 });
    },
  ],
  horn: [
    -17,
    0.4,
    (S, d, t, r, R) => {
      S.osc(d, t, 349, 0.9, 0.16, { w: 'sawtooth', hold: true, a: 0.02 });
      S.osc(d, t, 440, 0.9, 0.16, { w: 'sawtooth', hold: true, a: 0.02 });
    },
  ],
  start: [
    -24,
    0.15,
    (S, d, t, r, R) => {
      for (let i = 0; i < 6; i++) S.nz(d, t + i * 0.13, 0.11, 0.5, { k: 'pink', f: 320, q: 1.2 });
      S.osc(d, t + 0.8, 40, 0.7, 0.7, { w: 'sawtooth', to: 66 });
    },
  ],
  crash: [
    -16,
    0.7,
    (S, d, t, r, R) => {
      S.nz(d, t, 0.8, 1.4, { k: 'pink', f: 700, q: 0.4 });
      S.osc(d, t, 90, 0.7, 1.2, { to: 28 });
      for (let i = 0; i < 18; i++) S.osc(d, t + R() * 0.6, 260 + R() * 2400, 0.3, 0.07, { w: 'square' });
    },
    true,
  ],
  bark: [
    -26,
    0.25,
    (S, d, t, r, R) => {
      for (const k of [0, 0.2]) {
        S.osc(d, t + k, 620 * r, 0.11, 0.34, { w: 'sawtooth', to: 320 * r });
        S.nz(d, t + k, 0.1, 0.4, { f: 1300, q: 1.2 });
      }
    },
  ],
  whine: [
    -32,
    0.2,
    (S, d, t, r, R) => {
      S.osc(d, t, 950, 0.5, 0.08, { to: 1350, a: 0.08 });
      S.osc(d, t + 0.5, 1250, 0.45, 0.06, { to: 820, a: 0.05 });
    },
  ],
  sniff: [
    -34,
    0.02,
    (S, d, t, r, R) => {
      for (let i = 0; i < 3; i++) S.nz(d, t + i * 0.16, 0.09, 0.2, { f: 2600, q: 0.9, a: 0.03 });
    },
  ],
  coin: [
    -28,
    0.2,
    (S, d, t, r, R) => {
      S.osc(d, t, 988, 0.08, 0.16, { w: 'square' });
      S.osc(d, t + 0.08, 1319, 0.4, 0.14, { w: 'square' });
    },
  ],
  bleep: [
    -30,
    0.15,
    (S, d, t, r, R) => {
      const s = [0, 4, 7, 12, 7, 16][Math.floor(R() * 6)];
      for (let i = 0; i < 4; i++) S.osc(d, t + i * 0.07, hz(72 + s + [0, 4, 7, 12][i]) * r, 0.08, 0.09, { w: 'square' });
    },
  ],
  powerdown: [
    -20,
    0.6,
    (S, d, t, r, R) => {
      S.osc(d, t, 240, 1.7, 0.4, { w: 'sawtooth', to: 22 });
      S.nz(d, t, 0.05, 0.8, { f: 1200, q: 1 });
    },
  ],
  powerup: [
    -20,
    0.5,
    (S, d, t, r, R) => {
      S.nz(d, t, 0.05, 0.8, { f: 900, q: 1 });
      S.osc(d, t, 40, 1.7, 0.3, { w: 'sawtooth', to: 236, a: 0.3 });
      S.osc(d, t + 0.4, 120, 1.9, 0.14, { a: 0.4, hold: true });
    },
  ],
  zap: [
    -26,
    0.3,
    (S, d, t, r, R) => {
      for (let i = 0; i < 9; i++) S.nz(d, t + i * 0.028 + R() * 0.02, 0.03, 0.7 * R(), { f: 3200, q: 0.7 });
      S.osc(d, t, 100, 0.3, 0.2, { w: 'square' });
    },
  ],
  static: [
    -28,
    0.05,
    (S, d, t, r, R) => {
      S.nz(d, t, 0.5, 0.22, { f: 2600, q: 0.4, hold: true });
    },
  ],
  cheer: [
    -26,
    0.5,
    (S, d, t, r, R) => {
      S.nz(d, t, 2.6, 0.32, { k: 'pink', f: 1100, q: 0.7, a: 0.5 });
      for (let i = 0; i < 9; i++) S.osc(d, t + R() * 0.7, 380 + R() * 420, 1, 0.025, { w: 'sawtooth', a: 0.2, to: 460 + R() * 300 });
    },
  ],
  clap: [
    -30,
    0.3,
    (S, d, t, r, R) => {
      for (let i = 0; i < 26; i++) S.nz(d, t + R() * 2, 0.03, 0.18, { f: 1300 + R() * 900, q: 1 });
    },
  ],
  check: [
    -30,
    0.5,
    (S, d, t, r, R) => {
      S.osc(d, t, hz(76), 0.9, 0.05, { w: 'triangle' });
      S.osc(d, t + 0.12, hz(81), 1.2, 0.05, { w: 'triangle' });
    },
  ],
  find: [
    -25,
    0.45,
    (S, d, t, r, R) => {
      /* something small and good, for the shoebox */
      [76, 83, 88].forEach((m, i) => S.osc(d, t + i * 0.11, hz(m), 1.1 - i * 0.15, 0.075, { w: 'triangle' }));
      S.nz(d, t, 0.12, 0.08, { f: 5200, q: 0.8, a: 0.02 });
    },
  ],
  radio: [
    -36,
    0.02,
    (S, d, t, r, R) => {
      /* pressing the button on a walkie-talkie: click, a breath of static, a chirp */
      S.nz(d, t, 0.02, 0.5, { f: 2600, q: 1.6 });
      S.nz(d, t + 0.03, 0.16, 0.16, { f: 2100, q: 0.7, a: 0.01 });
      S.osc(d, t + 0.05, 1240 * r, 0.07, 0.05, { w: 'square' });
    },
  ],
  shopbell: [
    -24,
    0.25,
    (S, d, t, r, R) => {
      /* the brass bell over a shop door: struck, then rocking on its spring */
      [0, 0.13, 0.24, 0.42].forEach((q, i) => S.bellAt(d, t + q, 2350 * (i % 2 ? 1.004 : 1), 0.34 / (1 + i * 0.7), 0.9, false));
    },
  ],
  loon: [
    -22,
    0.9,
    (S, d, t, r, R) => {
      S.osc(d, t, 520, 0.5, 0.12, { to: 760, a: 0.12, hold: true });
      S.osc(d, t + 0.45, 760, 0.9, 0.12, { to: 830, a: 0.08, hold: true });
      S.osc(d, t + 1.3, 800, 0.8, 0.1, { to: 540, a: 0.08 });
    },
  ],
  swing: [
    -30,
    0.4,
    (S, d, t, r, R) => {
      S.osc(d, t, 96, 0.5, 0.18, { w: 'sawtooth', to: 72, a: 0.12 });
      S.nz(d, t, 0.5, 0.12, { k: 'pink', f: 420, q: 1, a: 0.2 });
    },
  ],
  fail: [
    -19,
    0.8,
    (S, d, t, r, R) => {
      for (const f of [98, 103.8, 146.8]) S.osc(d, t, f, 2.4, 0.2, { w: 'sawtooth', to: f * 0.5, a: 0.01 });
      S.nz(d, t, 1.2, 0.5, { k: 'brown', ty: 'lowpass', f: 300 });
    },
    true,
  ],
};
