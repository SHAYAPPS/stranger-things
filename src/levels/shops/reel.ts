// Second Reel, the video rental
import type { World } from '../../core/world';
import * as I from '../../kit/int';
import { mat } from '../../gfx/materials';
import { shell, type Lot, type When } from './shell';
export function reel(w: World, l: Lot, v: When) {
  const lit = v !== 'final',
    dark = v !== 'day' && v !== 'dusk';
  shell(
    w,
    l,
    {
      id: 'reel',
      name: 'Second Reel',
      sub: 'video rental',
      w: 8.6,
      bg: '#1f3b38',
      brick: '#e8d0b8',
      lit,
      dark,
      open: v !== 'final',
      floor: mat('carpet'),
      floorCol: '#5a4a6a',
      surf: 'carpet',
      door: -2.6,
      exposure: 1.15,
    },
    (b, c) => {
      I.table(w, [1, 0, -4, 0]);
      I.tube(w, 0, c.H, -3, 0, { tag: 'reel', on: lit });
      I.tube(w, 0, c.H, -6.4, 0, { tag: 'reel', on: lit });
      void b;
    },
  );
}
