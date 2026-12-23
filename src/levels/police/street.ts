// Third Street as the police see it: through gold letters, from the back. Nobody walks here; it is only looked at.
import { Builder } from '../../gfx/builder';
import { glow, mat } from '../../gfx/materials';
import { motes } from '../../gfx/fx';
import { parkedCar } from '../../kit/cars';
import { PI, rng } from '../../core/util';
import type { World } from '../../core/world';
import { lampPost } from '../whitlock/outside';
const Y = -0.14;
export function street(w: World, v: 'fri' | 'sat') {
  const keep = w.b,
    b = (w.b = new Builder());
  b.cast = false;
  const wet = v === 'fri',
    road = mat('asphalt', { rough: wet ? 0.42 : 1, env: wet ? 1.5 : 1, key: 'police road ' + v }),
    con = mat('concrete', wet ? { rough: 0.6, env: 1.3, key: 'police walk' } : {}),
    bk = mat('brick'),
    pt = mat(null, { rough: 0.55, key: 'ipaint' }),
    dark = mat(null, { rough: 0.1, env: 2 }),
    warm = glow('#ffcf90', 0.85),
    r = rng(3);
  b.use(con, wet ? '#8a8e90' : '#c8beac');
  b.quad([-16, Y, 5.4], [16, Y, 5.4], [16, Y, 2.6], [-16, Y, 2.6]);
  b.box(0, Y - 0.12, 5.45, 32, 0.125, 0.16);
  b.box(0, Y - 0.12, 13.05, 32, 0.125, 0.16);
  b.quad([-16, Y, 16], [16, Y, 16], [16, Y, 13.1], [-16, Y, 13.1]);
  b.use(road, wet ? '#5a6068' : '#8a8478');
  b.quad([-16, Y - 0.12, 13], [16, Y - 0.12, 13], [16, Y - 0.12, 5.5], [-16, Y - 0.12, 5.5]);
  b.use(pt, wet ? '#a89858' : '#d8c070');
  for (let i = -5; i < 6; i++) b.box(i * 2.9, Y - 0.118, 9.25, 1.4, 0.002, 0.1);
  /* over the road: brick from the summer of 1951, all of it by the same four men */
  const face = (x0: number, x1: number, h: number, col: string, awn: string, lit: boolean) => {
    const c = (x0 + x1) / 2,
      W = x1 - x0;
    b.use(bk, col);
    b.box(c, Y, 19, W, h, 6);
    b.use(pt, '#d8ccb0');
    b.box(c, h - 0.3, 15.95, W, 0.18, 0.16);
    b.box(c, h - 0.12, 15.9, W + 0.06, 0.1, 0.26);
    b.box(c, 2.75, 15.96, W - 0.3, 0.42, 0.1);
    b.use(dark, '#1a2428');
    b.box(c - 0.5, 0.45, 15.97, W - 1.9, 2.0, 0.08);
    b.box(x1 - 0.75, 0, 15.97, 0.84, 2.3, 0.08);
    const n = Math.floor(W / 2);
    for (let i = 0; i < n; i++) {
      const wx = x0 + (i + 0.5) * (W / n);
      b.use(pt, '#d8ccb0');
      b.box(wx, 3.52, 15.93, 1.12, 0.09, 0.16);
      b.box(wx, 4.85, 15.95, 1.08, 0.12, 0.1);
      if (lit && r() < 0.4) b.use(warm);
      else b.use(dark, '#1a2428');
      b.box(wx, 3.6, 15.98, 0.92, 1.25, 0.06);
      b.use(pt, '#d8ccb0');
      b.box(wx, 4.2, 15.95, 0.92, 0.045, 0.03);
      b.box(wx, 3.6, 15.95, 0.03, 1.25, 0.03);
    }
    b.use(mat('curtain', { rough: 1 }), awn);
    b.push().t(c, 2.72, 15.95).rx(-0.5);
    b.box(0, 0, -0.55, W - 0.5, 0.02, 1.15);
    b.pop();
  };
  face(-14, -5.6, 5.6, '#b87a60', '#3f6a5a', wet);
  face(-5.5, 2.4, 6.3, '#a8604c', '#a83a2c', wet);
  face(2.5, 13, 5.2, '#c08a68', '#4a5a7a', wet);
  parkedCar(b, 'cruiser', '#23405a', -3.4, Y - 0.11, 6.75, PI / 2);
  /* our own street lamp, which is off at noon like every honest lamp */
  const our = lampPost(w, 3.9, 5.1, PI, { y: Y, i: 30, tag: 'street', moths: true });
  our.l.on = false;
  for (const p of [our.l.halo, our.l.cone, our.l.decal]) if (p) p.visible = false;
  b.build(w.scene);
  w.b = keep;
  /** one that was not there on Thursday. Hidden until somebody wants it */
  const extra = lampPost(w, -6.4, 13.4, PI, { y: Y, i: 40, tag: 'extra', moths: false, col: '#ffc88c' });
  extra.show(false);
  let rain: ReturnType<typeof motes> | null = null;
  if (wet) {
    rain = motes(420, [16, 6, 8], { c: '#c8d4dc', size: 0.13, vel: [0.35, -8.5, 0.5], swirl: 0.02, kind: 'rain', op: 0.75 });
    rain.follow({ x: 0, y: 2.6, z: 7 } as any);
    w.scene.add(rain);
  }
  return { extra, rain };
}
