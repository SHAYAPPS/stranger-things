// What everything inside a house is made of. One material is one draw call, however many things use it: so take these and tint them.
import * as THREE from 'three';
import { PI } from '../core/util';
import { mat, glow } from '../gfx/materials';
import type { Builder } from '../gfx/builder';
import type { World } from '../core/world';
/** where a piece stands: x, y, z and which way its front (+z) is turned */
export type P = [number, number, number, number];
export const wood = (o: any = {}) => mat('wood', { rough: 0.6, bump: 0.4, ...o });
/** polished: a piano, a wardrobe. At full strength the grain breaks every reflection into gold stripes */
export const lacquer = () => mat('wood', { rough: 0.38, bump: 0.16 });
/** painted wood, dull plastic, cardboard */
export const pt = () => mat(null, { rough: 0.55, key: 'ipaint' });
/** china, glaze, enamelled steel, shiny plastic */
export const gloss = () => mat(null, { rough: 0.25, key: 'china' });
/** steel, brass, copper: it is the tint that decides */
export const ch = () => mat(null, { rough: 0.2, metal: 0.95 });
export const blk = () => mat(null, { rough: 0.45, key: 'iblack' });
export const fab = () => mat('fabric', { rough: 1 });
/** cloth you can see from both sides: coats, towels, curtains, blankets */
export const cloth = () => mat('curtain', { side: THREE.DoubleSide, rough: 1 });
/** the same without the folds, for cloth that lies on something: a tablecloth, a pillow, a bedspread */
export const linen = () => mat('fabric', { side: THREE.DoubleSide, rough: 1, bump: 0.45 });
/** thin sheet metal you can see from both sides */
export const tin = () => mat(null, { rough: 0.35, side: THREE.DoubleSide, key: 'enamel' });
export const clear = () => mat(null, { rough: 0.05, transparent: true, opacity: 0.42, env: 2.4, key: 'tumbler' });
export const at = (w: World, p: P, f: (b: Builder) => void) => {
  const b = w.b;
  b.push().t(p[0], p[1], p[2]).ry(p[3]);
  f(b);
  b.pop();
};
/** small things throw no shadow: they cost a third, and nobody misses it */
export const small = (b: Builder, f: () => void) => {
  const c = b.cast;
  b.cast = false;
  f();
  b.cast = c;
};
export const shade = (c: THREE.ColorRepresentation, k: number) => new THREE.Color(c).multiplyScalar(k);
const lits = new Map<string, THREE.Material>();
/** something that shines by itself, one material for each colour and strength. Never dim the material itself: others use it too */
export const lit = (c: string, i = 1) => {
  const k = c + '/' + i;
  let m = lits.get(k);
  if (!m) lits.set(k, (m = glow(c, i)));
  return m;
};
export const ball = (b: Builder, x: number, y: number, z: number, r: number, n = 8) => b.sphere(x, y, z, r, r, r, n, Math.max(4, n - 3));
/** a turned knob whose axis points to +z */
export const dial = (b: Builder, x: number, y: number, z: number, r: number, h = 0.012, n = 12) => {
  b.push()
    .t(x, y, z)
    .rx(PI / 2);
  b.cyl(0, 0, 0, r, r * 0.92, h, n);
  b.pop();
};
/** a small thing at x, y, z turned by yaw, modelled round its own origin */
export const put = (b: Builder, x: number, y: number, z: number, yaw: number, f: () => void) => {
  b.push().t(x, y, z).ry(yaw);
  small(b, f);
  b.pop();
};
