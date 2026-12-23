// NORA LAINE, 33, writes, prints and folds the Marrow Current; ARLO, 11, her son, carries it. Gil Arsenault has meant to ask her something for four
// years. She knows what. She will not help him.
import { denim, plain } from '../../actors/cast';
import type { Painter } from '../../actors/character';
import { neighbours, type Ctx } from './who';
import { oneLine, overheard, said, type Lines } from './telling';
import { beside, bundle, camera, give, hairPencil, newspaper, pad, pageOne, pencil, satchel, wear } from './carried';
export const NORA: Lines = {
  mon: ["Four pages to fill and it's Monday. Do something, would you?", '~Anything at all.'],
  wed: ['Page one. Both sides of the fold.', '~Both sides.'],
  fri: {
    wren: [
      [
        ['nora', "What's Lantern Night about? One word. It's for a caption."],
        ['me', 'Counting.'],
        ['nora', '...I can use that.'],
      ],
      "I'll need a name to put under it. ...No? Then I'll put a girl.",
    ],
    any: ['You ask them. I write it down. ...Slower.', '~Slower.'],
  },
  sat: {
    toby: [
      [
        ['nora', "I need a quote. 'Fine' isn't one."],
        ['me', 'It was dark. There was a bus.'],
        ['nora', '...No. You know what, fine is good. I can use fine.'],
      ],
      'Go and eat something. I have a hole on page one and I am going to leave it there.',
    ],
    any: "I need a quote. 'Fine' isn't one.",
  },
  week: ['He asked. It took him four years and six words.', "'I made two. Want the other?' That's six. I counted.", '~Six words.'],
};
export const ARLO: Lines = {
  wed: [
    [
      ['arlo', "He wasn't riding it. He was walking it."],
      ['me', 'By himself?'],
      ['arlo', 'He was talking. I thought it was to the *lamp*.'],
    ],
    'I had forty papers. I should have stopped.',
  ],
  fri: {
    wren: [
      [
        ['arlo', 'Got any cards?'],
        ['me', "I've a marble."],
        ['arlo', '...Two goalies.'],
      ],
      "~Think about it. It's *two goalies*.",
    ],
    any: ["I can stay out till they're sold. I've got one left. It's not for sale.", '~Not for sale.'],
  },
  sat: ["You were on page one. You're worth three goalies now.", '~Three goalies.'],
  week: ["I'm not trading. I'm just showing you.", '~Just look at it.'],
};
/** ink as far as the elbows of a white shirt */
const inky: Painter = (g, w, h, r) => {
  plain('#e2ddd0', 0.1)(g, w, h, r);
  for (let i = 0; i < 34; i++) {
    g.fillStyle = `rgba(28,30,44,${0.12 + r() * 0.4})`;
    g.beginPath();
    g.ellipse(r() * w, h * (0.62 + r() * 0.38), 3 + r() * 16, 3 + r() * 9, r() * 3, 0, 7);
    g.fill();
  }
};
neighbours(
  {
    id: 'nora',
    name: 'Nora Laine',
    job: 'Writes, prints and folds the Marrow Current.',
    c: '#c8bce0',
    p: 1.0,
    pace: 1.2,
    light: 7,
    look: {
      name: 'Nora Laine',
      h: 1.67,
      age: 33,
      fem: 0.9,
      build: 0.95,
      skin: '#f0c8ae',
      blush: '#d98470',
      eye: '#5f7f5a',
      brow: '#6a3a20',
      nose: 0.98,
      jaw: 0.95,
      lips: '#b8584c',
      freckles: true,
      hair: { s: 'bun', c: '#8a4524', c2: '#a85c30' },
      top: { p: plain('#e2ddd0', 0.1), sp: inky, fit: 0.55, collar: 'shirt', collarC: '#e2ddd0' },
      jacket: { p: plain('#3c5a4a'), sp: plain('#3c5a4a'), fit: 0.5, open: 0.5, collar: 'none', hem: -0.02, sleeve: 0.02, edge: '#2c4438' },
      pants: { p: denim('#3f5474'), fit: 0.4 },
      shoes: { c: '#7a3a24', t: 'boot' },
      lod: 0.62,
      seed: 3307,
    },
    days: {
      mon: { at: 'current.door', or: [18, -18.6], yaw: 0, do: 'write' },
      wed: { at: 'current.door', or: [18, -18.6], yaw: 0, do: 'read' },
      fri: { at: [-55.2, -13.9], yaw: -1.2, do: 'write' },
      sat: { at: [15.2, -17.7], yaw: 0.6, do: 'write' },
      week: { at: [48.7, -16.6], yaw: 0.5, do: 'eat' },
    },
    dress: ({ a, day }) => {
      const h = a.look.h;
      wear(a, 'head', 'pencil', hairPencil(h));
      if (day === 'wed') give(a, 'L', pageOne(), { up: 1.9, at: [0, 0.02, 0.04], carry: 'loop' });
      else {
        wear(a, 'chest', 'camera', camera(h));
        if (day !== 'week') {
          give(a, 'L', pad(), { up: 1.9, at: [-0.02, 0, 0.05], carry: 'loop' });
          give(a, 'R', pencil(), { up: 1.9 });
        }
      }
    },
    here: (c) => {
      /* Lantern Night: she has walked all the way to the barrier with her notebook, and there he is */
      if (c.day === 'fri') overheard(c, 'gil nora', [['gil', 'Nora.'], ['nora', 'Gil.'], ['gil', '...Good turnout.']], 6); // prettier-ignore
      if (c.day === 'week') overheard(c, 'gil nora', [['nora', 'You gave me the one with less pickle.'], ['gil', "I gave you *mine*."]], 5); // prettier-ignore
    },
    talk: oneLine(NORA),
  },
  {
    id: 'arlo',
    name: 'Arlo',
    job: 'Paper boy. Trades hockey cards, hard.',
    c: '#a8d0b0',
    p: 1.42,
    pace: 1.2,
    light: 7,
    look: {
      name: 'Arlo',
      h: 1.4,
      age: 11,
      skin: '#f0c8ae',
      blush: '#d98470',
      eye: '#5f7f5a',
      brow: '#6a3a20',
      lips: '#c47868',
      build: 0.92,
      freckles: true,
      hair: { s: 'short', c: '#9a4c26', c2: '#b8683a' },
      hat: { s: 'cap', c: '#2f5a8c', c2: '#d9a032' },
      top: { p: plain('#c8643c'), fit: 0.8, collar: 'crew', collarC: '#a84c2c', hem: -0.04 },
      jacket: { p: denim('#46648c'), sp: denim('#46648c'), fit: 0.8, open: 0.42, collar: 'flat', collarC: '#3a5478', hem: 0.02 },
      pants: { p: plain('#6a5a42'), fit: 0.6 },
      shoes: { c: '#b8322a', sole: '#e8e0d0' },
      lod: 0.62,
      seed: 1107,
    },
    days: {
      mon: { at: 'hobby.step', or: [14, -5.0], yaw: Math.PI, do: 'sit', sits: true },
      wed: { at: [16.4, -6.2], yaw: Math.PI, do: 'fold' },
      fri: { at: [-6.4, -16.6], yaw: 0.4, do: 'stand' },
      sat: { at: 'bank.side', or: [-52.6, -7.4], yaw: -1.2, do: 'stand' },
      week: { at: [27.6, -13.9], yaw: 0.5, do: 'stand' },
    },
    dress: ({ s, a, day }) => {
      const h = a.look.h;
      /* down to his knees */
      if (day !== 'sat') wear(a, 'chest', 'bag', satchel(h, { c: '#c9b88c', flap: '#b8a474', w: 0.36, hh: 0.34, d: 0.13, y: 0.56, words: 'Marrow/Current', fill: day === 'week' ? undefined : '#e4decb' })); // prettier-ignore
      if (day === 'mon' && !s.w.marks['hobby.step']) (beside(s.w, a, 0, -0.03, bundle(0.4)), (a.an.seat = 0.47));
      if (day === 'fri' || day === 'wed') give(a, 'R', newspaper(day === 'wed' ? 'HAVE YOU SEEN TOBY?' : 'LANTERN NIGHT'), { at: [0, 0.05, 0.02] });
    },
    here: (c) => {
      if (c.day === 'mon') overheard(c, 'nora arlo', [['nora', 'Front doors, Arlo. Not bushes.'], ['arlo', 'The bushes never complain.']], 6); // prettier-ignore
    },
    talk: (c: Ctx) => {
      if (c.day !== 'mon') return said(ARLO, c);
      const after = "Mint. Except the corner. And it's a goalie.";
      if (!c.s.get('toby')) return { after };
      return { talks: [[['arlo', 'Two goalies for one winger. Last offer, till you say no.'], ['toby', 'No.'], ['arlo', 'Two goalies and *gum*.']]], after, again: 'And gum.' }; // prettier-ignore
    },
  },
);
