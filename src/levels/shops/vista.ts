// The Vista, the picture house
import type { World } from '../../core/world';
import { Builder } from '../../gfx/builder';
import { mat, glow } from '../../gfx/materials';
import * as X from '../../kit/ext';
import { board, neon, F } from '../../kit/signs';
import { PI } from '../../core/util';
import { FRONT, type Lot, type When } from './shell';
export function vista(w: World, l: Lot, v: When) {
  const b = w.b,
    lm = v !== 'day' && v !== 'dusk' && v !== 'final';
  b.push().t(l.x, 0.14, FRONT[l.side]);
  b.use(mat('brick'), '#d8a890');
  b.box(0, -0.3, -7, 22, 10, 12);
  b.solid(0, -1, -7, 22, 12, 12);
  for (const s of [1, -1]) {
    b.box(s * 7.6, -0.3, -0.5, 6.8, 10, 1);
  }
  b.box(0, 4.2, -0.5, 9, 5.5, 1);
  b.use(mat('stone'), '#c9bfa8');
  b.box(0, 9.7, -0.4, 22.4, 0.4, 1.4);
  b.use(mat(null, { rough: 0.5 }), '#6a241c');
  b.box(0, 3.1, 1.0, 9.4, 1.35, 2.4, { r: 0.05 });
  board(b, 0, 3.78, 2.23, 9.2, 1.18, 'Lantern Night', {
    sub: 'late show: The Tenant of Pier Nine',
    bg: '#f2ead2',
    fg: '#1c1712',
    font: F.ov,
    wt: 800,
    frame: null,
    lit: lm ? 1.35 : undefined,
  });
  b.use(glow('#ffd28a', lm ? 5 : 0.4));
  for (let i = 0; i < 24; i++) b.sphere(-4.6 + i * 0.4, 3.06, 2.2, 0.045, 0.045, 0.045, 6, 4);
  b.use(mat(null, { rough: 0.5 }), '#8c2f24');
  b.box(0, 4.6, 0.3, 1.5, 6.8, 0.7, { r: 0.08 });
  const nm = neon('V  I  S  T  A', '#ff9a4a', F.cap);
  const q = new Builder();
  q.M.copy(b.M);
  q.use(nm);
  for (const s of [1, -1]) {
    q.push()
      .t(s * 0.77, 8, 0.3)
      .ry((s * PI) / 2)
      .rz(-PI / 2);
    q.pic(0, 0, 0, 6, 0.8);
    q.pop();
  }
  q.push()
    .t(0, 8, 0.67)
    .rz(-PI / 2);
  q.pic(0, 0, 0, 6.2, 1.4);
  q.pop();
  const g = q.build(w.scene);
  const l1 = w.light(0, 5.4, 3.4, '#ff9a5a', 26, 15, { mesh: g.children as any, tag: 'shop' });
  l1.on = lm;
  const l2 = w.light(0, 2.6, 1.6, '#ffd090', 26, 9, { tag: 'shop' });
  l2.on = lm;
  b.use(mat('tile'), '#c8b89a');
  b.box(0, 0, -0.9, 9, 0.02, 2);
  for (let i = 0; i < 4; i++) X.door_(b, -2.4 + i * 1.6, 0, -1.0, '#5a2a1c', { glass: true, lit: lm, w: 1.2, h: 2.3 });
  b.pop();
}
