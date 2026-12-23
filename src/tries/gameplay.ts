// The sandbox for how the game feels in the hands: ?try=yard, bike, race, verbs, useless (the same in the real town), stones, table, errands, recorder, lost.
// tests/hands.mjs plays in the yard with real keys, a mouse, a pad and thumbs.
import * as THREE from 'three';
import type { Dir } from '../story/director';
import { World } from '../core/world';
import { E } from '../core/engine';
import { Bike } from '../actors/actor';
import { town } from '../levels/town';
import { shore } from '../levels/shore';
import { card, park, pillion, plank, raceLamps, Road } from '../play/bike';
import { bank, bench, bottle, can, carry, doorbell, give, load, pane, pet, seat, stones, swing, take, target } from '../play/verbs';
import { channel } from '../play/walkie';
import { recorder, takes } from '../play/recorder';
import { afternoon, chat, lookFor, sit } from '../story/kit';
import { progress } from '../story/director';
import { Dog } from '../actors/creatures';
import { Wires } from '../story/mini';
import { mat } from '../gfx/materials';
import { bench as benchAt, streetLamp } from '../kit/ext';
import { V, PI } from '../core/util';
const q = new URLSearchParams(location.search);
/** a bare yard, 120 m long: a wall with one gap in it, five steps, a doorway, a lamppost, and nothing that moves */
function yard() {
  const w = new World(16),
    b = w.b;
  w.name = 'yard';
  w.env = {
    fog: { c: '#3a4650', d: 0.006, max: 0.9 },
    bg: '#46525c',
    sun: { c: '#ffe2b8', i: 3.4, dir: [0.4, 0.7, -0.3] },
    hemi: { s: '#c8d4e0', g: '#8a8070', i: 2.1 },
    env: 0.9,
    amb: 'shorenight',
    surface: 'road',
    post: { exposure: 1 },
  };
  w.phys.bounds = [-20, -20, 20, 110];
  b.use(mat('concrete'), '#b4b0a6');
  b.box(0, -0.1, 45, 60, 0.1, 150);
  /* metres, to see how fast something goes */
  b.use(mat(null, { rough: 0.9 }), '#d8d0b8');
  for (let z = -10; z < 110; z += 5) b.box(-3, 0, z, z % 10 ? 0.3 : 0.8, 0.012, 0.06);
  b.use(mat('brick'), '#b8785a');
  /* a long wall, 3 m high, with a doorway 0.95 m wide at x = 8.5 */
  b.box(-1, 0, 6, 18, 3, 0.25, { solid: true });
  b.box(13.98, 0, 6, 10, 3, 0.25, { solid: true });
  /* five steps onto a platform */
  b.use(mat('concrete'), '#a8a498');
  for (let i = 0; i < 5; i++) b.box(-14, 0, -6 + i * 0.32, 3, 0.18 * (i + 1), 0.33);
  w.phys.ramp(-14, -5.36, 3, 1.6, 0, 0.9, 0);
  b.box(-14, 0, -2.5, 3, 0.9, 4.1, { solid: true });
  /* two crates with 0.5 m between them: too tight to walk through straight, not too tight for a person */
  b.use(mat('plank'), '#a07848');
  b.box(10.72, 0, -4, 1, 1, 1, { solid: true });
  b.box(12.24, 0, -4, 1, 1, 1, { solid: true });
  benchAt(b, -6, 0, -10, 0);
  streetLamp(w, 3, 14, PI);
  w.mark('start', 0, -6, 0);
  w.mark('far', 0, 100, PI);
  return w.build();
}
/** the yard. &hold=1 only the bell, &stealth=1 somewhere to hide and nobody to hide from */
async function tryYard(s: Dir) {
  const w = await s.level(yard),
    a = s.actor(q.get('who') || 'june', 'start'),
    done: string[] = [];
  (window as any).__yard = { done, s };
  const mark = (id: string, p: THREE.Vector3, label: string, o: any = {}) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), mat(null, { color: o.must ? '#ffb454' : '#7fb8ae', rough: 0.6, vc: false }));
    b.position.copy(p);
    w.scene.add(b);
    w.use(id, p, label, () => done.push(id), { r: 1.7, ...o });
  };
  s.play(a);
  E.player.canLight = true;
  mark('behind', V(0, 1, 7.1), 'Behind the wall');
  mark('story', V(-4.6, 1, 0), 'Story thing', { must: true });
  mark('side', V(-3.4, 1, 0), 'Small thing');
  mark('bell', V(4, 1, -2), 'Ring the bell', { hold: 1.2 });
  if (q.has('stealth')) {
    s.stealth = true;
    w.hide(14, -8, PI, true);
  }
  s.goal('Walk about');
  await s.fadeIn(0.2);
  await s.until(() => false);
}
/** a bike of your own in the yard: get on, ride over the board at 30 m, brake until it slides, get off, take Toby along. &who= */
async function tryBike(s: Dir) {
  const w = await s.level(yard),
    a = s.actor(q.get('who') || 'june', [1.4, -4], 0),
    toby = s.actor('toby', [3.6, -2], -0.6),
    b = new Bike('#3f7a72', { basket: true }),
    jumps: number[] = [];
  s.play(a);
  const bike = park(s, b, [0, -2], 0);
  card(s, b);
  plank(s, [0, 30], 0, {
    on: (m) => {
      jumps.push(m);
      s.bark('toby', m > 4 ? `${Math.round(m * 3.3)} feet! That's *flying!*` : 'Go faster!', { shout: true });
    },
  });
  plank(s, [6, 60], 0, { h: 0.6 });
  let off: (() => void) | null = null;
  w.use(
    'along',
    toby.pos,
    'Hop on, Toby',
    () => {
      off = pillion(s, b, toby, q.get('seat') === 'back' ? 'back' : 'bars');
    },
    { obj: toby.B.bones.chest as any, r: 1.8 },
  );
  s.hook(() => {
    w.inter.find((n) => n.id === 'along')!.on = E.player.bike === b && !off && Math.abs(b.v) < 1;
    if (off && !bike.ridden()) {
      off();
      off = null;
    }
  });
  (window as any).__bike = { b, jumps, bike, s, toby, pillion: () => (off = pillion(s, b, toby)) };
  s.goal('Ride about');
  await s.fadeIn(0.2);
  await s.until(() => false);
}
/** you against the lamps of Main Street, again and again. &margin=2 */
async function tryRace(s: Dir) {
  const w = await s.level(() => town('dusk')),
    a = s.actor(q.get('who') || 'june', [76, -10.6], -PI / 2),
    b = new Bike('#3f7a72', { basket: true }),
    road = new Road([[76, -10.6], [-60, -10.6], [-66, -5], [-66, 32], [-60, 38.4], [-29, 38.4]]), // prettier-ignore
    out: any[] = ((window as any).__race = []);
  w.scene.add(b.g);
  s.play(a);
  await s.fadeIn(0.2);
  for (;;) {
    b.put(76, 0.03, -10.6, -PI / 2);
    b.v = 0;
    if (!E.player.bike) E.player.ride(b);
    E.player.cy = -PI / 2;
    (window as any).__raceOn = out.length + 1;
    const r = await raceLamps(s, {
      road,
      lamps: [...w.obj.main, ...w.obj.lamps],
      margin: +(q.get('margin') || 2),
      cries: {
        start: ['dez', "First one's on. *Go!*"],
        close: ['dez', 'Nobody outruns electricity, June!'],
        past: ['june', "They don't even have *legs!*"],
      },
      calls: [{ at: 'house1', text: 'Posy! Lamps!' }],
    });
    out.push(r);
    await s.note(r.won ? `${r.by} seconds ahead` : `${-r.by} seconds too late`, r.falls ? 'Off the bike: ' + r.falls : 'Never off the bike', 2.5);
  }
}
/** small things to do, all in one yard. &who= tells you who you are */
async function tryVerbs(s: Dir) {
  const w = await s.level(yard),
    a = s.actor(q.get('who') || 'june', [0, -6], 0),
    moose = new Dog(),
    log: any[] = [];
  (window as any).__verbs = { s, log, V };
  w.scene.add(moose.root);
  moose.w = w;
  moose.pos.set(-2.6, 0, -8);
  moose.yaw = 0.8;
  moose.sit = 1;
  w.ups.push((dt) => moose.update(dt));
  s.play(a);
  can(s, [0.3, -3.6]);
  can(s, [2.2, -1]);
  bottle(s, [-1.7, -5]);
  bottle(s, [-3.4, -4.2], { lie: true });
  bank(s, [-6.4, 5.6]);
  bench(s, [-6, 0, -10], {
    yaw: 0,
    look: [3, 3.5, 14],
    guest: { id: 'vic', from: [-12, -4], lines: [['vic', 'I always sit here when there is nothing to sit here for.']] },
  });
  swing(s, [5, -9], 0);
  pet(s, moose);
  doorbell(s, [3, 5.8], { who: 'beryl' });
  target(s, [9.4, 1.6, 6], 0.6, () => log.push('hit'));
  pane(s, [6, 1.7, 5.9], { flag: 'pane-try' });
  stones(s, [1.6, -7], { n: 6 });
  s.goal('Do something useless');
  await s.fadeIn(0.2);
  if (q.has('pie')) {
    await take(s, 'pie', [2, 0, -4.4], 'Take the pie', { goal: 'Take the pie' });
    const r = await carry(s, 'pie', { to: [-14, 1.0, -3], label: 'Put it down', goal: 'Take it up the steps', care: true, put: [-14, 0.9, -2.2], minds: [['june', 'Careful. *Careful*.'], ['june', 'The crust has moved.']] }); // prettier-ignore
    log.push(r.slips);
    s.goal('Do something useless');
  }
  await s.until(() => false);
}
/** the same things where they belong: Main Street by day, all twenty-two bottles, the machine, the benches, the swings, a doorbell. &who=, &at=bench2 */
async function tryUseless(s: Dir) {
  const w = await s.level(() => town('day')),
    at = q.get('at') || 'bench1',
    a = s.actor(q.get('who') || 'june', at),
    moose = new Dog();
  w.scene.add(moose.root);
  moose.w = w;
  const m = s.pt('bench1');
  moose.pos.set(m.x - 1.6, m.y, m.z + 0.5);
  moose.yaw = 1.2;
  moose.sit = 1;
  w.ups.push((dt) => moose.update(dt));
  s.play(a);
  E.player.cy = s.yawOf(at);
  w.obj.bottles.forEach((_: any, i: number) => bottle(s, i));
  bank(s, 'bottlebank');
  for (const k of [1, 2, 3, 4]) bench(s, 'bench' + k, { look: [0, 3, 0], guest: k === 2 ? { id: 'vic', from: [-20, -16.6], lines: [['vic', 'I always sit here when there is nothing to sit here for.']] } : undefined }); // prettier-ignore
  const S = s.pt('swings');
  swing(s, [S.x, S.z], 0);
  pet(s, moose);
  doorbell(s, 'house5', { who: 'otto' });
  can(s, [m.x + 2.4, m.z + 1.2]);
  can(s, [20, -10]);
  (window as any).__verbs = { s, log: [], V };
  s.goal('Do something useless');
  await s.fadeIn(0.2);
  await s.until(() => false);
}
/** the lake on Monday afternoon, and flat stones. &who= */
async function tryStones(s: Dir) {
  await s.level(() => shore('gold'));
  const a = s.actor(q.get('who') || 'toby', [9, 0.6], 0);
  (window as any).__verbs = { s };
  s.play(a);
  stones(s, [9.6, 1.2], { n: 12 });
  E.player.cp = 0.2;
  await s.fadeIn(0.2);
  await s.until(() => false);
}
/** a free afternoon with three errands. Load the page again in the middle: what is done stays done, and you stand where you stood. &new starts over */
async function tryErrands(s: Dir) {
  s.id = 'try-errands';
  s.from = !q.has('new') && progress.did?.at === s.id ? progress.mark : '';
  const w = await s.level(yard),
    a = s.actor('june', 'start');
  (window as any).__err = { s, home: false };
  s.play(a);
  w.obj.done = [];
  await s.errand('in', () =>
    s.cut(async () => {
      s.shot({ from: [3, 1.6, -2], to: [2.4, 1.6, -2.4], look: [0, 1.2, -6], fov: 40, dur: 3 });
      await s.fadeIn(0.4);
      await s.say('june', 'Three things. Then home.');
    }),
  );
  const did = (k: string) => () => w.obj.done.push(k);
  await afternoon(s, {
    goal: 'Get the bulb',
    list: {
      bulb: { name: 'A bulb, sixty watts', at: [-4, 2], label: 'Take a bulb', need: true, f: () => s.wait(0.6), after: did('bulb') },
      pie: { name: 'Something to eat', at: [6, 0], label: 'Take a pie', f: () => s.wait(0.6), after: did('pie') },
      coin: { name: 'A quarter for Toby', at: [-10, -8], label: 'Look under the seat', f: () => s.wait(0.6), after: did('coin') },
    },
    leave: { at: [0, 60], label: 'Go home', goal: 'Go home', ask: 'Is that everything?', not: ['june', 'Not without the bulb.'] },
    hints: ['me', 'Dad said sixty watts.', 'It is the box by the wall.'],
  });
  (window as any).__err.home = true;
  await s.note('Home', w.obj.done.join(', '), 1);
}
/** three people at a table: you sit with them, look about, and do things while they talk. Then somebody is given a sandwich, or is not, and there is a lamp to look at */
async function tryTable(s: Dir) {
  const w = await s.level(yard),
    b = w.b,
    X = -6,
    Z = -3;
  b.use(mat('plank'), '#b08a5a');
  b.box(X, 0.7, Z, 1.5, 0.05, 0.85, { solid: true });
  for (const [x, z] of [
    [-0.65, -0.35],
    [0.65, -0.35],
    [-0.65, 0.35],
    [0.65, 0.35],
  ])
    b.box(X + x, 0, Z + z, 0.06, 0.7, 0.06);
  const chairs: [number, number, number][] = [
    [X - 0.35, Z + 0.72, PI],
    [X + 0.4, Z - 0.72, 0],
    [X - 0.4, Z - 0.72, 0],
  ];
  for (const [x, z, y] of chairs) {
    const k = Math.cos(y);
    b.box(x, 0.44, z, 0.42, 0.05, 0.42, { solid: true });
    b.box(x, 0.49, z - k * 0.2, 0.42, 0.45, 0.04);
    for (const [i, j] of [
      [-0.18, -0.18],
      [0.18, -0.18],
      [-0.18, 0.18],
      [0.18, 0.18],
    ])
      b.box(x + i, 0, z + j, 0.04, 0.44, 0.04);
  }
  b.build(w.scene);
  const a = s.actor(q.get('who') || 'june', [chairs[0][0], 0, chairs[0][1]], PI),
    dez = sit(s, s.actor('dez', [chairs[1][0], 0, chairs[1][1]], 0), [chairs[1][0], 0, chairs[1][1]], 0),
    wren = sit(s, s.actor('wren', [chairs[2][0], 0, chairs[2][1]], 0), [chairs[2][0], 0, chairs[2][1]], 0),
    done: string[] = [];
  const pie = load(w, 'pie', [X + 0.1, 0.75, Z - 0.05]);
  (window as any).__table = { s, done };
  s.play(a);
  const up = seat(s, [chairs[0][0], 0, chairs[0][1]], { yaw: PI, look: dez, h: 0.49 });
  await s.fadeIn(0.2);
  chat(s, [
    ['dez', 'A pie is a circle, so a fair piece is an angle.'],
    ['wren', 'My mother always cut it in squares.'],
    ['dez', 'You cannot cut a circle in squares.'],
    ['wren', 'She was not very good at it.'],
  ]);
  await s.all(
    [
      { at: [X + 0.1, 0.85, Z - 0.05], label: 'Cut the pie', r: 2.2, f: () => void done.push('cut') },
      { at: [X - 0.4, 0.85, Z - 0.3], label: 'Give her the first piece', r: 2.2, f: () => void done.push('wren') },
      { at: [X + 0.4, 0.85, Z - 0.3], label: 'Give him the big one', r: 2.2, f: () => void done.push('dez') },
    ],
    (n) => (n === 3 ? 'Cut the pie' : 'Pass it round'),
  );
  await s.talkDone(20);
  pie.removeFromParent();
  up();
  done.push('up');
  a.hold('sandwich', 'R');
  s.goal('');
  const took = await give(s, wren, 'sandwich', 'Give her your sandwich', { wait: q.has('must') ? undefined : 6, r: 2.6 });
  done.push(took ? 'given' : 'kept');
  s.bark('wren', took ? 'Thank you. I had only the *one* pie.' : 'I was not going to *ask*.');
  await s.wait(2.5);
  done.push((await lookFor(s, [3, 4.6, 14], { goal: 'Look at the lamp' })) ? 'seen' : 'shown');
  s.goal('Walk about');
  await s.until(() => false);
}
/** June with her recorder, in the street at night: moths, the soda machine, the rope on the flagpole, and one lamp that leaves the tape empty. &at= */
async function tryRecorder(s: Dir) {
  await s.level(() => town(q.has('day') ? 'day' : 'night'));
  const at = q.get('at') || 'extralamp',
    a = s.actor('june', at);
  s.play(a);
  E.player.cy = s.yawOf(at);
  (window as any).__takes = { s, takes, on: [] };
  const off = recorder(s, { on: (t) => (window as any).__takes.on.push(t) });
  (window as any).__takes.off = off;
  s.goal('Listen to things');
  await s.fadeIn(0.2);
  await s.until(() => false);
}
/** nobody knows the way: how long until somebody says something. &gone=1: the way is long and has two corners */
async function tryLost(s: Dir) {
  await s.level(yard);
  const a = s.actor(q.get('who') || 'june', 'start');
  s.play(a);
  (window as any).__help = { s, heard: [] };
  await s.fadeIn(0.2);
  if (q.has('panel'))
    return void (await s.mini(new Wires({ n: 4, seed: 7, loads: ['Loop', 'Needle'], source: 'Battery', title: 'Direction finder' })));
  if (q.has('radio'))
    channel(s, {
      who: 'dez',
      hints: ['Other side of the wall, probably.', 'It is the bell, behind the wall.', 'Through the door on the right, then left.'],
      banter: [[['dez', 'Still here.']]],
      dead: q.get('radio') === 'dead' && [['toby', '...thirty-four, thirty-five, thirty-*four*. No. Hang on.']],
    });
  await s.use([-4, 1, 9], 'Ring the bell', {
    goal: 'Find the bell',
    ...(q.has('me') ? { hints: ['me', 'I heard it. Behind the wall.', 'There is a door in that wall.'] as any } : {}),
  });
  s.goal('There it is');
  await s.wait(2);
}
export const tries: Record<string, (s: Dir) => Promise<void>> = {
  yard: tryYard,
  bike: tryBike,
  race: tryRace,
  verbs: tryVerbs,
  useless: tryUseless,
  stones: tryStones,
  errands: tryErrands,
  table: tryTable,
  recorder: tryRecorder,
  lost: tryLost,
};
