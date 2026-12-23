// The opening titles: the film of one moth (src/levels/title.ts), its music (A.opening, src/core/music/titles.ts), and at the end the name.
import { E, settings } from '../../core/engine';
import { A } from '../../core/audio';
import { ui } from '../ui';
import type { Dir } from '../../story/director';
import { title, HIT, SHORT, type TitleFilm } from '../../levels/title';
import { clamp } from '../../core/util';
import { anyPress, calm } from './common';
import { Letters } from './letters';

export const UNDER = 'A story from Marrow, Michigan, October 1986';
/** how the letters come up, `n` seconds after the switch. They have no light of their own: sixty watts, with a flicker if flicker is allowed */
export const wake = (L: Letters, n: number) =>
  L.lit(n <= 0 ? 0 : settings.flash ? clamp(n / 0.16) * (n < 0.42 ? 0.82 + 0.18 * Math.sin(n * 30) : 1) : clamp(n / 0.5), clamp((n - 1.1) / 0.9));
/** 36 seconds, or 12. Resolves in black, with nothing left on the screen. Any press: the switch and the name, at once */
export async function opening(s: Dir, short = false): Promise<void> {
  const au = A as any,
    /* seconds of the music at which the same thing happens in the film */
    off = short ? SHORT.plus : 0,
    at = (t: number) => t - off,
    end = at(HIT.end);
  ui.blockPause = true;
  ui.fade(1, 0);
  if (!au.opening) A.music(null, 0.4);
  const w = await s.level(() => title(short ? 'short' : 'full')),
    f = w.obj.film as TitleFilm;
  A.amb('none');
  if (s.fast) {
    /* somebody only wants to get past: every place once, and on */
    for (const c of f.cuts) f.seek(Math.max(c.a, 0) + 0.1);
    await s.wait(0.05);
    return;
  }
  f.film.ready();
  f.film.warm();
  const L = new Letters(UNDER);
  L.lit(0);
  ui.root.append(L.el);
  L.place();
  f.dot = L.dot;
  f.still = calm();
  E.cine = true;
  s.bg(E.move({ from: [0, 0, 0], look: [0, 0, 1], dur: 1e6 }));
  let T = -0.05,
    m: any = null,
    heard = -1,
    stuck = 0,
    open = false,
    over = false,
    dark = 1;
  const late = (dt: number) => {
    if (E.paused) return;
    /* the music keeps the time. If it cannot be heard, or stops being played, we count for ourselves */
    if (m) {
      const x = m.t();
      stuck = x === heard ? stuck + dt : 0;
      heard = x;
      if (stuck > (x < 0 ? 4.6 : 0.6)) {
        m = null;
        T = Math.max(T, 0);
      } else T = Math.max(x, T - 0.25);
    } else T += dt;
    if (T < 0) return;
    if (!open) {
      open = true;
      ui.fade(0, 0.7);
    }
    f.seek(short && T < SHORT.from ? SHORT.lead + T : T + off);
    wake(L, T - at(HIT.name));
    if (T > end - 0.6 && dark) {
      dark = 0;
      ui.fade(1, 0.55);
    }
  };
  const press = () => {
    if (T < 0.35 && !short) return;
    const n = at(HIT.name);
    if (T < at(HIT.fourth) - 0.02) {
      if (m) {
        m.skip();
        T = -9;
        T = m.t();
      } else {
        T = at(HIT.fourth);
        A.sfx('switch', { v: 0.6 });
      }
    } else if (T > n + 0.9) over = true;
  };
  const stop = anyPress(s, press);
  s.want = { k: 'mini', auto: press } as any;
  E.late.push(late);
  try {
    if (au.opening && au.c?.state === 'running') m = au.opening(short);
    await s.until(() => T >= end || over);
    if (over) {
      ui.fade(1, 0.35);
      await s.wait(0.4);
    }
  } finally {
    stop();
    s.want = null;
    E.late = E.late.filter((x) => x !== late);
    L.remove();
    ui.fade(1, 0);
  }
}
