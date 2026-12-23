// What stands on the glass, by itself. ?try=glass goes through all of it; &only=slip,answers shows some of it. ?try=bar is the bar under a panel,
// ?try=jam what happens when a scene breaks. The first screen, its menus and the settings need no sandbox: they are what the page opens with
// (?clock=2026-10-26T01:26 for another hour, clear the storage to be a stranger).
import type { Dir } from '../story/director';
import { LEVELS } from '../levels/index';
import { E, settings } from '../core/engine';
import { pick, talker } from '../play/talk';
import { Tuner } from '../story/mini';
import { ui } from '../ui/ui';
import { V } from '../core/util';
const q = new URLSearchParams(location.search);
async function glass(s: Dir) {
  await s.level(() => LEVELS.town('dusk'));
  const june = s.actor('june', [-8, -12], 1.6),
    toby = s.actor('toby', [-5.6, -12.4], -1.6);
  s.play(june);
  await s.fadeIn(0.3);
  /** stays until the test player or somebody at the keyboard has done it, and never longer than `n` seconds */
  const some = (n: number) => s.wait(s.fast ? 0.2 : n);
  const PARTS: Record<string, () => Promise<void>> = {
    /* one line, and after a while it breathes */
    async goal() {
      s.goal('Find somebody with a ladder');
      await some(2.5);
      ui.breathe();
      await some(2.6);
    },
    /* a slip of paper: things to cross out, and things to count */
    async slip() {
      const l = [
        { t: 'A bulb', done: false },
        { t: 'Milk', done: false },
        { t: 'Windows', n: 1, of: 5 },
      ];
      s.goal('Dad’s list', l);
      await some(2.4);
      l[0].done = true;
      l[2].n = 3;
      s.goal('Dad’s list', l);
      await some(2.4);
      s.goal('');
    },
    /* a lesson waits until it has been done. The usual ones are shown once per device, so here it is one without a name */
    async lesson() {
      ui.teach('', [
        ['W A S D', 'Walk'],
        ['Mouse', 'Look around'],
      ]);
      await some(4);
      ui.hintOff();
    },
    /* words beside a thing, and lights on the others */
    async prompt() {
      const p = [V(-6.4, 1.1, -13.4), V(-4.2, 1.3, -14.2), V(-9.6, 0.9, -14.4)];
      const off = s.hook(() => {
        ui.prompt(p[0], 'Look under the bench');
        ui.dots([
          { p: p[1], k: 1, kind: 'story' },
          { p: p[2], k: 1, kind: 'side' },
        ]);
      });
      await some(3);
      off();
      ui.dots([]);
      await s.use([-6.4, 1.1, -13.4], 'Turn the valve', { hold: 1.2, r: 3 });
      ui.stay('Let go', 'crouch');
      await some(2);
      ui.stay(null);
    },
    /* somebody to talk to: full while there is something new, an outline afterwards */
    async bubble() {
      let n = 0;
      talker(s, toby, [[['toby', 'I counted again. *Eleven.*']]], { after: ['Still eleven.'], on: (k) => (n = k) });
      await s.until(() => n > 0, { k: 'use', p: toby.pos, r: 1.2 });
      await some(3);
    },
    /* a long line comes in two parts, the name of somebody new says who that is */
    async words() {
      await s.say('fern', 'If you two are going to stand in the door, one of you is letting the heat out and the other is letting the cat in.');
      await s.say('dez', 'Statistics to Needle. I can see you from here. *Wave.* Over.', { radio: true });
    },
    async radio() {
      ui.walkie('Dez');
      await some(1);
      ui.news();
      await some(3);
      ui.walkie(null);
    },
    /* no clock, no letting go of the mouse. `pick` answers for the test player */
    async answers() {
      await pick(s, ['Tell him about the lamp', 'Say it was nothing', 'Ask him what he saw'], { ask: 'You look funny. What is it?' });
    },
    async captions() {
      const was = settings.captions;
      settings.captions = true;
      ui.caption('a bell, a long way out', june.pos.clone().add(V(14, 1, 9)));
      await some(0.8);
      ui.caption('something heavy, very slowly', june.pos.clone().add(V(-14, 1, -4)));
      await some(3);
      settings.captions = was;
    },
    async danger() {
      const was = settings.pattern;
      for (const v of [false, true]) {
        settings.pattern = v;
        ui.apply();
        const off = s.hook(() => ui.threat(0.8, 1, 0.2, 0.5));
        await some(2);
        off();
      }
      settings.pattern = was;
      ui.apply();
      ui.tooHard(3);
      await some(4);
      ui.hintOff();
    },
    /* "We are two": the computer changes hands */
    async two() {
      const was = settings.two;
      settings.two = true;
      ui.hand = 'June';
      ui.pov('Vic', '#e8b0ff', 'Seventeen. The entire night staff of WMRW.');
      settings.two = was;
      if (s.fast) {
        ui.back();
        return;
      }
      await s.until(() => !E.paused);
    },
  };
  for (const k of (q.get('only') || Object.keys(PARTS).join(',')).split(',')) await PARTS[k]();
}
/** Help says a sentence, then lets the right thing glow, then offers to do it. "Step away" is always there: ?try=bar */
async function bar(s: Dir) {
  await s.level(() => LEVELS.station('night'));
  s.play(s.actor('vic', [0, 0], 0));
  await s.fadeIn(0.3);
  await s.mini(new Tuner({ target: 1301, text: 'Is anybody still up? It is only me.', start: 900 }));
}
/** a scene that breaks after two seconds: ?try=jam */
async function jam(s: Dir) {
  await s.level(() => LEVELS.town('dusk'));
  s.play(s.actor('june', [-8, -12], 1.6));
  await s.fadeIn(0.3);
  if (s.fast) return;
  await s.wait(2);
  E.broken?.(new Error('on purpose'), 'hook');
  await s.until(() => false);
}
export const tries = { glass, bar, jam };
