// "Previously", for somebody who has been away for more than six hours: prints from their own album on the kitchen table, one on top of the other,
// each with a line that was really said. Without any pictures: the lake in the evening, and a porch lamp comes on with every line.
import { E } from '../../core/engine';
import { A } from '../../core/audio';
import { ui, h } from '../ui';
import type { Dir } from '../../story/director';
import type { Picture } from '../../play/album';
import { title, type TitleFilm } from '../../levels/title';
import { anyPress, calm, heard, hushed, prints, say, sheet, upTo } from './common';
import { kitchen } from './card';
import { speaker } from './next';

/** seconds of one line */
const LINE = 3.5;
/** the album's own prints, as soon as they are there (src/ui/print.ts) */
const lab = Object.values(import.meta.glob('../print.ts', { eager: true }))[0] as any;

const load = (src: string) =>
  new Promise<HTMLImageElement | null>((res) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => res(null);
    i.src = src;
  });
/** a print on paper, as something for the page */
export async function paper(p: Picture, w = 760): Promise<HTMLElement | null> {
  const i = await load(p.src);
  if (!i) return null;
  if (lab?.drawPrint) {
    const c: HTMLCanvasElement = lab.drawPrint(i, { w, cap: p.cap, seed: lab.seedOf?.(p.id), date: lab.labDate?.(p) });
    c.className = 'pp lab';
    return c;
  }
  return h('figure', { class: 'pp' }, i, p.cap ? h('figcaption', {}, p.cap) : null);
}

/** fifteen seconds before scene `i` of episode `ep` goes on. false if there is nothing to tell */
export async function previously(s: Dir, ep: number, i: number): Promise<boolean> {
  const L = heard(ep, i),
    P = prints(L);
  if (!L.length) return false;
  const seen = P.some(Boolean);
  ui.blockPause = true;
  ui.fade(1, 0);
  let over = false;
  const root = sheet('sea-before' + (seen ? '' : ' lake') + (calm() ? ' calm' : '')),
    said = h('p', { class: 'ln' }),
    lb = h('p', { class: 'tp lb' }, 'Last time');
  let film: TitleFilm | null = null,
    lit = 0,
    t = 0,
    late: ((dt: number) => void) | null = null,
    off = () => {};
  try {
    const pile = h('div', { class: 'pile' });
    const papers: (HTMLElement | null)[] = [];
    if (seen) {
      const bg = await kitchen(s, 0.12);
      if (bg) root.append(bg);
      for (const p of P) papers.push(p ? await s.p<HTMLElement | null>((res) => void paper(p).then(res, () => res(null))) : null);
    } else {
      const w = await s.level(() => title('lake'));
      film = w.obj.film as TitleFilm;
      hushed();
      film.film.ready();
      film.film.warm();
      film.still = calm();
      E.cine = true;
      s.bg(E.move({ from: [0, 0, 0], look: [0, 0, 1], dur: 1e6 }));
      late = (dt) => {
        if (E.paused) return;
        film!.evening((t += dt), lit);
      };
      E.late.push(late);
    }
    root.append(pile, said, lb);
    off = anyPress(s, () => (over = true));
    s.want = { k: 'mini', auto: () => (over = true) } as any;
    ui.fade(0, 0.7);
    A.previously?.();
    await upTo(s, 0.7, () => over);
    for (let k = 0; k < L.length && !over; k++) {
      const v = speaker(L[k].who);
      if (papers[k]) {
        papers[k]!.classList.add('q' + (k % 4));
        pile.append(papers[k]!);
        A.sfx('paper', { v: 0.5, r: 0.8 + 0.1 * k });
      }
      lit = k + 1;
      if (film) A.sfx('switch', { v: 0.16, r: 0.8 });
      said.innerHTML = `<b style="color:${v.c}">${v.n}</b><span>${say(L[k].text)}</span>`;
      said.classList.remove('on');
      void said.offsetWidth;
      said.classList.add('on');
      const d = Math.min(LINE - 0.5, 0.9 + L[k].text.length * 0.052);
      A.say(v.p, L[k].text, d, { radio: true, who: L[k].who, pace: (v as any).pace } as any);
      await upTo(s, LINE, () => over);
    }
    A.hush();
    ui.fade(1, 0.5);
    await s.wait(0.55);
  } finally {
    off();
    s.want = null;
    if (late) E.late = E.late.filter((x) => x !== late);
    root.remove();
    ui.fade(1, 0);
  }
  return true;
}
