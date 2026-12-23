import { E } from '../core/engine';
import { A } from '../core/audio';
import { ui } from '../ui/ui';
import { V, PI, lerp, clamp } from '../core/util';
import type { Episode } from './director';
import { Truck } from '../actors/truck';
import { dam } from '../levels/dam';
import { chat, glide, inspect, lampAt, near, tag, twin, wave, when } from './kit';
import { Hum, Wires } from './mini';
import { patrol, Watcher } from './stealth';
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
        await s.attempt(async (n) => {
          const w = await s.level(() => dam('inside'));
          const dez = s.actor('dez', 'entry'),
            g1 = s.actor('guard', 'pB', -PI / 2),
            g2 = s.actor('guard2', 'pC', -PI / 2, twin('guard', 44)),
            D = (t: string, o: any = {}) => s.say('dez', t, o);
          for (const g of [g1, g2]) g.hold('torch', 'R', 'torch');
          A.music('dread', 2);
          if (!n)
            await s.cut(async () => {
              s.shot({ from: [-10.5, 2.2, -0.75], to: [-12.2, 2.0, -0.6], look: [-20, 1.2, 0], fov: 38, dur: 9, dof: 0.2 });
              await s.fadeIn(1.2);
              await s.title(EP5);
              A.sfx('door', { v: 0.4 });
              s.close(dez, { ang: 0.4, d: 1, dur: 14 });
              await D('Okay. Chief Virtanen is at the front desk with a clipboard, asking them about *parking*. That gives us twenty minutes.', {
                whisper: true,
              });
              await s.say('june', "We're at the loading door. It's locked.", { radio: true, whisper: true });
              await D("The elevator's locked too. Everything's locked. It's all on Dad's card.", { whisper: true });
              await s.say('june', 'Is he going to be mad?', { radio: true, whisper: true });
              await D('He moved us seven hundred miles for this job, June.', { whisper: true, sad: true });
              await D("...He's going to be *so* mad.", { whisper: true, after: 0.3 });
            });
          else await s.fadeIn(0.7);
          s.play(dez);
          if (!n) s.pov('dez', 'Twelve. Knows where every one of these wires goes.');
          E.player.crouch = true;
          new Watcher(s, g1, { range: 9, ang: 0.5, light: true });
          new Watcher(s, g2, { range: 9.5, ang: 0.5, light: true });
          patrol(s, g1, [s.pt('pA'), s.pt('pB')], { v: 1.0, wait: 2.8 });
          patrol(s, g2, [s.pt('pD'), s.pt('pC')], { v: 1.0, wait: 2.6 });
          s.stealth = true;
          ui.hint(
            [
              ['crouch', 'Keep low'],
              ['use', 'Hide'],
            ],
            7,
          );
          await s.use(w.obj.marcus.clone(), "Open Dad's locker", { goal: 'Get to the locker room', r: 1.7 });
          A.sfx('creak', { v: 0.4 });
          if (!n)
            await inspect(
              s,
              w.obj.marcus.clone(),
              [
                ['dez', 'Me and Mom at the lake. He keeps it next to his *lunch*.', { whisper: true, e: 'sad' }],
                ['dez', "Sorry, Dad. I'll bring it back.", { whisper: true }],
              ],
              { d: 1.1, h: 0.05, ang: 0.5 },
            );
          dez.hold('key', 'R');
          A.sfx('coin', { v: 0.4 });
          await s.use(w.obj.panel.clone(), 'Open the breaker panel', { goal: 'Find the breaker room', r: 1.8 });
          E.player.frozen = true;
          await s.mini(new Wires({ n: 5, seed: 23, loads: ['Lift', 'Office lock', 'Loading door'], source: 'Turbine 2', title: 'Sub-station 4' }));
          E.player.frozen = false;
          s.lights('cor', false);
          A.sfx('powerdown', { v: 0.7 });
          s.bark('dez', "And that's the corridor lights. That one was *free*.", { whisper: true, e: 'smirk' });
          w.obj.d3.open?.(1.3);
          await s.use(w.obj.ledger.clone(), 'Read the ledger', { goal: "Search Dr. Vale's office", r: 1.9 });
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
          if (!n)
            await s.cut(async () => {
              dez.put(5.6, 0, -3.7, -2.2);
              s.close(dez, { ang: 0.4, d: 0.95, dur: 13, push: 0.3 });
              dez.expr('scared');
              await s.wait(0.8);
              await D('*Assisted*.', { whisper: true, after: 0.8 });
              await D(
                "June. He's been *picking* them. Every October he picks somebody nobody's going to look for, and he walks them down the road.",
                { whisper: true },
              );
              await s.say('june', 'What about Mom?', { radio: true, whisper: true, after: 0.8 });
              dez.expr('sad');
              await D('...That year he was late.', { whisper: true, sad: true, after: 0.8 });
            });
          await s.use(w.obj.lift.clone(), 'Swipe the card', { goal: 'Get to the elevator', r: 1.9 });
          A.sfx('bleep', { v: 0.7 });
          A.sfx('powerup', { v: 0.5 });
          s.stealth = false;
          await s.fadeOut(0.9);
        });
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
        await s.attempt(async (n) => {
          const L = s.hunter({ at: [0.6, 3.4], yaw: PI, state: 'hunt', run: 3.2 });
          L.pos.y = 0;
          E.player.canRun = true;
          E.player.slow = 1;
          A.music('chase', 0.3);
          s.stealth = true;
          june.put(-1.6, 0, -6.2, PI);
          s.play(june);
          E.player.cy = PI;
          june.expr('scared');
          wren.follow = null;
          dez.follow = null;
          if (n) {
            // the others wait a few steps further on, and shout
            wren.put(0.4, 0, -9.4, PI);
            dez.put(-0.4, 0, -9.8, PI);
            await s.fadeIn(0.3);
            s.bark('dez', 'June! This way!', { g: 'yell' });
          }
          s.bg(wren.walk(s.pt([0.4, -21]), 4.4));
          s.bg(dez.walk(s.pt([-0.4, -21.4]), 4.6));
          w.obj.door.open(1.4);
          await s.go('Get out of the shaft', 'door', 1.7);
          w.obj.door.close();
          A.sfx('slam', { v: 1 });
          L.show(false);
        });
        s.stealth = false;
        await s.fadeOut(0.3);
      },
    },
    {
      id: 'seventy-yards',
      who: 'June',
      name: 'Seventy yards',
      run: async (s) => {
        await s.attempt(async (n) => {
          const w = await s.level(() => dam('gate'));
          const june = s.actor('june', 'start', PI / 2),
            wren = s.actor('wren', [-25.2, 0.9], PI / 2),
            dez = s.actor('dez', [-24.6, -0.8], PI / 2);
          const J = (t: string, o: any = {}) => s.say('june', t, o);
          A.music('chase', 0.5);
          s.play(june);
          june.expr('scared');
          const L = s.hunter({ at: [-32, 0], yaw: PI / 2, state: 'hunt', run: 3.65 });
          L.show(false);
          if (!n)
            await s.cut(
              async () => {
                s.shot({ from: [-22.4, 1.2, 1.7], to: [-21.6, 1.25, 1.9], look: [-28.4, 1.3, -0.2], fov: 46, dur: 4, dof: 0 });
                await s.fadeIn(0.3);
                await s.say('dez', "Gate! There's a gate at the far end!", { g: 'point' });
                L.show(true);
                L.pos.set(-30.6, 0, 0.4);
                A.sfx('crash', { v: 1 });
                E.shake = 1.2;
                s.shot({ from: [-25.6, 1.1, 1.9], to: [-25.2, 1.1, 2.0], look: [-31, 2.4, 0.2], fov: 52, dur: 2.4, dof: 0 });
                await s.wait(1.5);
              },
              { skip: false },
            );
          else {
            L.show(true);
            L.pos.set(-31, 0, 0);
            await s.fadeIn(0.3);
          }
          L.set('hunt');
          s.stealth = true;
          s.bg(wren.walk(s.pt([28.6, 1.2]), 4.35));
          s.bg(dez.walk(s.pt([28.9, -1.4]), 4.5));
          const cl = [...w.lights].filter((l: any) => l.tag === 'crest').sort((a: any, b: any) => a.p.x - b.p.x);
          s.hook(() => {
            for (const l of cl)
              if (l.on && l.p.x < L.pos.x + 5) {
                l.on = false;
                A.sfx('pop', { p: l.p, v: 0.6 });
              }
          });
          ui.hint([['run', 'Run']], 4);
          await s.go('Run for the gate', 'truckin', 3.4);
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
        });
      },
    },
  ],
};
