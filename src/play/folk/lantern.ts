// Lantern Night: the one evening when everybody is in the street. Whoever has a name stands where their own file says (`fri`), with their own words for
// Wren and for the microphone. This file adds everybody else who came, and what a whole street does together:
//
//     const f = lanternNight(s, { hour: 2 });   // 1: Wren finds her own name on a lantern. 2: Vic, live, for once
//     const kos = f.folk.take('koski');         // out of the street and into the scene
//     await f.turn();                           // they stop talking and look at the stage, each a moment later than the last. Posy looks the other way
//     f.back();                                 // and go on
//     f.run({ dark: () => L.pos.x + 7 });       // the lights go out: everybody for the nearest door that somebody holds open
//
// Families, two by two, and people on their own go round by themselves: they wait at a stall, are handed something warm, take it to a fire or to people
// they know, sit down in front of the film, and get up again. The lane in the middle (z -13.5 to -10.5) belongs to whoever is walking.
import * as THREE from 'three';
import type { Dir } from '../../story/director';
import type { Actor } from '../../actors/actor';
import { E } from '../../core/engine';
import { ui } from '../../ui/ui';
import { dampA, PI, rng, V, wrapA } from '../../core/util';
import { met } from '../state';
import { kept, short, talker, type Says } from '../talk';
import { populate, rise, seat, TOWN, type Folk, type Spot } from '../folk';
import { held, type Part } from './children';
import { aloud, hearing } from './overheard';
type V3 = THREE.Vector3;
export interface LanternO {
  /** 1: it has just begun, and everybody is at the stalls. 2: two hours later, and half of them stand before the stage */
  hour: 1 | 2;
  /** whoever the scene uses itself */
  not?: string[];
  /** whoever stands somewhere else in this scene */
  at?: Record<string, Partial<Spot>>;
  /** where your cameras stand: [x, z, radius]. Nobody stops there */
  keep?: number[][];
  /** how many of those without a name, from 0 to 20 lots. The quality setting decides, if you say nothing */
  guests?: number;
}
export interface RunO {
  /** how far the dark has come from the west, as x. Whoever is less than `ahead` metres from it runs. Without it: everybody at once */
  dark?: () => number;
  ahead?: number;
  /** these do not run. Otto Brandt never does: he has stood where the light stops all evening. Mrs. Dunn does not either, as long as she looks for Posy */
  stay?: string[];
  /** false: nobody calls from the doors */
  call?: boolean;
}
export interface LanternNight {
  /** the neighbors: `folk.take('fern')`, `folk.get('mayor')`, `folk.ready()` */
  folk: Folk;
  /** the ones without a story, by id: parent1 to 6 and the child each has by the hand, passer1 to 14 */
  guests: Map<string, Actor>;
  /** everybody stops, looks at the stage and is quiet. `to`: at something else. Gives back until the last of them has */
  turn(o?: { not?: string[]; to?: V3 }): Promise<void>;
  /** they go on with what they were doing */
  back(): void;
  /** gives back who is still in the street, and until nobody is */
  run(o?: RunO): { left(): number; done: Promise<void> };
  /** who has been asked something since the scene began: three are enough */
  readonly asked: string[];
  off(): void;
}

// ---------- who stands somewhere else than on their own page
const MOVED: Record<1 | 2, Record<string, Partial<Spot>>> = {
  1: {
    /* he walks up and down before the stage with four pages. She stands as far from Kyle as one can and still see him */
    mayor: { at: [63.4, -11.6], yaw: 1.2, path: [[63.4, -11.6], [63.4, -13.4]], speed: 0.8, stop: 2.2 }, // prettier-ignore
    connie: { at: [-4.4, -14.2], yaw: -1.3 },
  },
  2: {
    /* he has the microphone, and there is no way to take it from him */
    mayor: { at: 'stage.mic', yaw: -PI / 2, do: 'read' },
    swede: { at: 'stage.stool', yaw: -PI / 2, sits: 0.5 },
    /* thirty feet. She has it to the foot */
    connie: { at: [-6.5, -13.8], yaw: -1.3 },
  },
};

// ---------- what the six children say: to Wren, and into the microphone. The grown-ups' answers are in their own files
const ABOUT = "What's Lantern Night about?";
const SAY: Record<string, { wren: Says; vic: Says; any: string }> = {
  ruthie: {
    wren: { after: "She won't let go. My hand's asleep." },
    vic: { talks: [[['me', ABOUT], ['ruthie', "Holding hands. Mine's asleep."]]], after: 'Still asleep.' }, // prettier-ignore
    any: "She won't let go. My hand's asleep.",
  },
  bea: {
    wren: { talks: [[['bea', "Who's holding *yours*?"]]], after: "You can have my mom's other one." }, // prettier-ignore
    vic: { talks: [[['me', ABOUT], ['bea', 'Fish.'], ['me', 'How come fish?'], ['bea', "That's who lives there now."]]], after: "In the houses. That's why it's lanterns.", small: true }, // prettier-ignore
    any: "Who's holding *yours*?",
  },
  denny: {
    wren: { after: "Want to trade moms? Mine's a squeezer." },
    vic: { talks: [[['denny', 'My brother says one of them left the radio on. Down there.']]], after: "He says it's still the news." }, // prettier-ignore
    any: "Want to trade moms? Mine's a squeezer.",
  },
  eino: {
    wren: { talks: [[['eino', 'You have to blow on it first.'], ['me', 'Did you?'], ['eino', 'No.']]], after: "I can't taste anything till Monday." }, // prettier-ignore
    vic: { talks: [[['me', ABOUT], ['eino', "Cider. You burn your tongue, and then it's winter."]]], after: "I already did it." }, // prettier-ignore
    any: "I can't taste anything till Monday.",
  },
  carla: {
    wren: { talks: [[['carla', 'You ever play goal?'], ['me', "What's goal?"], ['carla', '...Where are you from?']]], after: "We're short a goalie. Think about it." }, // prettier-ignore
    vic: { talks: [[['me', ABOUT], ['carla', "My mom cries, and then she says it's the smoke."]]], after: "There isn't any smoke over there." }, // prettier-ignore
    any: "We're short a goalie. Think about it.",
  },
  sam: {
    wren: { talks: [[['sam', 'What school do you go to?'], ['me', 'The one behind the church.'], ['sam', "There isn't one behind the church."]]], after: 'I looked. There isn\'t.' }, // prettier-ignore
    vic: { talks: [[['sam', "It's so they can find us. I don't know why you'd want that."]]], after: "I'd put one light on. Far away." }, // prettier-ignore
    any: "I'd put one light on. Far away.",
  },
};

// ---------- where people can be
type Kind = 'line' | 'fire' | 'talk' | 'film' | 'stage';
interface Slot {
  kind: Kind;
  /** the stall, the fire or the circle it belongs to */
  at: string;
  p: V3;
  yaw: number;
  sit: number;
  by: Party | null;
}
/**
 * three or four who know each other: centre, how many. They stand at the edge of the lane, between the stalls, so that whoever walks there walks through
 * people, and never on a doorstep
 */
const CIRCLES: [at: string, x: number, z: number, n: number][] = [
  ['west', -53.3, -16.4, 3],
  ['wires', -36.0, -14.8, 3],
  ['cleaners', -25.7, -9.2, 3],
  ['booth', -19.2, -14.9, 3],
  ['lanes', -10.4, -9.1, 3],
  ['vista', 1.2, -14.8, 4],
  ['hobby', 9.0, -9.1, 4],
  ['bus', 29.6, -14.8, 3],
  ['loan', 37.4, -9.2, 3],
  ['vets', 54.4, -9.1, 4],
];
/** what you walk away with, as the job it makes for your hands */
const GIVES: Record<string, string> = { cider: 'drink', pasties: 'eat:pasty', donuts: 'drink:cup' };
/** who came, in the order in which they are left out on a slow machine: a family (f0 to f5) or somebody alone (p1 to p14), and where they are when it begins */
const CAME: Record<1 | 2, [who: string, at: string][]> = {
  1: [['f1', 'boats'], ['f2', 'rings'], ['f0', 'pasties'], ['f3', 'cider'], ['p1', 'donuts'], ['p2', 'donuts'], ['f4', 'hobby'], ['p3', 'hobby'], ['p5', 'fire1'], ['p6', 'fire1'], ['f5', 'vista'], ['p7', 'vista'], ['p8', 'film'], ['p9', 'film'], ['p10', 'booth'], ['p11', 'booth'], ['p12', 'fire3'], ['p4', 'fire2'], ['p13', 'vets'], ['p14', 'vets']], // prettier-ignore
  2: [['f1', 'stage'], ['p8', 'stage'], ['p9', 'stage'], ['f2', 'rings'], ['p1', 'cider'], ['p2', 'cider'], ['f0', 'stage'], ['f3', 'donuts'], ['p5', 'fire1'], ['p6', 'fire1'], ['f4', 'vets'], ['p3', 'vets'], ['f5', 'hobby'], ['p7', 'hobby'], ['p10', 'stage'], ['p11', 'fire2'], ['p12', 'fire2'], ['p4', 'stage'], ['p13', 'lanes'], ['p14', 'lanes']], // prettier-ignore
};
const KIDS = ['ruthie', 'bea', 'denny', 'eino', 'carla', 'sam'],
  STAY: Record<Kind, [number, number]> = { line: [8, 18], fire: [22, 50], talk: [26, 60], film: [50, 120], stage: [40, 110] },
  LANE = -12,
  /** who holds which door open, and what they call. The first is said when it goes dark, the rest while people come */
  HOSTS: [door: string, who: string, call: string[]][] = [
    ['doorway1', 'fern', ['In here! In here, honey!', "Kitchen's lit! Come on!", 'Mind the step!']],
    ['doorway2', 'toivo', ['In here! Quick!', "There's room! Sit anywhere!", 'Come in, come in.']],
    ['doorway3', 'rose', ['In here! By the roses!', 'Leave it! Just come in!', "I've got you. In."]],
    ['doorway4', 'curtis', ['In here! In *here!*', "I've got lights! Come on!", 'Go, go, go!']],
    /* and for whoever stands before the film and the stage */
    ['hall.door', 'peltier', ['In here! This way!', 'No hurry. Quickly, though.']],
    ['vets.door', 'vera', ["In here! It's open!", 'Everybody in. Everybody.']],
  ],
  /** he goes and gets her. She takes her sister's arm. Neither of them says a word about it afterwards */
  HANDS: [string, string][] = [
    ['kyle', 'connie'],
    ['helmi', 'lempi'],
  ];
/** a grown-up with or without a child */
interface Party {
  a: Actor;
  kid: Actor | null;
  slots: Slot[];
  /** seconds until they have had enough of it here */
  t: number;
  /** what they have in their hands */
  has: string;
  been: string[];
  going: boolean;
  way: V3[];
  polite: number;
  speed: number;
}
/** how two people hold hands who are both in a hurry. Gives back how to let go */
function arm(s: Dir, a: Actor, b: Actor, side: 1 | -1 = 1) {
  const h = V(),
    w = s.w,
    step = () => {
      if (!a.root.parent || !b.root.parent) return stop();
      const c = Math.cos(a.yaw) * side,
        n = -Math.sin(a.yaw) * side,
        p = b.pos,
        T = V(a.pos.x + c * 0.56, a.pos.y, a.pos.z + n * 0.56);
      p.lerp(T, p.distanceTo(T) > 1.5 ? 0.06 : 0.3);
      b.path = [];
      b.faceT = null;
      b.yaw = dampA(b.yaw, a.yaw, 9, 1 / 60);
      b.speed = a.speed;
      h.set((a.pos.x + p.x) / 2, a.pos.y + Math.min(a.look.h, b.look.h) * 0.46, (a.pos.z + p.z) / 2);
      a.an.reach = { [side > 0 ? 'L' : 'R']: h };
      b.an.reach = { [side > 0 ? 'R' : 'L']: h };
    },
    off = s.hook(() => (s.w === w ? step() : off())),
    stop = () => {
      off();
      a.an.reach = {};
      b.an.reach = {};
    };
  return stop;
}
/** the whole evening, in the level that is open (`town('fest')`). Call it behind the fade, after your own people are in place */
export function lanternNight(s: Dir, o: LanternO): LanternNight {
  const w = s.w,
    r = rng(1986 * o.hour),
    not = new Set(o.not || []),
    was = new Map<string, number>(),
    guests = new Map<string, Actor>(),
    parties: Party[] = [],
    stage = w.marks['stage.mic'] ? w.at('stage.mic').add(V(0, 1.5, 0)) : V(67, 2.3, -12);
  let mode: 'about' | 'turned' | 'run' = 'about';

  // ---- the places
  const slots: Slot[] = [],
    on = (x: number, z: number) => V(x, w.phys.ground(x, z, 0.5), z),
    free = (p: V3) => {
      const q = p.clone();
      w.phys.resolve(q, 0.26, 1.2);
      return Math.hypot(q.x - p.x, q.z - p.z) < 0.05 && !o.keep?.some((k) => Math.hypot(k[0] - p.x, k[1] - p.z) < k[2]);
    },
    add = (kind: Kind, at: string, p: V3, yaw: number, sit = 0) => (sit || free(p)) && slots.push({ kind, at, p, yaw, sit, by: null });
  for (const id of ['cider', 'pasties', 'rings', 'donuts', 'boats'])
    for (const k of ['1', '2']) if (w.marks[`${id}.line${k}`]) add('line', id, w.at(`${id}.line${k}`), w.marks[`${id}.line${k}`][3]);
  (w.obj.fires as { p: V3 }[] | undefined)?.forEach((l, i) => {
    /* on three sides of it. The fourth is the lane */
    const e = l.p.z < LANE ? 0 : PI;
    for (const a of [1.25, -1.25, 2.6]) add('fire', 'fire' + (i + 1), on(l.p.x + Math.sin(a + e) * 1.05, l.p.z + Math.cos(a + e) * 1.05), a + e + PI);
  });
  for (const i of [1, 2, 3, 4]) if (w.marks['film.chair' + i]) add('film', 'film', w.at('film.chair' + i), w.marks['film.chair' + i][3], 0.45);
  for (const [at, x, z, n] of CIRCLES) {
    const R = n > 3 ? 0.95 : 0.8,
      e = r() * 6;
    for (let i = 0; i < n; i++) {
      const a = e + (i / n) * PI * 2;
      add('talk', at, on(x + Math.sin(a) * R, z + Math.cos(a) * R), a + PI);
    }
  }
  if (o.hour === 2)
    for (const [x, z] of [
      [60.9, -12.6],
      [60.7, -11.5],
      [60.9, -10.5],
      [59.4, -13.3],
      [59.2, -12.1],
      [59.5, -11.0],
      [58.0, -12.7],
      [57.8, -11.5],
      [58.1, -10.4],
    ])
      // prettier-ignore
      add('stage', 'stage', on(x, z), Math.atan2(stage.x - x, stage.z - z));
  const places = [...new Set(slots.map((q) => q.at))].map((at) => ({ at, l: slots.filter((q) => q.at === at) }));
  /** where a party of this size fits: a family needs two places side by side, and a stall for itself */
  const room = (at: string, p: Party | null, kid: boolean) => {
    const l = places.find((q) => q.at === at)?.l || [],
      open = l.filter((q) => !q.by || q.by === p);
    if (!kid) return open.length ? [open[0]] : null;
    return open.length > 1 && (l[0].kind !== 'line' || open.length === l.length) ? open.slice(0, 2) : null;
  };

  // ---- the people
  const said = (id: string) => {
    const me = E.player.a?.id,
      q = SAY[id];
    return me === 'vic' ? q.vic : me === 'wren' ? q.wren : { after: q.any };
  };
  const see = [...places.filter((q) => q.l[0].kind !== 'talk').map((q) => q.l[0].p), stage, V(-25.2, 1, -19), V(56, 4, -19)];
  const arrive = (p: Party) => {
    const [q] = p.slots,
      a = p.a;
    p.going = false;
    p.t = r.r(...STAY[q.kind]);
    a.face(q.yaw);
    if (q.sit) {
      a.pos.set(q.p.x, q.p.y, q.p.z);
      a.busy('watch');
      seat(a, q.sit);
      if (p.kid) {
        const k = p.slots[1];
        p.kid.pos.set(k.p.x, k.p.y, k.p.z);
        p.kid.busy('watch').face(k.yaw);
        seat(p.kid, k.sit);
      }
    } else if (q.kind === 'line') a.busy('stand').lookAt(w.marks[q.at + '.keep'] ? w.at(q.at + '.keep').add(V(0, 1.45, 0)) : null);
    else a.busy(p.has || (q.kind === 'fire' ? 'warm' : q.kind === 'talk' ? 'talk' : 'watch'));
    if (q.kind === 'stage') a.lookAt(stage);
  };
  const leave = (p: Party) => {
    const [q] = p.slots,
      a = p.a;
    if (q?.sit) {
      rise(a);
      a.pos.set(q.p.x, w.phys.ground(q.p.x, q.p.z, 0.5), q.p.z + 0.5);
      if (p.kid) rise(p.kid.busy(null));
    }
    if (q?.kind === 'line') p.has = GIVES[q.at] || '';
    else p.has = '';
    p.been = [q?.at, ...p.been].slice(0, 3);
    for (const x of p.slots) x.by = null;
    p.slots = [];
    a.lookAt(null);
    a.busy(p.has || null);
  };
  /** down to the lane, along it on the right-hand side, and up again */
  const way = (a: Actor, to: V3) => {
    const e = Math.sign(to.x - a.pos.x) || 1,
      z = LANE + e * r.r(0.35, 1.05),
      legs = Math.abs(to.x - a.pos.x) > 6 ? [on(a.pos.x + e * 1.5, z), on(to.x - e * 1.5, z), to] : [to],
      out: V3[] = [];
    let p = a.pos;
    for (const q of legs) {
      const l = w.phys.path(p, q, 0.27, 9000);
      out.push(...(l && l.length > 1 ? l.slice(1) : [q.clone()]));
      p = q;
    }
    return out;
  };
  const next = (p: Party) => {
    const here = p.slots[0]?.at,
      pick = places
        .filter((q) => q.at !== here && !p.been.includes(q.at))
        .map(({ at, l }) => {
          const got = room(at, p, !!p.kid),
            k = l[0].kind,
            full = l.some((q) => q.by),
            d = Math.abs(l[0].p.x - p.a.pos.x);
          /* nobody goes and stands alone where nobody is, and nobody queues with a mug in their hand */
          const v = !got ? 0 : k === 'line' ? (p.has ? 0 : 3) : k === 'talk' ? (full ? 2.4 : 0) : k === 'fire' ? 1.8 : k === 'stage' ? 2.6 : 0.9;
          /* what is near comes first, but for a fire one walks the whole street */
          return { at, got, v: v / (5 + d) ** 1.5 };
        })
        .filter((q) => q.v);
    if (!pick.length) return void (p.t = r.r(4, 9));
    let n = r() * pick.reduce((v, q) => v + q.v, 0);
    const q = pick.find((x) => (n -= x.v) <= 0) || pick[0];
    leave(p);
    p.slots = q.got;
    for (const x of p.slots) x.by = p;
    p.going = true;
    p.a.walk(way(p.a, p.slots[0].p), p.speed, false);
  };
  /** in a cut: is this place right in front of the camera? */
  const inShot = (x: number, z: number) => {
    const c = E.cam,
      f = c.getWorldDirection(V()),
      n = Math.hypot(f.x, f.z) || 1,
      dx = x - c.position.x,
      dz = z - c.position.z,
      deep = (dx * f.x + dz * f.z) / n;
    return deep > -0.6 && deep < 7 && Math.abs(dx * f.z - dz * f.x) / n < 0.5 + deep * 0.3;
  };
  const about = (p: Party, dt: number) => {
    const a = p.a,
      you = E.player,
      dx = you.pos.x - a.pos.x,
      dz = you.pos.z - a.pos.z,
      close = !!you.a && !E.cine && a.path.length > 0 && Math.hypot(dx, dz) < 1.05 && Math.abs(wrapA(Math.atan2(dx, dz) - a.yaw)) < 0.9,
      nx = a.pos.x + Math.sin(a.yaw) * a.speed * 0.8,
      nz = a.pos.z + Math.cos(a.yaw) * a.speed * 0.8,
      block = E.cine && a.path.length > 0 && inShot(nx, nz) && !inShot(a.pos.x, a.pos.z);
    p.polite = close ? p.polite + dt : Math.max(0, p.polite - dt * 0.3);
    if (kept(a, s.t) || (p.kid && kept(p.kid, s.t)) || block || (close && p.polite < 2.5)) {
      if (a.path.length) {
        p.way = a.path;
        a.path = [];
      }
      return;
    }
    if (a.path.length) return;
    if (p.way.length) {
      a.walk(p.way, p.speed, false);
      p.way = [];
      return;
    }
    if (p.going) return arrive(p);
    const [q] = p.slots;
    /* whoever is the last one in a circle does not stay in it */
    if (q?.kind === 'talk' && !slots.some((x) => x.at === q.at && x.by && x.by !== p && !x.by.going)) p.t = Math.min(p.t, 2.5);
    if (E.cine && Math.hypot(a.pos.x - E.cam.position.x, a.pos.z - E.cam.position.z) < 12) return;
    if ((p.t -= dt) <= 0) next(p);
  };
  const parts: Part[] = [],
    came = CAME[o.hour].slice(0, o.guests ?? (E.q.dens < 0.6 ? 11 : E.q.dens < 0.9 ? 16 : 20));
  for (const [who, at] of came) {
    const n = +who.slice(1),
      kid = who[0] === 'f',
      id = kid ? 'parent' + (n + 1) : 'passer' + n;
    if (not.has(id)) continue;
    const l = room(at, null, kid) || room(places.find((q) => q.l[0].kind === 'fire' && room(q.at, null, kid))?.at, null, kid);
    if (!l) continue;
    const p: Party = {
      a: null,
      kid: null,
      slots: l,
      t: 0,
      has: '',
      been: [],
      going: false,
      way: [],
      polite: 0,
      speed: r.r(0.95, 1.3) * (kid ? 0.88 : 1),
    };
    for (const q of l) q.by = p;
    const make = () => {
      const [q] = l,
        /* the child stands where the second place is */
        a = (p.a = s.actor(id, q.p.clone(), q.yaw));
      guests.set(id, a);
      arrive(p);
      /* somebody has just come, and somebody is about to go */
      p.t *= r.r(0.2, 1);
      parties.push(p);
      if (!kid) return;
      const c = KIDS[n],
        side = l[1] && Math.cos(q.yaw) * (l[1].p.x - q.p.x) - Math.sin(q.yaw) * (l[1].p.z - q.p.z) < 0 ? -1 : 1,
        b = (p.kid = s.actor(c, on(q.p.x + Math.cos(q.yaw) * side * 0.5, q.p.z - Math.sin(q.yaw) * side * 0.5), q.yaw));
      guests.set(c, b);
      /* whatever is bright and not too far, and now and then you */
      held(s, b, a, {
        side,
        seed: 40 + n,
        see: [
          () => see.filter((v) => Math.hypot(v.x - b.pos.x, v.z - b.pos.z) < 22)[Math.floor(s.t / 5 + n) % 4] || stage,
          () => (Math.hypot(E.player.pos.x - b.pos.x, E.player.pos.z - b.pos.z) < 7 ? E.player.pos : stage),
          () => stage,
        ],
      });
      talker(s, b, [], { ask: () => said(c), label: o.hour === 2 ? 'Ask ' + c[0].toUpperCase() + c.slice(1) : undefined, r: 1.9, nod: 'wave' });
    };
    parts.push({ id, x: l[0].p.x, z: l[0].p.z, make });
  }
  const folk = populate(s, 'fri', {
    not: o.not,
    at: { ...MOVED[o.hour], ...o.at },
    more: parts,
    label: o.hour === 2 ? (n) => 'Ask ' + short(n.name) : undefined,
  });
  const everybody = () =>
    [...folk.all.values(), ...[...guests.values()].filter((a) => !KIDS.includes(a.id))].filter((a) => a.root.parent && !not.has(a.id));
  for (const id of [...Object.keys(TOWN), ...KIDS]) was.set(id, met(id));

  // ---- everybody turns to the stage
  const before = new Map<Actor, { yaw: number | V3 | null; job: string | null; look: any; way: V3[]; mode: string }>();
  const listen = (a: Actor, to: V3) => {
    if (!a.root.parent || before.has(a)) return;
    before.set(a, { yaw: a.faceT ?? a.yaw, job: a.an.busy, look: a.lookTgt, way: a.path, mode: a.an.mode });
    a.path = [];
    a.an.talk = 0;
    a.lookAt(to);
    if (a.an.mode === 'sit') return;
    /* whoever has something hot in their hands keeps it. Everybody else lets go of whatever it was */
    if (!/^(drink|eat|accordion)/.test(a.an.busy || '')) a.busy('watch');
    a.face(to);
  };

  // ---- everybody runs
  const running = new Set<Actor>();
  const doors = HOSTS.filter(([d]) => w.marks[d]).map(([d, who, call]) => {
    /* a door's own mark looks at the door */
    const yaw = w.marks[d][3] + (d.endsWith('.door') ? PI : 0);
    return { who, call, p: w.at(d), yaw, out: Math.cos(yaw) > 0 ? 1 : -1, n: 0, t: r.r(0.2, 1.4), a: null as Actor };
  });
  /** as far as one can get in this time, and then on: nobody waits before a door that others are going through */
  const upTo = (p: Promise<void>, t: number) => Promise.race([p, s.wait(t)]);
  const into = async (a: Actor, d: (typeof doors)[0], v: number, mate?: Actor) => {
    for (const b of [a, mate]) {
      if (!b) continue;
      b.expr('scared').busy(null).lookAt(null);
      /* shoulder to shoulder through one door */
      Object.assign(b, { solid: false });
    }
    if (a.an.mode === 'sit') rise(a);
    const side = r.r(-0.45, 0.45),
      to = V(d.p.x + side, d.p.y, d.p.z + d.out * 0.55),
      l = way(a, to);
    await upTo(a.walk(l, v, false), l.reduce((n, q, i) => n + q.distanceTo(i ? l[i - 1] : a.pos), 0) / v + 3); // prettier-ignore
    /* and in: nobody stands in a doorway and looks back */
    a.ground = false;
    a.r = 0;
    await upTo(a.walk([V(d.p.x + side * 0.5, d.p.y, d.p.z - d.out * 1.3)], Math.min(v, 2.6), false), 2.5);
    for (const b of [a, mate]) {
      b?.remove();
      running.delete(b);
    }
  };
  const run = (q: RunO = {}) => {
    mode = 'run';
    before.clear();
    hearing(s).hush = true;
    const stay = new Set([...(q.stay || []), 'brandt', 'dunn', 'posy']),
      ahead = q.ahead ?? 15,
      /* the first call comes when the dark does */
      quiet = { t: 0.6 };
    /* whoever holds a door is at it already, when nobody can see how they got there */
    for (const d of doors) {
      const a = (d.a = folk.take(d.who));
      if (!a) continue;
      a.expr('worried').busy('stand');
      const far =
        a.pos.distanceTo(E.cam.position) > 30 ||
        ui.fadeV > 0.6 ||
        (E.player.a && Math.hypot(a.pos.x - E.player.pos.x, a.pos.z - E.player.pos.z) > 30);
      if (far) a.put(d.p.x, d.p.y, d.p.z, d.yaw);
      else s.bg(a.walk(way(a, d.p), 3.2, false).then(() => void a.face(d.yaw)));
    }
    const kids = new Map(parties.map((p) => [p.a, p.kid])),
      wait: { a: Actor; mate?: Actor }[] = [];
    for (const [x, y] of HANDS) {
      const a = folk.all.get(x) && folk.take(x),
        b = folk.all.get(y) && folk.take(y);
      if (a && b) wait.push({ a, mate: b });
      else for (const c of [a, b]) if (c) wait.push({ a: c });
    }
    for (const a of everybody()) if (!stay.has(a.id)) wait.push({ a: folk.all.has(a.id) ? folk.take(a.id) : a, mate: kids.get(a) || undefined });
    for (const { a, mate } of wait) for (const b of [a, mate]) if (b) running.add(b);
    const go = async ({ a, mate }: (typeof wait)[0]) => {
      const x = q.dark?.() ?? -Infinity,
        dist = (d: (typeof doors)[0]) =>
          Math.hypot(d.p.x - a.pos.x, d.p.z - a.pos.z) + (d.p.x < x + 3 ? 60 : 0) + (d.p.x < a.pos.x - 3 && q.dark ? 9 : 0),
        d = [...doors].sort((m, n) => dist(m) - dist(n))[0],
        age = a.look.age ?? 40,
        child = mate && KIDS.includes(mate.id),
        v = (age > 66 ? 2.2 : age > 52 ? 2.9 : r.r(3.5, 4.3)) * (child ? 0.86 : 1);
      if (!d) return;
      await s.wait(r.r(0, 0.5));
      if (mate && !child) {
        /* first to her, whichever way that is */
        a.expr('scared').busy(null).lookAt(mate);
        mate.expr('scared').busy(null);
        if (a.an.mode === 'sit') rise(a);
        if (mate.an.mode === 'sit') rise(mate);
        if (a.pos.distanceTo(mate.pos) > 1.2)
          await a.walk(
            V()
              .copy(a.pos)
              .lerp(mate.pos, 1 - 0.7 / a.pos.distanceTo(mate.pos)),
            v,
            true,
          );
        arm(s, a, mate);
      }
      await into(a, d, v, mate);
    };
    const calls = s.hook((dt) => {
      if (s.w !== w) return calls();
      const x = q.dark?.() ?? Infinity;
      for (const c of [...wait])
        if (!q.dark || c.a.pos.x < x + ahead) {
          wait.splice(wait.indexOf(c), 1);
          s.bg(go(c));
        }
      if (q.call === false) return;
      /* one voice at a time, and only the doors that are near */
      quiet.t -= dt;
      for (const d of doors) {
        if (!d.a?.root.parent || (d.t -= dt) > 0 || quiet.t > 0) continue;
        const near = Math.hypot(d.p.x - E.player.pos.x, d.p.z - E.player.pos.z);
        if (near > 30 || (q.dark && d.p.x < x)) continue;
        d.t = r.r(2.6, 4.4);
        quiet.t = 1.1;
        aloud(d.a, d.call[d.n++ % d.call.length], { shout: true, hang: 0.3, dur: 1.5 });
        if (d.n < 3) d.a.do('wave');
      }
    });
    const left = () => [...running].filter((a) => a.root.parent).length;
    return { left, done: s.until(() => !left()) };
  };
  const off = s.hook((dt) => {
    if (s.w !== w) return off();
    if (mode === 'about') for (const p of parties) about(p, dt);
  });
  return {
    folk,
    guests,
    turn(q = {}) {
      mode = 'turned';
      hearing(s).hush = true;
      const to = q.to || stage;
      let last = 0;
      for (const p of parties) if (p.going) p.way = [];
      for (const a of everybody()) {
        if (q.not?.includes(a.id) || a.id === 'posy' || a.pos.distanceTo(to) < 2.6) continue;
        const d = r.r(0.2, 1.2);
        last = Math.max(last, d);
        s.bg(s.wait(d).then(() => mode === 'turned' && listen(a, to)));
      }
      const posy = folk.all.get('posy');
      if (posy && !q.not?.includes('posy')) posy.lookAt(V(-66, 1.4, -11.6)).face(-PI / 2);
      return s.wait(last + 0.5);
    },
    back() {
      mode = 'about';
      hearing(s).hush = false;
      for (const [a, b] of before) {
        if (!a.root.parent) continue;
        s.bg(
          s.wait(r.r(0.1, 1.6)).then(() => {
            a.lookAt(b.look);
            if (a.an.mode !== 'sit') a.busy(b.job).face(b.yaw as any);
            const p = parties.find((q) => q.a === a);
            if (p?.going) p.way = b.way;
          }),
        );
      }
      before.clear();
      folk.all.get('posy')?.lookAt(null);
    },
    run,
    get asked() {
      return [...was.keys()].filter((id) => met(id) > was.get(id));
    },
    off() {
      off();
      for (const id of [...folk.all.keys()]) folk.off(id);
      for (const a of guests.values()) a.remove();
      guests.clear();
      parties.length = 0;
    },
  };
}
