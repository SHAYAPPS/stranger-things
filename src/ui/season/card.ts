// The closing card: the inlay of June's cassette on the kitchen table. Side A is what happened, side B is what was found and who was helped.
// Five bells, 0.6 seconds apart, one for each kind of thing (`A.five`). What is missing is a hint, and nothing on the card counts against anybody.
// Below the two sides: how long the next one takes, and a question for whoever sent the link.
import { E } from '../../core/engine';
import { A } from '../../core/audio';
import { ui, h } from '../ui';
import { plain } from '../dom';
import { progress, type Dir } from '../../story/director';
import { EPISODES } from '../../story/index';
import { FRAME, HELPED } from '../../story/frame';
import { ofEpisode, type Find, type Kind } from '../../play/finds/finds';
import { has, season } from '../../play/state';
import { clamp } from '../../core/util';
import { TOWN } from '../../play/folk';
import { over, table } from '../../levels/title/table';
import { about, address, and, anyPress, calm, grab, hushed, kept, minutes, settleWorld, shown } from './common';
import { draw, PAGE, THING, TICKS } from './draw';

/** the five kinds, in the order of the bells: what June writes if there was none that day, and where she would look if nobody left a hint */
const KINDS: { k: Kind; none: string; hint: string }[] = [
  { k: 'tape', none: 'no tapes today', hint: 'a tape, near something that hums' },
  { k: 'card', none: 'no cards today', hint: 'a card. Somebody has it' },
  { k: 'keep', none: 'nothing that anybody lost', hint: 'something that is not ours' },
  { k: 'loon', none: 'Duane stayed in', hint: 'Duane was out. Look higher' },
  { k: 'lamp', none: 'all the lamps had moths', hint: 'one lamp with no moths' },
];
/** when things happen on the card, in seconds after it can be seen */
const AT = { ticks: 0.55, tick: 0.12, bells: 1.75, bell: 0.6, helped: 5.0, note: 5.5, ask: 6.0, button: 6.5 };
/** how wide June writes a line, in heights of her letters: a line is as large as it can be and still stays one line (`--em` in season.css) */
const pen = document.createElement('canvas').getContext('2d')!;
const wide = (t: string) => {
  pen.font = "100px 'Permanent Marker'";
  return Math.max(1, pen.measureText(t).width / 100).toFixed(2);
};

/** names as somebody writes them who has 330 units of room */
const names = (l: Find[]) => {
  const n = l.map((f) => plain(f.name).replace(/^(A|An|The) /, (x) => (l.length > 1 ? x.toLowerCase() : x))),
    max = 36;
  for (let k = n.length; k > 1; k--) {
    const t = k === n.length ? and(n) : n.slice(0, k).join(', ') + ' and ' + (n.length - k) + ' more';
    if (t.length <= max) return t;
  }
  return n.length > 1 && n[0].length < 28 ? `${n[0]} and ${n.length - 1} more` : n[0];
};
/** "You helped Fern." Whoever has got further with their own story since this episode began. If nobody has: whom you talked to */
export function helped(): string {
  const who = (id: string) => HELPED[id] || TOWN[id]?.name || '',
    uniq = (l: string[]) => [...new Set(l.filter(Boolean))],
    f = uniq(
      Object.keys(season.fav)
        .filter((k) => season.fav[k] > (kept().fav[k] || 0))
        .map(who),
    );
  /* as many names as fit on one line */
  const some = (l: string[]) => {
    for (let k = l.length; k > 1; k--) {
      const t = and(k < l.length ? [...l.slice(0, k), `${l.length - k} more`] : l);
      if (t.length < 46) return t;
    }
    return l.length > 1 ? `${l[0]} and ${l.length - 1} more` : l[0];
  };
  if (f.length) return `You helped ${some(f)}.`;
  const m = uniq(
    Object.keys(season.met)
      .filter((k) => season.met[k] > (kept().met[k] || 0))
      .map((k) => TOWN[k]?.name || ''),
  );
  return m.length ? `You talked to ${some(m)}.` : '';
}
/** the last line: a question for whoever sent the link. One button copies it, with the address of the page if that can be known */
function question(e: number, d: number) {
  const q = FRAME[e].ask.find((a) => (!a.sc || progress.seen.includes(a.sc)) && (!a.if || a.if()))?.q;
  if (!q) return null;
  const to = address(),
    text = to ? `${q} ${to}` : q,
    line = h('span', { class: 'qq' }, q),
    /* where copying is not allowed it stands there, marked, and whoever wants to can take it by hand */
    byHand = () => {
      const f = h('input', { class: 'cf', readonly: true, value: text, 'aria-label': 'The question, to copy by hand' }) as HTMLInputElement;
      line.replaceWith(f);
      b.remove();
      f.focus();
      f.select();
    },
    b = h(
      'button',
      {
        type: 'button',
        class: 'tp cp',
        onclick: () => {
          try {
            navigator.clipboard.writeText(text).then(() => {
              b.textContent = 'Copied';
              A.sfx('paper', { v: 0.3, r: 1.5 });
            }, byHand);
          } catch {
            byHand();
          }
        },
        onpointerenter: () => A.sfx('ui'),
      },
      'Copy it',
    );
  return h('div', { class: 'qu', style: `--d:${d}s;--em:${wide(q)}` }, h('small', {}, 'For whoever sent you this:'), line, b);
}

/** the card itself. `got`: which of the five bells will ring */
export function inlay(e: number) {
  const P = EPISODES[e - 1],
    N = EPISODES[e],
    F = FRAME[e],
    all = ofEpisode(e),
    got: boolean[] = [],
    n = P.scenes.length;
  const rows = KINDS.map((q, i) => {
    const l = all.filter((f) => f.kind === q.k),
      yes = l.filter((f) => has(f.id)),
      no = l.filter((f) => !has(f.id)),
      full = !no.length,
      T = THING[q.k],
      d0 = AT.bells + i * AT.bell,
      ink = yes.length > 0 || !l.length,
      hint = no.length ? plain(no.find((f) => f.hint)?.hint || q.hint) : '',
      first = yes.length ? names(yes) : ink ? q.none : hint;
    got.push(yes.length > 0 || !l.length);
    return h(
      'li',
      { class: (yes.length ? 'got' : l.length ? 'miss' : 'none') + (full ? ' full' : ''), style: `--d:${d0.toFixed(2)}s` },
      h('span', { class: 'ic', html: draw(T.l, { d0: d0 - 0.06, per: 0.1, ...(yes.length ? { fill: T.f, tint: T.c } : {}) }) }),
      h(
        'span',
        { class: 'tx' },
        h('b', { style: `--em:${wide(first)}` }, first),
        yes.length && hint ? h('small', { style: `--em:${wide(hint)}` }, hint) : null,
      ),
    );
  });
  const who = helped(),
    /* what has not been played has no tick. (Somebody may begin in the middle) */
    seen = (id: string) => progress.seen.includes(id) || !P.scenes.some((S) => progress.seen.includes(S.id)),
    [day, dn, mo] = P.date.replace(',', '').replace(' night', '').split(' ');
  const el = h(
    'div',
    { class: 'cd', role: 'group', 'aria-label': `Episode ${e}, ${P.title}. What you have done, and what you have found` },
    h(
      'div',
      { class: 'sp' },
      h('em', {}, String(e)),
      h('b', {}, P.title),
      h('small', {}, `${day.slice(0, 3)} ${dn} ${mo.slice(0, 3)} 86`),
      /* the shortest tape that one side of this fits on */
      h('i', {}, 'Wexler', h('u', {}, `C-${2 * ([30, 45, 60].find((m) => m >= minutes(e)) || 60)}`)),
    ),
    h(
      'div',
      { class: 'sa' },
      h('h3', {}, 'Side A', h('q', {}, 'what happened'), h('span', { class: 'mn' }, 'Min.', h('i', {}, String(minutes(e))))),
      h(
        'ol',
        { style: `--n:${Math.max(n, 6)}` },
        ...P.scenes.map((S, i) =>
          h(
            'li',
            { class: seen(S.id) ? '' : 'not' },
            h('span', { class: 'tk', html: draw([TICKS[(i * 3 + e) % 5]], { box: '0 0 32 26', d0: AT.ticks + i * AT.tick, per: 0.16 }) }),
            h('span', {}, S.name),
          ),
        ),
      ),
      h('span', { class: 'pg', html: draw(PAGE[e] || [], { box: '0 0 150 96', d0: 0.7, per: 0.24 }) }),
    ),
    h(
      'div',
      { class: 'sb' },
      h('h3', {}, 'Side B', h('q', {}, 'what I found'), h('span', { class: 'mn' }, 'Min.', h('i', {}, 'no hurry'))),
      h('ul', {}, ...rows),
    ),
    h(
      'div',
      { class: 'ft' + (who ? '' : ' alone') },
      who ? h('p', { class: 'hl', style: `--d:${AT.helped}s;--em:${wide(who)}` }, who) : null,
      h('p', { class: 'nt', style: `--d:${who ? AT.note : AT.helped}s;--em:${wide(F.note)}` }, F.note),
      question(e, AT.ask),
      /* how long it takes is what people decide with */
      N ? h('p', { class: 'nx', style: `--d:${AT.ask}s` }, h('b', {}, `Next: ${N.title},`), ` ${about(e + 1)}. It remembers where you are.`) : null,
    ),
  );
  /* a moth comes to look at what is still missing. If nothing is, it takes the lamp */
  const at = rows[Math.max(0, got.indexOf(false))] || rows[4];
  (got.every(Boolean) ? rows[4] : at).append(h('span', { class: 'mo', html: MOTH }));
  return { el, got };
}
/** a small brown moth from above, wings half open */
const MOTH =
  '<svg viewBox="0 0 60 44" aria-hidden="true"><g class="w l"><path d="M29 17C20 5 6 3 3 9c-1 8 10 15 25 14z" fill="#8f7350"/><path d="M28 23C18 22 9 26 12 33c4 6 13 2 17-7z" fill="#a78a62"/><path d="M8 10c5 2 12 5 19 10M9 15c6 2 12 4 18 6" stroke="#5d4830" stroke-width="1.300" fill="none"/><circle cx="13" cy="12.500" r="2" fill="#4a3824"/></g><g class="w r"><path d="M31 17C40 5 54 3 57 9c1 8-10 15-25 14z" fill="#8f7350"/><path d="M32 23C42 22 51 26 48 33c-4 6-13 2-17-7z" fill="#a78a62"/><path d="M52 10c-5 2-12 5-19 10M51 15c-6 2-12 4-18 6" stroke="#5d4830" stroke-width="1.300" fill="none"/><circle cx="47" cy="12.500" r="2" fill="#4a3824"/></g><path d="M30 12c2.400 3 2.500 14 0 19-2.500-5-2.400-16 0-19z" fill="#4c3a26"/><path d="M29.500 13C27 9 25 7 21.500 6M30.500 13C33 9 35 7 38.500 6" stroke="#4c3a26" stroke-width="1.100" fill="none"/></svg>';

/** the kitchen table as a picture, in the shape of this window */
export async function kitchen(s: Dir, half = 0.095): Promise<HTMLCanvasElement | null> {
  await s.level(() => table(half));
  hushed();
  const o = over(innerWidth / innerHeight);
  E.cine = true;
  s.shot({ from: o.from, look: o.look, fov: o.fov, dur: 1e4, hand: 0 });
  settleWorld(s, 0.1);
  await s.wait(0.02);
  const c = await grab(s, 1920);
  c.className = 'bg';
  /* from here on nobody sees the level itself */
  E.draw = false;
  return c;
}

/** how large the card can be here, and in which of its three shapes. An upright one grows with the window, and never gets too small to read */
export function fitCard(el: HTMLElement) {
  const W = innerWidth,
    H = innerHeight,
    tall = W < H * 0.86,
    low = !tall && H < 560,
    [w, k0, x, y] = tall ? [500, 1000, 0.95, 0.95] : low ? [940, 452, 0.95, 0.93] : [960, 600, 0.92, 0.88],
    most = (W * x) / w,
    u = Math.max(Math.min(most, (H * y) / k0), tall ? Math.min(most, 0.74) : 0),
    k = tall ? clamp((H * y) / u, k0, 1080) : k0;
  el.classList.toggle('tall', tall);
  el.classList.toggle('low', low);
  el.classList.toggle('long', k * u > H);
  el.style.setProperty('--u', u.toFixed(4) + 'px');
  el.style.setProperty('--W', String(w));
  el.style.setProperty('--H', k.toFixed(1));
}

/**
 * Lay it on the table, let the bells ring, and wait until somebody turns it over. Gives back the sheet (it is still there, so that the next thing
 * can begin while it is turning) and the function that turns it. `meanwhile` is called as soon as the card has nothing more to say.
 */
export async function card(s: Dir, e: number, o: { label?: string; meanwhile?: () => void } = {}) {
  const bg = await kitchen(s),
    { el, got } = inlay(e),
    back = h('div', { class: 'bk' }),
    inn = h('div', { class: 'in' }, el, back),
    st = h('div', { class: 'st' }, inn),
    root = h('div', { class: 'sea sea-card' + (calm() ? ' calm' : '') }, bg, st);
  let turned = false,
    low = false,
    t = 0,
    k = 0,
    rung = false,
    said = false,
    /* when everything on it could be seen */
    full = -1;
  const n = EPISODES[e - 1].scenes.length;
  /** somebody is in a hurry: everything is there at once */
  const hurry = () => {
    if (full >= 0 || t < 0.4) return;
    full = t;
    root.classList.add('now');
  };
  /** it is in somebody's hand at once, also when the picture for its back is still on the way */
  const take = () => {
    if (turned) return;
    turned = true;
    root.classList.add('up');
    btn.disabled = true;
    A.sfx('paper', { v: 0.35, r: 1.15 });
  };
  const btn: HTMLButtonElement = h(
    'button',
    {
      type: 'button',
      class: 'tp go',
      style: `--d:${AT.button}s`,
      'data-first': true,
      /* somebody who is still pressing keys from the last scene sees the whole card first */
      onclick: () => (full >= 0 && t - full > 0.3 ? take() : hurry()),
      onpointerenter: () => A.sfx('ui'),
    },
    o.label || 'Turn it over',
  );
  el.querySelector('.ft')!.append(btn);
  const fit = () => fitCard(root);
  fit();
  addEventListener('resize', fit);
  shown.card = e;
  /* it comes out of the black by itself: a menu lies above what `ui.fade` draws */
  ui.open({ el: root }, true);
  const off = anyPress(s, hurry);
  s.want = { k: 'mini', auto: take } as any;
  const step = s.hook((dt) => {
    t += dt;
    if (full < 0 && t > AT.button) full = AT.button - 0.4;
    /* a card that is longer than the window moves up when side A is written */
    if (!low && t > 1.3) {
      low = true;
      st.scrollTo({ top: 1e4, behavior: calm() ? 'auto' : 'smooth' });
    }
    while (full < 0 && k < n && t > AT.ticks + k * AT.tick) {
      A.sfx('paper', { v: 0.16, r: 1.7 + 0.12 * (k % 3) });
      k++;
    }
    if (!rung && t > AT.bells - 0.12) {
      rung = true;
      const x = A as any;
      if (x.five) x.five(got);
      else got.forEach((g, i) => A.sfx(g ? 'handbell' : 'click', { v: g ? 0.5 : 0.25, d: i * 0.6 } as any));
    }
    if (!said && full >= 0 && t > Math.max(full, AT.bells) + 0.6) {
      said = true;
      o.meanwhile?.();
    }
  });
  try {
    await s.until(() => turned);
  } finally {
    off();
    step();
    s.want = null;
    removeEventListener('resize', fit);
  }
  /** over it goes, towards whoever is looking, until its back fills the window */
  const turn = () => {
    root.classList.add('turn');
    const b = inn.getBoundingClientRect(),
      dx = innerWidth / 2 - (b.left + b.width / 2),
      dy = innerHeight / 2 - (b.top + b.height / 2);
    inn.style.setProperty('--k', (Math.max(innerWidth / b.width, innerHeight / b.height) * 1.12).toFixed(3));
    inn.style.setProperty('--to', `${dx.toFixed(1)}px, ${dy.toFixed(1)}px`);
    A.sfx('paper', { v: 0.6, r: 0.7 });
    inn.classList.add('over');
  };
  return { root, back, turn, got };
}
/** only the card, by itself, for somebody who wants to put it somewhere else (the end of the season). Ends on black */
export async function inlayOnly(s: Dir, e: number, label = 'Turn it over') {
  const block = ui.blockPause;
  ui.blockPause = true;
  ui.fade(1, 0);
  try {
    await card(s, e, { label });
    A.sfx('paper', { v: 0.6, r: 0.7 });
    ui.close(0.35);
    await s.wait(0.4);
  } finally {
    ui.close();
    E.draw = true;
    ui.blockPause = block;
  }
}
