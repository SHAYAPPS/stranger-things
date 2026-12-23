// The record player. Songs are pressed part by part (band.ts) while the game goes on, kept for a while, and played part after part through a box (media.ts).
import type * as THREE from 'three';
import type { Loop } from '../sound';
import { SONGS, seconds, words, type Line, type Medium, type Song } from '../songs';
import { press, type Pressing } from './band';
import { box, type Box } from './media';
import { plays } from './neighbors';
import { STYLES } from './styles';
/** what a tune needs from the sound system */
export interface Host {
  c: AudioContext | null;
  now(): number;
  /** a way out for something that is played: a volume, a place in the world if it has one, and some of the room */
  place(o: { p?: THREE.Vector3; ref?: number; rev?: number }): { g: GainNode; pan?: PannerNode };
}
export interface TuneOptions {
  /** it comes from there. Without a place it is in your ears */
  p?: THREE.Vector3;
  v?: number;
  /** what it comes out of; every song has a usual one */
  medium?: Medium;
  /** an old word for medium: 'speaker' */
  small?: boolean;
  /** where to start: a beat, or the name of a part ('C'); and the last part to play */
  from?: number | string;
  to?: string;
  /** play other parts than usual: 'C V C T' */
  form?: string;
  again?: boolean;
  /** somebody else plays it: a person ('june'), or an arrangement in music/styles.ts or neighbors.ts ('accordion') */
  by?: string;
  /** how fast the record turns (0.7 is slow and low) */
  rate?: number;
  /** seconds until it starts; exact, so that several can start together */
  late?: number;
  /** keep to this clock: the moment (A.now()) at which the song was, or would have been, at its first bar. Whoever joins late comes in at the right place */
  sync?: number;
  /** seconds to fade in, distance at which it is at full level, how much room there is around it */
  fade?: number;
  ref?: number;
  rev?: number;
  end?: () => void;
}
export interface Tune extends Loop {
  readonly id: string;
  /** false once it is over */
  readonly on: boolean;
  /** seconds into the song, and how long it is */
  pos(): number;
  readonly len: number;
  /** the part that is playing ('V'), the line that is being sung ('' if none) */
  part(): string;
  line(): string;
  /** seconds until its next bar line */
  bar(): number;
  /** seconds until the line with these words is sung, or one note of it (-1: its last syllable). 0 if that is over */
  until(words: string, note?: number): number;
  /** 1.2 is a little faster. A machine in the arcade gets faster and not higher */
  speed(x: number): Tune;
  /** machines only: the tune falls over its own feet. It begins again after `rest` seconds; without a number that was the end of it */
  lose(rest?: number): Tune;
  /** somebody pulls the plug. Returns how many seconds it takes to die */
  unplug(k?: number): number;
  vol(v: number, t?: number): Tune;
  rate(r: number): Tune;
  at(p: THREE.Vector3): Tune;
  /** for the player: called every frame */
  tick(now: number): void;
  /** for the player: the sound has just been switched on, and the clock has jumped by so many seconds. Until then a tune only keeps time */
  come(jump: number): void;
  /** how loud it is where you stand, 0..1 */
  near(x: number, y: number, z: number): number;
}
// ---- the shelf of pressed records
interface Slot {
  key: string;
  sec: number;
  used: number;
  /** somebody plays from it: it is pressed, however full the shelf is */
  held?: boolean;
  run: () => Promise<Pressing>;
  v?: Pressing;
  p: Promise<void>;
  done: () => void;
}
const shelf = new Map<string, Slot>(),
  todo: Slot[] = [];
/** keep at most so many samples: every porch of episode eight at once, or twelve minutes of records. 64 MB */
const KEEP = 16e6,
  size = (q: Slot) => q.v?.b?.length ?? 0,
  /** what has been in use since, in samples */
  taken = (since: number) => [...shelf.values()].reduce((a, x) => a + (x.used >= since ? size(x) : 0), 0);
let busy = false,
  breath = 0;
async function work() {
  if (busy) return;
  busy = true;
  for (let q = todo.shift(); q; q = todo.shift()) {
    /* more has been ordered than there is room for: what was asked for first stays, and this one is pressed when somebody plays it */
    if (!q.held && taken(q.used) > KEEP) {
      shelf.delete(q.key);
      q.done();
      continue;
    }
    try {
      q.v = await q.run();
    } catch (e) {
      /* it goes on in silence, so that nobody waits for its end for ever */
      console.error('[music] a song could not be played', q.key, e);
      q.v = { head: 0, len: q.sec };
    }
    q.done();
    let sum = 0;
    for (const x of [...shelf.values()].sort((a, b) => b.used - a.used))
      if ((sum += size(x)) > KEEP && x.v && performance.now() - x.used > 4000) shelf.delete(x.key);
  }
  busy = false;
}
function want(id: string, part: string, by = '', soon = false): Slot {
  /* 'june' plays what June plays */
  if (by && !STYLES[by]) by = plays(by)[0];
  const key = `${id}/${by}/${part}`,
    S = SONGS[id];
  let q = shelf.get(key);
  if (!q) {
    let done = () => {};
    const p = new Promise<void>((r) => (done = r));
    q = { key, p, done, used: 0, sec: seconds(S, part) + 1.7, run: () => press(S, part, by || undefined) };
    shelf.set(key, q);
    todo.push(q);
  }
  if (soon && !q.v && todo.includes(q)) {
    todo.splice(todo.indexOf(q), 1);
    todo.unshift(q);
  }
  /* what is asked for in one breath is equally old */
  const t = performance.now();
  if (t - breath > 200) breath = t;
  q.used = breath;
  void work();
  return q;
}
/** press a song before it is needed: while a level is being built, or a scene ahead */
export const load = (id: string, by?: string, form?: string) =>
  Promise.all([...new Set((form ?? SONGS[id].form).split(' '))].map((p) => want(id, p, by).p)).then(() => {});
/** what is on the shelf, in megabytes */
export const stock = () => ([...shelf.values()].reduce((a, x) => a + size(x), 0) * 4) / 1e6;
/** a part hangs on the clock this long before it begins: long enough to build a level in the meantime */
const LOOK = 2.6;
export class Recorded implements Tune {
  readonly len: number;
  readonly S: Song;
  g: GainNode;
  on = true;
  private form: string[];
  /** where every part begins, in seconds of the song */
  private at0: number[] = [];
  private slots: Slot[];
  private lines: Line[];
  private box?: Box;
  private pan?: PannerNode;
  private src: { s: AudioBufferSourceNode; t: number; i: number }[] = [];
  /** next part to hang on, counted through all rounds */
  private i = 0;
  /** at the moment t the song was at second p and ran at speed r */
  private m = { t: 0, p: 0, r: 1 };
  private going = false;
  private from = 0;
  private first: number;
  private v: number;
  private o: TuneOptions;
  constructor(
    private H: Host,
    readonly id: string,
    how: TuneOptions,
  ) {
    const S = (this.S = SONGS[id]),
      o = (this.o = { ...how });
    let f = (o.form ?? S.form).split(' '),
      a = 0;
    if (typeof o.from === 'string') {
      a = f.indexOf(o.from);
      if (a < 0) throw new Error(`${id} has no part ${o.from}`);
    }
    if (o.to) {
      const b = f.indexOf(o.to, a);
      if (b >= 0) f = f.slice(0, b + 1);
    }
    f = f.slice(a);
    this.form = f;
    let t = 0;
    for (const p of f) {
      this.at0.push(t);
      t += seconds(S, p);
    }
    this.len = t;
    if (typeof o.from === 'number') {
      this.from = ((o.from * 60) / S.bpm) % t;
      while (this.i + 1 < f.length && this.at0[this.i + 1] <= this.from + 1e-6) this.i++;
    }
    this.lines = words(id, f.join(' '));
    this.v = o.v ?? 0.8;
    this.m.r = o.rate ?? 1;
    this.first = H.now() + 0.03 + (o.late ?? 0);
    this.slots = f.map(() => null as unknown as Slot);
    this.g = null as unknown as GainNode;
    this.plug();
  }
  /** a box, a place in the world, and the parts from the shelf. Without sound there is nothing to fetch: the song keeps time, has its words and its end, and nobody hears it */
  private plug() {
    const { H, S, o, form: f } = this;
    if (!H.c) return;
    const b = (this.box = box(H.c, o.medium ?? (o.small ? 'speaker' : (S.medium ?? 'air')), !o.p)),
      w = H.place({ p: o.p, ref: o.ref, rev: o.rev ?? b.rev });
    this.g = w.g;
    this.pan = w.pan;
    this.g.gain.setTargetAtTime(this.v * (S.gain ?? 1), Math.max(H.now(), this.first), (o.fade ?? 0.03) / 3);
    b.out.connect(this.g);
    /* the part that is needed first is pressed first */
    for (let k = 0; k < f.length; k++) (this.slots[(this.i + k) % f.length] = want(this.id, f[(this.i + k) % f.length], o.by, k < 1)).held = true;
  }
  come(jump: number) {
    this.first += jump;
    this.m.t += jump;
    if (this.o.sync !== undefined) this.o.sync += jump;
    if (!this.on) return;
    if (this.going) {
      /* it comes in where it has got to */
      this.i = this.index();
      this.from = this.pos();
      this.first = this.H.now();
      this.going = false;
    }
    this.plug();
  }
  private posAt(t: number) {
    return this.going ? this.m.p + (t - this.m.t) * this.m.r : this.from;
  }
  pos() {
    const p = this.posAt(this.H.now());
    return this.o.again && p > 0 ? p % this.len : Math.min(p, this.len);
  }
  private index() {
    const p = this.pos() + 0.01;
    let i = 0;
    while (i + 1 < this.at0.length && this.at0[i + 1] <= p) i++;
    return i;
  }
  part() {
    return this.form[this.index()];
  }
  line() {
    if (!this.on || !this.going) return '';
    const p = this.pos();
    let l = '';
    for (const x of this.lines) if (p > x.t - 0.25 && p < x.t + x.d + 0.9) l = x.line;
    return l;
  }
  until(text: string, note = 0) {
    const p = this.posAt(this.H.now()),
      q = this.o.again && p > 0 ? p % this.len : p,
      say = plain(text);
    for (const more of this.o.again ? [0, this.len] : [0])
      for (const l of this.lines) {
        const t = l.at.at(note)! + more;
        if (t > q && plain(l.line).includes(say)) return (t - q) / this.m.r + (this.going ? 0 : Math.max(0, this.first - this.H.now()));
      }
    return 0;
  }
  bar() {
    const L = (this.S.beats * 60) / this.S.bpm,
      p = this.posAt(this.H.now());
    return this.on && this.going ? (L - (((p % L) + L) % L)) / this.m.r : 0;
  }
  tick(now: number) {
    if (!this.on) return;
    const n = this.form.length,
      c = this.H.c;
    for (const s of this.slots) if (s) s.used = performance.now();
    if (!this.going) {
      if (now < this.first - LOOK) return;
      const s = this.slots[this.i % n];
      if (s && !s.v && c) return;
      const t = Math.max(now + 0.03, this.first),
        head = s?.v && !this.from ? s.v.head : 0;
      this.going = true;
      this.m = { ...this.m, t: t + head / this.m.r, p: this.from };
      if (this.o.sync !== undefined) {
        const p = Math.max(0, (t - this.o.sync) * this.m.r) % this.len;
        this.m = { ...this.m, t, p };
        this.i = 0;
        while (this.i + 1 < n && this.at0[this.i + 1] <= p + 1e-6) this.i++;
      }
    }
    while (this.i < n || this.o.again) {
      const k = this.i % n,
        round = Math.floor(this.i / n) * this.len,
        p0 = this.at0[k] + round,
        t = this.m.t + (p0 - this.m.p) / this.m.r;
      if (t > now + LOOK) break;
      const s = this.slots[k];
      if (c && s) {
        if (!s.v) {
          if (now > t) this.m.t += 0.05;
          break;
        }
        const { b, head } = s.v;
        if (!b) {
          this.i++;
          continue;
        }
        const q = c.createBufferSource(),
          start = t - head / this.m.r,
          /* whoever comes in in the middle does so a moment from now, at the place the song will have reached by then */
          from = Math.max(now + 0.02, start);
        q.buffer = b;
        q.playbackRate.value = this.m.r;
        q.connect(this.box!.in);
        q.start(from, Math.min((from - start) * this.m.r, b.duration - 0.01));
        this.src.push({ s: q, t: start, i: this.i });
        q.onended = () => {
          q.disconnect();
          this.src = this.src.filter((x) => x.s !== q);
        };
      }
      this.i++;
    }
    if (!this.o.again && this.posAt(now) > this.len + 0.3) {
      this.o.end?.();
      this.over(1.6);
    }
  }
  private over(k: number) {
    this.on = false;
    const c = this.H.c,
      t = this.H.now();
    if (!c) return;
    this.box?.stop(t + k + 0.2);
    for (const x of this.src) x.s.stop(t + k + 0.2);
    setTimeout(() => this.g.disconnect(), (k + 0.5) * 1000);
  }
  /** the fader. Whatever was planned for it before is forgotten: a tune may be told to be louder in the same moment it is put on */
  private fade(v: number, t: number, k: number) {
    this.g.gain.cancelScheduledValues(t);
    this.g.gain.setTargetAtTime(v, t, k);
  }
  vol(v: number, k = 0.25) {
    if (!Number.isFinite(v)) return this;
    this.v = v;
    if (this.on && this.H.c) this.fade(v * (this.S.gain ?? 1), this.H.now(), k);
    return this;
  }
  rate(r: number) {
    const now = this.H.now();
    if (!this.on || !Number.isFinite(r)) return this;
    r = Math.max(0.05, r);
    if (!this.going) {
      this.m.r = r;
      return this;
    }
    /* parts that hang ready but have not started are taken off again */
    for (const x of this.src.filter((x) => x.t > now + 0.16)) {
      x.s.onended = null;
      x.s.stop();
      x.s.disconnect();
      this.i = Math.min(this.i, x.i);
    }
    this.src = this.src.filter((x) => x.t <= now + 0.16);
    for (const x of this.src) {
      const q = x.s.playbackRate;
      q.cancelScheduledValues(now);
      q.setValueAtTime(this.m.r, now);
      q.linearRampToValueAtTime(r, now + 0.15);
    }
    this.m = { t: now + 0.075, p: this.posAt(now) + 0.075 * this.m.r, r };
    return this;
  }
  speed(x: number) {
    return this.rate(x);
  }
  lose(rest?: number) {
    this.unplug(rest);
    return this;
  }
  unplug(k = 1.5) {
    const now = this.H.now();
    if (!this.on) return 0;
    if (this.H.c) {
      for (const x of this.src) {
        x.s.playbackRate.cancelScheduledValues(now);
        x.s.playbackRate.setTargetAtTime(0.02, now, k / 3.2);
      }
      this.fade(0, now + k * 0.75, k / 12);
    }
    this.over(k * 1.2);
    return k;
  }
  at(p: THREE.Vector3) {
    this.o.p = p;
    if (this.pan) move(this.pan, p);
    return this;
  }
  stop(k = 0.4) {
    if (!this.on) return;
    if (this.H.c) this.fade(0, this.H.now(), k / 2.5);
    this.over(k * 1.5);
  }
  near(x: number, y: number, z: number) {
    if (!this.on || !this.going || this.posAt(this.H.now()) < -0.05) return 0;
    return hear(this.o.p, this.o.ref ?? 2.4, x, y, z) * Math.min(1, this.v * 1.25);
  }
}
/** the same words, however the apostrophes were typed */
const plain = (s: string) => s.toLowerCase().replace(/[’‘]/g, "'");
/** the panner's own arithmetic: how much is left at that distance */
export const hear = (p: THREE.Vector3 | undefined, ref: number, x: number, y: number, z: number) => {
  if (!p) return 1;
  const d = Math.hypot(p.x - x, p.y - y, p.z - z);
  return ref / (ref + 1.15 * Math.max(0, d - ref));
};
export const move = (n: PannerNode, p: THREE.Vector3) => {
  n.positionX.value = p.x;
  n.positionY.value = p.y;
  n.positionZ.value = p.z;
};
