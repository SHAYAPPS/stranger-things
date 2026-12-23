// Somebody comes in to bowl. Or only to look: that is free, and it is how everybody starts.
import type { Dir } from '../../story/director';
import { leaveBy, pick } from '../../play/talk';
import { lanes } from '../lanes';
import { say, type Line } from '../whitlock/look';
import { lanesLife } from './life';
import './people';
export { rollSome } from './turn';
/** what size one is. Everybody lies about the half */
async function shoes(s: Dir) {
  const i = await pick(s, ['Six', 'Six and a half', 'I only came to look'], { ask: 'What size are you?', bot: 2 }),
    L: Line[][] = [
      [['dot', "You're a six and a half."]],
      [['dot', 'Thank you. Everybody lies about the half.']],
      [['dot', "Looking's free. Everybody says that, and then I'm out a pair of shoes."]],
    ];
  await say(s, L[i]);
  if (i < 2) s.w.obj.shod = true;
}
/**
 * The whole visit, from the door and back to it: opens the place on a weekday afternoon, with Dot behind the counter and Kyle on his plank, and
 * comes back when the player goes out again. `who`: who has come. `v`: 'league' for a Saturday
 */
export async function lanesVisit(s: Dir, o: { who?: string; v?: 'open' | 'league'; stay?: boolean } = {}) {
  await s.level(() => lanes(o.v ?? 'open'));
  const a = s.actor(o.who || 'june', 'door');
  s.play(a);
  if (!s.get('dot')) {
    const d = s.actor('dot', 'dot');
    d.busy('write');
  }
  lanesLife(s);
  s.side('shoes', 'Ask for shoes', () => shoes(s), { r: 1.2, h: 1.1, id: 'lanes shoes' });
  await s.fadeIn(0.8);
  s.bark('dot', "Shut the door, it's heating the street.");
  if (o.stay) return;
  await leaveBy(s, 'doorout', 'Go out', { goal: 'Go when you like', ask: 'Leave the lanes?', yes: 'Yes', no: 'Not yet' });
}
