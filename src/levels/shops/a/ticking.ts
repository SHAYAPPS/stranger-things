// What ninety-four clocks sound like. The ticking is worked out once, twelve seconds of it: every clock goes a whole number of times in twelve
// seconds, all different, and they all start together. So once in twelve seconds the whole shop ticks as one, and then falls apart again.
import * as THREE from 'three';
import { A } from '../../../core/audio';
import { rng, TAU } from '../../../core/util';

/** [how often in twelve seconds, how high it rings, how long it rings, how loud, where: 0 left to 1 right] */
type Tick = [n: number, f: number, d: number, v: number, pan: number];
function clocks(): Tick[] {
  const r = rng(94),
    out: Tick[] = [];
  const add = (ns: number[], f0: number, f1: number, d: number, v: number, p0: number, p1: number) => {
    for (const n of ns) out.push([n, r.r(f0, f1), d * r.r(0.8, 1.25), v * r.r(0.6, 1.2), r.r(p0, p1)]);
  };
  /* the long ones, slow and wooden */
  add([9, 10, 11, 12, 13, 14], 210, 420, 0.05, 0.34, 0.3, 0.7);
  /* the parlor */
  add([15, 16, 17, 18, 19, 20], 620, 980, 0.03, 0.16, 0.1, 0.5);
  /* cuckoos, tinny */
  add([21, 22, 23, 24, 25, 26, 27, 23, 25, 21], 1300, 2300, 0.018, 0.1, 0, 0.35);
  /* shelves */
  add([28, 29, 31, 37, 41, 43], 1500, 2900, 0.014, 0.085, 0.3, 0.8);
  /* alarm clocks and the watches in the case: hardly a sound, very many */
  add([47, 48, 53, 48, 59, 60, 60, 61, 67, 60], 2800, 5200, 0.007, 0.05, 0.4, 1);
  return out;
}
function put(L: Float32Array, R: Float32Array, sr: number, list: Tick[], seed: number) {
  const r = rng(seed),
    N = L.length;
  for (const [n, f, d, v, pan] of list) {
    const len = Math.floor(sr * d * 6),
      a = Math.cos((pan * Math.PI) / 2) * v,
      b = Math.sin((pan * Math.PI) / 2) * v;
    /* tick, and tock: the same, a bit lower */
    for (const o of [0, 1]) {
      const k = new Float32Array(len),
        g = f * (o ? 0.84 : 1),
        q = r.r(1.4, 1.9);
      let low = 0;
      for (let i = 0; i < len; i++) {
        const t = i / sr,
          e = Math.exp(-t / d);
        low += (r() * 2 - 1 - low) * 0.5;
        k[i] = Math.min(1, t * 2500) * (e * (0.6 * Math.sin(t * g * TAU) + 0.3 * Math.sin(t * g * q * TAU)) + Math.exp(-t / (d * 0.16)) * low * 0.75);
      }
      for (let i = o; i < n; i += 2) {
        /* nobody is exactly on time, except at the start */
        const at = Math.floor((i / n + (i ? r.r(-0.0004, 0.0004) : r.r(0, 0.0003))) * N),
          w = i ? r.r(0.86, 1.05) : 1.25;
        for (let j = 0; j < len; j++) {
          const m = (at + j + N) % N;
          L[m] += k[j] * a * w;
          R[m] += k[j] * b * w;
        }
      }
    }
  }
  for (const c of [L, R]) for (let i = 0; i < N; i++) c[i] = Math.tanh(c[i] * 1.1);
}
export const think = (L: Float32Array, R: Float32Array, sr: number) => put(L, R, sr, clocks(), 12);
/** the one in the corner: once a second, deep, and as if it thought about it first */
export const slow = (L: Float32Array, R: Float32Array, sr: number) => put(L, R, sr, [[12, 148, 0.09, 0.8, 0.5]], 3);

// ---------- what they say on the hour
export type Bell = 'gong' | 'rod' | 'coil' | 'bell' | 'ting' | 'cuckoo';
/** partials: how high, how loud, how long */
const TONE: Record<Exclude<Bell, 'cuckoo'>, { f: number; d: number; p: [number, number, number][]; hit: number; wow?: number }> = {
  gong: {
    f: 131,
    d: 4.2,
    hit: 0.18,
    p: [
      [1, 0.8, 1],
      [2.01, 0.5, 0.7],
      [2.76, 0.42, 0.55],
      [4.1, 0.2, 0.32],
      [5.43, 0.16, 0.2],
    ],
  },
  rod: {
    f: 330,
    d: 2.4,
    hit: 0.14,
    p: [
      [1, 0.8, 1],
      [2.76, 0.4, 0.45],
      [5.4, 0.18, 0.2],
    ],
  },
  /* a spiral of wire screwed to a box: it wavers */
  coil: {
    f: 233,
    d: 2,
    hit: 0.3,
    wow: 5.2,
    p: [
      [1, 0.5, 1],
      [1.51, 0.5, 0.8],
      [2.23, 0.4, 0.6],
      [3.07, 0.26, 0.4],
      [4.4, 0.16, 0.25],
    ],
  },
  bell: {
    f: 1046,
    d: 1.5,
    hit: 0.2,
    p: [
      [1, 0.7, 1],
      [2.4, 0.35, 0.4],
      [3.9, 0.2, 0.2],
    ],
  },
  ting: {
    f: 2093,
    d: 1.1,
    hit: 0.1,
    p: [
      [1, 0.8, 1],
      [2.7, 0.3, 0.3],
    ],
  },
};
const made = new Map<string, AudioBuffer>();
function buffer(k: Bell): AudioBuffer {
  const c = A.c!,
    sr = c.sampleRate;
  let B = made.get(k);
  if (B && B.sampleRate === sr) return B;
  const r = rng(k.length * 7);
  if (k === 'cuckoo') {
    /* two small bellows, a third apart, with more air in them than there used to be */
    B = c.createBuffer(1, Math.floor(sr * 0.72), sr);
    const d = B.getChannelData(0);
    let air = 0,
      ph = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / sr,
        two = t > 0.27,
        q = two ? t - 0.27 : t,
        len = two ? 0.32 : 0.17,
        e = q < 0 || q > len ? 0 : Math.min(1, q * 45) * Math.min(1, (len - q) * 16);
      ph += ((two ? 588 : 740) * (1 + 0.012 * Math.exp(-q * 30))) / sr;
      air += (r() * 2 - 1 - air) * 0.35;
      d[i] = e * (0.62 * Math.sin(ph * TAU) + 0.1 * Math.sin(ph * 2 * TAU) + 0.05 * Math.sin(ph * 3 * TAU) + air * 0.16);
    }
  } else {
    const q = TONE[k];
    B = c.createBuffer(1, Math.floor(sr * q.d), sr);
    const d = B.getChannelData(0);
    const ps = q.p.map(() => r() * TAU);
    let low = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / sr,
        w = q.wow ? 1 + 0.0035 * Math.sin(t * q.wow * TAU) : 1;
      let v = 0;
      q.p.forEach(([f, a, l], j) => {
        ps[j] += (q.f * f * w * TAU) / sr;
        v += a * Math.sin(ps[j]) * Math.exp((-t * 4.4) / (q.d * l));
      });
      low += (r() * 2 - 1 - low) * 0.3;
      d[i] = (Math.min(1, t * 600) * v * 0.42 + Math.exp(-t * 90) * low * q.hit) * Math.min(1, (q.d - t) * 8);
    }
  }
  made.set(k, B);
  return B;
}
/** one stroke of one clock. `r` is how high, 1 as it was built */
export function chime(k: Bell, p: THREE.Vector3, v: number, r = 1, wait = 0) {
  const c = A.c;
  if (!c || c.state !== 'running') return;
  const s = c.createBufferSource();
  s.buffer = buffer(k);
  s.playbackRate.value = r;
  s.connect(A.node({ p, v, rev: k === 'cuckoo' ? 0.1 : 0.2, ref: 3 }));
  s.start(c.currentTime + wait);
}
