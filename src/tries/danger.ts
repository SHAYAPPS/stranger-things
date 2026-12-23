import type { Dir } from '../story/director';
import { LEVELS } from '../levels/index';
import { Tuner, Winch } from '../story/mini';
import { E } from '../core/engine';
/** somewhere plain to stand while a panel is on */
async function pier(s: Dir) {
  await s.level(() => LEVELS.shore('night'));
  s.play(s.actor('ray', [0, 0], 0));
  await s.fadeIn(0.3);
}
/** a panel by itself, again and again */
const panel = (make: (s: Dir) => { run(): Promise<any>; auto(): void; stop(): void }) => async (s: Dir) => {
  await pier(s);
  await s.mini(make(s));
  await s.wait(1);
};
export const tries: Record<string, (s: Dir) => Promise<void>> = {
  winch: panel(
    (s) =>
      new Winch({
        len: 26,
        hard: 1.1,
        at: [
          [0.35, () => s.bark('ray', 'Come on. *Come* on.')],
          [0.68, () => s.bark('ray', "It's pulling *back!*", { e: 'scared' })],
        ],
      }),
  ),
  signal: panel(
    () =>
      new Tuner({
        target: 1951 / 1.5,
        start: 900,
        text: "June? ... June, are you there? ... I can hear you on the radio. I can hear *everybody*. There's a telephone. I am trying not to sit down.",
        name: 'Toby',
        drift: 1.2,
        need: 9,
        others: [
          [820, 'A ball game, a long way off'],
          [1010, 'A preacher in Sault Ste. Marie'],
          [1180, 'Rain, probably'],
        ],
      }),
  ),
};
void E;
