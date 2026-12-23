import { saveSeason, season } from '../play/state';
import * as THREE from 'three';
import { E, settings, store } from '../core/engine';
import type { World, Inter } from '../core/world';
import { A, Loop } from '../core/audio';
import { ui } from '../ui/ui';
import { Actor, type Bike } from '../actors/actor';
import { EPISODE, has, onDay } from '../actors/wardrobe';
import { DAYS, type Day } from '../kit/current';
import { VOICE } from '../actors/cast';
import { Lamplighter } from '../actors/creatures';
import { take } from '../play/album';
import { Prompts } from './prompts';
import { Help, type Hints } from './help';
import { wheels } from '../play/bike';
import { pick } from '../play/talk';
import { lookout, runs, threat } from './stealth';
import '../play/danger.css';
import { clamp, damp, lerp, smooth, wrapA, V, PI } from '../core/util';
import type { Expr } from '../actors/anim';
import type { SayO } from '../core/sound';
import { Acting } from './act';
export class Cancel extends Error {}
export class Fail extends Error {}
export interface Want {
  k: 'reach' | 'use' | 'mini' | 'free';
  p?: THREE.Vector3 | (() => THREE.Vector3);
  r?: number;
  id?: string;
  auto?: () => void;
  ride?: boolean;
}
export interface Scene {
  /** never changes once people have played it: their saved place is kept under this */
  id: string;
  name: string;
  who: string;
  run: (s: Dir) => Promise<void>;
}
export interface Episode {
  n: number;
  title: string;
  date: string;
  blurb: string;
  scenes: Scene[];
  /** "Previously": two to four lines somebody really said, each with the picture kept under that name (see `snap`), if the player has it */
  before?: { who: string; text: string; pic?: string }[];
  /** "Next time": one or two lines from the episode after this one */
  next?: { who: string; text: string }[];
}
/** a conversation that goes on while the player moves (see `chat` in kit.ts) */
export interface Talk extends PromiseLike<void> {
  /** seconds until everything in it has been said */
  left: () => number;
  /** say no more after this line */
  stop: () => void;
  /** nobody will miss it */
  spare?: boolean;
}
/** how long a line stays: long enough to read it */
export const lineTime = (text: string, o: { dur?: number; pace?: number } = {}) =>
  o.dur ?? clamp((0.95 + text.length * 0.056) / (o.pace || 1), 1.5, 7.2) * settings.stay;
export type P3 = THREE.Vector3 | number[] | string;
/** who, what, how */
export type Said = [who: string, text: string, how?: any];
/** one stretch of a dangerous place, about half a minute long: somewhere to start again, and what happens from there */
export interface Step {
  id: string;
  /** where somebody who was caught starts again: a mark, [x, z], [x, y, z], or a function that says so */
  at: P3 | (() => P3);
  /** which way they look there. A mark brings its own */
  yaw?: number;
  /** n counts the tries at this step, from 0. Keep long talk and papers for n === 0 */
  run: (n: number) => Promise<void>;
  /** what somebody says when a try starts again here, in turn (or two people, a line each). Wins over the list for the whole place */
  say?: (Said | Said[])[];
  /** what to do here, in plain words, for whoever has not got any nearer for forty seconds. In turn; without it they hear `say` */
  tip?: (Said | Said[])[];
  /** only the last step needs it: puts everybody where they are when it has been done, for whoever was let through */
  end?: () => void;
}
export interface StepsO {
  /** one short thing said after every failed try, in turn: a line, or a line and an answer */
  say?: (Said | Said[])[];
  /** what a friend offers after two failures at the same step. `then` is said when the offer is taken */
  friend?: { who: string; ask: string; yes?: string; no?: string; then?: Said; radio?: boolean };
  /** what they say after five, when they offer to go on with the story */
  past?: Said;
}
/** what the act of a chase asks for right now, so that a test player can answer it as well as it is able to (tests/danger.mjs) */
export interface Cue {
  /** 'cares' does it right, 'person' a little early or late, 'runs' holds everything down at once */
  play(how: string, R: () => number, dt: number): void;
  /** stand still for the moment */
  busy: boolean;
  /** do not run for the moment */
  slow?: boolean;
  /** go there first, instead of to the goal */
  to?: THREE.Vector3 | null;
}
/** ?fail=1: the test player is caught once in every step and every attempt. ?step=<id>: begin there */
const Q = new URLSearchParams(location.search),
  CLUMSY = Q.has('fail'),
  FROM = Q.get('step');
type ShotO = Parameters<typeof E.move>[0];
/** what a shot is about: a thing, or somebody (then it is their face) */
export type See = THREE.Object3D | Actor;
/** the room it takes up */
export function boxOf(see: See) {
  if (see instanceof Actor) {
    const p = see.headPos(V());
    return new THREE.Box3(V(p.x - 0.12, p.y - 0.16, p.z - 0.12), V(p.x + 0.12, p.y + 0.16, p.z + 0.12));
  }
  see.updateWorldMatrix(true, true);
  return new THREE.Box3().setFromObject(see);
}
/** what somebody has done in a scene that they have not finished (see `errand`) */
export interface Did {
  /** the scene */
  at: string;
  /** the errands */
  l: string[];
  /** who they were, where they stood, in which level */
  who: string;
  p: number[];
  lv: string;
}
/** One running scene. Every wait goes through here so a scene can be cancelled, failed, skipped or fast-forwarded. */
const SKIN = new THREE.Color();
export class Dir {
  w!: World;
  rej = new Set<(e: any) => void>();
  hooks: ((dt: number) => void)[] = [];
  loops: Loop[] = [];
  dead = false;
  skipping = false;
  cine = 0;
  /** everything the scene is waiting for, the newest last: a game or a talk that somebody has begun on the way does not make them forget where they were going */
  private asked: Want[] = [];
  /** what has been done already: nobody can put it back */
  private bygone = new WeakSet<Want>();
  /** what the scene waits for right now. The moth and the automated player go there. `null` says that the newest one is done */
  get want(): Want | null {
    return this.asked[this.asked.length - 1] || null;
  }
  set want(w: Want | null) {
    if (!w || this.bygone.has(w)) this.asked.pop();
    else if (this.asked.includes(w)) this.asked.length = this.asked.indexOf(w) + 1;
    else this.asked.push(w);
  }
  /** this one is done, whatever has been asked for since */
  had(w: Want) {
    this.bygone.add(w);
    this.asked = this.asked.filter((x) => x !== w);
  }
  fast = false;
  modal = 0;
  hold = 0;
  t = 0;
  lamp: Lamplighter | null = null;
  stealth = false;
  lineDone: (() => void) | null = null;
  /** what is being said right now, and how much it matters (see `say`) */
  line: { id: string; pri: number; text: string; t: number; lim: number; done: () => void } | null = null;
  private queue = [0, 0, 0];
  /** until when lines of each rank keep quiet: there is room between two lines of the story, but not for anybody else */
  private quiet = [0, 0, 0];
  goalText = '';
  talkers = new Set<Actor>();
  /** what everybody does while somebody speaks */ readonly act = new Acting();
  private me: (dt: number) => void;
  fails = 0;
  prefix = '';
  near: Inter | null = null;
  failT = 0;
  beats = 0;
  onBeat: ((n: string) => void) | null = null;
  caughtBy = '';
  /** the easier way: guards look less closely, everybody who is after you is slower. Set by `steps` when a friend's offer is taken */
  easy = false;
  /** set by the helpers in play/chase.ts and play/traps.ts while their act is going on */
  cue: Cue | null = null;
  /** the step that is running, for the tests */
  stepAt = '';
  label = '';
  /** the scene's own id */
  id = '';
  /** how many levels this scene has opened so far */
  levels = 0;
  /** called whenever a scene has opened a level (src/play/finds/index.ts puts the hidden things in) */
  static opened: ((s: Dir) => void)[] = [];
  /** which of the things around you the key is for */
  prompts = new Prompts(this);
  /** a word, a thought, a moth: for those who ask, and for those who have been going nowhere */
  help = new Help(this);
  /** conversations that are going on */
  chats = new Set<Talk>();
  /** friends who are riding along */
  pals: Bike[] = [];
  /** how often the player has come off the bike */
  fell = 0;
  /** what has to be put back when the level or the scene ends */
  offs = new Set<() => void>();
  /** nobody jogs in this scene, though it is outdoors and nobody is after them: a night in the fog, a funeral, somebody by the hand */
  stroll = false;
  /** what somebody carries in both hands ('pie'), while they do. `carry` in play/verbs.ts sets it */
  full = '';
  constructor() {
    this.me = (dt) => this.step(dt);
    E.hooks.push(this.me);
    /* everybody can run and crouch, and nobody has a torch, until a scene says otherwise */
    E.player.canRun = E.player.canCrouch = true;
    E.player.canLight = false;
    wheels(this);
    E.player.blockU = null;
  }
  end(e: any = new Cancel()) {
    if (this.dead) return;
    this.dead = true;
    for (const r of [...this.rej]) r(e);
    this.rej.clear();
    E.hooks = E.hooks.filter((h) => h !== this.me);
    for (const l of this.loops) l.stop(0.5);
    this.loops = [];
    this.hooks = [];
    this.tidy();
    E.cine = false;
    E.shot = null;
    E.player.fresh();
    E.fovAdd = 0;
    E.input.cut = E.input.panel = E.input.holds = false;
    E.ff = this.fast ? E.ff : 1;
    ui.clear();
    A.hush();
    A.tension = 0;
  }
  private tidy() {
    for (const f of [...this.offs]) f();
    this.offs.clear();
    this.pals = [];
  }
  private abort(e: any) {
    for (const r of [...this.rej]) r(e);
    this.rej.clear();
  }
  /** for the test players: caught right now, whatever the settings say */
  caught(e: any) {
    this.abort(e);
  }
  /** cancellable promise */
  p<T = void>(f: (res: (v: T) => void) => void | (() => void)): Promise<T> {
    if (this.dead) {
      const z = Promise.reject(new Cancel());
      z.catch(() => 0);
      return z as any;
    }
    const pr = new Promise<T>((res, rej) => {
      let off: any;
      const R = (e: any) => {
        off?.();
        rej(e);
      };
      this.rej.add(R);
      off = f((v) => {
        this.rej.delete(R);
        off?.();
        res(v);
      });
    });
    pr.catch(() => 0);
    return pr;
  }
  bg(p: Promise<any>) {
    p.catch((e) => {
      if (!(e instanceof Cancel) && !(e instanceof Fail)) console.error(e);
    });
  }
  hook(f: (dt: number) => void) {
    this.hooks.push(f);
    return () => {
      this.hooks = this.hooks.filter((h) => h !== f);
    };
  }
  async until(f: () => any, want?: Want): Promise<void> {
    if (want) {
      this.bygone.delete(want);
      this.want = want;
    }
    try {
      await this.p<void>((res) => {
        let done = false;
        const off = this.hook(() => {
          if (!done && f()) {
            done = true;
            res();
          }
        });
        return off;
      });
    } finally {
      if (want) this.had(want);
    }
  }
  wait(s: number): Promise<void> {
    if (this.skipping)
      return this.p((r) => {
        const o = this.hook(() => r());
        return o;
      });
    if (this.fast) s = Math.min(s, 0.12);
    let t = 0;
    return this.p((res) =>
      this.hook((dt) => {
        t += dt;
        if (t >= s || this.skipping) res();
      }),
    );
  }
  /** wait for the next bar line of the music, so that a cut, a lamp or a bell lands on it. `max` seconds at most, and no time at all in a scene that is being skipped */
  beat(max = 2.5): Promise<void> {
    return this.wait(this.fast ? 0 : A.beat(max));
  }
  // ---- world
  /** swap in a level. dispose the last one */
  async level(make: () => World): Promise<World> {
    this.lamp = null;
    this.stealth = false;
    this.tidy();
    this.cue = null;
    E.player.release();
    E.player.blockU = null;
    const w = make();
    this.w = w;
    this.floorY = undefined;
    E.setWorld(w);
    E.player.onStep = (r, p) => A.step(this.w.foot(p), r, undefined, E.player.crouch ? 0.35 : 0.8, shod(E.player.a));
    A.amb(w.env.amb || 'night');
    this.levels++;
    for (const f of Dir.opened) f(this);
    await this.wait(0.01);
    return w;
  }
  /**
   * A place: the name of a mark, a point, [x, y, z], or [x, z] on whatever is there. `floor`: how high the people are who belong there.
   * Then [x, z] is on their floor, and not on the roof over their heads
   */
  pt(p: P3, floor?: number): THREE.Vector3 {
    if (typeof p === 'string') return this.w.at(p);
    if (!Array.isArray(p)) return p;
    if (p.length > 2) return V(p[0], p[1], p[2]);
    const top = this.w.phys.ground(p[0], p[1], 99);
    return V(p[0], floor === undefined || top < floor + 1.2 ? top : this.w.phys.ground(p[0], p[1], floor + 0.75), p[1]);
  }
  /** where the last one was put */
  private floorY?: number;
  /** a point h metres above whatever ground is at x,z */
  up(x: number, z: number, h = 0) {
    return V(x, this.w.phys.ground(x, z, 60) + h, z);
  }
  yawOf(p: P3) {
    return typeof p === 'string' ? this.w.marks[p][3] : 0;
  }
  private day: Day | null = null;
  private worn: Record<string, string> = {};
  /** what people wear in this scene, from here on (whoever is there already keeps what they have on). By itself it is what they wear on the day of the episode.
   * `dress('week')` another day, `dress('night')` or `dress('coat')` everybody who has that, `dress({ june: 'night', wren: 'blanket' })` one or two of them (src/actors/wardrobe.ts) */
  dress(o: string | Record<string, string>) {
    if (typeof o !== 'string') Object.assign(this.worn, o);
    else if (DAYS.includes(o as Day)) {
      this.day = o as Day;
      this.worn = {};
    } else this.worn['*'] = o;
  }
  private clothes(id: string): string[] {
    const d = this.day ?? EPISODE[+this.label.split('.')[0]] ?? 'mon',
      all = this.worn['*'],
      o = this.worn[id] ?? (all && has(id, all) ? all : '');
    return [onDay(id, d), o];
  }
  actor(id: string, at: P3, yaw?: number, look?: any): Actor {
    const p = this.pt(at, this.floorY);
    this.floorY = p.y;
    const a = new Actor(id, look, ...this.clothes(id));
    a.empty();
    a.an.mode = 'loco';
    a.an.expr = 'neutral';
    a.an.hunch = 0;
    a.an.reach = {};
    a.an.gesture = '';
    a.an.crouch = 0;
    a.parentAct = null;
    a.follow = null;
    a.lookAt(null);
    a.root.visible = true;
    a.add(this.w).put(p.x, p.y, p.z, yaw ?? this.yawOf(at));
    a.stepSnd = (r, q) => A.step(this.w.foot(q), r * 0.7, q, 0.5, shod(a));
    return a;
  }
  /** they take each other in their arms, whatever size they are (src/actors/pair.ts). Done when they have; `t`: let go again after so many seconds. `part` ends it, and so does anything else you tell one of them to do */
  async hug(a: Actor, b: Actor, t = 0) {
    a.do('hug', b);
    await this.wait(1.1);
    if (t) {
      await this.wait(t);
      this.part(a);
    }
  }
  part(a: Actor) {
    a.pair?.end();
  }
  get(id: string): Actor | undefined {
    return this.w.actors.find((a: any) => a.id === id);
  }
  /** keep a picture of this moment for "previously" and for the credits */
  snap(id: string, cap?: string) {
    const e = +this.label.split('.')[0] || 0;
    take(e + '.' + id, e, cap);
  }
  /** whoever is being played has a torch from now on (until the end of the scene); `on` switches it on straight away */
  torch(on = true) {
    E.player.canLight = true;
    if (on !== E.player.light) E.player.toggle(on);
  }
  play(a: Actor) {
    /* a playthrough in a hurry is here before they have finished walking in */
    if (this.fast) a.finish();
    /* somebody has come back to an afternoon they had left: they stand where they stood */
    void this.deeds;
    const b = this.back;
    if (b && a.id === b.who && this.w.name + this.levels === b.lv) {
      this.back = null;
      a.put(b.p[0], this.w.phys.ground(b.p[0], b.p[2], b.p[1] + 0.4), b.p[2], b.p[3]);
    }
    E.player.is(a);
    E.player.onStep = (r, p) => A.step(this.w.foot(p), r, undefined, E.player.crouch ? 0.35 : 0.8, shod(E.player.a));
    return a;
  }
  pov(id: string, line: string) {
    const v = VOICE[id];
    const L: any = {
      june: 'June',
      toby: 'Toby',
      dez: 'Dez',
      wren: 'Wren',
      ada: 'Ada',
      vic: 'Vic',
      ray: 'Ray',
      adakid: 'Ada, age 12',
      moose: 'Moose',
    };
    ui.pov(L[id] || v.n, v.c, line);
  }
  loop(n: string, o: any = {}) {
    const l = A.loop(n, o);
    this.loops.push(l);
    return l;
  }
  /** send an actor somewhere; instant when the scene is being skipped */
  walk(
    a: { walk: (to: any, v?: number, nav?: boolean) => Promise<void>; finish: () => void; pos?: THREE.Vector3 },
    to: P3 | THREE.Vector3[],
    v = 1.4,
    nav = true,
  ): Promise<void> {
    const q = Array.isArray(to) && (to[0] as any)?.isVector3 ? to : this.pt(to as P3, a.pos?.y);
    const pr = a.walk(q, v, nav);
    if (this.skipping) a.finish();
    return this.p((res) => {
      pr.then(() => res());
    });
  }
  lights(tag: string, on: boolean) {
    this.w.setLights(tag, on);
  }
  // ---- talk
  /** does a line of this rank have to wait? */
  private waits(pri: number) {
    const L = this.line;
    return !this.skipping && (L ? L.pri !== pri || !pri : this.t < this.quiet[pri] || (!pri && E.cine));
  }
  /** wait for a turn to speak. False: too late, or somebody newer has taken the place in the line */
  private turn(pri: number): Promise<boolean> {
    const n = ++this.queue[pri];
    let t = 0,
      low: Dir['line'] = null,
      end = 0;
    return this.p<boolean>((res) =>
      this.hook((dt) => {
        const L = this.line;
        t += dt;
        if (this.queue[pri] !== n || this.skipping) return res(this.skipping);
        if (L && L.pri < pri) {
          /* something smaller is being said: let them finish the sentence they are in, but not for longer than three seconds */
          if (L !== low) {
            low = L;
            end = this.breath(L);
          }
          if (L.t >= end) L.done();
        } else if (!this.waits(pri)) res(true);
        else if (t > (L ? 4 : 6)) res(false);
      }),
    );
  }
  /**
   * Somebody says a line. `pri` is how much it matters: 2 the story, 1 a conversation the player has started, 0 the street and the radio.
   * A lower one never cuts off a higher one: it waits its turn, and after four seconds it is not said at all. `start` is called when it really is.
   */
  async say(
    id: string,
    text: string,
    o: Pick<SayO, 'borrowed' | 'dev' | 'shout' | 'breathless' | 'aside'> & {
      e?: Expr;
      g?: string;
      to?: Actor | THREE.Vector3;
      dur?: number;
      radio?: boolean;
      whisper?: boolean;
      keep?: boolean;
      name?: string;
      after?: number;
      sad?: boolean;
      pri?: number;
      start?: () => void;
      /** do not wait for anybody to finish */
      now?: boolean;
    } = {},
  ): Promise<void> {
    const pri = o.pri ?? 2,
      cuts = this.cuts;
    while (this.waits(pri)) if (!(await this.turn(pri))) return;
    /* two who matter equally: the second one waits until the first has finished the sentence. Not when somebody shouts, or something is after you */
    if (!this.cine && !this.fast && !this.stealth && !o.now && !o.shout && o.g !== 'yell' && (this.floor.length || this.line?.pri === pri)) {
      await this.next(pri);
      if (this.cine || cuts !== this.cuts) return;
    }
    /* something from before the cut that never got its turn: nobody wants to hear it now */
    if (pri < 2 && cuts !== this.cuts && !this.cine) return;
    const v = VOICE[id] || { n: '', c: '#cfc8ba', p: 1 };
    const g0 = this.get(id) as any,
      a = (g0?.an ? g0 : undefined) as Actor | undefined;
    if (a) {
      if (o.e) a.expr(o.e);
      if (o.g) a.do(o.g);
      if (o.to) a.lookAt(o.to);
    }
    o.start?.();
    if (this.skipping) return this.wait(0);
    this.lineDone?.();
    const d = lineTime(text, { dur: o.dur, pace: (v as any).pace });
    ui.sub(o.name ?? v.n + this.intro(id, v.who), v.c, text);
    A.say(v.p, text, d, { ...o, who: id, pace: (v as any).pace, pos: a && !E.cine ? () => a.headPos() : undefined });
    if (a) {
      a.an.talk = 1;
      this.talkers.add(a);
    }
    if (!this.fast) this.act.line(id, a, o, this.w.actors);
    const me: Dir['line'] = { id, pri, text, t: 0, lim: this.fast ? 0.1 : d, done: () => {} },
      /* for the tests: what was said when, and for how long it could be read */
      book = (globalThis as any).__lines as any[] | undefined,
      note = book && { at: this.label, t: +this.t.toFixed(1), id, pri, text, need: +d.toFixed(2), shown: 0, cine: E.cine, late: cuts !== this.cuts };
    if (note) book.push(note);
    this.line = me;
    let last = true;
    try {
      await this.p<void>((res) => {
        let fin = false;
        const fn = () => {
          if (!fin) {
            fin = true;
            res();
          }
        };
        this.lineDone = me.done = fn;
        return this.hook((dt) => {
          if (ui.docOpen || ui.holding) return;
          me.t += dt;
          if (me.t >= me.lim || this.skipping || (this.cine > 0 && me.t > 0.25 && (E.input.hit.has('use') || E.input.hit.has('skip')))) fn();
        });
      });
    } finally {
      /* another line may have begun in the meantime: then the words on the screen are not ours any more */
      last = this.line === me;
      if (note) note.shown = +me.t.toFixed(2);
      if (last) this.line = null;
      for (let q = 0; q < Math.max(pri, 1); q++) this.quiet[q] = this.t + (o.after ?? 0.16) + 0.35;
      if (a && (last || this.line?.id !== id)) {
        a.an.talk = 0;
        this.talkers.delete(a);
      }
    }
    if (last) {
      if (me.t < d * 0.9) A.hush();
      ui.subOff();
    }
    if (!this.skipping) await this.wait(o.after ?? 0.16);
  }
  /** those who have something to say while somebody else is speaking, in the order in which they opened their mouths */
  private floor: object[] = [];
  private async next(pri: number) {
    const me = {},
      t0 = this.t;
    let L: Dir['line'] = null,
      end = 0;
    this.floor.push(me);
    try {
      await this.until(() => {
        if (this.cine || this.skipping || this.t - t0 > 9) return true;
        if (this.floor[0] !== me) return false;
        if (!this.line || this.line.pri !== pri) return true;
        if (this.line !== L) end = this.breath((L = this.line), 4);
        return L!.t >= end;
      });
    } finally {
      this.floor.splice(this.floor.indexOf(me), 1);
    }
  }
  /**
   * Something has happened, and what people were talking about does not matter any more: every conversation is over after the sentence that is on.
   * For the moment when you find the right lamp, not for a cut (a cut does it by itself)
   */
  hush() {
    for (const c of this.chats) c.stop();
  }
  /** ", from the diner": who somebody is, on their first two lines in the first two scenes they speak in. Nobody can keep forty names apart at once */
  private intros = new Map<string, number>();
  private intro(id: string, who?: string) {
    if (!who) return '';
    let left = this.intros.get(id);
    if (left === undefined) {
      const n = (season.heard ??= {})[id] || 0;
      left = n < 2 ? 2 : 0;
      if (n < 2) {
        season.heard[id] = n + 1;
        saveSeason();
      }
    }
    this.intros.set(id, Math.max(0, left - 1));
    return left > 0 ? ', ' + who : '';
  }
  async lines(...l: [string, string, any?][]) {
    for (const [i, t, o] of l) await this.say(i, t, o || {});
  }
  /** seconds until everybody has said what they have to say, one conversation after the other */
  get talkLeft() {
    let l = 0;
    for (const c of this.chats) l += c.left();
    return l;
  }
  /**
   * You are there, and nobody has anything left to say: for the end of a walk or a ride with somebody. No longer than `max` seconds.
   * `await s.go(...); await s.talkDone();` and no line is ever lost because somebody was quick
   */
  async talkDone(max = 12) {
    if (this.fast) return;
    const t0 = this.t;
    /* nothing is asked of anybody any more: there is only listening left */
    if (this.reached && this.reached === this.goalText && this.talkLeft > 0.5) this.goal('');
    await this.until(() => this.t - t0 > max || (!this.chats.size && !ui.speaking));
  }
  /** where the sentence that is being said right now is over: not in the middle of a word, and `max` seconds from now at the latest */
  private breath(L = this.line, max = 3) {
    if (!L) return 0;
    const at = [...L.text.matchAll(/[.!?…]\s/g)].map((m) => (L.lim * (m.index + 1)) / L.text.length).find((q) => q > L.t + 0.2);
    return L.lim - L.t < max - 0.5 ? L.lim : Math.min(at ?? L.lim, L.t + max);
  }
  bark(id: string, text: string, o: any = {}) {
    this.bg(this.say(id, text, o));
  }
  // ---- cutscenes
  /** how many cuts there have been, short looks at something (`keep`) not counted. A line that a cut broke off, or that was still waiting for its turn, is not said any more */
  cuts = 0;
  /**
   * The game shows something, the player watches. Whoever is talking finishes the sentence first, unless somebody is after you or `now` is set
   * (and the whole conversation, when less than five seconds of it are left), and then every conversation is over: nobody goes on with something from before the cut. If the rest of it matters, write `await s.talkDone()` before the cut.
   * `keep`: only a short look at something, the talk goes on afterwards (`inspect` does that)
   */
  async cut(f: () => Promise<void>, o: { skip?: boolean; bars?: boolean; now?: boolean; keep?: boolean } = {}) {
    const first = !this.cine;
    if (first && !o.keep) {
      /* a conversation that is all but over may end: the last line is often the one it was all about */
      if (!o.now && !this.stealth && !this.fast && this.chats.size && this.talkLeft < 5) await this.talkDone(6);
      for (const c of this.chats) c.stop();
    }
    /* the street does not get to finish: the story waits for nobody who only wanted to say something */
    if (first && !o.now && !this.stealth && !this.fast && this.line?.pri) {
      const L = this.line,
        end = this.breath(L, 4);
      await this.until(() => this.line !== L || L.t >= end);
    }
    if (first && !o.keep) this.cuts++;
    this.cine++;
    E.cine = true;
    /* the street falls silent when the story begins to speak, and so does whoever was in the middle of something. Only a shout may run on into it */
    if (first && this.line && (this.line.pri < 2 || !(o.now || this.stealth))) this.line.done();
    if (o.bars !== false) ui.bars(true);
    ui.quiet(true);
    ui.goal('');
    ui.prompt(null);
    ui.povOff();
    const P = E.player;
    P.vel.set(0, 0, 0);
    if (P.a) P.a.speed = 0;
    let h = 0;
    const canSkip = o.skip !== false;
    const off = this.hook((dt) => {
      if (!canSkip || this.skipping) return;
      const d = E.input.down.has('skip');
      h = d ? h + dt : Math.max(0, h - dt * 3);
      ui.skipRing(clamp(h / 0.75));
      if (h > 0.75) {
        this.skipping = true;
        ui.skipRing(0);
        ui.subOff();
        A.hush();
        ui.fade(1, 0.15);
        E.shot?.done();
        this.lineDone?.();
        for (const a of this.w?.actors || []) a.finish();
      }
    });
    try {
      await f();
    } finally {
      off();
      ui.skipRing(0);
      this.cine--;
      if (!this.cine) {
        E.cine = false;
        E.shot = null;
        E.pool.face.i = 0;
        ui.bars(false);
        ui.quiet(false);
        ui.goal(this.goalText);
        P.curD = P.dist * 0.7;
        for (const a of this.talkers) if (a.an) a.an.talk = 0;
      }
      if (this.skipping && !this.cine) {
        this.skipping = false;
        if (!this.dead) ui.fade(0, 0.6);
      }
    }
  }
  /**
   * `see`: what the words are about while this shot is on. It is what the camera looks at (unless `look` says otherwise), and without a `fov` of its own
   * the picture is made so narrow that the thing fills a good third of the height. With CAMS=1 the playthrough lists every shot that shows too little of it
   */
  shot(o: Partial<ShotO> & { from: any; look?: any; see?: See; /** soft light on whatever is being looked at */ glow?: number }): Promise<void> {
    if (this.skipping) return this.wait(0);
    E.pool.face.i = 0;
    const q: any = { ...o };
    for (const k of ['from', 'to', 'look', 'lookTo']) if (q[k] && typeof q[k] === 'string') q[k] = this.w.at(q[k]);
    if (o.see) {
      const b = boxOf(o.see),
        c = b.getCenter(V()),
        z = b.getSize(V()),
        f = q.to || q.from,
        d = Array.isArray(f) ? V(f[0], f[1], f[2]).distanceTo(c) : f.distanceTo(c);
      q.look ??= c;
      q.fov ??= clamp((Math.atan(Math.max(z.y, Math.max(z.x, z.z) * 0.55) / 0.42 / 2 / d) * 360) / PI, 12, 50);
      if ((globalThis as any).__cams) this.proof(o.see, q);
    }
    if (o.glow) {
      const v = (x: any) => (Array.isArray(x) ? V(x[0], x[1], x[2]) : x) as THREE.Vector3;
      this.lit(v(q.look), v(q.from), o.glow, 0.55);
    }
    return this.p((res) => {
      this.bg(E.move(q).then(() => res()));
    });
  }
  /** for the tests: how much of the height of the picture shows what this shot is about, at its beginning and at its end */
  private proof(see: See, q: any) {
    const at = this.t,
      vec = (x: any) => (Array.isArray(x) ? V(x[0], x[1], x[2]) : x.clone()) as THREE.Vector3,
      off = this.hook(() => {
        off();
        const root = see instanceof Actor ? see.root : see,
          c = new THREE.PerspectiveCamera(q.fov ?? 38, 16 / 9, 0.05, 200),
          ray = new THREE.Raycaster(),
          mine = (o: THREE.Object3D | null) => {
            for (; o; o = o.parent) if (o === root) return true;
            return false;
          },
          share = (from: THREE.Vector3, look: THREE.Vector3, fov: number) => {
            c.fov = fov;
            c.updateProjectionMatrix();
            c.position.copy(from);
            c.lookAt(look);
            c.updateMatrixWorld();
            const b = boxOf(see),
              p = V(),
              side = V(1, 0, 0).applyQuaternion(c.quaternion).setY(0).normalize(),
              z = b.getSize(V()),
              m = b.getCenter(V());
            let lo = 9,
              hi = -9;
            for (let y = 0; y <= 6; y++)
              for (const x of [-0.3, 0, 0.3]) {
                p.copy(m)
                  .addScaledVector(side, x * Math.max(z.x, z.z))
                  .setY(lerp(b.min.y, b.max.y, y / 6));
                const d = p.distanceTo(from),
                  n = p.clone().project(c);
                if (n.z > 1 || Math.abs(n.x) > 1 || Math.abs(n.y) > 1) continue;
                ray.set(from, p.clone().sub(from).normalize());
                ray.camera = c;
                ray.far = d;
                const h = ray.intersectObject(this.w.scene, true).find((k) => {
                  const o = k.object as any;
                  return o.visible && (o.isMesh || o.isSkinnedMesh) && !o.material?.transparent && !mine(o);
                });
                if (h && h.distance < d - 0.12) continue;
                lo = Math.min(lo, n.y);
                hi = Math.max(hi, n.y);
              }
            return hi > lo ? (hi - lo) / 2 : 0;
          },
          a = share(vec(q.from), vec(q.look), q.fov ?? 38),
          z = share(vec(q.to || q.from), vec(q.lookTo || q.look), q.fovTo ?? q.fov ?? 38);
        if (Math.max(a, z) < 0.25)
          (globalThis as any).__cams.push(
            `${this.label} t=${at.toFixed(1)} shows ${see instanceof Actor ? see.id : see.name || 'the thing'} over ${Math.round(Math.max(a, z) * 100)} % of the height: it should be 25`,
          );
      });
  }
  private clampCam(at: THREE.Vector3, c: THREE.Vector3) {
    const d = c.clone().sub(at),
      L = d.length();
    d.normalize();
    const f = this.w.phys.ray(at, d, L + 0.15, true);
    return at.clone().addScaledVector(d, Math.max(0.35, Math.min(L, f - 0.15)));
  }
  /** is anybody else standing in the way of this shot, or right where the camera would be? */
  private blocked(from: THREE.Vector3, at: THREE.Vector3, but: Actor[]) {
    const dx = at.x - from.x,
      dz = at.z - from.z,
      L = Math.hypot(dx, dz) || 1;
    for (const o of this.w.actors as Actor[]) {
      if (but.includes(o) || !o.root.visible) continue;
      const h = o.headPos();
      if (from.y > h.y + 0.34) continue;
      for (const q of [o.pos, h]) {
        const t = clamp(((q.x - from.x) * dx + (q.z - from.z) * dz) / (L * L), 0, Math.max(0, 1 - 0.3 / L));
        if (Math.hypot(from.x + dx * t - q.x, from.z + dz * t - q.z) < (t * L < 0.5 ? 0.36 : 0.24)) return true;
      }
    }
    return false;
  }
  /** the first of these camera spots with a clear view; the one that was asked for if none has */
  private clear(at: THREE.Vector3, but: Actor[], spots: (() => THREE.Vector3)[], min: number, what: string) {
    const first = spots[0]();
    if (!this.blocked(first, at, but)) return first;
    for (const f of spots.slice(1)) {
      const c = f();
      if (c.distanceTo(at) >= min && !this.blocked(c, at, but)) {
        (globalThis as any).__cams?.push(`${this.label} t=${this.t.toFixed(1)} ${what}: moved`);
        return c;
      }
    }
    (globalThis as any).__cams?.push(`${this.label} t=${this.t.toFixed(1)} ${what}: STILL BLOCKED`);
    return first;
  }
  /** close-up. ang: 0 = dead ahead of the face, + = their left side */
  /** where somebody's face is pointing: mostly their body, turned towards whatever they are looking at */
  gaze(a: Actor) {
    const F = a.faceT as any,
      Y = F == null ? a.yaw : typeof F === 'number' ? F : Math.atan2(F.x - a.pos.x, F.z - a.pos.z),
      t = a.lookTgt;
    if (!t) return Y;
    const q = t instanceof Actor ? t.pos : t;
    const w = wrapA(Math.atan2(q.x - a.pos.x, q.z - a.pos.z) - Y);
    return Y + clamp(w, -1.2, 1.2) * 0.78;
  }
  /** a soft light just off the lens, so nobody's face is lost in a dark room */
  /** darker skin gets a stronger fill and very pale skin a softer one, the way a good camera crew would do it */
  private skin(...a: Actor[]) {
    let k = 0;
    for (const q of a) {
      const c = SKIN.set(q.look.skin || '#e0b090'),
        l = 0.3 * c.r + 0.6 * c.g + 0.1 * c.b;
      k = Math.max(k, lerp(2.3, 1, smooth(0.03, 0.3, l)) * lerp(1, 0.66, smooth(0.45, 0.75, l)));
    }
    return k;
  }
  private lit(H: THREE.Vector3, from: THREE.Vector3, k = 1, d = 0.8) {
    const f = E.pool.face,
      D = from.clone().sub(H);
    D.y = 0;
    const L = D.length() || 1;
    D.multiplyScalar(1 / L);
    f.p.set(H.x + D.x * d + D.z * d * 0.62, H.y + 0.34, H.z + D.z * d - D.x * d * 0.62);
    f.i = 1.5 * k * E.pool.faceK;
    f.r = 2.6 + d * 1.2;
  }
  /** hold somebody's head in frame when they nod, lean or straighten up, but never chase them when they walk off */
  private steady(a: Actor) {
    const H = a.headPos().clone(),
      off = V(),
      q = V();
    return {
      ride: () => {
        q.copy(a.headPos()).sub(H);
        if (q.length() < 0.42) off.lerp(q, 1 - Math.exp(-3.2 * E.dt));
        return off;
      },
      track: () => off,
    };
  }
  close(a: Actor, o: { ang?: number; d?: number; h?: number; fov?: number; dur?: number; push?: number; dy?: number; range?: number } = {}) {
    const H = a.headPos(),
      g = o.ang ?? 0.42,
      gz = this.gaze(a),
      d = o.d ?? 1.05,
      spot =
        (k: number, m = d) =>
        () =>
          this.clampCam(H, V(H.x + Math.sin(gz + k) * m, H.y + (o.h ?? 0), H.z + Math.cos(gz + k) * m));
    const from = this.clear(
        H,
        [a],
        [
          spot(g),
          spot(-g),
          spot(g * 0.35),
          spot(-g * 0.35),
          spot(g + Math.sign(g || 1) * 0.35),
          spot(-g - Math.sign(g || 1) * 0.35),
          spot(g, d * 0.72),
          spot(-g, d * 0.72),
        ],
        d * 0.66,
        'close ' + a.id,
      ),
      to = H.clone().lerp(from, 1 - (o.push ?? 0.1)),
      L = H.clone().setY(H.y - (o.dy ?? 0.045));
    const r = this.shot({
      from,
      to,
      look: L,
      fov: o.fov ?? 30,
      dur: o.dur ?? 6,
      ease: 'lin',
      dof: 1,
      range: o.range ?? 0.9,
      hand: 0.5,
      ...this.steady(a),
    });
    this.lit(H, from, this.skin(a));
    return r;
  }
  /** two people; side picks which side of the line */
  two(
    a: Actor,
    b: Actor,
    o: { side?: number; d?: number; h?: number; fov?: number; dur?: number; slide?: number; dof?: number; tilt?: number } = {},
  ) {
    const p = a.headPos(),
      q = b.headPos(),
      m = p.clone().add(q).multiplyScalar(0.5),
      dx = q.x - p.x,
      dz = q.z - p.z,
      L = Math.hypot(dx, dz) || 1,
      s = o.side ?? 1,
      tl = o.tilt ?? 0.4,
      ct = Math.cos(tl),
      st = Math.sin(tl),
      fv = o.fov ?? 34;
    const k = Math.tan((fv * PI) / 360) * Math.max(1, E.cam.aspect),
      d = Math.max(o.d ?? 1.9, (L * ct * 0.5 + 0.36) / k + L * st * 0.5, (Math.abs(p.y - q.y) * 0.5 + 0.42) / (Math.tan((fv * PI) / 360) * 0.8));
    const nx = (-dz / L) * s,
      nz = (dx / L) * s,
      ax = (-dx / L) * st + nx * ct,
      az = (-dz / L) * st + nz * ct;
    const c = V(m.x + ax * d, m.y + (o.h ?? 0.05), m.z + az * d);
    let from = this.clampCam(m, c),
      dA = from.distanceTo(m);
    const shut = this.blocked(from, m, [a, b]);
    if (dA < d * 0.8 || shut) {
      const c2 = V(m.x - (dx / L) * st * d + (dz / L) * s * ct * d, c.y, m.z - (dz / L) * st * d - (dx / L) * s * ct * d),
        f2 = this.clampCam(m, c2),
        d2 = f2.distanceTo(m),
        open = shut && d2 > d * 0.6 && !this.blocked(f2, m, [a, b]);
      if (shut) (globalThis as any).__cams?.push(`${this.label} t=${this.t.toFixed(1)} two ${a.id}, ${b.id}: ${open ? 'moved' : 'STILL BLOCKED'}`);
      if (open || (d2 > dA + 0.3 && !shut)) {
        from = f2;
        dA = d2;
      }
    }
    const sl = dA < d * 0.95 ? 0.05 : (o.slide ?? 0.16),
      fv2 = clamp((Math.atan((Math.tan((fv * PI) / 360) * d) / Math.max(0.7, dA)) * 360) / PI, fv, 62);
    const R = this.shot({
      from: from.clone().add(V((dx / L) * sl, 0, (dz / L) * sl)),
      to: from.clone().add(V((-dx / L) * sl, 0, (-dz / L) * sl)),
      look: m.clone().setY(m.y - 0.12),
      fov: fv2,
      dur: o.dur ?? 7,
      ease: 'lin',
      dof: o.dof ?? 0.7,
      range: 1.8,
    });
    this.lit(m, from, 1.9 * Math.sqrt(this.skin(a, b)), 1.25);
    return R;
  }
  /** over a's shoulder onto b */
  over(a: Actor, b: Actor, o: { s?: number; fov?: number; dur?: number; d?: number; push?: number } = {}) {
    const p = a.headPos(),
      q = b.headPos(),
      D = q.clone().sub(p).setY(0),
      L = D.length() || 1;
    D.normalize();
    let s = o.s ?? 1;
    const side = (k: number) => () =>
        this.clampCam(
          p,
          p
            .clone()
            .addScaledVector(D, -(o.d ?? 0.7))
            .add(V(D.z * k * 0.44, 0, -D.x * k * 0.44))
            .setY(p.y + 0.08),
        ),
      one = side(s)(),
      from = this.clear(q, [a, b], [() => one, side(-s)], 0.5, 'over ' + a.id + ' to ' + b.id);
    if (from !== one) s = -s;
    const n = V(D.z * s, 0, -D.x * s),
      W = from.distanceTo(q);
    const R = this.shot({
      from,
      to: from.clone().lerp(q, o.push ?? 0.05),
      look: q
        .clone()
        .addScaledVector(n, -0.1)
        .setY(q.y - 0.08),
      fov: o.fov ?? clamp((Math.atan(0.52 / W) * 360) / PI, 16, 34),
      dur: o.dur ?? 6,
      ease: 'lin',
      dof: 1,
      range: 0.9 + L * 0.12,
      ...this.steady(b),
    });
    this.lit(q, from, this.skin(b));
    return R;
  }
  async fadeOut(d = 0.6) {
    ui.fade(1, this.fast ? 0 : d);
    await this.wait(d);
  }
  async fadeIn(d = 0.8) {
    if (!this.skipping) ui.fade(0, this.fast ? 0 : d);
    await this.wait(d * 0.4);
  }
  async note(t: string, s = '', d = 3.2) {
    if (this.skipping) return;
    ui.note(t, s);
    await this.wait(d);
    ui.noteOff();
    await this.wait(0.8);
  }
  async title(ep: Episode) {
    ui.ept(ep.title, `Episode ${['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'][ep.n]}. ${ep.date}`);
    A.sfx('bell', { v: 0.4 });
    await this.wait(4);
    ui.eptOff();
    await this.wait(0.8);
  }
  // ---- keeping the place inside a scene
  /** when the last `mark` was reached, by the engine's clock */
  markT = 0;
  /** where to begin when this scene is started again: the last `mark` that was reached in it, or '' */
  from = '';
  private book: Did | null = null;
  private back: Did | null = null;
  /** what has been done here on an earlier evening. Only somebody who goes on where they stopped (`from`) has done anything */
  private get deeds() {
    if (!this.book) {
      const d = progress.did,
        old = this.from && d?.at === this.id;
      if (old && d.who) this.back = d;
      this.book = old ? { ...d, l: [...d.l] } : { at: this.id, l: [], who: '', p: [], lv: '' };
    }
    return this.book;
  }
  /** keep this place inside the scene. Whoever comes back later finds it in `s.from`, and the scene has to know what to do with it */
  mark(id: string) {
    void this.deeds;
    this.from = progress.mark = id;
    this.markT = E.t;
    if (!this.fast) save();
  }
  /** has this errand been done, today or on an earlier evening? */
  did(id: string) {
    return this.deeds.l.includes(id);
  }
  /** everything that can be done gets done, for a playthrough that wants to see it all (`?bot=1&see=all`) */
  everything = false;
  /**
   * One thing out of several in a free afternoon: `await s.errand('bulb', async () => {...})`. It is done once and kept with the place, together with
   * where the player stands. Whoever closes the computer and comes back finds it done: `f` is left out, and only `after` is called, which is called
   * both times and puts the world as it is afterwards (the bulb in her hand, the ladder gone). True when it has just been done.
   * The cut at the beginning of such a scene is an errand too: `await s.errand('in', () => s.cut(...))`
   */
  async errand(id: string, f: () => Promise<void> | void, after?: () => void): Promise<boolean> {
    const b = this.deeds;
    if (b.l.includes(id)) {
      after?.();
      if (!this.cine) ui.fade(0, 0.8);
      return false;
    }
    await f();
    b.l.push(id);
    const P = E.player;
    if (P.a && P.mode === 'foot') {
      b.who = P.a.id;
      b.lv = this.w.name + this.levels;
      b.p = [P.pos.x, P.pos.y, P.pos.z, P.yaw].map((v) => +v.toFixed(2));
    }
    progress.did = b;
    this.mark(id);
    after?.();
    return true;
  }
  // ---- play
  /** the goal that has been reached already, while its words are still on the screen */
  private reached = '';
  /** `list`: a slip of paper with things to cross out, for a free afternoon. Say it again with the same title when something has changed */
  goal(t: string, list?: { t: string; done?: boolean; n?: number; of?: number }[]) {
    this.goalText = t;
    this.reached = '';
    (ui.goal as (t: string, list?: any[]) => void).call(ui, t, list);
  }
  /**
   * What helps with the goal that is on now, from a nudge to plain directions: `s.hints('dez', 'Behind the counter.', 'The grey box.', 'Hold it down.')`.
   * 'me' is a thought. Without any, people tell themselves something. `go`, `use` and `all` take the same as `hints: ['dez', ...]`
   */
  hints(...h: Hints) {
    this.help.set(h);
  }
  /** walk somewhere */
  async go(t: string | null, at: P3 | (() => THREE.Vector3), r = 1.6, o: { ride?: boolean; hints?: Hints } = {}) {
    if (t !== null) this.goal(t);
    if (o.hints) this.hints(...o.hints);
    const f = typeof at === 'function' ? at : () => p,
      p = typeof at === 'function' ? V() : this.pt(at);
    await this.until(
      () => {
        const q = f(),
          u = E.player.pos;
        return Math.hypot(q.x - u.x, q.z - u.z) < r && Math.abs(q.y - u.y) < 2.4 && !E.cine;
      },
      { k: 'reach', p: f, r, ride: o.ride },
    );
    this.reached = this.goalText;
  }
  /** interact with something once */
  async use(
    at: P3,
    label: string,
    o: { r?: number; goal?: string; id?: string; hold?: number; keep?: boolean; h?: number; g?: string; hints?: Hints } = {},
  ) {
    if (o.goal) this.goal(o.goal);
    if (o.hints) this.hints(...o.hints);
    const p = this.pt(at).clone();
    if (typeof at === 'string' || (Array.isArray(at) && at.length < 3)) p.y += o.h ?? 1;
    const id = o.id || 'u' + label;
    try {
      await this.p<void>((res) => {
        this.w.use(id, p, label, () => res(), { r: o.r ?? 1.7, hold: o.hold, must: true });
        const want: Want = { k: 'use', p, r: (o.r ?? 1.7) * 0.75, id };
        this.want = want;
        return () => this.had(want);
      });
    } finally {
      if (!o.keep) this.w.unuse(id);
    }
    this.reached = this.goalText;
    if (o.g !== '' && E.player.a) {
      E.player.a.do(o.g || (p.y - E.player.pos.y < 0.55 ? 'low' : 'reach'));
    }
  }
  /**
   * Something you may do and never have to: the hint moth and the automated player leave it alone, and the scene goes on without it.
   * Runs once, or as often as you like with `again`; `hands`: not while something is being carried. Gives back a function that takes it away
   */
  side(
    at: P3,
    label: string,
    f: () => Promise<void> | void,
    o: { r?: number; h?: number; id?: string; again?: boolean; hold?: number; hands?: boolean } = {},
  ) {
    const p = this.pt(at).clone(),
      w = this.w,
      id = o.id || `side ${label} ${p.x.toFixed(1)},${p.z.toFixed(1)}`;
    if (typeof at === 'string' || (Array.isArray(at) && at.length < 3)) p.y += o.h ?? 1;
    const it = w.use(
      id,
      p,
      label,
      () => {
        it.on = false;
        this.bg(
          (async () => {
            try {
              await f();
            } finally {
              /* a moment later, so that one press is never two */
              if (o.again) this.bg(this.wait(0.6).then(() => void (it.on = true)));
              else w.unuse(id);
            }
          })(),
        );
      },
      { r: o.r ?? 1.7, hold: o.hold },
    );
    it.hands = o.hands;
    return () => w.unuse(id);
  }
  /** any order: use every one of these */
  async all(
    items: { at: P3; label: string; f?: () => Promise<void> | void; r?: number; h?: number }[],
    goal?: (n: number) => string,
    o: { hints?: Hints } = {},
  ) {
    let n = items.length;
    const left = new Set(items.map((_, i) => i)),
      say = () => {
        /* the last one is done: 'One more' must not stay up there */
        if (goal) this.goal(n ? goal(n) : '');
        if (o.hints) this.hints(...o.hints);
      };
    say();
    while (left.size) {
      const i = await this.p<number>((res) => {
        const ids: string[] = [];
        for (const k of left) {
          const it = items[k],
            p = this.pt(it.at).clone();
          if (typeof it.at === 'string' || (Array.isArray(it.at) && it.at.length < 3)) p.y += it.h ?? 1;
          const id = 'all' + k;
          ids.push(id);
          this.w.use(id, p, it.label, () => res(k), { r: it.r ?? 1.7, must: true });
        }
        const u = E.player.pos;
        const best = [...left]
          .map((k) => ({ k, p: this.w.inter.find((x) => x.id === 'all' + k)!.p }))
          .sort((a, b) => a.p.distanceTo(u) - b.p.distanceTo(u))[0];
        const want: Want = { k: 'use', p: best.p, r: 1.2, id: 'all' + best.k };
        this.want = want;
        return () => {
          ids.forEach((d) => this.w.unuse(d));
          this.had(want);
        };
      });
      left.delete(i);
      n--;
      say();
      const it = items[i];
      if (E.player.a) E.player.a.do('reach');
      await it.f?.();
    }
  }
  async doc(o: Parameters<typeof ui.doc>[0]) {
    if (this.fast || this.skipping) return this.wait(0.05);
    E.player.frozen = true;
    this.modal++;
    try {
      await this.p<void>((res) => {
        ui.doc(o).then(() => res());
      });
    } finally {
      this.modal--;
      E.player.frozen = this.modal > 0;
    }
  }
  async mini<T>(m: { run(): Promise<T>; auto(): void; stop(): void }): Promise<T> {
    this.modal++;
    const fz = E.player.frozen;
    E.player.frozen = true;
    const w: Want = { k: 'mini', auto: () => m.auto() };
    this.want = w;
    E.player.vel.set(0, 0, 0);
    try {
      return await this.p<T>((res) => {
        m.run().then(res);
      });
    } finally {
      m.stop();
      this.modal--;
      E.player.frozen = fz;
      this.had(w);
    }
  }
  // ---- danger
  /** do something a little later, in the game's own time: a test runs thirty times as fast as a person plays */
  private later(sec: number, f: () => void) {
    let t = 0;
    const off = this.hook((dt) => {
      if ((t += dt) >= sec) {
        off();
        f();
      }
    });
  }
  /** black for a second, and the glass as clean as before the try. `clean` runs once it is dark */
  private async again(clean?: () => void) {
    const P = E.player;
    this.fails++;
    this.stealth = false;
    this.want = null;
    this.cue = null;
    this.modal = 0;
    ui.goal('');
    ui.hintOff();
    ui.mini(null);
    ui.subOff();
    if (this.caughtBy !== 'kind') A.sfx('fail', { v: 0.7 });
    ui.fade(1, 0.25);
    await this.wait(0.27);
    this.cine = 0;
    E.cine = false;
    E.shot = null;
    E.pool.face.i = 0;
    E.fovAdd = 0;
    ui.bars(false);
    ui.quiet(false);
    A.tension = 0;
    clean?.();
    if (P.hidden) P.hide(null);
    P.crouch = false;
    P.lookTgt = null;
    P.camLock = null;
    P.vel.set(0, 0, 0);
    /* whatever was there before the try is still there. It keeps still for as long as it is dark: a friend may have something to say first */
    if (this.lamp) this.lamp.still = true;
    await this.wait(0.75);
  }
  /** the next try: nothing could catch them in the dark, from now on it can */
  private begin() {
    this.failT = 0;
    E.player.frozen = false;
    if (this.lamp) this.lamp.still = false;
  }
  /**
   * Takes note of everything in the level. What it gives back takes away whatever has been added since (people, lights, prompts, loops,
   * things in the scene) and puts the player's own switches back
   */
  private since() {
    const w = this.w,
      P = E.player,
      hooks = new Set(this.hooks),
      loops = new Set(this.loops),
      lamp = this.lamp,
      keep = <T>(a: T[]) => {
        const had = new Set(a);
        return (b: T[]) => b.filter((x) => had.has(x));
      },
      kids = new Set(w?.scene.children),
      ups = keep(w?.ups || []),
      upd = keep(w?.update || []),
      lights = keep(w?.lights || []),
      inter = keep(w?.inter || []),
      actors = keep(w?.actors || []),
      hides = keep(w?.hides || []),
      zones = keep(w?.zones || []),
      dyn = keep(w?.phys.dyn || []),
      cols = w?.phys.cols.length || 0,
      sw = { canRun: P.canRun, canCrouch: P.canCrouch, canLight: P.canLight, slow: P.slow, maxV: P.maxV, autoV: P.autoV },
      at = { lead: P.lead, pathLock: P.pathLock, camLock: P.camLock, blockU: P.blockU },
      folk = ((w?.actors || []) as Actor[])
        .filter((a) => a.an)
        .map((a) => ({ a, p: a.pos.clone(), yaw: a.yaw, follow: a.follow, look: a.lookTgt, par: a.parentAct, mode: a.an.mode, expr: a.an.expr }));
    return () => {
      this.hooks = this.hooks.filter((h) => hooks.has(h));
      for (const l of this.loops) if (!loops.has(l)) l.stop(0.3);
      this.loops = this.loops.filter((l) => loops.has(l));
      this.talkers.clear();
      Object.assign(P, sw, at);
      /* a set-up that opens the level again has nothing to clean */
      if (!w || this.w !== w) return;
      for (const c of [...w.scene.children])
        if (!kids.has(c)) {
          c.removeFromParent();
          c.traverse((o: any) => o.geometry && !o.geometry.userData.keep && o.geometry.dispose());
        }
      w.ups = ups(w.ups);
      w.update = upd(w.update);
      w.lights = lights(w.lights);
      w.inter = inter(w.inter);
      w.actors = actors(w.actors);
      w.hides = hides(w.hides);
      w.zones = zones(w.zones);
      w.phys.dyn = dyn(w.phys.dyn);
      for (const c of w.phys.cols.slice(cols)) c.off = true;
      /* people who were there before stand where they stood */
      for (const f of folk) {
        const a = f.a;
        a.path = [];
        a.faceT = null;
        a.parentAct = f.par;
        a.an.reach = {};
        a.an.crouch = 0;
        a.an.mode = f.mode;
        a.expr(f.expr as Expr);
        a.lookAt(f.look as any);
        a.put(f.p.x, f.p.y, f.p.z, f.yaw);
        a.follow = f.follow;
      }
      this.lamp = lamp;
    };
  }
  /** ?fail=1: be caught once, a moment after the player has the controls. Gives back a function that calls it off */
  private clumsy() {
    if (!CLUMSY) return () => {};
    let t = 0;
    const off = this.hook((dt) => {
      if (!E.cine && !this.modal && E.player.mode !== 'none' && (t += dt) > 0.5) {
        off();
        this.abort(new Fail());
      }
    });
    return off;
  }
  /** run a dangerous stretch; being caught fades out and starts it again. For anything longer than half a minute use `steps` */
  async attempt(f: (n: number) => Promise<void>) {
    /* what was running before a try stays; whatever a failed try has added goes, or it would still be there next time round */
    const hooks = new Set(this.hooks),
      loops = new Set(this.loops);
    for (let n = 0; ; n++) {
      const off = n ? () => {} : this.clumsy();
      try {
        await f(n);
        off();
        this.stealth = false;
        return;
      } catch (e) {
        if (!(e instanceof Fail) || this.dead) throw e;
        await this.again(() => {
          this.hooks = this.hooks.filter((h) => hooks.has(h));
          for (const l of this.loops) if (!loops.has(l)) l.stop(0.3);
          this.loops = this.loops.filter((l) => loops.has(l));
        });
        this.begin();
        if (n) this.later(1, () => this.tooHard(n + 1));
        this.later(0.35, () => ui.fade(0, 0.6));
      }
    }
  }
  /** the way out of it, for whoever is caught again and again: one key, if the glass has one for that */
  private tooHard(n: number) {
    const u = ui as any;
    if (settings.story || this.fast) return;
    if (u.tooHard) u.tooHard(n);
    else ui.hint([['pause', 'Too hard? Settings, Difficulty: Story. Nothing catches you there']], 9);
  }
  /**
   * A dangerous place in short steps. `set` puts people, guards and doors where they are when a try begins at the step called `from`; it runs
   * before the first try and after every failed one, and everything it (or a step) has added to the level is taken away again before that.
   * Finished steps stay finished: somebody who is caught is back at the `at` of the step they were in, about two seconds later.
   * `p` is that place. Let something be different from the second try on (n > 0): the guard at the other end, somebody gone for coffee.
   * The level has to be open already
   */
  async steps(set: (from: string, n: number, p: THREE.Vector3) => Promise<void> | void, list: Step[], o: StepsO = {}) {
    const clean = this.since(),
      tries = list.map(() => 0),
      P = E.player;
    let k = Math.max(0, FROM ? list.findIndex((l) => l.id === FROM) : 0),
      fresh = true,
      said = 0,
      offered = false,
      jumped = k > 0;
    /** the next short thing somebody has to say about this step */
    const word = (st: Step, n: number, own = st.say) => {
      const l = own ? own[n % own.length] : o.say?.[said++ % o.say.length];
      return l && ((Array.isArray(l[0]) ? l : [l]) as Said[]);
    };
    let tips = 0;
    try {
      while (k < list.length) {
        const st = list[k],
          n = tries[k];
        this.stepAt = st.id;
        let off = () => {},
          idle = () => {};
        try {
          if (fresh) {
            this.begin();
            const at = typeof st.at === 'function' ? st.at() : st.at,
              p = this.pt(at).clone();
            await set(st.id, n, p);
            const a = P.a;
            if (a && P.mode === 'foot' && (n || jumped)) {
              const yaw = st.yaw ?? (typeof at === 'string' ? this.yawOf(at) : a.yaw);
              a.put(p.x, p.y, p.z, yaw);
              P.yaw = P.cy = yaw;
              P.cp = 0.1;
              P.vel.set(0, 0, 0);
            }
            fresh = jumped = false;
            if (n) {
              this.later(0.1, () => ui.fade(0, 0.6));
              const l = !offered && word(st, n - 1);
              if (l) this.later(0.7, () => this.bg(this.lines(...l)));
              if (n > 2) this.later(4, () => this.tooHard(n));
            } else if (offered) this.later(0.1, () => ui.fade(0, 0.6));
            offered = false;
          }
          if (!n) off = this.clumsy();
          idle = this.standing(() => word(st, tips++, st.tip || st.say));
          await st.run(n);
          off();
          idle();
          tips = 0;
          k++;
        } catch (e) {
          idle();
          if (!(e instanceof Fail) || this.dead) throw e;
          fresh = true;
          tries[k]++;
          await this.again(clean);
          /* twice in the same place: somebody offers to make it easier, in the dark, where nothing can happen meanwhile */
          if (tries[k] === 2 && !this.easy) offered = await this.offer(o.friend);
          /* five times: nobody has to do this. The story goes on where the next step begins */
          if (tries[k] > 4 && (tries[k] - 5) % 3 === 0 && (k + 1 < list.length || st.end) && (await this.past(o.past))) {
            offered = jumped = true;
            if (++k === list.length) {
              this.begin();
              st.end!();
              ui.fade(0, 0.6);
            }
          }
        }
      }
    } finally {
      this.stealth = false;
      this.easy = false;
      this.stepAt = '';
    }
  }
  /** nobody has got any nearer for forty seconds: somebody says the next thing they know about this place, and after a while the one after that */
  private standing(word: () => Said[] | null | undefined | false) {
    let best = 1e9,
      goal = '',
      to: THREE.Vector3 | null = null,
      t = 0;
    return this.hook((dt) => {
      const w = this.want,
        p = (w?.p ? (typeof w.p === 'function' ? w.p() : w.p) : null) as THREE.Vector3 | null,
        q = E.player.pos,
        d = p ? Math.hypot(p.x - q.x, p.z - q.z) : 0;
      if (E.cine || this.modal || this.failT || this.fast || ui.docOpen) return;
      if (goal !== this.goalText || d < best - 2 || (p && (!to || to.distanceTo(p) > 3))) {
        goal = this.goalText;
        to = p?.clone() || null;
        best = d;
        t = 0;
      }
      if ((t += dt) < 40 || this.line) return;
      t = -5;
      const l = word();
      if (l) this.bg(this.lines(...l.map(([a, b, h]) => [a, b, { ...h, pri: 1 }] as Said)));
    });
  }
  /** nobody is made to do the same half minute for ever: go on with the story, or once more. Whoever says nothing goes on */
  private async past(l?: Said) {
    if (this.fast) return false;
    ui.root.classList.add('indark');
    try {
      if (l) await this.say(...l);
      let t = 0;
      const off = this.hook((dt) => {
        if ((t += dt) > 14) ui.chosen?.(0);
      });
      const i = await pick(this, ['Go on with the story', 'Once more']);
      off();
      return i === 0;
    } finally {
      ui.root.classList.remove('indark');
    }
  }
  /** a friend asks whether they should make it easier. Without a friend it just gets easier. True if somebody has said something */
  private async offer(f: StepsO['friend']) {
    if (!f || this.fast) {
      this.easy = true;
      return false;
    }
    ui.root.classList.add('indark');
    try {
      await this.say(f.who, f.ask, { radio: f.radio, after: 0.1 });
      /* nobody has to know what a choice is: after a while the kind answer is taken for you */
      let t = 0;
      const off = this.hook((dt) => {
        if ((t += dt) > 14) ui.chosen?.(0);
      });
      const i = await pick(this, [f.yes || 'Yes, please', f.no || "I've nearly got it"]);
      off();
      this.easy = i === 0;
      if (this.easy && f.then) await this.say(...f.then);
    } finally {
      ui.root.classList.remove('indark');
    }
    return true;
  }
  /**
   * Somebody has been caught: a moment to see it, black for a second, and on from the last place to start again.
   * With `show` that moment is yours: a neighbor who walks somebody home is not a fright.
   */
  fail(why = '', show?: () => Promise<void>) {
    if (this.failT || this.dead || settings.story || this.fast) return;
    this.caughtBy = why;
    this.failT = 1;
    E.player.frozen = true;
    const over = () => this.abort(new Fail());
    if (show) {
      this.bg(show().then(over, over));
    } else if (why === 'lamp' && this.lamp) {
      const L = this.lamp;
      L.reachK = 1;
      A.sfx('lamphunt', { v: 0.9 });
      E.shake = 2;
      const a = E.player.a;
      if (a) {
        a.expr('scared');
        a.do('cover');
      }
      const h = L.head.getWorldPosition(V());
      E.cine = true;
      const p = E.player.pos.clone();
      this.bg(
        E.move({
          from: E.cam.position.clone(),
          to: p.clone().add(V(Math.sin(L.yaw) * 0.5, 0.9, Math.cos(L.yaw) * 0.5)),
          look: h,
          lookTo: h,
          fov: 50,
          fovTo: 72,
          dur: 0.75,
          ease: 'in',
          hand: 3,
          dof: 0,
        }),
      );
      this.later(0.7, () => {
        ui.fade(1, 0.12, '#fff1d6');
        this.later(0.22, over);
      });
    } else {
      A.sfx('sting', { v: 0.7 });
      E.shake = 0.6;
      this.later(0.42, over);
    }
  }
  /**
   * The Lamplighter, with the rules it always keeps (docs/handbook/danger.md). `state: 'hunt'` starts a chase: it has seen you, however far
   * away it is. Leave `run` out and its speed follows the distance: close behind somebody who runs well, on top of somebody who stops
   */
  hunter(
    o: {
      at?: P3;
      yaw?: number;
      state?: Lamplighter['state'];
      /** a speed of its own instead of the one that follows yours */
      run?: number;
      walk?: number;
      sight?: number;
      patrol?: P3[];
      /** how many seconds it stands as a lamp at each point of its round */
      rest?: number;
      /** never loses you: for a chase that ends at a door */
      keen?: boolean;
    } = {},
  ) {
    const P = E.player;
    let L = this.lamp;
    if (!L || L.w !== this.w) {
      L = new Lamplighter(this.w);
      this.w.ups.push((dt) => {
        /* they may have asked for that a moment ago */
        if (settings.story) L!.safe = true;
        L!.update(dt);
        /* a glow at the edge while it is still making up its mind */
        if (this.stealth && L!.vis && !E.cine && (L!.state === 'lure' || L!.state === 'search') && L!.seeT > 0.08 && !P.hidden)
          threat(clamp(L!.seeT / 0.8) * 0.55, 0.3, V(L!.pos.x, L!.pos.y + 2.4, L!.pos.z));
      });
      this.lamp = L;
      this.roomFor(L);
      L.onStep = (p) => {
        A.sfx('lampstep', { p, v: 1.1, ref: 5 });
        const d = p.distanceTo(P.pos);
        if (d < 9) E.shake = Math.max(E.shake, 0.22 * (1 - d / 9));
      };
      const head = () => V(L!.pos.x, L!.pos.y + 2.5, L!.pos.z);
      L.onState = (s) => {
        if (s === 'hunt') {
          A.sfx('lamphunt', { p: head(), v: 1.1, ref: 9 });
          A.tension = 1;
        } else if (s === 'search') {
          /* unfolding to walk on is a smaller sound than being called */
          A.sfx('lampwake', { p: head(), v: L!.heard ? 0.8 : 0.45, ref: 7 });
          A.tension = L!.heard ? 0.5 : 0.25;
        } else if (s === 'stun') A.sfx('lampstun', { p: head(), v: 1, ref: 8 });
        else A.tension = 0;
      };
      /* the sounds a player learns: a flicker when it has noticed something, three taps while it counts, and the fold: it has lost you */
      L.onBeat = (b, n) => {
        const p = head();
        if (b === 'notice') A.sfx('bulbping', { p, v: 0.7, ref: 7 });
        else if (b === 'count' && n) A.sfx('lamptap', { p, v: 1, ref: 8, r: 0.94 + 0.06 * n });
        else if (b === 'heed' && n) /* somebody counts, and it taps along, under its breath */ A.sfx('lamptap', { p, v: 0.4, ref: 6, r: 0.8 });
        else if (b === 'peer') A.sfx('strain', { p, v: 0.8, ref: 5 });
        else if (b === 'fold') A.sfx('lamplose', { p, v: 1, ref: 10 });
        else if (b === 'trip') {
          A.sfx(n ? 'thud' : 'trip', { p, v: 1.1, ref: 10 });
          if (n) E.shake = 1.1;
        }
      };
      L.onCatch = () => this.fail('lamp');
      L.hidden = () => !!P.hidden;
      L.quiet = () => (P.a && P.a.speed < 0.15 ? 0.1 : P.crouch ? 0.5 : 1);
      L.lit = () => P.light;
    }
    lookout(this);
    L.show(true);
    L.target = P.a?.root || null;
    L.safe = settings.story || this.fast;
    L.runV = o.run ?? 3.9;
    L.pace = o.run === undefined ? () => runs() : null;
    L.ease = this.easy ? 0.85 : 1;
    L.keen = !!o.keen;
    L.rest = o.rest ?? 0;
    L.walkV = o.walk ?? 1.5;
    L.sight = o.sight ?? (o.state === 'hunt' ? 60 : 13);
    L.patrol = (o.patrol || []).map((p) => this.pt(p));
    L.pi = 0;
    L.seeT = o.state === 'hunt' ? 1.5 : 0;
    L.grace = o.state === 'hunt' ? 5 : 0;
    L.still = false;
    L.saw = 99;
    L.heard = null;
    L.reachK = 0;
    L.stun = 0;
    if (o.at) {
      const p = this.pt(o.at);
      L.put(p.x, p.z, o.yaw ?? this.yawOf(o.at), p.y);
    }
    L.last.copy(P.pos);
    L.state = 'script';
    L.set(o.state || 'post');
    this.stealth = true;
    return L;
  }
  /**
   * Somebody who runs is seen from behind, and that is where the thing is. It never stands between them and the glass: the picture comes
   * closer until the coat is behind it
   */
  private roomFor(L: Lamplighter) {
    const P = E.player,
      c = E.cam,
      v = V(),
      R = 0.95;
    let k = 0;
    const f = (dt: number) => {
      if (this.dead || E.world !== L.w) return void (E.late = E.late.filter((x) => x !== f));
      if (E.cine || !L.vis || P.mode !== 'foot' || P.hidden) return void (k = 0);
      c.getWorldDirection(v);
      const h = Math.hypot(v.x, v.z) || 1,
        x = v.x / h,
        z = v.z / h,
        /* where it is, seen from the glass: `d` ahead, `o` to the side; and how far ahead the one who runs is */
        d = (L.pos.x - c.position.x) * x + (L.pos.z - c.position.z) * z,
        o = (L.pos.x - c.position.x) * z - (L.pos.z - c.position.z) * x,
        me = (P.pos.x - c.position.x) * x + (P.pos.z - c.position.z) * z,
        /* its legs are longer than its coat is wide: more room the faster it comes */
        end = Math.abs(o) < R ? d + Math.sqrt(R * R - o * o) + 0.6 * smooth(1, 3, L.speed) : 0,
        need = d < me && end > 0 ? Math.max(0, Math.min(end, me - 0.45)) : 0;
      k = damp(k, need, need > k ? 16 : 2.6, dt);
      if (k < 0.01) return;
      c.position.addScaledVector(v, k / h);
      if (me - k > 0.6 || !P.a) return;
      P.a.root.visible = false;
    };
    E.late.push(f);
  }
  // ---- every frame
  private step(dt: number) {
    /* Space skips a cutscene. In a menu, and whenever nothing is running, it is one more key for "use" */
    E.input.cut = this.cine > 0 && !E.paused;
    E.input.panel = this.modal > 0;
    if (E.paused) return;
    this.t += dt;
    for (const h of [...this.hooks]) h(dt);
    if (this.dead || !this.w) return;
    this.act.step(dt, this.w.actors);
    const P = E.player,
      i = E.input,
      w = this.w;
    P.jog = !this.stealth && !this.stroll && !w.env.deep && !(w.here ? w.here.interior : w.env.interior);
    this.prompts.step(dt);
    // the thing with the lamp
    const L = this.lamp;
    if (L && L.vis && L.w === w && this.stealth && !E.cine) {
      const d = L.pos.distanceTo(P.pos),
        hot = L.hot,
        v = L.state === 'hunt' ? clamp(1.15 - d / 22, 0.3, 1) : L.state === 'search' ? clamp(0.75 - d / 20) * 0.6 + clamp(L.seeT) * 0.4 : 0;
      if (v > 0.01) {
        const q = V(L.pos.x, L.pos.y + 2.4, L.pos.z).project(E.cam),
          bk = q.z > 1;
        ui.threat(v, hot, bk ? 1 - clamp(q.x * 0.5 + 0.5) : clamp(q.x * 0.5 + 0.5), 0.5);
      }
      P.lookTgt = d < 11 && L.state !== 'post' ? V(L.pos.x, L.pos.y + 2.3, L.pos.z) : null;
      const a = P.a;
      if (a && !E.cine) {
        const s =
          L.state === 'hunt'
            ? 'scared'
            : L.state === 'search'
              ? 'worried'
              : a.an.expr === 'scared' || a.an.expr === 'worried'
                ? 'neutral'
                : a.an.expr;
        a.an.expr = s as Expr;
        a.an.tired = L.state === 'hunt' ? 1 : damp(a.an.tired, 0, 0.5, dt);
      }
      if (P.noise > 0.5 && P.a && P.a.speed > 3) L.hear(P.pos, P.noise * 0.75);
    } else if (P.mode !== 'none' && !E.cine) P.lookTgt = null;
    this.help.step(dt);
  }
}
/** Where the player is. `at` and `seen` are scene ids; `ep` and `sc` are worked out from them when the game starts (see `settle`). */
/* saves from the first version have no `v` at all, so anything without one counts as 1 and is translated by `settle` */
export const progress = store.get('progress', {
  v: 1,
  at: '',
  ep: 1,
  sc: 0,
  seen: [] as string[],
  done: false,
  /** a place inside the scene `at` (see `Dir.mark`) */
  mark: '',
  /** the errands that have been done in it (see `Dir.errand`) */
  did: null as Did | null,
});
export const save = () => store.set('progress', progress);
/** the season had 37 scenes when saves still went by number */
const FIRST: Record<string, string> = {
  '1.0': 'last-goodnight',
  '1.1': 'road-into-the-lake',
  '1.2': 'beat-the-lamps',
  '1.3': 'three-plates',
  '1.4': 'a-shortcut',
  '1.5': 'twelve-past-three',
  '2.0': 'fourteen-hours',
  '2.1': 'toast',
  '2.2': 'three-gardens',
  '2.3': 'midnight-to-six',
  '3.0': 'one-coat-hanger',
  '3.1': 'three-bearings',
  '3.2': 'shoreline-road',
  '3.3': 'on-the-line',
  '3.4': 'third-plate',
  '4.0': 'somebody-elses-house',
  '4.1': 'thirty-five-octobers',
  '4.2': 'grade-six',
  '4.3': 'you-got-old',
  '5.0': 'key-card',
  '5.1': 'man-with-the-clipboard',
  '5.2': 'the-sum',
  '5.3': 'seventy-yards',
  '6.0': 'live-for-once',
  '6.1': 'quarter-moon',
  '6.2': 'tidy',
  '6.3': 'very-small-dog',
  '7.0': 'normal-amount-of-nice',
  '7.1': 'under-the-blanket',
  '7.2': 'hour-nobody-counts',
  '8.0': 'thirty-yards',
  '8.1': 'somebody-wrote-sorry',
  '8.2': 'if-you-can-hear-this',
  '8.3': 'facing-the-front',
  '8.4': 'goodnight-again',
  '8.5': 'real-ones-have-moths',
  '8.6': 'everybodys-home',
};
/** find the saved place again, also when scenes have been added before it since */
export function settle(all: Episode[]) {
  if (progress.v !== 2) {
    progress.at = FIRST[progress.ep + '.' + progress.sc] || '';
    progress.seen = progress.seen.map((k) => FIRST[k]).filter(Boolean);
    progress.v = 2;
  }
  progress.ep = clamp(progress.ep, 1, all.length);
  progress.sc = 0;
  for (const P of all)
    P.scenes.forEach((S, i) => {
      if (S.id === progress.at) ((progress.ep = P.n), (progress.sc = i));
    });
}
/** what somebody has on their feet: every shoe has its own step (core/sound/steps.ts) */
const shod = (a?: Actor | null) => ({ who: a?.id, shoe: (a?.look?.shoes?.t ?? 'sneaker') as any });
