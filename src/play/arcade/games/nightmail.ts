// RURAL ROUTE. Letters, at night, on foot. There are no numbers on the houses and no names on the letters, only a shadow:
// the one that whoever lives there throws on the snow when the light is on. Then the light goes out, and you had better have looked.
// There is a dog. He is a good dog as long as somebody can see him. In the dark he follows your tracks.
import { clamp, Game, pad, pool, type Cart, type Pad } from '../game';
import { spr, sprs, type Screen, type Spr } from '../screen';
const W = 288,
  H = 224,
  TOP = 14,
  LOW = 192;
const INK = [
  '#000',
  '#0a1024',
  '#172244',
  '#2a3b6b',
  '#46609a',
  '#7f9bd0',
  '#ffe6a8',
  '#f6f7ff',
  '#f0a040',
  '#8a4a1c',
  '#d8403c',
  '#5c2836',
  '#33685a',
  '#3f6ad8',
  '#e2ac80',
  '#8d93a8',
];
/** what is left of each colour when nobody has a light on */
const DARK = Uint8Array.from([0, 1, 1, 2, 3, 4, 3, 4, 2, 1, 2, 1, 1, 2, 3, 3]);
/** who lives there, or rather what stands in their window */
const WHO = sprs(
    `
..X...X..|....X....|....X....|....X....|XX.....XX|.X.......|...X...X.|.......X.|XX.....XX|....X....|X.X...X.X|....X....|...XXX...
..XXXXX..|..XXXXX..|....X....|...XXX...|X.XXXXX.X|.X.......|.X.XX.XX.|XXXXXXXXX|XXX.X.XXX|...XX.X..|X.XX.XX.X|..XXXXX..|..XXXXX..
..XXXXX..|.X.X.X.X.|....X....|..XXXXX.X|.XXX.XXX.|.XX......|.XX.XXX..|XXXXXXXXX|XXXXXXXXX|..XXX.XX.|XXXX.XXXX|.XXXXXXX.|.XXXXXXX.
...XXX...|.X.X.X.X.|...XXX...|XXXXXXXXX|.XXX.XXX.|.XXXXXXX.|..XXXX...|.X.....XX|XXX.X.XXX|.XXXX.XXX|.XXXXXXX.|XXXXXXXXX|X..XXX..X
...XXXX..|.X.XXX.X.|..XXXXX..|X.XXXXXX.|.XXX..XX.|.XXXXXXX.|....X....|.X.....XX|XXXXXXXXX|....X.X..|...XXX...|X.X.X.X.X|..XXXXX..
..XXXXXX.|.X.XXX.X.|...XXX...|XXXXXXXX.|.XXXXXXX.|.XX...X..|..XXXXX..|.X.....XX|XXX.X.XXX|XXXXXXXXX|...XXX...|....X....|..XXXXX..
..XXXXXX.|.X.X.X.X.|..XXXXX..|..XXXXX..|..XXXXX..|.XX...X..|..XXXXX..|XXXXXXXXX|XXXXXXXXX|.XXXXXXX.|...XXX...|....X....|.XXXXXXX.
.XXXXXXXX|.XXXXXXX.|..XX.XX..|..XXXXX..|.XX...XX.|X.X...X.X|...XXX...|XXXXXXXXX|XX.....XX|..XXXXX..|...XXX...|..X.X....|...X.X...
.XXXXXX.X|..XXXXX..|...XXX...|.........|.........|.XXXXXXX.|...XXX...|.........|.........|.........|....X....|..XXX....|...X.X...`.replace(/X/g, '1'),
  ),
  GIRL = 12,
  NAMES = ['CAT', 'CAGE', 'FIDDLE', 'TEAPOT', 'CLOCK', 'CHAIR', 'FERN', 'SEWING', 'SQUEEZE BOX', 'SHIP', 'ANTLERS', 'UMBRELLA'];
const twice = (s: Spr): Spr => {
  const d = new Uint8Array(s.w * s.h * 4);
  for (let y = 0; y < s.h * 2; y++) for (let x = 0; x < s.w * 2; x++) d[y * s.w * 2 + x] = s.d[(y >> 1) * s.w + (x >> 1)];
  return { w: s.w * 2, h: s.h * 2, d };
};
const BIG = WHO.map(twice);
/* the postman: from the front, from behind, from the side. Two steps each */
const FRONT = sprs(`
...dddd...|...dddd...
..dddddd..|..dddddd..
..000000..|..000000..
...eeee...|...eeee...
...e0e0...|...e0e0...
..ddeeddd.|..ddeeddd.
.ddddddd9.|.ddddddd9.
.dd7ddd99.|.dd7ddd99.
.edddd999.|.edddd999e
..dddd99..|..dddd99..
..ff.ff...|..ff.ff...
..ff.ff...|...f.ff...
..00.ff...|...0.00...
.....00...|..........`),
  BACK = sprs(`
...dddd...|...dddd...
..dddddd..|..dddddd..
..dddddd..|..dddddd..
...9999...|...9999...
...9999...|...9999...
.ddddddd..|.ddddddd..
.99dddddd.|.99dddddd.
.999ddddd.|.999ddddd.
.999dddde.|e999ddddd.
..99dddd..|..99dddd..
...ff.ff..|...ff.ff..
...ff.ff..|...ff.f...
...ff.00..|...00.0...
...00.....|..........`),
  SIDE = sprs(`
...dddd...|...dddd...
..dddddd..|..dddddd..
...000000.|...000000.
...eeee...|...eeee...
...eee0...|...eee0...
..dddde...|..dddde...
.99ddddd..|.99ddddd..
.9999ddd..|.9999dde..
.9999dde..|.9999ddd..
..99dddd..|..99dddd..
...ffff...|...ffff...
..ff..ff..|...fff....
..00...ff.|...ff00...
........0.|...00.....`),
  DOG = sprs(`
.............|.............
..........88.|..........88.
9........8888|9........8888
.99.....99889|.99.....99889
..9999999980.|..9999999980.
...99999999..|...99999999..
...9999999...|...9999999...
..99.....99..|....99.99....
.9.........9.|.....9.9.....`),
  SITS = sprs(`
.....88..|.....88..
....8888.|....8888.
....8988.|....8988.
...99980.|...99980.
...9999..|...9999..
..99999..|..99999..
..99999..|..99999..
9.999.9..|..999.9..
.999..99.|9999..99.`),
  SPLAY = spr(`
...........88..
..........8888.
9........99889.
.9999999999980.
.9999999999....
9..9.....9..9..
9...........9..`),
  PANTS = spr(`
.fffff.
.ff.ff.
.ff.ff.
.ff.ff.`),
  MATCH = spr(`
.a.
.a.
.6.
.6.
.6.
.6.`);
interface House {
  x: number;
  y: number;
  who: number;
  col: number;
  /** this many ticks of light left */
  on: number;
  next: number;
  /** has had its letter, and is sitting up with it */
  done: boolean;
  /** has been bothered for nothing */
  sulk: number;
  t: number;
}
interface Dog {
  x: number;
  y: number;
  vx: number;
  vy: number;
  st: 'nap' | 'track' | 'rush' | 'good' | 'round' | 'slide' | 'lost' | 'proud';
  t: number;
  /** which of your steps he has his nose on */
  i: number;
  f: number;
  hx: number;
  hy: number;
}
interface Step {
  x: number;
  y: number;
  n: number;
}
interface Round {
  houses: number;
  letters: number;
  /** ticks a light stays on, and off */
  lit: number;
  gap: number;
  dogs: number;
  pace: number;
  sun: number;
  /** somebody goes visiting */
  visit?: boolean;
  /** a light out in the field, and no house to it */
  field?: boolean;
}
const ROUNDS: Round[] = [
  { houses: 5, letters: 4, lit: 330, gap: 260, dogs: 1, pace: 1.24, sun: 60 },
  { houses: 6, letters: 5, lit: 280, gap: 340, dogs: 1, pace: 1.36, sun: 58 },
  { houses: 7, letters: 6, lit: 250, gap: 420, dogs: 1, pace: 1.5, sun: 58, field: true },
  { houses: 8, letters: 6, lit: 230, gap: 480, dogs: 2, pace: 1.42, sun: 56 },
  { houses: 9, letters: 7, lit: 210, gap: 540, dogs: 2, pace: 1.5, sun: 56, field: true },
  { houses: 10, letters: 8, lit: 190, gap: 600, dogs: 2, pace: 1.6, sun: 56, visit: true },
];
/* between the houses, one dog each */
const KENNELS = [
  [222, 32],
  [51, 32],
  [222, 148],
];
const PRX = 30,
  PRY = 19,
  POND = { x: 144, y: 108, rx: 36, ry: 18 };
export class RuralRoute extends Game {
  n = 0;
  phase: 'walk' | 'bitten' | 'morning' | 'late' | 'last' = 'walk';
  pt = 0;
  x = 144;
  y = 176;
  vx = 0;
  vy = 0;
  face: 'f' | 'b' | 'l' | 'r' = 'b';
  walked = 0;
  houses: House[] = [];
  /** who the letters are for, the next one first */
  bag: number[] = [];
  dogs: Dog[] = [];
  trail: Step[] = [];
  count = 0;
  matches = 3;
  match = 0;
  streak = 0;
  busy = 0;
  safe = 0;
  sun = 0;
  /** nobody bitten, no wrong door */
  clean = true;
  /** how many nights without a wrong door */
  cleans = 0;
  field: { x: number; y: number; bend: number; in: number } | null = null;
  lit = new Uint8Array(W * H);
  dim = new Uint8Array(W * H);
  round: Round = ROUNDS[0];
  smoke: { x: number; y: number; t: number }[] = [];
  /** the light under the ice */
  deep = 0;
  sent = 0;
  constructor(seed = 1, short = false) {
    super(W, H, INK, seed, short);
    this.start();
  }
  // ---- another night
  private start(last = false) {
    const r = this.r,
      n = this.n,
      k = n - ROUNDS.length + 1,
      R = (this.round =
        n < ROUNDS.length
          ? ROUNDS[n]
          : {
              houses: 11,
              letters: 8,
              lit: Math.max(90, 190 - k * 12),
              gap: 600 + k * 40,
              dogs: 2 + (n > 9 ? 1 : 0),
              pace: Math.min(2.1, 1.6 + 0.06 * k),
              sun: Math.max(40, 56 - k * 2),
              visit: true,
              field: true,
            });
    this.phase = last ? 'last' : 'walk';
    this.pt = 0;
    this.x = 144;
    this.y = LOW - 12;
    this.vx = this.vy = 0;
    this.face = 'b';
    this.trail = [];
    this.count = 0;
    this.matches = 3;
    this.match = this.busy = 0;
    this.safe = 0;
    this.streak = 0;
    this.clean = true;
    this.sun = R.sun * 60;
    this.smoke = [];
    this.deep = this.sent = 0;
    /* five places across, three down. The pond has the one in the middle */
    const slots: [number, number][] = [];
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 5; i++) if (!(j === 1 && i > 0 && i < 4) && !(j === 2 && i === 2)) slots.push([12 + i * 57, TOP + 4 + j * 57]);
    r.shuffle(slots);
    /* not all of them at one end */
    const who = r.shuffle(Array.from({ length: 12 }, (_, i) => i)),
      m = last ? 11 : R.houses;
    if (n === 0) slots.sort((a, b) => Math.abs(b[1] - 80) + Math.abs(b[0] - 126) * 0.4 - Math.abs(a[1] - 80) - Math.abs(a[0] - 126) * 0.4);
    this.houses = slots
      .slice(0, m)
      .map(([x, y], i) => ({
        x: x + r.i(-4, 4),
        y: y + r.i(-2, 3),
        who: who[i],
        col: r.i(0, 3),
        on: 210 + i * 26,
        next: 0,
        done: last,
        sulk: 0,
        t: r.i(0, 99),
      }));
    this.houses.sort((a, b) => a.y - b.y);
    this.field = null;
    if (R.field && !last) {
      /* where nobody has built anything */
      const free = slots.slice(m);
      const [x, y] = free.length ? free[0] : [230, 90];
      this.field = { x: x + 14, y: y + 14, bend: 0, in: 0 };
    }
    this.bag = last ? [GIRL] : r.shuffle(this.houses.map((h) => h.who)).slice(0, R.letters);
    if (n === 0) {
      /* the first one is for the house that is nearest */
      const h = [...this.houses].sort((a, b) => Math.hypot(a.x - this.x, a.y - this.y) - Math.hypot(b.x - this.x, b.y - this.y))[0];
      this.bag = [h.who, ...this.bag.filter((w) => w !== h.who)].slice(0, R.letters);
    }
    this.dogs = last
      ? []
      : Array.from({ length: R.dogs }, (_, i) => ({
          x: KENNELS[i][0],
          y: KENNELS[i][1],
          vx: 0,
          vy: 0,
          st: 'nap' as const,
          t: -i * 240,
          i: 0,
          f: -1,
          hx: KENNELS[i][0],
          hy: KENNELS[i][1],
        }));
    this.paint();
    this.fx('night');
    if (last) this.ev('last');
  }
  /** the village by lamplight, and by no light at all */
  private paint() {
    const s = this.scr,
      r = this.r;
    s.clip();
    s.ox = s.oy = 0;
    s.cls(6);
    for (let i = 0; i < 900; i++) s.dot(r.i(0, W), r.i(TOP, LOW), 7);
    for (let i = 0; i < 26; i++) {
      const x = r.i(0, W),
        y = r.i(TOP, LOW),
        w = r.i(14, 44);
      for (let u = 0; u < w; u++) s.dot(x + u, y + Math.round(Math.sin((u / w) * 3.14) * -3), 7);
      for (let u = 4; u < w - 4; u += 2) s.dot(x + u, y + 2 + Math.round(Math.sin((u / w) * 3.14) * -3), 5);
    }
    /* the pond */
    const P = POND;
    s.disc(P.x, P.y, P.rx + 2, 7, P.ry + 2);
    s.disc(P.x, P.y, P.rx, 5, P.ry);
    s.disc(P.x, P.y + 1, P.rx - 3, 4, P.ry - 3);
    for (let i = 0; i < 9; i++) {
      const x = P.x + r.i(-24, 16),
        y = P.y + r.i(-10, 10);
      s.line(x, y, x + r.i(4, 12), y - r.i(1, 4), 7);
    }
    s.disc(P.x + 14, P.y + 3, 4, 1, 3);
    s.ring(P.x + 14, P.y + 3, 5, 7, 3.6);
    /* firs along the edges */
    for (let i = 0; i < 11; i++) {
      const top = i < 6,
        x = top ? 8 + i * 57 + r.i(-6, 6) : r.pick([3, W - 4, 30, W - 30, 90, 196]),
        y = top ? TOP + 6 : LOW - r.i(0, 6);
      if (
        this.houses.some((h) => Math.abs(h.x + 17 - x) < 28 && Math.abs(h.y + 14 - y) < 34) ||
        this.houses.some((h) => Math.abs(h.x + 20 - x) < 42 && Math.abs(h.y + 40 - y) < 30)
      )
        continue;
      for (let j = 0; j < 15; j++) s.rect(x - j * 0.45, y - 14 + j, j * 0.9 + 1, 1, j % 4 === 0 ? 7 : 12);
      s.rect(x, y + 1, 2, 3, 9);
    }
    for (const d of KENNELS.slice(0, this.round.dogs).map(([x, y]) => [x - 7, y - 10])) {
      s.rect(d[0] + 1, d[1] + 5, 13, 9, 9);
      s.poly([d[0] - 1, d[1] + 6, d[0] + 7.5, d[1] - 1, d[0] + 16, d[1] + 6], 7);
      s.rect(d[0] + 5, d[1] + 8, 5, 6, 0);
    }
    for (const h of this.houses) this.house(h);
    this.lit.set(s.px);
    for (let i = 0; i < s.px.length; i++) this.dim[i] = DARK[s.px[i]];
  }
  private house(h: House) {
    const s = this.scr,
      { x, y } = h,
      c = [10, 12, 13, 15][h.col];
    s.rect(x + 1, y + 10, 32, 18, c);
    for (let j = 13; j < 28; j += 3) s.rect(x + 1, y + j, 32, 1, h.col === 3 ? 7 : 11);
    s.rect(x, y + 27, 34, 2, 11);
    /* a roof with a foot of snow on it */
    s.poly([x - 3, y + 12, x + 5, y, x + 29, y, x + 37, y + 12], 7);
    s.rect(x - 3, y + 11, 40, 2, 5);
    s.rect(x + 24, y - 5, 6, 8, 11);
    s.rect(x + 23, y - 6, 8, 2, 7);
    s.rect(x + 5, y + 16, 7, 12, 9);
    s.rect(x + 10, y + 22, 1, 1, 6);
    s.rect(x + 16, y + 15, 14, 10, 7);
    s.rect(x + 17, y + 16, 12, 8, 1);
    /* the box, by the path */
    s.rect(x - 1, y + 33, 2, 7, 9);
    s.rect(x - 4, y + 29, 8, 5, 15);
    s.rect(x - 4, y + 29, 8, 1, 7);
  }
  private poolOf(h: House) {
    return { x: h.x + 20, y: h.y + 42 };
  }
  private box(h: House) {
    return { x: h.x, y: h.y + 38 };
  }
  private bright(h: House) {
    return h.done || h.on > 0;
  }
  /** can anybody see what goes on here? */
  private seen(x: number, y: number) {
    if (this.match > 0 && Math.hypot(x - this.x, y - this.y) < 38) return true;
    for (const h of this.houses)
      if (this.bright(h)) {
        const p = this.poolOf(h);
        if (((x - p.x) / PRX) ** 2 + ((y - p.y) / PRY) ** 2 < 1) return true;
      }
    return false;
  }
  private onIce(x: number, y: number) {
    return ((x - POND.x) / POND.rx) ** 2 + ((y - POND.y) / POND.ry) ** 2 < 1;
  }
  /** houses are in the way of everybody */
  private wall(o: { x: number; y: number }) {
    for (const h of this.houses) {
      const l = h.x - 4,
        r = h.x + 38,
        t = h.y + 6,
        b = h.y + 33;
      if (o.x > l && o.x < r && o.y > t && o.y < b) {
        const d = [o.x - l, r - o.x, o.y - t, b - o.y],
          i = d.indexOf(Math.min(...d));
        if (i === 0) o.x = l;
        else if (i === 1) o.x = r;
        else if (i === 2) o.y = t;
        else o.y = b;
      }
    }
    o.x = clamp(o.x, 6, W - 6);
    o.y = clamp(o.y, TOP + 8, LOW - 2);
  }
  protected play(p: Pad) {
    this.pt++;
    this.pace = 1 + 0.3 * clamp(1 - this.sun / (this.round.sun * 60));
    this.music = this.phase === 'last' ? 0 : 1;
    for (const h of this.houses) this.lamp(h);
    if (this.t % 26 === 0) for (const h of this.houses) if (this.bright(h)) this.smoke.push({ x: h.x + 27, y: h.y - 7, t: 0 });
    this.smoke = this.smoke.filter((q) => (q.t++, (q.y -= 0.12), (q.x += 0.1 + Math.sin(q.t * 0.05) * 0.08), q.t < 90));
    if (this.phase === 'morning' || this.phase === 'late') {
      for (const d of this.dogs) this.sit(d);
      if (this.pt > 150) this.dawn();
      return;
    }
    if (this.phase === 'bitten') {
      for (const d of this.dogs) this.dog(d);
      if (this.pt > 100) {
        if (this.lives <= 0) return void (this.over = true);
        this.phase = 'walk';
        this.safe = 130;
      }
      return;
    }
    this.walk(p);
    if (this.phase === 'last') return this.under();
    for (const d of this.dogs) this.dog(d);
    if (this.field) this.lure(this.field);
    if (this.safe > 0) this.safe--;
    if (this.match > 0) this.match--;
    this.sun--;
    if (this.sun === 600) this.fx('rooster');
    if (this.sun <= 0 && this.phase === 'walk') {
      this.phase = 'late';
      this.pt = 0;
      this.lives--;
      this.end = 'THE SUN WAS FASTER';
      this.fx('lost');
      this.ev('late');
    }
  }
  private walk(p: Pad) {
    const l = Math.hypot(p.x, p.y),
      ice = this.onIce(this.x, this.y),
      go = l > 0.3 && this.busy <= 0;
    if (this.busy > 0) this.busy--;
    const v = 1.14,
      k = ice ? 0.028 : 0.28;
    this.vx += ((go ? (p.x / Math.max(1, l)) * v * (ice ? 1.25 : 1) : 0) - this.vx) * k;
    this.vy += ((go ? (p.y / Math.max(1, l)) * v * (ice ? 1.25 : 1) : 0) - this.vy) * k;
    this.x += this.vx;
    this.y += this.vy;
    this.wall(this);
    if (go) {
      this.face = Math.abs(p.x) > Math.abs(p.y) ? (p.x < 0 ? 'l' : 'r') : p.y < 0 ? 'b' : 'f';
      this.walked += Math.hypot(this.vx, this.vy);
      if (this.t % 16 === 0) this.fx(ice ? 'skate' : 'snow', 0.9 + this.r() * 0.2, 0.35);
    }
    const last = this.trail[this.trail.length - 1];
    if (!ice && (!last || Math.hypot(last.x - this.x, last.y - this.y) > 5)) {
      this.trail.push({ x: this.x, y: this.y, n: this.count++ });
      if (this.trail.length > 500) this.trail.shift();
      /* it shows, in any light */
      const s = this.count % 2 ? 2 : -2,
        a = Math.atan2(this.vy, this.vx),
        x = Math.round(this.x - Math.sin(a) * s),
        y = Math.round(this.y + 6 + Math.cos(a) * s);
      if (y > TOP && y < LOW && x > 0 && x < W - 1)
        for (const [i, c] of [
          [0, 8],
          [1, 8],
        ]) {
          this.lit[y * W + x + i] = c;
          this.dim[y * W + x + i] = 1;
        }
    }
    if (!this.hit(p) || this.busy > 0) return;
    const h = this.houses.find((q) => Math.hypot(this.box(q).x - this.x, this.box(q).y - this.y) < 15 && !q.done);
    if (h && this.phase === 'walk') this.post(h);
    else if (this.phase === 'last') this.post2();
    else if (this.matches > 0 && this.match <= 0) {
      this.matches--;
      this.match = 150;
      this.fx('match');
      this.ev('match', this.matches);
    } else this.fx('no');
  }
  private post(h: House) {
    if (h.who === this.bag[0]) {
      const dark = h.on <= 0;
      this.streak = Math.min(8, this.streak + 1);
      this.bag.shift();
      h.done = true;
      this.add(100 * this.streak * (dark ? 2 : 1), h.x + 18, h.y - 8, dark ? 7 : 8);
      if (dark) this.pop('FROM MEMORY', h.x + 18, h.y - 18, 5, 60);
      this.fx('post', Math.pow(2, [0, 2, 4, 5, 7, 9, 11, 12][this.streak - 1] / 12));
      this.ev(dark ? 'memory' : 'post', this.bag.length);
      if (!this.bag.length) {
        this.phase = 'morning';
        this.pt = 0;
        if (this.clean) this.cleans++;
        const rest = Math.ceil(this.sun / 60);
        this.add(rest * 25 + this.matches * 100 + (this.clean ? 500 * (this.n + 1) : 0));
        this.fx('morning');
        this.ev(this.clean ? 'clean' : 'round', this.n);
      }
    } else {
      this.streak = 0;
      this.clean = false;
      this.busy = 70;
      h.sulk = 500;
      h.on = 60;
      h.next = 900;
      this.pop('NOT MINE', h.x + 18, h.y - 8, 10, 60);
      this.fx('wrong');
      this.ev('wrong');
    }
  }
  /** somebody gets up for a glass of water */
  private lamp(h: House) {
    h.t++;
    if (h.sulk > 0) h.sulk--;
    if (h.done) return;
    if (h.on > 0) {
      if (--h.on === 0) {
        h.next = Math.round(this.round.gap * this.r.r(0.7, 1.3));
        this.fx('click', 0.8, 0.4);
        if (this.round.visit && this.pt > 500 && this.r() < 0.35) {
          /* two of them have changed places, the way neighbours do */
          const o = this.houses.filter((q) => q !== h && !q.done && q.on <= 0);
          if (o.length) {
            const q = this.r.pick(o);
            [h.who, q.who] = [q.who, h.who];
            q.next = Math.min(q.next, 50);
            h.next = 90;
            for (const o of [h, q]) this.pop('MOVED', o.x + 18, o.y - 8, 5, 90);
            this.fx('moved');
            this.ev('moved');
          }
        }
      }
    } else if (--h.next <= 0 && h.sulk <= 0) {
      h.on = Math.round(this.round.lit * this.r.r(0.8, 1.2));
      this.fx('click', 1.2, 0.5);
    }
  }
  private sit(d: Dog) {
    d.st = 'good';
    d.t++;
    d.vx = d.vy = 0;
  }
  private dog(d: Dog) {
    d.t++;
    const pace = this.round.pace,
      dx = this.x - d.x,
      dy = this.y - d.y,
      far = Math.hypot(dx, dy),
      shown = this.seen(d.x, d.y),
      hid = this.seen(this.x, this.y),
      ice = this.onIce(d.x, d.y);
    const run = (x: number, y: number, v: number, turn: number) => {
      const e = Math.hypot(x - d.x, y - d.y) || 1;
      d.vx += (((x - d.x) / e) * v - d.vx) * turn;
      d.vy += (((y - d.y) / e) * v - d.vy) * turn;
      return e;
    };
    if (d.st === 'nap') {
      d.vx = d.vy = 0;
      if (d.t > 260 && this.trail.length > 6) {
        d.st = 'track';
        d.t = 0;
        /* he starts where you started, not where you are */
        d.i = this.trail[Math.max(0, this.trail.length - 46)].n;
        this.fx('bark');
        this.ev('dog');
      }
      return;
    }
    if (d.st === 'proud') {
      const e = run(d.hx, d.hy, 1.7, 0.1);
      if (e < 6) ((d.st = 'nap'), (d.t = 20));
    } else if (ice && d.st !== 'slide' && Math.hypot(d.vx, d.vy) > 0.5) {
      /* dogs are not made for this */
      d.st = 'slide';
      d.t = 0;
      this.fx('skid');
      this.ev('slide');
    } else if (d.st === 'slide') {
      d.vx *= 0.996;
      d.vy *= 0.996;
      if (!ice || Math.hypot(d.vx, d.vy) < 0.12) {
        d.st = ice ? 'round' : 'lost';
        d.t = 0;
      }
    } else if (shown) {
      if (d.st !== 'good') {
        d.st = 'good';
        d.t = 0;
        this.fx('good', 1, 0.6);
        this.ev('good');
      }
      d.vx *= 0.8;
      d.vy *= 0.8;
      if (d.t > 170) ((d.st = 'round'), (d.t = 0));
    } else if (d.st === 'good') {
      d.st = 'track';
      d.t = 0;
      this.catchUp(d);
    } else if (d.st === 'round') {
      /* round the outside of the light, to where the tracks go on */
      const q = this.trail.find((s) => s.n > d.i && !this.seen(s.x, s.y) && Math.hypot(s.x - d.x, s.y - d.y) > 12) ?? null;
      if (q) {
        run(q.x, q.y, pace * 0.8, 0.12);
        if (Math.hypot(q.x - d.x, q.y - d.y) < 16) ((d.st = 'track'), (d.i = q.n));
      } else if (far > 60) run(this.x, this.y, pace * 0.7, 0.08);
      else ((d.vx *= 0.9), (d.vy *= 0.9));
      if (d.t > 420) ((d.st = 'track'), this.catchUp(d));
    } else if (d.st === 'lost') {
      d.vx = d.vx * 0.92 + Math.sin(d.t * 0.11) * 0.08;
      d.vy = d.vy * 0.92 + Math.cos(d.t * 0.09) * 0.08;
      if (d.t > 110) ((d.st = 'track'), (d.t = 0), this.catchUp(d, true));
    } else if (d.st === 'rush') {
      run(this.x, this.y, pace * 1.42, 0.045);
      if (d.t % 24 === 0) this.fx('growl', 1, 0.5);
      if (far > 74 || hid) ((d.st = hid ? 'round' : 'track'), (d.t = 0), this.catchUp(d));
    } else {
      const s = this.trail.find((q) => q.n >= d.i);
      if (!s) {
        if (this.onIce(this.x, this.y) || far > 90) ((d.st = 'lost'), (d.t = 0), this.ev('lost'));
        else run(this.x, this.y, pace, 0.14);
      } else if (run(s.x, s.y, pace, 0.2) < 7) d.i = s.n + 1;
      if (far < 44 && !hid && this.phase === 'walk') {
        d.st = 'rush';
        d.t = 0;
        this.fx('bark', 1.1);
        this.ev('rush');
      }
      if (d.t % 90 === 30) this.fx('sniff', 1, 0.4);
    }
    /* he stays off whatever stands in the field, and he will tell you so if you listen */
    if (this.field && Math.hypot(d.x - this.field.x, d.y - this.field.y - 14) < 52 && d.st !== 'slide') {
      const a = Math.atan2(d.y - this.field.y - 14, d.x - this.field.x);
      d.vx += Math.cos(a) * 0.5;
      d.vy += Math.sin(a) * 0.5;
      if (this.t % 80 === 0) (this.fx('whine', 1, 0.7), this.ev('whine'));
    }
    if (d.st !== 'slide' && d.st !== 'proud')
      for (const h of this.houses)
        if (h.done) {
          /* never quite into a light that is going to stay on */
          const q = this.poolOf(h),
            u = (d.x - q.x) / PRX,
            v = (d.y - q.y) / PRY,
            e = Math.hypot(u, v);
          if (e < 1.12 && d.st === 'round') ((d.vx += (u / (e || 1)) * 0.22 - v * 0.12), (d.vy += (v / (e || 1)) * 0.22 + u * 0.12));
        }
    d.x += d.vx;
    d.y += d.vy;
    if (d.st !== 'proud') this.wall(d);
    if (Math.abs(d.vx) > 0.15) d.f = Math.sign(d.vx);
    if (this.phase === 'walk' && this.safe <= 0 && !shown && !hid && d.st !== 'nap' && d.st !== 'proud' && d.st !== 'good' && far < 10) this.bite(d);
  }
  /** picks up the newest tracks that are near him */
  private catchUp(d: Dog, far = false) {
    let best = d.i;
    for (const q of this.trail) if (q.n > best && Math.hypot(q.x - d.x, q.y - d.y) < (far ? 120 : 40) && !this.seen(q.x, q.y)) best = q.n;
    d.i = far ? Math.max(d.i, best - 24) : best;
  }
  private bite(d: Dog) {
    this.lives--;
    this.clean = false;
    this.streak = 0;
    this.phase = 'bitten';
    this.pt = 0;
    this.stop = 12;
    this.jolt = 4;
    d.st = 'proud';
    d.t = 0;
    this.end = 'NO TROUSERS LEFT';
    this.burst(this.x, this.y, 14, [15, 7, 13], 1.5, 0.02, 40);
    this.fx('bite');
    this.ev('bite');
  }
  /** it is bright and warm there, and there is nobody */
  private lure(f: NonNullable<RuralRoute['field']>) {
    const d = Math.hypot(this.x - f.x, (this.y - f.y - 16) * 1.4);
    f.in = d < 26 ? f.in + 1 : Math.max(0, f.in - 2);
    f.bend = clamp(f.in / 60);
    if (f.in === 20) (this.fx('hum'), this.ev('lamp'));
    if (f.in > 60 && this.phase === 'walk') {
      this.lives--;
      this.clean = false;
      this.phase = 'bitten';
      this.pt = 0;
      this.stop = 14;
      this.jolt = 4;
      this.end = 'EVEN THE DOG KNEW';
      f.in = 0;
      this.burst(this.x, this.y, 18, [8, 6, 13], 1.4, -0.03, 50);
      this.fx('gulp');
      this.ev('taken');
      this.x = 144;
      this.y = LOW - 12;
    }
  }
  private dawn() {
    if (this.phase === 'late' && this.lives <= 0) return void (this.over = true);
    if (this.phase === 'morning') this.n++;
    /* a whole postal week without a wrong door, and there is one letter more */
    if (this.phase === 'morning' && !this.saw && this.cleans >= 6) {
      this.saw = true;
      return this.start(true);
    }
    this.start();
  }
  // ---- one more letter, for a shadow that nobody here has got
  private under() {
    if (this.pt > 260) this.deep = clamp(this.deep + 0.006);
    if (this.pt === 262) this.fx('under');
    if (this.sent) {
      this.sent++;
      if (this.sent > 420) this.start();
    } else if (this.pt > 60 * 50) this.start();
  }
  private post2() {
    const h = this.houses.find((q) => Math.hypot(this.box(q).x - this.x, this.box(q).y - this.y) < 15);
    if (Math.hypot(this.x - POND.x - 14, this.y - POND.y - 3) < 17 && !this.sent) {
      this.sent = 1;
      this.bag = [];
      this.busy = 9999;
      this.add(3000, POND.x, POND.y - 30, 7);
      this.fx('post', 1);
      this.fx('window', 1);
    } else if (h) (this.pop('NOT FOR US', h.x + 18, h.y - 8, 8, 60), this.fx('wrong', 1.2, 0.5));
  }
  // ---- the picture
  draw() {
    const s = this.scr;
    s.clip();
    this.still();
    s.px.set(this.dim);
    this.shake();
    s.clip(0, TOP, W, LOW - TOP);
    for (const h of this.houses) if (this.bright(h)) this.shine(h);
    if (this.phase === 'last' && this.deep > 0) {
      s.mist(POND.x - POND.rx, POND.y - POND.ry, POND.rx * 2, POND.ry * 2, 6, 0);
      for (let y = -POND.ry; y < POND.ry; y++)
        for (let x = -POND.rx; x < POND.rx; x++) {
          const d = (x / (POND.rx - 4)) ** 2 + (y / (POND.ry - 3)) ** 2;
          if (d < this.deep && (d < this.deep * 0.6 || (x + y) & 1)) s.dot(POND.x + x, POND.y + y, d < 0.5 ? 6 : 8);
        }
      if (this.deep > 0.7) s.mid(BIG[GIRL], POND.x - 8, POND.y - 1 + Math.round(Math.sin(this.t * 0.04)), { all: 9 });
      s.disc(POND.x + 14, POND.y + 3, 4, 1, 3);
    }
    if (this.match > 0) pool(s, this.lit, this.x, this.y + 2, 38 + (this.t % 5 === 0 ? 1 : 0) - (this.match < 30 ? 12 : 0), 0.5, 30);
    if (this.field) this.drawField(this.field);
    for (const q of this.smoke) if (q.t < 60 || q.t & 1) s.rect(q.x, q.y, q.t > 40 ? 3 : 2, 2, q.t > 50 ? 3 : 4);
    const near = this.phase === 'walk' ? this.houses.find((q) => Math.hypot(this.box(q).x - this.x, this.box(q).y - this.y) < 15 && !q.done) : null;
    for (const h of this.houses) {
      const b = this.box(h);
      if (h.done) s.rect(b.x + 3, b.y - 12, 2, 5, 10);
      else if (h === near && this.t & 8) s.box(b.x - 6, b.y - 11, 12, 9, 7);
    }
    const all = [...this.dogs.map((d) => ({ y: d.y, f: () => this.drawDog(d) })), { y: this.y, f: () => this.man() }].sort((a, b) => a.y - b.y);
    for (const q of all) q.f();
    this.drawBits();
    this.drawPops();
    const day =
      this.phase === 'morning' ? this.pt / 150 : this.phase === 'late' ? 1 : this.sun < 600 && this.phase === 'walk' ? (1 - this.sun / 600) * 0.4 : 0;
    if (day > 0) for (let y = TOP; y < LOW; y += 4) s.mist(0, y, W, 4, 8, clamp(day * 0.9 - (y - TOP) / (LOW - TOP) / 1.6) * 0.45);
    s.clip();
    this.still();
    this.panel();
    this.words();
  }
  private words() {
    const s = this.scr,
      m = W / 2;
    if (this.phase === 'walk' && this.pt < 200 && (this.pt < 170 || this.pt & 4)) {
      s.text(`NIGHT ${this.n + 1}`, m, 84, 7, { mid: true, k: 2, sh: 1 });
      s.text(this.n ? 'WHO LIVES WHERE?' : 'LOOK WHO LIVES WHERE', m, 106, 6, { mid: true, sh: 1 });
    }
    if (this.phase === 'morning' && this.pt > 20) {
      s.rect(m - 112, 68, 224, this.clean ? 60 : 46, 1);
      s.text(this.clean ? 'A CLEAN ROUND' : 'GOOD MORNING', m, 73, 7, { mid: true, k: 2 });
      s.text(`SECONDS LEFT  ${Math.ceil(this.sun / 60)} * 25`, m, 94, 6, { mid: true });
      s.text(`MATCHES LEFT  ${this.matches} * 100`, m, 104, 6, { mid: true });
      if (this.clean) s.text(`NO WRONG DOOR  ${500 * (this.n + 1)}`, m, 114, 8, { mid: true });
    }
    if (this.phase === 'late' && this.pt > 20) {
      s.rect(m - 112, 68, 224, 40, 1);
      s.text('THE SUN IS UP', m, 73, 8, { mid: true, k: 2 });
      s.text(this.bag.length > 1 ? `${this.bag.length} LETTERS LEFT` : 'ONE LETTER LEFT', m, 95, 7, { mid: true });
    }
    if (this.phase === 'bitten' && this.pt > 16)
      s.strip(this.end === 'EVEN THE DOG KNEW' ? 'EVEN THE DOG KNEW' : 'HE HAS YOUR TROUSERS', m, 72, 7, 1);
    if (this.phase === 'last') {
      if (this.pt < 200) s.text('ONE MORE', m, 78, 7, { mid: true, k: 2, sh: 1 });
      if (this.sent > 60) NIGHTMAIL.page.forEach((t, i) => this.sent > 60 + i * 60 && s.text(t, m, LOW + 8 + i * 12, i ? 6 : 7, { mid: true }));
    }
  }
  /** a window, what it throws on the snow, and who */
  private shine(h: House) {
    const s = this.scr,
      p = this.poolOf(h),
      low = !h.done && h.on < 34 && h.on & 4;
    if (low) return;
    pool(s, this.lit, p.x, p.y, PRX + 3, 0.6, PRY + 2);
    s.rect(h.x + 17, h.y + 16, 12, 8, 8);
    s.rect(h.x + 18, h.y + 17, 10, 6, 6);
    s.rect(h.x + 22, h.y + 16, 1, 8, 9);
    const bob = h.done ? Math.round(Math.sin(this.t * 0.08 + h.t) * 0.7) : 0;
    s.put(BIG[h.who], p.x - 9, p.y - 9 + bob, { all: h.done ? 8 : 9 });
    if (h.done) {
      /* reading */
      s.rect(p.x + 8, p.y - 4 + bob, 7, 5, 7);
      s.rect(p.x + 9, p.y - 2 + bob, 5, 1, 15);
    }
  }
  private drawField(f: NonNullable<RuralRoute['field']>) {
    const s = this.scr,
      b = f.bend,
      x = f.x,
      y = f.y;
    pool(s, this.lit, x, y + 18, 27, 0.55, 17);
    s.rect(x + 10, y - 12, 2, 32, 1);
    for (let i = 0; i <= 10; i++) s.rect(x + 10 - i, y - 12 - Math.sin((i / 10) * 3.1) * 5 + b * 12 * (i / 10) ** 2, 2, 2, 1);
    const hy = y - 11 + b * 12;
    s.rect(x - 4, hy, 8, 3, 1);
    s.rect(x - 3, hy + 3, 6, 3, b > 0.5 ? 7 : 8);
    s.rect(x - 2, hy + 3, 4, 2, 6);
  }
  private man() {
    const s = this.scr;
    if (this.phase === 'bitten' && this.end === 'EVEN THE DOG KNEW') return;
    if (this.safe > 0 && this.t & 4) return;
    const st = (this.walked >> 3) & 1,
      set = this.face === 'f' ? FRONT : this.face === 'b' ? BACK : SIDE,
      still = Math.hypot(this.vx, this.vy) < 0.15,
      p = set[still ? 0 : st],
      x = Math.round(this.x) - 5,
      y = Math.round(this.y) - 8 + (still ? 0 : st);
    s.put(p, x, y, { flip: this.face === 'l' });
    if (this.phase === 'bitten' || this.lives < 1) {
      /* long johns */
      s.rect(x + 2, y + 10, 6, 2, 10);
      s.rect(x + 2, y + 12, 2, 1, 10);
      s.rect(x + 6, y + 12, 2, 1, 10);
      if (this.phase === 'bitten' && this.pt & 8) s.text('!', x + 1, y - 10, 10);
    }
    if (this.match > 0) {
      const u = x + (this.face === 'l' ? -2 : 10);
      s.rect(u, y + 6, 1, 3, 9);
      s.rect(u, y + 3 + (this.t & 2 ? 0 : 1), 1, 3, 8);
      s.dot(u, y + 4, 7);
    }
  }
  private drawDog(d: Dog) {
    const s = this.scr,
      f = d.f < 0,
      x = d.x,
      y = d.y - 2;
    if (d.st === 'nap') {
      if (this.t % 60 < 30) s.tiny('Z', x - 2, y - 14 - (this.t % 30) / 6, 5);
      return;
    }
    if (d.st === 'good') {
      s.mid(SITS[(this.t >> 3) & 1], x, y, { flip: f });
      return;
    }
    if (d.st === 'slide') {
      s.mid(SPLAY, x, y, { flip: (d.t >> 3) % 4 > 1 !== f });
      return;
    }
    const v = Math.hypot(d.vx, d.vy);
    s.mid(v < 0.2 ? SITS[0] : DOG[(this.t >> (d.st === 'rush' ? 2 : 3)) & 1], x, y, { flip: f });
    if (d.st === 'proud') s.mid(PANTS, x + (f ? -9 : 9), y + 1);
    else if (d.st === 'rush' && this.t & 4) s.text('!', x - 3, y - 15, 10);
    else if (d.st === 'lost') s.text('?', x - 3, y - 15, 7);
    if (this.field && Math.hypot(d.x - this.field.x, d.y - this.field.y - 14) < 62 && this.t % 60 < 40) s.tiny('WHINE', x, y - 13, 5, { mid: true });
  }
  /** the letter in your hand, what is left in the bag, and how long until it is light */
  private panel() {
    const s = this.scr;
    s.rect(0, 0, W, TOP, 0);
    s.text(String(this.score).padStart(6, '0'), 4, 3, 7);
    s.tiny('BEST', 172, 5, 4);
    s.text(String(Math.max(this.hi, this.score)).padStart(6, '0'), W - 4, 3, 5, { end: true });
    for (let i = 0; i < Math.min(5, this.lives - (this.phase === 'bitten' || this.phase === 'late' ? 0 : 1)); i++) s.put(PANTS, 62 + i * 10, 5);
    s.rect(0, LOW, W, H - LOW, 0);
    s.rect(0, LOW, W, 1, 2);
    /* the letter */
    const x = 118,
      y = LOW + 4;
    for (let i = Math.min(3, this.bag.length - 1); i > 0; i--) s.rect(x + i * 3, y + i * 1, 50, 24, i & 1 ? 5 : 4);
    if (this.bag.length) {
      s.rect(x, y, 50, 24, 7);
      s.box(x, y, 50, 24, 5);
      s.line(x + 1, y + 1, x + 8, y + 5, 5);
      s.rect(x + 40, y + 3, 7, 8, 10);
      s.put(BIG[this.bag[0]], x + 13, y + 3, { all: 1 });
      if (this.busy > 0 && this.busy < 999 && this.t & 4) s.box(x - 1, y - 1, 52, 26, 10);
    }
    if (this.sent) return;
    if (this.bag.length) {
      s.tiny('FOR', x - 16, y + 9, 5);
      s.tiny(`${this.bag.length} TO GO`, x + 66, y + 3, 5);
    }
    if (this.streak > 1) s.tiny(`${this.streak} IN A ROW`, x + 66, y + 12, 8);
    for (let i = 0; i < this.matches; i++) s.put(MATCH, 8 + i * 6, y + 8);
    s.tiny('MATCHES', 6, y + 18, 4);
    if (this.phase === 'last') return;
    /* the sun comes up at the end of the line */
    const k = clamp(1 - this.sun / (this.round.sun * 60)),
      u = 236,
      w = 46;
    s.rect(u, y + 16, w, 1, 4);
    for (let i = 0; i < w; i += 4) s.dot(u + i, y + 14, i / w < k ? 8 : 2);
    s.disc(u + w * k, y + 13, 3, k > 0.82 && this.t & 8 ? 10 : 8);
    s.rect(u - 4, y + 17, w + 8, 5, 0);
    s.tiny('SUNRISE', u + w, y + 19, 4, { end: true });
  }
  // ---- somebody else at the stick
  private plan = pad();
  private wait = 0;
  private knows: Record<number, number> = {};
  think(k: number): Pad {
    if (this.wait-- > 0) return { ...this.plan, a: false };
    this.wait = Math.round(14 - 11 * k + this.r() * 5);
    return (this.plan = this.decide(k));
  }
  private decide(k: number): Pad {
    const to = (x: number, y: number, a = false) => {
      let dx = x - this.x,
        dy = y - this.y;
      const e = Math.hypot(dx, dy) || 1;
      if (e < 3) return pad(0, 0, a);
      dx /= e;
      dy /= e;
      /* round the houses */
      for (const h of this.houses) {
        const cx = h.x + 17,
          cy = h.y + 19,
          u = this.x + dx * 12 - cx,
          v = this.y + dy * 12 - cy;
        if (Math.abs(u) < 25 && Math.abs(v) < 19 && Math.hypot(x - this.x, y - this.y) > 16) {
          const s = Math.sign((cx - this.x) * dy - (cy - this.y) * dx) || 1;
          [dx, dy] = [dx * 0.2 + dy * -s, dy * 0.2 + dx * s];
        }
      }
      /* and not into the dog */
      for (const d of this.dogs) {
        const q = Math.hypot(this.x - d.x, this.y - d.y) || 1;
        if (k > 0.2 && q < 56 && d.st !== 'nap' && d.st !== 'good' && d.st !== 'proud') {
          dx += ((this.x - d.x) / q) * (1 - q / 60) * 2 * k;
          dy += ((this.y - d.y) / q) * (1 - q / 60) * 2 * k;
        }
      }
      if (this.field && k > 0.3) {
        const q = Math.hypot(this.x - this.field.x, this.y - this.field.y - 16) || 1;
        if (q < 44) ((dx += ((this.x - this.field.x) / q) * 1.4), (dy += ((this.y - this.field.y - 16) / q) * 1.4));
      }
      const n = Math.hypot(dx, dy) || 1;
      return pad(clamp(dx / n + (this.r() - 0.5) * (1 - k) * 0.6, -1, 1), clamp(dy / n + (this.r() - 0.5) * (1 - k) * 0.6, -1, 1), a);
    };
    if (this.phase === 'last')
      return this.pt < 330 ? pad() : Math.hypot(this.x - POND.x - 14, this.y - POND.y - 3) < 10 ? pad(0, 0, true) : to(POND.x + 14, POND.y + 3);
    if (this.phase !== 'walk') return ((this.knows = {}), pad());
    /* what has been seen is remembered, by some better than by others */
    if (this.pt < 3) this.knows = {};
    this.houses.forEach((h, i) => {
      if (this.bright(h) && this.r() < 0.12 + 0.5 * k) this.knows[i] = h.who;
      else if (this.r() < 0.0012 * (1 - k)) delete this.knows[i];
    });
    const bad = this.dogs
        .filter((d) => d.st !== 'nap' && d.st !== 'good' && d.st !== 'proud' && d.st !== 'slide')
        .sort((a, b) => Math.hypot(a.x - this.x, a.y - this.y) - Math.hypot(b.x - this.x, b.y - this.y))[0],
      gap = bad ? Math.hypot(bad.x - this.x, bad.y - this.y) : 999,
      i = Number(Object.keys(this.knows).find((q) => this.knows[+q] === this.bag[0] && !this.houses[+q].done) ?? -1),
      h = this.houses[i],
      b = h && this.box(h);
    if (b && Math.hypot(b.x - this.x, b.y + 2 - this.y) < 11 && this.busy <= 0) return pad(0, 0, true);
    if (gap < 34 && !this.seen(this.x, this.y) && this.match <= 0 && k > 0.25 && (!b || Math.hypot(b.x - this.x, b.y - this.y) > 30))
      return this.matches > 0 && this.r() < 0.4 + 0.6 * k ? pad(0, 0, true) : to(POND.x, POND.y);
    if (
      gap < 60 &&
      k > 0.4 &&
      this.seen(this.x, this.y) &&
      this.match <= 0 &&
      (!b || Math.hypot(b.x - this.x, b.y - this.y) > 70) &&
      this.sun > 500
    ) {
      const s = this.houses.find((q) => this.bright(q) && Math.hypot(this.poolOf(q).x - this.x, this.poolOf(q).y - this.y) < PRX);
      if (s && (s.done || s.on > 60)) return to(this.poolOf(s).x, this.poolOf(s).y);
    }
    if (b) return to(b.x, b.y + 3);
    /* no idea: go and look at a house one does not know yet */
    const o = this.houses
      .map((q, j) => ({ q, j }))
      .filter(({ q, j }) => this.knows[j] === undefined && !q.done && (this.bright(q) || k < 0.3))
      .sort((a, c) => Math.hypot(a.q.x - this.x, a.q.y - this.y) - Math.hypot(c.q.x - this.x, c.q.y - this.y))[0];
    if (o) {
      const c = this.box(o.q);
      if (k < 0.25 && Math.hypot(c.x - this.x, c.y + 2 - this.y) < 11 && this.busy <= 0) return pad(0, 0, this.r() < 0.3);
      return to(c.x + 14, c.y + 6);
    }
    const l = this.houses
      .filter((q) => this.bright(q))
      .sort((a, c) => Math.hypot(a.x - this.x, a.y - this.y) - Math.hypot(c.x - this.x, c.y - this.y))[0];
    return l ? to(this.poolOf(l).x, this.poolOf(l).y) : to(POND.x, POND.y + 34);
  }
}
export const NIGHTMAIL: Cart = {
  id: 'nightmail',
  name: 'Rural Route',
  W,
  H,
  ink: INK,
  ui: [1, 7, 8, 5],
  sky: [1, 1, 2, 3],
  best: 'THE EARLIEST',
  make: (seed, short) => new RuralRoute(seed, short),
  stick: 'Walk',
  button: 'Post the letter. Anywhere else: strike a match',
  card: [
    'No names. Each letter shows a shadow.',
    'Look whose shadow is in the light.',
    'The dog follows your tracks in the dark.',
    'He is a good dog when somebody is looking.',
    'There are no tracks on ice.',
  ],
  page: ['SHE STILL WRITES TO A GIRL', 'WHO NEVER MOVED.'],
  title: (s, t) => {
    s.cls(3);
    for (let i = 0; i < 220; i++) s.dot((i * 73) % W, 40 + ((i * 131) % 184), i % 3 ? 4 : 2);
    s.rect(0, 0, W, 46, 1);
    for (let i = 0; i < 40; i++) s.dot((i * 61) % W, (i * 37) % 40, i % 3 ? 3 : 5);
    s.poly([48, 30, 74, 8, 214, 8, 240, 30], 4);
    s.rect(60, 30, 168, 34, 1);
    const on = t > 30 && !(t > 36 && t < 42),
      L = ['RURAL', 'ROUTE'];
    s.rect(88, 36, 112, 23, on ? 6 : 0);
    for (const x of [115, 143, 171]) s.rect(x, 36, 2, 23, 1);
    if (on) {
      /* the name is what somebody in there is throwing on the snow */
      s.poly([66, 66, 222, 66, 280, 198, 8, 198], 8);
      s.poly([70, 66, 218, 66, 270, 192, 18, 192], 6);
    }
    L.forEach((l, i) => s.text(l, W / 2, 98 + i * 44, on ? 9 : 2, { mid: true, k: 4 }));
    if (on && t > 90) {
      const k = Math.min(1, (t - 90) / 200);
      s.mid(SITS[(t >> 3) & 1], 250, 182);
      s.mid(BACK[(t >> 3) & 1], 36, 214 - k * 28);
    }
  },
  how: (s, t) => {
    s.cls(2);
    for (let i = 0; i < 160; i++) s.dot((i * 73) % W, (i * 131) % H, 3);
    s.text('FOR WHOM IS IT?', 78, 22, 7, { mid: true });
    s.rect(54, 38, 50, 24, 7);
    s.box(54, 38, 50, 24, 5);
    s.rect(94, 41, 7, 8, 10);
    s.put(BIG[0], 67, 41, { all: 1 });
    s.text('WHOSE SHADOW?', 212, 22, 7, { mid: true });
    const on = t % 200 < 130;
    if (on) {
      s.disc(212, 58, 32, 6, 17);
      s.put(BIG[0], 203, 48, { all: 9 });
    } else s.disc(212, 58, 32, 3, 17);
    s.text('LOOK BEFORE THE LIGHT GOES OUT', W / 2, 86, 6, { mid: true });
    s.text('IN THE LIGHT', 78, 112, 7, { mid: true });
    s.disc(78, 136, 26, 6, 13);
    s.mid(SITS[(t >> 3) & 1], 78, 134);
    s.text('A GOOD DOG', 78, 156, 6, { mid: true });
    s.text('IN THE DARK', 212, 112, 7, { mid: true });
    const x = 180 + ((t * 0.7) % 80);
    for (let i = 0; i < 9; i++) s.rect(178 + i * 9, 142 + (i % 2) * 3, 2, 1, 1);
    s.mid(DOG[(t >> 3) & 1], x, 135);
    s.text('NOT SO GOOD', 212, 156, 10, { mid: true });
    s.text('HE FOLLOWS YOUR TRACKS', W / 2, 180, 7, { mid: true });
    s.text('THERE ARE NONE ON ICE', W / 2, 193, 5, { mid: true });
  },
};
export const residents = NAMES;
