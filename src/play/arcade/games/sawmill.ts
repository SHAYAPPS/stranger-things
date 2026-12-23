// SAW MILL. A long saw with a handle at each end, and both ends are you: left hand, right hand, left hand. Never push a saw.
// Every log is a tune. The rings are how long each note is, thick ones long and thin ones short, and because a tree is round
// you get the second half of it backwards. Do it well and the saw sings. Do it badly and it loses its teeth.
import { clamp, Game, lerp, pad, type Cart, type Pad } from '../game';
import { BAYER, spr, sprs, type Screen } from '../screen';
const W = 288,
  H = 224,
  TOP = 14,
  CX = 144,
  CY = 138,
  R = 56,
  DECK = 196;
const INK = [
  '#000',
  '#1a1420',
  '#3a2a3a',
  '#6a3f3a',
  '#a0623a',
  '#d89a58',
  '#f4cf8e',
  '#fff3d0',
  '#c8402e',
  '#e8842e',
  '#f7b750',
  '#2e5a3a',
  '#5a8a44',
  '#2a5a78',
  '#7fb4c4',
  '#a4a4ac',
];
interface Stroke {
  /** how many units long */
  l: number;
  /** semitones from the A below middle C */
  n: number;
  /** a knot: keep pulling. A nail: lift the saw, touch nothing */
  k?: 'knot' | 'nail';
}
interface Log {
  name: string;
  /** one half, from the bark to the heart. The other half is the same backwards */
  half: Stroke[];
  /** what is in it that nobody should saw through */
  who?: 'owl' | 'heart';
}
/** "4e 2g" is a long E and a short G. k after it is a knot, x a nail (and x has no note) */
const NOTE: Record<string, number> = { a: 0, b: 2, c: 3, d: 5, e: 7, f: 8, g: 10, A: 12, B: 14, C: 15, D: 17, E: 19, G: 22 };
const tune = (s: string): Stroke[] =>
  s.split(' ').map((q) => {
    const n = NOTE[q[1]] ?? 0,
      k = q[q.length - 1];
    return { l: Number(q[0]), n, k: q[1] === 'x' ? 'nail' : k === 'k' ? 'knot' : undefined };
  });
const LOGS: Log[] = [
  { name: 'PINE', half: tune('4a 4c 4d 4e 4g') },
  { name: 'SPRUCE', half: tune('4e 4g 2A 2g 4e 4d') },
  { name: 'BIRCH', half: tune('2a 2c 4d 2e 2d 4c 4a') },
  { name: 'TAMARACK', half: tune('4A 2g 2e 7dk 4c') },
  { name: 'AN OWL', half: tune('4a 4c 4e 4c 4a'), who: 'owl' },
  { name: 'MAPLE', half: tune('3a 3e 2d 3c 3g 2e') },
  { name: 'FENCE POST', half: tune('4d 2x 4f 4A 2x 4g') },
  { name: 'ASH', half: tune('2A 2g 2e 2d 4e 2c 2d 4a') },
  { name: 'SOMEBODY', half: tune('4c 4d 4e 4g 4A'), who: 'heart' },
  { name: 'OAK', half: tune('6ak 2c 2d 2x 4e 3g 3e 2d') },
  { name: 'IRONWOOD', half: tune('2e 2x 2e 2g 3A 3C 2B 2x 4A') },
];
/** the five bells of a church, long short long short, and then it is quiet for one */
const BEAM: Stroke[] = [
  { l: 6, n: 12 },
  { l: 3, n: 19 },
  { l: 6, n: 17 },
  { l: 3, n: 14 },
  { l: 6, n: 15 },
  { l: 3, n: 0, k: 'nail' },
];
const SAW = spr(`
fffffff.
.ff.ff.f`),
  OWL = sprs(`
.4.....4.|.4.....4.
.4444444.|.4444444.
447747744|444444444
470747074|433343334
447797744|444494444
.4449444.|.4444444.
.4545454.|.4545454.
.4454544.|.4454544.`),
  LOGEND = spr(`
.4444.
456654
465564
465564
456654
.4444.`),
  HEART = spr(`
.88...88.
8..8.8..8
8...8...8
8.......8
.8.....8.
..8...8..
...8.8...
....8....`);
type Say = { s: string; c: number; t: number };
export class SawMill extends Game {
  /** logs done */
  n = 0;
  phase: 'roll' | 'saw' | 'fall' | 'let' | 'snap' | 'jam' | 'beam' = 'roll';
  pt = 0;
  log: Log = LOGS[0];
  strokes: Stroke[] = [];
  /** when each stroke starts, in ticks from the first bite */
  at: number[] = [];
  radii: number[] = [];
  unit = 9;
  /** the stroke that is under way, -1 before the first pull */
  i = -1;
  c = 0;
  /** the saw has stopped, because nobody pulled */
  bind = 0;
  /** the hand whose turn it is: 0 left, 1 right */
  hand = 0;
  /** where the saw is, -1 to 1 */
  pos = 1;
  held = -1;
  teeth = 12;
  streak = 0;
  best = 0;
  bad = 0;
  pile = 1;
  river = 0;
  both = 0;
  bend = 0;
  spark = 0;
  say: Say = { s: '', c: 7, t: 0 };
  chips: { x: number; y: number; vx: number; vy: number; c: number }[] = [];
  felled = 0;
  /** logs without a mistake, and how many of the list have been down the river */
  cleans = 0;
  private kinds = 0;
  valley = new Uint8Array(W * H);
  /** the last one down the river is not a tree */
  last = false;
  bells = 0;
  shownPage = 0;
  drift: { x: number; k: number }[] = [];
  /** what the saw sings, and how sure it is of itself */
  private f = 220;
  private sing = 0;
  constructor(seed = 1, short = false) {
    super(W, H, INK, seed, short);
    this.paint();
    this.next();
  }
  // ---- the next one
  private next() {
    const n = this.n;
    this.phase = 'roll';
    this.pt = 0;
    /* five logs without a splinter, and the river brings something else */
    this.last = !this.saw && this.cleans >= 5 && n >= 8;
    this.log = this.last ? { name: 'NOT A TREE', half: BEAM } : (LOGS[this.kinds++] ?? this.r.pick(LOGS.slice(2)));
    /* a little quicker every time, and never by much */
    this.unit = this.last ? 9 : Math.max(4.4, 9.6 - n * 0.3);
    const h = this.log.half;
    this.strokes = this.last ? [...h, ...h] : [...h, ...[...h].reverse()];
    this.at = [0];
    for (const s of this.strokes) this.at.push(this.at[this.at.length - 1] + s.l * this.unit);
    const all = h.reduce((a, b) => a + b.l, 0);
    let q = 0;
    this.radii = [R];
    for (const s of h) this.radii.push(R * (1 - (q += s.l) / all));
    this.i = -1;
    this.c = 0;
    this.bind = 0;
    this.bad = 0;
    this.hand = 0;
    this.pos = 1;
    this.held = -1;
    this.fx('roll');
    if (this.last) this.ev('last');
    else if (this.log.who) this.ev(this.log.who);
  }
  /** how far down the saw is, 0 at the bark on top, 1 all the way through */
  private get down() {
    const h = this.strokes.length / 2;
    if (this.i < 0) return 0;
    const i = Math.min(this.i, this.strokes.length - 1),
      k = clamp((this.c - this.at[i]) / (this.at[i + 1] - this.at[i])),
      r = (j: number) => (j <= h ? 0.5 - (this.radii[j] ?? 0) / R / 2 : 0.5 + (this.radii[2 * h - j] ?? 0) / R / 2);
    if (this.last) return (i + k) / this.strokes.length;
    return lerp(r(i), r(i + 1), k);
  }
  /** a saw that is warm goes quicker. One that has been stuck has to be talked into it again. This is the whole game: the river waits for nobody, and only a clean saw is faster than the river */
  get tempo() {
    return 0.8 + 0.036 * Math.min(18, this.streak);
  }
  /** how far from the beat is good enough */
  private get slack() {
    return (this.n < 2 ? 11 : Math.max(5, 9 - Math.max(0, this.n - 11) * 0.3)) * this.tempo;
  }
  protected play(p: Pad) {
    this.pt++;
    /* a saw sings by itself */
    this.music = 0;
    if (this.say.t > 0) this.say.t--;
    if (this.spark > 0) this.spark--;
    this.bend *= 0.86;
    this.chips = this.chips.filter((q) => ((q.x += q.vx), (q.y += q.vy), (q.vy += 0.09), q.y < DECK));
    this.flow();
    if (this.over) return;
    const L = p.x < -0.5 || p.a,
      Q = p.x > 0.5 || p.b,
      l = L && !(this.was.x < -0.5 || this.was.a),
      r = Q && !(this.was.x > 0.5 || this.was.b);
    this.both = L && Q ? this.both + 1 : 0;
    this.voices();
    if (this.phase === 'roll') {
      if (this.pt > 46) ((this.phase = 'saw'), (this.pt = 0));
      return;
    }
    if (this.phase === 'fall' || this.phase === 'let') {
      if (this.pt > (this.last ? 420 : 54)) {
        this.n++;
        this.next();
      }
      return;
    }
    if (this.phase === 'snap' || this.phase === 'jam') {
      if (this.pt > 110) {
        if (this.lives <= 0) return void (this.over = true);
        this.teeth = 12;
        this.next();
      }
      return;
    }
    if (this.both > 3 && this.i < 1) return this.let();
    if (this.i < 0) {
      /* the first bite is yours, whenever you like */
      if (l) this.pull(0);
      else if (r) this.pull(1);
      return;
    }
    const s = this.strokes[this.i],
      end = this.at[this.i + 1],
      after = this.strokes[this.i + 1],
      off = this.c - end;
    /* a knot wants to be held */
    if (s.k === 'knot' && this.held === this.hand && !(this.held ? Q : L) && off < -this.slack * 1.6) {
      this.held = -1;
      this.hurt(1, 'HOLD ON KNOTS');
    }
    if (l || r) {
      const side = r ? 1 : 0;
      if (after?.k === 'nail' && Math.abs(off) <= this.slack) this.hurt(2, 'A NAIL');
      else if (s.k === 'nail') {
        /* nothing to do but wait. The one after it is due at the end of it */
        if (off < -this.slack) this.hurt(2, 'A NAIL');
        else if (after) this.step(side, off);
      } else if (!after) {
        /* let it finish */
      } else if (off < -this.slack) {
        if (this.c - this.at[this.i] > this.slack * 0.8)
          this.hurt(side === this.hand ? 1 : 2, side === this.hand ? 'WAIT FOR IT' : 'NEVER PUSH A SAW');
      } else this.step(side, off);
      if (this.phase !== 'saw') return;
    }
    this.move();
  }
  /** the clock of the saw. It only runs while somebody pulls */
  private move() {
    const s = this.strokes[this.i],
      end = this.at[this.i + 1],
      after = this.strokes[this.i + 1];
    if (this.c >= end) {
      if (!after) return this.done();
      if (after.k === 'nail' || s.k === 'nail') {
        /* lifted over it by itself, if you leave it alone */
        if (after.k === 'nail') {
          this.i++;
          this.fx('tick', 1.4, 0.4);
          this.c += this.tempo;
          return;
        }
      }
      if (this.c >= end + this.slack) {
        this.bind++;
        if (this.bind === 1) {
          if (this.streak > 3) this.note('IT STUCK', 14);
          this.streak = 0;
          this.bad++;
          this.fx('bind');
          this.ev('bind');
        }
        return;
      }
    }
    this.c += this.tempo;
    if (s.k !== 'nail') {
      const T = end - this.at[this.i],
        k = clamp((this.c - this.at[this.i]) / T),
        e = k * k * (3 - 2 * k);
      this.pos = this.hand ? lerp(-1, 1, e) : lerp(1, -1, e);
      if (this.t % 3 === 0 && k > 0.08 && k < 0.92) {
        const y = CY - R + this.down * R * 2,
          w = this.last ? 60 : Math.sqrt(Math.max(0, R * R - (y - CY) ** 2));
        this.chips.push({
          x: CX + (this.hand ? 1 : -1) * w * 0.9,
          y: y + 3,
          vx: (this.hand ? 1 : -1) * this.r.r(0.3, 1.1),
          vy: this.r.r(-0.9, 0),
          c: this.r.pick([5, 6, 7]),
        });
      }
    }
  }
  private pull(side: number) {
    this.hand = side;
    this.pos = side ? -1 : 1;
    this.i = 0;
    this.c = 0;
    this.held = side;
    this.stroke(0);
  }
  private stroke(off: number) {
    const s = this.strokes[this.i];
    this.f = 220 * Math.pow(2, s.n / 12);
    this.sing = 1;
    this.fx('stroke', 0.9 + s.l * 0.02, Math.abs(off) < 4 ? 0.9 : 0.6);
  }
  /** a hand comes in on time */
  private step(side: number, off: number) {
    if (side === this.hand && this.strokes[this.i].k !== 'nail') return this.hurt(1, 'THE OTHER HAND');
    const clean = !this.bind,
      fine = clean && Math.abs(off) <= 3.5 * this.tempo;
    this.i++;
    /* the beat stays where it is, whatever the hand does. Only a saw that has stood still starts again from here */
    if (this.bind) this.c = this.at[this.i];
    this.bind = 0;
    this.hand = side;
    this.held = side;
    if (clean) {
      this.streak++;
      this.best = Math.max(this.best, this.streak);
      const m = Math.min(8, 1 + Math.floor(this.streak / 6));
      this.add((fine ? 20 : 10) * m);
      if (this.streak % 6 === 0 && m < 9) (this.note(m >= 8 ? 'IT SINGS' : 'TIMES ' + m, 10), this.fx('level', 1 + m * 0.06), this.ev('streak', m));
    } else this.add(5);
    this.stroke(off);
  }
  private note(s: string, c: number) {
    this.say = { s, c, t: 70 };
  }
  private hurt(n: number, why: string) {
    this.teeth -= n;
    this.streak = 0;
    this.bad += 2;
    this.bend = 1;
    this.jolt = 2;
    this.stop = 5;
    this.spark = why === 'A NAIL' ? 16 : 0;
    this.sing = 0;
    this.note(why, 8);
    const y = CY - R + this.down * R * 2;
    this.burst(CX + this.r.r(-30, 30), y + 4, 4 + n * 3, why === 'A NAIL' ? [7, 10, 9] : [15, 7], 1.7, 0.06, 34);
    this.fx(why === 'A NAIL' ? 'nail' : 'buckle');
    this.ev(why === 'A NAIL' ? 'nail' : why === 'HOLD ON KNOTS' ? 'knot' : 'push');
    if (this.log.who && this.i < 3) this.wake();
    if (this.teeth <= 0) this.lose('snap', 'NOT A TOOTH LEFT');
  }
  private lose(ph: 'snap' | 'jam', end: string) {
    this.teeth = Math.max(0, this.teeth);
    this.phase = ph;
    this.pt = 0;
    this.lives--;
    this.streak = 0;
    this.sing = 0;
    this.end = end;
    this.jolt = 5;
    this.fx(ph === 'snap' ? 'snap' : 'jam');
    this.ev(ph);
    if (ph === 'jam') this.pile = 1;
  }
  private done() {
    this.phase = 'fall';
    this.pt = 0;
    this.sing = 0;
    if (this.last) return this.rung();
    this.pile = Math.max(0, this.pile - 1);
    this.felled++;
    const bonus = this.bad === 0 ? 500 : this.bad < 3 ? 200 : 100;
    this.add(bonus + this.n * 20, CX, CY - 12, 7);
    if (this.bad === 0) {
      this.note('NOT A SPLINTER', 10);
      this.cleans++;
      this.teeth = Math.min(12, this.teeth + 2);
    } else this.teeth = Math.min(12, this.teeth + 1);
    this.fx(this.bad ? 'log' : 'clean');
    this.ev(this.bad ? 'log' : 'clean', this.felled);
    if (this.log.who) this.wake();
    this.paint();
  }
  /** rolled on, just as it is */
  private let() {
    this.phase = 'let';
    this.pt = 0;
    this.pile = Math.max(0, this.pile - 1);
    if (this.last) return this.rung();
    if (this.log.who) {
      this.add(1000, CX, CY - 12, 7);
      this.note(this.log.who === 'owl' ? 'SLEEP WELL' : 'LEFT AS IT WAS', 12);
      this.fx('all');
      this.ev('let');
    } else {
      this.streak = 0;
      this.note('A GOOD LOG, THAT WAS', 14);
      this.fx('roll', 0.8);
    }
  }
  private wake() {
    if (!this.log.who) return;
    this.note(this.log.who === 'owl' ? 'SOMEBODY LIVED IN THERE' : 'SOMEBODY CUT THAT IN 1951', 14);
    this.fx('hoot');
    this.ev(this.log.who === 'owl' ? 'woken' : 'cut');
    if (this.log.who === 'owl') this.drift.push({ x: CX, k: 9 });
    this.log = { ...this.log, who: undefined };
  }
  /** the beam out of a bell tower, all the way through */
  private rung() {
    this.saw = true;
    this.phase = 'fall';
    this.pt = 0;
    this.shownPage = 1;
    this.add(3000, CX, CY - 40, 7);
    this.fx('quiet');
    this.paint();
  }
  private get every() {
    return Math.max(140, 400 - this.n * 10);
  }
  /** the river does not wait */
  private flow() {
    if (this.phase === 'snap' || this.phase === 'jam' || this.last) return;
    const every = this.every;
    this.river++;
    if (this.river >= every) {
      this.river = 0;
      this.pile++;
      this.fx('knock', 0.8, 0.7);
      if (this.pile === 5) (this.note('THE RIVER IS FULL', 8), this.fx('late'), this.ev('full'));
      if (this.pile > 5) this.lose('jam', 'THE BOOM BROKE');
    }
    this.drift = this.drift.filter((d) => ((d.x += d.k === 9 ? 1.6 : 0.3), d.x < W + 30));
  }
  /** a saw that is played well has a voice */
  private voices() {
    const on = this.phase === 'saw' && this.i >= 0 && !this.bind && this.strokes[this.i]?.k !== 'nail' ? this.sing : 0;
    this.voice(0, this.f, on * clamp(0.25 + this.streak * 0.05, 0, 0.8));
    this.voice(1, this.f * 1.5, on * clamp((this.streak - 11) * 0.04, 0, 0.35));
  }
  // ---- the valley, with a little less in it every time
  private paint() {
    const s = this.scr,
      n = this.felled,
      full = 74,
      trees = Math.max(4, full - n * 7),
      water = clamp((n - 6) / 5),
      z = (i: number, k: number) => {
        const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
        return v - Math.floor(v);
      };
    s.clip();
    s.ox = s.oy = 0;
    /* the sky goes down behind the hills in four steps */
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++)
        s.px[y * W + x] =
          (y - TOP) / 22 + BAYER[(y & 3) * 4 + (x & 3)] / 16 > 2.2 ? 10 : (y - TOP) / 22 + BAYER[(y & 3) * 4 + (x & 3)] / 16 > 1.1 ? 9 : 8;
    s.disc(222, 62, 13, 7);
    const hill = (x: number, k: number) =>
      k ? 92 + Math.sin(x * 0.021 + 1) * 11 + Math.sin(x * 0.05) * 4 : 70 + Math.sin(x * 0.017 + 2.6) * 15 + Math.sin(x * 0.043 + 1) * 5;
    for (let x = 0; x < W; x++) {
      s.rect(x, hill(x, 0), 1, H, 2);
      s.rect(x, hill(x, 1), 1, H, n > 5 ? 3 : 11);
    }
    /* what grows on them, or used to */
    for (let i = 0; i < full; i++) {
      const back = i % 3 === 0,
        x = z(i, 1) * W,
        y = hill(x, back ? 0 : 1) + 3 + z(i, 2) * (back ? 9 : 34),
        h = back ? 9 : 13 + z(i, 3) * 7;
      if ((i * 37) % full < trees)
        for (let j = 0; j < h; j++) s.rect(x - (j / h) * h * 0.26, y - h + j, (j / h) * h * 0.52 + 1, 1, back ? 1 : (j & 3) === 0 ? 12 : 11);
      else s.rect(x - 1, y - 2, 3, 3, back ? 3 : 5);
    }
    /* a village in the bottom, and a church */
    const house = (x: number, y: number) => {
      s.rect(x - 5, y - 6, 11, 7, 7);
      s.poly([x - 7, y - 6, x + 0.5, y - 12, x + 8, y - 6], 8);
      s.rect(x - 1, y - 3, 2, 2, 10);
      s.rect(x + 3, y - 3, 2, 4, 3);
    };
    const c = 58;
    s.rect(c - 6, 102, 22, 12, 7);
    s.poly([c + 2, 102, c + 9, 95, c + 18, 102], 3);
    s.rect(c - 8, 88, 8, 26, 7);
    s.poly([c - 9, 88, c - 4, 74, c + 1, 88], 3);
    s.rect(c - 5, 91, 3, 4, 1);
    for (const [x, y, k] of [
      [26, 112, 0],
      [84, 118, 1],
      [40, 126, 2],
      [250, 114, 3],
      [268, 124, 4],
      [232, 126, 5],
      [12, 126, 6],
    ])
      if (n >= k) house(x, y);
    if (n > 5) {
      /* somebody is building a wall across it */
      const h = Math.min(1, (n - 5) / 4) * 30;
      s.poly([196, 128, 214, 128 - h, 288, 128 - h, 288, 128], 15);
      for (let y = 0; y < h; y += 5) s.rect(200 + y * 0.6, 127 - y, 88, 1, 2);
    }
    if (water > 0) {
      const y = Math.round(130 - water * 44);
      for (let v = y; v < 150; v++)
        for (let x = 0; x < W; x++) if (v > hill(x, 1) - 2) s.px[v * W + x] = (v + ((x * 0.1) | 0)) % 6 === 0 && (x + v * 3) % 11 < 6 ? 14 : 13;
      if (y > 74) s.poly([c - 9, Math.min(88, y), c - 4, 74, c + 1, Math.min(88, y)], 3);
    }
    /* the shed we stand in: posts and a beam, and the river under the floor */
    s.rect(0, DECK, W, H - DECK, 13);
    s.rect(0, DECK - 1, W, 4, 4);
    s.rect(0, DECK + 2, W, 1, 3);
    for (let x = 6; x < W; x += 23) s.rect(x, DECK - 1, 1, 3, 3);
    for (const x of [3, W - 9]) {
      s.rect(x, TOP, 6, DECK - TOP, 3);
      s.rect(x + 1, TOP, 1, DECK - TOP, 4);
    }
    s.rect(0, TOP, W, 5, 3);
    s.rect(0, TOP + 1, W, 1, 4);
    this.valley.set(s.px);
  }
  // ---- the picture
  draw() {
    const s = this.scr;
    s.clip();
    this.still();
    s.px.set(this.valley);
    this.shake();
    s.clip(0, TOP, W, H - TOP);
    this.water();
    const y0 = CY - R + this.down * R * 2,
      x0 = CX + this.pos * 27,
      up = this.phase === 'saw' && this.i >= 0 && this.strokes[this.i]?.k === 'nail' ? -4 : 0,
      ys = Math.round((this.phase === 'saw' && this.i >= 0 ? y0 : this.phase === 'fall' ? CY + R + 1 : CY - R - 9) + up);
    /* a trestle to lie on */
    for (const d of [-1, 1])
      (s.line(CX + d * 30, CY + R - 12, CX + d * 52, DECK, 3),
        s.line(CX + d * 31, CY + R - 12, CX + d * 53, DECK, 4),
        s.line(CX + d * 52, CY + R - 18, CX + d * 34, DECK, 3));
    this.wood(ys);
    this.person(0, x0 - 92, ys);
    this.person(1, x0 + 92, ys);
    this.blade(x0, ys);
    this.cue(ys);
    for (const q of this.chips) s.dot(q.x, q.y, q.c);
    this.drawBits();
    this.drawPops();
    for (const d of this.drift) if (d.k === 9) s.mid(OWL[0], d.x, CY - R - 14 - (d.x - CX) * 0.4 + Math.sin(d.x * 0.2) * 3);
    s.clip();
    this.still();
    this.top();
    this.words();
  }
  /** the end of the log. What is above the saw is done, what is under it is what is coming */
  private wood(ys: number) {
    const s = this.scr;
    let x = CX,
      y = CY;
    if (this.phase === 'roll') x += Math.round((1 - clamp(this.pt / 40)) ** 2 * 190);
    if (this.phase === 'let') x -= Math.round((this.pt / 54) ** 2 * 230);
    if (this.phase === 'fall' && !this.last) y += Math.round((this.pt / 34) ** 2 * 70);
    if (this.last) return this.beam(x, y, ys);
    if (y > CY + 60) return;
    const h = this.log.half;
    s.disc(x, y, R + 4, 3);
    s.disc(x, y, R + 2, 4);
    for (let i = 0; i < h.length; i++) {
      const a = this.radii[i],
        nail = h[i].k === 'nail',
        knot = h[i].k === 'knot';
      s.disc(x, y, a, knot ? 4 : i & 1 ? 6 : 5);
      if (knot) s.disc(x, y, a - 1, 3);
      if (nail) s.disc(x, y, a - 1, 15);
    }
    /* lines between the rings, a crack or two, and on the way down a mark for every beat */
    for (let i = 1; i < h.length; i++) s.ring(x, y, this.radii[i], 3);
    s.line(x + 3, y - 4, x + 26, y - 31, 4);
    s.line(x - 6, y + 2, x - 38, y + 16, 4);
    const now = this.i;
    for (let i = 0; i <= h.length * 2; i++) {
      const r = i <= h.length ? -(this.radii[i] ?? 0) : (this.radii[h.length * 2 - i] ?? 0),
        q = this.strokes[i],
        c = i <= now ? 4 : q?.k === 'nail' ? 8 : 7;
      if (i === h.length * 2) break;
      s.rect(x - 4, Math.round(y + r), 9, 1, c);
      if (i === now + 1 && this.phase === 'saw') {
        /* whose turn it is */
        const side = i === 0 ? -1 : q?.k === 'nail' ? 0 : this.strokes[now]?.k === 'nail' ? 9 : this.hand ? -1 : 1;
        if (side === -1 || side === 9) s.poly([x - 7, y + r - 3, x - 12, y + r + 0.5, x - 7, y + r + 4], 7);
        if (side === 1 || side === 9) s.poly([x + 8, y + r - 3, x + 13, y + r + 0.5, x + 8, y + r + 4], 7);
        if (q?.k === 'nail') s.text('*', x - 14, Math.round(y + r) - 3, 8);
      }
    }
    if (this.phase === 'saw' && this.i >= 0)
      for (let v = CY - R - 4; v < ys; v++)
        for (let u = -R - 4; u <= R + 4; u++) if ((u + v) & 1 && u * u + (v - CY) ** 2 < (R + 4) ** 2) s.dot(x + u, v, 2);
    if (this.log.who === 'owl') {
      s.disc(x - 18, y + 14, 10, 1);
      s.mid(OWL[this.t % 170 < 8 || (this.i < 0 && this.phase === 'roll') ? 1 : 0], x - 18, y + 15);
    }
    if (this.log.who === 'heart') {
      s.mid(HEART, x + 1, y + 18);
      s.tiny('A+W', x + 1, y + 17, 3, { mid: true });
      s.tiny('1951', x + 1, y + 30, 3, { mid: true });
    }
  }
  /** iron on both ends and a hole where a rope went */
  private beam(x: number, y: number, ys: number) {
    const s = this.scr,
      w = 62;
    if (this.phase === 'fall' && this.pt > 30) y += Math.min(60, (this.pt - 30) * 1.2);
    s.rect(x - w, y - R, w * 2, R * 2, 3);
    s.rect(x - w + 3, y - R + 3, w * 2 - 6, R * 2 - 6, 4);
    for (let i = 0; i < 9; i++) s.line(x - w + 6 + i * 14, y - R + 4, x - w + 9 + i * 14 + (i % 3) * 3, y + R - 5, 3);
    for (let i = 0; i <= this.strokes.length; i++) {
      const v = y - R + (i / this.strokes.length) * R * 2,
        nail = this.strokes[i]?.k === 'nail';
      if (i < this.strokes.length) s.rect(x - w, Math.round(v), w * 2, 1, i <= this.i ? 2 : nail ? 8 : 6);
      if (i === this.i + 1 && this.phase === 'saw' && !nail) s.rect(x - 7, Math.round(v) - 1, 15, 3, 7);
    }
    s.disc(x - 30, y + 6, 9, 1);
    s.disc(x + 32, y - 14, 5, 15);
    s.disc(x + 32, y - 14, 2, 1);
    if (this.phase === 'saw' && this.i >= 0) for (let v = y - R; v < ys; v++) for (let u = -w; u < w; u++) if ((u + v) & 1) s.dot(x + u, v, 2);
  }
  private blade(x: number, y: number) {
    const s = this.scr,
      n = 24,
      w = 172,
      b = this.bend * 9 * Math.sin(this.t * 1.7);
    if (this.phase === 'snap') {
      const d = Math.min(40, this.pt * 1.2);
      for (const k of [-1, 1]) {
        s.poly([x + k * 6, y - 4 + d * 0.5, x + k * 84, y - 4 + d, x + k * 84, y + 3 + d, x + k * 8, y + 3 + d * 0.5], 15);
        s.rect(x + k * 86 - 2, y - 10 + d, 4, 14, 4);
      }
      return;
    }
    for (let i = -w / 2; i < w / 2; i++) {
      const v = Math.round(y + Math.sin((i / w + 0.5) * 3.1416) * b);
      s.rect(x + i, v - 9, 1, 8, 15);
      s.dot(x + i, v - 9, 7);
      s.dot(x + i, v - 2, 2);
    }
    /* the teeth, as many as there are left */
    for (let i = 0; i < n; i++) {
      const u = x - w / 2 + 3 + i * 7,
        gone = ((i * 5) % n) / 2 >= this.teeth,
        v = Math.round(y + Math.sin(((i * 7 + 3) / w) * 3.1416) * b);
      if (gone) continue;
      s.rect(u, v - 1, 5, 1, 15);
      s.rect(u + 1, v, 3, 1, 7);
      s.dot(u + 2, v + 1, 7);
    }
    for (const k of [-1, 1]) {
      s.rect(x + k * 88 - 2, y - 17, 4, 18, 4);
      s.rect(x + k * 88 - 2, y - 17, 1, 18, 5);
    }
    if (this.spark > 0)
      for (let i = 0; i < 7; i++) s.dot(CX + Math.sin(this.t * 9 + i * 2) * 22, y - Math.abs(Math.cos(this.t * 7 + i)) * 14, i & 1 ? 10 : 7);
  }
  /** she is the big one, on the left. The other one is ten. They have done this before */
  private person(k: number, hx: number, hy: number) {
    const s = this.scr,
      d = k ? 1 : -1,
      big = !k,
      foot = CX + d * (big ? 121 : 117),
      lean = (hx - (CX + d * 92)) * 0.5,
      h = big ? 60 : 46,
      sad = this.phase === 'snap' || this.phase === 'jam',
      /* the tree is twice as high as they are, so they hang beside it on a plank each, and the planks go down with the saw */
      base = Math.min(DECK - 2, Math.round(hy + h * 0.66)),
      hip = { x: foot + lean * 0.35, y: base - h * 0.42 },
      neck = { x: foot + lean * 1.05 - d * 5, y: base - h * 0.86 + (sad ? 4 : 0) },
      shirt = big ? 8 : 12,
      pants = big ? 2 : 3;
    for (const u of [-13, 13]) for (let v = TOP + 5; v < base; v++) if (v % 4 !== 3) s.dot(foot + u, v, 6);
    s.rect(foot - 16, base, 33, 3, 4);
    s.rect(foot - 16, base, 33, 1, 5);
    for (const f of [-7, 6]) {
      s.poly([hip.x - 4, hip.y, hip.x + 4, hip.y, foot + f + 3, base - 2, foot + f - 3, base - 2], pants);
      s.rect(foot + f - 3 - (d < 0 ? 0 : 3), base - 3, 8, 3, 1);
    }
    const w = big ? 7 : 6;
    s.poly([hip.x - w + 1, hip.y + 2, neck.x - w, neck.y + 4, neck.x + w, neck.y + 4, hip.x + w - 1, hip.y + 2], shirt);
    if (big) {
      /* a checked shirt, the kind that is sold by the yard */
      for (let i = 0; i < 4; i++)
        s.line(
          lerp(neck.x, hip.x, i / 4) - w + 1,
          lerp(neck.y + 6, hip.y, i / 4),
          lerp(neck.x, hip.x, i / 4) + w - 2,
          lerp(neck.y + 6, hip.y, i / 4),
          3,
        );
      for (const u of [-4, 0, 4]) s.line(neck.x + u, neck.y + 5, hip.x + u * 0.9, hip.y + 1, 3);
    } else for (const u of [-3, 3]) s.line(neck.x + u, neck.y + 5, hip.x + u, hip.y, 7);
    /* both hands on the handle */
    for (const v of [0, 5]) {
      s.line(neck.x - d * 2, neck.y + 7 + v, hx, hy - 12 + v, shirt);
      s.line(neck.x - d * 2, neck.y + 8 + v, hx, hy - 11 + v, shirt);
      s.rect(hx - 1, hy - 13 + v, 4, 3, 6);
    }
    const r = big ? 7 : 6,
      q = { x: neck.x - d * 1.5, y: neck.y - r + 3 };
    s.disc(q.x, q.y, r, 6);
    s.rect(q.x - d * 4, q.y - 1 + (sad ? 1 : 0), 1, 2, 1);
    s.rect(q.x - d * 1, q.y - 1 + (sad ? 1 : 0), 1, 2, 1);
    if (this.streak > 11 && !sad) s.rect(q.x - d * 3.5 - 1, q.y + 3, 4, 1, 8);
    if (big) {
      s.rect(q.x - r + 1, q.y - r - 3, r * 2 - 1, 4, 15);
      s.rect(q.x - r - 1, q.y - r, r * 2 + 3, 5, 15);
      s.rect(q.x - r - 1, q.y - r, r * 2 + 3, 1, 2);
      for (let u = -r; u <= r + 1; u += 3) s.rect(q.x + u, q.y - r + 1, 1, 4, 14);
      s.rect(q.x + d * 5 - 2, q.y - 2, 4, 9, 3);
    } else {
      s.rect(q.x - r, q.y - r - 1, r * 2 + 1, 5, 9);
      s.line(q.x + d * 5, q.y + 1, q.x + d * 9 + lean * 0.2, q.y + 13, 9);
      s.line(q.x + d * 6, q.y + 1, q.x + d * 10 + lean * 0.2, q.y + 13, 9);
      s.rect(q.x + d * 9 - 1 + lean * 0.2, q.y + 13, 3, 2, 8);
    }
  }
  /** for the first two logs, and whenever the saw is stuck */
  private cue(ys: number) {
    const s = this.scr,
      after = this.strokes[this.i + 1];
    if (this.phase !== 'saw' || this.i < 0 || !after || after.k === 'nail') return;
    const due = this.at[this.i + 1] - this.c;
    if (!(this.bind > 6 || (this.n < 2 && due < 7))) return;
    const side = 1 - this.hand;
    if (this.bind > 6 && this.t & 8) return;
    s.strip('PULL', CX + (side ? 1 : -1) * 119, Math.max(TOP + 10, ys - 40), 7, 1);
  }
  private water() {
    const s = this.scr,
      y = DECK + 3;
    for (let v = y + 3; v < H; v += 5) for (let x = (v * 7) % 13; x < W; x += 13) s.rect((x + (this.t >> 3)) % W, v, 5, 1, 14);
    /* they pile up behind a chain */
    const jam = this.phase === 'jam';
    if (!jam) for (let i = 0; i < 9; i++) s.dot(10, y + 2 + i * 2, 15);
    const n = this.pile;
    for (let i = 0; i < n; i++) {
      const x = 14 + i * 26 + (jam ? this.pt * 2 : 0) + Math.sin(this.t * 0.03 + i) * 1.5,
        v = y + 6 + ((i * 5) % 7);
      s.rect(x + 3, v, 19, 6, 4);
      s.rect(x + 3, v, 19, 1, 5);
      s.put(LOGEND, x + 18, v);
    }
    const k = this.river / this.every;
    if (!jam && !this.last && k > 0.4) {
      const x = lerp(W + 10, 14 + n * 26, (k - 0.4) / 0.6);
      s.rect(x + 3, y + 9, 19, 6, 4);
      s.rect(x + 3, y + 9, 19, 1, 5);
      s.put(LOGEND, x + 18, y + 9);
    }
    for (let i = 0; i < 6; i++) s.rect(14 + i * 26, H - 3, 20, 1, i < n ? (n > 4 && this.t & 8 ? 8 : 10) : 1);
  }
  private top() {
    const s = this.scr;
    s.rect(0, 0, W, TOP, 0);
    s.text(String(this.score).padStart(6, '0'), 4, 3, 7);
    s.text(String(Math.max(this.hi, this.score)).padStart(6, '0'), W - 4, 3, 5, { end: true });
    s.tiny('BEST', 172, 5, 4);
    for (let i = 0; i < Math.min(5, this.lives - (this.phase === 'snap' || this.phase === 'jam' ? 0 : 1)); i++) s.put(SAW, 60 + i * 12, 6);
    const m = Math.min(8, 1 + Math.floor(this.streak / 6));
    if (m > 1) s.text('*' + m, 126, 3, 10);
  }
  private words() {
    const s = this.scr;
    if (this.phase === 'roll' && this.pt > 14) s.strip(this.log.name, CX, 30, this.last ? 7 : 6, 1);
    if (this.phase === 'saw' && this.i < 0) {
      s.strip(
        this.last ? 'THAT IS NOT A TREE' : this.log.who ? 'BOTH HANDS: ROLL IT ON' : this.n ? this.log.name : 'LEFT, THEN RIGHT',
        CX,
        30,
        this.log.who ? 7 : 6,
        1,
      );
    }
    if (this.say.t > 0 && (this.say.t > 14 || this.say.t & 2) && this.phase !== 'roll') s.strip(this.say.s, CX, 30, this.say.c, 1);
    if (this.phase === 'snap' && this.pt > 20) s.strip('NOT A TOOTH LEFT', CX, 48, 7, 1);
    if (this.phase === 'jam' && this.pt > 10) s.strip('THE BOOM BROKE', CX, 48, 7, 1);
    if (this.phase === 'fall' && this.last) SAWMILL.page.forEach((t, i) => this.pt > 90 + i * 70 && s.strip(t, CX, 74 + i * 14, i ? 10 : 7, 1));
  }
  // ---- somebody else at the saw
  private goal = -1;
  private err = 0;
  /** this time it will do the wrong thing */
  private slip = false;
  private hold = pad();
  think(k: number): Pad {
    const out = (side: number) => pad(side ? 1 : -1, 0);
    if (this.phase !== 'saw') return ((this.goal = -1), (this.hold = pad()));
    if (this.i < 0) {
      if (this.pt < 16 - 10 * k) return pad();
      if (this.log.who && k > 0.3) return pad(0, 0, true, true);
      return (this.hold = out(0));
    }
    const s = this.strokes[this.i],
      after = this.strokes[this.i + 1],
      end = this.at[this.i + 1];
    if (this.goal !== this.i) {
      this.goal = this.i;
      /* nobody is exact, some are less so. Late more often than early */
      this.err = ((this.r() + this.r() + this.r()) / 3 - 0.42) * 2 * (22 - 17 * k) + (this.r() < 0.07 * (1 - k) ? -18 : 0);
      this.slip = this.r() < 0.45 * (1 - k) ** 1.6;
    }
    const holds = s.k === 'knot' && !(this.slip && this.c > end - 40) && this.c < end - 2;
    /* it pulled too early and the saw did not listen: let go and pull again */
    if (this.bind > 20 && this.t % 16 < 4) return (this.hold = pad());
    if (this.c >= end + this.err * this.tempo || this.bind > 14 - 8 * k) {
      if (after?.k === 'nail') return (this.hold = this.slip ? out(1 - this.hand) : pad());
      if (after) return this.hand === 0 || s.k === 'nail' ? (this.hold = out(s.k === 'nail' ? 1 - this.hand : 1)) : (this.hold = out(0));
    }
    if (s.k === 'nail') return (this.hold = pad());
    return holds || this.c - this.at[this.i] < 5 ? this.hold : pad();
  }
}
export const SAWMILL: Cart = {
  id: 'sawmill',
  name: 'Saw Mill',
  W,
  H,
  ink: INK,
  ui: [1, 7, 10, 5],
  sky: [1, 2, 3, 3],
  best: 'ALL TEN FINGERS',
  make: (seed, short) => new SawMill(seed, short),
  stick: 'Left hand, right hand',
  button: 'Left hand',
  button2: 'Right hand',
  card: [
    'Pull left, pull right. Never push a saw.',
    'Thick rings are long, thin ones are short.',
    'Hold on for a knot. Hands off for a nail.',
    'Both hands at once roll a log on.',
    'The river does not wait.',
  ],
  page: ['HER FATHER CUT THE TREES.', 'NOBODY TOLD HIM WHAT FOR.'],
  title: (s, t) => {
    s.cls(9);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++)
        s.px[y * W + x] = y / 60 + BAYER[(y & 3) * 4 + (x & 3)] / 16 > 2.6 ? 10 : y / 60 + BAYER[(y & 3) * 4 + (x & 3)] / 16 > 1.2 ? 9 : 8;
    for (let i = 0; i < 26; i++) {
      const x = i * 12 - 4 + ((i * 7) % 5),
        h = 42 + ((i * 31) % 30);
      for (let j = 0; j < h; j++) s.rect(x - (j / h) * 9, 224 - h + j, (j / h) * 18 + 1, 1, 1);
    }
    /* a round of wood with the name burnt into it, and the saw going through between the words */
    const cx = 144,
      cy = 104,
      k = clamp(t / 90);
    s.disc(cx, cy, 90 * k, 3);
    s.disc(cx, cy, 87 * k, 4);
    for (let i = 0; i < 9; i++) s.disc(cx, cy, (84 - i * 9.4) * k, i & 1 ? 6 : 5);
    if (k < 1) return;
    s.text('SAW', cx, 60, 3, { mid: true, k: 4 });
    s.text('MILL', cx, 116, 3, { mid: true, k: 4 });
    const x = cx + Math.sin(t * 0.09) * 22,
      y = 103;
    s.rect(x - 118, y - 8, 236, 9, 15);
    s.rect(x - 118, y - 8, 236, 1, 7);
    for (let i = 0; i < 33; i++) (s.rect(x - 116 + i * 7, y + 1, 5, 1, 15), s.rect(x - 115 + i * 7, y + 2, 3, 1, 7));
    for (const d of [-1, 1]) s.rect(x + d * 120 - 2, y - 18, 5, 21, 3);
    for (let i = 0; i < 10; i++) {
      const q = (t * 1.3 + i * 17) % 60;
      s.dot(cx + (i & 1 ? 1 : -1) * (88 + q * 0.3 + (i % 3) * 3), y + q * q * 0.03, 6);
    }
  },
  how: (s, t) => {
    s.cls(1);
    const c = (t % 200) / 200,
      cx = 74,
      cy = 78;
    s.disc(cx, cy, 46, 4);
    for (const [r, k] of [
      [44, 5],
      [33, 6],
      [28, 5],
      [23, 6],
      [12, 5],
    ])
      s.disc(cx, cy, r, k);
    const x = cx + Math.cos(c * 12.566) * 16,
      y = cy - 44 + c * 88;
    s.rect(x - 58, y - 7, 116, 7, 15);
    for (let i = 0; i < 16; i++) s.rect(x - 57 + i * 7, y, 4, 1, 7);
    for (const d of [-1, 1]) s.rect(x + d * 60 - 2, y - 14, 4, 16, 4);
    s.text('LEFT, RIGHT,', 158, 34, 7);
    s.text('LEFT, RIGHT.', 158, 46, 7);
    s.text('THICK IS LONG', 158, 68, 10);
    s.text('THIN IS SHORT', 158, 80, 10);
    s.text('PULL WHEN THE', 158, 102, 7);
    s.text('SAW GETS THERE', 158, 114, 7);
    s.disc(40, 151, 9, 3);
    s.text('A KNOT: HOLD ON', 60, 148, 6);
    s.disc(40, 172, 9, 15);
    s.text('A NAIL: HANDS OFF', 60, 169, 6);
    s.mid(OWL[t % 150 < 10 ? 1 : 0], 40, 192);
    s.text('SOMEBODY: BOTH HANDS', 60, 189, 12);
  },
};
