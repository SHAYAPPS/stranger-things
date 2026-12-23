// MAYOR DWIGHT HALE, 63. He has a speech and six hundred pasties. He will not say who pays for the lanterns: the Navy does, every October, and
// asks him to call it a donation.
import { plain, shirt } from '../../actors/cast';
import type { Painter } from '../../actors/character';
import { neighbours } from './who';
import { oneLine, type Lines } from './telling';
import { give, ribbon, sheets, wear } from './carried';
export const HALE: Lines = {
  mon: ["Six hundred pasties. You can't un-order a pasty.", 'The pasties are us. The lanterns are a donation. ...From a donor.', '~Six hundred.'],
  wed: [
    "There's a form for that board. Forget the form. Give it here.",
    'I tried to cancel it. Three people hung up on me.',
    '~Give it here. I have a hammer.',
  ],
  fri: {
    wren: ["Every year there's one gap in the front row. Stand in it, would you?", '~There. Now it looks right.'],
    any: ['Is that thing on? Then I am *delighted*.', '~Delighted.'],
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
  light: 9,
  look: {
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
  },
  days: {
    mon: { at: 'hall', or: [56, -17], yaw: 0, do: 'read' },
    wed: { at: [60, -17.4], do: 'carry', path: [[60, -17.4], [36, -17.4]], speed: 1.7, stop: 2 }, // prettier-ignore
    fri: { at: [66.4, -13.6], yaw: -1.9, do: 'read' },
    sat: { at: 'hall', or: [56, -17], yaw: 0, do: 'talk' },
    week: { at: [66.4, -13.6], yaw: -1.9, do: 'read' },
  },
  dress: ({ a, day }) => {
    if (day !== 'wed' && day !== 'sat') wear(a, 'chest', 'ribbon', ribbon(a.look.h, 'LANTERN NIGHT'));
    if (day !== 'sat') give(a, 'L', sheets(day === 'week' ? 1 : 4, 'speech'), { up: 1.9, at: [0, 0, 0.06], carry: 'loop' });
  },
  talk: oneLine(HALE),
});
