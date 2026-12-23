// What the person behind the camera does with the focus ring.
import * as THREE from 'three';
import type { World } from '../core/world';
const v = new THREE.Vector3();
/**
 * How far away to focus. `d` is how far it is to what the shot is looking at. A shot of a face often looks a little past it, at a shoulder or
 * between two people: then the focus is on the face, the nearest one to where the lens points, as long as it is nearly there anyway
 */
export function focus(w: World | null, c: THREE.PerspectiveCamera, d: number, range: number) {
  if (!w || d > 9) return d;
  let best = d,
    m = 1e9;
  c.updateMatrixWorld();
  const ty = Math.tan((c.fov * Math.PI) / 360),
    tx = ty * c.aspect;
  for (const a of w.actors) {
    if (!a.headPos || !a.root?.visible) continue;
    const q = v.copy(a.headPos()).applyMatrix4(c.matrixWorldInverse),
      l = -q.z;
    if (l < 0.35 || l > 9) continue;
    const off = Math.hypot(q.x / (l * tx), q.y / (l * ty)),
      gap = Math.abs(l - d);
    if (off > 0.95 || gap > 0.45 + range * 0.3) continue;
    if (off + gap * 0.8 < m) {
      m = off + gap * 0.8;
      best = l;
    }
  }
  return best;
}
