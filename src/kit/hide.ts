// What you see from a hiding place. The director offers "Hide" near a place made with `w.hide`; when the place says what kind it is, the camera goes
// where you are: onto the floor under a bed, behind the two doors of a wardrobe, or low behind the back of a couch.
//
//     w.hide(2.1, 4.0, 0, true, { kind: 'behind' });                                       // on the ground floor: x, z, the way you look
//     hideout(w, 'under', [-3.7, U, 2.9, PI / 2]);                                         // anywhere: x, y, z, the way you look
//     hideout(w, 'in', [4.0, U, -3.0, -PI / 2], { box: wardrobe });                        // its doors are pulled to; give the wardrobe a `gap`
//
// The place is where you stand when you come out again. Without `eye` your eyes are half a metre behind it, or right behind the doors of the box, at the
// height that goes with the kind.
import * as THREE from 'three';
import { E } from '../core/engine';
import { clamp, damp, lerp, V, wrapA } from '../core/util';
import type { World } from '../core/world';
export type HideKind = 'under' | 'in' | 'behind';
export interface Hiding {
  kind: HideKind;
  /** where your eyes are */
  eye?: THREE.Vector3;
  /** how far you can turn your head (radians), and how far your eyes move with it (metres) */
  turn?: number;
  shift?: number;
  fov?: number;
  /** a wardrobe, or anything else with `open(k)`: shut behind you except for a slit. `p` is a point five centimeters in front of its doors */
  box?: { open(k: number): void; k: number; p?: THREE.Vector3 };
  slit?: number;
  /** comes on when you go in (true) and when you come out (false) */
  on?: (inside: boolean) => void;
}
type Place = Hiding & { p: THREE.Vector3; yaw: number };
const KIND = {
  under: { back: 0.5, y: 0.092, turn: 0.85, shift: 0.34, fov: 58, tilt: 0.1 },
  in: { back: 0.62, y: 1.22, turn: 0.42, shift: 0.12, fov: 56, tilt: 0.35 },
  behind: { back: 0, y: 0.8, turn: 1.15, shift: 0.62, fov: 58, tilt: 0.3 },
};
/** a hiding place at any height: p is where you stand when you come out, and which way you look while you are in it */
export const hideout = (w: World, kind: HideKind, p: [number, number, number, number], o: Partial<Hiding> & { r?: number } = {}) =>
  w.hide(p[0], p[2], p[3], true, { kind, p: w.b.world(p[0], p[1], p[2]), ...o });
let now: Place | null = null,
  k = 0,
  world: World | null = null;
const from = V(),
  eye = V(),
  tmp = V(),
  q0 = new THREE.Quaternion(),
  v = V(),
  look = V();
let fov0 = 58,
  turn = 0,
  pitch = 0;
let boxWas = 0;
/* one hook for the whole game: it does nothing until somebody hides in a place that has a view */
E.late.push((dt) => {
  const P = E.player,
    h = E.world && P?.hidden && (P.hidden as unknown as Place).kind ? (P.hidden as unknown as Place) : null;
  if (h !== now || E.world !== world) {
    if (now && world === E.world) {
      now.on?.(false);
      now.box?.open(boxWas);
      if (P.a) P.a.root.visible = true;
    }
    if (h) {
      h.on?.(true);
      if (h.box) {
        boxWas = h.box.k;
        h.box.open(h.slit ?? 0.16);
      }
      const K = KIND[h.kind];
      const o = (!h.eye && h.kind === 'in' && h.box?.p) || h.p,
        back = o === h.p ? K.back : 0.14;
      eye.copy(h.eye || tmp.set(o.x - Math.sin(h.yaw) * back, h.p.y + K.y, o.z - Math.cos(h.yaw) * back));
      from.copy(E.cam.position);
      q0.copy(E.cam.quaternion);
      fov0 = E.cam.fov;
      P.cy = h.yaw;
      P.cp = 0;
      turn = pitch = k = 0;
    }
    now = h;
    world = E.world;
  }
  if (!h || E.cine) return;
  k = damp(k, 1, 5.5, dt);
  /* the head turns only so far; what the mouse wants beyond that is forgotten */
  const K = KIND[h.kind],
    far = h.turn ?? K.turn,
    w = clamp(wrapA(P.cy - h.yaw), -far, far);
  P.cy = h.yaw + w;
  P.cp = clamp(P.cp, -K.tilt, K.tilt);
  turn = damp(turn, w, 9, dt);
  pitch = damp(pitch, P.cp, 9, dt);
  const side = turn / far,
    y = h.yaw + turn * (h.kind === 'behind' ? 0.8 : 1),
    t = E.t,
    c = E.cam,
    /* whoever holds their breath still moves a little; with something near they shake */
    L = E.world!.obj.lamp,
    fear = L?.vis && L.state !== 'post' ? clamp(1 - L.pos.distanceTo(eye) / 7) : 0,
    br = 0.004 * Math.sin(t * 1.5) + fear * 0.0016 * Math.sin(t * 31);
  v.copy(eye);
  /* moving your head to the left shows what is on the right: that is how one looks through a slit */
  const s = side * (h.shift ?? K.shift) * (h.kind === 'in' ? -1 : 1);
  v.x += Math.cos(h.yaw) * s;
  v.z -= Math.sin(h.yaw) * s;
  v.y += br * (h.kind === 'under' ? 0.6 : 1) - (h.kind === 'behind' ? Math.abs(side) * 0.16 : 0);
  const cp = Math.cos(pitch);
  look.set(Math.sin(y) * cp, -Math.sin(pitch), Math.cos(y) * cp);
  const e = k * k * (3 - 2 * k);
  c.position.lerpVectors(from, v, e);
  c.up.set(0, 1, 0);
  c.lookAt(w3.copy(c.position).add(look));
  c.rotateZ(h.kind === 'under' ? 0.1 + side * 0.05 : h.kind === 'behind' ? -side * 0.12 : 0);
  if (e < 0.995) c.quaternion.slerpQuaternions(q0, q1.copy(c.quaternion), e);
  c.fov = lerp(fov0, (h.fov ?? K.fov) * (c.aspect < 1 ? 1.3 : 1), e);
  c.updateProjectionMatrix();
  c.updateMatrixWorld();
  E.aim.copy(c.position).addScaledVector(look, 2.5);
  E.post.p.dof = 0;
  if (P.a) P.a.root.visible = e < 0.4;
});
const w3 = V(),
  q1 = new THREE.Quaternion();
