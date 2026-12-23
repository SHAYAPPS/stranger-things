import * as THREE from 'three';
import { A } from '../core/audio';
import { OPENING, PORCH, plays } from '../core/score';
import { SONGS, words, type Medium } from '../core/songs';
import { E } from '../core/engine';
import { LEVELS } from '../levels/index';
import type { Dir } from '../story/director';
import { ui } from '../ui/ui';
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** nothing at all: a quiet page for the sound tests, without a level to build */
async function silence(s: Dir) {
  await s.p(() => {});
}
/** ?try=listen: everything there is to hear, on buttons. For people with ears: nothing here has been judged by a machine */
async function listen(s: Dir) {
  const box = document.createElement('div');
  box.style.cssText =
    'position:fixed;inset:0;overflow:auto;background:#141a20;color:#d8d2c4;font:14px/1.5 system-ui,sans-serif;padding:20px 26px;z-index:99;pointer-events:auto';
  const row = (name: string) => {
      const d = document.createElement('div');
      d.innerHTML = `<div style="margin:14px 0 4px;color:#f3b562">${name}</div>`;
      box.append(d);
      return d;
    },
    key = (to: HTMLElement, name: string, f: () => void, title = '') => {
      const b = document.createElement('button');
      b.textContent = name;
      b.title = title;
      b.style.cssText =
        'margin:2px 4px 2px 0;padding:4px 10px;background:#232c35;color:inherit;border:1px solid #3a4652;border-radius:4px;cursor:pointer';
      b.onclick = () => (A.unlock(), f());
      to.append(b);
    },
    head = document.createElement('div');
  head.style.cssText = 'position:sticky;top:-20px;background:#141a20;padding:8px 0;white-space:pre-line;min-height:66px';
  box.append(head);
  let live: { stop(t?: number): void; line?(): string; now?(): { song: string; line: string }; t?(): number } | null = null,
    said = '';
  const quiet = () => (live?.stop(0.3), (live = null), A.music(null, 0.4), (A.tension = 0)),
    put = (l: typeof live, t = '') => ((live = l), (said = t));
  const ctl = row('Stop, danger');
  key(ctl, 'Stop', quiet);
  key(ctl, 'Ending', () => A.finish());
  const range = document.createElement('input');
  range.type = 'range';
  range.min = '0';
  range.max = '1';
  range.step = '0.01';
  range.value = '0';
  range.oninput = () => (A.tension = +range.value);
  ctl.append(range);
  const cues = row('The score (changes on the bar line)');
  for (const n in A.CUES) if (!['opening', 'short', 'skip'].includes(n)) key(cues, n, () => (live?.stop(0.3), put(null, n), A.music(n)));
  const hits = row('Hits, in the key of whatever is playing');
  for (const k of ['found', 'safe', 'fright', 'caught', 'wrong', 'goodnight', 'home', 'ask', 'answer'] as const) key(hits, k, () => A.hit(k));
  const frame = row('Titles and closing card');
  const opening = (short: boolean) => {
    quiet();
    const o = A.opening(short);
    put({ stop: () => A.music(null, 0.3), t: () => o.t() }, 'opening');
    skip = () => o.skip();
  };
  let skip = () => 0;
  key(frame, 'Opening, 36 s', () => opening(false));
  key(frame, 'Opening, 12 s', () => opening(true));
  key(frame, 'any key', () => skip());
  key(frame, 'five of five', () => (quiet(), A.five([true, true, true, true, true])));
  key(frame, 'three of five', () => (quiet(), A.five([true, false, true, true, false])));
  key(frame, 'previously (sad)', () => (quiet(), A.previously('sad')));
  const songs = row('Songs, each through its own box'),
    pick = document.createElement('select');
  for (const m of ['its own', 'air', 'am', 'tape', 'jukebox', 'speaker', 'drivein', 'hall', 'gym', 'phone', 'drowned']) pick.add(new Option(m));
  songs.append(pick);
  for (const [id, q] of Object.entries(SONGS))
    key(songs, q.title, () => {
      quiet();
      put(
        A.song(id, pick.selectedIndex ? { medium: pick.value as Medium } : {}),
        `${q.title}, ${q.by}, ${q.year}. ${q.note ?? ''}\n${words(id)
          .map((w) => w.line)
          .join(' / ')}`,
      );
    });
  const who = row('Linnea’s refrain, as each porch plays it');
  for (const n of Object.keys(PORCH)) {
    const [by, medium] = plays(n);
    key(who, n, () => (quiet(), put(A.song('linnea', { by, form: 'C', medium }), by)));
  }
  key(who, 'all of them, one by one, then the record', () => {
    quiet();
    const p = A.porches();
    put(p, 'porches');
    const l = Object.keys(PORCH);
    l.forEach((n, i) => setTimeout(() => p.on && p.add(n, V((i % 11) - 5, 0, -4 - i / 4)), 1000 + i * 1900));
    setTimeout(() => p.on && p.record([V(0, 0, -5), V(12, 0, -60)], V(0, 0, 0)), 4000 + l.length * 1900);
  });
  const air = row('The radio');
  for (const list of ['day', 'night', 'thursday'])
    key(air, list, () => (quiet(), put(A.radio([V(0, 0, -2)], { list, onTalk: (_w, t) => (said = t) }), list)));
  key(air, 'next', () => (live as { next?(): void } | null)?.next?.());
  const arc = row('The arcade');
  for (const f of ['faster', 'lose'] as const)
    key(arc, f, () => {
      const t = live as { speed?(x: number): void; lose?(r: number): void } | null;
      if (f === 'lose') t?.lose?.(1.5);
      else t?.speed?.(1.35);
    });
  key(arc, 'eight machines, and the punch line', () => {
    quiet();
    const e = A.eight(Array.from({ length: 8 }, (_, i) => V(i - 3.5, 0, -3)));
    put(e);
    for (let i = 0; i < 8; i++) setTimeout(() => e.on && e.wake(), i * 1700);
    setTimeout(() => e.on && e.punch(), 17000);
  });
  document.body.append(box);
  s.hook(() => {
    const n = live?.now?.(),
      t = live?.t?.();
    head.textContent = `${A.playing || '-'}   danger ${A.heat.toFixed(2)}${t !== undefined ? `   ${t.toFixed(1)} s  ${OPENING.filter((h) => h.t <= t).at(-1)?.what ?? ''}` : ''}\n${said}\n${n ? n.line : (live?.line?.() ?? '')}`;
  });
  await s.until(() => s.fast);
  box.remove();
}
/** a street in the evening with a radio on five porches: walk, and the song goes with you */
async function radio(s: Dir) {
  await s.level(() => LEVELS.town('dusk'));
  s.play(s.actor('june', [-8, -12], 1.6));
  const at = [-30, -18, -6, 6, 18].map((x) => s.up(x, -14, 1.4)),
    r = A.radio(at, { list: 'day', onTalk: (_who, text, sec) => (ui.sub('Vic', '#f08a9a', text), void s.wait(sec).then(() => ui.sub('', '', ''))) });
  s.loops.push(r);
  await s.fadeIn(0.4);
  let was = '';
  s.hook(() => {
    const l = r.now();
    if (!l.who && l.line !== was) ui.sub('', '#cfc8ba', (was = l.line) ? `♪ ${was}` : '');
  });
  await s.wait(3);
  await s.until(() => s.fast);
}
/** everybody answers, one porch after the other, on the beat, and then the record */
async function porches(s: Dir) {
  await s.level(() => LEVELS.town('dusk'));
  s.play(s.actor('june', [-8, -12], 1.6));
  await s.fadeIn(0.4);
  const p = A.porches();
  for (const [i, n] of Object.keys(PORCH).entries()) {
    const wait = p.add(n, s.up(((i * 37) % 80) - 48, i % 2 ? -16 : 2, 1.5));
    await s.wait(wait);
    ui.note(n, plays(n).join(', '));
    await s.wait(1.8);
  }
  p.record([s.up(-8, -16, 1.5), s.up(40, -40, 1.5)], E.player.pos);
  await s.wait(30);
  p.stop(2);
}
export const tries = { silence, listen, radio, porches };
