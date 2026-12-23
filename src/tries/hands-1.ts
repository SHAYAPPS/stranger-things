// Things to do with your hands, first half: ?try=hockeycard, domino, pins, filmstrip, beeps, poster. And ?try=cards for all the cards on one sheet.
import type { Dir } from '../story/director';
import { ui } from '../ui/ui';
import { emptyRoom } from '../levels/empty';
import { cardSheet, CARDS } from '../play/mini/cards';
const q = new URLSearchParams(location.search);
/** every card on one sheet. &side=back, &from=1, &to=30, &w=200, &cols=10 */
async function cards(s: Dir) {
  await s.level(() => emptyRoom('cards', ''));
  const n = (k: string, d: number) => +(q.get(k) || d);
  ui.mini(cardSheet(n('cols', 10), n('w', 200), q.get('side') === 'back' ? 'back' : 'front', n('from', 1), n('to', CARDS.length)), [], 'dimmed');
  await s.fadeIn(0.2);
  await s.wait(s.fast ? 0.1 : 9999);
  ui.mini(null);
}
export const tries = { cards };
