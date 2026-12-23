// A desk with instruments: small builders for everything that is played in the game. Songs use it (band.ts), and so do the recordings the score is played with (bank.ts).
// It only ever works in an OfflineAudioContext, so an instrument may be made of as many parts as it needs.
import { kit, type Drum, type Kit } from './kit';
import { noise } from './singer';
import { dice, hz } from './theory';
/** (seconds, MIDI note, seconds long, how hard) */
export type Play = (t: number, m: number, d: number, k?: number) => void;
const curves = new Map<number, Float32Array<ArrayBuffer>>();
/** the bend of an overloaded amplifier */
export const drive = (k: number) => {
  let c = curves.get(k);
  if (!c) {
    c = new Float32Array(1025);
    for (let i = 0; i < 1025; i++) c[i] = Math.tanh((i / 512 - 1) * k);
    curves.set(k, c);
  }
  return c;
};
export class Desk {
  readonly sr: number;
  readonly r: () => number;
  protected kit: Kit;
  private bufs = new Map<Float32Array, AudioBuffer>();
  private waves = new Map<string, PeriodicWave>();
  constructor(
    readonly c: BaseAudioContext,
    seed = 1,
  ) {
    this.sr = c.sampleRate;
    this.kit = kit(c.sampleRate);
    this.r = dice(seed);
  }
  // ---- wiring
  gain(v: number, to?: AudioNode | AudioParam) {
    const g = this.c.createGain();
    g.gain.value = v;
    if (to) g.connect(to as AudioNode);
    return g;
  }
  filter(type: BiquadFilterType, f: number, q: number, to: AudioNode, db = 0) {
    const b = this.c.createBiquadFilter();
    b.type = type;
    b.frequency.value = f;
    b.Q.value = q;
    b.gain.value = db;
    b.connect(to);
    return b;
  }
  amp(k: number, to: AudioNode) {
    const s = this.c.createWaveShaper();
    s.curve = drive(k);
    s.connect(to);
    return s;
  }
  lfo(rate: number, depth: number, to: AudioParam) {
    const o = this.c.createOscillator();
    o.frequency.value = rate;
    o.connect(this.gain(depth, to));
    o.start();
  }
  hz = hz;
  /** nobody is a machine */
  hum = (k = 0.014) => (this.r() - 0.5) * k;
  // ---- sound
  env(g: GainNode, t: number, a: number, v: number, s: number, dec: number, d: number, rel: number) {
    t = Math.max(0, t);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + a);
    g.gain.setTargetAtTime(v * s, t + a, dec);
    g.gain.setTargetAtTime(0, t + Math.max(d, a), rel);
  }
  wave(id: string, f: (k: number) => number, n = 32) {
    let w = this.waves.get(id);
    if (!w) {
      const im = new Float32Array(n + 1);
      for (let k = 1; k <= n; k++) im[k] = f(k);
      this.waves.set(id, (w = this.c.createPeriodicWave(new Float32Array(n + 1), im)));
    }
    return w;
  }
  osc(w: PeriodicWave | OscillatorType, f: number, t: number, d: number, to: AudioNode, det = 0) {
    t = Math.max(0, t);
    const o = this.c.createOscillator();
    if (typeof w === 'string') o.type = w as OscillatorType;
    else o.setPeriodicWave(w);
    o.frequency.value = f;
    o.detune.value = det;
    o.connect(to);
    o.start(t);
    o.stop(t + d);
    return o;
  }
  sample(d: Float32Array<ArrayBuffer>, t: number, v: number, to: AudioNode, rate = 1) {
    let b = this.bufs.get(d);
    if (!b) {
      b = this.c.createBuffer(1, d.length, this.sr);
      b.copyToChannel(d, 0);
      this.bufs.set(d, b);
    }
    const s = this.c.createBufferSource();
    s.buffer = b;
    s.playbackRate.value = rate;
    s.connect(this.gain(v, to));
    s.start(Math.max(0, t));
    return s;
  }
  drum = (k: Drum, t: number, v: number, to: AudioNode, rate = 1) => this.sample(this.kit.drum(k), t, v * (0.9 + this.r() * 0.2), to, rate);
  // ---- instruments. Each one is made at a desk and then plays (seconds, note, seconds, strength)
  /** guitar, banjo, plucked bass: hard is how hard the pick is */
  pluck(to: AudioNode, v: number, hard: number): Play {
    return (t, m, d, k = 1) => {
      const p = this.kit.string(m, hard),
        g = this.gain(1, to),
        s = this.sample(p.d, t, v * k, g, hz(m) / p.f);
      if (d < 1.2) {
        g.gain.setTargetAtTime(0, Math.max(0, t) + d, 0.03);
        s.stop(Math.max(0, t) + d + 0.25);
      }
    };
  }
  /** steel strings on a box, and nobody stops them in a hurry */
  kantele(to: AudioNode, v: number, keep = true): Play {
    return (t, m, d, k = 1) => {
      const p = this.kit.steel(m, keep),
        g = this.gain(1, to),
        s = this.sample(p.d, t, v * k, g, hz(m) / p.f);
      g.gain.setTargetAtTime(0, Math.max(0, t) + d, 0.12);
      s.stop(Math.max(0, t) + d + 0.8);
      this.drum('thud', t, v * k * 0.05, to, 2.2);
      this.drum('tick', t, v * k * 0.04, to, 0.5);
    };
  }
  /** put the strings on beforehand, one by one: the first bar would take too long otherwise */
  *strung(notes: number[]) {
    for (const k of new Set(notes.map((m) => Math.round(m / 3)))) {
      this.kit.steel(k * 3);
      yield;
    }
  }
  bass(to: AudioNode, v: number, tone = 1): Play {
    const w = this.wave('bass' + tone, (k) => [0, 1, 0.62 * tone, 0.34 * tone, 0.2 * tone, 0.1 * tone, 0.05 * tone][k] ?? 0, 8);
    return (t, m, d, k = 1) => {
      const g = this.gain(0, to);
      this.osc(w, hz(m), t, d + 0.3, g);
      this.env(g, t, 0.012, v * k, 0.5, 0.22, d, 0.05);
      this.drum('thud', t, v * k * 0.35, to);
    };
  }
  /** upright piano; sour: how far the strings of one note have drifted apart, in cents */
  piano(to: AudioNode, v: number, bright = 0.55, sour = 5): Play {
    const w = this.wave('piano' + bright, (k) => (k > 14 ? 0 : bright ** (k - 1) * (k === 7 ? 0.3 : 1)));
    return (t, m, d, k = 1) => {
      const g = this.gain(0, to),
        long = Math.min(1.5, 45 / m);
      this.osc(w, hz(m), t, d + 0.8, g, -sour + this.hum(3));
      this.osc(w, hz(m), t, d + 0.8, g, sour + this.hum(3));
      this.env(g, t, 0.004, v * k * 0.7, 0.14, 0.5 * long, d, 0.1);
      this.drum('thud', t, v * k * 0.3, to, 2.4);
    };
  }
  /** electric piano: a tine and a bar */
  tines(to: AudioNode, v: number): Play {
    return (t, m, d, k = 1) => {
      t = Math.max(0, t);
      const f = hz(m),
        g = this.gain(0, to),
        a = this.osc('sine', f, t, d + 1, g),
        mg = this.gain(0, a.frequency),
        tg = this.gain(0, to);
      this.osc('sine', f, t, d + 1, mg);
      mg.gain.setValueAtTime(f * 1.3 * k, t);
      mg.gain.setTargetAtTime(f * 0.18, t, 0.28);
      this.osc('sine', f * 7.02, t, 0.5, tg);
      this.env(tg, t, 0.002, v * k * 0.16, 0, 0.05, 0.2, 0.05);
      this.env(g, t, 0.005, v * k, 0.25, 0.8, d, 0.18);
    };
  }
  /** struck glass or metal */
  chime(to: AudioNode, v: number, ratio = 3.5, bright = 2.2): Play {
    return (t, m, d, k = 1) => {
      t = Math.max(0, t);
      const f = hz(m),
        g = this.gain(0, to),
        a = this.osc('sine', f, t, d + 1.2, g),
        mg = this.gain(0, a.frequency);
      this.osc('sine', f * ratio, t, d + 1.2, mg);
      mg.gain.setValueAtTime(f * bright, t);
      mg.gain.setTargetAtTime(0, t, 0.22);
      this.env(g, t, 0.003, v * k, 0.1, 0.5, d, 0.35);
    };
  }
  /** toy bars of steel */
  glock(to: AudioNode, v: number): Play {
    return (t, m, _d, k = 1) => {
      for (const [q, a, l] of [
        [1, 1, 0.5],
        [2.76, 0.42, 0.2],
        [5.4, 0.2, 0.08],
      ]) {
        if (hz(m) * q > this.sr * 0.45) continue;
        const g = this.gain(0, to);
        this.osc('sine', hz(m) * q, t, l * 5, g, this.hum(14));
        this.env(g, t, 0.001, v * k * a, 0, l, l * 4, 0.1);
      }
    };
  }
  saws(to: AudioNode, v: number, a = 0.18): Play {
    return (t, m, d, k = 1) => {
      const g = this.gain(0, to);
      this.osc('sawtooth', hz(m), t, d + 0.7, g, -7);
      this.osc('sawtooth', hz(m), t, d + 0.7, g, 6);
      this.env(g, t, a, v * k, 1, 1, d, 0.18);
    };
  }
  accordion(to: AudioNode, v: number, wide = 8): Play {
    const w = this.wave('accordion', (k) => (k > 16 ? 0 : (k % 2 ? 1 : 0.62) / k ** 0.75));
    return (t, m, d, k = 1) => {
      const g = this.gain(0, to);
      this.osc(w, hz(m), t, d + 0.15, g, -wide);
      this.osc(w, hz(m), t, d + 0.15, g, wide);
      this.env(g, t, 0.022, v * k, 0.88, 0.1, Math.max(0.05, d - 0.02), 0.028);
    };
  }
  /** cinema or church organ, trembling */
  pipes(to: AudioNode, v: number, trem = 13): Play {
    const w = this.wave('pipes', (k) => ({ 1: 0.75, 2: 1, 3: 0.3, 4: 0.6, 6: 0.22, 8: 0.3, 12: 0.08 })[k] ?? 0),
      l = this.gain(trem);
    const o = this.c.createOscillator();
    o.frequency.value = 6.2;
    o.connect(l);
    o.start();
    return (t, m, d, k = 1) => {
      const g = this.gain(0, to),
        q = this.osc(w, hz(m) / 2, t, d + 0.2, g);
      l.connect(q.detune);
      this.env(g, t, 0.03, v * k, 1, 1, Math.max(0.06, d - 0.03), 0.045);
    };
  }
  brass(to: AudioNode, v: number, det = 0, loose = 11): Play {
    return (t, m, d, k = 1) => {
      t = Math.max(0, t);
      const f = this.filter('lowpass', 420, 0.8, to),
        g = this.gain(0, f);
      this.osc('sawtooth', hz(m), t, d + 0.2, g, this.hum(loose * 2) + det);
      f.frequency.setValueAtTime(380, t);
      f.frequency.linearRampToValueAtTime(Math.min(9000, 420 + hz(m) * 4.4 * k), t + 0.05);
      f.frequency.setTargetAtTime(Math.min(8000, 700 + hz(m) * 1.8), t + 0.05, 0.16);
      this.env(g, t, 0.024, v * k, 0.8, 0.2, Math.max(0.06, d - 0.04), 0.045);
    };
  }
  /** wooden flutes for children: a sine, some of its third, some air */
  recorder(to: AudioNode, v: number, sour = 0): Play {
    const w = this.wave('recorder', (k) => [0, 1, 0.08, 0.24, 0.03, 0.05][k] ?? 0, 6),
      air = noise(this.c);
    return (t, m, d, k = 1) => {
      t = Math.max(0, t);
      const g = this.gain(0, to),
        f = hz(m),
        o = this.osc(w, f, t, d + 0.2, g, sour + this.hum(16));
      o.frequency.setValueAtTime(f * 1.02, t);
      o.frequency.setTargetAtTime(f, t, 0.025);
      this.env(g, t, 0.035, v * k, 0.9, 0.2, Math.max(0.05, d - 0.05), 0.03);
      const s = this.c.createBufferSource(),
        n = this.gain(0, this.filter('bandpass', f * 2, 2, to));
      s.buffer = air;
      s.loop = true;
      s.connect(n);
      s.start(t, this.r());
      s.stop(t + d + 0.1);
      this.env(n, t, 0.01, v * k * 0.5, 0.2, 0.04, Math.max(0.05, d - 0.05), 0.03);
    };
  }
  whistle(to: AudioNode, v: number): Play {
    const l = this.gain(20),
      o = this.c.createOscillator(),
      air = noise(this.c);
    o.frequency.value = 5.3;
    o.connect(l);
    o.start();
    return (t, m, d, k = 1) => {
      t = Math.max(0, t);
      const f = hz(m),
        g = this.gain(0, to),
        q = this.osc('sine', f, t, d + 0.4, g);
      q.frequency.setValueAtTime(f * 0.965, t);
      q.frequency.setTargetAtTime(f, t, 0.045);
      l.connect(q.detune);
      this.env(g, t, 0.06, v * k, 0.8, 0.3, Math.max(0.1, d - 0.08), 0.07);
      const s = this.c.createBufferSource(),
        n = this.gain(0, this.filter('bandpass', f, 6, to));
      s.buffer = air;
      s.loop = true;
      s.connect(n);
      s.start(t, this.r());
      s.stop(t + d + 0.3);
      this.env(n, t, 0.05, v * k * 0.35, 0.7, 0.2, Math.max(0.1, d - 0.08), 0.07);
    };
  }
  /** the four channels of a cheap toy or a machine in an arcade */
  pulse(to: AudioNode, v: number, duty: number): Play {
    const w = this.wave('pulse' + duty, (k) => (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty));
    return (t, m, d, k = 1) => {
      t = Math.max(0, t);
      const g = this.gain(0, to);
      g.gain.setValueAtTime(v * k, t);
      g.gain.linearRampToValueAtTime(v * k * 0.55, t + d * 0.9);
      g.gain.setValueAtTime(0, t + d * 0.94);
      this.osc(w, hz(m), t, d, g);
    };
  }
  /** bowed strings, several desks of them */
  strings(to: AudioNode, v: number, a = 0.14): Play {
    const f = this.filter('lowpass', 2600, 0.3, to);
    return (t, m, d, k = 1) => {
      const g = this.gain(0, f);
      for (const q of [-9, 3, 11]) this.lfo(4.6 + this.r() * 1.2, 7, this.osc('sawtooth', hz(m), t, d + 0.5, g, q).detune);
      this.env(g, t, Math.min(a, d * 0.4), v * k, 0.9, 0.4, d, 0.14);
    };
  }
  /** an electric guitar fifth into a small amplifier; connect `to` to an amp() */
  power(to: AudioNode): Play {
    return (t, m, d, k = 1) => {
      const g = this.gain(0, to);
      this.osc('sawtooth', hz(m), t, d + 0.05, g, -4);
      this.osc('sawtooth', hz(m + 7), t, d + 0.05, g, 3);
      this.env(g, t, 0.004, 0.16 * k, 0.7, 0.3, d, 0.015);
    };
  }
}
