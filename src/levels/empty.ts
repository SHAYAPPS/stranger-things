import { World } from '../core/world';
import { mat } from '../gfx/materials';
import * as N from '../kit/int';
/** a bare room that stands in for a place nobody has built yet */
export function emptyRoom(name: string, _v: string) {
  const w = new World(0),
    H = 2.8,
    wall = mat('plaster');
  w.name = name;
  w.env = {
    interior: true,
    bg: '#0a0c0e',
    fog: { c: '#12161a', d: 0.02, max: 0.8 },
    hemi: { s: '#c8ccd0', g: '#8a7a64', i: 1.2 },
    env: 0.5,
    amb: 'house',
    surface: 'wood',
    post: { exposure: 1.05 },
  };
  w.phys.height = () => -2;
  w.phys.bounds = [-5.2, -4.2, 5.2, 4.2];
  N.floor(w, -5, -4, 5, 4, 0, mat('parquet'), '#c8a880');
  N.ceil(w, -5, -4, 5, 4, H, wall, '#d8d0c0');
  N.wall(w, -5, -4, 5, -4, H, { in_: wall, ic: '#d8c8a8' });
  N.wall(w, 5, -4, 5, 4, H, { in_: wall, ic: '#d8c8a8' });
  N.wall(w, 5, 4, -5, 4, H, { in_: wall, ic: '#d8c8a8' });
  N.wall(w, -5, 4, -5, -4, H, { in_: wall, ic: '#d8c8a8' });
  N.lamp(w, [0, H, 0, 0], 'ceil', { i: 18, r: 9, on: true });
  w.mark('start', 0, 2, Math.PI);
  w.b.build(w.scene);
  return w;
}
