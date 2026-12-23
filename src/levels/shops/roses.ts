// Rose's: flowers and gifts
import type { World } from '../../core/world';
import { lit, plain, type Lot, type When } from './shell';
export const roses = (w: World, l: Lot, v: When) =>
  plain(w, l, {
    lit: lit(v) && v !== 'dusk',
    asleep: v === 'final',
    ...{
      name: 'Rose’s',
      sub: 'flowers & gifts',
      w: 7,
      bg: '#7a3a4a',
      aw: ['#7a3a4a', '#f0e6d8'],
      show: 'roses',
      glass: ['Rose’s', 'say it with asters'],
      card: 'Out back|with the mums',
    },
  });
