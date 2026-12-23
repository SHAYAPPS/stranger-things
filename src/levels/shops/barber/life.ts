// What there is to do at Toivo's, and what is different on Monday, Wednesday and Saturday.
// All of it is optional and works whether or not he is standing there with a comb behind his ear.
import type { Dir } from '../../../story/director';
import type { Actor } from '../../../actors/actor';
import { E } from '../../../core/engine';
import { A } from '../../../core/audio';
import { PI, V } from '../../../core/util';
import { setFlag } from '../../../play/state';
import { sit, stand } from '../../../story/kit';
import { Mini } from '../../../story/mini';
import { kind, Life, quick, type Day, type LifeO } from '../common-b';
import { leaf, Steps } from '../leaf';
import type { Shop } from '../shell';
import type { BarberObj } from './index';
import { calendar, firsts, FISH, label, paper, plank, story, team, TEAMBACK, TOLD, told } from './paper';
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
export function barberLife(s: Dir, day: string, o: LifeO = {}): BarberLife {
  const w = s.w,
    S = w.obj.barber as Shop | undefined;
  if (!S) return { off() {} };
  const X = S.obj as unknown as BarberObj,
    P = paper(),
    when = kind(day),
    L = new Life(s, S, o);
  X.dress(day);
  X.hanger.visible = true;
  X.poster.visible = false;
  X.chairs.forEach((c) => c.sink());
  /* ---- the first chair. The second has the board on it, and on Saturday the cat */
  let been = false;
  L.side(
    'chair',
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
      try {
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
            if (!been) {
              been = true;
              await s.wait(0.9);
              await L.say({
                june: 'Forty of me. Not one with good hair.',
                toby: 'There’s a hundred of me. We’re all nine.',
                dez: 'It goes green farther in. That’s iron in the glass.',
                wren: 'They all moved when I did.',
              });
            }
            await s.mini(new InChair(c));
            c.sink();
            c.to(y0);
            await s.wait(0.5);
          },
          { skip: false },
        );
      } finally {
        follow();
      }
      stand(a);
      const p = S.at(-0.55, 0.012, -3.2);
      a.put(p.x, Math.min(from.y, p.y + 0.05), p.z, S.yaw(PI / 2));
    },
    { r: 1.5 },
  );
  /* ---- the fish. It only grows while nobody looks */
  let n = told(),
    grow = false;
  L.side(
    'fish',
    X.page,
    'Read about the fish',
    async () => {
      await leaf(s, [story(n)], 480, 620);
      if (n >= FISH.length - 1) return;
      setFlag(TOLD, ++n);
      grow = true;
    },
    { r: 1.7 },
  );
  const f = V(),
    g = V();
  L.hook(() => {
    if (!grow) return;
    f.subVectors(X.fish.p, E.cam.position);
    if (f.length() < 6 && f.normalize().dot(E.cam.getWorldDirection(g)) > 0.55) return;
    grow = false;
    X.fish.len(n);
    P.again('fish', label(n));
    P.again('sheet', story(n));
  });
  /* ---- the wireless */
  let part = 0;
  const crowd = s.loop('crowd', { p: X.radio, v: 0 }),
    air = s.loop('static', { p: X.radio, v: 0 });
  let here = false;
  L.hook(() => {
    const q = w.here === S.zone && S.lit;
    if (q === here) return;
    here = q;
    if (when !== 'wed') crowd.vol(q ? 0.1 : 0, 0.6);
    air.vol(q ? 0.035 : 0, 0.6);
  });
  L.onOff(() => (crowd.stop(0.2), air.stop(0.2)));
  L.side(
    'radio',
    X.radio,
    'Turn it up',
    async () => {
      A.sfx('dial', { p: X.radio, v: 0.4 });
      if (when !== 'wed') crowd.vol(0.3, 0.3);
      air.vol(0.08, 0.2);
      const G = GAME[when];
      for (const t of G[part++ % G.length]) await s.say('radio', t, { radio: true, name: 'The radio', pri: 1, after: quick(s) ? 0 : 0.35 });
      if (when !== 'wed') crowd.vol(here ? 0.1 : 0, 0.8);
      air.vol(here ? 0.035 : 0, 0.5);
    },
    { r: 1.5 },
  );
  /* ---- the nine of 1958 */
  L.side('team', X.team, 'Look at the team', () => leaf(s, [team, TEAMBACK], 680, 510), { r: 1.25 });
  /* ---- twenty envelopes, one of them empty */
  const CURL =
    when === 'sat'
      ? { june: 'He still does it out loud.', toby: 'I know more numbers now.', dez: 'He’s a filing system with scissors.', any: 'He kept them all.' }
      : {
          june: when === 'wed' ? 'Toby’s is so *small*.' : 'I was two. I had found the scissors.',
          toby: 'I only knew up to nine.',
          dez: 'Everybody’s in here. I’m in one in Detroit.',
          vic: 'He never did give me the scissors.',
          wren: 'Ray Maki bit *everybody*.',
          any: 'He kept them all.',
        };
  L.side(
    'firsts',
    X.firsts,
    'Read the envelopes',
    async () => {
      await leaf(s, [firsts], 940, 717);
      await L.say(CURL);
    },
    { r: 1.35 },
  );
  /* ---- the mugs. Whoever looks long enough sees that four of them are clean */
  L.side(
    'mugs',
    /* at the left end of the rack: right below it is the radio */
    S.at(-1.58, 1.9, -S.D + 0.55),
    'Look at the mugs',
    async () => {
      if (quick(s)) return s.wait(0.05);
      await s.cut(async () => {
        s.shot({
          from: S.at(-1.35, 1.95, 1.25 - S.D),
          to: S.at(-0.78, 2.08, 0.85 - S.D),
          look: X.mugs,
          lookTo: X.mugs.clone().add(S.at(0.4, 0, 0).sub(S.at(0, 0, 0))),
          fov: 40,
          dur: 7,
          ease: 'io',
          dof: 0.7,
          range: 0.6,
        });
        await s.wait(2.6);
        await L.say({
          june: when === 'wed' ? 'Somebody has to be the one who washes them.' : 'He washed the ones on the end.',
          toby: 'Which one is *mine?*',
          dez: 'Dust on twenty of them. I counted.',
          vic: '“Other Lund.”',
          wren: 'That’s Da’s. He’s *washed* it.',
          any: 'Four of them are clean.',
        });
        await s.wait(1.4);
      });
    },
    { r: 1.5 },
  );
  /* ---- October */
  L.side('calendar', X.cal, 'Look at the calendar', () => leaf(s, [calendar(day)], 480, 640), { r: 1.2 });
  /* ---- the board */
  L.side('board', X.plankAt, 'Read the board', () => leaf(s, [plank(when)], 990, 288), { r: 1.3 });
  /* ---- checkers */
  const GO =
    when === 'sat'
      ? { june: 'He *moved*.', toby: 'Koski moved! He can win now!', dez: 'Not what I’d have done. It’s better.', any: 'He moved.' }
      : { june: 'Don’t breathe on it.', toby: 'I’d go *there*.', dez: 'Koski wins in three. If he ever goes.', any: 'Better not touch it.' };
  L.side(
    'checkers',
    X.checkers,
    'Look at the game',
    async () => {
      if (quick(s) || !L.me) return s.wait(0.05);
      const p = X.checkers.clone().add(V(0, -0.14, 0)),
        y = Math.atan2(E.player.pos.x - p.x, E.player.pos.z - p.z) + 0.35,
        from = (d: number, h: number, a: number) => V(p.x + Math.sin(a) * d, p.y + h, p.z + Math.cos(a) * d);
      await s.cut(async () => {
        s.shot({ from: from(0.62, 0.5, y), to: from(0.53, 0.45, y - 0.12), look: p, fov: 36, dur: 9, dof: 0.9, range: 0.7 });
        if (L.said(GO)) await s.wait(1.8);
        else await L.say(GO);
        await s.wait(0.3);
      });
    },
    { r: 1.35 },
  );
  /* ---- a comb out of the blue water */
  L.side(
    'comb',
    X.comb,
    'Borrow a comb',
    async () => {
      A.sfx('drip', { p: X.comb, v: 0.5 });
      const a = E.player.a;
      a?.do('cover');
      if (quick(s) || !a) return s.wait(0.05);
      await s.wait(1.5);
      A.sfx('drip', { p: X.comb, v: 0.4, r: 0.8 });
      await L.say({
        june: 'It didn’t take.',
        toby: 'It’s cold! It’s going down my *neck*!',
        dez: 'Now I look like my school picture.',
        any: 'That’s cold.',
      });
    },
    { r: 1.2, again: false },
  );
  return L;
}
