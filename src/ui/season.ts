// The frame round the episodes: "previously", the opening titles, the closing card, "next time". The pieces are in `season/`, what they say is in
// src/story/frame.ts. `src/main.ts` calls the two functions of `seasonFrame`, and nothing else in here has to be known there:
//   await seasonFrame.before(d, e, i, sat)   just before scene i (from 0) of episode e (from 1) begins, on the black. `sat`: somebody has just sat down
//   await seasonFrame.after(d, e)            when an episode is over and the place is safe, on the black: 'on' or 'break'
// Both do nothing at all when there is nothing to show, and nothing that breaks in here ever keeps anybody from the story.
// After the last episode `after` shows whatever the story has not shown itself: the card, "any time", and the last light, which is always the end.
import './season.css';
import { E } from '../core/engine';
import { ui } from './ui';
import { Cancel, Dir, progress } from '../story/director';
import { EPISODES } from '../story/index';
import { FRAME } from '../story/frame';
import { season } from '../play/state';
import { opening } from './season/opening';
import { previously } from './season/before';
import { card } from './season/card';
import { lastLight } from './season/credits';
import { pages, PATIENCE, shoot } from './season/next';
import { about, AWAY, calm, here, hoursAway, kept, keepFrame, shown, soon, type Kept } from './season/common';

export { opening } from './season/opening';
export { previously } from './season/before';
export { card, inlayOnly } from './season/card';
export { credits, lastLight } from './season/credits';
export { AWAY } from './season/common';

/** the scene of an episode that the titles stand in front of: after the cold open in the first one */
export const titlesAt = (e: number) => {
  const k = EPISODES[e - 1].scenes.findIndex((S) => S.id === FRAME[e]?.titles);
  return k >= 0 ? k : e === 1 ? 1 : 0;
};

/** a piece of the frame is a small scene of its own. It ends when the scene that asked for it ends, and it never takes that one down with it */
async function piece<T>(d: Dir, name: string, none: T, f: (s: Dir) => Promise<T>): Promise<T> {
  const block = ui.blockPause,
    dr = E.draw,
    label = d.label;
  return d.p<T>((res) => {
    const c = new Dir();
    c.fast = d.fast;
    c.label = d.label = `${label} (${name})`;
    /* somebody who plays by themselves (src/bot.ts) looks at the scene they know: what a piece is waiting for has to be seen there */
    Object.defineProperty(c, 'want', { get: () => d.want, set: (v) => (d.want = v) });
    f(c).then(res, (e) => {
      if (e instanceof Cancel) return;
      console.error(`the frame: ${name}`, e);
      ui.fade(1, 0);
      res(none);
    });
    return () => {
      c.end();
      d.want = null;
      d.label = label;
      ui.blockPause = block;
      E.draw = dr;
    };
  });
}

let first = true,
  /* the scene that came last, and the tape it was on */
  at = { e: 0, i: -1 },
  tape: Kept | null = null;
export const seasonFrame = {
  /** what stands in front of a scene: "previously" for somebody who was away, the titles where they belong. Ends on black */
  async before(d: Dir, e: number, i: number, sat = first): Promise<void> {
    const away = hoursAway(),
      mine = kept(),
      was = mine === tape ? at : { e: 0, i: -1 },
      on = was.e === e && was.i === i - 1;
    first = false;
    at = { e, i };
    tape = mine;
    here();
    if (mine.ep !== e || i === 0) Object.assign(mine, { ep: e, fav: { ...season.fav }, met: { ...season.met } });
    keepFrame();
    if (!on) Object.assign(shown, { card: 0, light: false });
    /* the titles belong to the way through the story: nobody gets them who starts a scene again, or picks one from the middle. Only somebody who closed the
       page while the long ones were on gets them once more */
    const T = titlesAt(e),
      titles = i === T && (i === 0 ? was.e !== e : on || (sat && !mine.op));
    if (sat && away > AWAY && progress.seen.length > 1) await piece(d, 'previously', undefined, async (s) => void (await previously(s, e, i)));
    if (titles) await piece(d, 'titles', undefined, (s) => opening(s, e > 1));
    if (titles && e === 1) mine.op = true;
  },

  /** the closing card of an episode, "next time", and the choice */
  async after(d: Dir, e: number): Promise<'on' | 'break'> {
    const N = EPISODES[e];
    at = { e, i: 1e3 };
    keepFrame();
    const r = await piece<'on' | 'break'>(d, 'card', 'on', async (s) => {
      ui.blockPause = true;
      ui.fade(1, 0);
      const n = N || (!shown.light && shown.card !== e) ? await closing(s, e) : 0;
      if (N) return n ? 'break' : 'on';
      /* they have said goodnight: the town goes to bed */
      ui.close();
      if (!shown.light) await lastLight(s);
      return 'break';
    });
    ui.close();
    ui.fade(1, 0);
    if (r === 'on') ui.relock();
    else E.input.unlock();
    return r;
  },
};
/** the card, and on its back the first of the three pictures. Gives back which button it was */
async function closing(s: Dir, e: number): Promise<number> {
  const N = EPISODES[e],
    own = EPISODES[e - 1].next,
    lines = FRAME[e].next.map((q, k) => (own?.[k] ? { ...q, ...own[k] } : q)),
    pics: Promise<HTMLCanvasElement | null>[] = [],
    give: ((c: HTMLCanvasElement | null) => void)[] = [];
  for (let k = 0; k < lines.length; k++) pics.push(new Promise((res) => give.push(res)));
  /* the pictures are taken while the card lies there, one level after the other */
  const develop = async () => {
    for (let k = 0; k < lines.length; k++) {
      give[k](s.fast ? null : await shoot(s, lines[k]));
      await s.wait(0.05);
    }
  };
  let going = false;
  const start = () => {
    if (going) return;
    going = true;
    s.bg(develop());
  };
  const c = await card(s, e, { meanwhile: start, label: 'Turn it over' });
  if (s.fast) return 0;
  start();
  const p = await soon(s, pics[0], PATIENCE);
  /* the card turns, and on its back is the first picture */
  if (p && !calm()) {
    const v = document.createElement('canvas');
    v.width = p.width;
    v.height = p.height;
    v.getContext('2d')!.drawImage(p, 0, 0);
    c.back.append(v);
    c.turn();
    await s.wait(0.85);
  }
  return pages(s, {
    label: N ? ['Next', `${N.n}. ${N.title}`, about(e + 1)] : ['Any time', 'Marrow, Michigan'],
    lines,
    pics,
    buttons: N ? ['Go on', 'Take a break'] : ['Goodnight'],
    under: c.root,
    patience: p ? PATIENCE : 1,
  });
}
