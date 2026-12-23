// The Lamplighter, as far as ears go. You hear it before you see it: a lamp that hums where there is no lamp, three hertz too high, and nothing taps on it,
// and everything that lives has stopped. When it has gone they begin again: that is how you know. Runs by itself wherever a level has one (`w.obj.lamp`),
// also while a scene is playing. What it does at one moment (a step, the shriek, the three taps) is asked for by whoever moves it: A.sfx('lampstep') and so on.
import * as THREE from 'three';
import { E } from '../engine';
import type { World } from '../world';
import { clamp, damp } from '../util';
import type { Sound } from '../sound';
import type { Loop } from './going';

/** what holds its breath: loops and effects made by something that is alive */
export const ALIVE = new Set(
  'crickets birds chorus cicadas flies purr hamster kids moth owl fly mouse cat bark gull crow geese loon sniff howl whine moose acorn'.split(' '),
);
/** how far away it can be felt, metres */
const FAR = 24;
export class LampSound {
  /** 0 to 1: how much everything that lives holds its breath */ hush = 0;
  /** metres to it, 99 if there is none */ d = 99;
  /** 0 to 1: you are in a wardrobe, under a boat, behind the coats */ inside = 0;
  private hum?: Loop;
  private glass?: Loop;
  private p = new THREE.Vector3();
  private t = 0;
  /** until when it hums, until when it does not */ private on = 9;
  private off = 0;
  private wall = 0;
  private look = 0;
  private pump = 0;
  private puff = 0;
  private cried = new WeakMap<object, number>();
  constructor(private S: Sound) {}
  /** it cries out in full only the first time; whoever has heard it once needs less of it */
  cry() {
    const w = E.world as unknown as object;
    if (!w) return 1;
    const n = this.cried.get(w) ?? 0;
    this.cried.set(w, n + 1);
    return n ? Math.max(0.42, 0.7 - 0.09 * n) : 1;
  }
  frame(dt: number, ear: THREE.Vector3) {
    const S = this.S,
      w = E.world as World | undefined,
      L = w?.obj.lamp;
    this.t += dt;
    const there = !!L?.pos && L.vis !== false && !S.muted,
      st: string = there ? (L.state ?? 'post') : '',
      open = there ? clamp(L.open ?? 0) : 0;
    if (there) this.p.set(L.pos.x, L.pos.y + 3.45 - 0.9 * open, L.pos.z);
    this.d = there ? this.p.distanceTo(ear) : 99;
    const near = clamp((FAR - this.d) / 11),
      out = st === 'stun' ? 0 : near * (E.cine ? 0.6 : 1);
    /* quickly, one after the other; and they do not trust it for a long time */
    this.hush = damp(this.hush, out, out > this.hush ? 1.3 : 0.38, dt);
    this.inside = damp(this.inside, E.player?.hidden && !E.cine ? 1 : 0, 5, dt);
    this.own(dt, st);
    if (!there || this.d > 48) return this.leave();
    if ((this.look -= dt) < 0) {
      this.look = 0.4;
      this.wall = S.walls.between(w!, ear, this.p);
    }
    // ---- the hum. While it stands there as a lamp it forgets now and then to hum, for as long as a breath
    if (this.t > this.on) {
      this.off = this.t + S.rand(0.8, 1.7);
      this.on = this.off + S.rand(7, 19);
    }
    const mute = (st === 'post' || st === 'lure') && this.t < this.off,
      shine = clamp(L.bright ?? 1),
      v = (mute ? 0 : st === 'hunt' ? 1.05 : st === 'search' ? 0.8 : st === 'stun' ? 0.6 : 0.62) * shine * (1 - 0.6 * this.wall),
      hot = clamp(S.tension);
    this.hum ??= S.loop('lamp', { p: this.p.clone(), v: 0, ref: 6, bus: 'sfx', rev: 0.2 });
    this.hum
      .at(this.p)
      .vol(v, mute ? 0.06 : 0.3)
      /* hit by a flash it sinks by a whole tone. That is what fright sounds like in there */
      .rate(st === 'stun' ? 0.891 : 1 + 0.03 * open + (st === 'hunt' ? 0.06 * hot : 0), st === 'stun' ? 0.12 : 0.5);
    this.hum.dull?.(Math.min(9000, 20000 * Math.pow(0.05, this.wall)), 0.3);
    // ---- it runs: a wet finger on the edge of a glass, and the nearer it is the higher it goes
    const run = st === 'hunt' && !E.cine;
    if (run || this.glass) {
      this.glass ??= S.loop('lampglass', { p: this.p.clone(), v: 0, ref: 7, rev: 0.25 });
      const k = clamp(1 - this.d / 26);
      this.glass
        .at(this.p)
        .vol(run ? (0.3 + 0.7 * k) * (1 - 0.5 * this.wall) : 0, run ? 0.5 : 0.35)
        .rate(0.84 + 0.5 * k, 0.4);
      if (!run && this.hush < 0.95 && st !== 'hunt') {
        this.glass.stop(0.5);
        this.glass = undefined;
      }
    }
  }
  /** what you hear of yourself: somebody who holds their breath has a loud heart */
  private own(dt: number, st: string) {
    const S = this.S,
      k = Math.max(st === 'hunt' || st === 'search' ? clamp(1.1 - this.d / 15) : 0, this.inside > 0.4 && this.d < 40 ? clamp(0.95 - this.d / 26) : 0);
    if (E.cine || S.muted || !E.player?.a) return;
    if (this.inside > 0.4 && (this.puff -= dt) < 0) {
      /* in and out; and when it is very near, not at all */
      if (this.d > 4.5) S.sfx('breath', { v: 0.3 + 0.45 * k, r: S.rand(1.12, 1.22), bus: 'own', rev: 0 });
      this.puff = 2.9 - 1.1 * k + S.rand(0, 0.4);
    }
    if (k > 0.16 && (this.inside > 0.4 || st === 'hunt') && (this.pump -= dt) < 0) {
      S.sfx('heart', { v: 0.18 + 0.55 * k, bus: 'own', rev: 0, r: 1 });
      this.pump = 60 / (74 + 62 * k);
    }
  }
  leave() {
    this.hum?.stop(0.5);
    this.glass?.stop(0.4);
    this.hum = this.glass = undefined;
  }
}
