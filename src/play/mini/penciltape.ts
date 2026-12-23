// A cassette that the machine has eaten. Ease the loop off the roller, wind it back in with a pencil, and then look for the place on it:
// by eye (a counter, a needle, a list in somebody's handwriting) and by ear, because at sixty times the speed people chatter and songs warble.
import { PinchArt, skinOf, sleeveArt } from './h3-fingers';
import { A } from '../../core/audio';
import { SONGS } from '../../core/songs';
import type { Loop } from '../../core/sound';
import { E } from '../../core/engine';
import { canvas, clamp, damp, lerp, rng, smooth, wrapA, PI, TAU } from '../../core/util';
import { Bench, Rub, metal, paper, rr, slip, snd, stick, wood, io, upright, CP, OV, PM, type G } from './h3-bench';
import { ink, write } from './h3-hand';

// ---------------------------------------------------------------- what is on the tape
const CARD: [string, string][] = [
  ['000', 'Weather'],
  ['060', 'Two in a row'],
  ['120', 'Swap shop'],
  ['180', 'Request line. L.!!'],
  ['290', 'Dead air. Sorry'],
  ['350', 'Good night'],
];
export interface Bit {
  /** on the counter: from here to there. The whole tape is 400 */
  from: number;
  to: number;
  /** somebody talks, a song, somebody talks while a song plays, or nothing at all */
  kind: 'talk' | 'song' | 'both' | 'hiss';
  /** how high the voice is (1 is an ordinary one) */
  pitch?: number;
  /** what one hears there, a line at a time */
  say?: string[];
  /** this is the place */
  here?: boolean;
}
/** an evening on the air in October 1984: weather, a dance tune, the swap shop, a caller who does not mind the music, and good night */
export const TAPE: Bit[] = [
  {
    from: 0,
    to: 64,
    kind: 'talk',
    pitch: 1.04,
    say: ['...low of thirty-one, and the lake is as flat as a plate...', "...so if you've left your washing out, it's stiff by now..."],
  },
  { from: 64, to: 128, kind: 'song' },
  {
    from: 128,
    to: 190,
    kind: 'talk',
    pitch: 1.04,
    say: ['...one chest freezer, runs good, smells a little...', '...and one canoe. The *owner* says it floats...'],
  },
  {
    from: 190,
    to: 236,
    kind: 'both',
    pitch: 1.12,
    here: true,
    say: ["...no, leave it *on*, I love this one. I'll just talk over it...", '...I know. I know! I always talk over it...'],
  },
  { from: 236, to: 296, kind: 'song' },
  { from: 296, to: 352, kind: 'hiss', say: ['...'] },
  { from: 352, to: 400, kind: 'talk', pitch: 1.04, say: ["...and that's midnight. Go to bed, Marrow...", '...I mean it. *Both* of you...'] },
];
export interface Wound {
  /** how often the loop was pulled too hard. They can be heard afterwards */
  creases: number;
  /** a twist went as far as the edge of the shell before it was rolled flat */
  jams: number;
  /** the pencil slipped out of the hub */
  slips: number;
  /** how often PLAY was pressed at the wrong place */
  tries: number;
  /** what was listened to on the way, in order (numbers of `tape`) */
  heard: number[];
  secs: number;
}
export interface TapeOpts {
  /** on the cassette, in the hand of whoever recorded it */
  label?: string[];
  /** on the card that belongs to it: where, and what. The counter was never set to zero, so it is only nearly right */
  card?: [string, string][];
  tape?: Bit[];
  /** a song of `src/core/songs.ts` */
  song?: string;
  /** 0 to 2 */
  twists?: number;
  /** where the counter stands when the tape is back in the machine */
  start?: number;
  /** only some of it, in this order */
  parts?: ('loop' | 'wind' | 'find')[];
  /** false: the scene shows itself what is heard (`onHear`) */
  words?: boolean;
  /** the loop is dragged across the head by hand, and for a second somebody is there: deep, slow and gone again */
  onVoice?: () => void;
  onCrease?: (n: number) => void;
  /** it is off the roller */
  onLoop?: () => void;
  onTwist?: () => void;
  onSlip?: () => void;
  /** all of it is back inside */
  onWound?: () => void;
  onHear?: (b: Bit, line: string) => void;
  /** PLAY, at the right place. A moment later the game is over */
  onFound?: () => void;
}

// ---------------------------------------------------------------- sound
/** a voice made of one string and two holes, which goes as fast as the tape does */
class Slur {
  private o: OscillatorNode | null = null;
  private g!: GainNode;
  private f: BiquadFilterNode[] = [];
  private on() {
    const c = A.c;
    if (this.o || !c || c.state !== 'running') return !!this.o;
    const d = A.node({ rev: 0.12, v: 1 });
    this.g = c.createGain();
    this.g.gain.value = 0;
    this.o = c.createOscillator();
    this.o.type = 'sawtooth';
    for (const q of [600, 1100]) {
      const b = c.createBiquadFilter();
      b.type = 'bandpass';
      b.frequency.value = q;
      b.Q.value = 5;
      this.o.connect(b);
      b.connect(this.g);
      this.f.push(b);
    }
    this.g.connect(d);
    this.o.start();
    return true;
  }
  set(f0: number, f1: number, f2: number, v: number, k = 0.03) {
    if (!this.on()) return;
    const t = A.c!.currentTime;
    this.o!.frequency.setTargetAtTime(f0, t, k);
    this.f[0].frequency.setTargetAtTime(f1, t, k);
    this.f[1].frequency.setTargetAtTime(f2, t, k);
    this.g.gain.setTargetAtTime(v, t, k);
  }
  stop() {
    if (!this.o || !A.c) return;
    this.g.gain.setTargetAtTime(0, A.c.currentTime, 0.04);
    this.o.stop(A.c.currentTime + 0.3);
    this.o = null;
    this.f = [];
  }
}
const VOWEL = [
  [500, 880],
  [760, 1250],
  [350, 760],
  [520, 1850],
  [760, 1250],
  [340, 2250],
];

// ---------------------------------------------------------------- a cassette, 602 by 383: six units to a millimetre
const HUB = 127.5,
  HY = -14,
  MOUTH = 188;
let shell: HTMLCanvasElement | null = null;
let shellFor = '';
/** smoked plastic, five screws and a label. What is behind it shows through */
function shellArt(label: string[]) {
  const key = label.join('|');
  if (shell && shellFor === key) return shell;
  const [c, g] = canvas(1284, 846);
  g.scale(2, 2);
  g.translate(321, 211.5);
  const body = () => {
    g.beginPath();
    g.roundRect(-301, -191.5, 602, 383, 20);
  };
  body();
  const q = g.createLinearGradient(-300, -190, 260, 190);
  q.addColorStop(0, 'rgba(66,52,40,.62)');
  q.addColorStop(0.5, 'rgba(40,30,22,.6)');
  q.addColorStop(1, 'rgba(24,17,12,.72)');
  g.fillStyle = q;
  g.fill();
  g.lineWidth = 3;
  g.strokeStyle = 'rgba(255,232,196,.34)';
  body();
  g.stroke();
  g.strokeStyle = 'rgba(0,0,0,.4)';
  g.lineWidth = 2;
  g.beginPath();
  g.roundRect(-294, -184.5, 588, 369, 15);
  g.stroke();
  /* the thick part at the open edge */
  g.beginPath();
  g.moveTo(-196, 191);
  g.lineTo(-180, 118);
  g.lineTo(180, 118);
  g.lineTo(196, 191);
  g.closePath();
  g.fillStyle = 'rgba(20,14,10,.42)';
  g.fill();
  g.strokeStyle = 'rgba(255,232,196,.25)';
  g.stroke();
  for (const [x, w] of [
    [-128, 15],
    [-66, 9],
    [66, 9],
    [128, 15],
  ]) {
    g.fillStyle = 'rgba(8,5,3,.75)';
    g.beginPath();
    g.arc(x, 158, w * 0.62, 0, 7);
    g.fill();
    g.strokeStyle = 'rgba(255,232,196,.2)';
    g.stroke();
  }
  /* paper, a little crooked */
  g.save();
  g.rotate(-0.006);
  g.beginPath();
  g.roundRect(-268, -172, 536, 92, 7);
  g.save();
  g.clip();
  g.drawImage(paper('#eee2c2', 512, 128, { seed: 84, old: 0.6 }), -268, -172, 536, 92);
  g.fillStyle = '#b8462c';
  g.fillRect(-268, -172, 536, 13);
  g.fillStyle = '#d98a1c';
  g.fillRect(-268, -158, 536, 5);
  g.restore();
  g.fillStyle = 'rgba(184,70,44,.9)';
  g.font = `800 40px ${OV}`;
  g.fillText('A', -254, -104);
  g.strokeStyle = 'rgba(70,104,120,.45)';
  g.lineWidth = 1;
  for (const y of [-118, -89]) {
    g.beginPath();
    g.moveTo(-214, y);
    g.lineTo(254, y);
    g.stroke();
  }
  label.slice(0, 2).forEach((t, i) => {
    const w = write(t, { size: 21, seed: 21 + i, wild: 0.35, slant: 0.14 }),
      k = Math.min(1, 450 / w.w);
    g.save();
    g.translate(-206, -121 + i * 29);
    g.scale(k, 1);
    ink(g, w.strokes, 0, 0, { tool: 'pen', w: 3, col: i ? '#7a2f22' : '#23386a' });
    g.restore();
  });
  g.restore();
  /* an arrow in the plastic: this way round */
  g.strokeStyle = 'rgba(255,232,196,.42)';
  g.lineWidth = 4;
  g.lineCap = 'round';
  g.beginPath();
  g.arc(HUB, HY, 62, -0.25, -1.45, true);
  g.stroke();
  g.beginPath();
  g.moveTo(HUB + 62 * Math.cos(-1.45) + 12, HY + 62 * Math.sin(-1.45) - 11);
  g.lineTo(HUB + 62 * Math.cos(-1.45) - 1, HY + 62 * Math.sin(-1.45));
  g.lineTo(HUB + 62 * Math.cos(-1.45) + 14, HY + 62 * Math.sin(-1.45) + 11);
  g.stroke();
  /* two holes for the hubs */
  g.globalCompositeOperation = 'destination-out';
  for (const s of [-1, 1]) {
    g.beginPath();
    g.arc(s * HUB, HY, 35, 0, 7);
    g.fill();
  }
  g.globalCompositeOperation = 'source-over';
  g.strokeStyle = 'rgba(255,232,196,.4)';
  g.lineWidth = 3;
  for (const s of [-1, 1]) {
    g.beginPath();
    g.arc(s * HUB, HY, 36, 0, 7);
    g.stroke();
  }
  for (const [x, y] of [
    [-279, -168],
    [279, -168],
    [-279, 168],
    [279, 168],
    [0, 138],
  ]) {
    g.fillStyle = '#8f8a80';
    g.beginPath();
    g.arc(x, y, 8, 0, 7);
    g.fill();
    g.strokeStyle = '#2a241c';
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(x - 5, y - 2);
    g.lineTo(x + 5, y + 2);
    g.moveTo(x + 2, y - 5);
    g.lineTo(x - 2, y + 5);
    g.stroke();
  }
  /* one long shine, as if a window were somewhere */
  const w = g.createLinearGradient(-200, -190, 60, 190);
  w.addColorStop(0, 'rgba(255,246,226,0)');
  w.addColorStop(0.42, 'rgba(255,246,226,.12)');
  w.addColorStop(0.44, 'rgba(255,246,226,.02)');
  w.addColorStop(0.54, 'rgba(255,246,226,.09)');
  w.addColorStop(0.56, 'rgba(255,246,226,0)');
  g.fillStyle = w;
  body();
  g.fill();
  shell = c;
  shellFor = key;
  return c;
}
/** `k` 0 to 1: how much of the tape is on the right-hand side already */
function cassette(g: G, label: string[], k: number, aL: number, aR: number, shade = true) {
  g.save();
  if (shade) {
    g.shadowColor = 'rgba(0,0,0,.6)';
    g.shadowBlur = 30;
    g.shadowOffsetY = 12;
  }
  g.fillStyle = '#1d1510';
  g.beginPath();
  g.roundRect(-301, -191.5, 602, 383, 20);
  g.fill();
  g.restore();
  g.save();
  g.beginPath();
  g.roundRect(-296, -186, 592, 372, 16);
  g.clip();
  const R0 = 66,
    R1 = 152,
    r = (q: number) => Math.sqrt(R0 * R0 + (R1 * R1 - R0 * R0) * clamp(q));
  for (const [s, q, a] of [
    [-1, 1 - k, aL],
    [1, k, aR],
  ]) {
    const R = r(q),
      x = s * HUB,
      z = g.createRadialGradient(x, HY, 40, x, HY, R);
    z.addColorStop(0, '#5a3a24');
    z.addColorStop(0.55, '#6d472c');
    z.addColorStop(1, '#3a2416');
    g.fillStyle = z;
    g.beginPath();
    g.arc(x, HY, R, 0, 7);
    g.fill();
    /* the shine on the edge of ten thousand windings stands still while they turn */
    g.save();
    g.beginPath();
    g.arc(x, HY, R, 0, 7);
    g.clip();
    for (const b of [-0.8, 2.34]) {
      g.fillStyle = 'rgba(255,214,160,.2)';
      g.beginPath();
      g.moveTo(x, HY);
      g.arc(x, HY, R, b - 0.24, b + 0.24);
      g.fill();
    }
    g.strokeStyle = 'rgba(20,10,4,.24)';
    g.lineWidth = 1;
    for (let i = 48; i < R; i += 9) {
      g.beginPath();
      g.arc(x, HY, i, 0, 7);
      g.stroke();
    }
    g.restore();
    hub(g, x, HY, a);
  }
  g.restore();
  g.drawImage(shellArt(label), -321, -211.5, 642, 423);
}
function hub(g: G, x: number, y: number, a: number) {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.fillStyle = '#e6dcc4';
  g.beginPath();
  g.arc(0, 0, 44, 0, 7);
  g.fill();
  g.fillStyle = '#17110c';
  g.beginPath();
  g.arc(0, 0, 29, 0, 7);
  g.fill();
  g.fillStyle = '#e6dcc4';
  for (let i = 0; i < 6; i++) {
    g.rotate(TAU / 6);
    g.fillRect(-4.5, -31, 9, 13);
  }
  g.restore();
}
/** tape: a band with a dull side and a shiny one. `w` is how wide it is seen at each point, `shiny` from where on the other side is up */
function band(g: G, p: number[][], w: (t: number) => number, shiny = 2, light = 0) {
  const n = p.length;
  const side = (i: number) => {
    const a = p[Math.max(0, i - 1)],
      b = p[Math.min(n - 1, i + 1)],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
  };
  g.save();
  g.lineJoin = 'round';
  g.strokeStyle = 'rgba(0,0,0,.32)';
  g.lineWidth = 7;
  g.beginPath();
  p.forEach((q, i) => (i ? g.lineTo(q[0] + 5, q[1] + 8) : g.moveTo(q[0] + 5, q[1] + 8)));
  g.stroke();
  for (let i = 0; i < n - 1; i++) {
    const t = i / (n - 1),
      t1 = (i + 1) / (n - 1),
      A0 = side(i),
      B0 = side(i + 1),
      tw = (q: number) => Math.min(1, Math.abs(q - shiny) * 16) * 0.92 + 0.08,
      a = (w(t) / 2) * tw(t),
      b = (w(t1) / 2) * tw(t1),
      ang = Math.atan2(A0[1], A0[0]),
      sh = Math.pow(0.5 + 0.5 * Math.cos(ang * 2 - 0.9), 3),
      dark = t > shiny;
    const c = dark
      ? [lerp(26, 176, sh * 0.8), lerp(18, 156, sh * 0.8), lerp(15, 138, sh * 0.8)]
      : [lerp(74, 150, sh * 0.55 + light), lerp(45, 104, sh * 0.55 + light), lerp(26, 70, sh * 0.55 + light)];
    g.fillStyle = g.strokeStyle = `rgb(${c.map(Math.round).join()})`;
    g.lineWidth = 0.8;
    g.beginPath();
    g.moveTo(p[i][0] + A0[0] * a, p[i][1] + A0[1] * a);
    g.lineTo(p[i + 1][0] + B0[0] * b, p[i + 1][1] + B0[1] * b);
    g.lineTo(p[i + 1][0] - B0[0] * b, p[i + 1][1] - B0[1] * b);
    g.lineTo(p[i][0] - A0[0] * a, p[i][1] - A0[1] * a);
    g.closePath();
    g.fill();
    g.stroke();
  }
  g.restore();
}
/** where somebody has pulled too hard */
function kink(g: G, p: number[][], t: number) {
  const i = Math.round(clamp(t) * (p.length - 2)),
    a = p[i],
    b = p[i + 1],
    l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
    x = -(b[1] - a[1]) / l,
    y = (b[0] - a[0]) / l;
  g.strokeStyle = 'rgba(255,226,186,.9)';
  g.lineWidth = 1.8;
  g.beginPath();
  g.moveTo(a[0] + x * 8, a[1] + y * 8);
  g.lineTo(a[0] + (b[0] - a[0]) * 0.5, a[1] + (b[1] - a[1]) * 0.5);
  g.lineTo(a[0] - x * 7, a[1] - y * 7);
  g.stroke();
}
/** a smooth line through a few points */
function through(p: number[][], n = 64) {
  const o: number[][] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / (n - 1)) * (p.length - 1),
      k = Math.min(p.length - 2, Math.floor(t)),
      u = t - k,
      q = [p[Math.max(0, k - 1)], p[k], p[k + 1], p[Math.min(p.length - 1, k + 2)]];
    o.push(
      [0, 1].map(
        (c) =>
          0.5 *
          (2 * q[1][c] +
            (q[2][c] - q[0][c]) * u +
            (2 * q[0][c] - 5 * q[1][c] + 4 * q[2][c] - q[3][c]) * u * u +
            (3 * q[1][c] - q[0][c] - 3 * q[2][c] + q[3][c]) * u * u * u),
      ),
    );
  }
  return o;
}

// ---------------------------------------------------------------- the game
type Part = 'loop' | 'wind' | 'find';
const RX = 128,
  RY = 92,
  RR = 38,
  LONG = 330,
  TURNS = 10.5,
  HEAD: [number, number] = [0, 62];
export class PencilTape extends Bench<Wound> {
  private parts: Part[];
  private part: Part;
  private slide = 1;
  private s = 1;
  private ox = 0;
  private oy = 0;
  private secs = 0;
  private pt = 0;
  private bg: Record<string, HTMLCanvasElement> = {};
  private label: string[];
  private tape: Bit[];
  // ---- the loop
  private P = [214, 156];
  private free = 128;
  private has = false;
  private T = 0;
  private stuck = false;
  private snags = [0.2, 0.5, 0.78];
  private creases = 0;
  private kinks: number[] = [];
  private hard = 0;
  private lost = 1;
  private roll = 0;
  private said = false;
  private done = 0;
  private slur = new Slur();
  private rub = new Rub((d, t, v) => A.nz(d, t, 0.05, 0.05 + 0.14 * v, { f: lerp(900, 2600, v), q: 1.3, a: 0.01 }), 0.05);
  private creak = new Rub((d, t, v) => {
    A.osc(d, t, 90 + 120 * v + Math.random() * 20, 0.05, 0.1 * v, { w: 'sawtooth', to: 80 + 90 * v });
    A.nz(d, t, 0.03, 0.12 * v, { f: 640 + 900 * v, q: 4 });
  }, 0.07);
  // ---- the pencil
  private o_ = 1;
  private a = 0.5;
  private va = 0;
  private hex = 0;
  private tw: number[] = [];
  private jam = 0;
  private jams = 0;
  private wasJam = false;
  private flat = 0;
  private flatT = 0;
  private slips = 0;
  private hop = 0;
  private phase = 0;
  private grip = false;
  private wipe = 0;
  // ---- the machine
  private pos: number;
  private go = 0;
  private key = '';
  private down = 0;
  private vu = 0;
  private vv = 0;
  private aL = 0;
  private aR = 0;
  private bit = -1;
  private line = '';
  private lineT = 0;
  private lineN = 0;
  private heard: number[] = [];
  private tries = 0;
  private right = 0;
  private music: Loop | null = null;
  private hiss: Loop | null = null;
  private keysAt: { k: string; x: number; y: number; w: number; h: number }[] = [];
  private bt = 0;
  constructor(public o: TapeOpts = {}) {
    super(innerWidth || 1280, innerHeight || 720, true);
    this.parts = o.parts?.length ? [...o.parts] : ['loop', 'wind', 'find'];
    this.part = this.parts[0];
    this.label = o.label ?? ['Request line', 'October 84'];
    this.tape = o.tape ?? TAPE;
    this.goal = this.tape.some((b) => b.here);
    this.pos = o.start ?? 52;
    const n = clamp(o.twists ?? 1, 0, 2);
    this.tw = n > 1 ? [0.3, 0.68] : n ? [0.46] : [];
    this.help = this.line_();
  }
  private line_(): [string, string][] {
    const touch = E.input.dev === 'touch';
    return this.part === 'loop'
      ? touch
        ? [['Drag', 'Ease it off']]
        : [['use', 'Hold, and ease it off']]
      : this.part === 'wind'
        ? touch
          ? [['Circle', 'Wind it in']]
          : [...(E.input.dev === 'pad' ? [] : ([['Mouse', 'Wind it in']] as [string, string][])), [stick('A D'), 'Turn']]
        : touch
          ? []
          : [
              [stick('A D'), 'Back, forward'],
              ['use', 'Play'],
            ];
  }
  /** the drawing covers the whole window: what is behind it need not be drawn, neither the room nor its shadows */
  private blind = 0;
  private shutter(on: boolean) {
    const l = E.cam.layers;
    if (on && !this.blind && l.mask) {
      this.blind = l.mask;
      l.mask = 0;
    } else if (!on && this.blind) {
      l.mask = this.blind;
      this.blind = 0;
    }
  }
  stop() {
    this.shutter(false);
    super.stop();
    this.slur.stop();
    this.music?.stop(0.5);
    this.hiss?.stop(0.3);
  }
  protected layout(first: boolean) {
    const tall = upright();
    this.bg = {};
    /* the same things, in a room 960 by 640 or 640 by 1100 */
    this.s = tall ? Math.min(this.W / 640, this.H / 1060) : Math.min(this.W / 1000, this.H / 660);
    this.ox = this.W / 2;
    this.oy = this.H * (tall ? 0.42 : 0.47);
    if (first) {
      /* on a phone the way out is down */
      if (tall) this.P = [172, 212];
      const p = this.shift('loop');
      this.cx = this.ox + (this.P[0] + p[0]) * this.s;
      this.cy = this.oy + (this.P[1] + p[1]) * this.s;
    }
  }
  /** the cursor, in the room */
  private at(): [number, number] {
    const [x, y] = this.shift(this.part);
    return [(this.cx - this.ox) / this.s - x, (this.cy - this.oy) / this.s - y];
  }
  /** where the middle of each picture is */
  private shift(p: Part): [number, number] {
    const tall = upright();
    return p === 'loop' ? [tall ? 0 : -92, tall ? 0 : 20] : p === 'wind' ? [0, tall ? -40 : -56] : [0, 0];
  }
  private next() {
    const i = this.parts.indexOf(this.part) + 1;
    if (i >= this.parts.length) return this.end();
    this.part = this.parts[i];
    this.pt = 0;
    this.slide = 0;
    this.has = this.grip = false;
    this.tell(this.line_());
    A.sfx('whoosh', { v: 0.24 });
  }
  private end() {
    this.win({ creases: this.creases, jams: this.jams, slips: this.slips, tries: this.tries, heard: this.heard, secs: this.secs }, 0.5);
  }
  play(dt: number) {
    this.secs += dt;
    this.pt += dt;
    this.slide = Math.min(1, this.slide + dt / 0.6);
    this.shutter(this.t > 0.8 && !this.ended);
    if (this.ended) return;
    if (this.quick) dt = Math.min(0.1, dt * 3);
    if (this.part === 'loop') this.ease(dt);
    else if (this.part === 'wind') this.wind(dt);
    else this.find(dt);
  }
  // ---------------------------------------------------------------- one: off the roller
  private tock(f = 2400, v = 0.2) {
    snd({ v: 2.6 }, (d, t) => A.nz(d, t, 0.012, v, { f, q: 2.4 }));
  }
  private ease(dt: number) {
    if (this.done) {
      this.done += dt;
      if (this.done > (this.quick ? 0.1 : 1.25)) this.next();
      return;
    }
    this.steer(dt, 150 * this.s + 60);
    const [mx, my] = this.at();
    if (this.bot) this.botEase(dt);
    else if (this.on) {
      /* whoever keeps pulling after it has slipped away takes hold of it again a moment later */
      this.lost += dt;
      if (
        !this.has &&
        (this.lost > 0.5 || this.hit) &&
        (this.keys || E.input.locked || Math.hypot(mx - this.P[0], my - this.P[1]) < (this.hit ? 90 : 260))
      ) {
        this.has = true;
        if (this.keys || E.input.locked) {
          this.cx = this.ox + (this.P[0] + this.shift('loop')[0]) * this.s;
          this.cy = this.oy + (this.P[1] + this.shift('loop')[1]) * this.s;
        }
        this.tock(1500, 0.24);
      }
    } else {
      this.has = false;
      this.lost = 1;
    }
    const [x, y] = this.at();
    let tx = this.P[0],
      ty = this.P[1];
    if (this.has) {
      tx = x;
      ty = y;
    }
    const d = Math.hypot(tx - RX, ty - RY),
      pull = (d - this.free) / 62;
    this.T = damp(this.T, this.has ? clamp(pull, 0, 1.25) : 0, 12, dt);
    /* the tape gives a little and no more, so the hand is stopped by it */
    const max = this.free + 40 * Math.min(1, this.T) + 4,
      k = d > max ? max / d : 1;
    if (this.has) {
      this.P[0] = damp(this.P[0], RX + (tx - RX) * k, 26, dt);
      this.P[1] = damp(this.P[1], RY + (ty - RY) * k, 26, dt);
    }
    const L = (this.free - 128) / LONG,
      snag = this.snags[0];
    if (!this.stuck && snag !== undefined && L >= snag) {
      this.stuck = true;
      this.snags.shift();
      snd({}, (d, t) => {
        A.osc(d, t, 150, 0.07, 0.22, { to: 90, w: 'square' });
        A.nz(d, t, 0.03, 0.2, { f: 1100, q: 2 });
      });
    }
    if (this.stuck) {
      this.creak.tick(dt, this.T);
      /* it lets go when one stops pulling */
      if (this.T < 0.16) {
        this.stuck = false;
        this.tock(3000, 0.3);
        this.free += 9;
      }
    } else if (this.has && this.T > 0.06) {
      const v = smooth(0.05, 0.6, this.T) * (1 - 0.5 * smooth(0.7, 1.1, this.T));
      this.free += v * 58 * dt;
      this.roll += (v * 58 * dt) / RR;
      this.rub.tick(dt, v * 0.7);
      this.murmur(L, v);
    } else this.murmur(L, 0);
    this.hard = this.T > 0.97 ? this.hard + dt : 0;
    if (this.hard > 0.3) {
      this.hard = 0;
      this.creases++;
      this.kinks.push(0.3 + 0.4 * ((this.creases * 0.37) % 1));
      this.stuck = false;
      this.lost = 0;
      this.free += 16;
      this.T = 0;
      this.has = this.bot > 0;
      snd({}, (d, t) => {
        A.osc(d, t, 900, 0.14, 0.28, { to: 2300, w: 'sawtooth' });
        A.nz(d, t + 0.02, 0.1, 0.34, { f: 3000, q: 1.4 });
      });
      this.o.onCrease?.(this.creases);
    }
    if (L >= 1) {
      this.done = 0.001;
      this.has = false;
      this.murmur(0, 0);
      snd({}, (d, t) => {
        A.nz(d, t, 0.14, 0.26, { k: 'pink', f: 1200, to: 500, q: 0.8, a: 0.02 });
        A.osc(d, t, 300, 0.09, 0.16, { to: 170, w: 'triangle' });
      });
      this.o.onLoop?.();
    }
  }
  /** while the loop is dragged across the head, there is somebody on it */
  private murmur(L: number, v: number) {
    const on = L > 0.52 && L < 0.94 && v > 0.03;
    if (on && !this.said) {
      this.said = true;
      this.o.onVoice?.();
    }
    const q = L * 26,
      a = VOWEL[Math.floor(q) % 6],
      b = VOWEL[(Math.floor(q) + 1) % 6],
      f = q % 1,
      r = 0.35 + 0.55 * v;
    this.slur.set(
      on ? 172 * r * (1 + 0.1 * Math.sin(q * 1.7)) : 60,
      lerp(a[0], b[0], f) * r,
      lerp(a[1], b[1], f) * r,
      on ? 0.24 * smooth(0.02, 0.3, v) * (Math.sin(q * 2.2) > -0.75 ? 1 : 0.15) : 0,
      0.05,
    );
  }
  private botEase(dt: number) {
    this.bt += dt;
    if (this.bt < (this.quick ? 0 : 0.5)) return;
    this.has = true;
    const a = upright() ? 1.32 : 0.3,
      want = this.stuck ? this.free - 20 : this.free + 40,
      p = this.shift('loop');
    this.cx = damp(this.cx, this.ox + (RX + Math.cos(a) * want + p[0]) * this.s, 7, dt);
    this.cy = damp(this.cy, this.oy + (RY + Math.sin(a) * want + p[1]) * this.s, 7, dt);
  }
  // ---------------------------------------------------------------- two: with a pencil
  private wind(dt: number) {
    if (this.done > 0 && this.o_ <= 0) {
      this.done += dt;
      if (this.done > (this.quick ? 0.1 : 1)) this.next();
      return;
    }
    this.done = 0;
    this.flatT = Math.max(0, this.flatT - dt);
    this.hop = Math.max(0, this.hop - dt * 3.4);
    let da = 0;
    const [x, y] = this.at(),
      i = E.input,
      bow = this.bowAt();
    if (this.pt < 0.45) return;
    if (this.bot) {
      if (this.jam && this.pt > 0.2) {
        this.wipe += dt * (this.quick ? 50 : 1);
        if (this.wipe > 0.8) this.roll2();
      } else da = -dt * 7.2;
    } else {
      /* a stick or two keys: turn */
      const k = i.mx + (i.dev === 'pad' ? clamp(i.lx * 12, -1, 1) : 0);
      if (Math.abs(k) > 0.15) {
        this.keys = true;
        da = k * dt * 7;
      }
      if (this.hit && bow && !this.keys && Math.hypot(x - bow[0], y - bow[1]) < 74) this.wipe = 0.001;
      if (this.wipe && this.on) {
        this.wipe += Math.hypot(this.dx, this.dy) / this.s;
        if (this.wipe > 46) this.roll2();
      } else if (this.wipe) {
        /* a tap on it is good enough */
        this.roll2();
      }
      if (this.keys && this.jam && this.hit) this.roll2();
      if (!this.wipe && !this.keys) {
        const hx = HUB,
          hy = HY,
          far = Math.hypot(x - hx, y - hy),
          ang = Math.atan2(y - hy, x - hx);
        if (this.on || i.locked) {
          if (!this.grip) {
            this.grip = far < 330;
            this.was = ang;
          }
          if (this.grip && far > 26) {
            da = clamp(wrapA(ang - this.was), -0.9, 0.9);
            this.was = ang;
          }
          if (i.locked) {
            /* a caught mouse goes round the hub on a leash */
            const r = 150,
              q = this.shift('wind');
            if (far > r) {
              this.cx = this.ox + (hx + Math.cos(ang) * r + q[0]) * this.s;
              this.cy = this.oy + (hy + Math.sin(ang) * r + q[1]) * this.s;
            }
          }
        } else this.grip = false;
      }
    }
    if (this.hop > 0) da = 0;
    const v = Math.abs(da) / Math.max(dt, 1e-3) / TAU;
    this.va = damp(this.va, v, 9, dt);
    if (this.jam && da < 0) {
      /* it goes no further: the band stands across the opening */
      this.jam = Math.min(1, this.jam + dt * 1.5);
      da *= 0.05 * Math.random();
      this.creak.tick(dt, 0.7);
    }
    this.a += da;
    if (Math.floor(this.a / (TAU / 6)) !== this.hex) {
      this.hex = Math.floor(this.a / (TAU / 6));
      snd({}, (d, t) => {
        A.nz(d, t, 0.014, 0.2, { f: 2100 + 300 * (this.hex & 1), q: 2.2 });
        A.osc(d, t, 640, 0.02, 0.08, { to: 420, w: 'triangle' });
      });
    }
    this.rub.tick(dt, this.va * 0.4);
    const d = -da / TAU / TURNS;
    this.o_ = clamp(this.o_ - d, 0, 1.12);
    this.phase += d * 9;
    if (d > 0 && this.tw.length) {
      this.tw = this.tw.map((q) => q - d);
      if (this.tw[0] <= 0.004) {
        this.tw[0] = 0;
        if (!this.jam) {
          this.jam = 0.001;
          this.wipe = 0;
          if (!this.wasJam) this.jams++;
          this.wasJam = true;
          snd({}, (d, t) => {
            A.osc(d, t, 210, 0.08, 0.24, { to: 120, w: 'square' });
            A.nz(d, t, 0.06, 0.2, { f: 900, q: 1.6 });
          });
          this.o.onTwist?.();
        }
      }
    }
    if (this.va > 3 && !this.bot) {
      /* six edges, six teeth, and both of them have to want it */
      this.va = 0;
      this.hop = 1;
      this.slips++;
      this.o_ = Math.min(1.1, this.o_ + 0.035);
      this.grip = false;
      snd({}, (d, t) => {
        A.nz(d, t, 0.03, 0.4, { f: 1500, q: 1.4 });
        A.osc(d, t, 520, 0.06, 0.24, { to: 260, w: 'triangle' });
        A.nz(d, t + 0.09, 0.02, 0.2, { f: 2300, q: 2 });
      });
      this.o.onSlip?.();
    }
    if (this.o_ <= 0) {
      this.done = 0.001;
      snd({}, (d, t) => {
        A.nz(d, t, 0.03, 0.34, { f: 1200, q: 1.4 });
        A.osc(d, t, 330, 0.07, 0.24, { to: 200, w: 'triangle' });
      });
      this.o.onWound?.();
    }
  }
  private was = 0;
  /** roll the band flat with a finger */
  private roll2() {
    this.wipe = 0;
    this.jam = 0;
    this.wasJam = false;
    this.flat = this.tw.length ? 1 - (this.tw[0] ?? 0) / Math.max(0.05, this.o_) : 0;
    this.flatT = 0.35;
    this.tw.shift();
    snd({}, (d, t) => {
      A.nz(d, t, 0.12, 0.26, { k: 'pink', f: 1500, to: 700, q: 0.9, a: 0.03 });
      A.osc(d, t + 0.09, 420, 0.05, 0.14, { to: 280, w: 'triangle' });
    });
  }
  /** the loose tape: from the left corner of the opening round and into the right one */
  private loose(): number[][] {
    const o = Math.max(0, this.o_),
      p: number[][] = [],
      n = 92,
      tall = upright(),
      dn = tall ? 330 : 164,
      sd = tall ? 60 : 190;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1),
        e = Math.sin(t * PI),
        q = Math.sqrt(o);
      p.push([
        lerp(-MOUTH, MOUTH, t) + q * e * (sd * Math.sin(TAU * t * 1.5 + 2.6) + 46 * Math.sin(t * 13 + this.phase)),
        186 + q * (dn * Math.pow(e, 0.8) + 34 * e * Math.sin(t * 10.5 - this.phase * 0.7)) + (1 - q) * 3,
      ]);
    }
    return p;
  }
  private bowAt(): number[] | null {
    if (!this.tw.length || this.o_ <= 0.02) return null;
    const p = this.loose();
    return p[Math.round(clamp(1 - this.tw[0] / this.o_, 0, 0.985) * (p.length - 1))];
  }
  // ---------------------------------------------------------------- three: where is she
  private find(dt: number) {
    const i = E.input;
    if (this.pt < 0.5) return;
    if (!this.found && !this.bot && (this.pt > 40 || this.tries > 4)) {
      if (!this.circled) snd({ rev: 0.05 }, (d, t) => A.nz(d, t, 0.75, 0.16, { k: 'pink', f: 2400, q: 0.8, a: 0.05 }));
      this.circled += dt / 0.8;
    }
    let want = '';
    if (this.bot) want = this.botFind();
    else {
      const k = i.mx + (i.dev === 'pad' ? clamp(i.lx * 12, -1, 1) : 0);
      if (k < -0.3) want = 'rew';
      else if (k > 0.3) want = 'ff';
      if (want) this.keys = true;
      else if (!this.keys && this.on) {
        const h = this.keysAt.find((q) => this.cx > q.x && this.cx < q.x + q.w && this.cy > q.y && this.cy < q.y + q.h);
        /* a finger may also slide from one key to the next */
        if (h) want = h.k;
        else if (i.locked && !h && this.hit) want = this.key === 'play' ? 'halt' : 'play';
      } else if (this.keys && this.hit) want = this.key === 'play' ? 'halt' : 'play';
      /* PLAY stays down by itself, the other two do not */
      if (!want && this.key === 'play') want = 'play';
      if (want === 'halt') want = '';
    }
    if (want !== this.key) this.push(want);
    this.down = damp(this.down, this.key ? 1 : 0, 26, dt);
    const v = this.key === 'ff' ? 58 : this.key === 'rew' ? -58 : this.key === 'play' ? 2.4 : 0;
    this.go = damp(this.go, v, Math.abs(v) > 10 ? 5 : 14, dt);
    const was = this.pos;
    this.pos = clamp(this.pos + this.go * dt, 0, 400);
    if (Math.floor(was) !== Math.floor(this.pos) && Math.abs(this.go) > 10) this.tock(3400, 0.035);
    if ((this.pos === 0 || this.pos === 400) && this.pos !== was) {
      this.push('');
      this.go = 0;
      snd({}, (d, t) => A.osc(d, t, 160, 0.09, 0.3, { to: 90, w: 'square' }));
    }
    this.aL -= this.go * dt * 0.5;
    this.aR -= this.go * dt * 0.42;
    const n = Math.max(
        0,
        this.tape.findIndex((b) => this.pos >= b.from && this.pos < b.to),
      ),
      b = this.tape[n];
    this.listen(b, dt);
    if (this.key === 'play') {
      if (n !== this.bit) {
        this.bit = n;
        this.lineT = 0;
        this.lineN = 0;
        this.heard.push(n);
      }
      this.lineT -= dt;
      if (this.lineT <= 0 && b.say?.length) {
        this.line = b.say[this.lineN % b.say.length];
        this.lineT = Math.max(2.4, this.line.length * 0.062);
        this.lineN++;
        /* twice at once: through a small loudspeaker one of them is too soft for a place that has to be found by ear */
        if (b.kind !== 'hiss') for (let k = 0; k < 2; k++) A.say(b.pitch ?? 1, this.line, this.lineT, { radio: true });
        this.o.onHear?.(b, this.line);
      } else if (!b.say?.length) this.line = '';
      this.right = b.here || (!this.goal && b.kind !== 'hiss') ? this.right + dt : 0;
      if (this.right > 0.35 && !this.found) {
        this.found = true;
        this.o.onFound?.();
      }
      if (this.found && (this.right > 2.6 || this.quick)) this.end();
    }
  }
  private found = false;
  /** without a place to find, anything that can be heard will do */
  private goal = true;
  private push(k: string) {
    const was = this.key;
    this.key = k;
    this.bit = -1;
    this.line = '';
    this.right = 0;
    snd({ rev: 0.08 }, (d, t) => {
      A.nz(d, t, 0.02, 0.42, { f: k ? 1500 : 2200, q: 1.3 });
      A.osc(d, t, k ? 170 : 240, 0.05, 0.3, { to: 100, w: 'square' });
      A.nz(d, t + 0.05, 0.03, 0.18, { f: 700, q: 1.4 });
    });
    if (was === 'play') A.hush?.();
    this.music?.stop(0.06);
    this.music = null;
    this.hiss?.stop(0.1);
    this.hiss = null;
    if (k === 'play') {
      const b = this.tape.find((q) => this.pos >= q.from && this.pos < q.to);
      if (b && !b.here) this.tries++;
    }
  }
  /** what comes out of the little speaker */
  private listen(b: Bit, dt: number) {
    const v = Math.abs(this.go),
      fast = v > 9,
      t = this.t,
      m = (b.kind === 'song' || b.kind === 'both') && !fast && this.key === 'play';
    if (m && !this.music) {
      const id = this.o.song && SONGS[this.o.song] ? this.o.song : 'harbor';
      this.music = A.song(id, { v: b.kind === 'both' ? 0.4 : 0.6, small: true, from: Math.floor((this.pos % 16) * 2) * 2 });
    } else if (!m && this.music) {
      this.music.stop(0.08);
      this.music = null;
    }
    if (this.key === 'play' && !this.hiss) this.hiss = A.loop('static', { v: 0.06 });
    let lvl =
      this.key === 'play'
        ? b.kind === 'hiss'
          ? 0.07
          : b.kind === 'song'
            ? 0.5 + 0.12 * Math.sin(t * 7)
            : 0.45 + 0.35 * Math.abs(Math.sin(t * 6.1) * Math.sin(t * 2.3))
        : 0;
    if (fast) {
      /* people chatter, songs warble, and nothing hisses */
      const q = Math.floor(t * (b.kind === 'song' ? 17 : 13)),
        r = rng(q * 7 + b.from),
        talk = b.kind === 'talk' || (b.kind === 'both' && q % 3 > 0),
        a = VOWEL[Math.floor(r() * 6)],
        on = b.kind !== 'hiss' && (b.kind === 'song' || r() > 0.2),
        /* somebody who laughs goes up like a ladder */
        laugh = b.here && Math.abs(this.pos - (b.from + b.to) / 2) < 9,
        f0 = laugh ? 1100 + 300 * (q % 5) : talk ? 620 * (b.pitch ?? 1) * r.r(0.8, 1.5) : 880 * Math.pow(2, [0, 4, 7, 12, 7, 4][q % 6] / 12);
      this.slur.set(f0, talk ? a[0] * 2.6 : f0 * 1.01, talk ? a[1] * 2.1 : f0 * 2, on ? (talk ? 0.22 : 0.13) : 0, 0.008);
      lvl = on ? (laugh ? 0.98 : talk ? 0.35 + 0.4 * r() : 0.55) : 0.05;
    } else this.slur.set(200, 600, 1100, 0, 0.02);
    this.vv += ((lvl - this.vu) * 210 - this.vv * 17) * dt;
    this.vu = clamp(this.vu + this.vv * dt, 0, 1.08);
    this.lineT = Math.max(this.lineT, -1);
  }
  private botFind(): string {
    const b = this.tape.find((q) => q.here) ?? this.tape[0],
      mid = b.from + 14;
    if (this.quick) {
      this.pos = mid;
      return 'play';
    }
    if (this.pt < 1.4) return '';
    if (this.pt < 3.2) return 'play';
    return this.pos < b.from + 6 ? 'ff' : this.pos > b.to ? 'rew' : 'play';
  }
  // ================================================================ drawing
  draw(g: G) {
    const from = this.slide < 1 ? this.parts[this.parts.indexOf(this.part) - 1] : null,
      k = io(this.slide),
      a = smooth(0, 0.35, this.t);
    g.save();
    g.globalAlpha = a;
    if (from) {
      g.save();
      g.translate(-k * this.W, 0);
      this.paint(g, from);
      g.restore();
      g.translate((1 - k) * this.W, 0);
    }
    this.paint(g, this.part);
    g.restore();
  }
  private paint(g: G, p: Part) {
    const [x, y] = this.shift(p);
    g.drawImage((this.bg[p] ??= this.back_(p)), 0, 0, this.W, this.H);
    g.save();
    g.translate(this.ox, this.oy);
    g.scale(this.s, this.s);
    g.translate(x, y);
    if (p === 'loop') this.drawLoop(g);
    else if (p === 'wind') this.drawWind(g);
    else this.drawDeck(g);
    g.restore();
    if (p === 'find') this.words(g);
    if (!this.bot && !this.keys && p === this.part && (E.input.locked || E.input.dev !== 'touch')) this.tip(g);
  }
  private tip(g: G) {
    g.save();
    g.translate(this.cx, this.cy);
    g.fillStyle = 'rgba(12,8,6,.32)';
    g.beginPath();
    g.arc(2, 4, 9, 0, 7);
    g.fill();
    g.strokeStyle = 'rgba(20,14,8,.75)';
    g.fillStyle = '#f7ecd6';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(0, 0, this.on ? 6.5 : 8.5, 0, 7);
    g.fill();
    g.stroke();
    g.restore();
  }
  /** what does not move */
  private back_(p: Part): HTMLCanvasElement {
    const d = clamp(devicePixelRatio || 1, 1, 2),
      W = this.W,
      H = this.H,
      [c, g] = canvas(W * d, H * d);
    g.scale(d, d);
    const [x, y] = this.shift(p);
    if (p === 'wind') {
      g.drawImage(wood(1024, 640, { seed: 12, col: '#6e4628' }), 0, 0, W, H);
      this.lampOn(g, 0.5);
      g.save();
      g.translate(this.ox, this.oy);
      g.scale(this.s, this.s);
      g.translate(x, y);
      /* a page of the evening's running order, and the ring of a cup that has stood on it every night */
      g.save();
      g.translate(upright() ? -210 : -430, upright() ? 420 : 120);
      g.rotate(-0.16);
      g.shadowColor = 'rgba(0,0,0,.5)';
      g.shadowBlur = 16;
      g.drawImage(paper('#e9dcba', 512, 512, { seed: 5 }), -190, -240, 380, 500);
      g.shadowColor = 'transparent';
      g.fillStyle = 'rgba(40,32,22,.8)';
      g.font = `21px ${CP}`;
      ['9:00  Weather', '9:04  Two in a row', '9:12  Swap shop', '9:30  Request line', '10:00 Weather again', '10:04 Whoever is up'].forEach((t, i) =>
        g.fillText(t, -160, -180 + i * 34),
      );
      g.strokeStyle = 'rgba(110,66,26,.34)';
      g.lineWidth = 7;
      g.beginPath();
      g.arc(70, 110, 62, 0.4, 5.9);
      g.stroke();
      g.restore();
      g.restore();
    } else {
      g.drawImage(metal(1024, 640, { seed: p === 'loop' ? 33 : 34, col: '#6b655b' }), 0, 0, W, H);
      this.lampOn(g, 0.62);
      g.save();
      g.translate(this.ox, this.oy);
      g.scale(this.s, this.s);
      g.translate(x, y);
      if (p === 'loop') this.well(g);
      else this.front(g);
      g.restore();
    }
    return c;
  }
  private lampOn(g: G, k: number) {
    const W = this.W,
      H = this.H,
      q = g.createRadialGradient(W * 0.46, H * 0.4, Math.min(W, H) * 0.12, W * 0.5, H * 0.48, Math.hypot(W, H) * 0.58);
    q.addColorStop(0, 'rgba(255,206,140,.3)');
    q.addColorStop(0.45, 'rgba(120,70,30,.06)');
    q.addColorStop(1, `rgba(12,7,4,${k + 0.22})`);
    g.fillStyle = q;
    g.fillRect(0, 0, W, H);
  }
  private hole(g: G, x: number, y: number, w: number, h: number, r: number, col = '#14100c') {
    const e = g.createLinearGradient(0, y - 5, 0, y + h + 5);
    e.addColorStop(0, 'rgba(10,6,4,.9)');
    e.addColorStop(1, 'rgba(255,240,214,.5)');
    g.fillStyle = e;
    rr(g, x - 5, y - 5, w + 10, h + 10, r + 5);
    g.fill();
    g.fillStyle = col;
    rr(g, x, y, w, h, r);
    g.fill();
  }
  private screw(g: G, x: number, y: number, a: number, r = 9) {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    const q = g.createLinearGradient(0, -r, 0, r);
    q.addColorStop(0, '#e6dfd0');
    q.addColorStop(1, '#5f584c');
    g.fillStyle = q;
    g.beginPath();
    g.arc(0, 0, r, 0, 7);
    g.fill();
    g.strokeStyle = 'rgba(20,14,8,.85)';
    g.lineWidth = r * 0.28;
    g.beginPath();
    g.moveTo(-r * 0.7, 0);
    g.lineTo(r * 0.7, 0);
    g.stroke();
    g.restore();
  }
  // ---- the open machine
  private well(g: G) {
    this.hole(g, -330, -372, 660, 540, 26, '#1b1612');
    const q = g.createLinearGradient(0, -370, 0, 170);
    q.addColorStop(0, 'rgba(0,0,0,.5)');
    q.addColorStop(1, 'rgba(120,96,70,.16)');
    g.fillStyle = q;
    rr(g, -330, -372, 660, 540, 26);
    g.fill();
    for (const [x, y, a] of [
      [-300, -340, 0.3],
      [300, -340, 1.1],
      [-300, 136, 2],
      [300, 136, 0.8],
    ])
      this.screw(g, x, y, a);
    /* the block with the heads */
    g.fillStyle = '#4a443b';
    rr(g, -190, 36, 246, 86, 8);
    g.fill();
    g.strokeStyle = 'rgba(255,240,214,.22)';
    g.lineWidth = 2;
    g.stroke();
    for (const [x, w, c] of [
      [-112, 38, '#8d867a'],
      [HEAD[0], 58, '#d9d3c6'],
    ] as [number, number, string][]) {
      const z = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
      z.addColorStop(0, '#59534a');
      z.addColorStop(0.45, c);
      z.addColorStop(1, '#6a6358');
      g.fillStyle = z;
      g.beginPath();
      g.moveTo(x - w / 2, 96);
      g.lineTo(x - w / 2, 58);
      g.quadraticCurveTo(x, 40, x + w / 2, 58);
      g.lineTo(x + w / 2, 96);
      g.closePath();
      g.fill();
      g.fillStyle = 'rgba(20,14,10,.8)';
      g.fillRect(x - 1, 48, 2, 26);
    }
    for (const x of [-92, 92]) this.spindle(g, x, -150);
    g.fillStyle = 'rgba(233,220,188,.75)';
    g.font = `700 17px ${OV}`;
    g.textAlign = 'center';
    g.fillText('CLEAN HEADS DAILY', -66, 146);
  }
  private spindle(g: G, x: number, y: number) {
    g.fillStyle = '#2c2620';
    g.beginPath();
    g.arc(x, y, 30, 0, 7);
    g.fill();
    g.fillStyle = '#cfc8b8';
    for (let i = 0; i < 3; i++) {
      g.save();
      g.translate(x, y);
      g.rotate((i * TAU) / 3 + 0.4);
      g.fillRect(-4, -22, 8, 24);
      g.restore();
    }
    g.beginPath();
    g.arc(x, y, 11, 0, 7);
    g.fill();
  }
  private drawLoop(g: G) {
    const L = clamp((this.free - 128) / LONG),
      off = this.done ? io(this.done / 0.7) : 0,
      lx = -MOUTH * 0.72,
      top = -28;
    // ---- the cassette, lifted out as far as it goes
    g.save();
    g.translate(0, -166 - off * 26);
    g.rotate(-0.025 + 0.004 * this.T * Math.sin(this.t * 50));
    g.scale(0.72, 0.72);
    cassette(g, this.label, 0.42, 0.3, 0.9);
    g.restore();
    // ---- in on the left, over the heads, to the roller
    const wind = 2.7 * (1 - L),
      ang = Math.atan2(this.P[1] - RY, this.P[0] - RX),
      R = RR + 3 + wind * 3.4,
      sag = (1 - Math.min(1, this.T)) * 7;
    if (!off) {
      band(
        g,
        through(
          [
            [lx, top - 8],
            [lx + 6, 18],
            [-60, 46 + sag * 0.4],
            [HEAD[0], 47 + sag * 0.2],
            [70, 56 + sag],
            [RX - R * 0.75, RY - R * 0.7],
          ],
          40,
        ),
        () => 6.5,
        2,
        0.12 * this.T,
      );
      band(
        g,
        through(
          [
            [RX + R * 0.6, RY - R * 0.8],
            [RX + 34, 14],
            [-lx, top - 6],
          ],
          18,
        ),
        () => 6.5,
        2,
        0.12 * this.T,
      );
    }
    // ---- the roller, and what has gone round it
    g.save();
    g.shadowColor = 'rgba(0,0,0,.6)';
    g.shadowBlur = 14;
    g.shadowOffsetY = 6;
    g.fillStyle = '#17120e';
    g.beginPath();
    g.arc(RX, RY, RR, 0, 7);
    g.fill();
    g.restore();
    for (let i = 0; i < Math.ceil(wind); i++) {
      const q = Math.min(1, wind - i),
        r = RR + 2.5 + i * 3.6;
      g.strokeStyle = i % 2 ? '#6d472c' : '#4a2d1b';
      g.lineWidth = 4;
      g.beginPath();
      g.arc(RX + Math.sin(i * 2.1) * 1.4, RY + Math.cos(i * 1.7) * 1.4, r, ang, ang + TAU * q);
      g.stroke();
      g.strokeStyle = 'rgba(255,214,160,.35)';
      g.lineWidth = 1;
      g.beginPath();
      g.arc(RX, RY, r - 1, -2.4, -1.2);
      g.stroke();
    }
    g.save();
    g.translate(RX, RY);
    g.rotate(this.roll);
    g.fillStyle = '#29221b';
    g.beginPath();
    g.arc(0, 0, RR - 5, 0, 7);
    g.fill();
    g.strokeStyle = 'rgba(255,240,214,.1)';
    g.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      g.rotate(TAU / 9);
      g.beginPath();
      g.moveTo(17, 0);
      g.lineTo(RR - 6, 0);
      g.stroke();
    }
    g.fillStyle = '#c9c1b0';
    g.beginPath();
    g.arc(0, 0, 13, 0, 7);
    g.fill();
    g.fillStyle = '#4a443b';
    g.beginPath();
    g.arc(0, 0, 5, 0, 7);
    g.fill();
    g.restore();
    /* a thin shiny rod: this is what pulls it along when all is well */
    const z = g.createLinearGradient(RX - 7, 0, RX + 7, 0);
    z.addColorStop(0, '#6a6358');
    z.addColorStop(0.4, '#f4efe4');
    z.addColorStop(1, '#5a5348');
    g.fillStyle = z;
    g.beginPath();
    g.arc(RX, RY - RR - 13, 7, 0, 7);
    g.fill();
    // ---- the loop between the roller and the hand
    const d = Math.hypot(this.P[0] - RX, this.P[1] - RY),
      ux = Math.cos(ang),
      uy = Math.sin(ang),
      nx = -uy,
      ny = ux,
      slack = Math.sqrt(Math.max(0, this.free * this.free - d * d)) * 0.42 + 9,
      shake = this.T > 0.3 ? Math.sin(this.t * 90) * 1.4 * this.T : 0,
      at = (a: number, b: number) => [RX + ux * a + nx * (b + shake), RY + uy * a + ny * (b + shake)],
      pts = through(
        off
          ? [
              [lx, top - 8],
              [lx - 20, 60 + 60 * off],
              at(d * 0.5, 40),
              at(d * 0.9, 12),
              at(d * 0.86, -18),
              at(d * 0.3, -30 - 20 * off),
              [-lx + 10, 40 - 30 * off],
              [-lx, top - 6],
            ]
          : [
              at(R * 0.8, R * 0.62),
              at(d * 0.42, Math.min(60, slack * 0.9)),
              at(d * 0.84, slack * 0.7 + 5),
              at(d + 7, 0),
              at(d * 0.84, -slack * 0.7 - 5),
              at(d * 0.42, -Math.min(60, slack * 0.9)),
              at(R * 0.8, -R * 0.62),
            ],
        70,
      );
    /* the player's own hand: the thumb goes under the loop and the finger on top of it */
    const hand = (part: 'below' | 'top') => {
      if (!this.has) return;
      this.art ??= new PinchArt(skinOf(E.player.a?.look, 1.02), sleeveArt(E.player.a?.look));
      g.save();
      g.translate(this.P[0] + ux * 4, this.P[1] + uy * 4);
      /* the arm comes from below, whichever way it pulls */
      g.rotate(lerp(ang, 0.9, 0.35));
      this.art[part](g);
      g.restore();
    };
    hand('below');
    band(g, pts, (t) => lerp(6.5, 11, Math.sin(t * PI)), 2, 0.55 * smooth(0.45, 1, this.T));
    for (const k of this.kinks) kink(g, pts, k);
    /* take it here */
    if (!this.has && !off && !this.bot) {
      const q = 0.5 + 0.5 * Math.sin(this.t * 4);
      g.strokeStyle = `rgba(255,206,130,${0.4 + 0.5 * q})`;
      g.lineWidth = 3;
      g.beginPath();
      g.arc(this.P[0], this.P[1], 25 + 5 * q, 0, 7);
      g.stroke();
    }
    hand('top');
  }
  private art?: PinchArt;
  // ---- the desk
  private drawWind(g: G) {
    const o = Math.max(0, this.o_),
      p = this.loose(),
      j = this.jam ? Math.sin(this.t * 40) * 2 * this.va : 0;
    if (o > 0.004) {
      const tw = this.tw.length ? 1 - this.tw[0] / Math.max(0.03, o) : 2,
        flat = this.flatT > 0 ? lerp(-0.06, this.flat, this.flatT / 0.35) : tw,
        w = (t: number) => lerp(3.4, 15, Math.pow(Math.sin(t * PI), 0.6)) * lerp(0.4, 1, Math.min(1, o * 5));
      band(g, p, w, this.flatT > 0 ? flat : tw > 1.5 ? 2 : clamp(tw, 0.02, 0.97));
      for (const k of this.kinks) kink(g, p, k * 0.8);
      const b = this.bowAt();
      if (b && this.jam) {
        const q = 0.5 + 0.5 * Math.sin(this.t * 6);
        g.strokeStyle = `rgba(255,206,130,${0.45 + 0.5 * q})`;
        g.lineWidth = 3.4;
        g.beginPath();
        g.arc(b[0], b[1], 27 + 5 * q, 0, 7);
        g.stroke();
      }
    }
    g.save();
    g.rotate(j * 0.002);
    cassette(g, this.label, 0.42 + 0.05 * (1 - o), 0.3, this.a);
    g.restore();
    this.pencil(g);
  }
  private pencil(g: G) {
    const a = this.a - 0.35,
      up = Math.sin(this.hop * PI),
      len = upright() ? 218 : 236,
      x0 = HUB,
      y0 = HY - up * 26,
      x1 = HUB + Math.cos(a) * len,
      y1 = HY + Math.sin(a) * len * 0.92 - up * 40,
      l = Math.hypot(x1 - x0, y1 - y0),
      nx = -(y1 - y0) / l,
      ny = (x1 - x0) / l;
    /* its shadow lies on the shell */
    g.strokeStyle = 'rgba(0,0,0,.33)';
    g.lineWidth = 24;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(x0 + 6, y0 + 10 + up * 30);
    g.lineTo(x1 + 22, y1 + 40);
    g.stroke();
    const at = (t: number, s: number, w0 = 12, w1 = 19) => {
        const w = lerp(w0, w1, t);
        return [lerp(x0, x1, t) + nx * s * w, lerp(y0, y1, t) + ny * s * w] as [number, number];
      },
      quad = (t0: number, t1: number, s0: number, s1: number, c: string) => {
        g.fillStyle = c;
        g.beginPath();
        g.moveTo(...at(t0, s0));
        g.lineTo(...at(t1, s0));
        g.lineTo(...at(t1, s1));
        g.lineTo(...at(t0, s1));
        g.closePath();
        g.fill();
      },
      lit = 0.5 + 0.5 * Math.cos(a + 2.2);
    /* six sides, three of them to be seen. The end in the hub is the sharp one, so the point is hidden in it */
    quad(0, 0.86, -1, -0.36, lit > 0.5 ? '#2c7d74' : '#174a45');
    quad(0, 0.86, -0.36, 0.36, '#236a62');
    quad(0, 0.86, 0.36, 1, lit > 0.5 ? '#174a45' : '#2c7d74');
    g.save();
    g.translate(...at(0.5, 0.05));
    g.rotate(Math.atan2(y1 - y0, x1 - x0) + (Math.cos(a) < 0 ? PI : 0));
    g.fillStyle = 'rgba(247,226,170,.85)';
    g.font = `700 14px ${OV}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('No. 2', 0, 0);
    g.restore();
    quad(0.86, 0.94, -1.02, -0.3, '#d9b45e');
    quad(0.86, 0.94, -0.3, 0.4, '#f3dc9a');
    quad(0.86, 0.94, 0.4, 1.02, '#9a7530');
    quad(0.94, 1.0, -0.98, 0.98, '#cf7a66');
    g.fillStyle = '#e29a86';
    g.save();
    g.translate(x1, y1);
    g.rotate(Math.atan2(ny, nx));
    g.beginPath();
    g.ellipse(0, 0, 18.6, 13, 0, 0, 7);
    g.fill();
    g.restore();
    if (!this.bot && !this.grip && !this.keys && !this.jam && this.pt > 0.8 && this.o_ > 0.96) {
      /* round and round */
      const q = (this.t * 0.55) % 1,
        r = len * 0.94,
        a0 = a - 0.25;
      g.strokeStyle = `rgba(255,206,130,${0.85 * Math.sin(q * PI)})`;
      g.lineWidth = 5;
      g.beginPath();
      g.arc(HUB, HY, r, a0, a0 - 1.5 * q, true);
      g.stroke();
      const e = a0 - 1.5 * q;
      g.beginPath();
      g.moveTo(HUB + Math.cos(e + 0.09) * (r - 13), HY + Math.sin(e + 0.09) * (r - 13));
      g.lineTo(HUB + Math.cos(e) * r, HY + Math.sin(e) * r);
      g.lineTo(HUB + Math.cos(e + 0.09) * (r + 13), HY + Math.sin(e + 0.09) * (r + 13));
      g.stroke();
    }
  }
  // ---- the front of the machine
  private spots() {
    const tall = upright();
    return tall
      ? { win: [0, -252, 0.78], count: [-262, -10], vu: [-26, -60, 288, 170], keys: [-280, 142, 180, 96, 190], card: [0, 408, 0.98] }
      : { win: [-196, -96, 0.76], count: [96, -256], vu: [96, -180, 300, 176], keys: [-424, 118, 146, 84, 155], card: [276, 172, 0.86] };
  }
  private front(g: G) {
    const S = this.spots(),
      [wx, wy, ws] = S.win;
    this.hole(g, wx - 301 * ws - 22, wy - 192 * ws - 20, 602 * ws + 44, 384 * ws + 40, 18, '#120d0a');
    for (const [x, y, a] of [
      [wx - 301 * ws - 42, wy - 192 * ws - 34, 0.2],
      [wx + 301 * ws + 42, wy - 192 * ws - 34, 1.4],
      [wx - 301 * ws - 42, wy + 192 * ws + 34, 2.4],
      [wx + 301 * ws + 42, wy + 192 * ws + 34, 0.9],
    ])
      this.screw(g, x, y, a, 8);
    const [vx, vy, vw, vh] = S.vu;
    this.hole(g, vx, vy, vw, vh, 10, '#efe0b8');
    const q = g.createLinearGradient(0, vy, 0, vy + vh);
    q.addColorStop(0, 'rgba(255,196,110,.5)');
    q.addColorStop(1, 'rgba(255,240,206,.1)');
    g.fillStyle = q;
    rr(g, vx, vy, vw, vh, 10);
    g.fill();
    const cx = vx + vw / 2,
      cy = vy + vh * 1.06,
      r = vh * 0.78;
    g.lineWidth = 5;
    for (const [a, b, c] of [
      [-0.82, 0.38, '#2a2016'],
      [0.38, 0.82, '#b8281c'],
    ] as [number, number, string][]) {
      g.strokeStyle = c;
      g.beginPath();
      g.arc(cx, cy, r, -PI / 2 + a, -PI / 2 + b);
      g.stroke();
    }
    g.lineWidth = 2.4;
    for (let i = 0; i <= 10; i++) {
      const a = -PI / 2 + lerp(-0.82, 0.82, i / 10);
      g.strokeStyle = i > 7 ? '#b8281c' : '#2a2016';
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      g.lineTo(cx + Math.cos(a) * (r + (i % 5 ? 9 : 17)), cy + Math.sin(a) * (r + (i % 5 ? 9 : 17)));
      g.stroke();
    }
    g.fillStyle = '#2a2016';
    g.font = `800 23px ${OV}`;
    g.textAlign = 'center';
    g.fillText('VU', cx, vy + vh * 0.72);
    const [nx, ny] = S.count;
    this.hole(g, nx, ny, 178, 62, 8, '#0f0b08');
    // ---- the card that belongs in the box
    const [kx, ky, ks] = S.card,
      card = this.o.card ?? CARD;
    g.save();
    g.translate(kx, ky);
    g.rotate(0.028);
    g.scale(ks, ks);
    g.shadowColor = 'rgba(0,0,0,.55)';
    g.shadowBlur = 18;
    g.shadowOffsetY = 7;
    const cw = 470,
      ch = 60 + card.length * 38;
    g.drawImage(paper('#efe2c4', 512, 320, { seed: 19 }), -cw / 2, -ch / 2, cw, ch);
    g.shadowColor = 'transparent';
    g.fillStyle = 'rgba(236,220,170,.75)';
    g.save();
    g.translate(0, -ch / 2);
    g.rotate(-0.05);
    g.fillRect(-44, -15, 88, 28);
    g.restore();
    card.forEach(([n, t], i) => {
      const y = -ch / 2 + 62 + i * 38;
      g.strokeStyle = 'rgba(70,104,120,.4)';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(-cw / 2 + 18, y + 6);
      g.lineTo(cw / 2 - 18, y + 6);
      g.stroke();
      ink(g, write(n, { size: 25, seed: 40 + i, wild: 0.3 }).strokes, -cw / 2 + 28, y, { tool: 'pen', w: 2.8, col: '#8c2f24' });
      const w = write(t, { size: 25, seed: 50 + i, wild: 0.35, slant: 0.14 }),
        k = Math.min(1, 330 / w.w);
      g.save();
      g.translate(-cw / 2 + 112, y);
      g.scale(k, 1);
      ink(g, w.strokes, 0, 0, { tool: 'pen', w: 2.8, col: '#23386a' });
      g.restore();
    });
    g.restore();
  }
  /** whoever has looked for a long time finds a ring round the right line of the card. Nobody says who drew it */
  private ring(g: G) {
    if (this.circled <= 0) return;
    const [kx, ky, ks] = this.spots().card,
      card = this.o.card ?? CARD,
      from = this.tape.find((b) => b.here)?.from ?? 0,
      far = (n: string) => Math.abs((parseFloat(n) || 0) - from),
      i = card.reduce((a, [n], k) => (far(n) < far(card[a][0]) ? k : a), 0),
      len = Math.min(330, write(card[i][1], { size: 25, seed: 50 + i, wild: 0.35, slant: 0.14 }).w) + 118,
      ch = 60 + card.length * 38;
    g.save();
    g.translate(kx, ky);
    g.rotate(0.028);
    g.scale(ks, ks);
    g.translate(-235 + 14 + len / 2, -ch / 2 + 53 + i * 38);
    g.strokeStyle = 'rgba(176,58,24,.85)';
    g.lineWidth = 3.4;
    g.lineCap = 'round';
    g.beginPath();
    const n = Math.round(46 * Math.min(1, this.circled));
    for (let k = 0; k <= n; k++) {
      const q = k / 46,
        a = -2.4 + q * (TAU + 0.55),
        e = 1 - 0.05 * q + 0.02 * Math.sin(a * 3);
      g.lineTo(Math.cos(a) * (len / 2 + 6) * e, Math.sin(a) * 21 * e - 2 * q);
    }
    g.stroke();
    g.restore();
  }
  private circled = 0;
  private drawDeck(g: G) {
    const S = this.spots(),
      [wx, wy, ws] = S.win;
    this.ring(g);
    g.save();
    g.beginPath();
    g.roundRect(wx - 301 * ws - 22, wy - 192 * ws - 20, 602 * ws + 44, 384 * ws + 40, 18);
    g.clip();
    g.translate(wx, wy);
    g.scale(ws, ws);
    cassette(g, this.label, clamp(0.08 + (this.pos / 400) * 0.86), this.aL, this.aR);
    /* and the glass in front of it */
    g.fillStyle = 'rgba(255,240,214,.05)';
    g.beginPath();
    g.moveTo(-330, -220);
    g.lineTo(-60, -220);
    g.lineTo(-250, 220);
    g.lineTo(-330, 220);
    g.fill();
    g.restore();
    // ---- the counter
    const [nx, ny] = S.count,
      p = this.pos;
    g.save();
    g.beginPath();
    g.rect(nx, ny, 178, 62);
    g.clip();
    g.font = `800 44px ${OV}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (let i = 0; i < 3; i++) {
      const u = Math.pow(10, 2 - i),
        v = p / u,
        n = Math.floor(v),
        f = i === 2 ? v - n : clamp((p % u) - (u - 1), 0, 1) * (Math.floor(p) % u === u - 1 ? 1 : 0),
        x = nx + 34 + i * 55;
      g.fillStyle = i === 2 ? '#e9dcbc' : '#1f1812';
      g.fillRect(x - 25, ny + 4, 50, 54);
      g.fillStyle = i === 2 ? '#2a2016' : '#efe2c4';
      g.fillText(String(n % 10), x, ny + 33 - f * 54);
      g.fillText(String((n + 1) % 10), x, ny + 33 + (1 - f) * 54);
    }
    const q = g.createLinearGradient(0, ny, 0, ny + 62);
    q.addColorStop(0, 'rgba(0,0,0,.65)');
    q.addColorStop(0.3, 'rgba(0,0,0,0)');
    q.addColorStop(0.7, 'rgba(0,0,0,0)');
    q.addColorStop(1, 'rgba(0,0,0,.6)');
    g.fillStyle = q;
    g.fillRect(nx, ny, 178, 62);
    g.restore();
    // ---- the needle
    const [vx, vy, vw, vh] = S.vu,
      a = -PI / 2 + lerp(-0.86, 0.84, this.vu),
      cx = vx + vw / 2,
      cy = vy + vh * 1.06;
    g.save();
    g.beginPath();
    g.rect(vx, vy, vw, vh);
    g.clip();
    g.strokeStyle = '#1a120c';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx + Math.cos(a) * vh * 0.9, cy + Math.sin(a) * vh * 0.9);
    g.stroke();
    g.fillStyle = '#1a120c';
    g.beginPath();
    g.arc(cx, cy, 25, 0, 7);
    g.fill();
    g.restore();
    // ---- three keys to press, large ones, made for people in the dark
    const [kx, ky, kw, kh, step] = S.keys;
    this.keysAt = [];
    ['rew', 'play', 'ff'].forEach((k, i) => {
      const x = kx + i * step,
        dn = this.key === k ? this.down * 9 : 0,
        [sx, sy] = this.shift('find');
      this.keysAt.push({ k, x: this.ox + (x + sx) * this.s, y: this.oy + (ky + sy) * this.s, w: kw * this.s, h: (kh + 12) * this.s });
      g.fillStyle = 'rgba(8,5,3,.85)';
      rr(g, x - 5, ky - 5, kw + 10, kh + 22, 10);
      g.fill();
      g.fillStyle = '#5b554b';
      rr(g, x, ky + 4 + dn, kw, kh + 8 - dn, 8);
      g.fill();
      const z = g.createLinearGradient(0, ky + dn, 0, ky + kh + dn);
      z.addColorStop(0, dn > 4 ? '#c9b98e' : '#f4ead0');
      z.addColorStop(1, dn > 4 ? '#a8966a' : '#cbbd98');
      g.fillStyle = z;
      rr(g, x, ky + dn, kw, kh - 4, 8);
      g.fill();
      g.fillStyle = k === 'play' ? '#8c2f24' : '#2a2016';
      const m = x + kw / 2,
        n = ky + kh / 2 - 2 + dn,
        tri = (x0: number, d: number, r: number) => {
          g.beginPath();
          g.moveTo(x0 - d * r * 0.8, n - r);
          g.lineTo(x0 + d * r * 0.95, n);
          g.lineTo(x0 - d * r * 0.8, n + r);
          g.closePath();
          g.fill();
        };
      if (k === 'play') tri(m, 1, 22);
      else {
        const d = k === 'ff' ? 1 : -1;
        tri(m - d * 14, d, 17);
        tri(m + d * 15, d, 17);
      }
    });
  }
  /** what one hears, written down on a slip as one would for somebody in the next room */
  private words(g: G) {
    if (this.o.words === false || !this.line || this.key !== 'play') return;
    const tall = upright(),
      t = this.line.replace(/\*/g, ''),
      s = clamp(this.W * 0.026, 16, 24),
      max = this.W * (tall ? 0.8 : 0.4),
      /* over the label of the cassette: nobody needs it now, and people who talk have the top of the picture */
      x = tall ? this.W / 2 : this.ox - 197 * this.s,
      y = tall ? this.H * 0.075 : this.oy - 168 * this.s;
    g.font = `${s}px ${PM}`;
    /* on a narrow window in two lines */
    const w = g.measureText(t).width;
    if (w <= max) {
      slip(g, t, x, y + s * 0.9, { size: s, rot: -0.012, tape: false });
      return;
    }
    let k = t.lastIndexOf(' ', Math.floor(t.length / 2) + 4);
    if (k < 0) k = t.length;
    slip(g, t.slice(0, k), x - 8, y, { size: s, rot: -0.02, tape: false, max });
    slip(g, t.slice(k + 1), x + 10, y + s * 1.75, { size: s, rot: 0.012, tape: false, max });
  }
}
