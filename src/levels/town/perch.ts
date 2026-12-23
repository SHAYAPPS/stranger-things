// Sitting down, and things to ride: a bench, a swing, a merry-go-round, a horse on a spring. Whoever sits there can look around, and gets up with one key.
//
//     await perch(s, { on: bench, h: 0.45 });                      // any step gets you up again
//     await perch(s, { on: swing.g, at: [0, -2.7, 0], h: 0.45, keys: [['W S', 'Swing']], step: (dt, my) => ... });
import * as THREE from 'three';
import { E } from '../../core/engine';
import { clamp, smooth, V } from '../../core/util';
import type { Dir } from '../../story/director';
import { ui } from '../../ui/ui';
export interface Perch {
  /** what you sit on. It may move: the body goes with it */
  on: THREE.Object3D;
  /** the place under the seat, in its own space: where your feet would be if you stood there */
  at?: [number, number, number];
  /** how high the seat is above that place */
  h?: number;
  /** which way you look, in its own space */
  yaw?: number;
  /** 'bike': astride, hands in front. 'curl': on the floor with your knees up */
  mode?: 'sit' | 'bike' | 'curl';
  /** where the hands hold on, in its own space: left, right */
  hands?: [number, number, number][];
  /** what other keys do here. With them only `use` gets you up; without them any step does */
  keys?: [string, string][];
  /** what getting up is called */
  up?: string;
  /** every frame, with what the left thumb is doing. Give back true when it is over by itself */
  step?: (dt: number, my: number, mx: number, t: number) => boolean | void;
  /** where you stand afterwards. Left out: where you came from */
  off?: THREE.Vector3;
  /** lying on your back: the camera looks straight up from here (in its own space) and turns with it */
  sky?: () => [number, number, number] | null;
}
/** something to sit on that stands still */
export function still(p: THREE.Vector3, yaw: number) {
  const o = new THREE.Object3D();
  o.position.copy(p);
  o.rotation.y = yaw;
  o.updateMatrixWorld();
  return o;
}
export async function perch(s: Dir, o: Perch): Promise<void> {
  const P = E.player,
    a = P.a;
  if (!a || P.mode !== 'foot' || P.frozen || a.parentAct) return;
  const an = a.an,
    mode = o.mode ?? 'sit',
    from = (o.off ?? P.pos).clone(),
    turn = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), o.yaw ?? 0),
    under = V(...(o.at ?? [0, 0, 0])),
    last = V(0, 0, 0),
    f = V(0, 0, 0),
    seat = an.seat;
  let t = 0,
    free = 0,
    lie = 0;
  const place = () => {
    const m = (o.on.updateWorldMatrix(true, false), o.on.matrixWorld);
    a.root.position.copy(under).applyMatrix4(m);
    a.root.quaternion.setFromRotationMatrix(m).multiply(turn);
    f.set(0, 0, 1).applyQuaternion(a.root.quaternion);
    a.yaw = P.yaw = Math.atan2(f.x, f.z);
    last.copy(a.root.position);
    o.hands?.forEach((h, i) => (an.reach[i ? 'R' : 'L'] = V(...h).applyMatrix4(m)));
  };
  P.frozen = P.lookOnly = true;
  P.crouch = false;
  P.vel.set(0, 0, 0);
  a.speed = an.speed = 0;
  a.parentAct = o;
  an.mode = mode;
  if (mode === 'bike') {
    an.k = 30;
    an.pedal = 0;
    an.hipDrop = a.B.J.hips.y - ((o.h ?? 0.7) + 0.075);
  } else an.seat = (o.h ?? 0.45) + 0.07;
  s.modal++;
  ui.hint([...(o.keys ?? []), [o.keys ? 'use' : 'W S', o.up ?? 'Get up']], 999);
  place();
  /* flat on your back: straight up, and the world goes round */
  const q0 = new THREE.Quaternion(),
    q1 = new THREE.Quaternion(),
    m4 = new THREE.Matrix4(),
    late = () => {
      const e = o.sky?.();
      lie = clamp(lie + (e && !E.cine ? E.dt : -E.dt) / 1.1);
      if (!lie) return;
      const c = E.cam,
        k = smooth(0, 1, lie),
        at = V(...(e ?? [0, 0.3, 0])).applyMatrix4(o.on.matrixWorld);
      f.set(0, 0, -1).transformDirection(o.on.matrixWorld);
      m4.lookAt(V(0, 0, 0), V(0, 1, 0), f);
      q1.setFromRotationMatrix(m4);
      q0.copy(c.quaternion);
      c.position.lerp(at, k);
      c.quaternion.copy(q0).slerp(q1, k);
      c.updateMatrixWorld();
      E.post.p.dof = 0;
      if (k > 0.5) a.root.visible = false;
    };
  if (o.sky) E.late.push(late);
  try {
    await s.p<void>((res) =>
      s.hook((dt) => {
        const i = E.input;
        if (E.cine) return res();
        if (E.paused || ui.docOpen) return;
        t += dt;
        if (Math.hypot(i.mx, i.my) < 0.2) free += dt;
        const up = t > 0.3 && i.hit.has('use');
        if (up) i.hit.delete('use');
        const end = o.step?.(dt, i.my, i.mx, t);
        place();
        /* whoever arrives with a key held down lets go of it first */
        if (end || up || (s.fast && t > 1.2) || (!o.keys && free > 0.15 && Math.hypot(i.mx, i.my) > 0.6)) res();
      }),
    );
  } finally {
    E.late = E.late.filter((h) => h !== late);
    s.modal--;
    ui.hintOff();
    if (a.parentAct === o) {
      a.parentAct = null;
      an.mode = 'loco';
      an.k = 11;
      an.hipDrop = 0;
      an.reach = {};
      a.root.rotation.set(0, a.yaw, 0);
      /* a scene that has begun in the meantime may have put them somewhere already */
      if (!s.dead && a.root.position.distanceTo(last) < 0.3) a.root.position.copy(from);
    }
    an.seat = seat;
    a.root.visible = true;
    if (P.a === a) {
      P.lookOnly = false;
      P.frozen = s.modal > 0;
    }
  }
}
