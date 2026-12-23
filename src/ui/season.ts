// The frame round the episodes: "previously", the opening titles, the closing card, "next time". The pieces are in `season/`, what they say is in
// src/story/frame.ts. `src/main.ts` calls the two functions of `seasonFrame`, and nothing else in here has to be known there:
//   await seasonFrame.before(d, e, i)     just before scene i (from 0) of episode e (from 1) begins, on the black
//   await seasonFrame.after(d, e)         after the last scene of an episode, on the black: 'on' or 'break'
// Both do nothing at all when there is nothing to show, and nothing that breaks in here ever keeps anybody from the story.
import './season.css';
import { E } from '../core/engine';
import { A } from '../core/audio';
import { ui } from './ui';
import { Cancel, Dir, progress, save } from '../story/director';
import { EPISODES } from '../story/index';
import { FRAME } from '../story/frame';
import { season } from '../play/state';
import { opening } from './season/opening';
import { previously } from './season/before';
import { card } from './season/card';
import { pages, shoot } from './season/next';
import { calm, here, hoursAway, kept, keepFrame } from './season/common';

export { opening } from './season/opening';
export { previously } from './season/before';
export { card } from './season/card';
export { credits, lastLight } from './season/credits';

/** somebody who has been away for longer than this many hours is told what happened */
export const AWAY = 6;

/** the scene of an episode that the titles stand in front of: after the cold open in the first one */
export const titlesAt = (e: number) => {
  const k = EPISODES[e - 1].scenes.findIndex((S) => S.id === FRAME[e]?.titles);
  return k >= 0 ? k : e === 1 ? 1 : 0;
};

/** a piece of the frame is a small scene of its own. It ends when the scene that asked for it ends, and it never takes that one down with it */
async function piece<T>(d: Dir, name: string, none: T, f: (s: Dir) => Promise<T>): Promise<T> {
  const block = ui.blockPause,
    dr = E.draw;
  return d.p<T>((res) => {
    const c = new Dir();
    c.fast = d.fast;
    c.label = `${d.label} (${name})`;
    f(c).then(res, (e) => {
      if (e instanceof Cancel) return;
      console.error(`the frame: ${name}`, e);
      ui.fade(1, 0);
      res(none);
    });
    return () => {
      c.end();
      ui.blockPause = block;
      E.draw = dr;
    };
  });
}

let first = true,
  at = { e: 0, i: -1 };
export const seasonFrame = {
  /** what stands in front of a scene: "previously" for somebody who was away, the titles where they belong. Ends on black */
  async before(d: Dir, e: number, i: number): Promise<void> {
    const away = hoursAway(),
      was = at,
      came = first;
    first = false;
    at = { e, i };
    here();
    if (kept.ep !== e || i === 0) {
      kept.ep = e;
      kept.fav = { ...season.fav };
      kept.met = { ...season.met };
    }
    keepFrame();
    /* the titles belong to the way through the story: nobody gets them who starts a scene again, or picks one from the middle */
    const T = titlesAt(e),
      titles = i === T && (i === 0 ? was.e !== e : was.e === e && was.i === i - 1);
    if (came && away > AWAY && progress.seen.length > 1) await piece(d, 'previously', undefined, async (s) => void (await previously(s, e, i)));
    if (titles) await piece(d, 'titles', undefined, (s) => opening(s, e > 1));
  },

  /** the closing card of an episode, "next time", and the choice. The place is kept before anything is shown */
  async after(d: Dir, e: number): Promise<'on' | 'break'> {
    const N = EPISODES[e];
    if (N) {
      progress.ep = e + 1;
      progress.sc = 0;
      progress.at = N.scenes[0].id;
      save();
    }
    at = { e, i: 1e3 };
    keepFrame();
    const r = await piece<'on' | 'break'>(d, 'card', 'on', async (s) => {
      ui.blockPause = true;
      ui.fade(1, 0);
      const F = FRAME[e].next,
        own = EPISODES[e - 1].next,
        lines = F.map((q, k) => (own?.[k] ? { ...q, ...own[k] } : q)),
        pics: Promise<HTMLCanvasElement | null>[] = [];
      let give: ((c: HTMLCanvasElement | null) => void)[] = [];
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
      if (s.fast) return 'on';
      start();
      const p = await pics[0];
      /* the card turns, and on its back is the first picture */
      if (p && !calm()) {
        const v = document.createElement('canvas');
        v.width = p.width;
        v.height = p.height;
        v.getContext('2d')!.drawImage(p, 0, 0);
        c.back.append(v);
        const b = c.inn.getBoundingClientRect();
        c.inn.style.setProperty('--k', (Math.max(innerWidth / b.width, innerHeight / b.height) * 1.12).toFixed(3));
        A.sfx('paper', { v: 0.6, r: 0.7 });
        c.inn.classList.add('over');
        await s.wait(0.85);
      }
      const n = await pages(s, {
        label: N ? ['Next', `${N.n}. ${N.title}`] : ['Any time', 'Marrow, Michigan'],
        lines,
        pics,
        buttons: N ? ['Go on', 'Take a break'] : ['Back to the porch'],
        under: c.root,
      });
      return n === 0 && N ? 'on' : 'break';
    });
    ui.close();
    ui.fade(1, 0);
    if (r === 'on') ui.relock();
    else E.input.unlock();
    return r;
  },
};
