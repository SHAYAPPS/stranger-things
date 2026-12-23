// Trying on the faces for Friday: the camera stands where the mirror would be, and the face goes over the one you have.
import * as THREE from 'three';
import type { Dir } from '../../../story/director';
import type { Actor } from '../../../actors/actor';
import { Builder } from '../../../gfx/builder';
import { E } from '../../../core/engine';
import { Mini } from '../../../story/mini';
import { V } from '../../../core/util';
import { quick, snd } from '../common-b';
import { Steps } from '../leaf';
import { paper } from './paper';
import { mask } from './toys';
export const FACES = ['loon', 'moon', 'cat', 'bear', 'fish'] as const;
export type Face = (typeof FACES)[number];
const EARS: Partial<Record<Face, string>> = { cat: '#d88a3a', bear: '#5a3a24' };
/** a face on somebody's head; take it off again with `.removeFromParent()` */
export function wear(a: Actor, f: Face) {
  const b = new Builder(null),
    k = a.B.hh / 0.262;
  b.cast = false;
  mask(b, paper(), f, 0, 0, 0, k, EARS[f]);
  const g = b.build();
  g.traverse((o) => (o.matrixAutoUpdate = true));
  g.position.set(0, a.B.hh * 0.27, a.B.hh * 0.34);
  a.B.bones.head.add(g);
  return g;
}
class Trying extends Mini<Face> {
  help: [string, string][] = [
    ['A D', 'Another face'],
    ['use', 'Put it back'],
  ];
  private i = 0;
  private st = new Steps();
  private on: THREE.Object3D | null = null;
  constructor(private a: Actor) {
    super(960, 540);
  }
  private put(i: number) {
    this.on?.removeFromParent();
    this.i = (i + FACES.length) % FACES.length;
    this.on = wear(this.a, FACES[this.i]);
    snd('clip', this.a.headPos(), 0.5, 0.7);
    /* it is warm in there, and it smells of paint */
    this.a.do(this.i % 2 ? 'nod' : 'shake');
  }
  start() {
    this.put(0);
  }
  stop() {
    this.on?.removeFromParent();
    super.stop();
  }
  step() {
    const d = this.st.read(this);
    if (this.bot || this.t > 90 || E.input.hit.has('alt')) return this.win(FACES[this.i], 0);
    if (d) this.put(this.i + d);
    else if (this.click) {
      /* with a finger: the edges turn the page, the middle is done */
      const k = E.input.dev === 'touch' ? this.cx / this.W : 0.5;
      if (k < 0.3 || k > 0.7) this.put(this.i + (k < 0.5 ? -1 : 1));
      else this.win(FACES[this.i], 0.1);
    }
  }
  draw() {}
}
/** the player tries on one after the other. Gives back the last one */
export async function tryFaces(s: Dir): Promise<Face | null> {
  const a = E.player.a;
  if (!a || quick(s)) return null;
  let f: Face = 'loon';
  await s.cut(
    async () => {
      const h = a.headPos(),
        y = a.yaw,
        at = V(h.x + Math.sin(y) * 0.98 + Math.cos(y) * 0.1, h.y + 0.05, h.z + Math.cos(y) * 0.98 - Math.sin(y) * 0.1);
      s.shot({ from: at, look: V(h.x, h.y - 0.02, h.z), fov: 34, dur: 6, dof: 0.6, range: 0.8 });
      a.lookAt(at);
      f = await s.mini(new Trying(a));
      a.lookAt(null);
    },
    { skip: false },
  );
  return f;
}
