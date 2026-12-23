// How the people in this folder talk: one line by day and by who is asking, and a conversation with a camera from inside a function.
import * as THREE from 'three';
import type { Dir } from '../../story/director';
import type { Actor } from '../../actors/actor';
import { A } from '../../core/audio';
import { E } from '../../core/engine';
import { V } from '../../core/util';
import { TOWN, type Ctx, type Day } from './who';
import { give, pinUp } from './carried';
import { minds, pick, type Line, type Says, type Talk } from '../talk';
import { flag, has, keep, setFlag } from '../state';
import { FINDS, show } from '../finds';

export type Who = 'june' | 'toby' | 'dez' | 'wren' | 'ada' | 'vic';
/**
 * One line, or a list. In a list: a string is said when you press, the next one the next time; a string that begins with "!" is said first, without
 * being asked, when you come near; one that begins with "~" is the short form for whoever asks again later; [who, text] pairs are a few words back and forth.
 */
type Some = string | (string | [who: string, text: string][])[];
/** what somebody says on a day, the same to everybody or different for different people, with `any` for the rest */
export type Lines = Partial<Record<Day, Some | Partial<Record<Who | 'any', Some>>>>;
const WALKS: Record<Day, Who> = { mon: 'june', tue: 'ada', wed: 'june', fri: 'wren', sat: 'toby', satdusk: 'ada', week: 'june' };
/** who is walking up. A level is often filled before anybody has the controls: then it is whoever that day belongs to */
export const asker = (c: Pick<Ctx, 'day' | 'me'>) => (c.me || WALKS[c.day]) as Who;
export function said(l: Lines, c: Pick<Ctx, 'day' | 'me'>): Says | null {
  const d = l[c.day],
    v = (d === undefined || typeof d === 'string' || Array.isArray(d) ? d : (d[asker(c)] ?? d.any)) as Some | undefined;
  if (v === undefined) return null;
  const all = typeof v === 'string' ? [v] : v,
    text = all.filter((x): x is string => typeof x === 'string'),
    hail = text.find((x) => x[0] === '!'),
    again = text.find((x) => x[0] === '~');
  return {
    talks: all.filter((x) => typeof x !== 'string') as Line[][],
    after: text.filter((x) => x !== hail && x !== again),
    ...(hail ? { hail: hail.slice(1) } : 0),
    ...(again ? { again: again.slice(1) } : 0),
  };
}
/** for `talk`: somebody with a line for the day and no story */
export const oneLine = (l: Lines) => (c: Ctx) => said(l, c);
/** add one to a flag that counts something */
export const tally = (k: string) => setFlag(k, (flag(k) || 0) + 1);
/** which answer the automatic player gives. The sandbox turns this to hear all of them */
export const bot = { pick: 0 };

/** who, what, how. 'me' is whoever the player is; `to` is an id. Without it people talk to the player, and the player to whoever was walked up to */
export type Ln = [who: string, text: string, how?: Omit<NonNullable<Line[2]>, 'to'> & { to?: string }];
export interface Telling {
  s: Dir;
  a: Actor;
  /** some lines, with the camera changing the way it does in `converse`. Whoever is not here is passed over */
  lines(...l: Ln[]): Promise<void>;
  /** a choice: the answers are what the player says, so nobody repeats them */
  ask(opts: string[], ask?: string): Promise<number>;
  /** `id` if they are here, otherwise 'me': for lines that somebody has to say */
  or(id: string): string;
  here(id: string): Actor | undefined;
  /** stand somebody next to the player for this talk. `back`: metres behind instead of beside */
  bring(id: string, back?: number): void;
  /** start the next lines with a new picture of these two */
  both(x: string, y: string): void;
  /** a thing on somebody or beside them, close: what to look at and from where, in metres from between their feet (x to their left, y up, z in front) */
  detail(id: string, at: number[], from: number[], d?: number, fov?: number): Promise<void>;
  /** something is handed over that goes into the shoebox: it is kept, and looked at. Nothing happens if they already have it */
  find(id: string): Promise<void>;
  /** nobody speaks: the camera stays on somebody */
  hold(id: string, d: number, e?: Parameters<Actor['expr']>[0]): Promise<void>;
}
/**
 * A talk with a camera, written as a function: `talks: [scene(c, async (t) => { await t.lines([...]); ... })]`.
 * `also`: who comes along and has a line in it (they are put next to the player during the first cut).
 */
export function scene(c: Ctx, f: (t: Telling) => Promise<void>, also: string[] = []): Talk {
  return async () => {
    const { s, a } = c,
      me = () => E.player.a!,
      here = (id: string) => (id === 'me' ? me() : (s.get(id) as Actor | undefined)?.root?.visible ? (s.get(id) as Actor) : undefined);
    let k = 0,
      last = '',
      since = 0;
    const came: Actor[] = [];
    const shot = (w: Actor, to: Actor, n: number) => {
      if (k === 0 && n > 2) s.two(a, me(), { side: 1, d: 1.9, dur: 14, fov: 36 });
      else if (k % 3 === 2 || w === to) s.close(w, { ang: w === me() ? -0.4 : 0.4, d: 1.05, dur: 16, push: 0.12 });
      else s.over(to, w, { dur: 16, d: 0.75 });
    };
    const t: Telling = {
      s,
      a,
      here,
      or: (id) => (here(id) ? id : 'me'),
      bring(id, back = 0) {
        const o = here(id),
          m = me();
        if (!o || o === m || o === a) return;
        const f = V(a.pos.x - m.pos.x, 0, a.pos.z - m.pos.z).normalize(),
          spot = (q: number) => {
            const p = V(m.pos.x + f.z * 0.74 * q - f.x * (back || 0.12), m.pos.y, m.pos.z - f.x * 0.74 * q - f.z * (back || 0.12)),
              r = p.clone();
            s.w.phys.resolve(r, o.r, 1.2);
            const busy = (s.w.actors as Actor[]).some((x) => x !== o && x !== m && x.pos.distanceTo(r) < 0.55);
            return { r, bad: r.distanceTo(p) + (busy ? 1 : 0) };
          },
          [x, y] = [spot(1), spot(-1)],
          p = (y.bad < x.bad ? y : x).r;
        o.finish();
        o.put(p.x, s.w.phys.ground(p.x, p.z, m.pos.y + 0.5), p.z, Math.atan2(a.pos.x - p.x, a.pos.z - p.z));
        o.lookAt(a);
        came.push(o);
      },
      async lines(...l) {
        for (const [id, text, how] of l) {
          const w = here(id);
          if (!w && !how?.radio) continue;
          const to = (how?.to && here(how.to)) || (w === me() ? a : w === a ? me() : a);
          if (w && (id !== last || since >= 2)) {
            shot(w, to, l.length);
            k++;
            since = 0;
          }
          last = id;
          since++;
          /* somebody else may be speaking just now: this waits, and is never left out */
          for (let done = false; !done;) await s.say(w ? w.id : id, text, { pri: 1, ...how, to, start: () => (done = true) });
        }
      },
      async ask(opts, ask) {
        const m = me();
        s.close(m, { ang: -0.4, d: 1.2, dur: 40, push: 0.06 });
        const i = await pick(s, opts, { ask, bot: bot.pick % opts.length });
        k = Math.max(1, k);
        last = '';
        return i;
      },
      both(x, y) {
        const p = here(x),
          q = here(y);
        if (p && q) s.two(p, q, { side: 1, d: 1.9, dur: 14, fov: 36 });
        k = 1;
        last = '';
        since = 0;
      },
      async detail(id, at, from, d = 1.6, fov = 32) {
        const w = here(id);
        if (!w) return;
        const Y = w.faceT === null ? w.yaw : typeof w.faceT === 'number' ? w.faceT : Math.atan2(w.faceT.x - w.pos.x, w.faceT.z - w.pos.z),
          p = ([x, y, z]: number[]) => V(w.pos.x + x * Math.cos(Y) + z * Math.sin(Y), w.pos.y + y, w.pos.z - x * Math.sin(Y) + z * Math.cos(Y));
        s.shot({ from: p(from), to: p(from).lerp(p(at), 0.05), look: p(at), fov, dur: d + 5, ease: 'lin', dof: 0.8, range: 0.6, glow: 0.6 });
        k = Math.max(1, k);
        last = '';
        await s.wait(d);
      },
      async find(id) {
        const f = FINDS.get(id);
        if (!f || has(id)) return;
        keep(id);
        await show(s, f, true);
      },
      async hold(id, d, e) {
        const w = here(id);
        if (!w) return;
        if (e) w.expr(e);
        s.close(w, { ang: w === me() ? -0.4 : 0.4, d: 1.1, dur: d + 6, push: 0.08 });
        k = Math.max(1, k);
        last = '';
        await s.wait(d);
      },
    };
    also.forEach((id) => t.bring(id));
    try {
      await f(t);
    } finally {
      for (const o of came) o.lookAt(null);
    }
  };
}
const TOLD = new WeakMap<object, Set<string>>();
/** has this talk been had since the level was filled? */
export const told = (c: Pick<Ctx, 's'>, key: string) => !!TOLD.get(c.s.w)?.has(key);
const tell = (c: Pick<Ctx, 's'>, key: string) => (TOLD.get(c.s.w) || TOLD.set(c.s.w, new Set()).get(c.s.w)!).add(key);
/**
 * The talks that are still to be had, in order: a name, when it can be had, what is said, who comes along.
 * `talk` is asked again after every conversation, so this always starts with the next one.
 */
export const steps = (c: Ctx, ...l: [key: string, when: unknown, f: (t: Telling) => Promise<void>, also?: string[]][]): Talk[] =>
  l
    .filter(([key, when]) => when && !told(c, key))
    .map(([key, , f, also]) => {
      const run = scene(
        c,
        async (t) => {
          await f(t);
          tell(c, key);
          /* two people can have the same thing to tell (the sisters): then neither of them has it any more. The others think again about what is left */
          for (const m of minds(c.s).all) {
            const l = m.says.talks || [],
              i = l.findIndex((f) => String(f) === 'talk ' + key);
            if (m.a === c.a) {
              /* nor does the same person tell it a second time because somebody else has put it on their list too (src/play/finds/remember.ts). The
                 list stays the same object: that is how the talking system knows that its next line comes after this one */
              for (let k = l.length - 1; k > i && i >= 0; k--) if (String(l[k]) === 'talk ' + key) l.splice(k, 1);
              continue;
            }
            if (i >= 0) {
              m.says = { ...m.says, talks: l.filter((_, k) => k !== i) };
              if (i < m.n) m.n--;
            }
            m.asked = false;
            m.key = '';
          }
        },
        also,
      ) as () => Promise<void>;
      /* functions look alike from outside; this one has a name */
      run.toString = () => 'talk ' + key;
      return run;
    });
/**
 * Everybody in town remembers one of the thirty-six (src/play/finds/thirtysix.ts), and says so once, on any day, to whoever brings what that person left.
 * The player holds the thing up, a face, two lines, the face again. Afterwards `flag('recall.<year>')` is set. Call it after `neighbours`.
 */
export function remembers(id: string, year: number, ...l: Ln[] | [(near: (id: string) => boolean) => Ln[]]) {
  const n = TOWN[id],
    was = n.talk,
    key = 'recall.' + year;
  n.talk = (c) => {
    const says = was?.(c) ?? null,
      me = asker(c),
      now = has('keep-' + year) && !flag(key) && me !== 'wren' && me !== 'vic';
    if (!now) return says;
    const mine = steps(c, [
      key,
      true,
      async (t) => {
        await recall(t, year, ...((typeof l[0] === 'function' ? l[0]((x) => (t.here(x)?.pos.distanceTo(c.a.pos) ?? 99) < 7) : l) as Ln[]));
      },
    ]);
    return { ...says, talks: [...(says?.talks || []), ...mine] };
  };
  /* so that whoever does this for everybody (src/play/finds/remember.ts) can leave out those who have words of their own */
  (n as { recalls?: number }).recalls = year;
}
/** the same as a part of a longer talk */
export async function recall(t: Telling, year: number, ...l: Ln[]) {
  const m = t.here('me')!,
    f = FINDS.get('keep-' + year);
  setFlag('recall.' + year);
  if (f?.model) give(m, 'R', f.model, { up: 1.2 });
  await t.hold(t.a.id, 1.4);
  await t.lines(...l);
  await t.hold(t.a.id, 0.9);
  m.drop('R');
}
/** where a poster goes that does not hang where everybody's does: `y` metres up instead of 1.5, or `at` a place of its own; `look: false` if that is far away */
export interface Where {
  y?: number;
  at?: (w: Dir['w']) => { p: THREE.Vector3; yaw: number } | undefined;
  look?: boolean;
}
const HUNG = new WeakMap<object, Set<string>>();
/** there he hangs, if this town has such a place: once */
function hang(w: Dir['w'], id: string, o: Where) {
  const P = w.obj.posters as { ids?: string[]; at(id: string): { p: THREE.Vector3; yaw: number; put(): void } } | undefined,
    q = P?.ids?.includes(id) ? P.at(id) : undefined,
    own = o.at ? o.at(w) : o.y !== undefined && q ? { p: V(q.p.x, o.y, q.p.z), yaw: q.yaw } : undefined,
    was = HUNG.get(w) || new Set<string>();
  HUNG.set(w, was);
  if (!was.has(id)) {
    if (own) pinUp(w, own.p, own.yaw);
    else q?.put();
  }
  was.add(id);
  return own || q;
}
/**
 * Wednesday: somebody says where Toby goes, and there he hangs from now on: on a shop by its lot, a pole or the noticeboard (`w.obj.posters`,
 * src/levels/town/posters.ts), or where `o` says. One look at him. Afterwards `flag('poster.<id>')` is set
 */
export async function hangs(t: Telling, id: string, o: Where = {}) {
  const { s } = t,
    at = hang(s.w, id, o);
  setFlag('poster.' + id);
  if (!at) return;
  A.sfx('paper', { v: 0.4 });
  if (o.look === false) return;
  const [x, z] = [Math.sin(at.yaw), Math.cos(at.yaw)],
    m = E.player.pos,
    /* from the side the player stands on, so that nobody jumps to the other side of the street */
    k = Math.sign((m.x - at.p.x) * z - (m.z - at.p.z) * x) || 1;
  s.shot({
    from: V(at.p.x + x * 1.05 + z * 0.4 * k, at.p.y + 0.08, at.p.z + z * 1.05 - x * 0.4 * k),
    look: at.p.clone(),
    fov: 34,
    dur: 5,
    dof: 0.5,
    range: 1,
  });
  await s.wait(1.6);
}
/** the same as a whole talk, for whoever has a door on the street: what they say, and there he hangs. Once; whoever comes back later that day finds him there */
export function goesUp(c: Ctx, id: string, l: Ln[], o: Where = {}): Talk[] {
  if (c.day !== 'wed') return [];
  if (flag('poster.' + id)) {
    hang(c.s.w, id, o);
    return [];
  }
  return steps(c, [
    'poster ' + id,
    true,
    async (t) => {
      await t.lines(...l);
      await hangs(t, id, o);
    },
  ]);
}
type Pair = [who: string, text: string][];
/** `r`: how near you have to come. `far`: how far apart they may be, if that is more than six meters */
type Range = number | { r?: number; far?: number };
/**
 * Two people who are talking to each other, not to the player: heard once in a level, by whoever comes within `r` meters. No camera, no button.
 * It waits for a gap in the story, and nothing waits for it. If a conversation starts in the middle of it they stop, and begin again later.
 * As soon as the town has ears of its own (src/play/folk/overheard.ts) this is theirs, and what stands here can go.
 */
const EARS = Object.values(import.meta.glob<{ overheard?: typeof plainly }>('./overheard.ts', { eager: true }))[0]?.overheard;
export const overheard = (c: Pick<Ctx, 's'>, key: string, what: Pair | (() => Pair), r?: Range) => (EARS || plainly)(c, key, what, r);
function plainly(c: Pick<Ctx, 's'>, key: string, what: Pair | (() => Pair), o: Range = 4.5) {
  const { s } = c,
    w = s.w,
    r = typeof o === 'number' ? o : (o.r ?? 4.5);
  if (told(c, key)) return;
  tell(c, key);
  const get = (id: string) => s.get(id) as Actor | undefined,
    pair = () => (typeof what === 'function' ? what() : what),
    free = () => !E.cine && !s.modal,
    near = (k = 1) => {
      const a = get(pair()[0][0]),
        P = E.player;
      return !!a && !!P.a && Math.hypot(a.pos.x - P.pos.x, a.pos.z - P.pos.z) < r * k;
    },
    /* from the first word to the last, or not at all */
    heard = async () => {
      const l = pair();
      for (const [i, [id, text]] of l.entries()) {
        const a = get(id),
          b = get(l[i + 1]?.[0] ?? l[i - 1]?.[0]);
        if (!a || s.w !== w) return true;
        if (!free() || !near(1.8)) return false;
        a.lookAt(b || null);
        let said = false;
        await s.say(id, text, { to: b, pri: 0, start: () => (said = true) });
        if (!said) return false;
        await s.wait(0.3);
      }
      return true;
    };
  s.bg(
    (async () => {
      for (let done = false; !done && s.w === w;) {
        await s.until(() => s.w !== w || (free() && near()));
        if (s.w !== w) return;
        done = await heard();
        for (const [id] of pair()) get(id)?.lookAt(null);
        if (!done) await s.wait(4);
      }
    })(),
  );
}
/** two or three words said by somebody who is in the level while the player walks on: no camera, never waits */
export const aside = (s: Dir, id: string, text: string, after = 0.6) =>
  s.bg(
    (async () => {
      await s.wait(after);
      await s.until(() => !E.cine);
      if (s.get(id)) await s.say(id, text, { pri: 1 });
    })(),
  );
/** point the camera at something other than a face */
export const lookAt = (s: Dir, at: THREE.Vector3, from: THREE.Vector3, fov = 30, dur = 8) =>
  s.shot({ from, look: at, fov, dur, ease: 'lin', dof: 0.6 });
