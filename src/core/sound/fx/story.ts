// Bells, people, the Lamplighter, drama, and the buttons of the menus.
import { BELLS, hz } from '../syn';
import { alive, run, throat, type Table } from './make';
import type { Node_, Syn } from '../syn';
import { step } from '../steps';
/** a bell that was cast, not turned: every part of it is double and beats against itself */
const cast = (S: Syn, d: Node_, t: number, f: number, sec: number, v: number, parts: number[][]) => {
  for (const [m, a, k] of parts) {
    const s = m < 1.1 ? 0.012 : 0.003;
    S.osc(d, t, f * m, sec * k, a * v * 0.2, { a: s });
    S.osc(d, t, f * m * (1 + 0.0011 + 0.0009 * S.r()), sec * k, a * v * 0.13, { a: s });
  }
};
/** many people at once. `say` gets each of them: where to put the voice, how high it is, when it starts */
const people = (S: Syn, d: Node_, n: number, lo: number, hi: number, say: (to: Node_, f: number, i: number) => void) => {
  for (let i = 0; i < n; i++) {
    const k = 0.85 + 0.3 * S.r();
    say(
      throat(
        S,
        d,
        [
          [620 * k, 3, 0.8],
          [1180 * k, 4, 0.6],
          [2600 * k, 5, 0.3],
        ],
        0.03,
      ),
      lo * Math.pow(hi / lo, (i + S.r()) / n),
      i,
    );
  }
};
export const STORY: Table = {
  // ---- bells
  /* A, the home note of the score; at r 0.5 the church bell, an A an octave above the deep one */
  bell: [
    -16,
    0.8,
    (S, d, t, r) => {
      cast(S, d, t, 220 * r, 7.5, 0.75, [
        [0.5, 0.45, 1],
        [1, 0.85, 0.8],
        [1.19, 0.6, 0.62],
        [1.5, 0.34, 0.5],
        [2, 0.95, 0.46],
        [2.52, 0.34, 0.3],
        [3.01, 0.42, 0.26],
        [4.17, 0.34, 0.17],
        [5.43, 0.24, 0.12],
        [6.8, 0.15, 0.08],
      ]);
      S.nz(d, t, 0.05, 0.3, { f: 1100 * r, q: 1 });
      S.knock(d, t, 'iron', 700 * r, 0.12, { cut: 0.05 });
    },
    true,
    7.6,
  ],
  /* the same A, two octaves down. Most of what you hear of it are its upper parts: a small loudspeaker has nothing below 150 hertz */
  deepbell: [
    -16,
    0.9,
    (S, d, t, r) => {
      cast(S, d, t, 55 * r, 11, 1.1, [
        [1, 0.5, 1],
        [2, 0.55, 0.72],
        [2.38, 0.26, 0.5],
        [3, 0.24, 0.42],
        [4, 0.72, 0.46],
        [5.02, 0.36, 0.32],
        [6.04, 0.5, 0.3],
        [8.1, 0.44, 0.22],
        [10.9, 0.26, 0.14],
        [13.6, 0.14, 0.09],
      ]);
      S.nz(d, t, 0.09, 0.3, { f: 420 * r, q: 0.8 });
    },
    true,
    11,
  ],
  handbell: [
    -21,
    0.4,
    (S, d, t, r) => {
      S.bellAt(d, t, 1180 * r, 0.42, 2.6, false);
      S.bellAt(d, t + 0.13, 1180 * r, 0.3, 2.2, false);
      S.bellAt(d, t + 0.39, 1180 * r, 0.2, 1.8, false);
    },
    false,
    3,
  ],
  chime: [-26, 0.6, (S, d, t, r) => S.bellAt(d, t, hz(81) * r, 0.24, 2.4, false), false, 2.5],
  /* a girl hums five notes, and does not notice it */
  /* somebody hums it with a closed mouth. She takes a breath, slides from one note into the next, and leans on the last one */
  hum5: [
    -25,
    0.3,
    (S, d, t, r, R) => {
      const at = [0.18, 0.9, 1.26, 1.98, 2.34],
        end = 4,
        g = S.gain(S.filt(S.filt(d, 'lowpass', 1100, 0.8), 'peaking', 330, 1.6, 8), 0),
        up = g.gain,
        line = [[0, hz(BELLS[0]) * 0.94]];
      up.setValueAtTime(0, t + 0.1);
      BELLS.forEach((n, i) => {
        const next = at[i + 1] ?? end;
        line.push([at[i] + 0.05, hz(n) * (i ? 1 : 0.99)], [next - 0.07, hz(n) * 0.997]);
        up.linearRampToValueAtTime([0.9, 0.75, 1, 0.75, 1][i], t + at[i] + 0.1);
        up.linearRampToValueAtTime(i < 4 ? 0.5 : 0.8, t + next - (i < 4 ? 0.04 : 0.7));
      });
      up.linearRampToValueAtTime(0, t + end);
      /* the longer she holds it, the more it trembles */
      const tune = alive(line, R, 0.02, 0.002).map(([q, f]) => [
        q,
        f * r * (1 + 0.008 * Math.min(1, Math.max(0, (q - 2.7) / 0.7)) * Math.sin(q * 33.5)),
      ]);
      for (const [k, v] of [
        [1, 0.14],
        [2, 0.035],
        [3, 0.012],
      ])
        S.osc(g, t, tune[0][1] * k, end, v, { w: k > 1 ? 'sine' : 'triangle', a: 0.05, hold: 0.98, path: tune.map(([q, f]) => [q, f * k]) });
      S.nz(g, t, end, 0.03, { k: 'pink', f: 900, q: 0.7, a: 0.2, hold: 0.95 });
      S.nz(d, t, 0.2, 0.014, { k: 'pink', f: 2100, q: 0.8, a: 0.13 });
    },
  ],
  reveal: [-26, 0.8, (S, d, t, r) => BELLS.forEach((m, i) => S.bellAt(d, t + i * 0.21, hz(m + 12) * r, 0.12, 3, false)), false, 4.2],

  // ---- people
  breath: [
    -31,
    0.05,
    (S, d, t, r) => {
      S.nz(d, t, 0.55, 0.24, { k: 'pink', f: 1350 * r, to: 2100 * r, q: 0.9, a: 0.22 });
      S.nz(d, t + 0.62, 0.75, 0.2, { k: 'pink', f: 1100 * r, to: 700 * r, q: 0.8, a: 0.16 });
    },
  ],
  /* THE STEPS OF THE TOWN HALL, for June's tape: somebody in good shoes goes up nine of them, and the fourth one is loose. It has been loose since 1931 */
  hallsteps: [
    -27,
    0.5,
    (S, d, t, r) => {
      let q = t + 0.05;
      for (let i = 0; i < 9; i++) {
        step(S, S.gain(d, 0.5 + 0.02 * i), q, 'stone', 'shoe', 0, 1 / r, i % 2 > 0);
        if (i === 3) {
          S.knock(d, q + 0.05, 'stone', 260 * r, 0.7);
          S.knock(d, q + 0.19, 'stone', 330 * r, 0.42);
        }
        q += 0.47 + (i === 3 ? 0.11 : 0) + 0.012 * i;
      }
      /* the door at the top, and then nobody */
      S.knock(d, q + 0.35, 'wood', 150 * r, 0.42);
    },
    false,
    5.6,
  ],
  heart: [
    -26,
    0,
    (S, d, t, r) => {
      for (const [q, f, v] of [
        [0, 62, 1],
        [0.19, 54, 0.66],
      ]) {
        S.osc(d, t + q, f * r, 0.16, 0.6 * v, { to: f * 0.62 * r });
        S.knock(d, t + q, 'soft', f * 2.4 * r, 0.6 * v);
        /* a telephone has no such deep notes: these are the ones that make you think that you hear them */
        S.osc(d, t + q, f * 4.6 * r, 0.1, 0.62 * v, { to: f * 2.9 * r, w: 'triangle', a: 0.007 });
        S.nz(d, t + q, 0.07, 0.8 * v, { k: 'pink', f: 430 * r, q: 0.9, a: 0.007 });
      }
    },
  ],
  cheer: [
    -23,
    0.4,
    (S, d, t, r, R) => {
      people(S, d, 12, 150 * r, 520 * r, (m, f, i) => {
        const q = t + R() * 0.35,
          l = 0.9 + R() * 1.1;
        S.osc(m, q, f, l, 0.24, {
          w: 'sawtooth',
          a: 0.12,
          hold: true,
          vib: 40,
          vf: 6 + R() * 2,
          path: [
            [0.25, f * 1.5],
            [l, f * (i % 3 ? 1.2 : 1.7)],
          ],
        });
      });
      S.nz(d, t, 2.4, 0.24, { k: 'pink', f: 1100, q: 0.5, a: 0.3 });
      S.spikes(d, t + 0.2, 2.4, 90, (u) => 0.7 * (1 - u), { f: 1500, q: 1, ms: 12 });
    },
    false,
    3,
  ],
  clap: [
    -26,
    0.3,
    (S, d, t, r) => {
      for (const f of [980, 1450, 2100]) S.spikes(d, t, 2.4, 42, (u) => 1.1 * Math.min(1, 6 * u, 3 * (1 - u)), { f: f * r, q: 1.6, ms: 11 });
      S.nz(d, t, 2.4, 0.06, { k: 'pink', f: 1500 * r, q: 0.5, a: 0.4 });
    },
  ],
  laughs: [
    -25,
    0.25,
    (S, d, t, r, R) =>
      people(S, d, 8, 125 * r, 360 * r, (m, f) => {
        const n = 4 + Math.floor(R() * 5);
        run(n, 0.17 + 0.04 * R(), 1.03).forEach((q, i) =>
          S.osc(m, t + 0.05 + (R() < 0.5 ? 0 : 0.2) + q, f * (1.35 - 0.07 * i), 0.13, 0.34 * (1 - i / (n + 2)), {
            w: 'sawtooth',
            a: 0.02,
            to: f * (1.1 - 0.06 * i),
          }),
        );
        S.nz(m, t, 1.3, 0.06, { k: 'pink', f: 1500, q: 0.6, a: 0.2 });
      }),
    false,
    2.2,
  ],
  ooh: [
    -25,
    0.35,
    (S, d, t, r, R) => {
      const o = S.filt(d, 'lowpass', 900, 0.8);
      people(S, o, 11, 120 * r, 330 * r, (m, f) => {
        const q = t + R() * 0.16;
        S.osc(m, q, f, 1.4, 0.3, {
          w: 'sawtooth',
          a: 0.22,
          hold: true,
          vib: 18,
          vf: 5,
          path: [
            [0.35, f * 1.32],
            [1.4, f * 0.94],
          ],
        });
      });
      S.nz(o, t, 1.4, 0.24, { k: 'pink', f: 560, q: 0.7, a: 0.3 });
    },
    false,
    2.1,
  ],
  /* two streets away, and one of them is it */
  kids: [
    -30,
    0.7,
    (S, d, t, r, R) => {
      const o = S.filt(d, 'lowpass', 2600, 0.5);
      people(S, o, 5, 330 * r, 520 * r, (m, f) => {
        for (let i = 0; i < 3; i++) {
          const q = t + R() * 2.2;
          const l = 0.16 + 0.24 * R(),
            line = alive(
              [
                [0, 1],
                [l * 0.3, 1.5],
                [l * 0.55, 1.42 + 0.1 * R()],
                [l, 0.9 + 0.5 * R()],
              ],
              R,
              0.02,
              0.012,
            ).map(([a, x]) => [a, f * x]);
          S.osc(m, q, f, l, 0.3, { w: 'sawtooth', a: 0.04, hold: true, path: line });
        }
      });
    },
    false,
    2.9,
  ],
  /* somebody walks home and whistles. Five notes. Everybody in Marrow does, and nobody knows from where */
  whistle: [
    -29,
    0.6,
    (S, d, t, r) =>
      BELLS.forEach((n, i) => {
        const q = t + [0, 0.62, 0.93, 1.55, 1.86][i],
          l = [0.6, 0.3, 0.6, 0.3, 1.2][i],
          f = hz(n + 12) * r;
        S.osc(d, q, i ? (hz(BELLS[i - 1] + 12) + f) * 0.5 * (r > 0 ? 1 : 1) : f * 0.93, l, 0.14, {
          a: 0.04,
          hold: true,
          vib: 14,
          vf: 5.6,
          path: [
            [0.06, f],
            [l, f * 0.995],
          ],
        });
        S.nz(d, q, l, 0.05, { f, q: 9, a: 0.04, hold: true });
      }),
  ],

  // ---- drama
  boom: [
    -17,
    0.7,
    (S, d, t, r) => {
      S.osc(d, t, 84 * r, 1.6, 0.85, { to: 25 });
      S.nz(d, t, 0.5, 0.8, { k: 'brown', ty: 'lowpass', f: 420 * r, q: 0.6 });
      /* what a small speaker makes of it */
      S.nz(d, t, 0.7, 1.5, { k: 'pink', f: 700 * r, to: 320, q: 0.7 });
      S.osc(d, t, 340 * r, 0.9, 0.5, { to: 120, w: 'triangle' });
      S.osc(d, t, 508 * r, 0.6, 0.26, { to: 190, w: 'triangle' });
    },
    true,
  ],
  thud: [
    -26,
    0.2,
    (S, d, t, r) => {
      S.osc(d, t, 108 * r, 0.2, 0.5, { to: 46 });
      S.knock(d, t, 'hollow', 180 * r, 0.6);
      S.knock(d, t, 'wood', 330 * r, 0.35, { cut: 0.05 });
      S.nz(d, t, 0.09, 0.9, { k: 'pink', f: 560 * r, q: 0.6 });
    },
  ],
  rumble: [
    -22,
    0.4,
    (S, d, t, r, R) => {
      S.nz(d, t, 3.6, 1.1, { k: 'brown', ty: 'lowpass', f: 150 * r, a: 0.6, q: 0.6 });
      S.spikes(d, t + 0.2, 3, 22, (u) => 1.2 * Math.sin(Math.PI * u) * (0.5 + R()), { k: 'pink', f: 420 * r, q: 0.7, ms: 90 });
      S.spikes(d, t + 0.3, 3, 40, (u) => 0.4 * Math.sin(Math.PI * u), { f: 1500 * r, q: 1.2, ms: 9 });
      S.osc(d, t, 38 * r, 3.2, 0.4, { a: 0.5, to: 28 });
    },
  ],
  sting: [
    -17,
    0.8,
    (S, d, t, r) => {
      const lp = S.filt(d, 'lowpass', 2600, 0.6);
      for (const f of [73.4, 77.8, 110, 155.6, 164.8, 311, 329.6]) S.osc(lp, t, f * r, 2.6, f > 300 ? 0.06 : 0.17, { w: 'sawtooth', a: 0.008 });
      S.osc(d, t, 52 * r, 1.6, 0.7, { to: 30 });
      S.nz(d, t, 0.4, 0.5, { f: 1500 * r, q: 0.5 });
    },
    true,
  ],
  twang: [
    -24,
    0.6,
    (S, d, t, r) => {
      S.osc(d, t, 196 * r, 1.4, 0.4, { w: 'sawtooth', to: 131 * r });
      S.osc(d, t, 590 * r, 0.8, 0.16, { w: 'triangle', to: 390 * r });
      S.nz(d, t, 0.03, 0.3, { f: 2600 * r, q: 1 });
    },
  ],
  /* and the light goes out */
  fail: [
    -19,
    0.7,
    (S, d, t, r) => {
      for (const [f, v] of [
        [246.9, 0.24],
        [370, 0.14],
        [493.9, 0.1],
        [740, 0.05],
      ])
        S.osc(d, t, f * r, 1.9, v, { w: 'triangle', to: f * 0.42 * r, a: 0.02 });
      S.osc(d, t, 82 * r, 2, 0.7, { to: 30, a: 0.02 });
      S.nz(d, t, 1.4, 0.5, { k: 'pink', f: 1400 * r, to: 160, q: 0.6, a: 0.02 });
      S.knock(d, t + 1.55, 'steel', 900, 0.24, { cut: 0.04 });
    },
    true,
  ],
  /* it knocks three times. It always knocks three times */
  radiator: [
    -28,
    0.25,
    (S, d, t, r) => {
      [0, 0.23, 0.41].forEach((q, i) => S.knock(d, t + q, 'iron', (400 + 7 * i) * r, [0.8, 0.5, 0.65][i], { cut: 0.16 }));
      S.nz(d, t + 0.7, 1.4, 0.05, { ty: 'highpass', f: 3900, q: 0.6, a: 0.4 });
      for (const q of [0.9, 1.06, 1.3]) S.bub(d, t + q, 210 * r, 0.12, 0.12);
    },
  ],

  // ---- the Lamplighter
  /* wet timber, a chain that is too long, oilcloth */
  lampstep: [
    -25,
    0.35,
    (S, d, t, r, R) => {
      S.knock(d, t, 'hollow', 88 * r, 0.8);
      S.osc(d, t, 74 * r, 0.24, 0.5, { to: 40 });
      S.rub(
        d,
        t + 0.02,
        [
          [0, 27 * r],
          [0.2, 48 * r],
          [0.38, 30 * r],
        ],
        0.4,
        {
          body: [
            [430 * r, 7, 1],
            [840 * r, 8, 0.8],
            [1700 * r, 7, 0.3],
          ],
          jit: 0.24,
        },
      );
      for (let i = 0; i < 3; i++) S.knock(d, t + 0.08 + 0.3 * R(), 'steel', (1500 + 700 * R()) * r, 0.1, { cut: 0.05 });
      S.nz(d, t + 0.14, 0.4, 0.12, { f: 1300 * r, to: 2500 * r, q: 0.7, a: 0.14 });
    },
  ],
  /* it opens. The glass begins to sing before there is any light */
  lampwake: [
    -21,
    0.8,
    (S, d, t, r) => {
      for (const [f, v, a] of [
        [123, 0.24, 0.5],
        [246.4, 0.16, 0.8],
        [369.5, 0.1, 1.1],
        [1231, 0.05, 1.5],
        [1238, 0.045, 1.6],
        [1846, 0.02, 1.9],
      ])
        S.osc(d, t, f * 0.94 * r, 3.1, v, {
          w: f < 300 ? 'triangle' : 'sine',
          a,
          hold: true,
          path: [
            [1.2, f * r],
            [3.1, f * 1.03 * r],
          ],
        });
      S.rub(
        d,
        t + 0.1,
        [
          [0, 20 * r],
          [0.7, 34 * r],
          [1.3, 24 * r],
        ],
        0.2,
        {
          body: [
            [430 * r, 7, 1],
            [900 * r, 8, 0.7],
          ],
          jit: 0.25,
        },
      );
      S.nz(d, t + 0.8, 2, 0.24, { f: 1235 * r, q: 22, a: 0.9 });
      S.knock(d, t + 1.4, 'glass', 1300 * r, 0.16);
    },
  ],
  /* it has seen you: a wet finger all the way round the glass, from the inside */
  lamphunt: [
    -17,
    0.8,
    (S, d, t, r, R) => {
      for (const [f, v] of [
        [616, 0.14],
        [623, 0.12],
        [924, 0.09],
        [1236, 0.1],
        [1247, 0.08],
        [1860, 0.05],
        [2475, 0.03],
      ])
        S.osc(d, t, f * r, 1.9, v, {
          a: 0.05,
          hold: true,
          vib: 24 + 30 * R(),
          vf: 11 + 5 * R(),
          path: [
            [0.35, f * 1.5 * r],
            [1.2, f * 1.62 * r],
            [1.9, f * 1.2 * r],
          ],
        });
      S.rub(
        d,
        t,
        [
          [0, 260 * r],
          [0.3, 520 * r],
          [1.1, 610 * r],
          [1.6, 420 * r],
        ],
        0.1,
        {
          body: [
            [1240 * r, 12, 1],
            [2480 * r, 12, 0.8],
          ],
          jit: 0.08,
        },
      );
      S.osc(d, t, 123 * r, 1.7, 0.4, { w: 'triangle', to: 92 * r, a: 0.02 });
      S.osc(d, t, 60, 0.8, 0.8, { to: 34 });
      S.knock(d, t, 'hollow', 100 * r, 0.9);
    },
    true,
  ],
  /* the bell has found it: the hum falls a whole tone, and something in there comes loose */
  lampstun: [
    -20,
    0.7,
    (S, d, t, r, R) => {
      for (const [f, v] of [
        [246, 0.24],
        [369, 0.14],
        [1231, 0.06],
      ])
        S.osc(d, t, f * r, 1.8, v, {
          w: 'triangle',
          a: 0.01,
          hold: true,
          vib: 50,
          vf: 7,
          path: [
            [0.5, f * 0.891 * r],
            [1.8, f * 0.75 * r],
          ],
        });
      S.spikes(d, t, 0.6, 26, (u) => 1 * (1 - u), { f: 2900 * r, q: 0.9, ms: 6 });
      for (let i = 0; i < 6; i++) S.knock(d, t + 0.05 + R() * 0.8, i % 2 ? 'steel' : 'glass', (1300 + 1300 * R()) * r, 0.24, { cut: 0.08 });
      S.knock(d, t + 0.7, 'hollow', 84 * r, 0.8);
    },
  ],
  /* it taps on its own glass and counts whoever is there */
  lamptap: [
    -33,
    0.3,
    (S, d, t, r) => {
      S.knock(d, t, 'glass', 1231 * r, 0.6, { cut: 0.12 });
      S.osc(d, t, 246 * r, 0.3, 0.06, { a: 0.01 });
      S.osc(d, t, 1238 * r, 0.5, 0.03, { a: 0.02 });
    },
  ],
  /* it has lost you. This is the one to wait for: the glass lets go, and the hum sits down again */
  lamplose: [
    -25,
    0.6,
    (S, d, t, r, R) => {
      for (const [f, v] of [
        [369.2, 0.16],
        [246, 0.24],
        [738, 0.05],
      ])
        S.osc(d, t, f * 1.335 * r, 1.9, v, {
          w: 'triangle',
          a: 0.06,
          hold: true,
          path: [
            [0.5, f * 1.335 * r],
            [0.95, f * r],
            [1.9, f * r],
          ],
        });
      S.nz(d, t + 0.4, 1.3, 0.2, { k: 'pink', f: 1500 * r, to: 500 * r, q: 0.7, a: 0.3 });
      for (const q of [1.05, 1.2, 1.5]) S.knock(d, t + q, 'steel', (1400 + 500 * R()) * r, 0.1, { cut: 0.06 });
    },
  ],

  // ---- the menus: wood, a tape deck, and the notes of the five bells
  ui: [-39, 0, (S, d, t, r) => (S.knock(d, t, 'wood', 980 * r, 0.4), S.knock(d, t, 'plastic', 1500 * r, 0.16))],
  uiok: [
    -29,
    0.1,
    (S, d, t, r) => {
      S.knock(d, t, 'plastic', 520 * r, 0.6);
      S.osc(d, t + 0.012, hz(69) * r, 0.5, 0.1, { w: 'triangle' });
      S.osc(d, t + 0.085, hz(76) * r, 0.7, 0.1, { w: 'triangle' });
      S.osc(d, t + 0.085, hz(88) * r, 0.35, 0.02);
    },
  ],
  uiback: [
    -32,
    0.08,
    (S, d, t, r) => {
      S.knock(d, t, 'plastic', 620 * r, 0.5);
      S.osc(d, t + 0.01, hz(76) * r, 0.3, 0.07, { w: 'triangle' });
      S.osc(d, t + 0.075, hz(69) * r, 0.45, 0.08, { w: 'triangle' });
    },
  ],
  uino: [
    -32,
    0.03,
    (S, d, t, r) => {
      S.knock(d, t, 'ply', 230 * r, 0.8);
      S.knock(d, t + 0.11, 'ply', 215 * r, 0.6);
    },
  ],
  slide: [-43, 0, (S, d, t, r) => S.knock(d, t, 'plastic', 1350 * r, 0.5)],
  tab: [-38, 0.02, (S, d, t, r) => (S.nz(d, t, 0.06, 0.12, { f: 2600 * r, q: 0.8, a: 0.02 }), S.knock(d, t + 0.05, 'card', 460 * r, 0.7))],
  /* the tape stops, and with it the town */
  pause: [
    -28,
    0.05,
    (S, d, t, r) => {
      S.knock(d, t, 'plastic', 430 * r, 1);
      S.osc(d, t + 0.02, 440 * r, 0.5, 0.12, { w: 'triangle', to: 96 * r, a: 0.004, hold: true });
      S.osc(d, t + 0.02, 659 * r, 0.42, 0.06, { w: 'triangle', to: 142 * r, a: 0.004, hold: true });
      S.nz(d, t + 0.02, 0.4, 0.05, { f: 2600 * r, to: 500 * r, q: 0.8, a: 0.01 });
    },
  ],
  unpause: [
    -29,
    0.05,
    (S, d, t, r) => {
      S.knock(d, t, 'plastic', 480 * r, 1);
      S.osc(d, t + 0.03, 110 * r, 0.42, 0.1, { w: 'triangle', to: 440 * r, a: 0.05 });
      S.osc(d, t + 0.03, 165 * r, 0.42, 0.05, { w: 'triangle', to: 659 * r, a: 0.05 });
    },
  ],
  saved: [
    -33,
    0.15,
    (S, d, t, r) => {
      S.spikes(d, t, 0.4, 16, (u) => 0.7 * (1 - u), { k: 'pink', f: 1200 * r, q: 0.9, ms: 8, even: true });
      S.osc(d, t + 0.16, hz(81) * r, 0.9, 0.06, { a: 0.004 });
      S.osc(d, t + 0.16, hz(88) * r, 0.6, 0.02, { a: 0.004 });
    },
  ],
  check: [
    -31,
    0.12,
    (S, d, t, r) => {
      S.nz(d, t, 0.07, 0.2, { f: 2900 * r, q: 1.2, a: 0.02 });
      S.nz(d, t + 0.09, 0.14, 0.24, { f: 3700 * r, q: 1.2, a: 0.05 });
      S.osc(d, t + 0.13, hz(81) * r, 0.7, 0.07, { w: 'triangle' });
      S.osc(d, t + 0.13, hz(93) * r, 0.4, 0.015);
    },
  ],
  /* something of somebody's. The next one plays the next of the five notes */
  find: [
    -26,
    0.4,
    (S, d, t, r) => {
      const f = hz(BELLS[0] + 12) * r;
      S.spikes(d, t, 0.24, 9, 0.24, { f: 3000, q: 0.8, ms: 6 });
      S.bellAt(d, t + 0.06, f, 0.24, 2, false);
      S.osc(d, t + 0.06, f / 2, 1.4, 0.1, { w: 'triangle' });
    },
  ],
};
