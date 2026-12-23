// Who throws a shadow. A shadow costs as much as the thing itself, so it is thrown by what is big, and by a few plain boxes in place of what is made of
// many small pieces.
import type { Builder } from '../gfx/builder';
import type { Material } from 'three';
import { mat } from '../gfx/materials';
/** run f without shadows: small things do not need them */
export const small = (b: Builder, f: () => void) => {
  const c = b.cast;
  b.cast = false;
  f();
  b.cast = c;
};
/** Timber out of doors: grain and no joints, one surface for the whole town. `mat('plank')` is a floor, eight boards wide: on a post its joints look like bamboo */
export const timber = () => mat('wood', { rough: 1.25, color: '#d8cfc2', key: 'timber' });
let ghost: Material | null = null;
/**
 * Draw f without shadows, and let these boxes throw one instead. Nobody sees them; they lie inside the thing: [x, y of the bottom, z, width, height, depth]
 *
 *     shade(b, [[0, 0.3, 0, 1.8, 0.5, 4.8], [0, 0.8, -0.3, 1.5, 0.5, 2.4]], () => carBody(b, 'sedan', '#6a7a4a'));
 */
export function shade(b: Builder, boxes: number[][], f?: () => void) {
  const c = b.cast,
    r = b.recv;
  if (!ghost) {
    ghost = mat(null, { rough: 1, key: 'ghost' });
    ghost.colorWrite = ghost.depthWrite = false;
    /* drawn into the shadow and nowhere else: an empty range costs neither a call nor a triangle */
    ghost.onBeforeRender = (_r, _s, _c, geo, o) => {
      geo.drawRange.count = -1;
      if (o.userData.ghost) return;
      o.userData.ghost = true;
      o.onBeforeShadow = () => void (geo.drawRange.count = Infinity);
    };
  }
  if (c) {
    b.recv = false;
    b.use(ghost);
    for (const [x, y, z, w, h, d] of boxes) b.box(x, y, z, w, h, d);
    b.recv = r;
  }
  b.cast = false;
  f?.();
  b.cast = c;
}
/**
 * A box of which only some sides are ever seen, two triangles for each: 'f'ront, bac'k', 'l'eft (+x), 'r'ight, 't'op, 'b'ottom.
 * For what there are hundreds of: window frames, fence boards, planks. The grain of `timber` runs along the longer side
 */
export function lath(b: Builder, x: number, y: number, z: number, w: number, h: number, d: number, sides = 'flrt') {
  const r = x - w / 2,
    l = x + w / 2,
    f = z + d / 2,
    k = z - d / 2,
    t = y + h,
    /* the first side of a quad is the way the grain goes */
    grain = b.g.mat === timber(),
    q = (turn: boolean, p: number[][]) => (grain && turn ? b.quad(p[1], p[2], p[3], p[0]) : b.quad(p[0], p[1], p[2], p[3]));
  // prettier-ignore
  for (const s of sides)
    if (s === 'f') q(h > w, [[r, y, f], [l, y, f], [l, t, f], [r, t, f]]);
    else if (s === 'k') q(h > w, [[l, y, k], [r, y, k], [r, t, k], [l, t, k]]);
    else if (s === 'l') q(h > d, [[l, y, f], [l, y, k], [l, t, k], [l, t, f]]);
    else if (s === 'r') q(h > d, [[r, y, k], [r, y, f], [r, t, f], [r, t, k]]);
    else if (s === 't') q(d > w, [[r, t, f], [l, t, f], [l, t, k], [r, t, k]]);
    else q(d > w, [[r, y, k], [l, y, k], [l, y, f], [r, y, f]]);
}
