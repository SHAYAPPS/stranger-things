// Marrow Lanes: bowling
import type { World } from '../../core/world';
import { lit, plain, type Lot, type When } from './shell';
export const lanes = (w: World, l: Lot, v: When) =>
  plain(w, l, {
    lit: lit(v),
    asleep: v === 'final',
    ...{
      name: 'Marrow Lanes',
      sub: 'bowling',
      w: 11,
      bg: '#23405e',
      neon: ['Bowl', '#ffb03a'],
      brick: '#a8b0b4',
      fl: 1,
      show: 'lanes',
      card: 'Leagues at 6|be on time',
    },
  });
