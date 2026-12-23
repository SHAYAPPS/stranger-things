// Bay Bakery
import type { World } from '../../core/world';
import { lit, plain, type Lot, type When } from './shell';
export const bakery = (w: World, l: Lot, v: When) =>
  plain(w, l, {
    lit: lit(v) && v !== 'dusk',
    ...{ name: 'Bay Bakery', w: 8.6, bg: '#c8a05a', fg: '#2a1c10', aw: ['#f0e6d0', '#c8a05a'], goods: 'round' },
  });
