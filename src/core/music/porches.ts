// One tune, many porches: everybody who comes out plays Linnea's refrain on what they have, and falls in on the next beat.
import type * as THREE from 'three';
import { SONGS, seconds } from '../songs';
import { Recorded, type Host, type Tune } from './player';
/** who plays what (arrangements in styles.ts). A street full of people who only came to look hums along */
export const PORCH: Record<string, string> = {
  posy: 'glock',
  koski: 'accordion',
  fern: 'piano',
  gil: 'snare',
  dez: 'chip',
  ray: 'guitar',
  june: 'hum',
  toby: 'whistle',
  pruitt: 'hallelujah',
  school: 'brass',
  street: 'street',
};
export interface Porches {
  /** somebody's light goes on: they fall in on the next beat. `who` is a name from PORCH or an arrangement. Returns the seconds until they are heard */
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
  private l: { t: Tune; v: number }[] = [];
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
  add(who: string, p: THREE.Vector3, v = 0.5) {
    const now = this.H.now(),
      t = this.t0 + Math.ceil((now + 0.12 - this.t0) / this.spb) * this.spb;
    this.l.push({
      v,
      t: new Recorded(this.H, this.id, {
        p,
        by: PORCH[who] ?? who,
        form: this.form,
        medium: 'air',
        v: v * this.k,
        sync: this.t0,
        late: t - now,
        ref: 5,
        rev: 0.5,
        again: true,
      }),
    });
    return t - now;
  }
  record(at: THREE.Vector3[], from?: THREE.Vector3, v = 0.75) {
    /* the people stop and listen */
    for (const x of this.l) x.t.vol(x.v * 0.25, 1.2);
    for (const p of at) {
      const far = from ? Math.min(0.7, p.distanceTo(from) / 120) : 0;
      this.l.push({
        v,
        t: new Recorded(this.H, this.id, { p, form: this.form, medium: 'am', v: v * this.k, sync: this.t0 + far, ref: 4, rev: 0.4, again: true }),
      });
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
    for (const x of this.l) x.t.vol(x.v * v, t);
  }
  stop(t = 1) {
    this.on = false;
    for (const x of this.l) x.t.stop(t);
  }
  tick(now: number) {
    for (const x of this.l) x.t.tick(now);
  }
  come(jump: number) {
    this.t0 += jump;
    for (const x of this.l) x.t.come(jump);
  }
  near(x: number, y: number, z: number) {
    return this.on ? this.l.reduce((a, q) => Math.max(a, q.t.near(x, y, z)), 0) : 0;
  }
}
