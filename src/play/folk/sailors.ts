// THE TWO SAILORS, all the Navy there is: PETE OCHOA, 20, from Arizona, and LYLE KRUG, 19, from Nebraska. They guard a dam. Nobody asks them
// anything; they are always overheard. They were told not to say what they guard, and they would not know what to say.
import { E } from '../../core/engine';
import { plain } from '../../actors/cast';
import type { Look, Painter } from '../../actors/character';
import { neighbours, type Ctx, type Day } from './who';
import { overheard } from './telling';
import { give, sandwich } from './carried';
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
const sailor = (o: Partial<Look> & Pick<Look, 'skin' | 'hair' | 'h'>): Look => ({
  age: 20,
  fem: 0,
  build: 1,
  hat: { s: 'beanie', c: '#1a2234', c2: '#1a2234' },
  top: { p: plain('#8ea4b8'), fit: 0.35, collar: 'shirt', collarC: '#8ea4b8' },
  jacket: { p: peacoat, sp: plain('#1f2a40'), fit: 0.75, open: 0.1, collar: 'flat', collarC: '#18213a', hem: -0.06 },
  pants: { p: plain('#22314a'), fit: 0.6 },
  shoes: { c: '#15120f', sole: '#0c0a08', t: 'boot' },
  lod: 0.6,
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
    light: 'dam',
    look: sailor({ name: 'Pete Ochoa', h: 1.7, skin: '#a8744c', blush: '#985844', brow: '#1c1410', eye: '#33200f', lips: '#8c4c3e', hair: { s: 'crop', c: '#1c1410' }, seed: 2011 }), // prettier-ignore
    days: {
      mon: { at: [40.5, -5.6], yaw: 0.35, do: 'watch' },
      fri: { at: [26.2, -8.9], yaw: -1.3, do: 'eat' },
      sat: { at: [59.4, -5.8], yaw: 1.3, do: 'stand' },
      week: { at: [26.2, -8.9], yaw: -1.3, do: 'eat' },
    },
    dress: ({ a, day }) => {
      if (day === 'fri' || day === 'week') give(a, 'R', sandwich(), { up: 1.4, carry: 'lantern' });
    },
    here: talk,
  },
  {
    id: 'krug',
    name: 'Lyle Krug',
    job: 'The other half.',
    c: '#c0b8e0',
    p: 0.73,
    light: 'dam',
    look: sailor({ name: 'Lyle Krug', h: 1.89, age: 19, build: 0.88, skin: '#f0cdb8', blush: '#dc8a78', brow: '#c8a068', eye: '#6a8cb0', nose: 1.14, hair: { s: 'crop', c: '#d8b880' }, freckles: true, seed: 1911 }), // prettier-ignore
    days: {
      mon: { at: [41.6, -5.6], yaw: -0.35, do: 'watch' },
      fri: { at: [25.0, -8.7], yaw: 1.5, do: 'eat' },
      sat: { at: [60.5, -5.6], yaw: -1.5, do: 'stand' },
      week: { at: [25.0, -8.7], yaw: 1.5, do: 'eat' },
    },
    dress: ({ a, day }) => {
      if (day === 'fri' || day === 'week') give(a, 'R', sandwich(), { up: 1.4, carry: 'lantern' });
    },
    here: talk,
  },
);
