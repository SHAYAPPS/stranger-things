// REINO AHO, 59, the mail, in shorts until the first snow. Cousin of the two sisters. He knows who writes to whom and never says a word about it, and
// then he says one.
import { plain } from '../../actors/cast';
import { fav } from '../state';
import { neighbours, type Ctx } from './who';
import { overheard, remembers, said, type Lines } from './telling';
import { give, letters, looks, satchel, wear } from './carried';
export const REINO: Lines = {
  mon: ['Those two send each other postcards. Same house. Same box.', '~Same box.'],
  wed: ["One in every box. I'm not supposed to. I did the Navy's twice.", '~Twice.'],
  fri: {
    wren: [
      [
        ['reino', "You look like you're waiting on a letter."],
        ['me', "I've sent thirty-five."],
        ['reino', "And not one back? ...Who's your mailman?"],
      ],
      '~Thirty-five. Huh.',
    ],
    any: ["It's a holiday. I still go round. Just without the bag.", '~Just looking at the boxes.'],
  },
  sat: ["Thirty-five letters, no stamps. I can't see them. I'm at lunch.", "~I'm at lunch."],
  week: ['No postcards all week. They just shout.', '~You can hear it from the road.'],
};
neighbours({
  id: 'reino',
  name: 'Reino Aho',
  job: 'The mail, in shorts.',
  c: '#a8c0e0',
  p: 0.67,
  who: 'the mailman',
  pace: 1.1,
  look: looks({
    name: 'Reino Aho',
    h: 1.76,
    age: 59,
    fem: 0,
    build: 0.96,
    sh: 0.98,
    skin: '#e4b494',
    blush: '#cc7258',
    eye: '#6d8aa0',
    brow: '#b0a48c',
    browT: 1.2,
    nose: 1.18,
    jaw: 0.94,
    lips: '#ac6a58',
    hair: { s: 'crop', c: '#b8ae9c', c2: '#a0967e' },
    hat: { s: 'cap', c: '#4a6484', c2: '#3a5070' },
    top: { p: plain('#dfe4e8', 0.1), fit: 0.4, collar: 'shirt', collarC: '#dfe4e8' },
    jacket: { p: plain('#6f8aa8'), sp: plain('#6f8aa8'), fit: 0.7, open: 0.36, collar: 'flat', collarC: '#5a7490', hem: 0.0, edge: '#3a5070' },
    pants: { p: plain('#4a5a70'), fit: 0.9, len: 0.44 },
    shoes: { c: '#4a3424', t: 'boot' },
    lod: 0.6,
    seed: 5915,
    /* the sisters' nose, and thirty winters of other people's front steps */
    face: {
      jaw: 0.98,
      chin: 0.3,
      cheek: 0.3,
      bone: 0.5,
      ridge: 0.7,
      nose: 1.1,
      noseW: 1.02,
      noseL: 0.25,
      tip: 0.1,
      bridge: 0.35,
      bump: 0,
      hood: 0.16,
      bag: 0.4,
      tired: 0.05,
      mouth: 1.14,
      upLip: 0.5,
      loLip: 0.75,
      ear: 1.2,
      earOut: 0.7,
      browT: 1.1,
      lines: 0.7,
      stubble: 0.25,
      ruddy: 1,
      mole: null,
    },
    rest: { bo: 0.1, up: 0.16, low: 0.2 },
    manner: { hands: 0.6, head: 1, side: 'L', habit: ['warm', 'heels'], stance: 'loose' },
  }),
  days: {
    mon: { at: [18.8, -6.1], do: 'stand', path: [[18.8, -6.1], [-24, -6.1], [-46, -6.1]], stop: 3.5 }, // prettier-ignore
    wed: { at: [17.6, -6.3], do: 'stand', path: [[17.6, -6.3], [-24, -6.1]], stop: 3.5 }, // prettier-ignore
    fri: { at: [-22.6, -9.0], yaw: 1.9, do: 'stand' },
    sat: { at: [27.0, -6.2], yaw: 2.9, do: 'eat' },
    week: { at: [-22.6, -9.0], yaw: 1.9, do: 'stand' },
  },
  dress: ({ a, day }) => {
    if (day === 'fri' || day === 'week') return;
    if (day === 'sat') a.busy('eat:pasty');
    wear(a, 'chest', 'bag', satchel(a.look.h, { c: '#7a5230', flap: '#5a3a20', w: 0.36, hh: 0.27, d: 0.12, fill: '#efe9da' }));
    if (day !== 'sat') give(a, 'R', letters(), { up: 1.6, carry: 'lantern' });
  },
  here: (c) => {
    if (c.day === 'sat') overheard(c, 'narrow', [['reino', "That's the closest I've seen you two since '51."], ['lempi', "It's a narrow sidewalk."]], { r: 5, far: 8 }); // prettier-ignore
  },
  talk: (c: Ctx) => {
    /* the sisters only shout if somebody has got them talking */
    if (c.day === 'week' && fav('aho') < 2) return { after: 'Five postcards since Monday. Same house. Same box.', again: 'Same box.' };
    return said(REINO, c);
  },
});
remembers('reino', 1970, ['reino', 'She asked me where the road was.'], ['reino', "I said, lady, you're standing on it.", { after: 1.1 }]);
