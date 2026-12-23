// What hunts, watches and catches, one thing at a time, in a bare yard that is built in a moment. ?try=neighbors and so on: docs/handbook/danger.md
import * as THREE from 'three';
import type { Dir, P3, Said, StepsO } from '../story/director';
import { LEVELS } from '../levels/index';
import { Bearing, Chart, Crayon, Film, Hold, Hum, Rec, Toll, Tuner, Winch, Wires, type Mini } from '../story/mini';
import { E } from '../core/engine';
import { A } from '../core/audio';
import { ui } from '../ui/ui';
import { World } from '../core/world';
import { lerp, PI, V } from '../core/util';
import { mat } from '../gfx/materials';
import { streetLamp } from '../kit/ext';
import { Flora } from '../kit/flora';
import { crate } from '../kit/street';
import { chat, tag, thing, twin } from '../story/kit';
import { patrol, rounds, sayWhen, tuck, Watcher } from '../story/stealth';
import { aloud, carry, handbell, noise } from '../play/noise';
import { deck } from '../play/deck';
import {
  chainProp,
  doorways,
  gateProp,
  hand,
  lowChain,
  onTheBack,
  oneAtATime,
  realLamp,
  shove,
  stepForStep,
  tripCable,
  whileDark,
  type Post,
} from '../play/chase';
import { chairs, refuse } from '../play/traps';
const q = new URLSearchParams(location.search);

// ---- a yard to practice in
interface YardO {
  /** things to stand behind: x, z, width, depth, height (2.2) */
  walls?: number[][];
  /** hedges to hide in: x, z, yaw */
  hides?: number[][];
  /** street lamps: x, z, yaw, and 1 for one that has no moths */
  lamps?: number[][];
}
/** forty-four by twenty-eight meters of wet road at night. North is -z, as everywhere */
function yard(o: YardO = {}) {
  const w = new World(5),
    b = w.b;
  w.name = 'yard';
  w.env = {
    sky: {
      top: '#0a1226',
      mid: '#182840',
      low: '#2c3e54',
      stars: 0.7,
      cloud: 0.4,
      cloudCol: '#121c2c',
      cloudLit: '#30425c',
      moon: [0.3, 0.5, 0.8],
      moonI: 1,
    },
    fog: { c: '#1a283a', sun: '#30465c', d: 0.012, k: 0.05, y: 0, max: 0.9 },
    sun: { c: '#9cbcf0', i: 1.5, dir: [0.3, 0.7, 0.6] },
    hemi: { s: '#5a7098', g: '#2c3230', i: 1.2 },
    env: 0.65,
    wet: 0.35,
    rim: '#34507a',
    amb: 'night',
    surface: 'road',
    post: { exposure: 1.2, bloom: 0.6, vig: 0.5 },
  } as any;
  w.phys.height = () => 0;
  w.phys.bounds = [-21.6, -13.6, 21.6, 13.6];
  b.use(mat('asphalt'), '#8a8f92');
  b.box(0, -0.2, 0, 60, 0.2, 44);
  b.use(mat('plank'), '#6a5a48');
  for (const [x, z, W, D] of [
    [0, -14, 44, 0.12],
    [0, 14, 44, 0.12],
    [-22, 0, 0.12, 28],
    [22, 0, 0.12, 28],
  ])
    b.box(x, 0, z, W, 1.5, D, { solid: true });
  for (const [x, z, W, D, H = 2.2] of o.walls || []) b.use(mat('siding'), '#8a9a90').box(x, 0, z, W, H, D, { solid: true });
  const f = new Flora(w);
  for (const [x, z, yaw] of o.hides || []) {
    f.hedge(x - 0.9 * Math.cos(yaw), z + 0.9 * Math.sin(yaw), x + 0.9 * Math.cos(yaw), z - 0.9 * Math.sin(yaw), 1.5);
    w.hide(x, z, yaw, true);
  }
  for (const [x, z, yaw, bare] of o.lamps || []) streetLamp(w, x, z, yaw, { moths: !bare, i: 60 });
  crate(b, 20.6, 0, 12.6, 0.3);
  crate(b, 19.7, 0, 12.9, -0.2, undefined, 4);
  b.build(w.scene);
  (f as any).build?.();
  return w;
}
/** somebody in the yard whom you can move */
async function stand(s: Dir, o: YardO, who: string, at: number[], yaw = PI) {
  await s.level(() => yard(o));
  const a = s.actor(who, at as any, yaw);
  s.play(a);
  E.player.cy = yaw;
  E.player.canCrouch = E.player.canRun = true;
  return a;
}
/** one act by itself, with everything that belongs to being caught: black for a second, one line, again */
const act = (s: Dir, at: P3, yaw: number, set: (n: number) => void, run: (n: number) => Promise<void>, o: StepsO = {}) =>
  s.steps((_, n) => set(n), [{ id: 'try', at, yaw, run }], o);
const own = (who: string, t: string): Said => [who, t, { whisper: true }];

// ---- people with flashlights
/** Arvo goes up and down between two sheds, and Moose barks when he is asked to. &easy=1: Wren says when, &light=0: what they do without a flashlight */
async function neighbors(s: Dir) {
  const june = await stand(
    s,
    {
      walls: [
        [-6, 5, 5, 2.4],
        [5, 1.5, 5, 2.4],
        [-7, -5, 4, 2.2, 1.1],
      ],
      hides: [
        [-13, 1, 0],
        [12, -4, 0],
      ],
      lamps: [
        [-20, -12, 0.8],
        [20, -12, -0.8, 1],
      ],
    },
    'june',
    [0, 12],
  );
  const wren = s.actor('wren', [0.8, 12.8], PI);
  await act(
    s,
    [0, 12],
    PI,
    (n) => {
      const a = s.actor('arvo', [-12, -1.4], PI / 2);
      a.hold('torch', 'R', 'torch');
      const W = new Watcher(s, a, {
        light: q.get('light') !== '0',
        kind: true,
        lines: {
          calm: ['*Toby!*', "There's cocoa, Toby!", 'Toby?'],
          curious: ['Toby?'],
          look: ['Hey, buddy. Hold still.'],
          heard: ['Who let *you* out?'],
          come: ['Toby! *Wait!*'],
          back: ['...No. Just leaves.'],
          found: ["Juney? Go on home, honey. We've got this street."],
        },
      });
      patrol(s, a, [s.pt([-12, -1.4]), s.pt([12, -1.4])], { v: 1.1, wait: [3, 5] });
      wren.put(0.8, 0, 12.8, PI);
      tag(wren, june, 0.9, 0.3);
      tuck(s, wren, [W]);
      carry(s, 'bark');
      if (s.easy || q.has('easy')) sayWhen(s, 'wren', [W]);
      E.player.crouch = s.stealth = true;
      A.music('dread', 2);
    },
    async (n) => {
      if (!n) await s.fadeIn(0.3);
      await s.go('Get to the far fence', [0, -12], 2.2);
    },
    {
      say: [own('wren', 'The light on the *ground* is where he looks.')],
      friend: { who: 'wren', ask: 'Want me to say when?', yes: 'Say when', no: "I've got it" },
    },
  );
}
/** two sailors with a round: they talk, one of them says his line, they walk apart, they yawn, they come back */
async function sailors(s: Dir) {
  await stand(
    s,
    {
      walls: [
        [-7.5, 2, 9, 1],
        [7.5, 2, 9, 1],
        [0, -4, 6, 1.4],
        [-11, 8, 2, 2],
        [11, 8, 2, 2],
      ],
      lamps: [[-20, -12, 0.8]],
    },
    'dez',
    [0, 12],
  );
  await act(
    s,
    [0, 12],
    PI,
    () => {
      const [a, b] = ['ochoa', 'krug'].map((id, i) => {
        const m = s.actor(id, [i ? 0.8 : -0.8, -0.8], i ? -PI / 2 : PI / 2, twin('guard', i ? 44 : 20));
        m.hold('torch', 'R', 'torch');
        return new Watcher(s, m, {
          light: true,
          lines: { look: ['Who is that?'], come: ['Hey. *Hey!*'], back: ['Nothing.'], found: ['There you are.'] },
        });
      });
      rounds(s, a, b, {
        a: [
          [-14, -1],
          [-0.8, -0.8],
        ],
        b: [
          [14, -1],
          [0.8, -0.8],
        ],
        end: ['ochoa', 'Okay. Once around.'],
        talk: [
          [
            ['krug', 'You ever see the bottom of it?'],
            ['ochoa', "It's a *lake*, Lyle."],
          ],
          [
            ['ochoa', 'What did you have for supper?'],
            ['krug', 'The brown one.'],
          ],
        ],
      });
      E.player.crouch = s.stealth = true;
    },
    async (n) => {
      if (!n) await s.fadeIn(0.3);
      await s.go('Get to the far fence', [0, -12], 2.2);
    },
    { say: [own('dez', 'They talk, I walk.')] },
  );
}
/** June's deck: four tapes, a neighbor who listens and a lamp that listens. Tap: it plays in your hand. Hold: it is put down and counts to three */
async function deckTry(s: Dir) {
  await stand(
    s,
    {
      walls: [
        [-5, 3, 6, 1.4],
        [6, 5, 5, 1.4],
        [6, -4, 6, 1.4],
      ],
      hides: [[-13, 6, 0]],
      lamps: [[18, 10, -2.4]],
    },
    'june',
    [0, 12],
  );
  await act(
    s,
    [0, 12],
    PI,
    () => {
      const a = s.actor('arvo', [-9, -1], PI / 2);
      a.hold('torch', 'R', 'torch');
      new Watcher(s, a, { light: true, kind: true, lines: { heard: ["That's that *dog* again."], back: ['...No.'], found: ['Go on home, honey.'] } });
      patrol(s, a, [s.pt([-9, -1]), s.pt([1, -1])], { v: 1, wait: 4 });
      s.hunter({ at: [13, -9], yaw: -PI / 2, state: 'post', sight: 11 }).set('lure');
      const D = deck(s, ['bark', 'bell', 'toby', 'door']);
      if (s.fast) s.bg(D.played(['bark']).then(() => undefined));
      s.stealth = true;
    },
    async (n) => {
      if (!n) await s.fadeIn(0.3);
      await s.go('Get to the far fence', [-2, -12], 2.2);
    },
  );
}

// ---- the Lamplighter and its rules
/** alone with it. The goal says what it is and what it feels. &state=lure (on its round), post, hunt, search */
async function lamplighter(s: Dir) {
  await stand(
    s,
    {
      walls: [
        [-6, 4, 6, 1.4],
        [6, 4, 6, 1.4],
        [0, -3, 5, 1.4],
        [-13, -4, 1.4, 6],
      ],
      hides: [
        [-15, 6, PI / 2],
        [14, -3, 0],
      ],
      lamps: [
        [-20, -12, 0.8],
        [20, 12, -2.4],
      ],
    },
    'june',
    [0, 12],
  );
  await act(
    s,
    [0, 12],
    PI,
    () => {
      const st = (q.get('state') || 'lure') as any,
        L = s.hunter({
          at: [10, -8],
          yaw: -PI / 2,
          state: st === 'lure' ? 'post' : st,
          rest: 5,
          patrol: [
            [10, -8],
            [-10, -8],
            [-10, 0],
            [10, 0],
          ],
        });
      if (st === 'lure') L.set('lure');
      let was = '';
      s.hook(() => {
        const now = `${L.state} ${L.beat}`;
        if (now !== was && !s.failT) s.goal((was = now));
      });
      carry(s, 'bikebell');
    },
    async (n) => {
      if (!n) await s.fadeIn(0.3);
      s.want = { k: 'reach', p: s.pt([0, -12]), r: 2 };
      await s.until(() => E.player.pos.z < -10.5);
    },
  );
}
/** a hand bell has a swing: one stroke, and the next when the ring on the ground has come home */
async function bell(s: Dir) {
  const a = await stand(s, { lamps: [[-20, -12, 0.8]] }, 'ada', [0, 10]);
  await act(
    s,
    [0, 10],
    PI,
    () => {
      const L = s.hunter({ at: [0, -10], state: 'hunt' });
      L.pace = () => 2.6;
      handbell(s, a);
    },
    async (n) => {
      if (!n) await s.fadeIn(0.3);
      let hit = 0;
      const L = s.lamp!;
      s.goal('Hit it with the bell, twice');
      let was: string = L.state;
      s.hook(() => {
        if (L.state === 'stun' && was !== 'stun') hit++;
        was = L.state;
      });
      if (s.fast)
        for (let i = 0; i < 2; i++) {
          await s.until(() => L.state !== 'stun');
          await s.wait(1);
          L.ring(a.pos, 40, 1);
        }
      await s.until(() => hit > 1);
    },
  );
}
/** Toby counts, and it stops for the end of the sum */
async function counting(s: Dir) {
  const a = await stand(s, { lamps: [[-20, 12, 2.4]] }, 'toby', [0, 11]);
  await act(
    s,
    [0, 11],
    PI,
    () => {
      const L = s.hunter({
        at: [8, -2],
        yaw: -PI / 2,
        state: 'post',
        rest: 3,
        patrol: [
          [8, -2],
          [-8, -2],
        ],
      });
      L.set('lure');
      aloud(s, a);
    },
    async (n) => {
      if (!n) await s.fadeIn(0.3);
      await s.go('Get past it. It waits for *ten*', [0, -12], 2.2);
    },
  );
}

// ---- acts for a chase
/** a cable across the road, and it takes steps */
async function cable(s: Dir) {
  const ray = await stand(s, { walls: [[-6, 0.5, 2, 5, 1.6]], lamps: [[-20, -12, 0.8]] }, 'ray', [-1, 12]);
  thing(s.w, [6, 0, 0], (b) => b.use(mat('metal'), '#5a5048').box(0, 0, 0, 0.3, 0.6, 0.3));
  await act(
    s,
    [-1, 12],
    PI,
    () => void s.hunter({ at: [0, 13.4], yaw: PI, state: 'hunt' }).put(3, 13.4, PI),
    async (n) => {
      if (!n) await s.fadeIn(0.3);
      await tripCable(s, {
        L: s.lamp!,
        a: () => V(-4.8, 0.9, 0),
        b: () => V(6, 0.12, 0),
        lever: [-4.4, 0, -1.2],
        round: [
          [-4.3, 0, -1.6],
          [-4.6, 0, -3.4],
          [-8, 0, -3.4],
          [-8, 0, 4.2],
          [-4.4, 0, 4.2],
        ],
      });
      ray.expr('happy');
      await s.wait(2);
    },
  );
}
/** somebody small by the hand: a chain to duck under, and a gap for one */
async function handTry(s: Dir) {
  const june = await stand(
    s,
    {
      walls: [
        [-6.4, -4, 9.6, 0.3, 1.2],
        [7, -4, 10.4, 0.3, 1.2],
      ],
      lamps: [
        [-20, 12, 2.4],
        [20, -12, -0.8],
      ],
    },
    'june',
    [-18, 9],
    PI / 2,
  );
  const wren = s.actor('wren', [-18.8, 8.2], PI / 2);
  chainProp(s.w, [-4, 0, 13.9], [-4, 0, -3.8], { sign: 'Closed', sub: 'Mind the chain' });
  gateProp(s.w, [0.1, 0, -4], PI, { l: 1.3, r: 1.3 });
  await act(
    s,
    [-18, 9],
    PI / 2,
    () => {
      wren.put(-18.8, 0, 8.2, PI / 2);
      s.hunter({ at: [-21, 12], yaw: PI / 2, state: 'hunt' });
    },
    async (n) => {
      if (!n) await s.fadeIn(0.3);
      const h = hand(s, june, wren),
        c = lowChain(s, [-4, 0, 13.9], [-4, 0, -3.8], { h });
      await h.go('Under the chain', [2, 4], 2.2);
      c.off();
      const g = oneAtATime(s, h, [0.1, 0, -4], PI);
      await h.go('Through the gap', [0.1, -11], 2.4);
      g.off();
      h.off();
    },
  );
}
/** a bookcase before the door, and it is coming. Push, ring, push */
async function push(s: Dir) {
  const ada = await stand(
    s,
    {
      walls: [
        [-6.5, -8, 11, 0.3],
        [6.5, -8, 11, 0.3],
      ],
      lamps: [[-20, 12, 2.4]],
    },
    'ada',
    [0, 4],
  );
  const it = thing(s.w, [0, 0, -7.4], (b) => b.use(mat('wood'), '#6a4c34').box(0, 0, 0, 2.2, 1.9, 0.5)),
    col = s.w.phys.box(0, -7.4, 2.2, 0.5, 0, 1.9);
  await act(
    s,
    [0, 4],
    PI,
    () => {
      it.position.x = 0;
      const L = s.hunter({ at: [0, 13], state: 'hunt' });
      L.pace = () => 1.9;
      handbell(s, ada);
    },
    async (n) => {
      if (!n) await s.fadeIn(0.3);
      await shove(s, {
        at: [0, 0, -6.4],
        label: 'Push',
        goal: 'Get the bookcase out of the way',
        sec: 5,
        move: (k) => {
          it.position.x = 2.3 * k;
          if (col) (col as any).x = 2.3 * k;
        },
      });
      await s.go('Out', [0, -11.5], 1.8);
    },
  );
}
/** from lantern to lantern with a child on your back */
async function doors(s: Dir) {
  const vic = await stand(s, {}, 'vic', [-19, 8], PI / 2),
    posy = s.actor('posy', [-19.5, 9], PI / 2);
  let down: (() => void) | null = null;
  const list = [
    [-10, -4],
    [-1, 9],
    [8, -5],
    [18, 6],
  ].map(([x, z]) => {
    thing(s.w, [x, 0, z + 1.2], (b) => b.use(mat('wood'), '#4a3a2c').cyl(0, 0, 0, 0.06, 0.05, 2.9, 8));
    return { at: [x, 0, z] as P3, lamp: [x, 2.7, z + 1.1] as P3 };
  });
  await act(
    s,
    [-19, 8],
    PI / 2,
    () => {
      down?.();
      down = onTheBack(s, vic, posy);
      s.hunter({ at: [-20, -4], yaw: PI / 2, state: 'hunt' });
    },
    async (n) => {
      if (!n) await s.fadeIn(0.3);
      const l = await doorways(s, {
        L: s.lamp!,
        list,
        goal: 'Lantern to lantern',
        say: {
          near: [['posy', "It's *right* behind us."]],
          turns: [['posy', 'It turned round.', { whisper: true }]],
          looks: [['posy', "It's counting.", { whisper: true }]],
        },
      });
      l.off();
      down?.();
      down = null;
    },
  );
}
/** it walks only while you do, and only one of the lamps has moths */
async function lamps(s: Dir) {
  await stand(
    s,
    {
      lamps: [
        [-7, 2, PI / 2],
        [7, 0, -PI / 2, 1],
        [-7, -11, PI / 2, 1],
        [7, -10, -PI / 2],
      ],
    },
    'june',
    [0, 12],
  );
  const all = s.w.lights.filter((l) => l.tag === 'street'),
    post = (l: (typeof all)[0]): Post => ({
      p: V(l.p.x, 0, l.p.z),
      real: !!l.moths,
      get on() {
        return l.on;
      },
    });
  await act(
    s,
    [0, 12],
    PI,
    () => {
      all.forEach((l, i) => (l.on = i < 2));
      stepForStep(s, { L: s.hunter({ at: [0, 13.4], yaw: PI, state: 'post' }), gap: 8 });
    },
    async (n) => {
      if (!n) await s.fadeIn(0.3);
      await realLamp(s, s.lamp!, all.slice(0, 2).map(post), { end: 1.7 });
      all.forEach((l, i) => (l.on = i > 1));
      await realLamp(s, s.lamp!, all.slice(2).map(post), { end: 1.7 });
    },
    { say: [own('june', 'Look for the *moths*.')] },
  );
}
/** a bad tube: go while it is dark, stand while it is bright. &hide=1: somebody who is behind something is not seen */
async function dark(s: Dir) {
  await stand(
    s,
    {
      walls: [
        [-4, 5, 3, 0.6, 1.1],
        [4, 0, 3, 0.6, 1.1],
        [-4, -5, 3, 0.6, 1.1],
      ],
      lamps: [
        [-12, 0, PI / 2, 1],
        [12, 0, -PI / 2, 1],
      ],
    },
    'dez',
    [0, 12],
  );
  const all = s.w.lights.map((l) => ({ l, i: l.i }));
  await act(
    s,
    [0, 12],
    PI,
    () => {
      whileDark(s, {
        light: (k) => all.forEach(({ l, i }) => ((l.on = k > 0.05), (l.i = i * k))),
        seen: (n) => s.bark('dez', ["Don't move.", 'I *said* do not move.', 'Oh no.'][Math.min(n, 3) - 1], { whisper: true }),
        hidden: q.has('hide') ? () => E.player.crouch : undefined,
      });
    },
    async (n) => {
      if (!n) await s.fadeIn(0.3);
      await s.go('Go while it is dark', [0, -12], 2.2);
    },
  );
}

// ---- prompts that are the wrong thing to press
/** three chairs in somebody else's kitchen. &n=2: begin with the third */
async function chairTry(s: Dir) {
  const w = await s.level(() => LEVELS.oldtown('deep')),
    toby = s.actor('toby', 'lindkit', 0),
    y = toby.pos.y,
    list = w.obj.chairs || [
      { p: [-12.2, y, -23.9], yaw: 0 },
      { p: [-13.0, y, -23.9], yaw: 0 },
      { p: [-10.2, y, -28.4], yaw: -PI / 2 - 0.3 },
    ];
  s.play(toby);
  await s.fadeIn(0.4);
  const c = chairs(s, list, { home: ['june', "Toby. Up. You're sitting on my *tapes*.", { name: 'June, some Sunday' }] });
  c.n = +(q.get('n') || 0);
  const from = c.n,
    p = V(...(Array.isArray(list[0].p) ? list[0].p : list[0].p.toArray()));
  s.goal('Sit down, and get up again');
  s.want = { k: 'use', p, r: 1, id: 'chair0' };
  await s.until(() => c.n > from);
  await s.wait(2);
}
/** "Let go" for forty seconds. &sec=20 */
async function letGoTry(s: Dir) {
  await s.level(() => LEVELS.shore('night'));
  const ray = s.actor('ray', [0, -2], 0),
    hook = V(0, 0.4, 14);
  s.play(ray);
  E.player.frozen = true;
  await s.fadeIn(0.4);
  const line = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#8a8478' }));
  s.w.scene.add(line);
  let out = 0,
    t = 0;
  const no = refuse(s, { every: 5, slip: (k) => (out = Math.max(out, k)) }),
    max = +(q.get('sec') || (s.fast ? 4 : 40));
  s.goal('Hold on');
  chat(s, [
    ['wren', "Ray? You're hurting me.", { sad: true, name: 'The rope' }],
    ['wren', 'Let go, honey.', { sad: true, name: 'The rope', after: 1 }],
  ]);
  const off = s.hook((dt) => {
    t += dt;
    out = Math.max(0, out - dt * 0.25);
    ray.pos.z = -2 + 0.9 * out;
    const h = ray.pos.clone().add(V(0.1, 1.05, 0.35));
    ray.an.reach = { R: h, L: h.clone().add(V(0, -0.03, 0.2)) };
    const pts = Array.from({ length: 13 }, (_, i) => {
      const k = i / 12;
      return h
        .clone()
        .lerp(hook, k)
        .add(V(0, -Math.sin(k * PI) * lerp(0.1, 1.1, out), 0));
    });
    line.geometry.setFromPoints(pts);
  });
  await s.until(() => t > max);
  no.off();
  off();
  ui.note(no.n ? `Let go ${no.n} times, and never lost it` : 'Never let go');
  await s.wait(2);
  ui.noteOff();
}
/** every kind of noise once, with its ring on the ground */
async function noises(s: Dir) {
  await stand(s, { lamps: [[-20, -12, 0.8]] }, 'june', [0, 4]);
  await s.fadeIn(0.3);
  for (const [k, r, t] of [
    ['thing', 9, 'A bark, a stone on a lid'],
    ['voice', 7, 'A voice'],
    ['bell', 8, 'A bell'],
    ['count', 6, 'Somebody who counts'],
  ] as const) {
    s.goal(t);
    noise(s, E.player.pos, r, k);
    await s.wait(s.fast ? 0.2 : 2.6);
  }
}

// ---- panels
/** a panel by itself, on the pier */
const panel = (make: (s: Dir) => { run(): Promise<any>; auto(): void; stop(): void }) => async (s: Dir) => {
  await s.level(() => LEVELS.shore('night'));
  s.play(s.actor('ray', [0, 0], 0));
  await s.fadeIn(0.3);
  await s.mini(make(s));
  await s.wait(1);
};
/** every panel of src/story/mini.ts in turn: the next right piece glows, then it does itself, as "Shall I?" would. &one=wires, &me=1 to play it by hand */
async function panels(s: Dir) {
  await s.level(() => LEVELS.shore('night'));
  s.play(s.actor('ray', [0, 0], 0));
  const q = new URLSearchParams(location.search),
    text = 'Hello? ... Is anybody there? ... I can hear your radio.';
  const all: Record<string, () => Mini<any>> = {
    rec: () => new Rec({ p: V(-9, 2.4, 22), name: 'A loon' }),
    bearing: () => new Bearing(V(24, 0, 30), 'Pier'),
    chart: () => new Chart(3),
    tuner: () => new Tuner({ target: 1240, start: 900, text, name: 'Somebody', drift: 3, need: 5 }),
    wires: () => new Wires({ n: 5, seed: 23, loads: ['Elevator', 'Office lock'], source: 'Turbine 2', title: 'Practice board' }),
    winch: () => new Winch({ len: 26 }),
    hum: () => new Hum({ need: 4, hard: 0.6 }),
    film: () =>
      new Film(
        ['One', 'Two', 'Three', 'Four', 'Five'].map((n, i) => ({
          date: `31 October ${1950 + i}`,
          head: `Headline Number ${n}`,
          body: 'Nothing much happened, and it was cold.',
          hot: i === 1 || i === 4,
        })),
      ),
    toll: () => new Toll({ need: 5 }),
    hold: () => new Hold({ label: 'Practice key', need: 4 }),
    crayon: () =>
      new Crayon(
        [
          { x: 220, y: 200, r: 90 },
          { x: 540, y: 340, r: 100 },
        ],
        (g, W, H) => {
          g.fillStyle = '#7aa0c0';
          g.fillRect(0, 0, W, H);
          g.fillStyle = '#c8502f';
          g.fillRect(140, 120, 160, 160);
          g.fillStyle = '#3f7a4a';
          g.fillRect(450, 250, 180, 180);
        },
      ),
  };
  await s.fadeIn(0.3);
  for (const [n, make] of Object.entries(all)) {
    if (q.get('one') && q.get('one') !== n) continue;
    const m = make();
    let t = 0;
    const off = s.hook((dt) => {
      const was = t;
      t += dt;
      if (q.has('me') || s.fast) return;
      if (was < 0.8 && t >= 0.8) m.show();
      if (t > 4) m.self = true;
    });
    s.goal(n);
    await s.mini(m);
    off();
    await s.wait(0.6);
  }
}
export const tries: Record<string, (s: Dir) => Promise<void>> = {
  neighbors,
  sailors,
  deck: deckTry,
  lamplighter,
  handbell: bell,
  counting,
  cable,
  hand: handTry,
  push,
  doorways: doors,
  moths: lamps,
  whiledark: dark,
  chair: chairTry,
  letgo: letGoTry,
  noises,
  panels,
  winch: panel(
    (s) =>
      new Winch({
        len: 26,
        hard: 1.1,
        at: [
          [0.35, () => s.bark('ray', 'Come on. *Come* on.')],
          [0.68, () => s.bark('ray', "It's pulling *back!*", { e: 'scared' })],
        ],
      }),
  ),
  signal: panel(
    () =>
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
      }),
  ),
};
