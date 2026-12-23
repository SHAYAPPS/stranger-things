// Which place a level is. The levels say `town` or `house` and nothing more; what time it is and whether it rains is read from their light, so a new
// version of a level sounds right by itself.
import type { Env, World } from '../world';
import { PLACES } from './air';

export type Hour = 'dawn' | 'day' | 'noon' | 'dusk' | 'night';
/** what the sky says about the time */
export function hourOf(e: Env | undefined): Hour {
  const s = e?.sky,
    stars = s?.stars ?? 0,
    y = e?.sun?.dir?.[1] ?? 0.5;
  if (!e) return 'day';
  if (s?.moon || stars >= 0.33) return 'night';
  if (stars > 0.04) return 'dusk';
  if (s?.sun && s.sun[1] < 0.15) return s.sun[0] > 0 ? 'dawn' : 'dusk';
  return y > 0.74 && (e.sun?.i ?? 0) > 2.4 ? 'noon' : 'day';
}
const wet = new WeakMap<World, boolean>();
/** drops in the air: the level says so (`env.rain`), or has some */
export function rains(w: World): boolean {
  const r = (w.env as any)?.rain;
  if (r !== undefined) return r > 0;
  let x = wet.get(w);
  if (x === undefined) {
    x = w.scene.children.some((o: any) => o.visible && o.material?.defines?.RAIN);
    wet.set(w, x);
  }
  return x;
}
const TOWN: Record<Hour, string> = { dawn: 'dawn', day: 'town', noon: 'noon', dusk: 'dusk', night: 'night' },
  SHORE: Record<Hour, string> = { dawn: 'shoredawn', day: 'shore', noon: 'shore', dusk: 'shore', night: 'shorenight' };
/** what is in front of the door, for levels that are all indoors */
const DOOR: Record<string, Record<Hour, string> | string> = {
  house: SHORE,
  whitlock: SHORE,
  station: SHORE,
  loft: TOWN,
  school: TOWN,
  museum: TOWN,
  police: TOWN,
  lanes: TOWN,
  archive: '',
  dam: '',
  shaft: '',
  cinema: '',
};
/** the name of a place at this hour and in this weather. `''` asks for what is outside */
export function outside(n: string, w?: World): string {
  if (!w?.env) return n;
  const h = hourOf(w.env);
  if (!n) {
    const own = w.env.amb ?? '';
    if (PLACES[own]?.out) return outside(own, w);
    const o = DOOR[w.name];
    if (!o) return '';
    return rains(w) ? 'rain' : typeof o === 'string' ? o : o[h];
  }
  if (n === 'town') return rains(w) ? 'rain' : TOWN[h];
  if (n === 'night') return rains(w) ? 'rain' : n;
  if (n === 'shore') return (w.env.sky?.cloud ?? 0) >= 0.9 ? 'shoregrey' : SHORE[h];
  if (n === 'loft') return rains(w) ? 'loftrain' : n;
  return n;
}
