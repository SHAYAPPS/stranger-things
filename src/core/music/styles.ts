// Who plays what: one arrangement for every kind of song. Each is written bar by bar and stops to breathe after every bar (yield).
// The strings of a part that a style uses: `lead` is its solo instrument, `riff` and `fill` where it has one, `vox` + `ph` are sung.
import type { Band } from './band';
import { low, voice, type Note } from './theory';
type Style = (b: Band) => Generator<void>;
const third = (min: boolean) => (min ? 3 : 4);
/** walk from this root to the next one in four steps */
const walk = (r: number, min: boolean, next: number, q: number) => [r, r + third(min), r + 7, next > r ? next - 1 : next < r ? next + 1 : r + 9][q];
export const STYLES: Record<string, Style> = {
  // ---- 1962, two sisters, a trembling guitar, brushes, a double bass, and strings for the refrain
  *waltz62(b) {
    const { P, spb, T } = { P: b.P, spb: b.spb, T: (x: number) => b.T(x) },
      g = b.bus('guitar', 0.668, 0.4),
      tr = b.gain(1, g),
      gp = b.pluck(tr, 0.62, 0.6),
      ba = b.bass(b.bus('bass', 0.549), 0.34),
      d = b.bus('drums', 0.326, 0.16),
      ce = b.chime(b.bus('bells', 0.5, 0.7), 0.2),
      st = b.strings(b.filter('lowpass', 1900, 0.2, b.bus('strings', 0.757, 0.5)), 0.035, 0.3),
      N = b.bars.length;
    b.lfo(5.4, 0.3, tr.gain);
    for (const [ch, t, n, i, j] of b.each()) {
      const V = voice(ch, 57),
        next = b.at(t + n);
      ba(T(t), low(ch.b, 33), (n > 2 ? 1.7 : 0.9) * spb);
      if (!j && n > 2 && next.b !== ch.b && i % 2) ba(T(t + 2), low((ch.b + 7) % 12, 33), 0.8 * spb, 0.62);
      V.forEach((m, k) => gp(T(t) + 0.016 * k + b.hum(), m, 9, 0.9));
      if (j) continue;
      for (const q of [1, 2]) {
        const top = voice(ch, 64, 3);
        top.forEach((m, k) => gp(T(t + q) + 0.01 * k + b.hum(0.01), m, spb * 0.9, q === 2 && i % 2 ? 0.34 : 0.44));
        b.drum('brush', T(t + q), 0.55, d);
      }
      b.drum('sweep', T(t), 0.4, d);
      b.drum('kick', T(t), 0.24, d);
      if (P.str) {
        const top = voice(ch, 69, 3);
        top.forEach((m) => st(T(t), m, b.beats * spb));
        if (i === N - 1) top.forEach((m) => st(T(t), m, b.beats * spb + 0.6, 0.6));
      }
      yield;
    }
    /* bells ring on, but not into a neighbour */
    b.tune(P.lead).forEach((n, i, l) => ce(T(n.t), n.m, b.sec(n) + (Math.abs((l[i + 1]?.m ?? 0) - n.m) === 1 ? 0 : 0.8)));
    yield;
    const v = b.bus('voice', 1.39, 0.5);
    yield* b.choir(v, 0.42, [{ oct: -1, vib: 15, air: 0.4 }]);
    yield;
    if (P.two)
      yield* b.choir(
        v,
        0.3,
        P.two === 'oct'
          ? [{ size: 1.04, vib: 20, air: 0.5, late: 0.02, seed: 23 }]
          : [{ size: 1.04, vib: 18, air: 0.5, late: 0.02, part: -1, seed: 23 }],
      );
  },
  // ---- 1978, a bar band with a piano
  *shuffle(b) {
    const { P, spb } = b,
      T = (x: number) => b.T(x),
      d = b.bus('drums', 0.388, 0.12),
      ba = b.bass(b.bus('bass', 0.534), 0.36, 1.2),
      pn = b.piano(b.bus('piano', 0.55, 0.15), 0.2, 0.62, 8),
      gt = b.pluck(b.amp(3, b.filter('peaking', 2200, 0.8, b.bus('guitar', 0.264, 0.3), 6)), 1.1, 0.9),
      N = b.bars.length;
    for (const [ch, t, , i] of b.each()) {
      const next = b.at(Math.min(b.bars.length * 4 - 1, t + 4)),
        R = low(ch.r, 28),
        X = low(next.r, 28);
      if ((P.stop && i < P.stop) || (P.end && i >= N - 1)) {
        if (i % 2 === 0 || P.end) {
          b.drum('kick', T(t), 0.85, d);
          b.drum('snare', T(t), 0.55, d);
          if (P.end) b.drum('crash', T(t), 0.4, d);
          voice(ch, 57).forEach((m) => pn(T(t), m, P.end ? 1.6 : 0.3, 1.2));
          ba(T(t), R, P.end ? 1.2 : 0.4);
        } else if (i === P.stop! - 1) for (const q of [2, 2.5, 3, 3.5]) b.drum('snare', T(t + q), 0.2 + (q - 2) * 0.22, d);
        yield;
        continue;
      }
      for (let q = 0; q < 4; q++) {
        ba(T(t + q), walk(R, ch.min, i === N - 1 ? R : X, q), spb * 0.82, q ? 0.82 : 1);
        b.drum(q % 2 ? 'snare' : 'kick', T(t + q), q % 2 ? 0.52 : 0.8, d);
        b.drum('hat', T(t + q), 0.3, d);
        b.drum('hat', T(t + q + 0.5), 0.22, d);
        voice(ch, 60).forEach((m) => pn(T(t + q + 0.5) + b.hum(0.008), m, 0.13, q % 2 ? 0.85 : 0.7));
      }
      if (i % 4 === 3) voice(ch, 72, 3).forEach((m, k) => pn(T(t + 3) + k * 0.05, m, 0.3, 0.6));
      yield;
    }
    for (const n of b.tune(P.lead)) gt(T(n.t) + b.hum(0.01), n.m, b.sec(n) * 1.1);
    yield;
    const v = b.bus('voice', 1.44, 0.2);
    yield* b.choir(v, 0.42, [{ oct: -1, size: 0.88, vib: 9, air: 0.25, sour: 9 }]);
    yield;
    if (P.two) yield* b.choir(v, 0.24, [{ oct: -1, size: 0.94, vib: 8, part: 1, late: 0.03, seed: 31, sour: 10 }]);
  },
  // ---- 1985, two girls with a synthesiser they are still paying for
  *pop85(b) {
    const { P, spb } = b,
      T = (x: number) => b.T(x),
      d = b.bus('drums', 0.466, 0.08),
      sn = b.bus('drums', 0.32, 0.35),
      pad = b.saws(b.filter('lowpass', 1500, 0.8, b.bus('pad', 0.603, 0.4)), 0.055),
      ba = b.brass(b.bus('bass', 1.08), 0.2, 0, 2),
      fm = b.chime(b.bus('bells', 0.6, 0.5), 0.2),
      N = b.bars.length;
    for (const [ch, t, n, i, j] of b.each()) {
      voice(ch, 62).forEach((m) => pad(T(t), m, n * spb * 0.98));
      const R = low(ch.b, 33);
      for (const [q, l, o] of [
        [0, 1.3, 0],
        [1.5, 0.45, 0],
        [2, 0.9, 12],
        [3, 0.45, 7],
        [3.5, 0.45, 0],
      ])
        if (q < n) ba(T(t + q), R + o, l * spb, 0.62);
      if (j) continue;
      b.drum('kick', T(t), 0.9, d);
      b.drum('kick', T(t + 2.5), 0.7, d);
      for (const q of [1, 3]) b.drum('gate', T(t + q), 0.62, sn);
      for (let q = 0; q < 8; q++) b.drum('hat', T(t + q / 2), q % 2 ? 0.28 : 0.17, d);
      if (P.str) b.drum('clap', T(t + 3), 0.4, sn);
      if (i === N - 1) for (const q of [3.25, 3.5, 3.75]) b.drum('tom', T(t + q), 0.5, sn, 1.6 - (q - 3) * 0.7);
      yield;
    }
    for (const n of b.tune(P.lead)) fm(T(n.t), n.m + 12, b.sec(n));
    yield;
    const v = b.bus('voice', 1.47, 0.4);
    yield* b.choir(v, 0.4, [{ oct: -1, size: 1.02, vib: 6, air: 0.5 }]);
    yield;
    if (P.two) yield* b.choir(v, 0.26, [{ size: 1.05, vib: 8, air: 0.7, late: 0.015, seed: 41 }]);
  },
  // ---- 1984, four men in a garage
  *rock(b) {
    const { P, spb } = b,
      T = (x: number) => b.T(x),
      N = b.bars.length,
      cab = b.filter('lowpass', 3300, 0.9, b.bus('guitar', 0.265, 0.16)),
      gt = b.power(b.filter('highpass', 90, 0.5, b.amp(7, cab))),
      d = b.bus('drums', 0.373, 0.14),
      ba = b.bass(b.bus('bass', 0.326), 0.42, 1.4),
      riff = b.tune(P.riff);
    for (const n of riff) {
      gt(T(n.t), n.m, b.sec(n) * 0.92);
      ba(T(n.t), n.m, b.sec(n) * 0.9);
    }
    for (const [ch, t, n, i, j] of b.each()) {
      const hit = P.end && i === N - 1;
      if (!riff.length)
        for (let q = 0; q < n; q += 0.5) {
          gt(T(t + q), low(ch.r, 28), (q % 2 ? 0.2 : 0.42) * spb, q % 2 ? 0.8 : 1);
          ba(T(t + q), low(ch.r, 28), 0.4 * spb);
        }
      if (j) continue;
      b.drum(i && !hit ? 'hat' : 'crash', T(t), 0.5, d);
      if (hit) b.drum('kick', T(t), 1, d);
      else {
        for (let q = 0; q < 4; q++) {
          b.drum(q % 2 ? 'snare' : 'kick', T(t + q), q % 2 ? 0.78 : 0.95, d);
          if (q) b.drum('hat', T(t + q), 0.3, d);
          b.drum('hat', T(t + q + 0.5), 0.22, d);
        }
        b.drum('kick', T(t + 2.5), 0.7, d);
        if (i === N - 1) for (const q of [3, 3.25, 3.5, 3.75]) b.drum('tom', T(t + q), 0.7, d, 1.7 - (q - 3) * 0.8);
      }
      yield;
    }
    const so = b.amp(7, b.filter('lowpass', 2700, 1.2, b.bus('solo', 0.244, 0.35)));
    for (const n of b.tune(P.lead)) {
      const g = b.gain(0, so),
        o = b.osc('sawtooth', b.hz(n.m), T(n.t), b.sec(n) + 0.1, g);
      if (n.d >= 1) b.lfo(5.5, 14, o.detune);
      b.env(g, T(n.t), 0.006, 0.12, 0.8, 0.4, b.sec(n), 0.03);
    }
    yield;
    const v = b.bus('voice', 1.24, 0.24);
    yield* b.choir(v, 0.55, [{ oct: -1, size: 0.86, vib: 6, air: 0.15, sour: 12 }]);
    yield;
    if (P.two)
      yield* b.choir(v, 0.3, [
        { oct: -1, size: 0.9, vib: 4, part: 1, late: 0.03, seed: 5, sour: 14 },
        { oct: -1, size: 0.82, vib: 4, late: 0.04, seed: 9, sour: 16 },
      ]);
  },
  // ---- 1963, wet guitars from a town with nine weeks of summer
  *surf(b) {
    const { P, spb } = b,
      T = (x: number) => b.T(x),
      N = b.bars.length,
      tr = b.gain(1, b.filter('peaking', 2800, 0.7, b.bus('guitar', 0.749, 0.8), 5)),
      ld = b.pluck(tr, 0.8, 0.95),
      rg = b.pluck(b.bus('rhythm', 0.605, 0.4), 0.5, 0.8),
      d = b.bus('drums', 0.345, 0.2),
      ba = b.bass(b.bus('bass', 0.513), 0.38, 1.3);
    b.lfo(6.8, 0.14, tr.gain);
    for (const [ch, t, , i] of b.each()) {
      if (P.end && i === N - 1) break;
      if (P.toms) {
        for (let q = 0; q < 8; q++) b.drum('tom', T(t + q / 2), q % 4 === 0 ? 0.85 : 0.48, d, [1, 1.35, 1, 1.6][(q + i) % 4]);
        b.drum('kick', T(t), 0.8, d);
      } else {
        for (const [q, s] of [
          [0, 0],
          [1, 1],
          [1.5, 0],
          [2, 0],
          [2.5, 1],
          [3, 1],
        ])
          b.drum(s ? 'snare' : 'kick', T(t + q), s ? 0.5 : 0.8, d);
        for (let q = 0; q < 4; q++) b.drum('hat', T(t + q), 0.25, d);
        for (const q of [1, 3]) voice(ch, 62).forEach((m, k) => rg(T(t + q) + 0.008 * k, m, 0.3, 0.8));
        if (!i) b.drum('crash', T(t), 0.35, d);
      }
      for (const [q, o] of [
        [0, 0],
        [1.5, 0],
        [2, 7],
        [3, 0],
      ])
        ba(T(t + q), low(ch.r, 33) + o, 0.5 * spb, 0.9);
      yield;
    }
    for (const n of b.tune(P.lead))
      if (P.pick && n.d >= 1) for (let q = 0; q < n.d - 1e-6; q += 0.25) ld(T(n.t) + q * spb, n.m, spb * 0.3, q ? 0.62 : 1);
      else ld(T(n.t), n.m, P.end ? 9 : b.sec(n), 1);
  },
  // ---- Thursday, polka hour
  *polka(b) {
    const { P, spb } = b,
      T = (x: number) => b.T(x),
      N = b.bars.length,
      ac = b.accordion(b.filter('lowpass', 3800, 0.5, b.bus('accordion', 1.01, 0.2)), 0.17),
      cl = b.brass(b.bus('horns', 1.26, 0.2), 0.12, 8),
      tu = b.brass(b.bus('tuba', 0.85, 0.1), 0.32, -6),
      d = b.bus('drums', 0.347, 0.15);
    for (const [ch, t, n, i, j] of b.each()) {
      if (j) continue;
      const R = low(ch.r, 31),
        F = low((ch.r + 7) % 12, 31);
      if (P.end && i === N - 1) {
        tu(T(t), R, 0.3, 0.9);
        voice(ch, 62).forEach((m) => ac(T(t), m, 0.25, 1));
        b.drum('kick', T(t), 0.9, d);
        b.drum('snare', T(t), 0.6, d);
        break;
      }
      tu(T(t), i % 2 ? F : R, 0.55 * spb, 0.7);
      tu(T(t + 1), i % 2 ? R : F > 40 ? F - 12 : F, 0.45 * spb, 0.55);
      for (const q of [0.5, 1.5])
        if (q < n * b.bars[i].length) {
          voice(ch, 60, 3).forEach((m) => ac(T(t + q), m, 0.16, 0.42));
          b.drum('snare', T(t + q), 0.35, d);
        }
      b.drum('kick', T(t), 0.6, d);
      b.drum('kick', T(t + 1), 0.45, d);
      if (i % 8 === 7) for (const q of [1, 1.25, 1.5, 1.75]) b.drum('rim', T(t + q), 0.5, d);
      if (i % 4 === 2) b.drum('spoon', T(t + 1.5), 0.4, d);
      yield;
    }
    for (const n of b.tune(P.lead)) {
      ac(T(n.t), n.m, b.sec(n) * 0.9);
      if (n.d >= 1) ac(T(n.t), b.under(n).m, b.sec(n) * 0.9, 0.6);
      if (P.two && n.d >= 0.5) cl(T(n.t), n.m - 12, b.sec(n) * 0.8, 0.8);
    }
  },
  // ---- one man, one accordion, tables pushed back
  *squeeze(b) {
    const { P, spb } = b,
      T = (x: number) => b.T(x),
      ac = b.accordion(b.filter('lowpass', 3000, 0.4, b.bus('accordion', 0.898, 0.35)), 0.2, 6),
      le = b.accordion(b.filter('lowpass', 1300, 0.4, b.bus('left', 0.728, 0.2)), 0.18, 4),
      N = b.bars.length;
    for (const [ch, t, n, i, j] of b.each()) {
      const last = P.end && i === N - 1;
      le(T(t), low(ch.b, 40), (last ? 2.6 : 0.8) * spb, 0.9);
      if (last) voice(ch, 57, 3).forEach((m) => le(T(t) + 0.02, m, 2.6 * spb, 0.5));
      else for (let q = 1; q < n; q++) voice(ch, 57, 3).forEach((m) => le(T(t + q) + b.hum(0.02), m, 0.42 * spb, j ? 0.35 : 0.45));
      yield;
    }
    for (const n of b.tune(P.lead ?? P.vox)) {
      /* he leans into the long notes */
      ac(T(n.t) + (n.d >= 2 ? 0.02 : 0) + b.hum(0.02), n.m, b.sec(n) * 0.96, n.t % b.beats === 0 ? 1 : 0.86);
      if (P.two && n.d >= 1) ac(T(n.t) + 0.01, b.under(n).m, b.sec(n) * 0.94, 0.5);
    }
  },
  // ---- the mighty Vista organ, and Mrs. Pruitt, who is not
  *organ(b) {
    const { P, spb } = b,
      T = (x: number) => b.T(x),
      N = b.bars.length,
      m = b.bus('organ', 0.785, 0.8),
      pi = b.pipes(m, 0.17),
      le = b.pipes(b.filter('highshelf', 1800, 0, b.bus('left', 0.808, 0.6), -5), 0.1),
      pd = b.pipes(b.bus('pedal', 0.51, 0.35), 0.3, 0),
      gl = b.glock(b.bus('bells', 0.208, 0.6), 0.3);
    for (const [ch, t, n, i, j] of b.each()) {
      const last = P.end && i === N - 1;
      pd(T(t), low(ch.b, 48), (last ? 4 : 0.8) * spb);
      if (!last && n > 2) pd(T(t + 2), low((ch.b + 7) % 12, 48), 0.8 * spb);
      if (last) voice(ch, 72).forEach((q) => le(T(t), q, 4 * spb));
      else for (let q = 1; q < n; q += 2) voice(ch, 72).forEach((k) => le(T(t + q), k, 0.42 * spb));
      if (!j) yield;
    }
    for (const n of b.tune(P.lead)) {
      pi(T(n.t), n.m + 12, b.sec(n));
      pi(T(n.t), b.under(n).m + 12, b.sec(n), 0.6);
      if (P.str) gl(T(n.t), n.m + 12, 0.4);
    }
  },
  // ---- the pep band: eleven of them, two of whom practise
  *march(b) {
    const { P, spb } = b,
      T = (x: number) => b.T(x),
      br = b.bus('brass', 0.971, 0.8),
      a = b.brass(br, 0.15),
      c2 = b.brass(br, 0.13, 14),
      tu = b.brass(b.bus('tuba', 0.973, 0.5), 0.32, -9),
      d = b.bus('drums', 0.324, 0.5),
      gl = b.glock(b.bus('bells', 0.225, 0.6), 0.3);
    for (const [ch, t, n, i, j] of b.each()) {
      for (let q = 0; q < n; q++) {
        b.drum('snare', T(t + q), q % 2 ? 0.55 : 0.3, d);
        if (q % 2) {
          b.drum('snare', T(t + q + 0.5), 0.3, d);
          b.drum('snare', T(t + q + 0.75), 0.25, d);
          if (!P.toms) voice(ch, 58, 3).forEach((m) => c2(T(t + q) + b.hum(0.02), m, 0.3 * spb, 0.45));
        } else {
          b.drum('tom', T(t + q), 0.7, d, 0.6);
          if (!P.toms) tu(T(t + q) + b.hum(0.02), low(q ? (ch.r + 7) % 12 : ch.r, 34), 0.7 * spb, 0.65);
        }
      }
      if (!j && !P.toms && i % 8 === 0) b.drum('crash', T(t), 0.4, d);
      if (!j) yield;
    }
    for (const n of b.tune(P.lead)) {
      a(T(n.t) + b.hum(), n.m, b.sec(n) * 0.93);
      c2(T(n.t) + b.hum(0.03) + 0.01, n.m, b.sec(n) * 0.9);
      c2(T(n.t) + b.hum(), b.under(n).m, b.sec(n) * 0.9, 0.7);
      if (n.d >= 1) gl(T(n.t) + 0.01, n.m + 12, 0.3);
    }
    yield;
    const v = b.bus('voice', 1.16, 0.5);
    yield* b.choir(v, 0.26, [
      { oct: -1, size: 1.12, vib: 0, sour: 28, late: 0.05, seed: 3 },
      { oct: -1, size: 1.2, vib: 0, sour: 34, late: 0.07, seed: 8 },
      { oct: -1, size: 0.96, vib: 0, sour: 30, late: 0.06, seed: 14 },
    ]);
  },
  // ---- a boy of eight, a toy organ, a red cassette
  *toy(b) {
    const { P, spb } = b,
      T = (x: number) => b.T(x),
      H = b.pulse(b.filter('lowpass', 2200, 0.6, b.bus('organ', 2.18, 0.1)), 0.085, 0.5);
    for (const [ch, t] of b.each()) {
      for (const m of voice(ch, 58, 3)) {
        H(T(t) + b.r() * 0.03, m, 0.7 * spb);
        H(T(t + 1) + b.r() * 0.05, m + 12, 0.35 * spb, 0.7);
        H(T(t + 2) + b.r() * 0.05, m + 12, 0.35 * spb, 0.7);
      }
      yield;
    }
    for (const n of b.tune(P.lead)) H(T(n.t), n.m, b.sec(n), 2);
    yield* b.choir(b.bus('voice', 1.36, 0.08), 0.5, [{ size: 1.26, vib: 4, air: 0.5, sour: 38, late: 0.07 }]);
  },
  // ---- ten past one in the morning
  *lounge(b) {
    const { P, spb } = b,
      T = (x: number) => b.T(x),
      ep = b.tines(b.bus('piano', 0.724, 0.4), 0.12),
      ba = b.bass(b.bus('bass', 0.508), 0.36, 1.1),
      d = b.bus('drums', 0.275, 0.2),
      wh = b.whistle(b.bus('whistle', 0.541, 0.6), 0.24);
    for (const [ch, t, n, i, j] of b.each()) {
      const V = voice(ch, 61, 5);
      V.forEach((m, k) => ep(T(t) + 0.02 * k + b.hum(), m, 1.9 * spb, 0.9));
      ba(T(t), low(ch.r, 28), 1.4 * spb);
      ba(T(t + 1.5), low(ch.r, 28), 0.4 * spb, 0.6);
      if (n > 2) {
        V.slice(1).forEach((m) => ep(T(t + 2.5) + b.hum(), m, 1.1 * spb, i % 2 ? 0.6 : 0.45));
        ba(T(t + 2), low((ch.r + 7) % 12, 28), 1.6 * spb, 0.8);
      }
      if (j) continue;
      for (let q = 0; q < 4; q++) {
        b.drum(q % 2 ? 'brush' : 'sweep', T(t + q), q % 2 ? 0.7 : 0.5, d);
        b.drum('hat', T(t + q + 0.5), 0.12, d);
      }
      yield;
    }
    for (const n of b.tune(P.lead)) wh(T(n.t) + 0.02 + b.hum(), n.m + 12, b.sec(n));
    yield;
    yield* b.choir(b.bus('voice', 1.27, 0.5), 0.3, [
      { oct: -1, size: 0.88, vib: 10, air: 0.6, seed: 4 },
      { oct: -1, size: 0.9, vib: 9, air: 0.7, part: 1, late: 0.02, seed: 15, k: 0.7 },
      { oct: -1, size: 0.84, vib: 9, air: 0.7, part: -1, late: 0.02, seed: 24, k: 0.8 },
    ]);
  },
  // ---- 1959, last dance, lights already half down
  *slow(b) {
    const { P, spb } = b,
      T = (x: number) => b.T(x),
      pn = b.piano(b.bus('piano', 0.574, 0.25), 0.18, 0.5, 6),
      ba = b.bass(b.bus('bass', 0.501), 0.34),
      d = b.bus('drums', 0.268, 0.25),
      sl = b.bus('steel', 0.43, 0.6),
      oo = b.strings(b.filter('lowpass', 1100, 0.3, b.bus('oohs', 0.504, 0.6)), 0.05, 0.25);
    for (const [ch, t, n, i, j] of b.each()) {
      const V = voice(ch, 62, 4),
        next = b.at(t + n);
      ba(T(t), low(ch.b, 33), n * 0.6 * spb);
      ba(T(t + n - 0.334), low(next.b, 33) + (next.b === ch.b ? 7 : -1), 0.3 * spb, 0.6);
      /* three to a beat */
      for (let q = 0; q < n * 3; q++) V.slice(q % 3 ? 1 : 0).forEach((m) => pn(T(t) + (q / 3) * spb + b.hum(0.008), m, 0.2, q % 3 ? 0.42 : 0.7));
      voice(ch, 67, 3).forEach((m) => oo(T(t), m, n * spb));
      if (j) continue;
      for (const q of [0, 1, 2, 3]) {
        b.drum(q % 2 ? 'brush' : 'kick', T(t + q), q % 2 ? 0.8 : 0.4, d);
        for (const k of [0, 1, 2]) b.drum('hat', T(t + q) + (k / 3) * spb, k ? 0.08 : 0.14, d);
      }
      if (P.end && i === b.bars.length - 1) V.forEach((m, k) => pn(T(t) + 0.06 * k, m + 12, 2, 0.6));
      yield;
    }
    let was = 0;
    for (const n of b.tune(P.lead)) {
      const t = T(n.t),
        g = b.gain(0, b.filter('lowpass', 2600, 0.4, sl)),
        o = b.osc(
          b.wave('steel', (k) => 1 / k ** 1.7),
          b.hz(n.m),
          t,
          b.sec(n) + 0.7,
          g,
        );
      o.frequency.setValueAtTime(b.hz(was || n.m - 2), t);
      o.frequency.setTargetAtTime(b.hz(n.m), t + 0.02, 0.055);
      b.lfo(5.2, 13, o.detune);
      b.env(g, t, 0.05, 0.22, 0.7, 0.6, b.sec(n), 0.2);
      was = n.m;
    }
    yield;
    yield* b.choir(b.bus('voice', 1.59, 0.4), 0.46, [{ oct: -1, size: 0.84, vib: 20, rate: 4.8, air: 0.4 }]);
  },
  // ---- 1967, six people in a small hot room in Detroit
  *soul(b) {
    const { P, spb } = b,
      T = (x: number) => b.T(x),
      N = b.bars.length,
      d = b.bus('drums', 0.415, 0.12),
      ba = b.bass(b.bus('bass', 0.562), 0.4, 1.3),
      gt = b.pluck(b.bus('guitar', 0.552, 0.15), 0.5, 0.85),
      pn = b.piano(b.bus('piano', 0.658, 0.15), 0.18, 0.55, 6),
      br = b.bus('brass', 0.36, 0.3),
      h1 = b.brass(br, 0.16),
      h2 = b.brass(br, 0.13, 6);
    for (const [ch, t, n, i, j] of b.each()) {
      const R = low(ch.r, 31),
        L = [
          [0, 0, 0.9],
          [1, 0, 0.35],
          [1.5, 7, 0.45],
          [2, 9, 0.4],
          [2.5, 12, 0.7],
          [3.5, ch.min ? 10 : 9, 0.4],
        ];
      if (P.end && i === N - 1) {
        ba(T(t), R, 0.4);
        voice(ch, 60).forEach((m) => pn(T(t), m, 0.5, 1.2));
        voice(ch, 67, 3).forEach((m) => h1(T(t), m, 0.35, 1));
        b.drum('kick', T(t), 1, d);
        b.drum('snare', T(t), 0.6, d);
        break;
      }
      for (const [q, o, l] of L) if (q < n) ba(T(t + q), R + o, l * spb, q ? 0.8 : 1);
      for (let q = 0; q < n; q++) {
        voice(ch, 60).forEach((m) => pn(T(t + q) + b.hum(0.006), m, 0.16, 0.6));
        if (q % 2) voice(ch, 67, 3).forEach((m, k) => gt(T(t + q) + 0.006 * k, m, 0.12, 1));
      }
      if (j) continue;
      for (let q = 0; q < 4; q++) {
        b.drum('snare', T(t + q), q % 2 ? 0.6 : 0.3, d);
        b.drum('spoon', T(t + q), q % 2 ? 0.55 : 0.2, d, 1.5);
        b.drum('hat', T(t + q + 0.5), 0.2, d);
        if (P.str) b.drum('clap', T(t + q), q % 2 ? 0.4 : 0, d);
      }
      b.drum('kick', T(t), 0.85, d);
      b.drum('kick', T(t + 1.5), 0.5, d);
      b.drum('kick', T(t + 2), 0.7, d);
      if (i % 4 === 3) for (const q of [3, 3.25, 3.5, 3.75]) b.drum('snare', T(t + q), 0.3 + (q - 3) * 0.4, d);
      yield;
    }
    for (const n of b.tune(P.lead)) {
      h1(T(n.t), n.m, b.sec(n) * 0.85);
      h2(T(n.t) + 0.008, b.under(n).m, b.sec(n) * 0.85, 0.9);
    }
    yield;
    const v = b.bus('voice', 1.59, 0.25);
    yield* b.choir(v, 0.46, [{ oct: -1, size: 0.95, vib: 14, air: 0.3, sour: 8 }]);
    yield;
    if (P.two)
      yield* b.choir(v, 0.22, [
        { oct: -1, size: 1.04, vib: 10, part: 1, late: 0.02, seed: 19, air: 0.5 },
        { size: 1.06, vib: 10, late: 0.02, seed: 27, air: 0.5 },
      ]);
  },
  // ---- 1952, a film for schools: a light orchestra that believes in concrete
  *newsreel(b) {
    const { P, spb } = b,
      T = (x: number) => b.T(x),
      st = b.strings(b.bus('strings', 0.887, 0.4), 0.06, 0.05),
      pz = b.pluck(b.bus('pizzicato', 0.6, 0.3), 0.7, 0.35),
      fl = b.recorder(b.bus('flutes', 0.387, 0.5), 0.2),
      hn = b.brass(b.bus('horns', 0.658, 0.5), 0.14),
      gl = b.glock(b.bus('bells', 0.292, 0.5), 0.3),
      d = b.bus('drums', 0.807, 0.4);
    for (const [ch, t, n, i, j] of b.each()) {
      const V = voice(ch, 62, 3);
      pz(T(t), low(ch.b, 38), 1, 1);
      if (n > 2) pz(T(t + 2), low((ch.b + 7) % 12, 38), 1, 0.8);
      for (let q = 1; q < n; q += 2) V.forEach((m) => pz(T(t + q), m, 0.4, 0.55));
      voice(ch, 55, 3).forEach((m) => hn(T(t), m, n * spb * 0.9, 0.5));
      if (!j) {
        b.drum('snare', T(t + 1), 0.16, d);
        b.drum('snare', T(t + 3), 0.16, d);
        b.drum('snare', T(t + 3.5), 0.12, d);
        if (i % 8 === 0) b.drum('crash', T(t), 0.25, d);
        yield;
      }
    }
    for (const [i, n] of b.tune(P.lead).entries()) {
      st(T(n.t), n.m, b.sec(n) * 0.95);
      st(T(n.t), n.m - 12, b.sec(n) * 0.95, 0.8);
      if (n.d <= 1) fl(T(n.t), n.m + 12, b.sec(n) * 0.9);
      if (n.t % b.beats === 0) gl(T(n.t), n.m + 12, 0.4);
      if (i % 5 === 4) yield;
    }
    if (P.beep) {
      const g = b.gain(0, b.bus('beep', 0.406)),
        t = T(b.bars.length * b.beats - 1);
      b.osc('sine', 1000, t, 0.4, g);
      b.env(g, t, 0.005, 0.32, 1, 1, 0.3, 0.01);
    }
  },
  // ---- how a tune is played on one porch. `lead` is not used: they all know how `vox` goes, and what the chords are
  *glock(b) {
    const g = b.glock(b.bus('glock', 0.511, 0.5), 0.42);
    for (const n of b.tune(b.P.vox)) g(b.T(n.t) + b.r() * 0.05, n.m + 12, 0.4, n.t % b.beats ? 0.75 : 1);
    yield;
  },
  *accordion(b) {
    const { spb } = b,
      a = b.accordion(b.filter('lowpass', 2800, 0.4, b.bus('accordion', 1.27, 0.3)), 0.2, 7);
    for (const [ch, t, n] of b.each()) {
      a(b.T(t), low(ch.b, 45), 0.8 * spb, 0.8);
      for (let q = 1; q < n; q++) voice(ch, 60, 3).forEach((m) => a(b.T(t + q) + b.hum(0.02), m, 0.5 * spb, 0.45));
      yield;
    }
  },
  *piano(b) {
    const { spb } = b,
      p = b.piano(b.bus('piano', 0.665, 0.25), 0.3, 0.6, 9);
    for (const [ch, t, n] of b.each()) {
      const V = voice(ch, 62, 3);
      p(b.T(t), low(ch.b, 33), 2 * spb, 1);
      p(b.T(t), low(ch.b, 45), 1 * spb, 0.7);
      for (let q = 0; q < n * 2; q++) p(b.T(t + q / 2) + b.hum(0.01), V[[0, 1, 2, 1, 2, 1][q % 6] % V.length] + (q > 3 ? 12 : 0), 0.8 * spb, 0.5);
      yield;
    }
  },
  *snare(b) {
    const d = b.bus('drums', 0.811, 0.35);
    for (const [, t, , i, j] of b.each()) {
      if (j) continue;
      b.drum('snare', b.T(t), 0.5, d);
      for (const q of [1, 2]) {
        b.drum('snare', b.T(t + q), 0.28, d);
        if (i % 2) b.drum('snare', b.T(t + q + 0.5), 0.16, d);
      }
      if (i % 4 === 3) for (let q = 0; q < 12; q++) b.drum('snare', b.T(t + 1.5) + q * 0.075, 0.1 + q * 0.025, d);
      yield;
    }
  },
  *hallelujah(b) {
    /* Mrs. Pruitt, everything pulled out */
    const { spb } = b,
      p = b.pipes(b.bus('organ', 0.58, 0.9), 0.13),
      ped = b.pipes(b.bus('pedal', 0.376, 0.4), 0.26, 0);
    for (const [ch, t, n] of b.each()) {
      ped(b.T(t), low(ch.b, 45), n * spb);
      voice(ch, 74, 4).forEach((m) => p(b.T(t), m, n * spb));
      yield;
    }
  },
  *brass(b) {
    const { spb } = b,
      q = b.bus('brass', 1.24, 0.6),
      h = b.brass(q, 0.17),
      h2 = b.brass(q, 0.15, 13);
    for (const [ch, t, n, i] of b.each()) {
      const V = voice(ch, 58, 3);
      V.forEach((m, k) => (k % 2 ? h2 : h)(b.T(t) + b.hum(0.03), m, n * spb * 0.94, 0.6));
      if (i % 4 === 3) V.forEach((m) => h(b.T(t + n - 1), m + 12, 0.7 * spb, 0.6));
      yield;
    }
  },
  *chip(b) {
    const { spb } = b,
      q = b.bus('chip', 1.65),
      tri = b.pulse(q, 0.22, 0.5),
      hi = b.pulse(q, 0.09, 0.125);
    for (const [ch, t, n] of b.each()) {
      tri(b.T(t), low(ch.b, 45), 0.9 * spb);
      if (n > 2) tri(b.T(t + 2), low((ch.b + 7) % 12, 45), 0.8 * spb);
      const V = voice(ch, 74, 3);
      for (let k = 0; k < n * 4; k++) hi(b.T(t) + (k / 4) * spb, V[k % V.length], 0.23 * spb, k % 4 ? 0.7 : 1);
      yield;
    }
  },
  *guitar(b) {
    const g = b.pluck(b.bus('guitar', 1.09, 0.35), 0.7, 0.55);
    for (const [ch, t, n] of b.each()) {
      /* the hand comes down on the strings when the chord changes */
      const V = voice(ch, 62, 4),
        ring = (q: number) => (n - q / 2) * b.spb;
      g(b.T(t), low(ch.b, 40), ring(0), 1);
      for (let q = 1; q < n * 2; q++) g(b.T(t + q / 2) + b.hum(0.012), V[[0, 2, 1, 3, 2, 1][q % 6] % V.length], ring(q), q % 2 ? 0.45 : 0.6);
      yield;
    }
  },
  /* the people who only came out to look: no words, a street of them */
  *street(b) {
    const { vox } = b.P,
      n = b.tune(vox).length;
    const oo = { ...b.P, ph: Array.from({ length: n }, (_, i) => (i ? 'u' : 'hu')).join(' ') },
      B = Object.assign(Object.create(b) as Band, { P: oo });
    yield* B.choir(b.bus('choir', 1.07, 0.7), 0.3, [
      { oct: -1, size: 0.86, vib: 8, sour: 22, late: 0.09, air: 0.6, seed: 2 },
      { oct: -1, size: 1.02, vib: 10, sour: 24, late: 0.08, air: 0.7, seed: 6 },
      { size: 1.06, vib: 12, sour: 20, late: 0.09, air: 0.8, seed: 12, k: 0.6 },
      { oct: -1, size: 0.94, vib: 8, sour: 26, late: 0.1, part: -1, air: 0.7, seed: 21, k: 0.7 },
    ]);
    yield;
  },
  /* one person who does not know that anybody listens */
  *hum(b) {
    const L = b.tune(b.P.vox),
      B = Object.assign(Object.create(b) as Band, { P: { ...b.P, ph: L.map((_, i) => (i ? '@m' : 'm@m')).join(' ') } });
    yield* B.choir(b.filter('lowpass', 1300, 0, b.bus('voice', 1.1, 0.12)), 0.6, [{ oct: -1, size: 1.1, vib: 7, sour: 16, late: 0.05, air: 0.7 }]);
    yield;
  },
  *whistle(b) {
    const w = b.whistle(b.bus('whistle', 0.541, 0.4), 0.3);
    for (const n of b.tune(b.P.vox) as Note[]) w(b.T(n.t) + b.hum(0.03), n.m + 12, b.sec(n));
    yield;
  },
};
