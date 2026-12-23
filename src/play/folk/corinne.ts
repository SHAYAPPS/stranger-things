// CORINNE GAGNON, 29, Sound Barn. She can tell you what is wrong with every record in the store. What she will not say: that the cassette in the local
// bin with no name on it is hers, that it is a waltz, and that it is an accordion.
//
// poster.soundbarn   she has said where Toby goes, and June has a crate
// `TAPE` is the errand on Monday (`three-dollars`): one blank cassette, ninety minutes.
import { denim } from '../../actors/cast';
import { met } from '../state';
import type { Line } from '../talk';
import { LIGHTS, neighbours, type Ctx } from './who';
import { cloth, poster, remembers, says, wear, type Lines } from './kit-a';
import { zigzag } from './cloth-a';
import * as T from './things-a';
export const TAPE: Line[] = [
  ['corinne', 'Four hundred tapes with music on, and she wants the quiet one.'],
  ['june', "It won't be quiet when I'm done."],
  ['corinne', "Good. Blank ones don't get many visitors."],
];
export const CORINNE: Lines = {
  mon: ["If there's an accordion on it, it's in the back. With the shame.", '~In the back.'],
  wed: ["The Steam Room Six canceled. Out of respect. I didn't know they had any.", '~Not a note since Tuesday.'],
  fri: {
    wren: [
      [
        ['corinne', "What's that you're humming?"],
        ['me', 'The last one. They always end on it.'],
        ['corinne', "That waltz isn't in any of my bins. I've looked."],
      ],
      '~Hum it again. Slower.',
    ],
    vic: ["It's about... Do you take tapes? No reason.", '~No reason at all.'],
    any: ['This is as far from the accordion as you can get. I measured.', '~I can still hear it.'],
  },
  sat: ["There's a tape in the local bin with no name on it. It isn't mine.", "~It isn't mine."],
  week: ['She played it. At two in the morning. Somebody called in to ask who it was.', '~I was pretending to be asleep.'],
};
neighbours({
  id: 'corinne',
  name: 'Corinne Gagnon',
  who: 'from Sound Barn',
  job: 'Sound Barn. Hates accordions, out loud.',
  look: {
    name: 'Corinne Gagnon',
    age: 29,
    h: 1.64,
    lod: 0.7,
    skin: '#e8bf9f',
    blush: '#d88a78',
    eye: '#4a6a5a',
    brow: '#6a3a22',
    lips: '#c0504a',
    build: 0.94,
    fem: 0.85,
    seed: 2917,
    hair: { s: 'crop', c: '#c8562a', c2: '#e88a3a' },
    top: {
      p: zigzag('#2f6f78', '#f0c84a', '#e85a4a', '#f4ead0'),
      sp: zigzag('#2f6f78', '#f0c84a', '#e85a4a'),
      fit: 1.6,
      collar: 'crew',
      collarC: '#2f6f78',
      hem: -0.13,
      sleeve: 0.86,
      flare: 0.012,
    },
    pants: { p: denim('#2f3f5c'), fit: 0.14 },
    shoes: { c: '#e85a4a', sole: '#f4ead0', t: 'sneaker' },
    phones: 'neck',
  },
  c: '#8fd0c8',
  p: 1.12,
  pace: 1.2,
  light: 'soundbarn',
  days: {
    mon: { at: 'soundbarn.counter', or: [-35.4, -5.0], yaw: Math.PI, do: 'read' },
    wed: { at: 'soundbarn.counter', or: [-35.4, -5.0], yaw: Math.PI, do: 'write' },
    fri: { at: [-51.0, -9.6], yaw: 1.3, do: 'lean' },
    sat: { at: [-36.4, -6.2], yaw: Math.PI, do: 'watch' },
    week: { at: [-51.0, -9.6], yaw: 1.3, do: 'lean' },
  },
  /* badges. Each of them is for a band that has broken up */
  dress({ s, a }) {
    const at = cloth(a);
    wear(s, a, 'chest', 'badges', (b) => {
      for (const [i, [q, dy, c, k]] of (
        [
          [0.42, 0.012, '#f4ead0', '#c23a2a'],
          [0.62, -0.012, '#c23a2a', '#f0c84a'],
          [0.46, -0.034, '#1c1a1c', '#8fd0c8'],
        ] as [number, number, string, string][]
      ).entries()) {
        const p = at(at.chest + dy, q, 0.002);
        b.push()
          .t(p[0], p[1], p[2])
          .ry(q)
          .rx(Math.PI / 2 - 0.12);
        b.use(T.M.gloss(), c).cyl(0, 0, 0, 0.0125 - 0.001 * i, 0.0115 - 0.001 * i, 0.004, 16);
        b.col(k).cyl(0, 0.0036, 0, 0.0062, 0.0062, 0.001, i === 1 ? 3 : 14);
        b.pop();
      }
    });
  },
  talk: (c: Ctx) => {
    const l = says(CORINNE)(c);
    if (c.day !== 'wed') return l;
    return {
      ...l,
      talks: poster(
        c,
        'soundbarn',
        ['corinne', "In the window. Nobody's dying to...", { after: 0.2 }],
        ['corinne', 'Sorry. In the window.', { e: 'sad', after: 0.5 }],
        ['me', 'Can I have a crate?'],
        ['corinne', "Take that one. It's only polka.", { g: 'point' }],
      ),
    };
  },
});
remembers(
  'corinne',
  1979,
  ['corinne', "He sat on Grandma's porch for a week. He wouldn't come to any of us."],
  ['corinne', 'Then your mom sat down next to him.', { after: 0.6 }],
  ['june', 'We thought Mom *named* him.'],
);
LIGHTS.corinne = {
  order: 70,
  line: (n = met('corinne')) =>
    n
      ? "Everything I've got with a little red light on it. ...Did you get a tape?"
      : 'Sound Barn. The sign, the window, the little light on the amplifier.',
};
