// Sandbox: Old Marrow and the shore. `?try=evening`, `ringing&v=bell`, `upstairs`, `adrift`, `store`, `everybody`, `lineup`, `keeps`,
// `searchers`, `lakeroad&v=fog`. Everywhere `&who=june` plays somebody else, and `&found=1` puts the things of the thirty-six into their hands
import type { Dir } from '../story/director';
import { LEVELS } from '../levels/index';
import { E } from '../core/engine';
import { ui } from '../ui/ui';
import { folk } from '../actors/cast';
import type { Keep } from '../levels/oldtown/marks';
import { hands, oldtownLife, person, restless, standAll, thirtySix } from '../levels/oldtown';
import { shoreLife } from '../levels/shore';
import { mat } from '../gfx/materials';
import { Builder } from '../gfx/builder';
const q = new URLSearchParams(location.search),
  who = (d: string) => q.get('who') || d;
if (q.get('found')) hands.all = true;
/** the Lindqvists' house from bottom to top, with everything in it that can be touched */
async function upstairs(s: Dir) {
  const w = await s.level(() => LEVELS.oldtown(q.get('v') || 'deep'));
  s.play(s.actor(who('toby'), 'lindhall'));
  oldtownLife(s);
  await s.fadeIn(0.4);
  await s.go('Go upstairs', 'landing', 1);
  await s.go('Look into the bathroom', 'bath', 1);
  await s.go('Look at the beds', 'kids', 1);
  await s.go('Look out of the window', 'window', 1);
  await s.go('Go down to the kitchen', 'lindkit', 1);
  await s.go('Go out the back', 'lindback', 1.2);
  void w;
}
/** all thirty-six, standing where the lake has put them. Walk up to one and read who it was. Now and then all of them turn */
async function everybody(s: Dir) {
  const w = await s.level(() => LEVELS.oldtown(q.get('v') || 'deep'));
  s.play(s.actor(who('toby'), 'north'));
  await standAll(w);
  oldtownLife(s, { only: ['checkers', 'pram', 'book', 'harmonium', 'notice'] });
  for (const p of w.obj.stills as any[]) {
    const o = p.userData.who;
    if (!o) continue;
    s.side(
      [p.position.x, p.position.y + 1.25, p.position.z],
      'Look at ' + (o.year === 1951 ? 'him' : 'them'),
      () => ui.note(`${o.year}. ${o.name || '(no name)'}. ${o.was}. ${o.tell}`),
      { again: true, r: 1.5, id: 'soul' + o.year + o.name },
    );
  }
  const stop = restless(w, { every: 14 });
  await s.fadeIn(0.4);
  await s.go('Walk down the street', 'mid', 1.6);
  await s.go('Go on to the green', 'green', 1.6);
  stop();
}
/** the same people five at a time in front of a camera, 2.6 s each. &year=1970 shows only that one */
async function lineup(s: Dir) {
  const w = await s.level(() => LEVELS.oldtown(q.get('v') || 'deep')),
    y = +(q.get('year') || 0),
    all = thirtySix.filter((p) => p.stands !== false && (!y || p.year === y));
  s.play(s.actor('toby', 'north'));
  await s.fadeIn(0.2);
  await s.cut(async () => {
    for (let k = 0; k < all.length; k += 5) {
      const five = all.slice(k, k + 5),
        g = five.map((p, i) => person(w, p, (i - (five.length - 1) / 2) * 0.95, -12, Math.PI));
      void s.shot({ from: [0, 1.4, y ? -14.2 : -16.1], look: [0, 1, -12], fov: 46, dur: 2.6 });
      await s.wait(2.6);
      g.forEach((m) => (m.visible = false));
    }
  });
}
/** every place where somebody would have put something down for a minute, with a red pin standing in it */
async function keeps(s: Dir) {
  const shoreV = q.get('shore'),
    w = await s.level(() => (shoreV ? LEVELS.shore(shoreV) : LEVELS.oldtown(q.get('v') || 'deep')));
  s.play(s.actor(who('toby'), shoreV ? 'mid' : 'north'));
  for (const k of w.obj.keeps as Keep[]) {
    const b = new Builder();
    b.use(mat(null, { rough: 0.5, key: 'trypin' }), '#d8402a');
    b.cyl(0, 0, 0, 0.004, 0.03, 0.16, 8);
    b.sphere(0, 0.18, 0, 0.035, 0.035, 0.035, 10, 8);
    const g = b.build(w.scene);
    g.position.copy(k.p);
    s.side([k.p.x, k.p.y + 0.2, k.p.z], k.n, () => ui.note(`${k.n}: ${k.where}`), { again: true, r: 1.5, id: k.n });
  }
  await s.fadeIn(0.4);
  await s.go('Have a look round', shoreV ? 'end' : 'lindgate', 1.6);
}
/** the first minute of the game, for walking about in */
async function evening(s: Dir) {
  await s.level(() => LEVELS.oldtown('bell'));
  s.play(s.actor(who('wren'), 'green'));
  oldtownLife(s);
  await s.fadeIn(1);
  await s.go('Walk home', 'lindgate', 1.6);
}
/** the first room of the game, and the church behind it: &v=bell, hour or deep. The rope swings the bell */
async function ringing(s: Dir) {
  const v = q.get('v') || 'bell',
    w = await s.level(() => LEVELS.oldtown(v));
  s.play(s.actor(who(v === 'deep' ? 'toby' : 'wren'), 'ropeside'));
  oldtownLife(s, {
    only: ['ringers', 'tally', 'ladder', 'stool', 'satchel', 'lantern', 'hat', 'mitten', 'hymns', 'churchwall', 'harmonium', 'book'],
  });
  s.side(w.at('rope').setY(1.6), 'Pull the rope', () => void (w.obj.bellV = 2.4), { again: true, r: 1.2, id: 'try-rope' });
  await s.fadeIn(0.6);
  await s.go('Go into the church', 'nave', 1.2);
  await s.go('Walk up to the altar', 'altar', 1.4);
  await s.go('Go back to the rope', 'ropeside', 1);
  await s.go('Go outside', 'green', 1.6);
}
/** every room that has been under water for thirty-five years: what is light has gone up, what lies still has silt on it */
async function adrift(s: Dir) {
  await s.level(() => LEVELS.oldtown('deep'));
  s.play(s.actor(who('toby'), 'parlour'));
  oldtownLife(s);
  await s.fadeIn(0.4);
  await s.go('Look round the kitchen', 'lindkit', 1);
  await s.go('Go upstairs', 'kids', 1);
  await s.go('Cross over to the school', 'schoolin', 1.2);
  await s.go('Go to the church', 'nave', 1.4);
  await s.go('Go to the store', 'store', 1.2);
}
/** Halvorsen's, with the Lamplighter in the street. Ring a bell in the house it is near, and it goes to the other end of its round. &v=hour: nobody there */
async function store(s: Dir) {
  const v = q.get('v') || 'deep',
    w = await s.level(() => LEVELS.oldtown(v));
  s.play(s.actor(who(v === 'hour' ? 'june' : 'toby'), 'storefront'));
  oldtownLife(s);
  if (v !== 'hour') s.hunter({ at: [1.5, 9], patrol: [[1.5, 9], [-1.2, 20], [0.5, 27], [1.2, -8]], walk: 1.2, run: 3.4, sight: 9 }).set('lure'); // prettier-ignore
  await s.fadeIn(0.4);
  await s.go('Go into the store', 'store', 1.2);
  await s.go('Look at the pigeonholes', 'pigeonholes', 1);
  await s.go('Use the exchange', 'exchange', 1);
  await s.until(() => w.obj.exchange.on >= 0 || s.fast);
  await s.go('Go out again', 'storefront', 1.4);
}
/** Tuesday morning at the shore, with a dozen people at their places */
async function searchers(s: Dir) {
  const w = await s.level(() => LEVELS.shore('grey'));
  s.play(s.actor(who('ada'), [-3.4, -12.5], -1.2));
  (w.obj.posts as string[]).forEach((n, i) => s.actor('v' + i, n, undefined, folk(300 + i, 86, 0.45)));
  for (let i = 1; i < 5; i++) s.actor('t' + i, 'stand' + i, undefined, folk(320 + i, 86, 0.45));
  shoreLife(s);
  await s.fadeIn(0.4);
  await s.go('Get a coffee', 'coffee', 1);
  await s.go('Look at the map', 'hood', 1);
  const m = w.obj.map;
  for (const [u, v] of [
    [0.3, 0.86],
    [0.52, 0.84],
    [0.74, 0.88],
  ])
    (m.pin(u, v), await s.wait(0.4));
  await s.go('Go down to the divers', 'divers', 1.2);
}
/** the shore in any weather: &v=gold, grey, night, dawn, fog */
async function lakeroad(s: Dir) {
  const v = q.get('v') || 'gold';
  await s.level(() => LEVELS.shore(v));
  s.play(s.actor(who(v === 'fog' ? 'toby' : 'june'), 'mid'));
  E.player.canLight = true;
  shoreLife(s);
  await s.fadeIn(0.4);
  if (v === 'fog') await s.go('Follow the road', 'mailbox', 1.4);
  else {
    await s.go('Go down to the water', 'end', 1.4);
    await s.go('Go out on the dock', 'dock', 1.2);
  }
}
export const tries = { evening, ringing, upstairs, adrift, store, everybody, lineup, keeps, searchers, lakeroad };
