// CAPTAIN WALT LUND, 57: four rowboats and a bait hut, "Walt's Bait". The drugstore is his brother's. In October 1985 he saw a light from his own
// dock, and it was he who told nobody. The paper says "Nobody did." He has read it often.
import { plain } from '../../actors/cast';
import { neighbours } from './who';
import { oneLine, type Lines } from './telling';
import { cap, give, skipper, wear } from './carried';
export const LUND: Lines = {
  mon: ['Four rowboats. That makes me a captain.', '~Captain will do.'],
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
    any: ["Fifty cents. The captain's free.", '~Fifty cents.'],
  },
  sat: ["You'd be the boy. Good. That's good.", '~Good.'],
  /* after he has said it out loud (league.ts), to Ada */
  satdusk: ["You'd have driven out there. If I'd picked up the phone.", '~I had the phone right there.'],
  week: ['The Chief took a boat out. She sat in it. She never let go of the dock.', "I didn't know what to charge her.", '~No charge.'],
};
/** Saturday evening in the lanes, on his feet, with his hat in his hands (see league.ts) */
export const DOCK = 'It was me that saw it. Off my own dock. I should have said.';
neighbours({
  id: 'lund',
  name: 'Captain Lund',
  job: 'Four rowboats and a bait hut.',
  c: '#a8bcc8',
  p: 0.68,
  pace: 0.9,
  light: 'dock',
  look: {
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
    hair: { s: 'crop', c: '#b4aa98' },
    beard: '#b4aa98',
    top: { p: plain('#263650'), fit: 1.1, collar: 'roll', collarC: '#263650' },
    jacket: { p: plain('#8a7a58'), sp: plain('#8a7a58'), fit: 0.95, open: 0.3, collar: 'flat', collarC: '#6a5c40', hem: 0.0 },
    pants: { p: plain('#3a3f42'), fit: 0.7 },
    shoes: { c: '#3f4a34', sole: '#2a3022', t: 'boot' },
    lod: 0.6,
    seed: 5710,
  },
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
    if (day === 'sat' || day === 'satdusk') give(a, 'R', cap('#e6e0d0'), { up: 1.9, at: [0.06, 0.02, 0.05], carry: 'loop' });
    else wear(a, 'head', 'cap', skipper(a.look.h));
  },
  talk: oneLine(LUND),
});
