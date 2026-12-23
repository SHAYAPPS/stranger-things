// MR. OSTRANDER, 44, teaches the fourth grade, Toby's class: one desk that he looks at too often this week. On Tuesday he read a name off his list
// before he had thought, and on Tuesday night he is in Peltier's garden in a hunting vest, calling it.
//
// ostrander.list   true   he has offered to put a girl on his list who is on nobody's
import { plain, shirt } from '../../actors/cast';
import type { Painter } from '../../actors/character';
import { flag, setFlag } from '../state';
import { neighbours, type Ctx } from './who';
import { asker, remembers, said, steps, type Lines, type Telling } from './telling';
import { give, looks, sheets } from './carried';
export const OSTRANDER: Lines = {
  mon: ['!Toby Maki, that is still running.', 'He can do it sitting down.', '~Walk.'],
  wed: ["I read his name out Tuesday. I'd said it before I thought.", 'Nobody laughed. They always laugh.', '~Out loud. In front of everybody.'],
  fri: {
    wren: ["There's room at the end. There's always room at the end.", "~I'll bring a pencil."],
    any: ["The homework was to hold somebody's hand. They've all done it.", '~All of them.'],
  },
  sat: ["You've got a spelling test to make up. Take your time.", '~Take your time.'],
  week: ['Full roll. I read it twice.', '~Twice.'],
};
/** Tuesday night, from behind the hedge, with a flashlight (three-gardens) */
export const HEDGE = "Toby! It's Mr. Ostrander! You're not in trouble!";
const list = async (t: Telling) => {
  await t.lines(
    ['ostrander', "I don't have you on my list."],
    ['me', 'No, sir. Nobody does.'],
    ['ostrander', "...Well. That's easily fixed. What do they call you?"],
    ['me', 'Wren.'],
    ['ostrander', 'Like the bird.'],
    ['me', 'It *is* the bird.', { after: 0.7 }],
  );
  setFlag('ostrander.list');
};
/** corduroy, with chalk on one sleeve and patches on both */
const cord =
  (sleeve = false): Painter =>
  (g, w, h, r) => {
    plain('#7a5836', 0.16)(g, w, h, r);
    g.fillStyle = 'rgba(0,0,0,.13)';
    for (let i = 0; i < 110; i++) g.fillRect((i * w) / 110, 0, 1.6, h);
    if (!sleeve) return;
    g.fillStyle = '#4a3320';
    for (const x of [0, w]) {
      g.beginPath();
      g.ellipse(x, h * 0.52, w * 0.17, h * 0.11, 0, 0, 7);
      g.fill();
    }
    for (let i = 0; i < 30; i++) {
      g.fillStyle = `rgba(240,238,228,${0.05 + r() * 0.12})`;
      g.fillRect(w * (0.3 + r() * 0.5), h * (0.8 + r() * 0.18), 8 + r() * 26, 3 + r() * 6);
    }
  };
neighbours({
  id: 'ostrander',
  name: 'Mr. Ostrander',
  job: "Toby's teacher.",
  c: '#c0c8a0',
  p: 0.76,
  who: "Toby's teacher",
  look: looks({
    name: 'Mr. Ostrander',
    h: 1.86,
    age: 44,
    fem: 0,
    build: 0.88,
    sh: 0.95,
    skin: '#e6bca0',
    blush: '#cc7c68',
    eye: '#5c5040',
    brow: '#5a4028',
    nose: 1.2,
    jaw: 0.96,
    lips: '#ab6656',
    hair: { s: 'side', c: '#5a4028', c2: '#7a6248' },
    glasses: { c: '#3a2a1c' },
    top: { p: shirt('#cfd6c4', '#8f9684', false), fit: 0.3, collar: 'shirt', collarC: '#cfd6c4' },
    tie: '#6a2f2a',
    jacket: { p: cord(), sp: cord(true), fit: 0.55, open: 0.4, collar: 'flat', collarC: '#6a4a2c', hem: -0.05 },
    pants: { p: plain('#4a4a44'), fit: 0.45 },
    shoes: { c: '#5a3a22', t: 'shoe' },
    lod: 0.6,
    seed: 4412,
    /* twenty-two years of fourth grade */
    face: {
      jaw: 0.93,
      chin: -0.2,
      cheek: 0.2,
      bone: 0.55,
      ridge: 0.5,
      nose: 1.14,
      noseW: 0.85,
      noseL: 0.7,
      tip: -0.1,
      bridge: 0.8,
      bump: 0,
      hood: 0.1,
      bag: 0.5,
      tired: 0.5,
      mouth: 0.98,
      upLip: 0.6,
      loLip: 0.8,
      ear: 1.1,
      earOut: 0.45,
      browT: 1,
      browY: 0.01,
      browA: 0.12,
      lines: 0.35,
      stubble: 0.15,
      ruddy: 0.2,
      mole: null,
    },
    rest: { bi: 0.3, bo: 0.1, up: [0.02, 0.12] },
    manner: { hands: 0.7, head: 0.9, side: 'R', habit: ['glasses', 'count'], stance: 'behind' },
  }),
  days: {
    mon: { at: [66, -6.0], do: 'stand', path: [[66, -6.0], [36.6, -6.0]], stop: 4 }, // prettier-ignore
    wed: { at: [64.2, -6.0], yaw: Math.PI, do: 'stand' },
    fri: { at: [34.2, -14.2], yaw: 0.9, do: 'stand' },
    sat: { at: [40.2, -6.0], yaw: Math.PI, do: 'stand' },
    week: { at: [34.2, -14.2], yaw: 0.9, do: 'stand' },
  },
  dress: ({ a, day }) => {
    if (day === 'mon' || day === 'wed' || day === 'sat') give(a, 'L', sheets(9, 'tests'), { up: 1.9, at: [0, -0.02, 0.05], carry: 'loop' });
  },
  talk: (c: Ctx) => {
    const l = said(OSTRANDER, c);
    if (c.day === 'fri' && asker(c) === 'wren' && !flag('ostrander.list')) return { ...l, talks: steps(c, ['ostrander list', true, list]) };
    if (c.day === 'week' && flag('ostrander.list'))
      return { ...l, after: ['Full roll. I read it twice.', "There's a new one at the end. In pencil. I pressed hard."] };
    return l;
  },
});
remembers(
  'ostrander',
  1982,
  ['ostrander', 'He let my whole class look at Saturn.'],
  ['me', 'What was it like?'],
  ['ostrander', 'Somebody cried. It was me.', { after: 0.9 }],
);
