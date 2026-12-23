// Main Street, lot by lot. North side (side 1) looks at the lake, south side (-1) looks at the hill.
// A lot is either `plain` (a front with nothing behind it) or a function from its own file (somewhere you can go in).
import type { World } from '../../core/world';
import { F } from '../../kit/signs';
import { lit, plain, type Lot, type When } from './shell';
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
type Build = (w: World, l: Lot, v: When) => unknown;
/** `early`: shut and dark by the time the sun is down. The rest of the street keeps its lights on until six */
const front =
  (o: Parameters<typeof plain>[2], early = false): Build =>
  (w, l, v) =>
    plain(w, l, { lit: lit(v) && !(early && v === 'dusk'), ...o });
/** the picture house and the arcade switch their signs on at dusk, before the street lamps */
const atDusk =
  (f: Build): Build =>
  (w, l, v) =>
    f(w, l, v === 'dusk' ? 'night' : v);
export const LOTS: [id: string, x: number, side: 1 | -1, build: Build][] = [
  // ---- north side
  ['drugs', -54, 1, front({ name: 'Lund’s Drugs', w: 9, bg: '#2f5a4a', aw: ['#2f5a4a', '#e8e0cc'], neon: ['Rx', '#58e0a8'], goods: 'round' })],
  ['hardware', -44.6, 1, hardware],
  ['heron', -34.4, 1, heron],
  ['peltier', -24.2, 1, peltier],
  ['vista', -7, 1, atDusk(vista)],
  ['current', 18, 1, front({ name: 'Marrow Current', sub: 'your daily since 1889', w: 9, bg: '#1c1f22', brick: '#c8b49c', font: F.cap })],
  ['arcade', 34, 1, atDusk(arcade)],
  ['pinestar', 44.5, 1, pinestar],
  ['hall', 56, 1, hall],
  // ---- south side
  ['bank', -54, -1, front({ name: 'Superior Savings', w: 9, bg: '#3c4a54', brick: '#d8d0c0', wall: 'stone' }, true)],
  ['roses', -44, -1, roses],
  ['soundbarn', -35.4, -1, soundbarn],
  ['cleaners', -26, -1, front({ name: 'Ideal Cleaners', w: 8, bg: '#4a7a7a', aw: ['#4a7a7a', '#efe8d6'] }, true)],
  ['lanes', -16, -1, lanes],
  ['barber', -5.4, -1, barber],
  ['reel', 3.4, -1, reel],
  ['hobby', 12.6, -1, hobby],
  ['bakery', 22, -1, bakery],
  ['dentist', 31.4, -1, front({ name: 'Dr. Aalto', sub: 'dentist', w: 8.6, bg: '#5a6a5c' }, true)],
  ['loan', 41, -1, front({ name: 'Lake Loan', w: 8.6, bg: '#4a3a2c', neon: ['Cash', '#ffd23a'] })],
  ['vets', 50.6, -1, front({ name: 'Veterans’ Hall', sub: 'Marrow, since 1946', w: 8.6, bg: '#23405a', fl: 1 })],
];
export function mainStreet(w: World, v: When) {
  for (const [, x, side, build] of LOTS) build(w, { x, side }, v);
}
