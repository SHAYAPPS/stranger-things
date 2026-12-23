// The little loudspeaker under the marquee. What it plays is written down in noises.ts.
import { A } from '../../core/audio';
import { clamp } from './game';
import { BOOK, notes } from './noises';
/** what the voices that go on and on sound like: [wave, loudness, where the top is cut off, wobble in hundredths of a halftone] */
const VOICES: Record<string, [OscillatorType, number, number, number][]> = {
  sawmill: [
    ['sawtooth', 0.13, 1900, 14],
    ['triangle', 0.16, 4000, 22],
  ],
  rustbelt: [['square', 0.15, 240, 8]],
};
export class Speaker {
  private out: GainNode | null = null;
  private thin: PeriodicWave | null = null;
  private going: ({ s: OscillatorNode; g: GainNode; f: BiquadFilterNode; l: OscillatorNode } | null)[] = [];
  private last = new Map<string, number>();
  /** not a sound: the machine is showing itself off to an empty room */
  mute = false;
  constructor(
    private id: string,
    private v = 0.9,
  ) {}
  /** a cheap little loudspeaker in a wooden box, and the room behind you */
  private get box() {
    const c = A.c;
    if (!c || c.state !== 'running') return null;
    if (this.out) return this.out;
    const g = c.createGain(),
      hp = c.createBiquadFilter(),
      wood = c.createBiquadFilter(),
      lp = c.createBiquadFilter();
    g.gain.value = 0.75;
    hp.type = 'highpass';
    hp.frequency.value = 95;
    wood.type = 'peaking';
    wood.frequency.value = 1300;
    wood.gain.value = 3;
    wood.Q.value = 0.8;
    lp.type = 'lowpass';
    lp.frequency.value = 6200;
    g.connect(hp);
    hp.connect(wood);
    wood.connect(lp);
    lp.connect(A.node({ v: this.v, bus: 'sfx', rev: 0.08 }));
    const n = 24,
      im = new Float32Array(n);
    for (let i = 1; i < n; i++) im[i] = ((2 / (i * Math.PI)) * (1 - Math.cos(i * Math.PI * 0.25))) / 1.2;
    this.thin = c.createPeriodicWave(new Float32Array(n), im);
    return (this.out = g);
  }
  /** `r`: higher or lower. `v`: louder or softer */
  play(name: string, r = 1, v = 1) {
    if (this.mute || v <= 0) return;
    const own = this.id + ':' + name,
      key = own in BOOK ? own : name,
      d = this.box,
      c = A.c;
    if (!d || !c || !(key in BOOK)) return;
    const t = c.currentTime + 0.004;
    /* two of the same at once are only louder */
    if (t - (this.last.get(key) ?? -1) < 0.012) return;
    this.last.set(key, t);
    for (const n of notes(key)) {
      const at = t + n.at,
        f = n.f * r,
        to = n.to ? n.to * r : 0,
        a = n.a || 0.003;
      if (n.w === 'n') A.nz(d, at, n.d, n.v * v, { f: Math.min(f, 12000), to: to || undefined, q: 0.9, a });
      else if (n.w === 'b' || n.w === 'd') A.bellAt(d, at, f, n.v * v, n.d, n.w === 'b');
      else {
        const o = A.osc(d, at, f, n.d, n.v * v, {
          w: n.w === 't' ? 'triangle' : n.w === 's' ? 'sawtooth' : 'square',
          to: to || undefined,
          a,
          hold: n.d > 0.12,
          vib: n.wob || undefined,
          vf: 11,
        });
        if (n.w === 'p' && this.thin) o.setPeriodicWave(this.thin);
      }
    }
  }
  /** a sound that does not stop: say again how high and how loud, as often as you like */
  voice(i: number, f: number, v: number) {
    const k = VOICES[this.id]?.[i],
      c = A.c;
    if (!k || !c) return;
    let o = this.going[i];
    if (!o) {
      if (v <= 0 || this.mute) return;
      const d = this.box;
      if (!d) return;
      const s = c.createOscillator(),
        g = c.createGain(),
        lp = c.createBiquadFilter(),
        l = c.createOscillator(),
        lg = c.createGain();
      s.type = k[0];
      s.frequency.value = f;
      g.gain.value = 0;
      lp.type = 'lowpass';
      lp.frequency.value = k[2];
      l.frequency.value = 5.4;
      lg.gain.value = k[3];
      l.connect(lg);
      lg.connect(s.detune);
      s.connect(lp);
      lp.connect(g);
      g.connect(d);
      s.start();
      l.start();
      o = this.going[i] = { s, g, f: lp, l };
    }
    const t = c.currentTime;
    o.s.frequency.setTargetAtTime(Math.max(20, f), t, 0.012);
    o.g.gain.setTargetAtTime(this.mute ? 0 : clamp(v) * k[1], t, 0.02);
  }
  /** everything that goes on stops */
  hush() {
    const c = A.c;
    for (const o of this.going) if (o && c) o.g.gain.setTargetAtTime(0, c.currentTime, 0.03);
  }
  /** pull the plug */
  stop() {
    const c = A.c;
    for (const o of this.going)
      if (o && c) {
        o.g.gain.setTargetAtTime(0, c.currentTime, 0.03);
        o.s.stop(c.currentTime + 0.3);
        o.l.stop(c.currentTime + 0.3);
      }
    this.going = [];
    const g = this.out;
    this.out = null;
    if (g && c) {
      g.gain.setTargetAtTime(0, c.currentTime + 0.6, 0.2);
    }
  }
}
