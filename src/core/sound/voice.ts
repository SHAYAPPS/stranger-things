// Voices without words. A line becomes syllables (from its letters), the syllables get a melody (from its commas and question marks) and a mouth.
// `plan` only does sums, so it works without any sound: that is how mouths move for people who play in silence. `Murmur` plays a plan: one buzz, one breath
// and four formants for a whole line, however long it is.
import type { Syn, Node_ } from './syn';
import { BELLS, hz } from './syn';

/** Somebody's voice. Everything that makes it theirs is in these numbers */
export interface Print {
  /** how high it lies, in hertz */ f: number;
  /** how far it goes up and down, in semitones */ range: number;
  /** the size of the head: 1 a grown woman, 0.86 a man, 1.25 a small child */ tract: number;
  /** syllables a second */ tempo: number;
  /** air in the voice, 0 to 0.4 */ breath: number;
  /** gravel in the voice, 0 to 0.5 */ rough: number;
  /** how long the last syllable is held, 0 to 0.5 */ drawl: number;
  /** through the nose, 0 to 0.5 */ nasal: number;
  /** 1 is bright and hard, 1.6 is soft and dark */ tilt: number;
  /** a shaking voice, 0 to 0.5 */ tremor?: number;
  /** what they do before, in the middle of, or at the end of what they say */ habit?: 'breath' | 'hum' | 'swallow' | 'laugh' | 'bells';
}
export const PRINTS: Record<string, Print> = {
  june: { f: 224, range: 5.5, tract: 1.06, tempo: 5.4, breath: 0.12, rough: 0.05, drawl: 0.05, nasal: 0.18, tilt: 1.2 },
  toby: { f: 292, range: 9, tract: 1.2, tempo: 6.2, breath: 0.1, rough: 0.02, drawl: 0, nasal: 0.32, tilt: 1.1 },
  /* curious and quick, and the stressed syllables of whatever she says step through her five bells */
  wren: { f: 256, range: 7, tract: 1.12, tempo: 5.1, breath: 0.13, rough: 0, drawl: 0.1, nasal: 0.1, tilt: 1.3, habit: 'bells' },
  dez: { f: 204, range: 4.5, tract: 1.02, tempo: 6, breath: 0.08, rough: 0.04, drawl: 0, nasal: 0.34, tilt: 1.15 },
  vic: { f: 178, range: 5.5, tract: 1, tempo: 4.7, breath: 0.22, rough: 0.18, drawl: 0.3, nasal: 0.08, tilt: 1.35, habit: 'breath' },
  ada: { f: 158, range: 4.5, tract: 0.97, tempo: 4.5, breath: 0.1, rough: 0.25, drawl: 0.1, nasal: 0.15, tilt: 1.12 },
  adakid: { f: 268, range: 7, tract: 1.15, tempo: 5.4, breath: 0.12, rough: 0, drawl: 0.05, nasal: 0.15, tilt: 1.2 },
  ray: { f: 98, range: 4, tract: 0.85, tempo: 4.1, breath: 0.16, rough: 0.3, drawl: 0.25, nasal: 0.08, tilt: 1.15 },
  vale: { f: 118, range: 3.4, tract: 0.89, tempo: 3.8, breath: 0.12, rough: 0.05, drawl: 0, nasal: 0.3, tilt: 1.35, habit: 'breath' },
  koski: { f: 106, range: 6, tract: 0.87, tempo: 3.7, breath: 0.2, rough: 0.4, drawl: 0.2, nasal: 0.24, tilt: 1.1, tremor: 0.32, habit: 'hum' },
  posy: { f: 332, range: 10, tract: 1.3, tempo: 5, breath: 0.14, rough: 0, drawl: 0.2, nasal: 0.2, tilt: 1.2 },
  fern: { f: 172, range: 7, tract: 0.98, tempo: 4.9, breath: 0.12, rough: 0.12, drawl: 0.18, nasal: 0.12, tilt: 1.25 },
  /* she laughs in the middle of sentences. What borrows her voice never does */
  linnea: { f: 196, range: 5, tract: 1, tempo: 4.3, breath: 0.2, rough: 0.02, drawl: 0.18, nasal: 0.08, tilt: 1.4, habit: 'laugh' },
  marcus: { f: 104, range: 4.5, tract: 0.86, tempo: 4.7, breath: 0.12, rough: 0.12, drawl: 0.15, nasal: 0.06, tilt: 1.25 },
  elias: { f: 112, range: 5, tract: 0.88, tempo: 4.1, breath: 0.18, rough: 0.12, drawl: 0.2, nasal: 0.1, tilt: 1.3 },
  gil: { f: 124, range: 5.5, tract: 0.91, tempo: 5, breath: 0.1, rough: 0.05, drawl: 0.05, nasal: 0.22, tilt: 1.15 },
  mayor: { f: 116, range: 6.5, tract: 0.86, tempo: 4.4, breath: 0.08, rough: 0.12, drawl: 0.22, nasal: 0.2, tilt: 1.05 },
  dunn: { f: 190, range: 4.5, tract: 1, tempo: 4.6, breath: 0.2, rough: 0.06, drawl: 0.08, nasal: 0.12, tilt: 1.35, habit: 'breath' },
};
/** how a feeling changes a voice. The names are the expressions of the faces, and a few ways of speaking */
interface Mood {
  st?: number;
  range?: number;
  tempo?: number;
  breath?: number;
  tremor?: number;
  tilt?: number;
  v?: number;
  /** breath only */ whisper?: boolean;
  /** has to breathe in all the time */ pant?: boolean;
  drawl?: number;
}
export const MOODS: Record<string, Mood> = {
  neutral: {},
  happy: { st: 2, range: 1.35, tempo: 1.08 },
  sad: { st: -2, range: 0.55, tempo: 0.86, breath: 0.16, v: 0.8 },
  scared: { st: 3, range: 0.85, tempo: 1.16, breath: 0.14, tremor: 0.4 },
  angry: { st: 2, range: 1.3, tempo: 1.1, tilt: -0.25, v: 1.3 },
  worried: { st: 1, range: 0.85, tempo: 0.98, breath: 0.07, tremor: 0.08 },
  smirk: { range: 1.15, tempo: 0.96, drawl: 0.12 },
  surprised: { st: 3, range: 1.45, tempo: 1.04 },
  whisper: { whisper: true, tempo: 0.95, range: 0.8, v: 0.75 },
  shout: { st: 5, range: 1.25, tempo: 0.95, tilt: -0.35, v: 1.5, drawl: 0.25 },
  breathless: { st: 1.5, range: 0.9, tempo: 1.12, breath: 0.24, pant: true, v: 0.92 },
  aside: { st: -1.5, range: 0.6, tempo: 1.12, v: 0.72, breath: 0.06 },
};
const st = (n: number) => Math.pow(2, n / 12);
const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const hold = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
/** a voice for somebody who has none of their own. The same seed always gives the same voice */
export function voiceOf(seed: number | string, age = 40, sex: 'm' | 'f' = 'f'): Print {
  let a = typeof seed === 'string' ? hash(seed) : Math.imul(seed + 1, 2654435761) >>> 0;
  const R = (lo: number, hi: number) => {
    a = (Math.imul(a ^ (a >>> 15), 2246822519) + 1013904223) >>> 0;
    return lo + ((hi - lo) * (a >>> 8)) / 16777216;
  };
  const kid = hold((15 - age) / 10, 0, 1),
    old = hold((age - 58) / 22, 0, 1),
    man = sex === 'm' && age > 14;
  return {
    f: (man ? R(92, 132) : R(172, 226)) * (kid ? mix(1.15, 1.5, kid) : 1) * (old ? (man ? 1 + 0.1 * old : 1 - 0.16 * old) : 1),
    range: R(3.4, 6.5) + 3 * kid,
    tract: (man ? R(0.84, 0.91) : R(0.96, 1.04)) * (kid ? mix(1.06, 1.26, kid) : 1),
    tempo: R(4.3, 5.6) * (1 - 0.18 * old) * (1 + 0.06 * kid),
    breath: R(0.07, 0.22),
    rough: R(0, 0.14) + 0.24 * old,
    drawl: R(0, 0.24),
    nasal: R(0.05, 0.34),
    tilt: R(1.08, 1.42),
    tremor: old > 0.55 ? R(0.1, 0.3) : 0,
    habit: ([undefined, undefined, undefined, 'breath', 'hum', 'swallow'] as const)[Math.floor(R(0, 5.99))],
  };
}
const made = new Map<string, Print>();
/** the voice of somebody the cast list only gives a pitch and a pace (`p`, `pace` in VOICE: 1 is an ordinary woman who talks as fast as everybody) */
export function printFor(who: string | undefined, p = 1, pace = 1): Print {
  const own = who ? PRINTS[who] : undefined;
  if (own) return pace === 1 ? own : { ...own, tempo: own.tempo * pace };
  const key = `${who}|${p}|${pace}`;
  let v = made.get(key);
  if (!v) {
    /* above 20 it can only be meant in hertz */
    const f = p > 20 ? p : 168 * Math.pow(p, 1.1),
      b = voiceOf(who || 'nobody' + Math.round(p * 50), 40, f < 150 ? 'm' : 'f');
    /* a small head has a high voice and the other way round, but not exactly */
    v = { ...b, f, tract: hold(0.86 + (f - 100) / 480, 0.83, 1.3) * mix(0.97, 1.03, (hash(key) % 97) / 97), tempo: 5 * pace };
    if (f > 260) v.range += 2.5;
    made.set(key, v);
  }
  return v;
}

// ---- letters
/** formants of a grown woman. They are pulled towards the middle further down: this is a murmur, not a talking machine */
const V: Record<string, [number, number, number]> = {
  i: [340, 2500, 3050],
  I: [450, 2100, 2850],
  e: [590, 1950, 2750],
  a: [730, 1750, 2650],
  A: [800, 1260, 2650],
  O: [610, 960, 2600],
  u: [390, 1040, 2500],
  U: [630, 1330, 2650],
  r: [510, 1400, 1880],
};
/** two letters that make one sound, and where the mouth goes while it lasts */
const TWO: [RegExp, string][] = [
  [/^(igh|ie$|ye$)/, 'Ai'],
  [/^(ee|ea|ie|ey)/, 'i'],
  [/^(ai|ay|ei)/, 'ei'],
  [/^(oa|oe)/, 'Ou'],
  [/^(ou|ow)/, 'Au'],
  [/^(oo|ew|ue|ui)/, 'u'],
  [/^(oi|oy)/, 'Oi'],
  [/^(au|aw)/, 'O'],
  [/^(er|ir|ur)/, 'r'],
  [/^ar/, 'Ar'],
  [/^or/, 'Or'],
];
const ONE: Record<string, string> = { a: 'a', e: 'e', i: 'I', o: 'A', u: 'U', y: 'i' };
const LONG: Record<string, string> = { a: 'ei', e: 'i', i: 'Ai', o: 'Ou', u: 'u', y: 'Ai' };
const SMALL = new Set(
  'the a an of to and in on at it is was i you he she we they my your his her its for with that this be as but or if so do did are were am from than then them me us our can has had have not there'.split(
    ' ',
  ),
);
/** a few words that are not said the way they are written */
const ODD: Record<string, [string, string, string]> = {
  you: ['y', 'u', ''],
  to: ['t', 'u', ''],
  do: ['d', 'u', ''],
  who: ['h', 'u', ''],
  was: ['w', 'U', 's'],
  of: ['', 'U', 'v'],
  one: ['w', 'U', 'n'],
  two: ['t', 'u', ''],
  said: ['s', 'e', 'd'],
  have: ['h', 'a', 'v'],
  some: ['s', 'U', 'm'],
  come: ['k', 'U', 'm'],
  what: ['w', 'U', 't'],
  there: ['T', 'er', ''],
  where: ['w', 'er', ''],
  were: ['w', 'r', ''],
  their: ['T', 'er', ''],
  are: ['', 'Ar', ''],
  your: ['y', 'Or', ''],
  love: ['l', 'U', 'v'],
  dead: ['d', 'e', 'd'],
  head: ['h', 'e', 'd'],
  bread: ['br', 'e', 'd'],
};
const DIGIT = ['oh', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
type Sound = 'hum' | 'soft' | 'hard' | 'hiss' | 'hush' | 'air' | 'h' | 'glide';
const KIND: Record<string, Sound> = {
  m: 'hum', n: 'hum', b: 'soft', d: 'soft', g: 'soft', p: 'hard', t: 'hard', k: 'hard', c: 'hard', q: 'hard', x: 'hiss', s: 'hiss', z: 'hiss', S: 'hush', j: 'hush',
  f: 'air', v: 'air', T: 'air', h: 'h', l: 'glide', r: 'glide', w: 'glide', y: 'glide',
}; // prettier-ignore
/** where the mouth is for it (formants again), and for how long, in seconds */
const CON: Record<Sound, { d: number; to?: [number, number, number] }> = {
  hum: { d: 0.062, to: [270, 1250, 2300] },
  soft: { d: 0.05, to: [260, 1500, 2500] },
  hard: { d: 0.07, to: [380, 1700, 2650] },
  hiss: { d: 0.085, to: [350, 1750, 2650] },
  hush: { d: 0.085, to: [330, 1900, 2600] },
  air: { d: 0.06, to: [350, 1400, 2500] },
  h: { d: 0.05 },
  glide: { d: 0.05, to: [340, 1000, 2250] },
};
const GLIDE: Record<string, [number, number, number]> = { l: [370, 1150, 2650], r: [400, 1250, 1750], w: [320, 760, 2300], y: [300, 2350, 3000] };
interface Syl {
  on: string;
  /** one or two letters of V */ v: string;
  off: string;
  /** how much weight it has, 0 to 1 */ k: number;
  /** on the first syllable of a word: which word, and whether it is written *like this* */ w?: [string, boolean];
}
/** a word cut into syllables: "everybody" is e-ry-bo-dy, "walked" is walkt */
function cut(word: string): Syl[] {
  let w = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return [];
  if (/^(the|a)$/.test(w)) return [{ on: w === 'the' ? 'T' : '', v: 'U', off: '', k: 0 }];
  const odd = ODD[w];
  if (odd) return [{ on: odd[0], v: odd[1], off: odd[2], k: 0.62 }];
  w = w
    .replace(/^wh/, 'w')
    .replace(/^kn/, 'n')
    .replace(/^wr/, 'r')
    .replace(/qu/g, 'kw')
    .replace(/ck/g, 'k')
    .replace(/ph/g, 'f')
    .replace(/th/g, 'T')
    .replace(/(tch|ch|sh|ti(?=on)|si(?=on))/g, 'S')
    .replace(/dg/g, 'j')
    .replace(/([aeiou])gh(t?)/g, (_, a, b) => (a === 'i' ? 'igh' : a) + b)
    .replace(/c(?=[eiy])/g, 's')
    .replace(/([bdfgklmnprstz])\1/g, '$1')
    /* the e that nobody says, and the vowel it makes long */
    .replace(/([^aeiouy])ed$/, (m, a) => ('td'.includes(a) ? m : a + 'd'));
  let long = '';
  const m = /([aeiouy])([^aeiouywxr])(e|es|ed)$/.exec(w);
  if (m && w.length > 2 && !/(le|se|S)es$/.test(w)) {
    long = LONG[m[1]];
    w = w.slice(0, m.index) + '#' + m[2] + (m[3] === 'es' ? 's' : m[3] === 'ed' ? 'd' : '');
  } else if (w.length > 3) w = w.replace(/([^aeiouyl#])e$/, '$1').replace(/([^aeioujsSz])es$/, '$1s');
  const out: Syl[] = [];
  let i = 0;
  while (i < w.length) {
    let on = '';
    while (i < w.length && (!/[aeiouy#]/.test(w[i]) || (w[i] === 'y' && /[aeiou]/.test(w[i + 1] || '')))) on += w[i++];
    if (i >= w.length) {
      if (out.length) out[out.length - 1].off += on;
      else out.push({ on, v: 'U', off: '', k: 0 });
      break;
    }
    let v = '';
    if (w[i] === '#') {
      v = long;
      i++;
    } else if (w.slice(i, i + 3) === 'igh') {
      v = 'Ai';
      i += 3;
    } else {
      const rest = w.slice(i),
        two = TWO.find(([re]) => re.test(rest));
      /* a vowel, one consonant and another vowel: "o-ver", "Mo-ses"; the r belongs to the vowel only if nothing follows it */
      if (two && !(/^[aeiou]r[aeiouy]/.test(rest) && /r$/.test(two[1]))) {
        v = two[1];
        i += (two[0].exec(rest) as RegExpExecArray)[0].length;
      } else {
        v = ONE[w[i]];
        i++;
        if (i === w.length && out.length === 0) v = LONG[w[i - 1]] || v;
        else if (i === w.length && w[i - 1] === 'y') v = 'i';
        else if (i === w.length && w[i - 1] === 'o') v = 'Ou';
      }
    }
    /* what closes it: everything up to the next vowel but the last consonant */
    let j = i;
    while (j < w.length && !/[aeiouy#]/.test(w[j])) j++;
    const cons = w.slice(i, j),
      keep = j >= w.length ? cons.length : Math.max(0, cons.length - 1 - +/[rlw]$/.test(cons.length > 1 ? cons : ''));
    out.push({ on, v, off: cons.slice(0, keep), k: 0 });
    i += keep;
  }
  /* which one is stressed */
  let s = 0;
  if (out.length === 2 && /^(a[bcfgklmnprswT]|be|de|re|to|un|en|ex|in(?!g)|per|for[gb]|your|my|him|her)/.test(w) && !/(er|y|ing|le|ow|en)$/.test(w))
    s = 1;
  if (out.length > 2 && /(Son|ik|iks|ity|ikal|Sons)$/.test(w)) s = Math.max(0, out.length - (/(ity|ikal)$/.test(w) ? 3 : 2));
  out.forEach((x, q) => (x.k = q === s ? 0.62 : 0.3));
  return out;
}
interface Phrase {
  s: Syl[];
  /** what comes after it: '' (a pause), ',' , '.', '?', '!', '…', '—' */ end: string;
  aside: boolean;
}
const QUERY = /^(who|what|where|when|why|how|which|whose)\b/i;
export function phrases(text: string): Phrase[] {
  const out: Phrase[] = [];
  let s: Syl[] = [],
    loud = false,
    aside = false;
  const stop = (e: string) => {
    if (s.length) out.push({ s, end: e, aside });
    else if (out.length && (e !== ',' || !out[out.length - 1].end))
      out[out.length - 1].end = '?!'.includes(out[out.length - 1].end || ' ') ? out[out.length - 1].end : e;
    s = [];
  };
  const t = text
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/[’‘]/g, "'")
    .replace(/\.\.\.+/g, '…')
    .replace(/(\d):(\d\d)/g, '$1 $2')
    .replace(/\d/g, (d) => ` ${DIGIT[+d]} `);
  for (const w of t.match(/\*|[A-Za-z][A-Za-z']*|[.,!?;:…—–()]|-(?=\s|$)/g) || []) {
    if (w === '*') loud = !loud;
    else if (w === '(') {
      stop(',');
      aside = true;
    } else if (w === ')') {
      stop(',');
      aside = false;
    } else if (/[A-Za-z]/.test(w)) {
      const small = SMALL.has(w.toLowerCase()),
        y = cut(w),
        caps = w.length > 1 && w === w.toUpperCase();
      for (const x of y) {
        if (loud || caps) x.k = x.k > 0.4 || y.length === 1 ? 1 : 0.55;
        else if (small) x.k = 0.18;
        else if (y.length === 1) x.k = 0.6;
        s.push(x);
      }
      if (y[0]) y[0].w = [w.toLowerCase(), loud || caps];
    } else stop(w === ';' || w === ':' ? ',' : w === '–' || w === '-' ? '—' : w);
  }
  stop('.');
  return out;
}

// ---- melody and time
/** what a plan moves: the pitch, the buzz, the breath, four formants, the hiss, how high the hiss is */
export const enum K {
  F0,
  Buzz,
  Air,
  F1,
  F2,
  F3,
  F4,
  Hiss,
  HissF,
}
export interface Plan {
  /** [what, value, when in seconds, how fast (time constant)] one after the other, in the order of time */ a: number[];
  /** [when, how open 0..1, how wide -1 round..1 spread] one after the other */ m: number[];
  /** when it is over */ end: number;
  print: Print;
  mood: Mood;
  /** beginnings of the syllables that carry weight, for anything that wants to move with them */ beats: number[];
  /** [when, which word, whether it is written *like this*] for every word that is not swallowed */ words: [number, string, boolean][];
  /** [from, to, how it ends: one of , . ? ! … — or nothing] for every piece between two stops */ clauses: [number, number, string][];
  /** a borrowed voice: nothing in it shakes */ dead?: boolean;
}
export interface How {
  /** an expression or a way of speaking, see MOODS */ e?: string;
  whisper?: boolean;
  shout?: boolean;
  breathless?: boolean;
  aside?: boolean;
  sad?: boolean;
  /** the voice of somebody who is not there: it never breathes in, it stresses nothing, and it holds the last note */ borrowed?: boolean;
}
const joined = (...l: (Mood | undefined | false)[]): Mood => {
  const o: Mood = { st: 0, range: 1, tempo: 1, breath: 0, tremor: 0, tilt: 0, v: 1, drawl: 0 };
  for (const m of l)
    if (m) {
      o.st! += m.st || 0;
      o.range! *= m.range ?? 1;
      o.tempo! *= m.tempo ?? 1;
      o.breath! += m.breath || 0;
      o.tremor = Math.max(o.tremor!, m.tremor || 0);
      o.tilt! += m.tilt || 0;
      o.v! *= m.v ?? 1;
      o.drawl! += m.drawl || 0;
      o.whisper ||= m.whisper;
      o.pant ||= m.pant;
    }
  return o;
};
const GAP: Record<string, number> = { ',': 0.15, '.': 0.32, '?': 0.34, '!': 0.3, '…': 0.55, '—': 0.2, '': 0.08 };
/** the loudness of a voice, worked out instead of measured, so that a child, an old man and somebody nobody has heard yet are all equally loud */
const level = new Map<string, number>(),
  LOUD = 0.088;
/** what one resonance does to a note x times as high as itself: g is how far it stands out, in decibels */
const res = (x: number, q: number, g: number) => {
  const A = Math.pow(10, g / 40),
    e = 1 - x * x;
  return Math.hypot(e, (x * A) / q) / Math.hypot(e, x / (A * q));
};
/** the ear: little below 100 Hz, a bit more above 1500 */
const ear = (f: number) => (1 / (1 + (38 / f) ** 2)) * (1 + 0.58 / (1 + (1500 / f) ** 4));
/** the four resonances: how sharp, how far they stand out in decibels */
const Q = [1.7, 3.2, 4, 4],
  UP = [19, 18, 16, 13];
const wave = (i: number, tilt: number) => Math.pow(i, -tilt) * (i % 2 ? 1 : 0.88);
function loud(p: Print, tilt: number) {
  const key = `${p.f.toFixed(0)}|${p.tract.toFixed(2)}|${tilt.toFixed(2)}|${p.nasal.toFixed(2)}`,
    up = UP.map((g, i) => (i ? g : g * (1 - 0.4 * p.nasal)));
  let v = level.get(key);
  if (v === undefined) {
    let e = 0;
    for (const n of ['i', 'e', 'a', 'A', 'O', 'u', 'U']) {
      const F = toMiddle(V[n], 0.3).map((x) => x * p.tract);
      F.push(3750 * p.tract);
      for (let i = 1; i * p.f < 9000; i++) {
        const f = i * p.f,
          h =
            wave(i, tilt) *
            F.reduce((a, x, q) => a * res(f / x, Q[q], up[q]), 1) *
            res(f / (950 * p.tract), 1.1, p.nasal > 0.12 ? -26 * p.nasal : 0) *
            ear(f);
        e += (h * h) / 2;
      }
    }
    level.set(key, (v = LOUD / Math.sqrt(e / 7)));
  }
  return v;
}
const REST: [number, number, number] = [560, 1520, 2650];
const toMiddle = (v: [number, number, number], k: number) => v.map((x, i) => mix(x, REST[i], k)) as [number, number, number];
/**
 * A line, worked out. `dur` is how long its subtitle stands: the voice is always done a quarter of a second before that, by hurrying, by shorter pauses
 * and, if nothing else helps, by swallowing the small words.
 */
export function plan(text: string, dur: number, p: Print, how: How = {}): Plan {
  const letters = text.replace(/[^A-Za-z]/g, ''),
    caps = letters.length > 5 && letters.replace(/[^A-Z]/g, '').length > letters.length * 0.7,
    m = joined(
      MOODS[how.e || ''],
      how.sad && how.e !== 'sad' && MOODS.sad,
      how.whisper && MOODS.whisper,
      (how.shout || caps) && MOODS.shout,
      how.breathless && MOODS.breathless,
      how.aside && MOODS.aside,
    ),
    ph = phrases(text),
    B = !!how.borrowed,
    a: number[] = [],
    mouth: number[] = [],
    beats: number[] = [],
    words: Plan['words'] = [],
    clauses: Plan['clauses'] = [],
    tilt = hold(p.tilt + m.tilt!, 0.85, 1.9),
    amp0 = loud(p, tilt) * m.v!,
    breath = B ? 0 : p.breath + m.breath!,
    whisper = !!m.whisper,
    habit = B ? undefined : p.habit,
    R = p.range * m.range! * (B ? 0.35 : 1),
    tempo = p.tempo * m.tempo!,
    seed = hash(text);
  const set = (k: K, v: number, t: number, tc: number) => a.push(k, v, Math.max(0, t), tc);
  const lips = (t: number, o: number, w = 0) => mouth.push(t, hold(o, 0, 1), w);
  // ---- how long everything would like to be
  const lens: number[][] = [];
  let want = 0,
    gaps = 0,
    n = 0;
  ph.forEach((q, i) => {
    /* the syllable the whole phrase leans on: the last one with any weight, or the one that is written *like this* */
    lens.push(
      q.s.map((x, j) => {
        const last = j === q.s.length - 1,
          clusters = Math.max(0, x.on.length - 1) + Math.max(0, x.off.length - 1);
        return (
          ((0.66 + 0.5 * x.k + (x.v.length > 1 ? 0.1 : 0) + 0.07 * clusters + (last ? 0.42 + p.drawl + m.drawl! : 0)) / tempo) *
          (q.aside ? 0.9 : 1) *
          (B ? 1.08 : 1)
        );
      }),
    );
    want += lens[i].reduce((s, x) => s + x, 0);
    n += q.s.length;
    if (i < ph.length - 1) gaps += (GAP[q.end[0] || ''] ?? 0.3) * (m.pant ? 1.25 : 1) * (5 / Math.max(3.6, tempo));
  });
  let lead = 0.08;
  /* a breath, a hum or nothing before the first word */
  const before =
      whisper || n < 3 ? '' : habit === 'hum' && seed % 3 === 0 ? 'hum' : habit === 'breath' || m.pant || (breath > 0.18 && seed % 2) ? 'breath' : '',
    laugh = habit === 'laugh' && n > 5 && !whisper && !how.sad && !['sad', 'scared', 'worried', 'angry'].includes(how.e || '');
  if (before) lead += before === 'hum' ? 0.3 : 0.24;
  const laughs = laugh ? 0.36 : 0,
    room = Math.max(0.45, dur - 0.25 - lead - laughs);
  let sq = 1,
    gq = 1;
  if (want + gaps > room) {
    /* pauses give first, down to half; then the syllables, down to a twelfth of a second on the average */
    gq = hold((room - want) / Math.max(0.01, gaps), 0.5, 1);
    sq = (room - gaps * gq) / want;
    const least = Math.min(1, (0.105 * n) / want);
    if (sq < least) {
      sq = least;
      /* still too long: swallow small syllables that stand between others */
      let over = want * sq + gaps * gq - room;
      for (const lim of [0.2, 0.35, 0.65])
        for (let i = 0; i < ph.length && over > 0; i++)
          for (let j = ph[i].s.length - 2; j > 0 && over > 0; j--)
            if (ph[i].s[j].k < lim && (j % 2 || lim > 0.5)) {
              over -= lens[i][j] * sq;
              ph[i].s.splice(j, 1);
              lens[i].splice(j, 1);
            }
      if (over > 0) sq *= Math.max(0.55, (want * sq - over) / (want * sq));
    }
  } else sq = Math.min(1.06, 1 + (0.25 * (room - want - gaps)) / Math.max(0.1, want));
  // ---- the first note, and the breath before it
  const base = p.f * st(m.st!),
    at = (v: [number, number, number], t: number, tc: number) => {
      set(K.F1, v[0] * p.tract, t, tc);
      set(K.F2, v[1] * p.tract, t, tc);
      set(K.F3, v[2] * p.tract, t, tc);
    },
    inhale = (t: number, d: number, v: number) => {
      at([620, 1750, 2700], t, 0.02);
      set(K.Buzz, 0, t, 0.02);
      set(K.Air, v * 0.35, t, d * 0.3);
      set(K.Air, v, t + d * 0.45, d * 0.18);
      set(K.Air, 0, t + d * 0.86, 0.012);
      lips(t + d * 0.4, 0.28);
      lips(t + d, 0.12);
    };
  set(K.F0, base, 0, 0.001);
  lips(0, 0);
  if (before === 'breath') inhale(0.02, 0.22, amp0 * (0.05 + 0.16 * Math.min(0.5, breath) + (m.pant ? 0.05 : 0)));
  else if (before === 'hum') {
    at(CON.hum.to!, 0, 0.005);
    set(K.F0, base * st(1.5), 0, 0.01);
    set(K.F0, base * st(-1.5), 0.12, 0.05);
    set(K.Buzz, amp0 * 0.34, 0.03, 0.02);
    set(K.Buzz, 0, 0.24, 0.02);
  }
  let t = lead,
    bell = 0,
    laughed = false,
    done = 0;
  const firstQ = QUERY.test(text.replace(/^[^A-Za-z]+/, ''));
  ph.forEach((q, i) => {
    const N = q.s.length,
      e = q.end[0] || '',
      ask = e === '?',
      wh = ask && (i ? false : firstQ),
      up = ask && !wh,
      cry = e === '!',
      r = R * (cry ? 1.25 : 1) * (q.aside ? 0.6 : 1),
      off = q.aside ? -1.5 : 0,
      av = q.aside ? 0.72 : 1;
    const t0 = t;
    let nu = -1;
    for (let j = N - 1; j >= 0; j--) if (q.s[j].k > 0.9 && nu < 0) nu = j;
    if (nu < 0) for (let j = N - 1; j >= 0; j--) if (q.s[j].k >= 0.55 && nu < 0) nu = j;
    if (nu < 0) nu = N - 1;
    q.s.forEach((x, j) => {
      const last = j === N - 1,
        end = last && i === ph.length - 1,
        u = N > 1 ? j / (N - 1) : 1,
        L = lens[i][j] * sq,
        k = B ? 0.45 : x.k + (j === nu ? 0.14 : 0),
        shut = CON;
      // ---- how high
      let s = off + r * (0.3 - 0.55 * u - 0.1 * Math.min(i, 3)) + r * (k > 0.42 ? 0.85 : 0.45) * (k - 0.42);
      if (wh && j === 0) s += r * 0.35;
      if (j === nu) s += r * (up ? -0.15 : cry ? 0.45 : 0.22);
      else if (j > nu && !up) s -= r * 0.16;
      if (up && j > nu) s += r * (0.25 + 0.5 * ((j - nu) / Math.max(1, N - 1 - nu)));
      let to = s;
      if (last)
        to = B
          ? s
          : up
            ? s + r * (j === nu ? 1.15 : 0.55)
            : e === '.' || e === '!' || wh
              ? s - r * (j === nu ? 0.85 : 0.4)
              : e === ','
                ? s + r * 0.24
                : s - r * 0.06;
      else if (k > 0.55) to = s - r * 0.14;
      /* nobody's voice falls or climbs by more than a fifth on one syllable */
      to = s + hold(to - s, -6.5, 7.5);
      let f = base * st(s),
        f2 = base * st(to);
      if (habit === 'bells' && k >= 0.6 && !up) {
        /* A E D B C, an octave lower than her bells, wherever she puts the weight */
        const b = hz(BELLS[bell++ % 5] - 12) * st(m.st!);
        f2 = b * (f2 / f);
        f = b;
      }
      const amp = amp0 * av * (0.42 + 0.58 * Math.min(1, k)) * (last && !B ? (e === '…' ? 0.72 : 0.88) : 1) * (1 - 0.12 * u);
      // ---- what stands in front of the vowel, at most two of them
      let tv = t;
      const soft = 1 - 0.45 * m.tremor!;
      const on = x.on.length > 2 ? x.on[0] + x.on[x.on.length - 1] : x.on;
      for (const c of on) {
        const kind = KIND[c] || 'glide',
          d = shut[kind].d * Math.min(1.1, Math.sqrt(sq) * (5 / tempo) ** 0.35) * (on.length > 1 ? 0.78 : 1),
          to3 = (kind === 'glide' ? GLIDE[c] : shut[kind].to) as [number, number, number] | undefined;
        if (tv + d > t + L * 0.62) break;
        if (to3) at(to3, tv - 0.01, 0.014);
        if (kind === 'hum' || kind === 'glide') {
          set(K.Buzz, whisper ? 0 : amp * (kind === 'hum' ? 0.42 : 0.62) * soft, tv, 0.014);
          set(K.Air, whisper ? amp * 0.7 : 0, tv, 0.02);
          lips(tv + d * 0.4, c === 'm' ? 0 : 0.16, c === 'w' ? -0.8 : 0);
        } else if (kind === 'h') {
          set(K.Buzz, 0, tv - 0.01, 0.01);
          set(K.Air, amp * 0.3, tv, 0.012);
        } else if (kind === 'soft' || kind === 'hard') {
          /* shut, then a small knock of air */
          set(K.Buzz, kind === 'soft' && !whisper ? amp * 0.16 : 0, tv - 0.008, 0.007);
          set(K.Air, 0, tv - 0.008, 0.006);
          const o = tv + d * 0.62;
          set(K.HissF, (c === 't' || c === 'd' ? 3900 : c === 'p' || c === 'b' ? 1300 : 2300) * Math.sqrt(p.tract), tv, 0.004);
          set(K.Hiss, amp * (kind === 'hard' ? 0.16 : 0.07), o, 0.0025);
          set(K.Hiss, 0, o + 0.012, 0.008);
          if (kind === 'hard') set(K.Air, amp * 0.22, o + 0.004, 0.008);
          lips(tv + d * 0.3, c === 'p' || c === 'b' ? 0 : 0.14);
        } else {
          const f0 = kind === 'hiss' ? 5600 : kind === 'hush' ? 3000 : 6400;
          set(K.Buzz, c === 'z' || c === 'v' || c === 'j' ? amp * 0.2 : 0, tv - 0.008, 0.01);
          set(K.Air, 0, tv - 0.008, 0.01);
          set(K.HissF, f0 * Math.pow(p.tract, 0.6), tv - 0.02, 0.006);
          set(K.Hiss, amp * (kind === 'hiss' ? 0.13 : kind === 'hush' ? 0.15 : 0.045), tv, 0.016);
          set(K.Hiss, 0, tv + d - 0.012, 0.012);
          lips(tv + d * 0.4, 0.14, kind === 'hush' ? -0.5 : 0.4);
        }
        tv += d;
      }
      // ---- the vowel
      const pull = B ? 0.12 : 0.24 + 0.34 * hold((0.5 - k) * 2, 0, 1),
        v1 = toMiddle(V[x.v[0]] || V.U, pull),
        v2 = x.v[1] ? toMiddle(V[x.v[1]], pull + 0.15) : null,
        te = t + L,
        wide = (v: [number, number, number]) => hold((v[1] - 1500) / 900, -1, 1);
      const quick = tv - t < 0.01 ? 0.03 : 0.024;
      at(v1, tv - 0.012, quick);
      if (v2) at(v2, tv + (te - tv) * 0.42, Math.min(0.07, L * 0.28));
      set(K.F0, f, tv - 0.03, j ? 0.03 : 0.004);
      if (Math.abs(f2 - f) > 1) set(K.F0, f2, tv + (te - tv) * (last ? 0.34 : 0.5), last ? Math.min(0.11, L * 0.3) : 0.05);
      const sung = last && habit === 'swallow' && !up && N > 2 ? 0.3 : 1;
      set(K.Buzz, whisper ? 0 : amp * sung, tv, m.tilt! < -0.2 ? 0.008 : 0.017);
      set(K.Air, whisper ? amp * 1.5 : amp * (breath * 0.5 + (sung < 1 ? 0.1 : 0)), tv, 0.02);
      const open = (v1[0] / 760) * (0.5 + 0.55 * Math.min(1, k)) * (m.v! > 1.2 ? 1.2 : 1);
      lips(tv + 0.025, open, wide(v1));
      if (v2) lips(tv + (te - tv) * 0.75, open * (v2[0] / v1[0]), wide(v2));
      if (k > 0.55) beats.push(tv);
      if (x.w) words.push([tv, ...x.w]);
      // ---- how it closes
      const c = x.off[0] ? x.off[x.off.length - 1] : '',
        kind = c ? KIND[c] : undefined,
        tail = kind ? Math.min(L * 0.36, last ? 0.11 : 0.07) : 0;
      if (kind === 'hum' || kind === 'glide') {
        at(kind === 'hum' ? CON.hum.to! : GLIDE[c], te - tail, 0.022);
        set(K.Buzz, whisper ? 0 : amp * sung * (kind === 'hum' ? 0.4 : 0.6), te - tail, 0.02);
        lips(te - tail * 0.5, c === 'm' ? 0 : 0.18);
      } else if (kind === 'hiss' || kind === 'hush' || kind === 'air') {
        set(K.Buzz, 0, te - tail, 0.014);
        set(K.Air, 0, te - tail, 0.014);
        set(K.HissF, (kind === 'hiss' ? 5600 : kind === 'hush' ? 3000 : 6400) * Math.pow(p.tract, 0.6), te - tail - 0.02, 0.006);
        set(K.Hiss, amp * (kind === 'air' ? 0.035 : 0.1), te - tail, 0.016);
        set(K.Hiss, 0, te - 0.014, 0.016);
        lips(te - tail * 0.5, 0.14, 0.3);
      } else if (kind && !last) set(K.Buzz, amp * 0.05, te - tail * 0.6, 0.008);
      if (last) {
        const slow = e === '—' ? 0.006 : e === '…' ? 0.09 : 0.032;
        set(K.Buzz, 0, te - (kind ? 0.01 : 0.02), slow);
        set(K.Air, 0, te + slow, slow * 1.4);
        lips(te + 0.03, 0.04);
        lips(te + 0.12, 0);
      } else if (!kind) set(K.Buzz, whisper ? 0 : amp * 0.55, te - 0.03, 0.02);
      t = te;
      done++;
      // ---- she laughs in the middle of it
      if (laugh && !last && !laughed && done > n * 0.34 && x.k > 0.5 && i === (ph.length > 1 && ph[0].s.length < 5 ? 1 : 0)) {
        laughed = true;
        for (let h = 0; h < 3; h++) {
          const q0 = t + 0.02 + h * 0.11;
          at(REST, q0, 0.012);
          set(K.F0, base * st(5.5 - h * 1.7), q0, 0.004);
          set(K.Buzz, 0, q0 - 0.008, 0.008);
          set(K.Air, amp0 * 0.26, q0, 0.008);
          set(K.Buzz, amp0 * (0.5 - 0.11 * h), q0 + 0.032, 0.008);
          set(K.Air, amp0 * 0.08, q0 + 0.05, 0.02);
          lips(q0 + 0.05, 0.6 - 0.1 * h, 0.6);
          lips(q0 + 0.1, 0.25, 0.6);
        }
        t += laughs;
      }
    });
    clauses.push([t0, t, e]);
    if (i < ph.length - 1) {
      const g = (GAP[e] ?? 0.3) * (m.pant ? 1.25 : 1) * (5 / Math.max(3.6, tempo)) * gq;
      if (!B && g > 0.16 && (m.pant || breath > 0.09))
        inhale(t + g * 0.3, g * 0.66, amp0 * (0.035 + 0.14 * Math.min(0.5, breath) + (m.pant ? 0.08 : 0)));
      t += g;
    }
  });
  if (!ph.length) t = 0;
  /* in the order of time, so that a line can be handed to the player a second at a time */
  const ix = Array.from({ length: a.length / 4 }, (_, i) => i).sort((x, y) => a[x * 4 + 2] - a[y * 4 + 2] || x - y),
    s: number[] = [];
  for (const i of ix) s.push(a[i * 4], a[i * 4 + 1], a[i * 4 + 2], a[i * 4 + 3]);
  return { a: s, m: mouth, end: t, print: p, mood: m, beats, words, clauses, dead: B };
}
/** how long somebody would take for this if nobody hurried them, in seconds */
export function takes(text: string, p: Print, how: How = {}) {
  return plan(text, 99, p, how).end + 0.25;
}
/** noises people make that are not talk: `A.body(who, what)` */
export type BodyNoise = 'sigh' | 'gasp' | 'laugh' | 'sob' | 'sneeze' | 'cough' | 'yawn' | 'hum' | 'swallow' | 'breathe' | 'effort' | 'yelp' | 'hey';
export function bodyPlan(what: BodyNoise, p: Print, how: How = {}): Plan {
  const m = joined(MOODS[how.e || '']),
    tilt = hold(p.tilt + m.tilt!, 0.85, 1.9),
    A = loud(p, tilt),
    a: number[] = [],
    mouth: number[] = [0, 0, 0],
    b = p.f;
  const set = (k: K, v: number, t: number, tc: number) => a.push(k, v, Math.max(0, t), tc),
    at = (f1: number, f2: number, f3: number, t: number, tc: number) => {
      set(K.F1, f1 * p.tract, t, tc);
      set(K.F2, f2 * p.tract, t, tc);
      set(K.F3, f3 * p.tract, t, tc);
    },
    lips = (t: number, o: number, w = 0) => mouth.push(t, o, w);
  let end = 0.6;
  const ha = (t: number, d: number, f: number, v: number, o = 0.6) => {
    at(690, 1500, 2650, t, 0.012);
    set(K.F0, f, t, 0.006);
    set(K.F0, f * 0.86, t + d * 0.5, d * 0.3);
    set(K.Air, A * v * 0.4, t, 0.01);
    set(K.Buzz, A * v, t + d * 0.28, 0.01);
    set(K.Air, A * v * 0.12, t + d * 0.4, 0.02);
    set(K.Buzz, 0, t + d * 0.72, 0.016);
    lips(t + d * 0.4, o, 0.6);
    lips(t + d * 0.95, o * 0.4, 0.6);
  };
  switch (what) {
    case 'sigh':
      at(600, 1700, 2700, 0, 0.01);
      set(K.Air, A * 0.1, 0, 0.12);
      set(K.Air, 0, 0.34, 0.03);
      set(K.F0, b * 1.12, 0.36, 0.01);
      set(K.F0, b * 0.74, 0.5, 0.3);
      at(720, 1350, 2600, 0.4, 0.05);
      at(480, 1450, 2600, 0.8, 0.2);
      set(K.Buzz, A * 0.22, 0.42, 0.05);
      set(K.Air, A * 0.3, 0.42, 0.06);
      set(K.Buzz, 0, 0.66, 0.14);
      set(K.Air, 0, 0.9, 0.16);
      (lips(0.2, 0.2), lips(0.5, 0.45), lips(1.1, 0.05));
      end = 1.5;
      break;
    case 'gasp':
      at(560, 1900, 2800, 0, 0.01);
      at(800, 1500, 2700, 0.08, 0.06);
      set(K.Air, A * 0.5, 0, 0.05);
      set(K.F0, b * 1.7, 0, 0.01);
      set(K.F0, b * 2.1, 0.05, 0.08);
      set(K.Buzz, A * 0.09, 0.06, 0.03);
      set(K.Buzz, 0, 0.2, 0.02);
      set(K.Air, 0, 0.27, 0.02);
      (lips(0.08, 0.75), lips(0.7, 0.4), lips(1, 0.1));
      end = 0.45;
      break;
    case 'laugh':
      for (let i = 0; i < 5; i++) ha(0.02 + i * 0.155 - i * i * 0.004, 0.14, b * st(6 - i * 1.5), 0.85 - i * 0.13, 0.75 - i * 0.07);
      set(K.Air, A * 0.14, 0.86, 0.05);
      set(K.Air, 0, 1.05, 0.03);
      end = 1.2;
      break;
    case 'sob':
      for (let i = 0; i < 3; i++) {
        set(K.Air, A * 0.22, i * 0.17, 0.02);
        set(K.Air, 0, i * 0.17 + 0.07, 0.012);
      }
      at(520, 1500, 2650, 0, 0.01);
      set(K.F0, b * 1.35, 0.5, 0.01);
      set(K.F0, b * 0.92, 0.62, 0.16);
      set(K.Buzz, A * 0.42, 0.52, 0.03);
      set(K.Air, A * 0.2, 0.52, 0.03);
      set(K.Buzz, 0, 0.86, 0.07);
      set(K.Air, 0, 0.95, 0.08);
      (lips(0.1, 0.2), lips(0.6, 0.35, -0.4), lips(1.1, 0.06));
      end = 1.3;
      break;
    case 'sneeze':
      at(700, 1500, 2650, 0, 0.01);
      set(K.Air, A * 0.3, 0, 0.08);
      set(K.F0, b * 1.3, 0.05, 0.05);
      set(K.F0, b * 1.7, 0.2, 0.08);
      set(K.Buzz, A * 0.16, 0.12, 0.05);
      set(K.Buzz, 0, 0.36, 0.01);
      set(K.Air, 0, 0.36, 0.01);
      set(K.HissF, 2900, 0.4, 0.004);
      set(K.Hiss, A * 0.75, 0.5, 0.004);
      set(K.Hiss, 0, 0.56, 0.03);
      at(390, 1300, 2500, 0.52, 0.02);
      set(K.F0, b * 1.25, 0.5, 0.004);
      set(K.F0, b * 0.9, 0.56, 0.06);
      set(K.Buzz, A * 0.8, 0.55, 0.01);
      set(K.Buzz, 0, 0.68, 0.03);
      (lips(0.2, 0.7), lips(0.42, 0.75), lips(0.5, 0.05), lips(0.6, 0.4, -0.7), lips(0.8, 0));
      end = 0.95;
      break;
    case 'cough':
      for (const [q, v] of [[0.02, 1], [0.3, 0.75]] as const) {
        at(620, 1450, 2600, q, 0.004);
        set(K.HissF, 1500, q, 0.003);
        set(K.Hiss, A * 0.4 * v, q, 0.002);
        set(K.Hiss, 0, q + 0.02, 0.02);
        set(K.Air, A * 0.9 * v, q, 0.003);
        set(K.Air, 0, q + 0.07, 0.035);
        set(K.F0, b * 0.9, q, 0.002);
        set(K.F0, b * 0.62, q + 0.03, 0.04);
        set(K.Buzz, A * 0.5 * v, q + 0.015, 0.006);
        set(K.Buzz, 0, q + 0.09, 0.025);
        lips(q + 0.03, 0.6), lips(q + 0.2, 0.12);
      } // prettier-ignore
      end = 0.65;
      break;
    case 'yawn':
      at(480, 1700, 2700, 0, 0.02);
      at(860, 1250, 2500, 0.3, 0.3);
      set(K.Air, A * 0.2, 0, 0.3);
      set(K.Air, A * 0.05, 1, 0.08);
      set(K.F0, b * 1.25, 1, 0.02);
      set(K.F0, b * 0.72, 1.25, 0.35);
      set(K.Buzz, A * 0.3, 1.02, 0.09);
      at(420, 1100, 2400, 1.6, 0.25);
      set(K.Buzz, 0, 1.75, 0.16);
      set(K.Air, 0, 1.9, 0.16);
      (lips(0.5, 0.7), lips(1.1, 1), lips(1.9, 0.4), lips(2.3, 0.02));
      end = 2.4;
      break;
    case 'hum':
      at(270, 1200, 2300, 0, 0.01);
      set(K.F0, b * 1.12, 0, 0.004);
      set(K.F0, b * 0.95, 0.2, 0.08);
      set(K.Buzz, A * 0.36, 0.01, 0.03);
      set(K.Buzz, 0, 0.42, 0.06);
      end = 0.6;
      break;
    case 'swallow':
      at(330, 900, 2300, 0, 0.005);
      set(K.HissF, 700, 0, 0.002);
      set(K.Hiss, A * 0.12, 0.02, 0.003);
      set(K.Hiss, 0, 0.03, 0.01);
      set(K.F0, b * 0.8, 0.1, 0.01);
      set(K.F0, b * 0.6, 0.14, 0.05);
      set(K.Buzz, A * 0.1, 0.12, 0.01);
      set(K.Buzz, 0, 0.17, 0.02);
      set(K.HissF, 1300, 0.2, 0.002);
      set(K.Hiss, A * 0.09, 0.24, 0.002);
      set(K.Hiss, 0, 0.25, 0.008);
      end = 0.4;
      break;
    case 'breathe':
      at(560, 1700, 2700, 0, 0.01);
      set(K.Air, A * 0.16, 0, 0.12);
      set(K.Air, 0, 0.42, 0.05);
      at(480, 1300, 2500, 0.55, 0.05);
      set(K.Air, A * 0.12, 0.62, 0.08);
      set(K.Air, 0, 0.98, 0.14);
      (lips(0.2, 0.3), lips(0.55, 0.15), lips(0.8, 0.28), lips(1.3, 0.05));
      end = 1.4;
      break;
    case 'effort':
      at(430, 1350, 2500, 0, 0.01);
      set(K.F0, b * 1.25, 0, 0.004);
      set(K.F0, b * 1.05, 0.1, 0.1);
      set(K.Buzz, A * 0.55, 0.01, 0.02);
      set(K.Buzz, 0, 0.24, 0.03);
      at(620, 1500, 2600, 0.24, 0.02);
      set(K.Air, A * 0.36, 0.25, 0.012);
      set(K.Air, 0, 0.36, 0.06);
      (lips(0.05, 0.12, 0.7), lips(0.3, 0.45), lips(0.6, 0.05));
      end = 0.6;
      break;
    case 'yelp':
      at(620, 1900, 2800, 0, 0.004);
      at(820, 1500, 2700, 0.06, 0.03);
      set(K.F0, b * 1.7, 0, 0.004);
      set(K.F0, b * 2.4, 0.03, 0.03);
      set(K.F0, b * 1.5, 0.14, 0.05);
      set(K.Buzz, A * 1.15, 0.005, 0.008);
      set(K.Buzz, 0, 0.24, 0.03);
      (lips(0.05, 0.95), lips(0.3, 0.4), lips(0.6, 0.1));
      end = 0.42;
      break;
    case 'hey':
      at(560, 1950, 2750, 0, 0.004);
      set(K.Air, A * 0.4, 0, 0.012);
      set(K.F0, b * 1.7, 0.03, 0.01);
      set(K.Buzz, A * 1.2, 0.05, 0.012);
      set(K.Air, A * 0.1, 0.07, 0.02);
      at(360, 2400, 3000, 0.22, 0.06);
      set(K.F0, b * 1.25, 0.2, 0.07);
      set(K.Buzz, 0, 0.38, 0.04);
      set(K.Air, 0, 0.42, 0.04);
      (lips(0.1, 0.8, 0.3), lips(0.35, 0.4, 0.8), lips(0.55, 0.05));
      end = 0.6;
      break;
  }
  const ix = Array.from({ length: a.length / 4 }, (_, i) => i).sort((x, y) => a[x * 4 + 2] - a[y * 4 + 2] || x - y),
    s: number[] = [];
  for (const i of ix) s.push(a[i * 4], a[i * 4 + 1], a[i * 4 + 2], a[i * 4 + 3]);
  return { a: s, m: mouth, end, print: p, mood: m, beats: [], words: [], clauses: [] };
}
/** how open a mouth is at a moment of a plan, and how wide */
export function mouthAt(p: Plan, t: number): [open: number, wide: number] {
  const m = p.m;
  if (t <= 0 || t > p.end + 0.2 || m.length < 6) return [0, 0];
  let i = 0;
  while (i + 3 < m.length && m[i + 3] <= t) i += 3;
  if (i + 3 >= m.length) return [m[i + 1], m[i + 2]];
  const u = hold((t - m[i]) / Math.max(0.001, m[i + 3] - m[i]), 0, 1),
    s = u * u * (3 - 2 * u);
  return [mix(m[i + 1], m[i + 4], s), mix(m[i + 2], m[i + 5], s)];
}

// ---- the mouthpiece
const waves = new WeakMap<BaseAudioContext, Map<string, PeriodicWave>>();
/** One line being spoken. Fifteen nodes, whatever it says; the changes are handed over a second ahead, so a long line costs nothing in one go */
export class Murmur {
  /** nothing more to play */ over = false;
  private i = 0;
  private src: AudioScheduledSourceNode[] = [];
  private par: AudioParam[];
  private g: GainNode;
  constructor(
    private S: Syn,
    out: Node_,
    readonly p: Plan,
    readonly t0: number,
    v = 1,
    /** where in the line to start, in seconds: after a pause it goes on where it was */ readonly from = 0,
  ) {
    const c = S.c!,
      q = p.print,
      tilt = hold(q.tilt + p.mood.tilt!, 0.85, 1.9),
      sub = q.rough > 0.09,
      key = `${tilt.toFixed(2)}|${sub ? q.rough.toFixed(2) : 0}|${Math.round(q.f / 25)}`;
    let m = waves.get(c);
    if (!m) waves.set(c, (m = new Map()));
    let w = m.get(key);
    if (!w) {
      /* gravel is every other beat of the voice being a little different: with half the pitch as the lowest note, the notes in between are the gravel */
      const n = Math.min(sub ? 120 : 60, Math.ceil(8500 / q.f) * (sub ? 2 : 1)),
        re = new Float32Array(n + 1),
        im = new Float32Array(n + 1);
      for (let i = 1; i <= n; i++) {
        if (!sub) im[i] = wave(i, tilt);
        else if (i % 2 === 0) im[i] = wave(i / 2, tilt);
        else re[i] = wave(Math.max(1, i / 2), tilt) * 0.55 * q.rough * (i % 4 === 1 ? 1 : -0.8);
      }
      m.set(key, (w = c.createPeriodicWave(re, im, { disableNormalization: true })));
    }
    const o = c.createOscillator();
    o.setPeriodicWave(w);
    this.g = S.gain(out, v);
    /* the four resonances of a mouth, one behind the other, as they are in a head */
    const F: BiquadFilterNode[] = [];
    let to: Node_ = this.g;
    if (q.nasal > 0.12) to = S.filt(to, 'peaking', 950 * q.tract, 1.1, -q.nasal * 26);
    for (let i = 3; i >= 0; i--) {
      const b = S.filt(to, 'peaking', [500, 1500, 2600, 3750][i] * q.tract, Q[i], UP[i] * (i ? 1 : 1 - 0.4 * q.nasal));
      try {
        b.frequency.automationRate = 'k-rate';
      } catch {
        /* finer than it need be, then */
      }
      F[i] = to = b;
    }
    const buzz = S.gain(F[0], 0),
      air = S.gain(F[0], 0),
      /* breath goes through the mouth, a hiss is made in front of it */
      hiss = S.gain(this.g, 0),
      hf = S.filt(hiss, 'bandpass', 5000, 0.9),
      n = c.createBufferSource();
    n.buffer = S.nb.pink;
    n.loop = true;
    n.connect(air);
    n.connect(hf);
    o.connect(buzz);
    this.src.push(o, n);
    /* nobody holds a note perfectly still. The borrowed voice does */
    const shake = Math.max(q.tremor || 0, p.mood.tremor!);
    if (!p.dead) {
      const j = c.createBufferSource();
      j.buffer = S.nb.brown;
      j.loop = true;
      j.playbackRate.value = 0.5;
      j.connect(S.gain(o.detune, 55 + 130 * q.rough));
      this.src.push(j);
    }
    if (shake > 0.05 && !p.dead) {
      const l = c.createOscillator();
      l.frequency.value = q.tremor ? 5.6 : 7;
      l.connect(S.gain(o.detune, 20 + 95 * shake));
      this.src.push(l);
    }
    this.sub = sub ? 0.5 : 1;
    F[3].frequency.value = 3750 * q.tract;
    this.par = [o.frequency, buzz.gain, air.gain, F[0].frequency, F[1].frequency, F[2].frequency, F[3].frequency, hiss.gain, hf.frequency];
    o.frequency.value = q.f * this.sub;
    for (const x of this.src) 'buffer' in x ? (x as AudioBufferSourceNode).start(t0, Math.abs(Math.sin(t0 * 7.3 + q.f)) * 2) : x.start(t0);
    /* everything that was set before the place we start from is where it is now */
    if (from > 0) {
      const a = p.a;
      for (; this.i < a.length && a[this.i + 2] < from; this.i += 4)
        if (a[this.i] !== K.Buzz && a[this.i] !== K.Air && a[this.i] !== K.Hiss)
          this.par[a[this.i]].value = a[this.i + 1] * (a[this.i] === K.F0 ? this.sub : 1);
    }
    for (const s of this.src) s.stop(t0 + p.end - from + 0.35);
    o.onended = () => this.done();
    this.tick(t0);
  }
  private sub = 1;
  /** hands over the next bit. Call it as often as you like */
  tick(now: number, ahead = 0.9) {
    if (this.over) return;
    const a = this.p.a,
      z = this.t0 - this.from;
    for (; this.i < a.length && z + a[this.i + 2] < now + ahead; this.i += 4) {
      const k = a[this.i],
        t = z + a[this.i + 2];
      this.par[k].setTargetAtTime(a[this.i + 1] * (k === K.F0 ? this.sub : 1), Math.max(t, now), a[this.i + 3]);
    }
  }
  /** how far it is, in seconds from the beginning of the line */
  pos(now: number) {
    return now - this.t0 + this.from;
  }
  /** breaks off, at once but without a click */
  stop(now: number, tc = 0.014) {
    if (this.over) return;
    this.over = true;
    this.g.gain.cancelScheduledValues(now);
    this.g.gain.setTargetAtTime(0, now, tc);
    for (const s of this.src)
      try {
        s.stop(now + tc * 9);
      } catch {
        /* it was already over */
      }
  }
  private done() {
    this.over = true;
    this.g.disconnect();
  }
}
