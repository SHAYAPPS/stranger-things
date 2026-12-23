// What there is to do in the Hobby Horse, and what is different on Monday, Wednesday and Saturday.
// All of it is optional and works whether or not Onni is standing at the counter.
import type { Dir } from '../../../story/director';
import { E } from '../../../core/engine';
import { A } from '../../../core/audio';
import { V } from '../../../core/util';
import { F, fit } from '../../../kit/signs';
import { setFlag } from '../../../play/state';
import { card, kind, Life, quick, snd, type Day, type LifeO, type Pt, type Voice } from '../common-b';
import { leaf } from '../leaf';
import type { Shop } from '../shell';
import { Drawers } from './drawers';
import { tryFaces } from './faces';
import type { HobbyObj } from './index';
import { back, KITS, lid } from './kits';
import { FLOWN, flown, type Spot } from './toys';
/** what he has tried out since June. He writes it down the same evening */
const BOOK: [string, string][][] = [
  [
    ['Jun 3', 'Box kite. Took my hat.'],
    ['Jun 4', 'Box kite, other hat. Same.'],
    ['Jun 12', 'Balsa gliders, two dozen. Each flew once.'],
    ['Jul 4', 'Tin horn. Neighbors wrote.'],
    ['Jul 5', 'Tin horn. Neighbors came by. Nice people.'],
    ['Jul 19', 'Bubbles. Four bottles. No notes.'],
  ],
  [
    ['Aug 2', 'Jump rope. 14. Sat down.'],
    ['Aug 10', 'Walkie-talkies. Good as far as the pier.'],
    ['Aug 12', 'Walkie-talkies, with T. Good as far as he can run.'],
    ['Sep 2', 'Puzzle, 1,000 pieces. Had 999. Wrote to them.'],
    ['Sep 24', 'They sent one piece. It is sky. Mine is cow.'],
    ['Oct 1', 'Whistling top. 4 min 12 sec. Dog left.'],
  ],
];
const TODAY: Record<Day, [string, string][]> = {
  mon: [
    ['Oct 6', 'Sled. Church hill. No snow. 9 seconds.'],
    ['Oct 9', 'Liniment.'],
    ['Oct 14', 'Goose box. Waited. Went for coffee. So had it.'],
    ['Oct 17', 'Lantern kit. Burned three hours, stood in wind.'],
    ['Oct 18', 'Train, with T. Forty-one times around. Good.'],
  ],
  wed: [
    ['Oct 17', 'Lantern kit. Burned three hours, stood in wind.'],
    ['Oct 18', 'Train, with T. Forty-one times around. Good.'],
    ['Oct 20', 'Train. Slow. Oiled it.'],
    ['Oct 21', 'Train. Slow. Nothing wrong with it.'],
    ['Oct 22', 'Flashlights. All of them. Gave them out.'],
  ],
  sat: [
    ['Oct 21', 'Train. Slow. Nothing wrong with it.'],
    ['Oct 22', 'Flashlights. All of them. Gave them out.'],
    ['Oct 23', 'Nothing.'],
    ['Oct 24', 'Nothing.'],
    ['Oct 25', 'Train. Better.'],
  ],
};
const page =
  (l: [string, string][], n: number): Pt =>
  (g, w, h) => {
    card('', { ruled: true, bg: '#f3ead2', seed: 40 + n })(g, w, h);
    g.fillStyle = '#8c2f24';
    fit(g, n ? 'Tested, cont’d' : 'TESTED. O. Salmela, 1986', w / 2, h * 0.085, w * 0.8, h * 0.056, F.mk);
    l.forEach(([d, t], i) => {
      const y = h * (0.2 + i * 0.128);
      g.fillStyle = '#8a5a34';
      fit(g, d, w * 0.07, y, w * 0.17, h * 0.044, F.mk, 400, 'left');
      g.fillStyle = '#24304a';
      fit(g, t, w * 0.26, y, w * 0.7, h * 0.05, F.mk, 400, 'left');
    });
  };
/** where they come down, one after the other */
const NEXT: Spot[] = ['horse', 'counter', 'hill', 'street', 'lamp', 'train'];
/** what is said into one of them comes out of the other. After the third time nobody can think of anything */
const TEST: Voice[] = [
  { june: 'Testing. One, two.', toby: 'This is Frog Nine! Over!', dez: 'Statistics, checking in.', any: 'Hello?' },
  {
    june: 'I can hear me.',
    toby: 'Frog Nine, do you read Frog Nine?',
    dez: 'There’s a delay. A fifth of a second.',
    any: 'Is that what I sound like?',
  },
  { june: 'Okay. That’s enough of me.', toby: 'He always answers! Over!', dez: 'Longer, if you walk backwards.', any: 'Huh.' },
];
export interface HobbyLife {
  off(): void;
}
/** Fill the shop for one afternoon. The poster by the train and the three cards on the mat are the scene's business */
export function hobbyLife(s: Dir, day: string, o: LifeO = {}): HobbyLife {
  const S = s.w.obj.hobby as Shop | undefined;
  if (!S) return { off() {} };
  const X = S.obj as unknown as HobbyObj,
    when = kind(day),
    L = new Life(s, S, o);
  X.dress(day);
  X.poster.visible = false;
  X.train.set(1, true);
  X.goose.shut();
  /* ---- the lever */
  const LAB = ['Start the train', 'Faster', 'As far as it goes', 'Stop the train'];
  L.turns(
    'lever',
    X.train.at,
    1.35,
    () => LAB[X.train.notch],
    async () => {
      X.train.set((X.train.notch + 1) % 4);
      if (X.train.notch === 2) X.train.whistle();
      if (!quick(s)) await s.wait(0.5);
    },
  );
  /* ---- the street */
  L.side(
    'street',
    X.street.p,
    'Look down Main Street',
    async () => {
      if (quick(s)) return s.wait(0.05);
      const Q = X.street,
        d = V().subVectors(Q.far, Q.eye);
      await s.cut(async () => {
        s.shot({
          from: Q.eye,
          to: Q.eye.clone().addScaledVector(d, 0.42),
          look: Q.far,
          fov: 40,
          dur: when === 'sat' ? 7 : 10,
          ease: 'io',
          dof: 0.55,
          range: 0.5,
        });
        await s.wait(2.4);
        if (when === 'sat') {
          await L.say({ june: 'He put the lights on.', toby: 'There’s me! And Moose!', dez: 'Ten lamps. I checked.', any: 'He put the lights on.' });
          return s.wait(1.6);
        }
        await L.say({
          june: 'He even did the moths.',
          toby: 'He did the *moths*.',
          dez: 'Each lamp has its own moth.',
          any: 'He even did the moths.',
        });
        await s.wait(0.9);
        s.shot({ from: Q.near[0], to: Q.near[1], look: Q.lamp, fov: 34, dur: 6, dof: 0.7, range: 0.16 });
        await s.wait(1.5);
        await L.say({ june: 'Not that one.', toby: 'Ten *and* one. See?', dez: 'Ten lamps. And one.', any: 'Not that one.' }, { after: 0.6 });
        if (when !== 'wed') return s.wait(1);
        s.shot({
          from: X.other
            .clone()
            .lerp(Q.boy, 0.8)
            .add(V(0, 0.13, -0.02)),
          look: Q.boy,
          fov: 24,
          dur: 6,
          dof: 0.8,
          range: 0.2,
        });
        await s.wait(3.2);
      });
    },
    { r: 1.75 },
  );
  /* ---- ships */
  L.side(
    'ships',
    X.boxes,
    'Look at the ships',
    () =>
      leaf(
        s,
        KITS.flatMap((k) => [lid(k), back(k)]),
        660,
        440,
      ),
    { r: 1.6 },
  );
  /* ---- marbles */
  let jar = 0;
  L.side(
    'marbles',
    X.jars.p,
    'Dig in the marbles',
    async () => {
      X.jars.dip(jar++ % 8);
      E.player.a?.do('reach');
      if (!quick(s)) await s.wait(1.2);
    },
    { r: 1.4 },
  );
  /* ---- a glider. Good for one throw */
  const down = flown(),
    left = () => NEXT.find((q) => !down.includes(q) && !(q === 'train' && when === 'sat'));
  if (left())
    L.side(
      'glider',
      X.gliderBin,
      'Throw a glider',
      async () => {
        const k = left()!;
        down.push(k);
        setFlag(FLOWN, down.join(' '));
        const a = E.player.a;
        if (quick(s) || !a) return;
        const from = V(-1.9, a.look.h * 0.98, -1.5),
          p = S.at(-2.15, 0, -1.35);
        await s.cut(async () => {
          a.put(p.x, p.y, p.z, S.yaw(2.6));
          s.shot({ from: S.at(3.1, 1.15, -6.9), to: S.at(3.1, 1.35, -6.6), look: S.at(-1.6, 1.4, -1.8), fov: 62, dur: 8, dof: 0 });
          a.do('reach');
          await s.wait(0.42);
          await X.gliders.toss(from, 2.6, k);
          await s.wait(0.5);
        });
      },
      { r: 1.25, again: false },
    );
  /* ---- the goose */
  const ask = L.turns(
    'goose',
    X.goose.p,
    1.3,
    () => (X.goose.out ? 'Put the goose back' : 'Turn the handle'),
    async () => {
      if (X.goose.out) return X.goose.shut();
      const t = X.goose.crank();
      if (!quick(s)) await s.wait(t);
    },
  );
  /* it comes out when it wants to */
  let was = X.goose.out;
  L.hook(() => {
    if (X.goose.out === was) return;
    was = X.goose.out;
    ask();
  });
  /* ---- the frog */
  L.side(
    'frog',
    X.frog.p,
    'Wind up the frog',
    async () => {
      const t = X.frog.go();
      if (!quick(s)) await s.wait(t + 0.3);
    },
    { r: 1.3 },
  );
  /* ---- the book of tests, open at today */
  L.side('book', X.book, 'Read the book of tests', () => leaf(s, [...BOOK, TODAY[when]].map(page), 520, 620, { first: 2 }), { r: 1.35 });
  /* ---- twenty drawers */
  L.side(
    'drawers',
    X.drawers,
    'Pull a drawer',
    async () => {
      const seen = await s.mini(new Drawers(when));
      if (quick(s) || !seen.includes('Toby M.')) return;
      if (when === 'wed') return s.wait(0.8);
      if (L.me === 'toby') await L.say({ toby: when === 'mon' ? 'Forty cents. I counted it myself.' : 'It’s all mine now. The drawer too.' });
      else if (L.me === 'june' && when === 'mon') await L.say({ june: 'He told me he was broke.' });
    },
    { r: 1.3 },
  );
  /* ---- talk to yourself across the shop */
  L.side(
    'walkie',
    X.walkies,
    'Press the button',
    async () => {
      snd('clip', X.walkies, 0.5);
      if (quick(s)) return s.wait(0.05);
      const st = s.loop('static', { p: X.other, v: 0 }),
        hiss = async (t: number, v = 0.5) => {
          st.vol(v, 0.05);
          await s.wait(t);
          st.vol(0, 0.08);
        };
      try {
        if (when === 'wed') {
          await L.say({ june: 'Toby? It’s Needle.', dez: 'Frog Nine. This is Statistics.', any: 'Toby?' }, { after: 0.2 });
          await hiss(3.4);
          return s.wait(0.6);
        }
        const l = TEST.find((q) => L.words(q) && !L.said(q));
        if (l) await L.say(l, { after: 0 });
        else await s.wait(0.5);
        await hiss(0.35);
        if (l) await s.say(L.me, L.words(l), { radio: true, name: 'The workbench', after: 0, pri: 1 });
        else snd('clip', X.other, 0.5);
        await hiss(0.3, 0.3);
      } finally {
        st.stop(0.1);
      }
    },
    { r: 1.35 },
  );
  /* ---- faces for Friday */
  if (when !== 'sat') L.side('faces', X.faces, 'Try on a face', async () => void (await tryFaces(s)), { r: 1.4 });
  /* ---- and the old horse, from inside or out */
  L.side(
    'horse',
    X.horse.p,
    'Push the horse',
    async () => {
      X.horse.push();
      E.player.a?.do('reach');
      A.sfx('creak', { p: X.horse.p, v: 0.2, r: 1.3 });
      if (!quick(s)) await s.wait(0.9);
    },
    { r: 1.7 },
  );
  return L;
}
