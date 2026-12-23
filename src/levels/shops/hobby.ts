// The Hobby Horse: toys and models
import type { World } from '../../core/world';
import { lit, plain, type Lot, type When } from './shell';
export const hobby = (w: World, l: Lot, v: When) =>
  plain(w, l, { lit: lit(v), ...{ name: 'The Hobby Horse', sub: 'toys & models', w: 8.6, bg: '#8c2f24', aw: ['#e8b84a', '#8c2f24'] } });
