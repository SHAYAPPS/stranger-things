// Things that make their own noise. A level says what and where (`w.sound(...)`), and this keeps the few that can be heard going: the nearest, the loudest,
// duller with every metre, dull behind a wall, silent when the power is off.
import * as THREE from 'three';
import { E } from '../engine';
import { isTouch } from '../util';
import type { World } from '../world';
import type { Sound } from '../sound';
import type { Going } from './going';
import { FX } from './fx';
import { LOOPS } from './loops';
import { ALIVE } from './lamp';
import { furnish } from './things';

export type NoiseO = {
  /** goes on all the time: a name from loops.ts */ loop?: string;
  /** or now and then: between so many and so many seconds after the last time */ every?: [number, number];
  /** the effect that is played now and then, if it is not called like the thing itself */ name?: string;
  /** 1 is as loud as standing right beside it */ v?: number;
  /** pitch or size, as for A.sfx */ pitch?: number;
  /** it goes out with the lights that have this tag */ tag?: string;
  /** asked five times a second: does it make a noise now? */ on?: () => boolean;
  /** asked just before that: it may have gone somewhere else. Change `p` */ move?: (p: THREE.Vector3, ear: THREE.Vector3) => void;
  /** how far away it can still be made out, in metres. Usually worked out from how loud it is */ r?: number;
};
export type Noise = NoiseO & { id: string; p: THREE.Vector3; /** what June writes on the tape */ label: string; r: number };

/** decibels as they arrive: `lv` standing beside it, `d` metres away */
const arrives = (lv: number, d: number) => lv - 20 * Math.log10((1.6 + 1.15 * (Math.max(d, 1.6) - 1.6)) / 1.6);
/** nobody hears less than this */
const FLOOR = -61;
/** what the air leaves of the treble, in hertz */
export const air = (d: number) => Math.max(1400, 18000 * Math.exp(-d / 20));
/** and what a wall leaves of it, `k` from 0 (none) to 1 */
export const behind = (k: number) => (k > 0 ? 20000 * Math.pow(0.042, Math.min(1, k)) : 20000);
type Live = { l?: Going; at: number; wall: number; seen: number; lv: number; d: number };

export class Near {
  private m = new Map<Noise, Live>();
  private w: World | null = null;
  private t = 0;
  private clock = 0;
  private most = 0;
  private lit = new Map<string, boolean>();
  /** the loops that run beside you, in the same room: the place itself leaves these out (`Air.set`) */ own = new Set<string | undefined>();
  private zone = new WeakMap<Noise, ReturnType<World['zoneAt']>>();
  constructor(private S: Sound) {}
  /** how loud a noise is where it is, LUFS */
  private level(n: Noise) {
    const v = 20 * Math.log10(Math.max(1e-3, n.v ?? 1));
    if (n.loop) return (LOOPS[n.loop] ? LOOPS[n.loop].lv + 20 * Math.log10(LOOPS[n.loop].near ?? 1) : -40) + v;
    return (FX[n.name ?? n.id]?.[0] ?? -40) + v;
  }
  /** has it power, and has nobody told it to be quiet? */
  runs(n: Noise) {
    if (n.on && !n.on()) return false;
    return n.tag ? (this.lit.get(n.tag) ?? true) : true;
  }
  /** everything that can be heard at the moment, loudest first: [the noise, how loud it arrives, how far away] */
  heard() {
    return [...this.m]
      .filter(([, x]) => x.lv > FLOOR)
      .sort((a, b) => b[1].lv - a[1].lv)
      .map(([n, x]) => ({ n, lv: x.lv, d: x.d }));
  }
  /** begin every loop again: the headphones have gone on or off, and they are heard in another way */
  again() {
    for (const x of this.m.values()) {
      x.l?.stop(0.12);
      x.l = undefined;
    }
    this.t = 0;
  }
  clear() {
    for (const x of this.m.values()) x.l?.stop(0.25);
    this.m.clear();
    this.own = new Set();
    this.w = null;
  }
  frame(dt: number, cam: THREE.Vector3) {
    const w = E.world as World | undefined;
    if (w !== this.w) {
      this.clear();
      this.w = w ?? null;
      this.t = 0;
      if (w) furnish(w);
    }
    this.clock += dt;
    this.t -= dt;
    if (!w || this.t > 0 || !w.sounds.length) return;
    this.t = 0.2;
    this.lit.clear();
    for (const l of w.lights) if (l.tag) this.lit.set(l.tag, (this.lit.get(l.tag) ?? false) || l.on);
    const all: [Noise, Live][] = [],
      ears = this.S.ears,
      own = new Set<string | undefined>(),
      here = w.zoneAt(cam);
    for (const n of w.sounds as Noise[]) {
      n.move?.(n.p, cam);
      const d = n.p.distanceTo(cam);
      let x = this.m.get(n);
      const far = d > (n.r || 60) || !this.runs(n);
      if (n.loop && !far && d < (this.own.has(n.loop) ? 32 : 25)) {
        if (!this.zone.has(n)) this.zone.set(n, w.zoneAt(n.p));
        if (this.zone.get(n) === here) own.add(n.loop);
      }
      if (far) {
        if (x) this.quiet(n, x);
        continue;
      }
      if (!x) this.m.set(n, (x = { at: this.clock + (n.every ? this.S.rand(0.3, n.every[1]) : 0), wall: 0, seen: -9, lv: -99, d }));
      x.d = d;
      x.lv = arrives(this.level(n), d) - x.wall * 9;
      if (ears.on) x.lv += 26 * ears.aimed(n.p, cam) - 4;
      all.push([n, x]);
    }
    this.own = own;
    all.sort((a, b) => b[1].lv - a[1].lv);
    const most = (this.most ||= isTouch() ? 4 : 6);
    let k = 0,
      looks = 0;
    for (const [n, x] of all) {
      const on = x.lv > FLOOR && k < most;
      /* is there a wall between? Six looks at a time are plenty */
      if (on && this.clock - x.seen > 0.45 && looks < 6) {
        looks++;
        x.seen = this.clock;
        x.wall = this.S.walls.between(w, cam, n.p);
      }
      if (n.loop) {
        if (!on) {
          this.quiet(n, x);
          continue;
        }
        k++;
        const f = ears.on ? ears.aimed(n.p, cam) : 0,
          v = (n.v ?? 1) * (LOOPS[n.loop]?.near ?? 1) * (1 - 0.62 * x.wall) * this.forward(x, f),
          hz = this.open(Math.min(air(x.d), behind(x.wall)), f);
        if (!x.l) x.l = this.S.loop(n.loop, { p: n.p, v, r: n.pitch, bus: ears.on ? 'own' : 'amb', ref: 1.6, dull: hz }) as Going;
        else x.l.vol(v, 0.3).dull(hz, 0.25).at(n.p);
      } else if (n.every && this.clock > x.at) {
        x.at = this.clock + this.S.rand(n.every[0], n.every[1]);
        if (on && !(this.S.lamp.hush > 0.3 && ALIVE.has(n.name ?? n.id))) {
          const f = ears.on ? ears.aimed(n.p, cam) : 0;
          if (f > 0.4) ears.struck(x.lv);
          this.S.sfx(n.name ?? n.id, {
            p: n.p,
            v: (n.v ?? 1) * this.S.rand(0.75, 1) * (1 - 0.62 * x.wall) * this.forward(x, f),
            r: (n.pitch ?? 1) * this.S.rand(0.95, 1.05),
            bus: ears.on ? 'own' : 'amb',
            dull: this.open(Math.min(air(x.d), behind(x.wall)), f),
          });
        }
        /* nobody stands with a microphone in the rain for forty seconds: what is listened to is not stingy */
      } else if (n.every && ears.aim === n && ears.focus > 0.4) x.at = Math.min(x.at, this.clock + 3.2);
    }
  }
  /** through the headphones: what is aimed at comes up to twelve decibels nearer, but never so near that it hurts; the rest steps back */
  private forward(x: Live, f: number) {
    if (!this.S.ears.on) return 1;
    const up = 13 * f - 9 * (1 - f);
    return Math.pow(10, Math.min(up, -24 - (x.lv - 26 * f + 4)) / 20);
  }
  private open(hz: number, f: number) {
    return this.S.ears.on ? Math.max(1100, Math.min(20000, hz) * (0.12 + 0.88 * f) + 9000 * f) : hz;
  }
  /** it has gone out of hearing. When the power went, it does not stop at once: it runs down */
  private quiet(n: Noise, x: Live) {
    x.lv = -99;
    if (!x.l) return;
    if (!this.runs(n) && x.d < 25) {
      x.l.rate(0.3, 0.35);
      x.l.stop(0.22);
    } else x.l.stop(0.4);
    x.l = undefined;
  }
}
