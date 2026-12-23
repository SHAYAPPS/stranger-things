import * as THREE from 'three';
import { clamp, damp } from './util';
import { E, settings } from './engine';
import type { World } from './world';
import { Air, PLACES, SAME } from './sound/air';
import { Counting, type CountO } from './sound/count';
import { Devices } from './sound/device';
import { door, Phone, type DoorKind, type DoorWhat } from './sound/doors';
import { Ears, Playback, type Take } from './sound/ears';
import { air, behind, Near } from './sound/emit';
import { Going, type Loop, type LoopO } from './sound/going';
import { Oven } from './sound/loom';
import { LOOPS } from './sound/loops';
import { FX } from './sound/fx';
import { Desk, type Bus } from './sound/mix';
import { outside } from './sound/places';
import { Rooms } from './sound/rooms';
import { Glass, type GlassO } from './sound/glass';
import { LampSound } from './sound/lamp';
import { asked } from './sound/asked';
import { furnish } from './sound/things';
import { BELLS, hz, OWN_NOTE, roomFor, Syn, warm, type Node_ } from './sound/syn';
import { floorOf, step, type Shoe } from './sound/steps';
import { STEPTRIM, TRIM } from './sound/trims';
import { Talk, type SayO } from './sound/talk';
import type { BodyNoise } from './sound/voice';
import { keep, player, snap } from './sound/wake';
import { Walls } from './sound/walls';
import { WheelSound } from './sound/wheels';
import { Words } from './sound/words';
export { BELLS, hz, OWN_NOTE, type Node_ } from './sound/syn';
export { voiceOf, takes, printFor, PRINTS, type Print } from './sound/voice';
export type { SayO } from './sound/talk';
export { spell, utter, type Counting, type CountO } from './sound/count';
export type { Take, Playback } from './sound/ears';
export type { Glass, GlassO } from './sound/glass';
export type { DoorKind, DoorWhat, Phone } from './sound/doors';
/* Everything you hear is synthesised. This file is the sound system; what it plays is in src/core/sound/, the music in score.ts. */
type O = {
  p?: THREE.Vector3;
  v?: number;
  r?: number;
  bus?: Bus;
  rev?: number;
  ref?: number;
  /** nothing above so many hertz */ dull?: number;
  /** so many seconds from now */ late?: number;
  /** whose it is, for things that have a note for each of them */ who?: string;
  /** it comes off a cassette: a roof, a rumble less, a little dirt */ tape?: boolean;
};
export type { Loop } from './sound/going';
export type { Noise, NoiseO } from './sound/emit';
/** these belong to the menus and are heard while the game stands still */
const UI = new Set(['ui', 'uiok', 'uiback', 'uino', 'slide', 'tab', 'pause', 'unpause', 'saved']);
export class Sound extends Syn {
  declare c: AudioContext | null;
  /** the mixing desk, see sound/mix.ts */ mix!: Desk;
  out!: GainNode;
  bus: Record<string, GainNode> = {};
  /** the big room of the bells and the score */ rev!: ConvolverNode;
  revIn!: GainNode;
  deep = 0;
  protected dv = 0;
  muted = false;
  cue: { n: string; g: GainNode; next: number; i: number; f: (i: number, t: number, g: GainNode, b: number) => void; b: number } | null = null;
  tension = 0;
  /** not used any more: who steps back stands in sound/mix.ts */ protected dip: GainNode[] = [];
  private spoke = -9;
  private banged = -9;
  protected steps = 0;
  want: { amb?: string; music?: string } = {};
  off = false;
  sysVoice = false;
  /** the echo of the place you are in, see sound/rooms.ts */ room: Rooms | null = null;
  /** where a sound goes that a room answers to */
  get roomIn(): GainNode {
    return this.bus.room;
  }
  /** the sound of the place you are in, and of what is outside while you are in a house: sound/air.ts */ readonly here = new Air(this);
  readonly beyond = new Air(this);
  readonly dev = new Devices(this);
  readonly talk = new Talk(this);
  /** what the browser gives us as soon as a finger or a key allows it */ private ctx: AudioContext | null = null;
  private open() {
    if (this.ctx || this.off) return this.ctx;
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    if (!AC) return null;
    try {
      this.ctx = new AC({ latencyHint: 'interactive' });
    } catch {
      return null;
    }
    keep(this.ctx, () => this.off);
    return this.ctx;
  }
  /** sound may be made from now on. Needs a press of a key or a finger, or the browser keeps quiet */
  unlock() {
    if (this.off || !this.open()) return;
    if (this.ctx!.state !== 'running' && !document.hidden) this.ctx!.resume().catch(() => {});
    if (this.c) return;
    this.c = this.ctx;
    const c = this.c!;
    this.rev = c.createConvolver();
    this.rev.buffer = roomFor(c);
    this.revIn = c.createGain();
    this.revIn.connect(this.rev);
    this.mix = new Desk(c, this.revIn);
    this.out = this.mix.out;
    this.bus = this.mix.bus;
    this.rev.connect(this.gain(this.out, 0.55));
    this.room = new Rooms(c, this.bus.room, this.mix.roomBack);
    this.noises();
    this.levels();
    for (const l of this.going) l.begin();
    if (this.want.amb) {
      const a = this.want.amb;
      this.want.amb = undefined;
      this.amb(a);
    }
    if (this.want.music) {
      const m = this.want.music;
      this.want.music = undefined;
      this.music(m);
    }
  }
  private woken = false;
  /**
   * The first press on the first screen: the snap of a switch, a bulb that takes its time, its hum, the first moth on the glass, the night that opens on the
   * left and then on the right, and the theme, whose first bell comes together with the name (`name` seconds after the press). True if anything can be heard.
   * The place outside is whatever `A.amb` has been told before. Another press only makes sure that everything runs
   */
  async wake(o: { name?: number; music?: string } = {}): Promise<boolean> {
    const from = performance.now(),
      first = !this.woken,
      c = this.open();
    if (!c) return false;
    this.woken = true;
    player();
    const runs = Promise.race([c.resume().then(() => true), new Promise<boolean>((r) => setTimeout(() => r(c.state === 'running'), 900))]).catch(
      () => false,
    );
    if (first) snap(c, 0.75 * settings.sfx * ((settings as any).loud ?? 1));
    /* everything else can wait until the switch has been heard */
    await runs;
    const gone = () => (performance.now() - from) / 1000;
    if (first) this.here.opens(c.currentTime + Math.max(0, 1.6 - gone()));
    this.unlock();
    const hears = () => c.state === 'running' && !this.off && ((settings as any).loud ?? 1) > 0.02 && (settings.sfx > 0.02 || settings.voice > 0.02);
    if (!first || c.state !== 'running') return hears();
    this.sfx('bulbping', { v: 0.8, rev: 0.05 });
    const hum = this.loop('hum', { v: 0 });
    hum.vol(0.1, 0.5);
    setTimeout(() => hum.vol(0.05, 1.5), 3000);
    setTimeout(() => hum.stop(1.2), 9000);
    this.sfx('moth', { late: Math.max(0.3, 1.05 - gone()), v: 1.3 });
    this.sfx('moth', { late: 3.7, v: 0.7, r: 1.15 });
    this.music(o.music ?? 'title', { fade: 0.2, at: Math.max(0.05, (o.name ?? 1.4) - gone()) } as any);
    return hears();
  }
  /** the sliders have moved */
  levels() {
    if (this.c) this.mix.levels(this.muted);
  }
  /** noises, materials, the big room: worked out before anybody needs them */ private stocked = false;
  frame(dt: number, cam: THREE.Camera, deep: boolean) {
    const c = this.c;
    if (!this.stocked) this.stocked = warm(c ? 1.5 : 3);
    this.talk.frame(dt);
    for (const x of this.live) (x as any).dead || (x as any).on === false ? this.live.delete(x) : x.step(dt);
    this.words.frame(dt);
    if (!c) return;
    this.dev.tidy(c.currentTime);
    const L = c.listener,
      p = this.head.copy(cam.position),
      m = cam.matrixWorld.elements;
    this.stands = E.world;
    if (L.positionX) {
      L.positionX.value = p.x;
      L.positionY.value = p.y;
      L.positionZ.value = p.z;
      L.forwardX.value = -m[8];
      L.forwardY.value = -m[9];
      L.forwardZ.value = -m[10];
      L.upX.value = m[4];
      L.upY.value = m[5];
      L.upZ.value = m[6];
    } else (L as any).setPosition?.(p.x, p.y, p.z);
    this.dv = damp(this.dv, deep ? 1 : 0, 3, dt);
    this.mix.water(Math.max(this.dv, 0.8 * this.lamp.inside));
    if (this.talk.loud) this.spoke = c.currentTime;
    this.mix.makeRoom(this.spoke, this.banged);
    this.seq();
    this.room?.tick();
    this.lamp.frame(dt, p);
    this.ears.frame(dt, cam);
    this.wheels.frame(dt);
    this.around(dt, p);
    this.near.frame(dt, p);
  }
  private look = 0;
  /** what goes on in this place, and in front of its door */
  private around(dt: number, ear: THREE.Vector3) {
    const t = this.c!.currentTime,
      quiet = this.muted || t < this.spoke + 1 || t < this.banged || this.lamp.hush > 0.3;
    this.here.hush(this.lamp.hush);
    this.beyond.hush(this.lamp.hush);
    this.here.tick(t, ear, quiet);
    this.beyond.tick(t, ear, quiet);
    if ((this.look -= dt) > 0) return;
    this.look = 0.25;
    if (this.here.name) this.here.set(this.here.name, 0.9, -99, this.near.own);
    if (this.beyond.name && E.world) this.beyond.behind(this.walls.look(E.world as World, ear));
  }
  /** where the listener is */ readonly head = new THREE.Vector3();
  /** and in which level: in the first moment of a new one nobody knows yet how far away anything is */ private stands: unknown;
  readonly walls = new Walls();
  /** what is left of a sound at `p`, 0 to 1: the same sum that the panner does */
  reach(p: THREE.Vector3, ref = 2.4) {
    return ref / (ref + 1.15 * (Math.max(ref, this.head.distanceTo(p)) - ref));
  }
  // ---- building blocks
  node(o: O): Node_ {
    const c = this.c!,
      g = c.createGain();
    let dull = o.dull,
      v = o.v ?? 1;
    /* it is over there: the air takes some of the treble, a wall takes most of everything */
    if (o.p && dull === undefined) {
      const k = this.walls.between(E.world as World, this.head, o.p);
      dull = Math.min(air(this.head.distanceTo(o.p)), behind(k));
      v *= 1 - 0.62 * k;
      if (dull > 9000) dull = undefined;
    }
    g.gain.value = v;
    let last: Node_ = o.tape ? this.tape(g) : g;
    if (dull && dull < 17000) {
      const f = this.c!.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = dull;
      f.Q.value = 0.5;
      last.connect(f);
      last = f;
    }
    if (o.p) {
      const p = c.createPanner();
      p.panningModel = 'equalpower';
      p.distanceModel = 'inverse';
      p.refDistance = o.ref ?? 2.4;
      p.rolloffFactor = 1.15;
      p.positionX.value = o.p.x;
      p.positionY.value = o.p.y;
      p.positionZ.value = o.p.z;
      last.connect(p);
      last = p;
    }
    last.connect(this.bus[o.bus || 'sfx']);
    if (o.rev) {
      /* what belongs into a big space (bells, loons, scares) gets the hall. Everything gets an answer from the room it is in, and the further away it is the more */
      if (o.bus === 'music') last.connect(this.gain(this.bus.musicRev, o.rev));
      else {
        if (o.rev > 0.55) last.connect(this.gain(this.bus.hall, o.rev));
        const back = o.rev > 0.55 ? 0.55 : 0.25 + 1.5 * o.rev;
        (o.p ? g : last).connect(this.gain(this.bus.room, Math.min(1, back) * (o.p ? Math.sqrt(this.reach(o.p, o.ref ?? 2.4)) : 1)));
      }
    }
    return g;
  }
  /** moves a fader without a click, in about `k` seconds */
  glide(p: AudioParam, v: number, k = 0.3) {
    const t = this.c?.currentTime ?? 0;
    if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t);
    else p.cancelScheduledValues(t);
    p.setTargetAtTime(v, t, Math.max(0.004, k * 0.5));
  }
  // ---- one-shots
  /**
   * Plays one of the effects in sound/fx/. p is where, v how loud (1 is as loud as that thing should be), r its pitch or size: 2 is an octave higher.
   * An unknown name makes a small tick and is reported once
   */
  sfx(n: string, o: O = {}) {
    const c = this.c,
      x = FX[n];
    if (x) this.words.heard(n, x[0], o.v, o.p);
    if (!c || c.state !== 'running') return;
    if (!x) {
      this.unknown('effect', n);
      if (n !== 'click') this.sfx('click', o);
      return;
    }
    let r = Number.isFinite(o.r) ? Math.min(12, Math.max(0.05, o.r!)) : 1;
    if (n === 'bikebell' && o.who && OWN_NOTE[o.who]) r = hz(OWN_NOTE[o.who]) / hz(OWN_NOTE.june);
    /* every find plays the next of the five notes */
    if (n === 'find' && o.r === undefined) r = hz(BELLS[this.finds++ % 5]) / hz(BELLS[0]);
    /* nobody could hear it: nothing is made */
    if (o.p && !x[3] && this.stands === E.world && x[0] + 20 * Math.log10(Math.max(1e-6, (o.v ?? 1) * this.reach(o.p, o.ref ?? 2.4))) < -64) return;
    /* it has a floor under it like everybody else; and nobody needs to hear the whole of its cry twice */
    if (n === 'lampstep' && o.p && E.world) this.step((E.world as World).foot(o.p), 0, o.p, 0.55 * (o.v ?? 1), { shoe: 'cane' });
    const v = Math.max(0, Number.isFinite(o.v) ? o.v! : 1) * (n === 'lamphunt' && o.p ? this.lamp.cry() : 1);
    /* the creature cries by itself when it begins to run, and many a scene asks for it in the same moment: that is one cry, the louder of the two */
    if (n === 'lamphunt') {
      const k = v * (o.p ? 0.7 * this.reach(o.p, o.ref ?? 2.4) : 1),
        q = this.cried;
      if (c.currentTime < q.t + 0.4) {
        if (k <= q.v) return;
        if (q.d) this.glide(q.d.gain, 0, 0.03);
      }
      this.cried = { t: c.currentTime, v: k };
    }
    const t = c.currentTime + 0.005 + Math.max(0, o.late ?? 0),
      d = this.node({ rev: x[1], bus: UI.has(n) ? 'ui' : undefined, ...o, v: v * (TRIM[n] ?? 1) });
    if (n === 'ring') this.held = d;
    if (n === 'lamphunt') this.cried.d = d as GainNode;
    /* bells, scares and crashes: for a moment nothing else matters */
    if (x[3] && v > 0.4) this.banged = c.currentTime + 0.8;
    /* what has very many parts is worked out once, and is one source from then on */
    if (x[4]) {
      const b = this.oven.get('fx ' + n, { L: x[4], lv: 0, once: true, f: (S) => x[2](S, S.out, 0.004, 1, S.r) });
      if (b) {
        const s = c.createBufferSource();
        s.buffer = b;
        s.playbackRate.value = r * this.rand(0.994, 1.006);
        s.connect(d);
        s.start(t);
        s.onended = () => d.disconnect();
        return;
      }
    }
    x[2](this, d, t, r, this.r);
  }
  private cried: { t: number; v: number; d?: GainNode } = { t: -9, v: 0 };
  private held?: Node_;
  /** somebody has picked it up: the bell of the telephone stops at once */
  cut(_n = 'ring') {
    const g = (this.held as GainNode | undefined)?.gain;
    if (g) this.glide(g, 0, 0.03);
  }
  /** what a cassette does to it. Gives back where it comes out */
  tape(from: Node_): Node_ {
    const c = this.c!,
      f = (type: BiquadFilterType, hz: number, q: number, db = 0) => {
        const x = c.createBiquadFilter();
        x.type = type;
        x.frequency.value = hz;
        x.Q.value = q;
        x.gain.value = db;
        return x;
      },
      a = f('highpass', 170, 0.7),
      b = f('peaking', 1300, 0.8, 4),
      d = f('lowpass', 4600, 0.6);
    from.connect(a);
    a.connect(b);
    b.connect(d);
    return d;
  }
  /**
   * A door does something: `A.door('screen', 'shut', p)`. Kinds: wood heavy metal glass screen sauna shop car truck cupboard locker fridge gate hatch garage;
   * what: open shut rattle (locked) thump (somebody is behind it) burst
   */
  door(kind: DoorKind | string, what: DoorWhat = 'open', p?: THREE.Vector3, v = 1, r = 1) {
    door(this, kind, what, p, v, r);
  }
  /** a telephone rings, two seconds on and four off, until somebody `pick()`s it up or whoever calls gives up (`stop()`). `times`: after so many rings; `each(n)`: at every ring */
  phone(p?: THREE.Vector3, o: { v?: number; r?: number; ref?: number; times?: number; each?: (n: number) => void } = {}): Phone {
    const x = new Phone(this, { p, ...o });
    this.live.add(x);
    return x;
  }
  /** a drinking glass that hears its own note: `const g = A.glass({ p }); g.sing(0.9, 0)` while somebody holds it. `g.k` is how far it swings, `g.crack()` */
  glass(o: GlassO = {}): Glass {
    const x = new Glass(this, o);
    this.live.add(x);
    return x;
  }
  /** what the headphones hear: aim, label, focus, needle, take(sec). See sound/ears.ts */ readonly ears = new Ears(this);
  /** June puts them on, or takes them off: the world steps back, and what she points at comes near */
  headphones(on: boolean): Ears {
    this.ears.set(on);
    return this.ears;
  }
  /** a take is played back, out of a cassette recorder at `p` */
  playback(t: Take, o: { p?: THREE.Vector3; v?: number; ref?: number; again?: boolean } = {}): Playback {
    const x = new Playback(this, t, o);
    this.live.add(x);
    return x;
  }
  /** the bicycle you sit on: sound/wheels.ts */ readonly wheels = new WheelSound(this);
  /** words for sounds: sound/words.ts */ readonly words = new Words(this);
  /** who puts them on the glass. The interface sets this */ captions: (text: string, p?: THREE.Vector3) => void = () => {};
  /** the next find rings with the next of the five notes. An episode begins with the first */ finds = 0;
  /** everything there is, by name: for tests and for the sandbox. fx: how loud each is meant to be, and whether everything else steps back for it */
  get names() {
    return {
      loops: Object.fromEntries(Object.entries(LOOPS).map(([k, x]) => [k, [x.lv, x.near ?? 1] as [number, number]])),
      fx: Object.fromEntries(Object.entries(FX).map(([k, x]) => [k, [x[0], !!x[3]] as [number, boolean]])),
      places: Object.keys(PLACES),
      same: Object.keys(SAME),
      floors: Object.keys(STEPTRIM),
      asked: asked(),
    };
  }
  private told = new Set<string>();
  private unknown(k: string, n: string) {
    if (this.told.has(k + n)) return;
    this.told.add(k + n);
    console.warn(`[sound] no ${k} called "${n}" (docs/handbook/sound.md has the names)`);
  }
  /** what somebody has on their feet instead of what the cast says, until it is taken off again: `A.shoes.toby = 'socks'` */ readonly shoes: Record<
    string,
    Shoe | undefined
  > = {};
  /**
   * One footstep on a floor (sound/steps.ts). `run` 0 is a walk, 1 as fast as they can; `p` where, nothing for the one who is played; `w` how loud.
   * `o.who` and `o.shoe` say what is on the foot
   */
  step(surface: string, run: number, p?: THREE.Vector3, w = 1, o: { who?: string; shoe?: Shoe; size?: number } = {}) {
    const c = this.c;
    if (!c || c.state !== 'running') return;
    run = clamp(run);
    const f = floorOf(surface),
      shoe = this.shoes[o.who ?? ''] ?? o.shoe ?? 'sneaker',
      v = (0.3 + run * 0.17) * w * (STEPTRIM[f] ?? 1) * 2.4;
    if (p && v * this.reach(p, 3) < 0.012) return;
    step(this, this.node({ p, v, rev: 0.14, ref: 3 }), c.currentTime + 0.003, f, shoe, run, o.size ?? 1, this.steps++ % 2 > 0);
  }
  // ---- loops
  /** everything that is going on */ readonly going = new Set<Going>();
  readonly oven = new Oven(this);
  /** something that goes on until it is stopped: see sound/loops.ts for the names */
  loop(n: string, o: LoopO = {}): Loop {
    if (n === 'counting') return this.counting(o.from ?? 1, o as CountO);
    if (!LOOPS[n]) {
      this.unknown('loop', n);
      n = 'hum';
      o = { ...o, v: (o.v ?? 1) * 0.1 };
    }
    const l = new Going(this, n, o);
    this.going.add(l);
    l.begin();
    return l;
  }
  /** things in the level that make their own noise */ readonly near = new Near(this);
  /** when nothing has to be worked out any more */
  ready() {
    return this.oven.ready();
  }
  /**
   * Where you are: a name from sound/air.ts. A house keeps a little of what is in front of its door; the time of day and the rain are read from the light of
   * the level, so that `town` at dusk sounds like dusk
   */
  amb(n: string) {
    if (!this.c) {
      this.want.amb = n;
      return;
    }
    const w = E.world as World | undefined;
    if (w) furnish(w);
    n = outside(SAME[n] ?? n, w);
    if (!PLACES[n]) {
      this.unknown('place', n);
      n = 'silence';
    }
    const p = PLACES[n],
      out = p.out || !w || p.room === 'none' ? '' : outside('', w);
    if (n === this.here.name && out === this.beyond.name) return;
    this.here.set(n, 0.9, -99, this.near.own);
    /* through a wall only the loudest of it is left */
    this.beyond.set(out, 0.9, -43);
    this.room?.set(p.room);
  }
  /** the name of the place that is heard */
  get spot() {
    return this.here.name;
  }
  /** the thing that stands like a street lamp and is none: sound/lamp.ts */ readonly lamp = new LampSound(this);
  /**
   * Something happens somewhere around you, nobody knows where: `lv` is how loud it arrives (LUFS), `far` how far away it sounds in metres.
   * `@cough`, `@sneeze`, `@laugh` ... is somebody you do not see
   */
  somewhere(n: string, lv: number, far: number, r: number, ear: THREE.Vector3, hz = 20000) {
    const a = this.rand(0, Math.PI * 2),
      p = new THREE.Vector3(ear.x + Math.sin(a) * far, ear.y + this.rand(-0.3, 0.6) * Math.min(4, far * 0.3), ear.z + Math.cos(a) * far);
    if (n[0] === '@') {
      if (this.speaks)
        this.talk.body(n.slice(1) as BodyNoise, r, { pos: p, v: Math.pow(10, (lv + 18) / 20) * Math.pow(Math.max(1, (4 + 0.7 * (far - 4)) / 4), 1) });
      return;
    }
    /* the panner is told that this far is where the sound is as loud as it should be */
    this.sfx(n, { p, ref: far, v: Math.pow(10, (lv + 3 - (FX[n]?.[0] ?? -30)) / 20), r, bus: 'amb', dull: Math.min(hz, air(far)) });
  }
  /** the score lives in score.ts, which builds on this class */
  music(_n: string | null, _fade: any = 1.6) {}
  protected seq() {}
  /** everything makes room for a line of `dur` seconds, and the music stays back until nobody has said anything for two and a half: it must not pump between lines */
  protected stepBack(dur: number) {
    if (!this.c) return;
    this.spoke = Math.max(this.spoke, this.c.currentTime + dur);
    this.mix.makeRoom(this.spoke, this.banged);
  }
  /**
   * Somebody small counts, out of a loudspeaker: `const c = A.counting(4006, { p, v: 0.4 })`. `c.n`, `c.text` ("Four thousand and six."), `c.amp` for a needle
   * (all of them without any sound as well), `c.breakOff()` stops in the middle of the next number, `c.stop()` at once. `loses: true` gets it wrong on purpose
   */
  counting(from: number, o: CountO = {}): Counting {
    const c = new Counting(this, from, o);
    this.live.add(c);
    return c;
  }
  /** what has a clock of its own and goes on without any sound: whoever counts, a telephone, a glass, a tape */ private live = new Set<{
    step(dt: number): void;
  }>();
  // ---- voices, see sound/voice.ts
  get speaks() {
    return !!this.c && this.c.state === 'running' && settings.voice >= 0.02 && !this.muted;
  }
  voiceOut(pos: THREE.Vector3 | undefined, v: number, room: boolean) {
    const g = this.gain(this.bus.voice, 1);
    let last: Node_ = g,
      pan: PannerNode | undefined;
    if (pos) {
      g.disconnect();
      const p = (pan = this.c!.createPanner());
      p.panningModel = 'equalpower';
      p.distanceModel = 'inverse';
      p.refDistance = 4;
      p.rolloffFactor = 0.7;
      p.positionX.value = pos.x;
      p.positionY.value = pos.y;
      p.positionZ.value = pos.z;
      g.connect(p);
      p.connect(this.bus.voice);
      last = p;
    }
    const s = room ? this.gain(this.bus.room, 0.45) : null;
    if (s) last.connect(s);
    g.gain.value = v;
    return {
      g,
      pan,
      end: () => {
        g.disconnect();
        last.disconnect();
        s?.disconnect();
      },
    };
  }
  /**
   * Somebody says something, without words. `p` is how high (1 is a woman, 0.6 a man; from 20 up it is hertz), `dur` how long the subtitle stands.
   * With `who` it is that person's voice; `e` is a face from the scripts ('sad', 'scared' ...). Returns how long it takes
   */
  say(p: number, text: string, dur: number, o: SayO = {}) {
    if (this.sysVoice && 'speechSynthesis' in window) {
      if (settings.voice >= 0.02) this.stepBack(dur);
      try {
        const u = new SpeechSynthesisUtterance(text.replace(/[*_]/g, ''));
        u.pitch = clamp((p > 20 ? p / 168 : p) * 0.95, 0.1, 2);
        u.rate = clamp(text.length / 15 / Math.max(dur - 0.5, 0.8), 0.85, 1.35);
        u.volume = settings.voice * (o.whisper ? 0.6 : 1);
        speechSynthesis.cancel();
        speechSynthesis.speak(u);
        return this.talk.say(p, text, dur, o);
      } catch {
        /* no voices installed */
      }
    }
    const end = this.talk.say(p, text, dur, o);
    /* from then on frame() asks who is talking: a line that is cut short gives the room back at once */
    if (this.speaks && this.talk.loud) this.stepBack(0.1);
    return end;
  }
  /** a noise somebody makes without talking: a sigh, a gasp, a laugh ... in their own voice */
  body(who: string, what: BodyNoise, o: SayO & { pitch?: number } = {}) {
    return this.talk.body(what, o.pitch ?? 1, { ...o, who });
  }
  /** ends what somebody is saying, at once. Without a name it ends everybody's line */
  hush(who?: string) {
    if ('speechSynthesis' in window && this.sysVoice) speechSynthesis.cancel();
    this.talk.hush(who);
  }
  /** how open somebody's mouth is at this moment, 0 to 1. Works without any sound as well */
  mouth(who: string) {
    return this.talk.mouth(who)[0];
  }
  /** the same with its shape: [how open 0..1, from -1 round (o, u) to 1 wide (e, i)] */
  lips(who: string) {
    return this.talk.mouth(who);
  }
  /** the line somebody is in the middle of, worked out (words, clauses, beats: see `Plan`), and how far they are. Works without any sound as well */
  said(who: string) {
    return this.talk.now(who);
  }
  /** the game stands still: the world goes quiet, sentences stop where they are, the score is only in the next room. The buttons can still be heard */
  mute(on: boolean) {
    this.muted = on;
    this.talk.pause(on);
    if (this.c) this.mix.levels(on, 0.08);
  }
  close() {
    this.off = true;
    this.c?.close();
    this.c = null;
  }
}
