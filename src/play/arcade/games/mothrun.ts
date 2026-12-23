// MOTH RUN. You are a sixty-watt bulb. Moths fly to whatever looks brightest from where they are: you, the porch, the thing that is not a lamp.
// You cannot be hurt and they can. Four on the glass is fine, five is dark. The best move in the game is to switch yourself off.
import { clamp, Game, near, pad, pool, type Cart, type Dice, type Pad } from '../game';
import { recolour, spr, sprs, type Screen } from '../screen';
const W = 224,
  H = 288,
  TOP = 18,
  LOW = 275;
const INK = ['#000', '#012', '#024', '#147', '#341', '#562', '#8a3', '#521', '#a62', '#e94', '#fd8', '#ffe', '#5cf', '#b9a', '#d34', '#887'];
/** what each colour looks like by moonlight */
const DARK = Uint8Array.from([0, 1, 2, 3, 1, 2, 2, 1, 2, 3, 3, 3, 3, 3, 2, 2]);
const BULB = spr(`
...aaa...
.aabbbaa.
.abbbbba.
aabb9bbaa
aab9b9baa
aab9b9baa
.abb9bba.
.aabbbaa.
..aabaa..
..fffff..
..7f7f7..
..fffff..
...777...`),
  OFF = recolour(BULB, 'a=3,b=1,9=e,f=3,7=2'),
  LIFE = spr(`
.aaa.
ababa
aa9aa
.aba.
.fff.
.7f7.`),
  MOTH = sprs(`
d.....d|.......|.......|.......
dad.dad|daa.aad|...7...|daa.aad
.dabad.|.dabad.|.dabad.|.dabad.
..dbd..|..dbd..|.dabad.|..dbd..
...7...|...7...|.d.7.d.|...7...`),
  DIM = MOTH.map((m) => recolour(m, 'a=3,b=c,d=3,7=2')),
  /** beside itself */
  WILD = MOTH.map((m) => recolour(m, 'd=e,a=b')),
  TICK = spr(`
d...d
dd.dd
.dbd.`),
  BAT = sprs(`
f...........f|.....f.f.....
ff...f.f...ff|.....fff.....
fff..fff..fff|..fffefefff..
.ffffefeffff.|.fffffffffff.
..fffffffff..|fff..fff..fff
...f..f..f...|ff....f....ff`),
  SPIDER = spr(`
7.7.7
.777.
77e77
.777.
7.7.7`),
  LOON = spr(`
..00....
.00e0...
9900....
..b00...
..00b0b0
..0b0b00
...bbbb.
....f...
....f...
....f...`);
type Kind = 'porch' | 'zap' | 'street' | 'wrong' | 'car';
interface Light {
  x: number;
  y: number;
  /** how bright, and from how far it can be seen */
  i: number;
  see: number;
  /** this near and a moth is there */
  r: number;
  kind: Kind;
  /** how the post is bending (the wrong one) */
  bend: number;
  hot: number;
  steps: number;
}
interface Moth {
  x: number;
  y: number;
  vx: number;
  vy: number;
  st: 'rest' | 'wake' | 'fly' | 'cling' | 'web' | 'home' | 'gone';
  ph: number;
  /** ticks until it notices anything again */
  daze: number;
  lost: number;
  to: Light | 'you' | null;
  t: number;
  /** cannot be caught in a web again so soon */
  free: number;
  /** 0 to 1: how worked up it is. The longer it has been after you, the faster it flies, and only the dark calms it down */
  hot: number;
}
interface Web {
  x: number;
  y: number;
  r: number;
  a: number;
  m: Moth | null;
  spider: number;
}
interface Bat {
  x: number;
  y: number;
  vx: number;
  vy: number;
  d: number;
  t: number;
  got: boolean;
  wait: number;
}
interface Car {
  x: number;
  d: number;
  v: number;
  c: number;
  light: Light;
}
interface Yard {
  /** how they sleep: groups of so many together */
  sleep: number[];
  need: number;
  /** pixels a tick */
  sp: number;
  night: number;
  web?: number;
  zap?: number;
  bat?: number;
  road?: number;
  wrong?: number;
}
const moth = (x: number, y: number, r: Dice): Moth => ({
  x,
  y,
  vx: 0,
  vy: 0,
  st: 'rest',
  ph: r() * 6,
  daze: 0,
  lost: 0,
  to: null,
  t: r.i(0, 40),
  free: 0,
  hot: 0,
});
/* one new thing a night, and then all of them at once */
const YARDS: Yard[] = [
  { sleep: [1, 1, 2, 2], need: 3, sp: 1, night: 36 },
  { sleep: [4, 2, 3], need: 5, sp: 1.08, night: 36, web: 1 },
  { sleep: [2, 5, 3], need: 6, sp: 1.14, night: 36, zap: 1 },
  { sleep: [3, 4, 1, 3], need: 7, sp: 1.2, night: 36, bat: 1, web: 1 },
  { sleep: [2, 3, 3, 3], need: 7, sp: 1.25, night: 36, road: 1 },
  { sleep: [5, 1, 2, 4], need: 8, sp: 1.3, night: 34, zap: 2 },
  { sleep: [3, 3, 3, 3], need: 8, sp: 1.35, night: 34, wrong: 1 },
  { sleep: [4, 3, 2, 4], need: 9, sp: 1.4, night: 34, wrong: 1, road: 1 },
  { sleep: [6, 2, 2, 4], need: 10, sp: 1.45, night: 32, wrong: 1, bat: 1, zap: 1, web: 1 },
];
const SMOTHER = 5;
export class MothRun extends Game {
  n = 0;
  phase: 'yard' | 'done' | 'smash' | 'last' = 'yard';
  pt = 0;
  /** you */
  x = W / 2;
  y = 220;
  vx = 0;
  vy = 0;
  on = true;
  dark = 0;
  pop_ = 0;
  glass: Moth[] = [];
  moths: Moth[] = [];
  lights: Light[] = [];
  webs: Web[] = [];
  bats: Bat[] = [];
  cars: Car[] = [];
  need = 0;
  home = 0;
  gone = 0;
  /** all of them, all night */
  total = 0;
  night = 0;
  chain = 0;
  chainT = 0;
  road = 0;
  hx = 60;
  hw = 104;
  y_: Yard = YARDS[0];
  lit = new Uint8Array(W * H);
  dim = new Uint8Array(W * H);
  iris = 0;
  /** the last page */
  windows: { x: number; y: number; on: number }[] = [];
  risen = 0;
  constructor(seed = 1, short = false) {
    super(W, H, INK, seed, short);
    this.yard();
  }
  // ---- a new yard
  private yard() {
    const r = this.r,
      n = this.n,
      Y = (this.y_ =
        n < YARDS.length
          ? YARDS[n]
          : {
              ...YARDS[4 + ((n - YARDS.length) % 5)],
              sp: Math.min(1.9, 1.45 + 0.05 * (n - YARDS.length + 1)),
              night: Math.max(20, 31 - 1.5 * (n - YARDS.length)),
              wrong: 1,
              bat: 2,
            });
    this.phase = 'yard';
    this.pt = 0;
    this.moths = [];
    this.lights = [];
    this.webs = [];
    this.bats = [];
    this.cars = [];
    this.glass = [];
    this.home = this.gone = this.chain = 0;
    this.need = Y.need;
    this.night = Y.night * 60;
    this.road = Y.road ? 168 : 0;
    this.hw = 100;
    this.hx = n === 0 ? 62 : r.pick([14, 62, 110]);
    this.paint();
    const px = this.hx + this.hw / 2 + 15,
      light = (x: number, y: number, kind: Kind, i: number, see: number, R: number): Light => {
        const l: Light = { x, y, i, see, r: R, kind, bend: 0, hot: 0, steps: 0 };
        this.lights.push(l);
        return l;
      };
    light(px, 57, 'porch', 1.2, 96, 9);
    const spots: [number, number][] = [[px, 57]],
      place = (d: number, y0 = 96, y1 = LOW - 34): [number, number] => {
        for (let k = 0; ; k++) {
          const x = r.i(26, W - 26),
            y = r.i(y0, y1);
          if (this.road && y > this.road - 14 && y < this.road + 36) continue;
          if (k > 60 || spots.every(([a, b]) => Math.hypot(a - x, b - y) > d)) {
            spots.push([x, y]);
            return [x, y];
          }
        }
      };
    if (Y.wrong) {
      /* on the other side of the yard from the porch, a little nearer to you: it wants to be taken for home */
      const x = px > W / 2 ? r.i(34, 60) : r.i(W - 60, W - 34);
      spots.push([x, 104]);
      light(x, 104, 'wrong', 1.5, 112, 9);
    }
    if (Y.road) light(px > W / 2 ? 30 : W - 30, 140, 'street', 1, 60, 0);
    for (let k = 0; k < (Y.zap || 0); k++) light(...place(62, 110, 214), 'zap', 1.35, 72, 8);
    for (let k = 0; k < (Y.web || 0) + (n > 4 ? 1 : 0); k++) {
      const [x, y] = place(46, 100, 210);
      this.webs.push({ x, y, r: 13, a: r() * 3, m: null, spider: 0 });
    }
    this.x = W / 2;
    this.y = LOW - 34;
    this.vx = this.vy = 0;
    this.on = true;
    Y.sleep.forEach((m, k) => {
      /* the first two sleep on the way to the porch, so that nobody has to be told anything */
      const [x, y] = n === 0 && k < 2 ? [this.x + (k ? 20 : -16), this.y - 52 - k * 34] : place(m > 3 ? 44 : 32, 100);
      for (let i = 0; i < m; i++) {
        const a = (i / m) * 6.28 + k,
          d = m > 1 ? 7 + m * 2 : 0;
        this.moths.push(moth(clamp(x + Math.cos(a) * d, 8, W - 8), clamp(y + Math.sin(a) * d, 86, LOW - 12), r));
      }
    });
    this.fx('yard', 1 + Math.min(n, 10) * 0.03);
  }
  /** the yard by lamplight, and the same by moonlight */
  private paint() {
    const s = this.scr,
      r = this.r;
    s.clip();
    s.ox = s.oy = 0;
    s.cls(4);
    for (let i = 0; i < 1500; i++) s.dot(r.i(0, W), r.i(TOP, LOW), 5);
    for (let i = 0; i < 90; i++) {
      const x = r.i(4, W - 4),
        y = r.i(TOP + 40, LOW - 4);
      s.dot(x, y, 6);
      s.dot(x - 1, y - 1, 6);
      s.dot(x + 1, y - 1, 6);
    }
    const hx = this.hx,
      hw = this.hw,
      mx = hx + hw / 2;
    /* the path from the step to the gate */
    for (let y = 80, x = mx; y < LOW; y += 11) {
      x += (W / 2 - x) * 0.09;
      if (this.road && y > this.road - 6 && y < this.road + 26) continue;
      s.disc(x + (y % 2 ? 2 : -2), y, 6, 15, 3);
      s.rect(x - 3, y + 2, 6, 1, 7);
    }
    if (this.road) {
      s.rect(0, this.road, W, 24, 15);
      for (let i = 0; i < 260; i++) s.dot(r.i(0, W), r.i(this.road, this.road + 23), r() < 0.5 ? 7 : 13);
      for (let x = 4; x < W; x += 22) s.rect(x, this.road + 11, 10, 2, 10);
      s.rect(0, this.road - 2, W, 2, 11);
      s.rect(0, this.road + 24, W, 2, 11);
    }
    /* things people leave in a yard */
    const taken: number[][] = [
        [hx - 6, TOP, hw + 12, 74],
        [W / 2 - 14, 84, 28, 200],
      ],
      fit = (w: number, h: number): [number, number] | null => {
        for (let k = 0; k < 50; k++) {
          const x = r.i(8, W - 8 - w),
            y = r.i(TOP + 8, LOW - 10 - h);
          if (this.road && y + h > this.road - 5 && y < this.road + 30) continue;
          if (taken.every(([a, b, c, d]) => x + w < a || a + c < x || y + h < b || b + d < y)) {
            taken.push([x, y, w, h]);
            return [x, y];
          }
        }
        return null;
      };
    const things: [number, number, (x: number, y: number) => void][] = [
      [30, 30, (x, y) => this.tree(x + 15, y + 14, 14)],
      [34, 34, (x, y) => this.tree(x + 17, y + 16, 16)],
      [
        28,
        20,
        (x, y) => (s.disc(x + 14, y + 10, 14, 14, 9), s.disc(x + 14, y + 9, 12, 12, 7), s.rect(x + 7, y + 6, 6, 1, 11), s.disc(x + 18, y + 10, 2, 9)),
      ],
      [
        30,
        22,
        (x, y) => {
          s.rect(x, y, 30, 22, 8);
          s.rect(x + 2, y + 2, 26, 18, 10);
          for (let i = 0; i < 40; i++) s.dot(x + r.i(2, 27), y + r.i(2, 19), 9);
          s.rect(x + 18, y + 6, 5, 6, 14);
          s.disc(x + 9, y + 13, 4, 9);
        },
      ],
      [
        38,
        28,
        (x, y) => {
          s.rect(x + 2, y + 24, 36, 3, 7);
          for (const u of [0, 35]) (s.line(x + u + 1, y, x + u - 2, y + 25, 14), s.line(x + u + 1, y, x + u + 4, y + 25, 14));
          s.rect(x + 1, y, 36, 2, 14);
          for (const u of [11, 24])
            (s.line(x + u, y + 2, x + u - 1, y + 17, 15), s.line(x + u + 5, y + 2, x + u + 4, y + 17, 15), s.rect(x + u - 2, y + 17, 8, 2, 8));
        },
      ],
      [
        22,
        22,
        (x, y) => {
          s.rect(x + 2, y + 9, 18, 13, 8);
          s.poly([x - 1, y + 11, x + 11, y, x + 23, y + 11], 14);
          s.rect(x + 8, y + 13, 7, 9, 0);
          s.rect(x + 7, y + 6, 8, 2, 11);
        },
      ],
      [
        30,
        14,
        (x, y) => {
          s.ring(x + 7, y + 8, 5, 11);
          s.ring(x + 23, y + 7, 5, 11);
          s.line(x + 7, y + 8, x + 14, y + 3, 14);
          s.line(x + 14, y + 3, x + 21, y + 2, 14);
          s.line(x + 14, y + 9, x + 21, y + 2, 14);
          s.line(x + 7, y + 8, x + 14, y + 9, 14);
          s.line(x + 21, y, x + 23, y + 7, 14);
          s.rect(x + 11, y + 1, 5, 2, 7);
        },
      ],
      [
        46,
        24,
        (x, y) => {
          for (const u of [0, 44]) (s.rect(x + u, y, 2, 23, 7), s.rect(x + u - 3, y, 8, 2, 7));
          s.rect(x + 1, y + 2, 44, 1, 15);
          s.rect(x + 5, y + 3, 14, 16, 11);
          s.rect(x + 5, y + 17, 14, 2, 13);
          s.rect(x + 22, y + 3, 9, 11, 12);
          s.rect(x + 34, y + 3, 4, 9, 14);
          s.rect(x + 39, y + 3, 4, 9, 14);
        },
      ],
      [
        34,
        24,
        (x, y) => {
          for (let i = 0; i < 4; i++) {
            s.rect(x, y + i * 6, 34, 4, 7);
            for (let u = 2; u < 32; u += 5) (s.disc(x + u + 1, y + i * 6, 2, 6), i % 2 && s.dot(x + u + 2, y + i * 6, 14));
          }
        },
      ],
      [
        14,
        16,
        (x, y) => {
          for (let i = 0; i < 6; i++) s.rect(x + i * 2, y, 2, 9, i % 2 ? 11 : 14);
          s.rect(x - 1, y + 9, 14, 3, 11);
          s.rect(x, y + 12, 1, 4, 15);
          s.rect(x + 11, y + 12, 1, 4, 15);
        },
      ],
      [
        14,
        14,
        (x, y) => (
          s.disc(x + 7, y + 7, 7, 4),
          s.disc(x + 6, y + 6, 6, 5),
          s.disc(x + 5, y + 5, 3, 6),
          s.dot(x + 9, y + 6, 14),
          s.dot(x + 5, y + 9, 14)
        ),
      ],
    ];
    r.shuffle(things);
    let k = 0;
    for (const [w, h, f] of things) {
      if (k > 6) break;
      const at = fit(w, h);
      if (at) (f(...at), k++);
    }
    /* the one that turns up where it does not belong */
    if (this.n === 3) {
      const at = fit(10, 12);
      if (at) s.put(LOON, at[0], at[1]);
    }
    /* the fence */
    for (let x = 0; x < W; x += 5) {
      s.rect(x, LOW - 7, 3, 8, 11);
      s.dot(x + 1, LOW - 8, 11);
    }
    s.rect(0, LOW - 5, W, 1, 15);
    s.rect(0, LOW - 2, W, 1, 15);
    for (const x of [1, W - 3]) {
      s.rect(x, TOP, 2, LOW - TOP, 11);
      for (let y = TOP; y < LOW; y += 16) s.rect(x - 1, y, 4, 4, 11);
    }
    this.house(hx, TOP, hw);
    this.lit.set(s.px);
    for (let i = 0; i < s.px.length; i++) this.dim[i] = DARK[s.px[i]];
  }
  private tree(x: number, y: number, r: number) {
    const s = this.scr,
      q = this.r;
    s.disc(x + 3, y + 4, r, 7);
    s.disc(x, y, r, 4);
    s.disc(x - 1, y - 1, r - 2, 5);
    for (let i = 0; i < r * 6; i++) {
      const a = q() * 6.28,
        d = Math.sqrt(q()) * (r - 3);
      s.rect(x - 2 + Math.cos(a) * d, y - 3 + Math.sin(a) * d, 2, 1, a > 2.6 && a < 5.6 ? 6 : 4);
    }
  }
  private house(x: number, y: number, w: number) {
    const s = this.scr,
      m = x + w / 2;
    s.rect(x + 3, y + 56, w, 6, 7);
    s.rect(x, y + 24, w, 34, 11);
    for (let j = 27; j < 58; j += 4) s.rect(x, y + j, w, 1, 15);
    s.rect(x - 4, y, w + 8, 26, 8);
    for (let j = 0; j < 26; j += 5) {
      s.rect(x - 4, y + j + 4, w + 8, 1, 7);
      for (let i = (j / 5) % 2 ? 0 : 5; i < w + 8; i += 10) s.rect(x - 4 + i, y + j, 1, 4, 7);
    }
    s.rect(x - 4, y, w + 8, 1, 10);
    s.rect(x + 12, y + 3, 10, 12, 14);
    s.rect(x + 11, y + 2, 12, 2, 7);
    for (const u of [10, w - 26]) {
      s.rect(x + u - 1, y + 32, 18, 16, 7);
      s.rect(x + u, y + 33, 16, 14, 13);
      s.rect(x + u + 1, y + 34, 6, 12, 2);
      s.rect(x + u + 9, y + 34, 6, 12, 2);
      s.rect(x + u - 2, y + 48, 20, 2, 11);
      s.rect(x + u, y + 50, 16, 2, 14);
    }
    s.rect(m - 7, y + 34, 14, 24, 14);
    s.rect(m - 5, y + 37, 10, 8, 2);
    s.rect(m + 3, y + 48, 2, 2, 10);
    s.rect(m - 22, y + 27, 44, 5, 7);
    s.rect(m - 23, y + 26, 46, 2, 8);
    s.rect(m - 20, y + 32, 2, 27, 11);
    s.rect(m + 19, y + 32, 2, 27, 11);
    s.rect(m - 20, y + 58, 41, 4, 15);
    s.rect(m - 12, y + 62, 25, 3, 13);
    s.rect(m + 11, y + 36, 8, 2, 7);
  }
  // ---- what can be seen
  /** how far your own light reaches: every pair of wings on the glass takes some of it */
  get reach() {
    return this.on ? 62 - this.glass.length * 7 : 0;
  }
  protected play(p: Pad) {
    this.pt++;
    this.pace = 1 + Math.min(0.4, this.n * 0.035);
    this.music = this.phase === 'last' ? 0 : 1;
    if (this.phase === 'last') return this.last(p);
    if (this.phase === 'smash') {
      this.fly();
      if (this.pt > 80) {
        if (this.lives <= 0) {
          this.end ||= 'TOO MANY OF THEM';
          this.over = true;
          return;
        }
        this.x = W / 2;
        this.y = LOW - 34;
        this.phase = 'yard';
        this.pt = 100;
        this.pop_ = 90;
        this.on = true;
        for (const m of this.moths) if (m.st === 'fly') m.daze = 50;
      }
      return;
    }
    if (this.phase === 'done') {
      this.fly();
      if (this.pt > 110) this.next();
      return;
    }
    // you
    const on = !p.a;
    if (on !== this.on) {
      this.on = on;
      this.fx(on ? 'on' : 'off');
      if (!on) this.letGo();
    }
    this.dark = on ? 0 : this.dark + 1;
    if (this.pop_ > 0) this.pop_--;
    const l = Math.hypot(p.x, p.y) || 1,
      m = Math.min(1, l),
      v = 1.42 * (1 - 0.035 * this.glass.length);
    this.vx += ((p.x / l) * m * v - this.vx) * 0.24;
    this.vy += ((p.y / l) * m * v - this.vy) * 0.24;
    this.x = clamp(this.x + this.vx, 8, W - 8);
    this.y = clamp(this.y + this.vy, TOP + 10, LOW - 8);
    const porch = this.lights[0];
    /* close to the porch they change over by themselves */
    if (on && this.glass.length && Math.hypot(porch.x - this.x, porch.y - this.y) < 24 && this.t % 8 === 0) {
      const g = this.glass.pop()!;
      g.st = 'fly';
      g.to = porch;
      g.daze = 0;
      g.lost = -40;
    }
    if (this.glass.length === SMOTHER - 1 && this.t % 24 === 0) this.fx('low', 1, 0.8);
    this.things();
    this.fly();
    if (this.phase !== 'yard') return;
    // the night
    this.night--;
    if (this.night === 600 || this.night === 300) this.fx('late');
    if (this.chainT > 0 && --this.chainT === 0) this.chain = 0;
    const out = this.moths.filter((q) => q.st !== 'home' && q.st !== 'gone').length;
    if (!out || this.night <= 0 || this.home + out < this.need) this.close();
  }
  private letGo() {
    const n = this.glass.length;
    this.glass.forEach((g, i) => {
      const a = (i / n) * 6.28 + this.t;
      g.st = 'fly';
      g.to = null;
      g.daze = 9;
      g.lost = 0;
      g.vx = Math.cos(a) * 1.3;
      g.vy = Math.sin(a) * 1.3;
    });
    this.glass = [];
  }
  /** the yard is over: enough of them, or not */
  private close() {
    const ok = this.home >= this.need;
    this.phase = 'done';
    this.pt = 0;
    this.on = false;
    this.letGo();
    if (ok) {
      const all = this.home === this.moths.length,
        rest = Math.max(0, Math.ceil(this.night / 60));
      this.add(rest * 20);
      if (all) {
        this.add(500 * (this.n + 1));
        this.fx('all');
        this.ev('all', this.n);
      } else {
        this.fx('clear');
        this.ev('clear', this.n);
      }
    } else {
      this.lives--;
      this.fx('lost');
      this.ev('few');
      this.end = 'NOBODY CAME HOME';
    }
  }
  private next() {
    if (this.home >= this.need) {
      this.n++;
      if (this.n === YARDS.length) return this.lastPage();
      this.yard();
    } else if (this.lives <= 0) this.over = true;
    else this.yard();
  }
  /** webs, bats, cars, and the one that is not a lamp */
  private things() {
    const Y = this.y_,
      r = this.r;
    for (const w of this.webs) {
      const m = w.m;
      if (!m) continue;
      if (this.on && Math.hypot(w.x - this.x, w.y - this.y) < 13) {
        w.m = null;
        m.st = 'fly';
        m.free = 70;
        m.daze = 0;
        this.add(50, w.x, w.y - 10, 10);
        this.fx('free');
        this.ev('free');
        continue;
      }
      w.spider++;
      if (w.spider > 60 && w.spider % 40 === 0) this.fx('spider', 1, 0.5);
      if (w.spider > 460) {
        m.st = 'gone';
        this.gone++;
        w.m = null;
        w.spider = 0;
        this.fx('eaten');
        this.ev('web');
      }
    }
    if (Y.bat && this.pt > 200 && this.pt % (this.n > 8 ? 300 : 400) === 0)
      for (let k = 0; k < Y.bat; k++) {
        const d = r.s();
        this.bats.push({
          x: d > 0 ? -14 : W + 14,
          y: clamp(this.y + r.i(-50, 30) + k * 30, 50, LOW - 30),
          vx: 0,
          vy: 0,
          d,
          t: 0,
          got: false,
          wait: 50 + k * 30,
        });
        this.fx('squeak');
      }
    for (const b of this.bats) {
      if (b.wait > 0) {
        b.wait--;
        continue;
      }
      b.t++;
      let ax = b.d * 1.9,
        ay = Math.sin(b.t * 0.1) * 1.1;
      if (!b.got) {
        /* it hunts by your light: what you do not show it, it does not see */
        const m = this.moths.find((q) => q.st === 'fly' && Math.hypot(q.x - b.x, q.y - b.y) < 74 && this.shown(q));
        if (m) {
          const d = Math.hypot(m.x - b.x, m.y - b.y) || 1;
          ax = ((m.x - b.x) / d) * 2.3;
          ay = ((m.y - b.y) / d) * 2.3;
          if (d < 6) {
            b.got = true;
            m.st = 'gone';
            this.gone++;
            this.burst(m.x, m.y, 7, 13, 0.8);
            this.fx('eaten');
            this.ev('bat');
          }
        }
      }
      b.vx += (ax - b.vx) * 0.06;
      b.vy += (ay - b.vy) * 0.06;
      b.x += b.vx;
      b.y += b.vy;
    }
    this.bats = this.bats.filter((b) => b.wait > 0 || (b.x > -20 && b.x < W + 20 && b.t < 400));
    if (this.road && this.pt % 330 === 120) {
      const d = r.s(),
        light: Light = { x: 0, y: 0, i: 2.1, see: 84, r: 0, kind: 'car', bend: 0, hot: 0, steps: 0 };
      this.lights.push(light);
      this.cars.push({ x: d > 0 ? -34 : W + 34, d, v: 1.5 + 0.05 * this.n, c: r.pick([14, 8, 13, 12]), light });
      this.fx('car');
    }
    for (const c of this.cars) {
      c.x += c.d * c.v;
      c.light.x = c.x + c.d * 24;
      c.light.y = this.road + (c.d > 0 ? 17 : 6);
      for (const m of this.moths)
        if (m.st === 'fly' && Math.abs(m.x - (c.x + c.d * 8)) < 12 && Math.abs(m.y - c.light.y) < 8) {
          m.st = 'gone';
          this.gone++;
          this.burst(m.x, m.y, 6, 13, 0.7);
          this.fx('tick');
          this.ev('car');
        }
    }
    this.cars = this.cars.filter((c) => {
      const stay = c.x > -60 && c.x < W + 60;
      if (!stay) this.lights = this.lights.filter((l) => l !== c.light);
      return stay;
    });
    for (const l of this.lights) {
      if (l.hot > 0) l.hot--;
      if (l.kind !== 'wrong') continue;
      l.bend += ((l.hot > 30 ? 1 : 0) - l.bend) * 0.12;
      /* it only ever moves while nobody is looking, and nobody is looking when you are dark */
      if (this.dark === 34 && l.steps < 4) {
        const d = Math.hypot(this.x - l.x, this.y - l.y);
        if (d > 46) {
          const k = Math.min(26, d - 44) / d;
          l.x = clamp(l.x + (this.x - l.x) * k, 20, W - 20);
          l.y = clamp(l.y + (this.y - l.y) * k, 92, LOW - 58);
          l.steps++;
          this.fx('step', 1, 0.7);
          this.ev('moved');
        }
      }
    }
  }
  /** can this one be seen in anybody's light? */
  private shown(m: Moth) {
    return (
      (this.on && Math.hypot(m.x - this.x, m.y - this.y) < this.reach) ||
      this.lights.some((l) => l.kind === 'street' && Math.hypot(m.x - l.x, m.y - l.y) < 30)
    );
  }
  private fly() {
    const sp = this.y_.sp;
    for (const m of this.moths) {
      m.t++;
      if (m.free > 0) m.free--;
      if (m.st === 'cling') {
        const k = this.glass.indexOf(m),
          a = k * 1.35 + 0.4;
        m.x = this.x + Math.cos(a) * 4;
        m.y = this.y - 2 + Math.sin(a) * 4;
        continue;
      }
      if (m.st === 'home') {
        const l = this.lights[0],
          a = m.t * 0.06 + m.ph;
        m.x = l.x + Math.cos(a) * (7 + (m.ph % 3) * 2);
        m.y = l.y + Math.sin(a * 1.3) * 6;
        continue;
      }
      if (m.st === 'rest') {
        if (this.on && this.phase === 'yard' && Math.hypot(m.x - this.x, m.y - this.y) < this.reach * 0.92) {
          m.st = 'wake';
          m.t = 0;
          this.fx('wake', 1 + (m.ph % 1) * 0.3, 0.6);
        }
        continue;
      }
      if (m.st === 'wake') {
        if (m.t > 14) ((m.st = 'fly'), (m.lost = 0));
        continue;
      }
      if (m.st !== 'fly') continue;
      if (m.daze > 0) m.daze--;
      // the brightest thing from here
      let best: Light | 'you' | null = null,
        bw = 0,
        bx = 0,
        by = 0;
      if (!m.daze) {
        const look = (l: Light | 'you', x: number, y: number, i: number, see: number) => {
          const d2 = (x - m.x) * (x - m.x) + (y - m.y) * (y - m.y);
          if (d2 > see * see) return;
          const w = (i / (d2 + 300)) * (m.to === l ? 1.25 : 1);
          if (w > bw) ((bw = w), (best = l), (bx = x), (by = y));
        };
        if (this.on && this.phase === 'yard' && this.pop_ < 60) look('you', this.x, this.y, 1 - 0.1 * this.glass.length, 112 - 9 * this.glass.length);
        for (const l of this.lights) if (l.hot < 60 || l.kind !== 'wrong') look(l, l.x, l.y, l.i, l.see);
      }
      m.to = best;
      const chase = best === 'you';
      m.hot = clamp(m.hot + (chase ? 1 / 300 : -1 / 34));
      if (best) {
        m.lost = Math.min(0, m.lost + 1);
        const dx = bx - m.x,
          dy = by - m.y,
          d = Math.hypot(dx, dy) || 1,
          a = Math.sin(m.t * 0.21 + m.ph) * 0.95 * Math.min(1, d / 26),
          c = Math.cos(a),
          s = Math.sin(a);
        const f = sp * (1 + 0.55 * m.hot);
        m.vx += (((dx * c - dy * s) / d) * f - m.vx) * (0.1 + 0.05 * m.hot);
        m.vy += (((dx * s + dy * c) / d) * f - m.vy) * (0.1 + 0.05 * m.hot);
        this.arrive(m, best, d);
      } else {
        m.lost++;
        m.vx = m.vx * 0.96 + Math.sin(m.t * 0.13 + m.ph) * 0.03;
        m.vy = m.vy * 0.96 + Math.cos(m.t * 0.11 + m.ph * 2) * 0.03;
        if (m.lost > 170) m.st = 'rest';
      }
      m.x = clamp(m.x + m.vx, 5, W - 5);
      m.y = clamp(m.y + m.vy, TOP + 6, LOW - 5);
      if (m.st === 'fly' && !m.free)
        for (const w of this.webs)
          if (!w.m && Math.hypot(w.x - m.x, w.y - m.y) < w.r - 3) {
            w.m = m;
            w.spider = 0;
            m.st = 'web';
            m.x = w.x;
            m.y = w.y;
            this.fx('web');
            this.ev('stuck');
            break;
          }
    }
  }
  private arrive(m: Moth, l: Light | 'you', d: number) {
    if (l === 'you') {
      if (d > 7) return;
      m.st = 'cling';
      this.glass.push(m);
      this.fx('land', 1 + this.glass.length * 0.12);
      this.ev('land', this.glass.length);
      if (this.glass.length >= SMOTHER) this.smash();
      return;
    }
    if (d > l.r) return;
    if (l.kind === 'porch') {
      m.st = 'home';
      m.t = 0;
      this.home++;
      this.total++;
      this.chain = Math.min(8, this.chain + 1);
      this.chainT = 84;
      this.add(100 * this.chain, l.x, l.y - 16 - (this.chain % 3) * 8, this.chain > 3 ? 11 : 10);
      this.fx('home', Math.pow(2, [0, 2, 4, 7, 9, 12, 14, 16][this.chain - 1] / 12));
      this.ev('home', this.home);
      if (this.home === this.need) this.fx('enough');
    } else if (l.kind === 'zap') {
      m.st = 'gone';
      this.gone++;
      l.hot = 14;
      this.burst(l.x, l.y, 10, [12, 11], 1.6, 0);
      this.fx('zap');
      this.ev('zap');
    } else if (l.kind === 'wrong') {
      m.st = 'gone';
      this.gone++;
      if (l.hot < 60) l.hot = 80;
      this.fx('gulp');
      this.ev('wrong');
    }
  }
  /** one too many on the glass */
  private smash() {
    this.lives--;
    this.phase = 'smash';
    this.pt = 0;
    this.stop = 16;
    this.jolt = 5;
    this.on = false;
    this.burst(this.x, this.y, 26, [11, 10, 9], 2.2, 0.05, 40);
    this.letGo();
    this.end = 'TOO MANY OF THEM';
    this.fx('smash');
    this.ev('smash');
  }
  // ---- the last page: a long dark road, one lamp at the end of it with nothing flying round it, and everybody you have brought home coming along
  private lastPage() {
    this.saw = true;
    this.phase = 'last';
    this.pt = 0;
    this.risen = 0;
    this.on = true;
    this.x = W / 2;
    this.y = LOW - 30;
    this.webs = [];
    this.bats = [];
    this.cars = [];
    this.lights = [{ x: W / 2, y: 96, i: 1.4, see: 60, r: 9, kind: 'wrong', bend: 0, hot: 0, steps: 9 }];
    const r = this.r,
      s = this.scr;
    s.clip();
    s.ox = s.oy = 0;
    s.cls(1);
    this.windows = [];
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 9; i++) {
        const x = 12 + i * 23 + (j % 2) * 9 + r.i(-3, 3),
          y = 34 + j * 15 + r.i(-2, 2);
        this.windows.push({ x, y, on: 0 });
      }
    s.poly([0, 100, 0, 60, 60, 40, 130, 52, W, 34, W, 110], 2);
    for (const w of this.windows)
      (s.rect(w.x - 5, w.y - 3, 12, 9, 1), s.poly([w.x - 7, w.y - 3, w.x + 1, w.y - 9, w.x + 9, w.y - 3], 1), s.rect(w.x, w.y, 3, 3, 0));
    s.poly([W / 2 - 14, 110, W / 2 + 14, 110, W / 2 + 60, H, W / 2 - 60, H], 2);
    for (let y = 114, d = 5; y < LOW; y += d * 2, d += 1.6) s.rect(W / 2 - d / 5, y, Math.max(1, d / 2.4), d, 3);
    this.dim.set(s.px);
    this.lit.set(s.px);
    for (let i = 0; i < this.lit.length; i++) this.lit[i] = [0, 7, 15, 10][this.lit[i]] ?? this.lit[i];
    this.moths = Array.from({ length: 36 }, (_, i) => ({
      x: r.i(10, W - 10),
      y: LOW + r.i(0, 40),
      vx: 0,
      vy: 0,
      st: 'fly' as const,
      ph: i * 1.7,
      daze: 0,
      lost: 0,
      to: null,
      t: i * 7,
      free: 0,
      hot: 0,
    }));
    this.fx('quiet');
    this.ev('last');
  }
  private last(p: Pad) {
    const on = !p.a && this.risen === 0;
    if (on !== this.on) {
      this.on = on;
      this.fx(on ? 'on' : 'off');
    }
    this.dark = on ? 0 : this.dark + 1;
    const l = Math.max(1, Math.hypot(p.x, p.y));
    this.vx += ((p.x / l) * 1.2 - this.vx) * 0.2;
    this.vy += ((p.y / l) * 1.2 - this.vy) * 0.2;
    this.x = clamp(this.x + this.vx, 10, W - 10);
    this.y = clamp(this.y + this.vy, 104, LOW - 8);
    const lamp = this.lights[0];
    lamp.bend += ((lamp.hot > 20 ? 1 : 0) - lamp.bend) * 0.08;
    if (lamp.hot > 0) lamp.hot--;
    if (!on && this.dark > 100 && this.risen < 36 && this.dark % 7 === 0) {
      /* one after the other they find a window of their own */
      const m = this.moths.find((q) => q.st === 'fly');
      if (m) {
        m.st = 'wake';
        m.lost = this.risen;
        m.t = 0;
      }
      this.risen++;
    }
    for (const m of this.moths) {
      m.t++;
      if (m.st === 'wake') {
        const w = this.windows[m.lost % this.windows.length],
          dx = w.x + 1 - m.x,
          dy = w.y - m.y,
          d = Math.hypot(dx, dy) || 1;
        m.vx += ((dx / d) * 2 - m.vx) * 0.08;
        m.vy += ((dy / d) * 2 - m.vy) * 0.08;
        m.x += m.vx;
        m.y += m.vy;
        if (d < 5) {
          m.st = 'home';
          w.on = 1;
          this.add(200);
          this.fx('window', Math.pow(2, [0, 3, 5, 7, 10, 12][m.lost % 6] / 12), 0.7);
        }
        continue;
      }
      if (m.st !== 'fly') continue;
      const tx = on ? this.x : m.x,
        ty = on ? this.y : m.y,
        a = m.t * 0.05 + m.ph,
        R = 14 + (m.ph % 24);
      m.vx += (clamp(tx + Math.cos(a) * R - m.x, -1.4, 1.4) - m.vx) * 0.07 + Math.sin(m.t * 0.2 + m.ph) * 0.05;
      m.vy += (clamp(ty + Math.sin(a) * R - m.y, -1.4, 1.4) - m.vy) * 0.07 + Math.cos(m.t * 0.23 + m.ph) * 0.05;
      m.x += m.vx;
      m.y += m.vy;
      if (this.risen === 0 && Math.hypot(m.x - lamp.x, m.y - lamp.y) < 30) {
        m.st = 'gone';
        if (lamp.hot < 40) (this.fx('gulp'), (lamp.hot = 80));
      }
    }
    const left = this.moths.filter((m) => m.st !== 'gone').length;
    if (this.risen === 0 && left < 6) {
      /* they went to the lamp */
      this.lives--;
      this.end = 'IT HAD NO MOTHS';
      this.fx('lost');
      if (this.lives <= 0) this.over = true;
      else this.yard();
      return;
    }
    if (this.risen >= Math.min(36, left) && this.dark > 100 + 36 * 7 + 420) this.yard();
    /* somebody who does not think of it is not left standing there */
    if (this.risen === 0 && this.pt > 60 * 40) this.yard();
  }
  // ---- the picture
  draw() {
    const s = this.scr;
    s.clip();
    this.still();
    s.px.set(this.dim);
    this.shake();
    s.clip(0, TOP, W, LOW - TOP + 1);
    if (this.phase === 'last') this.drawLast();
    else this.drawYard();
    s.clip();
    this.still();
    this.top();
  }
  private drawYard() {
    const s = this.scr,
      dawn = this.phase === 'yard' && this.night < 300 ? 1 - this.night / 300 : 0,
      flick = this.glass.length === SMOTHER - 1 && this.t % 9 < 2 ? 5 : 0;
    for (const l of this.lights) {
      const R = l.kind === 'porch' ? 40 : l.kind === 'street' ? 30 : l.kind === 'wrong' ? (l.hot > 30 ? 44 : 32) : l.kind === 'car' ? 0 : 0;
      if (R) pool(s, this.lit, l.x, l.y + (l.kind === 'wrong' || l.kind === 'street' ? 14 : 6), R, 0.5);
      if (l.kind === 'zap') s.mist(l.x - 13, l.y - 13, 26, 26, 12, 0.13);
    }
    for (const c of this.cars) {
      const y = c.light.y;
      for (let i = 0; i < 46; i++) {
        const u = c.x + c.d * (16 + i),
          h = 4 + i * 0.3;
        for (let j = -h; j <= h; j++) {
          const X = Math.round(u),
            Yy = Math.round(y + j);
          if (X >= 0 && X < W && Yy >= TOP && Yy < LOW && (i < 26 || (X + Yy) % 2 === 0)) s.px[Yy * W + X] = this.lit[Yy * W + X];
        }
      }
    }
    if (this.on && this.phase === 'yard') pool(s, this.lit, this.x, this.y, this.reach + (this.t % 7 === 0 ? 1 : 0) - flick, 0.62);
    if (dawn > 0) for (let i = 0; i < 6; i++) if (dawn * 6 > i) s.mist(0, TOP + i * 4, W, 4, 13, dawn * 0.5 * (1 - i / 6));
    for (const w of this.webs) this.web(w);
    for (const l of this.lights) {
      if (l.kind === 'porch') {
        s.rect(l.x - 2, l.y - 3, 5, 6, 10);
        s.rect(l.x - 1, l.y - 2, 3, 4, 11);
        s.rect(l.x - 1, l.y - 5, 3, 2, 7);
      } else if (l.kind === 'zap') {
        s.rect(l.x, l.y + 6, 1, 14, 15);
        s.rect(l.x - 4, l.y - 6, 9, 12, 2);
        s.rect(l.x - 3, l.y - 5, 7, 10, l.hot > 0 && this.t & 1 ? 11 : 12);
        for (const u of [-1, 1]) s.rect(l.x + u, l.y - 5, 1, 10, 2);
        s.rect(l.x - 5, l.y - 8, 11, 2, 15);
      } else if (l.kind === 'street' || l.kind === 'wrong') this.post(l);
    }
    if (this.lights.some((l) => l.kind === 'street')) {
      /* a real one: it has company */
      const l = this.lights.find((q) => q.kind === 'street')!;
      for (let i = 0; i < 3; i++) {
        const a = this.t * (0.05 + i * 0.013) + i * 2;
        s.dot(l.x + Math.cos(a) * (6 + i * 2), l.y + 1 + Math.sin(a * 1.4) * 4, i ? 13 : 10);
      }
    }
    for (const c of this.cars) this.car(c);
    for (const m of this.moths) this.moth(m);
    if (this.phase === 'yard') this.you();
    for (const b of this.bats)
      if (b.wait > 0) {
        if (b.wait % 16 > 7) s.text('!', b.d > 0 ? 4 : W - 12, b.y - 4, 14);
      } else s.mid(BAT[(b.t >> 2) & 1], b.x, b.y, { all: this.near(b.x, b.y) ? undefined : 3 });
    this.drawBits();
    this.drawPops();
    if (this.phase === 'yard' && this.pt < 130 && (this.pt < 100 || this.pt & 4)) {
      s.text('YARD ' + (this.n + 1), W / 2, 122, 11, { mid: true, sh: 0, k: 2 });
      s.text(`BRING ${this.need} HOME`, W / 2, 144, 10, { mid: true, sh: 0 });
    }
    if (this.phase === 'done' && this.pt > 14) {
      const ok = this.home >= this.need,
        all = this.home === this.moths.length;
      s.text(ok ? (all ? 'ALL HOME' : 'GOOD NIGHT') : 'TOO FEW', W / 2, 118, ok ? 11 : 14, { mid: true, sh: 0, k: 2 });
      s.text(ok ? (all ? String(500 * (this.n + 1)) : this.home + ' HOME') : `${this.home} OF ${this.need}`, W / 2, 140, 10, { mid: true, sh: 0 });
      if (!ok && this.lights.some((l) => l.steps)) s.text('ONE LAMP HAD NO MOTHS', W / 2, 156, 13, { mid: true, sh: 0 });
    }
  }
  private near(x: number, y: number) {
    return (
      (this.on && Math.hypot(x - this.x, y - this.y) < this.reach) || this.lights.some((l) => l.kind !== 'car' && Math.hypot(x - l.x, y - l.y) < 28)
    );
  }
  private you() {
    const s = this.scr;
    if (this.pop_ > 0 && this.t & 4) return;
    s.mid(this.on ? BULB : OFF, this.x, this.y);
    if (this.on) {
      const n = 4;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.28 + this.t * 0.02;
        s.dot(this.x + Math.cos(a) * 10, this.y - 2 + Math.sin(a) * 10, 10);
      }
    }
    for (const m of this.glass) s.mid(MOTH[(m.t >> 3) & 1 ? 2 : 1], m.x, m.y);
  }
  private moth(m: Moth) {
    const s = this.scr;
    if (m.st === 'gone' || m.st === 'cling') return;
    const lit = m.st === 'home' || this.near(m.x, m.y),
      set = lit ? (m.hot > 0.62 ? WILD : MOTH) : DIM;
    if (m.st === 'rest') {
      s.mid(set[2], m.x, m.y);
      /* a wing now and then, so that a good eye finds them in the dark */
      if ((m.t + this.t) % 150 < 6) s.mid(set[1], m.x, m.y);
      return;
    }
    if (m.st === 'wake') return s.mid(set[(m.t >> 1) & 1], m.x, m.y);
    if (m.st === 'web') {
      s.mid(set[(this.t >> 3) & 1 ? 2 : 1], m.x, m.y);
      return;
    }
    s.mid(set[(m.t >> 1) & 3], m.x, m.y);
  }
  private web(w: Web) {
    const s = this.scr,
      c = this.near(w.x, w.y) ? 11 : 3;
    for (let i = 0; i < 4; i++) {
      const a = w.a + (i * Math.PI) / 4;
      s.line(w.x - Math.cos(a) * w.r, w.y - Math.sin(a) * w.r, w.x + Math.cos(a) * w.r, w.y + Math.sin(a) * w.r, c);
    }
    for (const q of [4, 8, 12])
      for (let i = 0; i < 8; i++) {
        const a = w.a + (i * Math.PI) / 4,
          b = a + Math.PI / 4;
        s.line(w.x + Math.cos(a) * q, w.y + Math.sin(a) * q, w.x + Math.cos(b) * q, w.y + Math.sin(b) * q, c);
      }
    if (w.m) {
      const k = clamp(w.spider / 460),
        a = w.a;
      s.mid(SPIDER, w.x + Math.cos(a) * (w.r + 3) * (1 - k), w.y + Math.sin(a) * (w.r + 3) * (1 - k), { all: c === 3 ? 3 : undefined });
    }
  }
  /** a street lamp, or something that would like to be taken for one */
  private post(l: Light) {
    const s = this.scr,
      b = l.bend,
      hot = l.hot > 30,
      x = l.x,
      y = l.y,
      px = x + 10,
      c = 15;
    s.rect(px - 3, y + 43, 7, 3, c);
    s.rect(px - 1, y + 2, 3, 42, c);
    s.rect(px, y + 2, 1, 42, 7);
    /* the neck: a lamp-post keeps it stiff */
    const hx = x - b * 6,
      hy = y + b * 13;
    for (let i = 0; i <= 14; i++) {
      const k = i / 14,
        u = (1 - k) * (1 - k) * px + 2 * k * (1 - k) * (x + 6 - b * 3) + k * k * hx,
        v = (1 - k) * (1 - k) * (y + 3) + 2 * k * (1 - k) * (y - 11 - b * 2) + k * k * (hy - 4);
      s.rect(u, v, 2, 2, c);
    }
    s.rect(hx - 4, hy - 5, 9, 3, c);
    s.rect(hx - 3, hy - 2, 7, 4, hot ? 11 : 9);
    s.rect(hx - 2, hy - 2, 5, 3, hot ? 11 : 10);
    s.rect(hx - 1, hy + 2, 3, 1, hot ? 11 : 9);
    if (hot) for (let i = 0; i < 5; i++) s.dot(hx - 6 + i * 3, hy + 6 + ((this.t + i * 5) % 7), 11);
  }
  private car(c: Car) {
    const s = this.scr,
      y = this.road + (c.d > 0 ? 9 : -2),
      x = Math.round(c.x) - 15,
      f = c.d > 0;
    s.rect(x + 3, y + 1, 6, 15, 0);
    s.rect(x + 21, y + 1, 6, 15, 0);
    s.rect(x + 1, y + 2, 29, 13, c.c);
    s.rect(x, y + 4, 31, 9, c.c);
    s.rect(x + (f ? 8 : 9), y + 3, 14, 11, 2);
    s.rect(x + (f ? 10 : 11), y + 4, 9, 9, c.c);
    for (const j of [3, 11]) (s.rect(f ? x + 29 : x, y + j, 2, 3, 11), s.rect(f ? x : x + 29, y + j, 1, 3, 14));
  }
  private drawLast() {
    const s = this.scr,
      l = this.lights[0];
    if (this.risen < 30) pool(s, this.lit, l.x, l.y + 14, 38 - this.risen * 0.6, 0.4);
    if (this.on) pool(s, this.lit, this.x, this.y, 60, 0.5);
    for (const w of this.windows)
      if (w.on) {
        s.rect(w.x, w.y, 3, 3, 10);
        s.dot(w.x + 1, w.y + 1, 11);
        s.dot(w.x + Math.cos(this.t * 0.1 + w.x) * 4, w.y + Math.sin(this.t * 0.13 + w.x) * 3, 13);
      }
    if (this.risen < 30) this.post(l);
    for (const m of this.moths) if (m.st !== 'home') this.moth(m);
    if (this.risen === 0) this.you();
    const done = this.risen >= 36 ? this.dark - 100 - 36 * 7 : 0;
    if (done > 60) {
      const L = MOTHRUN.page;
      L.forEach((t, i) => done > 60 + i * 60 && s.text(t, W / 2, 158 + i * 14, i === L.length - 1 ? 9 : 11, { mid: true }));
    }
  }
  /** score, night, who is still out, and how many bulbs there are in the box */
  private top() {
    const s = this.scr,
      k = clamp(1 - this.night / (this.y_.night * 60));
    s.rect(0, 0, W, TOP, 0);
    s.text(String(this.score).padStart(6, '0'), 4, 1, 11);
    s.text('HI', W - 76, 1, 13);
    s.text(String(Math.max(this.hi, this.score)).padStart(6, '0'), W - 4, 1, 13, { end: true });
    if (this.phase !== 'last') {
      for (let x = 4; x < W - 4; x += 4) s.dot(x, 13, x < 4 + k * (W - 8) ? 3 : 2);
      s.rect(W - 5, 11, 2, 5, 9);
      const mx = 5 + k * (W - 16);
      s.disc(mx, 13, 3, 10);
      s.disc(mx + 2, 12, 2, 0);
      if (this.night < 600 && this.t & 16) s.disc(mx, 13, 3, 14);
    }
    s.rect(0, LOW + 1, W, H - LOW - 1, 0);
    for (let i = 0; i < Math.min(6, this.lives - (this.phase === 'smash' ? 0 : 1)); i++) s.put(LIFE, 4 + i * 8, LOW + 4);
    if (this.phase === 'last') return;
    /* one mark for each of them: home, lost, still out there. The line stands where enough is */
    const n = this.moths.length,
      x0 = W - 5 - n * 8;
    for (let i = 0; i < n; i++) {
      const home = i < this.home,
        gone = i >= n - this.gone;
      s.put(TICK, x0 + i * 8, LOW + 6, { all: home ? 10 : gone ? 7 : 3 });
    }
    s.rect(x0 + this.need * 8 - 3, LOW + 4, 1, 7, this.home >= this.need ? 6 : 9);
  }
  // ---- somebody else at the stick
  private plan = pad();
  private wait = 0;
  think(k: number): Pad {
    if (this.wait-- > 0) return this.plan;
    this.wait = Math.round(18 - 14 * k + this.r() * (10 - 8 * k));
    return (this.plan = this.decide(k));
  }
  private decide(k: number): Pad {
    const traps = this.lights.filter((l) => l.kind === 'zap' || l.kind === 'wrong' || l.kind === 'car'),
      fly = this.moths.filter((m) => m.st === 'fly'),
      after = fly.filter((m) => m.to === 'you' || Math.hypot(m.x - this.x, m.y - this.y) < 40),
      c = this.glass.length,
      porch = this.lights[0],
      dp = Math.hypot(porch.x - this.x, porch.y - this.y),
      has = c + after.length;
    const to = (x: number, y: number, a = false) => {
      let dx = x - this.x,
        dy = y - this.y;
      const d = Math.hypot(dx, dy) || 1;
      dx /= d;
      dy /= d;
      /* a wide berth round whatever kills them, the wider the more of them are behind you */
      if (has && k > 0.2)
        for (const q of [...this.webs.filter((w) => !w.m), ...traps]) {
          const e = Math.hypot(this.x - q.x, this.y - q.y) || 1,
            w = clamp(1 - e / (40 + 34 * k)) * 2.6 * k,
            side = Math.sign((q.x - this.x) * dy - (q.y - this.y) * dx) || 1;
          dx += ((this.x - q.x) / e) * w * 0.6 + ((this.y - q.y) / e) * w * side * -0.8;
          dy += ((this.y - q.y) / e) * w * 0.6 - ((this.x - q.x) / e) * w * side * -0.8;
        }
      const e = Math.hypot(dx, dy) || 1,
        z = (1 - k) * 0.6;
      if (d < 3) return pad(0, 0, a);
      return pad(clamp(dx / e + (this.r() - 0.5) * z, -1, 1), clamp(dy / e + (this.r() - 0.5) * z, -1, 1), a);
    };
    if (this.phase === 'last') return this.pt < 120 ? to(W / 2, 190) : k > 0.5 || this.pt > 900 ? pad(0, 0, true) : to(W / 2, 120);
    if (this.phase !== 'yard') return pad();
    if (k > 0.6) return this.well();
    const safe = traps.every((l) => Math.hypot(l.x - this.x, l.y - this.y) > (l.kind === 'zap' ? 78 : 104)),
      close = after.filter((m) => Math.hypot(m.x - this.x, m.y - this.y) < 16 + 14 * m.hot).length,
      home = fly.filter((m) => Math.hypot(m.x - porch.x, m.y - porch.y) < 80).length;
    /* there: out with the light until the last of them has gone over */
    if (k > 0.35 && home && dp < 74 && (dp < 44 || !this.on) && this.dark < 150) return dp > 30 ? to(porch.x, porch.y + 20, true) : pad(0, 0, true);
    if (k > 0.35 && c && dp < 36) return pad(0, 0, true);
    /* a bat about, and something for it to see */
    if (k > 0.6 && after.length && this.bats.some((b) => b.wait < 14 && !b.got && Math.hypot(b.x - this.x, b.y - this.y) < 100))
      return to(porch.x, porch.y + 22, true);
    /* a fifth one on its way: a moment of dark and they have forgotten what they wanted */
    if (k > 0.3 && c + close >= SMOTHER && (safe || k < 0.6)) return to(porch.x, porch.y + 20, true);
    if (k > 0.5 && !this.on && this.dark < 26 && safe) return to(porch.x, porch.y + 20, true);
    const out = this.moths.filter((m) => m.st === 'rest' || (m.st === 'web' && k > 0.2) || (m.st === 'fly' && !after.includes(m) && m.to !== porch)),
      hot = Math.max(0, ...after.map((m) => m.hot)),
      full = has >= (k > 0.6 ? 6 : k > 0.3 ? 4 : 3) || !out.length || this.night < 480 || (hot > 0.5 && has > 1);
    const far = Math.max(0, ...after.map((m) => Math.hypot(m.x - this.x, m.y - this.y)));
    /* not so fast, they have to be able to follow */
    if (k > 0.45 && has && far > 58 && !close) return pad(0, 0);
    if (has && full) return to(porch.x, porch.y + 14);
    const m = out.sort((a, b) => near(a, this) - near(b, this))[0];
    return m ? to(m.x, m.y) : to(porch.x, porch.y + 30);
  }
  private spot: { x: number; y: number } | null = null;
  /** somebody who has understood it: what sits on the glass cannot be caught, stung, eaten or run over, and four may sit there.
   * So he looks for the place where four of them will see him and nothing is brighter, goes there in the dark, comes on, and holds still until they have sat down */
  private well(): Pad {
    const D = near,
      porch = this.lights[0],
      bad = this.lights.filter((l) => l.kind === 'zap' || l.kind === 'wrong' || l.kind === 'car'),
      fly = this.moths.filter((m) => m.st === 'fly' || m.st === 'wake'),
      mine = fly.filter((m) => D(m, this) < 64 && (m.to === 'you' || m.daze > 0 || m.st === 'wake' || D(m, this) < 20) && D(m, porch) > 34),
      sleep = this.moths.filter((m) => m.st === 'rest'),
      c = this.glass.length,
      n = c + mine.length,
      dp = D(porch, this),
      wrong = bad.some((l) => l.kind === 'wrong'),
      eye = 57 - 7 * c;
    const to = (x: number, y: number, a = false): Pad => {
      let dx = x - this.x,
        dy = y - this.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < 3) return pad(0, 0, a);
      dx /= d;
      dy /= d;
      if (mine.length)
        for (const q of [...this.webs.filter((w) => !w.m), ...bad]) {
          const e = D(this, q) || 1,
            w = clamp(1 - e / 70) * 2.4,
            side = Math.sign((q.x - this.x) * dy - (q.y - this.y) * dx) || 1;
          dx += ((this.x - q.x) / e) * w * 0.7 - ((this.y - q.y) / e) * w * side * 0.8;
          dy += ((this.y - q.y) / e) * w * 0.7 + ((this.x - q.x) / e) * w * side * 0.8;
        }
      const e = Math.hypot(dx, dy) || 1;
      return pad(dx / e, dy / e, a);
    };
    /* it takes a step whenever it has been dark for a while. So it is not dark for a while */
    const blink = wrong && this.dark > 24;
    /* there. Dark, until all of them have changed over */
    if (c && dp < 34) return pad(0, 0, true);
    if (!this.on && dp < 60 && fly.some((m) => D(m, porch) < 60) && this.dark < 110)
      return dp > 26 ? to(porch.x, porch.y + 18, !blink) : pad(0, 0, !blink);
    /* one too many on its way */
    if (c + mine.filter((m) => D(m, this) < 17 + 12 * m.hot).length >= SMOTHER) return to(porch.x, porch.y + 20, true);
    if (!this.on && n >= SMOTHER && this.dark < 20) return to(porch.x, porch.y + 20, true);
    /* they are coming: hold still, but not beside something blue */
    if (mine.length && n < SMOTHER) {
      const z = bad.filter((l) => l.kind === 'zap').sort((a, b) => D(a, this) - D(b, this))[0],
        e = z ? D(z, this) : 99;
      return e < 40 ? pad((this.x - z.x) / e, (this.y - z.y) / e) : pad();
    }
    if (n >= SMOTHER - 1 || (n && this.night < 420)) return to(porch.x, porch.y + 14);
    /* somebody in a web who is still alive is always worth it, if it is not far */
    const w = this.webs.filter((q) => q.m && D(q, this) < (q.spider > 200 ? 150 : 80)).sort((a, b) => D(a, this) - D(b, this))[0];
    if (w && !c) return to(w.x, w.y);
    /* where to stand */
    let best: { x: number; y: number } | null = null,
      top = c ? 40 : -1e9;
    for (const m of sleep)
      for (const r of [6, 24, 40, 52])
        for (let i = 0; i < 8; i++) {
          const q = { x: m.x + Math.cos(i * 0.785) * r, y: m.y + Math.sin(i * 0.785) * r };
          if (q.x < 10 || q.x > W - 10 || q.y < 84 || q.y > LOW - 10 || (this.road && Math.abs(q.y - this.road - 12) < 26)) continue;
          let got = 0,
            lost = 0;
          for (const o of sleep) {
            const d = D(o, q);
            if (d > eye) continue;
            const me = (1 - 0.1 * c) / (d * d + 300);
            if (
              bad.some((l) => l.kind !== 'car' && D(l, o) < l.see && l.i / (D(l, o) ** 2 + 300) > me * 0.9) ||
              this.webs.some((v) => !v.m && D(v, o) + D(v, q) < d + 5)
            )
              lost++;
            else got++;
          }
          if (!got) continue;
          const over = Math.max(0, got + c - SMOTHER + 1),
            v =
              Math.min(got, SMOTHER - 1 - c) * 62 -
              over * 70 -
              lost * 90 -
              D(q, this) * 0.55 -
              D(q, porch) * 0.3 +
              (this.spot && D(this.spot, q) < 10 ? 30 : 0);
          if (v > top) ((top = v), (best = q));
        }
    this.spot = best;
    if (!best) {
      const o = this.moths.filter((m) => m.st === 'fly' && m.to !== porch && !mine.includes(m)).sort((a, b) => D(a, this) - D(b, this))[0];
      return c || !o ? to(porch.x, porch.y + (c ? 14 : 34)) : to(o.x, o.y);
    }
    const d = D(best, this);
    if (d < 5) return pad();
    /* on the way there nobody has to know. Who carries somebody cannot hide */
    return to(best.x, best.y, !c && !blink && sleep.some((m) => D(m, this) < eye + 10));
  }
}
const logo = (s: Screen, t: number, y: number) => {
  /* the O is the bulb, and it comes on late */
  const on = t > 50 && !(t > 56 && t < 60),
    o = { k: 4, sh: on ? 7 : 1 },
    c = on ? 10 : 3,
    X = 98;
  s.text('M', X - 50, y, c, o);
  s.text('TH', X + 18, y, c, o);
  s.text('RUN', X - 32, y + 38, c, o);
  if (on)
    for (let i = 0; i < 16; i++)
      s.line(X + Math.cos(i * 0.393) * 18, y + 13 + Math.sin(i * 0.393) * 18, X + Math.cos(i * 0.393) * 22, y + 13 + Math.sin(i * 0.393) * 22, 9);
  s.disc(X, y + 11, 13, on ? 10 : 2);
  s.disc(X, y + 11, 11, on ? 11 : 1);
  const w = on ? 9 : 3;
  s.line(X - 4, y + 20, X - 2, y + 8, w);
  s.line(X - 2, y + 8, X, y + 13, w);
  s.line(X, y + 13, X + 2, y + 8, w);
  s.line(X + 2, y + 8, X + 4, y + 20, w);
  s.rect(X - 6, y + 24, 13, 8, on ? 15 : 2);
  s.rect(X - 6, y + 26, 13, 1, 7);
  s.rect(X - 6, y + 29, 13, 1, 7);
  if (!on) return;
  for (let i = 0; i < 9; i++) {
    const a = t * (0.02 + (i % 4) * 0.004) + i * 0.7,
      q = 26 + (i % 3) * 9 + 60 * Math.max(0, 1 - (t - 50) / 90);
    s.mid(MOTH[(t + i) & 3], X + Math.cos(a) * q * 1.5, y + 14 + Math.sin(a * 1.2) * q);
  }
};
export const MOTHRUN: Cart = {
  id: 'mothrun',
  name: 'Moth Run',
  W,
  H,
  ink: INK,
  ui: [1, 11, 9, 15],
  sky: [1, 1, 2, 3],
  best: 'THE BRIGHTEST',
  make: (seed, short) => new MothRun(seed, short),
  stick: 'Move',
  button: 'Hold: go dark',
  card: [
    'You are the light.',
    'Moths fly to whatever looks brightest.',
    'Take them to the porch and go dark.',
    'Four on the glass is fine. Five is the end of you.',
    'A lamp without moths is not a lamp.',
  ],
  page: ['MY MOTHER SAYS,', 'IF THERE ARE NO MOTHS', 'ROUND IT, KEEP WALKING.'],
  title: (s, t) => {
    s.cls(1);
    for (let i = 0; i < 40; i++) s.dot((i * 83) % W, (i * 47) % 130, i % 3 ? 2 : 3);
    logo(s, t, 62);
    s.poly([0, 236, 40, 226, 110, 232, 170, 222, W, 230, W, H, 0, H], 2);
    for (let i = 0; i < 7; i++) {
      const x = 10 + i * 31;
      s.rect(x, 222 + (i % 3) * 4, 18, 16, 0);
      s.poly([x - 3, 222 + (i % 3) * 4, x + 9, 212 + (i % 3) * 4, x + 21, 222 + (i % 3) * 4], 0);
      if (t > 90 + i * 14) s.rect(x + 4 + (i % 2) * 6, 227 + (i % 3) * 4, 4, 4, 9);
    }
  },
  how: (s, t) => {
    s.cls(1);
    s.text('YOU ARE THE LIGHT', W / 2, 40, 11, { mid: true });
    s.mid(BULB, W / 2, 66);
    const q = (t % 240) / 240,
      x = 40 + 120 * clamp(q * 2.2);
    s.text('THEY FOLLOW YOU', W / 2, 92, 10, { mid: true });
    for (let i = 0; i < 3; i++) s.mid(MOTH[(t + i) & 3], x - 18 - i * 11, 118 + Math.sin(t * 0.2 + i) * 4);
    s.mid(q > 0.6 ? OFF : BULB, x, 118);
    s.rect(192, 108, 14, 24, 14);
    s.rect(182, 112, 5, 6, 10);
    s.text('AT THE PORCH, GO DARK', W / 2, 144, 10, { mid: true });
    for (let i = 0; i < 4; i++) s.mid(MOTH[1], 94 + (i % 2) * 6 - 3, 170 + (i >> 1) * 6 - 3);
    s.mid(BULB, 94, 172);
    for (const [a, b] of [
      [-3, -4],
      [4, -4],
      [-3, 3],
      [4, 3],
    ])
      s.mid(MOTH[(t >> 3) & 1 ? 2 : 1], 94 + a, 170 + b);
    s.text('=4', 108, 168, 6);
    s.text('FIVE IS DARK', W / 2, 190, 14, { mid: true });
    s.text('A LAMP WITHOUT MOTHS', W / 2, 216, 11, { mid: true });
    s.text('IS NOT A LAMP', W / 2, 228, 11, { mid: true });
  },
};
