import type { Dir } from '../story/director';
import { E } from '../core/engine';
import { title, type TitleFilm } from '../levels/title';
const q = new URLSearchParams(location.search);
/** the title film by itself, held at one moment: ?try=film&t=12.4. In the console `__film.t = 20` goes somewhere else */
async function film(s: Dir) {
  const a = performance.now();
  const w = await s.level(() => title()),
    f = w.obj.film as TitleFilm;
  const b = performance.now();
  f.film.ready();
  f.film.warm();
  console.log(`LAB title: built in ${(b - a).toFixed(0)} ms, warm after ${(performance.now() - b).toFixed(0)} ms`);
  const o = ((window as any).__film = { t: +(q.get('t') || 0), run: q.has('run') ? 1 : 0, f });
  E.cine = true;
  E.move({ from: [0, 0, 0], look: [0, 0, 1], dur: 1e6 });
  const late = (dt: number) => {
    o.t += dt * o.run;
    f.seek(o.t);
  };
  E.late.push(late);
  try {
    await s.fadeIn(0.01);
    await s.until(() => false);
  } finally {
    E.late = E.late.filter((x) => x !== late);
  }
}
export const tries = { film };
