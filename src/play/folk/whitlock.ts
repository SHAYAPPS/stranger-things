// THE WHITLOCKS, Dez's parents: LORRAINE, 37, and MARCUS, 41, an engineer at the dam. They came from Detroit in May.
// She has made forty paper lanterns, one for every house the lake took, and wants one person in this town to use her first name.
// She will not say that she would go home tomorrow if anybody asked. He knows who has been in his locker, and waits to be told.
//
// fav('whitlock')  1  Monday: she has said her name in the store
//                  2  Wednesday: Toby hangs on her window with cake on his face
//                  3  Saturday: the pie, and Vera says "Lorraine"
// whitlock.name    'lorraine' | 'mrs' | 'dez'   what June said to it: okay, Lorraine | okay, Mrs. Whitlock | "Dez would kill me"
// pie.lorraine     true
// VOICE.marcus is called "Dad" on the glass while Dez is the player and "Mr. Whitlock" for everybody else; she is "Mom", "Mrs. Whitlock" or "Lorraine".
import { E } from '../../core/engine';
import { advance, fav, flag, has, setFlag } from '../state';
import { ofKind } from '../finds';
import { neighbours, LIGHTS, type Ctx } from './who';
import { plain, shirt, VOICE } from '../../actors/cast';
import type { Painter } from '../../actors/character';
import type { Dir } from '../../story/director';
import type { Actor } from '../../actors/actor';
import { asker, overheard, remembers, said, steps, type Lines, type Telling } from './telling';
import { beside, carryFlat, deadLantern, finer, give, ladder, looks, pie, tag, takes, wear, wire } from './carried';

/** everything the lake took has been found: she has made one lantern too many */
const everything = () => ofKind('keep').length > 30 && ofKind('keep').every((f) => has(f.id));
const named = () => flag('whitlock.name') as 'lorraine' | 'mrs' | 'dez' | undefined;
export const LORRAINE = {
  /** Friday, second hour, to Vic. One of them has no moth */
  count: 'I made forty. I just counted *forty-one*.',
  light: {
    plain: '120 Shoreline. Every lamp we own.',
    helped: 'This is 120 Shoreline. Every lamp we own. Half of them are still in boxes.',
    lorraine: 'This is Lorraine, at 120. Every lamp we own. Half of them are still in boxes.',
  },
};
const mon = async (t: Telling) => {
  const kid = t.or('toby');
  await t.lines(
    ['lorraine', 'Forty houses, forty lanterns. I said it out loud in a meeting.'],
    ['lorraine', "So now it's mine."],
    [kid, "Do you get one if you weren't flooded?"],
    ['lorraine', "I wasn't flooded, and I'm making forty.", { to: kid }],
  );
  if (t.here('nettie'))
    await t.lines(
      ['nettie', 'Will that be all, Mrs. Whitlock?', { to: 'lorraine' }],
      ['lorraine', 'Lorraine.', { to: 'nettie' }],
      ['nettie', 'Eighty-five cents, Mrs. Whitlock.', { to: 'lorraine', after: 0.7 }],
      ['lorraine', "You can say it. You've slept on my floor."],
    );
  else await t.lines(['lorraine', "And it's Lorraine. You've slept on my floor."]);
  const k = await t.ask(['Okay. Lorraine.', 'Okay, Mrs. Whitlock.', '...Dez would *kill* me.']);
  setFlag('whitlock.name', ['lorraine', 'mrs', 'dez'][k]);
  await t.lines(['lorraine', ['There. Did that hurt?', "...We'll work on it.", "He would. He's got his father's face for it."][k], { after: 0.6 }]);
  advance('whitlock', 1);
};
const wed = async (t: Telling) => {
  await t.lines(
    ['lorraine', "I put him up myself. The one where he's got cake on him. Was that wrong?"],
    ['me', "...No. That's what he looks like.", { after: 0.6 }],
    ['dez', 'Mom. Where did you *get* that?', { to: 'lorraine' }],
    ['lorraine', 'Your birthday. He ate the Z.', { to: 'dez' }],
  );
  if (named() === 'lorraine')
    await t.lines(
      ['me', 'Thank you, Lorraine.'],
      ['dez', '"*Lorraine*?"', { to: 'me' }],
      ['lorraine', "That's my name, Desmond.", { to: 'dez', after: 0.6 }],
    );
  else await t.lines(['me', 'Can I have one of those? After?'], ['lorraine', 'You can have the negative.', { after: 0.6 }]);
  advance('whitlock', 2);
};
const fri = async (t: Telling) => {
  await t.lines(
    ['lorraine', "You're not dressed for this. Where's your people?"],
    ['me', 'Down at the other end.'],
    ['lorraine', 'Mine too. Six hundred miles of it.'],
    ['me', 'Do you miss them?', { after: 1 }],
    ['lorraine', '...I make lanterns.', { after: 0.8 }],
  );
};
const dome = pie('dome', '#c47a34');
const sweet = async (t: Telling) => {
  await t.lines(['lorraine', "It's sweet potato. Don't tell Mrs. Kivela."]);
  takes(t, dome);
  await t.lines(['me', 'Why not?'], ['lorraine', "She thinks there's only the one vegetable."]);
  setFlag('pie.lorraine');
  passVera(t.s, t.a);
};
/** she takes the ladder and goes home past the crossing; Vera says three words and a name. Nobody remarks on it */
let passing: Dir | null = null;
function passVera(s: Dir, a: Actor) {
  const v = s.get('vera') as Actor | undefined;
  if (!v || passing === s) return;
  passing = s;
  s.bg(
    (async () => {
      await s.wait(1.2);
      s.w.obj.whitlockLadder?.removeFromParent();
      give(a, 'R', ladder(2.2, 0), { up: 1.57, at: [0, 0.06, -1.1] });
      await s.walk(a, [v.pos.x - 2.2, v.pos.z - 2.9], 1.05);
      await s.until(() => !E.cine);
      v.lookAt(a);
      v.do('nod');
      a.lookAt(v);
      await s.say('vera', 'Mind the step, Lorraine.');
      /* a second and a half */
      await s.wait(1.5);
      advance('whitlock', 3);
      a.lookAt(null);
      v.lookAt(null);
      await s.walk(a, [v.pos.x + 2.4, v.pos.z - 4.4], 1.05);
    })(),
  );
}
const locker = async (t: Telling) => {
  const who = t.or('june');
  await t.lines(
    ['marcus', 'Somebody tidied my locker.', { to: who }],
    [who, "...That's nice of them.", { to: 'marcus' }],
    ['marcus', 'I only know one person who does that.', { to: who, after: 0.8 }],
    ['me', 'Dez folds his *socks*.'],
    [who === 'june' ? 'june' : 'nobody', 'Toby.', { to: 'me' }],
    ['marcus', "I'll wait. I've got all day.", { after: 0.5 }],
  );
};
const MARCUS: Lines = {
  fri: { vic: "If it goes dark, it isn't my wiring.", any: "Forty sockets, one fuse. Don't lean on anything." },
  sat: "It's Saturday. I've got all day.",
  week: 'He told me about the locker. I acted surprised.',
};

/** a yellow wool coat with a belt, the only yellow coat in the county */
const wool: Painter = (g, w, h, r) => {
  plain('#d9a53a', 0.14)(g, w, h, r);
  g.fillStyle = '#b8862a';
  g.fillRect(0, h * 0.44, w, h * 0.055);
  g.fillStyle = 'rgba(70,40,10,.3)';
  g.fillRect(0, h * 0.495, w, 3);
  g.fillStyle = '#6a4418';
  for (const x of [0.04, 0.96])
    for (const y of [0.16, 0.3, 0.6, 0.76]) {
      g.beginPath();
      g.arc(w * x, h * y, 10, 0, 7);
      g.fill();
    }
};
/** two pens, always the same two */
const pens: Painter = (g, w, h, r) => {
  shirt('#c8cdd2', '#8a929a', true)(g, w, h, r);
};
const engineer: Painter = (g, w, h, r) => {
  plain('#3d4a42', 0.16)(g, w, h, r);
  g.fillStyle = 'rgba(0,0,0,.25)';
  for (const x of [0.14, 0.86]) {
    g.fillRect(w * (x - 0.055), h * 0.24, w * 0.11, h * 0.16);
    g.fillRect(w * (x - 0.06), h * 0.62, w * 0.12, h * 0.2);
  }
  g.fillStyle = '#b8c4c8';
  g.fillRect(w * 0.84, h * 0.2, 5, h * 0.09);
  g.fillStyle = '#a8402c';
  g.fillRect(w * 0.858, h * 0.2, 5, h * 0.09);
};
const skin = { skin: '#7a4a2e', blush: '#8c4a30', brow: '#17100c' };
neighbours(
  {
    id: 'lorraine',
    name: 'Mrs. Whitlock',
    job: "Dez's mother. Made forty lanterns.",
    c: '#f0b84a',
    p: 0.98,
    who: "Dez's mom",
    light: 3,
    look: looks({
      name: 'Mrs. Whitlock',
      h: 1.7,
      age: 37,
      fem: 0.9,
      build: 1,
      sh: 0.98,
      ...skin,
      eye: '#3a2416',
      nose: 1.02,
      jaw: 0.96,
      lips: '#a8443c',
      /* pressed on Wednesday. That is what the comb by the stove is for */
      hair: finer() ? { s: 'bobr', c: '#16100d', c2: '#241914' } : { s: 'afro', c: '#1a1310' },
      top: { p: plain('#7a2f3a'), fit: 0.3, collar: 'roll', collarC: '#7a2f3a' },
      jacket: { p: wool, sp: plain('#d9a53a', 0.14), fit: 0.75, open: 0.14, collar: 'flat', collarC: '#c08f2c', hem: -0.36 },
      skirt: { p: plain('#4a2a30'), len: 0.25, flare: 0.04 },
      pants: { p: plain('#5a3828', 0.05), fit: 0 },
      shoes: { c: '#5a2f24', t: 'boot' },
      lod: 0.64,
      seed: 3737,
      /* put next to each other, these two make Dez */
      face: {
        jaw: 0.95,
        chin: 0.05,
        cheek: 0.6,
        bone: 0.35,
        nose: 1,
        noseW: 1.26,
        noseL: -0.1,
        bridge: 0,
        eyeR: 1.04,
        mouth: 1.14,
        upLip: 1.45,
        loLip: 1.4,
        lines: 0.12,
        mole: null,
      },
      rest: { bi: -0.1, bo: 0.15, up: [0.1, 0.22], low: 0.15 },
      manner: { hands: 0.6, head: 0.9, side: 'R', habit: ['cuffs', 'tap'], stance: 'hip' },
    }),
    days: {
      mon: { at: [46.5, -17.9], yaw: -1.9, do: 'talk' },
      wed: { at: [59.2, -17.7], yaw: 0.2, do: 'stand' },
      fri: { at: 'lanterns.keep', or: [16, -15.9], yaw: 0, do: 'watch' },
      sat: { at: [72.6, -16.3], yaw: -0.5, do: 'stand' },
      week: { at: 'lanterns.keep', or: [16, -15.9], yaw: 0, do: 'watch' },
    },
    dress: ({ s, a, day }) => {
      if (day === 'mon') give(a, 'R', wire(), {});
      if (day === 'wed') give(a, 'R', deadLantern('#c8762e'), { as: 'lantern' });
      if (day === 'sat') {
        if (!flag('pie.lorraine')) carryFlat(s, a, dome);
        s.w.obj.whitlockLadder = beside(s.w, a, -0.9, -0.5, ladder(2.2, -0.16), 0.5);
      }
    },
    here: (c) => {
      if (c.day === 'fri') overheard(c, 'dam lady', [['lorraine', "Five months, and I'm still the dam lady."], ['marcus', 'What does that make me?'], ['lorraine', 'Tall.']], 5); // prettier-ignore
      if (c.day === 'sat') overheard(c, 'forty down', [['lorraine', 'Forty up, forty down.'], ['marcus', 'You could have left them up.'], ['lorraine', "Then they'd just be there."]], 8); // prettier-ignore
    },
    talk: (c: Ctx) => {
      const n = fav('whitlock'),
        k = named();
      switch (c.day) {
        case 'mon':
          return { talks: steps(c, ['whit mon', n < 1, mon, ['toby']]), after: 'Two more spools and I never want to see wire again.' };
        case 'wed':
          return { talks: steps(c, ['whit wed', n < 2, wed, ['dez']]), after: 'Be home before the lamps. I mean *before*.' };
        case 'fri':
          if (asker(c) === 'vic') return { talks: [], after: LORRAINE.count };
          return {
            talks: steps(c, ['whit fri', asker(c) === 'wren', fri]),
            after: "They've all got a name on. Go and read them. I can't say half of them.",
          };
        case 'sat':
          return {
            talks: steps(c, ['whit pie', !flag('pie.lorraine') && asker(c) === 'toby', sweet]),
            after: 'My arms are an inch longer than they were on Monday.',
          };
        case 'week':
          return {
            talks: [],
            after: [
              ...(everything() ? ['I never have one left over. I counted *twice*.'] : []),
              'Lorraine. They call me Lorraine now. It took forty lanterns.',
              ...(k === 'mrs' ? ['All but one of you.'] : k === 'dez' ? ["And you're still alive, I see."] : []),
            ],
          };
      }
      return null;
    },
  },
  {
    id: 'marcus',
    name: 'Mr. Whitlock',
    job: "Dez's father. Engineer at the dam. Checks everything twice.",
    c: VOICE.marcus.c,
    p: VOICE.marcus.p,
    who: "Dez's dad",
    light: 3,
    look: looks({
      name: 'Mr. Whitlock',
      h: 1.85,
      age: 41,
      fem: 0,
      build: 1.06,
      sh: 1.06,
      belly: 0.012,
      ...skin,
      eye: '#2e1c12',
      nose: 1.14,
      jaw: 1.06,
      lips: '#8c4a3c',
      hair: { s: finer() ? 'fade' : 'afro', c: '#17110e' },
      stache: '#17110e',
      glasses: { c: '#2a2420' },
      top: { p: pens, fit: 0.32, collar: 'shirt', collarC: '#c8cdd2' },
      tie: '#7a2f2a',
      jacket: { p: engineer, sp: plain('#3d4a42'), fit: 0.7, open: 0.34, collar: 'flat', collarC: '#2f3a34', hem: -0.1 },
      pants: { p: plain('#4a4238'), fit: 0.35 },
      shoes: { c: '#2a1c14', t: 'boot' },
      lod: 0.62,
      seed: 4141,
      face: {
        jaw: 1.06,
        chin: 0.25,
        cheek: 0.35,
        bone: 0.3,
        nose: 1.1,
        noseW: 1.32,
        noseL: 0.05,
        bridge: 0,
        eyeR: 0.98,
        mouth: 1.12,
        upLip: 1.3,
        loLip: 1.35,
        lines: 0.2,
        stubble: 0,
        mole: null,
      },
      rest: { bi: 0.05, up: 0.04, press: 0.3 },
      manner: { hands: 0.3, head: 0.6, side: 'L', habit: ['watch', 'glasses'], stance: 'pockets' },
    }),
    days: {
      fri: { at: [19.4, -16.6], yaw: 0.4, do: 'tinker' },
      sat: { at: [69.4, -16.9], yaw: 0.9, do: 'stand' },
      week: { at: [19.4, -16.6], yaw: 0.4, do: 'tinker' },
    },
    dress: ({ a }) => void wear(a, 'chest', 'pass', tag(a.look.h, 'Whitlock, M.', { photo: true })),
    talk: (c: Ctx) => (c.day === 'sat' ? { ...said(MARCUS, c), talks: steps(c, ['marcus', true, locker]) } : said(MARCUS, c)),
  },
);
/* what they are called depends on who hears them, and Dez needs nobody to tell him who his mother is */
for (const id of ['lorraine', 'marcus'] as const) {
  const who = VOICE[id].who;
  Object.defineProperty(VOICE[id], 'who', { get: () => (E.player.a?.id === 'dez' ? undefined : who), enumerable: true });
}
Object.defineProperty(VOICE.marcus, 'n', { get: () => (E.player.a?.id === 'dez' ? 'Dad' : 'Mr. Whitlock'), enumerable: true });
Object.defineProperty(VOICE.lorraine, 'n', {
  get: () => (E.player.a?.id === 'dez' ? 'Mom' : named() === 'lorraine' || fav('whitlock') >= 3 ? 'Lorraine' : 'Mrs. Whitlock'),
  enumerable: true,
});
remembers(
  'marcus',
  1975,
  ['marcus', 'I read her report. Page two says the ground under the dam is listening.'],
  ['marcus', 'I took it for a typing error.', { after: 1 }],
);
LIGHTS.whitlock = {
  who: 'lorraine',
  light: 3,
  order: 35,
  known: () => fav('whitlock') >= 1,
  line: () => LORRAINE.light[named() === 'lorraine' || fav('whitlock') >= 3 ? 'lorraine' : fav('whitlock') ? 'helped' : 'plain'],
};
