// Star Pike. Out of order for as long as anybody remembers. It takes a quarter anyway.
// Once in a season the picture comes on, for ten seconds, and it is not a game: it is the room the machine stands in, seen from above, with you in it.
// The stick turns the little one, the button makes it wave. On Saturday it waves first.
import type { House, Works } from '../board';
import { clamp, lerp, outline, pad, type Cart, type Pad } from '../game';
import { BAYER, inks, NONE, Screen, spr, type Spr } from '../screen';
const W = 288,
  H = 224;
/** 11 to 14 belong to whoever stands at the machine: skin, hair, coat, trousers */
const INK = [
  '#000000',
  '#171126',
  '#33285c',
  '#4a3b7c',
  '#7260a0',
  '#80563c',
  '#a29cb0',
  '#f6f0de',
  '#46d0ba',
  '#ffb648',
  '#dc4a3e',
  '#e8b796',
  '#7a5230',
  '#2f4a4f',
  '#3c5478',
  '#2f7a58',
];
/** somebody in the room, the way the ceiling sees him */
export interface Body {
  id: string;
  x: number;
  z: number;
  /** which way he looks, as everywhere in the game: 0 is towards +z */
  yaw: number;
  /** how tall, in meters */
  h: number;
  /** the one with the quarter */
  me?: boolean;
  dog?: boolean;
  skin: string;
  hair: string;
  /** the name of the haircut in cast.ts */
  cut: string;
  streak?: string;
  /** in the hair */
  ribbon?: string;
  hat?: [kind: string, c: string, band: string];
  coat: string;
  /** what you see of a shirt or a pattern: 'open' down the middle, 'rings' around, 'yoke' at the shoulders, 'edge' at the collar and along the buttons */
  trim?: [kind: string, c: string];
  legs: string;
  shoes?: string;
  /** down to the knees */
  long?: boolean;
  /** on the back: a color, or a number to be read */
  back?: string;
}
export interface Floor {
  /** x0, z0, x1, z1 */
  box: [number, number, number, number];
  /** `n`: which way the glass looks. `c`: its light */
  cabs: { x: number; z: number; n: [number, number]; c: string; me?: boolean }[];
  /** whatever else stands around */
  things: { x: number; z: number; w: number; d: number; h: number }[];
  /** the middle of the way out */
  door: [number, number];
  who: () => Body[];
}
export const JUNE: Body = {
  id: 'june',
  x: 0,
  z: 0,
  yaw: 0,
  h: 1.5,
  me: true,
  skin: '#e8b796',
  hair: '#7a5230',
  cut: 'bob',
  coat: '#2f4a4f',
  trim: ['yoke', '#e9dfc8'],
  legs: '#3c5478',
  shoes: '#b8412f',
};
/** a room to try it in: four machines on each side, you at the last one on the right */
export const ROOM: Floor = {
  box: [0, 0, 11.6, 13],
  cabs: Array.from({ length: 8 }, (_, i) => ({
    x: i < 4 ? 0.85 : 10.75,
    z: 10.6 - (i % 4) * 2.5,
    n: [i < 4 ? 1 : -1, 0] as [number, number],
    c: ['#58e0c8', '#5a9aff', '#ff9a4a', '#ffd84a', '#8a7aff', '#ff6a5a', '#7aff8a', '#ff7ac8'][i],
    me: i === 7,
  })),
  things: [{ x: 5.8, z: 1.3, w: 3.4, d: 0.6, h: 1.05 }],
  door: [5.8, 13],
  who: () => [{ ...JUNE, x: 9.8, z: 3.1, yaw: Math.PI / 2 }],
};
export const SHOW = 600;
const WAIT = 205,
  /** when it goes back to its own machine */
  BACK = 526,
  WAVE = 62;
type View = 'front' | 'back' | 'left' | 'right';
const DOG = spr(`
.....55....
....5575...
55..7777...
5555577....
.55555.....
.57755.....
.5..5......`),
  FLECK = [
    spr(`
..33.
.33..
.33..
..33.`),
    spr(`
3...3...
.3.3.3.3
..3...3.`),
    spr(`
.3.
333
.3.`),
    spr(`
3333
.33.`),
  ];
export class Above implements Works {
  page: 'dead' | 'wait' | 'show' | 'after' = 'dead';
  t = 0;
  live = false;
  done = false;
  pace = 1;
  music = 0;
  top = 0;
  saw = false;
  coins = 0;
  scr = new Screen(W, H);
  pal = inks(INK);
  /** somebody has waved back */
  waved = false;
  private full = inks(INK);
  private was = false;
  /** the room as it was when the picture came on. People may move, walls do not */
  private f: Floor = ROOM;
  private back = new Uint8Array(W * H);
  private k = 19;
  private up: [number, number] = [1, 0];
  private mid: [number, number] = [0, 0];
  private base = 0;
  /** the little one: which way it looks, and since when it waves */
  private view: View = 'back';
  private wave = -99;
  private hop = -99;
  /** since when we look at it from close by. The hardware can do that: every square becomes four */
  private near = -99;
  private figs = new Map<string, Spr>();
  constructor(
    private house: House,
    private floor: () => Floor,
    /** it has not happened yet */
    private first: boolean,
    /** the little one waves before you do */
    private waves: boolean,
    /** it is happening */
    private on: () => void = () => {},
  ) {}
  coin() {
    this.coins++;
    this.house.fx('eat');
    this.page = 'wait';
    this.t = 0;
    this.done = false;
  }
  begin() {}
  hurry() {}
  think(): Pad {
    return pad();
  }
  tick(p: Pad) {
    const t = ++this.t,
      f = this.house.fx,
      press = (p.a || p.b) && !this.was;
    this.was = p.a || p.b;
    if (this.page === 'dead' || this.page === 'after' || (this.page === 'wait' && t > 70)) if (press) (f('nothing'), this.house.pay?.());
    if (this.page === 'wait') {
      if (t === 74) f('relay');
      if (this.first) {
        if (t === WAIT - 34) f('wake');
        if (t === WAIT) {
          this.enter();
          this.page = 'show';
          this.t = 0;
          this.first = false;
          this.saw = true;
          this.on();
          this.house.ev('show');
        }
      } else if (t > 230) this.done = true;
    } else if (this.page === 'show') {
      if (t === 26) f('you');
      if (t < BACK) {
        if (this.waves && t === 118) ((this.view = 'left'), f('step'));
        if (this.waves && t === 128) ((this.view = 'front'), f('step'));
        if (this.waves && t === 138) this.near = t;
        if (this.waves && t === 150) {
          this.wave = t;
          f('hi');
          this.house.ev('wave', 1);
        }
        if (press && t > 30) {
          this.waved = true;
          if (this.near < 0) this.near = t;
          this.view = 'front';
          this.wave = t;
          f('hi');
          if (this.waves && t > 150) ((this.hop = t), f('hop'));
          this.house.ev('wave', 2);
        } else if (t - this.wave > 14) {
          const v: View | null = p.x < -0.5 ? 'left' : p.x > 0.5 ? 'right' : p.y > 0.5 ? 'front' : p.y < -0.5 ? 'back' : null;
          if (v && v !== this.view) ((this.view = v), f('step'));
        }
      }
      if (this.waves) {
        /* it goes on waving until it is dark */
        if (t === BACK) ((this.wave = t), f('hi'));
      } else {
        /* it has a machine of its own to look after. That one eats quarters as well */
        if (t === BACK) ((this.view = 'back'), (this.wave = this.near = -99), f('step'));
        if (t === BACK + 16) f('small');
        if (t === BACK + 34) ((this.hop = t), f('hop'));
      }
      if (t === SHOW - 14) f('sleep');
      if (t >= SHOW) {
        this.page = 'after';
        this.t = 0;
        this.house.ev('gone');
      }
    } else if (this.page === 'after' && this.saw && t > 110) this.done = true;
  }
  // ---- ten seconds
  draw() {
    const s = this.scr,
      t = this.t;
    s.clip();
    s.ox = s.oy = 0;
    if (this.page !== 'show') {
      this.off(s);
      return s;
    }
    this.room(s, t);
    const open = Math.min(clamp((t - 8) / 20), clamp((SHOW - 4 - t) / 9)),
      k = Math.min(clamp((t - 4) / 50), clamp((SHOW + 6 - t) / 20));
    this.light(0.3 + 0.7 * k);
    if (open < 1) this.squeeze(s, open * open);
    return s;
  }
  /** what twenty minutes too many have burnt into the glass */
  private off(s: Screen) {
    this.light(1);
    s.cls(0);
    s.text('GAME OVER', W / 2, 84, 1, { mid: true, k: 3 });
    s.text('INSERT COIN', W / 2, 150, 1, { mid: true });
    s.text('00', 40, 12, 1);
    /* while a quarter goes down, something in there gets warm */
    const w = this.page === 'wait' && this.t > 60 ? clamp(Math.sin((this.t - 60) / 26) * 0.5 + 0.1) : 0;
    if (w > 0) s.mist(W / 2 - 40, H / 2 - 1, 80, 2, 2, w * 0.7);
    if (this.page === 'after' && this.saw && this.t < 40) s.disc(W / 2, H / 2, 3 * (1 - this.t / 40), this.t < 14 ? 7 : 6);
  }
  private light(k: number) {
    for (let i = 0; i < 16; i++) {
      const c = this.full[i],
        f = (v: number) => Math.min(255, Math.round((v & 255) * k));
      this.pal[i] = ((255 << 24) | (f(c >> 16) << 16) | (f(c >> 8) << 8) | f(c)) >>> 0;
    }
  }
  /** an old tube: first a dot, then a line, then a picture */
  private squeeze(s: Screen, k: number) {
    const src = s.px.slice(),
      h = Math.max(1, Math.round(H * k)),
      y0 = (H - h) >> 1;
    s.px.fill(0);
    if (k <= 0) return s.rect(W / 2 - 60, H / 2, 120, 1, 7);
    for (let y = 0; y < h; y++) {
      const v = Math.floor((y / h) * H) * W;
      s.px.set(src.subarray(v, v + W), (y + y0) * W);
    }
  }
  // ---- the room
  /** which of the sixteen comes nearest */
  /** the nearest of the sixteen. `cloth`: anything but the color of skin, or a light brown coat looks like none at all */
  private ink(c: string, cloth = false) {
    const q = inks([c])[0],
      r = q & 255,
      g = (q >> 8) & 255,
      b = (q >> 16) & 255;
    let n = 0,
      best = 1e9;
    for (let i = 1; i < 16; i++) {
      if (cloth && i === 11) continue;
      const a = this.full[i],
        d = ((a & 255) - r) ** 2 * 0.35 + (((a >> 8) & 255) - g) ** 2 * 0.5 + (((a >> 16) & 255) - b) ** 2 * 0.2;
      if (d < best) ((best = d), (n = i));
    }
    return n;
  }
  /** a tube makes everything a little louder than it is. `least`: how bright the brightest part has to be */
  private loud(c: string, least: number) {
    const q = inks([c])[0],
      l = [q & 255, (q >> 8) & 255, (q >> 16) & 255],
      m = Math.max(...l),
      k = m < least ? least / Math.max(24, m) : 1,
      a = (l[0] + l[1] + l[2]) / 3;
    return (
      '#' +
      l
        .map((v) =>
          clamp(Math.round((a + (v - a) * 1.25) * k), 0, 255)
            .toString(16)
            .padStart(2, '0'),
        )
        .join('')
    );
  }
  private enter() {
    const f = (this.f = this.floor()),
      [x0, z0, x1, z1] = f.box,
      cab = f.cabs.find((c) => c.me) ?? f.cabs[0],
      n = cab?.n ?? [-1, 0],
      me = f.who().find((b) => b.me);
    /* you are seen from behind, and the glass from the front: whatever the machine looks at is at the bottom of the picture */
    this.up = Math.abs(n[0]) > Math.abs(n[1]) ? [-Math.sign(n[0]), 0] : [0, -Math.sign(n[1])];
    this.mid = [(x0 + x1) / 2, (z0 + z1) / 2];
    const A = this.up[0] ? z1 - z0 : x1 - x0,
      B = this.up[0] ? x1 - x0 : z1 - z0;
    this.k = Math.min(262 / A, 184 / (B * 0.7 + 2));
    this.base = 212 - (B / 2) * this.k * 0.7;
    this.full = inks(INK);
    if (me) {
      this.full[11] = inks([me.skin])[0];
      this.full[12] = inks([this.loud(me.hat?.[1] ?? me.hair, me.hat ? 150 : 66)])[0];
      this.full[13] = inks([this.loud(me.coat, 165)])[0];
      this.full[14] = inks([this.loud(me.legs, 110)])[0];
    }
    this.figs.clear();
    this.view = 'back';
    this.near = -99;
    this.wall();
  }
  /** meters to squares. `h`: above the floor */
  private at(x: number, z: number, h = 0): [number, number] {
    const [ux, uz] = this.up,
      dx = x - this.mid[0],
      dz = z - this.mid[1];
    return [W / 2 + (dx * -uz + dz * ux) * this.k, this.base - (dx * ux + dz * uz) * this.k * 0.7 - h * this.k * 0.86];
  }
  /** everything that stands still behind everybody: floor, walls, the light of the machines on the carpet */
  private wall() {
    const s = this.scr,
      f = this.f,
      [x0, z0, x1, z1] = f.box,
      p = this.at(x0, z0),
      q = this.at(x1, z1),
      l = Math.round(Math.min(p[0], q[0])),
      r = Math.round(Math.max(p[0], q[0])),
      t = Math.round(Math.min(p[1], q[1])),
      b = Math.round(Math.max(p[1], q[1])),
      hi = Math.round(2.1 * this.k * 0.86);
    s.clip();
    s.ox = s.oy = 0;
    s.cls(0);
    s.rect(l, t, r - l, b - t, 2);
    /* somebody chose this carpet. Curtis says it was cheaper by the roll */
    for (let j = 0, y = t + 6; y < b - 4; j++, y += 13)
      for (let i = 0, x = l + 6 + (j & 1) * 11; x < r - 8; i++, x += 22)
        s.put(FLECK[(i * 3 + j * 5) % 4], x + ((i * 7 + j * 3) % 5), y + ((i * 5 + j) % 4));
    for (const c of f.cabs) {
      const [x, y] = this.at(c.x + c.n[0] * 1.25, c.z + c.n[1] * 1.25),
        R = this.k * (c.me ? 1.7 : 1.25);
      for (let v = Math.max(t, Math.floor(y - R * 0.7)); v < Math.min(b, y + R * 0.7); v++)
        for (let u = Math.max(l, Math.floor(x - R)); u < Math.min(r, x + R); u++) {
          const e = 1 - ((u - x) / R) ** 2 - ((v - y) / (R * 0.7)) ** 2,
            i = v * W + u;
          if (e * 1.1 > (BAYER[(v & 3) * 4 + (u & 3)] + 0.5) / 16 && s.px[i] < 4) s.px[i]++;
        }
    }
    /* the wall behind it, with panels, and a strip of plaster above them */
    s.rect(l, t - hi, r - l, hi, 1);
    s.rect(l, t - Math.round(hi * 0.52), r - l, Math.round(hi * 0.52), 4);
    for (let x = l + 7; x < r; x += 8) s.rect(x, t - Math.round(hi * 0.52), 1, Math.round(hi * 0.52), 3);
    s.rect(l, t - Math.round(hi * 0.52) - 1, r - l, 1, 5);
    s.rect(l, t - 1, r - l, 1, 1);
    /* walls you look down on, and the way out, which is open */
    s.rect(l - 4, t - hi, 4, b - t + hi, 6);
    s.rect(r, t - hi, 4, b - t + hi, 6);
    s.rect(l - 4, t - hi - 3, r - l + 8, 3, 6);
    s.rect(l - 4, b, r - l + 8, 3, 6);
    const [dx, dy] = this.at(f.door[0], f.door[1]),
      w = this.k * 1.25;
    if (Math.abs(dx - l) < 14 || Math.abs(dx - r) < 14) {
      const right = Math.abs(dx - r) < 14,
        X = right ? r : l - 4;
      s.rect(X, dy - w * 0.7, 4, w * 1.4, 3);
      for (let i = 0; i < 26; i++) s.mist(right ? r - i : l + i, dy - w * 0.7 + i * 0.2, 1, w * 1.4 - i * 0.4, 4, 0.8 - i * 0.03);
      s.rect(right ? r + 4 : 0, dy - w * 0.7, right ? W - r : l - 4, w * 1.4, 3);
    } else if (Math.abs(dy - b) < 14) {
      s.rect(dx - w, b, w * 2, 3, 3);
      for (let i = 0; i < 20; i++) s.mist(dx - w + i * 0.3, b - i, w * 2 - i * 0.6, 1, 4, 0.8 - i * 0.04);
      s.rect(dx - w, b + 3, w * 2, H - b, 3);
    } else if (Math.abs(dy - t) < 14) s.rect(dx - w, t - Math.round(hi * 0.86), w * 2, Math.round(hi * 0.86), 6);
    this.back.set(s.px);
  }
  private room(s: Screen, t: number) {
    const f = this.f,
      todo: [y: number, f: () => void][] = [];
    s.px.set(this.back);
    for (const c of f.things) {
      const w = this.up[0] ? c.d : c.w,
        d = this.up[0] ? c.w : c.d;
      todo.push([this.at(c.x, c.z)[1], () => this.box(s, c.x, c.z, w, d, c.h)]);
    }
    f.cabs.forEach((c, i) => todo.push([this.at(c.x, c.z)[1], () => this.cab(s, c, i, t)]));
    const all = f.who(),
      me = all.find((b) => b.me);
    for (const b of all) {
      const [x, y] = this.at(b.x, b.z);
      todo.push([y, () => this.body(s, b, x, y, t, me)]);
    }
    todo.sort((a, b) => a[0] - b[0]).forEach((q) => q[1]());
    /* in case you do not know yourself from above */
    if (me && t > 24 && t < 172 && t % 24 < 17 && this.near < 0) {
      const [x, y] = this.at(me.x, me.z),
        v = y - me.h * this.k * 0.86 - 19 - (t % 24 < 8 ? 1 : 0),
        side = x > W - 40 ? -1 : 1;
      s.text('YOU', x + (side < 0 ? -9 : 1), v - 10, 9, { mid: true, sh: 0 });
      s.poly([x - 5, v, x + 5, v, x, v + 6], 0);
      s.poly([x - 4, v - 1, x + 4, v - 1, x, v + 4], 9);
    }
    if (this.near > 0 && me) {
      const [x, y] = this.at(me.x, me.z),
        u = clamp(Math.round(x - W / 4), 0, W / 2),
        v = clamp(Math.round(y - 66), 0, H - 106),
        from = s.px.slice();
      for (let j = 13; j < H; j++) {
        const q = (v + ((j - 13) >> 1)) * W + u;
        for (let i = 0; i < W; i++) s.px[j * W + i] = from[q + (i >> 1)];
      }
    }
    s.rect(0, 0, W, 13, 0);
    s.text('LIVES 1', 6, 3, 7);
    s.text('QUARTER MOON', W / 2, 3, 9, { mid: true });
    const left = Math.max(0, 10 - Math.floor(t / 60));
    s.text('TIME ' + String(left).padStart(2, ' '), W - 6, 3, left < 4 && t % 20 < 10 ? 10 : 7, { end: true });
    if (t > (this.waves ? 250 : 150) && !this.waved && t < BACK - 40 && t % 40 < 29) s.strip('BUTTON: WAVE', W / 2, 209, 7, 0);
  }
  /** a counter, a booth, a table: a block with a top */
  private box(s: Screen, x: number, z: number, w: number, d: number, h: number) {
    const [cx, cy] = this.at(x, z),
      a = Math.round((w * this.k) / 2),
      e = (d * this.k * 0.7) / 2,
      y = Math.round(cy + e),
      top = Math.round(h * this.k * 0.86),
      dd = Math.max(2, Math.round(e * 2)),
      tall = h > 1.5;
    s.rect(cx - a - 1, y - top - dd - 1, a * 2 + 2, top + dd + 2, 0);
    s.rect(cx - a, y - top - dd, a * 2, dd, tall ? 3 : 6);
    s.rect(cx - a, y - top, a * 2, top, tall ? 4 : 5);
    s.rect(cx - a, y - top, a * 2, 1, tall ? 6 : 7);
    if (tall && a > 5) (s.rect(cx - a + 2, y - top + 4, a * 2 - 4, Math.round(top * 0.36), 9), s.rect(cx - a + 2, y - top + 4, a * 2 - 4, 1, 7));
    s.rect(cx - a, y - 1, a * 2, 1, 1);
  }
  private cab(s: Screen, c: Floor['cabs'][0], i: number, t: number) {
    const [cx, cy] = this.at(c.x, c.z),
      k = this.k,
      toUs = -(c.n[0] * this.up[0] + c.n[1] * this.up[1]),
      side = c.n[0] * -this.up[1] + c.n[1] * this.up[0],
      col = this.ink(c.c),
      w = Math.round((Math.abs(side) > 0.5 ? 0.86 : 0.78) * k),
      d = Math.round((Math.abs(side) > 0.5 ? 0.78 : 0.86) * k * 0.7),
      /* the near ones are cut off half way up, or nobody could see who stands at them */
      h = Math.round((toUs < -0.5 ? 1 : 1.96) * k * 0.86),
      x = Math.round(cx - w / 2),
      y = Math.round(cy + d / 2);
    s.rect(x - 1, y - h - d - 1, w + 2, h + d + 2, 0);
    s.rect(x, y - h - d, w, d, 1);
    s.rect(x, y - h - d, w, 1, 3);
    s.rect(x, y - h, w, h, 1);
    if (toUs > 0.5) {
      /* its face: sign, glass, stick, and the slot */
      s.rect(x, y - h, w, 5, c.me ? 5 : col);
      if (!c.me) s.rect(x + 1, y - h + 1, w - 2, 1, 7);
      s.rect(x, y - h, 1, h, c.me ? 5 : col);
      s.rect(x + w - 1, y - h, 1, h, c.me ? 5 : col);
      this.glass(s, x + 2, y - h + 7, w - 4, 9, col, i, t, !!c.me);
      s.rect(x, y - h + 18, w, 3, 6);
      s.dot(x + 4, y - h + 18, 10);
      s.dot(x + w - 5, y - h + 19, 9);
      s.rect(x + w / 2 - 2, y - 9, 4, 5, 3);
      s.dot(x + w / 2 - 1, y - 8, 9);
    } else if (toUs < -0.5) {
      /* from behind it is a box with a lamp in it */
      s.rect(x + 1, y - h - d + 1, w - 2, d - 2, 3);
      s.rect(x + 4, y - h - d + 2, w - 8, d - 4, t % 14 < 9 ? 7 : col);
      s.rect(x + 2, y - h + 3, w - 4, h - 6, 2);
      for (let v = 0; v < 2; v++) s.rect(x + 4, y - h + 5 + v * 3, w - 8, 1, 0);
    } else {
      const f = side > 0 ? x + w - 2 : x;
      s.rect(x + 2, y - h + 3, w - 4, h - 6, 2);
      s.rect(f, y - h + 1, 2, 4, col);
      s.rect(f, y - h + 8, 2, 9, t % 14 < 9 ? 7 : col);
      s.rect(side > 0 ? f + 1 : f - 1, y - h + 18, 2, 3, 6);
    }
  }
  /** six machines play with themselves. On the one that you stand at is this very picture */
  private glass(s: Screen, x: number, y: number, w: number, h: number, c: number, i: number, t: number, me: boolean) {
    if (me) {
      const dark = t > BACK + 34 && !this.waves;
      s.rect(x, y, w, h, dark ? 0 : 2);
      if (dark) return;
      for (let q = 0; q < 4; q++) {
        s.dot(x + 1 + q * 3, y + 1, 4);
        s.dot(x + 1 + q * 3, y + h - 2, 4);
      }
      const hi = t - this.wave < WAVE && t & 8 ? 1 : 0;
      s.dot(x + 3, y + 3 - hi, 12);
      s.dot(x + 3, y + 4 - hi, 13);
      return;
    }
    s.rect(x, y, w, h, 0);
    const v = t + i * 37;
    s.rect(x + ((v >> 3) % w), y + 2 + (i & 3), 2, 1, c);
    s.rect(x + (((v >> 2) * 3) % w), y + 5, 1, 2, 7);
    s.rect(x + 1 + ((v >> 4) & 3), y + h - 2, 3, 1, c);
    if ((v >> 4) & 1) s.dot(x + w - 3, y + 1, 9);
  }
  private body(s: Screen, b: Body, x: number, y: number, t: number, me?: Body) {
    const [ux, uz] = this.up,
      fx = Math.sin(b.yaw),
      fz = Math.cos(b.yaw),
      up = fx * ux + fz * uz,
      rt = fx * -uz + fz * ux,
      real: View = up > 0.6 ? 'back' : up < -0.6 ? 'front' : rt > 0 ? 'right' : 'left';
    if (b.dog) {
      s.disc(x, y - 1, 6, 1, 2);
      const o = this.fig('dog', () => outline(DOG, 0));
      s.put(o, x - 6, y - 8, { flip: rt < 0 });
      s.put(DOG, x - 5, y - 7, { flip: rt < 0 });
      if (t % 12 < 6) s.dot(x + (rt < 0 ? 5 : -5), y - 6, 5);
      return;
    }
    /* friends wave along, a little later */
    const kid = !b.me && me && b.h < 1.6 && Math.hypot(b.x - me.x, b.z - me.z) < 3 ? 22 : b.me ? 0 : 1e5,
      since = t - this.wave - kid,
      hi = since > 0 && since < WAVE ? 1 + ((since >> 3) & 1) : 0,
      jump = b.me ? clamp(Math.sin(clamp((t - this.hop) / 16) * Math.PI)) * 5 + clamp(Math.sin(clamp((t - this.hop - 17) / 14) * Math.PI)) * 3 : 0,
      view = b.me ? this.view : hi ? 'front' : real,
      both = b.me && t - this.hop < 34 && t > BACK && !this.waves,
      pic = this.fig(b.id + view + hi + (both ? 'b' : ''), () => this.make(b, view, hi, !!both)),
      edge = this.fig('.' + b.id + view + hi + (both ? 'b' : ''), () => outline(pic, 0));
    s.disc(x, y, 7, 1, 2.6);
    s.put(edge, Math.round(x) - (edge.w >> 1), Math.round(y - jump) - edge.h + 2);
    s.put(pic, Math.round(x) - (edge.w >> 1) + 1, Math.round(y - jump) - edge.h + 3);
  }
  private fig(k: string, f: () => Spr) {
    let v = this.figs.get(k);
    if (!v) this.figs.set(k, (v = f()));
    return v;
  }
  /** a person, twenty-odd squares high: what you know somebody by is hair, hat, coat, and how tall */
  private make(b: Body, view: View, hi: number, both: boolean): Spr {
    const w = 25,
      h = 48,
      s = new Screen(w, h),
      x = 12,
      feet = h,
      tall = Math.round(b.h * this.k * 0.86 * 1.08),
      col = (c: string, own: number, cloth = false) => (b.me ? own : this.ink(c, cloth)),
      S = col(b.skin, 11),
      A = b.me && b.hat ? this.ink(b.hair) : col(b.hair, 12),
      C = b.me ? 13 : this.ink(this.loud(b.coat, 165), true),
      L = col(b.legs, 14, true),
      R = b.trim ? this.ink(b.trim[1], true) : C,
      Z = b.shoes ? this.ink(b.shoes) : 1,
      leg = Math.round(tall * (b.long ? 0.24 : 0.3)),
      head = 9,
      top = feet - tall,
      ty = top + head,
      th = tall - head - leg,
      sideways = view === 'left' || view === 'right',
      f = view === 'left' ? -1 : 1,
      front = view === 'front';
    s.cls(NONE);
    /* legs */
    if (sideways) {
      s.rect(x - 2, feet - leg, 4, leg, L);
      s.rect(x - 2 + (f > 0 ? 0 : -1), feet - 2, 5, 2, Z);
    } else
      for (const e of [-4, 1]) {
        s.rect(x + e, feet - leg, 3, leg, L);
        s.rect(x + e, feet - 2, 3, 2, Z);
      }
    /* body */
    const bw = sideways ? 7 : 9,
      bx = x - (sideways ? 3 : 5) + (sideways ? 0 : 0);
    s.rect(bx, ty, bw, th, C);
    if (b.long) s.rect(bx - (sideways ? 0 : 1), ty + th - 2, bw + (sideways ? 0 : 2), 3, C);
    if (b.trim) {
      if (b.trim[0] === 'yoke') (s.rect(bx, ty + 1, bw, 1, R), s.rect(bx, ty + 3, bw, 1, 10));
      if (b.trim[0] === 'rings') (s.rect(bx, ty, bw, 1, R), view === 'back' && b.back ? 0 : s.rect(bx, ty + 3, bw, 2, R));
      if (b.trim[0] === 'open' && front) s.rect(x - 2, ty, 3, th, R);
      if (b.trim[0] === 'edge') (s.rect(bx, ty, bw, 1, R), front && s.rect(x - 1, ty, 1, th, R));
    }
    if (view === 'back' && b.back) {
      if (/^\d+$/.test(b.back)) s.tiny(b.back, x - 4, ty + 2, this.ink(b.trim?.[1] ?? '#000000'));
      else {
        s.rect(x - 4, ty + 1, 7, th - 3, this.ink(b.back));
        s.rect(x - 4, ty + 4, 7, 1, 1);
      }
    }
    /* arms: down, or up in the air and well away from the head */
    const arm = (e: number, up: number) => {
      const ax = x + (e < 0 ? -7 : 4),
        put = (from: number, v: number, n: number, m: number, c: number) => s.rect(e < 0 ? x - 1 - from - n : x + from - 1, v, n, m, c);
      if (up) {
        put(5, ty, 3, 2, C);
        put(7, ty - 3, 2, 4, C);
        if (up === 2) (put(9, ty - 5, 2, 3, C), put(10, ty - 7, 2, 3, S));
        else (put(7, ty - 5, 2, 3, C), put(7, ty - 8, 2, 3, S));
      } else {
        s.rect(ax, ty + 1, 2, th - 2, C);
        s.rect(ax, ty + th - 1, 2, 2, S);
      }
    };
    if (sideways) (s.rect(x - 1, ty + 2, 2, th - 3, this.shade(C)), s.rect(x - 1, ty + th - 1, 2, 2, S));
    else (arm(-1, both ? 1 : 0), arm(1, both ? 1 : hi));
    /* head */
    const hx = x - 5;
    s.rect(hx + 1, top, 7, head, S);
    s.rect(hx, top + 1, 9, head - 2, S);
    if (front) {
      s.rect(x - 3, top + 4, 1, 2, 0);
      s.rect(x + 1, top + 4, 1, 2, 0);
      if (hi) s.rect(x - 2, top + 7, 3, 1, 10);
    } else if (sideways) s.rect(x - 1 + f * 3, top + 4, 1, 2, 0);
    /* hair */
    const back = view === 'back',
      cut = b.cut,
      longish = /bob|big|wave|mop/.test(cut),
      fall = cut === 'big' ? 10 : /bob|wave/.test(cut) ? 7 : 5;
    if (cut === 'afro') {
      s.disc(x - 0.5, top + 1.5, 7.4, A, 5.6);
      s.rect(x - 8, top + 1, 2, 5, A);
      s.rect(x + 5, top + 1, 2, 5, A);
      if (back) s.rect(hx - 1, top, 11, 7, A);
    } else if (cut !== 'bald') {
      s.rect(hx + 1, top - 1, 7, 3, A);
      s.rect(hx, top, 9, 3, A);
      if (back) s.rect(hx, top, 9, longish ? fall : 6, A);
      else if (sideways) {
        const q = f > 0 ? hx : hx + 5;
        s.rect(q, top, 4, longish ? fall : 5, A);
      } else {
        s.rect(hx - (longish ? 1 : 0), top + 1, 2, longish ? fall : 3, A);
        s.rect(hx + 7 + (longish ? 1 : 0) - (longish ? 0 : 0), top + 1, 2, longish ? fall : 3, A);
      }
      if (cut === 'big') (s.rect(hx - 1, top + 1, 11, 2, A), b.streak && s.rect(back ? hx + 6 : hx + 1, top, 2, back ? fall : 4, this.ink(b.streak)));
      if (cut === 'bun') s.disc(x - 0.5, top - 2, 2.6, A);
      if (cut === 'pony' && !front) s.rect(back ? x - 1 : x - 1 - f * 5, top + 3, 2, 8, A);
      /* looped up, and tied beside the ear */
      if (cut === 'braids')
        for (const e of sideways ? [-1] : [-7, 4]) {
          s.rect(x + e, top + 4, 3, 5, A);
          if (b.ribbon) s.rect(x + e, top + 4, 3, 1, this.ink(b.ribbon));
        }
    }
    if (b.hat) {
      const c = b.me ? 12 : this.ink(b.hat[1]),
        band = this.ink(b.hat[2]);
      s.rect(hx + 1, top - 3, 7, 1, c);
      s.rect(hx, top - 2, 9, 4, c);
      if (b.hat[0] === 'beanie') s.rect(hx, top + 1, 9, 1, band);
      else if (front) s.rect(hx - 1, top + 2, 11, 1, this.shade(c));
      else if (sideways) s.rect(f > 0 ? hx + 7 : hx - 2, top + 2, 4, 1, this.shade(c));
    }
    /* cut away what is empty */
    let y0 = 0;
    while (y0 < h - 1 && s.px.subarray(y0 * w, (y0 + 1) * w).every((v) => v === NONE)) y0++;
    return { w, h: h - y0, d: s.px.slice(y0 * w) };
  }
  /** the same color, in the shade */
  private shade = (c: number) => ({ 7: 6, 6: 4, 9: 5, 8: 15, 10: 5, 13: 1, 15: 1, 12: 1, 14: 1 })[c] ?? 1;
}
export const STARPIKE: Cart = {
  id: 'starpike',
  name: 'Star Pike',
  W,
  H,
  ink: INK,
  ui: [0, 7, 9, 5],
  sky: [1, 1, 2, 3],
  best: '',
  dead: true,
  make: () => {
    throw new Error('there is no game in there');
  },
  title: () => {},
  how: () => {},
  card: ['OUT OF ORDER.', 'Since when, nobody knows.', 'It takes the quarter. It does not give it back.', 'Please stop asking.', 'C. Beaudry'],
  stick: 'nothing',
  button: 'nothing',
  page: [],
};
