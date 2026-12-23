// The echo of a place. Each is worked out from a few numbers, a little of it in every picture, and only one is in use (two while you walk from one into
// the next). The big hall of the bells and the score is another one: `rev` in sound.ts.
import type { Node_ } from './syn';

export type RoomName =
  'none' | 'car' | 'kitchen' | 'shop' | 'corridor' | 'garage' | 'lanes' | 'church' | 'shaft' | 'woods' | 'street' | 'open' | 'drowned';
type Room = {
  /** seconds until it is gone: what is low, what is high */ rt: [number, number];
  /** how much of it there is beside the sound itself: 0.1 is a trace, 1 a church */ wet: number;
  /** milliseconds until it begins */ pre: number;
  /** nothing below and nothing above, hertz */ lo: number;
  hi: number;
  /** single answers: [milliseconds, how loud, -1 left .. 1 right, how long it is, ms] */ slaps?: [number, number, number, number][];
  /** two bare walls that throw it to and fro: how many ms from one to the other and back */ flutter?: number;
  /** it has notes of its own: [hertz, seconds, how loud] */ rings?: [number, number, number][];
  /** 1 is a wall everywhere, 0.02 a tree here and there */ dense?: number;
};
export const ROOMS: Record<Exclude<RoomName, 'none'>, Room> = {
  car: { rt: [0.12, 0.08], wet: 0.28, pre: 1, lo: 150, hi: 3500 },
  kitchen: { rt: [0.38, 0.3], wet: 0.3, pre: 4, lo: 180, hi: 7000 },
  shop: { rt: [0.55, 0.4], wet: 0.3, pre: 8, lo: 150, hi: 6000 },
  corridor: { rt: [1.4, 1], wet: 0.5, pre: 9, lo: 170, hi: 6500, flutter: 17 },
  garage: { rt: [0.9, 0.7], wet: 0.45, pre: 6, lo: 110, hi: 6500, flutter: 23 },
  lanes: { rt: [1.7, 0.9], wet: 0.45, pre: 22, lo: 110, hi: 4500, slaps: [[92, 0.24, 0.1, 9]] },
  church: { rt: [2.6, 1.5], wet: 0.7, pre: 26, lo: 90, hi: 4800 },
  shaft: {
    rt: [3.4, 1.8],
    wet: 0.75,
    pre: 14,
    lo: 70,
    hi: 4200,
    rings: [
      [97, 2.6, 0.17],
      [163, 2.2, 0.17],
      [291, 1.7, 0.12],
      [412, 1.3, 0.08],
    ],
    slaps: [
      [71, 0.3, -0.5, 6],
      [143, 0.24, 0.6, 9],
    ],
  },
  woods: { rt: [0.5, 0.35], wet: 0.2, pre: 24, lo: 260, hi: 3800, dense: 0.02 },
  /* two rows of houses */
  street: {
    rt: [0.5, 0.3],
    wet: 0.2,
    pre: 34,
    lo: 220,
    hi: 3300,
    dense: 0.05,
    slaps: [
      [88, 0.55, -0.8, 7],
      [131, 0.35, 0.8, 9],
      [212, 0.3, 0.5, 12],
      [330, 0.16, -0.4, 16],
    ],
  },
  /* the hill on the other side of the water */
  open: {
    rt: [0.6, 0.3],
    wet: 0.13,
    pre: 60,
    lo: 260,
    hi: 2200,
    dense: 0.008,
    slaps: [
      [410, 0.3, -0.6, 40],
      [690, 0.5, 0.5, 70],
    ],
  },
  drowned: { rt: [3.2, 0.7], wet: 0.7, pre: 18, lo: 60, hi: 1300 },
};
/** the sound of a clap in it, both ears. A generator, because a big one is more than one picture's work */
export function* impulse(o: Room, sr: number, out: Float32Array[]) {
  const n = out[0].length,
    pre = Math.round((o.pre / 1000) * sr),
    kl = 1 - Math.exp((-2 * Math.PI * 700) / sr),
    kh = 1 - Math.exp((-2 * Math.PI * o.hi) / sr),
    kb = 1 - Math.exp((-2 * Math.PI * o.lo) / sr),
    a0 = Math.exp(-6.9 / (o.rt[0] * sr)),
    b0 = Math.exp(-6.9 / (o.rt[1] * sr)),
    dense = o.dense ?? 1;
  let sum = 0;
  for (let ch = 0; ch < 2; ch++) {
    const d = out[ch];
    let x = (ch ? 0x2f6e2b1 : 0x9e3779b) >>> 0,
      lp = 0,
      y1 = 0,
      y2 = 0,
      hp = 0,
      a = 1,
      b = 1;
    const rnd = () => ((x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 4294967296) * 2 - 1;
    /* what is low reaches both ears a little alike: two ears that contradict each other would leave nothing on one loudspeaker */
    let z = 0x5bd1e995;
    const both = () => ((z = (Math.imul(z, 1664525) + 1013904223) >>> 0) / 4294967296) * 2 - 1;
    /* the single answers, soft little clouds */
    for (const [ms, v, pan, long] of o.slaps ?? []) {
      const m = Math.max(4, Math.round((long / 1000) * sr)),
        at = Math.round(((ms + (ch ? pan : -pan) * 0.3) / 1000) * sr),
        g = v * (0.35 + 0.65 * (ch ? (1 + pan) / 2 : (1 - pan) / 2)) * Math.sqrt(170 / m);
      for (let i = 0; i < m && at + i < n; i++) d[at + i] += g * rnd() * Math.sin((Math.PI * (i + 1)) / (m + 1));
    }
    const rings = (o.rings ?? []).map(([f, sec, v]) => ({ w: (2 * Math.PI * f) / sr, k: Math.exp(-6.9 / (sec * sr)), v: v * 0.09, p: ch * 0.7 }));
    for (let i = 0; i < n; i++) {
      let s = d[i];
      if (i >= pre) {
        const r = dense >= 1 ? rnd() : (rnd() + 1) / 2 < dense ? rnd() / Math.sqrt(dense) : 0,
          up = Math.min(1, (i - pre) / 90);
        lp += kl * (0.75 * r + 0.66 * both() - lp);
        let e = lp * 1.7 * a + (r - lp) * 0.62 * b;
        a *= a0;
        b *= b0;
        if (o.flutter) {
          const u = ((i - pre) / sr) * 1000,
            q = (u % o.flutter) / o.flutter;
          e *= 0.42 + 1.5 * Math.exp(-q * 9);
        }
        s += 0.24 * e * up;
        for (const g of rings) {
          s += Math.sin(g.w * (i - pre) + g.p) * g.v * up;
          g.v *= g.k;
        }
      }
      /* twice the same soft corner above, once below */
      y1 += kh * (s - y1);
      y2 += kh * (y1 - y2);
      hp += kb * (y2 - hp);
      d[i] = y2 - hp;
      sum += d[i] * d[i];
      if ((i & 4095) === 4095) yield;
    }
  }
  /* a steady noise comes back as loud as it went in; `wet` says how much of that is wanted. A place that answers only in a narrow band would put all of it
     in there, and a deep bell under water would be drowned by its own echo */
  const k = Math.sqrt(Math.min(1, (0.9 * o.hi - o.lo) / 5600) / (sum / 2 || 1));
  for (const d of out) for (let i = 0; i < n; i++) d[i] *= k;
}
export class Rooms {
  private made = new Map<RoomName, AudioBuffer>();
  private work: { n: RoomName; b: AudioBuffer; g: Generator } | null = null;
  private todo: RoomName[] = [];
  private live: { n: RoomName; c: ConvolverNode; g: GainNode } | null = null;
  name: RoomName = 'none';
  constructor(
    private c: BaseAudioContext,
    /** what comes in */ private from: Node_,
    /** where it comes back */ private to: Node_,
  ) {}
  /** these will be wanted soon */
  prepare(l: Iterable<RoomName>) {
    for (const n of l) if (n !== 'none' && !this.made.has(n) && this.work?.n !== n && !this.todo.includes(n)) this.todo.push(n);
  }
  set(n: RoomName) {
    if (n === this.name) return;
    this.name = n;
    if (n !== 'none' && !this.made.has(n)) {
      this.todo = [n, ...this.todo.filter((x) => x !== n)];
      return;
    }
    this.swap();
  }
  /** a little more of what has to be worked out. `ms` of time for it */
  tick(ms = 1.5) {
    const end = performance.now() + ms;
    while (performance.now() < end) {
      if (!this.work) {
        const n = this.todo.shift();
        if (!n) return;
        if (n === 'none' || this.made.has(n)) continue;
        const o = ROOMS[n],
          sr = this.c.sampleRate,
          b = this.c.createBuffer(
            2,
            Math.round((o.pre / 1000 + Math.max(o.rt[0] * 0.9, ...(o.slaps ?? []).map((s) => (s[0] + s[3]) / 1000))) * sr),
            sr,
          );
        this.work = { n, b, g: impulse(o, sr, [b.getChannelData(0), b.getChannelData(1)]) };
      }
      if (this.work.g.next().done) {
        this.made.set(this.work.n, this.work.b);
        const n = this.work.n;
        this.work = null;
        if (n === this.name) this.swap();
      }
    }
  }
  get busy() {
    return !!this.work || !!this.todo.length;
  }
  private swap() {
    const c = this.c,
      t = c.currentTime,
      old = this.live;
    if (old?.n === this.name) return;
    if (old) {
      this.from.disconnect(old.c);
      old.g.gain.cancelScheduledValues(t);
      old.g.gain.setTargetAtTime(0, t, 0.13);
      /* a node without anything in it goes to sleep and is swept up; let the end of its echo out first */
      const s = c.createConstantSource?.();
      if (s) {
        s.offset.value = 0;
        s.connect(old.c);
        s.onended = () => (s.disconnect(), old.c.disconnect(), old.g.disconnect());
        s.start(t);
        s.stop(t + 0.8);
      } else (old.c.disconnect(), old.g.disconnect());
      this.live = null;
    }
    const b = this.made.get(this.name);
    if (this.name === 'none' || !b) return;
    const v = c.createConvolver(),
      g = c.createGain();
    v.normalize = false;
    v.buffer = b;
    g.gain.value = 0;
    g.gain.setTargetAtTime(ROOMS[this.name].wet, t, 0.13);
    this.from.connect(v);
    v.connect(g);
    g.connect(this.to);
    this.live = { n: this.name, c: v, g };
  }
}
