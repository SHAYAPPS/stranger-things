// LOON DIVE. A full bird floats. To go down you breathe out, and what you have let go of you do not get back until you are up again.
// The deeper you are the smaller the air in you gets, so the lake pulls harder the longer it has you.
// Everything down there hears you swim. Nothing hears you sink.
import { clamp, Game, lerp, pad, type Cart, type Pad } from '../game';
import { BAYER, recolour, spr, sprs, type Screen } from '../screen';
const W = 224,
  H = 288,
  /** the lake: this wide, and this far down to the street */
  LW = 384,
  LD = 640,
  SKY = 84,
  TOP = 12;
const INK = [
  '#000',
  '#02060f',
  '#04142a',
  '#0a2a48',
  '#124868',
  '#2a7a90',
  '#7cc4c8',
  '#eef6f0',
  '#d23',
  '#e8a040',
  '#ffe39a',
  '#4a6a34',
  '#8fb04a',
  '#b8a070',
  '#5a4034',
  '#8a90a0',
];
const GLIDE = spr(`
.................666.....
...............662226....
....6767676....6228226ff.
..67272727276662222222fff
67272727272722222222ff...
f7772727272777777766.....
ff77777777777777766......
.f..777777777776.........
f........................`),
  STEEP = spr(`
..f............
.ff7...........
.f777..........
..7727.........
..77277........
..672727.......
...727277......
...672727......
....727277.....
....672727.....
.....727277....
.....6727277...
......627277...
.......62277...
.......622277..
........62226..
........628226.
.........62226.
..........6ff..
...........fff.
............ff.`),
  CLIMB = spr(`
............ff.
...........fff.
..........6ff..
.........62226.
........628226.
........62226..
.......622277..
.......62277...
......627277...
.....6727277...
.....727277....
....672727.....
....727277.....
...672727......
...727277......
..672727.......
..77277........
..7727.........
.f777..........
.ff7...........
..f............`),
  FLOAT = spr(`
...............666....
..............62226...
..............628226ff
..............62222fff
..............6222....
..............7272....
..............2727....
....6767676...722.....
..672727272767222.....
.67272727272727277....
f727272727272727777...
.777777777777777777...
..7777777777777777....`),
  RUN = sprs(`
.................666....|.................666....
......66........62226...|................62226...
.....6776.......628226ff|................628226ff
....67776.....66622222ff|....666666666666622222ff
...677776..676722266....|.6767676767672722266....
...6777767272727276.....|677777772727272776......
...67772727272777.......|.67777777272777.........
..f7772727777777........|..f7777777777...........
.ff77777777.............|.ff7777.................
.f..f...................|..f..f..................
f....f..................|.f....f.................`),
  SMELT = sprs(`
6.666..|..666..
.66767.|6667676
6.666..|..666..`),
  PERCH = spr(`
...bb......
c.cbcbcc...
cccbcbcc7..
cccbcbccc..
c.cbcbcc9..
...99......`),
  WALLEYE = spr(`
....ddd.........
d..dedededdd....
ddedededededad..
.dddddddddddddd.
d..77777777777..
d....9...9......`),
  POUT = spr(`
.....eeeeeeee.....
eeeeedeedeedeeee..
eedeedeedeedeeaee.
.eeeeddddddddddee.
......dd...dd..f..`),
  PIKE = spr(`
...................................bb.......
bb.......bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb....
bbb..bbbbcbbcbbcbbcbbcbbcbbcbbcbbbbbbabbbbb.
.bbbbbcbbcbbcbbcbbcbbcbbcbbcbbcbbbbbbbbbbbbb
bbb..bbbbcbbcbbcbbcbbcbbcbbcbbbbbb7777777bb.
bb......7777777777777777777777777b..........
.........bb..............bb.................`),
  JAWS = spr(`
...................................bb..bbbb.
bb.......bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb7.7
bbb..bbbbcbbcbbcbbcbbcbbcbbcbbcbbbbbabb7....
.bbbbbcbbcbbcbbcbbcbbcbbcbbcbbcbbbbbbb88....
bbb..bbbbcbbcbbcbbcbbcbbcbbcbbbbbb77bbb7....
bb......7777777777777777777777777b...bbb7.7.
.........bb..............bb............bbbb.`),
  LIFE = spr(`
.....66.
....6826
.767622f
67672...
.777....`),
  TICK = spr(`
6.66.
.6666
6.66.`),
  HOOK = spr(`
..f..
..8..
.877.
.878.
.877.
..8..
..f..
f.f..
.f...`);
const FISH = [
  { s: SMELT[0], n: [5, 7], pt: 10, d: [48, 150], sp: 0.34, name: 'SMELT' },
  { s: PERCH, n: [3, 5], pt: 40, d: [150, 290], sp: 0.28, name: 'PERCH' },
  { s: WALLEYE, n: [2, 3], pt: 120, d: [290, 450], sp: 0.24, name: 'WALLEYE' },
  { s: POUT, n: [2, 2], pt: 250, d: [480, 560], sp: 0.16, name: 'EELPOUT' },
];
interface School {
  k: number;
  x: number;
  y: number;
  vx: number;
  fear: number;
  f: Fish[];
}
interface Fish {
  x: number;
  y: number;
  ox: number;
  oy: number;
  ph: number;
  vx: number;
  vy: number;
}
interface Pike {
  x: number;
  y: number;
  hx: number;
  hy: number;
  d: number;
  st: 'wait' | 'stare' | 'strike' | 'back';
  t: number;
  vx: number;
  vy: number;
}
/** how small the air gets */
const press = (d: number) => 1 + Math.max(0, d) / 260;
/** how fast it carries you, up is minus */
const lift = (air: number, d: number) => clamp((0.55 - air / press(d)) * 3, -1.5, 1.35);
/** with this much air you hang still, down there: neither up nor down */
const level = (d: number) => 0.55 * press(d);
const PADDLE = 1.86,
  BREATH = 1 / (60 * 60),
  WORK = 1 / (60 * 42),
  /** breathing out: two seconds for all of it */
  OUT = 1 / 110,
  /** and when there is nothing left, this is how long you can go on anyway */
  LAST = 84;
/** with how little air one can still get up from here, swimming for dear life. For the red mark on the gauge */
const NEED = (() => {
  const l: number[] = [];
  for (let d = 0; d <= LD; d += 20) {
    let a = 0,
      b = 1;
    for (let i = 0; i < 10; i++) {
      const m = (a + b) / 2;
      let air = m,
        y = d,
        v = 0;
      while (air > 0 && y > 2) {
        v += (lift(air, y) - PADDLE - v) * 0.045;
        y += v;
        air -= BREATH + WORK;
        if (v > 0.2) break;
      }
      if (air > 0 && y <= 2) b = m;
      else a = m;
    }
    l.push(b);
  }
  return l;
})();
export const need = (d: number) => {
  const k = clamp(d / 20, 0, NEED.length - 1.01),
    i = Math.floor(k);
  return lerp(NEED[i], NEED[i + 1], k - i);
};
/** how somebody who knows the lake gets down to `y`: breathe out for so long, swim down for so long, and be quiet for the rest of the way.
 * Swimming costs next to no air and everybody hears it. Breathing out costs all you have, and nobody does */
interface Way {
  out: number;
  swim: number;
  /** when you are there, and with how much air */
  t: number;
  air: number;
}
const WAYS: (Way | null)[] = [];
function way(y: number): Way | null {
  const i = Math.round(y / 12);
  if (WAYS[i] !== undefined) return WAYS[i];
  let best: Way | null = null,
    most = 0;
  for (const out of [4, 12, 20, 30, 40, 52])
    for (const swim of [0, 30, 60, 90, 130, 180]) {
      let air = 1,
        d = 8,
        v = 1.8,
        t = 0;
      while (d < i * 12 && t++ < 600) {
        const a = t <= out,
          go = !a && t <= out + swim && d < i * 12 - 64;
        air -= BREATH + (a ? OUT : 0) + (go ? WORK : 0);
        v += (lift(air, d) + (a ? 1.05 : 0) + (go ? PADDLE : 0) - v) * 0.045;
        d += v;
        if (v < 0.12) t = 999;
      }
      const spare = air - need(d) - 0.07;
      if (t > 600 || spare < 0) continue;
      /* whoever arrives slowly gets more than one */
      const worth = Math.min(0.25, spare + 0.12) / (t + d * 1.1 + 90) / (0.5 + Math.abs(v));
      if (worth > most) ((most = worth), (best = { out, swim, t, air }));
    }
  return (WAYS[i] = best);
}
/** the bottom, by how far along */
const BED = (x: number) => {
  const k = Math.abs(x - LW / 2) / (LW / 2);
  return Math.min(LD - 30, 60 + (LD - 70) * clamp((1 - k) * 3.1)) + Math.sin(x * 0.09) * 5;
};
const BELL = { x: 252, y: 492 },
  LAMP = { x: 118, y: 566 };
/** the whole lake as one picture, drawn once and kept */
let bed: Uint8Array | null = null;
export class LoonDive extends Game {
  n = 0;
  phase: 'lake' | 'gone' | 'fly' | 'winter' = 'lake';
  pt = 0;
  x = LW / 2;
  y = 0;
  vx = 0;
  vy = 0;
  dir = 1;
  air = 1;
  noise = 0;
  rings: { x: number; y: number; r: number }[] = [];
  up = true;
  dry = 0;
  schools: School[] = [];
  pikes: Pike[] = [];
  hooks: { x: number; y: number; t: number; got: boolean }[] = [];
  bubbles: { x: number; y: number; r: number }[] = [];
  /** caught in this breath */
  bag: number[] = [];
  /** eaten since the thaw. All of it has to be carried south */
  belly = 0;
  bellyPt = 0;
  ice: [number, number] = [0, LW];
  crack = 0;
  rung = false;
  bellT = 0;
  bellAir = 0;
  /** how long there has been nothing left to breathe */
  last = 0;
  /** how far you have run along the top without stopping */
  run = 0;
  tumble = 0;
  lampBend = 0;
  cx = 0;
  cy = 0;
  deep = 0;
  warned = false;
  pop36 = 36;
  why: 'air' | 'pike' | 'lamp' | 'ice' = 'air';
  constructor(seed = 1, short = false) {
    super(W, H, INK, seed, short);
    bed ??= lakebed();
    this.year();
  }
  // ---- a year
  private year() {
    this.phase = 'lake';
    this.pt = 0;
    this.belly = this.bellyPt = 0;
    this.ice = [34, LW - 34];
    this.rung = false;
    this.schools = [];
    this.pikes = [];
    this.hooks = [];
    const n = this.n,
      r = this.r;
    for (let i = 0; i < Math.min(4, 1 + n); i++) {
      const y = [250, 372, 176, 128][i] + r.i(-12, 12),
        l = i % 2 === 0;
      let x = l ? 30 : LW - 30;
      while (BED(x) < y + 14) x += l ? 6 : -6;
      this.pikes.push({ x, y, hx: x, hy: y, d: l ? 1 : -1, st: 'wait', t: 0, vx: 0, vy: 0 });
    }
    for (let i = 0; i < Math.min(3, n); i++) this.hooks.push({ x: r.i(110, LW - 110), y: r.i(110, 220 + 60 * i), t: r.i(0, 200), got: false });
    this.back();
    this.cx = this.x - W / 2;
    /* the first ones are right under you. After that they have heard of you */
    this.school(0, LW / 2 + 10, 62 + Math.min(70, this.n * 22));
    this.schools[0].vx = 0.08;
    this.school(1, LW / 2 + this.r.s() * 60, 168);
    this.fx('year');
  }
  /** you are on the water again, with a full breath */
  private back() {
    this.x = clamp(this.x, this.ice[0] + 14, this.ice[1] - 14);
    if (this.ice[1] - this.ice[0] < 40) this.x = (this.ice[0] + this.ice[1]) / 2;
    this.y = 0;
    this.vx = this.vy = 0;
    this.air = 1;
    this.noise = 0;
    this.up = true;
    this.bag = [];
    this.run = 0;
    this.deep = 0;
    this.last = 0;
    this.warned = false;
    this.bellAir = 1;
    this.lampBend = 0;
  }
  private school(k: number, x?: number, y?: number) {
    const F = FISH[k],
      r = this.r,
      Y = y ?? r.i(F.d[0] + (k ? 0 : Math.min(50, this.n * 16)), F.d[1]);
    let X = x ?? 0;
    if (x === undefined) {
      const l = r() < 0.5;
      X = l ? 0 : LW;
      while (BED(X) < Y + 16) X += l ? 8 : -8;
      if (r() < 0.6) X = r.i(110, LW - 110);
      if (Math.abs(X - this.x) < 60 && Math.abs(Y - this.y) < 120) X = X < LW / 2 ? X + 100 : X - 100;
      if (k === 3) X = r.i(180, 290);
    }
    const n = r.i(F.n[0], F.n[1]);
    this.schools.push({
      k,
      x: X,
      y: Y,
      vx: F.sp * r.s(),
      fear: 0,
      f: Array.from({ length: n }, (_, i) => ({
        x: X,
        y: Y,
        ox: ((i % 3) - 1) * (F.s.w + 3) + r.i(-3, 3),
        oy: (Math.floor(i / 3) - (n > 3 ? 0.5 : 0)) * (F.s.h + 5) + r.i(-2, 2),
        ph: r() * 6,
        vx: 0,
        vy: 0,
      })),
    });
  }
  /** how much open water you need, with all that fish in you */
  get runway() {
    return 104 + this.belly * 3;
  }
  get open() {
    return this.ice[1] - this.ice[0];
  }
  /** nobody gets to the south on an empty stomach */
  get meal() {
    return Math.min(16, 6 + 2 * this.n);
  }
  get fed() {
    return this.belly >= this.meal;
  }
  protected play(p: Pad) {
    this.pt++;
    /* the deeper, the less there is of it */
    this.music = this.phase === 'lake' ? clamp(1 - this.y / 240, 0.12, 1) : this.phase === 'fly' ? 1 : 0;
    this.pace = clamp(1 - this.y / 1600, 0.75, 1);
    const up = this.phase === 'fly' ? -SKY - 30 : clamp(this.y - 118 + this.vy * 16, -SKY + 10, LD - H + TOP);
    this.cx = clamp(lerp(this.cx, this.x - W / 2 + this.vx * 10, 0.09), 0, LW - W);
    this.cy = lerp(this.cy, up, this.pt < 3 && this.phase === 'lake' ? 1 : 0.09);
    this.bubbles = this.bubbles.filter((b) => ((b.y -= 0.7 + b.r * 0.25), (b.x += Math.sin(b.y * 0.12 + b.r) * 0.25), b.y > 3));
    this.rings = this.rings.filter((q) => (q.r += 1.5) < 60);
    if (this.phase === 'fly') return this.south();
    if (this.phase === 'gone') {
      if (this.why === 'air' || this.why === 'ice') {
        this.y = Math.min(this.y + 0.55, BED(this.x) - 4);
        this.x += (LW / 2 - this.x) * 0.006;
      }
      if (this.pt > 200) this.after();
      return;
    }
    this.fishes();
    this.beasts();
    if (this.phase !== 'lake') return;
    // the ice
    const cold = (3.2 + 0.95 * this.n) / 60,
      c = this.crack > 0 ? (this.crack--, 0.55) : -cold / 2;
    this.ice[0] = Math.max(20, this.ice[0] - c);
    this.ice[1] = Math.min(LW - 20, this.ice[1] + c);
    if (this.open <= 26) {
      this.ice[0] = this.ice[1] = (this.ice[0] + this.ice[1]) / 2;
      if (this.up) return this.lose('ice', 'THE ICE CLOSED');
    }
    if (this.pt % 420 === 60) this.fx('creak', 1, 0.6);
    if (this.up) this.top_(p);
    else this.under(p);
  }
  /** on the water: breathing, and leaving */
  private top_(p: Pad) {
    this.y = 0;
    this.vy = 0;
    this.noise = Math.max(0, this.noise - 0.03);
    if (this.tumble > 0) {
      this.tumble--;
      this.vx *= 0.92;
      this.x = clamp(this.x + this.vx, this.ice[0] + 10, this.ice[1] - 10);
      return;
    }
    this.air = Math.min(1, this.air + 1 / 66);
    const s = Math.abs(p.x) > 0.3 ? Math.sign(p.x) : 0;
    if (s && !p.a) {
      if (s !== this.dir && Math.abs(this.vx) > 0.8) this.run = 0;
      this.dir = s;
      const fast = this.run > 34;
      this.vx += (s * (fast ? 2.5 : 1.1) - this.vx) * (fast ? 0.03 : 0.06);
      if (Math.sign(this.vx) === s) this.run += Math.abs(this.vx);
      if (fast && this.t % 7 === 0) this.fx('slap', 1 + this.run / 400, 0.6);
      this.noise = Math.min(1, this.noise + 0.05);
    } else {
      this.vx *= 0.95;
      this.run = Math.max(0, this.run - 2.5);
    }
    this.x += this.vx;
    const e = this.vx > 0 ? this.ice[1] - 11 : this.ice[0] + 11;
    if ((this.vx > 0 && this.x > e) || (this.vx < 0 && this.x < e)) {
      if (Math.abs(this.vx) > 1.5) {
        this.tumble = 50;
        this.jolt = 3;
        this.fx('bonk');
        this.ev('bonk');
      }
      this.x = e;
      this.vx *= -0.5;
      this.run = 0;
    }
    if (this.run > this.runway) {
      if (this.fed) return this.leave();
      if (this.run < this.runway + 4) ((this.tumble = 30), this.fx('bonk'), this.pop('TOO HUNGRY TO FLY', this.x, -26, 8, 80), this.ev('hungry'));
      this.run = 0;
    }
    /* head first, with a kick */
    if (p.a || p.y > 0.6) {
      this.up = false;
      this.y = 8;
      this.vy = 1.8;
      this.deep = 0;
      this.run = 0;
      this.fx('dive');
      for (let i = 0; i < 5; i++) this.bubbles.push({ x: this.x + this.r.i(-6, 6), y: 12, r: this.r.i(0, 1) });
    }
  }
  private under(p: Pad) {
    /* a stick in its corner is both ways at once. Who steers for the hole must not stop rising */
    const full = (v: number) => (Math.abs(v) < 0.28 ? 0 : clamp(v * 1.45, -1, 1)),
      px = full(p.x),
      py = full(p.y),
      go = !!(px || py);
    this.air -= BREATH;
    if (p.a && this.air > 0) {
      this.air -= OUT;
      if (this.t % 4 === 0) this.bubbles.push({ x: this.x + this.dir * 9, y: this.y, r: this.r.i(0, 2) });
      if (this.t % 9 === 0) this.fx('bubble', 1.3 - this.air * 0.5 - this.y / 1600, 0.5);
    }
    if (go) {
      this.air -= WORK;
      this.noise = Math.min(1, this.noise + 0.05);
      if (px) this.dir = Math.sign(px);
      if (this.t % 17 === 0) {
        this.rings.push({ x: this.x, y: this.y, r: 6 });
        this.fx('paddle', 1 - this.y / 1400, 0.35);
      }
    } else this.noise = Math.max(0, this.noise - 0.034);
    this.vx += (px * 1.3 - this.vx) * (go ? 0.055 : 0.02);
    this.air = Math.max(0, this.air);
    this.vy += (lift(this.air, this.y) + py * PADDLE + (p.a && this.air > 0 ? 1.05 : 0) - this.vy) * 0.045;
    this.x = clamp(this.x + this.vx, 12, LW - 12);
    this.y += this.vy;
    this.deep = Math.max(this.deep, this.y);
    const floor = BED(this.x) - 5;
    if (this.y > floor) {
      this.y = floor;
      this.vy = Math.min(0, this.vy);
      if (Math.abs(BED(this.x + this.vx * 4) - BED(this.x)) > 14) this.vx *= 0.5;
    }
    /* too late already, only you do not know yet */
    if (this.air < need(this.y) && this.y > 60) {
      if (!this.warned) {
        this.warned = true;
        this.fx('late');
        this.ev('late');
      }
    }
    if (this.air < 0.22 && this.t % (this.last ? 16 : 34) === 0) this.fx('heart', this.last ? 1.2 : 1, 0.9);
    // the bell
    if (this.bellT > 0) this.bellT--;
    if (Math.abs(this.x - BELL.x) < 9 && Math.abs(this.y - (BELL.y + 10)) < 9 && this.bellAir > 0) {
      this.bellAir = 0;
      this.air = Math.max(this.air, 0.72);
      this.bellT = 120;
      this.crack = 90;
      this.warned = false;
      this.jolt = 2;
      this.fx('bell');
      this.ev('bell');
      this.add(this.rung ? 200 : 1000, this.x, this.y - 24, 10);
      this.rung = true;
    }
    // something that is lit
    const dl = Math.hypot(this.x - LAMP.x, this.y - LAMP.y - 6);
    this.lampBend = clamp(this.lampBend + (dl < 62 ? 0.03 : -0.03));
    if (dl < 40 && this.lampBend > 0.7) return this.lose('lamp', 'NOTHING SWAM NEAR IT');
    /* one second more than there is */
    if (this.air > 0) this.last = 0;
    else if (++this.last > LAST) return this.lose('air', 'OUT OF BREATH');
    // up
    if (this.y < 7 && this.vy <= 0) {
      if (this.x > this.ice[0] + 5 && this.x < this.ice[1] - 5) this.surface();
      else {
        this.y = 7;
        this.vy = Math.max(0, this.vy);
        if (this.t % 40 === 0) (this.fx('knock'), this.ev('under'));
      }
    }
  }
  private surface() {
    this.up = true;
    this.y = 0;
    this.vy = 0;
    this.warned = false;
    this.bellAir = 1;
    this.fx(this.last ? 'gasp' : 'surface');
    if (this.last) {
      this.add(50);
      this.pop('BY A FEATHER', this.x, -44, 7, 80);
      this.ev('feather');
    }
    this.last = 0;
    if (this.bag.length) {
      const n = this.bag.length,
        sum = this.bag.reduce((a, b) => a + b, 0) * n;
      this.add(sum, this.x, -16, 10);
      if (n > 1) this.pop(`${n} IN ONE BREATH`, this.x, -28, 7, 60);
      this.belly += n;
      this.bellyPt += this.bag.reduce((a, b) => a + b, 0);
      this.bag = [];
      this.fx('bank', 1 + n * 0.05);
      this.ev('bank', n);
    }
  }
  private lose(why: typeof this.why, end: string) {
    this.phase = 'gone';
    this.pt = 0;
    this.why = why;
    this.end = end;
    this.lives--;
    this.pop36++;
    this.bag = [];
    if (why === 'pike' || why === 'lamp') {
      this.stop = 10;
      this.jolt = 4;
      this.burst(this.x, this.y, 18, [7, 6, 8], 1.4, -0.01, 50);
    }
    this.fx(why === 'air' ? 'drown' : why === 'ice' ? 'closed' : 'bite');
    this.ev('lose_' + why);
  }
  private after() {
    if (this.lives <= 0) {
      this.over = true;
      return;
    }
    if (this.why === 'ice' || this.open < 60) {
      this.n++;
      this.year();
    } else {
      this.phase = 'lake';
      this.x = (this.ice[0] + this.ice[1]) / 2;
      this.back();
      for (const q of this.pikes) ((q.st = 'wait'), (q.x = q.hx), (q.y = q.hy));
    }
  }
  private leave() {
    this.phase = 'fly';
    this.pt = 0;
    this.fx('takeoff');
    this.ev('fly', this.belly);
    if (this.rung) this.saw = true;
  }
  private south() {
    if (this.pt === 90) {
      const b = this.belly * 100 * (this.n + 1);
      if (b) this.add(b);
      this.fx('south');
    }
    if (this.pt > (this.rung ? 560 : 260)) {
      this.n++;
      this.x = LW / 2;
      this.year();
    }
  }
  // ---- everybody else
  private fishes() {
    const r = this.r,
      /* the ones that live at the very bottom come one at a time, and seldom */
      want = [2, 2, 2, this.pt % 1200 < 180 ? 1 : 0];
    if (this.pt % 90 === 0)
      for (let k = 0; k < 4; k++)
        if (this.schools.filter((s) => s.k === k).length < want[k]) {
          this.school(k);
          break;
        }
    const R = this.up ? 0 : 54 * this.noise;
    for (const s of this.schools) {
      const F = FISH[s.k],
        d = Math.hypot(s.x - this.x, s.y - this.y);
      if (R > 12 && d < R + 10 && s.fear <= 0) {
        s.fear = 120;
        this.fx('scare', 1.2 - s.k * 0.15, 0.4);
        this.ev('scare');
      }
      let go = s.vx;
      if (s.fear > 0) {
        s.fear--;
        const a = Math.sign(s.x - this.x) || 1;
        go = a * 1.5 * Math.min(1, s.fear / 60);
        s.y += Math.sign(s.y - this.y) * 0.25;
        s.vx = a * F.sp;
      }
      s.y = clamp(s.y, F.d[0] - 14, F.d[1] + 20);
      /* at the bank there is no more lake: that is where you can corner them */
      const out = Math.sign(s.x - LW / 2);
      if (go * out > 0 && (Math.abs(s.x + go - LW / 2) > LW / 2 - 26 || BED(s.x + out * 20) < s.y + 14)) {
        s.vx = -out * F.sp;
        s.fear = 0;
      } else s.x += go;
      if (s.k === 3 && s.x < 170) s.vx = F.sp;
      for (const f of s.f) {
        const tx = s.x + f.ox * (s.fear > 0 ? 1.5 : 1) * (s.vx > 0 ? 1 : -1) + Math.sin(this.t * 0.03 + f.ph) * 3,
          ty = s.y + f.oy + Math.sin(this.t * 0.041 + f.ph * 2) * 2;
        f.x += (tx - f.x) * 0.12;
        f.y += (ty - f.y) * 0.12;
      }
      if (this.up || this.phase !== 'lake') continue;
      const hx = this.x + this.dir * 7,
        hy = this.y + clamp(this.vy * 6, -7, 7);
      s.f = s.f.filter((f) => {
        if (Math.hypot(f.x - hx, (f.y - hy) * 1.15) > 11 + s.k * 1.5) return true;
        this.bag.push(F.pt);
        /* one at a time: five of them on top of each other cannot be read, and the count is over the loon already */
        this.pops = this.pops.filter((q) => q.c !== 7 && q.c !== 10);
        this.pop(this.bag.length > 1 ? `${F.pt}*${this.bag.length}` : String(F.pt), f.x, Math.max(f.y, this.y) + 14, this.bag.length > 3 ? 10 : 7);
        this.burst(f.x, f.y, 5, [6, 7], 0.8, 0.01);
        this.fx('gulp', Math.pow(2, Math.min(12, this.bag.length - 1) / 12));
        this.ev('fish', this.bag.length);
        return false;
      });
    }
    this.schools = this.schools.filter((s) => s.f.length);
  }
  private beasts() {
    for (const q of this.pikes) {
      q.t++;
      const dx = this.x - q.x,
        dy = this.y - q.y,
        d = Math.hypot(dx, dy);
      if (q.st === 'wait') {
        q.x = q.hx + Math.sin(this.t * 0.012 + q.hy) * 5;
        q.y = q.hy + Math.sin(this.t * 0.017) * 2;
        /* it cannot see much. It hears */
        if (!this.up && this.phase === 'lake' && d < 112 && this.noise > 0.45) ((q.st = 'stare'), (q.t = 0), this.fx('stare'), this.ev('stare'));
      } else if (q.st === 'stare') {
        q.d = Math.sign(dx) || q.d;
        if (q.t > 34) {
          if (this.noise > 0.3 && d < 130 && !this.up && this.phase === 'lake') {
            q.st = 'strike';
            q.t = 0;
            q.vx = (dx / d) * 2.6;
            q.vy = (dy / d) * 2.6;
            this.fx('strike');
          } else if (q.t > 80) ((q.st = 'wait'), (q.t = 0));
        }
      } else if (q.st === 'strike') {
        q.x += q.vx;
        q.y += q.vy;
        q.vx *= 0.985;
        q.vy *= 0.985;
        q.d = Math.sign(q.vx) || q.d;
        if (this.phase === 'lake' && !this.up && Math.abs(q.x + q.d * 16 - this.x) < 12 && Math.abs(q.y - this.y) < 9) {
          this.lose('pike', 'IT HEARD YOU');
          q.st = 'back';
        }
        if (q.t > 60) ((q.st = 'back'), (q.t = 0));
      } else {
        const ex = q.hx - q.x,
          ey = q.hy - q.y,
          e = Math.hypot(ex, ey) || 1;
        q.x += (ex / e) * 0.7;
        q.y += (ey / e) * 0.7;
        q.d = Math.sign(ex) || q.d;
        if (e < 3) ((q.st = 'wait'), (q.d = q.hx < LW / 2 ? 1 : -1));
      }
    }
    for (const h of this.hooks) {
      h.t++;
      const y = h.y + Math.sin(h.t * 0.05) * 7;
      if (this.phase === 'lake' && !this.up && !h.got && Math.hypot(this.x + this.dir * 7 - h.x, this.y - y) < 9) {
        h.got = true;
        h.t = 0;
        this.fx('reel');
        this.ev('hook');
        this.bag = [];
        this.pop('TOO SMALL', this.x, this.y - 14, 8, 70);
      }
      if (h.got) {
        /* up it goes, with you on it. He has a look at you and throws you back */
        if (!this.up && this.phase === 'lake') {
          h.y = Math.max(4, h.y - 2.2);
          this.x = h.x;
          this.y = Math.max(8, h.y);
          this.vy = -1;
          if (h.y <= 6) ((this.x = clamp(this.x, this.ice[0] + 12, this.ice[1] - 12)), this.surface());
        }
        if (this.up) ((h.y = 4), (h.t = 0), (h.got = false), (h.x = this.r.i(110, LW - 110)), (this.tumble = 40));
      } else if (h.y < 100) h.y += 0.6;
    }
  }
  // ---- the picture
  draw() {
    const s = this.scr;
    s.clip();
    this.still();
    if (this.phase === 'fly' && this.pt > 60) return this.drawSouth();
    const cx = Math.round(this.cx),
      cy = Math.round(this.cy);
    for (let y = 0; y < H; y++) {
      const w = clamp(y - TOP + cy + SKY, 0, SKY + LD - 1) * LW + cx;
      s.px.set(bed!.subarray(w, w + W), y * W);
    }
    this.shaft(cx, cy);
    const j = this.jolt && !this.calm ? Math.round(Math.sin(this.t * 2) * this.jolt) : 0;
    s.ox = -cx + j;
    s.oy = TOP - cy;
    this.sheet();
    if (this.lampBend > 0 || cy > 200) this.lamp();
    if (cy > 180) {
      const sw = this.bellT > 0 ? Math.sin(this.bellT * 0.22) * (this.bellT / 120) * 5 : 0;
      bell(s, BELL.x + sw, BELL.y);
      if (this.bellAir > 0) for (let i = 0; i < 3; i++) s.dot(BELL.x - 3 + i * 3, BELL.y + 9 + (((this.t >> 4) + i) % 2), 6);
      if (this.bellT > 0) for (const k of [0, 1, 2]) s.ring(BELL.x, BELL.y + 4, 12 + (((120 - this.bellT) * 1.6 + k * 16) % 90), 5);
    }
    for (const h of this.hooks) {
      const y = h.y + (h.got ? 0 : Math.sin(h.t * 0.05) * 7);
      for (let i = 0; i < y - 4; i += 1) if (i % 3 !== 2) s.dot(h.x, i, i < 120 ? 5 : 4);
      s.mid(HOOK, h.x, y);
    }
    for (const q of this.schools)
      for (const f of q.f) {
        const F = FISH[q.k],
          sp = q.k === 0 ? SMELT[((this.t + f.ph * 9) >> 3) & 1] : F.s;
        s.mid(sp, f.x, f.y, { flip: q.vx < 0, map: shade(f.y) });
      }
    for (const q of this.pikes) {
      const up = q.st === 'strike' || (q.st === 'stare' && q.t & 8);
      s.mid(up ? JAWS : PIKE, q.x, q.y, { flip: q.d < 0, map: q.st === 'wait' ? shade(q.y + 160) : undefined });
      if (q.st === 'stare') s.text('!', q.x - 3, q.y - 16, 8);
    }
    for (const b of this.bubbles) b.r ? s.ring(b.x, b.y, b.r, 6) : s.dot(b.x, b.y, 6);
    for (const q of this.rings) if (q.r < 58) this.wave(q);
    this.bird();
    this.drawBits();
    if (this.phase === 'gone' && this.why === 'pike') this.pops = [];
    this.drawPops();
    /* the last second: it gets dark, and all there is left is you and the way up */
    if (this.last && this.phase === 'lake') {
      const k = this.last / LAST;
      s.hole(this.x, this.y - 12, 118 - 96 * k, 96 - 40 * k, 0);
    }
    if (this.bag.length && this.phase === 'lake') s.tiny(`${this.bag.length} IN ONE BREATH`, this.x, this.y - 20, 10, { mid: true });
    s.ox = s.oy = 0;
    this.front();
  }
  /** the noise you make, as a broken circle */
  private wave(q: { x: number; y: number; r: number }) {
    const n = 26;
    for (let i = 0; i < n; i++)
      if (i % 3) this.scr.dot(q.x + Math.cos((i / n) * 6.283) * q.r, q.y + Math.sin((i / n) * 6.283) * q.r, q.r < 30 ? 6 : q.r < 46 ? 5 : 4);
  }
  /** moonlight comes in where there is no ice, and that is how you find the way out */
  private shaft(cx: number, cy: number) {
    const s = this.scr,
      [a, b] = this.ice;
    if (b - a < 4) return;
    for (let y = TOP; y < H; y++) {
      const d = y - TOP + cy;
      if (d < 1 || d > 430) continue;
      const k = 13 * (1 - d / 430),
        x0 = Math.round(a + 6 + d * 0.13 - cx),
        x1 = Math.round(b - 6 + d * 0.05 - cx);
      for (let x = Math.max(0, x0); x < Math.min(W, x1); x++) {
        const edge = Math.min(1, Math.min(x - x0, x1 - x) / 12);
        if (BAYER[(y & 3) * 4 + (x & 3)] < k * edge) {
          const i = y * W + x,
            c = s.px[i];
          if (c >= 1 && c <= 4) s.px[i] = c + 1;
        }
      }
    }
  }
  /** the ice from both sides */
  private sheet() {
    const s = this.scr,
      [a, b] = this.ice;
    if (this.cy > 40) return;
    for (const [x0, x1] of [
      [0, a],
      [b, LW],
    ]) {
      const w = x1 - x0;
      if (w < 1) continue;
      s.rect(x0, -3, w, 2, 7);
      s.rect(x0, -1, w, 4, 6);
      s.rect(x0, 3, w, 2, 5);
      for (let x = Math.ceil(x0 / 9) * 9; x < x1 - 2; x += 9) {
        s.dot(x, 1, 7);
        s.rect(x + 3, 5, 2, 1 + ((x * 7) % 3), 5);
      }
      const e = x0 === 0 ? x1 : x0;
      s.rect(e - (x0 === 0 ? 3 : 0), -2, 3, 5, 7);
    }
    for (let x = Math.ceil(a); x < b; x++) if ((x + (this.t >> 3)) % 11 < 6) s.dot(x, Math.round(Math.sin(x * 0.2 + this.t * 0.05) * 0.8), 7);
    /* room enough to get off the water? */
    if (this.up && this.phase === 'lake') {
      const n = this.runway,
        ok = this.open - 24 > n && this.fed;
      if (this.run > 8) {
        const x1 = this.x + this.dir * Math.max(0, n - this.run);
        const fits = this.fed && (this.dir > 0 ? x1 < b - 11 : x1 > a + 11);
        for (let x = 0; x < Math.max(0, n - this.run); x += 6) s.rect(this.x + this.dir * x, -7, 3, 1, fits ? 12 : 8);
        if (fits) s.text('^', x1 - 4, -16, 12);
      } else if (this.fed && this.t & 32) s.tiny(ok ? 'FED. RUN AND FLY' : 'TOO NARROW TO FLY', this.x, -30, ok ? 12 : 8, { mid: true });
    }
  }
  private lamp() {
    const s = this.scr,
      b = this.lampBend,
      { x, y } = LAMP,
      f = LD - 34;
    s.rect(x + 12, y, 3, f - y, 14);
    for (let i = 0; i <= 14; i++) {
      const k = i / 14;
      s.rect(lerp(x + 12, x - b * 8, k), y - Math.sin(k * 3.1) * 7 + b * 16 * k * k, 2, 2, 14);
    }
    const hx = x - b * 8,
      hy = y + b * 16;
    s.rect(hx - 4, hy, 9, 3, 14);
    s.rect(hx - 3, hy + 3, 7, 4, b > 0.6 ? 7 : 9);
    s.rect(hx - 2, hy + 3, 5, 3, 10);
    s.mist(hx - 16, hy + 4, 33, 26, 9, 0.12 + 0.12 * b);
  }
  private bird() {
    const s = this.scr;
    if (this.phase === 'gone') {
      if (this.why === 'pike' || this.why === 'lamp') return;
      s.mid(recolour(GLIDE, '7=f,8=1,6=4'), this.x, this.y, { flip: this.dir < 0, flop: true });
      return;
    }
    const f = this.dir < 0,
      deep = !this.up && this.y > 360 ? shade(this.y - 200) : undefined;
    if (this.phase === 'fly') {
      s.mid(RUN[(this.t >> 2) & 1], this.x + this.dir * this.pt * 2.6, -8 - this.pt * this.pt * 0.025, { flip: f });
      return;
    }
    if (this.up) {
      if (this.tumble > 0) s.mid(GLIDE, this.x, -3, { flip: this.tumble & 8 ? !f : f, flop: !!(this.tumble & 4) });
      else if (this.run > 34) {
        s.mid(RUN[(this.t >> 2) & 1], this.x, -6 - Math.min(3, this.run / 40), { flip: f });
        for (let i = 0; i < 5; i++) s.dot(this.x - this.dir * (8 + i * 4), -1 - this.r.i(0, 4), 7);
      } else s.mid(FLOAT, this.x, -5 + Math.round(Math.sin(this.t * 0.05)), { flip: f });
      return;
    }
    const st = Math.abs(this.vy) > 0.42 && Math.abs(this.vy) > Math.abs(this.vx) * 0.8;
    s.mid(st ? (this.vy > 0 ? STEEP : CLIMB) : GLIDE, this.x, this.y, { flip: f, map: deep });
  }
  /** what is painted on the glass: score, air, how deep, what day it is */
  private front() {
    const s = this.scr;
    s.rect(0, 0, W, TOP, 0);
    s.text(String(this.score).padStart(6, '0'), 4, 2, 7);
    s.text(String(Math.max(this.hi, this.score)).padStart(6, '0'), W - 4, 2, 15, { end: true });
    s.tiny('BEST', W - 70, 4, 4);
    for (let i = 0; i < Math.min(5, this.lives - (this.phase === 'gone' ? 0 : 1)); i++) s.put(LIFE, 58 + i * 10, 4);
    /* the air, and the mark under which there is no way back */
    const x = 5,
      y = 66,
      h = 130,
      a = Math.round(h * clamp(this.air)),
      low = this.air < 0.22;
    s.rect(x - 1, y - 1, 9, h + 2, 0);
    s.box(x - 1, y - 1, 9, h + 2, low && this.t & 8 ? 8 : 4);
    s.rect(x + 1, y + h - a, 5, a, low ? 8 : 6);
    for (let i = 0; i < a; i += 6) s.dot(x + 2 + ((i / 6) % 3), y + h - i - ((this.t >> 2) % 6), 7);
    if (!this.up) {
      const n = y + h - Math.round(h * need(this.y));
      s.rect(x - 1, n, 9, 1, 8);
      s.poly([x + 8, n + 0.5, x + 14, n - 3, x + 14, n + 4], 8);
      /* and the one where you hang still */
      const v = y + h - Math.round(h * Math.min(1, level(this.y))),
        still = Math.abs(this.air - level(this.y)) < 0.05;
      s.rect(x + 1, v, 5, 1, 7);
      s.poly([x + 8, v + 0.5, x + 12, v - 2, x + 12, v + 3], still && this.t & 4 ? 10 : 7);
    }
    s.tiny('AIR', x - 1, y + h + 5, 6);
    /* what is in the belly, and how much of it there has to be */
    const m = this.meal,
      all = this.belly + this.bag.length;
    for (let i = 0; i < Math.max(m, Math.min(all, 26)); i++) {
      s.put(TICK, W - 10 - (i % 13) * 7 + (i >= 13 ? 3 : 0), H - 20 - Math.floor(i / 13) * 5, {
        all: i < this.belly ? (this.fed ? 12 : 10) : i < all ? 6 : 3,
      });
    }
    s.tiny(`${Math.round(this.y / 4)} FT`, 5, H - 10, 5, { on: 0 });
    const day = 20 + this.n * 3 + Math.floor((this.pt / 60) * 0.55);
    s.tiny(day > 31 ? `NOV ${day - 31}` : `OCT ${day}`, W - 5, H - 10, 5, { end: true, on: 0 });
    if (this.phase === 'lake' && this.pt < 150 && (this.pt < 110 || this.pt & 4)) {
      s.text(this.n ? 'AND ANOTHER YEAR' : 'OCTOBER', W / 2, 158, 7, { mid: true, sh: 0 });
      s.text(`EAT ${this.meal}, THEN FLY`, W / 2, 172, 10, { mid: true, sh: 0 });
      s.text('THE ICE IS COMING', W / 2, 186, 6, { mid: true, sh: 0 });
    }
    if (this.warned && this.phase === 'lake' && this.t & 16) s.text('TOO DEEP', W / 2, 40, 8, { mid: true, sh: 0 });
    if (this.phase === 'gone' && this.pt > 40) {
      s.text(this.end, W / 2, 110, 7, { mid: true, sh: 0 });
      if (this.why === 'air' || this.why === 'ice') sign(s, W / 2, 150, this.pt > 110 ? this.pop36 : this.pop36 - 1, this.pt > 110 && this.pt < 130);
    }
  }
  /** from above, for once */
  private drawSouth() {
    const s = this.scr,
      t = this.pt - 60,
      up = clamp(t / 420);
    s.clip();
    s.cls(1);
    for (let i = 0; i < 70; i++) s.dot((i * 97) % W, (i * 53 + (t >> 3)) % H, i % 4 ? 2 : 3);
    const cx = W / 2,
      cy = 176 + up * 26,
      R = 104 - up * 26;
    /* woods, the ice, and what is left of the water */
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * 6.283;
      s.poly(
        [
          cx + Math.cos(a) * (R + 7) - 5,
          cy + Math.sin(a) * (R * 0.72 + 7) + 6,
          cx + Math.cos(a) * (R + 7),
          cy + Math.sin(a) * (R * 0.72 + 7) - 8,
          cx + Math.cos(a) * (R + 7) + 5,
          cy + Math.sin(a) * (R * 0.72 + 7) + 6,
        ],
        i % 3 ? 2 : 11,
      );
    }
    s.disc(cx, cy, R, 6, R * 0.72);
    s.disc(cx, cy + 1, R - 2, 7, R * 0.72 - 2);
    s.disc(cx, cy, R * 0.8, 3, R * 0.55);
    s.disc(cx, cy, R * 0.72, 2, R * 0.49);
    s.disc(cx - R * 0.3, cy - R * 0.25, 5, 7);
    if (this.rung) {
      /* a street, another street, and a square with a church on it */
      const lit = Math.floor(t / 7),
        k = R / 104;
      TOWN.forEach(([x, y], i) => {
        if (i < lit) {
          s.rect(cx + x * k, cy + y * k, 2, 2, (this.t + i * 7) % 90 < 5 ? 9 : 10);
          if (i % 4 === 0) s.dot(cx + x * k + 3, cy + y * k + 1, 9);
        }
      });
      if (lit > 30)
        for (const [x, y, u, v] of ROADS)
          for (let i = 0; i < 24; i++) if (i % 3 === 0) s.dot(cx + lerp(x, u, i / 24) * k, cy + lerp(y, v, i / 24) * k, 4);
    }
    /* you, getting smaller */
    const x = lerp(30, 184, clamp(t / 240)),
      y = lerp(230, 60, clamp(t / 240)),
      w = lerp(15, 5, clamp(t / 240)),
      fl = Math.sin(t * 0.32) * w * 0.55;
    s.line(x - w, y - fl, x, y, 15);
    s.line(x - w, y - fl - 1, x, y - 1, 7);
    s.line(x, y, x + w, y - fl, 15);
    s.line(x, y - 1, x + w, y - fl - 1, 7);
    s.line(x, y - 2, x + 3, y - 7, 6);
    s.dot(x + 3, y - 7, 8);
    s.text('SOUTH', W / 2, 22, 7, { mid: true, k: 2, sh: 3 });
    if (t > 30) s.text(this.belly ? `${this.belly} FISH * ${100 * (this.n + 1)}` : 'HUNGRY', W / 2, 44, 10, { mid: true });
    if (this.rung) LOONLAKE.page.forEach((l, i) => t > 250 + i * 50 && s.text(l, W / 2, 252 + i * 12, i === 1 ? 10 : 7, { mid: true, sh: 0 }));
    s.tiny(String(this.score).padStart(6, '0'), W - 4, 4, 6, { end: true });
  }
  // ---- somebody else at the stick
  private aim: School | null = null;
  private how: Way | null = null;
  private stage: 'wait' | 'sink' | 'rise' | 'edge' | 'run' = 'wait';
  private wait = 0;
  private since = 0;
  private plan = pad();
  think(k: number): Pad {
    this.since++;
    if (this.wait-- > 0) return this.plan;
    this.wait = Math.round(11 - 8 * k + this.r() * 4);
    return (this.plan = this.decide(k));
  }
  private decide(k: number): Pad {
    if (this.phase !== 'lake') return ((this.stage = 'wait'), (this.aim = null), pad());
    const mid = (this.ice[0] + this.ice[1]) / 2,
      inside = (x: number, m = 14) => x > this.ice[0] + m && x < this.ice[1] - m;
    if (this.up) {
      if (this.stage !== 'edge' && this.stage !== 'run') this.stage = 'wait';
      if (this.tumble > 0) return ((this.stage = 'wait'), pad());
      /* time to go? */
      const spare = this.open - 24 - this.runway;
      if (this.stage === 'wait' && this.fed && spare > 0 && spare < 60 + (1 - k) * 60) this.stage = 'edge';
      if (this.stage === 'edge') {
        const e = mid < this.x ? this.ice[1] - 13 : this.ice[0] + 13;
        if (Math.abs(this.x - e) < 8 && Math.abs(this.vx) < 0.5) this.stage = 'run';
        else return pad(Math.sign(e - this.x) * (Math.abs(e - this.x) < 26 && Math.abs(this.vx) > 0.7 ? 0 : 1), 0);
      }
      if (this.stage === 'run') {
        if (spare < 0 && this.run < 10) this.stage = 'wait';
        else return pad(this.run > 6 ? this.dir : Math.sign(mid - this.x), 0);
      }
      if (this.air < (k < 0.45 ? 0.62 + 0.2 * k : 0.98)) return pad();
      /* somebody new looks at what is right under him. Then he looks further down */
      const most = k < 0.3 ? 0 : k < 0.7 ? 1 : 3,
        worth = (q: School) => {
          const w = way(q.y);
          if (!w) return 0;
          /* how many of them you will get, if you are honest */
          const n = Math.min(q.f.length, [2.1, 1.2, 1, 1.2][q.k] + [1.5, 1.1, 0.8, 0.8][q.k] * k),
            risk = this.pikes.some((e) => Math.hypot(e.hx - q.x, e.hy - q.y) < 120) ? 0.5 - 0.48 * k : 1;
          return (
            (FISH[q.k].pt * n * n * risk * (q.fear > 0 ? 0.3 : 1) * (inside(q.x, -30) ? 1 : 0.1)) /
            (w.t + q.y * 1.1 + Math.abs(q.x - this.x) * 0.9 + 120)
          );
        };
      if (!this.aim || !this.schools.includes(this.aim) || this.pt % 90 < 12)
        this.aim = this.schools.filter((q) => q.k <= most && way(q.y)).sort((a, b) => worth(b) - worth(a))[0] || null;
      if (!this.aim) return pad();
      this.how = k < 0.45 && this.aim.y < 165 ? { out: 46, swim: 0, t: this.aim.y / 0.8, air: 0.5 } : way(this.aim.y)!;
      /* where they will be by the time you are down there */
      const there = this.aim.x + this.aim.vx * this.how.t * Math.min(1, k * 2),
        /* from the side, so that you glide through all of them and not past one */
        off = k > 0.3 && this.how.swim > 20 ? 46 * (there > LW / 2 ? -1 : 1) : 0,
        x = clamp(there + off, 30, LW - 30),
        dx = x - this.x;
      if (Math.abs(dx) > 9 && inside(this.x + Math.sign(dx) * 12)) return pad(Math.sign(dx), 0);
      this.stage = 'sink';
      this.since = 0;
      return pad(0, 0, true);
    }
    const q = this.aim,
      w = this.how,
      /* how sure you want to be of getting home */
      safe = this.air - need(this.y) - (0.035 + 0.045 * k + (this.r() - 0.8) * (1 - k) * 0.22);
    /* here it comes, and it cannot turn: out of the way, across its nose */
    const e = this.pikes.find((e) => e.st === 'strike' && e.vx * (this.x - e.x) + e.vy * (this.y - e.y) > 0);
    if (e && k > 0.4) {
      const l = Math.hypot(e.vx, e.vy) || 1,
        c = (e.vx * (this.y - e.y) - e.vy * (this.x - e.x)) / l,
        d = c > 4 ? 1 : c < -4 ? -1 : e.vx > 0 ? -1 : 1;
      return pad((-e.vy / l) * d, (e.vx / l) * d);
    }
    /* it is listening. Not a move */
    if (k > 0.25 && safe > -0.02 && this.pikes.some((e) => e.st === 'stare' && Math.hypot(e.x - this.x, e.y - this.y) < 134)) return pad();
    if (safe < 0 || !q || !w || !q.f.length || this.y > q.y + 12 + 16 * k) this.stage = 'rise';
    if (this.stage === 'rise') {
      const dx = mid - this.x,
        side = Math.abs(dx) > Math.max(9, this.open / 2 - 24) ? Math.sign(dx) : 0;
      /* going up by itself: no need to tell everybody */
      if (this.vy < -1 && !side && k > 0.3) return pad();
      return pad(side * 0.8, -1);
    }
    const dy = q!.y - this.y,
      dx = q!.x + (q!.vx * Math.max(0, dy)) / Math.max(0.6, this.vy) - this.x,
      far = Math.hypot(dx, dy) > 66;
    if (this.since < w!.out) return pad(0, 0, true);
    if (far && this.since < w!.out + w!.swim) return pad(Math.abs(dx) > 14 ? Math.sign(dx) * 0.7 : 0, 1);
    if (k > 0.45 && !far) {
      /* among them: hang still, and go from one to the next with single strokes */
      const f = q!.f.reduce((a, b) => (Math.hypot(b.x - this.x, b.y - this.y) < Math.hypot(a.x - this.x, a.y - this.y) ? b : a)),
        fx = f.x - this.x - this.dir * 5,
        want = clamp((f.y - this.y) * 0.05, -0.6, 0.8);
      this.wait = 4;
      if (this.vy < want - 0.35 && safe > 0.06) return pad(0, 0, true);
      if (this.noise > 0.1) return pad();
      if (this.vy > want + 0.4) return pad(Math.abs(fx) > 8 ? Math.sign(fx) : 0, -1);
      return pad(Math.abs(fx) > 7 && Math.abs(this.vx) < 0.5 ? Math.sign(fx) : 0, 0);
    }
    /* it does not go down any more: breathe out a little */
    if (this.vy < 0.35 && this.air > 0.3) return pad(0, 0, true);
    /* a touch to the side, and only when it is quiet again after the last one */
    if (Math.abs(dx) > 8 && (far || this.noise < 0.12)) return pad(Math.sign(dx), 0);
    return pad();
  }
}
/** the deeper, the less is left of any colour */
const SHADES = [0, 1, 2].map((k) =>
  Uint8Array.from({ length: 16 }, (_, c) => {
    if (c === 8 || c === 10) return c;
    const down: Record<number, number[]> = {
      7: [7, 6, 5],
      6: [6, 5, 4],
      15: [15, 5, 4],
      12: [12, 11, 4],
      11: [11, 4, 3],
      13: [13, 5, 4],
      14: [14, 4, 3],
      9: [9, 9, 14],
    };
    return down[c]?.[k] ?? c;
  }),
);
const shade = (d: number) => SHADES[d < 170 ? 0 : d < 360 ? 1 : 2];
/** where the houses were, from above */
const ROADS = [
  [-66, 6, 66, -4],
  [-34, -30, -30, 34],
  [22, -34, 30, 32],
  [-30, 28, 30, 30],
];
const TOWN: [number, number][] = [];
for (const [x, y, u, v] of ROADS)
  for (let i = 1; i < 11; i++)
    for (const s of [-1, 1]) {
      const n = Math.hypot(u - x, v - y),
        px = lerp(x, u, i / 11) - ((v - y) / n) * 6 * s,
        py = lerp(y, v, i / 11) + ((u - x) / n) * 6 * s;
      if ((i * 7 + s * 3 + x) % 5 && Math.hypot(px / 70, py / 46) < 1) TOWN.push([Math.round(px), Math.round(py)]);
    }
TOWN.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
function bell(s: Screen, x: number, y: number) {
  s.rect(x - 1, y - 9, 3, 3, 14);
  s.rect(x - 3, y - 6, 7, 3, 9);
  s.rect(x - 4, y - 3, 9, 6, 9);
  s.rect(x - 5, y + 3, 11, 3, 9);
  s.rect(x - 6, y + 6, 13, 2, 10);
  s.rect(x - 3, y - 5, 1, 9, 10);
}
/** the one at the edge of town */
function sign(s: Screen, x: number, y: number, n: number, hot: boolean) {
  s.rect(x - 24, y, 48, 30, 14);
  s.rect(x - 22, y + 2, 44, 26, 13);
  s.rect(x - 2, y + 30, 4, 14, 14);
  s.text('POP.', x, y + 5, 14, { mid: true });
  s.text(String(n), x, y + 17, hot ? 8 : 14, { mid: true });
}
function lakebed(): Uint8Array {
  const D = SKY + LD,
    o = new Uint8Array(LW * D),
    at = (x: number, y: number, c: number) => {
      x |= 0;
      y |= 0;
      if (x >= 0 && x < LW && y >= -SKY && y < LD) o[(y + SKY) * LW + x] = c;
    },
    rect = (x: number, y: number, w: number, h: number, c: number) => {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) at(x + i, y + j, c);
    };
  let z = 77;
  const r = () => ((z = (z * 1103515245 + 12345) & 0x7fffffff), z / 0x7fffffff);
  /* the sky, and the woods on the other side */
  for (let y = -SKY; y < 0; y++)
    for (let x = 0; x < LW; x++) {
      const k = (y + SKY) / SKY;
      at(x, y, k * 34 - 18 > BAYER[(y & 3) * 4 + (x & 3)] ? 3 : 2);
    }
  for (let i = 0; i < 80; i++) at(r() * LW, -SKY + r() * 60, r() < 0.3 ? 7 : 5);
  for (let y = -12; y <= 12; y++)
    for (let x = -12; x <= 12; x++)
      if (x * x + y * y < 130)
        at(250 + x, -58 + y, (x + 5) ** 2 + (y + 2) ** 2 < 10 || (x - 3) ** 2 + (y - 6) ** 2 < 7 || (x + 1) ** 2 + (y + 8) ** 2 < 3 ? 6 : 7);
  for (let i = 0; i < 90; i++) {
    const x = r() * LW,
      h = 8 + r() * 15;
    for (let j = 0; j < h; j++) rect(x - (j / h) * 4.5, -h + j - 1, (j / h) * 9 + 1, 1, 1);
  }
  for (const [x, c] of [
    [40, 9],
    [66, 10],
    [312, 9],
    [340, 10],
    [356, 9],
  ]) {
    rect(x - 5, -10, 12, 9, 0);
    for (let j = 0; j < 5; j++) rect(x - 7 + j, -10 - j, 16 - j * 2, 1, 0);
    rect(x, -7, 2, 3, c);
  }
  /* water, in five blues and then none */
  for (let y = 0; y < LD; y++)
    for (let x = 0; x < LW; x++) {
      const k = 3.6 * Math.pow(1 - y / LD, 1.7) + (BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.5) * 0.9;
      at(x, y, clamp(Math.round(k), 0, 4) <= 0 ? 1 : clamp(Math.round(k) + (y < 14 ? 1 : 0), 1, 4));
    }
  /* the street and the houses on it. Drawn before the mud, so that some of them stand in it */
  const f = LD - 34,
    house = (x: number, w: number, h: number, roof: number, lit = false) => {
      rect(x, f - h, w, h + 20, 2);
      rect(x + 1, f - h + 1, 1, h, 3);
      for (let j = 0; j < roof; j++) rect(x - 4 + (j * (w + 8)) / 2 / roof, f - h - j, w + 8 - (j * (w + 8)) / roof, 1, j % 3 ? 2 : 3);
      rect(x + w * 0.7, f - h - roof - 2, 6, roof, 2);
      rect(x + w * 0.7, f - h - roof - 3, 6, 1, 4);
      for (let i = 5; i < w - 8; i += 14)
        for (let j = 7; j < h - 10; j += 18) {
          rect(x + i, f - h + j, 7, 9, lit && i < 8 && j < 10 ? 9 : 0);
          rect(x + i + 3, f - h + j, 1, 9, 2);
        }
      rect(x + w / 2 - 4, f - 15, 8, 15, 0);
    };
  house(66, 34, 46, 18);
  house(138, 40, 58, 20);
  house(184, 26, 40, 14);
  house(292, 36, 50, 18);
  /* the church: only the frame of the belfry is left at the top, with the bell in it */
  rect(222, f - 62, 60, 82, 2);
  for (let j = 0; j < 26; j++) rect(218 + j * 1.3, f - 62 - j, 68 - j * 2.6, 1, j % 3 ? 2 : 3);
  rect(236, f - 128, 4, 68, 3);
  rect(264, f - 128, 4, 68, 3);
  rect(234, f - 130, 36, 3, 3);
  for (let j = 0; j < 34; j++) rect(235 + j * 0.5, f - 131 - j, 34 - j, 1, 2);
  rect(251, f - 176, 2, 12, 4);
  rect(248, f - 173, 8, 2, 4);
  for (const x of [230, 262]) for (let j = 0; j < 20; j++) rect(x + (j > 14 ? 0 : 1), f - 40 + j, 9, 1, 0);
  /* lamps that are not lit, and wires */
  for (const x of [58, 180, 288]) {
    rect(x, f - 40, 2, 42, 3);
    rect(x - 7, f - 41, 8, 2, 3);
    rect(x - 8, f - 39, 4, 3, 2);
  }
  /* mud and stones, weed on the shallow sides, sunken trees */
  for (let x = 0; x < LW; x++) {
    const b = Math.round(BED(x));
    for (let y = b; y < LD; y++) {
      const near = y - b;
      at(x, y, near < 2 ? 4 : near < 5 && (x + y) % 2 ? 3 : y < 220 ? (r() < 0.06 ? 3 : 2) : r() < 0.04 ? 2 : 1);
    }
    if (b < 330 && r() < 0.4) {
      const h = 10 + r() * 34,
        q = r() * 6;
      for (let j = 0; j < h; j++) at(x + Math.sin(j * 0.2 + q) * 2.5, b - j, b < 170 ? (j % 3 ? 11 : 12) : j % 3 ? 4 : 11);
    }
  }
  for (const [x, h] of [
    [104, 60],
    [300, 74],
    [316, 48],
  ]) {
    const b = BED(x);
    rect(x, b - h, 3, h, 2);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 12; j++) at(x + 1 + (i % 2 ? j : -j), b - h + 6 + i * 8 - j * 0.7, 2);
  }
  /* the sign at the edge of town */
  rect(208, f - 26, 14, 10, 13);
  rect(210, f - 24, 10, 1, 14);
  rect(212, f - 21, 6, 1, 14);
  rect(214, f - 16, 2, 18, 14);
  return o;
}
export const LOONLAKE: Cart = {
  id: 'loonlake',
  name: 'Loon Dive',
  W,
  H,
  ink: INK,
  ui: [1, 7, 9, 5],
  sky: [3, 2, 1, 1],
  best: 'THE DEEPEST',
  make: (seed, short) => new LoonDive(seed, short),
  stick: 'Swim',
  button: 'Hold: breathe out',
  card: [
    'Breathe out to sink. It is all the air you have.',
    'Fish hear you swim. They do not hear you sink.',
    'Level with the white mark you hang still.',
    'Turn back before your air is down to the red one.',
    'Leave the lake before the ice closes.',
  ],
  page: ['SHE DREAMS ABOUT A TOWN', 'WITH WATER ON IT.'],
  title: (s, t) => {
    bed ??= lakebed();
    const cy = Math.round(-60 + Math.min(1, t / 420) * 150);
    for (let y = 0; y < H; y++) {
      const w = clamp(y + cy + SKY - 24, 0, SKY + LD - 1) * LW + 80;
      s.px.set(bed.subarray(w, w + W), y * W);
    }
    s.text('LOON', W / 2, 46, 7, { mid: true, k: 4, sh: 4 });
    /* the second word has gone down a little */
    const d = Math.min(14, t / 12);
    s.text('DIVE', W / 2, 86 + d, t < 40 ? 7 : 6, { mid: true, k: 4, sh: 3 });
    for (let i = 0; i < 12; i++) {
      const q = (t * 0.6 + i * 31) % 150;
      s.dot(70 + ((i * 37) % 90) + Math.sin(q * 0.1 + i) * 2, 126 + d - q * 0.5, 6);
    }
    const k = (t % 420) / 420;
    s.mid(k < 0.55 ? STEEP : GLIDE, 60 + k * 120, 150 + k * 70);
  },
  how: (s, t) => {
    s.cls(2);
    s.text('A FULL BIRD FLOATS', W / 2, 30, 7, { mid: true });
    s.mid(FLOAT, W / 2, 52 + Math.round(Math.sin(t * 0.05)));
    s.rect(60, 57, 104, 1, 6);
    s.text('BREATHE OUT TO SINK', W / 2, 76, 7, { mid: true });
    const q = (t % 150) / 150;
    s.mid(STEEP, W / 2, 104 + q * 14);
    for (let i = 0; i < 5; i++) s.ring(W / 2 + 9 + (i % 2) * 6, 108 - ((t * 0.7 + i * 9) % 30) + q * 14, 1 + (i % 2), 6);
    s.text('FISH HEAR YOU SWIM', W / 2, 142, 10, { mid: true });
    s.text('NOT WHEN YOU SINK', W / 2, 154, 10, { mid: true });
    for (let i = 0; i < 5; i++) s.mid(SMELT[(t >> 3) & 1], 88 + i * 11, 172 + (i % 2) * 6);
    s.text('BE GONE BEFORE', W / 2, 198, 7, { mid: true });
    s.text('THE ICE CLOSES', W / 2, 210, 7, { mid: true });
    const w = 60 - 34 * ((t % 200) / 200);
    s.rect(24, 232, W / 2 - 24 - w, 5, 7);
    s.rect(W / 2 + w, 232, W / 2 - 24 - w, 5, 7);
    s.mid(RUN[(t >> 2) & 1], W / 2, 226);
  },
};
