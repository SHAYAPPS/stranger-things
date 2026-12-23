// DR. SAIMI AALTO, 55, the dentist. Her aunt went out to mail a letter in the first years of the new town. She has never been down the lake road
// herself, and says so only on Saturday evening.
//
// aalto.brush   true   Toby has a toothbrush, because of the pie
import { plain } from '../../actors/cast';
import { flag, setFlag } from '../state';
import { neighbours, type Ctx } from './who';
import { asker, goesUp, overheard, remembers, said, steps, type Lines, type Telling } from './telling';
import { give, looks, toothbrush } from './carried';
export const AALTO: Lines = {
  mon: ['I can hear that taffy from here.', '~Both sides.'],
  wed: ['~Lower.'],
  fri: {
    wren: [
      [
        ['aalto', 'I know every mouth in this town. Who does your teeth?'],
        ['me', 'Da. With a thread and a door.'],
        ['aalto', "...Nobody's done it like that since my aunt was a girl."],
      ],
      'Go easy on the taffy.',
    ],
    vic: [[['me', 'And from the dentist?'], ['aalto', 'Sugar, as far as I can tell.']], "It's the only house they skip.", '~Go on. Everybody skips it.'], // prettier-ignore
    any: ["I hand out toothbrushes. It's the only house they skip.", '~Go on. Everybody skips it.'],
  },
  sat: ["Twice a day. I'll be able to tell.", '~Twice.'],
  /* when she has said it out loud (league.ts), to Ada */
  satdusk: ["It's one block to that mailbox. I drive around it.", '~One block.'],
  week: ["I mailed a letter. It's three hundred and twelve steps. I counted.", '~Three hundred and twelve.'],
};
const brush = async (t: Telling) => {
  await t.lines(
    ['aalto', "Everybody's giving you pie."],
    ['aalto', "Here's a toothbrush.", { g: 'offer', after: 0.5 }],
    ['me', "Is that because I didn't take one with me?"],
    ['aalto', "It's because of the pie."],
  );
  const m = t.here('me')!;
  t.a.drop('R');
  give(m, 'R', toothbrush(), { up: 1.2 });
  t.s.bg(
    (async () => {
      await t.s.wait(30);
      m.drop('R');
    })(),
  );
  setFlag('aalto.brush');
};
neighbours({
  id: 'aalto',
  name: 'Dr. Aalto',
  job: 'The dentist. Can hear taffy.',
  c: '#b8d0d0',
  p: 0.9,
  who: 'the dentist',
  light: 'dentist',
  look: looks({
    name: 'Dr. Aalto',
    h: 1.71,
    age: 55,
    fem: 0.8,
    build: 0.92,
    sh: 0.96,
    skin: '#eccbb6',
    blush: '#cf8674',
    eye: '#7d95a0',
    brow: '#a49a8c',
    nose: 1.06,
    jaw: 0.96,
    lips: '#b0605a',
    hair: { s: 'bobr', c: '#c9c6bd', c2: '#b0aca2' },
    glasses: { c: '#7a4a5a', round: true },
    top: { p: plain('#eef0ee', 0.1), fit: 0.5, collar: 'roll', collarC: '#eef0ee', hem: -0.16 },
    jacket: { p: plain('#35525a'), sp: plain('#35525a'), fit: 1.1, open: 0.4, collar: 'fur', collarC: '#c4b08a', hem: -0.12, edge: '#c4b08a' },
    pants: { p: plain('#e4e6e2', 0.12), fit: 0.5 },
    shoes: { c: '#d8d4c8', sole: '#a8a49a', t: 'shoe' },
    lod: 0.6,
    seed: 5507,
    /* all bones, and she looks at your mouth */
    face: {
      jaw: 0.92,
      chin: 0.35,
      cheek: 0.15,
      bone: 0.85,
      ridge: 0.35,
      nose: 1.02,
      noseW: 0.82,
      noseL: 0.35,
      tip: 0.2,
      bridge: 0.8,
      bump: 0,
      tilt: 0.07,
      hood: 0.1,
      bag: 0.3,
      tired: 0.1,
      mouth: 1.06,
      upLip: 0.7,
      loLip: 0.8,
      ear: 1,
      earOut: 0.05,
      browT: 0.7,
      browY: 0.008,
      browA: -0.1,
      browL: 1.1,
      lines: 0.45,
      ruddy: 0.1,
      mole: null,
    },
    rest: { bi: -0.08, bo: 0.12, up: [0.02, 0.1], press: 0.3, low: 0.15 },
    manner: { hands: 0.3, head: 0.7, side: 'R', habit: ['glasses', 'cuffs'], stance: 'front' },
  }),
  days: {
    mon: { at: 'dentist.door', or: [31.4, -5.2], yaw: Math.PI, do: 'lean' },
    wed: { at: 'dentist.door', or: [31.4, -5.2], yaw: Math.PI, do: 'stand' },
    fri: { at: [39.2, -10.0], yaw: -2.4, do: 'stand' },
    sat: { at: 'dentist.door', or: [31.4, -5.2], yaw: Math.PI, do: 'stand' },
    satdusk: { at: 'lanes.seat6', do: 'sit' },
    week: { at: [39.2, -10.0], yaw: -2.4, do: 'stand' },
  },
  dress: ({ a, day }) => {
    if ((day === 'sat' && !flag('aalto.brush')) || day === 'fri') give(a, 'R', toothbrush(), { up: 1.2, carry: 'lantern' });
  },
  here: (c) => {
    if (c.day === 'sat') overheard(c, 'pies or donuts', [['aalto', 'How many has he had?'], ['lou', 'Pies or donuts?'], ['aalto', "...I don't want to know."]], 5); // prettier-ignore
  },
  talk: (c: Ctx) => {
    const l = said(AALTO, c);
    if (c.day === 'wed') return { ...l, talks: goesUp(c, 'dentist', [['aalto', "Lower. The ones who'd know him are this tall."]], { y: 1.02 }) };
    if (c.day === 'sat') return { ...l, talks: steps(c, ['aalto brush', asker(c) === 'toby' && !flag('aalto.brush'), brush]) };
    if (c.day === 'week' && flag('recall.1956'))
      return { ...l, after: [...[l!.after!].flat(), 'Three-cent stamp, out of her drawer. Reino looked the other way.'] };
    return l;
  },
});
remembers(
  'aalto',
  1956,
  ['aalto', 'She never licked a stamp in her life. She used a sponge.', { after: 0.9 }],
  ['aalto', "She'd have been on her way home for the sponge."],
);
