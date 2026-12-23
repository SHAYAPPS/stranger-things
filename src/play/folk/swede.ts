// SWEDE MOEN, 64, looks after Marrow Veterans' Hall with a three-legged dog named Admiral. Plays the accordion on Lantern Night. Elias Calloway taught
// him that waltz, all but the middle. What he will not say until Saturday evening: he drove the last truck out of the old town, and counted.
//
// swede.middle   true   Wren has told him how the middle goes. A scene that plays the waltz after that can play it right
import { knit, plain } from '../../actors/cast';
import { flag, setFlag } from '../state';
import { neighbours, type Ctx } from './who';
import { asker, goesUp, remembers, said, steps, type Lines, type Telling } from './telling';
import { beside, crate, looks } from './carried';
export const SWEDE: Lines = {
  mon: ["I'm Norwegian. It's been forty years. You get tired.", '~Norwegian.'],
  wed: ['~Under the flag.'],
  fri: {
    wren: ['Stays. ...Thirty-five years, and it only had to *stay*.', '~It stays.'],
    any: ["There's a hole in the middle of that one. I walk around it. Every year.", '~I walk around it.'],
  },
  sat: ['Let the dog smell you. He does that with the ones who come back.', "~He's satisfied."],
  /* after he has said it out loud (league.ts), to Ada */
  satdusk: ["Somebody could have stopped me. I'm easy to stop.", '~I stop very easily.'],
  week: {
    wren: ['Stand there. If I get it wrong, you frown.', '~Right there.'],
    any: ["Listen. That's the middle. She hummed it for me.", '~There. That.'],
  },
};
/** Saturday evening in the lanes, on his feet (see league.ts) */
export const TRUCK = 'I drove that truck. I counted one short, and I drove.';
const middle = async (t: Telling) => {
  await t.lines(
    ['swede', "It goes up there, or it goes down. I've been guessing since '51."],
    ['me', 'It goes down.'],
    ['swede', 'Down?'],
    ['me', 'Then it stays there. It has to catch its breath.', { after: 0.8 }],
    ['swede', '...Stays.', { after: 1.4 }],
    ['swede', "Who'd you get that from?"],
    ['me', 'He does it when he shaves.', { after: 0.6 }],
  );
  await t.hold('swede', 2.6, 'neutral');
  setFlag('swede.middle');
};
neighbours({
  id: 'swede',
  name: 'Swede Moen',
  job: "Looks after the veterans' hall. Is Norwegian.",
  c: '#d0c8b0',
  p: 0.56,
  who: "from Veterans' Hall",
  pace: 0.85,
  light: 'vets',
  look: looks({
    name: 'Swede Moen',
    h: 1.93,
    age: 64,
    fem: 0,
    build: 1.18,
    sh: 1.16,
    hip: 0.98,
    belly: 0.03,
    skin: '#ecc2a8',
    blush: '#d47a64',
    eye: '#6f9cc0',
    eyeR: 0.92,
    brow: '#d9d2bc',
    browT: 1.6,
    nose: 1.22,
    jaw: 1.18,
    lips: '#b06a58',
    hair: { s: 'crop', c: '#e4ddc8', c2: '#cfc7b0' },
    stache: '#e4ddc8',
    top: {
      p: knit('#23262e', '#e6e0d0', '#a8342c'),
      sp: knit('#23262e', '#e6e0d0', '#a8342c', true),
      fit: 0.9,
      collar: 'crew',
      collarC: '#a8342c',
      hem: 0.0,
    },
    pants: { p: plain('#4c4a3e'), fit: 0.7 },
    shoes: { c: '#4a2e1c', t: 'boot' },
    lod: 0.6,
    seed: 6411,
    /* a big one, and somebody broke his nose for him, a long time ago and in English */
    face: {
      jaw: 1.14,
      chin: 0.35,
      cheek: 0.5,
      bone: 0.3,
      ridge: 1.1,
      nose: 1.2,
      noseW: 1.25,
      noseL: 0.2,
      tip: 0.2,
      bridge: 0.3,
      bump: 0.9,
      eyeR: 0.94,
      hood: 0.18,
      bag: 0.6,
      tired: 0.1,
      mouth: 1.1,
      upLip: 0.5,
      loLip: 0.8,
      ear: 1.25,
      earOut: 0.6,
      browT: 1.2,
      lines: 0.7,
      stubble: 0,
      ruddy: 0.85,
      mole: null,
    },
    rest: { bi: 0.12, up: 0.06, low: 0.12 },
    manner: { hands: 0.4, head: 0.8, side: 'R', habit: ['stretch', 'neck'], stance: 'back' },
  }),
  days: {
    mon: { at: 'vets.door', or: [50.6, -5.4], yaw: Math.PI, do: 'sweep' },
    wed: { at: 'vets.door', or: [50.6, -5.4], yaw: Math.PI, do: 'stand' },
    fri: { at: 'stage.stool', or: [60.6, -13.9], yaw: -Math.PI / 2, do: 'accordion', sits: 0.47, r: 3 },
    sat: { at: [52.4, -6.2], yaw: Math.PI, do: 'stand' },
    satdusk: { at: 'lanes.seat8', do: 'sit' },
    week: { at: 'stage.stool', or: [60.6, -13.9], yaw: -Math.PI / 2, do: 'accordion', sits: 0.47, r: 3 },
  },
  dress: ({ s, a, day }) => {
    if ((day === 'fri' || day === 'week') && !s.w.marks['stage.stool']) (beside(s.w, a, 0, -0.05, crate()), (a.an.seat = 0.44));
  },
  talk: (c: Ctx) => {
    const l = said(SWEDE, c);
    if (c.day === 'wed') return { ...l, talks: goesUp(c, 'vets', [['swede', 'Under the flag. People look up for the flag.']]) };
    if (c.day === 'fri' && asker(c) === 'wren' && !flag('swede.middle')) return { ...l, talks: steps(c, ['swede middle', true, middle]) };
    return l;
  },
});
remembers('swede', 1966, ['swede', 'There was a better one than me.', { after: 0.8 }], ['swede', 'After sixty-six they had to make do.']);
