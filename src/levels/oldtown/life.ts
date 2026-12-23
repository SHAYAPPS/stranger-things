// Things to touch in Old Marrow. Any scene may switch them on after opening the level: `oldtownLife(s)`.
// Whoever is playing says what they would say. Nothing here is needed to go on, and nothing here explains anything.
import type { Dir } from '../../story/director';
import type * as THREE from 'three';
import { E } from '../../core/engine';
import { A } from '../../core/audio';
import { V } from '../../core/util';
import { HILL, operate, TAKEN } from './exchange';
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
    wren: ['That one is mine. The other one is for company.', 'Da made it too high. He said I should grow.'],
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
  /* the ringing room */
  const y = 0.35,
    dry = !ob.dwellers;
  put('ringers', V(-2.0, y + 1.5, 29.8), 'Read the board', () =>
    say({
      wren: [
        'Da painted the last line himself. He says the end of it can wait.',
        "There's room for one more under him. He says he *measured* it wrong.",
      ],
      toby: ['The last one has a beginning and a line. It has no *end*.', 'He never got to the other number.'],
      june: ['“And Wren, Sundays.” In the same paint.', 'He never filled in the last year.'],
      any: ['The last line has no end.'],
    }),
  );
  put('tally', V(1.4, y + 1.55, 33.1), 'Read the pencil marks', () =>
    say(
      deep
        ? {
            toby: ['It goes *down*, and then it goes *up*.', "It's the same handwriting. The whole way."],
            june: ['Down to nine. Then somebody starts again at *two*.', 'It stops at thirty-six.'],
            wren: ["The top half is mine. I don't remember the rest.", "It's quite neat, though."],
            any: ['It goes down, and then it goes up again.'],
          }
        : {
            wren: ['Nine. Two of them are us.', 'I count them after the bell. The trucks take rather a lot at a time.'],
            any: ['Two hundred and fourteen, and down to nine.'],
          },
    ),
  );
  put('ladder', dry ? V(1.55, y + 1.3, 29.7) : undefined, 'Look up the ladder', () =>
    say({
      wren: deep
        ? ["I'm *still* not thirteen.", 'One could argue.']
        : ["I'm allowed up there when I'm thirteen.", "It's only stairs with the middles missing. He is so *careful*."],
      june: ["That's a long way up to a very big bell.", 'Nope.'],
      any: ['It goes up to the bell.'],
    }),
  );
  put('stool', dry ? V(1.5, y + 0.8, 32.9) : undefined, 'Look at the chair', () =>
    say({
      wren: ["That's for company. A ringer doesn't sit down till everybody's home.", 'I did once. He *looked* at me.'],
      june: ['Nobody has ever sat on that.', 'And nobody is going to start.'],
      any: ['The cushion has never been sat on.'],
    }),
  );
  if (!deep) {
    put('satchel', V(1.9, y + 1.2, 32.6), 'Look in the satchel', () =>
      say({ wren: ["Everything I'm taking. It's mostly string.", 'One never regrets string.'], any: ['Mostly string.'] }),
    );
    put('lantern', V(-1.75, y + 0.75, 29.5), 'Turn the lamp down', async () => {
      A.sfx('lantern', { v: 0.5, p: ob.lantern?.p });
      const l = ob.lantern,
        i = l?.i;
      if (l) {
        l.i = i * 0.45;
        await s.wait(1.1);
        l.i = i;
        A.sfx('lantern', { v: 0.4, r: 1.15, p: l.p });
      }
      await say({ wren: ["No. There's still me.", 'Last one out does that.'], any: ['Better up.'] });
    });
    put('hat', V(-2.1, y + 0.75, 37.72), 'Look at the hat', () =>
      say({ wren: ["That's Mr. Saari's. He'll be back for it.", 'He has only got the one.'], any: ['Somebody will be back for it.'] }),
    );
    put('mitten', V(3.2, y + 0.75, 40.7), 'Look at the mitten', () =>
      say({ wren: ['Yellow. Mine are red. *Is* red.', 'Somebody else will be looking for somebody else.'], any: ['Only one.'] }),
    );
  }
  put('hymns', ob.hymns, 'Look at the numbers', () =>
    say({
      wren: ['Da chose them. He said a town should go out on something it can *sing*.', 'We did all three. Then we did the first one again.'],
      june: ['Three songs. Nobody took the numbers down.', 'They left the *numbers*.'],
      toby: ['Three numbers. I am not adding them up.', 'Okay, I added them up. It was nothing.'],
      any: ['Three numbers. They are still up.'],
    }),
  );
  /* the churchyard: sixty-one squares of younger grass, and a wall to put your elbows on */
  put('churchwall', V(3.5, 1.35, 31.2), 'Look over the wall', () =>
    say({
      wren: ['They went up in September. All sixty-one. Da wrote down who was next to whom.', 'So nobody should wake up beside a stranger, he said.'],
      toby: ['They moved the *dead* people first.', 'That was nice of them. I guess.'],
      june: ['Sixty-one squares where the grass is newer.', 'They took everybody. In *order*.'],
      any: ['Sixty-one places, and all of them empty.'],
    }),
  );
  if (!deep) return () => off.forEach((f) => f());
  /* the picture house has been about to open for a while */
  put('ormsby', ob.lyricD ? V(8.7, 1.5, -16.5) : undefined, 'Read the card', () =>
    say({
      toby: ['“Back in five minutes.” Okay. I can wait five minutes.', 'It has been five minutes.'],
      june: ['Back in five minutes. *Sure*, Mr. Ormsby.', "He's a little late."],
      any: ['Back in five minutes.'],
    }),
  );
  put('candy', ob.candy ? V(ob.candy.x - 0.35, 1.1, ob.candy.z) : undefined, 'Look in the counter', () =>
    say({
      toby: ob.dwellers
        ? ['Somebody lives in the candy. That is the *best* house in town.', "There's popcorn on the ceiling. *All* of it."]
        : ["Everything's a nickel. *Everything*."],
      june: ['Boxes with nothing in them. They still look good.', 'A nickel.'],
      any: ['Everything is a nickel.'],
    }),
  );
  /* what has gone up, and what has stayed down */
  if (ob.dwellers) {
    put('spool', ob.spool?.p, 'Pull a thread', async () => {
      ob.spool.tug();
      A.sfx('swish', { v: 0.35, r: 1.4, p: ob.spool.p });
      await s.wait(1.9);
      await say({
        toby: ['Got one. ...Okay. Go back, then.', "They're kites. She has *kites* in there."],
        june: ['It wants to be up there.', 'Same.'],
        any: ['It goes back up.'],
      });
    });
    put('ceiling', V(-12.2, y + 1.7, -23.95), 'Look up', () =>
      say({
        toby: ['The chairs went up. The clothespins went *south*.', 'All of the chairs. Except this one.', '...Except this one.'],
        june: ["Everything's on the ceiling. Everything but one *chair*.", 'I see you.'],
        any: ['Everything has gone up. One chair has not.'],
      }),
    );
    put('oven', V(-16.6, y + 0.8, -23.7), 'Look in the oven', () =>
      say({
        toby: ["There's somebody *in* there. ...Sorry.", "That isn't dinner. That's a *neighbor*."],
        june: ['There is a fish in the oven. It lives there.', 'It has a *view*.'],
        any: ['Somebody lives there.'],
      }),
    );
    put('cage', V(-9.2, y + 1.35, -27.6), 'Look in the cage', () =>
      say({
        toby: ["The door's open. They could just *go*.", 'I think they like having a door.'],
        june: ["It's open. They know it's open.", 'Huh.'],
        any: ['The door is open. They stay.'],
      }),
    );
    put('class', V(ob.board?.x - 1.3, y + 1.4, ob.board?.z), 'Watch the fish', () =>
      say(
        {
          toby: ["They're having *school*. That's a joke. I just got it.", "One of them isn't paying attention. That one's me."],
          june: ['Thirteen. In *rows*.', "They're better at it than my class."],
          any: ['Thirteen of them, in rows.'],
        },
        { whisper: true },
      ),
    );
    put('globe', V(16.95, y + 2.1, -4.0), 'Look at the globe', () =>
      say({
        toby: ["It's the world. It floats. I *knew* it was hollow.", "Marrow isn't on it. I looked upside down, too."],
        june: ["The world's on the ceiling. Fine.", 'Somebody has put a dot on it. In pencil.'],
        any: ['It turns out to be hollow.'],
      }),
    );
  } else {
    put('supper', V(-12.6, y + 1.2, -23.5), 'Look at the table', () =>
      say({
        june: ["Four plates. With Mom, that's *us*.", "That's a *really* mean table."],
        wren: ['They had it at six. One could have set the bell by it.', 'He always left the crust.'],
        toby: ["It's laid for four.", 'Nobody sit down.'],
        any: ['It is laid for four.'],
      }),
    );
    put('heights', ob.heights, 'Look at the marks', () =>
      say({
        june: ["It's one line. It's one line a *lot* of times.", "She's the same height as the doorknob, plus Toby."],
        wren: ['I kept thinking it would be the pencil.', 'Ada has got rather far ahead.'],
        any: ['It is always the same line.'],
      }),
    );
  }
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
        'E. Calloway, for two. *One of us is ringing.*',
        'The lines go on being numbered after the names stop. They have been numbered, very neatly, as far as two hundred and fifty.',
      ],
    });
    await say({
      toby: ["Two hundred and fifty. That's thirty-six too many.", "I'm not signing it."],
      june: ['Somebody left room.', "It's the *same pen*. All the way down."],
      wren: ['Da signed for me. I was up the rope.', 'I expect they thought there would be more of us.'],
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
  /* Halvorsen's. Letters that somebody put on the lake have been sorted, and the years are in pencil */
  const S = ob.store as Record<string, THREE.Vector3> | undefined,
    hour = deep && !ob.dwellers;
  if (S) {
    const letter = [
      '1. It is Lantern Night. I am using the good paper.',
      '2. I lost the tooth. The left one. I am keeping it so you can see.',
      '3. June does the sandwiches. She cuts them the wrong way. Don’t tell her.',
      '4. Dad is fine. He said to say that.',
      '5. We did not move. It is still the same house.',
      '6. You don’t have to write back.',
      '*Toby*',
    ];
    let read = false;
    put(
      'post',
      S.letters,
      'Look in the pigeonholes',
      async () => {
        const id = E.player.a?.id;
        if (read || (id !== 'toby' && id !== 'june')) {
          await say({
            toby: ["I'm leaving it here. She might not be *done*.", "There's nothing in nineteen sixty-three. Nobody knew who to write to."],
            june: ["Mine's open, too. ...I know what's in it.", "There's nothing in nineteen sixty-three. Nobody knew who to *write* to."],
            wren: ['Two hundred and fourteen. One each, even the babies.', 'He puts everything in the wrong hole. Always has.'],
            ada: ['Mine was number ninety. I could just reach it.', 'Every year, and somebody has kept them *dry*.'],
            any: ['Every year has something in it. Except 1963.'],
          });
          return;
        }
        read = true;
        const T = id === 'toby';
        await s.say(id, T ? 'Fifty-two. Fifty-three. Somebody put the *years* on.' : "They're from the lanterns. Every *year* of them.", {
          after: 0.3,
        });
        A.sfx('paper', { v: 0.5 });
        await s.say(id, T ? "Eighty-four. ...That's mine. I put that on the *lake*." : 'Eighty-four. ...Toby numbers everything.', { after: 0.2 });
        await s.doc({
          kind: 'hand',
          title: 'Dear Mom,',
          body: hour ? [...letter, '*And on the back, in pencil, very small:* The left one! Hold it up so I can see.'] : letter,
        });
        if (T) {
          await s.say(id, 'Somebody has *opened* it.', { whisper: true, after: 0.7 });
          await s.say(id, "Dad's is only her name. There's nothing in it. He never knows how to start.", { sad: true });
        } else {
          await s.say(id, "That's her *handwriting*.", { whisper: true, after: 0.7 });
          await s.say(id, "Dad's only has her name on it. ...She wrote his underneath.", { sad: true });
        }
      },
      { r: 1.5, h: 1.1 },
    );
    put('forward', S.forward, 'Read the list', async () => {
      await s.doc({
        kind: 'hand',
        title: 'Where are you going?',
        date: 'Please write clearly.',
        body: [
          'Lindqvist. *Up the hill.*',
          'Virtanen. *Up the hill.*',
          'Aho, H. *Up the hill.*',
          'Aho, L. *Same. Not next door.*',
          'Saari. *By water.*',
          'Miss Aalto. *With the school.*',
          'Koski. *Up the hill.*',
          'Calloway. *Here.*',
          'Below that somebody has gone on in pencil, a year to a line. 1952, *here*. 1953, *here*. It goes to the foot of the page.',
        ],
      });
      await say({
        toby: ["There's one line left. I'm going to stand over *there* now.", 'Nope.'],
        june: ['Calloway. *Here.* ...Oh, Wren.', 'Up the hill, up the hill, up the hill. *Here*.'],
        ada: ["That's my father's V. He made them like a gate.", 'He asked Elias twice. I was in the truck.'],
        wren: ["That's Da's writing. We weren't going, you see. Not till she was down.", 'He does a very good H.'],
        any: ['Nearly everybody was going the same way.'],
      });
    });
    let first = true;
    put(
      'exchange',
      ob.exchange?.p,
      'Use the exchange',
      async () => {
        const id = E.player.a?.id || 'toby',
          by = (l: By) => {
            const t = (l[id] || l.any)?.[0];
            if (t) s.bark(id, t, { whisper: true });
          };
        if (first) {
          first = false;
          await say({
            toby: ['Standing up. I can do it standing up. *Halvorsen’s. Number, please.*'],
            june: ["Twelve lines. I'm not sitting on that."],
            ada: ['Mrs. Halvorsen let me do this once. I rang the *school*.'],
            any: ['Twelve lines.'],
          });
        }
        await operate(s, {
          bot: 0,
          on: (i, hit) => {
            if (i === HILL)
              by(
                hour
                  ? { june: ["Nobody's home. We're all *here*."], any: ['Nobody is at home.'] }
                  : {
                      toby: ["Nobody's home. ...Oh. They're out looking for *me*."],
                      june: ["Pick up. ...Nobody's picking up."],
                      any: ['Nobody is at home.'],
                    },
              );
            else if (hit) by({ toby: ['It *hates* that.'], june: ["That's right. *Leave*."], any: ['It cannot bear that.'] });
          },
        });
      },
      { r: 1.5, h: 1.2 },
    );
    put('stove', S.stove, hour ? 'Smell the coffee' : 'Look at the chairs', () =>
      say(
        hour
          ? { june: ["It's hot. Somebody made *coffee*.", 'Four chairs, one pot. Nobody pours.'], any: ['It is still hot.'] }
          : {
              toby: ['Four chairs. Like they all stopped talking when I came in.', "One of them's got a *cushion*. That's not fair."],
              june: ["Four chairs in a circle. I'm not number *five*.", 'No.'],
              any: ['They look as though somebody has just stopped talking.'],
            },
      ),
    );
    put('scale', S.scale, 'Read the scale', () =>
      say(
        hour
          ? { june: ["Three ounces, and there's nothing on it.", 'Three ounces of *nothing*.'], any: ['Three ounces of nothing.'] }
          : {
              toby: ['Snail. Three ounces.', 'Still three ounces.'],
              june: ["Somebody's weighing a snail.", 'Three ounces. Good for you.'],
              any: ['A snail. Three ounces.'],
            },
      ),
    );
    if (!hour)
      put('hats', S.hats ? V(S.hats.x, 1.2, S.hats.z) : undefined, 'Look up', () =>
        say({
          toby: ["If there were people under those, they'd be really *tall*.", 'Eight hats. Nobody I know.'],
          june: ["They're all the way up. They look like they're *swimming*.", 'Bye, hats.'],
          any: ['Eight hats, on their way out.'],
        }),
      );
    void TAKEN;
  }
  return () => off.forEach((f) => f());
}
