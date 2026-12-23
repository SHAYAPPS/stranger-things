// What there is to do at Toivo's, and what is different on Monday, Wednesday and Saturday.
// All of it is optional and works whether or not he is standing there with a comb behind his ear.
import type { Dir } from '../../../story/director';
import type { Actor } from '../../../actors/actor';
import { E } from '../../../core/engine';
import { A } from '../../../core/audio';
import { PI, V } from '../../../core/util';
import { flag, setFlag } from '../../../play/state';
import { inspect, sit, stand } from '../../../story/kit';
import { Mini } from '../../../story/mini';
import { card, quick, type Day } from '../common-b';
import { leaf, Steps } from '../leaf';
import type { Shop } from '../shell';
import type { BarberObj } from './index';
import { calendar, clock, DOOR, FISH, label, note, paper, plank, story, team, TEAMBACK, wireless } from './paper';
import type { Chair } from './parts';
/** the county final of August 3, 1958, which the station plays again on slow afternoons. Two or three lines at a time */
const GAME: Record<Day, string[][]> = {
  mon: [
    ['Bottom of the fourth. It’s four to four.', 'It has been four to four since lunch, folks.'],
    ['Now batting, Rautio. Big fellow. He cuts my hair.', 'Swing and a miss. He’s better with scissors.'],
    ['Fly ball! Out past the lumber. Into the lake.', 'They’re sending a boy in after it.', 'The boy says he’ll stay in. It’s a hot day.'],
    ['We’re in the sixth. The umpire’s gone for a sandwich.', 'Both sides have agreed to be honest.'],
  ],
  wed: [
    ['Attics, sheds and lofts. Look twice.', 'Call his name, then stand still and listen.'],
    ['Coffee at the Veterans’ Hall till it’s gone.', 'Then there’s more coffee.'],
    ['If you’ve got a whistle, bring a whistle.', 'If you’ve got a dog, bring the dog.'],
  ],
  sat: [
    [
      'Bottom of the ninth. Two out, man on third.',
      'Here’s the pitch. Here’s the throw home.',
      'Rautio has it. He *has* it. He...',
      'Well. It was a hot day, folks.',
    ],
    ['That’s your final. Second in the county.', 'The catcher’s sitting on home plate.', 'Somebody’s brought him an ice cream.'],
  ],
};
const who = () => E.player.a?.id ?? '';
const line = (l: Record<string, string>): string => l[who()] ?? l.any;
const TOLD = 'barber.fish';
/** in the chair: up with the lever, round with a push, and a look at how many of you there are */
class InChair extends Mini<number> {
  help: [string, string][] = [
    ['use', 'Pump'],
    ['A D', 'Turn'],
    ['alt', 'Get down'],
  ];
  private st = new Steps();
  private n = 0;
  constructor(private c: Chair) {
    super(960, 540);
  }
  step() {
    if (this.bot || this.t > 120) return this.win(this.n, 0);
    const d = this.st.read(this);
    if (d) this.c.spin(d * 1.9);
    if (E.input.hit.has('alt')) return this.win(this.n, 0);
    if (!this.click) return;
    const k = E.input.dev === 'touch' ? this.cx / this.W : 0.5;
    if (k < 0.25 || k > 0.75) this.c.spin(k < 0.5 ? -1.9 : 1.9);
    else if (this.c.pump()) this.n++;
    else this.c.sink();
  }
  draw() {}
}
export interface BarberLife {
  off(): void;
}
/** Fill the shop for one afternoon. The poster on the mirror and the wire hanger are the scene's business */
export function barberLife(s: Dir, when: Day): BarberLife {
  const w = s.w,
    S = w.obj.barber as Shop | undefined;
  if (!S) return { off() {} };
  const X = S.obj as unknown as BarberObj,
    P = paper(),
    offs: (() => void)[] = [],
    side = (...a: Parameters<Dir['side']>) => offs.push(s.side(...a));
  /* ---- what is different today */
  let told = Math.min(FISH.length - 1, (flag(TOLD) as number) || 0);
  P.again('door', card(DOOR[when], { bg: '#f4f1e6', fg: '#24406a', tape: true }));
  P.again('cal', calendar(when));
  P.again('clock', clock(when));
  P.again('note', note(when));
  P.again('plank', plank(when));
  P.again('wireless', wireless(when));
  P.again('fish', label(told));
  P.again('sheet', story(told));
  X.fish.len(told);
  X.hair(when === 'wed' ? 'heap' : 'about');
  X.towels(when === 'wed');
  X.move(when === 'sat');
  X.plank(when !== 'sat');
  X.hanger.visible = true;
  X.poster.visible = false;
  X.chairs.forEach((c) => c.sink());
  /* ---- the first chair. The second has the board on it, and on Saturday the cat */
  let been = false;
  side(
    [X.chairs[0].p.x, X.chairs[0].p.y + 0.3, X.chairs[0].p.z],
    'Sit in the chair',
    async () => {
      const a = E.player.a as Actor | undefined,
        c = X.chairs[0];
      if (!a || quick(s)) return s.wait(0.05);
      const from = a.pos.clone(),
        y0 = c.yaw,
        at0 = c.p.y,
        up = V();
      const follow = s.hook(() => {
        a.put(c.root.x, c.root.y, c.root.z, S.yaw(c.yaw));
        a.an.mode = 'sit';
      });
      await s.cut(
        async () => {
          sit(s, a, c.root, S.yaw(c.yaw));
          if (!been) {
            /* first over the shoulder: the room, and the room, and the room */
            s.shot({ from: S.at(-2.72, 1.62, -2.35), to: S.at(-2.6, 1.6, -2.45), look: S.at(3.2, 1.38, -4.5), fov: 46, dur: 5, dof: 0 });
            await s.wait(2.6);
          }
          s.shot({
            from: S.at(0.62, 1.46, -3.55),
            to: S.at(0.42, 1.44, -3.42),
            look: V(c.p.x, c.p.y + 0.62, c.p.z),
            /* it goes up with you */
            track: () => up.setY(c.p.y - at0),
            fov: 40,
            dur: 14,
            dof: 0,
          });
          if (!been && ['june', 'toby', 'dez', 'wren'].includes(who())) {
            been = true;
            await s.wait(0.9);
            await s.say(
              who(),
              line({
                june: 'Forty of me. Not one with good hair.',
                toby: 'There’s a hundred of me. We’re all nine.',
                dez: 'It goes green farther in. That’s iron in the glass.',
                wren: 'They all moved when I did.',
              }),
            );
          }
          been = true;
          await s.mini(new InChair(c));
          c.sink();
          c.to(y0);
          await s.wait(0.5);
        },
        { skip: false },
      );
      follow();
      stand(a);
      const p = S.at(-0.55, 0.012, -3.2);
      a.put(p.x, Math.min(from.y, p.y + 0.05), p.z, S.yaw(PI / 2));
    },
    { r: 1.5, again: true, id: 'barber chair' },
  );
  /* ---- the fish. It only grows while nobody looks */
  let grow = false;
  side(
    X.page,
    'Read about the fish',
    async () => {
      await leaf(s, [story(told)], 480, 620);
      if (told < FISH.length - 1) {
        told++;
        grow = true;
        setFlag(TOLD, told);
      }
    },
    { r: 1.7, again: true, id: 'barber fish' },
  );
  const f = V(),
    g = V();
  const grown = () => {
    grow = false;
    X.fish.len(told);
    P.again('fish', label(told));
    P.again('sheet', story(told));
  };
  offs.push(
    s.hook(() => {
      if (!grow) return;
      f.subVectors(X.fish.p, E.cam.position);
      if (f.length() > 6 || f.normalize().dot(E.cam.getWorldDirection(g)) < 0.55) grown();
    }),
  );
  /* ---- the wireless */
  let n = 0;
  const crowd = s.loop('crowd', { p: X.radio, v: 0 }),
    air = s.loop('static', { p: X.radio, v: 0 });
  let here = false,
    up = 0;
  offs.push(
    s.hook((dt) => {
      const q = w.here === S.zone && S.lit;
      up = Math.max(0, up - dt);
      if (q === here) return;
      here = q;
      if (when !== 'wed') crowd.vol(q ? 0.1 : 0, 0.6);
      air.vol(q ? 0.035 : 0, 0.6);
    }),
  );
  side(
    X.radio,
    'Turn it up',
    async () => {
      A.sfx('dial', { p: X.radio, v: 0.4 });
      if (when !== 'wed') crowd.vol(0.3, 0.3);
      air.vol(0.08, 0.2);
      const G = GAME[when];
      for (const t of G[n % G.length]) await s.say('radio', t, { radio: true, name: 'The radio', after: quick(s) ? 0 : 0.35 });
      n++;
      if (when !== 'wed') crowd.vol(here ? 0.1 : 0, 0.8);
      air.vol(here ? 0.035 : 0, 0.5);
    },
    { r: 1.5, again: true, id: 'barber radio' },
  );
  /* ---- the nine of 1958 */
  side(X.team, 'Look at the team', () => leaf(s, [team, TEAMBACK], 680, 510), { r: 1.25, again: true, id: 'barber team' });
  /* ---- the board */
  side(X.plankAt, 'Read the board', () => leaf(s, [plank(when)], 990, 288), { r: 1.3, again: true, id: 'barber board' });
  /* ---- checkers */
  side(
    X.checkers,
    'Look at the game',
    async () => {
      if (quick(s) || !who()) return s.wait(0.05);
      await inspect(
        s,
        X.checkers.clone().add(V(0, -0.14, 0)),
        [
          [
            who(),
            when === 'sat'
              ? line({
                  june: 'He *moved*.',
                  toby: 'Koski moved! He can win now!',
                  dez: 'Huh. That’s not what I’d have done. It’s better.',
                  any: 'He moved.',
                })
              : line({
                  june: 'Don’t breathe on it.',
                  toby: 'I’d go *there*.',
                  dez: 'Koski wins in three. If he ever goes.',
                  any: 'Better not touch it.',
                }),
          ],
        ],
        { d: 0.62, h: 0.5, fov: 36 },
      );
    },
    { r: 1.35, again: true, id: 'barber checkers' },
  );
  /* ---- a comb out of the blue water */
  side(
    X.comb,
    'Borrow a comb',
    async () => {
      A.sfx('drip', { p: X.comb, v: 0.5 });
      const a = E.player.a;
      a?.do('cover');
      if (quick(s) || !a) return s.wait(0.05);
      await s.wait(1.5);
      A.sfx('drip', { p: X.comb, v: 0.4, r: 0.8 });
      await s.say(
        who(),
        line({
          june: 'It didn’t take.',
          toby: 'It’s cold! It’s going down my *neck*!',
          dez: 'Now I look like my school picture.',
          any: 'That’s cold.',
        }),
      );
    },
    { r: 1.2, id: 'barber comb' },
  );
  return {
    off() {
      offs.forEach((q) => q());
      crowd.stop(0.2);
      air.stop(0.2);
    },
  };
}
