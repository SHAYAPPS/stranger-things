// "Next time": three pictures from the coming episode and three lines, ten seconds, and with the last one the choice: go on, or take a break.
// It stands in front of the choice, so that somebody who stops for tonight takes something along.
import * as THREE from 'three';
import { E } from '../../core/engine';
import { A } from '../../core/audio';
import { ui, h } from '../ui';
import { VOICE } from '../../actors/cast';
import type { Actor } from '../../actors/actor';
import { Cancel, type Dir } from '../../story/director';
import type { Next, Shot } from '../../story/frame';
import { calm, grab, hushed, say, settleWorld, soon, upTo } from './common';

/** seconds of one picture; the bells of `A.music('next')` ring on them */
export const PAGE_LEN = 3;
/** seconds that somebody is made to wait for a picture, at the very most */
export const PATIENCE = 12;

/** take one of the pictures: open its level, put everybody in their place, let them live for a second, and press the button. null if it could not be taken */
export async function shoot(s: Dir, q: Shot): Promise<HTMLCanvasElement | null> {
  if (!q.level) {
    /* painted, in the shape of the window */
    const k = Math.min(1, 1600 / Math.max(innerWidth, innerHeight));
    return q.paint ? q.paint(Math.round(innerWidth * k), Math.round(innerHeight * k)) : null;
  }
  const x = E as any,
    was = x.tape;
  try {
    const w = await s.level(q.level),
      a: Record<string, Actor> = {};
    hushed();
    E.cine = true;
    for (const [id, at, yaw] of q.cast || [])
      try {
        a[id] = s.actor(id, at as any, yaw);
      } catch (e) {
        if (e instanceof Cancel) throw e;
        /* somebody this town does not have (yet): the picture is taken without them */
        console.warn('"next time", ' + q.scene, e);
      }
    if (q.cam)
      s.shot({
        from: new THREE.Vector3(...(q.cam[0] as [number, number, number])),
        look: new THREE.Vector3(...(q.cam[1] as [number, number, number])),
        fov: q.cam[2],
        dur: 1e4,
        hand: 0,
      });
    try {
      q.set?.(s, w, a);
    } catch (e) {
      const one = Object.values(a)[0];
      if (e instanceof Cancel || (!q.cam && !one)) throw e;
      if (!q.cam) s.close(one, { ang: 0.5, d: 1.7, dur: 1e4, fov: 38 });
    }
    settleWorld(s, q.wait ?? 1.3);
    /* the way it looked when it came over the antenna */
    if (typeof was === 'number') x.tape = 0.55;
    await s.wait(0.02);
    settleWorld(s, 0.1);
    return await grab(s, 1600);
  } catch (e) {
    if (e instanceof Cancel) throw e;
    console.warn('no picture for "next time": ' + q.scene, e);
    return null;
  } finally {
    if (typeof was === 'number') x.tape = was;
  }
}

/** what everybody else calls somebody who is only "Dad" to the one he talks to */
const CALLED: Record<string, string> = { marcus: 'Mr. Whitlock', linnea: 'June’s mom' };
/** who says it, and in which color */
export const speaker = (who: string) => (VOICE[who] ? { ...VOICE[who], n: CALLED[who] || VOICE[who].n } : { n: who, c: '#cfc8ba', p: 1 });

/**
 * Three pictures on the whole screen, each with its line, and buttons with the last one. `pics` may still be on their way: a picture is shown when it is there.
 * Gives back the number of the button.
 */
export async function pages(
  s: Dir,
  o: {
    /** on the piece of tape: "Next", "2. The Bicycle", "about 25 minutes" */
    label: string[];
    lines: Next[];
    pics: Promise<HTMLCanvasElement | null>[];
    buttons: string[];
    under?: HTMLElement | null;
    /** how many seconds a line waits for its picture before it is shown without one */
    patience?: number;
  },
) {
  const pg = o.lines.map((l, i) => {
      const v = speaker(l.who);
      return h(
        'div',
        { class: 'pg p' + (i % 3) + (l.paint ? ' said' : '') },
        h('p', { class: 'ln', html: `<b style="color:${v.c}">${v.n}</b><span>${say(l.text)}</span>` }),
      );
    }),
    root = h(
      'div',
      { class: 'sea sea-next' + (calm() ? ' calm' : '') },
      ...pg,
      h('p', { class: 'tp lb' }, h('small', {}, o.label[0]), h('span', {}, o.label[1]), o.label[2] ? h('small', { class: 'mi' }, o.label[2]) : null),
    );
  let picked = -1,
    asked = false,
    hurry = false;
  const row = h(
    'div',
    { class: 'bt' },
    ...o.buttons.map((b, i) =>
      h(
        'button',
        {
          type: 'button',
          class: 'tp' + (i ? ' two' : ''),
          'data-first': !i,
          disabled: true,
          onclick: () => (picked = i),
          onpointerenter: () => A.sfx('ui'),
        },
        b,
      ),
    ),
  );
  root.append(row);
  if (o.under) root.prepend(o.under);
  ui.open({ el: root }, true);
  /* a press shows the next picture */
  const push = () => {
    if (!asked) hurry = true;
  };
  const on = (e: Event) => {
    if ((e as KeyboardEvent).repeat || /^(Tab|Control|Alt|Meta|Shift|F\d+)$/.test((e as KeyboardEvent).key || '')) return;
    push();
  };
  addEventListener('keydown', on);
  root.addEventListener('pointerdown', on);
  s.want = { k: 'mini', auto: () => (asked ? (picked = 0) : push()) } as any;
  try {
    let patience = o.patience ?? PATIENCE;
    for (let i = 0; i < pg.length; i++) {
      const put = (c: HTMLCanvasElement | null) => {
          if (!c || c.parentNode) return;
          c.className = 'im';
          pg[i].prepend(c);
        },
        c = await soon(s, o.pics[i], patience);
      hurry = false;
      if (c) put(c);
      else {
        /* the line does not wait any longer. If the picture comes after all, it is there */
        patience = 1;
        o.pics[i].then(put, () => 0);
      }
      /* the bells begin with the first picture */
      if (!i) A.music('next', { at: 'now' } as any);
      pg[i - 1]?.classList.remove('on');
      pg[i].classList.add('on');
      const v = speaker(o.lines[i].who),
        t = o.lines[i].text;
      /* a slide says nothing. It clicks */
      if (o.lines[i].paint) A.sfx('click', { v: 0.7 } as any);
      else A.say(v.p, t, Math.min(2.7, 0.8 + t.length * 0.05), { radio: true, who: o.lines[i].who, pace: (v as any).pace } as any);
      await upTo(s, i === pg.length - 1 ? 0.9 : PAGE_LEN, () => hurry);
      if (i === 0 && o.under) o.under.remove();
    }
    asked = true;
    root.classList.add('ask');
    for (const b of row.querySelectorAll('button')) b.disabled = false;
    if (!('ontouchstart' in window)) row.querySelector('button')!.focus({ preventScroll: true });
    await s.until(() => picked >= 0);
    A.sfx('uiok');
    root.classList.add('bye');
    ui.fade(1, 0);
    await s.wait(0.5);
    return picked;
  } finally {
    removeEventListener('keydown', on);
    s.want = null;
  }
}
