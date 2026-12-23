import { E } from '../core/engine';
import { A } from '../core/audio';
import { ui } from '../ui/ui';
import { V, PI, lerp } from '../core/util';
import type { Episode } from './director';
import { Bike } from '../actors/actor';
import { oldtown } from '../levels/oldtown';
import { shore } from '../levels/shore';
import { town } from '../levels/town';
import { house } from '../levels/house';
import { chat, glide, lampAt, near, rideAlong, rideOff, sit, stand, tag, when } from './kit';
import { Rec, Toll } from './mini';
import { cruise, raceLamps, Road } from '../play/bike';
import { lake, rings } from '../play/verbs';
import { setFlag } from '../play/state';
export const EP1: Episode = {
  n: 1,
  title: 'Home by Dark',
  date: 'Monday 20 October 1986',
  blurb: 'A boy takes a shortcut. A girl finally gets home.',
  scenes: [
    {
      id: 'last-goodnight',
      who: 'Wren',
      name: 'The last goodnight',
      run: async (s) => {
        const w = await s.level(() => oldtown('bell'));
        w.obj.pop(214);
        const wren = s.actor('wren', 'rope');
        A.music('sad', 3);
        await s.note('Old Marrow, Michigan', 'The last Sunday of October, 1951', 3.2);
        await s.cut(async () => {
          s.shot({ from: [5.5, 6.2, -46], to: [2.2, 4.2, -30], look: [0, 4.6, 24], fov: 40, fovTo: 34, dur: 11, ease: 'io', dof: 0.2 });
          await s.fadeIn(2);
          await s.wait(3.4);
          await s.say('adakid', "Wren! They're starting the *trucks!*", { name: 'A voice up the hill' });
          s.shot({ from: [1.5, 1.75, 33.4], to: [1.0, 1.7, 33.0], look: [0, 1.25, 30.6], fov: 40, dur: 7 });
          wren.expr('happy');
          await s.say('wren', "Tell them I'm already in the back!");
          await s.say('adakid', "But you're *not!*", { name: 'A voice up the hill' });
          await s.say('wren', 'I will be! Go on, Ada!');
          s.close(wren, { ang: -0.6, d: 1.2, dur: 8 });
          wren.lookAt(w.obj.ropeP.clone().add(V(0, 1.2, 0)));
          wren.expr('sad');
          await s.wait(0.6);
          await s.say('wren', "Da says there's nobody left to ring it for.");
          await s.say('wren', "But the town can hear it. I think it would notice if we didn't say goodnight.");
        });
        s.play(wren);
        s.pov('wren', "Twelve. The bell-ringer's daughter. For one more night.");
        await s.wait(1.2);
        E.player.cy = 0;
        const rp = w.obj.ropeP.clone();
        wren.an.reach = { L: rp.clone().add(V(0.02, 0.2, 0)), R: rp.clone().add(V(-0.02, 0.05, 0)) };
        const say3 = ['One for the houses.', 'One for the lake.', "And one for whoever isn't home yet."];
        s.goal('Ring the bell goodnight');
        let said = 0;
        await s.mini(
          new Toll({
            need: 3,
            w,
            onPull: (n, ok) => {
              if (!ok) return;
              A.sfx('bell', { v: 0.9, r: 0.5, rev: 0.7 });
              E.shake = 0.12;
              while (said < n) {
                const t = say3[said++];
                s.bg(s.wait(0.5).then(() => s.bark('wren', t)));
              }
            },
          }),
        );
        wren.an.reach = {};
        w.obj.bellDrive = false;
        await s.wait(1.6);
        await s.cut(async () => {
          A.music(null, 3);
          s.shot({ from: [0, 2.0, 31.6], to: [0, 1.9, 29.6], look: [-5.8, 1.9, -26], fov: 34, fovTo: 17, dur: 6, ease: 'io', dof: 0 });
          await s.wait(2.4);
          s.lights('lind', true);
          A.sfx('switch', { v: 0.35, rev: 0.6 });
          await s.wait(2.2);
          wren.face(0 + PI);
          s.close(wren, { ang: 0.4, d: 1.1, dur: 5 });
          wren.expr('surprised');
          await s.say('wren', "That's the Lindqvists'.");
          await s.say('wren', 'They left on *Tuesday*.');
        });
        s.goal('See who is still home');
        ui.hint(
          [
            ['W A S D', 'Walk'],
            ['Mouse+← →', 'Look'],
            ['run', 'Run'],
            ['alt', 'Lost? Send a moth'],
          ],
          12,
        );
        when(
          s,
          () => E.player.pos.z < 12,
          () =>
            chat(s, [
              ['wren', 'They took the porch swing and the mailbox and the *dog*.'],
              ['wren', 'Nobody takes the dog and forgets the light.'],
            ]),
        );
        const f = w.obj.flood;
        when(
          s,
          () => E.player.pos.z < -4,
          () => {
            A.sfx('rumble', { v: 0.5 });
            s.bg(
              glide(s, 14, (k) => {
                f.position.y = lerp(-1.2, 0.035, k);
              }),
            );
            w.surf = () => 'water';
            s.bark('wren', "It's early. They said *midnight*.", { e: 'worried' });
          },
        );
        await s.go(null, 'lindgate', 2.2);
        await s.cut(
          async () => {
            const P = V(-4.6, 0, -26);
            wren.put(P.x, 0.05, P.z, -PI / 2);
            f.position.y = 0.035;
            A.sfx('splash', { v: 0.3 });
            s.shot({ from: [-2.6, 0.16, -24.9], to: [-3.0, 0.2, -25.2], look: [-4.6, 0.25, -26], fov: 38, dur: 3.4, range: 0.7 });
            await s.wait(1.6);
            await s.say('wren', 'Hello?');
            s.over(wren, wren, {});
            s.shot({ from: [-2.7, 1.62, -25.2], to: [-3.3, 1.55, -25.5], look: [-8.4, 2.2, -26], fov: 38, dur: 5 });
            await s.wait(0.6);
            await s.say('wren', 'Mr. Lindqvist? You left your light on.', { e: 'neutral' });
            await s.wait(0.5);
            s.lights('lind', false);
            A.sfx('switch', { v: 0.5 });
            wren.expr('surprised');
            await s.wait(1.1);
            s.close(wren, { ang: 0.35, d: 0.95, dur: 8, push: 0.25 });
            const L = lampAt(w, [-5.2, 4.6, -28.6], '#ffb060', 6, 8, 0, 3);
            await s.wait(0.7);
            A.sfx('creak', { v: 0.7, r: 0.5 });
            s.bg(
              glide(s, 3.4, (k) => {
                L.i = lerp(4, 38, k);
                L.to(V(-5.5, lerp(4.7, 2.35, k), lerp(-28.4, -26.9, k)));
              }),
            );
            await s.wait(1.2);
            wren.expr('happy');
            wren.lookAt(V(-5.5, 2.6, -26.9));
            await s.say('wren', 'Oh. There you are.', { e: 'neutral' });
            await s.wait(0.5);
            wren.expr('scared');
            A.sfx('lampwake', { v: 0.8 });
            await s.wait(0.55);
            A.sfx('bell', { v: 1, r: 0.5, rev: 1 });
            ui.fade(1, 0.04);
            await s.wait(2.6);
          },
          { skip: true },
        );
      },
    },
    {
      id: 'road-into-the-lake',
      who: 'June',
      name: 'The road that runs into the lake',
      run: async (s) => {
        const w = await s.level(() => shore('gold'));
        const june = s.actor('june', [0.6, -3.7], 0),
          toby = s.actor('toby', [-0.55, -2.5], 0.25);
        june.hold('deck', 'L', 'deck');
        june.hold('micro', 'R');
        const tb = new Bike('#c8402c');
        w.scene.add(tb.g);
        tb.put(-2.3, w.phys.ground(-2.3, -7.6, 3), -7.6, 0.6).lay(1);
        A.music('title', 2);
        await s.cut(async () => {
          s.shot({ from: [19, 7.5, -30], to: [12.5, 4.6, -19], look: [-3, 1.5, 12], lookTo: [-1, 1.2, 0], fov: 42, fovTo: 36, dur: 11, dof: 0.15 });
          await s.fadeIn(1.6);
          await s.title(EP1);
          await s.wait(0.4);
          A.music('town', 3);
          toby.an.mode = 'kneel';
          s.two(june, toby, { side: -1, d: 2.6, dur: 9 });
          await s.say('toby', 'Is it on? Is it on *now?*', { to: june });
          await s.say('june', "It was. Now it's got you on it.");
          await s.say('toby', "Good. That's the best part.", { e: 'happy' });
          s.close(june, { ang: 0.5 });
          await s.say('june', 'The contest is Sounds of *Home*, Toby. Not Sounds of Toby.', { to: toby });
          toby.an.mode = 'loco';
          toby.face(june);
          s.close(toby, { ang: -0.4, h: -0.04 });
          await s.say('toby', 'I live at home. I make sounds.', { to: june, g: 'shrug' });
          s.two(june, toby, { side: -1, d: 2.2, dur: 6 });
          await s.say('june', 'Then come with me, and make them *quietly*.', { e: 'smirk' });
        });
        s.play(june);
        june.lookAt(null);
        toby.lookAt(null);
        tag(toby, june, 1.5, 0.6);
        s.pov('june', 'Twelve. Records everything. Listens to almost nobody.');
        ui.hint(
          [
            ['use', 'Record'],
            ['alt', 'Lost? Send a moth'],
          ],
          9,
        );
        const LK = V(0.2, -0.05, 5.4);
        const rec = async (p: any, name: string) => {
          await s.mini(new Rec({ p, name }));
          june.an.aim = 0;
        };
        const TL = (t: string, o: any = {}) => s.say('toby', t, o),
          J = (t: string, o: any = {}) => s.say('june', t, o);
        await s.all(
          [
            {
              at: 'water',
              label: 'Record the water',
              r: 2.6,
              h: 0.5,
              f: async () => {
                await rec(LK, 'Lake on a road');
                chat(s, [
                  ['toby', 'Dad says the road keeps going. All the way down to the old town.'],
                  ['june', "Dad says that so you won't ride your bike off the end of it."],
                  ['toby', 'I would only do it *once*.'],
                ]);
              },
            },
            {
              at: 'flag',
              label: 'Record the flagpole',
              r: 2.4,
              f: async () => {
                const q = w.obj.flag.clone().add(V(0, 0.7, 0)),
                  of = s.hook(() => {
                    if (Math.random() < 0.035) A.sfx('chime', { p: q, v: 0.25, r: 0.6 + Math.random() * 0.2 });
                  });
                await rec(q, 'Rope on a flagpole');
                of();
                chat(s, [
                  ['toby', 'It sounds like a robot with a cold.'],
                  ['june', 'It sounds like October.'],
                ]);
              },
            },
            {
              at: 'sign',
              label: 'Record the sign',
              r: 2.2,
              f: async () => {
                const q = w.obj.signP.clone(),
                  of = s.hook(() => {
                    if (Math.random() < 0.03) A.sfx('creak', { p: q, v: 0.4, r: 1.2 });
                  });
                await rec(q, 'Sign in the wind');
                of();
                chat(s, [
                  ['toby', "Is this where they found Mom's car?", { sad: true }],
                  ['june', '...Yeah. Right about here.', { e: 'sad' }],
                  ['toby', 'Dad said it was parked, though. Parked *nice*.'],
                  ['june', 'Toby.'],
                  ['toby', "I'm just saying. You don't park nice if you're going to..."],
                  ['june', '*Toby.*'],
                ]);
              },
            },
          ],
          (n) => (n === 3 ? 'Record three sounds for the contest' : n === 2 ? 'Two more sounds' : 'One more sound'),
        );
        void TL;
        await s.talkDone(24);
        await s.wait(s.fast ? 0.1 : 1.2);
        A.music(null, 3);
        A.sfx('deepbell', { v: 0.35, rev: 1 });
        await s.wait(1.6);
        june.expr('surprised');
        await J('Wait. *Shh.*');
        await s.go('Find where that is coming from', [0.4, -1.6], 2.4);
        A.sfx('deepbell', { v: 0.5, rev: 1 });
        /* a bell under the lake: every stroke runs over the water as a ring, from where it comes from. The needle does not move, and June says so */
        const bell = V(1, -1, 90),
          LINES: [number, string][] = [
            [2, "Huh. The needle's dead."],
            [5.4, 'But I can *hear* it.'],
          ];
        let bt = 0,
          stroke = 0.4;
        const bl = s.hook((dt) => {
          bt += dt;
          if (bt > stroke) {
            stroke = bt + 2.8 + Math.random() * 1.1;
            A.sfx('deepbell', { v: 0.5, rev: 1 });
            rings(w, V(1, lake(w, 1, 58) ?? 0, 58), 36, 5.5);
          }
          if (LINES.length && bt > LINES[0][0]) s.bark('june', LINES.shift()![1]);
        });
        s.goal('Turn until it is loudest');
        await s.mini(new Rec({ p: bell, name: '?', dead: true, need: 5 }));
        bl();
        await s.talkDone(3);
        await s.cut(async () => {
          const g = (x: number, z: number) => w.phys.ground(x, z, 3);
          june.put(0.35, g(0.35, -1.8), -1.8, 0.1);
          toby.put(-0.8, g(-0.8, -2.6), -2.6, 0.9);
          toby.follow = null;
          toby.face(june);
          s.close(june, { ang: 0.55, d: 1.15, dur: 9 });
          await J("That's a bell.");
          await TL("What is? I don't hear a bell.", { to: june });
          await J("It's in the headphones. I can hear it, and the needle isn't *moving*. If I can hear it, the needle has to move.");
          s.two(june, toby, { side: -1, d: 2.1, dur: 9 });
          await TL('Let me hear.', { g: 'reach' });
          await J('In a second.');
          await TL('Let me hear! June. June. June. Ju...', { e: 'happy', g: 'pull', dur: 2.2, after: 0 });
          A.sfx('zap', { v: 0.5 });
          june.expr('angry');
          s.close(june, { ang: -0.45, d: 0.95, dur: 5 });
          await J("*Toby!* You were on it! You're *always* on it!", { to: toby, g: 'yell', after: 0.9 });
          s.close(toby, { ang: 0.3, d: 0.95, h: -0.05, dur: 6 });
          toby.expr('sad');
          await s.wait(1.4);
          s.over(toby, june, { dur: 7 });
          await J('Just go home. Okay? Go home, and be there before the lights come on.', { e: 'neutral' });
          await TL('Which lights?', { sad: true });
          await J('*Ours.*');
          s.close(toby, { ang: 0.3, d: 0.9, h: -0.05, dur: 5 });
          await TL('Ours is *always* on.');
          s.close(june, { ang: 0.6, d: 1, dur: 5 });
          june.lookAt(V(0, 0, 60));
          await J("Then you can't miss it.", { after: 0.5 });
          toby.face(PI);
          await s.wait(0.6);
          june.face(0);
          toby.put(-0.9, g(-0.9, -12), -12, PI);
          tb.put(-0.9, g(-0.9, -12), -12, PI).mount(toby);
          tb.g.rotation.z = 0;
          const go = rideOff(s, tb, 4.2);
          s.shot({
            from: [2.4, 1.05, -2.6],
            to: [2.2, 1.1, -2.9],
            look: [-0.6, 1.1, -14],
            lookTo: [-0.6, 1.3, -30],
            fov: 36,
            dur: 8,
            dof: 0.8,
            range: 6,
          });
          june.put(1.35, g(1.35, -5.4), -5.4, 0.1);
          const fw = s.loop('freewheel', { v: 0.3 });
          s.bg(s.wait(5).then(() => fw.stop(1.5)));
          await s.wait(1.4);
          await TL('Bye, June!');
          await s.wait(1.2);
          A.sfx('chime', { v: 0.25, r: 2 });
          await s.wait(1.6);
          s.close(june, { ang: 0.5, d: 1.0, dur: 6 });
          june.lookAt(null);
          A.sfx('deepbell', { v: 0.3, rev: 1 });
          await s.wait(2.8);
          go();
        });
        await s.fadeOut(1.2);
      },
    },
    {
      id: 'beat-the-lamps',
      who: 'June',
      name: 'Beat the lamps',
      run: async (s) => {
        const w = await s.level(() => town('dusk'));
        const S = s.pt('ridestart');
        const june = s.actor('june', 'ridestart'),
          dez = s.actor('dez', [S.x + 2, S.z + 1.4], -PI / 2);
        const b = new Bike('#3f7a72', { basket: true }),
          d = new Bike('#d0a040');
        for (const [k, a, z] of [
          [b, june, 0],
          [d, dez, 1.5],
        ] as [Bike, any, number][]) {
          w.scene.add(k.g);
          k.put(S.x + z, S.y, S.z + z * 0.8, -PI / 2).mount(a);
          k.sync(0);
        }
        /* the long way round: up School Street, all ten lamps of Main Street, and home from the other side */
        const lamps = [...w.obj.lamps, ...w.obj.main];
        for (const l of lamps) l.on = false;
        const there = new Road([
            [S.x, S.z],
            [92, 40.5],
            [84.5, 36],
            [84, -3],
            [81.5, -8.4],
            [76, -10.6],
            [70, -10.6],
          ]),
          home = new Road([
            [76, -10.6],
            [-60, -10.6],
            [-66, -5],
            [-66, 32],
            [-60, 38.4],
            [-29, 38.4],
          ]);
        s.play(june);
        E.player.ride(b);
        const stop = rideAlong(s, d, 1.5, 1.2);
        A.music('town', 1);
        await s.cut(
          async () => {
            E.player.autoV = 0.6;
            E.player.guide = there.way;
            s.shot({
              from: [S.x - 9, 1.5, S.z - 3],
              to: [S.x - 12, 1.6, S.z - 2.4],
              look: [S.x - 1, 1.1, S.z + 0.4],
              fov: 38,
              dur: 6,
              track: () => V(b.g.position.x - S.x, 0, 0),
              ride: () => V(b.g.position.x - S.x, 0, 0),
            } as any);
            await s.fadeIn(1);
            await s.say('dez', 'That was cold, back there.', { to: june });
          },
          { skip: false },
        );
        ui.hint(
          [
            ['W', 'Pedal'],
            ['A', 'Left'],
            ['D', 'Right'],
            ['act', 'Ring the bell'],
          ],
          9,
        );
        const talk = chat(
          s,
          [
            ['june', "He'll live.", { after: 0.4 }],
            ['dez', "So what'd you get?"],
            ['june', 'Lake. Flagpole. Sign. And a bell.'],
            ['dez', "There's no bell out there."],
            ['june', 'I *know*.'],
            ['dez', "My dad says the dam hums at night. When it's calm you can feel it in your teeth."],
            ['june', "It wasn't humming. It was ringing."],
            ['dez', "My mom's made forty lanterns for Friday. *Forty*. Our kitchen is a fire hazard."],
            ['june', "One for every house they flooded. It's supposed to be so they can find their way back."],
            ['dez', 'Who?'],
            ['june', "I don't know. That's just what you *say*."],
          ],
          0.35,
        );
        /* for those who take their time */
        chat(
          s,
          [
            ['dez', "It's the dam, though. The ringing. Statistically."],
            ['june', "You've lived here five *months*."],
            ['dez', 'And in five months it has been the dam every single time.'],
          ],
          0.35,
          true,
        );
        /* whatever has not been said by the time they get to the corner is said there, one foot on the ground, with the whole dark street in front of them */
        await cruise(s, there, { goal: 'Ride up to Main Street', r: 4, rest: 10 });
        E.player.maxV = 0;
        s.goal('Wait for the first lamp');
        await s.until(() => !talk.left());
        await s.wait(0.8);
        E.player.maxV = 99;
        const race = await raceLamps(s, {
          road: home,
          lamps,
          goal: 'Beat the lamps home',
          cries: {
            start: ['dez', "First one's on. *Go!*"],
            close: ['dez', 'Nobody outruns electricity, June!'],
            past: ['june', "They don't even have *legs!*"],
            fall: ['dez', "You're bleeding a normal amount! Get *up!*"],
          },
        });
        setFlag('lamps', race.won);
        E.player.maxV = 0;
        await s.cut(async () => {
          stop();
          E.player.unride();
          const m = w.obj.maki;
          june.put(-28.4, s.w.phys.ground(-28.4, 36.4, 1), 36.4, PI);
          dez.root.rotation.set(0, 0, 0);
          d.dismount();
          d.put(-24.6, 0.05, 38.6, PI / 2);
          dez.put(-26.6, s.w.phys.ground(-26.6, 37.8, 1), 37.8, -2.0);
          b.put(-27.4, 0.05, 37.2, PI / 2);
          s.shot({ from: [-22.4, 1.7, 42.6], to: [-23.4, 1.65, 41.6], look: [-29.2, 1.7, 30], fov: 40, dur: 7, dof: 0.4, range: 5 });
          await s.wait(1);
          if (race.won) {
            await s.say('dez', 'Beat them.', { to: june, e: 'happy' });
            await s.say('june', 'By *one*.', { to: dez, e: 'smirk', after: 0.5 });
            await s.say('dez', 'That one was on already.', { to: V(m.step.x, 2, m.step.z), g: 'point' });
          } else await s.say('dez', 'Lamps beat us.', { to: june });
          await s.say('june', "Ours doesn't count. It's always on.", { to: V(m.step.x, 2, m.step.z) });
          s.two(june, dez, { side: 1, dur: 8 });
          await s.say('dez', 'Tell Toby he still owes me a quarter.', { e: 'smirk' });
          await s.say('june', "Tell him yourself. He's...", { after: 0.7 });
          s.close(june, { ang: -0.4, dur: 5, push: 0.2 });
          june.lookAt(V(-31, 0.3, 32));
          june.expr('worried');
          await s.wait(1);
          await s.say('june', '...inside. He must have put his bike in the back.', { after: 0.6 });
        });
        await s.fadeOut(1);
      },
    },
    {
      id: 'three-plates',
      who: 'June',
      name: 'Three plates',
      run: async (s) => {
        const w = await s.level(() => house('evening'));
        const june = s.actor('june', 'frontin'),
          ray = s.actor('ray', 'stove');
        june.hold('deck', 'L', 'deck');
        A.music('town', 1);
        const J = (t: string, o: any = {}) => s.say('june', t, o),
          R = (t: string, o: any = {}) => s.say('ray', t, o);
        await s.cut(async () => {
          s.shot({ from: [-1.75, 1.25, -3.6], to: [-1.95, 1.2, -3.35], look: [-3.2, 0.82, -1.9], fov: 40, dur: 6, range: 1.2 });
          await s.fadeIn(1);
          await s.wait(1.2);
          ray.do('point');
          await R("Wash your hands. Tell your brother it's on the table.");
          june.put(-1.15, 0, -1.2, -PI / 2 - 0.35);
          s.close(june, { ang: 0.4, dur: 5 });
          await J("He's here, right?", { to: ray });
          ray.face(june);
          s.close(ray, { ang: -0.35, d: 1.15, dur: 5 });
          await R("He's with you.", { to: june });
          s.close(june, { ang: 0.4, d: 0.95, dur: 6 });
          await J('I sent him home.', { e: 'worried', after: 0.6 });
          s.over(june, ray, { s: -1, dur: 8 });
          await R('When?', { e: 'worried' });
          await J('Before the... an hour. More than an hour.');
          A.music(null, 2);
          await s.wait(0.9);
          await R("Check upstairs. I'll do the yard and the truck.", { after: 0.3 });
        });
        s.play(june);
        ray.lookAt(null);
        s.bg(
          ray.walk(s.pt('frontin'), 1.8).then(() => {
            if (!s.dead && s.w === w) ray.put(0.6, 0, 14, 0);
          }),
        );
        A.music('invest', 3);
        const dresser = w.obj.dresser;
        await s.all(
          [
            {
              at: 'tobybed',
              label: 'Look under his bed',
              r: 1.8,
              h: 0.4,
              f: async () => {
                chat(s, [
                  ['june', "Toby? If you're hiding, you win. Come *on*."],
                  ['june', "His flashlight's gone. And one of his hockey cards. He said he was going to put it in his spokes.", { e: 'worried' }],
                ]);
              },
            },
            {
              at: 'backdoor',
              label: 'Call out the back',
              r: 1.7,
              h: 1.1,
              f: async () => {
                w.obj.back.open(1.4);
                A.sfx('door', { v: 0.6 });
                await s.wait(0.6);
                june.do('yell');
                await J("Toby! It isn't *funny!*");
                A.sfx('loon', { v: 0.5, rev: 0.8 });
                await s.wait(1.4);
                w.obj.back.close();
              },
            },
            {
              at: 'phone',
              label: 'Call Dez',
              r: 1.6,
              h: 1.3,
              f: async () => {
                E.player.frozen = true;
                june.hold('phone', 'R', 'phone');
                A.sfx('dial', { v: 0.6 });
                await s.wait(1.4);
                await J("It's me. Is Toby there?");
                await s.say('dez', 'No. Did you try the arcade?', { radio: true });
                await J('With what? He owes you a quarter.');
                await s.say('dez', "...I'll call my dad. He's on shift. You can see the whole shore from the dam.", { radio: true });
                await J('Okay. Okay. Thanks.', { e: 'worried' });
                june.drop('R');
                june.an.carry = 'deck';
                A.sfx('switch', { v: 0.4 });
                E.player.frozen = false;
              },
            },
          ],
          (n) => (n === 3 ? 'Look for Toby' : 'Keep looking'),
        );
        void dresser;
        await s.talkDone(14);
        await s.cut(async () => {
          ray.put(0.6, 0, 2.6, PI);
          june.put(0.2, 0, 0.7, 0);
          w.obj.front.snap(1.5);
          ray.lookAt(june);
          s.two(june, ray, { side: 1, d: 2, dur: 7 });
          await s.wait(0.4);
          await R('Not in the yard. Not next door.', { e: 'worried' });
          s.close(ray, { ang: 0.35, d: 1.05, dur: 6 });
          await R('How long, June? *Exactly* how long?');
          s.close(june, { ang: -0.4, d: 0.95, dur: 6 });
          await J("I told him to go home. I told him he couldn't miss it.", { e: 'sad', sad: true, after: 0.6 });
          s.close(ray, { ang: 0.3, d: 1, dur: 8 });
          await R("Hey. He's nine. He found a frog. That's all this is.", { e: 'neutral' });
          await R('Stay by the phone. And leave the porch light on.');
          await J("It's always on.");
          await s.wait(0.9);
          ray.expr('sad');
          await R('Yeah. It is.', { sad: true, after: 0.4 });
          ray.lookAt(null);
          s.shot({ from: [-0.35, 1.45, -0.6], to: [-0.2, 1.45, -0.3], look: [0.55, 1.35, 5], fov: 44, dur: 7 });
          await s.walk(ray, 'walk', 1.9);
          ray.put(0.6, 0, 18, 0);
          w.obj.front.close();
          A.sfx('door', { v: 0.7 });
          await s.wait(0.6);
          A.sfx('start', { v: 0.7 });
          await s.wait(1.6);
        });
        await s.use('desk', 'Play the tape back', { goal: 'Listen to what you recorded', r: 1.6, h: 0.85 });
        await s.cut(async () => {
          const a = june;
          a.put(-1.95, w.obj.U, 3.0, PI / 2);
          a.an.carry = 'deck';
          s.shot({ from: [-3.6, w.obj.U + 1.5, 2.0], to: [-3.1, w.obj.U + 1.42, 2.3], look: [-1.8, w.obj.U + 1.15, 3.0], fov: 38, dur: 12 });
          A.sfx('button');
          const h = s.loop('static', { v: 0.03 });
          await s.wait(1);
          A.sfx('splash', { v: 0.2 });
          await s.wait(1.1);
          A.sfx('chime', { v: 0.25, r: 0.7 });
          await s.wait(1.1);
          A.sfx('creak', { v: 0.3, r: 1.2 });
          await s.wait(1.3);
          A.sfx('deepbell', { v: 0.45, rev: 1 });
          s.close(a, { ang: 0.5, d: 0.95, dur: 14, push: 0.3 });
          await s.wait(1.6);
          await s.say('toby', 'June?', { radio: true, name: 'The tape', after: 0.9 });
          a.expr('surprised');
          await s.say('toby', 'I found a shortcut.', { radio: true, name: 'The tape' });
          await s.say('toby', "There's a light on.", { radio: true, name: 'The tape', after: 1.2 });
          a.expr('scared');
          await J("No. No, that's...", { whisper: true });
          await J('You were standing right *next* to me.', { whisper: true, after: 0.4 });
          A.sfx('deepbell', { v: 0.6, rev: 1 });
          h.stop();
          await s.fadeOut(0.5);
          await s.wait(1.6);
        });
      },
    },
    {
      id: 'a-shortcut',
      who: 'Toby',
      name: 'A shortcut',
      run: async (s) => {
        const w = await s.level(() => shore('fog'));
        w.obj.pop(35);
        const g = (x: number, z: number) => w.phys.ground(x, z, 9);
        const toby = s.actor('toby', [0.4, -24], PI);
        const tb = new Bike('#c8402c');
        w.scene.add(tb.g);
        tb.put(0.1, g(0.1, -24.6), -24.6, PI);
        toby.an.carry = 'bikepush';
        await s.note('An hour earlier', '', 2);
        await s.cut(async () => {
          s.shot({ from: [2.6, 1.3, -29], to: [2.0, 1.25, -28.2], look: [0.3, 0.95, -23], fov: 38, dur: 9 });
          await s.fadeIn(1.4);
          await s.say('toby', 'Go home, Toby. Make sounds *quietly*, Toby.', { e: 'angry' });
          await s.say('toby', "I don't even *make* that many...", { after: 0.2 });
          A.sfx('deepbell', { v: 0.45, rev: 1 });
          await s.wait(1.6);
          toby.expr('surprised');
          toby.an.carry = '';
          toby.face(0);
          s.shot({
            from: [-1.1, 1.3, -28.6],
            to: [-1.0, 1.28, -27.8],
            look: [-1.9, 1.55, 0],
            lookTo: [-3.4, 1.8, 24],
            fov: 34,
            fovTo: 22,
            dur: 6.5,
            dof: 0.5,
            range: 14,
          });
          await s.wait(2.2);
          await s.say('toby', "That's not our light.", { after: 0.7 });
          await s.say('toby', '...Is it?');
        });
        tb.lay(-1);
        s.play(toby);
        E.player.canRun = true;
        toby.hold('torch', 'R');
        E.player.canLight = true;
        E.player.toggle(true);
        s.pov('toby', 'Nine. Not lost. Taking the scenic way.');
        /* nobody jogs through this, and there is time to say something */
        s.stroll = true;
        ui.hint([['light', 'Flashlight']], 6);
        s.goal('See whose light it is');
        A.music('wonder', 3);
        /* somebody who runs leaves out what he was going to say about the road. What he says about the lamp is the rule of the whole story, and is always heard */
        const at = (z: number, ls: [string, string, any?][], must = false) =>
          when(
            s,
            () => E.player.pos.z > z,
            () => chat(s, ls, 0.5, !must),
          );
        at(-14, [['toby', "The sign says the road ends. The road didn't read the sign."]]);
        at(-3, [
          ['toby', "Huh. It's not even wet."],
          ['toby', 'So the lake went out. Lakes do that.'],
          ['toby', "No they don't.", { e: 'worried' }],
        ]);
        at(14.5, [
          ['toby', 'Old Marrow. Population thirty-five.'],
          ['toby', "That's not very many. June's *class* is bigger than that."],
        ]);
        at(
          29,
          [
            ['toby', "There's no bugs on it."],
            ['toby', 'Ours has about a million bugs. This is a really *clean* light.'],
          ],
          true,
        );
        await s.go(null, 'oldsign', 5);
        A.sfx('deepbell', { v: 0.3, rev: 1 });
        await s.go(null, 'lind', 2.6);
        await s.talkDone(14);
        await s.use('porchstep', 'Knock', { r: 2.2, h: 1.3, goal: "Knock. It's only polite", g: 'point' });
        A.sfx('knock', { v: 0.8, rev: 0.5 });
        await s.cut(async () => {
          A.music(null, 2);
          const h = w.obj.lind,
            p = s.pt('porchstep');
          toby.put(p.x - 0.1, p.y, p.z, -PI / 2);
          E.player.toggle(false);
          s.close(toby, { ang: 0.4, d: 1.05, dur: 9 });
          toby.expr('happy');
          await s.wait(0.6);
          await s.say('toby', "Hello! I'm Toby. I'm not selling anything.");
          await s.wait(1.1);
          A.sfx('creak', { v: 0.6, r: 0.7 });
          await s.say('toby', "I just wondered if I could use your phone. My sister's going to be so...", { after: 0 });
          w.setLights('lind', false);
          A.sfx('switch', { v: 0.7 });
          toby.expr('surprised');
          await s.wait(1.3);
          A.sfx('bell', { v: 0.7, r: 0.5, rev: 1 });
          await s.wait(1.5);
          A.sfx('bell', { v: 0.7, r: 0.5, rev: 1 });
          toby.expr('scared');
          await s.wait(1);
          await s.say('toby', '...June?', { whisper: true, after: 0.5 });
          void h;
          w.obj.pop(36);
          const q = w.obj.oldsignP,
            L = lampAt(w, [q.x - 1.2, q.y + 1.6, q.z - 2.2], '#ffb060', 0.1, 9, 0, 4);
          s.shot({ from: [q.x - 1.4, q.y - 0.1, q.z - 4.4], to: [q.x - 1.0, q.y, q.z - 3.2], look: [q.x, q.y - 0.05, q.z], fov: 34, dur: 5 });
          s.bg(
            glide(s, 1.6, (k) => {
              L.i = 24 * k;
            }),
          );
          await s.wait(1.1);
          A.sfx('chime', { v: 0.3, r: 0.5 });
          await s.wait(2.4);
          A.sfx('lampstep', { v: 0.8 });
          L.on = false;
          ui.fade(1, 0.05);
          await s.wait(1.8);
        });
      },
    },
    {
      id: 'twelve-past-three',
      who: 'June',
      name: 'Twelve minutes past three',
      run: async (s) => {
        const w = await s.level(() => house('night'));
        const june = s.actor('june', [1.2, 0.02, 1.9], PI * 0.9);
        await s.wait(0.2);
        await s.cut(async () => {
          const B = w.obj.bulb;
          s.shot({
            from: [B.x - 0.5, B.y - 0.1, B.z + 0.75],
            to: [B.x - 1.1, B.y - 0.35, B.z + 2.6],
            look: [B.x, B.y - 0.02, B.z],
            fov: 30,
            fovTo: 38,
            dur: 9,
            range: 1,
          });
          await s.fadeIn(1.8);
          await s.wait(4.6);
          june.an.mode = 'sit';
          june.put(1.42, 0.0, 1.75, PI * 0.96);
          june.an.hunch = 0.8;
          june.expr('still');
          s.shot({ from: [-0.35, 1.0, 0.2], to: [-0.15, 0.95, 0.45], look: [1.4, 0.75, 1.8], fov: 36, dur: 9 });
          await s.wait(2.6);
          for (let i = 0; i < 3; i++) {
            A.sfx('knock', { v: 0.7 });
            await s.wait(0.28);
          }
          await s.wait(0.6);
          june.an.hunch = 0;
          june.expr('surprised');
          await s.wait(0.8);
          await s.say('june', 'Toby?', { whisper: true, after: 0.3 });
          june.an.mode = 'loco';
          june.put(1.0, 0, 1.3, 0.2);
        });
        s.play(june);
        await s.use(V(0.6, 1.1, 4.1), 'Open the door', { goal: 'Somebody is at the door', r: 1.5 });
        await s.cut(async () => {
          june.put(0.55, 0, 3.55, 0);
          A.sfx('door', { v: 0.8 });
          w.obj.front.open(1.5);
          s.shot({ from: [0.2, 1.62, 1.9], to: [0.3, 1.55, 2.4], look: [0.6, 1.4, 7], fov: 42, dur: 6 });
          await s.wait(1.7);
          june.expr('sad');
          await s.say('june', 'Toby?');
          await s.wait(0.7);
          s.close(june, { ang: 0.3, d: 1.2, dur: 5 });
          june.lookAt(w.obj.bulb);
          await s.wait(1.1);
          await s.say('june', 'Where did all of *you* come from?', { whisper: true });
          const wren = s.actor('wren', 'gate');
          wren.an.hunch = 0.35;
          wren.expr('still');
          A.sfx('drip', { v: 0.6 });
          june.lookAt(wren);
          s.shot({ from: [0.75, 1.5, 3.7], to: [0.72, 1.46, 4.3], look: [0.6, 1.0, 12], fov: 32, dur: 6, dof: 0.6, range: 5 });
          s.bg(s.walk(wren, 'walk', 0.8));
          await s.wait(2.8);
          june.expr('surprised');
          await s.say('june', "You're not Toby.");
          s.close(wren, { ang: 0.25, d: 1.25, dur: 7 });
          A.sfx('drip', { v: 0.4 });
          await s.wait(0.6);
          await s.say('wren', "No. I'm sorry. I followed your light.");
          await s.say('wren', 'It was the only one with moths.', { to: w.obj.bulb });
          s.over(wren, june, { dur: 7 });
          await s.say('june', "You're *soaked*. Where did you come from?", { e: 'worried' });
          await s.wait(0.4);
          s.shot({ from: [2.6, 1.5, 6.2], to: [2.3, 1.45, 6.4], look: [0.4, 1.1, 9.4], fov: 40, dur: 6 });
          wren.do('point');
          wren.face(0);
          await s.wait(1.6);
          A.sfx('deepbell', { v: 0.4, rev: 1 });
          await s.wait(1.4);
          wren.face(june);
          s.close(wren, { ang: -0.2, d: 0.95, dur: 9, push: 0.25 });
          await s.say('wren', 'Can I ask you something?', { to: june });
          await s.say('wren', 'Did they finish the dam?', { after: 1.3 });
          s.close(june, { ang: 0.2, d: 0.9, dur: 4 });
          A.sfx('reveal', { v: 0.8 });
          await s.wait(1.5);
          ui.fade(1, 0.06);
          await s.wait(2.4);
        });
      },
    },
  ],
};
void sit;
void stand;
void near;
void lerp;
