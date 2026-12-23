// The pole in front of the garage that used to say GAS. Its ring was empty from 1979 on, until two people of twelve had an idea and a dresser whose mirror was
// not doing anything. Ray held the ladder, and did not ask. On a clear October day it throws the sun in at the round window, from three past four to twelve past.
import type { Builder } from '../../gfx/builder';
import { mat } from '../../gfx/materials';
import { TAU, V } from '../../core/util';
import { F, ROUND, Z } from './plan';
/** towards the light that comes in on a Monday at four */
export const GLINT: [number, number, number] = [-0.5, 0.42, 0.76];
const d = V(...GLINT).normalize();
/** the middle of the mirror, in the garage's own frame: front towards +z, the round window in the middle of it */
export const POLE = V(ROUND.x, F + ROUND.y, Z).addScaledVector(d, 6.5 / d.z);
/** the ring the sign hung in */
export const RING = 0.8;
/** the edge of the glass, once round: an arch on top and square feet, the way they made them for bedrooms. `k` 1 is the glass, a little more is the frame */
export const glass = (u: number, k = 1): [number, number] => {
  const s = Math.sin(u * TAU),
    c = Math.cos(u * TAU),
    p = c > 0 ? 0.86 : 0.34;
  return [Math.sign(s) * Math.abs(s) ** p * (0.42 * k), Math.sign(c) * Math.abs(c) ** p * (c > 0 ? 0.52 : 0.46) * k];
};
/** four ends of rope: from the frame to the ring */
export const ROPES = [0.13, 0.37, 0.63, 0.87].map((u) => {
  const [x, y] = glass(u, 1.1),
    r = Math.hypot(x, y);
  return [x, y, (x / r) * RING, (y / r) * RING] as const;
});
/** For the street outside: the pole, the ring and the mirror in real materials. Call it inside the frame in which the garage is built */
export function gasPole(b: Builder) {
  const { x, y, z } = POLE,
    paint = mat(null, { rough: 0.62, key: 'wpaint' });
  b.use(mat('concrete'), '#a8a498').cyl(x, -0.1, z, 0.34, 0.3, 0.26, 12);
  b.use(paint, '#8a4a3a').cyl(x, 0, z, 0.085, 0.065, y - RING, 10);
  b.solid(x, 0, z, 0.3, 3, 0.3, { nocam: true });
  /* it looks at the window */
  b.push()
    .t(x, y, z)
    .ry(Math.PI + Math.atan2(d.x, d.z));
  b.tube(Array.from({ length: 29 }, (_, i) => [Math.sin((i / 28) * TAU) * RING, Math.cos((i / 28) * TAU) * RING, 0]), 0.035, 6, false); // prettier-ignore
  const flat = (k: number, at: number, back = 1) =>
    b.surf(32, 1, (u, q) => {
      const [X, Y] = glass(u, k);
      return [-X * q * back, Y * q, at];
    });
  b.use(mat('wood'), '#6a4028');
  flat(1.12, 0.0);
  flat(1.12, -0.03, -1);
  b.tube(Array.from({ length: 41 }, (_, i) => [...glass(i / 40, 1.1), 0.004]), 0.024, 6, false); // prettier-ignore
  b.sphere(0, 0.61, 0.004, 0.12, 0.045, 0.02, 14, 8);
  b.use(mat(null, { rough: 0.95, key: 'twine' }), '#d8c8a0');
  for (const [a, e, X, Y] of ROPES) b.bar(a, e, 0, X, Y, 0, 0.011, 5);
  b.use(mat(null, { rough: 0.04, metal: 1, env: 1.5, key: 'polemirror' }), '#dfe8ea');
  flat(1, 0.012);
  b.pop();
}
