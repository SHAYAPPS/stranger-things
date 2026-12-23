// The credits: everybody in Marrow by name, beside pictures of the places from the opening titles, a week later. And the last light, which is the player's.
//   await credits(s)                     105 seconds and the switch. Ends on black
//   await credits(s, { light: false })   without the switch, if the story has had it already
//   await lastLight(s)                   only the end: the town goes to bed, one lamp is left, and somebody has to press something
// The words are in src/story/frame.ts (TOWNSPEOPLE, PLAYED, MADE, LAST), the thirty-six come from src/play/finds/thirtysix.ts.
import { E } from '../../core/engine';
import { A } from '../../core/audio';
import { ui, h } from '../ui';
import type { Dir } from '../../story/director';
import { HELPED, LAST as FOR, MADE, PLAYED, TOWNSPEOPLE, type Credit } from '../../story/frame';
import { season } from '../../play/state';
import { album, type Picture } from '../../play/album';
import { title, LAST, LATER, type TitleFilm } from '../../levels/title';
import { clamp } from '../../core/util';
import { anyPress, calm, hushed, shown } from './common';
import { kitchen } from './card';
import { paper } from './before';
import { Letters } from './letters';
import { across, lightOut } from './opening';

/** one line of the song: a page of names is on for as long */
const LINE = 7.5;
/** who belongs to which side story */
const WHOSE: Record<string, string[]> = {
  pelto: ['wally', 'tina'],
  dunn: ['dunn', 'posy'],
  aho: ['helmi', 'lempi'],
  peltier: ['peltier', 'luc'],
  whitlock: ['marcus', 'lorraine'],
  tierney: ['della'],
  vic: ['lou', 'vera'],
};
interface Lost {
  id: string;
  year: number;
  name: string;
  age: number;
  was: string;
}
/** the thirty-six, once there is a table of them. Until then only the years are known: one every October, and two the first time */
const book = Object.values(import.meta.glob('../../play/finds/thirtysix.ts', { eager: true }))[0] as any;
export const lost: Lost[] =
  book?.thirtySix || Array.from({ length: 36 }, (_, i) => ({ id: '', year: 1950 + Math.max(1, i), name: '', age: 0, was: '' }));
const called = (l: Lost): string => (book?.called ? book.called(l) : '');

interface Page {
  /** when, in seconds of the song */
  t: number;
  el: HTMLElement;
}
const row = (c: Credit, i: number, full: boolean) =>
  h('li', { style: `--d:${(0.25 + i * 0.22).toFixed(2)}s` }, h('b', {}, c[1]), (full && c[3]) || c[2] ? h('span', {}, (full && c[3]) || c[2]) : null);
const page = (t: number, head: string, rows: (HTMLElement | null)[], cls = ''): Page => ({
  t,
  el: h('section', { class: 'pg ' + cls }, head ? h('h2', {}, head) : null, h('ul', {}, ...rows)),
});
/** cut a list into so many pages, as evenly as it goes */
const split = <T>(l: T[], n: number) =>
  Array.from({ length: n }, (_, i) => l.slice(Math.round((i * l.length) / n), Math.round(((i + 1) * l.length) / n)));

/** every page there is */
function book_(): Page[] {
  const got = Object.keys(season.fav).filter((k) => season.fav[k] > 0),
    /* whoever the player has helped comes first, by name. What became of them stands with their place in town, like everybody's */
    mine = new Set(got.flatMap((k) => WHOSE[k] || [k])),
    done = new Set(got.filter((k) => season.fav[k] >= 3).flatMap((k) => WHOSE[k] || [k])),
    helped = Object.values(TOWNSPEOPLE)
      .flatMap((g) => g.who)
      .filter((c) => mine.has(c[0])),
    P: Page[] = [];
  P.push(
    page(
      0.6,
      'You played',
      PLAYED.map((c, i) => row(c, i, false)),
      'two',
    ),
  );
  if (helped.length)
    P.push(
      page(
        LINE,
        'You helped',
        helped.map((c, i) => row([c[0], c[1], ''], i * (helped.length > 9 ? 0.6 : 1), false)),
        helped.length > 9 ? 'two many' : helped.length > 6 ? 'two' : '',
      ),
    );
  const put = (k: keyof typeof TOWNSPEOPLE, t: number, n: number) =>
    split(TOWNSPEOPLE[k].who, n).forEach(
      (l, i) =>
        l.length &&
        P.push(
          page(
            t + i * LINE,
            TOWNSPEOPLE[k].head,
            l.map((c, j) => row(c, j, done.has(c[0]))),
          ),
        ),
    );
  put('shore', LATER.lake, 2);
  put('air', LATER.booth, 1);
  put('dam', LATER.bench, 1);
  put('main', LATER.vista, 3);
  split(lost, 3).forEach((l, i) =>
    P.push(
      page(
        LATER.boats + i * LINE,
        'The thirty-six',
        l.map((q, j) => {
          const n = called(q);
          return h(
            'li',
            { class: n ? '' : 'no', style: `--d:${(0.3 + j * 0.5).toFixed(2)}s` },
            h('em', {}, String(q.year)),
            n ? h('b', {}, n) : null,
            n ? h('span', {}, `${q.was}, ${q.age}`) : null,
          );
        }),
        'lost',
      ),
    ),
  );
  P.push({ t: LATER.home, el: h('section', { class: 'pg made' }, ...MADE.map((l, i) => h('p', { style: `--d:${0.3 + i * 0.25}s` }, l))) });
  P.push({ t: LATER.home + LINE, el: h('section', { class: 'pg last' }, h('p', { style: '--d:.3s' }, FOR)) });
  return P;
}
/** up to four pictures from the player's own game, spread over the season, the ones the photographer liked best */
function best(n = 4): Picture[] {
  const l = album.filter((p) => p.src);
  if (l.length <= n) return l;
  return Array.from({ length: n }, (_, i) => {
    const part = l.slice(Math.floor((i * l.length) / n), Math.floor(((i + 1) * l.length) / n));
    return part.reduce((a, b) => ((((b as any).worth ?? 0.5) as number) > ((a as any).worth ?? 0.5) ? b : a));
  });
}

/** the clock of the film, from the moment the town is seen from the lake for the last time. `to` moves it on */
interface Clock {
  now(): number;
  to(t: number): void;
}
/** the end of everything: somebody comes home, the town goes to bed, and one lamp is left with its moths and the name, until somebody presses the switch */
async function wait(s: Dir, f: TitleFilm, L: Letters, c: Clock) {
  const say = h('p', { class: 'home' }, "Everybody's home."),
    btn = h('button', { type: 'button', class: 'tp', 'data-first': true, onclick: () => (off = true) }, 'Turn off the porch light');
  let off = false,
    ready = false;
  const box = h('div', { class: 'sw' }, say, btn);
  L.el.append(box);
  const stop = anyPress(s, () => {
    /* somebody in a hurry gets to the last three houses. The switch waits for everybody */
    if (ready) off = true;
    else if (c.now() < LAST.ask - 0.1) c.to(LAST.ask - 0.05);
  });
  s.want = { k: 'mini', auto: () => (ready ? (off = true) : c.now() < LAST.ask - 0.1 && c.to(LAST.ask - 0.05)) } as any;
  const up = s.hook(() => {
    const n = c.now() - LAST.name;
    L.lit(clamp(n / 0.14));
  });
  /* what one hears: steps on a porch, a door that sticks, and then the lights */
  const heard: [t: number, f: () => void][] = [
    [0.9, () => across(f, 'thud', 0.24, 1.5)],
    [1.5, () => across(f, 'thud', 0.2, 1.7)],
    [2.05, () => across(f, 'thud', 0.22, 1.4)],
    [2.6, () => across(f, 'creak', 0.26)],
    [3.3, () => across(f, 'shut', 0.32, 1.2)],
    ...LAST.off.map((t, i): [number, () => void] => [t, () => lightOut(f, i, 1.3)]),
    [LAST.ask, () => (A as any).hit?.('ask')],
  ];
  try {
    for (const [t, f] of heard.sort((a, b) => a[0] - b[0])) {
      await s.until(() => c.now() >= t || s.fast);
      if (c.now() < t + 0.2) f();
    }
    await s.until(() => c.now() >= LAST.row || s.fast);
    box.classList.add('on');
    btn.focus({ preventScroll: true });
    E.input.unlock();
    ready = true;
    await s.until(() => off);
  } finally {
    stop();
    up();
    s.want = null;
  }
  shown.light = true;
  A.sfx('switch', { v: 1 });
  (A as any).hit?.('answer');
  box.classList.remove('on');
  /* a filament takes its time, and the moths need a moment to believe it */
  let t = 0;
  const end = s.hook((dt) => {
    t += dt;
    f.power = t < 0.03 ? 1 : 0.2 * Math.exp(-t * 2.2);
    f.company = clamp(1 - (t - 0.5) / 2.4);
    L.lit(t < 0.03 ? 1 : 0.16 * Math.exp(-t * 3));
  });
  await s.wait(3.6);
  ui.fade(1, 1.2);
  await s.wait(2);
  end();
}

/** the film, drawn from a clock of our own */
async function stage(s: Dir, kind: 'later' | 'last') {
  const w = await s.level(() => title(kind)),
    f = w.obj.film as TitleFilm;
  hushed();
  f.film.ready();
  f.film.warm();
  f.still = calm();
  E.cine = true;
  s.bg(E.move({ from: [0, 0, 0], look: [0, 0, 1], dur: 1e6 }));
  return f;
}

/** Everybody by name. Any press shows the next page. Call it on black, with nothing playing */
export async function credits(s: Dir, o: { light?: boolean } = {}): Promise<void> {
  const block = ui.blockPause,
    root = h('div', { class: 'sea sea-credits' + (calm() ? ' calm' : '') }),
    P = book_(),
    L = new Letters('');
  let f: TitleFilm | null = null,
    T = -1,
    k = -1,
    next = false,
    off = () => {};
  const late = (dt: number) => {
    if (E.paused || T < 0) return;
    T = clock(dt);
    if (f) f.seek(Math.max(T, bg ? LATER.lake - 1 : 0));
  };
  /* the song keeps the time, so that a page turns with the line even if a level took a second to build */
  let from = 0,
    shift = 0;
  const a = A as any,
    clock = (dt: number) => (a.c?.state === 'running' ? a.c.currentTime - from + shift : T + dt);
  let bg: HTMLCanvasElement | null = null;
  ui.blockPause = true;
  ui.fade(1, 0.2);
  try {
    if (s.fast) {
      if (o.light !== false) await lastLight(s);
      return;
    }
    const pics = best(),
      papers: HTMLElement[] = [];
    if (pics.length) {
      bg = await kitchen(s, 0.14);
      for (const p of pics) {
        const e = await s.p<HTMLElement | null>((res) => void paper(p, 620).then(res, () => res(null)));
        if (e) papers.push(e);
      }
    } else f = await stage(s, 'later');
    if (f) f.beside = 1;
    if (bg) root.append(bg);
    papers.forEach((e, i) => {
      e.classList.add('q' + i);
      e.style.animationDelay = `${0.5 + i * 3.4}s`;
    });
    root.append(h('div', { class: 'pile' }, ...papers), h('div', { class: 'veil' }));
    ui.root.append(root, L.el);
    L.place();
    const turn = () => {
      const old = root.querySelector('.pg');
      if (old) {
        old.classList.add('gone');
        old.classList.remove('pg');
      }
      root.querySelectorAll('.gone').forEach((e) => e !== old && e.remove());
      k++;
      root.append(P[k].el);
      root.classList.toggle('home', P[k].t >= LATER.home);
    };
    A.music('credits', { at: 'now' } as any);
    from = a.c?.currentTime || 0;
    T = 0;
    turn();
    E.late.push(late);
    E.draw = true;
    ui.fade(0, 1.2);
    off = anyPress(s, () => (next = true));
    s.want = { k: 'mini', auto: () => (next = true) } as any;
    if (!f) {
      /* while the prints are being laid down, the lake is being built */
      await s.wait(0.6);
      const g = await stage(s, 'later');
      g.beside = 1;
      f = g;
    }
    f.dot = L.dot;
    const F = f;
    F.glow = (i, t) => {
      const q = LATER.boats + Math.floor(i / 12) * LINE + 0.4 + (i % 12) * 0.5;
      return clamp((t - q) / 0.9) * (called(lost[i]) ? 1 : 0.26);
    };
    if (o.light === false) F.power = F.company = 0;
    await s.until(() => {
      if (next) {
        next = false;
        const n = P[k + 1]?.t ?? LATER.end;
        if (T > P[k].t + 0.5) {
          shift += n - T;
          T = n;
        }
      }
      while (k + 1 < P.length && T >= P[k + 1].t) turn();
      if (bg && T >= LATER.lake - 0.9) {
        root.classList.add('lake');
        bg = null;
      }
      return T >= LATER.end;
    });
    off();
    s.want = null;
    root.querySelector('.pg')?.classList.add('gone');
    if (o.light === false) {
      ui.fade(1, 1.5);
      await s.wait(1.8);
      return;
    }
    /* the song is over, or it has been hurried through and has to stop now */
    A.music(null, 2.5);
    root.classList.add('done');
    await wait(s, F, L, {
      now: () => T - LATER.end,
      to: (t) => {
        shift += t + LATER.end - T;
        T = t + LATER.end;
      },
    });
  } finally {
    off();
    s.want = null;
    E.late = E.late.filter((x) => x !== late);
    E.cam.clearViewOffset();
    E.draw = true;
    root.remove();
    L.remove();
    ui.fade(1, 0);
    ui.blockPause = block;
  }
}

/** The porch, the name and the switch, without anything before it. Call it on black; ends on black */
export async function lastLight(s: Dir): Promise<void> {
  const block = ui.blockPause;
  ui.blockPause = true;
  ui.fade(1, 0);
  const L = new Letters('');
  L.lit(0);
  let late: ((dt: number) => void) | null = null;
  try {
    const f = await stage(s, 'last');
    if (s.fast) {
      f.seek(0);
      shown.light = true;
      await s.wait(0.05);
      return;
    }
    ui.root.append(L.el);
    f.dot = L.place();
    let t = 0;
    late = (dt) => {
      if (E.paused) return;
      f.seek((t += dt));
    };
    E.late.push(late);
    ui.fade(0, 1.4);
    await wait(s, f, L, { now: () => t, to: (x) => (t = x) });
  } finally {
    if (late) E.late = E.late.filter((x) => x !== late);
    L.remove();
    ui.fade(1, 0);
    ui.blockPause = block;
  }
}
/** names of the side stories, for whoever wants to say "You helped" somewhere else */
export { HELPED };
