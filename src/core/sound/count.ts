// Somebody small who counts. The only words in the game that are really spoken: numbers, put together from a few syllables, worked out by hand (a voice box,
// a throat with four resonances, breath) because everything they come out of is a small loudspeaker. "Four thousand and six. Four thousand and seven."
import type * as THREE from 'three';
import type { Sound } from '../sound';
import type { Loop } from './going';
import type { Dev } from './device';
import type { Node_ } from './syn';
import { rng, type RNG } from '../util';

// ---- numbers as words. One number never appears in this game (docs/handbook/names.md): it is a crackle in the line
const ONES = 'zero one two three four five six seven eight nine ten - twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(
    ' ',
  ),
  TENS = '- - twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
/** 4006 is "four thousand and six". '' for a number that is not said */
export function spell(n: number): string {
  n = Math.max(0, Math.floor(n));
  const a = n % 100,
    h = Math.floor(n / 100) % 10,
    k = Math.floor(n / 1000);
  if (a === 11 || k % 100 === 11) return '';
  const l = a < 20 ? ONES[a] : TENS[Math.floor(a / 10)] + (a % 10 ? '-' + ONES[a % 10] : '');
  return [k && spell(k) + ' thousand', h && ONES[h] + ' hundred', (a || !n) && (n > 99 ? 'and ' : '') + l].filter(Boolean).join(' ');
}

// ---- sounds of speech: [milliseconds, first three resonances of a grown man, how much voice, breath, hiss, where the hiss is, how wide], and where a
// vowel is on its way to. A name in capitals closes the mouth first and then bursts
type Phone = {
  d: number;
  f: [number, number, number];
  g?: [number, number, number];
  v?: number;
  h?: number;
  s?: number;
  at?: number;
  w?: number;
  stop?: number;
};
const P: Record<string, Phone> = {
  iy: { d: 150, f: [280, 2250, 2950], v: 1 },
  ih: { d: 95, f: [400, 1950, 2550], v: 1 },
  eh: { d: 120, f: [560, 1800, 2480], v: 1 },
  ah: { d: 130, f: [660, 1210, 2400], v: 1 },
  ao: { d: 150, f: [560, 850, 2400], v: 1 },
  uw: { d: 170, f: [320, 1150, 2250], g: [300, 900, 2200], v: 1 },
  ay: { d: 215, f: [760, 1180, 2450], g: [400, 2000, 2600], v: 1 },
  ey: { d: 170, f: [500, 1850, 2500], g: [330, 2200, 2750], v: 1 },
  aw: { d: 190, f: [740, 1300, 2500], g: [430, 920, 2350], v: 1 },
  er: { d: 150, f: [490, 1330, 1680], v: 1 },
  ax: { d: 62, f: [500, 1450, 2450], v: 0.8 },
  w: { d: 70, f: [300, 640, 2150], v: 0.7 },
  r: { d: 65, f: [320, 1080, 1420], v: 0.75 },
  l: { d: 70, f: [370, 960, 2600], v: 0.75 },
  n: { d: 75, f: [280, 1550, 2500], v: 0.42 },
  v: { d: 60, f: [260, 1150, 2200], v: 0.45, s: 0.05, at: 3400, w: 3000 },
  z: { d: 85, f: [280, 1600, 2550], v: 0.35, s: 0.2, at: 5200, w: 2200 },
  s: { d: 115, f: [340, 1650, 2550], s: 0.5, at: 5400, w: 2300 },
  f: { d: 95, f: [340, 1150, 2200], s: 0.16, at: 3600, w: 4200 },
  th: { d: 90, f: [330, 1400, 2500], s: 0.13, at: 4600, w: 3600 },
  h: { d: 60, f: [560, 1300, 2450], h: 0.6 },
  t: { d: 30, f: [330, 1750, 2650], h: 0.35, s: 0.55, at: 4300, w: 2400, stop: 50 },
  k: { d: 34, f: [320, 1900, 2350], h: 0.3, s: 0.5, at: 2150, w: 900, stop: 48 },
  d: { d: 20, f: [290, 1700, 2600], v: 0.4, s: 0.3, at: 3900, w: 2400, stop: 34 },
  dx: { d: 28, f: [350, 1700, 2600], v: 0.35 },
};
const SAY: Record<string, string> = {
  zero: 'z iy r ao',
  one: 'w ah n',
  two: 't uw',
  three: 'th r iy',
  four: 'f ao r',
  five: 'f ay v',
  six: 's ih k s',
  seven: 's eh v ax n',
  eight: 'ey t',
  nine: 'n ay n',
  ten: 't eh n',
  twelve: 't w eh l v',
  thirteen: 'th er t iy n',
  fourteen: 'f ao r t iy n',
  fifteen: 'f ih f t iy n',
  sixteen: 's ih k s t iy n',
  seventeen: 's eh v ax n t iy n',
  eighteen: 'ey t iy n',
  nineteen: 'n ay n t iy n',
  twenty: 't w eh n t iy',
  thirty: 'th er dx iy',
  forty: 'f ao r dx iy',
  fifty: 'f ih f t iy',
  sixty: 's ih k s t iy',
  seventy: 's eh v ax n t iy',
  eighty: 'ey dx iy',
  ninety: 'n ay n t iy',
  hundred: 'h ah n d r ax d',
  thousand: 'th aw z ax n',
  and: 'ax n',
};
const VOWEL = new Set(['iy', 'ih', 'eh', 'ah', 'ao', 'uw', 'ay', 'ey', 'aw', 'er']);
const SR = 16000;
export interface Voice {
  /** hertz: a boy of eight is about 280 */ f0?: number;
  /** how long the throat is, 1 is a man; everything above it is smaller */ size?: number;
  /** 1 is how he counts; above that he is tired */ slow?: number;
  /** how much air is in it, 0 to 1 */ breath?: number;
  seed?: number;
}
/** what is said, as sound: samples at 16 kHz, and how loud it is 60 times a second (for needles and mouths) */
export type Said = { x: Float32Array<ArrayBuffer>; amp: number[]; sec: number };
export function utter(text: string, o: Voice = {}): Said {
  const g = uttering(text, o);
  for (;;) {
    const q = g.next();
    if (q.done) return q.value;
  }
}
/** the same a tenth of a second at a time, so that no picture has to wait for it */
export function* uttering(text: string, o: Voice = {}): Generator<void, Said, void> {
  const R = rng(o.seed ?? 5),
    size = o.size ?? 1.24,
    slow = o.slow ?? 1,
    breath = o.breath ?? 0.25,
    base = (o.f0 ?? 282) * R.r(0.975, 1.025),
    words = text.toLowerCase().match(/[a-z]+/g) ?? [];
  // ---- one line of sounds, each with its moment
  type Seg = { a: number; b: number; p: Phone; shut: number; name: string; w: number };
  const seg: Seg[] = [],
    hits: [number, number][] = [];
  let t = 0.03;
  words.forEach((w, wi) => {
    const l = (SAY[w] ?? '').split(' ').filter(Boolean),
      last = wi === words.length - 1,
      weak = w === 'and',
      first = l.findIndex((x) => VOWEL.has(x));
    l.forEach((n, i) => {
      const p = P[n],
        end = i >= l.length - 2,
        /* the stressed vowel is longer, the last word too; "and" is hardly there */
        k =
          slow *
          (weak ? 0.75 : 1) *
          (VOWEL.has(n) ? (i === first ? 1.12 : 0.92) : 1) *
          (last && end ? 1.3 : 1) *
          R.r(0.94, 1.06) *
          (words.length > 3 ? 0.9 : 1),
        shut = ((p.stop ?? 0) * Math.min(1.15, k)) / 1000,
        d = (p.d * k) / 1000;
      if (i === first && !weak) hits.push([t + shut + d * 0.45, last ? 1 : 0.6]);
      seg.push({ a: t, b: t + shut + d, p, shut, name: n, w: wi });
      t += shut + d;
    });
    /* a comma's worth of air after "thousand", now and then */
    if (!last && w === 'thousand' && R() < 0.4) t += 0.05 * slow;
  });
  if (!seg.length) return { x: new Float32Array(1), amp: [], sec: 0.1 };
  const sec = t + 0.12,
    n = Math.ceil(sec * SR),
    F = Math.ceil(sec * 200) + 1,
    T = ['f1', 'f2', 'f3', 'v', 'h', 's', 'at', 'w'].map(() => new Float32Array(F));
  // ---- where everything wants to be, 200 times a second, and then nothing moves in jumps
  let q = 0;
  for (let i = 0; i < F; i++) {
    const s = i / 200;
    while (q < seg.length - 1 && s >= seg[q].b) q++;
    const g = seg[q],
      p = g.p,
      u = Math.min(1, Math.max(0, (s - g.a - g.shut) / Math.max(0.01, g.b - g.a - g.shut))),
      shut = s < g.a + g.shut,
      quiet = s < 0.03 || s > seg[seg.length - 1].b,
      m = p.g ? Math.min(1, Math.max(0, (u - 0.25) / 0.6)) : 0;
    for (let k = 0; k < 3; k++) T[k][i] = p.f[k] + ((p.g ?? p.f)[k] - p.f[k]) * m;
    T[3][i] = quiet || (shut && !p.v) ? 0 : shut ? 0.1 : (p.v ?? 0);
    T[4][i] = quiet || shut ? 0 : (p.h ?? 0);
    /* a burst is over almost before it has begun */
    T[5][i] = quiet || shut ? 0 : (p.s ?? 0) * (p.stop ? Math.exp(-u * 3) : 1);
    T[6][i] = p.at ?? T[6][Math.max(0, i - 1)] ?? 4000;
    T[7][i] = p.w ?? 2500;
  }
  const soft = (a: Float32Array, ms: number) => {
    const k = 1 - Math.exp(-5 / ms);
    for (let i = 1; i < F; i++) a[i] = a[i - 1] + (a[i] - a[i - 1]) * k;
    for (let i = F - 2; i >= 0; i--) a[i] = a[i + 1] + (a[i] - a[i + 1]) * k;
  };
  for (let k = 0; k < 3; k++) soft(T[k], 15);
  soft(T[3], 6);
  soft(T[4], 5);
  // ---- the throat
  const x = new Float32Array(n),
    amp: number[] = [],
    st = new Float64Array(12),
    co = new Float64Array(18),
    set = (k: number, f: number, bw: number) => {
      const c = -Math.exp((-2 * Math.PI * bw) / SR),
        b = 2 * Math.exp((-Math.PI * bw) / SR) * Math.cos((2 * Math.PI * Math.min(f, SR * 0.47)) / SR);
      co[k * 3] = 1 - b - c;
      co[k * 3 + 1] = b;
      co[k * 3 + 2] = c;
    },
    run = (k: number, v: number) => {
      const y = co[k * 3] * v + co[k * 3 + 1] * st[k * 2] + co[k * 3 + 2] * st[k * 2 + 1];
      st[k * 2 + 1] = st[k * 2];
      st[k * 2] = y;
      return y;
    };
  let ph = 0,
    shake = 1,
    last = 0,
    loud = 0;
  set(3, 3500 * size, 260);
  for (let i = 0; i < n; i++) {
    if (i % 1600 === 1599) yield;
    const s = i / SR,
      j = s * 200,
      a = Math.min(F - 2, Math.floor(j)),
      z = j - a,
      G = (k: number) => T[k][a] + (T[k][a + 1] - T[k][a]) * z;
    if (i % 40 === 0) {
      const nasal = seg.some((g) => g.name === 'n' && s > g.a && s < g.b);
      set(0, G(0) * (0.6 + 0.4 * size), nasal ? 110 : 75);
      set(1, G(1) * size, nasal ? 330 : 105);
      set(2, G(2) * size, nasal ? 420 : 170);
      set(4, G(6), G(7));
    }
    // ---- the tune: every number a little downhill, a push on what matters, and up at the end, because there is another one coming
    const u = s / sec;
    let f0 = base * (1.05 - 0.1 * u);
    for (const [at, v] of hits) f0 *= 1 + 0.085 * v * Math.exp(-(((s - at) / 0.085) ** 2));
    f0 *= 1 + 0.13 * Math.max(0, 1 - (sec - 0.14 - s) / 0.16) * (s < sec ? 1 : 0);
    ph += (f0 * shake) / SR;
    if (ph >= 1) {
      ph -= 1;
      shake = 1 + 0.022 * (R() - 0.5);
    }
    /* how the air comes through: a slow rise, a quick end */
    const o1 = 0.42,
      o2 = 0.6,
      e = ph < o1 ? 6 * (ph / o1) * (1 - ph / o1) * 0.42 : ph < o2 ? (-2.4 * (ph - o1)) / (o2 - o1) : 0,
      air = R() * 2 - 1,
      v = G(3),
      h = G(4) + breath * v * (ph < o2 ? 0.5 : 0.16);
    let y = e * v * 0.5 + air * h * 0.13;
    y = run(3, run(2, run(1, run(0, y))));
    y += run(4, air) * G(5) * 0.42;
    /* lips: what is high gets out more easily */
    x[i] = y - 0.55 * last;
    last = y;
    loud += x[i] * x[i];
    if (i % 267 === 266) {
      amp.push(Math.sqrt(loud / 267));
      loud = 0;
    }
  }
  /* every number is as loud as the last one */
  const top = [...amp].sort((a, b) => b - a),
    ref = (top[2] ?? 1) || 1;
  for (let i = 0; i < n; i++) x[i] = Math.tanh((x[i] / ref) * 0.3);
  return { x, amp: amp.map((v) => Math.min(1, v / ref)), sec };
}

// ---- and somebody who goes on with it
export interface CountO {
  p?: THREE.Vector3;
  /** 1 is speech; through a speaker on a post, far away, much less */ v?: number;
  /** as for A.sfx: how close is close */ ref?: number;
  /** what it comes out of. '' is nothing at all: he is here */ dev?: Dev | '';
  /** seconds between two numbers */ gap?: number;
  /** what comes after a number, if it is not the next one */ next?: (n: number) => number;
  /** he gets it wrong on purpose, so that whoever wants the number has to start over */ loses?: boolean;
  /** he has begun to say this one */ on?: (n: number, text: string) => void;
  voice?: Voice;
}
/** what is being said, how far it is and how loud, is known without any sound as well: a needle can show it, and words on the screen */
export class Counting implements Loop {
  /** the number that is being said, or was the last */ n: number;
  /** "Four thousand and six." or '' for a crackle in the line */ text = '';
  /** 0 to 1, how loud it is at this moment */ amp = 0;
  /** 0 to 1, how far he is with this number. 1 while he breathes */ k = 1;
  /** how many he has said to the end */ done = 0;
  dead = false;
  private r: RNG;
  private t = 0;
  private wait = 0.2;
  private say: Said | null = null;
  /** the next number is made while he says this one, a little in every picture */ private ahead?: {
    n: number;
    g: Generator<void, Said, void>;
    x?: Said;
  };
  private src?: AudioBufferSourceNode;
  private out?: GainNode;
  private box?: { into: Node_; end(): void };
  private lid?: GainNode;
  private pan?: PannerNode;
  private v: number;
  private breaks = false;
  private began: number;
  constructor(
    private S: Sound,
    from: number,
    private o: CountO = {},
  ) {
    this.began = this.n = Math.max(0, Math.floor(from));
    this.r = rng(from + 3);
    this.v = o.v ?? 1;
  }
  private prepare(n: number) {
    if (!spell(n)) return;
    if (this.ahead?.n !== n) this.ahead = { n, g: uttering(spell(n), { seed: n, ...this.o.voice }) };
    if (this.ahead.x) return this.ahead.x;
    const q = this.ahead.g.next();
    if (q.done) this.ahead.x = q.value;
    return this.ahead.x;
  }
  private begin() {
    this.text = spell(this.n);
    this.k = this.t = 0;
    const c = this.S.c;
    this.say = null;
    while (this.text && !this.say) this.say = this.prepare(this.n) ?? null;
    if (this.text) this.text = this.text[0].toUpperCase() + this.text.slice(1) + '.';
    this.o.on?.(this.n, this.text);
    if (!c || c.state !== 'running' || this.S.muted) return;
    if (!this.say) return this.S.sfx('static', { p: this.o.p, v: 0.35 * this.v, ref: this.o.ref });
    if (!this.out) {
      const dev = this.o.dev ?? 'drivein',
        w = this.S.voiceOut(this.o.p, this.v, !dev);
      this.out = w.g;
      this.pan = w.pan;
      if (w.pan) w.pan.refDistance = this.o.ref ?? 2.2;
      if (w.pan) w.pan.rolloffFactor = 1.15;
      this.box = dev ? { into: this.S.dev.into(dev, w.g, 1e6), end: () => (this.S.dev.cut(dev), w.end()) } : { into: w.g, end: () => w.end() };
      /* v 1 is as loud as somebody who talks */
      this.lid = this.S.gain(this.box.into, dev ? 0.5 : 0.7);
    }
    const b = c.createBuffer(1, this.say.x.length, SR),
      s = (this.src = c.createBufferSource());
    b.copyToChannel(this.say.x, 0);
    s.buffer = b;
    s.connect(this.lid!);
    s.start();
  }
  /** called by A.frame */
  step(dt: number) {
    if (this.dead || this.S.muted) return;
    if (this.k < 1) {
      const sec = this.say?.sec ?? 0.7;
      this.t += dt;
      this.k = Math.min(1, this.t / sec);
      this.amp = this.say ? (this.say.amp[Math.floor(this.t * 60)] ?? 0) : 0.5 * this.r();
      if (this.breaks && this.k > 0.55) return this.stop(0);
      if (this.k < 1) return void (this.o.next ? 0 : this.prepare(this.n + 1));
      this.amp = 0;
      this.done++;
      this.wait = (this.o.gap ?? 0.55) * this.r.r(0.85, 1.2) + (this.n % 7 ? 0 : 0.5);
      const was = this.n;
      this.n = this.o.next ? this.o.next(was) : was + 1;
      if (this.o.loses && this.done > 3 && this.r() < 0.22) {
        /* a long breath, and then a number that is nowhere near, or all the way back to one */
        this.wait += this.r.r(0.7, 1.3);
        this.n = this.r() < 0.4 ? 1 : Math.max(1, was - Math.floor(this.r.r(2, 9)) * (this.r() < 0.5 ? 10 : 1));
        this.done = 0;
      }
    } else if ((this.wait -= dt) <= 0) this.begin();
    else this.prepare(this.n);
  }
  /** he stops in the middle of the next number, wherever he is by then */
  breakOff() {
    this.breaks = true;
  }
  vol(v: number, t = 0.25) {
    this.v = v;
    if (this.out) this.S.glide(this.out.gain, v, t);
    return this;
  }
  /** begin again from this number */
  from(n: number) {
    this.n = Math.max(0, Math.floor(n));
    this.k = 1;
    this.src?.stop();
    return this;
  }
  rate() {
    return this;
  }
  at(p: { x: number; y: number; z: number }) {
    if (this.pan) {
      this.pan.positionX.value = p.x;
      this.pan.positionY.value = p.y;
      this.pan.positionZ.value = p.z;
    }
    if (this.o.p && this.o.p !== p) this.o.p.set(p.x, p.y, p.z);
    return this;
  }
  /** at once, in the middle of a word if need be */
  stop(t = 0) {
    if (this.dead) return;
    this.dead = true;
    this.amp = 0;
    const c = this.S.c;
    if (!c || !this.out) return;
    this.S.glide(this.out.gain, 0, Math.max(0.008, t));
    this.src?.stop(c.currentTime + Math.max(0.03, t * 3));
    const end = this.box;
    if (this.src) this.src.onended = () => end?.end();
    else end?.end();
  }
}
