// Drums and plucked strings as short recordings, made once from noise and arithmetic. Everybody who plays borrows from here.
import { dice, hz } from './theory';
export type Drum = 'kick' | 'thud' | 'snare' | 'rim' | 'gate' | 'hat' | 'brush' | 'sweep' | 'tom' | 'crash' | 'clap' | 'spoon' | 'tick' | 'block';
type Wave = Float32Array<ArrayBuffer>;
const kits = new Map<number, Kit>();
export const kit = (sr: number) => {
  let k = kits.get(sr);
  if (!k) kits.set(sr, (k = new Kit(sr)));
  return k;
};
export class Kit {
  private d: Partial<Record<Drum, Wave>> = {};
  private s = new Map<string, { d: Wave; f: number }>();
  constructor(public sr: number) {}
  private make(sec: number, f: (t: number, i: number) => number, thin = 0) {
    const d = new Float32Array(Math.round(sec * this.sr));
    for (let i = 0; i < d.length; i++) d[i] = f(i / this.sr, i);
    /* take the bottom out, once for every `thin` */
    for (let k = 0; k < thin; k++)
      for (let i = 0, p = 0; i < d.length; i++) {
        const x = d[i];
        d[i] = x - p;
        p = x;
      }
    const n = Math.min(120, d.length);
    for (let i = 0; i < n; i++) d[d.length - 1 - i] *= i / n;
    return d;
  }
  drum(k: Drum): Wave {
    const have = this.d[k];
    if (have) return have;
    const r = dice(k.charCodeAt(0) * 977 + k.length * 31),
      w = () => r() * 2 - 1,
      T = 2 * Math.PI,
      e = Math.exp;
    let ph = 0,
      l = 0;
    const M: Record<Drum, () => Wave> = {
      kick: () => this.make(0.32, (t) => ((ph += (T * (47 + 120 * e(-t * 38))) / this.sr), Math.sin(ph) * e(-t * 12) + w() * 0.16 * e(-t * 260))),
      thud: () => this.make(0.2, (t) => ((ph += (T * (95 + 60 * e(-t * 40))) / this.sr), Math.sin(ph) * e(-t * 24) * 0.8 + w() * 0.1 * e(-t * 160))),
      snare: () => {
        const n = this.make(0.26, (t) => w() * e(-t * 17) * 0.8, 1);
        for (let i = 0; i < n.length; i++) n[i] += Math.sin((T * 190 * i) / this.sr) * e((-i / this.sr) * 26) * 0.5;
        return n;
      },
      rim: () => this.make(0.08, (t) => (Math.sin(T * 1720 * t) * 0.5 + Math.sin(T * 820 * t) * 0.6 + w() * 0.3) * e(-t * 90)),
      gate: () =>
        this.make(0.24, (t) => ((l += (w() - l) * 0.6), l * (t < 0.16 ? 0.9 : 0.9 * e(-(t - 0.16) * 90)) + Math.sin(T * 175 * t) * e(-t * 20) * 0.5)),
      hat: () => this.make(0.07, (t) => w() * e(-t * 70), 2),
      brush: () => this.make(0.22, (t) => w() * Math.min(1, t * 34) * e(-t * 14) * 0.6, 1),
      sweep: () => this.make(0.55, (t) => w() * Math.sin(Math.min(1, t / 0.55) * Math.PI) * 0.3, 1),
      tom: () => this.make(0.45, (t) => ((ph += (T * (92 + 50 * e(-t * 20))) / this.sr), Math.sin(ph) * e(-t * 8) + w() * 0.12 * e(-t * 90))),
      crash: () => this.make(1.2, (t) => w() * e(-t * 4) * 0.6, 1),
      clap: () => this.make(0.18, (t) => ((l += (w() - l) * 0.75), l * (t < 0.03 ? e(-((t * 1000) % 10) * 0.35) : e(-(t - 0.03) * 32)) * 0.9), 1),
      spoon: () => this.make(0.05, (t) => (Math.sin(T * 2950 * t) + Math.sin(T * 4210 * t) * 0.6 + w() * 0.4) * e(-t * 130) * 0.6),
      tick: () => this.make(0.03, (t) => (Math.sin(T * 2350 * t) * 0.7 + w() * 0.5) * e(-t * 240)),
      block: () => this.make(0.09, (t) => (Math.sin(T * 1130 * t) + Math.sin(T * 1690 * t) * 0.35) * e(-t * 62) * 0.8),
    };
    return (this.d[k] = M[k]());
  }
  /** a plucked string. One recording serves three semitones; `f` is the pitch it really has. `br` 0..1: how hard the pick is */
  string(m: number, br: number, len = 1.6): { d: Wave; f: number } {
    const k = Math.round(m / 3) * 3,
      id = `${k}/${br}/${len}`;
    let s = this.s.get(id);
    if (s) return s;
    const L = Math.floor(this.sr / hz(k)),
      r = dice(k * 131 + 7),
      z = new Float32Array(L),
      p = Math.max(1, Math.round(L / 5));
    for (let i = 0, q = 0; i < L; i++) z[i] = q += (r() * 2 - 1 - q) * br;
    /* plucked a fifth of the way along: that overtone is missing */
    for (let i = L - 1; i >= p; i--) z[i] -= z[i - p] * 0.7;
    let mean = 0;
    for (const x of z) mean += x / L;
    const g = 0.001 ** (1 / (hz(k) * (k < 45 ? 5 : k < 55 ? 3.6 : k < 70 ? 2.4 : 1.6)));
    for (let i = 0; i < L; i++) z[i] -= mean;
    let i = 0;
    const d = this.make(len, () => {
      const a = z[i];
      z[i] = (a + z[(i + 1) % L]) * 0.5 * g;
      i = (i + 1) % L;
      return a;
    });
    let pk = 0;
    for (const x of d) pk = Math.max(pk, Math.abs(x));
    for (let i = 0; i < d.length; i++) d[i] *= 0.8 / (pk || 1);
    this.s.set(id, (s = { d, f: this.sr / (L - 0.5) }));
    return s;
  }
  /** a steel string of a kantele, plucked with the flesh of the finger. It is tied with a knot, so it swings in two ways that do not quite agree: that is the slow beating.
   * One recording serves three semitones. `keep`: somebody will play it again */
  steel(m: number, keep = true): { d: Wave; f: number } {
    const k = Math.round(m / 3) * 3,
      id = 'steel' + k,
      have = this.s.get(id);
    if (have) return have;
    const f = hz(k),
      T = 1.5 - Math.min(1, Math.max(0, (k - 36) / 60)),
      d = new Float32Array(Math.round(this.sr * (0.7 + 2.5 * T))),
      n = d.length;
    for (let q = 1; q <= 12; q++) {
      const p = f * q * (1 + 6e-5 * q * q);
      if (p > Math.min(9500, this.sr * 0.45)) break;
      /* a third of the way along; and what the box likes to hear */
      const box = (h: number, w: number) => 1 / (1 + (w * Math.log2(p / h)) ** 2),
        v = (Math.abs(Math.sin(Math.PI * q * 0.29)) / q ** 1.3) * (q === 2 ? 1.5 : 1) * (1 + 0.6 * box(310, 2.2) + 0.33 * box(1250, 1.6));
      for (const [cents, w, e] of [
        [-1.4, 0.6, 1],
        [1.4, 0.4, 1.5],
      ]) {
        const a = (2 * Math.PI * p * 2 ** (cents / 1200)) / this.sr,
          g = Math.exp(-(1 + 0.4 * (q - 1)) / (this.sr * T * e)),
          c = Math.cos(a) * g,
          z = Math.sin(a) * g;
        for (let i = 0, x = 0, y = v * w; i < n; i++) {
          d[i] += x;
          const X = x * c + y * z;
          y = y * c - x * z;
          x = X;
        }
      }
    }
    let pk = 0;
    for (const x of d) pk = Math.max(pk, Math.abs(x));
    const end = Math.round(this.sr * 0.3);
    for (let i = 0; i < n; i++) d[i] *= (0.8 / (pk || 1)) * Math.min(1, (n - i) / end);
    const s = { d, f };
    if (keep) this.s.set(id, s);
    return s;
  }
}
