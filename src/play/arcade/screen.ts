// The picture inside a machine: sixteen colours kept as numbers, pictures made of letters, and a font drawn by hand.
// Nothing in here knows about a browser, so a game can also be played in the dark, ten thousand times, to see whether it is fair.
export interface Spr {
  w: number;
  h: number;
  /** one colour number a pixel, 255 = see-through */
  d: Uint8Array;
}
export const NONE = 255;
/** 0 to 15 thresholds: how dark a pixel has to be before it gives up. Used for every soft edge on the tube */
export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const rowsOf = (s: string) => {
  const l = s.split('\n');
  while (l.length && !l[0].trim()) l.shift();
  while (l.length && !l[l.length - 1].trim()) l.pop();
  return l.map((r) => r.trim());
};
const cell = (ch: string) => {
  const v = parseInt(ch, 16);
  return Number.isNaN(v) ? NONE : v;
};
/** a picture from text: one character a pixel, 0 to f is the colour, a dot is see-through */
export function spr(s: string): Spr {
  const r = rowsOf(s),
    w = Math.max(...r.map((x) => x.length)),
    d = new Uint8Array(w * r.length).fill(NONE);
  r.forEach((l, y) => [...l].forEach((c, x) => (d[y * w + x] = cell(c))));
  return { w, h: r.length, d };
}
/** several pictures of one size side by side, with a | between them */
export function sprs(s: string): Spr[] {
  const r = rowsOf(s).map((l) => l.split('|'));
  return r[0].map((_, i) => spr(r.map((l) => (l[i] ?? '').trim()).join('\n')));
}
/** the same picture in other colours: `map` is a string of sixteen, "." keeps the old one. recolour(moth, 'd=e,b=f') works too */
export function recolour(s: Spr, map: string): Spr {
  const m = Array.from({ length: 16 }, (_, i) => i);
  for (const p of map.split(',')) m[cell(p[0])] = cell(p[2]);
  return { w: s.w, h: s.h, d: s.d.map((c) => (c === NONE ? c : m[c])) };
}
/* Capitals with a low waist and thick uprights, the way a sign painter would do them if all he had was seven squares by seven */
const FONT_ROWS = [
  [
    'ABCDEFGHIJ',
    `
..XXX..|XXXXX..|..XXXX.|XXXXX..|XXXXXXX|XXXXXXX|..XXXX.|XX...XX|.XXXX..|...XXXX
.XX.XX.|XX..XX.|.XX..XX|XX..XX.|XX.....|XX.....|.XX..XX|XX...XX|..XX...|....XX.
XX...XX|XX..XX.|XX.....|XX...XX|XX.....|XX.....|XX.....|XX...XX|..XX...|....XX.
XX...XX|XXXXXX.|XX.....|XX...XX|XX.....|XX.....|XX.....|XXXXXXX|..XX...|....XX.
XX...XX|XX...XX|XX.....|XX...XX|XXXXX..|XXXXX..|XX.XXXX|XX...XX|..XX...|XX..XX.
XXXXXXX|XX...XX|.XX..XX|XX..XX.|XX.....|XX.....|.XX..XX|XX...XX|..XX...|XX..XX.
XX...XX|XXXXXX.|..XXXX.|XXXXX..|XXXXXXX|XX.....|..XXXXX|XX...XX|.XXXX..|.XXXX..`,
  ],
  [
    'KLMNOPQRST',
    `
XX..XX.|XX.....|XX...XX|XX...XX|..XXX..|XXXXXX.|..XXX..|XXXXXX.|.XXXXX.|XXXXXX.
XX..XX.|XX.....|XXX.XXX|XXX..XX|.XX.XX.|XX...XX|.XX.XX.|XX...XX|XX...XX|..XX...
XX.XX..|XX.....|XXXXXXX|XXXX.XX|XX...XX|XX...XX|XX...XX|XX...XX|XX.....|..XX...
XXXX...|XX.....|XX.X.XX|XX.XXXX|XX...XX|XX...XX|XX...XX|XX...XX|.XXXXX.|..XX...
XX.XX..|XX.....|XX...XX|XX..XXX|XX...XX|XXXXXX.|XX.X.XX|XXXXXX.|.....XX|..XX...
XX..XX.|XX.....|XX...XX|XX...XX|.XX.XX.|XX.....|.XX.XX.|XX..XX.|XX...XX|..XX...
XX...XX|XXXXXXX|XX...XX|XX...XX|..XXX..|XX.....|..XX.XX|XX...XX|.XXXXX.|..XX...`,
  ],
  [
    'UVWXYZ0123',
    `
XX...XX|XX...XX|XX...XX|XX...XX|XX..XX.|XXXXXXX|.XXXXX.|..XX...|.XXXXX.|.XXXXX.
XX...XX|XX...XX|XX...XX|.XX.XX.|XX..XX.|....XX.|XX...XX|.XXX...|XX...XX|XX...XX
XX...XX|XX...XX|XX...XX|..XXX..|XX..XX.|...XX..|XX...XX|XXXX...|.....XX|.....XX
XX...XX|XX...XX|XX.X.XX|..XXX..|.XXXX..|..XX...|XX.X.XX|..XX...|....XX.|..XXXX.
XX...XX|.XX.XX.|XX.X.XX|..XXX..|..XX...|.XX....|XX...XX|..XX...|..XX...|.....XX
XX...XX|..XXX..|XXXXXXX|.XX.XX.|..XX...|XX.....|XX...XX|..XX...|.XX....|XX...XX
.XXXXX.|...X...|.XX.XX.|XX...XX|..XX...|XXXXXXX|.XXXXX.|XXXXXX.|XXXXXXX|.XXXXX.`,
  ],
  [
    '456789.,!?',
    `
....XX.|XXXXXXX|..XXXX.|XXXXXXX|.XXXXX.|.XXXXX.|.......|.......|...XX..|.XXXXX.
...XXX.|XX.....|.XX....|.....XX|XX...XX|XX...XX|.......|.......|...XX..|XX...XX
..XXXX.|XX.....|XX.....|....XX.|XX...XX|XX...XX|.......|.......|...XX..|.....XX
.XX.XX.|XXXXXX.|XXXXXX.|...XX..|.XXXXX.|.XXXXXX|.......|.......|...XX..|...XXX.
XX..XX.|.....XX|XX...XX|..XX...|XX...XX|.....XX|.......|..XX...|...XX..|...XX..
XXXXXXX|XX...XX|XX...XX|..XX...|XX...XX|....XX.|..XX...|..XX...|.......|.......
....XX.|.XXXXX.|.XXXXX.|..XX...|.XXXXX.|.XXXX..|..XX...|.XX....|...XX..|...XX..`,
  ],
  [
    `':-+/()&*=`,
    `
...XX..|.......|.......|.......|.....XX|...XXX.|.XXX...|..XXX..|.......|.......
...XX..|..XX...|.......|...X...|....XX.|..XX...|...XX..|.XX.XX.|.XX.XX.|.......
..XX...|..XX...|.......|...X...|....XX.|.XX....|....XX.|.XX.XX.|..XXX..|.XXXXX.
.......|.......|.XXXXX.|.XXXXX.|...XX..|.XX....|....XX.|..XXX..|XXXXXXX|.......
.......|..XX...|.......|...X...|..XX...|.XX....|....XX.|.XX.XXX|..XXX..|.XXXXX.
.......|..XX...|.......|...X...|.XX....|..XX...|...XX..|.XX..X.|.XX.XX.|.......
.......|.......|.......|.......|XX.....|...XXX.|.XXX...|..XXX.X|.......|.......`,
  ],
  [
    `"%#$<>^_~|`,
    `
.XX.XX.|XX...XX|..X.X..|...X...|...XX..|..XX...|...X...|.......|.......|...XX..
.XX.XX.|XX..XX.|..X.X..|.XXXXX.|..XX...|...XX..|..XXX..|.......|.......|...XX..
.......|...XX..|XXXXXXX|XX.X...|.XX....|....XX.|.XXXXX.|.......|.XX...X|...XX..
.......|..XX...|..X.X..|.XXXXX.|XX.....|.....XX|XXXXXXX|.......|XXXX.XX|...XX..
.......|.XX....|XXXXXXX|...X.XX|.XX....|....XX.|...X...|.......|X...XX.|...XX..
.......|XX..XX.|..X.X..|.XXXXX.|..XX...|...XX..|...X...|.......|.......|...XX..
.......|X...XX.|..X.X..|...X...|...XX..|..XX...|...X...|XXXXXXX|.......|...XX..`,
  ],
];
/* for the small print: three squares by five */
const TINY = [
  'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  `
.X.|XX.|.XX|XX.|XXX|XXX|.XX|X.X|XXX|..X|X.X|X..|X.X|XX.|.X.|XX.|.X.|XX.|.XX|XXX|X.X|X.X|X.X|X.X|X.X|XXX
X.X|X.X|X..|X.X|X..|X..|X..|X.X|.X.|..X|X.X|X..|XXX|X.X|X.X|X.X|X.X|X.X|X..|.X.|X.X|X.X|X.X|X.X|X.X|..X
XXX|XX.|X..|X.X|XX.|XX.|X.X|XXX|.X.|..X|XX.|X..|XXX|X.X|X.X|XX.|X.X|XX.|.X.|.X.|X.X|X.X|XXX|.X.|.X.|.X.
X.X|X.X|X..|X.X|X..|X..|X.X|X.X|.X.|X.X|X.X|X..|X.X|X.X|X.X|X..|XX.|X.X|..X|.X.|X.X|X.X|XXX|X.X|.X.|X..
X.X|XX.|.XX|XX.|XXX|X..|.XX|X.X|XXX|.X.|X.X|XXX|X.X|X.X|.X.|X..|.XX|X.X|XX.|.X.|XXX|.X.|X.X|X.X|.X.|XXX`,
  `0123456789.,!?':-+/()&=%`,
  `
XXX|.X.|XX.|XX.|X.X|XXX|.XX|XXX|XXX|XXX|...|...|.X.|XX.|.X.|...|...|...|..X|.X.|.X.|.X.|...|X.X
X.X|XX.|..X|..X|X.X|X..|X..|..X|X.X|X.X|...|...|.X.|..X|.X.|.X.|...|.X.|..X|X..|..X|X.X|XXX|..X
X.X|.X.|.X.|.X.|XXX|XX.|XXX|.X.|XXX|XXX|...|...|.X.|.X.|...|...|XXX|XXX|.X.|X..|..X|.X.|...|.X.
X.X|.X.|X..|..X|..X|..X|X.X|.X.|X.X|..X|...|.X.|...|...|...|.X.|...|.X.|X..|X..|..X|X.X|XXX|X..
XXX|XXX|XXX|XX.|..X|XX.|XXX|.X.|XXX|XX.|.X.|X..|.X.|.X.|...|...|...|...|X..|.X.|.X.|.XX|...|X.X`,
];
const glyphs = new Map<string, Spr>(),
  small = new Map<string, Spr>();
const learn = (to: Map<string, Spr>, chars: string, rows: string) => sprs(rows.replace(/X/g, '1')).forEach((s, i) => to.set(chars[i], s));
for (const [c, r] of FONT_ROWS) learn(glyphs, c, r);
learn(small, TINY[0], TINY[1]);
learn(small, TINY[2], TINY[3]);
/** twice or three times as big, with the corners rounded off instead of stairs */
function grow(s: Spr, k: number): Spr {
  if (k === 1) return s;
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= s.w || y >= s.h ? NONE : s.d[y * s.w + x]),
    d = new Uint8Array(s.w * s.h * k * k).fill(NONE),
    w = s.w * k;
  for (let y = 0; y < s.h; y++)
    for (let x = 0; x < s.w; x++) {
      const c = at(x, y),
        n = at(x, y - 1),
        e = at(x + 1, y),
        o = at(x, y + 1),
        l = at(x - 1, y);
      for (let j = 0; j < k; j++)
        for (let i = 0; i < k; i++) {
          let v = c;
          const corner = (i + 1) * 2 <= k || i * 2 >= k;
          if (corner && k > 1) {
            const left = i < k / 2,
              up = j < k / 2,
              a = up ? n : o,
              b = left ? l : e,
              far = up ? o : n,
              off = left ? e : l,
              /* how far into the corner this little square lies */
              deep = (left ? i : k - 1 - i) + (up ? j : k - 1 - j) < k / 2;
            if (deep && a === b && a !== far && b !== off) v = a;
          }
          d[(y * k + j) * w + x * k + i] = v;
        }
    }
  return { w, h: s.h * k, d };
}
const grown = new Map<string, Spr>();
/** one letter, k times as big */
export function letter(ch: string, k = 1): Spr | undefined {
  const id = ch + k;
  let g = grown.get(id);
  if (!g) {
    const s = glyphs.get(ch);
    if (!s) return undefined;
    grown.set(id, (g = grow(k === 4 ? grow(s, 2) : s, k === 4 ? 2 : k)));
  }
  return g;
}
export class Screen {
  px: Uint8Array;
  /** everything is drawn moved by this much: scrolling, and a knock against the cabinet */
  ox = 0;
  oy = 0;
  /** nothing is drawn outside of these lines */
  x0 = 0;
  y0 = 0;
  x1: number;
  y1: number;
  constructor(
    public W: number,
    public H: number,
  ) {
    this.px = new Uint8Array(W * H);
    this.x1 = W;
    this.y1 = H;
  }
  clip(x = 0, y = 0, w = this.W, h = this.H) {
    this.x0 = Math.max(0, x);
    this.y0 = Math.max(0, y);
    this.x1 = Math.min(this.W, x + w);
    this.y1 = Math.min(this.H, y + h);
  }
  cls(c = 0) {
    this.px.fill(c);
  }
  dot(x: number, y: number, c: number) {
    x = (x + this.ox) | 0;
    y = (y + this.oy) | 0;
    if (x >= this.x0 && y >= this.y0 && x < this.x1 && y < this.y1) this.px[y * this.W + x] = c;
  }
  get(x: number, y: number) {
    x = (x + this.ox) | 0;
    y = (y + this.oy) | 0;
    return x >= 0 && y >= 0 && x < this.W && y < this.H ? this.px[y * this.W + x] : 0;
  }
  rect(x: number, y: number, w: number, h: number, c: number) {
    const a = Math.max(this.x0, Math.floor(x + this.ox)),
      b = Math.min(this.x1, Math.floor(x + this.ox) + Math.floor(w)),
      t = Math.max(this.y0, Math.floor(y + this.oy)),
      u = Math.min(this.y1, Math.floor(y + this.oy) + Math.floor(h));
    for (let j = t; j < u; j++) if (b > a) this.px.fill(c, j * this.W + a, j * this.W + b);
  }
  /** a rectangle that only covers so much (0 to 1) of what is under it */
  mist(x: number, y: number, w: number, h: number, c: number, k: number) {
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const u = (x + i + this.ox) | 0,
          v = (y + j + this.oy) | 0;
        if (BAYER[(v & 3) * 4 + (u & 3)] < k * 16) this.dot(x + i, y + j, c);
      }
  }
  /** dark all around a hole, `r` wide; `soft` further out there is nothing left */
  hole(x: number, y: number, r: number, soft: number, c: number) {
    const k = 16 / ((r + soft) ** 2 - r * r);
    for (let v = this.y0; v < this.y1; v++) {
      const e = (v - y - this.oy) ** 2 - r * r;
      for (let u = this.x0; u < this.x1; u++) if (BAYER[(v & 3) * 4 + (u & 3)] < (e + (u - x - this.ox) ** 2) * k) this.px[v * this.W + u] = c;
    }
  }
  box(x: number, y: number, w: number, h: number, c: number) {
    this.rect(x, y, w, 1, c);
    this.rect(x, y + h - 1, w, 1, c);
    this.rect(x, y, 1, h, c);
    this.rect(x + w - 1, y, 1, h, c);
  }
  line(x: number, y: number, u: number, v: number, c: number) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(u - x), Math.abs(v - y))));
    for (let i = 0; i <= n; i++) this.dot(Math.round(x + ((u - x) * i) / n), Math.round(y + ((v - y) * i) / n), c);
  }
  disc(x: number, y: number, r: number, c: number, ry = r) {
    for (let j = -Math.ceil(ry); j <= ry; j++) {
      const w = Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry))) * r;
      this.rect(Math.round(x - w), Math.round(y + j), Math.max(1, Math.round(w * 2)), 1, c);
    }
  }
  ring(x: number, y: number, r: number, c: number, ry = r) {
    if (r <= 2 && ry === r) {
      /* too small for rounding: a bubble by hand */
      x = Math.round(x);
      y = Math.round(y);
      const l = r <= 1 ? [0, -1, 1, 0, 0, 1, -1, 0] : [0, -2, 1, -2, 2, -1, 2, 0, 1, 1, 0, 1, -1, 0, -1, -1];
      for (let i = 0; i < l.length; i += 2) this.dot(x + l[i], y + l[i + 1], c);
      return;
    }
    const n = Math.max(12, Math.ceil(r * 7));
    for (let i = 0; i < n; i++) this.dot(Math.round(x + Math.cos((i / n) * 6.2832) * r), Math.round(y + Math.sin((i / n) * 6.2832) * ry), c);
  }
  /** a filled shape: corners as x,y,x,y... */
  poly(p: number[], c: number) {
    const n = p.length / 2;
    let a = 1e9,
      b = -1e9;
    for (let i = 0; i < n; i++) {
      a = Math.min(a, p[i * 2 + 1]);
      b = Math.max(b, p[i * 2 + 1]);
    }
    for (let y = Math.floor(a); y < b; y++) {
      const xs: number[] = [];
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const yi = p[i * 2 + 1],
          yj = p[j * 2 + 1],
          m = y + 0.5;
        if (yi <= m !== yj <= m) xs.push(p[i * 2] + ((m - yi) / (yj - yi)) * (p[j * 2] - p[i * 2]));
      }
      xs.sort((q, r) => q - r);
      for (let i = 0; i + 1 < xs.length; i += 2) this.rect(Math.round(xs[i]), y, Math.max(1, Math.round(xs[i + 1]) - Math.round(xs[i])), 1, c);
    }
  }
  /** a picture with its top left corner at x, y. `all`: every pixel in this one colour. `flip` left to right, `flop` upside down */
  put(s: Spr, x: number, y: number, o: { flip?: boolean; flop?: boolean; all?: number; map?: Uint8Array } = {}) {
    const W = this.W,
      X = Math.floor(x + this.ox),
      Y = Math.floor(y + this.oy);
    for (let j = 0; j < s.h; j++) {
      const v = Y + j;
      if (v < this.y0 || v >= this.y1) continue;
      const r = (o.flop ? s.h - 1 - j : j) * s.w;
      for (let i = 0; i < s.w; i++) {
        const u = X + i;
        if (u < this.x0 || u >= this.x1) continue;
        const c = s.d[r + (o.flip ? s.w - 1 - i : i)];
        if (c !== NONE) this.px[v * W + u] = o.all ?? (o.map ? o.map[c] : c);
      }
    }
  }
  /** the same, but x, y is its middle */
  mid(s: Spr, x: number, y: number, o: { flip?: boolean; flop?: boolean; all?: number; map?: Uint8Array } = {}) {
    this.put(s, Math.round(x) - (s.w >> 1), Math.round(y) - (s.h >> 1), o);
  }
  /** eight squares a letter. `k`: that much bigger, `sh`: colour of a shadow, `mid`: x is the middle, `end`: x is the end */
  text(t: string | number, x: number, y: number, c: number, o: { k?: number; sh?: number; mid?: boolean; end?: boolean } = {}) {
    const k = o.k ?? 1,
      s = String(t).toUpperCase(),
      w = s.length * 8 * k - k;
    let u = Math.round(o.mid ? x - w / 2 : o.end ? x - w : x);
    for (const ch of s) {
      const g = letter(ch, k);
      if (g) {
        if (o.sh !== undefined) this.put(g, u + k, y + k, { all: o.sh });
        this.put(g, u, y, { all: c });
      }
      u += 8 * k;
    }
    return w;
  }
  /** one line in the middle of the picture on a dark strip, for when it is busy behind it */
  strip(t: string | number, x: number, y: number, c: number, back = 0) {
    const w = String(t).length * 8 + 7;
    this.rect(Math.round(x - w / 2), y - 3, w, 13, back);
    this.text(t, x, y, c, { mid: true });
  }
  /** the small print, four squares a letter. `on`: a strip of this colour behind it, where the picture would eat the letters */
  tiny(t: string | number, x: number, y: number, c: number, o: { mid?: boolean; end?: boolean; on?: number } = {}) {
    const s = String(t).toUpperCase(),
      w = s.length * 4 - 1;
    let u = Math.round(o.mid ? x - w / 2 : o.end ? x - w : x);
    if (o.on !== undefined) this.rect(u - 2, y - 2, w + 4, 9, o.on);
    for (const ch of s) {
      const g = small.get(ch);
      if (g) this.put(g, u, y, { all: c });
      u += 4;
    }
    return w;
  }
  /** into real colours, for a canvas. `pal` holds sixteen of them */
  paint(out: Uint32Array, pal: Uint32Array) {
    const p = this.px;
    for (let i = 0; i < p.length; i++) out[i] = pal[p[i] & 15];
  }
}
/** "#fa4" to what a canvas keeps (alpha, blue, green, red) */
export const inks = (l: string[]) =>
  Uint32Array.from(l, (h) => {
    const q = h.replace('#', ''),
      [r, g, b] = q.length === 3 ? [...q].map((c) => parseInt(c + c, 16)) : [0, 2, 4].map((i) => parseInt(q.slice(i, i + 2), 16));
    return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
  });
