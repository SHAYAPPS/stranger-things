// ROSE TERVO, 66, flowers. Her sleeves are wet from September to Christmas. She sells one wreath every October, for cash, without a card, and will not
// say to whom. (It is Dr. Vale.) On Wednesday she has begun to make something that nobody has ordered.
//
// rose.flower   true   the one that is left over every year is in Wren's buttonhole
// rose.toby     true   and what she had begun on is in Toby's
import { plain } from '../../actors/cast';
import type { Painter } from '../../actors/character';
import { flag, setFlag } from '../state';
import { neighbours, type Ctx } from './who';
import { asker, goesUp, remembers, said, steps, type Lines, type Telling } from './telling';
import { bucket, buttonhole, give, looks, wear } from './carried';
export const ROSE: Lines = {
  mon: ['Mums last. Nobody asks them for more than that.', "~They'll last."],
  wed: ["One wreath, every October. Cash, no card. That's thirty-five.", '~By the door.'],
  fri: {
    wren: ["It'll last if you keep it wet. ...Look at you. You'll have no trouble.", '~It suits you.'],
    vic: [[['me', "And you, Rose? What's it about?"], ['rose', "It's the one night nobody asks who the flowers are for."]], "I'm shut, hon.", "~I'm shut."], // prettier-ignore
    any: ["I'm shut. I just like to stand here with the light behind me.", "~I'm shut."],
  },
  sat: ['Go on. It takes both hands to hold a pie.', '~Mind the pin.'],
  week: ["There's one more to make. This one I'm not charging for.", '~No charge.'],
};
/** a flower through somebody's coat, high on the left */
export const pin = (a: Parameters<typeof wear>[0], c?: string) => {
  const h = a.look.h;
  wear(a, 'chest', 'flower', (b) => {
    b.push()
      .t(0.052 * h, 0.755 * h, (a.look.jacket ? 0.102 : 0.092) * h)
      .rx(0.7);
    buttonhole(c)(b);
    b.pop();
  });
};
const left = async (t: Telling) => {
  await t.lines(
    ['rose', "There's one left over every year. I never know who it's for."],
    ['me', 'How much is it?'],
    ['rose', "It's left over. You can't charge for left over.", { g: 'offer', after: 0.5 }],
  );
  pin(t.here('me')!, '#eadfe6');
  setFlag('rose.flower');
  await t.hold('me', 1.8, 'happy');
};
const toby = async (t: Telling) => {
  await t.lines(
    ['rose', "I'd started on something."],
    ['rose', "I've made it into something else.", { g: 'offer', after: 0.8 }],
    ['me', 'Do I have to *wear* it?'],
    ['rose', 'Till supper.'],
  );
  pin(t.here('me')!, '#f0e2a8');
  setFlag('rose.toby');
};
/** wet as far as the elbow */
const smock: Painter = (g, w, h, r) => {
  plain('#5f7a5c', 0.14)(g, w, h, r);
  const q = g.createLinearGradient(0, h * 0.4, 0, h * 0.62);
  q.addColorStop(0, 'rgba(20,34,28,0)');
  q.addColorStop(1, 'rgba(20,34,28,.55)');
  g.fillStyle = q;
  g.fillRect(0, h * 0.4, w, h * 0.6);
};
const apron: Painter = (g, w, h, r) => {
  plain('#5f7a5c', 0.14)(g, w, h, r);
  g.fillStyle = '#39503c';
  g.fillRect(w * 0.26, h * 0.2, w * 0.48, h);
  g.fillStyle = '#2c4030';
  g.fillRect(w * 0.36, h * 0.62, w * 0.28, h * 0.2);
  g.fillStyle = '#c8b890';
  g.fillRect(w * 0.4, h * 0.6, w * 0.02, h * 0.1);
  g.fillRect(w * 0.44, h * 0.585, w * 0.012, h * 0.1);
};
neighbours({
  id: 'rose',
  name: 'Rose Tervo',
  job: 'Flowers. Will not say who the wreath is for.',
  c: '#d8b0a0',
  p: 0.82,
  who: 'the flower lady',
  pace: 0.85,
  light: 'roses',
  look: looks({
    name: 'Rose Tervo',
    h: 1.6,
    age: 66,
    fem: 0.85,
    build: 1.06,
    hip: 1.05,
    skin: '#ecc6ae',
    blush: '#d2806e',
    eye: '#5f7a74',
    brow: '#b4aa98',
    nose: 1.08,
    jaw: 1,
    lips: '#b46458',
    hair: { s: 'bob', c: '#cfc8b8', c2: '#b8b0a0' },
    scarf: '#a8506a',
    top: { p: apron, sp: smock, fit: 0.7, collar: 'crew', collarC: '#4f6a4e', hem: -0.12 },
    skirt: { p: plain('#4a4038'), len: 0.25, flare: 0.045 },
    pants: { p: plain('#4a4038'), fit: 0.2 },
    shoes: { c: '#3f5a44', sole: '#2a3a2c', t: 'boot' },
    lod: 0.6,
    seed: 6613,
    /* she talks to flowers all day, and it shows around the mouth */
    face: {
      jaw: 0.98,
      chin: -0.05,
      cheek: 0.9,
      bone: 0.1,
      ridge: 0.25,
      nose: 0.95,
      noseW: 1,
      noseL: 0,
      tip: 0.6,
      bridge: 0.2,
      bump: 0,
      hood: 0.14,
      bag: 0.4,
      tired: 0.1,
      mouth: 1.08,
      upLip: 0.8,
      loLip: 0.95,
      browT: 0.6,
      browY: 0.012,
      browA: 0.08,
      lines: 0.6,
      ruddy: 0.75,
      mole: null,
    },
    rest: { bi: 0.25, bo: 0.05, up: 0.25, low: 0.25 },
    manner: { hands: 0.5, head: 0.9, side: 'both', habit: ['warm', 'scarf'], stance: 'front' },
  }),
  days: {
    mon: { at: 'roses.door', or: [-41.8, -5.3], yaw: Math.PI, do: 'stand' },
    wed: { at: 'roses.door', or: [-41.8, -5.3], yaw: Math.PI, do: 'stand' },
    fri: { at: 'doorway3', or: [-41.8, -4.9], yaw: Math.PI, do: 'stand' },
    sat: { at: [-39.6, -5.8], yaw: Math.PI, do: 'stand' },
    week: { at: 'doorway3', or: [-41.8, -4.9], yaw: Math.PI, do: 'stand' },
  },
  dress: ({ a, day }) => {
    if (day === 'mon') {
      give(a, 'R', bucket(), { as: 'bucket' });
      give(a, 'L', bucket(['#e8dfc8', '#d9a032', '#c46a7a'], 8), { as: 'bucket' });
    }
    if ((day === 'fri' && !flag('rose.flower')) || (day === 'sat' && !flag('rose.toby')))
      give(a, 'R', buttonhole(day === 'fri' ? '#eadfe6' : '#f0e2a8'), { up: 1.4, at: [0, -0.02, 0.03], carry: 'lantern' });
  },
  talk: (c: Ctx) => {
    const l = said(ROSE, c),
      me = asker(c);
    if (c.day === 'wed') return { ...l, talks: goesUp(c, 'roses', [['rose', 'By the door. Not with the wreaths. By the door.']]) };
    if (c.day === 'fri' && me === 'wren' && !flag('rose.flower')) return { ...l, talks: steps(c, ['rose left', true, async (t) => (await left(t), void c.a.drop('R'))]) }; // prettier-ignore
    if (c.day === 'sat' && me === 'toby' && !flag('rose.toby')) return { ...l, talks: steps(c, ['rose toby', true, async (t) => (await toby(t), void c.a.drop('R'))]) }; // prettier-ignore
    return l;
  },
});
remembers(
  'rose',
  1964,
  ['rose', 'One carnation, every Friday. For the girl at the Heron.', { after: 0.8 }],
  ['rose', 'After she was gone, still one, every Friday.'],
);
