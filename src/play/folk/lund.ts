// CAPTAIN WALT LUND, 57: four rowboats and a bait hut, "Walt's Bait". The drugstore is his brother's. In October 1985 he saw a light from his own
// dock, and it was he who told nobody. The paper says "Nobody did." He has read it often.
import { plain } from '../../actors/cast';
import type { Painter } from '../../actors/character';
import type { Builder } from '../../gfx/builder';
import { neighbours } from './who';
import { oneLine, overheard, remembers, type Lines } from './telling';
import { give, looks, OWN, putOn, skipper } from './carried';
export const LUND: Lines = {
  mon: ['Four rowboats. That makes me a captain.', 'Three are sitting on the mud. The lake went down. I did not.', '~Captain will do.'],
  tue: [
    [
      ['lund', 'Ask me about anything but the dock.'],
      ['me', 'I was going to ask about the dock.'],
      ['lund', "...It's a good dock."],
    ],
    '~Ask me about the bait.',
  ],
  wed: ['Give me one for the hut. Nobody goes by there but me.', "I'd see him, though. I look.", "~By the bait. That's where I look."],
  fri: {
    wren: [
      [
        ['lund', "You've got lake on your shoes."],
        ['me', 'A bit.'],
        ['lund', "Stay up here where it's lit. Hold that by the rim."],
      ],
      '~By the rim.',
    ],
    vic: [[['me', 'Captain...'], ['lund', "It's about... Is that on? No. Thank you."]], '~No. Thank you.'], // prettier-ignore
    any: [[['me', 'How does the movie end?'], ['lund', 'The fish win.']], "Fifty cents. The captain's free.", '~Fifty cents.'], // prettier-ignore
  },
  sat: ["You'd be the boy. Good. That's good.", '~Good.'],
  /* after he has said it out loud (league.ts), to Ada */
  satdusk: ["You'd have driven out there. If I'd picked up the phone.", '~I had the phone right there.'],
  week: ['The Chief took a boat out. She sat in it. She never let go of the dock.', "I didn't know what to charge her.", '~No charge.'],
};
/** Saturday evening in the lanes, on his feet, with his hat in his hands (see league.ts) */
export const DOCK = 'It was me that saw it. Off my own dock. I should have said.';
/** red and black, bought in 1961 and never once washed on purpose */
const mackinaw: Painter = (g, w, h, r) => {
  plain('#8e2f28', 0.18)(g, w, h, r);
  const n = 9,
    q = w / n;
  for (let i = 0; i < n; i++) {
    g.fillStyle = 'rgba(18,12,12,.62)';
    if (i % 2) g.fillRect(i * q, 0, q, h);
    g.fillStyle = 'rgba(18,12,12,.5)';
  }
  for (let y = 0, i = 0; y < h; y += q, i++) if (i % 2) g.fillRect(0, y, w, q);
};
neighbours({
  id: 'lund',
  name: 'Captain Lund',
  job: 'Four rowboats and a bait hut.',
  c: '#a8bcc8',
  p: 0.68,
  who: 'with the rowboats',
  pace: 0.9,
  light: 'dock',
  look: looks({
    name: 'Captain Lund',
    h: 1.78,
    age: 57,
    fem: 0,
    build: 1.12,
    sh: 1.08,
    belly: 0.025,
    skin: '#d9a184',
    blush: '#c06a52',
    eye: '#6a94a8',
    brow: '#a09684',
    browT: 1.5,
    nose: 1.2,
    jaw: 1.08,
    lips: '#a0604e',
    hair: { s: 'short', c: '#b4aa98', c2: '#968c7a' },
    hat: OWN,
    top: { p: plain('#c9bfa6', 0.12), fit: 0.6, collar: 'crew', collarC: '#c9bfa6' },
    jacket: { p: mackinaw, sp: mackinaw, fit: 1.05, open: 0.22, collar: 'flat', collarC: '#4a1f1c', hem: -0.02 },
    pants: { p: plain('#6a6044'), fit: 0.8 },
    shoes: { c: '#3f4a34', sole: '#2a3022', t: 'boot' },
    lod: 0.6,
    seed: 5710,
    /* weather, and a nose that has met a boom. He looks at the water even when he looks at you */
    face: {
      jaw: 1.1,
      chin: 0.5,
      cheek: 0.2,
      bone: 0.6,
      ridge: 1,
      nose: 1.1,
      noseW: 1.1,
      noseL: 0.3,
      tip: -0.1,
      bridge: 0.6,
      bump: 0.5,
      hood: 0.22,
      bag: 0.5,
      tired: 0.15,
      mouth: 1.04,
      upLip: 0.4,
      loLip: 0.7,
      ear: 1.15,
      earOut: 0.55,
      browT: 1.35,
      browA: 0.05,
      lines: 0.85,
      stubble: 0.8,
      ruddy: 1,
      scar: [0.13, 0.1, 0.2, 0.19],
      mole: null,
    },
    rest: { bi: 0.1, bo: -0.15, up: -0.12, low: 0.32 },
    manner: { hands: 0.3, head: 0.6, side: 'R', habit: ['cap', 'neck'], stance: 'pockets' },
  }),
  days: {
    mon: { at: [-54, -18.6], yaw: 0.1, do: 'lean' },
    tue: { at: [-18.6, -10.6], yaw: 1.0, do: 'stand' },
    wed: { at: 'drugs.door', or: [-54, -18.6], yaw: 0.1, do: 'stand' },
    fri: { at: 'cider.keep', or: [-42, -15.8], yaw: 0, do: 'pour' },
    /* he does not come over */
    sat: { at: [-33.2, -6.0], yaw: Math.PI, do: 'watch', r: 3 },
    satdusk: { at: 'lanes.seat7', do: 'sit' },
    week: { at: 'cider.keep', or: [-42, -15.8], yaw: 0, do: 'pour' },
  },
  dress: ({ a, day }) => {
    if (day !== 'sat' && day !== 'satdusk') return void putOn(a, skipper);
    /* in his hand, by the peak */
    const held = (b: Builder) => {
      b.push().t(0, 0.02, -0.17).s(0.3);
      skipper(b);
      b.pop();
    };
    give(a, 'R', held, { up: 1.5, carry: 'loop' });
  },
  here: (c) => {
    if (c.day === 'sat') overheard(c, 'go over', [['rose', 'You could go on over, Walt.'], ['lund', "He's got enough people."], ['rose', "That's not what I said."]], { r: 6, far: 8 }); // prettier-ignore
  },
  talk: oneLine(LUND),
});
remembers('lund', 1959, ['lund', "He bought one box off my father in '49. Never came back for another.", { after: 0.8 }]);
