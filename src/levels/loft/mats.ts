// The materials both floors share. Same material, same draw call: use these before you make a new one.
import * as THREE from 'three';
import { glow, mat } from '../../gfx/materials';
export const M = {
  /** bare wood with a long grain: beams, boards, ladder */
  wood: () => mat('wood', { rough: 0.8, bump: 0.35 }),
  /** old upright boards with gaps between them */
  board: () => mat('board', { rough: 1, bump: 0.8 }),
  /** the underside of the roof */
  plank: () => mat('plank', { rough: 1, bump: 0.7 }),
  paint: () => mat(null, { rough: 0.55, key: 'ipaint' }),
  dark: () => mat(null, { rough: 0.45, key: 'iblack' }),
  chrome: () => mat(null, { rough: 0.2, metal: 0.95 }),
  steel: () => mat('metal', { rough: 0.75 }),
  rust: () => mat('rust', { rough: 1, bump: 0.6 }),
  cloth: () => mat('fabric', { rough: 1 }),
  /** cloth that is seen from both sides */
  drape: () => mat('curtain', { side: THREE.DoubleSide, rough: 1, bump: 0.4 }),
  card: () => mat('kraft', { rough: 1 }),
  rubber: () => mat(null, { rough: 0.92, key: 'rubber' }),
  concrete: () => mat('concrete', { rough: 1, bump: 0.5 }),
  wall: () => mat('plaster', { rough: 1, bump: 0.15 }),
  glass: () => mat(null, { rough: 0.05, transparent: true, opacity: 0.32, env: 2.4, key: 'tumbler' }),
  /** everything that shines by itself and never changes: tint it, brighter than white if you like */
  shine: () => (shineM ??= glow('#ffffff', 1, { vc: true })),
};
let shineM: THREE.Material | null = null;
/** a colour, `k` times as bright */
export const lit = (c: string, k: number) => new THREE.Color(c).multiplyScalar(k);
