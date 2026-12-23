// Seven things to do with your hands, each by itself: ?try=lantern, ledger, ringtoss, photobooth, penciltape, scoresheet, tablecloth.
// `watch=1&bot=1` lets the test player show them at a person's pace. docs/handbook/hands/hands-3.md says how scenes use them.
import type { Dir } from '../story/director';
import { LEVELS } from '../levels/index';
import { E } from '../core/engine';
import { V } from '../core/util';
import { Lantern, keepLantern, keptLantern, lanternArt, swapLantern } from '../play/mini/lantern';
const q = new URLSearchParams(location.search);
/** the last thing a game gave back, for the tests */
const gave = (name: string, v: any) => ((window as any).__gave = { name, v });
/** paint one in the kitchen on Thursday, see it over Main Street on Friday. &name= another name, or nothing at all; &only=street */
async function lantern(s: Dir) {
  const name = q.get('name') ?? 'Calloway';
  if (q.get('only') !== 'street') {
    await s.level(() => LEVELS.house('evening'));
    s.play(s.actor('dez', 'dining'));
    await s.fadeIn(0.3);
    const p = await s.mini(
      new Lantern({
        name: name || undefined,
        sketch: name ? 'bell' : null,
        onBlot: () => s.bark('dez', '...That was going to be a star anyway.', { e: 'worried' }),
        onNamed: () => s.bark('dez', "There. That's how it's spelled.", {}),
        onMoth: () => s.bark('dez', 'Hey. One of the good ones.', { e: 'happy' }),
      }),
    );
    gave('lantern', { ...p, art: p.art.width + 'x' + p.art.height });
    keepLantern('try', p);
    await s.wait(0.4);
    await s.fadeOut(0.4);
  }
  const w = await s.level(() => LEVELS.town('fest'));
  const at = w.obj.lanternPos as import('three').Vector3[];
  let k = 0;
  at.forEach((p, i) => {
    if (p.distanceTo(V(-8, 4, -11)) < at[k].distanceTo(V(-8, 4, -11))) k = i;
  });
  const p = at[k];
  s.play(s.actor('wren', [p.x, p.z - 3.2], 0));
  swapLantern(w, k, keptLantern('try', { name: name || 'Calloway', sketch: 'bell' }), { side: Math.PI, light: 4 });
  /* and the neighbours', each in its own hand */
  const near = at.map((_, i) => i).filter((i) => i !== k && at[i].distanceTo(p) < 7);
  ['Aho', 'Pelto', 'Kivela', 'Dunn', 'Maki', 'Aho'].forEach((n, i) => {
    if (near[i] !== undefined)
      swapLantern(w, near[i], lanternArt({ name: n, seed: i + 3, sketch: i % 2 ? ['pine', 'boat', 'fish'][i % 3] : null }), { side: Math.PI });
  });
  await s.cut(async () => {
    s.shot({
      from: [p.x - 0.7, p.y - 0.5, p.z - 2.1],
      to: [p.x + 0.4, p.y - 0.25, p.z - 1.5],
      look: p.clone().add(V(0, 0.02, 0)),
      fov: 40,
      dur: 6,
      dof: 0.6,
      range: 1.4,
    });
    await s.fadeIn(0.4);
    await s.wait(5);
  });
  void E;
}
export const tries = { lantern };
