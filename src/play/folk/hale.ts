// MAYOR DWIGHT HALE, 63. He has a speech and six hundred pasties. He will not say who pays for the lanterns: the Navy does, every October, and
// asks him to call it a donation.
import { plain, shirt } from '../../actors/cast';
import type { Painter } from '../../actors/character';
import { neighbours } from './who';
import { oneLine, overheard, remembers, type Lines } from './telling';
import { can, give, instead, looks, ribbon, sheets, wear } from './carried';
export const HALE: Lines = {
  mon: ["Six hundred pasties. You can't un-order a pasty.", 'The pasties are us. The lanterns are a donation. ...From a donor.', '~Six hundred.'],
  wed: [
    "There's a form for that board. Forget the form. Give it here.",
    'I tried to cancel it. Three people hung up on me.',
    '~Give it here. I have a hammer.',
  ],
  fri: {
    wren: ["Every year there's one gap in the front row. Stand in it, would you?", '~There. Now it looks right.'],
    vic: [[['me', 'Mr. Mayor. One sentence.'], ['mayor', "It's about the economy. No. Don't use that."]], 'Is that thing still on? Then I am *delighted*.', '~Delighted.'], // prettier-ignore
    any: ['Thirty-five years, four minutes. I time it in the bath.', '~Four minutes.'],
  },
  sat: ["I'm told I ran. I'd like it called leading.", '~Leading.'],
  week: ['Same speech. Shorter. Everybody asked.', '~Shorter.'],
};
/** buttoned one hole wrong, every day, and nobody has told him */
const cardigan: Painter = (g, w, h, r) => {
  plain('#5a5f3c', 0.16)(g, w, h, r);
  g.fillStyle = 'rgba(0,0,0,.16)';
  for (let i = 0; i < 90; i++) g.fillRect((i * w) / 90, 0, 1.5, h);
  g.fillStyle = '#3f4429';
  g.fillRect(0, h * 0.93, w, h * 0.07);
  for (const [x, o] of [
    [0.03, 0],
    [0.97, 0.05],
  ])
    // prettier-ignore
    for (let i = 0; i < 4; i++) {
      g.fillStyle = '#3a2a18';
      g.beginPath();
      g.arc(w * x, h * (0.3 + i * 0.17 + o), 9, 0, 7);
      g.fill();
    }
};
neighbours({
  id: 'mayor',
  name: 'Mayor Hale',
  job: 'Has a speech.',
  c: '#d8c49a',
  p: 0.7,
  who: 'since 1974',
  light: 9,
  look: looks({
    name: 'Mayor Hale',
    h: 1.75,
    age: 63,
    fem: 0,
    build: 1.2,
    sh: 1.02,
    hip: 1.08,
    belly: 0.06,
    skin: '#e8b99e',
    blush: '#d07a68',
    eye: '#5a6f7a',
    eyeR: 0.94,
    brow: '#b8b0a0',
    browT: 1.3,
    nose: 1.18,
    jaw: 1.16,
    lips: '#b0685a',
    hair: { s: 'side', c: '#dcd6c8', c2: '#c4bdae' },
    top: { p: shirt('#e4e0d4', '#b8b4a8', true), fit: 0.4, collar: 'shirt', collarC: '#e4e0d4' },
    tie: '#2f4a5a',
    jacket: { p: cardigan, sp: plain('#5a5f3c'), fit: 0.6, open: 0.34, collar: 'none', hem: -0.06, edge: '#3f4429' },
    pants: { p: plain('#5a4e40'), fit: 0.55 },
    shoes: { c: '#4a2e1c', t: 'shoe' },
    lod: 0.6,
    seed: 6309,
    /* a face for posters, twelve years later */
    face: {
      jaw: 1.12,
      chin: -0.1,
      cheek: 0.9,
      bone: 0.1,
      ridge: 0.6,
      nose: 1.12,
      noseW: 1.25,
      noseL: 0.3,
      tip: -0.1,
      bridge: 0.4,
      bump: 0,
      eyeR: 0.97,
      hood: 0.14,
      bag: 0.8,
      tired: 0.25,
      mouth: 1.12,
      upLip: 0.6,
      loLip: 1,
      ear: 1.15,
      earOut: 0.3,
      browT: 1.3,
      browA: 0.06,
      lines: 0.6,
      stubble: 0,
      ruddy: 0.9,
      mole: null,
    },
    rest: { bi: 0.25, bo: 0.2, up: 0.18, low: 0.1 },
    manner: { hands: 1, head: 1.1, side: 'both', habit: ['cuffs', 'watch'], stance: 'behind' },
  }),
  days: {
    mon: { at: [56, -17.2], yaw: 0, do: 'read' },
    wed: { at: [33.4, -17.2], do: 'stand', path: [[33.4, -17.2], [4.4, -17.2]], speed: 1.7, stop: 2 }, // prettier-ignore
    fri: { at: 'stage.mic', or: [66.4, -13.6], yaw: -Math.PI / 2, do: 'read', r: 3 },
    sat: { at: [56, -17.2], yaw: 0, do: 'talk' },
    week: { at: 'stage.mic', or: [66.4, -13.6], yaw: -Math.PI / 2, do: 'read', r: 3 },
  },
  dress: ({ s, a, day }) => {
    if (day !== 'wed' && day !== 'sat') wear(a, 'chest', 'ribbon', ribbon(a.look.h, 'LANTERN NIGHT'));
    if (day === 'sat') return;
    const speech = sheets(day === 'week' ? 1 : 4, 'speech');
    if (day === 'wed' || !can('read')) return void give(a, 'L', speech, { up: 1.9, at: [0, 0, 0.06], carry: 'loop' });
    /* on one hand, with a finger of the other under the word he has got to */
    a.busy('read:book');
    instead(s, a, 'book', speech);
  },
  here: (c) => {
    if (c.day === 'fri') overheard(c, 'how long', [['mayor', 'How long is the waltz?'], ['swede', 'How long is the speech?'], ['mayor', 'Four minutes.'], ['swede', "Then it's a long waltz."]], 7); // prettier-ignore
  },
  talk: oneLine(HALE),
});
remembers('mayor', 1977, ['mayor', 'She made me bow to my own wife.', { after: 0.8 }], ['mayor', "I've done it ever since."]);
