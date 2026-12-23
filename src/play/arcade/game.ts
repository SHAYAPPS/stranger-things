// What all the machines have in common. A game is moved on sixty times a second by `tick`, shows itself in `draw`, and can play itself with `think`.
import { BAYER, inks, NONE, Screen, type Spr } from './screen';
/** the stick (-1 to 1 both ways, y goes down the picture) and the buttons, as they are this very moment */
export interface Pad {
  x: number;
  y: number;
  a: boolean;
  b: boolean;
}
export const pad = (x = 0, y = 0, a = false, b = false): Pad => ({ x, y, a, b });
/** the same row of numbers every time for the same seed */
export function dice(seed: number) {
  let a = seed | 0 || 1;
  const f = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return Object.assign(f, {
    r: (x: number, y: number) => x + (y - x) * f(),
    i: (x: number, y: number) => Math.floor(x + (y - x + 1) * f()),
    pick: <T>(l: T[]): T => l[Math.floor(f() * l.length)],
    s: () => (f() < 0.5 ? -1 : 1),
    shuffle: <T>(l: T[]): T[] => {
      for (let i = l.length - 1; i > 0; i--) {
        const j = Math.floor(f() * (i + 1));
        [l[i], l[j]] = [l[j], l[i]];
      }
      return l;
    },
  });
}
export type Dice = ReturnType<typeof dice>;
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const near = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
interface Pop {
  x: number;
  y: number;
  s: string;
  c: number;
  t: number;
}
interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  c: number;
  t: number;
  g: number;
}
export abstract class Game {
  scr: Screen;
  pal: Uint32Array;
  /** ticks since the start, sixty a second */
  t = 0;
  score = 0;
  lives = 3;
  /** nothing more to play */
  over = false;
  /** why, for the line under GAME OVER */
  end = '';
  /** the best on the table, for the top line */
  hi = 0;
  /** the pages at the back that hardly anybody gets to */
  saw = false;
  /** for people who do not like it when a picture shakes */
  calm = false;
  /** how fast the tune wants to go (1 is as written), and how loud */
  pace = 1;
  music = 1;
  /** a sound: name, pitch, loudness. In the dark it goes nowhere */
  fx: (n: string, r?: number, v?: number) => void = () => {};
  /** a sound that goes on: which of the four voices, hertz, loudness */
  voice: (i: number, f: number, v: number) => void = () => {};
  /** something happened that somebody standing next to you would say something about */
  ev: (n: string, k?: number) => void = () => {};
  protected r: Dice;
  protected pops: Pop[] = [];
  protected bits: Bit[] = [];
  /** the picture stands still for this many ticks, so that a knock can be felt */
  protected stop = 0;
  /** how hard the cabinet has just been knocked */
  protected jolt = 0;
  protected was: Pad = pad();
  constructor(
    public W: number,
    public H: number,
    ink: string[],
    public seed = 1,
    /** one life, for somebody who has one quarter */
    public short = false,
  ) {
    this.scr = new Screen(W, H);
    this.pal = inks(ink);
    this.r = dice(seed * 7919 + 13);
    if (short) this.lives = 1;
  }
  tick(p: Pad) {
    this.t++;
    if (this.jolt > 0) this.jolt = Math.max(0, this.jolt - 0.25);
    if (this.stop > 0) this.stop--;
    else {
      this.play(p);
      for (const q of this.pops) (q.t--, (q.y -= 0.35));
      for (const q of this.bits) {
        q.t--;
        q.x += q.vx;
        q.y += q.vy;
        q.vy += q.g;
      }
      this.pops = this.pops.filter((q) => q.t > 0);
      this.bits = this.bits.filter((q) => q.t > 0);
      this.was = { ...p };
    }
  }
  /** one sixtieth of a second of the game itself */
  protected abstract play(p: Pad): void;
  abstract draw(): void;
  /** the automatic player: what it would press now. `k` from 0 (a beginner) to 1 (somebody with a pocket full of quarters) */
  abstract think(k: number): Pad;
  protected hit(p: Pad) {
    return p.a && !this.was.a;
  }
  protected add(n: number, x?: number, y?: number, c = 11) {
    this.score += n;
    if (x !== undefined) this.pop(String(n), x, y!, c);
  }
  protected pop(s: string, x: number, y: number, c: number, t = 44) {
    this.pops.push({ x, y, s, c, t });
  }
  protected burst(x: number, y: number, n: number, c: number | number[], v = 1.4, g = 0.03, t = 26) {
    for (let i = 0; i < n; i++) {
      const a = this.r() * 6.283,
        q = v * (0.3 + 0.7 * this.r());
      this.bits.push({
        x,
        y,
        vx: Math.cos(a) * q,
        vy: Math.sin(a) * q,
        c: Array.isArray(c) ? this.r.pick(c) : c,
        t: Math.round(t * (0.5 + 0.7 * this.r())),
        g,
      });
    }
  }
  protected drawBits() {
    for (const q of this.bits) this.scr.dot(q.x, q.y, q.c);
  }
  protected drawPops() {
    for (const q of this.pops) if (q.t > 12 || q.t & 2) this.scr.text(q.s, q.x, q.y, q.c, { mid: true });
  }
  /** moves the whole picture when something has hit it */
  protected shake() {
    const j = this.calm ? 0 : this.jolt;
    this.scr.ox = j ? Math.round(Math.sin(this.t * 2.3) * j) : 0;
    this.scr.oy = j ? Math.round(Math.cos(this.t * 3.1) * j * 0.6) : 0;
  }
  protected still() {
    this.scr.ox = this.scr.oy = 0;
  }
}
/** copies `from` over the picture inside a circle (or an oval), with a ragged edge that starts `soft` (0 to 1) of the way out */
export function pool(scr: Screen, from: Uint8Array, x: number, y: number, r: number, soft = 0.66, ry = r) {
  const W = scr.W,
    x0 = Math.max(scr.x0, Math.floor(x - r)),
    x1 = Math.min(scr.x1, Math.ceil(x + r)),
    y0 = Math.max(scr.y0, Math.floor(y - ry)),
    y1 = Math.min(scr.y1, Math.ceil(y + ry)),
    k = 16 / (1 - soft),
    in2 = soft * soft;
  for (let v = y0; v < y1; v++) {
    const dy = ((v - y) * (v - y)) / (ry * ry);
    for (let u = x0; u < x1; u++) {
      const d = ((u - x) * (u - x)) / (r * r) + dy;
      if (d >= 1) continue;
      if (d > in2 && (Math.sqrt(d) - soft) * k > BAYER[(v & 3) * 4 + (u & 3)]) continue;
      scr.px[v * W + u] = from[v * W + u];
    }
  }
}
/** the shape of a picture in one colour, one pixel fatter all round: an outline to put behind it */
export function outline(s: Spr, c: number): Spr {
  const w = s.w + 2,
    h = s.h + 2,
    d = new Uint8Array(w * h).fill(NONE);
  for (let y = 0; y < s.h; y++)
    for (let x = 0; x < s.w; x++)
      if (s.d[y * s.w + x] !== NONE)
        for (const [i, j] of [
          [0, 1],
          [2, 1],
          [1, 0],
          [1, 2],
          [1, 1],
        ])
          d[(y + j) * w + x + i] = c;
  return { w, h, d };
}
/** what a machine is, before anybody has put a coin in */
export interface Cart {
  id: string;
  name: string;
  W: number;
  H: number;
  ink: string[];
  make: (seed: number, short?: boolean) => Game;
  /** the name of the game, big, `t` ticks after it has come up */
  title: (s: Screen, t: number) => void;
  /** the page that shows how it goes */
  how: (s: Screen, t: number) => void;
  /** the printed card beside the glass: four or five short lines */
  card: string[];
  /** what the stick and the button do, for the line under the machine */
  stick: string;
  button: string;
  /** a second button (only the saw has two) */
  button2?: string;
  /** what is copied down by somebody who gets to the last page */
  page: string[];
  /** numbers of the colours for everything that is only writing: paper, ink, the word that matters, the word that does not */
  ui: [number, number, number, number];
  /** a few colours from top to bottom, for behind the writing */
  sky: number[];
  /** what it says over the table of champions */
  best: string;
  /** when it was built, if it was not 1982 */
  year?: number;
  /** out of order: no light behind the sign, nothing on the glass */
  dead?: boolean;
  /** it runs and shows itself off, but nobody can play it at the moment. The reason, as a sign: on the ledge ('quarter') or where the stick was ('stick') */
  shut?: 'quarter' | 'stick';
}
