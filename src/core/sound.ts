import * as THREE from 'three';
import { clamp, damp, lerp } from './util';
import { settings } from './engine';
import { Devices } from './sound/device';
import { FX } from './sound/fx';
import { Desk, type Bus } from './sound/mix';
import { BELLS, hz, Syn, type Node_ } from './sound/syn';
import { TRIM } from './sound/trims';
import { Talk, type SayO } from './sound/talk';
import type { BodyNoise } from './sound/voice';
export { BELLS, hz, OWN_NOTE, type Node_ } from './sound/syn';
export { voiceOf, takes, printFor, PRINTS, type Print } from './sound/voice';
export type { SayO } from './sound/talk';
/* Everything you hear is synthesised. This file is the sound system; what it plays is in src/core/sound/, the music in score.ts. */
type O = { p?: THREE.Vector3; v?: number; r?: number; bus?: Bus; rev?: number; ref?: number };
export interface Loop {
  vol(v: number, t?: number): Loop;
  rate(r: number): Loop;
  at(p: THREE.Vector3): Loop;
  stop(t?: number): void;
  g: GainNode;
  f?: BiquadFilterNode;
}
const NOOP: Loop = {
  vol() {
    return NOOP;
  },
  rate() {
    return NOOP;
  },
  at() {
    return NOOP;
  },
  stop() {},
  g: null as any,
};
/** these belong to the menus and are heard while the game stands still */
const UI = new Set(['ui', 'uiok', 'uiback', 'uino', 'slide', 'tab', 'pause', 'unpause', 'saved']);
const BED: Record<string, number> = {
  shore: 0.3,
  shorenight: 0.3,
  deep: 0.24,
  dam: 0.42,
  town: 0.62,
  night: 0.56,
  old: 0.56,
  fest: 0.75,
  archive: 0.7,
};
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
  bed: { n: string; l: Loop[]; tick?: (t: number) => void; at: number } | null = null;
  cue: { n: string; g: GainNode; next: number; i: number; f: (i: number, t: number, g: GainNode, b: number) => void; b: number } | null = null;
  tension = 0;
  /** not used any more: who steps back stands in sound/mix.ts */ protected dip: GainNode[] = [];
  private said = -9;
  private banged = -9;
  protected steps = 0;
  want: { amb?: string; music?: string } = {};
  off = false;
  sysVoice = false;
  readonly dev = new Devices(this);
  readonly talk = new Talk(this);
  unlock() {
    if (this.off) return;
    if (this.c) {
      if (this.c.state === 'suspended') this.c.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    if (!AC) return;
    try {
      this.c = new AC({ latencyHint: 'interactive' });
    } catch {
      return;
    }
    const c = this.c;
    this.rev = c.createConvolver();
    this.rev.buffer = this.impulse(3.4, 2.6);
    this.revIn = c.createGain();
    this.revIn.connect(this.rev);
    this.mix = new Desk(c, this.revIn);
    this.out = this.mix.out;
    this.bus = this.mix.bus;
    this.rev.connect(this.gain(this.out, 0.55));
    this.noises();
    this.levels();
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
  /** the sliders have moved */
  levels() {
    if (this.c) this.mix.levels(this.muted);
  }
  protected impulse(s: number, k: number) {
    const c = this.c!,
      n = c.sampleRate * s,
      b = c.createBuffer(2, n, c.sampleRate);
    for (let q = 0; q < 2; q++) {
      const d = b.getChannelData(q);
      let l = 0;
      for (let i = 0; i < n; i++) {
        const t = i / n;
        l = lerp(l, Math.random() * 2 - 1, lerp(0.7, 0.12, t));
        d[i] = l * Math.pow(1 - t, k) * (i < 900 ? i / 900 : 1);
      }
    }
    return b;
  }
  frame(dt: number, cam: THREE.Camera, deep: boolean) {
    const c = this.c;
    this.talk.frame(dt);
    if (!c) return;
    const L = c.listener,
      p = cam.position,
      m = cam.matrixWorld.elements;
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
    this.mix.water(this.dv);
    if (this.talk.loud) this.said = c.currentTime;
    this.mix.makeRoom(this.said, this.banged);
    this.seq();
    this.bed?.tick?.(c.currentTime);
  }
  // ---- building blocks
  node(o: O): Node_ {
    const c = this.c!,
      g = c.createGain();
    g.gain.value = o.v ?? 1;
    let last: Node_ = g;
    if (o.p) {
      const p = c.createPanner();
      p.panningModel = 'equalpower';
      p.distanceModel = 'inverse';
      p.refDistance = o.ref ?? 2.4;
      p.rolloffFactor = 1.15;
      p.positionX.value = o.p.x;
      p.positionY.value = o.p.y;
      p.positionZ.value = o.p.z;
      g.connect(p);
      last = p;
    }
    last.connect(this.bus[o.bus || 'sfx']);
    if (o.rev) {
      const s = c.createGain();
      s.gain.value = o.rev;
      last.connect(s);
      s.connect(o.bus === 'music' ? this.bus.musicRev : this.bus.hall);
    }
    return g;
  }
  // ---- one-shots
  /** plays one of the effects in sound/fx*.ts. An unknown name makes a small tick and is reported once */
  sfx(n: string, o: O = {}) {
    const c = this.c;
    if (!c || c.state !== 'running') return;
    const x = FX[n];
    if (!x) {
      this.unknown('effect', n);
      if (n !== 'click') this.sfx('click', o);
      return;
    }
    const v = (o.v ?? 1) * (TRIM[n] ?? 1),
      d = this.node({ rev: x[1], bus: UI.has(n) ? 'ui' : undefined, ...o, v });
    /* bells, scares and crashes: for a moment nothing else matters */
    if (x[3] && (o.v ?? 1) > 0.4) this.banged = c.currentTime + 0.8;
    x[2](this, d, c.currentTime + 0.005, o.r ?? 1, this.r);
  }
  /** everything there is, by name: for tests and for the sandbox. fx: how loud each is meant to be, and whether everything else steps back for it */
  get names() {
    return { fx: Object.fromEntries(Object.entries(FX).map(([k, x]) => [k, [x[0], !!x[3]] as [number, boolean]])) };
  }
  private told = new Set<string>();
  private unknown(k: string, n: string) {
    if (this.told.has(k + n)) return;
    this.told.add(k + n);
    console.warn(`[sound] no ${k} called "${n}" (docs/handbook/sound.md has the names)`);
  }
  step(surface: string, run: number, p?: THREE.Vector3, w = 1) {
    const c = this.c;
    if (!c || c.state !== 'running') return;
    const t = c.currentTime + 0.003,
      R = this.r,
      v = (0.3 + run * 0.4) * w * (surface === 'carpet' ? 2.4 : surface === 'wood' || surface === 'metal' ? 1.2 : 1.6),
      d = this.node({ p, v, rev: surface === 'concrete' || surface === 'metal' ? 0.3 : 0.05, ref: 3 });
    this.steps++;
    switch (surface) {
      case 'wood':
        this.osc(d, t, 135 + R() * 40, 0.09, 0.7, { to: 70 });
        this.nz(d, t, 0.045, 0.3, { f: 700 + R() * 200, q: 1.4 });
        if (R() < 0.05) this.osc(d, t + 0.05, 260, 0.16, 0.05, { w: 'sawtooth', to: 300 });
        break;
      case 'grass':
      case 'leaves':
        for (let i = 0; i < 4; i++) this.nz(d, t + R() * 0.09, 0.05 + R() * 0.05, 0.28, { ty: 'highpass', f: 2400 + R() * 2200, q: 0.4, a: 0.008 });
        this.osc(d, t, 85, 0.06, 0.3, { to: 50 });
        break;
      case 'gravel':
        for (let i = 0; i < 7; i++) this.nz(d, t + R() * 0.1, 0.02 + R() * 0.02, 0.42, { f: 1900 + R() * 2600, q: 1.6 });
        this.osc(d, t, 90, 0.06, 0.3, { to: 50 });
        break;
      case 'carpet':
        this.nz(d, t, 0.08, 0.3, { k: 'pink', ty: 'lowpass', f: 480 });
        break;
      case 'metal':
        for (const f of [412, 977, 1630]) this.osc(d, t, f * (0.98 + R() * 0.04), 0.3, 0.12);
        this.nz(d, t, 0.03, 0.4, { f: 1800, q: 1 });
        break;
      case 'water':
        this.nz(d, t, 0.26, 0.6, { k: 'pink', f: 700 + R() * 300, to: 1900, q: 0.6, a: 0.02 });
        break;
      case 'silt':
        this.osc(d, t, 66, 0.2, 0.6, { to: 38 });
        this.nz(d, t, 0.3, 0.45, { k: 'pink', ty: 'lowpass', f: 700, a: 0.03 });
        break;
      case 'tile':
        this.nz(d, t, 0.03, 0.4, { f: 1500 + R() * 500, q: 1.2 });
        this.osc(d, t, 170, 0.05, 0.3, { to: 100 });
        break;
      default:
        this.nz(d, t, 0.045, 0.45, { f: 950 + R() * 500, q: 0.8 });
        this.osc(d, t, 100, 0.06, 0.45, { to: 60 });
    }
  }
  // ---- loops
  loop(n: string, o: O = {}): Loop {
    const c = this.c;
    if (!c) return NOOP;
    const d = this.node({ ...o, v: 0 }) as GainNode,
      src: (OscillatorNode | AudioBufferSourceNode)[] = [],
      t = c.currentTime;
    const N = (k: string, ty: BiquadFilterType, f: number, q: number, v: number, lfo?: [number, number]) => {
      const s = c.createBufferSource(),
        fl = c.createBiquadFilter(),
        g = c.createGain();
      s.buffer = this.nb[k];
      s.loop = true;
      fl.type = ty;
      fl.frequency.value = f;
      fl.Q.value = q;
      g.gain.value = v;
      if (lfo) {
        const l = c.createOscillator(),
          lg = c.createGain();
        l.frequency.value = lfo[0];
        lg.gain.value = v * lfo[1];
        l.connect(lg);
        lg.connect(g.gain);
        l.start(t);
        src.push(l);
      }
      s.connect(fl);
      fl.connect(g);
      g.connect(d);
      s.start(t, Math.random() * 2);
      src.push(s);
      return fl;
    };
    const S = (w: OscillatorType, f: number, v: number, lfo?: [number, number]) => {
      const s = c.createOscillator(),
        g = c.createGain();
      s.type = w;
      s.frequency.value = f;
      g.gain.value = v;
      if (lfo) {
        const l = c.createOscillator(),
          lg = c.createGain();
        l.frequency.value = lfo[0];
        lg.gain.value = v * lfo[1];
        l.connect(lg);
        lg.connect(g.gain);
        l.start(t);
        src.push(l);
      }
      s.connect(g);
      g.connect(d);
      s.start(t);
      src.push(s);
    };
    let F: BiquadFilterNode | undefined;
    switch (n) {
      case 'wind':
        N('pink', 'bandpass', 420, 0.8, 0.5, [0.09, 0.6]);
        N('pink', 'bandpass', 900, 2.5, 0.13, [0.13, 0.9]);
        break;
      case 'waves':
        N('pink', 'lowpass', 520, 0.3, 0.55, [0.13, 0.85]);
        N('white', 'bandpass', 2600, 0.5, 0.035, [0.13, 0.95]);
        break;
      case 'crickets':
        for (const f of [4100, 4480, 4730]) S('sine', f, 0.012, [f / 260, 1]);
        N('white', 'bandpass', 5200, 9, 0.02, [7.2, 1]);
        break;
      case 'leaves':
        N('white', 'highpass', 3200, 0.3, 0.03, [0.17, 0.9]);
        break;
      case 'fridge':
        S('sine', 60, 0.1);
        S('sine', 120, 0.05, [0.4, 0.3]);
        S('triangle', 181, 0.01);
        break;
      case 'tube':
        S('sawtooth', 120, 0.012);
        S('sine', 240, 0.02);
        N('white', 'bandpass', 6000, 3, 0.006);
        break;
      case 'static':
        F = N('white', 'bandpass', 2300, 0.35, 0.28);
        N('white', 'highpass', 5000, 0.3, 0.05, [3.1, 0.9]);
        break;
      case 'carrier':
        S('sine', 1000, 0.12);
        break;
      case 'deep':
        S('sine', 41, 0.5, [0.07, 0.5]);
        S('sine', 61.7, 0.24, [0.11, 0.6]);
        N('brown', 'lowpass', 190, 0.6, 0.9, [0.06, 0.4]);
        N('pink', 'bandpass', 640, 4, 0.05, [0.09, 1]);
        break;
      case 'turbine':
        S('sawtooth', 58, 0.07);
        S('sawtooth', 58.6, 0.07);
        S('sine', 116, 0.14);
        N('brown', 'lowpass', 340, 0.5, 0.9);
        N('pink', 'bandpass', 1500, 1.2, 0.05);
        break;
      case 'engine':
        F = N('brown', 'lowpass', 300, 0.8, 1.1, [22, 0.5]);
        S('sawtooth', 44, 0.16, [11, 0.4]);
        S('square', 88, 0.05, [22, 0.5]);
        break;
      case 'crowd':
        N('pink', 'bandpass', 520, 1, 0.5, [0.31, 0.4]);
        N('pink', 'bandpass', 1150, 1.6, 0.26, [0.53, 0.6]);
        N('pink', 'bandpass', 780, 3, 0.25, [1.9, 0.9]);
        break;
      case 'siren':
        S('sawtooth', 466, 0.06, [0.9, 1]);
        S('sawtooth', 233, 0.06, [0.9, 1]);
        break;
      case 'freewheel':
        F = N('white', 'bandpass', 2700, 3, 0.06, [18, 1]);
        N('pink', 'bandpass', 700, 0.8, 0.12);
        break;
      case 'fire':
        N('pink', 'bandpass', 700, 0.5, 0.2, [9, 0.6]);
        break;
      case 'hum':
        S('sine', 60, 0.16);
        S('sine', 180, 0.05, [0.7, 0.3]);
        break;
      case 'lamp':
        S('sawtooth', 120, 0.022, [13, 0.3]);
        S('sine', 241, 0.05, [5, 0.4]);
        S('sine', 361.5, 0.024, [0.4, 0.7]);
        break;
      case 'whir':
        S('sawtooth', 210, 0.03);
        N('white', 'bandpass', 3100, 2, 0.05, [24, 0.6]);
        break;
      case 'arcade':
        S('square', 110, 0.012, [3.7, 1]);
        S('square', 164.8, 0.01, [4.9, 1]);
        S('triangle', 660, 0.008, [6.3, 1]);
        break;
      default:
        N('pink', 'lowpass', 400, 0.5, 0.3);
    }
    d.gain.setTargetAtTime(o.v ?? 1, t, 0.4);
    const pn = o.p ? (d as any) : null;
    let dead = false;
    const L: Loop = {
      g: d,
      f: F,
      vol: (v, k = 0.25) => {
        if (!dead) d.gain.setTargetAtTime(v, c.currentTime, k);
        return L;
      },
      rate: (r) => {
        if (!dead)
          for (const s of src) {
            if (s instanceof AudioBufferSourceNode) s.playbackRate.setTargetAtTime(r, c.currentTime, 0.1);
            else if (s.frequency.value > 20) s.detune.setTargetAtTime(1200 * Math.log2(r), c.currentTime, 0.1);
          }
        return L;
      },
      at: () => L,
      stop: (k = 0.4) => {
        if (dead) return;
        dead = true;
        d.gain.setTargetAtTime(0, c.currentTime, k);
        for (const s of src) s.stop(c.currentTime + k * 6);
        setTimeout(() => d.disconnect(), k * 7000);
      },
    };
    void pn;
    return L;
  }
  amb(n: string) {
    if (!this.c) {
      this.want.amb = n;
      return;
    }
    if (this.bed?.n === n) return;
    this.bed?.l.forEach((l) => l.stop(0.9));
    const B: any = { n, l: [], at: 0 };
    const L = (k: string, v: number) => B.l.push(this.loop(k, { v: v * (BED[n] ?? 1), bus: 'amb' }));
    const R = this.r;
    const every = (a: number, b: number, f: () => void) => {
      let nx = this.c!.currentTime + R.r(a, b);
      return (t: number) => {
        if (t > nx) {
          nx = t + R.r(a, b);
          f();
        }
      };
    };
    const T: ((t: number) => void)[] = [];
    switch (n) {
      case 'shore':
        L('waves', 0.5);
        L('wind', 0.22);
        L('leaves', 0.7);
        T.push(every(16, 34, () => this.sfx('loon', { v: 0.16, bus: 'amb' })));
        break;
      case 'shorenight':
        L('waves', 0.5);
        L('wind', 0.2);
        L('crickets', 0.5);
        T.push(every(14, 30, () => this.sfx('loon', { v: 0.18, bus: 'amb' })));
        break;
      case 'town':
        L('wind', 0.13);
        L('leaves', 1);
        L('crickets', 0.12);
        T.push(every(12, 30, () => this.sfx('bark', { v: 0.03, r: 0.7, bus: 'amb', rev: 0.8 })));
        break;
      case 'night':
        L('wind', 0.14);
        L('crickets', 0.75);
        L('leaves', 0.6);
        break;
      case 'house':
        L('fridge', 0.22);
        L('wind', 0.05);
        T.push(every(1, 1, () => this.sfx('click', { v: 0.028, r: 0.8, bus: 'amb' })));
        T.push(every(14, 40, () => this.sfx('creak', { v: 0.05, bus: 'amb' })));
        break;
      case 'station':
        L('hum', 0.12);
        L('tube', 0.5);
        break;
      case 'deep':
        L('deep', 0.65);
        T.push(every(7, 17, () => this.sfx('creak', { v: 0.14, r: 0.5, bus: 'amb', rev: 1 })));
        T.push(every(5, 13, () => this.sfx('bubble', { v: 0.12, bus: 'amb' })));
        T.push(every(24, 46, () => this.sfx('deepbell', { v: 0.1, bus: 'amb' })));
        break;
      case 'dam':
        L('turbine', 0.32);
        L('tube', 0.6);
        T.push(every(2, 7, () => this.sfx('drip', { v: 0.12, bus: 'amb' })));
        break;
      case 'archive':
        L('tube', 1.2);
        L('fridge', 0.12);
        T.push(every(10, 25, () => this.sfx('creak', { v: 0.05, bus: 'amb' })));
        break;
      case 'fest':
        L('crowd', 0.26);
        L('wind', 0.08);
        break;
      case 'dead':
        L('wind', 0.16);
        L('hum', 0.04);
        break;
      case 'old':
        L('wind', 0.16);
        L('leaves', 0.8);
        L('waves', 0.12);
        break;
    }
    B.tick = (t: number) => T.forEach((f) => f(t));
    this.bed = B;
  }
  /** the score lives in score.ts, which builds on this class */
  music(_n: string | null, _fade = 1.6) {}
  protected seq() {}
  /** everything makes room for a line of `dur` seconds, and the music stays back until nobody has said anything for two and a half: it must not pump between lines */
  protected stepBack(dur: number) {
    if (!this.c) return;
    this.said = Math.max(this.said, this.c.currentTime + dur);
    this.mix.makeRoom(this.said, this.banged);
  }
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
    const s = room ? this.gain(this.bus.hall, 0.07) : null;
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
