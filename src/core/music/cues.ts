// The score, cue by cue. Almost everything grows out of Wren's five bells: A E D B C.
//   chords and tunes are written as in the songs (theory.ts); 'Z' is the ending; `bar` says who plays what in one bar.
// The phrase never comes home (A E D B A) before the last episode: only `final` and Linnea's record may do that.
import type { Inst } from './bank';
import type { Bar, Cue } from './cue';
import { inChord, low, voice, type Chord } from './theory';
// ---- habits that many cues share
/** the tune of this bar, `up` semitones higher */
export const sing = (b: Bar, who: Inst, up = 0, v = 1, long = 1, layer = 0) => {
  for (const n of b.tune) b.play(who, n.t, n.m + up, n.d * long, v * (n.t ? 0.92 : 1), layer);
};
/** the chords of the bar: chord, beat it comes on, how many beats. The same chord written twice is one long one */
const chords = (b: Bar) => {
  const L = b.beats / b.ch.length,
    o: [Chord, number, number][] = [];
  b.ch.forEach((c, i) => {
    const p = o[o.length - 1];
    if (p?.[0] === c) p[2] += L;
    else o.push([c, i * L, L]);
  });
  return o;
};
/** the theme on the kantele: at its own height and an octave above, and under every first beat a hand across the open strings */
export const pluck = (b: Bar, v = 1, long = 1.35) => {
  sing(b, 'kantele', 0, 0.8 * v, long);
  sing(b, 'kantele', 12, 0.62 * v, long);
  if (b.n % 2 === 0) [0, 7, 12].forEach((x, i) => b.play('kantele', 0.09 * (i + 1), low(b.c.r, 55) + x, 4, (0.3 - 0.04 * i) * v));
};
/** every chord of the bar, held */
export const hold = (b: Bar, who: Inst, at: number, n = 3, v = 1, layer = 0) => {
  for (const [c, q, d] of chords(b)) for (const m of voice(c, at, n)) b.play(who, q, m, d * 1.02, v, layer);
};
/** the lowest note of every chord */
export const root = (b: Bar, who: Inst, from: number, v = 1, long = 0.9) => {
  for (const [c, q, d] of chords(b)) b.play(who, q, low(c.b, from), d * long, v);
};
/** the chord at a beat of the bar */
export const chordAt = (b: Bar, q: number): Chord => b.ch[Math.min(b.ch.length - 1, Math.floor((q / b.beats) * b.ch.length + 1e-6))];
/** one, two-three */
const lilt = (b: Bar, who: Inst, mid: number, v = 1) => {
  for (let q = 1; q < b.beats; q++) voice(chordAt(b, q), mid, 3).forEach((m) => b.play(who, q, m, 0.9, v * (q === 2 ? 0.86 : 1)));
};
/** a broken chord in eighths; the pattern counts up through the chord and into the next octave */
const roll = (b: Bar, who: Inst, mid: number, pat: number[], v = 1, step = 0.5) =>
  pat.forEach((k, i) => {
    if (k < 0) return;
    const V = voice(chordAt(b, i * step), mid, 4);
    b.play(who, i * step, V[k % V.length] + 12 * Math.floor(k / V.length), step * 2.4, v * (i ? 0.82 : 1));
  });
// ---- the lamplighter
/** layers over any cue in four: a heart (and later twice as fast), wings, and the light that is wrong. `u`: how many beats one step of half a second is */
export const danger = (b: Bar, u = 1, root = 9) => {
  const N = Math.round(b.beats / u),
    A = low(root, 45);
  for (let i = 0; i < N; i++) {
    const q = i * u,
      s = i % 4;
    if (s === 0) b.hit('heart', q, 2.2, 1, 1);
    if (s === 2) b.hit('heart', q, 1.6, 1.05, 4);
    if (i % 2) b.hit('tick', q, 1.3, 0.9 + (i % 3) * 0.12, 2);
    b.hit('low', q, s ? 0.42 : 0.9, s ? 1.5 : 1, 3);
    if (i % 2 === 0) b.hit('tom', q + u / 2, 0.26, 1.3, 3);
  }
  /* wings: a cluster that shivers */
  for (const [m, k] of [
    [A + 24, 2.5],
    [A + 25, 2.5],
    [A + 30, 2],
  ])
    b.play('strings', 0, m + (b.all % 4 > 1 ? 1 : 0), b.beats, k, 2);
  /* the wrong light: Wren's bells, low, and the last of them is wrong */
  const odd = (b.all * N) % 16;
  for (const [x, m] of [
    [0, 0],
    [4, 7],
    [6, 5],
    [10, 2],
    [12, 1],
  ])
    if (x >= odd && x < odd + N) {
      b.play('horn', (x - odd) * u, A + 12 + m, (x === 12 ? 4 : 2) * u, 3, 3);
      b.play('bell', (x - odd) * u, A + 24 + m, 4 * u, 3, 3);
    }
};
/** `k`: how much louder than the cue itself */
export const layers = (k = 1): [number, number, number][] => [
  [0.1, 0.45, 0.9 * k],
  [0.35, 0.7, k],
  [0.6, 1, k],
  [0.45, 0.6, 0.9 * k],
];
export const CUES: Record<string, Cue> = {
  // ---- the theme, on the porch
  title: {
    bpm: 100,
    beats: 3,
    key: 'Am',
    form: 'Q A B C D A2 B2 D2',
    ch: {
      Q: 'Am | Am | Am | Am',
      A: 'Am | G | C | E',
      B: 'F | G7/F | C/E | E7',
      C: 'F | G | C/E | Am',
      D: 'Dm | Dm6/F | Am/E | E7',
      Z: 'Dm | E7 | Am | Am',
    },
    tune: {
      Q: 'a4:2 e5 | d5:2 b4 | c5:3 | -:3',
      A: 'a4:2 e5 | d5:2 b4 | c5:3 | -:3',
      B: 'c5:2 g5 | f5:2 d5 | e5:3 | -:3',
      C: 'f5:2 e5 | f5:2 g5 | a5:2 g5 | e5:2 c5',
      D: 'a4:2 e5 | d5:2 b4 | c5:3 | b4:3',
      Z: 'a4:2 e5 | d5:2 b4 | c5:3 | -:3',
    },
    seats: { felt: [0.8], kantele: [1.1], strings: [1.1], pad: [0.65], bass: [0.48], reed: [1.1], oo: [0.7] },
    arc: { Q: 0.85, A: 0.8, B: 0.95, C: 1.15, D: 0.85, A2: 0.85, B2: 1, D2: 0.75, Z: 0.7 },
    v: 1.25,
    bar: (b) => {
      if (b.sec === 'Q') {
        if (!b.n) for (const m of [45, 52, 57]) b.play('pad', 0, m, 12, 1);
        pluck(b, 1);
        sing(b, 'felt', 0, 0.5, 1.6);
        return;
      }
      root(b, 'bass', 33, 0.9);
      lilt(b, 'felt', b.turn > 1 ? 67 : 64, 0.42);
      hold(b, 'pad', 57, 3, 0.5);
      if (b.sec === 'Z') {
        sing(b, 'felt', 0, 0.8, 1.5);
        pluck(b, 0.8);
        return;
      }
      if (b.turn > 1) sing(b, 'reed', 0, 1);
      else sing(b, 'strings', 0, 1.1, 1.05);
      sing(b, 'kantele', 12, b.sec === 'C' ? 0.5 : 0.8, 1.3);
      if (b.sec === 'B' || b.sec === 'C') hold(b, 'oo', 64, 3, 0.6);
    },
  },
  // ---- Marrow in the evening: kitchens, bicycles, sprinklers
  town: {
    bpm: 120,
    beats: 3,
    key: 'C',
    form: 'A A2 B A3 C',
    rest: [45, 85],
    ch: {
      A: 'C | Dm | C/E | F | Em | Am | F | G',
      B: 'Am | Em | F | C | Dm | Am | D7 | G7',
      C: 'F | G | C/E | Am | Dm7 | G7 | C | C',
      Z: 'F | G7 | C | C',
    },
    tune: {
      A: 'c5:2 g5 | f5:2 d5 | e5:3 | - c5 d5 | e5:2 b4 | c5:2 a4 | g4:3 | -:3',
      B: 'e5:2 d5 | b4:3 | c5:2 a4 | g4:3 | f4 a4 d5 | c5:2 a4 | f#4 a4 c5 | b4:3',
      C: 'a4 c5 f5 | e5:2 d5 | g5:2 e5 | c5:3 | a4 d5 c5 | b4:2 d5 | c5:3 | -:3',
      Z: 'a4 c5 a4 | b4:2 d5 | c5:3 | -:3',
    },
    seats: { felt: [0.8], kantele: [1.1], pizz: [0.38], reed: [1.5], strings: [0.7], hits: [1] },
    v: 0.69,
    arc: { A: 0.9, A2: 1, B: 1.05, A3: 1.1, C: 1, Z: 0.85 },
    bar: (b) => {
      root(b, 'pizz', 36, 1);
      if (b.n % 2 && b.sec !== 'Z') b.play('pizz', 2, low((b.c.b + 7) % 12, 36), 0.7, 0.6);
      lilt(b, 'felt', 62, 0.4);
      if (b.sec === 'A' && b.turn === 2) sing(b, 'reed', -12, 1, 0.95);
      else if (b.sec === 'B') {
        sing(b, 'felt', 0, 1, 1.2);
        hold(b, 'strings', 60, 3, 0.6);
      } else sing(b, 'kantele', 0, 1, 1.3);
      if (b.turn === 3) sing(b, 'reed', -12, 0.6, 0.95);
      if (b.sec === 'C') hold(b, 'strings', 64, 3, 0.7);
      if (b.sec !== 'B' && b.sec !== 'Z' && b.turn > 1) for (const q of [1, 2]) b.hit('brush', q, 0.35);
    },
  },
  // ---- something is beautiful and should not be there
  wonder: {
    bpm: 63,
    beats: 4,
    key: 'F',
    form: 'A B A2 C',
    rest: [30, 60],
    ch: { A: 'Fmaj7 | G/F Fmaj7 | Em7 | Am7', B: 'Dm7 | G | C/E | Fmaj7', C: 'Bbmaj7 | C/Bb Bbmaj7 | Am7 | Dm7', Z: 'Gm7 C | Fmaj7' },
    tune: {
      A: 'a4:1.5 e5:1.5 d5 | b4:2 c5:2 | -:4 | -:4',
      A2: 'a4:1.5 e5:1.5 d5 | b4:2 c5:2 | - e5 g5 b5 | a5:4',
      B: 'c5:1.5 g5:1.5 f5 | d5:2 e5:2 | -:4 | -:4',
      C: 'd5:1.5 a5:1.5 g5 | e5:2 f5:2 | -:4 | - a4 d5 e5',
      Z: 'bb4:2 e5:2 | c5:4',
    },
    seats: { glass: [1.6], glock: [1.4, 0.5], pad: [0.58], oo: [0.8], felt: [0.8], strings: [0.7], bell: [0.75] },
    v: 0.67,
    arc: { A: 0.75, B: 0.95, A2: 0.9, C: 1.25, Z: 0.8 },
    bar: (b) => {
      hold(b, 'pad', 57, 4, 0.8);
      root(b, 'pad', 41, 0.8, 1);
      hold(b, 'oo', 64, 3, 0.75);
      sing(b, 'glass', 12, 1, 2);
      /* and once more, further away */
      for (const n of b.tune) b.play('glock', n.t + 0.75, n.m + 24, 1, 0.45);
      if (!b.tune.length) roll(b, 'felt', 69, [-1, 2, 1, 3, 2, 1, -1, -1], 0.5);
      if (b.turn > 1 && !b.n) b.play('bell', 0, 57, 8, 0.7);
      if (b.sec === 'C') hold(b, 'strings', 70, 2, 0.7);
    },
  },
  // ---- June at the piano, if there were a piano
  sad: {
    bpm: 65.2,
    beats: 3,
    key: 'Dm',
    form: 'A B A2 C',
    rest: [40, 80],
    ch: {
      A: 'Dm | C | Bb | A | Bb/D | F/C | Gm6/Bb | A7',
      B: 'Gm | Dm/F | Dm/A Dm/A A7 | Dm | Bb | F | Gm | A7',
      C: 'Bb | C | F | Dm C | Gm | A7 | Dm | Dm',
      Z: 'Gm | A7 | Dm | Dm',
    },
    tune: {
      A: 'd4:2 a4 | g4:2 e4 | f4:3 | -:3 | d4:2 bb4 | a4:2 g4 | e4:3 | c#4:3',
      B: 'bb4:2 a4 | f4:3 | g4 f4 e4 | d4:3 | d5:2 c5 | a4:3 | bb4 a4 g4 | a4:3',
      C: 'd5:2 f5 | e5:2 c5 | a4:3 | - d4 e4 | f4:2 g4 | e4:2 c#4 | d4:3 | -:3',
      Z: 'g4 f4 e4 | c#4:2 e4 | d4:3 | -:3',
    },
    seats: { felt: [1.1], reed: [0.8], strings: [0.65], oo: [0.56], kantele: [1] },
    v: 0.68,
    arc: { A: 0.9, B: 1, A2: 0.95, C: 1.15, Z: 0.85 },
    bar: (b) => {
      const V = (q: number) => voice(chordAt(b, q), 55, 3);
      b.play('felt', 0, low(b.c.b, 38), 2.9, 0.62);
      if (b.sec === 'Z' && b.n > 1) {
        if (b.n === 2) V(0).forEach((m, i) => b.play('felt', 0.12 * i, m, 5, 0.5));
        sing(b, 'felt', 12, 0.9, 2);
        return;
      }
      b.play('felt', 1, V(1)[0], b.ch.length > 2 ? 0.95 : 1.9, 0.4);
      b.play('felt', 2, V(2)[b.n % 2 ? 2 : 1] ?? V(2)[1], 0.95, 0.42);
      sing(b, 'felt', b.sec === 'A' || b.sec === 'Z' ? 12 : 0, 1, 1.25);
      if (b.sec === 'A' && b.turn > 1) {
        sing(b, 'kantele', 24, 0.42, 1.4);
        hold(b, 'oo', 58, 3, 0.7);
      }
      if (b.sec === 'B') hold(b, 'reed', 53, 2, 0.7);
      if (b.sec === 'C') hold(b, 'strings', 60, 3, 0.8);
    },
  },
  // ---- it might still turn out well
  hope: {
    bpm: 91,
    beats: 3,
    key: 'D',
    form: 'A B A2 C',
    rest: [40, 75],
    ch: {
      A: 'D | G | Bm | A | D | G | A7 | D',
      B: 'G | D/F# | Em | A | G | D/F# | Em7 | A7',
      C: 'Bm | G | D | A | Bm | G | A7 | D',
      Z: 'G | A7 | D | D',
    },
    tune: {
      A: 'd5:2 a5 | g5:2 e5 | f#5:3 | -:3 | d5:2 a5 | b5:2 a5 | g5:2 e5 | f#5:3',
      B: 'b4:2 d5 | a4:3 | g4 a4 b4 | a4:3 | b4:2 e5 | d5:2 f#5 | e5:3 | -:3',
      C: 'd5:2 f#5 | b5:2 g5 | a5:3 | e5:3 | f#5:2 d5 | b4 c#5 d5 | e5:2 c#5 | d5:3',
      Z: 'b4 d5 g5 | e5:2 c#5 | d5:3 | -:3',
    },
    seats: { felt: [0.9], kantele: [1.1], reed: [0.7], strings: [1.2], glock: [0.9], bass: [0.44], choir: [0.6], horn: [0.7], hits: [0.7] },
    v: 0.74,
    arc: { A: 0.8, B: 0.9, A2: 1, C: 1.15, Z: 0.8 },
    bar: (b) => {
      const big = b.sec === 'C' || (b.sec === 'A' && b.turn > 1);
      root(b, 'bass', 33, big ? 1 : 0.75);
      roll(b, 'felt', 62, [-1, 0, 1, 2, 3, 2], b.sec === 'Z' ? 0.34 : 0.46);
      hold(b, 'reed', 57, 3, 0.6);
      if (b.sec === 'B') sing(b, 'strings', 0, 1, 1.05);
      else sing(b, 'kantele', 0, 1, 1.4);
      if (big) {
        sing(b, 'strings', 0, 0.9, 1.05);
        sing(b, 'glock', 12, 0.7);
        b.hit('low', 0, 0.5);
        for (const q of [1, 2]) b.hit('brush', q, 0.4);
      }
      if (b.sec === 'C') {
        hold(b, 'choir', 66, 3, 0.8);
        root(b, 'horn', 45, 0.7);
      }
    },
  },
  // ---- the end of the season. The only cue that comes home
  final: {
    bpm: 100,
    beats: 3,
    key: 'A',
    form: 'A B C H',
    rest: [30, 60],
    ch: {
      A: 'A | D | F#m | E | A | D | E7 | A',
      B: 'D | A/C# | Bm | E | D | A/C# | B7 | E7',
      C: 'F#m | D | A | E | F#m | D | Bm7 | E7',
      H: 'A | D | A/E | E7sus | A | D | A | A',
      Z: 'D | E7 | A | A | A',
    },
    tune: {
      A: 'a4:2 e5 | d5:2 b4 | c#5:3 | -:3 | a4:2 e5 | f#5:2 e5 | d5:2 b4 | c#5:3',
      B: 'f#5:2 e5 | c#5:3 | d5 c#5 b4 | b4:3 | f#5:2 a5 | e5:2 c#5 | d#5:2 f#5 | e5:3',
      C: 'a5:2 c#6 | b5:2 a5 | e5:3 | g#5:3 | a5:2 c#6 | b5:2 f#5 | a5:2 f#5 | e5:3',
      H: 'a4:2 e5 | d5:2 b4 | a4:3 | -:3 | a4:2 e5 | d5:2 b4 | a4:3 | -:3',
      Z: 'a4:2 e5 | d5:2 b4 | a4:3 | -:3 | -:3',
    },
    seats: {
      strings: [1.6],
      choir: [0.95],
      bell: [1.3],
      horn: [1.15],
      felt: [0.7],
      reed: [0.6],
      bass: [0.6],
      kantele: [0.8],
      glock: [1.1],
      hits: [0.7],
    },
    v: 1.1,
    bar: (b) => {
      const k = { A: 0.7, B: 0.82, C: 1, H: 1, Z: 0.9 }[b.sec] ?? 1,
        home = b.sec === 'H' || b.sec === 'Z';
      if (b.sec === 'Z' && b.n > 2) return b.n === 3 ? b.play('kantele', 0, 93, 5, 0.6) : undefined;
      root(b, 'bass', 33, k);
      hold(b, 'reed', 57, 3, 0.8 * k);
      roll(b, 'felt', 62, [-1, 1, 2, 3, 4, 3], 0.45);
      sing(b, 'strings', 0, 1.1 * k, 1.05);
      /* the bell that has come home may ring as long as it likes, the others make room for the next chord */
      for (const n of b.tune) b.play('bell', n.t, n.m, home && n.d > 2 ? 9 : n.d * 1.05, (home ? 0.9 : 0.55) * (n.t ? 0.92 : 1));
      b.hit('low', 0, 0.7 * k);
      for (const q of [1, 2]) b.hit('tom', q, 0.2 * k, 1.4);
      if (b.sec !== 'A') hold(b, 'choir', 66, 3, 0.8 * k);
      if (b.sec === 'C' || home) {
        sing(b, 'strings', 12, 0.6, 1.05);
        sing(b, 'horn', -12, 0.7);
        sing(b, 'glock', 12, 0.6);
      }
      if (b.sec === 'C' && b.n === 7) b.hit('roll', 0, 0.7);
      if ((b.sec === 'C' || b.sec === 'H') && !b.n) b.hit('crash', 0, 0.5);
      if (b.sec === 'Z' && b.n === 2) for (const m of [57, 61, 64, 69, 73]) b.play('strings', 0, m, 8, 0.8);
    },
  },
  // ---- somebody is putting two and two together
  invest: {
    bpm: 116,
    beats: 4,
    key: 'Em',
    form: 'A A2 B C A3',
    rest: [45, 90],
    ch: {
      A: 'Em | Em | C | B7 | Em | Em | Am | B7',
      B: 'Am | Em | Am | Em | C | G | F#dim | B7',
      C: 'Em | Em | F | F | Em | Em | F#dim | B7',
      Z: 'Am B7 | Em | Em',
    },
    tune: {
      A: '- e4 g4 b4 | a4:1.5 b4:.5 f#4:2 | - e4 g4 c5 | b4:3 - | - e4 g4 b4 | d5:1.5 c5:.5 b4:2 | a4 c5 e5 c5 | b4:3 -',
      B: 'c5:2 b4 a4 | b4:3 - | c5:2 d5 e5 | b4:3 - | e5:2 d5 c5 | d5:2 b4 g4 | a4 c5 f#5 e5 | d#5:3 -',
      Z: 'c5 a4 f#4 d#4 | e4:3 b5 | -:4',
    },
    seats: { pizz: [0.5], reed: [1.5, 0.3], celesta: [1.3, 0.45], felt: [0.7], hits: [1.3, -0.35], strings: [0.55] },
    v: 0.74,
    arc: { A: 0.9, A2: 0.95, B: 1.05, C: 0.95, A3: 1.1 },
    bar: (b) => {
      const R = low(b.c.b, 40),
        F = R + (inChord(b.c, R + 7) ? 7 : 6);
      if (b.sec === 'Z' && b.n) {
        if (b.n === 1) for (const m of [40, 52, 59]) b.play('pizz', 0, m, 1, 1);
        sing(b, 'celesta', 0, 0.8, 1.5);
        return;
      }
      [
        [0, R, 1],
        [1.5, R, 0.55],
        [2, F, 0.8],
        [3, R + (b.c.min ? 3 : 4), 0.6],
        [3.5, F, 0.5],
      ].forEach(([q, m, v]) => (b.sec !== 'C' || q < 2) && b.play('pizz', q, m, 0.8, v));
      /* a clock on somebody's wall */
      for (let q = 0; q < 4; q++) b.hit(q % 2 ? 'tick' : 'block', q, q % 2 ? 0.55 : 0.3, q % 2 ? 1 : 1.5);
      if (b.sec === 'C') {
        if (b.n % 2) b.play('celesta', 2.5, low(b.c.r, 83), 2, 0.6);
        for (const q of [0.5, 1, 2.5]) b.hit('brush', q, 0.3);
        if (b.n % 4 === 0) hold(b, 'strings', 76, 2, 0.6);
        return;
      }
      sing(b, b.turn === 2 ? 'reed' : 'felt', b.turn === 2 || b.sec === 'B' ? 0 : 12, 0.95, 1);
      if (b.turn === 3) sing(b, 'reed', 0, 0.7, 0.9);
      if (b.sec === 'B') {
        sing(b, 'celesta', 12, 0.45, 1.3);
        hold(b, 'strings', 64, 3, 0.7);
      }
    },
  },
  // ---- the lamplighter is near. How near, the layers say
  dread: {
    bpm: 120,
    beats: 4,
    key: 'Am',
    form: 'A B',
    ch: { A: 'Am | Am | Am | Am | Am | Am | Am | Am', B: 'Bb/A | Bb/A | Bb/A | Bb/A | Am | Am | Am | Am' },
    seats: { pedal: [0.32], glass: [1.2, 0.6], strings: [0.55], horn: [0.75, 0], bell: [0.5], hits: [0.8, 0], oo: [0.8] },
    tremble: { strings: [11, 0.9] },
    layers: layers(),
    bar: (b) => {
      if (b.n % 8 === 0) for (const m of [33, 45, 52]) b.play('pedal', 0, m, 30, m === 45 ? 1 : 0.8);
      /* somebody hums along, very far away: that much of it a phone can hold */
      if (b.n % 4 === 0) for (const m of [57, 64]) b.play('oo', 0, m, 8, 0.6);
      /* the flat second leans on it */
      if (b.n % 8 === 4) b.play('pedal', 0, 46, 14, 0.7);
      if (b.n % 8 === 5) b.play('oo', 0, b.sec === 'A' ? 58 : 63, 10, 0.7);
      if (b.n % 4 === 1 && b.r() > 0.4) b.play('glass', 2, 88 - (b.r() > 0.5 ? 1 : 0), 6, 0.6);
      danger(b);
    },
  },
  // ---- under the lake
  deep: {
    bpm: 48,
    beats: 4,
    key: 'Dm',
    form: 'A B',
    rest: [25, 50],
    ch: { A: 'Dm9 | Bbmaj7/D | Gm/D | Dm | Asus', B: 'Fmaj7/D | Dm | Eb/D | Dm | Dm', Z: 'Eb/D | Dm | Dm' },
    seats: { pedal: [0.4], oo: [0.7], glass: [1.2], bell: [1.4, 0, 1], pad: [0.6], strings: [0.55], horn: [0.75, 0], hits: [0.8] },
    tremble: { strings: [11, 0.9] },
    v: 0.74,
    layers: layers(1.25),
    wobble: 1.6,
    bar: (b) => {
      if (b.sec === 'Z' && b.n === 2) return;
      b.play('pedal', 0, b.n === 4 && b.sec === 'A' ? 33 : 38, 4.2, 1);
      b.play('pedal', 0.5, 45, 3.6, 0.6);
      hold(b, 'oo', 60, 3, 0.9);
      if (b.turn + b.visit > 1 || b.sec === 'B') hold(b, 'pad', 50, 2, 0.6);
      /* the bells of the other Marrow: never quite all five */
      const m = [50, 57, 55, 52, 53][b.n % 5];
      if (b.sec !== 'Z' && b.r() > 0.22) b.play('bell', [0, 1, 2, 0.5, 3][b.n % 5], m, 6, 0.75);
      if (b.r() > 0.45) b.play('glass', 1.5 + Math.floor(b.r() * 4) / 2, voice(b.c, 86, 3)[Math.floor(b.r() * 3)], 4, 0.5);
      danger(b, 0.4 * (b.beats / 3.2), 2);
    },
  },
  // ---- run
  chase: {
    /* a bar is 3.1 seconds, which is how often the church bell rings at the end of the season: it is the first beat of every bar */
    bpm: 154.8387,
    beats: 8,
    key: 'Am',
    form: 'A B A2 C',
    ch: { A: 'Am | Am | Bb/A | Am', B: 'F | G | Am | E7', C: 'Dm | Eb/D | Dm | E7' },
    seats: { bass: [0.52], strings: [1.4], horn: [0.7, 0], choir: [0.8], hits: [0.9, 0], pizz: [0.48], bell: [0.45] },
    layers: [
      [0.25, 0.6, 0.9],
      [0.5, 0.95, 1],
    ],
    bar: (b) => {
      const R = low(b.c.b, 33);
      for (let i = 0; i < 16; i++) {
        const q = i / 2,
          s = [0, 3, 6, 8, 11, 14].includes(i);
        if (s) b.hit('low', q, i ? 0.62 : 1, i ? 1.3 : 1);
        b.play('pizz', q, R + [12, 12, 19, 12, 24, 12, 19, 13][i % 8], 0.4, i % 4 ? 0.6 : 0.9);
        if (i % 2) b.hit('brush', q, 0.6);
        if (i % 4 === 2) b.hit('rim', q, 0.8);
        if (i % 2 === 0) b.hit('tick', q, 1.3, 1.2, 1);
      }
      for (const q of [0, 3, 6]) b.play('bass', q, R, q === 6 ? 1.8 : 2.6, 1);
      /* short strokes, and a long one that climbs */
      voice(b.c, 57, 3).forEach((m) => {
        for (const q of [0, 1.5, 3, 4, 5.5, 7]) b.play('strings', q, m, 0.5, q ? 0.7 : 1);
      });
      if (b.n % 2) for (const m of [69, 70]) b.play('strings', 4, m + (b.n > 1 ? 1 : 0), 4, 0.6);
      if (b.n === 3) for (const m of voice(b.c, 71, 3)) b.play('choir', 0, m, 8, 0.9);
      if (b.n === 3 && b.sec !== 'A') b.hit('roll', 4, 0.6);
      voice(b.c, 76, 3).forEach((m) => b.play('strings', 0, m, 8, 0.55, 1));
      const W = [57, 64, 62, 59, 58];
      if (b.n < 3) W.slice(b.n * 2, b.n * 2 + 2).forEach((m, i) => (b.play('horn', i * 4, m, 3.6, 2.8, 2), b.play('bell', i * 4, m + 12, 4, 2.6, 2)));
    },
  },
  // ---- a truck, a road, somebody who does not want to talk
  drive: {
    bpm: 70,
    beats: 4,
    key: 'Bm',
    form: 'A B A2 C',
    rest: [35, 70],
    ch: { A: 'Bm | A/C# | D | G', A2: 'Bm | A/C# | D | A', B: 'Em D/F# | Bm | G | F#m', C: 'G | A | Bm | Bm', Z: 'Em F#m | Bm | Bm' },
    tune: {
      A: 'b3:2 f#4:2 | e4:2 c#4:2 | d4:4 | -:4',
      A2: 'b3:2 f#4:2 | e4:2 c#4:2 | d4:3 e4 | c#4:4',
      B: 'g4:2 f#4:2 | d4:4 | b3 d4 e4:2 | c#4:4',
      C: 'd4:2 e4:2 | f#4:2 e4:2 | b3:4 | -:4',
      Z: 'g4:2 f#4:2 | b3:4 | -:4',
    },
    seats: { guitar: [1.5, -0.2, 0.45], pad: [0.53], bass: [0.5], horn: [0.55], strings: [0.58], hits: [1.2] },
    v: 0.7,
    arc: { A: 0.9, B: 1.05, A2: 1, C: 1.1, Z: 0.85 },
    tremble: { guitar: [5.2, 0.45] },
    bar: (b) => {
      hold(b, 'pad', 57, 3, 0.8);
      root(b, 'bass', 35, 0.9, 0.7);
      if (b.sec !== 'Z') for (const q of [2.5, 3]) b.play('bass', q, low(chordAt(b, q).b, 35), 0.4, 0.45);
      for (const n of b.tune) {
        b.play('guitar', n.t, n.m, n.d, 1);
        /* the echo of the road */
        b.play('guitar', n.t + 0.75, n.m, Math.max(0.5, n.d - 0.75), 0.38);
        b.play('guitar', n.t + 1.5, n.m + 12, Math.max(0.5, n.d - 1.5), 0.16);
      }
      for (const q of [0.5, 1.5, 2.5, 3.5]) b.play('guitar', q, voice(chordAt(b, q), 59, 3)[Math.floor(q) % 3], 1, 0.22);
      if (b.sec !== 'Z') for (let q = 0; q < 4; q++) b.hit('brush', q + 0.5, 0.22);
      if (b.sec === 'B' || b.turn > 1) hold(b, 'strings', 66, 2, 0.7);
      if (b.sec === 'C') root(b, 'horn', 47, 0.8, 1);
    },
  },
};
