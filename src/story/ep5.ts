import { E } from '../core/engine';
import { A } from '../core/audio';
import { ui } from '../ui/ui';
import { V, PI, lerp, clamp } from '../core/util';
import type { Episode, P3, Said } from './director';
import type { Actor } from '../actors/actor';
import { LOCALS, VOICE } from '../actors/cast';
import { chainProp, gateProp, Hand, hand, lowChain, oneAtATime, type HandO } from '../play/chase';
import { deck } from '../play/deck';
import { Truck } from '../actors/truck';
import { dam } from '../levels/dam';
import { chat, glide, inspect, lampAt, near, tag, twin, wave, when } from './kit';
import { Hum, Wires } from './mini';
import { rounds, sayWhen, Watcher, type WatcherO } from './stealth';
/* two sailors. Their own faces and voices come with the townsfolk */
VOICE.ochoa ??= { n: 'Pete Ochoa', c: '#a8c0a0', p: 0.78 };
VOICE.krug ??= { n: 'Lyle Krug', c: '#c0b8e0', p: 0.73 };
/** June has Wren by the hand, in 5.2 and 5.3 */
const HAND: HandO = {
  label: "Take Wren's hand",
  say: {
    take: [['june', "I've got you.", { e: 'scared' }]],
    alone: [
      ['wren', 'One. Two. Three...', { whisper: true, e: 'scared' }],
      ['wren', 'June?', { e: 'scared' }],
      ['wren', 'One. Two...', { whisper: true, e: 'scared' }],
    ],
    pull: [
      ['wren', 'Not so *fast!*', { e: 'scared' }],
      ['wren', 'June, wait!', { e: 'scared' }],
      ['wren', 'You are *pulling!*', { e: 'scared' }],
    ],
    slip: [['wren', 'June!', { e: 'scared' }]],
  },
};
/** f, every so many seconds */
const every = (sec: number, f: () => void) => {
  let t = sec * 0.6;
  return (dt: number) => {
    if ((t += dt) > sec) {
      t = 0;
      f();
    }
  };
};
export const EP5: Episode = {
  n: 5,
  title: 'Deep Bell',
  date: 'Thursday night, 23 October 1986',
  blurb: 'The Navy built a dam to hide a bell. Somebody has been paying for it ever since.',
  scenes: [
    {
      id: 'key-card',
      who: 'Dez',
      name: 'Key card',
      run: async (s) => {
        const w = await s.level(() => dam('inside')),
          O = w.obj,
          P = E.player;
        const dez = s.actor('dez', 'entry'),
          D = (t: string, o: any = {}) => s.say('dez', t, { whisper: true, ...o });
        A.music('dread', 2);
        let pete!: Watcher,
          lyle!: Watcher,
          dark = false;
        /* all the Navy there is on a Thursday night: two people who are paid to be bored, and who both like Dez's father */
        const sailor = (id: string, at: P3, yaw: number, o: WatcherO = {}) => {
          const a = s.actor(id, at, yaw, (LOCALS[id] ??= twin('guard', id === 'krug' ? 44 : 20)));
          a.hold('torch', 'R', 'torch');
          return new Watcher(s, a, {
            range: 9,
            light: true,
            kind: true,
            ...o,
            lines: {
              curious: ['Hello?', 'Somebody there?', id === 'krug' ? 'Pete, is that you?' : 'Lyle, is that you?'],
              look: ["I'm going to go and look.", "It'll be a pipe."],
              come: ['Hey! *Hey!*'],
              back: ['...Pipes.', 'Nothing. I hate that.'],
              found: [
                "Hey! ...You're Marcus's kid. Out. I never saw you.",
                'Does your dad know you are here? Go *home*, kid.',
                "Kid. No. I'd have to fill in a form.",
              ],
              ...o.lines,
            },
          });
        };
        const TALK: Said[][] = [
          [
            ['krug', 'What are we guarding?'],
            ['ochoa', 'Water.'],
          ],
          [
            ['ochoa', 'What does the old man *do* down there?'],
            ['krug', 'Takes a clipboard down. Brings a clipboard up.'],
          ],
          [
            ['krug', "My mom thinks I'm on a ship."],
            ['ochoa', 'What did you tell her?'],
            ['krug', "That it's very steady."],
          ],
          [
            ['ochoa', "It's ninety degrees at home."],
            ['krug', "Don't."],
          ],
          [
            ['krug', 'You owe me four dollars.'],
            ['ochoa', 'Three.'],
            ['krug', 'It was three on *Tuesday*.'],
          ],
          [
            ['ochoa', 'Does it hum louder on Thursdays?'],
            ['krug', "It's a dam. It hums."],
          ],
        ];
        let talk = 0,
          walk!: ReturnType<typeof rounds>;
        await s.steps(
          (from, n) => {
            const late = from === 'office' || from === 'lift',
              swap = n % 2 === 1;
            /* they meet in the middle and talk across it, they walk apart, they yawn, they come back. After a failed try they have changed sides */
            const near = [s.pt('pB'), s.pt('pD')],
              /* there is nowhere to hide at the entry, so nobody walks that far while you are still there */
              far = [from === 'locker' ? V(-10, 0, 0) : s.pt('pA'), s.pt('pC')],
              first = from === 'locker' && !n;
            /* the one in the east goes for coffee now and then */
            if (swap) far[1] = s.pt('stores');
            const [west, east] = swap ? ['krug', 'ochoa'] : ['ochoa', 'krug'];
            /* the first time they are still on their way to each other, with their backs to you */
            const A1 = sailor(west, first ? [-9, 0, 0] : near[0], PI / 2),
              B1 = sailor(east, first ? 'pC' : near[1], -PI / 2);
            [pete, lyle] = swap ? [B1, A1] : [A1, B1];
            if (s.easy) {
              /* somebody has to get the phone, and it is a long call */
              B1.asleep = true;
              (B1.a as Actor).put(s.pt('stores').x, 0, s.pt('stores').z, PI);
              s.hook(
                every(
                  6,
                  () =>
                    !E.cine &&
                    s.bark(
                      east,
                      ["No, ma'am. This is the dam.", 'No, we have not got pizza.', "It is *all* water, ma'am.", 'I can hold.'][talk++ % 4],
                      { pri: 0 },
                    ),
                ),
              );
              sayWhen(s, 'dez', [A1]);
            }
            walk = rounds(s, A1, B1, {
              a: [far[0], near[0]],
              b: [far[1], near[1]],
              v: 1.15,
              wait: 3,
              end: s.easy ? undefined : ['ochoa', 'Okay. Once around.'],
              talk: s.easy ? [[]] : TALK.slice(talk % TALK.length).concat(TALK),
              on: (what) => what === 'talk' && talk++,
            });
            if (n > 3) A1.asleep = B1.asleep = true;
            if (late || dark) lightsOut();
            if (n) {
              s.play(dez);
              P.crouch = true;
              s.stealth = true;
              A.music('dread', 2);
            }
          },
          [
            {
              id: 'locker',
              tip: [
                ['dez', 'They talk, I walk. They stop, I *stop*.', { whisper: true }],
                ['june', 'Can you get behind something?', { radio: true, whisper: true }],
              ],
              at: 'entry',
              run: async (n) => {
                if (!n) {
                  await s.cut(async () => {
                    s.shot({ from: [-10.5, 2.2, -0.75], to: [-12.2, 2.0, -0.6], look: [-20, 1.2, 0], fov: 38, dur: 9, dof: 0.2 });
                    await s.fadeIn(1.2);
                    await s.title(EP5);
                    A.sfx('door', { v: 0.4 });
                    s.close(dez, { ang: 0.4, d: 1, dur: 14 });
                    await D('Okay. Chief Virtanen is at the front desk with a clipboard, asking them about *parking*. That gives us twenty minutes.');
                    await s.say('june', "We're at the loading door. It's locked.", { radio: true, whisper: true });
                    await D("The elevator's locked too. Everything's locked. It's all on Dad's card.");
                    await s.say('june', 'Is he going to be mad?', { radio: true, whisper: true });
                    await D('He moved us seven hundred miles for this job, June.', { sad: true });
                    await D("...He's going to be *so* mad.", { after: 0.3 });
                  });
                  s.play(dez);
                  s.pov('dez', 'Twelve. Knows where every one of these wires goes.');
                  P.crouch = true;
                  s.stealth = true;
                  ui.hint(
                    [
                      ['crouch', 'Keep low'],
                      ['use', 'Hide'],
                    ],
                    7,
                  );
                  /* the rule of this place, said once: you can hear when it is safe */
                  chat(
                    s,
                    [
                      ['dez', 'Two of them. When they talk, they look at each *other*.', { whisper: true }],
                      ['june', 'And when they stop?', { radio: true, whisper: true }],
                      ['dez', "Then I'm a box.", { whisper: true }],
                    ],
                    0.8,
                  );
                }
                await s.use(O.marcus.clone(), "Open Dad's locker", { goal: 'Get to the locker room', r: 1.7 });
                A.sfx('creak', { v: 0.4 });
                if (!n)
                  await inspect(
                    s,
                    O.marcus.clone(),
                    [
                      ['dez', 'Me and Mom at the lake. He keeps it next to his *lunch*.', { whisper: true, e: 'sad' }],
                      ['dez', "Sorry, Dad. I'll bring it back.", { whisper: true }],
                    ],
                    { d: 1.1, h: 0.05, ang: 0.5 },
                  );
                A.sfx('coin', { v: 0.4 });
              },
            },
            {
              id: 'breaker',
              tip: [['dez', 'Listen for the *yawn*. Nobody sees anything in a yawn.', { whisper: true }]],
              at: 'locker',
              yaw: 0,
              run: async (n) => {
                /* he goes the whole way now, past the door of the locker room */
                if (!n) walk.pts[0][0].copy(s.pt('pA'));
                dez.hold('key', 'R');
                await s.use(O.panel.clone(), 'Open the breaker panel', { goal: 'Find the breaker room', r: 1.8 });
                await s.mini(
                  new Wires({ n: 5, seed: 23, loads: ['Elevator', 'Office lock', 'Loading door'], source: 'Turbine 2', title: 'Sub-station 4' }),
                );
                dark = true;
                A.sfx('powerdown', { v: 0.7 });
                lightsOut();
              },
            },
            {
              id: 'office',
              tip: [['dez', "Vale's door. It isn't locked any more.", { whisper: true }]],
              at: 'breaker',
              yaw: 0,
              run: async (n) => {
                dez.hold('key', 'R');
                if (!n && !s.fast) {
                  /* a switch has a consequence: somebody comes to look at the box */
                  walk.on = false;
                  const spot = w.hides.filter((h) => h.p.x > -9 && h.p.x < -2 && h.p.z < -1.4).sort((a, b) => a.p.x - b.p.x)[0],
                    box = O.panel.clone().setY(0);
                  s.bark('dez', "And that's the corridor lights. That one was *free*.", { whisper: true, e: 'smirk' });
                  s.goal("Hide. He'll come to look");
                  s.bg(
                    (async () => {
                      await s.wait(2.6);
                      await s.lines(['krug', 'Did you sit on something?'], ['ochoa', "I'll go look at the box."]);
                      pete.lines.back = ['...Looks like a box.'];
                      /* from wherever he was it takes him about eight seconds: long enough to hide, and not to wonder */
                      const a = pete.a as Actor;
                      if (Math.abs(a.pos.x - box.x) > 9 && P.pos.z < -1.4) a.put(5.5, 0, 0, -PI / 2);
                      pete.hear(box, true);
                    })(),
                  );
                  const me = () => P.pos.x > -1.6 || P.pos.x < -9.4 || P.pos.z > -1;
                  let came = false,
                    late = 0;
                  s.hook((dt) => {
                    /* whatever has kept him: he said he would look at the box, and he does */
                    if (came || E.cine || s.failT || pete.mood !== 'calm') return void (late = 0);
                    if ((late += dt) > 9) {
                      late = 0;
                      pete.hear(box, true);
                    }
                  });
                  await s.until(
                    () => {
                      const q = pete.a.pos;
                      came ||= Math.hypot(q.x - box.x, q.z - box.z) < 2.6;
                      /* he has been and gone, or you were quicker than he was */
                      return (came && pete.mood !== 'look' && pete.mood !== 'come') || (me() && pete.mood !== 'come');
                    },
                    { k: 'reach', p: () => spot?.p || P.pos, r: 0.6 },
                  );
                  walk.on = true;
                }
                await s.use(O.ledger.clone(), 'Read the ledger', { goal: "Search Dr. Vale's office", r: 1.9 });
                await s.doc({
                  kind: 'typed',
                  title: 'Naval Acoustic Station. Annual reconciliation',
                  sign: 'C. Vale',
                  body: [
                    '**1951** Calloway, W. Calloway, E. *Not on truck.*',
                    '**1952** Surveyor. Walked in unassisted.',
                    '**1958** Trapper. Assisted.',
                    '**1963** Hitchhiker. No name given. Assisted.',
                    '**1971** Motorist. Assisted.',
                    '**1984** *No suitable candidate found in time.* It chose for itself. Maki, L. Nurse. Two children.',
                    '**1985** Camper. Assisted.',
                    '**1986** Maki, T. Aged nine. *This is not my doing. I do not understand this one.*',
                    'Balance carried forward: thirty-six.',
                  ],
                });
                await s.cut(async () => {
                  dez.put(5.6, 0, -3.7, -2.2);
                  s.close(dez, { ang: 0.4, d: 0.95, dur: 13, push: 0.3 });
                  dez.expr('scared');
                  await s.wait(0.8);
                  await D('*Assisted*.', { after: 0.8 });
                  await D(
                    "June. He's been *picking* them. Every October he picks somebody nobody's going to look for, and he walks them down the road.",
                  );
                  await s.say('june', 'What about Mom?', { radio: true, whisper: true, after: 0.8 });
                  dez.expr('sad');
                  await D('...That year he was late.', { sad: true, after: 0.8 });
                });
              },
            },
            {
              id: 'lift',
              tip: [['june', 'Put my deck down, far away from the *elevator*. Then walk.', { radio: true, whisper: true }]],
              at: 'office',
              yaw: 0,
              run: async (n) => {
                dez.expr('worried');
                dez.hold('key', 'R');
                /* June has lent him her deck. It is the first time anybody but June has carried it */
                const SAY: Record<string, Said[][]> = {
                  bark: [
                    [
                      ['krug', "That's a dog."],
                      ['ochoa', "We don't *have* a dog."],
                      ['krug', "Somebody's got a dog, Pete."],
                    ],
                  ],
                  loon: [
                    [
                      ['krug', 'Was that a *loon*?'],
                      ['ochoa', "We're inside a dam, Lyle."],
                      ['krug', 'I know where we are.'],
                    ],
                  ],
                };
                for (const W of [pete, lyle]) W.lines.heard = [];
                let heard = 0;
                deck(s, ['bark', 'loon'], {
                  reach: 24,
                  hint: false,
                  on: (what, c) => {
                    if ((what !== 'run' && what !== 'play') || heard++) return;
                    pete.lines.there = ['Here, boy. ...Is it *in* the wall?'];
                    chat(s, SAY[c.id][0], 0.9);
                  },
                });
                if (!n)
                  chat(
                    s,
                    [
                      ['june', "Have you still got my deck? Don't *scratch* it.", { radio: true, whisper: true }],
                      ['dez', "I'm going to leave it on a floor, June.", { whisper: true, e: 'smirk' }],
                      ['june', '...Which floor?', { radio: true, whisper: true }],
                    ],
                    1.2,
                  );
                s.bg(
                  s.wait(n ? 1 : 7).then(() =>
                    ui.hint(
                      [
                        ['act', 'Hold: put the deck down and walk away'],
                        ['use', 'Hide'],
                      ],
                      14,
                    ),
                  ),
                );
                await s.use(O.lift.clone(), 'Swipe the card', { goal: 'Get to the elevator', r: 1.9 });
                A.sfx('bleep', { v: 0.7 });
                A.sfx('powerup', { v: 0.5 });
              },
              end: () => {},
            },
          ],
          {
            say: [
              ['dez', "Okay. They've changed sides. Fine.", { whisper: true }],
              [
                ['june', 'What happened?', { radio: true, whisper: true }],
                ['dez', 'He asked how my *mom* is.', { whisper: true }],
              ],
              ['dez', 'Talk. Then walk. Then yawn. Got it.', { whisper: true }],
            ],
            friend: {
              who: 'june',
              radio: true,
              ask: "There's a number for the front desk on this door. Want me to call it?",
              yes: 'Call it',
              no: 'Not yet',
              then: ['june', "It's ringing. One of them has to get it.", { radio: true, whisper: true }],
            },
            past: ['june', "I'll just keep calling them. *Walk*, Dez.", { radio: true, whisper: true }],
          },
        );
        s.stealth = false;
        await s.fadeOut(0.9);
        function lightsOut() {
          s.lights('cor', false);
          O.d3.open?.(1.3);
        }
      },
    },
    {
      id: 'man-with-the-clipboard',
      who: 'Wren',
      name: 'The man with the clipboard',
      run: async (s) => {
        const w = await s.level(() => dam('shaft'));
        const wren = s.actor('wren', 'tunnel', 0),
          june = s.actor('june', [-0.9, -14.9], 0),
          dez = s.actor('dez', [0.9, -15.3], 0),
          vale = s.actor('vale', 'console', -PI / 2);
        const W = (t: string, o: any = {}) => s.say('wren', t, o),
          Vv = (t: string, o: any = {}) => s.say('vale', t, o);
        A.music('deep', 3);
        vale.do('type');
        await s.cut(async () => {
          s.shot({ from: [-7.2, 5.6, -5.4], to: [-6.2, 5.0, -6.0], look: [1, 0.8, 0.5], fov: 46, dur: 9, dof: 0.1 });
          await s.fadeIn(1.6);
          await s.wait(2.2);
          s.shot({ from: [0.4, 1.4, -10.2], to: [0.3, 1.38, -10.8], look: [0, 1.15, -15], fov: 36, dur: 7 });
          for (const [a, z] of [
            [wren, -11.6],
            [june, -12.4],
            [dez, -12.9],
          ] as any)
            s.bg(s.walk(a, [a.pos.x, z], 1, false));
          await s.say('dez', "That's not a bell. That's a *building*.", { whisper: true });
          s.close(wren, { ang: 0.35, d: 0.95, dur: 6 });
          wren.expr('surprised');
          await W("It's ours.", { whisper: true, after: 0.6 });
          await W("It's the same *note* as ours.", { whisper: true, after: 0.3 });
        });
        s.play(wren);
        tag(june, wren, 1.7, 0.6);
        tag(dez, wren, 2.2, -0.6);
        s.pov('wren', 'Twelve. Has been for some time.');
        await s.go('Walk out onto the ring', [-3.6, -5.6], 2.4);
        await s.cut(async () => {
          for (const a of [june, dez]) a.follow = null;
          wren.put(-5.0, 0, -3.0, -0.6);
          june.put(-3.9, 0, -4.4, -0.5);
          dez.put(-3.0, 0, -5.4, -0.5);
          vale.put(-6.8, 0, -0.1, -PI / 2);
          vale.an.play?.('');
          s.shot({ from: [-2.6, 1.6, -3.4], to: [-2.9, 1.55, -3.1], look: [-6.4, 1.35, -1.2], fov: 38, dur: 6 });
          await W("You're the man with the clipboard.", { to: vale, after: 0.5 });
          vale.face(wren);
          s.close(vale, { ang: 0.35, d: 1.05, dur: 9, push: 0.25 });
          vale.expr('surprised');
          await s.wait(1.4);
          await Vv('...You were under the blanket.', { to: wren, whisper: true, after: 0.6 });
          await Vv('She said you were *under the blanket*.', { whisper: true, sad: true, after: 0.6 });
          s.close(wren, { ang: -0.35, d: 0.95, dur: 6 });
          await W("I wasn't.", { to: vale, after: 0.6 });
          s.two(vale, wren, { side: 1, dur: 12 });
          await Vv('We put a bell in the deepest water we could make. Ring it, and listen to what comes back. Submarines, we thought.', {
            to: wren,
            e: 'neutral',
          });
          await Vv('The first night, something rang *back*.', { after: 0.5 });
          s.close(vale, { ang: 0.3, d: 1, dur: 16, push: 0.25 });
          await Vv(
            'It came up the road every night that week. Every night a porch light, a little nearer to the new town. Six hundred people, Miss Calloway.',
          );
          await Vv('And then in October a man walked down to it, and it stopped. For a *year*.', { after: 0.6 });
          await Vv('So I did the sum.', { sad: true, after: 0.8 });
          june.expr('angry');
          s.close(june, { ang: -0.35, d: 0.95, dur: 7 });
          await s.say('june', "You did the *sum*. That's my *mom*.", { to: vale, e: 'angry' });
          s.close(vale, { ang: 0.3, d: 0.95, dur: 8 });
          vale.expr('sad');
          await Vv('Thirty-three years I got it right. That year I had the flu.', { to: june, sad: true, after: 1 });
          s.close(wren, { ang: -0.3, d: 0.92, dur: 7 });
          await W('Can it hear us from here? The bell?', { to: vale });
          await Vv('It is the only thing in the world that can.', { to: wren });
          await W('Then be *quiet*, please.', { after: 0.3, e: 'neutral' });
        });
        s.play(wren);
        await s.go('Go to the edge of the ring', 'edge', 1.5);
        s.goal('Hum to the bell');
        wren.face(w.obj.bell.position.clone());
        await s.mini(new Hum({ need: 6, hard: 0.9 }));
        w.obj.bellK = 1;
        A.sfx('deepbell', { v: 0.8, rev: 1 });
        wave(w, V(0, 0.1, 0), '#8fe0d4', 9, 2.4);
        const keep = s.hook(() => {
          w.obj.bellK = Math.max(w.obj.bellK, 0.8);
        });
        await s.cut(async () => {
          s.shot({ from: [-4.2, 1.5, -6.0], to: [-3.7, 1.5, -6.4], look: [0, 2.0, 0], fov: 40, dur: 8 });
          await s.wait(2);
          A.sfx('handbell', { v: 0.35, rev: 1 });
          await s.wait(1.6);
          s.close(wren, { ang: 0.35, d: 0.95, dur: 7 });
          wren.expr('happy');
          await W("That's my *school* bell!", { after: 0.3 });
          await s.say('toby', '...thirty-four, thirty-five, thirty-*four*. No. Hang on. I lost count. *One*...', {
            radio: true,
            name: 'The deep bell',
          });
          s.close(june, { ang: -0.35, d: 0.95, dur: 8 });
          june.expr('happy');
          await s.say('june', 'He never loses count.', { sad: true, after: 0.5 });
          await s.say('dez', "He's making it start *over*.", { e: 'smirk' });
          keep();
          s.close(vale, { ang: 0.3, d: 1.0, dur: 9, push: 0.2 });
          vale.expr('worried');
          await Vv('Nobody has ever lasted three *days*.', { whisper: true, after: 1 });
          await s.fadeOut(1);
        });
      },
    },
    {
      id: 'the-sum',
      who: 'June',
      name: 'The sum',
      run: async (s) => {
        const w = await s.level(() => dam('shaft'));
        const june = s.actor('june', [-3.4, -5.6], -0.5),
          wren = s.actor('wren', [-4.3, -5.1], 0.6),
          dez = s.actor('dez', [-1.2, -8.4], 0),
          vale = s.actor('vale', [-5.6, -3.6], 2.2);
        const J = (t: string, o: any = {}) => s.say('june', t, o),
          W = (t: string, o: any = {}) => s.say('wren', t, o),
          Vv = (t: string, o: any = {}) => s.say('vale', t, o);
        A.music('dread', 3);
        await s.cut(async () => {
          s.close(vale, { ang: 0.35, d: 1.05, dur: 16, push: 0.3 });
          await s.fadeIn(1);
          await Vv('It took your brother because she got out. It is not cruel, Miss Maki. It is only *exact*.', { to: june });
          await Vv('Thirty-six. Put her back, and it has one too many. It cannot *stand* a wrong number.', { after: 0.4 });
          s.close(june, { ang: -0.4, d: 1, dur: 5 });
          await J('Put her back.', { to: vale, after: 0.6 });
          s.close(vale, { ang: 0.3, d: 0.98, dur: 8 });
          await Vv('She was never on the truck. She has been dead for thirty-five years. He is *nine*.', { to: june, after: 0.9 });
          s.close(wren, { ang: 0.3, d: 0.95, dur: 8 });
          wren.expr('sad');
          await s.wait(1);
          await W("It's all right. It's quite a good sum.", { to: june, sad: true, after: 0.8 });
          s.close(june, { ang: -0.3, d: 0.9, dur: 5 });
          june.expr('scared');
          await s.wait(1.4);
        });
        s.play(june);
        s.pov('june', 'Twelve.');
        E.player.canRun = false;
        E.player.canCrouch = false;
        E.player.slow = 0.42;
        tag(wren, june, 0.7, 0.5);
        june.expr('sad');
        wren.lookAt(null);
        s.goal('Walk her to the edge');
        chat(
          s,
          [
            ['wren', "You needn't hold so tight.", { whisper: true, sad: true }],
            ['wren', "He'll be cold. When he comes up. You should have a blanket.", { whisper: true, sad: true }],
            ['wren', 'He can have the fourth one.', { whisper: true, sad: true }],
          ],
          1,
        );
        await s.go('Walk her to the edge', 'edge', 0.9);
        await s.talkDone(16);
        await s.cut(async () => {
          const e = s.pt('edge');
          june.put(e.x - 0.3, 0, e.z - 0.1, 0.5);
          wren.follow = null;
          wren.put(e.x + 0.45, 0, e.z + 0.05, 0.3);
          s.shot({ from: [0.6, 0.5, -3.2], to: [0.2, 0.7, -3.4], look: [-2.1, 1.0, -5.2], fov: 38, dur: 8 });
          await s.wait(1.8);
          wren.face(june);
          s.two(june, wren, { side: -1, dur: 7 });
          await W('You can let go now.', { to: june, whisper: true, after: 0.8 });
        });
        await s.use(
          s
            .pt('edge')
            .clone()
            .add(V(0.2, 0.95, 0)),
          "Don't let go",
          { goal: '', r: 3, hold: 1.4, g: 'hold' },
        );
        june.do('hold');
        await s.cut(async () => {
          A.music('hope', 2);
          s.close(june, { ang: -0.35, d: 0.95, dur: 12, push: 0.25 });
          june.expr('angry');
          await s.wait(0.5);
          await J('No.', { to: vale, after: 0.5 });
          await J("No. You don't get to do it like that. I sent *one* person off on their own this week.", { to: vale, e: 'angry' });
          await J("I'm not doing it *twice*.", { to: wren, sad: true, after: 0.8 });
          s.close(wren, { ang: 0.3, d: 0.92, dur: 5 });
          wren.expr('surprised');
          await s.wait(1.4);
          s.close(vale, { ang: 0.3, d: 1, dur: 9 });
          vale.expr('sad');
          await Vv('Then I am so sorry.', { to: june, after: 0.7 });
          vale.face(PI * 1.5);
          A.music(null, 0.5);
          vale.do('reach');
          A.sfx('switch', { v: 1 });
          await s.wait(0.4);
          const sr = s.loop('siren', { v: 0.4 });
          s.bg(s.wait(7).then(() => sr.stop(2.5)));
          s.lights('ring', false);
          await s.say('dez', 'What did he do? What did he just *do?*', { e: 'scared' });
          await Vv('It will be here directly.', { whisper: true });
          const ram = w.obj.ram,
            rx = ram.position.x;
          s.shot({ from: [2.2, 1.6, -6.4], to: [2.0, 1.55, -6.2], look: [1.4, 1.6, 0], fov: 50, dur: 6 });
          await glide(s, 0.7, (k) => {
            ram.position.x = rx + 0.6 * k;
          });
          A.sfx('whoosh', { v: 0.8 });
          await glide(s, 0.22, (k) => {
            ram.position.x = rx + 0.6 - 3.1 * k;
          });
          w.obj.bellK = 1;
          A.sfx('deepbell', { v: 1.2, r: 0.8, rev: 1 });
          A.sfx('boom', { v: 1 });
          E.shake = 1.6;
          wave(w, V(0, 0.2, 0), '#ffe0a0', 12, 1.6);
          wave(w, V(0, 1.6, 0), '#ffe0a0', 12, 1.9);
          for (const a of [june, wren, dez]) {
            a.do('cover');
            a.expr('scared');
          }
          await s.wait(1.8);
          const g = lampAt(w, [0.6, -5, 0.8], '#ffb060', 0, 14, 0, 4);
          s.shot({ from: [-3.4, 2.6, -5.6], to: [-2.9, 2.3, -5.1], look: [0.4, -2.5, 0.6], fov: 48, dur: 5 });
          s.bg(
            glide(s, 4, (k) => {
              g.i = 90 * k;
              g.to(V(0.6, lerp(-6, -0.8, k), 0.8));
            }),
          );
          A.sfx('rumble', { v: 1 });
          await s.wait(2.6);
          await W("Oh, it's *cross*.", { whisper: true, e: 'scared' });
          await J('RUN!', { g: 'yell', after: 0 });
        });
        /* the first time June has Wren by the hand: twenty yards of it, to learn what it is like. In 5.3 it is seventy */
        await s.steps(() => {
          const L = s.hunter({ at: [0.6, 3.4], yaw: PI, state: 'hunt' });
          L.pos.y = 0;
          E.player.canRun = true;
          E.player.canCrouch = true;
          E.player.slow = 1;
          A.music('chase', 0.3);
          june.put(-1.6, 0, -6.2, PI);
          s.play(june);
          E.player.cy = PI;
          june.expr('scared');
          wren.follow = dez.follow = null;
          wren.put(-2.9, 0, -5.9, 1.2);
          wren.expr('scared');
          dez.put(0.2, 0, -8.6, PI);
          s.bg(dez.walk([V(0.2, 0, -10.4), V(-0.4, 0, -21.2)], 4.6));
          w.obj.door.open(1.4);
        }, [
          {
            id: 'hand',
            tip: [['wren', 'June. Your *hand*.', { e: 'worried' }]],
            at: [-1.6, 0, -6.2],
            yaw: PI,
            run: async (n) => {
              const h = hand(s, june, wren, HAND);
              if (!n) {
                ui.hint(
                  [
                    ['use', 'Hold on to her'],
                    ['run', 'Run'],
                  ],
                  6,
                );
                when(
                  s,
                  () => june.pos.z < -11,
                  () => s.bark('dez', 'Come on. Come *on!*', { g: 'wave', e: 'scared' }),
                );
              }
              await h.go('Get out of the shaft', 'door', 1.9);
              h.off();
            },
            end: () => {},
            say: [
              ['june', "She can't run like I can.", { whisper: true }],
              ['wren', "I'm only slow. I'm not *stopping*.", { e: 'worried' }],
            ],
          },
        ]);
        w.obj.door.close();
        A.sfx('slam', { v: 1 });
        s.lamp?.show(false);
        await s.fadeOut(0.3);
      },
    },
    {
      id: 'seventy-yards',
      who: 'June',
      name: 'Seventy yards',
      run: async (s) => {
        const w = await s.level(() => dam('gate')),
          june = s.actor('june', 'start', PI / 2),
          wren = s.actor('wren', [-25.2, 0.9], PI / 2),
          dez = s.actor('dez', [-24.6, -0.8], PI / 2),
          J = (t: string, o: any = {}) => s.say('june', t, o),
          /* a chain somebody has put across the road for the night, and a gate that has stuck since the summer */
          CH = -7,
          GX = 16.6,
          GZ = 0.7;
        chainProp(w, [CH, 0, -3.9], [CH, 0, 3.9], { sign: 'Closed', sub: 'Mind the chain' });
        gateProp(w, [GX, 0, GZ], PI / 2, { l: 4.2 - GZ - 0.31, r: 4.2 + GZ - 0.31 });
        A.music('chase', 0.5);
        s.play(june);
        june.expr('scared');
        s.hunter({ at: [-32, 0], yaw: PI / 2, state: 'hunt' }).show(false);
        await s.cut(
          async () => {
            const L = s.lamp!;
            s.shot({ from: [-22.4, 1.2, 1.7], to: [-21.6, 1.25, 1.9], look: [-28.4, 1.3, -0.2], fov: 46, dur: 4, dof: 0 });
            await s.fadeIn(0.3);
            await s.say('dez', "Gate! There's a gate at the far end!", { g: 'point' });
            L.show(true);
            L.pos.set(-30.2, 0, 0.4);
            A.sfx('crash', { v: 1 });
            E.shake = 1.2;
            s.shot({ from: [-25.6, 1.1, 1.9], to: [-25.2, 1.1, 2.0], look: [-31, 2.4, 0.2], fov: 52, dur: 2.4, dof: 0 });
            await s.wait(1.5);
          },
          { skip: false },
        );
        const cl = [...w.lights].filter((l: any) => l.tag === 'crest');
        let h!: Hand,
          chain: ReturnType<typeof lowChain> | null = null,
          gap!: ReturnType<typeof oneAtATime>;
        /* her own act: seventy yards with somebody whose legs are shorter. One hand holds on, and nobody gets there alone */
        await s.steps(
          (from) => {
            const half = from === 'gate',
              x = half ? -5.2 : -22.6,
              L = s.hunter({ at: [half ? -13 : -28.5, 0, 0.3], yaw: PI / 2, state: 'hunt' });
            L.open = 1;
            for (const l of cl) l.on = l.p.x > L.pos.x + 5;
            s.hook(() => {
              for (const l of cl)
                if (l.on && l.p.x < L.pos.x + 5) {
                  l.on = false;
                  A.sfx('pop', { p: l.p, v: 0.6 });
                }
            });
            june.put(x, 0, 0, PI / 2);
            s.play(june);
            june.expr('scared');
            wren.put(x + 1.3, 0, 0.9, -PI / 2);
            wren.expr('scared');
            dez.put(x + (half ? 9 : 1.9), 0, -0.8, PI / 2);
            s.bg(dez.walk([V(GX - 1.2, 0, GZ), V(GX + 1, 0, GZ), V(28.9, 0, -1.4)], 4.5));
            h = hand(s, june, wren, HAND);
            chain = half ? null : lowChain(s, [CH, 0, -3.9], [CH, 0, 3.9], { h, say: ['dez', 'Chain! *Duck!*', { e: 'scared' }] });
            gap = oneAtATime(s, h, [GX, 0, GZ], PI / 2, {
              first: ['june', 'You first. Go on.', { e: 'scared' }],
              there: ['wren', 'Your hand, June.', { e: 'scared' }],
            });
            A.music('chase', 0.5);
          },
          [
            {
              id: 'chain',
              tip: [['wren', 'June. Your *hand*.', { e: 'worried' }]],
              at: [-22.6, 0, 0],
              yaw: PI / 2,
              run: async (n) => {
                if (!n)
                  ui.hint(
                    [
                      ['use', 'Hold on to her'],
                      ['run', 'Run'],
                    ],
                    5,
                  );
                await h.go('Run for the gate', [-4.4, 0, 0], 2.2);
              },
            },
            {
              id: 'gate',
              tip: [['wren', 'June. Your *hand*.', { e: 'worried' }]],
              at: [-5.2, 0, 0],
              yaw: PI / 2,
              run: async () => {
                await h.go('Run for the gate', 'truckin', 3.4);
                h.off();
                chain?.off();
                gap.off();
              },
              end: () => {},
            },
          ],
          {
            say: [
              ['wren', "I can't run as you do.", { e: 'worried' }],
              ['june', "Then I'll run like *you*.", { e: 'worried' }],
              ['wren', "I've got your hand. I shan't let go.", { e: 'worried' }],
            ],
            friend: { who: 'wren', ask: 'Shall we both just run as fast as *I* can?', yes: "Yes. Let's", no: 'We nearly had it' },
            past: ['wren', "Shut your eyes. I've got hold of you.", { e: 'worried' }],
          },
        );
        const L = s.lamp!;
        L.state = 'script';
        s.stealth = false;
        await s.cut(
          async () => {
            const tr = new Truck().add(w);
            tr.put(58, w.phys.ground(58, 0.4, 3), 0.4, -PI / 2);
            tr.lights(true);
            june.put(29.0, 0, 0.2, PI / 2);
            wren.put(28.8, 0, 1.3, PI / 2);
            dez.put(28.9, 0, -1.3, PI / 2);
            L.put(8, 0.2, PI / 2, 0);
            L.show(true);
            A.sfx('gate', { v: 0.9 });
            s.shot({ from: [27.0, 1.5, 2.9], to: [27.2, 1.5, 2.7], look: [30, 1.2, 0], fov: 44, dur: 4, dof: 0 });
            june.do('pull');
            await J("It's locked. It's *locked!*");
            s.shot({ from: [30.9, 1.4, 1.1], to: [30.8, 1.5, 1.0], look: [8, 2.6, 0.2], fov: 38, fovTo: 30, dur: 5, dof: 0.2 });
            for (const a of [june, wren, dez]) a.face(-PI / 2);
            let st = 0;
            const wk = s.hook((dt) => {
              L.pos.x = Math.min(23.5, L.pos.x + dt * 2.3);
              L.speed = 2.3;
              L.look.set(29, 1.2, 0.3);
              st -= dt;
              if (st < 0) {
                st = 0.7;
                A.sfx('lampstep', { p: L.pos, v: 1.2 });
                E.shake = 0.35;
              }
            });
            L.hotT = 1;
            L.openT = 1;
            await s.wait(2.2);
            s.close(wren, { ang: 0.3, d: 0.95, dur: 3 });
            await s.say('wren', "Hold my hand. It's only bad for a minute.", { whisper: true, after: 0.2 });
            A.sfx('horn', { v: 1 });
            for (const a of [june, wren, dez]) a.lookAt(V(58, 1, 0.4));
            s.shot({ from: [27.2, 1.4, -2.7], to: [27.0, 1.5, -2.8], look: [40, 1.3, 0.4], fov: 46, dur: 3.4, dof: 0 });
            let v = 9;
            const dr = s.hook((dt) => {
              v = Math.min(19, v + dt * 9);
              tr.v = v;
              tr.root.position.x -= v * dt;
              tr.root.position.y = w.phys.ground(tr.root.position.x, 0.4, 3);
              tr.sync(dt);
              if (tr.root.position.x < 35.4 && !(tr as any).hit) {
                (tr as any).hit = 1;
                A.sfx('crash', { v: 1.2 });
                E.shake = 2;
                E.player.vel.set(0, 0, 0);
                june.put(28.2, 0, 2.5, june.yaw);
                wren.put(27.3, 0, 2.9, wren.yaw);
                dez.put(28.3, 0, -2.6, dez.yaw);
              }
              if ((tr as any).hit) {
                const q = Math.min(1, ((tr as any).q = ((tr as any).q || 0) + dt * 4));
                w.obj.gates[0].rotation.y = q * 1.75;
                w.obj.gates[1].rotation.y = -q * 1.75;
                v = Math.max(0, v - dt * 60);
              }
            });
            await s.wait(2.4);
            dr();
            w.obj.gateCol.off = true;
            tr.v = 0;
            const ray = s.actor('ray', [tr.root.position.x + 0.6, 1.7], -PI / 2);
            A.sfx('horn', { v: 0.6 });
            s.shot({ from: [24.6, 1.7, 1.8], to: [24.4, 1.75, 1.9], look: [tr.root.position.x, 1.3, 0.6], fov: 46, dur: 4, dof: 0 });
            await s.say('ray', 'GET IN THE *TRUCK!*', { g: 'yell', after: 0.2 });
            wk();
            await s.fadeOut(0.4);
            for (const a of [june, wren, dez, ray]) a.remove();
            tr.put(90, -3, 0, 0);
            const vale = s.actor('vale', [-6, 0.6], PI / 2),
              ada = s.actor('ada', [-14, 1.0], PI / 2);
            vale.hold('fork', 'R', 'torch');
            vale.an.mode = 'kneel';
            L.put(2.4, 0, -PI / 2, 0);
            L.show(true);
            L.state = 'script';
            L.look.set(-6, 1, 0.6);
            A.music('sad', 2);
            s.shot({ from: [-8.6, 1.35, 2.4], to: [-8.2, 1.3, 2.2], look: [-1.4, 1.9, 0.2], fov: 44, dur: 11, dof: 0.2 });
            await s.fadeIn(0.8);
            await s.wait(0.8);
            await s.say('vale', "Thirty-five years I've paid you.", { to: V(2.4, 3, 0), sad: true, after: 0.5 });
            await s.say('vale', 'You might at least have *said* something.', { sad: true, after: 0.7 });
            vale.do('ring');
            A.sfx('chime', { v: 1, r: 0.8, rev: 1 });
            wave(w, vale.pos, '#cfe8ff', 9);
            L.stun = 3;
            L.set('stun');
            A.sfx('lampstun', { v: 0.8 });
            await s.wait(1.8);
            L.show(false);
            A.sfx('splash', { v: 0.8 });
            await s.wait(1.4);
            ada.hold('torch', 'R', 'torch');
            s.bg(s.walk(ada, [-7.6, 0.8], 1.3, false));
            s.shot({ from: [-3.4, 1.5, 1.9], to: [-3.6, 1.48, 1.8], look: [-7, 1.3, 0.6], fov: 38, dur: 10 });
            await s.wait(2.6);
            vale.expr('sad');
            await s.say('ada', "Conrad Vale. You're going to come and sit in a small room with me.", { to: vale });
            await s.say('ada', "And I'm going to read you thirty-six *names*.", { after: 1 });
            const far = lampAt(w, [-40, 1.2, 90], '#ffb060', 0, 8, 7, 3);
            s.shot({ from: [-9, 3.4, -2.6], to: [-9, 3.8, -2.6], look: [-30, 2, 70], fov: 36, dur: 8, dof: 0 });
            await s.wait(1.4);
            s.bg(
              glide(s, 1.6, (k) => {
                (far.h.material as any).opacity = k;
              }),
            );
            A.sfx('deepbell', { v: 0.5, rev: 1 });
            await s.wait(3.2);
            await s.fadeOut(1.8);
            void clamp;
            void near;
            void when;
          },
          { skip: true },
        );
      },
    },
  ],
};
