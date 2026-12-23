import * as THREE from 'three';
import { E } from '../core/engine';
import { A } from '../core/audio';
import { ui } from '../ui/ui';
import { V, PI, lerp, clamp, damp } from '../core/util';
import type { Episode } from './director';
import { Bike } from '../actors/actor';
import { Truck } from '../actors/truck';
import { folk } from '../actors/cast';
import { shore } from '../levels/shore';
import { town } from '../levels/town';
import { house } from '../levels/house';
import { station } from '../levels/station';
import { board } from '../kit/signs';
import { car, chat, glide, lampAt, near, sit, stand, tag, thing, when } from './kit';
import { tripCable } from '../play/chase';
import { Bearing, Chart, Hum, Winch, Wires } from './mini';
import { Moths } from '../gfx/fx';
import { mat } from '../gfx/materials';
export const EP3: Episode = {
  n: 3,
  title: 'Dead Air',
  date: 'Wednesday 22 October 1986',
  blurb: 'If Toby has a signal, Toby has an address.',
  scenes: [
    {
      id: 'one-coat-hanger',
      who: 'Dez',
      name: 'One coat hanger',
      run: async (s) => {
        const w = await s.level(() => station('day'));
        const dez = s.actor('dez', 'tableL'),
          june = s.actor('june', 'couch'),
          wren = s.actor('wren', 'tableR'),
          vic = s.actor('vic', 'booth');
        sit(s, june, 'couch', -PI / 2);
        wren.put(5.75, 0, 2.5, -2.4);
        vic.put(1.6, 0, -0.35, 1.2);
        A.music('town', 2);
        const D = (t: string, o: any = {}) => s.say('dez', t, o),
          W = (t: string, o: any = {}) => s.say('wren', t, o),
          J = (t: string, o: any = {}) => s.say('june', t, o);
        await s.cut(async () => {
          s.shot({ from: [2.75, 1.9, 0.9], to: [2.9, 1.75, 1.1], look: [5.1, 0.85, 3.2], fov: 46, dur: 11 });
          await s.fadeIn(1.4);
          await s.title(EP3);
          s.close(dez, { ang: 0.4, dur: 9 });
          await D("A signal's just a direction you haven't measured yet.", { to: june });
          await J('You read that on something.', { to: dez });
          await D("On a *cereal box*. It's still true.", { e: 'smirk' });
          s.two(dez, june, { side: 1, dur: 9 });
          await D(
            "A radio with a normal antenna hears everything from everywhere. But a *loop* goes deaf in one direction. Turn it till Toby disappears, and that's where he is.",
            { to: june, g: 'point' },
          );
          s.close(june, { ang: -0.4, dur: 6 });
          await J('You find him by making him go quiet.', { to: dez, after: 0.6 });
          await J("That'd be a first.", { e: 'sad' });
        });
        s.play(dez);
        stand(dez);
        s.pov('dez', 'Twelve. Maps everything. Trusts circuits more than people.');
        ui.hint([['use', 'Pick up']], 6);
        for (const a of [june, wren, vic]) a.lookAt(null);
        await s.all(
          [
            {
              at: 'rack',
              label: 'Take a record crate',
              r: 1.6,
              h: 0.6,
              f: () => {
                chat(s, [
                  ['vic', "That crate's got polkas in it."],
                  ['dez', 'Not any more.'],
                  ['vic', "I'm not even *mad*.", { e: 'smirk' }],
                ]);
              },
            },
            {
              at: 'lobby',
              label: 'Take a coat hanger',
              r: 1.7,
              h: 1.5,
              f: () => {
                chat(s, [
                  ['dez', 'Aluminum. Perfect. This is a sixty-cent antenna.'],
                  ['vic', 'That was a forty-dollar *jacket*.'],
                ]);
              },
            },
            {
              at: 'parts',
              label: "Take the old receiver's capacitor",
              r: 1.6,
              h: 0.8,
              f: () => {
                chat(s, [
                  ['wren', 'Is it alive?'],
                  ['dez', "It's a capacitor. It holds a charge."],
                  ['wren', 'So for a *bit*.', { e: 'happy' }],
                ]);
              },
            },
          ],
          (n) => (n === 3 ? 'Find parts for a loop antenna' : n === 2 ? 'Two more parts' : 'One more part'),
        );
        await s.use('table', 'Build it', { goal: 'Take it all to the table', r: 1.7, h: 0.8 });
        await s.cut(async () => {
          dez.put(4.15, 0, 2.35, 0.2);
          wren.put(5.3, 0, 2.55, -0.5);
          s.two(dez, wren, { side: 1, dur: 10 });
          await D('Hold this end. Tell me about the thing with the light.', { to: wren });
          wren.expr('neutral');
          await W('There are rules. I worked them out. I wrote them on the blackboard for whoever came next.', { to: dez });
          s.close(wren, { ang: 0.35, d: 0.95, dur: 24, push: 0.3 });
          await W('One. It counts us. It always knows how many.', { after: 0.4 });
          await W('Two. Warm lights lie.', { after: 0.4 });
          await W('Three. It hates bells. Anything with one clean note.', { after: 0.4 });
          await W('Four.', { after: 0.9, e: 'sad' });
          s.close(dez, { ang: -0.35, d: 0.95, dur: 6 });
          await D("What's four?", { to: wren, e: 'worried' });
          s.close(wren, { ang: 0.2, d: 0.9, dur: 7 });
          await W("Don't sit down.", { sad: true, after: 1 });
        });
        await s.mini(new Wires({ n: 4, seed: 7, loads: ['Loop', 'Needle'], source: 'Battery', title: 'Direction finder' }));
        dez.hold('loop', 'R', 'loop');
        A.sfx('powerup', { v: 0.5 });
        await s.cut(async () => {
          A.music(null, 2);
          june.an.mode = 'loco';
          june.put(3.2, 0, 2.0, 0.9);
          s.close(dez, { ang: -0.35, d: 0.95, dur: 6 });
          await D("Okay. It's listening. What we need is a test signal. Something steady.", { e: 'happy' });
          s.close(wren, { ang: -0.35, d: 0.95, dur: 6 });
          wren.expr('happy');
          await W('I can do steady.', { to: dez, after: 0.3 });
          A.sfx('hum5', { v: 0.6 });
        });
        s.goal('Hold the note with Wren');
        await s.mini(new Hum({ need: 4.2, hard: 0.55 }));
        await s.cut(async () => {
          A.sfx('glass', { v: 1 });
          for (const a of [dez, june, wren]) {
            a.expr('surprised');
            a.do('flinch');
          }
          s.two(dez, wren, { side: 1, dur: 5 });
          await s.wait(1.6);
          await s.say('vic', 'That was my good *glass!*', { to: wren, name: 'Vic' });
          s.close(wren, { ang: 0.3, d: 0.95, dur: 5 });
          await W("Sorry. Da says I'm a hazard to stemware.", { e: 'smirk' });
          s.close(june, { ang: 0.4, d: 0.95, dur: 7 });
          june.expr('smirk');
          await J("That thing's head. The lamp. Is that *glass?*", { to: wren, after: 0.6 });
          s.close(dez, { ang: -0.35, d: 1, dur: 6 });
          await D("...I'm writing that down.", { e: 'smirk', after: 0.4 });
          await s.fadeOut(1);
        });
      },
    },
    {
      id: 'three-bearings',
      who: 'Vic',
      name: 'Three bearings',
      run: async (s) => {
        const w = await s.level(() => town('dusk'));
        const T = V(-6, 0, 300);
        const vic = s.actor('vic', [-71, -39], 2.6),
          june = s.actor('june', [-72.4, -40.2], 2.4);
        vic.hold('loop', 'R', 'loop');
        A.music('invest', 2);
        const Vq = (t: string, o: any = {}) => s.say('vic', t, o),
          J = (t: string, o: any = {}) => s.say('june', t, o);
        for (const l of [...w.obj.lamps, ...w.obj.main]) l.on = false;
        await s.cut(async () => {
          s.shot({ from: s.up(-66, -34.5, 1.5), to: s.up(-66.8, -35.2, 1.5), look: s.up(-71.6, -39.5, 1.4), fov: 38, dur: 9 });
          await s.fadeIn(1.3);
          await Vq(
            "Dead Air goes out on twenty-five watts tonight. The transmitter's warm, Dez is on the board, and I am standing in a field with a *coat hanger*.",
            { to: june },
          );
          await J("It's sixty cents.", { to: vic });
          await Vq('I *feel* sixty cents.', { e: 'smirk' });
        });
        s.play(vic);
        vic.lookAt(null);
        june.lookAt(null);
        tag(june, vic, 1.6, 0.6);
        s.pov('vic', "Seventeen. Should be asleep. Hasn't been, much.");
        await s.wait(s.fast ? 0.05 : 0.8);
        const b1 = await s.mini(new Bearing(T, 'Station'));
        s.bark('june', `${b1}. Got it.`);
        chat(
          s,
          [
            ['vic', 'Your mom used to call in, you know. To the show.'],
            ['june', 'She *did?*', { e: 'surprised' }],
            ['vic', "Night shift at the clinic. She'd ask for the same song every time and then talk all the way through it."],
            ['june', 'What did she say?'],
            ['vic', "That the lake looked like somebody'd left a light on in it."],
            ['vic', 'I thought it was *pretty*. I said it on air.', { sad: true }],
            ['june', '...When was that?'],
            ['vic', 'The last week of October. Two years ago.', { sad: true }],
          ],
          1,
        );
        await s.go('Second bearing: the town hall', 'hall', 5);
        await s.talkDone(30);
        for (const l of w.obj.main) {
          l.on = true;
        }
        A.sfx('switch', { v: 0.6 });
        const b2 = await s.mini(new Bearing(T, 'Town hall'));
        s.bark('june', `${b2}. They\'re going to cross. I can *see* it.`);
        await s.wait(s.fast ? 0.05 : 1);
        for (const l of w.obj.lamps) l.on = true;
        chat(
          s,
          [
            ['vic', 'What do you do with all those tapes?'],
            ['june', "There's a contest. Sounds of Home. First prize is a real microphone."],
            ['vic', 'And?'],
            ['june', "And I've got forty hours of tape, and he's on every single one of them.", { sad: true }],
            ['june', 'I kept asking him to be quiet.', { sad: true }],
            ['vic', "Hey. That's what we're *listening* for."],
          ],
          1,
        );
        await s.go('Last bearing: the end of the pier', 'pier', 4);
        await s.talkDone(30);
        const b3 = await s.mini(new Bearing(T, 'Pier'));
        void b3;
        await s.cut(async () => {
          const p = s.pt('pier');
          vic.follow = june.follow = null;
          vic.put(p.x - 0.5, p.y, p.z - 0.4, 0.4);
          june.put(p.x + 0.7, p.y, p.z - 0.6, -0.5);
          s.two(vic, june, { side: 1, dur: 5 });
          await J('Give me the pencil.', { to: vic });
        });
        await s.mini(new Chart(3));
        await s.cut(async () => {
          A.music('dread', 3);
          const p = s.pt('pier');
          s.close(june, { ang: 0.4, d: 1, dur: 6 });
          june.expr('worried');
          await J("That's the middle of the lake.");
          s.close(vic, { ang: -0.4, d: 1.05, dur: 6 });
          await Vq('How deep is it there?', { to: june, e: 'worried' });
          s.close(june, { ang: 0.4, d: 0.95, dur: 6 });
          await J("Ninety feet. It's right on top of the old church.", { after: 0.6 });
          const L = lampAt(w, [T.x + 8, 1.6, 150], '#ffb060', 0, 10, 0, 3);
          L.h.scale.setScalar(7);
          (L.h.material as any).opacity = 0;
          s.shot({
            from: [p.x + 0.4, p.y + 1.55, p.z - 3.4],
            to: [p.x + 0.4, p.y + 1.5, p.z - 2.6],
            look: [p.x + 0.6, 1.5, 150],
            fov: 34,
            fovTo: 26,
            dur: 8,
            dof: 0.2,
          });
          vic.lookAt(V(T.x, 1, 150));
          june.lookAt(V(T.x, 1, 150));
          vic.face(0);
          june.face(0);
          await s.wait(1.6);
          s.bg(
            glide(s, 2.4, (k) => {
              (L.h.material as any).opacity = k;
            }),
          );
          A.sfx('deepbell', { v: 0.5, rev: 1 });
          await s.wait(2.6);
          await Vq('June. Is that a *boat?*', { whisper: true });
          await J("There aren't any moths out there to ask.", { whisper: true, after: 0.6 });
          (L.h.material as any).opacity = 0;
          A.sfx('switch', { v: 0.4, rev: 0.8 });
          await s.wait(1.4);
          await s.fadeOut(1);
        });
      },
    },
    {
      id: 'shoreline-road',
      who: 'Ray',
      name: 'Shoreline Road',
      run: async (s) => {
        const w = await s.level(() => town('night'));
        const tr = new Truck().add(w);
        tr.put(-28, 0.05, 41.4, PI / 2);
        tr.lights(true);
        const ray = s.actor('ray', [-28, 38], 0);
        ray.root.visible = false;
        E.player.drive(tr);
        tr.maxV = 12;
        A.music('drive', 2);
        const R = (t: string, o: any = {}) => s.say('ray', t, o),
          Vq = (t: string, o: any = {}) => s.say('vic', t, { radio: true, name: 'The truck radio', ...o });
        for (const x of [-10, 6]) car(w, 'wagon', x < 0 ? '#5a6a74' : '#8a5a3a', x, 36.4, PI / 2);
        await s.cut(async () => {
          const p = tr.root.position;
          s.shot({ from: [p.x + 7, 1.2, p.z - 3], to: [p.x + 7.6, 1.15, p.z - 2.6], look: [p.x, 1.35, p.z], fov: 38, dur: 8, dof: 0.3 });
          await s.fadeIn(1.2);
          A.sfx('start', { v: 0.6 });
          await R("Third time round. He's cold, he's mad at his sister, he's sitting under somebody's porch.");
          await R("That's all this is.", { sad: true, after: 0.3 });
        });
        s.pov('ray', 'Thirty-nine. Drives the tow truck. Has left a light on for two years.');
        ui.hint(
          [
            ['W', 'Accelerate'],
            ['A', 'Left'],
            ['D', 'Right'],
            ['S', 'Brake'],
          ],
          9,
        );
        chat(
          s,
          [
            [
              'vic',
              "It's twenty to twelve and this is Dead Air. That one was for everybody out looking tonight. Porch lights on, please, Marrow. All of you.",
            ],
            ['ray', "Mine's on.", { after: 0.6 }],
            ['vic', "This next one's an old request. She used to ask for it every Thursday."],
            ['ray', "Don't.", { sad: true }],
            ['vic', "She'd talk all the way through it. So. Linnea. Wherever you're listening."],
            ['ray', "...Don't play that.", { sad: true, after: 1 }],
          ],
          1.4,
        );
        /* a man who is looking for a boy does not hurry, and what is said on the radio is said before the end of the road */
        const slow = s.hook(() => (tr.maxV = clamp((113 - tr.root.position.x) / Math.max(0.1, s.talkLeft - 5), 6.5, 12)));
        await s.go('Drive Shoreline Road to the end', [122, 41.5], 9, { ride: true } as any);
        slow();
        tr.maxV = 0;
        await s.talkDone(16);
        await s.cut(async () => {
          const p = tr.root.position;
          s.shot({ from: [p.x - 5, 2.0, p.z - 5.5], to: [p.x - 4.4, 2.0, p.z - 5], look: [p.x + 4, 1.6, p.z + 14], fov: 40, dur: 7, dof: 0.2 });
          const L = lampAt(w, [p.x + 26, 1.5, 128], '#ffb060', 0, 8, 6, 3);
          (L.h.material as any).opacity = 0;
          s.bg(
            glide(s, 2, (k) => {
              (L.h.material as any).opacity = k;
            }),
          );
          A.sfx('deepbell', { v: 0.35, rev: 1 });
          await s.wait(2.4);
          await R('What the hell is that?', { whisper: true, after: 0.6 });
          await R("There's nobody out there. There's nobody *out* there.", { whisper: true, after: 0.3 });
        });
        await s.fadeOut(0.8);
      },
    },
    {
      id: 'on-the-line',
      who: 'Ray',
      name: 'Something on the line',
      run: async (s) => {
        const w = await s.level(() => shore('night'));
        const g = (x: number, z: number) => w.phys.ground(x, z, 5);
        const tr = new Truck().add(w);
        tr.put(-9.4, g(-9.4, -6.6), -6.6, PI);
        tr.lights(true);
        tr.beaconOn = true;
        w.phys.box(-9.4, -6.6, 2.1, 5.6, -1, 2, 0, { nocam: true });
        lampAt(w, [-9.4, g(-9.4, -4.4) + 2.7, -4.3], '#ffe6bc', 46, 15, 0.5, 2.4);
        const ray = s.actor('ray', [-5.6, -6.2], 0);
        const R = (t: string, o: any = {}) => s.say('ray', t, o);
        const DX = s.pt('dock');
        const far = V(DX.x + 1, 1.4, 60),
          L = lampAt(w, far, '#ffb060', 30, 14, 5, 3);
        A.music('dread', 3);
        await s.cut(async () => {
          const hy = ray.headPos().y;
          s.shot({
            from: V(-4.6, hy + 0.35, -10.6),
            to: V(-4.95, hy + 0.28, -10.1),
            look: V(-8.4, hy - 0.1, 2),
            fov: 36,
            dur: 8,
            dof: 0.2,
            range: 5,
          });
          await s.fadeIn(1.2);
          await R('Hey! HEY! You all right out there?', { g: 'yell', to: far });
          await s.wait(1.6);
          A.sfx('loon', { v: 0.4, rev: 1 });
          s.close(ray, { ang: -0.4, d: 1.1 });
          await R("Okay. I'll throw you a line.", { after: 0.2 });
        });
        s.play(ray);
        const hook = V(tr.root.position.x, g(-9.4, -3.4) + 1.35, -3.5);
        await s.use(hook, 'Take the hook', { goal: 'Take the cable off the truck', r: 2.1 });
        A.sfx('winch', { v: 0.6 });
        const cab = new THREE.Mesh(new THREE.BufferGeometry(), mat(null, { rough: 0.5, metal: 0.6 }));
        (cab.material as any).color?.set?.('#8a8a84');
        w.scene.add(cab);
        let end = () => ray.B.bones.haR.getWorldPosition(V());
        const drawCab = () => {
          const a = V(hook.x, hook.y + 0.15, hook.z),
            b = end(),
            m = a.clone().lerp(b, 0.5);
          m.y -= Math.min(1.2, a.distanceTo(b) * 0.06);
          cab.geometry.dispose();
          cab.geometry = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, m, b), 20, 0.014, 5);
        };
        s.hook(drawCab);
        await s.go('Carry the hook out along the dock', 'dock', 1.6);
        const sink = V(DX.x + 0.6, -0.4, DX.z + 11);
        await s.use('dock', 'Throw the hook', { r: 2, h: 1, g: 'pull' });
        let ft = 0;
        const from = end();
        end = () => {
          const k = clamp(ft / 0.9);
          return from
            .clone()
            .lerp(sink, k)
            .setY(lerp(from.y, sink.y, k) + Math.sin(k * PI) * 2.6);
        };
        s.hook((dt) => {
          ft += dt;
        });
        await s.wait(0.9);
        A.sfx('splash', { v: 0.8, p: sink });
        await s.wait(1);
        A.sfx('winch', { v: 0.7, p: hook });
        s.bark('ray', "Got something. That's not a *boat*. That's *heavy*.", { e: 'worried' });
        await s.go('Get back to the winch', [-7.0, -4.2], 1.6);
        const signG = thing(w, V(-9.2, -1.6, 9), (b) => {
          board(b, 0, 1.35, 0.02, 2.3, 1.05, 'Old Marrow', { sub: 'pop. 36', bg: '#9aa68c', fg: '#22302a', frame: '#4a4434', age: 4 });
          b.use(mat('plank'), '#4c5444');
          for (const q of [-0.9, 0.9]) b.box(q, -0.4, -0.05, 0.12, 2.2, 0.1);
        });
        signG.rotation.order = 'YXZ';
        signG.rotation.set(-1.18, PI + 0.14, 0);
        let pull = 0;
        end = () => V(-9.2, lerp(-1.2, g(-9.2, 1.4) + 0.6, pull), lerp(sink.z, 1.6, pull));
        s.hook(() => {
          signG.position.set(-9.2, lerp(-2.4, g(-9.2, 2.2) - 0.05, pull), lerp(sink.z, 2.4, pull));
        });
        E.player.frozen = true;
        ray.face(0.2);
        A.music('invest', 1);
        s.goal('Reel it in');
        await s.mini(
          new Winch({
            len: 26,
            hard: 1.1,
            at: [
              [
                0.35,
                () => {
                  A.sfx('thud', { v: 0.8 });
                  E.shake = 0.4;
                  s.bark('ray', 'Come on. *Come* on.');
                },
              ],
              [
                0.68,
                () => {
                  A.sfx('lampstep', { v: 0.6 });
                  E.shake = 0.8;
                  tr.root.position.z += 0.5;
                  s.bark('ray', "It's pulling *back!*", { e: 'scared' });
                },
              ],
            ],
          }),
        );
        s.bg(
          glide(s, 1.6, (k) => {
            pull = k;
          }),
        );
        await s.wait(1.7);
        E.player.frozen = false;
        await s.cut(async () => {
          A.music(null, 1);
          A.sfx('drip');
          ray.put(-7.8, g(-7.8, -0.6), -0.6, -0.5);
          const q = V(-9.2, g(-9.2, 2.4) + 0.6, 2.6);
          ray.lookAt(q);
          s.shot({
            from: V(q.x + 0.5, q.y + 2.0, q.z - 2.3),
            to: V(q.x + 0.3, q.y + 1.75, q.z - 1.9),
            look: V(q.x, q.y - 0.1, q.z + 0.5),
            fov: 42,
            dur: 7,
            range: 1.8,
          });
          await s.wait(1.6);
          await R('Old Marrow.', { after: 0.3 });
          await R('Population thirty-six.', { after: 0.6, e: 'worried' });
          s.close(ray, { ang: 0.4, d: 1.05, dur: 8 });
          await R('My dad had a picture of this sign. It said two hundred and *fourteen*.', { after: 0.8 });
          L.to(V(DX.x + 0.7, 2.6, 22));
          L.h.scale.setScalar(1.4);
          L.i = 45;
          A.sfx('chime', { v: 0.3, r: 0.6, rev: 1 });
          await s.wait(0.7);
          await s.say('linnea', 'Ray?', { name: 'Out on the water', after: 1 });
          ray.expr('surprised');
          await s.wait(0.6);
          s.close(ray, { ang: -0.3, d: 0.9, dur: 6, push: 0.3 });
          await R('...Lin?', { whisper: true, after: 0.6 });
          await s.say('linnea', 'You left the light on.', { name: 'Out on the water', after: 0.8 });
        });
        const H = s.hunter({ at: [DX.x + 0.7, 26], yaw: PI, state: 'post', run: 3.5, walk: 1.5 });
        H.target = null;
        H.pos.y = -1.2;
        L.on = false;
        L.h.visible = false;
        H.look.set(DX.x, 1.5, 0);
        H.state = 'script';
        s.stealth = false;
        E.player.canRun = false;
        E.player.slow = 0.62;
        ray.expr('sad');
        A.music('sad', 2);
        let told = false;
        s.goal('Go to her');
        when(
          s,
          () => E.player.pos.z > 2 && E.player.pos.x < -11,
          () => {
            s.bark('linnea', "It's so cold, love. Come and turn it off.", { name: 'Out on the water' });
          },
        );
        await s.go('Go to her', [DX.x, 6.6], 1.8);
        if (!told) {
          told = true;
        }
        await s.cut(
          async () => {
            A.music(null, 0.8);
            const p = ray.pos.clone();
            ray.face(0);
            s.close(ray, { ang: 0.3, d: 0.95, dur: 7 });
            await s.wait(0.8);
            ray.expr('worried');
            await R("Two years I've been changing that bulb.", { whisper: true });
            await R("Every night. It's *thick* with them. I sweep them up in the morning.", { whisper: true, after: 0.5 });
            const h = H.head.getWorldPosition(V());
            s.shot({
              from: V(p.x + 0.5, p.y + 1.7, p.z - 1.6),
              to: V(p.x + 0.5, p.y + 1.66, p.z - 0.9),
              look: h,
              fov: 34,
              fovTo: 22,
              dur: 6,
              dof: 0.2,
            });
            await s.wait(2.2);
            s.close(ray, { ang: -0.2, d: 0.85, dur: 4 });
            await R('Where are the *moths*, Lin?', { after: 0.8 });
            A.sfx('creak', { v: 1, r: 0.4, rev: 0.8 });
            H.set('search');
            await s.wait(0.9);
            H.set('hunt');
            A.sfx('lamphunt', { v: 1 });
            E.shake = 0.8;
            ray.expr('scared');
            s.shot({ from: V(p.x - 0.5, p.y + 1.2, p.z - 1.4), look: H.head.getWorldPosition(V()), fov: 48, dur: 1.4, dof: 0 });
            await s.wait(1.1);
          },
          { skip: false },
        );
        /* his own act: the cable that is still caught on the sign. Let it run, and pull it tight as the thing steps across */
        const g0 = g(-7.8, -4.4);
        await s.steps(() => {
          const H2 = s.hunter({ at: [DX.x + 0.5, 17], yaw: PI, state: 'hunt' });
          H2.pos.y = 0.2;
          E.player.canRun = true;
          E.player.slow = 1;
          E.player.cy = PI;
          cab.visible = false;
          A.music('chase', 0.4);
        }, [
          {
            id: 'winch',
            tip: [['ray', "The cable's still on the sign. Get to the *lever*.", { whisper: true }]],
            at: [DX.x, DX.y, 6.6],
            yaw: PI,
            run: async (n) => {
              if (!n) ui.hint([['run', 'Run']], 5);
              await tripCable(s, {
                L: s.lamp!,
                a: () => V(hook.x, hook.y + 0.15, hook.z),
                b: end,
                lever: [-7.8, g0, -4.4],
                round: [
                  [-7.6, g0, -4.6],
                  [-7.5, g(-7.5, -10.4), -10.4],
                  [-11.4, g(-11.4, -10.4), -10.4],
                  [-11.4, g(-11.4, -2.6), -2.6],
                ],
                say: {
                  out: [
                    ['ray', 'Come on, then.', { whisper: true, e: 'scared' }],
                    ['ray', 'One more time.', { whisper: true, e: 'scared' }],
                  ],
                  early: [
                    ['ray', 'Too soon. It *saw* it.', { e: 'scared' }],
                    ['ray', 'Wait for the *foot*, Ray.', { e: 'scared' }],
                  ],
                  late: [['ray', "It's *across*.", { e: 'scared' }]],
                },
              });
              const horn = V(-8.3, g(-8.3, -7.6) + 1.25, -7.6);
              s.bark('ray', 'Stay down. *Stay* down.', { e: 'scared' });
              await s.use(horn, 'Lean on the horn', { goal: 'Get to the horn', r: 2.1 });
              A.sfx('horn', { v: 1 });
              E.shake = 0.5;
              s.lamp!.trip(2.2);
              s.stealth = false;
            },
            end: () => {
              s.hunter({ at: [-9.4, -6.8], yaw: PI, state: 'hunt' }).trip(2.2);
              s.stealth = false;
              A.sfx('horn', { v: 1 });
            },
            say: [
              ['ray', 'It takes *steps*. So give it something to step on.', { whisper: true }],
              ['ray', 'Let it run. Wait. *Then* pull.', { whisper: true }],
            ],
          },
        ]);
        await s.cut(async () => {
          const H3 = s.lamp!;
          A.music(null, 1);
          const p = H3.pos.clone();
          s.shot({ from: s.up(-6.4, -8.6, 1.9), to: s.up(-6.2, -8.8, 1.9), look: V(p.x, p.y + 2.2, p.z), fov: 44, dur: 4, dof: 0 });
          await s.wait(2.2);
          H3.show(false);
          A.sfx('splash', { v: 1 });
          tr.beaconOn = false;
          await s.wait(1.4);
          ray.put(-7.7, g(-7.7, -8.6), -8.6, 0.3);
          ray.an.hunch = 0.4;
          s.close(ray, { ang: 0.4, d: 1.1, dur: 9, push: 0.2 });
          await s.wait(1.2);
          await R('It had her *voice*.', { sad: true, after: 1 });
          await R("It's got my boy.", { after: 1.2 });
          ray.an.hunch = 0;
          await s.fadeOut(1.2);
        });
      },
    },
    {
      id: 'third-plate',
      who: 'Ray',
      name: 'The third plate',
      run: async (s) => {
        const w = await s.level(() => house('night'));
        s.lights('lamps', true);
        const ray = s.actor('ray', 'walk', PI),
          june = s.actor('june', [0.9, 0, 1.2], 0),
          wren = s.actor('wren', [-0.1, 0, 0.2], 0);
        const R = (t: string, o: any = {}) => s.say('ray', t, o);
        A.music('hope', 3);
        await s.wait(0.2);
        s.play(ray);
        await s.fadeIn(1.2);
        await s.use(V(0.6, 1.1, 5.0), 'Go in', { goal: 'Go home', r: 1.6 });
        await s.cut(async () => {
          w.obj.front.snap(1.5);
          ray.put(0.55, 0, 3.4, PI);
          s.shot({ from: [-0.35, 1.5, -0.9], to: [-0.25, 1.48, -0.6], look: [0.5, 1.45, 4], fov: 44, dur: 7 });
          await s.wait(0.6);
          await s.say('june', "Dad. There's somebody you need to meet, and you need to not say anything till I'm finished.", { to: ray });
          s.close(ray, { ang: 0.4, d: 1.1, dur: 5 });
          ray.lookAt(wren);
          await s.wait(1.2);
          s.close(wren, { ang: -0.3, d: 1, dur: 6 });
          await s.say('wren', "I'm sorry about your bread.", { to: ray, after: 0.4 });
          s.close(ray, { ang: 0.3, d: 0.95, dur: 12, push: 0.25 });
          await R('Is my boy alive?', { to: wren, after: 0.4 });
          s.close(wren, { ang: -0.3, d: 0.9, dur: 6 });
          await s.say('wren', 'Yes. He never stops talking. That helps.', { e: 'happy' });
          s.close(ray, { ang: 0.3, d: 0.9, dur: 8 });
          await s.wait(1.1);
          await R('Is my wife?', { sad: true, after: 1 });
          s.close(wren, { ang: -0.25, d: 0.88, dur: 8 });
          wren.expr('sad');
          await s.wait(0.8);
          await s.say('wren', "I don't know all the grown-ups. They go quiet. They sit down.", { sad: true, after: 0.6 });
          s.close(june, { ang: 0.4, d: 0.95, dur: 6 });
          june.expr('surprised');
          await s.say('june', 'Dad? What do you mean, *is Mom?*', { to: ray, after: 0.8 });
          s.two(ray, june, { side: -1, dur: 9 });
          ray.do('low');
          await s.wait(0.6);
          await R('I think I heard her tonight, June.', { to: june, sad: true, after: 0.6 });
          await R("And I think it *wasn't* her. And that's how it got her, too.", { sad: true, after: 0.8 });
          ray.do('hug');
          june.do('hug');
          await s.wait(2);
          s.shot({
            from: [w.obj.bulb.x + 0.7, w.obj.bulb.y - 0.2, w.obj.bulb.z + 1.6],
            to: [w.obj.bulb.x + 0.9, w.obj.bulb.y - 0.25, w.obj.bulb.z + 2.4],
            look: w.obj.bulb.clone(),
            fov: 34,
            dur: 6,
          });
          await s.wait(3);
          await s.fadeOut(1.6);
        });
      },
    },
  ],
};
void Bike;
void folk;
void Moths;
void damp;
void stand;
