// Which scene hides what. The other files in this folder fill the list in with `hidden`; whoever writes a scene needs to know nothing about it.
import { Dir } from '../../story/director';
import type * as THREE from 'three';
import { E } from '../../core/engine';
import { ui } from '../../ui/ui';
/** what is hidden in a scene, by scene id. Called every time that scene opens a level: `s.levels` says which one it is (1 = the first), `s.w` is the level */
export const HIDDEN: Record<string, ((s: Dir) => void)[]> = {};
/** `hidden('three-dollars', (s) => drop(s, 'keep-1967', ...))`, or the same thing in several scenes. Nobody has been placed yet when it is called */
export const hidden = (scene: string | string[], f: (s: Dir) => void) => [scene].flat().forEach((x) => (HIDDEN[x] ??= []).push(f));
/** `everywhere(f)`: in every scene that opens a level */
const ALL: ((s: Dir) => void)[] = [];
export const everywhere = (f: (s: Dir) => void) => void ALL.push(f);
/** a secret that goes wrong must never stop the story */
const tried = (s: Dir, f: (s: Dir) => void) => {
  try {
    f(s);
  } catch (e) {
    console.error('hidden in ' + s.id, e);
  }
};
Dir.opened.push((s) => {
  for (const f of ALL) tried(s, f);
  for (const f of HIDDEN[s.id] || []) tried(s, f);
});
export type Place = [x: number, y: number, z: number, yaw?: number];
/** the first of these marks that the level has, or the place given instead. `null`: this level has nothing like it */
export function place(s: Dir, marks: string | string[], or?: Place | THREE.Vector3 | null): Place | null {
  for (const m of [marks].flat()) if (s.w.marks[m]) return s.w.marks[m] as Place;
  return !or ? null : Array.isArray(or) ? or : [or.x, or.y, or.z];
}
/** has the player nothing else to do just now: on foot, nobody speaking, no paper or card held up, nobody to hide from? */
export const calm = (s: Dir) =>
  !!E.player.a &&
  E.player.mode === 'foot' &&
  !E.player.hidden &&
  !E.cine &&
  !s.modal &&
  !s.stealth &&
  !s.skipping &&
  !s.fast &&
  !s.line &&
  !ui.docOpen;
/**
 * Do something as soon as the player stands still for `still` seconds with nothing else going on, once, as long as this level is open.
 * `when` is asked every time. Gives back how to call it off
 */
export function soon(s: Dir, f: () => void, o: { still?: number; when?: () => boolean } = {}) {
  let t = 0;
  const w = s.w,
    off = s.hook((dt) => {
      if (s.w !== w) return off();
      t = calm(s) && (E.player.a!.speed ?? 0) < 0.25 && (!o.when || o.when()) ? t + dt : 0;
      if (t < (o.still ?? 1.2)) return;
      off();
      f();
    });
  return off;
}
