// Toivo's: barber
import type { World } from '../../core/world';
import { lit, plain, type Lot, type When } from './shell';
export const barber = (w: World, l: Lot, v: When) =>
  plain(w, l, { lit: lit(v), ...{ name: 'Toivo’s', sub: 'barber', w: 7, bg: '#efe2c4', fg: '#8c2f24' } });
