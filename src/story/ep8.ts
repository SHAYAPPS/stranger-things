import * as THREE from 'three';
import { E, settings } from '../core/engine';
import { A } from '../core/audio';
import { ui } from '../ui/ui';
import { V, PI, clamp, lerp, rng } from '../core/util';
import type { Dir, Episode, Said } from './director';
import { Truck } from '../actors/truck';
import { folk } from '../actors/cast';
import { glow, mat } from '../gfx/materials';
import { halo } from '../gfx/fx';
import { shore } from '../levels/shore';
import { station } from '../levels/station';
import { oldtown, still } from '../levels/oldtown';
import { house } from '../levels/house';
import { ELIAS } from './ep7';
import { cable, chat, glide, lampAt, letGo, mothsAt, near, oneMoth, sit, stand, tag, thing, turners, wave, when } from './kit';
import { Hold, Toll, Wires } from './mini';
import { runs } from './stealth';
import { realLamp, stepForStep, type Post } from '../play/chase';
const CLOSE = {
  near: [
    ['wren', "It's *close*.", { whisper: true, e: 'scared' }],
    ['ada', 'June. Stop. *Stop*, and look.', { e: 'worried' }],
  ] as Said[],
};
const N = (n: number) => Array.from({ length: n }, (_, i) => i);
/** a lamp-post that could be anybody's. moths are the only way to know */
function post(s: Dir, x: number, z: number, real: boolean, o: { on?: boolean } = {}) {
  const w = s.w,
    y = w.phys.ground(x, z, 40),
    side = x > 0 ? -1 : 1;
  thing(w, [x, y, z], (b) => {
    b.use(mat('metal'), '#3c4a44');
    b.cyl(0, 0, 0, 0.13, 0.1, 0.22, 12);
    b.cyl(0, 0.22, 0, 0.055, 0.04, 2.7, 10);
    b.tube(
      [
        [0, 2.86, 0],
        [side * 0.14, 3.02, 0],
        [side * 0.4, 3.0, 0],
      ],
      0.022,
      7,
    );
    b.lathe(
      side * 0.42,
      2.84,
      0,
      [
        [0.2, 0],
        [0.17, 0.05],
        [0.06, 0.13],
        [0.02, 0.19],
      ],
      18,
    );
  });
  const p = V(x + side * 0.42, y + 2.76, z),
    /* Dez has given the real one everything he has */
    I = real && s.easy ? 64 : 30,
    l = lampAt(w, p, '#ffb866', o.on === false ? 0 : I, 11, real && s.easy ? 2.3 : 1.5, 2.4),
    m = real ? mothsAt(w, [p], 34, 0.09) : null;
  if (m) m.mesh.visible = o.on !== false;
  if (o.on === false) {
    l.on = false;
    (l.h.material as any).opacity = 0;
  }
  return {
    p: V(x, y, z),
    top: p,
    l,
    m,
    real,
    get on() {
      return l.on;
    },
    set(on: boolean) {
      l.on = on;
      l.i = on ? I : 0;
      (l.h.material as any).opacity = on ? 0.9 : 0;
      if (m) m.mesh.visible = on;
    },
  };
}
/** the people in the pews, and the street outside */
function town35(s: Dir, o: { pews?: boolean; street?: boolean } = {}) {
  const w = s.w,
    pew: THREE.Group[] = [],
    street: THREE.Group[] = [];
  if (o.pews !== false)
    [
      [-1.75, 0],
      [1.9, 0],
      [-2.7, 1],
      [1.7, 2],
      [-1.7, 3],
      [2.6, 3],
      [1.8, 5],
      [-2.2, 5],
    ].forEach(([x, r], i) => {
      const g = still(w, x, 36.2 + r * 1.5 + 0.02, 0, 500 + i * 13, 53 + i * 4, undefined, (a) => {
        a.an.mode = 'sit';
        a.expr('still');
      });
      g.position.y = 0.35;
      pew.push(g);
    });
  if (o.street !== false)
    [
      [-2.4, -33.5, 0.05],
      [1.9, -24, -0.06],
      [-1.4, -8.5, 0.1],
      [2.6, -3.4, 0],
      [-2.7, 6.8, 0.08],
      [1.4, 12.6, -0.05],
      [-3.4, 22.8, 0.18],
      [3.2, 23.6, -0.2],
    ].forEach(([x, z, a], i) => street.push(still(w, x, z, a, 640 + i * 17, 52 + i * 4)));
  return { pew, street };
}
export const EP8: Episode = {
  n: 8,
  title: 'The Hour That Happens Twice',
  date: 'Sunday 26 October 1986',
  blurb: "One o'clock, and then one o'clock again. For an hour, nobody is counting.",
  scenes: [
    {
      id: 'thirty-yards',
      who: 'Ada',
      name: 'Thirty yards',
      run: async (s) => {
        let w = await s.level(() => shore('night'));
        const g = (x: number, z: number) => w.phys.ground(x, z, 9);
        const tr = new Truck().add(w);
        tr.put(-1.2, g(-1.2, -15.4), -15.4, PI);
        tr.lights(true);
        tr.beaconOn = true;
        const ada = s.actor('ada', [0.55, -9.4], 0),
          june = s.actor('june', [1.75, -9.7], -0.3),
          vale = s.actor('vale', [2.75, -10.5], -0.5),
          ray = s.actor('ray', [-0.55, -10.2], 0.7),
          Ad = (t: string, o: any = {}) => s.say('ada', t, o);
        june.hold('deck', 'L', 'deck');
        lampAt(w, [-1.2, g(-1.2, -12) + 2.5, -12.2], '#ffe0b0', 34, 15, 0.8, 2);
        const hook = V(-1.2, g(-1.2, -12.9) + 1.5, -12.9),
          belt = () => {
            const b = ada.B.bones.hips || ada.root;
            return b.getWorldPosition(V()).add(V(-Math.sin(ada.yaw) * 0.16, 0.06, -Math.cos(ada.yaw) * 0.16));
          };
        const cb = cable(s, () => hook, belt, { under: (x, z) => w.phys.height(x, z), sag: 1.4 });
        A.music('invest', 3);
        await s.note('Sunday, two minutes to two', 'The first time', 2.8);
        await s.cut(async () => {
          s.shot({ from: s.up(-7.6, -21, 2.2), to: s.up(-6.6, -19.4, 2.0), look: V(0.8, g(0, -9) + 1.2, -8), fov: 42, dur: 11, dof: 0.15, range: 8 });
          await s.fadeIn(2);
          await s.title(EP8);
          s.close(ray, { ang: 0.35, d: 1.1, dur: 8 });
          ray.lookAt(ada);
          await s.say(
            'ray',
            "Six hundred feet. One pull means stop. Two means more rope. Three, and I bring you home, and I don't care what you're in the middle of.",
            { to: ada },
          );
          s.close(ada, { ang: -0.3, d: 1.05, dur: 4 });
          await Ad("What's four?", { to: ray });
          s.close(ray, { ang: 0.3, d: 1.05, dur: 4 });
          await s.say('ray', "Four's a *fish*.", { to: ada, e: 'neutral', after: 0.6 });
          s.close(vale, { ang: 0.35, d: 1.1, dur: 9 });
          vale.expr('neutral');
          await s.say('vale', "I've put my house keys in my left shoe. I don't know why. One feels one should put them *somewhere*.", {
            to: june,
            after: 0.3,
          });
          s.close(june, { ang: -0.3, d: 1.02, dur: 4 });
          await s.say('june', "You'll want them after.", { to: vale });
          s.close(vale, { ang: 0.25, d: 1, dur: 5 });
          await s.say('vale', 'Yes. *Quite*.', { sad: true, after: 0.7 });
          s.shot({ from: s.up(3.0, -6.4, 1.7), to: s.up(2.7, -6.7, 1.66), look: ada.headPos(), fov: 34, dur: 14 });
          ada.lookAt(V(0, 0, 30));
          await Ad('I went back once and measured it. From where I stood, to where she stood.', { after: 0.3 });
          await Ad('*Thirty yards*.', { sad: true, after: 0.7 });
          await s.say('june', 'How far is it now?', { to: ada });
          await Ad("About the same. I'm just *slower*.", { to: june, e: 'smirk', after: 0.6 });
          s.shot({
            from: s.up(-3.6, -13.2, 1.9),
            to: s.up(-3.2, -12.6, 1.85),
            look: V(1, g(0, -8) + 1.1, -6),
            fov: 46,
            dur: 16,
            dof: 0.12,
            range: 6,
          });
          await s.say('vic', 'Station to lake. Dez is wearing *four watches*. Stand by. Five. Four.', { radio: true });
          await s.say('vic', 'Three. Two. One.', { radio: true, after: 0.5 });
          A.music(null, 0.2);
          A.sfx('powerdown', { v: 0.5, rev: 1 });
          A.hush?.();
          for (const a of [ada, june, vale, ray]) a.lookAt(V(0, 0, 40));
          await s.wait(1.6);
          await s.say('vic', "It is one o'clock in the morning. *Again*.", { radio: true, after: 1 });
          s.shot({ from: [0.4, 1.5, -4.8], to: [0.2, 1.3, -3.6], look: [0, 0.4, 40], fov: 40, dur: 9, dof: 0 });
          await s.wait(1);
          await s.say('june', "It's stopped. Listen. The whole *lake* stopped.", { whisper: true, after: 0.5 });
          await s.say('vale', "We have one hour that doesn't exist. I suggest we *use* it.", { e: 'happy', after: 0.3 });
          await s.note("Sunday, one o'clock", 'The second time', 2);
        });
        s.play(ada);
        s.pov('ada', 'Forty-seven. Thirty-five years late.');
        tag(june, ada, 1.5, 0.7);
        tag(vale, ada, 2.7, -0.7);
        A.music('wonder', 5);
        when(s, near(V(0, 0, -1), 3), () =>
          chat(
            s,
            [
              ['june', "Toby says hold your breath till the sign. After that you don't need to."],
              ['ada', "After that you don't need to *breathe?*"],
              ['june', "He says it's like when you're asleep."],
            ],
            0.2,
          ),
        );
        await s.go('Walk into the lake', [0, 7.5], 2.2);
        await s.talkDone();
        A.sfx('splash', { v: 0.8, r: 0.7 });
        A.sfx('breath', { v: 0.6 });
        await s.fadeOut(0.9);
        void cb;
        await s.attempt(async (n) => {
          w = await s.level(() => shore('fog'));
          w.obj.pop(36);
          const a = s.actor('ada', [0.2, -30], 0),
            j = s.actor('june', [1.1, -31.4], 0),
            v = s.actor('vale', [-0.7, -32.6], 0);
          j.hold('deck', 'L', 'deck');
          const h2 = V(0, w.phys.height(0, -60) + 12, -58),
            b2 = () => (a.B.bones.hips || a.root).getWorldPosition(V()).add(V(-Math.sin(a.yaw) * 0.16, 0.06, -Math.cos(a.yaw) * 0.16));
          cable(s, () => h2, b2, { under: (x, z) => w.phys.height(x, z), sag: 6 });
          A.music('deep', 3);
          const lure = [
            [-6.6, -6, 2.5],
            [6.4, 9, 2.4],
          ].map(([x, z, h]) => {
            const p = V(x, w.phys.height(x, z) + h, z),
              l = lampAt(w, p, '#ffb060', 0, 11, 1.7, 3);
            (l.h.material as any).opacity = 0;
            return { p, l, on: false };
          });
          const wake = (i: number) => {
            const q = lure[i];
            if (q.on) return;
            q.on = true;
            A.sfx('lampwake', { p: q.p, v: 0.6 });
            s.bg(
              glide(s, 1.6, (k) => {
                q.l.i = 34 * k;
                (q.l.h.material as any).opacity = 0.95 * k;
              }),
            );
          };
          s.hook(() => {
            for (const q of lure) if (q.on && Math.hypot(E.player.pos.x - q.p.x, E.player.pos.z - q.p.z) < 2.6) s.fail('light');
          });
          await s.fadeIn(1.4);
          s.play(a);
          tag(j, a, 1.4, 0.7);
          tag(v, a, 2.5, -0.7);
          if (!n) ui.note('Stay on the white line', '');
          when(
            s,
            () => E.player.pos.z > -15,
            () => {
              wake(0);
              chat(
                s,
                n
                  ? [['ada', 'Eyes on the *line*.', { whisper: true }]]
                  : [
                      ['adakid', "Ada! I'm over here! Come and *look!*", { radio: true, name: 'Under the light' }],
                      ['ada', "That's her voice.", { sad: true }],
                      ['june', 'Is it her, though?', { whisper: true }],
                      ['ada', '...No. Wren Calloway never said *come and look* in her life. She said *keep up*.', { e: 'neutral' }],
                    ],
                0.3,
              );
            },
          );
          when(
            s,
            /* one voice after the other */
            () => E.player.pos.z > 1.5 && !s.talkLeft,
            () => {
              wake(1);
              chat(
                s,
                n
                  ? []
                  : [
                      ['linnea', "June-bug? It's getting cold, honey.", { radio: true, name: 'Under the other light' }],
                      ['june', "Don't stop. Please don't stop walking.", { whisper: true, sad: true }],
                      ['vale', 'No moths, Miss Maki.', { whisper: true }],
                      ['june', "I *know* there's no moths.", { whisper: true, sad: true }],
                    ],
                0.3,
              );
            },
          );
          await s.go('Follow the white line. Not the lights', 'oldsign', 2);
          await s.talkDone(20);
        });
        const a = s.get('ada'),
          j = s.get('june'),
          v = s.get('vale');
        await s.cut(async () => {
          const P = w.obj.oldsignP as THREE.Vector3,
            gy = w.phys.height(2.4, 19);
          for (const q of [j, v]) q.follow = null;
          a.put(2.6, w.phys.height(2.6, 18.6), 18.6, 0.65);
          j.put(1.5, w.phys.height(1.5, 18.2), 18.2, 0.7);
          v.put(3.7, w.phys.height(3.7, 17.9), 17.9, 0.4);
          A.music(null, 2);
          s.shot({ from: V(1.4, gy + 1.75, 16.4), to: V(1.8, gy + 1.75, 17.0), look: P, fov: 38, dur: 8, dof: 0.3, range: 4 });
          for (const q of [a, j, v]) q.lookAt(P);
          await s.wait(1.4);
          await s.say('june', 'Thirty-six.', { whisper: true, after: 0.9 });
          A.sfx('hum5', { v: 0.4 });
          for (const x of [36, '—', 36, '—', 36, '—']) {
            w.obj.pop(x);
            A.sfx('click', { v: 0.7, p: w.obj.signP });
            await s.wait(0.14);
          }
          w.obj.pop('—');
          A.sfx('chime', { v: 0.5, r: 0.6, rev: 1 });
          await s.wait(1.3);
          s.close(v, { ang: 0.35, d: 1.05, dur: 6 });
          v.expr('surprised');
          await s.say('vale', "Well. There it is. It's lost *count*.", { to: P, after: 0.5 });
          s.close(a, { ang: -0.3, d: 1.02, dur: 8 });
          a.expr('worried');
          a.lookAt(V(0, 0, 60));
          await Ad("I can't see the town.", { after: 0.4 });
          await Ad("Station, this is Virtanen. It's black as a boot down here. Any time you like, Desmond.", { g: 'chin', after: 0.6 });
          await s.fadeOut(1.2);
        });
      },
    },
    {
      id: 'somebody-wrote-sorry',
      who: 'Dez',
      name: 'Somebody wrote sorry on it',
      run: async (s) => {
        const w = await s.level(() => station('final'));
        const dez = s.actor('dez', 'parts', PI / 2),
          vic = s.actor('vic', 'boothL', 0);
        sit(s, vic, 'chair');
        s.lights('emerg', true);
        s.lights('in', false);
        s.lights('desk', false);
        s.lights('gear', false);
        dez.hold('torch', 'R', 'torch');
        lampAt(w, [2.2, 1.62, -1.32], '#ffd8a4', 7.5, 6, 0.55, 4);
        thing(w, [2.2, 1.42, -1.32], (b) => {
          b.use(mat('metal'), '#3f5a4a');
          b.cyl(0, 0, 0, 0.075, 0.08, 0.07, 14);
          b.cyl(0, 0.26, 0, 0.03, 0.075, 0.05, 14);
          b.use(glow('#ffe2b4', 5));
          b.cyl(0, 0.07, 0, 0.05, 0.05, 0.19, 12);
          b.use(mat('metal'), '#26302a');
          for (let i = 0; i < 4; i++) b.cyl(Math.cos(i * 1.57) * 0.066, 0.07, Math.sin(i * 1.57) * 0.066, 0.005, 0.005, 0.19, 5);
          b.tube(
            [
              [-0.07, 0.28, 0],
              [0, 0.42, 0],
              [0.07, 0.28, 0],
            ],
            0.005,
            6,
          );
          b.use(mat('wood'), '#6a4a30');
          b.box(0, -0.03, 0.12, 0.5, 0.03, 0.3);
        });
        A.music('invest', 3);
        await s.note('WMRW, four minutes past one', 'Again', 2.2);
        const D = (t: string, o: any = {}) => s.say('dez', t, o);
        await s.cut(async () => {
          const p = s.pt('breaker');
          dez.put(p.x - 0.1, p.y, p.z + 0.1, 0);
          dez.face(0);
          s.shot({ from: [1.5, 1.62, -3.9], to: [1.75, 1.55, -3.6], look: [2.95, 1.25, -1.6], fov: 46, dur: 8 });
          await s.fadeIn(1.4);
          await D('Okay. Nobody has turned this on since 1951. And whoever turned it *off* wrote "sorry" on it.');
          s.close(dez, { ang: 0.5, d: 1.05, dur: 6 });
          await s.say('vic', 'Sorry *who?*', { radio: true, name: 'Vic' });
          await D('Just "sorry." In pencil.', { after: 0.3 });
          await D('Generator first. Then I get to find out who was good at *wiring*.', { e: 'smirk' });
        });
        s.play(dez);
        s.pov('dez', 'Twelve. Wearing four watches.');
        E.player.canLight = true;
        E.player.light = true;
        w.obj.back.open?.(1.4);
        await s.use('backout', 'Start the generator', { goal: 'Start the generator out back', r: 1.8, hold: 1.3, h: 0.8 });
        A.sfx('start', { v: 0.9 });
        s.loop('engine', { p: V(5.6, 0.6, -6.6), v: 0.5, r: 0.7 });
        E.shake = 0.3;
        s.bark('dez', 'Yes. *Yes*. Good girl. Do not stop.', { e: 'happy' });
        s.lights('emerg', true);
        s.lights('gear', true);
        await s.use('breaker', 'Open the panel', { goal: 'Feed Old Marrow from the station', r: 1.6, h: 1.3 });
        await s.mini(
          new Wires({ n: 6, seed: 1951, title: 'Old Marrow feeder. Sorry.', source: 'Generator', loads: ['Main Street', 'Church', 'Tower'] }),
        );
        A.sfx('ring', { v: 0.7, p: s.pt('board') });
        await s.cut(async () => {
          dez.face(PI / 2);
          s.close(dez, { ang: 0.3, d: 1.05, dur: 5 });
          dez.expr('worried');
          await s.wait(0.9);
          A.sfx('pickup', { v: 0.6 });
          dez.empty();
          dez.hold('phone', 'R', 'phone');
          await s.say('marcus', 'Desmond. Why is there a board in front of me that says somebody is trying to light up a *lake?*', {
            radio: true,
            name: 'Dad, at the dam',
          });
          await D('Hi, Dad.', { after: 0.8 });
          await s.say('marcus', "...You put that load on cold and you'll blow every fuse from here to the bridge. You need the dam to carry it.", {
            radio: true,
            name: 'Dad, at the dam',
            after: 0.3,
          });
          await s.say('marcus', 'Give me ten seconds.', { radio: true, name: 'Dad, at the dam', after: 0.5 });
          dez.expr('surprised');
          s.close(dez, { ang: -0.25, d: 0.98, dur: 9, push: 0.2 });
          await D("You're not mad?", { after: 0.3 });
          await s.say('marcus', 'I am *so* mad. Nine. Eight. Did you check your grounds?', { radio: true, name: 'Dad, at the dam' });
          dez.expr('happy');
          await D('*Twice*.', { after: 0.2 });
          await s.say('marcus', "That's my boy. Three. Two.", { radio: true, name: 'Dad, at the dam', after: 0.3 });
          dez.empty();
        });
        await s.use('breaker', 'Throw the switch', { goal: 'Now', r: 1.7, h: 1.4, hold: 1 });
        A.sfx('switch', { v: 1, r: 0.6 });
        A.sfx('powerup', { v: 0.9 });
        E.shake = 0.6;
        s.lights('in', true);
        s.lights('desk', true);
        s.lights('onair', true);
        A.music('hope', 2);
        await s.cut(async () => {
          s.close(dez, { ang: 0.4, d: 1.05, dur: 8 });
          dez.expr('worried');
          await s.wait(1.2);
          await D('Chief? Did it... is it...', { after: 1 });
          await s.say('ada', 'Desmond.', { radio: true, after: 0.5 });
          await s.say('ada', 'Every lamp on the street. You should *see* it.', { radio: true, after: 0.4 });
          dez.expr('happy');
          await s.wait(1);
          await D("I'd like that. I'd like to see it *zero* times.", { after: 0.5 });
          vic.face(dez);
          s.shot({ from: [3.9, 1.6, 4.0], to: [3.6, 1.55, 3.8], look: [0.4, 1.2, 1.6], fov: 46, dur: 6 });
          await s.say('vic', 'You built a *power station*.', { to: dez, after: 0.3 });
          await D('I *borrowed* a power station.', { to: vic });
          await s.fadeOut(1);
        });
        void near;
      },
    },
    {
      id: 'if-you-can-hear-this',
      who: 'Vic',
      name: 'If you can hear this',
      run: async (s) => {
        const w = await s.level(() => station('final'));
        const vic = s.actor('vic', 'chair', 0),
          dez = s.actor('dez', 'boothL', 0.6),
          Vc = (t: string, o: any = {}) => s.say('vic', t, o);
        sit(s, vic, 'chair');
        for (const t of ['in', 'desk', 'gear', 'onair']) s.lights(t, true);
        dez.expr('worried');
        const L = w.obj.townL as THREE.Sprite[],
          more: THREE.Sprite[] = [];
        {
          const r = rng(26);
          for (const _ of N(110)) {
            const h = halo(r.pick(['#ffc070', '#ffd8a0', '#ffb860', '#ffe4bc']), r.r(2.0, 4.6), 0);
            const z = r.r(96, 150);
            h.position.set(r.r(-0.62, 0.62) * z, r.r(-1, 11.5), z);
            w.scene.add(h);
            more.push(h);
          }
        }
        const all = [...L, ...more];
        for (const h of all) (h.material as any).opacity = 0;
        let lit = 0;
        const setLit = (k: number) => {
          const n = k * all.length;
          if (Math.floor(n) > Math.floor(lit) && Math.random() < 0.5) A.sfx('switch', { v: 0.12, r: 0.8 + Math.random() * 0.6 });
          lit = Math.max(lit, n);
          all.forEach((h, i) => {
            (h.material as any).opacity = 0.9 * clamp(lit - i);
          });
        };
        A.music('sad', 4);
        await s.note('Dead Air', 'Fourteen minutes past one. Again.', 2.4);
        await s.cut(async () => {
          s.shot({ from: [0.6, 1.5, 5.3], to: [0.35, 1.45, 5.0], look: [0.05, 1.25, 3.1], fov: 38, dur: 16 });
          await s.fadeIn(1.6);
          vic.expr('neutral');
          await Vc("Good morning, Marrow. This is *Dead Air*, on thirteen-ten AM. It's one-fourteen.");
          await Vc("It was one-fourteen an hour ago, too. So if you missed it, here's another.", { e: 'smirk', after: 0.5 });
          s.close(vic, { ang: 0.4, d: 1.0, dur: 16, push: 0.25 });
          await Vc("I've done this show since I was *fourteen*. I used to think nobody was listening. I kind of *liked* it that way.", {
            after: 0.4,
          });
          vic.expr('sad');
          await Vc(
            'But there was a woman who called every Thursday. And one night she told me about a light, out on the lake. And I said it sounded *pretty*. And I played a record.',
            { sad: true, after: 1 },
          );
          await Vc("So I'm going to say the other thing now. The thing I should have *said*.", { after: 0.7 });
        });
        s.play(vic);
        s.pov('vic', 'Seventeen. Somebody is listening.');
        E.player.frozen = true;
        E.player.lookOnly = true;
        await s.use(V(0.12, 1.25, 3.6), 'Open the microphone', { goal: 'Talk to Marrow', r: 2.6, g: '' });
        A.sfx('button', { v: 0.7 });
        A.music('hope', 5);
        const LINES: [number, string, string, any?][] = [
          [0.02, 'vic', 'If you can hear this, get out of bed. Go to your front door.'],
          [0.16, 'vic', 'And turn on your *porch light*.'],
          [0.27, 'vic', "That's it. That's the show. Turn it on, and leave it on."],
          [0.38, 'posy', "It's on! I did it. I got the *stool*.", { radio: true, name: 'Posy, on line one' }],
          [
            0.5,
            'koski',
            'My mother kept one in the window. I have found her lamp. It still has the *wick*.',
            { radio: true, name: 'Mr. Koski, on line two' },
          ],
          [0.64, 'fern', "The diner's lit, sign and all. I'm putting coffee on. I don't know who for.", { radio: true, name: 'Fern, on line three' }],
          [0.78, 'gil', 'Deputy Arsenault. I have got the light bar on. Do you want the *siren?*', { radio: true, name: 'Gil, on every line' }],
          [0.9, 'vic', 'No siren, Gil.', { e: 'smirk' }],
        ];
        let li = 0,
          kk = 0;
        s.goal('Keep the microphone open');
        s.bg(
          (async () => {
            while (li < LINES.length && !s.dead) {
              await s.wait(0.05);
              if (kk >= LINES[li][0]) {
                const [, id, t, o] = LINES[li++];
                await s.say(id, t, { ...(o || {}), keep: false });
              }
            }
          })(),
        );
        await s.mini(
          new Hold({
            label: 'If you can hear this',
            need: 33,
            meter: 'On air',
            onK: (k) => {
              kk = Math.max(kk, k);
              setLit(k * 0.9);
            },
          }),
        );
        kk = 1;
        await s.until(() => li >= LINES.length || s.fast);
        await s.wait(0.6);
        await s.cut(async () => {
          setLit(0.9);
          dez.lookAt(V(0, 0, 60));
          s.close(dez, { ang: 0.35, d: 1.05, dur: 6 });
          dez.expr('surprised');
          await s.say('dez', 'Vic. Vic, look out the *window*.', { to: V(0, 0, 60), after: 0.4 });
          stand(vic);
          vic.put(0.5, 0, 3.0, 0);
          vic.lookAt(V(2, -2, 70));
          s.shot({ from: [0.9, 1.62, 1.9], to: [0.7, 1.7, 2.7], look: [0, -1.4, 80], fov: 50, fovTo: 40, dur: 14, dof: 0 });
          s.bg(glide(s, 6, (k) => setLit(0.9 + 0.1 * k)));
          s.bg(glide(s, 11, (k) => E.sky.aurora(0.75 * k))); // the only northern lights of the season
          await s.wait(3);
          await s.say('dez', "That's everybody. That's the whole *shoreline*.", { whisper: true, after: 1 });
          s.close(vic, { ang: -0.3, d: 0.98, dur: 10, push: 0.2 });
          vic.expr('sad');
          await s.wait(1);
          await Vc("This one's for Linnea.", { sad: true, after: 0.4 });
          await Vc('*Long-time caller*.', { sad: true, after: 1.6 });
          await s.fadeOut(1.6);
        });
      },
    },
    {
      id: 'facing-the-front',
      who: 'June',
      name: 'Facing the front',
      run: async (s) => {
        const w = await s.level(() => oldtown('hour'));
        w.obj.pop('—');
        s.lights('old', true);
        const lp = (w.obj.lamps as any[]).map((l) => l.p.clone());
        mothsAt(w, lp, 26, 0.075);
        const { street } = town35(s);
        const june = s.actor('june', 'hill', 0),
          ada = s.actor('ada', [-0.7, -59.8], 0),
          vale = s.actor('vale', [1.5, -60.6], 0),
          J = (t: string, o: any = {}) => s.say('june', t, o);
        june.hold('deck', 'L', 'deck');
        tag(ada, june, 1.6, -0.8);
        tag(vale, june, 2.8, 0.8);
        const L = s.hunter({ at: [-0.9, -15.5], yaw: PI, state: 'post' });
        L.target = null;
        L.state = 'script';
        L.openT = L.open = 0.55;
        L.hotT = 0;
        L.bright = 0.05;
        s.stealth = false;
        const mom = s.actor('linnea', [1.3, 25.7], 0);
        mom.an.mode = 'still';
        mom.expr('still');
        const wren = s.actor('wren', [0, 0.35, 44.3], 0);
        wren.an.mode = 'still';
        wren.expr('still');
        const el = still(w, 0.05, 41.0, PI, 1951, 51, ELIAS, (a) => {
          a.hold('lantern', 'R', 'lantern');
          a.an.mode = 'still';
          a.expr('still');
        });
        A.music('wonder', 4);
        void el;
        await s.note('Old Marrow', "Half past one. It isn't being written down.", 2.8);
        await s.cut(async () => {
          s.shot({ from: s.up(3.6, -61.6, 2.8), to: s.up(2.9, -60.4, 2.3), look: V(-0.6, 2.4, -20), fov: 42, dur: 11, dof: 0.12, range: 8 });
          await s.fadeIn(2);
          await s.wait(1.8);
          await s.say('vale', 'Oh.', { after: 0.9 });
          s.close(vale, { ang: 0.35, d: 1.05, dur: 8 });
          vale.expr('surprised');
          await s.say('vale', "I've listened to this place for thirty-five years. I never once thought to ask if it was *beautiful*.", {
            after: 0.6,
          });
          s.close(june, { ang: -0.3, d: 1, dur: 6 });
          june.lookAt(lp[0]);
          await J("There's moths. Dez, there's moths on *all* of them!", { e: 'happy' });
        });
        s.play(june);
        s.pov('june', 'Twelve. Here to collect everybody.');
        when(
          s,
          () => E.player.pos.z > -27,
          () =>
            chat(
              s,
              [
                ['ada', 'Is that it? In the middle of the road?', { whisper: true }],
                ['vale', "It doesn't know what we *are*. Nobody's told it to count.", { whisper: true }],
                ['june', "Walk past it. Like it's a dog in a yard.", { whisper: true }],
              ],
              0.3,
            ),
        );
        when(
          s,
          () => E.player.pos.z > -13.2,
          () => {
            A.sfx('creak', { p: L.pos, v: 0.6, r: 0.5 });
            L.look.copy(E.player.pos).setY(1.4);
            s.hook(() => {
              if (E.player.pos.z < 14) L.look.copy(E.player.pos).setY(E.player.pos.y + 1.2);
            });
            chat(
              s,
              [
                ['ada', "It's *looking* at us.", { whisper: true, e: 'scared' }],
                ['june', "It's just looking.", { whisper: true }],
              ],
              0.2,
            );
          },
        );
        await s.go('Go down to the church', 'green', 2.4);
        await s.cut(async () => {
          ada.follow = vale.follow = null;
          ada.put(-1.3, w.phys.height(-1.3, 21), 21.0, 0.1);
          vale.put(-2.3, w.phys.height(-2.3, 20.6), 20.6, 0.15);
          const gy = w.phys.height(1.2, 24);
          june.put(1.15, w.phys.height(1.15, 23.9), 23.9, 0.05);
          A.music('sad', 3);
          s.shot({ from: V(3.4, gy + 1.5, 22.6), to: V(3.1, gy + 1.5, 23.0), look: V(1.2, gy + 1.35, 25), fov: 38, dur: 9 });
          june.lookAt(mom);
          june.expr('sad');
          await s.wait(1.8);
          await J('Hi, Mom.', { whisper: true, after: 1 });
          s.close(june, { ang: 0.35, d: 0.95, dur: 18, push: 0.25 });
          await J("I'm twelve now. You missed the one in between. It was mostly just braces.", { to: mom, sad: true, after: 0.7 });
          await J('I was so mad at you. You parked the car so *neat*. I thought that meant you did it on purpose.', { sad: true, after: 0.7 });
          await J("You weren't leaving. You saw a light, and you thought somebody needed help.", { sad: true, after: 1 });
          mom.an.mode = 'loco';
          s.shot({ from: V(1.05, gy + 1.5, 24.3), to: V(1.1, gy + 1.52, 24.5), look: V(1.3, gy + 1.62, 25.7), fov: 36, dur: 12 });
          s.bg(
            glide(s, 3.2, (k) => {
              mom.root.rotation.y = mom.yaw = PI * k;
            }),
          );
          await s.wait(3.6);
          mom.lookAt(june);
          await s.wait(1.4);
          mom.do('point');
          s.bg(
            glide(s, 1.4, (k) => {
              mom.root.rotation.y = mom.yaw = lerp(PI, 0.4, k);
            }),
          );
          await s.wait(1.6);
          s.close(june, { ang: -0.25, d: 0.95, dur: 6 });
          await J("I know. I'm *going*.", { to: mom, sad: true, after: 0.5 });
          await J("Don't go anywhere.", { to: mom, whisper: true, after: 0.8 });
          mom.an.mode = 'still';
        });
        s.play(june);
        tag(ada, june, 1.7, -0.7);
        tag(vale, june, 2.8, 0.7);
        A.music('deep', 4);
        when(
          s,
          () => E.player.pos.z > 33.6,
          () =>
            chat(
              s,
              [
                ['june', 'They all face the front.', { whisper: true }],
                ['june', 'Except *him*.', { whisper: true }],
                ['ada', "That's Elias Calloway. He's looking at the *rope*. It's where he'd look for her.", { whisper: true, sad: true }],
              ],
              0.5,
            ),
        );
        await s.go('Find Wren', [0.75, 0.35, 42.6], 1.3);
        await s.talkDone(12);
        await s.use(V(0.1, 1.35, 44.2), 'Play her the tape', { goal: 'Wake her up', r: 2, g: '' });
        ada.follow = vale.follow = null;
        ada.put(-0.75, 0.35, 41.9, 0.2);
        vale.put(0.95, 0.35, 41.2, -0.1);
        await s.cut(async () => {
          june.put(0.72, 0.35, 44.5, -PI / 2 - 0.2);
          A.music(null, 1.5);
          A.sfx('button', { v: 0.7 });
          const hs = s.loop('static', { v: 0.03, r: 0.7 });
          s.shot({ from: V(-0.75, 1.55, 46.1), to: V(-0.55, 1.5, 45.75), look: V(0.18, 1.32, 44.35), fov: 36, dur: 26, range: 1.4 });
          june.lookAt(wren);
          await s.wait(1);
          A.sfx('chime', { v: 0.3 });
          await s.say('toby', '*...and Biscuit the frog was a very good frog...*', { radio: true, name: 'The tape', after: 0.4 });
          A.sfx('bark', { v: 0.35 });
          await s.say('ray', 'Who used all the *hot water?*', { radio: true, name: 'The tape', after: 0.3 });
          await s.say('vic', "Midnight to six. You're not the only one up.", { radio: true, name: 'The tape', after: 0.3 });
          await s.say('wren', 'Thank you for the fourth one.', { radio: true, name: 'The tape', after: 0.6 });
          hs.stop(0.4);
          A.sfx('button', { v: 0.6 });
          await s.wait(1.4);
          s.close(wren, { ang: 0.12, d: 0.88, dur: 20, push: 0.3 });
          await s.wait(1.6);
          wren.expr('neutral');
          A.sfx('breath', { v: 0.7 });
          await s.wait(1);
          wren.an.mode = 'loco';
          await s.say('wren', '...I *do* sound like that.', { whisper: true, after: 0.6 });
          wren.lookAt(june);
          wren.expr('surprised');
          A.music('hope', 3);
          await s.say('wren', 'June?', { to: june, after: 0.5 });
          s.close(june, { ang: -0.2, d: 0.92, dur: 6 });
          june.expr('happy');
          await J("I said I'd find another way.", { to: wren, sad: true, after: 0.4 });
          s.close(wren, { ang: 0.2, d: 0.9, dur: 6 });
          wren.expr('worried');
          await s.say('wren', "I didn't sit *down*.", { to: june, sad: true, after: 0.3 });
          s.two(june, wren, { side: 1, d: 1.7, dur: 8 });
          await J("I know you didn't.", { sad: true });
          june.do('hug');
          wren.do('hug');
          await s.wait(2.6);
          await s.fadeOut(1.4);
        });
        void street;
        void turners;
        void vale;
      },
    },
    {
      id: 'goodnight-again',
      who: 'Wren',
      name: 'The last goodnight, again',
      run: async (s) => {
        const w = await s.level(() => oldtown('hour'));
        w.obj.pop('—');
        s.lights('old', true);
        mothsAt(
          w,
          (w.obj.lamps as any[]).map((l) => l.p.clone()),
          22,
          0.075,
        );
        const { pew, street } = town35(s);
        const wren = s.actor('wren', 'rope', 0),
          vale = s.actor('vale', [0.5, 0.35, 31.75], PI + 0.3),
          ada = s.actor('ada', [-1.45, 0.35, 32.1], 2.3),
          june = s.actor('june', [1.5, 0.35, 32.4], -2.3),
          mom = s.actor('linnea', [0.9, 26.2], 0),
          papa = s.actor('elias', [0.05, 0.35, 41.0], PI, ELIAS),
          W = (t: string, o: any = {}) => s.say('wren', t, o);
        mom.an.mode = 'still';
        mom.expr('still');
        papa.an.mode = 'still';
        papa.expr('still');
        papa.hold('lantern', 'R', 'lantern');
        lampAt(w, [0, 2.9, 30.0], '#ffe0b0', 12, 7, 0, 2);
        const pl = lampAt(w, [0.32, 1.05, 40.85], '#ffc070', 0, 7, 0.9, 2);
        (pl.h.material as any).opacity = 0;
        s.hook(() => {
          const h = papa.held.R;
          if (h) pl.to(h.getWorldPosition(V()).add(V(0, -0.12, 0)));
        });
        A.music('sad', 4);
        await s.note('The church, ten minutes to two', '', 2);
        await s.cut(async () => {
          s.shot({ from: V(-1.4, 1.5, 29.7), to: V(-1.2, 1.5, 29.9), look: V(0.35, 1.55, 31.6), fov: 46, dur: 9 });
          await s.fadeIn(1.4);
          vale.lookAt(w.obj.ropeP.clone().add(V(0, 0.6, 0)));
          await s.say('vale', 'I put a very large hammer on this bell and hit it, every night, for thirty-five years. To see what would answer.', {
            sad: true,
            after: 0.4,
          });
          s.close(vale, { ang: 0.3, d: 1.02, dur: 6 });
          await s.say('vale', 'I never knew it had a *rope*.', { after: 0.6 });
          s.close(wren, { ang: -0.3, d: 1, dur: 8 });
          await W("You don't pull it. You ask it, and then you wait. When it comes down to you, you say *yes*.", { to: vale, after: 0.4 });
          vale.do('reach');
          s.close(vale, { ang: 0.25, d: 1, dur: 5 });
          vale.expr('neutral');
          await s.say('vale', 'May I?', { to: wren, after: 0.4 });
          s.close(wren, { ang: -0.25, d: 0.96, dur: 6 });
          wren.expr('happy');
          await W('It wants two, anyway. I was always too *small* for the low part.', { to: vale, after: 0.5 });
          await W('Da did the low part.', { sad: true, after: 0.6 });
        });
        s.play(wren);
        s.pov('wren', "Twelve. The bell-ringer's daughter.");
        E.player.cy = 0;
        const rp = w.obj.ropeP.clone();
        wren.an.reach = { L: rp.clone().add(V(0.02, 0.2, 0)), R: rp.clone().add(V(-0.02, 0.05, 0)) };
        vale.an.reach = { L: rp.clone().add(V(-0.03, 0.55, 0)), R: rp.clone().add(V(0.03, 0.4, 0)) };
        s.goal('Ring them awake');
        let said = 0;
        const say5: [string, () => void][] = [
          [
            'One for the houses.',
            () => {
              letGo(s, pew[0]);
              letGo(s, pew[1], { delay: 0.7 });
            },
          ],
          [
            'One for the lake.',
            () => {
              letGo(s, pew[2]);
              letGo(s, pew[3], { delay: 0.6 });
            },
          ],
          [
            'One for the Lindqvists. And one for the *dog*.',
            () => {
              letGo(s, pew[4]);
              letGo(s, pew[5], { delay: 0.5 });
            },
          ],
          [
            'One for everybody who sat down.',
            () => {
              letGo(s, pew[6]);
              letGo(s, pew[7], { delay: 0.5 });
              street.forEach((g, i) => letGo(s, g, { delay: 0.3 * i, quiet: i > 2 }));
            },
          ],
          ["And one for whoever isn't home yet.", () => 0],
        ];
        await s.mini(
          new Toll({
            need: 5,
            w,
            rate: 2.5,
            onPull: (n, ok) => {
              if (!ok) return;
              A.sfx('bell', { v: 1, r: 0.5, rev: 0.9 });
              A.sfx('deepbell', { v: 0.45 });
              E.shake = 0.3;
              wave(w, V(0, 0.35, 31.1), '#ffe8b8', 24, 2.4);
              while (said < n && said < 5) {
                const [t, f] = say5[said++];
                s.bg(
                  s.wait(0.55).then(() => {
                    f();
                    s.bark('wren', t);
                  }),
                );
              }
            },
          }),
        );
        wren.an.reach = {};
        w.obj.bellDrive = false;
        await s.wait(1.6);
        await s.cut(async () => {
          A.music('hope', 4);
          wren.lookAt(papa);
          wren.put(0, 0.35, 32.6, 0);
          s.shot({ from: V(0.5, 1.5, 31.4), to: V(0.42, 1.48, 32.0), look: V(0.05, 1.5, 41), fov: 34, fovTo: 24, dur: 10, dof: 0.3, range: 5 });
          await s.wait(1.3);
          A.sfx('creak', { v: 0.4 });
          (pl.h.material as any).opacity = 0;
          s.bg(
            glide(s, 2, (k) => {
              pl.i = 14 * k;
              (pl.h.material as any).opacity = 0.9 * k;
            }),
          );
          await s.wait(1.4);
          papa.an.mode = 'loco';
          papa.expr('surprised');
          await s.wait(1.2);
          await W('Da?', { sad: true, after: 1 });
          s.close(papa, { ang: 0.25, d: 1.05, dur: 9, push: 0.25 });
          papa.lookAt(wren);
          papa.expr('happy');
          await s.wait(0.7);
          await s.say('elias', '*There* you are.', { to: wren, after: 1 });
          await s.say('elias', 'I looked everywhere, love.', { sad: true, after: 0.8 });
          s.close(wren, { ang: -0.2, d: 0.92, dur: 9, push: 0.2 });
          wren.expr('sad');
          await W('I was in the back.', { to: papa, sad: true, after: 0.5 });
          await W('I was in the back the *whole* time.', { sad: true, after: 0.9 });
          s.close(papa, { ang: 0.2, d: 1.0, dur: 7 });
          await s.say('elias', 'And you kept it *ringing*.', { to: wren, sad: true, after: 0.8 });
          s.shot({ from: V(-0.55, 1.35, 33.6), to: V(-0.5, 1.4, 33.9), look: V(0.05, 1.6, 41), fov: 32, dur: 10, dof: 0.3, range: 5 });
          papa.do('wave');
          await s.wait(1.5);
          pl.on = false;
          (pl.h.material as any).opacity = 0;
          letGo(s, papa, { n: 60, big: 1.7 });
          await s.wait(3.6);
          s.close(wren, { ang: 0.25, d: 0.95, dur: 6 });
          await W('Goodnight, Da.', { whisper: true, sad: true, after: 1.2 });
          // June and her mother
          june.put(0.35, w.phys.height(0.35, 25.4), 25.4, 0.8);
          june.lookAt(mom);
          june.expr('sad');
          mom.root.rotation.y = mom.yaw = 0.8 + PI;
          mom.put(0.95, w.phys.height(0.95, 26.1), 26.1, 0.8 + PI);
          mom.an.mode = 'loco';
          mom.expr('happy');
          mom.lookAt(june);
          A.music('sad', 3);
          s.two(june, mom, { side: -1, d: 1.9, dur: 9 });
          await s.wait(1.4);
          await s.say('june', "The light's on, Mom. It's been on the whole *time*.", { to: mom, sad: true, after: 0.7 });
          s.close(mom, { ang: -0.25, d: 0.98, dur: 12, push: 0.2 });
          await s.wait(1);
          await s.say('linnea', 'I know, June-bug.', { to: june, after: 0.7 });
          await s.say('linnea', 'I can see it from here *now*.', { to: june, sad: true, after: 1.2 });
          s.close(june, { ang: 0.25, d: 0.94, dur: 8, push: 0.15 });
          await s.say('june', "You can go home. It's okay. We're all *going*.", { to: mom, sad: true, after: 0.8 });
          s.two(june, mom, { side: -1, d: 1.7, dur: 10 });
          mom.do('hug');
          june.do('hug');
          await s.wait(2);
          const mp = mom.headPos().clone();
          letGo(s, mom, { n: 34, big: 1.4 });
          await s.wait(1.4);
          const m1 = oneMoth(w, mp, 1.5),
            hand = () =>
              june
                .headPos()
                .clone()
                .add(V(0.05, -0.32, 0.24));
          june.an.reach = { R: hand() };
          void m1
            .go([mp.clone().add(V(0.2, 0.4, 0.2)), mp.clone().add(V(-0.3, 0.3, -0.4)), hand().add(V(0, 0.05, 0))], 3.4)
            .then(() => (m1.fly = false));
          s.shot({
            from: V(1.35, w.phys.height(1, 25) + 1.45, 24.6),
            to: V(1.1, w.phys.height(1, 25) + 1.4, 24.9),
            look: hand(),
            lookTo: hand(),
            fov: 34,
            dur: 9,
            range: 0.8,
          });
          await s.wait(4.2);
          await s.say('june', 'Okay. Come *on*, then.', { whisper: true, sad: true, after: 1 });
          m1.off();
          june.an.reach = {};
          // the man with the clipboard
          A.music('dread', 3);
          const L = s.hunter({ at: [-0.9, -15.5], yaw: 0, state: 'post' });
          L.target = null;
          L.state = 'script';
          L.open = 0.5;
          L.openT = 1;
          L.hotT = 1;
          s.stealth = false;
          A.sfx('lampwake', { v: 0.9 });
          s.shot({ from: V(2.6, 1.2, -21), to: V(2.2, 1.3, -20.4), look: V(-0.9, 2.5, -15.5), fov: 40, dur: 4.5, dof: 0.15, range: 5 });
          await s.wait(2.6);
          A.sfx('lamphunt', { v: 0.6 });
          await s.wait(1);
          wren.put(-0.25, 0.35, 30.3, 0.2);
          ada.put(-1.1, 0.35, 30.1, 0.7);
          june.put(1.1, 0.35, 29.9, -0.4);
          vale.put(0.35, 0.35, 31.7, PI + 0.1);
          vale.an.reach = { L: rp.clone().add(V(-0.03, 0.4, 0)), R: rp.clone().add(V(0.03, 0.2, 0)) };
          s.shot({ from: V(-1.75, 1.6, 29.4), to: V(-1.6, 1.6, 29.6), look: V(0.2, 1.5, 31.2), fov: 50, dur: 7 });
          await s.say('ada', "It's awake. How long does the bell hold it?", { to: vale, e: 'worried' });
          await s.say('vale', "As long as somebody's *ringing* it.", { after: 0.9 });
          s.close(wren, { ang: 0.3, d: 0.98, dur: 4 });
          wren.expr('worried');
          wren.lookAt(vale);
          await W('Then who...', { to: vale, after: 0.6 });
          s.close(vale, { ang: 0.3, d: 1, dur: 16, push: 0.25 });
          vale.expr('happy');
          await s.say('vale', 'I had a list, Miss Calloway. In 1951. I ticked you *off*.', { to: wren, sad: true, after: 0.6 });
          await s.say('vale', "I should like to be the one who stays till everybody's on the truck.", { to: wren, after: 0.9 });
          s.close(wren, { ang: -0.2, d: 0.95, dur: 8 });
          await W("Don't sit down.", { to: vale, sad: true, after: 0.6 });
          s.close(vale, { ang: 0.2, d: 0.96, dur: 5 });
          await s.say('vale', "I wouldn't *dream* of it.", { to: wren, after: 0.7 });
          s.shot({ from: V(0.1, 1.4, 28.6), to: V(0.05, 1.45, 28.0), look: V(-0.5, 1.35, 30.6), fov: 44, dur: 12 });
          ada.lookAt(wren);
          wren.lookAt(ada);
          await s.wait(0.5);
          ada.expr('sad');
          await s.say('ada', 'Wren?', { to: wren, sad: true, after: 0.4 });
          ada.do('offer');
          await s.say('ada', "Come on. I've got you a place in the *truck*.", { to: wren, sad: true, after: 0.6 });
          wren.do('offer');
          await s.wait(1.6);
          A.sfx('bell', { v: 0.9, r: 0.5, rev: 1 });
          await s.fadeOut(1);
        });
      },
    },
    {
      id: 'real-ones-have-moths',
      who: 'June',
      name: 'The real ones have moths',
      run: async (s) => {
        let w = await s.level(() => oldtown('hour'));
        w.obj.pop('—');
        s.lights('old', false);
        s.lights('lind', false);
        const june = s.actor('june', [0.3, 24.5], PI),
          ada = s.actor('ada', [-0.4, 25.9], PI),
          wren = s.actor('wren', [0.4, 26.1], PI),
          /* whoever goes in at the gate */
          porch: Post = {
            p: V(-7.2, 0, -26),
            real: false,
            r: 1.6,
            get on() {
              return w.obj.lind.on;
            },
          },
          /* where a try begins, and where the thing stands then */
          AT = [
            [0.3, 24.5],
            [2.9, 6.4],
            [-2.9, -12.6],
            [-2.7, -36.4],
          ],
          BEHIND = [
            [-3.7, 9.6],
            [-2.6, 15.4],
            [-0.4, -2.8],
            [0.4, -27.4],
          ];
        let S: ReturnType<typeof post>[][] = [],
          walk: ReturnType<typeof stepForStep> | null = null,
          bell = true;
        /** one real lamp for as long as Dez can hold it. The others go, and in the light of this one there is time to breathe */
        const reach = async (k: number, at: number[], more: Post[] = []) => {
          const L = s.lamp!;
          await realLamp(s, L, [...S[k], ...more], { goal: 'Go to the light with the moths', at, end: 1.7 });
          for (const q of S[k])
            if (!q.real) {
              A.sfx('lamphunt', { p: q.top, v: 0.35 });
              q.set(false);
            }
        };
        /** it goes back into the dark before the next one is lit */
        const breathe = async () => {
          let t = 0;
          await s.until(() => (t += 1 / 60) > 5 || !walk || walk.d > 8.5);
        };
        await s.steps(
          (from, n) => {
            const k = ['two', 'three', 'porch', 'up'].indexOf(from),
              [x, z] = AT[k];
            walk = null;
            bell = k < 3;
            june.put(x, w.phys.ground(x, z, 40), z, PI);
            ada.put(x - 0.7, w.phys.ground(x - 0.7, z + 1.4, 40), z + 1.4, PI);
            wren.put(x + 0.1, w.phys.ground(x + 0.1, z + 1.6, 40), z + 1.6, PI);
            tag(ada, june, 1.5, 0.5);
            tag(wren, ada, 0.75, 0.62);
            wren.an.reach = {};
            s.play(june);
            june.expr('worried');
            E.player.canCrouch = false;
            E.player.canRun = true;
            s.lights('lind', k === 2);
            /* the bell, all the while: as long as it rings, the thing can only walk while you do */
            let bt = 0;
            s.hook((dt) => {
              bt -= dt;
              if (bell && bt <= 0) {
                bt = 3.1;
                A.sfx('bell', { v: 0.75, r: 0.5, rev: 1, p: V(0, 9, 31) });
                w.obj.bellV = 2.4;
              }
            });
            S = [
              [post(s, 3.7, 7.0, true, { on: k === 0 })],
              [post(s, -3.8, -12.2, true, { on: k === 1 }), post(s, 3.8, -9.4, false, { on: k === 1 }), post(s, 3.9, -18.5, false, { on: k === 1 })],
              [post(s, -3.8, -37.6, true, { on: k === 2 }), post(s, 3.8, -31.6, false, { on: k === 2 })],
            ];
            const L = s.hunter({ at: BEHIND[k], yaw: k ? PI : 0.6, state: k === 3 ? 'hunt' : 'post' });
            if (k === 1 || k === 2) walk = stepForStep(s, { L, ratio: 1.22, gap: 9, say: CLOSE });
            A.music('chase', n ? 0.6 : 2);
          },
          [
            {
              id: 'two',
              at: AT[0],
              yaw: PI,
              run: async (n) => {
                const L = s.lamp!;
                if (!n) {
                  await s.fadeIn(0.8);
                  s.pov('june', 'Twelve. Looking for moths.');
                  chat(
                    s,
                    [
                      ['dez', "June, it's pulling everything I've got. I can hold *one* lamp at a time. Just one!", { radio: true }],
                      ['wren', "There's two.", { e: 'worried' }],
                      ['june', "Then one's *lying*."],
                    ],
                    0.2,
                  );
                  ui.hint([['alt', 'Lost? Send a moth']], 7);
                }
                /* the other one is not a lamp at all. It has stood there the whole time */
                await realLamp(s, null, [...S[0], { p: L.pos, real: false, on: true }], {
                  goal: 'Go to the light with the moths',
                  at: [2.6, 6.6],
                  end: 1.7,
                });
                s.bark('wren', "That one's *real*.", { e: 'happy' });
                await s.wait(1.4);
              },
            },
            {
              id: 'three',
              tip: [['wren', 'We can stand as long as we like. Look for the *moths*.', { e: 'worried' }]],
              at: AT[1],
              yaw: PI,
              run: async (n) => {
                const L = s.lamp!;
                if (!n) {
                  /* the rule of this chase, seen once from inside the light: its head goes out, and it takes a step when you do */
                  A.sfx('lampwake', { v: 0.6, p: L.pos });
                  walk = stepForStep(s, { L, ratio: 1.22, gap: 9, say: CLOSE });
                  L.moths = [{ p: S[0][0].p, r: 3, on: true }];
                  s.bark('wren', 'June. The other one. It *walked*.', { e: 'scared' });
                  await breathe();
                  L.moths = [];
                }
                S[0][0].set(false);
                for (const q of S[1]) q.set(true);
                A.sfx('lampwake', { v: 0.6 });
                if (!n) {
                  chat(s, [['wren', 'Three this time!']]);
                  const d0 = walk!.walked;
                  let went = false,
                    stood = 0;
                  const off = s.hook((dt) => {
                    if (!went && walk!.walked > d0 + 4) {
                      went = true;
                      s.bark('wren', 'It walks when *we* walk.', { e: 'scared' });
                    }
                    stood = went && (june.speed || 0) < 0.3 ? stood + dt : 0;
                    if (stood > 0.7) {
                      off();
                      chat(
                        s,
                        [
                          ['ada', 'And it stops when we stop.', { e: 'worried' }],
                          ['june', "Then there's time to *look*."],
                        ],
                        0.1,
                      );
                    }
                  });
                }
                await reach(1, [-2.7, -11.8]);
                s.bark('june', 'Good. Good. Again.');
              },
            },
            {
              id: 'porch',
              tip: [['june', 'Moths. Only ever the *moths*.', { e: 'worried' }]],
              at: AT[2],
              yaw: PI,
              run: async (n) => {
                if (!n) {
                  await chat(
                    s,
                    [
                      ['ada', "I've got you. I've *got* you. Keep up.", { e: 'worried' }],
                      ['wren', "That's what *I* say."],
                    ],
                    0.15,
                  );
                  await breathe();
                }
                S[1][0].set(false);
                for (const q of S[2]) q.set(true);
                s.lights('lind', true);
                A.sfx('switch', { v: 0.6, rev: 0.6 });
                if (!n)
                  chat(
                    s,
                    [
                      ['wren', "That's the Lindqvists'.", { sad: true }],
                      ['ada', 'I see it.', { e: 'worried' }],
                      ['wren', "It's a very *good* one, isn't it?"],
                      ['ada', "Don't look at it. Look at *me*.", { sad: true }],
                    ],
                    0.3,
                  );
                await reach(2, [-2.7, -36.4], [porch]);
                s.lights('lind', false);
              },
            },
            {
              id: 'up',
              at: AT[3],
              yaw: PI,
              run: async (n) => {
                const L = s.lamp!;
                if (!n) {
                  /* the bell has held it back. Now it stops, and with it the only rule there was */
                  bell = false;
                  A.music('dread', 0.6);
                  A.hush?.();
                  await s.wait(1.1);
                  s.bark('june', 'The bell stopped.', { whisper: true, e: 'scared' });
                  await s.wait(1.4);
                  walk?.off();
                  walk = null;
                  L.moths = [];
                  L.path = [];
                  L.state = 'search';
                  if (L.pos.distanceTo(june.pos) < 8.5) L.put(lerp(june.pos.x, L.pos.x, 0.5), june.pos.z + 9, PI);
                }
                S[2][0].set(false);
                L.set('hunt');
                L.pace = () => runs() * (s.easy ? 0.85 : 1);
                L.keen = true;
                L.safe = s.fast || settings.story;
                L.target = june.root;
                s.stealth = true;
                A.sfx('lamphunt', { v: 1 });
                A.music('chase', 0.3);
                s.bark('ada', 'RUN!', { g: 'yell', e: 'scared' });
                await s.go("Up the hill. Don't look back", 'north', 3);
                L.target = null;
                L.set('post');
                L.show(false);
                s.stealth = false;
              },
              end: () => {
                s.lamp?.show(false);
                s.stealth = false;
              },
            },
          ],
          {
            say: [
              ['june', 'Moths. Look for the *moths*.', { e: 'scared' }],
              ['wren', 'Stand still and *look*. It has to stand still too.', { e: 'worried' }],
              ['ada', 'Nobody walks until June says so.', { e: 'worried' }],
            ],
            friend: {
              who: 'dez',
              radio: true,
              ask: 'June? I can make the real one brighter. Want me to?',
              yes: 'Brighter',
              no: 'Save the power',
              then: ['dez', "Okay. That's the toaster gone.", { radio: true }],
            },
            past: ['wren', "Hold on to my coat and shut your eyes. I've done this street in the dark.", { e: 'worried' }],
          },
        );
        s.lamp?.show(false);
        A.tension = 0;
        await s.cut(async () => {
          const G = (x: number, z: number) => w.phys.ground(x, z, 40),
            sky: any[] = [],
            r = rng(733);
          for (const i of N(90)) {
            const h = halo(r.pick(['#ffc070', '#ffd8a0', '#ffe4bc', '#ffb860']), r.r(0.5, 1.5), 0) as any;
            h.position.set(r.r(-26, 26), 23.5 + r.r(-0.6, 0.6), -73 + r.r(-22, 6));
            w.scene.add(h);
            sky.push(h);
            void i;
          }
          for (const q of [ada, wren]) q.follow = null;
          june.put(0.7, G(0.7, -72), -72, PI);
          ada.put(-0.5, G(-0.5, -71.4), -71.4, PI);
          wren.put(0.15, G(0.15, -71.2), -71.2, PI);
          A.music('hope', 1.5);
          for (const a of [june, ada, wren]) a.lookAt(V(0, 24, -80));
          s.shot({
            from: V(0.2, G(0, -76.4) + 0.7, -76.4),
            to: V(0.1, G(0, -76.4) + 0.75, -75.9),
            look: V(0.2, G(0, -72) + 1.4, -71.6),
            fov: 46,
            dur: 6,
          });
          await s.wait(1.2);
          wren.expr('surprised');
          await s.say('wren', "There's *stars*.", { after: 0.6 });
          s.shot({
            from: V(0.2, G(0, -69) + 1.2, -68.6),
            to: V(0.2, G(0, -69) + 1.2, -68.8),
            look: V(0, 20, -80),
            fov: 62,
            fovTo: 52,
            dur: 13,
            dof: 0,
          });
          s.bg(
            glide(s, 6, (k) =>
              sky.forEach((h, i) => {
                h.material.opacity = 0.95 * clamp(k * 1.4 * sky.length - i);
              }),
            ),
          );
          await s.wait(3.6);
          await s.say('june', "Those aren't stars.", { after: 0.6 });
          await s.say('june', "That's *Shoreline Road*.", { sad: true, after: 1 });
          s.close(june, { ang: 0.3, d: 1, dur: 7 });
          june.expr('happy');
          await s.say('june', 'You can see it from down here. You can see *all* of them.', { sad: true, after: 0.8 });
          s.close(ada, { ang: -0.3, d: 1.02, dur: 6 });
          ada.lookAt(wren);
          await s.say('ada', "Three pulls, wasn't it?", { to: wren, after: 0.3 });
          ada.do('pull');
          for (const _ of N(3)) {
            A.sfx('twang', { v: 0.7 });
            await s.wait(0.45);
          }
          A.sfx('winch', { v: 0.8 });
          A.sfx('whoosh', { v: 0.8 });
          ui.fade(1, 1.2, '#fff4dc');
          await s.wait(1.5);
          ui.fade(1, 0.7, '#04080a');
          await s.wait(0.8);
        });
        w = await s.level(() => shore('night'));
        const g = (x: number, z: number) => w.phys.ground(x, z, 9);
        {
          const r = rng(9),
            big: THREE.Vector3[] = [];
          for (const _ of N(120)) {
            const a = r.r(-1.35, 1.35),
              R = r.r(150, 235),
              h = halo(r.pick(['#ffc070', '#ffd8a0', '#ffe4bc']), r.r(1.6, 4.2), 0.9);
            h.position.set(Math.sin(a) * R, r.r(1.5, 9), Math.cos(a) * R);
            w.scene.add(h);
            big.push(h.position);
          }
        }
        const tr = new Truck().add(w);
        tr.put(-1.6, g(-1.6, -16), -16, PI);
        tr.lights(true);
        tr.beaconOn = true;
        lampAt(w, [0, g(0, -11) + 3.0, -12], '#ffd8a0', 46, 18, 0.8, 2.4);
        const ju = s.actor('june', [0.95, -4.2], PI),
          ad = s.actor('ada', [-0.35, -4.6], PI),
          wr = s.actor('wren', [0.2, -4.4], PI),
          ra = s.actor('ray', [0.75, -7.2], 0),
          to = s.actor('toby', [-0.35, -7.7], 0),
          de = s.actor('dez', [2.2, -8.4], -0.3),
          vi = s.actor('vic', [2.9, -9.0], -0.4);
        to.hold('loop', 'R');
        to.empty();
        await s.note("Two o'clock", 'Once', 2);
        await s.cut(async () => {
          s.shot({
            from: s.up(4.4, -9.4, 1.8),
            to: s.up(3.9, -9.0, 1.75),
            look: V(0.1, g(0, -5.5) + 1.1, -5.4),
            fov: 44,
            dur: 11,
            dof: 0.12,
            range: 5,
          });
          ui.fade(0, 1.6);
          await s.wait(2.2);
          s.bg(s.walk(ju, [0.85, -6.2], 1.2, false));
          await s.say('toby', "I've got the *blanket!* You said have one ready! I've had it ready since *ten!*", { to: wr, e: 'happy' });
          s.close(wr, { ang: -0.3, d: 0.98, dur: 6 });
          wr.lookAt(to);
          wr.expr('happy');
          await s.say('wren', "You didn't sit down.", { to: to, after: 0.3 });
          s.close(to, { ang: 0.3, d: 0.98, dur: 5 });
          await s.say('toby', 'Neither did *you*.', { to: wr, after: 0.5 });
          ad.face(PI * 0.8);
          to.put(-1.9, g(-1.9, -7.9), -7.9, 0.5);
          s.two(ad, wr, { side: -1, d: 2, dur: 16 });
          await s.say('ada', "There's the truck. Get in, Wren Calloway.", { to: wr, sad: true, after: 0.3 });
          await s.say('wren', 'In the *back?*', { to: ad, after: 0.5 });
          ad.expr('sad');
          await s.say('ada', 'In the front.', { to: wr, sad: true, after: 0.7 });
          wr.expr('surprised');
          await s.say('wren', 'With the *heater?*', { to: ad, after: 0.4 });
          await s.say('ada', 'With the heater.', { to: wr, sad: true, after: 0.9 });
          ad.do('hug');
          wr.do('hug');
          await s.wait(2.2);
          ra.put(0.75, g(0.75, -7.2), -7.2, 0);
          ju.put(0.95, g(0.95, -6.1), -6.1, PI);
          ra.lookAt(ju);
          s.two(ra, ju, { side: -1, d: 1.9, dur: 8 });
          A.music('sad', 3);
          await s.say('ray', 'Junie. Did you... was she...', { to: ju, sad: true, after: 0.6 });
          ju.expr('sad');
          await s.say('june', 'She walked me to the *door*, Dad.', { to: ra, sad: true, after: 0.9 });
          const hd = () =>
              ju
                .headPos()
                .clone()
                .add(V(-0.1, -0.3, -0.26)),
            m = oneMoth(w, hd().add(V(0, 0.02, 0)), 1.5);
          m.fly = false;
          ju.an.reach = { L: hd() };
          s.shot({ from: V(0.05, g(0.5, -6.6) + 1.42, -7.35), to: V(0.2, g(0.5, -6.6) + 1.38, -7.0), look: hd(), fov: 32, dur: 9, range: 0.7 });
          await s.wait(1.4);
          await s.say('june', 'This one came with me.', { sad: true, after: 1.4 });
          s.close(ra, { ang: 0.25, d: 0.98, dur: 14, push: 0.25 });
          ra.lookAt(hd());
          ra.expr('surprised');
          await s.wait(2.2);
          ra.expr('sad');
          await s.wait(1);
          await s.say('ray', 'Hey, Lin.', { sad: true, after: 1.4 });
          await s.say('ray', 'I left it *on*.', { sad: true, after: 1.8 });
          A.sfx('bell', { v: 0.35, r: 0.5, rev: 1 });
          s.shot({ from: s.up(1.8, -10.4, 1.9), to: s.up(2.4, -12.4, 2.6), look: V(0, 1, 30), fov: 44, dur: 12, dof: 0 });
          for (const a of [ju, ra, ad, wr, to, de, vi]) a.lookAt(V(0, 0, 60));
          await s.wait(2.4);
          await s.say('toby', "Who's ringing it?", { after: 0.6 });
          await s.say('wren', "Somebody who hasn't sat down.", { after: 2 });
          await s.fadeOut(2.2);
        });
      },
    },
    {
      id: 'everybodys-home',
      who: 'Ray',
      name: "Everybody's home",
      run: async (s) => {
        const w = await s.level(() => house('dawn'));
        s.lights('porch', true);
        const ray = s.actor('ray', 'stove', PI),
          R = (t: string, o: any = {}) => s.say('ray', t, o),
          ada = s.actor('ada', 'chairC'),
          june = s.actor('june', [-4.24, 0, 2.22], PI / 2 + 0.12),
          wren = s.actor('wren', [-4.24, 0, 1.78], PI / 2),
          toby = s.actor('toby', [-4.24, 0, 1.32], PI / 2 - 0.12);
        sit(s, ada, 'chairC');
        for (const [a, q, d] of [
          [june, 0.9, 0],
          [wren, 0.15, 0.02],
          [toby, -1, 0.05],
        ] as const) {
          a.an.mode = 'doze';
          a.an.seat = 0.47;
          a.an.lean = q;
          a.expr('asleep');
          a.root.position.x += d;
        }
        const bulb = w.obj.bulb as THREE.Vector3,
          rest = V(bulb.x + 0.1, bulb.y - 0.07, bulb.z + 0.12),
          m = oneMoth(w, rest, 1.6);
        m.fly = false;
        if (w.obj.moths) w.obj.moths.mesh.visible = false;
        A.music('hope', 5);
        thing(w, [-3.75, 0.3, 1.75], (b) => {
          b.use(mat('fabric'), '#a8482f');
          b.surf(
            14,
            10,
            (u, v) => {
              const z = (u - 0.5) * 2.2,
                x = 0.1 - v * 0.7;
              return [x, 0.2 + 0.16 * Math.sin(v * 2.6) + 0.07 * Math.exp(-(((z % 0.62) / 0.2) ** 2)) - (v < 0.12 ? (0.12 - v) * 3.6 : 0), z];
            },
            { us: 3, vs: 2 },
          );
        });
        await s.note('Sunday morning', 'The clocks are right', 2.6);
        await s.cut(async () => {
          s.shot({ from: [-1.75, 1.5, 0.9], to: [-1.9, 1.45, 0.6], look: [-3.6, 0.95, 1.9], fov: 46, dur: 9 });
          await s.fadeIn(2.4);
          await s.wait(2.4);
          await s.say(
            'vic',
            "This has been *Dead Air*. It's five past seven, and it's going to keep on being five past seven for one whole minute.",
            { radio: true, name: 'The kitchen radio', after: 0.3 },
          );
          await s.say('vic', 'You can turn your lights off now. Go back to bed, Marrow.', { radio: true, name: 'The kitchen radio', after: 0.5 });
        });
        s.play(ray);
        s.pov('ray', "Thirty-nine. Everybody's home.");
        await s.all(
          [
            {
              at: V(-3.2, 0.9, 1.75),
              label: 'Tuck them in',
              r: 1.8,
              f: async () => {
                A.sfx('paper', { v: 0.4, r: 0.6 });
                await chat(
                  s,
                  [
                    ['toby', '...is it Tuesday...', { whisper: true, name: 'Toby, asleep' }],
                    ['ray', 'Sunday, bud.', { whisper: true }],
                    ['toby', '...*oh good*...', { whisper: true, name: 'Toby, asleep' }],
                  ],
                  0.3,
                );
              },
            },
            {
              at: V(-3.15, 0.95, -2.4),
              label: 'Coffee for the Chief',
              r: 1.9,
              f: () =>
                s.cut(async () => {
                  ray.put(-2.55, 0, -2.1, -PI / 2);
                  A.sfx('pickup', { v: 0.4 });
                  s.two(ada, ray, { side: 1, d: 2, dur: 7 });
                  await s.say('ada', 'I closed it.', { to: ray, after: 0.3 });
                  s.close(ada, { ang: 0.3, d: 1.05, dur: 12 });
                  ada.expr('happy');
                  await s.say('ada', 'Case number one. October 1951. *Found*.', { sad: true, after: 0.4 });
                  await s.say('ada', "It wants to know what time. I put one o'clock.", { after: 0.3 });
                  await R('Which one?', { to: ada, after: 0.4 });
                  await s.say('ada', 'It only gives you the one *box*.', { to: ray, e: 'smirk', after: 0.6 });
                }),
            },
          ],
          (n) => (n === 2 ? 'See to everybody' : 'One more'),
        );
        w.obj.front.snap(1.5);
        await s.go('Step outside', [0.6, 0, 5.3], 1.1);
        await s.cut(async () => {
          A.music('wonder', 4);
          ray.put(0.15, ray.pos.y, 5.25, 0.35);
          ray.lookAt(rest);
          s.shot({ from: V(1.7, 1.55, 6.9), to: V(1.45, 1.6, 6.5), look: V(0.5, 1.75, 4.9), fov: 40, dur: 9 });
          await s.wait(1.6);
          await R('You can come in, you know.', { to: rest, after: 1 });
          s.shot({
            from: V(rest.x + 0.34, rest.y - 0.12, rest.z + 0.5),
            to: V(rest.x + 0.24, rest.y - 0.08, rest.z + 0.4),
            look: rest,
            fov: 30,
            dur: 7,
            range: 0.4,
          });
          await s.wait(2.2);
          await R("Coffee's on.", { sad: true, after: 1 });
          ray.face(PI);
          A.sfx('moth', { p: rest, v: 0.9 });
          s.shot({ from: V(0.2, 1.65, 6.6), to: V(0.35, 1.6, 6.0), look: V(0.5, 1.55, 2.4), fov: 42, dur: 9, dof: 0.2, range: 4 });
          void m.go([V(0.7, 1.9, 4.9), V(0.5, 1.75, 4.1), V(0.1, 1.7, 2.6), V(-0.5, 1.75, 0.6), V(-1.6, 1.7, -1.4), V(-2.9, 1.8, -2.0)], 6.5);
          await s.wait(5.6);
          ray.face(0.2);
          ray.lookAt(null);
          s.close(ray, { ang: 0.35, d: 1.05, dur: 10, push: 0.2 });
          ray.expr('sad');
          await s.wait(2);
          await R('Seven hundred and thirty-two.', { sad: true, after: 1.4 });
          A.music(null, 3);
        });
        s.play(ray);
        E.player.cy = PI * 0.82;
        await s.use(w.obj.switchP.clone(), 'Turn off the porch light', { goal: "Everybody's home", r: 2.2, hold: 1.4 });
        A.sfx('switch', { v: 1 });
        s.lights('porch', false);
        s.lights('porchspill', false);
        await s.wait(s.fast ? 0.1 : 2.6);
        ui.goal('');
        ui.fade(1, 0.05);
        A.sfx('click', { v: 0.4 });
        await s.wait(2.2);
        E.player.release();
        A.music('credits', 1);
        await ui.credits(
          [
            [
              'You played',
              ['June Maki', 'Toby Maki', 'Dez Whitlock', 'Vic Sorensen', 'Chief Ada Virtanen', 'Wren Calloway', 'Ray Maki', 'and Moose'],
            ],
            [
              'Also in Marrow',
              [
                'Linnea Maki',
                'Dr. Conrad Vale',
                'Elias Calloway',
                'Deputy Gil Arsenault',
                'Fern, of the Blue Heron',
                'Mr. Koski',
                'Posy Dunn, who got the stool',
                'Marcus Whitlock, who carried the load',
              ],
            ],
            ['Dead Air', ['Midnight to six, 1310 AM', "You're not the only one up"]],
            [
              'An original story',
              [
                'Town, people, music, models and moths',
                'all made for this game, from nothing',
                'Built on three.js',
                'Lettered in Caprasimo, Overpass, Permanent Marker and Courier Prime',
              ],
            ],
            ['For anybody', ['who ever left one on']],
          ],
          s.fast ? 0.4 : 46,
        );
        const o = await s.level(() => oldtown('deep'));
        o.obj.pop(1);
        A.music(null, 1);
        const sp = o.obj.signP as THREE.Vector3,
          lp = V(sp.x - 1.9, sp.y + 1.2, sp.z + 0.4),
          Lm = lampAt(o, lp, '#ffb866', 0, 10, 1.3, 3);
        (Lm.h.material as any).opacity = 0;
        thing(o, [lp.x, o.phys.height(lp.x, lp.z), lp.z], (b) => {
          b.use(mat('metal'), '#3c4a44');
          b.cyl(0, 0, 0, 0.055, 0.04, lp.y - o.phys.height(lp.x, lp.z) + 0.06, 10);
        });
        await s.cut(
          async () => {
            const f = V(-0.25, 0, -1).normalize();
            s.shot({
              from: sp
                .clone()
                .addScaledVector(f, 7)
                .add(V(-0.5, 0.3, 0)),
              to: sp
                .clone()
                .addScaledVector(f, 4.2)
                .add(V(-0.7, 0.15, 0)),
              look: sp.clone().add(V(-0.6, 0.15, 0)),
              fov: 40,
              dur: 15,
              dof: 0.25,
              range: 4,
            });
            await s.fadeIn(2.6);
            await s.wait(3.2);
            A.sfx('bell', { v: 0.8, r: 0.5, rev: 1 });
            await s.wait(3);
            A.sfx('switch', { v: 0.6, rev: 1 });
            s.bg(
              glide(s, 0.5, (k) => {
                Lm.i = 34 * k;
                (Lm.h.material as any).opacity = 0.95 * k;
              }),
            );
            await s.wait(2.4);
            const mm = oneMoth(o, lp.clone().add(V(-2.6, 1.6, -1.4)), 2.2);
            void mm
              .go([lp.clone().add(V(-0.8, 0.5, -0.7)), lp.clone().add(V(0.4, 0.2, -0.3)), lp.clone().add(V(0.06, 0.02, -0.16))], 3)
              .then(() => (mm.fly = false));
            await s.wait(3.8);
            ui.fade(1, 0.05);
            A.sfx('switch', { v: 0.7 });
            await s.wait(1.6);
          },
          { bars: false } as any,
        );
        void sit;
        void folk;
      },
    },
  ],
};
