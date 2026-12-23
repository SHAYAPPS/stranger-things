// The small machine under both lists of things to touch (cinema/life.ts, drivein/life.ts): put something somewhere, and whoever is playing says what
// they would say about it.
import * as THREE from 'three';
import type { Dir } from '../../story/director';
import { E } from '../../core/engine';
/** lines by who is playing: the first time, the second, and the last one again after that. `any` for everybody without lines of their own */
export type By = Record<string, string[]>;
export function touching(s: Dir, pre: string, skip: string[] = []) {
  const off: (() => void)[] = [],
    said = new Map<By, number>();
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
    put(id: string, p: THREE.Vector3, label: string, f: () => Promise<void> | void, q: { r?: number; again?: boolean; hold?: number } = {}) {
      if (skip.includes(id)) return;
      off.push(s.side(p, label, f, { id: pre + id, again: true, r: 1.35, ...q }));
    },
    /** takes all of it away again */
    clear: () => off.splice(0).forEach((f) => f()),
  };
}
