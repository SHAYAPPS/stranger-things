// Noises that belong to a place and not to a scene.
import type * as THREE from 'three';
import { A } from '../../core/audio';
import type { World } from '../../core/world';
/**
 * A thing that makes its own noise for as long as the level is open: `w.sound`, as the handbook's page about sound promises it.
 * `label` is what June writes on a tape. Silent until that call is there
 */
export const hums = (w: World, n: string, p: THREE.Vector3, label: string) => void (w as any).sound?.(n, p, label, { loop: n });
/** a loop with a volume of its own, gone when the level is */
export function din(w: World, n: string, rate = 1) {
  const l = A.loop(n, { v: 0 });
  l.rate(rate);
  w.disposables.push({ dispose: () => l.stop(0.5) });
  return l;
}
