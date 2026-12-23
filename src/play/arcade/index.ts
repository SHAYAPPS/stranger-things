// The cabinets in the Quarter Moon that really play. Each game is a `Mini` in its own file and gives back the score.
import type { Dir } from '../../story/director';
import type { Mini } from '../../story/mini';
export interface Cabinet {
  /** as it says on the marquee */
  name: string;
  /** a fresh game, waiting for the first press */
  start: () => Mini<number>;
  /** the table it comes with: [initials, points], highest first */
  table: [string, number][];
}
export const CABINETS: Record<string, Cabinet> = {};
export const cabinet = (id: string, c: Cabinet) => (CABINETS[id] = c);
/** play one, then enter initials if it was good enough. Resolves with the points */
export async function insertCoin(s: Dir, id: string): Promise<number> {
  const c = CABINETS[id];
  if (!c) throw new Error('no cabinet ' + id);
  return s.mini(c.start());
}
