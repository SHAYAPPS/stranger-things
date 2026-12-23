import * as THREE from 'three';
import { need, ready, tidy, type Inst } from './music/bank';
import { Chorus, Machine, type Eight } from './music/chip';
import { Stage, type Cue } from './music/cue';
import { CUES } from './music/cues';
import { PLACES } from './music/places';
import { Recorded, load, type Host, type Tune, type TuneOptions } from './music/player';
import { PORCH, plays } from './music/neighbors';
import { Refrain, type Porches } from './music/porches';
import { Broadcast, keepTime, type Radio, type RadioOptions, type Studio } from './music/radio';
import { HITS, OPENING, OPENING_SHORT, TITLES, remembered, type HitName, type TitleHit } from './music/titles';
import { chord } from './music/theory';
import { Sound } from './sound';
import { SONGS } from './songs';
import { clamp } from './util';
/* Everything musical that a scene can ask for: the score (music/cues.ts, places.ts, titles.ts), songs that people in the story can hear (songs.ts),
   the radio, the arcade, danger, hits on the beat. How to use it, and which scene plays what: docs/handbook/music.md */
export { OPENING, OPENING_SHORT, type HitName, type TitleHit } from './music/titles';
export { PROGRAMME, type Item, type Radio } from './music/radio';
export { PORCH, plays } from './music/neighbors';
export { type Porches } from './music/porches';
export type { Eight } from './music/chip';
export type { Tune, TuneOptions } from './music/player';
export interface MusicOptions {
  /** seconds for the old cue to die away. The new one is never faded in: its first note is its first note */
  fade?: number;
  /** when it changes: at the next bar line (usual), at the next beat, now, or so many seconds from now */
  at?: 'bar' | 'beat' | 'now' | number;
  /** play it through once and be quiet / never rest */
  once?: boolean;
  loop?: boolean;
  /** start so many bars in */
  from?: number;
}
export interface Opening {
  /** what happens when, in seconds from the first bell */
  readonly hits: TitleHit[];
  readonly len: number;
  /** seconds since the first bell; negative while the instruments are being fetched */
  t(): number;
  /** a key was pressed: straight to the last two bells. Returns the seconds until the name */
  skip(): number;
  /** true when the picture may go on */
  readonly done: boolean;
}
/** cues that are really a song in your ears */
const RECORDS: Record<string, { song: string; form: string; v: number }> = {
  waltz: { song: 'elias', form: 'A W A E', v: 1.1 },
  credits: { song: 'linnea', form: 'C V C T', v: 1.7 },
};
/** hits that stay in the key of the bells, whatever is playing */
const HOME: HitName[] = ['home', 'ask', 'answer'];
/** seconds of music that hang ready: nothing in the game may block for longer than that */
const AHEAD = 2.5;
const mod = (n: number, m: number) => ((n % m) + m) % m;
export class Score extends Sound implements Studio {
  /** every cue there is, by name */
  readonly CUES: Record<string, Cue> = { ...CUES, ...PLACES, ...TITLES };
  /** every song there is: title, by, year, note */
  readonly SONGS = SONGS;
  /** who plays what on their porch */
  readonly PORCH = PORCH;
  /** the running cue, and the ones that are dying away */
  private on: Stage | null = null;
  private old: Stage[] = [];
  private record: { n: string; t: Tune } | null = null;
  private waiting: { n: string; o: MusicOptions } | null = null;
  private tunes: {
    on: boolean;
    tick(now: number, ear: THREE.Vector3): void;
    come(jump: number): void;
    near(x: number, y: number, z: number): number;
    bar?(): number;
  }[] = [];
  /** the last cue with a tune: 'previously' remembers it */
  private last = 'sad';
  private side: { dry: GainNode; wet: GainNode; now: number } | null = null;
  private extra: Stage | null = null;
  private ear = new THREE.Vector3();
  private clock = 0;
  private hot = 0;
  private watch = 0;
  private watched = 0;
  private hole = 0;
  private aloud = true;
  private seed = 0;
  /** seconds of play. The clock of the music as long as there is no sound: before the first key, and in tests */
  private still = 0;
  /** by how much the clock jumped when the sound came on */
  private jump = 0;
  constructor() {
    super();
    /* the orchestra tunes up while somebody reads the title. Test players and single scenes only fetch what they use */
    if (!/[?&](bot|lab|view|try)=/.test(location.search)) setTimeout(() => this.warm(), 1200);
    /* nobody is looking, the game stands still: so does the clock of the music, and everything goes on where it was. (A song hangs ready half a minute ahead) */
    document.addEventListener('visibilitychange', () => void (document.hidden ? this.c?.suspend() : this.c?.resume())?.catch(() => {}));
  }
  /** the first key. What has been playing without a sound can be heard from here on, at the place it has got to */
  override unlock() {
    const deaf = !this.c,
      was = this.now(),
      l = [...this.tunes];
    super.unlock();
    if (!deaf || !this.c) return;
    this.jump = this.now() - was;
    keepTime(this.jump);
    for (const t of l) t.come(this.jump);
  }
  override frame(dt: number, cam: THREE.Camera, deep: boolean) {
    super.frame(dt, cam, deep);
    this.still += dt;
    if (!this.c) this.sing(this.still, this.ear.copy(cam.position));
  }
  // ---- for the players in music/
  /** the clock of everything musical, in seconds. It jumps once, when the sound comes on */
  now() {
    return this.c ? this.c.currentTime : this.still;
  }
  place(o: { p?: THREE.Vector3; ref?: number; rev?: number }) {
    const c = this.c!,
      g = c.createGain();
    g.gain.value = 0;
    let out: AudioNode = g,
      pan: PannerNode | undefined;
    if (o.p) {
      pan = c.createPanner();
      pan.panningModel = 'equalpower';
      pan.distanceModel = 'inverse';
      pan.refDistance = o.ref ?? 2.4;
      pan.rolloffFactor = 1.15;
      pan.positionX.value = o.p.x;
      pan.positionY.value = o.p.y;
      pan.positionZ.value = o.p.z;
      g.connect(pan);
      out = pan;
    }
    out.connect(this.bus.music);
    if (o.rev) {
      const s = c.createGain();
      s.gain.value = o.rev;
      out.connect(s);
      s.connect(this.bus.musicRev);
    }
    return { g, pan };
  }
  /** somebody on the radio: the score does not step back for that, and neither does the street */
  aside(pitch: number, text: string, sec: number, pos?: THREE.Vector3) {
    if (this.sysVoice) return;
    const d = this.dip;
    this.dip = [];
    this.aloud = false;
    this.say(pitch, text, sec, { radio: true, pos });
    this.aloud = true;
    this.dip = d;
  }
  protected override stepBack(sec: number) {
    if (this.aloud) super.stepBack(sec);
  }
  /** the way out for the score alone, so that it can step back when a song is near */
  private desk() {
    if (!this.side) {
      const c = this.c!,
        dry = c.createGain(),
        wet = c.createGain();
      dry.connect(this.bus.music);
      wet.connect(this.bus.musicRev);
      this.side = { dry, wet, now: 1 };
    }
    return this.side;
  }
  // ---- the score
  /** the cue that is running (or resting), '' if none */
  get playing() {
    return this.on && this.on.state !== 'over' ? this.on.name : (this.record?.n ?? '');
  }
  /** how dangerous it is, 0..1: up in half a second, down in four. What the layers of danger follow */
  get heat() {
    return this.hot;
  }
  /** fetch the instruments of a cue, or press a song, before it is needed. `A.load('sad')`, `A.load('linnea', 'accordion', 'C')`, `A.load('porches', 'posy gil koski')`: what these people play on their porches, in that order (without names: everybody) */
  async load(id: string, by?: string, form?: string): Promise<void> {
    const q = this.CUES[id],
      r = RECORDS[id];
    if (q) return need(Object.keys(q.seats));
    /* the automatic player does not listen to records. (Tests that do are on ?try=silence) */
    if (!this.c && /[?&]bot=/.test(location.search) && !/[?&]try=/.test(location.search)) return;
    if (id === 'porches') {
      const who = by?.trim().split(/\s+/) ?? Object.keys(PORCH);
      await Promise.all([...who.map((w) => load('linnea', plays(w)[0], 'C')), load('linnea', '', 'C')]);
    } else if (r) return load(r.song, undefined, r.form);
    else if (!SONGS[id]) console.warn(`[music] nothing to load called "${id}"`);
    else if (SONGS[id].style !== 'cabinet') return load(id, by, form);
  }
  /** record the usual instruments in the background, a little at a time, the ones for the title first */
  warm() {
    void need([...Object.keys(CUES.title.seats), ...Object.keys(TITLES.opening.seats), 'pizz', 'pedal', 'glock', 'glass'], false);
  }
  /**
   * The score. `A.music('sad')` changes at the next bar line, `A.music(null, 2)` dies away over two seconds, `A.music('dread', { at: 'now' })` does not wait.
   * A number is the old way of saying it: how long the old cue takes to die away (0.6 or less: now; 1.5 or less: at the next beat). Asking again for the cue that runs changes nothing;
   * if it was resting between two visits, it comes back
   */
  override music(n: string | null, f: number | MusicOptions = 1.6) {
    const o: MusicOptions = typeof f === 'number' ? { fade: f, at: f <= 0.6 ? 'now' : f < 1.5 ? 'beat' : 'bar' } : f;
    if (!this.c) {
      this.want.music = n || undefined;
      return;
    }
    if (n && !this.CUES[n] && !RECORDS[n]) {
      console.warn('[music] no cue called', n);
      n = null;
    }
    if (n && this.playing === n && !this.waiting) return void this.on?.wake();
    if (n && this.waiting?.n === n) return;
    const now = this.now(),
      t = this.moment(o.at, now);
    /* into silence: it starts to die away at once. Into another cue: the old one plays up to the change and rings out */
    this.leave(t, o.fade ?? 1.6, n ? t : now + 0.02);
    this.waiting = null;
    if (!n) return;
    const r = RECORDS[n];
    if (r) {
      this.record = { n, t: this.song(r.song, { form: r.form, v: r.v, medium: 'air', again: !o.once && n === 'waltz', late: Math.max(0, t - now) }) };
      return;
    }
    const q = this.CUES[n];
    if (q.tune) this.last = n;
    if (ready(Object.keys(q.seats))) this.start(n, q, t, o);
    else {
      const w = (this.waiting = { n, o });
      void need(Object.keys(q.seats)).then(() => {
        if (this.waiting !== w || !this.c) return;
        this.waiting = null;
        this.start(n, q, this.now() + 0.05, o);
      });
    }
  }
  private moment(at: MusicOptions['at'], now: number) {
    if (typeof at === 'number') return now + Math.max(0.03, at);
    const s = this.on;
    if (at === 'now' || !s || s.state === 'over' || s.state === 'rest') return now + 0.04;
    const b = s.line(now, at ?? 'bar');
    /* nobody waits longer than two and a half seconds for a bar line */
    return b - now > 2.5 ? s.line(now, 'beat') : b;
  }
  private leave(t: number, fade: number, from = t) {
    if (this.on) {
      this.on.leave(t, fade, from);
      this.old.push(this.on);
      this.on = null;
    }
    this.record?.t.stop(Math.max(0.1, fade));
    this.record = null;
  }
  private start(name: string, q: Cue, at: number, o: MusicOptions) {
    const d = this.desk();
    this.on = new Stage(this.c, d.dry, d.wet, name, q, { at, seed: ++this.seed, once: o.once, loop: o.loop, from: o.from });
  }
  /** play the cue's own ending from the next bar line. Returns the seconds until its last chord (0 if nothing is playing) */
  finish(): number {
    this.waiting = null;
    if (this.record) {
      this.record.t.stop(3);
      this.record = null;
      return 0;
    }
    return this.c && this.on ? this.on.finish(this.now()) : 0;
  }
  /** seconds until the next bar line of whatever is playing: the score, or else a song. Never more than `max`; 0 if there is no music */
  beat(max = 2.5): number {
    if (!this.c) return 0;
    const now = this.now(),
      s = this.on;
    if (s && (s.state === 'play' || s.state === 'end')) {
      const t = s.line(now) - now;
      return t <= max ? t : Math.min(max, s.line(now, 'beat') - now);
    }
    for (const t of this.tunes) {
      const b = t.on ? (t.bar?.() ?? 0) : 0;
      if (b > 0.03) return b <= max ? b : 0;
    }
    return 0;
  }
  /**
   * Something happens, and the score says so in the key it is playing in: 'fright' and 'caught' at once, 'found', 'safe' and 'home' on the next beat.
   * 'wrong' is the lamplighter's signature: the five bells with a last note that is not right. 'goodnight' is the end of the theme, two bars for the two words of the game's name.
   * 'home' belongs to episode eight, and so do its two halves: 'ask' stops before the last note, 'answer' is the last note. Returns the seconds until it is heard
   */
  hit(k: HitName, v = 1): number {
    const h = HITS[k];
    if (!this.c) return 0;
    const now = this.now(),
      s = this.on && this.on.state === 'play' ? this.on : null,
      t = h.when === 'beat' && s ? s.line(now, 'beat') : now + 0.02,
      key = s && !HOME.includes(k) ? chord(s.cue.key).r : 9,
      up = mod(key - 9 + 6, 12) - 6;
    const go = (t: number) => {
      const x = this.strokes();
      for (const [who, q, m, d, w] of h.notes) x.note(who, t + q, m + up, d, w * v);
      for (const [what, q, w, r] of h.drums ?? []) x.strike(what, t + q, w * v, r ?? 1);
    };
    const l = [...new Set(h.notes.map((x) => x[0] as string)), 'hits'];
    if (ready(l)) go(t);
    else void need(l).then(() => this.now() - now < 0.6 && go(this.now() + 0.02));
    if (h.when === 'now' && k !== 'answer') this.hole = now + h.len * 0.6;
    return t - now;
  }
  /** a stage without a cue, for single notes */
  private strokes() {
    if (!this.extra) {
      const d = this.c!.createGain(),
        w = this.c!.createGain();
      d.connect(this.bus.music);
      w.connect(this.bus.musicRev);
      this.extra = new Stage(
        this.c,
        d,
        w,
        'strokes',
        { bpm: 100, beats: 4, key: 'Am', form: '', ch: {}, seats: { hits: [1] }, bar() {}, v: 1.1 },
        { at: Infinity },
      );
    }
    return this.extra;
  }
  /** a guard, 0..1: how sure he is that somebody is there. Call it every frame; it never sounds as bad as the lamplighter */
  guard(m: number) {
    this.watch = Math.max(this.watch, clamp(m || 0));
  }
  // ---- songs that people in the story can hear
  /**
   * Put a record on. `p`: it comes from there; without it, it is in your ears. `medium`: what it is played on ('am', 'tape', 'jukebox', 'speaker', 'drivein', 'hall', 'gym', 'cabinet' ..).
   * `from`, `to`: parts of the song ('C') or a beat. `again`: round and round. `by`: somebody else plays it. The score steps back while a song is near
   */
  song(id: string, o: TuneOptions = {}): Tune {
    const S = SONGS[id];
    if (!S) throw new Error('no song ' + id);
    const t: Tune = S.style === 'cabinet' ? new Machine(this, id, { again: true, ...o }) : new Recorded(this, id, o);
    return this.play(t);
  }
  private play<T extends Score['tunes'][number]>(t: T): T {
    this.tunes.push(t);
    return t;
  }
  /** every radio in town: `A.radio([..places], { list: 'night' })`. One broadcast, the three nearest radios are heard. Two calls with the same list are on the same second */
  radio(at: THREE.Vector3[], o: RadioOptions = {}): Radio {
    return this.play(new Broadcast(this, at, o));
  }
  /** the porches of episode eight: people fall in one after the other on Linnea's refrain, then the record itself. `who`: the names of those who will come, in order, so that their music is ready */
  porches(who?: string, late = 0.1): Porches {
    if (this.c) void this.load('porches', who);
    return this.play(new Refrain(this, 'linnea', 'C', late));
  }
  /** eight machines at these places, silent until they are woken, all on one clock */
  eight(at: THREE.Vector3[]): Eight {
    return this.play(new Chorus(this, at));
  }
  // ---- the frame around an episode
  /** the opening titles: 36 seconds, or 12. Cut the picture to `hits`; draw by `t()` */
  opening(short = false): Opening {
    const hits = short ? OPENING_SHORT : OPENING,
      at = (w: TitleHit['what']) => hits.find((h) => h.what === w)!.t,
      len = at('end'),
      self = this,
      /* the first bell on the clock of the music, without the jump it makes when the sound comes on; and on the clock of the game, in case the other one stands still: no pictures without a loudspeaker would be a poor joke */
      age = () => this.now() - this.jump;
    let t0 = Infinity,
      g0 = Infinity,
      black = false;
    const bell = (late: number) => {
        t0 = age() + late;
        g0 = this.still + late;
      },
      t = () => (t0 < Infinity ? Math.max(age() - t0, this.still - g0 - 1.5) : -1);
    if (this.c) {
      this.leave(this.now() + 0.02, 0.3);
      const names = Object.keys(TITLES.opening.seats),
        n = short ? 'short' : 'opening',
        mine = (this.waiting = { n, o: {} }),
        go = () => {
          if (t0 < Infinity) return;
          bell(0.1);
          /* somebody has asked for other music in the meantime: then the pictures are silent */
          if (this.waiting !== mine) return;
          this.waiting = null;
          this.start(n, TITLES[n], this.now() + 0.1, {});
        };
      if (ready(names)) go();
      else {
        void need(names).then(go);
        /* nobody waits for an orchestra for more than four seconds: then the pictures start, and it comes in when it is there */
        setTimeout(go, 4000);
      }
    } else bell(0.1);
    return {
      hits,
      len,
      t,
      skip() {
        if (black || t() > at('fourth')) return Math.max(0, at('name') - t());
        black = true;
        bell(0.05 - at('fourth'));
        if (self.c) {
          const now = self.now();
          self.waiting = null;
          self.leave(now + 0.02, 0.15);
          self.start('skip', TITLES.skip, now + 0.05, {});
        }
        return 0.05 + at('name') - at('fourth');
      },
      get done() {
        return t() >= len;
      },
    };
  }
  /**
   * The closing card: one bell for each kind of thing there was to find (tapes, cards, belongings, the loon, the lamp), 0.6 s apart. What was found rings, what was not is only the knock of a key.
   * If all five ring, strings answer. Then a quiet bed until somebody calls `A.music`. Returns the seconds until the fifth
   */
  five(got: boolean[]): number {
    if (!this.c) return 2.5;
    const now = this.now(),
      t = now + 0.12,
      all = got.length >= 5 && got.every(Boolean),
      B = [69, 76, 74, 71, 72];
    this.waiting = null;
    this.leave(now + 0.03, 0.8);
    const go = () => {
      const x = this.strokes(),
        late = Math.max(0, this.now() + 0.05 - t);
      B.forEach((m, i) => {
        const q = t + late + i * 0.6;
        if (got[i]) {
          /* the fourth and the fifth are neighbors: one stops when the other comes. And where one is missing, all of them stop: there is a hole, and a hammer on a hand */
          const gap = got.indexOf(false, i),
            next = i === 3 && got[4],
            d = next ? 0.6 : gap < 0 ? 5 : (gap - i) * 0.6 - 0.05,
            rel = next || gap < 0 ? undefined : 0.05;
          x.note('bell', q, m, d, 1.1, 0, rel);
          x.note('celesta', q, m + 12, Math.min(d, 3), 1, 0, rel);
          x.note('felt', q, m - 12, Math.min(d, 3), 0.6, 0, rel);
        } else x.strike('key', q, 1.7, 1 + i * 0.02);
      });
      if (!all) return;
      /* what the town says to that */
      const a = t + late + 5 * 0.6,
        b = 0.6;
      for (const [q, m, d] of [
        [0, 72, 2],
        [2, 79, 1],
        [3, 77, 2],
        [5, 74, 1],
        [6, 76, 5],
      ]) {
        x.note('strings', a + q * b, m, d * b * 1.05, 1.1);
        x.note('strings', a + q * b, m - 12, d * b * 1.05, 0.8);
        x.note('glock', a + q * b, m + 12, 1, 0.5);
      }
      for (const [q, l, d] of [
        [0, [41, 53, 57, 60], 3],
        [3, [43, 55, 59, 65], 3],
        [6, [36, 55, 60, 64], 5],
      ] as [number, number[], number][])
        l.forEach((m, i) => x.note(i ? 'pad' : 'bass', a + q * b, m, d * b, i ? 0.8 : 1));
    };
    const l = ['bell', 'celesta', 'felt', 'hits', ...(all ? ['strings', 'glock', 'pad', 'bass'] : [])];
    if (ready(l)) go();
    else void need(l).then(go);
    this.music('card', { at: 0.12 + (all ? 3 + 11 * 0.6 : 3.6), fade: 1.2 });
    return 0.12 + 4 * 0.6;
  }
  /** 'previously': the last cue of the episode before, on a felt piano alone, on an old tape. Without a name it is the last one that was heard */
  previously(name = this.last) {
    const q = this.CUES[name];
    if (!this.c || !q?.tune) return;
    const t = this.moment('beat', this.now()),
      w = (this.waiting = { n: 'previously', o: {} });
    this.leave(t, 1.2);
    void need(['felt']).then(() => {
      if (this.waiting !== w) return;
      this.waiting = null;
      this.start('previously', remembered(q), Math.max(t, this.now() + 0.05), {});
    });
  }
  // ---- the clock
  /** called every frame by the sound system */
  protected override seq() {
    const c = this.c!;
    if (c.state !== 'running') return;
    const now = c.currentTime,
      dt = clamp(now - this.clock, 0, 0.5);
    this.clock = now;
    // ---- danger
    this.watched = Math.max(this.watch, this.watched - dt * 2);
    this.watch = 0;
    const goal = Math.max(clamp(this.tension || 0), 0.55 * this.watched);
    this.hot += clamp(goal - this.hot, -dt / 4, dt / 0.6);
    // ---- songs, and how near the nearest is
    const L = c.listener,
      e = L.positionX ? this.ear.set(L.positionX.value, L.positionY.value, L.positionZ.value) : this.ear;
    const near = this.sing(now, e);
    if (this.record && !this.record.t.on) this.record = null;
    // ---- the score
    if (this.side) {
      /* twelve decibels, unless there is something worse about than two pieces of music */
      let k = Math.max(1 - 0.75 * clamp(near * 1.6), clamp(this.hot * 1.4 - 0.2));
      if (now < this.hole) k *= 0.35;
      if (Math.abs(k - this.side.now) > 0.015) {
        for (const g of [this.side.dry, this.side.wet]) g.gain.setTargetAtTime(k, now, k < this.side.now ? 0.12 : 0.5);
        this.side.now = k;
      }
    }
    this.on?.tick(now, AHEAD, this.hot);
    for (const s of this.old) s.tick(now, AHEAD, this.hot);
    this.extra?.tick(now, AHEAD, 1);
    if (this.on?.done(now)) this.on = null;
    if (this.old.length) this.old = this.old.filter((s) => !s.done(now));
    if (now > this.swept + 20) {
      this.swept = now;
      tidy([...Object.keys(this.on?.cue.seats ?? {}), 'felt', 'kantele', 'glass', 'celesta', 'bell', 'strings'] as Inst[]);
    }
  }
  private swept = 0;
  /** all songs, radios and machines, one step. How near the nearest is, 0..1 */
  private sing(now: number, ear: THREE.Vector3) {
    let near = 0;
    for (const t of this.tunes) {
      t.tick(now, ear);
      if (t.on) near = Math.max(near, t.near(ear.x, ear.y, ear.z));
    }
    if (this.tunes.some((t) => !t.on)) this.tunes = this.tunes.filter((t) => t.on);
    return near;
  }
}
