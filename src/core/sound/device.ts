// What a voice comes out of. A device is a few filters that stay for as long as somebody is talking through them.
import type { Node_, Syn } from './syn';

/** a walkie-talkie, a telephone, a loudspeaker on a pole, a cassette, a television, a car radio, the other side of a wall, under water, a tin can on a line */
export type Dev = 'radio' | 'phone' | 'pa' | 'tape' | 'tv' | 'car' | 'wall' | 'water' | 'can';
interface Box {
  into: Node_;
  out: GainNode;
  to: Node_ | null;
  till: number;
  src: AudioScheduledSourceNode[];
}
export class Devices {
  private b = new Map<Dev, Box>();
  constructor(private S: Syn) {}
  /** the way in. `sec` is how long it will be needed */
  into(d: Dev, to: Node_, sec: number): Node_ {
    const S = this.S,
      now = S.c!.currentTime;
    this.tidy(now);
    const b = this.build(d);
    b.out.connect(to);
    b.to = to;
    b.till = now + sec;
    this.b.get(d)?.out.disconnect();
    this.b.set(d, b);
    return b.into;
  }
  tidy(now = this.S.c?.currentTime ?? 0) {
    for (const [d, b] of this.b)
      if (now > b.till) {
        b.out.disconnect();
        for (const s of b.src) s.stop();
        this.b.delete(d);
      }
  }
  private curve(k: number) {
    const n = 257,
      a = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * 2 - 1;
      a[i] = Math.tanh(x * k) / Math.tanh(k);
    }
    return a;
  }
  private build(d: Dev): Box {
    const S = this.S,
      c = S.c!,
      out = c.createGain(),
      box: Box = { into: out, out, to: null, till: 0, src: [] };
    const drive = (to: Node_, k: number) => {
      const w = c.createWaveShaper();
      w.curve = this.curve(k);
      w.connect(to);
      return w;
    };
    if (d === 'radio') {
      out.gain.value = 0.21;
      box.into = S.gain(S.filt(S.filt(drive(S.filt(out, 'lowpass', 2900, 0.5), 2.2), 'highpass', 420, 0.8), 'lowpass', 2700, 1.5), 1.5);
    } else out.gain.value = 1;
    return box;
  }
}
