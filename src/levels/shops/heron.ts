// The Blue Heron: diner, and the place the whole town ends up in
import type { World } from '../../core/world';
import { lit, plain, type Lot, type When } from './shell';
export const heron = (w: World, l: Lot, v: When) =>
  plain(w, l, {
    lit: lit(v),
    ...{
      name: 'Blue Heron',
      sub: 'diner. pie all day',
      w: 11,
      bg: '#23405e',
      fg: '#f4e6c8',
      fl: 1,
      neon: ['Open', '#ff7a5c'],
      brick: '#b8c4c8',
      aw: ['#23405e', '#e8e0cc'],
    },
  });
