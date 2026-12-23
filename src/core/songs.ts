// Songs that exist inside the story: on Vic's show, in the jukebox, on June's tapes. All of them are ours, by bands that never existed.
// A song is written like a cue in score.ts: a function that is called once for every beat and plays its notes with the instruments of `Score`.
import type { Score } from './score';
import { hz } from './sound';
export interface Song {
  /** as it stands on the label */
  title: string;
  by: string;
  /** seconds per beat, and how many beats until it is over */
  b: number;
  beats: number;
  f: (S: Score, i: number, t: number, g: GainNode, b: number) => void;
}
export const SONGS: Record<string, Song> = {};
export const song = (id: string, s: Song) => (SONGS[id] = s);
/* a slow one, to try things with */
song('harbor', {
  title: 'Last One on the Pier',
  by: 'Dale Harju and the Pelicans',
  b: 0.5,
  beats: 128,
  f: (S, i, t, g, b) => {
    const ch = [
      [45, 57, 60, 64],
      [41, 57, 60, 65],
      [48, 55, 60, 64],
      [43, 55, 59, 62],
    ][Math.floor(i / 8) % 4];
    if (i % 4 === 0) S.osc(g, t, hz(ch[0]), b * 3.4, 0.4, { w: 'triangle', a: 0.01 });
    if (i % 2) S.felt(g, t, ch[1 + (Math.floor(i / 2) % 3)] + 12, 0.18, b * 3);
    if (i % 4 === 2) S.nz(g, t, 0.12, 0.12, { ty: 'highpass', f: 3200 });
    const M = [76, 0, 0, 74, 72, 0, 69, 0, 72, 0, 0, 74, 76, 0, 0, 0, 79, 0, 0, 76, 74, 0, 72, 0, 71, 0, 0, 72, 74, 0, 0, 0];
    if (M[i % 32]) S.reed(g, t, M[i % 32], 0.5, b * 1.9);
  },
});
