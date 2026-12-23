// Talking to people. Small talk is one press and one line: they say it where they stand, and your legs stay free.
// A conversation with a camera is for people with a story. And everybody notices you: eyes, a nod, and then back to work.
import * as THREE from 'three';
import type { Dir } from '../story/director';
import type { Inter, World } from '../core/world';
import { Actor } from '../actors/actor';
import { VOICE } from '../actors/cast';
import { E } from '../core/engine';
import { A } from '../core/audio';
import { ui } from '../ui/ui';
import { PI, V, wrapA } from '../core/util';
import { meet, met, season } from './state';
export type SayO = Parameters<Dir['say']>[2];
/** who, what, how. 'me' is whoever the player is right now */
export type Line = [who: string, text: string, how?: SayO];
export type Talk = Line[] | (() => Promise<void>);
/** everything somebody has to say, the most important first */
export interface Says {
  /** one for each time you talk to them, in order. Up to three lines are said on the spot; four and more, and functions, are a conversation with a camera */
  talks?: Talk[];
  /** when those are used up: one line each time, in order. This is all that most people have */
  after?: string | string[];
  /** they speak first, once, when you come near */
  hail?: string | [text: string, how: SayO];
  /** the short form of the last thing they said, for whoever asks again half a minute later */
  again?: string;
  /** when you walk off in the middle of it */
  bye?: string;
  /** true: always on the spot. false: always with a camera */
  small?: boolean;
}
const me = () => E.player.a!;
const who = (id: string) => (id === 'me' ? me().id : id);
const flat = (a: Actor, b: { x: number; z: number }) => Math.hypot(a.pos.x - b.x, a.pos.z - b.z);
// ---------- people who are being talked to stay where they are
const held = new WeakMap<Actor, number>();
/** is somebody busy with you? Whoever walks up and down waits while this is true, and a moment longer */
export const kept = (a: Actor, t: number) => (held.get(a) ?? -1) > t;
// ---------- a conversation
/** a sensible shot for whoever is speaking; changes with the speaker, and now and then on a long speech */
function frame(s: Dir, a: Actor, b: Actor, k: number, n: number) {
  if (k === 0 && n > 2) return s.two(a, b, { side: 1, d: 1.9, dur: 14, fov: 36 });
  return k % 3 === 2 ? s.close(a, { ang: a === me() ? -0.4 : 0.4, d: 1.05, dur: 16, push: 0.12 }) : s.over(b, a, { dur: 16, d: 0.75 });
}
/** play some lines with somebody, face to face. Everybody named in them should be in the level already */
export async function converse(s: Dir, npc: Actor, talk: Talk, o: { bars?: boolean; stay?: boolean } = {}) {
  const P = E.player,
    m = me();
  if (!m) return;
  const back = npc.lookTgt === m ? null : npc.lookTgt,
    yaw = npc.faceT ?? npc.yaw,
    way = npc.path;
  held.set(npc, Infinity);
  npc.path = [];
  try {
    await s.cut(
      async () => {
        const dx = m.pos.x - npc.pos.x,
          dz = m.pos.z - npc.pos.z,
          d = Math.hypot(dx, dz) || 1;
        /* nobody talks nose to nose */
        if (d < 1.05) {
          const q = V(npc.pos.x + (dx / d) * 1.15, m.pos.y, npc.pos.z + (dz / d) * 1.15);
          s.w.phys.resolve(q, m.r, 1.2);
          m.put(q.x, s.w.phys.ground(q.x, q.z, q.y + 0.4), q.z);
          P.pos = m.root.position;
        }
        if (npc.an.mode === 'loco') npc.face(m);
        m.face(npc);
        npc.lookAt(m);
        m.lookAt(npc);
        if (typeof talk === 'function') await talk();
        else {
          let last = '',
            k = 0,
            since = 0;
          for (const [id, text, how] of talk) {
            const w = who(id),
              a = s.get(w),
              b = a === m || !a ? npc : a;
            if (w !== last || since >= 2) {
              if (a) frame(s, a, a === m ? npc : m, k, talk.length);
              else if (!k) frame(s, b, m, 1, 1);
              k++;
              since = 0;
            }
            last = w;
            since++;
            /* if the story is speaking, it speaks first; but nothing in here is ever left out */
            for (let said = false; !said;) await s.say(w, text, { to: a === m ? npc : m, pri: 1, ...how, start: () => (said = true) });
          }
        }
      },
      { bars: o.bars ?? false },
    );
  } finally {
    held.set(npc, s.t + 1.5);
  }
  m.lookAt(null);
  m.face(null);
  P.yaw = P.cy = m.yaw;
  if (!o.stay) {
    if (npc.lookTgt === m) npc.lookAt(back);
    if (npc.faceT === m.pos) npc.face(yaw);
    if (way.length && !npc.path.length) npc.path = way;
  }
}
// ---------- everybody you could talk to
const NEAR = 5,
  REACH = 2,
  FAR = 3.2;
/** first names, except for people who are called by a title */
/** what a prompt calls somebody: Dot, but Mrs. Dunn */
export const short = (n: string) => (/^(Mr|Mrs|Miss|Ms|Dr|Capt|Captain|Mayor|Father|Sister|Old)\b/.test(n) ? n : n.split(' ')[0]);
const name = (a: Actor) => VOICE[a.id]?.n || a.look.name || '';
const mark = (t: Talk) => (typeof t === 'function' ? String(t) : t.map((l) => l[1]).join('|'));
export interface TalkerO {
  /** what the prompt says instead of "Talk" and "Talk to Dot" */
  label?: string;
  /** how near you have to be */
  r?: number;
  /** same as `Says.after` */
  after?: string | string[];
  /** after each of the talks: how many there have been */
  on?: (n: number) => void;
  /** of the prompt */
  id?: string;
  /** asked whenever somebody walks up and something has changed since: replaces `talks`. null: a nod and nothing more */
  ask?: () => Says | null;
  /** the gesture for hello. '' for somebody who does not */
  nod?: string;
  small?: boolean;
}
class Mind {
  it: Inter;
  /** which talk comes next, which line of it, and which `after` */
  n = 0;
  i = 0;
  b = 0;
  done = 0;
  busy = false;
  /** the last thing they said, and when */
  last = '';
  t = -99;
  key = '';
  asked = false;
  hailed = false;
  hailT = -99;
  heard = new Set<string>();
  // eyes: how long they go on looking, since when, how long they rest after that
  eye = 0;
  since = 0;
  rest = 0;
  nodT = -99;
  /** they still owe you a nod for the end of the talk */
  part = false;
  private was: any = null;
  private at: any = null;
  constructor(
    readonly a: Actor,
    public says: Says,
    readonly o: TalkerO,
    readonly w: World,
  ) {
    this.it = w.use(o.id || 'talk ' + a.id, a.pos, o.label || 'Talk', () => {}, { obj: a.B.bones.chest as any, r: o.r ?? REACH, on: false });
  }
  /** look at somebody, and remember what you were looking at before */
  look(t: Actor | null) {
    if (t) {
      if (this.at === null || this.a.lookTgt !== this.at) this.was = this.a.lookTgt === t ? null : this.a.lookTgt;
      this.a.lookAt((this.at = t));
    } else if (this.at) {
      if (this.a.lookTgt === this.at) this.a.lookAt(this.was);
      this.at = this.was = null;
      this.eye = 0;
    }
  }
  get looks() {
    return !!this.at;
  }
  /** what they would say now: a talk, the next `after`, or, a good while later, the last thing once more */
  next(t: number): Talk | null {
    const { talks = [], after, again } = this.says,
      af = after === undefined ? [] : [after].flat();
    if (this.n < talks.length) return talks[this.n];
    if (this.b < af.length) return [[this.a.id, af[this.b]]];
    if (t - this.t < 30) {
      const f = talks[talks.length - 1];
      return typeof f === 'function' && !af.length && !again && t - this.t > 4 ? f : null;
    }
    const l = again ?? this.last;
    return l ? [[this.a.id, l]] : null;
  }
  /**
   * The answer to `ask` has changed. `own`: because of what they have just told you themselves.
   * Whatever is new in it comes first; a talk they still had for you is not lost because the story has moved on.
   */
  take(q: Says, own = false) {
    const old = this.says,
      ts = q.talks || [],
      left = (old.talks || []).slice(this.n),
      k = (x: Says) => [...(x.talks || []).map(mark), '//', ...[x.after ?? ''].flat()].join('\n'),
      same = k(q) === k(old),
      fn = (t: Talk) => typeof t === 'function';
    this.says = q;
    /* functions look alike from outside: the same list again after one of them has been told is taken to be the next one */
    if (same && !(own && ts.some(fn))) return;
    const n = ts.findIndex((t) => fn(t) || !this.heard.has(mark(t)));
    if (n < 0 && left.length) this.says = { ...q, talks: left };
    this.n = n < 0 && !left.length ? ts.length : Math.max(n, 0);
    this.i = 0;
    if ([old.after].flat().join() !== [q.after].flat().join()) this.b = 0;
  }
}
/** what somebody's answer can depend on: who you are, and everything the season remembers */
const stamp = () => (E.player.a?.id || '') + JSON.stringify([season.fav, season.flags, season.found.length]);
/** all the people of one level who can be talked to. There is one of these for each level a scene opens */
class Minds {
  all: Mind[] = [];
  /** how many people may look at you at the same time */
  eyes = 2;
  /** they look away when you look back */
  shy = false;
  /** whoever you are talking to right now */
  now: Mind | null = null;
  readonly w: World;
  readonly run = (dt: number) => this.step(dt);
  constructor(readonly s: Dir) {
    this.w = s.w;
  }
  drop(m: Mind) {
    this.all = this.all.filter((x) => x !== m);
    m.look(null);
    if (this.w.inter.includes(m.it)) this.w.unuse(m.it.id);
  }
  /** the shop somebody is standing in, or '' */
  private shop(p: THREE.Vector3) {
    const n = this.w.zoneAt(p)?.n.split('.')[0] || '';
    return this.w.obj[n]?.room ? n : '';
  }
  /** how the director weighs a prompt: near, and where you are looking */
  private score(p: THREE.Vector3) {
    const P = E.player,
      dx = p.x - P.pos.x,
      dz = p.z - P.pos.z,
      d = Math.hypot(dx, dz) || 1;
    return d - (0.9 * (dx * Math.sin(P.cy) + dz * Math.cos(P.cy))) / d;
  }
  /** what the scene itself is waiting for comes first: people keep quiet beside it */
  private story() {
    const id = this.s.want?.id || '';
    let k = Infinity;
    if (id)
      for (const n of this.w.inter)
        if (n.on && (n.id === id || (id.startsWith('all') && /^all\d+$/.test(n.id)))) {
          const p = n.obj ? n.obj.getWorldPosition(V()) : n.p;
          if (Math.hypot(p.x - E.player.pos.x, p.z - E.player.pos.z) < n.r) k = Math.min(k, this.score(p) - 0.6);
        }
    return k;
  }
  private step(dt: number) {
    const s = this.s,
      P = E.player,
      p = P.pos,
      you = P.a;
    if (s.w !== this.w) {
      s.hooks = s.hooks.filter((h) => h !== this.run);
      return;
    }
    const free = !!you && P.mode === 'foot' && !E.cine && !P.hidden,
      calm = free && !s.modal && !s.stealth && !ui.docOpen;
    let story = 0,
      shop: string | null = null,
      eyes = 0;
    for (const m of this.all) if (m.looks) eyes++;
    for (const m of [...this.all]) {
      const a = m.a;
      if (!a.root.parent) {
        this.drop(m);
        continue;
      }
      if (m.busy) continue;
      const d = you ? flat(a, p) : 99;
      m.it.on = false;
      if (!free || d > 9 || Math.abs(a.pos.y - p.y) > 1.7) {
        m.asked = m.part = false;
        m.look(null);
        continue;
      }
      if (!m.asked && d < 7.5) this.ask(m);
      this.watch(m, d, eyes, dt);
      if (!calm || d > 4) continue;
      if (shop === null) {
        shop = this.shop(p);
        story = this.story();
      }
      if (this.shop(a.pos) !== shop) continue;
      /* one conversation at a time: until it is over, or you walk away from it, nobody else asks for your attention */
      if (this.now && flat(this.now.a, p) < FAR) continue;
      // ---- they speak first
      if (m.says.hail && !m.hailed && s.t - m.hailT > 5 && !s.line) {
        const [text, how] = typeof m.says.hail === 'string' ? [m.says.hail, {}] : m.says.hail;
        m.hailT = s.t;
        m.look(you);
        m.eye = 4;
        s.bark(a.id, text, {
          ...how,
          pri: 0,
          start: () => {
            m.hailed = true;
            m.t = s.t;
            m.last ||= text;
            if (!met(a.id)) meet(a.id);
          },
        });
      }
      // ---- the prompt
      const w = d < m.it.r + 0.3 && s.t - m.t > 0.4 && m.next(s.t);
      /* something else can be done with them (a pie to hand over): that goes first */
      if (w && this.score(a.pos) < story && !this.w.inter.some((n) => n.on && n !== m.it && n.obj === m.it.obj)) {
        m.it.label = m.o.label || (met(a.id) && name(a) ? 'Talk to ' + short(name(a)) : 'Talk');
        m.it.on = true;
      }
    }
    /* the same press hurries whoever is talking to you */
    if (calm && !s.near && s.line?.k === 2 && s.line.t > 0.25 && E.input.hit.has('use') && this.all.some((m) => m.busy)) {
      E.input.hit.delete('use');
      s.line.done();
    }
  }
  private ask(m: Mind, own = false) {
    m.asked = true;
    if (!m.o.ask) return;
    const k = stamp();
    if (k !== m.key) m.take(m.o.ask() || {}, own);
    m.key = k;
  }
  /** eyes, a nod, and back to work */
  private watch(m: Mind, d: number, eyes: number, dt: number) {
    const a = m.a,
      P = E.player,
      t = this.s.t,
      to = Math.atan2(P.pos.x - a.pos.x, P.pos.z - a.pos.z),
      seen = d < NEAR && (d < 1.6 || Math.abs(wrapA(to - a.yaw)) < 1.95),
      one = (k: number) => Math.abs(a.pos.x * 3.7 + a.pos.z * k) % 1;
    m.rest -= dt;
    if (m.looks) {
      /* they look for as long as you do not */
      const caught = this.shy && t - m.since > 0.35 && Math.abs(wrapA(P.cy - to - PI)) < 0.16;
      m.eye -= dt;
      if (d < 2.6 && (m.part ? m.eye < 1 : t - m.nodT > 20 && t - m.since > 0.45)) {
        m.nodT = t;
        m.part = false;
        if (m.o.nod !== '') a.do(m.o.nod || 'nod');
      }
      if (!seen || m.eye <= 0 || caught) {
        m.look(null);
        m.part = false;
        m.rest = caught ? 2.5 : 5 + 4 * one(7.3);
      }
    } else if (seen && m.rest <= 0 && (eyes < this.eyes || d < 2.5)) {
      /* nobody looks up in the same instant */
      if ((m.eye += dt) > 0.12 + 0.6 * one(1.9)) {
        m.look(P.a);
        m.eye = 3 + 1.6 * one(5.1);
        m.since = t;
      }
    }
  }
  async speak(m: Mind) {
    const s = this.s,
      a = m.a,
      you = E.player.a,
      w = m.next(s.t),
      says = m.says;
    if (!w || m.busy || !you) return;
    const fresh = m.n < (says.talks?.length ?? 0),
      big = typeof w === 'function' || (fresh && !(says.small ?? m.o.small ?? w.length < 4));
    let first = true;
    const count = () => {
      if (first) meet(a.id);
      first = false;
    };
    m.busy = true;
    m.it.on = false;
    /* whoever was talking to you sees that you have turned to somebody else */
    this.now = m;
    m.look(you);
    try {
      if (big) {
        await converse(s, a, w);
        count();
        if (typeof w !== 'function') m.last = [...w].reverse().find((l) => l[0] === a.id)?.[1] ?? m.last;
      } else if (!(await this.chat(m, w as Line[], you, count))) return;
      m.i = 0;
      m.heard.add(mark(w));
      if (fresh) m.done++;
      /* the talk itself may have given them something else to say */
      if (m.says === says) {
        if (fresh) m.n++;
        else m.b++;
      }
      if (fresh) m.o.on?.(m.done);
      this.ask(m, fresh);
    } finally {
      m.busy = false;
      if (this.now === m) this.now = null;
      m.t = m.since = m.nodT = s.t;
      m.eye = 1.8;
      m.rest = 0;
      m.part = !m.next(s.t);
    }
  }
  /**
   * A few lines on the spot. True when all of them have been said; false: you have walked off or turned to somebody else, or the story has begun to speak.
   * A line that has begun is finished, so that you can read it while you walk on, but no new one begins behind your back.
   */
  private async chat(m: Mind, w: Line[], you: Actor, count: () => void) {
    const s = this.s,
      a = m.a,
      yaw = a.faceT ?? a.yaw,
      r = Math.max(FAR, m.it.r + 1),
      far = (k = 1) => s.w !== this.w || flat(a, you.pos) > r * k,
      /* her head turns at once, her body only if you are standing behind her */
      turn = a.an.mode === 'loco' && Math.abs(wrapA(Math.atan2(you.pos.x - a.pos.x, you.pos.z - a.pos.z) - a.yaw)) > 1.75,
      others = new Map<Actor, Actor['lookTgt']>(),
      off = s.hook(() => {
        const L = s.line;
        if (this.now !== m || L?.k !== 2) return;
        if (far(2) || (m.says.bye && m.i < w.length - 1 && far() && L.t > 0.6 && L.lim - L.t > 1)) L.done();
      });
    held.set(a, Infinity);
    if (turn) a.face(you);
    you.lookAt(a);
    try {
      while (m.i < w.length) {
        if ((m.i && far()) || this.now !== m) break;
        const [id, text, how] = w[m.i],
          x = who(id),
          b = s.get(x);
        let said = false;
        if (b && b !== a && b !== you && !others.has(b)) others.set(b, b.lookTgt);
        await s.say(x, text, {
          to: x === a.id ? you : a,
          after: 0.05,
          ...how,
          pri: 1,
          start: () => {
            said = true;
            count();
          },
        });
        /* the story has been talking all the while: this keeps until they are asked again */
        if (!said) return false;
        if (x === a.id) m.last = text;
        m.i++;
      }
      if (m.i < w.length && m.says.bye && this.now === m && !far(3)) {
        off();
        await s.say(a.id, m.says.bye, { pri: 1 });
      }
      return m.i >= w.length;
    } finally {
      off();
      held.set(a, s.t + 1.5);
      if (you.lookTgt === a) you.lookAt(null);
      for (const [b, t] of others) b.lookAt(t);
      if (turn && a.faceT === you.pos) a.face(yaw);
    }
  }
}
const MINDS = new WeakMap<Dir, Minds>();
/** everybody who can be talked to in the level that is open */
export function minds(s: Dir): Minds {
  let M = MINDS.get(s);
  if (!M || M.w !== s.w) MINDS.set(s, (M = new Minds(s)));
  /* a failed try takes away the hooks it has added */
  if (!s.hooks.includes(M.run)) s.hooks.push(M.run);
  return M;
}
/**
 * Somebody you can walk up to. They look up when you come near, nod, and have something to say: see `Says` for the order of it.
 * Once everything is said the prompt goes away for half a minute. Never blocks the scene.
 */
export function talker(s: Dir, a: Actor, talks: Talk[], o: TalkerO = {}) {
  const M = minds(s),
    old = M.all.find((m) => m.a === a);
  if (old) M.drop(old);
  const m = new Mind(a, { talks, after: o.after }, o, s.w);
  m.it.cb = () => s.bg(M.speak(m));
  M.all.push(m);
  return {
    /** say something else from now on */
    set(t: Talk[], after?: string | string[]) {
      m.says = { ...m.says, talks: t, after: after ?? m.says.after };
      m.n = m.i = m.b = m.done = 0;
    },
    /** how many of the talks there have been */
    get done() {
      return m.done;
    },
    /** are they talking to you right now? */
    get busy() {
      return m.busy;
    },
    off() {
      M.drop(m);
    },
  };
}
/** a small choice. Resolves with the number of the answer. It colours a scene; it never closes a door behind you without saying so */
export async function pick(s: Dir, opts: string[], o: { ask?: string; bot?: number } = {}): Promise<number> {
  if (s.fast || s.skipping) {
    await s.wait(0.05);
    return o.bot ?? 0;
  }
  const P = E.player,
    fz = P.frozen,
    was = s.want;
  P.frozen = true;
  s.modal++;
  const want = { k: 'mini' as const, auto: () => ui.chosen?.(o.bot ?? 0) };
  s.want = want;
  try {
    return await s.p<number>((res) => {
      ui.choose(opts, o.ask).then((i) => {
        A.sfx('uiok');
        res(i);
      });
      return () => ui.choose(null);
    });
  } finally {
    s.modal--;
    P.frozen = fz;
    /* whatever the scene was waiting for, it still is */
    if (s.want === want) s.want = was;
  }
}
/** the end of a free afternoon: go somewhere, and only leave when you mean it */
export async function leaveBy(s: Dir, at: any, label: string, o: { goal?: string; ask?: string; yes?: string; no?: string; r?: number } = {}) {
  for (;;) {
    await s.use(at, label, { goal: o.goal, r: o.r, g: '' });
    if ((await pick(s, [o.yes || "Let's go", o.no || 'Not yet'], { ask: o.ask })) === 0) return;
  }
}
