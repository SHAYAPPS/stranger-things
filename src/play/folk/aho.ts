// HELMI AND LEMPI AHO, 71 and 69. One house, one porch light, and not a word to each other since the truck in 1951: somebody else has to carry it.
// Each wants the other to go first. Each is sure that the other one left the porch light burning at the old house. What the player can work out on
// Saturday and they only say on the Friday after: there was one switch, one of those you give a turn. Helmi turned it off, and Lempi went back, to be
// sure, and turned it off again.
//
// fav('aho')      1  Monday: a message has been carried from one end of a bench to the other
//                 2  Wednesday: one across Main Street and back
//                 3  Saturday: two pies that are the same pie, and the question about the lamp
// aho.step        1 | 2 | 3   Wednesday: has Helmi's question | has Lempi's answer | delivered
// aho.how         0 | 1 | 2 | 3   how the question was put to Lempi: as it was said | kindly | badly | not at all ("I'm not a telephone")
// aho.plain, aho.kind, aho.bad   how often a message was carried that way (Wednesday twice, Saturday once)
// pie.helmi, pie.lempi   true   Toby has both of them, and the leaf is the same leaf
// aho.wren        true        Wren has told them what they used to talk about
// saw.helmi, saw.lempi   true   Tuesday: each has shown the Chief which lamp it was (for the pins on her map)
// The reward is a find: `aho-card`.
import { advance, fav, flag, setFlag } from '../state';
import { neighbours, LIGHTS, type Ctx } from './who';
import type { Says } from '../talk';
import { define } from '../finds';
import { plain } from '../../actors/cast';
import type { Look, Painter } from '../../actors/character';
import { F, fit } from '../../kit/signs';
import { asker, remembers, steps, tally, type Telling } from './telling';
import { carryFlat, deadLantern, give, lap, looks, pie, postcard, putDown, takes } from './carried';

/** how the messages have mostly been carried */
export const manner = (): 'none' | 'plain' | 'kind' | 'bad' => {
  const p = flag('aho.plain') || 0,
    k = flag('aho.kind') || 0,
    b = flag('aho.bad') || 0;
  return p + k + b === 0 ? 'none' : b > k && b >= p ? 'bad' : k >= p ? 'kind' : 'plain';
};
export const AHO = {
  /** Tuesday, on the shore, to Ada: two witnesses, and the same lamp */
  tue: { helmi: 'The one at the old house. Lempi left it on.', lempi: 'The one at the old house. Helmi left it on.' },
  /** Tuesday night, at two windows, when a neighbor asks what that noise was */
  night: { helmi: 'Raccoons.', lempi: 'Two raccoons.' },
  fri: { helmi: "My sister's cold. Don't tell her I said so.", lempi: "She's got my scarf on. Let her think I haven't noticed." },
  /** Friday, second hour, into the microphone */
  air: { helmi: 'Ask my sister. She knows everything.', lempi: 'Ask her. She was there.' },
};
const card: Painter = (g, w, h) => {
  g.fillStyle = '#e6d8b8';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = '#8a7a5c';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(w * 0.52, h * 0.1);
  g.lineTo(w * 0.52, h * 0.9);
  g.stroke();
  g.fillStyle = '#a8402c';
  g.fillRect(w * 0.84, h * 0.08, w * 0.11, h * 0.2);
  g.fillStyle = '#e6d8b8';
  fit(g, '14c', w * 0.895, h * 0.18, w * 0.09, 20, F.ov, 800);
  g.strokeStyle = 'rgba(40,40,50,.6)';
  for (let i = 0; i < 4; i++) {
    g.beginPath();
    for (let x = 0; x <= 40; x++) g.lineTo(w * (0.62 + x * 0.008), h * (0.11 + i * 0.035) + Math.sin(x * 0.5) * 3);
    g.stroke();
  }
  g.fillStyle = '#26314e';
  ['Miss L. Aho', '102 Shoreline', 'Marrow, Michigan'].forEach((x, i) => fit(g, x, w * 0.57, h * (0.42 + i * 0.13), w * 0.4, 24, F.mk, 400, 'left'));
  ['from: Miss H. Aho', '102 Shoreline'].forEach((x, i) => fit(g, x, w * 0.57, h * (0.8 + i * 0.075), w * 0.36, 14, F.mk, 400, 'left'));
  fit(g, "Kettle's broken.", w * 0.05, h * 0.26, w * 0.44, 32, F.mk, 400, 'left');
  fit(g, 'H.', w * 0.36, h * 0.4, w * 0.1, 30, F.mk, 400, 'left');
  g.fillStyle = '#6a2f4e';
  fit(g, 'Fixed it.', w * 0.05, h * 0.66, w * 0.4, 32, F.mk, 400, 'left');
  fit(g, 'L.', w * 0.36, h * 0.8, w * 0.1, 30, F.mk, 400, 'left');
};
define({
  id: 'aho-card',
  kind: 'note',
  ep: 8,
  name: 'A postcard',
  text: 'It went to the post office and back to the same kitchen. It took *two days*.',
  hint: 'Two sisters. One mailbox.',
  ratio: 1.5,
  art: (g, w, h) => card(g, w, h, (() => 0) as any),
});

/** Tuesday: whoever is asked first gets the lake for an answer, the other one her sister */
const tue = (id: 'helmi' | 'lempi') => async (t: Telling) => {
  const second = flag(id === 'helmi' ? 'saw.lempi' : 'saw.helmi');
  await t.lines(['me', 'Which lamp was it?'], [id, AHO.tue[id], { g: 'point' }]);
  if (second) await t.lines(['me', 'Your sister says it was you.'], [id, 'She would.', { after: 0.7 }]);
  else await t.lines(['me', "The old house is under the lake."], [id, 'Then somebody ought to go down and see to it.', { after: 0.7 }]); // prettier-ignore
  setFlag('saw.' + id);
};
/** both sisters have to be there; whoever was walked up to is `a` */
const mon = (me: 'helmi' | 'lempi') => async (t: Telling) => {
  if (me === 'helmi')
    await t.lines(
      ['helmi', "Tell my sister it's going to rain."],
      ['me', "She's right there."],
      ['helmi', "Then you won't have far to go."],
      ['me', "It's going to rain.", { to: 'lempi' }],
      ['lempi', 'Tell her I can see the sky from here too.'],
      ['helmi', "I heard her. I'm not deaf. I'm not *speaking* to her.", { after: 0.5 }],
    );
  else
    await t.lines(
      ['lempi', "Would you tell my sister she's on my half?"],
      ['me', "It's a bench."],
      ['lempi', "It's got two halves."],
      ['me', "She says you're on her half.", { to: 'helmi' }],
      ['helmi', 'Tell her I was here first. I have *always* been here first.'],
      ['lempi', 'By two years. Tell her nobody gives prizes for it.', { after: 0.5 }],
    );
  advance('aho', 1);
};
const mon2 = async (t: Telling) => {
  const kid = t.or('toby');
  await t.lines(
    [kid, 'How long have you not been talking?'],
    ['helmi', 'Thirty-five years.', { to: kid }],
    ['lempi', 'Thirty-four. Tell her the first one was shouting.', { to: kid }],
    [kid, 'What happened?', { after: 1.1 }],
    ['helmi', "...It's going to rain.", { to: 'me' }],
    ['lempi', 'It is.', { after: 0.7 }],
  );
};
/** Wednesday: Helmi outside the flower shop, Lempi outside the bakery, sixty meters of Main Street between them */
const ask = async (t: Telling) => {
  await t.lines(
    ['helmi', "Give me two of those. I'll take the church side."],
    ['me', 'Thank you.', { g: 'offer' }],
    ['helmi', "Are you going up as far as the bakery? My sister's there. Ask her if she's eaten."],
    ['dez', 'Is that the whole message?', { to: 'helmi' }],
    ['helmi', "It's the longest one this year.", { to: 'dez' }],
  );
  setFlag('aho.step', 1);
};
const HOW = ['aho.plain', 'aho.kind', 'aho.bad'];
const carry = async (t: Telling) => {
  await t.lines(['me', 'Your sister sent us.'], ['lempi', 'What does she want?']);
  const k = await t.ask([
    "She asks if you've eaten.",
    "She's worried about you.",
    'She says you look thin.',
    "You live in the same house. I'm not a telephone.",
  ]);
  setFlag('aho.how', k);
  if (k < 3) tally(HOW[k]);
  if (k === 0) await t.lines(['lempi', 'Tell her I had soup.'], ['lempi', "...Tell her there's soup."]);
  if (k === 1)
    await t.lines(
      ['lempi', 'She said that?'],
      ['me', '...More or less.'],
      ['lempi', 'Which? More, or less?', { after: 0.8 }],
      ['lempi', "Tell her there's soup. I made too much."],
    );
  if (k === 2) await t.lines(['lempi', 'Thin.'], ['lempi', "You tell her that coat's been let out twice. It's the same coat. I ought to *know*."]);
  if (k === 3) await t.lines(['lempi', 'No. A telephone gives you your dime back.', { after: 0.6 }], ['lempi', "Tell her there's soup."]);
  setFlag('aho.step', 2);
};
const back = async (t: Telling) => {
  const h = flag('aho.how') as number;
  await t.lines(['me', 'We found her.'], ['helmi', 'Well? What did she say?']);
  const k = await t.ask([
    "There's soup.",
    'She made too much soup. She does it every day.',
    h === 2 ? "She says that coat's been let out twice." : 'She says you could have asked her yourself.',
  ]);
  tally(HOW[k]);
  if (k === 0) await t.lines(['helmi', 'What kind?'], ['me', "She didn't say."], ['helmi', "It'll be pea."]);
  if (k === 1) await t.lines(['helmi', 'She always did make too much.', { after: 0.7 }], ['helmi', "I'll be a little late. Don't tell her that."]);
  if (k === 2)
    await t.lines(h === 2 ? ['helmi', 'Three times. And who does she think held the pins?'] : ['helmi', 'I could have. In 1951.', { after: 0.8 }], [
      'helmi',
      "What kind of soup? No. Don't tell me.",
    ]);
  setFlag('aho.step', 3);
  advance('aho', 2);
};
const fri = async (t: Telling) => {
  t.both('helmi', 'lempi');
  await t.lines(
    ['me', "You're the two who never stop talking."],
    ['helmi', "You've got the wrong two."],
    ['me', 'On the step by the pump. You could hear it from the church.'],
    ['lempi', "That step's been under the lake since before you were born."],
    ['me', '...It was a good step.', { after: 0.7 }],
    ['lempi', 'And what was it we talked about?'],
    ['me', 'Whose turn it was with the lamp.', { after: 0.9 }],
  );
  const [h, l] = [t.here('helmi'), t.here('lempi')];
  if (h && l) (h.lookAt(l), l.lookAt(h));
  t.both('helmi', 'lempi');
  await t.s.wait(1.4);
  await t.lines(['helmi', "Tell my sister that's a strange child."], ['lempi', "Tell her she's right."]);
  setFlag('aho.wren');
};
const sat = async (t: Telling) => {
  t.both('helmi', 'lempi');
  await t.lines(
    ['helmi', "Mine's the apple."],
    ['lempi', "Tell her mine's the apple."],
    ['me', "They've got the same leaf on."],
    ['helmi', "That's our mother's leaf."],
    ['lempi', 'Tell her I know whose leaf it is.'],
    ['me', "I'm going to have to try them both again."],
  );
};
const sat2 = async (t: Telling) => {
  await t.lines(['lempi', "Now ask her this. Ask her if she really thinks I'd leave a lamp on."]);
  const k = await t.ask(["Do you think she'd leave a lamp on?", 'She minds, you know. About the lamp.', 'She says it was you.']);
  tally(HOW[k]);
  const h = t.here('helmi');
  if (h) (h.lookAt(t.here('me')!), t.here('me')!.lookAt(h));
  await t.lines(
    ['helmi', ['It was off. I turned it off myself.', '...I know she does. But I turned it off myself.', 'It was *not*. I turned it off myself.'][k]],
    ['lempi', 'Tell her I did. I went back and did it.'],
    ['me', 'Both of you?', { to: 'helmi' }],
    ['helmi', 'There was only the one switch. You gave it a turn.', { after: 1 }],
    ['me', '...Oh.', { after: 0.8 }],
  );
  /* one for each of them: nobody can hold two */
  const l = t.here('lempi'),
    j = t.here('june');
  if (h) takes({ s: t.s, a: h }, pie('leaf'));
  if (l && j) takes({ s: t.s, a: l }, pie('leaf'), j);
  else if (l) putDown(l);
  await t.lines([j ? 'june' : 'me', 'Toby. *Pie.*', { to: 'me' }], ['helmi', "Tell her... No. Leave it. I'll think.", { after: 0.8 }]);
  advance('aho', 3);
  setFlag('pie.helmi');
  setFlag('pie.lempi');
};
const week = async (t: Telling) => {
  if (manner() === 'bad')
    await t.lines(
      ['helmi', 'Tell her it takes *two* to leave a lamp on.'],
      ['lempi', "Tell her that's the first sensible thing she's said since the truck."],
      ['me', 'Do you still need me for this?'],
      ['helmi', "No. But you're good at it."],
    );
  else
    await t.lines(
      ['helmi', "She hasn't stopped talking since Sunday."],
      ['lempi', "I've got thirty-five years of it saved up."],
      ['me', 'So who left it on?'],
      ['helmi', 'I turned it off.'],
      ['lempi', 'Then I went back and turned it off.', { after: 0.9 }],
      ['helmi', 'One switch. Your brother had it worked out with his mouth full.'],
      ['lempi', "It's been on this whole time.", { to: 'helmi', after: 0.8 }],
    );
  await t.lines(['lempi', "Here. We won't be needing these.", { g: 'offer' }]);
  await t.find('aho-card');
  setFlag('aho.card');
};

/** the same coat, cut from the same pattern, in green and in plum: big buttons, let out at the seams */
const buttons =
  (c: string, b: string): Painter =>
  (g, w, h, r) => {
    plain(c, 0.14)(g, w, h, r);
    g.strokeStyle = 'rgba(0,0,0,.28)';
    g.lineWidth = 2;
    for (const x of [0.24, 0.76]) {
      g.beginPath();
      g.moveTo(w * x, h * 0.08);
      g.lineTo(w * x, h);
      g.stroke();
    }
    for (const x of [0.035, 0.965])
      for (let i = 0; i < 5; i++) {
        g.fillStyle = 'rgba(0,0,0,.35)';
        g.beginPath();
        g.arc(w * x, h * (0.16 + i * 0.15) + 3, 13, 0, 7);
        g.fill();
        g.fillStyle = b;
        g.beginPath();
        g.arc(w * x, h * (0.16 + i * 0.15), 12, 0, 7);
        g.fill();
      }
  };
const sister = (name: string, coat: string, dark: string, h: number, age: number, own: object): Look =>
  looks({
    name,
    h,
    age,
    fem: 0.85,
    build: 0.98,
    sh: 0.92,
    hip: 1.06,
    belly: 0.02,
    skin: '#ecc9b2',
    blush: '#d08a7c',
    eye: '#6d8aa0',
    eyeR: 0.96,
    brow: '#c4beb2',
    browT: 0.8,
    nose: 1.16,
    jaw: 0.9,
    lips: '#b0685c',
    hair: { s: 'bun', c: '#d9d4ca', c2: '#c4beb2' },
    top: { p: plain('#d9cdb8'), fit: 0.3, collar: 'roll', collarC: '#d9cdb8' },
    jacket: { p: buttons(coat, dark), sp: plain(coat), fit: 0.8, open: 0.05, collar: 'flat', collarC: dark, hem: -0.36, edge: dark },
    skirt: { p: plain('#4a4440'), len: 0.27, flare: 0.05 },
    pants: { p: plain('#8a7a6c', 0.06), fit: 0 },
    shoes: { c: '#3a2c24', t: 'boot' },
    lod: 0.6,
    seed: 7169,
    ...own,
  });
/** one face, and what thirty-five years have done with it on two sides of a wall */
const FACE = { jaw: 0.96, bone: 0.5, ridge: 0.3, nose: 1.02, noseW: 0.92, noseL: 0.3, tip: 0.1, bridge: 0.4, bump: 0, hood: 0.15, bag: 0.45, tired: 0.2, mouth: 0.98, upLip: 0.6, loLip: 0.75, ear: 1.1, earOut: 0.2, browT: 0.7, lines: 0.8, ruddy: 0.45 }, // prettier-ignore
  OLDER = {
    face: { ...FACE, chin: 0.4, cheek: 0.3, browA: -0.08, mole: null },
    rest: { bi: -0.16, bo: 0.05, up: -0.16, press: 0.5 },
    manner: { hands: 0.25, head: 0.6, side: 'R', habit: ['cuffs', 'watch'], stance: 'folded' },
  },
  YOUNGER = {
    face: { ...FACE, chin: 0.2, cheek: 0.55, browA: 0.08, mole: [0.17, -0.24] },
    rest: { bi: 0.16, bo: 0.02, up: 0.04, press: 0.2 },
    manner: { hands: 0.5, head: 0.9, side: 'L', habit: ['strand', 'warm'], stance: 'front' },
  };
const dress = (c: Ctx, kind: 'helmi' | 'lempi') => {
  const { a, day } = c;
  /* one bench, one blanket. On Monday it has to reach a long way */
  if (kind === 'helmi' && (day === 'mon' || day === 'week')) {
    const other = day === 'mon' && c.s.w.marks['bench3.b'];
    lap(c.s, a, [0, day === 'week' ? 0.56 : other ? Math.min(1.2, Math.abs(other[0] - a.pos.x)) : 0.84]);
  }
  if (day === 'sat' && !flag('pie.' + kind)) carryFlat(c.s, a, pie('leaf'));
  if (day === 'fri' && kind === 'helmi') give(a, 'L', deadLantern('#ffb45a'), { as: 'lantern' });
  if (day === 'week' && fav('aho') && kind === 'lempi' && !flag('aho.card')) give(a, 'R', postcard(), {});
};
const talk =
  (id: 'helmi' | 'lempi') =>
  (c: Ctx): Says | null => {
    const n = fav('aho'),
      st = flag('aho.step') || 0;
    switch (c.day) {
      case 'mon':
        return {
          talks: steps(c, ['aho mon', n < 1, mon(id), ['toby']], ['aho mon2', n < 2, mon2, ['toby']]),
          after: id === 'helmi' ? 'Tell her... No. That was all.' : "You can tell her I'm not cold.",
        };
      case 'tue':
        return {
          talks: steps(c, ['aho tue ' + id, !flag('saw.' + id), tue(id)]),
          after: id === 'helmi' ? "I'd know it anywhere. I paid for half of it." : "I'd know it anywhere. Half of that lamp is mine.",
        };
      case 'wed':
        if (id === 'helmi')
          return {
            talks: steps(c, ['aho ask', n < 2 && st < 1, ask, ['dez']], ['aho back', st === 2, back, ['dez']]),
            after: st === 1 ? "She'll be at the bakery. She'll say she isn't hungry." : "I'm going. I'm going. It's only soup.",
          };
        return {
          talks: steps(c, ['aho carry', st === 1, carry, ['dez']]),
          after:
            st === 0 ? "My sister's down by the flowers. She'll have something to say. Not to me." : 'It goes cold, you know. Tell her that as well.',
        };
      case 'fri':
        if (asker(c) === 'vic')
          return {
            talks: [
              [
                ['me', "What's Lantern Night about?"],
                [id, AHO.air[id]],
              ],
            ],
            after: AHO.fri[id],
          };
        /* the film stops before the end, and has since 1951: everybody in town can tell you how it goes on */
        if (asker(c) !== 'wren')
          return {
            talks: [[['me', 'How does the movie end?'], ['helmi', 'He marries the landlady.'], ['lempi', 'He does not.']]], // prettier-ignore
            after: AHO.fri[id],
          };
        return {
          talks: steps(c, ['aho fri', !flag('aho.wren'), fri]),
          after: id === 'helmi' ? 'By the pump. Yes.' : 'It was my turn. It was *always* my turn.',
        };
      case 'sat':
        return {
          talks: steps(c, ['aho sat', true, sat], ['aho sat2', n < 3, sat2, []]),
          after: id === 'helmi' ? 'Eat. You went a long way on nothing.' : 'Tell her I said that first.',
        };
      case 'week':
        if (n < 2) return { talks: [], after: id === 'helmi' ? "Tell my sister it's going to snow." : 'Tell her I can see the sky from here.' };
        return {
          talks: steps(c, ['aho week', !flag('aho.card'), week]),
          after:
            id === 'helmi' ? 'She wants the window side now. Thirty-five years, and now she says.' : "I'm telling her about 1958. She missed it.",
        };
    }
    return null;
  };
neighbours(
  {
    id: 'helmi',
    name: 'Helmi Aho',
    job: 'The older one. Has something to tell her sister.',
    c: '#a9c49a',
    p: 0.9,
    who: 'the older sister',
    pace: 0.85,
    light: 0,
    look: sister('Helmi Aho', '#4a6a4c', '#2f4a34', 1.58, 71, OLDER),
    days: {
      mon: { at: 'bench3.a', or: [28.58, 0.14, -18.5], yaw: 0, do: 'sit' },
      tue: { at: [9.2, -6.4], yaw: 0, do: 'watch' },
      wed: { at: [-40.4, -5.6], yaw: 2.6, do: 'stand' },
      fri: { at: [-33.4, -17.3], yaw: 0.5, do: 'stand' },
      sat: { at: [21.4, -5.9], yaw: 3.3, do: 'stand' },
      week: { at: [28.72, 0.14, -18.5], yaw: 0, do: 'sit' },
    },
    dress: (c) => dress(c, 'helmi'),
    talk: talk('helmi'),
  },
  {
    id: 'lempi',
    name: 'Lempi Aho',
    job: 'The younger one. Can see the sky from here too.',
    c: '#d0a0b8',
    p: 1.0,
    who: 'the younger sister',
    light: 0,
    look: sister('Lempi Aho', '#75415c', '#4e2a40', 1.55, 69, YOUNGER),
    days: {
      mon: { at: 'bench3.b', or: [29.42, 0.14, -18.5], yaw: 0, do: 'sit' },
      tue: { at: [12.6, -6.0], yaw: 0, do: 'watch' },
      wed: { at: [20.2, -5.6], yaw: Math.PI, do: 'stand' },
      fri: { at: [-32, -17.3], yaw: -0.5, do: 'stand' },
      sat: { at: [22.7, -6.1], yaw: 2.95, do: 'stand' },
      week: { at: [29.28, 0.14, -18.5], yaw: 0, do: 'sit' },
    },
    dress: (c) => dress(c, 'lempi'),
    talk: talk('lempi'),
  },
);
/* they answer together if they stand together */
for (const id of ['helmi', 'lempi'] as const)
  remembers(id, 1960, (near) =>
    near('helmi') && near('lempi')
      ? [['helmi', 'She always told us to stand closer.'], ['lempi', '*Closer*, she said.', { after: 0.8 }]] // prettier-ignore
      : [[id, 'She always told us to stand closer.', { after: 0.8 }]],
  );
LIGHTS.aho = { who: 'helmi', light: 0, order: 40, known: () => fav('aho') >= 2, line: () => AHO_LIGHT()[0]?.[1] || '', call: () => AHO_LIGHT() };
/** two hands, one switch */
function AHO_LIGHT(): [string, string][] {
  switch (fav('aho') >= 2 ? manner() : 'none') {
    case 'kind':
      return [['helmi', 'Mind your sleeve.'], ['lempi', 'You mind yours.']]; // prettier-ignore
    case 'bad':
      return [['lempi', "Tell her it's on."], ['helmi', 'Tell her I can see that.']]; // prettier-ignore
    case 'plain':
      return [['helmi', "It's on."], ['lempi', 'It is.']]; // prettier-ignore
  }
  return [];
}
