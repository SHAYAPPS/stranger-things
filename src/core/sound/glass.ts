// A drinking glass on a shelf, and somebody who holds a note. Nothing about it is magic: it needs its own pitch, a clean one, and time. First it rings along,
// then its foot chatters on the board and it begins to walk, and if nobody stops it, it cracks.
import type * as THREE from 'three';
import { clamp, smooth } from '../util';
import type { Sound } from '../sound';
import type { Loop } from './going';

export interface GlassO {
  p?: THREE.Vector3;
  /** its own note, as a number like 84 (C, two octaves above the middle: one above the note Wren hums) */ note?: number;
  v?: number;
  /** false: it rings and walks and never breaks */ breaks?: boolean;
  /** it has cracked */ on?: () => void;
}
export class Glass {
  /** 0 to 1: how far it swings. For a picture that shivers, and water in it that makes rings */ k = 0;
  /** centimetres it has walked */ walked = 0;
  cracked = false;
  dead = false;
  private drive = 0;
  private full = 0;
  private ring?: Loop;
  private walk?: Loop;
  constructor(
    private S: Sound,
    private o: GlassO = {},
  ) {}
  private get r() {
    return Math.pow(2, ((this.o.note ?? 84) - 84) / 12);
  }
  /** somebody holds a note: how loud, 0 to 1, and how many semitones beside the note of the glass (whole octaves do not count). Say it every frame, or once and 0 later */
  sing(loud: number, off = 0) {
    off -= 12 * Math.round(off / 12);
    this.drive = clamp(loud) * Math.exp(-((off / 0.4) ** 2));
  }
  /** called by A.frame */
  step(dt: number) {
    if (this.dead || this.S.muted) return;
    const to = this.drive;
    this.k += (to - this.k) * (1 - Math.exp(-dt * (to > this.k ? 0.7 : 1.5)));
    const w = smooth(0.42, 0.95, this.k);
    this.walked += w * dt * 0.8;
    if (this.k > 0.004 || this.ring) {
      this.ring ??= this.S.loop('glassring', { p: this.o.p, v: 0, r: this.r, rev: 0.25, ref: 2 });
      this.walk ??= this.S.loop('glasswalk', { p: this.o.p, v: 0, ref: 2 });
      const v = this.o.v ?? 1;
      this.ring.vol(v * Math.pow(this.k, 1.3), 0.05);
      this.walk.vol(v * w, 0.06).rate(0.75 + 0.6 * w, 0.1);
    }
    this.full = this.k > 0.9 ? this.full + dt : 0;
    if (this.full > 0.8 && this.o.breaks !== false) this.crack();
  }
  /** it has had enough */
  crack() {
    if (this.dead) return;
    this.stop(0.01);
    this.cracked = true;
    this.k = 0;
    this.S.sfx('glasscrack', { p: this.o.p, v: this.o.v ?? 1, r: this.r });
    this.o.on?.();
  }
  stop(t = 0.5) {
    this.dead = true;
    this.ring?.stop(t);
    this.walk?.stop(Math.min(t, 0.1));
  }
}
