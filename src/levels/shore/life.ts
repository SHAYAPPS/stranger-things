// Things to touch at the shore. Any scene may switch them on after opening the level: `shoreLife(s)`.
import type * as THREE from 'three';
import type { Dir } from '../../story/director';
import { A } from '../../core/audio';
import { V } from '../../core/util';
import { remark } from '../oldtown/life';
/** `only` picks some of them by name, `not` leaves some out. Gives back a function that takes them all away */
export function shoreLife(s: Dir, o: { only?: string[]; not?: string[] } = {}) {
  const w = s.w,
    ob = w.obj,
    say = remark(s),
    off: (() => void)[] = [],
    want = (k: string) => (!o.only || o.only.includes(k)) && !o.not?.includes(k),
    put = (k: string, p: THREE.Vector3 | undefined, label: string, f: () => Promise<void> | void, q: any = {}) => {
      if (p && want(k)) off.push(s.side([p.x, p.y, p.z], label, f, { id: 'shore-' + k, again: true, ...q }));
    };
  /* a line that goes down further than the lake is deep */
  const boat = {
    june: ["It's a paper boat. ...It's *dry*.", "There's a number on it. *Twenty-nine.*", 'Somebody down there is bored.'],
    toby: ["It's a boat! It's *dry*!", "It's number twenty-nine. So there are *twenty-eight more*.", "I'm putting it back. It's not mine."],
    ada: ['A paper boat. Dry as a bone.', 'Twenty-nine. My mother numbered things.', "I'm not writing that down."],
    any: ['A paper boat. It is quite dry.'],
  };
  if (ob.rod)
    put('rod', ob.rod.p, 'Check the line', async () => {
      ob.rod.tug();
      A.sfx('crank', { v: 0.45, r: 1.7, p: ob.rod.p });
      await s.wait(0.5);
      ob.rod.reel(true);
      A.sfx('drip', { v: 0.5, p: ob.rod.p });
      await s.wait(2.1);
      await say(boat);
      ob.rod.reel(false);
      A.sfx('crank', { v: 0.35, r: 1.3, p: ob.rod.p });
      await s.wait(1.4);
    });
  /* what the lake gave back */
  const shelf = {
    june: ['"Lamp. Was *on*." ...Okay, Walt.', 'He put it *back*. Who puts it back?'],
    toby: ['Thirty-one golf balls. Nobody here even *golfs*.', 'Somebody is out there with no teeth.'],
    ada: ["Walt. You're supposed to turn these *in*.", 'September twenty-eighth. He never said a word to me.'],
    any: ['One place on the shelf is empty.'],
  };
  put('found', ob.found, 'Look at the shelf', async () => {
    await s.doc({
      kind: 'hand',
      title: 'Yours?',
      body: [
        'Aug 9. Teeth, uppers.',
        'Aug 14. Golf balls, thirty-one.',
        'Aug 22. Clock. Says ten to two. *Would not wind.*',
        'Sept 6. One skate.',
        'Sept 11. Bowling, second prize.',
        'Sept 28. Lamp. Was ON.',
        '*And on the same string:* Put it back.',
        'Oct 4. Left boot. Dry.',
      ],
    });
    await say(shelf);
  });
  const rules = {
    june: ['Number five is new.', 'Four boats, one captain.'],
    toby: ['"All of you. *The dog*." I like him.', 'Number five says what to do. Nobody ever says what to *do*.'],
    ada: ['Number five. He never told me about number five.', 'He saw one, then. He just never said.'],
    any: ['Number five has been added later.'],
  };
  put('rules', ob.rules, 'Read the rules', async () => {
    await s.doc({
      kind: 'hand',
      title: 'Boats',
      body: [
        '1. Vests. All of you. The dog.',
        '2. Half a day, four dollars. All day, seven.',
        '3. What bites, you bail.',
        '4. Back *before* the lamps.',
        '5. If you see one out there, you did not. Row home.',
        'W. Lund, Captain *(four rowboats)*',
      ],
    });
    await say(rules);
  });
  const notice = {
    june: ['"They are not lost." ...Who *writes* that?', 'Until the work is done. It never says what the work is.'],
    ada: ['"They are not lost." Then what are they?', 'Until the work is done. That is not a *date*.'],
    any: ['They could have said it nicer.'],
  };
  put('notice', ob.notice, 'Read the notice', async () => {
    await s.doc({
      kind: 'typed',
      title: 'Notice',
      body: [
        'The level of Marrow Lake has been lowered nine feet for work on the gates.',
        'Keep off the exposed bottom.',
        'Things found there are to be left where they are. They are not lost.',
        'Until the work is done.',
        'Marrow Dam',
      ],
    });
    await say(notice);
  });
  const gauge = {
    june: ["Three feet. It's supposed to say *twelve*.", "That red line's over my head. That's where the lake *goes*."],
    toby: ["The red line's where the water's *supposed* to be. We'd all be swimming.", 'I would need two of me.'],
    ada: ['Twelve is the red line. We are at three.', 'Nine feet. My whole street is under there.'],
    any: ['Three feet. It ought to be twelve.'],
  };
  put('gauge', ob.gauge, 'Read the gauge', () => say(gauge), { r: 2.2 });
  const dates = {
    june: ['October nineteenth. That was yesterday.', 'He paints where it stops. Every week it stops further *in*.'],
    ada: ['Walt paints it every time. Seven since August.', 'It has never been this far down. Not once.'],
    any: ['Somebody paints a line every time it goes down.'],
  };
  put('dates', ob.dates, 'Read the road', () => say(dates), { r: 1.4 });
  const slow = {
    toby: ['"Slow children." *Rude.*', "I'm not slow. I'm *careful*."],
    june: ['Slow, children. ...Thanks for the warning.', "Thirty-five years down there, and it's still nagging."],
    ada: ['I walked past that sign every day. I ran, mostly.', 'It never slowed me down one bit.'],
    any: ['It still means it.'],
  };
  put('slow', ob.slow, 'Read the sign', () => say(slow), { r: 2 });
  /* a gate with nothing on the other side */
  const shut = {
    toby: ["You're supposed to *close* it. There could be cows.", 'There. Sorry, cows.'],
    june: ["It's a gate. In a lake. And I'm closing it.", 'I was raised right.'],
    ada: ["Virtanen's lower field. You always shut the gate.", 'There were cows. Eleven of them.'],
    any: ['There. It should be shut.'],
  };
  const opened = {
    toby: ['Open. Whoever wants to come out, come *out*.', '...No? Okay.'],
    june: ["What's on this side? Lake. And on *that* side? Lake.", 'Knock knock.'],
    any: ['There is nothing on the other side but water.'],
  };
  if (ob.gate)
    put('gate', ob.gate.p, 'Move the gate', async () => {
      const o = ob.gate.open;
      ob.gate.set(!o);
      A.sfx('creak', { v: 0.7, r: o ? 0.8 : 1, p: ob.gate.p });
      await s.wait(1.5);
      if (o) A.sfx('door', { v: 0.4, r: 1.4, p: ob.gate.p });
      await say(o ? shut : opened);
    });
  /* the boat on its string */
  const skiff = {
    june: ['The ocean, June. ...No. Not without a vest.', "It's only four dollars. I have *one*."],
    toby: ['Half a day, four dollars. I have a quarter.', "I'm the captain. Toot."],
    any: ['It is tied up well.'],
  };
  if (ob.skiff)
    put(
      'skiff',
      V(-14.8, 0.7, 8.6),
      'Rock the boat',
      async () => {
        ob.rock();
        A.sfx('splash', { v: 0.35, r: 1.2, p: ob.skiff.position });
        ob.ripple?.(-16.4, 8, 0.8);
        await s.wait(0.6);
        A.sfx('creak', { v: 0.35, r: 0.8, p: ob.skiff.position });
        await say(skiff);
      },
      { r: 1.3 },
    );
  /* Tuesday morning */
  put('coffee', ob.coffee, 'Take a coffee', async () => {
    A.sfx('drip', { v: 0.7, p: ob.coffee });
    await s.wait(0.6);
    await say({
      ada: ["Fern's. Strong enough to walk out on.", 'That makes four. I can *hear* my hair.', 'No more. I need my hands.'],
      any: ["Fern's coffee. You could stand a spoon in it."],
    });
  });
  put('sheet', ob.sheetP, 'Read the list', async () => {
    await s.doc({
      kind: 'hand',
      title: 'Sign in. Sign out.',
      body: [
        '*We are not losing anybody else today.*',
        'Fern, 5:40. Toivo, 5:40.',
        'H. Aho, 5:45. *(One line left empty.)* L. Aho, 5:45.',
        'W. Pelto, 6:10. W. Lund, all night. Vera N., 6:15. T. Koski, 6:15.',
        'Mrs. Dunn, and Posy (6), 6:30. Mr. Ostrander, 6:40. N. Pascoe, 6:40. Armand P., 7:05.',
        'Nobody has signed out.',
      ],
    });
    await say({ ada: ['Twenty to six. I called them at half past *five*.', 'Everybody. That is what gets me.'], any: ['Nobody has signed out.'] });
  });
  put('slate', ob.slate, 'Read the slate', () =>
    say({ ada: ['Twenty-two feet, road. Thirty-one feet, *curb*.', 'Curb. You do not find a curb in a lake.'], any: ['Road. Then curb.'] }),
  );
  /* in the fog */
  if (ob.prints) {
    put(
      'prints',
      ob.prints.at(6),
      'Look at the footprints',
      () =>
        say({
          toby: ["They're wet. And they're my size.", 'They go *up*. I am going down. So we just missed each other.'],
          ada: ['Small. A nine-year-old, or near it.', 'Going up. Somebody walked *out* of there.'],
          any: ['Small, and still wet. They go up the road.'],
        }),
      { r: 1.4 },
    );
    put('mail', ob.mail?.p, 'Look at the mailbox', () =>
      say({
        toby: ["That's *a lot* of mail. Somebody should really pick that up.", 'No stamps. You need stamps.'],
        ada: ['That is my name on it. That is my *old* name.', 'All of them. They are all to me.'],
        any: ['It does not close any more.'],
      }),
    );
  }
  return () => off.forEach((f) => f());
}
