// Things to do with your hands, first half: ?try=hockeycard, domino, pins, filmstrip, beeps, poster. And ?try=cards for all the cards on one sheet.
import type { Dir } from '../story/director';
import { ui } from '../ui/ui';
import { emptyRoom } from '../levels/empty';
import { cardSheet, CARDS } from '../play/mini/cards';
import { HockeyCard } from '../play/mini/hockeycard';
import { COURSE, Domino, DominoLine, dominoRun } from '../play/mini/domino';
import { props } from '../play/mini/domino-line';
const q = new URLSearchParams(location.search),
  num = (k: string, d: number) => +(q.get(k) || d);
/** every card on one sheet. &side=back, &from=1, &to=30, &w=200, &cols=10 */
async function cards(s: Dir) {
  await s.level(() => emptyRoom('cards', ''));
  ui.mini(
    cardSheet(num('cols', 10), num('w', 200), q.get('side') === 'back' ? 'back' : 'front', num('from', 1), num('to', CARDS.length)),
    [],
    'dimmed',
  );
  await s.fadeIn(0.2);
  await s.wait(s.fast ? 0.1 : 9999);
  ui.mini(null);
}
/** &cards=12,25,20 */
async function hockeycard(s: Dir) {
  await s.level(() => emptyRoom('hockeycard', ''));
  s.play(s.actor('june', 'start'));
  await s.fadeIn(0.2);
  const r = await s.mini(new HockeyCard({ cards: q.get('cards')?.split(',').map(Number) }));
  await s.say('june', `Number ${r.n}. ${r.card.name}.`, { sad: false });
  await s.say('toby', r.card.toby);
}
/** &part=stand or run for one half of it. &last=1 to put down the very last one, &n=12 how many, &hard=1 */
async function domino(s: Dir) {
  await s.level(() => emptyRoom('domino', ''));
  s.play(s.actor('june', 'start'));
  await s.fadeIn(0.2);
  if (q.get('part') !== 'run') {
    const r = await s.mini(new Domino({ n: num('n', 12), last: q.has('last'), hard: num('hard', 1) }));
    await s.say('june', r.steady ? 'Nobody breathe.' : `${r.fell} fell. Nobody saw that.`);
  }
  if (q.get('part') !== 'stand') {
    const l = new DominoLine(s.w, COURSE());
    props(l);
    await dominoRun(s, l, { who: 'june' });
  }
}
export const tries = { cards, hockeycard, domino };
