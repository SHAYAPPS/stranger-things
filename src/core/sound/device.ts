// What a voice comes out of. Built for one line and taken away after it. The boxes themselves are the ones that songs come out of (music/media.ts).
import { box, type Box, type Kind } from '../music/media';
import type { Node_, Syn } from './syn';

/** a walkie-talkie, a telephone, a loudspeaker on a pole, a cassette, a television, a car radio, the other side of a wall, under water, a tin can on a line */
export type Dev = 'radio' | 'phone' | 'pa' | 'tape' | 'tv' | 'car' | 'wall' | 'water' | 'can' | 'drivein';
/** `gain` brings each to where a voice without anything in between would be, or a little under it: tests/sound.mjs voices */
const KIND: Record<Dev, Kind> = {
  /* two for nineteen dollars, and you have to press the button */
  radio: {
    eq: [
      ['highpass', 420, 0],
      ['lowpass', 2700, 2],
    ],
    drive: 2.4,
    post: [['lowpass', 2900, 0]],
    hiss: [2300, 0.0032],
    gain: 0.35,
  },
  phone: {
    eq: [
      ['highpass', 330, 2],
      ['peaking', 1900, 0.9, 4],
    ],
    drive: 1.9,
    post: [
      ['lowpass', 3100, 2],
      ['lowpass', 3500, 0],
    ],
    hiss: [2200, 0.0014],
    gain: 0.42,
  },
  /* the principal, the drive-in, the man on Lantern Night: every house on the street says it again */
  pa: {
    eq: [
      ['highpass', 360, 1],
      ['peaking', 1500, 0.9, 5],
    ],
    drive: 2.1,
    post: [['lowpass', 4100, 1]],
    slap: [
      [0.115, 0.34],
      [0.232, 0.21],
      [0.29, 0.12],
    ],
    rev: 0.4,
    gain: 0.36,
  },
  /* June's recorder: a roof, a slow motor, and the air of the room it was made in */
  tape: {
    eq: [
      ['highpass', 150, 0],
      ['peaking', 1250, 0.7, 3],
    ],
    drive: 1.5,
    post: [
      ['lowpass', 5000, 0],
      ['lowpass', 6000, 0],
    ],
    wow: [
      [0.55, 0.0016],
      [6.1, 0.00006],
    ],
    hiss: [5200, 0.0046],
    gain: 0.6,
  },
  tv: {
    eq: [
      ['highpass', 190, 0],
      ['peaking', 950, 0.9, 3],
    ],
    drive: 1.4,
    post: [['lowpass', 5200, 1]],
    gain: 0.66,
  },
  car: {
    eq: [
      ['highpass', 170, 1],
      ['peaking', 240, 1.6, 3],
      ['peaking', 1700, 0.8, 4],
    ],
    drive: 1.8,
    post: [
      ['lowpass', 3500, 1],
      ['lowpass', 4300, 0],
    ],
    hiss: [2600, 0.0028],
    gain: 0.4,
  },
  /* you can hear who it is and that it matters, and not a word */
  wall: {
    eq: [
      ['lowpass', 560, 1],
      ['lowpass', 760, 0],
    ],
    gain: 0.86,
  },
  water: {
    eq: [
      ['highpass', 90, 0],
      ['lowpass', 620, 3],
      ['lowpass', 900, 0],
    ],
    wow: [
      [0.21, 0.0052],
      [0.6, 0.0012],
    ],
    rev: 0.8,
    gain: 0.9,
  },
  can: {
    eq: [
      ['highpass', 480, 1],
      ['peaking', 830, 6, 12],
      ['peaking', 1660, 7, 9],
      ['peaking', 2550, 7, 6],
    ],
    drive: 1.2,
    post: [['lowpass', 3300, 0]],
    gain: 0.6,
  },
  drivein: {
    eq: [
      ['highpass', 430, 3],
      ['peaking', 930, 2.2, 7],
    ],
    drive: 2.4,
    post: [
      ['lowpass', 2700, 2],
      ['lowpass', 3400, 0],
    ],
    crackle: 0.02,
    hiss: [1800, 0.003],
    gain: 0.3,
  },
};
export class Devices {
  private b = new Map<Dev, { x: Box; till: number; extra: { disconnect(): void }[] }>();
  constructor(private S: Syn & { bus: Record<string, GainNode> }) {}
  /**
   * The way in. `sec` is how long it will be needed. `far`, 0 to 1, is for walkie-talkies: at 0.5 words begin to break up, at 1 hardly one comes through.
   * One device at a time of each kind: whoever speaks into it last has it
   */
  into(d: Dev, to: Node_, sec: number, far = 0): Node_ {
    const S = this.S,
      c = S.c!,
      now = c.currentTime;
    this.tidy(now);
    this.drop(d);
    const x = box(c, KIND[d] ?? KIND.radio),
      extra: { disconnect(): void }[] = [];
    x.out.connect(to);
    if (x.rev && S.bus.hall) {
      const g = S.gain(S.bus.hall, x.rev * 0.5);
      x.out.connect(g);
      extra.push(g);
    }
    let into: Node_ = x.in;
    if (d === 'radio' && far > 0.05) {
      /* it comes and goes: the voice ducks away for a moment, and what is left is the air between you */
      const g = S.gain(x.in, 1),
        n = S.gain(x.in, 0),
        s = c.createBufferSource();
      s.buffer = S.nb.white;
      s.loop = true;
      s.connect(n);
      s.start();
      for (let t = 0.15 + 0.5 * S.r(); t < sec; t += 0.12 + (1.3 - far) * (0.3 + 1.4 * S.r())) {
        const len = 0.05 + 0.26 * far * S.r(),
          deep = 1 - Math.min(1, 0.5 + far * (0.4 + 0.6 * S.r()));
        g.gain.setTargetAtTime(deep, now + t, 0.006);
        n.gain.setTargetAtTime(0.13 + 0.12 * far, now + t, 0.008);
        g.gain.setTargetAtTime(1, now + t + len, 0.01);
        n.gain.setTargetAtTime(0.02 * far, now + t + len, 0.02);
      }
      extra.push(n, { disconnect: () => s.stop() });
      into = g;
    }
    this.b.set(d, { x, till: now + sec, extra });
    return into;
  }
  private drop(d: Dev) {
    const b = this.b.get(d);
    if (!b) return;
    this.b.delete(d);
    b.x.out.disconnect();
    b.x.stop(this.S.c!.currentTime);
    for (const e of b.extra) e.disconnect();
  }
  /** whoever was talking into it has stopped */
  cut(d: Dev) {
    const b = this.b.get(d);
    if (b) b.till = Math.min(b.till, (this.S.c?.currentTime ?? 0) + 0.15);
  }
  tidy(now = this.S.c?.currentTime ?? 0) {
    for (const [d, b] of [...this.b]) if (now > b.till) this.drop(d);
  }
  /** somebody is talking through one of these at this moment */
  on(d: Dev) {
    return (this.b.get(d)?.till ?? -1) > (this.S.c?.currentTime ?? 0);
  }
}
