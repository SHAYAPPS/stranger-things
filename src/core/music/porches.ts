// One tune, many porches: everybody who comes out plays Linnea's refrain on what they have, and falls in on the next beat.
import type * as THREE from 'three';
import { SONGS, seconds } from '../songs';
import { plays } from './neighbors';
import { Recorded, type Host, type Tune } from './player';
export interface Porches {
  /** somebody's light goes on: they fall in on the next beat, and for a moment they are the loudest. `who` is anybody in town. Returns the seconds until they are heard */
  add(who: string, p: THREE.Vector3, v?: number): number;
  /** the needle goes down: the record itself, from these radios, the far ones a little later, the way sound crosses water */
  record(at: THREE.Vector3[], from?: THREE.Vector3, v?: number): void;
  /** how many play, seconds into the refrain, how long it is, seconds until its next bar line */
  readonly n: number;
  pos(): number;
  readonly len: number;
  bar(): number;
  line(): string;
  vol(v: number, t?: number): void;
  stop(t?: number): void;
  readonly on: boolean;
  tick(now: number): void;
  come(jump: number): void;
  near(x: number, y: number, z: number): number;
}
export class Refrain implements Porches {
  on = true;
  readonly len: number;
  /** `v` is how loud somebody plays, `k` what their loudspeaker does to it, `fresh` until when they stand out */
  private l: { t: Tune; v: number; k: number; fresh: number; radio?: boolean }[] = [];
  private t0: number;
  private spb: number;
  private k = 1;
  constructor(
    private H: Host,
    readonly id = 'linnea',
    private form = 'C',
    late = 0.1,
  ) {
    this.t0 = H.now() + late;
    this.len = seconds(SONGS[id], form);
    this.spb = 60 / SONGS[id].bpm;
  }
  get n() {
    return this.l.filter((x) => x.t.on).length;
  }
  /** four are as loud as they like. From then on they stay about as loud as they are, however many there are, and everybody makes room */
  private crowd(l: { v: number }[]) {
    return Math.min(1, Math.sqrt(1 / l.reduce((a, x) => a + x.v ** 2, 1e-6)));
  }
  /** those who have just come out share the front among themselves, and all the others the street */
  private level(x: { v: number; k: number; fresh: number; radio?: boolean }) {
    const l = this.l.filter((y) => !y.radio);
    return x.v * x.k * this.k * (x.radio ? 1 : x.fresh ? this.crowd(l.filter((y) => y.fresh)) : this.crowd(l) * (l.length < this.l.length ? 0.3 : 1));
  }
  add(who: string, p: THREE.Vector3, v = 0.5) {
    const now = this.H.now(),
      t = this.t0 + Math.ceil((now + 0.12 - this.t0) / this.spb) * this.spb,
      [by, medium, k] = plays(who),
      x = { v, k, fresh: t + 4, t: null as unknown as Tune };
    this.l.push(x);
    x.t = new Recorded(this.H, this.id, {
      p,
      by,
      form: this.form,
      medium,
      v: this.level(x),
      sync: this.t0,
      late: t - now,
      ref: 5,
      rev: 0.5,
      again: true,
    });
    /* whoever has not begun yet does so at the right level; the others give way */
    for (const y of this.l) if (y !== x) y.t.vol(this.level(y), y.fresh - 4 > now ? 0.01 : 0.6);
    return t - now;
  }
  record(at: THREE.Vector3[], from?: THREE.Vector3, v = 0.75) {
    for (const p of at) {
      const far = from ? Math.min(0.7, p.distanceTo(from) / 120) : 0;
      this.l.push({
        v: v / Math.sqrt(Math.max(1, at.length / 3)),
        k: 1,
        fresh: 0,
        radio: true,
        t: new Recorded(this.H, this.id, { p, form: this.form, medium: 'am', v: 0, sync: this.t0 + far, ref: 4, rev: 0.4, again: true }),
      });
    }
    /* the people stop and listen */
    for (const x of this.l) {
      if (!x.radio) x.fresh = 0;
      x.t.vol(this.level(x), x.radio ? 0.05 : 1.2);
    }
  }
  pos() {
    return (((this.H.now() - this.t0) % this.len) + this.len) % this.len;
  }
  bar() {
    const L = this.spb * SONGS[this.id].beats;
    return L - (this.pos() % L);
  }
  line() {
    for (const x of this.l) if (x.t.line()) return x.t.line();
    return '';
  }
  vol(v: number, t = 0.5) {
    this.k = v;
    for (const x of this.l) x.t.vol(this.level(x), t);
  }
  stop(t = 1) {
    this.on = false;
    for (const x of this.l) x.t.stop(t);
  }
  tick(now: number) {
    let less = false;
    for (const x of this.l) {
      x.t.tick(now);
      if (x.fresh && now > x.fresh) {
        /* they have been heard; now they are one of many */
        x.fresh = 0;
        less = true;
      }
    }
    if (less) this.vol(this.k, 1.5);
  }
  come(jump: number) {
    this.t0 += jump;
    for (const x of this.l) {
      if (x.fresh) x.fresh += jump;
      x.t.come(jump);
    }
  }
  near(x: number, y: number, z: number) {
    return this.on ? this.l.reduce((a, q) => Math.max(a, q.t.near(x, y, z)), 0) : 0;
  }
}
