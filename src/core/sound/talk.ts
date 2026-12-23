// Who is talking: starts lines, ends them, lets them stop and go on with the game, and knows how far every mouth is open.
import type * as THREE from 'three';
import { bodyPlan, mouthAt, Murmur, plan, printFor, type BodyNoise, type How, type Plan, type Print } from './voice';
import type { Dev, Devices } from './device';
import type { Node_, Syn } from './syn';

export type Where = THREE.Vector3 | (() => THREE.Vector3);
export interface SayO extends How {
  /** whose voice: an id from the cast. Without it there is only the pitch */ who?: string;
  /** how fast they talk, 1 is as everybody (`pace` in VOICE) */ pace?: number;
  /** where the mouth is; a function if it walks about */ pos?: Where;
  /** what it comes out of */ dev?: Dev;
  /** the same as dev: 'radio' */ radio?: boolean;
  /** a walkie-talkie: how far away the other one is, 0 to 1. From about 0.5 words are lost */ far?: number;
  /** a voice of your own making, see voiceOf */ print?: Print;
  v?: number;
}
interface Line {
  p: Plan;
  /** how far it is, in seconds: this clock stands still while the game does */ t: number;
  who: string;
  o: SayO;
  m?: Murmur;
  out?: { g: GainNode; pan?: PannerNode; end(): void };
}
/** what Talk needs from the sound system */
export interface Mouthpiece extends Syn {
  dev: Devices;
  /** voices can be heard right now */ readonly speaks: boolean;
  /** a way out for a voice: a place in the world, a bit of the room */ voiceOut(
    pos: THREE.Vector3 | undefined,
    v: number,
    room: boolean,
  ): { g: GainNode; pan?: PannerNode; end(): void };
}
export class Talk {
  private l = new Map<string, Line>();
  private paused = false;
  /** the one who began last */ front = '';
  constructor(private S: Mouthpiece) {}
  /** returns how many seconds it will be heard */
  say(p: number, text: string, dur: number, o: SayO = {}) {
    const pr = o.print || printFor(o.who, p, o.pace ?? 1);
    return this.start(plan(text, dur, pr, o), o);
  }
  body(what: BodyNoise, p: number, o: SayO = {}) {
    return this.start(bodyPlan(what, o.print || printFor(o.who, p, 1), o), o);
  }
  private start(p: Plan, o: SayO) {
    const who = o.who || '?';
    this.hush(who);
    const l: Line = { p, t: 0, who, o };
    this.l.set(who, l);
    this.front = who;
    if (!this.paused) this.speak(l);
    return p.end;
  }
  private speak(l: Line) {
    const S = this.S;
    if (!S.speaks) return;
    const c = S.c!,
      o = l.o,
      w = typeof o.pos === 'function' ? o.pos() : o.pos,
      dev: Dev | undefined = o.dev || (o.radio ? 'radio' : undefined);
    l.out = S.voiceOut(w, o.v ?? 1, !dev);
    let to: Node_ = l.out.g;
    if (dev) to = S.dev.into(dev, to, l.p.end - l.t + 0.6, o.far);
    l.m = new Murmur(S, to, l.p, c.currentTime + 0.012, 1, l.t);
  }
  frame(dt: number) {
    if (this.paused || !this.l.size) return;
    const c = this.S.c;
    for (const l of this.l.values()) {
      if (l.m && c) {
        l.m.tick(c.currentTime);
        l.t = Math.max(0, l.m.pos(c.currentTime));
        const w = l.o.pos;
        if (typeof w === 'function' && l.out?.pan) {
          const q = w(),
            n = l.out.pan;
          if (n.positionX) {
            n.positionX.value = q.x;
            n.positionY.value = q.y;
            n.positionZ.value = q.z;
          }
        }
      } else l.t += dt;
      if (l.t > l.p.end + 0.4) this.drop(l);
    }
  }
  private drop(l: Line) {
    const d = l.o.dev || (l.o.radio ? 'radio' : undefined);
    if (d && l.out) this.S.dev.cut(d);
    l.out?.end();
    if (this.l.get(l.who) === l) this.l.delete(l.who);
  }
  /** ends what somebody is saying, really ends it. Without a name: what everybody is saying, except a voice from a radio on a shelf (it has a place and no name) */
  hush(who?: string) {
    for (const l of who ? [this.l.get(who)] : [...this.l.values()].filter((x) => x.o.who || !x.o.pos))
      if (l) {
        if (this.S.c) l.m?.stop(this.S.c.currentTime);
        this.drop(l);
      }
  }
  /** the game stands still: so does everybody's sentence. Afterwards it goes on where it was */
  pause(on: boolean) {
    if (on === this.paused) return;
    this.paused = on;
    for (const l of this.l.values())
      if (on) {
        if (this.S.c) l.m?.stop(this.S.c.currentTime, 0.03);
        l.m = undefined;
        l.out?.end();
        l.out = undefined;
      } else this.speak(l);
  }
  /** how open somebody's mouth is, 0 to 1, and how wide: -1 round, 1 spread */
  mouth(who: string): [open: number, wide: number] {
    const l = this.l.get(who);
    return l ? mouthAt(l.p, l.t) : [0, 0];
  }
  /** what somebody is saying at this moment, and how many seconds of it are over */
  now(who: string): { p: Plan; t: number } | undefined {
    return this.l.get(who);
  }
  /** somebody is talking for whom the rest should be quieter: everybody but a voice from a radio on a shelf */
  get loud() {
    for (const l of this.l.values()) if ((l.o.who || !l.o.pos) && l.t < l.p.end) return true;
    return false;
  }
  /** somebody (or this one) is saying something at this moment, with sound or without */
  talking(who?: string) {
    const f = (l?: Line) => !!l && l.t < l.p.end;
    return who ? f(this.l.get(who)) : [...this.l.values()].some(f);
  }
}
