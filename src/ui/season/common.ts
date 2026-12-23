// Small things that everything round an episode needs.
import { E, settings } from '../../core/engine';
import { A } from '../../core/audio';
import { ui, h } from '../ui';
import type { Dir } from '../../story/director';
import { EPISODES } from '../../story/index';
import { FRAME, type Said } from '../../story/frame';
import { album, type Picture } from '../../play/album';
import { saveSeason, season } from '../../play/state';
import { progress } from '../../story/director';

/** somebody who wants less motion: a still for every hit instead of a flight, nothing drifts, nothing turns over */
export const calm = () => (settings as any).sway === 0 || matchMedia('(prefers-reduced-motion: reduce)').matches;
export const NUM = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'];

// ---- what is remembered between two visits
/** somebody who has been away for longer than this many hours is told what happened */
export const AWAY = 6;
export interface Kept {
  /** when somebody last touched anything while this tape was in the machine, in milliseconds */
  at: number;
  /** the episode that the two tables below belong to */
  ep: number;
  /** how far every side story was, and how often everybody had been talked to, when that episode began */
  fav: Record<string, number>;
  met: Record<string, number>;
  /** the long titles have been on */
  op?: boolean;
}
/** it lies with everything else that the season remembers, so it goes where the tape goes: each of the three tapes has its own evenings */
export const kept = (): Kept => (season.flags.frame ??= { at: 0, ep: 0, fav: {}, met: {} });
export const keepFrame = () => saveSeason();
let own: Kept | null = null,
  last = 0,
  beat = 0;
/**
 * A sign of life. A page may stand open on the porch for a whole night, so what counts is when somebody last touched anything. After a long silence the clock
 * stands still until the story goes on: nobody loses "previously" by looking at the menu first
 */
const sign = () => {
  const k = kept(),
    n = Date.now();
  if (k !== own) {
    own = k;
    last = k.at;
  }
  if (!last || n - last < AWAY * 3.6e6) last = n;
};
/** hours nobody was here since the story last went on. 0 on the first visit, and 0 for a short break */
export const hoursAway = () => (sign(), (Date.now() - last) / 3.6e6);
/** the story goes on now, and from here on being here is remembered */
export function here() {
  own = kept();
  own.at = last = Date.now();
  if (beat) return;
  beat = 1;
  for (const e of ['keydown', 'pointerdown', 'pointermove', 'wheel']) addEventListener(e, sign, { capture: true, passive: true });
  let t = 0;
  E.hooks.push((dt) => {
    if (E.input.dev === 'pad' && E.input.hit.size) sign();
    if ((t += dt) < 30) return;
    t = 0;
    if (own !== kept() || own.at === last) return;
    own.at = last;
    keepFrame();
  });
}
/** what has been shown at the end of the season, so that nothing is shown twice and nothing comes after the light */
export const shown = { card: 0, light: false };

// ---- how long it takes, and who should know about it
/** minutes for somebody who takes it easy: `Episode.minutes`, from the pace test. The same guess as on the first screen while there is no number yet */
export const minutes = (e: number) => (EPISODES[e - 1] as { minutes?: number } | undefined)?.minutes || 20;
/** "about 25 minutes" */
export const about = (e: number) => `about ${Math.max(5, Math.round(minutes(e) / 5) * 5)} minutes`;
/**
 * The address one can send to somebody. A page that says what it is called (`<link rel="canonical">` in index.html) is believed. Inside a frame of
 * another page nobody can see the real address: then there is none, and the question goes without it
 */
export function address() {
  const own = document.querySelector<HTMLLinkElement>('link[rel=canonical]')?.href;
  if (own) return own;
  try {
    if (window.top !== window.self) return '';
  } catch {
    return '';
  }
  return /^https?:/.test(location.protocol) ? location.origin + location.pathname : '';
}

// ---- words
/** *stress* and nothing else, as HTML */
export const say = (t: string) =>
  t
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/\*(.+?)\*/g, '<i>$1</i>');
/** "Fern, Mr. Koski and the Aho sisters" */
export const and = (l: string[]) => (l.length < 2 ? l[0] || '' : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1]);

// ---- what was said
/** the last lines this player has heard, oldest first: up to scene `i` of episode `ep`, which is about to begin */
export function heard(ep: number, i: number, n = 4): (Said & { ep: number })[] {
  const own = EPISODES[ep - 1]?.before;
  if (own?.length && i === 0) return own.slice(-n).map((l) => ({ at: '', ...l, ep: ep - 1 }));
  const all: (Said & { ep: number })[] = [];
  for (let e = 1; e <= ep; e++) {
    const S = EPISODES[e - 1].scenes;
    for (const l of FRAME[e]?.said || []) {
      const k = S.findIndex((x) => x.id === l.at);
      if (k < 0 || !progress.seen.includes(l.at) || (e === ep && k >= i)) continue;
      all.push({ ...l, ep: e });
    }
  }
  return all.slice(-n);
}
/** a picture from the player's own game for every line: the one that was kept for it, else one from the same scene, else one from the same episode */
export function prints(l: (Said & { ep: number })[]): (Picture | null)[] {
  const used = new Set<string>(),
    pool = album.filter((p) => p.src);
  return l.map((q) => {
    const p =
      pool.find((x) => !used.has(x.id) && q.pic && x.id === q.ep + '.' + q.pic) ||
      pool.find((x) => !used.has(x.id) && q.at && ((x as any).sc === q.at || x.id.startsWith(`${q.ep}.~${q.at}`))) ||
      pool.find((x) => !used.has(x.id) && x.ep === q.ep && !x.id.startsWith('own.')) ||
      pool.find((x) => !used.has(x.id) && x.ep === q.ep) ||
      pool.find((x) => !used.has(x.id) && Math.abs(x.ep - q.ep) < 2) ||
      null;
    if (p) used.add(p.id);
    return p;
  });
}

// ---- time
/** until something is true, and never longer than so many seconds */
export async function upTo(s: Dir, sec: number, f: () => any) {
  let t = 0;
  const off = s.hook((dt) => (t += dt));
  try {
    await s.until(() => t >= (s.fast ? Math.min(sec, 0.1) : sec) || f());
  } finally {
    off();
  }
}
/** something that is on its way, but nobody waits for it longer than so many seconds of their own time: then it is null */
export const soon = <T>(s: Dir, p: Promise<T | null>, sec: number) =>
  s.p<T | null>((res) => {
    const t0 = performance.now();
    p.then(res, () => res(null));
    return s.hook(() => {
      if (performance.now() - t0 > sec * 1000) res(null);
    });
  });

// ---- the glass
/** a sheet of our own over the picture. It is taken away again when the piece ends, whatever happens */
export function sheet(cls: string, ...k: (Node | string | null)[]) {
  const el = h('div', { class: 'sea ' + cls }, ...k);
  ui.root.append(el);
  return el;
}
/** any press at all: a key, a click, a finger, a button on a pad. Gives back a function that stops listening */
export function anyPress(s: Dir, f: () => void) {
  const on = (e: Event) => {
    const k = e as KeyboardEvent;
    if (k.repeat || k.metaKey || k.ctrlKey || k.altKey || /^(F\d+|Tab|Control|Alt|Meta|Shift|CapsLock|AudioVolume.*|Media.*)$/.test(k.key || ''))
      return;
    f();
  };
  addEventListener('keydown', on, true);
  addEventListener('pointerdown', on, true);
  const off = s.hook(() => {
    if (E.input.dev === 'pad' && E.input.hit.size) f();
  });
  return () => {
    removeEventListener('keydown', on, true);
    removeEventListener('pointerdown', on, true);
    off();
  };
}
/** a canvas with what is on the screen now, as it leaves the lens */
export function grab(s: Dir, max = 1600): Promise<HTMLCanvasElement> {
  const was = E.draw;
  E.draw = true;
  return s.p<HTMLCanvasElement>((res) => {
    E.shots.push((from) => {
      const k = Math.min(1, max / Math.max(from.width, from.height)),
        c = document.createElement('canvas');
      c.width = Math.max(2, Math.round(from.width * k));
      c.height = Math.max(2, Math.round(from.height * k));
      c.getContext('2d')!.drawImage(from, 0, 0, c.width, c.height);
      E.draw = was;
      res(c);
    });
  });
}
/** let the level that is open live for a moment without drawing it: people settle, lamps come up */
export function settleWorld(s: Dir, sec: number) {
  const w = s.w,
    n = Math.round(sec * 30);
  for (let i = 0; i < n; i++) {
    for (const a of [...w.actors]) a.update(1 / 30);
    for (const u of w.ups) u(1 / 30, E.t + i / 30);
  }
  for (let i = 0; i < 30; i++) E.pool.update(w, E.cam.position, E.aim, 0.2, E.t);
}
/** no sound of a level while something else is being shown */
export const hushed = () => A.amb('none');
