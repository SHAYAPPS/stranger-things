// Animals, weather, the harbor, under water.
import { alive, run, throat, type Table } from './make';
export const WILD: Table = {
  // ---- animals
  bark: [
    -25,
    0.25,
    (S, d, t, r, R) => {
      const m = throat(
        S,
        d,
        [
          [720 * r, 3, 1.2],
          [1350 * r, 4, 0.9],
          [2700 * r, 4, 0.5],
        ],
        0.12,
      );
      for (const [q, v] of [
        [0, 1],
        [0.27 + 0.05 * R(), 0.8],
      ]) {
        const f = (330 + 50 * R()) * r;
        S.osc(m, t + q, f * 0.8, 0.15, 0.5 * v, {
          w: 'sawtooth',
          a: 0.012,
          path: [
            [0.045, f * 1.35],
            [0.15, f * 0.62],
          ],
        });
        S.nz(m, t + q, 0.13, 0.7 * v, { k: 'pink', f: 1200 * r, q: 0.6, a: 0.01 });
      }
    },
  ],
  /* Moose has thought about it, and he is against it */
  moose: [
    -26,
    0.12,
    (S, d, t, r) => {
      const m = throat(
        S,
        d,
        [
          [380 * r, 3, 1.2],
          [930 * r, 4, 0.7],
          [2100 * r, 4, 0.3],
        ],
        0.15,
      );
      S.spikes(m, t, 0.5, 15, (u) => 1.6 * Math.sin(Math.PI * Math.min(1, u * 1.15)), { k: 'pink', f: 300 * r, q: 1, ms: 15, even: true });
      S.osc(m, t, 88 * r, 0.55, 0.4, { w: 'sawtooth', a: 0.1, to: 74 * r, vib: 70, vf: 27 });
      S.osc(m, t + 0.66, 200 * r, 0.16, 0.6, {
        w: 'sawtooth',
        a: 0.02,
        path: [
          [0.05, 262 * r],
          [0.16, 128 * r],
        ],
      });
      S.nz(m, t + 0.66, 0.3, 0.6, { k: 'pink', f: 700 * r, q: 0.6, a: 0.02 });
      S.nz(d, t + 1.06, 0.3, 0.12, { k: 'pink', f: 1300 * r, q: 0.9, a: 0.02 });
    },
  ],
  whine: [
    -30,
    0.15,
    (S, d, t, r, R) => {
      const m = throat(
          S,
          d,
          [
            [1100 * r, 2, 1],
            [2600 * r, 4, 0.6],
          ],
          0.4,
        ),
        n = 0.85 + 0.4 * R(),
        line = alive(
          [
            [0, 0.62],
            [0.12 * n, 0.8],
            [0.34 * n, 1.02],
            [0.52 * n, 0.93],
            [0.66 * n, 0.98],
            [0.95 * n, 0.66],
          ],
          R,
          0.02,
          0.012,
        ).map(([q, x]) => [q, 1210 * r * x]);
      S.osc(m, t, line[0][1], 0.95 * n, 0.24, { w: 'triangle', a: 0.12, hold: true, vib: 18, vf: 8 + 2 * R(), path: line });
      S.nz(m, t, 0.8 * n, 0.08, { k: 'pink', f: 1500 * r, q: 0.8, a: 0.2 });
    },
  ],
  sniff: [
    -33,
    0.03,
    (S, d, t, r, R) => {
      for (const q of [0, 0.17, 0.31, 0.55]) S.nz(d, t + q, 0.1 + 0.03 * R(), 0.4, { f: (1700 + 500 * R()) * r, to: 3300 * r, q: 1.2, a: 0.045 });
    },
  ],
  tag: [
    -37,
    0.03,
    (S, d, t, r, R) => {
      for (const q of [0, 0.06, 0.13]) S.knock(d, t + q, 'steel', (3300 + 600 * R()) * r, 0.3, { cut: 0.05 });
    },
  ],
  claws: [
    -39,
    0.03,
    (S, d, t, r, R) => {
      for (const q of [0, 0.018, 0.13, 0.151]) S.knock(d, t + q, 'plastic', (1800 + 700 * R()) * r, 0.5);
    },
  ],
  /* first the ears, then everything behind them */
  shake: [
    -27,
    0.05,
    (S, d, t, r, R) => {
      for (let i = 0; i < 13; i++) {
        const q = t + i * 0.078;
        S.knock(d, q, 'soft', (210 + 40 * (i % 2)) * r, 0.5 * Math.sin((Math.PI * (i + 1)) / 14) + 0.1);
        if (i % 2) S.knock(d, q + 0.02, 'steel', (3200 + 600 * R()) * r, 0.12, { cut: 0.03 });
      }
      S.nz(d, t, 1.05, 0.2, { k: 'pink', f: 1000 * r, q: 0.6, a: 0.3 });
    },
  ],
  growl: [
    -26,
    0.12,
    (S, d, t, r) => {
      const m = throat(
        S,
        d,
        [
          [340 * r, 3, 1.2],
          [880 * r, 4, 0.8],
          [2000 * r, 4, 0.4],
        ],
        0.1,
      );
      S.osc(m, t, 76 * r, 1.3, 0.5, { w: 'sawtooth', a: 0.25, hold: true, vib: 90, vf: 25, to: 92 * r });
      S.spikes(m, t, 1.3, 36, (u) => 1.5 * Math.sin(Math.PI * u), { k: 'pink', f: 420 * r, q: 0.9, ms: 14, even: true });
    },
  ],
  howl: [
    -23,
    0.7,
    (S, d, t, r, R) => {
      const line = alive(
          [
            [0, 0.5],
            [0.55, 0.97],
            [1.2, 1],
            [2, 1.04],
            [2.9, 0.55],
          ],
          R,
        ),
        at = (f: number) => line.map(([q, x]) => [q, f * r * x]);
      const m = throat(
        S,
        d,
        [
          [460 * r, 2, 1],
          [950 * r, 3, 0.6],
        ],
        0.35,
      );
      S.osc(m, t, 270 * r, 2.9, 0.3, { w: 'triangle', a: 0.2, hold: true, vib: 14, vf: 5, path: at(525) });
      S.osc(m, t, 540 * r, 2.9, 0.06, { a: 0.3, hold: true, path: at(1050) });
    },
  ],
  /* long and lonely, and sometimes he laughs about it */
  loon: [
    -22,
    0.9,
    (S, d, t, r, R) => {
      const f = 610 * r,
        between = (a: number, b: number) => a + (b - a) * R(),
        /* one voice, with a little of its octave and a little breath. `up` is how the loudness goes with it */
        call = (q: number, v: number, up: number[][], line: number[][], step?: number) => {
          const l = line[line.length - 1][0],
            g = S.gain(d, 0),
            tune = alive(line, R, step);
          g.gain.setValueAtTime(0, t + q);
          for (const [a, x] of up) g.gain.linearRampToValueAtTime(v * x, t + q + a);
          g.gain.linearRampToValueAtTime(0, t + q + l);
          const at = (k: number) => tune.map(([a, x]) => [a, f * k * x]);
          S.osc(g, t + q, f * line[0][1], l, 0.24, { a: 0.02, hold: true, path: at(1) });
          S.osc(g, t + q, f * 2 * line[0][1], l, 0.05, { a: 0.05, hold: true, path: at(2) });
          S.nz(g, t + q, l, 0.05, { k: 'pink', f: f * 1.5, q: 3, a: 0.05, hold: true });
        },
        wail = (q: number, v: number, k: number) => {
          const n = between(0.92, 1.1);
          call(
            q,
            v,
            [
              [0.12 * n, 0.45],
              [0.55 * n, 1],
              [1.35 * n, 0.85],
              [1.7 * n, 0.4],
            ],
            [
              [0, 0.95 * k],
              [0.3 * n, 1.01 * k],
              [0.58 * n, 1.6 * k],
              [1.3 * n, 1.67 * k],
              [1.62 * n, 1.25 * k],
              [2 * n, 1.14 * k],
            ],
          );
        };
      wail(0, 1, 1);
      if (R() < 0.45) {
        /* it laughs. Nobody has ever found out about what */
        const n = 9 + Math.floor(R() * 4),
          line: number[][] = [],
          up: number[][] = [];
        for (let i = 0; i < n; i++) {
          line.push([i * 0.105, 1.5 + 0.1 * Math.sin(i)], [i * 0.105 + 0.052, 2.02 - 0.014 * i]);
          up.push([i * 0.105 + 0.02, 0.45], [i * 0.105 + 0.06, 0.9 - 0.05 * i]);
        }
        line.push([n * 0.105 + 0.1, 1.4]);
        call(2.2, 1, up, line, 0.013);
      } else wail(between(2.3, 2.9), 0.32, between(1.03, 1.09));
    },
  ],
  gull: [
    -26,
    0.4,
    (S, d, t, r, R) => {
      const m = throat(
          S,
          d,
          [
            [1500 * r, 3, 1],
            [2900 * r, 3, 0.8],
          ],
          0.12,
        ),
        /* its voice breaks upwards, stays there for as long as it feels like it, and falls */
        cry = (q: number, l: number, v: number, k: number) => {
          const line = alive(
            [
              [0, 0.58],
              [l * 0.14, 0.66],
              [l * 0.27, 1],
              [l * 0.6, 0.94],
              [l, 0.63],
            ],
            R,
            0.014,
            0.008,
          ).map(([a, x]) => [a, 1330 * r * k * x]);
          S.osc(m, t + q, line[0][1], l, 0.3 * v, { w: 'sawtooth', a: 0.03, hold: true, vib: 45, vf: 58, path: line });
          S.nz(m, t + q, l * 0.9, 0.12 * v, { k: 'pink', f: 2300 * r, q: 0.7, a: 0.04, hold: true });
        },
        n = 2 + Math.floor(R() * 3);
      cry(0, 0.5 + 0.2 * R(), 1, 1);
      let q = 0.78;
      for (let i = 0; i < n; i++) {
        const l = 0.3 - 0.02 * i + 0.05 * R();
        cry(q, l, 0.85 - 0.12 * i, 1.03 - 0.025 * i + 0.02 * R());
        q += l + 0.03 + 0.05 * R();
      }
    },
  ],
  crow: [
    -26,
    0.35,
    (S, d, t, r, R) => {
      const m = throat(
        S,
        d,
        [
          [1150 * r, 3, 1.1],
          [1750 * r, 4, 0.8],
          [3100 * r, 4, 0.4],
        ],
        0.08,
      );
      for (let i = 0; i < (R() < 0.5 ? 2 : 3); i++) {
        S.osc(m, t + i * 0.44, 470 * r, 0.27, 0.4, { w: 'sawtooth', a: 0.03, hold: true, vib: 150, vf: 61, to: 390 * r });
        S.nz(m, t + i * 0.44, 0.26, 0.4, { k: 'pink', f: 1500 * r, q: 0.8, a: 0.03, hold: true });
      }
    },
  ],
  owl: [
    -27,
    0.7,
    (S, d, t, r) => {
      for (const [q, l, v, k] of [
        [0, 0.34, 0.8, 1],
        [0.62, 0.14, 0.6, 1.03],
        [0.82, 0.16, 0.7, 1.03],
        [1.24, 0.36, 0.9, 1],
        [1.86, 0.5, 0.8, 0.97],
      ]) {
        S.osc(d, t + q, 318 * k * r, l, 0.24 * v, {
          a: 0.05,
          hold: true,
          path: [
            [l * 0.4, 336 * k * r],
            [l, 312 * k * r],
          ],
        });
        S.osc(d, t + q, 636 * k * r, l, 0.05 * v, { a: 0.06, hold: true });
        S.nz(d, t + q, l, 0.04 * v, { k: 'pink', f: 620 * r, q: 2, a: 0.05, hold: true });
      }
    },
  ],
  geese: [
    -27,
    0.7,
    (S, d, t, r, R) => {
      const m = throat(
        S,
        d,
        [
          [850 * r, 3, 1],
          [1700 * r, 3, 0.8],
        ],
        0.1,
      );
      /* five of them, each with a voice of its own, and none of them listens */
      const who = [430, 470, 560, 395, 610];
      for (let i = 0; i < 15; i++) {
        const f = who[i % 5] * (0.98 + 0.04 * R()) * r,
          l = 0.15 + 0.09 * R(),
          line = alive(
            [
              [0, 0.98],
              [l * 0.25, 1.02],
              [l * 0.42, 1.42],
              [l * 0.7, 1.38],
              [l, 1.12],
            ],
            R,
            0.012,
            0.01,
          ).map(([a, x]) => [a, f * x]);
        S.osc(m, t + R() * 3, line[0][1], l, (i % 5 === 3 ? 0.08 : 0.12) + 0.2 * R(), { w: 'sawtooth', a: 0.02, hold: true, path: line });
      }
    },
    false,
    3.4,
  ],
  fish: [
    -30,
    0.4,
    (S, d, t, r) => {
      S.nz(d, t, 0.13, 0.3, { k: 'pink', f: 1600 * r, q: 0.6, a: 0.02 });
      S.nz(d, t + 0.52, 0.3, 0.5, { k: 'pink', f: 1200 * r, to: 500 * r, q: 0.6, a: 0.005 });
      S.knock(d, t + 0.52, 'soft', 180 * r, 0.6);
      for (const q of [0.6, 0.7, 0.78]) S.bub(d, t + q, 420 * r, 0.16, 0.08);
    },
  ],
  cat: [
    -28,
    0.1,
    (S, d, t, r, R) => {
      const c = S.c!,
        g = S.gain(d, 1.3),
        a = S.filt(g, 'bandpass', 700 * r, 3),
        b = S.filt(g, 'bandpass', 1900 * r, 4),
        i = c.createGain();
      i.connect(a);
      i.connect(b);
      a.frequency.linearRampToValueAtTime(1150 * r, t + 0.3);
      a.frequency.linearRampToValueAtTime(560 * r, t + 0.75);
      b.frequency.linearRampToValueAtTime(2500 * r, t + 0.25);
      b.frequency.linearRampToValueAtTime(1100 * r, t + 0.75);
      const line = alive(
        [
          [0, 0.7],
          [0.2, 0.97],
          [0.36, 1],
          [0.55, 0.88],
          [0.75, 0.62],
        ],
        R,
        0.02,
        0.008,
      ).map(([q, x]) => [q, 750 * r * x]);
      S.osc(i, t, line[0][1], 0.75, 0.4, { w: 'sawtooth', a: 0.07, hold: true, vib: 12, vf: 7, path: line });
      S.nz(i, t, 0.7, 0.05, { k: 'pink', f: 2000, q: 0.6, a: 0.1 });
    },
  ],
  mouse: [
    -38,
    0.05,
    (S, d, t, r, R) => {
      S.spikes(d, t, 0.5, 26, 0.3, { f: 3300 * r, q: 1.2, ms: 3, even: true });
      for (const q of [0.16, 0.24, 0.6]) S.osc(d, t + q, (3600 + 600 * R()) * r, 0.05, 0.07, { to: 4700 * r, a: 0.01 });
      S.spikes(d, t + 0.7, 0.35, 18, 0.24, { f: 3500 * r, q: 1.2, ms: 3, even: true });
    },
  ],
  fly: [
    -33,
    0.03,
    (S, d, t, r) => {
      const m = throat(S, d, [
        [620 * r, 1.5, 1],
        [1500 * r, 2, 0.6],
      ]);
      S.osc(m, t, 205 * r, 1.7, 0.2, {
        w: 'sawtooth',
        a: 0.5,
        hold: true,
        vib: 30,
        vf: 11,
        path: [
          [0.8, 218 * r],
          [1.1, 193 * r],
          [1.7, 188 * r],
        ],
      });
      S.knock(d, t + 1.72, 'glass', 2000 * r, 0.1, { cut: 0.02 });
    },
  ],
  moth: [
    -41,
    0.02,
    (S, d, t, r) => {
      S.spikes(d, t, 0.42, 17, (u) => 0.9 * (1 - 0.6 * u), { k: 'pink', f: 1100 * r, q: 0.9, ms: 8, even: true });
      S.knock(d, t + 0.13, 'glass', 2350 * r, 0.2, { cut: 0.015 });
      S.knock(d, t + 0.3, 'glass', 2500 * r, 0.12, { cut: 0.015 });
    },
  ],

  // ---- weather
  /* r 1 is behind the hill, 2 is over the house */
  thunder: [
    -19,
    0.9,
    (S, d, t, r, R) => {
      if (r > 1.4) S.spikes(d, t, 0.5, 26, (u) => 1.4 * (1 - u), { f: 1500, q: 0.5, ms: 22 });
      S.nz(d, t, 5, 1.1, { k: 'brown', ty: 'lowpass', f: 210 * r, to: 90, q: 0.6, a: 0.12 / r });
      S.spikes(d, t, 3.8, 24, (u) => 2 * Math.pow(1 - u, 1.4), { k: 'brown', ty: 'lowpass', f: 300 * r, to: 150, q: 0.7, ms: 190 });
      S.spikes(d, t + 0.05, 3, 17, (u) => 0.7 * Math.pow(1 - u, 1.6) * (0.5 + R()), { k: 'pink', f: 640 * r, to: 330, q: 0.6, ms: 120 });
    },
    true,
  ],
  gust: [
    -28,
    0.3,
    (S, d, t, r) => {
      S.nz(d, t, 3.2, 0.5, {
        k: 'pink',
        f: 330 * r,
        q: 0.7,
        a: 1.2,
        path: [
          [1.3, 900 * r],
          [3.2, 380 * r],
        ],
      });
      S.nz(d, t + 0.4, 2.6, 0.09, { f: 2600 * r, q: 0.5, a: 1 });
      S.nz(d, t + 0.2, 2.8, 0.2, {
        k: 'pink',
        f: 700 * r,
        q: 9,
        a: 1.1,
        path: [
          [1.2, 1350 * r],
          [2.8, 820 * r],
        ],
      });
    },
  ],
  branch: [
    -27,
    0.3,
    (S, d, t, r) => {
      S.knock(d, t, 'wood', 820 * r, 1);
      S.spikes(d, t, 0.13, 10, (u) => 1.3 * (1 - u), { f: 2100 * r, q: 0.8, ms: 6 });
      S.spikes(d, t + 0.16, 0.3, 12, 0.24, { f: 3600, q: 0.7, ms: 6 });
    },
  ],
  acorn: [-33, 0.12, (S, d, t, r) => run(4, 0.24, 0.6).forEach((q, i) => S.knock(d, t + q, 'wood', (720 + 40 * i) * r, 0.8 / (1 + i)))],
  whoosh: [
    -28,
    0.2,
    (S, d, t, r) =>
      S.nz(d, t, 0.75, 0.6, {
        k: 'pink',
        f: 330 * r,
        q: 0.8,
        a: 0.3,
        path: [
          [0.34, 1500 * r],
          [0.75, 420 * r],
        ],
      }),
  ],

  // ---- the harbor
  swing: [
    -31,
    0.12,
    (S, d, t, r) => {
      S.rub(
        d,
        t,
        [
          [0, 330 * r],
          [0.24, 470 * r],
          [0.5, 300 * r],
        ],
        0.1,
        {
          body: [
            [1150 * r, 8, 1],
            [2300 * r, 8, 0.6],
          ],
          a: 0.1,
        },
      );
      S.knock(d, t + 0.52, 'steel', 1400 * r, 0.16, { cut: 0.06 });
    },
  ],
  /* the rope against the pole: it is Sunday, and the wind has nothing else to do */
  flagrope: [
    -28,
    0.35,
    (S, d, t, r, R) => {
      for (const q of [0, 0.17 + 0.05 * R(), 0.62 + 0.1 * R(), 0.76 + 0.1 * R()]) {
        S.knock(d, t + q, 'iron', (520 + 6 * R()) * r, 0.24 + 0.3 * R());
        S.knock(d, t + q, 'card', 420 * r, 0.3);
      }
    },
  ],
  signchain: [
    -32,
    0.2,
    (S, d, t, r, R) => {
      S.rub(
        d,
        t,
        [
          [0, 30 * r],
          [0.4, 54 * r],
          [0.8, 34 * r],
        ],
        0.16,
        {
          body: [
            [690 * r, 9, 1],
            [1500 * r, 9, 0.7],
          ],
          jit: 0.2,
        },
      );
      for (let i = 0; i < 4; i++) S.knock(d, t + 0.3 + R() * 0.8, 'steel', (1700 + 900 * R()) * r, 0.18, { cut: 0.05 });
    },
  ],
  /* the pier has been thinking about it since 1931 */
  pier: [
    -27,
    0.25,
    (S, d, t, r) => {
      S.rub(
        d,
        t,
        [
          [0, 17 * r],
          [0.5, 30 * r],
          [1, 21 * r],
          [1.5, 38 * r],
        ],
        0.4,
        {
          body: [
            [180 * r, 6, 1],
            [430 * r, 7, 1],
            [980 * r, 7, 0.5],
          ],
          jit: 0.22,
          dip: 0.36,
        },
      );
      S.nz(d, t + 0.7, 0.9, 0.24, { k: 'pink', ty: 'lowpass', f: 760 * r, to: 330 * r, q: 0.6, a: 0.12 });
      for (const q of [0.95, 1.1, 1.22]) S.bub(d, t + q, 330 * r, 0.14, 0.09);
      S.knock(d, t + 1.52, 'hollow', 130 * r, 0.4);
    },
  ],
  hulls: [
    -28,
    0.2,
    (S, d, t, r) => {
      S.knock(d, t, 'hollow', 98 * r, 1);
      S.rub(
        d,
        t + 0.08,
        [
          [0, 48 * r],
          [0.3, 72 * r],
          [0.7, 44 * r],
        ],
        0.2,
        {
          body: [
            [290 * r, 5, 1],
            [720 * r, 6, 0.6],
          ],
          jit: 0.18,
        },
      );
      S.knock(d, t + 0.92, 'hollow', 118 * r, 0.5);
      S.nz(d, t + 0.3, 0.7, 0.16, { k: 'pink', f: 640 * r, q: 0.6, a: 0.2 });
    },
  ],
  rowlock: [
    -29,
    0.12,
    (S, d, t, r) => {
      S.knock(d, t, 'iron', 420 * r, 0.24, { cut: 0.05 });
      S.knock(d, t, 'wood', 260 * r, 0.7);
      S.rub(
        d,
        t + 0.05,
        [
          [0, 44 * r],
          [0.4, 74 * r],
        ],
        0.14,
        {
          body: [
            [480 * r, 6, 1],
            [1100 * r, 6, 0.6],
          ],
        },
      );
      S.nz(d, t + 0.16, 0.8, 0.3, { k: 'pink', f: 560 * r, to: 1100 * r, q: 0.7, a: 0.16 });
      for (const q of [0.95, 1.08, 1.26]) S.bub(d, t + q, 760 * r, 0.12, 0.05);
    },
  ],
  anchor: [
    -23,
    0.25,
    (S, d, t, r, R) => {
      S.spikes(d, t, 1.1, 58, 0.9, { f: 1500 * r, q: 1.6, ms: 9, even: true });
      for (let i = 0; i < 9; i++) S.knock(d, t + 0.05 + i * 0.12, 'iron', (620 + 200 * R()) * r, 0.24, { cut: 0.05 });
      S.nz(d, t + 0.4, 0.7, 0.7, { k: 'pink', f: 1200 * r, to: 420 * r, q: 0.5, a: 0.01 });
      S.knock(d, t + 0.4, 'soft', 90 * r, 1);
    },
  ],
  buoy: [
    -27,
    0.6,
    (S, d, t, r) => {
      for (const [q, v] of [
        [0, 1],
        [0.92, 0.5],
        [2.1, 0.7],
      ]) {
        S.knock(d, t + q, 'iron', 520 * r, 0.6 * v);
        S.knock(d, t + q, 'brass', 610 * r, 0.24 * v);
      }
      S.nz(d, t, 2.6, 0.12, { k: 'pink', f: 420, q: 0.6, a: 0.8 });
    },
    false,
    3.8,
  ],
  awning: [
    -30,
    0.12,
    (S, d, t, r) => {
      for (const [q, v] of [
        [0, 1],
        [0.13, 0.7],
        [0.4, 0.8],
      ])
        S.nz(d, t + q, 0.14, 0.7 * v, { k: 'pink', f: 760 * r, to: 300 * r, q: 0.7, a: 0.012 });
      S.rub(
        d,
        t + 0.1,
        [
          [0, 38 * r],
          [0.4, 60 * r],
        ],
        0.1,
        { body: [[760 * r, 8, 1]] },
      );
    },
  ],

  // ---- under water
  swish: [
    -30,
    0.4,
    (S, d, t, r, R) => {
      S.nz(d, t, 0.8, 0.7, { k: 'pink', ty: 'lowpass', f: 320 * r, to: 760 * r, q: 0.8, a: 0.3 });
      for (let i = 0; i < 6; i++) S.bub(d, t + 0.2 + 0.7 * R(), (330 + 420 * R()) * r, 0.12, 0.08);
    },
  ],
  /* somebody rows over your head and does not know it */
  hull: [
    -25,
    0.8,
    (S, d, t, r) => {
      S.nz(d, t, 4.4, 0.9, {
        k: 'brown',
        ty: 'lowpass',
        f: 260 * r,
        q: 0.8,
        a: 1.7,
        path: [
          [2.1, 420 * r],
          [4.4, 200 * r],
        ],
      });
      S.nz(d, t, 4.4, 0.24, { k: 'pink', f: 520 * r, q: 1, a: 1.9 });
      for (const q of [0.7, 2.1, 3.5]) {
        S.knock(d, t + q, 'hollow', 84 * r, 0.5);
        S.nz(d, t + q + 0.2, 0.7, 0.3, { k: 'pink', f: 640 * r, to: 330 * r, q: 0.8, a: 0.2 });
      }
    },
  ],
  regulator: [
    -28,
    0.12,
    (S, d, t, r, R) => {
      S.nz(d, t, 1, 0.4, { f: 1500 * r, to: 2100 * r, q: 1.6, a: 0.1, hold: true });
      S.nz(d, t, 1, 0.24, { f: 480 * r, q: 2, a: 0.1, hold: true });
      S.knock(d, t + 1.05, 'plastic', 700 * r, 0.4);
      for (const q of run(17, 0.05, 1.05)) S.bub(d, t + 1.3 + q, (190 + 260 * R()) * r, 0.24, 0.1);
      S.nz(d, t + 1.3, 1.2, 0.3, { k: 'pink', f: 560 * r, q: 0.8, a: 0.06 });
    },
  ],
};
