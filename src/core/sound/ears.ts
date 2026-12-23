// June's recorder, as far as it listens: headphones on, a microphone in the hand. The world steps back, and whatever you point at comes forward: louder,
// clearer, nearer than it is. The deck in her hands, the needle on it and the tapes belong to src/play/deck.ts; this says what they show.
import * as THREE from 'three';
import { clamp, damp } from '../util';
import type { Sound } from '../sound';
import type { Loop } from './going';
import type { Noise } from './emit';

/** a finished take. A name and its settings, never the sound itself: it is made again whenever it is played */
export interface Take {
  id: string;
  /** what June writes on the tape */ label: string;
  /** the loop it is made of */ loop?: string;
  /** or the effect that comes now and then */ name?: string;
  every?: [number, number];
  pitch?: number;
  /** 0 to 1: how well she pointed at it, and how still she held it */ clear: number;
  sec: number;
}
export class Ears {
  on = false;
  /** 0 to 1, on its way in or out */ k = 0;
  /** what the microphone points at, or nothing */ aim: Noise | null = null;
  /** what June would write on the tape */ get label() {
    return this.aim?.label ?? '';
  }
  /** 0 to 1: how well it is aimed at the thing. From about 0.75 it is worth keeping */ focus = 0;
  /** 0 to 1: the needle. It jumps with what is heard, also without any sound */ needle = 0;
  /** 0 to 1: how much the hand shakes and the cable scrapes */ rough = 0;
  private hiss?: Loop;
  private hand?: Loop;
  private dir = new THREE.Vector3();
  private was = new THREE.Vector3();
  private kick = 0;
  private slow = 0;
  private flick = 0;
  constructor(private S: Sound) {}
  set(on: boolean) {
    if (on === this.on) return;
    this.on = on;
    const S = this.S;
    S.near.again();
    if (on) {
      this.was.set(0, 0, 0);
      S.sfx('plug', { v: 0.5, bus: 'own' });
      this.hiss = S.loop('tapehiss', { v: 0, bus: 'own' });
      this.hand = S.loop('handling', { v: 0, bus: 'own' });
      this.hiss.vol(0.55, 0.3);
    } else {
      S.sfx('unplug', { v: 0.5, bus: 'own' });
      this.hiss?.stop(0.15);
      this.hand?.stop(0.1);
      this.hiss = this.hand = undefined;
      this.aim = null;
      this.focus = this.needle = 0;
    }
  }
  /** an effect that belongs to what is aimed at has just been heard */
  struck(lv: number) {
    this.kick = clamp((lv + 52) / 28, 0.2, 1);
  }
  /** `at`: how loud a thing arrives, in the direction the camera looks. Called by A.frame before the noises are placed */
  frame(dt: number, cam: THREE.Camera) {
    this.k = damp(this.k, this.on ? 1 : 0, 7, dt);
    this.S.mix.aside(this.k);
    if (!this.on) return;
    const e = cam.matrixWorld.elements,
      d = this.dir.set(-e[8], -e[9], -e[10]),
      turn = this.was.lengthSq() ? this.was.angleTo(d) / Math.max(dt, 0.004) : 0;
    this.was.copy(d);
    this.rough = damp(this.rough, clamp((turn - 0.5) / 2.4), turn > 1 ? 9 : 2.6, dt);
    this.hand?.vol(0.9 * this.rough, 0.05).rate(0.9 + 0.3 * this.rough);
    /* the best aimed of everything that can be heard */
    const ear = this.S.head;
    let best = 0;
    this.aim = null;
    for (const x of this.S.near.heard()) {
      const f = this.aimed(x.n.p, ear);
      if (f > 0.02 && f + 0.004 * x.lv > best - 1) {
        best = f + 0.004 * x.lv + 1;
        this.aim = x.n;
        this.focus = f * (1 - 0.7 * this.rough);
        this.slow = clamp((x.lv + 30 * f + 50) / 34);
      }
    }
    if (!this.aim) this.focus = this.slow = 0;
    this.kick = Math.max(0, this.kick - dt * 2.1);
    if ((this.flick -= dt) < 0) this.flick = 0.05 + 0.06 * Math.random();
    const loop = this.aim?.loop ? this.slow * this.focus * (0.86 + 2.2 * this.flick) : 0;
    this.needle = damp(this.needle, Math.max(loop, this.kick * this.focus, 0.05 + 0.75 * this.rough), 16, dt);
  }
  /** 0 to 1: does the microphone point at it? Full within 7 degrees, nothing beyond 28 */
  aimed(p: THREE.Vector3, ear: THREE.Vector3) {
    const x = p.x - ear.x,
      y = p.y - ear.y,
      z = p.z - ear.z,
      l = Math.hypot(x, y, z) || 1,
      a = (Math.acos(clamp((x * this.dir.x + y * this.dir.y + z * this.dir.z) / l, -1, 1)) * 180) / Math.PI,
      k = clamp((28 - a) / 21);
    return k * k * (3 - 2 * k);
  }
  /** what is on the tape after `sec` seconds, or nothing if she pointed at nothing */
  take(sec: number, clear = this.focus): Take | null {
    const n = this.aim;
    if (!n) return null;
    return {
      id: n.id,
      label: n.label,
      loop: n.loop,
      name: n.loop ? undefined : (n.name ?? n.id),
      every: n.every,
      pitch: n.pitch,
      clear: clamp(clear),
      sec,
    };
  }
}
/** a take, played back: out of a small loudspeaker, with the hiss of the tape. It is a loop like any other: vol, at, stop */
export class Playback implements Loop {
  dead = false;
  /** seconds since it began */ t = 0;
  private l?: Loop;
  private hiss?: Loop;
  private next = 0.5;
  private v: number;
  constructor(
    private S: Sound,
    readonly take: Take,
    private o: { p?: THREE.Vector3; v?: number; ref?: number; /** false: stop at the end */ again?: boolean } = {},
  ) {
    this.v = o.v ?? 1;
    const at = { p: o.p, ref: o.ref ?? 2.4, rev: 0.12, tape: true };
    S.sfx('play', { p: o.p, v: 0.5 });
    this.hiss = S.loop('tapehiss', { ...at, v: 0.5 * this.v });
    if (take.loop) this.l = S.loop(take.loop, { ...at, v: this.v, r: take.pitch, dull: this.clear });
  }
  /** what was badly aimed at comes back dull */
  private get clear() {
    return 900 + 5000 * this.take.clear;
  }
  /** called by A.frame */
  step(dt: number) {
    if (this.dead || this.S.muted) return;
    this.t += dt;
    if (this.take.name && this.t > this.next) {
      this.next = this.t + Math.max(1.2, 0.35 * this.S.rand(...(this.take.every ?? [4, 8])));
      this.S.sfx(this.take.name, { p: this.o.p, v: this.v, r: this.take.pitch, tape: true, dull: this.clear, ref: this.o.ref });
    }
    if (!this.o.again && this.t > this.take.sec) this.stop();
  }
  vol(v: number, t?: number) {
    this.v = v;
    this.l?.vol(v, t);
    this.hiss?.vol(0.5 * v, t);
    return this;
  }
  rate(r: number, t?: number) {
    this.l?.rate(r * (this.take.pitch ?? 1), t);
    return this;
  }
  at(p: { x: number; y: number; z: number }) {
    this.o.p?.set(p.x, p.y, p.z);
    this.l?.at(p);
    this.hiss?.at(p);
    return this;
  }
  /** the key jumps up, and the motor runs down */
  stop() {
    if (this.dead) return;
    this.dead = true;
    this.S.sfx('stop', { p: this.o.p, v: 0.5 });
    this.l?.rate(0.35, 0.16).stop(0.1);
    this.hiss?.stop(0.08);
  }
}
