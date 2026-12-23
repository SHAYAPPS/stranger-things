// THE TWO SAILORS, all the Navy there is: PETE OCHOA, 20, from Arizona, and LYLE KRUG, 19, from Nebraska. They guard a dam. Nobody asks them
// anything; they are always overheard. They were told not to say what they guard, and they would not know what to say.
import { E } from '../../core/engine';
import { plain } from '../../actors/cast';
import type { Look, Painter } from '../../actors/character';
import { neighbours, type Ctx, type Day } from './who';
import { overheard } from './telling';
import { looks, OWN, putOn, whiteHat } from './carried';
type Pair = [who: string, text: string][];
export const SAILORS: Partial<Record<Day, Pair>> & { late: Pair } = {
  mon: [
    ['ochoa', 'I joined to see the ocean.'],
    ['krug', "That's a lake."],
  ],
  fri: [
    ['krug', "If anybody asks, we're off duty."],
    ['ochoa', "Nobody's asked since August."],
  ],
  /** Lantern Night, second hour */
  late: [
    ['ochoa', "Who's guarding the dam?"],
    ['krug', "It's a dam. Where's it going to go?"],
  ],
  sat: [
    ['ochoa', "Washington says there's no such station."],
    ['krug', "Then who's been paying me?"],
  ],
  week: [
    ['krug', "I'm staying till the snow."],
    ['ochoa', 'You said that about the pie.'],
  ],
};
const peacoat: Painter = (g, w, h, r) => {
  plain('#1f2a40', 0.16)(g, w, h, r);
  g.fillStyle = '#0f1522';
  for (const x of [0.045, 0.955, 0.13, 0.87])
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      g.arc(w * x, h * (0.3 + i * 0.2), 11, 0, 7);
      g.fill();
    }
};
const sailor = (o: Partial<Look> & Pick<Look, 'skin' | 'hair' | 'h'> & { face?: object; rest?: object; manner?: object }): Look =>
  looks({
    age: 20,
    fem: 0,
    build: 1,
    top: { p: plain('#8ea4b8'), fit: 0.35, collar: 'shirt', collarC: '#8ea4b8' },
    jacket: { p: peacoat, sp: plain('#1f2a40'), fit: 0.75, open: 0.1, collar: 'flat', collarC: '#18213a', hem: -0.06 },
    pants: { p: plain('#22314a'), fit: 0.6 },
    shoes: { c: '#15120f', sole: '#0c0a08', t: 'boot' },
    lod: 0.6,
    hat: OWN,
    ...o,
  });
const talk = (c: Ctx) => {
  const l = () => (c.day === 'fri' && E.player.a?.id === 'vic' ? SAILORS.late : SAILORS[c.day])!;
  overheard(c, 'sailors', l, 5);
};
neighbours(
  {
    id: 'ochoa',
    name: 'Pete Ochoa',
    job: 'Half the Navy.',
    c: '#a8c0a0',
    p: 0.78,
    who: 'half the Navy',
    light: 'dam',
    look: sailor({ name: 'Pete Ochoa', h: 1.7, skin: '#a8744c', blush: '#985844', brow: '#1c1410', eye: '#33200f', lips: '#8c4c3e', hair: { s: 'crop', c: '#1c1410', c2: '#2c2018' }, seed: 2011,
      face: { jaw: 1, chin: 0.15, cheek: 0.6, bone: 0.3, ridge: 0.6, nose: 1, noseW: 1.15, noseL: -0.1, tip: 0.1, bridge: 0.35, bump: 0, mouth: 1.16, upLip: 1.1, loLip: 1.15, ear: 1.08, earOut: 0.5, browT: 1.2, browA: -0.06, stubble: 0.12, lines: 0, mole: null },
      rest: { bo: 0.2, up: [0.25, 0.15] },
      manner: { hands: 1, head: 1.2, side: 'both', habit: ['heels', 'cap'], stance: 'back' } }), // prettier-ignore
    days: {
      mon: { at: [40.5, -5.6], yaw: 0.35, do: 'watch' },
      fri: { at: [23.0, -9.4], yaw: -1.3, do: 'eat' },
      sat: { at: [59.4, -5.8], yaw: 1.3, do: 'stand' },
      week: { at: [23.0, -9.4], yaw: -1.3, do: 'eat' },
    },
    dress: ({ a }) => void putOn(a, whiteHat(0.16)),
    here: talk,
  },
  {
    id: 'krug',
    name: 'Lyle Krug',
    job: 'The other half.',
    c: '#c0b8e0',
    p: 0.73,
    who: 'the other half',
    light: 'dam',
    look: sailor({ name: 'Lyle Krug', h: 1.89, age: 19, build: 0.88, skin: '#f0cdb8', blush: '#dc8a78', brow: '#c8a068', eye: '#6a8cb0', nose: 1.14, hair: { s: 'crop', c: '#d8b880', c2: '#e4c894' }, freckles: true, seed: 1911,
      face: { jaw: 0.9, chin: -0.3, cheek: 0.3, bone: 0.4, ridge: 0.4, nose: 1.05, noseW: 0.8, noseL: 0.8, tip: 0.7, bridge: 0.6, bump: 0, mouth: 0.92, upLip: 0.7, loLip: 0.8, ear: 1.3, earOut: 1, browT: 0.7, browY: 0.02, browA: 0.14, freckles: 0.6, ruddy: 0.8, stubble: 0, lines: 0, mole: null },
      rest: { bi: 0.4, bo: 0.05, up: 0.05, lid: -0.1 },
      manner: { hands: 0.3, head: 1, side: 'L', habit: ['neck', 'sniff'], stance: 'behind' } }), // prettier-ignore
    days: {
      mon: { at: [41.6, -5.6], yaw: -0.35, do: 'watch' },
      fri: { at: [21.8, -9.1], yaw: 1.5, do: 'eat' },
      sat: { at: [60.5, -5.6], yaw: -1.5, do: 'stand' },
      week: { at: [21.8, -9.1], yaw: 1.5, do: 'eat' },
    },
    /* his is always about to fall off */
    dress: ({ a }) => void putOn(a, whiteHat(-0.24, 0.12), 0.24),
    here: talk,
  },
);
