// Kivela's Hardware
import type { World } from '../../core/world';
import { lit, plain, type Lot, type When } from './shell';
export const hardware = (w: World, l: Lot, v: When) =>
  plain(w, l, { lit: lit(v), ...{ name: 'Kivela’s Hardware', w: 9, bg: '#8c2f24', brick: '#e8c8b0', goods: 'box', aw: null } });
