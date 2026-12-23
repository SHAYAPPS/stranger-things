// The workbench: everything the effects, the loops and the voices are made with. It knows nothing about the game, only about a clock and some nodes,
// so the same recipe can play live or be worked out ahead of time (see loops.ts).
import { rng, type RNG } from '../util';
export type Node_ = AudioNode;
/** Wren's five bells, A E D B C. The score is built from them, and so are a few people: see OWN_NOTE */
export const BELLS = [69, 76, 74, 71, 72];
/** MIDI note number to hertz */
export const hz = (n: number) => 440 * Math.pow(2, (n - 69) / 12);
/** The five bell notes belong to people as well: the bell on their bicycle, how their name rings when something of theirs is found */
export const OWN_NOTE: Record<string, number> = { june: BELLS[0], dez: BELLS[1], toby: BELLS[2], vic: BELLS[3], wren: BELLS[4] };
export type Colour = 'white' | 'pink' | 'brown' | 'dust';
/** what a thing is made of, for `knock` */
export type Stuff =
  'wood' | 'hollow' | 'ply' | 'steel' | 'tin' | 'iron' | 'brass' | 'glass' | 'china' | 'coin' | 'plastic' | 'stone' | 'card' | 'soft';
/** what rings when it is struck: [times the lowest note, how loud, seconds until it is gone], the lowest note it is worked out for, and the knock itself */
const STUFF: Record<Stuff, { f: number; m: [number, number, number][]; k: [f: number, ms: number, v: number]; ms?: number }> = {
  wood: {
    f: 420,
    m: [
      [1, 1, 0.09],
      [1.58, 0.6, 0.065],
      [2.24, 0.4, 0.05],
      [2.92, 0.26, 0.035],
      [4.1, 0.16, 0.024],
    ],
    k: [2400, 5, 0.7],
  },
  hollow: {
    f: 130,
    m: [
      [1, 1, 0.26],
      [1.87, 0.66, 0.17],
      [2.71, 0.42, 0.11],
      [4.2, 0.24, 0.07],
      [6.6, 0.12, 0.045],
    ],
    k: [900, 11, 0.8],
  },
  ply: {
    f: 210,
    m: [
      [1, 1, 0.12],
      [1.41, 0.8, 0.1],
      [2.33, 0.5, 0.08],
      [3.1, 0.35, 0.05],
    ],
    k: [1500, 9, 0.9],
  },
  steel: {
    f: 620,
    m: [
      [1, 0.5, 0.8],
      [1.47, 0.8, 0.7],
      [2.09, 1, 0.55],
      [2.56, 0.7, 0.5],
      [3.39, 0.55, 0.36],
      [4.66, 0.4, 0.25],
      [6.1, 0.25, 0.16],
    ],
    k: [5200, 3, 0.6],
  },
  tin: {
    f: 700,
    m: [
      [1, 1, 0.16],
      [1.34, 0.8, 0.13],
      [1.79, 0.75, 0.11],
      [2.5, 0.55, 0.075],
      [3.6, 0.36, 0.05],
    ],
    k: [4200, 5, 0.8],
  },
  iron: {
    f: 380,
    m: [
      [1, 1, 1.5],
      [2.76, 0.7, 0.9],
      [5.4, 0.42, 0.45],
      [8.93, 0.2, 0.2],
    ],
    k: [3600, 4, 0.5],
  },
  brass: {
    f: 1180,
    m: [
      [1, 1, 1.6],
      [2.02, 0.35, 1.1],
      [2.71, 0.5, 0.85],
      [5.2, 0.32, 0.45],
      [8.1, 0.15, 0.2],
    ],
    k: [6000, 3, 0.35],
  },
  glass: {
    f: 1650,
    m: [
      [1, 1, 0.5],
      [2.32, 0.55, 0.32],
      [4.25, 0.3, 0.18],
      [6.63, 0.15, 0.1],
    ],
    k: [7500, 2, 0.5],
  },
  china: {
    f: 1900,
    m: [
      [1, 1, 0.13],
      [1.83, 0.75, 0.1],
      [2.91, 0.45, 0.07],
      [4.36, 0.25, 0.045],
    ],
    k: [6500, 3, 0.6],
  },
  coin: {
    f: 4700,
    m: [
      [1, 1, 0.22],
      [1.52, 0.8, 0.17],
      [2.26, 0.4, 0.09],
      [2.9, 0.25, 0.06],
    ],
    k: [8000, 2, 0.4],
  },
  plastic: {
    f: 900,
    m: [
      [1, 1, 0.034],
      [1.7, 0.7, 0.026],
      [2.63, 0.4, 0.018],
      [4.4, 0.2, 0.012],
    ],
    k: [3200, 3, 0.7],
  },
  stone: {
    f: 760,
    m: [
      [1, 0.6, 0.03],
      [2.2, 0.35, 0.02],
    ],
    k: [2600, 9, 1.2],
  },
  card: {
    f: 330,
    m: [
      [1, 0.5, 0.03],
      [2.4, 0.2, 0.018],
    ],
    k: [2100, 8, 1],
  },
  soft: {
    f: 90,
    m: [
      [1, 1, 0.13],
      [1.7, 0.3, 0.07],
    ],
    k: [340, 26, 0.7],
  },
};
/** plain fast noise. It need not be good, only different every time */
const dice = (seed: number) => {
  let a = seed | 0 || 1;
  return () => {
    a ^= a << 13;
    a ^= a >>> 17;
    a ^= a << 5;
    return (a >>> 0) / 2147483648 - 1;
  };
};
/** one round of noise that joins up with itself: the filters are run twice, and the second round starts where the first one ended */
export function noise(c: BaseAudioContext, k: Colour, sec: number, seed = 1) {
  const sr = c.sampleRate,
    n = Math.round(sr * sec),
    b = c.createBuffer(1, n, sr),
    d = b.getChannelData(0),
    r = dice(seed * 7919 + k.length * 104729);
  if (k === 'dust') {
    /* a speck now and then, most of them small: rain, a fire, an old record */
    const m = Math.round(sec * 34);
    for (let i = 0; i < m; i++) {
      const at = Math.floor(((r() + 1) / 2) * n) % n,
        v = Math.pow(Math.abs(r()), 2.6) * (r() < 0 ? -1 : 1);
      d[at] += v;
      d[(at + 1) % n] += v * 0.5;
    }
    return b;
  }
  for (let i = 0; i < n; i++) d[i] = r();
  if (k === 'white') {
    for (let i = 0; i < n; i++) d[i] *= 0.6;
    return b;
  }
  let p0 = 0,
    p1 = 0,
    p2 = 0,
    l = 0;
  for (let q = 0; q < 2; q++)
    for (let i = 0; i < n; i++) {
      const w = d[i];
      let v;
      if (k === 'pink') {
        p0 = 0.997 * p0 + w * 0.03;
        p1 = 0.963 * p1 + w * 0.09;
        p2 = 0.57 * p2 + w * 0.25;
        v = (p0 + p1 + p2 + w * 0.05) * 0.8;
      } else {
        l = (l + 0.02 * w) / 1.02;
        v = l * 3.2;
      }
      if (q) d[i] = v;
    }
  return b;
}
const struck = new Map<string, AudioBuffer>();
/** the sound of one knock on a material, worked out once for the whole game: a click, and a few notes that die away. Three ways of hitting it */
function struckOn(c: BaseAudioContext, s: Stuff, way: number) {
  const sr = c.sampleRate,
    key = sr + s + way,
    had = struck.get(key);
  if (had) return had;
  const S = STUFF[s],
    r = dice(s.length * 733 + s.charCodeAt(1) * 31 + way * 9973),
    n = Math.ceil(sr * (Math.max(...S.m.map((x) => x[2])) * 1.02 + 0.012)),
    b = c.createBuffer(1, n, sr),
    d = b.getChannelData(0);
  let sum = 0;
  for (const [q, a, sec] of S.m) {
    /* a damped note as a little recursion: two multiplications a sample. Where it is struck changes how much of each note there is */
    const w = (2 * Math.PI * S.f * q * (1 + 0.012 * r())) / sr,
      k = Math.pow(0.001, 1 / (sec * sr)),
      A = a * (0.75 + 0.25 * r()),
      k1 = 2 * k * Math.cos(w),
      k2 = k * k;
    let y1 = -Math.sin(w) * k * A,
      y2 = 0;
    sum += Math.abs(A);
    if (w > 3) continue;
    for (let i = 0; i < n; i++) {
      const y = k1 * y1 - k2 * y2;
      d[i] += y;
      y2 = y1;
      y1 = y;
    }
  }
  const [kf, ms, kv] = S.k,
    kn = Math.floor((sr * ms * 4) / 1000),
    a1 = Math.exp((-2 * Math.PI * kf) / sr);
  let lo = 0,
    hi = 0;
  for (let i = 0; i < kn && i < n; i++) {
    const w = r();
    lo = lo * a1 + w * (1 - a1);
    hi = hi * 0.93 + lo * 0.07;
    d[i] += (lo - hi) * kv * sum * 0.9 * Math.exp((-i / kn) * 5);
  }
  let pk = 0;
  for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(d[i]));
  for (let i = 0; i < n; i++) d[i] /= pk;
  struck.set(key, b);
  return b;
}
/** the big room, which bells, loons, scares and the score share: noise that dies away and gets duller while it does. In pieces */
export function* bigRoom(sr: number, out: [Float32Array, Float32Array]): Generator<void> {
  const r = dice(4242);
  for (const d of out) {
    const n = d.length;
    let l = 0;
    for (let i = 0; i < n; i++) {
      const t = i / n;
      l += (r() - l) * (0.7 - 0.58 * t);
      d[i] = l * Math.pow(1 - t, 2.6) * (i < 900 ? i / 900 : 1);
      if ((i & 8191) === 8191) yield;
    }
  }
}
const COLOURS: Colour[] = ['white', 'pink', 'brown', 'dust'],
  early: { sr: number; nb: Record<string, AudioBuffer>; room: [Float32Array, Float32Array] | null } = { sr: 48000, nb: {}, room: null };
let work: Generator<void> | null = null;
/** seconds the big room answers */ const BIG = 3.4;
function* everything(c: BaseAudioContext): Generator<void> {
  const n = Math.round(early.sr * BIG),
    room: [Float32Array, Float32Array] = [new Float32Array(n), new Float32Array(n)];
  yield* bigRoom(early.sr, room);
  early.room = room;
  for (const k of COLOURS) {
    early.nb[k] = noise(c, k, 3, 3);
    yield;
  }
  for (const s in STUFF)
    for (let way = 0; way < 3; way++) {
      struckOn(c, s as Stuff, way);
      yield;
    }
}
/**
 * What takes a fifth of a second all in all is worked out in little pieces while nobody has pressed anything yet, or while there is nothing else to do:
 * the big room, four noises, and every material that anything is made of. Call it once a picture; true when there is nothing left
 */
export function warm(ms = 2) {
  if (!work) {
    if (typeof AudioBuffer !== 'function') return true;
    const sr = early.sr;
    work = everything({
      sampleRate: sr,
      createBuffer: (numberOfChannels: number, length: number, sampleRate: number) => new AudioBuffer({ numberOfChannels, length, sampleRate }),
    } as any);
  }
  const end = performance.now() + ms;
  while (performance.now() < end) if (work.next().done) return true;
  return false;
}
/** the big room for this clock: the one that is ready, stretched to fit if it has to be, or worked out now */
export function roomFor(c: BaseAudioContext) {
  const sr = c.sampleRate,
    n = Math.round(sr * BIG),
    b = c.createBuffer(2, n, sr),
    out: [Float32Array, Float32Array] = [b.getChannelData(0), b.getChannelData(1)],
    had = early.room;
  if (!had) for (const _ of bigRoom(sr, out));
  else if (sr === early.sr) out.forEach((d, q) => d.set(had[q].subarray(0, n)));
  else
    out.forEach((d, q) => {
      const a = had[q],
        k = early.sr / sr;
      for (let i = 0; i < n; i++) {
        const x = i * k,
          j = Math.min(a.length - 2, Math.floor(x));
        d[i] = a[j] + (a[j + 1] - a[j]) * (x - j);
      }
    });
  return b;
}
export type OscO = {
  w?: OscillatorType;
  a?: number;
  to?: number;
  det?: number;
  /** it stays as loud as it is for more than half of its length, or for this part of it, before it goes */ hold?: boolean | number;
  vib?: number;
  vf?: number;
  /** a way for the pitch to go: [[seconds from the start, hertz], ...] */
  path?: number[][];
};
export type NzO = { k?: string; ty?: BiquadFilterType; f?: number; to?: number; q?: number; a?: number; hold?: boolean | number; path?: number[][] };
export class Syn {
  c: BaseAudioContext | null = null;
  nb: Record<string, AudioBuffer> = {};
  /** the dice: a number from 0 to 1, different every time */ r: RNG = rng(77);
  /** a number between a and b, different every time */
  rand(a = 0, b = 1) {
    return this.r.r(a, b);
  }
  protected noises(sec = 3) {
    for (const k of COLOURS) this.nb[k] = early.nb[k] ?? noise(this.c!, k, sec, 3);
  }
  gain(to: Node_ | AudioParam, v = 1) {
    const g = this.c!.createGain();
    g.gain.value = v;
    g.connect(to as AudioNode);
    return g;
  }
  filt(to: Node_, ty: BiquadFilterType, f: number, q = 0.7, g = 0) {
    const b = this.c!.createBiquadFilter();
    b.type = ty;
    b.frequency.value = f;
    b.Q.value = q;
    b.gain.value = g;
    b.connect(to);
    return b;
  }
  osc(d: Node_, t: number, f: number, dur: number, v: number, o: OscO = {}) {
    const c = this.c!,
      s = c.createOscillator(),
      g = c.createGain();
    s.type = o.w || 'sine';
    s.frequency.setValueAtTime(Math.max(1, f), t);
    if (o.to) s.frequency.exponentialRampToValueAtTime(Math.max(1, o.to), t + dur);
    if (o.path) for (const [q, h] of o.path) s.frequency.linearRampToValueAtTime(Math.max(1, h), t + q);
    if (o.det) s.detune.value = o.det;
    if (o.vib) {
      const l = c.createOscillator(),
        lg = c.createGain();
      l.frequency.value = o.vf || 5;
      lg.gain.value = o.vib;
      l.connect(lg);
      lg.connect(s.detune);
      l.start(t);
      l.stop(t + dur + 0.05);
    }
    const a = o.a ?? 0.004;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + a);
    if (o.hold) {
      g.gain.setValueAtTime(v, t + Math.max(a, dur * (o.hold === true ? 0.6 : o.hold)));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    } else g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(g);
    g.connect(d);
    s.start(t);
    s.stop(t + dur + 0.03);
    return s;
  }
  nz(d: Node_, t: number, dur: number, v: number, o: NzO = {}) {
    const c = this.c!,
      s = c.createBufferSource(),
      f = c.createBiquadFilter(),
      g = c.createGain();
    s.buffer = this.nb[o.k || 'white'];
    s.loop = true;
    f.type = o.ty || 'bandpass';
    f.frequency.setValueAtTime(o.f || 1000, t);
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    if (o.path) for (const [q, h] of o.path) f.frequency.linearRampToValueAtTime(h, t + q);
    f.Q.value = o.q ?? 0.8;
    const a = o.a ?? 0.003;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + a);
    if (o.hold) g.gain.setValueAtTime(v, t + Math.max(a, dur * (o.hold === true ? 0.6 : o.hold)));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f);
    f.connect(g);
    g.connect(d);
    s.start(t, this.r() * 2);
    s.stop(t + dur + 0.03);
    return s;
  }
  bellAt(d: Node_, t: number, f: number, v: number, dur: number, big = true) {
    for (const [m, a, k] of big
      ? [
          [0.5, 0.6, 1],
          [1, 1, 0.8],
          [1.19, 0.62, 0.62],
          [1.5, 0.3, 0.5],
          [2, 0.75, 0.42],
          [2.52, 0.22, 0.26],
          [3.01, 0.25, 0.2],
          [4.17, 0.18, 0.12],
          [5.43, 0.12, 0.08],
        ]
      : [
          [1, 1, 1],
          [2.71, 0.5, 0.5],
          [5.2, 0.32, 0.25],
          [8.1, 0.15, 0.1],
        ]) {
      this.osc(d, t, f * m, dur * k, v * a * 0.3, { a: 0.002 });
      this.osc(d, t, f * m * 1.0013, dur * k, v * a * 0.18, { a: 0.002 });
    }
    this.nz(d, t, 0.05, v * 0.4, { f: f * 5, q: 1 });
  }
  /** something is struck. `f` is its lowest note in hertz (the size of the thing), `v` how hard. Two nodes, however much rings */
  knock(d: Node_, t: number, s: Stuff, f: number, v: number, o: { cut?: number } = {}) {
    const c = this.c!,
      b = c.createBufferSource(),
      g = c.createGain();
    b.buffer = struckOn(c, s, Math.floor(this.r() * 3));
    b.playbackRate.value = Math.max(0.05, (f / STUFF[s].f) * (0.985 + 0.03 * this.r()));
    g.gain.setValueAtTime(v * (0.88 + 0.24 * this.r()), t);
    /* a hand on it: cut off the ringing */
    if (o.cut) g.gain.setTargetAtTime(0, t + o.cut, o.cut * 0.35);
    b.connect(g);
    g.connect(d);
    b.start(t);
    if (o.cut) b.stop(t + o.cut * 3.5);
    return b;
  }
  /** many small noises in one: gravel, paper, beads, a chain. One noise whose gain jumps `n` times. `when(u)` spreads them (0..1 in, 0..1 out), `v` may follow u */
  spikes(
    d: Node_,
    t: number,
    dur: number,
    n: number,
    v: number | ((u: number) => number),
    o: { k?: string; ty?: BiquadFilterType; f?: number; to?: number; q?: number; ms?: number; when?: (u: number) => number; even?: boolean } = {},
  ) {
    const c = this.c!,
      s = c.createBufferSource(),
      f = c.createBiquadFilter(),
      g = c.createGain(),
      R = this.r,
      ts: number[] = [];
    s.buffer = this.nb[o.k || 'white'];
    s.loop = true;
    f.type = o.ty || 'bandpass';
    f.frequency.setValueAtTime(o.f || 3000, t);
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    f.Q.value = o.q ?? 0.8;
    g.gain.setValueAtTime(0, t);
    for (let i = 0; i < n; i++) ts.push(o.even ? (i + 0.25 * R()) / n : R());
    if (o.when) for (let i = 0; i < n; i++) ts[i] = o.when(ts[i]);
    ts.sort((a, b) => a - b);
    const tc = (o.ms ?? 6) / 1000;
    for (const u of ts) {
      const q = t + u * dur,
        a = (typeof v === 'function' ? v(u) : v) * (0.25 + 0.75 * Math.pow(R(), 1.7));
      g.gain.setValueAtTime(a, q);
      g.gain.setTargetAtTime(0, q + 0.0008, tc * (0.6 + 0.8 * R()));
    }
    s.connect(f);
    f.connect(g);
    g.connect(d);
    s.start(t, R() * 2);
    s.stop(t + dur + tc * 8);
    return g;
  }
  /**
   * Something that sticks and slips: a hinge, a plank, a rope, a squeaky wheel. `path` is how fast it slips, [[seconds, times a second], ...]:
   * 20 to 90 is a creak, above 200 a squeak. `body` is what the thing it belongs to does with that: [hertz, how sharp, how loud]
   */
  rub(
    d: Node_,
    t: number,
    path: number[][],
    v: number,
    o: { body?: number[][]; jit?: number; w?: OscillatorType; a?: number; dry?: number; dip?: number } = {},
  ) {
    const c = this.c!,
      R = this.r,
      s = c.createOscillator(),
      g = c.createGain(),
      dur = path[path.length - 1][0],
      jit = o.jit ?? 0.1;
    s.type = o.w || 'sawtooth';
    s.frequency.setValueAtTime(path[0][1], t);
    g.gain.setValueAtTime(0, t);
    const n = Math.max(3, Math.ceil(dur / 0.032));
    for (let i = 1, k = 0; i <= n; i++) {
      const q = (i / n) * dur;
      while (k < path.length - 2 && q > path[k + 1][0]) k++;
      const [a, x] = path[k],
        [b, y] = path[k + 1],
        u = Math.min(1, (q - a) / Math.max(1e-4, b - a)),
        f = x * Math.pow(y / x, u) * (1 + jit * (R() - 0.5) * 2);
      s.frequency.linearRampToValueAtTime(Math.max(2, f), t + q);
      /* it catches now and then */
      const e = Math.min(1, q / (o.a ?? 0.04)) * Math.min(1, (dur - q) / (dur * 0.22)) * (R() < (o.dip ?? 0.22) ? 0.25 : 0.7 + 0.3 * R());
      g.gain.linearRampToValueAtTime(v * Math.max(0, e), t + q);
    }
    s.connect(g);
    for (const [f, q, a] of o.body || [
      [430, 7, 0.8],
      [980, 8, 0.6],
      [2100, 6, 0.35],
    ]) {
      const b = this.filt(this.gain(d, a * 2.4), 'bandpass', f * (0.97 + 0.06 * R()), q);
      g.connect(b);
    }
    if (o.dry) g.connect(this.gain(d, o.dry));
    s.start(t);
    s.stop(t + dur + 0.05);
  }
  /** one bubble: a note that climbs while it dies. `f` 200 is big and slow, 1500 a drop */
  bub(d: Node_, t: number, f: number, v: number, dur = 0.07) {
    this.osc(d, t, f, dur, v, { to: f * 1.75, a: 0.003 });
  }
}
