// What you can touch inside the dam when nobody is looking. Any scene may call `damLife(s)` once `dam('inside')` is open.
import * as THREE from 'three';
import type { Dir } from '../../story/director';
import { inspect } from '../../story/kit';
import { A } from '../../core/audio';
import { BELLS, hz } from '../../core/sound';
import { E } from '../../core/engine';
import { flag, setFlag } from '../../play/state';
import { damp, PI, V } from '../../core/util';
import { chromeM, doorUse, onAir, paintM, part, remarks, touch } from '../works/kit';
import { COMMENTS, DUTY, FRIDGE, UNITS, WATCH } from './paper';
type Says = [string, string, any?][];
/** the lines of whoever is there. '*' stands for anybody */
const mine = (l: Record<string, Says>): Says => {
  const id = E.player.a?.id || 'dez';
  return (l[id] || l['*'] || []).map(([i, t, q]) => [i === '*' ? id : i, t, q]);
};
/**
 * The lamp test on the valley map: every lamp out, every lamp on, and then the town as it was.
 * One lamp stays on longer than the others. It is in the lake, and no wire goes there.
 */
export async function lampTest(s: Dir) {
  const { leds, map } = s.w.obj;
  let on = 0;
  const off = s.hook((dt) => {
    on = damp(on, 0, 0.55, dt);
    leds.set(3, on > 0.03 ? on : 0);
    if (on < 0.03) off();
  });
  on = 0.04;
  A.sfx('relay', { v: 0.5, p: map });
  leds.set(2, 0);
  await s.wait(0.55);
  A.sfx('breaker', { v: 0.25, r: 1.5, p: map });
  leds.set(2, 1.9);
  on = 1.7;
  await s.wait(1.1);
  A.sfx('relay', { v: 0.4, p: map });
  leds.set(2, 1);
  on = 1.4;
  await s.wait(2.2);
}
const GUS: [string, number][][] = [
  [
    ["Hello! I'm Gus! I live in the pipe!", 1],
    ['Every street in Marrow has a lamp! Can *you* find yours?', 1],
  ],
  [
    ['Hello again! Did you know? The lake is ninety feet deep!', 1],
    ['That is fifteen of your fathers! Please hold on to the rail!', 1],
  ],
  [
    ['Hello! I am Gus! I have said this nine thousand times!', 1],
    ['The light stays on because somebody stays *up*! Thank you, night crew!', 1],
  ],
  [
    ['Every street in Marrow has a lamp! Can you find yours?', 1.1],
    ['Can you find yours? Can you find... can you find...', 1.6],
  ],
];
/** The voice in the visitors' gallery. The little valley wakes up while he talks, and one lamp in it is not on land. n: which of his four tapes */
export async function gusSpeaks(s: Dir, n = 0) {
  const w = s.w,
    { leds, speaker, lakeLamp } = w.obj,
    t = GUS[n % GUS.length];
  let k = 0.3,
    q = 0,
    to = 1,
    lake = 0;
  const off = s.hook((dt) => {
    k = damp(k, to, 2.2, dt);
    q = damp(q, lake, lake ? 1.1 : 0.5, dt);
    leds.set(6, k);
    leds.set(7, q > 0.01 ? q : 0);
  });
  A.sfx('tape', { v: 0.35, p: speaker });
  await s.wait(0.5);
  try {
    for (const [i, [line, r]] of t.entries()) {
      if (i) lake = 1;
      /* he is a fish: a high voice, and slower when the tape drags */
      await s.say('moose', line, { name: 'Gus', radio: true, dur: (1.1 + line.length * 0.058) * r });
      await s.wait(0.2);
    }
  } finally {
    A.sfx('stop', { v: 0.35, p: speaker });
    to = 0.3;
    s.bg(
      (async () => {
        /* he has finished. It has not */
        await s.wait(4.5);
        lake = 0;
        await s.wait(5);
        off();
        leds.set(6, 0.3);
        leds.set(7, 0);
      })(),
    );
  }
  return lakeLamp as THREE.Vector3;
}
/** the lake through a pair of headphones: water, and five notes under the water */
function lakeIn() {
  const L = A.loop('deep', { v: 0.55 });
  if (A.c)
    [0, 0.72, 1.08, 1.8, 2.16].forEach((d, k) => {
      const t = A.c.currentTime + 2.6 + d * 1.5,
        f = hz(BELLS[k]) / 4;
      A.osc(A.node({ v: 0.42, rev: 0.95 } as any), t, f, 2.6, 0.26, { a: 0.09, to: f / 4.02 > 0 ? f * 0.996 : f });
    });
  return () => L.stop(0.5);
}
/** Things to do here that never block a scene. Returns a function that puts them all away. doors false: leaves the doors alone */
export function damLife(s: Dir, o: { doors?: boolean } = {}) {
  if (s.w.name === 'shaft') return shaftLife(s);
  /* the road on top is for running */
  if (s.w.name === 'gate') return () => {};
  const w = s.w,
    O = w.obj,
    { add, l: off, off: away } = touch(s),
    me = () => E.player.a?.id || 'dez',
    say = (l: Record<string, (string | [string, any])[]>) => remarks(s, l);
  // ---------------------------------------------------------------- the corridor
  add(
    O.cards,
    'Read the time cards',
    () =>
      inspect(
        s,
        O.cards.clone().add(V(0.16, -0.28, 0)),
        mine({
          dez: [
            ['dez', '"C. Vale. In: October 25, 1951."'],
            ['dez', 'Out: *nothing*.'],
          ],
          june: [['june', 'He clocked in. He just never clocked *out*.']],
          wren: [['wren', 'That one has only one stamp on it. It looks *lonely*.']],
          '*': [['*', 'One of these goes back to 1951.']],
        }),
        { d: 0.85, h: 0.04, ang: 0.12, fov: 38 },
      ),
    { id: 'dam cards', r: 1.15 },
  );
  {
    const talk = say({
      dez: ['Three days. And before that, two hundred and twelve.', "Dad says it was a *ladder*. Dad says don't ask."],
      june: ['Three. Out of... okay, three is *something*.'],
      wren: ['Somebody has to change the number every morning. That is a nice job.'],
      '*': ['Three days. Well, everybody starts somewhere.'],
    });
    add(O.days, 'Read the board', talk, { id: 'dam days', r: 1.2 });
  }
  {
    const talk = say({
      dez: ['"This door is kept shut." It has been *painted* open.', 'If the wall goes, this is what stops the lake. Good to know.'],
      june: ["It says it's kept shut. It's not even kept *closed*."],
      wren: ["It's a very big door for such a small hall."],
      '*': ['That door has not moved in years.'],
    });
    add(
      O.shutDoor,
      'Push the big door',
      async () => {
        A.sfx('creak', { v: 0.35, r: 0.55, p: O.shutDoor });
        await s.wait(0.7);
        await talk();
      },
      { id: 'dam shut', r: 1.1 },
    );
  }
  {
    const talk = say({
      dez: ["That's *his* phone. It's right down the hall.", 'Four rings. "Never picks up." It says so on the list.'],
      june: ['It rings in the next room. You can *hear* him not picking up.'],
      wren: ['How does it know which room?', 'Maybe he is shy.'],
      '*': ['No answer.'],
    });
    add(
      O.phone,
      'Dial 4',
      async () => {
        A.sfx('receiver', { v: 0.4, p: O.phone });
        await s.wait(0.6);
        A.sfx('dial', { v: 0.35, p: O.phone });
        await s.wait(1.1);
        for (let i = 0; i < 2; i++) {
          A.sfx('ring', { v: 0.42, p: V(6.85, 0.9, -4.86) });
          await s.wait(1.7);
        }
        A.sfx('hangup', { v: 0.4, p: O.phone });
        await talk();
      },
      { id: 'dam phone', r: 1.1 },
    );
  }
  {
    const talk = say({
      dez: ["Everybody knocks on it. There's a *dent*.", "It goes up, it comes back. It's fine. It's always fine."],
      june: ['You knock on it and it changes its *mind*.'],
      wren: ['Hello?'],
      '*': ['It moved. Now it has moved back.'],
    });
    add(
      O.gauge,
      'Knock on the gauge',
      async () => {
        A.sfx('knock', { v: 0.22, r: 1.8, p: O.gauge });
        O.dials.set(40, 0.86, 0.22);
        await s.wait(0.45);
        O.dials.set(40, 0.62, 0.05);
        await s.wait(0.5);
        await talk();
      },
      { id: 'dam gauge', r: 1.1 },
    );
    const water = say({
      dez: ["That's a hundred tons. That's another hundred tons.", 'It falls ninety feet and it still has to go through *toast*.'],
      june: ["It's the lake. Leaving. All night.", "It's kind of beautiful. Don't tell the *beach*."],
      wren: ['That was a creek. We used to jump *over* it.', "It doesn't sound like a creek any more."],
      toby: ['WHOA.', 'Where does it go? Where does it *go?*'],
      '*': ['You could watch that all night. I suppose somebody does.'],
    });
    add(V(-0.75, 1.5, -4.0), 'Watch the water', water, { id: 'dam water', r: 1.35 });
  }
  {
    const talk = say({
      dez: ['Road, here, hall, lake. And then one with *no name*.', 'It went down there by *itself*.'],
      june: ["There's a floor under the bottom of the *lake*?"],
      wren: ["I know that floor. It doesn't have a name because nobody comes *back* and tells them one."],
      '*': ['There is one floor more than there ought to be.'],
    });
    add(
      O.reader,
      'Press the button',
      async () => {
        A.sfx('button', { v: 0.5, p: O.reader });
        await s.wait(0.3);
        A.sfx('buzz', { v: 0.2, p: O.reader });
        await s.wait(0.9);
        A.sfx('winch', { v: 0.18, r: 0.7, p: V(21.4, -2, 0) });
        O.depth.at = 4;
        await s.wait(2.2);
        await talk();
        O.depth.at = 1;
      },
      { id: 'dam lift button', r: 0.85 },
    );
  }
  // ---------------------------------------------------------------- the crew
  add(
    O.board,
    'Read the notice board',
    async () => {
      await s.doc({ kind: 'typed', title: DUTY[0], body: DUTY.slice(2).filter(Boolean) });
      await board();
    },
    { id: 'dam board', r: 1.25 },
  );
  const board = say({
    dez: ['Potluck. Beans, beans, beans, and *Dad*.', '"Every night. Sorry." There are only *two* of them.'],
    june: ['Sunday the clocks go back. Somebody has to live that hour *twice*.'],
    '*': ["That's a small crew for a big dam."],
  });
  {
    const talk = say({
      dez: ['That sink has four taps, and all four are *cold*.', 'Dad says the lake is thirty-nine degrees all year. That is the *lake*.'],
      june: ['COLD. Okay. *Awake* now.'],
      wren: ['It tastes the same.'],
      '*': ['That is cold.'],
    });
    add(
      O.trough,
      'Turn on a tap',
      async () => {
        A.sfx('squeak', { v: 0.25, p: O.trough });
        const l = A.loop('water', { v: 0.4, p: O.trough, r: 7 });
        await s.wait(1.3);
        l.stop(0.2);
        A.sfx('squeak', { v: 0.2, r: 0.8, p: O.trough });
        await talk();
      },
      { id: 'dam trough', r: 1.2 },
    );
  }
  {
    const talk = say({
      dez: ['How is a *locker* out of order?', "There's a sweater in it. It's holding the door *shut*."],
      june: ['How does a locker break? What did they *do?*'],
      '*': ['It is stuck.'],
    });
    add(
      V(-16.5, 1.15, -6.72),
      'Try the broken locker',
      async () => {
        A.sfx('locker', { v: 0.35, r: 0.8, p: V(-16.5, 1.1, -6.8) });
        await s.wait(0.4);
        A.sfx('rattle', { v: 0.35, p: V(-16.5, 1.1, -6.8) });
        await s.wait(0.6);
        await talk();
      },
      { id: 'dam broken locker', r: 0.95 },
    );
  }
  add(
    V(-13.5, 1.15, -6.72),
    () => (O.locker2.t > 0.3 ? 'Close the locker' : 'Open the empty locker'),
    () => {
      const k = O.locker2.t > 0.3 ? 0 : 1;
      A.sfx('locker', { v: 0.4, r: k ? 1 : 0.8, p: V(-13.5, 1.1, -6.8) });
      O.locker2.open(k);
    },
    { id: 'dam empty locker', r: 0.8 },
  );
  // ---------------------------------------------------------------- the control room
  add(
    O.log,
    'Read the watch log',
    async () => {
      await s.doc({ kind: 'hand', title: 'Watch log', date: 'Thursday, Oct. 23', body: WATCH });
      await log();
    },
    { id: 'dam log', r: 1.15 },
  );
  const log = say({
    dez: ['That\'s Dad\'s handwriting. He writes "nothing" and it takes him the whole *line*.', 'Four dollars. He told Mom it was *two*.'],
    june: ['"The noise again. *Not* Ochoa." I like him.'],
    wren: ['He writes down when nothing happens. Every hour. So somebody will *know*.'],
    '*': ['Nothing, nothing, noise, nothing.'],
  });
  {
    const talk = say({
      dez: ['Every street lamp in town. And one in the *lake*.', "There's no wire to that one. There's no *street* to that one."],
      june: ["That's Main. That's us. That's... *water*."],
      wren: ["That's the corner by the schoolhouse. That's *our* corner."],
      toby: ["That one's *mine*. I told everybody."],
      '*': ['One of those is in the wrong place.'],
    });
    add(
      O.map,
      'Press the lamp test',
      async () => {
        await lampTest(s);
        await talk();
      },
      { id: 'dam map', r: 1.4 },
    );
  }
  add(
    O.dialWall,
    'Read the dials',
    () =>
      inspect(
        s,
        O.dialWall.clone().add(V(0.1, 0.2, 0)),
        mine({
          dez: [
            ['dez', 'Betty, Doris, Ruth. And Gladys, who is *resting*.'],
            ['dez', 'He can read these with the lights off. He says you mostly *listen*.'],
          ],
          june: [['june', 'They gave them all *names*.']],
          wren: [['wren', "Three are awake. One's asleep. It's like looking in on *children*."]],
          '*': [['*', 'Four of everything, and the last one says zero.']],
        }),
        { d: 2.9, h: 0.1, ang: 0.0, fov: 46 },
      ),
    { id: 'dam dials', r: 1.5 },
  );
  // ---------------------------------------------------------------- the old man's room
  add(
    O.photoAt,
    () => (O.photo.t > 0.5 ? 'Turn it to the wall again' : 'Turn the picture round'),
    async () => {
      if (O.photo.t > 0.5) {
        A.sfx('creak', { v: 0.12, r: 1.6, p: O.photoAt });
        return O.photo.close();
      }
      A.sfx('creak', { v: 0.15, r: 1.4, p: O.photoAt });
      O.photo.open();
      await s.wait(0.9);
      await inspect(
        s,
        O.photoAt,
        mine({
          dez: [
            ['dez', "It's a school class. ...Thirteen."],
            ['dez', 'Nobody hangs up a picture *backwards* by accident.'],
          ],
          june: [
            ['june', 'He kept it. He kept it, and he *turned it round*.'],
            ['june', "She's the one who isn't looking at the camera."],
          ],
          wren: [
            ['wren', "That's all of us."],
            ['wren', "He has looked at the *back* of it for a long time. It's worn."],
          ],
          '*': [['*', 'Children, in front of a school. Thirteen of them.']],
        }),
        { d: 0.95, h: 0.04, ang: 0.1, fov: 38 },
      );
    },
    { id: 'dam photo', r: 1.3 },
  );
  {
    const YEARS: [string, string[]][] = [
      ['1952', ['Jan 1. The Navy asks how long I will need. I said *a month*.', 'Jan 2. Level normal. Soup.', 'Jan 3. Level normal. Soup.']],
      ['1966', ['Mar 4. Bought a second cup. In case.', 'Mar 5. Put it away again.', 'Mar 6. Level normal.']],
      ['1979', ['Jun 29. They gave me a cake and a clock.', 'Jun 30. I said I was not finished.', 'Jul 1. Level normal. *Cake.*']],
      ['1985', ['Dec 24. Whitlock brought ribs. I said I had eaten.', 'Dec 24, later. *I had not eaten.*', 'Dec 25. Level normal. Ribs.']],
    ];
    let n = 0;
    const talk = say({
      dez: [
        "It's the same day. Thirty-five years of the *same day*.",
        'He bought a second *cup*.',
        '...I wanted him to be scarier.',
        'Dad never told me that.',
      ],
      june: ['Soup. Soup. Soup.', 'In case of *who?*'],
      wren: ['He writes very small. Like he is trying not to use it up.'],
      '*': ['Level normal. Soup.'],
    });
    add(
      O.diaries,
      'Take down a diary',
      async () => {
        const [y, body] = YEARS[n++ % YEARS.length];
        await s.doc({ kind: 'hand', title: y, body });
        await talk();
      },
      { id: 'dam diaries', r: 1.2 },
    );
  }
  add(
    O.window,
    'Look out of the window',
    () =>
      inspect(
        s,
        O.window,
        mine({
          dez: [
            ['dez', "It's a calendar. He hung *curtains* on a calendar."],
            ['dez', "It's from the feed store. It's the picture for *May*."],
          ],
          june: [['june', "That's not a window. That's... oh. That's so *sad*."]],
          wren: [['wren', "There isn't any window. So he made one."]],
          '*': [['*', 'It is a calendar with curtains.']],
        }),
        { d: 1.0, h: 0.05, ang: 0.14, fov: 38 },
      ),
    { id: 'dam window', r: 1.3 },
  );
  {
    const talk = say({
      dez: ["That's water. And that's... *not* water.", "It's five notes. Somebody down there is... no. *No.*"],
      june: ['He sits here. Every night. He *listens* for it.'],
      wren: ["That's our bell. He's been listening to our bell."],
      '*': ['There is something in there with the water.'],
    });
    add(
      O.phones,
      'Put on the headphones',
      async () => {
        A.sfx('pat', { v: 0.3, p: O.phones });
        const stop = lakeIn(),
          l = V(7.0, 0.95, -6.9);
        try {
          await s.cut(async () => {
            s.shot({ from: [7.9, 1.25, -5.9], to: [7.6, 1.2, -6.0], look: l, fov: 34, dur: 9, dof: 0.9, range: 0.9 });
            await s.wait(6.4);
          });
          await talk();
        } finally {
          stop();
        }
      },
      { id: 'dam headphones', r: 1.1 },
    );
    const never = say({
      dez: ["I *didn't*.", "I'm not even looking at it."],
      june: ["I wasn't *going* to."],
      toby: ['What happens if you do?', 'What happens if you do it a *little?*'],
      '*': ['I would not dream of it.'],
    });
    add(V(5.5, 0.95, -6.85), 'Do not switch it off', never, { id: 'dam off', r: 0.9 });
  }
  {
    const talk = say({
      dez: ["It's packed. There's *dust* on the handle.", 'He was going to go home. There is a ticket. It says *1952*.'],
      june: ["He packed. And then he just... didn't *go*."],
      wren: ['My mother had one like that. We never went anywhere either.'],
      '*': ['Packed, and never picked up.'],
    });
    add(
      O.suitcase,
      'Lift the suitcase',
      async () => {
        A.sfx('crate', { v: 0.3, p: O.suitcase });
        await s.wait(0.6);
        await talk();
      },
      { id: 'dam suitcase', r: 1.05 },
    );
    const clocks = say({
      dez: ["Washington's stopped. It's been twelve past four in *Washington* for years.", "Nobody's noticed. Including Washington."],
      june: ['One of them stopped and he never wound it. I think he *meant* that.'],
      '*': ['It is always twelve past four in Washington.'],
    });
    add(O.clocks, 'Look at the clocks', clocks, { id: 'dam clocks', r: 1.15 });
  }
  add(
    O.hatchAt,
    () => (O.hatch.t > 0.3 ? 'Shut the plate' : 'Slide the bolt'),
    async () => {
      if (O.hatch.t > 0.3) {
        O.hatch.close();
        A.sfx('hatch', { v: 0.4, r: 0.8, p: O.hatchAt });
        return;
      }
      A.sfx('bolt', { v: 0.45, p: O.hatchAt });
      await s.wait(0.45);
      A.sfx('hatch', { v: 0.45, p: O.hatchAt });
      O.hatch.open();
      await s.wait(0.7);
      await behind();
    },
    { id: 'dam hatch', r: 1.2, at: '' },
  );
  const behind = say({
    dez: ["It goes *behind* the wall. It comes out by the sailors' coffee."],
    june: ['Every old building has a second one *inside* it.'],
    '*': ['There is a way through.'],
  });
  // ---------------------------------------------------------------- the mess
  {
    const talk = say({
      dez: ['Thirty-four to thirty-three. They have played this *sixty-seven* times.', 'It is still not over.'],
      june: ['Ochoa is winning. Ochoa has been winning since *June*.'],
      '*': ['Thirty-four to thirty-three.'],
    });
    add(O.score, 'Read the score', talk, { id: 'dam score', r: 1.15 });
  }
  add(
    O.table,
    "Look at somebody's cards",
    () =>
      inspect(
        s,
        O.table.clone().add(V(-0.2, -0.1, 0.24)),
        mine({
          dez: [
            ['dez', 'A pair of sevens. And he bet *nineteen toothpicks*.'],
            ['dez', 'He owes Dad four dollars. I see how that *happened*.'],
          ],
          june: [['june', "He's bluffing. With *sevens*."]],
          wren: [['wren', 'They put them down so carefully. They were coming right *back*.']],
          vic: [['vic', "Sevens. I'd have folded and gone to bed."]],
          '*': [['*', 'A pair of sevens.']],
        }),
        { d: 0.8, h: 0.62, ang: 0.0, fov: 38 },
      ),
    { id: 'dam hand', r: 1.35 },
  );
  {
    const talk = say({
      dez: ['I paid. I want that on the *record*.', '"The honor system is not working." It is *now*.'],
      june: ["It's been on that plate since *lunch*. Yesterday's."],
      vic: ['That is not coffee. That is a *floor treatment*.'],
      '*': ['That has been standing a while.'],
    });
    add(
      O.coffee,
      'Pay for a coffee',
      async () => {
        A.sfx('coin', { v: 0.4, p: O.coffee });
        await s.wait(0.6);
        A.sfx('pour', { v: 0.35, p: O.coffee });
        await s.wait(0.9);
        await talk();
      },
      { id: 'dam coffee', r: 1.0 },
    );
    const fridge = say({
      dez: ['He signed it. "It was very good." He came back to *say* so.'],
      june: ['Somebody ate a pasty and left a *review*.'],
      '*': ['I would like to meet whoever wrote the last one.'],
    });
    add(
      O.fridge,
      'Read the fridge',
      async () => {
        await s.doc({ kind: 'hand', title: 'On the refrigerator', body: FRIDGE });
        await fridge();
      },
      { id: 'dam fridge', r: 1.05 },
    );
  }
  {
    let song: any = null;
    const stop = () => {
        song?.stop(0.2);
        song = null;
        O.leds.set(9, 1);
      },
      talk = say({
        dez: ["Thirteen-ten. It's *Vic*. They listen to Vic down here."],
        june: ["That's Vic's station! Under all this *rock*."],
        vic: ['They have me on in the *dam*.', "I'm not crying. It's damp down here."],
        wren: ["It's her. She's in here too."],
        '*': ['Thirteen-ten. Good.'],
      });
    off.push(stop);
    w.disposables.push({ dispose: stop });
    add(
      O.radio,
      () => (song ? 'Turn off the radio' : 'Turn on the radio'),
      async () => {
        A.sfx('switch', { v: 0.4, p: O.radio });
        if (song) return stop();
        O.leds.set(9, 1.6);
        A.sfx('static', { v: 0.12, p: O.radio });
        /* the same second of the same broadcast as on every porch in the valley */
        song = onAir(s, O.radio, 'thursday');
        await s.wait(0.9);
        await talk();
      },
      { id: 'dam radio', r: 1.0 },
    );
  }
  {
    const at: [number, number][] = [
        [-0.31, 0.22],
        [0.1, 0.13],
        [0.004, -0.006],
        [0.33, -0.36],
      ],
      flying = at.map(([z, y], i) =>
        part(w, 11.13, O.darts.y + 0.03 + y, O.darts.z - z, (b) => {
          b.push()
            .ry(PI / 2)
            .rx(0.04 * (i - 1));
          b.use(chromeM(), '#c8a458');
          b.bar(0, 0, 0, 0, 0, 0.075, 0.004, 5);
          b.use(paintM(), '#2f8a5a');
          b.box(0, -0.017, 0.09, 0.002, 0.034, 0.04);
          b.box(0, -0.001, 0.09, 0.034, 0.002, 0.04);
          b.pop();
        }),
      ),
      talk = say({
        dez: ["That's the wall.", "That's closer to a *number*.", '*MONDAY.*', "That's the wall again. I'm retiring."],
        june: ['Wall.', "I'll take it.", '*Ha!* Monday!', 'Okay. Nobody saw that one.'],
        vic: ['That was a warm-up.', 'So was that.', 'And *that* is a Monday.', 'Never happened.'],
        toby: ['It STUCK!', 'It STUCK AGAIN!', 'IT STUCK IN MONDAY!', 'Can we stay here?'],
        '*': ['Hm.', 'Better.', 'Right in the Monday.', 'Hm.'],
      });
    flying.forEach((g) => (g.visible = false));
    let n = 0;
    add(
      O.darts,
      () => (n && n % 4 === 0 ? 'Pull out the darts' : 'Throw a dart'),
      async () => {
        if (n && n % 4 === 0) {
          flying.forEach((g) => (g.visible = false));
          n = 0;
          return A.sfx('pickup', { v: 0.3, p: O.darts });
        }
        A.sfx('sweep', { v: 0.2, r: 2, p: O.darts });
        await s.wait(0.28);
        A.sfx('thud', { v: 0.3, r: 2.2, p: O.darts });
        flying[n % 4].visible = true;
        n++;
        await s.wait(0.35);
        await talk();
      },
      { id: 'dam darts', r: 1.7 },
    );
  }
  add(
    V(18.86, 1.12, -3.0),
    'Help with 14 across',
    async () => {
      A.sfx('write', { v: 0.3 });
      await s.wait(0.6);
      await cross();
    },
    { id: 'dam crossword', r: 1.1 },
  );
  add(
    O.mopCord,
    () => (O.mopLamp.on ? 'Switch the bulb off' : 'Pull the cord'),
    () => {
      O.mopLamp.on = !O.mopLamp.on;
      A.sfx('pull', { v: 0.5, p: O.mopCord });
    },
    { id: 'dam cord', r: 0.95 },
  );
  const cross = say({
    dez: ['"Quiet", five letters. *S, T, I, L, L.* You\'re welcome.', 'Nine down is wrong. All of nine down is *wrong*.'],
    june: ['"Quiet", five letters. Not *us*.'],
    wren: ['"Quiet." Five letters. I know one with *four*.'],
    '*': ['Still. S, T, I, L, L.'],
  });
  // ---------------------------------------------------------------- "The Dam and You"
  {
    let n = Number(flag('dam-gus') || 0);
    const talk = say({
      dez: ["There's a lamp on in the *lake*. In the model. Somebody would have had to *wire* that.", 'It stays on after he stops. I timed it.'],
      june: ['He used to scare Toby. He used to scare *me*.', '...Who put a light in the lake?'],
      wren: ['He asked if I can find mine. I can. It is *that* one.'],
      toby: ['HI GUS!', 'He never says hi *back*.'],
      '*': ['One of those lamps is in the water.'],
    });
    add(
      O.button,
      'Press for Gus',
      async () => {
        A.sfx('button', { v: 0.6, p: O.button });
        await s.wait(0.3);
        await gusSpeaks(s, n++);
        setFlag('dam-gus', n % 4);
        await talk();
      },
      { id: 'dam gus', r: 1.45 },
    );
  }
  {
    let n = 0;
    const done = say({
      dez: ['One child, one bulb. That is about four slices of toast an *hour*.', 'My arm hurts. I respect this lake.'],
      june: ['The bulb went on! I did it!', 'Toby did this until they *closed*.'],
      wren: ['It gets hard when it lights. It *pushes*.'],
      toby: ['LOOK! LOOK! LOOK! ...LOOK!'],
      '*': ['There it goes. And there it goes.'],
    });
    add(
      O.crank.p,
      () => (O.crank.v > 0.15 ? 'Faster' : 'Turn the crank'),
      async () => {
        O.crank.push(0.36);
        A.sfx('ratchet', { v: 0.25, r: 0.9 + O.crank.v * 0.5, p: O.crank.p });
        E.player.a?.do('reach');
        await s.wait(0.16);
        if (O.crank.v > 0.85 && n++ % 3 === 0) {
          await s.wait(0.3);
          await done();
        }
      },
      { id: 'dam crank', r: 1.05 },
    );
  }
  add(
    O.glasses,
    'Look through it',
    async () => {
      A.sfx('coin', { v: 0.45, p: O.glasses });
      await s.wait(0.4);
      A.sfx('click', { v: 0.4, p: O.glasses });
      const k = O.knitting as THREE.Vector3;
      await s.cut(async () => {
        s.shot({
          from: [-1.95, 1.35, 6.35],
          to: [-1.95, 1.35, 6.35],
          look: k.clone().add(V(-0.9, 0.7, 0.4)),
          look2: k,
          fov: 9,
          dur: 5,
          ease: 'inOut',
          dof: 0.4,
          range: 3,
        } as any);
        await s.wait(1.4);
        for (const [i, t, q] of mine({
          dez: [
            ['dez', "There's a sweater up there. Somebody *knits* in the crane."],
            ['dez', "It's Gus. It's a *Gus sweater*."],
          ],
          june: [['june', 'Ten cents, and I can see somebody knitted a *fish*.']],
          wren: [['wren', "The little room up there has its lamp on. That's *kind*."]],
          toby: [['toby', 'I see a SWEATER.']],
          '*': [['*', 'Somebody is knitting. It has a fish on it.']],
        }))
          await s.say(i, t, q || {});
        await s.wait(0.3);
      });
      A.sfx('click', { v: 0.4, p: O.glasses });
    },
    { id: 'dam glasses', r: 1.0 },
  );
  {
    const SIGN: Record<string, string> = {
      june: 'The bench is great. June Maki, 12.',
      dez: 'Unit 4 is spelled wrong on the map. D. Whitlock. It says GLADIS.',
      wren: 'I used to live here. Thank you for the light. W. Calloway.',
      toby: 'HE STILL DID NOT ANSWER. Toby, 9.',
      vic: 'Loud. Would come again. V.S.',
      ada: 'Nice railing. A. Virtanen.',
      ray: 'Good bench. R. Maki.',
    };
    let read = false;
    const id = () => 'dam-book-' + me(),
      done = () => !!flag(id()) || !SIGN[me()];
    add(
      O.comments,
      () => (read && !done() ? 'Write something nice' : 'Read the comments'),
      async () => {
        if (read && !done()) {
          A.sfx('write', { v: 0.3 });
          setFlag(id(), 1);
          return s.doc({ kind: 'hand', title: 'Say something nice', body: [...COMMENTS.slice(-2), SIGN[me()]] });
        }
        read = true;
        await s.doc({
          kind: 'hand',
          title: 'Say something nice',
          body: [
            ...COMMENTS,
            ...Object.keys(SIGN)
              .filter((k) => flag('dam-book-' + k))
              .map((k) => SIGN[k]),
          ],
        });
      },
      { id: 'dam comments', r: 1.1 },
    );
  }
  {
    const talk = say({
      dez: ["It's *warm*. It's the turbines. They're heating a *bench*.", 'I could do homework here.'],
      june: ["Oh, that's nice. Oh, that's *really* nice.", 'Dad brings us in January. He says it is for the *learning*.'],
      wren: ['It is like sitting on a cow.'],
      '*': ['Now that is a good bench.'],
    });
    add(
      O.bench,
      'Feel the bench',
      async () => {
        E.player.a?.do('reach');
        A.sfx('pat', { v: 0.25, p: O.bench });
        await s.wait(0.5);
        await talk();
      },
      { id: 'dam bench', r: 1.3 },
    );
  }
  add(
    O.hardhatAt,
    'Look at the hats',
    say({
      dez: ["Dad's has his name in it. And a *drawing*.", '"Nothing has ever fallen." That is how they *know* it works.'],
      june: ['One size. It is not *my* size.'],
      wren: ['Is the roof going to come down?'],
      toby: ['Can I keep it? Can I just *wear* it and also keep it?'],
      '*': ['Three hats. Nothing has ever fallen.'],
    }),
    { id: 'dam hats', r: 1.0 },
  );
  add(
    O.crew51,
    'Look at the photograph',
    () =>
      inspect(
        s,
        O.crew51,
        mine({
          dez: [['dez', "Everybody's looking at the camera. *One* of them is looking at the water."]],
          june: [
            ['june', '"She holds!" They are all so *happy*.'],
            ['june', '...Not him.'],
          ],
          wren: [['wren', 'September. That was the week we had to be out by.']],
          '*': [['*', 'September 1951. One of them is not smiling.']],
        }),
        { d: 1.25, h: 0.02, ang: 0.1, fov: 40 },
      ),
    { id: 'dam crew51', r: 1.3 },
  );
  // ---------------------------------------------------------------- the hall
  const EYES: Record<string, string[]> = {
    dez: [
      'Three times a second, and it looks like it is *standing still*. That is the strobe.',
      'Doris is a tiny bit fast. You can see her *creep*.',
      'Ruth goes backwards. She does not. She looks like it. I *love* this.',
    ],
    june: ['Is it stopped? It is not stopped. It is *howling*.', 'Hi, Doris.', 'This one goes the wrong way. *I* get it.'],
    wren: ['It is standing still, and it is going round. *Both*.', 'Hello, Doris.', 'This one is trying to go *back*.'],
    '*': ['It only looks as if it stood still.', 'This one creeps.', 'And this one goes backwards.'],
  };
  [-12, -4, 4].forEach((x, i) =>
    add(
      V(x, -2.7, 12.5),
      `Look in at ${UNITS[i][0] + UNITS[i].slice(1).toLowerCase()}`,
      async () => {
        const l = EYES[me()] || EYES['*'];
        await inspect(s, V(x, -2.5, 12.6), [[me(), l[i]]], { d: 1.15, h: 0.05, ang: 0.16, fov: 40 });
      },
      { id: 'dam eye ' + i, r: 1.35 },
    ),
  );
  {
    const talk = say({
      dez: ["That's what is in all of them. Copper, iron, and a *lot* of confidence.", 'Her lid weighs forty tons. It is hanging on a *hook*.'],
      june: ['She has been resting since *May*. Same.'],
      wren: ['They took her hat off so she can sleep.'],
      '*': ['So that is what is under the hat.'],
    });
    add(V(9.3, -2.9, 13.4), 'Look at Gladys', talk, { id: 'dam gladys', r: 1.5 });
    const wrench = say({
      dez: ['The biggest one is gone. It is as tall as *me*. Who takes that *home?*'],
      june: ['Somebody stole a wrench the size of a *kid*.'],
      '*': ['One is missing. The big one.'],
    });
    add(O.wrenches, 'Look for the big one', wrench, { id: 'dam wrenches', r: 1.6 });
    const gov = say({
      dez: ['It spins, so it knows. It knows, so it holds back. I want *one*.'],
      june: ['That little thing runs *all* of it?'],
      wren: ['It looks like it is dancing. It looks like it can *not* stop.'],
      '*': ['And that keeps all of them in step.'],
    });
    add(V(0, -2.7, 11.75), 'Look at the governor', gov, { id: 'dam governor', r: 1.35 });
    const ruth = say({
      dez: ["Twenty-three years. It's *worn*. By *water*."],
      june: ['They kept her old one. Like a tooth.'],
      '*': ['Twenty-three years of water did that.'],
    });
    add(O.runner, "Look at Ruth's old wheel", ruth, { id: 'dam runner', r: 1.7 });
    const load = say({
      dez: ['Locked. June is standing right on the other *side* of that.', 'It has a breaker. Everything here has a *breaker*.'],
      '*': ['It is not going to move for me.'],
    });
    add(
      V(0, -3, 26.6),
      () => (O.loading.t > 0.4 ? 'Lower the big door' : 'Try the big door'),
      async () => {
        if (O.loading.t > 0.4) return O.loading.close();
        A.sfx('rattle', { v: 0.5, r: 0.5, p: V(0, -3, 27) });
        await s.wait(0.6);
        await load();
      },
      { id: 'dam loading', r: 1.6 },
    );
    add(
      O.hallLog,
      'Read the log',
      async () => {
        await s.doc({
          kind: 'hand',
          title: 'Turbine hall',
          body: ['2200  Betty 60.0. Doris 60.0. Ruth 60.0 *(whistling)*.', 'Gladys: resting.', '2300  The same.', 'Went for *one* coffee.'],
        });
      },
      { id: 'dam hall log', r: 1.25 },
    );
  }
  if (o.doors !== false) {
    const no = say({
      dez: ['Locked. The Navy put a *lock* on "not now".', "There's a breaker for that somewhere. There's a breaker for *everything*."],
      june: ['Locked.'],
      '*': ['Locked.'],
    });
    for (const k of ['d1', 'd2', 'd3', 'd4', 'd5'] as const) off.push(doorUse(s, O[k], { id: 'dam door ' + k, r: 1.05, locked: no }));
  }
  return away;
}
// ---------------------------------------------------------------- where the bell is
/** two arms of steel and one long note. n: 0 is the shortest fork */
function strikeFork(n: number, p: THREE.Vector3) {
  if (!A.c) return;
  const t = A.c.currentTime + 0.01,
    f = hz([84, 79, 76, 72, 69, 0, 57][n]),
    d = A.node({ p, v: 0.5, rev: 0.7 } as any);
  A.osc(d, t, f, 3.4, 0.2, { a: 0.004 });
  A.osc(d, t, f * 6.27, 0.35, 0.035, { a: 0.002 });
}
/** The tunnel and the ring. Vale is nearly always at his desk, so nobody gets to touch that */
export function shaftLife(s: Dir) {
  const O = s.w.obj,
    { add, off: away } = touch(s),
    say = (l: Record<string, (string | [string, any])[]>) => remarks(s, l);
  add(
    V(1.15, 1.5, -20.6),
    'Read the first plate',
    () =>
      inspect(
        s,
        V(1.2, 1.42, -20.6),
        mine({
          wren: [
            ['wren', 'Nineteen fifty-one. Nine minutes and twelve seconds.'],
            ['wren', 'That was *Monday*.'],
          ],
          june: [['june', "Nine minutes. Then eight. Then... it's getting *faster*."]],
          dez: [['dez', 'Nine minutes down to one second. Somebody has been *practicing*.']],
          '*': [['*', 'One for every year.']],
        }),
        { d: 1.0, h: 0.03, ang: 0.25, fov: 40 },
      ),
    { id: 'shaft plates', r: 1.15 },
  );
  add(
    V(-1.15, 1.5, -10.25),
    'Look at the empty place',
    () =>
      inspect(
        s,
        V(-1.2, 1.5, -10.25),
        mine({
          wren: [['wren', 'He has put the screws in already.']],
          june: [['june', '1986. In *pencil*.']],
          dez: [['dez', 'He wrote it in *pencil*. So he can still be wrong.']],
          '*': [['*', 'There is one more place on the wall.']],
        }),
        { d: 0.8, h: 0.02, ang: 0.2, fov: 40 },
      ),
    { id: 'shaft next', r: 1.1 },
  );
  {
    const talk = say({
      wren: ['Slippers. Six places, and they are all the same *size*.'],
      june: ["They're all the same size. It's only ever *him*."],
      dez: ['Felt soles only. We are *so* loud.'],
      '*': ['They are all the same size.'],
    });
    add(O.slippers, 'Look at the slippers', talk, { id: 'shaft slippers', r: 1.15 });
    const board = say({
      wren: ['Three days. It has a very good *memory*.'],
      june: ['Three days since it answered. That was *Monday*.'],
      dez: ['Before that, 358. He runs a *streak*.'],
      '*': ['Three days.'],
    });
    add(O.answer, 'Read the board', board, { id: 'shaft board', r: 1.1 });
  }
  {
    let n = 0;
    const talk = say({
      wren: ['One is missing. I can hear *which* one.', 'He keeps them in order. Everybody ought to.'],
      june: ["There's one gone. Bet you it's in his *pocket*."],
      dez: ['Okay, that one I felt in my *teeth*.'],
      '*': ['One of them is missing.'],
    });
    add(
      O.forks,
      'Strike a tuning fork',
      async () => {
        const k = [0, 1, 2, 3, 4, 6][n++ % 6];
        strikeFork(k, O.forks);
        await s.wait(k === 6 ? 1.6 : 1.1);
        if (n === 5 || n === 6) await talk();
      },
      { id: 'shaft forks', r: 1.2 },
    );
  }
  {
    const talk = say({
      wren: ['He counts in fives. So do I.', '"And?" What a sad thing to write on a sum.'],
      june: ['Thirty-five. And then it says "and?"'],
      dez: ['It is thirty-five little lines and a question mark. I hate it.'],
      '*': ['Thirty-five.'],
    });
    add(O.count, 'Look at the paper', talk, { id: 'shaft count', r: 1.15 });
    const ring = say({
      dez: ['A life ring. For *that*.'],
      june: ['Oh good. A *life* ring.'],
      wren: ['It is a ring for throwing at people. It is quite *kind*.'],
      '*': ['In case somebody falls in.'],
    });
    add(O.buoy, 'Look at the life ring', ring, { id: 'shaft buoy', r: 1.4 });
  }
  add(
    V(-1.4, 1.4, -4.5),
    'Read what it says on the bell',
    async () => {
      await s.cut(async () => {
        s.shot({ from: [-1.7, 1.55, -5.6], to: [-1.4, 1.6, -5.1], look: [-0.4, 2.6, 0], fov: 34, dur: 7 });
        await s.wait(0.6);
        for (const [i, t] of mine({
          wren: [['wren', 'It says, "I ask." Well. That is *polite*, at least.']],
          june: [['june', '"I ask. 1951." Okay. Nobody asked *you*.']],
          dez: [['dez', '"I ask"? You can write *anything* on a bell and they picked that?']],
          '*': [['*', '"I ask. 1951."']],
        }))
          await s.say(i, t);
      });
    },
    { id: 'shaft bell', r: 1.3 },
  );
  return away;
}
