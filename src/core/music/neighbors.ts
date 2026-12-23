// What everybody in Marrow has in the house, and how they play Linnea's refrain on it. One arrangement each: a few seconds of somebody.
// They all know how the tune goes (`vox`) and what the chords are. In episode eight they fall in one after the other, each from their own porch (porches.ts).
// They may fall in anywhere: nobody is silent for more than two bars.
import type { Medium } from '../songs';
import type { Band } from './band';
import { noise, sing, type Sung, type Voice } from './singer';
import type { Style } from './styles';
import { hz, low, voice } from './theory';
/** the tune in seconds. `on`: how long a note may ring where nothing stops it (not into its neighbor), `end`: it belongs to the second half of its line */
const tune = (b: Band, up = 0) =>
  b.tune(b.P.vox ?? b.P.lead).map((n, i, l) => ({
    t: b.T(n.t),
    d: b.sec(n),
    m: n.m + up,
    k: n.t % b.beats ? 0.85 : 1,
    on: b.sec(n) + (Math.abs((l[i + 1]?.m ?? 0) - n.m) === 1 ? 0 : 1.6),
    end: n.t % (4 * b.beats) >= 2 * b.beats && n.t % (4 * b.beats) < 4 * b.beats - 1,
    /** the note under it that goes with the chord */
    under: b.under(n).m,
  }));
/** the band with other sounds instead of the words, or with only some of the four lines */
const sung = (b: Band, first: string, rest: string, lines = [0, 1, 2, 3]) => {
  const L = b.tune(b.P.vox ?? b.P.lead).filter((n) => lines.includes(Math.floor((n.t + 1) / (4 * b.beats))));
  return Object.assign(Object.create(b) as Band, {
    P: { ...b.P, vox: b.P.vox ?? b.P.lead, ph: L.map((_, i) => (i ? rest : first)).join(' ') },
    tune: () => L,
  });
};
/** how fine a recording has to be, in Hz: they stand on the other side of a street, and these have nothing up there that anybody would miss */
export const FINE: Record<string, number> = {
  squeeze: 16000,
  ...Object.fromEntries(
    'hum couple sisters bench street tuba foghorn whistle keys piano saw glasses accordion hallelujah brass comb'.split(' ').map((k) => [k, 11025]),
  ),
};
/** how far each of them is turned up, so that all are equally loud: -26 LUFS alone on a porch, three meters away. `tests/music.mjs porches` measures it */
export const LEVEL: Record<string, number> = {
  glock: 3.47,
  cups: 3.24,
  snare: 4.59,
  kantele: 2.4,
  couple: 2.79,
  beeps: 8.13,
  sisters: 2.57,
  whistle: 2.65,
  keys: 5.79,
  clocks: 5.89,
  mandolin: 11.9,
  piano: 3.47,
  hum: 2.74,
  harmonica: 2.88,
  bench: 4.37,
  saw: 1.52,
  buckets: 3.36,
  squeeze: 4.07,
  train: 9.77,
  chip: 3.88,
  pins: 4.17,
  kyle: 7.41,
  connie: 1.97,
  tuba: 2.4,
  foghorn: 2.11,
  glasses: 3.94,
  recorder: 1.93,
  guitar: 3.8,
  accordion: 3.27,
  hallelujah: 2.66,
  brass: 3.16,
  comb: 0.822,
  street: 3.05,
  parlor: 3.59,
};
export const NEIGHBORS: Record<string, Style> = {
  /** Posy, six, on toy bars of steel */
  *glock(b) {
    const g = b.glock(b.bus('glock', 0.511, 0.5), 0.42);
    for (const n of tune(b, 12)) g(n.t + b.r() * 0.05, n.m, 0.4, n.k === 1 ? 1 : 0.75);
    yield;
  },
  /** Mr. Koski has a kantele, strings on a box, that came over the sea in a suitcase. Nobody stops the strings */
  *kantele(b) {
    const k = b.kantele(b.bus('kantele', 1, 0.45), 0.5),
      lead = tune(b, 12);
    yield* b.strung([...lead.map((n) => n.m), ...[...b.each()].flatMap(([ch]) => [low(ch.b, 45), ...voice(ch, 69, 4)])]);
    for (const [ch, t, n] of b.each()) {
      k(b.T(t), low(ch.b, 45), (n + 0.1) * b.spb, 0.6);
      if (n > 2) voice(ch, 69, 4).forEach((m, i) => k(b.T(t + 1) + i * 0.09, m, 1.9 * b.spb - i * 0.09, 0.3));
      yield;
    }
    for (const n of lead) k(n.t + b.hum(0.012), n.m, n.on, n.k);
    yield;
  },
  /** Fern: coffee cups filled to different heights, and a spoon */
  *cups(b) {
    const c = b.chime(b.bus('cups', 1, 0.3), 0.22, 4.1, 1.3),
      d = b.bus('spoon', 0.3, 0.2);
    for (const [, t, , i, j] of b.each()) {
      if (j) continue;
      if (i % 2) for (const q of [1, 2]) b.drum('spoon', b.T(t + q) + b.hum(), 0.35, d, 1.4);
      yield;
    }
    for (const n of tune(b, 12)) c(n.t + b.hum(0.02), n.m, Math.min(n.on, n.d + 0.2), n.k);
    yield;
  },
  /** Deputy Gil: the drum from the Fourth of July */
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
  /** Dez: a computer with one voice, exactly on the beat */
  *beeps(b) {
    const p = b.pulse(b.bus('beeps', 1), 0.16, 0.5);
    for (const n of tune(b, 12)) p(n.t, n.m, n.d * 0.5);
    yield;
  },
  /** Curtis: every machine in the arcade at once, on free play */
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
  /** June, who does not know that anybody listens */
  *hum(b) {
    yield* sung(b, 'm@m', '@m').choir(b.filter('lowpass', 1300, 0, b.bus('voice', 1.1, 0.12)), 0.6, [
      { oct: -1, size: 1.1, vib: 7, sour: 16, late: 0.05, air: 0.7 },
    ]);
    yield;
  },
  /** Toby: a comb and a piece of sandwich paper. He is nine and gives it everything */
  *comb(b) {
    const paper = b.amp(7, b.filter('peaking', 1900, 1.2, b.filter('highpass', 380, 0.6, b.bus('comb', 0.4, 0.2)), 9));
    yield* sung(b, 'du', 'u').choir(paper, 0.9, [{ size: 1.26, vib: 14, sour: 34, late: 0.05, air: 0.05, seed: 9 }]);
    yield;
  },
  *whistle(b) {
    const w = b.whistle(b.bus('whistle', 0.541, 0.4), 0.3);
    for (const n of tune(b, 12)) w(n.t + b.hum(0.03), n.m, n.d);
    yield;
  },
  /** Mrs. Nyholm, everything pulled out */
  *hallelujah(b) {
    const { spb } = b,
      p = b.pipes(b.bus('organ', 0.58, 0.9), 0.13),
      ped = b.pipes(b.bus('pedal', 0.376, 0.4), 0.26, 0);
    for (const [ch, t, n] of b.each()) {
      ped(b.T(t), low(ch.b, 45), n * spb);
      voice(ch, 74, 4).forEach((m) => p(b.T(t), m, n * spb));
      yield;
    }
  },
  /** the pep band, as many as have found their shoes */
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
  /** Swede Moen: his left hand and the bellows. The tune he leaves to the others */
  *accordion(b) {
    const { spb } = b,
      a = b.accordion(b.filter('lowpass', 2800, 0.4, b.bus('accordion', 1.27, 0.3)), 0.2, 7);
    for (const [ch, t, n] of b.each()) {
      a(b.T(t), low(ch.b, 45), 0.8 * spb, 0.8);
      for (let q = 1; q < n; q++) voice(ch, 60, 3).forEach((m) => a(b.T(t + q) + b.hum(0.02), m, 0.5 * spb, 0.45));
      yield;
    }
  },
  /** a piano a long way off, at the other end of a telephone */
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
  /** the Whitlocks sing in church, and know the words */
  *couple(b) {
    const v = b.bus('voice', 1.2, 0.35);
    yield* b.choir(v, 0.42, [{ oct: -1, size: 0.97, vib: 24, air: 0.3, seed: 4 }]);
    yield* b.choir(v, 0.34, [{ oct: -1, part: -1, size: 0.82, vib: 9, air: 0.35, late: 0.03, seed: 17 }]);
    yield;
  },
  /** Helmi and Lempi Aho, one house, not a word since 1951. One hums a line, the other hums a line, and then */
  *sisters(b) {
    const v = b.filter('lowpass', 1500, 0, b.bus('voice', 1.2, 0.15)),
      hum = (lines: number[], o: Voice & { part?: -1 }) =>
        sung(b, 'm@m', '@m', lines).choir(v, 0.55, [{ oct: -1, vib: 26, sour: 14, air: 0.6, ...o }]);
    yield* hum([0, 2, 3], { size: 1.02, seed: 3 });
    yield* hum([1], { size: 0.96, seed: 14 });
    yield* hum([2, 3], { size: 0.96, seed: 15, part: -1 });
    yield;
  },
  /** Armand Peltier: ninety-four clocks, all right but one */
  *clocks(b) {
    const d = b.bus('ticks', 0.5, 0.25),
      c = b.chime(b.bus('chimes', 0.7, 0.6), 0.2, 2.76, 1.1);
    for (const [ch, t, , i, j] of b.each()) {
      if (j) continue;
      for (let q = 0; q < b.beats * 2; q++)
        for (let k = 0; k < 3; k++)
          b.drum(k ? 'tick' : 'block', b.T(t + q / 2) + b.r() * 0.03, (q % 2 ? 0.12 : 0.3) * (k ? 0.6 : 0.4), d, 0.8 + k * 0.45 + (q % 2) * 0.15);
      const V = voice(ch, 78, 3);
      V.forEach((m, k) => c(b.T(t) + k * 0.05, m, 1.1, 0.6));
      /* that one */
      if (i % 4 === 3) c(b.T(t) + 0.8, V[0] + 12, 0.8, 0.5);
      yield;
    }
  },
  /** Lou the baker is up anyway: her father's mandolin */
  *mandolin(b) {
    const m = b.pluck(b.bus('mandolin', 1, 0.3), 0.5, 0.95);
    for (const [i, n] of tune(b, 12).entries()) {
      const k = Math.max(1, Math.round(n.d / 0.105)),
        s = n.d / k;
      for (let q = 0; q < k; q++) m(n.t + q * s + b.hum(0.006), n.m, s * 1.3, q ? 0.4 + 0.3 * Math.sin((Math.PI * q) / k) : n.k);
      if (i % 4 === 3) yield;
    }
    yield;
  },
  /** Mrs. Kivela: a saw from the wall of the store, and a bow. It slides, it cannot help it. She keeps to the notes above the tune */
  *saw(b) {
    const g = b.gain(0, b.bus('saw', 0.5, 0.9)),
      o = b.osc('sine', hz(81), 0, b.T(b.bars.length * b.beats) + 1.4, g);
    b.lfo(5.6, 24, o.detune);
    let was = 81;
    for (const [ch, t, n] of b.each()) {
      was = voice(ch, 81, 4).reduce((a, m) => (Math.abs(m - was) < Math.abs(a - was) ? m : a));
      o.frequency.setTargetAtTime(hz(was), Math.max(0, b.T(t) - 0.04), 0.07);
      g.gain.setTargetAtTime(0.5, b.T(t), 0.2);
      g.gain.setTargetAtTime(0.3, b.T(t + n * 0.6), 0.25);
      yield;
    }
    g.gain.setTargetAtTime(0, b.T(b.bars.length * b.beats), 0.2);
  },
  /** Arvo Kivela: three paint buckets and the lid of a fourth */
  *buckets(b) {
    const d = b.bus('buckets', 0.7, 0.3);
    for (const [, t, , i, j] of b.each()) {
      if (j) continue;
      /* plastic: more of a tock than a boom */
      const hit = (q: number, v: number, r: number) => (b.drum('tom', b.T(t + q), v * 0.55, d, r), b.drum('block', b.T(t + q), v * 1.3, d, r * 0.62));
      hit(0, 0.9, 0.75);
      hit(1.5, 0.45, 1.1);
      for (const q of [1, 2, 2.5]) b.drum('rim', b.T(t + q) + b.hum(), q > 2 ? 0.2 : 0.4, d, 0.8);
      if (i % 4 === 3) [2, 2.25, 2.5, 2.75].forEach((q, k) => hit(q, 0.5 + k * 0.1, 1.5 - k * 0.2));
      yield;
    }
  },
  /** Vera Niemi, who is Windrow: twenty winters in the cab of a snowplow */
  *harmonica(b) {
    const hand = b.gain(0.8, b.filter('lowpass', 3000, 0.8, b.bus('harmonica', 1, 0.3))),
      h = b.accordion(hand, 0.2, 2);
    b.lfo(4.4, 0.25, hand.gain);
    for (const n of tune(b)) {
      h(n.t + 0.01, n.m, n.d * 0.96, n.k);
      if (n.d > 0.9) h(n.t + 0.03, n.under, n.d * 0.9, 0.5);
    }
    yield;
  },
  /** Toivo and the old men in front of the barber's. None of them would call it singing */
  *bench(b) {
    const L: Sung[] = [];
    for (const [ch, t, n] of b.each()) {
      L.push({ t: b.T(t), d: 0.9 * b.spb, m: low(ch.b, 40), ph: 'dUm' });
      for (let q = 1; q < n; q++) L.push({ t: b.T(t + q), d: 0.4 * b.spb, m: low((ch.r + 7) % 12, 43), ph: 'dV', v: 0.7 });
    }
    const v = b.bus('voice', 1.2, 0.25);
    for (const o of [
      { size: 0.8, seed: 3 },
      { size: 0.84, seed: 8, sour: 26, late: 0.05 },
    ])
      yield* sing(b.c, v, L, 0.4, { vib: 5, sour: 16, air: 0.4, ...o });
    yield;
  },
  /** Dot Beaudry, lane three: it rolls for a bar, and gets there on the beat */
  *pins(b) {
    const d = b.bus('pins', 0.8, 0.5),
      roll = b.gain(0, b.filter('lowpass', 240, 0.8, d)),
      s = b.c.createBufferSource(),
      strike = (t: number) => {
        b.drum('thud', t, 0.8, d);
        for (let k = 0; k < 11; k++) b.drum(k % 3 ? 'block' : 'spoon', t + b.r() ** 2 * 0.35, 0.3 + b.r() * 0.35, d, 0.6 + b.r() * 0.7);
      };
    s.buffer = noise(b.c);
    s.loop = true;
    s.connect(roll);
    s.start(0);
    for (const [, t, , i, j] of b.each()) {
      if (j) continue;
      if (i % 2) {
        roll.gain.setTargetAtTime(0.5, b.T(t), 0.4);
        roll.gain.setTargetAtTime(0, b.T(t + b.beats), 0.02);
      } else strike(b.T(t));
      yield;
    }
  },
  /** Kyle and Connie are not talking. Everybody hears about it, one half at a time: he begins every line */
  *kyle(b) {
    const g = b.pluck(b.amp(5, b.filter('lowpass', 2500, 0.9, b.bus('guitar', 0.3, 0.3))), 0.5, 0.9);
    for (const n of tune(b)) if (!n.end) g(n.t, n.m, Math.min(1.19, n.d * 0.98), n.k);
    yield;
  },
  /** and she ends it */
  *connie(b) {
    const f = b.recorder(b.bus('flute', 0.9, 0.4), 0.26);
    for (const n of tune(b, 12)) if (n.end) f(n.t, n.m, n.d, n.k);
    yield;
  },
  /** Arlo Laine, sixth grade */
  *recorder(b) {
    const r = b.recorder(b.bus('recorder', 0.8, 0.25), 0.26, 12);
    for (const n of tune(b, 12)) r(n.t + 0.04 * b.r(), n.m, n.d * 0.92, n.k);
    yield;
  },
  /** the mayor played this in school, and has never said so */
  *tuba(b) {
    const u = b.brass(b.bus('tuba', 1, 0.25), 0.3, -6);
    for (const [ch, t, n, i, j] of b.each()) {
      u(b.T(t), low(ch.b, 33), n * b.spb * 0.6);
      /* and for everybody who listens on a telephone, the same an octave up */
      u(b.T(t), low(ch.b, 33) + 12, n * b.spb * 0.5, 0.6);
      if (!j && i % 4 === 3) u(b.T(t + b.beats - 1), low((ch.b + 7) % 12, 33), 0.5 * b.spb, 0.7);
      yield;
    }
  },
  /** Captain Lund: the horn on the pier has one note, and he knows where it fits */
  *foghorn(b) {
    const h = b.brass(b.filter('lowpass', 520, 0.7, b.bus('foghorn', 1, 0.8)), 0.3, 0, 0),
      A = b.bars[0][0].r;
    for (const [, t, n, i, j] of b.each()) {
      if (!j && i % 2 === 0) for (const at of [33, 45]) h(b.T(t), low(A, at), n * b.spb);
      yield;
    }
  },
  /** Dr. Aalto: the good glasses, and a wet finger */
  *glasses(b) {
    const out = b.bus('glasses', 0.6, 0.8);
    for (const [ch, t, n] of b.each()) {
      voice(ch, 84, 3).forEach((m, k) => {
        const g = b.gain(0, out),
          at = b.T(t) + k * 0.13;
        b.osc('sine', hz(m), at, n * b.spb + 0.9, g, b.hum(10));
        b.osc('sine', hz(m) * 2.32, at, n * b.spb + 0.9, b.gain(0.06, g));
        b.env(g, at, 0.35, 0.1, 1, 1, n * b.spb * 0.85, 0.2);
      });
      yield;
    }
  },
  /** Vic, and Tina with all her television sets: an electric piano that has been up since midnight */
  *keys(b) {
    const e = b.tines(b.bus('keys', 0.8, 0.35), 0.13);
    for (const [ch, t, n] of b.each()) {
      e(b.T(t), low(ch.b, 45), n * b.spb * 0.9, 0.8);
      for (let q = 1; q < n; q++) voice(ch, 64, 3).forEach((m, k) => e(b.T(t + q) + k * 0.012, m, (q > 1 ? 0.6 : 0.8) * b.spb, 0.5 - q * 0.05));
      yield;
    }
  },
  /** Onni Salmela has lit the whole valley, as it was, and the train is on time */
  *train(b) {
    const d = b.bus('train', 0.6, 0.2),
      w = b.recorder(b.bus('whistle', 0.4, 0.6), 0.2, 10);
    for (const [ch, t, , i, j] of b.each()) {
      if (j) continue;
      for (let q = 0; q < b.beats * 2; q++) b.drum('brush', b.T(t + q / 2), q ? 0.26 : 0.5, d, 1.2 + (q % 2) * 0.3);
      if (i % 4 === 3) for (const q of [1, 2]) voice(ch, 81, 2).forEach((m) => w(b.T(t + q), m, (q > 1 ? 0.8 : 0.3) * b.spb, 0.8));
      yield;
    }
  },
  /** Mr. Brandt, last of all: his wife's piano. Nobody has opened it for years, and it has all its notes */
  *parlor(b) {
    const p = b.piano(b.bus('piano', 0.6, 0.4), 0.26, 0.62, 17);
    for (const [ch, t, n] of b.each()) {
      p(b.T(t), low(ch.b, 33), n * b.spb);
      p(b.T(t), low(ch.b, 45), 0.8 * b.spb, 0.7);
      for (let q = 1; q < n; q++) voice(ch, 60, 4).forEach((m) => p(b.T(t + q) + b.hum(0.012), m, 0.7 * b.spb, 0.4));
      yield;
    }
    for (const [i, n] of tune(b).entries()) {
      p(n.t, n.m, n.d + 0.1, n.k);
      p(n.t + 0.01, n.m + 12, n.d + 0.1, 0.8);
      if (i % 6 === 5) yield;
    }
    yield;
  },
  /** the people who only came out to look: no words, a street of them */
  *street(b) {
    yield* sung(b, 'hu', 'u').choir(b.bus('choir', 1.07, 0.7), 0.3, [
      { oct: -1, size: 0.86, vib: 8, sour: 22, late: 0.09, air: 0.6, seed: 2 },
      { oct: -1, size: 1.02, vib: 10, sour: 24, late: 0.08, air: 0.7, seed: 6 },
      { size: 1.06, vib: 12, sour: 20, late: 0.09, air: 0.8, seed: 12, k: 0.6 },
      { oct: -1, size: 0.94, vib: 8, sour: 26, late: 0.1, part: -1, air: 0.7, seed: 21, k: 0.7 },
    ]);
    yield;
  },
};
/** who plays what: an arrangement, and if that is not the porch itself, what it comes out of and how much that has to be turned down. The names are those of `LIGHTS` and of the cast */
export const PORCH: Record<string, string | [string, Medium, number]> = {
  posy: 'glock',
  fern: 'cups',
  gil: 'snare',
  koski: 'kantele',
  dunn: ['hum', 'phone', 0.87],
  whitlock: 'couple',
  dez: 'beeps',
  aho: 'sisters',
  wally: ['whistle', 'drivein', 0.55],
  tina: 'keys',
  peltier: 'clocks',
  lou: 'mandolin',
  tierney: ['piano', 'phone', 1],
  della: 'hum',
  vera: 'harmonica',
  toivo: 'bench',
  kivela: 'saw',
  arvo: 'buckets',
  corinne: 'squeeze',
  onni: 'train',
  curtis: ['chip', 'cabinet', 0.8],
  dot: 'pins',
  kyle: 'kyle',
  connie: 'connie',
  hale: 'tuba',
  lund: 'foghorn',
  aalto: 'glasses',
  laine: 'recorder',
  ruiz: 'guitar',
  swede: 'accordion',
  nyholm: 'hallelujah',
  school: 'brass',
  june: 'hum',
  toby: 'comb',
  ray: 'guitar',
  vic: 'keys',
  street: 'street',
  brandt: 'parlor',
};
/** members of a family, and other names for the same porch */
const SAME: Record<string, string> = {
  lorraine: 'whitlock',
  marcus: 'whitlock',
  helmi: 'aho',
  lempi: 'aho',
  mayor: 'hale',
  nora: 'laine',
  arlo: 'laine',
  ines: 'ruiz',
  marisol: 'school',
  tomas: 'ruiz',
  ostrander: 'school',
  nettie: 'posy',
  rose: 'della',
  tess: 'della',
  reino: 'wally',
  pelto: 'wally',
  urho: 'toivo',
};
/** what somebody plays: `who` is a person, or the arrangement itself. Whoever is not in the list picks something that is lying about, and always the same */
export const plays = (who: string): [string, Medium, number] => {
  const q =
    who in NEIGHBORS || who === 'squeeze'
      ? who
      : (PORCH[who] ?? PORCH[SAME[who]] ?? ['hum', 'guitar', 'whistle', 'recorder', 'glock'][[...who].reduce((a, c) => a + c.charCodeAt(0), 0) % 5]);
  return typeof q === 'string' ? [q, 'air', 1] : [q[0], q[1], q[2] ?? 1];
};
