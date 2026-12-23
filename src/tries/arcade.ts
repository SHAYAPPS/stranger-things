import type { Dir } from '../story/director';
import { LEVELS } from '../levels/index';
import { E } from '../core/engine';
import { ui } from '../ui/ui';
import { CABINETS, insertCoin } from '../play/arcade';
const q = new URLSearchParams(location.search);
/**
 * Stand at a machine: ?try=arcade&id=mothrun (loonlake, nightmail, sawmill, rustbelt, starpike).
 * &short=1 one quarter, one life, Toby. &skill=0.8 a pretend player plays. &who=toby other initials. &sat=1 it is Saturday, &late=1 it is the Friday after.
 */
async function arcade(s: Dir) {
  const id = q.get('id') || 'mothrun',
    who = q.get('who') || 'june',
    k = q.get('skill');
  if (!CABINETS[id]) throw new Error('machines: ' + Object.keys(CABINETS).join(', '));
  const w = await s.level(() => LEVELS.town(q.get('v') || 'day')),
    m = w.marks.arcmid ? w.at('arcmid') : w.at('arcin');
  s.play(s.actor(who, [m.x, m.z], 0));
  await s.fadeIn(0.3);
  const n = await insertCoin(s, id, {
    short: q.has('short'),
    who,
    skill: k === null ? undefined : +k,
    ...(q.has('sat') && { waves: true }),
    ...(q.has('late') && { late: true }),
  });
  ui.note('Points', String(n));
  await s.wait(E.draw ? 2 : 0.1);
  ui.noteOff();
}
export const tries = { arcade };
