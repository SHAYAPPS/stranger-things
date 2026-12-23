// What there is to do in the Quarter Moon, and what is different on Monday, Wednesday and Saturday.
// All of it is optional and works whether or not Curtis is standing in his booth.
import type { Dir } from '../../../story/director';
import type { Actor } from '../../../actors/actor';
import { E } from '../../../core/engine';
import { A } from '../../../core/audio';
import { V } from '../../../core/util';
import { CABINETS, insertCoin } from '../../../play/arcade';
import { flag } from '../../../play/state';
import { inspect } from '../../../story/kit';
import { quick, snd, type Day } from '../common-b';
import { leaf } from '../leaf';
import type { Shop } from '../shell';
import type { ArcadeObj } from './index';
import { booth, canoe, champs, envelope, ground, letter, paper, rules } from './paper';
import { best } from './pinball';
import type { Slush } from './room';
type Said = Record<string, string>;
type At = Parameters<Dir['side']>[0];
const who = () => E.player.a?.id ?? '';
/** what one asks a machine for. Three of them do not play */
const ASK: Record<string, string> = { muskiepatrol: 'Watch ', coppercage: 'Watch ', starpike: 'Try ' };
const CUP: [Slush, string, Said][] = [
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
export interface ArcadeLife {
  off(): void;
}
/** Fill the room for one afternoon. The poster by the names and the coil of wire are the scene's business */
export function arcadeLife(s: Dir, when: Day): ArcadeLife {
  const w = s.w,
    S = w.obj.arcade as Shop | undefined;
  if (!S) return { off() {} };
  const X = S.obj as unknown as ArcadeObj,
    P = paper(),
    offs: (() => void)[] = [],
    side = (...a: Parameters<Dir['side']>) => offs.push(s.side(...a)),
    said = new Set<string>();
  /** a remark by whoever is being played: once a visit, unless it has no name */
  const say = async (l: Said, once?: string) => {
    if (quick(s) || !who() || who() === 'moose' || (once && said.has(once))) return;
    const t = l[who()] ?? l.any;
    if (once) said.add(once);
    if (t) await s.say(who(), t);
  };
  let gone = false;
  /** a prompt that asks for something else the next time */
  const turns = (at: At, id: string, r: number, label: () => string, f: () => Promise<void>) => {
    let off = () => {};
    const arm = () => {
      if (gone) return;
      off = s.side(
        at,
        label(),
        async () => {
          await f();
          s.bg(s.wait(0.02).then(arm));
        },
        { r, id },
      );
    };
    arm();
    offs.push(() => off());
  };
  /* ---- what is different today */
  P.again('rules', rules(when));
  P.again('booth', booth(when));
  P.again('canoe', canoe(when));
  P.again('envelope', envelope(when === 'sat'));
  P.again('ground', ground(when));
  P.again('champs', champs);
  X.canoe(when === 'mon' ? 'up' : when === 'wed' ? 'gone' : 'wet');
  X.torch(when !== 'sat');
  X.moon.card(when === 'wed');
  X.moon.door(false);
  X.moon.sun(false);
  X.claw.day(when === 'mon' ? 0 : when === 'wed' ? 1 : 2);
  X.slush.clear();
  X.gum.clear();
  X.wire.visible = true;
  X.poster.visible = false;
  /* ---- the eight. Whoever builds the games says which of them play */
  for (const c of X.cabs) {
    const g = CABINETS[c.id];
    if (g)
      side(
        c.p,
        (ASK[c.id] ?? 'Play ') + g.name,
        async () => {
          await insertCoin(s, c.id);
          P.again('champs', champs);
        },
        { r: 1.15, again: true, id: 'arcade ' + c.id },
      );
  }
  /* ---- the hand that means well */
  side(
    X.claw.p,
    'Play Helping Hand',
    async () => {
      const k = (flag('arcade.key') as number) || 0,
        n = await X.claw.play(s);
      if (!n) return;
      if (((flag('arcade.key') as number) || 0) > Math.max(1, k))
        return say({
          june: 'It’s got its own key now. Good for it.',
          toby: 'It can go *home* now!',
          dez: 'So now it opens from the inside.',
          vic: 'Local machine frees self. I’m opening with that.',
          any: 'Good for it.',
        });
      await say(
        {
          june: 'It let go on purpose.',
          toby: 'It looked at me.',
          dez: 'The grip gets one volt in twenty. I measured.',
          vic: 'I’ve had handshakes like that.',
          wren: 'Is it meant to hold on?',
          any: 'It nearly had one.',
        },
        'claw',
      );
    },
    { r: 1.25, again: true, id: 'arcade claw' },
  );
  /* ---- Smelt Run */
  side(
    X.pinball.p,
    'Play Smelt Run',
    async () => {
      const top = best(),
        n = await X.pinball.play(s);
      if (!n) return;
      if (n > top)
        await say({
          june: 'Nobody tell Mrs. Kivela.',
          toby: 'I beat a *grandma!*',
          dez: 'Somebody has to tell Hilda. Not me.',
          any: 'Fifteen years, that stood.',
        });
      else if (n >= 8000)
        await say(
          {
            june: 'And who’s cleaning all those?',
            toby: 'That’s more than *I* weigh. That’s more than *anybody*.',
            dez: 'We’re going to need the big pan.',
            any: 'That’s a lot of supper.',
          },
          'much',
        );
      else
        await say(
          {
            june: 'That’s about one supper.',
            toby: 'They were small ones.',
            dez: 'You’re supposed to lean on it. Not *much*.',
            any: 'That’s about one supper.',
          },
          'some',
        );
    },
    { r: 1.25, again: true, id: 'arcade pinball' },
  );
  /* ---- slush is food */
  let cup = 0;
  turns(
    X.slush.p,
    'arcade slush',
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
      if (k !== 'blue') return say(l);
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
          await say(l);
          a.expr('neutral');
          await s.wait(0.2);
        },
        { bars: false },
      );
    },
  );
  /* ---- one quarter, and mind your head */
  side(
    X.moon.p,
    'See the Moon',
    async () => {
      snd('coins', X.moon.p, 0.4);
      X.moon.door(true);
      if (quick(s) || !who()) {
        X.moon.sun(true);
        await s.wait(0.05);
        X.moon.sun(false);
        X.moon.door(false);
        return;
      }
      const a = E.player.a as Actor,
        m = X.moon;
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
        await say(
          when === 'wed'
            ? { june: 'He isn’t in here. I just wanted to look *again*.', dez: 'I checked behind the big crater.', any: 'Nobody here.' }
            : when === 'sat'
              ? {
                  june: 'Somebody has been here with a dog.',
                  toby: 'He had to stand on *something*. So he stood on the Moon.',
                  dez: 'First dog.',
                  any: 'It’s smaller than I remember.',
                }
              : {
                  june: 'I used to fit in here standing up.',
                  toby: 'That’s my foot. That one, and that one.',
                  dez: 'The sun’s a flashlight in a coffee can. Still.',
                  vic: 'Nobody ever told me it had been *mopped*.',
                  wren: 'Somebody *went?*',
                  any: 'It’s smaller than I remember.',
                },
        );
        await s.wait(1.6);
        m.sun(false);
        A.sfx('switch', { p: m.p, v: 0.4, r: 0.8 });
        await s.wait(0.6);
      });
      m.sun(false);
      a.root.visible = true;
      m.door(false);
    },
    { r: 1.35, again: true, id: 'arcade moon' },
  );
  /* ---- things to read */
  side(
    X.rules,
    'Read the rules',
    async () => {
      await leaf(s, [rules(when)], 400, 600);
      if (when !== 'wed')
        await say(
          {
            june: 'Dale is forty-one.',
            toby: 'What did Dale *do?*',
            dez: 'It used to be four rules.',
            vic: 'I went to school with that rule.',
            any: 'Poor Dale.',
          },
          'rules',
        );
    },
    { r: 1.3, again: true, id: 'arcade rules' },
  );
  side(
    X.champs,
    'Read the names',
    async () => {
      await leaf(s, [champs], 760, 560);
      if (when !== 'wed')
        await say(
          {
            june: 'The rest are tape. Hers is *paint*.',
            toby: 'You can’t peel that one. I tried.',
            dez: 'I’m not saying anything. It’s just there.',
            any: 'I know all of these people.',
          },
          'champs',
        );
    },
    { r: 1.45, again: true, id: 'arcade names' },
  );
  side(
    X.letter,
    'Read the letter',
    async () => {
      await leaf(s, [letter], 260, 340);
      await say(
        {
          june: 'If you squint, they’re moons.',
          toby: 'I *like* bananas.',
          dez: 'There are 2,016 of them. I was waiting for a ride.',
          any: 'If you squint, they’re moons.',
        },
        'letter',
      );
    },
    { r: 1.2, again: true, id: 'arcade letter' },
  );
  /* ---- 312 of 400 */
  side(
    X.envelope,
    'Look at the envelope',
    async () => {
      const a = E.player.a as Actor | undefined;
      if (quick(s) || !a) return s.wait(0.05);
      const l: Said =
          when === 'mon'
            ? {
                june: 'He counts them when he can’t sleep.',
                toby: 'Eighty-eight more! That’s *one* good Saturday!',
                dez: 'At his speed, April.',
                any: 'Somebody is saving up.',
              }
            : when === 'wed'
              ? { june: '', dez: 'I’ve got ninety at home. In a sock.', any: '' }
              : {
                  june: 'He counted them twice.',
                  toby: 'I only *had* 312.',
                  dez: 'Must have been a mistake in the counting.',
                  any: 'Somebody helped.',
                },
        t = l[who()] ?? l.any;
      if (t) return inspect(s, X.envelope, [[who(), t]], { d: 0.62, h: 0.46, fov: 40 });
      /* on Wednesday she looks at it, and that is all */
      await s.cut(async () => {
        s.shot({
          from: X.envelope.clone().add(V(0.1, 0.42, 0.62)),
          to: X.envelope.clone().add(V(0.04, 0.34, 0.5)),
          look: X.envelope,
          fov: 38,
          dur: 4,
          dof: 0.8,
          range: 0.7,
        });
        await s.wait(2.4);
        a.expr('sad');
        s.close(a, { ang: 0.3, d: 1.1, dur: 4 });
        await s.wait(1.8);
        a.expr('neutral');
      });
    },
    { r: 1.45, again: true, id: 'arcade envelope' },
  );
  /* ---- a penny, and it is green */
  let green = 0;
  side(
    X.gum.p,
    'Turn the handle',
    async () => {
      X.gum.turn();
      await s.wait(quick(s) ? 0.05 : 1.7);
      green++;
      if (green === 1) await say({ june: 'Green.', toby: 'Green!', dez: 'Green.', wren: 'What is it *for?*', any: 'Green.' });
      else if (green === 2)
        await say({
          june: 'Green again.',
          toby: 'Green *again!* I’m lucky!',
          dez: 'There are nine green ones in there. There were.',
          any: 'Green again.',
        });
      else if (green === 3)
        await say({
          june: 'It’s always green.',
          toby: 'It *likes* me.',
          dez: 'That’s not chance any more. That’s a decision.',
          any: 'It’s always green.',
        });
      X.gum.clear();
    },
    { r: 1.2, again: true, id: 'arcade gum' },
  );
  /* ---- everybody looks. Nobody has ever found anything */
  let rang = 0;
  side(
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
        return say({ june: 'It works.', dez: 'It works. I checked the wire, too.', any: 'It works.' }, 'phone');
      }
      A.sfx('click', { p: X.phone.p, v: 0.6, r: 1.3 });
      (E.player.a as Actor | undefined)?.do('reach');
      await s.wait(quick(s) ? 0.05 : 0.7);
      if (when === 'sat' && !rang++) {
        snd('coins', X.phone.p, 0.35, 1.3);
        return say({
          june: 'There. For whoever’s next.',
          toby: 'I put one *in*. For whoever’s next.',
          dez: 'I left one. It evens out.',
          any: 'There. For whoever’s next.',
        });
      }
      await say(
        {
          june: 'Nothing. You have to look, though.',
          toby: 'There’s *gum* in it.',
          dez: 'There was a quarter once. 1984.',
          vic: 'Nothing. Seventeen years I’ve been checking.',
          any: 'Nothing.',
        },
        'coins',
      );
    },
    { r: 1.25, again: true, id: 'arcade phone' },
  );
  /* ---- he is coming */
  side(
    X.bell,
    'Ring the bell',
    async () => {
      snd('ding', X.bell, 0.7, 1.5);
      const c = s.get('curtis'),
        a = E.player.a;
      if (c && a && c.root.visible && c.pos.distanceTo(a.pos) < 14) c.do(when === 'sat' ? 'wave' : 'nod');
      await s.wait(0.35);
    },
    { r: 1.25, again: true, id: 'arcade bell' },
  );
  return {
    off() {
      gone = true;
      offs.forEach((q) => q());
      X.slush.clear();
      X.gum.clear();
      X.moon.sun(false);
      X.moon.door(false);
      X.phone.lift(false);
    },
  };
}
