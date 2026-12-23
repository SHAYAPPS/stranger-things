// The machines at the Quarter Moon: two square waves, a triangle, a thump and a noise, written a fifth of a second ahead. No recordings:
// a tune has to speed up with the score without getting higher, and to fall over its own feet when somebody loses.
import type * as THREE from 'three';
import { SONGS, seconds, type Chip, type Song } from '../songs';
import { box, type Box } from './media';
import { hear, move, type Host, type Tune, type TuneOptions } from './player';
import { noise } from './singer';
import { bars, hz, line, low, voice, type Chord, type Note } from './theory';
const LOOK = 0.18;
interface Channel {
  s: OscillatorNode | AudioBufferSourceNode;
  g: GainNode;
}
const pulse = (c: BaseAudioContext, duty: number) => {
  const im = new Float32Array(25);
  for (let k = 1; k < 25; k++) im[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty);
  return c.createPeriodicWave(new Float32Array(25), im);
};
/** how a tune falls over: semitones below where it was, seconds for each */
const FALL: [number, number][] = [
  [0, 0.09],
  [-1, 0.08],
  [-4, 0.1],
  [-3, 0.13],
  [-7, 0.12],
  [-6, 0.17],
  [-11, 0.2],
  [-10, 0.24],
  [-17, 0.5],
];
export class Machine implements Tune {
  readonly len: number;
  readonly S: Song;
  g: GainNode;
  on = true;
  private k: Chip;
  private ch: Record<'lead' | 'side' | 'bass' | 'kick' | 'dust', Channel> | null = null;
  private box?: Box;
  private pan?: PannerNode;
  /** for every sixteenth: the note that begins there, the chord, the step in its bar */
  private notes = new Map<number, Note>();
  private chords: Chord[] = [];
  private total: number;
  /** sixteenths in a bar */
  private bar_: number;
  private i = 0;
  private next: number;
  private tempo = 1;
  private v: number;
  private quiet = Infinity;
  /** nothing is written beyond this moment */
  private edge = Infinity;
  private last = 69;
  private o: TuneOptions;
  constructor(
    private H: Host,
    readonly id: string,
    how: TuneOptions,
  ) {
    const S = (this.S = SONGS[id]),
      o = (this.o = { ...how });
    this.k = S.chip!;
    this.bar_ = S.beats * 4;
    let t = 0;
    for (const n of (o.form ?? S.form).split(' ')) {
      const P = S.parts[n],
        cs = bars(P.ch);
      for (const b of cs) for (let q = 0; q < this.bar_; q++) this.chords.push(b[Math.floor((q * b.length) / this.bar_)]);
      for (const x of line(P.lead ?? '')) this.notes.set(Math.round((t + x.t) * 4), { ...x, d: x.d * 4 });
      t += cs.length * S.beats;
    }
    this.total = t * 4;
    this.len = seconds(S, o.form);
    this.v = o.v ?? 0.8;
    this.next = H.now() + 0.05 + (o.late ?? 0);
    if (typeof o.from === 'number') this.i = Math.round(o.from * 4) % this.total;
    this.g = null as unknown as GainNode;
    this.plug();
  }
  /** four channels and some dust. Without sound the machine only counts */
  private plug() {
    const { H, S, o } = this,
      c = H.c;
    if (!c) return;
    const b = (this.box = box(c, o.medium ?? S.medium ?? 'cabinet', !o.p)),
      w = H.place({ p: o.p, ref: o.ref ?? 1.6, rev: o.rev ?? b.rev });
    this.g = w.g;
    this.pan = w.pan;
    this.g.gain.setTargetAtTime(this.v, H.now(), (o.fade ?? 0.03) / 3);
    b.out.gain.value *= S.gain ?? 1;
    b.out.connect(this.g);
    const make = (s: OscillatorNode | AudioBufferSourceNode, to: AudioNode = b.in): Channel => {
      const g = c.createGain();
      g.gain.value = 0;
      s.connect(g);
      g.connect(to);
      s.start();
      return { s, g };
    };
    const osc = (w: PeriodicWave | OscillatorType) => {
      const s = c.createOscillator();
      if (typeof w === 'string') s.type = w as OscillatorType;
      else s.setPeriodicWave(w);
      return s;
    };
    const dust = c.createBufferSource(),
      hp = c.createBiquadFilter();
    dust.buffer = noise(c);
    dust.loop = true;
    hp.type = 'highpass';
    hp.frequency.value = 900;
    hp.connect(b.in);
    this.ch = {
      lead: make(osc(pulse(c, this.k.duty ?? 0.25))),
      side: make(osc(pulse(c, 0.125))),
      bass: make(osc('triangle')),
      kick: make(osc('sine')),
      dust: make(dust, hp),
    };
  }
  come(jump: number) {
    this.next += jump;
    this.quiet += jump;
    this.edge += jump;
    if (this.on) this.plug();
  }
  /** one note of one channel: it starts at once and gets a little softer */
  private hit(c: Channel, t: number, m: number, d: number, v: number, hold = 0.55, glide = 0) {
    const f = (c.s as OscillatorNode).frequency;
    if (glide) f.setTargetAtTime(hz(m), t, glide / 3);
    else f.setValueAtTime(hz(m), t);
    c.g.gain.setValueAtTime(v, t);
    c.g.gain.linearRampToValueAtTime(v * hold, t + d * 0.86);
    c.g.gain.linearRampToValueAtTime(0, t + d * 0.94);
  }
  private spit(t: number, d: number, v: number, r: number) {
    const { s, g } = this.ch!.dust;
    (s as AudioBufferSourceNode).playbackRate.setValueAtTime(r, t);
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0005, t + d);
    g.gain.setValueAtTime(0, t + d + 0.001);
  }
  private step(i: number, t: number, dt: number) {
    const ch = this.ch!,
      k = this.k,
      q = i % this.bar_,
      cd = this.chords[i],
      n = this.notes.get(i);
    if (n) {
      this.hit(ch.lead, t, n.m, n.d * dt, 0.2, k.glide ? 0.7 : 0.5, k.glide);
      this.last = n.m;
    }
    const V = voice(cd, 74, 3);
    if (k.arp === 'fast') this.hit(ch.side, t, V[q % V.length] + (q % 4 > 1 ? 12 : 0), dt, 0.085, 0.4);
    else if (k.arp === 'off') {
      if (q % 4 === 2) this.hit(ch.side, t, V[(q >> 2) % V.length], dt * 1.7, 0.13, 0.3);
    } else if (k.arp === 'waltz') {
      if (q >= 4 && q % 4 < 3) this.hit(ch.side, t, V[(q % 4) % V.length], q % 4 === 2 ? dt * 2 : dt, 0.09, 0.6);
    } else if (k.arp === 'chug') this.hit(ch.side, t, low(cd.r, 52) + (q % 4 === 3 ? 12 : 0), dt * 0.6, q % 4 ? 0.07 : 0.12, 0.2);
    else if (k.arp === 'ping') {
      if (q === 0) this.hit(ch.side, t, low(cd.r, 84), dt * 10, 0.12, 0.05);
      if (q === 12) this.hit(ch.side, t, V[1], dt * 2, 0.08, 0.4);
    } else if (k.arp === 'echo') {
      const e = this.notes.get(i - 3);
      if (e) this.hit(ch.side, t, e.m, Math.min(3, e.d) * dt, 0.1, 0.5);
    }
    if (q % 2 === 0) {
      const x = k.bass.split(' ')[q / 2];
      if (x && x !== '.') this.hit(ch.bass, t, low(cd.b, 36) + +x, dt * 1.8, 0.34, 0.9);
    }
    const b = k.beat[q];
    if (b === 'k') {
      const f = (ch.kick.s as OscillatorNode).frequency;
      f.setValueAtTime(170, t);
      f.exponentialRampToValueAtTime(48, t + 0.09);
      ch.kick.g.gain.setValueAtTime(0.5, t);
      ch.kick.g.gain.exponentialRampToValueAtTime(0.0005, t + 0.13);
      ch.kick.g.gain.setValueAtTime(0, t + 0.131);
    } else if (b === 's') this.spit(t, 0.13, 0.2, 0.8);
    else if (b === 'h') this.spit(t, 0.035, 0.09, 1.7);
    else if (b === 'r') {
      let l = 1;
      while (k.beat[q + l] === '-') l++;
      this.spit(t, l * dt * 0.95, 0.12, 0.32);
    }
  }
  tick(now: number) {
    if (!this.on) return;
    if (now > this.quiet) {
      this.quiet = Infinity;
      this.i = 0;
      this.tempo = 1;
      this.next = now + 0.05;
    }
    if (this.quiet < Infinity) return;
    if (this.next < now - 0.3) this.next = now + 0.02;
    while (this.next < now + LOOK && this.next < this.edge - 0.01) {
      const dt = 15 / (this.S.bpm * this.tempo);
      if (this.ch) this.step(this.i, this.next, dt);
      this.next += dt;
      if (++this.i >= this.total) {
        this.i = 0;
        if (this.o.again === false) {
          this.o.end?.();
          this.stop(0.3);
          return;
        }
      }
    }
  }
  /** throw away what has been written ahead */
  private clear(t: number) {
    if (!this.ch) return;
    for (const c of Object.values(this.ch)) {
      c.g.gain.cancelScheduledValues(t);
      c.g.gain.setTargetAtTime(0, t, 0.004);
      if ('frequency' in c.s) c.s.frequency.cancelScheduledValues(t);
    }
  }
  speed(x: number) {
    if (Number.isFinite(x)) this.tempo = Math.max(0.2, x);
    return this;
  }
  lose(rest?: number) {
    const now = this.H.now();
    let t = now + 0.02;
    if (!this.on) return this;
    this.clear(t);
    if (this.ch) {
      const { lead, bass } = this.ch;
      t += 0.03;
      for (const [i, [m, d]] of FALL.entries()) {
        this.hit(lead, t, this.last + m, d, 0.2, 0.6);
        if (i % 2) this.hit(bass, t + 0.03, low(this.last % 12, 40) - i, d, 0.34, 0.8);
        this.spit(t, 0.05, 0.1, 1.5 - i * 0.14);
        t += d;
      }
      this.spit(t - 0.4, 0.45, 0.24, 0.3);
    } else t += 1.7;
    if (rest === undefined) this.over(t - now + 0.4);
    else this.quiet = t + rest;
    return this;
  }
  /** play on up to this moment, and not a note further */
  hold(t: number) {
    this.clear(t);
    this.edge = t;
  }
  /** play these notes (seconds, note, seconds) instead of the tune */
  ring(l: [number, number, number][], v = 1) {
    if (!this.ch) return;
    for (const [t, m, d] of l) {
      this.hit(this.ch.lead, t, m, d, 0.2 * v, 0.35);
      this.hit(this.ch.side, t, m + 12, d, 0.12 * v, 0.2);
      this.hit(this.ch.bass, t, m - 24, d, 0.3 * v, 0.8);
      this.spit(t, 0.05, 0.12 * v, 1.6);
    }
  }
  pos() {
    return Math.max(0, (this.i / this.total) * this.len);
  }
  part() {
    return (this.o.form ?? this.S.form).split(' ')[0];
  }
  line() {
    return '';
  }
  until() {
    return 0;
  }
  bar() {
    /* `i` is the step that will be written next, and `next` is when it sounds */
    return this.on ? Math.max(0, this.next - this.H.now()) + (((this.bar_ - (this.i % this.bar_)) % this.bar_) * 15) / (this.S.bpm * this.tempo) : 0;
  }
  vol(v: number, k = 0.25) {
    if (!Number.isFinite(v)) return this;
    this.v = v;
    if (this.on && this.H.c) this.g.gain.setTargetAtTime(v, this.H.now(), k);
    return this;
  }
  rate(r: number) {
    if (this.ch && Number.isFinite(r))
      for (const c of Object.values(this.ch)) c.s.detune?.setTargetAtTime(1200 * Math.log2(Math.max(0.05, r)), this.H.now(), 0.08);
    return this;
  }
  unplug(k = 1) {
    const now = this.H.now();
    if (!this.on) return 0;
    if (this.ch) {
      for (const c of Object.values(this.ch)) c.s.detune?.setTargetAtTime(-4800, now, k / 2.5);
      this.g.gain.setTargetAtTime(0, now + k * 0.6, k / 8);
    }
    this.over(k * 1.3);
    return k;
  }
  at(p: THREE.Vector3) {
    this.o.p = p;
    if (this.pan) move(this.pan, p);
    return this;
  }
  private over(k: number) {
    this.on = false;
    if (!this.ch) return;
    const t = this.H.now() + k + 0.1;
    for (const c of Object.values(this.ch)) c.s.stop(t);
    this.box?.stop(t);
    setTimeout(() => this.g.disconnect(), (k + 0.4) * 1000);
  }
  stop(k = 0.3) {
    if (!this.on) return;
    if (this.H.c) this.g.gain.setTargetAtTime(0, this.H.now(), k / 2.5);
    this.over(k * 1.5);
  }
  near(x: number, y: number, z: number) {
    return this.on ? hear(this.o.p, this.o.ref ?? 1.6, x, y, z) * Math.min(1, this.v) * 0.8 : 0;
  }
}
// ---- the arcade against the Lamplighter: eight machines on one clock, eight keys, and then one clean tune
export interface Eight {
  /** switch on the next machine (or that one): its tune falls in on the next bar */
  wake(i?: number): Eight;
  /** how many are awake */
  n: number;
  /** all of them stop dead, and then ring the five bells together. Returns the seconds until the last bell: that is when the glass goes */
  punch(): number;
  vol(v: number, t?: number): Eight;
  stop(t?: number): void;
  tick(now: number): void;
  come(jump: number): void;
  near(x: number, y: number, z: number): number;
  readonly on: boolean;
}
export const EIGHT = ['mothrun', 'muskiepatrol', 'coppercage', 'nightmail', 'loonlake', 'sawmill', 'rustbelt', 'starpike'];
const BPM = 150,
  BAR = 240 / BPM;
export class Chorus implements Eight {
  n = 0;
  on = true;
  private m: (Machine | null)[] = [];
  private t0: number;
  private v = 0.8;
  constructor(
    private H: Host,
    private at: THREE.Vector3[],
    private ids = EIGHT,
  ) {
    this.t0 = H.now() + 0.1;
  }
  private line(extra = 0.05) {
    const now = this.H.now() + extra;
    return this.t0 + Math.ceil((now - this.t0) / BAR) * BAR;
  }
  wake(i = this.ids.findIndex((_, k) => !this.m[k])) {
    if (!this.on || this.m[i] || !this.ids[i] || !this.at[i]) return this;
    const late = this.line() - this.H.now() - 0.05,
      m = new Machine(this.H, this.ids[i], { p: this.at[i], late, v: this.v, ref: 2.2 });
    m.speed(BPM / m.S.bpm);
    this.m[i] = m;
    this.n++;
    return this;
  }
  punch() {
    const now = this.H.now(),
      t = this.line(0.2),
      b = 60 / BPM,
      T = t + 2 * b;
    for (const [i, m] of this.m.entries()) {
      if (!m) continue;
      m.hold(t);
      const o = [0, 12, 0, -12, 12, 0, 0, 12][i % 8];
      m.ring(
        [69, 76, 74, 71, 72].map((q, k) => [T + k * b, q + o, k === 4 ? 1.7 : b * 0.98] as [number, number, number]),
        1.25,
      );
    }
    return T + 4 * b - now;
  }
  vol(v: number, k = 0.3) {
    this.v = v;
    for (const m of this.m) m?.vol(v, k);
    return this;
  }
  stop(k = 0.5) {
    this.on = false;
    for (const m of this.m) m?.stop(k);
  }
  tick(now: number) {
    for (const m of this.m) m?.tick(now);
  }
  come(jump: number) {
    this.t0 += jump;
    for (const m of this.m) m?.come(jump);
  }
  near(x: number, y: number, z: number) {
    return this.on
      ? Math.min(
          1,
          this.m.reduce((a, m) => a + (m?.near(x, y, z) ?? 0), 0),
        )
      : 0;
  }
}
