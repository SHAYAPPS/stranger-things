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
