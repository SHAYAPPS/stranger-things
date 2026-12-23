// One station, one broadcast: every radio in Marrow plays the same second of the same programme, so that a song goes on from porch to porch while you walk.
import type * as THREE from 'three';
import type { Loop } from '../sound';
import { SONGS, seconds, type Medium } from '../songs';
import { box, type Box } from './media';
import { Recorded, hear, load, move, type Host, type Tune } from './player';
/** something on the air: people who talk, then a song. Either may be left out */
export interface Item {
  /** [who, what they say, how high their voice is]. `who` is an id from the cast; 'vic' needs no pitch */
  talk?: [string, string, number?][];
  song?: string;
  form?: string;
  by?: string;
}
const vic = (...l: string[]): Item['talk'] => l.map((x) => ['vic', x]);
const JINGLE: Item = { song: 'ident' };
/** what is on. Linnea's record is in none of them: it belongs to the story */
export const PROGRAMME: Record<string, Item[]> = {
  /* by day the station runs on tape */
  day: [
    { talk: vic('WMRW, thirteen-ten. This is Vic, on tape. The real one is asleep.'), song: 'smelt' },
    {
      talk: vic(
        'The Ice Augers. They get one warm week a year, and that was it.',
        'Now the Sunday Hats. They sang in church until the row behind complained.',
      ),
      song: 'corner',
    },
    JINGLE,
    { talk: vic('On the swap line: one snowblower, used. Reason for selling: October.'), song: 'pie' },
    { talk: vic('This one goes out to the harbor. The harbor did not ask.'), song: 'harbor' },
    JINGLE,
    { talk: vic("Mrs. Pruitt, at the Vista organ. She takes requests. She just doesn't play them."), song: 'hats' },
    { talk: vic('Night Signals. Two sisters, one synthesizer, eleven payments to go.'), song: 'dial' },
  ],
  /* midnight to six */
  night: [
    { talk: vic("This is Dead Air, on thirteen-ten. You're not the only one up."), song: 'thirteen' },
    { talk: vic('For everybody who works nights, and everybody who just lies there. Same song.'), song: 'harbor' },
    JINGLE,
    { talk: vic("If you're up because of the dog: the dog is up because of you."), song: 'hats' },
    { talk: vic('Here is something slow. It was fast once. It got tired, like the rest of us.'), song: 'corner', form: 'V C E' },
    JINGLE,
    { talk: vic('Night Signals. They live in the daytime, but we try not to hold it against them.'), song: 'dial' },
  ],
  /* Thursday, polka (sorry) */
  thursday: [
    { talk: vic("It's Thursday, and that means polka. Sorry."), song: 'loyly' },
    {
      talk: vic('The Steam Room Six. And now, by popular demand, the same one again.', 'Popular demand was one phone call. It was the band.'),
      song: 'loyly',
    },
    JINGLE,
    { talk: vic("We own one other record with a tuba on it. It's from the high school."), song: 'quills' },
  ],
};
export interface RadioOptions {
  /** a list from PROGRAMME, or your own */
  list?: string | Item[];
  v?: number;
  medium?: Medium;
  /** seconds from the start of the list. Left out: wherever the station is by now */
  from?: number;
  /** metres at which it is at full level */
  ref?: number;
  /** someone on the air says something: for a caption, or for a line of your own */
  onTalk?: (who: string, text: string, seconds: number) => void;
}
export interface Radio extends Loop {
  readonly on: boolean;
  /** what is on: the id of the song, the words of the moment (sung or said), and who says them */
  now(): { song: string; line: string; who: string };
  /** seconds into the list; jump to the next item */
  pos(): number;
  next(): Radio;
  vol(v: number, t?: number): Radio;
  /** other radios: when the player has moved to another part of town */
  points(p: THREE.Vector3[]): Radio;
  tick(now: number, ear: THREE.Vector3): void;
  come(jump: number): void;
  near(x: number, y: number, z: number): number;
}
/** the radio's way to speak without making the score step back */
export interface Studio extends Host {
  aside(pitch: number, text: string, seconds: number, pos?: THREE.Vector3): void;
}
const GAP = 0.6,
  /** the station's clock: every list goes on where it is, whether somebody listens or not */
  started = new Map<string, number>();
/** the clock has jumped (the sound was switched on): the station goes on where it was */
export const keepTime = (jump: number) => started.forEach((t, id) => started.set(id, t + jump));
const talking = (s: string) => Math.min(7.2, Math.max(1.5, 0.95 + s.length * 0.056));
type Entry = { from: number; to: number; song?: Item; talk?: [string, string, number?] };
export class Broadcast implements Radio {
  g: GainNode;
  on = true;
  private plan: Entry[] = [];
  private total: number;
  private t0: number;
  private k = -1;
  private tune: Tune | null = null;
  private box?: Box;
  private slots: { g: GainNode; pan: PannerNode; at: number; busy: number }[] = [];
  private v: number;
  private looked = 0;
  private closest: THREE.Vector3 | undefined;
  private inner: Host;
  constructor(
    private H: Studio,
    private at_: THREE.Vector3[],
    private o: RadioOptions,
  ) {
    const L = Array.isArray(o.list) ? o.list : PROGRAMME[o.list ?? 'day'];
    if (!L) throw new Error('no programme ' + o.list);
    let t = 0;
    for (const x of L) {
      for (const l of x.talk ?? []) this.plan.push({ from: t, to: (t += talking(l[1]) + 0.25), talk: l });
      if (x.song) {
        const S = SONGS[x.song];
        this.plan.push({ from: t, to: (t += seconds(S, x.form) + GAP), song: x });
      }
    }
    this.total = t;
    const id = Array.isArray(o.list) ? '' : (o.list ?? 'day'),
      now = H.now();
    if (o.from !== undefined || !id) this.t0 = now - (o.from ?? 0);
    else {
      if (!started.has(id)) started.set(id, now);
      this.t0 = started.get(id)!;
    }
    this.v = o.v ?? 0.6;
    this.g = null as unknown as GainNode;
    this.inner = { c: null, now: () => H.now(), place: () => ({ g: this.g }) };
    this.plug();
  }
  /** one box for the station, and three places to hear it from. Without sound the programme still goes on */
  private plug() {
    const { H, o, at_ } = this,
      c = (this.inner.c = H.c);
    if (!c) return;
    const b = (this.box = box(c, o.medium ?? 'am'));
    this.g = c.createGain();
    this.g.gain.value = 0;
    this.g.gain.setTargetAtTime(this.v, H.now(), 0.1);
    b.out.connect(this.g);
    this.inner.place = () => {
      const g = c.createGain();
      g.gain.value = 0;
      g.connect(b.in);
      return { g };
    };
    /* three can be heard at once, however many there are. `points` may bring more of them later */
    for (let i = 0; i < 3 && at_.length; i++) {
      const w = H.place({ p: at_[i % at_.length], ref: o.ref ?? 1.8, rev: b.rev });
      w.g.gain.value = 0;
      this.g.connect(w.g);
      this.slots.push({ g: w.g, pan: w.pan!, at: -1, busy: 0 });
    }
  }
  private entry() {
    return this.plan[this.k];
  }
  pos() {
    const p = (this.H.now() - this.t0) % this.total;
    return p < 0 ? p + this.total : p;
  }
  now() {
    const e = this.entry();
    return { song: e?.song?.song ?? '', line: e?.talk ? e.talk[1] : (this.tune?.line() ?? ''), who: e?.talk?.[0] ?? '' };
  }
  next() {
    const e = this.entry();
    if (e) this.t0 -= e.to - this.pos();
    return this;
  }
  points(p: THREE.Vector3[]) {
    this.at_ = p;
    for (const s of this.slots) s.at = -1;
    this.looked = 0;
    return this;
  }
  tick(now: number, ear: THREE.Vector3) {
    if (!this.on) return;
    // ---- what is on
    const p = this.pos();
    let k = this.plan.findIndex((e) => p < e.to);
    if (k < 0) k = 0;
    if (k !== this.k) {
      const e = this.plan[k],
        joined = p - e.from;
      this.k = k;
      this.tune?.stop(0.4);
      this.tune = null;
      if (e.song)
        this.tune = new Recorded(this.inner, e.song.song!, { form: e.song.form, by: e.song.by, medium: 'air', v: 0.8, sync: now - joined, rev: 0 });
      else if (e.talk && joined < 1) {
        const [who, text, pitch] = e.talk,
          sec = e.to - e.from - 0.25;
        this.o.onTalk?.(who, text, sec);
        if (this.closest && this.near(ear.x, ear.y, ear.z) > 0.06) this.H.aside(pitch ?? 1.02, text, sec, this.closest);
      }
      const n = this.plan
        .slice(k + 1)
        .concat(this.plan)
        .find((x) => x.song)?.song;
      if (n && this.H.c) setTimeout(() => this.on && void load(n.song!, n.by, n.form), 9000);
    }
    this.tune?.tick(now);
    // ---- which radios are near enough to be heard: three at most
    if (now < this.looked) return;
    this.looked = now + 0.25;
    const by = this.at_
      .map((q, i) => ({ i, d: (q.x - ear.x) ** 2 + (q.y - ear.y) ** 2 + (q.z - ear.z) ** 2 }))
      .sort((a, b) => a.d - b.d)
      .slice(0, this.slots.length);
    this.closest = by.length ? this.at_[by[0].i] : undefined;
    for (const s of this.slots)
      if (s.at >= 0 && !by.some((x) => x.i === s.at) && now > s.busy) {
        s.g.gain.setTargetAtTime(0, now, 0.08);
        s.at = -1;
        s.busy = now + 0.4;
      }
    for (const x of by) {
      if (this.slots.some((s) => s.at === x.i)) continue;
      const s = this.slots.find((s) => s.at < 0 && now >= s.busy);
      if (!s) continue;
      s.at = x.i;
      move(s.pan, this.at_[x.i]);
      s.g.gain.setTargetAtTime(1, now + 0.02, 0.1);
      s.busy = now + 0.5;
    }
  }
  come(jump: number) {
    this.t0 += jump;
    this.looked = 0;
    if (!this.on) return;
    /* what is on is put on again, at the place it has got to */
    this.tune?.stop();
    this.tune = null;
    this.k = -1;
    this.plug();
  }
  near(x: number, y: number, z: number) {
    if (!this.on) return 0;
    let m = 0;
    for (const q of this.at_) m = Math.max(m, hear(q, this.o.ref ?? 1.8, x, y, z));
    return m * Math.min(1, this.v * 1.25);
  }
  vol(v: number, t = 0.25) {
    if (!Number.isFinite(v)) return this;
    this.v = v;
    if (this.on && this.H.c) this.g.gain.setTargetAtTime(v, this.H.now(), t);
    return this;
  }
  rate() {
    return this;
  }
  at() {
    return this;
  }
  stop(t = 0.2) {
    if (!this.on) return;
    this.on = false;
    this.tune?.stop(t);
    if (!this.H.c) return;
    const now = this.H.now();
    this.g.gain.setTargetAtTime(0, now, t / 2.5);
    this.box?.stop(now + t * 2 + 0.2);
    setTimeout(
      () => {
        this.g.disconnect();
        for (const s of this.slots) s.g.disconnect();
      },
      (t * 2 + 0.4) * 1000,
    );
  }
}
