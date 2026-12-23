// Which scene hides what. The other files in this folder fill the list in with `hidden`; whoever writes a scene needs to know nothing about it.
import * as THREE from 'three';
import { Dir } from '../../story/director';
import type { World } from '../../core/world';
import { E } from '../../core/engine';
import { ui } from '../../ui/ui';
import { flag, setFlag } from '../state';
import { FINDS, LIE_IN, REACH } from './finds';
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
// ---------------------------------------------------------------- scenes of docs/SEASON.md that the season does not have yet
/**
 * What is hidden in a scene that is still missing must not be out of reach, and must not be asked for either. Until there is a scene with this id, its things lie
 * in the scenes of `with`. Without `with` they lie wherever any scene opens that place (`w.name`): a visit to the drive-in is enough to find what `row-f` hides.
 * As soon as a scene gets the id, everything moves there by itself
 */
const LATER: Record<string, { level: string; with?: string[] }> = {
  'three-dollars': { level: 'town', with: ['beat-the-lamps'] },
  'nobody-move-it': { level: 'loft' },
  here: { level: 'school' },
  'everything-beeps': { level: 'loft' },
  'have-you-seen-him': { level: 'town', with: ['three-bearings'] },
  'row-f': { level: 'drivein' },
  'same-projector': { level: 'cinema' },
  'please-do-not-touch': { level: 'museum' },
  'forty-lanterns': { level: 'whitlock' },
  'a-small-room': { level: 'police' },
  'one-with-your-name-on-it': { level: 'town', with: ['live-for-once'] },
  'twenty-two-cents': { level: 'town', with: ['live-for-once'] },
  'the-last-call': { level: 'station', with: ['one-coat-hanger'] },
  'saturday-league': { level: 'lanes' },
  'by-the-door': { level: 'house', with: ['hour-nobody-counts'] },
  'lantern-night-again': { level: 'town', with: [] },
};
/** scene id -> episode, once the story is loaded */
let season: Map<string, number> | null = null;
const inSeason = (id: string) => !season || season.has(id);
/** which episode a scene belongs to, if the season has it */
export const epOf = (id: string) => season?.get(id) ?? 0;
void import('../../story/index').then((m) => {
  season = new Map(m.EPISODES.flatMap((P) => P.scenes.map((S) => [S.id, P.n] as const)));
  /* the closing card asks for a thing in the episode in which it lies now */
  for (const [id, scenes] of LIE_IN) {
    const f = FINDS.get(id),
      to = scenes.some(inSeason) ? null : scenes.flatMap((x) => LATER[x]?.with ?? []).find(inSeason);
    if (f && to) f.ep = season.get(to)!;
  }
});
REACH.can = (x) => {
  const l = LATER[x];
  return inSeason(x) || !l || (l.with ? l.with.some(inSeason) : !!flag('was.' + l.level));
};
/** whose things lie in this scene: its own, and those of the scenes it stands in for */
export function homesOf(s: Dir) {
  const out = [s.id];
  for (const [id, l] of Object.entries(LATER)) {
    if (inSeason(id) || !(l.with ? l.with.includes(s.id) : s.w.name === l.level)) continue;
    out.push(id);
    if (!l.with && !flag('was.' + l.level)) setFlag('was.' + l.level);
  }
  return out;
}
Dir.opened.push((s) => {
  for (const f of ALL) tried(s, f);
  for (const f of new Set(homesOf(s).flatMap((id) => HIDDEN[id] || []))) tried(s, f);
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
const box = new THREE.Box3(),
  A = new THREE.Vector3(),
  B = new THREE.Vector3(),
  C = new THREE.Vector3(),
  M = new THREE.Matrix4(),
  ONE = new THREE.Matrix4();
/**
 * How high is whatever stands here? The topmost surface at (x, z) that is not above `from` and at most `deep` below it, or null.
 * With it a thing lies on the table wherever somebody has moved the table to. Looks at every triangle there is: for opening a level, not for every frame
 */
export function under(w: World, x: number, z: number, from: number, deep = 1.4): number | null {
  let best = -Infinity;
  const one = (g: THREE.BufferGeometry) => {
    const P = g.getAttribute('position') as THREE.BufferAttribute;
    if (!P) return;
    if (!g.boundingBox) g.computeBoundingBox();
    box.copy(g.boundingBox!).applyMatrix4(M);
    if (x < box.min.x || x > box.max.x || z < box.min.z || z > box.max.z || box.min.y > from || box.max.y < Math.max(best, from - deep)) return;
    const I = g.index,
      n = I ? I.count : P.count,
      still = M.equals(ONE);
    for (let i = 0; i < n; i += 3) {
      A.fromBufferAttribute(P, I ? I.getX(i) : i);
      B.fromBufferAttribute(P, I ? I.getX(i + 1) : i + 1);
      C.fromBufferAttribute(P, I ? I.getX(i + 2) : i + 2);
      if (!still) (A.applyMatrix4(M), B.applyMatrix4(M), C.applyMatrix4(M));
      if ((A.x < x && B.x < x && C.x < x) || (A.x > x && B.x > x && C.x > x) || (A.z < z && B.z < z && C.z < z) || (A.z > z && B.z > z && C.z > z))
        continue;
      const d = (B.z - C.z) * (A.x - C.x) + (C.x - B.x) * (A.z - C.z);
      if (Math.abs(d) < 1e-9) continue;
      const u = ((B.z - C.z) * (x - C.x) + (C.x - B.x) * (z - C.z)) / d,
        v = ((C.z - A.z) * (x - C.x) + (A.x - C.x) * (z - C.z)) / d;
      if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
      const y = u * A.y + v * B.y + (1 - u - v) * C.y;
      if (y <= from && y >= from - deep && y > best) best = y;
    }
  };
  w.scene.updateMatrixWorld();
  w.scene.traverseVisible((o) => {
    const m = o as THREE.InstancedMesh;
    if (!m.isMesh || (m as any).isSkinnedMesh || (m as any).isBatchedMesh) return;
    const mt = Array.isArray(m.material) ? m.material[0] : m.material;
    if (!mt || mt.transparent || mt.visible === false) return;
    /* what stands about many times is one mesh with a list of places */
    if (!m.isInstancedMesh) return (M.copy(m.matrixWorld), one(m.geometry));
    for (let i = 0; i < m.count; i++) (m.getMatrixAt(i, M), M.premultiply(m.matrixWorld), one(m.geometry));
  });
  return Number.isFinite(best) ? best : null;
}
