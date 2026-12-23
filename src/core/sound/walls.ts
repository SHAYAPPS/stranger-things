// What stands between you and a sound. A wall takes the treble and most of the rest; an open door gives half of it back.
import * as THREE from 'three';
import { E } from '../engine';
import type { World } from '../world';
import { PLACES } from './air';

const d = new THREE.Vector3();
/** how far it is to the first solid thing on the way from `a` to `b`, as a part of the way: 1 is all of it */
const free = (w: World, a: THREE.Vector3, b: THREE.Vector3) => {
  const l = d.subVectors(b, a).length();
  if (l < 0.01) return 1;
  d.divideScalar(l);
  /* a thing is often inside its own box: the last three quarters of a metre do not count */
  return w.phys.ray(a, d, l) / Math.max(0.1, l - 0.75);
};
const open = (w: World, p: THREE.Vector3) => {
  const z = w.zoneAt(p);
  return !!PLACES[z ? (z.amb ?? '') : (w.env.amb ?? '')]?.out;
};
export class Walls {
  /** 0 you stand in the open, 1 every door is shut */ shut = 1;
  private turn = 0;
  private near = 1;
  private seen = 0;
  /** four times a second: can you hear the outside through a door? Eight looks round about, each time a little further round */
  look(w: World, ear: THREE.Vector3) {
    this.turn += 0.31;
    let hit = 0;
    for (let i = 0; i < 8; i++) {
      const a = this.turn + (i * Math.PI) / 4;
      d.set(Math.sin(a), 0, Math.cos(a));
      const l = w.phys.ray(ear, d, 9);
      if (l > 1 && open(w, d.multiplyScalar(l * 0.97).add(ear))) hit = Math.max(hit, 1 - l / 26);
    }
    /* once found it is remembered for a while: a doorway is narrow */
    this.seen = hit > this.seen ? hit : this.seen * 0.86;
    this.near = 1 - 0.55 * this.seen;
    this.shut += (this.near - this.shut) * 0.5;
    return this.shut;
  }
  /** how much wall there is between you and `p`: 0 none, 1 a wall. While a camera of the story is looking, nothing is in the way */
  between(w: World | undefined, ear: THREE.Vector3, p: THREE.Vector3): number {
    if (!w?.phys || (E.shot && E.cine) || ear.distanceToSquared(p) < 1.2) return 0;
    const z = w.zoneAt(p);
    if (z && z === w.zoneAt(ear)) return 0;
    if (free(w, ear, p) >= 1) return 0;
    /* over the furniture? */
    const up = new THREE.Vector3(p.x, p.y + 1.1, p.z);
    if (free(w, ear, up) >= 1) return 0.35;
    return this.shut < 0.8 && !z ? 0.55 : 1;
  }
}
