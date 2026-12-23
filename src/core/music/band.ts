// The band behind every song in Marrow. A song is written down as strings (see songs/); here is who plays them.
// Each part of a song is played once into an OfflineAudioContext, away from the game, and comes back as a recording. In the game it costs one source.
import type { Part, Song } from '../songs';
import { Desk } from './desk';
import { sing, type Sung, type Voice } from './singer';
import { FINE, LEVEL, NEIGHBORS } from './neighbors';
import { STYLES } from './styles';
import { bars, beside, dice, line, type Chord, type Note } from './theory';
/** seconds of air after the last bar, so that the reverb of one part can die away under the next */
export const TAIL = 1.7;
const LATHE = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 2.2) / 0.88);
export class Band extends Desk {
  /** seconds per beat, beats per bar */
  readonly spb: number;
  readonly beats: number;
  readonly bars: Chord[][];
  /** the length of the part without its upbeat and its tail, in seconds; the length of the upbeat */
  readonly len: number;
  readonly head: number;
  readonly out: GainNode;
  readonly wet: ConvolverNode;
  constructor(
    c: BaseAudioContext,
    readonly S: Song,
    readonly P: Part,
    seed = 1,
    /** for measuring: let only this one through */
    readonly solo?: string,
  ) {
    super(c, seed * 131 + P.ch.length);
    this.beats = S.beats;
    this.spb = 60 / S.bpm;
    this.bars = bars(P.ch);
    this.len = this.bars.length * S.beats * this.spb;
    this.head = (P.up ?? 0) * this.spb;
    // the lathe: whatever is too loud is rounded off, as it is on a record
    const lathe = c.createWaveShaper();
    lathe.curve = LATHE;
    lathe.connect(c.destination);
    this.out = this.gain(0.4, lathe);
    // one plate for everybody
    const ir = c.createBuffer(1, Math.round(this.sr * 1.4), this.sr),
      d = ir.getChannelData(0),
      r = dice(5);
    for (let i = 0, l = 0; i < d.length; i++) d[i] = (l += (r() * 2 - 1 - l) * 0.5) * Math.exp((-i / d.length) * 6);
    this.wet = c.createConvolver();
    this.wet.buffer = ir;
    this.wet.connect(this.out);
  }
  /** a place for one player at the desk: how loud, how much of the plate */
  bus(name: string, v: number, wet = 0) {
    const g = this.gain(!this.solo || this.solo === name ? v : 0, this.out);
    if (wet) g.connect(this.gain(wet, this.wet));
    return g;
  }
  // ---- time and notes
  /** the moment a beat falls, in seconds; the second half of a swung beat comes late */
  T(b: number) {
    const w = Math.floor(b + 1e-6),
      f = b - w,
      sw = this.S.sw ?? 0.5;
    return this.head + (w + (f <= 0.5 ? f * 2 * sw : sw + (f - 0.5) * 2 * (1 - sw))) * this.spb;
  }
  sec = (n: Note) => this.T(n.t + n.d) - this.T(n.t);
  /** every chord of the part: chord, beat it starts on, its beats, bar number, which one in the bar */
  *each(): Generator<[Chord, number, number, number, number]> {
    for (const [i, cs] of this.bars.entries())
      for (const [j, ch] of cs.entries()) if (ch.q.length) yield [ch, i * this.beats + (j * this.beats) / cs.length, this.beats / cs.length, i, j];
  }
  at(beat: number) {
    beat = Math.max(0, beat);
    const i = Math.min(this.bars.length - 1, Math.floor(beat / this.beats + 1e-6)),
      cs = this.bars[i];
    return cs[Math.min(cs.length - 1, Math.floor(((beat / this.beats) % 1) * cs.length + 1e-6))];
  }
  /** a tune of this part; the upbeat lies before zero */
  tune(s?: string): Note[] {
    const u = this.P.up ?? 0;
    return s ? line(s).map((n) => ({ ...n, t: n.t - u })) : [];
  }
  /** the second voice of a tune */
  under = (n: Note, dir: 1 | -1 = -1): Note => ({ ...n, m: beside(this.at(n.t), n.m, dir) });
  /** the singers. `V.vox` is the tune, `V.ph` the sounds of the words, one group a note */
  *choir(to: AudioNode, v: number, who: (Voice & { oct?: number; part?: 1 | -1; k?: number })[]): Generator<void> {
    const { vox, ph } = this.P;
    if (!vox || !ph) return;
    const L = this.tune(vox),
      w = ph.split(/\s+/).filter((x) => x && x !== '/');
    if (w.length !== L.length) throw new Error(`${this.S.title}: ${L.length} notes, ${w.length} syllables`);
    for (const [q, o] of who.entries()) {
      const notes: Sung[] = L.map((n, i) => ({
        t: this.T(n.t),
        d: this.sec(n) - (L[i + 1] && L[i + 1].t - n.t - n.d < 0.01 ? 0 : 0.06),
        m: (o.part ? beside(this.at(n.t), n.m, o.part) : n.m) + (o.oct ?? 0) * 12,
        ph: w[i],
        v: Math.abs(n.t % this.beats) < 0.01 ? 1.08 : 0.96,
      }));
      yield* sing(this.c, to, notes, v * (o.k ?? 1), { seed: 11 + q * 17, ...o });
    }
  }
}
const pause = () => new Promise((r) => setTimeout(r, 10));
/** where rendering a recording stands: tests print it */
export const work = { parts: 0, build: 0, slice: 0, render: 0, audio: 0, log: [] as number[] };
/** Hz. A record needs this much; what a neighbor plays on the other side of the street needs less (FINE in neighbors.ts) */
const RATE = 22050,
  STREET = 16000;
/** play one part of a song into a recording. The notes are written a few bars at a time, so that no frame of the game waits for them */
export interface Pressing {
  /** missing if it could not be played: then it is as long as it should be, and silent */
  b?: AudioBuffer;
  /** seconds of upbeat before bar one, and from bar one to the end of the last bar */
  head: number;
  len: number;
}
export async function press(S: Song, name: string, by?: string, solo?: string): Promise<Pressing> {
  const P = S.parts[name];
  if (!P) throw new Error(`${S.title} has no part ${name}`);
  const n = P.ch.split('|').length,
    len = (n * S.beats * 60) / S.bpm,
    head = ((P.up ?? 0) * 60) / S.bpm,
    make = (sr: number) => new OfflineAudioContext(1, Math.ceil((head + len + TAIL) * sr), sr);
  const who = by && !STYLES[by] ? (console.warn(`[music] nobody plays "${by}"`), S.style) : (by ?? S.style);
  let c: OfflineAudioContext;
  try {
    c = make((by && FINE[who]) || (who in NEIGHBORS ? STREET : RATE));
  } catch {
    /* an old browser that wants full quality only */
    c = make(44100);
  }
  let t = performance.now();
  const tick = () => {
    const d = performance.now() - t;
    work.build += d;
    work.slice = Math.max(work.slice, d);
    work.log.push(d);
  };
  const rest = async (least: number) => {
    if (performance.now() - t < least) return;
    tick();
    await pause();
    t = performance.now();
  };
  await rest(0.5);
  const B = new Band(c, S, P, name.charCodeAt(0) + n, solo);
  if (by) B.out.gain.value *= LEVEL[who] ?? 1;
  await rest(0.5);
  for (const _ of STYLES[who](B)) await rest(2.5);
  tick();
  t = performance.now();
  const b = await c.startRendering();
  work.render += performance.now() - t;
  work.audio += len;
  work.parts++;
  return { b, head, len };
}
