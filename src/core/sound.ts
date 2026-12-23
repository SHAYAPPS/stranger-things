import * as THREE from 'three';
import { clamp, damp, lerp, rng } from './util';
import { settings } from './engine';
/* Everything you hear is synthesised. This file is the sound system, the effects, the surroundings and the voices; the music is in score.ts. */
export type Node_ = AudioNode;
type O = { p?: THREE.Vector3; v?: number; r?: number; bus?: 'sfx' | 'amb' | 'music' | 'voice'; rev?: number; ref?: number };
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
/** Wren's five bells, A E D B C. The score is built from them. */
export const BELLS = [69, 76, 74, 71, 72];
/** MIDI note number to hertz */
export const hz = (n: number) => 440 * Math.pow(2, (n - 69) / 12);
/** Levels found by measuring every sound (tests/sound.mjs): speech on top, music under it, surroundings under that. */
const VOICE_UP = 2.5;
const TRIM: Record<string, number> = {
  switch: 3.4,
  click: 2.2,
  type: 2.6,
  winch: 3,
  moth: 3.2,
  pickup: 2.4,
  dial: 2.6,
  button: 1.6,
  creak: 1.5,
  drip: 1.4,
  breath: 2,
  sniff: 1.6,
  paper: 1.4,
  door: 1.7,
  bleep: 1.3,
  tone: 0.5,
  bell: 0.8,
  boom: 0.9,
  sting: 0.8,
  crash: 0.85,
  deepbell: 0.8,
};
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
export class Sound {
  c: AudioContext | null = null;
  out!: GainNode;
  bus: Record<string, GainNode> = {};
  lp!: BiquadFilterNode;
  rev!: ConvolverNode;
  revIn!: GainNode;
  nb: Record<string, AudioBuffer> = {};
  deep = 0;
  protected dv = 0;
  muted = false;
  protected r = rng(77);
  bed: { n: string; l: Loop[]; tick?: (t: number) => void; at: number } | null = null;
  cue: { n: string; g: GainNode; next: number; i: number; f: (i: number, t: number, g: GainNode, b: number) => void; b: number } | null = null;
  tension = 0;
  protected dip: GainNode[] = [];
  /** what steps back in the music while somebody talks: [what it goes to, what it comes back to] */
  protected duck: [AudioParam, number, number][] = [];
  protected steps = 0;
  want: { amb?: string; music?: string } = {};
  off = false;
  sysVoice = false;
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
    const lim = c.createDynamicsCompressor();
    lim.threshold.value = -14;
    lim.ratio.value = 5;
    lim.attack.value = 0.004;
    lim.release.value = 0.22;
    this.out = c.createGain();
    this.out.gain.value = 0.9;
    const sub = c.createBiquadFilter();
    sub.type = 'highpass';
    sub.frequency.value = 30;
    sub.Q.value = 0.6;
    this.out.connect(sub);
    sub.connect(lim);
    lim.connect(c.destination);
    this.lp = c.createBiquadFilter();
    this.lp.type = 'lowpass';
    this.lp.frequency.value = 20000;
    this.lp.connect(this.out);
    this.rev = c.createConvolver();
    this.rev.buffer = this.impulse(3.4, 2.6);
    this.revIn = c.createGain();
    this.revIn.connect(this.rev);
    for (const k of ['sfx', 'amb', 'voice']) {
      const g = c.createGain(),
        to = k === 'voice' ? this.out : this.lp;
      this.bus[k] = g;
      if (k === 'amb') {
        const d = c.createGain();
        g.connect(d);
        d.connect(to);
        this.dip.push(d);
      } else g.connect(to);
    }
    this.bus.music = this.musicBus(this.out);
    this.bus.musicRev = this.musicBus(this.revIn);
    const rg = c.createGain();
    rg.gain.value = 0.55;
    this.rev.connect(rg);
    rg.connect(this.out);
    for (const k of ['white', 'pink', 'brown']) {
      const b = c.createBuffer(1, c.sampleRate * 3, c.sampleRate),
        d = b.getChannelData(0);
      let p = [0, 0, 0],
        l = 0;
      for (let i = 0; i < d.length; i++) {
        const w = Math.random() * 2 - 1;
        if (k === 'white') d[i] = w * 0.6;
        else if (k === 'pink') {
          p[0] = 0.997 * p[0] + w * 0.03;
          p[1] = 0.963 * p[1] + w * 0.09;
          p[2] = 0.57 * p[2] + w * 0.25;
          d[i] = (p[0] + p[1] + p[2] + w * 0.05) * 0.8;
        } else {
          l = (l + 0.02 * w) / 1.02;
          d[i] = l * 3.2;
        }
      }
      this.nb[k] = b;
    }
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
  /** Music leaves twice, dry and through the reverb. Both ways sit behind the slider (zero is silence) and both step back for speech. */
  private musicBus(to: Node_) {
    const c = this.c!,
      g = c.createGain(),
      eq = c.createBiquadFilter(),
      d = c.createGain();
    /* most of the dip is taken out of the middle, where voices live */
    eq.type = 'peaking';
    eq.frequency.value = 950;
    eq.Q.value = 0.45;
    eq.gain.value = 0;
    g.connect(eq);
    eq.connect(d);
    d.connect(to);
    this.duck.push([eq.gain, -5, 0], [d.gain, 0.82, 1]);
    return g;
  }
  levels() {
    if (!this.c) return;
    this.bus.music.gain.value = this.bus.musicRev.gain.value = settings.music * 0.8;
    this.bus.sfx.gain.value = settings.sfx;
    this.bus.amb.gain.value = settings.sfx * 0.85;
    this.bus.voice.gain.value = settings.voice * VOICE_UP;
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
    this.lp.frequency.value = lerp(20000, 1150, Math.sqrt(this.dv));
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
      s.connect(o.bus === 'music' ? this.bus.musicRev : this.revIn);
    }
    return g;
  }
  osc(
    d: Node_,
    t: number,
    f: number,
    dur: number,
    v: number,
    o: { w?: OscillatorType; a?: number; to?: number; det?: number; hold?: boolean; vib?: number; vf?: number } = {},
  ) {
    const c = this.c!,
      s = c.createOscillator(),
      g = c.createGain();
    s.type = o.w || 'sine';
    s.frequency.setValueAtTime(Math.max(1, f), t);
    if (o.to) s.frequency.exponentialRampToValueAtTime(Math.max(1, o.to), t + dur);
    if (o.det) s.detune.value = o.det;
    if (o.vib) {
      const l = c.createOscillator(),
        lg = c.createGain();
      l.frequency.value = o.vf || 5;
      lg.gain.value = o.vib;
      l.connect(lg);
      lg.connect(s.detune);
      l.start(t);
      l.stop(t + dur + 0.05);
    }
    const a = o.a ?? 0.004;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + a);
    if (o.hold) {
      g.gain.setValueAtTime(v, t + Math.max(a, dur * 0.6));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    } else g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(g);
    g.connect(d);
    s.start(t);
    s.stop(t + dur + 0.03);
    return s;
  }
  nz(
    d: Node_,
    t: number,
    dur: number,
    v: number,
    o: { k?: string; ty?: BiquadFilterType; f?: number; to?: number; q?: number; a?: number; hold?: boolean } = {},
  ) {
    const c = this.c!,
      s = c.createBufferSource(),
      f = c.createBiquadFilter(),
      g = c.createGain();
    s.buffer = this.nb[o.k || 'white'];
    s.loop = true;
    f.type = o.ty || 'bandpass';
    f.frequency.setValueAtTime(o.f || 1000, t);
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    f.Q.value = o.q ?? 0.8;
    const a = o.a ?? 0.003;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + a);
    if (o.hold) g.gain.setValueAtTime(v, t + dur * 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f);
    f.connect(g);
    g.connect(d);
    s.start(t, Math.random() * 2);
    s.stop(t + dur + 0.03);
  }
  bellAt(d: Node_, t: number, f: number, v: number, dur: number, big = true) {
    for (const [m, a, k] of big
      ? [
          [0.5, 0.6, 1],
          [1, 1, 0.8],
          [1.19, 0.62, 0.62],
          [1.5, 0.3, 0.5],
          [2, 0.75, 0.42],
          [2.52, 0.22, 0.26],
          [3.01, 0.25, 0.2],
          [4.17, 0.18, 0.12],
          [5.43, 0.12, 0.08],
        ]
      : [
          [1, 1, 1],
          [2.71, 0.5, 0.5],
          [5.2, 0.32, 0.25],
          [8.1, 0.15, 0.1],
        ]) {
      this.osc(d, t, f * m, dur * k, v * a * 0.3, { a: 0.002 });
      this.osc(d, t, f * m * 1.0013, dur * k, v * a * 0.18, { a: 0.002 });
    }
    this.nz(d, t, 0.05, v * 0.4, { f: f * 5, q: 1 });
  }
  // ---- one-shots
  sfx(n: string, o: O = {}) {
    const c = this.c;
    if (!c || c.state !== 'running') return;
    o = { ...o, v: (o.v ?? 1) * (TRIM[n] ?? 1) };
    const t = c.currentTime + 0.005,
      r = o.r ?? 1,
      R = this.r;
    const D = (rev = 0.12) => this.node({ rev, ...o });
    switch (n) {
      case 'click': {
        const d = D(0);
        this.nz(d, t, 0.02, 0.5, { f: 3200 * r, q: 2 });
        this.osc(d, t, 900 * r, 0.02, 0.15, { w: 'square' });
        break;
      }
      case 'ui': {
        const d = D(0);
        this.osc(d, t, 660 * r, 0.09, 0.12, { w: 'triangle' });
        break;
      }
      case 'uiok': {
        const d = D(0.2);
        this.osc(d, t, hz(69), 0.5, 0.12, { w: 'triangle' });
        this.osc(d, t + 0.07, hz(76), 0.7, 0.12, { w: 'triangle' });
        break;
      }
      case 'button': {
        const d = D(0.02);
        this.nz(d, t, 0.03, 0.6, { f: 1700, q: 1.4 });
        this.osc(d, t, 190, 0.05, 0.4, { to: 90 });
        this.nz(d, t + 0.07, 0.02, 0.25, { f: 2600, q: 2 });
        break;
      }
      case 'switch': {
        const d = D(0.05);
        this.nz(d, t, 0.018, 0.9, { f: 2400, q: 1.2 });
        this.osc(d, t, 320, 0.03, 0.4, { to: 140, w: 'triangle' });
        break;
      }
      case 'pickup': {
        const d = D(0.1);
        this.nz(d, t, 0.09, 0.2, { f: 1200, to: 2600, q: 0.8 });
        this.osc(d, t + 0.02, 520, 0.12, 0.08, { w: 'triangle', to: 780 });
        break;
      }
      case 'paper': {
        const d = D(0.03);
        for (let i = 0; i < 5; i++)
          this.nz(d, t + i * 0.05 + R() * 0.03, 0.06 + R() * 0.07, 0.16 + R() * 0.12, { f: 3000 + R() * 3500, q: 0.6, a: 0.01 });
        break;
      }
      case 'type': {
        const d = D(0.05);
        this.nz(d, t, 0.025, 0.55, { f: 2300 + R() * 900, q: 1.5 });
        this.osc(d, t, 240, 0.03, 0.2);
        break;
      }
      case 'door': {
        const d = D(0.2);
        this.nz(d, t, 0.03, 0.4, { f: 1500, q: 2 });
        let q = 230 + R() * 60;
        for (let i = 0; i < 7; i++) {
          this.osc(d, t + 0.09 + i * 0.075, q, 0.08, 0.05 + R() * 0.05, { w: 'sawtooth', to: q * (1.04 + R() * 0.1) });
          q *= 1.03;
        }
        break;
      }
      case 'shut': {
        const d = D(0.25);
        this.osc(d, t, 120, 0.22, 0.9, { to: 48 });
        this.nz(d, t, 0.09, 0.6, { f: 500, q: 0.6 });
        this.nz(d, t + 0.03, 0.03, 0.4, { f: 2100, q: 2 });
        break;
      }
      case 'slam': {
        const d = D(0.7);
        this.osc(d, t, 95, 0.5, 1.1, { to: 32 });
        this.nz(d, t, 0.2, 0.9, { f: 380, q: 0.5 });
        for (const f of [213, 341, 587, 911]) this.osc(d, t, f, 0.9, 0.09);
        break;
      }
      case 'gate': {
        const d = D(0.35);
        for (let i = 0; i < 9; i++) this.osc(d, t + i * 0.07, 700 + i * 22 + R() * 60, 0.12, 0.05, { w: 'sawtooth' });
        this.osc(d, t + 0.66, 310, 0.5, 0.2);
        break;
      }
      case 'knock': {
        const d = D(0.2);
        for (let i = 0; i < 3; i++) {
          this.osc(d, t + i * 0.24, 170, 0.09, 0.8, { to: 90 });
          this.nz(d, t + i * 0.24, 0.04, 0.4, { f: 900, q: 1 });
        }
        break;
      }
      case 'creak': {
        const d = D(0.4);
        let q = 150 + R() * 90;
        for (let i = 0; i < 12; i++) {
          this.osc(d, t + i * 0.06, q, 0.07, 0.03 + R() * 0.05, { w: 'sawtooth', to: q * 1.06 });
          q *= 0.97 + R() * 0.07;
        }
        break;
      }
      case 'ring': {
        const d = D(0.2);
        for (let k = 0; k < 2; k++)
          for (let i = 0; i < 14; i++) {
            this.osc(d, t + k * 0 + i * 0.058, i % 2 ? 1340 : 1080, 0.09, 0.16);
            this.osc(d, t + i * 0.058, (i % 2 ? 1340 : 1080) * 2.76, 0.05, 0.05);
          }
        break;
      }
      case 'crank': {
        const d = D(0.2);
        for (let i = 0; i < 6; i++) {
          this.osc(d, t + i * 0.09, 1250 + (i % 2) * 210, 0.14, 0.09);
          this.nz(d, t + i * 0.09, 0.03, 0.2, { f: 1800, q: 1 });
        }
        break;
      }
      case 'dial': {
        const d = D(0.04);
        for (let i = 0; i < 9; i++) this.nz(d, t + i * 0.055, 0.014, 0.3, { f: 2100, q: 2 });
        break;
      }
      case 'glass': {
        const d = D(0.45);
        this.nz(d, t, 0.12, 0.8, { ty: 'highpass', f: 3500 });
        for (let i = 0; i < 16; i++) this.osc(d, t + R() * R() * 0.7, 2200 + R() * 5200, 0.12 + R() * 0.3, 0.06 + R() * 0.07);
        break;
      }
      case 'pop': {
        const d = D(0.4);
        this.nz(d, t, 0.06, 1, { ty: 'highpass', f: 1800 });
        this.osc(d, t, 420, 0.1, 0.5, { to: 60 });
        for (let i = 0; i < 8; i++) this.osc(d, t + 0.02 + R() * 0.25, 3000 + R() * 4500, 0.15, 0.05);
        break;
      }
      case 'splash': {
        const d = D(0.4);
        this.nz(d, t, 0.7, 0.8, { k: 'pink', f: 900, to: 2600, q: 0.5, a: 0.02 });
        for (let i = 0; i < 9; i++) this.osc(d, t + 0.1 + R() * 0.6, 400 + R() * 700, 0.07, 0.09, { to: 900 + R() * 900 });
        break;
      }
      case 'drip': {
        const d = D(0.6);
        const f = 600 + R() * 900;
        this.osc(d, t, f, 0.06, 0.2, { to: f * 2.1 });
        break;
      }
      case 'bubble': {
        const d = D(0.3);
        for (let i = 0; i < 6; i++) this.osc(d, t + i * 0.05 + R() * 0.06, 180 + R() * 240, 0.09, 0.1, { to: 420 + R() * 500 });
        break;
      }
      case 'whoosh': {
        const d = D(0.3);
        this.nz(d, t, 0.7, 0.6, { k: 'pink', f: 260, to: 1500, q: 0.9, a: 0.3 });
        break;
      }
      case 'rumble': {
        const d = D(0.5);
        this.nz(d, t, 3.4, 1.3, { k: 'brown', ty: 'lowpass', f: 130, a: 0.6 });
        this.osc(d, t, 36, 3.2, 0.7, { a: 0.5, to: 27 });
        break;
      }
      case 'boom': {
        const d = D(0.8);
        this.osc(d, t, 82, 1.7, 1.2, { to: 24 });
        this.nz(d, t, 0.5, 0.9, { k: 'brown', ty: 'lowpass', f: 420 });
        break;
      }
      case 'thud': {
        const d = D(0.2);
        this.osc(d, t, 110, 0.2, 0.8, { to: 45 });
        this.nz(d, t, 0.06, 0.3, { f: 400, q: 0.6 });
        break;
      }
      case 'bell': {
        const d = D(0.9);
        /* A, the home note of the score; at r 0.5, the church bell, an A an octave above the deep one */
        this.bellAt(d, t, 220 * r, 0.75, 7.5);
        break;
      }
      case 'deepbell': {
        const d = D(1);
        /* the same A, two octaves down. Most of what you hear of it are its upper partials: a small speaker has nothing below 150 Hz */
        for (const [m, a, k] of [
          [1, 0.7, 1],
          [2, 0.62, 0.72],
          [2.38, 0.24, 0.5],
          [3, 0.22, 0.42],
          [4, 0.66, 0.42],
          [5.02, 0.24, 0.26],
          [6.04, 0.3, 0.22],
          [8.1, 0.2, 0.15],
          [10.9, 0.09, 0.08],
        ])
          for (const [q, b] of [
            [1, 0.3],
            [1.0016, 0.2],
          ])
            this.osc(d, t, 55 * r * m * q, 11 * k, a * b, { a: m < 3 ? 0.012 : 0.004 });
        this.nz(d, t, 0.09, 0.3, { f: 420 * r, q: 0.8 });
        break;
      }
      case 'handbell': {
        const d = D(0.45);
        this.bellAt(d, t, 1180 * r, 0.42, 2.6, false);
        this.bellAt(d, t + 0.13, 1180 * r, 0.3, 2.2, false);
        break;
      }
      case 'chime': {
        const d = D(0.6);
        this.bellAt(d, t, hz(81) * r, 0.24, 2.4, false);
        break;
      }
      case 'hum5': {
        BELLS.forEach((m, i) => {
          const d = D(0.35);
          this.osc(d, t + [0, 0.72, 1.08, 1.8, 2.16][i], hz(m), [0.75, 0.4, 0.75, 0.4, 1.5][i], 0.14, {
            w: 'triangle',
            a: 0.07,
            hold: true,
            vib: 14,
            vf: 5.2,
          });
        });
        break;
      }
      case 'tone': {
        const d = D(0.25);
        this.osc(d, t, 1000, 1.6, 0.3, { hold: true, a: 0.01 });
        break;
      }
      case 'moth': {
        const d = D(0.02);
        for (let i = 0; i < 11; i++) this.nz(d, t + i * 0.034, 0.024, 0.1 * R(), { f: 900 + R() * 500, q: 1.2 });
        break;
      }
      case 'heart': {
        const d = D(0);
        this.osc(d, t, 62, 0.16, 0.8, { to: 38 });
        this.osc(d, t + 0.17, 54, 0.18, 0.55, { to: 34 });
        break;
      }
      case 'breath': {
        const d = D(0.05);
        this.nz(d, t, 0.5, 0.12, { k: 'pink', f: 1500 * r, q: 0.7, a: 0.2 });
        this.nz(d, t + 0.55, 0.6, 0.09, { k: 'pink', f: 1000 * r, q: 0.7, a: 0.2 });
        break;
      }
      case 'lampstep': {
        const d = D(0.45);
        this.osc(d, t, 84, 0.22, 0.75, { to: 40 });
        this.nz(d, t, 0.05, 0.3, { f: 620, q: 1.5 });
        this.osc(d, t + 0.02, 430 + R() * 80, 0.12, 0.07, { w: 'sawtooth', to: 250 });
        this.nz(d, t + 0.04, 0.16, 0.1, { f: 2600, q: 0.6 });
        break;
      }
      case 'lampwake': {
        const d = D(0.9);
        for (const f of [110, 116.5, 165, 174.6, 233]) this.osc(d, t, f, 3, 0.12, { w: 'sawtooth', a: 0.9, to: f * 1.06, vib: 30, vf: 6 });
        for (let i = 0; i < 9; i++) this.osc(d, t + i * 0.13 + R() * 0.06, 300 + R() * 700, 0.2, 0.09, { w: 'sawtooth', to: 200 + R() * 300 });
        break;
      }
      case 'lamphunt': {
        const d = D(0.9);
        for (const f of [440, 466, 622, 659, 880, 932]) this.osc(d, t, f, 1.9, 0.09, { w: 'sawtooth', a: 0.02, to: f * 1.5, vib: 60, vf: 9 });
        this.osc(d, t, 58, 1.6, 1, { to: 34 });
        this.nz(d, t, 1.4, 0.4, { f: 2400, to: 700, q: 2 });
        break;
      }
      case 'lampstun': {
        const d = D(0.8);
        for (let i = 0; i < 14; i++) this.osc(d, t + i * 0.05, 900 + R() * 1900, 0.13, 0.08, { w: 'square', to: 200 + R() * 400 });
        this.osc(d, t, 240, 1.4, 0.35, { w: 'sawtooth', to: 60 });
        break;
      }
      case 'sting': {
        const d = D(0.9);
        for (const f of [73.4, 77.8, 110, 155.6, 164.8]) this.osc(d, t, f, 2.6, 0.2, { w: 'sawtooth', a: 0.01 });
        this.osc(d, t, 48, 2, 1, { to: 28 });
        this.nz(d, t, 0.4, 0.5, { f: 1600, q: 0.5 });
        break;
      }
      case 'reveal': {
        const d = D(0.9);
        BELLS.forEach((m, i) => this.bellAt(d, t + i * 0.21, hz(m + 12), 0.12, 3, false));
        break;
      }
      case 'winch': {
        const d = D(0.1);
        this.nz(d, t, 0.02, 0.5, { f: 1600, q: 2 });
        this.osc(d, t, 420, 0.03, 0.2, { w: 'square' });
        break;
      }
      case 'twang': {
        const d = D(0.7);
        this.osc(d, t, 196, 1.4, 0.4, { w: 'sawtooth', to: 131 });
        this.osc(d, t, 590, 0.8, 0.12, { to: 390 });
        break;
      }
      case 'horn': {
        const d = D(0.4);
        this.osc(d, t, 349, 0.9, 0.16, { w: 'sawtooth', hold: true, a: 0.02 });
        this.osc(d, t, 440, 0.9, 0.16, { w: 'sawtooth', hold: true, a: 0.02 });
        break;
      }
      case 'start': {
        const d = D(0.15);
        for (let i = 0; i < 6; i++) this.nz(d, t + i * 0.13, 0.11, 0.5, { k: 'pink', f: 320, q: 1.2 });
        this.osc(d, t + 0.8, 40, 0.7, 0.7, { w: 'sawtooth', to: 66 });
        break;
      }
      case 'crash': {
        const d = D(0.7);
        this.nz(d, t, 0.8, 1.4, { k: 'pink', f: 700, q: 0.4 });
        this.osc(d, t, 90, 0.7, 1.2, { to: 28 });
        for (let i = 0; i < 18; i++) this.osc(d, t + R() * 0.6, 260 + R() * 2400, 0.3, 0.07, { w: 'square' });
        break;
      }
      case 'bark': {
        const d = D(0.25);
        for (const k of [0, 0.2]) {
          this.osc(d, t + k, 620 * r, 0.11, 0.34, { w: 'sawtooth', to: 320 * r });
          this.nz(d, t + k, 0.1, 0.4, { f: 1300, q: 1.2 });
        }
        break;
      }
      case 'whine': {
        const d = D(0.2);
        this.osc(d, t, 950, 0.5, 0.08, { to: 1350, a: 0.08 });
        this.osc(d, t + 0.5, 1250, 0.45, 0.06, { to: 820, a: 0.05 });
        break;
      }
      case 'sniff': {
        const d = D(0.02);
        for (let i = 0; i < 3; i++) this.nz(d, t + i * 0.16, 0.09, 0.2, { f: 2600, q: 0.9, a: 0.03 });
        break;
      }
      case 'coin': {
        const d = D(0.2);
        this.osc(d, t, 988, 0.08, 0.16, { w: 'square' });
        this.osc(d, t + 0.08, 1319, 0.4, 0.14, { w: 'square' });
        break;
      }
      case 'bleep': {
        const d = D(0.15);
        const s = [0, 4, 7, 12, 7, 16][Math.floor(R() * 6)];
        for (let i = 0; i < 4; i++) this.osc(d, t + i * 0.07, hz(72 + s + [0, 4, 7, 12][i]) * r, 0.08, 0.09, { w: 'square' });
        break;
      }
      case 'powerdown': {
        const d = D(0.6);
        this.osc(d, t, 240, 1.7, 0.4, { w: 'sawtooth', to: 22 });
        this.nz(d, t, 0.05, 0.8, { f: 1200, q: 1 });
        break;
      }
      case 'powerup': {
        const d = D(0.5);
        this.nz(d, t, 0.05, 0.8, { f: 900, q: 1 });
        this.osc(d, t, 40, 1.7, 0.3, { w: 'sawtooth', to: 236, a: 0.3 });
        this.osc(d, t + 0.4, 120, 1.9, 0.14, { a: 0.4, hold: true });
        break;
      }
      case 'zap': {
        const d = D(0.3);
        for (let i = 0; i < 9; i++) this.nz(d, t + i * 0.028 + R() * 0.02, 0.03, 0.7 * R(), { f: 3200, q: 0.7 });
        this.osc(d, t, 100, 0.3, 0.2, { w: 'square' });
        break;
      }
      case 'static': {
        const d = D(0.05);
        this.nz(d, t, 0.5, 0.22, { f: 2600, q: 0.4, hold: true });
        break;
      }
      case 'cheer': {
        const d = D(0.5);
        this.nz(d, t, 2.6, 0.32, { k: 'pink', f: 1100, q: 0.7, a: 0.5 });
        for (let i = 0; i < 9; i++) this.osc(d, t + R() * 0.7, 380 + R() * 420, 1, 0.025, { w: 'sawtooth', a: 0.2, to: 460 + R() * 300 });
        break;
      }
      case 'clap': {
        const d = D(0.3);
        for (let i = 0; i < 26; i++) this.nz(d, t + R() * 2, 0.03, 0.18, { f: 1300 + R() * 900, q: 1 });
        break;
      }
      case 'check': {
        const d = D(0.5);
        this.osc(d, t, hz(76), 0.9, 0.05, { w: 'triangle' });
        this.osc(d, t + 0.12, hz(81), 1.2, 0.05, { w: 'triangle' });
        break;
      }
      case 'find': {
        /* something small and good, for the shoebox */
        const d = D(0.45);
        [76, 83, 88].forEach((m, i) => this.osc(d, t + i * 0.11, hz(m), 1.1 - i * 0.15, 0.075, { w: 'triangle' }));
        this.nz(d, t, 0.12, 0.08, { f: 5200, q: 0.8, a: 0.02 });
        break;
      }
      case 'radio': {
        /* pressing the button on a walkie-talkie: click, a breath of static, a chirp */
        const d = D(0.02);
        this.nz(d, t, 0.02, 0.5, { f: 2600, q: 1.6 });
        this.nz(d, t + 0.03, 0.16, 0.16, { f: 2100, q: 0.7, a: 0.01 });
        this.osc(d, t + 0.05, 1240 * r, 0.07, 0.05, { w: 'square' });
        break;
      }
      case 'shopbell': {
        /* the brass bell over a shop door: struck, then rocking on its spring */
        const d = D(0.25);
        [0, 0.13, 0.24, 0.42].forEach((q, i) => this.bellAt(d, t + q, 2350 * (i % 2 ? 1.004 : 1), 0.34 / (1 + i * 0.7), 0.9, false));
        break;
      }
      case 'loon': {
        const d = D(0.9);
        this.osc(d, t, 520, 0.5, 0.12, { to: 760, a: 0.12, hold: true });
        this.osc(d, t + 0.45, 760, 0.9, 0.12, { to: 830, a: 0.08, hold: true });
        this.osc(d, t + 1.3, 800, 0.8, 0.1, { to: 540, a: 0.08 });
        break;
      }
      case 'swing': {
        const d = D(0.4);
        this.osc(d, t, 96, 0.5, 0.18, { w: 'sawtooth', to: 72, a: 0.12 });
        this.nz(d, t, 0.5, 0.12, { k: 'pink', f: 420, q: 1, a: 0.2 });
        break;
      }
      case 'fail': {
        const d = D(0.8);
        for (const f of [98, 103.8, 146.8]) this.osc(d, t, f, 2.4, 0.2, { w: 'sawtooth', to: f * 0.5, a: 0.01 });
        this.nz(d, t, 1.2, 0.5, { k: 'brown', ty: 'lowpass', f: 300 });
        break;
      }
      default: {
        const d = D();
        this.nz(d, t, 0.05, 0.3, { f: 1500 });
      }
    }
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
  /** the music makes room for a line of `dur` seconds, and stays back until nobody has said anything for two and a half seconds: it must not pump between lines */
  protected stepBack(dur: number) {
    if (!this.c) return;
    const q = this.c.currentTime;
    for (const [p, lo, up] of this.duck) {
      p.cancelScheduledValues(q);
      p.setTargetAtTime(lo, q, 0.12);
      p.setTargetAtTime(up, q + dur + 2.5, 0.5);
    }
  }
  // ---- murmured voices: vowels only, pitched to the speaker
  say(p: number, text: string, dur: number, o: { radio?: boolean; whisper?: boolean; pos?: THREE.Vector3; sad?: boolean } = {}) {
    if (settings.voice >= 0.02) this.stepBack(dur);
    if (this.sysVoice && 'speechSynthesis' in window) {
      try {
        const u = new SpeechSynthesisUtterance(text.replace(/[*_]/g, ''));
        u.pitch = clamp(p * 0.95, 0.1, 2);
        u.rate = clamp(text.length / 15 / Math.max(dur - 0.5, 0.8), 0.85, 1.35);
        u.volume = settings.voice;
        speechSynthesis.cancel();
        speechSynthesis.speak(u);
        return;
      } catch {
        /* no voices installed */
      }
    }
    const c = this.c;
    if (!c || c.state !== 'running' || settings.voice < 0.02) return;
    for (const d of this.dip) {
      const g = d.gain,
        q = c.currentTime;
      g.cancelScheduledValues(q);
      g.setTargetAtTime(0.5, q, 0.1);
      g.setTargetAtTime(1, q + dur, 0.45);
    }
    const V: Record<string, number[]> = { a: [760, 1250], e: [520, 1850], i: [340, 2250], o: [500, 880], u: [350, 760], y: [360, 2000] };
    const syl = (text.toLowerCase().match(/[aeiouy]+|[.,!?—…]/g) || ['a']).slice(0, 60);
    const n = syl.filter((s) => /[a-z]/.test(s)).length;
    let t = c.currentTime + 0.05;
    const sp = clamp((dur - 0.5) / Math.max(n, 1), 0.09, 0.2);
    const f0 = 168 * p,
      q = /\?\s*$/.test(text),
      d = this.node({ p: o.pos, bus: 'voice', v: 0.42, rev: 0.06, ref: 3 });
    let D: Node_ = d;
    if (o.radio) {
      const b = c.createBiquadFilter();
      b.type = 'bandpass';
      b.frequency.value = 1500;
      b.Q.value = 1.1;
      b.connect(d);
      D = b;
    }
    let k = 0;
    for (const s of syl) {
      if (!/[a-z]/.test(s)) {
        t += sp * (s === ',' ? 0.8 : 1.5);
        continue;
      }
      const u = k / Math.max(1, n - 1),
        v = V[s[0]] || V.a;
      const f = f0 * (1.1 - 0.2 * u + 0.09 * Math.sin(k * 2.4 + text.length) + (q && u > 0.75 ? (u - 0.75) * 1.3 : 0)) * (o.sad ? 0.93 : 1);
      const L = sp * 1.12;
      const m = c.createGain();
      m.gain.value = 1;
      for (const [i, fr] of v.entries()) {
        const b = c.createBiquadFilter();
        b.type = 'bandpass';
        b.frequency.value = fr * lerp(0.92, 1.16, clamp(p - 0.6));
        b.Q.value = i ? 7 : 5;
        const bg = c.createGain();
        bg.gain.value = i ? 0.55 : 1;
        m.connect(b);
        b.connect(bg);
        bg.connect(D);
      }
      if (o.whisper) this.nz(m, t, L, 0.5, { k: 'pink', f: 1500, q: 0.3, a: 0.02 });
      else {
        this.osc(m, t, f, L, 0.5, { w: 'sawtooth', a: 0.025, to: f * (0.95 + 0.08 * Math.sin(k * 3.7)), hold: true });
        this.nz(m, t, 0.03, 0.12, { f: 2500, q: 0.6 });
      }
      t += sp * (0.85 + 0.35 * Math.abs(Math.sin(k * 1.9)));
      k++;
    }
  }
  hush() {
    if ('speechSynthesis' in window && this.sysVoice) speechSynthesis.cancel();
  }
  /** quieten the world while paused */
  mute(on: boolean) {
    if (!this.c) return;
    const t = this.c.currentTime;
    for (const k of ['sfx', 'amb', 'voice'] as const) {
      const g = this.bus[k].gain;
      g.cancelScheduledValues(t);
      g.setTargetAtTime(on ? 0 : k === 'sfx' ? settings.sfx : k === 'amb' ? settings.sfx * 0.85 : settings.voice * VOICE_UP, t, 0.08);
    }
  }
  close() {
    this.off = true;
    this.c?.close();
    this.c = null;
  }
}
