// The things that go on. A line says how long a round is and how loud the thing is at v 1; the function weaves it (see loom.ts).
// The first block is older than the level plan: scenes call these with numbers that were tuned by ear, so their v 1 stays as loud as it was,
// and `near` says what w.sound() has to multiply by. In all the others v 1 is standing right beside the thing.
import { BELLS, hz } from './syn';
import type { Loom, Recipe } from './loom';

/** an engine that is only a row of small explosions: `f` of them a second, `n` of them until it comes round again */
const motor = (S: Loom, f: number, v: number, dull: number, o: { miss?: number; n?: number } = {}) => {
  const lp = S.filt(S.gain(S.out, v), 'lowpass', dull, 0.8),
    n = o.n ?? 8,
    a = S.tone('sawtooth', f, 0.5, [f / n, 0.35], lp),
    b = S.tone('square', f / 2, 0.24, [f / n, 0.4], lp),
    c = S.hiss('brown', 'lowpass', dull * 0.9, 0.7, 1.5, [f, 0.6], lp);
  void [a, b, c];
  return lp;
};
/** 60 hertz and everything above it, as iron sings it */
const mains = (S: Loom, v: number, h: number[], f = 60, sway: [number, number] | null = null) =>
  h.forEach((a, i) => a && S.tone('sine', f * (i + 1), v * a, sway));
/** a talk in the next room: n people, none of them can be understood */
const talk = (S: Loom, n: number, v: number, dull: number, o: { lo?: number; hi?: number; busy?: number; rate?: number } = {}) => {
  const lp = S.filt(S.gain(S.out, 1), 'lowpass', dull, 0.5);
  for (let i = 0; i < n; i++) {
    const lo = o.lo ?? 105,
      hi = o.hi ?? 235;
    S.talker(lp, lo * Math.pow(hi / lo, (i + S.rand()) / n), v * S.rand(0.4, 1), o.busy ?? 0.55, { rate: (o.rate ?? 4.4) * S.rand(0.85, 1.2) });
  }
};
/** drops: `n` a round */
const drops = (S: Loom, n: number, lo: number, hi: number, v: number, dur = 0.06) => {
  for (const _ of dropping(S, n, lo, hi, v, dur));
};
/** the same for hundreds of them, with breath in between */
const dropping = (S: Loom, n: number, lo: number, hi: number, v: number, dur = 0.06) =>
  S.many(n, (t) => {
    const u = S.rand();
    S.bub(S.out, t, lo * Math.pow(hi / lo, u), v * (0.2 + 0.8 * Math.pow(S.rand(), 2)), dur * (1.4 - u));
  });

/** a stiff card against `n` spokes a round, eighteen to a turn; the bent one hits it lower and harder, and the one after it hardly at all */
const flaps = (S: Loom, n: number, v = 1) =>
  S.even(n, 0.07, (t, i) => {
    const q = i % 18,
      k = v * (q === 7 ? 1.5 : q === 8 ? 0.3 : 0.86 + 0.28 * S.rand()),
      f = q === 7 ? 0.68 : 0.97 + 0.06 * S.rand();
    S.knock(S.out, t, 'card', 420 * f, 0.5 * k);
    S.nz(S.out, t, 0.011, 0.3 * k, { f: 3000 * f, q: 1.1 });
    if (q === 7) S.knock(S.out, t + 0.004, 'wood', 640, 0.16 * v);
  });

export const LOOPS: Record<string, Recipe> = {
  // ---- these keep the loudness they had
  wind: {
    L: 12,
    lv: -15.2,
    sr: 24000,
    f: (S) => {
      const a = S.hiss('pink', 'bandpass', 420, 0.8, 0.5),
        b = S.hiss('pink', 'bandpass', 900, 2.5, 0.13),
        c = S.hiss('pink', 'bandpass', 1500, 9, 0.05);
      S.wander(a.g.gain, 0.12, 0.8, 9);
      S.wander(b.g.gain, 0.02, 0.3, 11);
      S.wander(c.g.gain, 0, 0.14, 10);
      S.wander(b.b.frequency, 700, 1250, 8);
      S.wander(c.b.frequency, 1100, 2100, 9);
    },
  },
  /* a lake, not an ocean: it breathes in, it falls over its own feet, it draws back over the stones */
  waves: {
    L: 15,
    lv: -10,
    f: (S) => {
      S.hiss('pink', 'lowpass', 420, 0.3, 0.16);
      S.each([0.6, 4.1, 7.9, 11.4], (t, i) => {
        const v = [1, 0.62, 0.86, 0.5][i];
        S.nz(S.out, t, 2.5, 0.5 * v, { k: 'pink', ty: 'lowpass', f: 260, to: 640, q: 0.3, a: 1.5 });
        S.nz(S.out, t + 1.35, 1.5, 0.12 * v, { ty: 'bandpass', f: 2300, to: 1100, q: 0.5, a: 0.25 });
        S.nz(S.out, t + 1.9, 2.3, 0.045 * v, { ty: 'highpass', f: 3000, q: 0.4, a: 0.7 });
        S.spikes(S.out, t + 2, 1.9, 40, (u) => 0.2 * v * (1 - u), { f: 2400, q: 1.2, ms: 9 });
        for (let k = 0; k < 5; k++) S.bub(S.out, t + 1.5 + S.rand() * 1.4, S.rand(260, 700), 0.05 * v, 0.08);
      });
    },
  },
  /* three of them near, a field of them behind. Each has its own idea of how fast a night goes */
  crickets: {
    L: 9,
    lv: -28.7,
    f: (S) => {
      for (const [f, n, v, k] of [
        [4180, 21, 0.02, 3],
        [4520, 26, 0.014, 4],
        [4850, 17, 0.009, 3],
      ])
        S.even(n, 0.16, (t) => {
          for (let i = 0; i < k; i++) S.osc(S.out, t + i * 0.034, f * (1 - i * 0.004), 0.021, v * (0.6 + 0.4 * S.rand()), { a: 0.006 });
        });
      const g = S.hiss('white', 'bandpass', 4300, 14, 0.03, [41, 0.8]);
      S.wander(g.g.gain, 0.015, 0.045, 7);
      S.tone('sine', 2960, 0.0022, [44, 0.95]);
    },
  },
  leaves: {
    L: 12,
    lv: -30.4,
    f: (S) => {
      const a = S.hiss('white', 'highpass', 3200, 0.3, 0.03),
        b = S.hiss('white', 'bandpass', 1900, 0.7, 0.02);
      S.wander(a.g.gain, 0.002, 0.075, 12);
      S.wander(b.g.gain, 0.001, 0.04, 10);
      for (let i = 0; i < 3; i++) S.each(1, (t) => S.spikes(S.out, t, 1.1, 14, 0.13, { f: 3800, q: 0.8, ms: 7 }));
    },
  },
  fridge: {
    L: 3,
    lv: -20.8,
    near: 0.13,
    sr: 24000,
    f: (S) => {
      mains(S, 0.1, [1, 0.62, 0.16, 0.2, 0.05, 0.09, 0, 0.06]);
      S.hiss('pink', 'bandpass', 520, 3, 0.05, [0.67, 0.25]);
      S.tone('triangle', 1021, 0.0022, [7, 0.5]);
      S.even(6, 0.5, (t) => S.knock(S.out, t, 'tin', 900, 0.012));
    },
  },
  tube: {
    L: 3,
    lv: -35.7,
    f: (S) => {
      S.tone('sawtooth', 120, 0.012, [3, 0.12]);
      S.tone('sine', 240, 0.02);
      S.tone('sine', 1920, 0.0016, [5, 0.6]);
      S.hiss('white', 'bandpass', 6000, 3, 0.006, [120, 0.7]);
    },
  },
  static: {
    L: 6,
    lv: -20.1,
    f: (S) => {
      const a = S.hiss('white', 'bandpass', 2300, 0.35, 0.28);
      S.wander(a.g.gain, 0.18, 0.34, 24);
      S.hiss('white', 'highpass', 5000, 0.3, 0.05, [3.1, 0.9]);
      S.each(9, (t) => S.nz(S.out, t, S.rand(0.02, 0.09), 0.5, { f: S.rand(900, 4000), q: 1.4 }));
      S.tone('sine', 1370, 0.006, [0.5, 1]);
    },
  },
  carrier: { L: 1, lv: -18.7, sr: 24000, f: (S) => void S.tone('sine', 1000, 0.12) },
  /* the drowned town: a bell that never stopped, slowed down until it became the water */
  deep: {
    L: 18,
    lv: -4.9,
    near: 0.05,
    sr: 24000,
    f: (S) => {
      S.tone('sine', 41, 0.4, [0.07, 0.5]);
      S.tone('sine', 61.7, 0.24, [0.11, 0.6]);
      S.hiss('brown', 'lowpass', 190, 0.6, 0.8, [0.06, 0.4]);
      for (const [f, v, h] of [
        [220, 0.05, 0.06],
        [329.6, 0.036, 0.11],
        [440.5, 0.022, 0.17],
        [523.2, 0.018, 0.22],
        [659.3, 0.008, 0.06],
      ])
        S.tone('sine', f, v, [h, 0.95]);
      const a = S.hiss('pink', 'bandpass', 640, 4, 0.12);
      S.wander(a.g.gain, 0.02, 0.2, 9);
      S.wander(a.b.frequency, 380, 900, 8);
      drops(S, 14, 160, 480, 0.05, 0.16);
    },
  },
  turbine: {
    L: 6,
    lv: -13.4,
    near: 0.09,
    sr: 24000,
    f: (S) => {
      S.tone('sawtooth', 58, 0.07);
      S.tone('sawtooth', 58.67, 0.07);
      S.tone('sine', 116, 0.14, [0.33, 0.2]);
      S.tone('triangle', 696, 0.018, [1.5, 0.4]);
      S.tone('sine', 1044, 0.008, [0.5, 0.6]);
      S.hiss('brown', 'lowpass', 340, 0.5, 0.9);
      S.hiss('pink', 'bandpass', 1500, 1.2, 0.07, [9.67, 0.25]);
    },
  },
  engine: {
    L: 3,
    lv: -12,
    near: 0.12,
    sr: 32000,
    f: (S) => {
      motor(S, 44, 0.32, 620);
      S.hiss('pink', 'bandpass', 900, 0.9, 0.1, [22, 0.7]);
      S.spikes(S.out, 0, 6, 132, 0.12, { f: 2600, q: 2.2, ms: 4, even: true });
    },
  },
  crowd: {
    L: 12,
    lv: -17,
    near: 0.2,
    sr: 32000,
    f: (S) => (talk(S, 13, 0.16, 4200, { busy: 0.62, lo: 100, hi: 270 }), void S.hiss('pink', 'bandpass', 620, 0.8, 0.12, [0.33, 0.3])),
  },
  siren: {
    L: 5,
    lv: -20.8,
    near: 0.4,
    sr: 32000,
    f: (S) => {
      for (const [k, v] of [
        [1, 0.06],
        [2.01, 0.03],
      ]) {
        const { o } = S.tone('sawtooth', 610 * k, v);
        o.frequency.setValueAtTime(610 * k, 0);
        for (let q = 0; q < 2; q++)
          (o.frequency.exponentialRampToValueAtTime(1380 * k, q * 5 + 1.9), o.frequency.exponentialRampToValueAtTime(610 * k, q * 5 + 5));
      }
    },
  },
  /* a freewheel: sixteen teeth, and the tyre under it */
  freewheel: {
    L: 3,
    lv: -31,
    f: (S) => {
      S.even(54, 0.06, (t, i) => S.knock(S.out, t, 'steel', i % 3 ? 3100 : 2700, 0.05, { cut: 0.012 }));
      S.hiss('pink', 'bandpass', 700, 0.8, 0.08);
    },
  },
  fire: {
    L: 9,
    lv: -24.5,
    near: 0.55,
    f: (S) => {
      const a = S.hiss('pink', 'bandpass', 480, 0.5, 0.2);
      S.wander(a.g.gain, 0.08, 0.3, 40);
      S.hiss('brown', 'lowpass', 150, 0.5, 0.3, [7, 0.5]);
      S.each(46, (t) =>
        S.spikes(S.out, t, 0.07, 1 + Math.floor(S.rand() * 4), 0.8 * Math.pow(S.rand(), 2), { f: S.rand(1200, 5200), q: 1.4, ms: 3 }),
      );
      S.each(3, (t) => S.knock(S.out, t, 'wood', S.rand(240, 420), 0.25));
    },
  },
  hum: { L: 1, lv: -17.8, near: 0.16, sr: 24000, f: (S) => mains(S, 0.16, [1, 0.22, 0.3, 0.1, 0.08, 0.05]) },
  /* the wrong one. A real lamp sings at 120 hertz, this one three hertz above it, and it is not quite glass that sings */
  lamp: {
    L: 6,
    lv: -24.3,
    near: 0.4,
    f: (S) => {
      S.tone('sawtooth', 123, 0.013, [13, 0.3]);
      S.tone('sine', 246, 0.05, [5, 0.3]);
      S.tone('sine', 369.2, 0.03, [0.33, 0.7]);
      S.tone('sine', 1231, 0.0085, [0.17, 0.95]);
      S.tone('sine', 1238, 0.0065, [0.5, 0.9]);
      S.hiss('pink', 'bandpass', 1230, 24, 0.09, [0.33, 0.8]);
    },
  },
  /* it runs: a wet finger on the edge of a glass, and somebody who does not mean it kindly */
  lampglass: {
    L: 6,
    lv: -27,
    f: (S) => {
      const g = S.gain(S.out, 1);
      S.wander(g.gain, 0.5, 1, 26);
      for (const [f, v, s] of [
        [616, 0.1, 5.5],
        [623, 0.085, 3.2],
        [924, 0.045, 7.1],
        [1236, 0.06, 6.3],
        [1247, 0.05, 4.7],
        [1860, 0.02, 9],
      ])
        S.tone('sine', f, v, [s, 0.35], g);
      S.hiss('white', 'bandpass', 1240, 26, 0.32, [11, 0.7], g);
      S.hiss('white', 'bandpass', 3400, 7, 0.018, [11, 0.9], g);
    },
  },
  /* a drinking glass that has heard its own note: C two octaves above the middle, one above Wren's. Two tones close together, because no glass is quite round */
  glassring: {
    L: 5,
    lv: -25,
    f: (S) => {
      S.tone('sine', 1046.5, 0.1, [0.8, 0.12]);
      S.tone('sine', 1049.1, 0.055);
      S.tone('sine', 2460, 0.012, [2.6, 0.5]);
      S.tone('sine', 4312, 0.004, [2.6, 0.7]);
    },
  },
  /* and now it walks: its foot chatters on the board, in small fits */
  glasswalk: {
    L: 4,
    lv: -29,
    f: (S) => {
      const at: number[] = [];
      for (let t = 0.05; t < 3.9; t += S.rand(0.022, 0.05) + (S.rand() < 0.07 ? S.rand(0.08, 0.3) : 0)) at.push(t);
      S.each(at, (t, i) => {
        S.knock(S.out, t, 'glass', i % 3 ? 1980 : 1620, S.rand(0.08, 0.3), { cut: 0.02 });
        if (i % 2) S.knock(S.out, t, 'wood', 520, S.rand(0.03, 0.12));
      });
    },
  },
  whir: {
    L: 3,
    lv: -33,
    f: (S) => {
      S.tone('sawtooth', 210, 0.03, [3, 0.1]);
      S.tone('sine', 1260, 0.004);
      S.hiss('white', 'bandpass', 3100, 2, 0.05, [24, 0.6]);
    },
  },
  /* three machines waiting for somebody with a quarter. Each has its own tune and none of them listens to the others */
  arcade: {
    L: 12,
    lv: -32.7,
    near: 1.5,
    f: (S) => {
      const row = [57, 60, 62, 64, 67, 69, 72, 74, 76];
      for (const [n, oct, w, v, len] of [
        [64, 1, 'square', 0.05, 0.1],
        [40, 2, 'square', 0.03, 0.07],
        [27, 0.5, 'triangle', 0.12, 0.22],
      ] as [number, number, OscillatorType, number, number][]) {
        let k = Math.floor(S.rand() * 9);
        S.even(n, 0, (t, i) => {
          k = (k + Math.floor(S.rand() * 5) - 2 + 9) % 9;
          if (i % 8 !== 7) S.osc(S.out, t, hz(row[k]) * oct, len, v, { w, hold: true });
        });
      }
      S.each(5, (t) => S.osc(S.out, t, S.rand(300, 900), 0.3, 0.05, { w: 'sawtooth', to: S.rand(80, 200) }));
      S.each(4, (t) => S.nz(S.out, t, 0.3, 0.09, { f: 1800, to: 400, q: 0.8 }));
    },
  },
  /* the ratchet of a winch under load */
  winch: {
    L: 3,
    lv: -27,
    f: (S) => {
      motor(S, 31, 0.07, 480);
      S.even(15, 0.1, (t) => (S.knock(S.out, t, 'iron', 900, 0.22, { cut: 0.03 }), S.nz(S.out, t, 0.02, 0.2, { f: 1700, q: 2 })));
      S.tone('sawtooth', 187, 0.012, [5, 0.5]);
    },
  },

  // ---- water and weather
  water: {
    L: 6,
    lv: -30,
    f: (S) => {
      S.hiss('white', 'bandpass', 2300, 0.45, 0.16, [2.3, 0.12]);
      S.hiss('pink', 'bandpass', 620, 1.1, 0.12, [5.2, 0.4]);
      drops(S, 90, 280, 900, 0.09, 0.05);
    },
  },
  rain: {
    L: 9,
    lv: -31,
    f: (S) => {
      const a = S.hiss('white', 'highpass', 2100, 0.4, 0.05);
      S.wander(a.g.gain, 0.035, 0.065, 9);
      S.hiss('pink', 'bandpass', 900, 0.5, 0.07);
      S.each(9, (t) => S.spikes(S.out, t, 1.6, 34, 0.4, { f: S.rand(1800, 5200), q: 1.1, ms: 4 }));
      drops(S, 26, 700, 2200, 0.035, 0.04);
    },
  },
  /* on a tin roof: every drop is a small drum */
  rainroof: {
    L: 6,
    lv: -29,
    f: (S) => {
      const t0 = S.gain(S.out, 1),
        bands = [410, 730, 1290, 2350].map((f, i) => S.filt(S.gain(t0, [1.2, 1.3, 0.9, 0.7][i]), 'bandpass', f, 7));
      for (const b of bands) S.hiss('dust', 'highpass', 200, 0.5, 1.6, null, b);
      S.hiss('pink', 'bandpass', 1000, 0.4, 0.05);
      S.each(44, (t) => S.knock(S.out, t, 'tin', S.rand(420, 1100), 0.16 * Math.pow(S.rand(), 2)));
    },
  },
  rainglass: {
    L: 9,
    lv: -33,
    f: (S) => {
      S.hiss('pink', 'bandpass', 1200, 0.4, 0.04);
      S.each(95, (t) => S.knock(S.out, t, 'glass', S.rand(1500, 3400), 0.07 * Math.pow(S.rand(), 2.4), { cut: 0.03 }));
      S.each(70, (t) => S.nz(S.out, t, 0.02, 0.12 * Math.pow(S.rand(), 2), { f: S.rand(2000, 5000), q: 1.2 }));
      drops(S, 14, 500, 1100, 0.03, 0.09);
    },
  },
  /* never quite when you expect the next one */
  drips: {
    L: 18,
    lv: -36,
    f: (S) => {
      S.each([0.9, 4.4, 5.3, 9.7, 12.2, 16.1], (t, i) => {
        const f = [1180, 1490, 960, 1310, 1720, 1050][i];
        S.nz(S.out, t, 0.008, 0.2, { f: 5200, q: 0.8 });
        S.bub(S.out, t + 0.006, f, 0.2, 0.075);
        S.bub(S.out, t + 0.19, f * 0.985, 0.045, 0.07);
        if (i % 2) S.bub(S.out, t + 0.09, f * 0.62, 0.07, 0.06);
      });
    },
  },
  stream: {
    L: 9,
    lv: -30,
    f: function* (S) {
      S.hiss('pink', 'bandpass', 900, 0.6, 0.1, [0.44, 0.2]);
      yield* dropping(S, 420, 260, 1500, 0.1, 0.055);
    },
  },
  fountain: {
    L: 9,
    lv: -30,
    f: function* (S) {
      S.hiss('white', 'bandpass', 3400, 0.4, 0.09, [0.33, 0.15]);
      S.hiss('pink', 'bandpass', 700, 0.7, 0.07);
      yield* dropping(S, 260, 420, 1900, 0.08, 0.045);
    },
  },
  /* the lake against the posts of a pier */
  dockwater: {
    L: 12,
    lv: -31,
    f: (S) => {
      S.hiss('pink', 'lowpass', 380, 0.4, 0.05, [0.25, 0.6]);
      S.each([0.4, 1.7, 3.6, 4.4, 6.5, 8.1, 9, 10.9], (t, i) => {
        const v = 0.35 + 0.65 * S.rand();
        S.nz(S.out, t, 0.5, 0.42 * v, { k: 'pink', ty: 'lowpass', f: 900, to: 330, q: 0.6, a: 0.07 });
        S.knock(S.out, t + 0.05, 'hollow', S.rand(120, 190), 0.12 * v);
        for (let k = 0; k < 4 + (i % 3); k++) S.bub(S.out, t + 0.1 + S.rand() * 0.6, S.rand(240, 760), 0.12 * v, 0.07);
      });
    },
  },
  // ---- what hums
  /* a real one, with moths */
  streetlamp: {
    L: 9,
    lv: -35,
    f: (S) => {
      mains(S, 0.02, [0.7, 0.55, 0.42, 0.3, 0.2, 0.14, 0.1], 120, [0.44, 0.12]);
      S.hiss('white', 'bandpass', 4300, 2, 0.006, [120, 0.8]);
      S.each([1.1, 1.32, 3.9, 5.2, 5.31, 5.5, 8.2], (t) => {
        S.knock(S.out, t, 'glass', S.rand(2100, 2900), 0.05, { cut: 0.02 });
        S.spikes(S.out, t - 0.12, 0.2, 9, 0.12, { f: 1100, q: 1, ms: 6, even: true });
      });
    },
  },
  neon: {
    L: 9,
    lv: -35,
    f: (S) => {
      const g = S.gain(S.out, 1);
      S.wander(g.gain, 0.72, 1, 30);
      S.tone('sawtooth', 120, 0.02, null, S.filt(g, 'highpass', 500, 0.6));
      S.tone('square', 240, 0.006, [120, 0.5], g);
      S.hiss('white', 'bandpass', 5200, 1.4, 0.012, [120, 0.9], g);
      S.each(3, (t) => S.spikes(S.out, t, 0.22, 7, 0.3, { f: 3400, q: 1, ms: 3 }));
    },
  },
  fan: {
    L: 3,
    lv: -34,
    f: (S) => {
      S.hiss('pink', 'lowpass', 760, 0.4, 0.24, [6.7, 0.42]);
      S.hiss('white', 'bandpass', 2600, 0.6, 0.014, [6.7, 0.6]);
      mains(S, 0.014, [0.3, 1, 0, 0.3]);
      S.even(5, 0.05, (t) => S.knock(S.out, t, 'plastic', 700, 0.05));
    },
  },
  soda: {
    L: 9,
    lv: -33,
    f: (S) => {
      mains(S, 0.05, [1, 0.8, 0.2, 0.36, 0.1, 0.14, 0, 0.06]);
      S.hiss('pink', 'bandpass', 700, 2, 0.05, [0.33, 0.3]);
      S.tone('sawtooth', 120, 0.004);
      S.each(3, (t) => (S.knock(S.out, t, 'tin', 620, 0.06), S.knock(S.out, t + 0.05, 'tin', 640, 0.03)));
    },
  },
  slush: {
    L: 6,
    lv: -31,
    f: (S) => {
      mains(S, 0.04, [0.8, 1, 0.3, 0.4, 0.2]);
      S.tone('sawtooth', 338, 0.009, [2, 0.4]);
      S.even(2, 0.1, (t) => {
        S.nz(S.out, t, 1.7, 0.16, { k: 'pink', f: 420, to: 880, q: 1, a: 0.7 });
        S.spikes(S.out, t + 0.3, 1.4, 38, 0.3, { f: 2700, q: 1, ms: 8 });
        S.bub(S.out, t + 1.6, 240, 0.12, 0.12);
      });
    },
  },
  furnace: {
    L: 9,
    lv: -31,
    f: (S) => {
      S.hiss('brown', 'lowpass', 260, 0.5, 0.9, [0.44, 0.15]);
      S.hiss('pink', 'bandpass', 520, 0.6, 0.12, [3.1, 0.2]);
      mains(S, 0.02, [0.5, 1, 0, 0.5]);
      S.each(4, (t) => S.knock(S.out, t, 'tin', S.rand(300, 460), 0.1));
    },
  },
  /* it knocks when the steam comes, and nobody has ever found out for whom */
  radiator: {
    L: 18,
    lv: -34,
    f: (S) => {
      S.hiss('white', 'highpass', 5200, 0.5, 0.008, [0.11, 0.8]);
      S.each([2.2, 2.46, 2.9, 11.4, 11.52, 14.7], (t, i) =>
        S.knock(S.out, t, 'iron', [410, 402, 418, 366, 372, 520][i], [0.3, 0.16, 0.2, 0.28, 0.2, 0.1][i], { cut: 0.16 }),
      );
      S.each(1, (t) => S.nz(S.out, t, 2.2, 0.05, { ty: 'highpass', f: 4200, q: 0.5, a: 0.9 }));
      drops(S, 11, 180, 420, 0.05, 0.1);
    },
  },
  printer: {
    L: 6,
    lv: -29,
    f: (S) => {
      S.each([0.1, 1.05, 2.3, 3.35, 4.7], (t, i) => {
        const d = [0.72, 0.9, 0.6, 1.05, 0.7][i];
        S.spikes(S.out, t, d, Math.round(d * 190), 0.5, { f: 3100, q: 2.5, ms: 1.6, even: true });
        S.osc(S.out, t, 186, d, 0.05, { w: 'square', hold: true });
        S.nz(S.out, t + d + 0.04, 0.13, 0.12, { f: 900, to: 1900, q: 2 });
        S.knock(S.out, t + d + 0.18, 'plastic', 500, 0.2);
      });
      S.hiss('pink', 'bandpass', 420, 1, 0.03);
    },
  },
  // ---- clocks
  clock: {
    L: 2,
    lv: -40,
    f: (S) =>
      S.each(
        [0, 1],
        (t, i) => (
          S.knock(S.out, t, 'wood', i ? 1050 : 1260, 0.2, { cut: 0.02 }),
          S.knock(S.out, t + 0.012, 'brass', i ? 2700 : 3100, 0.05, { cut: 0.02 })
        ),
      ),
  },
  /* forty of them. Nearly */
  clocks: {
    L: 12,
    lv: -33,
    f: function* (S) {
      for (let i = 0; i < 40; i++) {
        const p = [0.2, 0.25, 0.3, 0.4, 0.5, 0.5, 0.6, 0.75, 1, 1][i % 10],
          n = Math.round(12 / p) + Math.floor(S.rand() * 3) - 1,
          f = 3400 * Math.pow(p + 0.05, -0.12) * S.rand(0.3, 1),
          v = 0.16 * Math.pow(S.rand(0.35, 1), 3),
          off = S.rand() * p,
          m = i % 3 ? 'wood' : i % 2 ? 'brass' : 'steel';
        yield* S.many(
          Array.from({ length: n }, (_, k) => (off + (k * 12) / n) % 12),
          (t, k) => S.knock(S.out, t, m, f * (k % 2 ? 0.86 : 1), v, { cut: 0.014 }),
        );
      }
    },
  },
  // ---- kitchens, shops, small machines
  grill: {
    L: 9,
    lv: -31,
    f: (S) => {
      const a = S.hiss('white', 'highpass', 2800, 0.4, 0.045);
      S.wander(a.g.gain, 0.02, 0.07, 14);
      S.each(9, (t) => S.spikes(S.out, t, 1.4, 60, 0.35, { f: S.rand(2400, 5600), q: 1, ms: 3 }));
      drops(S, 60, 500, 1500, 0.03, 0.035);
    },
  },
  coffee: {
    L: 9,
    lv: -33,
    f: (S) => {
      S.hiss('white', 'highpass', 4200, 0.5, 0.007, [0.33, 0.8]);
      S.each([0.3, 2.4, 3.1, 5.6, 7.7], (t) => {
        for (let i = 0; i < 9; i++) S.bub(S.out, t + i * 0.09 + S.rand() * 0.05, S.rand(210, 520), 0.13, 0.09);
        S.nz(S.out, t + 0.2, 0.9, 0.09, { k: 'pink', f: 800, q: 0.8, a: 0.2 });
      });
      drops(S, 34, 900, 1600, 0.05, 0.03);
    },
  },
  /* on its way to the boil */
  kettle: {
    L: 6,
    lv: -32,
    f: (S) => {
      S.hiss('pink', 'bandpass', 460, 0.9, 0.26, [7.3, 0.35]);
      S.hiss('pink', 'bandpass', 1500, 1.6, 0.05, [2.7, 0.4]);
      drops(S, 60, 170, 420, 0.07, 0.07);
      S.each(8, (t) => S.knock(S.out, t, 'tin', S.rand(700, 1000), 0.04));
    },
  },
  laundry: {
    L: 6,
    lv: -30,
    f: (S) => {
      mains(S, 0.03, [0.6, 1, 0.2, 0.4]);
      S.hiss('brown', 'lowpass', 300, 0.6, 0.4);
      S.even(7, 0.06, (t, i) => {
        S.nz(S.out, t, 0.62, 0.22, { k: 'pink', f: 380, to: 760, q: 0.8, a: 0.2 });
        S.knock(S.out, t + 0.34, 'soft', 80, 0.3);
        if (i % 3 === 1) S.knock(S.out, t + 0.4, 'coin', 2600, 0.05);
      });
      drops(S, 26, 220, 520, 0.05, 0.08);
    },
  },
  /* through a wall: somebody asks, somebody else answers, a third one finds it funny */
  tv: {
    L: 15,
    lv: -33,
    sr: 24000,
    f: (S) => {
      const box = S.filt(S.filt(S.gain(S.out, 1), 'highpass', 340, 0.7), 'lowpass', 2600, 0.8);
      S.talker(box, 128, 0.2, 0.55, { rate: 4.8 });
      S.talker(box, 214, 0.16, 0.42, { rate: 5.2 });
      S.each([5.1, 11.7], (t) => S.nz(box, t, 1.8, 0.24, { k: 'pink', f: 1100, q: 0.7, a: 0.3 }));
      S.each([8.2, 8.5, 8.8, 9.2], (t, i) => S.osc(box, t, hz([62, 65, 69, 74][i]), 0.7, 0.07, { w: 'triangle' }));
      S.tone('sine', 60, 0.01);
    },
  },
  sewing: {
    L: 3,
    lv: -29,
    f: (S) => {
      S.tone('sawtooth', 132, 0.02, [12, 0.3]);
      S.tone('sine', 1056, 0.007, [12, 0.5]);
      S.even(36, 0.03, (t) => (S.knock(S.out, t, 'steel', 1500, 0.09, { cut: 0.012 }), S.knock(S.out, t + 0.034, 'plastic', 620, 0.14)));
      S.hiss('pink', 'bandpass', 900, 0.9, 0.05, [12, 0.5]);
    },
  },
  clippers: {
    L: 3,
    lv: -31,
    f: (S) => {
      const g = S.gain(S.out, 1);
      S.wander(g.gain, 0.6, 1, 5);
      S.tone('sawtooth', 120, 0.05, [0.67, 0.2], S.filt(g, 'highpass', 300, 0.6));
      S.tone('square', 240, 0.012, null, g);
      S.hiss('white', 'bandpass', 4600, 1.2, 0.03, [120, 0.9], g);
    },
  },
  /* the shop of Mr. Barzetti's cousin on a Saturday: a ball game that nobody is watching, scissors, a chair that sighs */
  barber: {
    L: 15,
    lv: -32,
    f: (S) => {
      const box = S.filt(S.filt(S.gain(S.out, 1), 'highpass', 420, 0.8), 'lowpass', 2900, 0.9);
      S.talker(box, 142, 0.2, 0.7, { rate: 5.4 });
      const c = S.hiss('pink', 'bandpass', 900, 0.6, 0.05, null, box);
      S.wander(c.g.gain, 0.03, 0.07, 8);
      S.each([9.2], (t) => {
        S.knock(box, t, 'wood', 620, 0.6);
        S.nz(box, t + 0.3, 3.4, 0.36, { k: 'pink', f: 1000, q: 0.6, a: 0.5 });
      });
      for (const s of [1.1, 5.7, 12.6])
        S.each(
          Array.from({ length: 6 }, (_, i) => s + i * 0.23),
          (t) => S.spikes(S.out, t, 0.06, 3, 0.35, { f: 5600, q: 2, ms: 4, even: true }),
        );
    },
  },
  compressor: {
    L: 3,
    lv: -29,
    f: (S) => {
      motor(S, 29, 0.09, 700, { n: 2 });
      S.even(24, 0.04, (t) => S.knock(S.out, t, 'iron', 260, 0.1, { cut: 0.03 }));
      S.hiss('white', 'bandpass', 2700, 0.7, 0.03, [8, 0.7]);
    },
  },
  keycut: {
    L: 3,
    lv: -27,
    f: (S) => {
      const { o, g } = S.tone('sawtooth', 1130, 0.035);
      S.wander(o.frequency, 1040, 1290, 11);
      S.wander(g.gain, 0.012, 0.05, 13);
      S.hiss('white', 'bandpass', 4700, 1.6, 0.09, [11, 0.6]);
      motor(S, 58, 0.05, 900);
    },
  },
  shaker: {
    L: 3,
    lv: -28,
    f: (S) => {
      S.even(27, 0.05, (t, i) => {
        S.knock(S.out, t, 'tin', i % 2 ? 300 : 340, 0.24);
        S.nz(S.out, t, 0.07, 0.2, { k: 'pink', f: 700, to: 1300, q: 1 });
        if (i % 3 === 0) S.knock(S.out, t + 0.03, 'steel', 1900, 0.08, { cut: 0.02 });
      });
      motor(S, 41, 0.07, 500);
    },
  },
  lift: {
    L: 6,
    lv: -30,
    f: (S) => {
      motor(S, 38, 0.08, 520);
      S.tone('sine', 412, 0.012, [1, 0.4]);
      S.hiss('pink', 'bandpass', 1300, 1.2, 0.05, [2.5, 0.5]);
      S.even(4, 0.02, (t) => (S.knock(S.out, t, 'iron', 420, 0.12, { cut: 0.05 }), S.knock(S.out, t + 0.07, 'iron', 420, 0.08, { cut: 0.05 })));
    },
  },
  // ---- pictures and tapes
  projector: {
    L: 3,
    lv: -30,
    f: (S) => {
      S.even(72, 0.03, (t, i) => S.knock(S.out, t, i % 4 ? 'plastic' : 'tin', i % 4 ? 1100 : 760, i % 4 ? 0.16 : 0.13, { cut: 0.014 }));
      S.hiss('pink', 'bandpass', 1700, 0.8, 0.05, [24, 0.6]);
      mains(S, 0.012, [0.5, 1, 0, 0.6, 0, 0.3]);
    },
  },
  booth: {
    L: 6,
    lv: -30,
    f: (S) => {
      S.even(144, 0.03, (t, i) => S.knock(S.out, t, i % 4 ? 'plastic' : 'iron', i % 4 ? 980 : 1100, 0.13, { cut: 0.013 }));
      S.hiss('brown', 'lowpass', 420, 0.5, 0.4);
      S.hiss('white', 'bandpass', 3800, 1.3, 0.02, [120, 0.5]);
      mains(S, 0.016, [1, 1, 0.2, 0.5]);
    },
  },
  arc: {
    L: 9,
    lv: -33,
    f: (S) => {
      const a = S.hiss('white', 'bandpass', 3300, 0.8, 0.05);
      S.wander(a.g.gain, 0.02, 0.08, 40);
      S.tone('sawtooth', 120, 0.01, [0.33, 0.4]);
      S.each(8, (t) => S.spikes(S.out, t, 0.12, 5, 0.4, { f: 2400, q: 0.9, ms: 3 }));
    },
  },
  rewind: {
    L: 6,
    lv: -30,
    f: (S) => {
      const { o } = S.tone('triangle', 640, 0.05, [31, 0.4]);
      S.wander(o.frequency, 610, 680, 9);
      S.hiss('white', 'bandpass', 2900, 1, 0.07, [31, 0.6]);
      motor(S, 62, 0.04, 800);
    },
  },
  /* the needle has nowhere left to go: once every 1.8 seconds */
  groove: {
    L: 9,
    lv: -35,
    f: (S) => {
      S.hiss('dust', 'bandpass', 2600, 0.6, 0.5);
      S.hiss('pink', 'highpass', 900, 0.4, 0.02);
      S.even(5, 0, (t) => (S.knock(S.out, t, 'card', 300, 0.3), S.spikes(S.out, t + 0.02, 0.07, 3, 0.4, { f: 2400, q: 0.8, ms: 3 })));
    },
  },
  tapehiss: { L: 6, lv: -38, f: (S) => (S.hiss('white', 'highpass', 2600, 0.4, 0.05), void S.hiss('pink', 'bandpass', 800, 0.4, 0.02)) },
  /* a hand on the microphone, and its cable */
  handling: {
    L: 3,
    lv: -30,
    f: (S) => {
      const g = S.gain(S.out, 1);
      S.wander(g.gain, 0.3, 1, 18);
      S.hiss('brown', 'lowpass', 240, 0.7, 0.5, null, g);
      S.hiss('pink', 'bandpass', 900, 1.2, 0.1, [7, 0.7], g);
      S.each(9, (t) => S.knock(S.out, t, 'plastic', S.rand(380, 760), S.rand(0.05, 0.2), { cut: 0.03 }));
      S.each(3, (t) =>
        S.rub(
          S.out,
          t,
          [
            [0, 60],
            [0.2, 95],
            [0.34, 50],
          ],
          0.06,
          { body: [[820, 5, 1]] },
        ),
      );
    },
  },
  mimeo: {
    L: 3,
    lv: -30,
    f: (S) => {
      motor(S, 27, 0.05, 460);
      S.even(4, 0.03, (t) => {
        S.knock(S.out, t, 'iron', 300, 0.24, { cut: 0.05 });
        S.nz(S.out, t + 0.12, 0.26, 0.22, { f: 2900, to: 1500, q: 0.7, a: 0.05 });
        S.knock(S.out, t + 0.42, 'card', 330, 0.3);
      });
    },
  },
  // ---- telephones
  dialtone: { L: 1, lv: -30, sr: 24000, f: (S) => (S.tone('sine', 350, 0.05), void S.tone('sine', 440, 0.05)) },
  busy: {
    L: 1,
    lv: -30,
    sr: 24000,
    f: (S) => S.each([0], (t) => [480, 620].forEach((f) => S.osc(S.out, t, f, 0.5, 0.06, { a: 0.006, hold: true }))),
  },
  ringback: {
    L: 6,
    lv: -30,
    sr: 24000,
    f: (S) => S.each([0], (t) => [440, 480].forEach((f) => S.osc(S.out, t, f, 2, 0.06, { a: 0.01, hold: true }))),
  },
  /* a bell on a wall that means it */
  alarm: {
    L: 3,
    lv: -24,
    f: (S) => {
      const bp = S.filt(S.gain(S.out, 1), 'peaking', 1500, 1, 4);
      S.even(39, 0.04, (t) => S.knock(bp, t, 'brass', 1240, 0.24));
      S.tone('square', 120, 0.006);
    },
  },
  // ---- people and animals
  murmur: { L: 15, lv: -33, sr: 32000, f: (S) => talk(S, 6, 0.16, 2400, { busy: 0.45 }) },
  /* a playground, two streets away */
  kids: {
    L: 15,
    lv: -33,
    f: (S) => {
      talk(S, 7, 0.12, 3600, { lo: 290, hi: 460, busy: 0.4, rate: 5 });
      S.each(7, (t) => {
        const f = S.rand(560, 880);
        S.osc(S.filt(S.gain(S.out, 1.6), 'bandpass', 1300, 1.6), t, f, S.rand(0.3, 0.7), 0.06, {
          w: 'sawtooth',
          a: 0.05,
          hold: true,
          path: [
            [0.12, f * 1.3],
            [0.4, f * 0.9],
          ],
        });
      });
      S.each(3, (t) => S.knock(S.out, t, 'soft', 140, 0.25));
    },
  },
  hamster: {
    L: 9,
    lv: -37,
    f: (S) => {
      for (const [a, b] of [
        [0.3, 3.4],
        [4.6, 5.5],
        [6.2, 8.6],
      ]) {
        const n = Math.round((b - a) * 5.2);
        S.each(
          Array.from({ length: n }, (_, i) => a + ((b - a) * i) / n),
          (t) => (
            S.rub(
              S.out,
              t,
              [
                [0, 1900],
                [0.05, 2300],
              ],
              0.05,
              { body: [[2300, 6, 1]] },
            ),
            S.spikes(S.out, t, 0.17, 4, 0.16, { f: 2100, q: 1, ms: 3, even: true })
          ),
        );
      }
    },
  },
  purr: {
    L: 6,
    lv: -34,
    f: (S) => {
      for (const [t0, d, k] of [
        [0, 1.5, 1],
        [1.6, 1.2, 0.8],
        [3, 1.6, 1],
        [4.7, 1.2, 0.8],
      ])
        S.each([t0], (t) => {
          S.spikes(S.out, t, d, Math.round(d * 26), (u) => 1.2 * k * Math.sin(Math.PI * u), { k: 'pink', f: 260 * k, q: 0.8, ms: 13, even: true });
          S.nz(S.out, t, d, 0.03 * k, { k: 'pink', f: 1100 * k, q: 0.7, a: d * 0.4 });
        });
    },
  },
  flies: {
    L: 12,
    lv: -36,
    f: (S) => {
      for (const [f, v] of [
        [196, 0.05],
        [223, 0.035],
      ]) {
        const { o, g } = S.tone('sawtooth', f, 0, null, S.filt(S.out, 'bandpass', f * 3, 0.8));
        S.wander(o.frequency, f * 0.93, f * 1.09, 26);
        S.wander(g.gain, 0, v, 17);
      }
    },
  },
  /* somebody hums the five notes, for herself */
  hum5: {
    L: 9,
    lv: -31,
    f: (S) => {
      const m = S.filt(S.filt(S.gain(S.out, 1), 'lowpass', 900, 0.8), 'peaking', 320, 1.6, 9);
      const at = [0.4, 1.12, 1.48, 2.2, 2.56],
        d = [0.8, 0.42, 0.78, 0.42, 1.9];
      BELLS.forEach((n, i) =>
        S.each([at[i]], (t) => {
          S.osc(m, t, hz(n) * 0.985, d[i], 0.12, { w: 'triangle', a: 0.09, hold: true, vib: 16, vf: 5.1, path: [[0.09, hz(n)]] });
          S.osc(m, t, hz(n) * 2, d[i], 0.02, { a: 0.09, hold: true });
        }),
      );
      S.each([5.3], (t) => S.nz(S.out, t, 0.8, 0.012, { k: 'pink', f: 1400, q: 0.7, a: 0.4 }));
    },
  },
  // ---- games
  bowl: {
    L: 3,
    lv: -27,
    f: (S) => {
      S.hiss('brown', 'lowpass', 210, 0.7, 1.1, [6.6, 0.3]);
      S.hiss('pink', 'bandpass', 520, 1.1, 0.16, [6.6, 0.4]);
      S.even(20, 0.1, (t) => S.knock(S.out, t, 'hollow', S.rand(170, 230), 0.07));
    },
  },
  lanes: {
    L: 15,
    lv: -31,
    f: (S) => {
      talk(S, 5, 0.05, 2200, { busy: 0.45 });
      S.each([1, 5.8, 10.6], (t, i) => {
        S.nz(S.out, t, 2.1, 0.22, { k: 'brown', ty: 'lowpass', f: 260, q: 0.6, a: 0.3, hold: true });
        const n = [9, 5, 7][i];
        for (let k = 0; k < n; k++) S.knock(S.out, t + 2.1 + Math.pow(S.rand(), 2) * 0.5, 'wood', S.rand(560, 900), 0.2);
      });
      S.hiss('pink', 'bandpass', 600, 0.6, 0.02);
    },
  },
  pinball: {
    L: 12,
    lv: -30,
    f: (S) => {
      for (const s of [0.6, 4.8, 8.7])
        S.each(
          Array.from({ length: 7 }, () => s + S.rand() * 1.5),
          (t) => (S.knock(S.out, t, 'hollow', 300, 0.2, { cut: 0.03 }), S.knock(S.out, t + 0.01, 'brass', S.rand() < 0.5 ? 1050 : 1400, 0.14)),
        );
      S.each(6, (t) => (S.knock(S.out, t, 'ply', 240, 0.26), S.knock(S.out, t + 0.09, 'ply', 210, 0.12)));
      S.each(12, (t) => S.knock(S.out, t, 'plastic', 1500, 0.1));
      S.hiss('brown', 'bandpass', 420, 2, 0.12, [0.5, 0.9]);
      mains(S, 0.008, [0.4, 1]);
    },
  },
  // ---- wheels
  idle: { L: 3, lv: -28, sr: 32000, f: (S) => (motor(S, 27, 0.17, 420), void S.hiss('pink', 'bandpass', 760, 0.8, 0.05, [13.67, 0.5])) },
  /* seven that work and one that does not. It coughs, and it means it */
  badcylinder: {
    L: 6,
    lv: -27,
    sr: 32000,
    f: function* (S) {
      const lp = S.filt(S.gain(S.out, 1), 'lowpass', 700, 0.8);
      yield* S.many(S.spread(136, 0.05), (t, i) => {
        const bad = i % 8 === 5;
        if (!bad) (S.knock(lp, t, 'soft', S.rand(66, 74), 0.42), S.nz(lp, t, 0.04, 0.28, { k: 'pink', f: 380, q: 0.8 }));
        else if (i % 24 === 13) (S.nz(lp, t + 0.02, 0.16, 0.9, { k: 'pink', f: 520, to: 240, q: 0.7 }), S.knock(S.out, t + 0.02, 'tin', 240, 0.16));
      });
      S.spikes(S.out, 0, 12, 136, 0.06, { f: 2300, q: 2, ms: 4, even: true });
      S.tone('sawtooth', 45, 0.03, null, lp);
    },
  },
  /* metal getting cold: it takes longer and longer over it */
  carcool: {
    L: 15,
    lv: -40,
    f: (S) =>
      S.each(
        [0.5, 2.1, 2.6, 5.4, 7.2, 10.9, 13.2],
        (t, i) => (
          S.knock(S.out, t, 'tin', [1500, 1900, 1320, 1700, 2300, 1480, 1950][i], 0.12),
          S.knock(S.out, t, 'steel', [1900, 2300, 1700, 2100, 2700, 1800, 2500][i], 0.05, { cut: 0.05 })
        ),
      ),
  },
  boat: {
    L: 3,
    lv: -30,
    f: (S) => {
      S.even(66, 0.08, (t, i) => S.knock(S.out, t, 'soft', i % 2 ? 130 : 142, 0.3));
      S.hiss('pink', 'bandpass', 520, 0.9, 0.08, [22, 0.6]);
      S.hiss('white', 'bandpass', 2600, 0.5, 0.012, [1.3, 0.5]);
    },
  },
  /* a baseball card on a clothespin. Whoever has it is always sold as a wreck afterwards */
  /* THE CARD IN TOBY'S SPOKES. Eighteen spokes a turn, and one of them is bent: tr-r-r-tock. Nobody else's bicycle does that. Slow, middling and fast are three
     pictures of the same card, because a card that is hit more often does not get smaller. rate 1 is 24 spokes a second, 3.5 m/s */
  spokes: { L: 1.5, lv: -30, gears: { 0.36: 'spokes0', 1: 'spokes', 2.4: 'spokes2' }, f: (S) => flaps(S, 36) },
  spokes0: { L: 4.5, lv: -31, f: (S) => flaps(S, 36, 1.3) },
  spokes2: { L: 1.25, lv: -29.5, f: (S) => flaps(S, 72, 0.8) },
  // ---- tires, at 5 metres a second. rate and loudness follow the wheel by themselves (wheels.ts)
  tireroad: {
    L: 3,
    lv: -37,
    f: (S) => {
      S.hiss('pink', 'bandpass', 540, 0.8, 0.13, [3.7, 0.2]);
      S.hiss('white', 'bandpass', 2600, 1.4, 0.022, [12.3, 0.5]);
      S.tone('triangle', 164, 0.012, [7.3, 0.5]);
      S.even(9, 0.6, (t) => S.knock(S.out, t, 'soft', S.rand(210, 330), 0.1));
    },
  },
  tiregravel: {
    L: 3,
    lv: -32,
    f: (S) => {
      S.hiss('pink', 'bandpass', 1150, 0.7, 0.07, [9, 0.6]);
      S.each(120, (t) => S.spikes(S.out, t, 0.05, 5, S.rand(0.12, 0.5), { f: S.rand(900, 3600), q: 1.6, ms: 4 }));
      S.each(14, (t) => S.knock(S.out, t, 'stone', S.rand(900, 2100), 0.22, { cut: 0.02 }));
    },
  },
  /* two wheels over every board */
  tireplanks: {
    L: 1.5,
    lv: -31,
    f: (S) =>
      S.even(20, 0.22, (t, i) => {
        S.knock(S.out, t, 'wood', [168, 205, 150, 188][i % 4], 0.5);
        S.knock(S.out, t + 0.034, 'wood', [240, 280, 214, 262][i % 4], 0.26);
        if (i % 7 === 3) S.knock(S.out, t + 0.012, 'steel', 1300, 0.05, { cut: 0.03 });
      }),
  },
  tiregrass: {
    L: 3,
    lv: -37,
    f: (S) => {
      S.hiss('white', 'bandpass', 3300, 0.8, 0.05, [6.7, 0.7]);
      S.hiss('pink', 'bandpass', 420, 0.8, 0.07, [4.3, 0.5]);
      S.each(40, (t) => S.nz(S.out, t, 0.05, 0.06, { ty: 'highpass', f: 4200, q: 0.6, a: 0.015 }));
    },
  },
  tirewet: {
    L: 3,
    lv: -34,
    f: (S) => {
      S.hiss('white', 'highpass', 2300, 0.6, 0.034, [5.3, 0.3]);
      S.hiss('pink', 'bandpass', 760, 0.8, 0.07, [3, 0.3]);
      S.each(34, (t) => S.bub(S.out, t, S.rand(700, 2300), 0.045, 0.035));
    },
  },
  /* only while somebody pushes */
  chain: {
    L: 2,
    lv: -39,
    f: (S) => {
      S.even(46, 0.12, (t, i) => S.knock(S.out, t, 'steel', i % 2 ? 2300 : 2750, 0.05, { cut: 0.014 }));
      S.even(4, 0.1, (t) => S.knock(S.out, t, 'steel', 760, 0.05, { cut: 0.06 }));
      S.hiss('pink', 'bandpass', 900, 2, 0.02, [2, 0.6]);
    },
  },
  // ---- the air of a place
  /* nothing at all, as it sounds in a room */
  room: {
    L: 9,
    lv: -44,
    sr: 24000,
    f: (S) => (S.hiss('brown', 'lowpass', 300, 0.4, 0.2), void S.hiss('pink', 'bandpass', 700, 0.4, 0.02, [0.22, 0.2])),
  },
  /* a big one */
  hall: {
    L: 12,
    lv: -44,
    sr: 24000,
    f: (S) => {
      const a = S.hiss('brown', 'lowpass', 190, 0.6, 0.3);
      S.wander(a.g.gain, 0.2, 0.36, 7);
      S.hiss('pink', 'bandpass', 420, 1.4, 0.03, [0.17, 0.4]);
      S.hiss('pink', 'bandpass', 1300, 5, 0.008, [0.25, 0.8]);
    },
  },
  /* the road behind the hill */
  traffic: {
    L: 15,
    lv: -40,
    sr: 24000,
    f: (S) => {
      const a = S.hiss('pink', 'bandpass', 340, 0.6, 0.12);
      S.wander(a.g.gain, 0.03, 0.2, 7);
      S.hiss('brown', 'lowpass', 160, 0.6, 0.24, [0.13, 0.4]);
    },
  },
  /* sparrows, and one that knows a longer sentence */
  birds: {
    L: 15,
    lv: -36,
    f: (S) => {
      for (let b = 0; b < 4; b++) {
        const f = 3100 + b * 620,
          v = [0.09, 0.05, 0.035, 0.02][b];
        S.each(5, (t) => {
          for (let i = 0, n = 2 + Math.floor(S.rand() * 5); i < n; i++)
            S.osc(S.out, t + i * S.rand(0.11, 0.19), f * S.rand(0.92, 1.08), 0.055, v * S.rand(0.5, 1), { to: f * S.rand(0.7, 1.3), a: 0.008 });
        });
      }
      S.each([4.4, 11.9], (t) =>
        [2650, 3150, 2650, 2100, 2350].forEach((f, i) =>
          S.osc(S.out, t + i * 0.21, f, 0.15, 0.05, { a: 0.02, hold: true, vib: 60, vf: 21, to: f * 0.94 }),
        ),
      );
    },
  },
  /* all of them, at five in the morning */
  chorus: {
    L: 18,
    lv: -33,
    f: (S) => {
      for (let b = 0; b < 8; b++) {
        const f = 2100 + b * 480,
          v = S.rand(0.02, 0.07);
        S.each(8, (t) => {
          const up = S.rand() < 0.5;
          for (let i = 0, n = 2 + Math.floor(S.rand() * 6); i < n; i++)
            S.osc(S.out, t + i * S.rand(0.09, 0.2), f * (up ? 1 + i * 0.04 : 1.15 - i * 0.04), 0.08, v, { to: f * S.rand(0.8, 1.25), a: 0.012 });
        });
      }
    },
  },
  /* the heat itself */
  cicadas: {
    L: 15,
    lv: -36,
    f: (S) => {
      for (const [f, n] of [
        [4700, 5],
        [5300, 4],
      ]) {
        const a = S.hiss('white', 'bandpass', f, 18, 0.12, [57, 0.7]);
        S.wander(a.g.gain, 0.005, 0.16, n);
      }
    },
  },
  sprinkler: {
    L: 6,
    lv: -37,
    f: (S) => {
      S.even(20, 0.03, (t, i) => i < 15 && S.nz(S.out, t, 0.1, 0.2, { f: 4200 - i * 60, q: 0.8, a: 0.012 }));
      S.hiss('white', 'highpass', 4200, 0.4, 0.012, [0.17, 0.6]);
    },
  },
  /* steam that has nowhere to go */
  steam: {
    L: 9,
    lv: -36,
    f: (S) => {
      const a = S.hiss('white', 'bandpass', 5200, 0.5, 0.05);
      S.wander(a.g.gain, 0.02, 0.07, 12);
      S.hiss('pink', 'bandpass', 900, 0.6, 0.03);
      S.each(9, (t) => S.knock(S.out, t, 'stone', S.rand(700, 1300), 0.12));
    },
  },
  /* forty small loudspeakers on forty car windows, and none of them in time */
  speakers: {
    L: 15,
    lv: -35,
    f: (S) => {
      const box = S.filt(S.filt(S.gain(S.out, 1), 'highpass', 700, 0.8), 'lowpass', 3000, 1);
      const tap = (d: number, v: number) => {
        const q = S.c!.createDelay(1);
        q.delayTime.value = d;
        q.connect(S.gain(box, v));
        return q;
      };
      const src = S.c!.createGain();
      for (const [d, v] of [
        [0.004, 0.7],
        [0.031, 0.5],
        [0.067, 0.4],
        [0.118, 0.3],
        [0.171, 0.2],
      ])
        src.connect(tap(d, v));
      S.talker(src, 176, 0.24, 0.5, { rate: 4.4 });
      S.talker(src, 112, 0.2, 0.35, { rate: 4 });
      S.hiss('dust', 'bandpass', 1800, 0.7, 0.1, null, box);
    },
  },
  // ---- wind at work
  flag: {
    L: 12,
    lv: -34,
    f: (S) => {
      const a = S.hiss('pink', 'bandpass', 380, 0.6, 0.1);
      S.wander(a.g.gain, 0.01, 0.16, 20);
      S.each(22, (t) => S.nz(S.out, t, S.rand(0.05, 0.13), 0.5 * Math.pow(S.rand(), 1.6), { k: 'pink', f: S.rand(500, 1500), to: 260, q: 0.7 }));
    },
  },
  chainwind: {
    L: 15,
    lv: -37,
    f: (S) => {
      for (const s of [1.4, 6.2, 11.8]) {
        S.each([s], (t) =>
          S.rub(
            S.out,
            t,
            [
              [0, 34],
              [0.5, 58],
              [0.9, 30],
            ],
            0.12,
            {
              body: [
                [720, 9, 1],
                [1560, 9, 0.6],
              ],
            },
          ),
        );
        S.each(
          Array.from({ length: 4 }, () => s + 0.3 + S.rand() * 1.4),
          (t) => S.knock(S.out, t, 'steel', S.rand(1900, 2700), 0.09, { cut: 0.05 }),
        );
      }
    },
  },
  swingchain: {
    L: 5,
    lv: -35,
    f: (S) =>
      S.each([0.1, 1.35, 2.6, 3.85], (t, i) =>
        S.rub(
          S.out,
          t,
          i % 2
            ? [
                [0, 420],
                [0.2, 560],
                [0.42, 380],
              ]
            : [
                [0, 330],
                [0.24, 470],
                [0.5, 300],
              ],
          0.1,
          {
            body: [
              [1150, 8, 1],
              [2300, 8, 0.6],
            ],
            a: 0.1,
          },
        ),
      ),
  },
};
