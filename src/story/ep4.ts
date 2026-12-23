import { E } from '../core/engine';
import { A } from '../core/audio';
import { ui } from '../ui/ui';
import { V, PI, lerp } from '../core/util';
import type { Dir, Episode } from './director';
import { oldtown, still } from '../levels/oldtown';
import { archive } from '../levels/archive';
import { chat, glide, hideNow, inspect, lampAt, near, searchlight, sit, stand, tag, thing, turners, wave, when } from './kit';
import { Film, Page } from './mini';
import { runs } from './stealth';
import { shove } from '../play/chase';
import { chairs } from '../play/traps';
import { aloud, handbell } from '../play/noise';
import { mat } from '../gfx/materials';
import type { Builder } from '../gfx/builder';
/** a low bookcase of school readers, on its way from one side of a door to the other */
function bookcase(b: Builder) {
  const W = 1.24,
    H = 1.22,
    D = 0.32;
  b.use(mat('wood'), '#5e4632');
  for (const s of [1, -1]) b.box((s * W) / 2, 0, 0, 0.04, H, D);
  for (const y of [0.05, 0.43, 0.81, H - 0.03]) b.box(0, y, 0, W, 0.03, D);
  b.box(0, 0.03, D / 2 - 0.02, W, H - 0.05, 0.02);
  /* three shelves of the same four books, and a gap where somebody has borrowed one */
  const c = ['#7a3a2c', '#3c5648', '#8a7340', '#39465c'];
  for (let r = 0; r < 3; r++)
    for (let i = 0, x = -W / 2 + 0.06; x < W / 2 - 0.07; i++) {
      const w = 0.03 + 0.014 * ((i * 7 + r * 3) % 4);
      if ((i + r * 5) % 9 !== 4) {
        b.use(mat(null, { rough: 0.8 }), c[(i * 3 + r) % 4]);
        b.box(x + w / 2, 0.08 + r * 0.38, -0.02, w * 0.92, 0.23 + 0.02 * ((i + r) % 3), 0.2);
      }
      x += w;
    }
}
const PAGES: Page[] = [
  {
    date: '29 October 1951',
    head: 'Old Marrow Goes Under',
    sub: 'Gates close at midnight. 214 residents moved to higher ground.',
    body: 'The last truck left Main Street at a quarter to twelve. By morning there was a lake. The Navy, which paid for the dam, declined to say what it wanted one for.',
    pic: 'dam',
  },
  {
    date: '31 October 1951',
    head: 'Bell-Ringer and Daughter Not on Truck',
    sub: 'Elias Calloway, 41, and Wren, 12, unaccounted for.',
    body: 'A child told Navy officers that Wren Calloway was seen boarding. Her father went back down the hill to look regardless. Neither has been found.',
    hot: true,
    pic: 'face',
  },
  {
    date: '27 October 1952',
    head: 'Surveyor Missing at New Lake',
    sub: 'Boots left neatly on the road.',
    body: 'He had been measuring the waterline by lamplight. His assistant says there was no lamp.',
    hot: true,
  },
  {
    date: '25 October 1957',
    head: 'Record Pumpkin Tops 200 Pounds',
    sub: 'Mrs. Kivela credits fish heads.',
    body: 'The pumpkin will ride in the Lantern Night parade beside the mayor, who weighs rather less.',
  },
  {
    date: '26 October 1958',
    head: "Trapper's Boat Found Empty",
    sub: 'Coffee still warm, say searchers.',
    body: 'Friends say he rowed out to see about a light on the water. The lake was flat calm.',
    hot: true,
  },
  {
    date: '24 October 1961',
    head: 'Porcupines Win One',
    sub: 'First since 1957. The band plays the song twice by mistake.',
    body: 'The team bus was met at the town line by forty cars, all with their headlights on.',
  },
  {
    date: '28 October 1963',
    head: 'No Sign of Hitchhiker',
    sub: 'Last seen walking down Old County Road 9.',
    body: 'A driver says she thanked him and pointed out a house. He says there is no house there. There is no light, either.',
    hot: true,
  },
  {
    date: '27 October 1968',
    head: 'Lantern Night Turns Seventeen',
    sub: 'Two hundred lights on the water.',
    body: 'One for every neighbor who had to leave, says the committee. So they can find their way home.',
  },
  {
    date: '30 October 1971',
    head: "Visitor's Car Left Running",
    sub: 'Engine on, door open, radio playing.',
    body: 'The car was parked at the end of the lake road with its lights off, facing the water.',
    hot: true,
  },
  {
    date: '25 October 1976',
    head: 'New Girl on the Force',
    sub: "Ada Virtanen, 36, is Marrow's first woman deputy.",
    body: 'Asked why she wanted the job, Deputy Virtanen said that somebody ought to be keeping count.',
  },
  {
    date: '26 October 1984',
    head: 'Clinic Nurse Missing',
    sub: 'Linnea Maki, 34, was driving home from the night shift.',
    body: 'Her car was found on the lake road, locked and neatly parked. She leaves a husband, a daughter and a small son. Her husband says he will leave a light on.',
    hot: true,
    pic: 'house',
  },
  {
    date: '29 October 1985',
    head: "Camper's Tent Found by Shore",
    sub: 'Lamp, boots and one good sandwich.',
    body: "Chief Virtanen asks anyone who saw a light near Lund's dock to come forward. Nobody did.",
    hot: true,
  },
];
const T =
  (s: Dir) =>
  (t: string, o: any = {}) =>
    s.say('toby', t, o);
export const EP4: Episode = {
  n: 4,
  title: 'Pop. 36',
  date: 'Thursday 23 October 1986',
  blurb: 'Underneath the lake there is a town. Somebody in it is trying very hard not to sit down.',
  scenes: [
    {
      id: 'somebody-elses-house',
      who: 'Toby',
      name: "Somebody else's house",
      run: async (s) => {
        await s.attempt(async (n) => {
          const w = await s.level(() => oldtown('deep'));
          const toby = s.actor('toby', 'parlour'),
            say = T(s);
          const OUT = V(-5.6, 0, -18),
            OUT2 = V(-5.9, 0, -33);
          A.music('deep', 3);
          if (!n) {
            await s.note('Underneath', 'It might be Tuesday', 2.6);
            await s.cut(async () => {
              s.shot({ from: [14, 9, -4], to: [9, 7, -10], look: [-10, 2.5, -26], fov: 40, dur: 9, dof: 0.1 });
              await s.fadeIn(2);
              await s.title(EP4);
              {
                const h = toby.headPos();
                s.shot({
                  from: V(-10.9, h.y + 0.12, -29.6),
                  to: V(-11.15, h.y + 0.06, -29.35),
                  look: V(h.x, h.y - 0.2, h.z),
                  fov: 40,
                  dur: 9,
                  glow: 1.2,
                });
              }
              toby.expr('worried');
              toby.face(PI * 0.6);
              await say('Okay. Things I know.');
              await say('One. I knocked. That was *polite*.');
              await say("Two. This isn't next door. Three. The lake is *over* me, and I'm not wet.", { after: 0.2 });
              s.close(toby, { ang: 0.35, d: 0.95, dur: 8 });
              await say("Four. I've been standing up for about a hundred years.", { sad: true, after: 0.4 });
            });
          } else await s.fadeIn(0.8);
          s.play(toby);
          if (!n) s.pov('toby', 'Nine. Has not sat down.');
          s.hook(() => {
            if (Math.random() < 0.002) A.sfx('deepbell', { v: 0.18, rev: 1 });
          });
          /* every chair in this house wants somebody, and it is the only thing that any of them says */
          const y = toby.pos.y;
          chairs(
            s,
            w.obj.chairs || [
              { p: [-12.2, y, -23.9], yaw: 0, what: 'kitchen chair' },
              { p: [-10.2, y, -28.4], yaw: -PI / 2 - 0.3, what: 'parlour chair' },
            ],
            {
              home: ['june', "Toby. Up. You're sitting on my *tapes*.", { name: 'June, some Sunday' }],
              after: (k) =>
                s.bark('toby', ['I *hate* that chair.', 'Nope. Nope, nope, nope.', "I'm not telling June about that one."][Math.min(k, 3) - 1], {
                  e: 'scared',
                }),
            },
          );
          if (!n) {
            await s.all(
              [
                {
                  at: [-15.3, 1.0 + s.w.at('parlour').y * 0, -29.6],
                  label: 'Look at the photographs',
                  r: 2.6,
                  h: 1.4,
                  f: async () => {
                    chat(s, [
                      ['toby', "These people look nice. They all look like they're waiting for something."],
                      ['toby', "There's a mark on the wall for every year they got taller. It stops at 1951."],
                    ]);
                  },
                },
                {
                  at: 'lindkit',
                  label: 'Look in the kitchen',
                  r: 1.8,
                  h: 1.1,
                  f: async () => {
                    chat(s, [
                      ['toby', "There's a pie. It's been here since before *Dad*."],
                      ['toby', "...I'm not going to eat the pie.", { after: 0.6 }],
                      ['toby', "I'm *not* going to eat the pie.", { sad: true }],
                    ]);
                  },
                },
              ],
              () => 'Look around, quietly',
            );
            await s.talkDone(16);
            await s.wait(s.fast ? 0.1 : 0.8);
          }
          A.sfx('ring', { p: w.obj.phone, v: 0.9, r: 0.8, rev: 0.6 });
          toby.lookAt(null);
          await s.use(w.obj.phone.clone(), 'Turn the crank', { goal: 'There is a telephone in the hall', r: 1.7, g: 'reach' });
          A.sfx('crank', { v: 0.8 });
          toby.hold('phone', 'L', 'phone');
          await s.cut(async () => {
            const p = s.pt('phone');
            toby.put(p.x, p.y, p.z, PI);
            s.close(toby, { ang: -0.55, d: 1.0, dur: 22, push: 0.3 });
            const h = s.loop('carrier', { v: 0.02 });
            await s.wait(0.8);
            await s.say('vic', '...one degrees at the harbor, wind out of the north. Lantern Night is Friday...', {
              radio: true,
              name: 'The telephone',
            });
            toby.expr('happy');
            await say("That's the lady from the radio!");
            await s.say(
              'vic',
              "...if anybody's seen Toby Maki, he's nine, he's got a hockey sweater that's too big for him, and he'll talk your ear off...",
              { radio: true, name: 'The telephone' },
            );
            toby.expr('surprised');
            await say("That's *me!* Hello? HELLO! June? June, are you there?", { after: 0.6 });
            await say('I can hear you on the radio. I can hear *everybody*. I am trying not to sit down.', { sad: true, after: 0.8 });
            h.stop(0.3);
            A.sfx('switch', { v: 0.4 });
            toby.expr('worried');
            await s.wait(0.8);
            await s.say('toby', 'I can see your lights.', { radio: true, name: 'The telephone', after: 0.7 });
            toby.expr('scared');
            s.close(toby, { ang: -0.2, d: 0.85, dur: 6 });
            await s.wait(0.5);
            await say("That isn't *me* talking.", { whisper: true, after: 0.7 });
            A.sfx('lampwake', { v: 0.6, r: 0.8 });
            toby.drop('L');
            toby.an.carry = '';
            await s.wait(0.5);
          });
          const L = s.hunter({ at: [OUT.x, OUT.z], state: 'script' });
          L.show(false);
          L.target = null;
          A.music('dread', 1);
          s.bark('toby', 'Hide. Hide hide hide.', { whisper: true, e: 'scared' });
          ui.hint(
            [
              ['use', 'Hide'],
              ['crouch', 'Keep low'],
            ],
            7,
          );
          await hideNow(s, 'Get out of sight of the windows');
          await s.wait(s.fast ? 0.1 : 0.8);
          OUT.y = w.phys.ground(OUT.x, OUT.z, 1);
          OUT2.y = w.phys.ground(OUT2.x, OUT2.z, 1);
          s.goal('Stay hidden');
          await searchlight(s, L, OUT, OUT2, V(-12.5, 1.6, -27), 9.5, [0.24, 0.8]);
          L.show(false);
          s.stealth = false;
          s.goal('Get out the back');
          s.bark('toby', "It thinks I'm a *moth*.", { whisper: true, after: 0.4 });
          await s.until(() => !E.player.hidden, { k: 'free' } as any);
          w.obj.back?.open?.();
          await s.go('Get out the back', 'lindback', 1.3);
          await s.go('Get out the back', 'yardL', 1.6);
          await s.fadeOut(0.9);
        });
      },
    },
    {
      id: 'thirty-five-octobers',
      who: 'Ada',
      name: 'Thirty-five Octobers',
      run: async (s) => {
        const w = await s.level(() => archive());
        const ada = s.actor('ada', 'stairs'),
          Ad = (t: string, o: any = {}) => s.say('ada', t, o);
        A.music('invest', 3);
        await s.note('Marrow town archive', 'Thursday, ten past four', 2.6);
        await s.cut(async () => {
          s.shot({ from: [1.6, 2.3, -1.2], to: [1.9, 2.1, -0.6], look: [5.5, 1.3, 5], fov: 42, dur: 7 });
          s.bg(s.walk(ada, 'start', 1.1, false));
          await s.fadeIn(1.4);
          await s.wait(1);
          await Ad("Nobody comes down here. That's what an archive is. It's a place to put things so nobody has to *remember* them.");
        });
        s.play(ada);
        s.pov('ada', 'Forty-seven. Has been keeping count.');
        await s.all(
          [
            {
              at: w.obj.model.clone(),
              label: 'Look at the model town',
              r: 2,
              f: () =>
                inspect(
                  s,
                  w.obj.model.clone(),
                  [
                    ['ada', "Old Marrow, one inch to twenty feet. The church. The school. The Lindqvists'."],
                    ['ada', "Our house was the one with the bad gutter. Somebody's even made the *gutter*.", { e: 'sad' }],
                  ],
                  { d: 1.5, h: 0.8 },
                ),
            },
            {
              at: w.obj.map.clone(),
              label: 'Look at the map',
              r: 1.9,
              f: () =>
                inspect(
                  s,
                  w.obj.map.clone(),
                  [
                    ['ada', "Every place somebody left their boots. I've been putting the pins in since 1976."],
                    ['ada', 'They all point the same way. *Down the road*.', { e: 'worried' }],
                  ],
                  { d: 1.35, h: 0.1 },
                ),
            },
          ],
          () => 'Go over it all again',
        );
        await s.use('reader', 'Sit at the microfilm reader', { goal: 'Search the newspapers', r: 1.5, h: 1.1 });
        s.goal('Mark everyone the lake took in October');
        const hot = PAGES.filter((p) => p.hot).length;
        await s.mini(
          new Film(PAGES, (p, n) => {
            const L: Record<number, string> = {
              1: 'There you are.',
              3: "Nobody asks why it's always October.",
              5: 'One a year. *Exactly* one a year.',
            };
            if (p.date.endsWith('1951')) s.bark('ada', '"A child told Navy officers."', { sad: true });
            else if (p.date.endsWith('1984')) s.bark('ada', "Linnea. I told Ray she'd probably just *left*.", { sad: true });
            else if (L[n]) s.bark('ada', L[n]);
            s.goal(`Marked ${n} of ${hot}`);
          }),
        );
        await s.cut(async () => {
          ada.put(0.9, 0, 2.3, PI);
          s.close(ada, { ang: 0.45, d: 1.05, dur: 10, push: 0.2 });
          await Ad('Thirty-five Octobers. One a year, and *two* the first year.');
          await Ad('Thirty-six.', { after: 0.9 });
          await Ad('What was painted on that sign, Ray? What was the *number?*', { e: 'worried', after: 0.4 });
        });
        await s.use(w.obj.gate.clone(), 'Unlock the evidence cage', { goal: 'There is one more file', r: 1.8 });
        w.obj.gate && A.sfx('gate', { v: 0.7 });
        w.setLights('cage', true);
        await s.use(w.obj.cage.clone(), 'Open the 1951 box', { r: 1.9 });
        A.sfx('paper', { v: 0.7 });
        await s.doc({
          kind: 'hand',
          title: 'Statement of Ada Virtanen, age twelve',
          date: '29 October 1951',
          body: [
            'Wren is my best friend. We were the last ones to get on the trucks because we were saying goodbye to things.',
            'The Navy man asked me if everybody was on. I said yes.',
            'I said I saw Wren get in the back. I said she was *under the blanket*.',
            'Can I go now please.',
          ],
        });
        await s.cut(async () => {
          ada.put(4.75, 0, -3.6, PI);
          A.music('sad', 3);
          s.close(ada, { ang: 0.4, d: 1.0, dur: 14, push: 0.3 });
          ada.expr('sad');
          await s.wait(1.6);
          await Ad("I didn't see her.", { sad: true, after: 0.8 });
          await Ad('I was cold. I was *cold*, and I wanted to go, and he had a clipboard.', { sad: true, after: 1.2 });
          A.sfx('door', { v: 0.6, p: V(5.5, 1, 5.2) });
          await s.wait(0.6);
          ada.expr('surprised');
          A.music(null, 1);
          s.shot({ from: [4.1, 1.55, -2.7], to: [4.0, 1.55, -2.5], look: [5.4, 1.2, 5], fov: 36, dur: 5 });
          await s.wait(1.2);
          await Ad("We're closed.", { after: 0.8 });
          await s.fadeOut(0.5);
        });
      },
    },
    {
      id: 'grade-six',
      who: 'Toby',
      name: 'Grade Six',
      run: async (s) => {
        const bod: { x: number; z: number; y: number; e: number }[] = [
          { x: 1.6, z: -20.5, y: 2.8, e: 58 },
          { x: -2.2, z: -13.6, y: 0.4, e: 63 },
          { x: 3.4, z: -6.4, y: -1.2, e: 71 },
          { x: -3.2, z: 5.5, y: 0.2, e: 52 },
          { x: 1.2, z: 12.4, y: 0, e: 77 },
        ];
        const w = await s.level(() => oldtown('deep')),
          O = w.obj,
          toby = s.actor('toby', 'yardL'),
          say = T(s);
        turners(
          s,
          bod.map((b, i) => still(w, b.x, b.z, b.y, 100 + i * 7, b.e)),
        );
        turners(s, [still(w, 13.2, -3.5, PI / 2, 211, 54), still(w, 14.9, 0.2, PI / 2 + 0.1, 218, 67)]);
        /* somebody has pushed the bookcase in front of the back door. Whoever wants to get out has to push it away again */
        const by = w.phys.ground(17.3, 1.4, 1.4),
          shelf = thing(w, [17.3, by, 1.56], bookcase),
          shut = w.phys.box(17.3, 1.56, 1.3, 0.36, by, by + 1.3),
          open = w.phys.box(16.0, 1.56, 1.3, 0.36, by, by + 1.3);
        const push = (k: number) => {
          shelf.position.x = 17.3 - 1.3 * k;
          shut.off = k > 0.98;
          open.off = k <= 0.98;
        };
        let count!: ReturnType<typeof aloud>;
        await s.steps(
          (from, n) => {
            const at = ['street', 'school', 'bell', 'back'].indexOf(from);
            push(at > 2 ? 1 : 0);
            O.schoolD.snap(at ? (at > 1 ? 1.5 : 0) : 1.4);
            toby.empty();
            s.play(toby);
            toby.expr(at ? 'worried' : 'neutral');
            if (!at) {
              /* a street lamp that is on its round: it stands at each place for as long as a lamp would, and then it is somewhere else */
              const L = s.hunter({
                at: [1.2, -24],
                state: 'lure',
                patrol: [
                  [0.4, -11],
                  [1.4, 1],
                  [0, -12],
                  [1.2, -21],
                ],
                rest: 4.5,
                walk: 1.25,
                sight: 11,
              });
              L.pi = n % 4;
              count = aloud(s, toby, { key: n > 0, hint: false });
              A.music('deep', 2);
            } else if (at === 1) {
              s.stealth = false;
              A.music('wonder', 3);
            } else {
              s.lamp?.show(false);
              A.music('chase', 0.5);
            }
          },
          [
            {
              id: 'street',
              tip: [
                ['toby', 'It stands, and then it walks. Go when it *stands*.', { whisper: true }],
                ['toby', 'Low is good. Behind things is better.', { whisper: true }],
              ],
              at: 'yardL',
              run: async (n) => {
                if (!n) {
                  await s.fadeIn(1);
                  chat(s, [['toby', 'I can see the school. Schools have maps. Maps have a way *out*.', { whisper: true }]]);
                }
                ui.hint(
                  [
                    ['crouch', 'Keep low'],
                    ['use', 'Hide'],
                  ],
                  7,
                );
                const L = s.lamp!,
                  P = E.player;
                let hush = 0;
                s.hook((dt) => (hush = count.n ? 0 : hush + dt));
                when(
                  s,
                  () => P.pos.x > -4 && L.state !== 'hunt' && hush > 3.5,
                  () =>
                    !s.fails &&
                    chat(
                      s,
                      [
                        ['toby', 'Excuse me. Sir? Do you know the way to...', { whisper: true }],
                        ['toby', "...He's not breathing. I don't think he *needs* to.", { whisper: true, e: 'scared' }],
                        ['toby', "I'm sorry I bothered you.", { whisper: true }],
                      ],
                      0.8,
                    ),
                );
                /* the first time it comes near he does what he always does when he is scared. He finds out by accident that it waits for the end */
                if (!n && !s.fast)
                  when(
                    s,
                    () => !P.hidden && L.state !== 'post' && toby.pos.distanceTo(L.pos) < 11.5 && (L.seeT > 0.2 || toby.pos.x > -7),
                    async () => {
                      if (L.state === 'lure') L.hear(toby.pos, 1);
                      count.start();
                      await s.until(() => !count.n);
                      if (count.sums && count.held && !s.failT) s.bark('toby', '...Why did you *stop?*', { whisper: true, e: 'surprised' });
                      count.key();
                      ui.hint([['act', 'Count. It waits for the end']], 7);
                    },
                  );
                await s.go('Get to the schoolhouse without being seen', 'sideL', 2.2);
                await s.go('Cross the street', 'schoolgate', 1.8);
                count.off();
                O.schoolD.open(1.4);
                A.sfx('creak', { v: 0.4 });
                await s.go(null, 'schoolin', 1.3);
              },
              say: [
                ['toby', "That one didn't *count*.", { whisper: true }],
                ['toby', 'One, two, three... it *likes* that. It wants to know how it ends.', { whisper: true }],
                ['toby', 'Lamps stay where they are. That is how you can tell.', { whisper: true }],
              ],
            },
            {
              id: 'school',
              tip: [['toby', 'Schools put the important things at the *front*.', { whisper: true }]],
              at: 'schoolin',
              yaw: PI / 2,
              run: async (n) => {
                O.schoolD.close();
                s.lamp?.show(false);
                s.stealth = false;
                A.tension = 0;
                A.music('wonder', 3);
                if (!n) s.bark('toby', 'Hello? Is there... a teacher?', { whisper: true });
                await s.use(O.board.clone(), 'Read the blackboard', { goal: 'There is something on the blackboard', r: 2.3, g: '' });
                await s.doc({
                  kind: 'chalk',
                  title: 'If you can read this you are not a Still yet',
                  body: [
                    '1. It *counts* us. It always knows how many.',
                    '2. Warm lights *lie*.',
                    '3. It hates *bells*.',
                    "4. Don't. Sit. Down.",
                    'The bell is in the desk. I am going to try the church. Good luck. *W. Calloway, Grade Six*',
                  ],
                });
                if (!n)
                  await s.cut(async () => {
                    toby.put(16.6, toby.pos.y, -1.7, PI / 2);
                    s.shot({
                      from: V(18.2, toby.pos.y + 1.5, -0.2),
                      to: V(17.9, toby.pos.y + 1.4, -0.4),
                      look: V(16.4, toby.pos.y + 1.1, -1.9),
                      fov: 40,
                      dur: 9,
                    });
                    await s.wait(0.4);
                    await say('W. Calloway.', { after: 0.3 });
                    await say("She's got really good *handwriting*.");
                    s.close(toby, { ang: -0.5, d: 0.95, dur: 7 });
                    toby.lookAt(V(12.8, toby.pos.y + 1.6, -5));
                    await say("One, two, three... there's a line for every year. There's *thirty-five* of them.", { after: 0.4 });
                    await say("I've been here three days and I'm already *starving*.", { sad: true, after: 0.3 });
                  });
                await s.use(O.desk.clone(), 'Take the hand bell', { goal: 'Look in the desk', r: 1.8 });
                /* it rings as he lifts it out. Whatever is too far away to be hurt by a bell comes to it */
                toby.hold('bell', 'R', 'bell');
                A.sfx('handbell', { v: 0.7, rev: 0.5 });
                wave(w, toby.pos, '#ffd890', 6);
                await s.wait(s.fast ? 0.1 : 1.6);
                A.sfx('slam', { v: 0.9, p: V(8.5, 1, -2) });
              },
            },
            {
              id: 'bell',
              tip: [['toby', 'The back door. Push the books away.', { whisper: true }]],
              at: [15.6, w.phys.ground(15.6, -2.4, 1.5), -2.4],
              yaw: -1.6,
              run: async (n) => {
                s.hunter({ at: [6.6, -2], yaw: PI / 2, state: 'hunt', run: 2.4 });
                O.schoolD.open(1.5);
                handbell(s, toby);
                A.music('chase', 0.5);
                if (!n) s.bark('toby', 'It hates bells. It hates bells. It *hates bells!*', { e: 'scared' });
                await shove(s, {
                  at: [17.3, by, 1.0],
                  label: 'Push the bookcase away',
                  goal: 'Ring the bell, and get the back door free',
                  sec: 4.4,
                  r: 1.3,
                  move: push,
                });
                await s.go('Get out the back', 'schoolrear', 1.2);
              },
              say: [
                ['toby', 'Ring it when it is *close*. Then push.', { whisper: true }],
                ['toby', "It's got a swing in it. Wait till it swings *home*.", { whisper: true }],
              ],
            },
            {
              id: 'back',
              tip: [['toby', 'It hates bells. I have a *bell*.', { whisper: true }]],
              at: 'schoolrear',
              yaw: -PI / 2,
              run: async (n) => {
                /* it knows this town. It has gone round, and stands at the end of the lane like a lamp */
                const L = s.hunter({ at: [6.4, 3.0], yaw: PI / 2, state: 'post' });
                handbell(s, toby, { hint: false });
                if (!n) s.bark('toby', "There wasn't a lamp there *before*.", { whisper: true, e: 'scared' });
                s.bg(
                  s.wait(n ? 1.2 : 2).then(() => {
                    L.runV = 2.1;
                    L.pace = null;
                    L.set('hunt');
                  }),
                );
                /* once you are past it, it is as fast as you are */
                s.hook(() => {
                  if (!L.pace && toby.pos.x < L.pos.x - 0.5) L.pace = () => runs();
                });
                await s.go('Ring it out of the way. Then run for the church', 'sideR', 1.6);
                await s.go('Run for the church', 'green', 3.2);
              },
              end: () => {},
              say: [
                ['toby', 'Once is close. Three times is *far*.', { whisper: true }],
                ['toby', 'Ring. Wait. Ring. Wait. *Ring*. Like church.', { whisper: true }],
              ],
            },
          ],
        );
        s.lamp?.show(false);
        s.stealth = false;
        A.tension = 0;
        const mom = s.actor('linnea', [0.9, 25.6], PI);
        mom.an.mode = 'still';
        mom.expr('still');
        const crowd = [
          [-2.6, 25.2, 0.2],
          [3.4, 26, -0.3],
          [-1.2, 26.8, 0.1],
          [2.4, 27.6, 0],
          [-3.8, 27, 0.3],
          [4.6, 24.6, -0.5],
        ].map(([x, z, y], i) => still(w, x, z, y, 300 + i * 11, 54 + i * 5));
        await s.cut(async () => {
          A.music('sad', 3);
          toby.put(0.2, w.phys.ground(0.2, 21.4, 2), 21.4, 0);
          mom.root.rotation.y = mom.yaw = 0;
          toby.drop('R');
          toby.an.carry = '';
          void crowd;
          s.shot({ from: s.up(-2.8, 17.6, 2.4), to: s.up(-2.2, 18.4, 2.2), look: s.up(1.2, 28, 2.4), fov: 40, dur: 8, dof: 0.2 });
          await s.wait(2.4);
          await say("They're all just... facing the church.", { whisper: true });
          s.close(toby, { ang: 0.35, d: 1, dur: 7 });
          await say("Like they're waiting for it to *start*.", { whisper: true, after: 0.8 });
          toby.lookAt(mom);
          toby.expr('surprised');
          await s.wait(0.9);
          s.shot({ from: s.up(-0.2, 23.5, 1.55), to: s.up(-0.05, 23.9, 1.58), look: mom.headPos(), fov: 34, dur: 7 });
          await s.wait(1.6);
          await say('Those are clinic shoes.', { whisper: true, after: 1 });
          s.close(toby, { ang: 0.25, d: 0.9, dur: 8, push: 0.25 });
          toby.expr('sad');
          await say('Mom?', { sad: true, after: 1.4 });
          mom.face(PI);
          mom.an.mode = 'loco';
          mom.expr('still');
          s.bg(
            glide(s, 3, (k) => {
              mom.root.rotation.y = mom.yaw = PI * k;
            }),
          );
          s.shot({ from: s.up(0.0, 23.0, 1.5), to: s.up(0.3, 23.6, 1.58), look: mom.headPos(), fov: 32, dur: 9 });
          await s.wait(3.4);
          mom.an.mode = 'still';
          await s.wait(1);
          await say("Mom, it's me. It's *Toby*. I got tall.", { sad: true, after: 1 });
          mom.do('reach');
          mom.an.mode = 'loco';
          mom.do('point');
          await s.wait(1.4);
          s.close(toby, { ang: -0.3, d: 0.95, dur: 6 });
          toby.expr('worried');
          await say("What? What's over there?", { whisper: true });
          toby.face(V(9, 0, 18));
          await s.wait(0.5);
          const g = lampAt(w, s.up(9.5, 15.5, 2.8), '#ffb060', 0, 9, 1.1, 3);
          s.bg(
            glide(s, 1.6, (k) => {
              g.i = 26 * k;
            }),
          );
          A.sfx('lampwake', { v: 0.7 });
          await s.wait(1.4);
          A.sfx('bell', { v: 0.6, r: 0.5, rev: 1 });
          s.close(mom, { ang: 0.3, d: 0.95, dur: 6 });
          await s.wait(1.1);
          await s.say('linnea', 'Hide, baby.', { whisper: true, after: 1 });
          await s.fadeOut(0.25);
        });
      },
    },
    {
      id: 'you-got-old',
      who: 'Ada',
      name: 'You got old',
      run: async (s) => {
        const w = await s.level(() => archive());
        w.setLights('cage', true);
        const ada = s.actor('ada', [4.75, 0, -1.2], 0),
          wren = s.actor('wren', [5.45, 0, 4.6], PI),
          june = s.actor('june', [4.9, 0, 5.0], PI),
          dez = s.actor('dez', [6.1, 0, 5.05], PI);
        const Ad = (t: string, o: any = {}) => s.say('ada', t, o),
          W = (t: string, o: any = {}) => s.say('wren', t, o);
        w.obj.door.snap(1.5);
        A.music(null, 0.5);
        await s.cut(async () => {
          s.shot({ from: [3.9, 1.6, -2.2], to: [4.0, 1.58, -1.9], look: [5.3, 1.3, 5], fov: 36, dur: 7 });
          await s.fadeIn(0.8);
          await s.say('june', "Chief? I know we're not supposed to be down here. I need to show you something. *Someone*.", { to: ada });
          s.bg(s.walk(wren, [5.1, 0, 1.4] as any, 0.9, false));
          await s.wait(1.4);
          s.close(ada, { ang: 0.35, d: 1.05, dur: 9, push: 0.3 });
          ada.lookAt(wren);
          ada.expr('surprised');
          await s.wait(2.6);
          s.close(wren, { ang: -0.3, d: 1.0, dur: 8 });
          wren.lookAt(ada);
          await W("You've got her eyebrows.", { to: ada, after: 0.4 });
          s.close(ada, { ang: 0.25, d: 0.95, dur: 6 });
          ada.expr('scared');
          await Ad('No.', { whisper: true, after: 1 });
          s.close(wren, { ang: -0.2, d: 0.92, dur: 10, push: 0.25 });
          wren.expr('surprised');
          await s.wait(0.8);
          await W('Ada?', { after: 1.2 });
          A.music('hope', 2);
          wren.expr('happy');
          await W('You got *old*.', { after: 1.6 });
          s.close(ada, { ang: 0.25, d: 0.92, dur: 8 });
          await s.wait(1.4);
          await Ad("You didn't.", { sad: true, after: 1 });
          s.two(ada, wren, { side: 1, dur: 10 });
          await s.walk(ada, [5.0, 0, 0.7] as any, 0.8, false);
          ada.an.mode = 'kneel';
          await s.wait(0.9);
          await W('Did you get on the truck?', { to: ada, after: 0.5 });
          await Ad('I got on the truck.', { sad: true, after: 0.8 });
          ada.do('hug');
          wren.do('hug');
          await s.wait(2.6);
          s.close(wren, { ang: 0.5, d: 0.9, dur: 9 });
          await W('Good.', { after: 1 });
          await W('I was so *worried* about you.', { sad: true, after: 1.8 });
          s.shot({ from: [1.9, 1.5, 4.0], to: [1.2, 1.7, 4.5], look: [5.0, 0.9, 1.0], fov: 38, dur: 8 });
          await s.wait(3);
          await s.fadeOut(2);
          await s.wait(0.8);
        });
      },
    },
  ],
};
void sit;
void stand;
void tag;
void near;
void lerp;
