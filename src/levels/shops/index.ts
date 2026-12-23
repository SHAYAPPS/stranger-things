// Main Street, lot by lot. North side (side 1) looks at the lake, south side (-1) looks at the hill.
// A lot is either `plain` (a front with nothing behind it) or a function from its own file (somewhere you can go in).
import type { World } from '../../core/world';
import { F } from '../../kit/signs';
import { plain, type Lot, type When } from './shell';
import { arcade } from './arcade';
import { hall } from './hall';
import { reel } from './reel';
import { vista } from './vista';
type Build = (w: World, l: Lot, v: When) => unknown;
/** signs and shop windows are lit after dark, unless the whole town has gone out */
export const lit = (v: When) => v !== 'day' && v !== 'dusk' && v !== 'final';
const front =
  (o: Parameters<typeof plain>[2]): Build =>
  (w, l, v) =>
    plain(w, l, { lit: lit(v), ...o });
export const LOTS: [id: string, x: number, side: 1 | -1, build: Build][] = [
  // ---- north side
  ['drugs', -54, 1, front({ name: 'Lund’s Drugs', w: 9, bg: '#2f5a4a', aw: ['#2f5a4a', '#e8e0cc'], neon: ['Rx', '#58e0a8'], goods: 'round' })],
  ['hardware', -44.6, 1, front({ name: 'Kivela’s Hardware', w: 9, bg: '#8c2f24', brick: '#e8c8b0', goods: 'box', aw: null })],
  [
    'heron',
    -34.4,
    1,
    front({
      name: 'Blue Heron',
      sub: 'diner. pie all day',
      w: 11,
      bg: '#23405e',
      fg: '#f4e6c8',
      fl: 1,
      neon: ['Open', '#ff7a5c'],
      brick: '#b8c4c8',
      aw: ['#23405e', '#e8e0cc'],
    }),
  ],
  ['peltier', -24.2, 1, front({ name: 'Peltier & Son', sub: 'watches. clocks. repairs', w: 8, bg: '#3c3a2c', brick: '#d8b090' })],
  ['vista', -7, 1, vista],
  ['current', 18, 1, front({ name: 'Marrow Current', sub: 'your daily since 1889', w: 9, bg: '#1c1f22', brick: '#c8b49c', font: F.cap })],
  ['arcade', 34, 1, arcade],
  ['pinestar', 45.4, 1, front({ name: 'Pine Star', sub: 'five & dime', w: 4.6, bg: '#2f5a5a', fl: 2 })],
  ['hall', 56, 1, hall],
  // ---- south side
  ['bank', -54, -1, front({ name: 'Superior Savings', w: 9, bg: '#3c4a54', brick: '#d8d0c0', wall: 'stone' })],
  ['roses', -44, -1, front({ name: 'Rose’s', sub: 'flowers & gifts', w: 7, bg: '#7a3a4a', aw: ['#7a3a4a', '#f0e6d8'], goods: 'pumpkin' })],
  [
    'soundbarn',
    -35.4,
    -1,
    front({ name: 'Sound Barn', sub: 'records. tapes. hi-fi', w: 9, bg: '#d9782a', fg: '#1c1712', neon: ['Tapes', '#58c8ff'], brick: '#c8a890' }),
  ],
  ['cleaners', -26, -1, front({ name: 'Ideal Cleaners', w: 8, bg: '#4a7a7a', aw: ['#4a7a7a', '#efe8d6'] })],
  ['lanes', -16, -1, front({ name: 'Marrow Lanes', sub: 'bowling', w: 11, bg: '#23405e', neon: ['Bowl', '#ffb03a'], brick: '#a8b0b4', fl: 1 })],
  ['barber', -5.4, -1, front({ name: 'Toivo’s', sub: 'barber', w: 7, bg: '#efe2c4', fg: '#8c2f24' })],
  ['reel', 3.4, -1, reel],
  ['hobby', 12.6, -1, front({ name: 'The Hobby Horse', sub: 'toys & models', w: 8.6, bg: '#8c2f24', aw: ['#e8b84a', '#8c2f24'] })],
  ['bakery', 22, -1, front({ name: 'Bay Bakery', w: 8.6, bg: '#c8a05a', fg: '#2a1c10', aw: ['#f0e6d0', '#c8a05a'], goods: 'round' })],
  ['dentist', 31.4, -1, front({ name: 'Dr. Aalto', sub: 'dentist', w: 8.6, bg: '#5a6a5c' })],
  ['loan', 41, -1, front({ name: 'Lake Loan', w: 8.6, bg: '#4a3a2c', neon: ['Cash', '#ffd23a'] })],
  ['vfw', 50.6, -1, front({ name: 'VFW Post 1913', w: 8.6, bg: '#23405a', fl: 1 })],
];
export function mainStreet(w: World, v: When) {
  for (const [, x, side, build] of LOTS) build(w, { x, side }, v);
}
