// Songs that exist inside the story: on Vic's show, in the jukebox, on June's tapes, in the machines at the Quarter Moon. All of them are ours, by bands that never existed.
// A song is a handful of strings (see music/theory.ts for how they are written). `A.song(id)` in score.ts plays it. How to add one: docs/handbook/music.md
import { LINNEA } from './songs/linnea';
import { RECORDS } from './songs/records';
import { MARROW } from './songs/marrow';
import { CABINETS } from './songs/cabinets';
export interface Part {
  /** the chords, bar by bar: 'Am | G | C E7' */
  ch: string;
  /** beats that lie before the first bar: "There's a | plate in the..." */
  up?: number;
  /** the tune of the solo instrument; a riff, for bands that have one */
  lead?: string;
  riff?: string;
  /** the tune that is sung, the sounds of its words (one group a note, see music/singer.ts) and the words as people read them. '/' ends a line, in both */
  vox?: string;
  ph?: string;
  w?: string;
  /** a second singer: true a third below, 'oct' an octave above */
  two?: boolean | 'oct';
  /** strings, claps, small bells: whatever this band saves for the good part */
  str?: boolean;
  toms?: boolean;
  /** the guitar has the tune: picked in sixteenths on the beach, trembling in the waltz */
  pick?: boolean;
  /** the band stops for so many bars */
  stop?: number;
  /** last part: ends on its last chord */
  end?: boolean;
  /** a tone on the last beat: next picture, please */
  beep?: boolean;
}
/** how a machine in the arcade plays its tune */
export interface Chip {
  /** eight steps of a bar (six in three-four), in semitones above the root of the chord; '.' is a rest */
  bass: string;
  /** sixteen steps: k kick, s snare, h hat, r a rasp that lasts as long as the '-' after it */
  beat: string;
  /** what the second square wave does */
  arp: 'fast' | 'off' | 'waltz' | 'chug' | 'ping' | 'echo' | 'none';
  /** how thin the first one is: 0.125 thin, 0.5 round */
  duty?: number;
  /** seconds to slide from one note to the next */
  glide?: number;
}
export interface Song {
  /** as it stands on the label */
  title: string;
  by: string;
  year: number;
  /** a line for the back of the sleeve */
  note?: string;
  /** the words, line by line, and when they are sung. Nobody writes them here: they are read off the parts (see `words`) */
  readonly words?: Line[];
  bpm: number;
  beats: number;
  /** where the second half of a beat falls: 0.5 straight, 0.64 swung */
  sw?: number;
  /** which band (music/styles.ts), or 'cabinet' for the machines (music/chip.ts) */
  style: string;
  /** the parts in the order they are played: 'I V C V C E' */
  form: string;
  parts: Record<string, Part>;
  /** what it is usually heard through (music/media.ts) */
  medium?: Medium;
  /** measured once: makes every song equally loud */
  gain?: number;
  chip?: Chip;
}
export type Medium = 'air' | 'am' | 'tape' | 'jukebox' | 'speaker' | 'drivein' | 'hall' | 'gym' | 'cabinet' | 'phone' | 'drowned';
export const SONGS: Record<string, Song> = {};
export const song = (id: string, s: Song) => (SONGS[id] = Object.defineProperty(s, 'words', { get: () => words(id), configurable: true }));
for (const [id, s] of Object.entries({ ...LINNEA, ...RECORDS, ...MARROW, ...CABINETS })) song(id, s);
export const seconds = (s: Song, form = s.form) => form.split(' ').reduce((a, p) => a + (s.parts[p].ch.split('|').length * s.beats * 60) / s.bpm, 0);
export interface Line {
  /** when it is sung, from the start of the song, and for how long */
  t: number;
  d: number;
  line: string;
  /** when each of its notes begins, one for every syllable */
  at: number[];
}
/** the words of a song and when they are sung: for a cassette player, a lyric sheet, a caption */
export function words(id: string, form = SONGS[id].form): Line[] {
  const s = SONGS[id],
    o: Line[] = [],
    q = 60 / s.bpm;
  let t = 0;
  for (const p of form.split(' ')) {
    const { vox, ph, w, ch, up = 0 } = s.parts[p];
    if (vox && ph && w) {
      /* the beats of every sung note: from, to */
      const at: [number, number][] = [];
      let b = -up;
      for (const k of vox.replace(/\|/g, ' ').trim().split(/\s+/)) {
        const d = +(k.split(':')[1] ?? 1);
        if (k[0] !== '-') at.push([b, b + d]);
        b += d;
      }
      let n = 0;
      for (const [i, l] of w.split('/').entries()) {
        const k = (ph.split('/')[i] ?? '').trim().split(/\s+/).length,
          from = Math.max(0, t + at[n][0] * q),
          notes = at.slice(n, (n += k));
        o.push({ t: from, d: t + notes[k - 1][1] * q - from, line: l.trim(), at: notes.map((x) => t + x[0] * q) });
      }
    }
    t += ch.split('|').length * s.beats * q;
  }
  return o;
}
