import * as THREE from 'three';
import { E } from '../core/engine';
import { A } from '../core/audio';
import { ui } from '../ui/ui';
import { V, PI, lerp, clamp, rng } from '../core/util';
import type { Episode } from './director';
import { Bike, prop } from '../actors/actor';
import { Truck } from '../actors/truck';
import { folk, plaid, plain } from '../actors/cast';
import type { Look } from '../actors/character';
import { shore } from '../levels/shore';
import { town } from '../levels/town';
import { house, houseLife } from '../levels/house';
import { station } from '../levels/station';
import { car, chat, decal, glide, inspect, near, sit, stand, tag, when } from './kit';
import { Hold, Tuner } from './mini';
import { patrol, Watcher } from './stealth';
import { mat } from '../gfx/materials';
/** somebody from down the road in a hunting coat and a cap, out with a flashlight */
const NEIGHBOR = (seed: number, c: string): Look => ({
  ...folk(seed),
  age: 48,
  h: 1.8,
  lod: 0.7,
  seed,
  fem: 0,
  build: 1.1,
  belly: 0.03,
  lips: '#b5695c',
  skirt: undefined,
  scarf: undefined,
  hair: { s: 'short', c: '#6b5a48' },
  hat: { s: 'cap', c, c2: '#3a3028' },
  jacket: {
    p: plaid(c, '#1c1817', '#1c1817', 9, 6),
    sp: plaid(c, '#1c1817', '#1c1817', 5, 5),
    fit: 0.7,
    open: 0.3,
    collar: 'flat',
    collarC: '#2a2420',
    hem: 0,
  },
  pants: { p: plain('#4c4438'), fit: 0.4 },
  shoes: { c: '#2a1c14', t: 'boot' },
});
/** what they call to each other while they look. They have been at it since yesterday evening */
const CALLS: [string, string][] = [
  ['near2', 'Toby? You in there, bud?'],
  ['near2', 'Check the shed.'],
  ['near1', 'I *checked* the shed.'],
  ['near2', 'Check it again, then.'],
  ['near1', "He's asleep somewhere. Kids sleep anywhere."],
  ['near2', '...Yeah.'],
  ['near1', '*Toby!*'],
];
export const EP2: Episode = {
  n: 2,
  title: 'The Bicycle',
  date: 'Tuesday 21 October 1986',
  blurb: 'It went missing fourteen hours ago. It has been under water for thirty-five years.',
  scenes: [
    {
      id: 'fourteen-hours',
      who: 'Ada',
      name: 'Fourteen hours',
      run: async (s) => {
        const w = await s.level(() => shore('grey')),
          g = (x: number, z: number) => w.phys.ground(x, z, 5);
        const ada = s.actor('ada', [1.5, -14], 0),
          gil = s.actor('gil', [-1.2, -4.6], 0);
        car(w, 'cruiser', '#22312c', 4.6, -17, PI * 0.96);
        car(w, 'cruiser', '#22312c', -4.6, -21, 0.15);
        A.music('sad', 2);
        decal(
          w,
          [-0.7, -1.4],
          [0.11, 4.2],
          0.12,
          (c, W, H) => {
            const R = rng(12);
            const gr = c.createLinearGradient(0, 0, W, 0);
            gr.addColorStop(0, 'rgba(120,100,76,0)');
            gr.addColorStop(0.3, 'rgba(120,100,76,.5)');
            gr.addColorStop(0.7, 'rgba(120,100,76,.5)');
            gr.addColorStop(1, 'rgba(120,100,76,0)');
            c.fillStyle = gr;
            c.fillRect(0, 0, W, H);
            for (let y = 2; y < H; y += 9) {
              const q = 0.45 + 0.5 * R(),
                f = R() < 0.12 ? 0.25 : 1;
              c.fillStyle = `rgba(158,134,102,${(q * f).toFixed(2)})`;
              for (const e of [-1, 1]) {
                c.beginPath();
                c.moveTo(W / 2 + e * W * 0.04, y);
                c.lineTo(W / 2 + e * W * 0.36, y + 5);
                c.lineTo(W / 2 + e * W * 0.36, y + 9.5);
                c.lineTo(W / 2 + e * W * 0.04, y + 4.5);
                c.fill();
                if ((y / 9) % 2 < 1) c.fillRect(W / 2 + e * W * 0.41 - 1.5, y + 3, 4, 5);
              }
            }
          },
          { op: 0.9 },
        );
        for (let i = 0; i < 6; i++)
          decal(
            w,
            [1.35 + (i % 2) * 0.17, -4.4 + i * 0.55],
            [0.1, 0.22],
            0.05,
            (c, W, H) => {
              c.fillStyle = 'rgba(172,146,110,.95)';
              c.beginPath();
              c.ellipse(W / 2, H * 0.32, W * 0.42, H * 0.3, 0, 0, 7);
              c.ellipse(W / 2, H * 0.8, W * 0.32, H * 0.17, 0, 0, 7);
              c.fill();
              c.globalCompositeOperation = 'destination-out';
              for (let y = 0; y < H; y += 8) c.fillRect(0, y, W, 2.4);
            },
            { op: 0.75 },
          );
        const tp = V(-3.5, g(-3.5, -2.4) + 0.045, -2.4),
          t = prop('torch');
        t.position.copy(tp);
        t.rotation.set(PI / 2, 0.8, 0);
        t.traverse((o: any) => {
          if (o.isMesh) o.material = mat('rust');
        });
        w.scene.add(t);
        await s.cut(async () => {
          s.shot({ from: [14, 6.5, -24], to: [10, 5.2, -18], look: [-1, 1.2, 4], fov: 40, dur: 10, dof: 0.1 });
          s.bg(s.walk(ada, [0.6, -5.4], 1.25, false));
          await s.fadeIn(1.6);
          await s.title(EP2);
          s.two(gil, ada, { side: -1, dur: 9 });
          gil.face(ada);
          await s.wait(0.5);
          await s.say('gil', 'Fourteen hours, Chief.', { to: ada });
          await s.say('ada', 'Fourteen hours and ten minutes.', { to: V(0, 0, 12) });
          s.close(gil, { ang: -0.4 });
          await s.say('gil', "Dive team's coming from Marquette. They said noon.", { to: ada });
          s.close(ada, { ang: 0.4, dur: 8 });
          await s.say('ada', "Then we've got till noon to find him somewhere *dry*.", { to: gil });
        });
        s.play(ada);
        s.pov('ada', "Forty-six. Chief of police. Grew up in a town that isn't there.");
        s.bg(s.walk(gil, 'ramp', 1.4));
        A.music('invest', 3);
        await s.all(
          [
            {
              at: [-0.7, -1.6],
              label: 'Look at the track',
              r: 1.9,
              h: 0.1,
              f: () =>
                inspect(s, V(-0.7, g(-0.7, -1.2) + 0.02, -1.2), [
                  ['ada', "One wheel. Knobbly. A boy's bike."],
                  ['ada', 'Straight down the middle of the road and into the lake. No skid. No wobble.', { after: 0.2 }],
                  ['ada', "He wasn't riding it. He was *walking* it.", { e: 'worried' }],
                ]),
            },
            {
              at: [1.4, -3],
              label: 'Look at the prints',
              r: 1.7,
              h: 0.1,
              f: () =>
                inspect(s, V(1.45, g(1.45, -2.9) + 0.02, -2.9), [
                  ['ada', 'Size three sneaker. Heel down, toe down. Easy as you like.'],
                  ['ada', "You don't walk like that into cold water. You walk like that up somebody's front *path*.", { e: 'worried' }],
                ]),
            },
            {
              at: [tp.x, tp.y, tp.z],
              label: 'Pick up the flashlight',
              r: 1.8,
              f: async () => {
                await inspect(
                  s,
                  tp,
                  [
                    ['ada', 'Hockey tape on the handle. T. M.'],
                    ['ada', 'The batteries have burst. Green all through.'],
                    ['ada', 'That takes *years*.', { after: 0.5 }],
                  ],
                  { d: 0.7, h: 0.4 },
                );
                t.visible = false;
              },
            },
          ],
          (n) => (n === 3 ? 'Read the shoreline' : n === 2 ? 'Two more signs' : 'One more'),
        );
        A.sfx('winch', { v: 0.5, p: s.pt('ramp') });
        s.bark('gil', "Chief! The hook's caught something!", { g: 'wave' });
        const bk = new Bike('#c8402c', { rust: true });
        w.scene.add(bk.g);
        bk.put(-9.6, g(-9.6, 0.4) + 0.02, 0.4, 0.5).lay(1);
        bk.g.visible = false;
        const wet = V(-9.6, g(-9.6, 0.4), 0.4);
        await s.go('Go to the boat ramp', 'ramp', 2.6);
        bk.g.visible = true;
        const tr = new Truck().add(w);
        tr.put(-5.6, g(-5.6, -12), -12, 0.3);
        tr.lights(false);
        const ray = s.actor('ray', [-8.2, -7.5], 0);
        await s.cut(async () => {
          A.music(null, 2);
          ada.put(-8.3, g(-8.3, -1.0), -1.0, -0.8);
          gil.put(-10.9, g(-10.9, -0.9), -0.9, 0.7);
          ada.lookAt(wet);
          gil.lookAt(wet);
          A.sfx('drip');
          s.shot({
            from: V(wet.x + 1.9, wet.y + 0.8, wet.z + 1.5),
            to: V(wet.x + 1.5, wet.y + 0.62, wet.z + 1.2),
            look: V(wet.x, wet.y + 0.2, wet.z),
            fov: 38,
            dur: 8,
            range: 1.2,
          });
          await s.wait(1.6);
          await s.say('gil', "That's junk, right? That's been down there since...", { e: 'worried' });
          await s.say('ada', 'Look in the spokes, Gil.');
          s.shot({
            from: [wet.x + 0.62, wet.y + 0.46, wet.z + 0.72],
            to: [wet.x + 0.42, wet.y + 0.34, wet.z + 0.5],
            look: V(wet.x - 0.1, wet.y + 0.1, wet.z - 0.05),
            fov: 30,
            dur: 7,
            range: 0.4,
          });
          await s.wait(1.4);
          await s.say('gil', "It's a hockey card.");
          s.close(ada, { ang: 0.4, d: 1.0, dur: 9, push: 0.2 });
          await s.say('ada', "It's *this season's*.", { after: 1 });
          s.bg(s.walk(ray, [-8.9, -2.4], 2.4, false));
          s.shot({ from: s.up(-10.6, 0.6, 1.5), to: s.up(-10.4, 0.2, 1.52), look: s.up(-8.7, -3.4, 1.45), fov: 40, dur: 8, dof: 0.5 });
          await s.say('ray', 'Is that it? Is that his?', { e: 'scared' });
          await s.wait(0.4);
          ada.face(ray);
          await s.say('ada', 'Ray. Stay up there a minute.', { to: ray, g: 'low' });
          s.close(ray, { ang: 0.35, d: 1.05, dur: 12, push: 0.2 });
          ray.lookAt(wet);
          await s.wait(0.6);
          await s.say('ray', 'I put that bell on it.', { e: 'sad' });
          await s.say('ray', 'I put that bell on it in *June*. It was brand new, Ada. It was *red*.', { sad: true, after: 0.7 });
          A.sfx('chime', { v: 0.7, r: 0.8, rev: 0.6 });
          await s.wait(1.2);
          const vale = s.actor('vale', [-5.4, 2.9 - 4.4], PI / 2);
          vale.put(-5.2, g(-5.2, -1.6), -1.6, 0.2);
          vale.hold('fork', 'R', 'torch');
          ada.lookAt(vale);
          ray.lookAt(vale);
          s.shot({ from: s.up(-3.4, 0.2, 1.55), to: s.up(-3.6, 0.3, 1.58), look: s.up(-5.6, -1.9, 1.5), fov: 36, dur: 8 });
          await s.wait(1.4);
          s.over(ada, vale, { s: -1, dur: 8 });
          await s.say('ada', 'This is a police line. Who are you?', { to: vale });
          vale.face(ada);
          await s.say('vale', 'Conrad Vale. Naval Acoustic Station. I live at the bottom of your dam.', { to: ada });
          await s.say('ada', 'And what are you listening for, Mr. Vale?');
          s.close(vale, { ang: -0.35, dur: 7 });
          await s.say('vale', '*Doctor*. And... the same thing as you, I think. Something out of tune.');
          A.sfx('chime', { v: 0.5, r: 0.8, rev: 0.7 });
          await s.wait(0.6);
          await s.say('vale', 'What time did he go in?', { after: 0.4 });
          s.close(ada, { ang: 0.4, d: 1.0, dur: 6 });
          ada.lookAt(vale);
          await s.say('ada', 'I never said he went in.', { after: 1.3 });
        });
        await s.fadeOut(1.2);
      },
    },
    {
      id: 'toast',
      who: 'June',
      name: 'The fourth one',
      run: async (s) => {
        const w = await s.level(() => house('day'));
        const june = s.actor('june', 'stove'),
          wren = s.actor('wren', 'chairA');
        sit(s, wren, 'chairA');
        june.empty();
        A.music('town', 2);
        await s.cut(async () => {
          s.shot({ from: [-1.6, 1.4, -2.9], to: [-1.9, 1.3, -2.6], look: [-3.5, 0.95, -1.4], fov: 38, dur: 8 });
          await s.fadeIn(1.4);
          wren.lookAt(s.pt('stove').add(V(0, 1.1, 0)));
          await s.wait(1);
          await s.say('wren', "Who's the fourth one for?");
          june.put(-3.75, 0, -2.6, 0.3);
          s.close(june, { ang: 0.3, dur: 6 });
          await s.say('june', "Fern always packs four. There's been three of us for two years.", { to: wren });
          s.close(wren, { ang: -0.35, d: 0.95, dur: 6 });
          await s.wait(0.5);
          await s.say('wren', '...So who *is* it for?', { to: june });
          june.expr('smirk');
          s.two(june, wren, { side: 1, dur: 9 });
          await s.say('june', "You, I guess. It's a pasty. It's got rutabaga in it.", { to: wren });
          await s.say('wren', 'I know what a *pasty* is.', { to: june, e: 'smirk' });
          await s.say('wren', "I haven't eaten since Sunday.");
          await s.say('june', "It's *Tuesday*.");
          await s.say('wren', '...Which one?', { after: 0.8 });
        });
        s.play(june);
        stand(june);
        wren.lookAt(null);
        s.pov('june', 'Twelve. Has not slept. Has a visitor.');
        houseLife(s, { skip: ['calendar', 'tv'] });
        let found = 0;
        const J = (t: string, o: any = {}) => s.say('june', t, o),
          W = (t: string, o: any = {}) => s.say('wren', t, { to: june, ...o });
        await s.all(
          [
            {
              at: [-3.1, 0.95, -3.55],
              label: 'Check her coat',
              r: 1.7,
              f: async () => {
                found++;
                s.bg(
                  inspect(
                    s,
                    V(-3.1, 1.0, -3.7),
                    [
                      ['june', "There's a label sewn in. *W. Calloway. Old Marrow School. Grade Six.*"],
                      ['june', "There isn't an Old Marrow School. There isn't an Old *Marrow*.", { e: 'worried' }],
                      ['wren', "It's the red one across from the church.", { name: 'Wren' }],
                    ],
                    { d: 0.9, h: 0.25 },
                  ),
                );
                await s.until(() => !E.cine && found > 0 && s.t > 0);
                await s.wait(0.2);
              },
            },
            {
              at: [-2.16, 1.55, -3.95],
              label: 'Look at the calendar',
              r: 1.5,
              f: async () => {
                await J('Come and see this. What year is it?');
                await W('Is it a trick?');
                await J('No.');
                await W('Nineteen fifty-one.', { after: 0.7 });
                await J("...Okay. Don't look at the calendar.", { e: 'worried' });
              },
            },
            {
              at: 'tv',
              label: 'Turn off the television',
              r: 1.7,
              h: 0.7,
              f: async () => {
                A.sfx('switch');
                s.lights('tv', false);
                await W('There was a man in that box. He was sorry about the *weather*.');
                await J("He's always sorry about the weather.");
              },
            },
          ],
          (n) => (n === 3 ? 'Work out who she is' : 'Keep looking'),
        );
        await s.wait(s.fast ? 0.1 : 0.8);
        A.sfx('knock', { v: 0.7, p: s.pt('backdoor') });
        A.music(null, 2);
        await s.use('backdoor', 'Open the back door', { goal: 'Someone is at the back door', r: 1.6, h: 1 });
        w.obj.back.open(1.4);
        A.sfx('door', { v: 0.7 });
        const dez = s.actor('dez', 'backyard', 0);
        await s.cut(async () => {
          s.bg(s.walk(dez, [-1.55, -2.5], 1.9, false).then(() => dez.face(wren)));
          june.put(-2.05, 0, -1.65, PI);
          s.shot({ from: [-0.5, 1.5, -1.1], to: [-0.6, 1.45, -1.3], look: [-1.7, 1.15, -3.4], fov: 42, dur: 5 });
          await s.say('dez', "They're doing every cellar on the road. They're so *nice* about it. My mom's making sandwiches for...", {
            to: june,
            after: 0,
          });
          await s.wait(0.3);
          s.close(dez, { ang: 0.3, dur: 5 });
          dez.expr('surprised');
          await s.wait(0.9);
          await s.say('dez', "June. There's a *girl* eating your pasty.", { to: june });
          s.two(dez, wren, { side: -1, dur: 8 });
          wren.lookAt(dez);
          await s.say('june', "Dez, this is Wren. Wren's from 1951.");
          await s.say('dez', "Statistically, she's a ghost.", { to: june });
          s.close(wren, { ang: -0.4, d: 0.95, dur: 6 });
          await s.say('wren', "I'm not a ghost. I'm *hungry*.", { to: dez });
          s.close(june, { ang: 0.4, dur: 8 });
          await s.say('june', 'She knows where Toby is.', { to: dez, after: 0.5 });
          s.close(wren, { ang: 0.35, d: 0.9, dur: 14, push: 0.25 });
          wren.expr('sad');
          await s.say('wren', "He's in the old town. It took him because I got out.", { to: june });
          await s.say('wren', "It counts us, you see. It doesn't like to be one short.", { after: 0.8, sad: true });
          A.sfx('knock', { v: 1, r: 0.8 });
          A.sfx('sting', { v: 0.5 });
          s.two(june, dez, { side: 1, dur: 6 });
          for (const a of [june, dez, wren]) a.lookAt(V(0.6, 1.4, 4));
          june.expr('scared');
          await s.wait(0.8);
          await s.say('fern', "June, honey? It's only Fern. We're doing the cellars. I brought a casserole.", { name: 'At the front door' });
          june.do('low');
          await s.say('june', 'Down. Get *down*.', { whisper: true });
          await s.say('dez', "It's *Fern*. She's looking for *Toby*.", { whisper: true });
          s.close(wren, { ang: -0.2, d: 0.9, dur: 6 });
          await s.say('wren', 'Fern used to mind me on Thursdays.', { whisper: true, after: 0.6 });
          june.lookAt(dez);
          s.close(june, { ang: 0.4, d: 0.95, dur: 11 });
          await s.say('june', "They'd sit her down and call somebody. And then nobody's looking for *Toby*.", { to: dez, whisper: true });
          await s.say('june', "We wait till it's dark. Then we take her somewhere nobody goes.", { to: dez, whisper: true });
          await s.say('dez', 'The library?', { whisper: true });
          await s.say('june', 'The *radio station*.', { whisper: true, e: 'smirk', after: 0.4 });
        });
        await s.fadeOut(1);
      },
    },
    {
      id: 'three-gardens',
      who: 'June',
      name: 'Three backyards and an alley',
      run: async (s) => {
        await s.attempt(async (n) => {
          const w = await s.level(() => town('night'));
          const june = s.actor('june', 'makiback'),
            wren = s.actor('wren', [-29.2, 21.2], PI);
          june.empty();
          // two neighbors with flashlights. They are kind, they are calling her brother, and nobody may answer
          const g1 = s.actor('near1', 'yardB', 0, NEIGHBOR(61, '#c8641e')),
            g2 = s.actor('near2', 'alleyW', PI / 2, NEIGHBOR(48, '#a8322a'));
          for (const g of [g1, g2]) g.hold('torch', 'R', 'torch');
          A.music('dread', 2);
          const L = s.hunter({ at: [-70.5, 6.1], yaw: PI / 2, state: 'post' });
          L.target = null;
          L.sight = 0;
          s.stealth = true;
          if (!n)
            await s.cut(async () => {
              s.shot({ from: [-25.5, 1.3, 23.4], to: [-26.6, 1.25, 22.6], look: [-33, 1.2, 17], fov: 38, dur: 8 });
              await s.fadeIn(1.2);
              await s.say('june', "Dez rides ahead and makes sure Vic's awake. We go the back way. Three backyards and the alley.", {
                to: wren,
                whisper: true,
              });
              wren.face(june);
              s.close(wren, { ang: 0.4, d: 1 });
              await s.say('wren', 'We used to play this. Only it was my *father* with the flashlight.', { to: june, whisper: true, e: 'happy' });
              june.face(wren);
              june.lookAt(wren);
              s.close(june, { ang: -0.35, d: 1, dur: 4 });
              await s.say('june', 'Did you win?', { to: wren, whisper: true });
              s.close(wren, { ang: 0.3, d: 0.95, dur: 4 });
              await s.say('wren', 'I was *excellent*.', { whisper: true, e: 'smirk' });
            });
          else await s.fadeIn(0.8);
          s.play(june);
          june.lookAt(null);
          wren.lookAt(null);
          tag(wren, june, 1.1, 0.4);
          E.player.crouch = true;
          ui.hint(
            [
              ['crouch', 'Keep low'],
              ['use', 'Hide'],
              ['run', 'Run (they will hear)'],
            ],
            9,
          );
          const o = { range: 9, ang: 0.52, light: true };
          new Watcher(s, g1, o);
          new Watcher(s, g2, { ...o, range: 11 });
          patrol(s, g1, [s.pt([-47.6, 19.8]), s.pt([-47.6, 12.2])], { v: 0.95, wait: 2.6 });
          patrol(s, g2, [s.pt([-56, 8]), s.pt([-46, 8]), s.pt([-62, 8])], { v: 1.05, wait: 2.2 });
          s.hook(() => {
            wren.an.crouch = june.an.crouch;
          });
          if (!n)
            chat(
              s,
              [
                ['near1', '*Toby!* ...Toby!', { name: 'A neighbor' }],
                ['wren', 'They sound kind.', { whisper: true }],
                ['june', "They *are* kind. That's the *problem*.", { whisper: true, sad: true }],
              ],
              1.2,
            );
          s.bg(
            (async () => {
              await s.wait(17);
              for (const [who, t] of CALLS) {
                if (!s.stealth) return;
                s.bark(who, t, { name: 'A neighbor' });
                await s.wait(11);
              }
            })(),
          );
          await s.go('Cross the backyard', 'yardA', 2.4);
          await s.go('Get past the man with the flashlight', 'yardB', 2.6);
          await s.go('Through the gate', 'gateW', 1.4);
          w.obj.gateW?.open?.();
          await s.go('Down the alley', [-61.5, 7], 2.2);
          await s.cut(async () => {
            A.music(null, 1.5);
            s.stealth = false;
            june.put(-61.6, 0, 7.2, -PI / 2);
            wren.follow = null;
            wren.put(-60.3, 0, 7.7, -PI / 2);
            for (const g of [g1, g2]) g.put(-20, 0, 60, 0);
            s.shot({ from: [-57.6, 1.5, 8.6], to: [-58.2, 1.5, 8.2], look: [-70.5, 2.4, 6.6], fov: 38, dur: 8, dof: 0.3 });
            await s.wait(1.2);
            await s.say('june', 'Under the street lamp, then left. Come on.', { whisper: true });
            wren.do('pull');
            await s.say('wren', '*June.*', { to: june, whisper: true, e: 'scared' });
            s.close(wren, { ang: -0.4, d: 0.95, dur: 6, push: 0.2 });
            wren.lookAt(V(-70.5, 3, 6.1));
            await s.say('wren', "It hasn't any moths.", { whisper: true, after: 1 });
            s.close(june, { ang: 0.35, d: 0.95, dur: 6 });
            june.expr('worried');
            june.lookAt(V(-70.5, 3, 6.1));
            await s.say('june', "It's October. It's cold.", { whisper: true });
            await s.say('wren', 'There are moths on all the *others*.', { whisper: true, after: 0.9 });
            const h = L.head.getWorldPosition(V());
            s.shot({ from: [-63.4, 1.2, 7.4], to: [-64.6, 1.3, 7.2], look: V(h.x, h.y - 0.9, h.z), lookTo: h, fov: 34, fovTo: 24, dur: 6, dof: 0.2 });
            await s.wait(2.6);
            L.look.set(-61.6, 1.4, 7.2);
            L.set('lure');
            A.sfx('creak', { v: 0.9, r: 0.45, rev: 0.6 });
            A.sfx('lampwake', { v: 0.5 });
            await s.wait(1.8);
            s.close(june, { ang: -0.3, d: 0.9, dur: 4 });
            june.expr('scared');
            await s.say('june', 'Go right. Go *right*.', { whisper: true, after: 0.2 });
            L.show(false);
            s.shot({ from: [-60.2, 1.4, 4.0], to: [-60.2, 1.45, 3.4], look: [-64, 1.3, 9], fov: 46, dur: 5 });
            s.bg(s.walk(june, [-64.6, 13.6], 4, false));
            s.bg(s.walk(wren, [-63.9, 14.2], 4, false));
            await s.wait(1.8);
          });
          A.tension = 0;
          await s.fadeOut(0.8);
        });
      },
    },
    {
      id: 'midnight-to-six',
      who: 'Vic',
      name: 'Midnight to six',
      run: async (s) => {
        const w = await s.level(() => station('night'));
        const vic = s.actor('vic', 'chair'),
          june = s.actor('june', [-4.6, 0, 3.0], 0.9),
          wren = s.actor('wren', [-5.4, 0, 2.5], 0.9),
          dez = s.actor('dez', [-3.9, 0, 2.1], -0.5);
        vic.put(-3.55, 0, 3.35, -1.9);
        A.music('wonder', 2);
        const Vq = (t: string, o: any = {}) => s.say('vic', t, o);
        await s.cut(async () => {
          s.shot({ from: [1.2, 2.5, 13], to: [0.7, 2.2, 10.6], look: [-2.6, 1.6, 3.2], fov: 38, dur: 6, dof: 0.2 });
          await s.fadeIn(1.4);
          await Vq("This is Dead Air, on WMRW thirteen-ten. It's two minutes to midnight. If you're awake, that makes two of us.", {
            radio: true,
            name: 'Vic, on the radio',
          });
          s.two(vic, june, { side: 1, dur: 9 });
          await Vq('No.', { to: june, g: 'shake' });
          await s.say('june', "You don't know what I was going to say.", { to: vic });
          await Vq("The whole town's out with flashlights, and you've got a girl in a wet coat. I can *guess*.");
          s.close(wren, { ang: 0.35, d: 0.95, dur: 6 });
          await s.say('wren', "You're the lady in the wireless.", { to: vic, e: 'happy' });
          s.close(vic, { ang: -0.35, dur: 7 });
          vic.expr('surprised');
          await s.wait(0.6);
          await Vq('...The *lady*.', { e: 'smirk', to: wren });
          await Vq('Okay. She can stay.');
          s.over(june, vic, { dur: 6 });
          await Vq("There's blankets in the record library. Nobody touches the board. Nobody touches *me*.", { to: june, g: 'point' });
        });
        for (const a of [june, wren, dez]) a.lookAt(null);
        sit(s, june, 'couch');
        june.put(6.0, 0, 2.2, -PI / 2);
        dez.put(4.4, 0, 2.5, 0);
        wren.put(3.4, 0, 2.7, 0.6);
        dez.lookAt(w.obj.table);
        s.play(vic);
        vic.put(-0.9, 0, 1.4, 0);
        s.pov('vic', 'Seventeen. The entire night staff of WMRW.');
        A.music('town', 3);
        await s.use('rack', 'Pick a record', { goal: 'Run the midnight show', r: 1.6, h: 1.2 });
        A.sfx('paper', { v: 0.5 });
        s.bark('vic', 'Something for the insomniacs. And the bakers. Hi, Lou.');
        await s.use('booth', 'Put it on', { r: 1.5, h: 1.0 });
        A.sfx('dial', { v: 0.4 });
        A.music('waltz', 1.2);
        await s.use(w.obj.mic.clone(), 'Open the mic', { r: 1.7, g: '' });
        w.obj.onair && (w.obj.onair.on = true);
        sit(s, vic, 'chair');
        vic.put(0.05, 0, 3.0, 0);
        vic.an.mode = 'sit';
        await s.cut(async () => {
          s.shot({ from: [1.5, 1.5, 4.1], to: [1.2, 1.42, 4.15], look: [0.05, 1.16, 3.0], fov: 38, dur: 14 });
          w.obj.vuL = 0.7;
          await Vq(
            "Forty-one degrees at the harbor, wind out of the north. Lantern Night is Friday. If you haven't made your lantern, make your lantern.",
          );
          await Vq("And if anybody's seen Toby Maki, he's nine, he's got a hockey sweater that's too big for him, and he'll talk your ear off.", {
            e: 'sad',
          });
          await Vq("Call me. Any hour. I'm not going anywhere.", { sad: true, after: 0.5 });
          w.obj.vuL = 0.2;
        });
        stand(vic);
        vic.put(-0.4, 0, 2.5, 0);
        A.music(null, 4);
        s.bark('dez', "Vic? There's something on the other receiver. It's *under* us.");
        await s.use(w.obj.recv.clone(), 'Try the other receiver', { goal: 'Something is on the air under your signal', r: 1.7 });
        await s.mini(
          new Tuner({
            target: 1951 / 1.5,
            start: 900,
            text: "June? ... June, are you there? ... I can hear you on the radio. I can hear *everybody*. There's a telephone. I am trying not to sit down.",
            name: 'Toby',
            drift: 1.2,
            need: 9,
            others: [
              [820, 'A ball game, a long way off'],
              [1010, 'A preacher in Sault Ste. Marie'],
              [1180, 'Rain, probably'],
            ],
            onOther: (t) => ui.hint([['', t]], 3),
          }),
        );
        await s.cut(async () => {
          june.an.mode = 'loco';
          june.put(-1.9, 0, 2.6, 0.5);
          vic.put(-1.1, 0, 3.1, 0.1);
          wren.put(-2.0, 0, 1.6, 0.4);
          dez.put(-0.4, 0, 1.7, -0.3);
          s.close(june, { ang: 0.5, d: 1, dur: 9, push: 0.2 });
          june.lookAt(w.obj.recv);
          june.expr('sad');
          await s.say('june', "Toby? *Toby!* I'm here! Toby, I'm right *here!*");
          await s.say('dez', "June. It's a receiver. He can't...", { sad: true });
          s.close(vic, { ang: -0.4, dur: 7 });
          await Vq("That's not a prank. You can't fake that. That's coming from *under the lake*.", { to: june, e: 'worried' });
          s.close(wren, { ang: 0.4, d: 0.95, dur: 6 });
          await s.say('wren', 'Somebody else is listening too.', { whisper: true, to: V(1, 1.5, 16), after: 0.8 });
        });
        const lamps = w.obj.lot,
          L = s.hunter({ at: 'lamp3', yaw: PI, state: 'post' });
        L.show(false);
        L.target = null;
        june.put(-3.2, 0, 1.5, 0.6);
        wren.put(-2.9, 0, 0.7, 0.5);
        dez.put(3.2, 0, 1.9, -0.6);
        s.goal('Look out of the window');
        for (const a of [june, wren, dez]) a.lookAt(V(1, 1.6, 16));
        await s.use('window', 'Look at the parking lot', { r: 1.5, h: 1.4, g: '' });
        await s.cut(async () => {
          s.shot({ from: [0.5, 1.62, 4.74], to: [0.6, 1.62, 4.95], look: [1.2, 1.7, 18], fov: 46, dur: 6, dof: 0 });
          await s.wait(1.2);
          await Vq('Two lamps. One van. No people.');
          await Vq("There's nobody *there*, kid.", { after: 0.4 });
        });
        A.sfx('ring', { v: 0.9 });
        const ringer = s.hook(() => {
          if (Math.random() < 0.004) A.sfx('ring', { v: 0.9 });
        });
        await s.use('booth', 'Answer the phone', { goal: 'Answer the request line', r: 1.7, h: 1.1 });
        ringer();
        vic.hold('phone', 'L', 'phone');
        await s.cut(async () => {
          s.close(vic, { ang: 0.45, d: 1.1, dur: 14, push: 0.25 });
          await Vq("Dead Air, you're on with Vic.");
          const h = s.loop('deep', { v: 0.12 });
          await s.wait(1.6);
          A.sfx('bell', { v: 0.25, r: 0.5, rev: 1 });
          await s.wait(1);
          await s.say('toby', 'I can see your lights.', { radio: true, name: 'On the phone' });
          vic.expr('surprised');
          await Vq('Toby? Honey, where are you? Whose lights?', { e: 'worried' });
          await s.say('toby', "That isn't *me* talking.", { radio: true, name: 'On the phone', after: 1.4 });
          vic.expr('scared');
          h.stop(0.3);
          A.sfx('switch', { v: 0.6 });
          await s.wait(0.8);
        });
        vic.drop('L');
        vic.an.carry = '';
        L.show(true);
        A.sfx('creak', { v: 0.35, r: 0.5, rev: 0.7 });
        await s.use('window', 'Count the lamps', { goal: 'Look again', r: 1.5, h: 1.4, g: '' });
        A.tension = 0.6;
        await s.cut(async () => {
          s.shot({ from: [0.6, 1.62, 4.74], to: [0.7, 1.64, 5.0], look: [1.0, 1.9, 18], fov: 46, fovTo: 32, dur: 7, dof: 0 });
          await s.wait(1.4);
          await Vq('One.', { whisper: true, after: 0.7 });
          await Vq('Two.', { whisper: true, after: 0.9 });
          await Vq('...Three.', { whisper: true, after: 0.5 });
          L.look.set(1, 1.6, 4);
          L.set('lure');
          A.sfx('lampwake', { v: 0.7 });
          await s.wait(1.4);
          s.close(vic, { ang: 0.2, d: 0.9, dur: 4 });
          await Vq('Everybody away from the glass.', { e: 'scared' });
        });
        L.target = null;
        L.state = 'script';
        const from = L.pos.clone(),
          to = V(1.5, -0.16, 7.6);
        let k = 0,
          step = 0,
          stop = false;
        const off = s.hook((dt) => {
          if (stop || E.cine) return;
          k = Math.min(1, k + dt / 26);
          L.pos.lerpVectors(from, to, k);
          L.speed = 0.4;
          step -= dt;
          if (step < 0) {
            step = 1.5;
            A.sfx('lampstep', { p: L.pos, v: 1.1, ref: 6 });
            E.shake = 0.2 * k;
            if (Math.random() < 0.4) for (const l of lamps) l.on = !l.on;
          }
          A.tension = 0.4 + 0.6 * k;
        });
        s.bark('wren', 'It hates a clear note! A bell! Anything that *rings!*', { e: 'scared' });
        await s.use('booth', 'Send the test tone', { goal: 'Use the station test tone', r: 1.7, h: 1.05 });
        const tone = s.loop('carrier', { v: 0.02, r: 1.5 });
        await s.mini(
          new Hold({
            label: 'Test tone, full power',
            need: 4.5,
            onK: (q) => {
              tone.vol(0.03 + 0.16 * q, 0.1);
              E.shake = 0.25 * q;
              w.obj.vuL = 0.4 + 0.6 * q;
            },
          }),
        );
        stop = true;
        off();
        await s.cut(async () => {
          A.sfx('tone', { v: 0.9 });
          s.shot({ from: [0.2, 1.5, 4.76], to: [0.3, 1.55, 4.86], look: V(L.pos.x, 2.5, L.pos.z), fov: 56, dur: 3, dof: 0 });
          L.stun = 3;
          L.set('stun');
          A.sfx('lampstun', { v: 1 });
          E.shake = 0.7;
          await s.wait(1.7);
          tone.stop(0.6);
          L.show(false);
          for (const l of lamps) l.on = false;
          A.sfx('powerdown', { v: 0.7 });
          await s.wait(1);
          for (const l of lamps) l.on = true;
          A.sfx('switch', { v: 0.7 });
          A.tension = 0;
          s.shot({ from: [0.6, 1.62, 4.74], to: [0.6, 1.62, 5.0], look: [1.2, 1.6, 18], fov: 42, dur: 5, dof: 0 });
          await s.wait(1.6);
          await Vq('Two.', { whisper: true, after: 0.8 });
          vic.put(0.2, 0, 2.2, PI);
          june.put(-0.9, 0, 0.9, 0.3);
          wren.put(0.4, 0, 0.7, 0);
          dez.put(1.2, 0, 1.0, -0.4);
          vic.face(june);
          s.two(vic, june, { side: -1, dur: 7 });
          await Vq("So. That's a *thing* that's real.", { to: june });
          s.close(wren, { ang: 0.3, d: 0.95, dur: 8 });
          await s.say('wren', 'I call it the Lamplighter.', { to: vic });
          await s.say('wren', "It used to be the only light left on down there. You get so you'd go to *anything*.", { sad: true, after: 0.8 });
          s.close(vic, { ang: 0.35, dur: 6 });
          await Vq("Kid. If that's Toby on my air, then he's got a signal. And if he's got a signal...", { to: june, after: 0.3 });
          await s.say('dez', '...we can *find* him.', { e: 'happy', after: 0.6 });
          await s.fadeOut(1.2);
        });
      },
    },
  ],
};
void THREE;
void lerp;
void clamp;
void near;
void when;
void glide;
