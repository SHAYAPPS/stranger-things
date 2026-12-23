// Dr. Vale's clipboard: hardboard, a clip that has lost its shine, and thirty-six Octobers under it.
import * as THREE from 'three';
import type { Actor } from '../../actors/actor';
import { rng } from '../../core/util';
import { Builder } from '../../gfx/builder';
import * as T from './stuff';
/** put it into somebody's left hand. With `a.busy('write')` they write on it, standing in the open or at a counter. `a.drop('L')` takes it away */
export function clipboard(a: Actor) {
  const o = a.hold('pad', 'L')!,
    b = new Builder(),
    r = rng(36);
  b.cast = false;
  b.use(T.pnt(), '#6e4a2c');
  b.box(0, -0.002, 0, 0.228, 0.004, 0.318, { r: 0.0018 });
  /* what is under the top sheet, and has been for a while */
  for (let i = 0; i < 4; i++)
    b.push()
      .t(r.r(-0.002, 0.002), 0.0022 + i * 0.0012, -0.008 + r.r(-0.002, 0.002))
      .ry(r.r(-0.012, 0.012))
      .col(['#d8ccac', '#e0d6bc', '#e6dec8', '#f0ead8'][i])
      .box(0, 0, 0, 0.21, 0.0012, 0.276)
      .pop();
  const y = 0.0076,
    ln = (x: number, z: number, w: number, d: number, c: string) => {
      b.col(c);
      b.box(x, y, z, w, 0.0003, d);
    };
  /* a printed form: a heading, lines, and figures in pencil on the first twelve */
  ln(-0.034, -0.128, 0.11, 0.006, '#4a5058');
  ln(0.07, -0.128, 0.04, 0.003, '#8a9098');
  for (let i = 0; i < 17; i++) {
    const z = -0.108 + i * 0.0142;
    ln(0, z, 0.186, 0.0007, '#a8b4c0');
    if (i < 12) {
      ln(-0.066 + r.r(0, 0.004), z - 0.005, r.r(0.026, 0.044), 0.0028, '#6a665e');
      ln(0.058, z - 0.005, r.r(0.014, 0.03), 0.0032, '#5a564e');
    }
  }
  b.use(T.chr(), '#a8a498');
  b.box(0, 0.003, -0.148, 0.1, 0.012, 0.022, { r: 0.003 });
  b.box(0, 0.013, -0.156, 0.06, 0.007, 0.008, { r: 0.002 });
  const g = b.build();
  /* it lies on the open hand with the clip away from him. With his arm down it hangs beside his leg */
  g.position.set(-0.05, 0.012, 0.045);
  g.rotation.y = -2.34;
  o.clear();
  o.add(g);
  o.traverse((m: THREE.Object3D) => (m.matrixAutoUpdate = true));
  return o;
}
