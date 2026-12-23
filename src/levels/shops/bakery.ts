// Bay Bakery
import type { World } from '../../core/world';
import { lit, plain, type Lot, type When } from './shell';
export const bakery = (w: World, l: Lot, v: When) =>
  plain(w, l, {
    lit: lit(v) && v !== 'dusk',
    asleep: v === 'final',
    ...{ name: 'Bay Bakery', w: 8.6, bg: '#c8a05a', fg: '#2a1c10', aw: ['#f0e6d0', '#c8a05a'], show: 'bakery', card: 'Sold out|come at 6 am' },
  });
