// The eight machines at the Quarter Moon. Four channels each: two square waves, a triangle and some noise, played live by music/chip.ts,
// so that a tune can speed up with the score without going up in pitch, and fall over its own feet when you lose.
// Each is in a key of its own on purpose. Eight machines in eight different keys is what the thing in the arcade cannot stand.
import type { Chip, Part, Song } from '../songs';
export const CABINETS: Record<string, Song> = {};
const song = (id: string, s: Song) => (CABINETS[id] = s);
/** `gain` makes them equally loud: -21 LUFS, whoever has more notes */
const cabinet = (id: string, title: string, gain: number, bpm: number, beats: number, form: string, parts: Record<string, Part>, chip: Chip) =>
  song(id, {
    title,
    by: 'Korpela & Daughter',
    year: id === 'rustbelt' ? 1985 : 1982,
    gain,
    bpm,
    beats,
    style: 'cabinet',
    medium: 'cabinet',
    form,
    parts,
    chip,
  });
cabinet(
  'mothrun',
  'Moth Run',
  0.72,
  150,
  4,
  'A B A B2',
  {
    A: {
      ch: 'F#m | D | E | C#',
      lead: 'f#5:.5 g#5:.5 a5 c#6:.5 b5:.5 a5 | f#5:1.5 a5:.5 d6:2 | e6:.5 d6:.5 b5 g#5:.5 b5:.5 e5 | f5 g#5:.5 b5:.5 c#6:2',
    },
    B: {
      ch: 'Bm | F#m | D E | C#',
      lead: 'd6:.5 -:.5 d6:.5 c#6:.5 b5 f#5 | a5:.5 -:.5 a5:.5 b5:.5 c#6:2 | d6 a5 e6 b5 | c#6:.5 c#6:.5 g#5:.5 g#5:.5 f5:2',
    },
    B2: { ch: 'Bm | F#m | D C# | F#m', lead: 'd6:.5 -:.5 d6:.5 c#6:.5 b5 f#5 | a5:.5 -:.5 a5:.5 b5:.5 c#6:2 | d6 a5 g#5 f5 | f#5:3 -' },
  },
  { bass: '0 12 0 12 0 12 0 12', beat: 'k.h.s.h.k.hks.h.', arp: 'fast' },
);
cabinet(
  'loonlake',
  'Loon Dive',
  1.27,
  92,
  3,
  'A B',
  {
    A: { ch: 'Eb | Eb | F/Eb | F/Eb | Ab | Gm | Fm7 | Bb', lead: 'bb4:2 eb5 | g5:3 | a5:2 f5 | c5:3 | c5:2 eb5 | d5:2 bb4 | ab4:2 c5 | f5:3' },
    B: { ch: 'Eb | Cm | Ab | F | Eb/Bb | Bb7 | Ab/Eb | Eb', lead: 'g5:2 bb5 | eb6:3 | c6:2 ab5 | a5:3 | g5:2 eb5 | f5:2 d5 | c5:2 ab4 | bb4:3' },
  },
  { bass: '0 . . . . .', beat: '', arp: 'waltz', glide: 0.14, duty: 0.25 },
);
cabinet(
  'nightmail',
  'Rural Route',
  0.97,
  138,
  4,
  'A A B A',
  {
    A: {
      ch: 'Cm | Ab | Fm | G7',
      lead: 'c5:.5 -:.5 c5:.5 eb5:.5 g5 eb5 | c6:.5 b5:.5 bb5:.5 ab5:.5 eb5:2 | f5:.5 -:.5 f5:.5 ab5:.5 c6 ab5 | g5:.5 f#5:.5 g5:.5 b5:.5 d5:2',
    },
    B: { ch: 'Eb | Bb | Ab | G7', lead: 'g5:1.5 bb5:.5 g5 eb5 | f5:1.5 ab5:.5 f5 d5 | eb5:.5 c5:.5 eb5:.5 ab5:.5 c6 ab5 | g5 - b4:.5 d5:.5 g5' },
  },
  { bass: '0 . 7 . 0 . 7 5', beat: 'k...h...s...h.h.', arp: 'off', duty: 0.125 },
);
cabinet(
  'sawmill',
  'Saw Mill',
  1,
  144,
  4,
  'A A B A',
  {
    A: {
      ch: 'G | C | G | D',
      lead: 'b4:.5 d5:.5 g5:.5 b5:.5 a5:.5 g5:.5 e5:.5 d5:.5 | e5:.5 g5:.5 c6:.5 b5:.5 a5:.5 g5:.5 e5 | d5:.5 g5:.5 b5:.5 d6:.5 b5:.5 g5:.5 d5 | f#5:.5 a5:.5 d6:.5 c6:.5 a5:.5 f#5:.5 d5',
    },
    B: {
      ch: 'Em | C | D | G',
      lead: 'e5 e5:.5 g5:.5 b5 g5 | e5:.5 g5:.5 c6 g5 e5 | d5:.5 f#5:.5 a5:.5 d6:.5 c6:.5 a5:.5 f#5:.5 a5:.5 | g5 b5:.5 a5:.5 g5:2',
    },
  },
  { bass: '0 . 7 . 0 . 7 .', beat: 'k...r---k...r---', arp: 'off', duty: 0.5 },
);
cabinet(
  'rustbelt',
  'Rust Belt',
  0.85,
  126,
  4,
  'A',
  {
    A: {
      ch: 'Em | Em | Am | Em | C | B7 | Em | Em',
      lead: 'e5 g5:.5 a5:.5 bb5:.5 a5:.5 g5 | e5:1.5 d5:.5 e5:2 | a5 c6:.5 d6:.5 eb6:.5 d6:.5 c6 | b5:1.5 a5:.5 g5:2 | c6:.5 c6:.5 g5 e5 c5 | b5:.5 b5:.5 f#5 d#5 b4 | e5 g5:.5 a5:.5 bb5:.5 a5:.5 g5 | e5:3 -',
    },
  },
  { bass: '0 0 7 0 10 0 7 0', beat: 'k.hhs.hhk.hhs.hh', arp: 'chug', duty: 0.25 },
);
cabinet(
  'muskiepatrol',
  'Muskie Patrol',
  0.85,
  120,
  4,
  'A A B A',
  {
    A: { ch: 'Bb | Gm | F7 | Bb', lead: 'bb4:1.5 d5:.5 f5 d5 | g5:1.5 f5:.5 d5:2 | c5:1.5 eb5:.5 a5 f5 | bb5:2 f5:2' },
    B: { ch: 'Eb | Bb | C7 | F7', lead: 'g5 g5:.5 ab5:.5 bb5 g5 | f5 d5 bb4 d5 | e5:.5 g5:.5 bb5 g5 e5 | f5:2 c6:2' },
  },
  { bass: '0 . 7 . 0 . 7 .', beat: 'k.s.s.s.k.s.ssss', arp: 'ping', duty: 0.5 },
);
cabinet(
  'coppercage',
  'Copper Cage',
  1.25,
  132,
  4,
  'A A B A',
  {
    A: {
      ch: 'Bm | G | Em | F#',
      lead: 'b5:.5 f#5:.5 d5:.5 b4:.5 f#4 - | b5:.5 g5:.5 d5:.5 b4:.5 g4 - | g5:.5 e5:.5 b4:.5 g4:.5 e4 - | f#5:.5 c#5:.5 a#4:.5 f#4:.5 c#4 -',
    },
    B: { ch: 'D | A | G | F#', lead: 'd5 f#5 a5 f#5 | c#5 e5 a5 e5 | b4 d5 g5 d5 | a#4 c#5 f#5:2' },
  },
  { bass: '0 . . 0 . . 0 .', beat: 'k.....k...h.s...', arp: 'echo', duty: 0.25 },
);
/* out of order for as long as anybody remembers. Most of its notes are gone */
cabinet(
  'starpike',
  'Star Pike',
  1.5,
  84,
  4,
  'A',
  { A: { ch: 'C# | C# | F# | G#', lead: 'c#5:.5 -:2.5 g#5 | -:2 f5:.5 -:1.5 | -:3 c#6:.5 -:.5 | -:4' } },
  { bass: '0 . . . . . . .', beat: '................', arp: 'none', duty: 0.125 },
);
