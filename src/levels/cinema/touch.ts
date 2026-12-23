// The small machine under both lists of things to touch (cinema/life.ts, drivein/life.ts): put something somewhere, and whoever is playing says what
// they would say about it.
import * as THREE from 'three';
import type { Dir } from '../../story/director';
import { E } from '../../core/engine';
import type { Inter, Zone } from '../../core/world';
/** lines by who is playing: the first time, the second, and the last one again after that. `any` for everybody without lines of their own */
export type By = Record<string, string[]>;
export function touching(s: Dir, pre: string, skip: string[] = []) {
  const w = s.w,
    off: (() => void)[] = [],
    said = new Map<By, number>(),
    walls: { it: Inter; r: number; z: Zone | null }[] = [];
  /* nobody reads a list through the wall of a house: what is in a room can be touched by somebody who is in that room, and what is outside only from there */
  w.ups.push(() => {
    const z = w.zoneAt(E.player.pos);
    for (const q of walls) q.it.r = q.z === z ? q.r : 0;
  });
  return {
    off,
    me: () => E.player.a?.id || 'june',
    /** the next thing this person has to say about it. Somebody without a line says nothing at all */
    async say(by: By) {
      const id = E.player.a?.id || 'june',
        l = by[id] || by.any;
      if (!l) return;
      const k = said.get(by) || 0;
      said.set(by, k + 1);
      await s.say(id, l[Math.min(k, l.length - 1)]);
    },
    /** `both`: from either side of the wall, for a door */
    put(
      id: string,
      p: THREE.Vector3,
      label: string,
      f: () => Promise<void> | void,
      q: { r?: number; again?: boolean; hold?: number; both?: boolean } = {},
    ) {
      if (skip.includes(id)) return;
      const r = q.r ?? 1.35;
      off.push(s.side(p, label, f, { id: pre + id, again: q.again ?? true, r, hold: q.hold }));
      const it = w.inter.find((i) => i.id === pre + id);
      if (it && !q.both) walls.push({ it, r, z: w.zoneAt(p) });
    },
    /** takes all of it away again */
    clear: () => {
      walls.length = 0;
      off.splice(0).forEach((f) => f());
    },
  };
}
