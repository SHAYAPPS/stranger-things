// What an effect is. How loud it should be and how much the room answers stand beside the recipe; the tables are in the other files of this folder.
import type { Node_, Syn } from '../syn';
/** makes one sound: into d, at the time t; r is its pitch or its size (twice r is an octave higher, half as big), R a random number from 0 to 1 */
export type Make = (S: Syn, d: Node_, t: number, r: number, R: () => number) => void;
export type Fx = [
  /** how loud its loudest 0.4 seconds are at v 1, LUFS (see PLAN in mix.ts). A click of a hundredth of a second needs a low number */
  lv: number,
  /** how much of it goes into the room */
  rev: number,
  f: Make,
  /** a bell, a scare, a crash: everything else steps back for a moment */
  big?: boolean,
  /** it has so many parts that it is worked out once, this many seconds of it, and played from memory from the second time on */
  sec?: number,
];
export type Table = Record<string, Fx>;
/** a throat or a box: what goes in comes out with its vowels. [hertz, how sharp, how loud] */
export const throat = (S: Syn, d: Node_, f: number[][], dry = 0) => {
  const i = S.c!.createGain();
  for (const [h, q, a] of f) i.connect(S.filt(S.gain(d, a), 'bandpass', h, q));
  if (dry) i.connect(S.gain(d, dry));
  return i;
};
/** nothing alive draws a straight line: the melody [[seconds, how high], ...] with its corners rounded, and it drifts a little */
export const alive = (line: number[][], R: () => number, step = 0.03, loose = 0.004) => {
  const out: number[][] = [],
    end = line[line.length - 1][0];
  let i = 0,
    off = 0;
  for (let q = Math.min(step, end); ; q = Math.min(q + step, end)) {
    while (i < line.length - 2 && q > line[i + 1][0]) i++;
    const [a, x] = line[i],
      [b, y] = line[i + 1],
      u = 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, (q - a) / Math.max(1e-4, b - a))));
    off = off * 0.85 + loose * (R() - 0.5) * 2;
    out.push([q, x * Math.pow(y / x, u) * (1 + off)]);
    if (q >= end) return out;
  }
};
/** times of `n` things that come quicker and quicker (k < 1) or slower and slower (k > 1), starting `d` apart */
export const run = (n: number, d: number, k: number) => {
  const a = [0];
  for (let i = 1; i < n; i++) a.push(a[i - 1] + d * Math.pow(k, i - 1));
  return a;
};
