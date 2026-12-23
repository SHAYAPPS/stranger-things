import * as THREE from 'three';
import { E } from '../core/engine';
import { A } from '../core/audio';
import { ui } from '../ui/ui';
import { V, PI, lerp, clamp } from '../core/util';
import type { Dir, Episode } from './director';
import { folk } from '../actors/cast';
import { Truck } from '../actors/truck';
import { Dog } from '../actors/creatures';
import type { Actor } from '../actors/actor';
import { mat, glow } from '../gfx/materials';
import { pool } from '../gfx/fx';
import { board, F } from '../kit/signs';
import { town } from '../levels/town';
import { shore } from '../levels/shore';
import { blackout, chat, crowd, glide, lampAt, mothsAt, near, scent, sit, stand, tag, thing, wave, when } from './kit';
import { doorways, onTheBack, type Door, type DoorsO } from '../play/chase';
/** the station's folding table, its mixer, and a horn on a stick */
function remote(s: Dir) {
  const w = s.w;
  w.obj.horn = V(-53.6, 2.05, -14.0);
  thing(
    w,
    [-51.4, 0.03, -15.2],
    (b) => {
      b.use(mat('plank'), '#8a7458');
      b.box(0, 0.74, 0, 2.1, 0.05, 0.8);
      b.use(mat('metal'), '#6a7074');
      for (const x of [-0.9, 0.9]) for (const z of [-0.3, 0.3]) b.box(x, 0, z, 0.04, 0.74, 0.04);
      b.use(mat('fabric'), '#23405e');
      b.box(0, 0.12, 0.41, 2.1, 0.64, 0.02);
      board(b, 0, 0.44, 0.43, 1.7, 0.42, 'WMRW', { sub: '1310 AM. live, for once', bg: '#1c2f3c', fg: '#ffb454', frame: null, lit: 0.8 });
      b.use(mat(null, { rough: 0.5 }), '#2c2a30');
      b.box(-0.35, 0.79, 0, 0.8, 0.13, 0.42, { r: 0.02 });
      b.use(glow('#7affa0', 3));
      for (let i = 0; i < 6; i++) b.box(-0.65 + i * 0.12, 0.925, 0.1, 0.03, 0.01, 0.03);
      b.use(mat(null, { rough: 0.4 }), '#c8b89a');
      b.box(0.55, 0.79, 0, 0.5, 0.2, 0.34, { r: 0.02 });
    },
    0,
  );
  thing(w, [-53.6, 0.03, -14.0], (b) => {
    b.use(mat('metal'), '#6a7074');
    b.cyl(0, 0, 0, 0.025, 0.025, 1.95, 10);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * PI * 2;
      b.bar(0, 0.5, 0, Math.sin(a) * 0.42, 0, Math.cos(a) * 0.42, 0.014, 5);
    }
    b.push()
      .t(0, 2.05, 0)
      .ry(PI / 2)
      .rx(PI / 2);
    b.use(mat(null, { rough: 0.45, metal: 0.2, side: THREE.DoubleSide }), '#c9c2ac');
    b.lathe(
      0,
      0,
      0,
      [
        [0.05, -0.16],
        [0.055, -0.02],
        [0.09, 0.1],
        [0.16, 0.2],
        [0.27, 0.27],
        [0.29, 0.275],
      ],
      22,
    );
    b.pop();
  });
}
const CROWD: [number, number, number, number, string?][] = [
  [-41, -13.0, PI, 11, 'point'],
  [-43.3, -13.1, PI - 0.3, 12],
  [-38.6, -12.2, PI * 0.8, 14],
  [-31.2, -10.6, 0.1, 17, 'reach'],
  [-28.6, -10.8, -0.2, 18],
  [-15.6, -13.2, PI, 21, 'yell'],
  [-12.6, -13.4, PI + 0.3, 22],
  [-11.2, -12.2, PI + 0.6, 23, 'point'],
  [1, -10.7, 0, 26],
  [3.4, -10.8, -0.3, 27, 'nod'],
  [-22, -16.4, 0.4, 31],
  [8, -12.6, 1.2, 33],
  [9.2, -13.2, -0.7, 34, 'shrug'],
  [27, -10.8, 1.3, 36],
  [28.2, -12.0, 1.5, 38],
  [-6.4, -9.4, 0.8, 41],
];
/** three neighbours who walk up and down all evening */
function strollers(s: Dir) {
  const r: Actor[] = [];
  for (const [i, x, z, d] of [
    [51, -36, -12, 1],
    [53, -4, -11.4, -1],
    [57, 22, -13, 1],
  ] as const) {
    const a = s.actor('st' + i, [x, z], d > 0 ? PI / 2 : -PI / 2, folk(i, 86, 0.5));
    r.push(a);
    s.bg(
      (async () => {
        let k: number = d;
        for (;;) {
          await a.walk(V(x + k * 16, 0.03, z + (i % 3) - 1), 1.05);
          if (s.dead || !a.root.parent) return;
          await s.wait(1.5 + (i % 4));
          k = k === d ? 0 : d;
        }
      })(),
    );
  }
  return r;
}
export const EP6: Episode = {
  n: 6,
  title: 'Lantern Night',
  date: 'Friday 24 October 1986',
  blurb: 'Two hundred lanterns over Main Street, to help the old town find its way home. One of them already has.',
  scenes: [
    {
      id: 'live-for-once',
      who: 'Vic',
      name: 'Live, for once',
      run: async (s) => {
        const w = await s.level(() => town('fest'));
        remote(s);
        crowd(s, CROWD);
        strollers(s);
        for (const l of w.obj.lanternL) l.moths = true;
        const vic = s.actor('vic', 'remote'),
          june = s.actor('june', [-46.6, -13.6], -1.6),
          wren = s.actor('wren', [-46.2, -12.5], -1.6),
          dez = s.actor('dez', [-46.9, -11.4], -1.4);
        vic.hold('mic', 'R', 'mic');
        const Vi = (t: string, o: any = {}) => s.say('vic', t, o);
        A.music('waltz', 2);
        await s.cut(async () => {
          s.shot({ from: [-34, 7.6, -12], to: [-24, 5.7, -11.6], look: [6, 3.4, -12], fov: 46, dur: 15, dof: 0.1 });
          await s.fadeIn(2);
          await s.wait(0.6);
          await Vi("You're listening to *Dead Air* on thirteen-ten AM, and for the first time in its history it is coming to you from *outdoors*.", {
            radio: true,
          });
          await s.title(EP6);
          s.close(vic, { ang: 0.4, d: 1.05, dur: 14, push: 0.25 });
          vic.expr('smirk');
          await Vi(
            "It's the thirty-fifth Lantern Night. The chief asked the council to cancel it. The council said the pasties were already *made*.",
          );
          await Vi('Two hundred lanterns, folks. One for every neighbor who had to leave. So they can find their way back.', { after: 0.5 });
          vic.expr('worried');
          await Vi("Here's some music.", { after: 0.3 });
          vic.lookAt(wren);
          s.two(vic, june, { side: -1, d: 2.2, dur: 6 });
          await Vi("You're *sure* it can do this. Hide in a party.", { to: wren, whisper: true });
          s.close(wren, { ang: -0.35, d: 1.0, dur: 9 });
          wren.lookAt(V(-44, 4.4, -12));
          await s.say('wren', "It can be any light it likes. It just can't be one with *moths*.", { after: 0.4 });
          s.close(dez, { ang: 0.3, d: 1.0, dur: 5 });
          await s.say('dez', "Two hundred lanterns. That's fifty each.", { to: vic });
          s.close(vic, { ang: 0.35, d: 1.05, dur: 6 });
          await Vi("You three look *up*. I'll ask around. People tell me things. It's the microphone.", { to: june, e: 'smirk' });
          s.shot({ from: [-43.6, 1.35, -14.4], to: [-43.9, 1.32, -14.1], look: [-46.4, 1.25, -12.9], fov: 34, dur: 11 });
          wren.lookAt(V(-40, 4.6, -12));
          await s.wait(0.8);
          await s.say('wren', "It's for *us*, isn't it? All this.", { to: june, after: 0.5 });
          june.lookAt(wren);
          await s.say('june', '...Yeah. I guess it always was.', { to: wren });
          wren.expr('happy');
          await s.say('wren', "It's lovely.", { sad: true, after: 1.2 });
        });
        june.lookAt(null);
        wren.lookAt(null);
        dez.lookAt(null);
        s.bg(june.walk(V(-20, 0.03, -12), 1.5));
        s.bg(dez.walk(V(12, 0.03, -11), 1.6));
        tag(wren, june, 1.2, 0.5);
        s.play(vic);
        s.pov('vic', 'Seventeen. The entire night staff.');
        const fern = s.actor('fern', [-30, -8.3], PI),
          kos = s.actor('koski', [-41.2, -15.9], 0),
          dunn = s.actor('dunn', [16.9, -13.1], PI),
          posy = s.actor('posy', [15.8, -13.0], PI);
        void folk;
        const talk = async (a: Actor, f: () => Promise<void>) =>
          s.cut(async () => {
            a.face(vic);
            vic.face(a);
            vic.lookAt(a);
            a.lookAt(vic);
            await s.wait(0.25);
            await f();
            a.lookAt(null);
            vic.lookAt(null);
          });
        await s.all(
          [
            {
              at: [-41.2, -13.9],
              label: 'Interview Mr. Koski',
              r: 2,
              h: 1.1,
              f: () =>
                talk(kos, async () => {
                  s.close(kos, { ang: 0.35, d: 1.1, dur: 22, push: 0.3 });
                  await Vi("Mr. Koski. You're on the air. What's Lantern Night about?", { to: kos });
                  await s.say('koski', 'I was born down there, you know. Second house past the church.', { e: 'neutral' });
                  await s.say('koski', 'My mother used to put a lamp in the window, so my father could find the door in the fog.', { after: 0.6 });
                  await s.say('koski', "I lie awake, some years. I think: what if he's still *looking* for it?", { sad: true, after: 0.9 });
                  s.close(vic, { ang: -0.3, d: 1.05, dur: 5 });
                  vic.expr('sad');
                  await Vi("...We'll be right back.", { after: 0.3 });
                }),
            },
            {
              at: [-30, -10.0],
              label: 'Interview Fern',
              r: 2,
              h: 1.1,
              f: () =>
                talk(fern, async () => {
                  s.two(vic, fern, { side: 1, d: 2.2, dur: 9 });
                  await Vi("Fern, from the Blue Heron. What's Lantern Night about?", { to: fern });
                  await s.say('fern', 'Pie, honey.', { e: 'happy' });
                  await Vi('Officially.', { e: 'smirk' });
                  s.close(fern, { ang: 0.35, d: 1.1, dur: 10 });
                  await s.say('fern', "*Officially*, it's about leaving a light on for folks. Unofficially it's about pie.");
                  await Vi('Seen anything strange tonight?');
                  await s.say('fern', 'Ray Maki let his girl out of his sight for twelve whole minutes. I timed it.', { e: 'worried', after: 0.3 });
                }),
            },
          ],
          (n) => (n === 2 ? 'Ask Main Street about its lights' : 'Ask somebody else'),
        );
        await s.use([16.2, -12.6], 'Interview the Dunns', { goal: 'Try the paper lantern stall', r: 2.3, h: 1, g: '' });
        await talk(dunn, async () => {
          posy.face(vic);
          posy.lookAt(vic);
          s.two(vic, dunn, { side: 1, d: 2.4, dur: 8 });
          await Vi('And who have we got here?', { to: posy });
          await s.say('dunn', 'Say hello to the radio, Posy.', { to: posy, e: 'happy' });
          s.close(posy, { ang: 0.35, d: 0.95, dur: 12, push: 0.2 });
          await s.say('posy', 'Hello, *radio*.', { to: vic, e: 'happy' });
          await Vi("Which lantern's yours?", { to: posy });
          await s.say('posy', 'The low one.', { after: 0.3 });
          await s.say('dunn', "They're all up on the wires, sweetheart.", { to: posy });
          await s.say('posy', 'Not *that* one. The one that says my name.', { after: 0.7 });
          s.close(vic, { ang: -0.3, d: 1, dur: 6, push: 0.2 });
          vic.expr('worried');
          A.music('dread', 2);
          await s.wait(0.8);
          await Vi("Posy. Where's the low one?", { to: posy, after: 0.2 });
          s.shot({ from: [18.4, 1.5, -11.0], to: [18.6, 1.55, -11.0], look: [0, 2.2, -12.4], fov: 40, dur: 5, dof: 0.4, range: 6 });
          posy.do('point');
          posy.face(-PI / 2);
          await s.wait(1.2);
          await s.say('mayor', "Good *evening*, Marrow! If you'd all turn and face the stage!", { radio: true, after: 0.2 });
          A.sfx('cheer', { v: 0.6 });
          vic.face(PI / 2);
          vic.lookAt(V(66, 3, -12));
          dunn.face(PI / 2);
          dunn.lookAt(V(66, 3, -12));
          s.shot({ from: [13.6, 1.6, -11.2], to: [13.8, 1.6, -11.3], look: [60, 3.2, -12], fov: 38, dur: 4, dof: 0.3, range: 6 });
          await s.wait(1.9);
          posy.remove();
          thing(w, [15.8, 0.04, -12.9], (b) => {
            b.use(glow('#ffb060', 2.4));
            b.sphere(0, 0.12, 0, 0.12, 0.12, 0.12, 14, 10);
          });
          s.shot({ from: [14.7, 0.9, -11.6], to: [14.9, 0.7, -11.9], look: [15.8, 0.15, -12.9], fov: 38, dur: 4 });
          dunn.face(-PI / 2);
          dunn.lookAt(null);
          await s.wait(1.1);
          await s.say('dunn', 'Posy? She was right *here*.', { e: 'scared' });
        });
        s.play(vic);
        chat(
          s,
          [
            ['vic', "This is a public service announcement. If you're standing under a lantern, look *up*.", { radio: true }],
            ['vic', "If it hasn't got any moths, step away from it. I'm not kidding. I have never been less kidding.", { radio: true, e: 'worried' }],
            ['vic', 'And if you see a very small girl in a yellow hat, hold her *hand*.', { radio: true }],
          ],
          0.8,
        );
        const L = s.hunter({ at: [-66.6, -11.4], yaw: PI / 2, state: 'script' });
        L.target = null;
        s.stealth = false;
        L.pos.y = -1.42;
        L.openT = L.open = 1;
        L.hotT = 0;
        L.bright = 0.8;
        L.reachK = 0.4;
        const ps = s.actor('posy', [-63.6, -11.7], -PI / 2);
        ps.expr('happy');
        for (const l of w.lights) if (l.p.x < -55 && l.tag && l.p.z < 10) l.on = false;
        blackout(s, (p) => p.x < -58.5);
        s.goal('Find the lantern with no moths');
        await s.go(null, [-57.2, -12], 2.4);
        await s.talkDone(18);
        await s.cut(
          async () => {
            A.music(null, 1.5);
            vic.put(-57.6, 0.03, -12.2, -PI / 2);
            vic.expr('scared');
            s.shot({ from: [-60.9, 0.95, -11.1], to: [-61.2, 0.95, -11.2], look: [-65.6, 1.1, -11.5], fov: 40, dur: 9, dof: 0.5, range: 2.5 });
            await s.wait(1.4);
            await s.say('dunn', "Posy? Over here, honey. It's *bedtime*.", { name: 'The low one', radio: true, after: 0.4 });
            s.close(ps, { ang: 0.5, d: 0.95, dur: 5 });
            await s.say('posy', 'It says it knows the way *home*.', { after: 0.3 });
            s.close(vic, { ang: 0.3, d: 1, dur: 5 });
            await Vi("Posy. That one's *broken*, honey. Walk back to me. Don't run.", { to: ps });
            ps.face(vic);
            ps.lookAt(vic);
            s.shot({
              from: [-61.4, 0.7, -12.9],
              to: [-61.0, 0.75, -13.0],
              look: [-65.8, 0.9, -11.4],
              lookTo: [-65.4, 2.7, -11.4],
              fov: 46,
              dur: 5.5,
              dof: 0.2,
              range: 4,
            });
            await s.wait(0.6);
            A.sfx('lampwake', { v: 1 });
            s.bg(
              glide(s, 3.2, (k) => {
                L.pos.y = lerp(-1.42, 0.02, k);
              }),
            );
            await s.wait(2.6);
            L.hotT = 1;
            L.bright = 1;
            A.sfx('lamphunt', { v: 1 });
            E.shake = 0.8;
            s.bg(s.walk(ps, [-58.4, -12.4], 3.2, false));
            await s.wait(1.1);
          },
          { skip: false },
        );
        await s.attempt(async (n) => {
          if (n) {
            vic.put(-57.6, 0.03, -12.2, PI * 0.75);
            ps.put(-58.2, 0.03, -12.6, PI / 2);
            E.player.frozen = false;
            await s.wait(0.1);
          }
          s.play(vic);
          E.player.cy = PI * 0.7;
          tag(ps, vic, 0.8, 0.4);
          L.put(-65.4, -11.4, PI / 2, 0.02);
          L.target = vic.root;
          L.safe = s.fast;
          L.runV = 1.35;
          L.state = 'script';
          L.set('hunt');
          s.stealth = true;
          A.music('chase', 0.5);
          await s.use(w.obj.horn.clone().setY(1.45), 'Put the microphone to the speaker', {
            goal: 'It hates a clean note. Make one',
            r: 1.7,
            hold: 0.7,
            g: 'reach',
          });
        });
        await s.cut(async () => {
          s.stealth = false;
          const h = w.obj.horn;
          vic.put(-52.7, 0.03, -13.4, -2.2);
          ps.put(-52.0, 0.03, -12.8, -1.8);
          vic.do('reach');
          L.state = 'script';
          L.put(Math.max(-61, L.pos.x), -12.2, PI / 2, 0.02);
          s.shot({ from: [-50.9, 1.75, -12.2], to: [-51.2, 1.72, -12.4], look: [-54.6, 1.75, -13.6], fov: 42, dur: 4.5, dof: 0.4, range: 4 });
          A.sfx('tone', { v: 0.7, r: 2.1 });
          A.sfx('ring', { v: 0.5, r: 1.6 });
          await s.wait(0.5);
          wave(w, h, '#cfe8ff', 15, 1.6, 0.2);
          wave(w, V(h.x, 0.05, h.z), '#cfe8ff', 15, 1.6);
          L.stun = 9;
          L.set('stun');
          A.sfx('lampstun', { v: 1 });
          E.shake = 0.8;
          for (const a of [vic, ps]) a.do('cover');
          await s.wait(1.7);
          s.shot({ from: [-55.2, 1.0, -14.0], to: [-55.0, 1.0, -14.0], look: [-60.6, 2.3, -12.2], fov: 48, dur: 3, dof: 0 });
          await s.wait(1.5);
          s.close(vic, { ang: 0.3, d: 1, dur: 7 });
          vic.expr('worried');
          await Vi("Seventeen years I've been trying *not* to make that noise.", { to: ps });
          s.close(ps, { ang: -0.2, d: 0.95, dur: 5 });
          await Vi('Posy. Can you run?', { to: ps });
          await s.say('posy', "I'm the fastest one in *kindergarten*.", { to: vic, e: 'happy', after: 0.1 });
          await s.fadeOut(0.25);
        });
      },
    },
    {
      id: 'quarter-moon',
      who: 'Vic',
      name: 'Quarter Moon',
      run: async (s) => {
        const w = await s.level(() => town('fest'));
        remote(s);
        const vic = s.actor('vic', [-49.4, -12], PI / 2),
          posy = s.actor('posy', [-49.8, -12.9], PI / 2),
          dez = s.actor('dez', [32.6, -17.6], -0.8),
          june = s.actor('june', [35.6, -17.9], -0.6),
          arc = w.obj.arc,
          cabs = arc.cabs as { l: any; p: THREE.Vector3; n: string }[],
          left = new Set<number>();
        /* on Lantern Night there is a paper lantern over every open door. Those are candles: it cannot pull them out of the wall like everything else */
        const DOORS: Door[] = [
          { at: [-41.8, 0.1, -6.2], lamp: [-41.8, 2.75, -4.5] },
          { at: [-30.2, 0.1, -17.8], lamp: [-30.2, 2.75, -19.5] },
          { at: [-20.3, 0.1, -6.2], lamp: [-20.3, 2.75, -4.5] },
          { at: [-7.7, 0.1, -6.2], lamp: [-7.7, 2.75, -4.5] },
          { at: [6, 0.1, -6.4], lamp: [6, 2.75, -4.5] },
          { at: [15.6, 0.1, -6.2], lamp: [15.6, 2.75, -4.5] },
          { at: [21.3, 0.1, -17.8], lamp: [21.3, 2.75, -19.5] },
          { at: [34, 0.1, -18], lamp: [34, 2.75, -19.5], r: 2.6 },
        ];
        const HALF = 3,
          /* she is six, she looks backwards, and she tells you what she sees */
          SAY: DoorsO['say'] = {
            near: [
              ['posy', "It's *right* behind us.", { e: 'scared' }],
              ['posy', 'Vic. *Vic.*', { e: 'scared' }],
            ],
            looks: [
              ['posy', "It's looking at the lantern.", { whisper: true }],
              ['posy', "It's *counting*.", { whisper: true }],
              ['posy', "It doesn't like the moths.", { whisper: true }],
            ],
            turns: [
              ['posy', 'It turned round.', { whisper: true }],
              ['posy', "It's going the wrong way.", { whisper: true }],
              ['posy', 'Now. Now it went.', { whisper: true }],
            ],
            fails: [
              ['posy', 'The candle is going funny.'],
              ['vic', "This one's going. Hold on tight.", { e: 'scared' }],
            ],
            puff: [
              ['vic', 'One second. One... second.', { breathless: true }],
              ['posy', "You're breathing a *lot*."],
              ['vic', 'How are you this *heavy?*', { breathless: true }],
            ],
          };
        let lights: { off: () => void } | null = null,
          setDown: (() => void) | null = null,
          dark = -64;
        const down = () => {
          setDown?.();
          setDown = null;
        };
        const road = (from: number, to: number) =>
          doorways(s, { L: s.lamp!, list: DOORS.slice(from, to + 1), from: 1, goal: 'Lantern to lantern, to the arcade', say: SAY }).then(
            (l) => (lights = l),
          );
        await s.steps(
          (from, n) => {
            const at = ['street', 'doors', 'machines'].indexOf(from);
            down();
            lights = null;
            s.play(vic);
            vic.expr('scared');
            E.player.canCrouch = at < 2;
            E.player.canRun = true;
            for (const i of cabs.keys()) left.add(i);
            w.setLights('cab', false);
            /* the dark runs down the street faster than anybody */
            if (n || at) dark = 99;
            s.hook((dt) => (dark = Math.min(99, dark + dt * 34)));
            blackout(s, (p) => p.x < dark && p.z < 12, ['cab', 'tower']);
            if (at < 2) {
              const L = s.hunter({ at: at ? [-19, -10.5] : [-60.4, -12.2], yaw: PI / 2, state: 'hunt', sight: 60 });
              L.open = 1;
              setDown = onTheBack(s, vic, posy);
              A.music('chase', 0.3);
            } else {
              s.hunter({ at: [34, 0.03, -9.5], yaw: PI, state: 'script' }).open = 1;
              posy.put(33.4, 0.14, -31.4, 0);
              posy.an.mode = 'curl';
              june.put(35.2, 0.14, -24.6, 0);
              dez.put(37.2, 0.14, -31.6, PI);
            }
          },
          [
            {
              id: 'street',
              tip: [['posy', 'We have to go to the *next* one.', { whisper: true }]],
              at: [-49.4, 0.03, -12],
              yaw: PI / 2,
              run: async (n) => {
                const L = s.lamp!;
                [
                  [-34, -11, 60],
                  [-20, -13, 61],
                  [-8, -11.5, 63],
                  [6, -12.6, 64],
                ].forEach(([x, z, i]) => {
                  const a = s.actor('rn' + i, [x, z], PI / 2, folk(i, 86, 0.5));
                  a.expr('scared');
                  s.bg(
                    (async () => {
                      await s.until(() => L.pos.x > a.pos.x - 26);
                      await a.walk(V(70, 0.03, z), 4.0 + (i % 3) * 0.3);
                      a.remove();
                    })(),
                  );
                });
                if (!n) {
                  await s.fadeIn(0.25);
                  E.player.cy = PI / 2;
                  ui.hint([['run', 'Run']], 4);
                  let told = false;
                  const first = chat(
                    s,
                    [
                      ['posy', 'Is it a *horse?*'],
                      ['vic', "It's not a horse!"],
                      ['dez', 'Vic! The lanterns! Over the doors! Those are *candles!*', { e: 'scared' }],
                    ],
                    0.3,
                  );
                  s.bg(Promise.resolve(first).then(() => void (told = true)));
                  /* the rule, met once, in the first light where there is time to talk */
                  when(
                    s,
                    () => told && L.beat === 'count' && L.beatT > 0.5,
                    () =>
                      chat(
                        s,
                        [
                          ['vic', "Why can't it *see* us?", { whisper: true, e: 'scared' }],
                          ['posy', "There's moths.", { whisper: true }],
                        ],
                        0.2,
                      ),
                  );
                }
                await road(0, HALF);
              },
              say: [
                ['posy', 'It waits till you come *out*.', { whisper: true }],
                ['posy', "I'll look backwards. You look forwards."],
              ],
            },
            {
              id: 'doors',
              tip: [['posy', 'We have to go to the *next* one.', { whisper: true }]],
              at: DOORS[HALF].at,
              yaw: PI / 2,
              run: async () => {
                lights?.off();
                await road(HALF, DOORS.length - 1);
              },
              say: [
                ['posy', "I'll say when it turns round."],
                ['vic', 'Breathe in the light. Run in the dark. Okay.', { e: 'worried' }],
              ],
            },
            {
              id: 'machines',
              tip: [['dez', 'Switch them on, Vic! *All* of them!', { e: 'scared' }]],
              at: [34, 0.14, -23.4],
              yaw: 0,
              run: async (n) => {
                const L = s.lamp!;
                s.stealth = false;
                if (!n)
                  await s.cut(
                    async () => {
                      lights?.off();
                      down();
                      L.state = 'script';
                      L.beat = '';
                      L.path = [];
                      L.put(34, -9.5, PI, 0.03);
                      vic.put(34.0, 0.14, -23.4, PI);
                      posy.follow = null;
                      posy.put(33.4, 0.14, -31.4, 0);
                      posy.an.mode = 'curl';
                      june.put(35.2, 0.14, -24.6, 0);
                      dez.put(37.2, 0.14, -31.6, PI);
                      A.sfx('powerdown', { v: 0.8 });
                      s.shot({ from: [34.6, 1.65, -27.2], to: [34.5, 1.6, -26.6], look: [34, 1.7, -14], fov: 48, dur: 5, dof: 0.2, range: 6 });
                      await s.wait(1);
                      await s.say('dez', 'It pulled the whole *block*. But this place has its own breaker, because of the change machine.');
                      s.close(dez, { ang: 0.4, d: 1.05, dur: 9 });
                      dez.do('reach');
                      A.sfx('switch', { v: 0.8 });
                      await s.say('dez', 'I can give you power. Somebody has to turn them *on*.', { to: vic });
                      s.close(june, { ang: -0.3, d: 1, dur: 4 });
                      await s.say('june', 'It hates a clean note. This place is *eight* of them.', { to: vic, e: 'worried' });
                      L.hotT = 1;
                      A.sfx('lamphunt', { v: 0.9 });
                    },
                    { skip: true },
                  );
                await machines(L);
              },
              say: [
                ['dez', 'Any machine! Any of them!', { e: 'scared' }],
                ['june', 'The *nearest*, Vic. Then the next one.', { e: 'worried' }],
              ],
              end: () => {
                for (const c of cabs) c.l.on = true;
                s.hunter({ at: [34, 0.03, -17.5], yaw: PI, state: 'script' }).open = 1;
                s.stealth = false;
              },
            },
          ],
          {
            friend: {
              who: 'dez',
              ask: 'Vic! Want me to yell when it turns round?',
              yes: 'Yell',
              no: "I've nearly got it",
              then: ['dez', 'I have been waiting my whole *life* for somebody to ask me that.'],
            },
            past: ['posy', 'I shut my eyes. You can shut yours, too.', { whisper: true }],
          },
        );
        down();
        async function machines(L: ReturnType<Dir['hunter']>) {
          vic.expr('scared');
          s.play(vic);
          E.player.cy = 0;
          const notes = [1, 1.122, 1.26, 1.335, 1.498, 1.682, 1.888, 2];
          let k = 0,
            z = -14.2,
            st = 0;
          const hum = s.loop('arcade', { v: 0 });
          L.state = 'script';
          L.target = vic.root;
          L.openT = 1;
          s.stealth = false;
          L.look.copy(vic.pos);
          E.player.canCrouch = false;
          ui.hint([['use', 'Switch on a machine. Each one drives it back']], 6);
          const creep = s.hook((dt) => {
            if (E.cine) return;
            st = Math.max(0, st - dt);
            L.state = st > 0 ? 'stun' : 'script';
            L.stun = 5;
            if (st <= 0) z = Math.max(-31.5, z - dt * (0.86 + 0.05 * k) * (s.easy ? 0.75 : 1));
            L.pos.set(34 + 0.9 * Math.sin(E.t * 0.5), lerp(0.03, 0.14, clamp((-19 - z) / 2)), z);
            L.yaw = PI + 0.25 * Math.sin(E.t * 0.9);
            L.root.rotation.y = L.yaw;
            L.speed = st > 0 ? 0 : 0.95;
            L.path = [];
            L.look.copy(vic.pos).setY(1);
            const d = L.pos.distanceTo(vic.pos);
            A.tension = clamp(1.3 - d / 12);
            ui.threat(clamp(1.1 - d / 12), 1, 0.5, 0.5);
            if (d < 1.45) s.fail('lamp');
          });
          const near1 = () => [...left].sort((a, b) => cabs[a].p.distanceToSquared(vic.pos) - cabs[b].p.distanceToSquared(vic.pos))[0];
          const goal = () => s.goal(left.size > 1 ? `Wake the machines: ${left.size} to go` : 'One more');
          goal();
          for (const i of left)
            w.use(
              'cab' + i,
              cabs[i].p,
              'Start ' + cabs[i].n,
              () => {
                w.unuse('cab' + i);
                left.delete(i);
                cabs[i].l.on = true;
                vic.do('reach');
                A.sfx('coin', { v: 0.6 });
                A.sfx('bleep', { v: 0.9, r: notes[k] });
                A.sfx('powerup', { v: 0.45, r: 0.8 + k * 0.08 });
                k++;
                hum.vol(0.05 * k, 0.2);
                wave(w, V(cabs[i].p.x, 0.2, cabs[i].p.z), '#' + new THREE.Color(cabs[i].l.c).getHexString(), 6, 1);
                z = Math.min(-13, z + 2.5);
                st = 0.5;
                A.sfx('lampstun', { p: L.pos, v: 0.6 });
                E.shake = 0.4;
                goal();
              },
              { r: 1.75 },
            );
          await s.until(() => !left.size, { k: 'use', p: () => cabs[near1() ?? 0].p, r: 1.2, id: 'cab' });
          creep();
          ui.threat(0, 0, 0.5, 0.5);
          A.tension = 0;
          s.goal('');
          w.setLights('cab', true);
        }
        const L = s.lamp!;
        E.player.canCrouch = true;
        await s.cut(async () => {
          A.music(null, 0.4);
          L.state = 'stun';
          L.stun = 9;
          L.pos.z = Math.min(-15.5, L.pos.z + 1);
          vic.put(34.2, 0.14, -25.4, 0);
          s.shot({ from: [34.9, 1.5, -28.6], to: [34.6, 1.55, -27.8], look: [34, 1.9, -16], fov: 50, dur: 4.2, dof: 0.1, range: 7 });
          for (let i = 0; i < 8; i++) A.sfx('bleep', { v: 0.5, r: 1 + (i % 4) * 0.26 });
          A.sfx('bell', { v: 0.8, r: 1.4 });
          wave(w, V(34, 0.2, -24), '#ffd05a', 14, 1.4);
          E.shake = 1.2;
          const z0 = L.pos.z;
          s.bg(
            glide(s, 3.4, (k) => {
              L.pos.z = z0 + k * 8;
              L.bright = 1 - 0.7 * k;
            }),
          );
          await s.wait(2.6);
          A.sfx('glass', { v: 1 });
          await s.wait(0.7);
          L.show(false);
          A.sfx('whoosh', { v: 0.8 });
          await s.wait(0.9);
          stand(posy);
          posy.put(33.2, 0.14, -27.2, 0);
          s.close(posy, { ang: 0.3, d: 0.95, dur: 4 });
          await s.say('posy', "It didn't like the *games*.", { to: vic, e: 'surprised', after: 0.3 });
          s.close(dez, { ang: 0.35, d: 1.05, dur: 6 });
          dez.put(36.2, 0.14, -27.4, -0.9);
          await s.say('dez', 'Eight machines in eight different keys. I think we gave it a *migraine*.', { e: 'smirk' });
          vic.expr('happy');
          s.close(vic, { ang: -0.3, d: 1.05, dur: 6 });
          vic.face(PI);
          await s.say('vic', 'I am never, *ever* going outside again.', { after: 0.8 });
          june.put(33.0, 0.14, -29.6, PI);
          june.lookAt(V(34.4, 1.2, -31.8));
          s.close(june, { ang: 0.3, d: 1.05, dur: 5 });
          june.expr('worried');
          await s.say('june', "Where's Wren?", { after: 1 });
          thing(
            w,
            [33.7, 1.25, -31.9],
            (b) => {
              b.use(mat(null, { rough: 0.4 }), '#d9622c');
              b.box(0, 0, 0, 0.26, 0.09, 0.17, { r: 0.015 });
              b.use(mat(null, { rough: 0.5 }), '#2a2622');
              b.box(0, 0.09, 0.02, 0.17, 0.008, 0.09);
              b.use(glow('#ff4a30', 5));
              b.box(0.1, 0.09, 0.06, 0.018, 0.012, 0.018);
            },
            0.2,
          );
          s.shot({ from: [33.1, 1.65, -31.0], to: [33.3, 1.55, -31.3], look: [33.7, 1.3, -31.9], fov: 34, dur: 7 });
          A.music('sad', 3);
          await s.wait(1.2);
          await s.say('dez', "That's your tape deck. It's *running*.", { after: 0.5 });
          A.sfx('button', { v: 0.8 });
          const h = s.loop('static', { v: 0.02 });
          s.close(june, { ang: 0.35, d: 1.0, dur: 34, push: 0.4 });
          june.put(33.6, 0.14, -30.9, PI);
          await s.wait(1);
          const Wt = (t: string, o: any = {}) => s.say('wren', t, { radio: true, name: 'The tape', ...o });
          await Wt("Is it going round? ...Hello, June. It's Wren Calloway. Sixth grade.", { after: 0.5 });
          await Wt(
            "I've done the sum again. If I stay up here, it keeps Toby. And if it hasn't got Toby, it wants somebody *else*. Someone small, I expect.",
            { after: 0.4 },
          );
          await Wt("So it ought to be me. I'm not being brave. I'm being *tidy*.", { sad: true, after: 0.6 });
          june.expr('sad');
          await Wt('Thank you for the fourth one.', { sad: true, after: 0.5 });
          await Wt('Please tell Ada I got on the truck.', { sad: true, after: 1 });
          A.sfx('button', { v: 0.8, r: 0.8 });
          h.stop();
          await s.say('june', 'No. No, no, *no*.', { e: 'scared', after: 0.1 });
          s.bg(s.walk(june, 'arcdoor', 4.4));
          await s.wait(0.7);
          await s.fadeOut(0.8);
        });
      },
    },
    {
      id: 'tidy',
      who: 'Wren',
      name: 'Tidy',
      run: async (s) => {
        const w = await s.level(() => shore('night'));
        const wren = s.actor('wren', [0.7, -42], 0),
          W = (t: string, o: any = {}) => s.say('wren', t, { whisper: true, ...o });
        A.music('sad', 4);
        const far = lampAt(w, [0.6, 1.4, 58], '#ffb060', 0.1, 6, 3.2, 1);
        (far.h.material as any).opacity = 0;
        far.on = false;
        const under: { m: THREE.Mesh; z: number }[] = [];
        for (let i = 0; i < 9; i++)
          for (const q of [-1, 1]) {
            const m = pool('#ffb868', 3.4, 0) as any;
            m.position.set(q * (3.6 + 0.4 * Math.sin(i * 3)), 0.05, 13 + i * 5.6);
            w.scene.add(m);
            under.push({ m, z: m.position.z });
          }
        await s.cut(async () => {
          s.shot({ from: s.up(3.0, -47, 2.2), to: s.up(2.6, -46, 1.9), look: s.up(0.2, -30, 1.2), fov: 40, dur: 8, dof: 0.2, range: 6 });
          s.bg(s.walk(wren, [0.6, -38], 1.0, false));
          await s.fadeIn(2);
          await s.wait(1.8);
          await W("It's a nice road. They did a good job of it.", { after: 0.6 });
        });
        s.play(wren);
        s.pov('wren', 'Twelve. For the last time.');
        E.player.canRun = false;
        E.player.canCrouch = false;
        E.player.slow = 0.62;
        chat(
          s,
          [
            ['wren', 'Mr. and Mrs. Lindqvist. Miss Aalto. The man with the measuring stick.', { whisper: true }],
            ['wren', 'The trapper. The lady with the radio on. The one who said *thank you*.', { whisper: true }],
            ['wren', "Somebody ought to know their names. I can do that. I'll go round and *ask*.", { whisper: true, after: 1 }],
            ['wren', 'And Da.', { whisper: true, sad: true }],
          ],
          1.3,
        );
        await s.go('Walk to the end of the road', [0.3, -10.4], 1.5);
        s.goal('');
        await s.talkDone(20);
        await s.use([0.35, -9.9], 'Take off your shoes', { r: 2.4, h: 0.2, g: 'low' });
        await s.cut(async () => {
          const g = s.up(0.2, -9.5, 0.03);
          thing(
            w,
            g,
            (b) => {
              b.use(mat(null, { rough: 0.35 }), '#3a2418');
              for (const q of [-0.07, 0.07]) {
                b.box(q, 0, 0, 0.085, 0.05, 0.22, { r: 0.02 });
                b.box(q, 0.03, -0.05, 0.08, 0.05, 0.1, { r: 0.02 });
              }
            },
            0.05,
          );
          wren.put(0.3, s.up(0, -8.6).y, -8.6, 0);
          s.shot({ from: s.up(0.9, -10.6, 0.5), to: s.up(0.75, -10.3, 0.42), look: s.up(0.2, -9.4, 0.08), fov: 34, dur: 6, glow: 1.5 });
          await s.wait(1.6);
          await W("You don't want to get them *wet*.", { after: 0.5 });
          await W("I expect that's what everybody thinks.", { after: 0.6 });
          far.on = true;
          far.i = 14;
          s.shot({ from: s.up(-1.0, -10.6, 1.7), to: s.up(-0.9, -10.2, 1.65), look: V(0.6, 1.3, 30), fov: 34, dur: 7, dof: 0.3, range: 8 });
          s.bg(
            glide(s, 2.4, (k) => {
              (far.h.material as any).opacity = 0.9 * k;
            }),
          );
          A.sfx('lampwake', { v: 0.6 });
          await s.wait(2.6);
          s.close(wren, { ang: 0.35, d: 0.95, dur: 8 });
          wren.expr('neutral');
          await W("I'm not coming because you *called*.", { after: 0.4 });
          await W("I'm coming because I can *count*.", { after: 0.7 });
        });
        s.play(wren);
        E.player.canRun = E.player.canCrouch = false;
        E.player.slow = 0.46;
        const lit = s.hook((dt) => {
          const z = E.player.pos.z;
          for (const u of under) {
            const k = clamp((z + 9 - (u.z - 13) * 0.42) / 5);
            const m = u.m.material as any;
            m.opacity += (0.62 * k - m.opacity) * Math.min(1, dt * 1.5);
          }
        });
        s.goal('Go back');
        await s.go('Go back', [0.3, 10.8], 1.1);
        s.goal('');
        await s.cut(async () => {
          const tr = new Truck().add(w);
          tr.put(1.6, s.up(1.6, -34).y, -34, 0);
          tr.lights(true);
          const june = s.actor('june', [0.6, -13], 0),
            ray = s.actor('ray', [1.8, -17], 0);
          wren.expr('sad');
          A.sfx('horn', { v: 0.5 });
          s.shot({ from: V(1.5, 0.75, 14.2), to: V(1.3, 0.72, 13.8), look: V(0.2, 0.75, 6), fov: 38, dur: 6, dof: 0.6, range: 3 });
          s.bg(s.walk(june, [0.7, 1.5], 4.4, false));
          s.bg(s.walk(ray, [1.4, -0.6], 4.0, false));
          await s.wait(1.1);
          await s.say('june', 'WREN!', { e: 'scared', after: 0.3 });
          wren.face(PI);
          await s.wait(0.9);
          s.close(wren, { ang: 0.25, d: 1.05, dur: 14, push: 0.3 });
          await s.say('wren', "You'll need a blanket ready. He'll be *ever* so cold.", { to: june, sad: true });
          s.close(june, { ang: -0.2, d: 1.1, dur: 6 });
          june.do('reach');
          await s.say('june', "We'll find another way! I'll find another *way!*", { to: wren, sad: true, e: 'sad' });
          s.close(wren, { ang: 0.2, d: 0.92, dur: 8, push: 0.2 });
          await s.wait(0.6);
          await s.say('wren', "I'll try not to sit down.", { to: june, sad: true, after: 1.1 });
          wren.face(0);
          s.shot({ from: V(-1.9, 1.5, 3.4), to: V(-1.6, 1.4, 4.2), look: V(0.4, 0.4, 13), fov: 36, dur: 9, dof: 0.3, range: 8 });
          s.bg(s.walk(wren, [0.4, 17.5], 0.85, false));
          ray.do('hold');
          june.put(0.9, s.up(0.9, 3.4).y, 3.4, 0);
          ray.put(1.3, s.up(1.3, 2.9).y, 2.9, 0);
          s.bg(
            glide(s, 5, (k) => {
              far.to(V(0.6, 1.4, lerp(58, 24, k)));
            }),
          );
          await s.wait(4.6);
          const y0 = wren.pos.y;
          s.bg(
            glide(s, 1.6, (k) => {
              wren.pos.y = y0 - k * 1.4;
            }),
          );
          A.sfx('bubble', { v: 0.7 });
          await s.wait(1.1);
          wave(w, V(0.4, 0.04, 17), '#ffd8a0', 13, 2.6, 0.02);
          far.on = false;
          (far.h.material as any).opacity = 0;
          lit();
          s.bg(
            glide(s, 2.6, (k) => {
              for (const u of under) (u.m.material as any).opacity *= 1 - clamp(k * 3 - (u.z - 13) / 26);
            }),
          );
          A.sfx('deepbell', { v: 0.9, rev: 1 });
          await s.wait(3);
          s.two(june, ray, { side: -1, d: 2.2, dur: 9 });
          june.expr('sad');
          ray.expr('sad');
          ray.do('hug');
          await s.wait(3.4);
          await s.fadeOut(2.4);
          await s.wait(1);
        });
      },
    },
    {
      id: 'very-small-dog',
      who: 'Moose',
      name: 'A very small dog',
      run: async (s) => {
        const w = await s.level(() => shore('dawn'));
        const g = (x: number, z: number) => w.phys.ground(x, z, 9),
          dog = new Dog().add(w),
          june = s.actor('june', [-8.2, -6.4], 0.15),
          ray = s.actor('ray', [-7.55, -6.45], 0.1);
        const tr = new Truck().add(w);
        tr.put(-5.6, g(-5.6, -15), -15, 0.5);
        tr.lights(false);
        const by = g(-8.2, -6.6) + 0.02;
        for (const [a, x] of [
          [june, -8.6],
          [ray, -7.95],
        ] as const) {
          a.put(x, by, -6.55, 0.15);
          a.an.mode = 'sit';
          a.expr('sad');
          a.an.hunch = 0.5;
          a.lookAt(V(-4, 0.3, 12));
        }
        dog.put(-7.4, g(-7.4, -5.5), -5.5, 0.2);
        dog.sitT = 1;
        dog.wag = 0;
        A.music(null, 1);
        const Mo = (t: string, o: any = {}) => s.say('moose', t, { ...o });
        const T = V(19.5, g(19.5, 1.6), 1.6),
          toby = s.actor('toby', T, 1.2);
        toby.an.mode = 'curl';
        toby.expr('still');
        await s.cut(async () => {
          s.shot({ from: V(-5.9, by + 1.25, -3.6), to: V(-6.3, by + 1.15, -4.0), look: V(-8.2, by + 0.85, -6.5), fov: 38, dur: 9 });
          await s.fadeIn(2.6);
          await s.wait(2.6);
          await s.say('ray', 'You should sleep.', { to: june, sad: true, after: 0.6 });
          await s.say('june', '*You* should sleep.', { sad: true, after: 1 });
          s.shot({
            from: V(-6.6, dog.pos.y + 0.32, -4.6),
            to: V(-6.75, dog.pos.y + 0.3, -4.75),
            look: V(-7.4, dog.pos.y + 0.26, -5.5),
            fov: 34,
            dur: 8,
          });
          await s.wait(1.4);
          dog.sniff = 1;
          A.sfx('sniff', { v: 0.8 });
          await s.wait(1.2);
          dog.sniff = 0;
          dog.sitT = 0;
          dog.wag = 1;
          A.music('wonder', 2);
          await s.wait(0.8);
        });
        dog.sitT = 0;
        E.player.isDog(dog);
        s.pov('moose', 'Nine pounds. Has a *job*.');
        ui.hint(
          [
            ['W', 'Trot'],
            ['run', 'Run'],
            ['use', 'Sniff'],
          ],
          8,
        );
        const Y = (x: number, z: number) => V(x, g(x, z), z);
        const legs: [THREE.Vector3[], string, [string, string][], string][] = [
          [
            [Y(-7.4, -5), Y(-10, -8), Y(-12.6, -7.6), Y(-15.4, -7.2), Y(-17.6, -8.4)],
            'Follow the smell',
            [
              ['*Boat*. Worms. A sandwich, ages ago.', ''],
              ['Not *him*.', ''],
            ],
            '#8fc0b0',
          ],
          [
            [Y(-17.6, -8.4), Y(-14, -11.6), Y(-9, -14.2), Y(-5.2, -15.0), Y(-2.6, -14.6), Y(-0.6, -13.0), Y(0.5, -10.6)],
            "That wasn't it. Try again",
            [
              ['*Shoes*. The wet girl. She gave me crust.', ''],
              ["She went in. She didn't come *out*.", ''],
            ],
            '#9fb4e0',
          ],
          [
            [Y(0.5, -10.6), Y(4.4, -11.2), Y(7.6, -7.4), Y(9.4, -4.2), Y(11.4, -2.4)],
            "There's something else",
            [
              ['Peanut butter. Hockey tape. *Feet*.', ''],
              ["That's him. That's *HIM*.", ''],
            ],
            '#ffb454',
          ],
        ];
        for (const [pts, goal, ls, col] of legs) {
          const sc = scent(w, pts, col),
            e = pts[pts.length - 1];
          await s.use(e.clone().setY(e.y + 0.3), 'Sniff', { goal, r: 1.3, g: '' });
          dog.sniff = 1;
          A.sfx('sniff', { v: 0.9 });
          E.player.frozen = true;
          await s.wait(1.1);
          E.player.frozen = false;
          dog.sniff = 0;
          sc.off();
          chat(
            s,
            ls.map((l) => ['moose', l[0], {}]),
            0.2,
          );
          await s.wait(0.5);
        }
        A.music('hope', 1.5);
        A.sfx('bark', { v: 0.8 });
        dog.bark = 1;
        scent(w, [Y(11.4, -2.4), Y(14, -0.6), Y(16.6, 0.8), Y(19, 1.5)], '#ffc060', 190);
        await s.talkDone(5);
        await s.use(T.clone().setY(T.y + 0.3), 'Lick his face', { goal: 'Go!', r: 1.5, g: '' });
        dog.sniff = 0.7;
        A.sfx('sniff', { v: 0.6, r: 1.3 });
        await s.wait(1);
        await Mo('Cold. *Cold*. Wake up. Wake up.', { after: 0.2 });
        dog.sniff = 0;
        for (let i = 0; i < 3; i++) {
          await s.use(T.clone().setY(T.y + 0.35), 'Bark', { goal: i ? 'LOUDER' : 'Tell everybody', r: 3, id: 'bk' + i, g: '' });
          A.sfx('bark', { v: 0.9 + i * 0.2, r: 1 - i * 0.04, rev: 0.4 });
          dog.bark = 1;
          await s.wait(0.35);
          A.sfx('bark', { v: 0.9 + i * 0.2, rev: 0.4 });
          dog.bark = 1;
          await s.wait(0.4);
        }
        await s.cut(async () => {
          stand(june);
          june.an.hunch = 0;
          stand(ray);
          ray.an.hunch = 0;
          june.put(6.4, g(6.4, -7.6), -7.6, 0.9);
          ray.put(2.4, g(2.4, -10.6), -10.6, 0.9);
          dog.put(T.x - 0.75, T.y, T.z + 0.35, 1.2);
          dog.wag = 1;
          s.shot({
            from: V(T.x + 1.7, T.y + 0.5, T.z + 1.3),
            to: V(T.x + 1.5, T.y + 0.5, T.z + 1.1),
            look: V(T.x - 3, T.y + 0.7, T.z - 2.4),
            fov: 44,
            dur: 6,
            dof: 0.4,
            range: 3,
          });
          june.expr('worried');
          await s.say('june', 'Moose? What are you... *Moose!*', { after: 0 });
          june.expr('surprised');
          s.bg(s.walk(june, [T.x - 0.72, T.z - 0.5], 4.6, false));
          s.bg(s.walk(ray, [T.x - 2.4, T.z - 1.6], 4.2, false));
          await s.wait(2.7);
          june.put(T.x - 0.55, T.y, T.z - 0.42, 0.9);
          june.an.mode = 'kneel';
          await s.say('june', 'Toby. Toby. *Toby*.', { to: toby, sad: true, e: 'scared', after: 0.8 });
          s.close(toby, { ang: 0.5, d: 0.9, h: 0.35, dur: 9, push: 0.2 });
          await s.wait(1.4);
          A.sfx('breath', { v: 0.8 });
          toby.expr('neutral');
          await s.wait(0.7);
          await s.say('toby', "...You're on my *foot*.", { whisper: true, after: 0.6 });
          toby.an.mode = 'sit';
          toby.an.seat = 0.17;
          toby.put(T.x, T.y, T.z, -2.1);
          june.do('hug');
          toby.do('hug');
          s.two(june, toby, { side: 1, d: 1.9, dur: 14 });
          june.expr('sad');
          toby.expr('sad');
          await s.wait(2.6);
          await s.say('toby', "I didn't sit down, June.", { sad: true, to: june, after: 0.6 });
          await s.say('june', "I know. I know you *didn't*.", { sad: true, to: toby, after: 1 });
          ray.put(T.x - 1.5, T.y, T.z - 1.1, 0.9);
          ray.an.mode = 'kneel';
          ray.expr('sad');
          s.shot({
            from: V(T.x + 3.6, T.y + 1.0, T.z - 3.6),
            to: V(T.x + 4.2, T.y + 1.3, T.z - 4.2),
            look: V(T.x - 0.4, T.y + 0.5, T.z),
            fov: 38,
            dur: 14,
            dof: 0.2,
            range: 6,
          });
          await s.wait(2.2);
          await s.say('toby', 'Is it Tuesday?', { after: 0.3 });
          await s.say('ray', "It's Saturday, bud.", { sad: true, to: toby, after: 0.3 });
          await s.say('toby', 'I missed *cartoons?*', { e: 'surprised', after: 1.6 });
          june.lookAt(V(0, 0, 30));
          s.shot({
            from: s.up(-0.6, -12, 0.42),
            to: s.up(-0.5, -11.7, 0.42),
            look: s.up(0.2, -9.4, 0.1),
            lookTo: V(0.2, 0.6, 20),
            fov: 36,
            dur: 10,
            dof: 0.6,
            range: 3,
          });
          thing(
            w,
            s.up(0.2, -9.5, 0.03),
            (b) => {
              b.use(mat(null, { rough: 0.35 }), '#3a2418');
              for (const q of [-0.07, 0.07]) {
                b.box(q, 0, 0, 0.085, 0.05, 0.22, { r: 0.02 });
                b.box(q, 0.03, -0.05, 0.08, 0.05, 0.1, { r: 0.02 });
              }
            },
            0.05,
          );
          A.music('sad', 3);
          await s.wait(5.2);
          A.sfx('deepbell', { v: 0.5, rev: 1 });
          await s.wait(1.6);
          await s.fadeOut(2.4);
        });
      },
    },
  ],
};
void F;
void mothsAt;
void near;
void sit;
void when;
