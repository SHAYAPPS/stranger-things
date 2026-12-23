// Small things that every "life" file of these three places needs: a close look, a run of lines, somebody in the room, a sound of one's own.
import * as THREE from 'three';
import type { Dir } from '../../story/director';
import { E } from '../../core/engine';
import { A } from '../../core/audio';
import { V } from '../../core/util';
export type Line = [who: string, text: string, o?: any];
/** a look at something where it stands, from in front of it. `yaw` is the way it faces, x is to its left, d how far away */
export async function look(s: Dir, p: THREE.Vector3, yaw: number, o: { d: number; x?: number; h?: number; fov?: number }, f: () => Promise<void>) {
  const c = Math.cos(yaw),
    n = Math.sin(yaw),
    at = (x: number, y: number, z: number) => V(p.x + x * c + z * n, p.y + y, p.z - x * n + z * c);
  await s.cut(async () => {
    s.shot({
      from: at(o.x ?? 0.12, o.h ?? 0.06, o.d),
      to: at((o.x ?? 0.12) * 0.4, (o.h ?? 0.06) * 0.6, o.d * 0.9),
      look: p,
      fov: o.fov ?? 34,
      dur: 9,
      hand: 0.4,
    });
    await f();
    await s.wait(0.2);
  });
}
export const say = async (s: Dir, ls: Line[]) => {
  for (const [i, t, o] of ls) await s.say(i, t, o || {});
};
/** is somebody in the room to answer? */
export const here = (s: Dir, id: string, r = 4.5) => {
  const a = s.get(id);
  return !!a && a.root.visible && a !== E.player.a && a.pos.distanceTo(E.player.pos) < r;
};
/** who is looking */
export const ME = () => E.player.a?.id || 'dez';
/** a sound made on the spot. Does nothing as long as the page has no sound yet; `t` is now */
export function snd(p: THREE.Vector3 | null, f: (g: AudioNode, t: number) => void, o: { v?: number; rev?: number; ref?: number } = {}) {
  if (!A.c || A.c.state !== 'running') return;
  f(A.node({ p: p || undefined, v: o.v ?? 0.6, rev: o.rev ?? 0.15, ref: o.ref } as any) as any, A.c.currentTime + 0.005);
}
