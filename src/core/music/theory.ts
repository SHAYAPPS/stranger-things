// How music is written down. Everything here turns strings into numbers; nothing makes a sound.
//   tune    'a4:2 e5 | d5:2 b4 | c5:3'   note, ':' and its length in beats (1 if left out), '-' is a rest, '|' the bar line
//   chords  'Am | G | C E7 | F/C | -'    one or more to a bar, sharing it equally; '-': nobody plays
export interface Note {
  /** beats from the start of the line, and how many beats long */
  t: number;
  d: number;
  /** MIDI number: 69 is the A above middle C */
  m: number;
}
export interface Chord {
  /** pitch class of the root and of the lowest note (0 = C) */
  r: number;
  b: number;
  /** the notes, in semitones above the root */
  q: number[];
  min: boolean;
}
const N: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const sh = (a?: string) => (a === '#' ? 1 : a === 'b' ? -1 : 0);
export const midi = (s: string) => {
  const m = /^([a-g])([#b]?)(-?\d)$/.exec(s);
  if (!m) throw new Error(`not a note: "${s}"`);
  return 12 * (+m[3] + 1) + N[m[1]] + sh(m[2]);
};
export const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
const QUAL: Record<string, number[]> = {
  '': [0, 4, 7],
  m: [0, 3, 7],
  '7': [0, 4, 7, 10],
  m7: [0, 3, 7, 10],
  maj7: [0, 4, 7, 11],
  '6': [0, 4, 7, 9],
  m6: [0, 3, 7, 9],
  m9: [0, 3, 7, 10, 14],
  '9': [0, 4, 7, 10, 14],
  '13': [0, 4, 10, 14, 21],
  add9: [0, 4, 7, 14],
  madd9: [0, 3, 7, 14],
  sus: [0, 5, 7],
  sus2: [0, 2, 7],
  '7sus': [0, 5, 7, 10],
  dim: [0, 3, 6],
  dim7: [0, 3, 6, 9],
  aug: [0, 4, 8],
  '5': [0, 7],
  '1': [0],
};
const memo = new Map<string, Chord>();
export const chord = (s: string): Chord => {
  let c = memo.get(s);
  if (c) return c;
  const m = /^([A-G])([#b]?)(\w*?)(?:\/([A-G])([#b]?))?$/.exec(s),
    q = m && QUAL[m[3]];
  if (!m || !q) throw new Error(`not a chord: "${s}"`);
  const r = (N[m[1].toLowerCase()] + sh(m[2]) + 12) % 12;
  c = { r, q, b: m[4] ? (N[m[4].toLowerCase()] + sh(m[5]) + 12) % 12 : r, min: q.includes(3) };
  memo.set(s, c);
  return c;
};
/** nobody plays */
const NONE: Chord = { r: 0, b: 0, q: [], min: false };
export const bars = (s: string) =>
  s.split('|').map((b) =>
    b
      .trim()
      .split(/\s+/)
      .map((x) => (x === '-' ? NONE : chord(x))),
  );
/** a tune as a list of notes; the length of the line in beats is in `.len` */
export const line = (s: string): Note[] & { len: number } => {
  const o = [] as unknown as Note[] & { len: number };
  let t = 0;
  for (const b of s.split('|'))
    for (const k of b.trim().split(/\s+/)) {
      if (!k) continue;
      const [n, l] = k.split(':'),
        d = l ? +l : 1;
      if (n !== '-') o.push({ t, d, m: midi(n) });
      t += d;
    }
  o.len = t;
  return o;
};
/** the notes of a chord gathered around a middle, so that the parts move as little as they can */
export const voice = (c: Chord, at: number, n = 4) => {
  const l = [
      ...new Set(
        c.q.map((q) => {
          let m = c.r + (q % 12);
          while (m < at - 6) m += 12;
          while (m > at + 6) m -= 12;
          return m;
        }),
      ),
    ].sort((a, b) => a - b),
    i = l.findIndex((m, k) => l[k + 1] - m === 1);
  if (i >= 0) {
    /* two neighbors rub (the E and the F of Fmaj7): the lower one goes up an octave. If that is a note too many, the bass has the root anyway */
    l.push(l.splice(i, 1)[0] + 12);
    if (l.length > n)
      l.splice(
        l.findIndex((m) => (m - c.r) % 12 === 0),
        1,
      );
  }
  return l.slice(0, n);
};
/** the lowest note of this pitch class at or above `from` */
export const low = (pc: number, from: number) => {
  let m = pc;
  while (m < from) m += 12;
  return m;
};
export const inChord = (c: Chord, m: number) => c.q.some((q) => (c.r + q) % 12 === ((m % 12) + 12) % 12);
/** the second voice: the nearest note of the chord a third or more below (or above, with dir 1) */
export const beside = (c: Chord, m: number, dir: 1 | -1 = -1) => {
  let q = m + 3 * dir;
  while (!inChord(c, q) && Math.abs(q - m) < 10) q += dir;
  return q;
};
/** a small random number machine: the same seed always plays the same way */
export const dice = (s: number) => {
  let q = (Math.abs(Math.round(s)) % 2147483646) + 1;
  return () => ((q = (q * 16807) % 2147483647) - 1) / 2147483646;
};
