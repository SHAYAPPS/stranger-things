// Pine Star, the five and dime
import type { World } from '../../core/world';
import { lit, plain, type Lot, type When } from './shell';
export const pinestar = (w: World, l: Lot, v: When) =>
  plain(w, l, {
    lit: lit(v) && v !== 'dusk',
    asleep: v === 'final',
    ...{ name: 'Pine Star', sub: 'five & dime', w: 4.6, bg: '#2f5a5a', fl: 2, show: 'pinestar', card: 'Gone for|change' },
  });
