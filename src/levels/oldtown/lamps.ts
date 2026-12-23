// The lamps on the window sills of the houses you can see into, and the dead ones along the street.
import * as THREE from 'three';
import { Builder } from '../../gfx/builder';
import { glow } from '../../gfx/materials';
import type { LightDef } from '../../core/world';
import * as X from '../../kit/ext';
import { PI } from '../../core/util';
import { type Town, brass, sparks } from './common';
/** a small lamp on a sill: brass foot, glass chimney, no moths. All of them together are two draws (see `lit`) */
export function sill(T: Town, x: number, y: number, z: number) {
  const { b } = T;
  b.use(brass(), '#b89858');
  b.lathe(
    x,
    y,
    z,
    [
      [0.06, 0],
      [0.062, 0.01],
      [0.02, 0.03],
      [0.045, 0.07],
      [0.04, 0.11],
      [0.02, 0.125],
    ],
    10,
  );
  (T.w.obj.sillAt ||= []).push([x, y + 0.19, z]);
}
/** build what `sill` has collected. `w.obj.sills.value` is how bright they are, 0 to 1 */
export function lit(T: Town) {
  const { w } = T,
    at: number[][] = w.obj.sillAt || [];
  if (!at.length) return;
  const q = new Builder(),
    m = glow('#ffc478', 5);
  q.use(m);
  for (const [x, y, z] of at)
    q.lathe(
      x,
      y - 0.065,
      z,
      [
        [0.02, 0],
        [0.034, 0.04],
        [0.026, 0.1],
        [0.018, 0.16],
      ],
      8,
    );
  q.build(w.scene);
  const k = sparks(
      w,
      at.map(([x, y, z]) => [x, y, z, 1.15] as [number, number, number, number]),
      '#ffa850',
      0.9,
    ),
    c = m.color.clone(),
    s = { value: 1 };
  w.obj.sills = s;
  w.ups.push((_, t) => {
    const f = s.value * (0.96 + 0.04 * Math.sin(t * 9 + Math.sin(t * 5)));
    k.value = f;
    m.color.copy(c).multiplyScalar(0.04 + 0.96 * f);
  });
}
/** the five along the road: long dead, except in the last hour */
export function streetLamps(T: Town) {
  const { w, v } = T,
    lamps: LightDef[] = [];
  w.obj.lamps = lamps;
  for (const [x, z, a] of [
    [-4.3, -38, PI / 2],
    [4.3, -17, -PI / 2],
    [-4.3, -1, PI / 2],
    [4.3, 8.5, -PI / 2],
    [-4.6, 21.5, PI / 2],
  ])
    lamps.push(X.streetLamp(w, x, z, a, { on: false, dead: v !== 'hour', tag: 'old', y: 0.1, moths: false }));
  w.mark('fakelamp', 4.4, -9.5, -PI / 2, 0.1);
}
/** a lamp that is off costs four draws for nothing: do not draw what cannot be seen */
export function thrift(T: Town) {
  const { w } = T;
  w.ups.push(() => {
    for (const l of w.lights) {
      const on = l.v > 0.012;
      for (const m of [l.halo, l.cone, l.decal] as (THREE.Object3D | undefined)[]) if (m) m.visible = on;
    }
  });
}
