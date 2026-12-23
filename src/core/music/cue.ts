// How the score is played: a cue is a few bars of chords and tune (cues.ts) and a function that says who plays what in one bar.
// The stage writes one bar at a time, a little differently each time round, and hangs the notes on the clock two and a half seconds ahead:
// a level can be built meanwhile without a hole in the music. When the plan changes, what hangs there after the change is taken down again.
import { hitTake, take, type Hit, type Inst } from './bank';
import { bars, dice, line, type Chord, type Note } from './theory';
/** a player's chair: how loud, where between left (-1) and right (1), how much of the hall */
export type Seat = [number, number?, number?];
export interface Bar {
  /** which bar of its section this is, how many the section has, which bar of the whole visit */
  n: number;
  of: number;
  all: number;
  /** the section ('A'; 'Z' is the ending), the how-manieth time it comes round in this visit (1, 2, ..), and which visit it is (0, 1, ..) */
  sec: string;
  turn: number;
  visit: number;
  /** its chords, the first of them, and the first chord of the bar after it */
  ch: Chord[];
  c: Chord;
  next: Chord;
  /** the tune: notes that begin in this bar, counted in beats from the bar line */
  tune: Note[];
  beats: number;
  /** seconds per beat */
  spb: number;
  /** how dangerous it is, 0..1 */
  heat: number;
  /** a number between 0 and 1; the same every time the game is played */
  r: () => number;
  /** (who, beat, note, beats long, how strong, layer) */
  play: (who: Inst, q: number, m: number, d: number, v?: number, layer?: number) => void;
  hit: (what: Hit, q: number, v?: number, rate?: number, layer?: number) => void;
}
export interface Cue {
  bpm: number;
  beats: number;
  /** the key: hits and endings fit themselves to it */
  key: string;
  /** the order of the sections: 'A A2 B A C'. 'A2' has the notes of A unless it has its own */
  form: string;
  ch: Record<string, string>;
  tune?: Record<string, string>;
  /** who plays; numbers left out are the usual ones */
  seats: Partial<Record<Inst | 'hits', Seat>>;
  bar: (b: Bar) => void;
  /** a visit: it plays its form once, ends, and stays away for between so many and so many seconds. Without it the cue goes round and round */
  rest?: [number, number];
  /** played once and never again */
  once?: boolean;
  /** layers 1, 2, 3 ..: from which heat, full at which heat, how loud. From high to low: it goes away when it gets hot */
  layers?: [number, number, number][];
  /** the level of the whole cue, found by measuring */
  v?: number;
  /** how strongly each section is played: { A: 0.8, C: 1.2 }. A cue without hills is wallpaper */
  arc?: Record<string, number>;
  /** how much the tape wobbles (1), how late the second half of a beat is (0.5 is straight) */
  wobble?: number;
  swing?: number;
  /** a lid on the whole cue, in hertz */
  lid?: number;
  /** the tempo of a bar, for cues that run down like a clock */
  slow?: (b: Bar) => number;
  /** trembling chairs: how often a second, how deep */
  tremble?: Partial<Record<Inst, [number, number]>>;
}
/** where everybody sits when a cue does not say otherwise */
const CHAIR: Record<Inst | 'hits', [number, number, number]> = {
  felt: [1, -0.22, 0.24],
  kantele: [0.62, 0.3, 0.4],
  glass: [0.6, 0.36, 0.6],
  celesta: [0.62, 0.34, 0.5],
  bell: [0.6, -0.05, 0.7],
  reed: [0.5, -0.4, 0.3],
  choir: [0.5, 0, 0.7],
  oo: [0.55, 0, 0.7],
  strings: [0.6, 0, 0.45],
  pedal: [0.7, 0, 0.12],
  pad: [0.5, 0, 0.3],
  bass: [0.8, 0, 0.08],
  guitar: [0.8, -0.3, 0.3],
  pizz: [0.9, 0.12, 0.35],
  whistle: [0.5, 0.25, 0.5],
  tines: [0.8, -0.15, 0.3],
  glock: [0.4, 0.4, 0.5],
  recorder: [0.5, 0.3, 0.4],
  horn: [0.6, -0.3, 0.6],
  accordion: [0.6, 0.2, 0.3],
  organ: [0.5, 0, 0.6],
  hits: [0.5, 0.05, 0.25],
};
/** these sit in a half circle: the notes of a chord are spread from left to right */
const WIDE: Partial<Record<Inst, number>> = { strings: 0.75, choir: 0.7, oo: 0.7, pad: 0.6, organ: 0.45, pedal: 0.3 };
interface Ev {
  t: number;
  who?: Inst;
  hit?: Hit;
  m: number;
  d: number;
  v: number;
  l: number;
  /** a hand on the string: seconds until it is quiet, if not the usual ones */
  rel?: number;
}
interface Step {
  sec: string;
  turn: number;
  n: number;
  of: number;
  ch: Chord[];
  tune: Note[];
  v: number;
}
const clamp = (x: number) => Math.min(1, Math.max(0, x)),
  smooth = (a: number, b: number, x: number) => {
    const k = clamp((x - a) / (b - a));
    return k * k * (3 - 2 * k);
  };
const steps = (q: Cue, form: string) => {
  const seen: Record<string, number> = {},
    o: Step[] = [];
  for (const tok of form ? form.split(' ') : []) {
    const sec = tok.replace(/\d+$/, ''),
      cs = bars(q.ch[tok] ?? q.ch[sec] ?? ''),
      s = q.tune?.[tok] ?? q.tune?.[sec],
      tune = s ? line(s) : [],
      v = q.arc?.[tok] ?? q.arc?.[sec] ?? 1;
    seen[sec] = (seen[sec] ?? 0) + 1;
    cs.forEach((ch, n) =>
      o.push({
        sec,
        turn: seen[sec],
        n,
        of: cs.length,
        ch,
        v,
        tune: tune.filter((x) => Math.floor(x.t / q.beats + 1e-6) === n).map((x) => ({ ...x, t: x.t - n * q.beats })),
      }),
    );
  }
  return o;
};
export interface StageOptions {
  /** the clock time of the first bar line */
  at: number;
  seed?: number;
  /** skip so many bars */
  from?: number;
  once?: boolean;
  loop?: boolean;
  onEnd?: () => void;
}
/** One running cue. The score has at most two at a time: the one that plays and the one that dies away. */
export class Stage {
  /** 'play', then 'end' (the last bars), then 'rest' (quiet, but danger can still be heard) or 'over' */
  state: 'play' | 'end' | 'rest' | 'over' = 'play';
  /** the fader of the whole cue */
  readonly fader: GainNode | null = null;
  /** the clock time of the bar line that has not been written yet */
  at: number;
  heat = 0;
  visit = 0;
  /** bar lines that have been written: [clock time, seconds per beat] */
  private lines: [number, number][] = [];
  private q: Ev[] = [];
  private plan: Step[];
  private i = 0;
  private all = 0;
  private seats = new Map<string, GainNode>();
  private rooms: { dry: GainNode; wet: GainNode; now: number }[] = [];
  private turn: Partial<Record<Inst, number>> = {};
  private live: { stop(t?: number): void }[] = [];
  private back = 0;
  private r: () => number;
  private mix: AudioNode | null = null;
  private wet: AudioNode | null = null;
  constructor(
    private c: BaseAudioContext | null,
    dry: AudioNode | null,
    wet: AudioNode | null,
    readonly name: string,
    readonly cue: Cue,
    private o: StageOptions,
  ) {
    this.at = o.at;
    this.i = o.from ?? 0;
    this.plan = steps(cue, cue.form);
    this.r = dice(((o.seed ?? 1) * 7919 + name.charCodeAt(0) * 31 + name.length) % 99991);
    if (!c || !dry || !wet) return;
    const f = (this.fader = c.createGain()),
      w = c.createGain();
    f.gain.value = w.gain.value = 1;
    this.wetFader = w;
    f.connect(dry);
    w.connect(wet);
    this.wet = w;
    // the tape
    const d = c.createDelay(0.1),
      l = c.createOscillator(),
      lg = c.createGain();
    d.delayTime.value = 0.004;
    l.frequency.value = 0.55;
    lg.gain.value = 0.0009 * (cue.wobble ?? 1);
    d.delayTime.value = 0.004 + lg.gain.value;
    l.connect(lg);
    lg.connect(d.delayTime);
    l.start();
    this.live.push(l);
    if (cue.lid) {
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = cue.lid;
      d.connect(lp);
      lp.connect(f);
    } else d.connect(f);
    this.mix = d;
  }
  private wetFader: GainNode | null = null;
  private room(l: number) {
    let r = this.rooms[l];
    if (!r) {
      const c = this.c!,
        dry = c.createGain(),
        wet = c.createGain(),
        v = l ? this.layer(l) : 1;
      dry.gain.value = wet.gain.value = v;
      dry.connect(this.mix!);
      wet.connect(this.wet!);
      r = this.rooms[l] = { dry, wet, now: v };
    }
    return r;
  }
  private layer(l: number) {
    const L = this.cue.layers?.[l - 1];
    return L ? smooth(L[0], L[1], this.heat) * L[2] : 1;
  }
  private seat(who: Inst | 'hits', l: number, side: number) {
    const id = `${who}${l}${side}`;
    let s = this.seats.get(id);
    if (!s) {
      const c = this.c!,
        q = CHAIR[who],
        o = this.cue.seats[who] ?? [1],
        r = this.room(l),
        v = q[0] * o[0] * (this.cue.v ?? 1),
        p = c.createStereoPanner(),
        w = c.createGain();
      s = c.createGain();
      s.gain.value = v;
      p.pan.value = Math.max(-1, Math.min(1, (o[1] ?? q[1]) + side * (WIDE[who as Inst] ?? 0)));
      w.gain.value = o[2] ?? q[2];
      const tr = this.cue.tremble?.[who as Inst];
      if (tr) {
        const a = c.createGain(),
          f = c.createOscillator(),
          fg = c.createGain();
        a.gain.value = 1 - tr[1] / 2;
        f.frequency.value = tr[0];
        fg.gain.value = tr[1] / 2;
        f.connect(fg);
        fg.connect(a.gain);
        f.start();
        this.live.push(f);
        s.connect(a);
        a.connect(p);
      } else s.connect(p);
      p.connect(r.dry);
      p.connect(w);
      w.connect(r.wet);
      this.seats.set(id, s);
    }
    return s;
  }
  // ---- writing
  /** put a note on the clock directly: seconds, not beats */
  note(who: Inst, t: number, m: number, d: number, v = 1, l = 0, rel?: number) {
    this.q.push({ t, who, m, d, v, l, rel });
  }
  strike(hit: Hit, t: number, v = 1, rate = 1, l = 0) {
    this.q.push({ t, hit, m: rate, d: 9, v, l });
  }
  private write() {
    const q = this.cue,
      s = this.plan[this.i],
      t0 = this.at,
      sw = q.swing ?? 0.5,
      quiet = this.state === 'rest',
      r = this.r;
    let spb = 60 / q.bpm;
    const nx = this.plan[(this.i + 1) % this.plan.length],
      T = (x: number) => {
        const w = Math.floor(x + 1e-6),
          f = x - w;
        return t0 + (w + (f <= 0.5 ? f * 2 * sw : sw + (f - 0.5) * 2 * (1 - sw))) * spb;
      };
    const b: Bar = {
      n: s.n,
      of: s.of,
      all: this.all,
      sec: s.sec,
      turn: s.turn,
      visit: this.visit,
      ch: s.ch,
      c: s.ch[0],
      next: nx.ch[0],
      tune: s.tune,
      beats: q.beats,
      spb,
      heat: this.heat,
      r,
      play: (who, x, m, d, v = 1, l = 0) => {
        if (quiet && !l) return;
        /* twelve milliseconds and a decibel and a half: people */
        this.q.push({ t: T(x) + (r() - 0.5) * 0.024, who, m, d: d * spb, v: v * s.v * 10 ** ((r() - 0.5) * 0.15), l });
      },
      hit: (hit, x, v = 1, rate = 1, l = 0) => {
        if (quiet && !l) return;
        this.q.push({ t: T(x) + (r() - 0.5) * 0.008, hit, m: rate, d: 9, v: v * s.v * (0.88 + r() * 0.24), l });
      },
    };
    spb *= q.slow?.(b) ?? 1;
    b.spb = spb;
    q.bar(b);
    if (this.state === 'end' && this.i === this.plan.length - 1) this.chord = t0;
    this.lines.push([t0, spb]);
    if (this.lines.length > 12) this.lines.shift();
    this.at += q.beats * spb;
    this.all++;
    if (++this.i < this.plan.length) return;
    // ---- the form is over
    this.i = 0;
    if (this.state === 'end') {
      const rest = this.o.once || q.once ? undefined : q.rest;
      this.state = rest && !this.ending ? 'rest' : 'over';
      if (this.state === 'over') this.o.onEnd?.();
      if (rest) this.back = this.at + rest[0] + (rest[1] - rest[0]) * r();
      this.plan = steps(q, q.form);
      this.visit++;
      this.all = 0;
    } else if (this.state === 'play' && ((q.rest && !this.o.loop) || q.once || this.o.once)) this.close();
    else if (this.state === 'play') this.visit++;
  }
  /** go on with the last bars; true if the cue has any */
  private close() {
    const z = !!this.cue.ch.Z;
    this.state = z ? 'end' : 'over';
    this.i = 0;
    if (z) this.plan = steps(this.cue, 'Z');
    else this.o.onEnd?.();
    return z;
  }
  private ending = false;
  /** the clock time of the last chord, once it has been written */
  private chord = 0;
  /** play the ending from the next bar line and be gone. Seconds until its last chord is struck */
  finish(now: number) {
    if (this.state === 'rest') this.state = 'over';
    if (this.state === 'over') return Math.max(0, this.chord - now);
    this.ending = true;
    if (this.state === 'play') {
      const t = this.line(now);
      this.cut(t);
      this.at = t;
      if (!this.close()) return 0;
    }
    return Math.max(0, this.at - now) + (this.plan.length - 1 - this.i) * this.cue.beats * (60 / this.cue.bpm);
  }
  /** the next bar line, or the next beat, at least a twentieth of a second from now */
  line(now: number, what: 'bar' | 'beat' = 'bar', least = 0.05) {
    const t = now + least;
    if (what === 'bar') {
      for (const [l] of this.lines) if (l >= t) return l;
      return Math.max(this.at, t);
    }
    let q: [number, number] | undefined;
    for (const l of this.lines) if (l[0] <= t) q = l;
    if (!q) return this.lines[0]?.[0] ?? Math.max(t, this.at);
    return q[0] + Math.ceil((t - q[0]) / q[1] - 1e-6) * q[1];
  }
  /** nothing is played from this moment on; what sounds rings out */
  cut(t: number) {
    this.hung = this.hung.filter((h) => {
      if (h.t < t - 0.013) return true;
      h.s.onended = null;
      h.s.stop();
      h.s.disconnect();
      h.g.disconnect();
      return false;
    });
    this.q = this.q.filter((e) => e.t < t - 0.013);
    this.lines = this.lines.filter((l) => l[0] < t - 0.001);
  }
  /** it was resting and is wanted now */
  wake() {
    if (this.state === 'rest') this.back = 0;
  }
  /** the end of it: no new notes after the moment t, and dying away over `fade` seconds, from the same moment or from `from` */
  leave(t: number, fade: number, from = t) {
    this.cut(t);
    this.state = 'over';
    for (const g of [this.fader, this.wetFader]) g?.gain.setTargetAtTime(0, from, Math.max(0.02, fade * 0.35));
    this.gone = Math.max(t, from) + Math.max(0.3, fade * 2.6);
  }
  private gone = 0;
  /** true when there is nothing more to hear and everything has been taken down */
  done(now: number) {
    if (this.state !== 'over') return false;
    if (!this.gone) this.gone = this.at + 5;
    if (now < this.gone || this.q.length) return false;
    for (const l of this.live) l.stop();
    this.fader?.disconnect();
    this.wetFader?.disconnect();
    return true;
  }
  // ---- playing
  tick(now: number, look: number, heat: number) {
    this.heat = heat;
    for (let l = 1; l <= (this.cue.layers?.length ?? 0); l++) {
      const v = this.layer(l),
        r = this.rooms[l];
      if (r && Math.abs(r.now - v) > (v ? 0.012 : 0)) {
        r.now = v;
        r.dry.gain.setTargetAtTime(v, now, 0.14);
        r.wet.gain.setTargetAtTime(v, now, 0.14);
      }
    }
    if (this.state === 'rest' && this.at >= this.back) {
      this.state = 'play';
      this.i = this.all = 0;
    }
    /* after a long stop (another window, a slow level) the beat starts afresh */
    if (this.state !== 'over' && this.at < now - 0.4) {
      this.q = [];
      this.at = now + 0.05;
    }
    while (this.state !== 'over' && this.at < now + look) this.write();
    if (this.hung.length > 40) this.hung = this.hung.filter((h) => h.t > now - 0.1);
    if (!this.q.length) return;
    /* what is due soon goes up now; of the rest a few in every frame. Layers decide at the last moment whether they are there at all: danger must not come late */
    let n = 0;
    const later: Ev[] = [];
    for (const e of this.q)
      if (e.t > now + (e.l ? 0.35 : look) || (e.t > now + 0.4 && ++n > 8)) later.push(e);
      else if (e.t > now - 0.25) this.sound(e, now);
    this.q = later;
  }
  private hung: { t: number; s: AudioBufferSourceNode; g: GainNode }[] = [];
  private sound(e: Ev, now: number) {
    const c = this.c;
    if (!c || !this.mix || (e.l && this.layer(e.l) < 0.004)) return;
    const k = e.hit ? hitTake(e.hit) : take(e.who!, e.m);
    if (!k) return;
    const s = c.createBufferSource(),
      g = c.createGain(),
      t = Math.max(e.t, now + 0.002),
      rate = e.hit ? e.m : 2 ** ((e.m - k.m) / 12),
      v = e.v * k.k,
      rel = e.rel ?? k.rel;
    s.buffer = k.b;
    s.playbackRate.value = rate;
    s.connect(g);
    let side = 0;
    if (e.who && WIDE[e.who]) {
      const i = (this.turn[e.who] = (this.turn[e.who] ?? 0) + 1);
      side = [-1, 1, 0][i % 3];
    }
    g.connect(this.seat(e.hit ? 'hits' : e.who!, e.l, side));
    const a = e.hit ? 0 : Math.min(k.a, e.d * 0.5);
    if (a > 0.004) {
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(v, t + a);
    } else g.gain.setValueAtTime(v, t);
    if (k.loop) {
      s.loop = true;
      [s.loopStart, s.loopEnd] = k.loop;
      s.start(t, k.t);
      g.gain.setTargetAtTime(0, t + Math.max(a, e.d), rel);
      s.stop(t + e.d + rel * 7);
    } else {
      s.start(t, k.t, k.len);
      if (e.d < k.len / rate) {
        g.gain.setTargetAtTime(0, t + Math.max(a, e.d), rel);
        s.stop(t + e.d + rel * 7);
      }
    }
    s.onended = () => g.disconnect();
    this.hung.push({ t, s, g });
  }
}
