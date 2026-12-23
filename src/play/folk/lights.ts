// What everybody in town says on the radio at a quarter past one in the morning, when they turn on their porch light (`if-you-can-hear-this`).
// Each person's own file puts its line in here: a plain one for a stranger, a better one for somebody who stopped that week and listened.
import type { Line } from '../talk';
import { fav, met } from '../state';
export interface Light {
  /** among people you know equally well, small numbers come first */
  order: number;
  /** which lamp, if it is not `light` of that neighbor: a number into HOUSES, a shop, or a place of its own ('screen') */
  light?: number | string;
  /** what is said into the telephone. `state` is how far you got with them (`known`); left out, the line asks for itself. '' = the lamp comes on without a word */
  line: (state?: number) => string;
  /** the side story whose step counts (`fav`). Without one it is `met(id)` */
  story?: string;
  /** the step at which that story has come to its end */
  full?: number;
  /** who says it, if it is not the person whose light it is */
  who?: string;
  /** what follows on the same call, perhaps from somebody else who is standing there */
  then?: (state?: number) => Line[];
}
export const LIGHTS: Record<string, Light> = {};
/** how far you got with somebody: 0 for a stranger */
export const known = (id: string) => {
  const s = LIGHTS[id]?.story;
  return s ? fav(s) : met(id);
};
/** 0: their story has come to its end, 1: it was begun, 2: you have talked, 3: a stranger. Sort by this first, then by `order` */
export const rank = (id: string) => {
  const l = LIGHTS[id],
    n = known(id);
  if (l?.story && n) return n >= (l.full ?? 3) ? 0 : 1;
  return n || met(id) ? 2 : 3;
};
/** everything that is said when this light comes on, in order */
export const spoken = (id: string): Line[] => {
  const l = LIGHTS[id],
    n = known(id),
    text = l?.line(n);
  return text ? [[l.who || id, text], ...(l.then?.(n) || [])] : [];
};
