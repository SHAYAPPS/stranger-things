// What the people of folk-a have in common: a line for each day, a talk in which things happen, things to wear, and things that change hands.
import * as THREE from 'three';
import type { Dir } from '../../story/director';
import type { Actor } from '../../actors/actor';
import type { BoneName } from '../../actors/character';
import { Builder } from '../../gfx/builder';
import { E } from '../../core/engine';
import { V, wrapA } from '../../core/util';
import { thing } from '../../story/kit';
import type { Ctx, Day } from '../folk';
import { converse, pick, type Line, type Talk } from '../talk';
import { FINDS, show } from '../finds';
import { flag, keep, setFlag } from '../state';
// ---------- lines
const WALKS: Record<Day, string> = { mon: 'june', tue: 'ada', wed: 'june', fri: 'wren', sat: 'toby', satdusk: 'ada', week: 'june' };
/** who is walking up. A street is often filled before anybody has the controls: then it is whoever that day belongs to */
export const asker = (c: Pick<Ctx, 'day' | 'me'>) => c.me || WALKS[c.day];
type Text = string | string[];
/** what somebody says who has no story: one text for each day, or one for each of the people who may walk up ('any': the rest). A list is said one after the other */
export type Lines = Partial<Record<Day, Text | Partial<Record<string, Text>>>>;
export const line = (l: Lines, c: Pick<Ctx, 'day' | 'me'>): Text | undefined => {
  const d = l[c.day];
  return typeof d === 'string' || Array.isArray(d) ? d : (d?.[asker(c)] ?? d?.any);
};
export const says = (l: Lines) => (c: Ctx) => {
  const t = line(l, c);
  return t ? { talks: [] as Talk[], after: t } : null;
};
/** a talk that is had only once, also when the street is filled again later that day: `talks: once(c, 'wally.mon', async (t) => ...)`. The flag remembers it */
export const once = (c: Ctx, name: string, f: (t: Telling) => Promise<void>, also: string[] = []): Talk[] =>
  flag(name)
    ? []
    : [
        scene(
          c,
          async (t) => {
            await f(t);
            if (!flag(name)) setFlag(name);
          },
          also,
        ),
      ];
/** Tuesday, at the shore: what somebody saw at half past five. Afterwards `flag('saw.<id>')` is set, for the pins on the Chief's map */
export const saw = (c: Ctx, ...l: Hole[]) => once(c, 'saw.' + c.a.id, (t) => t.say(...l));
// ---------- a talk in which things happen
type How = Omit<NonNullable<Line[2]>, 'to'> & { to?: string };
export type Hole = [who: string, text: string, how?: How] | false | null | undefined | 0 | '';
export interface Telling {
  /** some lines, with the camera going from one to the other as in `converse`. What is false is left out, and so is whoever is not here */
  say(...l: Hole[]): Promise<void>;
  /** a choice. The answers are what the player says, so nobody repeats them */
  ask(opts: string[], ask?: string): Promise<number>;
  /** `id` if they are here, otherwise 'me': for something somebody has to say */
  or(id: string): string;
  here(id: string): Actor | undefined;
  /** nobody says anything: the camera stays on somebody's face */
  hold(id: string, secs: number, how?: { e?: Parameters<Actor['expr']>[0]; d?: number; push?: number }): Promise<void>;
  /** look at a thing. `yaw`: the side it is seen from, 0 = from +z. The next line keeps this picture when `on`; a number: the next so many */
  see(p: THREE.Vector3, yaw?: number, o?: { d?: number; h?: number; fov?: number; push?: number; on?: boolean | number; dof?: number }): void;
}
/** `talks: [scene(c, async (t) => { await t.say([...]); ... }, ['toby'])]`. Those named at the end come along, and stand next to the player for as long as it lasts */
export const scene =
  ({ s, a }: Pick<Ctx, 's' | 'a'>, f: (t: Telling) => Promise<void>, also: string[] = []): Talk =>
  async () => {
    const m = E.player.a!,
      here = (id: string) => {
        const o = id === 'me' ? m : (s.get(id) as Actor | undefined);
        return o?.an && o.root.visible && o.root.parent ? o : undefined;
      },
      came = new Map<Actor, Actor['lookTgt']>();
    let k = 0,
      last = '',
      since = 0,
      keepShot = 0;
    for (const [i, id] of also.entries()) {
      const o = here(id);
      if (!o || o === m || o === a) continue;
      came.set(o, o.lookTgt);
      beside(s, m, a, o, i);
      o.lookAt(a);
    }
    const shot = (w: Actor, to: Actor, n: number) => {
      if (!k && n > 2) s.two(a, m, { side: 1, d: 1.9, dur: 16, fov: 36 });
      else if (k % 3 === 2 || w === to) s.close(w, { ang: w === m ? -0.4 : 0.4, d: 1.05, dur: 16, push: 0.12 });
      else s.over(to, w, { dur: 16, d: 0.75 });
      k++;
    };
    const t: Telling = {
      here,
      or: (id) => (here(id) && here(id) !== m ? id : 'me'),
      async say(...l) {
        for (const q of l) {
          if (!q) continue;
          const [id, text, how] = q,
            w = here(id);
          if (!w && !how?.radio) continue;
          const to = (how?.to && here(how.to)) || (w === a ? m : a);
          if (w && !keepShot && (w.id !== last || since >= 2)) {
            shot(w, to, l.length);
            since = 0;
          }
          if (w) last = w.id;
          since++;
          keepShot = Math.max(0, keepShot - 1);
          await s.say(w ? w.id : id, text, { ...how, to });
        }
      },
      async ask(opts, ask) {
        s.close(m, { ang: -0.4, d: 1.2, dur: 60, push: 0.06 });
        k = Math.max(k, 1);
        last = '';
        return pick(s, opts, { ask });
      },
      async hold(id, secs, how = {}) {
        const w = here(id);
        if (!w) return;
        if (how.e) w.expr(how.e);
        s.close(w, { ang: w === m ? -0.4 : 0.4, d: how.d ?? 1.05, dur: secs + 5, push: how.push ?? 0.14 });
        k = Math.max(k, 1);
        last = '';
        await s.wait(secs);
      },
      see(p, yaw = 0, o = {}) {
        const d = o.d ?? 0.7,
          from = V(p.x + Math.sin(yaw) * d, p.y + (o.h ?? 0.45), p.z + Math.cos(yaw) * d);
        s.bg(s.shot({ from, to: from.clone().lerp(p, o.push ?? 0.1), look: p, fov: o.fov ?? 34, dur: 9, dof: o.dof ?? 1, range: 0.5, glow: 0.45 }));
        k = Math.max(k, 1);
        last = '';
        keepShot = +(o.on || 0);
      },
    };
    try {
      await f(t);
    } finally {
      for (const [o, was] of came) o.lookAt(was);
    }
  };
/** next to the player, a step to one side, on whichever side there is room */
function beside(s: Dir, m: Actor, a: Actor, o: Actor, i: number) {
  const f = V(a.pos.x - m.pos.x, 0, a.pos.z - m.pos.z).normalize(),
    at = (q: number) => {
      const p = V(m.pos.x + f.z * 0.72 * q - f.x * 0.12, m.pos.y, m.pos.z - f.x * 0.72 * q - f.z * 0.12),
        r = p.clone();
      s.w.phys.resolve(r, o.r, 1.2);
      return { r, bad: r.distanceTo(p) + ((s.w.actors as Actor[]).some((x) => x !== o && x !== m && x.pos.distanceTo(r) < 0.55) ? 1 : 0) };
    },
    x = at(i % 2 ? -1 : 1),
    y = at(i % 2 ? 1 : -1),
    p = (y.bad < x.bad - 0.05 ? y : x).r;
  o.finish();
  o.put(p.x, s.w.phys.ground(p.x, p.z, m.pos.y + 0.3), p.z, Math.atan2(a.pos.x - p.x, a.pos.z - p.z));
}
/** somebody gives you something for the shoebox */
export async function gain(s: Dir, id: string) {
  await show(s, FINDS.get(id)!, keep(id));
}
/** once the talk is over and you have walked `r` metres away from somebody, those who came with you say this to each other */
export function walkingOff(s: Dir, a: Actor, r: number, ...l: [who: string, text: string, how?: NonNullable<Line[2]>][]) {
  const w = s.w,
    off = s.hook(() => {
      if (s.w !== w) return off();
      if (E.cine || E.player.pos.distanceTo(a.pos) < r) return;
      off();
      s.bg(
        (async () => {
          for (const [id, text, how] of l) {
            const who = id === 'me' ? E.player.a!.id : id;
            if (s.get(who)) await s.say(who, text, how);
          }
        })(),
      );
    });
}
// ---------- things to wear
const seen = new WeakMap<Dir, [THREE.Object3D, Actor, number][]>();
/**
 * Something small somebody always has on them: a pencil behind the ear, a ring of keys. It is drawn in metres from between their feet, as if they stood
 * there with their arms down, and goes where that bone goes. Nobody sees it from across the street, so there it is not drawn (`far` metres).
 */
export function wear(s: Dir, a: Actor, bone: BoneName, name: string, draw: (b: Builder) => void, far = 13) {
  const on = a.B.bones[bone];
  for (const c of [...on.children]) if (c.name === 'wear ' + name) c.removeFromParent();
  const b = new Builder();
  draw(b);
  const g = b.build();
  g.name = 'wear ' + name;
  g.position.copy(a.B.J[bone]).multiplyScalar(-1);
  on.add(g);
  let l = seen.get(s);
  if (!l) {
    seen.set(s, (l = []));
    const all = l;
    let t = 0;
    s.hook((dt) => {
      if ((t -= dt) > 0) return;
      t = 0.25;
      for (const [o, who, d] of all) o.visible = who.pos.distanceTo(E.cam.position) * (E.cam.fov / 50) < d;
    });
  }
  l.push([g, a, far]);
  return g;
}
/** where things go on a head: the middle of it, half its height, and the ears, in the metres of `wear` */
export const headOf = (a: Actor) => {
  const J = a.B.J.head,
    [ex, ey, ez] = a.B.dim.ear;
  return { hh: a.B.hh, ear: { x: J.x + ex, y: J.y + ey, z: J.z + ez }, y: J.y + ey };
};
/** something small held up in one hand */
export function hold(
  a: Actor,
  hand: 'L' | 'R',
  draw: (b: Builder) => void,
  o: { x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number } = {},
) {
  a.drop(hand);
  const b = new Builder();
  draw(b);
  const g = b.build(),
    H = a.look.h;
  g.position.set(o.x ?? 0, -0.052 * H + (o.y ?? 0), 0.012 * H + (o.z ?? 0.02));
  g.rotation.set(o.rx ?? 1.2, o.ry ?? 0, o.rz ?? 0);
  a.B.bones[hand === 'R' ? 'haR' : 'haL'].add(g);
  a.held[hand] = g;
  return g;
}
// ---------- things that change hands
export interface Load {
  o: THREE.Object3D;
  who: Actor;
  /** somebody else takes it in both hands */
  to(a: Actor): void;
  /** it is set down here, and stays */
  put(p: THREE.Vector3 | number[], yaw?: number): void;
  /** it is gone: eaten, pocketed, put behind the counter */
  off(): void;
}
const loads = new WeakMap<Dir, Map<string, Load>>();
/** what is being carried in this scene, by name: 'pie', 'box'... */
export const carrying = (s: Dir, name: string) => loads.get(s)?.get(name);
/** both hands in front and something level on them. It goes where they go until it is handed on, set down or gone */
export function carry(s: Dir, a: Actor, name: string, o: THREE.Object3D | ((b: Builder) => void), how: { y?: number; z?: number } = {}): Load {
  const obj = typeof o === 'function' ? thing(s.w, [0, -99, 0], o) : o,
    L = V(),
    R = V(),
    q = new THREE.Quaternion(),
    up = V(0, 1, 0);
  let on = true;
  const place = () => {
    const w = load.who,
      c = w.B.bones.chest;
    if (obj.parent !== c) c.add(obj);
    w.B.bones.haL.getWorldPosition(L);
    w.B.bones.haR.getWorldPosition(R);
    L.add(R).multiplyScalar(0.5);
    L.x += Math.sin(w.yaw) * (how.z ?? 0.06);
    L.z += Math.cos(w.yaw) * (how.z ?? 0.06);
    L.y += how.y ?? 0;
    obj.position.copy(c.worldToLocal(L));
    obj.quaternion.copy(c.getWorldQuaternion(q).invert()).multiply(q.setFromAxisAngle(up, w.yaw));
  };
  const unhook = s.hook(() => on && place());
  const free = () => {
    if (load.who.an.carry === 'loop') load.who.an.carry = '';
  };
  const end = () => {
    if (!on) return false;
    on = false;
    unhook();
    free();
    if (carrying(s, name) === load) loads.get(s)!.delete(name);
    return true;
  };
  const load: Load = {
    o: obj,
    who: a,
    to(b) {
      if (!on) return;
      free();
      load.who = b;
      b.an.carry = 'loop';
      place();
    },
    put(p, yaw = 0) {
      if (!end()) return;
      s.w.scene.add(obj);
      Array.isArray(p) ? obj.position.set(p[0], p[1], p[2]) : obj.position.copy(p);
      obj.quaternion.identity();
      obj.rotation.y = yaw;
    },
    off() {
      end();
      obj.removeFromParent();
    },
  };
  let m = loads.get(s);
  if (!m) loads.set(s, (m = new Map()));
  m.get(name)?.off();
  m.set(name, load);
  load.to(a);
  return load;
}
/**
 * Something you can do with somebody instead of only talking: hand them the pie, ask for a burner. While it is possible (`on`), the ordinary
 * prompt steps back, so there is never more than one on a person. It goes away once it has been done, unless `again`.
 */
export function offer(
  s: Dir,
  a: Actor,
  label: string,
  talk: Talk,
  o: { on?: () => unknown; r?: number; again?: boolean; id?: string; then?: () => void } = {},
) {
  const id = o.id || `offer ${a.id} ${label}`,
    ask = () => s.w.inter.find((x) => x.id === 'talk ' + a.id);
  let busy = false,
    took = false;
  const it = s.w.use(
    id,
    a.pos,
    label,
    () => {
      if (busy || s.dead) return;
      busy = true;
      it.on = false;
      s.bg(
        (async () => {
          try {
            await converse(s, a, talk);
            o.then?.();
          } finally {
            busy = false;
            if (!o.again) off();
          }
        })(),
      );
    },
    { obj: a.B.bones.chest as any, r: o.r ?? 2 },
  );
  const step = () => {
    const can = !busy && !!a.root.parent && (!o.on || !!o.on()),
      t = ask();
    it.on = can;
    if (can) {
      if (t) t.on = false;
      took = true;
    } else if (took && !busy) {
      if (t) t.on = true;
      took = false;
    }
  };
  const unhook = s.hook(step),
    off = () => {
      unhook();
      s.w.unuse(id);
      const t = took && ask();
      if (t) t.on = true;
      took = false;
    };
  step();
  return off;
}
/** is the player close to somebody and turned towards them? */
export const facing = (p: THREE.Vector3, r: number, wide = 0.9) => {
  const P = E.player,
    dx = p.x - P.pos.x,
    dz = p.z - P.pos.z;
  return Math.hypot(dx, dz) < r && Math.abs(wrapA(Math.atan2(dx, dz) - P.cy)) < wide;
};
