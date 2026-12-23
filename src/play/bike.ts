// Bicycles. Get on, get off wherever you like, ring, brake until the back wheel slides, fall off, take somebody along, and race the street lamps home.
// How a bike moves is in src/core/player.ts (`upBike`). This is what it sounds like, what it does to other people, and what a scene can ask of it.
import * as THREE from 'three';
import { lineTime, type Dir } from '../story/director';
import type { World, LightDef } from '../core/world';
import type { Actor, Bike } from '../actors/actor';
import type { Loop } from '../core/audio';
import { E, settings } from '../core/engine';
import { A } from '../core/audio';
import { ui } from '../ui/ui';
import { VOICE } from '../actors/cast';
import { mat } from '../gfx/materials';
import { thing } from '../story/kit';
import { clamp, damp, wrapA, V } from '../core/util';
type At = string | number[] | THREE.Vector3;

// ---------------------------------------------------------------- a road as a line
/** a road by its corners, [x, z], and what you need to know about it */
export class Road {
  private at: number[] = [0];
  readonly len: number;
  /** how many real corners it has: a rider has to lean into those */
  readonly corners: number;
  constructor(readonly pts: number[][]) {
    for (let i = 1; i < pts.length; i++) this.at.push(this.at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    this.len = this.at[this.at.length - 1];
    let bend = 0;
    for (let i = 1; i < pts.length - 1; i++) {
      const a = Math.atan2(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]),
        b = Math.atan2(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
      bend += Math.abs(wrapA(b - a));
    }
    this.corners = Math.round(bend / (Math.PI / 2));
  }
  /** how far along it you are, in metres */
  on(p: { x: number; z: number }) {
    let best = 1e9,
      r = 0;
    for (let i = 1; i < this.pts.length; i++) {
      const [ax, az] = this.pts[i - 1],
        [bx, bz] = this.pts[i],
        l = this.at[i] - this.at[i - 1] || 1,
        k = clamp(((p.x - ax) * (bx - ax) + (p.z - az) * (bz - az)) / (l * l)),
        d = Math.hypot(ax + (bx - ax) * k - p.x, az + (bz - az) * k - p.z);
      if (d < best) {
        best = d;
        r = this.at[i - 1] + l * k;
      }
    }
    return r;
  }
  /** the place so many metres along it */
  to(m: number) {
    let i = 1;
    while (i < this.pts.length - 1 && this.at[i] < m) i++;
    const [ax, az] = this.pts[i - 1],
      [bx, bz] = this.pts[i],
      k = clamp((m - this.at[i - 1]) / (this.at[i] - this.at[i - 1] || 1));
    return V(ax + (bx - ax) * k, 0, az + (bz - az) * k);
  }
  /** for `E.player.guide`: which way to go from here to stay on it */
  way = (p: THREE.Vector3) => {
    const q = this.to(this.on(p) + 7);
    return Math.hypot(q.x - p.x, q.z - p.z) < 1.5 ? null : Math.atan2(q.x - p.x, q.z - p.z);
  };
}

// ---------------------------------------------------------------- what a bike sounds like, and who looks up
/** dark lines on the road, 160 pieces of them, the oldest go first */
class Marks {
  private g = new THREE.BufferGeometry();
  private a = new THREE.BufferAttribute(new Float32Array(160 * 12), 3);
  private n = 0;
  private l: THREE.Vector3[] | null = null;
  constructor(w: World) {
    const ix: number[] = [],
      up = new Float32Array(160 * 12);
    for (let i = 0; i < 160; i++) {
      const k = i * 4;
      ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
      for (let j = 0; j < 4; j++) up[(k + j) * 3 + 1] = 1;
    }
    this.a.setUsage(THREE.DynamicDrawUsage);
    this.g.setAttribute('position', this.a);
    this.g.setAttribute('normal', new THREE.BufferAttribute(up, 3));
    this.g.setIndex(ix);
    const m = new THREE.Mesh(
      this.g,
      mat(null, { color: '#15130f', rough: 0.95, transparent: true, opacity: 0.5, decal: true, vc: false, side: THREE.DoubleSide, key: 'skidmark' }),
    );
    m.frustumCulled = false;
    m.receiveShadow = true;
    w.scene.add(m);
  }
  add(p: THREE.Vector3, yaw: number, w: World) {
    const s = 0.024,
      e = [1, -1].map((k) => V(p.x + Math.cos(yaw) * s * k, w.phys.ground(p.x, p.z, p.y + 0.2) + 0.035, p.z - Math.sin(yaw) * s * k)),
      l = this.l;
    this.l = e;
    if (!l) return;
    const i = (this.n++ % 160) * 4;
    [l[0], l[1], e[0], e[1]].forEach((q, j) => this.a.setXYZ(i + j, q.x, q.y, q.z));
    this.a.needsUpdate = true;
  }
  lift() {
    this.l = null;
  }
}
/** whoever is standing about within r metres of a noise looks up. Some of them know you */
export function looksUp(s: Dir, p: THREE.Vector3, r: number, wave = true) {
  let n = 0;
  for (const a of s.w.actors as Actor[]) {
    if (!a.an || !a.vis || a === E.player.a || a.lookTgt || a.parentAct || a.follow || a.an.busy) continue;
    const d = a.pos.distanceTo(p);
    if (d > r) continue;
    n++;
    const late = 0.15 + d * 0.04 + (n % 3) * 0.12;
    s.bg(
      (async () => {
        await s.wait(late);
        if (a.lookTgt) return;
        const q = E.player.a || p.clone();
        a.lookAt(q as any);
        if (wave && d < r * 0.8 && !a.an.gesture && !s.stealth) a.do('wave');
        await s.wait(2.2);
        if (a.lookTgt === q) a.lookAt(null);
      })(),
    );
  }
  return n;
}
/** every scene does this for whatever the player rides or drives (see `Dir`) */
export function wheels(s: Dir) {
  let b: Bike | null = null,
    marks: Marks | null = null,
    mw: World | null = null,
    cd = 0,
    kerb = 0,
    squeal = 0,
    lit = false;
  const P = E.player,
    off = () => {
      b = null;
      if (lit) ui.hasBell = lit = false;
      P.onWheels = null;
    };
  s.offs.add(off);
  /* the truck is heavier: what it runs into is heard, felt, and once in a scene remarked upon by Ray, who lets nobody else drive it */
  let tr: typeof P.truck = null,
    word = false;
  s.offs.add(() => tr && (P.onWheels = null));
  s.hook(() => {
    if (P.truck === tr) return;
    tr = P.truck;
    P.onWheels = !tr
      ? null
      : (what, k) => {
          if (what !== 'bump') return;
          const p = tr!.root.position;
          A.sfx('thud', { p, v: 0.45 + 0.5 * k, r: 0.7 });
          A.sfx('kerb', { p, v: 0.3 + 0.4 * k, r: 0.5 });
          E.shake = Math.max(E.shake, 0.35 * k * settings.shake);
          E.input.buzz(60, 0.4 + 0.5 * k);
          if (word || ui.speaking || s.chats.size) return;
          word = true;
          s.bark('ray', "I'm the one who pulls people *out* of these.", { pri: 1 });
        };
  });
  s.hook((dt) => {
    if (P.bike !== b) {
      if (b) off();
      if (!P.bike) return;
      b = P.bike;
      ui.hasBell = lit = true;
      P.onWheels = (what, k) => {
        const p = b!.g.position,
          i = E.input;
        if (what === 'bump') {
          A.sfx('thud', { p, v: 0.25 + 0.35 * k, r: 1.5 });
          i.buzz(20, 0.4);
        } else if (what === 'fall') {
          A.sfx('bikefall', { p, v: 0.9 });
          A.sfx('thud', { p, v: 0.6 });
          E.shake = Math.max(E.shake, 0.3 * settings.shake);
          i.buzz(90, 0.9);
          s.fell++;
          P.a?.expr('worried');
        } else if (what === 'skid') A.sfx('skid', { p, v: 0.3 + 0.5 * k });
        else if (what === 'unskid') marks?.lift();
        else if (what === 'kerb' && kerb <= 0) {
          kerb = 0.25;
          A.sfx('kerb', { p, v: 0.2 + 0.4 * k });
        } else if (what === 'land') {
          A.sfx('kerb', { p, v: 0.4 + 0.5 * k, r: 0.8 });
          i.buzz(14, 0.3);
        }
      };
    }
    if (!b) return;
    kerb -= dt;
    cd -= dt;
    squeal -= dt;
    const v = Math.abs(b.v);
    if (E.input.my < -0.3 && b.v > 1.6 && !P.skid && squeal <= 0 && !E.cine) {
      squeal = 1.2;
      A.sfx('brake', { p: b.g.position, v: 0.12 + 0.03 * v });
    }
    if (P.skid && s.w) {
      if (mw !== s.w) marks = new Marks((mw = s.w));
      const q = b.g.position;
      marks!.add(V(q.x - Math.sin(b.yaw) * 0.43, q.y, q.z - Math.cos(b.yaw) * 0.43), b.yaw, s.w);
    }
    if (E.input.hit.has('act') && !E.cine && cd <= 0) {
      cd = 0.55;
      ring(s, b);
    }
  });
}
/** a card in the spokes, held by a clothespin. From now on this bike goes trrrr, as fast as its wheels turn and from wherever it is, whoever rides it */
export function card(s: Dir, b: Bike) {
  const p = b.g.position,
    was = p.clone();
  let v = 0,
    l: Loop | null = null;
  const quiet = s.hook((dt) => {
      const d = Math.hypot(p.x - was.x, p.z - was.z) / Math.max(dt, 1e-3),
        turns = b !== E.player.bike || (!E.player.air && !E.player.skid);
      was.copy(p);
      /* somebody has put it somewhere else: that is not riding */
      v = damp(v, d > 16 || !turns ? 0 : d, 9, dt);
      if (v > 0.2) l ??= A.loop('spokes', { v: 0, p });
      l?.at(p);
      l?.rate(0.35 + v / 6);
      l?.vol(0.2 * clamp(v / 4), 0.08);
    }),
    off = () => {
      quiet();
      s.offs.delete(off);
      l?.stop(0.2);
      l = null;
    };
  s.offs.add(off);
  return off;
}
/** ring-ring. People look up, and whoever has a bell of their own answers */
export function ring(s: Dir, b: Bike, who = P0()) {
  const p = b.g.position;
  A.sfx('bikebell', { p, v: 0.8, who } as any);
  if (b !== E.player.bike) return;
  looksUp(s, p, 10);
  (s as any).noise?.(p, 10, 'bell');
  const f = s.pals.find((q) => q.rider && q.g.position.distanceTo(p) < 14);
  if (f)
    s.bg(
      (async () => {
        await s.wait(0.45);
        if (f.rider) ring(s, f, f.rider.id);
      })(),
    );
}
const P0 = () => E.player.a?.id || '';

// ---------------------------------------------------------------- a bike that is somebody's
export interface Parked {
  b: Bike;
  /** is somebody riding it */
  ridden: () => boolean;
  /** nobody gets on it any more */
  off: () => void;
}
let count = 0;
/** put a bike down for the player to take: "use" gets on, "use" again while it stands gets off, anywhere. It stays where it was left */
export function park(s: Dir, b: Bike, at?: At, yaw?: number, o: { label?: string; key?: string; on?: () => void; left?: () => void } = {}): Parked {
  const w = s.w,
    id = 'bike' + count++;
  if (!b.g.parent) w.scene.add(b.g);
  if (at) {
    const p = s.pt(at);
    b.put(p.x, p.y, p.z, yaw ?? s.yawOf(at));
  }
  const grip = new THREE.Object3D(),
    /* it can be bumped into, as long as nobody sits on it */
    col = { k: 1, x: 0, z: 0, hw: 0.3, hd: 0.3, c: 1, s: 0, y0: 0, y1: 0, nocam: true } as any;
  grip.position.set(0, 0.95, 0.2);
  b.g.add(grip);
  w.phys.dyn.push(col);
  const stand = () => {
    b.g.rotation.order = 'YXZ';
    b.g.rotation.set(0, b.yaw, 0.14);
    b.lean = 0.14;
    b.g.position.y = w.phys.ground(b.g.position.x, b.g.position.z, b.g.position.y + 0.3);
  };
  if (!b.rider) stand();
  const up = w.use(
    id,
    b.g.position,
    o.label || 'Your bike',
    () => {
      const P = E.player,
        cy = P.cy;
      if (!P.a || P.bike) return;
      P.ride(b);
      /* the view finds its own way behind the bike instead of jumping there */
      P.cy = cy;
      A.sfx('kickstand', { p: b.g.position, v: 0.5 });
      o.on?.();
    },
    { r: 1.5, obj: grip },
  );
  const down = w.use(
    id + 'off',
    b.g.position,
    'Get off',
    () => {
      const P = E.player;
      if (P.bike !== b) return;
      P.unride();
      stand();
      A.sfx('kickstand', { p: b.g.position, v: 0.4 });
      o.left?.();
    },
    { r: 2, obj: grip, quiet: true, on: false },
  );
  let still = 0;
  const off = s.hook((dt) => {
    const mine = E.player.bike === b;
    still = mine && Math.abs(b.v) < 0.35 && !E.input.my ? still + dt : 0;
    up.on = !b.rider && !E.player.bike;
    down.on = still > 0.7 && !E.player.stun;
    col.off = !!b.rider;
    col.x = b.g.position.x;
    col.z = b.g.position.z;
    col.y0 = b.g.position.y;
    col.y1 = b.g.position.y + 0.9;
  });
  return {
    b,
    ridden: () => !!b.rider,
    off: () => {
      off();
      w.unuse(id);
      w.unuse(id + 'off');
      w.phys.dyn = w.phys.dyn.filter((c) => c !== col);
      grip.removeFromParent();
    },
  };
}
/** take somebody along: on the handlebars, or on the back. Turning gets harder. The answer puts them down again, beside the bike */
export function pillion(s: Dir, b: Bike, a: Actor, where: 'bars' | 'back' = 'bars') {
  const w = s.w,
    [y, z] = where === 'bars' ? [0.44, 0.4] : [0.27, -0.5],
    seat = a.an.seat,
    q = V();
  a.follow = null;
  a.path = [];
  a.parentAct = b;
  a.an.mode = 'sit';
  a.an.seat = 0.5;
  const f = () => {
    b.g.updateMatrixWorld(true);
    a.root.position.copy(b.g.localToWorld(q.set(0, y, z)));
    a.yaw = b.yaw;
    a.root.rotation.order = 'YXZ';
    a.root.rotation.set(b.g.rotation.x, b.yaw, b.g.rotation.z);
    if (where === 'back') {
      a.an.reach.L = b.g.localToWorld(V(0.15, 0.95, -0.2));
      a.an.reach.R = b.g.localToWorld(V(-0.15, 0.95, -0.2));
    }
    if (E.player.bike === b) E.player.heavy = 1;
  };
  w.ups.push(f);
  f();
  let on = true;
  const off = () => {
    if (!on) return;
    on = false;
    s.offs.delete(off);
    w.ups = w.ups.filter((u) => u !== f);
    a.parentAct = null;
    a.an.mode = 'loco';
    a.an.seat = seat;
    a.an.reach = {};
    if (E.player.bike === b) E.player.heavy = 0;
    const p = b.g.localToWorld(V(-0.6, 0, 0.1));
    a.root.rotation.set(0, b.yaw, 0);
    a.put(p.x, w.phys.ground(p.x, p.z, p.y + 0.4), p.z, b.yaw);
  };
  s.offs.add(off);
  return off;
}

// ---------------------------------------------------------------- rides
/**
 * The easy half of a ride: the bike rolls along by itself, just as fast as the talk needs, and holds the road while nobody steers.
 * Pedalling makes it quicker, steering is allowed, and so is stopping. Over when you are at the end of the road and everything has been said.
 * `rest`: seconds of talk that may be left for the end of the road; then it is over as soon as you are there
 */
export async function cruise(s: Dir, road: Road, o: { goal?: string | null; v?: [number, number]; rest?: number; r?: number } = {}) {
  const P = E.player,
    [lo, hi] = o.v || [3, 5.6],
    end = road.to(road.len);
  P.guide = road.way;
  const off = s.hook(() => {
    if (!P.bike) return;
    const left = Math.max(0, road.len - road.on(P.pos) - 6),
      say = Math.max(0.1, s.talkLeft - (o.rest || 0));
    P.autoV = clamp(left / say, lo, hi) / 5.6;
    /* whoever pedals hard is quicker, but not so quick that the best of it is said standing at a corner */
    P.maxV = say > 1 ? clamp((left / say) * 1.4, 4, 99) : 99;
  });
  try {
    await s.go(o.goal ?? null, end, o.r ?? 6, { ride: true });
    if (P.bike) P.autoV = 0;
    off();
    if (!o.rest) await s.talkDone(12);
  } finally {
    off();
    P.autoV = 0;
    P.maxV = 99;
    P.guide = null;
  }
}
/** words from a porch or a window: they hang in the air where somebody has called them, in a voice from over there. Nobody has to hear them */
export function call(s: Dir, at: At, text: string, who = '') {
  const p = s.pt(at).clone();
  if (Array.isArray(at) ? at.length < 3 : typeof at === 'string') p.y += 1.9;
  const v = VOICE[who];
  if (!s.fast) A.say(v?.p ?? 1, text, lineTime(text, { pace: (v as any)?.pace }), { who: who || 'call' + text, pos: p, shout: true, v: 0.7 });
  return ui.heard(text, p);
}
export interface LampRace {
  road: Road;
  /** the lamps along it, in any order. They are switched off when the race starts */
  lamps: LightDef[];
  /** by how many seconds somebody wins who rides flat out and hits nothing. 2 if you say nothing: then one fall loses it */
  margin?: number;
  /** or simply how fast the light runs, in metres of road a second */
  speed?: number;
  goal?: string;
  /** what somebody shouts at the start, when the lamps get close, when they overtake you, and when you come off */
  cries?: Partial<Record<'start' | 'close' | 'past' | 'fall', [string, string, any?]>>;
  /** what is called from the porches as the light goes by: `[{ at: 'house1', text: 'Posy! Lamps!', who: 'mrsdunn' }]` */
  calls?: { at: At; text: string; who?: string }[];
}
/** how long a clean ride takes, flat out all the way, from standing still or already rolling */
const flatOut = (r: Road, v0 = 0) => (r.len + (8.4 - v0) / 1.25) / 8.4 + 0.45 * r.corners;
/**
 * You against the street lamps, which come on one after another behind you and do not wait. There is no failing: you get to the end first, or they do.
 * `by`: seconds between the two of you, more than 0 when you were first. Say something different then, and keep it with `setFlag('lamps', won)`
 */
export async function raceLamps(s: Dir, o: LampRace): Promise<{ won: boolean; by: number; falls: number }> {
  /* whoever is in the middle of a sentence may finish it: a street lamp can wait that long */
  const t0 = s.t;
  s.hush();
  await s.until(() => !s.line || s.t - t0 > 4);
  const P = E.player,
    road = o.road,
    end = road.len - 5,
    from = road.on(P.pos),
    /* they begin a little way behind you: the first one comes on over your shoulder */
    lead = 10,
    v = o.speed ?? (end - from + lead) / (flatOut(road, P.bike?.v) * ((end - from) / road.len) + (o.margin ?? 2)),
    ls = o.lamps.map((l) => ({ l, m: road.on(l.p) })).sort((a, b) => a.m - b.m),
    calls = (o.calls || []).map((c) => ({ ...c, m: road.on(s.pt(c.at)) + 3 })),
    said = new Set<string>(),
    f0 = s.fell,
    cry = (k: 'start' | 'close' | 'past' | 'fall') => {
      const c = o.cries?.[k];
      if (!c || said.has(k)) return;
      said.add(k);
      s.bark(c[0], c[1], { shout: true, ...c[2] });
    };
  for (const q of ls) q.l.on = false;
  let front = from - lead,
    me = from,
    k = 0,
    t = 0,
    mine = -1,
    theirs = -1;
  const light = (v: number) => {
      const L = ls[k++].l;
      L.on = true;
      /* the ones round the corner are only seen */
      if (L.p.distanceTo(P.pos) < 60) A.sfx('lampon', { p: L.p, v });
    },
    off = s.hook((dt) => {
      t += dt;
      /* far ahead they take their time: a race that is lost still ends with the two of you in one street */
      front += v * (mine < 0 && front > me + 22 ? 0.78 : 1) * dt;
      me = Math.max(me, road.on(P.pos));
      /* whoever rides like this is not lost */
      if (P.bike && P.bike.v > 2) s.help.pause(4);
      while (k < ls.length && ls[k].m <= front) light(0.9);
      for (const c of calls)
        if (c.m <= front) {
          c.m = 1e9;
          call(s, c.at, c.text, c.who);
        }
      if (mine < 0 && me >= end) mine = t;
      if (theirs < 0 && front >= end) theirs = t;
      if (t > 5 && front < me && me - front < 9) cry('close');
      if (front > me + 3 && t > 2 && mine < 0) cry('past');
      if (s.fell > f0) cry('fall');
    });
  /* now nobody talks about lanterns any more */
  s.hush();
  cry('start');
  try {
    await s.go(o.goal ?? 'Beat the lamps home', road.to(road.len), 5, { ride: true });
  } finally {
    off();
  }
  if (mine < 0) mine = t;
  if (theirs < 0) theirs = t + Math.max(0, end - front) / v;
  /* the ones that are left go on by themselves, whatever the scene does next */
  s.bg(
    (async () => {
      while (k < ls.length) {
        const m = ls[k].m;
        if (m > front) await s.wait(clamp((m - front) / v, 0, 4));
        front = Math.max(front, m);
        light(0.7);
      }
    })(),
  );
  const by = +(theirs - mine).toFixed(1);
  return { won: by > 0, by, falls: s.fell - f0 };
}
/**
 * A board on two bricks, the way children build them. Ride over it fast enough and you fly; `on` is told how far, in metres.
 * The board looks along `yaw`: that is the way you have to come over it
 */
export function plank(s: Dir, at: At, yaw?: number, o: { h?: number; on?: (far: number) => void } = {}) {
  const w = s.w,
    p = s.pt(at).clone(),
    y = yaw ?? s.yawOf(at),
    h = o.h ?? 0.44,
    len = 2.2,
    g = thing(
      w,
      p,
      (b) => {
        b.use(mat('plank'), '#a88a5a');
        b.push()
          .t(0, h / 2 - 0.02, 0)
          .rx(-Math.atan2(h, len));
        for (const x of [-0.25, 0, 0.25]) b.box(x, 0, 0, 0.235, 0.035, len + 0.06, { r: 0.008 });
        b.pop();
        b.use(mat('brick'), '#a85a40');
        for (const x of [-0.24, 0.24])
          for (let i = 0; i * 0.07 < h - 0.1; i++)
            b.box(x + (i % 2 ? 0.02 : -0.02), i * 0.07, len / 2 - 0.16 - (i % 2) * 0.03, 0.21, 0.065, 0.1, { r: 0.006 });
      },
      y,
    ),
    sin = Math.sin(y),
    cos = Math.cos(y),
    col = w.phys.ramp(p.x, p.z, 0.84, len, p.y, p.y + h, y);
  let from: THREE.Vector3 | null = null;
  const off = s.hook(() => {
    const P = E.player,
      q = P.pos;
    if (P.bike && P.air && !from) {
      const dx = q.x - p.x,
        dz = q.z - p.z;
      if (Math.hypot(dx, dz) < 2.2 && dx * sin + dz * cos > 0.4) from = q.clone();
    } else if (from && !P.air) {
      const far = Math.hypot(q.x - from.x, q.z - from.z);
      from = null;
      if (P.bike && far > 0.8) o.on?.(+far.toFixed(1));
    }
  });
  return () => {
    off();
    col.off = true;
    g.removeFromParent();
  };
}
/** a friend on a bike of their own who keeps beside you, falls back, catches up, and rings back when you ring */
export function rideWith(s: Dir, b: Bike, side = 1.3, back = 1.6) {
  let on = true,
    wander = 0,
    t = Math.random() * 9;
  s.pals.push(b);
  const off = s.hook((dt) => {
    const L = E.player.bike;
    if (!on || !L) return;
    t += dt;
    /* nobody rides in formation */
    wander = damp(wander, Math.sin(t * 0.37) * 0.9 + Math.sin(t * 0.83) * 0.35, 1, dt);
    const p = b.g.position,
      q = L.g.position,
      sx = Math.sin(L.yaw),
      cz = Math.cos(L.yaw),
      bk = back + wander,
      tx = q.x - sx * bk + cz * side,
      tz = q.z - cz * bk - sx * side,
      dx = tx - p.x,
      dz = tz - p.z,
      d = Math.hypot(dx, dz),
      fwd = dx * Math.sin(b.yaw) + dz * Math.cos(b.yaw);
    b.v = damp(b.v, clamp(L.v + fwd * 0.9, 0, 9.2), 3, dt);
    const want = d > 0.8 && b.v > 0.4 ? Math.atan2(dx + sx * 5, dz + cz * 5) : b.yaw + wrapA(L.yaw - b.yaw) * 0.5,
      y0 = b.yaw,
      turn = clamp(wrapA(want - b.yaw), -1.6 * dt, 1.6 * dt);
    b.yaw += turn;
    b.steer = damp(b.steer, clamp(wrapA(want - y0) * 1.2, -0.4, 0.4), 6, dt);
    b.lean = damp(b.lean, clamp(-(turn / Math.max(dt, 1e-3)) * b.v * 0.05, -0.32, 0.32) + (b.v < 0.2 ? 0.09 : 0), 5, dt);
    p.x += Math.sin(b.yaw) * b.v * dt;
    p.z += Math.cos(b.yaw) * b.v * dt;
    s.w.phys.resolve(p, 0.34, 1.2);
    p.y = damp(p.y, s.w.phys.ground(p.x, p.z, p.y + 0.2), 14, dt);
    b.sync(dt);
  });
  return () => {
    on = false;
    off();
    s.pals = s.pals.filter((q) => q !== b);
    b.v = 0;
  };
}
