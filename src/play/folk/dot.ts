// DOT BEAUDRY, 63, Marrow Lanes. Her father was Joseph Beaudry, the trapper of 1958; her mother's people fished that river before there was a town.
// What she says about it, once, on Saturday evening in front of everybody: the coffee was still warm because she had just made it.
//
// poster.lanes   she has said where Toby goes
import { denim } from '../../actors/cast';
import { met } from '../state';
import { thing } from '../../story/kit';
import { LIGHTS, neighbours, type Ctx } from './who';
import { cloth, hold, poster, remembers, says, wear, type Lines } from './kit-a';
import { lanes } from './cloth-a';
import * as T from './things-a';
/** `saturday-league`: what she says when she stands up */
export const LEAGUE = { who: 'dot', text: 'The paper said the coffee was still warm. I know it was. I made it.' };
export const DOT: Lines = {
  mon: [
    [
      ['dot', 'Lane seven drops one pin a night, all by itself.'],
      ['toby?', "There's six lanes."],
      ['dot', 'I know how many there are.'],
    ],
    '~One pin. Around ten.',
  ],
  wed: ["Nobody's bowled since Tuesday. I still oil them.", '~I still oil them.'],
  fri: {
    wren: [
      [
        ['dot', "Three rings for a quarter. Don't aim. They know when you aim."],
        ['me', 'What do I do instead?'],
        ['dot', 'Think about supper.'],
      ],
      "~You're aiming.",
    ],
    vic: ["Three rings for a quarter. That's what it's about.", '~Three for a quarter.'],
    any: ["Don't aim. They know when you aim.", "~You're aiming."],
  },
  sat: ["What size are you? It's everybody tonight. Tell your dad.", '~Everybody says small.'],
  satdusk: [LEAGUE.text, '~Two sugars.'],
  week: ["Lane seven's stopped. I stayed up for it and everything.", '~Not one pin.'],
};
neighbours({
  id: 'dot',
  name: 'Dot Beaudry',
  who: 'from the lanes',
  job: 'Marrow Lanes, all six.',
  look: {
    name: 'Dot Beaudry',
    age: 63,
    h: 1.57,
    lod: 0.75,
    skin: '#b98a66',
    blush: '#a8684c',
    eye: '#3a2a1e',
    brow: '#4a4038',
    lips: '#a84a44',
    build: 1.16,
    belly: 0.02,
    hip: 1.06,
    fem: 0.8,
    nose: 1.12,
    jaw: 1.06,
    seed: 6307,
    hair: { s: 'afro', c: '#8a827a', c2: '#c8c2b8' },
    top: {
      p: lanes('#8a2f3a', '#e0a83a', 'Dot', 'MARROW LANES'),
      sp: lanes('#8a2f3a', '#e0a83a', '', ''),
      fit: 0.9,
      sleeve: 0.46,
      collar: 'shirt',
      collarC: '#e0a83a',
      hem: -0.09,
    },
    pants: { p: denim('#3a4458'), fit: 0.45 },
    shoes: { c: '#8a2f3a', sole: '#e0a83a', t: 'shoe' },
  },
  c: '#e0a890',
  p: 0.82,
  light: 'lanes',
  days: {
    mon: { at: 'lanes.door', or: [-20.3, -4.9], yaw: Math.PI, do: 'wipe' },
    wed: { at: 'lanes.door', or: [-20.3, -4.9], yaw: Math.PI, do: 'wipe' },
    fri: { at: 'rings.keep', or: [-14, -15.9], yaw: 0, do: 'stand' },
    sat: { at: [-19.2, -6.2], yaw: Math.PI, do: 'stand' },
    satdusk: { at: 'lanes.dot', or: [-20.3, -4.9], do: 'write' },
    week: { at: 'rings.keep', or: [-14, -15.9], yaw: 0, do: 'stand' },
  },
  /* three rings on her arm that are not for sale, and a pencil in her curls */
  dress({ s, a, day }) {
    const J = a.B.J;
    if (day === 'fri' || day === 'week')
      wear(s, a, 'loL', 'rings', (b) => {
        for (let i = 0; i < 3; i++) {
          const y = J.haL.y + 0.05 + i * 0.026,
            r = 0.066;
          b.use(T.M.paint(), ['#e0a83a', '#c23a2a', '#3a7a8a'][i]);
          b.push()
            .t(J.haL.x + 0.004 * i, y, 0.02)
            .rx(0.24 - 0.1 * i)
            .rz(0.12 * (i - 1));
          b.tube(
            Array.from({ length: 21 }, (_, k) => [Math.sin((k / 20) * Math.PI * 2) * r, 0, Math.cos((k / 20) * Math.PI * 2) * r]),
            0.0062,
            6,
          );
          b.pop();
        }
      });
    const at = cloth(a);
    wear(s, a, 'chest', 'pencils', (b) => {
      const p = at(at.chest - 0.02, 0.56, 0.004);
      for (const [i, c] of ['#d8b43a', '#c23a2a'].entries()) {
        b.push()
          .t(p[0] + i * 0.011, p[1], p[2] - i * 0.004)
          .rz(-0.1 + i * 0.12);
        b.use(T.M.paint(), c).cyl(0, 0, 0, 0.0034, 0.0034, 0.05, 6);
        b.col('#e8a0a0').cyl(0, 0.05, 0, 0.0036, 0.0036, 0.009, 6);
        b.pop();
      }
    });
    if (day === 'sat') hold(a, 'R', T.shoes, { rx: 0.2, y: -0.06 });
  },
  here({ s, day, a }) {
    /* half the balls are out for a wash. It is that kind of afternoon */
    if (day === 'mon' && !s.w.marks['lanes.till']) {
      const f = a.yaw + 0.05;
      s.w.obj.dots ??= thing(s.w, [a.pos.x + Math.sin(f) * 0.62, a.pos.y, a.pos.z + Math.cos(f) * 0.62], T.balls, a.yaw);
      s.w.phys.box(a.pos.x + Math.sin(f) * 0.62, a.pos.z + Math.cos(f) * 0.62, 0.95, 0.4, 0, 0.9);
    }
  },
  talk: (c: Ctx) => {
    const l = says(DOT)(c);
    if (c.day !== 'wed') return l;
    return { ...l, talks: poster(c, 'lanes', ['dot', 'At the shoe counter. They all stand there in their socks.'], ['me', 'How many people is that?'], ['dot', 'In their socks? Everybody.', { after: 0.4 }]) }; // prettier-ignore
  },
});
/* her sentence about the coffee is for everybody, on Saturday evening. This is for whoever has the cup in their hand */
remembers(
  'dot',
  1958,
  ['dot', 'He never spilled a drop in his life. He always set it down first.'],
  ['dot', 'It was too strong. I was thirty-five and I still made it too strong.', { after: 0.7 }],
);
LIGHTS.dot = { order: 82, line: (n = met('dot')) => (n ? 'Marrow Lanes. All six. And seven.' : 'Marrow Lanes. All six.') };
