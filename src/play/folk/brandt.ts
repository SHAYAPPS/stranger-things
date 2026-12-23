// OTTO BRANDT, 70, of the Light Department. He has read every meter in the county for forty years and knows what every lamp in it costs.
// He wants one lamp whose price he does not know. What he will not say: that he misreads the Makis' meter on purpose, and why his own house is dark.
// (Clara left every lamp on. For forty years he went round after her, switching them off.)
//
// fav('brandt')   1  Monday: he has told you what one lamp costs
//                 2  Wednesday: the poster goes to every door in the county, on his satchel
//                 3  Saturday: Toby has read the page
// brandt.lamp     0 | 1 | 2   what June said that lamp is for: so Toby can find the door | for her mom | it's just on. It is in his book, in pencil
// brandt.toby     0 | 1 | 2   what Toby said to the page: do we owe you eighty dollars | I won't tell | what does that sign say
// brandt.wren     true        Wren has told him about the lamp in the tower that was on no meter
// The page itself is a find: `brandt-page`.
import { advance, fav, flag, setFlag } from '../state';
import type { Actor } from '../../actors/actor';
import type { Dir } from '../../story/director';
import { neighbours, LIGHTS } from './who';
import { define } from '../finds';
import { workJacket, plain, shirt } from '../../actors/cast';
import { F, fit } from '../../kit/signs';
import { asker, remembers, steps, type Telling } from './telling';
import { beside, deadLantern, give, lightOnCord, looks, openBook, satchel, wear } from './carried';

/** what stands in the book behind the last zero */
const WORDS = ['so Toby can find the door', 'for their mother', 'just on'];
export const BRANDT = {
  after: {
    mon: "Somebody's left one on in the bank. I can feel it from here.",
    wed: "Sixty-one doors before dark. He'll have met them all by then.",
    fri: "I know what it costs. That's all.",
    sat: "County's sending a fellow to check my figures. I look forward to it.",
    week: "There's a lamp in the pantry I'd never seen on. It's a nice pantry.",
  },
  /** the microphone, and what he says when it is off */
  air: "Twenty-two dollars, this street. If they're out by midnight.",
  vic: "You leave the sign on at the station all night. I don't mind. I'm only telling you.",
  week: ['The new fellow read my meter. He had to sit down.'],
  /** one more, for how Toby took it */
  toby: [
    "The county sent me for glasses. I told them I'd misplaced them.",
    "Somebody's been very quiet about my eyes. I appreciate it.",
    'Your brother gave me an eye test. I believe I passed.',
  ],
  light: { helped: 'Twenty-two lamps. Two dollars forty-two a night. Leave them on.', begun: 'Light Department. Nobody touch anything.' },
};
define({
  id: 'brandt-page',
  kind: 'note',
  ep: 7,
  name: "A page from Mr. Brandt's book",
  text: 'Twenty-four months of our porch. He tore it out and said the page was *full*.',
  hint: 'Somebody on Main Street writes down what everybody burns.',
  ratio: 0.72,
  art: (g, w, h) => {
    g.fillStyle = '#e9e0c6';
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(140,96,40,.16)';
    for (let i = 0; i < 26; i++) g.fillRect(0, (i * h) / 26, w, 1.5);
    g.fillStyle = 'rgba(180,60,50,.5)';
    g.fillRect(w * 0.6, 0, 1.6, h);
    g.fillStyle = '#4a4438';
    fit(g, 'COUNTY LIGHT DEPARTMENT', w / 2, h * 0.052, w * 0.8, 20, F.ov, 800);
    g.fillStyle = '#26314e';
    fit(g, 'Maki, R.   114 Shoreline', w * 0.08, h * 0.106, w * 0.84, 25, F.cp, 700, 'left');
    const M = ['Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct'];
    for (let i = 0; i < 24; i++) {
      const y = h * (0.166 + i * 0.0304);
      fit(g, `${M[i % 12]} '${i < 2 ? 84 : i < 14 ? 85 : 86}`, w * 0.1, y, w * 0.3, 16, F.cp, 400, 'left');
      fit(g, 'Porch:', w * 0.36, y, w * 0.22, 16, F.cp, 400, 'left');
      fit(g, '0', w * 0.68, y + ((i * 7) % 3) - 1, 40, 21, F.cp, 700, 'left');
    }
    const k = flag('brandt.lamp');
    if (k !== undefined) {
      g.save();
      g.translate(w * 0.1, h * 0.938);
      g.rotate(-0.02);
      g.fillStyle = '#7a7468';
      fit(g, WORDS[k], 0, 0, w * 0.8, 30, F.mk, 400, 'left');
      g.restore();
    }
  },
});

/** book and pencil, the way he stands at every meter */
const book = (a: Actor) => {
  a.empty();
  give(a, 'L', openBook('#2f3a34', 0.12, 0.18), { as: 'pad' });
  a.busy('write');
};
/** on Friday he has a lantern with nothing in it. When he writes, it stands on the ground beside him */
const putBeside = (s: Dir, a: Actor) =>
  (s.w.obj.brandtLantern ??= beside(s.w, a, -0.36, 0.2, (b) => {
    b.push().t(0, 0.353, 0);
    deadLantern()(b);
    b.pop();
  }));
const mon = async (t: Telling) => {
  const kid = t.or('toby');
  await t.lines(
    ['brandt', "Meter's fine. Tell your father the meter's fine."],
    ['me', "He didn't ask."],
    ['brandt', "He never does. That's why I'm telling you."],
    [kid, 'How much is one lamp?'],
    ['brandt', 'What size?', { to: kid }],
    [kid, 'Porch.'],
    ['brandt', 'Twelve cents a night.', { to: kid }],
    [kid, "That's not much."],
    ['brandt', 'Not for *one* night.', { to: kid, after: 0.5 }],
  );
  advance('brandt', 1);
};
const mon2 = async (t: Telling) => {
  const kid = t.or('toby');
  await t.lines(
    [kid, 'Have you got a lamp?'],
    ['brandt', 'Twenty-two. I know where every switch is.', { to: kid }],
    [kid, 'Are they on?'],
    ['brandt', 'No.', { to: kid, after: 0.8 }],
  );
};
const wed = async (t: Telling) => {
  const { s, a } = t;
  await t.lines(
    ['brandt', "I haven't got a window. Pin it on the bag."],
    ['me', 'On your *bag*?', { g: 'offer' }],
    ['brandt', 'I go to every door in the county. How many doors has a window been to?'],
  );
  wear(a, 'chest', 'bag', satchel(a.look.h, { sign: true }));
  await t.detail('brandt', [0.3, 0.74, 0.02], [0.82, 0.98, 0.62], 1.5);
  await t.lines(
    ['brandt', "While you're here. One lamp, porch, all night. There's a column for what it's for."],
    ['brandt', "I've got to put something."],
  );
  const k = await t.ask(['So Toby can find the door.', "It's for my mom.", "It's just on."]);
  setFlag('brandt.lamp', k);
  if (k === 0) await t.lines(['brandt', "Then it's not a light. It's a sign. I don't charge for signs.", { after: 0.8 }]);
  if (k === 1) await t.lines(['brandt', 'Two years, Saturday.'], ['me', 'You know that?'], ['brandt', 'I write the date a lot.', { after: 0.8 }]);
  if (k === 2) await t.lines(['brandt', "That's what Clara used to say.", { after: 1 }], ['brandt', "Two words. That'll fit.", { after: 0.6 }]);
  advance('brandt', 2);
  s.snap('brandt-bag');
};
const fri = async (t: Telling) => {
  await t.lines(
    ['me', "There's nothing in it."],
    ['brandt', 'I know what it costs.'],
    ['brandt', 'There was one up by the church, burned all night. I never found which meter it was on.'],
    ['me', "It wasn't on a meter. Da filled it himself."],
    ['brandt', "...That'd be why.", { after: 0.9 }],
  );
  putBeside(t.s, t.a);
  book(t.a);
  await t.hold('brandt', 1.2);
  await t.lines(['me', 'What are you writing?'], ['brandt', "I've had a blank there for thirty-five years.", { after: 0.7 }]);
  setFlag('brandt.wren');
};
const sat = async (t: Telling) => {
  const k = flag('brandt.lamp') as number | undefined;
  await t.lines(
    ['me', '"Maki, R., 114 Shoreline. Porch: zero."'],
    ['brandt', "That's county property, that book."],
    ['me', 'You wrote it wrong.'],
    ['brandt', 'Did I.'],
    ['me', 'Twenty-four times.'],
    ['brandt', "It's my eyes.", { after: 0.6 }],
  );
  if (k === 0) await t.lines(['me', 'It says "so Toby can find the door." I *did*, though.'], ['brandt', 'So I heard.']);
  if (k === 1) await t.lines(['me', 'It says "for their mother." You *told* him?', { to: 'june' }], ['june', 'He had a column.', { to: 'me' }]);
  if (k === 2)
    await t.lines(['me', 'It says "just on." That\'s not a reason.'], ['brandt', "It's the only one I ever heard that I couldn't answer."]);
  const p = await t.ask(['Do we owe you eighty dollars?', "I won't tell anybody.", 'What does that sign say? Over *there*.']);
  setFlag('brandt.toby', p);
  if (p === 0) await t.lines(['brandt', "You owe the county. And the county can't read my writing."]);
  if (p === 1) await t.lines(['brandt', 'Tell what?']);
  if (p === 2)
    await t.lines(
      ['brandt', '"Closed Mondays. Please do not feed the gull."', { after: 0.5 }],
      ['me', "That's really small."],
      ['brandt', '...Lucky guess.', { after: 0.6 }],
    );
  await t.lines(['brandt', "Here. That page is full. I'd only throw it out.", { g: 'offer' }]);
  advance('brandt', 3);
  await t.find('brandt-page');
};
const sat2 = async (t: Telling) => {
  await t.lines(
    ['me', "I'm on your bag."],
    ['brandt', "You've been to every door in the county."],
    ['me', "I don't remember it."],
    ['brandt', 'You made a good impression.'],
  );
};
neighbours({
  id: 'brandt',
  name: 'Mr. Brandt',
  job: 'Reads the meters for the Light Department. Knows what every lamp costs.',
  c: '#a9b4b0',
  p: 0.62,
  who: 'the meter man',
  pace: 0.8,
  light: 6,
  look: looks({
    name: 'Mr. Brandt',
    h: 1.74,
    age: 70,
    fem: 0,
    build: 0.92,
    sh: 0.92,
    belly: 0.012,
    skin: '#e0b89c',
    blush: '#c08070',
    eye: '#6a7f8c',
    eyeR: 0.92,
    brow: '#a8a49a',
    browT: 1.5,
    nose: 1.25,
    jaw: 0.94,
    lips: '#a8705e',
    hair: { s: 'bald', c: '#b8b4aa' },
    stache: '#b0aca2',
    glasses: undefined,
    hat: { s: 'cap', c: '#59625e', c2: '#59625e' },
    top: { p: shirt('#c9ccc4', '#8f948c', false), fit: 0.3, collar: 'shirt', collarC: '#c9ccc4' },
    tie: '#2f3a34',
    jacket: { p: workJacket('#6d7672', '#3c4240'), sp: plain('#6d7672'), fit: 0.85, open: 0.24, collar: 'flat', collarC: '#59625e', hem: -0.12 },
    pants: { p: plain('#4a4e4c'), fit: 0.5 },
    shoes: { c: '#2a2320', t: 'boot' },
    lod: 0.6,
    seed: 6106,
    /* long, and kept in order. He has counted other people's light since before most of them were born */
    face: {
      jaw: 0.94,
      chin: 0.1,
      cheek: 0.1,
      bone: 0.55,
      ridge: 0.8,
      nose: 1.14,
      noseW: 0.98,
      noseL: 0.8,
      tip: -0.5,
      bridge: 0.6,
      bump: 0,
      eyeR: 0.95,
      tilt: -0.05,
      hood: 0.22,
      bag: 0.6,
      tired: 0.4,
      mouth: 0.94,
      upLip: 0.6,
      loLip: 0.8,
      ear: 1.2,
      earOut: 0.45,
      browT: 1.25,
      browA: 0.1,
      lines: 0.85,
      stubble: 0,
      ruddy: 0.3,
      mole: null,
    },
    rest: { bi: 0.14, bo: -0.12, up: -0.12, lid: 0.1, press: 0.25 },
    manner: { hands: 0.2, head: 0.6, side: 'R', habit: ['watch', 'stretch'], stance: 'behind' },
  }),
  days: {
    mon: { at: 'meter1', or: [-20, -17.6], do: 'write', path: [[-20, -17.6], [-38, -17.6], [-49, -17.6]] }, // prettier-ignore
    wed: { at: 'meter4', or: [-49.4, -4.4], yaw: Math.PI, do: 'write' },
    /* where the light of the lanterns stops */
    fri: { at: 'darkend', or: [-58.4, -16.9], yaw: 1.2, do: 'stand' },
    sat: { at: 'meter3', or: [-49, -17.6], do: 'write' },
    week: { at: 'meter1', or: [-20, -17.6], do: 'write', path: [[-20, -17.6], [-38, -17.6], [-49, -17.6]] }, // prettier-ignore
  },
  dress: (c) => {
    const { a, day } = c;
    wear(a, 'chest', 'bag', satchel(a.look.h, { sign: fav('brandt') >= 2 && day !== 'week' }));
    wear(a, 'chest', 'light', lightOnCord(a.look.h));
    if (day === 'fri' && !flag('brandt.wren')) return void give(a, 'R', deadLantern(), { as: 'lantern' });
    if (day === 'fri') putBeside(c.s, a);
    book(a);
  },
  talk: (c) => {
    const n = fav('brandt'),
      B = BRANDT;
    switch (c.day) {
      case 'mon':
        return { talks: steps(c, ['mon', n < 1, mon, ['toby']], ['mon2', n < 2, mon2, ['toby']]), after: B.after.mon };
      case 'wed':
        return { talks: steps(c, ['wed', n < 2, wed, ['dez']]), after: B.after.wed };
      case 'fri':
        if (asker(c) === 'vic') return { talks: [[['me', "What's all this about, Otto?"], ['brandt', B.air]]], after: B.vic }; // prettier-ignore
        if (asker(c) !== 'wren') return { talks: [], after: B.vic };
        return { talks: steps(c, ['fri', !flag('brandt.wren'), fri]), after: B.after.fri };
      case 'sat':
        return { talks: steps(c, ['sat', n < 3, sat], ['sat2', n >= 2, sat2]), after: B.after.sat };
      case 'week': {
        const k = flag('brandt.toby') as number | undefined;
        return { talks: [], after: [...B.week, ...(k === undefined ? [] : [B.toby[k]]), B.after.week] };
      }
    }
    return null;
  },
});
remembers(
  'brandt',
  1969,
  ['brandt', 'That was our set. Clara said there was somebody in it.'],
  ['brandt', 'I told her to turn it off.', { after: 0.7 }],
);
LIGHTS.brandt = {
  who: 'brandt',
  light: 6,
  order: 99,
  known: () => fav('brandt') >= 3,
  line: () => (fav('brandt') >= 3 ? BRANDT.light.helped : fav('brandt') ? BRANDT.light.begun : ''),
};
