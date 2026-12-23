import * as THREE from 'three';
import { E } from '../core/engine';
import { World, LightDef } from '../core/world';
import { Actor, Bike } from '../actors/actor';
import { boxOf, lineTime, type Dir, type See, type Talk } from './director';
import type { Hints } from './help';
import { pick } from '../play/talk';
import { rideWith } from '../play/bike';
import { clamp, damp, dampA, PI, wrapA, V } from '../core/util';
import { halo } from '../gfx/fx';
type At = string | number[] | THREE.Vector3;
/** seat somebody on a chair mark */
export const sit = (s: Dir, a: Actor, at: At, yaw?: number) => {
  const p = s.pt(at);
  a.put(p.x, p.y, p.z, yaw ?? s.yawOf(at));
  a.an.mode = 'sit';
  return a;
};
export const stand = (a: Actor) => {
  a.an.mode = 'loco';
  a.an.hipDrop = 0;
  return a;
};
/** walk behind somebody, a little to one side */
export const tag = (a: Actor, b: { root: THREE.Object3D }, d = 1.5, off = 0.5) => {
  a.follow = { a: b, d, off };
  return a;
};
/** a light at an absolute place, with a glow you can see */
export function lampAt(
  w: World,
  p: THREE.Vector3 | number[],
  c = '#ffb060',
  i = 20,
  r = 9,
  size = 1,
  pri = 1.4,
): LightDef & { h: THREE.Sprite; to: (q: THREE.Vector3) => void } {
  const q = Array.isArray(p) ? V(p[0], p[1], p[2]) : p.clone();
  const h = halo(c, size, 0.9) as any;
  h.position.copy(q);
  if (size > 0) w.scene.add(h);
  const l = w.light(q.x, q.y, q.z, c, i, r, { pri, halo: size > 0 ? h : undefined }) as any;
  l.h = h;
  l.to = (n: THREE.Vector3) => {
    l.p.copy(n);
    h.position.copy(n);
  };
  return l;
}
/** a friend on another bike who keeps up without ever quite overtaking. The answer ends it. (`rideWith` in src/play/bike.ts) */
export const rideAlong = rideWith;
/** roll a bike and rider in a straight line during a cutscene */
export function rideOff(s: Dir, b: Bike, v = 3.4, turn = 0) {
  b.v = 0.4;
  return s.hook((dt) => {
    b.v = damp(b.v, v, 1.4, dt);
    b.yaw += turn * dt;
    const p = b.g.position;
    p.x += Math.sin(b.yaw) * b.v * dt;
    p.z += Math.cos(b.yaw) * b.v * dt;
    p.y = damp(p.y, s.w.phys.ground(p.x, p.z, p.y + 0.3), 12, dt);
    b.sync(dt);
  });
}
/** fire a callback once when the player gets near (or past) somewhere */
export function when(s: Dir, f: () => boolean, cb: () => void) {
  const off = s.hook(() => {
    if (!E.cine && f()) {
      off();
      cb();
    }
  });
  return off;
}
export const near = (p: THREE.Vector3, r: number) => () => Math.hypot(E.player.pos.x - p.x, E.player.pos.z - p.z) < r;
const eye = new THREE.Vector3(),
  way = new THREE.Vector3();
/** is this in the middle of what the player sees? `deg`: how far from the middle it may be. `when(s, sees(moon), () => s.bark('toby', 'It has a *ring*.'))` */
export const sees =
  (p: THREE.Vector3 | (() => THREE.Vector3), deg = 13) =>
  () => {
    const q = typeof p === 'function' ? p() : p;
    return way.copy(q).sub(E.cam.position).angleTo(E.cam.getWorldDirection(eye)) < (deg * PI) / 180;
  };
/**
 * "Look." The feet stay where they are, the eyes are free, and it goes on when the player has found it. Whoever does not look has the view turned there after
 * `max` seconds. `walk`: the feet are free as well. The answer says whether they found it themselves
 */
export async function lookFor(
  s: Dir,
  at: At | (() => THREE.Vector3),
  o: { goal?: string; max?: number; deg?: number; walk?: boolean } = {},
): Promise<boolean> {
  const P = E.player,
    fz = P.frozen,
    lo = P.lookOnly,
    max = o.max ?? 4,
    q = typeof at === 'function' ? null : s.pt(at).clone(),
    f = typeof at === 'function' ? at : () => q!,
    there = sees(f, o.deg);
  let t = 0,
    on = 0;
  if (o.goal) s.goal(o.goal);
  if (!o.walk) P.frozen = P.lookOnly = true;
  const off = s.hook((dt) => {
    if (E.cine) return;
    t += dt;
    on = there() ? on + dt : 0;
    if (t < max) return;
    const p = f(),
      e = P.pos,
      l = Math.hypot(p.x - e.x, p.z - e.z);
    P.cy = dampA(P.cy, Math.atan2(p.x - e.x, p.z - e.z), 3, dt);
    P.cp = damp(P.cp, clamp(Math.atan2(e.y + 1.3 - p.y, l), -0.6, 0.6), 3, dt);
  });
  try {
    await s.until(() => on > 0.35 || t > max + 2);
  } finally {
    off();
    P.frozen = fz;
    P.lookOnly = lo;
  }
  return t < max;
}
/**
 * Say things in order, in the background, while the player is moving. It waits for papers and panels, and a line that somebody talked over is said again.
 * There is one conversation at a time: a second one begins when the first is over, or after twenty seconds, and then the first one is broken off
 * (`s.hush()` breaks it off at once, for when something has happened). `spare`: nobody will miss it. It waits for as long as others are talking,
 * and stops as soon as somebody has something better to say: it only fills the time if there is any.
 * A cut ends it after the line that is on. `await chat(...)` and `await s.talkDone()` wait for the end of it, `s.talkLeft` is how long that takes, `.stop()` breaks it off
 */
export function chat(s: Dir, ls: [string, string, any?][], gap = 0.7, spare = false): Talk {
  let i = 0,
    t0 = 0,
    over = false,
    done = () => {};
  /* a scene that ends ends this as well: whoever waits for it hears of that */
  const end = s.p<void>((r) => void (done = r));
  const long = ([who, t, o]: [string, string, any?]) => lineTime(t, { dur: o?.dur, pace: (VOICE[who] as any)?.pace }),
    need = (l: [string, string, any?]) => long(l) + (l[2]?.after ?? 0.16) + gap,
    c: Talk = {
      /* somebody who has been stopped still finishes the sentence */
      left: () =>
        over && !t0
          ? 0
          : (over ? [] : ls.slice(i + 1)).reduce((n, l) => n + need(l), i < ls.length ? Math.max(0, need(ls[i]) - (t0 ? s.t - t0 : 0)) : 0),
      stop: () => (over = true),
      then: (f, g) => end.then(f, g),
      spare,
    };
  const before = [...s.chats];
  for (const b of before) if (b.spare) b.stop();
  s.chats.add(c);
  s.bg(
    (async () => {
      try {
        if (before.length && !s.fast) {
          const t = s.t;
          await s.until(() => over || (!spare && s.t - t > 20) || !before.some((b) => s.chats.has(b)));
          for (const b of before) if (s.chats.has(b)) b.stop();
        }
        for (; i < ls.length && !over; i++) {
          const [who, t, o] = ls[i];
          for (let k = 0; k < 2; k++) {
            await s.until(() => !E.cine && !ui.docOpen);
            if (over) break;
            const cuts = s.cuts;
            let on = -1;
            await s.say(who, t, {
              ...o,
              start: () => {
                on = t0 = s.t;
                o?.start?.();
              },
            });
            if (s.fast || s.skipping || cuts !== s.cuts || (on >= 0 && s.t - on > long(ls[i]) * 0.66)) break;
            /* somebody talked over it. Once more, when they have finished */
            await s.until(() => !ui.speaking);
          }
          await s.wait(gap);
          t0 = 0;
        }
        /* for the tests: what nobody ever got to hear */
        if (i < ls.length && !spare)
          (globalThis as any).__lost?.push({ at: s.label, t: +s.t.toFixed(1), n: ls.length - i, id: ls[i][0], text: ls[i][1] });
      } finally {
        over = true;
        t0 = 0;
        s.chats.delete(c);
        done();
      }
    })(),
  );
  return c;
}
/** ease a number over time without blocking */
export function glide(s: Dir, d: number, f: (k: number) => void) {
  let t = 0;
  return s.p<void>((res) =>
    s.hook((dt) => {
      t += dt;
      const k = s.skipping || s.fast ? 1 : clamp(t / d);
      f(k * k * (3 - 2 * k));
      if (k >= 1) res();
    }),
  );
}
export const yawTo = (a: THREE.Vector3, b: THREE.Vector3) => Math.atan2(b.x - a.x, b.z - a.z);
/** one thing out of several in a free afternoon */
export interface Chore {
  /** how it stands on the slip of paper: 'A bulb, sixty watts' */
  name: string;
  /** where it begins, and what the key does there. Without `at` it begins some other way (somebody talks to you), and calls `s.errand(id, ...)` itself */
  at?: At;
  label?: string;
  r?: number;
  h?: number;
  f?: () => Promise<void> | void;
  /** how the world looks afterwards. Also called when it was done on an earlier evening */
  after?: () => void;
  /** nobody goes home without it */
  need?: boolean;
}
/**
 * A free afternoon: some things that have to be done, some that may be, in any order, and a way out that asks once. Every one of them is kept as soon as it is
 * done (`s.errand`). Whoever looks around is left alone: help comes four times slower, and the moth only knows what has to be done, and then the way home.
 * The automated player does what has to be done and leaves; with `&see=all` it does everything. Gives back the names of what has been done
 */
export async function afternoon(
  s: Dir,
  o: {
    goal: string;
    list: Record<string, Chore>;
    leave: {
      at: At;
      label: string;
      goal: string;
      r?: number;
      h?: number;
      ask?: string;
      yes?: string;
      no?: string;
      /** what somebody says who wants to go too early */ not?: [string, string, any?];
    };
    hints?: Hints;
  },
): Promise<string[]> {
  const ids = Object.keys(o.list),
    left = () => ids.filter((k) => !s.did(k)),
    need = () => left().filter((k) => o.list[k].need || (s.everything && o.list[k].f)),
    spot = (at: At, h = 1) => {
      const p = s.pt(at).clone();
      if (typeof at === 'string' || (Array.isArray(at) && at.length < 3)) p.y += h;
      return p;
    },
    was = s.help.easy;
  s.help.easy = true;
  /* what was done on another evening: the world as it was left */
  for (const k of ids) if (s.did(k)) await s.errand(k, () => {}, o.list[k].after);
  try {
    for (;;) {
      const must = need(),
        n = left().length;
      s.goal(must.length ? o.goal : o.leave.goal, ids.map((k) => ({ t: o.list[k].name, done: s.did(k) }))); // prettier-ignore
      if (o.hints) s.hints(...o.hints);
      const k = await s.p<string>((res) => {
        const w = s.w,
          at = new Map<string, THREE.Vector3>();
        for (const id of left()) {
          const c = o.list[id];
          if (!c.at || !c.f) continue;
          const p = spot(c.at, c.h);
          at.set(id, p);
          w.use('chore ' + id, p, c.label || c.name, () => res(id), { r: c.r ?? 1.7, must: must.includes(id) });
        }
        const out = spot(o.leave.at, o.leave.h);
        w.use('chore home', out, o.leave.label, () => res(''), { r: o.leave.r ?? 1.9, must: !must.length });
        /* the nearest one that is needed: that is where the moth flies */
        const want = { k: 'use' as const, p: out, r: 1.2, id: 'chore home' };
        s.want = want;
        const off = s.hook(() => {
          if (left().length !== n) return res('?');
          let d = 1e9;
          for (const id of must) {
            const p = at.get(id),
              l = p ? p.distanceTo(E.player.pos) - (want.id === 'chore ' + id ? 4 : 0) : 1e9;
            if (l < d) {
              d = l;
              want.p = p!;
              want.id = 'chore ' + id;
            }
          }
        });
        return () => {
          off();
          for (const id of at.keys()) w.unuse('chore ' + id);
          w.unuse('chore home');
          s.had(want);
        };
      });
      if (k === '?') continue;
      if (k) {
        await s.errand(k, o.list[k].f!, o.list[k].after);
        continue;
      }
      if (must.length) {
        if (o.leave.not) await s.say(o.leave.not[0], o.leave.not[1], o.leave.not[2] || {});
        else await s.wait(0.6);
        continue;
      }
      if (!n || !o.leave.ask || (await pick(s, [o.leave.yes || "Let's go", o.leave.no || 'Not yet'], { ask: o.leave.ask })) === 0) break;
    }
  } finally {
    s.help.easy = was;
  }
  return ids.filter((k) => s.did(k));
}
import { Builder } from '../gfx/builder';
import { parkedCar, CarKind } from '../kit/cars';
import { CAST, VOICE } from '../actors/cast';
const rc = new THREE.Raycaster();
/** the highest thing you can actually see at x,z */
export function top(w: World, x: number, z: number) {
  w.scene.updateMatrixWorld(true);
  rc.set(V(x, w.phys.height(x, z) + 1.2, z), V(0, -1, 0));
  rc.far = 3;
  rc.camera = E.cam;
  const h = rc
    .intersectObject(w.scene, true)
    .find((q) => (q.object as any).isMesh && !(q.object as any).isSkinnedMesh && q.object.visible && !(q.object as any).material?.transparent);
  return h ? h.point.y : w.phys.height(x, z);
}
/** something flat on the ground, drawn by hand: tyre tracks, wet footprints */
export function decal(
  w: World,
  p: number[],
  s: [number, number],
  yaw: number,
  draw: (g: CanvasRenderingContext2D, W: number, H: number) => void,
  o: { color?: string; op?: number; y?: number } = {},
) {
  const c = document.createElement('canvas'),
    k = Math.min(1024 / Math.max(s[0], s[1]), 420);
  c.width = Math.max(8, s[0] * k);
  c.height = Math.max(8, s[1] * k);
  draw(c.getContext('2d')!, c.width, c.height);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(s[0], s[1]).rotateX(-PI / 2),
    new THREE.MeshStandardMaterial({
      map: t,
      transparent: true,
      opacity: o.op ?? 0.8,
      roughness: 0.35,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    }),
  );
  m.position.set(p[0], (p.length > 2 ? p[1] : top(w, p[0], p[1])) + 0.012 + (o.y || 0), p.length > 2 ? p[2] : p[1]);
  m.rotation.y = yaw;
  m.receiveShadow = true;
  w.scene.add(m);
  return m;
}
/** park a car after the level has been built */
export function car(w: World, kind: CarKind, color: string, x: number, z: number, yaw: number, o: any = {}) {
  const b = new Builder(w.phys as any),
    y = w.phys.height(x, z);
  parkedCar(b, kind, color, x, y, z, yaw, o);
  return b.build(w.scene);
}
/** a second guard, a second anybody: same clothes, different face */
export const twin = (id: string, seed: number, o: any = {}) => ({ ...CAST[id], seed, ...o });
/** a look at something: a short, skippable shot and a line or two. Whoever was talking goes on afterwards */
export async function inspect(
  s: Dir,
  p: THREE.Vector3,
  ls: [string, string, any?][],
  o: { d?: number; h?: number; ang?: number; fov?: number; /** the thing itself: then the camera goes as near as it has to */ see?: See } = {},
) {
  const b = o.see && boxOf(o.see);
  if (b) p = b.getCenter(V());
  const a = E.player.pos,
    y = Math.atan2(a.x - p.x, a.z - p.z) + (o.ang ?? 0.35),
    z = b?.getSize(V()),
    d = o.d ?? (z ? clamp(Math.max(z.y, Math.max(z.x, z.z) * 0.6) / 0.27, 0.42, 3.4) : 0.9);
  await s.cut(
    async () => {
      s.shot({
        see: o.see,
        from: V(p.x + Math.sin(y) * d, p.y + (o.h ?? 0.55), p.z + Math.cos(y) * d),
        to: V(p.x + Math.sin(y - 0.12) * d * 0.86, p.y + (o.h ?? 0.55) * 0.9, p.z + Math.cos(y - 0.12) * d * 0.86),
        look: p,
        fov: o.fov ?? 34,
        dur: 9,
        dof: 0.9,
        range: 0.7,
      });
      for (const [i, t, q] of ls) await s.say(i, t, q || {});
      await s.wait(0.25);
    },
    { keep: true },
  );
}
/** a small object in the world */
export function thing(w: World, p: THREE.Vector3 | number[], f: (b: Builder) => void, yaw = 0) {
  const b = new Builder();
  f(b);
  const g = b.build(w.scene);
  const q = Array.isArray(p) ? V(p[0], p[1], p[2]) : p;
  g.position.copy(q);
  g.rotation.y = yaw;
  return g;
}
import { A } from '../core/audio';
import { ui } from '../ui/ui';
import type { Lamplighter } from '../actors/creatures';
/** a visible ring of sound running out along the ground */
export function wave(w: World, p: THREE.Vector3, col = '#ffd890', R = 11, d = 1.5, y = 0.12) {
  for (let i = 0; i < 2; i++) {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(0.93, 1, 64).rotateX(-PI / 2),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(col).multiplyScalar(2.2),
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    m.position.set(p.x, p.y + y, p.z);
    let t = -i * 0.16;
    w.scene.add(m);
    const f = (dt: number) => {
      t += dt;
      const k = clamp(t / d);
      m.scale.setScalar(0.3 + R * (1 - (1 - k) * (1 - k)));
      (m.material as any).opacity = t < 0 ? 0 : (1 - k) * 0.7;
      if (k >= 1) {
        m.removeFromParent();
        m.geometry.dispose();
        (m.material as any).dispose();
        w.ups = w.ups.filter((u) => u !== f);
      }
    };
    w.ups.push(f);
  }
}
/** a hand bell: staggers the Lamplighter if it is close, calls it if it is not */
export function bellTool(s: Dir, a: Actor, o: { R?: number; hint?: boolean } = {}) {
  a.hold('bell', 'R', 'bell');
  ui.hasBell = true;
  let cd = 0;
  if (o.hint !== false)
    ui.hint(
      [
        ['act', 'Ring the bell'],
        ['crouch', 'Keep low'],
        ['use', 'Hide'],
      ],
      11,
    );
  return s.hook((dt) => {
    cd = Math.max(0, cd - dt);
    if (E.cine || E.player.frozen || cd > 0 || E.player.hidden || !E.input.hit.has('act')) return;
    cd = 4.6;
    a.do('ring');
    A.sfx('handbell', { p: a.headPos(), v: 1, rev: 0.6 });
    wave(s.w, a.pos, '#ffd890', o.R ?? 10);
    E.shake = Math.max(E.shake, 0.15);
    const L = s.lamp;
    if (L && L.w === s.w && !L.ring(a.pos, o.R ?? 10, 3.9)) L.hear(a.pos, 1.8);
  });
}
/** the Stills only move when nobody is watching */
export function turners(s: Dir, gs: THREE.Object3D[], k = 0.9) {
  const f = new THREE.Vector3(),
    d = new THREE.Vector3();
  s.hook((dt) => {
    E.cam.getWorldDirection(f);
    for (const g of gs) {
      d.copy(g.position)
        .setY(g.position.y + 1.2)
        .sub(E.cam.position);
      const L = d.length();
      if (f.dot(d.normalize()) > 0.42 && L < 40) continue;
      const P = E.player.pos,
        y = Math.atan2(P.x - g.position.x, P.z - g.position.z);
      g.rotation.y = dampA(g.rotation.y, y, k, dt);
    }
  });
}
/** get into the nearest hiding place and stay there */
export async function hideNow(s: Dir, goal: string) {
  s.goal(goal);
  s.stealth = true;
  const P = E.player,
    h = () => [...s.w.hides].sort((a, b) => a.p.distanceToSquared(P.pos) - b.p.distanceToSquared(P.pos))[0];
  await s.until(() => !!P.hidden, {
    k: 'reach',
    p: () => h().p,
    r: 0.6,
    auto: () => {
      const q = h();
      if (q.p.distanceTo(P.pos) < 1.4) P.hide(q);
    },
  } as any);
}
/** its light leans past the windows while you hold your breath */
export async function searchlight(
  s: Dir,
  L: Lamplighter,
  from: THREE.Vector3,
  to: THREE.Vector3,
  look: THREE.Vector3,
  d = 7,
  danger: [number, number] = [0.25, 0.75],
) {
  L.show(true);
  L.target = null;
  L.state = 'script';
  L.put(from.x, from.z, Math.atan2(to.x - from.x, to.z - from.z), from.y);
  let k = 0,
    st = 0;
  A.tension = 0.5;
  await s.p<void>((res) =>
    s.hook((dt) => {
      k += dt / (s.fast ? d * 0.2 : d);
      L.pos.lerpVectors(from, to, clamp(k));
      L.speed = from.distanceTo(to) / d;
      const mid = k > danger[0] && k < danger[1];
      L.look.copy(mid ? look : to).setY(mid ? look.y : to.y + 1.5);
      L.openT = mid ? 1 : 0.4;
      L.hotT = mid ? 0.6 : 0.15;
      st -= dt;
      if (st < 0) {
        st = 1.15;
        A.sfx('lampstep', { p: L.pos, v: 1, ref: 5 });
        E.shake = Math.max(E.shake, 0.18);
      }
      A.tension = mid ? 0.95 : 0.45;
      if (mid && !E.player.hidden && !s.fast) {
        s.fail('lamp');
      }
      if (k >= 1) res();
    }),
  );
  A.tension = 0;
}
import { still } from '../levels/oldtown';
import { Moths } from '../gfx/fx';
/** a crowd: baked, but shifting from foot to foot so nobody mistakes them for Stills */
export function crowd(s: Dir, ps: [number, number, number, number, string?][]) {
  const gs = ps.map(([x, z, y, seed, g]) =>
    still(s.w, x, z, y, seed, 86, undefined, (a) => {
      a.an.mode = 'loco';
      a.expr(seed % 3 ? 'happy' : 'neutral');
      if (g) {
        a.do(g);
        a.an.gt = -0.45;
      }
    }),
  );
  s.w.obj.stills = [];
  s.w.ups.push((_d, t) =>
    gs.forEach((g, i) => {
      if (!g.visible) return;
      g.rotation.y = g.userData.yaw + 0.13 * Math.sin(t * 0.37 + i * 2.1) + 0.06 * Math.sin(t * 0.9 + i);
      g.rotation.z = 0.012 * Math.sin(t * 1.15 + i * 1.7);
    }),
  );
  return gs;
}
/** lights go out wherever f says they should: lamps, windows and paper lanterns */
export function blackout(s: Dir, f: (p: THREE.Vector3) => boolean, skip: string[] = ['cab', 'tower']) {
  const w = s.w,
    im = w.obj.lanterns as THREE.InstancedMesh | undefined,
    lp = (w.obj.lanternPos || []) as THREE.Vector3[],
    dead = new Set<number>(),
    dk = new THREE.Color('#0b0907');
  let n = 0;
  return s.hook((dt) => {
    n -= dt;
    for (const l of w.lights)
      if (l.on && l.tag && !skip.includes(l.tag) && f(l.p)) {
        l.on = false;
        if (n <= 0 && l.p.distanceTo(E.player.pos) < 24) {
          n = 0.09;
          A.sfx('pop', { p: l.p, v: 0.55 });
        }
      }
    if (im) {
      let ch = false;
      lp.forEach((p, i) => {
        if (!dead.has(i) && f(p)) {
          dead.add(i);
          im.setColorAt(i, dk);
          ch = true;
        }
      });
      if (ch) im.instanceColor!.needsUpdate = true;
    }
  });
}
/** a few moths round one light */
export function mothsAt(w: World, ps: THREE.Vector3[], n = 14, size = 0.05) {
  const m = new Moths(n * ps.length, { size, glow: 0.8, c: '#ffe8c0' } as any) as any;
  m.centres(ps, n);
  w.scene.add(m.mesh);
  return m;
}
/** a smell, drawn as drifting light along a path. only Moose can see it */
export function scent(w: World, path: THREE.Vector3[], col = '#ffc56a', n = 150) {
  const c = new THREE.CatmullRomCurve3(path),
    P = new Float32Array(n * 3),
    g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const x = cv.getContext('2d')!,
    gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,.9)');
  gr.addColorStop(0.35, 'rgba(255,255,255,.35)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr;
  x.fillRect(0, 0, 64, 64);
  const m = new THREE.PointsMaterial({
    map: new THREE.CanvasTexture(cv),
    color: new THREE.Color(col).multiplyScalar(1.6),
    size: 0.34,
    transparent: true,
    opacity: 0.6,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });
  const pts = new THREE.Points(g, m);
  pts.frustumCulled = false;
  w.scene.add(pts);
  const q = V(),
    o = {
      k: 1,
      pts,
      off: () => {
        o.k = 0;
      },
    };
  w.ups.push((dt, t) => {
    m.opacity = damp(m.opacity, 0.55 * o.k, 2.5, dt);
    pts.visible = m.opacity > 0.01;
    if (!pts.visible) return;
    for (let i = 0; i < n; i++) {
      const u = (i / n + t * 0.02) % 1;
      c.getPoint(u, q);
      P[i * 3] = q.x + 0.16 * Math.sin(i * 7.1 + t * 0.8);
      P[i * 3 + 1] = q.y + 0.16 + 0.12 * Math.sin(i * 3.3 + t * 1.1);
      P[i * 3 + 2] = q.z + 0.16 * Math.cos(i * 5.7 + t * 0.7);
    }
    g.attributes.position.needsUpdate = true;
  });
  return o;
}
import { ease, lerp, smooth } from '../core/util';
/** somebody who stopped lets go: a soft light, and then moths, going up */
export function letGo(s: Dir, g: any, o: { n?: number; to?: THREE.Vector3; delay?: number; quiet?: boolean; big?: number } = {}) {
  const w = s.w,
    actor = !!g.root,
    p = (actor ? g.root.position : g.position).clone() as THREE.Vector3,
    n = o.n ?? 26,
    R = (a: number, b: number) => a + Math.random() * (b - a),
    h = halo('#ffe8c0', 0.1, 0) as any;
  h.position.set(p.x, p.y + 1, p.z);
  w.scene.add(h);
  const m = new Moths(n, { size: 0.085, glow: 0.9, c: '#fff0d0' } as any) as any;
  m.mesh.visible = false;
  w.scene.add(m.mesh);
  const at = m.mesh.geometry.getAttribute('aC') as THREE.InstancedBufferAttribute,
    to = o.to || V(p.x + R(-3, 3), p.y + 16, p.z - 9),
    q = Array.from({ length: n }, () => ({
      p: V(p.x + R(-0.24, 0.24), p.y + R(0.15, 1.6), p.z + R(-0.2, 0.2)),
      v: R(1.1, 2.6),
      d: R(0, 1.5),
      a: R(0, 6.3),
    })),
    d = new THREE.Vector3();
  let t = -(o.delay || 0),
    gone = false;
  const f = (dt: number) => {
    t += dt;
    if (t < 0) return;
    const k = clamp(t / 0.55);
    h.material.opacity = t < 0.55 ? ease.io(k) : Math.max(0, 1 - (t - 0.55) / 1.7);
    h.scale.setScalar((o.big ?? 1) * lerp(0.5, 3.2, smooth(0, 1.4, t)));
    if (!gone && t > 0.45) {
      gone = true;
      if (actor) g.remove();
      else {
        g.visible = false;
        const c = g.userData.col;
        if (c) c.y1 = c.y0 - 9;
      }
      m.mesh.visible = true;
      if (!o.quiet) {
        A.sfx('moth', { p, v: 0.8 });
        A.sfx('chime', { p, v: 0.22, r: 0.8 + Math.random() * 0.7, rev: 1 });
      }
    }
    if (!gone) return;
    for (let i = 0; i < n; i++) {
      const c = q[i];
      if (t - 0.45 > c.d) {
        d.copy(to).sub(c.p);
        const L = d.length() || 1;
        c.p.addScaledVector(d, (c.v * dt) / L);
        c.p.y += 0.7 * dt;
        c.p.x += Math.sin(t * 1.9 + c.a) * 0.9 * dt;
        c.p.z += Math.cos(t * 1.6 + c.a) * 0.9 * dt;
      }
      at.setXYZ(i, c.p.x, c.p.y, c.p.z);
    }
    at.needsUpdate = true;
    if (t > 11) {
      h.removeFromParent();
      m.mesh.removeFromParent();
      m.mesh.geometry.dispose();
      w.ups = w.ups.filter((u) => u !== f);
    }
  };
  w.ups.push(f);
}
/** a cable or a rope between two moving points */
export function cable(
  s: Dir,
  a: () => THREE.Vector3,
  b: () => THREE.Vector3,
  o: { r?: number; sag?: number; c?: string; under?: (x: number, z: number) => number } = {},
) {
  const w = s.w,
    m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: o.c || '#8a8a84', roughness: 0.55, metalness: 0.5 }));
  m.castShadow = true;
  m.frustumCulled = false;
  w.scene.add(m);
  let n = 0;
  const off = s.hook((dt) => {
    n -= dt;
    if (n > 0) return;
    n = 0.03;
    const p = a().clone(),
      q = b().clone(),
      L = p.distanceTo(q),
      pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 8; i++) {
      const k = i / 8,
        v = p.clone().lerp(q, k);
      v.y -= Math.sin(k * PI) * Math.min(o.sag ?? 1.2, L * 0.07);
      if (o.under) v.y = Math.max(v.y, o.under(v.x, v.z) + 0.03);
      pts.push(v);
    }
    m.geometry.dispose();
    m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 26, o.r ?? 0.014, 5);
  });
  return {
    m,
    off: () => {
      off();
      m.removeFromParent();
    },
  };
}
/** one particular moth, close enough to have a face */
export function oneMoth(w: World, p: THREE.Vector3, size = 1) {
  const g = new THREE.Group(),
    c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d')!;
  const wing = (fx: boolean) => {
    x.clearRect(0, 0, 128, 128);
    const gr = x.createLinearGradient(0, 20, 128, 110);
    gr.addColorStop(0, '#fff8e6');
    gr.addColorStop(0.6, '#ecd9b4');
    gr.addColorStop(1, '#c8a878');
    x.fillStyle = gr;
    x.beginPath();
    x.moveTo(2, 58);
    x.bezierCurveTo(30, 6, 92, 0, 124, 16);
    x.bezierCurveTo(122, 48, 100, 66, 74, 70);
    x.bezierCurveTo(88, 86, 74, 118, 44, 120);
    x.bezierCurveTo(22, 112, 8, 84, 2, 58);
    x.fill();
    x.strokeStyle = 'rgba(150,112,66,.7)';
    x.lineWidth = 2.5;
    x.beginPath();
    x.moveTo(22, 40);
    x.quadraticCurveTo(70, 30, 104, 46);
    x.moveTo(16, 66);
    x.quadraticCurveTo(50, 78, 70, 100);
    x.stroke();
    for (const [a, b, r] of [
      [82, 34, 9],
      [48, 92, 7],
    ]) {
      x.fillStyle = '#7a5a34';
      x.beginPath();
      x.arc(a, b, r, 0, 7);
      x.fill();
      x.fillStyle = '#ffe2a0';
      x.beginPath();
      x.arc(a, b, r * 0.55, 0, 7);
      x.fill();
    }
    void fx;
  };
  wing(true);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const mt = new THREE.MeshStandardMaterial({
    map: t,
    transparent: true,
    alphaTest: 0.3,
    side: THREE.DoubleSide,
    roughness: 0.9,
    emissive: new THREE.Color('#ffe2b0'),
    emissiveMap: t,
    emissiveIntensity: 0.42,
  });
  const wg: THREE.Group[] = [];
  for (const s of [1, -1]) {
    const q = new THREE.Group(),
      geo = new THREE.PlaneGeometry(0.05, 0.05);
    geo.translate(0.025, 0, 0);
    geo.rotateX(-PI / 2);
    const m = new THREE.Mesh(geo, mt);
    m.scale.x = s;
    q.add(m);
    g.add(q);
    wg.push(q);
  }
  const bd = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.0042, 0.02, 4, 8).rotateX(PI / 2),
    new THREE.MeshStandardMaterial({ color: '#d8c09a', roughness: 1 }),
  );
  g.add(bd);
  for (const s of [1, -1]) {
    const an = new THREE.Mesh(new THREE.CylinderGeometry(0.0006, 0.0003, 0.014, 4), new THREE.MeshStandardMaterial({ color: '#8a6a44' }));
    an.position.set(s * 0.004, 0.004, -0.018);
    an.rotation.set(-1.1, 0, -s * 0.5);
    g.add(an);
  }
  const hl = halo('#ffe2b0', 0.24, 0.35) as any;
  g.add(hl);
  g.scale.setScalar(size);
  g.position.copy(p);
  w.scene.add(g);
  const st = {
    g,
    h: hl,
    fly: true,
    off: () => {
      g.removeFromParent();
      w.ups = w.ups.filter((u) => u !== f);
    },
    /** along these points */ go: (pts: THREE.Vector3[], dur: number) =>
      new Promise<void>((res) => {
        const c = new THREE.CatmullRomCurve3([g.position.clone(), ...pts]);
        let k = 0;
        st.fly = true;
        const m = (dt: number) => {
          k = Math.min(1, k + dt / dur);
          const e = ease.io(k),
            q = c.getPoint(e),
            n = c.getPoint(Math.min(1, e + 0.02)),
            wob = Math.sin(k * PI);
          q.y += 0.05 * Math.sin(st.t * 9) * wob;
          q.x += 0.05 * Math.sin(st.t * 6.1) * wob;
          g.position.copy(q);
          if (n.distanceTo(q) > 0.002) g.rotation.y = dampA(g.rotation.y, Math.atan2(q.x - n.x, q.z - n.z), 6, dt);
          if (k >= 1) {
            w.ups = w.ups.filter((u) => u !== m);
            res();
          }
        };
        w.ups.push(m);
      }),
    t: Math.random() * 9,
  };
  const f = (dt: number) => {
    st.t += dt;
    const a = st.fly ? 0.15 + Math.sin(st.t * 38) * 0.95 : 0.22 + 0.1 * Math.sin(st.t * 1.4);
    wg[0].rotation.z = a;
    wg[1].rotation.z = -a;
  };
  w.ups.push(f);
  return st;
}
