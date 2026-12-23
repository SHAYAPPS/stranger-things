// What everybody does while somebody says something. The head goes with the word that carries the weight, a question tilts it, "no" shakes it;
// whoever listens looks up a moment later, nods at the end of a clause now and then, and catches a little of the feeling.
// Dir.say tells it about every line. Nothing here has to be written in a scene, and whatever a scene sets itself always wins:
// `e:` and `expr` the face, `g:` and `do` the hands, `to:` and `lookAt` the eyes.
import * as THREE from 'three';
import { E } from '../core/engine';
import { A } from '../core/audio';
import { speech, type Cue } from '../core/speech';
import { clamp, wrapA } from '../core/util';
import { Actor } from '../actors/actor';
import type { Expr } from '../actors/anim';

/** what a feeling does to whoever watches it, and how much of it */
const CATCH: Partial<Record<Expr, [Expr, number]>> = {
  happy: ['happy', 0.42],
  smirk: ['happy', 0.2],
  sad: ['worried', 0.5],
  worried: ['worried', 0.45],
  scared: ['worried', 0.7],
  angry: ['surprised', 0.22],
  surprised: ['focused', 0.5],
  tender: ['tender', 0.5],
  tears: ['tender', 0.6],
  relieved: ['relieved', 0.45],
  proud: ['happy', 0.3],
  doubtful: ['focused', 0.4],
  sour: ['worried', 0.2],
};
/** faces nobody nods with */
const DEAF = new Set<Expr>(['scared', 'angry', 'asleep', 'tears', 'still']);
interface Ear {
  a: Actor;
  /** seconds until they have noticed */ in: number;
  /** seconds until they look at somebody else for a moment */ look: number;
}
interface Line {
  e?: Expr;
  g?: string;
  to?: Actor | THREE.Vector3;
  radio?: boolean;
  dev?: string;
  whisper?: boolean;
  shout?: boolean;
  borrowed?: boolean;
}
const at = new THREE.Vector3();
const rnd = () => Math.random();

export class Acting {
  private id = '';
  private a: Actor | undefined;
  private o: Line = {};
  private cues: Cue[] = [];
  private n = 0;
  private long = false;
  private ears: Ear[] = [];
  private hand: 'L' | 'R' | 'both' = 'R';
  /** who said something last, and when */ private last: { a: Actor; t: number } | null = null;
  /** seconds since the last line was over */ private over = 9;
  private to: Actor | null = null;
  /** can the two see each other's faces? */
  private meets(a: Actor, b: Actor, far: number) {
    return a !== b && b.root.visible && b.root.parent && Math.abs(a.pos.y - b.pos.y) < 2 && a.pos.distanceTo(b.pos) < far;
  }
  /** a line begins. `cast`: everybody who is there */
  line(id: string, a: Actor | undefined, o: Line, cast: Actor[]) {
    const L = A.said(id),
      far = E.cine ? 6 : 3.8;
    this.id = id;
    this.a = a?.root.visible ? a : undefined;
    this.o = o;
    this.cues = L ? speech(L.p) : [];
    this.n = 0;
    this.long = (L?.p.end ?? 0) > 3.2;
    this.over = 0;
    const from = this.a,
      device = o.radio || !!o.dev;
    let to = o.to instanceof Actor ? o.to : null;
    const near = from ? cast.filter((b) => (b as any).isActor && this.meets(from, b, far)) : [];
    if (from) {
      /* `to:` belongs to this line: when somebody else speaks afterwards, the eyes may go there */
      if (to) from.lineTgt = to;
      const free = !from.lookTgt || from.lookTgt === from.lineTgt;
      if (!to && free && !device && !(o.to as any)) {
        /* to whoever spoke last, or to whoever is nearest in front of them */
        const p = this.last && E.t - this.last.t < 12 && near.includes(this.last.a) ? this.last.a : null;
        to = p || near.filter((b) => this.ahead(from, b) < 1.9).sort((x, y) => from.pos.distanceTo(x.pos) - from.pos.distanceTo(y.pos))[0] || null;
        if (to) from.soft = { a: to, k: 0.92 };
      } else if (device && free) from.soft = null;
      from.an.echo = null;
      from.an.face.fresh();
      const m = from.an.manner,
        v = rnd();
      this.hand = v < 0.62 ? m.side : v < 0.8 ? 'both' : m.side === 'L' ? 'R' : 'L';
      if (o.whisper) from.an.stir('sag', 1, Math.max(1.5, (L?.p.end ?? 1.5) + 0.4));
      if (o.shout) from.an.stir('lean', 1.2);
    }
    this.to = to;
    this.ears = near
      .filter(
        (b) =>
          !['lie', 'doze'].includes(b.an.mode) && b.an.expr !== 'asleep' && !(b.an.busy && b !== to && !E.cine && from!.pos.distanceTo(b.pos) > 2.4),
      )
      .map((b) => ({ a: b, in: (b === to ? 0.1 : 0.16) + rnd() * 0.26, look: 1.6 + rnd() * 3 }));
    this.last = from ? { a: from, t: E.t } : null;
  }
  /** how far somebody has to turn the head to see somebody else */
  private ahead(a: Actor, b: Actor) {
    return Math.abs(wrapA(Math.atan2(b.pos.x - a.pos.x, b.pos.z - a.pos.z) - a.yaw));
  }
  /** once per picture, for everybody who is there */
  step(dt: number, cast: Actor[]) {
    const L = this.id ? A.said(this.id) : undefined;
    if (L) while (this.n < this.cues.length && this.cues[this.n].t <= L.t) this.play(this.cues[this.n++]);
    if (L && L.t < L.p.end) this.over = 0;
    else this.over += dt;
    const from = this.a;
    for (const e of this.ears) {
      const b = e.a;
      if (e.in > 0) {
        if ((e.in -= dt) > 0 || !from) continue;
        this.hear(b, from);
      }
      /* the third one looks from one to the other */
      if (this.to && this.to !== b && from && (e.look -= dt) < 0 && this.over < 0.1) {
        e.look = 3 + rnd() * 3;
        if (b.soft?.a === from) b.soft = { a: this.to, k: 0.8, t: 0.8 + rnd() * 0.7, then: from };
      }
    }
    /* silence: the eyes go back to where they were */
    if (this.over > (E.cine ? 3.6 : 1.4) && (this.ears.length || from)) {
      for (const b of cast) if (b.soft && b.soft.t === undefined) b.soft = null;
      for (const b of cast) if (b.an?.echo) b.an.echo = null;
      this.ears = [];
      this.a = undefined;
      this.id = '';
    }
  }
  private hear(b: Actor, from: Actor) {
    const far = this.ahead(b, from),
      me = b === E.player.a;
    /* the one who is being played looks where the camera looks, unless the friend is in front */
    if (far < (me && !E.cine ? 1.5 : 2.2)) b.soft = { a: from, k: me && !E.cine ? 0.75 : 0.92 };
    const e = this.o.e || (from.an.expr !== 'neutral' ? from.an.expr : undefined),
      c = e && CATCH[e];
    b.an.echo = c ? [c[0], c[1] * (0.8 + 0.4 * rnd())] : null;
    if (this.o.shout) b.an.face.raise = [0.9, 0.5];
  }
  /** a moment in the line that somebody answers to with the body */
  private play(c: Cue) {
    const a = this.a;
    if (a) this.speak(a, c);
    if (!['comma', 'end', 'ask', 'cry', 'dots', 'loud'].includes(c.k)) return;
    for (const { a: b, in: wait } of this.ears) {
      if (wait > 0 || DEAF.has(b.an.expr)) continue;
      const m = b.an.manner.head,
        to = this.to === b;
      if (c.k === 'ask') {
        if (to) b.an.face.raise = [0.5, 0.7];
      } else if (c.k === 'loud') {
        if (rnd() < 0.3) b.an.face.raise = [0.4, 0.4];
      } else if (rnd() < (to ? 0.4 : 0.24)) b.an.stir('nod', (0.45 + 0.35 * rnd()) * m, 0.55, 0.08 + 0.3 * rnd());
      else if (rnd() < 0.3) b.an.face.wink();
    }
  }
  private speak(a: Actor, c: Cue) {
    const an = a.an,
      m = an.manner,
      F = an.face,
      grave = an.expr === 'sad' || an.expr === 'tears' || an.expr === 'still';
    const beat = (k: number) => {
      if (an.gesture || an.mode === 'bike' || rnd() > m.hands * 1.15) return;
      const v = k * clamp(0.45 + 0.6 * m.hands) * (grave ? 0.45 : 1);
      if (this.hand !== 'R') an.stir('handL', v, 0.65 + 0.35 * rnd());
      if (this.hand !== 'L') an.stir('handR', v * (this.hand === 'both' ? 0.9 : 1), 0.65 + 0.35 * rnd());
      if (rnd() < 0.2) this.hand = this.hand === 'both' ? m.side : 'both';
    };
    switch (c.k) {
      case 'loud':
        F.flare = 1;
        F.raise = [0.55, 0.24];
        an.stir('nod', 0.85 * m.head);
        beat(1);
        break;
      case 'word':
        F.flare = Math.max(F.flare, 0.35);
        an.stir('nod', (0.26 + 0.24 * rnd()) * m.head);
        beat(0.55);
        break;
      case 'no':
        an.stir('shake', (c.alone ? 0.9 : 0.36) * m.head, c.alone ? 0.95 : 0.7);
        break;
      case 'yes':
        an.stir('yes', 0.75 * m.head, 0.75);
        break;
      case 'ask':
        an.stir('tilt', (a.an.seed > 0.5 ? 1 : -1) * m.head, 1.3);
        F.raise = [0.6, 0.75];
        break;
      case 'cry':
        an.stir('lean', 0.7);
        F.flare = 1;
        break;
      case 'dots':
        if (c.d > 0.2) F.aside = [(a.an.seed > 0.5 ? 1 : -1) * (0.2 + 0.2 * rnd()), 0.18, Math.min(0.9, c.d + 0.25)];
        an.stir('sag', 0.8);
        break;
      case 'cut':
        F.raise = [0.45, 0.35];
        break;
      default:
        if (rnd() < 0.35) F.wink();
        /* in a long line the eyes wander off for a moment, to find the next word */
        if (this.long && c.k !== 'comma' && this.n < this.cues.length && rnd() < 0.3)
          F.aside = [(rnd() - 0.5) * 0.8, 0.06 - 0.2 * rnd(), 0.4 + 0.5 * rnd()];
    }
  }
  /** whoever is asked to look at a place in the world, to be shown something */
  static show(cast: Actor[], from: THREE.Vector3, p: THREE.Vector3, far = 5) {
    for (const b of cast) if (b.root.visible && b.headPos(at).distanceTo(from) < far && !b.lookTgt) b.soft = { a: p, k: 0.95, t: 1.4 + rnd() * 1.6 };
  }
}
