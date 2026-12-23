// A singer: one voice made of a throat (a saw wave), a mouth (five resonances that move) and breath. It sings real vowels and consonants.
// What it sings is written in sounds, one group of letters for every note:
//   vowels      i see  I sit  e bed  a cat  A father  O law  U book  u too  V cup  @ about  R her     gliding: E late  Y my  W now  o go  J boy
//   consonants  as you would expect, and  T thin  D the  S she  Z measure  C church  G judge  N sing
// "There's a plate in the oven" is 'Derz @ plEt In D@ V vIn'. A '-' holds the vowel over to the next note.
// It runs in an OfflineAudioContext, once per part of a song, so it may be as expensive as it likes.
import { dice, hz } from './theory';
export interface Sung {
  /** seconds from the start of the part, length in seconds, MIDI note, the sounds */
  t: number;
  d: number;
  m: number;
  ph: string;
  v?: number;
}
export interface Voice {
  /** size of the head: 1 a woman, 0.86 a man, 1.24 a child */
  size?: number;
  /** vibrato in cents, and how often a second */
  vib?: number;
  rate?: number;
  /** how much air is in it, 0..1 */
  air?: number;
  /** out of tune by up to so many cents, late by up to so many seconds */
  sour?: number;
  late?: number;
  seed?: number;
}
type F3 = [number, number, number];
const VOWEL: Record<string, F3> = {
  i: [310, 2790, 3310],
  I: [430, 2480, 3070],
  e: [610, 2330, 2990],
  a: [840, 2050, 2850],
  A: [850, 1220, 2810],
  O: [600, 940, 2710],
  U: [470, 1160, 2680],
  u: [370, 950, 2670],
  V: [760, 1400, 2780],
  '@': [560, 1550, 2800],
  R: [500, 1500, 1950],
};
const GLIDE: Record<string, [string, string]> = { E: ['e', 'i'], Y: ['A', 'I'], W: ['a', 'U'], o: ['O', 'U'], J: ['O', 'I'] };
/** the resonances: how narrow each is. The upper two hardly move */
const NARROW = [4.6, 10, 12, 10, 9];
/** how loud a vowel comes out on this note: every overtone of the throat, through every resonance. High notes and open vowels would shout otherwise */
const level = (f0: number, v: F3, size: number) => {
  const at = [Math.max(v[0] * size, f0 * 1.04), v[1] * size, v[2] * size, 4200 * size, 5000 * size];
  let e = 0;
  for (let k = 1; k * f0 < 6000; k++) {
    let a = 0.64 / k;
    for (const [i, f] of at.entries()) {
      const x = (k * f0) / f;
      a /= Math.hypot(1 - x * x, x / NARROW[i]);
    }
    e += a * a * (k * f0 > 1500 ? 2 : 1);
  }
  return Math.sqrt(e / 2);
};
/** the level every note is brought to, before the volume of the voice */
const EVEN = 0.16;
type Kind = 'stop' | 'hiss' | 'nasal' | 'slide' | 'breath';
/** kind, seconds, where the resonances point, voiced, and its noise: pitch, narrowness, strength */
const CONS: Record<string, [Kind, number, F3, boolean, number, number, number]> = {
  p: ['stop', 0.075, [300, 900, 2300], false, 1100, 0.7, 0.35],
  b: ['stop', 0.055, [300, 900, 2300], true, 900, 0.7, 0.2],
  t: ['stop', 0.075, [320, 1900, 3000], false, 4800, 0.9, 0.42],
  d: ['stop', 0.05, [320, 1900, 3000], true, 4200, 0.9, 0.2],
  k: ['stop', 0.08, [310, 0, 2700], false, 2300, 1.8, 0.45],
  g: ['stop', 0.055, [310, 0, 2700], true, 2000, 1.8, 0.24],
  C: ['stop', 0.1, [300, 2150, 2900], false, 3500, 1.3, 0.5],
  G: ['stop', 0.075, [300, 2150, 2900], true, 3300, 1.3, 0.3],
  f: ['hiss', 0.085, [320, 1000, 2400], false, 6200, 0.4, 0.17],
  T: ['hiss', 0.08, [320, 1500, 2700], false, 6600, 0.5, 0.15],
  s: ['hiss', 0.1, [320, 1900, 3000], false, 7200, 1.5, 0.34],
  S: ['hiss', 0.1, [310, 2100, 2850], false, 3500, 1.4, 0.4],
  v: ['hiss', 0.055, [310, 1000, 2400], true, 5800, 0.4, 0.07],
  D: ['hiss', 0.05, [320, 1500, 2700], true, 6000, 0.5, 0.06],
  z: ['hiss', 0.075, [320, 1900, 3000], true, 7000, 1.5, 0.19],
  Z: ['hiss', 0.075, [310, 2100, 2850], true, 3300, 1.4, 0.2],
  h: ['breath', 0.06, [0, 0, 0], false, 0, 0, 0],
  m: ['nasal', 0.07, [280, 950, 2300], true, 0, 0, 0],
  n: ['nasal', 0.06, [290, 1750, 2800], true, 0, 0, 0],
  N: ['nasal', 0.075, [290, 0, 2700], true, 0, 0, 0],
  l: ['slide', 0.065, [390, 1250, 2900], true, 0, 0, 0],
  r: ['slide', 0.07, [420, 1250, 1700], true, 0, 0, 0],
  w: ['slide', 0.07, [330, 680, 2450], true, 0, 0, 0],
  y: ['slide', 0.06, [290, 2500, 3200], true, 0, 0, 0],
};
const parse = (ph: string) => {
  const m = /^([^iIeaAOUuV@REYWoJ]*)([iIeaAOUuV@REYWoJ])(.*)$/.exec(ph);
  if (!m) throw new Error(`cannot sing "${ph}"`);
  for (const k of m[1] + m[3]) if (!CONS[k]) throw new Error(`"${k}" in "${ph}" is not a sound`);
  return { on: [...m[1]], v: m[2], off: [...m[3]] };
};
let hissing: Float32Array<ArrayBuffer> | null = null;
/** white noise, the same every time */
export const noise = (c: BaseAudioContext) => {
  if (!hissing) {
    hissing = new Float32Array(65536);
    const r = dice(4711);
    for (let i = 0; i < hissing.length; i++) hissing[i] = r() * 2 - 1;
  }
  const b = c.createBuffer(1, hissing.length, c.sampleRate);
  b.copyToChannel(hissing, 0);
  return b;
};
/** let a voice sing these notes: it is all written into the context, and stops to breathe (yield) after every note, because this is a lot of writing */
export function* sing(c: BaseAudioContext, to: AudioNode, notes: Sung[], v: number, o: Voice = {}): Generator<void> {
  if (!notes.length) return;
  const size = o.size ?? 1,
    r = dice(o.seed ?? 7),
    T0 = Math.max(0, notes[0].t - 0.5),
    T1 = notes.at(-1)!.t + notes.at(-1)!.d + 0.6,
    G = (x: number, d: AudioNode | AudioParam) => {
      const g = c.createGain();
      g.gain.value = x;
      g.connect(d as AudioNode);
      return g;
    },
    B = (ty: BiquadFilterType, f: number, q: number, d?: AudioNode) => {
      const b = c.createBiquadFilter();
      b.type = ty;
      b.frequency.value = f;
      b.Q.value = q;
      if (d) b.connect(d);
      return b;
    },
    /** resonances in a row: what comes out at the end has the shape of a mouth */
    dB = (q: number) => 20 * Math.log10(q),
    out = G(v, to),
    low = B('highpass', 130, 0, out),
    dull = B('lowpass', 7000, 0, low),
    f5 = B('lowpass', 5000 * size, dB(NARROW[4]), dull),
    f4 = B('lowpass', 4200 * size, dB(NARROW[3]), f5),
    f3 = B('lowpass', 2800 * size, dB(NARROW[2]), f4),
    f2 = B('lowpass', 1500 * size, dB(NARROW[1]), f3),
    f1 = B('lowpass', 600 * size, dB(NARROW[0]), f2),
    voiced = G(0, f1),
    breath = G(0, f1),
    spit = G(0, out),
    band = B('bandpass', 5000, 1, spit),
    throat = c.createOscillator(),
    vib = c.createOscillator(),
    deep = G(0, throat.detune),
    drift = c.createOscillator(),
    air = c.createBufferSource(),
    hiss = c.createBufferSource();
  throat.type = 'sawtooth';
  throat.connect(voiced);
  vib.frequency.value = o.rate ?? 5.2;
  vib.connect(deep);
  drift.frequency.value = 0.83;
  drift.connect(G(5, throat.detune));
  air.buffer = hiss.buffer = noise(c);
  air.loop = hiss.loop = true;
  air.connect(B('bandpass', 1900, 0.35, breath));
  hiss.connect(band);
  for (const s of [throat, vib, drift, air, hiss]) {
    s.start(T0);
    s.stop(T1);
  }
  const go = (p: AudioParam, x: number, t: number, k = 0.012) => p.setTargetAtTime(x, Math.max(0, t), k);
  const mouth = (f: F3, t: number, k: number, f0: number) => {
    go(f1.frequency, Math.max(f[0] * size, f0 * 1.04), t, k);
    go(f2.frequency, f[1] * size, t, k);
    go(f3.frequency, f[2] * size, t, k);
  };
  const talk = o.air ?? 0.25,
    L = notes.map((n) => ({ ...n, ...parse(n.ph === '-' ? '@' : n.ph), hold: n.ph === '-' }));
  /* a held syllable keeps the vowel and gives its last consonants to the last of its notes */
  for (let i = 1; i < L.length; i++)
    if (L[i].hold) {
      L[i].v = L[i - 1].v;
      L[i].off = L[i - 1].off;
      L[i - 1].off = [];
    }
  const slow = (n: { d: number }) => Math.min(1, Math.max(0.5, n.d / 0.32)),
    dur = (k: string[], n: { d: number }) => k.reduce((a, x) => a + CONS[x][1], 0) * slow(n);
  let was = 0;
  for (const [i, n] of L.entries()) {
    const late = (o.late ?? 0) * r(),
      t = n.t + late + (r() - 0.5) * 0.012,
      next = L[i + 1],
      joined = next && next.t - (n.t + n.d) < 0.04,
      fresh = !i || n.t - (L[i - 1].t + L[i - 1].d) > 0.09,
      f0 = hz(n.m + ((o.sour ?? 6) / 100) * (r() * 2 - 1)),
      vow = GLIDE[n.v] || [n.v, n.v],
      A = VOWEL[vow[0]],
      Z = VOWEL[vow[1]],
      loud = (EVEN / level(f0, A, size)) ** 0.88 * (0.9 + 0.2 * r()) * (notes[i].v ?? 1);
    // ---- before the beat: the consonants
    let q = Math.max(was, t - dur(n.on, n));
    go(throat.frequency, fresh ? f0 * 0.965 : f0, q, fresh ? 0.004 : 0.022);
    go(throat.frequency, f0, t, 0.03);
    go(deep.gain, 0, q, 0.02);
    if (n.d > 0.42) go(deep.gain, o.vib ?? 18, t + 0.22, 0.16);
    if (fresh && q > 0.32 && talk > 0.1) {
      /* somebody breathes in */
      mouth(VOWEL['@'], q - 0.3, 0.03, 0);
      go(breath.gain, 0.1 * talk, q - 0.26, 0.07);
      go(breath.gain, 0, q - 0.09, 0.02);
    }
    const step = (k: string, end: boolean) => {
      const [kind, s, f, on, nf, nq, nv] = CONS[k],
        l = s * slow(n) * (end ? 0.85 : 1),
        g: F3 = [f[0] || A[0], f[1] || (end ? Z[1] : A[1]) * 1.05, f[2] || A[2]];
      mouth(g, q - 0.012, 0.014, f0);
      if (kind === 'stop') {
        const shut = l * 0.62;
        go(voiced.gain, on ? 0.12 * loud : 0, q, 0.007);
        go(dull.frequency, on ? 420 : 3000, q, 0.007);
        go(band.frequency, nf, q, 0.002);
        go(band.Q, nq, q, 0.002);
        go(spit.gain, nv * (end ? 0.45 : 1), q + shut, 0.002);
        go(spit.gain, 0, q + shut + (k === 'C' || k === 'G' ? 0.035 : 0.01), 0.008);
        if (!on && !end) go(breath.gain, 0.3, q + shut + 0.008, 0.006);
      } else if (kind === 'hiss') {
        go(voiced.gain, on ? 0.34 * loud : 0, q, 0.012);
        go(dull.frequency, on ? 1600 : 3500, q, 0.012);
        go(band.frequency, nf, q, 0.002);
        go(band.Q, nq, q, 0.002);
        go(spit.gain, nv * (end ? 0.7 : 1), q, 0.016);
        go(spit.gain, 0, q + l - 0.012, 0.01);
      } else if (kind === 'nasal') {
        go(voiced.gain, 0.62 * loud, q, 0.012);
        go(dull.frequency, 900, q, 0.01);
      } else if (kind === 'slide') {
        go(voiced.gain, 0.7 * loud, q, 0.014);
        go(dull.frequency, 4200, q, 0.014);
      } else {
        go(voiced.gain, 0, q, 0.012);
        go(breath.gain, 0.55, q, 0.012);
      }
      q += l;
    };
    if (!n.hold) for (const k of n.on) step(k, false);
    // ---- on the beat: the vowel
    const stop = next && joined ? Math.max(t + n.d * 0.4, next.t - dur(next.on, next)) : t + n.d,
      off = Math.max(t + n.d * 0.35, stop - dur(n.off, n) * 0.85);
    q = Math.max(q, t - 0.004);
    mouth(A, q, n.hold ? 0.03 : 0.018, f0);
    go(dull.frequency, 7000, q, 0.008);
    go(voiced.gain, 0.95 * loud, q, fresh ? 0.03 : 0.014);
    go(breath.gain, 0.16 * talk * loud, q + 0.01, 0.02);
    go(voiced.gain, 0.78 * loud, q + 0.16, 0.2);
    if (vow[0] !== vow[1]) mouth(Z, q + Math.max(0.05, (off - q) * 0.5), Math.min(0.11, (off - q) * 0.22), f0);
    q = off;
    for (const k of n.off) step(k, true);
    if (!joined) {
      go(voiced.gain, 0, q, n.off.length ? 0.02 : 0.045);
      go(breath.gain, 0, q, 0.06);
    }
    was = q;
    yield;
  }
}
