// The small sounds of things that are found: what a belonging does in the hand, five notes with the last one wrong, and the rooms one hears when one
// dials a year. All of it is short, quiet and made here; nothing plays while there is no sound (tests, the first second).
import * as THREE from 'three';
import { A, BELLS } from '../../core/audio';
import { hz } from '../../core/sound';
export type To = AudioNode;
/** build a sound: `f` gets a place to connect to and the time. `p`: where in the world it comes from */
export function snd(f: (d: To, t: number) => void, o: { rev?: number; p?: THREE.Vector3; v?: number; ref?: number; bus?: string } = {}) {
  if (!A.c || A.c.state !== 'running') return;
  f(A.node({ rev: 0.25, ...o } as any), A.c.currentTime + 0.01);
}
/** the same down a telephone line: no bottom, no top, and the line itself is there for `len` seconds. Gives back how to end it early */
export function downTheLine(f: (d: To, t: number) => void, len = 5, v = 1) {
  if (!A.c || A.c.state !== 'running') return () => {};
  const c = A.c,
    t = c.currentTime + 0.01,
    out = c.createGain(),
    lo = c.createBiquadFilter(),
    hi = c.createBiquadFilter();
  lo.type = 'highpass';
  lo.frequency.value = 330;
  hi.type = 'lowpass';
  hi.frequency.value = 2900;
  out.gain.setValueAtTime(v, t);
  lo.connect(hi)
    .connect(out)
    .connect(A.node({ rev: 0.06 } as any) as AudioNode);
  A.nz(lo as any, t, len, 0.012, { f: 1500, q: 0.4, a: 0.2 });
  f(lo, t + 0.25);
  return (fade = 0.12) => out.gain.setTargetAtTime(0, c.currentTime, fade / 3);
}
/** it rings at the other end: two seconds, and then four of nothing */
export const ringing = (d: To, t: number) => {
  for (const f of [440, 480]) A.osc(d as any, t, f, 1.9, 0.05, { a: 0.01, hold: true });
};
/** Wren's five bells, as small as a music box. `off` is how wrong the last one is, in semitones; `skip` leaves out the ones that are not there */
export const five = (o: { off?: number; up?: number; gap?: number; v?: number; p?: THREE.Vector3; flat?: number; big?: boolean; n?: number } = {}) =>
  snd(
    (d, t) =>
      BELLS.slice(0, o.n ?? 5).forEach((m, i) =>
        A.bellAt(
          d,
          t + i * (o.gap ?? 0.24),
          hz(m + (o.up ?? 12) - (o.flat ?? 0) + (i === 4 ? (o.off ?? 0) : 0)),
          o.v ?? 0.12,
          o.big ? 5 : 2.6,
          !!o.big,
        ),
      ),
    { rev: 0.5, p: o.p, ref: 4 },
  );
/** a free reed, with somebody's breath in it */
export const reed = (f: number, dur: number, v = 1) =>
  snd((d, t) => {
    A.osc(d, t, f, dur, 0.05 * v, { w: 'sawtooth', a: 0.05, hold: true });
    A.osc(d, t, f * 2.003, dur * 0.9, 0.02 * v, { w: 'square', a: 0.06, hold: true });
    A.nz(d, t, dur, 0.03 * v, { f: 2600, q: 0.8, a: 0.05 });
  });
/** a telephone wire in the wind, a mile long */
export const wire = () =>
  snd(
    (d, t) => {
      for (const [q, v] of [
        [1, 0.08],
        [1.497, 0.05],
        [2.01, 0.03],
        [3.02, 0.012],
      ])
        A.osc(d, t, 118 * q, 2.8, v, { a: 0.9, to: 121 * q, vib: 9, vf: 2.3 });
    },
    { rev: 0.6 },
  );
/** wood on wood, twice, and it rings: that is how he knew the seam was tight */
export const mallet = (o: { v?: number; n?: number } = {}) =>
  snd(
    (d, t) => {
      for (let i = 0; i < (o.n ?? 2); i++) {
        const T = t + i * 0.46;
        A.osc(d, T, 910, 0.16, 0.16 * (o.v ?? 1), { to: 860 });
        A.osc(d, T, 1730, 0.09, 0.07 * (o.v ?? 1));
        A.nz(d, T, 0.02, 0.3 * (o.v ?? 1), { f: 2100, q: 1.2 });
      }
    },
    { rev: 0.4 },
  );
/** something thin and metal, set down */
export const ting = (f: number, dur = 1.2, v = 0.1) =>
  snd((d, t) => {
    for (const [q, k] of [
      [1, 1],
      [2.76, 0.6],
      [5.4, 0.3],
    ])
      A.osc(d, t, f * q, dur / q, v * k);
  });
/** two or three small ones that knock together */
export const rattle = (f: number, n = 5, v = 0.1) =>
  snd((d, t) => {
    for (let i = 0; i < n; i++) {
      const T = t + i * 0.07 + Math.random() * 0.04;
      A.osc(d, T, f * (0.9 + Math.random() * 0.3), 0.05, v);
      A.nz(d, T, 0.012, v * 2, { f: f * 2.4, q: 2 });
    }
  });
/** paper being unfolded */
export const rustle = (v = 0.12) =>
  snd((d, t) => {
    for (let i = 0; i < 7; i++)
      A.nz(d, t + i * 0.06 + Math.random() * 0.05, 0.05 + Math.random() * 0.06, v * (0.4 + Math.random() * 0.6), {
        f: 2400 + Math.random() * 3000,
        q: 0.9,
      });
  });
