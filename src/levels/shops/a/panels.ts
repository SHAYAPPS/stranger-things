// Things you hold in your hands or bend over: the jukebox's title pages, and a pile of cards you can flip through (records, songs, watch tags).
// Both close with the button in the corner, with C, with B on a pad, and work with keys, mouse, pad and thumb.
import { Mini } from '../../../story/mini';
import { E } from '../../../core/engine';
import { A } from '../../../core/audio';
import { canvas, clamp, damp, PI, TAU } from '../../../core/util';
import { F, fit, type G2 } from './parts';
const rr = (g: G2, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
};
/** a stick that has to be let go before it counts again */
class Nudge {
  private x = 0;
  private y = 0;
  read(): [number, number] {
    const i = E.input,
      q = (v: number, was: number) => (Math.abs(v) > 0.6 ? (was ? 0 : Math.sign(v)) : 0),
      a = q(i.mx, this.x),
      b = q(i.my, this.y);
    this.x = Math.abs(i.mx) > 0.35 ? 1 : 0;
    this.y = Math.abs(i.my) > 0.35 ? 1 : 0;
    /* the arrow keys may or may not move the stick, depending on the page */
    const h = i.hit;
    return [a || (h.has('right') ? 1 : h.has('left') ? -1 : 0), b || (h.has('up') ? 1 : h.has('down') ? -1 : 0)];
  }
}
abstract class Panel<T> extends Mini<T> {
  protected nudge = new Nudge();
  /** what is under the pointer: [name, x, y, w, h] */
  protected spots: [string, number, number, number, number][] = [];
  protected first = true;
  protected hot(): string {
    for (const [n, x, y, w, h] of this.spots) if (this.cx >= x && this.cx <= x + w && this.cy >= y && this.cy <= y + h) return n;
    return '';
  }
  protected button(g: G2, n: string, t: string, x: number, y: number, w: number, h: number, o: { on?: boolean; size?: number } = {}) {
    const over = this.hot() === n;
    rr(g, x, y, w, h, 10);
    g.fillStyle = o.on ? '#e8b85a' : over ? '#4a3c2c' : '#2c241a';
    g.fill();
    g.strokeStyle = over || o.on ? '#f4dca4' : '#7a6444';
    g.lineWidth = 2.5;
    g.stroke();
    g.fillStyle = o.on ? '#2a1c0c' : '#f4e8cc';
    fit(g, t, x + w / 2, y + h * 0.54, w * 0.86, o.size ?? h * 0.46, F.ov, 700);
    this.spots.push([n, x, y, w, h]);
  }
  protected leave() {
    const h = E.input.hit;
    return h.has('crouch') || h.has('skip');
  }
}
export interface Strip {
  title: string;
  by: string;
  /** the strip has something else written on it */
  note?: boolean;
}
/** four titles to a page, a letter and a number. Resolves with the index of the strip, or -1 */
export class JukePages extends Panel<number> {
  private page = 0;
  private row = 0;
  private turn = 1;
  private from = 0;
  private sel = -1;
  constructor(
    private strips: Strip[],
    private name = 'Merganser 200',
  ) {
    super(920, 580);
    this.cursor = true;
    this.cls = 'dimmed';
    this.help = [
      ['A D', 'Turn the page'],
      ['W S', 'Choose'],
      ['use', 'Play'],
      ['crouch', 'Leave it'],
    ];
  }
  private get pages() {
    return Math.ceil(this.strips.length / 4);
  }
  private go(p: number) {
    const n = (p + this.pages) % this.pages;
    if (n === this.page) return;
    this.from = this.page;
    this.page = n;
    this.turn = 0;
    this.row = Math.min(this.row, this.count(n) - 1);
    A.sfx('click', { v: 0.5, r: 0.8 });
  }
  private count(p: number) {
    return Math.min(4, this.strips.length - p * 4);
  }
  step(dt: number) {
    this.turn = Math.min(1, this.turn + dt * 4.5);
    if (this.ended) return;
    if (this.bot) return this.win(-1, 0);
    const [x, y] = this.nudge.read(),
      h = E.input.hit,
      over = this.hot();
    if (this.dx || this.dy) this.first = false;
    if (x) this.go(this.page + x);
    if (y) {
      this.row = clamp(this.row - y, 0, this.count(this.page) - 1);
      A.sfx('click', { v: 0.35, r: 1.3 });
    }
    for (let i = 0; i < 4; i++)
      if (h.has(('n' + (i + 1)) as any) && i < this.count(this.page)) {
        this.row = i;
        return this.play();
      }
    if (!this.first && over.startsWith('s') && (this.dx || this.dy)) this.row = +over.slice(1);
    if (this.click && over) {
      if (over === 'x') return this.win(-1, 0.05);
      if (over[0] === 'p') return this.go(+over.slice(1));
      this.row = +over.slice(1);
      return this.play();
    }
    if (h.has('use') && !E.input.locked && this.t > 0.2) return this.play();
    if (this.leave() && this.t > 0.2) this.win(-1, 0.05);
  }
  private play() {
    this.sel = this.page * 4 + this.row;
    A.sfx('button', { v: 0.8 });
    this.win(this.sel, 0.55);
  }
  draw(g: G2) {
    this.spots = [];
    const W = this.W,
      H = this.H;
    /* the chrome round it, the light behind it */
    rr(g, 8, 8, W - 16, H - 16, 26);
    const q = g.createLinearGradient(0, 0, W, H);
    q.addColorStop(0, '#d8d4c8');
    q.addColorStop(0.3, '#8c887c');
    q.addColorStop(0.5, '#f0ece0');
    q.addColorStop(0.75, '#7a766a');
    q.addColorStop(1, '#c8c4b8');
    g.fillStyle = q;
    g.fill();
    rr(g, 22, 22, W - 44, H - 44, 18);
    const l = g.createLinearGradient(0, 0, 0, H);
    l.addColorStop(0, '#7c1814');
    l.addColorStop(1, '#4a0e0c');
    g.fillStyle = l;
    g.fill();
    g.fillStyle = '#f8dca0';
    fit(g, this.name, W * 0.36, 62, 380, 46, F.cap);
    this.button(g, 'x', 'Leave it', W - 190, 38, 150, 50, { size: 22 });
    for (let p = 0; p < this.pages; p++)
      this.button(g, 'p' + p, 'ABCDEFGH'[p], 40, 116 + p * ((H - 160) / Math.max(4, this.pages)), 84, (H - 160) / Math.max(4, this.pages) - 14, {
        on: p === this.page,
        size: 44,
      });
    /* the page, turning on its rings */
    const X = 146,
      Y = 108,
      PW = W - X - 42,
      PH = H - Y - 46,
      k = this.turn,
      s = Math.cos((k < 0.5 ? k * 2 : (1 - k) * 2) * (PI / 2)),
      p = k < 0.5 ? this.from : this.page;
    rr(g, X, Y, PW, PH, 10);
    g.fillStyle = '#ffe9b8';
    g.fill();
    g.save();
    g.translate(X, 0);
    g.scale(Math.max(0.02, s), 1);
    g.fillStyle = `rgba(60,20,8,${0.35 * (1 - s)})`;
    for (let i = 0; i < this.count(p); i++) {
      const t = this.strips[p * 4 + i],
        h = PH / 4 - 14,
        y = Y + 9 + i * (PH / 4),
        on = p === this.page && i === this.row,
        hit = this.sel === p * 4 + i;
      g.save();
      if (hit) g.translate(0, 3);
      rr(g, 10, y, PW - 20, h, 6);
      g.fillStyle = hit ? '#ffd060' : '#fbf5e4';
      g.shadowColor = 'rgba(70,30,0,.5)';
      g.shadowBlur = on ? 14 : 5;
      g.shadowOffsetY = 2;
      g.fill();
      g.shadowBlur = 0;
      g.shadowOffsetY = 0;
      g.strokeStyle = on ? '#a8281c' : 'rgba(120,80,40,.4)';
      g.lineWidth = on ? 5 : 1.5;
      g.stroke();
      g.fillStyle = '#a8281c';
      g.fillRect(104, y + h * 0.6, PW - 140, 3);
      g.beginPath();
      g.arc(58, y + h / 2, h * 0.36, 0, TAU);
      g.fill();
      g.fillStyle = '#fff4d8';
      fit(g, 'ABCDEFGH'[p] + (i + 1), 58, y + h / 2 + 2, 60, 34, F.ov, 800);
      g.fillStyle = '#241a12';
      fit(g, t.title, 104 + (PW - 140) / 2, y + h * 0.34, PW - 150, 36, t.note ? F.mk : F.cp, 700);
      g.fillStyle = '#5a4634';
      fit(g, t.by, 104 + (PW - 140) / 2, y + h * 0.82, PW - 150, 25, t.note ? F.mk : F.cp, 700);
      g.restore();
      if (k >= 1) this.spots.push(['s' + i, X + 10, y, PW - 20, h]);
    }
    g.fillStyle = `rgba(50,16,6,${0.4 * (1 - s)})`;
    g.fillRect(0, Y, PW, PH);
    g.restore();
  }
}
export interface Card {
  /** painted once, w x h as given to the pile */
  art: (g: G2, w: number, h: number) => void;
  /** under the card, while it is the one in front */
  under?: string;
}
/**
 * A pile you flip through: the front one tips towards you and the next one looks at you. Resolves with the index of the one that was chosen,
 * or -1. Without `take` there is nothing to choose, only to look at
 */
export class Pile extends Panel<number> {
  private i: number;
  private k = 1;
  private was = 0;
  private dir = 1;
  private drag = 0;
  private lift = 0;
  private cache = new Map<number, HTMLCanvasElement>();
  constructor(
    private cards: Card[],
    private o: {
      w?: number;
      h?: number;
      take?: string | ((i: number) => string);
      leave?: string;
      start?: number;
      seen?: (i: number) => void;
      sound?: string;
      hue?: string;
    } = {},
  ) {
    super(920, 620);
    this.i = clamp(o.start ?? 0, 0, cards.length - 1);
    this.was = this.i;
    this.cursor = true;
    this.cls = 'dimmed';
    this.help = [['A D', 'Flip'], ...(o.take ? [['use', this.takes()] as [string, string]] : []), ['crouch', o.leave || 'Leave it']];
  }
  private takes() {
    return typeof this.o.take === 'function' ? this.o.take(this.i) : this.o.take || '';
  }
  override start() {
    this.o.seen?.(this.i);
  }
  private go(d: number) {
    const n = this.i + d;
    if (n < 0 || n >= this.cards.length) return;
    this.was = this.i;
    this.i = n;
    this.dir = d;
    this.k = 0;
    A.sfx(this.o.sound || 'paper', { v: 0.45, r: 0.9 + Math.random() * 0.2 });
    this.o.seen?.(n);
  }
  step(dt: number) {
    this.k = Math.min(1, this.k + dt * 5);
    this.lift = damp(this.lift, this.ended ? 1 : 0, 9, dt);
    if (this.ended) return;
    if (this.bot) return this.win(-1, 0);
    const [x, y] = this.nudge.read(),
      h = E.input.hit,
      over = this.hot();
    if (x || y) this.go(x || -y);
    if (this.held && !E.input.locked) {
      this.drag += this.dx;
      if (Math.abs(this.drag) > 90) {
        this.go(this.drag < 0 ? 1 : -1);
        this.drag = 0;
        this.first = false;
      }
    } else this.drag = 0;
    if (this.click && over) {
      if (over === 'x') return this.win(-1, 0.05);
      if (over === '<') return this.go(-1);
      if (over === '>') return this.go(1);
      if (over === 'take') return this.choose();
    }
    if (h.has('use') && !E.input.locked && this.t > 0.2) return this.choose();
    if (this.leave() && this.t > 0.2) this.win(-1, 0.05);
  }
  private choose() {
    if (this.o.take) this.win(this.i, 0.4);
    else this.go(1);
  }
  private pic(i: number, w: number, h: number) {
    let c = this.cache.get(i);
    if (!c) {
      const [a, g] = canvas(w * 2, h * 2);
      g.scale(2, 2);
      this.cards[i].art(g, w, h);
      this.cache.set(i, (c = a));
      if (this.cache.size > 14) this.cache.delete(this.cache.keys().next().value!);
    }
    return c;
  }
  draw(g: G2) {
    this.spots = [];
    const W = this.W,
      H = this.H,
      w = this.o.w ?? 400,
      h = this.o.h ?? 400,
      x = (W - w) / 2,
      y = 74,
      floor = y + h;
    /* what is still behind it, edge on */
    for (let d = Math.min(6, this.cards.length - 1 - this.i); d > 0; d--) {
      const c = this.pic(this.i + d, w, h),
        s = 1 - d * 0.022;
      g.save();
      g.globalAlpha = 1;
      g.drawImage(c, x + (w * (1 - s)) / 2, y - d * 9, w * s, h * s);
      g.fillStyle = `rgba(14,9,5,${0.32 + d * 0.09})`;
      g.fillRect(x + (w * (1 - s)) / 2, y - d * 9, w * s, h * s);
      g.restore();
    }
    const k = this.k * this.k * (3 - 2 * this.k),
      lie = (i: number, t: number) => {
        /* t: 0 upright, 1 lying down towards you */
        const c = this.pic(i, w, h),
          a = t * PI * 0.48,
          s = Math.cos(a),
          big = 1 + 0.16 * Math.sin(a);
        g.save();
        g.translate(W / 2, floor);
        g.scale(big, Math.max(0.02, s));
        g.shadowColor = 'rgba(0,0,0,.6)';
        g.shadowBlur = 24;
        g.shadowOffsetY = 6;
        g.drawImage(c, -w / 2, -h, w, h);
        g.shadowColor = 'transparent';
        g.fillStyle = `rgba(10,6,3,${t * 0.6})`;
        g.fillRect(-w / 2, -h, w, h);
        g.restore();
      };
    if (this.k >= 1) {
      g.save();
      g.translate(0, -this.lift * 18);
      lie(this.i, 0);
      g.restore();
    } else if (this.dir > 0) {
      lie(this.i, 0);
      lie(this.was, k);
    } else {
      lie(this.was, 0);
      lie(this.i, 1 - k);
    }
    /* below: where you are, and the buttons a thumb can hit */
    const c = this.cards[this.i];
    if (c.under) {
      g.fillStyle = '#f4e8cc';
      g.shadowColor = '#000';
      g.shadowBlur = 8;
      fit(g, c.under, W / 2, floor + 30, W * 0.72, 25, F.ov, 600);
      g.shadowBlur = 0;
    }
    const by = H - 82,
      n = this.o.take ? 1 : 0;
    if (this.i > 0) this.button(g, '<', '‹', x - 130, y + h / 2 - 52, 84, 104, { size: 64 });
    if (this.i < this.cards.length - 1) this.button(g, '>', '›', x + w + 46, y + h / 2 - 52, 84, 104, { size: 64 });
    if (n) this.button(g, 'take', this.takes(), W / 2 - 236, by, 226, 58, { on: true, size: 24 });
    this.button(g, 'x', this.o.leave || 'Leave it', n ? W / 2 + 10 : W / 2 - 113, by, 226, 58, { size: 24 });
    if (this.cards.length > 1) {
      g.fillStyle = 'rgba(244,232,204,.6)';
      g.font = `600 18px ${F.ov}`;
      g.textAlign = 'right';
      g.fillText(`${this.i + 1} of ${this.cards.length}`, W - 40, by + 30);
    }
  }
}
/**
 * A round glass you move over something small. `paint(g, t)` draws the whole thing, 920 x 620, once dimly and once more under the glass, so it can
 * move. `marks` are places worth finding: the panel resolves with the numbers of those that were looked at for a moment
 */
export class Loupe extends Panel<number[]> {
  private x = 300;
  private y = 330;
  private on = -1;
  private hold = 0;
  private found = new Set<number>();
  constructor(
    private paint: (g: G2, t: number) => void,
    private marks: [x: number, y: number][] = [],
    private o: { leave?: string; zoom?: number; r?: number; tick?: number } = {},
  ) {
    super(920, 620);
    this.cursor = true;
    this.cls = 'dimmed';
    this.help = [
      ['W A S D', 'Move the glass'],
      ['crouch', o.leave || 'Put it down'],
    ];
  }
  step(dt: number) {
    if (this.ended) return;
    if (this.bot) return this.win([...this.marks.keys()], 0);
    const i = E.input;
    if (this.dx || this.dy) this.first = false;
    if (Math.hypot(i.mx, i.my) > 0.15) {
      this.x += i.mx * dt * 330;
      this.y -= i.my * dt * 330;
      this.cx = this.x;
      this.cy = this.y;
    } else if (!this.first) {
      this.x = damp(this.x, this.cx, 12, dt);
      this.y = damp(this.y, this.cy, 12, dt);
    }
    this.x = clamp(this.x, 60, this.W - 60);
    this.y = clamp(this.y, 60, this.H - 60);
    /* what is in the middle of the glass, and for how long */
    let b = -1,
      d = 46;
    this.marks.forEach(([x, y], k) => {
      const q = Math.hypot(x - this.x, y - this.y);
      if (q < d) {
        d = q;
        b = k;
      }
    });
    this.hold = b === this.on && b >= 0 ? this.hold + dt : 0;
    this.on = b;
    if (this.hold > 0.45) this.found.add(b);
    if (this.click && this.hot() === 'x') return this.win([...this.found], 0.05);
    if (this.leave() && this.t > 0.2) this.win([...this.found], 0.05);
  }
  draw(g: G2) {
    this.spots = [];
    const z = this.o.zoom ?? 2.5,
      r = this.o.r ?? 132;
    this.paint(g, this.t);
    /* without the glass it is only something small that shines */
    g.fillStyle = 'rgba(16,10,6,.5)';
    g.fillRect(0, 0, this.W, this.H);
    g.save();
    g.beginPath();
    g.arc(this.x, this.y, r, 0, TAU);
    g.clip();
    g.translate(this.x, this.y);
    g.scale(z, z);
    g.translate(-this.x, -this.y);
    this.paint(g, this.t);
    g.restore();
    const q = g.createRadialGradient(this.x, this.y, r * 0.55, this.x, this.y, r);
    q.addColorStop(0, 'rgba(20,10,0,0)');
    q.addColorStop(0.86, 'rgba(20,10,0,.18)');
    q.addColorStop(1, 'rgba(10,5,0,.75)');
    g.fillStyle = q;
    g.beginPath();
    g.arc(this.x, this.y, r, 0, TAU);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,.1)';
    g.beginPath();
    g.ellipse(this.x - r * 0.4, this.y - r * 0.5, r * 0.34, r * 0.13, -0.7, 0, TAU);
    g.fill();
    for (const [k, c, w] of [
      [1.035, '#15110f', 17],
      [1.0, '#c89a48', 4],
      [1.07, '#3a322c', 3],
    ] as [number, string, number][]) {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.beginPath();
      g.arc(this.x, this.y, r * k, 0, TAU);
      g.stroke();
    }
    this.button(g, 'x', this.o.leave || 'Put it down', this.W - 232, this.H - 74, 206, 54, { size: 23 });
  }
}
