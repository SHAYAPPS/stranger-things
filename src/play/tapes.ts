// Three tapes. Each belongs to somebody: a place in the season, a shoebox, pictures. The tape that is in the machine is the one everybody
// else reads and writes (`progress`, `season`, `album`); the other two lie in the browser's storage until somebody puts them in.
import { store } from '../core/engine';
import { EPISODES } from '../story/index';
import { progress, save, settle } from '../story/director';
import { album } from './album';
import { freshStart, saveSeason, season } from './state';
/** what stands on the label of a tape */
export interface Label {
  name: string;
  /** when somebody last played on it */
  last: number;
  ep: number;
  aim: string;
  done: boolean;
  found: number;
}
export const shelf = store.get('tapes', { v: 1, cur: 0, list: [null, null, null] as (Label | null)[] });
/** called when another tape has been put in */
export const changed: (() => void)[] = [];
const NEW = ['First tape', 'Second tape', 'Third tape'];
export interface Spot {
  id: string;
  ep: number;
  sc: number;
}
const order = (): Spot[] => EPISODES.flatMap((P) => P.scenes.map((S, sc) => ({ id: S.id, ep: P.n, sc })));
const nth = (id: string) => order().findIndex((q) => q.id === id);
export const played = () => progress.seen.length > 0;

/** a scene begins: this is the place from now on */
export function reach(ep: number, sc: number, id: string) {
  if (progress.at !== id) progress.mark = progress.aim = '';
  progress.ep = ep;
  progress.sc = sc;
  progress.at = id;
  if (!progress.seen.includes(id)) progress.seen.push(id);
  if (nth(id) > nth(progress.far)) progress.far = id;
  progress.done = false;
  note();
  save();
}
/** the last scene is over */
export function finish() {
  const q = order();
  progress.done = true;
  progress.ends++;
  progress.at = progress.far = q[0].id;
  progress.ep = 1;
  progress.sc = 0;
  progress.mark = progress.aim = '';
  note();
  save();
}
/** somebody looking at an old scene has a place further on */
export function ahead(): Spot | null {
  const a = nth(progress.at),
    f = nth(progress.far);
  return !progress.done && f > a && a >= 0 ? order()[f] : null;
}
/** from the beginning. The shoebox, the scores and the scenes that have been seen stay */
export function over() {
  freshStart();
  const q = order()[0];
  progress.at = progress.far = q.id;
  progress.ep = 1;
  progress.sc = 0;
  progress.mark = progress.aim = '';
  progress.done = false;
  note();
  save();
}
/** what stands on the label of the tape that is in */
export function note() {
  progress.last = Date.now();
  shelf.list[shelf.cur] = {
    name: shelf.list[shelf.cur]?.name || NEW[shelf.cur],
    last: progress.last,
    ep: progress.ep,
    aim: progress.aim,
    done: progress.ends > 0,
    found: season.found.length,
  };
  store.set('tapes', shelf);
}
const drop = (k: string) => {
  try {
    localStorage.removeItem('porchlight.' + k);
  } catch {
    /* nothing is kept here anyway */
  }
};
const fill = (o: any, from: any) => {
  for (const k in o) delete o[k];
  Object.assign(o, from);
};
const blank = () => ({ v: 2, at: '', ep: 1, sc: 0, seen: [], done: false, aim: '', far: '', mark: '', last: 0, ends: 0 });
/** take the tape out and put another one in. False when there is no room to keep the one that comes out: then nothing happens */
export function swap(i: number) {
  if (i === shelf.cur) return true;
  if (played()) {
    note();
    if (!store.set('tape.' + shelf.cur, { progress, season, album })) {
      drop('tape.' + shelf.cur);
      return false;
    }
  }
  const t = store.get('tape.' + i, {} as any);
  fill(progress, { ...blank(), ...t.progress });
  fill(season, { found: [], fresh: [], met: {}, fav: {}, flags: {}, scores: {}, ...t.season });
  album.splice(0, album.length, ...(t.album || []));
  shelf.cur = i;
  settle(EPISODES);
  save();
  saveSeason();
  store.set('album', { p: album });
  store.set('tapes', shelf);
  drop('tape.' + i);
  for (const f of changed) f();
  return true;
}
export function rename(i: number, name: string) {
  const t = shelf.list[i];
  shelf.list[i] = { ...(t || { last: 0, ep: 1, aim: '', done: false, found: 0 }), name: name.trim().slice(0, 14) || NEW[i] };
  store.set('tapes', shelf);
}
/** gone for good, shoebox and all */
export function erase(i: number) {
  shelf.list[i] = null;
  drop('tape.' + i);
  if (i === shelf.cur) {
    fill(progress, blank());
    fill(season, { found: [], fresh: [], met: {}, fav: {}, flags: {}, scores: {} });
    album.length = 0;
    save();
    saveSeason();
    store.set('album', { p: album });
    for (const f of changed) f();
  }
  store.set('tapes', shelf);
}
/** once, when the game starts: saves from before there were tapes, and room for the place when the storage is full */
export function shelve() {
  if (!progress.far && played())
    progress.far =
      order()
        .filter((q) => progress.seen.includes(q.id))
        .pop()?.id || '';
  if (progress.done && !progress.ends) progress.ends = 1;
  if (played() && !shelf.list[shelf.cur]) note();
  /* the oldest pictures that were taken quietly go first; what the player has photographed and the place never do */
  store.room = () => {
    const thin = (l: { id: string }[]) => {
      const n = l.length;
      for (let k = 0; k < 5; k++) {
        const j = l.findIndex((p) => !p.id.startsWith('own.'));
        if (j >= 0) l.splice(j, 1);
      }
      return l.length < n;
    };
    try {
      if (thin(album)) {
        localStorage.setItem('porchlight.album', JSON.stringify({ p: album }));
        return true;
      }
      for (let i = 0; i < 3; i++) {
        const t = JSON.parse(localStorage.getItem('porchlight.tape.' + i) || 'null');
        if (t?.album && thin(t.album)) {
          localStorage.setItem('porchlight.tape.' + i, JSON.stringify(t));
          return true;
        }
      }
    } catch {
      /* no storage at all */
    }
    return false;
  };
}
