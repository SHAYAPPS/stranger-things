// ONNI SALMELA, 69, The Hobby Horse. In 1971 he built the whole valley for the History Room, as it was before the water, and left one house off it. He
// tells people he forgot. What he will not say: whose it was, and that he could not remember which way the door went.
//
// onni.wren      somebody who ought to know has told him about the door
// poster.hobby   he has said where Toby goes
// `CARDS` is the errand on Monday (`three-dollars`): three hockey cards, one boy, no hurry.
import { flag, met, setFlag } from '../state';
import type { Line } from '../talk';
import { plain } from '../../actors/cast';
import { LIGHTS, neighbours, type Ctx } from './who';
import { asker, cloth, once, poster, remembers, says, wear, type Lines } from './kit-a';
import { vest } from './cloth-a';
import * as T from './things-a';
export const CARDS: Line[] = [
  ['onni', 'Three cards, one boy, no hurry. I close at five.'],
  ['toby', 'Can I see the back first?'],
  ['onni', "That's what the back is for."],
];
export const ONNI: Lines = {
  mon: ['He comes by every day at four. He knows the timetable better than I do.', '~I close at five.'],
  wed: ['I let it run at night now. It only goes around. But it goes.', '~It only goes around.'],
  fri: {
    vic: ["They all get across. I go around with a net in the morning. Don't put that on.", "~Don't put that on."],
    any: ['Push it off gently. It wants to go. They all want to go.', '~Gently.'],
  },
  sat: ["The train's been slow all week. Go see if it's better.", "~It's been asking for you."],
  satdusk: ['I sit behind the tall ones. That way nobody asks me to bowl.', '~Shh.'],
  week: ['They all got across. I was out at five with the net.', '~Every one.'],
};
/** a train with six wagons, all the way round, in his own colours: wool that was left over from other people's sweaters */
const train = vest(
  '#7a2f2a',
  (j, i) => {
    const r = ((j % 10) + 10) % 10,
      q = ((i % 8) + 8) % 8;
    if (r === 8) return '#e8dcc0';
    if (r === 6) return q === 1 || q === 2 || q === 5 || q === 6 ? '#1f1a1c' : null;
    if (r === 5) return q < 7 ? '#d8a83a' : null;
    if (r === 4) return q < 7 && q % 2 ? '#e8dcc0' : q < 7 ? '#d8a83a' : null;
    if (r === 1) return i % 4 === j % 4 ? '#5f8a7a' : null;
    return null;
  },
  { shirt: '#dfe6e8', tie: '#2f4a5a', edge: '#4a1c1a' },
);
neighbours({
  id: 'onni',
  name: 'Onni Salmela',
  who: 'the hobby shop',
  job: 'The Hobby Horse. Has tried every toy in the shop, and written down how it went.',
  look: {
    name: 'Onni Salmela',
    age: 69,
    h: 1.72,
    lod: 0.75,
    skin: '#e6b598',
    blush: '#d07a62',
    eye: '#5f7f96',
    brow: '#e4e0d6',
    browT: 1.35,
    build: 1.16,
    belly: 0.042,
    sh: 0.94,
    nose: 1.24,
    seed: 6931,
    hair: { s: 'bald', c: '#eceae2' },
    beard: '#eceae2',
    glasses: { c: '#c8a85a', round: true },
    top: { p: train, sp: plain('#dfe6e8', 0.12), fit: 0.4, collar: 'shirt', collarC: '#dfe6e8', hem: 0.0 },
    pants: { p: plain('#5a4c38', 0.18), fit: 0.6 },
    shoes: { c: '#6a4a2c', sole: '#2a2018', t: 'shoe' },
  },
  c: '#a8c0d0',
  p: 0.65,
  pace: 0.85,
  light: 'hobby',
  days: {
    mon: { at: 'hobby.counter', or: [13.0, -5.0], yaw: Math.PI, do: 'tinker' },
    wed: { at: 'hobby.counter', or: [13.0, -5.0], yaw: Math.PI, do: 'tinker' },
    fri: { at: 'boats.keep', or: [30.5, -8.2], yaw: Math.PI, do: 'watch' },
    sat: { at: [13.6, -6.1], yaw: Math.PI, do: 'stand' },
    satdusk: { at: 'lanes.seat18', do: 'sit' },
    week: { at: 'boats.keep', or: [30.5, -8.2], yaw: Math.PI, do: 'stand' },
  },
  /* a conductor's whistle, for the train */
  dress({ s, a }) {
    const at = cloth(a);
    wear(s, a, 'chest', 'whistle', (b) => {
      const p = at(at.chest - 0.035, -0.5, 0.004),
        q = at(at.chest + 0.055, -0.34, 0.003);
      b.use(T.M.tin(), '#c8c8c0');
      b.tube([q, [(p[0] + q[0]) / 2 - 0.012, (p[1] + q[1]) / 2 - 0.014, (p[2] + q[2]) / 2 + 0.004], p], 0.0014, 4);
      b.push()
        .t(p[0], p[1] - 0.012, p[2] + 0.004)
        .ry(-0.5);
      b.box(0, 0, 0, 0.034, 0.011, 0.011, { r: 0.003 });
      b.push()
        .t(-0.012, 0.004, 0)
        .rx(Math.PI / 2);
      b.cyl(0, -0.0062, 0, 0.0095, 0.0095, 0.0125, 14);
      b.pop();
      b.pop();
    });
  },
  talk: (c: Ctx) => {
    const l = says(ONNI)(c),
      me = asker(c);
    if (c.day === 'wed')
      return { ...l, talks: poster(c, 'hobby', ['onni', "By the train. That's where he stands."], ['me', 'Next to the tunnel?'], ['onni', 'A little to the left. So he can see it come out.', { after: 0.5 }]) }; // prettier-ignore
    if (c.day === 'fri' && me === 'wren')
      return {
        talks: once(c, 'onni.wren', async (t) => {
          await t.say(
            ['onni', 'I left one house off the model. I tell people I forgot.'],
            ['me', 'Which one?'],
            ['onni', "The sexton's. I could never remember which way the door went.", { after: 0.4 }],
          );
          await t.hold('me', 0.9);
          await t.say(
            ['me', 'It faces the swing. It sticks, and you have to lift it.', { after: 0.6 }],
            ['onni', '...You have to lift it.', { after: 1 }],
          );
          setFlag('onni.wren');
        }),
        after: 'It faces the swing. Of course it does.',
        again: 'You have to lift it.',
      };
    if (c.day === 'week' && flag('onni.wren'))
      return { after: 'Somebody told me where the door went. She was eleven.', again: 'You have to lift it.' };
    return l;
  },
});
remembers('onni', 1952, ['me', 'It was the surveyor\'s. It measures two inches out.'], ['onni', "My model's two inches out too. I thought it was me.", { after: 0.7 }]); // prettier-ignore
LIGHTS.onni = {
  order: 74,
  line: (n = met('onni')) =>
    flag('onni.wren')
      ? "I've lit the model. All the houses. I put the last one in tonight."
      : n
        ? "The Hobby Horse. I've lit the model. All but one. That one's dark."
        : "The Hobby Horse. I've lit the model. It's a small town, but it's lit.",
};
