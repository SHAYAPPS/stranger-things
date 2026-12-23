import type { Dir } from '../story/director';
import { LEVELS } from '../levels/index';
import { E } from '../core/engine';
import { ui } from '../ui/ui';
import { CABINETS, insertCoin, type Machine } from '../play/arcade';
const q = new URLSearchParams(location.search);
/**
 * Stand at a machine: ?try=arcade&id=mothrun (loonlake, nightmail, sawmill, rustbelt, starpike).
 * Several, one after the other: &id=mothrun,sawmill or &id=all. With &secs=12 you step back from each of them after twelve seconds.
 * &short=1 one quarter, one life, Toby. &skill=0.8 a pretend player plays. &who=toby other initials. &sat=1 it is Saturday, &late=1 it is the Friday after.
 */
async function arcade(s: Dir) {
  const all = Object.keys(CABINETS),
    ids = q.get('id') === 'all' ? all : (q.get('id') || 'mothrun').split(','),
    who = q.get('who') || 'june',
    k = q.get('skill'),
    secs = +(q.get('secs') || 1e9);
  if (ids.some((id) => !CABINETS[id])) throw new Error('machines: ' + all.join(', '));
  const w = await s.level(() => LEVELS.town(q.get('v') || 'day'));
  /* by the name of the mark: with only x and z you stand on the roof */
  s.play(s.actor(who, w.marks.arcmid ? 'arcmid' : 'arcin', 0));
  await s.fadeIn(0.3);
  for (const id of ids) {
    let m: Machine | null = null,
      left = secs;
    const off = s.hook((dt) => {
      if (m && left > 0 && (left -= dt) <= 0) m.go();
    });
    const n = await insertCoin(s, id, {
      short: q.has('short'),
      who,
      skill: k === null ? undefined : +k,
      on: (_n, _k, x) => (m = x),
      ...(q.has('sat') && { waves: true }),
      ...(q.has('late') && { late: true }),
    });
    off();
    ui.note('Points', String(n));
    await s.wait(E.draw ? 2 : 0.1);
    ui.noteOff();
  }
}
export const tries = { arcade };
