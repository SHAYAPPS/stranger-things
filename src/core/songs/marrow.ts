// Music by people you can meet: the polka hour, the organ at the Vista, the pep band, a boy with a frog, a man alone at a radio station, a father.
import type { Song } from '../songs';
export const MARROW: Record<string, Song> = {};
const song = (id: string, s: Song) => (MARROW[id] = s);
song('loyly', {
  title: 'Shut the Door, You’re Letting the Löyly Out',
  by: 'The Steam Room Six',
  year: 1971,
  gain: 0.545,
  note: 'Thursday, polka hour. Löyly is the steam. There were never more than four of them.',
  bpm: 126,
  beats: 2,
  style: 'polka',
  medium: 'am',
  form: 'I A A B A B A E',
  parts: {
    I: { ch: 'Gm | D7 | Gm | D7', lead: 'g5:.5 -:.5 d5:.5 -:.5 | f#5:.5 -:.5 d5:.5 -:.5 | g5:.5 bb5:.5 a5:.5 g5:.5 | f#5:.5 -:1.5' },
    A: {
      ch: 'Gm | Gm | D7 | D7 | D7 | D7 | Gm | Gm | Gm | G7 | Cm | Cm | Gm | D7 | Gm | Gm',
      lead: 'g5:.25 f#5:.25 g5:.25 a5:.25 bb5:.5 d5:.5 | eb5:.5 d5:.5 g4 | f#5:.25 e5:.25 f#5:.25 g5:.25 a5:.5 c5:.5 | bb4:.5 a4:.5 d5 | c5:.5 d5:.25 eb5:.25 f#5:.5 a5:.5 | c6:.5 a5:.5 f#5 | bb5:.5 a5:.25 g5:.25 f#5:.5 g5:.5 | d5:2 | g5:.25 f#5:.25 g5:.25 a5:.25 bb5:.5 d5:.5 | b4:.5 d5:.5 f5 | eb5:.25 d5:.25 eb5:.25 f5:.25 g5:.5 c5:.5 | ab5:.5 g5:.5 eb5 | d5:.5 g5:.5 bb5:.5 d6:.5 | c6:.5 a5:.5 f#5:.5 a5:.5 | g5:.5 d5:.5 bb4:.5 d5:.5 | g4 -',
    },
    B: {
      ch: 'Bb | Bb | F7 | F7 | F7 | F7 | Bb | Bb | Bb | Bb7 | Eb | Eb | Bb | F7 | Bb | D7',
      lead: 'd5 f5 | bb5:1.5 a5:.5 | g5 eb5 | f5:2 | c5 eb5 | a5:1.5 g5:.5 | f5 d5 | bb4:2 | d5 f5 | bb5:1.5 ab5:.5 | g5 bb5 | eb5:2 | d5:.5 f5:.5 bb5:.5 d6:.5 | c6 a5 | bb5:2 | a5:.5 g5:.5 f#5',
      two: true,
    },
    E: { ch: 'Gm | Gm', lead: 'd5:.5 bb4:.5 g4 | -:2', end: true },
  },
});
song('hats', {
  title: 'Kindly Remove Your Hats',
  by: 'Mrs. Hedvig Nyholm at the Vista organ',
  year: 1986,
  gain: 0.73,
  note: 'Played before the picture, during the picture, and on request after the picture.',
  bpm: 112,
  beats: 4,
  sw: 0.6,
  style: 'organ',
  medium: 'hall',
  form: 'I A A2 B A2 E',
  parts: {
    I: { ch: 'Bb7 | Bb7', lead: 'bb4 d5 f5 ab5 | g5:.5 f5:.5 d5 bb4:2' },
    A: {
      ch: 'Eb | C7 | F7 | Bb7 | Eb C7 | Fm7 Bb7 | Eb Ab | Bb7',
      lead: 'g5:1.5 ab5:.5 g5 eb5 | e5:1.5 g5:.5 c5:2 | a4:1.5 c5:.5 eb5 f5 | d5:3 bb4 | g5:1.5 ab5:.5 bb5 g5 | f5 ab5:.5 f5:.5 d5:2 | eb5 g5 c5 eb5 | f5:2 bb4:2',
    },
    A2: {
      ch: 'Eb | C7 | F7 | Bb7 | Eb C7 | Fm7 Bb7 | Eb Ab | Eb',
      lead: 'g5:1.5 ab5:.5 g5 eb5 | e5:1.5 g5:.5 c5:2 | a4:1.5 c5:.5 eb5 f5 | d5:3 bb4 | g5:1.5 ab5:.5 bb5 g5 | f5 ab5:.5 f5:.5 d5:2 | eb5 g5 c5 d5 | eb5:3 -',
    },
    B: {
      ch: 'Ab | Abm6 | Eb/G | C7 | F7 | F7 | Bb7 | Bb7',
      lead: 'c6:1.5 bb5:.5 ab5 c5 | b5:1.5 ab5:.5 f5 eb5 | g5 bb5 g5 eb5 | e5:3 c5 | f5 a5 c6 a5 | f5 eb5 c5 a4 | bb4 d5 f5 ab5 | f5:3 -',
      str: true,
    },
    E: { ch: 'Eb Ab | Eb', lead: 'eb5 g5 ab5 c6 | bb5:4', end: true },
  },
});
song('quills', {
  title: 'Quills Up',
  by: 'Marrow Consolidated Pep Band',
  year: 1985,
  gain: 0.623,
  note: 'The fight song of the Marrow Consolidated Porcupines. They have used it at forty games and won one.',
  bpm: 126,
  beats: 4,
  style: 'march',
  medium: 'gym',
  form: 'I A A E',
  parts: {
    I: { ch: 'Bb | Bb | F7 | F7', toms: true, lead: '-:4 | -:4 | f4 a4 c5 eb5 | f5:2 f4:2' },
    A: {
      ch: 'Bb | Bb | F7 | F7 | F7 | F7 | Bb | Bb | Bb | Bb7 | Eb | Eb | C7 | F7 | F7 | Bb',
      lead: 'f4:2 bb4:2 | d5:1.5 c5:.5 bb4:2 | c5:2 a4 c5 | f5:4 | eb5 eb5 eb5:.5 c5:.5 a4 | c5 c5 eb5 c5 | d5:4 | -:2 bb4 bb4 | f5 f5:.5 f5:.5 d5 bb4 | bb4:.5 d5 d5:.5 f5:.5 ab5 f5:.5 | g5:2 eb5 g5 | bb5:2 g5 eb5 | e5:2 c5 e5 | f5:4 | f5 eb5 c5 a4 | bb4:2 -:2',
      vox: 'f4:2 bb4:2 | d5:1.5 c5:.5 bb4:2 | c5:2 a4 c5 | f5:4 | eb5 eb5 eb5:.5 c5:.5 a4 | c5 c5 eb5 c5 | d5:4 | -:2 bb4 bb4 | f5 f5:.5 f5:.5 d5 bb4 | bb4:.5 d5 d5:.5 f5:.5 ab5 f5:.5 | g5:2 eb5 g5 | bb5:2 g5 eb5 | e5:2 c5 e5 | f5:4 | f5 eb5 c5 a4 | bb4:2 -:2',
      ph: 'kwIlz Vp pOr kyu pYnz baks tu D@ wOl / no bV di pats Vs On D@ bak at Ol / o and slo Of D@ stArt lYn and rWnd In D@ mI d@l / stIk wID Vs wVns and yur stVk wID Vs Ol / rA rA rA rA rA',
      w: "Quills up, Porcupines! Backs to the wall! / Nobody pats us on the back at all! / Oh, and slow off the start line and round in the middle, / stick with us once and you're stuck with us all! / Rah! Rah! Rah! Rah! Rah!",
    },
    E: { ch: 'Eb F7 | Bb', lead: 'g5 eb5 c5 a4 | bb4:2 bb5 -', end: true },
  },
});
const FROG = {
  ch: 'F | F | F | Dm | C7 | C7 | Dm | C7 | F | F | Bb | Gm | F | C7 | C7 | F',
  vox: 'f4 f4 f4 | a4 a4 a4 | c5 c5 a4 | f4:2 f4 | g4 g4 g4 | bb4 bb4 bb4 | a4 g4 f4 | g4:2 c4 | f4 f4 f4 | a4 a4 a4 | d5 d5 c5 | bb4:2 bb4 | a4 a4 a4 | g4 g4 g4 | f4 g4 e4 | f4:3',
};
song('frog', {
  title: 'Song About a Frog',
  by: 'Toby Maki',
  year: 1986,
  gain: 0.83,
  note: 'Side one of a red cassette. Side two is "Song About a Frog (Again)".',
  bpm: 138,
  beats: 3,
  style: 'toy',
  medium: 'tape',
  form: 'I V V2 E',
  parts: {
    I: { ch: 'F | C7', lead: 'f5:2 c5 | bb4 g4 e4' },
    V: {
      ...FROG,
      ph: 'bI skIt D@ frOg wVz @ ve ri gUd frOg / hi sat In mY bV kIt hi sat On @ lOg / hi nev R sed mVC and hi nev R sed pliz / and Gun sez hiz slY mi bVt Gun haz gOt niz',
      w: "Biscuit the frog was a very good frog. / He sat in my bucket, he sat on a log. / He never said much and he never said please, / and June says he's slimy, but June has got knees.",
    },
    V2: {
      ...FROG,
      ph: 'wINkt wID wVn Y and hi blINkt wID Di V DR / askt If hiz ha pi hi sed ask mY brV DR / brV DR wVz Ol so @ frOg On @ ston / so nW Der Iz tu and hiz nev R @ lon',
      w: "Winked with one eye and he blinked with the other. / Asked if he's happy, he said, 'Ask my brother.' / Brother was also a frog, on a stone. / So now there is two, and he's never alone.",
    },
    E: { ch: 'F | F', lead: 'a4 c5 f5 | -:3' },
  },
});
song('thirteen', {
  title: 'Thirteen-Ten',
  by: 'The Vic Sorensen Trio (all of them Vic)',
  year: 1985,
  gain: 0.645,
  note: 'The theme of Dead Air. Recorded between two and four in the morning, one hand at a time.',
  bpm: 72,
  beats: 4,
  sw: 0.64,
  style: 'lounge',
  medium: 'am',
  form: 'A B A',
  parts: {
    A: {
      ch: 'Ebm9 | Ab13 | Db6 | Bbm7 | Gbmaj7 | F7 | Bbm7 | Bbm7',
      lead: 'f5:1.5 eb5:.5 db5 bb4 | c5:3 f5 | ab5:1.5 f5:.5 eb5 db5 | f5:3 - | bb4:1.5 db5:.5 f5 eb5 | a4:2 c5 eb5 | db5:3 c5:.5 bb4:.5 | bb4:2 -:2',
    },
    B: {
      ch: 'Gbmaj7 | Ab7 | Fm7 | Bbm7 | Ebm7 | Ab13 | Dbmaj7 | F7',
      lead: '- bb4 db5 f5 | ab5:1.5 gb5:.5 eb5:2 | - ab4 c5 eb5 | f5:1.5 eb5:.5 db5:2 | - gb4 bb4 db5 | f5 eb5 c5 bb4 | ab4:3 - | -:2 c5 eb5',
    },
  },
});
/* between two records: Vic, Vic, Vic and Vic */
song('ident', {
  title: 'Thirteen-Ten (the short one)',
  by: 'Vic Sorensen, four times',
  year: 1985,
  gain: 0.76,
  bpm: 92,
  beats: 4,
  style: 'lounge',
  medium: 'am',
  form: 'A',
  parts: {
    A: {
      ch: 'Bb | Eb F7 | Bb',
      vox: 'bb4:.5 bb4:.5 d5:3 | f5:.5 f5:.5 eb5:.5 d5:.5 c5 a4 | bb4:4',
      ph: 'TR tin ten / yur nOt Di On li wVn Vp',
      w: "Thirteen-ten: / you're not the only one up.",
      two: true,
    },
  },
});
/* Wren's father. The people who still play it have the middle wrong: form 'A W A' is how you hear it on Lantern Night, 'A B A' is how he wrote it */
song('elias', {
  title: 'The Bell Ringer’s Waltz',
  by: 'Elias Calloway',
  year: 1949,
  gain: 0.99,
  note: 'Never written down. Three people in town can play it, and they do not agree about the middle.',
  bpm: 126,
  beats: 3,
  style: 'squeeze',
  medium: 'air',
  form: 'A W A E',
  parts: {
    A: {
      ch: 'Am | Am | Dm | E7 | Am | F | E7 | Am | Am | Am | C | F | C/G | Am | E7 | Am',
      lead: 'a4:2 e5 | d5:2 b4 | c5:2 d5 | b4:3 | c5:2 b4 | a4:2 c5 | b4:2 g#4 | c5:3 | a4:2 e5 | d5:2 b4 | c5:2 e5 | a5:3 | g5:2 e5 | c5:2 a4 | b4:2 d5 | c5:3',
      two: true,
    },
    /* right: it climbs out of the valley and looks back once */
    B: {
      ch: 'C | C | G7 | G7 | F | C | E7 | E7 | Am | Dm | G7 | C | F | Dm | E7 | Am',
      lead: 'g5:2 e5 | c5:2 e5 | d5:2 b4 | g4:3 | a4:2 c5 | e5:2 d5 | b4:3 | e5:3 | c5:2 a4 | f5:2 d5 | b4:2 g4 | e5:3 | f5:2 a5 | d5:2 f5 | e5:2 g#4 | c5:3',
      two: true,
    },
    /* wrong: starts well, takes the easy way into C, notices, waits a bar, and pretends */
    W: {
      ch: 'C | C | G7 | G7 | F | C | D7 | G7 | C | C | G7 | C | C | E7 | E7 | Am',
      lead: 'g5:2 e5 | c5:2 e5 | d5:2 b4 | g4:3 | a4:2 c5 | e5:2 c5 | d5:2 f#5 | g5:3 | g5:2 e5 | c5:2 e5 | d5:2 b4 | c5:3 | -:3 | e5:3 | e5:2 g#4 | c5:3',
      two: true,
    },
    E: { ch: 'Am | Am', lead: 'a4:2 e5 | c5:3', end: true, two: true },
  },
});
/* The cassette in the local bin at Sound Barn. Corinne Gagnon hates accordions, out loud. The first time she gets as far as the third bar */
song('noname', {
  title: '(no name on it)',
  by: 'nobody Corinne knows',
  year: 1986,
  gain: 0.8,
  note: 'A C-60 from the local bin, seventy-five cents. Whoever it is begins twice.',
  bpm: 104,
  beats: 3,
  style: 'squeeze',
  medium: 'tape',
  form: 'O A B A2 E',
  parts: {
    O: { ch: 'G | G/B | C - | - | -', lead: 'd5:2 g4 | b4:3 | e5 eb5:.5 -:1.5 | -:3 | -:3' },
    A: {
      ch: 'G | G/B | C | C | Am7 | D7 | G | G | Em | Em | A7 | A7 | Am7 | D7 | G | G7',
      lead: 'd5:2 g4 | b4:3 | e5:2 d5 | c5:3 | c5 b4 a4 | f#5:2 e5 | d5:3 | -:2 d5 | g5:2 f#5 | e5:2 b4 | c#5:2 e5 | a5:3 | g5:2 e5 | c5 a4 f#4 | g4:3 | -:3',
    },
    B: {
      ch: 'C | Cm6 | G/B | E7 | Am7 | D7 | G | G7 | C | Cm6 | G/B | E7 | A7 | D7 | G | D7',
      lead: 'e5:2 g5 | eb5:3 | d5:2 b4 | g#4:2 b4 | c5:2 e5 | d5 c5 a4 | b4:3 | -:2 d5 | e5:2 g5 | a5:2 eb5 | d5:2 g5 | b5:3 | a5:2 g5 | f#5:2 c5 | b4:1.5 a4:.5 g4 | a4:3',
    },
    /* by now she has forgotten that the machine is on */
    A2: {
      ch: 'G | G/B | C | C | Am7 | D7 | G | G | Em | Em | A7 | A7 | Am7 | D7 | G | G',
      lead: 'd5:2 g4 | b4:3 | e5:2 d5 | c5:3 | c5 b4 a4 | f#5:2 e5 | d5:3 | -:2 d5 | g5:2 f#5 | e5:2 b4 | c#5:2 e5 | a5:3 | g5:2 e5 | c5 a4 f#4 | g4:3 | -:2 d5',
      two: true,
    },
    E: { ch: 'Cm6 | G', lead: 'eb5:2 a4 | g4:3', end: true, two: true },
  },
});
/* the filmstrip in sixth grade. The tone on the last beat means: next picture */
/* the parts with capital letters end in the beep that asks for the next picture. The same in small letters: only the music, for a filmstrip that beeps by itself */
const DAM = {
  a: {
    ch: 'C | G7 | C | F | C/G | D7 | G7 | C',
    lead: 'g4:.5 c5:.5 e5 g5 e5 | f5:.5 e5:.5 d5 b4 g4 | c5:.5 d5:.5 e5 g5 c6 | a5:3 g5 | e5:1.5 d5:.5 c5 e5 | f#5:.5 e5:.5 d5 a4 c5 | b4:.5 c5:.5 d5 f5 b4 | c5:3 -',
  },
  b: {
    ch: 'F | C | D7 | G | F | C | D7 | G7',
    lead: 'a5:2 f5:2 | g5:2 e5:2 | f#5:1.5 e5:.5 d5 c5 | b4:3 d5 | a5:2 f5:2 | g5:2 c6:2 | b5 a5 f#5 d5 | g5:3 -',
  },
  a2: {
    ch: 'C | G7 | C | F | C/G | D7 | F G7 | C',
    lead: 'g4:.5 c5:.5 e5 g5 e5 | f5:.5 e5:.5 d5 b4 g4 | c5:.5 d5:.5 e5 g5 c6 | a5:3 g5 | e5:1.5 d5:.5 c5 e5 | f#5:.5 e5:.5 d5 a4 c5 | a5 f5 b5 g5 | c6:3 -',
  },
};
song('dam', {
  title: 'The Dam and You',
  by: 'A filmstrip, with cassette',
  year: 1952,
  gain: 0.64,
  note: 'Part one of three. Parts two and three have been missing since 1961, and nobody has asked.',
  bpm: 112,
  beats: 4,
  style: 'newsreel',
  medium: 'speaker',
  form: 'A B A2',
  parts: { ...DAM, A: { ...DAM.a, beep: true }, B: { ...DAM.b, beep: true }, A2: { ...DAM.a2, beep: true } },
});
