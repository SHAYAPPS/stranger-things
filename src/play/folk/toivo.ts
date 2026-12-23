// TOIVO RAUTIO, 61, the barber. His father cut hair on the other Main Street. What he will not say, and says on Tuesday by mistake: that he walks home
// past the lake every night, though he lives up the hill.
//
// poster.barber   he has said where Toby goes
// saw.toivo       he has told the Chief about his light
import { plain } from '../../actors/cast';
import { met } from '../state';
import { LIGHTS, neighbours, type Ctx } from './who';
import { cloth, headOf, poster, remembers, saw, says, wear, type Lines } from './kit-a';
import { tunic } from './cloth-a';
import * as T from './things-a';
export const TOIVO: Lines = {
  mon: [
    [
      ['toivo', "Sit. That isn't a haircut, that's weather."],
      ['toby?', "I'm growing it."],
      ['toivo', 'Into what?'],
    ],
    '~Any day but Monday. Mondays I sharpen.',
  ],
  tue: ["I haven't told anybody which way I walk. Go on, put it on the map.", '~The long way.'],
  wed: ["He's due for a trim. I told him Monday. I'll keep the chair.", "~I'll keep the chair."],
  fri: {
    wren: [
      [
        ['toivo', 'Two crowns. I only ever cut one girl with two crowns.'],
        ['me', 'Did she sit still?'],
        ['toivo', 'She did not. I took a piece off her ear.'],
        ['me', 'It grew back.'],
      ],
      "~I'd have known those crowns anywhere.",
    ],
    vic: ["It's about the walk home. I take the long way.", '~The long way.'],
    any: ["He's half a beat behind. He was half a beat behind in 1958.", '~Half a beat.'],
  },
  sat: ['On the house. You went a long way around for it.', '~Nine on Monday. Bring the head.'],
  satdusk: ["Sit where I can't see your hair, Chief. I'm off duty.", '~Off duty.'],
  week: ['I dreamed about that step. It was dry.', '~Bone dry.'],
};
neighbours({
  id: 'toivo',
  name: 'Toivo Rautio',
  who: 'the barber',
  job: 'The barber. Two chairs, one of them for talking.',
  look: {
    name: 'Toivo Rautio',
    age: 61,
    h: 1.77,
    lod: 0.7,
    skin: '#e2b496',
    blush: '#c87a64',
    eye: '#6f8a9a',
    brow: '#a8a49a',
    build: 0.98,
    belly: 0.015,
    nose: 1.12,
    jaw: 1.02,
    seed: 6121,
    hair: { s: 'side', c: '#c9c6be', c2: '#a8a59c' },
    stache: '#b4b0a6',
    top: { p: tunic('#f2f0ea', '#9aa8b0'), fit: 0.45, sleeve: 0.62, collar: 'roll', collarC: '#f2f0ea', hem: -0.16 },
    pants: { p: plain('#2c3036'), fit: 0.4 },
    shoes: { c: '#1c1816', t: 'shoe' },
  },
  c: '#d8dce0',
  p: 0.79,
  light: 'barber',
  days: {
    mon: { at: 'barber.work', or: [-5.4, 0.14, -5.2, Math.PI], do: 'sweep' },
    tue: { at: [-6.8, -12.2], yaw: 0.4 },
    wed: { at: 'barber.work', or: [-5.4, 0.14, -5.2, Math.PI], do: 'tinker' },
    fri: { at: [45.6, -15.2], yaw: 1.9, do: 'watch' },
    sat: { at: [-3.4, -6.3], yaw: Math.PI, do: 'stand' },
    satdusk: { at: 'lanes.seat9', do: 'sit' },
    week: { at: [45.6, -15.2], yaw: 1.9, do: 'watch' },
  },
  /* a comb behind the ear, and a striped towel over one shoulder that has been there since 1949 */
  dress({ s, a }) {
    const H = headOf(a);
    wear(s, a, 'head', 'comb', (b) => {
      b.use(T.M.paint(), '#1c1a1c');
      b.push()
        .t(-H.ear.x - 0.006, H.ear.y + 0.022, H.ear.z + 0.012)
        .rx(1.25)
        .rz(0.05);
      b.box(0, -0.075, 0, 0.0032, 0.15, 0.0075, { r: 0.001 });
      for (let i = 0; i < 15; i++) b.box(0, -0.071 + i * 0.0096, -0.0095, 0.0022, 0.003, 0.013);
      b.pop();
    });
    wear(s, a, 'chest', 'towel', (b) => T.towel(b, cloth(a), a.B.J.upL.y));
  },
  talk: (c: Ctx) => {
    const l = says(TOIVO)(c);
    if (c.day === 'tue')
      return {
        ...l,
        talks: saw(
          c,
          ['me', 'What did you see, Toivo?'],
          ['toivo', "My mother's light. Over the back step.", { after: 0.5 }],
          ['toivo', "Chief, that step's under the lake."],
          ['me', 'Where were you?'],
          ['toivo', 'On my way home.'],
          ['me', 'You live on the hill.', { after: 0.4 }],
          ['toivo', '...I take the long way.', { after: 0.7 }],
        ),
      };
    if (c.day === 'wed') return { ...l, talks: poster(c, 'barber', ['toivo', "On the mirror. Then there's two of him."], ['me', 'Thank you.'], ['toivo', 'Shiny side out. He\'ll want to see how he looks.']) }; // prettier-ignore
    return l;
  },
});
remembers('toivo', 1967, ['toivo', 'I cut his hair the day he left.'], ['toivo', "He said he'd come back for the other side.", { after: 0.7 }]);
LIGHTS.toivo = {
  order: 64,
  light: 'barber',
  line: (n = met('toivo')) =>
    n ? "The pole's on. So's the one over the back step. My mother's rule." : "The pole's lit. It's turning, too. I forget how you stop it.",
};
