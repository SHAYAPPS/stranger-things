// Marrow Dam. Three places: the corridors behind the wall, the shaft with the bell, and the road along the top.
import type { World } from '../../core/world';
import { gate } from './gate';
import { inside } from './inside';
import { shaft } from './shaft';
import type { DamV } from './shared';
export type { DamV } from './shared';
export { damLife, gusSpeaks, lampTest } from './life';
export function dam(v: DamV): World {
  return v === 'inside' ? inside() : v === 'shaft' ? shaft() : gate();
}
