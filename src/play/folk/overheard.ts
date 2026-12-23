// What people say to each other when they think nobody is listening. You hear it in passing: the words hang in the air over whoever says them, the voice is
// the one they always have, nobody waits for you and nothing waits for them. Whoever stops and stares is noticed: they stop, somebody says your name, and
// they go on as soon as you look somewhere else.
//
// `overheard(c, key, what, r)` is one such pair, once in a level. PAIRS is what the town has to say; `ears(s, day)` puts all of it into the street.
import type * as THREE from 'three';
import type { Dir } from '../../story/director';
import type { World } from '../../core/world';
import type { Actor } from '../../actors/actor';
import { VOICE } from '../../actors/cast';
import { A } from '../../core/audio';
import { E } from '../../core/engine';
import { ui } from '../../ui/ui';
import { clamp, V } from '../../core/util';
import { kept } from '../talk';
import type { Day } from './who';
export type Words = [who: string, text: string][];
/** somebody who is in the open level, or undefined */
export const person = (s: Dir, id: string) => {
  const a = s.get(id) as Actor | undefined;
  return a?.root?.parent && a.root.visible ? a : undefined;
};
export interface AloudO {
  /** how loud, 0 to 1 */
  v?: number;
  shout?: boolean;
  dur?: number;
  /** metres above the head */
  up?: number;
  /** seconds the words stay after the voice */
  hang?: number;
}
/** a voice from somewhere: words that hang in the air, and a murmur with the pitch `p`. For somebody you can see take `aloud` */
export function voice(at: THREE.Vector3 | (() => THREE.Vector3), text: string, o: AloudO & { p?: number; pace?: number; who?: string } = {}) {
  const d = o.dur ?? clamp((0.95 + text.length * 0.052) / (o.pace || 1), 1.3, 4.6),
    say = A.say as (p: number, text: string, dur: number, o: object) => unknown,
    from = typeof at === 'function' ? at() : at;
  say.call(A, o.p ?? 1, text, d, { who: o.who, pace: o.pace, pos: from.clone(), aside: !o.shout, shout: o.shout, v: o.v ?? 0.8 });
  /* what is said into a cut belongs to it. What was said before is over */
  return { d, off: ui.heard(text, at, { dur: d + (o.hang ?? 0.5), cut: !!E.cine }) };
}
/** what somebody calls out or says on the side: their voice, their mouth, and the words over their head. Gives back how long it takes, and two ways to end it */
export function aloud(a: Actor, text: string, o: AloudO = {}) {
  const v = VOICE[a.id] as { p: number; pace?: number } | undefined,
    head = V(),
    q = voice(
      () => {
        a.headPos(head);
        head.y += 0.24 + (o.up ?? 0);
        return head;
      },
      text,
      { ...o, p: v?.p, pace: v?.pace, who: a.id },
    );
  a.an.talk = 1;
  return { d: q.d, off: q.off, hush: () => (a.an.talk = 0) };
}
/** who is in the middle of a talk with whom */
const TALKING = new WeakMap<Actor, Actor>();
/** the one somebody is talking to at this moment, if you can hear them */
export const chatting = (a: Actor) => TALKING.get(a);
/** what you are called by somebody who has just seen that you are listening */
const NAME: Record<string, string> = { june: 'June.', toby: 'Toby.', dez: 'Desmond.', ada: 'Chief.', vic: 'Vic.', ray: 'Ray.', wren: 'Hello there.' };
interface Pair {
  key: string;
  what: () => Words;
  /** how near you have to come to the first of them, in metres */
  r: number;
  /** how far apart they may stand and still be talking */
  far: number;
  /** who sees you, and says what. '' says nothing and only nods */
  hello?: [who: string, text?: string];
  i: number;
  /** when the last line of it was said */
  t: number;
  caught: boolean;
}
export interface PairO {
  r?: number;
  far?: number;
  hello?: [who: string, text?: string];
}
/** everything that can be overheard in the level that is open. One of them talks at a time */
class Ears {
  list: Pair[] = [];
  told = new Set<string>();
  now: Pair | null = null;
  /** true: nobody in the street says anything, because something is happening */
  hush = false;
  private with: Actor[] = [];
  /** seconds until the next line */
  private wait = 0;
  private stare = 0;
  private hold = 0;
  private who: { a: Actor; hush(): void; off(): void; t: number } | null = null;
  readonly w: World;
  readonly run = (dt: number) => this.step(dt);
  constructor(readonly s: Dir) {
    this.w = s.w;
  }
  private people(p: Pair) {
    const ids = [...new Set(p.what().map((l) => l[0]))],
      l = ids.map((id) => person(this.s, id));
    return l.every(Boolean) ? l : null;
  }
  /** can these two be heard from here, right now? */
  private near(p: Pair, more = 0) {
    const l = this.people(p),
      you = E.player;
    if (!l || !you.a) return null;
    const d = Math.min(...l.map((a) => Math.hypot(a.pos.x - you.pos.x, a.pos.z - you.pos.z)));
    if (d > p.r + more || Math.abs(l[0].pos.y - you.pos.y) > 2.5) return null;
    for (const a of l) if (kept(a, this.s.t) || a.pos.distanceTo(l[0].pos) > p.far + (more ? 2 : 0) || l.includes(you.a)) return null;
    return { l, d };
  }
  private quiet() {
    const s = this.s;
    return !this.hush && !!E.player.a && !E.cine && !s.modal && !s.line && !s.stealth && !ui.docOpen && E.player.mode !== 'none';
  }
  private stop(p: Pair | null, l?: Actor[] | null) {
    this.who?.hush();
    this.who = null;
    this.now = null;
    this.wait = 2.4;
    for (const a of this.with) TALKING.delete(a);
    this.with = [];
    if (p) for (const a of l || this.people(p) || []) if (a.lookTgt && a.lookTgt !== E.player.a) a.lookAt(null);
  }
  private step(dt: number) {
    const s = this.s;
    if (s.w !== this.w) {
      s.hooks = s.hooks.filter((h) => h !== this.run);
      return;
    }
    if (this.who && (this.who.t -= dt) <= 0) {
      this.who.hush();
      this.who = null;
    }
    this.wait -= dt;
    if (!this.now) {
      if (this.wait > 0 || !this.quiet()) return;
      this.wait = 0.2;
      let best: Pair | null = null,
        d = 99;
      for (const p of this.list) {
        const n = this.near(p);
        /* only from in front of you, or from right beside you: the words are to be seen over somebody's head */
        if (!n || n.d > d) continue;
        const a = n.l[0],
          to = Math.atan2(a.pos.x - E.player.pos.x, a.pos.z - E.player.pos.z);
        if (n.d > 2.2 && Math.cos(to - E.player.cy) < 0.2) continue;
        best = p;
        d = n.d;
      }
      if (!best) return;
      this.now = best;
      this.with = this.people(best);
      this.with.forEach((a, i) => TALKING.set(a, this.with[i ? 0 : 1] || a));
      /* whoever was interrupted long ago begins again */
      if (s.t - best.t > 8) best.i = 0;
      this.stare = this.hold = 0;
      this.wait = 0;
    }
    const p = this.now,
      n = this.near(p, 6);
    if (!n || !this.quiet()) {
      p.t = s.t;
      return this.stop(p, n?.l);
    }
    // ---- somebody stands there and listens
    const you = E.player,
      mid = n.l.reduce((v, a) => v.add(a.pos), V()).multiplyScalar(1 / n.l.length),
      looks = Math.cos(Math.atan2(mid.x - you.pos.x, mid.z - you.pos.z) - you.cy) > 0.72,
      still = Math.hypot(you.vel.x, you.vel.z) < 0.12;
    this.stare = n.d < 2.7 && looks && still && p.i > 0 ? this.stare + dt : Math.max(0, this.stare - dt * 2);
    if (this.hold > 0) {
      /* they wait until you have something else to do */
      if (!looks || !still || n.d > 3.4) this.hold -= dt;
      if (this.hold <= 0) this.wait = 0.5;
      return;
    }
    if (this.wait > 0) return;
    const L = p.what(),
      last = p.i >= L.length;
    if (!last && !p.caught && this.stare > 1.5) {
      p.caught = true;
      this.hold = 1.1;
      const a = (p.hello && person(s, p.hello[0])) || n.l[0];
      for (const x of n.l) x.lookAt(you.a);
      a.do('nod');
      const text = p.hello?.[1] ?? NAME[you.a.id] ?? 'Hi.';
      if (text) this.speak(a, text);
      return;
    }
    if (last) {
      this.told.add(p.key);
      this.list = this.list.filter((q) => q !== p);
      return this.stop(p, n.l);
    }
    const [id, text] = L[p.i],
      a = person(s, id),
      b = person(s, (L[p.i + 1] || L[p.i - 1])[0]);
    a.lookAt(b);
    if (p.i === 0) b.lookAt(a);
    this.wait = this.speak(a, text) + 0.28;
    p.i++;
    p.t = s.t;
  }
  private speak(a: Actor, text: string) {
    this.who?.hush();
    this.who?.off();
    const q = aloud(a, text);
    this.who = { a, hush: q.hush, off: q.off, t: q.d };
    return q.d;
  }
}
const all = new WeakMap<World, Ears>();
/** what can be overheard in the level that is open */
export function hearing(s: Dir) {
  let e = all.get(s.w);
  if (!e) {
    all.set(s.w, (e = new Ears(s)));
    s.hook(e.run);
  }
  return e;
}
/**
 * Two people (or three) who talk to each other, not to the player. Heard once in a level, by whoever comes within `r` metres of one of them while they
 * stand together: `overheard(c, 'gil nora', [['gil', 'Nora.'], ['nora', 'Gil.']])`. No camera, no button, and it can be missed.
 */
export function overheard(c: { s: Dir }, key: string, what: Words | (() => Words), o: number | PairO = {}) {
  const e = hearing(c.s),
    q = typeof o === 'number' ? { r: o } : o;
  if (e.told.has(key) || e.list.some((p) => p.key === key)) return;
  e.list.push({
    key,
    what: typeof what === 'function' ? what : () => what,
    r: q.r ?? 4.5,
    far: q.far ?? Math.max(6, q.r ?? 0),
    hello: q.hello,
    i: 0,
    t: -99,
    caught: false,
  });
}

// ---------- what the town has to say
export interface Told extends PairO {
  days: Day[];
  say: Words;
  /** only then: something has happened, or somebody has been met */
  if?: () => boolean;
}
/**
 * Grown-ups between themselves, and children between themselves: that is where the best lines go. Whoever stands near whom on which day is in their own
 * files; a pair that is never closer than `far` is never heard, and `node tests/town.mjs` says which.
 */
export const PAIRS: Record<string, Told> = {
  // ---- Monday, half past three
  'arvo ma': {
    days: ['mon'],
    say: [
      ['arvo', 'Ma, people need to get to the paint.'],
      ['kivela', 'Then people can go round.'],
    ],
    hello: ['arvo'],
  },
  'forty for what': {
    days: ['mon'],
    say: [
      ['nettie', 'Forty? What for?'],
      ['lorraine', 'One for every house.'],
      ['nettie', "Which one's mine, love?"],
    ],
    hello: ['lorraine'],
  },
  ten: {
    days: ['mon'],
    say: [
      ['ruthie', "There's ten."],
      ['bea', 'He keeps saying *and one*.'],
    ],
    r: 5,
    hello: ['ruthie', 'Hi.'],
  },
  'nine feet': {
    days: ['mon'],
    say: [
      ['sam', 'My dad says they let the lake down nine feet.'],
      ['eino', 'Where does it *go*?'],
    ],
    r: 6,
    far: 7,
    hello: ['sam', 'You want to play?'],
  },
  'what does it draw': {
    days: ['mon'],
    say: [
      ['brandt', 'What does it draw?'],
      ['koski', "Nothing, Otto. That's what's the matter with it."],
    ],
    far: 3.4,
    hello: ['koski'],
  },
  'out of e': {
    days: ['mon'],
    say: [
      ['ines', "I'm out of E's."],
      ['marisol', 'Use a three. Turn it around.'],
      ['ines', 'Is that the algebra?'],
    ],
    hello: ['marisol'],
  },
  'what about now': {
    days: ['mon'],
    say: [
      ['posy', 'Is it dark yet?'],
      ['dunn', "It's half past three."],
      ['posy', 'What about now?'],
    ],
    hello: ['dunn'],
  },
  'nothing for me': {
    days: ['mon'],
    say: [
      ['della', 'Nothing for me?'],
      ['reino', 'You ask me that every day.'],
      ['della', "Every day there's nothing."],
    ],
    r: 6,
    far: 3,
    hello: ['reino'],
  },
  // ---- Tuesday, before it is light: the shore
  'go home': {
    days: ['tue'],
    say: [
      ['toivo', 'Go home, Tauno. Sleep.'],
      ['koski', 'I was up.'],
    ],
  },
  coffee: {
    days: ['tue'],
    say: [
      ['wally', 'Is that coffee?'],
      ['fern', "It was, at four o'clock."],
    ],
    hello: ['fern'],
  },
  // ---- Wednesday: he has been gone since Monday night
  'in the voice': {
    days: ['wed'],
    say: [
      ['ruthie', "My mom says he's just lost."],
      ['bea', 'She said it in the voice.'],
    ],
    r: 5,
    hello: ['ruthie', 'Hi.'],
  },
  'who looks for us': {
    days: ['wed'],
    say: [
      ['parent1', 'What did you tell yours?'],
      ['parent2', "That everybody's out looking."],
      ['parent1', 'Did it help?'],
      ['parent2', "She asked who's looking for *us*."],
    ],
    hello: ['parent1', '...Hello, sweetheart.'],
  },
  'only the sides': {
    days: ['wed'],
    say: [
      ['toivo', 'Same as always?'],
      ['koski', "There isn't any always. There's only the sides."],
    ],
    far: 7,
    hello: ['toivo'],
  },
  'window shut': {
    days: ['wed'],
    say: [
      ['rose', 'Did you hear them calling last night?'],
      ['helmi', 'I had the window shut.'],
      ['rose', 'So you heard them.'],
    ],
    hello: ['rose'],
  },
  rye: {
    days: ['wed'],
    say: [
      ['lou', 'Does your sister want the rye?'],
      ['lempi', "I wouldn't know."],
      ['lou', 'Rye, then.'],
    ],
    hello: ['lempi'],
  },
  'no bike': {
    days: ['wed'],
    say: [
      ['lou', 'No bike?'],
      ['arlo', "My mom's driving me."],
      ['lou', "It's one block."],
      ['arlo', 'I *know*.'],
    ],
    hello: ['arlo', 'Hey.'],
  },
  thermoses: {
    days: ['wed'],
    say: [
      ['tess', 'They had the boats out till four.'],
      ['fern', 'I know. I did the thermoses.'],
    ],
    hello: ['tess'],
  },
  record: {
    days: ['wed'],
    say: [
      ['nora', 'Is that on the record?'],
      ['mayor', 'What did I say?'],
      ['nora', 'Nothing yet.'],
    ],
    r: 7,
    far: 3.4,
    hello: ['mayor'],
  },
  higher: {
    days: ['wed'],
    say: [
      ['connie', 'Higher.'],
      ['kyle', "There isn't any higher."],
      ['connie', 'Then there.'],
    ],
  },
  // ---- Friday: Lantern Night all the same
  'toward lights': {
    days: ['fri'],
    say: [
      ['ostrander', 'Should we even be doing this?'],
      ['curtis', "It's lights. If I was nine, I'd walk toward lights."],
    ],
    hello: ['ostrander'],
  },
  sticking: {
    days: ['fri'],
    say: [
      ['dot', "This ring's sticking."],
      ['kyle', "That's me. I'm sticking."],
    ],
    hello: ['dot'],
  },
  'two hundred and thirty': {
    days: ['fri'],
    say: [
      ['arvo', 'Two hundred and thirty, Ma.'],
      ['kivela', 'It was two thirty-one when we left the house.'],
    ],
    hello: ['arvo'],
  },
  'in the light': {
    days: ['fri'],
    say: [
      ['gil', 'You could stand in the light, Otto.'],
      ['brandt', "Somebody's paying for that."],
    ],
    far: 7,
    hello: ['gil'],
  },
  'which one': {
    days: ['fri'],
    say: [
      ['posy', 'Which one is ours?'],
      ['dunn', "We're new here, honey."],
      ['lorraine', "Pick one. Nobody's living in them."],
    ],
    hello: ['lorraine'],
  },
  // ---- Saturday noon: he is back, and he is standing right there
  'by itself': {
    days: ['sat'],
    say: [
      ['ines', 'It ran by itself, Papá.'],
      ['tomas', "It's old. So do I."],
    ],
    hello: ['ines'],
  },
  'what was it like': {
    days: ['sat'],
    say: [
      ['denny', 'What was it like?'],
      ['sam', "You're not supposed to ask him that."],
      ['denny', 'Okay.'],
      ['denny', '...What do you think it was like, though?'],
    ],
    r: 7,
    far: 8,
    hello: ['sam', "Hi, Toby. We weren't saying anything."],
  },
  famous: {
    days: ['sat'],
    say: [
      ['bea', 'Is he famous?'],
      ['ruthie', "He's nine."],
    ],
    r: 5,
    hello: ['bea', 'Are you famous?'],
  },
  'check him': {
    days: ['sat'],
    say: [
      ['posy', 'Did you check him?'],
      ['dunn', 'Twice, honey. Ears and everything.'],
      ['posy', 'For moths?'],
    ],
    hello: ['posy', 'Hi. Hold still.'],
  },
  collar: {
    days: ['sat'],
    say: [
      ['lempi', "Tell her her collar's up."],
      ['gil', 'I think she heard you.'],
      ['helmi', 'I did *not*.'],
    ],
    hello: ['gil'],
  },
  'the big one': {
    days: ['sat'],
    say: [
      ['arvo', "Ma. That's not out of the big one."],
      ['kivela', 'He was gone five days, Arvo.'],
      ['arvo', "That's not a no."],
    ],
    hello: ['kivela', 'There he is. Look at him.'],
  },
  'somebody cried': {
    days: ['sat'],
    say: [
      ['connie', 'Somebody cried.'],
      ['kyle', 'Somebody had tape on his arm.'],
      ['connie', 'Somebody still does.'],
    ],
    hello: ['kyle', 'Hey, little man.'],
  },
  'i was home': {
    days: ['sat'],
    say: [
      ['tess', 'I knocked at yours on Tuesday. It was all dark.'],
      ['brandt', 'I was home.'],
    ],
    hello: ['tess'],
  },
  // ---- the Friday after
  sugar: {
    days: ['week'],
    say: [
      ['helmi', 'You still take two sugars?'],
      ['lempi', "I stopped in '58!"],
      ['helmi', 'You might have said!'],
    ],
    r: 6,
  },
  'for moths': {
    days: ['week'],
    say: [
      ['ruthie', 'You have to check it for moths.'],
      ['bea', 'Why?'],
      ['ruthie', 'You just *do*.'],
    ],
    r: 5,
    hello: ['ruthie', 'Hi.'],
  },
  'closed one': {
    days: ['week'],
    say: [
      ['wally', 'Did you sleep?'],
      ['lou', 'I closed one.'],
    ],
    hello: ['lou'],
  },
};
/** everything the town has to say to itself on this day */
export function ears(s: Dir, day: Day, o: { not?: string[] } = {}) {
  for (const [k, p] of Object.entries(PAIRS)) if (p.days.includes(day) && !o.not?.includes(k) && (!p.if || p.if())) overheard({ s }, k, p.say, p);
  return hearing(s);
}
