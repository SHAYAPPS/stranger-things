// The children of Marrow who have no story of their own yet. They are never still: they hop, spin, balance on the curb, hang from somebody's hand,
// and play street hockey against the side wall of the bank, where the player may stand in goal. Who is out on which day is in `children`.
// Everything here runs by itself, in hooks of the scene; nothing in it can fail, and no scene waits for it.
import * as THREE from 'three';
import type { Dir } from '../../story/director';
import type { World } from '../../core/world';
import type { Actor } from '../../actors/actor';
import type { Look } from '../../actors/character';
import { denim, folk, jersey, jerseySl, knit, LOCALS, plaid, plain, stripes, VOICE } from '../../actors/cast';
import { Builder } from '../../gfx/builder';
import { mat } from '../../gfx/materials';
import { A } from '../../core/audio';
import { E } from '../../core/engine';
import { ui } from '../../ui/ui';
import { clamp, damp, dampA, lerp, PI, rng, smooth, TAU, V, wrapA } from '../../core/util';
import { kept } from '../talk';
import { setFlag, flag } from '../state';
type V3 = THREE.Vector3;
// ---------- who they are
const KIDS: Record<string, { name: string; p: number; look: Look }> = {
  /* in goal, because she is not afraid of anything, and everybody else is */
  carla: {
    name: 'Carla',
    p: 1.34,
    look: {
      age: 10,
      h: 1.46,
      skin: '#d9a47c',
      eye: '#3a2416',
      build: 1.06,
      hair: { s: 'braids', c: '#2a1a14' },
      ribbon: '#d9a032',
      top: { p: stripes('#2f5d62', '#e0d6c0', 5), fit: 0.7, collar: 'crew', collarC: '#2f5d62' },
      jacket: { p: plain('#8c2f2a'), fit: 0.7, open: 0.5, collar: 'stand', collarC: '#6c221e' },
      pants: { p: denim('#3d4f6e'), fit: 0.4 },
      shoes: { c: '#e8e0d0', sole: '#c8c0b0' },
      gloves: '#7a5230',
      lod: 0.6,
      seed: 811,
    },
  },
  /* his brother's sweater. His brother is eighteen */
  denny: {
    name: 'Denny',
    p: 1.4,
    look: {
      age: 10,
      h: 1.38,
      skin: '#f0c8ae',
      eye: '#5f7f5a',
      build: 0.94,
      freckles: true,
      hair: { s: 'mop', c: '#a8562a', c2: '#c87840' },
      top: {
        p: jersey('#6e2430', '#e8dcc0', '#c9973c', '8'),
        sp: jerseySl('#6e2430', '#e8dcc0', '#c9973c'),
        fit: 1.7,
        hem: -0.48,
        flare: 0.03,
        collar: 'crew',
        collarC: '#e8dcc0',
      },
      pants: { p: plain('#4a4a44'), fit: 0.5 },
      shoes: { c: '#c9973c', sole: '#e8e0d0' },
      lod: 0.6,
      seed: 812,
    },
  },
  sam: {
    name: 'Sam',
    p: 1.46,
    look: {
      age: 9,
      h: 1.32,
      skin: '#b97a50',
      eye: '#2a1c12',
      build: 1,
      hair: { s: 'short', c: '#17120f' },
      glasses: { c: '#3a3028', round: false },
      top: { p: plain('#d9a032'), fit: 0.6, collar: 'crew', collarC: '#b98426' },
      jacket: { p: denim('#46648c'), sp: denim('#46648c'), fit: 0.6, open: 0.6, collar: 'fur', collarC: '#e0d4b8' },
      pants: { p: plain('#5a4632'), fit: 0.5 },
      shoes: { c: '#2a2a30', sole: '#e8e0d0' },
      lod: 0.6,
      seed: 813,
    },
  },
  eino: {
    name: 'Eino',
    p: 1.52,
    look: {
      age: 8,
      h: 1.26,
      skin: '#f2cdb6',
      eye: '#4f7f9a',
      build: 1.04,
      hair: { s: 'mop', c: '#dcc68a', c2: '#ecdcae' },
      hat: { s: 'cap', c: '#33507a', c2: '#c8553d' },
      top: { p: plain('#e0d6c0'), fit: 0.5, collar: 'roll' },
      jacket: { p: plaid('#7a2e28', '#2a2422', '#c9b48a', 7, 5), fit: 0.9, open: 0.15, collar: 'flat', collarC: '#4a1e1a', hem: -0.06 },
      pants: { p: plain('#3f4a34'), fit: 0.6 },
      shoes: { c: '#6a4a2a', sole: '#3a2a1c', t: 'boot' },
      lod: 0.6,
      seed: 814,
    },
  },
  /* snow boots, in October, because they are red */
  ruthie: {
    name: 'Ruthie',
    p: 1.6,
    look: {
      age: 7,
      h: 1.2,
      skin: '#8a5a3a',
      eye: '#2a1a10',
      build: 0.96,
      fem: 0.2,
      hair: { s: 'braids', c: '#1a1210' },
      ribbon: '#e8c040',
      top: { p: stripes('#e8e0cc', '#c8553d', 6), fit: 0.4, collar: 'crew' },
      jacket: { p: plain('#d9b030'), fit: 0.8, open: 0.4, collar: 'hood', collarC: '#c09a22', hem: -0.12 },
      pants: { p: plain('#3a4a6a'), fit: 0.4 },
      shoes: { c: '#c0302a', sole: '#8a1e1a', t: 'boot' },
      lod: 0.6,
      seed: 815,
    },
  },
  bea: {
    name: 'Bea',
    p: 1.68,
    look: {
      age: 6,
      h: 1.13,
      skin: '#ecbd9c',
      eye: '#5a4632',
      build: 1,
      fem: 0.2,
      freckles: true,
      hair: { s: 'bob', c: '#6a4022' },
      hat: { s: 'beanie', c: '#6a4a8a', c2: '#e0a0b0' },
      top: {
        p: knit('#6a4a8a', '#e0a0b0', '#e8e0cc'),
        sp: knit('#6a4a8a', '#e0a0b0', '#e8e0cc', true),
        fit: 0.8,
        collar: 'crew',
        collarC: '#6a4a8a',
        hem: -0.1,
      },
      skirt: { p: plain('#8a3a4a'), len: 0.24, flare: 0.05 },
      pants: { p: plain('#d8ccb8'), fit: 0.1 },
      shoes: { c: '#3a3034', sole: '#241e20' },
      lod: 0.6,
      seed: 816,
    },
  },
};
/** grown-ups without a name, for a hand to hold and a line to stand in: 'parent1' to 'parent6', 'passer1' to 'passer14' */
const SEEDS: Record<string, number[]> = { parent: [3, 8, 14, 21, 26, 33], passer: [5, 11, 17, 19, 24, 29, 35, 38, 41, 47, 52, 58, 63, 70] };
for (const [id, k] of Object.entries(KIDS)) {
  LOCALS[id] = { name: k.name, ...k.look };
  VOICE[id] = { n: k.name, c: '#d8d0b8', p: k.p };
}
for (const [k, seeds] of Object.entries(SEEDS))
  seeds.forEach((n, i) => {
    let look = folk(n),
      m = n;
    while (look.age < 22 || (k === 'parent' && look.age > 48)) look = folk((m += 101));
    LOCALS[k + (i + 1)] = look;
    VOICE[k + (i + 1)] = { n: '', c: '#cfc8ba', p: look.fem ? 1.02 : 0.72 };
  });
/** the ids of the six */
export const CHILDREN = Object.keys(KIDS);

// ---------- what they do with their legs
/** something that runs every frame for as long as this level is open. `after`: when everybody has been moved and posed. Gives back how to stop it */
function each(s: Dir, before: ((dt: number) => void) | null, after?: (dt: number) => void) {
  const w = s.w;
  const off = s.hook((dt) => {
    if (s.w !== w) return off();
    before?.(dt);
  });
  if (after) w.ups.push(after);
  return () => {
    off();
    if (after) w.ups = w.ups.filter((f) => f !== after);
  };
}
/** can this body be played with right now? Not while somebody talks to them, and not while the scene has the stage */
const mine = (s: Dir, a: Actor) => !!a.root.parent && !kept(a, s.t) && !a.parentAct && !E.cine;
const HOPS = new WeakMap<Actor, () => void>();
/** `n` jumps on the spot, `h` metres high. `spin`: once round in the first one */
export function hop(s: Dir, a: Actor, n = 1, h = 0.2, spin = 0) {
  if (HOPS.has(a) || !a.ground || a.an.mode !== 'loco') return;
  const T = 0.3 + h * 0.75;
  let t = 0,
    done = 0;
  const g = a.ground;
  a.ground = false;
  const end = () => {
      off();
      HOPS.delete(a);
      a.ground = g;
      a.an.crouch = 0;
    },
    off = each(s, null, (dt) => {
      if (!a.root.parent) return end();
      t += dt;
      const y = a.w.phys.ground(a.pos.x, a.pos.z, a.pos.y + 0.1),
        k = t / T;
      /* they are down for a moment between two jumps, and bend their knees */
      if (k < 1) {
        a.root.position.y = y + h * 4 * k * (1 - k);
        a.an.crouch = damp(a.an.crouch, k < 0.15 || k > 0.85 ? 0.3 : 0, 20, dt);
        if (spin && !done) {
          a.yaw += (spin * TAU * dt) / T;
          a.root.rotation.y = a.yaw;
        }
      } else {
        a.root.position.y = y;
        if (k > 1.28) {
          t = 0;
          if (++done >= n) return end();
        }
      }
    });
  HOPS.set(a, end);
}
/** a child who is waiting for something to happen, and does not wait for it standing still */
export function fidget(s: Dir, a: Actor, o: { seed?: number; hop?: number; squat?: boolean; roam?: number; see?: () => V3 | Actor | null } = {}) {
  const r = rng(o.seed ?? Math.round(a.pos.x * 31 + a.pos.z * 17)),
    home = a.pos.clone(),
    yaw = a.yaw;
  let t = r.r(0.2, 1.4),
    down = 0,
    rock = 0;
  const axis = V(),
    Q = new THREE.Quaternion(),
    UP = V(0, 1, 0);
  const think = (dt: number) => {
    if (!mine(s, a) || a.path.length || HOPS.has(a)) return;
    if (down > 0) {
      if ((down -= dt) <= 0) {
        a.an.mode = 'loco';
        t = 0.5;
      }
      return;
    }
    if (a.an.mode !== 'loco' || (t -= dt) > 0) return;
    t = r.r(0.7, 2.1);
    const k = r();
    if (k < 0.2 * (o.hop ?? 1)) hop(s, a, r.i(1, 3), r.r(0.1, 0.22));
    else if (k < 0.3 * (o.hop ?? 1)) hop(s, a, 1, 0.16, r.s());
    else if (k < 0.42 && o.squat !== false) {
      a.an.mode = 'kneel';
      down = r.r(1, 2.2);
    } else if (k < 0.62 && o.roam !== 0) {
      const R = o.roam ?? 0.7,
        q = home.clone().add(V(r.r(-R, R), 0, r.r(-R, R))),
        z = q.clone();
      a.w.phys.resolve(z, 0.3, 1);
      if (z.distanceTo(q) < 0.02) a.walk(q, r.r(0.9, 1.7), false);
    } else if (k < 0.72) a.do(r.pick(['shrug', 'point', 'wave', 'low']));
    else {
      const T = o.see?.() || null;
      a.lookAt(T);
      a.face(yaw + r.r(-1.3, 1.3));
      t *= 0.7;
    }
  };
  /* from one foot to the other, in between */
  return each(s, think, (dt) => {
    rock = damp(rock, mine(s, a) && !a.path.length && !HOPS.has(a) && a.an.mode === 'loco' ? 1 : 0, 5, dt);
    if (rock < 0.05) return;
    axis.set(Math.sin(a.yaw), 0, Math.cos(a.yaw));
    a.root.quaternion.setFromAxisAngle(axis, 0.075 * rock * Math.sin(s.t * 3.1 + yaw)).multiply(Q.setFromAxisAngle(UP, a.yaw));
  });
}
/** arms out, one foot before the other: along a curb, a wall or a painted line, and back again */
export function balance(s: Dir, a: Actor, from: number[], to: number[], y?: number) {
  const at = ([x, z]: number[]) => V(x, y ?? a.w.phys.ground(x, z, a.w.phys.height(x, z) + 0.3), z),
    P = [at(from), at(to)],
    L = V(),
    R = V(),
    T = V();
  let i = 1,
    wait = 0.3,
    k = 0,
    wob = 0;
  a.ground = false;
  a.pos.copy(P[0]);
  return each(
    s,
    (dt) => {
      if (HOPS.has(a)) return;
      const ok = mine(s, a);
      k = damp(k, ok && a.path.length ? 1 : 0, 6, dt);
      a.an.reach = k > 0.2 ? { L, R } : {};
      if (!ok) {
        a.path = [];
        return;
      }
      if (a.path.length || (wait -= dt) > 0) return;
      a.walk(P[i], 0.62, false).then(() => {
        if (!a.root.parent || !mine(s, a)) return;
        a.ground = true;
        hop(s, a, 1, 0.14, 0.5);
      });
      i = 1 - i;
      wait = 1.1;
    },
    (dt) => {
      if (k < 0.05 || HOPS.has(a) || E.cine) return;
      /* she is about to fall off, and then she is not */
      wob = damp(wob, 0.16 * Math.sin(s.t * 2.3) * Math.sin(s.t * 0.7 + 1), 5, dt);
      const c = Math.cos(a.yaw),
        n = Math.sin(a.yaw),
        h = a.look.h;
      T.set(c, 0, -n);
      L.copy(a.pos).addScaledVector(T, 0.4 * h);
      R.copy(a.pos).addScaledVector(T, -0.4 * h);
      L.y += h * (0.78 + wob * 1.6);
      R.y += h * (0.78 - wob * 1.6);
      a.root.quaternion.setFromAxisAngle(V(n, 0, c), wob * k).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), a.yaw));
    },
  );
}
export interface HeldO {
  /** 1: on the grown-up's left */
  side?: 1 | -1;
  /** how hard, 0 to 1 */
  pull?: number;
  /** what is more interesting than standing here. One of them at a time */
  see?: (() => V3 | null)[];
  seed?: number;
}
/**
 * A child at somebody's hand. Standing, they pull towards whatever is more interesting (`see`); walking, they skip to keep up.
 * Gives back how to let go.
 */
export function held(s: Dir, kid: Actor, big: Actor, o: HeldO = {}) {
  const e = o.side ?? 1,
    r = rng(o.seed ?? Math.round(kid.look.h * 1000)),
    hand = V(),
    axis = V(),
    T = V(),
    Q = new THREE.Quaternion(),
    UP = V(0, 1, 0);
  let t = 0,
    want = 0.3,
    pull = 0.3,
    face = big.yaw,
    lean = 0,
    dir = 0,
    sway = r() * 6;
  /* a hand is held through every cut, and while they talk to you */
  const on = () => !kid.parentAct && !big.parentAct && big.an.mode !== 'sit';
  const off = each(
    s,
    (dt) => {
      if (!kid.root.parent || !big.root.parent) return stop();
      if (!on()) {
        kid.an.reach = {};
        big.an.reach = {};
        return;
      }
      const c = Math.cos(big.yaw),
        n = Math.sin(big.yaw),
        v = big.speed,
        go = v > 0.25;
      if (kept(kid, s.t)) {
        /* you have their attention, all of it */
        t = 0.8;
        want = 0.15;
        dir = Math.atan2(E.player.pos.x - kid.pos.x, E.player.pos.z - kid.pos.z);
      } else if ((t -= dt) < 0) {
        t = r.r(0.8, 2.3);
        want = go ? 0.2 : r() < 0.65 ? r.r(0.5, 1) : 0.1;
        const q = o.see?.length ? r.pick(o.see)() : null;
        dir = (q ? Math.atan2(q.x - kid.pos.x, q.z - kid.pos.z) : big.yaw + e * r.r(-0.5, 2.2)) + r.r(-0.35, 0.35);
        if (!go && r() < 0.35) hop(s, kid, r.i(1, 2), r.r(0.08, 0.16));
      }
      /* swinging on it a little, all the time */
      sway += dt * (go ? 0 : 1.9);
      pull = damp(pull, clamp(want + 0.28 * Math.sin(sway) * (0.4 + want)) * (o.pull ?? 1), 3.4, dt);
      face = dampA(face, go ? big.yaw : dir, 5, dt);
      /* beside them, and as far out as two arms allow */
      const out = 0.36 + 0.24 * pull,
        ahead = go ? 0.12 : 0.05 + 0.26 * pull * Math.cos(wrapA(dir - big.yaw));
      T.set(big.pos.x + e * c * out + n * ahead, 0, big.pos.z - e * n * out + c * ahead);
      const p = kid.pos,
        d = Math.hypot(T.x - p.x, T.z - p.z),
        q = d > 2.5 ? 1 : 1 - Math.exp(-(go ? 9 : 5) * dt);
      p.x += (T.x - p.x) * q;
      p.z += (T.z - p.z) * q;
      kid.path = [];
      kid.faceT = null;
      kid.yaw = face;
      kid.root.rotation.y = face;
      /* the legs know how fast they are carried along */
      kid.speed = go ? v * 1.08 : Math.min(0.5, d * 3);
      if (go && r() < dt * 0.7) hop(s, kid, 2, 0.1);
      /* one hand of each, in the middle between them */
      hand.set(
        big.pos.x + e * c * (0.27 + 0.13 * pull) + n * ahead * 0.6,
        big.pos.y + Math.min(big.look.h * 0.47, kid.look.h * 0.66) + 0.07 * pull,
        big.pos.z - e * n * (0.27 + 0.13 * pull) + c * ahead * 0.6,
      );
      big.an.reach = { [e > 0 ? 'L' : 'R']: hand };
      const left = Math.cos(face) * (big.pos.x - p.x) - Math.sin(face) * (big.pos.z - p.z) > 0;
      kid.an.reach = { [left ? 'L' : 'R']: hand };
      lean = damp(lean, go ? 0 : 0.3 * pull, 5, dt);
    },
    () => {
      if (!on() || lean < 0.01 || HOPS.has(kid)) return;
      axis.set(kid.pos.z - big.pos.z, 0, -(kid.pos.x - big.pos.x)).normalize();
      kid.root.quaternion.setFromAxisAngle(axis, lean).multiply(Q.setFromAxisAngle(UP, kid.yaw));
    },
  );
  const stop = () => {
    off();
    kid.an.reach = {};
    big.an.reach = {};
  };
  return stop;
}

// ---------- street hockey
/** a stick, drawn once for everybody: the top hand is at the origin, the blade is one metre further down and points to +z */
const stickGeo = () => {
  const b = new Builder().use(mat(null, { rough: 0.7, key: 'stick' }));
  b.col('#c9a878').box(0, -0.94, 0, 0.022, 0.96, 0.032);
  b.col('#2a2624').box(0, -0.14, 0, 0.026, 0.16, 0.036);
  b.push().t(0, -0.965, 0.02).rx(-0.62);
  b.col('#c9a878').box(0, -0.02, 0.1, 0.018, 0.062, 0.24);
  b.col('#3a3634').box(0, -0.022, 0.14, 0.022, 0.066, 0.12);
  b.pop();
  return [b.geo(b.g), b.g.mat] as const;
};
interface Player {
  a: Actor;
  goal: boolean;
  /** which side of the body the stick is on */
  side: number;
  /** seconds left of a swing, counted down from SWING */
  swing: number;
  /** when they decide something */
  t: number;
  to: [number, number];
  L: V3;
  R: V3;
  /** where the blade is */
  blade: V3;
  /** nothing to play with: a guest who waits for a stick */
  idle: boolean;
}
const SWING = 0.42,
  WIDE = 0.86;
export interface Game {
  kids: Actor[];
  /** where the ball is */
  ball: V3;
  /** goals and saves since the level was opened. `yours`: how many the player has stopped */
  goals: number;
  saves: number;
  yours: number;
  /** one more player, wherever they stand: Wren, the Friday after. `goal`: in goal */
  join(a: Actor, goal?: boolean): void;
  leave(a: Actor): void;
  /** everybody stands back, and this one gets a shot. True: it goes in, because somebody in goal has a heart */
  shot(a: Actor): Promise<void>;
  /** where that is: in front of the goal, u metres to its left and v metres out */
  at(u: number, v: number): V3;
  /** false: they stand about with their sticks */
  play: boolean;
  off(): void;
}
/**
 * A game that plays itself. `at`: the middle of the goal, on the ground, against a wall; `yaw`: which way it looks. The field is seven metres deep.
 * Whoever walks into the ball kicks it. Whoever stands in the goal is in goal. When a car waits, they let it through.
 */
export function hockey(s: Dir, o: { at: number[]; yaw: number; ids?: string[]; goalie?: string | null; seed?: number; deep?: number }): Game {
  const w = s.w,
    r = rng(o.seed ?? 77),
    fx = Math.sin(o.yaw),
    fz = Math.cos(o.yaw),
    DEEP = o.deep ?? 6.6,
    O = V(o.at[0], 0, o.at[1]),
    /* to the goal's left, and out of it */
    at = (u: number, v: number, out = V()) => {
      out.set(O.x + fz * u + fx * v, 0, O.z - fx * u + fz * v);
      out.y = w.phys.ground(out.x, out.z, w.phys.height(out.x, out.z) + 0.3);
      return out;
    },
    uv = (p: { x: number; z: number }): [number, number] => {
      const x = p.x - O.x,
        z = p.z - O.z;
      return [x * fz - z * fx, x * fx + z * fz];
    };
  const [geo, m] = stickGeo(),
    sticks = new THREE.InstancedMesh(geo, m, 7);
  sticks.castShadow = true;
  sticks.frustumCulled = false;
  sticks.count = 0;
  w.scene.add(sticks);
  w.disposables.push(sticks);
  /* two crates and a tennis ball that has seen better summers */
  const things = new Builder();
  things.use(mat('plank', { rough: 0.95 }), '#b9925c');
  for (const e of [1, -1]) {
    const p = at(e * (WIDE + 0.24), 0.3);
    things.at(p.x, p.y, p.z, o.yaw + e * 0.12, () => {
      for (let i = 0; i < 4; i++) {
        things.box(0, 0.02 + i * 0.1, 0.2, 0.44, 0.075, 0.016).box(0, 0.02 + i * 0.1, -0.2, 0.44, 0.075, 0.016);
        things.box(0.21, 0.02 + i * 0.1, 0, 0.016, 0.075, 0.4).box(-0.21, 0.02 + i * 0.1, 0, 0.016, 0.075, 0.4);
      }
      for (const x of [0.2, -0.2]) for (const z of [0.18, -0.18]) things.box(x, 0, z, 0.03, 0.42, 0.03);
      things.box(0, 0.012, 0, 0.42, 0.014, 0.38);
    });
    w.phys.box(p.x, p.z, 0.44, 0.42, p.y, p.y + 0.42, 0);
  }
  things.build(w.scene);
  const bb = new Builder().use(mat(null, { rough: 0.9, key: 'tennis' }));
  bb.col('#c2c25a').sphere(0, 0, 0, 0.034, 0.034, 0.034, 10, 7);
  const ballG = bb.build(w.scene);
  // ---- where the ball is, and who has it
  const B = { u: 0.4, v: 3.4, a: 0, b: 0, y: 0, vy: 0 };
  let own: Player | null = null,
    last: Player | null = null,
    lastT = 0,
    state: 'play' | 'goal' | 'car' | 'guest' = 'play',
    t = 0,
    guest: Player | null = null,
    called = false,
    talk = 2;
  const P: Player[] = [];
  const pos = V();
  ballG.position.copy(at(B.u, B.v, pos)).y += 0.034;
  const add = (a: Actor, goal = false, idle = false) => {
    const q: Player = { a, goal, side: P.length % 3 === 1 ? -1 : 1, swing: 0, t: r.r(0.5, 2), to: [0, 4], L: V(), R: V(), blade: V(), idle };
    P.push(q);
    a.busy(null);
    return q;
  };
  const say = (a: Actor, dur = 0.5) =>
    A.say((VOICE[a.id]?.p ?? 1.5) * (0.96 + r() * 0.1), r.pick(['hey hey', 'here', 'oi oi oi', 'mine', 'yes', 'go go']), dur, {
      pos: a.headPos(V()),
    });
  const run = (q: Player, u: number, v: number, speed: number) => {
    const T = at(clamp(u, -4, 4), clamp(v, 0.7, DEEP + 0.6));
    if (Math.hypot(T.x - q.a.pos.x, T.z - q.a.pos.z) < 0.28) {
      q.a.path = [];
      return true;
    }
    q.a.path = [T];
    q.a.pspeed = speed;
    q.a.faceT = null;
    return false;
  };
  const hit = (u: number, v: number, a: number, b: number, who: Player | null, loud = 0.7) => {
    B.u = u;
    B.v = v;
    B.a = a;
    B.b = b;
    B.vy = Math.hypot(a, b) > 5 ? 1.1 : 0.3;
    own = null;
    last = who;
    lastT = 0;
    A.sfx('puck', { p: ballG.position, v: loud, r: 0.95 + r() * 0.1 });
  };
  const glad = (q: Player) => {
    q.a.expr('happy');
    hop(s, q.a, 2, 0.2);
    if (r() < 0.6) q.a.do('yell');
  };
  const game: Game = {
    get kids() {
      return P.map((q) => q.a);
    },
    ball: ballG.position,
    goals: 0,
    saves: 0,
    yours: 0,
    play: true,
    at,
    join(a, goal = false) {
      if (!P.some((q) => q.a === a)) add(a, goal);
    },
    leave(a) {
      const i = P.findIndex((q) => q.a === a);
      if (i < 0) return;
      if (own === P[i]) own = null;
      P[i].a.an.reach = {};
      P.splice(i, 1);
    },
    async shot(a) {
      const g = add(a, false, true),
        fol = a.follow,
        was = state;
      a.follow = null;
      state = 'guest';
      guest = g;
      own = null;
      /* somebody rolls the ball over to them */
      const T = at(0.1, 4.1);
      try {
        await a.walk(T, 2.4);
        a.face(o.yaw + PI);
        g.idle = false;
        const d = uv(a.pos);
        B.u += (d[0] - B.u) * 0.5;
        B.a = (d[0] - B.u) * 2.2;
        B.b = (d[1] - 0.65 - B.v) * 2.2;
        await s.wait(0.75);
        own = g;
        await s.wait(0.9);
        /* whoever is in goal shuts both eyes, and goes the wrong way */
        const k = P.find((q) => q.goal),
          e = k && uv(k.a.pos)[0] > 0 ? -1 : 1;
        k?.a.expr('asleep');
        g.swing = SWING;
        await s.wait(SWING * 0.55);
        hit(B.u, B.v, (e * 0.5 - B.u) / 0.62, -B.v / 0.62, g, 0.8);
        await s.wait(0.75);
        k?.a.expr('neutral');
        for (const q of P) if (q !== k) glad(q);
        A.sfx('kids', { p: ballG.position, v: 0.5 });
        game.goals++;
        await s.wait(1.5);
      } finally {
        game.leave(a);
        a.expr('happy');
        a.faceT = null;
        a.follow = fol;
        state = was === 'guest' ? 'play' : was;
        guest = null;
        B.a = B.b = 0;
      }
    },
    off() {
      stop();
      for (const q of P) q.a.an.reach = {};
      sticks.visible = false;
    },
  };
  for (const id of o.ids ?? ['denny', 'sam', 'eino']) {
    const [u, v] = [
      [-2, 4.4],
      [2.1, 3.6],
      [0.3, 6],
      [1.2, 2.4],
    ][P.length % 4];
    add(s.actor(id, at(u, v), o.yaw + PI));
  }
  if (o.goalie !== null) add(s.actor(o.goalie || 'carla', at(0, 0.8), o.yaw), true);
  // ---- think
  const shoot = (q: Player) => {
    q.swing = SWING;
    q.a.face(at(0, 0));
  };
  const think = (dt: number) => {
    const you = E.player.a,
      [yu, yv] = you ? uv(you.pos) : [99, 99],
      pace = Math.hypot(E.player.vel.x, E.player.vel.z),
      free = !!you && E.player.mode === 'foot' && !E.cine && !P.some((q) => q.a === you),
      inGoal = free && Math.abs(yu) < 1.2 && yv > -0.4 && yv < 1.5,
      keeper = P.find((q) => q.goal && !q.idle);
    t += dt;
    lastT += dt;
    // -- a car that is waiting for them
    const car = (w.obj.life?.cars as { on: boolean; v: number; p: V3 }[] | undefined)?.find((c) => {
      if (!c.on || Math.abs(c.p.y) > 3) return false;
      const [cu, cv] = uv(c.p);
      return Math.abs(cu) < 15 && cv > 1 && cv < DEEP + 3;
    });
    if (car && state === 'play') {
      state = 'car';
      if (!called) ui.heard('Car!', () => P[0].a.headPos(V()), { dur: 1.4 });
      called = true;
      say(P[0].a);
      own ??= P.filter((q) => !q.goal).sort((a, b) => near(a) - near(b))[0] || null;
    } else if (!car && state === 'car') {
      state = 'play';
      t = 0;
    }
    if (state === 'car') {
      P.forEach((q, i) => {
        if (run(q, (i - (P.length - 1) / 2) * 1.1, 1.5, 2.8)) q.a.face(car.p);
      });
      return;
    }
    // -- the ball by itself
    if (own) {
      const [bu, bv] = uv(own.blade);
      B.u = damp(B.u, bu, 14, dt);
      B.v = damp(B.v, bv, 14, dt);
      B.a = B.b = B.vy = 0;
      B.y = damp(B.y, 0, 14, dt);
    } else {
      const sp = Math.hypot(B.a, B.b),
        k = sp > 0 ? Math.max(0, sp * Math.exp(-0.5 * dt) - 0.9 * dt) / sp : 0;
      B.a *= k;
      B.b *= k;
      B.u += B.a * dt;
      B.v += B.b * dt;
      B.vy -= 9.8 * dt;
      B.y += B.vy * dt;
      if (B.y < 0) {
        B.y = 0;
        B.vy = B.vy < -0.8 ? -B.vy * 0.45 : 0;
      }
      if (Math.abs(B.u) > 4.4) ((B.u = Math.sign(B.u) * 4.4), (B.a *= -0.4));
      if (B.v > DEEP + 1.2) ((B.v = DEEP + 1.2), (B.b *= -0.3));
      /* the crates, and the wall beside them */
      if (B.b < 0 && B.v < 0.55 && Math.abs(Math.abs(B.u) - WIDE - 0.24) < 0.26) {
        hit(B.u, 0.56, (B.u > 0 ? 1 : -1) * r.r(0.3, 1.4), -B.b * 0.45, last, 0.5);
      } else if (B.v < 0.06) {
        B.v = 0.06;
        if (Math.abs(B.u) > WIDE || state !== 'play') B.b = Math.abs(B.b) * 0.45;
      }
      /* stopped, by whoever is there */
      if (state === 'play' && B.b < -1.2 && B.v < 1) {
        if (inGoal && Math.abs(B.u - yu) < 0.44 && B.v < Math.max(yv, 0.4) + 0.3) {
          hit(B.u, B.v + 0.15, r.r(-2, 2), r.r(2, 3.2), null, 0.6);
          game.yours++;
          game.saves++;
          for (const q of P) if (!q.goal) (q.a.expr('surprised'), r() < 0.6 && hop(s, q.a, 1, 0.12));
          if (keeper) glad(keeper);
          say((keeper || P[0]).a, 0.7);
        } else if (!inGoal && keeper && Math.abs(B.u - uv(keeper.a.pos)[0]) < 0.27) {
          hit(B.u, B.v + 0.2, r.r(-2.4, 2.4), r.r(2.2, 3.6), keeper, 0.55);
          game.saves++;
          keeper.a.do(r() < 0.5 ? 'low' : 'reach');
        }
      }
      if (state === 'play' && B.v < 0.14 && Math.abs(B.u) < WIDE) {
        state = 'goal';
        t = 0;
        B.a = B.b = 0;
        game.goals++;
        A.sfx('kids', { p: ballG.position, v: 0.4 });
        if (last) (glad(last), say(last.a, 0.8));
        keeper?.a.do('shrug');
      }
      /* you have walked into it, or run after it */
      if (free && Math.hypot(yu - B.u, yv - B.v) < 0.36 && pace > 0.4 && lastT > 0.25 && !inGoal) {
        const y = E.player.yaw,
          k = 1.6 + pace * 1.35,
          du = Math.sin(y) * fz - Math.cos(y) * fx,
          dv = Math.sin(y) * fx + Math.cos(y) * fz;
        hit(B.u + du * 0.2, B.v + dv * 0.2, du * k, dv * k, null, 0.5);
      }
    }
    if (state === 'goal' && t > 2.1) {
      /* out again, by hand */
      state = 'play';
      hit(B.u, 0.7, r.r(-1.6, 1.6), r.r(3, 4.2), null, 0.3);
    }
    if ((talk -= dt) < 0) {
      talk = r.r(2.5, 6);
      if (P.length) say(r.pick(P).a, 0.35);
    }
    // -- everybody's legs
    const field = P.filter((q) => !q.goal && !q.idle && !HOPS.has(q.a)),
      hunter = state === 'play' && !own ? field.filter((q) => q !== last || lastT > 0.7).sort((a, b) => near(a) - near(b))[0] : null;
    for (const q of field) {
      const a = q.a;
      if (kept(a, s.t)) {
        a.path = [];
        continue;
      }
      if (q === guest) continue;
      q.t -= dt;
      if (state === 'guest') {
        const i = field.indexOf(q);
        if (run(q, (i % 2 ? 1 : -1) * (2.3 + 0.5 * i), 2.6 + 0.9 * i, 2)) a.face(game.ball);
        if (own === null && guest && q === field[0] && B.a === 0 && Math.hypot(B.u, B.v - 3.4) > 1.2) ((B.u = 0.6), (B.v = 3.2));
      } else if (q === own) {
        if (q.swing > 0) {
          a.path = [];
          if (q.swing < SWING * 0.45) {
            /* there it goes */
            const aim = q.to[1] < 0 ? r.pick([-0.7, -0.62, 0.1, 0.62, 0.7, 1]) : q.to[0],
              v = q.to[1] < 0 ? r.r(6.4, 8.2) : clamp(Math.hypot(q.to[0] - B.u, q.to[1] - B.v) * 1.15, 2.6, 5.5),
              tv = Math.max(0, q.to[1]),
              d = Math.hypot(aim - B.u, tv - B.v) || 1;
            hit(B.u, B.v, ((aim - B.u) / d) * v, ((tv - B.v) / d) * v, q, q.to[1] < 0 ? 0.8 : 0.45);
          }
          continue;
        }
        if (q.t > 0) {
          run(q, q.to[0], q.to[1], 2.3);
          continue;
        }
        /* at the goal, or over to somebody who has been shouting for it all this time */
        const mate = r.pick(field.filter((x) => x !== q));
        if (!mate || (B.v < 5.6 && r() < (inGoal ? 0.7 : 0.4))) {
          q.to = [0, -1];
          shoot(q);
        } else {
          q.to = uv(mate.a.pos);
          q.swing = SWING;
          a.face(mate.a);
        }
      } else if (q === hunter) {
        const k = clamp(near(q) * 0.16, 0, 0.6);
        run(q, B.u + B.a * k, B.v + B.b * k + 0.25, 3);
        if (Math.hypot(...sub(uv(q.blade), [B.u, B.v])) < 0.42 || near(q) < 0.55) {
          own = q;
          q.t = r.r(0.5, 1.6);
          q.to = [r.r(-2.8, 2.8), r.r(2.4, 5.4)];
        }
      } else if (q.t < 0 || a.path.length === 0) {
        if (q.t < 0) {
          const i = field.indexOf(q),
            e = B.u > 0 ? -1 : 1;
          q.t = r.r(0.9, 2.2);
          q.to = [clamp(e * r.r(0.6, 2.6) + (i - 1) * 0.9, -3.2, 3.2), r.r(2.6, 6)];
        }
        if (state !== 'play' || run(q, q.to[0], q.to[1], 1.9)) a.face(game.ball);
      }
      if (state === 'goal') ((a.path = []), a.face(at(0, 0)));
    }
    // -- and hers, sideways, with her eyes on it
    if (keeper && !kept(keeper.a, s.t)) {
      const a = keeper.a,
        [ku, kv] = uv(a.pos),
        inc = B.b < -2 && !own && lastT > 0.24,
        tu = inGoal
          ? yu > 0
            ? -2.2
            : 2.2
          : state === 'guest'
            ? 0.45 * Math.sin(s.t * 3)
            : clamp(inc ? B.u + (B.a / -B.b) * (B.v - 0.7) : B.u * 0.32, -0.7, 0.7),
        tv = inGoal ? 1.1 : 0.72,
        v = 0.95;
      const d = clamp(tu - ku, -v * dt, v * dt),
        e = clamp(tv - kv, -v * dt, v * dt);
      at(ku + d, kv + e, pos);
      a.path = [];
      a.pos.x = pos.x;
      a.pos.z = pos.z;
      a.face(game.ball);
      a.an.crouch = damp(a.an.crouch, HOPS.has(a) || inGoal ? 0 : 0.42, 6, dt);
      a.speed = Math.max(a.speed, Math.min(0.8, (Math.abs(d) + Math.abs(e)) / Math.max(dt, 1e-3)) * 0.5);
    }
  };
  const sub = (a: [number, number], b: [number, number]): [number, number] => [a[0] - b[0], a[1] - b[1]];
  const near = (q: Player) => {
    const [u, v] = uv(q.a.pos);
    return Math.hypot(u - B.u, v - B.v);
  };
  // ---- and the sticks go where the hands are
  const M = new THREE.Matrix4(),
    L = new THREE.Matrix4(),
    Eu = new THREE.Euler(0, 0, 0, 'YXZ'),
    Qt = new THREE.Quaternion(),
    S1 = V(1, 1, 1);
  const pose = (dt: number) => {
    let n = 0;
    for (const q of P) {
      if (q.idle || !q.a.root.visible) continue;
      const a = q.a,
        h = a.look.h;
      q.swing = Math.max(0, q.swing - dt);
      const k = q.swing > 0 ? 1 - q.swing / SWING : -1,
        /* back, through, and up in front of somebody else's nose */
        turn =
          k < 0
            ? 0.55 + 0.1 * Math.sin(s.t * 8 + n) * clamp(a.speed)
            : k < 0.4
              ? lerp(0.55, 1.5, k / 0.4)
              : lerp(1.5, -0.85, smooth(0, 1, (k - 0.4) / 0.5)),
        top = q.goal ? 0.52 : 0.56,
        tilt = Math.acos(clamp((h * top) / 0.985, 0.2, 0.995));
      L.compose(V(-q.side * 0.06, h * top, 0.17), Qt.setFromEuler(Eu.set(-tilt, q.side * turn, 0)), S1);
      a.root.updateMatrixWorld();
      M.multiplyMatrices(a.root.matrixWorld, L);
      sticks.setMatrixAt(n, M);
      n++;
      const low = q.side > 0 ? 'L' : 'R';
      q.L.set(0, -0.05, 0).applyMatrix4(M);
      q.R.set(0, -0.36, 0).applyMatrix4(M);
      q.blade.set(0, -0.97, 0.13).applyMatrix4(M);
      a.an.reach = { [low === 'L' ? 'R' : 'L']: q.L, [low]: q.R };
    }
    sticks.count = n;
    sticks.instanceMatrix.needsUpdate = true;
    at(B.u, B.v, pos);
    ballG.position.set(pos.x, pos.y + 0.034 + B.y, pos.z);
    ballG.rotation.x += Math.hypot(B.a, B.b) * dt * 20;
  };
  const stop = each(
    s,
    (dt) => {
      /* somebody has gone home, or into the scene */
      for (const q of [...P]) if (!q.a.root.parent) game.leave(q.a);
      const you = E.player.pos;
      if (!P.length || E.cine || !game.play || Math.hypot(you.x - O.x, you.z - O.z) > 60) {
        for (const q of P) if (!E.cine) q.a.path = [];
        return;
      }
      think(dt);
    },
    pose,
  );
  return game;
}

// ---------- who is out, on which day
/** a piece of a day that can be put into the level by itself, and where it is: `populate` brings whatever is near first. In any order */
export interface Part {
  /** whoever comes with it, if it is one person */
  id?: string;
  x: number;
  z: number;
  make(): void;
}
export interface Children {
  game: Game | null;
  /** every one of them who is out, by id */
  all: Map<string, Actor>;
  /** take one out of whatever they are doing: they stand there, and belong to the scene */
  take(id: string): Actor | undefined;
  off(): void;
}
/** where the crates stand: against the bank's side wall, next to the mark for whoever watches */
const court = (w: World) => {
  const m = w.marks['bank.side'];
  return m ? { at: [m[0] + 0.9, m[2] + 1.9], yaw: -PI / 2 } : { at: [-58.8, -0.4], yaw: -PI / 2 };
};
/**
 * The children of a day in town, in parts.
 * mon hockey, and two by the school who count; tue nobody; wed two, each at a hand, and two crates without anybody; sat the game is back, and the goal is empty;
 * week everybody. Friday belongs to `lanternNight`.
 */
export function childrenOf(s: Dir, day: string, o: { not?: string[] } = {}): { parts: Part[]; out: Children } {
  const w = s.w,
    all = new Map<string, Actor>(),
    offs: (() => void)[] = [],
    busy = new Map<string, () => void>(),
    can = (id: string) => !o.not?.includes(id) && !s.get(id),
    parts: Part[] = [],
    come = (id: string, x: number, z: number, yaw = 0) => {
      const a = s.actor(id, V(x, w.phys.ground(x, z, w.phys.height(x, z) + 0.3), z), yaw);
      all.set(id, a);
      return a;
    },
    part = (x: number, z: number, make: () => void, id?: string) => {
      let done = false;
      const q: Part = {
        id,
        x,
        z,
        make() {
          if (done || (id && !can(id))) return;
          done = true;
          make();
        },
      };
      parts.push(q);
      return q;
    },
    /** what somebody does until they are taken away from it */
    does = (id: string, f: () => void) => busy.set(id, f),
    out: Children = {
      game: null,
      all,
      take(id) {
        const a = all.get(id);
        if (!a) return;
        busy.get(id)?.();
        busy.delete(id);
        out.game?.leave(a);
        all.delete(id);
        a.path = [];
        a.lookAt(null);
        return a;
      },
      off() {
        for (const f of [...offs, ...busy.values()]) f();
        out.game?.off();
        for (const a of all.values()) a.remove();
        all.clear();
        busy.clear();
      },
    };
  const c = court(w),
    play = day === 'mon' || day === 'sat' || day === 'week';
  if (play || day === 'wed') {
    const field = part(c.at[0], c.at[1], () => {
      out.game = hockey(s, { ...c, ids: [], goalie: null, seed: day.length * 7 + day.charCodeAt(0) });
      /* on Wednesday the crates stand there with nobody */
      out.game.play = play;
      if (day === 'mon') offs.push(oneShot(s, out.game));
      if (day === 'sat') offs.push(inGoal(s, out.game));
    });
    for (const [i, id] of (play ? ['denny', 'sam', 'eino', 'carla'] : []).entries()) {
      if (id === 'carla' && day === 'sat') continue;
      part(
        c.at[0],
        c.at[1],
        () => {
          field.make();
          const p = id === 'carla' ? out.game.at(0, 0.8) : out.game.at([-2, 2.1, 0.3][i], [4.4, 3.6, 6][i]);
          out.game.join(come(id, p.x, p.z, id === 'carla' ? c.yaw : c.yaw + PI), id === 'carla');
        },
        id,
      );
    }
  }
  /* two who belong together: one walks along the curb, one counts */
  const pair = (x0: number, x1: number, z: number, bx: number, bz: number, yaw: number) => {
    part(x0, z, () => does('ruthie', balance(s, come('ruthie', x0, z, -PI / 2), [x0 + 0.2, z], [x1, z])), 'ruthie');
    part(bx, bz, () => does('bea', fidget(s, come('bea', bx, bz, yaw), { see: () => all.get('ruthie') || null })), 'bea');
  };
  if (day === 'mon') pair(73.4, 68.6, -16.95, 71.6, -17.7, 0.6);
  if (day === 'sat' || day === 'week') pair(-46, -50.5, -7.05, -46.6, -5.9, 0.4);
  if (day === 'wed') {
    const m = [
        ['parent1', -13.2, -17.5, 0.9],
        ['parent2', -11.6, -17.2, -0.9],
      ] as const,
      big = m.map(([id, x, z, yaw], i) =>
        part(
          x,
          z,
          () => {
            const a = come(id, x, z, yaw),
              b = all.get(m[1 - i][0]);
            a.busy('talk');
            if (b) (a.lookAt(b), b.lookAt(a));
          },
          id,
        ),
      );
    for (const [i, id] of ['ruthie', 'bea'].entries()) {
      const e = i ? -1 : 1,
        x = m[i][1] - e * 0.4,
        z = m[i][2] + 0.4;
      part(
        x,
        z,
        () => {
          big[i].make();
          const k = come(id, x, z, e * 0.6),
            a = all.get(m[i][0]);
          if (a) does(id, held(s, k, a, { side: e, pull: 0.5, see: [() => all.get(i ? 'ruthie' : 'bea')?.pos || null], seed: 4 + 5 * i }));
          else does(id, fidget(s, k, { seed: 4 + 5 * i }));
        },
        id,
      );
    }
  }
  return { parts, out };
}
/** all of them, at once */
export function children(s: Dir, day: string, o: { not?: string[] } = {}): Children {
  const { parts, out } = childrenOf(s, day, o);
  for (const p of parts) p.make();
  return out;
}
/** Monday: Toby may take one shot */
function oneShot(s: Dir, g: Game) {
  const id = 'hockey shot',
    it = s.w.use(
      id,
      g.at(0.2, 4.4).add(V(0, 0.9, 0)),
      'Let Toby take a shot',
      () => {
        const toby = s.get('toby');
        s.w.unuse(id);
        if (!toby) return;
        setFlag('hockey.shot');
        s.bg(
          (async () => {
            await g.shot(toby);
            /* he saw it, and he counts it */
            await s.say('toby', 'She closed her eyes.', { pri: 1, e: 'happy' });
            if (s.get('june')) await s.say('june', 'She did not.', { pri: 1 });
            await s.say('toby', 'It still counts.', { pri: 1 });
          })(),
        );
      },
      { r: 3.4, on: false },
    );
  return s.hook(() => {
    const toby = s.get('toby');
    it.on =
      !E.cine &&
      !!toby?.root.parent &&
      toby !== E.player.a &&
      !!toby.follow &&
      Math.hypot(toby.pos.x - E.player.pos.x, toby.pos.z - E.player.pos.z) < 9;
  });
}
/** Saturday: the goal is empty, and everybody looks at him */
function inGoal(s: Dir, g: Game) {
  const id = 'hockey goal',
    it = s.w.use(
      id,
      g.at(0, 0.8).add(V(0, 0.9, 0)),
      'Stand in goal',
      () => {
        const P = E.player,
          p = g.at(0, 0.75);
        s.w.unuse(id);
        setFlag('hockey.goal');
        if (P.a) (P.a.put(p.x, p.y, p.z, 0), (P.pos = P.a.root.position));
        const y = Math.atan2(g.at(0, 3).x - p.x, g.at(0, 3).z - p.z);
        P.yaw = P.cy = y;
      },
      { r: 3, on: false },
    );
  return s.hook(() => {
    it.on = !E.cine && E.player.a?.id === 'toby' && !flag('hockey.goal');
  });
}
