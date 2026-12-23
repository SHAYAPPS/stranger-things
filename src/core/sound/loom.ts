// Sounds that go on: a fridge, forty clocks, the drowned town. Each is worked out once, on a clock that runs as fast as it can and away from the
// picture, and played from memory after that: one source instead of thirty. The end of a round joins its beginning without a seam.
import { rng } from '../util';
import { Syn, type Node_ } from './syn';

/** [times a second, how much of the thing moves, 0 to 1] */
type Sway = [number, number];
/**
 * A workbench on which everything comes round again after L seconds. Two rounds are played and the second is kept: whatever hangs over the end of the
 * first (the tail of a bell, the memory of a filter) is there at the beginning of the second.
 */
export class Loom extends Syn {
  constructor(
    c: BaseAudioContext,
    nb: Record<string, AudioBuffer>,
    /** seconds in a round. Noise wants a multiple of 3 */ readonly L: number,
    readonly out: Node_,
    private seed = 7,
  ) {
    super();
    this.c = c;
    this.nb = nb;
    this.r = rng(seed);
  }
  /** the nearest number of times a second that fits the round */
  fit(f: number) {
    return Math.max(1, Math.round(f * this.L)) / this.L;
  }
  /** moves something up and down */
  sway(p: AudioParam, base: number, [f, k]: Sway) {
    const l = this.c!.createOscillator(),
      g = this.c!.createGain();
    l.frequency.value = this.fit(f);
    g.gain.value = base * k;
    l.connect(g);
    g.connect(p);
    l.start(0);
  }
  /** a value that wanders between lo and hi and comes back to where it began: gusts, a voice, an engine that is not quite even */
  wander(p: AudioParam, lo: number, hi: number, n: number) {
    const a = Array.from({ length: n }, () => lo + (hi - lo) * Math.pow(this.r(), 1.4));
    p.setValueAtTime(a[0], 0);
    for (let q = 0; q < 2; q++) for (let i = 1; i <= n; i++) p.linearRampToValueAtTime(a[i % n], (q + i / n) * this.L);
  }
  /** a note that goes on */
  tone(w: OscillatorType, f: number, v: number, sway?: Sway | null, to: Node_ = this.out) {
    const o = this.c!.createOscillator(),
      g = this.gain(to, v);
    o.type = w;
    o.frequency.value = this.fit(f);
    if (sway) this.sway(g.gain, v, sway);
    o.connect(g);
    o.start(0);
    return { o, g };
  }
  /** noise that goes on. In a long round it is laid double, at two speeds, so that nobody hears it come round */
  hiss(k: string, ty: BiquadFilterType, f: number, q: number, v: number, sway?: Sway | null, to: Node_ = this.out) {
    const g = this.gain(to, v),
      b = this.filt(g, ty, f, q),
      n = Math.round(this.L / 3);
    for (const m of n > 2 ? [n - 1, n + 1] : [n]) {
      const s = this.c!.createBufferSource();
      s.buffer = this.nb[k];
      s.loop = true;
      s.playbackRate.value = m / n;
      s.connect(n > 2 ? this.gain(b, 0.72) : b);
      s.start(0, 0);
    }
    if (sway) this.sway(g.gain, v, sway);
    return { g, b };
  }
  private calls = 0;
  /** things that happen in it: `n` of them somewhere, or at these times (in seconds) */
  each(n: number | number[], f: (t: number, i: number) => void) {
    for (const _ of this.many(n, f));
  }
  /** the same for hundreds of them: after every sixty the picture gets its turn. For recipes with a star, `f: function* (S) { yield* S.many(...) }` */
  *many(n: number | number[], f: (t: number, i: number) => void): Generator<void> {
    const keep = this.r,
      s = this.seed * 131 + ++this.calls * 17;
    let k = 0;
    for (let q = 0; q < 2; q++) {
      this.r = rng(s);
      const at = typeof n === 'number' ? Array.from({ length: n }, () => this.r() * this.L) : n;
      for (const [i, t] of at.entries()) {
        f(q * this.L + t, i);
        if (++k % 60 === 0) yield;
      }
    }
    this.r = keep;
  }
  /** `n` things, evenly spread, each up to `off` of its place too early or too late */
  even(n: number, off: number, f: (t: number, i: number) => void) {
    this.each(this.spread(n, off), f);
  }
  /** only the times of it */
  spread(n: number, off: number) {
    return Array.from({ length: n }, (_, i) => (((i + (this.r() - 0.5) * off) / n) * this.L + this.L) % this.L);
  }
  /**
   * Somebody talking in the distance, without words: a buzz with the vowels of a mouth, in syllables, with a melody. `f` is how high, `v` how loud, `busy`
   * how much of the time they talk. A crowd is twelve of these
   */
  talker(to: Node_, f: number, v: number, busy = 0.6, o: { rate?: number; lo?: number; hi?: number; w?: OscillatorType } = {}) {
    const c = this.c!,
      s = c.createOscillator(),
      g = c.createGain(),
      n = Math.round(this.L * (o.rate ?? 4.6)),
      f1 = this.filt(this.gain(to, 1.5), 'bandpass', 520, 4),
      f2 = this.filt(this.gain(to, 0.9), 'bandpass', 1500, 6),
      hiss = this.hiss('white', 'bandpass', 3600, 0.9, 0, null, to),
      R = this.r;
    s.type = o.w || 'sawtooth';
    s.connect(g);
    g.connect(f1);
    g.connect(f2);
    let on = R() < busy,
      left = 3 + Math.floor(R() * 8);
    const syl = Array.from({ length: n }, () => {
      if (--left < 0) {
        on = !on;
        left = on ? 4 + Math.floor(R() * 9) : Math.max(2, Math.floor((R() * 9 * (1 - busy)) / busy) + 1);
      }
      const fall = on && left < 2 ? 0.86 : 1;
      return [on ? 0.35 + 0.65 * R() : 0, f * fall * Math.pow(2, (R() - 0.45) * 0.55), (o.lo ?? 320) + R() * 480, (o.hi ?? 900) + R() * 1300, R()];
    });
    s.frequency.setValueAtTime(syl[0][1], 0);
    g.gain.setValueAtTime(0, 0);
    for (let q = 0; q < 2; q++)
      syl.forEach(([a, h, x, y, k], i) => {
        const d = this.L / n,
          t = q * this.L + (i + 0.16 * k) * d;
        g.gain.setTargetAtTime(a * v, t, 0.022);
        g.gain.setTargetAtTime(a * v * 0.12, t + d * 0.62, 0.03);
        s.frequency.setTargetAtTime(h, t, 0.05);
        f1.frequency.setTargetAtTime(x, t, 0.03);
        f2.frequency.setTargetAtTime(y, t, 0.03);
        /* an s, a t, a k now and then */
        if (a && k > 0.6) {
          hiss.g.gain.setTargetAtTime(v * 0.3 * k, t + d * 0.72, 0.012);
          hiss.g.gain.setTargetAtTime(0, t + d * 0.88, 0.014);
        }
      });
    s.start(0);
    return g;
  }
}
export type Recipe = {
  /** seconds in a round */ L: number;
  /** how loud it is at v 1, LUFS */ lv: number;
  /** what w.sound() multiplies by, so that v 1 is standing right beside the thing */ near?: number;
  /** dull things need fewer samples */ sr?: number;
  /** played once, not round and round: a bell */ once?: boolean;
  /** what is made of single strokes would shrink when it goes faster: at these rates another picture of the same thing takes over */ gears?: Record<
    number,
    string
  >;
  /** puts it together. With hundreds of parts it is a function with a star and stops for breath now and then */ f: (
    S: Loom,
  ) => void | Generator<void>;
};
type Cake = { b: AudioBuffer | null; wait: ((b: AudioBuffer) => void)[]; at: number };
/** works things out one after the other, away from the picture, and forgets what has not been heard for longest */
export class Oven {
  private m = new Map<string, Cake>();
  private todo: { k: string; go: () => Promise<AudioBuffer> }[] = [];
  private busy = false;
  private idle: (() => void)[] = [];
  private n = 0;
  /** seconds of work so far, and bytes kept */ spent = 0;
  constructor(private S: Syn) {}
  get bytes() {
    let n = 0;
    for (const x of this.m.values()) if (x.b) n += x.b.length * x.b.numberOfChannels * 4;
    return n;
  }
  has(k: string) {
    return !!this.m.get(k)?.b;
  }
  /** the finished thing, or nothing yet: then it is put in, and `then` is called with it */
  get(k: string, r: Recipe, then?: (b: AudioBuffer) => void, seed = 7): AudioBuffer | null {
    let x = this.m.get(k);
    if (x) {
      x.at = ++this.n;
      if (!x.b && then) x.wait.push(then);
      return x.b;
    }
    x = { b: null, wait: then ? [then] : [], at: ++this.n };
    this.m.set(k, x);
    this.todo.push({ k, go: () => this.bake(r, seed) });
    this.next();
    return null;
  }
  private async bake(r: Recipe, seed: number) {
    const sr = Math.min(r.sr ?? 48000, this.S.c!.sampleRate),
      n = Math.round(r.L * sr),
      O = window.OfflineAudioContext || (window as any).webkitOfflineAudioContext,
      m = r.once ? 0 : n,
      c: OfflineAudioContext = new O(1, n + m, sr);
    const work = r.f(new Loom(c, this.S.nb, r.L, c.destination, seed));
    if (work) while (!work.next().done) await new Promise<void>((ok) => setTimeout(ok));
    const b = await new Promise<AudioBuffer>((ok, no) => {
        c.oncomplete = (e) => ok(e.renderedBuffer);
        c.startRendering()?.then?.(ok, no);
      }),
      out = this.S.c!.createBuffer(1, n, sr);
    out.copyToChannel(b.getChannelData(0).subarray(m), 0);
    return out;
  }
  private async next() {
    if (this.busy) return;
    this.busy = true;
    while (this.todo.length) {
      const { k, go } = this.todo.shift()!,
        x = this.m.get(k)!;
      try {
        x.b = await go();
        for (const f of x.wait) f(x.b);
      } catch (e) {
        console.warn('[sound] could not make ' + k, e);
        this.m.delete(k);
      }
      x.wait = [];
      /* 28 MB is about eight places */
      while (this.bytes > 28e6) {
        let old = '',
          at = 1e9;
        for (const [q, y] of this.m) if (y.b && y.at < at && q !== k) ((at = y.at), (old = q));
        if (!old) break;
        this.m.delete(old);
      }
    }
    this.busy = false;
    this.idle.splice(0).forEach((f) => f());
  }
  /** when nothing is in it any more */
  ready() {
    return this.busy ? new Promise<void>((ok) => this.idle.push(ok)) : Promise.resolve();
  }
}
