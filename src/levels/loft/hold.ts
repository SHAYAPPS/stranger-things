// Bending over something: the camera goes where the eyes would go, the stick and the mouse move what is in the hands, and E puts it down again.
import * as THREE from 'three';
import { E } from '../../core/engine';
import { damp, lerp, smooth, V } from '../../core/util';
import type { Dir } from '../../story/director';
import { ui } from '../../ui/ui';
export interface View {
  p: THREE.Vector3;
  /** what it looks at */
  a: THREE.Vector3;
  fov: number;
  /** how much of what is not looked at goes soft: 0 to 1 */
  dof?: number;
}
export interface Held {
  /** asked every frame */
  view(t: number): View;
  /** x (right) and y (up): how far the stick, the keys or the mouse went in this frame, in seconds of a full stick. Return true to end it */
  step?(dt: number, x: number, y: number, t: number): boolean | void;
  hint: [string, string][];
  /** how long the automated player holds it when it plays at a person's pace */
  bot?: number;
  /** the camera cuts instead of travelling: for looking through things */
  cut?: boolean;
}
export async function hold(s: Dir, o: Held): Promise<void> {
  const P = E.player,
    want = s.want,
    cy = P.cy,
    cp = P.cp;
  let t = 0,
    k = o.cut ? 1 : 0,
    out = false,
    auto = false,
    view = o.view(0),
    res = () => {};
  const late = (dt: number) => {
    k = damp(k, out ? 0 : 1, o.cut ? 60 : out ? 6 : 7, dt);
    if (out && (k < 0.01 || s.dead || E.cine)) {
      E.late = E.late.filter((h) => h !== late);
      return;
    }
    if (E.cine) return;
    const c = E.cam,
      w = smooth(0, 1, k),
      q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(view.p, view.a, V(0, 1, 0)));
    c.position.lerp(view.p, w);
    c.quaternion.slerp(q, w);
    c.fov = lerp(c.fov, view.fov * (c.aspect < 1 ? Math.min(1.7, 1.2 / c.aspect) : 1), w);
    E.post.p.dof = (view.dof ?? 0) * w;
    E.post.p.focus = view.p.distanceTo(view.a);
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
  };
  const step = (dt: number) => {
    if (E.paused || out) return;
    t += dt;
    P.cy = cy;
    P.cp = cp;
    const i = E.input,
      end = o.step?.(dt, i.mx * dt + i.lx * 0.5, i.my * dt - i.ly * 0.5, t);
    view = o.view(t);
    if (end === true || (t > 0.3 && (i.hit.has('use') || i.hit.has('crouch'))) || (auto && t > (s.fast ? 0.05 : (o.bot ?? 2.5)))) res();
  };
  const m = {
    run: () =>
      new Promise<void>((r) => {
        res = r;
        P.a?.lookAt(view.a);
        E.hooks.push(step);
        E.late.push(late);
        ui.hint(o.hint, 6);
      }),
    auto: () => {
      auto = true;
    },
    stop: () => {
      E.hooks = E.hooks.filter((h) => h !== step);
      out = true;
      ui.hint([], 0);
      P.a?.lookAt(null);
    },
  };
  try {
    await s.mini(m);
  } finally {
    /* whatever the scene was waiting for, it still is */
    if (!s.want && !s.dead) s.want = want;
  }
}
