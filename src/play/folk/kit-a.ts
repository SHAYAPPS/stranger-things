// What the people of folk-a have in common: a line for each day, a talk in which things happen, things to wear, and things that change hands.
import * as THREE from 'three';
import type { Dir } from '../../story/director';
import type { Actor } from '../../actors/actor';
import type { BoneName } from '../../actors/character';
import { Builder } from '../../gfx/builder';
import { mat } from '../../gfx/materials';
import { A } from '../../core/audio';
import { E } from '../../core/engine';
import { V, clamp, lerp, wrapA } from '../../core/util';
import { missing } from '../../kit/signs';
import { thing } from '../../story/kit';
import { TOWN, type Ctx, type Day } from './who';
import { seat } from '../folk';
import { WORK } from '../../actors/work';
import { converse, pick, type Line, type Says, type Talk } from '../talk';
import { FINDS, show } from '../finds';
import { flag, has, keep, meet, setFlag } from '../state';
// ---------- lines
const WALKS: Record<Day, string> = { mon: 'june', tue: 'ada', wed: 'june', fri: 'wren', sat: 'toby', satdusk: 'ada', week: 'june' };
/** who is walking up. A street is often filled before anybody has the controls: then it is whoever that day belongs to */
export const asker = (c: Pick<Ctx, 'day' | 'me'>) => c.me || WALKS[c.day];
/**
 * A text, or a list. In a list a string is said when you press, the next one the next time; one that begins with "~" is the short form for whoever asks
 * again half a minute later; one that begins with "!" is said first, without being asked, when you come near; a list of [who, text] is a few words
 * back and forth, said on the spot.
 */
type Back = [who: string, text: string, how?: Omit<NonNullable<Line[2]>, 'to'>][];
type Some = string | (string | Back)[];
/** what somebody says on a day: the same to everybody, or something else to each of the people who may walk up ('any': the rest) */
export type Lines = Partial<Record<Day, Some | Partial<Record<string, Some>>>>;
export const line = (l: Lines, c: Pick<Ctx, 'day' | 'me'>): Some | undefined => {
  const d = l[c.day];
  return d === undefined || typeof d === 'string' || Array.isArray(d) ? (d as Some | undefined) : (d[asker(c)] ?? d.any);
};
/** the same, as the talking system wants it. 'toby?' in a few words back and forth: him if he is here, otherwise the player */
function say(some: Some | undefined, c: Ctx): Says | null {
  if (some === undefined) return null;
  const who = (id: string) => (id.endsWith('?') ? (c.s?.get(id.slice(0, -1))?.root.visible ? id.slice(0, -1) : 'me') : id),
    all = ([some].flat() as (string | Back)[]).map((x) => (typeof x === 'string' ? x : x.map(([id, ...l]) => [who(id), ...l] as Back[0]))),
    text = all.filter((x): x is string => typeof x === 'string'),
    hail = text.find((x) => x[0] === '!'),
    again = text.find((x) => x[0] === '~');
  return {
    /* up to three lines are said on the spot; four have a camera, and it is the one from this file */
    talks: all
      .filter((x): x is Back => typeof x !== 'string')
      .flatMap((x, i): Talk[] => (x.length < 4 ? [x] : once(c, ['said', c.a.id, c.day, asker(c), i].join('.'), (t) => t.say(...x)))),
    after: text.filter((x) => x !== hail && x !== again),
    ...(hail ? { hail: hail.slice(1) } : 0),
    ...(again ? { again: again.slice(1) } : 0),
  };
}
/** somebody with a line for the day and no story: `talk: says({ mon: '...' })` */
export const says = (l: Lines) => (c: Ctx) => say(line(l, c), c);
/** functions look alike from outside, and the talking system has to tell them apart: this one has a name */
const named = (name: string, f: () => Promise<void>): Talk => {
  f.toString = () => 'talk ' + name;
  return f;
};
/** a talk that is had only once, also when the street is filled again later that day: `once(c, 'wally.mon', async (t) => ...)`. The flag remembers it */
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
          name,
        ),
      ];
/** what somebody says on a day, and after it whatever else they have to tell (`recall`) */
export const plus = (l: Says | null, ...more: Talk[][]): Says | null => {
  const t = more.flat();
  return t.length ? { ...l, talks: [...(l?.talks || []), ...t] } : l;
};
/** Tuesday, at the shore: what somebody saw at half past five. Afterwards `flag('saw.<id>')` is set, for the pins on the Chief's map */
export const saw = (c: Ctx, ...l: Hole[]) => once(c, 'saw.' + c.a.id, (t) => t.say(...l));
/** Wednesday: a shopkeeper says where Toby goes, and he goes up there. Afterwards `flag('poster.<shop>')` is set */
export const poster = (c: Ctx, shop: string, ...l: Hole[]) =>
  once(c, 'poster.' + shop, async (t) => {
    await t.say(...l);
    await hang(c.s, shop, t);
  });
/**
 * The poster goes up inside a shop, where its owner wants it, and one looks at it for a moment; there is one in the window too from now on
 * (`w.obj.posters`). Where nobody can go in, the window is the place
 */
export async function hang(s: Dir, shop: string, t?: Telling) {
  const X = s.w.obj[shop]?.obj,
    P = s.w.obj.posters,
    glass = P?.ids.includes(shop) ? (P.at(shop) as { p: THREE.Vector3; yaw: number; put(): void }) : undefined,
    at = X?.posters?.inside ?? glass,
    p: THREE.Vector3 | undefined = X?.poster ? X.posterAt : at?.p;
  glass?.put();
  if (!p) return;
  if (X.poster) X.poster.visible = true;
  else if (at !== glass)
    s.w.obj['poster ' + shop] ??= thing(
      s.w,
      p,
      (b) => {
        b.use(mat(null, { map: missing(), rough: 0.9, key: 'missing' }));
        b.pic(0, 0, 0.004, 0.36, 0.48);
      },
      at.yaw,
    );
  A.sfx('paper', { v: 0.4 });
  const m = E.player.pos;
  t?.see(p, Math.atan2(m.x - p.x, m.z - p.z), { d: 0.95, h: 0.06, fov: 34, push: 0.06 });
  await s.wait(1.5);
}
/**
 * Everybody in town remembers one of the thirty-six (src/play/finds/thirtysix.ts), and says so once, to whoever brings what that person left: there
 * only while the player has it. Two lines and a face; the player holds the thing up
 */
export const recall = (c: Ctx, year: number, ...l: Hole[]): Talk[] =>
  !has('keep-' + year) || asker(c) === 'wren' || asker(c) === 'vic'
    ? []
    : once(c, 'recall.' + year, async (t) => {
        const f = FINDS.get('keep-' + year),
          m = E.player.a!;
        if (f?.model) hold(m, 'R', f.model, { rx: 0.4 });
        await t.hold(c.a.id, 1.5, { d: 1.05 });
        await t.say(...l);
        await t.hold(c.a.id, 0.9, { d: 1 });
        m.drop('R');
      });
/** the same for good, on any day: `remembers('wally', 1971, ['wally', '...'])`, after `neighbours` */
export function remembers(id: string, year: number, ...l: Hole[]) {
  const n = TOWN[id],
    was = n.talk;
  n.talk = (c) => plus(was?.(c) ?? null, recall(c, year, ...l));
}
// ---------- a talk in which things happen
/** which of the answers the test player gives (src/tries/folk-a.ts tries them all) */
export const bot = { pick: 0 };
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
  /** nobody says anything: the camera stays on somebody's face. `on`: also during the next `on` lines, whoever says them */
  hold(id: string, secs: number, how?: { e?: Parameters<Actor['expr']>[0]; d?: number; push?: number; on?: number }): Promise<void>;
  /** something flat and small held out to the player: it fills the picture for the next `on` lines. Gives back how to put it away */
  held(draw: (b: Builder) => void, o?: { on?: number; d?: number; fov?: number; by?: string; thumb?: boolean }): () => void;
  /** look at a thing. `yaw`: the side it is seen from, 0 = from +z. The next line keeps this picture when `on`; a number: the next so many */
  see(p: THREE.Vector3, yaw?: number, o?: { d?: number; h?: number; fov?: number; push?: number; on?: boolean | number; dof?: number }): void;
}
/**
 * `talks: [scene(c, async (t) => { await t.say([...]); ... }, ['toby'])]`. Those named at the end come along, and stand next to the player for as long
 * as it lasts. `name` is only needed when somebody has two of these for the same day
 */
export const scene = ({ s, a }: Pick<Ctx, 's' | 'a'>, f: (t: Telling) => Promise<void>, also: string[] = [], name = f.toString()): Talk =>
  named(name, async () => {
    const m = E.player.a!,
      here = (id: string) => {
        const o = id === 'me' ? m : (s.get(id) as Actor | undefined);
        return o?.an && o.root.visible && o.root.parent ? o : undefined;
      },
      came = new Map<Actor, Actor['lookTgt']>(),
      /* what they were mending goes down while they talk: in a close-up it would be in front of their mouth */
      job = a.an.busy?.startsWith('tinker') && a.an.mode !== 'sit' ? a.an.busy : null;
    if (job) a.busy(null);
    around(s, m, a);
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
    /** on which side of the two of them there is room to step back far enough for both, and nothing in front of either: 1, -1, or 0 between shelves */
    const room = () => {
      const p = a.headPos(),
        q = m.headPos(),
        d = q.clone().sub(p).setY(0),
        L = d.length() || 1,
        c = p.clone().addScaledVector(d, 0.5);
      d.divideScalar(L);
      return (
        [1, -1].find((k) => {
          const u = V(-d.x * 0.39 - d.z * k * 0.92, 0, -d.z * 0.39 + d.x * k * 0.92),
            f = c.clone().addScaledVector(u, Math.max(1.9, 0.99 * L + 0.6));
          return s.w.phys.ray(c, u, 2.7, true) > 0.99 * L + 0.75 && !post(s, f, p) && !post(s, f, q);
        }) ?? 0
      );
    };
    /** a face from close by, from the first side on which nothing stands in front of it */
    const close = (w: Actor, o: { d?: number; dur: number; push?: number }) => {
      const g = w === m ? -0.4 : 0.4,
        d = o.d ?? 1.05,
        ang = [g, -g, 0, 2 * g, -2 * g].find((x) => !post(s, lens(s, w, x, d), w.headPos()));
      s.close(w, { ang: ang ?? g, ...o, d });
    };
    const shot = (w: Actor, to: Actor, n: number) => {
      /* the camera is put where they are going to look: they turn to whoever they mean before it is chosen */
      if (w !== to) w.lookAt(to);
      const side = !k && n > 2 ? room() : 0,
        p = to.headPos(),
        q = w.headPos(),
        D = q.clone().sub(p).setY(0).normalize(),
        /* past the ear of whoever listens, on the side from which one sees the other's face */
        ear = stalled(s, to)
          ? undefined
          : [1, -1].find((x) => !post(s, V(p.x - D.x * 0.75 + D.z * x * 0.44, p.y + 0.08, p.z - D.z * 0.75 - D.x * x * 0.44), q));
      if (side) s.two(a, m, { side, d: 1.9, dur: 16, fov: 36 });
      else if (k % 3 === 2 || w === to || !ear) close(w, { dur: 16, push: 0.12 });
      else s.over(to, w, { s: ear, dur: 16, d: 0.75 });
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
          /* if the story is speaking it speaks first; but nothing in here is ever left out */
          for (let said = false; !said;) await s.say(w ? w.id : id, text, { pri: 1, ...how, to, start: () => (said = true) });
        }
      },
      async ask(opts, ask) {
        close(m, { d: 1.2, dur: 60, push: 0.06 });
        k = Math.max(k, 1);
        last = '';
        return pick(s, opts, { ask, bot: bot.pick % opts.length });
      },
      async hold(id, secs, how = {}) {
        const w = here(id);
        if (!w) return;
        if (how.e) w.expr(how.e);
        close(w, { d: how.d, dur: secs + (how.on ? 12 : 5), push: how.push ?? 0.14 });
        k = Math.max(k, 1);
        last = '';
        if (how.on) keepShot = how.on;
        if (secs) await s.wait(secs);
      },
      held(draw, o = {}) {
        const by = (o.by && here(o.by)) || a,
          to = by === a ? m : a,
          dir = V(to.pos.x - by.pos.x, 0, to.pos.z - by.pos.z).normalize(),
          yaw = Math.atan2(dir.x, dir.z),
          p = V(by.pos.x + dir.x * 0.5, by.pos.y + 0.75 * by.look.h, by.pos.z + dir.z * 0.5),
          g = thing(
            s.w,
            p,
            (b) => {
              draw(b);
              if (o.thumb === false) return;
              /* somebody is holding it */
              b.use(mat(null, { rough: 0.7 }), by.look.skin || '#d9a385');
              b.push().t(0.028, -0.052, 0.004).rz(0.5);
              b.sphere(0, 0, 0, 0.0085, 0.021, 0.006, 12, 10);
              b.pop();
              b.push().t(0.034, -0.05, -0.012).rz(0.7);
              b.sphere(0, 0, 0, 0.009, 0.034, 0.008, 12, 10);
              b.pop();
            },
            yaw,
          );
        g.rotation.order = 'YXZ';
        g.rotation.x = -0.42;
        t.see(p, yaw, { d: o.d ?? 0.27, h: 0.122 * ((o.d ?? 0.27) / 0.27), fov: o.fov ?? 34, on: o.on ?? 1, push: 0.08, dof: 0.6 });
        return () => void g.removeFromParent();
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
      if (job && !a.an.busy) a.busy(job);
    }
  });
/**
 * Does something thin stand between a camera and a face: a parking meter, a lamp post, a pole? The director looks out for people and for walls only.
 * Whatever is near the face hides more of it than what is near the camera
 */
function post(s: Dir, from: THREE.Vector3, at: THREE.Vector3) {
  const dx = at.x - from.x,
    dz = at.z - from.z,
    L = dx * dx + dz * dz || 1;
  return s.w.phys.cols.some((c) => {
    const r = Math.max(c.hw, c.hd);
    if (c.off || c.k === 2 || r > 0.25) return false;
    const t = clamp(((c.x - from.x) * dx + (c.z - from.z) * dz) / L, 0, 1),
      y = lerp(from.y, at.y, t);
    /* a meter's head sits on top of what one bumps into */
    return c.y1 > y - 0.4 && c.y0 < y + 0.15 && Math.hypot(from.x + dx * t - c.x, from.z + dz * t - c.z) < r + 0.06 + 0.16 * t;
  });
}
/** behind whoever keeps a stall hangs a cloth, and the director would put the camera into it or behind it */
const stalled = (s: Dir, a: Actor) =>
  Object.keys(s.w.marks).some((k) => k.endsWith('.keep') && s.w.marks[k.slice(0, -4) + 'line1'] && s.w.at(k).distanceTo(a.pos) < 0.8);
/** where the director's `close` puts the camera */
const lens = (s: Dir, w: Actor, ang: number, d: number) => {
  const y = s.gaze(w) + ang;
  return w.headPos().add(V(Math.sin(y) * d, 0, Math.cos(y) * d));
};
/** nobody talks to somebody through a parking meter: the player takes a step round it */
function around(s: Dir, m: Actor, a: Actor) {
  if (!post(s, m.headPos(), a.headPos())) return;
  const x = m.pos.x - a.pos.x,
    z = m.pos.z - a.pos.z,
    y = m.headPos().y;
  for (const q of [0.4, -0.4, 0.7, -0.7, 1, -1]) {
    const p = V(a.pos.x + x * Math.cos(q) + z * Math.sin(q), m.pos.y, a.pos.z - x * Math.sin(q) + z * Math.cos(q)),
      r = p.clone();
    s.w.phys.resolve(r, m.r, 1.2);
    if (r.distanceTo(p) > 0.05 || (s.w.actors as Actor[]).some((o) => o !== m && o.root.visible && o.pos.distanceTo(p) < 0.6)) continue;
    if (post(s, V(p.x, y, p.z), a.headPos())) continue;
    m.put(p.x, s.w.phys.ground(p.x, p.z, p.y + 0.3), p.z, Math.atan2(a.pos.x - p.x, a.pos.z - p.z));
    return;
  }
}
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
type Words = [who: string, text: string, how?: NonNullable<Line[2]>][];
/** a few words without a camera, while everybody keeps their legs. If the story wants to speak instead, it does, and the rest is not said */
export async function words(s: Dir, ...l: Words) {
  for (const [id, text, how] of l) {
    const who = id === 'me' ? E.player.a!.id : id;
    let said = false;
    if (s.get(who)) await s.say(who, text, { pri: 1, ...how, start: () => (said = true) });
    if (!said) return;
  }
}
/** once the talk is over and you have walked `r` metres away from somebody, those who came with you say this to each other */
export function walkingOff(s: Dir, a: Actor, r: number, ...l: Words) {
  const w = s.w,
    off = s.hook(() => {
      if (s.w !== w) return off();
      if (E.cine || s.line || E.player.pos.distanceTo(a.pos) < r) return;
      off();
      s.bg(words(s, ...l));
    });
}
/** something that has a screen of its own and cannot happen inside a talk (a telephone): as soon as the talk is over, and before anybody can walk away */
export function follow(s: Dir, f: () => Promise<void>) {
  const w = s.w;
  s.bg(
    (async () => {
      await s.until(() => !E.cine);
      if (s.w !== w) return;
      const P = E.player,
        was = P.frozen;
      P.frozen = true;
      try {
        await f();
      } finally {
        P.frozen = was;
      }
    })(),
  );
}
/**
 * Another job in the middle of a scene. Whoever sits stays on their chair, which a job that is not done sitting would get them up from. If hands have
 * not learned it, they do `or` instead
 */
export function task(a: Actor, job: string, or = 'stand') {
  const sat = a.an.mode === 'sit' ? a.an.seat - 0.07 : null;
  a.busy(WORK[job.split(':')[0]] ? job : or);
  return sat === null ? a : seat(a, sat);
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
/**
 * The outside of whatever somebody wears, for things that lie on it: `at(y, around, off)` is a point in the metres of `wear`, at the height y,
 * so far round them (0 = in front, PI / 2 = their left side, PI = behind), `off` metres away from the cloth. `at.belt`: how high the belt is
 */
export function cloth(a: Actor) {
  const L = a.look,
    H = L.h,
    B = L.build ?? 1,
    fem = L.fem ?? 0,
    kid = (L.age ?? 30) < 14,
    legY = H * (kid ? 0.475 : 0.495),
    T0 = legY - 0.03 * H,
    TW = H - a.B.hh * 0.93 - H * (kid ? 0.018 : 0.028) - T0,
    sw = L.sh ?? 1,
    hw = L.hip ?? 1,
    line = (l: number[][]) => (t: number) => {
      const i = Math.max(
          1,
          l.findIndex((p) => p[0] >= t),
        ),
        [p, q] = [l[i - 1], l[i]];
      return p[1] + (q[1] - p[1]) * Math.min(1, Math.max(0, (t - p[0]) / (q[0] - p[0])));
    },
    X = line([[0, 0.09 * hw], [0.14, 0.094 * hw], [0.34, 0.081 - fem * 0.009], [0.55, 0.086 * sw], [0.74, 0.096 * sw], [0.84, 0.094 * sw], [0.91, 0.078 * sw], [0.96, 0.054], [1, 0.036]]), // prettier-ignore
    Z = line([[0, 0.062], [0.14, 0.068], [0.34, 0.058], [0.55, 0.064], [0.76, 0.068], [0.88, 0.058], [0.95, 0.046], [1, 0.033]]), // prettier-ignore
    tuck = (L.top.hem ?? -0.02) >= 0.02 && !L.skirt,
    th = 0.006 + (L.top.fit ?? 0.3) * (tuck ? 0.012 : 0.02) + (L.jacket ? 0.009 + (L.jacket.fit ?? 0.3) * 0.013 : 0),
    at = (y: number, around: number, off = 0.003) => {
      const t = Math.min(1, Math.max(0, (y - T0) / TW)),
        be = (L.belly || 0) * Math.exp(-(((t - 0.3) / 0.22) ** 2)),
        bu = fem * 0.012 * Math.exp(-(((t - 0.7) / 0.1) ** 2)),
        fl = (L.jacket ? 0.006 : L.top.flare || 0) * Math.max(0, 1 - t / 0.42),
        rx = (X(t) * B + th + fl + be * 0.45) * H + off,
        rz = (Z(t) * B + th + fl * 0.9 + be * 0.6 + bu * 0.6) * H + off,
        s = Math.sin(around),
        c = Math.cos(around),
        e = 2 / 2.35;
      return [rx * Math.sign(s) * Math.abs(s) ** e, y, rz * Math.sign(c) * Math.abs(c) ** e + (be * 0.5 + bu * 0.5 - 0.004) * H];
    };
  return Object.assign(at, { belt: T0 + TW * 0.2, waist: T0 + TW * 0.34, chest: T0 + TW * 0.74, H });
}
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
  /* somebody who stands about puts his hands in his pockets, and this would go in with them */
  if (!a.an.carry && a.an.busy === 'stand') a.busy('stand:loose');
  /* fingers that close, as soon as they have learned it */
  (a as any).grip?.();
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
/** Saturday: everybody has baked, and stands there with it in both hands until Toby has come by. `flag('pie.<id>')`: he has theirs */
export function baked({ s, a, day }: Ctx, draw: (b: Builder) => void) {
  if (day === 'sat' && !flag('pie.' + a.id)) carry(s, a, 'pie ' + a.id, draw);
}
/** in a talk: he takes it, and has it in his arms until they have finished. Where he puts nine of them is his business */
export function gives({ s, a }: Pick<Ctx, 's' | 'a'>) {
  const p = carrying(s, 'pie ' + a.id);
  setFlag('pie.' + a.id);
  if (!p) return;
  p.to(E.player.a!);
  A.sfx('tap', { v: 0.25 });
  s.bg(s.until(() => !E.cine).then(() => p.off()));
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
  const id = o.id || `offer ${a.id} ${label}`;
  let busy = false;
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
            meet(a.id);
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
      if (!a.root.parent) return off();
      it.on = !busy && (!o.on || !!o.on());
    },
    unhook = s.hook(() => step()),
    off = () => {
      unhook();
      if (s.w.inter.includes(it)) s.w.unuse(id);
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
