// Peltier & Son: watches and clocks
import type { World } from '../../core/world';
import { lit, plain, type Lot, type When } from './shell';
export const peltier = (w: World, l: Lot, v: When) =>
  plain(w, l, { lit: lit(v), ...{ name: 'Peltier & Son', sub: 'watches. clocks. repairs', w: 8, bg: '#3c3a2c', brick: '#d8b090' } });
