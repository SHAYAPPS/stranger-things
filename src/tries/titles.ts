// What stands round the episodes, piece by piece:
//   ?try=titles            the opening titles, 36 seconds (&short: 12 seconds)
//   ?try=film&t=12.4       the film of the titles, held at one moment (&kind=short, lake, later or last; &run: it goes on from there; &still: for less motion)
//   ?try=card&ep=3         the closing card, "next time" and the choice (&found=none, some or all; &helped=fern,koski; &flags=scarf)
//   ?try=next&ep=3         only the three pictures of "next time"; &one=2 holds the second one
//   ?try=nexts             all twenty-four of them on one sheet
//   ?try=before&ep=3       "previously" (&pics: with pictures from an album made up on the spot)
//   ?try=credits           the credits and the last light (&t=40 begins there; &last: only the light)
import type { Dir } from '../story/director';
import { E } from '../core/engine';
import { ui } from '../ui/ui';
import { title, HIT, LAST, LATER, type TitleFilm } from '../levels/title';
import { opening, previously, seasonFrame, credits, lastLight } from '../ui/season';
import { nextOf, pages, shoot } from '../ui/season/next';
import { UNDER, wake } from '../ui/season/opening';
import { Letters } from '../ui/season/letters';
import { FRAME } from '../story/frame';
import { EPISODES } from '../story/index';
import { progress } from '../story/director';
import { define, ofEpisode, type Kind } from '../play/finds/finds';
import { season } from '../play/state';
import { album } from '../play/album';
import { kept } from '../ui/season/common';
const q = new URLSearchParams(location.search),
  ep = () => Math.min(8, Math.max(1, +(q.get('ep') || 1)));

/** the title film by itself. In the console `__film.t = 20` goes somewhere else */
async function film(s: Dir) {
  const a = performance.now();
  const w = await s.level(() => title((q.get('kind') as any) || 'full')),
    f = w.obj.film as TitleFilm;
  const b = performance.now();
  f.film.ready();
  f.film.warm();
  console.log(`LAB title: built in ${(b - a).toFixed(0)} ms, warm after ${(performance.now() - b).toFixed(0)} ms`);
  f.still = q.has('still');
  const o = ((window as any).__film = { t: +(q.get('t') || 0), run: q.has('run') ? 1 : 0, f });
  E.cine = true;
  E.move({ from: [0, 0, 0], look: [0, 0, 1], dur: 1e6 });
  const kind = q.get('kind') || 'full',
    /* when the name comes */
    named = ({ lake: 1e9, later: LATER.end + LAST.name, last: LAST.name } as Record<string, number>)[kind] ?? HIT.name,
    L = new Letters(kind === 'later' || kind === 'last' ? '' : UNDER);
  ui.root.append(L.el);
  f.dot = L.place();
  const late = (dt: number) => {
    o.t += dt * o.run;
    if (kind === 'lake') f.evening(o.t, Math.floor(o.t / 3.5) + 1);
    else f.seek(o.t);
    wake(L, o.t - named);
  };
  E.late.push(late);
  try {
    await s.fadeIn(0.01);
    await s.until(() => false);
  } finally {
    L.remove();
    E.late = E.late.filter((x) => x !== late);
  }
}

/** something in every pocket, so that the card can be looked at before anybody has hidden anything. Nothing of it is saved */
function pretend(e: number, how: string) {
  if (ofEpisode(e).length < 5) {
    const f = (id: string, kind: Kind, name: string, hint: string) => define({ id: 'try.' + e + id, kind, name, text: '', ep: e, hint });
    f('a', 'tape', 'Hot Dish, live at the bowling alley', 'a tape, under the counter of the Heron');
    f('b', 'tape', 'Accordion, side two', 'another one, where it smells of varnish');
    f('c', 'card', 'Chief Virtanen', 'Fern has one more');
    f('d', 'card', 'Moose', 'the dog has it');
    f('e', 'card', 'Mr. Koski', 'somebody on a bench');
    f('f', 'keep', 'A mitten, red, left hand', 'something on the pier');
    f('g', 'keep', 'A folding rule', 'something behind the church');
    f('h', 'loon', 'Duane, on the roof of the Heron', 'look up when you smell pie');
    f('i', 'lamp', 'The lamp by the hydrant', 'a lamp on Third Street that nobody visits');
  }
  const l = ofEpisode(e).map((f) => f.id);
  season.found = how === 'all' ? l : how === 'some' ? l.filter((_, i) => i % 3 === 0 || i === 3) : [];
  season.fav = Object.fromEntries((q.get('helped') || (how === 'none' ? '' : 'fern,koski')).split(',').map((k) => [k, 1]));
  delete season.fav[''];
  season.met = {};
  for (const k of (q.get('flags') || '').split(',')) if (k) season.flags[k] = true;
  progress.seen.push(...EPISODES[e - 1].scenes.map((S) => S.id));
  Object.assign(kept(), { fav: {}, met: {} });
}
async function cardTry(s: Dir) {
  const e = ep();
  pretend(e, q.get('found') || 'some');
  const r = await seasonFrame.after(s, e);
  console.log('LAB card: ' + r);
}
async function next(s: Dir) {
  const e = ep(),
    N = EPISODES[e],
    L = FRAME[e].next,
    one = +(q.get('one') || 0),
    l = one ? [L[one - 1]] : L,
    pics: Promise<HTMLCanvasElement | null>[] = [];
  for (const x of l) {
    const c = await shoot(s, x);
    pics.push(Promise.resolve(c));
  }
  (window as any).__ready = 1;
  const p = pages(s, {
    label: N ? ['Next', `${N.n}. ${N.title}`] : ['Any time', 'Marrow, Michigan'],
    lines: l,
    pics,
    buttons: N ? ['Go on', 'Take a break'] : ['Back to the porch'],
  });
  await s.fadeIn(0.01);
  await p;
}
/** all the pictures of "next time" on one sheet: ?try=nexts (&ep=3 only those of one episode) */
async function nexts(s: Dir) {
  const box = document.createElement('div');
  box.style.cssText =
    'position:fixed;inset:0;z-index:60;background:#111;display:grid;grid-template-columns:repeat(6,1fr);gap:3px;align-content:start;overflow:auto';
  const only = +(q.get('ep') || 0);
  if (only) box.style.gridTemplateColumns = 'repeat(3,1fr)';
  document.body.append(box);
  for (const e of only ? [only] : [1, 2, 3, 4, 5, 6, 7, 8])
    for (const x of FRAME[e].next) {
      const c = await shoot(s, x);
      if (!c) continue;
      c.style.cssText = 'width:100%;display:block';
      box.append(c);
    }
  E.draw = false;
  (window as any).__ready = 1;
  await s.until(() => false);
}
async function before(s: Dir) {
  const e = ep(),
    i = +(q.get('sc') || 0);
  for (let k = 1; k <= e; k++) progress.seen.push(...EPISODES[k - 1].scenes.map((x) => x.id));
  album.length = 0;
  if (q.has('pics'))
    for (const x of [...FRAME[Math.max(1, e - 1)].next, FRAME[e].next[0]]) {
      const c = await shoot(s, x);
      if (c)
        album.push({
          id: `${Math.max(1, e - 1)}.${x.scene}.${album.length}`,
          ep: Math.max(1, e - 1),
          src: c.toDataURL('image/jpeg', 0.8),
          cap: x.text.replace(/\*/g, '').slice(0, 30),
        } as any);
    }
  (window as any).__ready = 1;
  await previously(s, e, i);
}
export const tries = {
  film,
  titles: (s: Dir) => opening(s, q.has('short')),
  card: cardTry,
  next,
  nexts,
  before,
  credits: (s: Dir) => (q.has('last') ? lastLight(s) : credits(s)),
};
