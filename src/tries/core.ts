import type { Dir } from '../story/director';
import { LEVELS } from '../levels/index';
import { E } from '../core/engine';
import { ui } from '../ui/ui';
import { define, drop, show, FINDS } from '../play/finds';
import { leaveBy, pick, talker } from '../play/talk';
import { channel } from '../play/walkie';
import { season } from '../play/state';
import { mat } from '../gfx/materials';
const q = new URLSearchParams(location.search);
/** walk about in any level: ?try=roam&level=town:dusk&who=june&at=x,z,yaw. &as=<scene id> puts in what is hidden in that scene */
async function roam(s: Dir) {
  const [l, v] = (q.get('level') || 'town:dusk').split(':');
  s.id = q.get('as') || '';
  await s.level(() => LEVELS[l](v));
  const [x, z, yaw] = (q.get('at') || '0,-12,0').split(',').map(Number);
  s.play(s.actor(q.get('who') || 'june', [x, z], yaw));
  E.player.canLight = true;
  await s.fadeIn(0.4);
  await s.until(() => false);
}
define({
  id: 'try-spoon',
  kind: 'keep',
  ep: 1,
  name: 'A spoon',
  text: 'Bent the *wrong* way. Somebody was very cross with some ice cream.',
  model: (b) => {
    b.use(mat(null, { color: '#c9ced2', rough: 0.3, metal: 0.7 }));
    b.box(0, 0.004, 0, 0.012, 0.004, 0.12);
    b.sphere(0, 0.004, 0.075, 0.02, 0.006, 0.028, 14, 8);
  },
});
async function talk(s: Dir) {
  season.found = season.found.filter((x) => x !== 'try-spoon');
  await s.level(() => LEVELS.town('dusk'));
  const june = s.actor('june', [-8, -12], 1.6),
    toby = s.actor('toby', [-5.4, -12.2], -1.6);
  s.play(june);
  await s.fadeIn(0.4);
  channel(s, {
    who: 'dez',
    hints: ["Toby's right in front of you.", "He's the one with the bowl cut."],
    banter: [
      [
        ['dez', "You ever think about how a lamp doesn't know what it's lighting?"],
        ['me', 'No.'],
      ],
    ],
  });
  let n = 0;
  talker(
    s,
    toby,
    [
      [
        ['toby', 'You found the sandbox.', { e: 'happy' }],
        ['me', "Is that what it's called?"],
        ['toby', "It's got no sand in it. I checked."],
      ],
      async () => {
        s.two(june, toby, { side: 1, dur: 20 });
        await s.say('toby', 'Do you want half of my sandwich?', { to: june });
        const k = await pick(s, ['Yes, please', "What's *in* it?", 'No']);
        await s.say('toby', ['Good. It was the bad half.', 'Pasty.', "More for me. I'm growing."][k], { to: june });
      },
    ],
    { after: ["That's all I've got.", 'Still all.'], on: (k) => (n = k) },
  );
  drop(s, 'try-spoon', [-7, -14.5]);
  await s.until(() => n > 1, { k: 'use', p: toby.pos, r: 1.2 });
  await show(s, FINDS.get('try-spoon')!, true);
  await leaveBy(s, [-12, -12], 'Go home', { goal: 'Go home when you like', ask: 'Leave Main Street?' });
  ui.note('Done');
  await s.wait(1);
  ui.noteOff();
}
/** in and out of a shop: ?try=shop&id=reel&v=day */
async function shop(s: Dir) {
  const id = q.get('id') || 'reel';
  const w = await s.level(() => LEVELS.town(q.get('v') || 'day'));
  const d = w.at(id + '.door');
  s.play(s.actor('june', [d.x + 4, d.z], 0));
  await s.fadeIn(0.2);
  await s.go('Go in', id + '.in', 0.8);
  await s.wait(3);
  await s.go('Come out again', id + '.door', 0.8);
  await s.wait(3);
}
/** hold up any find by id: ?try=find&id=... */
async function find(s: Dir) {
  await s.level(() => LEVELS.town('dusk'));
  s.play(s.actor('june', [-8, -12], 1.6));
  await s.fadeIn(0.2);
  for (const id of (q.get('id') || [...FINDS.keys()].join(',')).split(',')) await show(s, FINDS.get(id)!, true);
  await s.wait(1);
}
export const tries = { roam, talk, find, shop };
