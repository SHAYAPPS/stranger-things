// Main Street, lot by lot. North side (side 1) looks at the lake, south side (-1) looks at the hill.
// A lot is either `plain` (a front with nothing behind it) or a function from its own file (somewhere you can go in).
import type { Vector3 } from 'three';
import type { LightDef, World } from '../../core/world';
import { F } from '../../kit/signs';
import { lit, plain, type Lot, type When } from './shell';
import type { Day } from '../../kit/current';
import { arcade } from './arcade';
import { hall } from './hall';
import { reel } from './reel';
import { heron } from './heron';
import { hardware } from './hardware';
import { peltier } from './peltier';
import { pinestar } from './pinestar';
import { soundbarn } from './soundbarn';
import { lanes } from './lanes';
import { barber } from './barber';
import { hobby } from './hobby';
import { bakery } from './bakery';
import { roses } from './roses';
import { vista } from './vista';
type Build = (w: World, l: Lot, v: When, day?: Day) => unknown;
/** `early`: shut and dark by the time the sun is down. The rest of the street keeps its lights on until six */
const front =
  (o: Parameters<typeof plain>[2], early = false): Build =>
  (w, l, v, day) =>
    plain(w, l, { lit: lit(v) && !(early && v === 'dusk'), asleep: v === 'final', day, ...o });
/** the picture house and the arcade switch their signs on at dusk, before the street lamps */
const atDusk =
  (f: Build): Build =>
  (w, l, v) =>
    f(w, l, v === 'dusk' ? 'night' : v);
const SOON: Partial<Record<Day, string>> = { mon: 'Wednesday', tue: 'Thursday', wed: 'Friday', thu: 'Saturday', fri: 'Monday', sat: 'Monday' };
export const LOTS: [id: string, x: number, side: 1 | -1, build: Build][] = [
  // ---- north side
  [
    'drugs',
    -54,
    1,
    front({
      name: 'Lund’s Drugs',
      w: 9,
      bg: '#2f5a4a',
      aw: ['#2f5a4a', '#e8e0cc'],
      neon: ['Rx', '#58e0a8'],
      show: 'drugs',
      card: 'Back at 4|ring twice',
    }),
  ],
  ['hardware', -44.6, 1, hardware],
  ['heron', -34.4, 1, heron],
  ['peltier', -24.2, 1, peltier],
  ['vista', -7, 1, atDusk(vista)],
  [
    'current',
    18,
    1,
    front({
      name: 'Marrow Current',
      sub: 'your daily since 1889',
      w: 9,
      bg: '#1c1f22',
      brick: '#c8b49c',
      font: F.cap,
      show: 'current',
      card: 'On deadline|knock loudly',
    }),
  ],
  ['arcade', 34, 1, atDusk(arcade)],
  ['pinestar', 44.5, 1, pinestar],
  ['hall', 56, 1, hall],
  // ---- south side
  [
    'bank',
    -54,
    -1,
    front(
      {
        name: 'Superior Savings',
        w: 9,
        bg: '#3c4a54',
        brick: '#d8d0c0',
        wall: 'stone',
        show: 'bank',
        glass: ['Superior Savings', 'since 1902'],
        card: 'Closed at 3|as ever',
      },
      true,
    ),
  ],
  ['roses', -44, -1, roses],
  ['soundbarn', -35.4, -1, soundbarn],
  [
    'cleaners',
    -26,
    -1,
    /* it is always open the day after tomorrow */
    (w, l, v, day = 'mon') =>
      front(
        {
          name: 'Ideal Cleaners',
          w: 8,
          bg: '#4a7a7a',
          aw: ['#4a7a7a', '#efe8d6'],
          show: 'cleaners',
          card: 'Steam trouble|open ' + (SOON[day] || 'Thursday'),
        },
        true,
      )(w, l, v, day),
  ],
  ['lanes', -16, -1, lanes],
  ['barber', -5.4, -1, barber],
  ['reel', 3.4, -1, reel],
  ['hobby', 12.6, -1, hobby],
  ['bakery', 22, -1, bakery],
  [
    'dentist',
    31.4,
    -1,
    front(
      {
        name: 'Dr. Aalto',
        sub: 'dentist',
        w: 8.6,
        bg: '#5a6a5c',
        show: 'dentist',
        glass: ['Dr. S. Aalto', 'please come in'],
        card: 'With a patient|(you can hear)',
      },
      true,
    ),
  ],
  ['loan', 41, -1, front({ name: 'Lake Loan', w: 8.6, bg: '#4a3a2c', neon: ['Cash', '#ffd23a'], show: 'loan', card: 'Gone fishing|with your rod' })],
  [
    'vets',
    50.6,
    -1,
    front({ name: 'Marrow Veterans’ Hall', sub: 'fish fry Fridays', w: 8.6, bg: '#23405a', fl: 1, show: 'vets', card: 'Members and|anybody hungry' }),
  ],
];
/** one front, as the town knows it */
export interface Front {
  id: string;
  x: number;
  side: 1 | -1;
  /** the window, the neon, the rooms upstairs */
  lights: LightDef[];
  /** in front of the door, in the world. Nothing for the picture house and the town hall, which have steps of their own */
  door?: Vector3;
  W: number;
  D: number;
  H: number;
  /** somewhere you can go in */
  open: boolean;
}
export function mainStreet(w: World, v: When, day?: Day): Front[] {
  const all: Front[] = [];
  /* in the last night everything that can shine is there, and dark */
  w.obj.asleep = v === 'final';
  for (const [id, x, side, build] of LOTS) {
    const n = w.lights.length,
      f: any[] = (w.obj.fronts ||= []),
      k = f.length;
    build(w, { x, side }, v, day);
    const q = f[k],
      lights = w.lights.slice(n).filter((l) => l.tag === 'shop');
    all.push({ id, x, side, lights, door: q?.door, W: q?.W ?? 0, D: w.obj[id]?.D ?? q?.D ?? 0, H: q?.H ?? 0, open: !!w.obj[id]?.room });
  }
  return all;
}
