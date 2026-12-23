// What there is to do in the Hobby Horse, and what is different on Monday, Wednesday and Saturday.
// All of it is optional and works whether or not Onni is standing at the counter.
import type { Dir } from '../../../story/director';
import { E } from '../../../core/engine';
import { A } from '../../../core/audio';
import { V } from '../../../core/util';
import { F, fit } from '../../../kit/signs';
import { flag, setFlag } from '../../../play/state';
import { card, quick, snd, type Day, type Pt } from '../common-b';
import { leaf } from '../leaf';
import type { Shop } from '../shell';
import { Drawers } from './drawers';
import { tryFaces } from './faces';
import type { HobbyObj } from './index';
import { back, KITS, lid } from './kits';
import { DOOR, front, LANTERN, paper, SOUTH, walkies } from './paper';
import type { Spot } from './toys';
/** what he has tried out since June. He writes it down the same evening */
const BOOK: [string, string][][] = [
  [
    ['Jun 3', 'Box kite. Took my hat.'],
    ['Jun 4', 'Box kite, other hat. Same.'],
    ['Jun 11', 'Balsa gliders, two dozen. Each flew once.'],
    ['Jul 4', 'Tin horn. Neighbors wrote.'],
    ['Jul 5', 'Tin horn. Neighbors came by. Nice people.'],
    ['Jul 19', 'Bubbles. Four bottles. No notes.'],
  ],
  [
    ['Aug 2', 'Jump rope. 14. Sat down.'],
    ['Aug 11', 'Walkie-talkies. Good as far as the pier.'],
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
const who = () => E.player.a?.id ?? '';
const line = (l: Record<string, string>): string => l[who()] ?? l.any;
/** where the gliders have come down so far */
const FLOWN = 'hobby.gliders',
  NEXT: Spot[] = ['horse', 'counter', 'hill', 'street', 'lamp', 'train'];
export interface HobbyLife {
  off(): void;
}
/** Fill the shop for one afternoon. The poster by the train and the three cards on the mat are the scene's business */
export function hobbyLife(s: Dir, when: Day): HobbyLife {
  const w = s.w,
    S = w.obj.hobby as Shop | undefined;
  if (!S) return { off() {} };
  const X = S.obj as unknown as HobbyObj,
    P = paper(),
    offs: (() => void)[] = [];
  let gone = false;
  const side = (...a: Parameters<Dir['side']>) => offs.push(s.side(...a));
  /* ---- what is different today */
  P.again('lantern', card(LANTERN[when], { bg: '#ffe9b0', fg: '#8c2f24', tape: true }));
  P.again('door', card(DOOR[when], { bg: '#f4f1e6', fg: '#24406a', tape: true }));
  P.again('walkie', walkies(when));
  const reel = SOUTH.find((q) => q.id === 'reel')!;
  P.again('lot reel', front(when === 'sat' ? { ...reel, name: 'Second Reel', bg: '#2a2440' } : reel));
  X.street.day(when);
  X.kits(when === 'mon' ? 9 : when === 'wed' ? 2 : 5);
  X.keep.visible = when === 'wed';
  X.poster.visible = false;
  X.train.k = when === 'mon' ? 1 : when === 'wed' ? 0.3 : 1.15;
  X.train.set(1);
  X.goose.shut();
  const down = ((flag(FLOWN) as string) || '').split(' ').filter(Boolean) as Spot[];
  X.gliders.lie(when === 'sat' && !down.includes('train') ? [...down, 'train'] : down);
  /* ---- the lever */
  const LAB = ['Start the train', 'Faster', 'As far as it goes', 'Stop the train'];
  let lever: () => void = () => {};
  const arm = () => {
    if (gone) return;
    lever = s.side(
      X.train.at,
      LAB[X.train.notch],
      async () => {
        X.train.set((X.train.notch + 1) % 4);
        if (X.train.notch === 2) X.train.whistle();
        if (!quick(s)) await s.wait(0.5);
        s.bg(s.wait(0.02).then(arm));
      },
      { r: 1.35, id: 'hobby lever' },
    );
  };
  arm();
  offs.push(() => lever());
  /* ---- the street */
  side(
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
          dur: when === 'sat' ? 7 : 11,
          ease: 'io',
          dof: 0.55,
          range: 0.5,
        });
        await s.wait(2.4);
        const say = (l: Record<string, string>, o: object = {}) => s.say(who() || 'june', line(l), o);
        if (when === 'sat') {
          await say({ june: 'He put the lights on.', toby: 'There’s me! And Moose!', dez: 'Ten lamps. I checked.', any: 'He put the lights on.' });
          await s.wait(1.6);
          return;
        }
        await say({ june: 'He even did the moths.', toby: 'He did the *moths*.', dez: 'Each lamp has its own moth.', any: 'He even did the moths.' });
        await s.wait(0.9);
        const l = Q.lamp;
        s.shot({
          from: V(l.x + (Q.eye.x - l.x) * 0.16 + 0.05, l.y + 0.055, l.z + (Q.eye.z - l.z) * 0.16 + 0.14),
          to: V(l.x + (Q.eye.x - l.x) * 0.12 + 0.03, l.y + 0.03, l.z + (Q.eye.z - l.z) * 0.12 + 0.1),
          look: l,
          fov: 36,
          dur: 6,
          dof: 0.7,
          range: 0.16,
        });
        await s.wait(1.5);
        await say({ june: 'Not that one.', toby: 'Except that one.', dez: 'Ten lamps. No. Eleven.', any: 'Not that one.' }, { after: 0.6 });
        if (when !== 'wed') return;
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
    { r: 1.75, again: true, id: 'hobby street' },
  );
  /* ---- ships */
  side(
    X.boxes,
    'Look at the ships',
    async () => {
      await leaf(
        s,
        KITS.flatMap((k) => [lid(k), back(k)]),
        660,
        440,
      );
    },
    { r: 1.6, again: true, id: 'hobby ships' },
  );
  /* ---- marbles */
  let jar = 0;
  side(
    X.jars.p,
    'Dig in the marbles',
    async () => {
      const t = X.jars.dip(jar++ % 8);
      E.player.a?.do('reach');
      if (!quick(s)) await s.wait(Math.max(1, +(t as unknown as number) || 1.2));
    },
    { r: 1.4, again: true, id: 'hobby marbles' },
  );
  /* ---- a glider. Good for one throw */
  if (NEXT.some((k) => !down.includes(k)) && !(when === 'sat' && down.length >= NEXT.length - 1))
    side(
      X.gliderBin,
      'Throw a glider',
      async () => {
        const k = NEXT.find((q) => !down.includes(q) && !(q === 'train' && when === 'sat'))!;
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
      { r: 1.25, id: 'hobby glider' },
    );
  /* ---- the goose */
  let gs: () => void = () => {};
  const box = () => {
    if (gone) return;
    const out = X.goose.out;
    gs = s.side(
      X.goose.p,
      out ? 'Put the goose back' : 'Turn the handle',
      async () => {
        if (out) X.goose.shut();
        else {
          const t = X.goose.crank();
          if (!quick(s)) await s.wait(t);
        }
        s.bg(s.wait(0.02).then(box));
      },
      { r: 1.3, id: 'hobby goose' },
    );
  };
  box();
  offs.push(() => gs());
  let was = X.goose.out;
  offs.push(
    s.hook(() => {
      if (X.goose.out === was) return;
      was = X.goose.out;
      gs();
      box();
    }),
  );
  /* ---- the frog */
  side(
    X.frog.p,
    'Wind up the frog',
    async () => {
      const t = X.frog.go();
      if (!quick(s)) await s.wait(t + 0.3);
    },
    { r: 1.3, again: true, id: 'hobby frog' },
  );
  /* ---- the book of tests, open at today */
  side(X.book, 'Read the book of tests', () => leaf(s, [...BOOK, TODAY[when]].map(page), 520, 620, { first: 2 }), {
    r: 1.35,
    again: true,
    id: 'hobby book',
  });
  /* ---- twenty drawers */
  side(
    X.drawers,
    'Pull a drawer',
    async () => {
      const seen = await s.mini(new Drawers(when));
      if (quick(s) || !who() || !seen.includes('Toby M.')) return;
      if (when === 'wed') await s.wait(0.8);
      else if (who() === 'toby') await s.say('toby', when === 'mon' ? 'Forty cents. I counted it myself.' : 'It’s all mine now. The drawer too.');
      else if (who() === 'june' && when === 'mon') await s.say('june', 'He told me he was broke.');
    },
    { r: 1.3, again: true, id: 'hobby drawers' },
  );
  /* ---- talk to yourself across the shop */
  side(
    X.walkies,
    'Press the button',
    async () => {
      snd('clip', X.walkies, 0.5);
      const me = who();
      if (quick(s) || !me) return s.wait(0.05);
      const st = s.loop('static', { p: X.other, v: 0 });
      const hiss = async (t: number, v = 0.5) => {
        st.vol(v, 0.05);
        await s.wait(t);
        st.vol(0, 0.08);
      };
      if (when === 'wed') {
        await s.say(me, line({ june: 'Toby? It’s Needle.', dez: 'Frog Nine. This is Statistics.', any: 'Toby?' }), { after: 0.2 });
        await hiss(3.4);
        await s.wait(0.6);
      } else {
        const t = line({ june: 'Testing. One, two.', toby: 'This is Frog Nine! Over!', dez: 'Statistics, checking in.', any: 'Hello?' });
        await s.say(me, t, { after: 0 });
        await hiss(0.35);
        await s.say(me, t, { radio: true, name: 'The workbench', after: 0 });
        await hiss(0.3, 0.3);
      }
      st.stop(0.1);
    },
    { r: 1.35, again: true, id: 'hobby walkie' },
  );
  /* ---- faces for Friday */
  if (when !== 'sat')
    side(
      X.faces,
      'Try on a face',
      async () => {
        await tryFaces(s);
      },
      { r: 1.4, again: true, id: 'hobby faces' },
    );
  /* ---- and the old horse, from inside or out */
  side(
    X.horse.p,
    'Push the horse',
    async () => {
      X.horse.push();
      E.player.a?.do('reach');
      A.sfx('creak', { p: X.horse.p, v: 0.2, r: 1.3 });
      if (!quick(s)) await s.wait(0.9);
    },
    { r: 1.7, again: true, id: 'hobby horse' },
  );
  return {
    off() {
      gone = true;
      offs.forEach((f) => f());
    },
  };
}
