// How a body rolls a ball: two hands before the chest, one arm back, two steps, and the other arm out so that nobody falls over.
import type * as THREE from 'three';
import type { Actor } from '../../actors/actor';
import { lerp, smooth, V } from '../../core/util';
import type { Alley } from './bowl';
import { R } from './hall';
import { FOUL } from './oil';
/** where the feet are while one thinks about it */
export const Z0 = FOUL + 1.62;
export class Arm {
  constructor(
    public a: Actor,
    public L: Alley,
  ) {}
  get shoulder() {
    return this.a.B.bones.upR.getWorldPosition(V());
  }
  get chest() {
    const a = this.a,
      h = a.look.h;
    return V(a.pos.x + 0.05, a.pos.y + h * 0.685, a.pos.z - 0.135 * h - R * 0.72);
  }
  /** both hands on the ball, wherever it is */
  grip() {
    const p = this.L.b.p,
      T = this.a.an.reach;
    T.R = V(p.x + R * 0.92, p.y - R * 0.35, p.z + 0.03);
    T.L = V(p.x - R * 0.92, p.y - R * 0.35, p.z + 0.03);
  }
  /** from where it lies into the arms. k 0..1 */
  lift(from: THREE.Vector3, k: number) {
    const b = this.L.b.p;
    b.lerpVectors(from, this.chest, smooth(0, 1, k));
    b.y += 0.12 * Math.sin(k * Math.PI);
    this.L.place();
    if (k > 0.02) this.grip();
  }
  carry(dt: number) {
    this.L.b.p.lerp(this.chest, 1 - Math.exp(-18 * dt));
    this.L.place();
    this.grip();
  }
  /** k: 0 before the chest, 1 all the way back; a little less than 0 is where one lets go. `off`: how far the ball has left the chest */
  swing(k: number, off = 1) {
    const S = this.shoulder,
      D = this.a.B.dim,
      T = this.a.an.reach,
      len = (D.up + D.lo) * 0.97 + R * 0.75,
      /* from hanging in front to as far back as a shoulder goes */
      th = lerp(0.42, -1.32, Math.max(0, Math.min(1, (k + 0.16) / 1.16))),
      down = V(S.x + 0.045, S.y - Math.cos(th) * len, S.z - Math.sin(th) * len),
      p = this.L.b.p;
    p.lerpVectors(this.chest, down, off);
    p.y = Math.max(p.y, R + 0.02);
    this.L.place();
    T.R = p.clone().addScaledVector(V().subVectors(S, p).normalize(), R * 0.9);
    T.L = off < 0.4 ? V(p.x - R * 0.92, p.y - R * 0.3, p.z + 0.02) : V(S.x - 0.62, S.y - 0.18, S.z - 0.12);
  }
  /** the arm goes on for a moment, as if it could still help */
  after(secs: number) {
    const T = this.a.an.reach,
      S = this.shoulder;
    if (secs < 1.1) T.R = V(S.x - 0.02, S.y - 0.25 + 0.42 * smooth(0, 1, secs / 0.5), S.z - 0.42);
    else delete T.R;
    delete T.L;
  }
}
