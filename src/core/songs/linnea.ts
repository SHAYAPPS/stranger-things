// The record Linnea Maki asked for every Thursday. The refrain is the theme of the whole score: line one is Wren's five bells, line two the tune of the town,
// and the last line is the only place in the season where the phrase comes home (A E D B A). Keep that ending out of everything else until episode eight.
import type { Part, Song } from '../songs';
export const LINNEA: Record<string, Song> = {};
const song = (id: string, s: Song) => (LINNEA[id] = s);
const C: Part = {
  ch: 'Am | G | C | C | C | G7 | Am | Am/G | F | G7 | F | C/E | Am | E7 | Am | Am',
  vox: 'a4:2 e5 | d5:2 b4 | c5:3 | -:2 c5 | c5:2 g5 | f5:2 d5 | e5:3 | -:2 e5 | f5:2 e5 | f5:2 g5 | a5:2 g5 | e5:2 c5 | a4:2 e5 | d5:2 b4 | a4:3 | -:3',
  ph: 'kVm In lVv Its lEt / Yv kept D@ lYt @ wEk / Derz frOst tu kVm Derz sVp @r On / and Y dont mYnd D@ wEt',
  w: "Come in, love, it's late. / I've kept the light awake. / There's frost to come, there's supper on, / and I don't mind the wait.",
  lead: '-:3 | -:3 | -:3 | c6 e6 - | -:3 | -:3 | -:3 | e6 a6 - | -:3 | -:3 | -:3 | -:3 | -:3 | -:3 | -:3 | -:3',
  two: 'oct',
  str: true,
};
const V = {
  up: 1,
  ch: 'Am | Am | C | Em | Am | F | Dm | E7 | C | F | C | F | Dm | E7 | F | E7',
  vox: 'e4:.5 e4:.5 | a4:1.5 a4:.5 b4 | c5:1.5 b4:.5 a4 | g4:1.5 g4:.5 a4 | b4:2 e4:.5 e4:.5 | a4:1.5 a4:.5 b4 | c5 d5 e5 | f5:1.5 e5:.5 d5 | b4:2 b4:.5 c5:.5 | e5:1.5 e5:.5 d5 | c5:1.5 c5:.5 d5 | e5:1.5 d5:.5 c5 | a4:2 a4:.5 b4:.5 | d5:1.5 d5:.5 c5 | b4:1.5 a4:.5 g#4 | a4 b4 c5 | b4:3',
};
song('linnea', {
  title: 'Come In, Love, It’s Late',
  by: 'The Larkspur Sisters',
  year: 1962,
  gain: 0.62,
  note: 'Requested every Thursday, by the same caller, who talked all the way through it.',
  bpm: 96,
  beats: 3,
  style: 'waltz62',
  medium: 'am',
  form: 'I V C V2 C T',
  parts: {
    I: { ch: 'Am | G | C | E7', lead: 'a5:2 e6 | d6:2 b5 | c6:3 | -:3', pick: true },
    V: {
      ...V,
      ph: 'Derz @ plEt In Di V v@n D@ dOgz at D@ dOr / and D@ mVd Dat yu left Iz stIl Der On D@ flOr / nW D@ strits gOn tu slip wID Its Suz bY D@ bed / bVt Y nev @r dId lIs @n tu wVt D@ strit sed',
      w: "There's a plate in the oven, the dog's at the door, / and the mud that you left is still there on the floor. / Now the street's gone to sleep with its shoes by the bed, / but I never did listen to what the street said.",
    },
    C,
    V2: {
      ...V,
      ph: 'nW D@ ke t@lz gOn kold and Yv pUt It bak On / and Yv kWn tId D@ karz tIl D@ last wVn wVz gOn / yu dont hav tu Ik splEn lVv Its Ol Vn dR stUd / yud kVm o vR D@ hIl lYk @ SOt If yu kUd',
      w: "Now the kettle's gone cold and I've put it back on, / and I've counted the cars till the last one was gone. / You don't have to explain, love, it's all understood: / you'd come over the hill like a shot, if you could.",
      str: true,
    },
    /* the ending: the last line once more, twice as slow, and it comes home in major */
    T: {
      up: 1,
      ch: 'F | Dm | E7 | A | A | E/A | A | A',
      vox: 'c5 | a4:2 e5 | d5:3 | b4:3 | a4:3 | a4:2 - | -:3 | -:3 | -:3',
      ph: 'no Y dont mYnd D@ wEt -',
      w: "No, I don't mind the wait.",
      lead: '- | -:3 | -:3 | -:3 | -:3 | a5:2 e6 | d6:2 b5 | c#6:3 | -:3',
      two: 'oct',
      str: true,
    },
  },
});
