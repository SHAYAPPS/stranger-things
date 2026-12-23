// What there is to do in the Quarter Moon, and what is different on Monday, Wednesday and Saturday.
// All of it is optional and works whether or not Curtis is standing in his booth.
import type { Dir } from '../../../story/director';
import type { Actor } from '../../../actors/actor';
import { E } from '../../../core/engine';
import { A } from '../../../core/audio';
import { V } from '../../../core/util';
import { CABINETS, insertCoin } from '../../../play/arcade';
import { flag } from '../../../play/state';
import { kind, Life, quick, snd, type Day, type LifeO, type Voice } from '../common-b';
import { leaf } from '../leaf';
import type { Shop } from '../shell';
import type { ArcadeObj } from './index';
import { champs, letter, paper, rules } from './paper';
import { best } from './pinball';
import type { Slush } from './room';
/** what one asks a machine for. Three of them do not play */
const ASK: Record<string, string> = { muskiepatrol: 'Watch ', coppercage: 'Watch ', starpike: 'Try ' };
const CUP: [Slush, string, Voice][] = [
  [
    'red',
    'Have a slush',
    {
      june: 'Red is not a flavor.',
      toby: 'Is my tongue red? How red?',
      dez: 'I asked Curtis what kind of red. He said cold.',
      vic: 'There go my teeth.',
      wren: 'It’s ever so cold. Is it meant to be?',
      any: 'That is very red.',
    },
  ],
  [
    'blue',
    'Have a blue one',
    {
      june: 'Behind my eye. *Every* time.',
      toby: 'Ow. Ow! Ow. ...Can I have another one?',
      dez: 'It’s only a nerve. It’s a very *loud* nerve.',
      vic: 'Ow. Hold on. ...Ow. Okay. Worth it.',
      wren: 'It has gone to my *forehead*.',
      any: 'Ow.',
    },
  ],
  [
    'both',
    'Have both',
    {
      june: 'They call that one a Dale.',
      toby: 'That’s a Dale! You have to drink it running!',
      dez: 'Red and blue make purple. This is gray.',
      vic: 'I’m told this is called a Dale. I see why.',
      any: 'It comes out gray.',
    },
  ],
];
/** what one says inside the Moon */
const MOON: Record<Day, Voice> = {
  mon: {
    june: 'I used to fit in here standing up.',
    toby: 'That’s my foot. That one, and that one.',
    dez: 'The sun’s a flashlight in a coffee can. Still.',
    vic: 'Nobody ever told me it had been *mopped*.',
    wren: 'Somebody *went?*',
    any: 'It’s smaller than I remember.',
  },
  wed: { june: 'He isn’t in here. I just wanted to look *again*.', dez: 'I checked behind the big crater.', any: 'Nobody here.' },
  sat: {
    june: 'Somebody has been here with a dog.',
    toby: 'He had to stand on *something*. So he stood on the Moon.',
    dez: 'Dog hair. On the *Moon*.',
    any: 'It’s smaller than I remember.',
  },
};
/** the envelope under the green flashlight */
const ENVELOPE: Record<Day, Voice> = {
  mon: {
    june: 'He counts them when he can’t sleep.',
    toby: 'Eighty-eight more! That’s *one* good Saturday!',
    dez: 'At his speed, April.',
    any: 'Somebody is saving up.',
  },
  wed: { dez: 'I’ve got ninety at home. In a sock.' },
  sat: { june: 'He counted them twice.', toby: 'I only *had* 312.', dez: 'Must have been a mistake in the counting.', any: 'Somebody helped.' },
};
/** a penny, and the machine has always given two for it */
const GUM: Record<Day, Voice[]> = {
  mon: [
    {
      june: 'Two. I only paid for one.',
      toby: 'Two! It *likes* me!',
      dez: 'Two. It’s done that since 1983.',
      vic: 'Two. Best deal on Main Street.',
      wren: 'But I only gave it one penny.',
      any: 'It gave two.',
    },
    { june: 'Two again. Does he know?', toby: 'That makes *four!*', dez: 'I told Curtis. He said, “Told me what?”', any: 'Two again.' },
    { june: 'He knows.', toby: 'Six. I need a bigger pocket.', dez: 'Somebody in here has to lose money.', any: 'He must know.' },
  ],
  wed: [{ june: 'Two. ...One’s for him.', dez: 'Two. I’m keeping one for Toby.', any: 'Two. One to keep.' }],
  sat: [
    {
      june: 'Two. He gets the red one.',
      toby: 'June saved me one. It had lint on it. It was *great*.',
      dez: 'Two. So that’s back to normal.',
      any: 'Two. Like always.',
    },
  ],
};
export interface ArcadeLife {
  off(): void;
}
/** Fill the room for one afternoon. The poster by the names and the coil of wire are the scene's business */
export function arcadeLife(s: Dir, day: string, o: LifeO = {}): ArcadeLife {
  const w = s.w,
    S = w.obj.arcade as Shop | undefined;
  if (!S) return { off() {} };
  const X = S.obj as unknown as ArcadeObj,
    P = paper(),
    when = kind(day),
    L = new Life(s, S, o);
  X.dress(day);
  X.wire.visible = true;
  X.poster.visible = false;
  /* ---- the eight. Whoever builds the games says which of them play */
  for (const c of X.cabs) {
    const g = CABINETS[c.id];
    if (g)
      L.side(
        c.id,
        c.p,
        (ASK[c.id] ?? 'Play ') + g.name,
        async () => {
          await insertCoin(s, c.id);
          P.again('champs', champs);
        },
        { r: 1.15 },
      );
  }
  /* ---- the hand that means well */
  L.side(
    'claw',
    X.claw.p,
    'Play Helping Hand',
    async () => {
      const k = (flag('arcade.key') as number) || 0,
        n = await X.claw.play(s);
      if (!n) return;
      if (((flag('arcade.key') as number) || 0) > Math.max(1, k))
        return L.say({
          june: 'It’s got its own key now. Good for it.',
          toby: 'It can go *home* now!',
          dez: 'So now it opens from the inside.',
          vic: 'Local machine frees self. I’m opening with that.',
          any: 'Good for it.',
        });
      await L.say({
        june: 'It let go on purpose.',
        toby: 'It looked at me.',
        dez: 'The grip gets one volt in twenty. I measured.',
        vic: 'I’ve had handshakes like that.',
        wren: 'Is it meant to hold on?',
        any: 'It nearly had one.',
      });
    },
    { r: 1.25 },
  );
  /* ---- Smelt Run */
  L.side(
    'pinball',
    X.pinball.p,
    'Play Smelt Run',
    async () => {
      const top = best(),
        n = await X.pinball.play(s);
      if (!n) return;
      if (n > top)
        await L.say({
          june: 'Nobody tell Mrs. Kivela.',
          toby: 'I beat a *grandma!*',
          dez: 'Somebody has to tell Hilda. Not me.',
          any: 'Fifteen years, that stood.',
        });
      else if (n >= 8000)
        await L.say({
          june: 'And who’s cleaning all those?',
          toby: 'That’s more than *I* weigh. That’s more than *anybody*.',
          dez: 'We’re going to need the big pan.',
          any: 'That’s a lot of supper.',
        });
      else
        await L.say({
          june: 'That’s about one supper.',
          toby: 'They were small ones.',
          dez: 'You’re supposed to lean on it. Not *much*.',
          any: 'That’s about one supper.',
        });
    },
    { r: 1.25 },
  );
  /* ---- slush is food */
  let cup = 0;
  L.turns(
    'slush',
    X.slush.p,
    1.35,
    () => CUP[cup % 3][1],
    async () => {
      const [k, , l] = CUP[cup++ % 3],
        a = E.player.a as Actor | undefined;
      A.sfx('coin', { p: X.slush.p, v: 0.4 });
      X.slush.pour(k);
      if (quick(s) || !a) {
        await s.wait(0.05);
        return X.slush.clear();
      }
      a.do('reach');
      await s.wait(2.1);
      X.slush.clear();
      a.do('chin');
      await s.wait(0.7);
      if (k !== 'blue') return L.say(l);
      /* the second one always goes to the same place */
      await s.cut(
        async () => {
          a.expr('neutral');
          s.close(a, { ang: 0.3, d: 0.95, dur: 6 });
          await s.wait(0.9);
          a.expr('surprised');
          await s.wait(0.35);
          a.expr('worried');
          a.do('cover');
          snd('ding', undefined, 0.35, 2.2);
          E.shake = 0.25;
          await s.wait(0.5);
          await L.say(l);
          a.expr('neutral');
          await s.wait(0.2);
        },
        { bars: false },
      );
    },
  );
  /* ---- one quarter, and mind your head */
  L.side(
    'moon',
    X.moon.p,
    'See the Moon',
    async () => {
      const a = E.player.a as Actor | undefined,
        m = X.moon;
      snd('coins', m.p, 0.4);
      m.door(true);
      if (quick(s) || !a) {
        m.sun(true);
        await s.wait(0.05);
      } else {
        try {
          await s.cut(async () => {
            s.shot({
              from: m.out,
              to: V(m.p.x - 0.1, 0.92 + S.at(0, 0, 0).y, m.p.z),
              look: V(m.p.x + 0.4, m.out.y - 0.2, m.p.z),
              fov: 46,
              fovTo: 40,
              dur: 1.9,
              dof: 0.2,
            });
            await s.wait(1.75);
            a.root.visible = false;
            s.shot({
              from: m.from,
              to: m.from.clone().add(V(0, -0.03, -0.12)),
              look: m.look,
              lookTo: m.look.clone().add(V(0, 0.1, 0)),
              fov: 62,
              dur: 9,
              dof: 0,
              hand: 0.25,
            });
            await s.wait(0.8);
            A.sfx('switch', { p: m.p, v: 0.5 });
            m.sun(true);
            await s.wait(2.4);
            await L.say(MOON[when]);
            await s.wait(1.6);
            m.sun(false);
            A.sfx('switch', { p: m.p, v: 0.4, r: 0.8 });
            await s.wait(0.6);
          });
        } finally {
          a.root.visible = true;
        }
      }
      m.sun(false);
      m.door(false);
    },
    { r: 1.35 },
  );
  /* ---- things to read */
  L.side(
    'rules',
    X.rules,
    'Read the rules',
    async () => {
      await leaf(s, [rules(when)], 400, 600);
      if (when !== 'wed')
        await L.say({
          june: 'Dale is forty-one.',
          toby: 'What did Dale *do?*',
          dez: 'It used to be four rules.',
          vic: 'I went to school with that rule.',
          any: 'Poor Dale.',
        });
    },
    { r: 1.3 },
  );
  L.side(
    'names',
    X.champs,
    'Read the names',
    async () => {
      await leaf(s, [champs], 760, 560);
      if (when !== 'wed')
        await L.say({
          june: 'The rest are tape. Hers is *paint*.',
          toby: 'You can’t peel that one. I tried.',
          dez: 'I’m not saying anything. It’s just there.',
          any: 'I know all of these people.',
        });
    },
    { r: 1.45 },
  );
  L.side(
    'letter',
    X.letter,
    'Read the letter',
    async () => {
      await leaf(s, [letter], 260, 340);
      await L.say({
        june: 'If you squint, they’re moons.',
        toby: 'I *like* bananas.',
        dez: 'There are 2,016 of them. I was waiting for a ride.',
        any: 'If you squint, they’re moons.',
      });
    },
    { r: 1.2 },
  );
  /* ---- 312 of 400 */
  L.side(
    'envelope',
    X.envelope,
    'Look at the envelope',
    async () => {
      const a = E.player.a as Actor | undefined,
        l = ENVELOPE[when],
        p = X.envelope;
      if (quick(s) || !a) return s.wait(0.05);
      await s.cut(
        async () => {
          s.shot({
            from: V(p.x + 0.1, p.y + 0.42, p.z + 0.62),
            to: V(p.x + 0.04, p.y + 0.34, p.z + 0.5),
            look: p,
            fov: 38,
            dur: 5,
            dof: 0.8,
            range: 0.7,
          });
          await s.wait(1.6);
          if (L.words(l)) return L.say(l);
          /* on Wednesday she looks at it, and that is all */
          a.expr('sad');
          s.close(a, { ang: 0.3, d: 1.1, dur: 4 });
          await s.wait(1.8);
          a.expr('neutral');
        },
        { bars: false },
      );
    },
    { r: 1.45 },
  );
  /* ---- one each */
  let gum = 0;
  L.side(
    'gum',
    X.gum.p,
    'Turn the handle',
    async () => {
      X.gum.turn();
      await s.wait(quick(s) ? 0.05 : 1.7);
      await L.say(GUM[when][Math.min(gum++, GUM[when].length - 1)]);
      X.gum.clear();
    },
    { r: 1.2 },
  );
  /* ---- everybody looks. Nobody has ever found anything */
  let rang = 0;
  L.side(
    'phone',
    X.phone.p,
    when === 'wed' ? 'Lift the phone' : 'Check the coin return',
    async () => {
      if (when === 'wed') {
        /* is it working, in case somebody calls? */
        X.phone.lift(true);
        const q = s.loop('hum', { p: X.phone.p, v: 0.08 });
        await s.wait(quick(s) ? 0.05 : 1.7);
        q.stop(0.05);
        X.phone.lift(false);
        return L.say({ june: 'It works.', dez: 'It works. I checked the wire, too.', any: 'It works.' });
      }
      A.sfx('click', { p: X.phone.p, v: 0.6, r: 1.3 });
      (E.player.a as Actor | undefined)?.do('reach');
      await s.wait(quick(s) ? 0.05 : 0.7);
      if (when === 'sat' && !rang++) {
        snd('coins', X.phone.p, 0.35, 1.3);
        return L.say({
          june: 'There. For whoever’s next.',
          toby: 'I put one *in*. For whoever’s next.',
          dez: 'I left one. It evens out.',
          any: 'There. For whoever’s next.',
        });
      }
      await L.say({
        june: 'Nothing. You have to look, though.',
        toby: 'There’s *gum* in it.',
        dez: 'There was a quarter once. 1984.',
        vic: 'Nothing. Seventeen years I’ve been checking.',
        any: 'Nothing.',
      });
    },
    { r: 1.25 },
  );
  /* ---- he is coming */
  L.side(
    'bell',
    X.bell,
    'Ring the bell',
    async () => {
      snd('ding', X.bell, 0.7, 1.5);
      const c = s.get('curtis'),
        a = E.player.a;
      if (c && a && c.root.visible && c.pos.distanceTo(a.pos) < 14) c.do(when === 'sat' ? 'wave' : 'nod');
      await s.wait(0.35);
    },
    { r: 1.25 },
  );
  L.onOff(() => {
    X.slush.clear();
    X.gum.clear();
    X.moon.sun(false);
    X.moon.door(false);
    X.phone.lift(false);
  });
  return { off: () => L.off() };
}
