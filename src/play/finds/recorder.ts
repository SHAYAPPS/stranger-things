// What is on a cassette that has no song on it: people, effects and small sounds of one's own on one line of time, through a cheap microphone. It keeps time by
// the clock of the sound itself, so it plays in the shoebox, where the game stands still, as well as out of a truck.
import { A } from '../../core/audio';
import { settings } from '../../core/engine';
import { bodyPlan, Murmur, plan, printFor, takes, type BodyNoise, type How } from '../../core/sound/voice';
import type { Syn } from '../../core/sound/syn';
import { VOICE } from '../../actors/cast';
import type { Find } from './finds';
export interface Step {
  /** somebody says something, or makes a noise */
  who?: string;
  say?: string;
  body?: BodyNoise;
  how?: How;
  /** how much higher or lower than now: 1.15 is the same girl two years ago */
  up?: number;
  /** an effect or a loop (docs/handbook/sound.md), a song (docs/handbook/music.md), or a sound of one's own */
  fx?: string;
  loop?: string;
  song?: string;
  by?: string;
  form?: string;
  medium?: string;
  /** seconds of the song that are over already when it comes in */
  into?: number;
  f?: (out: AudioNode, t: number) => void;
  v?: number;
  r?: number;
  /** how long it goes on: loops and songs */
  len?: number;
  /** seconds until the next step. Speech: until it is over. Everything else: at once */
  t?: number;
  /** what stands on the inlay meanwhile: (a ratchet) */
  note?: string;
}
/** the steps one after the other; a number is a silence, in seconds */
export type Tape = (Step | number)[];
interface Laid {
  cues: { t: number; s: Step; d: number }[];
  words: { t: number; d?: number; line: string }[];
  len: number;
}
const printOf = (s: Step) => printFor(s.who, (VOICE[s.who!]?.p ?? 1) * (s.up ?? 1));
function lay(l: Tape): Laid {
  const cues: Laid['cues'] = [],
    words: Laid['words'] = [];
  let t = 0.6;
  for (const s of l) {
    if (typeof s === 'number') {
      t += s;
      continue;
    }
    const d = s.say ? takes(s.say, printOf(s), s.how) : (s.len ?? 0);
    cues.push({ t, s, d });
    if (s.say) words.push({ t, d, line: `${VOICE[s.who!]?.n ?? s.who![0].toUpperCase() + s.who!.slice(1)}: ${s.say.replace(/\*/g, '')}` });
    else if (s.note) words.push({ t, line: `(${s.note})` });
    t += s.t ?? (s.say ? d + 0.12 : 0);
  }
  return { cues, words, len: t + 0.5 };
}
/** effects and loops come out of here instead of the world, for as long as `f` runs */
function through(out: AudioNode, f: () => void) {
  const b = A.bus as Record<string, AudioNode>,
    was = b.sfx;
  b.sfx = out;
  try {
    f();
  } finally {
    b.sfx = was;
  }
}
function roll(l: Laid, hiss: number) {
  const c = A.c;
  if (!c) return null;
  const bus = A.bus as Record<string, AudioNode>,
    out = c.createGain(),
    lo = c.createBiquadFilter(),
    hi = c.createBiquadFilter(),
    mouths = c.createGain(),
    t0 = c.currentTime + 0.3,
    going: { stop(fade?: number): void }[] = [],
    voices: Murmur[] = [];
  lo.type = 'lowpass';
  lo.frequency.value = 6800;
  hi.type = 'highpass';
  hi.frequency.value = 120;
  /* while a menu is open only the buttons and the music can be heard */
  out
    .connect(lo)
    .connect(hi)
    .connect(bus.ui ?? bus.music);
  mouths.gain.value = 1.6 * settings.voice;
  mouths.connect(out);
  const noise = [
    A.nz(out, t0 - 0.2, l.len + 0.5, 0.006 * hiss, { f: 5200, q: 0.4, a: 0.15, hold: true }),
    A.nz(out, t0 - 0.2, l.len + 0.5, 0.004 * hiss, { f: 240, q: 0.5, a: 0.15, hold: true, k: 'pink' }),
  ];
  let i = 0,
    over = false;
  const run = (s: Step, late: number, d: number) => {
    const T = c.currentTime + 0.012;
    if (s.say || s.body) {
      const p = printOf(s);
      voices.push(new Murmur(A as unknown as Syn, mouths, s.say ? plan(s.say, d + 0.25, p, s.how) : bodyPlan(s.body!, p, s.how), T, s.v ?? 1));
    }
    if (s.fx) through(out, () => A.sfx(s.fx!, { v: s.v ?? 0.6, bus: 'sfx', ...(s.r ? { r: s.r } : 0) }));
    if (s.f) through(out, () => s.f!(out, T));
    if (s.loop) through(out, () => going.push(ending(A.loop(s.loop!, { v: s.v ?? 0.5, bus: 'sfx' }), T + d - late)));
    if (s.song) {
      const o = { v: s.v ?? 0.8, medium: (s.medium ?? 'tape') as any, again: false, by: s.by, form: s.form };
      going.push(ending(A.song(s.song, s.into === undefined ? o : { ...o, sync: A.now() - s.into }), T + d - late));
    }
  };
  /** something that goes on until a certain moment */
  const ends: { l: { stop(fade?: number): void }; t: number }[] = [];
  const ending = <T extends { stop(fade?: number): void }>(x: T, t: number) => (ends.push({ l: x, t }), x);
  const stop = (fade = 0.2) => {
    if (over) return;
    over = true;
    const t = c.currentTime;
    out.gain.setTargetAtTime(0, t, Math.max(0.01, fade / 3));
    for (const g of going) g.stop(fade);
    for (const m of voices) m.stop(t);
    for (const n of noise) n.stop(t + fade + 0.1);
    setTimeout(() => hi.disconnect(), 1000 * fade + 400);
  };
  const tick = () => {
    if (over) return;
    const now = c.currentTime,
      t = now - t0;
    for (; i < l.cues.length && l.cues[i].t <= t; i++) run(l.cues[i].s, t - l.cues[i].t, l.cues[i].d);
    for (const m of voices) m.tick(now);
    for (const e of ends)
      if (e.t && now > e.t) {
        e.t = 0;
        e.l.stop(0.05);
      }
    if (t > l.len) return stop(0.1);
    requestAnimationFrame(tick);
  };
  tick();
  return { stop, pos: () => Math.max(0, c.currentTime - t0) };
}
/** `rec` for a find: `rec: recording(() => [{ who: 'june', say: 'One.' }, 0.8, { fx: 'noon', t: 4, note: 'the noon siren' }])` */
export function recording(make: () => Tape, o: { hiss?: number } = {}): NonNullable<Find['rec']> {
  let l: Laid | undefined;
  const laid = () => (l ??= lay(make()));
  return {
    get len() {
      return laid().len;
    },
    get words() {
      return laid().words;
    },
    play: () => roll(laid(), o.hiss ?? 1),
  };
}
