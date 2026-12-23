// A sheet that lies over everything: June's shoebox and the camera. It has the keys, the pad and the mouse to itself while it is there,
// whether it was opened from the title, the pause menu, a closing card or in the middle of a walk, and leaves everything as it found it.
import { E, settings } from '../core/engine';
import type { Act } from '../core/input';
import { A } from '../core/audio';
import { isTouch } from '../core/util';
import { ui, h } from './ui';
import './shoebox.css';
export type Way = 'left' | 'right' | 'up' | 'down';
/** what somebody wants, from whatever is in their hands */
export interface Asked {
  /** keys and buttons that went down since the last frame */
  hit: Set<Act>;
  /** arrow keys, the cross of a pad, a stick; held ones repeat */
  way: Way | null;
  dt: number;
}
export interface Over {
  el: HTMLElement;
  /** resolves when the sheet is gone */
  gone: Promise<void>;
  close(): void;
  /** it was opened in the middle of a walk, not from a menu */
  walking: boolean;
}
/** sounds of the sheet itself: the pause menu closes the other buses */
export const snd = (n: string, o: { v?: number; r?: number } = {}) => A.sfx(n, { bus: ((A.bus as any).ui ? 'ui' : 'music') as 'music', ...o });
/** let something make its own sound while the game stands still and its ordinary sounds are shut off: for as long as `f` runs, they go out another way */
export function aloud(f: () => void) {
  const b = A.bus as Record<string, any>,
    was = b.sfx;
  if (!was) return;
  b.sfx = b.ui ?? b.music;
  try {
    f();
  } finally {
    b.sfx = was;
  }
}
/** while the game stands still, the score plays in the next room. What somebody puts on in here has to be this much louder, to be in this one */
export function near() {
  const now = (A.bus as any).music?.gain?.value,
    full = settings.music * 0.8;
  return now > 0 && full > now ? Math.min(3, full / now) : 1;
}
/** somebody has asked their computer for less movement */
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || (settings as any).sway === 0;
export const thumb = () => E.input.dev === 'touch' || isTouch();
const WAYS: Way[] = ['up', 'down', 'left', 'right'];
/** `f` runs once a frame, before anybody else sees the keys. `stick`: false when the stick and the arrow keys mean something else */
export function over(cls: string, label: string, f: (a: Asked) => void, o: { stick?: () => boolean } = {}): Over {
  const host = document.fullscreenElement && document.fullscreenElement !== document.documentElement ? document.fullscreenElement : document.body,
    had = document.activeElement as HTMLElement | null,
    walking = !E.paused && !ui.menu && !ui.blockPause && !!E.world,
    was = { paused: E.paused, draw: E.draw };
  const el = h('div', { class: 'over ' + cls, role: 'dialog', 'aria-modal': 'true', 'aria-label': label, tabindex: -1 });
  for (const n of ['mousedown', 'wheel', 'touchstart', 'touchmove', 'click']) el.addEventListener(n, (e) => e.stopPropagation(), { passive: true });
  /* the browser's own menu belongs to a picture that can be saved, and to nothing else in here */
  el.addEventListener('contextmenu', (e) => {
    e.stopPropagation();
    if (!(e.target as HTMLElement).closest?.('img.real')) e.preventDefault();
  });
  el.addEventListener('pointerdown', (e) => (E.input.dev = e.pointerType === 'mouse' ? 'kb' : 'touch'));
  if (walking) {
    E.paused = true;
    A.mute(true);
  }
  E.input.unlock();
  host.append(el);
  ui.root?.setAttribute('inert', '');
  el.focus({ preventScroll: true });
  let held: Way | null = null,
    wait = 0,
    over = false,
    bad = 0;
  const way = (dt: number): Way | null => {
    const i = E.input;
    for (const w of WAYS)
      if (i.hit.has(w)) {
        held = w;
        wait = 0.36;
        return w;
      }
    let w: Way | null = WAYS.find((k) => i.down.has(k)) ?? null;
    if (!w && (o.stick?.() ?? true) && Math.hypot(i.mx, i.my) > 0.55)
      w = Math.abs(i.mx) > Math.abs(i.my) ? (i.mx > 0 ? 'right' : 'left') : i.my > 0 ? 'up' : 'down';
    if (w !== held) {
      held = w;
      wait = 0.36;
      return w;
    }
    if (w && (wait -= dt) <= 0) {
      wait = 0.11;
      return w;
    }
    return null;
  };
  const step = (dt: number) => {
    if (over) return;
    const w = way(dt),
      hit = new Set(E.input.hit);
    /* the cross of a pad says "up" and "talk" at once, and only "up" is meant */
    if (hit.has('up')) hit.delete('talk');
    E.input.hit.clear();
    try {
      f({ hit, way: w, dt });
      bad = 0;
    } catch (e) {
      /* a sheet that has broken must never be a wall: after the third time it goes away */
      console.error(e);
      if (++bad > 2) me.close();
    }
  };
  E.hooks.unshift(step);
  let done!: () => void;
  const gone = new Promise<void>((r) => (done = r));
  const me: Over = {
    el,
    gone,
    walking,
    close() {
      if (over) return;
      over = true;
      E.hooks = E.hooks.filter((x) => x !== step);
      E.input.hit.clear();
      el.remove();
      ui.root?.removeAttribute('inert');
      E.draw = was.draw;
      if (walking) {
        E.paused = was.paused;
        A.mute(false);
        const u = ui as any;
        if (u.relock) u.relock();
        else {
          E.input.wantLock = !isTouch();
          if (!isTouch()) E.input.lock();
        }
      } else had?.focus?.({ preventScroll: true });
      done();
    },
  };
  return me;
}
/** this element goes on hearing about the finger, wherever it wanders. A finger that is already gone is no reason to stop */
export function grab(e: Element, id: number) {
  try {
    e.setPointerCapture(id);
  } catch {
    /* gone */
  }
}
/** the name of a key, a button, or nothing on a phone */
export const cap = (a: Act | string) => (thumb() ? '' : ui.keycap(a));
