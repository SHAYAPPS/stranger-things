// Things to touch in Old Marrow. Any scene may switch them on after opening the level: `oldtownLife(s)`.
// Whoever is playing says what they would say. Nothing here is needed to go on, and nothing here explains anything.
import type { Dir } from '../../story/director';
import type * as THREE from 'three';
import { E } from '../../core/engine';
import { A } from '../../core/audio';
import { V } from '../../core/util';
type By = Record<string, string[]>;
/** the next thing this person has to say about it, and the last one again after that */
export function remark(s: Dir) {
  const n = new Map<By, number>();
  return async (by: By, o: any = {}) => {
    const id = E.player.a?.id || 'toby',
      l = by[id] || by.any;
    if (!l) return;
    const k = n.get(by) || 0;
    n.set(by, k + 1);
    await s.say(id, l[Math.min(k, l.length - 1)], o);
  };
}
/** `only` picks some of them by name, `not` leaves some out. Gives back a function that takes them all away */
export function oldtownLife(s: Dir, o: { only?: string[]; not?: string[] } = {}) {
  const w = s.w,
    ob = w.obj,
    say = remark(s),
    off: (() => void)[] = [],
    want = (k: string) => (!o.only || o.only.includes(k)) && !o.not?.includes(k),
    at = (p: THREE.Vector3): [number, number, number] => [p.x, p.y, p.z],
    put = (k: string, p: THREE.Vector3 | undefined, label: string, f: () => Promise<void> | void, q: any = {}) => {
      if (p && want(k)) off.push(s.side(at(p), label, f, { id: 'old-' + k, again: true, ...q }));
    },
    deep = !!w.env.deep;
  /* the board: the only thing in town that is not packed */
  const notices = {
    toby: ['*Bring a chair.* No thank you.', 'It says it will not wait. It still says it.'],
    june: ['The last truck was thirty-five years ago. It says it like it means *me*.', 'Somebody still wants their ladder back.'],
    wren: ["That's *my* mitten. It isn't lost. It's only somewhere else.", 'It is a very good likeness of a mitten.'],
    any: ['Thirty-five years, and the pins have not rusted.'],
  };
  put('notice', ob.board2, 'Read the notices', async () => {
    await s.doc({
      kind: 'typed',
      title: 'Last Dance',
      date: 'Saturday, eight until the lamps go out',
      body: [
        'Music by the Marrow Five. *(There are four.)* Bring a chair. Ours are packed.',
        'LAST TRUCK: Sunday night, a quarter to twelve. Give your name to the young man with the list. It will not wait.',
        'LOST: one red mitten, left hand. Ask for Wren.',
        'FREE: one barn. You carry it.',
        'Whoever has my ladder, KEEP IT. *A. Aho.*',
        '*Underneath, in pencil:* I have. It is a good ladder.',
      ],
    });
    await say(notices);
  });
  /* a bell under wool */
  const bell = {
    toby: ["They've put *wool* in it.", 'Somebody did all of them. The bicycles, too.'],
    june: ["It's been tied up. Somebody *knitted* it a gag.", 'Not one bell on this street works. Not *one*.'],
    wren: ["I didn't do that. I should never do that to a bell.", 'Poor thing.'],
    any: ['It has been tied up with wool.'],
  };
  put('shopbell', ob.shopbell?.p, 'Ring the bell', async () => {
    ob.shopbell.shake();
    for (let i = 0; i < 3; i++) {
      A.sfx('button', { v: 0.5, r: 0.45, p: ob.shopbell.p });
      await s.wait(0.18);
    }
    await s.wait(0.5);
    await say(bell);
  });
  /* checkers. It is black's move */
  const C = ob.checkers,
    moves: By[] = [
      { toby: ["I'm black, I guess. Your move."], june: ['Fine. Your move.'], any: ['Your move.'] },
      { toby: ["...I didn't see you do that."], june: ["...That wasn't there a second ago."], any: ['It has moved.'] },
      { toby: ["You're *good*."], june: ["You've done this before."], any: ['Somebody has been practicing.'] },
      { toby: ["This is where Dad says he's letting me win."], june: ["I'm letting you win. That's what's happening."], any: ['Hm.'] },
    ];
  put('checkers', C?.p, 'Make a move', async () => {
    if (C.n >= 4 && C.answered) {
      ob.checkersAgain();
      await say({ toby: ["That's a king. *Fine.* Same time tomorrow."], june: ['Kinged by a *bench*.'], any: ['That is a king. Good game.'] });
      return;
    }
    if (C.move()) {
      await s.wait(0.5);
      await say(moves[C.n - 1]);
    } else
      await say({
        toby: ["It isn't my turn. I'll look away. I'm not looking."],
        june: ["Not my turn. I think it's *shy*."],
        any: ['It is not my turn.'],
      });
  });
  /* the pump */
  const pump = {
    toby: ['Twenty-six cents. *For now.*', 'I bet it comes out as lake.'],
    june: ['Twenty-six cents a gallon. Dad would cry.', 'Still twenty-six.'],
    any: ['Twenty-six cents a gallon. For now.'],
  };
  put('pump', deep ? ob.pump : undefined, 'Work the pump', async () => {
    A.sfx('crank', { v: 0.5, r: 0.8, p: ob.pump });
    ob.puff?.(ob.pump.x + 0.45, 0.3, ob.pump.z, 0.7);
    A.sfx('bubble', { v: 0.6, p: ob.pump });
    await s.wait(1);
    await say(pump);
  });
  /* the pram */
  const pram = {
    toby: ["It's knitting.", "It's *still* just knitting."],
    june: ["Please be knitting. ...It's knitting.", "Somebody's making a scarf. It goes up the *steps*."],
    wren: ['Miss Aho is making it. She says it is for whoever asks.', 'Nobody ever does ask.'],
    any: ['It is only knitting.'],
  };
  put('pram', ob.pram, 'Look in the pram', () => say(pram), { r: 1.4 });
  /* the Virtanens' gutter */
  const gutter = {
    toby: ["It's dripping *up*.", 'Up. Up. Up.'],
    june: ['The drip goes *up*.', "It's a gutter. It still thinks it's raining."],
    ada: ['My father was going to fix that gutter on the Monday.', 'He was. He had the ladder and everything.'],
    any: ['It drips the wrong way.'],
  };
  put('gutter', ob.bucket && deep ? ob.bucket : undefined, 'Look in the bucket', () => say(gutter), { r: 1.5 });
  /* swings: one behind the school fence, one at the Calloways' */
  const swing = {
    toby: ['It was already going.', "You're welcome."],
    june: ['Higher?', '...Okay. Higher.'],
    wren: ['That one is mine. The other one is for company.', 'Papa made it too high. He said I should grow.'],
    any: ['It goes on by itself for a long time.'],
  };
  (ob.swings || []).forEach((g: THREE.Object3D, i: number) =>
    put(
      'swing' + (i || ''),
      V(g.position.x, 1.0, g.position.z),
      'Push the swing',
      async () => {
        g.userData.push();
        A.sfx('creak', { v: 0.4, r: 1.2, p: g.position });
        await s.wait(0.8);
        await say(swing);
      },
      { r: 1.5 },
    ),
  );
  /* the mailbox at the corner: before there was anything in it */
  if (!deep)
    put('mail', ob.mail?.p, 'Look at the mailbox', () =>
      say({ wren: ["I shall write to Ada. It's only up the *hill*.", 'Dear Ada. No. *Dearest* Ada. No.'], any: ['The last collection has gone.'] }),
    );
  /* the picture house */
  if (deep)
    put('ticket', ob.lyricD ? V(8.9, 1.15, -16.2) : undefined, 'Take the ticket', () =>
      say({
        toby: ["It's torn already. So somebody went *in*.", "It says *Admit one*. It doesn't say about *out*."],
        june: ['One ticket. Already torn.', "I'm not going to the movies."],
        any: ['One ticket, torn in half already.'],
      }),
    );
  if (!deep) return () => off.forEach((f) => f());
  /* the Lindqvists' bathroom: the only dry thing in the lake is the bath */
  const U = 3.17;
  put('tub', ob.tub, 'Put a hand in the bath', async () => {
    A.sfx('breath', { v: 0.4 });
    await s.wait(0.7);
    await say({
      toby: ["It's *dry*.", 'The whole lake is wet, and the bath is dry. Okay.'],
      june: ["It's dry. The *bath* is dry.", 'Of course it is.'],
      any: ['It is quite dry.'],
    });
  });
  put('duck', ob.duck ? V(-14.7, U + 0.95, -29.75) : undefined, 'Pull the string', async () => {
    ob.duckTug();
    A.sfx('bubble', { v: 0.4, r: 1.6 });
    await s.wait(1.7);
    await say({
      toby: ['Hello, duck.', 'He wants to go *home*. Home is the ceiling.'],
      june: ['Hi. ...No, you go back up. I get it.', 'Same.'],
      any: ['It goes back up.'],
    });
  });
  put('mirror', ob.mirror, 'Look in the mirror', () =>
    say({
      toby: ["It's *sunny* in there.", "I'm not in it. I waved and everything."],
      june: ["That's this bathroom. That's not this *day*.", "I'm not in it yet."],
      wren: ['Tuesday morning. They were late.', 'They left the red towel. She was so cross.'],
      any: ['The sun is out in there.'],
    }),
  );
  /* the room that is locked. The light under the door goes out when you try it, and is on again when you have gone */
  if (ob.lockedD) {
    let dark = false;
    put('locked', V(-13.6, U + 1.0, -25.1), 'Try the door', async () => {
      A.sfx('door', { v: 0.35, r: 1.3 });
      await s.wait(0.25);
      s.lights('underdoor', false);
      dark = true;
      A.sfx('switch', { v: 0.5 });
      await s.wait(0.9);
      await say(
        { toby: ['Sorry.', 'I *did* knock.'], june: ['Okay. Okay. Not that one.', 'I saw that.'], any: ['Somebody would rather not.'] },
        { whisper: true },
      );
    });
    s.hook(() => {
      if (dark && Math.hypot(E.player.pos.x + 13.6, E.player.pos.z + 25) > 4.5) {
        dark = false;
        s.lights('underdoor', true);
      }
    });
  }
  /* boats at the ceiling of the children's room */
  put('boats', ob.list, 'Read the list', async () => {
    await s.doc({
      kind: 'hand',
      title: 'Things to do',
      body: ['Mon. Fold boats.', 'Tue. Fold boats.', 'Wed. Wash the dog. *(Crossed out.)*', 'Thu. Fold boats.'],
    });
    ob.boatsTurn();
    A.sfx('paper', { v: 0.4, r: 1.4 });
    await say({
      toby: ['Thirty-five boats. I counted *twice*.', 'They all want to look out of the window. I get that.'],
      june: ["They're all facing the window. They weren't *before*.", 'Hi.'],
      any: ['Thirty-five of them.'],
    });
  });
  /* the kennel */
  put('bowl', V(-18.45, w.phys.ground(-18.45, -27.35, 1) + 0.4, -27.35), 'Look at the bowl', () =>
    say({
      toby: ["It's *full*. Somebody still thinks he's coming.", 'Good dog. Wherever you are.'],
      june: ['Somebody fills it up.', 'Every day, I bet.'],
      any: ['It is full.'],
    }),
  );
  /* the church: a book, and something that knows a tune */
  put('book', V(0, 0.35 + 1.35, 46.3), 'Read the book', async () => {
    await s.doc({
      kind: 'hand',
      title: 'The last Sunday',
      date: 'October 28, 1951. Everybody who is here, sign here.',
      body: [
        'Helmi Aho. Lempi Aho. *One pen between us, as usual.*',
        'T. Virtanen. *Gutter not fixed.*',
        'Ada Virtanen. *In cursive.*',
        'O. Saari. *It will float.*',
        'E. Koski. *I will only go back for the lamp.*',
        'E. Calloway, for three.',
        'The lines go on being numbered after the names stop. They have been numbered, very neatly, as far as two hundred and fifty.',
      ],
    });
    await say({
      toby: ["Two hundred and fifty. That's thirty-six too many.", "I'm not signing it."],
      june: ['Somebody left room.', "It's the *same pen*. All the way down."],
      wren: ['Papa signed for me. I was up the rope.', 'I expect they thought there would be more of us.'],
      any: ['Somebody has left room for more.'],
    });
  });
  put('harmonium', V(-3.65, 0.35 + 1.0, 44.9), 'Press a key', async () => {
    A.sfx('breath', { v: 0.7, r: 0.6 });
    await s.wait(1.6);
    A.sfx('hum5', { v: 0.6, rev: 1.6 });
    await s.wait(3.6);
    await say({
      toby: ['I only did the *first* one.', 'It knows the rest.'],
      june: ['I pressed *one* key.', 'It knows the rest.'],
      wren: ['Miss Aalto taught it that. It has nobody else to practice on.', 'Still flat.'],
      any: ['It knows the rest by itself.'],
    });
  });
  return () => off.forEach((f) => f());
}
