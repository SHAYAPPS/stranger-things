// MRS. KIVELA, Hilda, 79, minds the History Room and grows one pumpkin a year. What she will not say: what she really feeds it.
// Her son Arvo has the hardware store (arvo.ts). On Thursday she dusts a girl who stands very still among the wax people, and says nothing about that either.
//
// pie.kivela   Toby has his pie from her (Saturday)
import type { Dir } from '../../story/director';
import { CAST, plain } from '../../actors/cast';
import { met } from '../state';
import type { Line } from '../talk';
import { thing } from '../../story/kit';
import { LIGHTS, neighbours, TOWN, type Ctx } from './who';
import { asker, baked, cloth, gives, once, remembers, says, wear, type Lines } from './kit-a';
import { cardigan, flowers } from './cloth-a';
import * as T from './things-a';
export const HILDA: Lines = {
  mon: ["That isn't for sale. That's Friday.", "~You're breathing on it."],
  wed: ["It's put on four pounds since Monday. So have I.", '~Four pounds.'],
  fri: {
    wren: [
      [
        ['kivela', 'They let you out for the evening.'],
        ['me', '...Yes. Only till ten.'],
        ['kivela', 'Quite right. You needed airing out.'],
      ],
      "~I'll do your sleeves on Monday.",
    ],
    vic: ["It's about weight, dear. Ask the mayor.", '~Two hundred and thirty.'],
    any: ["Don't lean on the scale. I know that trick.", '~I can see your elbow.'],
  },
  sat: ['Eat the edge first. The edge is butter.', '~Butter.'],
  satdusk: ["I've got my good ears in. They can still speak up.", '~Speak up.'],
  week: ['Two hundred and thirty. The mayor came second.', '~Second.'],
};
/** Thursday, in the History Room, while she dusts */
export const THURSDAY: Line[] = [
  ['kivela', "I told the paper fish heads. It wasn't fish heads."],
  ['kivela', 'Mr. Salmela made the model. He left one house off. He says he forgot.'],
];
/** what is under the blanket: 230 pounds by Friday */
const pumpkin = (s: Dir, at: number[], yaw = 0) =>
  (s.w.obj.hildas ??= (() => {
    const o = thing(s.w, at, T.blanketed, yaw);
    s.w.phys.cyl(at[0], at[2], 0.46, at[1], at[1] + 0.7);
    return o;
  })());
neighbours({
  id: 'kivela',
  name: 'Mrs. Kivela',
  who: 'with the pumpkin',
  job: 'Minds the History Room and one pumpkin.',
  look: {
    name: 'Hilda Kivela',
    age: 79,
    h: 1.48,
    lod: 0.7,
    skin: '#ecc8b2',
    blush: '#d08a7a',
    eye: '#6a8a96',
    brow: '#d8d4ca',
    build: 0.98,
    belly: 0.012,
    sh: 0.9,
    fem: 0.75,
    nose: 1.12,
    jaw: 0.92,
    lips: '#b8605a',
    seed: 7913,
    hair: { s: 'bun', c: '#eceae4', c2: '#d8d5cc' },
    glasses: { c: '#8a5a3a', round: false },
    top: { p: flowers('#33405a', '#d8a8a0', '#e4d8b8', '#8fa88a'), fit: 0.35, collar: 'crew', collarC: '#e8e0cc', hem: -0.05 },
    jacket: {
      p: cardigan('#6e5a3c', '#54432c'),
      sp: cardigan('#6e5a3c', '#54432c'),
      fit: 1.25,
      open: 0.44,
      collar: 'none',
      hem: -0.22,
      edge: '#54432c',
    },
    skirt: { p: flowers('#33405a', '#d8a8a0', '#e4d8b8', '#8fa88a'), len: 0.27, flare: 0.05 },
    pants: { p: plain('#b8a890', 0.1), fit: 0.05 },
    socks: '#b8a890',
    shoes: { c: '#4a3428', t: 'shoe' },
  },
  c: '#d8c8d8',
  p: 0.86,
  pace: 0.85,
  light: 'hardware',
  days: {
    mon: { at: 'hardware.seat1', or: [-47.4, -18.6], do: 'watch', sits: true },
    wed: { at: 'hardware.seat1', or: [-47.4, -18.6], do: 'knit', sits: true },
    fri: { at: [63.4, -18.3], yaw: 0.35, do: 'watch' },
    sat: { at: [-41.8, -17.6], yaw: 0.2, do: 'stand' },
    satdusk: { at: 'lanes.seat16', do: 'knit', sits: true },
    week: { at: 'scales.keep', or: [66.2, -18.3], yaw: 0, do: 'watch' },
  },
  /* the other glasses, the ones for looking at people, on a chain */
  dress({ s, a, day }) {
    const at = cloth(a),
      y = at.chest;
    wear(s, a, 'chest', 'chain', (b) => {
      b.use(T.M.brass(), '#d8b45c');
      const n = 18,
        l = Array.from({ length: n + 1 }, (_, i) => {
          const q = (i / n) * 2 - 1,
            h = y + 0.075 - 0.155 * (1 - q * q) ** 0.6;
          return at(h, q * 0.62, 0.006);
        });
      b.tube(l, 0.0014, 4);
      const [x, yy, z] = l[n / 2];
      b.use(T.M.paint(), '#a83a4a');
      for (const k of [1, -1])
        b.tube(
          Array.from({ length: 15 }, (_, i) => {
            const q = (i / 14) * Math.PI * 2;
            return [x + k * 0.021 + Math.sin(q) * 0.017, yy - 0.014 + Math.cos(q) * 0.0125 + (Math.sin(q) * k > 0.6 ? 0.004 : 0), z + 0.004];
          }),
          0.0022,
          5,
        );
      b.box(x, yy - 0.0125, z + 0.004, 0.009, 0.003, 0.003);
    });
  },
  here(c) {
    const { s, day, a } = c;
    baked(c, (b) => T.pie(b, 'pumpkin'));
    /* it is brought in from the cold in the week, and sat with. In the shop there is a chair next to it already */
    if ((day === 'mon' || day === 'wed') && !s.w.obj.hardware?.obj?.pumpkin) {
      const f = a.yaw + 1.1;
      pumpkin(s, [a.pos.x + Math.sin(f) * 0.95, a.pos.y, a.pos.z + Math.cos(f) * 0.95], a.yaw);
      s.w.obj.hildaChair ??= thing(s.w, [a.pos.x, a.pos.y, a.pos.z], (b) => T.chair(b), a.yaw);
    }
  },
  talk: (c: Ctx) => {
    const l = says(HILDA)(c);
    if (c.day === 'sat' && asker(c) === 'toby')
      return {
        ...l,
        talks: once(c, 'pie.kivela', async (t) => {
          await t.say(
            ['kivela', 'You look like you could carry one more.', { g: 'offer' }],
            ['me', 'What kind is it?'],
            ['kivela', "It's pumpkin. What else would it be?", { after: 0.5 }],
          );
          gives(c);
        }),
      };
    return l;
  },
});
/* whoever needs her in a room of their own (Thursday, among the wax people) gets the same woman */
CAST.kivela = TOWN.kivela.look;
remembers('kivela', 1968, ['kivela', 'It was very close.', { after: 0.9 }], ['kivela', "It wasn't close. I leaned on the scale.", { after: 0.6 }]);
LIGHTS.kivela = {
  order: 66,
  light: 'hardware',
  line: (n = met('kivela')) =>
    n ? 'I let Arvo put a candle in it. It took him till midnight to find the middle.' : "Kivela's. Upstairs. Both of us.",
};
