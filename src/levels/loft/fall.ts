// The whole line goes down in one shot. The camera rides along with the front, from the first piece to the bell: up the books, over the sofa, down the
// hockey stick, over the bridge, once past the lamp. It knows the roof and the furniture, which a camera that only knows the pieces does not.
import * as THREE from 'three';
import { E } from '../../core/engine';
import { clamp, damp, V } from '../../core/util';
import type { Dir } from '../../story/director';
import type { Domino } from './domino';
import { F, type Stand } from './plan';
/** where the camera is when piece i falls: i, x, height over the floor, z, fov, and how many pieces ahead it looks */
const RAIL: [i: number, x: number, y: number, z: number, fov: number, lead: number][] = [
  [0, -0.74, 0.2, 3.55, 36, 2],
  [18, -1.5, 0.26, 3.42, 40, 4],
  [28, -1.98, 0.42, 3.42, 43, 6],
  [44, -2.46, 0.56, 3.08, 46, 7],
  [66, -2.56, 0.98, 2.72, 48, 7],
  [90, -2.62, 1.24, 1.86, 48, 8],
  [112, -2.62, 1.26, 0.92, 46, 9],
  [134, -2.4, 1.26, -0.08, 48, 7],
  [156, -1.6, 1.26, -0.36, 48, 6],
  [178, -0.46, 1.26, -0.3, 47, 7],
  [196, -0.16, 1.2, 0.12, 46, 8],
  [212, 0.04, 1.02, 0.6, 46, 8],
  [226, 0.4, 0.94, 1.12, 46, 12],
  [240, 0.84, 0.5, 1.36, 44, 8],
  [254, 1.04, 0.3, 1.4, 42, 6],
  [268, 1.1, 0.42, 1.44, 44, 6],
  [286, 1.08, 0.74, 1.6, 46, 7],
  [306, 1.0, 0.98, 1.84, 46, 7],
  [328, 1.0, 0.96, 2.24, 46, 7],
  [350, 1.12, 0.9, 2.76, 44, 6],
  [370, 1.3, 0.8, 3.08, 38, 0],
  [396, 1.36, 0.8, 2.94, 42, 0],
  [462, 1.16, 1.04, 2.02, 54, 0],
];
export class Ride {
  /** which piece is falling, with a fraction, and running on after the last one */
  i = 0;
  p = V();
  a = V();
  fov = 40;
  /** how deep the sharp part of the picture is */
  range = 0.7;
  private to = 0;
  private after = 0;
  constructor(private D: Domino) {
    this.set(0);
  }
  /** at once, without travelling */
  set(i: number) {
    this.i = this.to = i;
    this.after = 0;
    this.where(1e9);
    return this;
  }
  /** piece i has just been hit */
  hit(i: number) {
    this.to = i;
  }
  step(dt: number) {
    const end = this.D.n - 1 - this.D.missing;
    this.i = damp(this.i, this.to, 7, dt);
    if (this.to >= end) this.after += dt;
    this.where(dt);
  }
  private where(dt: number) {
    const last = this.D.n - 1,
      i = this.i + Math.max(0, this.after - 0.4) * 22 * (this.i > last - 2 ? 1 : 0),
      R = RAIL;
    let k = 0;
    while (k < R.length - 2 && R[k + 1][0] <= i) k++;
    const at = (n: number) => R[clamp(n, 0, R.length - 1)],
      a = at(k - 1),
      b = at(k),
      c = at(k + 1),
      d = at(k + 2),
      h = c[0] - b[0],
      u = clamp((i - b[0]) / h),
      /* Hermite, with slopes by piece number: no jolt where the keys are unevenly far apart */
      f = (n: number) => {
        const m0 = c[0] === a[0] ? 0 : ((c[n] - a[n]) / (c[0] - a[0])) * h,
          m1 = d[0] === b[0] ? 0 : ((d[n] - b[n]) / (d[0] - b[0])) * h,
          u2 = u * u,
          u3 = u2 * u;
        return (2 * u3 - 3 * u2 + 1) * b[n] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * c[n] + (u3 - u2) * m1;
      };
    this.p.set(f(1), F + f(2), f(3));
    this.fov = f(4);
    const n = clamp(this.i + f(5), 0, last - this.D.missing),
      q = Math.floor(n),
      want = this.D.pos(q)
        .lerp(this.D.pos(Math.min(last, q + 1)), n - q)
        .add(V(0, 0.045, 0));
    /* at the end it looks at the bell, and then a little up, into the window */
    const e = clamp((this.i - (last - 9)) / 9);
    want.lerp(V(0.84, F + 0.53, 4.15), e * e);
    const up = clamp((this.after - 1.3) / 3.2);
    want.lerp(V(0.36, F + 1.22, 4.3), up * up * (3 - 2 * up));
    this.a.lerp(want, 1 - Math.exp(-5.5 * Math.min(dt, 1e3)));
    this.range = 0.45 + 0.5 * clamp(this.p.distanceTo(this.a) - 0.4);
  }
}
/**
 * Lets it fall and goes along. The push itself belongs to somebody else: call it when the first piece has been touched.
 * True when the bell has rung. Skipping it lays everything down.
 */
export async function fall(
  s: Dir,
  o: { onStep?: (i: number, n: number, p: THREE.Vector3, q: Stand) => void; stay?: number; from?: number; speed?: number } = {},
): Promise<boolean> {
  const D: Domino = s.w.obj.domino,
    R = new Ride(D).set(o.from ?? 0),
    hid = new Set<THREE.Object3D>();
  let rang = false,
    laid = false;
  const late = (dt: number) => {
    if (!E.cine) return;
    R.step(dt);
    const c = E.cam;
    c.position.copy(R.p);
    c.up.set(0, 1, 0);
    c.lookAt(R.a);
    c.fov = R.fov * (c.aspect < 1 ? clamp(1.25 / c.aspect, 1, 1.8) : 1);
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
    E.aim.copy(R.a);
    E.post.p.dof = 0.75;
    E.post.p.focus = R.p.distanceTo(R.a);
    E.post.p.range = R.range;
    /* nobody stands in its way */
    for (const a of s.w.actors) {
      const g = (a as any).root as THREE.Object3D | undefined;
      if (!g) continue;
      const near = Math.hypot(g.position.x - R.p.x, g.position.z - R.p.z) < 0.42 && Math.abs(g.position.y - F) < 1;
      if (near && g.visible) (hid.add(g), (g.visible = false));
      else if (!near && hid.delete(g)) g.visible = true;
    }
  };
  try {
    await s.cut(async () => {
      s.bg(s.shot({ from: R.p, look: R.a, fov: R.fov, dur: 999, hand: 0 }));
      E.late.push(late);
      let done = false;
      s.bg(
        D.run(
          (i, n, p, q) => {
            R.hit(i);
            o.onStep?.(i, n, p, q);
          },
          { from: o.from, speed: o.speed },
        ).then((ok) => {
          done = true;
          if (!laid) rang = ok;
        }),
      );
      await s.until(() => done || s.skipping);
      if (!done) {
        laid = true;
        rang = D.finish();
      }
      await s.wait(o.stay ?? (rang ? 4.2 : 1.6));
    });
  } finally {
    E.late = E.late.filter((f) => f !== late);
    for (const g of hid) g.visible = true;
  }
  return rang;
}
