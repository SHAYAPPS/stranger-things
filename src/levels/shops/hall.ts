// Marrow Town Hall
import type { World } from '../../core/world';
import { mat } from '../../gfx/materials';
import * as X from '../../kit/ext';
import { board, F } from '../../kit/signs';
import { PI } from '../../core/util';
import { FRONT, type Lot, type When } from './shell';
export function hall(w: World, l: Lot, v: When) {
  const b = w.b,
    lm = v !== 'day' && v !== 'dusk' && v !== 'final';

  b.push().t(l.x, 0.14, FRONT[l.side] - 0.8);
  b.use(mat('stone'), '#d8d2c0');
  b.box(0, -0.3, -6, 18, 8.4, 12);
  b.solid(0, -1, -6, 18, 10, 12);
  b.use(mat('concrete'), '#e8e2d4');
  for (let i = 0; i < 4; i++) b.box(0, 0, 1.6 - i * 0.35, 7 - i * 0.4, 0.17 * (i + 1), 0.4);
  /* the steps can be climbed, and the columns are not made of air */
  w.phys.ramp(l.x, FRONT[l.side] - 0.8 + 1.15, 7, 1.3, 0.14 + 0.68, 0.14);
  b.box(0, 0, 0.18, 5.8, 0.68, 0.36);
  b.solid(0, -0.2, 0.2, 7, 0.88, 0.6);
  for (const k of [-2.6, -0.9, 0.9, 2.6]) {
    b.cyl(k, 0.68, 0.45, 0.26, 0.22, 4.4, 16, { solid: { nocam: true } });
    b.box(k, 5.05, 0.45, 0.62, 0.16, 0.62);
  }
  b.box(0, 5.2, 0.35, 7, 0.75, 1.5);
  b.push().t(0, 5.95, 0);
  b.prism(
    [
      [-3.6, 0],
      [3.6, 0],
      [0, 1.35],
    ],
    -0.4,
    1.1,
  );
  b.pop();
  board(b, 0, 5.57, 1.12, 5.4, 0.5, 'Marrow Town Hall', { bg: '#d8d2c0', fg: '#3a3428', frame: null, font: F.cap });
  X.door_(b, 0, 0.68, 0.06, '#4a3222', { w: 1.7, h: 2.7, glass: true, lit: lm });
  for (const s of [1, -1])
    for (const q of [5.4, 7.6])
      for (const f of [1.4, 4.6])
        X.window_(b, w, s * q, f, 0.045, 1.2, 2, { trim: '#e8e2d4', lit: lm && q === 5.4 && f < 2 ? '#8a7a4a' : undefined, tag: 'shop' });
  b.pop();
  w.mark('hall', l.x, -17, PI, 0.14);
}
