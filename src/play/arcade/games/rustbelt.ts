// RUST BELT. An ore train, from the mine down to the lake. Cars that have got loose roll after you: let them catch up softly and they are yours,
// and yours is a longer train, and a longer train does not stop. The chart at the top tells you what is coming. If it is not on the chart, it is not a signal.
import { clamp, Game, lerp, pad, type Cart, type Pad } from '../game';
import { BAYER, NONE, spr, sprs, type Screen, type Spr } from '../screen';
const W = 288,
  H = 224,
  TOP = 14,
  /** the chart */
  CH = 24,
  GROUND = 168,
  LOW = 200,
  CAR = 25,
  ENGINE = 38,
  /** where on the picture the front of the engine is */
  NOSE = 172;
const INK = [
  '#000',
  '#1c1018',
  '#3b1f24',
  '#6e3326',
  '#a5502c',
  '#d9803a',
  '#f2b659',
  '#fff0cc',
  '#d8342c',
  '#58a05c',
  '#263248',
  '#4a6a86',
  '#9db8c0',
  '#7a7078',
  '#e8d05c',
  '#f0948a',
];
const LOCO = spr(`
.....................7..77............
....66666666.........dddddd...........
...6666666666aaaaaaaaaaaaaaaaaaa......
...6cc6ccc66aaaaaaaaaaaaaaaaaaaaa.....
...6cc6ccc666666666666666666666666....
...6cc6ccc66aa1a1a1a1a1a1aaaaaaaa666..
...6cc6ccc66aa1a1a1a1a1a1aaaaaaaa66777
...66666666aaa1a1a1a1a1a1aaaaaaaaaa777
...66866666aaa1a1a1a1a1a1aaaaaaaaaaaa.
...66666666aaaaaaaaaaaaaaaaaaaaaaaaaa.
dddddddddddddddddddddddddddddddddddddd
.6666666666666666666666666666666666666
..1111d1111d1111d......d1111d1111d1111
..1dd1.1dd1.1dd1........1dd1.1dd1.1dd1
...11...11...11..........11...11...11.`),
  ORE = spr(`
......5....55....5.......
...5545545555455455455...
.54555455545554555455455.
d44444444444444444444444d
.d4344344344344344344344.
.d434434434434434434434d.
..d4344344344344344344d..
..d3333333333333333333d..
...dddddddddddddddddddd..
ddddddddddddddddddddddddd
...1d1d1........1d1d1....
...1dd1.........1dd1.....
....11...........11......`),
  EMPTY = spr(`
.........................
.........................
.........................
d.......................d
.d4344344344344344344344.
.d434434434434434434434d.
..d4344344344344344344d..
..d3333333333333333333d..
...dddddddddddddddddddd..
ddddddddddddddddddddddddd
...1d1d1........1d1d1....
...1dd1.........1dd1.....
....11...........11......`),
  HOUSE = spr(`
.................dd......
....8888888888888dd......
...888888888888888888....
..88888888888888888888...
.8888888888888888888888..
...77777777777777777777..
...7eee777333777eee7777..
...7eee777333777eee7777..
...7eee777333777eee7777..
...77777773d3777777777...
...77777773337777777777..
dddddddddddddddddddddddd1
.33333333333333333333333.
...1d1d1........1d1d1....
...1dd1.........1dd1.....
....11...........11......`),
  DEER = sprs(`
...........4.4|...........4.4
...........444|...........444
..........4444|..........4444
.4444444444.4.|.4444444444.4.
7444444444....|7444444444....
.44444444.....|.44444444.....
.4.4...4.4....|..4.4..4..4...
.4.4...4.4....|.4...4.4....4.
.4.4...4.4....|..............`),
  MOOSE = spr(`
.................6.6.6..
.................666666.
..................6666..
.......3333.......33....
.....33333333....33333..
...333333333333333333333
..3333333333333333333333
..33333333333333333.333.
..3333333333333333...3..
..333333333333333.......
..33.333333333.33.......
..33..33....33.33.......
..33..33....33.33.......
..22..22....22.22.......
..22..22....22.22.......`),
  SLIP = spr(`
fffffff
f22222f
fffffff
f222fff
fffffff`);
type Kind = 'red' | 'deer' | 'moose' | 'bridge' | 'false';
interface Thing {
  k: Kind;
  x: number;
  /** how long, for a bridge */
  w: number;
  t: number;
  /** a signal: ticks of red and of green. An animal: gone */
  red: number;
  green: number;
  done: boolean;
}
interface Loose {
  x: number;
  v: number;
  t: number;
}
export class RustBelt extends Game {
  /** shifts gone by, and how many of them ended at the boat */
  n = 0;
  runs = 0;
  /** how many of them stopped where they should */
  marks = 0;
  phase: 'run' | 'dock' | 'crash' | 'last' = 'run';
  pt = 0;
  /** the front of the engine, along the line */
  x = 0;
  v = 0;
  a = 0;
  cars = 3;
  /** who is sitting in which car */
  guests: number[] = [];
  gaps: number[] = [];
  air = 1;
  horn = 0;
  len = 5000;
  hills: { x: number; w: number; h: number }[] = [];
  things: Thing[] = [];
  loose: Loose | null = null;
  due = 200;
  clock = 0;
  why = '';
  /** cars on their way down */
  falls: { x: number; y: number; vy: number; vx: number; s: Spr }[] = [];
  puffs: { x: number; y: number; t: number }[] = [];
  lamps = 12;
  jerk = 0;
  /** what has been explained already */
  told = new Set<string>();
  hint = '';
  hintT = 0;
  tipped = 0;
  shown = 0;
  constructor(seed = 1, short = false) {
    super(W, H, INK, seed, short);
    this.line();
  }
  // ---- the next shift
  private line(last = false) {
    const r = this.r,
      n = this.n;
    this.phase = last ? 'last' : 'run';
    this.pt = 0;
    this.v = this.a = 0;
    this.air = 1;
    this.horn = 0;
    this.loose = null;
    this.due = n === 0 ? 90 : 170;
    this.falls = [];
    this.puffs = [];
    this.guests = [];
    this.tipped = 0;
    /* four shifts, each a little longer, and then the short ones: less line, less time, and more on it */
    this.len = last ? 2200 : n > 3 ? 2050 : 2450 + n * 100;
    this.cars = last ? 6 : Math.min(10, 3 + n * 2);
    this.gaps = Array(30).fill(0);
    this.x = this.cars * CAR + ENGINE + 30;
    this.clock = Math.round((last ? 80 : n > 3 ? Math.max(16, 29 - (n - 4) * 2.5) : 34 + n * 1.5) * 60);
    this.hills = [];
    this.things = [];
    this.lamps = 12;
    this.jerk = 0;
    if (last) {
      /* up, all the way */
      this.hills = [{ x: 2300, w: 1950, h: 150 }];
      this.fx('quiet');
      this.ev('last');
      return;
    }
    const m = n > 3 ? 2 : 2 + (n >> 1);
    for (let i = 0; i < m; i++)
      this.hills.push({ x: 820 + (i * (this.len - 1250)) / m + r.i(-50, 90), w: r.i(230, 320), h: r.i(18, 26 + Math.min(18, n * 4)) });
    /* what stands in the way, one new thing a shift */
    const kinds: Kind[] = [
        ['deer', 'red'],
        ['red', 'bridge', 'deer'],
        ['deer', 'red', 'false', 'red'],
        ['bridge', 'moose', 'red', 'deer'],
        ['red', 'false', 'deer', 'red'],
        ['moose', 'red', 'false', 'red'],
      ][Math.min(5, n)] as Kind[],
      more = n > 5 ? [r.pick(['deer', 'moose', 'false'] as Kind[])] : [],
      all = [...(n > 0 ? r.shuffle(kinds) : kinds), ...more],
      gap = (this.len - 1080) / all.length;
    all.forEach((k, i) => {
      const x = (n ? 640 : 760) + i * gap + r.r(0, gap * 0.25);
      this.things.push({
        k,
        x,
        w: k === 'bridge' ? 190 : 0,
        t: r.i(0, 200),
        red: k === 'red' ? 310 + r.i(0, 70) + n * 8 : 0,
        green: Math.max(110, 220 - n * 14),
        done: false,
      });
    });
    /* bridges are level, and so is the ground where somebody has to stop */
    for (const t of this.things) if (t.k === 'bridge') for (const h of this.hills) if (Math.abs(h.x - t.x - 95) < h.w + 100) h.h = Math.min(h.h, 7);
    this.fx('whistle');
  }
  /** how high the track is */
  private up(x: number) {
    let y = 0;
    for (const h of this.hills) {
      const k = Math.abs(x - h.x) / h.w;
      if (k < 1) y += h.h * (0.5 + 0.5 * Math.cos(k * Math.PI));
    }
    return y;
  }
  private slope(x: number) {
    return (this.up(x + 6) - this.up(x - 6)) / 12;
  }
  get tail() {
    return this.x - ENGINE - this.cars * CAR;
  }
  /** what it weighs, counted in engines */
  get mass() {
    return 2 + this.cars * (this.phase === 'last' ? 0.7 : 0.55);
  }
  /** how far it would still go with the brakes on */
  get stopping() {
    let v = this.v,
      x = this.x,
      n = 0;
    while (v > 0.02 && n++ < 900) {
      v -= Math.max(0.0012, BRAKE / this.mass + G * this.pull(x) + DRAG * v);
      x += v;
    }
    return x - this.x;
  }
  /** the hill under the whole train, not only under the engine */
  private pull(x: number) {
    const m = this.cars;
    let s = this.slope(x - ENGINE / 2) * 2;
    for (let i = 0; i < m; i++) s += this.slope(x - ENGINE - (i + 0.5) * CAR) * 0.55;
    return s / this.mass;
  }
  private red(t: Thing) {
    return t.t % (t.red + t.green) < t.red;
  }
  protected play(p: Pad) {
    this.pt++;
    /* the tune hangs on the back of the train */
    this.pace = 0.62 + Math.abs(this.v) * 0.24;
    this.music = this.phase === 'last' ? 0 : 1;
    this.puffs = this.puffs.filter((q) => (q.t++, (q.y -= 0.35), q.t < 50));
    for (const f of this.falls) ((f.vy += 0.12), (f.y += f.vy), (f.x += f.vx));
    this.falls = this.falls.filter((f) => f.y < LOW + 30);
    if (this.phase === 'crash') return this.wreck();
    if (this.phase === 'dock') return this.unload();
    const go = p.x > 0.4 ? 1 : 0,
      stop = p.x < -0.4 && this.air > 0.02 ? 1 : 0,
      blow = p.a && this.air > 0.05;
    // the driver
    if (stop) this.air = Math.max(0, this.air - 0.0032);
    if (blow) {
      if (!this.horn) this.fx('horn');
      this.horn = Math.min(60, this.horn + 1);
      this.air = Math.max(0, this.air - 0.0042);
    } else this.horn = Math.max(0, this.horn - 6);
    if (!stop && !blow) this.air = Math.min(1, this.air + 0.0034);
    if (p.x < -0.4 && !stop && this.t % 20 === 0) (this.fx('no'), this.ev('air'));
    const old = this.a,
      gentle = this.phase === 'last' ? 0.55 : 1;
    this.a =
      ((go * PULL - (this.v > 0 ? stop * BRAKE : 0)) / this.mass) * gentle - G * this.pull(this.x) - DRAG * this.v - (this.v > 0.01 ? 0.0006 : 0);
    if (stop && this.v < 0.05 && this.a < 0.002) this.a = -this.v;
    this.v += this.a;
    /* back down the hill, if it is steep enough and nobody holds it */
    if (this.v < 0 && (stop || this.x < this.cars * CAR + ENGINE + 32)) this.v = 0;
    this.v = clamp(this.v, -1.2, 3.6);
    this.x += this.v;
    this.slack();
    if (this.t % Math.max(5, Math.round(22 - Math.abs(this.v) * 6)) === 0 && Math.abs(this.v) > 0.1)
      this.fx('wheel', 0.8 + Math.abs(this.v) * 0.12, 0.25);
    if (stop && this.v > 0.4 && this.t % 6 === 0) this.fx('squeal', 1, 0.25 + this.v * 0.1);
    if (go && this.t % 13 === 0) this.puffs.push({ x: this.x - 16, y: this.rail(this.x - 16) - 17, t: 0 });
    this.voice(0, 34 + Math.abs(this.v) * 13 + go * 8, 0.3 + go * 0.25);
    this.clock--;
    if (this.phase === 'last') return this.homes(old);
    if (this.clock === 600) this.fx('late');
    if (this.clock <= 0) return this.lose('THE BOAT DID NOT WAIT');
    this.way();
    if (this.phase !== 'run') return;
    this.behind();
    this.end_();
  }
  /** the couplings pull straight one after the other, and you can hear how long you are */
  private slack() {
    const want = this.a > 0.002 ? 2 : this.a < -0.004 ? 0 : -1;
    if (want < 0) return;
    for (let i = 0; i < this.cars; i++)
      if (this.gaps[i] !== want) {
        if (this.t % 3 === 0) {
          this.gaps[i] = want;
          if (i < 14) this.fx('clank', 1.2 - i * 0.03, 0.3 - i * 0.015);
        }
        return;
      }
  }
  private tell(id: string, text: string) {
    if (this.told.has(id) || this.n > 3) return;
    this.told.add(id);
    this.hint = text;
    this.hintT = 150;
  }
  /** whatever is on the line */
  private way() {
    if (this.hintT > 0) this.hintT--;
    for (const t of this.things) {
      t.t++;
      if (t.done) continue;
      const d = t.x - this.x;
      if (t.k === 'red') {
        if (d < 0) {
          t.done = true;
          if (this.red(t)) return this.lose('THAT WAS RED');
          this.add(100 + this.cars * 10, this.x - this.cam, 90, 9);
          this.fx('ding');
          this.ev('green');
        } else if (d < 330 && this.red(t)) {
          /* on the first shifts somebody shouts */
          if (this.n < 2 && this.v > 0.5 && this.stopping > d - 100) ((this.hint = 'RED AHEAD: BRAKE'), (this.hintT = Math.max(this.hintT, 40)));
          if (t.t % 40 === 0) this.fx('bell', 1, 0.4);
        }
      } else if (t.k === 'false') {
        /* nobody ever put it there. It only wants you to stop */
        if (d < 0) {
          t.done = true;
          this.add(300, this.x - this.cam, 90, 6);
          this.pop('NOT ON THE CHART', this.x - this.cam - 20, 78, 7, 70);
          this.fx('ding', 0.7);
          this.ev('false');
        } else if (d < 90 && this.v < 0.25) {
          t.red++;
          if (t.red > 400) {
            t.done = true;
            const k = Math.min(this.cars, 2);
            for (let i = 0; i < k; i++) this.drop(-0.6, -2.4);
            this.stop = 10;
            this.jolt = 3;
            this.fx('gulp');
            this.pop(['THERE WAS NOTHING TO TAKE', 'IT TOOK ONE', 'IT TOOK TWO'][k], this.x - this.cam - 60, 84, 8, 80);
            this.ev('taken', k);
          }
        }
      } else if (t.k === 'deer' || t.k === 'moose') {
        if (d < 170) t.k === 'deer' ? this.tell('deer', 'HORN!') : this.tell('moose', 'HE DOES NOT CARE');
        if (t.k === 'deer' && d < 190 && this.horn > 6) {
          t.done = true;
          t.t = 0;
          this.add(150, t.x - this.cam, 110, 6);
          this.fx('hop');
          this.ev('deer');
        } else if (t.k === 'moose' && d < 220) {
          t.red++;
          /* he has seen trains before. He goes when he feels like it */
          if (t.red > 170 + (Math.round(t.x) % 5) * 32)
            ((t.done = true), (t.t = 0), this.add(400, t.x - this.cam, 104, 6), this.fx('hop', 0.5), this.ev('moose'));
        }
        if (!t.done && d < 4) {
          if (t.k === 'moose' && this.v > 0.35) return this.lose('THE MOOSE WON');
          if (t.k === 'moose') this.v = 0;
          else {
            /* up over the engine and into the first car */
            t.done = true;
            t.t = -9999;
            this.guests.push(this.r.i(0, Math.max(0, this.cars - 1)));
            this.v *= 0.7;
            this.jolt = 2;
            this.fx('boing');
            this.pop('A PASSENGER', this.x - this.cam, 88, 15, 70);
            this.ev('passenger');
          }
        }
      } else if (t.k === 'bridge') {
        const on = this.x > t.x && this.tail < t.x + t.w;
        if (d < 260) this.tell('bridge', 'NOT OVER 14 ON THE BRIDGE');
        if (on && this.v > SLOW) {
          t.red++;
          if (t.red % 26 === 0 && this.cars) {
            this.drop(0.4, -0.6);
            this.jolt = 3;
            this.fx('splash');
            this.ev('bridge');
          } else if (t.red % 8 === 0) this.fx('creak', 1.4, 0.7);
        }
        if (this.tail > t.x + t.w) {
          t.done = true;
          this.add(200 + this.cars * 10, this.x - this.cam, 90, 9);
        }
      }
    }
  }
  private drop(vx: number, vy: number) {
    if (this.cars < 1) return;
    this.cars--;
    const x = this.tail + CAR * 0.5;
    this.falls.push({ x, y: this.rail(x) - 12, vx, vy, s: ORE });
  }
  /** what comes rolling after you */
  private behind() {
    if (!this.loose) {
      if (--this.due <= 0 && this.x < this.len - 620 && this.cars < 22) {
        this.loose = { x: this.tail - 210, v: Math.max(0.9, this.v + 0.55), t: 0 };
        this.fx('rumble');
        this.ev('loose');
        this.tell('loose', 'LET IT TOUCH YOU SOFTLY');
      }
      return;
    }
    const l = this.loose;
    l.t++;
    l.v += (Math.max(0.7, this.v + 0.42 + Math.min(0.3, this.n * 0.025)) - l.v) * 0.006;
    l.x += l.v;
    const gap = this.tail - l.x - CAR,
      rel = l.v - this.v;
    if (gap <= 0) {
      this.loose = null;
      this.due = Math.max(120, 300 - this.n * 15) + this.r.i(0, 160);
      if (rel < 0.62) {
        this.cars++;
        const s = rel < 0.25 ? 2 : 1;
        this.add(100 * s * (this.n + 1), 60, 100, 15);
        this.pop(s > 1 ? 'A KISS' : 'GOT IT', 60, 88, s > 1 ? 15 : 7, 60);
        this.fx('couple', 1, s > 1 ? 0.7 : 1);
        this.ev('kiss', this.cars);
        this.v += rel * 0.12;
      } else {
        this.jolt = 4;
        this.stop = 6;
        this.drop(-1, -2);
        this.falls.push({ x: l.x + 10, y: this.rail(l.x) - 12, vx: -0.4, vy: -1.6, s: ORE });
        this.pop('TOO HARD', 60, 88, 8, 60);
        this.fx('smash');
        this.ev('hard');
      }
    } else if (gap > 380 || l.t > 900) {
      this.loose = null;
      this.due = 300;
      this.ev('away');
    }
  }
  /** the dock, and after the dock the lake */
  private end_() {
    const d = this.len - this.x;
    if (d < -34) return this.lose('THERE IS NO MORE TRACK');
    if (Math.abs(this.v) < 0.05 && d < 30) {
      this.phase = 'dock';
      this.pt = 0;
      this.v = 0;
      const good = Math.abs(d) < 9;
      if (good) (this.marks++, this.add(500 * (this.n + 1)), this.fx('all'));
      else this.fx('clear');
      this.why = good ? 'ON THE MARK' : d < 0 ? 'JUST ABOUT' : 'NEAR ENOUGH';
      this.ev(good ? 'mark' : 'dock', this.cars);
    }
  }
  private unload() {
    if (this.pt > 40 && this.pt % 7 === 0 && this.tipped < this.cars) {
      this.tipped++;
      this.add(100 + 20 * Math.min(10, this.n));
      this.fx('ore', 1 + (this.tipped % 8) * 0.06);
    }
    if (this.pt > 100 + this.cars * 7) {
      this.add(Math.max(0, Math.ceil(this.clock / 60)) * 10);
      this.n++;
      /* whoever has gentle hands is asked for something that must not be shaken */
      if (++this.runs >= 5 && this.marks >= 4 && !this.saw) {
        this.saw = true;
        return this.line(true);
      }
      this.line();
    }
  }
  private lose(why: string) {
    this.phase = 'crash';
    this.pt = 0;
    this.why = this.end = why;
    this.lives--;
    this.stop = 14;
    this.jolt = 6;
    this.voice(0, 40, 0);
    this.fx(why === 'THE BOAT DID NOT WAIT' ? 'lost' : 'crash');
    this.ev(why === 'THE MOOSE WON' ? 'moosed' : why === 'THAT WAS RED' ? 'ranred' : why === 'THERE IS NO MORE TRACK' ? 'lake' : 'late');
  }
  private wreck() {
    if (this.why !== 'THE BOAT DID NOT WAIT') {
      this.v *= 0.965;
      if (this.why !== 'THE MOOSE WON') this.x += this.v;
      if (this.pt < 60 && this.pt % 8 === 0 && this.cars > 0) (this.drop(this.r.r(-0.8, 0.8), -2 - this.r()), this.fx('clank', 0.7));
    }
    if (this.pt > 130) {
      if (this.lives <= 0) return void (this.over = true);
      /* a wreck has to be done again. A boat that has gone has gone, and tomorrow there is another one */
      if (this.why === 'THE BOAT DID NOT WAIT') this.n++;
      this.line();
    }
  }
  // ---- the last one is not ore
  private homes(old: number) {
    const j = Math.abs(this.a - old) + Math.max(0, Math.abs(this.a) - 0.0075) * 0.6;
    this.jerk = this.jerk * 0.94 + j;
    if (this.jerk > 0.055 && this.lamps > 0) {
      this.jerk = 0;
      this.lamps--;
      this.fx('off');
      this.ev('out');
    }
    if (this.shown) {
      this.shown++;
      this.v *= 0.97;
      if (this.shown > 420) this.line();
      return;
    }
    if (this.x > this.len - 160 || this.clock <= 0) {
      this.shown = 1;
      this.add(500 * this.lamps + 1000);
      this.fx('window');
    }
  }
  private get cam() {
    return Math.max(0, Math.round(this.x - NOSE));
  }
  private rail(x: number) {
    return GROUND - this.up(x) + this.lift;
  }
  /** at night the hill is higher than the picture */
  private get lift() {
    return this.phase === 'last' ? this.up(this.x) * 0.86 : 0;
  }
  protected drawPops() {
    for (const q of this.pops) {
      const w = q.s.length * 4 + 5;
      if (q.t > 12 || q.t & 2) this.scr.strip(q.s, clamp(q.x, w, W - w), q.y, q.c, 1);
    }
  }
  // ---- the picture
  draw() {
    const s = this.scr,
      c = this.cam;
    s.clip();
    this.still();
    this.sky(c);
    this.shake();
    s.clip(0, TOP + CH, W, LOW - TOP - CH);
    s.ox -= c;
    this.land(c);
    for (const t of this.things) if (t.k !== 'bridge' && t.x > c - 60 && t.x < c + W + 60) this.thing(t);
    if (this.phase === 'last') this.town();
    else if (this.x > this.len - W) this.dock();
    for (const f of this.falls) s.mid(f.s, f.x, f.y);
    this.train();
    for (const q of this.puffs) s.disc(q.x - q.t * 0.4, q.y, 2 + q.t * 0.07, q.t > 34 ? 2 : 13);
    s.ox += c;
    this.drawBits();
    this.drawPops();
    this.still();
    s.clip();
    this.chart();
    this.desk();
    this.words();
  }
  private sky(c: number) {
    const s = this.scr,
      night = this.phase === 'last',
      t = night ? [1, 1, 10, 10] : [2, 3, 4, 5, 6];
    for (let y = TOP + CH; y < LOW; y++)
      for (let x = 0; x < W; x++) {
        const k = ((y - TOP - CH) / 120) * (t.length - 1) + BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.5;
        s.px[y * W + x] = t[clamp(Math.round(k), 0, t.length - 1)];
      }
    if (night) for (let i = 0; i < 60; i++) s.dot((i * 71) % W, TOP + CH + ((i * 43) % 100), i % 4 ? 11 : 7);
    else s.disc(230 - c * 0.006, 104, 17, 7);
    /* far away: spoil heaps and headframes, and the works. One chimney less smokes every shift */
    const f = c * 0.18,
      down = this.lift * 0.4;
    for (let x = 0; x < W; x++)
      s.rect(x, down + 130 - Math.abs(Math.sin((x + f) * 0.011)) * 22 - Math.sin((x + f) * 0.031) * 5, 1, 100, night ? 1 : 3);
    for (let i = 0; i < 16; i++) {
      const x = i * 150 - f + 40;
      if (x < -60 || x > W + 60) continue;
      const y = 124 + down;
      if (i % 2) {
        s.line(x, y, x + 9, y - 34, 2);
        s.line(x + 18, y, x + 9, y - 34, 2);
        s.line(x + 2, y - 8, x + 16, y - 8, 2);
        s.line(x + 5, y - 20, x + 13, y - 20, 2);
        s.ring(x + 9, y - 35, 5, 2);
        s.line(x + 9, y - 35, x + 34, y, 2);
      } else {
        s.rect(x - 6, y - 14, 58, 22, 2);
        for (let k = 0; k < 4; k++) {
          s.rect(x + k * 13, y - 42, 5, 40, 2);
          s.poly([x + 36 + k * 4, y - 14, x + 36 + k * 4, y - 18, x + 42 + k * 4, y - 14], 2);
          if (!night && i * 2 + k >= this.n * 3)
            for (let q = 0; q < 6; q++)
              s.disc(x + k * 13 + 3 - q * 4 - ((this.t * 0.12 + k * 3) % 4), y - 46 - q * 4 - ((this.t * 0.12) % 4), 2 + q * 0.7, q < 3 ? 13 : 4);
          if (k < 3) s.rect(x + 2 + k * 14, y - 8, 4, 3, night || i * 2 + k < this.n * 3 ? 1 : 6);
        }
      }
    }
  }
  private land(c: number) {
    const s = this.scr,
      night = this.phase === 'last',
      bridges = this.things.filter((t) => t.k === 'bridge'),
      on = (x: number) => bridges.find((t) => x > t.x && x < t.x + t.w),
      lake = this.len + 26;
    for (let u = 0; u < W; u++) {
      const x = c + u,
        y = Math.round(this.rail(x));
      const b = on(x),
        water = !night && x > lake - 330;
      if (b || water) {
        /* water, and a lot of posts */
        s.rect(x, 184, 1, LOW - 184, 10);
        if ((x + (this.t >> 3)) % 13 < 5) s.dot(x, 188 + (x % 3) * 4, 11);
        if (x < lake) {
          if (x % 14 < 2) s.rect(x, y + 5, 1, LOW - y, 2);
          if (x % 14 === 7) for (let v = y + 6; v < LOW; v += 1) if ((v - y) % 14 < 1) s.rect(x - 7, v, 14, 1, 2);
          s.rect(x, y + 3, 1, 3, 3);
        }
      } else {
        s.rect(x, y + 3, 1, Math.max(0, LOW - y), night ? 1 : 2);
        if ((x * 7) % 11 < 4) s.dot(x, y + 7 + ((x * 13) % 19), night ? 10 : 3);
      }
      if (x < lake) {
        if (x % 7 < 3) s.rect(x, y + 1, 1, 2, night ? 2 : 4);
        s.dot(x, y, 12);
      }
    }
    /* poles, going by */
    for (let x = Math.floor(c / 120) * 120; x < c + W + 120; x += 120)
      if (!on(x) && x < lake - 340) {
        const y = this.rail(x) + 4;
        s.rect(x, y - 50, 2, 50, 1);
        s.rect(x - 6, y - 47, 14, 2, 1);
        for (let i = 0; i < 24; i++) {
          const k = i / 24,
            y2 = this.rail(x + 120) + 4;
          s.rect(x + k * 120, lerp(y, y2, k) - 47 + Math.sin(k * 3.14) * 8, 3, 1, 1);
        }
      }
    for (const b of bridges)
      if (b.x < c + W + 80 && b.x + b.w > c - 80) {
        const y = this.rail(b.x - 24);
        s.rect(b.x - 25, y - 26, 1, 28, 13);
        s.rect(b.x - 33, y - 38, 17, 14, 14);
        s.box(b.x - 33, y - 38, 17, 14, 1);
        s.text('14', b.x - 32, y - 35, 1);
      }
  }
  private thing(t: Thing) {
    const s = this.scr,
      y = this.rail(t.x);
    if (t.k === 'red' || t.k === 'false') {
      const f = t.k === 'false',
        red = f || this.red(t),
        x = t.x + 4,
        b = f ? clamp((t.red - 330) / 70) * 12 : 0;
      s.rect(x, y - 44 + b, 2, 46 - b, 1);
      s.rect(x - 3 - b * 0.5, y - 56 + b, 8, 15, 1);
      s.disc(x + 1 - b * 0.5, y - 52 + b, 2, red ? (f ? 5 : 8) : 2);
      s.disc(x + 1 - b * 0.5, y - 45 + b, 2, red ? 2 : 9);
      if (f) s.mist(x - 14, y - 60 + b, 30, 18, 5, 0.12);
      else {
        /* a real one has a number, and it has moths */
        s.rect(x - 3, y - 26, 8, 6, 7);
        s.tiny(String(1 + (Math.floor(t.x) % 9)), x - 1, y - 25, 1);
        const v = red ? y - 52 : y - 45;
        for (let i = 0; i < 3; i++) s.dot(x + 1 + Math.cos(this.t * (0.09 + i * 0.02) + i * 2) * (5 + i), v + Math.sin(this.t * 0.13 + i * 3) * 4, 7);
      }
      return;
    }
    if (t.k === 'deer') {
      if (t.t < -1000) return;
      const k = t.done ? t.t : 0;
      if (k > 60) return;
      s.mid(DEER[t.done || (this.t >> 5) & 1 ? 1 : 0], t.x + 10 + k * 2, y - 5 - (k ? Math.sin(Math.min(1, k / 44) * 3.14) * 26 : 0), {
        flip: !t.done,
      });
      if (!t.done && t.x - this.x < 150 && this.t & 16) s.text('!', t.x + 6, y - 24, 7);
    } else if (t.k === 'moose') {
      const k = t.done ? t.t : 0;
      if (k > 200) return;
      s.mid(MOOSE, t.x + 14 + k * 0.5, y - 8 - (k > 20 ? Math.min(4, (k - 20) * 0.1) : 0), { flip: !t.done, all: k > 90 ? 2 : undefined });
    }
  }
  /** where the houses are going. Somebody has put up the lamps already */
  private town() {
    const s = this.scr;
    for (let i = 0; i < 7; i++) {
      const x = this.len - 40 + i * 56,
        y = this.rail(x) + 3;
      if (x < this.cam - 40 || x > this.cam + W + 40) continue;
      if (i % 2) {
        s.rect(x, y - 34, 2, 34, 13);
        s.rect(x - 6, y - 35, 8, 2, 13);
        s.disc(x - 5, y - 32, 2, 7);
        for (let k = 0; k < 13; k++) s.mist(x - 6 - k * 0.7, y - 30 + k * 2, 3 + k * 1.4, 2, 6, 0.42 - k * 0.026);
        for (let k = 0; k < 4; k++) s.dot(x - 5 + Math.cos(this.t * 0.1 + k * 1.7) * (4 + k), y - 32 + Math.sin(this.t * 0.14 + k * 2) * 4, 7);
      } else {
        /* four walls of a cellar and a number on a stick */
        s.rect(x - 14, y - 2, 30, 3, 11);
        s.rect(x + 19, y - 9, 1, 9, 13);
        s.rect(x + 17, y - 11, 5, 5, 7);
      }
    }
  }
  private dock() {
    const s = this.scr,
      x = this.len,
      y = GROUND;
    s.rect(x - 9, y + 4, 18, 2, 14);
    s.rect(x + 16, y - 40, 2, 44, 13);
    s.rect(x + 12, y - 40, 10, 8, this.t & 16 ? 8 : 3);
    s.rect(x + 20, y - 8, 5, 10, 1);
    s.rect(x + 18, y - 9, 9, 3, 8);
    /* the boat, patiently */
    const b = x - 300 + (this.phase === 'crash' && this.why === 'THE BOAT DID NOT WAIT' ? this.pt * 0.8 : 0);
    s.poly([b, 188, b + 300, 188, b + 292, 200, b + 10, 200], 3);
    s.rect(b + 4, 180, 24, 9, 7);
    s.rect(b + 8, 174, 12, 6, 7);
    s.rect(b + 256, 178, 28, 11, 7);
    s.rect(b + 262, 168, 7, 11, 8);
    for (let i = 0; i < 9; i++) s.rect(b + 50 + i * 21, 186, 12, 3, 4);
  }
  /** a picture that follows the rail, column by column */
  private onRail(p: Spr, x: number) {
    const s = this.scr;
    for (let i = 0; i < p.w; i++) {
      const y = Math.round(this.rail(x + i)) - p.h + 1;
      for (let j = 0; j < p.h; j++) {
        const c = p.d[j * p.w + i];
        if (c !== NONE) s.dot(x + i, y + j, c);
      }
    }
  }
  private train() {
    const s = this.scr,
      dead = this.phase === 'crash' && this.why !== 'THE BOAT DID NOT WAIT';
    let x = Math.round(this.x) - ENGINE;
    if (dead && this.why === 'THERE IS NO MORE TRACK') s.mid(LOCO, this.x - 10, GROUND + Math.min(40, this.pt * 0.9), { flop: this.pt > 30 });
    else {
      this.onRail(LOCO, x);
      if (this.phase === 'last' || this.n > 2)
        for (let i = 0; i < 62; i++) {
          const h = 3 + i * 0.24;
          s.mist(
            this.x + i,
            Math.max(this.rail(this.x) - 12 - h * 0.35, 0),
            1,
            Math.min(h, this.rail(this.x + i) - this.rail(this.x) + 12 + h * 0.35),
            7,
            0.42 - i * 0.0062,
          );
        }
      if (this.horn > 0)
        for (let i = 0; i < 3; i++) s.rect(this.x + 4 + ((this.t * 0.7 + i * 7) % 21), this.rail(this.x) - 22 - i * 2, 1, 4 + i * 2, 7);
    }
    let lamp = 0;
    for (let i = 0; i < this.cars; i++) {
      x -= CAR + this.gaps[i] - 1;
      if (x > this.cam + W || x < this.cam - 30) continue;
      if (this.phase === 'last') {
        this.onRail(HOUSE, x);
        for (const u of [4, 16]) {
          const on = lamp++ < this.lamps,
            v = this.rail(x + u) - 9;
          s.rect(x + u, v, 3, 3, on ? 14 : 1);
          if (on) s.mist(x + u - 4, v - 3, 11, 10, 6, 0.14);
        }
        continue;
      }
      this.onRail(i >= this.cars - this.tipped ? EMPTY : ORE, x);
      if (this.guests.includes(i)) s.put(DEER[0], x + 6, this.rail(x + 12) - 18);
    }
    if (this.phase === 'last') lamp = 0;
    const l = this.loose;
    if (l && l.x + CAR > this.cam) this.onRail(ORE, Math.round(l.x));
  }
  /** the whole line on one strip of paper */
  private chart() {
    const s = this.scr,
      y0 = TOP + CH - 6,
      k = (W - 12) / (this.len + 60),
      X = (x: number) => 6 + x * k;
    s.rect(0, TOP, W, CH, 1);
    s.rect(0, TOP + CH - 1, W, 1, 3);
    const tall = this.phase === 'last' ? 0.1 : 0.155;
    for (let u = 0; u < W - 12; u++) s.dot(6 + u, y0 - this.up(u / k) * tall, 12);
    if (this.phase === 'last') {
      s.rect(X(this.tail), y0 - this.up(this.x - 80) * tall - 2, Math.max(2, (this.x - this.tail) * k), 3, 14);
      return;
    }
    for (const t of this.things) {
      if (t.k === 'false') continue;
      const x = X(t.x),
        y = y0 - this.up(t.x) * tall;
      if (t.k === 'red') {
        s.rect(x, y - 4, 1, 4, 13);
        /* full is stop and a ring is go, for people to whom red and green look the same */
        const c0 = t.done ? 13 : this.red(t) ? 8 : 9,
          u = Math.round(x);
        s.rect(u - 1, y - 8, 3, 5, c0);
        s.rect(u - 2, y - 7, 5, 3, c0);
        if (!t.done && !this.red(t)) s.rect(u - 1, y - 7, 3, 3, 1);
        if (!t.done) {
          const c = t.t % (t.red + t.green),
            left = this.red(t) ? 1 - c / t.red : 1 - (c - t.red) / t.green;
          s.rect(u - 4, y - 11, 9, 2, 2);
          s.rect(u - 4, y - 11, Math.ceil(9 * left), 2, this.red(t) ? 8 : 9);
        }
      } else if (t.k === 'bridge') {
        for (let u = 0; u < t.w * k; u += 2) s.rect(x + u, y + 1, 1, 4, 14);
      } else if (!t.done) s.rect(x - 1, y - 4, 4, 3, t.k === 'deer' ? 5 : 3);
      if (t.k === 'moose' && !t.done) s.rect(x + 1, y - 6, 3, 2, 6);
    }
    s.rect(X(this.len), y0 - 9, 1, 9, 14);
    s.rect(X(this.len), y0 - 9, 5, 3, 14);
    /* you, as long as you really are, and how far you would slide */
    const y = y0 - this.up(this.x) * tall - 2;
    s.rect(X(this.x), y + 1, Math.max(1, this.stopping * k), 1, 8);
    s.rect(X(this.tail), y, Math.max(2, (this.x - this.tail) * k), 3, 6);
  }
  private desk() {
    const s = this.scr;
    s.rect(0, 0, W, TOP, 0);
    s.text(String(this.score).padStart(6, '0'), 4, 3, 7);
    s.tiny('BEST', 172, 5, 3);
    s.text(String(Math.max(this.hi, this.score)).padStart(6, '0'), W - 4, 3, 5, { end: true });
    for (let i = 0; i < Math.min(5, this.lives - (this.phase === 'crash' ? 0 : 1)); i++) s.put(SLIP, 62 + i * 10, 5);
    s.rect(0, LOW, W, H - LOW, 0);
    s.rect(0, LOW, W, 1, 3);
    s.tiny('AIR', 6, LOW + 5, 13);
    s.rect(20, LOW + 4, 44, 7, 2);
    s.rect(20, LOW + 4, Math.round(44 * this.air), 7, this.air < 0.25 ? (this.t & 8 ? 8 : 15) : 12);
    s.tiny('MPH', 6, LOW + 15, 13);
    s.text(Math.round(Math.abs(this.v) * 14), 20, LOW + 14, this.v > SLOW ? 5 : 7);
    s.tiny('CARS', 44, LOW + 15, 13);
    s.text(this.cars, 62, LOW + 14, 6);
    if (this.phase === 'last') {
      s.tiny('GENTLY', 120, LOW + 9, 13, { mid: true });
      for (let i = 0; i < 12; i++) s.rect(140 + i * 8, LOW + 8, 5, 6, i < this.lamps ? 14 : 2);
      return;
    }
    /* a mirror: what is coming up behind, and how hard */
    const x = 92,
      w = 96,
      l = this.loose;
    s.box(x - 2, LOW + 3, w + 4, 18, 3);
    s.tiny('BEHIND', x + w / 2, LOW + 6, l ? 13 : 2, { mid: true });
    s.rect(x, LOW + 18, w, 1, 11);
    s.rect(x + w - 11, LOW + 13, 11, 5, 4);
    if (l) {
      const g = this.tail - l.x - CAR,
        rel = l.v - this.v,
        u = x + w - 23 - clamp(g / 210) * (w - 24),
        c = rel < 0 ? 11 : rel < 0.25 ? 9 : rel < 0.62 ? 14 : 8;
      s.rect(u, LOW + 13, 11, 5, c);
      if (rel < 0) s.tiny('AWAY', x + 3, LOW + 6, 11);
      else if (g < 130 && (c !== 8 || this.t & 8)) s.tiny(c === 9 ? 'SOFT' : c === 14 ? 'GOOD' : 'TOO FAST', x + 3, LOW + 12, c);
    }
    s.tiny('BOAT LEAVES', 238, LOW + 5, 13, { mid: true });
    const t = Math.max(0, Math.ceil(this.clock / 60));
    s.text(`${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`, 238, LOW + 13, t < 11 && this.t & 16 ? 8 : 7, { mid: true });
  }
  private words() {
    const s = this.scr,
      m = W / 2;
    if (this.phase === 'run' && this.pt < 130 && (this.pt < 110 || this.pt & 4)) {
      s.strip(this.n ? `SHIFT ${this.n + 1}: ${this.cars} CARS` : 'TO THE DOCK, WITH ALL YOU CAN GET', m, 50, 7, 1);
    }
    if (this.phase === 'dock' && this.pt > 20) s.strip(this.why, m, 52, this.why === 'ON THE MARK' ? 6 : 7, 1);
    if (this.phase === 'crash' && this.pt > 24) s.strip(this.why, m, 60, 7, 1);
    if (this.phase === 'last') {
      if (this.pt > 30 && this.pt < 200) s.strip('GENTLY', m, 52, 7, 1);
      if (this.shown > 60)
        RUSTBELT.page.forEach((t, i) => this.shown > 60 + i * 60 && s.text(t, m, 52 + i * 14, i === 2 ? 14 : 7, { mid: true, sh: 1 }));
    }
    if (this.phase !== 'run') return;
    if (this.hintT > 0 && this.pt > 130 && (this.hintT > 30 || this.hintT & 4)) s.strip(this.hint, m, 50, 14, 1);
    const f = this.things.find((t) => t.k === 'false' && !t.done && t.x > this.x && t.x < this.x + 110);
    if (f && f.red > 330) s.strip('IT IS NOT ON THE CHART', m, 60, 6, 1);
    if (this.stopping > this.len - this.x + 20 && this.len - this.x < 900 && this.v > 0.6 && this.t & 8) s.strip('BRAKE', m, 60, 8, 1);
  }
  // ---- somebody else in the cab
  private plan = pad();
  private wait = 0;
  private off = 1;
  think(k: number): Pad {
    if (this.wait-- > 0) return this.plan;
    this.wait = Math.round(14 - 11 * k + this.r() * 5);
    if (this.pt < 8) this.off = 1 + (this.r() - 0.55) * (1 - k) * 0.7;
    return (this.plan = this.decide(k));
  }
  private decide(k: number): Pad {
    if (this.phase === 'last') return this.v < 1.35 && this.jerk < 0.03 ? pad(1) : pad();
    if (this.phase !== 'run') return pad();
    const need = this.stopping * this.off * (1.1 - 0.02 * k) + this.v * (6 + 10 * (1 - k)),
      room = this.len - this.x,
      /* a beginner looks at the train. Somebody who has done it before looks at the chart */
      eyes = 116 + 900 * k * k;
    let want = 3.2,
      stop = false,
      horn = false;
    /* the end of the line */
    if (need > room - 4 && room < eyes + 60) stop = true;
    if (room < 260 && room < eyes + 60) want = clamp((room - 2) * 0.02, 0.16, 1.4);
    if (room < 3) stop = true;
    for (const t of this.things) {
      const d = t.x - this.x;
      if (t.done || (d < 0 && t.k !== 'bridge') || d > (t.k === 'red' && this.n < 2 ? Math.max(eyes, 300) : eyes)) continue;
      if (t.k === 'red') {
        /* will it be green by the time we get there? */
        const at = d / Math.max(0.6, this.v),
          c = (t.t + at) % (t.red + t.green),
          ok = c > t.red + 6 && c < t.red + t.green - 14;
        if (!ok && need > d - 14) stop = true;
        else if (!ok && d < 260) want = Math.min(want, clamp(d * 0.007, 0.2, 2));
      } else if (t.k === 'deer' && d < 180 - (1 - k) * 90) horn = true;
      else if (t.k === 'moose' && need > d - 24) stop = true;
      else if (t.k === 'moose' && d < 200) want = Math.min(want, clamp((d - 20) * 0.01, 0, 1.4));
      else if (t.k === 'bridge' && this.tail < t.x + t.w && k > 0.15) {
        if (d < 0) want = Math.min(want, SLOW - 0.24);
        else if (d < need * 0.8 + 30 && this.v > SLOW - 0.1) want = Math.min(want, SLOW - 0.2);
      } else if (t.k === 'false' && k < 0.35 && need > d - 10) stop = true;
    }
    /* let the loose one come. Somebody who is good at it looks at the clock first: another car is another ton */
    const l = this.loose,
      late = k > 0.6 && this.clock / 60 < (this.len - this.x) / (74 - this.cars);
    if (l && k > 0.2 && !stop && !late) {
      const g = this.tail - l.x - CAR,
        rel = l.v - this.v;
      if (rel < 0.12) want = Math.min(want, this.v - 0.05);
      else if (g < 60 && rel > 0.4) want = Math.max(want, this.v + 0.3);
      else if (rel < 0.5) want = Math.min(want, this.v);
    }
    if (stop || this.v > want + 0.22) return pad(-1, 0, horn);
    return pad(this.v < want ? 1 : 0, 0, horn);
  }
}
const PULL = 0.09,
  BRAKE = 0.088,
  G = 0.055,
  DRAG = 0.0028,
  /** fourteen miles an hour, and a little that the foreman did not see */
  SLOW = 1.05;
export const RUSTBELT: Cart = {
  id: 'rustbelt',
  year: 1985,
  name: 'Rust Belt',
  W,
  H,
  ink: INK,
  ui: [1, 7, 6, 13],
  sky: [1, 1, 2, 3],
  best: 'THE LONGEST',
  make: (seed, short) => new RustBelt(seed, short),
  stick: 'Go, or brake',
  button: 'Horn',
  card: [
    'Loose cars roll after you. Let them touch softly.',
    'A long train takes a long time to stop.',
    'The red line on the chart is how long.',
    'Horn for deer. A moose has heard it before.',
    'If it is not on the chart, do not stop for it.',
  ],
  page: ['HER HOUSE CAME UP', 'THE HILL ON A TRAIN', 'WITH THE LIGHTS ON.'],
  title: (s, t) => {
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const k = y / 44 + BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.5;
        s.px[y * W + x] = [1, 2, 3, 4, 5, 6][clamp(Math.round(k), 0, 5)];
      }
    /* the letters are standing on the line, and they are shunted together one after the other */
    const word = (w: string, y: number, from: number) =>
      [...w].forEach((ch, i) => {
        const end = W / 2 - (w.length * 40) / 2 + i * 40,
          k = clamp((t - from - (w.length - i) * 9) / 26),
          x = lerp(end + 330, end, 1 - (1 - k) ** 2);
        s.text(ch, x + 2, y + 2, 1, { k: 4 });
        s.text(ch, x, y, 7, { k: 4 });
        s.text(ch, x, y + 1, 5, { k: 4 });
        s.rect(x - 3, y + 31, 36, 3, 1);
        for (const u of [3, 22]) s.disc(x + u + 2, y + 36, 3, 1);
      });
    word('RUST', 40, 0);
    word('BELT', 98, 50);
    s.rect(0, 80, W, 1, 12);
    s.rect(0, 138, W, 1, 12);
    s.rect(0, 178, W, 46, 1);
    s.rect(0, 177, W, 1, 12);
    const x = ((t * 1.6) % 700) - 60;
    s.put(LOCO, x, 163);
    for (let i = 0; i < 12; i++) s.put(ORE, x - 26 - i * 25, 165);
  },
  how: (s, t) => {
    s.cls(1);
    const y = 56;
    s.rect(0, y + 15, W, 1, 12);
    const k = (t % 220) / 220,
      x = 100;
    for (let i = 0; i < 3; i++) s.put(ORE, x + i * 25, y + 3);
    s.put(LOCO, x + 75, y + 1);
    s.put(ORE, k < 0.6 ? lerp(-26, x - 25, k / 0.6) : x - 25, y + 3);
    if (k > 0.6) s.text('GOT IT', x - 10, y - 14, 15, { mid: true });
    s.text('LET THEM CATCH UP SOFTLY', W / 2, 24, 7, { mid: true });
    s.text('LONGER IS BETTER', W / 2, 88, 6, { mid: true });
    s.text('LONGER IS HARDER TO STOP', W / 2, 101, 8, { mid: true });
    s.rect(30, 134, 228, 1, 12);
    s.rect(60, 132, 60, 3, 6);
    s.rect(120, 133, 70, 1, 8);
    s.disc(206, 126, 3, t % 120 < 70 ? 8 : 9);
    s.text('THE RED LINE IS HOW FAR', W / 2, 146, 7, { mid: true });
    s.text('YOU WILL STILL GO', W / 2, 158, 7, { mid: true });
    s.mid(DEER[(t >> 4) & 1], 40, 190, { flip: true });
    s.text('HORN', 58, 186, 7);
    s.mid(MOOSE, 170, 188, { flip: true });
    s.text('NOT HIM', 192, 186, 7);
  },
};
