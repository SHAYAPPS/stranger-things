// The instruments of the score, recorded one note at a time. A note in a cue is then one recording and one volume, however rich it sounds:
// a felt piano of twelve parts costs as little as a beep. The recordings are made in the background, when a cue first asks for them.
import { Desk, drive } from './desk';
import type { Drum } from './kit';
import { noise } from './singer';
import { hz } from './theory';
export type Inst =
  | 'felt'
  | 'kantele'
  | 'glass'
  | 'celesta'
  | 'bell'
  | 'reed'
  | 'choir'
  | 'oo'
  | 'strings'
  | 'pedal'
  | 'pad'
  | 'bass'
  | 'guitar'
  | 'pizz'
  | 'whistle'
  | 'tines'
  | 'glock'
  | 'recorder'
  | 'horn'
  | 'accordion'
  | 'organ';
interface Recipe {
  /** lowest and highest note recorded, and how far apart: in between they are turned a little faster or slower */
  lo: number;
  hi: number;
  every: number;
  /** seconds; and for notes that can be held: where the recording goes round, from and to */
  len: number | ((m: number) => number);
  loop?: [number, number];
  /** how quickly it answers and how quickly it lets go */
  a?: number;
  rel: number;
  /** the pick is rounded off: nothing gets louder than so many times the body of the note */
  soft?: number;
  f: (d: Desk, to: AudioNode, t: number, m: number, l: number) => void;
}
const VOICES = (vowel: [number, number, number][], air: number) => (d: Desk, to: AudioNode, t: number, m: number, l: number) => {
  /* five people who breathe at different times */
  const mix = d.gain(1);
  for (const [f, q, v] of vowel) mix.connect(d.filter('bandpass', f, q, d.gain(v, to)));
  mix.connect(d.filter('lowpass', 500, 0, d.gain(0.16, to)));
  for (const k of [-11, -5, 1, 6, 12]) {
    const o = d.osc('sawtooth', hz(m), t, l, mix, k),
      v = d.c.createOscillator();
    v.frequency.value = 4.7 + d.r() * 1.1;
    v.connect(d.gain(9 + d.r() * 6, o.detune));
    v.start(t);
    v.stop(t + l);
  }
  const n = d.c.createBufferSource();
  n.buffer = noise(d.c);
  n.loop = true;
  n.connect(d.gain(air, mix));
  n.start(t, d.r());
  n.stop(t + l);
};
const lasting = (m: number, a: number, b: number) => a + (b - a) * Math.min(1, Math.max(0, (m - 36) / 60));
const BANK: Record<Inst, Recipe> = {
  /** the piano on the porch of the score: cloth between the hammer and the string */
  felt: {
    lo: 33,
    hi: 93,
    every: 4,
    len: (m) => lasting(m, 4.6, 1.9),
    rel: 0.16,
    f: (d, to, t, m, l) => {
      const f = hz(m),
        k = lasting(m, 1.5, 0.42);
      for (const [q, v, e] of [
        [1, 1, 1],
        [2, 0.46, 0.7],
        [3, 0.2, 0.5],
        [4, 0.12, 0.36],
        [5, 0.05, 0.28],
        [6, 0.035, 0.2],
        [8, 0.015, 0.14],
      ]) {
        const p = f * q * (1 + 0.00028 * q * q);
        if (p > 9000) break;
        for (const s of [-1.3, 1.4]) {
          const g = d.gain(0, to);
          d.osc('sine', p, t, l, g, s);
          /* it falls quickly at first and then stays */
          g.gain.setValueAtTime(0, t);
          g.gain.linearRampToValueAtTime(v * 0.5, t + 0.007 + 0.004 / q);
          g.gain.setTargetAtTime(v * 0.2, t + 0.012, 0.1 + 0.12 * e);
          g.gain.setTargetAtTime(0, t + 0.16, k * e);
        }
      }
      /* cloth, wood, the key going down */
      const n = d.c.createBufferSource(),
        g = d.gain(0, d.filter('lowpass', 650, 0, to));
      n.buffer = noise(d.c);
      n.connect(g);
      n.start(t, d.r());
      n.stop(t + 0.2);
      d.env(g, t, 0.003, 0.5, 0, 0.02, 0.05, 0.02);
      d.drum('thud', t, 0.05, to, 1.3);
    },
  },
  /** the theme's own instrument: steel strings on a box, plucked with the flesh of the finger, and nobody stops them. One hangs in the History Room, off Ada's wall.
   * Where a string is tied with a knot it swings in two ways that do not quite agree: that is the slow beating */
  kantele: {
    lo: 54,
    hi: 98,
    every: 4,
    len: (m) => lasting(m, 5, 2.4),
    rel: 0.4,
    soft: 7,
    f: (d, to, t, m, l) => {
      const f = hz(m),
        k = lasting(m, 1.5, 0.5),
        box = d.filter('peaking', 310, 1.2, d.filter('peaking', 1250, 0.8, to, 2.5), 4);
      for (let q = 1; q <= 12; q++) {
        const p = f * q * (1 + 0.00006 * q * q);
        if (p > 9500) break;
        const v = (Math.abs(Math.sin(Math.PI * q * 0.29)) / q ** 1.3) * (q === 2 ? 1.5 : 1);
        for (const [s, w, e] of [
          [-1.4, 0.6, 1],
          [1.4, 0.4, 1.5],
        ]) {
          const g = d.gain(0, box);
          d.osc('sine', p, t, l, g, s);
          g.gain.setValueAtTime(0, t);
          g.gain.linearRampToValueAtTime(v * w, t + 0.002 + 0.002 / q);
          g.gain.setTargetAtTime(0, t + 0.004, (k * e) / (1 + 0.4 * (q - 1)));
        }
      }
      d.drum('thud', t, 0.06, to, 2.2);
      d.drum('tick', t, 0.05, to, 0.5);
    },
  },
  /** a good glass, and a finger nail. The Lamplighter's head is made of it: what is beautiful down there, and what is wrong with it, are the same sound */
  glass: {
    lo: 66,
    hi: 98,
    every: 4,
    len: (m) => lasting(m, 5, 2.8),
    rel: 0.5,
    f: (d, to, t, m, l) => {
      const f = hz(m),
        k = lasting(m, 1.6, 0.8);
      for (const [q, v, e] of [
        [1, 0.5, 1],
        [1.0026, 0.34, 0.9],
        [2.32, 0.3, 0.42],
        [2.327, 0.16, 0.36],
        [4.25, 0.16, 0.16],
        [6.63, 0.07, 0.07],
      ]) {
        if (f * q > 10000) continue;
        const g = d.gain(0, to);
        d.osc('sine', f * q, t, l, g);
        d.env(g, t, 0.004, v, 0, k * e, l * 0.9, 0.1);
      }
      d.drum('tick', t, 0.07, to, 1.7);
    },
  },
  celesta: {
    lo: 60,
    hi: 100,
    every: 5,
    len: (m) => lasting(m, 3.4, 2),
    rel: 0.3,
    f: (d, to, t, m, l) => {
      const f = hz(m);
      for (const [q, v, e] of [
        [1, 0.55, 0.8],
        [1.0022, 0.35, 0.8],
        [2, 0.2, 0.42],
        [4.01, 0.12, 0.12],
        [6.8, 0.05, 0.05],
      ]) {
        if (f * q > 10000) continue;
        const g = d.gain(0, to);
        d.osc('sine', f * q, t, l, g);
        d.env(g, t, 0.003, v, 0, e, l * 0.9, 0.1);
      }
      d.drum('tick', t, 0.05, to, 0.8);
    },
  },
  /** cast iron, one fathom under the water line */
  bell: {
    lo: 45,
    hi: 81,
    every: 6,
    len: (m) => lasting(m, 7.5, 4),
    rel: 1.2,
    f: (d, to, t, m, l) => {
      const f = hz(m),
        k = lasting(m, 2, 0.95);
      for (const [q, v, e] of [
        [0.5, 0.5, 1],
        [1, 1, 0.8],
        [1.19, 0.5, 0.6],
        [1.5, 0.26, 0.5],
        [2, 0.7, 0.42],
        [2.52, 0.18, 0.25],
        [3.01, 0.22, 0.2],
        [4.17, 0.16, 0.11],
        [5.43, 0.1, 0.07],
      ])
        for (const s of [1, 1.0014]) {
          if (f * q > 10000) continue;
          const g = d.gain(0, to);
          d.osc('sine', f * q * s, t, l, g);
          d.env(g, t, 0.002, v * (s === 1 ? 0.6 : 0.4), 0, k * e, l * 0.9, 0.1);
        }
      d.drum('tick', t, 0.3, to, 0.7);
    },
  },
  /** a harmonium with one slow foot */
  reed: {
    lo: 40,
    hi: 88,
    every: 5,
    len: 3.4,
    loop: [0.7, 3.2],
    a: 0.12,
    rel: 0.12,
    f: (d, to, t, m, l) => {
      const f = d.filter('lowpass', Math.min(3400, hz(m) * 5), 0, to),
        w = d.wave('reed', (k) => (k > 18 ? 0 : (k % 2 ? 1 : 0.7) / k ** 1.05));
      for (const k of [-6, 0.5, 6]) d.lfo(3.4 + d.r() * 2, 3, d.osc(w, hz(m), t, l, d.gain(0.3, f), k).detune);
    },
  },
  choir: {
    lo: 48,
    hi: 84,
    every: 6,
    len: 4.6,
    loop: [0.8, 4.4],
    a: 0.5,
    rel: 0.4,
    f: VOICES(
      [
        [780, 4, 1],
        [1200, 6, 0.6],
        [2700, 8, 0.2],
      ],
      0.12,
    ),
  },
  /** the same people with their mouths nearly closed */
  oo: {
    lo: 45,
    hi: 84,
    every: 6,
    len: 4.6,
    loop: [0.8, 4.4],
    a: 0.6,
    rel: 0.45,
    f: VOICES(
      [
        [390, 3, 1],
        [820, 5, 0.42],
        [2400, 8, 0.05],
      ],
      0.16,
    ),
  },
  strings: {
    lo: 36,
    hi: 91,
    every: 5,
    len: 4.2,
    loop: [0.7, 4],
    a: 0.22,
    rel: 0.2,
    f: (d, to, t, m, l) => {
      const f = d.filter('lowpass', 1500 + hz(m) * 1.6, 0, d.filter('peaking', 1100, 1, d.filter('peaking', 460, 1.2, to, 3), 2));
      for (const k of [-13, -6, -1, 5, 12]) d.lfo(4.9 + d.r() * 1.3, 8, d.osc('sawtooth', hz(m), t, l, d.gain(0.2, f), k).detune);
      const n = d.c.createBufferSource();
      n.buffer = noise(d.c);
      n.loop = true;
      n.connect(d.gain(0.012, f));
      n.start(t, d.r());
      n.stop(t + l);
    },
  },
  /** what lies under everything: a low synthesiser, bent until a small speaker can carry it */
  pedal: {
    lo: 26,
    hi: 50,
    every: 5,
    len: 4.6,
    loop: [0.7, 4.4],
    a: 0.5,
    rel: 0.35,
    f: (d, to, t, m, l) => {
      const s = d.c.createWaveShaper(),
        g = d.gain(1.5, s);
      s.curve = drive(2.2);
      s.connect(d.filter('lowpass', 620, 0, to));
      const f = d.filter('lowpass', 230, 2, g);
      d.osc('sawtooth', hz(m), t, l, d.gain(0.5, f), -4);
      d.osc('sawtooth', hz(m), t, l, d.gain(0.5, f), 5);
      d.osc('sine', hz(m), t, l, d.gain(0.55, g));
      d.lfo(0.31, 40, f.frequency);
    },
  },
  /** warm and slow, never in steps */
  pad: {
    lo: 40,
    hi: 84,
    every: 6,
    len: 5.2,
    loop: [0.8, 5],
    a: 0.7,
    rel: 0.5,
    f: (d, to, t, m, l) => {
      const f = d.filter('lowpass', 1500, 1, d.filter('lowpass', 2100, 0, to));
      for (const k of [-8, 7]) d.lfo(0.4 + d.r() * 0.5, 4, d.osc('sawtooth', hz(m), t, l, d.gain(0.32, f), k).detune);
      d.osc('square', hz(m) / 2, t, l, d.gain(0.14, f), 2);
      for (const x of [0.009, 0.013]) {
        /* two moving echoes: the sound of an instrument that is warming up */
        const e = d.c.createDelay(0.05);
        e.delayTime.value = x;
        d.lfo(0.27 + x * 6, 0.0024, e.delayTime);
        f.connect(e);
        e.connect(d.gain(0.5, to));
      }
    },
  },
  bass: { lo: 26, hi: 56, every: 4, len: 2.4, rel: 0.09, f: (d, to, t, m, l) => d.bass(d.filter('lowpass', 1500, 0, to), 0.8, 1.4)(t, m, l - 0.4) },
  guitar: {
    lo: 38,
    hi: 86,
    every: 3,
    len: (m) => lasting(m, 2.8, 1.5),
    rel: 0.12,
    soft: 7,
    f: (d, to, t, m, l) => d.pluck(d.filter('peaking', 210, 1.4, d.filter('peaking', 2300, 0.8, to, -2), 3), 1, 0.5)(t, m, l),
  },
  /** plucked with the flat of the finger: more wood than string */
  pizz: {
    lo: 36,
    hi: 88,
    every: 4,
    len: 0.75,
    rel: 0.05,
    soft: 7,
    f: (d, to, t, m) => {
      const g = d.gain(1, d.filter('peaking', 420, 1.2, to, 5));
      d.pluck(g, 1, 0.3)(t, m, 9);
      g.gain.setValueAtTime(1, t);
      g.gain.setTargetAtTime(0, t + 0.03, lasting(m, 0.17, 0.08));
      d.drum('thud', t, 0.12, to, 1.6);
    },
  },
  whistle: { lo: 70, hi: 98, every: 4, len: 3.2, rel: 0.07, f: (d, to, t, m, l) => d.whistle(to, 1)(t, m, l - 0.1) },
  tines: { lo: 38, hi: 86, every: 4, len: (m) => lasting(m, 3.4, 1.9), rel: 0.16, f: (d, to, t, m, l) => d.tines(to, 1)(t, m, l - 0.3) },
  glock: { lo: 72, hi: 102, every: 5, len: 1.8, rel: 0.3, f: (d, to, t, m) => d.glock(to, 1)(t, m, 1) },
  recorder: { lo: 65, hi: 91, every: 4, len: 2.6, rel: 0.05, f: (d, to, t, m, l) => d.recorder(to, 1)(t, m, l - 0.1) },
  /** far away, or with a hand in the bell */
  horn: {
    lo: 45,
    hi: 81,
    every: 5,
    len: 3.6,
    rel: 0.12,
    f: (d, to, t, m, l) => {
      const f = d.filter('lowpass', 300, 0, to),
        g = d.gain(0, f),
        w = d.wave('horn', (k) => 1 / k ** 0.9, 24);
      for (const k of [-5, 4]) d.lfo(4.6 + d.r(), 4, d.osc(w, hz(m), t, l, g, k).detune);
      f.frequency.setValueAtTime(260, t);
      f.frequency.linearRampToValueAtTime(500 + hz(m) * 2.4, t + 0.13);
      f.frequency.setTargetAtTime(380 + hz(m) * 1.7, t + 0.13, 0.4);
      d.env(g, t, 0.07, 0.5, 0.86, 0.4, l - 0.15, 0.05);
    },
  },
  accordion: {
    lo: 40,
    hi: 88,
    every: 5,
    len: 2.8,
    loop: [0.4, 2.6],
    a: 0.022,
    rel: 0.03,
    f: (d, to, t, m, l) => {
      const f = d.filter('lowpass', 3000, 0, to),
        w = d.wave('accordion', (k) => (k > 16 ? 0 : (k % 2 ? 1 : 0.62) / k ** 0.75));
      for (const k of [-8, 0, 8]) d.osc(w, hz(m), t, l, d.gain(0.25, f), k);
    },
  },
  organ: { lo: 36, hi: 88, every: 5, len: 3.2, loop: [0.4, 3], a: 0.04, rel: 0.06, f: (d, to, t, m, l) => d.pipes(to, 0.6, 9)(t, m, l) },
};
/** things that are struck once: names from the drum kit, and a few that only the score has */
export type Hit = Drum | 'low' | 'heart' | 'bottle' | 'spanner' | 'key' | 'iron' | 'swell' | 'roll' | 'crickets' | 'wind';
const HITS: Partial<Record<Hit, [number, (d: Desk, to: AudioNode, t: number, l: number) => void]>> = {
  /** a big soft drum in the next valley */
  low: [
    1.3,
    (d, to, t) => {
      const s = d.c.createWaveShaper(),
        g = d.gain(0, s),
        o = d.osc('sine', 74, t, 1.2, g);
      s.curve = drive(1.8);
      s.connect(d.filter('lowpass', 900, 0, to));
      o.frequency.setValueAtTime(96, t);
      o.frequency.exponentialRampToValueAtTime(48, t + 0.24);
      d.env(g, t, 0.004, 1, 0, 0.17, 1, 0.1);
      d.drum('thud', t, 0.5, to, 0.8);
      /* what a small speaker can hear of it: the skin */
      d.drum('tom', t, 1, to, 2.3);
      d.drum('brush', t, 0.2, to, 0.6);
    },
  ],
  /** two knocks, bent hard so that a phone still knocks */
  heart: [
    0.7,
    (d, to, t) => {
      const s = d.c.createWaveShaper();
      s.curve = drive(4);
      s.connect(d.filter('lowpass', 780, 1, to));
      for (const [q, v, f] of [
        [0, 1, 62],
        [0.21, 0.66, 56],
      ]) {
        const g = d.gain(0, s),
          o = d.osc('sine', f, t + q, 0.4, g);
        o.frequency.setValueAtTime(f * 2.1, t + q);
        o.frequency.exponentialRampToValueAtTime(f, t + q + 0.05);
        d.env(g, t + q, 0.004, v, 0, 0.06, 0.3, 0.04);
        for (const [m, k] of [
          [4.6, 1.3],
          [7.1, 0.7],
        ]) {
          const h = d.gain(0, to);
          d.osc('sine', f * m, t + q, 0.3, h);
          d.env(h, t + q, 0.003, v * k, 0, 0.055, 0.2, 0.03);
        }
      }
    },
  ],
  /** somebody taps a bottle with a pencil */
  bottle: [
    0.5,
    (d, to, t) => {
      for (const [f, v, e] of [
        [1046, 1, 0.09],
        [2790, 0.4, 0.05],
        [5200, 0.16, 0.02],
      ]) {
        const g = d.gain(0, to);
        d.osc('sine', f, t, 0.5, g);
        d.env(g, t, 0.001, v * 0.5, 0, e, 0.4, 0.03);
      }
    },
  ],
  spanner: [
    0.7,
    (d, to, t) => {
      for (const [f, v, e] of [
        [1890, 0.7, 0.12],
        [3120, 0.6, 0.09],
        [4470, 0.4, 0.06],
        [6900, 0.2, 0.03],
      ]) {
        const g = d.gain(0, to);
        d.osc('sine', f, t, 0.6, g);
        d.env(g, t, 0.001, v * 0.4, 0, e, 0.5, 0.03);
      }
      d.drum('tick', t, 0.5, to);
    },
  ],
  /** a key goes down and no string is struck */
  key: [
    0.35,
    (d, to, t) => {
      d.drum('thud', t, 0.9, to, 1.7);
      d.drum('block', t, 0.12, to, 0.5);
    },
  ],
  iron: [
    3,
    (d, to, t) => {
      for (const [f, v, e] of [
        [148, 1, 0.8],
        [397, 0.6, 0.6],
        [781, 0.4, 0.34],
        [1290, 0.24, 0.2],
        [2210, 0.12, 0.1],
      ]) {
        const g = d.gain(0, to);
        d.osc('sine', f, t, 3, g);
        d.env(g, t, 0.002, v * 0.4, 0, e, 2.6, 0.1);
      }
      d.drum('block', t, 0.4, to, 0.4);
    },
  ],
  /** a cymbal that comes towards you */
  swell: [
    2,
    (d, to, t) => {
      const n = d.c.createBufferSource(),
        g = d.gain(0, d.filter('highpass', 2600, 0, to));
      n.buffer = noise(d.c);
      n.loop = true;
      n.connect(g);
      n.start(t);
      n.stop(t + 2);
      g.gain.setValueAtTime(0.001, t);
      g.gain.exponentialRampToValueAtTime(0.5, t + 1.75);
      g.gain.setTargetAtTime(0, t + 1.76, 0.05);
    },
  ],
  /** two soft sticks on a low drum, faster than you can count */
  roll: [
    2.1,
    (d, to, t) => {
      for (let i = 0; i < 44; i++) d.drum('tom', t + i * 0.041 + d.r() * 0.008, 0.1 + 0.55 * (i / 44) ** 1.6, to, 0.62 + d.r() * 0.05);
    },
  ],
  wind: [
    6,
    (d, to, t, l) => {
      const n = d.c.createBufferSource(),
        f = d.filter('bandpass', 420, 2.2, to),
        g = d.gain(0, f);
      n.buffer = noise(d.c);
      n.loop = true;
      n.connect(g);
      n.start(t);
      n.stop(t + l);
      f.frequency.setValueAtTime(300, t);
      f.frequency.linearRampToValueAtTime(760, t + 2.6);
      f.frequency.linearRampToValueAtTime(330, t + 5.6);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.9, t + 2.4);
      g.gain.linearRampToValueAtTime(0, t + 5.7);
    },
  ],
};
const DRUMS: Hit[] = ['kick', 'thud', 'snare', 'rim', 'hat', 'brush', 'sweep', 'tom', 'crash', 'spoon', 'tick', 'block'];
export interface Take {
  b: AudioBuffer;
  /** where in the recording it is, how long, and the note that was played */
  t: number;
  len: number;
  m: number;
  k: number;
  loop?: [number, number];
  a: number;
  rel: number;
}
interface Reel {
  b: AudioBuffer;
  takes: Take[];
  hits?: Map<Hit, Take>;
  used: number;
}
const reels = new Map<string, Reel>(),
  asked = new Map<string, Promise<void>>();
const RATE = 22050,
  GAP = 0.02;
/** for tests: what the recordings cost */
export const session = { build: 0, slice: 0, render: 0, audio: 0, reels: 0 };
const pause = () => new Promise((r) => setTimeout(r, 8));
async function record(id: string) {
  const parts: { m: number; l: number; f: (d: Desk, to: AudioNode, t: number) => void; hit?: Hit }[] = [],
    R = BANK[id as Inst];
  if (R)
    for (let m = R.lo; m <= R.hi; m += R.every) {
      const l = typeof R.len === 'number' ? R.len : R.len(m);
      parts.push({ m, l, f: (d, to, t) => R.f(d, to, t, m, l) });
    }
  else {
    for (const k of DRUMS) parts.push({ m: 60, l: k === 'crash' ? 1.2 : 0.56, hit: k, f: (d, to, t) => void d.drum(k as Drum, t, 1, to) });
    for (const [k, [l, f]] of Object.entries(HITS)) parts.push({ m: 60, l, hit: k as Hit, f: (d, to, t) => f(d, to, t, l) });
  }
  const total = parts.reduce((a, p) => a + p.l + GAP, 0.05);
  let c: OfflineAudioContext;
  try {
    c = new OfflineAudioContext(1, Math.ceil(total * RATE), RATE);
  } catch {
    c = new OfflineAudioContext(1, Math.ceil(total * 44100), 44100);
  }
  const d = new Desk(c, id.length * 97 + id.charCodeAt(0));
  let t = 0.02,
    t0 = performance.now();
  const tick = () => {
      const x = performance.now() - t0;
      session.build += x;
      session.slice = Math.max(session.slice, x);
    },
    at: number[] = [];
  for (const p of parts) {
    const g = d.gain(1, c.destination);
    p.f(d, g, t);
    /* nobody plays into the next recording */
    g.gain.setValueAtTime(1, t + p.l - 0.03);
    g.gain.linearRampToValueAtTime(0, t + p.l - 0.002);
    at.push(t);
    t += p.l + GAP;
    if (performance.now() - t0 > 2.5) {
      tick();
      await pause();
      t0 = performance.now();
    }
  }
  tick();
  t0 = performance.now();
  const b = await c.startRendering();
  session.render += performance.now() - t0;
  session.audio += total;
  session.reels++;
  await pause();
  t0 = performance.now();
  // ---- level every note, and close the loops
  const x = b.getChannelData(0),
    sr = b.sampleRate,
    reel: Reel = { b, takes: [], used: performance.now() };
  for (const [i, p] of parts.entries()) {
    const o = Math.round(at[i] * sr),
      n = Math.round(p.l * sr);
    let e = 0,
      pk = 0,
      q = 0;
    const w = Math.min(n, Math.round((R?.loop ? 3 : p.hit ? 0.3 : 0.8) * sr)),
      from = R?.loop ? Math.round(R.loop[0] * sr) : 0;
    for (let j = from; j < w; j += 5) {
      e += x[o + j] ** 2;
      q++;
    }
    for (let j = 0; j < n; j += 3) pk = Math.max(pk, Math.abs(x[o + j]));
    const rms = Math.sqrt(e / Math.max(1, q)) || 1;
    if (R?.soft) {
      const T = R.soft * rms;
      pk = Math.min(pk, T);
      for (let j = 0; j < Math.min(n, 0.3 * sr); j++) x[o + j] = T * Math.tanh(x[o + j] / T);
    }
    const /* the ear wants more of low notes */
      ear = 10 ** ((Math.max(0, 62 - p.m) * 0.16 - Math.max(0, p.m - 76) * 0.08) / 20),
      k = p.hit ? 0.9 / (pk || 1) : Math.min((0.1 / rms) * ear, 1.6 / (pk || 1)),
      take: Take = { b, t: at[i], len: p.l, m: p.m, k, a: R?.a ?? 0.002, rel: R?.rel ?? 0.05 };
    if (R?.loop) {
      const [ls, le] = R.loop,
        f = Math.round(0.45 * sr),
        A = o + Math.round(ls * sr),
        Z = o + Math.round(le * sr);
      for (let j = 0; j < f; j++) {
        const u = j / f;
        x[Z - f + j] = x[Z - f + j] * Math.cos((u * Math.PI) / 2) + x[A - f + j] * Math.sin((u * Math.PI) / 2);
      }
      take.loop = [at[i] + ls, at[i] + le];
    }
    if (p.hit) (reel.hits ??= new Map()).set(p.hit, take);
    else reel.takes.push(take);
    if (performance.now() - t0 > 2.5) {
      tick();
      await pause();
      t0 = performance.now();
    }
  }
  tick();
  reels.set(id, reel);
}
/** make sure these instruments are there ('hits' are the drums). They are recorded one after the other; what is needed now goes before what was only asked for in advance */
export const need = (l: string[], soon = true) => {
  for (const id of soon ? [...l].reverse() : l) {
    if (asked.has(id)) {
      const i = todo.indexOf(id);
      if (soon && i > 0) todo.unshift(...todo.splice(i, 1));
      continue;
    }
    asked.set(id, new Promise((r) => done.set(id, r)));
    if (soon) todo.unshift(id);
    else todo.push(id);
  }
  void go();
  return Promise.all(l.map((id) => asked.get(id))).then(() => {});
};
const todo: string[] = [],
  done = new Map<string, () => void>();
let going = false;
async function go() {
  if (going) return;
  going = true;
  for (let id = todo.shift(); id; id = todo.shift()) {
    await record(id).catch((e) => console.error('[music] could not record', id, e));
    done.get(id)?.();
  }
  going = false;
}
export const ready = (l: string[]) => l.every((id) => reels.has(id));
/** the recording that is nearest to this note */
export function take(id: Inst, m: number): Take | null {
  const r = reels.get(id);
  if (!r) return null;
  r.used = performance.now();
  let b = r.takes[0];
  for (const t of r.takes) if (Math.abs(t.m - m) < Math.abs(b.m - m)) b = t;
  return b;
}
export function hitTake(k: Hit): Take | null {
  return reels.get('hits')?.hits?.get(k) ?? null;
}
/** forget what has not been played for a long time, if there is a lot of it */
export function tidy(keep: string[], most = 45e6) {
  let sum = 0;
  for (const [id, r] of [...reels].sort((a, b) => b[1].used - a[1].used)) {
    sum += r.b.length * 4;
    if (sum > most && !keep.includes(id) && id !== 'hits' && performance.now() - r.used > 60000) {
      reels.delete(id);
      asked.delete(id);
    }
  }
}
export const weight = () => [...reels.values()].reduce((a, r) => a + r.b.length * 4, 0);
export const INSTRUMENTS = Object.keys(BANK) as Inst[];
