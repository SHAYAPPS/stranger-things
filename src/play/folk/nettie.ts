// NETTIE PASCOE, 55, Pine Star Food & Dime. Her gran came from Cornwall and had words that nobody in Marrow has any more. She lets everybody have
// their change wrong, in their favor, and will not have it mentioned.
//
// pie.nettie      true
// poster.phone    true   Toby's face is over the dial in the telephone booth: she said so
import type * as THREE from 'three';
import { V } from '../../core/util';
import { plain } from '../../actors/cast';
import type { Painter } from '../../actors/character';
import { flag, setFlag } from '../state';
import { neighbours, type Ctx } from './who';
import { asker, goesUp, overheard, remembers, said, steps, type Lines, type Telling } from './telling';
import { boxedPie, carryFlat, looks, tag, takes, wear } from './carried';
export const NETTIE: Lines = {
  mon: ["I don't count bottles. Tell me what you're short.", '~Near enough, my lovely.'],
  wed: ['~Right over the dial.'],
  fri: {
    wren: [
      [
        ['nettie', 'Mind the cord there, my lovely.'],
        ['me', "You needn't worry."],
        ['nettie', "...My gran said 'needn't.' Go on, say it again."],
      ],
      "~Just the once. 'Needn't.'",
    ],
    any: ['Two hundred extension cords. I sold every one of them on *credit*.', '~On credit.'],
  },
  sat: ["There's a coupon on the side.", '~Keep the coupon.'],
  week: {
    wren: ["Thread's in the back. One needn't and it's yours.", '~Go on, then.'],
    any: ["She came in for thread. I got three needn'ts.", '~Three.'],
  },
};
const boxed = async (t: Telling) => {
  await t.lines(['nettie', 'The others are homemade.'], ['nettie', "Mine's got a picture on the box."]);
  takes(t, boxedPie());
  await t.lines(['me', 'I like that you can see what you get.'], ['nettie', "That's what I said. That's what I *said* to them.", { after: 0.4 }]);
  setFlag('pie.nettie');
};
const smock: Painter = (g, w, h, r) => {
  plain('#6f8fb0', 0.14)(g, w, h, r);
  g.fillStyle = '#e8e2d2';
  g.fillRect(w * 0.488, 0, w * 0.024, h);
  g.fillStyle = '#4f6f90';
  for (const x of [0.24, 0.64]) g.fillRect(w * x, h * 0.62, w * 0.13, h * 0.17);
  g.fillStyle = '#e8e2d2';
  for (const x of [0.24, 0.64]) g.fillRect(w * x, h * 0.62, w * 0.13, h * 0.02);
};
/** over the dial, in the telephone booth on Main Street */
const dial = (w: Ctx['s']['w']) => w.obj.phonemain && { p: (w.obj.phonemain as THREE.Vector3).clone().add(V(0, 0.48, -0.1)), yaw: 0 };
neighbours({
  id: 'nettie',
  name: 'Nettie Pascoe',
  job: 'Pine Star Food & Dime. Gets the change wrong on purpose.',
  c: '#b8c8e0',
  p: 0.94,
  who: 'from Pine Star',
  pace: 1.15,
  light: 'pinestar',
  look: looks({
    name: 'Nettie Pascoe',
    h: 1.61,
    age: 55,
    fem: 0.9,
    build: 1.12,
    hip: 1.08,
    belly: 0.03,
    skin: '#efc6b0',
    blush: '#dc8472',
    eye: '#6a86a0',
    brow: '#8a6a4a',
    nose: 0.96,
    jaw: 1.04,
    lips: '#c4504c',
    hair: { s: 'mop', c: '#a88a62', c2: '#c4a880' },
    glasses: { c: '#b04a5a' },
    top: { p: smock, sp: plain('#6f8fb0', 0.14), fit: 0.8, collar: 'shirt', collarC: '#e8e2d2', hem: -0.16, sleeve: 0.72 },
    pants: { p: plain('#4a5060'), fit: 0.5 },
    shoes: { c: '#e4ded0', sole: '#b8b0a0', t: 'sneaker' },
    lod: 0.6,
    seed: 5514,
    /* small, quick, interested in everything */
    face: {
      jaw: 0.98,
      chin: 0.15,
      cheek: 0.7,
      bone: 0.1,
      ridge: 0.25,
      nose: 0.92,
      noseW: 0.9,
      noseL: -0.1,
      tip: 0.9,
      bridge: 0.2,
      bump: 0,
      eyeR: 1.1,
      hood: 0.04,
      bag: 0.35,
      tired: 0.1,
      mouth: 1.2,
      upLip: 0.8,
      loLip: 0.9,
      browT: 0.7,
      browY: 0.016,
      browL: 1.1,
      lines: 0.35,
      liner: 0.3,
      ruddy: 0.45,
      mole: null,
    },
    rest: { bi: 0.2, bo: 0.35, up: 0.2, lid: -0.08 },
    manner: { hands: 1, head: 1.3, side: 'both', habit: ['glasses', 'tap', 'pat'], stance: 'hip' },
  }),
  days: {
    mon: { at: 'pinestar.door', or: [44.9, -18.6], yaw: 0.5, do: 'talk' },
    wed: { at: 'pinestar.door', or: [44.9, -18.6], yaw: 0, do: 'stand' },
    fri: { at: [19.6, -8.4], yaw: 2.6, do: 'tinker' },
    sat: { at: [43.2, -17.2], yaw: 0.2, do: 'stand' },
    week: { at: [19.6, -8.4], yaw: 2.6, do: 'tinker' },
  },
  dress: ({ s, a, day }) => {
    wear(a, 'chest', 'tag', tag(a.look.h, 'Nettie'));
    if (day === 'sat' && !flag('pie.nettie')) carryFlat(s, a, boxedPie());
  },
  here: (c) => {
    if (c.day === 'fri') overheard(c, 'this cord', [['marcus', 'What else is on this cord?'], ['nettie', 'The donuts.'], ['marcus', '...What *else?*'], ['nettie', 'I only sell them, my lovely.']], { r: 6, far: 10 }); // prettier-ignore
  },
  talk: (c: Ctx) => {
    const l = said(NETTIE, c);
    if (c.day === 'wed')
      return { ...l, talks: goesUp(c, 'phone', [['nettie', 'On the pay phone. Then nobody can say they were on their way to one.']], { at: dial, look: false }) }; // prettier-ignore
    return c.day === 'sat' && asker(c) === 'toby' && !flag('pie.nettie') ? { ...l, talks: steps(c, ['nettie pie', true, boxed]) } : l;
  },
});
/* she was on the switchboard then */
remembers(
  'nettie',
  1955,
  ['nettie', "He rang in from the top of the pole. 'It's live, Nettie.'"],
  ['nettie', "'They're asking for me by *name*.'", { after: 1 }],
);
