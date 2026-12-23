// What is in the bins at Sound Barn, on the jukebox at the Blue Heron and on June's tapes.
import type { Song } from '../songs';
export const RECORDS: Record<string, Song> = {};
const song = (id: string, s: Song) => (RECORDS[id] = s);
song('pie', {
  title: 'Pie All Day',
  by: 'The Gravel Shoulders',
  year: 1978,
  gain: 0.62,
  note: 'Recorded in a truck wash in Escanaba, because of the echo.',
  bpm: 138,
  beats: 4,
  sw: 0.64,
  style: 'shuffle',
  medium: 'jukebox',
  form: 'I V C S C E',
  parts: {
    I: { ch: 'E | E | E | B7', lead: 'e4:.5 g4:.5 g#4 b4 c#5 | b4:.5 g#4:.5 e4 -:2 | e4:.5 g4:.5 g#4 b4 d5 | c#5:.5 b4:.5 g#4 b4:2' },
    V: {
      ch: 'E | E | E | E7 | A | A | E | E | B7 | A | E | B7',
      vox: 'e4:.5 e4:.5 g#4:.5 b4:.5 c#5 b4 | b4:.5 g#4:.5 b4:.5 c#5:.5 e4:2 | e4:.5 e4:.5 g#4:.5 b4:.5 c#5 b4 | d5:.5 d5:.5 b4:.5 d5:.5 b4:.5 g#4:1.5 | c#5:.5 c#5:.5 e5 c#5:.5 c#5:.5 b4:.5 a4:.5 | a4:.5 a4:.5 b4:.5 c#5:.5 b4:.5 a4:.5 f#4:.5 e4:.5 | e4:2 -:2 | -:4 | b4:.5 b4:.5 d#5:.5 d#5:.5 f#5:.5 d#5:.5 b4:.5 b4:.5 | e5 c#5:.5 a4 -:.5 b4 | g#4 b4 e5:2 | -:4',
      ph: 'kEm In fOr @ kO fi E tin wilz On Ys / Si set dWn @ Ce ri ne vR men S@nd D@ prYs / Y sed mam Ym In @ hR i Y gOt pVlp wUd On D@ bE - / Si sed ev ri bO diz In @ hR i hVn Its pY Ol dE',
      w: "Came in for a coffee, eighteen wheels on ice. / She set down a cherry, never mentioned the price. / I said, 'Ma'am, I'm in a hurry, I got pulpwood on the bay.' / She said, 'Everybody's in a hurry, hon. It's pie all day.'",
      stop: 4,
    },
    C: {
      ch: 'A | A | E | E | F#7 | F#7 | B7 | B7 | E | B7',
      vox: 'e5:.5 e5:.5 c#5:.5 c#5:.5 e5 c#5 | a4:.5 a4:.5 c#5:.5 c#5:.5 b4:.5 a4:1.5 | b4:.5 b4:.5 g#4:.5 g#4:.5 b4 g#4 | e4:.5 e4:.5 g#4:.5 g#4:.5 b4:2 | c#5:.5 e5:.5 c#5:.5 c#5:.5 a#4:.5 c#5:.5 a#4:.5 f#4:.5 | f#4:.5 a#4:.5 a#4:.5 c#5:.5 c#5:.5 e5:1.5 | f#5:2 d#5:2 | - b4 d#5 f#5 | e5:3 - | -:4',
      ph: 'ap @l If yur sO ri blu be ri If yur nOt / lem @n wen Its sno IN kO fi wen Its hOt / Derz nV TIN Dat D@ lEk k@n tEk @ slYs kant pUt @ wE / o hVn Its pY Ol dE',
      w: "Apple if you're sorry, blueberry if you're not, / lemon when it's snowing, coffee when it's hot. / There's nothing that the lake can take a slice can't put away. / Oh, hon, it's pie all day.",
      two: true,
    },
    S: {
      ch: 'E | E | E | E7 | A | A | E | E | B7 | A | E | B7',
      lead: 'b4 e5:.5 g5:.5 g#5 e5 | c#5:.5 b4:.5 g#4 b4:2 | e5:.5 e5:.5 d5:.5 b4:.5 d5 e5 | g#5 b4 d5:2 | c#5 e5 a5:.5 g5:.5 e5 | c#5:.5 e5:.5 c#5 a4:2 | b4:.5 c#5:.5 e5 g#5 e5 | b4:2 -:2 | f#5:.5 a5:.5 f#5 d#5 b4 | e5:.5 g5:.5 e5 c#5 a4 | g#4:.5 b4:.5 e5 g#5:.5 e5:.5 b4 | d#5 f#5 b5:2',
    },
    E: { ch: 'A | B7 | E | E', lead: 'a4 c#5 e5 a5 | f#5 d#5 b4 d#5 | e5 -:3 | e4 -:3', end: true },
  },
});
const VERSE = {
  ch: 'C#m7 | A | C#m7 | A | F#m7 | B | C#m7 | B',
  vox: '-:.5 g#4:.5 g#4:.5 g#4:.5 b4:.5 g#4:.5 f#4:.5 g#4:.5 | e4:.5 e4:.5 g#4 f#4 - | -:.5 g#4:.5 b4 c#5:.5 b4:.5 g#4:.5 f#4:.5 | e4:2 -:2 | -:.5 c#5:.5 c#5:.5 c#5:.5 e5:.5 c#5:.5 b4:.5 c#5:.5 | d#5 b4 -:2 | b4:.5 b4:.5 g#4:.5 g#4:.5 e4:.5 g#4:.5 g#4 | b4:3 -',
};
song('dial', {
  title: 'Dial by Dark',
  by: 'Night Signals',
  year: 1985,
  gain: 0.67,
  note: 'June has the poster, the single and the B-side. The B-side is this again, slower.',
  bpm: 118,
  beats: 4,
  style: 'pop85',
  medium: 'tape',
  form: 'H V C H V2 C C H',
  parts: {
    H: { ch: 'C#m7 | A | E | B', lead: 'g#5:1.5 f#5:.5 e5 b4 | c#5:1.5 e5:.5 f#5:2 | g#5:1.5 b5:.5 a5 e5 | f#5:3 -' },
    V: {
      ...VERSE,
      ph: 'Yv gOt yOr nVm bR In D@ kOn den sE S@n / wVn wet se v@n and @ tu / Derz fOr ti mYlz Vv kOn vR sE S@n / bi twin D@ lYt hWs lYt and yu',
      w: "I've got your number in the condensation, / one, wet seven and a two. / There's forty miles of conversation / between the lighthouse light and you.",
    },
    V2: {
      ...VERSE,
      ph: 'Di O p@ rE tRz gOn @ krOs D@ bOr dR / last bVs left at ten tu nYn / so If yu hir D@ wO tR rV nIN / Dats on li mi Ym On D@ lYn',
      w: "The operator's gone across the border, / last bus left at ten to nine. / So if you hear the water running, / that's only me. I'm on the line.",
    },
    C: {
      ch: 'A | E/G# | F#m7 | B | A | E/G# | F#m7 | B',
      vox: 'e5:1.5 e5:.5 c#5:2 | g#5:3 - | e5:1.5 e5:.5 a4:2 | f#5:3 - | e5:.5 e5:.5 e5:.5 c#5:.5 b4 c#5 | b4:3 - | c#5:.5 c#5:.5 e5:.5 c#5:.5 a4 c#5 | b4:3 -',
      ph: 'dY @l bY dArk / dY @l bY dArk / kWnt D@ klIks and hold yOr breT / Ym D@ wVn hu ha z@nt left',
      w: "Dial by dark, / dial by dark, / count the clicks and hold your breath. / I'm the one who hasn't left.",
      two: true,
      str: true,
    },
  },
});
song('blast', {
  title: 'Blast Thursday',
  by: 'Lean Ore',
  year: 1984,
  gain: 0.68,
  note: 'The quarry goes off at four. Everybody holds their cup. Nobody stops talking.',
  bpm: 132,
  beats: 4,
  style: 'rock',
  medium: 'speaker',
  form: 'R V C R S C E',
  parts: {
    R: { ch: 'E5 | E5 | E5 | E5', riff: 'e2:1.5 e2:.5 g2 a2 | e2:1.5 e2:.5 d2 b1 | e2:1.5 e2:.5 g2 a2 | c3 b2 a2 g2' },
    V: {
      ch: 'E5 | E5 | E5 | E5 | G5 | A5 | C5 D5 | E5',
      vox: 'e4 g4 a4:.5 a4:.5 b4 | b4:.5 b4:.5 a4 e4:2 | e4:.5 e4:.5 g4:.5 g4:.5 a4:.5 a4:.5 b4:.5 a4:.5 | g4 e4:3 | b4 b4:.5 b4:.5 d5 b4:.5 b4:.5 | a4 a4:.5 a4:.5 g4:2 | e5:2 d5 b4 | a4:.5 a4:.5 g4:.5 g4:.5 e4:2',
      ph: 'TRz dE fOr @ klOk wI s@l bloz twYs / gran mAz gUd CY n@ goz skE tIN On Ys / dVst On D@ dOg and D@ dOg dV z@nt ker / blast TRz dE hold On tu yOr Cer',
      w: "Thursday, four o'clock, whistle blows twice. / Grandma's good china goes skating on ice. / Dust on the dog, and the dog doesn't care. / Blast Thursday! Hold on to your chair.",
    },
    C: {
      ch: 'G5 | D5 | A5 | A5 | C5 | G5 | B5 | B5',
      vox: 'd5 d5 b4:2 | d5 d5 a4:2 | e5 e5:.5 d5:.5 c5 a4 | c5 a4:3 | g4:.5 c5:.5 c5:.5 e5:.5 d5:.5 c5:.5 d5 | b4:3 - | b4:.5 f#5:.5 f#5:.5 f#5:.5 d5:.5 b4:.5 f#4 | b4:3 -',
      ph: 'SEk It lus SEk It dWn / wEk Vp ev ri dOg In tWn / D@ mWn t@nz mu vIN wVn mOr strit / and gran mA nev R livz hR sit',
      w: "Shake it loose! Shake it down! / Wake up every dog in town! / The mountain's moving one more street, / and Grandma never leaves her seat.",
      two: true,
    },
    S: {
      ch: 'E5 | E5 | G5 | A5 | C5 | D5 | E5 | B5',
      lead: 'b4 e5 g5:.5 e5:.5 d5 | b4:.5 a4:.5 g4 e4:2 | g4:.5 b4:.5 d5 g5 b5 | a5:1.5 g5:.5 e5:2 | g5:.5 e5:.5 c5 e5 g5 | f#5:.5 d5:.5 a4 d5 f#5 | e5:.5 g5:.5 b5 a5:.5 g5:.5 e5 | d#5 f#5 b5:2',
    },
    E: { ch: 'E5 | E5', riff: 'e2:1.5 e2:.5 g2 a2 | e2 -:3', end: true },
  },
});
song('smelt', {
  title: 'Smelt Run',
  by: 'The Ice Augers',
  year: 1963,
  gain: 0.6,
  note: 'Four brothers, nine weeks of summer, one amplifier. The beach on the sleeve is a parking lot.',
  bpm: 168,
  beats: 4,
  style: 'surf',
  medium: 'drivein',
  form: 'I A A B A D B A E',
  parts: {
    /* a drive-in speaker has no use for toms: the guitar runs along */
    I: { ch: 'Dm | Dm | Dm | A7', toms: true, pick: true, lead: 'd4:4 | f4:2 e4:2 | d4:4 | c#4:4' },
    A: {
      ch: 'Dm | Dm | Bb | A7 | Dm | Gm | A7 | Dm',
      lead: 'd5:1.5 e5:.5 f5 e5 | d5:1.5 a4:.5 a4:2 | bb4:1.5 c5:.5 d5 f5 | e5:3 c#5 | d5:1.5 e5:.5 f5 a5 | g5:1.5 f5:.5 d5:2 | c#5 e5 a4 c#5 | d5:4',
      pick: true,
    },
    B: {
      ch: 'F | C | Gm | Dm | F | C | A7 | A7',
      lead: 'a5:1.5 g5:.5 f5 c5 | e5:1.5 d5:.5 c5:2 | bb4:1.5 d5:.5 g5 f5 | a4:1.5 d5:.5 f5:2 | a5:1.5 g5:.5 f5 c5 | e5 g5 c6:2 | a5:.5 a5:.5 a5:.5 a5:.5 g5:.5 g5:.5 g5:.5 g5:.5 | e5:.5 e5:.5 e5:.5 e5:.5 c#5:2',
      pick: true,
    },
    D: { ch: 'Dm | Dm | Dm | Dm', toms: true, lead: '-:4 | -:4 | -:2 a4:.5 a4:.5 a4:.5 a4:.5 | a4 bb4 b4 c5' },
    E: { ch: 'Dm | Dm', lead: 'd5 a4 d4 - | d4 -:3', end: true },
  },
});
song('harbor', {
  title: 'Last One on the Pier',
  by: 'Dale Harju and the Pelicans',
  year: 1959,
  gain: 0.65,
  note: 'Written on a napkin at the Blue Heron. Fern still has the napkin. It also says "eggs".',
  bpm: 70,
  beats: 4,
  style: 'slow',
  medium: 'jukebox',
  form: 'I V V2 B V E',
  parts: {
    I: { ch: 'C Am | F G7', lead: 'g4 | e5:3 c5 | a4:1.5 c5:.5 b4:2', up: 1 },
    V: {
      up: 1,
      ch: 'C | Am | F | G7 | C Am | F G7 | Dm7 G7 | C G7',
      vox: 'e4 | g4:1.5 a4:.5 g4:1.5 e4:.5 | a4 b4:.5 c5:1.5 c5 | d5:1.5 c5:.5 a4:1.5 f4:.5 | b4:3 g4 | e5:1.5 d5:.5 c5:1.5 a4:.5 | c5 a4 g4 f4 | a4:1.5 a4:.5 b4 d5 | c5:3 -',
      ph: 'DE pUld D@ bots In Wrz @ go / D@ band haz pakt Its gir / Ym dan sIN wID mY kot On dir / D@ last wVn On D@ pir',
      w: "They pulled the boats in hours ago, / the band has packed its gear. / I'm dancing with my coat on, dear, / the last one on the pier.",
      lead: '- | -:4 | -:4 | -:4 | -:4 | -:4 | -:4 | -:4 | -:2 g5 e5',
    },
    V2: {
      up: 1,
      ch: 'C | Am | F | G7 | C Am | F G7 | Dm7 G7 | C C7',
      vox: 'e4 | g4:1.5 a4:.5 g4:1.5 e4:.5 | a4 b4:.5 c5:1.5 c5 | d5:1.5 c5:.5 a4:1.5 f4:.5 | b4:3 g4 | e5:1.5 d5:.5 c5:1.5 a4:.5 | c5 a4 g4 f4 | a4:1.5 a4:.5 b4 d5 | c5:3 -',
      ph: 'D@ man kVmz rWnd tu dWs D@ lYts / and sez D@ lEk Iz klir / Y sE Ym On li ge tIN er / D@ last wVn On D@ pir',
      w: "The man comes round to douse the lights / and says the lake is clear. / I say, 'I'm only getting air,' / the last one on the pier.",
    },
    B: {
      ch: 'F | Fm | C | C7 | F | Fm | D7 | G7',
      vox: 'a4:1.5 a4:.5 c5:1.5 a4:.5 | c5:1.5 ab4:.5 c5 ab4 | g4:1.5 g4:.5 c5:1.5 e5:.5 | d5 c5 bb4:2 | a4:1.5 a4:.5 c5:1.5 a4:.5 | c5:1.5 ab4:.5 c5 d5 | d5:1.5 c5:.5 a4:1.5 c5:.5 | d5 c5 b4:2',
      ph: 'If yur kV mIN kVm bY wO tR / If yur nOt Yl stIl bi hir / Ym nOt wE tIN Ym GVst stan dIN / Y wVz stan dIN hir last yir',
      w: "If you're coming, come by water. / If you're not, I'll still be here. / I'm not waiting. I'm just standing. / I was standing here last year.",
    },
    E: {
      up: 1,
      ch: 'Dm7 G7 | C Fm | C',
      vox: 'f4 | a4:1.5 a4:.5 b4 d5 | c5:4 | -:4',
      ph: 'D@ last wVn On D@ pir',
      w: 'The last one on the pier.',
      lead: '- | -:4 | -:2 ab5:2 | g5:4',
      end: true,
    },
  },
});
song('corner', {
  title: 'Save Me the Corner Piece',
  by: 'The Sunday Hats',
  year: 1967,
  gain: 0.645,
  note: "Lorraine Whitlock's copy. It has been to every cookout since Detroit.",
  bpm: 116,
  beats: 4,
  style: 'soul',
  medium: 'speaker',
  form: 'I V C V2 C E',
  parts: {
    I: {
      ch: 'G | C | G | D7',
      lead: 'b4:.5 d5:.5 g5 -:.5 d5:.5 b4 | c5:.5 e5:.5 g5 -:.5 e5:.5 c5 | b4:.5 d5:.5 g5 -:.5 d5:.5 b4 | a4:.5 c5:.5 d5 f#5:2',
    },
    V: {
      ch: 'G | G | C | G | Em | A7 | D7 | D7',
      vox: 'g4 a4 b4:.5 b4:.5 d5 | b4:.5 a4:1.5 - g4 | e5 c5 e5 c5 | d5:2 - d4 | g4 g4:.5 b4 b4:.5 e5 | c#5:.5 a4:1.5 - a4:.5 a4:.5 | d5 c5 a4 c5 | d5:3 -',
      ph: 'twelv Wrz On D@ lYn tu dE / mY handz no nV TIN els / bVt Derz @ pan Dats ku lIN dWn / On D@ se k@nd kI C@n Self',
      w: "Twelve hours on the line today, / my hands know nothing else. / But there's a pan that's cooling down / on the second kitchen shelf.",
    },
    V2: {
      ch: 'G | G | C | G | Em | A7 | D7 | D7',
      vox: 'd4:.5 g4 a4:.5 b4:.5 b4:.5 d5 | b4:.5 a4:1.5 - g4 | e5 c5 e5 c5 | d5:2 - d4 | g4 g4:.5 b4 b4:.5 e5 | c#5:.5 a4:1.5 - a4:.5 a4:.5 | d5 c5 a4 c5 | d5:3 -',
      ph: 'Derz VN k@lz at D@ tE b@l nW / wID fOrks lYk gAr d@n tulz / Y lVv Dem Ol Y Ol wEz dId / bVt @ man haz gOt hIz rulz',
      w: "There's uncles at the table now / with forks like garden tools. / I love them all, I always did, / but a man has got his rules.",
    },
    C: {
      ch: 'G | Em | C | D7 | G | Em | C D7 | G',
      vox: 'd5 b4:.5 b4:.5 d5 b4 | b4 g4 e4 - | c5 g4:.5 g4:.5 c5 d5:.5 e5:.5 | d5:2 -:2 | b4:.5 b4:.5 d5 b4:.5 b4:.5 d5:.5 d5:.5 | e5:2 - b4:.5 d5:.5 | e5 c5:.5 c5:.5 d5:.5 c5:.5 a4 | g4:3 -',
      ph: 'sEv mi D@ kOr nR pis bE bi / sEv mi D@ eG wID D@ krVnC / Yl bi hom wen D@ wI s@l bloz / Yv bIn TIN kIN @ bWt It sIns lVnC',
      w: "Save me the corner piece, baby, / save me the edge with the crunch. / I'll be home when the whistle blows. / I've been thinking about it since lunch.",
      lead: '-:4 | -:3 g5:.5 b5:.5 | -:4 | -:2 a5:.5 f#5:.5 d5 | -:4 | -:4 | -:4 | -:2 d5:.5 b4:.5 g4',
      two: true,
      str: true,
    },
    E: { ch: 'C D7 | G', lead: 'e5 c5 f#5 a5 | g5 -:3', end: true },
  },
});
