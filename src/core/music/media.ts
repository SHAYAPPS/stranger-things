// What a song is heard through. The recording is always the same; the box it comes out of makes it 1962, or a parking lot, or the bottom of a lake.
import type { Medium } from '../songs';
import { drive } from './desk';
import { noise } from './singer';
export interface Box {
  /** connect the song here, and take the sound from here */
  in: AudioNode;
  out: GainNode;
  /** how much of it goes to the room, unless the scene says otherwise */
  rev: number;
  /** its own noise (hiss, crackle, hum) starts and stops with the box */
  stop(t: number): void;
}
type Eq = [BiquadFilterType, number, number, number?];
export interface Kind {
  eq: Eq[];
  /** how hard the little amplifier works, and what comes after it */
  drive?: number;
  post?: Eq[];
  /** slow and fast unsteadiness of the motor: [times a second, seconds] */
  wow?: [number, number][];
  /** walls: [seconds later, how loud] */
  slap?: [number, number][];
  /** hiss: colour of the noise and its strength; crackle: dust in the groove */
  hiss?: [number, number];
  crackle?: number;
  rev?: number;
  /** so that the same record is as loud in every box: -22 LUFS (below the lake: -24) */
  gain?: number;
}
const KIND: Record<Medium, Kind> = {
  air: { eq: [], rev: 0.12 },
  /** a kitchen radio, a truck radio: a hand-sized speaker and forty miles of night */
  am: {
    eq: [
      ['highpass', 190, 0],
      ['peaking', 1700, 0.8, 4],
    ],
    drive: 1.7,
    post: [
      ['lowpass', 3900, 1],
      ['lowpass', 4300, 0],
    ],
    hiss: [2600, 0.0035],
    rev: 0.05,
    gain: 0.8,
  },
  /** a cassette in the ears */
  tape: {
    eq: [['peaking', 95, 0.8, 3]],
    drive: 1.2,
    post: [['lowpass', 9000, 0]],
    wow: [
      [0.61, 0.0011],
      [7.3, 0.00005],
    ],
    hiss: [6500, 0.0045],
    rev: 0,
    gain: 1.1,
  },
  /** walnut, chrome, fifteen inches of paper cone */
  jukebox: {
    eq: [
      ['lowshelf', 130, 0, 4],
      ['peaking', 210, 1.2, 2],
      ['peaking', 2600, 0.8, 3],
    ],
    drive: 1.5,
    post: [['lowpass', 6800, 0]],
    crackle: 0.05,
    rev: 0.16,
    gain: 0.81,
  },
  /** a loudspeaker on a wall: the lanes, a projector, a clock radio */
  speaker: {
    eq: [
      ['highpass', 300, 0],
      ['peaking', 1150, 1.3, 5],
    ],
    drive: 1.9,
    post: [['lowpass', 4600, 1]],
    rev: 0.24,
    gain: 0.745,
  },
  /** the size of a lunch box, hung on a car window since 1954 */
  drivein: {
    eq: [
      ['highpass', 430, 3],
      ['peaking', 930, 2.6, 8],
    ],
    drive: 2.6,
    post: [
      ['lowpass', 2700, 2],
      ['lowpass', 3400, 0],
    ],
    crackle: 0.03,
    hiss: [1800, 0.004],
    rev: 0.1,
    gain: 0.49,
  },
  hall: {
    eq: [['lowpass', 6500, 0]],
    slap: [
      [0.061, 0.32],
      [0.097, 0.22],
    ],
    rev: 0.85,
    gain: 1.16,
  },
  gym: {
    eq: [
      ['peaking', 420, 0.9, 3],
      ['lowpass', 6000, 0],
    ],
    slap: [
      [0.043, 0.42],
      [0.081, 0.34],
      [0.127, 0.24],
      [0.19, 0.14],
    ],
    rev: 0.55,
    gain: 0.96,
  },
  /** four inches of speaker behind a coin door */
  cabinet: {
    eq: [
      ['highpass', 150, 0],
      ['peaking', 540, 1.2, 4],
      ['peaking', 2300, 1.6, 3],
    ],
    drive: 1.5,
    post: [['lowpass', 5200, 0]],
    rev: 0.12,
    gain: 0.8,
  },
  phone: {
    eq: [
      ['highpass', 330, 3],
      ['peaking', 1900, 1, 5],
    ],
    drive: 2.4,
    post: [
      ['lowpass', 3100, 2],
      ['lowpass', 3500, 0],
    ],
    hiss: [2200, 0.005],
    rev: 0,
    gain: 0.52,
  },
  /** nine fathoms down, through a door */
  drowned: {
    eq: [
      ['highpass', 70, 0],
      ['lowpass', 520, 2],
      ['lowpass', 700, 0],
    ],
    wow: [
      [0.17, 0.0068],
      [0.43, 0.0016],
    ],
    rev: 1.1,
    gain: 0.87,
  },
};
let dust: Float32Array<ArrayBuffer> | null = null;
/** build a box. `wide`: it is worn on the head, so it may use both ears */
export function box(c: BaseAudioContext, m: Medium | Kind, wide = false): Box {
  const k = typeof m === 'string' ? KIND[m] : m,
    run: AudioScheduledSourceNode[] = [],
    G = (v: number, to?: AudioNode | AudioParam) => {
      const g = c.createGain();
      g.gain.value = v;
      if (to) g.connect(to as AudioNode);
      return g;
    },
    eq = (l: Eq[] | undefined, from: AudioNode) => {
      for (const [ty, f, q, db] of l ?? []) {
        const b = c.createBiquadFilter();
        b.type = ty;
        b.frequency.value = f;
        b.Q.value = q;
        b.gain.value = db ?? 0;
        from.connect(b);
        from = b;
      }
      return from;
    },
    out = G(k.gain ?? 1),
    first = G(1);
  let at: AudioNode = eq(k.eq, first);
  if (k.wow) {
    const make = (turn: number) => {
      const d = c.createDelay(0.1);
      d.delayTime.value = 0.012;
      for (const [f, s] of k.wow!) {
        const o = c.createOscillator();
        o.frequency.value = f * turn;
        o.connect(G(s * (turn === 1 ? 1 : -0.8), d.delayTime));
        o.start();
        run.push(o);
      }
      return d;
    };
    const a = make(1);
    at.connect(a);
    if (wide) {
      const b = make(1.13),
        j = c.createChannelMerger(2);
      at.connect(b);
      a.connect(j, 0, 0);
      b.connect(j, 0, 1);
      at = j;
    } else at = a;
  }
  if (k.drive) {
    const s = c.createWaveShaper();
    s.curve = drive(k.drive);
    at.connect(s);
    at = s;
  }
  at = eq(k.post, at);
  at.connect(out);
  for (const [t, v] of k.slap ?? []) {
    const d = c.createDelay(0.3);
    d.delayTime.value = t;
    at.connect(d);
    d.connect(G(v, out));
  }
  if (k.hiss) {
    const s = c.createBufferSource(),
      b = c.createBiquadFilter();
    s.buffer = noise(c);
    s.loop = true;
    b.type = 'bandpass';
    b.frequency.value = k.hiss[0];
    b.Q.value = 0.3;
    s.connect(b);
    b.connect(G(k.hiss[1], out));
    s.start();
    run.push(s);
  }
  if (k.crackle) {
    if (!dust) {
      /* eight seconds of dust: many tiny ticks, a few that are not */
      dust = new Float32Array(8 * 22050);
      for (let i = 0, q = 91; i < dust.length; i++) {
        q = (q * 16807) % 2147483647;
        const x = q / 2147483647;
        if (x > 0.9992) {
          const v = (x > 0.99994 ? 0.9 : 0.22) * (i % 2 ? 1 : -1);
          for (let n = 0; n < 14 && i + n < dust.length; n++) dust[i + n] += v * (n % 2 ? -0.7 : 1) * 0.72 ** n;
        }
      }
    }
    const b = c.createBuffer(1, dust.length, 22050),
      s = c.createBufferSource();
    b.copyToChannel(dust, 0);
    s.buffer = b;
    s.loop = true;
    s.connect(G(k.crackle, out));
    s.start();
    run.push(s);
  }
  return {
    in: first,
    out,
    rev: k.rev ?? 0,
    stop(t) {
      for (const s of run) s.stop(t);
    },
  };
}
