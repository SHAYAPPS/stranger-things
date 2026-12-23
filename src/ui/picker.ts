// The season as a tape: every scene that has been seen, how much of the shoebox comes from where, and the three tapes that can be in the machine.
import './picker.css';
import { NAME } from '../name';
import { settings } from '../core/engine';
import { EPISODES } from '../story/index';
import { progress } from '../story/director';
import { from as pictures } from '../play/album';
import { count, ofEpisode } from '../play/finds/finds';
import { ahead, erase, rename, shelf, swap } from '../play/tapes';
import { clock } from './front';
import { h, plain } from './dom';
import { ui, type Menu } from './ui';
export const NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
export interface PickO {
  play: (ep: number, sc: number) => void;
  /** another tape has been put in: back to the first screen */
  fresh: () => void;
}
const seen = (e: number, i: number) => settings.unlock || progress.seen.includes(EPISODES[e - 1].scenes[i].id);
/** a question before something is lost. The answer that loses nothing has the focus */
export interface AskO {
  title: string;
  text: string;
  /** does it */
  yes: string;
  /** leaves everything as it is */
  no: string;
  then: () => void;
  /** instead of going back a page */
  not?: () => void;
  /** a third way */
  more?: [string, () => void];
}
export function ask(o: AskO): Menu {
  return {
    el: h(
      'div',
      { class: 'panel' },
      h(
        'div',
        { class: 'pause ask1' },
        h('h2', {}, o.title),
        h('p', { class: 'where' }, o.text),
        h(
          'div',
          { class: 'list' },
          ui.btn(o.no, o.not || (() => ui.back()), { 'data-first': true }),
          ui.btn(o.yes, o.then),
          o.more ? ui.btn(...o.more) : null,
        ),
      ),
    ),
  };
}
/** the inlay of the cassette: Side A is episodes one to four, Side B five to eight */
export function seasonTape(o: PickO): Menu {
  let open = progress.ep;
  const el = h('div', { class: 'panel' }),
    far = ahead();
  const track = (P: (typeof EPISODES)[0]) => {
    const on = P.n === 1 || P.scenes.some((_, i) => seen(P.n, i)),
      all = ofEpisode(P.n),
      shut = open !== P.n || !on,
      shots = shut ? [] : pictures(P.n).slice(-3);
    return h(
      'div',
      { class: 'trk' + (on ? '' : ' no') },
      h(
        'button',
        {
          type: 'button',
          disabled: !on,
          onclick: () => {
            ui.snd('uiok');
            open = open === P.n ? 0 : P.n;
            draw();
            el.querySelector<HTMLElement>(`[data-e="${P.n}"]`)?.focus();
          },
          'data-e': P.n,
          'data-first': P.n === progress.ep,
          'aria-expanded': shut ? 'false' : 'true',
        },
        h('em', {}, String(P.n)),
        h('span', {}, on ? P.title : 'Not recorded yet'),
        on && all.length ? h('i', { title: 'In the shoebox' }, `${count(all)} of ${all.length} found`) : null,
        on ? h('small', {}, P.date + (shut ? '' : `. ${P.blurb}`)) : null,
      ),
      shut
        ? null
        : h(
            'div',
            { class: 'scn' },
            ...P.scenes.map((S, i) =>
              h(
                'button',
                {
                  type: 'button',
                  disabled: !(seen(P.n, i) || (P.n === 1 && i === 0)),
                  class: S.id === progress.at ? 'here' : '',
                  onclick: () => {
                    ui.snd('uiok');
                    o.play(P.n, i);
                  },
                },
                seen(P.n, i) || (P.n === 1 && i === 0) ? `${S.who}: ${S.name}` : `${S.who}`,
              ),
            ),
          ),
      shots.length
        ? h('div', { class: 'shots' }, ...shots.map((p, i) => h('img', { src: p.src, alt: p.cap || '', style: `rotate:${[-2, 1.4, -0.8][i]}deg` })))
        : null,
    );
  };
  const draw = () => {
    el.innerHTML = '';
    el.append(
      h(
        'div',
        { class: 'bigtape' },
        h('div', { class: 'spine', 'aria-hidden': 'true' }, h('b', {}, NAME)),
        ...[EPISODES.slice(0, 4), EPISODES.slice(4)].map((l, i) => h('div', { class: 'side' }, h('h3', {}, 'Side ' + 'AB'[i]), ...l.map(track))),
        h(
          'div',
          { class: 'tfoot' },
          far
            ? h('button', { type: 'button', onclick: () => (ui.snd('uiok'), o.play(far.ep, far.sc)) }, `Back to episode ${NUM[far.ep]}`)
            : h('span', {}, 'Pick a scene to see it again. The story goes on from there.'),
          h('button', { type: 'button', onclick: () => (ui.snd('uiok'), ui.open(tapes(o))) }, 'Somebody else wants to play'),
          h('button', { type: 'button', class: 'dk', onclick: () => ui.back() }, 'Done'),
        ),
      ),
    );
  };
  draw();
  return { el };
}
const DAY = 864e5;
const when = (t: number) => {
  const d = new Date(t),
    n = clock();
  if (!t) return '';
  if (d.toDateString() === n.toDateString()) return 'today';
  if (+n - +d < 6 * DAY) return 'on ' + d.toLocaleDateString('en-US', { weekday: 'long' });
  return 'on ' + d.toLocaleDateString('en-US', { day: 'numeric', month: 'long' });
};
/** three cassettes: everybody has their own */
export function tapes(o: PickO): Menu {
  const el = h('div', { class: 'panel' }),
    /* letters typed on a label are not for the game */
    mine = (e: Event) => e.stopPropagation();
  let naming = -1;
  const put = (i: number) => {
    if (swap(i)) return o.fresh();
    ui.open(
      ask({
        title: 'No room',
        text: 'This browser cannot keep another tape. Yours is still in the machine.',
        yes: 'All right',
        no: 'Back',
        then: () => ui.back(),
      }),
    );
  };
  const one = (i: number) => {
    const t = shelf.list[i],
      cur = i === shelf.cur;
    const label = (): HTMLElement => {
      if (naming !== i) return h('b', {}, t?.name || 'Blank');
      const I = h('input', {
        type: 'text',
        maxlength: 14,
        value: t?.name || '',
        placeholder: 'Whose is it?',
        'aria-label': 'Name on the tape',
        autocomplete: 'off',
        spellcheck: 'false',
      });
      const done = (keep: boolean) => {
        if (naming !== i) return;
        naming = -1;
        if (keep) rename(i, I.value);
        if (keep && !t) return put(i);
        draw(i);
      };
      I.onkeydown = (e) => {
        mine(e);
        if (e.key === 'Enter') done(true);
        if (e.key === 'Escape') done(false);
      };
      I.onkeyup = mine;
      I.onblur = () => done(!!t && !!I.value.trim());
      setTimeout(() => I.focus());
      return I;
    };
    return h(
      'div',
      { class: 'cass' + (cur ? ' in' : '') + (t ? '' : ' new') },
      h(
        naming === i ? 'div' : 'button',
        {
          type: 'button',
          class: 'shell',
          'data-first': cur,
          'aria-label': t ? `${t.name}, episode ${NUM[t.ep]}` : 'A blank tape',
          onclick:
            naming === i
              ? null
              : () => {
                  ui.snd('tape');
                  if (cur) return ui.back();
                  if (t) return put(i);
                  naming = i;
                  draw(i);
                },
        },
        h('span', { class: 'lab' }, label(), h('small', {}, t ? (t.done ? 'All eight episodes' : `Episode ${NUM[t.ep]}`) : 'Nobody’s yet')),
        h('span', { class: 'win', 'aria-hidden': 'true' }, h('i'), h('i')),
      ),
      h(
        'p',
        {},
        t
          ? (cur ? 'In the machine' : `Played ${when(t.last)}`) + (t.found ? `, ${t.found} in the shoebox` : '')
          : 'Put it in and start from the beginning',
      ),
      t
        ? h(
            'div',
            { class: 'less' },
            ui.btn('Rename', () => {
              naming = i;
              draw(i);
            }),
            ui.btn('Erase', () =>
              ui.open(
                ask({
                  title: `Erase ${plain(t.name)}?`,
                  text: 'The place, the shoebox and the pictures on this tape are gone for good.',
                  yes: 'Erase it',
                  no: 'Keep it',
                  then: () => {
                    erase(i);
                    if (cur) return o.fresh();
                    ui.back();
                    draw(i);
                  },
                }),
              ),
            ),
          )
        : null,
    );
  };
  const draw = (at = shelf.cur) => {
    el.innerHTML = '';
    el.append(
      h(
        'div',
        { class: 'shelf' },
        h('h2', {}, 'Whose turn is it?'),
        h('p', { class: 'where' }, 'Everybody has a tape, with their own place and their own shoebox.'),
        h('div', { class: 'three' }, ...[0, 1, 2].map(one)),
        h(
          'div',
          { class: 'list' },
          ui.btn('Done', () => ui.back()),
        ),
      ),
    );
    if (naming < 0) el.querySelectorAll<HTMLElement>('.shell')[at]?.focus({ preventScroll: true });
  };
  draw();
  return { el };
}
