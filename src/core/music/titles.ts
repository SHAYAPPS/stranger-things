// The frame around every episode: the opening titles, 'next time', 'previously', and the closing card with its five bells.
// The name of the game is the end of its theme: two bars, 'd5:2 b4 | c5:2 c5'. Good- (two beats) night (one), Mar- (two) row. Nobody sings it.
import type { Inst } from './bank';
import type { Bar, Cue } from './cue';
import { chordAt, danger, hold, pluck, root, sing } from './cues';
import { low, voice } from './theory';
export interface TitleHit {
  /** seconds from the first bell */
  t: number;
  what: 'bell' | 'pedal' | 'lamp' | 'theme' | 'second' | 'roll' | 'all' | 'answer' | 'black' | 'fourth' | 'name' | 'row' | 'end';
  /** for 'lamp': which of the five; for 'answer': which church bell */
  n?: number;
}
const S = 0.6,
  BAR = 3 * S,
  FIVE = [0, 2, 3, 5, 6];
const at = (bar: number, beat = 0) => +((bar - 1) * BAR + beat * S).toFixed(3);
/** what happens in the 36 seconds of the opening, in seconds from its first bell: pictures can be cut to this */
export const OPENING: TitleHit[] = [
  { t: at(1), what: 'bell' },
  { t: at(1, 1), what: 'pedal' },
  ...FIVE.map((q, n) => ({ t: at(3, q), what: 'lamp' as const, n })),
  { t: at(7), what: 'theme' },
  { t: at(11), what: 'second' },
  { t: at(14, 1.5), what: 'roll' },
  { t: at(15), what: 'all' },
  ...FIVE.map((q, n) => ({ t: at(16, q), what: 'answer' as const, n })),
  { t: at(19), what: 'black' },
  { t: at(19, 2), what: 'fourth' },
  { t: at(20), what: 'name' },
  { t: at(20, 2), what: 'row' },
  { t: at(22), what: 'end' },
];
/** the version of twelve seconds, for every episode after the first */
export const OPENING_SHORT: TitleHit[] = [
  { t: at(1), what: 'bell' },
  { t: at(1, 1), what: 'pedal' },
  { t: at(1, 1.5), what: 'roll' },
  { t: at(2), what: 'all' },
  ...FIVE.map((q, n) => ({ t: at(3, q), what: 'answer' as const, n })),
  { t: at(6), what: 'black' },
  { t: at(6, 2), what: 'fourth' },
  { t: at(7), what: 'name' },
  { t: at(7, 2), what: 'row' },
  { t: at(8.5), what: 'end' },
];
/** bars 15 to 18 of the opening: everybody */
const everybody = (b: Bar) => {
  const n = b.n,
    stop = n === 3;
  root(b, 'bass', 33, 1.2);
  hold(b, 'pad', 57, 4, 1.1);
  hold(b, 'choir', 67, 3, 1);
  voice(b.c, 69, 3).forEach((m, i) => i && b.play('felt', i, m, 1.4, 0.6));
  b.hit('low', 0, 1);
  if (!stop) for (const q of [1, 2]) b.hit('tom', q, 0.4, 1.3);
  else for (let q = 0; q < 6; q++) b.hit('snare', q / 2, 0.1 + q * 0.05, 0.8);
  sing(b, 'strings', 0, 1.4, 1.05);
  sing(b, 'strings', 12, 0.65, 1.05);
  sing(b, 'horn', -12, 0.9);
  if (!n) b.hit('crash', 0, 0.6);
};
/** the church answers, one bar behind the strings */
const church = (b: Bar, first: number) => {
  for (const [i, q] of FIVE.entries()) {
    const x = (b.all - first) * 3;
    /* the fourth is damped when the fifth comes: they are neighbors. And the fifth when everything stops */
    if (q < x || q >= x + 3 || first + Math.floor(q / 3) !== b.all) continue;
    const m = [69, 76, 74, 71, 72][i];
    b.play('bell', q - x, m + 12, [5, 4, 5, 1, 3][i], 0.95);
    /* what cuts through a whole orchestra is the clapper, two octaves up */
    b.play('celesta', q - x, m + 24, 2, 1.5);
  }
};
/** 'Good- night, Mar- row': the last two bars of the theme, bells in the dark. The third one is the porch light, and the name. `from`: how much of it has been said already */
const goodnight = (b: Bar, from = 0) => {
  const say = (beat: number, f: (t: number) => void) => {
    const t = beat - from - b.n * 3;
    if (beat >= from && t >= 0 && t < 3) f(t);
  };
  /* the orchestra is still in the walls */
  say(0, (t) => {
    b.play('kantele', t, 86, 2, 2);
    b.play('felt', t, 74, 2, 1.2);
  });
  say(2, (t) => b.play('kantele', t, 83, 1, 1.4));
  say(3, (t) => {
    b.play('kantele', t, 84, 8, 1.6);
    b.play('felt', t, 72, 8, 1);
    b.play('bell', t, 45, 9, 0.8);
  });
  say(5, (t) => {
    b.play('kantele', t, 84, 6, 0.9);
    b.play('felt', t, 60, 6, 0.8);
  });
};
const SEATS: Cue['seats'] = {
  pad: [0.8],
  strings: [1.5],
  choir: [0.85],
  bell: [1.5],
  horn: [1.05],
  felt: [1],
  kantele: [1.35],
  celesta: [1.35],
  bass: [0.66],
  oo: [0.6],
  hits: [0.9, 0],
};
const C4 = { ch: 'Am | G/B | C | Am/E', tune: 'a4:2 e5 | d5:2 b4 | c5:2 g5 | a5 e6 d6' };
export const TITLES: Record<string, Cue> = {
  opening: {
    bpm: 100,
    beats: 3,
    key: 'Am',
    form: 'I Q A B C X',
    once: true,
    v: 1.35,
    ch: { I: 'Am | Am', Q: 'Am | Am | Am | Am', A: 'Am | G | C | E', B: 'F | G7/F | C/E | E7', C: C4.ch, X: 'Am | Am | Am' },
    tune: { Q: 'a4:2 e5 | d5:2 b4 | c5:3 | -:3', A: 'a4:2 e5 | d5:2 b4 | c5:3 | -:3', B: 'c5:2 g5 | f5:2 d5 | e5:3 | -:3', C: C4.tune },
    seats: SEATS,
    bar: (b) => {
      if (b.sec === 'I') {
        if (!b.n) {
          b.play('bell', 0, 57, 12, 1.3);
          for (const m of [33, 45, 52]) b.play('pad', 1, m, 15, 0.7);
        }
      } else if (b.sec === 'Q') {
        pluck(b, 1.1, 1.3);
        sing(b, 'felt', 0, 0.45, 1.3);
        if (b.n === 2) for (const m of [45, 57]) b.play('pad', 1, m, 5, 0.6);
      } else if (b.sec === 'A' || b.sec === 'B') {
        const B = b.sec === 'B';
        root(b, 'bass', 33, B ? 1 : 0.8);
        voice(b.c, 69, 3).forEach((m, i) => i && b.play('felt', i, m, 1.6, B ? 0.5 : 0.42));
        sing(b, 'strings', 0, B ? 1.15 : 0.95, 1.05);
        sing(b, 'kantele', 12, 0.7, 1.2);
        hold(b, 'pad', 55, 3, B ? 0.8 : 0.55);
        b.hit('low', 0, B ? 0.36 : 0.24);
        if (B) {
          hold(b, 'oo', 64, 3, 0.9);
          b.hit('tom', 2, 0.16, 1.4);
          if (b.n === 3) for (let k = 0; k < 6; k++) b.hit('tom', 1.5 + k / 4, 0.2 + k * 0.09, 1 + k * 0.06);
        }
      } else if (b.sec === 'C') everybody(b);
      else goodnight(b);
      church(b, 15);
    },
  },
  short: {
    bpm: 100,
    beats: 3,
    key: 'Am',
    form: 'I C X',
    once: true,
    v: 1.25,
    ch: { I: 'Am', C: C4.ch, X: 'Am | Am | Am' },
    tune: { C: C4.tune },
    seats: SEATS,
    bar: (b) => {
      if (b.sec === 'I') {
        b.play('bell', 0, 57, 12, 1.3);
        for (const m of [33, 45, 52]) b.play('pad', 1, m, 2.2, 0.8);
        for (let k = 0; k < 6; k++) b.hit('tom', 1.5 + k / 4, 0.2 + k * 0.09, 1 + k * 0.06);
      } else if (b.sec === 'C') everybody(b);
      else goodnight(b);
      church(b, 2);
    },
  },
  /** what is left when somebody presses a key during the opening: '-night, Marrow', at once */
  skip: { bpm: 100, beats: 3, key: 'Am', form: 'X', once: true, v: 1.35, ch: { X: 'Am | Am | Am' }, seats: SEATS, bar: (b) => goodnight(b, 2) },
  // ---- 'next time': ten seconds, and the light in it is wrong
  next: {
    bpm: 120,
    beats: 4,
    key: 'Am',
    form: 'A',
    once: true,
    ch: { A: 'Am | Am | Am | Am | Am' },
    v: 1.3,
    seats: { pedal: [0.4], bell: [1.8], horn: [1.6, 0], glass: [1.4], hits: [0.7, 0], strings: [1.4] },
    tremble: { strings: [11, 0.9] },
    bar: (b) => {
      const W = [57, 64, 62, 59, 58],
        X = [0, 4, 6, 10, 12];
      if (!b.n) for (const m of [33, 45, 52]) b.play('pedal', 0, m, 20, 0.9);
      b.hit('heart', 0, 0.8);
      if (b.n > 1) for (let q = 0; q < 4; q++) b.hit('low', q, (q ? 0.35 : 0.8) * (0.5 + b.n * 0.1), q ? 1.5 : 1);
      if (b.n > 2) for (const m of [69, 70, 75]) b.play('strings', 0, m, 4, 0.4 + b.n * 0.1);
      for (const [i, x] of X.entries())
        if (Math.floor(x / 4) === b.n) {
          b.play('bell', x % 4, W[i] + 12, 8, 1);
          b.play('glass', x % 4, W[i] + 24, 6, 0.8);
          b.play('horn', x % 4, W[i], 3, 0.6);
        }
      if (b.n === 4) b.hit('swell', 0, 0.7, 0.9);
    },
  },
  // ---- the closing card, after the bells: read as long as you like
  card: {
    bpm: 72,
    beats: 3,
    key: 'C',
    form: 'A B',
    ch: { A: 'F | C/E | Dm7 | Am | F | C/E | G7sus | G', B: 'Am | Em | F | C | Dm7 | F | G7sus | G7' },
    tune: {
      A: 'a4:3 | g4:2 c5 | c5:2 a4 | c5:3 | a4:2 c5 | e5:2 c5 | d5:3 | -:3',
      B: 'e5:3 | d5:2 b4 | c5:2 a4 | g4:3 | f4:2 a4 | c5:2 a4 | c5:3 | b4:3',
    },
    seats: { felt: [0.95], pad: [0.6], celesta: [0.9], oo: [0.6] },
    v: 0.9,
    bar: (b) => {
      const V = voice(b.c, 58, 3);
      hold(b, 'pad', 55, 3, 0.7);
      b.play('felt', 0, low(b.c.b, 36), 2.8, 0.55);
      [0, 1, 2, 1].forEach((k, i) => b.play('felt', 0.5 + i / 2, V[k % V.length], 1.6, 0.26));
      if (b.visit % 2 === 0 || b.sec === 'B') sing(b, 'felt', 0, 0.8, 1.3);
      if (b.visit % 2) sing(b, 'celesta', 12, 0.8, 1.6);
      if (b.sec === 'B') hold(b, 'oo', 62, 2, 0.6);
    },
  },
};
/** a cue remembered: its tune and its chords on the felt piano alone, slower, on an old tape */
export const remembered = (q: Cue): Cue => {
  const fast = q.beats > 4 && q.bpm > 160,
    bpm = q.bpm > 160 ? q.bpm / 2 : Math.min(96, q.bpm * 0.92),
    beats = fast ? q.beats / 2 : q.beats,
    tune = fast ? half(q.tune) : q.tune,
    form = q.form.split(' ').find((x) => x[0] !== 'Q' && x[0] !== 'W' && q.tune?.[x[0]]) ?? q.form.split(' ')[0],
    T = tune?.[form[0]] ?? '',
    notes = T.split(/\s+/).filter((x) => x && !'|-'.includes(x[0])).length,
    bars = T.split('|').length;
  return {
    bpm,
    beats,
    key: q.key,
    form,
    once: true,
    ch: q.ch,
    tune,
    seats: { felt: [0.78, -0.1, 0.5] },
    /* many notes are louder than few. Somebody reads while this plays: all of them end up at -26 LUFS, half a decibel more or less */
    v: 1 / Math.sqrt((bpm / 60 / beats) * (notes / bars + (beats - 1) * 0.34 ** 2 + 0.6 ** 2)),
    wobble: 3,
    bar: (b) => {
      b.play('felt', 0, low(b.c.b, 36), b.beats * 0.95, 0.6);
      for (let i = 1; i < b.beats; i++) {
        const V = voice(chordAt(b, i), 55, 3);
        b.play('felt', i, V[i % V.length], 0.95, 0.34);
      }
      for (const n of b.tune) {
        let m = n.m;
        while (m > 81) m -= 12;
        b.play('felt', n.t, m, n.d * 1.3, 1);
      }
    },
  };
};
const half = (t?: Record<string, string>) =>
  t &&
  Object.fromEntries(
    Object.entries(t).map(([k, s]) => [k, s.replace(/([a-g][#b]?\d|-)(?::([\d.]+))?/g, (_, n: string, d?: string) => `${n}:${(d ? +d : 1) / 2}`)]),
  );
/** hits: what the score says when something happens. Written for the key of A, moved to the key of the cue that is running */
export type HitName = 'fright' | 'caught' | 'found' | 'safe' | 'goodnight' | 'home' | 'ask' | 'answer' | 'wrong';
type Stroke = [who: Inst, t: number, m: number, d: number, v: number];
export const HITS: Record<
  HitName,
  { when: 'now' | 'beat'; len: number; notes: Stroke[]; drums?: [Parameters<Bar['hit']>[0], number, number, number?][] }
> = {
  /* everything at once, and something under it that stays */
  fright: {
    when: 'now',
    len: 2.4,
    notes: [
      ...[69, 70, 75, 76, 81, 82].map((m): Stroke => ['strings', 0, m, 0.5, 1.5]),
      ...[45, 46, 51].map((m): Stroke => ['horn', 0, m, 0.9, 1.6]),
      ...[33, 34].map((m): Stroke => ['felt', 0, m, 3, 1.8]),
      ['pedal', 0.05, 33, 2, 1],
      ['bell', 0, 46, 5, 0.9],
    ],
    drums: [
      ['low', 0, 1.8],
      ['iron', 0, 0.9, 0.8],
      ['crash', 0, 0.5, 0.9],
    ],
  },
  /* the light has you: the last two bells, the wrong way round */
  caught: {
    when: 'now',
    len: 2.6,
    notes: [
      ...[59, 71].map((m): Stroke => ['horn', 0, m, 0.5, 1.5]),
      ...[58, 70, 46].map((m): Stroke => ['horn', 0.5, m, 1.7, 1.7]),
      ...[70, 75, 82].map((m): Stroke => ['strings', 0.5, m, 1.5, 1]),
      ['bell', 0, 59, 5, 1],
      ['bell', 0.5, 58, 6, 1.3],
      ['pedal', 0.5, 34, 1.9, 1],
    ],
    drums: [
      ['low', 0, 1.4],
      ['low', 0.5, 1.7, 0.85],
    ],
  },
  /* the first two bells, and the fifth of them, quick and bright */
  found: {
    when: 'beat',
    len: 1.6,
    notes: [
      ...[69, 76, 81, 88].map((m, i): Stroke => ['kantele', i * 0.11, m, 2.4, 1 + i * 0.12]),
      ...[57, 64, 69].map((m, i): Stroke => ['felt', i * 0.11, m, 2.2, 0.8]),
      ['glock', 0.33, 88, 1.5, 0.7],
    ],
  },
  /* the cluster opens into a chord, everybody breathes out */
  safe: {
    when: 'beat',
    len: 3.2,
    notes: [
      ...[57, 60, 64, 69].map((m): Stroke => ['pad', 0, m, 2.4, 1]),
      ...[69, 72, 76].map((m): Stroke => ['strings', 0.1, m, 2, 0.8]),
      ...[60, 64, 69, 76].map((m, i): Stroke => ['felt', 0.12 * i, m, 3, 0.8]),
      ['bass', 0, 45, 2.4, 1],
      ['celesta', 0.5, 84, 3, 0.8],
    ],
  },
  /* 'Good- night, Mar- row': the end of the theme, as far as it gets before the last episode. For whoever has just said it, or is about to */
  goodnight: {
    when: 'beat',
    len: 5,
    notes: [74, 71, 72, 72].flatMap((m, i): Stroke[] => {
      const t = [0, 0.9, 1.35, 2.25][i],
        d = [1.2, 0.45, 5, 4][i];
      return [
        ['kantele', t, m + 12, d, [0.8, 0.9, 1.1, 0.6][i]],
        ['felt', t, i === 3 ? 60 : m, d, 0.6],
        ...(i === 2 ? [57, 64].map((q): Stroke => ['felt', t, q, 4, 0.4]) : []),
      ];
    }),
  },
  /* only in the last episode: the phrase comes home, and so does the name. Its words fall on 1.35, 2.25, 2.7 and 3.6 */
  home: {
    when: 'beat',
    len: 6,
    notes: [
      ...[69, 76, 74, 71, 69].flatMap((m, i): Stroke[] => {
        /* four bells that stop for the fifth, and the fifth rings as long as it likes */
        const t = [0, 0.9, 1.35, 2.25, 2.7][i],
          ring = (d: number) => (i === 4 ? d : Math.min(d, 2.75 - t));
        return [
          ['bell', t, m, ring(6), 1.1],
          ['strings', t, m, i === 4 ? 4 : 1, 1.1],
          ['kantele', t, m + 12, ring(5), 0.8],
        ];
      }),
      ['bell', 3.6, 57, 5, 0.6],
      ['kantele', 3.6, 81, 4, 0.5],
      ...[57, 61, 64, 69].map((m): Stroke => ['pad', 2.7, m, 3.6, 1]),
      ...[45, 57, 61, 64].map((m): Stroke => ['felt', 2.7, m, 4, 0.7]),
      ['bass', 2.7, 45, 3, 1.1],
      ...[69, 73, 76].map((m): Stroke => ['oo', 2.7, m, 3.2, 0.9]),
    ],
  },
  /* the same phrase as far as the last note but one, and there it stays: for a hand that is already on the light switch */
  ask: {
    when: 'beat',
    len: 12,
    notes: [
      ...[69, 76, 74, 71].flatMap((m, i): Stroke[] => {
        const t = [0, 1.25, 1.9, 3.1][i],
          d = [1.2, 0.6, 1.2, 8][i];
        return [
          ['felt', t, m, d + 1, 1.1],
          ['kantele', t, m + 12, d + 1, 0.7],
          ['strings', t, m, d, i === 3 ? 0.75 : 0.6],
        ];
      }),
      ...[52, 64, 68].map((m): Stroke => ['pad', 3.1, m, 8, 0.7]),
      ['bass', 3.1, 40, 4, 0.8],
    ],
  },
  /* and the note that has been missing all season, with everybody under it. 'Good- night' was the question, 'Mar- row' is this: the second half of the word is small, and it is dark already */
  answer: {
    when: 'now',
    len: 7,
    notes: [
      ['bell', 0, 69, 6, 1.2],
      ['bell', 0, 57, 7, 0.8],
      ['kantele', 0, 81, 4, 1.2],
      ['kantele', 1.25, 69, 5, 0.8],
      ['felt', 1.25, 57, 5, 0.6],
      ...[45, 57, 61, 64, 69].map((m, i): Stroke => ['felt', 0.03 * i, m, 6, 1]),
      ...[57, 64, 69, 73].map((m): Stroke => ['strings', 0, m, 4.5, 0.85]),
      ...[61, 64, 69].map((m): Stroke => ['oo', 0, m, 4.5, 0.9]),
      ...[45, 57, 61].map((m): Stroke => ['pad', 0, m, 5, 0.8]),
      ['bass', 0, 33, 4, 1],
    ],
  },
  /* the lamplighter's signature, small and far away: Wren's five bells with a last note that is not right */
  wrong: {
    when: 'beat',
    len: 5,
    notes: [69, 76, 74, 71, 70].flatMap((m, i): Stroke[] => [
      ['glass', [0, 0.9, 1.35, 2.25, 2.7][i], m + 12, i === 4 ? 4 : 2, i === 4 ? 1.1 : 0.9],
      ['felt', [0, 0.9, 1.35, 2.25, 2.7][i], m, i === 4 ? 4 : 2, 0.5],
    ]),
  },
};
