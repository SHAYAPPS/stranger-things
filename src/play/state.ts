// What the season remembers between scenes and between visits: things found, people met, favours done, choices, scores.
import { store } from '../core/engine';
export interface Season {
  /** things picked up, in order (ids from src/play/finds.ts) */
  found: string[];
  /** found, but not looked at in the shoebox yet */
  fresh: string[];
  /** where you have been: the houses June has drawn on her map (src/play/places.ts) */
  been: string[];
  /** how many conversations you have had with somebody, by id */
  met: Record<string, number>;
  /** in how many scenes somebody has said something: until the third, the subtitles say who they are */
  heard: Record<string, number>;
  /** how far a side story has got, by name. 0 = not started */
  fav: Record<string, number>;
  /** anything else worth remembering: choices, small deeds */
  flags: Record<string, any>;
  /** arcade tables: cabinet -> best scores, highest first */
  scores: Record<string, [string, number][]>;
}
const blank = (): Season => ({ found: [], fresh: [], been: [], met: {}, heard: {}, fav: {}, flags: {}, scores: {} });
export const season: Season = { ...blank(), ...store.get('season', blank()) };
export const saveSeason = () => store.set('season', season);
export const has = (id: string) => season.found.includes(id);
/** put something in the shoebox. true the first time */
export function keep(id: string) {
  if (has(id)) return false;
  season.found.push(id);
  season.fresh.push(id);
  saveSeason();
  return true;
}
export const met = (who: string) => season.met[who] || 0;
export const meet = (who: string) => {
  season.met[who] = met(who) + 1;
  saveSeason();
};
export const fav = (story: string) => season.fav[story] || 0;
/** a side story only ever moves forward */
export const advance = (story: string, to: number) => {
  if (to <= fav(story)) return false;
  season.fav[story] = to;
  saveSeason();
  return true;
};
export const flag = (k: string) => season.flags[k];
export const setFlag = (k: string, v: any = true) => {
  season.flags[k] = v;
  saveSeason();
};
/** the table for a cabinet; `add` puts a score in and says which place it took (0 = top), or -1 */
export const scores = (cab: string) => season.scores[cab] || [];
export function addScore(cab: string, name: string, n: number, start: [string, number][] = []) {
  const t = (season.scores[cab] ??= [...start]);
  const at = t.findIndex((x) => n > x[1]);
  const i = at < 0 ? t.length : at;
  if (i >= 8) return -1;
  t.splice(i, 0, [name, n]);
  t.length = Math.min(8, t.length);
  saveSeason();
  return i;
}
/** start the story again: the shoebox, the map in it and the high scores stay yours */
export function freshStart() {
  season.met = {};
  season.heard = {};
  season.fav = {};
  season.flags = {};
  saveSeason();
}
