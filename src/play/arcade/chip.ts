// What comes out of the little loudspeaker under the marquee: every noise a machine makes, apart from its tune (that one is a song, see src/core/songs.ts).
// A sound is written down in one line, note after note: "wave hertz(>hertz) seconds loudness @start /fade-in ~wobble".
// Waves: q square, p thin square, s saw, t triangle, n noise (hertz is where the noise sits), b a church bell, d a small bell.
import { A } from '../../core/audio';
import { clamp } from './game';
/** a name on its own is for every machine; "loonlake:late" is what that one machine says instead */
const BOOK: Record<string, string> = {
  // ---- the cabinet
  coin: 'd 4100 .1 .16; n 6200 .02 .4 @.05; n 5200 .02 .34 @.11; n 5600 .02 .3 @.16; n 5000 .015 .26 @.2; n 240 .07 .9 @.27; t 660 .06 .24 @.36; t 988 .05 .24 @.42; t 784 .16 .24 @.48',
  start: 't 330 .08 .3; t 494 .08 .3 @.08; t 440 .08 .3 @.16; t 740 .26 .3 @.24',
  letter: 'p 520 .025 .16',
  pick: 't 700 .05 .3; t 933 .09 .26 @.05',
  erase: 'q 240 .07 .2',
  place: 't 440 .1 .3; t 660 .1 .3 @.1; t 587 .1 .3 @.2; t 880 .1 .3 @.3; p 1175 .4 .16 @.4',
  over: 't 392 .18 .3; t 330 .18 .3 @.2; t 294 .18 .3 @.4; t 196 .6 .34 @.6',
  page: 'n 2600 .02 .2',
  clunk: 'n 180 .06 1; t 90>60 .1 .7; n 1400 .03 .4 @.05; d 3900 .12 .14 @.1; n 1100 .03 .3 @.17',
  relay: 'n 2100 .012 .8; n 900 .02 .5 @.004',
  // ---- everybody
  all: 't 523 .07 .3; t 659 .07 .3 @.07; t 587 .07 .3 @.14; t 880 .24 .32 @.21; p 1760 .16 .1 @.24',
  clear: 't 440 .1 .3; t 587 .2 .3 @.09',
  lost: 'q 330>110 .5 .22; n 900>200 .4 .24 @.05',
  late: 'p 740 .07 .2; p 740 .07 .2 @.14; p 740 .07 .2 @.28',
  quiet: 't 110 1.8 .4 /.1; t 165 1.8 .2 @.1 /.4',
  window: 't 1320 .05 .22; t 1760 .34 .14 @.04',
  tick: 'n 6000 .012 .3',
  gulp: 's 160>46 .5 .45 /.05; n 300>80 .6 .5',
  off: 'n 3000 .02 .4; q 220>60 .09 .2',
  on: 'n 4000 .02 .4; q 110>330 .07 .16',
  no: 'q 150 .09 .26; q 140 .14 .26 @.1',
  smash: 'n 5200 .35 .6; n 2600 .2 .4 @.04; q 1800>300 .25 .18; d 2900 .3 .12 @.1; d 3700 .25 .1 @.18',
  creak: 's 130>96 .4 .16 ~60; s 134>90 .4 .12 @.1 ~40',
  knock: 't 170>90 .1 .8; n 600 .06 .45',
  // ---- Moth Run
  car: 'n 420>800 .5 .3 /.3; n 800>260 .9 .34 @.45 /.05; s 74>60 1.2 .1 /.3',
  eaten: 'p 1900>600 .08 .22; n 3000 .05 .24 @.04',
  enough: 'p 990 .05 .2; p 1180 .05 .2 @.06; p 1400 .05 .2 @.12',
  free: 't 700>1400 .12 .3',
  home: 't 880 .07 .36; t 1320 .12 .22 @.05',
  land: 'n 4200 .03 .3; t 1500>1200 .04 .16',
  low: 'p 196 .12 .2; p 185 .16 .2 @.14',
  spider: 'p 120>180 .2 .22 ~50; p 120>180 .2 .2 @.22 ~50',
  squeak: 'q 3200>4100 .04 .1; q 3500>2900 .05 .1 @.07',
  step: 'n 900 .02 .2',
  wake: 't 520>780 .09 .26; t 780>1040 .09 .22 @.08',
  web: 's 300>180 .16 .18; n 1800 .08 .2',
  yard: 't 330 .12 .3; t 440 .12 .3 @.12; t 392 .12 .3 @.24; t 587 .3 .3 @.36',
  zap: 'n 7000 .16 .5; s 90 .18 .4; q 2400>200 .12 .18',
  // ---- Loon Dive
  bank: 't 523 .08 .3; t 784 .08 .3 @.07; t 698 .18 .3 @.14',
  bell: 'b 220 4.5 .9',
  bite: 'n 3000 .04 .5; q 500>250 .06 .2',
  bonk: 't 240>120 .12 .7; n 1200 .05 .4',
  bubble: 't 500>900 .06 .16',
  closed: 'n 2400>700 .5 .5; t 90 .6 .4; n 5000 .08 .4 @.12',
  dive: 'n 1400>300 .35 .4; t 700>200 .3 .16',
  drown: 't 300>60 1.4 .4; t 380>90 1.2 .2 @.2; n 400>120 1.5 .25',
  heart: 't 62>44 .11 1; t 56>40 .13 .8 @.17',
  paddle: 'n 600>300 .1 .2 /.02',
  reel: 'n 5000 .012 .34; n 5000 .012 .34 @.05; n 5000 .012 .34 @.1; n 5000 .012 .34 @.15; n 5000 .012 .3 @.2',
  scare: 'n 2200 .06 .22; t 900>1500 .05 .14',
  slap: 'n 1800 .09 .7; n 500 .12 .5 @.01',
  south: 't 294 .3 .32; t 440 .3 .3 @.25; t 587 .8 .3 @.5',
  stare: 'p 900 .05 .2; p 1270 .12 .2 @.06',
  strike: 'n 900>2400 .14 .5; s 140>400 .12 .3',
  surface: 'n 900>2600 .25 .45; n 5000 .18 .22 @.1',
  takeoff: 'n 700 .07 .5; n 700 .07 .5 @.16; n 760 .07 .46 @.3; n 820 .07 .42 @.42; n 900 .06 .38 @.52',
  year: 't 620>930 .3 .28 /.05; t 930>700 .8 .28 @.3 /.02',
  // ---- Rural Route
  bark: 'p 340>190 .07 .36; n 900 .06 .3; p 360>180 .08 .36 @.13; n 900 .06 .3 @.13',
  'nightmail:bite': 'n 2400 .05 .6; p 200>90 .12 .34; n 3600 .16 .3 @.08',
  click: 'n 3500 .012 .34',
  good: 't 660 .07 .3; t 880 .14 .3 @.06',
  growl: 's 72 .4 .26 ~90; s 76 .4 .2 @.03 ~120',
  hum: 's 60 .8 .12 /.2; s 120 .8 .1 /.2',
  match: 'n 4000>7000 .25 .5 /.01; n 900 .4 .2 @.06',
  morning: 't 392 .2 .3; t 440 .2 .3 @.18; t 587 .2 .3 @.36; t 523 .5 .3 @.54',
  moved: 'p 440 .08 .2; p 415 .08 .2 @.1; p 392 .2 .2 @.2',
  night: 't 247 .2 .3; t 294 .2 .3 @.2; t 277 .2 .3 @.4; t 370 .5 .3 @.6',
  post: 'n 2600>900 .09 .4; t 523 .05 .22 @.07',
  rooster: 'p 700>900 .1 .22; p 900 .1 .22 @.12; p 940>1200 .16 .24 @.24; p 1180>620 .5 .22 @.4',
  skate: 'n 5200>3800 .2 .18 /.04',
  skid: 'n 3400>1200 .3 .36',
  sniff: 'n 2200 .05 .2; n 2400 .06 .18 @.1',
  snow: 'n 1700 .035 .16',
  under: 't 110 2.2 .34 /.5; t 138.6 2.2 .22 /.6',
  whine: 't 900>1200 .25 .18 ~40; t 1200>800 .3 .16 @.25 ~40',
  wrong: 'q 233 .1 .26; q 165 .2 .26 @.1',
  // ---- Saw Mill
  bind: 's 180>90 .18 .32; n 800 .1 .34',
  buckle: 's 240 .4 .26 ~500; n 2600 .12 .44',
  clean: 't 784 .07 .3; t 988 .07 .3 @.07; t 880 .07 .3 @.14; t 1175 .25 .3 @.21',
  hoot: 't 392>370 .18 .44 /.03; t 392>360 .34 .44 @.3 /.03',
  jam: 'n 300>120 .9 .9; s 70>40 .8 .5; n 1200 .2 .5 @.15; n 900 .2 .5 @.32',
  level: 'p 660 .06 .18; p 880 .1 .18 @.06',
  log: 't 140>80 .14 .9; n 600>200 .18 .5',
  nail: 'd 2900>2100 .3 .3; d 4200 .3 .18; n 6000 .12 .55',
  roll: 'n 260>420 .4 .6 /.1; t 90 .35 .4',
  snap: 'n 4000 .2 .8; q 1400>200 .25 .26; n 1600 .3 .4 @.08',
  stroke: 'n 1500>2600 .13 .34 /.02',
  // ---- Rust Belt
  'rustbelt:bell': 'd 880 .4 .34; n 3000 .02 .2',
  boing: 't 200>500 .1 .4; t 480>240 .2 .35 @.1 ~200',
  clank: 'n 2400 .035 .5; q 420>310 .05 .16; t 900 .05 .2',
  couple: 'n 1800 .05 .8; q 260>180 .09 .3; t 110>70 .14 .8',
  crash: 'n 800>200 1 .8; n 3000 .4 .5 @.05; s 90>40 .7 .5; q 700>120 .4 .24 @.2; n 1500 .3 .5 @.35',
  ding: 'd 1760 .5 .3',
  hop: 't 500>900 .09 .3; t 900>600 .08 .22 @.1',
  horn: 'p 277 .5 .2 /.02; p 330 .5 .18 /.02; p 415 .5 .16 /.02; n 2200 .4 .06',
  ore: 'n 700 .14 .55; n 1500 .1 .3 @.03',
  rumble: 'n 160 .8 .9 /.2; t 48 .8 .6 /.2',
  splash: 'n 2200>500 .5 .6; n 900 .4 .3 @.1',
  squeal: 's 2100>1900 .1 .06; n 5200 .09 .14',
  wheel: 'n 1100 .025 .5; n 1000 .025 .4 @.07',
  whistle: 't 440>470 .8 .24 /.1; t 554>590 .8 .17 /.1; n 2600 .8 .09 /.1',
};
interface Note {
  w: string;
  f: number;
  to: number;
  d: number;
  v: number;
  at: number;
  a: number;
  wob: number;
}
const read = new Map<string, Note[]>();
function notes(name: string): Note[] {
  let l = read.get(name);
  if (!l) {
    l = BOOK[name].split(';').map((s) => {
      const [w, f, d, v, ...more] = s.trim().split(/\s+/),
        [a, b] = f.split('>').map(Number),
        q = (c: string) => +(more.find((m) => m[0] === c)?.slice(1) ?? 0);
      return { w, f: a, to: b ?? 0, d: +d, v: +v, at: q('@'), a: q('/'), wob: q('~') };
    });
    read.set(name, l);
  }
  return l;
}
/** what the voices that go on and on sound like: [wave, loudness, where the top is cut off, wobble in hundredths of a halftone] */
const VOICES: Record<string, [OscillatorType, number, number, number][]> = {
  sawmill: [
    ['sawtooth', 0.2, 1900, 14],
    ['triangle', 0.24, 4000, 22],
  ],
  rustbelt: [['square', 0.2, 240, 8]],
};
export class Speaker {
  private out: GainNode | null = null;
  private thin: PeriodicWave | null = null;
  private going: ({ s: OscillatorNode; g: GainNode; f: BiquadFilterNode; l: OscillatorNode } | null)[] = [];
  private last = new Map<string, number>();
  /** not a sound: the machine is showing itself off to an empty room */
  mute = false;
  constructor(
    private id: string,
    private v = 0.9,
  ) {}
  /** a cheap little loudspeaker in a wooden box, and the room behind you */
  private get box() {
    const c = A.c;
    if (!c || c.state !== 'running') return null;
    if (this.out) return this.out;
    const g = c.createGain(),
      hp = c.createBiquadFilter(),
      wood = c.createBiquadFilter(),
      lp = c.createBiquadFilter();
    g.gain.value = 0.5;
    hp.type = 'highpass';
    hp.frequency.value = 95;
    wood.type = 'peaking';
    wood.frequency.value = 1300;
    wood.gain.value = 3;
    wood.Q.value = 0.8;
    lp.type = 'lowpass';
    lp.frequency.value = 6200;
    g.connect(hp);
    hp.connect(wood);
    wood.connect(lp);
    lp.connect(A.node({ v: this.v, bus: 'sfx', rev: 0.08 }));
    const n = 24,
      im = new Float32Array(n);
    for (let i = 1; i < n; i++) im[i] = ((2 / (i * Math.PI)) * (1 - Math.cos(i * Math.PI * 0.25))) / 1.2;
    this.thin = c.createPeriodicWave(new Float32Array(n), im);
    return (this.out = g);
  }
  /** `r`: higher or lower. `v`: louder or softer */
  play(name: string, r = 1, v = 1) {
    if (this.mute || v <= 0) return;
    const own = this.id + ':' + name,
      key = own in BOOK ? own : name,
      d = this.box,
      c = A.c;
    if (!d || !c || !(key in BOOK)) return;
    const t = c.currentTime + 0.004;
    /* two of the same at once are only louder */
    if (t - (this.last.get(key) ?? -1) < 0.012) return;
    this.last.set(key, t);
    for (const n of notes(key)) {
      const at = t + n.at,
        f = n.f * r,
        to = n.to ? n.to * r : 0,
        a = n.a || 0.003;
      if (n.w === 'n') A.nz(d, at, n.d, n.v * v, { f: Math.min(f, 12000), to: to || undefined, q: 0.9, a });
      else if (n.w === 'b' || n.w === 'd') A.bellAt(d, at, f, n.v * v, n.d, n.w === 'b');
      else {
        const o = A.osc(d, at, f, n.d, n.v * v, {
          w: n.w === 't' ? 'triangle' : n.w === 's' ? 'sawtooth' : 'square',
          to: to || undefined,
          a,
          hold: n.d > 0.12,
          vib: n.wob || undefined,
          vf: 11,
        });
        if (n.w === 'p' && this.thin) o.setPeriodicWave(this.thin);
      }
    }
  }
  /** a sound that does not stop: say again how high and how loud, as often as you like */
  voice(i: number, f: number, v: number) {
    const k = VOICES[this.id]?.[i],
      c = A.c;
    if (!k || !c) return;
    let o = this.going[i];
    if (!o) {
      if (v <= 0 || this.mute) return;
      const d = this.box;
      if (!d) return;
      const s = c.createOscillator(),
        g = c.createGain(),
        lp = c.createBiquadFilter(),
        l = c.createOscillator(),
        lg = c.createGain();
      s.type = k[0];
      s.frequency.value = f;
      g.gain.value = 0;
      lp.type = 'lowpass';
      lp.frequency.value = k[2];
      l.frequency.value = 5.4;
      lg.gain.value = k[3];
      l.connect(lg);
      lg.connect(s.detune);
      s.connect(lp);
      lp.connect(g);
      g.connect(d);
      s.start();
      l.start();
      o = this.going[i] = { s, g, f: lp, l };
    }
    const t = c.currentTime;
    o.s.frequency.setTargetAtTime(Math.max(20, f), t, 0.012);
    o.g.gain.setTargetAtTime(this.mute ? 0 : clamp(v) * k[1], t, 0.02);
  }
  /** everything that goes on stops */
  hush() {
    const c = A.c;
    for (const o of this.going) if (o && c) o.g.gain.setTargetAtTime(0, c.currentTime, 0.03);
  }
  /** pull the plug */
  stop() {
    const c = A.c;
    for (const o of this.going)
      if (o && c) {
        o.g.gain.setTargetAtTime(0, c.currentTime, 0.03);
        o.s.stop(c.currentTime + 0.3);
        o.l.stop(c.currentTime + 0.3);
      }
    this.going = [];
    const g = this.out;
    this.out = null;
    if (g && c) {
      g.gain.setTargetAtTime(0, c.currentTime + 0.6, 0.2);
    }
  }
}
/** for the test that every sound a game asks for has been written down */
export const known = (id: string, name: string) => id + ':' + name in BOOK || name in BOOK;
