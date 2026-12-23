// A loop somebody holds on to: louder, softer, faster, over there, stop. Its sound comes out of the oven (loom.ts) a few hundredths of a second later.
import type * as THREE from 'three';
import type { Sound } from '../sound';
import type { Node_ } from './syn';
import { LOOPS } from './loops';
import { LOOPTRIM } from './trims';

export type LoopO = {
  p?: THREE.Vector3;
  v?: number;
  r?: number;
  bus?: string;
  rev?: number;
  ref?: number;
  /** nothing above so many hertz */ dull?: number;
  /** it comes off a cassette */ tape?: boolean;
  /** only for 'counting': the first number */ from?: number;
};
export interface Loop {
  /** how loud, and in how many seconds it gets there */ vol(v: number, t?: number): Loop;
  /** how fast: 1 is as it is, 2 twice as fast and an octave higher */ rate(r: number, t?: number): Loop;
  /** it is over there now */ at(p: { x: number; y: number; z: number }): Loop;
  /** nothing above so many hertz: behind a door, under a blanket. 20000 is open */ dull?(hz: number, t?: number): Loop;
  stop(t?: number): void;
  readonly dead?: boolean;
}
const ok = (x: number, d: number) => (Number.isFinite(x) ? x : d);
export class Going implements Loop {
  dead = false;
  private s?: AudioBufferSourceNode;
  private f?: BiquadFilterNode;
  private g?: GainNode;
  private pan?: PannerNode;
  private send?: GainNode;
  private end?: Node_;
  private v: number;
  private r: number;
  private hz: number;
  private pos?: { x: number; y: number; z: number };
  constructor(
    private S: Sound,
    readonly n: string,
    private o: LoopO,
  ) {
    this.v = Math.max(0, ok(o.v ?? 1, 0));
    this.r = Math.min(8, Math.max(0.05, ok(o.r ?? 1, 1)));
    this.hz = o.dull ?? 20000;
    this.pos = o.p;
  }
  /** as soon as there is a clock to play it on */
  begin() {
    const c = this.S.c;
    if (!c || this.dead || this.g) return;
    const g = (this.g = c.createGain());
    let last: Node_ = g;
    g.gain.value = 0;
    if (this.o.tape) last = this.end = this.S.tape(g);
    if (this.pos) {
      const p = (this.pan = c.createPanner());
      p.panningModel = 'equalpower';
      p.distanceModel = 'inverse';
      p.refDistance = this.o.ref ?? 2.4;
      p.rolloffFactor = 1.15;
      p.positionX.value = this.pos.x;
      p.positionY.value = this.pos.y;
      p.positionZ.value = this.pos.z;
      last.connect(p);
      last = p;
    }
    last.connect(this.S.bus[this.o.bus || 'sfx']);
    if (this.o.rev) last.connect((this.send = this.S.gain(this.S.roomIn, this.o.rev)));
    if (this.hz < 19000) this.filter();
    this.shift();
  }
  /** the picture of the thing that fits its speed, and at which rate that one was made */
  private gear = '';
  private made = 1;
  private shift() {
    let n = this.n,
      at = 1;
    const G = LOOPS[n].gears;
    if (G) {
      let near = 99;
      for (const k in G) {
        /* the one in use is left a little later than it was entered, or it flutters between two */
        const d = Math.abs(Math.log(this.r / +k)) - (G[k] === this.gear ? 0.12 : 0);
        if (d < near) ((near = d), (n = G[k]), (at = +k));
      }
    }
    if (n === this.gear) return;
    this.gear = n;
    this.made = at;
    const b = this.S.oven.get('loop ' + n, LOOPS[n], (x) => n === this.gear && this.play(x));
    if (b) this.play(b);
  }
  private filter() {
    const f = (this.f = this.S.c!.createBiquadFilter());
    f.type = 'lowpass';
    f.frequency.value = this.hz;
    f.Q.value = 0.5;
    f.connect(this.g!);
    if (this.s) (this.s.disconnect(), this.s.connect(f));
  }
  private play(b: AudioBuffer) {
    const c = this.S.c;
    if (!c || this.dead || !this.g) return;
    const old = this.s,
      s = (this.s = c.createBufferSource()),
      t = c.currentTime;
    if (old) {
      old.onended = () => old.disconnect();
      old.stop();
    }
    s.buffer = b;
    s.loop = true;
    s.playbackRate.value = this.r / this.made;
    s.connect(this.f ?? this.g);
    s.start(t, this.S.rand(0, b.duration * 0.98));
    this.g.gain.setTargetAtTime(this.v * (LOOPTRIM[this.gear] ?? 1), t, old ? 0.01 : 0.12);
  }
  private to(p: AudioParam | undefined, v: number, k: number) {
    if (!p || !this.S.c) return;
    p.cancelScheduledValues(0);
    p.setTargetAtTime(v, this.S.c.currentTime, Math.max(0.005, k));
  }
  vol(v: number, k = 0.25) {
    v = Math.max(0, ok(v, 0));
    if (this.dead || Math.abs(v - this.v) < 1e-4) return this;
    this.v = v;
    if (this.s) this.to(this.g?.gain, v * (LOOPTRIM[this.gear] ?? 1), k);
    return this;
  }
  rate(r: number, k = 0.1) {
    r = Math.min(8, Math.max(0.05, ok(r, 1)));
    if (this.dead || Math.abs(r - this.r) < 1e-4) return this;
    this.r = r;
    if (this.g && LOOPS[this.n].gears) this.shift();
    this.to(this.s?.playbackRate, r / this.made, k);
    return this;
  }
  at(p: { x: number; y: number; z: number }) {
    if (this.dead || !Number.isFinite(p.x + p.y + p.z)) return this;
    this.pos = p;
    if (this.pan && this.S.c) {
      const t = this.S.c.currentTime;
      this.pan.positionX.setTargetAtTime(p.x, t, 0.04);
      this.pan.positionY.setTargetAtTime(p.y, t, 0.04);
      this.pan.positionZ.setTargetAtTime(p.z, t, 0.04);
    }
    return this;
  }
  dull(hz: number, k = 0.15) {
    hz = Math.min(20000, Math.max(60, ok(hz, 20000)));
    if (this.dead || Math.abs(hz / this.hz - 1) < 0.01) return this;
    this.hz = hz;
    if (!this.g) return this;
    if (!this.f) this.filter();
    else this.to(this.f.frequency, hz, k);
    return this;
  }
  stop(k = 0.4) {
    if (this.dead) return;
    this.dead = true;
    this.S.going.delete(this);
    const c = this.S.c,
      off = () => {
        for (const n of [this.s, this.f, this.g, this.end, this.pan, this.send]) n?.disconnect();
      };
    if (!c || !this.s || !this.g) return off();
    k = Math.max(0.01, ok(k, 0.4));
    this.to(this.g.gain, 0, k);
    this.s.onended = off;
    this.s.stop(c.currentTime + k * 6);
  }
}
