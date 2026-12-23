// The bicycle you sit on: what its tires say about the ground, the chain while you push, the wind in your ears. Runs by itself. The card in the spokes
// belongs to whoever puts it there (`A.loop('spokes')`), the bell, the brakes and the falls to src/play/bike.ts.
import { E } from '../engine';
import type { World } from '../world';
import { clamp } from '../util';
import type { Sound } from '../sound';
import type { Loop } from './going';
import { floorOf, type Floor } from './steps';

const TIRE: Partial<Record<Floor, string>> = {
  planks: 'tireplanks',
  stairs: 'tireplanks',
  wood: 'tireplanks',
  gravel: 'tiregravel',
  leaves: 'tiregravel',
  sand: 'tiregrass',
  grass: 'tiregrass',
  mud: 'tiregrass',
  silt: 'tiregrass',
  wet: 'tirewet',
  water: 'tirewet',
};
export class WheelSound {
  private on = '';
  private tire?: Loop;
  private chain?: Loop;
  private wind?: Loop;
  private t = 0;
  private was = 0;
  constructor(private S: Sound) {}
  frame(dt: number) {
    const S = this.S,
      P = E.player,
      b = P?.bike,
      w = E.world as World | undefined;
    if (!b || !w || S.muted) return this.on ? this.leave() : undefined;
    const v = Math.abs(b.v),
      push = b.v > 0.4 && (b.v - this.was) / Math.max(dt, 0.001) > 0.35;
    this.was = b.v;
    if ((this.t -= dt) < 0) {
      this.t = 0.12;
      const n = TIRE[floorOf(w.foot(b.g.position))] ?? 'tireroad';
      if (n !== this.on) {
        this.tire?.stop(0.06);
        this.on = n;
        this.tire = S.loop(n, { v: 0 });
      }
    }
    this.tire?.vol((P as any).air ? 0 : Math.pow(clamp(v / 5, 0, 1.5), 1.1), 0.06).rate(0.55 + 0.09 * v, 0.1);
    this.chain ??= S.loop('chain', { v: 0 });
    this.chain.vol(push ? 0.5 + 0.06 * v : 0, 0.1).rate(0.6 + 0.09 * v, 0.12);
    const k = clamp((v - 3.5) / 7);
    if (k > 0 || this.wind) {
      this.wind ??= S.loop('wind', { v: 0 });
      this.wind.vol(0.5 * k * k, 0.3).rate(0.9 + 0.5 * k, 0.4);
    }
  }
  leave() {
    for (const l of [this.tire, this.chain, this.wind]) l?.stop(0.15);
    this.tire = this.chain = this.wind = undefined;
    this.on = '';
  }
}
