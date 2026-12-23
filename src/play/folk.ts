// The people of Marrow: who is about on which day, and how they get into the street. Who they are and what they say is in src/play/folk/<name>.ts.
// `populate` puts the right ones in the level that is open: whoever is near at once, the others one by one, and nobody without saying so.
// With them come the children who have no story (folk/children.ts), the animals (folk/pets.ts) and what people say to each other (folk/overheard.ts).
import * as THREE from 'three';
import type { Dir } from '../story/director';
import type { Room, World } from '../core/world';
import { Actor } from '../actors/actor';
import { E } from '../core/engine';
import { V, wrapA } from '../core/util';
import { kept, minds, talker } from './talk';
import { TOWN, type Ctx, type Day, type Local, type Spot } from './folk/who';
import { childrenOf, type Children, type Part } from './folk/children';
import { petsOf, type Pets } from './folk/pets';
import { chatting, ears } from './folk/overheard';
import './folk/all';
export { TOWN, LIGHTS, neighbours } from './folk/who';
export { lights } from './folk/all';
export type { Ctx, Day, Doing, Local, PorchLight, Spot } from './folk/who';
export type { Says } from './talk';
export interface Folk {
  day: Day;
  /** everybody who has been put in the level so far */
  all: Map<string, Actor>;
  /** one of them. Somebody who is still on the way is there the moment you ask */
  get(id: string): Actor | undefined;
  /** take somebody out of the street and into the scene: no job, no prompt, no path. They stay where they are until you move them */
  take(id: string): Actor | undefined;
  /** send somebody away, and stop them from being talked to */
  off(id: string): void;
  /** until the last of them has arrived */
  ready(): Promise<void>;
  /** who should be here and has no place to stand: "arvo (hardware.counter)" */
  lost: string[];
  /** the children who play, count lamps and hang from somebody's hand: `kids.take('ruthie')`, `kids.game.join(wren)` */
  kids: Children;
  /** Herring, Admiral, the porcupine and the gulls, as soon as they are there */
  pets: Pets;
}
export interface PopulateO {
  only?: string[];
  /** ids to leave out, because the scene uses them itself */
  not?: string[];
  /** whoever is near this place is there at once. Where the player stands, if you say nothing */
  from?: string | number[];
  /** children, animals and what is overheard: everything in town, unless you ask for `only` some people. false: nobody but the grown-ups with a file */
  life?: boolean;
  /** whoever stands somewhere else in this scene than on this day: what is written here goes over what is in their file */
  at?: Record<string, Partial<Spot>>;
  /** more of your own who are to come with them, near ones first */
  more?: Part[];
  /** what the prompt says, when "Talk" is not the word for it: a microphone asks */
  label?: (n: Local) => string;
}
/** a mark, or a place on the ground (never on the roof above it). null: there is no such mark */
export function spot(w: World, at: string | number[]) {
  /* a door's mark looks at the door. Whoever stands there looks at the street */
  if (typeof at === 'string') return w.marks[at] ? { p: w.at(at), yaw: w.marks[at][3] + (at.endsWith('.door') ? Math.PI : 0) } : null;
  if (at.length > 2) return { p: V(at[0], at[1], at[2]), yaw: at[3] ?? 0 };
  const [x, z] = at;
  return { p: V(x, w.phys.ground(x, z, w.phys.height(x, z) + 0.3), z), yaw: 0 };
}
/** sit somebody down on a mark. Marks are at the height of the feet, or of the seat: both are understood */
export function seat(a: Actor, h: number | boolean = true) {
  const g = a.w.phys.ground(a.pos.x, a.pos.z, a.w.phys.height(a.pos.x, a.pos.z) + 0.3),
    up = a.pos.y - g;
  a.an.mode = 'sit';
  a.an.seat = 0.07 + (typeof h === 'number' ? h : up > 0.36 ? up : 0.45);
  if (up > 0.36 && typeof h !== 'number') a.root.position.y = g;
  /* a bench is solid: whoever sits on it must not be lifted on top of it */
  a.ground = false;
  return a;
}
/** back on their feet */
export function rise(a: Actor) {
  if (a.an.mode === 'sit') a.an.mode = 'loco';
  a.ground = true;
  return a;
}
// ---------- somebody in a shop belongs to the shop: not drawn and not moved while its inside is switched off
const inside = new WeakMap<Actor, Room>();
/** which shop, if any, somebody is standing in */
export const shopAt = (w: World, p: THREE.Vector3) => {
  const n = w.zoneAt(p)?.n.split('.')[0] || '';
  return w.obj[n]?.room ? n : '';
};
export function indoors(a: Actor, room: Room) {
  inside.set(a, room);
  room.g.add(a.root);
  const move = Actor.prototype.update;
  a.update = (dt, driven) => {
    if (room.on || driven || E.cine || a.path.length || a.follow) move.call(a, dt, driven);
  };
}
export function outdoors(a: Actor) {
  if (!inside.has(a)) return;
  inside.delete(a);
  delete (a as Partial<Actor>).update;
  if (a.root.parent) a.w.scene.add(a.root);
}
// ---------- up and down the street
interface Walk {
  a: Actor;
  pts: { p: THREE.Vector3; yaw: number | null }[];
  legs: THREE.Vector3[][];
  i: number;
  v: number;
  stop: number;
  wait: number;
  going: boolean;
  /** what is left of the way while somebody talks to them */
  way: THREE.Vector3[];
  polite: number;
}
function walker(w: World, a: Actor, d: Spot): Walk | null {
  const pts: Walk['pts'] = [{ p: a.pos.clone(), yaw: d.yaw ?? null }];
  for (const q of d.path) {
    const m = spot(w, q);
    if (!m) return null;
    /* some paths begin with the place they already stand on */
    if (m.p.distanceTo(pts.at(-1).p) > 0.6) pts.push({ p: m.p, yaw: d.yaw ?? (typeof q === 'string' ? m.yaw : null) });
  }
  if (pts.length > 2 && pts.at(-1).p.distanceTo(pts[0].p) < 0.6) pts.pop();
  if (pts.length < 2) return null;
  const stop = d.stop ?? 3;
  return { a, pts, legs: [], i: 0, v: d.speed ?? 1.05, stop, wait: stop * 0.5, going: false, way: [], polite: 0 };
}
function stroll(s: Dir, W: Walk, dt: number) {
  const { a, pts } = W,
    you = E.player,
    dx = you.pos.x - a.pos.x,
    dz = you.pos.z - a.pos.z;
  /* you are standing in the way: they wait a moment, like anybody would */
  const way = !!you.a && !E.cine && a.path.length > 0 && Math.hypot(dx, dz) < 1 && Math.abs(wrapA(Math.atan2(dx, dz) - a.yaw)) < 0.9;
  W.polite = way ? W.polite + dt : Math.max(0, W.polite - dt * 0.3);
  /* somebody they know has something to say to them, and they stop for it */
  const mate = chatting(a);
  if (kept(a, s.t) || mate || (way && W.polite < 2.5)) {
    if (a.path.length) {
      W.way = a.path;
      a.path = [];
      if (mate) a.face(mate);
    }
    return;
  }
  if (a.path.length) return;
  if (W.way.length) {
    a.walk(W.way, W.v, false);
    W.way = [];
    return;
  }
  if (W.going) {
    W.going = false;
    W.wait = W.stop * (0.7 + 0.6 * ((W.i * 0.37 + pts[W.i].p.x * 0.13 + 9) % 1));
    if (pts[W.i].yaw !== null) a.face(pts[W.i].yaw);
  }
  if ((W.wait -= dt) > 0) return;
  const from = W.i;
  W.i = (W.i + 1) % pts.length;
  W.going = true;
  const leg = (W.legs[from] ??= s.w.phys.path(pts[from].p, pts[W.i].p, 0.26, 14000)?.slice(1) || [pts[W.i].p]);
  a.walk(leg.length ? leg : [pts[W.i].p], W.v, false);
}
/** how many people look at you at the same time, on which day, and whether they look away when you look back */
const EYES: Record<Day, [n: number, shy: boolean]> = {
  mon: [2, false],
  tue: [3, true],
  wed: [4, true],
  fri: [3, false],
  sat: [99, false],
  satdusk: [99, false],
  week: [4, false],
};
const FIRST = 12,
  NEAR = 40;
/** fill the level that is open with everybody who is about on this day */
export function populate(s: Dir, day: Day, o: PopulateO = {}): Folk {
  const w = s.w,
    all = new Map<string, Actor>(),
    talks = new Map<string, { off(): void }>(),
    walks = new Map<string, Walk>(),
    lost: string[] = [],
    P = E.player,
    here = o.from ? spot(w, o.from)?.p : P.a ? P.pos : (w.actors as Actor[]).find((a) => a.root)?.pos;
  let queue: { id: string; far: number; make(): void }[] = [];
  const far = (q: { x: number; z: number }) => (q.x === Infinity ? 1e6 : here ? Math.hypot(q.x - here.x, q.z - here.z) : 0);
  for (const n of Object.values(TOWN)) {
    const d = n.days[day] && { ...n.days[day], ...o.at?.[n.id] };
    /* somebody the scene has already put there is the scene's */
    if (!d || o.not?.includes(n.id) || (o.only && !o.only.includes(n.id)) || s.get(n.id)) continue;
    const q = spot(w, d.at) || (d.or && spot(w, d.or));
    if (!q) lost.push(`${n.id} (${d.at})`);
    else queue.push({ id: n.id, far: far(q.p), make: () => come(n, d, q.p, d.yaw ?? q.yaw) });
  }
  if (lost.length) console.warn(`populate ${day}: no such place, so they are not here: ${lost.join(', ')}`);
  const come = (n: Local, d: Spot, p: THREE.Vector3, yaw: number) => {
    const a = s.actor(n.id, p, yaw),
      shop = shopAt(w, a.pos),
      ctx = (): Ctx => ({ s, day, me: P.a?.id || '', a });
    a.busy(d.do || 'stand');
    if (d.do === 'sit' || d.sits) seat(a, d.sits);
    if (shop) indoors(a, w.obj[shop].room);
    all.set(n.id, a);
    n.dress?.(ctx());
    n.here?.(ctx());
    if (d.path) {
      const W = walker(w, a, d);
      if (W) walks.set(n.id, W);
      else console.warn(`populate ${day}: ${n.id} has a path with a mark that does not exist, and stays where they are`);
    }
    talks.set(
      n.id,
      talker(s, a, [], {
        r: d.r ?? (typeof d.at === 'string' && d.at.endsWith('.counter') ? 2.6 : 2),
        nod: n.nod,
        label: o.label?.(n),
        ask: () => n.talk?.(ctx()) ?? null,
      }),
    );
    return a;
  };
  const let_go = (id: string) => {
    talks.get(id)?.off();
    talks.delete(id);
    walks.delete(id);
    const a = all.get(id);
    all.delete(id);
    if (a) outdoors(a);
    return a;
  };
  const life = o.life ?? (!o.only && w.name === 'town'),
    kids = childrenOf(s, day, o),
    animals = petsOf(s, day, o);
  if (life) {
    for (const q of [...kids.parts, ...animals.parts] as Part[]) queue.push({ id: q.id || '', far: far(q), make: q.make });
    ears(s, day);
  }
  for (const q of o.more || []) queue.push({ id: q.id || '', far: far(q), make: q.make });
  queue.sort((a, b) => a.far - b.far);
  const first = queue.filter((q, i) => i < FIRST && q.far < NEAR);
  queue = queue.filter((q) => !first.includes(q));
  for (const q of first) q.make();
  const M = minds(s);
  [M.eyes, M.shy] = EYES[day];
  let f = 0,
    look = 0;
  const off = s.hook((dt) => {
    if (s.w !== w) return off();
    if (queue.length && f++ & 1) queue.shift().make();
    for (const W of walks.values()) stroll(s, W, dt);
    if ((look -= dt) > 0) return;
    look = 0.3;
    for (const [id, a] of all) {
      /* the scene has made its own out of the same body, or has sent them away: then they are not ours any more */
      const twin = (w.actors as Actor[]).some((b) => b !== a && b.root === a.root);
      if (twin) w.actors = w.actors.filter((b) => b !== a);
      if (twin || !a.root.parent) let_go(id);
      else if (inside.has(a) && shopAt(w, a.pos) === '') outdoors(a);
    }
  });
  return {
    day,
    all,
    lost,
    kids: kids.out,
    pets: animals.out,
    get(id) {
      const q = queue.find((q) => q.id === id);
      if (q) {
        queue = queue.filter((x) => x !== q);
        q.make();
      }
      return all.get(id) || kids.out.all.get(id);
    },
    take(id) {
      this.get(id);
      const a = let_go(id) || kids.out.take(id);
      if (a) {
        a.busy(null);
        a.path = [];
      }
      return a;
    },
    off(id) {
      queue = queue.filter((q) => q.id !== id);
      (let_go(id) || kids.out.take(id))?.remove();
    },
    ready: () => s.until(() => !queue.length),
  };
}
