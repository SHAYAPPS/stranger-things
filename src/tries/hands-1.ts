// Things to do with your hands, first half: ?try=hockeycard, domino, pins, filmstrip, beeps, poster. And ?try=cards for all the cards on one sheet,
// ?try=spokes for the one that goes trrrr.
import type { Dir } from '../story/director';
import { ui } from '../ui/ui';
import { Bike } from '../actors/bike';
import { Builder } from '../gfx/builder';
import { mat } from '../gfx/materials';
import { PI } from '../core/util';
import { emptyRoom } from '../levels/empty';
import { LEVELS } from '../levels/index';
import { cardSheet, CARDS } from '../play/mini/cards';
import { HockeyCard } from '../play/mini/hockeycard';
import { spokeCard } from '../play/mini/spokes';
import { COURSE, Domino, DominoLine, dominoRun } from '../play/mini/domino';
import { props } from '../play/mini/domino-line';
import { Pins } from '../play/mini/pins';
import { Filmstrip } from '../play/mini/filmstrip';
import { beeper, hush, listener } from '../play/mini/beeps';
import { hangPoster, Poster, somePoster } from '../play/mini/poster';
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
/** the card in the spokes of a good bicycle, which rolls: slowly, in a hurry, and to a stop. &wet=1: the one that comes out of the lake. &n=25 */
async function spokes(s: Dir) {
  await s.level(() => emptyRoom('spokes', ''));
  s.play(s.actor('ada', 'start'));
  const wet = q.has('wet'),
    b = new Bike('#c8402c', { rust: wet });
  s.w.scene.add(b.g);
  b.put(1.4, wet ? 0.06 : 0, 1.8, 0.5);
  if (wet) b.lay();
  const c = spokeCard(s.w, b, num('n', 25), { wet: wet ? 1 : 0, on: wet });
  await s.fadeIn(0.2);
  await s.cut(async () => {
    s.bg(s.shot({ ...c.view(), dur: 9999 }));
    await s.wait(0.8);
    if (!wet) {
      await c.clip();
      await s.wait(0.6);
      let t = 0;
      /* a stand under it: the wheel turns, the bicycle stays */
      const off = s.hook((dt) => {
        t += dt;
        b.wr.rotation.x += ((t < 3 ? 0.35 : t < 6 ? 0.35 + (t - 3) * 1.2 : Math.max(0, 3.95 - (t - 6) * 1.1)) * dt) / 0.255;
      });
      await s.wait(10);
      off();
    }
    await c.flap();
    await s.say('ada', wet ? "It's *his*." : 'Trrrr.');
    await s.wait(s.fast ? 0.1 : 9999);
  });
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
/** &wind=-1 for a calm evening */
async function pins(s: Dir) {
  await s.level(() => emptyRoom('pins', ''));
  s.play(s.actor('june', 'start'));
  await s.fadeIn(0.2);
  const r = await s.mini(new Pins({ wind: num('wind', 2) }));
  await s.say('june', r.wrong ? `Five lines. ${r.wrong} of them twice.` : 'Five lines. Look where they meet.');
  await s.say('ada', "They *don't*.");
}
/** &from=9 to begin in the middle, &tall=0 for an ordinary lesson, &pace=1.3 for a slower reader */
async function filmstrip(s: Dir) {
  await s.level(() => emptyRoom('filmstrip', ''));
  s.play(s.actor('dez', 'start'));
  await s.fadeIn(0.2);
  const r = await s.mini(new Filmstrip({ from: num('from', 0), tall: q.get('tall') !== '0', pace: num('pace', 1) }));
  await s.say('dez', r.back ? 'I looked again. I *looked* again.' : r.saw ? 'There was somebody in that one.' : 'Nice dam.');
}
/** five things in one house, and somebody in the kitchen. &all=1 to have them all at once */
async function beeps(s: Dir) {
  await s.level(() => LEVELS.house('day'));
  s.play(s.actor('wren', 'hall'));
  const gil = s.actor('gil', [-2.3, 0, -2.5], PI);
  await s.fadeIn(0.4);
  const ears = listener(s, {
    who: gil,
    onStage: (n) => n && s.bark('gil', ['', 'Hello?', 'Is somebody in there?', "I'm coming in, all right? I'm very sorry."][n]),
  });
  const list = [
    beeper(s, { at: [-3.1, 0.38, 2.05], yaw: 0.6, sound: 'watch', after: false }),
    beeper(s, {
      at: [-4.45, 0.55, 0.55],
      yaw: PI / 2,
      sound: 'radio',
      plug: [-4.93, 0.3, 1.02],
      wrong: [{ at: [-4.0, 0.3, -0.13], f: () => s.bark('me', 'That was the lamp.') }],
      after: false,
    }),
    beeper(s, {
      at: [-2.6, 0.012, 1.1],
      sound: 'toy',
      drive: { at: [-2.4, 0, 1.0], r: 0.42 },
      pillow: [
        [-4.5, 0.47, 2.5],
        [-3.6, 0.48, -1.5],
      ],
      after: false,
    }),
    beeper(s, { at: { id: 'phone', name: 'the telephone', p: s.w.obj.phone }, after: false }),
    beeper(s, { at: [0.4, 2.6, 0.9], sound: 'smoke', after: false }),
  ];
  const r = await hush(s, list, { ears, order: q.has('all') ? 'all' : 'worse', onSilence: () => s.bark('me', 'There.') });
  await s.say('me', `${r.cries} noises. ${r.heard > 0.6 ? 'He heard some of them.' : 'He heard nothing.'}`);
}
/** &at=heron (soundbarn, hardware, peltier, reel, hobby, barber, bakery, arcade, lanes, cleaners, or anything else), &sign=Drugstore, &torn=4, &wind=2. Then it hangs on a wall as you left it, on four days, and once it has been taken down */
async function poster(s: Dir) {
  await s.level(() => emptyRoom('poster', ''));
  s.play(s.actor('june', 'start'));
  await s.fadeIn(0.2);
  const st = q.has('look')
    ? somePoster(num('look', 1))
    : await s.mini(
        new Poster({
          at: q.get('at') || 'heron',
          sign: q.get('sign') || undefined,
          torn: num('torn', 0),
          wind: num('wind', 1),
          strips: num('strips', 4),
        }),
      );
  await s.say('june', st.straight ? 'Straight.' : `It's ${Math.abs(st.tilt)} degrees *something*.`);
  /* on a board, on the day it was put up and on three days after it; and one that somebody else has done */
  const b = new Builder();
  b.use(mat('wood', { rough: 0.7 }), '#c9a77c');
  b.box(0, 1.0, -0.03, 2.9, 0.9, 0.04);
  b.build(s.w.scene);
  for (let d = 0; d < 4; d++) hangPoster(s.w, [-1.15 + d * 0.45, 1.5, 0], 0, st, { day: d });
  /* somebody has taken it down */
  hangPoster(s.w, [0.68, 1.5, 0], 0, st, { day: 3 }).take();
  hangPoster(s.w, [1.15, 1.5, 0], 0, somePoster(3), { day: 1 });
  await s.cut(async () => {
    s.bg(s.shot({ from: [0, 1.46, 2.1], look: [0, 1.46, 0], fov: 38, dur: 9999 }));
    await s.wait(s.fast ? 0.1 : 9999);
  });
}
export const tries = { cards, hockeycard, spokes, domino, pins, filmstrip, beeps, poster };
