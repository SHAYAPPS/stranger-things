// When it gets late in a week like this one. On Monday the street was full until supper. On Wednesday everybody goes in at the same time, the way people do
// when there is something outside: the ones at the far end first, the signs are turned round, the shops go dark one after the other, and then the ten lamps
// come on over nobody. An empty street frightens only somebody who has seen it full.
//
//     const f = populate(s, 'wed');
//     ...
//     const e = goIn(s, f, { stay: ['fern'] });     // at the last window, on the way to the station: whenever it is meant to get late
//     await e.done;                                 // or do not wait for it: it takes 25 to 45 seconds, and it goes on by itself
//
//     atWindows(s);                                 // Shoreline Road, on any night from Tuesday on: wherever there is a child in the house, a grown-up stands
//                                                   // at the window and looks out. They step back when they see who is coming
//
// Nobody says good night to June. They would not know how.
import * as THREE from 'three';
import type { Dir } from '../../story/director';
import type { Room } from '../../core/world';
import type { Actor } from '../../actors/actor';
import { A } from '../../core/audio';
import { E } from '../../core/engine';
import { clamp, damp, rng, V } from '../../core/util';
import { glow, mat } from '../../gfx/materials';
import { Builder } from '../../gfx/builder';
import { paint } from '../../kit/signs';
import { HOUSES } from '../../levels/town/plan';
import { rise, shopAt, type Folk } from '../folk';
import { kept } from '../talk';
import { held } from './children';
import { hearing } from './overheard';
import { TOWN } from './who';
type V3 = THREE.Vector3;
export interface GoInO {
  /** who stays where they are, besides Gil, who is asleep on a bench with the posters on his knees */
  stay?: string[];
  /** which lamps stay lit, besides Marrow Lanes, the clinic, the station and the police */
  lit?: string[];
  /** somebody's own way in: a mark or a place */
  to?: Record<string, string | [number, number]>;
  /** seconds between the first of them and the last (7) */
  over?: number;
  /** false: the ten street lamps are none of its business */
  lamps?: boolean;
}
export interface GoIn {
  /** how many are still in the street */
  left(): number;
  /** the street is empty, and the lamps are on */
  done: Promise<void>;
}
/** round these corners one is out of sight: behind the bank, behind the town hall, and the alley beside the Current */
const CORNERS: [number, number][] = [
    [-62, 3],
    [66, -26],
    [25.5, -26],
  ],
  WEST = CORNERS[0],
  EAST = CORNERS[1],
  /** who has no shop to go into, or somewhere better to be */
  HOME: Record<string, string | [number, number]> = {
    mayor: 'hall.door',
    ines: 'vista.door',
    marisol: 'vista.door',
    /* his mother drives him. It is one block */
    arlo: 'current.door',
    nora: 'current.door',
    lempi: 'bakery.door',
    helmi: 'roses.door',
    lund: WEST,
    brandt: WEST,
    dunn: WEST,
    vera: EAST,
    ostrander: EAST,
    lorraine: EAST,
    parent1: WEST,
    parent2: WEST,
  },
  /** who goes by whose hand */
  BY: Record<string, string> = { posy: 'dunn', ruthie: 'parent1', bea: 'parent2' },
  /** who waits for whom at the door */
  AFTER: Record<string, string> = { nora: 'arlo', lou: 'lempi', rose: 'helmi' },
  LIT = ['lanes', 'clinic', 'clinic.door', 'station', 'police', 'watertower', 'blinker', 'clock'];
/** everybody goes in. `f`: what `populate` has given you */
export function goIn(s: Dir, f: Folk, o: GoInO = {}): GoIn {
  const w = s.w,
    L = w.obj.lights,
    r = rng(1022),
    stay = new Set(['gil', ...(o.stay || [])]),
    lit = new Set([...LIT, ...(o.lit || [])]),
    over = o.over ?? 7,
    you = E.player.pos,
    out = new Set<Actor>(),
    dist = (p: { x: number; z: number }) => Math.hypot(p.x - you.x, p.z - you.z),
    /** far away it begins, and it comes nearer */
    when = (p: { x: number; z: number }) => over * clamp(1 - dist(p) / 85) + r() * 1.4,
    upTo = (p: Promise<unknown>, t: number) => Promise.race([p, s.wait(t)]),
    alive = (a: Actor) => !!a.root.parent && s.w === w;
  hearing(s).hush = true;
  /* whoever was still on the way does not come any more */
  for (const id of Object.keys(TOWN)) if (!f.all.has(id) && !stay.has(id)) f.off(id);
  const who = [...f.all, ...f.kids.all].filter(([id, a]) => !stay.has(id) && a !== E.player.a && alive(a)),
    all = new Map(who),
    outdoors = who.filter(([, a]) => !shopAt(w, a.pos));

  // ---- a shop goes dark
  const dark = new Map<string, Promise<void>>();
  const close = (id: string, t: number) => {
    if (!dark.has(id)) dark.set(id, shut(id, t));
    return dark.get(id);
  };
  const shut = async (id: string, t: number) => {
    const S = w.obj[id],
      room = S?.room as Room | undefined,
      inside = who.filter(([, a]) => shopAt(w, a.pos) === id),
      [, keeper] = inside.find(([k]) => TOWN[k]?.light === id) || [];
    await s.wait(t);
    if (s.w !== w) return;
    for (const [k, a] of inside) {
      await s.until(() => !kept(a, s.t));
      f.take(k);
    }
    /* you can see them do it only through the glass, and only from near */
    if (keeper && room?.on && w.marks[id + '.in']) {
      rise(keeper);
      const door = w.at(id + '.door');
      await upTo(keeper.walk(w.at(id + '.in'), 1.25, true), 5);
      if (!alive(keeper)) return;
      keeper.face(door);
      keeper.an.reach = { R: V(door.x, door.y + 1.5, (door.z + keeper.pos.z) / 2) };
      await s.wait(0.8);
      A.sfx('latch', { v: 0.4, p: door });
      keeper.an.reach = {};
      await s.wait(0.5);
    }
    if (s.w !== w) return;
    const p = (L?.ids?.().includes(id) && (L.where(id) as V3)) || (w.marks[id + '.door'] && w.at(id + '.door'));
    if (p) A.sfx('blind', { v: 0.35, r: r.r(0.9, 1.1), p });
    S?.lock?.(true);
    if (lit.has(id)) return;
    if (L?.ids?.().includes(id)) L.off(id);
    w.setLights(id, false);
    /* what one sees of a shop from far away is a picture. It has to go dark, too */
    for (const m of (room?.alt?.children || []) as THREE.Mesh[]) {
      const map = (m.material as THREE.MeshBasicMaterial).map;
      if (map) m.material = mat(null, { map, rough: 0.9, color: '#55504a', vc: false, key: 'card' + id });
    }
    await s.wait(0.4);
    for (const [, a] of inside) a.remove();
  };

  // ---- somebody goes home
  const place = (at: string | [number, number]) =>
    typeof at !== 'string' ? { p: V(at[0], w.phys.ground(at[0], at[1], w.phys.height(at[0], at[1]) + 0.3), at[1]), door: false } : w.marks[at] ? { p: w.at(at), door: true } : null; // prettier-ignore
  const doors = Object.keys(w.marks).filter((k) => k.endsWith('.door') && !k.includes('clinic')),
    way = (id: string, a: Actor) => {
      const own = TOWN[id]?.light,
        want = [o.to?.[id], HOME[id], typeof own === 'string' ? own + '.door' : undefined],
        near = (p: V3) => Math.hypot(p.x - a.pos.x, p.z - a.pos.z);
      for (const [i, k] of want.entries()) {
        const q = k && place(k);
        if (q && (i < 2 || near(q.p) < 32)) return q;
      }
      return [...doors, ...CORNERS].map(place).sort((p, q) => near(p.p) - near(q.p))[0];
    };
  const arrived = new Set<string>();
  const go = async (id: string, a: Actor, t: number) => {
    const by = Object.keys(BY).filter((k) => BY[k] === id && all.has(k)),
      kids = by.map((k) => all.get(k)),
      to = way(id, a),
      door = to.door && doors.find((k) => w.at(k).distanceTo(to.p) < 0.1),
      v = ((a.look.age ?? 40) > 66 ? 1.15 : r.r(1.45, 1.75)) * (kids.length ? 0.92 : 1);
    await s.wait(t);
    if (!alive(a)) return;
    await s.until(() => !kept(a, s.t) && kids.every((k) => !kept(k, s.t)));
    if (f.all.has(id)) f.take(id);
    if (a.an.mode === 'sit') rise(a);
    a.busy(null);
    a.expr('worried');
    /* at the light in the west, where it is going */
    a.lookAt(V(-90, 7, -12));
    for (const [i, k] of kids.entries()) {
      f.take(by[i]);
      if (!f.kids.all.has(by[i])) k.busy(null);
      held(s, k, a, { side: i ? -1 : 1, pull: 0.35, seed: 3 + i });
    }
    await s.wait(0.5 + r() * 0.7);
    a.lookAt(null);
    const wait = AFTER[id];
    if (wait && all.has(wait)) {
      a.lookAt(all.get(wait));
      await upTo(
        s.until(() => arrived.has(wait)),
        9,
      );
      a.lookAt(null);
    }
    if (!alive(a)) return;
    if (a.pos.distanceTo(to.p) > 0.5) {
      const l = w.phys.path(a.pos, to.p, 0.26, 40000)?.slice(1) || [to.p],
        m = l.reduce((n, q, i) => n + q.distanceTo(i ? l[i - 1] : a.pos), 0);
      await upTo(a.walk(l, v, false), m / v + 4);
    }
    if (!alive(a)) return;
    if (door) {
      const yaw = w.marks[door][3];
      a.face(yaw);
      /* one look back. She is standing there, and nobody knows what one says */
      if (dist(a.pos) < 16 && E.player.a) {
        a.lookAt(E.player.a);
        await s.wait(1.1);
        a.lookAt(null);
      }
      A.sfx('door', { v: 0.35, p: a.pos.clone() });
      a.ground = false;
      Object.assign(a, { solid: false });
      a.r = 0;
      arrived.add(id);
      await upTo(a.walk([V(a.pos.x + Math.sin(yaw) * 1.25, a.pos.y, a.pos.z + Math.cos(yaw) * 1.25)], 1.2, false), 1.8);
      const shop = door.slice(0, -5);
      if (!who.some(([, b]) => shopAt(w, b.pos) === shop && b.root.parent)) s.bg(close(shop, 0.7));
    } else arrived.add(id);
    for (const b of [a, ...kids]) {
      b.remove();
      out.delete(b);
    }
  };
  for (const [id, a] of outdoors) {
    out.add(a);
    if (!BY[id] || !all.has(BY[id])) s.bg(go(id, a, when(a.pos)));
  }
  /* and the shops nobody has gone into */
  const shops = (L?.ids?.('shop') || []) as string[],
    inside = new Set(who.map(([, a]) => shopAt(w, a.pos)).filter(Boolean)),
    doorstep = new Set(outdoors.map(([id]) => String(HOME[id] ?? TOWN[id]?.light ?? '').replace('.door', '')));
  for (const id of new Set([...shops, ...inside])) {
    const p = (L?.ids?.().includes(id) && (L.where(id) as V3)) || (w.marks[id + '.door'] && w.at(id + '.door'));
    if (!p || (lit.has(id) && !inside.has(id))) continue;
    s.bg(close(id, when(p) + (doorstep.has(id) ? 14 : 3)));
  }
  const left = () => [...out].filter((a) => a.root.parent).length,
    done = (async () => {
      await upTo(
        s.until(() => !left()),
        70,
      );
      await Promise.all(dark.values());
      if (s.w !== w) return;
      for (const a of out) a.remove();
      if (o.lamps === false || !L) return;
      await s.wait(1.6);
      if (s.w === w && !L.is('lamp.5')) await s.wait(L.wave('main', { from: you, gap: 0.45 }));
    })();
  s.bg(done);
  return { left, done };
}

// ---------- at the windows
/** which house, which floor, which of the three windows, and who stands there: how tall, how wide, what they do with their hands. `small`: a child in front of them, who should be in bed */
const WINDOWS: [house: number, floor: 0 | 1, k: -1 | 0 | 1, h: number, build: number, pose: 'folded' | 'curtain' | 'hands', small: number][] = [
  [1, 0, 0, 0.86, 1, 'hands', 0.47],
  [3, 1, 1, 0.92, 1.06, 'folded', 0],
  [7, 1, 0, 0.88, 0.94, 'curtain', 0],
  [8, 1, 1, 0.9, 1.2, 'folded', 0],
];
/** a warm room without much in it */
const room = () =>
  paint('late room', 128, 180, (g, W, H) => {
    const a = g.createLinearGradient(0, 0, 0, H);
    a.addColorStop(0, '#d9a45c');
    a.addColorStop(0.55, '#c08a48');
    a.addColorStop(1, '#8a5a30');
    g.fillStyle = a;
    g.fillRect(0, 0, W, H);
    /* the lamp is behind them, on the left */
    const l = g.createRadialGradient(W * 0.24, H * 0.42, 2, W * 0.24, H * 0.42, W * 0.7);
    l.addColorStop(0, 'rgba(255,236,190,.9)');
    l.addColorStop(1, 'rgba(255,220,160,0)');
    g.fillStyle = l;
    g.fillRect(0, 0, W, H);
    for (const s of [0, 1]) {
      const c = g.createLinearGradient(s ? W : 0, 0, s ? W - 24 : 24, 0);
      c.addColorStop(0, 'rgba(92,52,30,.95)');
      c.addColorStop(0.5, 'rgba(150,96,56,.85)');
      c.addColorStop(1, 'rgba(110,66,38,.9)');
      g.fillStyle = c;
      g.beginPath();
      const x = (q: number) => (s ? W - q : q);
      g.moveTo(x(0), 0);
      g.lineTo(x(25), 0);
      g.quadraticCurveTo(x(23), H * 0.5, x(14), H);
      g.lineTo(x(0), H);
      g.fill();
    }
  });
/** somebody against the light */
const shape = (h: number, build: number, pose: string, small: number) =>
  paint(`late ${h} ${build} ${pose} ${small}`, 128, 180, (g, W, H) => {
    g.clearRect(0, 0, W, H);
    g.fillStyle = g.strokeStyle = '#21150e';
    g.lineCap = g.lineJoin = 'round';
    const one = (cx: number, top: number, u: number, b: number, arms: string) => {
      /* u: a head's height in pixels */
      g.beginPath();
      g.ellipse(cx, top + u * 0.5, u * 0.38, u * 0.5, 0, 0, 7);
      g.fill();
      g.fillRect(cx - u * 0.16, top + u * 0.85, u * 0.32, u * 0.4);
      g.beginPath();
      g.moveTo(cx - u * 0.2, top + u * 1.1);
      g.quadraticCurveTo(cx - u * 0.98 * b, top + u * 1.22, cx - u * 0.94 * b, top + u * 1.9);
      g.lineTo(cx - u * 0.74 * b, top + u * 3.2);
      g.lineTo(cx - u * 0.82 * b, H + 4);
      g.lineTo(cx + u * 0.82 * b, H + 4);
      g.lineTo(cx + u * 0.74 * b, top + u * 3.2);
      g.lineTo(cx + u * 0.94 * b, top + u * 1.9);
      g.quadraticCurveTo(cx + u * 0.98 * b, top + u * 1.22, cx + u * 0.2, top + u * 1.1);
      g.fill();
      g.lineWidth = u * 0.4;
      g.beginPath();
      if (arms === 'folded') {
        for (const e of [1, -1]) {
          g.moveTo(cx + e * u * 0.86 * b, top + u * 1.6);
          g.lineTo(cx + e * u * 1.02 * b, top + u * 2.45);
          g.lineTo(cx - e * u * 0.3, top + u * 2.4);
        }
      } else if (arms === 'curtain') {
        g.moveTo(cx + u * 0.8 * b, top + u * 1.55);
        g.lineTo(cx + u * 1.35 * b, top + u * 2.2);
        g.lineTo(W - 17, top + u * 1.35);
        g.moveTo(cx - u * 0.86 * b, top + u * 1.6);
        g.lineTo(cx - u * 0.96 * b, top + u * 3.4);
      } else
        for (const e of [1, -1]) {
          g.moveTo(cx + e * u * 0.86 * b, top + u * 1.6);
          g.lineTo(cx + e * u * 0.92 * b, top + u * 2.5);
          g.lineTo(cx + e * u * 0.44, top + u * 3.1);
        }
      g.stroke();
    };
    one(W * 0.52, H * (1 - h), H * 0.165, build, pose);
    if (small) one(W * 0.51, H * (1 - small), H * 0.15, 0.78, 'hands');
  });
export interface AtWindows {
  /** the points to look at */
  at: V3[];
  off(): void;
}
/**
 * Behind a lit window of every house with a child in it stands somebody and looks at the road. When you are near and look up, they step back.
 * `houses`: only these (numbers into HOUSES).
 */
export function atWindows(s: Dir, o: { houses?: number[] } = {}): AtWindows {
  const w = s.w,
    g = new THREE.Group(),
    b = new Builder(),
    all: { m: THREE.MeshBasicMaterial; at: V3; k: number; back: number }[] = [];
  for (const [i, fl, k, h, build, pose, small] of WINDOWS) {
    const q = w.obj.houses?.[i];
    if (!q || (o.houses && !o.houses.includes(i))) continue;
    /* the front windows stand where kit/ext.ts puts them */
    const W = i % 4 === 1 ? 10 : 9,
      cx = HOUSES[i],
      z = q.step.z - 3.6,
      at = V(cx + k * (W / 2 - 1.35), 0.55 + 2.7 * fl + 1.55, z + 0.022);
    b.use(glow('#ffffff', 1.35, { map: room() })).pic(at.x, at.y, at.z, 1, 1.4);
    const m = new THREE.MeshBasicMaterial({ map: shape(h, build, pose, small), transparent: true, depthWrite: false, opacity: 1 }),
      p = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.4), m);
    p.position.set(at.x, at.y, at.z + 0.003);
    g.add(p);
    w.light(at.x, at.y, z + 0.73, '#ffb566', 6, 5, { pri: 0.7 });
    all.push({ m, at, k: 1, back: 0 });
  }
  if (all.length) g.add(b.build(new THREE.Group()));
  w.scene.add(g);
  const off = s.hook((dt) => {
    if (s.w !== w) return stop();
    const P = E.player,
      e = E.cam.position;
    for (const q of all) {
      const d = Math.hypot(q.at.x - e.x, q.at.z - e.z),
        /* does one look at them? */
        see =
          P.a && !E.cine
            ? V(q.at.x - e.x, q.at.y - e.y, q.at.z - e.z)
                .normalize()
                .dot(E.cam.getWorldDirection(V())) > 0.93
            : false;
      if (d < 17 && see) {
        if (q.back <= 0 && q.k > 0.9) A.sfx('curtain', { v: 0.12, p: q.at });
        q.back = 9;
      } else if (d > 21) q.back -= dt;
      q.k = damp(q.k, q.back > 0 ? 0 : 1, q.back > 0 ? 3.4 : 0.8, dt);
      q.m.opacity = q.k;
    }
  });
  const stop = () => {
    off();
    g.removeFromParent();
    for (const q of all) q.m.dispose();
  };
  return { at: all.map((q) => q.at), off: stop };
}
