// A sound for every place: none of them in the key, the metre or the tempo of the main cues, so that you know where you are with your eyes shut.
// All of them are visits: about a minute, an ending, and then nothing for a good while. The street by daylight belongs to the town's own radios.
import type { Bar, Cue } from './cue';
import { danger, hold, layers, root, sing } from './cues';
import { low, voice } from './theory';
const chop = (b: Bar, who: 'tines' | 'organ' | 'accordion' | 'guitar' | 'pizz', at: number, qs: number[], v: number, d = 0.3) => {
  for (const q of qs) voice(b.ch[Math.min(b.ch.length - 1, Math.floor((q / b.beats) * b.ch.length))], at, 3).forEach((m) => b.play(who, q, m, d, v));
};
export const PLACES: Record<string, Cue> = {
  // ---- Main Street on a dry afternoon: a guitar on a step, somebody whistles
  main: {
    bpm: 276,
    beats: 6,
    key: 'D',
    form: 'A A2 B A3 C',
    rest: [90, 160],
    ch: {
      A: 'D | D | G | A | D | Bm | Em | A',
      B: 'G | D/F# | Em | A | G | D/F# | E7 | A',
      C: 'G | A | F#m | Bm | G | A | D | D',
      Z: 'G | A | D | D',
    },
    tune: {
      A: 'd5:3 f#5:2 e5 | d5:3 a4:3 | b4:2 c#5 d5:2 b4 | a4:6 | d5:3 f#5:2 g5 | a5:3 f#5:3 | g5:2 f#5 e5:2 c#5 | e5:6',
      B: 'b5:3 a5:2 g5 | f#5:6 | g5:3 f#5:2 e5 | c#5:6 | b5:3 a5:2 g5 | a5:3 d5:3 | e5:2 f#5 g#5:2 e5 | a5:6',
      C: 'd5:2 b4 g4:3 | e5:2 c#5 a4:3 | f#5:3 e5:3 | d5:6 | b4:2 d5 g5:3 | e5:2 c#5 a4:3 | d5:6 | -:6',
      Z: 'b4:2 d5 g5:3 | e5:2 c#5 a4:3 | d5:6 | -:6',
    },
    seats: { guitar: [0.57], pizz: [0.36], whistle: [1.3], hits: [1.25, 0.35], glock: [0.75], recorder: [1.2] },
    v: 0.6,
    arc: { A: 0.9, A2: 0.95, B: 1.1, A3: 1.05, Z: 0.85 },
    bar: (b) => {
      const V = voice(b.c, 62, 4),
        R = low(b.c.b, 38);
      if (b.sec === 'Z' && b.n > 1) {
        if (b.n === 2) V.forEach((m, i) => b.play('guitar', i * 0.35, m, 12, 0.8));
        sing(b, 'whistle', 12);
        return;
      }
      b.play('pizz', 0, R, 2, 1);
      b.play('pizz', 3, low((b.c.r + 7) % 12, 38), 2, 0.7);
      [0, 2, 1, 3, 2, 1].forEach((k, i) => b.play('guitar', i, V[k % V.length], Math.min(5, 6.5 - i), i % 3 ? 0.55 : 0.85));
      if (b.sec === 'A' && b.turn === 2) sing(b, 'glock', 12, 1);
      if (b.sec === 'A' && b.turn === 2) sing(b, 'recorder', 0, 0.9, 0.9);
      else sing(b, 'whistle', 12, 1);
      if (b.turn > 1 || b.sec !== 'A') {
        b.hit('spoon', 3, 0.5);
        if (b.n % 2) b.hit('spoon', 5, 0.3);
        b.hit('brush', 0, 0.35);
      }
    },
  },
  // ---- the kids' loft: an electric piano from a yard sale, and whatever is lying about
  loft: {
    bpm: 84,
    beats: 4,
    key: 'F',
    form: 'A A2 B C A3',
    rest: [60, 110],
    swing: 0.58,
    ch: { A: 'F | Dm | Bb | C | F | Am | Bb | C', B: 'Dm | Am | Bb | F | Gm | Dm | G7 | C', C: 'F | F | Bb | C', Z: 'Bb C | F | F' },
    tune: {
      A: 'a4:1.5 c5:.5 f5:2 | e5:1.5 d5:.5 a4:2 | bb4:1.5 d5:.5 f5 d5 | c5:3 - | a4:1.5 c5:.5 f5:2 | g5:1.5 e5:.5 c5:2 | d5 c5 bb4 g4 | c5:3 -',
      B: 'd5:.5 f5:.5 a5 - f5 | e5:3 - | d5:.5 f5:.5 bb5 - f5 | c5:3 - | bb4 d5 g5 f5 | a5:2 f5 d5 | b4:1.5 d5:.5 g5:2 | e5:3 -',
      Z: 'd5 c5 bb4 e5 | f5:4 | -:4',
    },
    seats: { tines: [1], bass: [0.42], hits: [0.7, 0.3, 0.2], glock: [1.3], pad: [0.5] },
    v: 0.7,
    arc: { A: 0.92, B: 1.08, C: 0.9, A3: 1.08 },
    bar: (b) => {
      const V = voice(b.c, 58, 4);
      if (b.sec === 'Z' && b.n) {
        if (b.n === 1) [41, 53, 57, 60].forEach((m, i) => b.play('tines', i * 0.12, m, 6, 0.8));
        sing(b, 'tines', 0, 1, 1.5);
        return;
      }
      /* bottles for the hats, a spanner for the snare, a box for the drum */
      b.hit('thud', 0, 1, 0.8);
      b.hit('thud', 2.5, 0.7, 0.8);
      for (const q of [1, 3]) b.hit('spanner', q, 0.42, 0.9);
      for (const [q, r, v] of [
        [0.5, 1, 0.5],
        [1.5, 1.19, 0.35],
        [2, 0.89, 0.4],
        [3.5, 1.335, 0.5],
      ])
        b.hit('bottle', q, v, r);
      const R = low(b.c.b, 29);
      b.play('bass', 0, R, 1.3, 1);
      b.play('bass', 1.5, R, 0.4, 0.6);
      b.play('bass', 2.5, low((b.c.r + 7) % 12, 29), 1.2, 0.8);
      if (b.sec === 'C') {
        if (b.n % 2) b.hit('block', 3.75, 0.6, 1.2);
        b.play('glock', [0.5, 1, 2, 3][b.n], low(b.c.r, 84), 1, 0.7);
        return;
      }
      V.forEach((m) => b.play('tines', 0, m, 1.4, 0.45));
      V.slice(1).forEach((m) => b.play('tines', 2.5, m, 0.8, 0.34));
      sing(b, 'tines', b.sec === 'B' ? 0 : 12, 1, 1.1);
      if (b.turn > 1) sing(b, 'glock', 12, 0.55);
      if (b.sec === 'B') hold(b, 'pad', 60, 3, 0.7);
    },
  },
  // ---- the consolidated school: two children with recorders, third period
  school: {
    bpm: 100,
    beats: 4,
    key: 'Bb',
    form: 'A B A2',
    rest: [80, 140],
    ch: { A: 'Bb | F | Bb | F | Eb | Bb | C7 | F', B: 'Gm | D | Gm | C | Eb | Bb | F7 | Bb', Z: 'F7 | Bb | Bb' },
    tune: {
      A: 'bb4 d5 f5 d5 | c5:2 a4:2 | bb4 d5 f5 bb5 | a5:3 - | g5:2 eb5 g5 | f5:2 d5:2 | e5 d5 c5 e5 | f5:3 -',
      B: 'g5 bb5 a5 g5 | f#5:2 d5:2 | g5 f5 eb5 d5 | e5:3 - | eb5 g5 bb5 g5 | f5:2 d5:2 | c5 d5 eb5 a4 | bb4:3 -',
      Z: 'c5 d5 eb5 a4 | bb4:3 - | -:4',
    },
    seats: { recorder: [1.2, 0.3], pizz: [0.42, -0.1], glock: [1.4, -0.4], hits: [1.5, -0.3, 0.5] },
    v: 0.78,
    arc: { A: 0.95, A2: 1.05 },
    bar: (b) => {
      const V = voice(b.c, 58, 3);
      /* they started together */
      for (const n of b.tune) {
        b.play('recorder', n.t, n.m, n.d * 0.92, 1);
        if (b.turn > 1 || b.sec !== 'A') b.play('recorder', n.t + 0.04 + b.r() * 0.1, n.m - (n.m % 12 === 10 ? 4 : 3) + 0.22, n.d * 0.9, 0.8);
      }
      if (b.sec === 'Z' && b.n === 1) for (const m of [46, 58, 62]) b.play('pizz', 0, m, 1, 1);
      if (b.sec === 'Z' && b.n) return;
      b.play('pizz', 0, low(b.c.r, 38), 1, 1);
      b.play('pizz', 2, low((b.c.r + 7) % 12, 38), 1, 0.8);
      for (const q of [1, 3]) V.forEach((m) => b.play('pizz', q, m, 0.4, 0.45));
      b.hit('rim', 1, 0.4);
      b.hit('rim', 3, 0.4);
      if (b.n % 4 === 3) b.hit('rim', 3.5, 0.3);
      if (b.sec === 'B') for (const n of b.tune) if (n.d >= 2) b.play('glock', n.t, n.m + 12, 1, 0.7);
    },
  },
  // ---- the drive-in: a guitar too far from its amplifier, and wind in the fence
  drivein: {
    bpm: 76,
    beats: 4,
    key: 'G',
    form: 'A B A2 C',
    rest: [60, 120],
    ch: { A: 'G | F | C | G', B: 'Em | C | F | D', C: 'C | G | F | G', Z: 'F | G | G' },
    tune: {
      A: 'd4:2 b3:2 | c4:2 a3:2 | g3 c4 e4 d4 | b3:4',
      A2: 'd4:2 g4:2 | f4:2 c4:2 | e4 g4 a4 g4 | d4:4',
      B: 'g4:2 e4:2 | e4:2 c4:2 | a4:2 g4 f4 | d4:4',
      C: 'e4:2 c5:2 | b4:2 g4:2 | a4 g4 f4 a4 | g4:4',
      Z: 'a4 g4 f4 a4 | g4:4 | -:4',
    },
    seats: { guitar: [1.2, -0.25, 0.6], pad: [0.53], bass: [0.41], hits: [1.1, 0.4, 0.3], whistle: [1.05, 0.5, 0.9] },
    v: 0.77,
    arc: { A: 0.85, B: 1, A2: 1, C: 1.12, Z: 0.85 },
    tremble: { guitar: [4.6, 0.62] },
    bar: (b) => {
      if (b.all % 3 === 0) b.hit('wind', 0, 0.32, 0.8 + b.r() * 0.4);
      if (b.sec === 'Z' && b.n === 2) return;
      root(b, 'bass', 31, 0.9, 0.8);
      hold(b, 'pad', 55, 3, 0.7);
      sing(b, 'guitar', 0, 1.1, 1.3);
      voice(b.c, 59, 3).forEach((m, i) => b.play('guitar', 0.05 * i + (b.tune[0]?.t === 0 ? 1 : 0), m, 3, 0.35));
      if (b.sec === 'C' || b.turn > 1) sing(b, 'whistle', 24, 0.7);
      b.hit('brush', 1, 0.3);
      b.hit('brush', 3, 0.35);
    },
  },
  // ---- the museum of Marrow: a music box under glass that somebody has to wind
  museum: {
    bpm: 84,
    beats: 4,
    key: 'Ab',
    form: 'W A B A2',
    rest: [50, 100],
    ch: { W: 'Ab', A: 'Ab | Fm | Db | Eb | Ab | Cm | Db Eb | Ab', B: 'Fm | C | Fm | C | Db | Ab | Bb7 | Eb', Z: 'Db Eb | Ab | Ab' },
    tune: {
      A: 'c5 eb5 ab5:2 | g5 f5 c5:2 | db5 f5 ab5 f5 | g5:2 eb5:2 | c5 eb5 ab5 c6 | bb5 g5 eb5:2 | f5 ab5 g5 bb5 | ab5:3 -',
      B: 'ab5:2 g5 f5 | e5:2 c5:2 | f5 g5 ab5 f5 | e5:3 - | f5 ab5 db6 ab5 | c6:2 ab5:2 | d5 f5 bb5 ab5 | g5:3 -',
      Z: 'f5 ab5 g5 bb5 | ab5:4 | -:4',
    },
    seats: { celesta: [1.2, 0.1, 0.25], glock: [1.6, 0.2, 0.3], reed: [0.5], hits: [1.6, -0.5, 0.3] },
    v: 0.8,
    wobble: 1.8,
    /* it runs down towards the end of the visit, and at the very end it hardly moves */
    slow: (b) => (b.sec === 'Z' ? 1.5 + b.n * 0.4 : b.sec === 'A' && b.turn > 1 ? 1 + (b.n / 8) ** 2 * 0.5 : 1),
    bar: (b) => {
      if (b.sec === 'W') {
        for (let i = 0; i < 12; i++) b.hit('spoon', i / 4, 0.32, 0.55 + i * 0.012);
        return;
      }
      sing(b, 'celesta', 12, 1, 1.6);
      if (b.sec === 'Z' && b.n) return;
      const V = voice(b.c, 68, 3);
      for (let q = 0; q < 8; q++) b.play('celesta', q / 2, V[[0, 1, 2, 1][q % 4]] + 0, 1, q % 2 ? 0.26 : 0.34);
      b.play('celesta', 0, low(b.c.b, 56), 3, 0.5);
      for (let q = 0; q < 4; q++) b.hit('tick', q, q % 2 ? 0.3 : 0.45, q % 2 ? 0.7 : 0.8);
      if (b.sec === 'B') hold(b, 'reed', 56, 3, 0.8);
      if (b.turn > 1) sing(b, 'glock', 12, 0.35);
    },
  },
  // ---- the picture house below: Mrs. Nyholm's record, slowed down by the lake, with every seventh bar missing
  drowned: {
    bpm: 78,
    beats: 4,
    key: 'A',
    swing: 0.6,
    form: 'A A B A',
    rest: [20, 40],
    ch: { A: 'A | F#7 | B7 | E7 | A F#7 | Bm7 E7 | A D | A', B: 'D | Dm6 | A/C# | F#7 | B7 | B7 | E7 | E7' },
    /* the tune of 'Kindly Remove Your Hats', six semitones down: that is what 0.7 of the speed does to a record */
    tune: {
      A: 'c#5:1.5 d5:.5 c#5 a4 | a#4:1.5 c#5:.5 f#4:2 | d#4:1.5 f#4:.5 a4 b4 | g#4:3 e4 | c#5:1.5 d5:.5 e5 c#5 | b4 d5:.5 b4:.5 g#4:2 | a4 c#5 f#4 g#4 | a4:3 -',
      B: 'f#5:1.5 e5:.5 d5 f#4 | f5:1.5 d5:.5 b4 a4 | c#5 e5 c#5 a4 | a#4:3 f#4 | b4 d#5 f#5 d#5 | b4 a4 f#4 d#4 | e4 g#4 b4 d5 | b4:3 -',
    },
    seats: { organ: [1, 0, 0.9], pedal: [0.35], bell: [0.4], hits: [0.7], strings: [0.5], horn: [0.7, 0] },
    tremble: { strings: [11, 0.9] },
    layers: layers(),
    wobble: 3.2,
    lid: 640,
    bar: (b) => {
      if (b.all % 4 === 0) {
        b.play('pedal', 0, 33, 15, 1);
        b.play('pedal', 0, 45, 15, 0.7);
      }
      danger(b, 0.65);
      if (b.all % 7 === 6) return;
      sing(b, 'organ', 0, 1.1, 0.95);
      for (const n of b.tune) if (n.d >= 1) b.play('organ', n.t, n.m - 12, n.d, 0.6);
      b.play('organ', 0, low(b.c.b, 45), 0.8, 0.9);
      b.play('organ', 2, low((b.c.r + 7) % 12, 45), 0.8, 0.7);
      chop(b, 'organ', 64, [1, 3], 0.4, 0.45);
    },
  },
  // ---- Marrow Lanes on league night, on the side of the people who keep the score
  lanes: {
    bpm: 132,
    beats: 4,
    key: 'Eb',
    swing: 0.64,
    form: 'A A2 B A3',
    rest: [70, 130],
    ch: { A: 'Eb6 | Cm7 | Fm7 | Bb7 | Eb6 | C7 | Fm7 Bb7 | Eb6', B: 'Ab6 | Adim7 | Eb6 | C7 | F7 | F7 | Bb7 | Bb7', Z: 'Fm7 Bb7 | Eb6 | Eb6' },
    tune: {
      A: 'g4 bb4 c5:1.5 bb4:.5 | g4:2 eb4:2 | ab4 c5 eb5:1.5 c5:.5 | d5:3 - | g4 bb4 c5:1.5 eb5:.5 | e5:2 bb4:2 | c5 ab4 f4 d4 | eb4:3 -',
      B: 'c5:2 ab4 c5 | eb5:3 c5 | bb4:2 g4 bb4 | e4:3 - | a4 c5 eb5 c5 | a4:2 f4:2 | bb4 d5 f5 ab5 | g5 f5 d5:2',
      Z: 'c5 ab4 f4 d4 | eb4:3 eb5 | -:4',
    },
    seats: { tines: [1], bass: [0.43], hits: [1.1, 0.25], glock: [1], whistle: [1.1] },
    v: 0.7,
    arc: { A: 0.95, B: 1.05, A3: 1.08 },
    bar: (b) => {
      const last = b.sec === 'Z' && b.n === 1;
      if (b.sec === 'Z' && b.n === 2) return;
      if (last) {
        /* a ball, and the pins */
        [39, 51, 55, 58].forEach((m) => b.play('tines', 0, m, 2, 0.8));
        sing(b, 'glock', 24, 0.8);
        b.hit('thud', 0, 1);
        for (let i = 0; i < 7; i++) b.hit('block', 3 + b.r() * 0.3 + i * 0.05, 0.5, 0.8 + b.r() * 0.7);
        return;
      }
      const R = low(b.c.r, 34),
        X = low(b.next.r, 34);
      for (let q = 0; q < 4; q++) b.play('bass', q, [R, R + (b.c.min ? 3 : 4), R + 7, X > R ? X - 1 : X + 1][q], 0.85, q ? 0.8 : 1);
      chop(b, 'tines', 60, [0.5, 2.5], 0.42);
      for (let q = 0; q < 4; q++) {
        b.hit('brush', q, q % 2 ? 0.7 : 0.35);
        if (q % 2) b.hit('hat', q + 0.5, 0.25);
      }
      if (b.turn === 2) sing(b, 'whistle', 24, 1);
      else sing(b, 'tines', 12, 1, 1);
      if (b.sec === 'B') sing(b, 'glock', 24, 0.6);
      if (b.n % 8 === 7) {
        b.hit('thud', 2, 0.8, 0.7);
        for (let i = 0; i < 5; i++) b.hit('block', 3 + b.r() * 0.5, 0.4, 0.8 + b.r() * 0.6);
      }
    },
  },
  // ---- supper at the Whitlocks'. A normal amount of nice
  supper: {
    bpm: 88,
    beats: 4,
    key: 'Db',
    form: 'A A2 B A3',
    rest: [30, 60],
    ch: {
      A: 'Dbmaj7 | Bbm7 | Ebm7 | Ab7 | Dbmaj7 | Bbm7 | Ebm7 Ab7 | Db6',
      B: 'Gbmaj7 | Ab7 | Fm7 | Bbm7 | Gbmaj7 | Ab7 | Db6 | Db6',
      Z: 'Ebm7 Ab7 | Db6 | Db6',
    },
    tune: {
      A: 'f5:1.5 eb5:.5 c5:2 | db5:3 - | gb5:1.5 f5:.5 db5:2 | eb5:3 - | f5:1.5 ab5:.5 c5:2 | db5:2 f5:2 | gb5 f5 eb5 c5 | db5:3 -',
      /* the five bells, set like a table, and the last one is not right */
      B: 'db5:2 - ab5 | gb5:2 - eb5 | -:4 | -:4 | db5:2 - ab5 | gb5:2 - eb5 | d5:4 | -:4',
      Z: 'gb5 f5 eb5 c5 | db5:4 | -:4',
    },
    seats: { organ: [1.5, -0.2, 0.2], tines: [1.35, 0.2], bass: [0.42], hits: [1.4, 0.3], glock: [1.1] },
    v: 0.73,
    arc: { A: 0.92, B: 1, A3: 1.06 },
    bar: (b) => {
      if (b.sec === 'Z' && b.n) {
        if (b.n === 1) voice(b.c, 61, 4).forEach((m) => b.play('organ', 0, m, 7, 0.5));
        sing(b, 'tines', 0, 0.9, 1.5);
        return;
      }
      const R = low(b.c.r, 32);
      b.play('bass', 0, R, 1.3, 1);
      b.play('bass', 1.5, R + 7, 0.4, 0.6);
      b.play('bass', 2, R + 7, 1.3, 0.8);
      b.play('bass', 3.5, R, 0.4, 0.6);
      chop(b, 'tines', 61, [0, 1.5, 3], 0.32, 0.4);
      for (const q of [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5]) b.hit('brush', q, q % 1 ? 0.22 : 0.34);
      for (const q of [0, 1.5, 3]) b.hit('rim', q, 0.3);
      /* the smile stays a little longer than the joke */
      sing(b, 'organ', 0, b.sec === 'B' ? 1.15 : 0.9, b.turn > 1 && b.n % 4 === 3 ? 1.33 : 1);
      if (b.sec === 'B') sing(b, 'glock', 12, 0.7);
      if (b.turn === 3) for (const n of b.tune) b.play('organ', n.t, n.m - (b.n > 5 ? 1 : 5), n.d, 0.45);
    },
  },
  // ---- sneaking, for people who only watch: when a head turns, everybody holds their breath, the music too
  sneak: {
    bpm: 112,
    beats: 4,
    key: 'Cm',
    form: 'A B A2 C',
    ch: { A: 'Cm | Cm | Fm | G7 | Cm | Ab | Fm | G7', B: 'Fm | Cm | Fm | Cm | Ab | Eb | D7 | G7', C: 'Cm | Cm | Db | G7' },
    tune: {
      A: 'c5:.5 - g4:.5 eb4 - | d4:.5 eb4:.5 g4:2 - | c5:.5 - ab4:.5 f4 - | b3:.5 d4:.5 g4:2 - | c5:.5 - g4:.5 eb5 - | c5:.5 bb4:.5 ab4:2 - | f4:.5 ab4:.5 c5:.5 ab4:.5 f4 - | d4:.5 f4:.5 b4:2 -',
      B: 'f5 - ab4 - | eb5 - g4 - | f5:.5 eb5:.5 c5 ab4 - | g4:3 - | c5 - eb5 - | bb4 - g4 - | a4:.5 c5:.5 f#5 d5 - | b4:3 -',
    },
    seats: { pizz: [0.42], hits: [0.9, 0.3], strings: [1.4, 0, 0.5], oo: [1.35], celesta: [1], horn: [2, 0] },
    tremble: { strings: [11, 0.5] },
    /* the first layer is the music itself: it is there while nobody looks. The second is the held breath, the third the wings */
    layers: [
      [0.16, 0.07, 1],
      [0.06, 0.2, 0.9],
      [0.35, 0.7, 0.9],
      [0.6, 1, 1],
    ],
    bar: (b) => {
      const R = low(b.c.b, 36);
      [
        [0, R],
        [1, R + 12],
        [2, R + 7],
        [3, R + 12],
      ].forEach(([q, m]) => b.play('pizz', q, m, 0.6, q ? 0.6 : 0.9, 1));
      sing(b, 'pizz', 0, 1, 1, 1);
      if (b.turn > 1 || b.sec === 'B') sing(b, 'celesta', 12, 0.5, 0.6, 1);
      b.hit('tick', 0.5, 0.4, 1, 1);
      b.hit('tick', 2.5, 0.4, 1, 1);
      if (b.n % 2) b.hit('brush', 3, 0.4, 1, 1);
      /* held */
      b.play('strings', 0, 84, 4, 0.55, 2);
      b.play('oo', 0, 72, 4, 0.5, 2);
      b.hit('heart', 0, 0.8, 1, 2);
      b.hit('heart', 2, 0.6, 1, 2);
      /* found out: the wings of the lamplighter, and its light */
      for (const m of [72, 73, 78]) b.play('strings', 0, m, 4, 0.9, 3);
      for (let q = 0; q < 4; q++) b.hit('low', q, q ? 0.45 : 0.9, q ? 1.4 : 1, 4);
      if (b.all % 2 === 0) [60, 67].forEach((m, i) => b.play('horn', i * 2, m, 1.8, 1, 4));
      else [65, 62, 61].forEach((m, i) => b.play('horn', [0, 1, 2][i], m, i > 1 ? 2 : 1, 1, 4));
    },
  },
  // ---- the dock, before it is light
  dock: {
    bpm: 60,
    beats: 5,
    key: 'Em',
    form: 'A B A2',
    rest: [50, 90],
    ch: { A: 'Em | C | Am | Em', B: 'G | D | C | B7', Z: 'C | Em | Em' },
    tune: { A: 'e4:3 b4:2 | a4:3 g4:2 | e4:2 a4 g4:2 | f#4:5', B: 'b4:3 d5:2 | a4:3 f#4:2 | g4:2 e4 c4:2 | d#4:5', Z: 'g4:3 a4:2 | b4:5 | -:5' },
    seats: { strings: [0.67, 0], hits: [0.8, 0.4, 0.6], bass: [0.4], horn: [0.85], pedal: [0.3], oo: [0.5] },
    v: 0.78,
    arc: { A: 0.9, A2: 1, B: 1.08, Z: 0.85 },
    bar: (b) => {
      if (b.sec !== 'Z' || !b.n) {
        b.hit('iron', 0, 0.6, 1);
        b.hit('iron', 3, 0.32, 1.335);
      }
      if (b.sec === 'Z' && b.n === 2) return;
      b.play('bass', 0, low(b.c.b, 28), 3, 0.9);
      b.play('bass', 3, low((b.c.r + 7) % 12, 28), 2, 0.6);
      b.play('pedal', 0, low(b.c.b, 28), 5, 0.8);
      hold(b, 'strings', 52, 2, 0.7);
      sing(b, b.turn > 1 ? 'horn' : 'strings', 0, 1.1, 1);
      if (b.sec === 'B') hold(b, 'oo', 64, 2, 0.8);
    },
  },
};
