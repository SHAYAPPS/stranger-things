// Star Pike. Out of order for as long as anybody remembers. It takes a quarter anyway.
// Once in a season the picture comes on, for ten seconds, and it is not a game: it is what the quarter sees. You lie on the ground in the old town and look up through the lake.
// Some of the stars are a fish. And somebody down there puts out a hand. Whose hand depends on who is down there this week.
import type { House, Works } from '../board';
import { clamp, dice, lerp, pad, type Cart, type Pad } from '../game';
import { BAYER, inks, Screen } from '../screen';
const W = 288,
  H = 224;
const INK = [
  '#000000',
  '#030713',
  '#081229',
  '#0e1f44',
  '#17335f',
  '#255087',
  '#4a78ae',
  '#94bbdc',
  '#f2f8fc',
  '#f7e7b2',
  '#d9d3c2',
  '#1f6a4e',
  '#d9a032',
  '#d9a78a',
  '#7d4c4a',
  '#c23a30',
];
/** who is down there: Toby from Monday night until Saturday, Wren before and after that, and in the end nobody */
export type Below = 'wren' | 'toby' | 'nobody';
export const SHOW = 600;
const WAIT = 205;
/** a line as thick as a finger, round at both ends */
const bar = (s: Screen, x0: number, y0: number, x1: number, y1: number, c: number, w: number) => {
  const l = Math.hypot(x1 - x0, y1 - y0) || 1,
    nx = ((y1 - y0) / l) * w * 0.5,
    ny = ((x0 - x1) / l) * w * 0.5;
  s.poly([x0 + nx, y0 + ny, x1 + nx, y1 + ny, x1 - nx, y1 - ny, x0 - nx, y0 - ny], c);
  s.disc(x0, y0, w / 2, c, w / 2);
  s.disc(x1, y1, w / 2, c, w / 2);
};
interface Star {
  x: number;
  y: number;
  m: number;
  p: number;
}
export class Deep implements Works {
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
  private full = inks(INK);
  private eaten = 0;
  private sky: Star[] = [];
  private spots: { u: number; v: number; m: number }[] = [];
  private was = false;
  constructor(
    private house: House,
    private below: Below,
    /** it has not happened yet */
    private first: boolean,
    /** it is happening */
    private on: () => void = () => {},
  ) {
    const d = dice(1951);
    for (let i = 0; i < 250; i++) this.sky.push({ x: d.r(-10, W + 10), y: d.r(-8, 200), m: d() ** 3, p: d.r(0, 6.3) });
    /* a pale band, from one side to the other */
    for (let i = 0; i < 210; i++) {
      const x = d.r(-10, W + 10);
      this.sky.push({ x, y: 128 - x * 0.36 + (d() + d() + d() - 1.5) * 40, m: d() * 0.22, p: d.r(0, 6.3) });
    }
    for (let i = 0; i < 74; i++) this.spots.push({ u: 0.1 + 0.8 * ((i * 0.618) % 1), v: d.r(-0.8, 0.8), m: d() });
  }
  coin() {
    this.coins++;
    this.eaten++;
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
          this.page = 'show';
          this.t = 0;
          this.first = false;
          this.saw = true;
          this.on();
          this.house.ev('show');
        }
      } else if (t > 230) this.done = true;
    } else if (this.page === 'show') {
      if (t === 74) f('plop');
      if (t === 176) f('by');
      if (t === 436) f(this.below === 'nobody' ? 'settle' : 'tink');
      if (t === SHOW - 14) f('sleep');
      if (t >= SHOW) {
        this.page = 'after';
        this.t = 0;
        this.house.ev('gone');
      }
    } else if (this.page === 'after' && this.saw && !this.done) {
      /* what falls into a lake belongs to whoever is down there. Wren gives it back. Toby would like to keep it. At the end it stays where it is */
      if (t === 84 && this.below === 'wren') (f('clunk'), this.house.ev('back'));
      if (t > 150) this.done = true;
    }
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
    this.water(s, t);
    const open = Math.min(clamp((t - 8) / 22), clamp((SHOW - 6 - t) / 9)),
      k = Math.min(clamp((t - 4) / 60), clamp((SHOW + 4 - t) / 20));
    this.light(0.25 + 0.75 * k);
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
    if (this.page === 'after' && this.saw && this.t < 40) s.disc(W / 2, H / 2, 3 * (1 - this.t / 40), this.t < 14 ? 7 : 5);
  }
  private light(k: number) {
    for (let i = 0; i < 16; i++) {
      const c = this.full[i],
        f = (v: number) => Math.min(255, Math.round((v & 255) * k));
      this.pal[i] = (255 << 24) | (f(c >> 16) << 16) | (f(c >> 8) << 8) | f(c);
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
  /** where the quarter is, and how big: it comes down swinging, the way they do */
  private quarter(t: number) {
    const k = clamp((t - 74) / 362),
      push = clamp((t - 236) / 30) * clamp((330 - t) / 60);
    return {
      x: 150 + Math.sin(k * 15) * lerp(3, 13, k) + push * 16,
      y: lerp(30, this.below === 'nobody' ? 196 : 148, k * k * 0.35 + k * 0.65) - push * 6,
      r: lerp(1.2, 9, k ** 1.6),
      a: t * 0.085 + Math.sin(t * 0.03) * 1.4,
    };
  }
  private coinAt(s: Screen, x: number, y: number, r: number, a: number) {
    const c = Math.cos(a),
      w = Math.max(0.6, Math.abs(c) * r),
      hot = Math.abs(c) > 0.72;
    s.disc(x, y, w + 0.6, 1, r + 0.6);
    s.disc(x, y, w, hot ? 8 : 7, r);
    if (r > 4 && w > 3) {
      s.disc(x, y, w - 1.4, hot ? 7 : 6, r - 1.4);
      /* a face, or nearly */
      s.disc(x + w * 0.05, y - r * 0.16, w * 0.38, hot ? 8 : 7, r * 0.42);
      s.rect(x - w * 0.12, y + r * 0.1, w * 0.4, r * 0.5, hot ? 8 : 7);
    }
    if (hot && r > 2.5) {
      s.line(x - r * 1.7, y - r * 0.5, x - r * 1.2, y - r * 0.4, 8);
      s.dot(x + r * 1.5, y - r * 0.9, 8);
    }
  }
  private water(s: Screen, t: number) {
    const px = s.px,
      q = this.quarter(t),
      ring = (t - 74) * 1.15,
      rk = t > 74 ? clamp(1 - (t - 74) / 210) : 0,
      /* how far the water moves what is behind it */
      dx = (x: number, y: number) => 2.4 * Math.sin(y * 0.085 + t * 0.034) + 1.6 * Math.sin(x * 0.045 - t * 0.021 + y * 0.03),
      dy = (x: number, y: number) => 1.7 * Math.sin(x * 0.07 + t * 0.029) + 1.1 * Math.sin(y * 0.06 + x * 0.02 - t * 0.017);
    for (let y = 0; y < H; y += 2)
      for (let x = 0; x < W; x += 4) {
        let v =
          1.75 +
          (1 - y / H) * 2.1 +
          0.42 * Math.sin(x * 0.031 + 2.1 * Math.sin(y * 0.047 + t * 0.013) + t * 0.018) +
          0.3 * Math.sin(y * 0.11 - x * 0.05 + t * 0.026) -
          Math.abs(x - 150) * 0.0045;
        if (rk > 0) {
          const d = Math.hypot(x - 150, (y - 26) * 2.4);
          for (const w of [0, 26, 48]) {
            const e = Math.abs(d - ring * 1.6 + w * 1.4);
            if (e < 9 && ring * 1.6 > w * 1.4) v += (1 - e / 9) * rk * 2.2;
          }
        }
        for (let j = 0; j < 2; j++)
          for (let i = 0; i < 4; i++) px[(y + j) * W + x + i] = clamp(Math.floor(v + BAYER[((y + j) & 3) * 4 + i] / 16 - 0.03), 1, 5);
      }
    /* the fish: a hole in the sky that has stars of its own */
    const f = this.pike(t);
    for (const a of this.sky) {
      const x = a.x + dx(a.x, a.y),
        y = a.y + dy(a.x, a.y);
      if (f && f.in(x, y)) continue;
      const tw = Math.sin(t * 0.09 + a.p) * 0.25 + a.m;
      if (tw < -0.08) continue;
      const c = a.m > 0.62 ? 8 : a.m > 0.2 ? 7 : 6;
      s.dot(x, y, c);
      if (a.m > 0.45) {
        s.dot(x + 1, y, c);
        if (Math.sin(t * 0.05 + a.p) > 0) s.dot(x - 1, y, 6);
      }
      if (a.m > 0.85) (s.dot(x, y + 1, 7), s.dot(x, y - 1, 7), s.dot(x + 2, y, 6));
    }
    if (f) f.draw(s);
    if (t > 74 && t < (this.below === 'nobody' ? 999 : 438)) {
      if (this.below === 'nobody' && t > 436) this.coinFlat(s, q.x, 197, t);
      else {
        this.coinAt(s, q.x, q.y, q.r, q.a);
        /* it brought a little air along */
        for (let i = 0; i < 7; i++) {
          const b = t - 80 - i * 22;
          if (b < 0 || b > 90) continue;
          const at = this.quarter(80 + i * 22);
          s.dot(at.x + Math.sin(b * 0.2 + i) * 2, at.y - b * 0.55, b > 60 ? 6 : 7);
        }
      }
    }
    this.roofs(s);
    if (this.below !== 'nobody') this.hands(s, t);
  }
  private coinFlat(s: Screen, x: number, y: number, t: number) {
    const k = clamp((t - 436) / 46),
      w = Math.abs(Math.sin(k * 11)) * (1 - k);
    s.disc(x, y, 9, 4, 2 + 7 * w);
    s.disc(x, y - 1, 8.4, t % 90 < 9 ? 8 : 7, 1.6 + 7 * w);
    s.disc(x, y - 1, 6, 6, 1 + 5 * w);
  }
  /** you lie in the street between two houses. Nothing is lit, so nothing has moths */
  private roofs(s: Screen) {
    s.poly([-4, H, -4, 126, 34, 92, 78, 140, 70, 146, 70, H], 0);
    s.rect(46, 84, 13, 40, 0);
    s.rect(44, 82, 17, 4, 0);
    s.poly([W + 4, H, W + 4, 150, 262, 150, 262, 136, 250, 136, 246, 104, 240, 84, 236, 104, 232, 136, 222, 136, 222, H], 0);
    /* a bell in the tower, that nobody rings at the moment */
    s.rect(236, 116, 9, 11, 2);
    s.poly([238, 119, 243, 119, 245, 126, 236, 126], 0);
    s.line(240, 84, 240, 78, 0);
    s.line(238, 80, 243, 80, 0);
    /* wires from one side of the street to the other */
    for (const [a, b] of [
      [118, 128],
      [124, 135],
    ])
      for (let x = 60; x < 236; x++) {
        const k = (x - 60) / 176;
        s.dot(x, lerp(a, b, k) + 34 * k * (1 - k), 0);
      }
    s.rect(0, H - 14, W, 14, 0);
    s.poly([70, H, 78, H - 26, 220, H - 26, 228, H], this.below === 'nobody' ? 1 : 0);
    if (this.below === 'nobody') {
      /* the steps of a porch, with nobody on them */
      s.rect(80, H - 26, 139, 1, 4);
      s.rect(76, H - 13, 147, 1, 3);
    }
  }
  private pike(t: number) {
    const k = (t - 118) / 300;
    if (k < 0 || k > 1) return null;
    /* slow in the middle, where it has a look at you */
    const e = k + 0.085 * Math.sin(k * Math.PI * 2),
      L = 214,
      x0 = lerp(W + 14, -L - 30, e),
      mid = (u: number) => 78 - 10 * Math.sin(e * 3) + Math.sin(u * 4.2 - t * 0.055) * 7 * u * u,
      thick = (u: number) => {
        /* a long flat bill, like a duck that has thought it over */
        if (u < 0.115) return lerp(2.4, 6.6, (u / 0.115) ** 0.7);
        if (u < 0.3) return lerp(6.6, 18, Math.sin((((u - 0.115) / 0.185) * Math.PI) / 2));
        if (u < 0.7) return 18;
        return lerp(18, 4.5, clamp((u - 0.7) / 0.22) ** 0.8);
      },
      tail = (u: number) => (u > 0.92 ? lerp(4, 21, (u - 0.92) / 0.08) : 0),
      at = (x: number) => (x - x0) / L;
    return {
      in: (x: number, y: number) => {
        const u = at(x);
        return u > 0 && u < 1 && Math.abs(y - mid(u)) < Math.max(thick(u), tail(u)) + 1;
      },
      draw: (s: Screen) => {
        for (let i = 0; i < L; i++) {
          const u = i / L,
            x = x0 + i,
            m = mid(u),
            h = u > 0.93 ? tail(u) * (0.7 + 0.3 * Math.abs(Math.sin(u * 60))) : thick(u);
          if (x < -2 || x > W + 2) continue;
          s.rect(x, m - h, 1, h * 2, 1);
          /* the edge that the sky is behind */
          s.dot(x, m - h, 4);
          if (((x | 0) & 1) === 0) s.dot(x, m - h + 1, 3);
          if (((x | 0) & 3) === 0) s.dot(x, m + h - 1, 2);
        }
        /* fins, far back, as they have them */
        const fin = (u: number, d: number) => {
          const m = mid(u),
            x = x0 + u * L;
          s.poly([x, m + d * 15, x + 17, m + d * 30, x + 27, m + d * 28, x + 25, m + d * 10], 1);
          s.line(x, m + d * 15, x + 17, m + d * 30, 3);
        };
        fin(0.76, -1);
        fin(0.77, 1);
        for (const q of this.spots) {
          const u = 0.2 + q.u * 0.7,
            x = x0 + u * L,
            y = mid(u) + q.v * (thick(u) - 4),
            c = q.m > 0.75 ? 8 : q.m > 0.35 ? 7 : 6;
          s.dot(x, y, c);
          s.dot(x + 1, y, c);
          if (q.m > 0.6) s.dot(x + 2, y, 6);
          if (q.m > 0.9) (s.dot(x, y - 1, 7), s.dot(x + 1, y + 1, 7));
        }
        /* a long mouth and an eye. It looks */
        const x = x0 + L * 0.15,
          y = mid(0.15) - 5;
        s.line(x0 + 2, mid(0.02) + 1, x0 + L * 0.13, mid(0.13) + 4, 3);
        const look = clamp((t - 226) / 16) * clamp((318 - t) / 16);
        s.disc(x, y, 3.4, look > 0.3 ? 12 : 5, 3.4);
        s.disc(x + lerp(-0.6, 0.6, look), y + look * 1.2, 1.6, 0, 2.2);
        if (look > 0.3) s.dot(x - 1, y - 2, 9);
      },
    };
  }
  /** it is your own hand, as far as you can tell: it comes from below */
  private hands(s: Screen, t: number) {
    if (t < 372) return;
    const up = clamp((t - 372) / 50),
      shut = clamp((t - 432) / 12),
      down = clamp((t - 452) / 40),
      open = clamp((t - 486) / 18) * clamp((SHOW - 22 - t) / 10),
      e = up * up * (3 - 2 * up),
      d = down * down * (3 - 2 * down),
      x = lerp(lerp(196, 164, e), 150, d) + Math.sin(t * 0.05) * 1.2,
      y = lerp(lerp(H + 70, 162, e), 150, d) + Math.sin(t * 0.04) * 1.2,
      k = lerp(1, 1.5, d),
      /* first you see its back, then it turns over */
      turn = Math.cos(Math.PI * clamp((t - 458) / 34)),
      kx = Math.sign(turn || 1) * Math.max(0.24, Math.abs(turn));
    /* the arm */
    const a = [lerp(26, 12, d) * k, 96 * k],
      wr = 7.4 * k;
    const arm = (u: number, w: number): [number, number, number, number] => {
      const cx = x + a[0] * u,
        cy = y + 10 * k + a[1] * u;
      return [cx - w, cy - w * 0.12, cx + w, cy + w * 0.12];
    };
    const band = (u0: number, u1: number, c: number) => {
      const w = (u: number) => lerp(wr + 1.5 * k, 27 * k, u ** 0.8),
        [ax, ay, bx, by] = arm(u0, w(u0)),
        [cx, cy, dx, dy] = arm(u1, w(u1));
      s.poly([ax, ay, bx, by, dx, dy, cx, cy], c);
    };
    if (this.below === 'toby') {
      /* cream, with a green, a gold and a green ring, and far too long */
      band(0.05, 1.3, 10);
      band(0.24, 0.36, 11);
      band(0.4, 0.45, 12);
      band(0.49, 0.61, 11);
      band(0.04, 0.09, 11);
      this.hand(s, x, y, k, kx, shut * (1 - open));
    } else {
      band(0.14, 1.3, 4);
      band(0.14, 0.18, 6);
      band(0.02, 0.15, 15);
      band(0.06, 0.08, 14);
      band(0.11, 0.13, 14);
      this.mitten(s, x, y, k, kx, shut * (1 - open));
    }
    if (open > 0.3 && kx < -0.7) {
      const g = t % 64 < 7,
        q = k * 0.76;
      s.disc(x + 0.8, y + 1.2, 8.6 * q, 14, 8 * q);
      s.disc(x, y, 8.6 * q, 6, 8 * q);
      s.disc(x - 0.3, y - 0.3, 7.8 * q, g ? 8 : 7, 7.2 * q);
      /* somebody with a big nose, looking left */
      const e = g ? 7 : 8;
      s.disc(x + 0.4 * q, y - 1.4 * q, 3 * q, e, 3.3 * q);
      s.rect(x - 3.8 * q, y - 1.4 * q, 3 * q, 1.6 * q, e);
      s.rect(x - 2.4 * q, y + 0.6 * q, 2.4 * q, 1.4 * q, e);
      s.poly([x - 0.6 * q, y + 1 * q, x + 2.8 * q, y - 0.4 * q, x + 4 * q, y + 5.4 * q, x - 1.4 * q, y + 5.8 * q], e);
      s.dot(x - 1.6 * q, y - 2 * q, 6);
      if (g) (s.line(x - 12 * q, y - 5 * q, x - 6 * q, y - 5 * q, 8), s.line(x - 9 * q, y - 8 * q, x - 9 * q, y - 2 * q, 8));
    }
  }
  /** a child's right hand. `kx`: how much of its breadth you see; below zero it is the palm */
  private hand(s: Screen, x: number, y: number, k: number, kx: number, shut: number) {
    const palm = kx < 0,
      f = (a: number, l: number, w: number, from: number) => {
        const r = lerp(l, l * 0.34, shut) * k,
          q = a * lerp(1, 0.5, shut),
          bx = x + Math.sin(a) * from * k * kx,
          by = y - Math.cos(a) * from * k,
          ex = bx + Math.sin(q) * r * kx,
          ey = by - Math.cos(q) * r;
        bar(s, bx, by, ex, ey, 14, (w + 1.5) * k * lerp(0.8, 1, Math.abs(kx)));
        /* the light comes from above, a little from the left */
        if (palm) bar(s, bx - 0.5, by, ex - 0.5, ey + 1, 13, w * k * 0.92);
        else bar(s, bx - k, by, ex - k, ey + 0.4, 13, w * k * 0.34);
      };
    f(-1.18, 12, 4.8, 7.4);
    s.disc(x, y + 1.5 * k, 10.4 * k * Math.abs(kx), 14, 10.8 * k);
    if (palm) s.disc(x - 0.6, y + 1.1 * k, 9.3 * k * Math.abs(kx), 13, 9.8 * k);
    f(0.62, 11, 3.8, 8.6);
    f(0.25, 15, 4.4, 9);
    f(-0.1, 16.5, 4.6, 9);
    f(-0.46, 14.5, 4.4, 9);
    if (palm) {
      /* what somebody could read in it */
      s.line(x + 7 * k, y - 3 * k, x + 2 * k, y + 9 * k, 14);
      s.line(x - 7 * k, y - 4 * k, x + 4 * k, y - 6 * k, 14);
    }
  }
  /** the right one. The left one is missing */
  private mitten(s: Screen, x: number, y: number, k: number, kx: number, shut: number) {
    const l = lerp(19, 9, shut) * k,
      b = Math.abs(kx),
      tx = x - lerp(15, 9, shut) * k * kx,
      ty = y - lerp(6, 3, shut) * k;
    bar(s, x - 7 * k * kx, y + 2 * k, tx, ty, 14, 8.6 * k);
    bar(s, x - 7.4 * k * kx, y + 1.4 * k, tx - 0.5, ty - 0.6, 15, 6.6 * k);
    bar(s, x, y + 2 * k, x + 1.5 * k * kx, y - l, 14, 21 * k * b);
    s.disc(x, y + 3 * k, 11 * k * b, 14, 10.4 * k);
    bar(s, x - 0.8, y + 1.4 * k, x + 0.8 * k * kx, y - l, 15, 18.6 * k * b);
    s.disc(x - 0.8, y + 2.4 * k, 9.6 * k * b, 15, 9.2 * k);
    /* wool, row by row, and two white lines with a bird between them, on the back only: somebody's mother had time that winter */
    const top = y - l - 6 * k;
    for (let v = y + 9 * k; v > top; v -= 3)
      for (let u = -8; u <= 8; u += 2) {
        const e = Math.sqrt(Math.max(0, 1 - ((v - (y - l * 0.4)) / (l * 0.6 + 14 * k)) ** 2));
        if (Math.abs(u) < 8.4 * e) s.dot(x + u * k * b + (Math.round(v / 3) & 1), v, 14);
      }
    if (kx > 0.5 && shut < 0.4)
      for (let u = -8; u <= 8; u++) {
        s.dot(x + u * k * kx, y - 1, 10);
        s.dot(x + u * k * kx, y - 11, 10);
        if (Math.abs(u) < 5) s.dot(x + u * k * kx, y - 6 - (Math.abs(u) === 2 ? 1 : 0), 10);
        if (Math.abs(u) < 2) s.dot(x + u * k * kx, y - 5, 10);
      }
  }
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
